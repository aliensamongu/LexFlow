/* ============================================================================
 * LexFlow Studio UI Engine (js/lexflow-studio-ui.js)
 * 1. Unified, Collapsible & Hideable Top Control Area (Compact Bar + Drawer + Zen Hide)
 * 2. Reading Layout Modes: Verse-by-Verse vs. Paragraph Flow + Show/Hide Section Headings,
 *    Chapter Headings & Verse Numbers (powered by BSB pericopes + offline fallback)
 * 3. Customizable Theme Skins (8 curated templates), Surface Materials, Full Color
 *    Overrides, System Font & Custom Installed Font Support, Font Size, Line Height & Width
 * ============================================================================ */
(function () {
    'use strict';

    if (window.__lfStudioUiLoaded) return;
    window.__lfStudioUiLoaded = true;

    const PREFS_STORAGE_KEY = 'lexflow_studio_prefs_v1';
    const BOOK_USFM_CODES = [
        '', 'GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA',
        '1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO',
        'ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO',
        'OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL',
        'MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH',
        'PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS',
        '1PE','2PE','1JN','2JN','3JN','JUD','REV'
    ];
    const BOOK_NAMES_66 = [
        '', 'Genesis','Exodus','Leviticus','Numbers','Deuteronomy','Joshua','Judges','Ruth',
        '1 Samuel','2 Samuel','1 Kings','2 Kings','1 Chronicles','2 Chronicles','Ezra','Nehemiah',
        'Esther','Job','Psalms','Proverbs','Ecclesiastes','Song of Solomon','Isaiah','Jeremiah',
        'Lamentations','Ezekiel','Daniel','Hosea','Joel','Amos','Obadiah','Jonah','Micah',
        'Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi','Matthew','Mark','Luke',
        'John','Acts','Romans','1 Corinthians','2 Corinthians','Galatians','Ephesians','Philippians',
        'Colossians','1 Thessalonians','2 Thessalonians','1 Timothy','2 Timothy','Titus','Philemon',
        'Hebrews','James','1 Peter','2 Peter','1 John','2 John','3 John','Jude','Revelation'
    ];

    /* =========================================================================
       1. CURATED SKIN TEMPLATES & FONT PRESETS
       ========================================================================= */
    const STUDIO_SKINS = {
        frosted: {
            id: 'frosted',
            name: 'Frosted Glass',
            isDark: false,
            surface: 'glass',
            appBg: 'linear-gradient(135deg, #eef2ff 0%, #f8fafc 45%, #e0f2fe 100%)',
            pageBg: 'rgba(255, 255, 255, 0.86)',
            barBg: 'rgba(255, 255, 255, 0.82)',
            ink: '#1e293b',
            muted: '#64748b',
            heading: '#3730a3',
            accent: '#4f46e5',
            vnum: '#d97706',
            border: 'rgba(99, 102, 241, 0.22)',
            swatch: ['#eef2ff', '#ffffff', '#4f46e5']
        },
        midnight: {
            id: 'midnight',
            name: 'Midnight Glass',
            isDark: true,
            surface: 'glass',
            appBg: 'linear-gradient(135deg, #0b1120 0%, #111827 52%, #0f172a 100%)',
            pageBg: 'rgba(17, 24, 39, 0.86)',
            barBg: 'rgba(15, 23, 42, 0.86)',
            ink: '#f1f5f9',
            muted: '#94a3b8',
            heading: '#a5b4fc',
            accent: '#818cf8',
            vnum: '#fbbf24',
            border: 'rgba(129, 140, 248, 0.28)',
            swatch: ['#0b1120', '#1e293b', '#818cf8']
        },
        parchment: {
            id: 'parchment',
            name: 'Warm Parchment',
            isDark: false,
            surface: 'paper',
            appBg: 'linear-gradient(180deg, #f3ead8 0%, #ede2cc 100%)',
            pageBg: '#fbf6ec',
            barBg: 'rgba(249, 243, 231, 0.94)',
            ink: '#2c2218',
            muted: '#786652',
            heading: '#7c2d12',
            accent: '#b45309',
            vnum: '#b45309',
            border: 'rgba(180, 83, 9, 0.24)',
            swatch: ['#ede2cc', '#fbf6ec', '#b45309']
        },
        sepia: {
            id: 'sepia',
            name: 'Sepia Study',
            isDark: false,
            surface: 'paper',
            appBg: '#e8dcc6',
            pageBg: '#f4ecd8',
            barBg: 'rgba(240, 230, 208, 0.96)',
            ink: '#352b20',
            muted: '#7a6855',
            heading: '#6b3e1b',
            accent: '#9a5b25',
            vnum: '#a16207',
            border: 'rgba(133, 77, 14, 0.26)',
            swatch: ['#e8dcc6', '#f4ecd8', '#9a5b25']
        },
        nordic: {
            id: 'nordic',
            name: 'Nordic Matte',
            isDark: false,
            surface: 'matte',
            appBg: '#f1f5f9',
            pageBg: '#ffffff',
            barBg: '#ffffff',
            ink: '#0f172a',
            muted: '#64748b',
            heading: '#1e40af',
            accent: '#2563eb',
            vnum: '#64748b',
            border: 'rgba(15, 23, 42, 0.12)',
            swatch: ['#f1f5f9', '#ffffff', '#2563eb']
        },
        forest: {
            id: 'forest',
            name: 'Forest Sanctuary',
            isDark: true,
            surface: 'matte',
            appBg: 'linear-gradient(180deg, #0b1612 0%, #10201a 100%)',
            pageBg: '#142620',
            barBg: 'rgba(16, 32, 26, 0.95)',
            ink: '#e6f0ea',
            muted: '#8fb3a2',
            heading: '#6ee7b7',
            accent: '#10b981',
            vnum: '#34d399',
            border: 'rgba(52, 211, 153, 0.24)',
            swatch: ['#0b1612', '#142620', '#10b981']
        },
        charcoal: {
            id: 'charcoal',
            name: 'Charcoal OLED',
            isDark: true,
            surface: 'matte',
            appBg: '#090a0d',
            pageBg: '#111318',
            barBg: 'rgba(17, 19, 24, 0.96)',
            ink: '#e5e7eb',
            muted: '#9ca3af',
            heading: '#7dd3fc',
            accent: '#38bdf8',
            vnum: '#94a3b8',
            border: 'rgba(148, 163, 184, 0.20)',
            swatch: ['#090a0d', '#111318', '#38bdf8']
        },
        scriptorium: {
            id: 'scriptorium',
            name: 'Royal Scriptorium',
            isDark: false,
            surface: 'paper',
            appBg: 'linear-gradient(135deg, #eef2f7 0%, #f6f3ea 100%)',
            pageBg: '#fcfaf5',
            barBg: 'rgba(252, 250, 245, 0.95)',
            ink: '#172038',
            muted: '#5c667d',
            heading: '#1e3a8a',
            accent: '#1d4ed8',
            vnum: '#b45309',
            border: 'rgba(29, 78, 216, 0.24)',
            swatch: ['#eef2f7', '#fcfaf5', '#1d4ed8']
        }
    };

    const FONT_PRESETS = {
        'system-serif': {
            label: 'System Serif',
            stack: 'ui-serif, Georgia, "New York", Cambria, "Times New Roman", Times, serif'
        },
        'system-ui': {
            label: 'System UI (OS Font)',
            stack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif'
        },
        georgia: {
            label: 'Classic Georgia',
            stack: 'Georgia, Cambria, "Times New Roman", serif'
        },
        charter: {
            label: 'Book Charter / Palatino',
            stack: 'Charter, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif'
        },
        inter: {
            label: 'Clean Sans (Inter)',
            stack: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        },
        mono: {
            label: 'Study Mono',
            stack: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
        }
    };

    const WIDTH_PRESETS = {
        narrow: '700px',
        balanced: '900px',
        wide: '1220px',
        full: '100%'
    };

    // Offline fallback pericope headings & paragraph breaks for popular study chapters
    const OFFLINE_STRUCTURE_FALLBACK = {
        '1_1': {
            headings: { 1: 'The Creation', 3: 'The First Day', 6: 'The Second Day', 9: 'The Third Day', 14: 'The Fourth Day', 20: 'The Fifth Day', 24: 'The Sixth Day' },
            paras: [1, 3, 6, 9, 11, 14, 20, 24, 26, 29]
        },
        '1_2': {
            headings: { 1: 'The Seventh Day', 4: 'The Garden of Eden', 18: 'The Creation of Woman' },
            paras: [1, 4, 8, 15, 18, 21, 24]
        },
        '1_3': {
            headings: { 1: 'The Serpent and the Fall', 8: 'The Judgment', 20: 'The Expulsion from Eden' },
            paras: [1, 6, 8, 14, 16, 17, 20, 22]
        },
        '19_1': { headings: { 1: 'The Two Ways' }, paras: [1, 4, 5] },
        '19_23': { headings: { 1: 'The LORD Is My Shepherd' }, paras: [1, 4, 5] },
        '23_53': { headings: { 1: 'The Suffering Servant' }, paras: [1, 4, 7, 10] },
        '40_5': { headings: { 1: 'The Beatitudes', 13: 'Salt and Light', 17: 'The Fulfillment of the Law', 21: 'Anger and Reconciliation', 27: 'Adultery', 31: 'Divorce', 33: 'Oaths', 38: 'An Eye for an Eye', 43: 'Love Your Enemies' }, paras: [1, 3, 13, 17, 21, 27, 31, 33, 38, 43] },
        '43_1': { headings: { 1: 'The Beginning', 6: 'The Witness of John', 14: 'The Word Became Flesh', 19: 'The Mission of John the Baptist', 29: 'Jesus, the Lamb of God', 35: 'The First Disciples', 43: 'Jesus Calls Philip and Nathanael' }, paras: [1, 6, 14, 19, 29, 35, 43] },
        '43_3': { headings: { 1: 'Jesus and Nicodemus', 22: 'John’s Testimony about Jesus' }, paras: [1, 9, 16, 22, 31] },
        '45_1': { headings: { 1: 'Paul’s Greeting to the Romans', 8: 'Paul’s Longing to Visit Rome', 16: 'The Power of the Gospel', 18: 'God’s Wrath against Sin' }, paras: [1, 8, 16, 18, 24, 28] },
        '45_8': { headings: { 1: 'Walking by the Spirit', 12: 'Heirs with Christ', 18: 'Future Glory', 28: 'More Than Conquerors' }, paras: [1, 5, 12, 18, 26, 28, 31, 35] },
        '46_13': { headings: { 1: 'The Way of Love' }, paras: [1, 4, 8] },
        '49_1': { headings: { 1: 'Paul’s Greeting to the Ephesians', 3: 'Spiritual Blessings in Christ', 15: 'Spiritual Wisdom' }, paras: [1, 3, 11, 15] },
        '49_2': { headings: { 1: 'Alive with Christ', 11: 'One in Christ' }, paras: [1, 4, 11, 19] },
        '50_2': { headings: { 1: 'One in Christ', 5: 'The Attitude of Christ', 12: 'Lights in the World', 19: 'Timothy and Epaphroditus' }, paras: [1, 5, 12, 19, 25] }
    };

    const DEFAULT_PREFS = {
        chromeState: 'compact', // 'compact' | 'expanded' | 'zen'
        readingLayout: 'verse', // 'verse' | 'paragraph'
        showSectionHeadings: true,
        showChapterHeadings: true,
        showVerseNumbers: true,
        skin: 'frosted',
        surface: 'auto',        // 'auto' | 'glass' | 'matte' | 'paper'
        fontPreset: 'system-serif',
        customFontName: '',
        fontSizePx: 19,
        lxxFontSizePx: 18,
        lineHeight: 1.75,
        readingWidth: 'balanced', // 'narrow' | 'balanced' | 'wide' | 'full' | 'custom'
        customWidthPx: 0,
        flowAutoExpand: true,
        customBg: '',
        customInk: '',
        customAccent: ''
    };

    function loadStudioPrefs() {
        try {
            const raw = localStorage.getItem(PREFS_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    return Object.assign({}, DEFAULT_PREFS, parsed);
                }
            }
        } catch (e) {}
        // Respect existing dark theme on first boot
        const initial = Object.assign({}, DEFAULT_PREFS);
        if (document.documentElement.classList.contains('dark')) {
            initial.skin = 'midnight';
        }
        return initial;
    }

    let studioPrefs = loadStudioPrefs();
    let activeChapterStructCache = new Map(); // "book_chap" -> { headings: {v: text}, paras: Set<number> }
    let structureFetchInFlight = new Set();

    function saveStudioPrefs(persistProfile = true) {
        try {
            localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(studioPrefs));
        } catch (e) {}
        if (persistProfile) {
            if (typeof window.markExplicitUserModification === 'function') {
                try { window.markExplicitUserModification(); } catch (e) {}
            }
            if (typeof window.saveUniversalProfileState === 'function') {
                try { window.saveUniversalProfileState(); } catch (e) {}
            }
        }
    }

    window.getLexFlowStudioPrefs = function getLexFlowStudioPrefs() {
        return Object.assign({}, studioPrefs);
    };

    window.applyLexFlowStudioPrefs = function applyLexFlowStudioPrefs(incoming, persistProfile = false) {
        if (!incoming || typeof incoming !== 'object') return;
        studioPrefs = Object.assign({}, DEFAULT_PREFS, incoming);
        saveStudioPrefs(persistProfile);
        applyAllStudioVisuals();
        hydrateVisibleChapterStructure();
        syncStudioPopoverInputs();
    };

    /* =========================================================================
       2. STUDIO CSS (UNIFIED TOP CHROME, READING MODES, SKINS & TYPOGRAPHY)
       ========================================================================= */
    function ensureStudioStyles() {
        if (document.getElementById('lfStudioUiStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfStudioUiStyles';
        st.textContent = `
            :root {
                --lf-studio-app-bg: linear-gradient(135deg, #eef2ff 0%, #f8fafc 45%, #e0f2fe 100%);
                --lf-studio-page-bg: rgba(255, 255, 255, 0.86);
                --lf-studio-bar-bg: rgba(255, 255, 255, 0.84);
                --lf-studio-ink: #1e293b;
                --lf-studio-muted: #64748b;
                --lf-studio-heading: #3730a3;
                --lf-studio-accent: #4f46e5;
                --lf-studio-vnum: #d97706;
                --lf-studio-border: rgba(99, 102, 241, 0.22);
                --lf-studio-blur: 16px;
                --lf-studio-backdrop: blur(16px);
                --lf-studio-font: ui-serif, Georgia, "New York", Cambria, "Times New Roman", serif;
                --lf-studio-font-size: 19px;
                --lf-lxx-font-size: 18px;
                --lf-lxx-scale: 1;
                --lf-studio-line-height: 1.75;
                --lf-studio-max-width: 860px;
            }

            /* Apply skin background & text tokens cleanly across Desktop, Tablet & Phone */
            html.lf-studio-active body,
            html.lf-studio-active.lf-touch-device body {
                background: var(--lf-studio-app-bg) !important;
                color: var(--lf-studio-ink) !important;
            }
            html.lf-studio-active #wordProcessorPane,
            html.lf-studio-active.lf-touch-device #wordProcessorPane {
                position: relative;
                background: var(--lf-studio-page-bg) !important;
                border-color: var(--lf-studio-border) !important;
                backdrop-filter: var(--lf-studio-backdrop, none) !important;
                -webkit-backdrop-filter: var(--lf-studio-backdrop, none) !important;
                padding-top: 22px !important;
                transition: background-color 0.2s ease, max-width 0.18s ease, border-color 0.2s ease, padding 0.18s ease;
            }
            /* CRITICAL: Never create a backdrop-filter containing block on #wordProcessorPane on Touch/Turbo/Portrait/Parallel
               so position:fixed sheets (#parallelOriginalPane, etc.) NEVER get trapped at the bottom of a long Bible book! */
            html.lf-studio-active.lf-touch-device #wordProcessorPane,
            html.lf-studio-active.lf-tablet-turbo #wordProcessorPane,
            html.lf-studio-active.lf-is-portrait #wordProcessorPane,
            html.lf-studio-active body.lf-parallel-open #wordProcessorPane {
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
            }
            html.lf-studio-active #toolsSidebar,
            html.lf-studio-active.lf-touch-device #toolsSidebar {
                background: var(--lf-studio-bar-bg) !important;
                border-color: var(--lf-studio-border) !important;
                color: var(--lf-studio-ink);
            }
            html.lf-studio-active #parallelOriginalPane,
            html.lf-studio-active.lf-touch-device #parallelOriginalPane {
                background: var(--lf-studio-page-bg) !important;
                border-color: var(--lf-studio-border) !important;
                color: var(--lf-studio-ink);
            }
            html.lf-studio-active.lf-pane-resizing #wordProcessorPane {
                transition: none !important;
            }
            html.lf-studio-active #wordProcessorPane:not(.max-w-7xl) {
                max-width: var(--lf-studio-max-width) !important;
            }
            /* Expand borders to full width automatically in Flow Mode (or whenever Full Width is selected) so long indented clauses don't wrap early.
               Preserve >= 56px left gutter across ALL desktop widths (Narrow, Balanced, Wide, Full & 1025-1180px) so Level-0 green parallel handles (-34px) & grip handles (-22px) never clip! */
            @media (min-width: 641px) {
                html.lf-studio-active body:not(.hide-text-flow) #wordProcessorPane,
                html.lf-studio-active.lf-touch-device body:not(.hide-text-flow) #wordProcessorPane {
                    padding-left: 56px !important;
                    padding-right: 32px !important;
                }
            }
            html.lf-studio-active.lf-flow-auto-expand body:not(.hide-text-flow) #wordProcessorPane:not(.max-w-7xl) {
                max-width: calc(100% - 8px) !important;
            }
            html.lf-studio-active.lf-width-full #wordProcessorPane:not(.max-w-7xl) {
                max-width: calc(100% - 8px) !important;
            }
            html.lf-studio-active body:not(.hide-text-flow) #editorWrapper,
            html.lf-studio-active body:not(.hide-text-flow) #controlsOverlay {
                overflow: visible !important;
            }
            /* Keep green parallel-align handles clearly visible & draggable in Flow Mode on Desktop at EVERY width (narrow, balanced, wide & full width) */
            html.lf-studio-active body:not(.hide-text-flow) #controlsOverlay .clause-parallel-handle {
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                visibility: visible !important;
                opacity: 0.78 !important;
                background: rgba(16, 185, 129, 0.52) !important;
                border: 1px solid rgba(16, 185, 129, 0.85) !important;
                color: #ecfdf5 !important;
                pointer-events: auto !important;
                z-index: 45 !important;
            }
            html.lf-studio-active body:not(.hide-text-flow) #controlsOverlay .clause-parallel-handle:hover,
            html.lf-studio-active body:not(.hide-text-flow) #controlsOverlay .clause-parallel-handle.is-active-parallel,
            html.lf-studio-active body:not(.hide-text-flow) #controlsOverlay .clause-parallel-handle.is-held {
                opacity: 1 !important;
                background: #10b981 !important;
                border-color: #34d399 !important;
                color: #ffffff !important;
                box-shadow: 0 0 8px rgba(16, 185, 129, 0.45) !important;
            }
            @media (max-width: 640px) {
                html.lf-studio-active.lf-flow-auto-expand body:not(.hide-text-flow) #wordProcessorPane:not(.max-w-7xl),
                html.lf-studio-active.lf-width-full #wordProcessorPane:not(.max-w-7xl) {
                    padding-left: 16px !important;
                    padding-right: 14px !important;
                }
            }
            /* Subtle draggable left & right border resize rails on #wordProcessorPane (kept under overlay handles) */
            .lf-pane-edge-handle {
                position: absolute;
                top: 12px;
                bottom: 12px;
                width: 10px;
                cursor: ew-resize;
                z-index: 25;
                touch-action: none;
                display: flex;
                align-items: center;
                justify-content: center;
                opacity: 0;
                transition: opacity 0.16s ease;
            }
            .lf-pane-edge-handle.left { left: -6px; }
            .lf-pane-edge-handle.right { right: -6px; }
            .lf-pane-edge-handle::after {
                content: "";
                width: 3px;
                height: 64px;
                border-radius: 999px;
                background: var(--lf-studio-accent);
                box-shadow: 0 0 10px rgba(79, 70, 229, 0.35);
            }
            .lf-pane-edge-handle:hover,
            html.lf-pane-resizing .lf-pane-edge-handle {
                opacity: 0.92;
            }
            @media (max-width: 720px) {
                .lf-pane-edge-handle { display: none !important; }
            }
            #lfPaneWidthHud {
                position: fixed;
                top: 62px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 2147483530;
                padding: 4px 12px;
                border-radius: 999px;
                background: rgba(15, 23, 42, 0.88);
                color: #f8fafc;
                border: 1px solid var(--lf-studio-accent);
                font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
                font-size: 11px;
                font-weight: 800;
                pointer-events: none;
                opacity: 0;
                transition: opacity 0.16s ease;
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
            }
            #lfPaneWidthHud.visible {
                opacity: 1;
            }
            html.lf-studio-active #flowEditor,
            html.lf-studio-active.lf-touch-device #flowEditor {
                font-family: var(--lf-studio-font) !important;
                font-size: calc(var(--lf-studio-font-size) * var(--lf-zoom-main, 1)) !important;
                line-height: var(--lf-studio-line-height) !important;
                color: var(--lf-studio-ink) !important;
            }
            html.lf-studio-active #flowEditor > div[data-verse-num],
            html.lf-studio-active.lf-touch-device #flowEditor > div[data-verse-num] {
                color: var(--lf-studio-ink);
                font-size: inherit !important;
                line-height: inherit !important;
            }
            html.lf-studio-active #flowEditor > .lex-chapter-banner {
                color: var(--lf-studio-heading) !important;
                border-bottom-color: var(--lf-studio-border) !important;
            }
            html.lf-studio-active body.hide-text-flow #flowEditor > div[data-verse-head="true"]::before {
                color: var(--lf-studio-vnum) !important;
            }

            /* Tagged Septuagint (LXX) Drawer Font Size Adjuster */
            html.lf-studio-active #lfLxxDrawer .lf-lxx-grk,
            html.lf-studio-active.lf-touch-device #lfLxxDrawer .lf-lxx-grk {
                font-size: calc(var(--lf-lxx-font-size, 18px) * var(--lf-zoom-lxx, 1)) !important;
                line-height: 1.32 !important;
            }
            html.lf-studio-active #lfLxxDrawer .lf-lxx-gloss-inline,
            html.lf-studio-active.lf-touch-device #lfLxxDrawer .lf-lxx-gloss-inline {
                font-size: calc(10.5px * var(--lf-lxx-scale, 1) * var(--lf-zoom-lxx, 1)) !important;
                max-width: calc(122px * var(--lf-lxx-scale, 1) * var(--lf-zoom-lxx, 1)) !important;
            }
            html.lf-studio-active #lfLxxDrawer .lf-lxx-morph-inline,
            html.lf-studio-active.lf-touch-device #lfLxxDrawer .lf-lxx-morph-inline {
                font-size: calc(9px * var(--lf-lxx-scale, 1) * var(--lf-zoom-lxx, 1)) !important;
            }
            html.lf-studio-active #lfLxxDrawer .lf-lxx-vnum,
            html.lf-studio-active.lf-touch-device #lfLxxDrawer .lf-lxx-vnum {
                font-size: calc(10.5px * var(--lf-lxx-scale, 1) * var(--lf-zoom-lxx, 1)) !important;
            }
            html.lf-studio-active #lfLxxDrawer table td,
            html.lf-studio-active #lfLxxDrawer table th {
                font-size: calc(12.5px * var(--lf-lxx-scale, 1) * var(--lf-zoom-lxx, 1)) !important;
            }
            #lfLxxFontSizeControl {
                display: inline-flex;
                align-items: center;
                gap: 2px;
                padding: 2px 3px;
                border-radius: 8px;
                border: 1px solid rgba(45, 212, 191, 0.45);
                background: rgba(15, 23, 42, 0.58);
                color: #ccfbf1;
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                font-size: 11px;
                font-weight: 800;
                flex-shrink: 0;
                user-select: none;
            }
            html:not(.dark) #lfLxxFontSizeControl {
                background: rgba(240, 253, 250, 0.94);
                color: #0f766e;
                border-color: rgba(13, 148, 136, 0.40);
            }
            #lfLxxFontSizeControl button {
                border: none;
                background: transparent;
                color: inherit;
                font-weight: 800;
                font-size: 11px;
                line-height: 1;
                padding: 3px 6px;
                border-radius: 6px;
                cursor: pointer;
                transition: background-color 0.14s ease;
            }
            #lfLxxFontSizeControl button:hover {
                background: rgba(20, 184, 166, 0.28);
            }
            #lfLxxFontSizeVal {
                font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
                font-size: 10.5px;
                font-weight: 800;
                min-width: 32px;
                text-align: center;
                padding: 2px 3px;
                border-radius: 5px;
                cursor: pointer;
            }
            #lfLxxFontSizeVal:hover {
                background: rgba(20, 184, 166, 0.22);
            }

            /* Surface modes */
            html.lf-surface-matte .glass-panel,
            html.lf-surface-matte .glass-subpanel,
            html.lf-surface-matte #lfStudioCommandBar,
            html.lf-surface-matte #lfStudioDrawer {
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06) !important;
            }
            html.lf-surface-paper .glass-panel,
            html.lf-surface-paper .glass-subpanel,
            html.lf-surface-paper #lfStudioCommandBar,
            html.lf-surface-paper #lfStudioDrawer {
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                box-shadow: 0 3px 16px rgba(68, 46, 20, 0.08) !important;
            }

            /* Suppress legacy duplicate phone/tablet collapse handles & floating Bar pills so Desktop, Tablet & Phone share ONE unified control area */
            html.lf-studio-active #lfPhoneUnifiedHandleBar,
            html.lf-studio-active #lfPhoneExpandedSwipeUpBar,
            html.lf-studio-active #lfHeaderSwipeGrip,
            html.lf-studio-active #lfHeaderSwipePill,
            html.lf-studio-active #lfHeaderBackdrop,
            html.lf-studio-active #lfHeaderSpacer,
            html.lf-studio-active #lfTopMoreBtn,
            html.lf-studio-active #lfTabletAccountBtn,
            html.lf-studio-active #lfBarToggleBtn,
            html.lf-studio-active #lfMobileBarToggle,
            html.lf-studio-active #lfTabletBarToggle,
            html.lf-studio-active [data-lf-studio-suppressed="1"] {
                display: none !important;
            }

            /* =================================================================
               UNIFIED TOP STUDIO SHELL (COMMAND BAR + COLLAPSIBLE DRAWER)
               ================================================================= */
            #lfStudioShell {
                flex-shrink: 0;
                z-index: 60;
                margin: 8px 12px 0 12px;
                border-radius: 16px;
                background: var(--lf-studio-bar-bg);
                border: 1px solid var(--lf-studio-border);
                backdrop-filter: blur(var(--lf-studio-blur));
                -webkit-backdrop-filter: blur(var(--lf-studio-blur));
                box-shadow: 0 4px 18px rgba(15, 23, 42, 0.08);
                overflow: visible;
                transition: box-shadow 0.2s ease, border-color 0.2s ease;
            }
            @media (max-width: 640px) {
                #lfStudioShell {
                    margin: 6px 8px 0 8px;
                    border-radius: 14px;
                }
            }
            html.lf-studio-zen #lfStudioShell {
                display: none !important;
            }

            #lfStudioCommandBar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 6px 10px;
                min-height: 44px;
                overflow-x: auto;
                scrollbar-width: none;
                -webkit-overflow-scrolling: touch;
            }
            #lfStudioCommandBar::-webkit-scrollbar { display: none; }

            .lf-st-group {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                flex-shrink: 0;
            }
            .lf-st-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                height: 32px;
                padding: 0 9px;
                border-radius: 10px;
                border: 1px solid var(--lf-studio-border);
                background: rgba(148, 163, 184, 0.10);
                color: var(--lf-studio-ink);
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
                touch-action: manipulation;
            }
            .lf-st-btn:hover {
                background: rgba(99, 102, 241, 0.14);
                border-color: var(--lf-studio-accent);
            }
            .lf-st-btn.active {
                background: var(--lf-studio-accent);
                border-color: var(--lf-studio-accent);
                color: #ffffff !important;
            }
            .lf-st-btn-icon {
                width: 32px;
                padding: 0;
            }
            .lf-st-seg {
                display: inline-flex;
                align-items: center;
                padding: 2px;
                border-radius: 11px;
                background: rgba(148, 163, 184, 0.14);
                border: 1px solid var(--lf-studio-border);
                gap: 2px;
                max-width: 100%;
                overflow-x: auto;
                scrollbar-width: none;
            }
            .lf-st-seg::-webkit-scrollbar { display: none; }
            .lf-st-seg button {
                height: 26px;
                padding: 0 10px;
                border-radius: 8px;
                border: none;
                background: transparent;
                color: var(--lf-studio-muted);
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 4px;
                transition: all 0.14s ease;
                white-space: nowrap;
            }
            .lf-st-seg button.active {
                background: var(--lf-studio-accent);
                color: #ffffff;
                box-shadow: 0 1px 4px rgba(15, 23, 42, 0.18);
            }
            .lf-st-select {
                height: 32px;
                padding: 0 8px;
                border-radius: 10px;
                border: 1px solid var(--lf-studio-border);
                background: rgba(148, 163, 184, 0.10);
                color: var(--lf-studio-ink);
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                font-size: 12px;
                font-weight: 700;
                outline: none;
                cursor: pointer;
            }
            .lf-st-select option {
                background: #ffffff;
                color: #0f172a;
            }
            html.dark .lf-st-select option {
                background: #18181b;
                color: #f8fafc;
            }
            .lf-st-divider {
                width: 1px;
                height: 18px;
                background: var(--lf-studio-border);
                flex-shrink: 0;
            }

            /* Unified Collapsible Drawer hosting real <header>, #thoughtFlowToolbarCard & #lfPowerQuickBar */
            #lfStudioDrawer {
                display: none;
                flex-direction: column;
                border-top: 1px solid var(--lf-studio-border);
                padding: 8px 12px 6px 12px;
                gap: 6px;
                max-height: 52vh;
                overflow-y: auto;
                scrollbar-width: thin;
            }
            html.lf-studio-expanded #lfStudioDrawer {
                display: flex !important;
            }

            /* Flatten docked legacy toolbars so they look like ONE clean unified drawer (never hidden or fixed-hijacked by tablet/phone scripts!) */
            html.lf-studio-active #lfStudioDrawer > header,
            html.lf-studio-active #lfStudioDrawer > header.glass-panel,
            html.lf-studio-active #lfStudioDrawer > #thoughtFlowToolbarCard,
            html.lf-studio-active #lfStudioDrawer > .lf-docked-flow-bar,
            html.lf-studio-active #lfStudioDrawer > #lfPowerQuickBar,
            html.lf-studio-active.lf-touch-device #lfStudioDrawer > header,
            html.lf-studio-active.lf-touch-device #lfStudioDrawer > header.glass-panel,
            html.lf-studio-active.lf-touch-device #lfStudioDrawer > #thoughtFlowToolbarCard,
            html.lf-studio-active.lf-touch-device #lfStudioDrawer > .lf-docked-flow-bar,
            html.lf-studio-active.lf-touch-device #lfStudioDrawer > #lfPowerQuickBar {
                position: static !important;
                top: auto !important;
                left: auto !important;
                right: auto !important;
                transform: none !important;
                opacity: 1 !important;
                visibility: visible !important;
                pointer-events: auto !important;
                max-height: none !important;
                height: auto !important;
                margin: 0 !important;
                padding: 6px 4px !important;
                border-radius: 0 !important;
                background: transparent !important;
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                box-shadow: none !important;
                border: none !important;
                border-bottom: 1px solid var(--lf-studio-border) !important;
                display: flex !important;
                flex-wrap: wrap !important;
                align-items: center !important;
                gap: 6px !important;
                width: 100% !important;
                max-width: 100% !important;
                overflow: visible !important;
            }
            #lfStudioDrawer > #lfPowerQuickBar {
                border-bottom: none !important;
            }
            /* Hide redundant logo/Tools/Read-Flow-Research inside docked <header> so nothing looks duplicated */
            #lfStudioDrawer > header .lf-brand-dock-icon,
            #lfStudioDrawer > header #sidebarToggleBtn {
                display: none !important;
            }
            #lfStudioDrawer #lfFlowOpenBtn,
            #lfStudioDrawer #lfLxxOpenBtn {
                position: static !important;
                top: auto !important;
                right: auto !important;
                bottom: auto !important;
                left: auto !important;
                z-index: auto !important;
                margin: 0 !important;
                box-shadow: none !important;
            }

            #lfStudioDrawerCloseHandle {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                padding: 4px 10px 2px 10px;
                font-family: 'Inter', system-ui, sans-serif;
                font-size: 11px;
                font-weight: 700;
                color: var(--lf-studio-muted);
                cursor: pointer;
                border: none;
                background: transparent;
                width: 100%;
                border-top: 1px dashed var(--lf-studio-border);
                margin-top: 2px;
            }
            #lfStudioDrawerCloseHandle:hover {
                color: var(--lf-studio-accent);
            }

            /* Floating Zen Restore Pill (shown only when top area is completely hidden) */
            #lfStudioZenPill {
                display: none;
                position: fixed;
                top: 10px;
                right: 14px;
                z-index: 2147483400;
                align-items: center;
                gap: 6px;
                padding: 5px 10px;
                border-radius: 999px;
                background: var(--lf-studio-bar-bg);
                border: 1px solid var(--lf-studio-border);
                backdrop-filter: blur(14px);
                -webkit-backdrop-filter: blur(14px);
                box-shadow: 0 6px 20px rgba(15, 23, 42, 0.16);
                color: var(--lf-studio-ink);
                font-family: 'Inter', system-ui, sans-serif;
                font-size: 11.5px;
                font-weight: 700;
            }
            html.lf-studio-zen #lfStudioZenPill {
                display: inline-flex !important;
            }
            #lfStudioZenPill button {
                border: none;
                background: transparent;
                color: inherit;
                font-weight: 800;
                font-size: 11.5px;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 2px 5px;
                border-radius: 999px;
            }
            #lfStudioZenPill button:hover {
                background: rgba(99, 102, 241, 0.14);
                color: var(--lf-studio-accent);
            }

            /* =================================================================
               READING LAYOUT: PARAGRAPH MODE, SECTION HEADINGS & VERSE NUMBERS
               ================================================================= */
            body:not(.lf-devotional-focus-mode) #flowEditor > .lex-section-heading,
            body.lf-devotional-focus-mode #flowEditor > .lex-section-heading.lf-dev-visible {
                display: block !important;
                width: 100% !important;
                clear: both !important;
                font-family: 'Inter', system-ui, -apple-system, sans-serif !important;
                font-size: 0.82em !important;
                font-weight: 800 !important;
                letter-spacing: 0.02em;
                color: var(--lf-studio-heading) !important;
                margin: 1.4em 0 0.45em 0 !important;
                padding: 0 !important;
                line-height: 1.35 !important;
                user-select: none;
            }
            #flowEditor > .lex-chapter-banner + .lex-section-heading {
                margin-top: 0.55em !important;
            }
            #flowEditor > .lex-para-break {
                display: none;
            }

            /* Paragraph Flow (Active strictly in Read Mode across Desktop, Tablet & Phone —
               explicitly scoped so out-of-range verses in Reading Plan Focus Mode NEVER match!) */
            html.lf-studio-active.lf-layout-paragraph body.hide-text-flow:not(.lf-devotional-focus-mode) #flowEditor > div[data-verse-num]:not(.lex-chapter-banner):not(.lex-section-heading):not(.lex-para-break),
            html.lf-studio-active.lf-touch-device.lf-layout-paragraph body.hide-text-flow:not(.lf-devotional-focus-mode) #flowEditor > div[data-verse-num]:not(.lex-chapter-banner):not(.lex-section-heading):not(.lex-para-break),
            html.lf-studio-active.lf-layout-paragraph body.hide-text-flow.lf-devotional-focus-mode #flowEditor > div[data-verse-num].lf-dev-visible:not(.lex-chapter-banner):not(.lex-section-heading):not(.lex-para-break),
            html.lf-studio-active.lf-touch-device.lf-layout-paragraph body.hide-text-flow.lf-devotional-focus-mode #flowEditor > div[data-verse-num].lf-dev-visible:not(.lex-chapter-banner):not(.lex-section-heading):not(.lex-para-break) {
                display: inline !important;
                margin: 0 !important;
                padding: 0 !important;
                border: none !important;
            }
            html.lf-studio-active.lf-layout-paragraph body.hide-text-flow:not(.lf-devotional-focus-mode) #flowEditor > div[data-verse-num]:not(.lex-chapter-banner):not(.lex-section-heading):not(.lex-para-break)::after,
            html.lf-studio-active.lf-touch-device.lf-layout-paragraph body.hide-text-flow:not(.lf-devotional-focus-mode) #flowEditor > div[data-verse-num]:not(.lex-chapter-banner):not(.lex-section-heading):not(.lex-para-break)::after,
            html.lf-studio-active.lf-layout-paragraph body.hide-text-flow.lf-devotional-focus-mode #flowEditor > div[data-verse-num].lf-dev-visible:not(.lex-chapter-banner):not(.lex-section-heading):not(.lex-para-break)::after,
            html.lf-studio-active.lf-touch-device.lf-layout-paragraph body.hide-text-flow.lf-devotional-focus-mode #flowEditor > div[data-verse-num].lf-dev-visible:not(.lex-chapter-banner):not(.lex-section-heading):not(.lex-para-break)::after {
                content: " ";
            }
            html.lf-studio-active.lf-layout-paragraph body.hide-text-flow #flowEditor > div[data-verse-head="true"]:not(.lex-section-heading)::before,
            html.lf-studio-active.lf-touch-device.lf-layout-paragraph body.hide-text-flow #flowEditor > div[data-verse-head="true"]:not(.lex-section-heading)::before {
                position: static !important;
                display: inline !important;
                font-size: 0.64em !important;
                font-weight: 800 !important;
                vertical-align: super !important;
                line-height: 0 !important;
                margin-right: 3px !important;
                margin-left: 2px !important;
                opacity: 0.85;
            }
            html.lf-layout-paragraph body.hide-text-flow:not(.lf-devotional-focus-mode) #flowEditor > .lex-para-break,
            html.lf-layout-paragraph body.hide-text-flow.lf-devotional-focus-mode #flowEditor > .lex-para-break.lf-dev-visible {
                display: block !important;
                height: 0.85em !important;
                width: 100% !important;
                user-select: none;
            }
            /* Avoid double vertical gap when a heading is visible right after a paragraph break,
               while keeping the paragraph break active if Section Headings are hidden! */
            html.lf-layout-paragraph:not(.lf-hide-section-headings) body.hide-text-flow #flowEditor > .lex-para-break.lf-has-heading {
                display: none !important;
            }

            /* Hide/Show Headings & Verse Numbers toggles */
            html.lf-hide-section-headings #flowEditor > .lex-section-heading {
                display: none !important;
            }
            html.lf-hide-chapter-headings #flowEditor > .lex-chapter-banner {
                display: none !important;
            }
            html.lf-hide-verse-nums body.hide-text-flow #flowEditor > div[data-verse-head="true"]::before {
                display: none !important;
                content: none !important;
            }

            /* Ironclad Devotional Reading Plan Focus Guard:
               Guarantees out-of-range verses, headings & breaks NEVER appear in Reading Plan Focus Mode */
            body.lf-devotional-focus-mode #flowEditor > *:not(.lf-dev-visible),
            body.lf-devotional-focus-mode #flowEditor > [hidden] {
                display: none !important;
            }
            html.lf-studio-active body.lf-devotional-focus-mode #flowEditor > .lf-dev-visible {
                content-visibility: visible !important;
            }

            /* =================================================================
               APPEARANCE, READING LAYOUT & SKINS POPOVER (#lfStudioAppearancePopover)
               ================================================================= */
            #lfStudioAppearancePopover {
                display: none;
                position: fixed;
                top: 58px;
                right: 14px;
                width: min(392px, calc(100vw - 20px));
                max-height: calc(100vh - 76px);
                overflow-y: auto;
                z-index: 2147483520;
                border-radius: 18px;
                background: #ffffff;
                color: #0f172a;
                border: 1.5px solid rgba(99, 102, 241, 0.35);
                box-shadow: 0 22px 54px rgba(15, 23, 42, 0.28);
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                font-size: 12px;
                padding: 14px 15px 16px 15px;
            }
            html.dark #lfStudioAppearancePopover {
                background: #111827;
                color: #f1f5f9;
                border-color: rgba(129, 140, 248, 0.38);
                box-shadow: 0 24px 60px rgba(0, 0, 0, 0.62);
            }
            #lfStudioAppearancePopover.open {
                display: block;
            }
            .lf-ap-sec {
                padding-top: 11px;
                margin-top: 11px;
                border-top: 1px solid rgba(148, 163, 184, 0.22);
            }
            .lf-ap-sec:first-of-type {
                padding-top: 0;
                margin-top: 0;
                border-top: none;
            }
            .lf-ap-title {
                font-size: 10.5px;
                font-weight: 800;
                text-transform: uppercase;
                letter-spacing: 0.06em;
                color: #64748b;
                margin-bottom: 7px;
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            html.dark .lf-ap-title { color: #94a3b8; }
            .lf-ap-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-bottom: 7px;
            }
            .lf-ap-pill-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 6px;
            }
            .lf-ap-skin-card {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 7px 9px;
                border-radius: 11px;
                border: 1.5px solid rgba(148, 163, 184, 0.28);
                background: rgba(148, 163, 184, 0.06);
                color: inherit;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                text-align: left;
                transition: all 0.14s ease;
            }
            .lf-ap-skin-card:hover {
                border-color: var(--lf-studio-accent);
            }
            .lf-ap-skin-card.active {
                border-color: var(--lf-studio-accent);
                background: rgba(99, 102, 241, 0.13);
                box-shadow: 0 0 0 1px var(--lf-studio-accent);
            }
            .lf-ap-swatch {
                width: 24px;
                height: 24px;
                border-radius: 7px;
                border: 1px solid rgba(15, 23, 42, 0.18);
                position: relative;
                overflow: hidden;
                flex-shrink: 0;
            }
            .lf-ap-toggle-btn {
                display: inline-flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                padding: 6px 9px;
                border-radius: 10px;
                border: 1px solid rgba(148, 163, 184, 0.30);
                background: rgba(148, 163, 184, 0.08);
                color: inherit;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                width: 100%;
                transition: all 0.14s ease;
            }
            .lf-ap-toggle-btn.active {
                background: rgba(79, 70, 229, 0.14);
                border-color: var(--lf-studio-accent);
                color: var(--lf-studio-accent);
            }
            html.dark .lf-ap-toggle-btn.active {
                color: #c7d2fe;
            }
            .lf-ap-chip-row {
                display: flex;
                flex-wrap: wrap;
                gap: 5px;
            }
            .lf-ap-chip {
                padding: 5px 9px;
                border-radius: 9px;
                border: 1px solid rgba(148, 163, 184, 0.30);
                background: rgba(148, 163, 184, 0.08);
                color: inherit;
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.14s ease;
            }
            .lf-ap-chip.active {
                background: var(--lf-studio-accent);
                border-color: var(--lf-studio-accent);
                color: #ffffff;
            }
            .lf-ap-color-box {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
                padding: 6px;
                border-radius: 10px;
                border: 1px solid rgba(148, 163, 184, 0.28);
                background: rgba(148, 163, 184, 0.06);
                font-size: 10.5px;
                font-weight: 700;
                flex: 1;
            }
            .lf-ap-color-box input[type="color"] {
                width: 30px;
                height: 24px;
                border: none;
                background: transparent;
                cursor: pointer;
                padding: 0;
            }

            /* =================================================================
               TABLET & PHONE RESPONSIVE PARITY (MATCHES DESKTOP STUDIO DESIGN)
               ================================================================= */
            #lfStudioSidebarBackdrop {
                display: none;
                position: fixed;
                inset: 0;
                z-index: 2147483440;
                background: rgba(2, 6, 23, 0.45);
                backdrop-filter: blur(2px);
                -webkit-backdrop-filter: blur(2px);
            }
            #lfStudioSidebarBackdrop.open {
                display: block;
            }

            /* Respect safe-area notches on iPhone / iPad */
            #lfStudioShell {
                margin-top: max(8px, env(safe-area-inset-top));
            }
            #lfStudioZenPill {
                top: max(10px, env(safe-area-inset-top));
                right: max(12px, env(safe-area-inset-right));
            }

            /* 1. ALL Tablets (Portrait & Landscape) & Phones (<= 1180px):
               Crisp 2-Row Unified Command Bar so Controls, Aa, Search, Settings & Bible picker are NEVER pushed off-screen! */
            @media (max-width: 1180px) {
                #lfStudioShell {
                    margin: max(6px, env(safe-area-inset-top)) 8px 0 8px;
                    border-radius: 14px;
                }
                #lfStudioCommandBar {
                    flex-wrap: wrap !important;
                    overflow-x: visible !important;
                    gap: 6px;
                    padding: 6px 8px;
                }
                #lfStudioCommandBar .lf-st-left {
                    order: 1;
                    gap: 5px;
                }
                #lfStudioCommandBar .lf-st-right {
                    order: 2;
                    margin-left: auto;
                    gap: 4px;
                }
                #lfStudioCommandBar .lf-st-nav {
                    order: 3;
                    flex: 1 0 100%;
                    width: 100%;
                    justify-content: space-between;
                    gap: 5px;
                    padding-top: 6px;
                    border-top: 1px solid var(--lf-studio-border);
                }
                #lfStudioCommandBar .lf-st-brand-text {
                    display: none !important;
                }
                #lfStudioBookSelect {
                    flex: 1 1 auto;
                    min-width: 110px;
                    max-width: none !important;
                }
                #lfStudioChapSelect {
                    width: auto !important;
                    min-width: 82px !important;
                    flex-shrink: 0;
                }
                #lfStudioDrawer {
                    max-height: 56dvh;
                    padding: 8px 10px 6px 10px;
                    -webkit-overflow-scrolling: touch;
                }
                html.lf-studio-active #lfLxxDrawer {
                    max-width: 100vw !important;
                }
            }

            /* 2. Portrait Tablets & Phones (<= 900px): Hide secondary labels on Row 1 & use slide-over Tools Drawer */
            @media (max-width: 900px) {
                #lfStudioCommandBar .lf-st-hide-sm {
                    display: none !important;
                }
                html.lf-studio-active #toolsSidebar:not(.sidebar-collapsed) {
                    position: fixed !important;
                    top: 0 !important;
                    bottom: 0 !important;
                    left: 0 !important;
                    width: min(300px, 84vw) !important;
                    max-width: 84vw !important;
                    margin: 0 !important;
                    border-radius: 0 18px 18px 0 !important;
                    z-index: 2147483450 !important;
                    box-shadow: 12px 0 36px rgba(2, 6, 23, 0.42) !important;
                    padding-top: max(16px, env(safe-area-inset-top)) !important;
                    padding-bottom: max(16px, env(safe-area-inset-bottom)) !important;
                }
            }

            /* Keep "Controls" label visible on tablets (641px–900px) so it is unmistakable */
            @media (max-width: 900px) and (min-width: 641px) {
                #lfStudioCommandBar #lfStudioDrawerToggleBtn .lf-st-hide-sm {
                    display: inline !important;
                }
            }

            /* 3. Phone Specific Polish (<= 640px) */
            @media (max-width: 640px) {
                #lfStudioShell {
                    margin: max(5px, env(safe-area-inset-top)) 6px 0 6px;
                    border-radius: 13px;
                }
                #lfStudioCommandBar {
                    padding: 5px 6px;
                    gap: 5px;
                }
                #lfStudioCommandBar .lf-st-brand,
                #lfStudioCommandBar #lfStudioWidthToggleBtn,
                #lfStudioCommandBar .lf-st-divider {
                    display: none !important;
                }
                #lfStudioCommandBar .lf-st-btn {
                    height: 32px;
                    padding: 0 7px;
                    font-size: 11.5px;
                    border-radius: 9px;
                }
                #lfStudioCommandBar .lf-st-btn-icon {
                    width: 30px;
                    padding: 0;
                }
                #lfStudioCommandBar .lf-st-seg button {
                    height: 26px;
                    padding: 0 7px;
                    font-size: 11px;
                }
                #lfStudioCommandBar .lf-st-select {
                    height: 32px;
                    font-size: 12px;
                    padding: 0 6px;
                }
                #lfStudioBookSelect {
                    min-width: 78px;
                }
                #lfStudioChapSelect {
                    width: auto !important;
                    min-width: 68px !important;
                }
                #lfStudioPrevBook,
                #lfStudioNextBook {
                    width: 26px !important;
                }
                #lfStudioPrevChap,
                #lfStudioNextChap {
                    width: 26px !important;
                }

                /* Reclaim full phone reading & Thought Flow canvas width (matching Desktop polish) */
                html.lf-studio-active body > div.flex-1.flex.overflow-hidden {
                    padding: 6px 6px max(8px, env(safe-area-inset-bottom)) 6px !important;
                    gap: 6px !important;
                }
                html.lf-studio-active main {
                    padding-right: 0 !important;
                }
                html.lf-studio-active #wordProcessorPane,
                html.lf-studio-active.lf-touch-device #wordProcessorPane {
                    max-width: 100% !important;
                    width: 100% !important;
                    margin-left: 0 !important;
                    margin-right: 0 !important;
                    padding: 14px 12px 24px 12px !important;
                    border-radius: 14px !important;
                }

                /* Bottom-sheet Aa Reading & Theme Studio popover on Phone */
                #lfStudioAppearancePopover {
                    top: auto !important;
                    left: 8px !important;
                    right: 8px !important;
                    bottom: max(8px, env(safe-area-inset-bottom)) !important;
                    width: auto !important;
                    max-height: 82dvh !important;
                    border-radius: 20px !important;
                    -webkit-overflow-scrolling: touch;
                }
                #lfStudioAppearancePopover .lf-ap-toggle-btn,
                #lfStudioAppearancePopover .lf-ap-skin-card,
                #lfStudioAppearancePopover .lf-ap-chip {
                    min-height: 34px;
                }

                /* Keep Research Mode split clean on narrow phone screens without blocking Portrait bottom-sheet Tall/drag resize */
                html.lf-studio-active:not(.lf-portrait-split-bottom) #parallelOriginalPane:not(.hidden) {
                    max-height: 44dvh !important;
                    min-height: 200px !important;
                }
            }

            /* Ultra-narrow phones (< 400px): keep Row 1 comfortably inside screen */
            @media (max-width: 399px) {
                #lfStudioCommandBar .lf-st-seg button {
                    padding: 0 6px;
                    font-size: 10.5px;
                }
                #lfStudioCommandBar .lf-st-btn-icon {
                    width: 28px;
                }
                #lfStudioCommandBar .lf-st-btn {
                    padding: 0 6px;
                }
            }
        `;
        document.head.appendChild(st);
    }

    /* =========================================================================
       3. APPLY SKIN, TYPOGRAPHY, READING LAYOUT & CHROME STATE
       ========================================================================= */
    function resolveEffectiveFontStack() {
        const custom = String(studioPrefs.customFontName || '').trim();
        if (custom) {
            const safe = custom.replace(/["';{}<>]/g, '');
            const fallback = (studioPrefs.fontPreset === 'system-ui' || studioPrefs.fontPreset === 'inter')
                ? 'system-ui, -apple-system, sans-serif'
                : 'Georgia, serif';
            return `"${safe}", ${fallback}`;
        }
        const preset = FONT_PRESETS[studioPrefs.fontPreset] || FONT_PRESETS['system-serif'];
        return preset.stack;
    }

    function applyAllStudioVisuals() {
        ensureStudioStyles();
        const html = document.documentElement;
        html.classList.add('lf-studio-active');

        const skin = STUDIO_SKINS[studioPrefs.skin] || STUDIO_SKINS.frosted;
        const effectiveSurface = (studioPrefs.surface && studioPrefs.surface !== 'auto') ? studioPrefs.surface : skin.surface;

        // Sync dark mode class with chosen skin
        html.classList.toggle('dark', Boolean(skin.isDark));
        try { localStorage.setItem('lexflow_theme_v2', skin.isDark ? 'dark' : 'light'); } catch (e) {}
        const themeIcon = document.getElementById('themeIcon');
        if (themeIcon) {
            themeIcon.className = skin.isDark
                ? 'fa-solid fa-moon text-indigo-400 w-4 text-center'
                : 'fa-solid fa-sun text-amber-500 w-4 text-center';
        }

        html.classList.toggle('lf-surface-matte', effectiveSurface === 'matte');
        html.classList.toggle('lf-surface-paper', effectiveSurface === 'paper');

        const pageBg = studioPrefs.customBg || skin.pageBg;
        const appBg = studioPrefs.customBg ? studioPrefs.customBg : skin.appBg;
        const ink = studioPrefs.customInk || skin.ink;
        const accent = studioPrefs.customAccent || skin.accent;
        const useGlassBackdrop = effectiveSurface === 'glass' && !html.classList.contains('lf-tablet-turbo');
        const blurVal = useGlassBackdrop ? '16px' : '0px';
        const backdropVal = useGlassBackdrop ? 'blur(16px)' : 'none';

        html.style.setProperty('--lf-studio-app-bg', appBg);
        html.style.setProperty('--lf-studio-page-bg', pageBg);
        html.style.setProperty('--lf-studio-bar-bg', studioPrefs.customBg ? studioPrefs.customBg : skin.barBg);
        html.style.setProperty('--lf-studio-ink', ink);
        html.style.setProperty('--lf-studio-muted', skin.muted);
        html.style.setProperty('--lf-studio-heading', studioPrefs.customAccent || skin.heading);
        html.style.setProperty('--lf-studio-accent', accent);
        html.style.setProperty('--lf-studio-vnum', skin.vnum);
        html.style.setProperty('--lf-studio-border', skin.border);
        html.style.setProperty('--lf-studio-blur', blurVal);
        html.style.setProperty('--lf-studio-backdrop', backdropVal);

        html.style.setProperty('--lf-studio-font', resolveEffectiveFontStack());
        const lxxSizePx = Math.max(12, Math.min(34, Number(studioPrefs.lxxFontSizePx) || 18));
        studioPrefs.lxxFontSizePx = lxxSizePx;
        html.style.setProperty('--lf-studio-font-size', `${Math.max(14, Math.min(28, Number(studioPrefs.fontSizePx) || 19))}px`);
        html.style.setProperty('--lf-lxx-font-size', `${lxxSizePx}px`);
        html.style.setProperty('--lf-lxx-scale', (lxxSizePx / 18).toFixed(3));
        html.style.setProperty('--lf-studio-line-height', String(Math.max(1.35, Math.min(2.3, Number(studioPrefs.lineHeight) || 1.75))));
        const lxxValEl = document.getElementById('lfLxxFontSizeVal');
        if (lxxValEl) lxxValEl.textContent = `${lxxSizePx}px`;
        const useCustomW = studioPrefs.readingWidth === 'custom' && Number(studioPrefs.customWidthPx) >= 560;
        const resolvedMaxW = useCustomW
            ? `${Math.round(Number(studioPrefs.customWidthPx))}px`
            : (WIDTH_PRESETS[studioPrefs.readingWidth] || WIDTH_PRESETS.balanced);
        html.style.setProperty('--lf-studio-max-width', resolvedMaxW);
        html.classList.toggle('lf-flow-auto-expand', studioPrefs.flowAutoExpand !== false);
        html.classList.toggle('lf-width-full', studioPrefs.readingWidth === 'full');
        updateStudioWidthToggleBtnUI();

        // Reading layout & heading visibility classes
        html.classList.toggle('lf-layout-paragraph', studioPrefs.readingLayout === 'paragraph');
        html.classList.toggle('lf-hide-section-headings', !studioPrefs.showSectionHeadings);
        html.classList.toggle('lf-hide-chapter-headings', !studioPrefs.showChapterHeadings);
        html.classList.toggle('lf-hide-verse-nums', !studioPrefs.showVerseNumbers);

        // Chrome state: compact | expanded | zen
        html.classList.toggle('lf-studio-expanded', studioPrefs.chromeState === 'expanded');
        html.classList.toggle('lf-studio-zen', studioPrefs.chromeState === 'zen');

        // Update drawer toggle button label/arrow
        const drawerBtn = document.getElementById('lfStudioDrawerToggleBtn');
        if (drawerBtn) {
            const isExp = studioPrefs.chromeState === 'expanded';
            drawerBtn.classList.toggle('active', isExp);
            drawerBtn.innerHTML = isExp
                ? '<i class="fa-solid fa-sliders text-[11px]"></i><span class="lf-st-hide-sm">Controls</span><i class="fa-solid fa-chevron-up text-[9px]"></i>'
                : '<i class="fa-solid fa-sliders text-[11px]"></i><span class="lf-st-hide-sm">Controls</span><i class="fa-solid fa-chevron-down text-[9px]"></i>';
        }

        if (typeof window.updateSettingsModalBadges === 'function') {
            try { window.updateSettingsModalBadges(); } catch (e) {}
        }
        setTimeout(() => {
            if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        }, 60);
        setTimeout(() => {
            if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        }, 240);
    }

    function setChromeState(nextState) {
        studioPrefs.chromeState = nextState;
        saveStudioPrefs(false);
        applyAllStudioVisuals();
        syncStudioNavLabels();
    }

    /* =========================================================================
       4. UNIFIED COMMAND BAR + COLLAPSIBLE DRAWER + ZEN PILL
       ========================================================================= */
    function buildBooksOptionsHtml() {
        let html = '';
        for (let i = 1; i <= 66; i++) {
            html += `<option value="${i}">${BOOK_NAMES_66[i]}</option>`;
        }
        return html;
    }

    function buildStudioChromeDOM() {
        ensureStudioStyles();

        if (!document.getElementById('lfStudioShell')) {
            const shell = document.createElement('div');
            shell.id = 'lfStudioShell';
            shell.className = 'print:hidden select-none';
            shell.innerHTML = `
                <div id="lfStudioCommandBar">
                    <div class="lf-st-group lf-st-left">
                        <button type="button" id="lfStudioToolsBtn" class="lf-st-btn" title="Open Tools Sidebar">
                            <i class="fa-solid fa-bars-staggered" style="color:var(--lf-studio-accent);"></i>
                            <span class="lf-st-hide-sm">Tools</span>
                        </button>
                        <div class="lf-st-brand" style="display:inline-flex;align-items:center;gap:6px;padding:0 2px;">
                            <img src="./lexflow-icon.png" alt="LexFlow" style="width:22px;height:22px;border-radius:6px;object-fit:cover;">
                            <span class="lf-st-brand-text lf-st-hide-sm" style="font-family:Inter,system-ui,sans-serif;font-weight:800;font-size:14px;letter-spacing:-0.02em;color:var(--lf-studio-ink);">LexFlow</span>
                        </div>
                        <div class="lf-st-seg" id="lfStudioModeSeg" role="tablist" aria-label="Workspace Mode">
                            <button type="button" data-st-mode="read" class="active" title="Clean Scripture Reading Mode"><i class="fa-solid fa-book-open text-[10px]"></i><span>Read</span></button>
                            <button type="button" data-st-mode="flow" title="Thought Flow Indentation Mode"><i class="fa-solid fa-diagram-project text-[10px]"></i><span>Flow</span></button>
                            <button type="button" data-st-mode="diagram" title="Standalone Reed-Kellogg Phrase &amp; Syntax Diagram Studio"><i class="fa-solid fa-sitemap text-[10px]"></i><span>Diagram</span></button>
                            <button type="button" data-st-mode="study" title="Guided Inductive Bible Study Studio (Observation · Context · Interpretation · Application)"><i class="fa-solid fa-graduation-cap text-[10px]"></i><span>Study</span></button>
                            <button type="button" data-st-mode="research" title="Side-by-Side Original Language Research Mode"><i class="fa-solid fa-microscope text-[10px]"></i><span class="lf-st-hide-sm">Research</span></button>
                        </div>
                    </div>

                    <div class="lf-st-group lf-st-nav">
                        <button type="button" id="lfStudioPrevBook" class="lf-st-btn lf-st-btn-icon" title="Previous Book">&laquo;</button>
                        <select id="lfStudioBookSelect" class="lf-st-select" style="max-width:136px;" title="Jump to any of the 66 books">${buildBooksOptionsHtml()}</select>
                        <button type="button" id="lfStudioNextBook" class="lf-st-btn lf-st-btn-icon" title="Next Book">&raquo;</button>
                        <span class="lf-st-divider"></span>
                        <button type="button" id="lfStudioPrevChap" class="lf-st-btn lf-st-btn-icon" title="Previous Chapter">&larr;</button>
                        <select id="lfStudioChapSelect" class="lf-st-select" style="width:68px;" title="Jump to Chapter"><option value="1">Ch 1</option></select>
                        <button type="button" id="lfStudioNextChap" class="lf-st-btn lf-st-btn-icon" title="Next Chapter">&rarr;</button>
                        <span class="lf-st-divider"></span>
                        <button type="button" id="lfStudioBibleBtn" class="lf-st-btn" title="Choose Bible Version (Drag ⋮⋮ to set Preferred)">
                            <span id="lfStudioBibleStar" style="color:#f59e0b;font-size:11px;">★</span>
                            <span id="lfStudioBibleLabel">BSB</span>
                            <i class="fa-solid fa-chevron-down text-[9px] opacity-70"></i>
                        </button>
                    </div>

                    <div class="lf-st-group lf-st-right">
                        <button type="button" id="lfStudioSearchBtn" class="lf-st-btn lf-st-btn-icon" title="Search Scripture &amp; Syntax (44 Recipes)">
                            <i class="fa-solid fa-magnifying-glass text-[12px]" style="color:var(--lf-studio-accent);"></i>
                        </button>
                        <button type="button" id="lfStudioWidthToggleBtn" class="lf-st-btn lf-st-btn-icon" title="Expand or fit page borders (also drag the left/right edges of the page)">
                            <i class="fa-solid fa-left-right text-[11px]"></i>
                        </button>
                        <button type="button" id="lfStudioAppearanceBtn" class="lf-st-btn" title="Reading Layout (Verse/Paragraph, Headings), Theme Skins &amp; System Font">
                            <span style="font-family:Georgia,serif;font-weight:800;font-size:13px;">Aa</span>
                        </button>
                        <button type="button" id="lfStudioSettingsBtn" class="lf-st-btn lf-st-btn-icon" title="Account, Projects &amp; Settings">
                            <i class="fa-solid fa-gear text-[12px]"></i>
                        </button>
                        <button type="button" id="lfStudioDrawerToggleBtn" class="lf-st-btn" title="Expand or collapse all study controls in one area">
                            <i class="fa-solid fa-sliders text-[11px]"></i>
                            <span class="lf-st-hide-sm">Controls</span>
                            <i class="fa-solid fa-chevron-down text-[9px]"></i>
                        </button>
                        <button type="button" id="lfStudioZenBtn" class="lf-st-btn lf-st-btn-icon" title="Hide top bar completely for distraction-free reading (Ctrl/Cmd + \\)">
                            <i class="fa-solid fa-chevron-up text-[11px]"></i>
                        </button>
                    </div>
                </div>
                <div id="lfStudioDrawer">
                    <button type="button" id="lfStudioDrawerCloseHandle" title="Collapse controls bar">
                        <i class="fa-solid fa-chevron-up text-[10px]"></i>
                        <span>Hide Controls</span>
                    </button>
                </div>
            `;
            document.body.insertBefore(shell, document.body.firstChild);

            // Bind Command Bar actions
            shell.querySelector('#lfStudioToolsBtn').addEventListener('click', () => {
                if (typeof window.toggleToolsSidebar === 'function') window.toggleToolsSidebar();
            });
            shell.querySelectorAll('#lfStudioModeSeg button').forEach((btn) => {
                btn.addEventListener('click', () => switchWorkspaceModeFromStudio(btn.dataset.stMode));
            });
            shell.querySelector('#lfStudioPrevBook').addEventListener('click', () => stepBookViaStudio(-1));
            shell.querySelector('#lfStudioNextBook').addEventListener('click', () => stepBookViaStudio(1));
            shell.querySelector('#lfStudioBookSelect').addEventListener('change', (e) => {
                const b = parseInt(e.target.value, 10) || 1;
                if (typeof window.switchToBibleBook === 'function') window.switchToBibleBook(b, 1, 1);
            });
            shell.querySelector('#lfStudioPrevChap').addEventListener('click', () => stepChapterViaStudio(-1));
            shell.querySelector('#lfStudioNextChap').addEventListener('click', () => stepChapterViaStudio(1));
            shell.querySelector('#lfStudioChapSelect').addEventListener('change', (e) => {
                const c = parseInt(e.target.value, 10) || 1;
                const b = window.currentRenderedBookNum || parseInt(shell.querySelector('#lfStudioBookSelect').value, 10) || 1;
                if (typeof window.scrollToPassageInDocument === 'function') {
                    window.scrollToPassageInDocument({ bookNum: b, chapter: c, startVerse: 1, endVerse: 1 }, false);
                }
            });
            shell.querySelector('#lfStudioBibleBtn').addEventListener('click', (e) => {
                if (typeof window.togglePreferredBiblePickerMenu === 'function') {
                    window.togglePreferredBiblePickerMenu(e);
                }
            });
            shell.querySelector('#lfStudioSearchBtn').addEventListener('click', () => {
                if (typeof window.openGrammarSearchModal === 'function') window.openGrammarSearchModal();
            });
            shell.querySelector('#lfStudioWidthToggleBtn').addEventListener('click', () => {
                toggleQuickExpandWidth();
            });
            shell.querySelector('#lfStudioAppearanceBtn').addEventListener('click', (e) => {
                e.stopPropagation();
                toggleAppearancePopover();
            });
            shell.querySelector('#lfStudioSettingsBtn').addEventListener('click', () => {
                if (typeof window.openSettingsModal === 'function') window.openSettingsModal();
            });
            shell.querySelector('#lfStudioDrawerToggleBtn').addEventListener('click', () => {
                setChromeState(studioPrefs.chromeState === 'expanded' ? 'compact' : 'expanded');
            });
            shell.querySelector('#lfStudioZenBtn').addEventListener('click', () => {
                setChromeState('zen');
            });
            shell.querySelector('#lfStudioDrawerCloseHandle').addEventListener('click', () => {
                setChromeState('compact');
            });
        }

        // Zen Restore Floating Pill
        if (!document.getElementById('lfStudioZenPill')) {
            const pill = document.createElement('div');
            pill.id = 'lfStudioZenPill';
            pill.className = 'print:hidden select-none';
            pill.innerHTML = `
                <button type="button" id="lfZenRestoreCompactBtn" title="Show slim top bar">
                    <i class="fa-solid fa-bars text-[10px]"></i>
                    <span id="lfZenRefLabel">Genesis 1</span>
                </button>
                <span style="width:1px;height:14px;background:var(--lf-studio-border);"></span>
                <button type="button" id="lfZenOpenAaBtn" title="Reading Layout, Skins &amp; Fonts">Aa</button>
                <button type="button" id="lfZenExpandDrawerBtn" title="Expand all controls">
                    <i class="fa-solid fa-chevron-down text-[10px]"></i>
                </button>
            `;
            document.body.appendChild(pill);
            pill.querySelector('#lfZenRestoreCompactBtn').addEventListener('click', () => setChromeState('compact'));
            pill.querySelector('#lfZenOpenAaBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleAppearancePopover(); });
            pill.querySelector('#lfZenExpandDrawerBtn').addEventListener('click', () => setChromeState('expanded'));
        }
    }

    function dockLegacyToolbarsIntoUnifiedDrawer() {
        const drawer = document.getElementById('lfStudioDrawer');
        const closeHandle = document.getElementById('lfStudioDrawerCloseHandle');
        if (!drawer || !closeHandle) return;

        // 1. Move <header> into unified drawer
        const header = document.querySelector('body > header');
        if (header && header.parentElement !== drawer) {
            drawer.insertBefore(header, closeHandle);
        }

        // 2. Move Thought Flow Document toolbar card into unified drawer (strictly match the Thought Flow bar, never reading plan banners!)
        const tfToolbar = document.getElementById('thoughtFlowToolbarCard')
            || Array.from(document.querySelectorAll('#wordProcessorPane > .sticky')).find((el) => el.querySelector('#toggleTextFlowCheckbox'));
        if (tfToolbar && tfToolbar.parentElement !== drawer) {
            tfToolbar.classList.add('lf-docked-flow-bar');
            tfToolbar.classList.remove('sticky', 'top-0', 'mb-6');
            drawer.insertBefore(tfToolbar, closeHandle);
        }

        // 3. Move Power Study Quick Bar into unified drawer
        const powerBar = document.getElementById('lfPowerQuickBar');
        if (powerBar && powerBar.parentElement !== drawer) {
            powerBar.classList.remove('sticky', 'mb-4');
            powerBar.style.top = '';
            drawer.insertBefore(powerBar, closeHandle);
        }

        // 4. Dock floating Tagged LXX & Flowchart pills into the unified Controls drawer so they never cover Scripture at bottom-right
        const dockTargetRow = document.getElementById('lfPowerBarLeft')
            || drawer.querySelector(':scope > #lfPowerQuickBar')
            || drawer.querySelector(':scope > .lf-docked-flow-bar')
            || drawer;
        ['lfLxxOpenBtn', 'lfFlowOpenBtn'].forEach((btnId) => {
            const floatBtn = document.getElementById(btnId);
            if (floatBtn && !drawer.contains(floatBtn)) {
                floatBtn.style.position = 'static';
                floatBtn.style.top = 'auto';
                floatBtn.style.right = 'auto';
                floatBtn.style.bottom = 'auto';
                floatBtn.style.left = 'auto';
                if (dockTargetRow === drawer) {
                    drawer.insertBefore(floatBtn, closeHandle);
                } else {
                    dockTargetRow.appendChild(floatBtn);
                }
            }
        });

        // Ensure proper visual order inside drawer: header -> flow toolbar -> power bar -> close handle
        const hEl = drawer.querySelector(':scope > header');
        const tfEl = drawer.querySelector(':scope > #thoughtFlowToolbarCard, :scope > .lf-docked-flow-bar');
        const pbEl = drawer.querySelector(':scope > #lfPowerQuickBar');
        if (hEl) drawer.insertBefore(hEl, closeHandle);
        if (tfEl) drawer.insertBefore(tfEl, closeHandle);
        if (pbEl) drawer.insertBefore(pbEl, closeHandle);
    }

    function switchWorkspaceModeFromStudio(mode) {
        if (mode === 'diagram') {
            if (typeof window.isLexFlowStudyModeOpen === 'function' && window.isLexFlowStudyModeOpen() && typeof window.closeLexFlowStudyMode === 'function') {
                window.closeLexFlowStudyMode();
            }
            if (typeof window.openLexFlowDiagramMode === 'function') {
                window.openLexFlowDiagramMode();
            }
            setTimeout(syncStudioModeSegment, 40);
            return;
        }
        if (mode === 'study') {
            if (typeof window.isLexFlowDiagramModeOpen === 'function' && window.isLexFlowDiagramModeOpen() && typeof window.closeLexFlowDiagramMode === 'function') {
                window.closeLexFlowDiagramMode();
            }
            if (typeof window.openLexFlowStudyMode === 'function') {
                window.openLexFlowStudyMode();
            }
            setTimeout(syncStudioModeSegment, 40);
            return;
        }
        if (typeof window.isLexFlowDiagramModeOpen === 'function' && window.isLexFlowDiagramModeOpen() && typeof window.closeLexFlowDiagramMode === 'function') {
            window.closeLexFlowDiagramMode();
        }
        if (typeof window.isLexFlowStudyModeOpen === 'function' && window.isLexFlowStudyModeOpen() && typeof window.closeLexFlowStudyMode === 'function') {
            window.closeLexFlowStudyMode();
        }
        // Prefer clicking LexFlow's native mode pill so all modules (phase1, tablet-mode) stay 100% synced
        const nativePill = document.querySelector(`.lf-mode-pill[data-mode="${mode}"], [data-mode="${mode}"]`);
        if (nativePill && !nativePill.closest('#lfStudioModeSeg')) {
            nativePill.click();
            setTimeout(syncStudioModeSegment, 40);
            return;
        }
        if (mode === 'read') {
            if (typeof window.toggleTextFlowVisibility === 'function') window.toggleTextFlowVisibility(false);
            if (typeof window.toggleParallelOriginalPane === 'function') window.toggleParallelOriginalPane(false);
        } else if (mode === 'flow') {
            if (typeof window.toggleTextFlowVisibility === 'function') window.toggleTextFlowVisibility(true);
        } else if (mode === 'research') {
            if (typeof window.toggleTextFlowVisibility === 'function') window.toggleTextFlowVisibility(false);
            if (typeof window.toggleParallelOriginalPane === 'function') window.toggleParallelOriginalPane(true);
        }
        setTimeout(syncStudioModeSegment, 40);
    }

    function syncStudioModeSegment() {
        const seg = document.getElementById('lfStudioModeSeg');
        if (!seg) return;
        const isDiagram = typeof window.isLexFlowDiagramModeOpen === 'function' && window.isLexFlowDiagramModeOpen();
        const isStudy = typeof window.isLexFlowStudyModeOpen === 'function' && window.isLexFlowStudyModeOpen();
        const isFlow = !document.body.classList.contains('hide-text-flow');
        const parPane = document.getElementById('parallelOriginalPane');
        const isResearch = Boolean(parPane && !parPane.classList.contains('hidden')) && !isFlow;
        const activeMode = isDiagram ? 'diagram' : (isStudy ? 'study' : (isFlow ? 'flow' : (isResearch ? 'research' : 'read')));
        seg.querySelectorAll('button').forEach((b) => {
            b.classList.toggle('active', b.dataset.stMode === activeMode);
        });
    }
    window.syncLexFlowStudioModeSegment = syncStudioModeSegment;

    function stepBookViaStudio(delta) {
        if (typeof window.stepRenderedBibleBook === 'function') {
            window.stepRenderedBibleBook(delta);
        } else {
            const cur = window.currentRenderedBookNum || 1;
            const next = Math.max(1, Math.min(66, cur + delta));
            if (typeof window.switchToBibleBook === 'function') window.switchToBibleBook(next, 1, 1);
        }
    }

    function stepChapterViaStudio(delta) {
        const sel = document.getElementById('lfStudioChapSelect');
        if (!sel || !sel.options.length) return;
        const nextIdx = sel.selectedIndex + delta;
        if (nextIdx < 0) {
            stepBookViaStudio(-1);
            return;
        }
        if (nextIdx >= sel.options.length) {
            stepBookViaStudio(1);
            return;
        }
        const targetChap = parseInt(sel.options[nextIdx].value, 10) || 1;
        const b = window.currentRenderedBookNum || 1;
        if (typeof window.scrollToPassageInDocument === 'function') {
            window.scrollToPassageInDocument({ bookNum: b, chapter: targetChap, startVerse: 1, endVerse: 1 }, false);
        }
    }

    function syncStudioChapterSelectOptions() {
        const sel = document.getElementById('lfStudioChapSelect');
        const ed = document.getElementById('flowEditor');
        if (!sel || !ed) return;
        const banners = Array.from(ed.querySelectorAll('.lex-chapter-banner'));
        if (banners.length === 0) return;
        const chapNums = banners.map((b) => parseInt(b.dataset.chapterNum || '1', 10)).filter(Boolean);
        const key = chapNums.join(',');
        if (sel.dataset.chapKey !== key) {
            sel.dataset.chapKey = key;
            sel.innerHTML = chapNums.map((c) => `<option value="${c}">Ch ${c}</option>`).join('');
        }
    }

    function syncStudioNavLabels() {
        syncStudioChapterSelectOptions();
        const bookSel = document.getElementById('lfStudioBookSelect');
        const chapSel = document.getElementById('lfStudioChapSelect');
        const zenRef = document.getElementById('lfZenRefLabel');
        const bibleLbl = document.getElementById('lfStudioBibleLabel');
        const bibleStar = document.getElementById('lfStudioBibleStar');

        const topBlk = typeof window.findTopVisibleVerseBlock === 'function' ? window.findTopVisibleVerseBlock() : null;
        const bNum = (topBlk && parseInt(topBlk.dataset.bookNum, 10)) || window.currentRenderedBookNum || 1;
        const cNum = (topBlk && parseInt(topBlk.dataset.chapterNum, 10)) || 1;

        if (bookSel && bookSel.value !== String(bNum)) bookSel.value = String(bNum);
        if (chapSel && chapSel.querySelector(`option[value="${cNum}"]`)) chapSel.value = String(cNum);
        if (zenRef) zenRef.textContent = `${BOOK_NAMES_66[bNum] || 'Genesis'} ${cNum}`;

        const nativeSel = document.getElementById('otVersionSelect');
        const activeCode = (nativeSel && nativeSel.value) || 'BSB';
        if (bibleLbl) bibleLbl.textContent = activeCode;
        if (bibleStar && typeof window.getPreferredBibleVersion === 'function') {
            bibleStar.style.display = (activeCode === window.getPreferredBibleVersion()) ? 'inline' : 'none';
        }
        syncStudioModeSegment();
    }

    /* =========================================================================
       5. APPEARANCE, LAYOUT, SKINS & SYSTEM FONT STUDIO POPOVER
       ========================================================================= */
    function buildAppearancePopoverDOM() {
        if (document.getElementById('lfStudioAppearancePopover')) return;
        const pop = document.createElement('div');
        pop.id = 'lfStudioAppearancePopover';
        pop.className = 'print:hidden';
        pop.setAttribute('role', 'dialog');
        pop.setAttribute('aria-label', 'Reading Layout, Skins & Fonts');

        const skinsHtml = Object.values(STUDIO_SKINS).map((sk) => `
            <button type="button" class="lf-ap-skin-card" data-skin-id="${sk.id}">
                <span class="lf-ap-swatch" style="background:linear-gradient(135deg, ${sk.swatch[0]} 0%, ${sk.swatch[1]} 55%, ${sk.swatch[2]} 100%);"></span>
                <span>${sk.name}</span>
            </button>
        `).join('');

        const fontsHtml = Object.entries(FONT_PRESETS).map(([k, v]) => `
            <option value="${k}">${v.label}</option>
        `).join('');

        pop.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid rgba(148,163,184,0.22);">
                <div style="display:flex;align-items:center;gap:7px;">
                    <span style="width:26px;height:26px;border-radius:8px;background:var(--lf-studio-accent);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-family:Georgia,serif;font-weight:800;font-size:13px;">Aa</span>
                    <div>
                        <div style="font-weight:800;font-size:13px;line-height:1.15;">Reading &amp; Theme Studio</div>
                        <div style="font-size:10.5px;opacity:0.7;">Layout, Headings, Skins &amp; System Fonts</div>
                    </div>
                </div>
                <button type="button" id="lfApCloseBtn" style="border:none;background:transparent;color:inherit;font-size:16px;font-weight:800;cursor:pointer;padding:2px 6px;">&times;</button>
            </div>

            <!-- 1. Reading Layout & Visibility -->
            <div class="lf-ap-sec">
                <div class="lf-ap-title"><span>Reading Layout &amp; Headings</span></div>
                <div class="lf-ap-pill-grid" style="margin-bottom:7px;">
                    <button type="button" class="lf-ap-toggle-btn" data-ap-layout="verse">
                        <span><i class="fa-solid fa-list-ol mr-1.5"></i>Verse-by-Verse</span>
                        <i class="fa-solid fa-check text-[10px] lf-ap-chk"></i>
                    </button>
                    <button type="button" class="lf-ap-toggle-btn" data-ap-layout="paragraph">
                        <span><i class="fa-solid fa-align-left mr-1.5"></i>Paragraphs</span>
                        <i class="fa-solid fa-check text-[10px] lf-ap-chk"></i>
                    </button>
                </div>
                <div class="lf-ap-pill-grid">
                    <button type="button" id="lfApToggleSecHeadings" class="lf-ap-toggle-btn">
                        <span>Section Headings</span>
                        <span class="lf-ap-state text-[10px]">On</span>
                    </button>
                    <button type="button" id="lfApToggleChapHeadings" class="lf-ap-toggle-btn">
                        <span>Chapter Titles</span>
                        <span class="lf-ap-state text-[10px]">On</span>
                    </button>
                    <button type="button" id="lfApToggleVerseNums" class="lf-ap-toggle-btn">
                        <span>Verse Numbers</span>
                        <span class="lf-ap-state text-[10px]">On</span>
                    </button>
                    <button type="button" id="lfApToggleArrows" class="lf-ap-toggle-btn">
                        <span>Flow Arrows</span>
                        <span class="lf-ap-state text-[10px]">On</span>
                    </button>
                </div>
            </div>

            <!-- 2. Theme Skins (Templates) -->
            <div class="lf-ap-sec">
                <div class="lf-ap-title">
                    <span>Theme Skins</span>
                    <button type="button" id="lfApResetCustomColors" style="border:none;background:transparent;color:var(--lf-studio-accent);font-size:10.5px;font-weight:700;cursor:pointer;">Reset Custom</button>
                </div>
                <div class="lf-ap-pill-grid">${skinsHtml}</div>
                <div style="margin-top:8px;">
                    <div style="font-size:10.5px;font-weight:700;opacity:0.75;margin-bottom:5px;">Surface Material</div>
                    <div class="lf-ap-chip-row">
                        <button type="button" class="lf-ap-chip" data-ap-surface="auto">Skin Default</button>
                        <button type="button" class="lf-ap-chip" data-ap-surface="glass">Frosted Glass</button>
                        <button type="button" class="lf-ap-chip" data-ap-surface="matte">Clean Matte</button>
                        <button type="button" class="lf-ap-chip" data-ap-surface="paper">Soft Paper</button>
                    </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:8px;">
                    <label class="lf-ap-color-box">
                        <input type="color" id="lfApColorBg" value="#ffffff">
                        <span>Page Bg</span>
                    </label>
                    <label class="lf-ap-color-box">
                        <input type="color" id="lfApColorInk" value="#1e293b">
                        <span>Text Ink</span>
                    </label>
                    <label class="lf-ap-color-box">
                        <input type="color" id="lfApColorAccent" value="#4f46e5">
                        <span>Accent</span>
                    </label>
                </div>
            </div>

            <!-- 3. Typography & System Font -->
            <div class="lf-ap-sec">
                <div class="lf-ap-title"><span>Typography &amp; System Font</span></div>
                <div style="display:flex;gap:6px;margin-bottom:7px;">
                    <select id="lfApFontSelect" class="lf-st-select" style="flex:1;">${fontsHtml}</select>
                </div>
                <div style="display:flex;gap:5px;margin-bottom:9px;">
                    <input type="text" id="lfApCustomFontInput" placeholder="Or type any installed system font (e.g. Gentium Plus, SF Pro)..." style="flex:1;height:30px;padding:0 9px;border-radius:9px;border:1px solid rgba(148,163,184,0.35);background:rgba(148,163,184,0.08);color:inherit;font-size:11px;outline:none;">
                    <button type="button" id="lfApCustomFontApplyBtn" class="lf-st-btn" style="height:30px;padding:0 10px;font-size:11px;">Use</button>
                </div>

                <div class="lf-ap-row">
                    <span style="font-weight:700;">Text Size</span>
                    <div style="display:flex;align-items:center;gap:8px;flex:1;max-width:210px;">
                        <input type="range" id="lfApFontSizeRange" min="14" max="28" step="1" value="19" style="flex:1;accent-color:var(--lf-studio-accent);">
                        <span id="lfApFontSizeVal" style="font-family:monospace;font-weight:800;width:36px;text-align:right;">19px</span>
                    </div>
                </div>
                <div class="lf-ap-row">
                    <span style="font-weight:700;">LXX Greek Size</span>
                    <div style="display:flex;align-items:center;gap:8px;flex:1;max-width:210px;">
                        <input type="range" id="lfApLxxFontSizeRange" min="12" max="34" step="1" value="18" style="flex:1;accent-color:var(--lf-studio-accent);">
                        <span id="lfApLxxFontSizeVal" style="font-family:monospace;font-weight:800;width:36px;text-align:right;">18px</span>
                    </div>
                </div>
                <div class="lf-ap-row">
                    <span style="font-weight:700;">Line Spacing</span>
                    <div style="display:flex;align-items:center;gap:8px;flex:1;max-width:210px;">
                        <input type="range" id="lfApLineHeightRange" min="1.4" max="2.2" step="0.05" value="1.75" style="flex:1;accent-color:var(--lf-studio-accent);">
                        <span id="lfApLineHeightVal" style="font-family:monospace;font-weight:800;width:36px;text-align:right;">1.75</span>
                    </div>
                </div>
                <div class="lf-ap-row">
                    <span style="font-weight:700;">Page Width</span>
                    <div class="lf-ap-chip-row">
                        <button type="button" class="lf-ap-chip" data-ap-width="narrow">Narrow</button>
                        <button type="button" class="lf-ap-chip" data-ap-width="balanced">Balanced</button>
                        <button type="button" class="lf-ap-chip" data-ap-width="wide">Wide</button>
                        <button type="button" class="lf-ap-chip" data-ap-width="full">Full</button>
                    </div>
                </div>
                <div style="margin-top:4px;">
                    <button type="button" id="lfApToggleFlowAutoExpand" class="lf-ap-toggle-btn" title="Automatically expand borders to full width whenever Flow Mode is active to prevent line wrapping on deep indents">
                        <span><i class="fa-solid fa-left-right mr-1.5"></i>Auto-Expand Borders in Flow Mode</span>
                        <span class="lf-ap-state text-[10px]">On</span>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(pop);

        pop.addEventListener('click', (e) => e.stopPropagation());
        document.addEventListener('click', (e) => {
            if (!pop.classList.contains('open')) return;
            if (e.target && e.target.closest && e.target.closest('#lfStudioAppearancePopover, #lfStudioAppearanceBtn, #lfZenOpenAaBtn')) return;
            pop.classList.remove('open');
        });

        pop.querySelector('#lfApCloseBtn').addEventListener('click', () => pop.classList.remove('open'));

        // Layout buttons
        pop.querySelectorAll('[data-ap-layout]').forEach((btn) => {
            btn.addEventListener('click', () => {
                studioPrefs.readingLayout = btn.dataset.apLayout;
                saveStudioPrefs(true);
                applyAllStudioVisuals();
                hydrateVisibleChapterStructure();
                syncStudioPopoverInputs();
            });
        });

        // Visibility toggles
        pop.querySelector('#lfApToggleSecHeadings').addEventListener('click', () => {
            studioPrefs.showSectionHeadings = !studioPrefs.showSectionHeadings;
            saveStudioPrefs(true);
            applyAllStudioVisuals();
            if (studioPrefs.showSectionHeadings) hydrateVisibleChapterStructure();
            syncStudioPopoverInputs();
        });
        pop.querySelector('#lfApToggleChapHeadings').addEventListener('click', () => {
            studioPrefs.showChapterHeadings = !studioPrefs.showChapterHeadings;
            saveStudioPrefs(true);
            applyAllStudioVisuals();
            syncStudioPopoverInputs();
        });
        pop.querySelector('#lfApToggleVerseNums').addEventListener('click', () => {
            studioPrefs.showVerseNumbers = !studioPrefs.showVerseNumbers;
            saveStudioPrefs(true);
            applyAllStudioVisuals();
            syncStudioPopoverInputs();
        });
        pop.querySelector('#lfApToggleArrows').addEventListener('click', () => {
            if (typeof window.toggleSubordinationArrowsVisibility === 'function') {
                window.toggleSubordinationArrowsVisibility();
            }
            syncStudioPopoverInputs();
        });

        // Skins
        pop.querySelectorAll('[data-skin-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                studioPrefs.skin = btn.dataset.skinId;
                studioPrefs.customBg = '';
                studioPrefs.customInk = '';
                studioPrefs.customAccent = '';
                const sk = STUDIO_SKINS[studioPrefs.skin];
                if (sk && typeof window.setAppBorderColor === 'function') {
                    window.setAppBorderColor(sk.accent, false);
                }
                saveStudioPrefs(true);
                applyAllStudioVisuals();
                syncStudioPopoverInputs();
            });
        });

        pop.querySelector('#lfApResetCustomColors').addEventListener('click', () => {
            studioPrefs.customBg = '';
            studioPrefs.customInk = '';
            studioPrefs.customAccent = '';
            studioPrefs.surface = 'auto';
            studioPrefs.customFontName = '';
            saveStudioPrefs(true);
            applyAllStudioVisuals();
            syncStudioPopoverInputs();
        });

        // Surface chips
        pop.querySelectorAll('[data-ap-surface]').forEach((btn) => {
            btn.addEventListener('click', () => {
                studioPrefs.surface = btn.dataset.apSurface;
                saveStudioPrefs(true);
                applyAllStudioVisuals();
                syncStudioPopoverInputs();
            });
        });

        // Custom color pickers
        pop.querySelector('#lfApColorBg').addEventListener('input', (e) => {
            studioPrefs.customBg = e.target.value;
            applyAllStudioVisuals();
        });
        pop.querySelector('#lfApColorBg').addEventListener('change', () => saveStudioPrefs(true));

        pop.querySelector('#lfApColorInk').addEventListener('input', (e) => {
            studioPrefs.customInk = e.target.value;
            applyAllStudioVisuals();
        });
        pop.querySelector('#lfApColorInk').addEventListener('change', () => saveStudioPrefs(true));

        pop.querySelector('#lfApColorAccent').addEventListener('input', (e) => {
            studioPrefs.customAccent = e.target.value;
            if (typeof window.setAppBorderColor === 'function') {
                window.setAppBorderColor(e.target.value, false);
            }
            applyAllStudioVisuals();
        });
        pop.querySelector('#lfApColorAccent').addEventListener('change', () => saveStudioPrefs(true));

        // Typography
        pop.querySelector('#lfApFontSelect').addEventListener('change', (e) => {
            studioPrefs.fontPreset = e.target.value;
            studioPrefs.customFontName = '';
            saveStudioPrefs(true);
            applyAllStudioVisuals();
            syncStudioPopoverInputs();
        });
        const applyCustomFont = () => {
            const inp = pop.querySelector('#lfApCustomFontInput');
            studioPrefs.customFontName = (inp.value || '').trim();
            saveStudioPrefs(true);
            applyAllStudioVisuals();
            syncStudioPopoverInputs();
        };
        pop.querySelector('#lfApCustomFontApplyBtn').addEventListener('click', applyCustomFont);
        pop.querySelector('#lfApCustomFontInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); applyCustomFont(); }
        });

        pop.querySelector('#lfApFontSizeRange').addEventListener('input', (e) => {
            studioPrefs.fontSizePx = parseInt(e.target.value, 10) || 19;
            pop.querySelector('#lfApFontSizeVal').textContent = `${studioPrefs.fontSizePx}px`;
            applyAllStudioVisuals();
        });
        pop.querySelector('#lfApFontSizeRange').addEventListener('change', () => saveStudioPrefs(true));

        pop.querySelector('#lfApLxxFontSizeRange').addEventListener('input', (e) => {
            studioPrefs.lxxFontSizePx = Math.max(12, Math.min(34, parseInt(e.target.value, 10) || 18));
            pop.querySelector('#lfApLxxFontSizeVal').textContent = `${studioPrefs.lxxFontSizePx}px`;
            applyAllStudioVisuals();
        });
        pop.querySelector('#lfApLxxFontSizeRange').addEventListener('change', () => saveStudioPrefs(true));

        pop.querySelector('#lfApLineHeightRange').addEventListener('input', (e) => {
            studioPrefs.lineHeight = parseFloat(e.target.value) || 1.75;
            pop.querySelector('#lfApLineHeightVal').textContent = studioPrefs.lineHeight.toFixed(2);
            applyAllStudioVisuals();
        });
        pop.querySelector('#lfApLineHeightRange').addEventListener('change', () => saveStudioPrefs(true));

        pop.querySelectorAll('[data-ap-width]').forEach((btn) => {
            btn.addEventListener('click', () => {
                studioPrefs.readingWidth = btn.dataset.apWidth;
                studioPrefs.customWidthPx = 0;
                // If user manually picks a narrower width while in Flow Mode, disable auto-expand so their choice takes effect immediately
                if (!document.body.classList.contains('hide-text-flow') && btn.dataset.apWidth !== 'full') {
                    studioPrefs.flowAutoExpand = false;
                }
                saveStudioPrefs(true);
                applyAllStudioVisuals();
                syncStudioPopoverInputs();
            });
        });
        pop.querySelector('#lfApToggleFlowAutoExpand').addEventListener('click', () => {
            studioPrefs.flowAutoExpand = !(studioPrefs.flowAutoExpand !== false);
            saveStudioPrefs(true);
            applyAllStudioVisuals();
            syncStudioPopoverInputs();
        });

        syncStudioPopoverInputs();
    }

    function toggleAppearancePopover(forceOpen) {
        buildAppearancePopoverDOM();
        const pop = document.getElementById('lfStudioAppearancePopover');
        if (!pop) return;
        const willOpen = (typeof forceOpen === 'boolean') ? forceOpen : !pop.classList.contains('open');
        if (willOpen) {
            syncStudioPopoverInputs();
            pop.classList.add('open');
        } else {
            pop.classList.remove('open');
        }
    }
    window.toggleLexFlowAppearanceStudio = toggleAppearancePopover;

    function syncStudioPopoverInputs() {
        const pop = document.getElementById('lfStudioAppearancePopover');
        if (!pop) return;

        pop.querySelectorAll('[data-ap-layout]').forEach((b) => {
            const isAct = b.dataset.apLayout === studioPrefs.readingLayout;
            b.classList.toggle('active', isAct);
            const chk = b.querySelector('.lf-ap-chk');
            if (chk) chk.style.opacity = isAct ? '1' : '0.18';
        });

        const setTog = (id, on) => {
            const btn = pop.querySelector('#' + id);
            if (!btn) return;
            btn.classList.toggle('active', on);
            const sp = btn.querySelector('.lf-ap-state');
            if (sp) sp.textContent = on ? 'On' : 'Off';
        };
        setTog('lfApToggleSecHeadings', studioPrefs.showSectionHeadings);
        setTog('lfApToggleChapHeadings', studioPrefs.showChapterHeadings);
        setTog('lfApToggleVerseNums', studioPrefs.showVerseNumbers);
        setTog('lfApToggleArrows', !document.body.classList.contains('hide-sub-arrows'));
        setTog('lfApToggleFlowAutoExpand', studioPrefs.flowAutoExpand !== false);

        pop.querySelectorAll('[data-skin-id]').forEach((b) => {
            b.classList.toggle('active', b.dataset.skinId === studioPrefs.skin);
        });
        pop.querySelectorAll('[data-ap-surface]').forEach((b) => {
            b.classList.toggle('active', b.dataset.apSurface === (studioPrefs.surface || 'auto'));
        });
        pop.querySelectorAll('[data-ap-width]').forEach((b) => {
            b.classList.toggle('active', b.dataset.apWidth === (studioPrefs.readingWidth || 'balanced'));
        });

        const sk = STUDIO_SKINS[studioPrefs.skin] || STUDIO_SKINS.frosted;
        const toHex = (val, fallback) => (/^#[0-9a-fA-F]{6}$/.test(val || '') ? val : fallback);
        pop.querySelector('#lfApColorBg').value = toHex(studioPrefs.customBg || sk.pageBg, sk.isDark ? '#111827' : '#ffffff');
        pop.querySelector('#lfApColorInk').value = toHex(studioPrefs.customInk || sk.ink, sk.isDark ? '#f1f5f9' : '#1e293b');
        pop.querySelector('#lfApColorAccent').value = toHex(studioPrefs.customAccent || sk.accent, '#4f46e5');

        pop.querySelector('#lfApFontSelect').value = studioPrefs.fontPreset || 'system-serif';
        pop.querySelector('#lfApCustomFontInput').value = studioPrefs.customFontName || '';
        pop.querySelector('#lfApFontSizeRange').value = String(studioPrefs.fontSizePx || 19);
        pop.querySelector('#lfApFontSizeVal').textContent = `${studioPrefs.fontSizePx || 19}px`;
        const lxxPx = Math.max(12, Math.min(34, Number(studioPrefs.lxxFontSizePx) || 18));
        const lxxRangeEl = pop.querySelector('#lfApLxxFontSizeRange');
        const lxxValSp = pop.querySelector('#lfApLxxFontSizeVal');
        if (lxxRangeEl) lxxRangeEl.value = String(lxxPx);
        if (lxxValSp) lxxValSp.textContent = `${lxxPx}px`;
        pop.querySelector('#lfApLineHeightRange').value = String(studioPrefs.lineHeight || 1.75);
        pop.querySelector('#lfApLineHeightVal').textContent = Number(studioPrefs.lineHeight || 1.75).toFixed(2);
    }

    /* =========================================================================
       6. SECTION HEADINGS & PARAGRAPH BREAK HYDRATION (BSB PERICOPES + OFFLINE)
       ========================================================================= */
    function parseHelloAoChapterStructure(data) {
        const headings = {};
        const paras = new Set([1]);
        const items = data && data.chapter && Array.isArray(data.chapter.content) ? data.chapter.content : [];
        let pendingHeading = '';
        let pendingBreak = false;
        let lastVerseNum = 0;

        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (!it) continue;
            if (it.type === 'heading' || it.type === 'hebrew_subtitle') {
                const txt = Array.isArray(it.content)
                    ? it.content.map((p) => (typeof p === 'string' ? p : (p && p.text) || '')).join(' ').trim()
                    : String(it.text || '').trim();
                if (txt) {
                    pendingHeading = pendingHeading ? `${pendingHeading} — ${txt}` : txt;
                    pendingBreak = true;
                }
            } else if (it.type === 'line_break') {
                pendingBreak = true;
            } else if (it.type === 'verse') {
                const vNum = parseInt(it.number, 10);
                if (!vNum) continue;
                if (pendingHeading) {
                    headings[vNum] = pendingHeading;
                    paras.add(vNum);
                    pendingHeading = '';
                    pendingBreak = false;
                } else if (pendingBreak) {
                    paras.add(vNum);
                    pendingBreak = false;
                }
                // Check if this verse ends with a lineBreak inside its content array -> next verse starts a new paragraph
                if (Array.isArray(it.content) && it.content.some((p) => p && p.lineBreak)) {
                    pendingBreak = true;
                }
                lastVerseNum = vNum;
            }
        }

        // If a chapter returned zero paragraph breaks beyond v1, apply gentle natural grouping every 5 verses
        if (paras.size <= 1 && lastVerseNum > 6) {
            for (let v = 1; v <= lastVerseNum; v += 5) paras.add(v);
        }
        return { headings, paras: Array.from(paras) };
    }

    async function getChapterStructure(bookNum, chapNum) {
        const key = `${bookNum}_${chapNum}`;
        if (activeChapterStructCache.has(key)) return activeChapterStructCache.get(key);

        // 1. Check IndexedDB cache
        if (typeof window.getCachedFileData === 'function') {
            try {
                const cached = await window.getCachedFileData(`lf_chap_struct_v1_${key}`);
                if (cached && cached.headings && Array.isArray(cached.paras)) {
                    const obj = { headings: cached.headings, paras: new Set(cached.paras) };
                    activeChapterStructCache.set(key, obj);
                    return obj;
                }
            } catch (e) {}
        }

        // 2. Fetch Public Domain BSB chapter pericopes & paragraph breaks from HelloAO API
        const usfm = BOOK_USFM_CODES[bookNum];
        if (usfm && !structureFetchInFlight.has(key)) {
            structureFetchInFlight.add(key);
            try {
                const res = await fetch(`https://bible.helloao.org/api/BSB/${usfm}/${chapNum}.json`);
                if (res.ok) {
                    const json = await res.json();
                    const parsed = parseHelloAoChapterStructure(json);
                    if (typeof window.setCachedFileData === 'function') {
                        window.setCachedFileData(`lf_chap_struct_v1_${key}`, parsed).catch(() => {});
                    }
                    const obj = { headings: parsed.headings, paras: new Set(parsed.paras) };
                    activeChapterStructCache.set(key, obj);
                    structureFetchInFlight.delete(key);
                    return obj;
                }
            } catch (e) {}
            structureFetchInFlight.delete(key);
        }

        // 3. Offline fallback
        if (OFFLINE_STRUCTURE_FALLBACK[key]) {
            const fb = OFFLINE_STRUCTURE_FALLBACK[key];
            const obj = { headings: fb.headings, paras: new Set(fb.paras) };
            activeChapterStructCache.set(key, obj);
            return obj;
        }
        return { headings: {}, paras: new Set([1, 6, 11, 16, 21, 26, 31, 36, 41, 46]) };
    }

    function applyStructureToChapterDOM(bookNum, chapNum, structObj) {
        const ed = document.getElementById('flowEditor');
        if (!ed || !structObj) return;

        // Remove any prior UI-only headings/breaks for this chapter before re-inserting cleanly
        ed.querySelectorAll(`.lex-section-heading[data-book-num="${bookNum}"][data-chapter-num="${chapNum}"], .lex-para-break[data-book-num="${bookNum}"][data-chapter-num="${chapNum}"]`).forEach((n) => n.remove());

        const heads = Array.from(ed.querySelectorAll(
            `div[data-book-num="${bookNum}"][data-chapter-num="${chapNum}"][data-verse-head="true"]:not(.lex-chapter-banner)`
        ));
        if (heads.length === 0) return;

        heads.forEach((vEl, idx) => {
            const vNum = parseInt(vEl.dataset.verseNum || '0', 10);
            if (!vNum) return;
            const headingTxt = structObj.headings && structObj.headings[vNum];
            const isParaStart = structObj.paras && structObj.paras.has(vNum);

            if ((isParaStart || headingTxt) && idx > 0) {
                const brSpan = document.createElement('span');
                brSpan.className = headingTxt ? 'lex-para-break lf-has-heading' : 'lex-para-break';
                brSpan.setAttribute('contenteditable', 'false');
                brSpan.dataset.lfUiOnly = 'true';
                brSpan.dataset.bookNum = String(bookNum);
                brSpan.dataset.chapterNum = String(chapNum);
                brSpan.dataset.anchorVerse = String(vNum);
                ed.insertBefore(brSpan, vEl);
            }
            if (headingTxt) {
                const hDiv = document.createElement('div');
                hDiv.className = 'lex-section-heading';
                hDiv.setAttribute('contenteditable', 'false');
                hDiv.dataset.lfUiOnly = 'true';
                hDiv.dataset.bookNum = String(bookNum);
                hDiv.dataset.chapterNum = String(chapNum);
                hDiv.dataset.anchorVerse = String(vNum);
                hDiv.textContent = headingTxt;
                ed.insertBefore(hDiv, vEl);
            }
        });
    }

    let hydrateTimer = 0;
    function hydrateVisibleChapterStructure() {
        if (!studioPrefs.showSectionHeadings && studioPrefs.readingLayout !== 'paragraph') return;
        clearTimeout(hydrateTimer);
        hydrateTimer = setTimeout(async () => {
            const topBlk = typeof window.findTopVisibleVerseBlock === 'function' ? window.findTopVisibleVerseBlock() : null;
            const bookNum = (topBlk && parseInt(topBlk.dataset.bookNum, 10)) || window.currentRenderedBookNum || 1;
            const chapNum = (topBlk && parseInt(topBlk.dataset.chapterNum, 10)) || 1;

            // Hydrate current chapter (+ next chapter when not in single-passage devotional focus mode)
            const inDevFocus = document.body.classList.contains('lf-devotional-focus-mode');
            const targets = inDevFocus ? [chapNum] : [chapNum, chapNum + 1];
            for (const c of targets) {
                const ed = document.getElementById('flowEditor');
                if (!ed || !ed.querySelector(`div[data-book-num="${bookNum}"][data-chapter-num="${c}"]`)) continue;
                const alreadyKey = `${bookNum}_${c}`;
                const existingMarker = ed.querySelector(`[data-lf-ui-only="true"][data-book-num="${bookNum}"][data-chapter-num="${c}"]`);
                if (existingMarker && activeChapterStructCache.has(alreadyKey)) continue;
                const structObj = await getChapterStructure(bookNum, c);
                applyStructureToChapterDOM(bookNum, c, structObj);
            }
        }, 120);
    }

    /* =========================================================================
       7. SETTINGS MODAL INTEGRATION + KEYBOARD SHORTCUT + LIFECYCLE BOOT
       ========================================================================= */
    function injectStudioCardIntoSettingsModal() {
        const themeBadge = document.getElementById('settingsThemeStateBadge');
        const themeCard = themeBadge ? themeBadge.closest('button') : null;
        if (!themeCard || !themeCard.parentElement || document.getElementById('settingsStudioSkinCard')) return;

        const card = document.createElement('button');
        card.type = 'button';
        card.id = 'settingsStudioSkinCard';
        card.className = 'glass-control p-3 flex items-center justify-between text-left cursor-pointer';
        card.innerHTML = `
            <div>
                <div class="font-bold text-gray-800 dark:text-gray-100">Reading Skins, Layout &amp; Fonts</div>
                <div class="text-[11px] text-gray-500 dark:text-gray-400">8 theme templates, Paragraph mode, Headings &amp; System Font</div>
            </div>
            <span class="px-2.5 py-1 rounded-full font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">Aa Studio</span>
        `;
        card.addEventListener('click', () => {
            if (typeof window.closeSettingsModal === 'function') window.closeSettingsModal();
            toggleAppearancePopover(true);
        });
        themeCard.parentElement.insertBefore(card, themeCard.nextSibling);
    }

    function setLxxFontSize(nextPx) {
        studioPrefs.lxxFontSizePx = Math.max(12, Math.min(34, Math.round(Number(nextPx) || 18)));
        saveStudioPrefs(true);
        applyAllStudioVisuals();
        syncStudioPopoverInputs();
    }
    window.setLexFlowLxxFontSize = setLxxFontSize;

    function injectLxxFontSizeAdjuster() {
        const drawer = document.getElementById('lfLxxDrawer');
        if (!drawer) return;

        const curPx = Math.max(12, Math.min(34, Number(studioPrefs.lxxFontSizePx) || 18));
        const existing = document.getElementById('lfLxxFontSizeControl');
        if (existing) {
            const valEl = document.getElementById('lfLxxFontSizeVal');
            if (valEl) valEl.textContent = `${curPx}px`;
            return;
        }

        // Locate the LXX controls toolbar row (holds Table / MT↔LXX / Glosses / Sync-HL buttons)
        const btns = Array.from(drawer.querySelectorAll('button'));
        let anchorBtn = btns.find((b) => /^\s*Table\s*$/i.test(b.textContent || ''));
        if (!anchorBtn) anchorBtn = btns.find((b) => /Glosses|Sync-HL|MT.*LXX|LSJ/i.test(b.textContent || ''));
        if (!anchorBtn) anchorBtn = btns.find((b) => /Compact|3-Way/i.test(b.textContent || ''));

        const hostRow = anchorBtn ? anchorBtn.parentElement : null;
        if (!hostRow) return;

        const ctrl = document.createElement('div');
        ctrl.id = 'lfLxxFontSizeControl';
        ctrl.title = 'Adjust Septuagint (LXX) Greek & Gloss font size';
        ctrl.innerHTML = `
            <button type="button" id="lfLxxFontDecBtn" title="Decrease LXX font size">A&minus;</button>
            <span id="lfLxxFontSizeVal" title="Click to reset LXX font size to 18px">${curPx}px</span>
            <button type="button" id="lfLxxFontIncBtn" title="Increase LXX font size">A+</button>
        `;
        hostRow.appendChild(ctrl);

        ctrl.querySelector('#lfLxxFontDecBtn').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setLxxFontSize((Number(studioPrefs.lxxFontSizePx) || 18) - 1);
        });
        ctrl.querySelector('#lfLxxFontIncBtn').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setLxxFontSize((Number(studioPrefs.lxxFontSizePx) || 18) + 1);
        });
        ctrl.querySelector('#lfLxxFontSizeVal').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setLxxFontSize(18);
        });
    }

    const CROSS_HL_REGEX = /\bcross[\s-]+highlight(ing|ed|s)?\b/gi;
    const CROSS_HL_SHORT_REGEX = /\bcross[\s-]+hl\b/gi;
    const SKIP_SCRUB_IDS = new Set(['flowEditor', 'parallelOriginalContent', 'clauseNoteEditor', 'masterNoteEditor']);

    function normalizeCrossHighlightCopy(str) {
        if (!str || typeof str !== 'string') return str;
        if (!/cross[\s-]+(?:highlight|hl)/i.test(str)) return str;
        let out = str.replace(CROSS_HL_REGEX, (match, suffix) => {
            const suf = suffix || '';
            if (match === match.toUpperCase()) return ('SYNC HIGHLIGHT' + suf).toUpperCase();
            if (match[0] === match[0].toUpperCase()) {
                const secondPart = match.replace(/^cross[\s-]+/i, '');
                const capSecond = secondPart && secondPart[0] === secondPart[0].toUpperCase();
                return (capSecond ? 'Sync Highlight' : 'Sync highlight') + suf;
            }
            return 'sync highlight' + suf;
        });
        out = out.replace(CROSS_HL_SHORT_REGEX, (match) => {
            if (match === match.toUpperCase()) return 'SYNC-HL';
            if (match[0] === match[0].toUpperCase()) return 'Sync-HL';
            return 'sync-hl';
        });
        return out;
    }

    function scrubCrossHighlightInNode(root) {
        if (!root) return;
        if (root.nodeType === 1) {
            if (SKIP_SCRUB_IDS.has(root.id) || (root.closest && root.closest('#flowEditor, #parallelOriginalContent, #clauseNoteEditor, #masterNoteEditor'))) {
                return;
            }
            ['title', 'aria-label', 'placeholder', 'data-tooltip'].forEach((attr) => {
                const v = root.getAttribute(attr);
                if (v && /cross[\s-]+(?:highlight|hl)/i.test(v)) {
                    root.setAttribute(attr, normalizeCrossHighlightCopy(v));
                }
            });
        } else if (root.nodeType === 3) {
            const p = root.parentElement;
            if (p && p.closest && p.closest('#flowEditor, #parallelOriginalContent, #clauseNoteEditor, #masterNoteEditor')) return;
            const val = root.nodeValue;
            if (val && /cross[\s-]+(?:highlight|hl)/i.test(val)) {
                root.nodeValue = normalizeCrossHighlightCopy(val);
            }
            return;
        } else {
            return;
        }

        const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
            {
                acceptNode(node) {
                    if (node.nodeType === 1) {
                        const tag = node.tagName;
                        if (tag === 'SCRIPT' || tag === 'STYLE' || SKIP_SCRUB_IDS.has(node.id)) {
                            return NodeFilter.FILTER_REJECT;
                        }
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );
        let cur;
        while ((cur = walker.nextNode())) {
            if (cur.nodeType === 3) {
                const val = cur.nodeValue;
                if (val && /cross[\s-]+(?:highlight|hl)/i.test(val)) {
                    cur.nodeValue = normalizeCrossHighlightCopy(val);
                }
            } else if (cur.nodeType === 1) {
                ['title', 'aria-label', 'placeholder', 'data-tooltip'].forEach((attr) => {
                    const v = cur.getAttribute(attr);
                    if (v && /cross[\s-]+(?:highlight|hl)/i.test(v)) {
                        cur.setAttribute(attr, normalizeCrossHighlightCopy(v));
                    }
                });
            }
        }
    }

    let paneHudHideTimer = 0;
    function showPaneWidthHud(labelText) {
        let hud = document.getElementById('lfPaneWidthHud');
        if (!hud) {
            hud = document.createElement('div');
            hud.id = 'lfPaneWidthHud';
            hud.className = 'print:hidden';
            document.body.appendChild(hud);
        }
        hud.textContent = labelText;
        hud.classList.add('visible');
        clearTimeout(paneHudHideTimer);
        paneHudHideTimer = setTimeout(() => {
            hud.classList.remove('visible');
        }, 1200);
    }

    function isPaneCurrentlyExpandedFull() {
        const isFlow = !document.body.classList.contains('hide-text-flow');
        if (isFlow && studioPrefs.flowAutoExpand !== false) return true;
        return studioPrefs.readingWidth === 'full';
    }

    function updateStudioWidthToggleBtnUI() {
        const btn = document.getElementById('lfStudioWidthToggleBtn');
        if (!btn) return;
        const isFull = isPaneCurrentlyExpandedFull();
        btn.classList.toggle('active', isFull);
        btn.innerHTML = isFull
            ? '<i class="fa-solid fa-compress text-[11px]"></i>'
            : '<i class="fa-solid fa-left-right text-[11px]"></i>';
        btn.title = isFull
            ? 'Contract page borders back to balanced width (or drag left/right border)'
            : 'Expand page borders to full width (or drag left/right border)';
    }

    function toggleQuickExpandWidth() {
        const isFlow = !document.body.classList.contains('hide-text-flow');
        const currentlyFull = isPaneCurrentlyExpandedFull();
        if (currentlyFull) {
            if (isFlow) studioPrefs.flowAutoExpand = false;
            studioPrefs.readingWidth = 'balanced';
            studioPrefs.customWidthPx = 0;
            showPaneWidthHud('Width: Balanced (900px)');
        } else {
            if (isFlow) {
                studioPrefs.flowAutoExpand = true;
            } else {
                studioPrefs.readingWidth = 'full';
                studioPrefs.customWidthPx = 0;
            }
            showPaneWidthHud('Width: Full Screen');
        }
        saveStudioPrefs(true);
        applyAllStudioVisuals();
        syncStudioPopoverInputs();
    }

    function initPaneBorderDragHandles() {
        const pane = document.getElementById('wordProcessorPane');
        if (!pane || pane.__lfResizeHandlesBound) return;
        pane.__lfResizeHandlesBound = true;

        ['left', 'right'].forEach((side) => {
            const handle = document.createElement('div');
            handle.className = `lf-pane-edge-handle ${side} print:hidden`;
            handle.title = 'Drag to expand or narrow page borders · Double-click for Full Width';
            pane.appendChild(handle);

            handle.addEventListener('dblclick', (e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleQuickExpandWidth();
            });

            handle.addEventListener('pointerdown', (e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                e.preventDefault();
                e.stopPropagation();
                const mainEl = document.querySelector('main');
                const maxAvail = Math.max(760, Math.floor((mainEl ? mainEl.clientWidth : window.innerWidth) - 16));
                const startX = e.clientX;
                const startW = Math.round(pane.getBoundingClientRect().width);
                const dir = side === 'right' ? 1 : -1;

                document.documentElement.classList.add('lf-pane-resizing');
                if (handle.setPointerCapture) {
                    try { handle.setPointerCapture(e.pointerId); } catch (err) {}
                }

                const onMove = (ev) => {
                    const dx = (ev.clientX - startX) * dir;
                    // Centered pane expands symmetrically (2px per 1px drag)
                    const nextW = Math.max(600, Math.min(maxAvail, Math.round(startW + dx * 2)));
                    const snappedFull = nextW >= maxAvail - 24;
                    if (!document.body.classList.contains('hide-text-flow')) {
                        studioPrefs.flowAutoExpand = snappedFull;
                    }
                    if (snappedFull) {
                        studioPrefs.readingWidth = 'full';
                        studioPrefs.customWidthPx = 0;
                        showPaneWidthHud('Full Width');
                    } else {
                        studioPrefs.readingWidth = 'custom';
                        studioPrefs.customWidthPx = nextW;
                        showPaneWidthHud(`Width: ${nextW}px`);
                    }
                    applyAllStudioVisuals();
                };

                const onUp = () => {
                    document.documentElement.classList.remove('lf-pane-resizing');
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                    window.removeEventListener('pointercancel', onUp);
                    saveStudioPrefs(true);
                    syncStudioPopoverInputs();
                    if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
                };

                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
            });
        });

        // Re-sync Thought Flow arrows & verse badges smoothly whenever pane width changes
        if (typeof ResizeObserver !== 'undefined') {
            let roRaf = 0;
            const ro = new ResizeObserver(() => {
                if (roRaf) return;
                roRaf = requestAnimationFrame(() => {
                    roRaf = 0;
                    if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
                });
            });
            ro.observe(pane);
        }
    }

    const LEGACY_HEADER_LOCK_CLASSES = [
        'lf-phone-bars-collapsed',
        'lf-header-collapsed',
        'lf-mobile-header-hidden',
        'lf-header-floating',
        'lf-header-peek'
    ];

    function clearLegacyTouchHeaderLocks() {
        const html = document.documentElement;
        const body = document.body;
        LEGACY_HEADER_LOCK_CLASSES.forEach((cls) => {
            if (html.classList.contains(cls)) html.classList.remove(cls);
            if (body && body.classList.contains(cls)) body.classList.remove(cls);
        });
    }

    function suppressLegacyTouchHeaderToggles() {
        clearLegacyTouchHeaderLocks();
        // Suppress any floating legacy "^ Bar" / "Show Bar" / "Hide Bar" button injected by lexflow-tablet-mode.js
        // (Studio UI owns the unified top bar + Zen pill on Desktop, Tablet & Phone)
        const candidates = document.querySelectorAll('body > button, body > div > button');
        candidates.forEach((btn) => {
            if (!btn || btn.dataset.lfStudioSuppressed === '1' || btn.id === 'lfBottomBarExpandChip') return;
            if (btn.closest('#lfStudioShell, #lfStudioZenPill, #lfStudioAppearancePopover, #toolsSidebar, #wordProcessorPane, #lfLxxDrawer, .fixed.inset-0')) return;
            const txt = (btn.textContent || '').trim();
            if (/^[\^⌃⌄v▲▼]?\s*(?:Bar|Show\s*Bar|Hide\s*Bar)$/i.test(txt)) {
                btn.dataset.lfStudioSuppressed = '1';
                if (btn.parentElement && btn.parentElement !== document.body && btn.parentElement.children.length === 1) {
                    btn.parentElement.dataset.lfStudioSuppressed = '1';
                }
            }
        });
    }

    function initMobileSidebarBackdrop() {
        const sidebar = document.getElementById('toolsSidebar');
        if (!sidebar) return;
        let bd = document.getElementById('lfStudioSidebarBackdrop');
        if (!bd) {
            bd = document.createElement('div');
            bd.id = 'lfStudioSidebarBackdrop';
            bd.className = 'print:hidden';
            document.body.appendChild(bd);
            bd.addEventListener('click', () => {
                if (!sidebar.classList.contains('sidebar-collapsed')) {
                    if (typeof window.toggleToolsSidebar === 'function') window.toggleToolsSidebar();
                    else sidebar.classList.add('sidebar-collapsed');
                }
            });
        }
        const syncBackdrop = () => {
            const isNarrow = window.innerWidth <= 900;
            const isOpen = !sidebar.classList.contains('sidebar-collapsed');
            bd.classList.toggle('open', isNarrow && isOpen);
        };
        syncBackdrop();
        new MutationObserver(syncBackdrop).observe(sidebar, { attributes: true, attributeFilter: ['class'] });
        window.addEventListener('resize', syncBackdrop, { passive: true });
    }

    function bindDrawerTouchSwipeClose() {
        const closeHandle = document.getElementById('lfStudioDrawerCloseHandle');
        if (!closeHandle || closeHandle.__lfSwipeBound) return;
        closeHandle.__lfSwipeBound = true;
        let startY = 0;
        closeHandle.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches.length === 1) startY = e.touches[0].clientY;
        }, { passive: true });
        closeHandle.addEventListener('touchmove', (e) => {
            if (startY && e.touches && e.touches.length === 1 && (e.touches[0].clientY - startY) < -24) {
                startY = 0;
                setChromeState('compact');
            }
        }, { passive: true });
        closeHandle.addEventListener('touchend', () => { startY = 0; }, { passive: true });
    }

    function bootLexFlowStudioUI() {
        buildStudioChromeDOM();
        buildAppearancePopoverDOM();
        dockLegacyToolbarsIntoUnifiedDrawer();
        initPaneBorderDragHandles();
        initMobileSidebarBackdrop();
        bindDrawerTouchSwipeClose();
        suppressLegacyTouchHeaderToggles();
        applyAllStudioVisuals();
        syncStudioNavLabels();
        injectStudioCardIntoSettingsModal();
        injectLxxFontSizeAdjuster();
        scrubCrossHighlightInNode(document.body);
        hydrateVisibleChapterStructure();

        // Re-dock any late-injected toolbars & scrub legacy phone/tablet header classes
        const dockTicks = [150, 450, 1000, 2200, 3800];
        dockTicks.forEach((ms) => setTimeout(() => {
            dockLegacyToolbarsIntoUnifiedDrawer();
            suppressLegacyTouchHeaderToggles();
            syncStudioNavLabels();
            injectStudioCardIntoSettingsModal();
            injectLxxFontSizeAdjuster();
            scrubCrossHighlightInNode(document.body);
        }, ms));

        // Guard html element against legacy tablet/phone scripts re-adding header collapse classes
        new MutationObserver(() => {
            clearLegacyTouchHeaderLocks();
        }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

        window.addEventListener('resize', () => {
            clearLegacyTouchHeaderLocks();
            updateStudioWidthToggleBtnUI();
        }, { passive: true });

        // Watch document.body for #lfLxxDrawer lazy creation/opening & normalize any "cross-highlight" UI labels
        new MutationObserver((mutations) => {
            if (document.getElementById('lfLxxDrawer') && !document.getElementById('lfLxxFontSizeControl')) {
                injectLxxFontSizeAdjuster();
            }
            let sawBodyChild = false;
            for (let i = 0; i < mutations.length; i++) {
                if (mutations[i].target === document.body) sawBodyChild = true;
                const added = mutations[i].addedNodes;
                for (let j = 0; j < added.length; j++) {
                    scrubCrossHighlightInNode(added[j]);
                }
            }
            if (sawBodyChild) suppressLegacyTouchHeaderToggles();
        }).observe(document.body, { childList: true, subtree: true });

        // Watch for book renders & scrolling
        window.addEventListener('lexflow:bookRendered', () => {
            setTimeout(() => {
                syncStudioNavLabels();
                hydrateVisibleChapterStructure();
            }, 80);
        });

        const mainEl = document.querySelector('main');
        if (mainEl && !mainEl.__lfStudioScrollBound) {
            mainEl.__lfStudioScrollBound = true;
            let rafId = 0;
            mainEl.addEventListener('scroll', () => {
                if (rafId) return;
                rafId = requestAnimationFrame(() => {
                    rafId = 0;
                    syncStudioNavLabels();
                    hydrateVisibleChapterStructure();
                });
            }, { passive: true });
        }

        // Keep Read/Flow/Research segment & width state synced whenever body classes change
        new MutationObserver(() => {
            syncStudioModeSegment();
            updateStudioWidthToggleBtnUI();
            syncStudioPopoverInputs();
            setTimeout(() => {
                if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
            }, 90);
        }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

        // Watch #wordProcessorPane for any late toolbar creation
        const wp = document.getElementById('wordProcessorPane');
        if (wp) {
            new MutationObserver(() => {
                dockLegacyToolbarsIntoUnifiedDrawer();
            }).observe(wp, { childList: true, subtree: false });
        }

        // Keyboard shortcut: Ctrl+\ or Cmd+\ toggles Zen Hide mode
        document.addEventListener('keydown', (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
                e.preventDefault();
                setChromeState(studioPrefs.chromeState === 'zen' ? 'compact' : 'zen');
            } else if (e.key === 'Escape') {
                const pop = document.getElementById('lfStudioAppearancePopover');
                if (pop && pop.classList.contains('open')) {
                    pop.classList.remove('open');
                }
            }
        });
    }


    /* =========================================================================
       ACTUAL BIBLE HUB INTERLINEAR COMPANION LAUNCHER
       Detects LexFlow's live visible Book/Chapter/Verse and opens the actual
       biblehub.com/interlinear/<book>/<chapter>-<verse>.htm page in a reusable
       resizable companion window (since biblehub.com blocks third-party iframes).
       ========================================================================= */
    const LF_BH_BOOKS = [
        null,
        { n:'Genesis',         ch:50,  bh:'genesis' },
        { n:'Exodus',          ch:40,  bh:'exodus' },
        { n:'Leviticus',       ch:27,  bh:'leviticus' },
        { n:'Numbers',         ch:36,  bh:'numbers' },
        { n:'Deuteronomy',     ch:34,  bh:'deuteronomy' },
        { n:'Joshua',          ch:24,  bh:'joshua' },
        { n:'Judges',          ch:21,  bh:'judges' },
        { n:'Ruth',            ch:4,   bh:'ruth' },
        { n:'1 Samuel',        ch:31,  bh:'1_samuel' },
        { n:'2 Samuel',        ch:24,  bh:'2_samuel' },
        { n:'1 Kings',         ch:22,  bh:'1_kings' },
        { n:'2 Kings',         ch:25,  bh:'2_kings' },
        { n:'1 Chronicles',    ch:29,  bh:'1_chronicles' },
        { n:'2 Chronicles',    ch:36,  bh:'2_chronicles' },
        { n:'Ezra',            ch:10,  bh:'ezra' },
        { n:'Nehemiah',        ch:13,  bh:'nehemiah' },
        { n:'Esther',          ch:10,  bh:'esther' },
        { n:'Job',             ch:42,  bh:'job' },
        { n:'Psalms',          ch:150, bh:'psalms' },
        { n:'Proverbs',        ch:31,  bh:'proverbs' },
        { n:'Ecclesiastes',    ch:12,  bh:'ecclesiastes' },
        { n:'Song of Solomon', ch:8,   bh:'songs' },
        { n:'Isaiah',          ch:66,  bh:'isaiah' },
        { n:'Jeremiah',        ch:52,  bh:'jeremiah' },
        { n:'Lamentations',    ch:5,   bh:'lamentations' },
        { n:'Ezekiel',         ch:48,  bh:'ezekiel' },
        { n:'Daniel',          ch:12,  bh:'daniel' },
        { n:'Hosea',           ch:14,  bh:'hosea' },
        { n:'Joel',            ch:3,   bh:'joel' },
        { n:'Amos',            ch:9,   bh:'amos' },
        { n:'Obadiah',         ch:1,   bh:'obadiah' },
        { n:'Jonah',           ch:4,   bh:'jonah' },
        { n:'Micah',           ch:7,   bh:'micah' },
        { n:'Nahum',           ch:3,   bh:'nahum' },
        { n:'Habakkuk',        ch:3,   bh:'habakkuk' },
        { n:'Zephaniah',       ch:3,   bh:'zephaniah' },
        { n:'Haggai',          ch:2,   bh:'haggai' },
        { n:'Zechariah',       ch:14,  bh:'zechariah' },
        { n:'Malachi',         ch:4,   bh:'malachi' },
        { n:'Matthew',         ch:28,  bh:'matthew' },
        { n:'Mark',            ch:16,  bh:'mark' },
        { n:'Luke',            ch:24,  bh:'luke' },
        { n:'John',            ch:21,  bh:'john' },
        { n:'Acts',            ch:28,  bh:'acts' },
        { n:'Romans',          ch:16,  bh:'romans' },
        { n:'1 Corinthians',   ch:16,  bh:'1_corinthians' },
        { n:'2 Corinthians',   ch:13,  bh:'2_corinthians' },
        { n:'Galatians',       ch:6,   bh:'galatians' },
        { n:'Ephesians',       ch:6,   bh:'ephesians' },
        { n:'Philippians',     ch:4,   bh:'philippians' },
        { n:'Colossians',      ch:4,   bh:'colossians' },
        { n:'1 Thessalonians', ch:5,   bh:'1_thessalonians' },
        { n:'2 Thessalonians', ch:3,   bh:'2_thessalonians' },
        { n:'1 Timothy',       ch:6,   bh:'1_timothy' },
        { n:'2 Timothy',       ch:4,   bh:'2_timothy' },
        { n:'Titus',           ch:3,   bh:'titus' },
        { n:'Philemon',        ch:1,   bh:'philemon' },
        { n:'Hebrews',         ch:13,  bh:'hebrews' },
        { n:'James',           ch:5,   bh:'james' },
        { n:'1 Peter',         ch:5,   bh:'1_peter' },
        { n:'2 Peter',         ch:3,   bh:'2_peter' },
        { n:'1 John',          ch:5,   bh:'1_john' },
        { n:'2 John',          ch:1,   bh:'2_john' },
        { n:'3 John',          ch:1,   bh:'3_john' },
        { n:'Jude',            ch:1,   bh:'jude' },
        { n:'Revelation',      ch:22,  bh:'revelation' }
    ];

    function lfBhDetectLivePassage() {
        let bookNum = 0, chapter = 1, verse = 1;
        try {
            const topBlk = typeof window.findTopVisibleVerseBlock === 'function' ? window.findTopVisibleVerseBlock() : null;
            if (topBlk && topBlk.dataset) {
                bookNum = parseInt(topBlk.dataset.bookNum, 10) || 0;
                chapter = parseInt(topBlk.dataset.chapterNum, 10) || 1;
                verse = parseInt(topBlk.dataset.verseNum, 10) || 1;
            }
        } catch (e) {}
        if (!bookNum) {
            bookNum = parseInt(window.currentRenderedBookNum, 10)
                || parseInt(document.getElementById('lfStudioBookSelect')?.value, 10)
                || parseInt(document.getElementById('lfQuickBookSelect')?.value, 10)
                || 1;
        }
        if (!chapter || chapter < 1) {
            chapter = parseInt(document.getElementById('lfStudioChapSelect')?.value, 10) || 1;
        }
        const safeBook = Math.min(66, Math.max(1, bookNum));
        const maxCh = LF_BH_BOOKS[safeBook] ? LF_BH_BOOKS[safeBook].ch : 1;
        return {
            bookNum: safeBook,
            chapter: Math.min(maxCh, Math.max(1, chapter)),
            verse: Math.max(1, verse)
        };
    }

    function lfBhBuildUrls(bookNum, chapter, verse) {
        const meta = LF_BH_BOOKS[bookNum] || LF_BH_BOOKS[1];
        return {
            meta,
            verseUrl: `https://biblehub.com/interlinear/${meta.bh}/${chapter}-${verse}.htm`,
            chapterUrl: `https://biblehub.com/interlinear/${meta.bh}/${chapter}.htm`
        };
    }

    function lfBhPopulateControls(bookNum, chap, verse) {
        const bSel = document.getElementById('bhBookSelect');
        const cSel = document.getElementById('bhChapSelect');
        const vSel = document.getElementById('bhVerseSelect');
        const meta = LF_BH_BOOKS[bookNum] || LF_BH_BOOKS[1];
        if (bSel) {
            if (bSel.options.length !== 66 || bSel.dataset.lfBhReady !== '1') {
                bSel.innerHTML = LF_BH_BOOKS.slice(1).map((b, i) => `<option value="${i + 1}">${b.n}</option>`).join('');
                bSel.dataset.lfBhReady = '1';
            }
            bSel.value = String(bookNum);
        }
        if (cSel) {
            let cHtml = '';
            for (let i = 1; i <= meta.ch; i++) cHtml += `<option value="${i}">${i}</option>`;
            cSel.innerHTML = cHtml;
            cSel.value = String(Math.min(meta.ch, Math.max(1, chap)));
        }
        if (vSel) {
            const maxV = Math.max(50, verse);
            let vHtml = '';
            for (let i = 1; i <= maxV; i++) vHtml += `<option value="${i}">${i}</option>`;
            vSel.innerHTML = vHtml;
            vSel.value = String(Math.min(maxV, Math.max(1, verse)));
        }
    }

    window.renderBibleHubViewer = function renderBibleHubViewer(changedPart = '') {
        const bSel = document.getElementById('bhBookSelect');
        const cSel = document.getElementById('bhChapSelect');
        const vSel = document.getElementById('bhVerseSelect');
        const badge = document.getElementById('bibleHubHeaderPassageBadge');
        const extLink = document.getElementById('bibleHubExternalLink');
        const chapLink = document.getElementById('bibleHubChapterLink');

        let bookNum = parseInt(bSel?.value, 10) || 1;
        if (!LF_BH_BOOKS[bookNum]) bookNum = 1;
        const meta = LF_BH_BOOKS[bookNum];
        let chap = Math.min(meta.ch, Math.max(1, parseInt(cSel?.value, 10) || 1));
        let verse = Math.max(1, parseInt(vSel?.value, 10) || 1);

        if (changedPart === 'book') {
            chap = 1;
            verse = 1;
            lfBhPopulateControls(bookNum, chap, verse);
        } else if (changedPart === 'chapter') {
            verse = 1;
            lfBhPopulateControls(bookNum, chap, verse);
        }

        const urls = lfBhBuildUrls(bookNum, chap, verse);
        if (badge) badge.textContent = `${meta.n} ${chap}:${verse}`;
        if (extLink) extLink.href = urls.verseUrl;
        if (chapLink) chapLink.href = urls.chapterUrl;
    };

    window.openBibleHubModal = function openBibleHubModal(customBookNum, customChap, customVerse) {
        const live = lfBhDetectLivePassage();
        const bookNum = (typeof customBookNum === 'number' && LF_BH_BOOKS[customBookNum]) ? customBookNum : live.bookNum;
        const maxCh = LF_BH_BOOKS[bookNum].ch;
        const chap = (typeof customChap === 'number' && customChap >= 1) ? Math.min(maxCh, customChap) : live.chapter;
        const verse = (typeof customVerse === 'number' && customVerse >= 1) ? customVerse : live.verse;
        const { verseUrl } = lfBhBuildUrls(bookNum, chap, verse);

        // Keep fallback modal controls synced just in case browser blocks popups
        lfBhPopulateControls(bookNum, chap, verse);
        window.renderBibleHubViewer('sync');

        // On touch devices (iPad/Phone), open cleanly in a named tab; on desktop, open a sleek resizable companion window!
        const isTouch = document.documentElement.classList.contains('lf-touch-device') || window.innerWidth <= 900;
        let win = null;
        try {
            if (isTouch) {
                win = window.open(verseUrl, 'LexFlowBibleHubInterlinear');
            } else {
                const w = Math.min(1140, Math.max(840, Math.round(window.screen.availWidth * 0.62)));
                const h = Math.min(900, Math.max(660, Math.round(window.screen.availHeight * 0.86)));
                const left = Math.max(20, Math.round((window.screen.availWidth - w) / 2) + 40);
                const top = Math.max(20, Math.round((window.screen.availHeight - h) / 2));
                win = window.open(
                    verseUrl,
                    'LexFlowBibleHubInterlinear',
                    `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
                );
            }
            if (win) {
                try { win.focus(); } catch (e) {}
                document.getElementById('bibleHubPopupWindow')?.classList.add('hidden');
                // Collapse slide-over Tools sidebar on narrow screens after launching
                const sb = document.getElementById('toolsSidebar');
                if (sb && !sb.classList.contains('sidebar-collapsed') && window.innerWidth <= 900 && typeof window.toggleToolsSidebar === 'function') {
                    window.toggleToolsSidebar();
                }
                return;
            }
        } catch (e) {}

        // Fallback only if browser popup blocker prevented window.open()
        document.getElementById('bibleHubPopupWindow')?.classList.remove('hidden');
    };

    window.closeBibleHubModal = function closeBibleHubModal() {
        document.getElementById('bibleHubPopupWindow')?.classList.add('hidden');
    };

    window.stepBhVerse = function stepBhVerse(delta) {
        const vSel = document.getElementById('bhVerseSelect');
        if (!vSel) return;
        const cur = parseInt(vSel.value, 10) || 1;
        const next = Math.max(1, Math.min(vSel.options.length || 50, cur + delta));
        vSel.value = String(next);
        window.renderBibleHubViewer('verse');
    };

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const modal = document.getElementById('bibleHubPopupWindow');
        if (modal && !modal.classList.contains('hidden')) {
            e.preventDefault();
            window.closeBibleHubModal();
        }
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootLexFlowStudioUI);
    } else {
        bootLexFlowStudioUI();
    }
})();
