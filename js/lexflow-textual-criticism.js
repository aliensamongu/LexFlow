/* ============================================================================
 * LexFlow Textual Variants & Classic Commentaries Studio
 * (js/lexflow-textual-criticism.js)
 *
 * 100% Open-Licensed & Public-Domain Sources:
 * - NT Critical Apparatus: Faithlife / SBLGNT (CC BY 4.0) + CNTR/SRGNT link (CC BY 4.0)
 * - OT Masoretic Variants: OpenScriptures MorphHB / WLC Ketiv-Qere (CC BY 4.0 / PD)
 * - Modern OT & NT Variant Notes: unfoldingWord® Translation Notes (en_tn · CC BY-SA 4.0)
 * - Classic Pre-1930 Public-Domain Commentaries: Keil & Delitzsch, Adam Clarke,
 *   Jamieson-Fausset-Brown, John Gill, John Calvin, Matthew Henry via Free Use Bible API
 *   (with prominent historical disclaimer noting they predate the Dead Sea Scrolls &
 *   major 20th-century NT papyrus discoveries).
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfTextualCriticismLoaded) return;
    window.__lfTextualCriticismLoaded = true;

    const BOOK_NAMES = [
        '', 'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
        '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah',
        'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah',
        'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum',
        'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
        'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians',
        'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy',
        '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John',
        '3 John', 'Jude', 'Revelation'
    ];

    const USFM_BY_NUM = [
        '', 'GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA',
        '1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO',
        'ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO',
        'OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL',
        'MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH',
        'PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS',
        '1PE','2PE','1JN','2JN','3JN','JUD','REV'
    ];

    const OSIS_OT_BY_NUM = [
        '', 'Gen','Exod','Lev','Num','Deut','Josh','Judg','Ruth','1Sam','2Sam',
        '1Kgs','2Kgs','1Chr','2Chr','Ezra','Neh','Esth','Job','Ps','Prov',
        'Eccl','Song','Isa','Jer','Lam','Ezek','Dan','Hos','Joel','Amos',
        'Obad','Jonah','Mic','Nah','Hab','Zeph','Hag','Zech','Mal'
    ];

    // Official Faithlife/SBLGNT repository text & XML filenames
    const SBLGNT_FILE_BY_NUM = {
        40: 'Matt',  41: 'Mark',  42: 'Luke',  43: 'John',  44: 'Acts',  45: 'Rom',
        46: '1Cor',  47: '2Cor',  48: 'Gal',   49: 'Eph',   50: 'Phil',  51: 'Col',
        52: '1Thess',53: '2Thess',54: '1Tim',  55: '2Tim',  56: 'Titus', 57: 'Phlm',
        58: 'Heb',   59: 'Jas',   60: '1Pet',  61: '2Pet',  62: '1John', 63: '2John',
        64: '3John', 65: 'Jude',  66: 'Rev'
    };

    const COMMENTARIES = [
        { id: 'keil-delitzsch',        short: 'Keil & Delitzsch',   years: '1861–1878', ot: true,  nt: false, desc: 'Classic Hebrew philological & textual OT commentary (Public Domain)' },
        { id: 'adam-clarke',           short: 'Adam Clarke',        years: '1810–1826', ot: true,  nt: true,  desc: 'Classic linguistic & textual-critical notes (Public Domain)' },
        { id: 'jamieson-fausset-brown',short: 'Jamieson-Fausset-B.',years: '1871',      ot: true,  nt: true,  desc: 'Concise critical & explanatory commentary (Public Domain)' },
        { id: 'john-gill',             short: 'John Gill',          years: '1746–1766', ot: true,  nt: true,  desc: 'Detailed rabbinic, Targumic & textual notes (Public Domain)' },
        { id: 'john-calvin',           short: 'John Calvin',        years: '1540–1564', ot: true,  nt: true,  desc: 'Reformation grammatical-historical exegesis (Public Domain)' },
        { id: 'matthew-henry',         short: 'Matthew Henry',      years: '1706',      ot: true,  nt: true,  desc: 'Classic whole-Bible devotional & expositional commentary (Public Domain)' }
    ];

    const TC_DB_NAME = 'LexFlowTextualCriticismV1';
    const memCache = new Map();

    const tcState = {
        bookNum: 58,
        chapter: 1,
        verse: 1,
        activeTab: 'variants', // 'variants' | 'commentaries'
        selectedCommentary: 'adam-clarke',
        reqToken: ''
    };

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function openTcDb() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(TC_DB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('store')) db.createObjectStore('store');
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = (e) => reject(e.target.error);
        });
    }

    async function tcIdbGet(key) {
        if (memCache.has(key)) return memCache.get(key);
        try {
            const db = await openTcDb();
            const val = await new Promise((resolve) => {
                const tx = db.transaction('store', 'readonly');
                const req = tx.objectStore('store').get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
            if (val !== null) memCache.set(key, val);
            return val;
        } catch (e) {
            return null;
        }
    }

    async function tcIdbSet(key, val) {
        memCache.set(key, val);
        try {
            const db = await openTcDb();
            await new Promise((resolve) => {
                const tx = db.transaction('store', 'readwrite');
                tx.objectStore('store').put(val, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) {}
    }

    function getActiveVisibleRefSafe() {
        try {
            if (typeof window.findTopVisibleVerseBlock === 'function') {
                const blk = window.findTopVisibleVerseBlock();
                if (blk && blk.dataset && blk.dataset.bookNum) {
                    return {
                        bookNum: parseInt(blk.dataset.bookNum, 10) || 1,
                        chapter: parseInt(blk.dataset.chapterNum || '1', 10) || 1,
                        verse: parseInt(blk.dataset.verseNum || '1', 10) || 1
                    };
                }
            }
        } catch (e) {}
        return { bookNum: window.currentRenderedBookNum || 1, chapter: 1, verse: 1 };
    }

    /* =========================================================================
       DATA LOADERS (ALL CACHED IN INDEXEDDB FOR OFFLINE SPEED)
       ========================================================================= */

    // 1. Faithlife SBLGNT Critical Apparatus (CC BY 4.0) — XML + Text fallback
    async function loadSblgntBookApparatus(bookNum) {
        const fileSlug = SBLGNT_FILE_BY_NUM[bookNum];
        if (!fileSlug) return null;
        const cacheKey = `sblgnt_app_v1_${bookNum}`;
        const cached = await tcIdbGet(cacheKey);
        if (cached) return cached;

        // Try official SBLGNT XML first (contains exact <w> & <app>/<rdg> apparatus structure)
        const xmlUrls = [
            `https://cdn.jsdelivr.net/gh/Faithlife/SBLGNT@master/data/sblgnt/xml/${fileSlug}.xml`,
            `https://raw.githubusercontent.com/Faithlife/SBLGNT/master/data/sblgnt/xml/${fileSlug}.xml`
        ];
        for (let i = 0; i < xmlUrls.length; i++) {
            try {
                const res = await fetch(xmlUrls[i]);
                if (!res.ok) continue;
                const xmlStr = await res.text();
                const parsed = parseSblgntXmlApparatus(xmlStr);
                if (parsed && Object.keys(parsed).length > 0) {
                    await tcIdbSet(cacheKey, parsed);
                    return parsed;
                }
            } catch (e) {}
        }

        // Fallback: SBLGNT plain text with apparatus signs
        const txtUrls = [
            `https://cdn.jsdelivr.net/gh/Faithlife/SBLGNT@master/data/sblgnt/text/${fileSlug}.txt`,
            `https://raw.githubusercontent.com/Faithlife/SBLGNT/master/data/sblgnt/text/${fileSlug}.txt`
        ];
        for (let i = 0; i < txtUrls.length; i++) {
            try {
                const res = await fetch(txtUrls[i]);
                if (!res.ok) continue;
                const txtStr = await res.text();
                const parsed = parseSblgntPlainText(txtStr);
                if (parsed && Object.keys(parsed).length > 0) {
                    await tcIdbSet(cacheKey, parsed);
                    return parsed;
                }
            } catch (e) {}
        }
        return null;
    }

    function parseSblgntXmlApparatus(xmlStr) {
        const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
        if (!doc || doc.querySelector('parsererror')) return null;

        // Map: "chap_verse" -> { text: "...", variants: [ { sbl: "...", sblWit: "...", alts: [ { reading, wit } ] } ] }
        const out = {};
        let curKey = '';

        const ensureVerse = (k) => {
            if (!out[k]) out[k] = { textParts: [], variants: [] };
            return out[k];
        };

        const walk = (node) => {
            if (!node) return;
            if (node.nodeType === 1) {
                const tag = (node.localName || node.nodeName || '').toLowerCase();
                if (tag === 'verse-number') {
                    const id = node.getAttribute('id') || node.textContent || '';
                    const m = id.match(/(\d+):(\d+)/);
                    if (m) curKey = `${parseInt(m[1], 10)}_${parseInt(m[2], 10)}`;
                    return;
                }
                if (tag === 'note' || tag === 'title') return;
                if (tag === 'app' || tag === 'variant') {
                    if (curKey) {
                        const vObj = ensureVerse(curKey);
                        const rdgs = Array.from(node.querySelectorAll('rdg, reading'));
                        const lem = node.querySelector('lem');
                        let sblText = lem ? (lem.textContent || '').replace(/\s+/g, ' ').trim() : '';
                        let sblWit = lem ? (lem.getAttribute('wit') || lem.getAttribute('editions') || 'SBLGNT') : 'SBLGNT';
                        const alts = [];
                        rdgs.forEach((r) => {
                            const rt = (r.textContent || '').replace(/\s+/g, ' ').trim() || '— (omitted)';
                            const wit = (r.getAttribute('wit') || r.getAttribute('editions') || r.getAttribute('type') || '').trim();
                            if (!sblText && /sbl/i.test(wit)) {
                                sblText = rt;
                                sblWit = wit;
                            } else {
                                alts.push({ reading: rt, wit });
                            }
                        });
                        if (sblText || alts.length) {
                            vObj.variants.push({ sbl: sblText, sblWit, alts });
                        }
                    }
                    return;
                }
                if (tag === 'w' && curKey) {
                    const vObj = ensureVerse(curKey);
                    const prefix = node.querySelector('prefix');
                    const suffix = node.querySelector('suffix');
                    const wTxt = (node.textContent || '').replace(/\s+/g, ' ').trim();
                    if (wTxt) vObj.textParts.push(wTxt);
                    // Also inspect inline apparatus markers if present inside <w>
                    const marker = (prefix ? prefix.textContent : '') + (suffix ? suffix.textContent : '');
                    if (/[⸀⸁⸂⸃⸄⸅]/.test(marker)) {
                        // Recorded on text; <app> or plain-text notes capture exact edition readings
                    }
                    return;
                }
                Array.from(node.childNodes).forEach(walk);
            } else if (node.nodeType === 3 && curKey) {
                const t = (node.nodeValue || '').trim();
                if (t && /[⸀⸁⸂⸃⸄⸅\[\]⟦⟧\u0370-\u03FF\u1F00-\u1FFF]/.test(t)) {
                    ensureVerse(curKey).textParts.push(t);
                }
            }
        };

        walk(doc.documentElement);

        const finalized = {};
        Object.keys(out).forEach((k) => {
            const v = out[k];
            const txt = v.textParts.join(' ').replace(/\s+([,.;·?!])/g, '$1').replace(/\s+/g, ' ').trim();
            if (txt || v.variants.length) {
                finalized[k] = { text: txt, variants: v.variants };
            }
        });
        return finalized;
    }

    function parseSblgntPlainText(txtStr) {
        const out = {};
        const lines = String(txtStr || '').split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
            const ln = lines[i].trim();
            if (!ln) continue;
            // SBLGNT text format: "Heb 1:1\tΠολυμερῶς καὶ πολυτρόπως..."
            const m = ln.match(/^[1-3]?[A-Za-z]+\s+(\d+):(\d+)\s+(.+)$/);
            if (!m) continue;
            const c = parseInt(m[1], 10);
            const v = parseInt(m[2], 10);
            const text = m[3].trim();
            const variants = [];
            // Extract marked variant loci (⸂...⸃, ⸄...⸅, ⸀word, ⸁word, [word], ⟦word⟧)
            const lociRe = /(⸂[^⸃]+⸃|⸄[^⸅]+⸅|⸀\S+|⸁\S+|⟦[^⟧]+⟧|\[[^\]]+\])/g;
            let lm;
            while ((lm = lociRe.exec(text)) !== null) {
                const raw = lm[1];
                let kind = 'Textual variant locus (SBLGNT differs from WH / Treg / NIV / RP)';
                if (raw.startsWith('⸀')) kind = 'Single-word substitution/omission variant among critical editions (WH, Treg, NIV, RP)';
                else if (raw.startsWith('⸁')) kind = 'Secondary single-word variant among critical editions';
                else if (raw.startsWith('⸂')) kind = 'Multi-word textual variant unit among critical editions (WH, Treg, NIV, RP)';
                else if (raw.startsWith('⸄')) kind = 'Nested/secondary multi-word textual variant unit';
                else if (raw.startsWith('⟦')) kind = 'Double-bracketed passage — strong early manuscript evidence for omission';
                else if (raw.startsWith('[')) kind = 'Bracketed word — uncertain textual status in earliest Greek witnesses';
                variants.push({ sbl: raw, sblWit: 'SBLGNT', alts: [{ reading: kind, wit: 'Critical Apparatus Sign' }] });
            }
            out[`${c}_${v}`] = { text, variants };
        }
        return out;
    }

    // 2. OpenScriptures MorphHB / WLC Masoretic Ketiv–Qere Variants (CC BY 4.0)
    async function loadOtKetivQereForBook(bookNum) {
        const osisBook = OSIS_OT_BY_NUM[bookNum];
        if (!osisBook) return null;
        const cacheKey = `morphhb_kq_v1_${bookNum}`;
        const cached = await tcIdbGet(cacheKey);
        if (cached) return cached;

        const urls = [
            `https://cdn.jsdelivr.net/gh/openscriptures/morphhb@master/wlc/${osisBook}.xml`,
            `https://raw.githubusercontent.com/openscriptures/morphhb/master/wlc/${osisBook}.xml`
        ];
        for (let i = 0; i < urls.length; i++) {
            try {
                const res = await fetch(urls[i]);
                if (!res.ok) continue;
                const xmlText = await res.text();
                const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
                if (!doc || doc.querySelector('parsererror')) continue;

                // Map: "chap_verse" -> [ { ketiv, qere, morph, lemma } ]
                const kqMap = {};
                const verses = doc.querySelectorAll('verse');
                verses.forEach((vEl) => {
                    const osisId = vEl.getAttribute('osisID') || '';
                    const parts = osisId.split('.');
                    if (parts.length < 3) return;
                    const c = parseInt(parts[1], 10);
                    const v = parseInt(parts[2], 10);
                    if (!c || !v) return;

                    const notes = vEl.querySelectorAll('note[type="variant"]');
                    if (!notes.length) return;

                    const pairs = [];
                    notes.forEach((nEl) => {
                        const qereW = nEl.querySelector('rdg[type="x-qere"]');
                        const qereText = qereW ? (qereW.textContent || '').replace(/\//g, '').trim() : '';
                        const qereLemma = qereW ? (qereW.getAttribute('lemma') || '') : '';
                        const qereMorph = qereW ? (qereW.getAttribute('morph') || '') : '';
                        // Ketiv is typically the immediately preceding <w type="x-ketiv"> sibling
                        let ketivText = '';
                        let prev = nEl.previousElementSibling;
                        while (prev) {
                            const tag = (prev.localName || prev.nodeName || '').toLowerCase();
                            if (tag === 'w' && prev.getAttribute('type') === 'x-ketiv') {
                                ketivText = (prev.textContent || '').replace(/\//g, '').trim();
                                break;
                            }
                            if (tag === 'w') break;
                            prev = prev.previousElementSibling;
                        }
                        if (ketivText || qereText) {
                            pairs.push({
                                ketiv: ketivText || '— (Qere wela Ketiv: read though unwritten)',
                                qere: qereText || '— (Ketiv wela Qere: written though unread)',
                                lemma: qereLemma,
                                morph: qereMorph
                            });
                        }
                    });
                    if (pairs.length) {
                        kqMap[`${c}_${v}`] = pairs;
                    }
                });

                await tcIdbSet(cacheKey, kqMap);
                return kqMap;
            } catch (e) {}
        }
        return {};
    }

    // 3. unfoldingWord® Translation Notes (en_tn · CC BY-SA 4.0) — Highlights modern DSS/LXX/Papyrus manuscript notes!
    async function loadUnfoldingWordTnForBook(bookNum) {
        const usfm = USFM_BY_NUM[bookNum];
        if (!usfm) return null;
        const cacheKey = `uw_tn_v1_${usfm}`;
        const cached = await tcIdbGet(cacheKey);
        if (cached) return cached;

        const urls = [
            `https://git.door43.org/unfoldingWord/en_tn/raw/branch/master/tn_${usfm}.tsv`,
            `https://cdn.door43.org/u/unfoldingWord/en_tn/master/tn_${usfm}.tsv`
        ];
        for (let i = 0; i < urls.length; i++) {
            try {
                const res = await fetch(urls[i]);
                if (!res.ok) continue;
                const tsv = await res.text();
                const lines = tsv.split(/\r?\n/);
                if (lines.length < 2) continue;

                const hdr = lines[0].split('\t').map((h) => h.trim().toLowerCase());
                const refIdx = hdr.indexOf('reference');
                const quoteIdx = hdr.indexOf('quote');
                const noteIdx = hdr.indexOf('note');
                if (refIdx < 0 || noteIdx < 0) continue;

                const byVerse = {};
                const variantCueRe = /\b(ancient\s+cop(?:y|ies)|manuscript|manuscripts|dead\s+sea|qumran|septuagint|lxx|syriac|vulgate|samaritan|older\s+cop(?:y|ies)|some\s+versions|best\s+ancient|earliest|omits?|textual\s+variant|different\s+reading)\b/i;

                for (let r = 1; r < lines.length; r++) {
                    const cols = lines[r].split('\t');
                    if (cols.length <= noteIdx) continue;
                    const refStr = (cols[refIdx] || '').trim();
                    const m = refStr.match(/^(\d+):(\d+)/);
                    if (!m) continue;
                    const key = `${parseInt(m[1], 10)}_${parseInt(m[2], 10)}`;
                    const quote = quoteIdx >= 0 ? (cols[quoteIdx] || '').trim() : '';
                    const note = (cols[noteIdx] || '').replace(/\\n/g, '\n').trim();
                    if (!note) continue;
                    const isManuscriptNote = variantCueRe.test(note);
                    if (!byVerse[key]) byVerse[key] = [];
                    byVerse[key].push({ quote, note, isManuscriptNote });
                }

                await tcIdbSet(cacheKey, byVerse);
                return byVerse;
            } catch (e) {}
        }
        return {};
    }

    // 4. Classic Public-Domain Commentaries via Free Use Bible API (bible.helloao.org)
    async function loadCommentaryChapter(commentaryId, bookNum, chapter) {
        const usfm = USFM_BY_NUM[bookNum];
        if (!commentaryId || !usfm) return null;
        const cacheKey = `helloao_comm_v1_${commentaryId}_${usfm}_${chapter}`;
        const cached = await tcIdbGet(cacheKey);
        if (cached) return cached;

        try {
            const res = await fetch(`https://bible.helloao.org/api/c/${commentaryId}/${usfm}/${chapter}.json`);
            if (!res.ok) return null;
            const data = await res.json();
            if (!data || !data.chapter) return null;
            await tcIdbSet(cacheKey, data);
            return data;
        } catch (e) {
            return null;
        }
    }

    function extractCommentaryEntriesForVerse(chapterData, targetVerse) {
        if (!chapterData || !chapterData.chapter || !Array.isArray(chapterData.chapter.content)) return [];
        const items = chapterData.chapter.content;
        const exact = [];
        const chapterWide = [];

        items.forEach((it) => {
            if (!it || it.type !== 'verse') return;
            const vStart = parseInt(it.number, 10) || 0;
            const vEnd = parseInt(it.endNumber || it.number, 10) || vStart;
            const rawParts = Array.isArray(it.content) ? it.content : (typeof it.text === 'string' ? [it.text] : []);
            const paras = rawParts.map((p) => {
                if (typeof p === 'string') return p;
                if (p && typeof p === 'object') {
                    if (typeof p.text === 'string') return p.text;
                    if (Array.isArray(p.content)) return p.content.map((x) => (typeof x === 'string' ? x : (x && x.text ? x.text : ''))).join(' ');
                }
                return '';
            }).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);

            if (!paras.length) return;
            const entry = { vStart, vEnd, paras };
            if (targetVerse >= vStart && targetVerse <= vEnd) {
                exact.push(entry);
            } else {
                chapterWide.push(entry);
            }
        });

        return { exact, intro: chapterData.chapter.introduction || '', totalEntries: exact.length + chapterWide.length };
    }

    function formatInlineMarkdown(raw) {
        return escapeHtml(raw)
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\*([^*]+)\*/g, '<em>$1</em>')
            .replace(/\n+/g, '<br>');
    }

    /* =========================================================================
       MODAL UI (TEXTUAL VARIANTS TAB + CLASSIC COMMENTARIES TAB)
       ========================================================================= */
    function ensureTcStyles() {
        if (document.getElementById('lfTcStudioStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfTcStudioStyles';
        st.textContent = `
            #lfTcModalOverlay {
                position: fixed;
                inset: 0;
                z-index: 2147483584;
                background: rgba(15, 23, 42, 0.64);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 12px;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            }
            #lfTcModalOverlay.open { display: flex; }
            .lf-tc-dialog {
                width: min(1100px, 96vw);
                max-height: 91dvh;
                border-radius: 20px;
                background: #ffffff;
                color: #0f172a;
                border: 2px solid rgba(124, 58, 237, 0.45);
                box-shadow: 0 24px 64px rgba(15, 23, 42, 0.36);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            html.dark .lf-tc-dialog {
                background: #111827;
                color: #f3f4f6;
                border-color: rgba(167, 139, 250, 0.45);
            }
            .lf-tc-head {
                padding: 12px 18px;
                background: linear-gradient(135deg, rgba(245, 243, 255, 0.96), rgba(238, 242, 255, 0.94));
                border-bottom: 1px solid rgba(148, 163, 184, 0.28);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-shrink: 0;
            }
            html.dark .lf-tc-head {
                background: linear-gradient(135deg, #2e1065, #0f172a);
                border-bottom-color: #334155;
            }
            .lf-tc-tabs {
                padding: 9px 18px;
                border-bottom: 1px solid rgba(148, 163, 184, 0.25);
                background: #f8fafc;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-shrink: 0;
            }
            html.dark .lf-tc-tabs {
                background: #18181b;
                border-bottom-color: #27272a;
            }
            .lf-tc-tab-btn {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 6px 13px;
                border-radius: 999px;
                font-size: 12px;
                font-weight: 800;
                border: 1px solid rgba(148, 163, 184, 0.4);
                background: #ffffff;
                color: #334155;
                cursor: pointer;
                transition: all 0.13s ease;
            }
            html.dark .lf-tc-tab-btn {
                background: #27272a;
                color: #e4e4e7;
                border-color: #3f3f46;
            }
            .lf-tc-tab-btn.active {
                background: #6d28d9;
                border-color: #6d28d9;
                color: #ffffff !important;
                box-shadow: 0 3px 10px rgba(109, 40, 217, 0.30);
            }
            .lf-tc-body {
                flex: 1 1 0%;
                min-height: 0;
                overflow-y: auto;
                padding: 16px 18px;
                display: flex;
                flex-direction: column;
                gap: 13px;
            }
            .lf-tc-card {
                border-radius: 14px;
                border: 1px solid rgba(148, 163, 184, 0.28);
                background: #f8fafc;
                padding: 13px 15px;
            }
            html.dark .lf-tc-card {
                background: #1f2937;
                border-color: #374151;
            }
            .lf-tc-disclaimer {
                border-radius: 14px;
                padding: 12px 15px;
                border: 1.5px solid #f59e0b;
                background: linear-gradient(135deg, rgba(254, 243, 199, 0.85), rgba(255, 251, 235, 0.95));
                color: #78350f;
                font-size: 12px;
                line-height: 1.55;
            }
            html.dark .lf-tc-disclaimer {
                background: linear-gradient(135deg, rgba(120, 53, 15, 0.42), rgba(69, 26, 3, 0.55));
                border-color: #d97706;
                color: #fde68a;
            }
            .lf-tc-comm-pill {
                padding: 5px 11px;
                border-radius: 999px;
                font-size: 11.5px;
                font-weight: 700;
                border: 1px solid rgba(148, 163, 184, 0.45);
                background: #ffffff;
                color: #334155;
                cursor: pointer;
                transition: all 0.12s ease;
            }
            html.dark .lf-tc-comm-pill {
                background: #27272a;
                color: #e2e8f0;
                border-color: #3f3f46;
            }
            .lf-tc-comm-pill.active {
                background: #0f766e;
                border-color: #0f766e;
                color: #ffffff !important;
            }
            .lf-tc-sign {
                color: #dc2626;
                font-weight: 900;
                padding: 0 2px;
            }
            html.dark .lf-tc-sign { color: #fbbf24; }
            .lf-tc-foot {
                padding: 9px 16px;
                font-size: 11px;
                color: #475569;
                background: #f8fafc;
                border-top: 1px solid rgba(148, 163, 184, 0.25);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-shrink: 0;
            }
            html.dark .lf-tc-foot {
                background: #18181b;
                color: #94a3b8;
                border-top-color: #27272a;
            }
            #lfCntrPopoutOverlay {
                position: fixed;
                inset: 0;
                z-index: 2147483590;
                background: rgba(15, 23, 42, 0.68);
                backdrop-filter: blur(4px);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 12px;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            }
            #lfCntrPopoutOverlay.open { display: flex; }
            .lf-cntr-dialog {
                width: min(1180px, 96vw);
                height: 90dvh;
                border-radius: 20px;
                background: #ffffff;
                color: #0f172a;
                border: 2px solid rgba(79, 70, 229, 0.55);
                box-shadow: 0 28px 72px rgba(15, 23, 42, 0.45);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            html.dark .lf-cntr-dialog {
                background: #111827;
                color: #f3f4f6;
                border-color: rgba(129, 140, 248, 0.55);
            }
            .lf-cntr-head {
                padding: 11px 16px;
                background: linear-gradient(135deg, rgba(238, 242, 255, 0.98), rgba(224, 231, 255, 0.94));
                border-bottom: 1px solid rgba(148, 163, 184, 0.30);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-shrink: 0;
            }
            html.dark .lf-cntr-head {
                background: linear-gradient(135deg, #1e1b4b, #0f172a);
                border-bottom-color: #334155;
            }
            .lf-cntr-frame-wrap {
                flex: 1 1 0%;
                min-height: 0;
                background: #ffffff;
                position: relative;
                display: flex;
                flex-direction: column;
            }
            #lfCntrPopoutIframe {
                width: 100%;
                flex: 1 1 0%;
                border: none;
                background: #ffffff;
            }
        `;
        document.head.appendChild(st);
    }

    function ensureTcModalDom() {
        let ov = document.getElementById('lfTcModalOverlay');
        if (ov) return ov;
        ensureTcStyles();

        ov = document.createElement('div');
        ov.id = 'lfTcModalOverlay';
        ov.innerHTML = `
            <div class="lf-tc-dialog" role="dialog" aria-modal="true" aria-label="Textual Variants and Classic Commentaries">
                <div class="lf-tc-head">
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#6d28d9,#0f766e);color:#fff;display:flex;align-items:center;justify-content:center;">
                            <i class="fa-solid fa-scroll"></i>
                        </div>
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <strong style="font-size:15px;">Textual Variants &amp; Classic Commentaries</strong>
                                <span id="lfTcRefBadge" style="padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:800;background:#ede9fe;color:#5b21b6;">Hebrews 1:1</span>
                            </div>
                            <div style="font-size:11px;opacity:0.74;">Open-licensed SBLGNT / MorphHB Ketiv-Qere / unfoldingWord® Manuscript Notes + Classic Public-Domain Commentaries</div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <button type="button" id="lfTcPrevV" class="lf-tc-comm-pill" title="Previous Verse">&larr; Prev</button>
                        <button type="button" id="lfTcNextV" class="lf-tc-comm-pill" title="Next Verse">Next &rarr;</button>
                        <button type="button" id="lfTcCloseBtn" style="border:none;background:transparent;font-size:19px;font-weight:800;cursor:pointer;color:inherit;padding:2px 8px;" title="Close (Esc)">✕</button>
                    </div>
                </div>

                <div class="lf-tc-tabs">
                    <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                        <button type="button" class="lf-tc-tab-btn active" data-tc-tab="variants">
                            <i class="fa-solid fa-code-branch"></i>
                            <span>Textual Variants (Modern Open Apparatus)</span>
                        </button>
                        <button type="button" class="lf-tc-tab-btn" data-tc-tab="commentaries">
                            <i class="fa-solid fa-book-open"></i>
                            <span>Textual Commentaries (Classic PD)</span>
                        </button>
                    </div>
                    <button type="button" id="lfTcSyncBtn" class="lf-tc-comm-pill" title="Sync to the verse currently visible in your workspace">
                        <i class="fa-solid fa-crosshairs" style="margin-right:4px;"></i>Sync Verse
                    </button>
                </div>

                <div id="lfTcBody" class="lf-tc-body custom-scrollbar"></div>

                <div class="lf-tc-foot">
                    <div>
                        <strong>Open Licenses:</strong>
                        <a href="https://github.com/Faithlife/SBLGNT/blob/master/LICENSE" target="_blank" rel="noopener noreferrer" style="color:#6d28d9;text-decoration:underline;font-weight:700;">SBLGNT</a> (CC BY 4.0) &bull;
                        <a href="https://github.com/openscriptures/morphhb/blob/master/LICENSE.md" target="_blank" rel="noopener noreferrer" style="color:#0f766e;text-decoration:underline;font-weight:700;">MorphHB Ketiv–Qere</a> (CC BY 4.0) &bull;
                        <a href="https://www.unfoldingword.org/license" target="_blank" rel="noopener noreferrer" style="color:#0284c7;text-decoration:underline;font-weight:700;">unfoldingWord® TN</a> (CC BY-SA 4.0) &bull;
                        <a href="https://bible.helloao.org/docs/reference/commentaries/" target="_blank" rel="noopener noreferrer" style="color:#d97706;text-decoration:underline;font-weight:700;">Free Use Bible API</a> (Public Domain)
                    </div>
                    <button type="button" id="lfTcAddNotesBtn" class="lf-tc-comm-pill" title="Copy current study snippet into Clause Notes">
                        <i class="fa-solid fa-note-sticky" style="color:#d97706;margin-right:4px;"></i>Add to Clause Notes
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        ov.addEventListener('click', (e) => { if (e.target === ov) closeTextualCriticismModal(); });
        ov.querySelector('#lfTcCloseBtn').addEventListener('click', closeTextualCriticismModal);
        ov.querySelector('#lfTcPrevV').addEventListener('click', () => {
            if (tcState.verse > 1) { tcState.verse -= 1; renderTcModal(); }
        });
        ov.querySelector('#lfTcNextV').addEventListener('click', () => {
            tcState.verse += 1;
            renderTcModal();
        });
        ov.querySelector('#lfTcSyncBtn').addEventListener('click', () => {
            const ref = getActiveVisibleRefSafe();
            tcState.bookNum = ref.bookNum;
            tcState.chapter = ref.chapter;
            tcState.verse = ref.verse;
            renderTcModal();
        });
        ov.querySelectorAll('[data-tc-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                tcState.activeTab = btn.getAttribute('data-tc-tab');
                renderTcModal();
            });
        });
        ov.querySelector('#lfTcAddNotesBtn').addEventListener('click', () => {
            const bName = BOOK_NAMES[tcState.bookNum] || 'Book';
            const refStr = `${bName} ${tcState.chapter}:${tcState.verse}`;
            const bodyEl = document.getElementById('lfTcBody');
            const plain = bodyEl ? bodyEl.innerText.replace(/\s+/g, ' ').trim().slice(0, 650) : '';
            const snippet = `<div style="padding:8px 10px;border-left:3px solid #6d28d9;background:rgba(109,40,217,0.06);border-radius:4px;"><strong>📜 ${tcState.activeTab === 'variants' ? 'Textual Variants' : 'Textual Commentary'} (${escapeHtml(refStr)}):</strong> ${escapeHtml(plain)}${plain.length >= 650 ? '…' : ''}</div>`;
            closeTextualCriticismModal();
            if (typeof window.addNoteToPassageClauseNotes === 'function') {
                window.addNoteToPassageClauseNotes(snippet, { preferredVerse: tcState.verse, openDrawer: true });
            } else {
                const m = document.getElementById('masterNoteEditor');
                if (m) {
                    m.innerHTML += snippet;
                    if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
                }
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            const cntrOv = document.getElementById('lfCntrPopoutOverlay');
            if (cntrOv && cntrOv.classList.contains('open')) {
                e.preventDefault();
                e.stopPropagation();
                closeCntrCollationPopout();
                return;
            }
            if (ov.classList.contains('open')) {
                e.preventDefault();
                e.stopPropagation();
                closeTextualCriticismModal();
            }
        }, true);

        return ov;
    }

    function highlightSblAppSigns(greekText) {
        return escapeHtml(greekText).replace(/([⸀⸁⸂⸃⸄⸅⟦⟧\[\]])/g, '<span class="lf-tc-sign">$1</span>');
    }

    async function renderTcModal() {
        const ov = ensureTcModalDom();
        const { bookNum, chapter, verse, activeTab } = tcState;
        const isOt = bookNum <= 39;
        const bName = BOOK_NAMES[bookNum] || 'Book';
        const refLabel = `${bName} ${chapter}:${verse}`;

        const badge = document.getElementById('lfTcRefBadge');
        if (badge) badge.textContent = refLabel;

        ov.querySelectorAll('[data-tc-tab]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-tc-tab') === activeTab);
        });

        const body = document.getElementById('lfTcBody');
        if (!body) return;

        const reqToken = `${activeTab}_${bookNum}_${chapter}_${verse}_${tcState.selectedCommentary}_${Date.now()}`;
        tcState.reqToken = reqToken;

        if (activeTab === 'variants') {
            body.innerHTML = `<div style="padding:28px;text-align:center;font-size:13px;opacity:0.75;"><i class="fa-solid fa-spinner fa-spin" style="margin-right:6px;color:#6d28d9;"></i>Loading open-licensed manuscript variants for <strong>${escapeHtml(refLabel)}</strong>…</div>`;

            const [primaryData, tnData] = await Promise.all([
                isOt ? loadOtKetivQereForBook(bookNum) : loadSblgntBookApparatus(bookNum),
                loadUnfoldingWordTnForBook(bookNum)
            ]);
            if (tcState.reqToken !== reqToken) return;

            const vKey = `${chapter}_${verse}`;
            let primaryHtml = '';

            if (!isOt) {
                // NT SBLGNT Critical Apparatus + CNTR Pre-AD 400 Collation Card
                const vRec = primaryData && primaryData[vKey];
                const cntrId = `${String(bookNum).padStart(2, '0')}${String(chapter).padStart(3, '0')}${String(verse).padStart(3, '0')}`;
                const cntrUrl = `https://greekcntr.org/collation/index.html?v=${cntrId}`;

                const varItemsHtml = (vRec && vRec.variants && vRec.variants.length)
                    ? vRec.variants.map((vr, idx) => `
                        <div style="padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.82);border:1px solid rgba(109,40,217,0.25);" class="dark:!bg-zinc-900/85">
                            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:3px;">
                                <span style="padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;background:#ede9fe;color:#5b21b6;">Variant #${idx + 1}</span>
                                <span style="font-family:'SBL Greek',Georgia,serif;font-size:16px;font-weight:700;">${highlightSblAppSigns(vr.sbl || '')}</span>
                                <span style="font-size:10.5px;opacity:0.72;">[${escapeHtml(vr.sblWit || 'SBLGNT')}]</span>
                            </div>
                            ${(vr.alts || []).map((a) => `
                                <div style="font-size:12px;margin-top:3px;padding-left:8px;border-left:2px solid #a78bfa;">
                                    <span style="font-family:'SBL Greek',Georgia,serif;font-weight:600;">${escapeHtml(a.reading)}</span>
                                    ${a.wit ? `<span style="margin-left:6px;font-size:10.5px;font-weight:700;color:#6d28d9;" class="dark:!text-violet-300">(${escapeHtml(a.wit)})</span>` : ''}
                                </div>
                            `).join('')}
                        </div>
                    `).join('')
                    : `<div style="font-size:12px;opacity:0.78;padding:4px 0;"><strong>No major critical-edition divergences marked in SBLGNT for ${escapeHtml(refLabel)}</strong> — Westcott-Hort, Tregelles, NIV, and Byzantine (RP) editions largely agree here. Check the CNTR collation below for individual pre-AD 400 papyrus/majuscule spellings.</div>`;

                primaryHtml = `
                    <div class="lf-tc-card" style="display:flex;flex-direction:column;gap:9px;border-left:4px solid #6d28d9;">
                        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
                            <div>
                                <strong style="font-size:13.5px;color:#5b21b6;" class="dark:!text-violet-300"><i class="fa-solid fa-code-branch" style="margin-right:6px;"></i>SBLGNT Critical Apparatus (CC BY 4.0)</strong>
                                <div style="font-size:11px;opacity:0.72;">Compares SBLGNT against Westcott-Hort (WH), Tregelles (Treg), NIV Greek, and Robinson-Pierpont Byzantine (RP)</div>
                            </div>
                            <button type="button" id="lfTcOpenCntrPopoutBtn" class="lf-tc-comm-pill" style="background:#4f46e5;color:#fff;border-color:#4f46e5;" title="Open CNTR Pre-AD 400 Manuscript Collation right inside LexFlow">
                                <i class="fa-solid fa-microscope" style="margin-right:5px;"></i>CNTR Pre-AD 400 Collation
                            </button>
                        </div>
                        ${vRec && vRec.text ? `
                            <div style="padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.85);border:1px solid rgba(148,163,184,0.28);font-family:'SBL Greek',Georgia,serif;font-size:17.5px;line-height:1.7;" class="dark:!bg-zinc-900/90">
                                ${highlightSblAppSigns(vRec.text)}
                            </div>
                            <div style="font-size:10.5px;opacity:0.7;">
                                <strong>Apparatus Key:</strong> <span class="lf-tc-sign">⸀</span> single-word variant &bull; <span class="lf-tc-sign">⸂…⸃</span> multi-word variant &bull; <span class="lf-tc-sign">[…]</span> uncertain &bull; <span class="lf-tc-sign">⟦…⟧</span> strong early omission evidence
                            </div>
                        ` : ''}
                        <div style="display:flex;flex-direction:column;gap:7px;">${varItemsHtml}</div>
                    </div>
                `;
            } else {
                // OT WLC / MorphHB Ketiv-Qere + Tagged LXX Jump Card
                const pairs = (primaryData && primaryData[vKey]) || [];
                const chapKqVerses = Object.keys(primaryData || {})
                    .filter((k) => k.startsWith(`${chapter}_`))
                    .map((k) => parseInt(k.split('_')[1], 10))
                    .filter(Boolean)
                    .sort((a, b) => a - b);

                primaryHtml = `
                    <div class="lf-tc-card" style="display:flex;flex-direction:column;gap:9px;border-left:4px solid #0f766e;">
                        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
                            <div>
                                <strong style="font-size:13.5px;color:#0f766e;" class="dark:!text-teal-300"><i class="fa-solid fa-scroll" style="margin-right:6px;"></i>Masoretic Ketiv–Qere Textual Variants (WLC / MorphHB · CC BY 4.0)</strong>
                                <div style="font-size:11px;opacity:0.72;">Compares the traditional written consonantal text (<em>Ketiv</em>) with the Masoretic marginal reading (<em>Qere</em>)</div>
                            </div>
                            <button type="button" id="lfTcOpenLxxBtn" class="lf-tc-comm-pill" style="background:#0f766e;color:#fff;border-color:#0f766e;">
                                <i class="fa-solid fa-columns" style="margin-right:5px;"></i>Compare Hebrew MT vs. Septuagint (LXX)
                            </button>
                        </div>
                        ${pairs.length ? pairs.map((p, idx) => `
                            <div style="padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.85);border:1px solid rgba(15,118,110,0.3);display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;" class="dark:!bg-zinc-900/90">
                                <div>
                                    <div style="font-size:10.5px;font-weight:800;color:#b45309;text-transform:uppercase;">Ketiv (Written Consonants) #${idx + 1}</div>
                                    <div dir="rtl" style="font-family:'SBL Hebrew','Frank Ruhl Libre',serif;font-size:23px;font-weight:700;margin-top:2px;">${escapeHtml(p.ketiv)}</div>
                                </div>
                                <div>
                                    <div style="font-size:10.5px;font-weight:800;color:#0f766e;text-transform:uppercase;">Qere (Masoretic Margin Read)</div>
                                    <div dir="rtl" style="font-family:'SBL Hebrew','Frank Ruhl Libre',serif;font-size:23px;font-weight:700;margin-top:2px;">${escapeHtml(p.qere)}</div>
                                </div>
                            </div>
                        `).join('') : `<div style="font-size:12px;opacity:0.78;">No Ketiv–Qere marginal variant in <strong>${escapeHtml(refLabel)}</strong>.</div>`}
                        ${chapKqVerses.length ? `
                            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;padding-top:4px;border-top:1px solid rgba(148,163,184,0.22);font-size:11px;">
                                <span style="font-weight:700;opacity:0.78;">Ketiv–Qere verses in ${escapeHtml(bName)} ${chapter}:</span>
                                ${chapKqVerses.map((vn) => `<button type="button" class="lf-tc-comm-pill ${vn === verse ? 'active' : ''}" data-tc-jump-v="${vn}" style="padding:2px 8px;font-size:10.5px;">v${vn}</button>`).join('')}
                            </div>
                        ` : ''}
                    </div>
                `;
            }

            // Modern unfoldingWord® Translation Notes (CC BY-SA 4.0) — Manuscript Notes prioritized first!
            const rawTn = (tnData && tnData[vKey]) || [];
            const msNotes = rawTn.filter((n) => n.isManuscriptNote);
            const otherNotes = rawTn.filter((n) => !n.isManuscriptNote);

            const tnCardHtml = `
                <div class="lf-tc-card" style="display:flex;flex-direction:column;gap:8px;border-left:4px solid #0284c7;">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
                        <div>
                            <strong style="font-size:13.5px;color:#0369a1;" class="dark:!text-sky-300"><i class="fa-solid fa-file-lines" style="margin-right:6px;"></i>Modern Manuscript &amp; Translation Notes (unfoldingWord® TN · CC BY-SA 4.0)</strong>
                            <div style="font-size:11px;opacity:0.72;">Contemporary scholarship incorporating Dead Sea Scrolls, Septuagint (LXX), and early NT papyri</div>
                        </div>
                        <span style="padding:2px 9px;border-radius:999px;font-size:10.5px;font-weight:800;background:${msNotes.length ? '#fef3c7;color:#92400e;' : '#e0f2fe;color:#0369a1;'}">
                            ${msNotes.length} Manuscript Note${msNotes.length === 1 ? '' : 's'} &bull; ${rawTn.length} Total
                        </span>
                    </div>
                    ${msNotes.length ? msNotes.map((n) => `
                        <div style="padding:9px 11px;border-radius:10px;background:rgba(254,243,199,0.55);border:1px solid rgba(245,158,11,0.5);" class="dark:!bg-amber-950/35 dark:!border-amber-700/70">
                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                                <span style="padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;background:#f59e0b;color:#fff;">★ Manuscript / Variant Note</span>
                                ${n.quote ? `<strong style="font-family:Georgia,serif;font-size:13px;">${escapeHtml(n.quote)}</strong>` : ''}
                            </div>
                            <div style="font-size:12.5px;line-height:1.58;">${formatInlineMarkdown(n.note)}</div>
                        </div>
                    `).join('') : `<div style="font-size:12px;opacity:0.72;">No explicit manuscript-variant flag in unfoldingWord® TN for ${escapeHtml(refLabel)}.</div>`}
                    ${otherNotes.length ? `
                        <details style="margin-top:2px;">
                            <summary style="cursor:pointer;font-size:11.5px;font-weight:700;color:#0369a1;" class="dark:!text-sky-300">Show ${otherNotes.length} Exegetical &amp; Idiom Translation Note${otherNotes.length === 1 ? '' : 's'} for ${escapeHtml(refLabel)}</summary>
                            <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
                                ${otherNotes.slice(0, 12).map((n) => `
                                    <div style="padding:8px 10px;border-radius:9px;background:rgba(255,255,255,0.8);border:1px solid rgba(148,163,184,0.25);font-size:12px;line-height:1.55;" class="dark:!bg-zinc-900/80">
                                        ${n.quote ? `<div style="font-weight:800;font-family:Georgia,serif;margin-bottom:2px;">${escapeHtml(n.quote)}</div>` : ''}
                                        <div>${formatInlineMarkdown(n.note)}</div>
                                    </div>
                                `).join('')}
                            </div>
                        </details>
                    ` : ''}
                </div>
            `;

            body.innerHTML = primaryHtml + tnCardHtml;

            body.querySelectorAll('[data-tc-jump-v]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    tcState.verse = parseInt(btn.getAttribute('data-tc-jump-v'), 10) || 1;
                    renderTcModal();
                });
            });
            body.querySelector('#lfTcOpenCntrPopoutBtn')?.addEventListener('click', () => {
                openCntrCollationPopout(bookNum, chapter, verse);
            });
            body.querySelector('#lfTcOpenLxxBtn')?.addEventListener('click', () => {
                closeTextualCriticismModal();
                const lxxBtn = document.getElementById('lfLxxOpenBtn');
                if (lxxBtn) lxxBtn.click();
            });
            return;
        }

        // =====================================================================
        // TAB 2: CLASSIC PUBLIC-DOMAIN TEXTUAL COMMENTARIES (WITH DISCLAIMER!)
        // =====================================================================
        const availableComms = COMMENTARIES.filter((c) => (isOt ? c.ot : c.nt));
        if (!availableComms.some((c) => c.id === tcState.selectedCommentary)) {
            tcState.selectedCommentary = isOt ? 'keil-delitzsch' : 'adam-clarke';
        }
        const activeComm = availableComms.find((c) => c.id === tcState.selectedCommentary) || availableComms[0];

        const disclaimerHtml = `
            <div class="lf-tc-disclaimer">
                <div style="display:flex;align-items:flex-start;gap:9px;">
                    <i class="fa-solid fa-triangle-exclamation" style="font-size:15px;margin-top:2px;flex-shrink:0;"></i>
                    <div>
                        <strong>Historical Scholarship Disclaimer (Pre–Dead Sea Scrolls &amp; Pre–20th-Century Papyri):</strong>
                        These classic public-domain commentaries (written between <strong>1540 and 1878</strong>)
                        <strong>predate the discovery of the Dead Sea Scrolls (1947)</strong> as well as major 20th-century New Testament papyrus discoveries
                        (including the <strong>Chester Beatty Papyri</strong> &#x1D513;<sup>45</sup>–&#x1D513;<sup>47</sup> and <strong>Bodmer Papyri</strong> &#x1D513;<sup>66</sup>, &#x1D513;<sup>72</sup>, &#x1D513;<sup>75</sup>).
                        They remain rich resources for historical exegesis, Hebrew/Greek philology, and cross-references—for modern manuscript evidence, switch to the
                        <button type="button" id="lfTcJumpToVariantsLink" style="border:none;background:transparent;padding:0;font-weight:800;text-decoration:underline;cursor:pointer;color:inherit;">Textual Variants</button> tab.
                    </div>
                </div>
            </div>
        `;

        const selectorBarHtml = `
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                ${availableComms.map((c) => `
                    <button type="button" class="lf-tc-comm-pill ${c.id === activeComm.id ? 'active' : ''}" data-tc-comm="${c.id}" title="${escapeHtml(c.desc)}">
                        ${escapeHtml(c.short)} <span style="opacity:0.72;font-size:10px;">(${c.years})</span>
                    </button>
                `).join('')}
            </div>
        `;

        body.innerHTML = disclaimerHtml + selectorBarHtml + `
            <div class="lf-tc-card" style="padding:26px;text-align:center;font-size:12.5px;opacity:0.75;">
                <i class="fa-solid fa-spinner fa-spin" style="margin-right:6px;color:#0f766e;"></i>Loading <strong>${escapeHtml(activeComm.short)}</strong> on ${escapeHtml(refLabel)}…
            </div>
        `;

        body.querySelector('#lfTcJumpToVariantsLink')?.addEventListener('click', () => {
            tcState.activeTab = 'variants';
            renderTcModal();
        });
        body.querySelectorAll('[data-tc-comm]').forEach((btn) => {
            btn.addEventListener('click', () => {
                tcState.selectedCommentary = btn.getAttribute('data-tc-comm');
                renderTcModal();
            });
        });

        const commData = await loadCommentaryChapter(activeComm.id, bookNum, chapter);
        if (tcState.reqToken !== reqToken) return;

        let commContentHtml = '';
        if (!commData) {
            commContentHtml = `
                <div class="lf-tc-card" style="font-size:12.5px;opacity:0.8;">
                    <strong>${escapeHtml(activeComm.short)}</strong> does not have an indexed entry for <strong>${escapeHtml(bName)} ${chapter}</strong> (or you are currently offline). Try another classic commentator above!
                </div>
            `;
        } else {
            const parsed = extractCommentaryEntriesForVerse(commData, verse);
            if (parsed.exact.length > 0) {
                commContentHtml = parsed.exact.map((entry) => `
                    <div class="lf-tc-card" style="display:flex;flex-direction:column;gap:8px;border-left:4px solid #0f766e;">
                        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                            <strong style="font-size:13.5px;color:#0f766e;" class="dark:!text-teal-300">
                                ${escapeHtml(activeComm.short)} (${activeComm.years}) &mdash; ${escapeHtml(bName)} ${chapter}:${entry.vStart}${entry.vEnd > entry.vStart ? '–' + entry.vEnd : ''}
                            </strong>
                            <span style="font-size:10.5px;opacity:0.7;">Public Domain &bull; Pre-DSS / Pre-Papyri</span>
                        </div>
                        <div style="font-family:Georgia,serif;font-size:14.5px;line-height:1.72;display:flex;flex-direction:column;gap:8px;">
                            ${entry.paras.map((p) => `<p style="margin:0;">${escapeHtml(p)}</p>`).join('')}
                        </div>
                    </div>
                `).join('');
            } else if (parsed.intro) {
                commContentHtml = `
                    <div class="lf-tc-card" style="border-left:4px solid #0f766e;">
                        <strong style="font-size:13px;color:#0f766e;" class="dark:!text-teal-300">${escapeHtml(activeComm.short)} &mdash; Chapter ${chapter} Introduction</strong>
                        <p style="font-family:Georgia,serif;font-size:14px;line-height:1.7;margin-top:6px;">${escapeHtml(parsed.intro)}</p>
                    </div>
                `;
            } else {
                commContentHtml = `
                    <div class="lf-tc-card" style="font-size:12.5px;opacity:0.8;">
                        No verse-specific note from <strong>${escapeHtml(activeComm.short)}</strong> on ${escapeHtml(refLabel)}. Try another commentator pill above or step to an adjacent verse.
                    </div>
                `;
            }
        }

        body.innerHTML = disclaimerHtml + selectorBarHtml + commContentHtml;
        body.querySelector('#lfTcJumpToVariantsLink')?.addEventListener('click', () => {
            tcState.activeTab = 'variants';
            renderTcModal();
        });
        body.querySelectorAll('[data-tc-comm]').forEach((btn) => {
            btn.addEventListener('click', () => {
                tcState.selectedCommentary = btn.getAttribute('data-tc-comm');
                renderTcModal();
            });
        });
    }

    /* =========================================================================
       IN-APP CNTR PRE-AD 400 MANUSCRIPT COLLATION POP-OUT
       ========================================================================= */
    const cntrState = { bookNum: 58, chapter: 1, verse: 1 };

    function buildCntrCollationUrl(bookNum, chapter, verse) {
        const cntrId = `${String(bookNum).padStart(2, '0')}${String(chapter).padStart(3, '0')}${String(verse).padStart(3, '0')}`;
        return `https://greekcntr.org/collation/index.html?v=${cntrId}`;
    }

    function ensureCntrPopoutDom() {
        let ov = document.getElementById('lfCntrPopoutOverlay');
        if (ov) return ov;
        ensureTcStyles();

        ov = document.createElement('div');
        ov.id = 'lfCntrPopoutOverlay';
        ov.innerHTML = `
            <div class="lf-cntr-dialog" role="dialog" aria-modal="true" aria-label="CNTR Pre-AD 400 Manuscript Collation">
                <div class="lf-cntr-head">
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div style="width:30px;height:30px;border-radius:9px;background:#4f46e5;color:#fff;display:flex;align-items:center;justify-content:center;">
                            <i class="fa-solid fa-microscope"></i>
                        </div>
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <strong style="font-size:14.5px;">CNTR Pre-AD 400 Manuscript Collation</strong>
                                <span id="lfCntrRefBadge" style="padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800;background:#e0e7ff;color:#3730a3;">Hebrews 1:1</span>
                            </div>
                            <div style="font-size:11px;opacity:0.74;">Center for New Testament Restoration (CC BY 4.0) &bull; Papyrus &amp; Majuscule Collation Viewer</div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <button type="button" id="lfCntrPrevV" class="lf-tc-comm-pill" title="Previous Verse">&larr; Prev</button>
                        <button type="button" id="lfCntrNextV" class="lf-tc-comm-pill" title="Next Verse">Next &rarr;</button>
                        <a id="lfCntrExternalLink" href="https://greekcntr.org/collation/index.html" target="_blank" rel="noopener noreferrer" class="lf-tc-comm-pill" style="background:#4f46e5;color:#fff;border-color:#4f46e5;text-decoration:none;" title="Open this verse directly on greekcntr.org in a new browser tab">
                            <span>Open Site</span> <span style="margin-left:3px;">&nearr;</span>
                        </a>
                        <button type="button" id="lfCntrCloseBtn" style="border:none;background:transparent;font-size:19px;font-weight:800;cursor:pointer;color:inherit;padding:2px 8px;" title="Close Pop-Out (Esc)">✕</button>
                    </div>
                </div>
                <div class="lf-cntr-frame-wrap">
                    <div id="lfCntrOfflineNotice" style="display:none;padding:36px 20px;text-align:center;font-size:13px;color:#475569;">
                        <i class="fa-solid fa-plane" style="font-size:22px;color:#d97706;margin-bottom:8px;display:block;"></i>
                        <strong>You are currently offline.</strong><br>
                        The live CNTR Pre-AD 400 Collation viewer requires an internet connection. Your cached SBLGNT apparatus &amp; unfoldingWord notes remain available offline!
                    </div>
                    <iframe id="lfCntrPopoutIframe" src="about:blank" title="CNTR Pre-AD 400 Manuscript Collation" loading="lazy"></iframe>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        ov.addEventListener('click', (e) => { if (e.target === ov) closeCntrCollationPopout(); });
        ov.querySelector('#lfCntrCloseBtn').addEventListener('click', closeCntrCollationPopout);
        ov.querySelector('#lfCntrPrevV').addEventListener('click', () => {
            if (cntrState.verse > 1) {
                cntrState.verse -= 1;
                loadCntrPopoutVerse();
            }
        });
        ov.querySelector('#lfCntrNextV').addEventListener('click', () => {
            cntrState.verse += 1;
            loadCntrPopoutVerse();
        });

        return ov;
    }

    function loadCntrPopoutVerse() {
        const { bookNum, chapter, verse } = cntrState;
        const bName = BOOK_NAMES[bookNum] || 'NT';
        const url = buildCntrCollationUrl(bookNum, chapter, verse);

        const badge = document.getElementById('lfCntrRefBadge');
        if (badge) badge.textContent = `${bName} ${chapter}:${verse}`;

        const extLink = document.getElementById('lfCntrExternalLink');
        if (extLink) extLink.href = url;

        const iframe = document.getElementById('lfCntrPopoutIframe');
        const offlineBox = document.getElementById('lfCntrOfflineNotice');
        const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

        if (isOffline) {
            if (offlineBox) offlineBox.style.display = 'block';
            if (iframe) iframe.style.display = 'none';
        } else {
            if (offlineBox) offlineBox.style.display = 'none';
            if (iframe) {
                iframe.style.display = 'block';
                iframe.src = url;
            }
        }
    }

    function openCntrCollationPopout(bookNum, chapter, verse) {
        cntrState.bookNum = parseInt(bookNum, 10) || tcState.bookNum || 40;
        cntrState.chapter = parseInt(chapter, 10) || tcState.chapter || 1;
        cntrState.verse = parseInt(verse, 10) || tcState.verse || 1;
        const ov = ensureCntrPopoutDom();
        ov.classList.add('open');
        loadCntrPopoutVerse();
    }

    function closeCntrCollationPopout() {
        const ov = document.getElementById('lfCntrPopoutOverlay');
        if (ov) ov.classList.remove('open');
    }

    window.openCntrCollationPopout = openCntrCollationPopout;
    window.closeCntrCollationPopout = closeCntrCollationPopout;

    function openTextualCriticismModal(bookNum = null, chapter = null, verse = null, initialTab = null) {
        const ref = (bookNum && chapter)
            ? { bookNum: parseInt(bookNum, 10), chapter: parseInt(chapter, 10), verse: parseInt(verse || 1, 10) }
            : getActiveVisibleRefSafe();
        tcState.bookNum = ref.bookNum;
        tcState.chapter = ref.chapter;
        tcState.verse = ref.verse;
        if (initialTab === 'variants' || initialTab === 'commentaries') {
            tcState.activeTab = initialTab;
        }
        const ov = ensureTcModalDom();
        ov.classList.add('open');
        renderTcModal();
    }

    function closeTextualCriticismModal() {
        const ov = document.getElementById('lfTcModalOverlay');
        if (ov) ov.classList.remove('open');
    }

    window.openTextualCriticismModal = openTextualCriticismModal;
    window.closeTextualCriticismModal = closeTextualCriticismModal;

    /* =========================================================================
       WIRE ENTRY POINTS (POWER QUICK BAR + LEFT TOOLS SIDEBAR + CONTEXT MENU)
       ========================================================================= */
    function injectTextualCriticismEntryPoints() {
        // 1. Sticky Power Quick Bar button
        const leftSlot = document.getElementById('lfPowerBarLeft');
        if (leftSlot && !document.getElementById('lfQuickTcToolbarBtn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'lfQuickTcToolbarBtn';
            btn.className = 'glass-control inline-flex items-center space-x-1.5 cursor-pointer px-2.5 py-1 text-violet-700 dark:text-violet-300 font-bold text-xs';
            btn.title = 'Open Textual Variants (SBLGNT, MorphHB Ketiv-Qere, unfoldingWord TN) & Classic Commentaries (Keil-Delitzsch, Clarke, JFB, Gill, Calvin, Henry)';
            btn.innerHTML = '<i class="fa-solid fa-code-branch text-violet-500"></i><span>Variants &amp; Comm.</span>';
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openTextualCriticismModal(null, null, null, 'variants');
            });
            leftSlot.appendChild(btn);
        }

        // 2. Left Tools Sidebar button
        const sideAnchor = document.getElementById('sidebarVerseWbBtn') || document.getElementById('sidebarBibleMapsBtn');
        if (sideAnchor && !document.getElementById('sidebarTcStudioBtn')) {
            const sBtn = document.createElement('button');
            sBtn.type = 'button';
            sBtn.id = 'sidebarTcStudioBtn';
            sBtn.className = 'glass-control w-full text-violet-700 dark:text-violet-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
            sBtn.title = 'Open Open-Licensed Textual Variants & Classic Public-Domain Commentaries';
            sBtn.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-code-branch text-violet-500 w-4 text-center"></i><span>Variants &amp; Commentaries</span></span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">MSS</span>';
            sBtn.addEventListener('click', () => openTextualCriticismModal(null, null, null, 'variants'));
            sideAnchor.parentNode.insertBefore(sBtn, sideAnchor.nextSibling);
        }

        // 3. Right-Click Context Menu item
        const ctxMenu = document.getElementById('contextMenu');
        if (ctxMenu && !document.getElementById('ctxItemTextualCriticism')) {
            const item = document.createElement('div');
            item.id = 'ctxItemTextualCriticism';
            item.className = 'ctx-item text-violet-600 dark:text-violet-400 font-semibold';
            item.innerHTML = '<i class="fa-solid fa-code-branch text-xs"></i><span>Textual Variants &amp; Commentaries</span>';
            item.addEventListener('click', () => {
                if (typeof window.hideContextMenu === 'function') window.hideContextMenu();
                openTextualCriticismModal(null, null, null, 'variants');
            });
            const firstItem = ctxMenu.firstChild;
            if (firstItem && firstItem.nextSibling) ctxMenu.insertBefore(item, firstItem.nextSibling);
            else ctxMenu.appendChild(item);
        }
    }

    function bootTcModule() {
        injectTextualCriticismEntryPoints();
        setTimeout(injectTextualCriticismEntryPoints, 900);
        setTimeout(injectTextualCriticismEntryPoints, 2100);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootTcModule, 500));
    } else {
        setTimeout(bootTcModule, 500);
    }
})();
