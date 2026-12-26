/* ============================================================================
 * LexFlow Offline Service Worker (sw.js)
 * Caches the App Shell, all local ./js/*.js modules, and external CDN assets
 * (Tailwind, Strong's Greek & Hebrew Lexicons, sql.js WASM, Font Awesome,
 * Google Fonts) so LexFlow launches and runs 100% offline.
 * ============================================================================ */

const SHELL_CACHE = 'lexflow-shell-v24';
const RUNTIME_CACHE = 'lexflow-runtime-v1';

const APP_SHELL_URLS = [
    './',
    './index.html',
    './beta.html',
    './manifest.json',
    './lexflow-icon.png',
    './css/lexflow-main.css?v=2',
    './js/lexflow-core.js?v=9',
    './js/lexflow-search-analytics.js?v=1',
    './js/lexflow-flowchart-studio.js?v=1',
    './js/lexflow-lxx-lsj.js?v=1',
    './js/lexicon-scripture-search.js',
    './js/lexflow-phase1.js',
    './js/lexflow-phase2-dock.js?v=6',
    './js/lexflow-phase3-exegesis.js',
    './js/lexflow-phase4-export.js?v=2',
    './js/lexflow-tablet-mode.js?v=15',
    './js/lexflow-fix.js',
    './js/lexflow-church-fathers.js?v=3',
    './js/lexflow-bible-maps.js?v=3',
    './js/lexflow-power-suite.js?v=15',
    './js/lexflow-liturgical-plan.js?v=3',
    './js/lexflow-luther-insights.js?v=4',
    './js/lexflow-textual-criticism.js?v=2',
    './js/lexflow-vocab-sheet.js?v=2',
    './js/lexflow-exegetical-coach.js?v=1',
    './js/lexflow-studio-ui.js?v=5'
];

const CDN_PRECACHE_URLS = [
    'https://cdn.tailwindcss.com',
    'https://cdn.jsdelivr.net/gh/openscriptures/strongs@master/greek/strongs-greek-dictionary.js',
    'https://cdn.jsdelivr.net/gh/openscriptures/strongs@master/hebrew/strongs-hebrew-dictionary.js',
    'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js',
    'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.wasm',
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@400;500;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Noto+Serif+Hebrew:wght@400;600;700&display=swap'
];

async function precacheResilient(cacheName, urls) {
    const cache = await caches.open(cacheName);
    await Promise.allSettled(
        urls.map(async (u) => {
            try {
                const req = new Request(u, { cache: 'reload' });
                const res = await fetch(req);
                if (res && (res.ok || res.type === 'opaque')) {
                    await cache.put(u, res.clone());
                }
            } catch (e) {
                // Ignore individual optional file misses (e.g., index.html vs beta.html)
            }
        })
    );
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        Promise.all([
            precacheResilient(SHELL_CACHE, APP_SHELL_URLS),
            precacheResilient(RUNTIME_CACHE, CDN_PRECACHE_URLS)
        ]).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys.map((k) => {
                    if (k !== SHELL_CACHE && k !== RUNTIME_CACHE) {
                        return caches.delete(k);
                    }
                })
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('message', (event) => {
    const data = event.data || {};
    if (data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    } else if (data.type === 'CACHE_ALL_SHELL') {
        event.waitUntil(
            Promise.all([
                precacheResilient(SHELL_CACHE, APP_SHELL_URLS),
                precacheResilient(RUNTIME_CACHE, CDN_PRECACHE_URLS)
            ]).then(() => {
                if (event.source && event.source.postMessage) {
                    event.source.postMessage({ type: 'CACHE_ALL_SHELL_DONE' });
                }
            })
        );
    }
});

function isCacheableExternalAsset(urlObj) {
    const host = urlObj.hostname;
    return (
        host === 'cdn.tailwindcss.com' ||
        host === 'cdn.jsdelivr.net' ||
        host === 'cdnjs.cloudflare.com' ||
        host === 'fonts.googleapis.com' ||
        host === 'fonts.gstatic.com' ||
        host === 'raw.githubusercontent.com' ||
        host === 'bolls.life' ||
        host === 'bible.helloao.org' ||
        host === 'git.door43.org' ||
        host === 'cdn.door43.org' ||
        host === 'archive.org' ||
        host.endsWith('.archive.org')
    );
}

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const urlObj = new URL(req.url);

    // 1. Same-origin app shell & ./js/* modules: Stale-While-Revalidate + resilient offline navigation fallback
    if (urlObj.origin === self.location.origin) {
        event.respondWith(
            caches.open(SHELL_CACHE).then(async (cache) => {
                const cachedExact = await cache.match(req);
                const cachedNoSearch = cachedExact || (await cache.match(req, { ignoreSearch: true }));

                const networkFetch = fetch(req, { cache: 'no-cache' })
                    .then((netRes) => {
                        if (netRes && netRes.ok) {
                            cache.put(req, netRes.clone());
                        }
                        return netRes;
                    })
                    .catch(() => null);

                if (cachedNoSearch) {
                    event.waitUntil(networkFetch);
                    return cachedNoSearch;
                }

                const fresh = await networkFetch;
                if (fresh) return fresh;

                // Offline navigation fallback (handles opening root / or /index.html or /beta.html)
                if (req.mode === 'navigate') {
                    return (
                        (await cache.match('./index.html')) ||
                        (await cache.match('./beta.html')) ||
                        (await cache.match('./'))
                    );
                }

                return new Response('Offline resource not cached yet.', {
                    status: 503,
                    statusText: 'Offline'
                });
            })
        );
        return;
    }

    // 2. External CDN libraries, fonts, lexicons, scripture JSON & archive text: Cache-First
    if (isCacheableExternalAsset(urlObj)) {
        event.respondWith(
            caches.open(RUNTIME_CACHE).then(async (cache) => {
                const cached = await cache.match(req);
                if (cached) return cached;

                try {
                    const netRes = await fetch(req);
                    if (netRes && (netRes.ok || netRes.type === 'opaque')) {
                        cache.put(req, netRes.clone());
                    }
                    return netRes;
                } catch (e) {
                    return new Response('Offline external resource unavailable.', {
                        status: 503,
                        statusText: 'Offline'
                    });
                }
            })
        );
    }
});
