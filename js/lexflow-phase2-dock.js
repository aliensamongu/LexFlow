/* === LEXFLOW PHASE 2 MODULE (v12): STUDY DOCK + GREEK CRITICAL EDITIONS (MOVABLE NU GREEN DASHED UNDERLINE) === */
(function () {
    if (window.__lfPhase2DockLoaded) return;
    window.__lfPhase2DockLoaded = true;

    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
    const MOD = isMac ? '⌘' : 'Ctrl+';

    const TRANSLATIONS = [
        { slug: 'BSB',  name: 'BSB',  full: 'Berean Standard Bible (PD)',                 ot: true,  nt: true, defaultOn: true,  helloIds: ['BSB'] },
        { slug: 'ULT',  name: 'ULT',  full: 'unfoldingWord Literal Text (CC BY-SA)',      ot: true,  nt: true, defaultOn: true,  helloIds: ['eng_ult', 'eng_ulb'] },
        { slug: 'MSB',  name: 'MSB',  full: 'Majority Standard Bible (PD)',               ot: true,  nt: true, defaultOn: false, helloIds: ['eng_msb'] },
        { slug: 'LSV',  name: 'LSV',  full: 'Literal Standard Version (CC BY-SA)',        ot: true,  nt: true, defaultOn: true,  helloIds: ['eng_lsv'] },
        { slug: 'FBV',  name: 'FBV',  full: 'Free Bible Version (CC BY-SA)',              ot: true,  nt: true, defaultOn: false, helloIds: ['eng_fbv'] },
        { slug: 'NET',  name: 'NET',  full: 'NET Bible® (Non-Commercial)',                ot: true,  nt: true, defaultOn: true,  helloIds: ['eng_net'] },
        { slug: 'LEB',  name: 'LEB',  full: 'Lexham English Bible (Non-Commercial)',      ot: true,  nt: true, defaultOn: true,  helloIds: [] },
        { slug: 'WEB',  name: 'WEB',  full: 'World English Bible (PD)',                   ot: true,  nt: true, defaultOn: false, helloIds: ['eng_webp', 'eng_web'] },
        { slug: 'KJV',  name: 'KJV',  full: 'King James Version (PD)',                    ot: true,  nt: true, defaultOn: true,  helloIds: ['eng_kjv'] },
        { slug: 'ASV',  name: 'ASV',  full: 'American Standard Version (1901 · PD)',      ot: true,  nt: true, defaultOn: false, helloIds: ['eng_asv'] },
        { slug: 'YLT',  name: 'YLT',  full: "Young's Literal Translation (PD)",           ot: true,  nt: true, defaultOn: false, helloIds: [] },
        { slug: 'EMTV', name: 'EMTV', full: 'English Majority Text Version (NT)',         ot: false, nt: true, defaultOn: false, localOnly: true, helloIds: [] }
    ];

    const DOCK_USFM_BY_NUM = [
        '', 'GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA',
        '1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO',
        'ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO',
        'OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL',
        'MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH',
        'PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS',
        '1PE','2PE','1JN','2JN','3JN','JUD','REV'
    ];

    function getOrderedDockTranslations(isOt) {
        let orderArr = null;
        if (typeof window.getBibleVersionOrder === 'function') {
            orderArr = window.getBibleVersionOrder();
        } else {
            try {
                const raw = localStorage.getItem('lexflow_bible_version_order_v1');
                if (raw) orderArr = JSON.parse(raw);
            } catch (e) {}
        }
        const rankMap = new Map();
        if (Array.isArray(orderArr)) {
            orderArr.forEach((slug, i) => rankMap.set(String(slug || '').toUpperCase(), i));
        }
        return TRANSLATIONS
            .filter((t) => (isOt ? t.ot : t.nt))
            .slice()
            .sort((a, b) => {
                const ra = rankMap.has(a.slug) ? rankMap.get(a.slug) : 999;
                const rb = rankMap.has(b.slug) ? rankMap.get(b.slug) : 999;
                return ra - rb;
            });
    }

    function getTopNPreferredDockSet(n = 5, isOt = false) {
        return new Set(getOrderedDockTranslations(isOt).slice(0, n).map((t) => t.slug));
    }

    function loadSavedDockCompareSlugs() {
        const mode = localStorage.getItem('lexflow_dock_compare_mode_v3') || 'top5';
        if (mode === 'top5') {
            return getTopNPreferredDockSet(5, false);
        }
        const valid = new Set(TRANSLATIONS.map((t) => t.slug));
        try {
            const raw = localStorage.getItem('lexflow_dock_compare_slugs_v3');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    const cleaned = parsed.filter((s) => valid.has(s));
                    if (cleaned.length > 0) return new Set(cleaned);
                }
            }
        } catch (e) {}
        return getTopNPreferredDockSet(5, false);
    }

    function saveDockCompareSlugs(mode = 'custom') {
        try {
            localStorage.setItem('lexflow_dock_compare_mode_v3', mode);
            localStorage.setItem('lexflow_dock_compare_slugs_v3', JSON.stringify(Array.from(state.enabledTranslations)));
        } catch (e) {}
    }

    const STOP_WORDS = new Set([
        'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by', 'did', 'do', 'does',
        'for', 'from', 'had', 'has', 'have', 'he', 'her', 'here', 'him', 'his', 'i', 'if', 'in', 'into',
        'is', 'it', 'its', 'me', 'my', 'no', 'nor', 'not', 'of', 'on', 'or', 'our', 'out', 'shall',
        'she', 'should', 'so', 'than', 'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they',
        'this', 'those', 'thou', 'thy', 'thee', 'to', 'unto', 'up', 'upon', 'us', 'was', 'we', 'were',
        'what', 'when', 'where', 'which', 'who', 'whom', 'will', 'with', 'ye', 'you', 'your', 'yours'
    ]);

    const savedFontPct = parseInt(localStorage.getItem('lexflow_dock_font_scale') || '100', 10);

    const state = {
        isOpen: false,
        activeTab: 'lexicon',          // 'lexicon' | 'compare' | 'notes'
        activeLexSub: 'greek',         // 'greek' | 'hebrew' | 'lsj'
        activeNotesSub: 'master',      // 'master' | 'clause'
        autoDockPopups: localStorage.getItem('lexflow_autodock') !== 'false',
        dockWidth: parseInt(localStorage.getItem('lexflow_dock_width') || '490', 10) || 490,
        fontScalePct: (!isNaN(savedFontPct) && savedFontPct >= 80 && savedFontPct <= 160) ? savedFontPct : 100,
        compareRef: { bookNum: 43, bookName: 'John', chapter: 1, verse: 1 },
        compareMode: localStorage.getItem('lexflow_dock_compare_kind_v1') === 'greek' ? 'greek' : 'english', // 'english' | 'greek'
        enabledTranslations: loadSavedDockCompareSlugs(),
        greekBaseEdition: localStorage.getItem('lexflow_dock_greek_base_v1') || 'SBLGNT',
        enabledGreekEditions: (() => {
            const defaults = ['SBLGNT', 'SRGNT', 'N1904', 'TISCH', 'WH', 'RP2018'];
            try {
                const raw = localStorage.getItem('lexflow_dock_greek_editions_v1');
                if (raw) {
                    const arr = JSON.parse(raw);
                    if (Array.isArray(arr) && arr.length) {
                        const valid = arr.filter((x) => defaults.includes(x));
                        if (valid.length) return new Set(valid);
                    }
                }
            } catch (e) {}
            return new Set(defaults);
        })(),
        highlightDivergence: true,
        pinGreekBase: localStorage.getItem('lexflow_dock_greek_pin_base_v1') !== 'false',
        poppedOutTarget: null,         // 'greek' | 'hebrew' | 'lsj' | 'master' | 'clause' | null
        suppressObservers: false,
        autoClosedParallel: false
    };

    const chapterTextCache = new Map();

    // -------------------------------------------------------------------------
    // 1. STYLES
    // -------------------------------------------------------------------------
    const styleEl = document.createElement('style');
    styleEl.id = 'lfPhase2DockStyles';
    styleEl.textContent = `
        body.lf-dock-open main {
            min-width: 0 !important;
        }
        body.lf-dock-open #wordProcessorPane {
            padding-left: 1.5rem !important;
            padding-right: 1.5rem !important;
        }

        /* Right-Hand Study Dock Container */
        #lfStudyDock {
            display: none;
            flex-direction: column;
            flex-shrink: 0;
            position: relative;
            overflow: hidden;
            z-index: 45;
            min-width: 340px;
            max-width: 66vw;
            height: 100%;
            --lf-dock-zoom: 1;
        }
        #lfStudyDock.open {
            display: flex;
        }

        /* Cleanly scale reading text inside every Study Dock tab without distorting headers or scrollbars */
        #lfStudyDock #thayersResultsContainer > *,
        #lfStudyDock #bdbResultsContainer > *,
        #lfStudyDock #lfCompareContent > *,
        #lfStudyDock .lf-dock-scale-children > *,
        #lfStudyDock #masterNoteEditor,
        #lfStudyDock #clauseNoteEditor {
            zoom: var(--lf-dock-zoom, 1);
        }

        /* Compact Font Size Control Pill */
        .lf-dock-font-ctrl {
            display: inline-flex;
            align-items: center;
            border-radius: 9px;
            padding: 1px;
            background: rgba(226, 232, 240, 0.72);
            border: 1px solid rgba(148, 163, 184, 0.45);
        }
        html.dark .lf-dock-font-ctrl {
            background: rgba(39, 39, 42, 0.85);
            border-color: rgba(82, 82, 91, 0.7);
        }
        .lf-dock-font-btn {
            padding: 3px 7px;
            border-radius: 7px;
            font-size: 11px;
            font-weight: 800;
            color: #334155;
            background: transparent;
            border: none;
            cursor: pointer;
            line-height: 1.2;
            transition: background 0.12s ease, color 0.12s ease;
        }
        html.dark .lf-dock-font-btn { color: #e4e4e7; }
        .lf-dock-font-btn:hover {
            background: #4f46e5;
            color: #ffffff !important;
        }
        .lf-dock-font-val {
            padding: 2px 5px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 10.5px;
            font-weight: 700;
            color: #4f46e5;
            background: transparent;
            border: none;
            cursor: pointer;
            min-width: 36px;
            text-align: center;
        }
        html.dark .lf-dock-font-val { color: #a5b4fc; }
        .lf-dock-font-val:hover { text-decoration: underline; }

        /* Drag Handle on Left Edge */
        #lfDockResizeHandle {
            position: absolute;
            left: 0;
            top: 0;
            bottom: 0;
            width: 7px;
            cursor: col-resize;
            z-index: 60;
            background: transparent;
            transition: background-color 0.15s ease;
        }
        #lfDockResizeHandle:hover,
        #lfDockResizeHandle.dragging {
            background: rgba(99, 102, 241, 0.35);
        }

        /* Dock Header & Primary Tabs */
        .lf-dock-tab-btn {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 5px 10px;
            border-radius: 10px;
            font-size: 12px;
            font-weight: 700;
            color: #475569;
            background: transparent;
            border: 1px solid transparent;
            cursor: pointer;
            transition: all 0.13s ease;
            white-space: nowrap;
        }
        html.dark .lf-dock-tab-btn { color: #cbd5e1; }
        .lf-dock-tab-btn:hover { background: rgba(148, 163, 184, 0.16); color: #0f172a; }
        html.dark .lf-dock-tab-btn:hover { color: #ffffff; }
        .lf-dock-tab-btn.active {
            background: #4f46e5;
            color: #ffffff !important;
            box-shadow: 0 2px 8px rgba(79, 70, 229, 0.32);
        }

        /* Sub-tabs inside Lexicon & Notes tabs */
        .lf-dock-sub-btn {
            padding: 4px 10px;
            border-radius: 8px;
            font-size: 11.5px;
            font-weight: 700;
            color: #475569;
            background: rgba(255, 255, 255, 0.7);
            border: 1px solid rgba(148, 163, 184, 0.45);
            cursor: pointer;
            transition: all 0.12s ease;
            white-space: nowrap;
        }
        html.dark .lf-dock-sub-btn {
            color: #d4d4d8;
            background: rgba(39, 39, 42, 0.75);
            border-color: rgba(82, 82, 91, 0.7);
        }
        .lf-dock-sub-btn.active {
            background: #0f766e;
            border-color: #0f766e;
            color: #ffffff !important;
        }
        .lf-dock-sub-btn.active.lf-sub-greek { background: #7c3aed; border-color: #7c3aed; }
        .lf-dock-sub-btn.active.lf-sub-lsj { background: #4338ca; border-color: #4338ca; }
        .lf-dock-sub-btn.active.lf-sub-notes { background: #d97706; border-color: #d97706; }

        /* Keep standalone Lexicon pop-outs (BDB/Gesenius, Thayer's/Abbott-Smith, LSJ) cleanly above Side-by-Side, LXX & Study Dock */
        #lfLsjModalOverlay:not(.lf-docked-modal-host) {
            z-index: 2147483500 !important;
        }
        #thayersModal:not(.lf-docked-modal-host),
        #bdbModal:not(.lf-docked-modal-host) {
            z-index: 2147483490 !important;
        }
        #lfLsjModalOverlay.lf-lsj-force-closed {
            display: none !important;
        }

        /* Docked Native Modal Host */
        .lf-docked-modal-host {
            position: relative !important;
            inset: auto !important;
            top: auto !important;
            left: auto !important;
            right: auto !important;
            bottom: auto !important;
            z-index: 1 !important;
            width: 100% !important;
            height: 100% !important;
            min-height: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
            background: transparent !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
        }
        .lf-docked-modal-host.hidden {
            display: none !important;
        }
        .lf-docked-modal-host > div {
            width: 100% !important;
            max-width: none !important;
            height: 100% !important;
            max-height: none !important;
            flex: 1 1 auto !important;
            min-height: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            margin: 0 !important;
        }
        .lf-docked-modal-host button[onclick*="closeThayersModal"],
        .lf-docked-modal-host button[onclick*="closeBdbModal"] {
            display: none !important;
        }
        .lf-docked-modal-host > div > div:first-child {
            padding: 10px 14px !important;
        }

        /* Docked Native Notes Drawers */
        .lf-docked-drawer-host {
            position: relative !important;
            top: auto !important;
            right: auto !important;
            width: 100% !important;
            max-width: none !important;
            height: 100% !important;
            transform: none !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            z-index: 1 !important;
            display: flex !important;
            flex-direction: column !important;
            background: transparent !important;
        }
        .lf-docked-drawer-host button[onclick*="closeNoteDrawer"],
        .lf-docked-drawer-host button[onclick*="closeMasterNoteDrawer"] {
            display: none !important;
        }

        /* Multi-Translation Compare Cards & Divergence Highlight */
        .lf-div-word {
            background: rgba(251, 191, 36, 0.28);
            border-bottom: 1.5px solid rgba(217, 119, 6, 0.7);
            border-radius: 3px;
            padding: 0 2px;
        }
        html.dark .lf-div-word {
            background: rgba(245, 158, 11, 0.25);
            border-bottom-color: rgba(251, 191, 36, 0.75);
            color: #fef3c7;
        }

        .lf-compare-pill {
            padding: 3px 8px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            cursor: pointer;
            border: 1px solid rgba(148, 163, 184, 0.5);
            background: rgba(255, 255, 255, 0.75);
            color: #475569;
            transition: all 0.12s ease;
        }
        html.dark .lf-compare-pill {
            background: rgba(39, 39, 42, 0.8);
            color: #a1a1aa;
            border-color: rgba(82, 82, 91, 0.7);
        }
        .lf-compare-pill.on {
            background: #0284c7;
            border-color: #0284c7;
            color: #ffffff !important;
        }
        .lf-compare-pill.lf-gk-on {
            background: #6d28d9;
            border-color: #6d28d9;
            color: #ffffff !important;
        }
        .lf-cmp-kind-seg {
            display: inline-flex;
            align-items: center;
            padding: 2px;
            border-radius: 10px;
            background: rgba(148, 163, 184, 0.22);
            border: 1px solid rgba(148, 163, 184, 0.35);
        }
        html.dark .lf-cmp-kind-seg {
            background: rgba(39, 39, 42, 0.9);
            border-color: rgba(82, 82, 91, 0.7);
        }
        .lf-cmp-kind-btn {
            padding: 3px 9px;
            border-radius: 8px;
            font-size: 11px;
            font-weight: 800;
            border: none;
            background: transparent;
            color: #475569;
            cursor: pointer;
            transition: all 0.13s ease;
            white-space: nowrap;
        }
        html.dark .lf-cmp-kind-btn { color: #a1a1aa; }
        .lf-cmp-kind-btn.active {
            background: #4f46e5;
            color: #ffffff !important;
            box-shadow: 0 2px 6px rgba(79, 70, 229, 0.32);
        }

        /* Greek Critical Editions 3-Color Diff Tokens */
        .lf-gk-tok {
            display: inline-block;
            padding: 1px 4px;
            margin: 1px 1px;
            border-radius: 5px;
            font-family: 'SBL Greek', 'Gentium Plus', Georgia, serif;
            font-size: 1.08rem;
            line-height: 1.65;
            cursor: pointer;
            transition: background-color 0.1s ease, box-shadow 0.1s ease;
        }
        .lf-gk-tok:hover {
            box-shadow: 0 0 0 1.5px rgba(99, 102, 241, 0.55);
        }
        /* 1. Yellow Highlight = Different Word (Substitution / Addition) */
        .lf-gk-diff-word {
            background: rgba(253, 224, 71, 0.52);
            color: #713f12;
            border: 1px solid rgba(202, 138, 4, 0.45);
        }
        html.dark .lf-gk-diff-word {
            background: rgba(250, 204, 21, 0.28);
            color: #fef08a;
            border-color: rgba(250, 204, 21, 0.52);
        }
        /* 2. Blue Underline = Different Word Order (Transposition) */
        .lf-gk-diff-order {
            text-decoration: underline;
            text-decoration-color: #2563eb;
            text-decoration-thickness: 2.5px;
            text-underline-offset: 4px;
            background: rgba(59, 130, 246, 0.10);
        }
        html.dark .lf-gk-diff-order {
            text-decoration-color: #60a5fa;
            background: rgba(59, 130, 246, 0.16);
        }
        /* 3. Light Green Highlight = Same Word, Different Case/Gender/Number/Tense/Voice/Mood */
        .lf-gk-diff-morph {
            background: rgba(134, 239, 172, 0.46);
            color: #14532d;
            border: 1px solid rgba(22, 163, 74, 0.42);
        }
        html.dark .lf-gk-diff-morph {
            background: rgba(74, 222, 128, 0.26);
            color: #dcfce7;
            border-color: rgba(74, 222, 128, 0.52);
        }
        /* Combined: Light Green + Blue Underline when both Morphology AND Word Order differ */
        .lf-gk-diff-morph.lf-gk-diff-order {
            background: rgba(134, 239, 172, 0.48);
            text-decoration: underline;
            text-decoration-color: #2563eb;
            text-decoration-thickness: 2.5px;
            text-underline-offset: 4px;
        }
        html.dark .lf-gk-diff-morph.lf-gk-diff-order {
            background: rgba(74, 222, 128, 0.28);
            text-decoration-color: #60a5fa;
        }
        /* 4. Green Dashed Underline = Movable Nu (ν ἐφελκυστικόν) spelling variant */
        .lf-gk-diff-nu {
            text-decoration: underline dashed #16a34a;
            text-decoration-thickness: 2px;
            text-underline-offset: 4px;
        }
        html.dark .lf-gk-diff-nu {
            text-decoration-color: #4ade80;
        }
        /* Subtle Omission Marker [–] (Yellow) */
        .lf-gk-omission {
            display: inline-block;
            padding: 0px 5px;
            margin: 0 2px;
            border-radius: 999px;
            font-family: 'Inter', system-ui, sans-serif;
            font-size: 10.5px;
            font-weight: 800;
            vertical-align: middle;
            background: rgba(253, 224, 71, 0.55);
            color: #854d0e;
            border: 1px dashed rgba(202, 138, 4, 0.72);
            cursor: pointer;
        }
        html.dark .lf-gk-omission {
            background: rgba(250, 204, 21, 0.24);
            color: #fde047;
            border-color: rgba(250, 204, 21, 0.6);
        }
        /* Base edition subtle locus indicator when other editions diverge at this word */
        .lf-gk-base-locus {
            border-bottom: 1.5px dotted rgba(124, 58, 237, 0.55);
        }

        /* Sticky / Floating Base Edition Card in Greek MSS Compare */
        #lfStudyDock #lfCompareContent.lf-gk-sticky-mode {
            padding-top: 0 !important;
        }
        #lfStudyDock #lfCompareContent > .lf-gk-sticky-base-wrap {
            position: sticky;
            top: 0;
            z-index: 20;
            zoom: 1 !important;
            margin: 0 -0.875rem 0.625rem -0.875rem !important;
            padding: 0.65rem 0.875rem 0.5rem;
            background: #ffffff;
            border-bottom: 1px solid rgba(139, 92, 246, 0.25);
            box-shadow: 0 6px 14px -10px rgba(15, 23, 42, 0.30);
        }
        html.dark #lfStudyDock #lfCompareContent > .lf-gk-sticky-base-wrap {
            background: #18181b;
            border-bottom-color: rgba(139, 92, 246, 0.42);
            box-shadow: 0 8px 16px -10px rgba(0, 0, 0, 0.72);
        }
        #lfStudyDock #lfCompareContent > .lf-gk-sticky-base-wrap.lf-gk-unpinned {
            position: static;
            box-shadow: none;
            border-bottom: none;
            padding-bottom: 0;
        }
        .lf-gk-sticky-base-card {
            background: #f5f3ff;
            max-height: 36vh;
            overflow-y: auto;
        }
        html.dark .lf-gk-sticky-base-card {
            background: #22183b;
        }
        .lf-gk-sticky-base-card > .lf-gk-base-tok-flow {
            zoom: var(--lf-dock-zoom, 1);
        }
        .lf-gk-src-badge {
            display: inline-flex;
            align-items: center;
            padding: 1px 6px;
            border-radius: 999px;
            font-size: 9.5px;
            font-weight: 700;
            letter-spacing: 0.01em;
            border: 1px solid rgba(148, 163, 184, 0.38);
            color: #475569;
            background: rgba(241, 245, 249, 0.85);
        }
        html.dark .lf-gk-src-badge {
            color: #cbd5e1;
            background: rgba(39, 39, 42, 0.85);
            border-color: rgba(82, 82, 91, 0.65);
        }
        .lf-gk-src-badge.fallback {
            color: #92400e;
            background: rgba(254, 243, 199, 0.9);
            border-color: rgba(217, 119, 6, 0.45);
        }
        html.dark .lf-gk-src-badge.fallback {
            color: #fcd34d;
            background: rgba(120, 53, 15, 0.38);
            border-color: rgba(245, 158, 11, 0.45);
        }

        /* Floating Hover / Tap Diff Popover */
        #lfGreekDiffPopover {
            position: fixed;
            z-index: 2147483588;
            display: none;
            width: min(350px, calc(100vw - 24px));
            padding: 11px 13px;
            border-radius: 14px;
            background: #ffffff;
            color: #0f172a;
            border: 1.5px solid rgba(99, 102, 241, 0.45);
            box-shadow: 0 18px 44px rgba(15, 23, 42, 0.28);
            font-family: 'Inter', system-ui, sans-serif;
            font-size: 12px;
            line-height: 1.45;
            pointer-events: auto;
        }
        html.dark #lfGreekDiffPopover {
            background: #18181b;
            color: #f4f4f5;
            border-color: rgba(129, 140, 248, 0.55);
            box-shadow: 0 18px 48px rgba(0, 0, 0, 0.58);
        }
        #lfGreekDiffPopover.open { display: block; }
        .lf-gk-pop-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 2px 7px;
            border-radius: 999px;
            font-size: 10px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.03em;
        }
        .lf-gk-pop-badge.word { background: #fef08a; color: #854d0e; }
        .lf-gk-pop-badge.order { background: #dbeafe; color: #1d4ed8; }
        .lf-gk-pop-badge.morph { background: #bbf7d0; color: #166534; }
        html.dark .lf-gk-pop-badge.word { background: rgba(250, 204, 21, 0.25); color: #fde047; }
        html.dark .lf-gk-pop-badge.order { background: rgba(59, 130, 246, 0.26); color: #93c5fd; }
        html.dark .lf-gk-pop-badge.morph { background: rgba(74, 222, 128, 0.25); color: #86efac; }
        .lf-gk-pop-badge.nu { background: #dcfce7; color: #15803d; border: 1px dashed #16a34a; }
        html.dark .lf-gk-pop-badge.nu { background: rgba(34, 197, 94, 0.18); color: #86efac; border-color: #4ade80; }

        @media (max-width: 1023px) {
            #lfStudyDock.open {
                position: fixed !important;
                top: 68px;
                right: 10px;
                bottom: 10px;
                left: 10px;
                width: auto !important;
                max-width: none !important;
                min-width: 0 !important;
                z-index: 480 !important;
            }
            #lfDockResizeHandle { display: none; }
        }
    `;
    document.head.appendChild(styleEl);

    function escapeHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function showDockToast(msg) {
        let el = document.getElementById('lfQuickToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'lfQuickToast';
            el.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:950;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:700;background:#1e293b;color:#fff;box-shadow:0 10px 25px rgba(0,0,0,0.25);transition:opacity 0.2s;';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('show');
        el.style.opacity = '1';
        clearTimeout(el.__t);
        el.__t = setTimeout(() => {
            el.classList.remove('show');
            el.style.opacity = '0';
        }, 2300);
    }

    function applyDockFontScale(pct, announce = false) {
        const clamped = Math.max(80, Math.min(160, Math.round(pct / 10) * 10));
        state.fontScalePct = clamped;
        try { localStorage.setItem('lexflow_dock_font_scale', String(clamped)); } catch (e) {}

        const dock = document.getElementById('lfStudyDock');
        if (dock) {
            dock.style.setProperty('--lf-dock-zoom', String(clamped / 100));
        }
        const label = document.getElementById('lfDockFontResetBtn');
        if (label) label.textContent = `${clamped}%`;

        markLsjResultsScalable();
        if (announce) showDockToast(`Study Dock text size: ${clamped}%`);
    }

    function markLsjResultsScalable() {
        const lm = document.getElementById('lfLsjModalOverlay');
        if (!lm) return;
        const lsjInput = lm.querySelector('input[type="text"], input[type="search"], input:not([type])');
        const bodyEl =
            lm.querySelector('#lfLsjResults, #lfLsjBody, .lf-lsj-results') ||
            (lsjInput && lsjInput.closest('div') && lsjInput.closest('div').parentElement ? lsjInput.closest('div').parentElement.nextElementSibling : null);
        if (bodyEl && !bodyEl.classList.contains('lf-dock-scale-children')) {
            bodyEl.classList.add('lf-dock-scale-children');
        }
    }

    function isParallelOpen() {
        const p = document.getElementById('parallelOriginalPane');
        return !!(p && !p.classList.contains('hidden'));
    }

    function captureMainScrollAnchor() {
        const mainEl = document.querySelector('main');
        const ed = document.getElementById('flowEditor');
        if (!mainEl || !ed || !ed.children.length) return null;

        let blk = null;
        try {
            if (typeof window.findTopVisibleVerseBlock === 'function') {
                blk = window.findTopVisibleVerseBlock();
            }
        } catch (e) {}

        if (!blk) {
            const targetTopY = mainEl.getBoundingClientRect().top + 102;
            const kids = ed.children;
            let lo = 0, hi = kids.length - 1, idx = 0;
            while (lo <= hi) {
                const mid = (lo + hi) >> 1;
                if (kids[mid].getBoundingClientRect().bottom < targetTopY) lo = mid + 1;
                else { idx = mid; hi = mid - 1; }
            }
            for (let i = idx; i < Math.min(kids.length, idx + 20); i++) {
                if (!kids[i].classList.contains('lex-chapter-banner')) { blk = kids[i]; break; }
            }
            if (!blk) blk = kids[idx] || null;
        }
        if (!blk || !blk.dataset) return null;
        const mTop = mainEl.getBoundingClientRect().top;
        return {
            blk,
            bookNum: blk.dataset.bookNum || '',
            chapterNum: blk.dataset.chapterNum || '',
            verseNum: blk.dataset.verseNum || '',
            offsetFromMainTop: blk.getBoundingClientRect().top - mTop
        };
    }

    function restoreMainScrollAnchor(snap) {
        if (!snap) return;
        const mainEl = document.querySelector('main');
        const ed = document.getElementById('flowEditor');
        if (!mainEl || !ed) return;
        let target = (snap.blk && ed.contains(snap.blk)) ? snap.blk : null;
        if (!target && snap.bookNum && snap.chapterNum) {
            target = ed.querySelector(
                `div[data-book-num="${snap.bookNum}"][data-chapter-num="${snap.chapterNum}"][data-verse-num="${snap.verseNum || 1}"]:not(.lex-chapter-banner)`
            ) || ed.querySelector(
                `div[data-book-num="${snap.bookNum}"][data-chapter-num="${snap.chapterNum}"]:not(.lex-chapter-banner)`
            );
        }
        if (!target) return;
        const mTop = mainEl.getBoundingClientRect().top;
        const curOffset = target.getBoundingClientRect().top - mTop;
        const delta = curOffset - snap.offsetFromMainTop;
        if (Math.abs(delta) > 0.5) {
            mainEl.scrollTop += delta;
        }
    }

    function setParallelOpen(shouldBeOpen) {
        if (typeof window.toggleParallelOriginalPane !== 'function') return Promise.resolve();
        if (isParallelOpen() !== shouldBeOpen) {
            return Promise.resolve(window.toggleParallelOriginalPane(shouldBeOpen));
        }
        return Promise.resolve();
    }

    function getActiveVerseFromWorkspace() {
        try {
            const blk =
                (typeof lastSelectedBlock !== 'undefined' && lastSelectedBlock && lastSelectedBlock.dataset && lastSelectedBlock.dataset.bookNum ? lastSelectedBlock : null) ||
                (typeof findTopVisibleVerseBlock === 'function' ? findTopVisibleVerseBlock() : null);

            if (blk && blk.dataset && blk.dataset.bookNum) {
                const bookNum = parseInt(blk.dataset.bookNum, 10) || 43;
                const chapter = parseInt(blk.dataset.chapterNum, 10) || 1;
                const verse = parseInt(blk.dataset.verseNum, 10) || 1;
                const bookName = blk.dataset.bookName || (typeof bibleBooksList !== 'undefined' && bibleBooksList[bookNum - 1] ? bibleBooksList[bookNum - 1].name : 'John');
                return { bookNum, bookName, chapter, verse };
            }
        } catch (e) {}
        return { bookNum: 43, bookName: 'John', chapter: 1, verse: 1 };
    }

    // -------------------------------------------------------------------------
    // 2. BUILD THE RIGHT-HAND STUDY DOCK SHELL
    // -------------------------------------------------------------------------
    function buildStudyDockDOM() {
        if (document.getElementById('lfStudyDock')) return;

        const mainEl = document.querySelector('main');
        const workspaceRow = mainEl && mainEl.parentElement;
        if (!workspaceRow) return;

        const dock = document.createElement('aside');
        dock.id = 'lfStudyDock';
        dock.className = 'glass-panel';
        dock.style.width = `${Math.max(340, Math.min(state.dockWidth, Math.floor(window.innerWidth * 0.6)))}px`;

        dock.innerHTML = `
            <div id="lfDockResizeHandle" title="Drag left or right to resize Study Dock"></div>

            <!-- Dock Top Bar -->
            <div class="px-3 py-2 border-b border-gray-200/80 dark:border-zinc-700/80 bg-white/60 dark:bg-zinc-900/60 flex flex-wrap items-center justify-between gap-1.5 shrink-0 select-none">
                <div class="flex items-center gap-1">
                    <button type="button" class="lf-dock-tab-btn active" data-dock-tab="lexicon" title="Unified Greek, Hebrew, LSJ & All-Lexicon Verse Search">
                        <i class="fa-solid fa-book-atlas text-[11px]"></i><span>Lexicon</span>
                    </button>
                    <button type="button" class="lf-dock-tab-btn" data-dock-tab="compare" title="Compare Bible translations side-by-side with divergence highlights">
                        <i class="fa-solid fa-code-compare text-[11px]"></i><span>Compare</span>
                    </button>
                    <button type="button" class="lf-dock-tab-btn" data-dock-tab="notes" title="Clause & Master Exegetical Notes">
                        <i class="fa-solid fa-note-sticky text-[11px]"></i><span>Notes</span>
                    </button>
                </div>

                <div class="flex items-center gap-1.5">
                    <div class="lf-dock-font-ctrl" title="Adjust Study Dock text size (click percentage to reset to 100%)">
                        <button type="button" id="lfDockFontDecBtn" class="lf-dock-font-btn" title="Smaller text">A−</button>
                        <button type="button" id="lfDockFontResetBtn" class="lf-dock-font-val" title="Reset text size to 100%">${state.fontScalePct}%</button>
                        <button type="button" id="lfDockFontIncBtn" class="lf-dock-font-btn" title="Larger text">A+</button>
                    </div>
                    <button type="button" id="lfDockOriginalSwitchBtn" class="px-2 py-1 rounded-lg text-[11px] font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/60 transition cursor-pointer" title="Switch right side to Side-by-Side Original Greek/Hebrew pane">
                        <i class="fa-solid fa-columns mr-1"></i>Original
                    </button>
                    <button type="button" id="lfDockPopOutBtn" class="px-2 py-1 rounded-lg text-[11px] font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200/80 dark:hover:bg-zinc-700 transition cursor-pointer" title="Pop current tool out into a full-screen window">
                        <i class="fa-solid fa-up-right-from-square"></i>
                    </button>
                    <button type="button" id="lfDockCloseBtn" class="px-2 py-1 rounded-lg text-sm font-bold text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer" title="Close Study Dock (${MOD}⇧D)">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>

            <!-- TAB 1: UNIFIED LEXICON STUDIO -->
            <div id="lfDockPanel_lexicon" class="flex-1 flex flex-col min-h-0 overflow-hidden">
                <div class="px-3 py-2 border-b border-gray-200/70 dark:border-zinc-700/70 bg-slate-50/80 dark:bg-zinc-900/50 flex flex-wrap items-center justify-between gap-1.5 shrink-0 select-none">
                    <div class="flex items-center flex-wrap gap-1.5">
                        <button type="button" class="lf-dock-sub-btn lf-sub-greek active" data-lex-sub="greek">Greek NT</button>
                        <button type="button" class="lf-dock-sub-btn" data-lex-sub="hebrew">Hebrew OT</button>
                        <button type="button" class="lf-dock-sub-btn lf-sub-lsj" data-lex-sub="lsj">LSJ (1940)</button>
                    </div>
                    <button type="button" id="lfDockVerseSearchShortcut" class="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/70 hover:bg-amber-500 hover:text-white text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-[11px] font-bold transition cursor-pointer" title="Search all lexicons for a Bible verse reference">
                        <i class="fa-solid fa-book-bible mr-1"></i>Verse Search
                    </button>
                </div>
                <div id="lfDockSlotGreek" class="flex-1 flex flex-col min-h-0 overflow-hidden">
                    <div class="p-6 text-center text-xs text-gray-500 dark:text-gray-400 space-y-3">
                        <div class="font-bold text-sm text-gray-800 dark:text-gray-100">Greek NT Lexicons (Thayer's &amp; Abbott-Smith)</div>
                        <p>Opens as a floating pop-out above your workspace so closing it returns you right to your open layout without losing Side-by-Side Original.</p>
                        <div class="flex flex-wrap items-center justify-center gap-2">
                            <button type="button" id="lfDockLaunchThayersBtn" class="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-sm cursor-pointer">
                                Open Thayer's Pop-Out
                            </button>
                            <button type="button" id="lfDockLaunchAbbottBtn" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm cursor-pointer">
                                Open Abbott-Smith Pop-Out
                            </button>
                        </div>
                    </div>
                </div>
                <div id="lfDockSlotHebrew" class="flex-1 flex flex-col min-h-0 overflow-hidden hidden">
                    <div class="p-6 text-center text-xs text-gray-500 dark:text-gray-400 space-y-3">
                        <div class="font-bold text-sm text-gray-800 dark:text-gray-100">Hebrew OT Lexicons (BDB &amp; Gesenius)</div>
                        <p>Opens directly to your locked or selected word in a floating pop-out above your workspace—closing it keeps everything behind it open.</p>
                        <div class="flex flex-wrap items-center justify-center gap-2">
                            <button type="button" id="lfDockLaunchBdbBtn" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm cursor-pointer">
                                Open BDB Pop-Out
                            </button>
                            <button type="button" id="lfDockLaunchGeseniusBtn" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm cursor-pointer">
                                Open Gesenius Pop-Out
                            </button>
                        </div>
                    </div>
                </div>
                <div id="lfDockSlotLsj" class="flex-1 flex flex-col min-h-0 overflow-hidden hidden">
                    <div class="p-6 text-center text-xs text-gray-500 dark:text-gray-400 space-y-3">
                        <div class="font-bold text-sm text-gray-800 dark:text-gray-100">LSJ Greek-English Lexicon (1940)</div>
                        <p>LSJ opens as a floating pop-out above your LXX &amp; Interlinear panels so one click closes it and returns you right where you were.</p>
                        <button type="button" id="lfDockLaunchLsjBtn" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm cursor-pointer">
                            Open LSJ Pop-Out
                        </button>
                    </div>
                </div>
            </div>

            <!-- TAB 2: MULTI-TRANSLATION & GREEK CRITICAL EDITIONS COMPARE -->
            <div id="lfDockPanel_compare" class="flex-1 flex flex-col min-h-0 overflow-hidden hidden">
                <div class="px-3.5 py-2.5 border-b border-gray-200/80 dark:border-zinc-700/80 bg-sky-50/70 dark:bg-zinc-900/60 space-y-2 shrink-0">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-1.5">
                            <button type="button" id="lfComparePrevBtn" class="glass-control px-2 py-1 text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer" title="Previous Verse"><i class="fa-solid fa-chevron-left"></i></button>
                            <span id="lfCompareRefLabel" class="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-800 border border-sky-200 dark:border-zinc-700 text-xs font-extrabold text-sky-800 dark:text-sky-300">John 1:1</span>
                            <button type="button" id="lfCompareNextBtn" class="glass-control px-2 py-1 text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer" title="Next Verse"><i class="fa-solid fa-chevron-right"></i></button>
                        </div>
                        <div class="lf-cmp-kind-seg" role="tablist" aria-label="Compare Mode Type">
                            <button type="button" class="lf-cmp-kind-btn ${state.compareMode === 'english' ? 'active' : ''}" data-cmp-kind="english" title="Compare English Bible Translations">English</button>
                            <button type="button" class="lf-cmp-kind-btn ${state.compareMode === 'greek' ? 'active' : ''}" data-cmp-kind="greek" title="Compare 6 Greek NT Critical Editions with Color-Coded Word, Order &amp; Parsing Highlights">Greek MSS</button>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button type="button" id="lfCompareSyncBtn" class="px-2.5 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950/70 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-[11px] font-bold transition cursor-pointer" title="Sync to the verse currently visible in your Bible workspace">
                                <i class="fa-solid fa-crosshairs mr-1"></i>Sync
                            </button>
                            <button type="button" id="lfCompareDivToggleBtn" class="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-[11px] font-bold transition cursor-pointer" title="Toggle visual difference highlights">
                                <i class="fa-solid fa-highlighter mr-1"></i>Diffs: On
                            </button>
                        </div>
                    </div>
                    <div id="lfCompareGreekBaseRow" class="${state.compareMode === 'greek' ? 'flex' : 'hidden'} flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div class="flex items-center gap-1.5">
                            <span class="font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300 text-[10px]">Base Edition:</span>
                            <select id="lfCompareGreekBaseSelect" class="glass-control px-2 py-0.5 text-[11px] font-bold text-violet-800 dark:text-violet-200 outline-none cursor-pointer" title="Choose the reference Greek critical edition to compare all other editions against">
                                <option value="SBLGNT" ${state.greekBaseEdition === 'SBLGNT' ? 'selected' : ''}>SBLGNT (2010)</option>
                                <option value="SRGNT" ${state.greekBaseEdition === 'SRGNT' ? 'selected' : ''}>SRGNT (2022)</option>
                                <option value="N1904" ${state.greekBaseEdition === 'N1904' ? 'selected' : ''}>Nestle 1904</option>
                                <option value="TISCH" ${state.greekBaseEdition === 'TISCH' ? 'selected' : ''}>Tischendorf 8th</option>
                                <option value="WH" ${state.greekBaseEdition === 'WH' ? 'selected' : ''}>Westcott–Hort (1881)</option>
                                <option value="RP2018" ${state.greekBaseEdition === 'RP2018' ? 'selected' : ''}>RP 2018 (Byzantine)</option>
                            </select>
                        </div>
                        <span class="text-[10.5px] text-gray-500 dark:text-gray-400">Hover any highlighted word for exact delta</span>
                    </div>
                    <div id="lfCompareTransPills" class="flex flex-wrap items-center gap-1.5"></div>
                </div>
                <div id="lfCompareContent" class="flex-1 p-3.5 overflow-y-auto custom-scrollbar space-y-2.5"></div>
            </div>

            <!-- TAB 3: DOCKED EXEGETICAL NOTES -->
            <div id="lfDockPanel_notes" class="flex-1 flex flex-col min-h-0 overflow-hidden hidden">
                <div class="px-3 py-2 border-b border-gray-200/70 dark:border-zinc-700/70 bg-amber-50/70 dark:bg-zinc-900/50 flex items-center justify-between gap-2 shrink-0 select-none">
                    <div class="flex items-center gap-1.5">
                        <button type="button" class="lf-dock-sub-btn lf-sub-notes active" data-notes-sub="master">Master Notes</button>
                        <button type="button" class="lf-dock-sub-btn lf-sub-notes" data-notes-sub="clause">Active Clause Notes</button>
                    </div>
                    <span class="text-[11px] text-gray-500 dark:text-gray-400">Auto-saved</span>
                </div>
                <div id="lfDockSlotNotesMaster" class="flex-1 flex flex-col min-h-0 overflow-hidden"></div>
                <div id="lfDockSlotNotesClause" class="flex-1 flex flex-col min-h-0 overflow-hidden hidden"></div>
            </div>
        `;

        workspaceRow.appendChild(dock);

        // Wire dock header buttons
        dock.querySelectorAll('.lf-dock-tab-btn').forEach((btn) => {
            btn.addEventListener('click', () => setDockTab(btn.dataset.dockTab));
        });
        dock.querySelectorAll('[data-lex-sub]').forEach((btn) => {
            btn.addEventListener('click', () => setLexSubTab(btn.dataset.lexSub, true));
        });
        dock.querySelectorAll('[data-notes-sub]').forEach((btn) => {
            btn.addEventListener('click', () => setNotesSubTab(btn.dataset.notesSub));
        });

        // Wire Font Size Adjuster buttons
        document.getElementById('lfDockFontDecBtn').addEventListener('click', () => applyDockFontScale(state.fontScalePct - 10, true));
        document.getElementById('lfDockFontIncBtn').addEventListener('click', () => applyDockFontScale(state.fontScalePct + 10, true));
        document.getElementById('lfDockFontResetBtn').addEventListener('click', () => applyDockFontScale(100, true));

        document.getElementById('lfDockCloseBtn').addEventListener('click', () => closeStudyDock());
        document.getElementById('lfDockPopOutBtn').addEventListener('click', () => popOutActiveDockContent());
        document.getElementById('lfDockOriginalSwitchBtn').addEventListener('click', () => {
            const snap = captureMainScrollAnchor();
            state.autoClosedParallel = false;
            closeStudyDock(snap, true);
            restoreMainScrollAnchor(snap);
            setParallelOpen(true).then(() => {
                restoreMainScrollAnchor(snap);
                requestAnimationFrame(() => restoreMainScrollAnchor(snap));
            });
            showDockToast('Switched right pane to Side-by-Side Original Language');
        });

        document.getElementById('lfDockVerseSearchShortcut').addEventListener('click', () => {
            const ref = getActiveVerseFromWorkspace();
            const q = `${ref.bookName} ${ref.chapter}:${ref.verse}`;
            if (typeof window.lfOpenAllLexiconScriptureSearch === 'function') {
                window.lfOpenAllLexiconScriptureSearch(q);
            }
        });

        document.getElementById('lfDockLaunchThayersBtn')?.addEventListener('click', () => {
            if (typeof window.openThayersModal === 'function') {
                window.openThayersModal('').then(() => {
                    if (typeof window.setGreekLexiconSourceMode === 'function') window.setGreekLexiconSourceMode('thayers');
                });
            }
        });
        document.getElementById('lfDockLaunchAbbottBtn')?.addEventListener('click', () => {
            if (typeof window.openThayersModal === 'function') {
                window.openThayersModal('').then(() => {
                    if (typeof window.setGreekLexiconSourceMode === 'function') window.setGreekLexiconSourceMode('abbott');
                });
            }
        });
        document.getElementById('lfDockLaunchBdbBtn')?.addEventListener('click', () => {
            if (typeof window.openBdbModal === 'function') {
                window.openBdbModal('').then(() => {
                    if (typeof window.setHebrewLexiconSourceMode === 'function') window.setHebrewLexiconSourceMode('bdb');
                });
            }
        });
        document.getElementById('lfDockLaunchGeseniusBtn')?.addEventListener('click', () => {
            if (typeof window.openBdbModal === 'function') {
                window.openBdbModal('').then(() => {
                    if (typeof window.setHebrewLexiconSourceMode === 'function') window.setHebrewLexiconSourceMode('gesenius');
                });
            }
        });
        document.getElementById('lfDockLaunchLsjBtn')?.addEventListener('click', () => {
            triggerNativeLsjOpen();
        });

        // Wire Compare controls
        document.getElementById('lfComparePrevBtn').addEventListener('click', () => stepCompareVerse(-1));
        document.getElementById('lfCompareNextBtn').addEventListener('click', () => stepCompareVerse(1));
        document.getElementById('lfCompareSyncBtn').addEventListener('click', () => {
            state.compareRef = getActiveVerseFromWorkspace();
            renderCompareTab();
        });
        document.getElementById('lfCompareDivToggleBtn').addEventListener('click', () => {
            state.highlightDivergence = !state.highlightDivergence;
            const b = document.getElementById('lfCompareDivToggleBtn');
            if (b) b.innerHTML = `<i class="fa-solid fa-highlighter mr-1"></i>Diffs: ${state.highlightDivergence ? 'On' : 'Off'}`;
            renderCompareTab();
        });
        dock.querySelectorAll('[data-cmp-kind]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const nextKind = btn.dataset.cmpKind === 'greek' ? 'greek' : 'english';
                if (state.compareMode === nextKind) return;
                state.compareMode = nextKind;
                try { localStorage.setItem('lexflow_dock_compare_kind_v1', nextKind); } catch (e) {}
                dock.querySelectorAll('[data-cmp-kind]').forEach((b) => b.classList.toggle('active', b.dataset.cmpKind === nextKind));
                const baseRow = document.getElementById('lfCompareGreekBaseRow');
                if (baseRow) {
                    baseRow.classList.toggle('hidden', nextKind !== 'greek');
                    baseRow.classList.toggle('flex', nextKind === 'greek');
                }
                hideGreekDiffPopover();
                renderCompareTab();
            });
        });
        document.getElementById('lfCompareGreekBaseSelect')?.addEventListener('change', (e) => {
            state.greekBaseEdition = e.target.value || 'SBLGNT';
            state.enabledGreekEditions.add(state.greekBaseEdition);
            try {
                localStorage.setItem('lexflow_dock_greek_base_v1', state.greekBaseEdition);
                localStorage.setItem('lexflow_dock_greek_editions_v1', JSON.stringify(Array.from(state.enabledGreekEditions)));
            } catch (err) {}
            hideGreekDiffPopover();
            renderCompareTab();
        });

        applyDockFontScale(state.fontScalePct, false);
        renderCompareTranslationPills();
        wireDockResizeHandle();
    }

    function wireDockResizeHandle() {
        const handle = document.getElementById('lfDockResizeHandle');
        const dock = document.getElementById('lfStudyDock');
        if (!handle || !dock) return;

        let startX = 0;
        let startW = 0;

        const onMove = (e) => {
            const dx = startX - e.clientX;
            const minW = 340;
            const maxW = Math.floor(window.innerWidth * 0.65);
            const nextW = Math.max(minW, Math.min(maxW, startW + dx));
            dock.style.width = `${nextW}px`;
            state.dockWidth = nextW;
        };

        const onUp = () => {
            handle.classList.remove('dragging');
            document.body.style.userSelect = '';
            document.body.style.cursor = '';
            try { localStorage.setItem('lexflow_dock_width', String(state.dockWidth)); } catch (e) {}
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };

        handle.addEventListener('mousedown', (e) => {
            e.preventDefault();
            startX = e.clientX;
            startW = dock.getBoundingClientRect().width;
            handle.classList.add('dragging');
            document.body.style.userSelect = 'none';
            document.body.style.cursor = 'col-resize';
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
        });
    }

    // -------------------------------------------------------------------------
    // 3. DOCKING / UNDOCKING NATIVE LEXFLOW MODALS & DRAWERS SAFELY
    // -------------------------------------------------------------------------
    function dockNativeElement(el, slotId, hostClass) {
        const slot = document.getElementById(slotId);
        if (!el || !slot) return false;
        if (el.parentElement !== slot) {
            slot.innerHTML = '';
            slot.appendChild(el);
        }
        el.classList.add(hostClass);
        return true;
    }

    function undockNativeElement(el, hostClass) {
        if (!el) return;
        el.classList.remove(hostClass);
        if (el.parentElement !== document.body) {
            document.body.appendChild(el);
        }
    }

    let isClosingLsjOverlay = false;

    function isLsjOverlayVisible(lm) {
        if (!lm) return false;
        if (lm.classList.contains('lf-lsj-force-closed')) return false;
        try {
            const cs = getComputedStyle(lm);
            return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) !== 0;
        } catch (e) {
            return lm.classList.contains('open');
        }
    }

    function ensureFloatingLsjOnTop(lm) {
        if (!lm) return;
        const needsUndock = lm.classList.contains('lf-docked-modal-host');
        const needsReparent = lm.parentElement !== document.body;
        const needsZ = lm.style.getPropertyValue('z-index') !== '2147483500' || lm.style.getPropertyPriority('z-index') !== 'important';
        if (!needsUndock && !needsReparent && !needsZ) return;

        const prevSuppress = state.suppressObservers;
        state.suppressObservers = true;
        try {
            if (needsUndock) lm.classList.remove('lf-docked-modal-host');
            if (needsReparent) document.body.appendChild(lm);
            if (needsZ) lm.style.setProperty('z-index', '2147483500', 'important');
        } finally {
            setTimeout(() => { state.suppressObservers = prevSuppress; }, 0);
        }
    }

    function prepareLsjOverlayForOpen(lm, forceShow) {
        if (!lm) return;
        const prevSuppress = state.suppressObservers;
        state.suppressObservers = true;
        try {
            lm.classList.remove('lf-lsj-force-closed', 'hidden', 'lf-docked-modal-host');
            delete lm.dataset.lfForceHidden;
            // CRITICAL: LexFlow's native LSJ modal opens/closes via CSS class `.modal.open` (NOT inline display).
            // Always strip any inline `display: none` so `.modal.open` can display cleanly on every reopen.
            if (lm.style.getPropertyValue('display') === 'none') {
                lm.style.removeProperty('display');
            }
            if (forceShow) {
                lm.classList.add('open');
                try {
                    if (getComputedStyle(lm).display === 'none') {
                        lm.style.display = 'flex';
                    }
                } catch (e) {}
            }
            ensureFloatingLsjOnTop(lm);
            wireLsjCloseHandlers(lm);
        } finally {
            setTimeout(() => { state.suppressObservers = prevSuppress; }, 0);
        }
    }

    function findLsjCloseButton(lm) {
        if (!lm) return null;
        const btns = lm.querySelectorAll('button, [role="button"]');
        for (let i = 0; i < btns.length; i++) {
            const btn = btns[i];
            if (btn.closest('.lf-scripture-hit-card, .lf-scripture-back-bar, .lf-lsj-cite-jump-bar')) continue;
            const txt = (btn.textContent || '').trim();
            const meta = `${btn.id || ''} ${btn.className || ''} ${btn.title || ''} ${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('onclick') || ''}`.toLowerCase();
            if (/^[×✕✖x]$/.test(txt) || /\bclose\b|closelsj|fa-xmark|fa-times/.test(meta) || btn.querySelector('.fa-xmark, .fa-times')) {
                return btn;
            }
        }
        return null;
    }

    function closeFloatingLsjModal(skipNativeClick) {
        const lm = document.getElementById('lfLsjModalOverlay');
        if (!lm || isClosingLsjOverlay) return false;

        isClosingLsjOverlay = true;
        const prevSuppress = state.suppressObservers;
        state.suppressObservers = true;
        try {
            if (document.activeElement && lm.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
                document.activeElement.blur();
            }

            // Let native close button handler run first (when triggered via Esc or backdrop) so internal LSJ state resets cleanly
            if (!skipNativeClick) {
                const nativeCloseBtn = findLsjCloseButton(lm);
                if (nativeCloseBtn) {
                    try { nativeCloseBtn.click(); } catch (e) {}
                }
            }

            ['closeLsjModal', 'closeLSJModal', 'hideLsjModal'].forEach((fn) => {
                if (typeof window[fn] === 'function') {
                    try { window[fn](); } catch (e) {}
                }
            });

            // Native LSJ uses `.modal.open` — close it by removing `.open` and clearing any inline `display` override!
            lm.classList.remove('open', 'show', 'active', 'lf-docked-modal-host');
            delete lm.dataset.lfForceHidden;
            lm.style.removeProperty('display');

            // Only use class fallback if `.modal` without `.open` still computes as visible
            try {
                if (getComputedStyle(lm).display !== 'none') {
                    lm.classList.add('lf-lsj-force-closed');
                }
            } catch (e) {}

            // Allow citation highlight to re-evaluate cleanly on next open
            lm.querySelectorAll('[data-lf-lsj-auto-sig]').forEach((el) => {
                delete el.dataset.lfLsjAutoSig;
            });

            if (document.body && document.body.style.overflow === 'hidden') {
                document.body.style.overflow = '';
            }
            return true;
        } finally {
            setTimeout(() => {
                state.suppressObservers = prevSuppress;
                isClosingLsjOverlay = false;
            }, 40);
        }
    }

    function wireLsjCloseHandlers(lm) {
        if (!lm || lm.__lfCloseHandlersBound) return;
        lm.__lfCloseHandlersBound = true;

        lm.addEventListener('click', (e) => {
            if (!isLsjOverlayVisible(lm)) return;

            // Clicking the dimmed backdrop outside the modal card closes LSJ cleanly
            if (e.target === lm) {
                setTimeout(() => {
                    if (isLsjOverlayVisible(lm)) closeFloatingLsjModal(false);
                }, 15);
                return;
            }

            const btn = e.target && e.target.closest('button, [role="button"]');
            if (!btn || !lm.contains(btn)) return;
            if (btn.closest('.lf-scripture-hit-card, .lf-scripture-back-bar, .lf-lsj-cite-jump-bar')) return;

            const txt = (btn.textContent || '').trim();
            const meta = `${btn.id || ''} ${btn.className || ''} ${btn.title || ''} ${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('onclick') || ''}`.toLowerCase();
            const isCloseBtn =
                /^[×✕✖x]$/.test(txt) ||
                /\bclose\b|closelsj|fa-xmark|fa-times/.test(meta) ||
                Boolean(btn.querySelector('.fa-xmark, .fa-times'));

            if (isCloseBtn) {
                // Allow the native click handler to run first, then guarantee `.open` is removed & no inline display:none remains
                setTimeout(() => {
                    if (isLsjOverlayVisible(lm) || lm.style.getPropertyValue('display') === 'none') {
                        closeFloatingLsjModal(true);
                    }
                }, 20);
            }
        }, true);
    }

    function hookGlobalOpenLsjModal() {
        if (typeof window.openLsjModal === 'function' && !window.openLsjModal.__lfDockFloatWrapped) {
            const origOpen = window.openLsjModal;
            const wrapped = function (...args) {
                const beforeLm = document.getElementById('lfLsjModalOverlay');
                if (beforeLm) prepareLsjOverlayForOpen(beforeLm, false);
                const result = origOpen.apply(this, args);
                const afterLm = document.getElementById('lfLsjModalOverlay');
                if (afterLm) prepareLsjOverlayForOpen(afterLm, true);
                setTimeout(() => {
                    const lateLm = document.getElementById('lfLsjModalOverlay');
                    if (lateLm && !isClosingLsjOverlay) prepareLsjOverlayForOpen(lateLm, true);
                }, 60);
                return result;
            };
            wrapped.__lfDockFloatWrapped = true;
            window.openLsjModal = wrapped;
        }
    }

    function ensureFloatingLexModal(el) {
        if (!el) return;
        if (el.classList.contains('lf-docked-modal-host')) {
            el.classList.remove('lf-docked-modal-host');
        }
        if (el.parentElement !== document.body) {
            document.body.appendChild(el);
        }
        el.style.setProperty('z-index', '2147483490', 'important');
    }

    function dockAllSupportedPanels() {
        state.suppressObservers = true;
        try {
            // Keep Greek (Thayer's/Abbott-Smith), Hebrew (BDB/Gesenius), and LSJ as floating pop-out windows
            // so opening & closing any lexicon leaves Side-by-Side Original, LXX, and Study Dock untouched behind it.
            ensureFloatingLexModal(document.getElementById('thayersModal'));
            ensureFloatingLexModal(document.getElementById('bdbModal'));

            const lm = document.getElementById('lfLsjModalOverlay');
            if (lm && lm.classList.contains('lf-docked-modal-host')) {
                ensureFloatingLsjOnTop(lm);
            }

            const mn = document.getElementById('masterNoteDrawer');
            if (mn && state.poppedOutTarget !== 'master') dockNativeElement(mn, 'lfDockSlotNotesMaster', 'lf-docked-drawer-host');

            const cn = document.getElementById('exegeticalNoteDrawer');
            if (cn && state.poppedOutTarget !== 'clause') dockNativeElement(cn, 'lfDockSlotNotesClause', 'lf-docked-drawer-host');
        } finally {
            setTimeout(() => { state.suppressObservers = false; }, 60);
        }
    }

    function triggerNativeLsjOpen() {
        const existing = document.getElementById('lfLsjModalOverlay');
        if (existing) {
            prepareLsjOverlayForOpen(existing, true);
            return;
        }
        if (typeof window.openLsjModal === 'function') {
            window.openLsjModal('');
        } else {
            const lsjBtn = Array.from(document.querySelectorAll('button')).find((b) => /\bLSJ\b/.test(b.textContent || '') && !b.closest('#lfStudyDock, #lfCmdPaletteOverlay, #lfResearchQuickBar'));
            if (lsjBtn) lsjBtn.click();
        }
        setTimeout(() => {
            const lm = document.getElementById('lfLsjModalOverlay');
            if (lm) prepareLsjOverlayForOpen(lm, true);
        }, 80);
    }

    function openStudyDock(tabName, subTabName) {
        const snap = captureMainScrollAnchor();
        buildStudyDockDOM();
        dockAllSupportedPanels();

        if (window.innerWidth < 1540 && isParallelOpen()) {
            state.autoClosedParallel = true;
            setParallelOpen(false);
        }

        const dock = document.getElementById('lfStudyDock');
        if (!dock) return;
        dock.classList.add('open');
        document.body.classList.add('lf-dock-open');
        state.isOpen = true;
        updateTopDockButtonUI();

        restoreMainScrollAnchor(snap);
        requestAnimationFrame(() => restoreMainScrollAnchor(snap));

        if (tabName) {
            setDockTab(tabName, subTabName);
        } else {
            setDockTab(state.activeTab);
        }
    }

    function closeStudyDock(externalSnap = null, skipAutoRestoreParallel = false) {
        hideGreekDiffPopover();
        const snap = externalSnap || captureMainScrollAnchor();
        const dock = document.getElementById('lfStudyDock');
        if (dock) dock.classList.remove('open');
        document.body.classList.remove('lf-dock-open');
        state.isOpen = false;
        updateTopDockButtonUI();

        // Immediately restore exact scroll anchor so widening <main> never clamps scrollTop to Revelation 22!
        restoreMainScrollAnchor(snap);
        requestAnimationFrame(() => restoreMainScrollAnchor(snap));

        if (!skipAutoRestoreParallel && state.autoClosedParallel) {
            state.autoClosedParallel = false;
            setParallelOpen(true).then(() => {
                restoreMainScrollAnchor(snap);
                requestAnimationFrame(() => restoreMainScrollAnchor(snap));
            });
        }
    }

    function setDockTab(tabName, subTabName) {
        state.activeTab = tabName || 'lexicon';
        const dock = document.getElementById('lfStudyDock');
        if (!dock) return;

        dock.querySelectorAll('.lf-dock-tab-btn').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.dockTab === state.activeTab);
        });

        ['lexicon', 'compare', 'notes'].forEach((t) => {
            const panel = document.getElementById(`lfDockPanel_${t}`);
            if (panel) panel.classList.toggle('hidden', t !== state.activeTab);
        });

        const popBtn = document.getElementById('lfDockPopOutBtn');
        if (popBtn) popBtn.classList.toggle('hidden', state.activeTab === 'compare');

        if (state.activeTab === 'lexicon') {
            let chosenSub = subTabName;
            if (!chosenSub) {
                const ref = getActiveVerseFromWorkspace();
                chosenSub = (ref.bookNum <= 39) ? 'hebrew' : 'greek';
            }
            setLexSubTab(chosenSub, Boolean(subTabName));
        } else if (state.activeTab === 'compare') {
            state.compareRef = getActiveVerseFromWorkspace();
            renderCompareTab();
        } else if (state.activeTab === 'notes') {
            setNotesSubTab(subTabName || state.activeNotesSub);
        }
    }

    function setLexSubTab(sub, initIfEmpty) {
        state.activeLexSub = sub || 'greek';
        const dock = document.getElementById('lfStudyDock');
        if (!dock) return;

        dock.querySelectorAll('[data-lex-sub]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.lexSub === state.activeLexSub);
        });

        const slots = {
            greek: document.getElementById('lfDockSlotGreek'),
            hebrew: document.getElementById('lfDockSlotHebrew'),
            lsj: document.getElementById('lfDockSlotLsj')
        };
        Object.keys(slots).forEach((k) => {
            if (slots[k]) slots[k].classList.toggle('hidden', k !== state.activeLexSub);
        });

        state.suppressObservers = true;
        try {
            if (state.activeLexSub === 'greek') {
                ensureFloatingLexModal(document.getElementById('thayersModal'));
                if (initIfEmpty && typeof window.openThayersModal === 'function') {
                    window.openThayersModal('');
                }
            } else if (state.activeLexSub === 'hebrew') {
                ensureFloatingLexModal(document.getElementById('bdbModal'));
                if (initIfEmpty && typeof window.openBdbModal === 'function') {
                    window.openBdbModal('');
                }
            } else if (state.activeLexSub === 'lsj') {
                triggerNativeLsjOpen();
            }
        } finally {
            setTimeout(() => { state.suppressObservers = false; }, 80);
        }
    }

    function setNotesSubTab(sub) {
        state.activeNotesSub = sub || 'master';
        const dock = document.getElementById('lfStudyDock');
        if (!dock) return;

        dock.querySelectorAll('[data-notes-sub]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.notesSub === state.activeNotesSub);
        });

        const masterSlot = document.getElementById('lfDockSlotNotesMaster');
        const clauseSlot = document.getElementById('lfDockSlotNotesClause');
        if (masterSlot) masterSlot.classList.toggle('hidden', state.activeNotesSub !== 'master');
        if (clauseSlot) clauseSlot.classList.toggle('hidden', state.activeNotesSub !== 'clause');

        state.suppressObservers = true;
        try {
            if (state.activeNotesSub === 'master') {
                const mn = document.getElementById('masterNoteDrawer');
                if (mn) {
                    dockNativeElement(mn, 'lfDockSlotNotesMaster', 'lf-docked-drawer-host');
                    mn.classList.add('open');
                }
            } else {
                const cn = document.getElementById('exegeticalNoteDrawer');
                if (cn) {
                    dockNativeElement(cn, 'lfDockSlotNotesClause', 'lf-docked-drawer-host');
                    cn.classList.add('open');
                }
            }
        } finally {
            setTimeout(() => { state.suppressObservers = false; }, 80);
        }
    }

    function popOutActiveDockContent() {
        let target = null;
        let el = null;
        let hostClass = 'lf-docked-modal-host';

        if (state.activeTab === 'lexicon') {
            target = state.activeLexSub;
            if (target === 'greek') el = document.getElementById('thayersModal');
            else if (target === 'hebrew') el = document.getElementById('bdbModal');
            else if (target === 'lsj') el = document.getElementById('lfLsjModalOverlay');
        } else if (state.activeTab === 'notes') {
            target = state.activeNotesSub;
            hostClass = 'lf-docked-drawer-host';
            el = target === 'clause' ? document.getElementById('exegeticalNoteDrawer') : document.getElementById('masterNoteDrawer');
        }

        if (!el) return;
        state.poppedOutTarget = target;
        state.suppressObservers = true;
        try {
            undockNativeElement(el, hostClass);
            if (hostClass === 'lf-docked-modal-host') {
                el.classList.remove('hidden');
                if (target === 'lsj') el.style.display = 'flex';
            } else {
                el.classList.add('open');
            }
            closeStudyDock();
        } finally {
            setTimeout(() => { state.suppressObservers = false; }, 120);
        }
        showDockToast('Popped out full-screen — closing it will re-dock it automatically');
    }

    // -------------------------------------------------------------------------
    // 4. INTERCEPT NATIVE MODAL / DRAWER OPENS SO THEY DOCK AUTOMATICALLY
    // -------------------------------------------------------------------------
    function watchNativePanelsForAutoDock() {
        const tm = document.getElementById('thayersModal');
        const bm = document.getElementById('bdbModal');
        const mn = document.getElementById('masterNoteDrawer');
        const cn = document.getElementById('exegeticalNoteDrawer');

        const watchModal = (el, subName) => {
            if (!el) return;
            const obs = new MutationObserver(() => {
                if (state.suppressObservers) return;
                const isHidden = el.classList.contains('hidden');
                if (state.poppedOutTarget === subName) {
                    if (isHidden) {
                        state.poppedOutTarget = null;
                        dockAllSupportedPanels();
                    }
                    return;
                }
                if (!isHidden && state.autoDockPopups) {
                    openStudyDock('lexicon', subName);
                }
            });
            obs.observe(el, { attributes: true, attributeFilter: ['class'] });
        };

        const watchDrawer = (el, subName) => {
            if (!el) return;
            const obs = new MutationObserver(() => {
                if (state.suppressObservers) return;
                const isOpen = el.classList.contains('open');
                if (state.poppedOutTarget === subName) {
                    if (!isOpen) {
                        state.poppedOutTarget = null;
                        dockAllSupportedPanels();
                    }
                    return;
                }
                if (isOpen && state.autoDockPopups) {
                    openStudyDock('notes', subName);
                }
            });
            obs.observe(el, { attributes: true, attributeFilter: ['class'] });
        };

        // Keep Thayer's/Abbott-Smith and BDB/Gesenius as floating pop-out windows (never hijack into Study Dock)
        [tm, bm].forEach((mEl) => {
            if (!mEl) return;
            ensureFloatingLexModal(mEl);
            if (!mEl.dataset.lfBackdropCloseBound) {
                mEl.dataset.lfBackdropCloseBound = '1';
                mEl.addEventListener('click', (e) => {
                    if (e.target !== mEl) return;
                    if (mEl.id === 'bdbModal' && typeof window.closeBdbModal === 'function') window.closeBdbModal();
                    else if (mEl.id === 'thayersModal' && typeof window.closeThayersModal === 'function') window.closeThayersModal();
                    else mEl.classList.add('hidden');
                });
            }
        });
        watchDrawer(mn, 'master');
        watchDrawer(cn, 'clause');

        const keepLsjFloatingAboveLxx = (lm) => {
            if (!lm || lm.__lfFloatWatched) return;
            lm.__lfFloatWatched = true;
            ensureFloatingLsjOnTop(lm);
            wireLsjCloseHandlers(lm);
            const obs = new MutationObserver(() => {
                if (state.suppressObservers || isClosingLsjOverlay) return;
                const hasOpenClass = lm.classList.contains('open');
                const displayVal = lm.style.getPropertyValue('display');
                const wantsOpen = hasOpenClass || (displayVal && displayVal !== 'none');

                if (wantsOpen) {
                    if (
                        displayVal === 'none' ||
                        lm.classList.contains('hidden') ||
                        lm.classList.contains('lf-lsj-force-closed') ||
                        lm.classList.contains('lf-docked-modal-host') ||
                        lm.dataset.lfForceHidden === '1'
                    ) {
                        prepareLsjOverlayForOpen(lm, true);
                        return;
                    }
                    ensureFloatingLsjOnTop(lm);
                }
            });
            obs.observe(lm, { attributes: true, attributeFilter: ['style', 'class'] });
        };

        const existingLsj = document.getElementById('lfLsjModalOverlay');
        if (existingLsj) keepLsjFloatingAboveLxx(existingLsj);

        const bodyObs = new MutationObserver(() => {
            const lm = document.getElementById('lfLsjModalOverlay');
            if (lm && !lm.__lfFloatWatched) {
                keepLsjFloatingAboveLxx(lm);
            }
            hookGlobalOpenLsjModal();
        });
        bodyObs.observe(document.body, { childList: true });

        hookGlobalOpenLsjModal();
        setTimeout(hookGlobalOpenLsjModal, 400);
        setTimeout(hookGlobalOpenLsjModal, 1500);

        // Before ANY external LSJ button's native handler runs, strip stale hidden / !important flags so LSJ always reopens
        document.addEventListener('click', (e) => {
            const btn = e.target && e.target.closest('button, [role="button"], a');
            if (!btn) return;
            if (btn.closest('#lfLsjModalOverlay')) return;
            const txt = `${btn.id || ''} ${btn.className || ''} ${btn.title || ''} ${btn.textContent || ''}`.toLowerCase();
            if (/\blsj\b/.test(txt)) {
                const lm = document.getElementById('lfLsjModalOverlay');
                if (lm) {
                    prepareLsjOverlayForOpen(lm, false);
                }
            }
        }, true);

        const parallelPane = document.getElementById('parallelOriginalPane');
        if (parallelPane) {
            const pObs = new MutationObserver(() => {
                if (!parallelPane.classList.contains('hidden') && state.isOpen && window.innerWidth < 1540) {
                    state.autoClosedParallel = false;
                    closeStudyDock();
                }
            });
            pObs.observe(parallelPane, { attributes: true, attributeFilter: ['class'] });
        }
    }

    // -------------------------------------------------------------------------
    // 5. MULTI-TRANSLATION COMPARE & DIVERGENCE ENGINE (TAB 2)
    // -------------------------------------------------------------------------
    function renderCompareTranslationPills() {
        const wrap = document.getElementById('lfCompareTransPills');
        if (!wrap) return;
        const isOt = state.compareRef.bookNum <= 39;
        const ordered = getOrderedDockTranslations(isOt);
        const prefSlug = typeof window.getPreferredBibleVersion === 'function' ? window.getPreferredBibleVersion() : (ordered[0] ? ordered[0].slug : '');
        const mode = localStorage.getItem('lexflow_dock_compare_mode_v3') || 'top5';

        const modePills = `
            <button type="button" class="lf-compare-pill ${mode === 'top5' ? 'on' : ''}" data-preset="top5" style="${mode === 'top5' ? 'background:#4f46e5;border-color:#4f46e5;' : ''}" title="Show your Top 5 Bibles in your Preferred dropdown order">★ Top 5</button>
            <button type="button" class="lf-compare-pill ${mode === 'all' ? 'on' : ''}" data-preset="all" style="${mode === 'all' ? 'background:#0f766e;border-color:#0f766e;' : ''}" title="Show all translations in your Preferred dropdown order">All</button>
        `;

        wrap.innerHTML = modePills + ordered.map((t) => {
            const on = state.enabledTranslations.has(t.slug);
            const star = (t.slug === prefSlug) ? '★ ' : '';
            return `<button type="button" class="lf-compare-pill ${on ? 'on' : ''}" data-slug="${t.slug}" title="${escapeHtml(t.full)}">${star}${t.name}</button>`;
        }).join('');

        wrap.querySelectorAll('[data-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const preset = btn.dataset.preset;
                if (preset === 'top5') {
                    state.enabledTranslations = getTopNPreferredDockSet(5, isOt);
                    saveDockCompareSlugs('top5');
                } else {
                    state.enabledTranslations = new Set(ordered.map((t) => t.slug));
                    saveDockCompareSlugs('all');
                }
                renderCompareTranslationPills();
                renderCompareTab();
            });
        });

        wrap.querySelectorAll('.lf-compare-pill[data-slug]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const slug = btn.dataset.slug;
                if (state.enabledTranslations.has(slug)) {
                    if (state.enabledTranslations.size > 1) state.enabledTranslations.delete(slug);
                } else {
                    state.enabledTranslations.add(slug);
                }
                saveDockCompareSlugs('custom');
                renderCompareTranslationPills();
                renderCompareTab();
            });
        });
    }

    function cleanDockRemoteText(rawText, slug) {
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

    async function fetchTranslationChapter(slug, bookNum, chapter) {
        const key = `${slug}_${bookNum}_${chapter}`;
        if (chapterTextCache.has(key)) return chapterTextCache.get(key);

        const verseMap = new Map();

        // 1. EMTV: Strictly NT from true EMTV XML (NEVER read scriptureDataCache.fullVerses.emtv which holds whichever English Bible is active!)
        if (slug === 'EMTV') {
            if (bookNum < 40) return verseMap;
            try {
                if (typeof window.getEmtvXmlDoc === 'function') {
                    const doc = await window.getEmtvXmlDoc(true);
                    if (doc && typeof window.extractVersesFromEmtvXml === 'function') {
                        const rows = window.extractVersesFromEmtvXml(doc, { bookNum, chapter, startVerse: 1, endVerse: 200 });
                        if (Array.isArray(rows)) {
                            rows.forEach((r) => {
                                if (r.verse && r.text) verseMap.set(r.verse, r.text);
                            });
                        }
                    }
                }
            } catch (e) {}
            if (verseMap.size > 0) chapterTextCache.set(key, verseMap);
            return verseMap;
        }

        // 2. Check in-memory 66-book cache first (instant!)
        try {
            const full66 = (typeof scriptureDataCache !== 'undefined' && scriptureDataCache.engFull66BySlug)
                ? scriptureDataCache.engFull66BySlug[slug]
                : null;
            if (Array.isArray(full66) && full66.length > 0) {
                for (let i = 0; i < full66.length; i++) {
                    const v = full66[i];
                    if (v.bookNum === bookNum && v.chapter === chapter && v.text) {
                        verseMap.set(v.verse, v.text);
                    }
                }
                if (verseMap.size > 0) {
                    chapterTextCache.set(key, verseMap);
                    return verseMap;
                }
            }
        } catch (e) {}

        const meta = TRANSLATIONS.find((t) => t.slug === slug);
        const usfmCode = DOCK_USFM_BY_NUM[bookNum] || '';

        const tryHelloAoChapter = async () => {
            const ids = (meta && Array.isArray(meta.helloIds)) ? meta.helloIds : [];
            if (!ids.length || !usfmCode) return false;
            for (let i = 0; i < ids.length; i++) {
                try {
                    const res = await fetch(`https://bible.helloao.org/api/${ids[i]}/${usfmCode}/${chapter}.simple.json`);
                    if (!res.ok) continue;
                    const data = await res.json();
                    const items = (data && data.chapter && Array.isArray(data.chapter.content)) ? data.chapter.content : [];
                    items.forEach((it) => {
                        if (it && it.type === 'verse' && it.number && typeof it.text === 'string') {
                            const txt = it.text.replace(/\s+/g, ' ').trim();
                            if (txt) verseMap.set(parseInt(it.number, 10), txt);
                        }
                    });
                    if (verseMap.size > 0) return true;
                } catch (e) {}
            }
            return false;
        };

        const tryBollsChapter = async () => {
            if (slug === 'ULT' || slug === 'FBV' || slug === 'LEB') return false;
            try {
                const res = await fetch(`https://bolls.life/get-text/${slug}/${bookNum}/${chapter}/`);
                if (!res.ok) return false;
                const rows = await res.json();
                if (Array.isArray(rows)) {
                    rows.forEach((r) => {
                        const vNum = parseInt(r.verse, 10);
                        const clean = cleanDockRemoteText(r.text, slug);
                        if (vNum && clean) verseMap.set(vNum, clean);
                    });
                }
                return verseMap.size > 0;
            } catch (e) {
                return false;
            }
        };

        const tryFull66Fallback = async () => {
            try {
                if (typeof window.getEnglishFull66BibleVerses === 'function') {
                    const all66 = await window.getEnglishFull66BibleVerses(slug);
                    if (Array.isArray(all66) && all66.length > 0) {
                        for (let i = 0; i < all66.length; i++) {
                            const v = all66[i];
                            if (v.bookNum === bookNum && v.chapter === chapter && v.text) {
                                verseMap.set(v.verse, v.text);
                            }
                        }
                    }
                }
            } catch (e) {}
            return verseMap.size > 0;
        };

        if (slug === 'LEB') {
            await tryFull66Fallback();
        } else {
            const preferHello = ['ULT', 'MSB', 'LSV', 'FBV'].includes(slug);
            let ok = preferHello ? await tryHelloAoChapter() : await tryBollsChapter();
            if (!ok) ok = preferHello ? await tryBollsChapter() : await tryHelloAoChapter();
            if (!ok) await tryFull66Fallback();
        }

        if (verseMap.size > 0) chapterTextCache.set(key, verseMap);
        return verseMap;
    }

    function normalizeWordStem(w) {
        let s = w.toLowerCase().replace(/[^a-z']/g, '');
        if (s.length > 4 && s.endsWith('ing')) s = s.slice(0, -3);
        else if (s.length > 4 && s.endsWith('ed')) s = s.slice(0, -2);
        else if (s.length > 3 && s.endsWith('es')) s = s.slice(0, -2);
        else if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss')) s = s.slice(0, -1);
        return s;
    }

    function highlightDivergentWords(items) {
        if (!state.highlightDivergence || items.length < 3) {
            return items.map((it) => ({ ...it, html: escapeHtml(it.text) }));
        }

        const docFreq = new Map();
        items.forEach((it) => {
            const seenInThis = new Set();
            const words = it.text.match(/[A-Za-z][A-Za-z']*/g) || [];
            words.forEach((w) => {
                const lower = w.toLowerCase();
                if (lower.length < 3 || STOP_WORDS.has(lower)) return;
                const stem = normalizeWordStem(lower);
                if (stem && !seenInThis.has(stem)) {
                    seenInThis.add(stem);
                    docFreq.set(stem, (docFreq.get(stem) || 0) + 1);
                }
            });
        });

        return items.map((it) => {
            const html = escapeHtml(it.text).replace(/\b([A-Za-z][A-Za-z']{2,})\b/g, (match) => {
                const lower = match.toLowerCase();
                if (STOP_WORDS.has(lower)) return match;
                const stem = normalizeWordStem(lower);
                const freq = docFreq.get(stem) || 0;
                if (freq === 1) {
                    return `<span class="lf-div-word" title="Unique wording in ${it.name} compared to the other translations">${match}</span>`;
                }
                return match;
            });
            return { ...it, html };
        });
    }

    async function getOriginalTokensForCompare(bookNum, chapter, verse) {
        const vKey = `${bookNum}_${chapter}_${verse}`;
        if (bookNum >= 40) {
            if (typeof window.getSrgntTokensForSingleVerse === 'function') {
                return { lang: 'greek', tokens: await window.getSrgntTokensForSingleVerse(bookNum, chapter, verse) };
            }
            return { lang: 'greek', tokens: [] };
        } else {
            if (typeof scriptureDataCache !== 'undefined' && scriptureDataCache.wlcVerseTokensMap?.has(vKey)) {
                return { lang: 'hebrew', tokens: scriptureDataCache.wlcVerseTokensMap.get(vKey) };
            }
            if (typeof window.fetchHebrewChapterFast === 'function') {
                await window.fetchHebrewChapterFast(bookNum, chapter);
                if (typeof scriptureDataCache !== 'undefined' && scriptureDataCache.wlcVerseTokensMap?.has(vKey)) {
                    return { lang: 'hebrew', tokens: scriptureDataCache.wlcVerseTokensMap.get(vKey) };
                }
            }
            return { lang: 'hebrew', tokens: [] };
        }
    }


    /* =========================================================================
       5B. GREEK CRITICAL EDITIONS COMPARISON & 3-COLOR MORPHOLOGICAL DIFF ENGINE
           - 6 Open-Licensed / Public-Domain Editions:
             1. SBLGNT (2010 · CC BY 4.0 / MorphGNT CC BY-SA 3.0)
             2. SRGNT  (2022 · CC BY 4.0 · CNTR)
             3. Nestle 1904 (PD text / CC0 1.0 morphology / MACULA CC BY 4.0)
             4. Tischendorf 8th Ed. (1869–72 · Public Domain)
             5. Westcott–Hort (1881 · Public Domain)
             6. Robinson–Pierpont Byzantine Majority (RP2018–2023 · Public Domain)
           - Highlighting:
             * Yellow         = Different word (substitution, addition, or [–] omission)
             * Blue underline = Same word, different word order (transposition)
             * Light green    = Same word & place, different case/gender/number/person/tense/voice/mood
             * Hover/Tap Popover displays exact grammatical / lexical / order delta!
       ========================================================================= */
    const GREEK_EDITIONS = [
        { id: 'SBLGNT', short: 'SBLGNT',  year: '2010',    full: 'SBL Greek NT (CC BY 4.0 / MorphGNT)',            tradition: 'Modern Eclectic' },
        { id: 'SRGNT',  short: 'SRGNT',   year: '2022',    full: 'Statistical Restoration GNT (CC BY 4.0)',        tradition: 'Early MSS Statistical' },
        { id: 'N1904',  short: 'N1904',   year: '1904',    full: 'Nestle 1904 Greek NT (Public Domain / CC0)',     tradition: 'Classic Critical' },
        { id: 'TISCH',  short: 'Tisch',   year: '1869–72', full: 'Tischendorf 8th Edition (Public Domain)',        tradition: '19th-c. Critical (א)' },
        { id: 'WH',     short: 'W & H',   year: '1881',    full: 'Westcott–Hort Greek NT (Public Domain)',         tradition: 'Classic Alexandrian' },
        { id: 'RP2018', short: 'RP 2018', year: '2018–23', full: 'Robinson–Pierpont Byzantine Majority (PD)',      tradition: 'Byzantine / Majority' }
    ];

    const NT_BOOK_FILES = {
        40: { mNum: '61', mAb: 'Mt',   mac: '01-matthew',       byz: 'MT',  tisch: 'MT',  osis: 'Matt' },
        41: { mNum: '62', mAb: 'Mk',   mac: '02-mark',          byz: 'MR',  tisch: 'MR',  osis: 'Mark' },
        42: { mNum: '63', mAb: 'Lk',   mac: '03-luke',          byz: 'LU',  tisch: 'LU',  osis: 'Luke' },
        43: { mNum: '64', mAb: 'Jn',   mac: '04-john',          byz: 'JOH', tisch: 'JOH', osis: 'John' },
        44: { mNum: '65', mAb: 'Ac',   mac: '05-acts',          byz: 'AC',  tisch: 'AC',  osis: 'Acts' },
        45: { mNum: '66', mAb: 'Ro',   mac: '06-romans',        byz: 'RO',  tisch: 'RO',  osis: 'Rom' },
        46: { mNum: '67', mAb: '1Co',  mac: '07-1corinthians',  byz: '1CO', tisch: '1CO', osis: '1Cor' },
        47: { mNum: '68', mAb: '2Co',  mac: '08-2corinthians',  byz: '2CO', tisch: '2CO', osis: '2Cor' },
        48: { mNum: '69', mAb: 'Ga',   mac: '09-galatians',     byz: 'GA',  tisch: 'GA',  osis: 'Gal' },
        49: { mNum: '70', mAb: 'Eph',  mac: '10-ephesians',     byz: 'EPH', tisch: 'EPH', osis: 'Eph' },
        50: { mNum: '71', mAb: 'Php',  mac: '11-philippians',   byz: 'PHP', tisch: 'PHP', osis: 'Phil' },
        51: { mNum: '72', mAb: 'Col',  mac: '12-colossians',    byz: 'COL', tisch: 'COL', osis: 'Col' },
        52: { mNum: '73', mAb: '1Th',  mac: '13-1thessalonians',byz: '1TH', tisch: '1TH', osis: '1Thess' },
        53: { mNum: '74', mAb: '2Th',  mac: '14-2thessalonians',byz: '2TH', tisch: '2TH', osis: '2Thess' },
        54: { mNum: '75', mAb: '1Ti',  mac: '15-1timothy',      byz: '1TI', tisch: '1TI', osis: '1Tim' },
        55: { mNum: '76', mAb: '2Ti',  mac: '16-2timothy',      byz: '2TI', tisch: '2TI', osis: '2Tim' },
        56: { mNum: '77', mAb: 'Tit',  mac: '17-titus',         byz: 'TIT', tisch: 'TIT', osis: 'Titus' },
        57: { mNum: '78', mAb: 'Phm',  mac: '18-philemon',      byz: 'PHM', tisch: 'PHM', osis: 'Phlm' },
        58: { mNum: '79', mAb: 'Heb',  mac: '19-hebrews',       byz: 'HEB', tisch: 'HEB', osis: 'Heb' },
        59: { mNum: '80', mAb: 'Jas',  mac: '20-james',         byz: 'JAS', tisch: 'JAS', osis: 'Jas' },
        60: { mNum: '81', mAb: '1Pe',  mac: '21-1peter',        byz: '1PE', tisch: '1PE', osis: '1Pet' },
        61: { mNum: '82', mAb: '2Pe',  mac: '22-2peter',        byz: '2PE', tisch: '2PE', osis: '2Pet' },
        62: { mNum: '83', mAb: '1Jn',  mac: '23-1john',         byz: '1JO', tisch: '1JO', osis: '1John' },
        63: { mNum: '84', mAb: '2Jn',  mac: '24-2john',         byz: '2JO', tisch: '2JO', osis: '2John' },
        64: { mNum: '85', mAb: '3Jn',  mac: '25-3john',         byz: '3JO', tisch: '3JO', osis: '3John' },
        65: { mNum: '86', mAb: 'Jud',  mac: '26-jude',          byz: 'JUDE',tisch: 'JUDE',osis: 'Jude' },
        66: { mNum: '87', mAb: 'Re',   mac: '27-revelation',    byz: 'RE',  tisch: 'RE',  osis: 'Rev' }
    };

    const GREEK_DB_NAME = 'LexFlowGreekMssCompareV1';
    const greekMemCache = new Map();
    const greekSourceMetaMap = new Map();
    const greekFailedLookups = new Set();
    let strongsByNormLemma = null;

    function setGreekSourceMeta(edId, bookNum, chapter, meta) {
        if (!meta) return;
        greekSourceMetaMap.set(`${edId}_${bookNum}_${chapter}`, meta);
        greekSourceMetaMap.set(`${edId}_${bookNum}`, meta);
    }

    function getGreekSourceMeta(edId, bookNum, chapter) {
        return greekSourceMetaMap.get(`${edId}_${bookNum}_${chapter}`) || greekSourceMetaMap.get(`${edId}_${bookNum}`) || null;
    }

    function verseMapHasGreekDiacritics(verseMap) {
        if (!verseMap || typeof verseMap !== 'object') return false;
        const keys = Object.keys(verseMap);
        let checked = 0;
        for (let i = 0; i < keys.length && checked < 5; i++) {
            const toks = verseMap[keys[i]];
            if (!Array.isArray(toks) || !toks.length) continue;
            checked++;
            const sample = toks.slice(0, 12).map((t) => (t && t.surface) || '').join(' ');
            const nfd = sample.normalize('NFD');
            if (/[\u0301\u0300\u0342\u0313\u0314]/.test(nfd)) return true;
        }
        return false;
    }

    function openGreekCompareDb() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(GREEK_DB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('books')) db.createObjectStore('books');
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = (e) => reject(e.target.error);
        });
    }

    async function greekIdbGet(key) {
        if (greekMemCache.has(key)) return greekMemCache.get(key);
        try {
            const db = await openGreekCompareDb();
            const val = await new Promise((resolve) => {
                const tx = db.transaction('books', 'readonly');
                const req = tx.objectStore('books').get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
            if (val !== null) greekMemCache.set(key, val);
            return val;
        } catch (e) {
            return null;
        }
    }

    async function greekIdbSet(key, val) {
        greekMemCache.set(key, val);
        try {
            const db = await openGreekCompareDb();
            await new Promise((resolve) => {
                const tx = db.transaction('books', 'readwrite');
                tx.objectStore('books').put(val, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) {}
    }

    function normalizeGreekPlain(str) {
        return String(str || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[.,;··:!?'"“”‘’()\[\]⸀⸁⸂⸃⸄⸅⟦⟧—–\-]/g, '')
            .toLowerCase()
            .replace(/ς/g, 'σ')
            .trim();
    }

    function normalizeGreekSurfaceKey(str) {
        let s = normalizeGreekPlain(str);
        // Treat movable-nu and minor elision spelling shifts cleanly when comparing identical inflected forms
        return s;
    }

    function areSurfacesOrthographicallyEquivalent(a, b) {
        const na = normalizeGreekSurfaceKey(a);
        const nb = normalizeGreekSurfaceKey(b);
        if (!na || !nb) return false;
        if (na === nb) return true;
        // Movable-nu (e.g. εἶπεν vs εἶπε, ἐστίν vs ἐστί, πᾶσιν vs πᾶσι)
        if ((na + 'ν' === nb) || (nb + 'ν' === na)) return true;
        // Elision / breathing sandhi (e.g. ἀλλ vs ἀλλα, οὐκ vs οὐχ vs οὐ, μετ vs μετα, κατ vs κατα, ἐπ vs ἐπι, δι vs δια)
        if ((na === 'ου' || na === 'ουκ' || na === 'ουχ') && (nb === 'ου' || nb === 'ουκ' || nb === 'ουχ')) return true;
        if ((na === 'εξ' || na === 'εκ') && (nb === 'εξ' || nb === 'εκ')) return true;
        if ((na === 'δαυιδ' || na === 'δαυειδ' || na === 'δαβιδ') && (nb === 'δαυιδ' || nb === 'δαυειδ' || nb === 'δαβιδ')) return true;
        if ((na === 'ιωαννησ' || na === 'ιωανησ') && (nb === 'ιωαννησ' || nb === 'ιωανησ')) return true;
        if ((na === 'ματθαιοσ' || na === 'μαθθαιοσ') && (nb === 'ματθαιοσ' || nb === 'μαθθαιοσ')) return true;
        return false;
    }

    function detectMovableNuPair(surfA, surfB) {
        const na = normalizeGreekSurfaceKey(surfA);
        const nb = normalizeGreekSurfaceKey(surfB);
        if (!na || !nb || na === nb) return null;
        let shorter = '', longer = '', baseSide = '';
        if (na + 'ν' === nb) { shorter = na; longer = nb; baseSide = 'shorter'; }
        else if (nb + 'ν' === na) { shorter = nb; longer = na; baseSide = 'longer'; }
        else return null;
        if (shorter.length < 3) return null;
        // Koine movable-nu endings: 3sg -ε/-εν, dative/3pl -σι/-σιν, -στι/-στιν
        if (/(?:ε|σι|στι)$/.test(shorter)) {
            return { shorter, longer, baseSide };
        }
        return null;
    }

    function getGreekLemmaVariantKeys(normLemma) {
        const nl = String(normLemma || '').trim();
        if (!nl) return [];
        const keys = [nl];
        // Handle Greek -νω / -ω & -ννω / -νω lexical headword variants (e.g. παρεισδύνω G3921 vs παρεισδύω)
        if (nl.length >= 6 && nl.endsWith('νω')) {
            keys.push(nl.slice(0, -2) + 'ω');
        } else if (nl.length >= 5 && nl.endsWith('ω') && !nl.endsWith('νω')) {
            keys.push(nl.slice(0, -1) + 'νω');
        }
        if (nl.length >= 7 && nl.endsWith('ννω')) {
            keys.push(nl.slice(0, -3) + 'νω');
        }
        return keys;
    }

    function ensureStrongsLookupIndex() {
        if (strongsByNormLemma) return strongsByNormLemma;
        strongsByNormLemma = new Map();
        try {
            const dict = window.strongsGreekDictionary || (typeof strongsGreekDictionary !== 'undefined' ? strongsGreekDictionary : null);
            if (dict) {
                const allKeys = Object.keys(dict);
                // Pass 1: exact normalized headwords take priority
                allKeys.forEach((k) => {
                    const entry = dict[k];
                    if (entry && entry.lemma) {
                        const primary = String(entry.lemma).split(/[,/;(]/)[0].trim();
                        const nl = normalizeGreekPlain(primary);
                        if (nl && !strongsByNormLemma.has(nl)) strongsByNormLemma.set(nl, k.toUpperCase());
                    }
                });
                // Pass 2: register safe -νω/-ω alternate headwords only if unclaimed
                allKeys.forEach((k) => {
                    const entry = dict[k];
                    if (entry && entry.lemma) {
                        const primary = String(entry.lemma).split(/[,/;(]/)[0].trim();
                        const nl = normalizeGreekPlain(primary);
                        const variants = getGreekLemmaVariantKeys(nl);
                        for (let vi = 1; vi < variants.length; vi++) {
                            if (!strongsByNormLemma.has(variants[vi])) {
                                strongsByNormLemma.set(variants[vi], k.toUpperCase());
                            }
                        }
                    }
                });
            }
        } catch (e) {}
        return strongsByNormLemma;
    }

    function resolveLemmaFromStrongs(strongsCode) {
        if (!strongsCode) return '';
        const norm = 'G' + String(strongsCode).replace(/^G/i, '').replace(/^0+/, '');
        try {
            const dict = window.strongsGreekDictionary || (typeof strongsGreekDictionary !== 'undefined' ? strongsGreekDictionary : null);
            if (dict && dict[norm] && dict[norm].lemma) {
                return String(dict[norm].lemma).split(/[,/;(]/)[0].trim();
            }
        } catch (e) {}
        return '';
    }

    function resolveStrongsFromLemma(lemma) {
        if (!lemma) return '';
        const map = ensureStrongsLookupIndex();
        const nl = normalizeGreekPlain(lemma);
        const variants = getGreekLemmaVariantKeys(nl);
        for (let i = 0; i < variants.length; i++) {
            const hit = map.get(variants[i]);
            if (hit) return hit;
        }
        return '';
    }

    // ByzTxt / Robinson-Pierpont ASCII Greek encoding (used in byztxt .UWH / .WH files) -> Unicode Greek
    // Verified against byztxt/greektext-westcott-hort (c=χ, x=ξ, v=ς, q=θ, y=ψ, f=φ, h=η, w=ω)
    function robinsonAsciiToUnicodeGreek(ascii) {
        if (!ascii || /[\u0370-\u03FF\u1F00-\u1FFF]/.test(ascii)) return ascii || '';
        const map = {
            a:'α', b:'β', c:'χ', d:'δ', e:'ε', f:'φ', g:'γ', h:'η',
            i:'ι', k:'κ', l:'λ', m:'μ', n:'ν', o:'ο', p:'π', q:'θ',
            r:'ρ', s:'σ', t:'τ', u:'υ', v:'ς', w:'ω', x:'ξ', y:'ψ', z:'ζ'
        };
        const low = String(ascii).toLowerCase().replace(/[^a-z]/g, '');
        let out = '';
        for (let i = 0; i < low.length; i++) {
            out += map[low[i]] || low[i];
        }
        return out.replace(/σ$/, 'ς');
    }

    // Unified MorphGNT (2-char POS + 8-char parse) -> normalized morphological feature object
    function parseMorphGntToFeatures(posCode, parseCode) {
        const m = { pos: '', person: '', tense: '', voice: '', mood: '', case: '', number: '', gender: '' };
        const p = String(posCode || '').trim().toUpperCase();
        const posMap = {
            'V-': 'Verb', 'N-': 'Noun', 'A-': 'Adjective', 'RA': 'Article',
            'RP': 'Pronoun', 'RD': 'Pronoun', 'RI': 'Pronoun', 'RR': 'Pronoun', 'RX': 'Pronoun',
            'P-': 'Preposition', 'C-': 'Conjunction', 'D-': 'Adverb', 'I-': 'Interjection', 'X-': 'Particle'
        };
        m.pos = posMap[p] || (p.startsWith('R') ? 'Pronoun' : '');

        const c = String(parseCode || '').trim();
        if (c.length >= 7) {
            if (c[0] === '1') m.person = '1st';
            else if (c[0] === '2') m.person = '2nd';
            else if (c[0] === '3') m.person = '3rd';

            const tMap = { P: 'Present', I: 'Imperfect', F: 'Future', A: 'Aorist', X: 'Perfect', Y: 'Pluperfect' };
            if (tMap[c[1]]) m.tense = tMap[c[1]];

            const vMap = { A: 'Active', M: 'Middle', P: 'Passive', D: 'Middle', E: 'Middle/Passive', O: 'Passive', N: 'Middle/Passive' };
            if (vMap[c[2]]) m.voice = vMap[c[2]];

            const mdMap = { I: 'Indicative', D: 'Imperative', S: 'Subjunctive', O: 'Optative', N: 'Infinitive', P: 'Participle' };
            if (mdMap[c[3]]) m.mood = mdMap[c[3]];

            const csMap = { N: 'Nominative', G: 'Genitive', D: 'Dative', A: 'Accusative', V: 'Vocative' };
            if (csMap[c[4]]) m.case = csMap[c[4]];

            if (c[5] === 'S') m.number = 'Singular';
            else if (c[5] === 'P') m.number = 'Plural';

            const gMap = { M: 'Masculine', F: 'Feminine', N: 'Neuter' };
            if (gMap[c[6]]) m.gender = gMap[c[6]];
        }
        return m;
    }

    // Unified Robinson Morphology Code (e.g. "V-AAI-3S", "V-2AAS-3S", "V-PAP-NSM", "N-GSM", "T-NSM", "A-NSF", "P-2DP") -> normalized object
    function parseRobinsonToFeatures(robCode) {
        const m = { pos: '', person: '', tense: '', voice: '', mood: '', case: '', number: '', gender: '' };
        const raw = String(robCode || '').replace(/^robinson:/i, '').trim().toUpperCase();
        if (!raw) return m;

        const parts = raw.split('-');
        const head = parts[0] || '';
        const posMap = {
            V: 'Verb', N: 'Noun', A: 'Adjective', T: 'Article',
            P: 'Pronoun', R: 'Pronoun', D: 'Pronoun', K: 'Pronoun', I: 'Pronoun', X: 'Pronoun', Q: 'Pronoun', F: 'Pronoun', S: 'Pronoun', C: 'Pronoun',
            PREP: 'Preposition', CONJ: 'Conjunction', ADV: 'Adverb', PRT: 'Particle', INJ: 'Interjection', HEB: 'Noun', ARAM: 'Noun', COND: 'Conjunction'
        };
        m.pos = posMap[head] || '';

        if (head === 'V') {
            let tvm = parts[1] || '';
            // Strip optional "2" (2nd aorist / 2nd future / 2nd perfect)
            tvm = tvm.replace(/^2/, '');
            if (tvm.length >= 3) {
                const tMap = { P: 'Present', I: 'Imperfect', F: 'Future', A: 'Aorist', R: 'Perfect', L: 'Pluperfect', X: 'Perfect', Y: 'Pluperfect' };
                const vMap = { A: 'Active', M: 'Middle', P: 'Passive', E: 'Middle/Passive', D: 'Middle', O: 'Passive', N: 'Middle/Passive', Q: 'Middle/Passive' };
                const mdMap = { I: 'Indicative', S: 'Subjunctive', O: 'Optative', M: 'Imperative', D: 'Imperative', N: 'Infinitive', P: 'Participle', R: 'Participle' };
                m.tense = tMap[tvm[0]] || '';
                m.voice = vMap[tvm[1]] || '';
                m.mood = mdMap[tvm[2]] || '';
            }
            const tail = parts[2] || '';
            if (tail) {
                if (/^[123][SP]/.test(tail)) {
                    m.person = tail[0] === '1' ? '1st' : (tail[0] === '2' ? '2nd' : '3rd');
                    m.number = tail[1] === 'S' ? 'Singular' : 'Plural';
                } else {
                    parseRobinsonCaseNumGen(tail, m);
                }
            }
        } else {
            const cng = parts[1] || '';
            if (cng) {
                // Personal pronouns like P-2DP, P-1GS, F-3DSM
                const persM = cng.match(/^([123])([NGDAV])([SP])([MFN])?$/);
                if (persM) {
                    m.person = persM[1] === '1' ? '1st' : (persM[1] === '2' ? '2nd' : '3rd');
                    parseRobinsonCaseNumGen(persM[2] + persM[3] + (persM[4] || ''), m);
                } else {
                    parseRobinsonCaseNumGen(cng, m);
                }
            }
        }
        return m;
    }

    function parseRobinsonCaseNumGen(str, m) {
        const s = String(str || '').replace(/-[A-Z]+$/, '');
        if (!s) return;
        const csMap = { N: 'Nominative', G: 'Genitive', D: 'Dative', A: 'Accusative', V: 'Vocative' };
        if (csMap[s[0]]) m.case = csMap[s[0]];
        if (s[1] === 'S') m.number = 'Singular';
        else if (s[1] === 'P') m.number = 'Plural';
        const gMap = { M: 'Masculine', F: 'Feminine', N: 'Neuter' };
        if (gMap[s[2]]) m.gender = gMap[s[2]];
    }

    function formatMorphSummary(m) {
        if (!m) return 'Greek Word';
        const parts = [];
        if (m.pos) parts.push(m.pos);
        if (m.tense) parts.push(m.tense);
        if (m.voice) parts.push(m.voice);
        if (m.mood) parts.push(m.mood);
        if (m.person) parts.push(m.person + ' Person');
        if (m.case) parts.push(m.case);
        if (m.gender) parts.push(m.gender);
        if (m.number) parts.push(m.number);
        return parts.length ? parts.join(' ') : 'Greek Word';
    }

    function normalizeGreekToken(raw) {
        const surface = String(raw.surface || '').replace(/[⸀⸁⸂⸃⸄⸅⟦⟧\[\]]/g, '').trim();
        let strongs = raw.strongs ? ('G' + String(raw.strongs).replace(/^G/i, '').replace(/^0+/, '')) : '';
        let lemma = String(raw.lemma || '').trim();
        if (!lemma && strongs) lemma = resolveLemmaFromStrongs(strongs);
        if (!strongs && lemma) strongs = resolveStrongsFromLemma(lemma);
        const normLemma = normalizeGreekPlain(lemma || surface);
        const morph = raw.morph || { pos: '', person: '', tense: '', voice: '', mood: '', case: '', number: '', gender: '' };
        return {
            surface,
            lemma: lemma || surface,
            normLemma,
            strongs,
            morph,
            morphRaw: raw.morphRaw || ''
        };
    }

    // ---- EDITION LOADERS ----

    async function loadSblgntBookParsed(bookNum) {
        const bf = NT_BOOK_FILES[bookNum];
        if (!bf) return null;
        const cacheKey = `gk_sblgnt_v2_${bookNum}`;
        const cached = await greekIdbGet(cacheKey);
        if (cached) {
            setGreekSourceMeta('SBLGNT', bookNum, 0, { label: 'MorphGNT SBLGNT', fallback: false, title: 'morphgnt/sblgnt (parsed Unicode)' });
            return cached;
        }

        const file = `${bf.mNum}-${bf.mAb}-morphgnt.txt`;
        const urls = [
            `https://cdn.jsdelivr.net/gh/morphgnt/sblgnt@master/${file}`,
            `https://raw.githubusercontent.com/morphgnt/sblgnt/master/${file}`
        ];
        for (let u = 0; u < urls.length; u++) {
            try {
                const res = await fetch(urls[u]);
                if (!res.ok) continue;
                const txt = await res.text();
                const out = {};
                const lines = txt.split(/\r?\n/);
                for (let i = 0; i < lines.length; i++) {
                    const ln = lines[i].trim();
                    if (!ln) continue;
                    const cols = ln.split(/\s+/);
                    if (cols.length < 7) continue;
                    const bcv = cols[0];
                    if (bcv.length < 6) continue;
                    const ch = parseInt(bcv.slice(2, 4), 10);
                    const vs = parseInt(bcv.slice(4, 6), 10);
                    const key = `${ch}_${vs}`;
                    if (!out[key]) out[key] = [];
                    out[key].push(normalizeGreekToken({
                        surface: cols[3],
                        lemma: cols[6],
                        morph: parseMorphGntToFeatures(cols[1], cols[2]),
                        morphRaw: `${cols[1]}:${cols[2]}`
                    }));
                }
                if (Object.keys(out).length) {
                    await greekIdbSet(cacheKey, out);
                    setGreekSourceMeta('SBLGNT', bookNum, 0, { label: 'MorphGNT SBLGNT', fallback: false, title: 'morphgnt/sblgnt (parsed Unicode)' });
                    return out;
                }
            } catch (e) {}
        }
        return null;
    }

    async function loadSrgntVerseTokens(bookNum, chapter, verse) {
        if (typeof window.getSrgntTokensForSingleVerse === 'function') {
            try {
                const rawToks = await window.getSrgntTokensForSingleVerse(bookNum, chapter, verse);
                if (Array.isArray(rawToks) && rawToks.length) {
                    setGreekSourceMeta('SRGNT', bookNum, chapter, { label: 'CNTR SRGNT', fallback: false, title: 'Local SRGNT workspace tokens' });
                    return rawToks.filter((t) => t && t.surface).map((t) => {
                        let m = { pos: '', person: '', tense: '', voice: '', mood: '', case: '', number: '', gender: '' };
                        if (t.morph && String(t.morph).includes(':')) {
                            const [pc, pr] = String(t.morph).split(':');
                            m = parseMorphGntToFeatures(pc, pr);
                        } else if (t.morph && /^[VNATPRDKIXQFSCH]/.test(String(t.morph))) {
                            m = parseRobinsonToFeatures(t.morph);
                        } else if (typeof window.analyzeGreekTokenMorphology === 'function') {
                            const prof = window.analyzeGreekTokenMorphology(t.surface, t.lemma || '', t.strongs || '', t.gloss || '', t.morph || '');
                            if (prof) {
                                m = {
                                    pos: prof.pos || '',
                                    person: (prof.person || '').replace(/\s*Person/i, ''),
                                    tense: prof.tense || '',
                                    voice: prof.voice || '',
                                    mood: prof.mood || '',
                                    case: prof.caseState || '',
                                    number: prof.number || '',
                                    gender: prof.gender || ''
                                };
                            }
                        }
                        return normalizeGreekToken({
                            surface: t.surface,
                            lemma: t.lemma || '',
                            strongs: t.strongs || '',
                            morph: m,
                            morphRaw: t.morph || ''
                        });
                    });
                }
            } catch (e) {}
        }
        return null;
    }

    async function loadNestle1904BookParsed(bookNum) {
        const bf = NT_BOOK_FILES[bookNum];
        if (!bf) return null;
        const cacheKey = `gk_n1904_v3_${bookNum}`;
        const cached = await greekIdbGet(cacheKey);
        if (cached) {
            setGreekSourceMeta('N1904', bookNum, 0, { label: 'MACULA N1904', fallback: false, title: 'Clear-Bible/macula-greek Nestle1904 lowfat XML (sorted by ref !wordPos)' });
            return cached;
        }

        const urls = [
            `https://cdn.jsdelivr.net/gh/Clear-Bible/macula-greek@main/Nestle1904/lowfat/${bf.mac}.xml`,
            `https://raw.githubusercontent.com/Clear-Bible/macula-greek/main/Nestle1904/lowfat/${bf.mac}.xml`
        ];
        const cap = (s) => s ? (s[0].toUpperCase() + s.slice(1).toLowerCase()) : '';
        const normPosMac = (c) => {
            const mp = { verb: 'Verb', noun: 'Noun', adj: 'Adjective', det: 'Article', pron: 'Pronoun', prep: 'Preposition', conj: 'Conjunction', adv: 'Adverb', ptcl: 'Particle', intj: 'Interjection' };
            return mp[String(c || '').toLowerCase()] || cap(c || '');
        };
        const normPersMac = (p) => {
            const s = String(p || '').toLowerCase();
            if (s === 'first' || s === '1') return '1st';
            if (s === 'second' || s === '2') return '2nd';
            if (s === 'third' || s === '3') return '3rd';
            return '';
        };
        const normVoiceMac = (v) => {
            const s = String(v || '').toLowerCase();
            if (s.includes('middle') && s.includes('passive')) return 'Middle/Passive';
            return cap(s);
        };

        for (let u = 0; u < urls.length; u++) {
            try {
                const res = await fetch(urls[u]);
                if (!res.ok) continue;
                const xmlText = await res.text();
                const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
                if (!doc || doc.querySelector('parsererror')) continue;

                const out = {};
                const wEls = doc.querySelectorAll('w');
                let seq = 0;
                wEls.forEach((wEl) => {
                    const ref = wEl.getAttribute('ref') || '';
                    const rm = ref.match(/\s+(\d+):(\d+)!(\d+)?/);
                    if (!rm) return;
                    const ch = parseInt(rm[1], 10);
                    const vs = parseInt(rm[2], 10);
                    const key = `${ch}_${vs}`;
                    if (!out[key]) out[key] = [];
                    const wordPos = rm[3] ? parseInt(rm[3], 10) : (out[key].length + 1);

                    const morphAttr = wEl.getAttribute('morph') || '';
                    let m = {
                        pos: normPosMac(wEl.getAttribute('class') || ''),
                        person: normPersMac(wEl.getAttribute('person') || ''),
                        tense: cap(wEl.getAttribute('tense') || ''),
                        voice: normVoiceMac(wEl.getAttribute('voice') || ''),
                        mood: cap(wEl.getAttribute('mood') || ''),
                        case: cap(wEl.getAttribute('case') || ''),
                        number: cap(wEl.getAttribute('number') || ''),
                        gender: cap(wEl.getAttribute('gender') || '')
                    };
                    if (!m.pos && morphAttr) m = parseRobinsonToFeatures(morphAttr);

                    const tok = normalizeGreekToken({
                        surface: (wEl.textContent || '').trim(),
                        lemma: wEl.getAttribute('lemma') || '',
                        strongs: wEl.getAttribute('strong') || '',
                        morph: m,
                        morphRaw: morphAttr
                    });
                    tok._pos = wordPos;
                    tok._seq = ++seq;
                    out[key].push(tok);
                });

                Object.keys(out).forEach((k) => {
                    out[k].sort((a, b) => (a._pos - b._pos) || (a._seq - b._seq));
                    out[k].forEach((t) => { delete t._pos; delete t._seq; });
                });

                if (Object.keys(out).length) {
                    await greekIdbSet(cacheKey, out);
                    setGreekSourceMeta('N1904', bookNum, 0, { label: 'MACULA N1904', fallback: false, title: 'Clear-Bible/macula-greek Nestle1904 lowfat XML (sorted by ref !wordPos)' });
                    return out;
                }
            } catch (e) {}
        }
        return null;
    }

    async function loadTischendorfBookParsed(bookNum, chapter) {
        const bf = NT_BOOK_FILES[bookNum];
        if (!bf) return null;
        const cacheKey = `gk_tisch_v2_${bookNum}`;
        const cached = await greekIdbGet(cacheKey);
        if (cached) {
            setGreekSourceMeta('TISCH', bookNum, 0, { label: 'Tisch 2.8 Unicode', fallback: false, title: `morphgnt/tischendorf-data word-per-line/2.8/Unicode/${bf.tisch}.txt` });
            return cached;
        }

        // 1. Verified path in morphgnt/tischendorf-data: word-per-line/2.8/Unicode/<BOOK>.txt
        const failKey = `TISCH_REPO_${bookNum}`;
        if (!greekFailedLookups.has(failKey)) {
            const wplCandidates = [
                `https://cdn.jsdelivr.net/gh/morphgnt/tischendorf-data@master/word-per-line/2.8/Unicode/${bf.tisch}.txt`,
                `https://raw.githubusercontent.com/morphgnt/tischendorf-data/master/word-per-line/2.8/Unicode/${bf.tisch}.txt`
            ];
            for (let i = 0; i < wplCandidates.length; i++) {
                try {
                    const res = await fetch(wplCandidates[i]);
                    if (!res.ok) continue;
                    const txt = await res.text();
                    const out = parseTischendorfWplText(txt);
                    if (out && Object.keys(out).length) {
                        await greekIdbSet(cacheKey, out);
                        setGreekSourceMeta('TISCH', bookNum, 0, { label: 'Tisch 2.8 Unicode', fallback: false, title: `morphgnt/tischendorf-data word-per-line/2.8/Unicode/${bf.tisch}.txt` });
                        return out;
                    }
                } catch (e) {}
            }
            greekFailedLookups.add(failKey);
        }

        // 2. Fallback: Bolls.life TISCH chapter (cached per chapter, enriched cross-edition)
        const bollsKey = `gk_tisch_bolls_v2_${bookNum}_${chapter}`;
        const bollsCached = await greekIdbGet(bollsKey);
        if (bollsCached) {
            setGreekSourceMeta('TISCH', bookNum, chapter, { label: 'bolls.life TISCH', fallback: true, title: 'Fallback plain text from bolls.life (morphgnt file unavailable)' });
            return bollsCached;
        }
        const chapMap = await fetchBollsGreekChapter('TISCH', bookNum, chapter);
        if (chapMap && Object.keys(chapMap).length) {
            await greekIdbSet(bollsKey, chapMap);
            setGreekSourceMeta('TISCH', bookNum, chapter, { label: 'bolls.life TISCH', fallback: true, title: 'Fallback plain text from bolls.life (morphgnt file unavailable)' });
        }
        return chapMap;
    }

    function parseTischendorfWplText(txt) {
        const out = {};
        const lines = String(txt || '').split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
            const ln = lines[i].trim();
            if (!ln) continue;
            if (ln.startsWith('#') || ln.startsWith('//')) continue;
            // Format: "MT 1:1.1 βίβλος βίβλος βίβλος N-NSF 976 βίβλος" or "JUDE 1:4.1 παρεισέδυσαν ..."
            const m = ln.match(/^[1-3]?[A-Za-z]+\s+(\d+):(\d+)(?:\.\d+)?\s+(.+)$/);
            if (!m) continue;
            const ch = parseInt(m[1], 10);
            const vs = parseInt(m[2], 10);
            const rest = m[3].trim().split(/\s+/);
            if (!rest.length) continue;

            // Prefer first column containing Greek characters as surface (handles punctuation/index prefixes)
            let surfIdx = 0;
            if (!/[\u0370-\u03FF\u1F00-\u1FFF]/.test(rest[0])) {
                const gi = rest.findIndex((c) => /[\u0370-\u03FF\u1F00-\u1FFF]/.test(c));
                if (gi >= 0) surfIdx = gi;
            }
            const surface = rest[surfIdx];
            // Find Robinson morph token (uppercase ASCII like N-NSF, V-AAI-3S, CONJ, T-GSM)
            let morphRaw = '';
            let strongs = '';
            let lemma = '';
            for (let k = surfIdx + 1; k < rest.length; k++) {
                const col = rest[k];
                if (!morphRaw && /^\{?[A-Z]{1,4}(?:-[A-Z0-9]+)*\}?$/.test(col) && !/^\d+$/.test(col)) {
                    morphRaw = col.replace(/[{}]/g, '');
                } else if (!strongs && /^G?\d{1,4}$/i.test(col)) {
                    strongs = 'G' + col.replace(/^G/i, '');
                } else if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(col) && col !== surface && k > surfIdx + 1) {
                    lemma = col.replace(/[.,;··:!?'"“”‘’()\[\]]/g, '');
                }
            }
            const key = `${ch}_${vs}`;
            if (!out[key]) out[key] = [];
            out[key].push(normalizeGreekToken({
                surface,
                lemma,
                strongs,
                morph: parseRobinsonToFeatures(morphRaw),
                morphRaw
            }));
        }
        return out;
    }

    function parseOsisGreekBookXml(xmlStr) {
        const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
        if (!doc || doc.querySelector('parsererror')) return null;
        const out = {};
        let curKey = '';
        const all = doc.querySelectorAll('verse, w');
        all.forEach((el) => {
            const tag = (el.localName || el.nodeName || '').toLowerCase();
            if (tag === 'verse') {
                const oid = el.getAttribute('osisID') || el.getAttribute('sID') || '';
                const m = oid.match(/\.(\d+)\.(\d+)/);
                if (m) curKey = `${parseInt(m[1], 10)}_${parseInt(m[2], 10)}`;
                return;
            }
            if (tag === 'w' && curKey) {
                const lemmaAttr = el.getAttribute('lemma') || '';
                const sm = lemmaAttr.match(/strong:G?(\d+)/i);
                const morphAttr = (el.getAttribute('morph') || '').replace(/^robinson:/i, '');
                if (!out[curKey]) out[curKey] = [];
                out[curKey].push(normalizeGreekToken({
                    surface: (el.textContent || '').trim(),
                    strongs: sm ? ('G' + sm[1]) : '',
                    morph: parseRobinsonToFeatures(morphAttr),
                    morphRaw: morphAttr
                }));
            }
        });
        return out;
    }

    async function fetchBollsGreekChapter(bollsSlug, bookNum, chapter) {
        const key = `gk_bolls_${bollsSlug}_${bookNum}_${chapter}`;
        if (greekMemCache.has(key)) return greekMemCache.get(key);
        try {
            const res = await fetch(`https://bolls.life/get-text/${bollsSlug}/${bookNum}/${chapter}/`);
            if (!res.ok) return null;
            const rows = await res.json();
            if (!Array.isArray(rows) || !rows.length) return null;
            const out = {};
            rows.forEach((r) => {
                const vNum = parseInt(r.verse, 10);
                if (!vNum || !r.text) return;
                const clean = String(r.text)
                    .replace(/<S>\s*[GHgh]?\d+\s*<\/S>/gi, '')
                    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
                    .replace(/<[^>]+>/g, ' ')
                    .replace(/[⸀⸁⸂⸃⸄⸅⟦⟧\[\]]/g, '')
                    .replace(/\s+/g, ' ')
                    .trim();
                const words = clean.split(/\s+/).filter((w) => /[\u0370-\u03FF\u1F00-\u1FFF]/.test(w));
                out[`${chapter}_${vNum}`] = words.map((w) => normalizeGreekToken({ surface: w }));
            });
            greekMemCache.set(key, out);
            return out;
        } catch (e) {
            return null;
        }
    }

    // Parse Robinson CSV or WHP parsed lines (handles both accented Unicode CSV + Strong's/Robinson parsing lines!)
    function parseRobinsonStrongsLine(rawText) {
        // Matches: "word 976 N-NSF" or "word 976 {N-NSF}" or "word 1234 5678 V-AAI-3S"
        const tokens = [];
        // Keep primary reading in inline WH .UWH pairs "| primary | alternate |" and RP "{VAR1: ...}" blocks
        const cleaned = String(rawText || '')
            .replace(/\{VAR1:\s*([^}]*)\}/gi, '$1')
            .replace(/\{VAR2:[^}]*\}/gi, '')
            .replace(/\|([^|]*)\|([^|]*)\|/g, ' $1 ')
            .replace(/\|/g, ' ')
            .replace(/[\[\]]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        const parts = cleaned.split(/\s+/);
        let i = 0;
        while (i < parts.length) {
            const p = parts[i];
            // Skip stray Strong's numbers, {tags}, verse refs, standalone morph tags, or pure punctuation/section markers
            if (
                /^\{?G?\d+\}?$/i.test(p) ||
                /^\{.*\}$/.test(p) ||
                /^\d+:\d+$/.test(p) ||
                !/[a-zA-Z\u0370-\u03FF\u1F00-\u1FFF]/.test(p) ||
                /^[A-Z]{1,4}(?:-[A-Z0-9]+)+$/.test(p) ||
                /^(?:CONJ|PREP|ADV|PRT|INJ|HEB|ARAM|COND|VAR\d?|BYZ|RP|TR|WH|SBL)$/.test(p)
            ) { i++; continue; }
            const surface = /[\u0370-\u03FF\u1F00-\u1FFF]/.test(p) ? p : robinsonAsciiToUnicodeGreek(p);
            let strongs = '';
            let morphRaw = '';
            let j = i + 1;
            while (j < parts.length) {
                const nxt = parts[j];
                if (/^\{?G?\d{1,4}\}?$/i.test(nxt)) {
                    if (!strongs) strongs = 'G' + nxt.replace(/[{}G]/gi, '');
                    j++;
                } else if (/^\{?[A-Z]{1,4}(?:-[A-Z0-9]+)*\}?$/.test(nxt) && !/^[a-z]/.test(nxt)) {
                    const cleanM = nxt.replace(/[{}]/g, '');
                    if (!morphRaw) morphRaw = cleanM;
                    j++;
                } else {
                    break;
                }
            }
            if (surface && /[\u0370-\u03FF\u1F00-\u1FFF]/.test(surface)) {
                tokens.push(normalizeGreekToken({
                    surface,
                    strongs,
                    morph: parseRobinsonToFeatures(morphRaw),
                    morphRaw
                }));
            }
            i = j;
        }
        return tokens;
    }

    function parseCsvLineRfc4180(line) {
        const cols = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (inQuotes) {
                if (ch === '"') {
                    if (i + 1 < line.length && line[i + 1] === '"') {
                        cur += '"';
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    cur += ch;
                }
            } else if (ch === '"') {
                inQuotes = true;
            } else if (ch === ',') {
                cols.push(cur);
                cur = '';
            } else {
                cur += ch;
            }
        }
        cols.push(cur);
        return cols;
    }

    function parseByzCsvToVerseMap(csvText, isParsedFormat) {
        const out = {};
        const cleaned = String(csvText || '').replace(/^\uFEFF/, '');
        const lines = cleaned.split(/\r?\n/);
        let chIdx = -1;
        let vsIdx = -1;
        let txtIdx = -1;
        let strongIdx = -1;
        let morphIdx = -1;
        let tokenRowMode = false;

        for (let i = 0; i < lines.length; i++) {
            const ln = lines[i].trim();
            if (!ln) continue;
            const cols = parseCsvLineRfc4180(ln);
            if (!cols.length) continue;

            // Detect header row once
            const firstTrim = cols[0].trim();
            if (i === 0 && !/^\d+$/.test(firstTrim) && cols.some((c) => /^(?:chapter|verse|book|text|word|strong)/i.test(c.trim()))) {
                cols.forEach((rawH, idx) => {
                    const h = rawH.trim().toLowerCase();
                    if (chIdx < 0 && /^ch/.test(h)) chIdx = idx;
                    else if (vsIdx < 0 && /^v(?:e|s)/.test(h)) vsIdx = idx;
                    else if (strongIdx < 0 && /strong/.test(h)) strongIdx = idx;
                    else if (morphIdx < 0 && /morph|pars/.test(h)) morphIdx = idx;
                    else if (txtIdx < 0 && /^(?:text|greek|word|surface|reading|body|verse_text)$/.test(h)) txtIdx = idx;
                });
                if (strongIdx >= 0 || morphIdx >= 0) tokenRowMode = true;
                continue;
            }

            // Infer indices dynamically if file had no header row
            let cI = chIdx;
            let vI = vsIdx;
            let tI = txtIdx;
            if (cI < 0 || vI < 0 || tI < 0) {
                if (cols.length >= 3 && /^\d+$/.test(cols[0].trim()) && /^\d+$/.test(cols[1].trim())) {
                    cI = 0; vI = 1; tI = 2;
                } else if (cols.length >= 4 && /^\d+$/.test(cols[1].trim()) && /^\d+$/.test(cols[2].trim())) {
                    cI = 1; vI = 2; tI = 3;
                } else {
                    continue;
                }
            }

            const ch = parseInt((cols[cI] || '').trim(), 10);
            const vs = parseInt((cols[vI] || '').trim(), 10);
            if (!ch || !vs) continue;
            const key = `${ch}_${vs}`;

            if (tokenRowMode) {
                const rawW = (cols[tI] || '').trim();
                if (!rawW) continue;
                const surf = /[\u0370-\u03FF\u1F00-\u1FFF]/.test(rawW) ? rawW : robinsonAsciiToUnicodeGreek(rawW);
                if (!/[\u0370-\u03FF\u1F00-\u1FFF]/.test(surf)) continue;
                const rawS = strongIdx >= 0 ? (cols[strongIdx] || '').trim() : '';
                const sNum = rawS.replace(/[^0-9]/g, '');
                const rawM = morphIdx >= 0 ? (cols[morphIdx] || '').trim().replace(/[{}]/g, '') : '';
                if (!out[key]) out[key] = [];
                out[key].push(normalizeGreekToken({
                    surface: surf,
                    strongs: sNum ? ('G' + sNum) : '',
                    morph: parseRobinsonToFeatures(rawM),
                    morphRaw: rawM
                }));
                continue;
            }

            const body = (cols.length > tI + 1 ? cols.slice(tI).join(',') : (cols[tI] || '')).trim();
            if (!body) continue;
            if (isParsedFormat) {
                const toks = parseRobinsonStrongsLine(body);
                if (toks.length) out[key] = toks;
            } else {
                const words = body.replace(/[⸀⸁⸂⸃⸄⸅⟦⟧\[\]]/g, '').split(/\s+/).filter((w) => /[\u0370-\u03FF\u1F00-\u1FFF]/.test(w));
                if (words.length) out[key] = words.map((w) => normalizeGreekToken({ surface: w }));
            }
        }
        return out;
    }

    function mergeAccentedSurfacesWithParsed(accentedMap, parsedMap) {
        if (!parsedMap) return accentedMap;
        if (!accentedMap) return parsedMap;
        const merged = {};
        Object.keys(parsedMap).forEach((k) => {
            const pToks = parsedMap[k] || [];
            const aToks = accentedMap[k] || [];
            if (!aToks.length) {
                merged[k] = pToks;
                return;
            }
            if (aToks.length === pToks.length) {
                // Copy accented surface only when base Greek spelling matches (never silently swap a textual variant)
                merged[k] = pToks.map((pt, idx) => {
                    const cand = aToks[idx].surface;
                    if (normalizeGreekPlain(pt.surface) === normalizeGreekPlain(cand)) {
                        return Object.assign({}, pt, { surface: cand });
                    }
                    return pt;
                });
                return;
            }
            // Monotonic lookahead match avoids grabbing repeated articles/prepositions from distant clauses
            let cursor = 0;
            merged[k] = pToks.map((pt) => {
                const pn = normalizeGreekPlain(pt.surface);
                const maxLook = Math.min(aToks.length, cursor + 8);
                for (let ai = cursor; ai < maxLook; ai++) {
                    if (normalizeGreekPlain(aToks[ai].surface) === pn) {
                        cursor = ai + 1;
                        return Object.assign({}, pt, { surface: aToks[ai].surface });
                    }
                }
                return pt;
            });
        });
        return merged;
    }

    function parseByzTxtWhBookToVerseMap(rawTxt, isParsed) {
        // Westcott-Hort .UWH / .WH verses wrap across multiple continuation lines, and inline
        // variants "| primary | secondary |" can span line breaks. Collect each full verse first!
        const rawVerses = {};
        const lines = String(rawTxt || '').split(/\r?\n/);
        let curKey = '';
        for (let li = 0; li < lines.length; li++) {
            const ln = lines[li].trim();
            if (!ln || ln.startsWith('#')) continue;
            const vm = ln.match(/^(?:[1-3]?[A-Za-z]+\s+)?(\d+):(\d+)\s+(.*)$/);
            if (vm) {
                curKey = `${parseInt(vm[1], 10)}_${parseInt(vm[2], 10)}`;
                if (!rawVerses[curKey]) rawVerses[curKey] = [];
                if (vm[3].trim()) rawVerses[curKey].push(vm[3].trim());
            } else if (curKey) {
                rawVerses[curKey].push(ln);
            }
        }

        const map = {};
        Object.keys(rawVerses).forEach((vKey) => {
            const fullLine = rawVerses[vKey].join(' ');
            if (isParsed) {
                const toks = parseRobinsonStrongsLine(fullLine);
                if (toks.length) map[vKey] = toks;
            } else {
                const cleaned = fullLine
                    .replace(/\|([^|]*)\|([^|]*)\|/g, ' $1 ')
                    .replace(/\|/g, ' ')
                    .replace(/[⸀⸁⸂⸃⸄⸅⟦⟧\[\]]/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                const toks = cleaned
                    .split(/\s+/)
                    .filter((w) => /[a-zA-Z\u0370-\u03FF\u1F00-\u1FFF]/.test(w))
                    .map((w) => /[\u0370-\u03FF\u1F00-\u1FFF]/.test(w) ? w : robinsonAsciiToUnicodeGreek(w))
                    .filter((w) => /[\u0370-\u03FF\u1F00-\u1FFF]/.test(w))
                    .map((w) => normalizeGreekToken({ surface: w }));
                if (toks.length) map[vKey] = toks;
            }
        });
        return map;
    }

    async function loadWestcottHortBookParsed(bookNum, chapter) {
        const bf = NT_BOOK_FILES[bookNum];
        if (!bf) return null;
        const cacheKey = `gk_wh_v3_${bookNum}`;
        const cached = await greekIdbGet(cacheKey);
        if (cached) {
            if (verseMapHasGreekDiacritics(cached)) {
                setGreekSourceMeta('WH', bookNum, 0, { label: 'W&H .UWH', fallback: false, title: `byztxt/greektext-westcott-hort parsed/${bf.byz}.UWH` });
                return cached;
            }
            const mergedChapKey = `gk_wh_v3_acc_${bookNum}_${chapter}`;
            const mergedCached = await greekIdbGet(mergedChapKey);
            if (mergedCached) {
                const hasAcc = verseMapHasGreekDiacritics(mergedCached);
                setGreekSourceMeta('WH', bookNum, chapter, {
                    label: hasAcc ? 'W&H .UWH + WHNU' : 'W&H .UWH',
                    fallback: false,
                    title: hasAcc
                        ? `Parsed from parsed/${bf.byz}.UWH with polytonic accents from bolls.life WHNU`
                        : `byztxt/greektext-westcott-hort parsed/${bf.byz}.UWH (unaccented Unicode)`
                });
                return mergedCached;
            }
            const chapSlice = {};
            const chPrefix = `${chapter}_`;
            Object.keys(cached).forEach((k) => { if (k.startsWith(chPrefix)) chapSlice[k] = cached[k]; });
            const accentedChap = await fetchBollsGreekChapter('WHNU', bookNum, chapter);
            const mergedChap = accentedChap ? mergeAccentedSurfacesWithParsed(accentedChap, chapSlice) : chapSlice;
            if (mergedChap && Object.keys(mergedChap).length) {
                const hasAcc = verseMapHasGreekDiacritics(mergedChap);
                await greekIdbSet(mergedChapKey, mergedChap);
                setGreekSourceMeta('WH', bookNum, chapter, {
                    label: hasAcc ? 'W&H .UWH + WHNU' : 'W&H .UWH',
                    fallback: false,
                    title: hasAcc
                        ? `Parsed from parsed/${bf.byz}.UWH with polytonic accents from bolls.life WHNU`
                        : `byztxt/greektext-westcott-hort parsed/${bf.byz}.UWH (unaccented Unicode)`
                });
            }
            return mergedChap;
        }

        // 1. Verified paths in byztxt/greektext-westcott-hort: parsed/<BOOK>.UWH (with textonly/<BOOK>.WH backup)
        let parsedBook = null;
        let usedSourceLabel = '';
        let usedSourceTitle = '';
        const failKey = `WH_REPO_${bookNum}`;
        if (!greekFailedLookups.has(failKey)) {
            const whUrls = [
                { url: `https://raw.githubusercontent.com/byztxt/greektext-westcott-hort/master/parsed/${bf.byz}.UWH`, isParsed: true, lbl: 'W&H .UWH', ttl: `byztxt/greektext-westcott-hort parsed/${bf.byz}.UWH` },
                { url: `https://cdn.jsdelivr.net/gh/byztxt/greektext-westcott-hort@master/parsed/${bf.byz}.UWH`, isParsed: true, lbl: 'W&H .UWH', ttl: `byztxt/greektext-westcott-hort parsed/${bf.byz}.UWH` },
                { url: `https://raw.githubusercontent.com/byztxt/greektext-westcott-hort/master/textonly/${bf.byz}.WH`, isParsed: false, lbl: 'W&H .WH', ttl: `byztxt/greektext-westcott-hort textonly/${bf.byz}.WH` },
                { url: `https://cdn.jsdelivr.net/gh/byztxt/greektext-westcott-hort@master/textonly/${bf.byz}.WH`, isParsed: false, lbl: 'W&H .WH', ttl: `byztxt/greektext-westcott-hort textonly/${bf.byz}.WH` }
            ];
            for (let i = 0; i < whUrls.length; i++) {
                try {
                    const spec = whUrls[i];
                    const res = await fetch(spec.url);
                    if (!res.ok) continue;
                    const txt = await res.text();
                    const map = parseByzTxtWhBookToVerseMap(txt, spec.isParsed);
                    if (Object.keys(map).length) {
                        parsedBook = map;
                        usedSourceLabel = spec.lbl;
                        usedSourceTitle = spec.ttl;
                        break;
                    }
                } catch (e) {}
            }
            if (!parsedBook) greekFailedLookups.add(failKey);
        }

        if (parsedBook) {
            await greekIdbSet(cacheKey, parsedBook);
            if (verseMapHasGreekDiacritics(parsedBook)) {
                setGreekSourceMeta('WH', bookNum, 0, { label: usedSourceLabel, fallback: false, title: usedSourceTitle });
                return parsedBook;
            }
            const chapSlice = {};
            const chPrefix = `${chapter}_`;
            Object.keys(parsedBook).forEach((k) => { if (k.startsWith(chPrefix)) chapSlice[k] = parsedBook[k]; });
            const accentedChap = await fetchBollsGreekChapter('WHNU', bookNum, chapter);
            const mergedChap = accentedChap ? mergeAccentedSurfacesWithParsed(accentedChap, chapSlice) : chapSlice;
            const mergedChapKey = `gk_wh_v3_acc_${bookNum}_${chapter}`;
            if (mergedChap && Object.keys(mergedChap).length) {
                const hasAcc = verseMapHasGreekDiacritics(mergedChap);
                await greekIdbSet(mergedChapKey, mergedChap);
                setGreekSourceMeta('WH', bookNum, chapter, {
                    label: hasAcc ? `${usedSourceLabel} + WHNU` : usedSourceLabel,
                    fallback: false,
                    title: hasAcc
                        ? `${usedSourceTitle} + polytonic accents from bolls.life WHNU`
                        : `${usedSourceTitle} (unaccented Unicode)`
                });
            }
            return mergedChap;
        }

        // 2. Fallback: Bolls.life WHNU chapter (cached)
        const bollsKey = `gk_wh_bolls_v3_${bookNum}_${chapter}`;
        const bollsCached = await greekIdbGet(bollsKey);
        if (bollsCached) {
            setGreekSourceMeta('WH', bookNum, chapter, { label: 'bolls.life WHNU', fallback: true, title: 'Fallback plain text from bolls.life WHNU' });
            return bollsCached;
        }
        const accentedChap = await fetchBollsGreekChapter('WHNU', bookNum, chapter);
        if (accentedChap && Object.keys(accentedChap).length) {
            await greekIdbSet(bollsKey, accentedChap);
            setGreekSourceMeta('WH', bookNum, chapter, { label: 'bolls.life WHNU', fallback: true, title: 'Fallback plain text from bolls.life WHNU' });
        }
        return accentedChap;
    }

    async function loadRp2018BookParsed(bookNum, chapter) {
        const bf = NT_BOOK_FILES[bookNum];
        if (!bf) return null;
        const usfmCode = DOCK_USFM_BY_NUM[bookNum] || bf.byz;
        const cacheKey = `gk_rp2018_v3_${bookNum}`;
        const cached = await greekIdbGet(cacheKey);
        if (cached) {
            setGreekSourceMeta('RP2018', bookNum, 0, { label: 'RP2018–23 CSV', fallback: false, title: `byztxt/byzantine-majority-text editions/rp2018-2023/csv/ (${bookNum === 65 ? 'JUD' : usfmCode}.csv)` });
            return cached;
        }

        // Fetch directly from GitHub Raw first (avoids jsDelivr 403 quirks on byztxt); only try jsDelivr on network/5xx/429
        const fetchByzTextSmart = async (relPath) => {
            const rawUrl = `https://raw.githubusercontent.com/byztxt/byzantine-majority-text/master/${relPath}`;
            const cdnUrl = `https://cdn.jsdelivr.net/gh/byztxt/byzantine-majority-text@master/${relPath}`;
            try {
                const res = await fetch(rawUrl);
                if (res.ok) return { text: await res.text(), status: res.status };
                if (res.status === 404) return { text: null, status: 404 };
            } catch (e) {}
            try {
                const res2 = await fetch(cdnUrl);
                if (res2.ok) return { text: await res2.text(), status: res2.status };
                return { text: null, status: res2.status };
            } catch (e) {
                return { text: null, status: 0 };
            }
        };

        const failKey = `RP_REPO_${bookNum}`;
        if (!greekFailedLookups.has(failKey)) {
            // Verified for Jude (book 65): editions/rp2018-2023/csv/.../JUD.csv (3-letter USFM code).
            // For any book where USFM differs from bf.byz, auto-detect and remember the winning style.
            let codeCandidates;
            if (bookNum === 65) {
                codeCandidates = ['JUD'];
            } else if (usfmCode === bf.byz) {
                codeCandidates = [usfmCode];
            } else {
                const savedStyle = localStorage.getItem('lexflow_rp_code_style_v1') || 'usfm';
                codeCandidates = savedStyle === 'byz' ? [bf.byz, usfmCode] : [usfmCode, bf.byz];
            }

            let winningCode = '';
            let accTxt = null;
            for (let ci = 0; ci < codeCandidates.length; ci++) {
                const code = codeCandidates[ci];
                const rAcc = await fetchByzTextSmart(`editions/rp2018-2023/csv/accented/no-variants/${code}.csv`);
                if (rAcc.text) {
                    accTxt = rAcc.text;
                    winningCode = code;
                    if (bookNum !== 65 && usfmCode !== bf.byz) {
                        try { localStorage.setItem('lexflow_rp_code_style_v1', code === bf.byz ? 'byz' : 'usfm'); } catch (e) {}
                    }
                    break;
                }
            }

            let parsedTxt = null;
            if (winningCode) {
                const rParsed = await fetchByzTextSmart(`editions/rp2018-2023/csv/strongs/with-parsing/${winningCode}.csv`);
                if (rParsed.text) parsedTxt = rParsed.text;
            } else {
                for (let ci = 0; ci < codeCandidates.length; ci++) {
                    const code = codeCandidates[ci];
                    const rParsed = await fetchByzTextSmart(`editions/rp2018-2023/csv/strongs/with-parsing/${code}.csv`);
                    if (rParsed.text) {
                        parsedTxt = rParsed.text;
                        winningCode = code;
                        break;
                    }
                }
            }

            const accMap = accTxt ? parseByzCsvToVerseMap(accTxt, false) : null;
            const parsedMap = parsedTxt ? parseByzCsvToVerseMap(parsedTxt, true) : null;
            const hasAcc = Boolean(accMap && Object.keys(accMap).length);
            const hasParsed = Boolean(parsedMap && Object.keys(parsedMap).length);
            const merged = hasAcc && hasParsed
                ? mergeAccentedSurfacesWithParsed(accMap, parsedMap)
                : (hasParsed ? parsedMap : (hasAcc ? accMap : null));

            if (merged && Object.keys(merged).length) {
                await greekIdbSet(cacheKey, merged);
                const label = (hasAcc && hasParsed) ? 'RP2018–23 CSV' : (hasAcc ? 'RP2018–23 text' : 'RP2018–23 parsed');
                const detail = (hasAcc && hasParsed)
                    ? `editions/rp2018-2023/csv/accented/no-variants/${winningCode}.csv + strongs/with-parsing/${winningCode}.csv`
                    : (hasAcc ? `editions/rp2018-2023/csv/accented/no-variants/${winningCode}.csv` : `editions/rp2018-2023/csv/strongs/with-parsing/${winningCode}.csv`);
                setGreekSourceMeta('RP2018', bookNum, 0, { label, fallback: false, title: `byztxt/byzantine-majority-text ${detail}` });
                return merged;
            }
            greekFailedLookups.add(failKey);
        }

        // Fallback: Bolls.life BYZ (cached per chapter)
        const bollsKey = `gk_rp_byz_v2_${bookNum}_${chapter}`;
        const bollsCached = await greekIdbGet(bollsKey);
        if (bollsCached) {
            setGreekSourceMeta('RP2018', bookNum, chapter, { label: 'bolls.life BYZ', fallback: true, title: 'Fallback Byzantine Majority Text via bolls.life BYZ' });
            return bollsCached;
        }
        const chapMap = await fetchBollsGreekChapter('BYZ', bookNum, chapter);
        if (chapMap && Object.keys(chapMap).length) {
            await greekIdbSet(bollsKey, chapMap);
            setGreekSourceMeta('RP2018', bookNum, chapter, { label: 'bolls.life BYZ', fallback: true, title: 'Fallback Byzantine Majority Text via bolls.life BYZ' });
        }
        return chapMap;
    }

    async function fetchGreekEditionVerseTokens(editionId, bookNum, chapter, verse) {
        if (bookNum < 40) return [];
        const vKey = `${chapter}_${verse}`;
        if (editionId === 'SRGNT') {
            return (await loadSrgntVerseTokens(bookNum, chapter, verse)) || [];
        }
        if (editionId === 'SBLGNT') {
            const bk = await loadSblgntBookParsed(bookNum);
            return (bk && bk[vKey]) ? bk[vKey] : [];
        }
        if (editionId === 'N1904') {
            const bk = await loadNestle1904BookParsed(bookNum);
            return (bk && bk[vKey]) ? bk[vKey] : [];
        }
        if (editionId === 'TISCH') {
            const bk = await loadTischendorfBookParsed(bookNum, chapter);
            return (bk && bk[vKey]) ? bk[vKey] : [];
        }
        if (editionId === 'WH') {
            const bk = await loadWestcottHortBookParsed(bookNum, chapter);
            return (bk && bk[vKey]) ? bk[vKey] : [];
        }
        if (editionId === 'RP2018') {
            const bk = await loadRp2018BookParsed(bookNum, chapter);
            return (bk && bk[vKey]) ? bk[vKey] : [];
        }
        return [];
    }

    // Enrich any fallback plain-text Greek tokens (e.g. from Bolls fallback) using lemma/Strong's/morph from sibling editions in the same verse
    function enrichMissingGreekTokensFromSiblings(editionsTokenMap) {
        const formIndex = new Map();
        Object.values(editionsTokenMap).forEach((toks) => {
            (toks || []).forEach((t) => {
                if (!t || !t.surface) return;
                const hasMorph = Boolean(t.morph && (t.morph.pos || t.morph.tense || t.morph.case));
                if (hasMorph && (t.strongs || t.normLemma)) {
                    const sk = normalizeGreekSurfaceKey(t.surface);
                    if (sk && !formIndex.has(sk)) formIndex.set(sk, t);
                }
            });
        });

        Object.keys(editionsTokenMap).forEach((edId) => {
            editionsTokenMap[edId] = (editionsTokenMap[edId] || []).map((t) => {
                const hasMorph = Boolean(t.morph && (t.morph.pos || t.morph.tense || t.morph.case));
                if (hasMorph) return t;
                const sk = normalizeGreekSurfaceKey(t.surface);
                const donor = formIndex.get(sk) || formIndex.get(sk + 'ν') || (sk.endsWith('ν') ? formIndex.get(sk.slice(0, -1)) : null);
                if (donor) {
                    return Object.assign({}, t, {
                        lemma: donor.lemma,
                        normLemma: donor.normLemma,
                        strongs: donor.strongs,
                        morph: Object.assign({}, donor.morph)
                    });
                }
                if (typeof window.analyzeGreekTokenMorphology === 'function') {
                    const prof = window.analyzeGreekTokenMorphology(t.surface, t.lemma || '', t.strongs || '', '', '');
                    if (prof && prof.pos) {
                        return Object.assign({}, t, {
                            morph: {
                                pos: prof.pos || '',
                                person: (prof.person || '').replace(/\s*Person/i, ''),
                                tense: prof.tense || '',
                                voice: prof.voice || '',
                                mood: prof.mood || '',
                                case: prof.caseState || '',
                                number: prof.number || '',
                                gender: prof.gender || ''
                            }
                        });
                    }
                }
                return t;
            });
        });
    }

    // ---- 3-COLOR MORPHOLOGICAL & WORD-ORDER DIFF ALGORITHM ----

    function levenshteinDistanceBounded(a, b, maxAllowed) {
        const la = a.length;
        const lb = b.length;
        if (Math.abs(la - lb) > maxAllowed) return maxAllowed + 1;
        let prev = new Int16Array(lb + 1);
        let cur = new Int16Array(lb + 1);
        for (let j = 0; j <= lb; j++) prev[j] = j;
        for (let i = 1; i <= la; i++) {
            cur[0] = i;
            let rowMin = cur[0];
            for (let j = 1; j <= lb; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                const val = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
                cur[j] = val;
                if (val < rowMin) rowMin = val;
            }
            if (rowMin > maxAllowed) return maxAllowed + 1;
            const tmp = prev; prev = cur; cur = tmp;
        }
        return prev[lb];
    }

    function areLongInflectedFormsSameWord(tokA, tokB) {
        if (!tokA || !tokB) return false;
        // Never collapse two tokens that explicitly carry DIFFERENT Strong's numbers
        // (protects exegetical pairs like καυχήσωμαι G2744 vs καυθήσωμαι G2545)
        if (tokA.strongs && tokB.strongs && tokA.strongs !== tokB.strongs) return false;
        const pA = (tokA.morph && tokA.morph.pos) || '';
        const pB = (tokB.morph && tokB.morph.pos) || '';
        if (pA && pB && pA !== pB) return false;
        const na = normalizeGreekSurfaceKey(tokA.surface);
        const nb = normalizeGreekSurfaceKey(tokB.surface);
        const minL = Math.min(na.length, nb.length);
        if (minL < 7) return false;
        let pref = 0;
        while (pref < minL && na[pref] === nb[pref]) pref++;
        if (pref < Math.max(5, Math.floor(minL * 0.6))) return false;
        const maxEd = Math.min(2, Math.floor(Math.max(na.length, nb.length) * 0.2));
        return levenshteinDistanceBounded(na, nb, maxEd) <= maxEd;
    }

    function tokensShareGreekLexeme(tokA, tokB) {
        if (!tokA || !tokB) return false;
        // 1. Exact/orthographically equivalent surface spelling (safe even across Strong's synonym tags like G1473/G2249)
        if (areSurfacesOrthographicallyEquivalent(tokA.surface, tokB.surface)) return true;
        if (detectMovableNuPair(tokA.surface, tokB.surface)) return true;
        // 2. Explicit Strong's comparison (conflicting Strong's = genuinely different word)
        if (tokA.strongs && tokB.strongs) {
            return tokA.strongs === tokB.strongs;
        }
        // 3. Normalized lemma comparison (including safe -νω / -ω dictionary variants like παρεισδύνω vs παρεισδύω)
        if (tokA.normLemma && tokB.normLemma) {
            if (tokA.normLemma === tokB.normLemma) return true;
            const kA = getGreekLemmaVariantKeys(tokA.normLemma);
            const kB = new Set(getGreekLemmaVariantKeys(tokB.normLemma));
            for (let i = 0; i < kA.length; i++) {
                if (kB.has(kA[i])) return true;
            }
        }
        return false;
    }

    function voiceValuesCompatible(vA, vB) {
        if (!vA || !vB || vA === vB) return true;
        if ((vA === 'Middle/Passive' && (vB === 'Middle' || vB === 'Passive')) ||
            (vB === 'Middle/Passive' && (vA === 'Middle' || vA === 'Passive'))) return true;
        return false;
    }

    function computeMorphFeatureDeltas(baseTok, edTok) {
        const nuPair = detectMovableNuPair(baseTok.surface, edTok.surface);
        // If the normalized Greek surface spelling is orthographically identical (elision/sandhi),
        // both editions have the exact same inflected word — never false-flag tagging-scheme differences.
        if (!nuPair && areSurfacesOrthographicallyEquivalent(baseTok.surface, edTok.surface)) {
            return { deltas: [], isMovableNu: false, nuPair: null };
        }
        const mA = baseTok.morph || {};
        const mB = edTok.morph || {};
        const deltas = [];
        const check = (label, a, b, compatFn) => {
            if (!a || !b) return;
            if (compatFn ? compatFn(a, b) : a === b) return;
            deltas.push({ feature: label, baseVal: a, edVal: b });
        };
        check('Tense',  mA.tense,  mB.tense);
        check('Voice',  mA.voice,  mB.voice, voiceValuesCompatible);
        check('Mood',   mA.mood,   mB.mood);
        check('Person', mA.person, mB.person);
        check('Case',   mA.case,   mB.case);
        check('Gender', mA.gender, mB.gender);
        check('Number', mA.number, mB.number);

        if (nuPair) {
            return { deltas, isMovableNu: deltas.length === 0, nuPair };
        }

        // Same lexeme & same grammatical tags (e.g. χάριτα vs χάριν, both Acc. Fem. Sg.) -> flag as alternate form, not a tag change
        if (!deltas.length) {
            const na = normalizeGreekSurfaceKey(baseTok.surface);
            const nb = normalizeGreekSurfaceKey(edTok.surface);
            if (na && nb && na !== nb) {
                const sumA = formatMorphSummary(mA);
                const sumB = formatMorphSummary(mB);
                const sameParsedTag = Boolean(mA.pos && mB.pos && sumA === sumB);
                deltas.push({
                    feature: sameParsedTag ? 'Form Variant' : 'Inflected Form',
                    baseVal: baseTok.surface,
                    edVal: edTok.surface,
                    sameParsing: sameParsedTag,
                    sharedSummary: sameParsedTag ? sumA : ''
                });
            }
        }
        return { deltas, isMovableNu: false, nuPair: null };
    }

    function diffGreekEditionAgainstBase(baseTokens, edTokens) {
        const B = baseTokens || [];
        const E = edTokens || [];
        const m = B.length;
        const n = E.length;

        // 1. Order-preserving LCS by lexeme (with tie-break favoring exact surface match)
        const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
        for (let i = m - 1; i >= 0; i--) {
            for (let j = n - 1; j >= 0; j--) {
                if (tokensShareGreekLexeme(B[i], E[j])) {
                    const bonus = areSurfacesOrthographicallyEquivalent(B[i].surface, E[j].surface) ? 101 : 100;
                    dp[i][j] = dp[i + 1][j + 1] + bonus;
                } else {
                    dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
                }
            }
        }

        const lcsPairs = [];
        const matchedB = new Set();
        const matchedE = new Set();
        let i = 0, j = 0;
        while (i < m && j < n) {
            if (tokensShareGreekLexeme(B[i], E[j])) {
                const bonus = areSurfacesOrthographicallyEquivalent(B[i].surface, E[j].surface) ? 101 : 100;
                if (dp[i][j] === dp[i + 1][j + 1] + bonus) {
                    lcsPairs.push([i, j]);
                    matchedB.add(i);
                    matchedE.add(j);
                    i++; j++;
                    continue;
                }
            }
            if (dp[i + 1][j] >= dp[i][j + 1]) i++;
            else j++;
        }

        const annotations = new Array(n).fill(null);
        const baseUsage = new Array(m).fill(null);

        // Mark in-order LCS matches: same vs light-green morph diff
        lcsPairs.forEach(([bi, ej]) => {
            const cmp = computeMorphFeatureDeltas(B[bi], E[ej]);
            const deltas = cmp.deltas;
            const rec = {
                token: E[ej],
                baseToken: B[bi],
                baseIdx: bi,
                edIdx: ej,
                isWordDiff: false,
                isOrderDiff: false,
                isMorphDiff: deltas.length > 0,
                isMovableNuDiff: cmp.isMovableNu,
                nuPair: cmp.nuPair,
                morphDeltas: deltas,
                kind: cmp.isMovableNu ? 'nu' : (deltas.length > 0 ? 'morph' : 'same')
            };
            annotations[ej] = rec;
            baseUsage[bi] = rec;
        });

        // 2. Match remaining unmatched tokens with the same lexeme -> Blue Underline (Word Order Shift!)
        const unmatchedB = [];
        for (let bi = 0; bi < m; bi++) if (!matchedB.has(bi)) unmatchedB.push(bi);
        const unmatchedE = [];
        for (let ej = 0; ej < n; ej++) if (!matchedE.has(ej)) unmatchedE.push(ej);

        const usedTransB = new Set();
        unmatchedE.forEach((ej) => {
            let bestBi = -1;
            let bestScore = -Infinity;
            unmatchedB.forEach((bi) => {
                if (usedTransB.has(bi)) return;
                if (!tokensShareGreekLexeme(B[bi], E[ej])) return;
                const exactSurf = areSurfacesOrthographicallyEquivalent(B[bi].surface, E[ej].surface) ? 50 : 0;
                const score = exactSurf - Math.abs(bi - ej);
                if (score > bestScore) { bestScore = score; bestBi = bi; }
            });
            if (bestBi >= 0) {
                usedTransB.add(bestBi);
                matchedB.add(bestBi);
                matchedE.add(ej);
                const cmp = computeMorphFeatureDeltas(B[bestBi], E[ej]);
                const deltas = cmp.deltas;
                const rec = {
                    token: E[ej],
                    baseToken: B[bestBi],
                    baseIdx: bestBi,
                    edIdx: ej,
                    isWordDiff: false,
                    isOrderDiff: true,
                    isMorphDiff: deltas.length > 0,
                    isMovableNuDiff: cmp.isMovableNu,
                    nuPair: cmp.nuPair,
                    morphDeltas: deltas,
                    kind: cmp.isMovableNu ? 'order+nu' : (deltas.length > 0 ? 'order+morph' : 'order')
                };
                annotations[ej] = rec;
                baseUsage[bestBi] = rec;
            }
        });

        // 3. Remaining unmatched E tokens -> Yellow Highlight (Different Word / Substitution / Addition)
        const stillUnmatchedB = [];
        for (let bi = 0; bi < m; bi++) if (!matchedB.has(bi)) stillUnmatchedB.push(bi);
        const claimedSubB = new Set();

        for (let ej = 0; ej < n; ej++) {
            if (annotations[ej]) continue;
            // Check if there's an unmatched Base word right in the corresponding slot (substitution vs pure addition)
            let subBaseIdx = -1;
            let bestDist = Infinity;
            stillUnmatchedB.forEach((bi) => {
                if (claimedSubB.has(bi)) return;
                const dist = Math.abs(bi - ej);
                if (dist <= 2 && dist < bestDist) { bestDist = dist; subBaseIdx = bi; }
            });
            if (subBaseIdx >= 0) claimedSubB.add(subBaseIdx);

            let rec;
            if (subBaseIdx >= 0 && areLongInflectedFormsSameWord(B[subBaseIdx], E[ej])) {
                const cmp = computeMorphFeatureDeltas(B[subBaseIdx], E[ej]);
                const deltas = cmp.deltas;
                rec = {
                    token: E[ej],
                    baseToken: B[subBaseIdx],
                    baseIdx: subBaseIdx,
                    edIdx: ej,
                    isWordDiff: false,
                    isOrderDiff: false,
                    isMorphDiff: deltas.length > 0,
                    isMovableNuDiff: cmp.isMovableNu,
                    nuPair: cmp.nuPair,
                    morphDeltas: deltas,
                    kind: cmp.isMovableNu ? 'nu' : (deltas.length > 0 ? 'morph' : 'same')
                };
            } else {
                rec = {
                    token: E[ej],
                    baseToken: subBaseIdx >= 0 ? B[subBaseIdx] : null,
                    baseIdx: subBaseIdx,
                    edIdx: ej,
                    isWordDiff: true,
                    isOrderDiff: false,
                    isMorphDiff: false,
                    isMovableNuDiff: false,
                    nuPair: null,
                    morphDeltas: [],
                    kind: subBaseIdx >= 0 ? 'substitution' : 'addition'
                };
            }
            annotations[ej] = rec;
            if (subBaseIdx >= 0) baseUsage[subBaseIdx] = rec;
        }

        // 4. Remaining unmatched Base tokens (omitted in this edition) -> map to insertion slot before next LCS anchor
        const omissionsByInsertPos = new Map();
        for (let bi = 0; bi < m; bi++) {
            if (matchedB.has(bi) || claimedSubB.has(bi)) continue;
            let insertAt = n;
            for (let k = 0; k < lcsPairs.length; k++) {
                if (lcsPairs[k][0] > bi) { insertAt = lcsPairs[k][1]; break; }
            }
            if (!omissionsByInsertPos.has(insertAt)) omissionsByInsertPos.set(insertAt, []);
            omissionsByInsertPos.get(insertAt).push({ baseToken: B[bi], baseIdx: bi });
        }

        const counts = { word: 0, order: 0, morph: 0, nu: 0, omissions: 0 };
        annotations.forEach((a) => {
            if (!a) return;
            if (a.isWordDiff) counts.word++;
            if (a.isOrderDiff) counts.order++;
            if (a.isMorphDiff) counts.morph++;
            if (a.isMovableNuDiff) counts.nu++;
        });
        omissionsByInsertPos.forEach((arr) => { counts.omissions += arr.length; });

        return { annotations, omissionsByInsertPos, baseUsage, counts };
    }

    // ---- FLOATING HOVER / TAP POPOVER FOR GREEK DIFFS ----
    let greekPopoverHideTimer = 0;

    function ensureGreekDiffPopover() {
        let pop = document.getElementById('lfGreekDiffPopover');
        if (pop) return pop;
        pop = document.createElement('div');
        pop.id = 'lfGreekDiffPopover';
        document.body.appendChild(pop);

        pop.addEventListener('mouseenter', () => clearTimeout(greekPopoverHideTimer));
        pop.addEventListener('mouseleave', () => scheduleHideGreekDiffPopover(180));
        document.addEventListener('pointerdown', (e) => {
            if (!pop.classList.contains('open')) return;
            if (e.target && e.target.closest && e.target.closest('#lfGreekDiffPopover, .lf-gk-tok, .lf-gk-omission')) return;
            hideGreekDiffPopover();
        }, { passive: true, capture: true });
        return pop;
    }

    function hideGreekDiffPopover() {
        clearTimeout(greekPopoverHideTimer);
        const pop = document.getElementById('lfGreekDiffPopover');
        if (pop) pop.classList.remove('open');
    }

    function scheduleHideGreekDiffPopover(delay = 220) {
        clearTimeout(greekPopoverHideTimer);
        greekPopoverHideTimer = setTimeout(hideGreekDiffPopover, delay);
    }

    function showGreekDiffPopover(anchorEl, htmlContent, lookupQuery) {
        clearTimeout(greekPopoverHideTimer);
        const pop = ensureGreekDiffPopover();
        pop.innerHTML = htmlContent;
        pop.classList.add('open');

        const lexBtn = pop.querySelector('#lfGkPopLexBtn');
        if (lexBtn && lookupQuery) {
            lexBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                hideGreekDiffPopover();
                if (typeof window.openThayersModal === 'function') window.openThayersModal(lookupQuery);
            });
        }

        const aRect = anchorEl.getBoundingClientRect();
        const pRect = pop.getBoundingClientRect();
        const pw = pRect.width || 320;
        const ph = pRect.height || 140;
        let left = aRect.left + (aRect.width / 2) - (pw / 2);
        left = Math.max(10, Math.min(window.innerWidth - pw - 10, left));
        let top = aRect.top - ph - 10;
        if (top < 12) top = Math.min(window.innerHeight - ph - 10, aRect.bottom + 10);
        pop.style.left = `${Math.round(left)}px`;
        pop.style.top = `${Math.round(top)}px`;
    }

    function buildGreekDiffPopoverHtml(info, edShort, baseShort) {
        const badges = [];
        if (info.isOmission) badges.push('<span class="lf-gk-pop-badge word">Omitted Word</span>');
        if (info.isWordDiff) badges.push(`<span class="lf-gk-pop-badge word">${info.kind === 'substitution' ? 'Different Word' : 'Added Word'}</span>`);
        const isAltFormOnly = Boolean(
            info.isMorphDiff &&
            Array.isArray(info.morphDeltas) &&
            info.morphDeltas.length === 1 &&
            info.morphDeltas[0].sameParsing
        );
        if (info.isMorphDiff) {
            badges.push(`<span class="lf-gk-pop-badge morph">${isAltFormOnly ? 'Alternate Form' : 'Grammatical Form Diff'}</span>`);
        }
        if (info.isOrderDiff) badges.push('<span class="lf-gk-pop-badge order">Different Word Order</span>');
        if (info.isMovableNuDiff) badges.push('<span class="lf-gk-pop-badge nu">Movable ν</span>');
        if (!badges.length) badges.push('<span class="lf-gk-pop-badge" style="background:rgba(148,163,184,0.22);color:inherit;">Matches Base</span>');

        if (info.isOmission) {
            const bt = info.baseToken;
            const lookup = bt.strongs || bt.lemma || bt.surface;
            return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
                    <div style="display:flex;gap:4px;flex-wrap:wrap;">${badges.join('')}</div>
                    <span style="font-size:10.5px;opacity:0.7;">${escapeHtml(edShort)} vs. ${escapeHtml(baseShort)}</span>
                </div>
                <div style="font-size:12px;">
                    <strong>${escapeHtml(edShort)}</strong> omits the word found in <strong>${escapeHtml(baseShort)}</strong> (word #${info.baseIdx + 1}):
                </div>
                <div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:rgba(253,224,71,0.22);border:1px solid rgba(202,138,4,0.38);">
                    <div style="font-family:'SBL Greek',Georgia,serif;font-size:16px;font-weight:700;">${escapeHtml(bt.surface)}</div>
                    <div style="font-size:11px;opacity:0.85;">Lemma: <strong>${escapeHtml(bt.lemma)}</strong>${bt.strongs ? ' · ' + escapeHtml(bt.strongs) : ''} · ${escapeHtml(formatMorphSummary(bt.morph))}</div>
                </div>
                <div style="margin-top:7px;display:flex;justify-content:flex-end;">
                    <button type="button" id="lfGkPopLexBtn" style="padding:3px 9px;border-radius:8px;border:none;background:#4f46e5;color:#fff;font-size:11px;font-weight:700;cursor:pointer;">Thayer's Lexicon →</button>
                </div>
            `;
        }

        const tok = info.token;
        const bt = info.baseToken;
        const sections = [];

        if (info.isWordDiff) {
            if (bt) {
                sections.push(`
                    <div style="padding:6px 8px;border-radius:8px;background:rgba(253,224,71,0.20);border:1px solid rgba(202,138,4,0.38);display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div>
                            <div style="font-size:10px;font-weight:800;opacity:0.75;text-transform:uppercase;">${escapeHtml(baseShort)} (Base)</div>
                            <div style="font-family:'SBL Greek',Georgia,serif;font-size:15.5px;font-weight:700;">${escapeHtml(bt.surface)}</div>
                            <div style="font-size:10.5px;opacity:0.82;">${escapeHtml(bt.lemma)}${bt.strongs ? ' (' + escapeHtml(bt.strongs) + ')' : ''}</div>
                            <div style="font-size:10px;opacity:0.72;">${escapeHtml(formatMorphSummary(bt.morph))}</div>
                        </div>
                        <div>
                            <div style="font-size:10px;font-weight:800;opacity:0.75;text-transform:uppercase;">${escapeHtml(edShort)}</div>
                            <div style="font-family:'SBL Greek',Georgia,serif;font-size:15.5px;font-weight:700;">${escapeHtml(tok.surface)}</div>
                            <div style="font-size:10.5px;opacity:0.82;">${escapeHtml(tok.lemma)}${tok.strongs ? ' (' + escapeHtml(tok.strongs) + ')' : ''}</div>
                            <div style="font-size:10px;opacity:0.72;">${escapeHtml(formatMorphSummary(tok.morph))}</div>
                        </div>
                    </div>
                `);
            } else {
                sections.push(`
                    <div style="padding:6px 8px;border-radius:8px;background:rgba(253,224,71,0.20);border:1px solid rgba(202,138,4,0.38);">
                        <strong>Added in ${escapeHtml(edShort)}</strong> (not present in ${escapeHtml(baseShort)}):
                        <span style="font-family:'SBL Greek',Georgia,serif;font-size:15px;font-weight:700;margin-left:4px;">${escapeHtml(tok.surface)}</span>
                    </div>
                `);
            }
        }

        if (info.isMorphDiff && bt) {
            const deltaRows = (info.morphDeltas || []).map((d) => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;padding:2px 0;">
                    <span style="font-weight:800;color:#15803d;" class="dark:!text-emerald-300">${escapeHtml(d.feature)}:</span>
                    <span><strong>${escapeHtml(d.baseVal)}</strong> &rarr; <strong>${escapeHtml(d.edVal)}</strong></span>
                </div>
            `).join('');
            const morphHeader = isAltFormOnly
                ? `Same word (<strong style="font-family:'SBL Greek',Georgia,serif;font-size:13px;">${escapeHtml(tok.lemma)}</strong>${tok.strongs ? ' · ' + escapeHtml(tok.strongs) : ''}) &amp; same parsing — alternate inflected spelling:`
                : `Same word (<strong style="font-family:'SBL Greek',Georgia,serif;font-size:13px;">${escapeHtml(tok.lemma)}</strong>${tok.strongs ? ' · ' + escapeHtml(tok.strongs) : ''}) — different grammatical form:`;
            const morphBody = isAltFormOnly
                ? `<div style="font-size:11px;opacity:0.88;margin-bottom:4px;">
                        <strong>${escapeHtml(baseShort)}:</strong> <span style="font-family:'SBL Greek',Georgia,serif;font-size:14px;">${escapeHtml(bt.surface)}</span> &rarr;
                        <strong>${escapeHtml(edShort)}:</strong> <span style="font-family:'SBL Greek',Georgia,serif;font-size:14px;">${escapeHtml(tok.surface)}</span><br>
                        <span style="opacity:0.78;">Both parsed as: ${escapeHtml(info.morphDeltas[0].sharedSummary)}</span>
                    </div>`
                : `<div style="font-size:11px;opacity:0.88;margin-bottom:4px;">
                        <strong>${escapeHtml(baseShort)}:</strong> <span style="font-family:'SBL Greek',Georgia,serif;font-size:14px;">${escapeHtml(bt.surface)}</span> (${escapeHtml(formatMorphSummary(bt.morph))})<br>
                        <strong>${escapeHtml(edShort)}:</strong> <span style="font-family:'SBL Greek',Georgia,serif;font-size:14px;">${escapeHtml(tok.surface)}</span> (${escapeHtml(formatMorphSummary(tok.morph))})
                    </div>
                    ${deltaRows}`;
            sections.push(`
                <div style="padding:7px 9px;border-radius:8px;background:rgba(134,239,172,0.24);border:1px solid rgba(22,163,74,0.38);">
                    <div style="font-size:11px;margin-bottom:4px;">${morphHeader}</div>
                    ${morphBody}
                </div>
            `);
        }

        if (info.isOrderDiff && bt) {
            sections.push(`
                <div style="padding:6px 8px;border-radius:8px;background:rgba(59,130,246,0.12);border:1px solid rgba(37,99,235,0.35);font-size:11.5px;">
                    <strong>Word Order Shift:</strong> Word <strong>#${info.baseIdx + 1}</strong> in ${escapeHtml(baseShort)} &rarr; Word <strong>#${info.edIdx + 1}</strong> in ${escapeHtml(edShort)}.
                </div>
            `);
        }

        if (info.isMovableNuDiff && bt) {
            sections.push(`
                <div style="padding:6px 8px;border-radius:8px;background:rgba(34,197,94,0.12);border:1px dashed rgba(22,163,74,0.55);font-size:11.5px;">
                    <strong>Movable ν (ν ἐφελκυστικόν):</strong> <strong>${escapeHtml(baseShort)}:</strong> <span style="font-family:'SBL Greek',Georgia,serif;font-size:14px;">${escapeHtml(bt.surface)}</span> &rarr; <strong>${escapeHtml(edShort)}:</strong> <span style="font-family:'SBL Greek',Georgia,serif;font-size:14px;">${escapeHtml(tok.surface)}</span>.<br>
                    <span style="opacity:0.8;">Phonetic/stylistic ν ending — no change in parsing or meaning.</span>
                </div>
            `);
        }

        if (!sections.length) {
            sections.push(`
                <div style="font-size:11.5px;opacity:0.88;">
                    <strong style="font-family:'SBL Greek',Georgia,serif;font-size:15px;">${escapeHtml(tok.surface)}</strong>
                    &bull; Lemma: <strong>${escapeHtml(tok.lemma)}</strong>${tok.strongs ? ' (' + escapeHtml(tok.strongs) + ')' : ''}<br>
                    <span>${escapeHtml(formatMorphSummary(tok.morph))}</span>
                </div>
            `);
        }

        return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
                <div style="display:flex;gap:4px;flex-wrap:wrap;">${badges.join('')}</div>
                <span style="font-size:10.5px;opacity:0.7;">${escapeHtml(edShort)} vs. ${escapeHtml(baseShort)}</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;">${sections.join('')}</div>
            <div style="margin-top:7px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <span style="font-size:10.5px;opacity:0.7;">${escapeHtml(tok.lemma)}${tok.strongs ? ' · ' + escapeHtml(tok.strongs) : ''}</span>
                <button type="button" id="lfGkPopLexBtn" style="padding:3px 9px;border-radius:8px;border:none;background:#4f46e5;color:#fff;font-size:11px;font-weight:700;cursor:pointer;">Thayer's Lexicon →</button>
            </div>
        `;
    }

    function renderGreekComparePills() {
        const wrap = document.getElementById('lfCompareTransPills');
        if (!wrap) return;
        const baseId = state.greekBaseEdition || 'SBLGNT';
        wrap.innerHTML = GREEK_EDITIONS.map((ed) => {
            const on = state.enabledGreekEditions.has(ed.id);
            const isBase = ed.id === baseId;
            return `<button type="button" class="lf-compare-pill ${on ? 'lf-gk-on' : ''}" data-gk-ed="${ed.id}" title="${escapeHtml(ed.full)} — ${escapeHtml(ed.tradition)}">${isBase ? '★ ' : ''}${escapeHtml(ed.short)}</button>`;
        }).join('');

        wrap.querySelectorAll('[data-gk-ed]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.gkEd;
                if (id === state.greekBaseEdition) {
                    showDockToast(`${id} is the active Base Edition — switch Base Edition first to hide it.`);
                    return;
                }
                if (state.enabledGreekEditions.has(id)) {
                    if (state.enabledGreekEditions.size > 2) state.enabledGreekEditions.delete(id);
                } else {
                    state.enabledGreekEditions.add(id);
                }
                try {
                    localStorage.setItem('lexflow_dock_greek_editions_v1', JSON.stringify(Array.from(state.enabledGreekEditions)));
                } catch (e) {}
                renderCompareTab();
            });
        });
    }

    async function renderGreekCompareTab(myToken) {
        const content = document.getElementById('lfCompareContent');
        const { bookNum, bookName, chapter, verse } = state.compareRef;
        renderGreekComparePills();

        if (bookNum < 40) {
            content.classList.remove('lf-gk-sticky-mode');
            content.innerHTML = `
                <div class="p-4 rounded-xl bg-amber-50 dark:bg-zinc-800 border border-amber-300 dark:border-zinc-700 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                    <div class="font-bold"><i class="fa-solid fa-scroll mr-1.5"></i>Greek Critical Editions Compare is for New Testament Passages</div>
                    <p>You are currently viewing <strong>${escapeHtml(bookName)} ${chapter}:${verse}</strong> (Old Testament). Navigate to any New Testament verse (Matthew–Revelation) to compare <strong>SBLGNT, SRGNT, Nestle 1904, Tischendorf 8th, Westcott–Hort, and RP 2018</strong>—or click below to jump to a classic textual-variant test verse:</p>
                    <div class="flex flex-wrap gap-1.5 pt-1">
                        <button type="button" data-gk-sample="45:5:1:Romans" class="px-2.5 py-1 rounded-lg bg-violet-600 text-white font-bold text-[11px] cursor-pointer">Romans 5:1 (ἔχομεν vs ἔχωμεν)</button>
                        <button type="button" data-gk-sample="43:1:18:John" class="px-2.5 py-1 rounded-lg bg-violet-600 text-white font-bold text-[11px] cursor-pointer">John 1:18 (θεός vs υἱός)</button>
                        <button type="button" data-gk-sample="58:1:3:Hebrews" class="px-2.5 py-1 rounded-lg bg-violet-600 text-white font-bold text-[11px] cursor-pointer">Hebrews 1:3</button>
                    </div>
                </div>
            `;
            content.querySelectorAll('[data-gk-sample]').forEach((b) => {
                b.addEventListener('click', () => {
                    const [bn, ch, vs, nm] = b.dataset.gkSample.split(':');
                    state.compareRef = { bookNum: parseInt(bn, 10), bookName: nm, chapter: parseInt(ch, 10), verse: parseInt(vs, 10) };
                    renderCompareTab();
                });
            });
            return;
        }

        const baseId = state.greekBaseEdition || 'SBLGNT';
        state.enabledGreekEditions.add(baseId);
        const orderedActive = [
            GREEK_EDITIONS.find((e) => e.id === baseId),
            ...GREEK_EDITIONS.filter((e) => e.id !== baseId && state.enabledGreekEditions.has(e.id))
        ].filter(Boolean);

        content.classList.remove('lf-gk-sticky-mode');
        content.innerHTML = `<div class="p-6 text-center text-xs text-gray-500 dark:text-gray-400"><i class="fa-solid fa-spinner fa-spin mr-1.5 text-violet-500"></i>Loading ${orderedActive.length} Greek critical editions for <strong>${escapeHtml(bookName)} ${chapter}:${verse}</strong>…</div>`;

        const resultsArr = await Promise.all(
            orderedActive.map((ed) => fetchGreekEditionVerseTokens(ed.id, bookNum, chapter, verse))
        );
        if (myToken !== compareRenderToken) return;

        const tokenMap = {};
        orderedActive.forEach((ed, idx) => {
            tokenMap[ed.id] = resultsArr[idx] || [];
        });
        enrichMissingGreekTokensFromSiblings(tokenMap);

        const baseEd = orderedActive[0];
        const baseTokens = tokenMap[baseEd.id] || [];
        if (!baseTokens.length) {
            content.classList.remove('lf-gk-sticky-mode');
            content.innerHTML = `<div class="p-4 rounded-xl bg-amber-50 dark:bg-zinc-800 border border-amber-300 dark:border-zinc-700 text-xs text-amber-900 dark:text-amber-200">Could not load Base Edition (<strong>${escapeHtml(baseEd.short)}</strong>) for ${escapeHtml(bookName)} ${chapter}:${verse}. Try switching the Base Edition dropdown or check your connection.</div>`;
            return;
        }

        const diffByEd = {};
        const baseDivergentIndices = new Set();
        orderedActive.slice(1).forEach((ed) => {
            const toks = tokenMap[ed.id] || [];
            if (!toks.length) return;
            const d = diffGreekEditionAgainstBase(baseTokens, toks);
            diffByEd[ed.id] = d;
            d.annotations.forEach((a) => {
                if (a && a.baseIdx >= 0 && (a.isWordDiff || a.isOrderDiff || a.isMorphDiff || a.isMovableNuDiff)) {
                    baseDivergentIndices.add(a.baseIdx);
                }
            });
            d.omissionsByInsertPos.forEach((list) => {
                list.forEach((om) => baseDivergentIndices.add(om.baseIdx));
            });
        });

        const legendHtml = `
            <div class="p-2.5 rounded-xl bg-slate-100/90 dark:bg-zinc-800/80 border border-gray-200 dark:border-zinc-700 text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span class="inline-flex items-center gap-1"><span class="lf-gk-diff-word px-1.5 py-0 rounded text-[10.5px] font-bold">Word</span> Different word / omission</span>
                <span class="inline-flex items-center gap-1"><span class="lf-gk-diff-order px-1.5 py-0 rounded text-[10.5px] font-bold">Order</span> Word order shift</span>
                <span class="inline-flex items-center gap-1"><span class="lf-gk-diff-morph px-1.5 py-0 rounded text-[10.5px] font-bold">Form</span> Same word, diff. case/gender/tense/mood</span>
                <span class="inline-flex items-center gap-1"><span class="lf-gk-diff-nu px-1.5 py-0 rounded text-[10.5px] font-bold">ν</span> Movable ν</span>
            </div>
        `;

        const hoverPayloadStore = new Map();
        let hoverUid = 0;
        const regHover = (payload, edShort, baseShort, lookupQuery) => {
            const k = `gk_${++hoverUid}`;
            hoverPayloadStore.set(k, { payload, edShort, baseShort, lookupQuery });
            return k;
        };

        const pinBase = state.pinGreekBase !== false;
        content.classList.toggle('lf-gk-sticky-mode', pinBase);

        const renderSourceBadge = (edId) => {
            const meta = getGreekSourceMeta(edId, bookNum, chapter);
            if (!meta) return '';
            return `<span class="lf-gk-src-badge ${meta.fallback ? 'fallback' : ''}" title="${escapeHtml(meta.title || meta.label)}">${escapeHtml(meta.label)}</span>`;
        };

        let baseCardHtml = '';
        const otherCardsHtml = orderedActive.map((ed, cardIdx) => {
            const toks = tokenMap[ed.id] || [];
            const isBase = cardIdx === 0;

            if (!toks.length) {
                return `
                    <div class="p-3 rounded-xl bg-white/80 dark:bg-zinc-800/70 border border-dashed border-gray-300 dark:border-zinc-700 text-xs text-gray-500">
                        <div class="flex items-center justify-between">
                            <span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-gray-200 dark:bg-zinc-700 text-gray-700 dark:text-gray-200">${escapeHtml(ed.short)}</span>
                            <span class="text-[10.5px]">Unavailable for this verse</span>
                        </div>
                    </div>
                `;
            }

            if (isBase) {
                const spans = toks.map((t, ti) => {
                    const hasAnyDiv = state.highlightDivergence && baseDivergentIndices.has(ti);
                    const hk = regHover({ token: t, baseToken: t, baseIdx: ti, edIdx: ti, isWordDiff: false, isOrderDiff: false, isMorphDiff: false, morphDeltas: [] }, ed.short, ed.short, t.strongs || t.lemma || t.surface);
                    return `<span class="lf-gk-tok ${hasAnyDiv ? 'lf-gk-base-locus' : ''}" data-gk-pop="${hk}">${escapeHtml(t.surface)}</span>`;
                }).join(' ');
                baseCardHtml = `
                    <div class="lf-gk-sticky-base-wrap ${pinBase ? '' : 'lf-gk-unpinned'}">
                        <div class="lf-gk-sticky-base-card p-3 rounded-xl border-2 border-violet-300 dark:border-violet-700 space-y-1.5">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div class="flex items-center gap-1.5 flex-wrap">
                                    <span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-violet-600 text-white">★ ${escapeHtml(ed.short)} (Base)</span>
                                    <span class="text-[10.5px] font-semibold text-violet-700 dark:text-violet-300">${escapeHtml(ed.tradition)}</span>
                                    ${renderSourceBadge(ed.id)}
                                </div>
                                <div class="flex items-center gap-1.5">
                                    <span class="text-[10.5px] text-gray-500 dark:text-gray-400">${escapeHtml(ed.year)}</span>
                                    <button type="button" data-gk-pin-base="1" title="${pinBase ? 'Unpin base edition' : 'Keep base edition floating at top'}" class="px-1.5 py-0.5 rounded-md text-[10px] font-bold border border-violet-300 dark:border-violet-700 ${pinBase ? 'bg-violet-600 text-white' : 'bg-white dark:bg-zinc-800 text-violet-700 dark:text-violet-300'} cursor-pointer">
                                        <i class="fa-solid fa-thumbtack mr-0.5"></i>${pinBase ? 'Pinned' : 'Pin'}
                                    </button>
                                </div>
                            </div>
                            <div class="lf-gk-base-tok-flow leading-relaxed text-gray-900 dark:text-gray-100">${spans}</div>
                        </div>
                    </div>
                `;
                return '';
            }

            const diff = diffByEd[ed.id];
            const c = diff.counts;
            const totalDiffs = c.word + c.order + c.morph + c.nu + c.omissions;
            const statParts = [];
            if (c.word + c.omissions > 0) statParts.push(`<span class="lf-gk-pop-badge word">${c.word + c.omissions} word</span>`);
            if (c.order > 0) statParts.push(`<span class="lf-gk-pop-badge order">${c.order} order</span>`);
            if (c.morph > 0) statParts.push(`<span class="lf-gk-pop-badge morph">${c.morph} form</span>`);
            if (c.nu > 0) statParts.push(`<span class="lf-gk-pop-badge nu">${c.nu} ν</span>`);
            const statBadgeHtml = totalDiffs === 0
                ? `<span class="text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400"><i class="fa-solid fa-check mr-0.5"></i>Identical to ${escapeHtml(baseEd.short)}</span>`
                : `<div class="flex items-center gap-1 flex-wrap">${statParts.join('')}</div>`;

            const outParts = [];
            for (let ei = 0; ei <= toks.length; ei++) {
                if (state.highlightDivergence && diff.omissionsByInsertPos.has(ei)) {
                    diff.omissionsByInsertPos.get(ei).forEach((om) => {
                        const hk = regHover({ isOmission: true, baseToken: om.baseToken, baseIdx: om.baseIdx }, ed.short, baseEd.short, om.baseToken.strongs || om.baseToken.lemma || om.baseToken.surface);
                        outParts.push(`<span class="lf-gk-omission" data-gk-pop="${hk}">[–]</span>`);
                    });
                }
                if (ei === toks.length) break;
                const ann = diff.annotations[ei];
                const t = toks[ei];
                const cls = ['lf-gk-tok'];
                if (state.highlightDivergence && ann) {
                    if (ann.isWordDiff) cls.push('lf-gk-diff-word');
                    if (ann.isMorphDiff) cls.push('lf-gk-diff-morph');
                    if (ann.isOrderDiff) cls.push('lf-gk-diff-order');
                    if (ann.isMovableNuDiff) cls.push('lf-gk-diff-nu');
                }
                const hk = regHover(ann || { token: t }, ed.short, baseEd.short, t.strongs || t.lemma || t.surface);
                outParts.push(`<span class="${cls.join(' ')}" data-gk-pop="${hk}">${escapeHtml(t.surface)}</span>`);
            }

            return `
                <div class="p-3.5 rounded-xl bg-white/95 dark:bg-zinc-800/90 border border-gray-200 dark:border-zinc-700 shadow-xs space-y-1.5">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300">${escapeHtml(ed.short)}</span>
                            <span class="text-[10.5px] text-gray-500 dark:text-gray-400">${escapeHtml(ed.tradition)} (${escapeHtml(ed.year)})</span>
                            ${renderSourceBadge(ed.id)}
                        </div>
                        ${statBadgeHtml}
                    </div>
                    <div class="leading-relaxed text-gray-900 dark:text-gray-100">${outParts.join(' ')}</div>
                </div>
            `;
        }).filter(Boolean).join('');

        const creditsHtml = `
            <div class="pt-2 text-[10.5px] text-gray-500 dark:text-gray-400 border-t border-gray-200/70 dark:border-zinc-800 leading-relaxed">
                <strong>Open Licenses:</strong> SBLGNT (CC BY 4.0 / MorphGNT CC BY-SA 3.0) &bull; SRGNT (CC BY 4.0) &bull; Nestle 1904 (PD / CC0) &bull; Tischendorf 8th (PD) &bull; Westcott–Hort 1881 (PD) &bull; Byzantine Majority / RP (PD).
            </div>
        `;

        content.innerHTML = `${baseCardHtml}<div class="space-y-2.5">${legendHtml}${otherCardsHtml}</div>${creditsHtml}`;

        const pinBtn = content.querySelector('[data-gk-pin-base]');
        if (pinBtn) {
            pinBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const nextPin = !(state.pinGreekBase !== false);
                state.pinGreekBase = nextPin;
                try { localStorage.setItem('lexflow_dock_greek_pin_base_v1', nextPin ? 'true' : 'false'); } catch (err) {}
                content.classList.toggle('lf-gk-sticky-mode', nextPin);
                const wrap = content.querySelector('.lf-gk-sticky-base-wrap');
                if (wrap) wrap.classList.toggle('lf-gk-unpinned', !nextPin);
                pinBtn.title = nextPin ? 'Unpin base edition' : 'Keep base edition floating at top';
                pinBtn.classList.toggle('bg-violet-600', nextPin);
                pinBtn.classList.toggle('text-white', nextPin);
                pinBtn.classList.toggle('bg-white', !nextPin);
                pinBtn.classList.toggle('dark:bg-zinc-800', !nextPin);
                pinBtn.classList.toggle('text-violet-700', !nextPin);
                pinBtn.classList.toggle('dark:text-violet-300', !nextPin);
                pinBtn.innerHTML = `<i class="fa-solid fa-thumbtack mr-0.5"></i>${nextPin ? 'Pinned' : 'Pin'}`;
            });
        }

        // Bind hover + tap popover and click-to-Thayer's on every Greek token & [–] omission badge
        content.querySelectorAll('[data-gk-pop]').forEach((el) => {
            const entry = hoverPayloadStore.get(el.dataset.gkPop);
            if (!entry) return;
            const openPop = () => {
                const html = buildGreekDiffPopoverHtml(entry.payload, entry.edShort, entry.baseShort);
                showGreekDiffPopover(el, html, entry.lookupQuery);
            };
            el.addEventListener('mouseenter', openPop);
            el.addEventListener('mouseleave', () => scheduleHideGreekDiffPopover(240));
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                if (window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches) {
                    openPop();
                } else if (entry.lookupQuery && typeof window.openThayersModal === 'function') {
                    hideGreekDiffPopover();
                    window.openThayersModal(entry.lookupQuery);
                }
            });
        });
    }

    let compareRenderToken = 0;

    async function renderCompareTab() {
        const content = document.getElementById('lfCompareContent');
        const refLabel = document.getElementById('lfCompareRefLabel');
        if (!content || !refLabel) return;

        const { bookNum, bookName, chapter, verse } = state.compareRef;
        refLabel.textContent = `${bookName} ${chapter}:${verse}`;
        const baseRow = document.getElementById('lfCompareGreekBaseRow');
        if (baseRow) {
            baseRow.classList.toggle('hidden', state.compareMode !== 'greek');
            baseRow.classList.toggle('flex', state.compareMode === 'greek');
        }
        document.querySelectorAll('#lfStudyDock [data-cmp-kind]').forEach((b) => {
            b.classList.toggle('active', b.dataset.cmpKind === state.compareMode);
        });

        const myToken = ++compareRenderToken;
        if (state.compareMode === 'greek') {
            await renderGreekCompareTab(myToken);
            return;
        }
        content.classList.remove('lf-gk-sticky-mode');

        renderCompareTranslationPills();
        content.innerHTML = `<div class="p-6 text-center text-xs text-gray-500 dark:text-gray-400"><i class="fa-solid fa-spinner fa-spin mr-1.5 text-sky-500"></i>Loading translations for <strong>${escapeHtml(bookName)} ${chapter}:${verse}</strong>…</div>`;

        const isOt = bookNum <= 39;
        const orderedForTestament = getOrderedDockTranslations(isOt);
        const modeNow = localStorage.getItem('lexflow_dock_compare_mode_v3') || 'top5';
        if (modeNow === 'top5') {
            state.enabledTranslations = new Set(orderedForTestament.slice(0, 5).map((t) => t.slug));
        }
        const activeMeta = orderedForTestament.filter((t) => state.enabledTranslations.has(t.slug));

        const [origData, ...chapMaps] = await Promise.all([
            getOriginalTokensForCompare(bookNum, chapter, verse),
            ...activeMeta.map((t) => fetchTranslationChapter(t.slug, bookNum, chapter))
        ]);

        if (myToken !== compareRenderToken) return;

        const loadedItems = [];
        activeMeta.forEach((meta, idx) => {
            const txt = chapMaps[idx]?.get(verse);
            if (txt) loadedItems.push({ ...meta, text: txt });
        });

        const formatted = highlightDivergentWords(loadedItems);

        let origHtml = '';
        if (origData.tokens && origData.tokens.length) {
            const isHeb = origData.lang === 'hebrew';
            const chips = origData.tokens.filter((t) => t && t.surface).map((t, idx) => `
                <button type="button" class="lf-cmp-orig-chip px-2 py-0.5 rounded-md bg-white dark:bg-zinc-800 hover:bg-indigo-600 hover:text-white text-gray-900 dark:text-gray-100 border border-indigo-200 dark:border-zinc-700 font-serif text-base font-medium transition cursor-pointer" data-orig-idx="${idx}" title="Click to look up in ${isHeb ? 'BDB / Gesenius' : 'Thayer / Abbott-Smith'}">
                    ${escapeHtml(t.surface)}
                </button>
            `).join('');

            origHtml = `
                <div class="p-3 rounded-xl bg-indigo-50/75 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/70 space-y-1.5">
                    <div class="flex items-center justify-between text-[11px] font-bold text-indigo-800 dark:text-indigo-300">
                        <span><i class="fa-solid fa-language mr-1"></i>${isHeb ? 'WLC Hebrew (OT)' : 'SRGNT Greek (NT)'}</span>
                        <span class="font-normal opacity-80">Click any word for Lexicon</span>
                    </div>
                    <div class="flex flex-wrap gap-1.5 leading-loose" dir="${isHeb ? 'rtl' : 'ltr'}">${chips}</div>
                </div>
            `;
        }

        const transCardsHtml = formatted.length
            ? formatted.map((it) => `
                <div class="p-3.5 rounded-xl bg-white/95 dark:bg-zinc-800/90 border border-gray-200 dark:border-zinc-700 shadow-xs space-y-1">
                    <div class="flex items-center justify-between">
                        <span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300">${it.name}</span>
                        <span class="text-[10.5px] text-gray-400">${escapeHtml(it.full)}</span>
                    </div>
                    <div class="text-sm font-serif leading-relaxed text-gray-800 dark:text-gray-100">${it.html}</div>
                </div>
            `).join('')
            : `<div class="p-5 rounded-xl bg-amber-50 dark:bg-zinc-800 border border-amber-200 dark:border-zinc-700 text-xs text-amber-900 dark:text-amber-200">Could not load translations for ${escapeHtml(bookName)} ${chapter}:${verse}. Check your internet connection or try another verse.</div>`;

        const legendHtml = (state.highlightDivergence && formatted.length >= 3)
            ? `<div class="text-[11px] text-gray-500 dark:text-gray-400 px-1 flex items-center gap-1.5">
                   <span class="lf-div-word font-semibold">Highlighted words</span>
                   <span>= unique wording in that translation (great for spotting interpretive differences).</span>
               </div>`
            : '';

        const hasNet = formatted.some((it) => it.slug === 'NET');
        const hasLeb = formatted.some((it) => it.slug === 'LEB');
        const attrParts = [];
        if (hasNet) attrParts.push('(<a href="https://netbible.org" target="_blank" rel="noopener noreferrer" class="underline">NET</a>) &copy;1996, 2019 Biblical Studies Press (Non-Commercial)');
        if (hasLeb) attrParts.push('(<a href="https://www.lexhamenglishbible.com" target="_blank" rel="noopener noreferrer" class="underline">LEB</a>) &copy;2012 <a href="https://www.logos.com" target="_blank" rel="noopener noreferrer" class="underline">Logos Bible Software</a> (Non-Commercial)');
        const attrHtml = attrParts.length
            ? `<div class="pt-2 text-[10.5px] text-gray-500 dark:text-gray-400 border-t border-gray-200/70 dark:border-zinc-800">${attrParts.join(' &bull; ')}</div>`
            : '';

        content.innerHTML = `${origHtml}${legendHtml}<div class="space-y-2.5">${transCardsHtml}</div>${attrHtml}`;

        content.querySelectorAll('.lf-cmp-orig-chip').forEach((btn) => {
            btn.addEventListener('click', () => {
                const tok = origData.tokens[parseInt(btn.dataset.origIdx, 10)];
                if (!tok) return;
                const q = tok.strongs || tok.lemma || tok.surface;
                if (origData.lang === 'hebrew') {
                    if (typeof window.openBdbModal === 'function') window.openBdbModal(q);
                } else {
                    if (typeof window.openThayersModal === 'function') window.openThayersModal(q);
                }
            });
        });
    }

    async function stepCompareVerse(delta) {
        const nextV = Math.max(1, state.compareRef.verse + delta);
        const bsbMap = await fetchTranslationChapter('BSB', state.compareRef.bookNum, state.compareRef.chapter);
        if (delta > 0 && bsbMap.size > 0 && !bsbMap.has(nextV)) {
            showDockToast(`End of ${state.compareRef.bookName} ${state.compareRef.chapter}`);
            return;
        }
        state.compareRef.verse = nextV;
        renderCompareTab();
    }

    function wireEditorClickToCompareSync() {
        const ed = document.getElementById('flowEditor');
        if (!ed) return;
        ed.addEventListener('click', (e) => {
            if (!state.isOpen || state.activeTab !== 'compare') return;
            const blk = e.target && e.target.closest('div[data-book-num][data-chapter-num][data-verse-num]');
            if (!blk) return;
            const bookNum = parseInt(blk.dataset.bookNum, 10);
            const chapter = parseInt(blk.dataset.chapterNum, 10);
            const verse = parseInt(blk.dataset.verseNum, 10);
            if (bookNum && chapter && verse) {
                if (state.compareRef.bookNum !== bookNum || state.compareRef.chapter !== chapter || state.compareRef.verse !== verse) {
                    const bookName = blk.dataset.bookName || (typeof bibleBooksList !== 'undefined' && bibleBooksList[bookNum - 1] ? bibleBooksList[bookNum - 1].name : 'Scripture');
                    state.compareRef = { bookNum, bookName, chapter, verse };
                    renderCompareTab();
                }
            }
        });
    }

    // -------------------------------------------------------------------------
    // 6. TOP BAR BUTTON, RESEARCH BAR INTEGRATION & SHORTCUTS
    // -------------------------------------------------------------------------
    function updateTopDockButtonUI() {
        const btn = document.getElementById('lfToggleStudyDockBtn');
        if (!btn) return;
        if (state.isOpen) {
            btn.classList.add('!bg-indigo-600', '!text-white');
        } else {
            btn.classList.remove('!bg-indigo-600', '!text-white');
        }
    }

    function injectStudyDockTriggers() {
        const header = document.querySelector('header');
        const leftGroup = header && header.firstElementChild;
        if (leftGroup && !document.getElementById('lfToggleStudyDockBtn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'lfToggleStudyDockBtn';
            btn.className = 'glass-control px-2.5 py-1.5 text-xs font-bold text-teal-700 dark:text-teal-300 flex items-center gap-1.5 cursor-pointer';
            btn.title = `Open / Close Right-Hand Study Dock (${MOD}⇧D) — Lexicon, Compare & Notes side-by-side with your Bible`;
            btn.innerHTML = `
                <i class="fa-solid fa-table-columns text-[11px]"></i>
                <span class="hidden sm:inline">Study Dock</span>
            `;
            btn.addEventListener('click', () => {
                if (state.isOpen) closeStudyDock();
                else openStudyDock();
            });
            leftGroup.appendChild(btn);
        }

        const rqBar = document.getElementById('lfResearchQuickBar');
        if (rqBar && !rqBar.querySelector('[data-rq="compare"]')) {
            const firstWrap = rqBar.firstElementChild;
            if (firstWrap) {
                const cmpBtn = document.createElement('button');
                cmpBtn.type = 'button';
                cmpBtn.className = 'lf-rq-btn';
                cmpBtn.dataset.rq = 'compare';
                cmpBtn.innerHTML = `<i class="fa-solid fa-code-compare text-sky-500"></i><span>Compare Translations</span>`;
                cmpBtn.addEventListener('click', () => openStudyDock('compare'));
                firstWrap.appendChild(cmpBtn);
            }
        }
    }

    // Escape key closes topmost supporting tool FIRST (Mosaic, Occurrences, Grammar Guide, Analytics, OT-in-NT)
    // so the Lexicon stays open behind it for continued exploration; next Escape closes the Lexicon.
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;

        const frontPlayers = [
            ['origWordParseMenu', 'hideOriginalWordParsePopover'],
            ['grammarResultsPopupModal', 'closeGrammarResultsPopupModal'],
            ['otInNtComparisonModal', 'closeOtInNtComparisonModal'],
            ['visualAnalyticsModal', 'closeVisualAnalyticsModal'],
            ['grammarCompanionModal', 'closeGrammarCompanionModal'],
            ['wordOccurrencesModal', 'closeWordOccurrencesModal'],
            ['translationMosaicModal', 'closeTranslationMosaicModal']
        ];
        for (let i = 0; i < frontPlayers.length; i++) {
            const [id, fnName] = frontPlayers[i];
            const el = document.getElementById(id);
            if (el && !el.classList.contains('hidden')) {
                e.preventDefault();
                e.stopImmediatePropagation();
                if (typeof window[fnName] === 'function') window[fnName]();
                else el.classList.add('hidden');
                return;
            }
        }

        const lm = document.getElementById('lfLsjModalOverlay');
        if (isLsjOverlayVisible(lm)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            closeFloatingLsjModal();
            return;
        }

        const tm = document.getElementById('thayersModal');
        if (tm && !tm.classList.contains('lf-docked-modal-host') && !tm.classList.contains('hidden')) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.closeThayersModal === 'function') window.closeThayersModal();
            else tm.classList.add('hidden');
            return;
        }

        const bm = document.getElementById('bdbModal');
        if (bm && !bm.classList.contains('lf-docked-modal-host') && !bm.classList.contains('hidden')) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.closeBdbModal === 'function') window.closeBdbModal();
            else bm.classList.add('hidden');
        }
    }, true);

    document.addEventListener('keydown', (e) => {
        const modPressed = isMac ? e.metaKey : e.ctrlKey;
        if (!modPressed || !e.shiftKey || e.altKey) return;
        const tag = (e.target && e.target.tagName) || '';
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;

        const key = (e.key || '').toLowerCase();
        if (key === 'd') {
            e.preventDefault();
            if (state.isOpen) closeStudyDock();
            else openStudyDock();
        } else if (key === 'c') {
            e.preventDefault();
            openStudyDock('compare');
        }
    });

    window.lfOpenStudyDock = openStudyDock;
    window.lfCloseStudyDock = closeStudyDock;
    window.lfCloseLsjModal = closeFloatingLsjModal;
    window.lfCompareCurrentVerse = () => openStudyDock('compare');
    window.lfSetDockFontScale = applyDockFontScale;

    function initPhase2Dock() {
        buildStudyDockDOM();
        dockAllSupportedPanels();
        watchNativePanelsForAutoDock();
        injectStudyDockTriggers();
        wireEditorClickToCompareSync();
        window.addEventListener('lexflow:bibleOrderChanged', () => {
            const isOt = state.compareRef.bookNum <= 39;
            const mode = localStorage.getItem('lexflow_dock_compare_mode_v3') || 'top5';
            if (mode === 'top5') {
                state.enabledTranslations = getTopNPreferredDockSet(5, isOt);
            }
            renderCompareTranslationPills();
            if (state.isOpen && state.activeTab === 'compare') {
                renderCompareTab();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(initPhase2Dock, 80));
    } else {
        setTimeout(initPhase2Dock, 80);
    }
})();
