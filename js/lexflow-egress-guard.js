/* ============================================================================
 * LexFlow Supabase Egress Guard & Transparent Compression Engine
 * (js/lexflow-egress-guard.js · v1)
 *
 * Drop-in script to keep LexFlow comfortably inside Supabase's Free Plan
 * (5 GB/mo Egress & 500 MB DB Storage) with zero edits to lexflow-core.js:
 *
 * 1. Transparent Browser-Native Gzip Compression (CompressionStream API):
 *    - Compresses large JSON/HTML/text fields (>= 1.5 KB) before writing to
 *      Supabase PostgREST (typically 75-90% smaller) and transparently
 *      decompresses them on read.
 *    - 100% backward-compatible with existing uncompressed rows and auto-falls
 *      back to uncompressed if a table has strict column constraints.
 * 2. Smart `updated_at` Pre-Check & IndexedDB Read Cache:
 *    - Before downloading a full row again, probes only the tiny timestamp
 *      column (~100 bytes). If unchanged, serves the full row from IndexedDB
 *      with near-zero egress.
 * 3. Automatic Note Image Compressor:
 *    - Downscales & converts pasted or attached PNG/JPEG screenshots in Clause
 *      Notes / Master Notes to compact WebP/JPEG (max 1100px, ~90% smaller)
 *      before they ever reach Supabase.
 * 4. Duplicate-Write Deduplication & Background Sync Debouncing:
 *    - Prevents repeated identical auto-saves from burning egress or I/O.
 * 5. Live Monthly Egress Meter & Controls in Settings:
 *    - Displays monthly Supabase egress vs. the 5 GB Free Plan cap, total
 *      megabytes saved, toggles, and a "Low-Egress (Manual Sync Only)" brake.
 *
 * Installation:
 *   Place in ./js/lexflow-egress-guard.js and add ONE script tag right BEFORE
 *   ./js/lexflow-core.js in index.html / beta.html:
 *     <script src="./js/lexflow-egress-guard.js?v=1"></script>
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfEgressGuardLoaded) return;
    window.__lfEgressGuardLoaded = true;

    const VERSION = '1.0.0';
    const FREE_PLAN_EGRESS_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB/month Supabase Free Plan
    const WARN_THRESHOLD_PCT = 75;
    const CRIT_THRESHOLD_PCT = 90;

    const GZ_STR_PREFIX = 'LFGZ1:';
    const MIN_COMPRESS_CHARS = 1500;       // Only compress strings/objects >= 1.5 KB
    const MIN_COMPRESS_RATIO = 0.86;       // Only keep compressed form if >= 14% smaller
    const MAX_NOTE_IMG_DIM = 1100;         // Max width/height for pasted/attached note images
    const NOTE_IMG_QUALITY = 0.72;         // WebP/JPEG quality (crisp text, ~90% smaller)
    const MIN_IMG_DATAURL_CHARS = 45000;   // Compress data:image/* larger than ~33 KB
    const READ_COOLDOWN_MS = 30 * 1000;    // 30s local read cooldown for automatic background reads
    const MANUAL_BYPASS_MS = 12 * 1000;    // 12s bypass window after clicking "Sync Now" / signing in

    const STATS_KEY = 'lexflow_egress_stats_v1';
    const PREFS_KEY = 'lexflow_egress_prefs_v1';
    const UNCOMP_KEY = 'lexflow_egress_uncomp_tables_v1';
    const CACHE_DB_NAME = 'LexFlowEgressCacheV1';
    const CACHE_STORE = 'rest_cache';

    // Keys that must NEVER be compressed (primary keys, auth fields, timestamps, indexes)
    const PROTECTED_KEYS = new Set([
        'id', 'uid', 'uuid', 'user_id', 'account_id', 'owner_id', 'project_id',
        'email', 'user_email', 'username', 'password', 'password_hash', 'passkey',
        'passkey_hash', 'hash', 'salt', 'token', 'access_token', 'refresh_token',
        'updated_at', 'created_at', 'synced_at', 'last_synced', 'modified_at',
        'updatedAt', 'createdAt', 'version', 'schema_version', 'role', 'status',
        'name', 'title', 'slug', 'type', 'kind'
    ]);

    const TIMESTAMP_CANDIDATES = ['updated_at', 'updatedAt', 'modified_at', 'last_synced', 'synced_at'];

    const SUPPORTS_GZIP = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

    // -------------------------------------------------------------------------
    // 1. PERSISTENT PREFS & MONTHLY EGRESS METRICS
    // -------------------------------------------------------------------------
    function getMonthKey() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }

    function loadPrefs() {
        const defaults = {
            gzipEnabled: true,
            smartCacheEnabled: true,
            imageCompressEnabled: true,
            dedupeWritesEnabled: true,
            lowEgressManualOnly: false
        };
        try {
            const raw = localStorage.getItem(PREFS_KEY);
            if (raw) return Object.assign(defaults, JSON.parse(raw));
        } catch (e) {}
        return defaults;
    }

    function savePrefs() {
        try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
    }

    function loadStats() {
        const month = getMonthKey();
        const empty = {
            month,
            egressBytes: 0,
            ingressBytes: 0,
            savedGzipBytes: 0,
            savedCacheBytes: 0,
            savedImageBytes: 0,
            requestsTotal: 0,
            cacheHits: 0,
            probeHits: 0,
            skippedWrites: 0,
            warned75: false,
            warned90: false
        };
        try {
            const raw = localStorage.getItem(STATS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.month === month) {
                    return Object.assign(empty, parsed);
                }
            }
        } catch (e) {}
        return empty;
    }

    function saveStats() {
        try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) {}
    }

    function loadUncompressibleTables() {
        try {
            const raw = localStorage.getItem(UNCOMP_KEY);
            if (raw) return new Set(JSON.parse(raw));
        } catch (e) {}
        return new Set();
    }

    function markTableUncompressible(tablePath) {
        uncompressibleTables.add(tablePath);
        try { localStorage.setItem(UNCOMP_KEY, JSON.stringify(Array.from(uncompressibleTables))); } catch (e) {}
    }

    const prefs = loadPrefs();
    let stats = loadStats();
    const uncompressibleTables = loadUncompressibleTables();
    const lastWriteFingerprintByTable = new Map();
    const memRestCache = new Map();
    let manualBypassUntil = 0;
    let uiRefreshScheduled = false;

    function triggerManualBypass(ms = MANUAL_BYPASS_MS) {
        manualBypassUntil = Math.max(manualBypassUntil, Date.now() + ms);
    }

    function isManualBypassActive() {
        return Date.now() < manualBypassUntil;
    }

    function formatBytes(b) {
        const n = Math.max(0, Number(b) || 0);
        if (n < 1024) return `${Math.round(n)} B`;
        if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
        if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
        return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }

    function ensureCurrentMonthStats() {
        const m = getMonthKey();
        if (stats.month !== m) {
            stats = loadStats();
            saveStats();
        }
    }

    function recordMetrics(delta) {
        ensureCurrentMonthStats();
        if (delta.egressBytes) stats.egressBytes += delta.egressBytes;
        if (delta.ingressBytes) stats.ingressBytes += delta.ingressBytes;
        if (delta.savedGzipBytes) stats.savedGzipBytes += delta.savedGzipBytes;
        if (delta.savedCacheBytes) stats.savedCacheBytes += delta.savedCacheBytes;
        if (delta.savedImageBytes) stats.savedImageBytes += delta.savedImageBytes;
        if (delta.requestsTotal) stats.requestsTotal += delta.requestsTotal;
        if (delta.cacheHits) stats.cacheHits += delta.cacheHits;
        if (delta.probeHits) stats.probeHits += delta.probeHits;
        if (delta.skippedWrites) stats.skippedWrites += delta.skippedWrites;

        const pct = (stats.egressBytes / FREE_PLAN_EGRESS_BYTES) * 100;
        if (pct >= CRIT_THRESHOLD_PCT && !stats.warned90) {
            stats.warned90 = true;
            showEgressToast(`Supabase Egress reached ${pct.toFixed(1)}% of 5 GB Free Plan — consider enabling Low-Egress Mode in Settings.`, true);
        } else if (pct >= WARN_THRESHOLD_PCT && !stats.warned75) {
            stats.warned75 = true;
            showEgressToast(`Supabase Egress reached ${pct.toFixed(1)}% of 5 GB monthly Free Plan.`, false);
        }

        saveStats();
        scheduleUiRefresh();
    }

    function showEgressToast(msg, isAlert) {
        try {
            let el = document.getElementById('lfEgressToast');
            if (!el) {
                el = document.createElement('div');
                el.id = 'lfEgressToast';
                el.style.cssText = 'position:fixed;bottom:24px;right:20px;z-index:2147483595;max-width:360px;padding:10px 14px;border-radius:12px;font-family:Inter,system-ui,sans-serif;font-size:12px;font-weight:700;color:#fff;box-shadow:0 12px 30px rgba(0,0,0,0.3);transition:opacity 0.25s ease;';
                document.body.appendChild(el);
            }
            el.style.background = isAlert ? '#b91c1c' : '#0f766e';
            el.textContent = msg;
            el.style.opacity = '1';
            clearTimeout(el.__t);
            el.__t = setTimeout(() => { el.style.opacity = '0'; }, 4200);
        } catch (e) {}
    }

    // -------------------------------------------------------------------------
    // 2. INDEXEDDB CACHE FOR SUPABASE REST GET RESPONSES
    // -------------------------------------------------------------------------
    let cacheDbPromise = null;

    function openCacheDb() {
        if (cacheDbPromise) return cacheDbPromise;
        cacheDbPromise = new Promise((resolve, reject) => {
            try {
                const req = indexedDB.open(CACHE_DB_NAME, 1);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(CACHE_STORE)) {
                        db.createObjectStore(CACHE_STORE);
                    }
                };
                req.onsuccess = (e) => resolve(e.target.result);
                req.onerror = (e) => reject(e.target.error);
            } catch (err) {
                reject(err);
            }
        });
        return cacheDbPromise;
    }

    async function cacheGet(key) {
        if (memRestCache.has(key)) return memRestCache.get(key);
        try {
            const db = await openCacheDb();
            const val = await new Promise((resolve) => {
                const tx = db.transaction(CACHE_STORE, 'readonly');
                const req = tx.objectStore(CACHE_STORE).get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
            if (val) memRestCache.set(key, val);
            return val;
        } catch (e) {
            return null;
        }
    }

    async function cacheSet(key, entry) {
        memRestCache.set(key, entry);
        try {
            const db = await openCacheDb();
            await new Promise((resolve) => {
                const tx = db.transaction(CACHE_STORE, 'readwrite');
                tx.objectStore(CACHE_STORE).put(entry, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) {}
    }

    async function invalidateTableCache(tablePath) {
        const keysToDrop = [];
        memRestCache.forEach((val, k) => {
            if (val && val.tablePath === tablePath) keysToDrop.push(k);
        });
        keysToDrop.forEach((k) => memRestCache.delete(k));
        try {
            const db = await openCacheDb();
            await new Promise((resolve) => {
                const tx = db.transaction(CACHE_STORE, 'readwrite');
                const store = tx.objectStore(CACHE_STORE);
                const req = store.openCursor();
                req.onsuccess = (e) => {
                    const cursor = e.target.result;
                    if (!cursor) return;
                    if (cursor.value && cursor.value.tablePath === tablePath) {
                        cursor.delete();
                    }
                    cursor.continue();
                };
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) {}
    }

    async function clearAllRestCache() {
        memRestCache.clear();
        try {
            const db = await openCacheDb();
            await new Promise((resolve) => {
                const tx = db.transaction(CACHE_STORE, 'readwrite');
                tx.objectStore(CACHE_STORE).clear();
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) {}
    }

    // -------------------------------------------------------------------------
    // 3. BROWSER-NATIVE GZIP COMPRESSION / DECOMPRESSION (CHUNK-SAFE BASE64)
    // -------------------------------------------------------------------------
    function bytesToBase64(bytes) {
        let bin = '';
        const chunk = 0x4000;
        for (let i = 0; i < bytes.length; i += chunk) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(bin);
    }

    function base64ToBytes(b64) {
        const bin = atob(b64);
        const len = bin.length;
        const out = new Uint8Array(len);
        for (let i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
        return out;
    }

    async function gzipStringToBase64(text) {
        if (!SUPPORTS_GZIP) return null;
        try {
            const encoder = new TextEncoder();
            const stream = new Blob([encoder.encode(text)]).stream().pipeThrough(new CompressionStream('gzip'));
            const buf = await new Response(stream).arrayBuffer();
            return bytesToBase64(new Uint8Array(buf));
        } catch (e) {
            return null;
        }
    }

    async function gunzipBase64ToString(b64) {
        if (!SUPPORTS_GZIP) return null;
        try {
            const bytes = base64ToBytes(b64);
            const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
            return await new Response(stream).text();
        } catch (e) {
            return null;
        }
    }

    function fastHashString(str) {
        let h = 2166136261 >>> 0;
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
        }
        return `${s.length}_${h.toString(16)}`;
    }

    function isPlainObject(v) {
        return v !== null && typeof v === 'object' && !Array.isArray(v);
    }

    function isGzWrapperObj(v) {
        if (!isPlainObject(v)) return false;
        const keys = Object.keys(v);
        return keys.length === 2 && v.__lfgz === 1 && typeof v.d === 'string';
    }

    // -------------------------------------------------------------------------
    // 4. AUTOMATIC NOTE IMAGE COMPRESSOR (WEBP / JPEG VIA OFFSCREEN CANVAS)
    // -------------------------------------------------------------------------
    function compressImageDataUrl(dataUrl) {
        return new Promise((resolve) => {
            if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
                resolve({ dataUrl, savedBytes: 0 });
                return;
            }
            if (dataUrl.length < MIN_IMG_DATAURL_CHARS || dataUrl.startsWith('data:image/svg')) {
                resolve({ dataUrl, savedBytes: 0 });
                return;
            }

            const img = new Image();
            img.onload = () => {
                try {
                    let w = img.naturalWidth || img.width;
                    let h = img.naturalHeight || img.height;
                    if (!w || !h) {
                        resolve({ dataUrl, savedBytes: 0 });
                        return;
                    }
                    const maxSide = Math.max(w, h);
                    if (maxSide > MAX_NOTE_IMG_DIM) {
                        const scale = MAX_NOTE_IMG_DIM / maxSide;
                        w = Math.max(1, Math.round(w * scale));
                        h = Math.max(1, Math.round(h * scale));
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) {
                        resolve({ dataUrl, savedBytes: 0 });
                        return;
                    }
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(img, 0, 0, w, h);

                    let out = '';
                    try {
                        out = canvas.toDataURL('image/webp', NOTE_IMG_QUALITY);
                    } catch (e) {}
                    if (!out || !out.startsWith('data:image/webp')) {
                        out = canvas.toDataURL('image/jpeg', NOTE_IMG_QUALITY);
                    }
                    if (out && out.length < dataUrl.length * 0.9) {
                        resolve({ dataUrl: out, savedBytes: dataUrl.length - out.length });
                    } else {
                        resolve({ dataUrl, savedBytes: 0 });
                    }
                } catch (err) {
                    resolve({ dataUrl, savedBytes: 0 });
                }
            };
            img.onerror = () => resolve({ dataUrl, savedBytes: 0 });
            img.src = dataUrl;
        });
    }

    async function compressEmbeddedDataUrlsInText(text) {
        if (!prefs.imageCompressEnabled || typeof text !== 'string' || !text.includes('data:image/')) {
            return { text, savedBytes: 0 };
        }
        const re = /data:image\/(?:png|jpeg|jpg|bmp|webp);base64,[A-Za-z0-9+/=]{30000,}/gi;
        const matches = text.match(re);
        if (!matches || !matches.length) return { text, savedBytes: 0 };

        let updated = text;
        let totalSaved = 0;
        const unique = Array.from(new Set(matches));
        for (let i = 0; i < unique.length; i++) {
            const orig = unique[i];
            const res = await compressImageDataUrl(orig);
            if (res.savedBytes > 0 && res.dataUrl !== orig) {
                updated = updated.split(orig).join(res.dataUrl);
                totalSaved += res.savedBytes;
            }
        }
        return { text: updated, savedBytes: totalSaved };
    }

    async function compressImageFileToDataUrl(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = async () => {
                const raw = typeof reader.result === 'string' ? reader.result : '';
                if (!raw) { resolve(null); return; }
                const res = await compressImageDataUrl(raw);
                if (res.savedBytes > 0) {
                    recordMetrics({ savedImageBytes: res.savedBytes });
                }
                resolve(res);
            };
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
        });
    }

    function wireNoteEditorImageCompression() {
        const shrinkImgElement = async (imgEl) => {
            if (!prefs.imageCompressEnabled || !imgEl || imgEl.dataset.lfImgChecked === '1') return;
            const src = imgEl.getAttribute('src') || '';
            if (!src.startsWith('data:image/') || src.length < MIN_IMG_DATAURL_CHARS) return;
            imgEl.dataset.lfImgChecked = '1';
            const res = await compressImageDataUrl(src);
            if (res.savedBytes > 0 && res.dataUrl !== src) {
                imgEl.setAttribute('src', res.dataUrl);
                recordMetrics({ savedImageBytes: res.savedBytes });
                showEgressToast(`Compressed note image (saved ${formatBytes(res.savedBytes)})`, false);
                if (typeof window.saveActiveProjectData === 'function') {
                    try { window.saveActiveProjectData(false); } catch (e) {}
                }
            }
        };

        const observeEditor = (editorId) => {
            const el = document.getElementById(editorId);
            if (!el || el.__lfImgGuardBound) return;
            el.__lfImgGuardBound = true;

            // Intercept pasted screenshots before browser inserts massive raw PNGs
            el.addEventListener('paste', async (e) => {
                if (!prefs.imageCompressEnabled) return;
                const items = e.clipboardData && e.clipboardData.items;
                if (!items) return;
                let imageFile = null;
                for (let i = 0; i < items.length; i++) {
                    if (items[i].type && items[i].type.startsWith('image/')) {
                        imageFile = items[i].getAsFile();
                        break;
                    }
                }
                if (!imageFile) return;

                e.preventDefault();
                e.stopImmediatePropagation();
                const res = await compressImageFileToDataUrl(imageFile);
                if (res && res.dataUrl) {
                    const imgHtml = `<img src="${res.dataUrl}" data-lf-img-checked="1" style="max-width:100%;border-radius:8px;margin:6px 0;" alt="Note attachment">`;
                    try {
                        document.execCommand('insertHTML', false, imgHtml);
                    } catch (err) {
                        el.insertAdjacentHTML('beforeend', imgHtml);
                    }
                    if (res.savedBytes > 0) {
                        showEgressToast(`Compressed pasted image (saved ${formatBytes(res.savedBytes)})`, false);
                    }
                }
            }, true);

            // Also shrink any large <img> added via file picker or drag-drop
            const obs = new MutationObserver(() => {
                el.querySelectorAll('img[src^="data:image/"]').forEach(shrinkImgElement);
            });
            obs.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
            el.querySelectorAll('img[src^="data:image/"]').forEach(shrinkImgElement);
        };

        observeEditor('clauseNoteEditor');
        observeEditor('masterNoteEditor');
    }

    // -------------------------------------------------------------------------
    // 5. TRANSPARENT PAYLOAD COMPRESSION & DECOMPRESSION FOR POSTGREST
    // -------------------------------------------------------------------------
    async function compressRowObject(row, queryParamKeys) {
        if (!isPlainObject(row)) return { row, savedGzip: 0, savedImg: 0, didCompress: false };
        const out = Object.assign({}, row);
        let savedGzip = 0;
        let savedImg = 0;
        let didCompress = false;

        const keys = Object.keys(out);
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            if (PROTECTED_KEYS.has(k) || queryParamKeys.has(k)) continue;
            const val = out[k];

            if (typeof val === 'string') {
                if (val.startsWith(GZ_STR_PREFIX)) continue;
                let working = val;
                if (prefs.imageCompressEnabled && working.includes('data:image/')) {
                    const imgRes = await compressEmbeddedDataUrlsInText(working);
                    working = imgRes.text;
                    savedImg += imgRes.savedBytes;
                }
                if (prefs.gzipEnabled && SUPPORTS_GZIP && working.length >= MIN_COMPRESS_CHARS) {
                    const b64 = await gzipStringToBase64(working);
                    if (b64) {
                        const wrapped = GZ_STR_PREFIX + b64;
                        if (wrapped.length < working.length * MIN_COMPRESS_RATIO) {
                            savedGzip += (working.length - wrapped.length);
                            out[k] = wrapped;
                            didCompress = true;
                            continue;
                        }
                    }
                }
                out[k] = working;
            } else if (isPlainObject(val) || Array.isArray(val)) {
                if (isGzWrapperObj(val)) continue;
                let jsonStr = '';
                try { jsonStr = JSON.stringify(val); } catch (e) { continue; }
                if (prefs.imageCompressEnabled && jsonStr.includes('data:image/')) {
                    const imgRes = await compressEmbeddedDataUrlsInText(jsonStr);
                    if (imgRes.savedBytes > 0) {
                        jsonStr = imgRes.text;
                        savedImg += imgRes.savedBytes;
                        try { out[k] = JSON.parse(jsonStr); } catch (e) {}
                    }
                }
                if (prefs.gzipEnabled && SUPPORTS_GZIP && jsonStr.length >= MIN_COMPRESS_CHARS) {
                    const b64 = await gzipStringToBase64(jsonStr);
                    if (b64) {
                        const wrapper = { __lfgz: 1, d: b64 };
                        const wrappedLen = JSON.stringify(wrapper).length;
                        if (wrappedLen < jsonStr.length * MIN_COMPRESS_RATIO) {
                            savedGzip += (jsonStr.length - wrappedLen);
                            out[k] = wrapper;
                            didCompress = true;
                        }
                    }
                }
            }
        }
        return { row: out, savedGzip, savedImg, didCompress };
    }

    async function compressPostgrestBody(rawBodyText, urlObj) {
        let parsed;
        try { parsed = JSON.parse(rawBodyText); } catch (e) { return null; }

        const queryParamKeys = new Set();
        urlObj.searchParams.forEach((_, k) => queryParamKeys.add(k));

        let totalSavedGzip = 0;
        let totalSavedImg = 0;
        let anyCompressed = false;
        let resultObj;

        if (Array.isArray(parsed)) {
            resultObj = [];
            for (let i = 0; i < parsed.length; i++) {
                const r = await compressRowObject(parsed[i], queryParamKeys);
                resultObj.push(r.row);
                totalSavedGzip += r.savedGzip;
                totalSavedImg += r.savedImg;
                if (r.didCompress) anyCompressed = true;
            }
        } else if (isPlainObject(parsed)) {
            const r = await compressRowObject(parsed, queryParamKeys);
            resultObj = r.row;
            totalSavedGzip += r.savedGzip;
            totalSavedImg += r.savedImg;
            anyCompressed = r.didCompress;
        } else {
            return null;
        }

        const newText = JSON.stringify(resultObj);
        return {
            bodyText: newText,
            savedGzip: totalSavedGzip,
            savedImg: totalSavedImg,
            anyCompressed
        };
    }

    async function decompressValueRecursive(val) {
        if (typeof val === 'string' && val.startsWith(GZ_STR_PREFIX)) {
            const raw = await gunzipBase64ToString(val.slice(GZ_STR_PREFIX.length));
            if (raw !== null) {
                return { value: raw, changed: true, saved: Math.max(0, raw.length - val.length) };
            }
            return { value: val, changed: false, saved: 0 };
        }
        if (isGzWrapperObj(val)) {
            const raw = await gunzipBase64ToString(val.d);
            if (raw !== null) {
                try {
                    const obj = JSON.parse(raw);
                    return { value: obj, changed: true, saved: Math.max(0, raw.length - val.d.length) };
                } catch (e) {}
            }
            return { value: val, changed: false, saved: 0 };
        }
        if (Array.isArray(val)) {
            let changed = false;
            let saved = 0;
            const out = new Array(val.length);
            for (let i = 0; i < val.length; i++) {
                const r = await decompressValueRecursive(val[i]);
                out[i] = r.value;
                if (r.changed) changed = true;
                saved += r.saved;
            }
            return { value: changed ? out : val, changed, saved };
        }
        if (isPlainObject(val)) {
            let changed = false;
            let saved = 0;
            const out = {};
            const keys = Object.keys(val);
            for (let i = 0; i < keys.length; i++) {
                const k = keys[i];
                const r = await decompressValueRecursive(val[k]);
                out[k] = r.value;
                if (r.changed) changed = true;
                saved += r.saved;
            }
            return { value: changed ? out : val, changed, saved };
        }
        return { value: val, changed: false, saved: 0 };
    }

    async function maybeDecompressResponse(res) {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!ct.includes('json')) {
            const rawBytes = parseInt(res.headers.get('content-length') || '0', 10) || 0;
            return { response: res, rawBytes, rawText: null };
        }
        const rawText = await res.text();
        const rawBytes = new TextEncoder().encode(rawText).length;

        if (!rawText || (!rawText.includes(GZ_STR_PREFIX) && !rawText.includes('"__lfgz"'))) {
            return { response: rebuildResponse(res, rawText), rawBytes, rawText };
        }

        try {
            const parsed = JSON.parse(rawText);
            const dec = await decompressValueRecursive(parsed);
            if (dec.changed) {
                const expandedText = JSON.stringify(dec.value);
                if (dec.saved > 0) recordMetrics({ savedGzipBytes: dec.saved });
                return { response: rebuildResponse(res, expandedText), rawBytes, rawText: expandedText };
            }
        } catch (e) {}

        return { response: rebuildResponse(res, rawText), rawBytes, rawText };
    }

    function rebuildResponse(origRes, bodyText) {
        const headers = new Headers(origRes.headers);
        headers.delete('content-length');
        headers.delete('content-encoding');
        return new Response(bodyText, {
            status: origRes.status,
            statusText: origRes.statusText,
            headers
        });
    }

    function detectTimestampSnapshot(jsonText) {
        try {
            const parsed = JSON.parse(jsonText);
            const rows = Array.isArray(parsed) ? parsed : (isPlainObject(parsed) ? [parsed] : []);
            if (!rows.length || !isPlainObject(rows[0])) return null;
            for (let i = 0; i < TIMESTAMP_CANDIDATES.length; i++) {
                const col = TIMESTAMP_CANDIDATES[i];
                if (Object.prototype.hasOwnProperty.call(rows[0], col) && rows[0][col] != null) {
                    const vals = rows.map((r) => (r && r[col]) || null);
                    return { tsCol: col, tsSig: JSON.stringify(vals), isArray: Array.isArray(parsed) };
                }
            }
        } catch (e) {}
        return null;
    }

    function buildMeaningfulWriteFingerprint(tablePath, method, rawBodyText) {
        try {
            const parsed = JSON.parse(rawBodyText);
            const stripVolatile = (obj) => {
                if (Array.isArray(obj)) return obj.map(stripVolatile);
                if (!isPlainObject(obj)) return obj;
                const copy = {};
                Object.keys(obj).sort().forEach((k) => {
                    if (TIMESTAMP_CANDIDATES.includes(k)) return;
                    copy[k] = obj[k];
                });
                return copy;
            };
            return `${method}:${tablePath}:${fastHashString(JSON.stringify(stripVolatile(parsed)))}`;
        } catch (e) {
            return `${method}:${tablePath}:${fastHashString(rawBodyText)}`;
        }
    }

    // -------------------------------------------------------------------------
    // 6. WINDOW.FETCH INTERCEPTOR FOR *.SUPABASE.CO
    // -------------------------------------------------------------------------
    const nativeFetch = window.fetch.bind(window);

    function isSupabaseHost(hostname) {
        return hostname.endsWith('.supabase.co') || hostname.endsWith('.supabase.in');
    }

    function normalizeHeaders(input, init) {
        const h = new Headers();
        if (input instanceof Request) {
            input.headers.forEach((v, k) => h.set(k, v));
        }
        if (init && init.headers) {
            const ih = new Headers(init.headers);
            ih.forEach((v, k) => h.set(k, v));
        }
        return h;
    }

    function getAuthFingerprint(headers) {
        const auth = headers.get('authorization') || headers.get('apikey') || '';
        return auth ? fastHashString(auth.slice(-36)) : 'anon';
    }

    window.fetch = async function lfEgressGuardedFetch(input, init) {
        let urlStr = '';
        let method = 'GET';
        try {
            if (typeof input === 'string') urlStr = input;
            else if (input instanceof URL) urlStr = input.href;
            else if (input && typeof input.url === 'string') urlStr = input.url;
            method = String((init && init.method) || (input instanceof Request ? input.method : 'GET')).toUpperCase();
        } catch (e) {
            return nativeFetch(input, init);
        }

        let urlObj;
        try {
            urlObj = new URL(urlStr, window.location.href);
        } catch (e) {
            return nativeFetch(input, init);
        }

        if (!isSupabaseHost(urlObj.hostname)) {
            return nativeFetch(input, init);
        }

        const isRest = urlObj.pathname.startsWith('/rest/v1/');
        const tablePath = isRest ? urlObj.pathname : '';

        // Non-REST Supabase calls (Auth, Storage, Functions): pass through untouched, just meter egress
        if (!isRest) {
            const res = await nativeFetch(input, init);
            try {
                const cl = parseInt(res.headers.get('content-length') || '0', 10) || 0;
                recordMetrics({ egressBytes: cl, requestsTotal: 1 });
            } catch (e) {}
            return res;
        }

        const headers = normalizeHeaders(input, init);
        const manualNow = isManualBypassActive();

        // ----- A. HANDLE GET REQUESTS (SMART CACHE + `updated_at` PROBE + DECOMPRESS) -----
        if (method === 'GET') {
            const cacheKey = `${urlObj.href}::${getAuthFingerprint(headers)}`;
            const cached = prefs.smartCacheEnabled ? await cacheGet(cacheKey) : null;

            // Low-Egress Manual-Only Brake: serve cache if available during automatic background reads
            if (prefs.lowEgressManualOnly && !manualNow && cached) {
                recordMetrics({ savedCacheBytes: cached.rawBytes || cached.bodyText.length, cacheHits: 1 });
                return new Response(cached.bodyText, {
                    status: cached.status || 200,
                    statusText: cached.statusText || 'OK',
                    headers: new Headers(cached.headers || [['content-type', 'application/json']])
                });
            }

            // 1. Short Cooldown Hit (skips duplicate bursts on page load)
            if (prefs.smartCacheEnabled && !manualNow && cached && (Date.now() - cached.fetchedAt) < READ_COOLDOWN_MS) {
                recordMetrics({ savedCacheBytes: cached.rawBytes || cached.bodyText.length, cacheHits: 1 });
                return new Response(cached.bodyText, {
                    status: cached.status || 200,
                    statusText: cached.statusText || 'OK',
                    headers: new Headers(cached.headers || [['content-type', 'application/json']])
                });
            }

            // 2. Smart `updated_at` Pre-Check Probe (~100 bytes instead of downloading full payload!)
            const selectParam = urlObj.searchParams.get('select') || '*';
            const isSmallSingleColSelect = selectParam !== '*' && !selectParam.includes(',') && selectParam.length < 24;
            if (prefs.smartCacheEnabled && cached && cached.tsCol && cached.tsSig && !isSmallSingleColSelect) {
                try {
                    const probeUrl = new URL(urlObj.href);
                    probeUrl.searchParams.set('select', cached.tsCol);
                    const probeRes = await nativeFetch(probeUrl.href, {
                        method: 'GET',
                        headers
                    });
                    const probeText = await probeRes.text();
                    const probeBytes = new TextEncoder().encode(probeText).length;
                    recordMetrics({ egressBytes: probeBytes, requestsTotal: 1 });

                    if (probeRes.ok) {
                        const probeSnap = detectTimestampSnapshot(probeText);
                        if (probeSnap && probeSnap.tsSig === cached.tsSig) {
                            cached.fetchedAt = Date.now();
                            await cacheSet(cacheKey, cached);
                            const saved = Math.max(0, (cached.rawBytes || cached.bodyText.length) - probeBytes);
                            recordMetrics({ savedCacheBytes: saved, probeHits: 1 });
                            return new Response(cached.bodyText, {
                                status: cached.status || 200,
                                statusText: cached.statusText || 'OK',
                                headers: new Headers(cached.headers || [['content-type', 'application/json']])
                            });
                        }
                    }
                } catch (e) {
                    // Any probe hiccup cleanly falls through to standard GET below
                }
            }

            // 3. Full Network GET + Transparent Gzip Decompression + Cache Save
            const netRes = await nativeFetch(input, init);
            const { response: finalRes, rawBytes, rawText } = await maybeDecompressResponse(netRes);
            recordMetrics({ egressBytes: rawBytes, requestsTotal: 1 });

            if (prefs.smartCacheEnabled && netRes.ok && typeof rawText === 'string') {
                const tsSnap = detectTimestampSnapshot(rawText);
                const hdrArr = [];
                finalRes.headers.forEach((v, k) => hdrArr.push([k, v]));
                await cacheSet(cacheKey, {
                    tablePath,
                    fetchedAt: Date.now(),
                    status: finalRes.status,
                    statusText: finalRes.statusText,
                    headers: hdrArr,
                    bodyText: rawText,
                    rawBytes,
                    tsCol: tsSnap ? tsSnap.tsCol : null,
                    tsSig: tsSnap ? tsSnap.tsSig : null
                });
            }
            return finalRes;
        }

        // ----- B. HANDLE WRITE REQUESTS (POST / PATCH / PUT / DELETE) -----
        if (method === 'POST' || method === 'PATCH' || method === 'PUT' || method === 'DELETE') {
            await invalidateTableCache(tablePath);

            // Low-Egress Manual-Only Brake for automatic background writes (skip silent push until user clicks Sync Now)
            const preferHdr = (headers.get('prefer') || '').toLowerCase();
            const wantsRepresentation = preferHdr.includes('return=representation');

            let rawBodyText = null;
            if (init && typeof init.body === 'string') {
                rawBodyText = init.body;
            } else if (input instanceof Request && !init?.body) {
                try { rawBodyText = await input.clone().text(); } catch (e) {}
            }

            if (rawBodyText && (method === 'POST' || method === 'PATCH' || method === 'PUT')) {
                const fp = buildMeaningfulWriteFingerprint(tablePath, method, rawBodyText);
                const prev = lastWriteFingerprintByTable.get(tablePath);

                // Deduplicate identical background writes within 2 minutes (if caller doesn't require fresh representation)
                if (prefs.dedupeWritesEnabled && !manualNow && !wantsRepresentation && prev && prev.fp === fp && (Date.now() - prev.at) < 120000) {
                    recordMetrics({ skippedWrites: 1, savedCacheBytes: rawBodyText.length });
                    return new Response('', { status: 204, statusText: 'No Content (Deduplicated)' });
                }

                if (prefs.lowEgressManualOnly && !manualNow && !wantsRepresentation) {
                    recordMetrics({ skippedWrites: 1 });
                    return new Response('', { status: 204, statusText: 'Paused (Low-Egress Mode)' });
                }

                // Attempt transparent gzip + note-image compression (unless table previously rejected it)
                let bodyToSend = rawBodyText;
                let compInfo = null;
                if ((prefs.gzipEnabled || prefs.imageCompressEnabled) && !uncompressibleTables.has(tablePath)) {
                    compInfo = await compressPostgrestBody(rawBodyText, urlObj);
                    if (compInfo && compInfo.bodyText && compInfo.bodyText.length < rawBodyText.length) {
                        bodyToSend = compInfo.bodyText;
                    }
                }

                const nextInit = Object.assign({}, init || {}, {
                    method,
                    headers,
                    body: bodyToSend
                });
                const ingressBytes = new TextEncoder().encode(bodyToSend).length;
                let netRes = await nativeFetch(urlObj.href, nextInit);

                // Auto-Fallback: if compressed write gets 400/422/500 (e.g. strict column type), retry raw immediately!
                if (!netRes.ok && compInfo && compInfo.anyCompressed && (netRes.status === 400 || netRes.status === 406 || netRes.status === 422 || netRes.status >= 500)) {
                    markTableUncompressible(tablePath);
                    const fallbackInit = Object.assign({}, init || {}, {
                        method,
                        headers,
                        body: rawBodyText
                    });
                    netRes = await nativeFetch(urlObj.href, fallbackInit);
                    const decFb = await maybeDecompressResponse(netRes);
                    recordMetrics({
                        egressBytes: decFb.rawBytes,
                        ingressBytes: new TextEncoder().encode(rawBodyText).length,
                        requestsTotal: 1
                    });
                    return decFb.response;
                }

                const dec = await maybeDecompressResponse(netRes);
                if (netRes.ok) {
                    lastWriteFingerprintByTable.set(tablePath, { fp, at: Date.now() });
                }
                recordMetrics({
                    egressBytes: dec.rawBytes,
                    ingressBytes,
                    savedGzipBytes: compInfo ? compInfo.savedGzip : 0,
                    savedImageBytes: compInfo ? compInfo.savedImg : 0,
                    requestsTotal: 1
                });
                return dec.response;
            }

            // DELETE or non-string body
            const netRes = await nativeFetch(input, init);
            const dec = await maybeDecompressResponse(netRes);
            recordMetrics({ egressBytes: dec.rawBytes, requestsTotal: 1 });
            return dec.response;
        }

        return nativeFetch(input, init);
    };

    // -------------------------------------------------------------------------
    // 7. WRAP MANUAL SYNC & SIGN-IN TRIGGERS SO USER ACTIONS ALWAYS BYPASS CACHE
    // -------------------------------------------------------------------------
    function hookLexFlowSyncFunctions() {
        if (typeof window.syncAccountWithCloudSql === 'function' && !window.syncAccountWithCloudSql.__lfEgressWrapped) {
            const origSync = window.syncAccountWithCloudSql;
            let bgTimer = 0;
            const wrapped = function (forceManual) {
                if (forceManual) {
                    triggerManualBypass(MANUAL_BYPASS_MS);
                    clearTimeout(bgTimer);
                    return origSync.apply(this, arguments);
                }
                if (prefs.lowEgressManualOnly) {
                    return Promise.resolve();
                }
                // Debounce rapid background auto-syncs (wait 12s after burst settles)
                clearTimeout(bgTimer);
                const self = this;
                const args = arguments;
                return new Promise((resolve) => {
                    bgTimer = setTimeout(() => {
                        resolve(origSync.apply(self, args));
                    }, 12000);
                });
            };
            wrapped.__lfEgressWrapped = true;
            window.syncAccountWithCloudSql = wrapped;
        }

        if (typeof window.signInLexFlowSqlAccount === 'function' && !window.signInLexFlowSqlAccount.__lfEgressWrapped) {
            const origSignIn = window.signInLexFlowSqlAccount;
            const wrapped = function () {
                triggerManualBypass(20000);
                return origSignIn.apply(this, arguments);
            };
            wrapped.__lfEgressWrapped = true;
            window.signInLexFlowSqlAccount = wrapped;
        }
    }

    // Detect clicks on "Sync Now" or "Sign In / Sync Account" buttons even before functions wrap
    document.addEventListener('click', (e) => {
        const btn = e.target && e.target.closest && e.target.closest('button');
        if (!btn) return;
        const oc = (btn.getAttribute('onclick') || '');
        if (oc.includes('syncAccountWithCloudSql') || oc.includes('signInLexFlowSqlAccount')) {
            triggerManualBypass(18000);
        }
    }, true);

    // -------------------------------------------------------------------------
    // 8. COMPACT EGRESS METER & CONTROLS CARD INSIDE SETTINGS MODAL
    // -------------------------------------------------------------------------
    function renderEgressWidget() {
        const card = document.getElementById('lfEgressGuardCard');
        if (!card) return;
        ensureCurrentMonthStats();

        const pct = Math.min(100, (stats.egressBytes / FREE_PLAN_EGRESS_BYTES) * 100);
        const totalSaved = (stats.savedGzipBytes || 0) + (stats.savedCacheBytes || 0) + (stats.savedImageBytes || 0);
        const barColor = pct >= CRIT_THRESHOLD_PCT ? '#dc2626' : (pct >= WARN_THRESHOLD_PCT ? '#d97706' : '#059669');
        const gzipNote = SUPPORTS_GZIP ? 'Gzip Active' : 'Browser lacks CompressionStream';

        card.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
                <div style="display:flex;align-items:center;gap:7px;">
                    <i class="fa-solid fa-gauge-high" style="color:${barColor};"></i>
                    <strong style="font-size:12px;">Supabase Egress Guard (${stats.month})</strong>
                    <span style="padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(16,185,129,0.16);color:#047857;" class="dark:!text-emerald-300">
                        Saved ${formatBytes(totalSaved)}
                    </span>
                </div>
                <span style="font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:700;opacity:0.85;">
                    ${formatBytes(stats.egressBytes)} / 5.00 GB (${pct.toFixed(2)}%)
                </span>
            </div>

            <div style="width:100%;height:7px;border-radius:999px;background:rgba(148,163,184,0.28);overflow:hidden;margin:6px 0;">
                <div style="height:100%;width:${Math.max(pct > 0 ? 1.5 : 0, pct)}%;background:${barColor};border-radius:999px;transition:width 0.25s ease;"></div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:10.5px;opacity:0.82;margin-bottom:8px;">
                <span><strong>Gzip:</strong> ${formatBytes(stats.savedGzipBytes)} (${gzipNote})</span>
                <span><strong>Cache/Probes:</strong> ${formatBytes(stats.savedCacheBytes)} (${stats.cacheHits + stats.probeHits} hits)</span>
                <span><strong>Images:</strong> ${formatBytes(stats.savedImageBytes)}</span>
                <span><strong>Skipped Writes:</strong> ${stats.skippedWrites}</span>
            </div>

            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:11px;">
                <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-weight:600;">
                    <input type="checkbox" data-eg-pref="gzipEnabled" ${prefs.gzipEnabled ? 'checked' : ''} style="accent-color:#059669;">
                    <span>Gzip Payloads</span>
                </label>
                <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-weight:600;">
                    <input type="checkbox" data-eg-pref="smartCacheEnabled" ${prefs.smartCacheEnabled ? 'checked' : ''} style="accent-color:#0284c7;">
                    <span>Smart Read Cache</span>
                </label>
                <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-weight:600;">
                    <input type="checkbox" data-eg-pref="imageCompressEnabled" ${prefs.imageCompressEnabled ? 'checked' : ''} style="accent-color:#7c3aed;">
                    <span>Compress Note Images</span>
                </label>
                <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-weight:700;color:${prefs.lowEgressManualOnly ? '#b45309' : 'inherit'};">
                    <input type="checkbox" data-eg-pref="lowEgressManualOnly" ${prefs.lowEgressManualOnly ? 'checked' : ''} style="accent-color:#d97706;">
                    <span>Low-Egress (Manual Sync Only)</span>
                </label>
                <button type="button" id="lfEgressResetBtn" style="margin-left:auto;padding:2px 8px;border-radius:7px;font-size:10.5px;font-weight:700;border:1px solid rgba(148,163,184,0.45);background:transparent;cursor:pointer;">
                    Reset Meter
                </button>
            </div>
        `;

        card.querySelectorAll('[data-eg-pref]').forEach((cb) => {
            cb.addEventListener('change', () => {
                const k = cb.getAttribute('data-eg-pref');
                prefs[k] = cb.checked;
                savePrefs();
                renderEgressWidget();
            });
        });

        card.querySelector('#lfEgressResetBtn')?.addEventListener('click', async () => {
            stats = {
                month: getMonthKey(),
                egressBytes: 0, ingressBytes: 0,
                savedGzipBytes: 0, savedCacheBytes: 0, savedImageBytes: 0,
                requestsTotal: 0, cacheHits: 0, probeHits: 0, skippedWrites: 0,
                warned75: false, warned90: false
            };
            saveStats();
            await clearAllRestCache();
            renderEgressWidget();
            showEgressToast('Egress meter & local sync cache cleared.', false);
        });
    }

    function scheduleUiRefresh() {
        if (uiRefreshScheduled) return;
        uiRefreshScheduled = true;
        setTimeout(() => {
            uiRefreshScheduled = false;
            renderEgressWidget();
        }, 120);
    }

    function injectEgressWidgetIntoSettings() {
        if (document.getElementById('lfEgressGuardCard')) {
            renderEgressWidget();
            return;
        }
        const anchor = document.getElementById('settingsSyncStatusMsg') || document.getElementById('sqlAccountSignedInBox');
        if (!anchor || !anchor.parentElement) return;

        const card = document.createElement('div');
        card.id = 'lfEgressGuardCard';
        card.style.cssText = 'margin-top:10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(16,185,129,0.42);background:rgba(236,253,245,0.65);';
        card.className = 'dark:!bg-zinc-900/80 dark:!border-emerald-800/70';
        anchor.parentElement.appendChild(card);
        renderEgressWidget();
    }

    // Public console & module API
    window.lfEgressGuard = {
        version: VERSION,
        getStats: () => Object.assign({}, stats, {
            egressFormatted: formatBytes(stats.egressBytes),
            totalSavedFormatted: formatBytes((stats.savedGzipBytes || 0) + (stats.savedCacheBytes || 0) + (stats.savedImageBytes || 0)),
            percentOf5Gb: Number(((stats.egressBytes / FREE_PLAN_EGRESS_BYTES) * 100).toFixed(3))
        }),
        getPrefs: () => Object.assign({}, prefs),
        setPref: (k, v) => { prefs[k] = Boolean(v); savePrefs(); renderEgressWidget(); },
        clearCache: clearAllRestCache,
        allowManualSync: () => triggerManualBypass(MANUAL_BYPASS_MS),
        compressImageDataUrl
    };

    function boot() {
        hookLexFlowSyncFunctions();
        wireNoteEditorImageCompression();
        injectEgressWidgetIntoSettings();
        setTimeout(() => {
            hookLexFlowSyncFunctions();
            wireNoteEditorImageCompression();
            injectEgressWidgetIntoSettings();
        }, 800);
        setTimeout(hookLexFlowSyncFunctions, 2000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
