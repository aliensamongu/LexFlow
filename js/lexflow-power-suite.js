/* ============================================================================
 * LexFlow Power Study Suite (js/lexflow-power-suite.js)
 *
 * Includes:
 * 1. Dedicated Undo / Redo Phrasing Stack (Cmd/Ctrl+Z & Cmd/Ctrl+Shift+Z)
 * 2. 1-Click Passage Briefing Panel (Repeated Roots, Imperatives, OT-in-NT,
 *    Bible Maps & TSK Hotspots for the active chapter)
 * 3. Inline 6-Version Verse Diff (BSB, KJV, WEB, ASV, YLT, EMTV) +
 *    Treasury of Scripture Knowledge (TSK) Cross-References Workbench
 *
 * Open-Licensed Data & Attribution:
 * - Cross-References: OpenBible.info / Treasury of Scripture Knowledge (CC BY 4.0)
 *   via Scrollmapper (https://github.com/scrollmapper/bible_databases)
 * - Public-Domain Bible Translations: BSB, KJV, WEB, ASV, YLT via Bolls.life & EMTV
 * - Original Morphology: MorphGNT/SBLGNT (CC BY-SA) & OpenScriptures MorphHB (CC BY 4.0)
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfPowerSuiteLoaded) return;
    window.__lfPowerSuiteLoaded = true;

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

    const OSIS_TO_BOOK = {
        gen: 1, exod: 2, exo: 2, lev: 3, num: 4, deut: 5, deu: 5, josh: 6, jos: 6, judg: 7, jdg: 7, ruth: 8, rut: 8,
        '1sam': 9, '1sa': 9, '2sam': 10, '2sa': 10, '1kgs': 11, '1ki': 11, '2kgs': 12, '2ki': 12,
        '1chr': 13, '1ch': 13, '2chr': 14, '2ch': 14, ezra: 15, ezr: 15, neh: 16, esth: 17, est: 17,
        job: 18, ps: 19, psa: 19, prov: 20, pro: 20, eccl: 21, ecc: 21, song: 22, sng: 22,
        isa: 23, jer: 24, lam: 25, ezek: 26, ezk: 26, dan: 27, hos: 28, joel: 29, jol: 29, amos: 30, amo: 30,
        obad: 31, oba: 31, jonah: 32, jon: 32, mic: 33, nah: 34, nam: 34, hab: 35, zeph: 36, zep: 36,
        hag: 37, zech: 38, zec: 38, mal: 39,
        matt: 40, mat: 40, mark: 41, mrk: 41, luke: 42, luk: 42, john: 43, jhn: 43, acts: 44, act: 44,
        rom: 45, '1cor': 46, '1co': 46, '2cor': 47, '2co': 47, gal: 48, eph: 49, phil: 50, php: 50, col: 51,
        '1thess': 52, '1th': 52, '2thess': 53, '2th': 53, '1tim': 54, '1ti': 54, '2tim': 55, '2ti': 55,
        titus: 56, tit: 56, phlm: 57, phm: 57, heb: 58, jas: 59, jam: 59, '1pet': 60, '1pe': 60,
        '2pet': 61, '2pe': 61, '1john': 62, '1jn': 62, '2john': 63, '2jn': 63, '3john': 64, '3jn': 64,
        jude: 65, jud: 65, rev: 66
    };

    function getEditor() {
        return document.getElementById('flowEditor') || document.getElementById('editor');
    }

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function showPowerToast(msg, durationMs = 2400) {
        let el = document.getElementById('lfPowerToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'lfPowerToast';
            el.style.cssText = 'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:2147483595;padding:7px 15px;border-radius:999px;font-family:Inter,sans-serif;font-size:12px;font-weight:700;background:#1e293b;color:#fff;box-shadow:0 8px 22px rgba(0,0,0,0.28);pointer-events:none;transition:opacity 0.18s;max-width:92vw;text-align:center;';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.style.opacity = '1';
        clearTimeout(el.__t);
        el.__t = setTimeout(() => { el.style.opacity = '0'; }, durationMs);
    }

    function getScriptureCache() {
        try { if (typeof scriptureDataCache !== 'undefined' && scriptureDataCache) return scriptureDataCache; } catch (e) {}
        return window.scriptureDataCache || null;
    }
    function getCorpusTypeSafe() {
        try { if (typeof currentCorpusType !== 'undefined' && currentCorpusType) return currentCorpusType; } catch (e) {}
        return window.currentCorpusType || 'emtv';
    }
    function getProjectKeySafe() {
        try { if (typeof currentProjectKey !== 'undefined' && currentProjectKey) return currentProjectKey; } catch (e) {}
        return window.currentProjectKey || 'lexflow_default';
    }
    function getOtInNtDbSafe() {
        try { if (typeof otInNtMasterDatabase !== 'undefined' && otInNtMasterDatabase) return otInNtMasterDatabase; } catch (e) {}
        return window.otInNtMasterDatabase || {};
    }
    function getStrongsDictSafe(isOt) {
        try {
            if (isOt && typeof strongsHebrewDictionary !== 'undefined') return strongsHebrewDictionary;
            if (!isOt && typeof strongsGreekDictionary !== 'undefined') return strongsGreekDictionary;
        } catch (e) {}
        return isOt ? (window.strongsHebrewDictionary || null) : (window.strongsGreekDictionary || null);
    }
    function getRightClickedOrSelectedBlock() {
        try { if (typeof rightClickedBlock !== 'undefined' && rightClickedBlock) return rightClickedBlock; } catch (e) {}
        try { if (typeof lastSelectedBlock !== 'undefined' && lastSelectedBlock) return lastSelectedBlock; } catch (e) {}
        return window.rightClickedBlock || window.lastSelectedBlock || null;
    }

    function getStickyClearanceBottomY() {
        const mainEl = document.querySelector('main');
        const mainTop = mainEl ? mainEl.getBoundingClientRect().top : 0;
        const bar = document.getElementById('lfPowerQuickBar');
        const tb = document.getElementById('thoughtFlowToolbarCard') || document.querySelector('#wordProcessorPane .sticky');
        let bottomY = mainTop + 96;
        if (tb) bottomY = Math.max(bottomY, tb.getBoundingClientRect().bottom);
        if (bar) bottomY = Math.max(bottomY, bar.getBoundingClientRect().bottom);
        return bottomY;
    }

    function getActiveVisibleRef() {
        try {
            const ed = getEditor();
            if (ed && ed.children && ed.children.length > 0) {
                const probeY = getStickyClearanceBottomY() + 18;
                const kids = ed.children;
                let lo = 0, hi = kids.length - 1, idx = 0;
                while (lo <= hi) {
                    const mid = (lo + hi) >> 1;
                    if (kids[mid].getBoundingClientRect().bottom < probeY) {
                        lo = mid + 1;
                    } else {
                        idx = mid;
                        hi = mid - 1;
                    }
                }
                const picked = kids[idx];
                if (picked && picked.dataset && picked.dataset.bookNum) {
                    return {
                        bookNum: parseInt(picked.dataset.bookNum, 10) || 1,
                        chapter: parseInt(picked.dataset.chapterNum || '1', 10) || 1,
                        verse: parseInt(picked.dataset.verseNum || '1', 10) || 1
                    };
                }
            }
            const topBlk = typeof window.findTopVisibleVerseBlock === 'function' ? window.findTopVisibleVerseBlock() : null;
            if (topBlk && topBlk.dataset && topBlk.dataset.bookNum) {
                return {
                    bookNum: parseInt(topBlk.dataset.bookNum, 10) || 1,
                    chapter: parseInt(topBlk.dataset.chapterNum || '1', 10) || 1,
                    verse: parseInt(topBlk.dataset.verseNum || '1', 10) || 1
                };
            }
        } catch (e) {}
        return { bookNum: window.currentRenderedBookNum || 1, chapter: 1, verse: 1 };
    }

    function getLocalVerseTextFromCache(bookNum, chapNum, verseNum, endVerseNum) {
        const bNum = parseInt(bookNum, 10);
        const cNum = parseInt(chapNum, 10);
        const vStart = parseInt(verseNum, 10);
        const vEnd = parseInt(endVerseNum || verseNum, 10);
        const out = [];
        try {
            const cache = getScriptureCache();
            const byBook = cache && cache.versesByBook && (cache.versesByBook.emtv || cache.versesByBook[getCorpusTypeSafe()]);
            const list = byBook ? byBook.get(bNum) : (cache && cache.fullVerses && (cache.fullVerses.emtv || cache.fullVerses.srgnt));
            if (Array.isArray(list)) {
                for (let i = 0; i < list.length; i++) {
                    const r = list[i];
                    if (r.bookNum === bNum && r.chapter === cNum && r.verse >= vStart && r.verse <= vEnd) {
                        out.push(vEnd > vStart ? `[v.${r.verse}] ${r.text}` : r.text);
                    }
                }
            }
        } catch (e) {}
        return out.join(' ');
    }

    /* =========================================================================
       SHARED STYLES FOR POWER SUITE (BRIEFING, WORKBENCH, UNDO/REDO)
       ========================================================================= */
    function ensurePowerStyles() {
        if (document.getElementById('lfPowerSuiteStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfPowerSuiteStyles';
        st.textContent = `
            .lf-ps-overlay {
                position: fixed;
                inset: 0;
                z-index: 2147483582;
                background: rgba(15, 23, 42, 0.62);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 12px;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            }
            .lf-ps-overlay.open { display: flex; }
            .lf-ps-dialog {
                width: min(1140px, 96vw);
                max-height: 91dvh;
                border-radius: 20px;
                background: #ffffff;
                color: #0f172a;
                border: 2px solid rgba(99, 102, 241, 0.45);
                box-shadow: 0 24px 64px rgba(15, 23, 42, 0.36);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            html.dark .lf-ps-dialog {
                background: #111827;
                color: #f3f4f6;
                border-color: rgba(129, 140, 248, 0.45);
            }
            .lf-ps-header {
                padding: 12px 18px;
                background: linear-gradient(135deg, rgba(238, 242, 255, 0.96), rgba(240, 253, 250, 0.94));
                border-bottom: 1px solid rgba(148, 163, 184, 0.25);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-shrink: 0;
            }
            html.dark .lf-ps-header {
                background: linear-gradient(135deg, #1e1b4b, #0f172a);
                border-bottom-color: #334155;
            }
            .lf-ps-body {
                flex: 1 1 0%;
                min-height: 0;
                overflow-y: auto;
                padding: 16px 18px;
                display: flex;
                flex-direction: column;
                gap: 14px;
            }
            .lf-ps-footer {
                padding: 8px 16px;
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
            html.dark .lf-ps-footer {
                background: #18181b;
                color: #94a3b8;
                border-top-color: #27272a;
            }
            .lf-ps-card {
                border-radius: 14px;
                border: 1px solid rgba(148, 163, 184, 0.28);
                background: #f8fafc;
                padding: 12px 14px;
            }
            html.dark .lf-ps-card {
                background: #1f2937;
                border-color: #374151;
            }
            .lf-ps-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 4px 10px;
                border-radius: 999px;
                font-size: 11.5px;
                font-weight: 700;
                border: 1px solid rgba(148, 163, 184, 0.35);
                background: #ffffff;
                color: #334155;
                cursor: pointer;
                white-space: nowrap;
                transition: background-color 0.12s, color 0.12s, border-color 0.12s;
            }
            html.dark .lf-ps-pill {
                background: #27272a;
                color: #e2e8f0;
                border-color: #3f3f46;
            }
            .lf-ps-pill:hover, .lf-ps-pill.active {
                background: #4f46e5;
                color: #ffffff;
                border-color: #4f46e5;
            }
            .lf-diff-word {
                background: rgba(251, 191, 36, 0.30);
                border-bottom: 1.5px solid rgba(217, 119, 6, 0.72);
                border-radius: 3px;
                padding: 0 2px;
            }
            html.dark .lf-diff-word {
                background: rgba(245, 158, 11, 0.28);
                border-bottom-color: rgba(251, 191, 36, 0.85);
            }
            .lf-wb-grid {
                display: grid;
                grid-template-columns: minmax(0, 1.2fr) minmax(290px, 0.95fr);
                gap: 14px;
                align-items: start;
            }
            @media (max-width: 880px) {
                .lf-wb-grid { grid-template-columns: 1fr; }
            }
            .lf-wb-token {
                display: inline-flex;
                flex-direction: column;
                align-items: center;
                padding: 4px 8px;
                border-radius: 10px;
                background: #ffffff;
                border: 1px solid rgba(99, 102, 241, 0.25);
                cursor: pointer;
                transition: transform 0.1s, border-color 0.12s, background-color 0.12s;
            }
            html.dark .lf-wb-token {
                background: #111827;
                border-color: rgba(129, 140, 248, 0.3);
            }
            .lf-wb-token:hover {
                transform: translateY(-1px);
                border-color: #4f46e5;
                background: #eef2ff;
            }
            html.dark .lf-wb-token:hover {
                background: #312e81;
            }
            .lf-undo-btn[disabled] {
                opacity: 0.38 !important;
                pointer-events: none !important;
            }
            .lf-briefing-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 12px;
            }
            @media (max-width: 820px) {
                .lf-briefing-grid { grid-template-columns: 1fr; }
            }
        `;
        document.head.appendChild(st);
    }

    /* =========================================================================
       FEATURE 1: DEDICATED UNDO / REDO PHRASING STACK
       ========================================================================= */
    const MAX_UNDO = 45;
    const undoState = {
        past: [],
        future: [],
        bookSig: '',
        restoring: false,
        typingDebounce: 0,
        lastSavedHtml: ''
    };

    function getCurrentBookSig() {
        const ed = getEditor();
        const b = (ed && ed.dataset && ed.dataset.renderedBookNum) || window.currentRenderedBookNum || 1;
        const c = (ed && ed.dataset && ed.dataset.corpus) || getCorpusTypeSafe();
        const p = getProjectKeySafe();
        return `${p}|${c}|${b}`;
    }

    function captureCleanEditorSnapshotHtml() {
        const ed = getEditor();
        if (!ed) return '';
        const clone = ed.cloneNode(true);
        clone.querySelectorAll('.ot-in-nt-inline-badge, .lf-cf-inline-badge, .lf-chapter-map-wrap').forEach((n) => n.remove());
        return clone.innerHTML;
    }

    function updateUndoRedoButtonsUI() {
        const uBtn = document.getElementById('lfPhrasingUndoBtn');
        const rBtn = document.getElementById('lfPhrasingRedoBtn');
        if (uBtn) {
            uBtn.disabled = undoState.past.length === 0;
            const last = undoState.past[undoState.past.length - 1];
            uBtn.title = last ? `Undo: ${last.label} (⌘/Ctrl+Z)` : 'Undo Phrasing (⌘/Ctrl+Z)';
        }
        if (rBtn) {
            rBtn.disabled = undoState.future.length === 0;
            const next = undoState.future[undoState.future.length - 1];
            rBtn.title = next ? `Redo: ${next.label} (⌘/Ctrl+Shift+Z)` : 'Redo Phrasing (⌘/Ctrl+Shift+Z)';
        }
    }

    function resetUndoStackForCurrentBook() {
        undoState.past = [];
        undoState.future = [];
        undoState.bookSig = getCurrentBookSig();
        undoState.lastSavedHtml = captureCleanEditorSnapshotHtml();
        updateUndoRedoButtonsUI();
    }

    function recordPhrasingUndoSnapshot(label = 'Phrasing Edit') {
        if (undoState.restoring) return;
        const ed = getEditor();
        if (!ed || !ed.children || !ed.children.length) return;
        const sig = getCurrentBookSig();
        if (sig !== undoState.bookSig) {
            resetUndoStackForCurrentBook();
        }
        const html = captureCleanEditorSnapshotHtml();
        if (undoState.past.length > 0 && undoState.past[undoState.past.length - 1].html === html) return;
        const mainEl = document.querySelector('main');
        undoState.past.push({
            html,
            scrollTop: mainEl ? mainEl.scrollTop : 0,
            label,
            ts: Date.now()
        });
        if (undoState.past.length > MAX_UNDO) undoState.past.shift();
        undoState.future = [];
        undoState.lastSavedHtml = html;
        updateUndoRedoButtonsUI();
    }

    function applyRestoredSnapshot(snap, directionLabel) {
        const ed = getEditor();
        if (!ed || !snap) return;
        undoState.restoring = true;
        try {
            ed.innerHTML = snap.html;
            if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
            if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
            if (typeof window.decorateEditorWithOtInNtBadges === 'function') window.decorateEditorWithOtInNtBadges();
            if (typeof window.decorateChapterBannersWithMapPills === 'function') window.decorateChapterBannersWithMapPills();
            if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();
            const mainEl = document.querySelector('main');
            if (mainEl && typeof snap.scrollTop === 'number') {
                mainEl.scrollTop = snap.scrollTop;
            }
            showPowerToast(`${directionLabel}: ${snap.label}`, 1700);
        } finally {
            setTimeout(() => { undoState.restoring = false; }, 60);
            updateUndoRedoButtonsUI();
        }
    }

    function performPhrasingUndo() {
        const sig = getCurrentBookSig();
        if (sig !== undoState.bookSig || undoState.past.length === 0) return false;
        const mainEl = document.querySelector('main');
        const currentHtml = captureCleanEditorSnapshotHtml();
        const prev = undoState.past.pop();
        undoState.future.push({
            html: currentHtml,
            scrollTop: mainEl ? mainEl.scrollTop : 0,
            label: prev.label,
            ts: Date.now()
        });
        applyRestoredSnapshot(prev, 'Undid');
        return true;
    }

    function performPhrasingRedo() {
        const sig = getCurrentBookSig();
        if (sig !== undoState.bookSig || undoState.future.length === 0) return false;
        const mainEl = document.querySelector('main');
        const currentHtml = captureCleanEditorSnapshotHtml();
        const next = undoState.future.pop();
        undoState.past.push({
            html: currentHtml,
            scrollTop: mainEl ? mainEl.scrollTop : 0,
            label: next.label,
            ts: Date.now()
        });
        applyRestoredSnapshot(next, 'Redid');
        return true;
    }

    function installUndoRedoHooks() {
        // Wrap phrasing functions so every click/shortcut cleanly pushes an undo snapshot first
        const fnLabels = [
            ['indentLine', 'Indent Clause'],
            ['outdentLine', 'Outdent Clause'],
            ['toggleAttachDown', 'Attach Clause'],
            ['applySemanticRelation', 'Semantic Label'],
            ['clearClauseSemanticRelation', 'Clear Label'],
            ['autoSplitPassageClauses', 'Auto-Split Clauses'],
            ['applyUnderline', 'Underline'],
            ['applyStrikethrough', 'Strikethrough'],
            ['applyEllipsisCaret', 'Ellipsis & Caret'],
            ['clearSelectionFormatting', 'Clear Formatting']
        ];

        fnLabels.forEach(([fnName, label]) => {
            if (typeof window[fnName] === 'function' && !window[fnName].__lfUndoWrapped) {
                const orig = window[fnName];
                const wrapped = function (...args) {
                    recordPhrasingUndoSnapshot(label);
                    return orig.apply(this, args);
                };
                wrapped.__lfUndoWrapped = true;
                window[fnName] = wrapped;
            }
        });

        // Snapshot before drag-handle indentation / parallel alignment starts
        document.addEventListener('pointerdown', (e) => {
            if (e.target && e.target.closest && e.target.closest('.clause-drag-handle, .clause-parallel-handle')) {
                recordPhrasingUndoSnapshot('Drag Clause Indent');
            }
        }, true);

        // Snapshot before Enter / Backspace structural splits inside #flowEditor
        document.addEventListener('keydown', (e) => {
            const ed = getEditor();
            const active = document.activeElement;
            const inInput = active && (/^(INPUT|TEXTAREA|SELECT)$/i.test(active.tagName) || (active.isContentEditable && active !== ed));

            // Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z / Ctrl+Y global phrasing undo/redo
            if ((e.metaKey || e.ctrlKey) && !e.altKey && !inInput) {
                const k = e.key.toLowerCase();
                if (k === 'z' && !e.shiftKey) {
                    if (undoState.past.length > 0) {
                        e.preventDefault();
                        performPhrasingUndo();
                    }
                    return;
                }
                if ((k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey)) {
                    if (undoState.future.length > 0) {
                        e.preventDefault();
                        performPhrasingRedo();
                    }
                    return;
                }
            }

            if (ed && active === ed && (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete')) {
                clearTimeout(undoState.typingDebounce);
                recordPhrasingUndoSnapshot(e.key === 'Enter' ? 'Split Clause' : 'Edit Text');
            }
        }, true);

        // Reset undo stack cleanly whenever book changes
        window.addEventListener('lexflow:bookRendered', () => {
            setTimeout(resetUndoStackForCurrentBook, 120);
        });
    }

    window.performPhrasingUndo = performPhrasingUndo;
    window.performPhrasingRedo = performPhrasingRedo;
    window.recordPhrasingUndoSnapshot = recordPhrasingUndoSnapshot;

    /* =========================================================================
       TREASURY OF SCRIPTURE KNOWLEDGE (TSK) ENGINE (OPENBIBLE.INFO CC BY 4.0)
       ========================================================================= */
    const TSK_DB_NAME = 'LexFlowTskCacheV1';
    const TSK_URLS = [
        'https://cdn.jsdelivr.net/gh/scrollmapper/bible_databases@master/sources/extras/cross_references.txt',
        'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/sources/extras/cross_references.txt'
    ];
    const tskMemByBook = new Map(); // bookNum -> { "chap_verse": [ { toBook, toChap, toStart, toEnd, votes } ] }
    let tskIndexPromise = null;

    function openTskDb() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(TSK_DB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('books')) db.createObjectStore('books');
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = (e) => reject(e.target.error);
        });
    }

    async function tskIdbGet(key) {
        try {
            const db = await openTskDb();
            return await new Promise((resolve) => {
                const tx = db.transaction('books', 'readonly');
                const req = tx.objectStore('books').get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
        } catch (e) { return null; }
    }

    async function tskIdbSetAll(bookBuckets) {
        try {
            const db = await openTskDb();
            return await new Promise((resolve) => {
                const tx = db.transaction('books', 'readwrite');
                const store = tx.objectStore('books');
                bookBuckets.forEach((val, bNum) => store.put(val, `book_${bNum}`));
                store.put({ ready: true, savedAt: Date.now() }, '_meta');
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) { return false; }
    }

    function parseOsisPart(str) {
        const m = String(str || '').trim().match(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/);
        if (!m) return null;
        const b = OSIS_TO_BOOK[m[1].toLowerCase()];
        if (!b) return null;
        return { bookNum: b, chap: parseInt(m[2], 10), verse: parseInt(m[3], 10) };
    }

    async function ensureTskBookLoaded(bookNum) {
        const bNum = parseInt(bookNum, 10);
        if (!bNum || bNum < 1 || bNum > 66) return {};
        if (tskMemByBook.has(bNum)) return tskMemByBook.get(bNum);

        // 1. Fast IndexedDB lookup (per book, < 5ms!)
        const cachedBook = await tskIdbGet(`book_${bNum}`);
        if (cachedBook && typeof cachedBook === 'object') {
            tskMemByBook.set(bNum, cachedBook);
            return cachedBook;
        }

        // 2. One-time download & parse of OpenBible.info / TSK cross_references.txt into 66 IndexedDB book buckets
        if (!tskIndexPromise) {
            tskIndexPromise = (async () => {
                let rawTxt = null;
                for (let i = 0; i < TSK_URLS.length; i++) {
                    try {
                        const res = await fetch(TSK_URLS[i]);
                        if (res.ok) { rawTxt = await res.text(); break; }
                    } catch (e) {}
                }
                if (!rawTxt) return false;

                const buckets = new Map();
                for (let b = 1; b <= 66; b++) buckets.set(b, {});

                const lines = rawTxt.split(/\r?\n/);
                for (let i = 1; i < lines.length; i++) {
                    const ln = lines[i];
                    if (!ln || ln[0] === '#') continue;
                    const cols = ln.split('\t');
                    if (cols.length < 3) continue;
                    const votes = parseInt(cols[2], 10) || 0;
                    if (votes < 1) continue; // Keep positive consensus TSK links

                    const fromRef = parseOsisPart(cols[0]);
                    if (!fromRef) continue;

                    const toParts = cols[1].split('-');
                    const toStart = parseOsisPart(toParts[0]);
                    if (!toStart) continue;
                    const toEnd = toParts[1] ? parseOsisPart(toParts[1]) : null;

                    const bMap = buckets.get(fromRef.bookNum);
                    const vKey = `${fromRef.chap}_${fromRef.verse}`;
                    let arr = bMap[vKey];
                    if (!arr) { arr = []; bMap[vKey] = arr; }
                    arr.push([
                        toStart.bookNum,
                        toStart.chap,
                        toStart.verse,
                        (toEnd && toEnd.bookNum === toStart.bookNum && toEnd.chap === toStart.chap) ? toEnd.verse : toStart.verse,
                        votes
                    ]);
                }

                // Sort each verse's refs by vote descending & cap at top 18 strongest refs per verse for lean storage
                buckets.forEach((bMap, bn) => {
                    Object.keys(bMap).forEach((vk) => {
                        bMap[vk].sort((a, b) => b[4] - a[4]);
                        if (bMap[vk].length > 18) bMap[vk] = bMap[vk].slice(0, 18);
                    });
                    tskMemByBook.set(bn, bMap);
                });

                await tskIdbSetAll(buckets);
                return true;
            })();
        }

        await tskIndexPromise;
        return tskMemByBook.get(bNum) || {};
    }

    /* =========================================================================
       FEATURE 2: 6-VERSION VERSE DIFF + TSK CROSS-REFERENCES WORKBENCH
       ========================================================================= */
    const COMPARE_VERSIONS = [
        { slug: 'BSB',  name: 'Berean Standard Bible (PD)',          badge: '#0284c7', helloIds: ['BSB'],              thiagoId: '' },
        { slug: 'ULT',  name: 'unfoldingWord Literal Text (CC BY-SA)', badge: '#0d9488', helloIds: ['eng_ult', 'eng_ulb'], thiagoId: '' },
        { slug: 'MSB',  name: 'Majority Standard Bible (PD)',        badge: '#0369a1', helloIds: ['eng_msb'],          thiagoId: 'en_mbsb' },
        { slug: 'LSV',  name: 'Literal Standard Version (CC BY-SA)', badge: '#059669', helloIds: ['eng_lsv'],          thiagoId: 'en_lsv' },
        { slug: 'FBV',  name: 'Free Bible Version (CC BY-SA)',       badge: '#0f766e', helloIds: ['eng_fbv'],          thiagoId: '' },
        { slug: 'NET',  name: 'NET Bible® (Non-Commercial)',         badge: '#d97706', helloIds: ['eng_net'],          thiagoId: '' },
        { slug: 'LEB',  name: 'Lexham English Bible (Non-Comm.)',    badge: '#4f46e5', helloIds: [],                   thiagoId: 'en_leb' },
        { slug: 'WEB',  name: 'World English Bible (PD)',            badge: '#10b981', helloIds: ['eng_webp', 'eng_web'], thiagoId: 'en_web' },
        { slug: 'KJV',  name: 'King James Version (PD)',             badge: '#b45309', helloIds: ['eng_kjv'],          thiagoId: 'en_kjv' },
        { slug: 'ASV',  name: 'American Standard Version (PD)',      badge: '#7c3aed', helloIds: ['eng_asv'],          thiagoId: 'en_asv' },
        { slug: 'YLT',  name: "Young's Literal Translation (PD)",    badge: '#db2777', helloIds: [],                   thiagoId: 'en_ylt' },
        { slug: 'EMTV', name: 'English Majority Text (NT)',          badge: '#6366f1', helloIds: [],                   thiagoId: '' }
    ];
    const USFM_BOOK_IDS_BY_NUM = [
        '', 'GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA',
        '1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO',
        'ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO',
        'OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL',
        'MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH',
        'PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS',
        '1PE','2PE','1JN','2JN','3JN','JUD','REV'
    ];
    const chapVersionCache = new Map(); // "SLUG_b_c" -> Map(verseNum -> text)
    const wbState = {
        bookNum: 1,
        chapter: 1,
        verse: 1,
        sourceBlock: null,
        highlightDiff: true,
        showAllVersions: localStorage.getItem('lexflow_wb_show_all_v1') === 'true'
    };

    function getOrderedCompareVersions(isOt) {
        const orderArr = (typeof window.getBibleVersionOrder === 'function')
            ? window.getBibleVersionOrder()
            : COMPARE_VERSIONS.map((v) => v.slug);
        const rankMap = new Map();
        orderArr.forEach((slug, i) => rankMap.set(slug, i));
        return COMPARE_VERSIONS
            .filter((v) => !(v.slug === 'EMTV' && isOt))
            .slice()
            .sort((a, b) => {
                const ra = rankMap.has(a.slug) ? rankMap.get(a.slug) : 999;
                const rb = rankMap.has(b.slug) ? rankMap.get(b.slug) : 999;
                return ra - rb;
            });
    }

    function cleanRemoteCompareText(rawText, slug) {
        if (typeof window.cleanBollsVerseText === 'function') {
            return window.cleanBollsVerseText(rawText, slug);
        }
        return String(rawText || '')
            .replace(/<S>\s*[GHgh]?\d+\s*<\/S>/gi, '')
            .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    async function fetchSingleChapterForSlug(slug, bookNum, chapNum) {
        const key = `${slug}_${bookNum}_${chapNum}`;
        if (chapVersionCache.has(key)) return chapVersionCache.get(key);

        // EMTV: NT only via local XML cache if available
        if (slug === 'EMTV') {
            if (bookNum < 40) return null;
            try {
                if (typeof window.getEmtvXmlDoc === 'function') {
                    const doc = await window.getEmtvXmlDoc(true);
                    if (doc && typeof window.extractVersesFromEmtvXml === 'function') {
                        const rows = window.extractVersesFromEmtvXml(doc, { bookNum, chapter: chapNum, startVerse: 1, endVerse: 200 });
                        if (rows && rows.length) {
                            const m = new Map();
                            rows.forEach((r) => m.set(r.verse, r.text));
                            chapVersionCache.set(key, m);
                            return m;
                        }
                    }
                }
            } catch (e) {}
            return null;
        }

        // Check in-memory 66-book cache first
        try {
            const _sc = getScriptureCache();
            const full66 = _sc && _sc.engFull66BySlug && _sc.engFull66BySlug[slug];
            if (Array.isArray(full66) && full66.length > 0) {
                const m = new Map();
                for (let i = 0; i < full66.length; i++) {
                    const r = full66[i];
                    if (r.bookNum === bookNum && r.chapter === chapNum) m.set(r.verse, r.text);
                }
                if (m.size > 0) {
                    chapVersionCache.set(key, m);
                    return m;
                }
            }
        } catch (e) {}

        const meta = COMPARE_VERSIONS.find((v) => v.slug === slug);
        const usfmCode = USFM_BOOK_IDS_BY_NUM[bookNum] || '';
        const fetchHelloChapter = async () => {
            const ids = (meta && Array.isArray(meta.helloIds)) ? meta.helloIds : [];
            if (!ids.length || !usfmCode) return null;
            for (let i = 0; i < ids.length; i++) {
                try {
                    const res = await fetch(`https://bible.helloao.org/api/${ids[i]}/${usfmCode}/${chapNum}.simple.json`);
                    if (!res.ok) continue;
                    const data = await res.json();
                    const items = (data && data.chapter && Array.isArray(data.chapter.content)) ? data.chapter.content : [];
                    const m = new Map();
                    items.forEach((it) => {
                        if (it && it.type === 'verse' && it.number && typeof it.text === 'string') {
                            const txt = it.text.replace(/\s+/g, ' ').trim();
                            if (txt) m.set(parseInt(it.number, 10), txt);
                        }
                    });
                    if (m.size > 0) return m;
                } catch (e) {}
            }
            return null;
        };
        const fetchFull66ChapterFallback = async () => {
            try {
                if (typeof window.getEnglishFull66BibleVerses === 'function') {
                    const all66 = await window.getEnglishFull66BibleVerses(slug);
                    if (Array.isArray(all66) && all66.length > 0) {
                        const m = new Map();
                        for (let i = 0; i < all66.length; i++) {
                            const r = all66[i];
                            if (r.bookNum === bookNum && r.chapter === chapNum) m.set(r.verse, r.text);
                        }
                        if (m.size > 0) return m;
                    }
                }
            } catch (e) {}
            return null;
        };
        const fetchBollsChapter = async () => {
            if (slug === 'ULT' || slug === 'FBV' || slug === 'LEB') return null;
            try {
                const res = await fetch(`https://bolls.life/get-text/${slug}/${bookNum}/${chapNum}/`);
                if (!res.ok) return null;
                const data = await res.json();
                if (!Array.isArray(data) || data.length === 0) return null;
                const m = new Map();
                data.forEach((r) => {
                    const v = parseInt(r.verse, 10);
                    const txt = cleanRemoteCompareText(r.text, slug);
                    if (v && txt) m.set(v, txt);
                });
                return m.size > 0 ? m : null;
            } catch (e) { return null; }
        };

        let m = null;
        if (slug === 'LEB') {
            m = await fetchFull66ChapterFallback();
        } else {
            const preferHello = ['ULT', 'MSB', 'LSV', 'FBV'].includes(slug);
            m = preferHello ? await fetchHelloChapter() : await fetchBollsChapter();
            if (!m) m = preferHello ? await fetchBollsChapter() : await fetchHelloChapter();
            if (!m) m = await fetchFull66ChapterFallback();
        }
        if (m && m.size > 0) {
            chapVersionCache.set(key, m);
            return m;
        }
        return null;
    }

    function normalizeDiffWord(w) {
        return String(w || '').toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
    }

    function highlightTranslationDivergence(text, consensusSet) {
        if (!wbState.highlightDiff || !consensusSet || consensusSet.size === 0) return escapeHtml(text);
        return String(text || '').split(/(\s+)/).map((tok) => {
            if (/^\s+$/.test(tok)) return tok;
            const norm = normalizeDiffWord(tok);
            if (!norm || norm.length <= 2) return escapeHtml(tok);
            if (!consensusSet.has(norm)) {
                return `<span class="lf-diff-word" title="Word differs across translations">${escapeHtml(tok)}</span>`;
            }
            return escapeHtml(tok);
        }).join('');
    }

    function getGlossForStrong(code, isOt) {
        if (!code) return '';
        const norm = String(code).toUpperCase().replace(/^([GH])0+/, '$1');
        const dict = getStrongsDictSafe(isOt);
        if (!dict) return '';
        const item = dict[norm] || dict[norm.replace(/^([GH])(\d+)$/, (_, p, n) => p + n.padStart(4, '0'))];
        if (!item) return '';
        const raw = (item.kjv_def || item.strongs_def || '').replace(/^:\s*--+/, '').trim();
        return raw.split(/[;,]/)[0].trim().slice(0, 38);
    }

    function decodeMorphShort(morph, isOt) {
        if (!morph) return '';
        const raw = String(morph).trim();
        if (!isOt) {
            const [pos, p] = raw.split(':');
            const posMap = { 'V-': 'Verb', 'N-': 'Noun', 'A-': 'Adj', 'D-': 'Adv', 'C-': 'Conj', 'P-': 'Prep', 'RA': 'Art', 'RP': 'Pron', 'RD': 'Dem', 'RR': 'Rel', 'RI': 'Interr', 'X-': 'Part' };
            if (!p) return posMap[pos] || raw;
            const person = { '1': '1st', '2': '2nd', '3': '3rd' }[p[0]] || '';
            const tense = { 'P': 'Present', 'I': 'Imperfect', 'F': 'Future', 'A': 'Aorist', 'X': 'Perfect', 'Y': 'Pluperfect' }[p[1]] || '';
            const voice = { 'A': 'Active', 'M': 'Middle', 'P': 'Passive' }[p[2]] || '';
            const mood = { 'I': 'Indicative', 'D': 'Imperative', 'S': 'Subjunctive', 'O': 'Optative', 'N': 'Infinitive', 'P': 'Participle' }[p[3]] || '';
            const kase = { 'N': 'Nom', 'G': 'Gen', 'D': 'Dat', 'A': 'Acc', 'V': 'Voc' }[p[4]] || '';
            const num = { 'S': 'Sg', 'P': 'Pl' }[p[5]] || '';
            const gen = { 'M': 'Masc', 'F': 'Fem', 'N': 'Neut' }[p[6]] || '';
            const parts = [tense, voice, mood, person, kase, gen, num].filter(Boolean);
            return parts.length ? `${posMap[pos] || pos} · ${parts.join(' ')}` : (posMap[pos] || raw);
        } else {
            const clean = raw.replace(/^H/, '').split('/').pop() || raw;
            if (clean[0] === 'V') {
                const stem = { q: 'Qal', N: 'Niphal', p: 'Piel', P: 'Pual', h: 'Hiphil', H: 'Hophal', t: 'Hithpael' }[clean[1]] || '';
                const conj = { p: 'Perfect', q: 'Weqatal', i: 'Imperfect', w: 'Wayyiqtol', v: 'Imperative', j: 'Jussive', h: 'Cohortative', r: 'Participle', s: 'Pass. Part.', a: 'Inf. Abs.', c: 'Inf. Const.' }[clean[2]] || '';
                const per = { '1': '1st', '2': '2nd', '3': '3rd' }[clean[3]] || '';
                const gen = { m: 'm', f: 'f', c: 'c' }[clean[4]] || '';
                const num = { s: 's', p: 'p' }[clean[5]] || '';
                return ['Verb', stem, conj, per ? (per + gen + num) : ''].filter(Boolean).join(' ');
            }
            if (clean[0] === 'N') {
                const state = clean.endsWith('c') ? 'Construct' : (clean.endsWith('a') ? 'Absolute' : '');
                return ['Noun', state].filter(Boolean).join(' · ');
            }
            return raw;
        }
    }

    function ensureVerseWorkbenchDom() {
        let ov = document.getElementById('lfVerseWorkbenchOverlay');
        if (ov) return ov;
        ensurePowerStyles();

        ov = document.createElement('div');
        ov.id = 'lfVerseWorkbenchOverlay';
        ov.className = 'lf-ps-overlay';
        ov.innerHTML = `
            <div class="lf-ps-dialog" role="dialog" aria-modal="true" aria-label="6-Version Verse Diff & TSK Cross-References">
                <div class="lf-ps-header">
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#4f46e5,#0284c7);color:#fff;display:flex;align-items:center;justify-content:center;">
                            <i class="fa-solid fa-code-compare"></i>
                        </div>
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <strong style="font-size:15px;">Verse Workbench · Multi-Version Diff &amp; TSK</strong>
                                <span id="lfWbRefBadge" style="padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:800;background:#e0e7ff;color:#3730a3;">Genesis 1:1</span>
                            </div>
                            <div style="font-size:11px;opacity:0.74;">Compare open &amp; non-commercial English translations against Original Greek/Hebrew tokens &amp; Treasury of Scripture Knowledge cross-references</div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <button type="button" id="lfWbPrevBtn" class="lf-ps-pill" title="Previous Verse">&larr; Prev</button>
                        <button type="button" id="lfWbNextBtn" class="lf-ps-pill" title="Next Verse">Next &rarr;</button>
                        <button type="button" id="lfWbCountToggle" class="lf-ps-pill" title="Toggle between your Top 5 Preferred Bibles or All 12 translations">Top 5 Preferred</button>
                        <button type="button" id="lfWbDiffToggle" class="lf-ps-pill active" title="Highlight words that differ across translations">Diff Highlight: On</button>
                        <button type="button" id="lfWbVariantsBtn" class="lf-ps-pill" style="color:#6d28d9;border-color:rgba(109,40,217,0.35);" title="Open Open-Licensed Textual Variants for this verse"><i class="fa-solid fa-code-branch"></i>Variants</button>
                        <button type="button" id="lfWbCommBtn" class="lf-ps-pill" style="color:#0f766e;border-color:rgba(15,118,110,0.35);" title="Open Classic Public-Domain Textual Commentaries for this verse"><i class="fa-solid fa-book-open"></i>Comm.</button>
                        <button type="button" id="lfWbRenumberBtn" class="lf-ps-pill" style="display:none;" title="Manually change this clause's verse badge number">Renumber v#</button>
                        <button type="button" id="lfWbCloseBtn" style="border:none;background:transparent;font-size:19px;font-weight:800;cursor:pointer;color:inherit;padding:2px 8px;" title="Close (Esc)">✕</button>
                    </div>
                </div>

                <div class="lf-ps-body">
                    <!-- Original Language Interactive Token Ribbon -->
                    <div class="lf-ps-card">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px;">
                            <strong id="lfWbOrigTitle" style="font-size:11.5px;text-transform:uppercase;letter-spacing:0.04em;color:#4f46e5;">Original Language Tokens (Click any word for Lexicon)</strong>
                            <span style="font-size:10.5px;opacity:0.7;">Hover for parsing · Click to open Thayer's / BDB</span>
                        </div>
                        <div id="lfWbOrigTokens" style="display:flex;flex-wrap:wrap;gap:6px;"></div>
                    </div>

                    <!-- Two-Column Split: 6-Version Parallel Diff + TSK Cross-References -->
                    <div class="lf-wb-grid">
                        <div class="lf-ps-card" style="display:flex;flex-direction:column;gap:8px;">
                            <div style="display:flex;align-items:center;justify-content:space-between;">
                                <strong style="font-size:12.5px;"><i class="fa-solid fa-layer-group" style="color:#0284c7;margin-right:5px;"></i>Multi-Version Translation Diff</strong>
                                <span style="font-size:10.5px;opacity:0.7;">Highlighted words diverge from majority wording</span>
                            </div>
                            <div id="lfWbVersionsList" style="display:flex;flex-direction:column;gap:8px;"></div>
                        </div>

                        <div class="lf-ps-card" style="display:flex;flex-direction:column;gap:8px;">
                            <div style="display:flex;align-items:center;justify-content:space-between;">
                                <strong style="font-size:12.5px;"><i class="fa-solid fa-diagram-project" style="color:#d97706;margin-right:5px;"></i>TSK Cross-References</strong>
                                <span id="lfWbTskCount" style="font-size:10.5px;font-weight:700;opacity:0.75;">Loading…</span>
                            </div>
                            <div id="lfWbTskList" style="display:flex;flex-direction:column;gap:7px;max-height:460px;overflow-y:auto;padding-right:2px;"></div>
                        </div>
                    </div>
                </div>

                <div class="lf-ps-footer">
                    <div>
                        <strong>Credits:</strong>
                        Cross-References via <a href="https://www.openbible.info/labs/cross-references/" target="_blank" rel="noopener noreferrer" style="color:#4f46e5;text-decoration:underline;font-weight:600;">OpenBible.info / Treasury of Scripture Knowledge</a> (CC BY 4.0 · hosted via <a href="https://github.com/scrollmapper/bible_databases" target="_blank" rel="noopener noreferrer" style="color:#4f46e5;text-decoration:underline;">Scrollmapper</a>) &bull;
                        Translations: BSB/MSB/WEB/KJV/ASV/YLT (PD), ULT/LSV/FBV (CC BY-SA), <a href="https://netbible.org" target="_blank" rel="noopener noreferrer" style="color:#4f46e5;text-decoration:underline;">NET</a> (&copy; Biblical Studies Press), <a href="https://www.lexhamenglishbible.com" target="_blank" rel="noopener noreferrer" style="color:#4f46e5;text-decoration:underline;">LEB</a> (&copy; Logos) &amp; EMTV
                    </div>
                    <button type="button" id="lfWbAddNoteBtn" class="lf-ps-pill" style="font-size:11px;" title="Add this verse study to Clause Notes for the active passage range">
                        <i class="fa-solid fa-note-sticky" style="color:#d97706;"></i>Add to Clause Notes
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        ov.addEventListener('click', (e) => { if (e.target === ov) closeVerseWorkbenchModal(); });
        ov.querySelector('#lfWbCloseBtn').addEventListener('click', closeVerseWorkbenchModal);
        ov.querySelector('#lfWbPrevBtn').addEventListener('click', () => {
            if (wbState.verse > 1) openVerseWorkbenchModal(wbState.bookNum, wbState.chapter, wbState.verse - 1, null);
        });
        ov.querySelector('#lfWbNextBtn').addEventListener('click', () => {
            openVerseWorkbenchModal(wbState.bookNum, wbState.chapter, wbState.verse + 1, null);
        });
        const syncWbCountBtn = () => {
            const btn = ov.querySelector('#lfWbCountToggle');
            if (!btn) return;
            btn.classList.toggle('active', wbState.showAllVersions);
            btn.textContent = wbState.showAllVersions ? 'Showing: All (Preferred Order)' : 'Showing: Top 5 Preferred';
        };
        syncWbCountBtn();
        ov.querySelector('#lfWbCountToggle').addEventListener('click', () => {
            wbState.showAllVersions = !wbState.showAllVersions;
            try { localStorage.setItem('lexflow_wb_show_all_v1', String(wbState.showAllVersions)); } catch (e) {}
            syncWbCountBtn();
            renderWorkbenchContent();
        });
        ov.querySelector('#lfWbVariantsBtn').addEventListener('click', () => {
            if (typeof window.openTextualCriticismModal === 'function') {
                window.openTextualCriticismModal(wbState.bookNum, wbState.chapter, wbState.verse, 'variants');
            }
        });
        ov.querySelector('#lfWbCommBtn').addEventListener('click', () => {
            if (typeof window.openTextualCriticismModal === 'function') {
                window.openTextualCriticismModal(wbState.bookNum, wbState.chapter, wbState.verse, 'commentaries');
            }
        });
        window.addEventListener('lexflow:bibleOrderChanged', () => {
            if (ov.classList.contains('open')) renderWorkbenchContent();
        });
        ov.querySelector('#lfWbDiffToggle').addEventListener('click', () => {
            wbState.highlightDiff = !wbState.highlightDiff;
            const btn = ov.querySelector('#lfWbDiffToggle');
            btn.classList.toggle('active', wbState.highlightDiff);
            btn.textContent = wbState.highlightDiff ? 'Diff Highlight: On' : 'Diff Highlight: Off';
            renderWorkbenchContent();
        });
        ov.querySelector('#lfWbRenumberBtn').addEventListener('click', () => {
            if (!wbState.sourceBlock) return;
            const newV = prompt('Enter verse number for this clause:', wbState.sourceBlock.dataset.verseNum || String(wbState.verse));
            if (newV !== null && !isNaN(newV) && newV.trim() !== '') {
                recordPhrasingUndoSnapshot('Renumber Verse');
                wbState.sourceBlock.dataset.verseNum = String(parseInt(newV, 10));
                if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
                if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();
                if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
                closeVerseWorkbenchModal();
            }
        });
        ov.querySelector('#lfWbAddNoteBtn').addEventListener('click', () => {
            const refTitle = `${BOOK_NAMES[wbState.bookNum] || ''} ${wbState.chapter}:${wbState.verse}`;
            const tskBox = document.getElementById('lfWbTskList');
            const topTsk = Array.from(tskBox ? tskBox.querySelectorAll('[data-tsk-ref]') : []).slice(0, 6).map((el) => el.dataset.tskRef).join('; ');
            const snippetHtml = `<div style="padding:8px 10px;border-left:3px solid #4f46e5;background:rgba(79,70,229,0.06);border-radius:4px;"><strong>⚖ Verse Workbench (${escapeHtml(refTitle)}):</strong> ${escapeHtml(getLocalVerseTextFromCache(wbState.bookNum, wbState.chapter, wbState.verse))}${topTsk ? `<br><em>Key TSK Cross-Refs:</em> ${escapeHtml(topTsk)}` : ''}</div>`;
            closeVerseWorkbenchModal();
            if (typeof window.addNoteToPassageClauseNotes === 'function') {
                window.addNoteToPassageClauseNotes(snippetHtml, {
                    preferredBlock: wbState.sourceBlock || null,
                    preferredVerse: wbState.verse,
                    openDrawer: true
                });
            } else {
                const masterEd = document.getElementById('masterNoteEditor');
                if (masterEd) {
                    masterEd.innerHTML += snippetHtml;
                    if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
                }
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.classList.contains('open')) closeVerseWorkbenchModal();
        });

        return ov;
    }

    async function renderWorkbenchContent() {
        const { bookNum, chapter, verse } = wbState;
        const isOt = bookNum <= 39;
        const refLabel = `${BOOK_NAMES[bookNum] || 'Book'} ${chapter}:${verse}`;
        const badge = document.getElementById('lfWbRefBadge');
        if (badge) badge.textContent = refLabel;

        const renumBtn = document.getElementById('lfWbRenumberBtn');
        if (renumBtn) renumBtn.style.display = wbState.sourceBlock ? 'inline-flex' : 'none';

        const origTitle = document.getElementById('lfWbOrigTitle');
        const origSlot = document.getElementById('lfWbOrigTokens');
        const verSlot = document.getElementById('lfWbVersionsList');
        const tskSlot = document.getElementById('lfWbTskList');
        const tskCount = document.getElementById('lfWbTskCount');

        if (origTitle) {
            origTitle.textContent = isOt
                ? 'Original Hebrew (WLC / MorphHB — Click any word for BDB)'
                : 'Original Greek (SRGNT / MorphGNT — Click any word for Thayer\'s)';
        }
        if (origSlot) origSlot.innerHTML = '<span style="font-size:11.5px;opacity:0.7;"><i class="fa-solid fa-spinner fa-spin"></i> Loading original tokens…</span>';
        if (verSlot) verSlot.innerHTML = '<span style="font-size:11.5px;opacity:0.7;"><i class="fa-solid fa-spinner fa-spin"></i> Loading open &amp; non-commercial translations…</span>';
        if (tskSlot) tskSlot.innerHTML = '<span style="font-size:11.5px;opacity:0.7;"><i class="fa-solid fa-spinner fa-spin"></i> Loading Treasury of Scripture Knowledge…</span>';

        const reqToken = `${bookNum}_${chapter}_${verse}_${Date.now()}`;
        wbState._activeReq = reqToken;

        // 1. Original Language Tokens (Async)
        (async () => {
            let tokens = [];
            try {
                if (isOt) {
                    if (typeof window.fetchHebrewBookVerses === 'function') await window.fetchHebrewBookVerses(bookNum);
                    const _sc2 = getScriptureCache();
                    const map = _sc2 && _sc2.wlcVerseTokensMap;
                    if (map && map.has(`${bookNum}_${chapter}_${verse}`)) tokens = map.get(`${bookNum}_${chapter}_${verse}`);
                } else {
                    if (typeof window.getSrgntTokensForSingleVerse === 'function') {
                        tokens = await window.getSrgntTokensForSingleVerse(bookNum, chapter, verse);
                    }
                }
            } catch (e) {}

            if (wbState._activeReq !== reqToken || !origSlot) return;
            origSlot.style.direction = isOt ? 'rtl' : 'ltr';
            if (!tokens || !tokens.length) {
                origSlot.innerHTML = '<span style="font-size:11.5px;opacity:0.65;font-style:italic;" dir="ltr">Original language tokens not available offline for this verse.</span>';
                return;
            }

            origSlot.innerHTML = '';
            tokens.forEach((tok) => {
                const surf = tok.displaySurface || tok.surface || '';
                if (!surf) return;
                const gloss = getGlossForStrong(tok.strongs, isOt);
                const parsedMorph = decodeMorphShort(tok.morph, isOt);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'lf-wb-token';
                btn.title = `${tok.lemma || surf}${tok.strongs ? ' · ' + tok.strongs : ''}${parsedMorph ? ' · ' + parsedMorph : ''}${gloss ? ' — ' + gloss : ''}`;
                btn.innerHTML = `
                    <span style="font-family:${isOt ? "'SBL Hebrew','Frank Ruhl Libre',serif;font-size:19px;" : "'SBL Greek',Georgia,serif;font-size:15.5px;"}font-weight:700;line-height:1.3;">${escapeHtml(surf)}</span>
                    ${tok.strongs || gloss ? `<span dir="ltr" style="font-size:9.5px;opacity:0.75;max-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(gloss || tok.strongs)}</span>` : ''}
                `;
                btn.addEventListener('click', () => {
                    const q = tok.strongs || tok.lemma || surf;
                    if (isOt && typeof window.openBdbModal === 'function') window.openBdbModal(q);
                    else if (!isOt && typeof window.openThayersModal === 'function') window.openThayersModal(q);
                });
                origSlot.appendChild(btn);
            });
        })();

        // 2. 6-Version Parallel Diff (Async)
        (async () => {
            const orderedAll = getOrderedCompareVersions(isOt);
            const activeList = wbState.showAllVersions ? orderedAll : orderedAll.slice(0, 5);
            const maps = await Promise.all(activeList.map((v) => fetchSingleChapterForSlug(v.slug, bookNum, chapter)));
            if (wbState._activeReq !== reqToken || !verSlot) return;

            const rows = [];
            activeList.forEach((v, idx) => {
                const txt = maps[idx] && maps[idx].get(verse);
                if (txt) rows.push({ meta: v, text: txt });
            });

            if (!rows.length) {
                verSlot.innerHTML = '<div style="font-size:12px;opacity:0.7;">Could not load comparison translations for this verse (check internet connection).</div>';
                return;
            }

            // Build consensus word set (words appearing in at least half of loaded translations)
            const wordDocFreq = new Map();
            rows.forEach((r) => {
                const uniq = new Set();
                String(r.text).split(/\s+/).forEach((tok) => {
                    const n = normalizeDiffWord(tok);
                    if (n.length > 2) uniq.add(n);
                });
                uniq.forEach((w) => wordDocFreq.set(w, (wordDocFreq.get(w) || 0) + 1));
            });
            const threshold = Math.max(2, Math.ceil(rows.length * 0.5));
            const consensus = new Set();
            wordDocFreq.forEach((cnt, w) => { if (cnt >= threshold) consensus.add(w); });

            const prefSlug = typeof window.getPreferredBibleVersion === 'function' ? window.getPreferredBibleVersion() : '';
            const extraCount = orderedAll.length - activeList.length;
            verSlot.innerHTML = rows.map((r) => `
                <div style="padding:9px 11px;border-radius:11px;background:rgba(255,255,255,0.75);border:1px solid ${r.meta.slug === prefSlug ? 'rgba(245,158,11,0.65)' : 'rgba(148,163,184,0.28)'};" class="dark:!bg-zinc-900/80">
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
                        <span style="display:inline-flex;align-items:center;gap:4px;">
                            <span style="padding:1px 7px;border-radius:6px;font-size:10px;font-weight:800;color:#fff;background:${r.meta.badge};">${r.meta.slug}</span>
                            ${r.meta.slug === prefSlug ? '<span style="font-size:10px;font-weight:800;color:#d97706;">★ Preferred</span>' : ''}
                        </span>
                        <span style="font-size:10.5px;opacity:0.68;">${escapeHtml(r.meta.name)}</span>
                    </div>
                    <div style="font-family:Georgia,serif;font-size:15px;line-height:1.65;">
                        ${highlightTranslationDivergence(r.text, consensus)}
                    </div>
                </div>
            `).join('') + (extraCount > 0 ? `
                <button type="button" id="lfWbExpandAllInlineBtn" class="lf-ps-pill" style="align-self:center;margin-top:4px;font-size:11px;">
                    Show ${extraCount} More Translations (in your Preferred Order) &darr;
                </button>
            ` : '');
            verSlot.querySelector('#lfWbExpandAllInlineBtn')?.addEventListener('click', () => {
                wbState.showAllVersions = true;
                try { localStorage.setItem('lexflow_wb_show_all_v1', 'true'); } catch (e) {}
                const tBtn = document.getElementById('lfWbCountToggle');
                if (tBtn) { tBtn.classList.add('active'); tBtn.textContent = 'Showing: All (Preferred Order)'; }
                renderWorkbenchContent();
            });
        })();

        // 3. Treasury of Scripture Knowledge Cross-References (Async)
        (async () => {
            const bookTsk = await ensureTskBookLoaded(bookNum);
            if (wbState._activeReq !== reqToken || !tskSlot) return;

            const refs = bookTsk[`${chapter}_${verse}`] || [];
            if (tskCount) tskCount.textContent = `${refs.length} cross-ref${refs.length === 1 ? '' : 's'}`;

            if (!refs.length) {
                tskSlot.innerHTML = '<div style="font-size:12px;opacity:0.7;font-style:italic;">No high-consensus TSK cross-references indexed for this verse.</div>';
                return;
            }

            tskSlot.innerHTML = '';
            refs.forEach((entry) => {
                const [tb, tc, tv1, tv2, votes] = entry;
                const bName = BOOK_NAMES[tb] || `Book ${tb}`;
                const refStr = tv2 > tv1 ? `${bName} ${tc}:${tv1}-${tv2}` : `${bName} ${tc}:${tv1}`;
                const isTargetOt = tb <= 39;
                const preview = getLocalVerseTextFromCache(tb, tc, tv1, tv2);

                const item = document.createElement('div');
                item.dataset.tskRef = refStr;
                item.style.cssText = 'padding:8px 10px;border-radius:11px;border:1px solid rgba(148,163,184,0.28);background:rgba(255,255,255,0.75);';
                item.className = 'dark:!bg-zinc-900/80';
                item.innerHTML = `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                        <div style="display:flex;align-items:center;gap:5px;">
                            <span style="padding:1px 6px;border-radius:999px;font-size:9.5px;font-weight:800;${isTargetOt ? 'background:#ccfbf1;color:#115e59;' : 'background:#e0e7ff;color:#3730a3;'}">${isTargetOt ? 'OT' : 'NT'}</span>
                            <strong style="font-size:12px;">${escapeHtml(refStr)}</strong>
                            <span style="font-size:10px;opacity:0.6;" title="Scholarly relevance votes">(${votes})</span>
                        </div>
                        <button type="button" class="lf-ps-pill" data-jump-tsk="1" style="padding:2px 8px;font-size:10.5px;">Jump &rarr;</button>
                    </div>
                    <div style="font-family:Georgia,serif;font-size:12.5px;line-height:1.5;opacity:0.88;">
                        ${preview ? escapeHtml(preview.slice(0, 260)) + (preview.length > 260 ? '…' : '') : '<em style="opacity:0.6;">Tap Jump to read in workspace</em>'}
                    </div>
                `;
                item.querySelector('[data-jump-tsk]').addEventListener('click', () => {
                    closeVerseWorkbenchModal();
                    if (typeof window.lfAllowExplicitNavigation === 'function') window.lfAllowExplicitNavigation(4500);
                    if (typeof window.scrollToPassageInDocument === 'function') {
                        window.scrollToPassageInDocument({ bookNum: tb, chapter: tc, startVerse: tv1, endVerse: tv2 }, true);
                    }
                });
                tskSlot.appendChild(item);
            });
        })();
    }

    function openVerseWorkbenchModal(bookNum = null, chapNum = null, verseNum = null, sourceBlock = null) {
        const ref = (bookNum && chapNum) ? { bookNum: parseInt(bookNum, 10), chapter: parseInt(chapNum, 10), verse: parseInt(verseNum || 1, 10) } : getActiveVisibleRef();
        wbState.bookNum = ref.bookNum;
        wbState.chapter = ref.chapter;
        wbState.verse = ref.verse;
        wbState.sourceBlock = sourceBlock || null;
        const ov = ensureVerseWorkbenchDom();
        ov.classList.add('open');
        renderWorkbenchContent();
    }

    function closeVerseWorkbenchModal() {
        const ov = document.getElementById('lfVerseWorkbenchOverlay');
        if (ov) ov.classList.remove('open');
    }

    window.openVerseWorkbenchModal = openVerseWorkbenchModal;
    window.closeVerseWorkbenchModal = closeVerseWorkbenchModal;

    /* =========================================================================
       FEATURE 3: 1-CLICK PASSAGE BRIEFING PANEL
       ========================================================================= */
    const GREEK_STOP_LEMMAS = new Set([
        'ο', 'και', 'δε', 'εν', 'εισ', 'αυτοσ', 'ουτοσ', 'εγω', 'συ', 'οσ', 'οτι', 'εκ', 'επι', 'προσ',
        'εαν', 'ει', 'γαρ', 'αλλα', 'μη', 'ου', 'ουκ', 'ουχ', 'μεν', 'ουν', 'δια', 'μετα', 'κατα', 'απο',
        'υπο', 'περι', 'παρα', 'ωσ', 'ειμι', 'τις', 'τισ', 'πασ', 'τε', 'η', 'ουδε', 'μηδε', 'αν', 'συν',
        'εαυτου', 'εκεινοσ', 'ιδου', 'οταν', 'ινα', 'αλλ', 'ουτε', 'μητε', 'καθωσ', 'νυν', 'τοτε'
    ]);
    const HEBREW_STOP_STRONGS = new Set([
        'H853', 'H834', 'H3588', 'H3808', 'H5921', 'H413', 'H4480', 'H3605', 'H1961', 'H559', 'H1931',
        'H2088', 'H5973', 'H1571', 'H310', 'H5704', 'H408', 'H518', 'H3651', 'H6258', 'H2009', 'H3820'
    ]);

    const briefingState = { bookNum: 1, chapter: 1 };

    function normGrkLemma(str) {
        return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/[^\u0370-\u03ff]/g, '');
    }

    function ensurePassageBriefingDom() {
        let ov = document.getElementById('lfPassageBriefingOverlay');
        if (ov) return ov;
        ensurePowerStyles();

        ov = document.createElement('div');
        ov.id = 'lfPassageBriefingOverlay';
        ov.className = 'lf-ps-overlay';
        ov.innerHTML = `
            <div class="lf-ps-dialog" role="dialog" aria-modal="true" aria-label="Chapter Passage Briefing">
                <div class="lf-ps-header">
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#0f766e,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;">
                            <i class="fa-solid fa-compass-drafting"></i>
                        </div>
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <strong style="font-size:15px;">Passage Briefing</strong>
                                <span id="lfBriefRefBadge" style="padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:800;background:#ccfbf1;color:#115e59;">Genesis 1</span>
                            </div>
                            <div style="font-size:11px;opacity:0.74;">Repeated original roots, commands (imperatives), OT-in-NT links, biblical places &amp; cross-reference hotspots</div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <button type="button" id="lfBriefPrevCh" class="lf-ps-pill">&larr; Prev Ch</button>
                        <button type="button" id="lfBriefNextCh" class="lf-ps-pill">Next Ch &rarr;</button>
                        <button type="button" id="lfBriefInsertBtn" class="lf-ps-pill" title="Add this chapter briefing to Clause Notes for the active passage range"><i class="fa-solid fa-file-pen" style="color:#059669;"></i>Add to Clause Notes</button>
                        <button type="button" id="lfBriefCloseBtn" style="border:none;background:transparent;font-size:19px;font-weight:800;cursor:pointer;color:inherit;padding:2px 8px;" title="Close (Esc)">✕</button>
                    </div>
                </div>
                <div id="lfBriefBody" class="lf-ps-body"></div>
                <div class="lf-ps-footer">
                    <span>Analyzed live from MorphGNT / MorphHB, OpenBible.info Atlas, OT-in-NT Database &amp; Treasury of Scripture Knowledge</span>
                    <button type="button" id="lfBriefOpenMapBtn" class="lf-ps-pill" style="font-size:11px;"><i class="fa-solid fa-map-location-dot" style="color:#0284c7;"></i>Open Chapter Map</button>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        ov.addEventListener('click', (e) => { if (e.target === ov) closePassageBriefingModal(); });
        ov.querySelector('#lfBriefCloseBtn').addEventListener('click', closePassageBriefingModal);
        ov.querySelector('#lfBriefPrevCh').addEventListener('click', () => {
            if (briefingState.chapter > 1) openPassageBriefingModal(briefingState.bookNum, briefingState.chapter - 1);
        });
        ov.querySelector('#lfBriefNextCh').addEventListener('click', () => {
            openPassageBriefingModal(briefingState.bookNum, briefingState.chapter + 1);
        });
        ov.querySelector('#lfBriefOpenMapBtn').addEventListener('click', () => {
            closePassageBriefingModal();
            if (typeof window.openBibleMapsModal === 'function') window.openBibleMapsModal(briefingState.bookNum, briefingState.chapter);
        });
        ov.querySelector('#lfBriefInsertBtn').addEventListener('click', () => {
            const summaryHtml = briefingState.lastNotesHtml;
            if (!summaryHtml) return;
            closePassageBriefingModal();
            if (typeof window.addNoteToPassageClauseNotes === 'function') {
                window.addNoteToPassageClauseNotes(summaryHtml, { openDrawer: true });
            } else {
                const masterEd = document.getElementById('masterNoteEditor');
                if (masterEd) {
                    masterEd.innerHTML += summaryHtml;
                    if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
                }
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.classList.contains('open')) closePassageBriefingModal();
        });

        return ov;
    }

    async function renderPassageBriefing() {
        const { bookNum, chapter } = briefingState;
        const isOt = bookNum <= 39;
        const bookName = BOOK_NAMES[bookNum] || 'Book';
        const badge = document.getElementById('lfBriefRefBadge');
        if (badge) badge.textContent = `${bookName} ${chapter}`;

        const body = document.getElementById('lfBriefBody');
        if (!body) return;
        body.innerHTML = `<div style="padding:28px;text-align:center;font-size:13px;opacity:0.75;"><i class="fa-solid fa-spinner fa-spin" style="margin-right:6px;"></i>Analyzing ${escapeHtml(bookName)} ${chapter} morphology, repeated roots, commands &amp; links…</div>`;

        const reqId = `${bookNum}_${chapter}_${Date.now()}`;
        briefingState._reqId = reqId;

        // 1. Ensure book tokens are loaded
        let tokMap = null;
        try {
            if (isOt) {
                if (typeof window.fetchHebrewBookVerses === 'function') await window.fetchHebrewBookVerses(bookNum);
                const _sc3 = getScriptureCache();
                tokMap = _sc3 && _sc3.wlcVerseTokensMap;
            } else {
                if (typeof window.fetchGreekNtBookVerses === 'function') await window.fetchGreekNtBookVerses(bookNum);
                const _sc4 = getScriptureCache();
                tokMap = _sc4 && _sc4.srgntVerseTokensMap;
            }
        } catch (e) {}

        if (briefingState._reqId !== reqId) return;

        // Collect chapter verses from tokMap
        const prefix = `${bookNum}_${chapter}_`;
        const chapterVerseNums = [];
        if (tokMap && typeof tokMap.forEach === 'function') {
            tokMap.forEach((_, k) => {
                if (k.startsWith(prefix)) {
                    const vn = parseInt(k.slice(prefix.length), 10);
                    if (vn) chapterVerseNums.push(vn);
                }
            });
        }
        chapterVerseNums.sort((a, b) => a - b);

        // Analyze Repeated Roots & Imperatives / Commands
        const rootStats = new Map();
        const commands = [];

        chapterVerseNums.forEach((vNum) => {
            const toks = tokMap.get(`${bookNum}_${chapter}_${vNum}`) || [];
            toks.forEach((t) => {
                const morph = String(t.morph || '');
                const surf = t.displaySurface || t.surface || '';
                const strongs = String(t.strongs || '').toUpperCase();

                // Detect Imperatives / Commands
                if (!isOt) {
                    // MorphGNT format: "V-:2PAI----" (pos="V-", mood at parseCode index 3 = 'D' Imperative)
                    const mParts = morph.split(':');
                    const pos = mParts[0] || '';
                    const parse = mParts[1] || '';
                    if (pos === 'V-' && parse[3] === 'D') {
                        commands.push({
                            verse: vNum,
                            surface: surf,
                            lemma: t.lemma || surf,
                            strongs,
                            morphDesc: decodeMorphShort(morph, false),
                            gloss: getGlossForStrong(strongs, false)
                        });
                    }
                    // Repeated content roots (N-, V-, A-)
                    if (pos === 'N-' || pos === 'V-' || pos === 'A-') {
                        const norm = normGrkLemma(t.lemma || surf);
                        if (norm && norm.length >= 2 && !GREEK_STOP_LEMMAS.has(norm)) {
                            let rec = rootStats.get(norm);
                            if (!rec) {
                                rec = { key: norm, display: t.lemma || surf, strongs, count: 0, verses: new Set(), gloss: getGlossForStrong(strongs, false) };
                                rootStats.set(norm, rec);
                            }
                            if (!rec.strongs && strongs) {
                                rec.strongs = strongs;
                                rec.gloss = getGlossForStrong(strongs, false);
                            }
                            rec.count++;
                            rec.verses.add(vNum);
                        }
                    }
                } else {
                    // MorphHB format: e.g. "HVqv2ms" (v = imperative, j = jussive, h = cohortative)
                    const cleanM = morph.replace(/^H/, '');
                    const isImp = /V[a-z][vjh]/i.test(cleanM);
                    if (isImp) {
                        commands.push({
                            verse: vNum,
                            surface: surf,
                            lemma: strongs || surf,
                            strongs,
                            morphDesc: decodeMorphShort(morph, true),
                            gloss: getGlossForStrong(strongs, true)
                        });
                    }
                    // Repeated content roots (Nouns & Verbs with Strong's H#)
                    const isContent = /(?:^|\/)(?:N|V|A)/i.test(cleanM);
                    if (strongs && isContent && !HEBREW_STOP_STRONGS.has(strongs)) {
                        let rec = rootStats.get(strongs);
                        if (!rec) {
                            const _hd = getStrongsDictSafe(true);
                            const hDict = _hd && (_hd[strongs] || _hd[strongs.replace(/^H(\d+)$/, (_, n) => 'H' + n.padStart(4, '0'))]);
                            rec = {
                                key: strongs,
                                display: (hDict && hDict.lemma) ? hDict.lemma : surf,
                                strongs,
                                count: 0,
                                verses: new Set(),
                                gloss: getGlossForStrong(strongs, true)
                            };
                            rootStats.set(strongs, rec);
                        }
                        rec.count++;
                        rec.verses.add(vNum);
                    }
                }
            });
        });

        const repeatedRoots = Array.from(rootStats.values())
            .filter((r) => r.count >= 2)
            .sort((a, b) => b.count - a.count)
            .slice(0, 12);

        // OT-in-NT Links in this chapter
        const otNtLinks = [];
        const otDb = getOtInNtDbSafe();
        if (!isOt) {
            Object.keys(otDb).forEach((vk) => {
                if (vk.startsWith(prefix)) {
                    const vNum = parseInt(vk.slice(prefix.length), 10);
                    const arr = otDb[vk];
                    if (Array.isArray(arr) && arr.length) {
                        otNtLinks.push({ vKey: vk, verse: vNum, quotes: arr });
                    }
                }
            });
            otNtLinks.sort((a, b) => a.verse - b.verse);
        }

        // TSK Cross-Reference Hotspots in this chapter
        const bookTsk = await ensureTskBookLoaded(bookNum);
        const tskHotspots = [];
        Object.keys(bookTsk || {}).forEach((k) => {
            if (k.startsWith(`${chapter}_`)) {
                const vNum = parseInt(k.split('_')[1], 10);
                const list = bookTsk[k] || [];
                if (list.length > 0) {
                    const topVote = list[0][4] || 0;
                    tskHotspots.push({ verse: vNum, count: list.length, topVote, topRef: list[0] });
                }
            }
        });
        tskHotspots.sort((a, b) => (b.count * 10 + b.topVote) - (a.count * 10 + a.topVote));
        const topHotspots = tskHotspots.slice(0, 8);

        // Auto-Detected Grammar Spotlights (OT Constructs, Inf. Absolutes, Hiphil/Hithpael; NT Genitives, Granville Sharp, Perfects, Participles)
        const grammarSpotlights = (typeof window.scanChapterGrammarSpotlights === 'function')
            ? window.scanChapterGrammarSpotlights(bookNum, chapter, chapterVerseNums, tokMap, isOt)
            : [];

        // Build Notes export HTML
        briefingState.lastNotesHtml = `
            <div style="margin:10px 0;padding:10px;border-left:3px solid #4f46e5;background:rgba(99,102,241,0.06);">
                <strong>🧭 Passage Briefing: ${escapeHtml(bookName)} ${chapter}</strong><br>
                <strong>Top Repeated Roots:</strong> ${repeatedRoots.slice(0, 6).map((r) => `${escapeHtml(r.display)} (${r.count}×${r.gloss ? ' — ' + escapeHtml(r.gloss) : ''})`).join('; ') || 'None ≥2×'}<br>
                <strong>Commands / Imperatives (${commands.length}):</strong> ${commands.slice(0, 8).map((c) => `v${c.verse} ${escapeHtml(c.surface)}${c.gloss ? ' (' + escapeHtml(c.gloss) + ')' : ''}`).join('; ') || 'None in this chapter'}
            </div>
        `;

        // Render Briefing UI
        body.innerHTML = `
            <!-- KPI Summary Strip -->
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;">
                <div class="lf-ps-card" style="padding:10px 12px;">
                    <div style="font-size:10.5px;font-weight:700;opacity:0.7;text-transform:uppercase;">Repeated Roots</div>
                    <div style="font-size:20px;font-weight:800;color:#4f46e5;">${repeatedRoots.length}</div>
                    <div style="font-size:10.5px;opacity:0.68;">appearing 2+ times</div>
                </div>
                <div class="lf-ps-card" style="padding:10px 12px;">
                    <div style="font-size:10.5px;font-weight:700;opacity:0.7;text-transform:uppercase;">Commands</div>
                    <div style="font-size:20px;font-weight:800;color:#e11d48;">${commands.length}</div>
                    <div style="font-size:10.5px;opacity:0.68;">${isOt ? 'imperatives / jussives' : 'Greek imperatives'}</div>
                </div>
                <div class="lf-ps-card" style="padding:10px 12px;">
                    <div style="font-size:10.5px;font-weight:700;opacity:0.7;text-transform:uppercase;">${isOt ? 'TSK Hotspots' : 'OT-in-NT Links'}</div>
                    <div style="font-size:20px;font-weight:800;color:#d97706;">${isOt ? topHotspots.length : otNtLinks.length}</div>
                    <div style="font-size:10.5px;opacity:0.68;">${isOt ? 'high-density verses' : 'quotes & allusions'}</div>
                </div>
                <div class="lf-ps-card" style="padding:10px 12px;cursor:pointer;" id="lfBriefMapKpiCard">
                    <div style="font-size:10.5px;font-weight:700;opacity:0.7;text-transform:uppercase;">Biblical Atlas</div>
                    <div style="font-size:16px;font-weight:800;color:#0284c7;margin-top:3px;"><i class="fa-solid fa-map-location-dot" style="margin-right:4px;"></i>Open Map &rarr;</div>
                    <div style="font-size:10.5px;opacity:0.68;">Places &amp; site photos</div>
                </div>
            </div>

            <div class="lf-briefing-grid">
                <!-- 1. Repeated Original Roots -->
                <div class="lf-ps-card" style="display:flex;flex-direction:column;gap:8px;">
                    <strong style="font-size:13px;color:#4f46e5;"><i class="fa-solid fa-repeat" style="margin-right:6px;"></i>Top Repeated ${isOt ? 'Hebrew' : 'Greek'} Roots</strong>
                    <div id="lfBriefRootsSlot" style="display:flex;flex-direction:column;gap:6px;">
                        ${repeatedRoots.length === 0 ? '<div style="font-size:12px;opacity:0.65;font-style:italic;">No content roots repeated 2+ times in this chapter.</div>' : repeatedRoots.map((r) => `
                            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding:7px 9px;border-radius:10px;background:rgba(255,255,255,0.75);border:1px solid rgba(148,163,184,0.24);" class="dark:!bg-zinc-900/80">
                                <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                                    <button type="button" data-lex-q="${escapeHtml(r.strongs || r.display)}" style="border:none;background:transparent;padding:0;cursor:pointer;font-family:${isOt ? "'SBL Hebrew','Frank Ruhl Libre',serif;font-size:19px;" : "'SBL Greek',Georgia,serif;font-size:15.5px;"}font-weight:800;color:inherit;" title="Open in ${isOt ? 'BDB' : "Thayer's"} Lexicon">${escapeHtml(r.display)}</button>
                                    <span style="padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:800;background:#e0e7ff;color:#3730a3;">${r.count}&times;</span>
                                    ${r.gloss ? `<span style="font-size:11.5px;opacity:0.8;">${escapeHtml(r.gloss)}</span>` : ''}
                                </div>
                                <div style="display:flex;flex-wrap:wrap;gap:3px;">
                                    ${Array.from(r.verses).sort((a, b) => a - b).slice(0, 7).map((vn) => `<button type="button" class="lf-ps-pill" data-brief-jump="${vn}" style="padding:1px 7px;font-size:10.5px;">v${vn}</button>`).join('')}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- 2. Imperatives / Commands -->
                <div class="lf-ps-card" style="display:flex;flex-direction:column;gap:8px;">
                    <strong style="font-size:13px;color:#e11d48;"><i class="fa-solid fa-bolt" style="margin-right:6px;"></i>Commands &amp; Imperatives (${commands.length})</strong>
                    <div id="lfBriefCommandsSlot" style="display:flex;flex-direction:column;gap:6px;max-height:360px;overflow-y:auto;">
                        ${commands.length === 0 ? '<div style="font-size:12px;opacity:0.65;font-style:italic;">No imperatives / direct commands found in this chapter.</div>' : commands.slice(0, 30).map((c) => `
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:10px;background:rgba(255,255,255,0.75);border:1px solid rgba(244,63,94,0.22);" class="dark:!bg-zinc-900/80">
                                <div style="min-width:0;">
                                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                        <span style="font-family:${isOt ? "'SBL Hebrew','Frank Ruhl Libre',serif;font-size:18px;" : "'SBL Greek',Georgia,serif;font-size:15px;"}font-weight:800;">${escapeHtml(c.surface)}</span>
                                        ${c.gloss ? `<span style="font-size:11.5px;font-weight:600;opacity:0.85;">“${escapeHtml(c.gloss)}”</span>` : ''}
                                    </div>
                                    <div style="font-size:10px;opacity:0.7;">${escapeHtml(c.morphDesc)}</div>
                                </div>
                                <button type="button" class="lf-ps-pill" data-brief-jump="${c.verse}" style="padding:2px 8px;font-size:10.5px;flex-shrink:0;">v${c.verse} &rarr;</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>

            <!-- 2B. Auto-Detected Key Grammar Patterns in This Chapter (Exegetical Spotlights) -->
            <div class="lf-ps-card" style="display:flex;flex-direction:column;gap:8px;">
                <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
                    <strong style="font-size:13px;color:#d97706;"><i class="fa-solid fa-lightbulb" style="margin-right:6px;"></i>Key Grammar Patterns in ${escapeHtml(bookName)} ${chapter} (${grammarSpotlights.length} Spotlights)</strong>
                    <button type="button" id="lfBriefOpenCoachTopBtn" class="lf-ps-pill" style="font-size:10.5px;color:#b45309;border-color:rgba(217,119,6,0.38);"><i class="fa-solid fa-compass"></i>Open Exegetical Coach</button>
                </div>
                ${grammarSpotlights.length === 0
                    ? '<div style="font-size:12px;opacity:0.65;font-style:italic;">Open the Exegetical Coach to unpack Constructs, Genitives, Participles, Stems, or Commands in this chapter.</div>'
                    : `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:8px;">
                        ${grammarSpotlights.map((sp, spIdx) => `
                            <div style="padding:8px 10px;border-radius:11px;background:rgba(255,255,255,0.82);border:1px solid ${sp.badgeColor}44;display:flex;flex-direction:column;gap:5px;" class="dark:!bg-zinc-900/85">
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                                    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                                        <span style="padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;background:${sp.badgeColor};color:#fff;">v${sp.verse}</span>
                                        <span style="font-size:10.5px;font-weight:800;color:${sp.badgeColor};">${escapeHtml(sp.label)}</span>
                                    </div>
                                    <div style="display:flex;align-items:center;gap:4px;">
                                        <button type="button" class="lf-ps-pill" data-brief-unpack="${spIdx}" style="padding:1px 8px;font-size:10px;background:#f59e0b;color:#fff;border-color:#d97706;" title="Open Interactive Decision Helper for this exact phrase"><i class="fa-solid fa-lightbulb"></i>Unpack</button>
                                        <button type="button" class="lf-ps-pill" data-brief-jump="${sp.verse}" style="padding:1px 7px;font-size:10px;">v${sp.verse} &rarr;</button>
                                    </div>
                                </div>
                                <div dir="${isOt ? 'rtl' : 'ltr'}" style="font-family:${isOt ? "'SBL Hebrew','Frank Ruhl Libre',serif;font-size:19px;text-align:right;" : "'SBL Greek',Georgia,serif;font-size:15px;"}font-weight:800;line-height:1.35;">${escapeHtml(sp.phrase)}</div>
                                <div style="font-size:11px;opacity:0.84;line-height:1.45;">${escapeHtml(sp.why)}</div>
                            </div>
                        `).join('')}
                    </div>`
                }
            </div>

            <!-- 3. Connected Study Data: OT-in-NT & TSK Hotspots -->
            <div class="lf-briefing-grid">
                ${!isOt ? `
                <div class="lf-ps-card" style="display:flex;flex-direction:column;gap:7px;">
                    <strong style="font-size:13px;color:#d97706;"><i class="fa-solid fa-scroll" style="margin-right:6px;"></i>OT Quotes &amp; Allusions in ${escapeHtml(bookName)} ${chapter}</strong>
                    ${otNtLinks.length === 0 ? '<div style="font-size:12px;opacity:0.65;font-style:italic;">No OT-in-NT quotes/allusions indexed in this chapter.</div>' : otNtLinks.map((item) => `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,0.75);border:1px solid rgba(245,158,11,0.28);" class="dark:!bg-zinc-900/80">
                            <div style="font-size:12px;">
                                <strong>v${item.verse}:</strong> ${escapeHtml(item.quotes.map((q) => q.otRef).join(' • '))}
                            </div>
                            <button type="button" class="lf-ps-pill" data-brief-otnt="${escapeHtml(item.vKey)}" style="padding:2px 8px;font-size:10.5px;">Compare &rarr;</button>
                        </div>
                    `).join('')}
                </div>` : ''}

                <div class="lf-ps-card" style="display:flex;flex-direction:column;gap:7px;${isOt ? 'grid-column:span 2;' : ''}">
                    <strong style="font-size:13px;color:#0284c7;"><i class="fa-solid fa-code-compare" style="margin-right:6px;"></i>Cross-Reference Hotspots (Open 6-Version Diff &amp; TSK)</strong>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">
                        ${topHotspots.length === 0 ? '<span style="font-size:12px;opacity:0.65;font-style:italic;">Open any verse to load TSK cross-references.</span>' : topHotspots.map((h) => `
                            <button type="button" class="lf-ps-pill" data-brief-wb="${h.verse}" title="Open 6-Version Diff &amp; ${h.count} TSK cross-references for ${escapeHtml(bookName)} ${chapter}:${h.verse}">
                                <span>${escapeHtml(bookName)} ${chapter}:${h.verse}</span>
                                <span style="padding:1px 6px;border-radius:999px;font-size:10px;background:rgba(2,132,199,0.16);color:#0369a1;">${h.count} refs</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        // Wire interactive actions inside Briefing
        body.querySelector('#lfBriefMapKpiCard')?.addEventListener('click', () => {
            closePassageBriefingModal();
            if (typeof window.openBibleMapsModal === 'function') window.openBibleMapsModal(bookNum, chapter);
        });
        body.querySelectorAll('[data-brief-jump]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const v = parseInt(btn.getAttribute('data-brief-jump'), 10);
                closePassageBriefingModal();
                if (typeof window.scrollToPassageInDocument === 'function') {
                    window.scrollToPassageInDocument({ bookNum, chapter, startVerse: v, endVerse: v }, true);
                }
            });
        });
        body.querySelectorAll('[data-lex-q]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const q = btn.getAttribute('data-lex-q');
                if (isOt && typeof window.openBdbModal === 'function') window.openBdbModal(q);
                else if (!isOt && typeof window.openThayersModal === 'function') window.openThayersModal(q);
            });
        });
        body.querySelectorAll('[data-brief-otnt]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const vk = btn.getAttribute('data-brief-otnt');
                closePassageBriefingModal();
                if (typeof window.openOtInNtModalForVerseKey === 'function') window.openOtInNtModalForVerseKey(vk);
            });
        });
        body.querySelector('#lfBriefOpenCoachTopBtn')?.addEventListener('click', () => {
            closePassageBriefingModal();
            if (typeof window.openExegeticalCoachModal === 'function') {
                window.openExegeticalCoachModal(isOt ? 'construct' : 'genitive', { bookNum, chapterNum: chapter, verseNum: 1, isOt });
            }
        });
        body.querySelectorAll('[data-brief-unpack]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const sp = grammarSpotlights[parseInt(btn.getAttribute('data-brief-unpack'), 10)];
                if (!sp) return;
                closePassageBriefingModal();
                if (typeof window.openExegeticalCoachModal === 'function') {
                    window.openExegeticalCoachModal(sp.topicId, {
                        bookNum,
                        chapterNum: chapter,
                        verseNum: sp.verse,
                        wordIdx: sp.wordIdx,
                        phrase: sp.phrase,
                        surface: sp.surface,
                        lemma: sp.lemma || '',
                        strongs: sp.strongs || '',
                        morph: sp.morph || '',
                        autoHint: sp.why,
                        isOt
                    }, 'helper');
                }
            });
        });
        body.querySelectorAll('[data-brief-wb]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const v = parseInt(btn.getAttribute('data-brief-wb'), 10);
                closePassageBriefingModal();
                openVerseWorkbenchModal(bookNum, chapter, v, null);
            });
        });
    }

    function openPassageBriefingModal(explicitBookNum = null, explicitChapter = null) {
        const ref = (explicitBookNum && explicitChapter)
            ? { bookNum: parseInt(explicitBookNum, 10), chapter: parseInt(explicitChapter, 10) }
            : getActiveVisibleRef();
        briefingState.bookNum = ref.bookNum;
        briefingState.chapter = ref.chapter;
        const ov = ensurePassageBriefingDom();
        ov.classList.add('open');
        renderPassageBriefing();
    }

    function closePassageBriefingModal() {
        const ov = document.getElementById('lfPassageBriefingOverlay');
        if (ov) ov.classList.remove('open');
    }

    window.openPassageBriefingModal = openPassageBriefingModal;
    window.closePassageBriefingModal = closePassageBriefingModal;

    /* =========================================================================
       QUICK CHAPTER STEPPER & STATIONARY BAR HELPERS (← Prev / [Ch ▾] / Next →)
       ========================================================================= */
    function scrollTargetBelowStickyBars(targetEl) {
        const mainEl = document.querySelector('main');
        if (!mainEl || !targetEl) return;
        const desiredTopY = getStickyClearanceBottomY() + 12;
        const curTopY = targetEl.getBoundingClientRect().top;
        const delta = curTopY - desiredTopY;
        if (Math.abs(delta) > 1) {
            mainEl.scrollTop += delta;
        }
    }

    function jumpToChapterInCurrentBook(bookNum, chapNum) {
        const bNum = parseInt(bookNum, 10) || window.currentRenderedBookNum || 1;
        const cNum = parseInt(chapNum, 10) || 1;
        if (typeof window.lfAllowExplicitNavigation === 'function') window.lfAllowExplicitNavigation(3500);
        if (typeof window.scrollToPassageInDocument === 'function') {
            window.scrollToPassageInDocument({ bookNum: bNum, chapter: cNum, startVerse: 1, endVerse: 1 }, false);
        }
        const ed = getEditor();
        const banner = ed && ed.querySelector(`.lex-chapter-banner[data-book-num="${bNum}"][data-chapter-num="${cNum}"]`);
        if (banner) {
            scrollTargetBelowStickyBars(banner);
            requestAnimationFrame(() => scrollTargetBelowStickyBars(banner));
        }
        syncLiveChapterSelectorUI(bNum, cNum);
    }

    function stepVisibleChapterInWorkspace(delta) {
        const ref = getActiveVisibleRef();
        const ed = getEditor();
        if (!ed) return;
        const banners = Array.from(ed.querySelectorAll(':scope > .lex-chapter-banner'));
        const curIdx = banners.findIndex(
            (b) => parseInt(b.dataset.bookNum || '0', 10) === ref.bookNum &&
                   parseInt(b.dataset.chapterNum || '0', 10) === ref.chapter
        );
        const targetIdx = curIdx + delta;
        if (curIdx >= 0 && targetIdx >= 0 && targetIdx < banners.length) {
            const tb = parseInt(banners[targetIdx].dataset.bookNum, 10);
            const tc = parseInt(banners[targetIdx].dataset.chapterNum, 10);
            jumpToChapterInCurrentBook(tb, tc);
            return;
        }
        // Crossing book boundary cleanly
        if (delta > 0 && typeof window.stepRenderedBibleBook === 'function') {
            window.stepRenderedBibleBook(1);
        } else if (delta < 0 && typeof window.stepRenderedBibleBook === 'function') {
            window.stepRenderedBibleBook(-1);
        }
    }
    window.stepVisibleChapterInWorkspace = stepVisibleChapterInWorkspace;

    function buildAll66BooksOptionsHtml() {
        const opts = [];
        for (let b = 1; b <= 66; b++) {
            opts.push(`<option value="${b}">${escapeHtml(BOOK_NAMES[b])}</option>`);
        }
        return opts.join('');
    }

    function switchToBookFromPowerBar(targetBookNum) {
        const bNum = parseInt(targetBookNum, 10);
        if (!bNum || bNum < 1 || bNum > 66) return;
        if (typeof window.lfAllowExplicitNavigation === 'function') window.lfAllowExplicitNavigation(4500);
        if (typeof window.switchToBibleBook === 'function') {
            window.switchToBibleBook(bNum, 1, 1);
        } else if (typeof window.scrollToPassageInDocument === 'function') {
            window.scrollToPassageInDocument({ bookNum: bNum, chapter: 1, startVerse: 1, endVerse: 1 }, false);
        }
        setTimeout(() => {
            populateLiveChapterSelectForRenderedBook();
            syncLiveChapterSelectorUI(bNum, 1);
            const ed = getEditor();
            const banner = ed && ed.querySelector(`.lex-chapter-banner[data-book-num="${bNum}"][data-chapter-num="1"]`);
            if (banner) scrollTargetBelowStickyBars(banner);
        }, 70);
    }

    function stepBookFromPowerBar(delta) {
        const curBook = parseInt(window.currentRenderedBookNum || getActiveVisibleRef().bookNum || '1', 10) || 1;
        const nextBook = curBook + delta;
        if (nextBook < 1 || nextBook > 66) return;
        if (typeof window.stepRenderedBibleBook === 'function') {
            window.stepRenderedBibleBook(delta);
            setTimeout(() => {
                populateLiveChapterSelectForRenderedBook();
                syncLiveChapterSelectorUI(window.currentRenderedBookNum || nextBook, 1);
            }, 80);
        } else {
            switchToBookFromPowerBar(nextBook);
        }
    }

    function populateLiveChapterSelectForRenderedBook() {
        const ed = getEditor();
        if (!ed) return;
        const banners = Array.from(ed.querySelectorAll(':scope > .lex-chapter-banner'));
        if (!banners.length) return;
        const bNum = parseInt(banners[0].dataset.bookNum || '1', 10);
        const sig = `${bNum}_${banners.length}`;

        // Sync both 66-book dropdowns (Quick Bar + Collapsed Phone Strip)
        ['lfQuickTopBookSelect', 'lfPhoneBookSelect'].forEach((id) => {
            const bSel = document.getElementById(id);
            if (!bSel) return;
            if (bSel.options.length < 66) bSel.innerHTML = buildAll66BooksOptionsHtml();
            if (bSel.value !== String(bNum)) bSel.value = String(bNum);
        });

        // Ensure NT Syntax Split button is always present & visible in the Quick Bar (highlighted on NT, clearly available on OT too)
        ensureNtSplitToolbarButton();
        const ntSplitBtn = document.getElementById('lfQuickNtSplitToolbarBtn');
        if (ntSplitBtn) {
            ntSplitBtn.style.display = 'inline-flex';
            ntSplitBtn.style.opacity = bNum >= 40 ? '1' : '0.68';
            ntSplitBtn.title = bNum >= 40
                ? 'Split & subordinate New Testament clauses using MACULA Greek syntax trees (Editable + Undoable)'
                : 'NT Syntax Split (for Matthew–Revelation; click to open or switch to an NT passage)';
        }

        // Sync prev/next book button enabled state
        const prevBkBtn = document.getElementById('lfQuickPrevBookBtn');
        const nextBkBtn = document.getElementById('lfQuickNextBookBtn');
        if (prevBkBtn) {
            prevBkBtn.disabled = bNum <= 1;
            prevBkBtn.style.opacity = bNum <= 1 ? '0.4' : '1';
        }
        if (nextBkBtn) {
            nextBkBtn.disabled = bNum >= 66;
            nextBkBtn.style.opacity = bNum >= 66 ? '0.4' : '1';
        }

        // Sync both chapter dropdowns (Quick Bar + Collapsed Phone Strip)
        const ref = getActiveVisibleRef();
        ['lfQuickChapterSelect', 'lfPhoneChapterSelect'].forEach((id) => {
            const sel = document.getElementById(id);
            if (!sel) return;
            if (sel.dataset.bookSig !== sig) {
                sel.dataset.bookSig = sig;
                sel.innerHTML = banners.map((b) => {
                    const c = parseInt(b.dataset.chapterNum || '1', 10);
                    return `<option value="${c}">Ch ${c}</option>`;
                }).join('');
            }
            if (ref && ref.bookNum === bNum) {
                sel.value = String(ref.chapter);
            }
        });
    }

    function syncLiveChapterSelectorUI(explicitBookNum = null, explicitChapNum = null) {
        populateLiveChapterSelectForRenderedBook();
        const ref = (explicitBookNum && explicitChapNum)
            ? { bookNum: explicitBookNum, chapter: explicitChapNum }
            : getActiveVisibleRef();
        if (!ref) return;
        ['lfQuickTopBookSelect', 'lfPhoneBookSelect'].forEach((id) => {
            const bSel = document.getElementById(id);
            if (bSel && ref.bookNum && bSel.value !== String(ref.bookNum)) {
                bSel.value = String(ref.bookNum);
            }
        });
        ['lfQuickChapterSelect', 'lfPhoneChapterSelect'].forEach((id) => {
            const cSel = document.getElementById(id);
            if (cSel && ref.chapter && cSel.value !== String(ref.chapter)) {
                cSel.value = String(ref.chapter);
            }
        });
    }

    function syncStickyBarTopOffset() {
        const bar = document.getElementById('lfPowerQuickBar');
        const tb = document.getElementById('thoughtFlowToolbarCard') || document.querySelector('#wordProcessorPane .sticky');
        if (!bar || !tb) return;
        const h = Math.ceil(tb.getBoundingClientRect().height || tb.offsetHeight || 52);
        bar.style.top = (h + 6) + 'px';
    }

    /* =========================================================================
       CLEAN UI WIRING: STATIONARY STICKY QUICK BAR, VERSE BADGE & SIDEBAR
       ========================================================================= */
    function injectPowerSuiteControls() {
        ensurePowerStyles();

        // 1. Stationary (position: sticky) Power Study Bar docked right beneath the sticky Thought Flow Document bar
        const wpPane = document.getElementById('wordProcessorPane');
        const toolbar = document.getElementById('thoughtFlowToolbarCard') || document.querySelector('#wordProcessorPane .sticky');
        if (wpPane && toolbar && !document.getElementById('lfPowerQuickBar')) {
            const bar = document.createElement('div');
            bar.id = 'lfPowerQuickBar';
            bar.className = 'glass-subpanel sticky z-[28] mb-4 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs select-none print:hidden';
            bar.style.top = '58px';
            bar.innerHTML = `
                <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;" id="lfPowerBarLeft">
                    <button type="button" id="lfQuickBriefingToolbarBtn" class="glass-control inline-flex items-center space-x-1.5 cursor-pointer px-2.5 py-1 text-teal-700 dark:text-teal-300 font-bold text-xs" title="Open 1-Click Chapter Briefing (Repeated Roots, Imperatives, OT-in-NT &amp; TSK Hotspots)">
                        <i class="fa-solid fa-compass-drafting text-teal-500"></i><span>Chapter Briefing</span>
                    </button>
                    <button type="button" id="lfQuickVerseWbToolbarBtn" class="glass-control inline-flex items-center space-x-1.5 cursor-pointer px-2.5 py-1 text-indigo-700 dark:text-indigo-300 font-bold text-xs" title="Open 6-Version Verse Diff &amp; Treasury of Scripture Knowledge (TSK) Cross-References">
                        <i class="fa-solid fa-code-compare text-indigo-500"></i><span>Compare &amp; TSK</span>
                    </button>
                    <button type="button" id="lfQuickNtSplitToolbarBtn" class="glass-control inline-flex items-center space-x-1.5 cursor-pointer px-2.5 py-1 text-emerald-700 dark:text-emerald-300 font-bold text-xs" title="Split &amp; subordinate New Testament clauses using MACULA Greek syntax trees (Editable + Undoable)">
                        <i class="fa-solid fa-diagram-next text-emerald-500"></i><span>NT Syntax Split</span>
                    </button>
                    <button type="button" id="lfQuickEnglishSplitToolbarBtn" class="glass-control inline-flex items-center space-x-1.5 cursor-pointer px-2.5 py-1 text-teal-700 dark:text-teal-300 font-bold text-xs" title="Split English clauses across any OT or NT verse range using the 7 English grammatical rules (Editable + Undoable)">
                        <i class="fa-solid fa-wand-magic-sparkles text-teal-500"></i><span>English Split</span>
                    </button>
                </div>
                <div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;" id="lfPowerBarRight">
                    <button type="button" id="lfPhrasingUndoBtn" class="glass-control lf-undo-btn px-2 py-1 text-gray-700 dark:text-gray-200 font-bold text-xs cursor-pointer" disabled title="Undo Phrasing (⌘/Ctrl+Z)">
                        <i class="fa-solid fa-rotate-left"></i>
                    </button>
                    <button type="button" id="lfPhrasingRedoBtn" class="glass-control lf-undo-btn px-2 py-1 text-gray-700 dark:text-gray-200 font-bold text-xs cursor-pointer" disabled title="Redo Phrasing (⌘/Ctrl+Shift+Z)">
                        <i class="fa-solid fa-rotate-right"></i>
                    </button>
                    <span style="width:1px;height:16px;background:rgba(148,163,184,0.35);margin:0 1px;"></span>
                    <div style="display:inline-flex;align-items:center;gap:3px;">
                        <button type="button" id="lfQuickPrevBookBtn" class="glass-control px-2 py-1 text-sky-700 dark:text-sky-300 font-bold text-xs cursor-pointer" title="Previous Book">&laquo;</button>
                        <select id="lfQuickTopBookSelect" class="glass-control px-2 py-1 text-xs font-bold text-gray-800 dark:text-gray-100 outline-none cursor-pointer" style="max-width:138px;" title="Jump directly to any of the 66 books of the Bible">
                            <option value="1">Genesis</option>
                        </select>
                        <button type="button" id="lfQuickNextBookBtn" class="glass-control px-2 py-1 text-sky-700 dark:text-sky-300 font-bold text-xs cursor-pointer" title="Next Book">&raquo;</button>
                    </div>
                    <span style="width:1px;height:16px;background:rgba(148,163,184,0.35);margin:0 1px;"></span>
                    <div style="display:inline-flex;align-items:center;gap:3px;">
                        <button type="button" id="lfQuickPrevChapBtn" class="glass-control px-2 py-1 text-indigo-700 dark:text-indigo-300 font-bold text-xs cursor-pointer" title="Jump to Previous Chapter">
                            &larr; Ch
                        </button>
                        <select id="lfQuickChapterSelect" class="glass-control px-2 py-1 text-xs font-bold text-gray-800 dark:text-gray-100 outline-none cursor-pointer" title="Jump directly to any chapter in this book">
                            <option value="1">Ch 1</option>
                        </select>
                        <button type="button" id="lfQuickNextChapBtn" class="glass-control px-2 py-1 text-indigo-700 dark:text-indigo-300 font-bold text-xs cursor-pointer" title="Jump to Next Chapter">
                            Ch &rarr;
                        </button>
                    </div>
                </div>
            `;

            if (toolbar.nextSibling) {
                toolbar.parentNode.insertBefore(bar, toolbar.nextSibling);
            } else {
                wpPane.insertBefore(bar, wpPane.firstChild);
            }

            // Keep sticky top offset cleanly docked right below #thoughtFlowToolbarCard (collapsed OR expanded!)
            syncStickyBarTopOffset();
            setTimeout(syncStickyBarTopOffset, 350);
            if (typeof ResizeObserver !== 'undefined') {
                const ro = new ResizeObserver(() => syncStickyBarTopOffset());
                ro.observe(toolbar);
            }
            window.addEventListener('resize', syncStickyBarTopOffset, { passive: true });

            // Keep live chapter dropdown synced while scrolling or changing books
            const mainEl = document.querySelector('main');
            if (mainEl && !mainEl.__lfChapterSyncBound) {
                mainEl.__lfChapterSyncBound = true;
                let scrollRaf = 0;
                mainEl.addEventListener('scroll', () => {
                    if (scrollRaf) return;
                    scrollRaf = requestAnimationFrame(() => {
                        scrollRaf = 0;
                        syncLiveChapterSelectorUI();
                    });
                }, { passive: true });
            }
            window.addEventListener('lexflow:bookRendered', () => {
                setTimeout(() => {
                    populateLiveChapterSelectForRenderedBook();
                    syncStickyBarTopOffset();
                }, 60);
            });
            setTimeout(populateLiveChapterSelectForRenderedBook, 300);

            bar.querySelector('#lfQuickBriefingToolbarBtn').addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openPassageBriefingModal();
            });
            bar.querySelector('#lfQuickVerseWbToolbarBtn').addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openVerseWorkbenchModal();
            });
            bar.querySelector('#lfQuickNtSplitToolbarBtn').addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openNtSyntaxSplitModal();
            });
            bar.querySelector('#lfQuickEnglishSplitToolbarBtn').addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openEnglishSplitModal();
            });
            bar.querySelector('#lfPhrasingUndoBtn').addEventListener('mousedown', (e) => e.preventDefault());
            bar.querySelector('#lfPhrasingUndoBtn').addEventListener('click', (e) => { e.preventDefault(); performPhrasingUndo(); });
            bar.querySelector('#lfPhrasingRedoBtn').addEventListener('mousedown', (e) => e.preventDefault());
            bar.querySelector('#lfPhrasingRedoBtn').addEventListener('click', (e) => { e.preventDefault(); performPhrasingRedo(); });
            bar.querySelector('#lfQuickPrevBookBtn').addEventListener('click', (e) => { e.preventDefault(); stepBookFromPowerBar(-1); });
            bar.querySelector('#lfQuickNextBookBtn').addEventListener('click', (e) => { e.preventDefault(); stepBookFromPowerBar(1); });
            bar.querySelector('#lfQuickTopBookSelect').addEventListener('change', (e) => {
                const targetBook = parseInt(e.target.value, 10) || 1;
                switchToBookFromPowerBar(targetBook);
            });
            bar.querySelector('#lfQuickPrevChapBtn').addEventListener('click', (e) => { e.preventDefault(); stepVisibleChapterInWorkspace(-1); });
            bar.querySelector('#lfQuickNextChapBtn').addEventListener('click', (e) => { e.preventDefault(); stepVisibleChapterInWorkspace(1); });
            bar.querySelector('#lfQuickChapterSelect').addEventListener('change', (e) => {
                const targetChap = parseInt(e.target.value, 10) || 1;
                jumpToChapterInCurrentBook(window.currentRenderedBookNum || 1, targetChap);
            });

            // Cleanly move Maps & Photos button onto this bar if it got nested inside #lfLxxOpenBtn
            const rescueMapsBtn = () => {
                const mapsBtn = document.getElementById('lfQuickMapsToolbarBtn');
                const leftSlot = document.getElementById('lfPowerBarLeft');
                if (mapsBtn && leftSlot && mapsBtn.parentElement !== leftSlot) {
                    leftSlot.appendChild(mapsBtn);
                }
            };
            rescueMapsBtn();
            setTimeout(rescueMapsBtn, 500);
        }

        // 2. Add Passage Briefing & 6-Version Diff/TSK buttons to Left Tools Sidebar
        const mapsSideBtn = document.getElementById('sidebarBibleMapsBtn');
        if (mapsSideBtn && !document.getElementById('sidebarBriefingBtn')) {
            const bSide = document.createElement('button');
            bSide.type = 'button';
            bSide.id = 'sidebarBriefingBtn';
            bSide.className = 'glass-control w-full text-teal-700 dark:text-teal-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between';
            bSide.title = 'Open 1-Click Chapter Briefing for the current chapter';
            bSide.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-compass-drafting text-teal-500 w-4 text-center"></i><span>Chapter Briefing</span></span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">Ch.</span>';
            bSide.addEventListener('click', () => openPassageBriefingModal());
            mapsSideBtn.parentNode.insertBefore(bSide, mapsSideBtn.nextSibling);

            const wSide = document.createElement('button');
            wSide.type = 'button';
            wSide.id = 'sidebarVerseWbBtn';
            wSide.className = 'glass-control w-full text-indigo-700 dark:text-indigo-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between';
            wSide.title = 'Compare 6 English Versions + Treasury of Scripture Knowledge Cross-References';
            wSide.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-code-compare text-indigo-500 w-4 text-center"></i><span>6-Version Diff &amp; TSK</span></span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">Diff</span>';
            wSide.addEventListener('click', () => openVerseWorkbenchModal());
            bSide.parentNode.insertBefore(wSide, bSide.nextSibling);

            if (!document.getElementById('sidebarNtSyntaxSplitBtn')) {
                const ntSide = document.createElement('button');
                ntSide.type = 'button';
                ntSide.id = 'sidebarNtSyntaxSplitBtn';
                ntSide.className = 'glass-control w-full text-emerald-700 dark:text-emerald-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
                ntSide.title = 'Split & subordinate New Testament clauses using MACULA Greek syntax trees';
                ntSide.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-diagram-next text-emerald-500 w-4 text-center"></i><span>NT Syntax Split</span></span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">NT</span>';
                ntSide.addEventListener('click', () => openNtSyntaxSplitModal());
                wSide.parentNode.insertBefore(ntSide, wSide.nextSibling);
            }
            if (!document.getElementById('sidebarEnglishSplitBtn')) {
                const engSide = document.createElement('button');
                engSide.type = 'button';
                engSide.id = 'sidebarEnglishSplitBtn';
                engSide.className = 'glass-control w-full text-teal-700 dark:text-teal-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
                engSide.title = 'Split English clauses across any verse range (OT or NT) using the 7 English grammatical rules';
                engSide.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-wand-magic-sparkles text-teal-500 w-4 text-center"></i><span>English Split</span></span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">7 Rules</span>';
                engSide.addEventListener('click', () => openEnglishSplitModal());
                const afterEl = document.getElementById('sidebarNtSyntaxSplitBtn') || wSide;
                afterEl.parentNode.insertBefore(engSide, afterEl.nextSibling);
            }
        }

        // 3. Add "Compare 6 Versions & TSK Cross-Refs" item to Right-Click Context Menu
        const ctxMenu = document.getElementById('contextMenu');
        if (ctxMenu && !document.getElementById('ctxItemVerseWorkbench')) {
            const item = document.createElement('div');
            item.id = 'ctxItemVerseWorkbench';
            item.className = 'ctx-item text-indigo-600 dark:text-indigo-400 font-semibold';
            item.innerHTML = '<i class="fa-solid fa-code-compare text-xs"></i><span>Compare 6 Versions &amp; TSK Cross-Refs</span>';
            item.addEventListener('click', () => {
                if (typeof window.hideContextMenu === 'function') window.hideContextMenu();
                const blk = getRightClickedOrSelectedBlock() || (typeof window.findTopVisibleVerseBlock === 'function' && window.findTopVisibleVerseBlock());
                if (blk && blk.dataset && blk.dataset.bookNum) {
                    openVerseWorkbenchModal(blk.dataset.bookNum, blk.dataset.chapterNum || 1, blk.dataset.verseNum || 1, blk);
                } else {
                    openVerseWorkbenchModal();
                }
            });
            ctxMenu.insertBefore(item, ctxMenu.firstChild);
        }

        // 4. Intercept clicks on .verse-badge in #controlsOverlay so tapping `v16` opens the 6-Version Diff & TSK Workbench!
        const overlayEl = document.getElementById('controlsOverlay');
        if (overlayEl && !overlayEl.__lfWbIntercepted) {
            overlayEl.__lfWbIntercepted = true;
            overlayEl.addEventListener('click', (e) => {
                const vb = e.target && e.target.closest && e.target.closest('.verse-badge');
                if (!vb) return;
                const m = String(vb.title || '').match(/^([1-3]?\s*[A-Za-z\s]+?)\s+(\d+):(\d+)/);
                const vTextNum = parseInt(String(vb.textContent || '').replace(/[^\d]/g, ''), 10);
                let bNum = window.currentRenderedBookNum || 1, cNum = 1, vNum = vTextNum || 1;
                if (m) {
                    const parsed = typeof window.parseScriptureReference === 'function' ? window.parseScriptureReference(`${m[1]} ${m[2]}:${m[3]}`) : null;
                    if (parsed) { bNum = parsed.bookNum; cNum = parsed.chapter; vNum = parsed.startVerse; }
                }
                const ed = getEditor();
                const matchedBlk = ed ? ed.querySelector(`div[data-book-num="${bNum}"][data-chapter-num="${cNum}"][data-verse-num="${vNum}"]:not(.lex-chapter-banner)`) : null;
                e.preventDefault();
                e.stopPropagation();
                openVerseWorkbenchModal(bNum, cNum, vNum, matchedBlk);
            }, true);
        }
    }


    /* =========================================================================
       FEATURE 4: PHONE-ONLY UNIFIED SWIPE-DOWN BAR (max-width: 640px ONLY)
       Combines <header> + #thoughtFlowToolbarCard + #lfPowerQuickBar into ONE
       clean collapsible area with a single swipe-down / swipe-up bar!
       ========================================================================= */
    function isPhoneViewport() {
        return window.innerWidth <= 640;
    }

    function ensureMobilePhoneAndCursorStyles() {
        if (document.getElementById('lfMobileUxFixesStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfMobileUxFixesStyles';
        st.textContent = `
            /* Hidden everywhere except PHONE (max-width: 640px) */
            #lfPhoneUnifiedHandleBar,
            #lfPhoneExpandedSwipeUpBar {
                display: none !important;
            }

            @media (max-width: 640px) {
                /* 1. Single Slim Swipe-Down Bar shown at the very top when collapsed on PHONE ONLY */
                html.lf-phone-bars-collapsed #lfPhoneUnifiedHandleBar {
                    display: flex !important;
                    flex-direction: column;
                    align-items: stretch;
                    position: relative;
                    z-index: 65;
                    margin: 6px 8px 0 8px;
                    padding: 6px 10px 4px 10px;
                    border-radius: 14px;
                    background: rgba(255, 255, 255, 0.88);
                    backdrop-filter: blur(16px);
                    -webkit-backdrop-filter: blur(16px);
                    border: 1.5px solid rgba(99, 102, 241, 0.35);
                    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.10);
                    touch-action: none;
                    user-select: none;
                    flex-shrink: 0;
                }
                html.dark.lf-phone-bars-collapsed #lfPhoneUnifiedHandleBar {
                    background: rgba(17, 24, 39, 0.90);
                    border-color: rgba(129, 140, 248, 0.40);
                }

                /* When collapsed on phone, tuck BOTH <header> AND workspace toolbars completely out of the way! */
                html.lf-phone-bars-collapsed > body > header,
                html.lf-phone-bars-collapsed header.glass-panel,
                html.lf-phone-bars-collapsed #thoughtFlowToolbarCard,
                html.lf-phone-bars-collapsed #wordProcessorPane > .sticky,
                html.lf-phone-bars-collapsed #lfPowerQuickBar {
                    display: none !important;
                }

                /* Reclaim generous vertical & horizontal reading space on phone */
                html.lf-phone-bars-collapsed #wordProcessorPane {
                    padding-top: 14px !important;
                    padding-left: 14px !important;
                    padding-right: 14px !important;
                }

                /* When EXPANDED on phone: combine <header> + document bars neatly without ANY overlapping pills */
                html:not(.lf-phone-bars-collapsed) header.glass-panel {
                    margin: 6px 8px 0 8px !important;
                    padding: 8px 10px 8px 10px !important;
                    border-bottom-left-radius: 0 !important;
                    border-bottom-right-radius: 0 !important;
                    border-bottom-width: 1px !important;
                    max-height: 46vh;
                    overflow-y: auto;
                }

                /* Hide the redundant old grey swipe pill inside <header> on phone so there is strictly ONE unified swipe bar! */
                header #lfHeaderSwipePill,
                header .lf-header-swipe-handle,
                header [data-lf-header-drag],
                header [id*="SwipeHandle"],
                header [id*="HeaderDrag"],
                header [id*="HeaderPull"] {
                    display: none !important;
                }

                /* Fix Thought Flow toolbar overlapping pills (Tagged LXX / Flowchart) on narrow phone screens */
                #thoughtFlowToolbarCard {
                    position: static !important;
                    margin-bottom: 6px !important;
                    padding: 8px 10px !important;
                }
                #thoughtFlowToolbarCard #lfFlowOpenBtn,
                #thoughtFlowToolbarCard #lfLxxOpenBtn {
                    position: static !important;
                    top: auto !important;
                    right: auto !important;
                    margin: 4px 4px 0 0 !important;
                }
                #lfPowerQuickBar {
                    position: static !important;
                    top: auto !important;
                    margin-bottom: 6px !important;
                    padding: 8px 10px !important;
                }

                /* Single Unified Swipe-Up Bar right at the bottom of the expanded phone controls */
                html:not(.lf-phone-bars-collapsed) #lfPhoneExpandedSwipeUpBar {
                    display: flex !important;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 2px;
                    padding: 6px 12px 7px 12px;
                    margin: 0 0 10px 0;
                    border-radius: 0 0 14px 14px;
                    background: linear-gradient(180deg, rgba(238, 242, 255, 0.92), rgba(224, 231, 255, 0.96));
                    border: 1.5px solid rgba(99, 102, 241, 0.35);
                    border-top: none;
                    color: #4338ca;
                    font-size: 10.5px;
                    font-weight: 800;
                    cursor: pointer;
                    touch-action: none;
                    user-select: none;
                }
                html.dark:not(.lf-phone-bars-collapsed) #lfPhoneExpandedSwipeUpBar {
                    background: linear-gradient(180deg, rgba(30, 27, 75, 0.92), rgba(15, 23, 42, 0.96));
                    border-color: rgba(129, 140, 248, 0.42);
                    color: #a5b4fc;
                }
                .lf-phone-pill-grip {
                    width: 44px;
                    height: 4.5px;
                    border-radius: 999px;
                    background: #94a3b8;
                    margin: 2px auto 0 auto;
                }
                html.dark #lfPhoneBookSelect,
                html.dark #lfPhoneChapterSelect {
                    color: #e0e7ff !important;
                    background: rgba(30, 41, 59, 0.85) !important;
                }
            }

            /* =================================================================
               FEATURE 5: CURSOR-WORD GREEN PARALLEL-LIST DOT (TABLET & PHONE)
               ================================================================= */
            #lfCursorWordParallelDot {
                position: fixed;
                z-index: 2147483540;
                display: none;
                align-items: center;
                justify-content: center;
                width: 28px;
                height: 28px;
                border-radius: 9999px;
                background: #10b981;
                color: #ffffff;
                border: 2.5px solid #ffffff;
                font-size: 13px;
                font-weight: 900;
                box-shadow: 0 4px 14px rgba(5, 150, 105, 0.48), 0 0 0 2px rgba(16, 185, 129, 0.28);
                cursor: col-resize;
                touch-action: none;
                user-select: none;
                transform: translateX(-50%);
                transition: transform 0.12s ease, background-color 0.12s ease;
            }
            #lfCursorWordParallelDot.dragging {
                background: #047857;
                transform: translateX(-50%) scale(1.16);
                box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.38), 0 6px 18px rgba(5, 150, 105, 0.55);
            }
            html.dark #lfCursorWordParallelDot {
                border-color: #18181b;
            }
            #lfCursorWordParallelMenu {
                position: fixed;
                z-index: 2147483542;
                display: none;
                align-items: center;
                gap: 5px;
                padding: 5px 7px;
                border-radius: 999px;
                background: rgba(15, 23, 42, 0.94);
                color: #ffffff;
                border: 1.5px solid rgba(52, 211, 153, 0.65);
                box-shadow: 0 10px 26px rgba(15, 23, 42, 0.36);
                font-family: 'Inter', sans-serif;
                font-size: 11px;
                font-weight: 700;
                transform: translateX(-50%);
                white-space: nowrap;
            }
            #lfCursorWordParallelMenu button {
                border: none;
                border-radius: 999px;
                padding: 4px 9px;
                font-size: 11px;
                font-weight: 800;
                cursor: pointer;
                color: #ffffff;
                display: inline-flex;
                align-items: center;
                gap: 4px;
            }
        `;
        document.head.appendChild(st);
    }

    let phoneBarsCollapsed = true;

    function updatePhoneUnifiedChapterLabel() {
        syncLiveChapterSelectorUI();
    }

    function setPhoneUnifiedBarsCollapsed(collapsed) {
        if (window.__lfStudioUiLoaded || document.documentElement.classList.contains('lf-studio-active')) {
            document.documentElement.classList.remove('lf-phone-bars-collapsed');
            return;
        }
        phoneBarsCollapsed = Boolean(collapsed);
        if (isPhoneViewport()) {
            document.documentElement.classList.toggle('lf-phone-bars-collapsed', phoneBarsCollapsed);
            // Make sure the tablet-mode header collapse class doesn't fight our unified toggle when expanded
            if (!phoneBarsCollapsed) {
                document.documentElement.classList.remove('lf-header-collapsed', 'lf-mobile-header-hidden');
                document.body.classList.remove('lf-header-collapsed', 'lf-mobile-header-hidden');
            }
        } else {
            document.documentElement.classList.remove('lf-phone-bars-collapsed');
        }
        updatePhoneUnifiedChapterLabel();
        setTimeout(() => {
            syncStickyBarTopOffset();
            if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        }, 80);
    }
    window.setPhoneUnifiedBarsCollapsed = setPhoneUnifiedBarsCollapsed;

    function attachVerticalSwipe(el, direction, onTrigger) {
        let startY = 0, tracking = false;
        el.addEventListener('touchstart', (e) => {
            if (!e.touches || e.touches.length !== 1) return;
            startY = e.touches[0].clientY;
            tracking = true;
        }, { passive: true });
        el.addEventListener('touchmove', (e) => {
            if (!tracking || !e.touches || e.touches.length !== 1) return;
            const dy = e.touches[0].clientY - startY;
            if ((direction === 'down' && dy > 22) || (direction === 'up' && dy < -22)) {
                tracking = false;
                onTrigger();
            }
        }, { passive: true });
        el.addEventListener('touchend', () => { tracking = false; }, { passive: true });
    }

    function initPhoneUnifiedSwipeBar() {
        ensureMobilePhoneAndCursorStyles();
        if (window.__lfStudioUiLoaded || document.documentElement.classList.contains('lf-studio-active')) {
            document.documentElement.classList.remove('lf-phone-bars-collapsed');
            return;
        }

        // 1. Slim top bar (visible ONLY on phone when collapsed) with 1-tap 66-Book & Chapter pickers!
        if (!document.getElementById('lfPhoneUnifiedHandleBar')) {
            const topBar = document.createElement('div');
            topBar.id = 'lfPhoneUnifiedHandleBar';
            topBar.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;">
                    <button type="button" id="lfPhoneQuickToolsBtn" style="border:1px solid rgba(148,163,184,0.45);background:rgba(241,245,249,0.85);color:#334155;width:30px;height:28px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;" title="Open Tools Sidebar">
                        <i class="fa-solid fa-bars text-xs"></i>
                    </button>
                    <div style="display:flex;align-items:center;gap:4px;flex:1;min-width:0;justify-content:center;">
                        <select id="lfPhoneBookSelect" class="glass-control" style="padding:3px 6px;font-size:11.5px;font-weight:800;color:#1e3a8a;max-width:136px;min-width:78px;flex:1 1 auto;outline:none;cursor:pointer;" title="Switch Bible Book">
                            ${buildAll66BooksOptionsHtml()}
                        </select>
                        <select id="lfPhoneChapterSelect" class="glass-control" style="padding:3px 5px;font-size:11.5px;font-weight:800;color:#4338ca;width:62px;flex-shrink:0;outline:none;cursor:pointer;" title="Switch Chapter">
                            <option value="1">Ch 1</option>
                        </select>
                    </div>
                    <button type="button" id="lfPhoneExpandBtn" style="border:1px solid rgba(99,102,241,0.35);background:rgba(238,242,255,0.9);color:#4338ca;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800;display:inline-flex;align-items:center;gap:4px;cursor:pointer;white-space:nowrap;flex-shrink:0;">
                        <span>Controls</span>
                        <i class="fa-solid fa-chevron-down text-[10px]"></i>
                    </button>
                </div>
                <div class="lf-phone-pill-grip" title="Swipe down or tap to show controls"></div>
            `;
            document.body.insertBefore(topBar, document.body.firstChild);

            topBar.querySelector('#lfPhoneQuickToolsBtn').addEventListener('click', (e) => {
                e.stopPropagation();
                if (typeof window.toggleToolsSidebar === 'function') window.toggleToolsSidebar();
            });
            const pBookSel = topBar.querySelector('#lfPhoneBookSelect');
            const pChapSel = topBar.querySelector('#lfPhoneChapterSelect');
            [pBookSel, pChapSel].forEach((sel) => {
                sel.addEventListener('click', (e) => e.stopPropagation());
                sel.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
            });
            pBookSel.addEventListener('change', (e) => {
                const targetBook = parseInt(e.target.value, 10) || 1;
                switchToBookFromPowerBar(targetBook);
            });
            pChapSel.addEventListener('change', (e) => {
                const targetChap = parseInt(e.target.value, 10) || 1;
                jumpToChapterInCurrentBook(window.currentRenderedBookNum || 1, targetChap);
            });
            topBar.querySelector('#lfPhoneExpandBtn').addEventListener('click', (e) => {
                e.stopPropagation();
                setPhoneUnifiedBarsCollapsed(false);
            });
            topBar.addEventListener('click', (e) => {
                if (e.target.closest('#lfPhoneQuickToolsBtn, #lfPhoneBookSelect, #lfPhoneChapterSelect')) return;
                setPhoneUnifiedBarsCollapsed(false);
            });
            attachVerticalSwipe(topBar, 'down', () => setPhoneUnifiedBarsCollapsed(false));
            setTimeout(populateLiveChapterSelectForRenderedBook, 320);
        }

        // 2. Single Swipe-Up Bar placed right beneath #lfPowerQuickBar (visible ONLY on phone when expanded)
        const powerBar = document.getElementById('lfPowerQuickBar');
        if (powerBar && !document.getElementById('lfPhoneExpandedSwipeUpBar')) {
            const upBar = document.createElement('div');
            upBar.id = 'lfPhoneExpandedSwipeUpBar';
            upBar.innerHTML = `
                <div style="display:flex;align-items:center;gap:5px;">
                    <i class="fa-solid fa-chevron-up text-[10px]"></i>
                    <span>Swipe up or tap to hide top bars</span>
                </div>
                <div class="lf-phone-pill-grip"></div>
            `;
            if (powerBar.nextSibling) powerBar.parentNode.insertBefore(upBar, powerBar.nextSibling);
            else powerBar.parentNode.appendChild(upBar);

            upBar.addEventListener('click', () => setPhoneUnifiedBarsCollapsed(true));
            attachVerticalSwipe(upBar, 'up', () => setPhoneUnifiedBarsCollapsed(true));
        }

        // Hide any extra unnamed grey pill div inside <header> on phone so there's strictly ONE swipe handle!
        const hideRedundantHeaderPillOnPhone = () => {
            if (!isPhoneViewport()) return;
            const hdr = document.querySelector('header');
            if (!hdr) return;
            Array.from(hdr.children).forEach((ch) => {
                const txt = (ch.textContent || '').trim();
                const r = ch.getBoundingClientRect();
                if (!txt && r.height > 0 && r.height <= 26 && ch.querySelectorAll('button,input,select').length === 0) {
                    ch.setAttribute('data-lf-header-drag', '1');
                }
            });
        };
        hideRedundantHeaderPillOnPhone();
        setTimeout(hideRedundantHeaderPillOnPhone, 700);

        // Coordinate with bottom-right `^ Bar` button on phone if user taps it
        document.addEventListener('click', (e) => {
            if (!isPhoneViewport()) return;
            const btn = e.target && e.target.closest && e.target.closest('button');
            if (btn && /^\s*[\^⌃⌄v]?\s*Bar\s*$/i.test(btn.textContent || '')) {
                setTimeout(() => setPhoneUnifiedBarsCollapsed(!phoneBarsCollapsed), 20);
            }
        }, true);

        // Keep live chapter badge updated while scrolling on phone
        const mainEl = document.querySelector('main');
        if (mainEl) {
            mainEl.addEventListener('scroll', () => {
                if (isPhoneViewport()) updatePhoneUnifiedChapterLabel();
            }, { passive: true });
        }
        window.addEventListener('resize', () => {
            if (window.__lfStudioUiLoaded || document.documentElement.classList.contains('lf-studio-active')) {
                document.documentElement.classList.remove('lf-phone-bars-collapsed');
                return;
            }
            if (isPhoneViewport()) {
                document.documentElement.classList.toggle('lf-phone-bars-collapsed', phoneBarsCollapsed);
                hideRedundantHeaderPillOnPhone();
            } else {
                document.documentElement.classList.remove('lf-phone-bars-collapsed');
            }
        }, { passive: true });

        // Start cleanly collapsed on PHONE ONLY so user can immediately read & study!
        if (isPhoneViewport()) {
            setPhoneUnifiedBarsCollapsed(true);
        }
    }

    /* =========================================================================
       FEATURE 5: CURSOR-WORD GREEN PARALLEL-LIST DOT (TABLET & PHONE)
       Places a draggable emerald green parallel dot directly UNDER THE WORD
       where the cursor is placed so users on Tablet & Phone can space/align
       any word into a parallel list (or break & align in 1 tap)!
       ========================================================================= */
    const cursorWordDotState = {
        block: null,
        range: null,
        wordRect: null,
        isAtLineStart: false,
        dragging: false
    };

    function isTouchOrTabletOrPhone() {
        return document.documentElement.classList.contains('lf-touch-device')
            || window.innerWidth <= 1024
            || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    }

    function ensureCursorWordParallelDom() {
        ensureMobilePhoneAndCursorStyles();
        let dot = document.getElementById('lfCursorWordParallelDot');
        if (!dot) {
            dot = document.createElement('button');
            dot.type = 'button';
            dot.id = 'lfCursorWordParallelDot';
            dot.textContent = '∥';
            dot.title = 'Drag right/left to space & snap this word in a parallel list, or tap for quick options';
            document.body.appendChild(dot);

            dot.addEventListener('mousedown', (e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                e.stopPropagation();
                startCursorWordParallelDrag(e);
            });
            dot.addEventListener('touchstart', (e) => {
                if (!e.touches || e.touches.length !== 1) return;
                e.preventDefault();
                e.stopPropagation();
                startCursorWordParallelDrag(e);
            }, { passive: false });
        }

        let menu = document.getElementById('lfCursorWordParallelMenu');
        if (!menu) {
            menu = document.createElement('div');
            menu.id = 'lfCursorWordParallelMenu';
            menu.innerHTML = `
                <button type="button" data-act="snap" style="background:#059669;" title="Align this word under the next word column above">∥ Align</button>
                <button type="button" data-act="split" style="background:#4f46e5;" title="Break line here &amp; parallel-align underneath the word above">↵ Split &amp; Align</button>
                <button type="button" data-act="reset" style="background:#475569;" title="Reset spacing">↺ Reset</button>
            `;
            document.body.appendChild(menu);

            menu.addEventListener('mousedown', (e) => e.preventDefault());
            menu.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
            menu.querySelector('[data-act="snap"]').addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                quickSnapWordAtCursor();
            });
            menu.querySelector('[data-act="split"]').addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                splitAndParallelAlignAtCursor();
            });
            menu.querySelector('[data-act="reset"]').addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                resetParallelSpacingAtCursor();
            });
        }
        return { dot, menu };
    }

    function hideCursorWordParallelUI() {
        const dot = document.getElementById('lfCursorWordParallelDot');
        const menu = document.getElementById('lfCursorWordParallelMenu');
        if (dot) dot.style.display = 'none';
        if (menu) menu.style.display = 'none';
    }

    function getCaretBlockAndWordPosition() {
        const ed = getEditor();
        if (!ed || document.body.classList.contains('hide-text-flow')) return null;
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return null;
        const rng = sel.getRangeAt(0);
        let node = rng.startContainer;
        if (!node || !ed.contains(node)) return null;

        let blk = node.nodeType === 3 ? node.parentElement : node;
        while (blk && blk.parentElement !== ed) blk = blk.parentElement;
        if (!blk || blk.classList.contains('lex-chapter-banner')) return null;

        // Check whether caret is effectively at the start of the clause
        const preRange = document.createRange();
        preRange.selectNodeContents(blk);
        preRange.setEnd(rng.startContainer, rng.startOffset);
        const textBefore = preRange.toString().replace(/\u00A0/g, ' ').trim();
        const isAtLineStart = textBefore.length === 0;

        // Find bounding rect of the word right at/after the caret (so the dot sits cleanly UNDER THE WORD!)
        let wordRect = null;
        if (rng.startContainer.nodeType === 3) {
            const val = rng.startContainer.nodeValue || '';
            let s = rng.startOffset;
            let e = rng.startOffset;
            // If caret is on whitespace right before a word, advance to that word
            while (s < val.length && /\s/.test(val[s])) s++;
            if (s < val.length) {
                e = s;
                while (s > 0 && !/\s/.test(val[s - 1])) s--;
                while (e < val.length && !/\s/.test(val[e])) e++;
                if (e > s) {
                    const wr = document.createRange();
                    wr.setStart(rng.startContainer, s);
                    wr.setEnd(rng.startContainer, e);
                    const r = wr.getBoundingClientRect();
                    if (r && r.width > 0 && r.height > 0) wordRect = r;
                }
            }
        }
        if (!wordRect) {
            const cRect = rng.getBoundingClientRect();
            if (cRect && (cRect.height > 0 || cRect.left > 0)) {
                wordRect = cRect;
            } else {
                const bRect = blk.getBoundingClientRect();
                wordRect = { left: bRect.left + 8, right: bRect.left + 32, top: bRect.top, bottom: bRect.bottom, width: 24, height: bRect.height };
            }
        }

        return { block: blk, range: rng.cloneRange(), wordRect, isAtLineStart };
    }

    function updateCursorWordParallelDotPosition() {
        if (cursorWordDotState.dragging) return;
        if (!isTouchOrTabletOrPhone()) {
            hideCursorWordParallelUI();
            return;
        }
        const info = getCaretBlockAndWordPosition();
        if (!info || !info.wordRect || info.wordRect.top < 40 || info.wordRect.bottom > window.innerHeight - 10) {
            hideCursorWordParallelUI();
            return;
        }

        cursorWordDotState.block = info.block;
        cursorWordDotState.range = info.range;
        cursorWordDotState.wordRect = info.wordRect;
        cursorWordDotState.isAtLineStart = info.isAtLineStart;

        const { dot, menu } = ensureCursorWordParallelDom();
        // Position the green dot centered directly BELOW the word (and safely below the native blue cursor teardrop!)
        const centerX = Math.max(22, Math.min(window.innerWidth - 22, Math.round(info.wordRect.left + Math.min(info.wordRect.width / 2, 34))));
        const topY = Math.min(window.innerHeight - 40, Math.round(info.wordRect.bottom + 14));
        dot.style.left = `${centerX}px`;
        dot.style.top = `${topY}px`;
        dot.style.display = 'inline-flex';
        if (menu) menu.style.display = 'none';
    }

    function findOrCreateInlineSpacerAtRange(block, range) {
        if (!block || !range) return null;
        // Check if an existing .lf-inline-list-spacer is immediately before the caret
        let sc = range.startContainer;
        let so = range.startOffset;

        if (sc.nodeType === 3) {
            // Move to start of current word if caret is mid-word
            const val = sc.nodeValue || '';
            let wordStart = so;
            while (wordStart > 0 && !/\s/.test(val[wordStart - 1])) wordStart--;
            if (wordStart === 0 && sc.previousSibling && sc.previousSibling.nodeType === 1 && sc.previousSibling.classList.contains('lf-inline-list-spacer')) {
                return sc.previousSibling;
            }
            const splitNode = sc.splitText(wordStart);
            const spacer = document.createElement('span');
            spacer.className = 'lf-inline-list-spacer';
            spacer.contentEditable = 'false';
            spacer.innerHTML = '&nbsp;';
            spacer.style.width = '0px';
            splitNode.parentNode.insertBefore(spacer, splitNode);
            return spacer;
        } else if (sc.nodeType === 1) {
            const prevChild = so > 0 ? sc.childNodes[so - 1] : null;
            if (prevChild && prevChild.nodeType === 1 && prevChild.classList.contains('lf-inline-list-spacer')) {
                return prevChild;
            }
            const nextChild = sc.childNodes[so] || null;
            if (nextChild && nextChild.nodeType === 1 && nextChild.classList.contains('lf-inline-list-spacer')) {
                return nextChild;
            }
            const spacer = document.createElement('span');
            spacer.className = 'lf-inline-list-spacer';
            spacer.contentEditable = 'false';
            spacer.innerHTML = '&nbsp;';
            spacer.style.width = '0px';
            sc.insertBefore(spacer, nextChild);
            return spacer;
        }
        return null;
    }

    function getAboveWordStopsViewportX(block) {
        const stops = [];
        if (!block) return stops;
        let cur = block.previousElementSibling;
        let scanned = 0;
        while (cur && scanned < 3) {
            if (cur.classList.contains('lex-chapter-banner')) break;
            if ((cur.textContent || '').trim().length > 0) {
                const walker = document.createTreeWalker(cur, NodeFilter.SHOW_TEXT, null, false);
                let tn;
                const rng = document.createRange();
                while ((tn = walker.nextNode())) {
                    if (tn.parentElement && tn.parentElement.classList && tn.parentElement.classList.contains('lf-inline-list-spacer')) continue;
                    const val = tn.nodeValue || '';
                    const wordRe = /[^\s\u00A0]+/g;
                    let m;
                    while ((m = wordRe.exec(val)) !== null) {
                        try {
                            rng.setStart(tn, m.index);
                            rng.setEnd(tn, Math.min(val.length, m.index + 1));
                            const wr = rng.getBoundingClientRect();
                            if (wr && wr.width > 0) {
                                stops.push({
                                    x: Math.round(wr.left),
                                    top: wr.top,
                                    label: m[0].replace(/^[^a-zA-Z0-9\u0370-\u03FF\u0590-\u05FF]+|[^a-zA-Z0-9\u0370-\u03FF\u0590-\u05FF]+$/g, '').slice(0, 14) || m[0].slice(0, 14)
                                });
                            }
                        } catch (e) {}
                    }
                }
                scanned++;
            }
            cur = cur.previousElementSibling;
        }
        stops.sort((a, b) => a.x - b.x);
        const dedup = [];
        stops.forEach((s) => {
            if (!dedup.length || Math.abs(dedup[dedup.length - 1].x - s.x) > 8) dedup.push(s);
        });
        return dedup;
    }

    function startCursorWordParallelDrag(downEvt) {
        const { block, range, isAtLineStart } = cursorWordDotState;
        if (!block) return;
        const { dot, menu } = ensureCursorWordParallelDom();
        if (menu) menu.style.display = 'none';

        recordPhrasingUndoSnapshot('Parallel Word Align');

        const getPt = (ev) => {
            if (ev.touches && ev.touches.length) return { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
            if (ev.changedTouches && ev.changedTouches.length) return { x: ev.changedTouches[0].clientX, y: ev.changedTouches[0].clientY };
            return { x: ev.clientX, y: ev.clientY };
        };
        const isTouch = Boolean(downEvt.touches);
        const startPt = getPt(downEvt);
        const startX = startPt.x;
        let didMove = false;
        cursorWordDotState.dragging = true;
        dot.classList.add('dragging');

        const aboveStops = getAboveWordStopsViewportX(block);
        let spacerEl = null;
        let startWidthPx = 0;
        let baseWordLeftX = cursorWordDotState.wordRect ? cursorWordDotState.wordRect.left : startX;

        if (isAtLineStart) {
            const startMarginRem = parseFloat(block.style.marginLeft || '0') || 0;
            const defaultPad = (startMarginRem > 0 || block.classList.contains('attach-down')) ? 19 : 0;
            startWidthPx = block.classList.contains('parallel-align-custom')
                ? (parseFloat(block.style.getPropertyValue('--parallel-align-px') || '0') || defaultPad)
                : (block.classList.contains('parallel-indent') ? 80 : defaultPad);
        } else {
            spacerEl = findOrCreateInlineSpacerAtRange(block, range);
            if (spacerEl) {
                startWidthPx = parseFloat(spacerEl.style.width || '0') || 0;
                baseWordLeftX = Math.round(spacerEl.getBoundingClientRect().left);
            }
        }

        const guide = document.getElementById('lfParallelAlignGuideLine') || (() => {
            const g = document.createElement('div');
            g.id = 'lfParallelAlignGuideLine';
            document.body.appendChild(g);
            return g;
        })();

        const onMove = (ev) => {
            if (isTouch && ev.cancelable) ev.preventDefault();
            const pt = getPt(ev);
            const dx = pt.x - startX;
            if (Math.abs(dx) > 4) didMove = true;
            if (!didMove) return;

            const rawW = Math.max(0, Math.min(340, Math.round(startWidthPx + dx)));
            const bRect = block.getBoundingClientRect();
            const candidateViewportX = isAtLineStart ? (bRect.left + rawW) : (baseWordLeftX + rawW);

            // Magnetic snap to word columns above
            let snapped = null;
            for (let i = 0; i < aboveStops.length; i++) {
                if (Math.abs(aboveStops[i].x - candidateViewportX) <= 12) {
                    snapped = aboveStops[i];
                    break;
                }
            }
            const finalW = snapped
                ? Math.max(0, Math.round(snapped.x - (isAtLineStart ? bRect.left : baseWordLeftX)))
                : rawW;

            if (isAtLineStart) {
                if (typeof window.applyParallelOffsetToBlock === 'function') {
                    window.applyParallelOffsetToBlock(block, finalW);
                } else {
                    if (finalW >= 12) {
                        block.classList.add('parallel-indent', 'parallel-align-custom');
                        block.dataset.parallelAlign = 'true';
                        block.style.setProperty('--parallel-align-px', `${finalW}px`);
                    } else {
                        block.classList.remove('parallel-indent', 'parallel-align-custom');
                        block.removeAttribute('data-parallel-align');
                        block.style.removeProperty('--parallel-align-px');
                    }
                }
                dot.style.left = `${Math.max(20, Math.min(window.innerWidth - 20, Math.round(bRect.left + finalW + 12)))}px`;
            } else if (spacerEl) {
                spacerEl.style.width = `${finalW}px`;
                spacerEl.dataset.spacerPx = String(finalW);
                block.dataset.edited = 'true';
                dot.style.left = `${Math.max(20, Math.min(window.innerWidth - 20, Math.round(baseWordLeftX + finalW + 12)))}px`;
            }

            const lineX = Math.round((isAtLineStart ? bRect.left : baseWordLeftX) + finalW);
            const topY = snapped ? Math.max(50, Math.round(snapped.top - 4)) : Math.max(50, Math.round(bRect.top - 36));
            guide.style.left = `${lineX}px`;
            guide.style.top = `${topY}px`;
            guide.style.height = `${Math.max(28, Math.round(bRect.bottom + 8 - topY))}px`;
            guide.classList.toggle('snapped', Boolean(snapped));
            guide.style.display = finalW > 4 ? 'block' : 'none';
        };

        const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            window.removeEventListener('touchmove', onMove, { passive: false });
            window.removeEventListener('touchend', onUp);
            window.removeEventListener('touchcancel', onUp);
            cursorWordDotState.dragging = false;
            dot.classList.remove('dragging');
            guide.style.display = 'none';
            guide.classList.remove('snapped');

            if (didMove) {
                if (spacerEl && (parseFloat(spacerEl.style.width || '0') || 0) < 6) {
                    spacerEl.remove();
                }
                if (typeof window.refreshLocalBlockAttributes === 'function') window.refreshLocalBlockAttributes(block);
                if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
                if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();
                showPowerToast(isAtLineStart ? 'Parallel list aligned' : 'Word spaced for parallel list', 1400);
            } else {
                // Clean up unused 0px spacer and open compact 3-button touch menu right below the dot!
                if (spacerEl && (parseFloat(spacerEl.style.width || '0') || 0) < 4) {
                    spacerEl.remove();
                }
                const dr = dot.getBoundingClientRect();
                menu.style.left = `${Math.max(125, Math.min(window.innerWidth - 125, Math.round(dr.left + dr.width / 2)))}px`;
                menu.style.top = `${Math.min(window.innerHeight - 48, Math.round(dr.bottom + 6))}px`;
                menu.style.display = 'inline-flex';
            }
        };

        if (isTouch) {
            window.addEventListener('touchmove', onMove, { passive: false });
            window.addEventListener('touchend', onUp);
            window.addEventListener('touchcancel', onUp);
        } else {
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
        }
    }

    function quickSnapWordAtCursor() {
        const { block, range, isAtLineStart } = cursorWordDotState;
        if (!block) return;
        recordPhrasingUndoSnapshot('Align Word in Parallel List');
        const aboveStops = getAboveWordStopsViewportX(block);
        const bRect = block.getBoundingClientRect();

        if (isAtLineStart) {
            const curPad = block.classList.contains('parallel-align-custom')
                ? (parseFloat(block.style.getPropertyValue('--parallel-align-px') || '0') || 0)
                : 0;
            const curX = bRect.left + curPad;
            const nextStop = aboveStops.find((s) => s.x > curX + 10);
            const targetPad = nextStop ? Math.round(nextStop.x - bRect.left) : (curPad > 0 ? 0 : 48);
            if (typeof window.applyParallelOffsetToBlock === 'function') {
                window.applyParallelOffsetToBlock(block, targetPad);
            }
        } else {
            const spacer = findOrCreateInlineSpacerAtRange(block, range);
            if (spacer) {
                const curW = parseFloat(spacer.style.width || '0') || 0;
                const baseLeft = spacer.getBoundingClientRect().left;
                const curX = baseLeft + curW;
                const nextStop = aboveStops.find((s) => s.x > curX + 10);
                const nextW = nextStop ? Math.min(300, Math.round(nextStop.x - baseLeft)) : (curW + 36);
                spacer.style.width = `${nextW}px`;
                spacer.dataset.spacerPx = String(nextW);
                block.dataset.edited = 'true';
            }
        }
        if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();
        hideCursorWordParallelUI();
        setTimeout(updateCursorWordParallelDotPosition, 80);
    }

    function splitAndParallelAlignAtCursor() {
        const { block, range } = cursorWordDotState;
        if (!block || !range) return;
        recordPhrasingUndoSnapshot('Split & Parallel Align');

        // Extract text from caret to end of block into a new sibling clause aligned under the word column above!
        const tailRange = document.createRange();
        tailRange.selectNodeContents(block);
        tailRange.setStart(range.startContainer, range.startOffset);
        const frag = tailRange.extractContents();
        const newText = (frag.textContent || '').trim();
        if (!newText) {
            hideCursorWordParallelUI();
            return;
        }

        const newBlock = document.createElement('div');
        newBlock.dataset.bookNum = block.dataset.bookNum || '';
        newBlock.dataset.bookName = block.dataset.bookName || '';
        newBlock.dataset.chapterNum = block.dataset.chapterNum || '';
        newBlock.dataset.verseNum = block.dataset.verseNum || '';
        newBlock.dataset.edited = 'true';
        newBlock.style.marginLeft = block.style.marginLeft || '';
        if (block.classList.contains('has-indent')) newBlock.classList.add('has-indent');
        newBlock.appendChild(frag);
        block.dataset.edited = 'true';

        block.parentNode.insertBefore(newBlock, block.nextSibling);

        // Align the new split clause directly under the second word (or parallel column) of the line above!
        const stops = getAboveWordStopsViewportX(newBlock);
        const bRect = newBlock.getBoundingClientRect();
        const pickStop = stops.length >= 2 ? stops[1] : (stops[0] || null);
        const padPx = pickStop ? Math.max(36, Math.round(pickStop.x - bRect.left)) : 56;
        if (typeof window.applyParallelOffsetToBlock === 'function') {
            window.applyParallelOffsetToBlock(newBlock, padPx);
        } else {
            newBlock.classList.add('parallel-indent', 'parallel-align-custom');
            newBlock.dataset.parallelAlign = 'true';
            newBlock.style.setProperty('--parallel-align-px', `${padPx}px`);
        }

        if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
        if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();
        hideCursorWordParallelUI();
        showPowerToast('Split & parallel-aligned!', 1500);
    }

    function resetParallelSpacingAtCursor() {
        const { block } = cursorWordDotState;
        if (!block) return;
        recordPhrasingUndoSnapshot('Reset Parallel Spacing');
        block.querySelectorAll('.lf-inline-list-spacer').forEach((sp) => sp.remove());
        block.classList.remove('parallel-indent', 'parallel-align-custom');
        block.removeAttribute('data-parallel-align');
        block.style.removeProperty('--parallel-align-px');
        block.dataset.edited = 'true';
        if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();
        hideCursorWordParallelUI();
        showPowerToast('Reset parallel spacing', 1400);
    }

    function initCursorWordParallelDot() {
        ensureCursorWordParallelDom();
        let selTimer = 0;
        const scheduleDotUpdate = () => {
            clearTimeout(selTimer);
            selTimer = setTimeout(updateCursorWordParallelDotPosition, 75);
        };
        document.addEventListener('selectionchange', scheduleDotUpdate);
        document.addEventListener('touchend', scheduleDotUpdate, { passive: true });
        document.addEventListener('mouseup', scheduleDotUpdate, { passive: true });
        document.addEventListener('pointerdown', (e) => {
            const t = e.target;
            if (t && t.closest && t.closest('#lfCursorWordParallelDot, #lfCursorWordParallelMenu')) return;
            const menu = document.getElementById('lfCursorWordParallelMenu');
            if (menu) menu.style.display = 'none';
        }, true);
        const mainEl = document.querySelector('main');
        if (mainEl) {
            mainEl.addEventListener('scroll', () => {
                if (!cursorWordDotState.dragging) hideCursorWordParallelUI();
            }, { passive: true });
        }
    }


    /* =========================================================================
       FEATURE 6: NEW TESTAMENT SYNTAX SPLIT & SUBORDINATION ENGINE
       Powered by MACULA Greek Linguistic Datasets (SBLGNT LowFat, CC BY 4.0)
       from Clear Bible, Inc. / Biblica, with seamless offline fallback.
       Works on BOTH English (BSB/KJV/WEB/ASV/YLT/EMTV) and Greek (SRGNT)!
       ========================================================================= */
    const MACULA_NT_DB_NAME = 'LexFlowMaculaNtSyntaxV1';
    const MACULA_NT_FILES = {
        40: '01-matthew.xml',       41: '02-mark.xml',           42: '03-luke.xml',
        43: '04-john.xml',          44: '05-acts.xml',           45: '06-romans.xml',
        46: '07-1corinthians.xml',  47: '08-2corinthians.xml',   48: '09-galatians.xml',
        49: '10-ephesians.xml',     50: '11-philippians.xml',    51: '12-colossians.xml',
        52: '13-1thessalonians.xml',53: '14-2thessalonians.xml', 54: '15-1timothy.xml',
        55: '16-2timothy.xml',      56: '17-titus.xml',          57: '18-philemon.xml',
        58: '19-hebrews.xml',       59: '20-james.xml',          60: '21-1peter.xml',
        61: '22-2peter.xml',        62: '23-1john.xml',          63: '24-2john.xml',
        64: '25-3john.xml',         65: '26-jude.xml',           66: '27-revelation.xml'
    };

    const SEMANTIC_STYLES = {
        'Purpose':      { dot: '#ef4444', bg: 'rgba(239,68,68,0.16)',    text: '#ef4444' },
        'Result':       { dot: '#ef4444', bg: 'rgba(239,68,68,0.16)',    text: '#ef4444' },
        'Affirmation':  { dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)',   text: '#3b82f6' },
        'Means/Manner': { dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)',   text: '#3b82f6' },
        'Elaboration':  { dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)',   text: '#3b82f6' },
        'Apposition':   { dot: '#d4b483', bg: 'rgba(212,180,131,0.22)',  text: '#c9a66b' },
        'Coordinate':   { dot: '#22c55e', bg: 'rgba(34,197,94,0.16)',    text: '#22c55e' },
        'Series':       { dot: '#22c55e', bg: 'rgba(34,197,94,0.16)',    text: '#22c55e' },
        'Contrary':     { dot: '#991b1b', bg: 'rgba(153,27,27,0.22)',    text: '#e11d48' },
        'Concessive':   { dot: '#991b1b', bg: 'rgba(153,27,27,0.22)',    text: '#e11d48' }
    };

    // Normalized Greek lemma -> discourse relation & English cues
    const GREEK_CONJ_MAP = {
        'ινα':     { rel: 'Purpose',      sub: true,  note: 'Purpose (ἵνα)',     en: ['so that', 'in order that', 'that', 'to'] },
        'οπωσ':    { rel: 'Purpose',      sub: true,  note: 'Purpose (ὅπως)',    en: ['so that', 'that', 'in order that'] },
        'μηποτε':  { rel: 'Purpose',      sub: true,  note: 'Neg. Purpose',      en: ['lest', 'otherwise', 'so that'] },
        'ωστε':    { rel: 'Result',       sub: true,  note: 'Result (ὥστε)',     en: ['so that', 'therefore', 'so then', 'so'] },
        'ουν':     { rel: 'Result',       sub: false, note: 'Inference (οὖν)',   en: ['therefore', 'so', 'then'] },
        'διο':     { rel: 'Result',       sub: false, note: 'Result (διό)',      en: ['therefore', 'for this reason'] },
        'αρα':     { rel: 'Result',       sub: false, note: 'Inference (ἄρα)',   en: ['therefore', 'then', 'so then'] },
        'γαρ':     { rel: 'Affirmation',  sub: true,  note: 'Ground (γάρ)',      en: ['for', 'because'] },
        'οτι':     { rel: 'Affirmation',  sub: true,  note: 'Ground / That (ὅτι)', en: ['because', 'for', 'that', 'since'] },
        'διοτι':   { rel: 'Affirmation',  sub: true,  note: 'Ground (διότι)',    en: ['because', 'for'] },
        'επει':    { rel: 'Affirmation',  sub: true,  note: 'Ground (ἐπεί)',     en: ['since', 'because', 'for'] },
        'επειδη':  { rel: 'Affirmation',  sub: true,  note: 'Ground (ἐπειδή)',   en: ['since', 'because'] },
        'αλλα':    { rel: 'Contrary',     sub: false, note: 'Contrast (ἀλλά)',   en: ['but', 'rather', 'yet'] },
        'πλην':    { rel: 'Contrary',     sub: false, note: 'Contrast (πλήν)',   en: ['but', 'yet', 'however', 'nevertheless'] },
        'ει':      { rel: 'Elaboration',  sub: true,  note: 'Condition (εἰ)',    en: ['if', 'whether', 'since'] },
        'εαν':     { rel: 'Elaboration',  sub: true,  note: 'Condition (ἐάν)',   en: ['if', 'unless', 'whenever'] },
        'καιπερ':  { rel: 'Concessive',   sub: true,  note: 'Concessive',        en: ['although', 'though', 'even though'] },
        'οτε':     { rel: 'Elaboration',  sub: true,  note: 'Temporal (ὅτε)',    en: ['when', 'while'] },
        'οταν':    { rel: 'Elaboration',  sub: true,  note: 'Temporal (ὅταν)',   en: ['when', 'whenever'] },
        'εωσ':     { rel: 'Elaboration',  sub: true,  note: 'Temporal (ἕως)',    en: ['until', 'while'] },
        'καθωσ':   { rel: 'Elaboration',  sub: true,  note: 'Comparison (καθώς)', en: ['just as', 'as', 'even as'] },
        'ωσ':      { rel: 'Elaboration',  sub: true,  note: 'Comparison (ὡς)',   en: ['as', 'like', 'when'] },
        'οσ':      { rel: 'Elaboration',  sub: true,  note: 'Relative (ὅς)',     en: ['who', 'whom', 'whose', 'which', 'that'] },
        'οστισ':   { rel: 'Elaboration',  sub: true,  note: 'Relative (ὅστις)',  en: ['who', 'whoever', 'which'] },
        'δε':      { rel: 'Coordinate',   sub: false, note: 'Next (δέ)',         en: ['but', 'and', 'now', 'yet'] },
        'και':     { rel: 'Coordinate',   sub: false, note: 'Coord (καί)',       en: ['and', 'also', 'even'] },
        'εν':      { rel: 'Means/Manner', sub: true,  note: 'Prep (ἐν)',         en: ['in', 'by', 'with', 'among'] },
        'δια':     { rel: 'Means/Manner', sub: true,  note: 'Prep (διά)',        en: ['through', 'by', 'because of'] },
        'εισ':     { rel: 'Purpose',      sub: true,  note: 'Prep (εἰς)',        en: ['into', 'for', 'to', 'unto'] },
        'κατα':    { rel: 'Elaboration',  sub: true,  note: 'Prep (κατά)',       en: ['according to', 'against', 'throughout'] },
        'υπερ':    { rel: 'Elaboration',  sub: true,  note: 'Prep (ὑπέρ)',       en: ['for', 'on behalf of', 'about'] },
        'προσ':    { rel: 'Purpose',      sub: true,  note: 'Prep (πρός)',       en: ['to', 'toward', 'for', 'with'] },
        'εκ':      { rel: 'Elaboration',  sub: true,  note: 'Prep (ἐκ)',         en: ['from', 'out of', 'of', 'by'] },
        'απο':     { rel: 'Elaboration',  sub: true,  note: 'Prep (ἀπό)',        en: ['from', 'away from'] },
        'μετα':    { rel: 'Elaboration',  sub: true,  note: 'Prep (μετά)',       en: ['with', 'after'] },
        'συν':     { rel: 'Elaboration',  sub: true,  note: 'Prep (σύν)',        en: ['with', 'together with'] }
    };

    const maculaNtMemByBook = new Map();
    const maculaNtPending = new Map();

    function openMaculaNtDb() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(MACULA_NT_DB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('books')) db.createObjectStore('books');
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = (e) => reject(e.target.error);
        });
    }

    async function maculaNtIdbGet(key) {
        try {
            const db = await openMaculaNtDb();
            return await new Promise((resolve) => {
                const tx = db.transaction('books', 'readonly');
                const req = tx.objectStore('books').get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
        } catch (e) { return null; }
    }

    async function maculaNtIdbSet(key, val) {
        try {
            const db = await openMaculaNtDb();
            return await new Promise((resolve) => {
                const tx = db.transaction('books', 'readwrite');
                tx.objectStore('books').put(val, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) { return false; }
    }

    function parseVerseRefFromMacula(refStr) {
        const m = String(refStr || '').match(/\b(\d+):(\d+)\b/);
        if (!m) return null;
        return { chap: parseInt(m[1], 10), verse: parseInt(m[2], 10) };
    }

    // Parse a MACULA Greek SBLGNT LowFat XML file into per-chapter syntactic clause/phrase blueprints!
    function parseMaculaLowfatXmlToChapters(xmlText) {
        const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
        if (!doc || doc.querySelector('parsererror')) return null;

        const sentences = Array.from(doc.getElementsByTagName('sentence'));
        if (!sentences.length) return null;

        // Output: chapters[chapNum][verseNum] = [ { depth, kind, grk, glosses, lead, rel, note, mood } ]
        const chapters = {};

        const pushSeg = (chap, verse, seg) => {
            if (!chap || !verse || !seg || !seg.grk.trim()) return;
            if (!chapters[chap]) chapters[chap] = {};
            if (!chapters[chap][verse]) chapters[chap][verse] = [];
            chapters[chap][verse].push(seg);
        };

        const extractWordMeta = (wEl) => {
            const ref = parseVerseRefFromMacula(wEl.getAttribute('ref') || '');
            const surface = (wEl.textContent || '').trim();
            const after = wEl.getAttribute('after') || ' ';
            const lemma = (wEl.getAttribute('lemma') || '').trim();
            const normL = normGrkLemma(lemma || surface);
            const gloss = (wEl.getAttribute('gloss') || '').trim();
            const pos = (wEl.getAttribute('class') || wEl.getAttribute('pos') || '').toLowerCase();
            const mood = (wEl.getAttribute('mood') || '').toLowerCase();
            const role = (wEl.getAttribute('role') || '').toLowerCase();
            return { ref, surface, after, lemma, normL, gloss, pos, mood, role };
        };

        // Determine whether a <wg> element creates a split boundary and whether it subordinates
        const classifyWg = (wgEl, currentDepth) => {
            const cls = (wgEl.getAttribute('class') || '').toLowerCase();
            const role = (wgEl.getAttribute('role') || '').toLowerCase();
            const cltype = (wgEl.getAttribute('cltype') || '').toLowerCase();
            const rule = (wgEl.getAttribute('rule') || '').toLowerCase();

            // Check direct word children for leading conjunction / preposition / participle / infinitive
            const directWords = Array.from(wgEl.children).filter((c) => c.tagName && c.tagName.toLowerCase() === 'w');
            const firstW = directWords[0] ? extractWordMeta(directWords[0]) : null;
            const secondW = directWords[1] ? extractWordMeta(directWords[1]) : null;
            const conjW = (firstW && (firstW.pos === 'conj' || firstW.pos === 'prep' || GREEK_CONJ_MAP[firstW.normL]))
                ? firstW
                : ((secondW && GREEK_CONJ_MAP[secondW.normL] && (secondW.normL === 'γαρ' || secondW.normL === 'δε' || secondW.normL === 'ουν')) ? secondW : null);
            const conjInfo = conjW ? GREEK_CONJ_MAP[conjW.normL] : null;

            // Check if this wg has a participle or infinitive as its head verb
            let hasPartVerb = false;
            let hasInfVerb = false;
            let hasImpVerb = false;
            let hasFiniteVerb = false;
            for (let i = 0; i < directWords.length; i++) {
                const wm = extractWordMeta(directWords[i]);
                if (wm.pos === 'verb') {
                    if (wm.mood === 'participle') hasPartVerb = true;
                    else if (wm.mood === 'infinitive') hasInfVerb = true;
                    else if (wm.mood === 'imperative') { hasImpVerb = true; hasFiniteVerb = true; }
                    else hasFiniteVerb = true;
                }
            }

            const totalWords = wgEl.getElementsByTagName('w').length;

            // 1. Prepositional phrase (<wg class="pp">) with at least 2 words
            if (cls === 'pp' && totalWords >= 2) {
                return {
                    boundary: true,
                    kind: 'pp',
                    nextDepth: Math.min(4, currentDepth + 1),
                    lead: conjW ? conjW.normL : (firstW ? firstW.normL : ''),
                    rel: conjInfo ? conjInfo.rel : 'Means/Manner',
                    note: conjInfo ? conjInfo.note : 'Prep Phrase',
                    mood: ''
                };
            }

            // 2. Clause (<wg class="cl">)
            if (cls === 'cl') {
                // Wrapper combining coordinated clauses (CLaCL / CL+CL): don't emit as its own leaf, let children split
                const childCls = Array.from(wgEl.children).filter((c) => c.tagName && c.tagName.toLowerCase() === 'wg' && (c.getAttribute('class') || '').toLowerCase() === 'cl');
                if (childCls.length >= 2 && directWords.length <= 1 && !hasFiniteVerb && !hasPartVerb) {
                    return { boundary: false, wrapperOnly: true, nextDepth: currentDepth };
                }

                const isSubRole = ['adv', 'o', 's', 'p', 'c', 'apposition'].includes(role) || /rel|sub|part|inf/i.test(cltype + ' ' + rule);
                const isPartClause = hasPartVerb && !hasFiniteVerb;
                const isInfClause = hasInfVerb && !hasFiniteVerb;
                const isCoord = conjW && (conjW.normL === 'και' || conjW.normL === 'δε' || conjW.normL === 'αλλα' || conjW.normL === 'ουν');

                let kind = 'main';
                let nextDepth = currentDepth;
                let rel = conjInfo ? conjInfo.rel : '';
                let note = hasImpVerb ? 'Command' : (hasFiniteVerb ? 'Main Clause' : 'Clause');

                if (isPartClause) {
                    kind = 'part';
                    nextDepth = Math.min(4, currentDepth + 1);
                    if (!rel) rel = 'Means/Manner';
                    note = 'Participle';
                } else if (isInfClause) {
                    kind = 'inf';
                    nextDepth = Math.min(4, currentDepth + 1);
                    if (!rel) rel = 'Purpose';
                    note = 'Infinitive';
                } else if ((conjInfo && conjInfo.sub) || (isSubRole && !isCoord)) {
                    kind = 'sub';
                    nextDepth = Math.min(4, currentDepth + 1);
                    if (!rel) rel = (role === 'apposition' ? 'Apposition' : 'Elaboration');
                    note = conjInfo ? conjInfo.note : (role === 'adv' ? 'Subordinate' : 'Modifier Clause');
                } else if (isCoord && currentDepth > 0) {
                    kind = 'coord';
                    nextDepth = currentDepth;
                    note = conjInfo ? conjInfo.note : 'Coordinate';
                } else if (isCoord) {
                    kind = 'coord';
                    nextDepth = 0;
                    note = conjInfo ? conjInfo.note : 'Coordinate';
                } else if (currentDepth > 0) {
                    kind = 'sub';
                    nextDepth = Math.min(4, currentDepth);
                }

                return {
                    boundary: true,
                    kind,
                    nextDepth,
                    lead: conjW ? conjW.normL : '',
                    rel,
                    note,
                    mood: hasImpVerb ? 'imperative' : (hasPartVerb ? 'participle' : (hasInfVerb ? 'infinitive' : (hasFiniteVerb ? 'indicative' : '')))
                };
            }

            // 3. Appositional / participial NP modifiers with 3+ words
            if ((role === 'apposition' || hasPartVerb) && totalWords >= 3) {
                return {
                    boundary: true,
                    kind: hasPartVerb ? 'part' : 'sub',
                    nextDepth: Math.min(4, currentDepth + 1),
                    lead: conjW ? conjW.normL : '',
                    rel: role === 'apposition' ? 'Apposition' : 'Elaboration',
                    note: role === 'apposition' ? 'Apposition' : 'Participle',
                    mood: hasPartVerb ? 'participle' : ''
                };
            }

            return { boundary: false, nextDepth: currentDepth };
        };

        sentences.forEach((sentEl) => {
            // Walk sentence DOM in document order, collecting word runs segmented by clause/pp boundaries
            let activeRuns = []; // Array of { chap, verse, depth, kind, words: [], lead, rel, note, mood }
            let curRun = null;

            const flushRun = () => {
                if (curRun && curRun.words.length > 0) {
                    activeRuns.push(curRun);
                }
                curRun = null;
            };

            const startRun = (meta) => {
                flushRun();
                curRun = {
                    chap: 0,
                    verse: 0,
                    depth: meta.depth || 0,
                    kind: meta.kind || 'main',
                    lead: meta.lead || '',
                    rel: meta.rel || '',
                    note: meta.note || '',
                    mood: meta.mood || '',
                    words: []
                };
            };

            const walkNode = (el, ctx) => {
                const tag = el.tagName ? el.tagName.toLowerCase() : '';
                if (tag === 'w') {
                    const wm = extractWordMeta(el);
                    if (!wm.surface) return;
                    if (!curRun) startRun(ctx);
                    // If verse changes mid-run, flush cleanly so every segment belongs to a single verse
                    if (wm.ref && curRun.verse && (curRun.verse !== wm.ref.verse || curRun.chap !== wm.ref.chap)) {
                        const carryCtx = { ...ctx, rel: curRun.rel, note: curRun.note };
                        startRun(carryCtx);
                    }
                    if (wm.ref) {
                        curRun.chap = wm.ref.chap;
                        curRun.verse = wm.ref.verse;
                    }
                    if (!curRun.lead && GREEK_CONJ_MAP[wm.normL] && curRun.words.length <= 1) {
                        curRun.lead = wm.normL;
                        if (!curRun.rel) curRun.rel = GREEK_CONJ_MAP[wm.normL].rel;
                        if (!curRun.note || curRun.note === 'Clause') curRun.note = GREEK_CONJ_MAP[wm.normL].note;
                    }
                    if (wm.mood === 'imperative') {
                        curRun.mood = 'imperative';
                        if (curRun.note === 'Main Clause' || curRun.note === 'Clause') curRun.note = 'Command';
                    }
                    curRun.words.push(wm);
                    return;
                }

                if (tag === 'wg') {
                    const info = classifyWg(el, ctx.depth);
                    if (info.boundary) {
                        const childCtx = {
                            depth: info.nextDepth,
                            kind: info.kind,
                            lead: info.lead,
                            rel: info.rel,
                            note: info.note,
                            mood: info.mood
                        };
                        startRun(childCtx);
                        Array.from(el.children).forEach((ch) => walkNode(ch, childCtx));
                        flushRun();
                        return;
                    }
                }

                Array.from(el.children).forEach((ch) => walkNode(ch, ctx));
            };

            const rootCtx = { depth: 0, kind: 'main', lead: '', rel: '', note: 'Main Clause', mood: '' };
            Array.from(sentEl.children).forEach((ch) => {
                const t = ch.tagName ? ch.tagName.toLowerCase() : '';
                if (t === 'p' || t === 'milestone') return; // skip <p> plain sentence text wrapper
                walkNode(ch, rootCtx);
            });
            flushRun();

            // Normalize & push segments grouped by verse
            activeRuns.forEach((run) => {
                if (!run.chap || !run.verse || !run.words.length) return;
                // Merge dangling 1-word conjunction-only fragments into the next segment? Handled below per verse.
                const grk = run.words.map((w) => w.surface + (w.after || ' ')).join('').replace(/\s+/g, ' ').trim();
                const glosses = run.words
                    .map((w) => w.gloss)
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase()
                    .replace(/[^a-z0-9\s']/g, ' ')
                    .split(/\s+/)
                    .filter((g) => g.length >= 2);
                pushSeg(run.chap, run.verse, {
                    d: Math.max(0, Math.min(4, run.depth)),
                    k: run.kind,
                    g: grk,
                    gl: glosses,
                    l: run.lead,
                    r: run.rel,
                    n: run.note,
                    m: run.mood,
                    wc: run.words.length
                });
            });
        });

        // Clean pass: merge orphan 1-word conjunctions/particles forward into the following clause within each verse
        Object.keys(chapters).forEach((cKey) => {
            const vMap = chapters[cKey];
            Object.keys(vMap).forEach((vKey) => {
                const raw = vMap[vKey];
                const merged = [];
                for (let i = 0; i < raw.length; i++) {
                    const seg = raw[i];
                    if (seg.wc <= 1 && i + 1 < raw.length && !seg.m) {
                        const nxt = raw[i + 1];
                        nxt.g = `${seg.g} ${nxt.g}`.trim();
                        nxt.gl = [...seg.gl, ...nxt.gl];
                        nxt.wc += seg.wc;
                        if (!nxt.l && seg.l) nxt.l = seg.l;
                        if (!nxt.r && seg.r) nxt.r = seg.r;
                        if ((!nxt.n || nxt.n === 'Clause') && seg.n) nxt.n = seg.n;
                    } else if (seg.wc <= 1 && merged.length > 0 && !seg.m) {
                        const prev = merged[merged.length - 1];
                        prev.g = `${prev.g} ${seg.g}`.trim();
                        prev.gl = [...prev.gl, ...seg.gl];
                        prev.wc += seg.wc;
                    } else {
                        merged.push(seg);
                    }
                }
                // Normalize minimum depth per verse only if the verse starts a fresh sentence (starts with capital or main)
                vMap[vKey] = merged;
            });
        });

        return chapters;
    }

    async function ensureMaculaNtBookLoaded(bookNum) {
        const bNum = parseInt(bookNum, 10);
        if (!bNum || bNum < 40 || bNum > 66) return null;
        if (maculaNtMemByBook.has(bNum)) return maculaNtMemByBook.get(bNum);

        const cached = await maculaNtIdbGet(`nt_book_${bNum}`);
        if (cached && typeof cached === 'object' && Object.keys(cached).length > 0) {
            maculaNtMemByBook.set(bNum, cached);
            return cached;
        }

        if (maculaNtPending.has(bNum)) return maculaNtPending.get(bNum);

        const fileName = MACULA_NT_FILES[bNum];
        if (!fileName) return null;

        const prom = (async () => {
            const urls = [
                `https://cdn.jsdelivr.net/gh/Clear-Bible/macula-greek@main/SBLGNT/lowfat/${fileName}`,
                `https://raw.githubusercontent.com/Clear-Bible/macula-greek/main/SBLGNT/lowfat/${fileName}`
            ];
            let xmlTxt = null;
            for (let i = 0; i < urls.length; i++) {
                try {
                    const res = await fetch(urls[i]);
                    if (res.ok) { xmlTxt = await res.text(); break; }
                } catch (e) {}
            }
            if (!xmlTxt) return null;

            const parsed = parseMaculaLowfatXmlToChapters(xmlTxt);
            if (parsed && Object.keys(parsed).length > 0) {
                maculaNtMemByBook.set(bNum, parsed);
                await maculaNtIdbSet(`nt_book_${bNum}`, parsed);
                return parsed;
            }
            return null;
        })();

        maculaNtPending.set(bNum, prom);
        const res = await prom;
        maculaNtPending.delete(bNum);
        return res;
    }

    // Filter/collapse MACULA blueprint segments to the requested granularity: 'backbone' | 'standard' | 'detailed'
    function collapseMaculaSegsForGranularity(rawSegs, granularity) {
        if (!Array.isArray(rawSegs) || !rawSegs.length) return [];
        const out = [];
        rawSegs.forEach((seg, idx) => {
            const copy = { ...seg, gl: [...(seg.gl || [])] };
            const shouldMergeWithPrev = (() => {
                if (out.length === 0) return false;
                if (granularity === 'detailed') return false;
                if (granularity === 'standard') {
                    // Merge short prepositional phrases (< 4 Greek words) back into their parent clause
                    return copy.k === 'pp' && copy.wc < 4;
                }
                // 'backbone': keep main clauses, major pivots (therefore/for/because/but/so that), and major finite clauses
                if (copy.k === 'pp' || copy.k === 'inf' || (copy.k === 'part' && copy.wc < 4)) return true;
                if (copy.d >= 2 && !['Purpose', 'Result', 'Affirmation', 'Contrary'].includes(copy.r)) return true;
                return false;
            })();

            if (shouldMergeWithPrev) {
                const prev = out[out.length - 1];
                prev.g = `${prev.g} ${copy.g}`.trim();
                prev.gl = [...prev.gl, ...copy.gl];
                prev.wc += copy.wc;
            } else {
                if (granularity === 'backbone') copy.d = Math.min(1, copy.d);
                else if (granularity === 'standard') copy.d = Math.min(3, copy.d);
                else copy.d = Math.min(4, copy.d);
                out.push(copy);
            }
        });
        return out;
    }

    // Detect clean English semantic relation & natural subordination for a clause string
    function classifyEnglishClause(clauseText, granularity) {
        const clean = String(clauseText || '').replace(/^[“"'‘’(\s]+/, '').trim();
        // Check built-in hinge detector first if available
        const builtIn = typeof window.detectClauseHingeSuggestion === 'function' ? window.detectClauseHingeSuggestion(clean) : null;
        if (builtIn) {
            const isSub = /^(?:because|for|since|so\s+that|in\s+order\s+that|that|although|though|even\s+though|by|through|with)\b/i.test(clean);
            return {
                rel: builtIn.relation,
                isSub,
                note: builtIn.matchedWord ? `${builtIn.relation} (${builtIn.matchedWord})` : builtIn.relation
            };
        }
        if (/^(?:so\s+that|in\s+order\s+that|in\s+order\s+to|lest)\b/i.test(clean)) return { rel: 'Purpose', isSub: true, note: 'Purpose' };
        if (/^(?:therefore|so\s+then|consequently|for\s+this\s+reason|thus)\b/i.test(clean)) return { rel: 'Result', isSub: false, note: 'Inference' };
        if (/^(?:because|for|since|seeing\s+that)\b/i.test(clean)) return { rel: 'Affirmation', isSub: true, note: 'Ground' };
        if (/^(?:but|yet|however|nevertheless|instead|rather)\b/i.test(clean)) return { rel: 'Contrary', isSub: false, note: 'Contrast' };
        if (/^(?:although|though|even\s+though|even\s+if)\b/i.test(clean)) return { rel: 'Concessive', isSub: true, note: 'Concessive' };
        if (/^(?:if|unless|whether)\b/i.test(clean)) return { rel: 'Elaboration', isSub: true, note: 'Condition' };
        if (/^(?:who|whom|whose|which|that|where|when|while|until|before|after|just\s+as|as)\b/i.test(clean)) return { rel: 'Elaboration', isSub: true, note: 'Modifier' };
        if (/^(?:by|through|with|in\s+christ|in\s+him|in\s+the\s+lord|in\s+the\s+spirit|according\s+to)\b/i.test(clean)) return { rel: 'Means/Manner', isSub: true, note: 'Prep Phrase' };
        if (/^(?:in|into|to|unto|for|from|upon|over|under|among|before|of)\b/i.test(clean) && granularity === 'detailed') return { rel: 'Elaboration', isSub: true, note: 'Prep Phrase' };
        if (/^[a-z]+ing\b/i.test(clean)) return { rel: 'Means/Manner', isSub: true, note: 'Participle' };
        if (/^to\s+[a-z]+\b/i.test(clean)) return { rel: 'Purpose', isSub: true, note: 'Infinitive' };
        if (/^(?:and|nor|or|also|moreover)\b/i.test(clean)) return { rel: 'Coordinate', isSub: false, note: 'Coordinate' };
        return { rel: '', isSub: false, note: 'Main Clause' };
    }

    // Split an English verse cleanly at natural clause/phrase boundaries for the chosen granularity
    function splitEnglishVerseCleanly(rawText, granularity) {
        const txt = String(rawText || '').replace(/\s+/g, ' ').trim();
        if (!txt) return [];

        let regex;
        if (granularity === 'backbone') {
            regex = /(?<=[.;?!—:])\s+|(?<=,)\s+(?=(?:therefore|for|because|but|yet|so\s+that|in\s+order\s+that|although|though)\b)|\s+(?=(?:therefore|so\s+that|in\s+order\s+that)\b)/i;
        } else if (granularity === 'detailed') {
            regex = /(?<=[.;?!—:])\s+|(?<=,)\s+(?=(?:and|but|or|nor|for|because|since|so\s+that|in\s+order\s+that|therefore|yet|though|although|who|whom|whose|which|that|where|when|while|if|unless|just\s+as|as|by|through|in|into|with|to|from|according\s+to|[a-z]+ing)\b)|\s+(?=(?:because|so\s+that|in\s+order\s+that|therefore|although|even\s+though|according\s+to|in\s+christ|in\s+him|in\s+the\s+lord|in\s+the\s+spirit|through\s+him|through\s+jesus|through\s+the|by\s+the\s+grace|to\s+the\s+praise)\b)/i;
        } else {
            // 'standard'
            regex = /(?<=[.;?!—:])\s+|(?<=,)\s+(?=(?:and|but|or|for|because|since|so\s+that|in\s+order\s+that|therefore|yet|though|although|who|whom|whose|which|that|where|when|while|if|unless|just\s+as|as|by|through|[a-z]+ing)\b)|\s+(?=(?:because|so\s+that|in\s+order\s+that|therefore|although|even\s+though)\b)/i;
        }

        const rawParts = txt.split(regex).map((s) => s.trim()).filter(Boolean);
        // Merge tiny orphan fragments (<= 2 words unless they are a complete sentence ending in .?!)
        const minWords = granularity === 'detailed' ? 2 : 3;
        const cleanParts = [];
        for (let i = 0; i < rawParts.length; i++) {
            const p = rawParts[i];
            const wc = p.split(/\s+/).length;
            const endsSentence = /[.?!]["'”’]?$/.test(p);
            if (wc < minWords && !endsSentence && cleanParts.length > 0 && !/^(?:therefore|but|for|because|so\s+that)\b/i.test(p)) {
                cleanParts[cleanParts.length - 1] = `${cleanParts[cleanParts.length - 1]} ${p}`;
            } else {
                cleanParts.push(p);
            }
        }
        return cleanParts.length ? cleanParts : [txt];
    }

    // Align MACULA Greek syntax clauses with either Greek SRGNT or English translation text!
    function buildSyntacticClausesForVerse(verseNum, rawText, maculaRawSegs, isGreekCorpus, granularity) {
        const macSegs = collapseMaculaSegsForGranularity(maculaRawSegs || [], granularity);

        // CASE A: Original Greek Corpus -> direct MACULA Greek clause splits!
        if (isGreekCorpus && macSegs.length > 0) {
            return macSegs.map((s) => ({
                verse: verseNum,
                text: s.g,
                level: s.d,
                rel: s.r || '',
                note: s.n || (s.d === 0 ? 'Main Clause' : 'Subordinate'),
                source: 'macula'
            }));
        }

        // CASE B: English Translation -> clean English clause boundaries enriched by MACULA's Greek syntax tree!
        const enParts = splitEnglishVerseCleanly(rawText, granularity);
        const result = [];
        let runningDepth = 0;

        enParts.forEach((part, idx) => {
            const enInfo = classifyEnglishClause(part, granularity);
            const partWords = part.toLowerCase().replace(/[^a-z0-9\s']/g, ' ').split(/\s+/).filter((w) => w.length >= 3);
            const partWordSet = new Set(partWords);

            // Match this English clause to the best corresponding MACULA Greek clause via BSB gloss overlap + position
            let bestMac = null;
            let bestScore = -1;
            if (macSegs.length > 0) {
                const relPos = enParts.length > 1 ? idx / (enParts.length - 1) : 0;
                macSegs.forEach((ms, mIdx) => {
                    const mPos = macSegs.length > 1 ? mIdx / (macSegs.length - 1) : 0;
                    let overlap = 0;
                    (ms.gl || []).forEach((gw) => {
                        if (gw.length >= 3 && partWordSet.has(gw)) overlap += 2;
                    });
                    // Conjunction correspondence bonus
                    const conjMeta = ms.l ? GREEK_CONJ_MAP[ms.l] : null;
                    if (conjMeta && conjMeta.en) {
                        const lowStart = part.toLowerCase().replace(/^[“"'‘’\s]+/, '');
                        if (conjMeta.en.some((cue) => lowStart.startsWith(cue + ' '))) overlap += 3;
                    }
                    const posBonus = Math.max(0, 1.5 - Math.abs(relPos - mPos) * 2.5);
                    const score = overlap + posBonus;
                    if (score > bestScore) {
                        bestScore = score;
                        bestMac = ms;
                    }
                });
            }

            let level = 0;
            let rel = enInfo.rel;
            let note = enInfo.note;

            if (bestMac && bestScore >= 1.8) {
                level = bestMac.d;
                // Keep main sentence starts (after a period) grounded at level 0
                if (idx > 0 && /[.?!]["'”’]?$/.test(enParts[idx - 1]) && !enInfo.isSub && bestMac.k === 'main') {
                    level = 0;
                }
                if (enInfo.isSub && level === 0) level = 1;
                if (!rel && bestMac.r) rel = bestMac.r;
                if (bestMac.n && bestMac.n !== 'Clause') note = bestMac.n;
                runningDepth = level;
            } else {
                // Smart English syntactic depth progression
                const prevEndedSent = idx > 0 && /[.?!]["'”’]?$/.test(enParts[idx - 1]);
                if (idx === 0 || prevEndedSent) {
                    runningDepth = enInfo.isSub ? 1 : 0;
                } else if (enInfo.isSub) {
                    const maxD = granularity === 'backbone' ? 1 : (granularity === 'detailed' ? 3 : 2);
                    runningDepth = Math.min(maxD, runningDepth === 0 ? 1 : runningDepth + (enInfo.note === 'Prep Phrase' ? 1 : 0));
                } else if (/^(?:but|yet|therefore|so\s+then)\b/i.test(part)) {
                    runningDepth = Math.max(0, runningDepth - 1);
                }
                level = runningDepth;
            }

            result.push({
                verse: verseNum,
                text: part,
                level: Math.max(0, Math.min(4, level)),
                rel: idx === 0 && rel === 'Coordinate' ? '' : rel,
                note: note || (level === 0 ? 'Main Clause' : 'Subordinate'),
                source: bestMac ? 'macula' : 'heuristic'
            });
        });

        return result;
    }

    // Collect current unsplit verse text from #flowEditor for a chapter
    function readChapterVersesFromEditor(bookNum, chapNum) {
        const ed = getEditor();
        if (!ed) return [];
        const blocks = Array.from(ed.querySelectorAll(
            `div[data-book-num="${bookNum}"][data-chapter-num="${chapNum}"]:not(.lex-chapter-banner):not(.lex-thought-spacer)`
        ));
        const byVerse = new Map();
        const order = [];
        blocks.forEach((blk) => {
            const v = parseInt(blk.dataset.verseNum || '0', 10);
            if (!v) return;
            const clone = blk.cloneNode(true);
            clone.querySelectorAll('.ot-in-nt-inline-badge, .lf-cf-inline-badge, .lf-inline-list-spacer').forEach((n) => n.remove());
            const txt = (clone.textContent || '').replace(/\s+/g, ' ').trim();
            if (!byVerse.has(v)) {
                byVerse.set(v, { verse: v, parts: [], blocks: [] });
                order.push(v);
            }
            if (txt) byVerse.get(v).parts.push(txt);
            byVerse.get(v).blocks.push(blk);
        });
        return order.map((v) => {
            const rec = byVerse.get(v);
            return { verse: v, text: rec.parts.join(' ').replace(/\s+/g, ' ').trim(), blocks: rec.blocks };
        });
    }

    const ntSplitState = {
        bookNum: 40,
        chapter: 1,
        startVerse: 1,
        endVerse: 10,
        maxVerse: 25,
        granularity: 'standard', // 'backbone' | 'standard' | 'detailed'
        applyLabels: true,
        maculaChap: null,
        usingMacula: false,
        previewClauses: []
    };

    function ensureNtSyntaxSplitModalDom() {
        let ov = document.getElementById('lfNtSyntaxSplitOverlay');
        if (ov) return ov;
        ensurePowerStyles();

        ov = document.createElement('div');
        ov.id = 'lfNtSyntaxSplitOverlay';
        ov.className = 'lf-ps-overlay';
        ov.innerHTML = `
            <div class="lf-ps-dialog" role="dialog" aria-modal="true" aria-label="New Testament Syntax Split & Subordination">
                <div class="lf-ps-header">
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#059669,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;">
                            <i class="fa-solid fa-diagram-next"></i>
                        </div>
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <strong style="font-size:15px;">NT Syntax Split &amp; Subordination</strong>
                                <span id="lfNtSplitRefBadge" style="padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:800;background:#d1fae5;color:#065f46;">Ephesians 1:1-14</span>
                                <span id="lfNtSplitSourceBadge" style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:#e0e7ff;color:#3730a3;">MACULA Greek SBLGNT</span>
                            </div>
                            <div style="font-size:11px;opacity:0.74;">Preview Greek-tree clause breaks &amp; subordination levels, apply directly to Flow Editor, then edit freely (⌘/Ctrl+Z to undo)</div>
                        </div>
                    </div>
                    <button type="button" id="lfNtSplitCloseBtn" style="border:none;background:transparent;font-size:19px;font-weight:800;cursor:pointer;color:inherit;padding:2px 8px;" title="Close (Esc)">✕</button>
                </div>

                <!-- Controls Bar -->
                <div style="padding:10px 18px;border-bottom:1px solid rgba(148,163,184,0.22);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0;" class="bg-slate-50/90 dark:bg-zinc-900/90">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                        <span style="font-size:11px;font-weight:800;opacity:0.72;">Depth:</span>
                        <button type="button" class="lf-ps-pill" data-nt-gran="backbone">Main Backbone</button>
                        <button type="button" class="lf-ps-pill active" data-nt-gran="standard">Standard Clauses</button>
                        <button type="button" class="lf-ps-pill" data-nt-gran="detailed">Detailed Phrases</button>
                        <span style="width:1px;height:18px;background:rgba(148,163,184,0.35);margin:0 2px;"></span>
                        <button type="button" id="lfNtSplitLabelsToggle" class="lf-ps-pill active" title="Auto-apply semantic relationship pills (Purpose, Result, Ground, Contrast, etc.)">Semantic Labels: On</button>
                    </div>
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11.5px;">
                        <span style="font-weight:700;opacity:0.75;">Verses:</span>
                        <input type="number" id="lfNtSplitStartV" min="1" value="1" style="width:52px;padding:3px 6px;border-radius:8px;border:1px solid rgba(148,163,184,0.45);background:transparent;font-weight:800;text-align:center;" class="select-text">
                        <span>–</span>
                        <input type="number" id="lfNtSplitEndV" min="1" value="14" style="width:52px;padding:3px 6px;border-radius:8px;border:1px solid rgba(148,163,184,0.45);background:transparent;font-weight:800;text-align:center;" class="select-text">
                        <button type="button" id="lfNtSplitFullChapBtn" class="lf-ps-pill" style="padding:3px 8px;font-size:10.5px;">Full Ch</button>
                    </div>
                </div>

                <!-- Live Visual Preview Body -->
                <div id="lfNtSplitPreviewBody" class="lf-ps-body"></div>

                <!-- Action Footer -->
                <div class="lf-ps-footer">
                    <div style="font-size:10.5px;">
                        <strong>Syntax Trees:</strong> <a href="https://github.com/Clear-Bible/macula-greek" target="_blank" rel="noopener noreferrer" style="color:#4f46e5;text-decoration:underline;font-weight:600;">MACULA Greek (SBLGNT LowFat)</a> &bull; Clear Bible, Inc. / Biblica (CC BY 4.0)
                    </div>
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
                        <button type="button" id="lfNtSplitResetBtn" class="lf-ps-pill" style="color:#b91c1c;border-color:rgba(220,38,38,0.35);" title="Rejoin the selected verses into single unsplit lines (Undoable)">
                            <i class="fa-solid fa-rotate-left"></i>Reset Range to Unsplit
                        </button>
                        <button type="button" id="lfNtSplitApplyBtn" style="padding:7px 16px;border-radius:999px;border:none;background:linear-gradient(135deg,#059669,#4f46e5);color:#fff;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(79,70,229,0.32);display:inline-flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-wand-magic-sparkles"></i><span>Apply to Flow Editor</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        ov.addEventListener('click', (e) => { if (e.target === ov) closeNtSyntaxSplitModal(); });
        ov.querySelector('#lfNtSplitCloseBtn').addEventListener('click', closeNtSyntaxSplitModal);

        ov.querySelectorAll('[data-nt-gran]').forEach((btn) => {
            btn.addEventListener('click', () => {
                ntSplitState.granularity = btn.getAttribute('data-nt-gran');
                ov.querySelectorAll('[data-nt-gran]').forEach((b) => b.classList.toggle('active', b === btn));
                recomputeAndRenderNtSplitPreview();
            });
        });

        ov.querySelector('#lfNtSplitLabelsToggle').addEventListener('click', (e) => {
            ntSplitState.applyLabels = !ntSplitState.applyLabels;
            e.currentTarget.classList.toggle('active', ntSplitState.applyLabels);
            e.currentTarget.textContent = ntSplitState.applyLabels ? 'Semantic Labels: On' : 'Semantic Labels: Off';
            recomputeAndRenderNtSplitPreview();
        });

        const onRangeChange = () => {
            const s = Math.max(1, Math.min(ntSplitState.maxVerse, parseInt(ov.querySelector('#lfNtSplitStartV').value, 10) || 1));
            const e = Math.max(s, Math.min(ntSplitState.maxVerse, parseInt(ov.querySelector('#lfNtSplitEndV').value, 10) || ntSplitState.maxVerse));
            ntSplitState.startVerse = s;
            ntSplitState.endVerse = e;
            recomputeAndRenderNtSplitPreview();
        };
        ov.querySelector('#lfNtSplitStartV').addEventListener('change', onRangeChange);
        ov.querySelector('#lfNtSplitEndV').addEventListener('change', onRangeChange);
        ov.querySelector('#lfNtSplitFullChapBtn').addEventListener('click', () => {
            ntSplitState.startVerse = 1;
            ntSplitState.endVerse = ntSplitState.maxVerse;
            ov.querySelector('#lfNtSplitStartV').value = '1';
            ov.querySelector('#lfNtSplitEndV').value = String(ntSplitState.maxVerse);
            recomputeAndRenderNtSplitPreview();
        });

        ov.querySelector('#lfNtSplitApplyBtn').addEventListener('click', applyNtSyntaxSplitToEditor);
        ov.querySelector('#lfNtSplitResetBtn').addEventListener('click', resetNtSyntaxSplitRangeInEditor);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.classList.contains('open')) closeNtSyntaxSplitModal();
        });

        return ov;
    }

    function recomputeAndRenderNtSplitPreview() {
        const { bookNum, chapter, startVerse, endVerse, granularity, applyLabels, maculaChap } = ntSplitState;
        const bName = BOOK_NAMES[bookNum] || 'Book';
        const refBadge = document.getElementById('lfNtSplitRefBadge');
        if (refBadge) refBadge.textContent = startVerse === 1 && endVerse === ntSplitState.maxVerse ? `${bName} ${chapter} (Full Ch)` : `${bName} ${chapter}:${startVerse}–${endVerse}`;

        const srcBadge = document.getElementById('lfNtSplitSourceBadge');
        if (srcBadge) {
            srcBadge.textContent = ntSplitState.usingMacula ? 'MACULA Greek SBLGNT' : 'Smart Greek/English Syntax';
        }

        const verses = readChapterVersesFromEditor(bookNum, chapter).filter((v) => v.verse >= startVerse && v.verse <= endVerse);
        const isGreek = getCorpusTypeSafe() === 'srgnt';
        const allClauses = [];
        verses.forEach((vObj) => {
            const macSegs = (maculaChap && maculaChap[vObj.verse]) ? maculaChap[vObj.verse] : null;
            const built = buildSyntacticClausesForVerse(vObj.verse, vObj.text, macSegs, isGreek, granularity);
            allClauses.push(...built);
        });
        ntSplitState.previewClauses = allClauses;

        const body = document.getElementById('lfNtSplitPreviewBody');
        if (!body) return;
        if (!allClauses.length) {
            body.innerHTML = '<div style="padding:24px;text-align:center;opacity:0.7;">No verses found in this range.</div>';
            return;
        }

        let lastShownV = -1;
        body.innerHTML = `
            <div class="lf-ps-card" style="padding:14px 16px;display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:8px;margin-bottom:4px;border-bottom:1px solid rgba(148,163,184,0.22);font-size:11px;opacity:0.78;">
                    <span><strong>${allClauses.length} clauses</strong> across ${verses.length} verse${verses.length === 1 ? '' : 's'} &bull; Ready to edit in Flow mode after applying</span>
                    <span>Indents = Greek syntactic subordination depth</span>
                </div>
                ${allClauses.map((cl) => {
                    const showV = cl.verse !== lastShownV;
                    lastShownV = cl.verse;
                    const indentPx = cl.level * 22;
                    const sem = (applyLabels && cl.rel && SEMANTIC_STYLES[cl.rel]) ? SEMANTIC_STYLES[cl.rel] : null;
                    return `
                        <div style="margin-left:${indentPx}px;${cl.level > 0 ? 'border-left:2.5px solid #9ca3af;padding-left:11px;' : ''}padding-top:3px;padding-bottom:3px;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px;">
                            <div style="font-family:Georgia,serif;font-size:15.5px;line-height:1.55;flex:1 1 240px;">
                                ${showV ? `<span style="font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:800;color:#d97706;margin-right:6px;">v${cl.verse}</span>` : ''}
                                <span>${escapeHtml(cl.text)}</span>
                            </div>
                            <div style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
                                ${sem ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:700;background:${sem.bg};color:${sem.text};border:1px solid ${sem.dot};"><span style="width:6px;height:6px;border-radius:999px;background:${sem.dot};"></span>${escapeHtml(cl.rel)}</span>` : ''}
                                <span style="padding:1px 6px;border-radius:6px;font-size:9.5px;font-weight:700;background:rgba(148,163,184,0.16);opacity:0.82;">${escapeHtml(cl.note)}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function applyNtSyntaxSplitToEditor() {
        const ed = getEditor();
        const { bookNum, chapter, startVerse, endVerse, previewClauses, applyLabels } = ntSplitState;
        if (!ed || !previewClauses.length) return;

        recordPhrasingUndoSnapshot(`NT Syntax Split (${BOOK_NAMES[bookNum]} ${chapter})`);

        // Switch Flow Mode ON so the user immediately sees indents, subordination lines & handles!
        if (document.body.classList.contains('hide-text-flow') && typeof window.toggleTextFlowVisibility === 'function') {
            window.toggleTextFlowVisibility(true);
        }

        const bName = BOOK_NAMES[bookNum] || '';
        const clausesByVerse = new Map();
        previewClauses.forEach((cl) => {
            if (!clausesByVerse.has(cl.verse)) clausesByVerse.set(cl.verse, []);
            clausesByVerse.get(cl.verse).push(cl);
        });

        const editorVerses = readChapterVersesFromEditor(bookNum, chapter).filter((v) => v.verse >= startVerse && v.verse <= endVerse);
        editorVerses.forEach((vObj) => {
            const targetClauses = clausesByVerse.get(vObj.verse);
            if (!targetClauses || !targetClauses.length || !vObj.blocks.length) return;

            const anchor = vObj.blocks[0];
            const parent = anchor.parentNode;
            const frag = document.createDocumentFragment();

            targetClauses.forEach((cl) => {
                const div = document.createElement('div');
                div.dataset.bookNum = String(bookNum);
                div.dataset.bookName = bName;
                div.dataset.chapterNum = String(chapter);
                div.dataset.verseNum = String(vObj.verse);
                div.dataset.edited = 'true';
                div.textContent = cl.text;

                if (cl.level > 0) {
                    div.style.marginLeft = `${(cl.level * 1.5).toFixed(1)}rem`;
                    div.classList.add('has-indent');
                }
                if (applyLabels && cl.rel && SEMANTIC_STYLES[cl.rel]) {
                    const s = SEMANTIC_STYLES[cl.rel];
                    div.dataset.relation = cl.rel;
                    div.dataset.relDot = s.dot;
                    div.dataset.relBg = s.bg;
                    div.dataset.relText = s.text;
                }
                frag.appendChild(div);
            });

            parent.insertBefore(frag, anchor);
            vObj.blocks.forEach((oldBlk) => oldBlk.remove());
        });

        if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
        if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        if (typeof window.decorateEditorWithOtInNtBadges === 'function') window.decorateEditorWithOtInNtBadges();
        if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();

        closeNtSyntaxSplitModal();
        showPowerToast(`Applied NT Syntax Split (${previewClauses.length} clauses) — edit freely or ⌘/Ctrl+Z to undo`, 2800);
    }

    function resetNtSyntaxSplitRangeInEditor() {
        const ed = getEditor();
        const { bookNum, chapter, startVerse, endVerse } = ntSplitState;
        if (!ed) return;

        recordPhrasingUndoSnapshot(`Reset Split (${BOOK_NAMES[bookNum]} ${chapter})`);
        const bName = BOOK_NAMES[bookNum] || '';
        const editorVerses = readChapterVersesFromEditor(bookNum, chapter).filter((v) => v.verse >= startVerse && v.verse <= endVerse);

        editorVerses.forEach((vObj) => {
            if (!vObj.blocks.length) return;
            const anchor = vObj.blocks[0];
            const div = document.createElement('div');
            div.dataset.bookNum = String(bookNum);
            div.dataset.bookName = bName;
            div.dataset.chapterNum = String(chapter);
            div.dataset.verseNum = String(vObj.verse);
            div.dataset.verseHead = 'true';
            div.dataset.edited = 'true';
            div.textContent = vObj.text;
            anchor.parentNode.insertBefore(div, anchor);
            vObj.blocks.forEach((b) => b.remove());
        });

        if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
        if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        if (typeof window.decorateEditorWithOtInNtBadges === 'function') window.decorateEditorWithOtInNtBadges();
        if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();

        recomputeAndRenderNtSplitPreview();
        showPowerToast('Reset selected verses to unsplit lines', 1800);
    }

    async function openNtSyntaxSplitModal(explicitBookNum = null, explicitChapter = null, explicitStartV = null, explicitEndV = null) {
        const ref = (explicitBookNum && explicitChapter)
            ? { bookNum: parseInt(explicitBookNum, 10), chapter: parseInt(explicitChapter, 10), verse: parseInt(explicitStartV || 1, 10) }
            : getActiveVisibleRef();

        if (ref.bookNum < 40) {
            showPowerToast('NT Syntax Split is for New Testament books (Matthew–Revelation). For OT, use Cantillation Split in Study Dock → Brief!', 3200);
            return;
        }

        const chapVerses = readChapterVersesFromEditor(ref.bookNum, ref.chapter);
        const maxV = chapVerses.length ? chapVerses[chapVerses.length - 1].verse : 30;

        ntSplitState.bookNum = ref.bookNum;
        ntSplitState.chapter = ref.chapter;
        ntSplitState.maxVerse = maxV;
        ntSplitState.startVerse = explicitStartV ? Math.max(1, Math.min(maxV, parseInt(explicitStartV, 10))) : 1;
        ntSplitState.endVerse = explicitEndV ? Math.max(ntSplitState.startVerse, Math.min(maxV, parseInt(explicitEndV, 10))) : maxV;

        const ov = ensureNtSyntaxSplitModalDom();
        ov.querySelector('#lfNtSplitStartV').max = String(maxV);
        ov.querySelector('#lfNtSplitEndV').max = String(maxV);
        ov.querySelector('#lfNtSplitStartV').value = String(ntSplitState.startVerse);
        ov.querySelector('#lfNtSplitEndV').value = String(ntSplitState.endVerse);
        ov.classList.add('open');

        const body = document.getElementById('lfNtSplitPreviewBody');
        if (body) {
            body.innerHTML = `<div style="padding:32px;text-align:center;font-size:13px;opacity:0.78;"><i class="fa-solid fa-spinner fa-spin" style="margin-right:7px;color:#059669;"></i>Loading MACULA Greek syntax trees for <strong>${escapeHtml(BOOK_NAMES[ref.bookNum])} ${ref.chapter}</strong>…</div>`;
        }

        const bookData = await ensureMaculaNtBookLoaded(ref.bookNum);
        ntSplitState.maculaChap = (bookData && bookData[ref.chapter]) ? bookData[ref.chapter] : null;
        ntSplitState.usingMacula = Boolean(ntSplitState.maculaChap);
        recomputeAndRenderNtSplitPreview();
    }

    function closeNtSyntaxSplitModal() {
        const ov = document.getElementById('lfNtSyntaxSplitOverlay');
        if (ov) ov.classList.remove('open');
    }

    window.openNtSyntaxSplitModal = openNtSyntaxSplitModal;
    window.closeNtSyntaxSplitModal = closeNtSyntaxSplitModal;

    function ensureNtSplitToolbarButton() {
        const leftSlot = document.getElementById('lfPowerBarLeft');
        if (!leftSlot) return null;
        let btn = document.getElementById('lfQuickNtSplitToolbarBtn');
        if (!btn) {
            btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'lfQuickNtSplitToolbarBtn';
            btn.className = 'glass-control inline-flex items-center space-x-1.5 cursor-pointer px-2.5 py-1 text-emerald-700 dark:text-emerald-300 font-bold text-xs';
            btn.title = 'Split & subordinate New Testament clauses using MACULA Greek syntax trees (Editable + Undoable)';
            btn.innerHTML = '<i class="fa-solid fa-diagram-next text-emerald-500"></i><span>NT Syntax Split</span>';
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openNtSyntaxSplitModal();
            });
            const wbBtn = document.getElementById('lfQuickVerseWbToolbarBtn');
            if (wbBtn && wbBtn.parentElement === leftSlot) {
                leftSlot.insertBefore(btn, wbBtn.nextSibling);
            } else {
                leftSlot.appendChild(btn);
            }
        } else if (btn.parentElement !== leftSlot) {
            const wbBtn = document.getElementById('lfQuickVerseWbToolbarBtn');
            if (wbBtn && wbBtn.parentElement === leftSlot) {
                leftSlot.insertBefore(btn, wbBtn.nextSibling);
            } else {
                leftSlot.appendChild(btn);
            }
        }
        btn.style.display = 'inline-flex';
        let engBtn = document.getElementById('lfQuickEnglishSplitToolbarBtn');
        if (!engBtn) {
            engBtn = document.createElement('button');
            engBtn.type = 'button';
            engBtn.id = 'lfQuickEnglishSplitToolbarBtn';
            engBtn.className = 'glass-control inline-flex items-center space-x-1.5 cursor-pointer px-2.5 py-1 text-teal-700 dark:text-teal-300 font-bold text-xs';
            engBtn.title = 'Split English clauses across any OT or NT verse range using the 7 English grammatical rules (Editable + Undoable)';
            engBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles text-teal-500"></i><span>English Split</span>';
            engBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openEnglishSplitModal();
            });
            btn.insertAdjacentElement('afterend', engBtn);
        } else if (engBtn.previousElementSibling !== btn) {
            btn.insertAdjacentElement('afterend', engBtn);
        }
        engBtn.style.display = 'inline-flex';
        if (leftSlot && !leftSlot.__lfNtSplitGuard && typeof MutationObserver !== 'undefined') {
            leftSlot.__lfNtSplitGuard = true;
            const guardMo = new MutationObserver(() => {
                if (!document.getElementById('lfQuickNtSplitToolbarBtn') || !document.getElementById('lfQuickEnglishSplitToolbarBtn')) {
                    ensureNtSplitToolbarButton();
                }
            });
            guardMo.observe(leftSlot, { childList: true });
        }
        return btn;
    }

    /* =========================================================================
       FEATURE 6B: ENGLISH GRAMMATICAL SPLIT STUDIO (7 RULES + VERSE RANGE)
       Works across ALL 66 books (OT & NT) with live preview, verse-range picker,
       semantic labels toggle, Undo/Redo, and Reset Range to Unsplit!
       ========================================================================= */
    const ENGLISH_KIND_LABELS = {
        main: 'Main Clause',
        sentence: 'New Sentence',
        major: 'Major Clause',
        prep: 'Prep Phrase',
        prepResume: 'Clause Resume',
        appositive: 'Appositive',
        participle: 'Participle',
        infinitive: 'Infinitive',
        relative: 'Relative Clause',
        list: 'List Item',
        coord: 'Coordinate',
        subord: 'Subordinate',
        resume: 'Main Resume'
    };

    const engSplitState = {
        bookNum: 1,
        chapter: 1,
        startVerse: 1,
        endVerse: 10,
        maxVerse: 25,
        applyLabels: true,
        previewClauses: []
    };

    function ensureEnglishSplitModalDom() {
        let ov = document.getElementById('lfEnglishSplitOverlay');
        if (ov) return ov;
        ensurePowerStyles();

        ov = document.createElement('div');
        ov.id = 'lfEnglishSplitOverlay';
        ov.className = 'lf-ps-overlay';
        ov.innerHTML = `
            <div class="lf-ps-dialog" role="dialog" aria-modal="true" aria-label="English Grammatical Clause Split (7 Rules)">
                <div class="lf-ps-header">
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#0d9488,#0284c7);color:#fff;display:flex;align-items:center;justify-content:center;">
                            <i class="fa-solid fa-wand-magic-sparkles"></i>
                        </div>
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <strong style="font-size:15px;">English Split &amp; Subordination</strong>
                                <span id="lfEngSplitRefBadge" style="padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:800;background:#ccfbf1;color:#115e59;">2 Peter 1:1–21</span>
                                <span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:#e0f2fe;color:#075985;">7 English Grammar Rules (OT &amp; NT)</span>
                            </div>
                            <div style="font-size:11px;opacity:0.74;">Splits prepositions (excl. &ldquo;of&rdquo;), appositives, participles, non-complementary infinitives, relative clauses, lists &amp; conjunctions &bull; Editable + ⌘/Ctrl+Z undo</div>
                        </div>
                    </div>
                    <button type="button" id="lfEngSplitCloseBtn" style="border:none;background:transparent;font-size:19px;font-weight:800;cursor:pointer;color:inherit;padding:2px 8px;" title="Close (Esc)">✕</button>
                </div>

                <!-- Controls Bar -->
                <div style="padding:10px 18px;border-bottom:1px solid rgba(148,163,184,0.22);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0;" class="bg-slate-50/90 dark:bg-zinc-900/90">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                        <button type="button" id="lfEngSplitLabelsToggle" class="lf-ps-pill active" title="Auto-apply semantic relationship pills (Purpose, Result, Means/Manner, Apposition, Series, Coordinate, Contrary)">Semantic Labels: On</button>
                        <span style="font-size:11px;opacity:0.72;" class="hidden sm:inline">Preview updates live as you adjust the verse range</span>
                    </div>
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11.5px;">
                        <span style="font-weight:700;opacity:0.75;">Verses:</span>
                        <input type="number" id="lfEngSplitStartV" min="1" value="1" style="width:52px;padding:3px 6px;border-radius:8px;border:1px solid rgba(148,163,184,0.45);background:transparent;font-weight:800;text-align:center;" class="select-text">
                        <span>–</span>
                        <input type="number" id="lfEngSplitEndV" min="1" value="21" style="width:52px;padding:3px 6px;border-radius:8px;border:1px solid rgba(148,163,184,0.45);background:transparent;font-weight:800;text-align:center;" class="select-text">
                        <button type="button" id="lfEngSplitFullChapBtn" class="lf-ps-pill" style="padding:3px 8px;font-size:10.5px;">Full Ch</button>
                    </div>
                </div>

                <!-- Live Visual Preview Body -->
                <div id="lfEngSplitPreviewBody" class="lf-ps-body"></div>

                <!-- Action Footer -->
                <div class="lf-ps-footer">
                    <div style="font-size:10.5px;">
                        <strong>7 Rules:</strong> Prepositions (not <em>of</em>) &bull; Appositives &bull; Participles + Modifiers &bull; Non-Complementary Infinitives &bull; Non-Substantival Relatives &bull; Lists &bull; Coordinate Conjunctions
                    </div>
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
                        <button type="button" id="lfEngSplitResetBtn" class="lf-ps-pill" style="color:#b91c1c;border-color:rgba(220,38,38,0.35);" title="Rejoin the selected verses into single unsplit lines (Undoable)">
                            <i class="fa-solid fa-rotate-left"></i>Reset Range to Unsplit
                        </button>
                        <button type="button" id="lfEngSplitApplyBtn" style="padding:7px 16px;border-radius:999px;border:none;background:linear-gradient(135deg,#0d9488,#0284c7);color:#fff;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(13,148,136,0.32);display:inline-flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-wand-magic-sparkles"></i><span>Apply to Flow Editor</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        ov.addEventListener('click', (e) => { if (e.target === ov) closeEnglishSplitModal(); });
        ov.querySelector('#lfEngSplitCloseBtn').addEventListener('click', closeEnglishSplitModal);

        ov.querySelector('#lfEngSplitLabelsToggle').addEventListener('click', (e) => {
            engSplitState.applyLabels = !engSplitState.applyLabels;
            e.currentTarget.classList.toggle('active', engSplitState.applyLabels);
            e.currentTarget.textContent = engSplitState.applyLabels ? 'Semantic Labels: On' : 'Semantic Labels: Off';
            recomputeAndRenderEnglishSplitPreview();
        });

        const onRangeChange = () => {
            const s = Math.max(1, Math.min(engSplitState.maxVerse, parseInt(ov.querySelector('#lfEngSplitStartV').value, 10) || 1));
            const e = Math.max(s, Math.min(engSplitState.maxVerse, parseInt(ov.querySelector('#lfEngSplitEndV').value, 10) || engSplitState.maxVerse));
            engSplitState.startVerse = s;
            engSplitState.endVerse = e;
            recomputeAndRenderEnglishSplitPreview();
        };
        ov.querySelector('#lfEngSplitStartV').addEventListener('input', onRangeChange);
        ov.querySelector('#lfEngSplitEndV').addEventListener('input', onRangeChange);
        ov.querySelector('#lfEngSplitStartV').addEventListener('change', onRangeChange);
        ov.querySelector('#lfEngSplitEndV').addEventListener('change', onRangeChange);

        ov.querySelector('#lfEngSplitFullChapBtn').addEventListener('click', () => {
            engSplitState.startVerse = 1;
            engSplitState.endVerse = engSplitState.maxVerse;
            ov.querySelector('#lfEngSplitStartV').value = '1';
            ov.querySelector('#lfEngSplitEndV').value = String(engSplitState.maxVerse);
            recomputeAndRenderEnglishSplitPreview();
        });

        ov.querySelector('#lfEngSplitApplyBtn').addEventListener('click', applyEnglishSplitToEditor);
        ov.querySelector('#lfEngSplitResetBtn').addEventListener('click', resetEnglishSplitRangeInEditor);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.classList.contains('open')) closeEnglishSplitModal();
        });

        return ov;
    }

    function recomputeAndRenderEnglishSplitPreview() {
        const { bookNum, chapter, startVerse, endVerse, applyLabels } = engSplitState;
        const bName = BOOK_NAMES[bookNum] || 'Book';
        const refBadge = document.getElementById('lfEngSplitRefBadge');
        if (refBadge) {
            refBadge.textContent = (startVerse === 1 && endVerse === engSplitState.maxVerse)
                ? `${bName} ${chapter} (Full Ch)`
                : `${bName} ${chapter}:${startVerse}–${endVerse}`;
        }

        const verses = readChapterVersesFromEditor(bookNum, chapter).filter((v) => v.verse >= startVerse && v.verse <= endVerse);
        const splitter = (typeof window.splitEnglishVerseByGrammarRules === 'function')
            ? window.splitEnglishVerseByGrammarRules
            : (txt) => [{ text: txt, level: 0, kind: 'main', relation: '' }];

        const allClauses = [];
        let englishVerseCount = 0;

        verses.forEach((vObj) => {
            if (!vObj.text) return;
            if (!/[A-Za-z]{2,}/.test(vObj.text)) {
                allClauses.push({ verse: vObj.verse, text: vObj.text, level: 0, rel: '', note: 'Original Script' });
                return;
            }
            englishVerseCount++;
            const parts = splitter(vObj.text);
            parts.forEach((p, idx) => {
                let rel = p.relation || '';
                if (!rel && idx > 0 && typeof window.detectClauseHingeSuggestion === 'function') {
                    const hinge = window.detectClauseHingeSuggestion(p.text);
                    if (hinge) rel = hinge.relation;
                }
                allClauses.push({
                    verse: vObj.verse,
                    text: p.text,
                    level: Math.max(0, Math.min(4, p.level || 0)),
                    rel,
                    note: ENGLISH_KIND_LABELS[p.kind] || (p.level > 0 ? 'Subordinate' : 'Main Clause')
                });
            });
        });

        engSplitState.previewClauses = allClauses;

        const body = document.getElementById('lfEngSplitPreviewBody');
        if (!body) return;
        if (!allClauses.length) {
            body.innerHTML = '<div style="padding:24px;text-align:center;opacity:0.7;">No verses found in this range.</div>';
            return;
        }
        if (englishVerseCount === 0) {
            body.innerHTML = '<div style="padding:24px;text-align:center;opacity:0.8;">Switch to an English Bible translation (e.g. LEB, BSB, ULT, WEB, KJV) to use English Split — or use <strong>NT Syntax Split</strong> for Greek!</div>';
            return;
        }

        let lastShownV = -1;
        body.innerHTML = `
            <div class="lf-ps-card" style="padding:14px 16px;display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:8px;margin-bottom:4px;border-bottom:1px solid rgba(148,163,184,0.22);font-size:11px;opacity:0.78;">
                    <span><strong>${allClauses.length} clauses</strong> across ${verses.length} verse${verses.length === 1 ? '' : 's'} &bull; Ready to edit in Flow mode after applying</span>
                    <span>Indents = grammatical subordination depth</span>
                </div>
                ${allClauses.map((cl) => {
                    const showV = cl.verse !== lastShownV;
                    lastShownV = cl.verse;
                    const indentPx = cl.level * 22;
                    const sem = (applyLabels && cl.rel && SEMANTIC_STYLES[cl.rel]) ? SEMANTIC_STYLES[cl.rel] : null;
                    return `
                        <div style="margin-left:${indentPx}px;${cl.level > 0 ? 'border-left:2.5px solid #0d9488;padding-left:11px;' : ''}padding-top:3px;padding-bottom:3px;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px;">
                            <div style="font-family:Georgia,serif;font-size:15.5px;line-height:1.55;flex:1 1 240px;">
                                ${showV ? `<span style="font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:800;color:#d97706;margin-right:6px;">v${cl.verse}</span>` : ''}
                                <span>${escapeHtml(cl.text)}</span>
                            </div>
                            <div style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
                                ${sem ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:700;background:${sem.bg};color:${sem.text};border:1px solid ${sem.dot};"><span style="width:6px;height:6px;border-radius:999px;background:${sem.dot};"></span>${escapeHtml(cl.rel)}</span>` : ''}
                                <span style="padding:1px 6px;border-radius:6px;font-size:9.5px;font-weight:700;background:rgba(148,163,184,0.16);opacity:0.82;">${escapeHtml(cl.note)}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function applyEnglishSplitToEditor() {
        const ed = getEditor();
        const { bookNum, chapter, startVerse, endVerse, previewClauses, applyLabels } = engSplitState;
        if (!ed || !previewClauses.length) {
            showPowerToast('No verses to split in this range.', 2200);
            return;
        }

        recordPhrasingUndoSnapshot(`English Split (${BOOK_NAMES[bookNum]} ${chapter}:${startVerse}-${endVerse})`);

        // Turn Flow Mode ON so indents, subordination lines, and handles are immediately visible!
        if (document.body.classList.contains('hide-text-flow') && typeof window.toggleTextFlowVisibility === 'function') {
            window.toggleTextFlowVisibility(true);
        }

        const bName = BOOK_NAMES[bookNum] || '';
        const clausesByVerse = new Map();
        previewClauses.forEach((cl) => {
            if (!clausesByVerse.has(cl.verse)) clausesByVerse.set(cl.verse, []);
            clausesByVerse.get(cl.verse).push(cl);
        });

        const editorVerses = readChapterVersesFromEditor(bookNum, chapter).filter((v) => v.verse >= startVerse && v.verse <= endVerse);
        let appliedVerses = 0;
        let appliedClauses = 0;

        editorVerses.forEach((vObj) => {
            const targetClauses = clausesByVerse.get(vObj.verse);
            if (!targetClauses || !targetClauses.length || !vObj.blocks.length) return;

            // Preserve any existing exegetical notes across prior blocks of this verse
            const preservedNotes = [];
            vObj.blocks.forEach((b) => {
                if (b.dataset && b.dataset.exegeticalNotes && b.dataset.exegeticalNotes.trim()) {
                    preservedNotes.push(b.dataset.exegeticalNotes.trim());
                }
            });

            const anchor = vObj.blocks[0];
            const parent = anchor.parentNode;
            const frag = document.createDocumentFragment();

            targetClauses.forEach((cl, idx) => {
                const div = document.createElement('div');
                div.dataset.bookNum = String(bookNum);
                div.dataset.bookName = bName;
                div.dataset.chapterNum = String(chapter);
                div.dataset.verseNum = String(vObj.verse);
                div.dataset.edited = 'true';
                div.textContent = cl.text;

                if (idx === 0 && preservedNotes.length > 0) {
                    div.dataset.exegeticalNotes = preservedNotes.join('<hr style="margin:6px 0;opacity:0.25;">');
                }

                if (cl.level > 0) {
                    div.style.marginLeft = `${(cl.level * 1.5).toFixed(1)}rem`;
                    div.classList.add('has-indent');
                }
                if (applyLabels && cl.rel && SEMANTIC_STYLES[cl.rel]) {
                    const s = SEMANTIC_STYLES[cl.rel];
                    div.dataset.relation = cl.rel;
                    div.dataset.relDot = s.dot;
                    div.dataset.relBg = s.bg;
                    div.dataset.relText = s.text;
                }
                frag.appendChild(div);
            });

            parent.insertBefore(frag, anchor);
            vObj.blocks.forEach((oldBlk) => oldBlk.remove());
            appliedVerses++;
            appliedClauses += targetClauses.length;
        });

        if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
        if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        if (typeof window.decorateEditorWithOtInNtBadges === 'function') window.decorateEditorWithOtInNtBadges();
        if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();

        closeEnglishSplitModal();
        showPowerToast(`Applied English Split: ${appliedVerses}v → ${appliedClauses} clauses (⌘/Ctrl+Z to undo)`, 2800);
    }

    function resetEnglishSplitRangeInEditor() {
        const ed = getEditor();
        const { bookNum, chapter, startVerse, endVerse } = engSplitState;
        if (!ed) return;

        recordPhrasingUndoSnapshot(`Reset Split (${BOOK_NAMES[bookNum]} ${chapter}:${startVerse}-${endVerse})`);
        const bName = BOOK_NAMES[bookNum] || '';
        const editorVerses = readChapterVersesFromEditor(bookNum, chapter).filter((v) => v.verse >= startVerse && v.verse <= endVerse);

        editorVerses.forEach((vObj) => {
            if (!vObj.blocks.length) return;
            const preservedNotes = [];
            vObj.blocks.forEach((b) => {
                if (b.dataset && b.dataset.exegeticalNotes && b.dataset.exegeticalNotes.trim()) {
                    preservedNotes.push(b.dataset.exegeticalNotes.trim());
                }
            });
            const anchor = vObj.blocks[0];
            const div = document.createElement('div');
            div.dataset.bookNum = String(bookNum);
            div.dataset.bookName = bName;
            div.dataset.chapterNum = String(chapter);
            div.dataset.verseNum = String(vObj.verse);
            div.dataset.verseHead = 'true';
            div.dataset.edited = 'true';
            div.textContent = vObj.text;
            if (preservedNotes.length > 0) {
                div.dataset.exegeticalNotes = preservedNotes.join('<hr style="margin:6px 0;opacity:0.25;">');
            }
            anchor.parentNode.insertBefore(div, anchor);
            vObj.blocks.forEach((b) => b.remove());
        });

        if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
        if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        if (typeof window.decorateEditorWithOtInNtBadges === 'function') window.decorateEditorWithOtInNtBadges();
        if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();

        recomputeAndRenderEnglishSplitPreview();
        showPowerToast('Reset selected verses to unsplit lines', 1800);
    }

    function openEnglishSplitModal(explicitBookNum = null, explicitChapter = null, explicitStartV = null, explicitEndV = null) {
        const ref = (explicitBookNum && explicitChapter)
            ? { bookNum: parseInt(explicitBookNum, 10), chapter: parseInt(explicitChapter, 10), verse: parseInt(explicitStartV || 1, 10) }
            : getActiveVisibleRef();

        if (getCorpusTypeSafe() === 'srgnt') {
            showPowerToast('Switch to an English Bible (LEB, BSB, ULT, WEB, KJV) for English Split — or use NT Syntax Split for Greek!', 3200);
            return;
        }

        const chapVerses = readChapterVersesFromEditor(ref.bookNum, ref.chapter);
        const maxV = chapVerses.length ? chapVerses[chapVerses.length - 1].verse : 30;

        // If the top jump box already has a verse range for this exact book/chapter (e.g. "2 Peter 1:1-5"), pre-fill it!
        let defaultStart = 1;
        let defaultEnd = maxV;
        if (!explicitStartV && !explicitEndV) {
            const topRefInput = document.getElementById('passageRefInput');
            const topVal = topRefInput ? topRefInput.value.trim() : '';
            if (topVal && /:/.test(topVal) && typeof window.parseScriptureReference === 'function') {
                const parsed = window.parseScriptureReference(topVal);
                if (parsed && parsed.bookNum === ref.bookNum && parsed.chapter === ref.chapter) {
                    defaultStart = Math.max(1, Math.min(maxV, parsed.startVerse || 1));
                    defaultEnd = Math.max(defaultStart, Math.min(maxV, parsed.endVerse < 200 ? parsed.endVerse : maxV));
                }
            }
        }

        engSplitState.bookNum = ref.bookNum;
        engSplitState.chapter = ref.chapter;
        engSplitState.maxVerse = maxV;
        engSplitState.startVerse = explicitStartV ? Math.max(1, Math.min(maxV, parseInt(explicitStartV, 10))) : defaultStart;
        engSplitState.endVerse = explicitEndV ? Math.max(engSplitState.startVerse, Math.min(maxV, parseInt(explicitEndV, 10))) : defaultEnd;

        const ov = ensureEnglishSplitModalDom();
        ov.querySelector('#lfEngSplitStartV').max = String(maxV);
        ov.querySelector('#lfEngSplitEndV').max = String(maxV);
        ov.querySelector('#lfEngSplitStartV').value = String(engSplitState.startVerse);
        ov.querySelector('#lfEngSplitEndV').value = String(engSplitState.endVerse);
        ov.classList.add('open');

        recomputeAndRenderEnglishSplitPreview();
    }

    function closeEnglishSplitModal() {
        const ov = document.getElementById('lfEnglishSplitOverlay');
        if (ov) ov.classList.remove('open');
    }

    window.openEnglishSplitModal = openEnglishSplitModal;
    window.closeEnglishSplitModal = closeEnglishSplitModal;

    // Wire Study Dock `Brief` tab (injects `NT Syntax Split` & `English Split` right beside `Cantillation Split`!) & wire `Tools -> Auto-Split Clauses` to open English Split Studio
    function installNtSyntaxSplitEntryPoints() {
        // 1. Upgrade Tools -> Auto-Split Clauses so clicking it opens the English Split Studio (with verse range & live preview)
        if (typeof window.autoSplitPassageClauses === 'function' && !window.autoSplitPassageClauses.__lfEngModalEnhanced) {
            const enhanced = function () {
                const ref = getActiveVisibleRef();
                openEnglishSplitModal(ref.bookNum, ref.chapter);
            };
            enhanced.__lfEngModalEnhanced = true;
            window.autoSplitPassageClauses = enhanced;
        }

        // 2. Inject `NT Syntax Split` pill right beside `Cantillation Split` inside the Study Dock Brief tab!
        const tryInjectDockPill = () => {
            const dock = document.getElementById('lfStudyDock') || document.querySelector('[id*="StudyDock"], [class*="study-dock"]');
            const root = dock || document.body;
            const cantBtn = Array.from(root.querySelectorAll('button')).find((b) => /^\s*Cantillation\s+Split\s*$/i.test(b.textContent || ''));
            if (!cantBtn || !cantBtn.parentElement) return;
            if (cantBtn.parentElement.querySelector('#lfDockNtSyntaxSplitBtn')) return;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'lfDockNtSyntaxSplitBtn';
            btn.className = cantBtn.className;
            btn.style.cssText = cantBtn.style.cssText;
            btn.textContent = 'NT Syntax Split';
            btn.title = 'Split & subordinate New Testament clauses using MACULA Greek syntax trees';
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                // Try to respect the passage range typed in Study Dock Brief input (e.g. "Ephesians 1:3-14")
                const dockInput = (dock || cantBtn.closest('section, aside, div')).querySelector('input[type="text"]');
                const val = dockInput ? dockInput.value.trim() : '';
                const parsed = (val && typeof window.parseScriptureReference === 'function') ? window.parseScriptureReference(val) : null;
                if (parsed && parsed.bookNum >= 40) {
                    openNtSyntaxSplitModal(parsed.bookNum, parsed.chapter, parsed.startVerse, parsed.endVerse < 200 ? parsed.endVerse : null);
                } else {
                    openNtSyntaxSplitModal();
                }
            });
            cantBtn.parentElement.insertBefore(btn, cantBtn.nextSibling);
            if (!cantBtn.parentElement.querySelector('#lfDockEnglishSplitBtn')) {
                const eBtn = document.createElement('button');
                eBtn.type = 'button';
                eBtn.id = 'lfDockEnglishSplitBtn';
                eBtn.className = cantBtn.className;
                eBtn.style.cssText = cantBtn.style.cssText;
                eBtn.textContent = 'English Split';
                eBtn.title = 'Split English clauses across any OT/NT verse range using the 7 English grammatical rules';
                eBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const dockInput = (dock || cantBtn.closest('section, aside, div')).querySelector('input[type="text"]');
                    const val = dockInput ? dockInput.value.trim() : '';
                    const parsed = (val && typeof window.parseScriptureReference === 'function') ? window.parseScriptureReference(val) : null;
                    if (parsed) {
                        openEnglishSplitModal(parsed.bookNum, parsed.chapter, parsed.startVerse, parsed.endVerse < 200 ? parsed.endVerse : null);
                    } else {
                        openEnglishSplitModal();
                    }
                });
                btn.parentElement.insertBefore(eBtn, btn.nextSibling);
            }
        };

        tryInjectDockPill();
        setTimeout(tryInjectDockPill, 1200);
        if (typeof MutationObserver !== 'undefined') {
            const mo = new MutationObserver(() => tryInjectDockPill());
            mo.observe(document.body, { childList: true, subtree: true });
            // Disconnect after 60s? No, Study Dock tab switches re-render buttons dynamically, so keep lightweight check throttled!
            mo.disconnect();
            let moTimer = 0;
            const throttledMo = new MutationObserver(() => {
                if (moTimer) return;
                moTimer = setTimeout(() => { moTimer = 0; tryInjectDockPill(); }, 250);
            });
            throttledMo.observe(document.body, { childList: true, subtree: true });
        }
    }


    /* =========================================================================
       FEATURE 7: 1-CLICK OFFLINE STUDY PACK & SERVICE WORKER MANAGER
       ========================================================================= */
    window.ensureTskBookLoaded = ensureTskBookLoaded;
    window.ensureMaculaNtBookLoaded = ensureMaculaNtBookLoaded;

    const offlinePackState = {
        running: false,
        cancelRequested: false,
        statusText: '',
        pct: 0
    };

    async function countKeysInIdbStore(dbName, storeName, prefix = '') {
        try {
            return await new Promise((resolve) => {
                const req = indexedDB.open(dbName);
                req.onsuccess = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(storeName)) {
                        db.close();
                        resolve(0);
                        return;
                    }
                    const tx = db.transaction(storeName, 'readonly');
                    const store = tx.objectStore(storeName);
                    const keysReq = store.getAllKeys();
                    keysReq.onsuccess = () => {
                        const keys = Array.isArray(keysReq.result) ? keysReq.result : [];
                        const count = prefix
                            ? keys.filter((k) => String(k).startsWith(prefix)).length
                            : keys.length;
                        db.close();
                        resolve(count);
                    };
                    keysReq.onerror = () => { db.close(); resolve(0); };
                };
                req.onerror = () => resolve(0);
            });
        } catch (e) {
            return 0;
        }
    }

    async function refreshOfflinePackStatuses() {
        const netBadge = document.getElementById('lfOfflineNetStatusBadge');
        if (netBadge) {
            const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
            netBadge.innerHTML = isOnline
                ? '<i class="fa-solid fa-wifi mr-1"></i>Online · Ready to Sync'
                : '<i class="fa-solid fa-plane mr-1"></i>Offline Mode Active';
            netBadge.className = isOnline
                ? 'px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                : 'px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700';
        }

        // 1. Service Worker App Shell status
        const swEl = document.getElementById('lfOffStat_shell');
        if (swEl) {
            let swReady = false;
            try {
                if ('caches' in window) {
                    const names = await caches.keys();
                    const shellName = names.find((n) => n.startsWith('lexflow-shell-')) || 'lexflow-shell-v2';
                    const c = await caches.open(shellName);
                    const keys = await c.keys();
                    swReady = keys.length >= 4;
                }
            } catch (e) {}
            swEl.textContent = swReady ? 'Cached (Ready)' : 'Not Cached';
            swEl.style.color = swReady ? '#059669' : '#d97706';
        }

        // 2. English 66-Book Bible
        const engEl = document.getElementById('lfOffStat_english');
        if (engEl) {
            const cnt = await countKeysInIdbStore('LexFlowCleanCacheV3', 'files', 'eng_full_66_');
            engEl.textContent = cnt > 0 ? `${cnt} Version${cnt === 1 ? '' : 's'} Ready` : 'Not Cached';
            engEl.style.color = cnt > 0 ? '#059669' : '#64748b';
        }

        // 3. Greek NT (27) & Hebrew OT (39)
        const origEl = document.getElementById('lfOffStat_orig');
        if (origEl) {
            const grkCnt = await countKeysInIdbStore('LexFlowCleanCacheV3', 'files', 'morphgnt_book_v1_');
            const hebCnt = await countKeysInIdbStore('LexFlowCleanCacheV3', 'files', 'morphhb_book_v2_');
            const tot = grkCnt + hebCnt;
            origEl.textContent = tot > 0 ? `${tot}/66 Books` : 'Not Cached';
            origEl.style.color = tot >= 66 ? '#059669' : (tot > 0 ? '#d97706' : '#64748b');
        }

        // 4. TSK Cross-References (66)
        const tskEl = document.getElementById('lfOffStat_tsk');
        if (tskEl) {
            const cnt = await countKeysInIdbStore('LexFlowTskCacheV1', 'books', 'book_');
            tskEl.textContent = cnt > 0 ? `${cnt}/66 Books` : 'Not Cached';
            tskEl.style.color = cnt >= 66 ? '#059669' : (cnt > 0 ? '#d97706' : '#64748b');
        }

        // 5. MACULA NT Syntax Trees (27)
        const macEl = document.getElementById('lfOffStat_macula');
        if (macEl) {
            const cnt = await countKeysInIdbStore('LexFlowMaculaNtSyntaxV1', 'books', 'nt_book_');
            macEl.textContent = cnt > 0 ? `${cnt}/27 NT Books` : 'Not Cached';
            macEl.style.color = cnt >= 27 ? '#059669' : (cnt > 0 ? '#d97706' : '#64748b');
        }

        // 6. Luther Full Public-Domain Volumes (6)
        const luthEl = document.getElementById('lfOffStat_luther');
        if (luthEl) {
            const cnt = await countKeysInIdbStore('LexFlowLutherVolumesV1', 'volumes', 'vol_parsed_');
            luthEl.textContent = cnt > 0 ? `${cnt}/6 Volumes` : 'Not Cached';
            luthEl.style.color = cnt >= 6 ? '#059669' : (cnt > 0 ? '#d97706' : '#64748b');
        }
    }

    function updateOfflineProgressUI(pct, label) {
        offlinePackState.pct = Math.max(0, Math.min(100, Math.round(pct)));
        offlinePackState.statusText = label || '';
        const wrap = document.getElementById('lfOfflineProgressWrap');
        const bar = document.getElementById('lfOfflineProgressBar');
        const txt = document.getElementById('lfOfflineProgressText');
        const dlBtn = document.getElementById('lfDownloadAllOfflineBtn');
        const stopBtn = document.getElementById('lfStopOfflineDlBtn');

        if (wrap) wrap.classList.toggle('hidden', !offlinePackState.running && !label);
        if (bar) bar.style.width = `${offlinePackState.pct}%`;
        if (txt) txt.textContent = label || '';
        if (dlBtn) {
            dlBtn.disabled = offlinePackState.running;
            dlBtn.style.opacity = offlinePackState.running ? '0.55' : '1';
        }
        if (stopBtn) stopBtn.classList.toggle('hidden', !offlinePackState.running);
    }

    async function cacheAppShellViaSw() {
        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.register('./sw.js');
                const sw = reg.active || reg.waiting || reg.installing;
                if (sw) sw.postMessage({ type: 'CACHE_ALL_SHELL' });
            }
        } catch (e) {}
    }

    async function downloadSingleOfflineCategory(catId, basePct = 0, spanPct = 100) {
        if (catId === 'shell') {
            updateOfflineProgressUI(basePct + spanPct * 0.3, 'Caching App Shell, UI, Icons & Strong’s Dictionaries…');
            await cacheAppShellViaSw();
            await new Promise((r) => setTimeout(r, 900));
            updateOfflineProgressUI(basePct + spanPct, 'App Shell & Lexicons cached!');
            return;
        }

        if (catId === 'english') {
            const activeSlug = (typeof currentOtVersionSlug !== 'undefined' && currentOtVersionSlug && currentOtVersionSlug !== 'SRGNT' && currentOtVersionSlug !== 'EMTV')
                ? currentOtVersionSlug
                : 'BSB';
            const slugs = Array.from(new Set(['BSB', activeSlug]));
            for (let i = 0; i < slugs.length; i++) {
                if (offlinePackState.cancelRequested) return;
                updateOfflineProgressUI(basePct + (spanPct * i) / slugs.length, `Downloading full 66-book ${slugs[i]} Bible…`);
                if (typeof window.getEnglishFull66BibleVerses === 'function') {
                    await window.getEnglishFull66BibleVerses(slugs[i]);
                }
            }
            updateOfflineProgressUI(basePct + spanPct, 'English 66-book Bible cached!');
            return;
        }

        if (catId === 'orig') {
            // 27 Greek NT books + 39 Hebrew OT books in parallel batches of 6
            const allNums = [];
            for (let b = 40; b <= 66; b++) allNums.push(b);
            for (let b = 1; b <= 39; b++) allNums.push(b);
            const batchSize = 6;
            for (let i = 0; i < allNums.length; i += batchSize) {
                if (offlinePackState.cancelRequested) return;
                const batch = allNums.slice(i, i + batchSize);
                const frac = i / allNums.length;
                updateOfflineProgressUI(
                    basePct + spanPct * frac,
                    `Caching Original Greek & Hebrew (${i}/${allNums.length} books · ${BOOK_NAMES[batch[0]]})…`
                );
                await Promise.all(
                    batch.map((bNum) => {
                        if (bNum >= 40 && typeof window.fetchGreekNtBookVerses === 'function') {
                            return window.fetchGreekNtBookVerses(bNum);
                        }
                        if (bNum <= 39 && typeof window.fetchHebrewBookVerses === 'function') {
                            return window.fetchHebrewBookVerses(bNum);
                        }
                        return Promise.resolve();
                    })
                );
            }
            updateOfflineProgressUI(basePct + spanPct, 'All 66 Original Greek & Hebrew books cached!');
            return;
        }

        if (catId === 'tsk') {
            updateOfflineProgressUI(basePct + spanPct * 0.25, 'Downloading Treasury of Scripture Knowledge (340,000+ cross-refs)…');
            await ensureTskBookLoaded(1);
            updateOfflineProgressUI(basePct + spanPct, 'All 66 books of TSK Cross-References cached!');
            return;
        }

        if (catId === 'macula') {
            const batchSize = 5;
            for (let b = 40; b <= 66; b += batchSize) {
                if (offlinePackState.cancelRequested) return;
                const batch = [];
                for (let k = b; k < Math.min(67, b + batchSize); k++) batch.push(k);
                const frac = (b - 40) / 27;
                updateOfflineProgressUI(
                    basePct + spanPct * frac,
                    `Caching MACULA Greek NT Syntax Trees (${BOOK_NAMES[batch[0]]})…`
                );
                await Promise.all(batch.map((bn) => ensureMaculaNtBookLoaded(bn)));
            }
            updateOfflineProgressUI(basePct + spanPct, 'All 27 MACULA NT Syntax Trees cached!');
            return;
        }

        if (catId === 'luther') {
            const vols = Array.isArray(window.LUTHER_VOLUMES) ? window.LUTHER_VOLUMES : [];
            if (typeof window.loadFullLutherVolume === 'function' && vols.length > 0) {
                for (let i = 0; i < vols.length; i++) {
                    if (offlinePackState.cancelRequested) return;
                    const v = vols[i];
                    updateOfflineProgressUI(
                        basePct + (spanPct * i) / vols.length,
                        `Caching Luther Volume ${i + 1}/${vols.length}: ${v.shortTitle}…`
                    );
                    await window.loadFullLutherVolume(v.id);
                }
            }
            updateOfflineProgressUI(basePct + spanPct, 'All 6 Luther public-domain volumes cached!');
        }
    }

    async function runFullOfflineStudyPackDownload(singleCategory = null) {
        if (offlinePackState.running) return;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            showPowerToast('You are currently offline — connect to Wi-Fi once to download new packs.', 3200);
            return;
        }

        offlinePackState.running = true;
        offlinePackState.cancelRequested = false;
        updateOfflineProgressUI(2, 'Starting Offline Study Pack download…');

        const plan = singleCategory
            ? [{ id: singleCategory, weight: 100 }]
            : [
                { id: 'shell', weight: 10 },
                { id: 'english', weight: 15 },
                { id: 'orig', weight: 30 },
                { id: 'tsk', weight: 15 },
                { id: 'macula', weight: 15 },
                { id: 'luther', weight: 15 }
            ];

        let cursorPct = 0;
        try {
            for (let i = 0; i < plan.length; i++) {
                if (offlinePackState.cancelRequested) break;
                const step = plan[i];
                await downloadSingleOfflineCategory(step.id, cursorPct, step.weight);
                cursorPct += step.weight;
                await refreshOfflinePackStatuses();
            }
        } finally {
            const wasCancelled = offlinePackState.cancelRequested;
            offlinePackState.running = false;
            offlinePackState.cancelRequested = false;
            await refreshOfflinePackStatuses();
            if (wasCancelled) {
                updateOfflineProgressUI(cursorPct, 'Download paused — already cached items remain saved offline.');
            } else {
                updateOfflineProgressUI(100, 'Complete! LexFlow is now ready for 100% offline study.');
                showPowerToast('Offline Study Pack ready! You can now use LexFlow with zero internet.', 3400);
            }
        }
    }

    function injectOfflineManagerIntoSettingsModal() {
        const settingsModal = document.getElementById('settingsModal');
        if (!settingsModal || document.getElementById('lfOfflinePackSettingsCard')) return;

        const scrollBody = settingsModal.querySelector('.overflow-y-auto');
        if (!scrollBody) return;

        const card = document.createElement('div');
        card.id = 'lfOfflinePackSettingsCard';
        card.className = 'glass-subpanel p-4 space-y-3 border-l-4 border-emerald-500';
        card.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h4 class="font-bold text-sm text-gray-900 dark:text-white flex items-center space-x-2">
                        <i class="fa-solid fa-cloud-arrow-down text-emerald-600"></i>
                        <span>100% Offline Study Pack &amp; App Cache</span>
                    </h4>
                    <p class="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                        Pre-download the App Shell, full 66-book Bibles, Greek/Hebrew morphology, TSK cross-references, MACULA syntax trees &amp; Luther volumes (~45 MB) so LexFlow works with zero internet.
                    </p>
                </div>
                <span id="lfOfflineNetStatusBadge" class="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                    <i class="fa-solid fa-wifi mr-1"></i>Online · Ready to Sync
                </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div class="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/85 border border-gray-200/80 dark:border-zinc-700 flex items-center justify-between gap-2">
                    <div>
                        <div class="font-bold text-gray-800 dark:text-gray-100">1. App Shell &amp; Strong’s</div>
                        <div id="lfOffStat_shell" class="font-semibold text-[10.5px]">Checking…</div>
                    </div>
                    <button type="button" data-off-dl="shell" class="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-emerald-600 hover:text-white text-gray-700 dark:text-gray-200 font-bold cursor-pointer">Cache</button>
                </div>
                <div class="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/85 border border-gray-200/80 dark:border-zinc-700 flex items-center justify-between gap-2">
                    <div>
                        <div class="font-bold text-gray-800 dark:text-gray-100">2. English Bible (66 Books)</div>
                        <div id="lfOffStat_english" class="font-semibold text-[10.5px]">Checking…</div>
                    </div>
                    <button type="button" data-off-dl="english" class="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-emerald-600 hover:text-white text-gray-700 dark:text-gray-200 font-bold cursor-pointer">Cache</button>
                </div>
                <div class="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/85 border border-gray-200/80 dark:border-zinc-700 flex items-center justify-between gap-2">
                    <div>
                        <div class="font-bold text-gray-800 dark:text-gray-100">3. Greek NT &amp; Hebrew OT</div>
                        <div id="lfOffStat_orig" class="font-semibold text-[10.5px]">Checking…</div>
                    </div>
                    <button type="button" data-off-dl="orig" class="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-emerald-600 hover:text-white text-gray-700 dark:text-gray-200 font-bold cursor-pointer">Cache</button>
                </div>
                <div class="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/85 border border-gray-200/80 dark:border-zinc-700 flex items-center justify-between gap-2">
                    <div>
                        <div class="font-bold text-gray-800 dark:text-gray-100">4. TSK Cross-References</div>
                        <div id="lfOffStat_tsk" class="font-semibold text-[10.5px]">Checking…</div>
                    </div>
                    <button type="button" data-off-dl="tsk" class="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-emerald-600 hover:text-white text-gray-700 dark:text-gray-200 font-bold cursor-pointer">Cache</button>
                </div>
                <div class="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/85 border border-gray-200/80 dark:border-zinc-700 flex items-center justify-between gap-2">
                    <div>
                        <div class="font-bold text-gray-800 dark:text-gray-100">5. MACULA NT Syntax Trees</div>
                        <div id="lfOffStat_macula" class="font-semibold text-[10.5px]">Checking…</div>
                    </div>
                    <button type="button" data-off-dl="macula" class="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-emerald-600 hover:text-white text-gray-700 dark:text-gray-200 font-bold cursor-pointer">Cache</button>
                </div>
                <div class="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/85 border border-gray-200/80 dark:border-zinc-700 flex items-center justify-between gap-2">
                    <div>
                        <div class="font-bold text-gray-800 dark:text-gray-100">6. Luther Full Volumes (6)</div>
                        <div id="lfOffStat_luther" class="font-semibold text-[10.5px]">Checking…</div>
                    </div>
                    <button type="button" data-off-dl="luther" class="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-emerald-600 hover:text-white text-gray-700 dark:text-gray-200 font-bold cursor-pointer">Cache</button>
                </div>
            </div>

            <div id="lfOfflineProgressWrap" class="hidden space-y-1.5 pt-1">
                <div class="w-full h-2.5 rounded-full bg-gray-200 dark:bg-zinc-800 overflow-hidden">
                    <div id="lfOfflineProgressBar" class="h-full bg-emerald-600 transition-all duration-200" style="width:0%;"></div>
                </div>
                <div id="lfOfflineProgressText" class="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"></div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button type="button" id="lfDownloadAllOfflineBtn" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center space-x-2 cursor-pointer">
                    <i class="fa-solid fa-download"></i>
                    <span>Download Complete Offline Study Pack</span>
                </button>
                <button type="button" id="lfStopOfflineDlBtn" class="hidden px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer">
                    Stop
                </button>
            </div>
        `;

        scrollBody.insertBefore(card, scrollBody.firstChild);

        card.querySelector('#lfDownloadAllOfflineBtn').addEventListener('click', () => runFullOfflineStudyPackDownload(null));
        card.querySelector('#lfStopOfflineDlBtn').addEventListener('click', () => {
            offlinePackState.cancelRequested = true;
        });
        card.querySelectorAll('[data-off-dl]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cat = btn.getAttribute('data-off-dl');
                runFullOfflineStudyPackDownload(cat);
            });
        });

        refreshOfflinePackStatuses();
    }

    function installOfflineNetworkGuards() {
        // 1. Live online/offline indicator pill & toast
        const syncOnlineState = (notify = false) => {
            const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
            let pill = document.getElementById('lfHeaderOfflineModePill');
            if (!isOnline) {
                if (!pill) {
                    const hdr = document.querySelector('header');
                    if (hdr) {
                        pill = document.createElement('span');
                        pill.id = 'lfHeaderOfflineModePill';
                        pill.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-400';
                        pill.innerHTML = '<i class="fa-solid fa-plane mr-1"></i>Offline Mode';
                        pill.title = 'Working offline from your cached local study library';
                        hdr.appendChild(pill);
                    }
                }
                if (notify) showPowerToast('Offline Mode — Using cached Bibles, lexicons, notes & Luther volumes.', 3000);
            } else {
                if (pill) pill.remove();
                if (notify) showPowerToast('Back online!', 1800);
            }
            refreshOfflinePackStatuses();
        };

        window.addEventListener('online', () => syncOnlineState(true));
        window.addEventListener('offline', () => syncOnlineState(true));
        syncOnlineState(false);

        // 2. Refresh pack status whenever Settings modal opens
        const topSetBtn = document.getElementById('topSettingsBtn');
        if (topSetBtn) {
            topSetBtn.addEventListener('click', () => setTimeout(() => {
                injectOfflineManagerIntoSettingsModal();
                refreshOfflinePackStatuses();
            }, 40));
        }

        // 3. Graceful offline guard on external-only iframe modals (Bible Hub & SRGNT Collation)
        ['openBibleHubModal', 'openSrgntWebModal'].forEach((fnName) => {
            if (typeof window[fnName] === 'function' && !window[fnName].__lfOfflineGuarded) {
                const origFn = window[fnName];
                const guarded = function (...args) {
                    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                        showPowerToast('You are offline — external web iframes require internet. Use built-in Thayer’s, BDB, or Side-by-Side Original instead!', 3600);
                        return;
                    }
                    return origFn.apply(this, args);
                };
                guarded.__lfOfflineGuarded = true;
                window[fnName] = guarded;
            }
        });
    }

    function bootPowerSuite() {
        installUndoRedoHooks();
        injectPowerSuiteControls();
        ensureNtSplitToolbarButton();
        resetUndoStackForCurrentBook();
        initPhoneUnifiedSwipeBar();
        initCursorWordParallelDot();
        installNtSyntaxSplitEntryPoints();
        injectOfflineManagerIntoSettingsModal();
        installOfflineNetworkGuards();
        setTimeout(() => {
            injectPowerSuiteControls();
            ensureNtSplitToolbarButton();
            populateLiveChapterSelectForRenderedBook();
        }, 900);
        setTimeout(() => {
            ensureNtSplitToolbarButton();
            populateLiveChapterSelectForRenderedBook();
        }, 2000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootPowerSuite, 420));
    } else {
        setTimeout(bootPowerSuite, 420);
    }
})();
