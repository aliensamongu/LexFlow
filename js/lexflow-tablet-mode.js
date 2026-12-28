/* ============================================================================
 * LexFlow Native Tablet Engine (v15 — Self-Contained 44 Syntax Recipes + Full Phone/Tablet Scrollable Search Modal Fix + Pinch-to-Zoom — js/lexflow-tablet-mode.js)
 * Built for Galaxy Tab / Android Tablets & iPadOS to feel like a native app!
 *
 * Fixes & Native Upgrades in v9:
 * 1. REMOVED `contain: layout` from `<main>` and `#wordProcessorPane` (which
 *    trapped `position: fixed` portrait sheets off-screen AND broke `position:
 *    sticky` in landscape!). Side-by-Side Original now appears immediately in
 *    Portrait Research Mode (resizable Bottom Sheet OR 1-tap Right 50/50 Split)
 *    AND Landscape Mode!
 * 2. FIXED Side-by-Side Original scrolling in BOTH Landscape & Portrait:
 *    - Enforces native momentum scroll (`touch-action: pan-y`, `flex: 1 1 0%`,
 *      `min-height: 0`, `-webkit-overflow-scrolling: touch`) on `#parallelOriginalContent`.
 *    - Sets `isUserHoveringParallelPane` + `parallelScrollLockUntil` on touch
 *      inside `#parallelOriginalPane` so `<main>` never snaps the Greek/Hebrew
 *      pane back while you scroll it!
 *    - Wraps `fitParallelPaneToViewport` so inline desktop heights never fight
 *      the Portrait Bottom Sheet.
 * 3. TRUE NATIVE TAP & LONG-PRESS WORD ENGINE (ZERO FLOW INTERFERENCE!):
 *    - Single-Tap any English word (Read/Research): highlights ONLY that exact
 *      word, lights up the matching Greek/Hebrew word in Side-by-Side (if open),
 *      and updates the bottom inspector/bar — NEVER opens Break Line handles and
 *      NEVER turns Flow mode on!
 *    - Single-Tap any Greek/Hebrew word: 1st tap highlights it + its matching
 *      English word + shows parsing & 1-tap `Lexicon →` button; 2nd tap opens
 *      Thayer's / BDB directly.
 *    - Long-Press (400ms hold, subtle haptic pulse) on ANY English, Greek, or
 *      Hebrew word: highlights that exact word, blocks browser callout/whole-verse
 *      selection, and opens a crisp native Word Action Sheet (Testament-smart
 *      Thayer's/Abbott-Smith or BDB/Gesenius, Study Dock, Side-by-Side Match,
 *      Clause Note — plus Break Line ONLY when Flow Mode is explicitly ON).
 * 4. STRICT FLOW-MODE ISOLATION:
 *    - Draggable Teardrop Cursor & Left-Edge Indent handles ONLY activate when
 *      Flow Mode is explicitly ON (`!body.hide-text-flow`) and `Handles: On`.
 * 5. 60FPS TURBO GPU ENGINE:
 *    - Zero `backdrop-filter` overhead on tablets, `content-visibility: auto`
 *      on verse rows only, 0ms tactile tap states, throttled overlay sync.
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfTabletModeV15Loaded) return;
    window.__lfTabletModeV15Loaded = true;
    window.__lfTabletModeV14Loaded = true;
    window.__lfTabletModeV13Loaded = true;
    window.__lfTabletModeV12Loaded = true;
    window.__lfTabletModeV11Loaded = true;
    window.__lfTabletModeV10Loaded = true;
    window.__lfTabletModeV9Loaded = true;
    window.__lfTabletModeLoaded = true;

    // -------------------------------------------------------------------------
    // 1. BULLETPROOF TABLET / TOUCH DETECTION (Works with Desktop Site & S-Pen)
    // -------------------------------------------------------------------------
    const ua = navigator.userAgent || '';
    const isAndroid = /Android|SamsungBrowser|SM-T|SM-X|SM-P/i.test(ua);
    const isIPad = /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isIOS = isIPad || /iPhone|iPod/i.test(ua);
    const anyCoarse = !!(window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches);
    const hasTouchHardware = (navigator.maxTouchPoints || 0) > 0 || ('ontouchstart' in window);
    const isTouchDevice = anyCoarse || isAndroid || isIOS || hasTouchHardware;

    let deferredInstallPrompt = null;
    const isStandaloneApp = () => Boolean(
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true
    );
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        updateInstallButtonsUI();
    });
    window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        updateInstallButtonsUI();
        showToast('LexFlow installed! Open it anytime from your home screen.');
    });

    const savedPerfPref = localStorage.getItem('lexflow_tablet_perf_mode');

    const state = {
        isTouch: isTouchDevice,
        isAndroid,
        isIPad,
        isIOS,
        perfMode: savedPerfPref !== null ? (savedPerfPref === 'true') : isTouchDevice,
        // Handles OFF by default until user explicitly enters Flow Mode!
        handlesEnabled: false,
        readLock: isTouchDevice,
        activeBlock: null,
        selectedWord: '',
        selectedBlock: null,
        sheetHeightPct: parseInt(localStorage.getItem('lexflow_tablet_sheet_h') || '50', 10) || 50,
        sheetExpanded: false,
        portraitSplitMode: localStorage.getItem('lexflow_portrait_split_mode') === 'right' ? 'right' : 'bottom',
        parallelSheetPct: parseInt(localStorage.getItem('lexflow_parallel_sheet_h') || '46', 10) || 46,
        lxxSheetPct: parseInt(localStorage.getItem('lexflow_lxx_sheet_h') || '48', 10) || 48,
        lastTouchTs: 0,
        lastTappedOrigTok: null,
        lastTappedEngKey: '',
        longPressActive: false,
        longPressUntil: 0,
        lastLongPressWord: '',
        lastLongPressBlock: null,
        lastLongPressIsOrig: false,
        lastLongPressOrigTok: null,
        topBarExpanded: false,
        bottomBarCollapsed: localStorage.getItem('lexflow_tablet_bar_collapsed') === 'true',
        cursorBlock: null,
        cursorNode: null,
        cursorOffset: 0,
        cursorRect: null,
        // Native 2-finger text pinch-to-zoom state (per reading pane)
        zoomMain: Math.max(0.75, Math.min(2.0, parseFloat(localStorage.getItem('lexflow_tablet_zoom_main') || '1') || 1)),
        zoomParallel: Math.max(0.75, Math.min(2.0, parseFloat(localStorage.getItem('lexflow_tablet_zoom_parallel') || '1') || 1)),
        zoomLxx: Math.max(0.75, Math.min(2.0, parseFloat(localStorage.getItem('lexflow_tablet_zoom_lxx') || '1') || 1)),
        pinchActive: false,
        pinchUntil: 0,
        lastPinchTarget: 'main'
    };

    if (state.isTouch) document.documentElement.classList.add('lf-touch-device');
    if (state.isAndroid) document.documentElement.classList.add('lf-android-device');
    if (state.isIOS) document.documentElement.classList.add('lf-ios-device');
    if (state.perfMode) document.documentElement.classList.add('lf-tablet-turbo');

    function isPortraitLayout() {
        const w = window.innerWidth || 1024;
        const h = window.innerHeight || 768;
        return w < 1024 || (h > w && w <= 1280);
    }

    function isFlowModeOn() {
        return !document.body.classList.contains('hide-text-flow');
    }

    // -------------------------------------------------------------------------
    // 2. STYLES: 60FPS GPU + ZERO CONTAIN TRAP + SCROLLABLE SPLIT + NATIVE POPOVER
    // -------------------------------------------------------------------------
    const styleEl = document.createElement('style');
    styleEl.id = 'lfTabletEngineStylesV9';
    styleEl.textContent = `
        /* =====================================================================
           A. 60FPS TURBO GPU (Zero Backdrop-Filter Lag, NO contain:layout Trap!)
           ===================================================================== */
        html.lf-tablet-turbo *,
        html.lf-tablet-turbo *::before,
        html.lf-tablet-turbo *::after {
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
        }
        html.lf-tablet-turbo:not(.lf-studio-active) .glass-panel {
            background: rgba(255, 255, 255, 0.98) !important;
            box-shadow: 0 3px 12px rgba(15, 23, 42, 0.08) !important;
            transition: none !important;
        }
        html.dark.lf-tablet-turbo:not(.lf-studio-active) .glass-panel {
            background: rgba(24, 24, 27, 0.98) !important;
            box-shadow: 0 3px 14px rgba(0, 0, 0, 0.45) !important;
        }
        html.lf-tablet-turbo:not(.lf-studio-active) .glass-subpanel,
        html.lf-tablet-turbo:not(.lf-studio-active) .glass-control:not(.lf-turbo-on) {
            background: rgba(248, 250, 252, 0.98) !important;
            transition: none !important;
        }
        html.dark.lf-tablet-turbo:not(.lf-studio-active) .glass-subpanel,
        html.dark.lf-tablet-turbo:not(.lf-studio-active) .glass-control:not(.lf-turbo-on) {
            background: rgba(39, 39, 42, 0.98) !important;
        }
        html.lf-tablet-turbo.lf-studio-active .glass-panel,
        html.lf-tablet-turbo.lf-studio-active .glass-subpanel,
        html.lf-tablet-turbo.lf-studio-active .glass-control {
            transition: none !important;
        }
        #lfTabletTurboBtn.lf-turbo-on {
            background: #059669 !important;
            color: #ffffff !important;
            border-color: #047857 !important;
        }

        /* Fast row virtualization ONLY on verse rows — NEVER contain:layout on main/#wordProcessorPane! */
        html.lf-tablet-turbo #flowEditor > div,
        html.lf-tablet-turbo #parallelOriginalContent > div {
            content-visibility: auto;
            contain-intrinsic-size: auto 38px;
        }
        html.lf-tablet-turbo #thayersResultsContainer > *,
        html.lf-tablet-turbo #bdbResultsContainer > *,
        html.lf-tablet-turbo #lfCompareContent > *,
        html.lf-tablet-turbo #lfBriefContent > * {
            content-visibility: auto;
            contain-intrinsic-size: auto 90px;
        }

        html.lf-touch-device main,
        html.lf-touch-device #lfStudyDock,
        html.lf-touch-device #parallelOriginalContent {
            -webkit-overflow-scrolling: touch !important;
            overscroll-behavior-y: contain;
        }

        html.lf-touch-device,
        html.lf-touch-device body {
            height: 100dvh !important;
            max-height: 100dvh !important;
            padding-top: env(safe-area-inset-top, 0px);
            padding-bottom: env(safe-area-inset-bottom, 0px);
            -webkit-tap-highlight-color: transparent;
        }

        /* Allow smooth vertical touch-scrolling everywhere in reading panes */
        html.lf-touch-device main,
        html.lf-touch-device #flowEditor,
        html.lf-touch-device #parallelOriginalContent {
            touch-action: pan-y !important;
        }

        /* Prevent accidental whole-verse callouts in Read Lock mode on tablets */
        html.lf-touch-device #flowEditor[contenteditable="false"] {
            -webkit-touch-callout: none !important;
            user-select: none !important;
            -webkit-user-select: none !important;
        }

        html.lf-touch-device button,
        html.lf-touch-device a,
        html.lf-touch-device select,
        html.lf-touch-device input,
        html.lf-touch-device [role="button"],
        html.lf-touch-device .orig-word-token,
        html.lf-touch-device .lf-lxx-word {
            touch-action: manipulation !important;
            user-select: none;
            -webkit-user-select: none;
        }

        /* Pure GPU CSS :active feedback — ZERO DOM class mutations, ZERO MutationObserver lag! */
        html.lf-touch-device button:active,
        html.lf-touch-device [role="button"]:active,
        html.lf-touch-device .orig-word-token:active,
        html.lf-touch-device .lf-lxx-word:active,
        html.lf-touch-device .lf-tab-act-btn:active {
            opacity: 0.76 !important;
            transform: scale(0.96) !important;
            transition: none !important;
        }
        #englishHoverHighlightBox {
            transition: none !important;
        }

        html.lf-touch-device input[type="text"],
        html.lf-touch-device input[type="search"],
        html.lf-touch-device select,
        html.lf-touch-device textarea {
            font-size: 15px !important;
            user-select: text !important;
            -webkit-user-select: text !important;
        }
        html.lf-ios-device input[type="text"],
        html.lf-ios-device input[type="search"],
        html.lf-ios-device select,
        html.lf-ios-device textarea {
            font-size: 16px !important;
        }

        /* Bigger, comfortable touch targets for original-language tokens */
        html.lf-touch-device .orig-word-token,
        html.lf-touch-device .lf-lxx-word {
            padding: 2px 5px !important;
            margin: 1px 2px !important;
            border-radius: 6px !important;
            touch-action: pan-y manipulation !important;
        }

        /* =====================================================================
           B. BULLETPROOF SCROLLABLE SIDE-BY-SIDE ORIGINAL (PORTRAIT & LANDSCAPE)
           ===================================================================== */
        #parallelOriginalPane:not(.hidden) {
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
        }
        #parallelOriginalPane:not(.hidden) #parallelOriginalContent {
            flex: 1 1 0% !important;
            min-height: 0 !important;
            height: 0 !important;
            overflow-y: auto !important;
            overflow-x: hidden !important;
            -webkit-overflow-scrolling: touch !important;
            touch-action: pan-y !important;
            overscroll-behavior-y: contain !important;
            padding-bottom: 24px !important;
        }

        #lfParallelPortraitBar,
        #lfLxxPortraitBar {
            display: none;
        }
        .lf-split-mode-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 4px 10px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 800;
            border: 1px solid rgba(99, 102, 241, 0.45);
            background: rgba(238, 242, 255, 0.96);
            color: #3730a3;
            cursor: pointer;
            white-space: nowrap;
            touch-action: manipulation;
        }
        html.dark .lf-split-mode-pill {
            background: rgba(49, 46, 129, 0.72);
            color: #c7d2fe;
            border-color: rgba(129, 140, 248, 0.55);
        }

        /* Portrait Mode (< 1024px OR portrait orientation up to 1280px) */
        html.lf-is-portrait.lf-portrait-split-bottom #parallelOriginalPane:not(.hidden) {
            position: fixed !important;
            left: 8px !important;
            right: 8px !important;
            bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important;
            top: auto !important;
            width: auto !important;
            max-width: none !important;
            height: var(--lf-parallel-sheet-h, 46dvh) !important;
            max-height: 82dvh !important;
            min-height: 200px !important;
            z-index: 2147483410 !important;
            margin: 0 !important;
            padding: 0 12px 10px 12px !important;
            border-radius: 18px !important;
            border: 1.5px solid rgba(59, 130, 246, 0.55) !important;
            background: rgba(255, 255, 255, 0.99) !important;
            box-shadow: 0 -10px 32px rgba(15, 23, 42, 0.28) !important;
        }
        html.dark.lf-is-portrait.lf-portrait-split-bottom #parallelOriginalPane:not(.hidden) {
            background: rgba(17, 24, 39, 0.99) !important;
            border-color: rgba(96, 165, 250, 0.55) !important;
        }
        html.lf-studio-active.lf-is-portrait.lf-portrait-split-bottom #parallelOriginalPane:not(.hidden) {
            background: var(--lf-studio-page-bg) !important;
            border-color: var(--lf-studio-border) !important;
            color: var(--lf-studio-ink) !important;
        }
        html.lf-is-portrait.lf-portrait-split-bottom body.lf-parallel-open main {
            padding-bottom: calc(var(--lf-parallel-sheet-h, 46dvh) + 32px) !important;
        }
        html.lf-is-portrait.lf-portrait-split-bottom #parallelOriginalPane:not(.hidden) #lfParallelPortraitBar {
            display: flex !important;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 9px 4px 7px;
            margin-bottom: 4px;
            border-bottom: 1px solid rgba(148, 163, 184, 0.25);
            cursor: row-resize;
            touch-action: none;
            flex-shrink: 0;
        }
        html.lf-is-portrait.lf-portrait-split-bottom body.lf-parallel-open #lfTabletActionBar,
        html.lf-is-portrait.lf-portrait-split-bottom body.lf-lxx-split-open #lfTabletActionBar {
            display: none !important;
        }

        /* Portrait RIGHT HALF (50/50 side-by-side when user taps [◧ Right]) */
        html.lf-is-portrait.lf-portrait-split-right body.lf-parallel-open #wordProcessorPane {
            padding: 10px 8px !important;
        }
        html.lf-is-portrait.lf-portrait-split-right body.lf-parallel-open #workspaceDualGrid {
            display: grid !important;
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
            gap: 10px !important;
            align-items: start !important;
        }
        html.lf-is-portrait.lf-portrait-split-right #parallelOriginalPane:not(.hidden) {
            position: sticky !important;
            top: 66px !important;
            height: calc(100dvh - 145px) !important;
            max-height: calc(100dvh - 145px) !important;
            padding: 10px !important;
            font-size: 0.94rem !important;
            min-width: 0 !important;
            border-radius: 14px !important;
        }
        html.lf-is-portrait.lf-portrait-split-right #parallelOriginalPane:not(.hidden) #lfParallelPortraitBar {
            display: flex !important;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 0 0 6px 0;
            margin-bottom: 4px;
            border-bottom: 1px solid rgba(148, 163, 184, 0.25);
            flex-shrink: 0;
        }
        html.lf-is-portrait.lf-portrait-split-right #parallelOriginalPane #lfParallelDragPill {
            display: none !important;
        }

        /* Landscape on Tablet: ensure clean sticky 2-column split with reliable scroll height */
        html.lf-touch-device:not(.lf-is-portrait) body.lf-parallel-open #workspaceDualGrid {
            display: grid !important;
            grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr) !important;
            gap: 16px !important;
            align-items: start !important;
        }
        html.lf-touch-device:not(.lf-is-portrait) #parallelOriginalPane:not(.hidden) {
            position: sticky !important;
            top: 64px !important;
            height: calc(100dvh - 150px) !important;
            max-height: calc(100dvh - 150px) !important;
        }

        /* Portrait LXX Drawer (#lfLxxDrawer) */
        html.lf-is-portrait.lf-portrait-split-bottom #lfLxxDrawer.open {
            position: fixed !important;
            left: 8px !important;
            right: 8px !important;
            bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important;
            top: auto !important;
            width: auto !important;
            max-width: none !important;
            height: var(--lf-lxx-sheet-h, 48dvh) !important;
            max-height: 84dvh !important;
            border-radius: 18px !important;
            z-index: 478 !important;
            box-shadow: 0 -10px 32px rgba(15, 23, 42, 0.30) !important;
        }
        html.lf-is-portrait.lf-portrait-split-bottom #lfLxxDrawer.open .lf-lxx-resize-handle {
            display: none !important;
        }
        html.lf-is-portrait.lf-portrait-split-bottom #lfLxxDrawer.open #lfLxxPortraitBar {
            display: flex !important;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 7px 12px 5px;
            background: #f0fdfa;
            border-bottom: 1px solid #ccfbf1;
            cursor: row-resize;
            touch-action: none;
            flex-shrink: 0;
        }
        html.dark.lf-is-portrait.lf-portrait-split-bottom #lfLxxDrawer.open #lfLxxPortraitBar {
            background: #18181b;
            border-bottom-color: #27272a;
        }
        html.lf-is-portrait.lf-portrait-split-bottom body.lf-lxx-split-open main {
            width: 100% !important;
            max-width: 100% !important;
            padding-bottom: calc(var(--lf-lxx-sheet-h, 48dvh) + 28px) !important;
        }
        html.lf-is-portrait.lf-portrait-split-right #lfLxxDrawer.open {
            position: fixed !important;
            top: 66px !important;
            right: 6px !important;
            bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important;
            left: auto !important;
            width: 48vw !important;
            min-width: 240px !important;
            max-width: 62vw !important;
            height: auto !important;
            border-radius: 16px !important;
            z-index: 478 !important;
        }
        html.lf-is-portrait.lf-portrait-split-right #lfLxxDrawer.open #lfLxxPortraitBar {
            display: flex !important;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 5px 10px;
            background: #f0fdfa;
            border-bottom: 1px solid #ccfbf1;
            flex-shrink: 0;
        }
        html.lf-is-portrait.lf-portrait-split-right #lfLxxDrawer.open #lfLxxDragPill {
            display: none !important;
        }
        html.lf-is-portrait.lf-portrait-split-right body.lf-lxx-split-open main {
            width: calc(52vw - 14px) !important;
            max-width: calc(52vw - 14px) !important;
            box-sizing: border-box !important;
        }

        /* =====================================================================
           C. CLEAN WRAPPING HEADER, SIDEBAR OVERLAY & STUDY DOCK SHEET
           ===================================================================== */
        @media (max-width: 1220px) {
            html:not(.lf-studio-active) header {
                margin-left: 8px !important;
                margin-right: 8px !important;
                margin-top: 8px !important;
                padding: 8px 10px !important;
                gap: 8px !important;
                flex-wrap: wrap !important;
            }
            header > div {
                display: flex !important;
                flex-wrap: wrap !important;
                align-items: center !important;
                gap: 6px !important;
                width: 100% !important;
                max-width: 100% !important;
                margin: 0 !important;
            }
            header > div > * { margin-left: 0 !important; flex-shrink: 0 !important; }
            header button, header .lf-mode-pill, header select {
                white-space: nowrap !important;
                line-height: 1.2 !important;
                min-height: 34px;
            }
            header > div:not(:first-child) > div.glass-control {
                display: flex !important;
                flex-wrap: wrap !important;
                align-items: center !important;
                gap: 6px !important;
                width: 100% !important;
                max-width: 100% !important;
                padding: 6px 10px !important;
            }
            header > div:first-child > button.glass-control {
                width: auto !important;
                display: inline-flex !important;
                flex: 0 0 auto !important;
            }
            header > div:not(:first-child) > div.glass-control > * { margin-left: 0 !important; flex-shrink: 0 !important; }
            header #passageRefInput { flex: 1 1 150px !important; min-width: 130px !important; width: auto !important; }
            header #otVersionSelect { flex: 1 1 180px !important; max-width: 100% !important; min-width: 155px !important; }
            header > div:not(:first-child) > div.glass-control > div.w-px, header .lf-kbd { display: none !important; }
        }

        html.lf-touch-device:not(.lf-studio-active) header { padding: 8px 10px !important; gap: 8px !important; }
        html.lf-touch-device:not(.lf-studio-active) header button,
        html.lf-touch-device:not(.lf-studio-active) header .lf-mode-pill,
        html.lf-touch-device:not(.lf-studio-active) header select { white-space: nowrap !important; min-height: 36px; }
        html.lf-touch-device .lf-kbd { display: none !important; }

        @media (max-width: 1180px) {
            html.lf-touch-device #wordProcessorPane { padding-left: 1.1rem !important; padding-right: 1rem !important; }
            #wordProcessorPane .sticky {
                flex-wrap: wrap !important;
                height: auto !important;
                row-gap: 6px !important;
                column-gap: 8px !important;
                padding: 8px 12px !important;
            }
            #wordProcessorPane .sticky > * { flex-wrap: wrap !important; gap: 6px !important; max-width: 100% !important; }
            #wordProcessorPane .sticky button,
            #wordProcessorPane .sticky select,
            #wordProcessorPane .sticky span { white-space: nowrap !important; max-width: 100% !important; }
        }

        html.lf-touch-device #flowEditor { padding-bottom: 140px !important; }

        html.lf-touch-device aside:not(#lfStudyDock) {
            position: fixed !important;
            top: 8px !important;
            left: 8px !important;
            bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important;
            z-index: 490 !important;
            max-width: 86vw !important;
            border-radius: 16px !important;
            box-shadow: 10px 0 32px rgba(15, 23, 42, 0.3) !important;
        }

        #lfSheetDragBar { display: none; }

        @media (min-width: 900px) {
            html.lf-touch-device #lfStudyDock.open {
                position: fixed !important;
                top: 10px !important;
                right: 10px !important;
                bottom: calc(10px + env(safe-area-inset-bottom, 0px)) !important;
                left: auto !important;
                width: min(46vw, 520px) !important;
                min-width: 340px !important;
                max-width: 68vw !important;
                height: auto !important;
                z-index: 480 !important;
                border-radius: 18px !important;
                box-shadow: -8px 0 32px rgba(15, 23, 42, 0.25) !important;
                border: 1.5px solid rgba(99, 102, 241, 0.35) !important;
            }
            html.lf-touch-device #lfDockResizeHandle {
                display: block !important;
                width: 20px !important;
                left: -6px !important;
                touch-action: none !important;
            }
            html.lf-touch-device #lfDockResizeHandle::after {
                content: '';
                position: absolute;
                left: 8px;
                top: 50%;
                transform: translateY(-50%);
                width: 4px;
                height: 46px;
                border-radius: 999px;
                background: rgba(148, 163, 184, 0.65);
            }
        }

        @media (max-width: 899px) {
            #lfStudyDock.open {
                position: fixed !important;
                left: 8px !important;
                right: 8px !important;
                bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important;
                top: auto !important;
                width: auto !important;
                max-width: none !important;
                min-width: 0 !important;
                height: var(--lf-sheet-h, 50dvh) !important;
                border-radius: 18px !important;
                z-index: 480 !important;
                box-shadow: 0 -10px 35px rgba(15, 23, 42, 0.3) !important;
                border: 1.5px solid rgba(99, 102, 241, 0.4) !important;
            }
            #lfDockResizeHandle { display: none !important; }
            #lfSheetDragBar {
                display: flex !important;
                align-items: center;
                justify-content: center;
                gap: 10px;
                padding: 8px 12px 4px;
                cursor: row-resize;
                touch-action: none;
                background: rgba(248, 250, 252, 0.96);
                flex-shrink: 0;
            }
            html.dark #lfSheetDragBar { background: rgba(24, 24, 27, 0.96); }
            #lfSheetDragPill {
                width: 48px;
                height: 5px;
                border-radius: 999px;
                background: rgba(148, 163, 184, 0.78);
            }
        }

        html.lf-is-portrait.lf-portrait-split-right #lfStudyDock.open {
            position: fixed !important;
            top: 66px !important;
            right: 6px !important;
            bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important;
            left: auto !important;
            width: 48vw !important;
            min-width: 260px !important;
            max-width: 66vw !important;
            height: auto !important;
            border-radius: 16px !important;
            z-index: 480 !important;
        }
        html.lf-is-portrait.lf-portrait-split-right body.lf-dock-open main {
            width: calc(52vw - 14px) !important;
            max-width: calc(52vw - 14px) !important;
            box-sizing: border-box !important;
        }

        /* =====================================================================
           D. DRAGGABLE FLOW HANDLES (ONLY VISIBLE IN FLOW MODE!)
           ===================================================================== */
        body.hide-text-flow #lfCursorOverlay,
        body.hide-text-flow #lfCursorMiniPill,
        body.hide-text-flow #lfIndentHandle,
        body.hide-text-flow #lfIndentBadge {
            display: none !important;
        }

        #lfCursorOverlay {
            position: fixed;
            left: 0;
            top: 0;
            z-index: 455;
            display: none;
            pointer-events: none;
            will-change: transform;
        }
        #lfCursorOverlay.visible { display: block; }
        #lfCursorBar {
            position: absolute;
            left: -1.5px;
            top: 0;
            width: 3px;
            height: 24px;
            border-radius: 2px;
            background: #4f46e5;
            box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.85);
        }
        html.dark #lfCursorBar {
            background: #818cf8;
            box-shadow: 0 0 0 1.5px rgba(15, 23, 42, 0.85);
        }
        #lfCursorKnob {
            position: absolute;
            left: -19px;
            top: 24px;
            width: 38px;
            height: 38px;
            pointer-events: auto;
            touch-action: none;
            cursor: grab;
            display: flex;
            align-items: flex-start;
            justify-content: center;
            padding-top: 2px;
        }
        #lfCursorDrop {
            width: 22px;
            height: 22px;
            background: linear-gradient(135deg, #4f46e5, #0284c7);
            border: 2.5px solid #ffffff;
            border-radius: 0 50% 50% 50%;
            transform: rotate(45deg);
            box-shadow: 0 4px 12px rgba(79, 70, 229, 0.45);
        }
        #lfCursorKnob.dragging #lfCursorDrop { transform: rotate(45deg) scale(1.18); }

        #lfCursorMiniPill {
            position: fixed;
            z-index: 458;
            display: none;
            align-items: center;
            gap: 4px;
            padding: 4px 6px;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.94);
            border: 1.5px solid rgba(129, 140, 248, 0.55);
            box-shadow: 0 8px 22px rgba(15, 23, 42, 0.32);
            pointer-events: auto;
            white-space: nowrap;
        }
        #lfCursorMiniPill.visible { display: flex; }
        .lf-mini-pill-btn {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 5px 10px;
            border-radius: 999px;
            font-size: 11.5px;
            font-weight: 800;
            border: none;
            cursor: pointer;
            touch-action: manipulation;
            color: #ffffff;
            background: #4f46e5;
        }
        .lf-mini-pill-btn.lf-btn-join { background: #0d9488; }
        .lf-mini-pill-btn.lf-btn-dismiss { padding: 5px 8px; background: rgba(255, 255, 255, 0.14); color: #cbd5e1; }

        #lfIndentHandle {
            position: fixed;
            z-index: 456;
            display: none;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 32px;
            border-radius: 10px;
            background: linear-gradient(180deg, #4f46e5, #0284c7);
            border: 2px solid #ffffff;
            color: #ffffff;
            box-shadow: 0 4px 12px rgba(79, 70, 229, 0.42);
            cursor: ew-resize;
            touch-action: none;
            user-select: none;
            font-size: 11px;
        }
        #lfIndentHandle.visible { display: flex; }
        #lfIndentHandle.dragging { transform: scale(1.14); background: linear-gradient(180deg, #059669, #0d9488); }

        #lfIndentBadge {
            position: fixed;
            z-index: 462;
            display: none;
            padding: 4px 10px;
            border-radius: 999px;
            background: #059669;
            color: #ffffff;
            font-size: 11px;
            font-weight: 800;
            box-shadow: 0 6px 16px rgba(5, 150, 105, 0.35);
            pointer-events: none;
        }
        #lfIndentBadge.visible { display: block; }

        /* =====================================================================
           E. NATIVE SWIPE-DOWN / SWIPE-UP TOP DRAWER (ZERO REFLOW!) + QUICK BAR
           ===================================================================== */
        #lfTopMoreBtn, #lfTabletAccountBtn, #lfHeaderSwipeGrip, #lfHeaderBackdrop,
        #lfBottomBarCollapseBtn, #lfBottomBarExpandChip { display: none; }

        html.lf-touch-device:not(.lf-studio-active) #lfTopMoreBtn,
        html.lf-touch-device:not(.lf-studio-active) #lfTabletAccountBtn,
        html.lf-touch-device:not(.lf-studio-active) #sidebarToggleBtn {
            display: inline-flex !important;
            align-items: center;
            gap: 5px;
            width: auto !important;
        }
        html.lf-touch-device:not(.lf-studio-active) #lfTabletAccountBtn {
            margin-left: auto !important;
        }
        html.lf-touch-device:not(.lf-studio-active) #topAccountStatusLabel {
            display: inline !important;
        }

        /* Compact single-row header by default with bottom pull-down grab pill (legacy non-Studio mode only) */
        html.lf-touch-device:not(.lf-studio-active) header {
            position: relative !important;
            padding: 6px 10px 14px 10px !important;
            gap: 6px !important;
            touch-action: pan-x !important;
        }
        html.lf-touch-device:not(.lf-studio-active):not(.lf-top-expanded) header > div:not(:first-child) > div.glass-control { display: none !important; }
        html.lf-touch-device:not(.lf-studio-active):not(.lf-top-expanded) header > div:first-child > button:not(#sidebarToggleBtn):not(#lfTopMoreBtn):not(#lfTabletAccountBtn) { display: none !important; }
        html.lf-touch-device:not(.lf-studio-active):not(.lf-top-expanded) header > div:first-child {
            width: 100% !important;
            flex: 1 1 100% !important;
            justify-content: flex-start !important;
        }

        /* Pull-down / Swipe-up native grab pill along the bottom edge of <header> (legacy non-Studio mode only) */
        html.lf-touch-device:not(.lf-studio-active) #lfHeaderSwipeGrip {
            display: flex !important;
            align-items: center;
            justify-content: center;
            position: absolute;
            left: 0;
            right: 0;
            bottom: 0;
            height: 16px;
            cursor: ns-resize;
            touch-action: none !important;
            user-select: none;
            -webkit-user-select: none;
        }
        #lfHeaderSwipePill {
            width: 44px;
            height: 4px;
            border-radius: 999px;
            background: rgba(148, 163, 184, 0.72);
            transition: background-color 0.15s ease, width 0.15s ease;
        }
        html.lf-top-expanded #lfHeaderSwipePill {
            width: 56px;
            background: rgba(79, 70, 229, 0.72);
        }

        /* Expanded Top Drawer floats OVER the page (legacy non-Studio mode only) */
        html.lf-touch-device:not(.lf-studio-active).lf-top-expanded #lfHeaderBackdrop {
            display: block !important;
            position: fixed;
            inset: 0;
            z-index: 492;
            background: rgba(15, 23, 42, 0.36);
            touch-action: none;
        }
        html.lf-touch-device:not(.lf-studio-active).lf-top-expanded header {
            position: fixed !important;
            top: calc(6px + env(safe-area-inset-top, 0px)) !important;
            left: 8px !important;
            right: 8px !important;
            margin: 0 !important;
            z-index: 495 !important;
            padding: 10px 12px 22px 12px !important;
            max-height: 78dvh !important;
            overflow-y: auto !important;
            box-shadow: 0 18px 44px rgba(15, 23, 42, 0.32) !important;
            border-radius: 18px !important;
            transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1) !important;
        }
        html.lf-touch-device.lf-top-expanded header.lf-header-dragging {
            transition: none !important;
        }
        html.lf-touch-device.lf-top-expanded header > div:first-child {
            display: flex !important;
            flex-wrap: wrap !important;
            align-items: center !important;
            gap: 6px !important;
            width: 100% !important;
        }
        /* Hide duplicate top-bar Sign In inside the search box since #lfTabletAccountBtn is already on row 1 */
        html.lf-touch-device.lf-top-expanded #topSettingsBtn {
            display: none !important;
        }
        /* Keep spacer so <main> doesn't jump up when <header> lifts to position: fixed! */
        #lfHeaderSpacer { display: none; flex-shrink: 0; }
        html.lf-touch-device.lf-top-expanded #lfHeaderSpacer { display: block; }

        /* Prevent "Auto-saved" badge from colliding with "Tagged LXX" on portrait tablet sub-bar */
        @media (max-width: 900px) {
            html.lf-touch-device #saveStatus { display: none !important; }
        }

        #lfTabletActionBar {
            position: fixed;
            left: 50%;
            bottom: calc(14px + env(safe-area-inset-bottom, 0px));
            transform: translateX(-50%);
            z-index: 460;
            display: none;
            align-items: center;
            gap: 5px;
            padding: 6px 8px;
            max-width: calc(100vw - 16px);
            overflow-x: auto;
            scrollbar-width: none;
            border-radius: 16px;
            background: rgba(15, 23, 42, 0.95);
            border: 1.5px solid rgba(129, 140, 248, 0.45);
            box-shadow: 0 10px 28px rgba(15, 23, 42, 0.38);
            color: #ffffff;
        }
        #lfTabletActionBar::-webkit-scrollbar { display: none; }
        html.lf-touch-device #lfTabletActionBar.visible { display: flex; }
        @media (max-width: 899px) {
            body.lf-dock-open #lfTabletActionBar { display: none !important; }
        }
        html.lf-touch-device #lfBottomBarCollapseBtn { display: inline-flex; align-items: center; justify-content: center; }
        html.lf-touch-device.lf-bottom-bar-collapsed #lfTabletActionBar,
        html.lf-touch-device.lf-bottom-bar-collapsed #lfTabletActionBar.visible { display: none !important; }
        html.lf-touch-device.lf-bottom-bar-collapsed #lfBottomBarExpandChip {
            position: fixed;
            right: 12px;
            bottom: calc(12px + env(safe-area-inset-bottom, 0px));
            z-index: 462;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 7px 12px;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.92);
            color: #f8fafc;
            border: 1px solid rgba(129, 140, 248, 0.5);
            font-size: 11.5px;
            font-weight: 800;
            box-shadow: 0 6px 18px rgba(15, 23, 42, 0.3);
            cursor: pointer;
            touch-action: manipulation;
        }

        /* Hide Flow-only buttons in the bottom bar when Flow Mode is OFF */
        body.hide-text-flow .lf-flow-only-act { display: none !important; }

        /* Studio UI Desktop Parity on Tablet & Phone:
           - In Read / Research mode, keep the screen 100% clean like Desktop (no floating bottom bar covering Scripture!)
           - In Flow mode, skin-match the compact touch bar to the active Studio skin (Forest Sanctuary, Parchment, etc.) */
        html.lf-studio-active body.hide-text-flow #lfTabletActionBar,
        html.lf-studio-active body.hide-text-flow #lfTabletActionBar.visible,
        html.lf-studio-active body.hide-text-flow #lfBottomBarExpandChip {
            display: none !important;
        }
        html.lf-studio-active #lfTabletActionBar {
            background: var(--lf-studio-bar-bg) !important;
            border-color: var(--lf-studio-border) !important;
            color: var(--lf-studio-ink) !important;
            box-shadow: 0 10px 28px rgba(2, 6, 23, 0.28) !important;
        }
        html.lf-studio-active #lfTabletActionBar .lf-tab-act-btn {
            color: var(--lf-studio-ink);
            background: rgba(148, 163, 184, 0.14);
            border-color: var(--lf-studio-border);
        }
        html.lf-studio-active #lfTabletActionBar .lf-tab-act-btn.lf-act-primary,
        html.lf-studio-active #lfTabletActionBar .lf-tab-act-btn.lf-act-teal,
        html.lf-studio-active #lfTabletActionBar .lf-tab-act-btn.lf-act-edit-on {
            background: var(--lf-studio-accent);
            border-color: var(--lf-studio-accent);
            color: #ffffff !important;
        }
        html.lf-studio-active #lfBottomBarExpandChip {
            background: var(--lf-studio-bar-bg) !important;
            border-color: var(--lf-studio-border) !important;
            color: var(--lf-studio-ink) !important;
        }
        html.lf-studio-active #lfLongPressLexPopover {
            background: var(--lf-studio-page-bg) !important;
            border-color: var(--lf-studio-border) !important;
            color: var(--lf-studio-ink) !important;
        }
        html.lf-studio-active #lfLongPressLexPopover .lf-lp-word {
            color: var(--lf-studio-heading) !important;
        }
        html.lf-studio-active #lfLongPressLexPopover .lf-lp-btn.lf-lp-primary {
            background: var(--lf-studio-accent) !important;
            border-color: var(--lf-studio-accent) !important;
        }

        .lf-tab-act-btn {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 8px 11px;
            border-radius: 11px;
            font-size: 12px;
            font-weight: 700;
            color: #f8fafc;
            background: rgba(255, 255, 255, 0.12);
            border: 1px solid rgba(255, 255, 255, 0.15);
            white-space: nowrap;
            flex-shrink: 0;
            cursor: pointer;
            touch-action: manipulation;
        }
        .lf-tab-act-btn.lf-act-primary { background: #4f46e5; border-color: #6366f1; }
        .lf-tab-act-btn.lf-act-teal { background: #0d9488; border-color: #14b8a6; }
        .lf-tab-act-btn.lf-act-edit-on { background: #059669; border-color: #10b981; }
        .lf-tab-act-btn.lf-act-amber { background: rgba(245, 158, 11, 0.25); border-color: rgba(251, 191, 36, 0.45); color: #fef3c7; }
        .lf-tab-sep { width: 1px; height: 22px; background: rgba(255, 255, 255, 0.2); flex-shrink: 0; }

        /* Native Long-Press Word Action Sheet */
        #lfLongPressLexPopover {
            position: fixed;
            z-index: 2147483540;
            display: none;
            flex-direction: column;
            gap: 8px;
            min-width: 240px;
            max-width: min(330px, calc(100vw - 24px));
            padding: 13px;
            border-radius: 18px;
            background: #ffffff;
            color: #0f172a;
            border: 1.5px solid rgba(99, 102, 241, 0.45);
            box-shadow: 0 20px 48px rgba(15, 23, 42, 0.34);
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        html.dark #lfLongPressLexPopover {
            background: #18181b;
            color: #f4f4f5;
            border-color: rgba(129, 140, 248, 0.55);
        }
        #lfLongPressLexPopover.open { display: flex; }
        .lf-lp-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-bottom: 6px;
            border-bottom: 1px solid rgba(148, 163, 184, 0.22);
        }
        .lf-lp-word {
            font-size: 14px;
            font-weight: 800;
            color: #4f46e5;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        html.dark .lf-lp-word { color: #a5b4fc; }
        .lf-lp-ref {
            font-size: 11px;
            font-weight: 600;
            color: #64748b;
            white-space: nowrap;
        }
        html.dark .lf-lp-ref { color: #94a3b8; }
        .lf-lp-actions { display: flex; flex-direction: column; gap: 6px; }
        .lf-lp-btn {
            display: flex;
            align-items: center;
            justify-content: space-between;
            width: 100%;
            padding: 10px 12px;
            border-radius: 12px;
            border: 1px solid rgba(148, 163, 184, 0.28);
            background: #f8fafc;
            color: #0f172a;
            font-size: 12.5px;
            font-weight: 700;
            cursor: pointer;
            touch-action: manipulation;
        }
        html.dark .lf-lp-btn { background: #27272a; color: #f4f4f5; border-color: #3f3f46; }
        .lf-lp-btn.lf-lp-primary { background: #4f46e5; border-color: #4f46e5; color: #ffffff; }
        .lf-lp-btn.lf-lp-teal { background: #0d9488; border-color: #0d9488; color: #ffffff; }

        /* Native PWA Install Modal */
        #lfInstallGuideOverlay {
            position: fixed;
            inset: 0;
            z-index: 2147483550;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 16px;
            background: rgba(15, 23, 42, 0.62);
        }
        #lfInstallGuideOverlay.open { display: flex; }
        #lfInstallGuideCard {
            width: 100%;
            max-width: 420px;
            border-radius: 20px;
            background: #ffffff;
            color: #0f172a;
            border: 1.5px solid rgba(99, 102, 241, 0.35);
            box-shadow: 0 24px 60px rgba(15, 23, 42, 0.38);
            overflow: hidden;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        html.dark #lfInstallGuideCard { background: #18181b; color: #f4f4f5; border-color: rgba(129, 140, 248, 0.45); }
        .lf-inst-step {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            padding: 10px 12px;
            border-radius: 12px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            font-size: 13px;
            line-height: 1.45;
        }
        html.dark .lf-inst-step { background: #27272a; border-color: #3f3f46; }
        .lf-inst-num {
            width: 24px;
            height: 24px;
            border-radius: 999px;
            background: #4f46e5;
            color: #ffffff;
            font-size: 12px;
            font-weight: 800;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            margin-top: 1px;
        }

        /* =====================================================================
           F. NATIVE 2-FINGER TEXT PINCH-TO-ZOOM (REFLOWS TEXT LIKE KINDLE/LOGOS)
           ===================================================================== */
        html.lf-touch-device #flowEditor > p,
        html.lf-touch-device #flowEditor > div:not(.lex-chapter-banner):not(.lex-section-heading),
        html.lf-touch-device #flowEditor > blockquote {
            font-size: calc(var(--lf-studio-font-size, 1.15rem) * var(--lf-zoom-main, 1)) !important;
        }
        html.lf-touch-device #flowEditor > .lex-chapter-banner {
            font-size: calc(1.05rem * var(--lf-zoom-main, 1)) !important;
        }
        html.lf-touch-device:not(.lf-layout-paragraph) body.hide-text-flow #flowEditor > div[data-verse-head="true"]::before {
            font-size: calc(0.75rem * var(--lf-zoom-main, 1)) !important;
        }

        html.lf-touch-device #parallelOriginalContent.text-2xl {
            font-size: calc(1.5rem * var(--lf-zoom-parallel, 1)) !important;
        }
        html.lf-touch-device #parallelOriginalContent.text-xl {
            font-size: calc(1.25rem * var(--lf-zoom-parallel, 1)) !important;
        }
        html.lf-touch-device #parallelOriginalContent .parallel-vnum {
            font-size: calc(0.78rem * var(--lf-zoom-parallel, 1)) !important;
        }

        html.lf-touch-device #lfLxxDrawer .lf-lxx-grk {
            font-size: calc(var(--lf-lxx-font-size, 18px) * var(--lf-zoom-lxx, 1)) !important;
        }
        html.lf-touch-device #lfLxxDrawer .lf-lxx-gloss-inline {
            font-size: calc(10.5px * var(--lf-zoom-lxx, 1)) !important;
            max-width: calc(112px * var(--lf-zoom-lxx, 1)) !important;
        }
        html.lf-touch-device #lfLxxDrawer .lf-lxx-morph-inline {
            font-size: calc(9px * var(--lf-zoom-lxx, 1)) !important;
        }
        html.lf-touch-device #lfLxxDrawer .lf-lxx-vnum {
            font-size: calc(10.5px * var(--lf-zoom-lxx, 1)) !important;
        }

        #lfPinchZoomHud {
            position: fixed;
            top: calc(64px + env(safe-area-inset-top, 0px));
            left: 50%;
            transform: translateX(-50%);
            z-index: 2147483545;
            display: none;
            align-items: center;
            gap: 8px;
            padding: 6px 12px;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.94);
            color: #ffffff;
            border: 1.5px solid rgba(129, 140, 248, 0.55);
            box-shadow: 0 10px 26px rgba(15, 23, 42, 0.34);
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            font-size: 12px;
            font-weight: 800;
            white-space: nowrap;
        }
        #lfPinchZoomHud.visible { display: inline-flex; }
        #lfPinchZoomResetBtn {
            padding: 2px 9px;
            border-radius: 999px;
            border: none;
            background: #4f46e5;
            color: #ffffff;
            font-size: 11px;
            font-weight: 800;
            cursor: pointer;
            touch-action: manipulation;
        }

        /* =====================================================================
           G. NATIVE TABLET & PHONE SYNTAX RECIPES SHEET + FULL SCROLLABLE SEARCH MODAL
              (Fixes cut-off bottom on phones & tablets — works on index.html & beta.html!)
           ===================================================================== */
        #lfBetaRecipesModal {
            z-index: 2147483610 !important;
        }
        #lfBetaRecipesModeBarBtn,
        #lfBetaRecipesResultsBtn {
            display: inline-flex !important;
        }
        #lfBetaRecipesSidebarBtn {
            display: flex !important;
        }

        /* Compact, scrollable Search & Results Modals on Phones & Tablets (NEVER cut off at bottom!) */
        @media (max-width: 1024px) {
            #grammarSearchModal {
                padding: 4px !important;
                align-items: center !important;
            }
            #grammarSearchModal > .glass-panel {
                width: 98vw !important;
                max-width: 98vw !important;
                height: 95dvh !important;
                max-height: 95dvh !important;
                overflow-y: auto !important;
                overflow-x: hidden !important;
                -webkit-overflow-scrolling: touch !important;
                touch-action: pan-y !important;
                overscroll-behavior-y: contain !important;
                padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px)) !important;
                border-radius: 18px !important;
            }
            #grammarSearchModal > .glass-panel > div {
                flex-shrink: 0 !important;
            }
            #grammarSearchModal > .glass-panel > div:nth-child(1) {
                position: relative !important;
                flex-direction: column !important;
                align-items: stretch !important;
                gap: 6px !important;
                padding: 10px 12px 8px !important;
            }
            #grammarSearchModal > .glass-panel > div:nth-child(1) > div:first-child {
                padding-right: 40px !important;
                min-width: 0 !important;
            }
            #grammarSearchModal > .glass-panel > div:nth-child(1) h3 {
                font-size: 13px !important;
                line-height: 1.25 !important;
            }
            /* Single-row horizontally scrollable guide strip so it doesn't eat half the phone screen */
            #grammarSearchModal > .glass-panel > div:nth-child(1) > div:nth-child(2) {
                flex-wrap: nowrap !important;
                overflow-x: auto !important;
                scrollbar-width: none !important;
                gap: 6px !important;
                padding-bottom: 2px !important;
                -webkit-overflow-scrolling: touch !important;
            }
            #grammarSearchModal > .glass-panel > div:nth-child(1) > div:nth-child(2)::-webkit-scrollbar {
                display: none;
            }
            #grammarSearchModal > .glass-panel > div:nth-child(1) > div:nth-child(2) > button {
                white-space: nowrap !important;
                flex-shrink: 0 !important;
                min-height: 30px !important;
                padding: 4px 10px !important;
                font-size: 11px !important;
            }
            /* Pin X Close button cleanly in the top-right corner */
            #grammarSearchModal button[onclick*="closeGrammarSearchModal"] {
                position: absolute !important;
                top: 8px !important;
                right: 8px !important;
                width: 34px !important;
                height: 34px !important;
                padding: 0 !important;
                border-radius: 10px !important;
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                background: rgba(148, 163, 184, 0.18) !important;
                z-index: 5 !important;
            }
            /* Compact Mode Tabs Bar (English + Original + Syntax Recipes 44) */
            #grammarSearchModal > .glass-panel > div:nth-child(2) {
                padding: 8px 10px !important;
                gap: 6px !important;
            }
            #grammarSearchModal > .glass-panel > div:nth-child(2) > div:first-child {
                gap: 6px !important;
                width: 100% !important;
            }
            #searchLangModeTab_english,
            #searchLangModeTab_original,
            #lfBetaRecipesModeBarBtn {
                padding: 6px 10px !important;
                font-size: 11.5px !important;
                min-height: 34px !important;
                border-radius: 10px !important;
            }
            /* Compact Search Command Bar */
            #grammarSearchModal > .glass-panel > div:nth-child(3) {
                padding: 8px 10px !important;
            }
            #grammarSearchInput {
                min-height: 38px !important;
                padding-top: 7px !important;
                padding-bottom: 7px !important;
            }
            #grammarUnitSelect,
            #grammarScopeSelect,
            #grammarBookChapFilterInput {
                min-height: 36px !important;
                padding-top: 5px !important;
                padding-bottom: 5px !important;
                font-size: 13px !important;
            }
            #grammarSearchResultsContainer,
            #grammarLastFiveSearchesContainer,
            #grammarSavedTemplatesContainer {
                flex: 1 0 auto !important;
                min-height: 240px !important;
                overflow-y: visible !important;
                padding: 10px !important;
                padding-bottom: 36px !important;
            }
            /* Results Pop-Out Modal: full height, compact header, scrollable list */
            #grammarResultsPopupModal {
                padding: 4px !important;
            }
            #grammarResultsPopupModal > .glass-panel {
                width: 98vw !important;
                max-width: 98vw !important;
                height: 95dvh !important;
                max-height: 95dvh !important;
                border-radius: 18px !important;
                padding-bottom: env(safe-area-inset-bottom, 0px) !important;
            }
            #grammarResultsPopupModal > .glass-panel > div:first-child {
                padding: 10px 12px !important;
                gap: 6px !important;
            }
            #separateGrammarResultsContainer {
                flex: 1 1 0% !important;
                min-height: 0 !important;
                overflow-y: auto !important;
                -webkit-overflow-scrolling: touch !important;
                touch-action: pan-y !important;
                overscroll-behavior-y: contain !important;
                padding: 10px !important;
                padding-bottom: 32px !important;
            }
        }

        /* Extra-compact Phone refinements (<= 640px) */
        @media (max-width: 640px) {
            #searchLangModeSubHint {
                display: none !important;
            }
            #searchLangModeTab_english > span:last-child,
            #searchLangModeTab_original > span:last-child {
                display: none !important;
            }
            #grammarUnitSelect,
            #grammarScopeSelect {
                flex: 1 1 46% !important;
                min-width: 0 !important;
            }
            #grammarBookChapFilterInput {
                flex: 1 1 48% !important;
                width: auto !important;
                min-width: 110px !important;
            }
            #lfBetaRecipesModal {
                padding: 0 !important;
                align-items: flex-end !important;
            }
            #lfBetaRecipesModal > .glass-panel {
                width: 100vw !important;
                max-width: 100vw !important;
                height: 88dvh !important;
                max-height: 90dvh !important;
                border-radius: 22px 22px 0 0 !important;
                border-bottom: none !important;
                padding-bottom: env(safe-area-inset-bottom, 0px) !important;
            }
            #lfBetaResultsQuickSearchBar {
                padding: 8px 10px !important;
                gap: 6px !important;
            }
            #lfBetaResultsQuickSearchBar > .relative:first-child {
                flex: 1 1 100% !important;
                min-width: 100% !important;
            }
        }

        html.lf-touch-device #lfBetaRecipesList {
            -webkit-overflow-scrolling: touch !important;
            touch-action: pan-y !important;
            overscroll-behavior-y: contain !important;
            padding-bottom: calc(24px + env(safe-area-inset-bottom, 0px)) !important;
        }
        html.lf-tablet-turbo #lfBetaRecipesList > * {
            content-visibility: auto;
            contain-intrinsic-size: auto 76px;
        }
        .lf-tab-act-btn.lf-act-recipes {
            background: linear-gradient(135deg, #f59e0b, #d97706);
            border-color: #fbbf24;
            color: #ffffff;
        }
    `;
    document.head.appendChild(styleEl);

    function showToast(msg) {
        let el = document.getElementById('lfQuickToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'lfQuickToast';
            el.style.cssText = 'position:fixed;bottom:78px;left:50%;transform:translateX(-50%);z-index:950;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:700;background:#1e293b;color:#fff;box-shadow:0 8px 20px rgba(0,0,0,0.28);transition:opacity 0.18s;pointer-events:none;';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.style.opacity = '1';
        clearTimeout(el.__t);
        el.__t = setTimeout(() => { el.style.opacity = '0'; }, 2100);
    }

    function syncParallelPanePortal(pane, isOpen, portrait) {
        if (!pane) return;
        const shouldPortalToBody = Boolean(isOpen && portrait && state.portraitSplitMode === 'bottom');
        if (shouldPortalToBody) {
            if (pane.parentElement !== document.body) {
                document.body.appendChild(pane);
            }
            pane.dataset.lfPortaledToBody = '1';
            pane.style.top = '';
            pane.style.height = '';
            pane.style.maxHeight = '';
        } else if (pane.dataset.lfPortaledToBody === '1' || pane.parentElement === document.body) {
            const grid = document.getElementById('workspaceDualGrid');
            if (grid && pane.parentElement !== grid) {
                grid.appendChild(pane);
            }
            delete pane.dataset.lfPortaledToBody;
            if (isOpen && typeof window.fitParallelPaneToViewport === 'function') {
                requestAnimationFrame(() => window.fitParallelPaneToViewport());
            }
        }
    }

    function syncOrientationClass() {
        const portrait = isPortraitLayout();
        document.documentElement.classList.toggle('lf-is-portrait', portrait);
        const pane = document.getElementById('parallelOriginalPane');
        if (pane) {
            const isOpen = !pane.classList.contains('hidden');
            document.body.classList.toggle('lf-parallel-open', isOpen);
            syncParallelPanePortal(pane, isOpen, portrait);
        }
    }

    // -------------------------------------------------------------------------
    // 3. WORD EXTRACTION & SINGLE-WORD HIGHLIGHT ENGINE (ZERO FLOW INTERFERENCE)
    // -------------------------------------------------------------------------
    function cleanWord(raw) {
        return String(raw || '').trim().replace(/^[^A-Za-z\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF]+|[^A-Za-z\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF]+$/g, '');
    }

    function getWordHitAtPoint(clientX, clientY, block) {
        if (!block) return null;
        try {
            let node = null;
            let offset = 0;
            if (document.caretRangeFromPoint) {
                const r = document.caretRangeFromPoint(clientX, clientY);
                if (r && r.startContainer) { node = r.startContainer; offset = r.startOffset; }
            } else if (document.caretPositionFromPoint) {
                const p = document.caretPositionFromPoint(clientX, clientY);
                if (p && p.offsetNode) { node = p.offsetNode; offset = p.offset; }
            }
            if (!node || node.nodeType !== Node.TEXT_NODE || !block.contains(node)) return null;
            if (node.parentElement && node.parentElement.closest('.lf-cf-inline-badge, .ot-in-nt-inline-badge, .verse-num, sup, button')) {
                return null;
            }
            const txt = node.nodeValue || '';
            const isSep = (ch) => /[\s,.;:!?“”"'()\[\]—–··]/.test(ch);
            let start = Math.min(offset, txt.length);
            if (start > 0 && (start === txt.length || isSep(txt[start])) && !isSep(txt[start - 1])) {
                start--;
            }
            let end = start;
            while (start > 0 && !isSep(txt[start - 1])) start--;
            while (end < txt.length && !isSep(txt[end])) end++;
            const word = cleanWord(txt.slice(start, end));
            if (!word) return null;

            const wr = document.createRange();
            wr.setStart(node, start);
            wr.setEnd(node, end);
            const rects = wr.getClientRects();
            const rect = rects && rects.length ? rects[0] : wr.getBoundingClientRect();
            return { word, node, start, end, rect, block };
        } catch (e) {
            return null;
        }
    }

    function paintSingleWordHighlightBox(rect) {
        const hoverBox = document.getElementById('englishHoverHighlightBox');
        const wrapperEl = document.getElementById('editorWrapper');
        if (!hoverBox || !wrapperEl || !rect || rect.width <= 0) return;
        const wRect = wrapperEl.getBoundingClientRect();
        hoverBox.style.display = 'block';
        hoverBox.style.left = `${(rect.left - wRect.left) - 2}px`;
        hoverBox.style.top = `${(rect.top - wRect.top) - 1}px`;
        hoverBox.style.width = `${rect.width + 4}px`;
        hoverBox.style.height = `${rect.height + 2}px`;
    }

    function clearTappedWordHighlight() {
        const hoverBox = document.getElementById('englishHoverHighlightBox');
        if (hoverBox) hoverBox.style.display = 'none';
        state.selectedWord = '';
        state.lastTappedEngKey = '';
        state.lastTappedOrigTok = null;
        try { isWordHoverPinned = false; } catch (e) {}
        if (typeof window.updateFreezeBadgeUI === 'function') {
            try { window.updateFreezeBadgeUI(); } catch (e) {}
        }
        const contentEl = document.getElementById('parallelOriginalContent');
        if (contentEl) {
            contentEl.querySelectorAll('.orig-word-active').forEach((el) => el.classList.remove('orig-word-active'));
        }
        updateTabletBarUI();
    }

    function injectQuickLexButtonIntoParallelBar(tokEl, fallbackWord, fallbackBookNum) {
        const bar = document.getElementById('parallelHoverInfoBar');
        if (!bar) return;
        const old = bar.querySelector('#lfTouchQuickLexBtn');
        if (old) old.remove();

        const qBtn = document.createElement('button');
        qBtn.type = 'button';
        qBtn.id = 'lfTouchQuickLexBtn';
        qBtn.className = 'px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shrink-0 cursor-pointer ml-auto';
        qBtn.textContent = 'Lexicon →';
        qBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (tokEl && typeof window.handleOriginalTokenClick === 'function') {
                window.handleOriginalTokenClick(tokEl);
            } else {
                openLexiconForWord(fallbackWord, fallbackBookNum, state.selectedBlock || state.activeBlock);
            }
        });
        bar.appendChild(qBtn);
    }

    function computeRelativeWordPositionFast(block, hit) {
        try {
            const bNum = block.dataset.bookNum;
            const cNum = block.dataset.chapterNum;
            const vNum = block.dataset.verseNum;
            const blocks = (typeof window.getVerseBlocksFast === 'function')
                ? window.getVerseBlocksFast(bNum, cNum, vNum, block)
                : [block];
            let totalChars = 0;
            let hitChars = 0;
            let found = false;
            for (let i = 0; i < blocks.length; i++) {
                const walker = document.createTreeWalker(blocks[i], NodeFilter.SHOW_TEXT, null, false);
                let tn;
                while ((tn = walker.nextNode())) {
                    if (tn.parentElement && tn.parentElement.closest('.lf-cf-inline-badge, .ot-in-nt-inline-badge')) continue;
                    const len = (tn.nodeValue || '').length;
                    if (!found && tn === hit.node) {
                        hitChars = totalChars + hit.start;
                        found = true;
                    }
                    totalChars += len;
                }
            }
            return totalChars > 1 ? Math.max(0, Math.min(1, hitChars / totalChars)) : 0.5;
        } catch (e) {
            return 0.5;
        }
    }

    function handleSingleTapOnEditorWord(block, clientX, clientY) {
        const hit = getWordHitAtPoint(clientX, clientY, block);
        if (!hit) {
            clearTappedWordHighlight();
            return;
        }

        setActiveBlock(block);
        state.selectedWord = hit.word;
        state.selectedBlock = block;

        const bookNum = parseInt(block.dataset.bookNum || '43', 10);
        const chapNum = parseInt(block.dataset.chapterNum || '1', 10);
        const verseNum = parseInt(block.dataset.verseNum || '1', 10);
        const tapKey = `${bookNum}_${chapNum}_${verseNum}_${hit.start}_${hit.word}`;

        // 1. Paint crisp highlight box IMMEDIATELY in this frame (zero verse-wide layout scan!)
        paintSingleWordHighlightBox(hit.rect);
        updateTabletBarUI();

        // 2. Defer Side-by-Side match to next frame so visual tap response stays at 0ms / 60fps!
        const parallelPane = document.getElementById('parallelOriginalPane');
        const isParallelOpen = parallelPane && !parallelPane.classList.contains('hidden');
        if (isParallelOpen) {
            const relPos = computeRelativeWordPositionFast(block, hit);
            const isOrigScript = /[Ͱ-Ͽἀ-῿֐-׿יִ-ﭏ]/.test(hit.word);
            const isSrgntLeft = (typeof currentCorpusType !== 'undefined' && currentCorpusType === 'srgnt') || isOrigScript;

            requestAnimationFrame(() => {
                if (state.lastTappedEngKey !== tapKey) return;
                try {
                    isWordHoverPinned = false;
                    const onMatched = () => {
                        try { isWordHoverPinned = true; } catch (e) {}
                        if (typeof window.updateFreezeBadgeUI === 'function') window.updateFreezeBadgeUI();
                        const activeOrig = document.querySelector('#parallelOriginalContent .orig-word-active');
                        injectQuickLexButtonIntoParallelBar(activeOrig, hit.word, bookNum);
                    };
                    if (isSrgntLeft && typeof window.highlightMatchingRightPaneEnglishFromLeftOriginal === 'function') {
                        Promise.resolve(window.highlightMatchingRightPaneEnglishFromLeftOriginal(hit.word, bookNum, chapNum, verseNum, relPos)).then(onMatched);
                    } else if (typeof window.highlightMatchingOriginalWords === 'function') {
                        Promise.resolve(window.highlightMatchingOriginalWords(bookNum, chapNum, verseNum, hit.word, relPos)).then(onMatched);
                    } else if (typeof window.handleEditorWordHoverMove === 'function') {
                        window.handleEditorWordHoverMove({ target: block, clientX, clientY });
                        onMatched();
                    }
                } catch (err) {}
            });
        }

        state.lastTappedEngKey = tapKey;
    }

    function openLexiconForWord(word, bookNum, clauseBlock, preferredLex = 'auto') {
        hideLongPressPopover();
        hideAllHandles();
        const clean = cleanWord(word);
        const isHeb = preferredLex === 'bdb' || preferredLex === 'gesenius' ||
            (preferredLex === 'auto' && (/[\u0590-\u05FF]/.test(clean) || (!/[\u0370-\u03FF\u1F00-\u1FFF]/.test(clean) && bookNum <= 39)));

        if (isHeb) {
            if (typeof window.openBdbModal === 'function') window.openBdbModal(clean, clauseBlock);
            else if (typeof window.lfOpenStudyDock === 'function') window.lfOpenStudyDock('lexicon', 'hebrew');
        } else {
            if (typeof window.openThayersModal === 'function') window.openThayersModal(clean, clauseBlock);
            else if (typeof window.lfOpenStudyDock === 'function') window.lfOpenStudyDock('lexicon', 'greek');
        }
    }

    // -------------------------------------------------------------------------
    // 4. DRAGGABLE FLOW HANDLES (STRICTLY FLOW MODE ONLY!)
    // -------------------------------------------------------------------------
    function getRawCaretFromPoint(x, y) {
        if (document.caretRangeFromPoint) {
            const r = document.caretRangeFromPoint(x, y);
            if (r && r.startContainer) return { node: r.startContainer, offset: r.startOffset };
        } else if (document.caretPositionFromPoint) {
            const p = document.caretPositionFromPoint(x, y);
            if (p && p.offsetNode) return { node: p.offsetNode, offset: p.offset };
        }
        return null;
    }

    function getTextNodesInBlock(block) {
        const list = [];
        const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                if (!node.nodeValue || !node.nodeValue.length) return NodeFilter.FILTER_REJECT;
                const p = node.parentElement;
                if (p && p.closest('.verse-num, sup, button, .lf-cf-inline-badge, .ot-in-nt-inline-badge')) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });
        let n;
        while ((n = walker.nextNode())) list.push(n);
        return list;
    }

    function measureCaretRect(textNode, offset) {
        if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return null;
        const len = textNode.nodeValue.length;
        const clamped = Math.max(0, Math.min(len, offset));
        const r = document.createRange();
        r.setStart(textNode, clamped);
        r.setEnd(textNode, clamped);
        let rect = r.getBoundingClientRect();
        if (!rect || (rect.height === 0 && rect.width === 0)) {
            if (clamped < len) {
                r.setStart(textNode, clamped);
                r.setEnd(textNode, clamped + 1);
                const cr = r.getBoundingClientRect();
                if (cr && cr.height > 0) return { left: cr.left, top: cr.top, height: cr.height, bottom: cr.bottom };
            } else if (clamped > 0) {
                r.setStart(textNode, clamped - 1);
                r.setEnd(textNode, clamped);
                const cr = r.getBoundingClientRect();
                if (cr && cr.height > 0) return { left: cr.right, top: cr.top, height: cr.height, bottom: cr.bottom };
            }
            return null;
        }
        return { left: rect.left, top: rect.top, height: rect.height || 22, bottom: rect.bottom };
    }

    function snapOffsetToWordBoundary(textNode, rawOffset, targetX) {
        const txt = textNode.nodeValue || '';
        const len = txt.length;
        if (!len) return 0;
        let idx = Math.max(0, Math.min(len, rawOffset));
        if (idx < len && /\s/.test(txt[idx])) {
            let right = idx;
            while (right < len && /\s/.test(txt[right])) right++;
            return right;
        }
        let wordStart = idx;
        while (wordStart > 0 && !/\s/.test(txt[wordStart - 1])) wordStart--;
        let wordEnd = idx;
        while (wordEnd < len && !/\s/.test(txt[wordEnd])) wordEnd++;
        let nextWordStart = wordEnd;
        while (nextWordStart < len && /\s/.test(txt[nextWordStart])) nextWordStart++;

        const rStart = measureCaretRect(textNode, wordStart);
        const rEnd = measureCaretRect(textNode, nextWordStart);
        if (rStart && rEnd && typeof targetX === 'number') {
            return Math.abs(targetX - rStart.left) <= Math.abs(targetX - rEnd.left) ? wordStart : nextWordStart;
        }
        return (idx - wordStart <= wordEnd - idx) ? wordStart : nextWordStart;
    }

    function resolveWordSnapInBlock(block, clientX, clientY) {
        if (!block) return null;
        const bRect = block.getBoundingClientRect();
        if (bRect.height === 0) return null;
        const clampedX = Math.max(bRect.left + 6, Math.min(bRect.right - 6, clientX));
        const clampedY = Math.max(bRect.top + 6, Math.min(bRect.bottom - 6, clientY));

        let hit = getRawCaretFromPoint(clampedX, clampedY);
        const isInvalid = (h) => !h || h.node.nodeType !== Node.TEXT_NODE || !block.contains(h.node) ||
            (h.node.parentElement && h.node.parentElement.closest('.verse-num, sup, .lf-cf-inline-badge, .ot-in-nt-inline-badge'));

        if (isInvalid(hit)) {
            const probes = [-18, 18, -42, 42];
            for (let i = 0; i < probes.length; i++) {
                const px = Math.max(bRect.left + 6, Math.min(bRect.right - 6, clampedX + probes[i]));
                const testHit = getRawCaretFromPoint(px, clampedY);
                if (!isInvalid(testHit)) { hit = testHit; break; }
            }
        }
        if (isInvalid(hit)) return null;

        const snappedOffset = snapOffsetToWordBoundary(hit.node, hit.offset, clampedX);
        const rect = measureCaretRect(hit.node, snappedOffset);
        if (!rect) return null;
        return { node: hit.node, offset: snappedOffset, rect };
    }

    function canMergeBlockUp(block) {
        if (!block) return false;
        const prev = block.previousElementSibling;
        if (!prev || !prev.dataset || !prev.dataset.verseNum) return false;
        return (
            prev.dataset.bookNum === block.dataset.bookNum &&
            prev.dataset.chapterNum === block.dataset.chapterNum &&
            prev.dataset.verseNum === block.dataset.verseNum
        );
    }

    function canSplitAtCurrentCursor() {
        if (!state.cursorBlock || !state.cursorNode || !state.cursorBlock.contains(state.cursorNode)) return false;
        try {
            const beforeR = document.createRange();
            beforeR.setStart(state.cursorBlock, 0);
            beforeR.setEnd(state.cursorNode, state.cursorOffset);
            const afterR = document.createRange();
            afterR.setStart(state.cursorNode, state.cursorOffset);
            afterR.setEnd(state.cursorBlock, state.cursorBlock.childNodes.length);
            return beforeR.toString().trim().length > 0 && afterR.toString().trim().length > 0;
        } catch (e) { return false; }
    }

    function executeBreakAtHandle() {
        if (!isFlowModeOn()) return;
        const block = state.cursorBlock;
        if (!block || !canSplitAtCurrentCursor()) {
            showToast('Drag the blue handle between two words to break the line.');
            return;
        }
        try {
            const splitRange = document.createRange();
            splitRange.setStart(state.cursorNode, state.cursorOffset);
            splitRange.setEnd(block, block.childNodes.length);
            const tailFrag = splitRange.extractContents();

            const walker = document.createTreeWalker(tailFrag, NodeFilter.SHOW_TEXT);
            let n;
            while ((n = walker.nextNode())) {
                const tr = n.nodeValue.replace(/^\s+/, '');
                n.nodeValue = tr;
                if (tr.length > 0) break;
            }
            const nodes = getTextNodesInBlock(block);
            for (let i = nodes.length - 1; i >= 0; i--) {
                const tr = nodes[i].nodeValue.replace(/\s+$/, '');
                nodes[i].nodeValue = tr;
                if (tr.length > 0) break;
            }

            const newDiv = document.createElement('div');
            newDiv.dataset.bookNum = block.dataset.bookNum || '';
            newDiv.dataset.bookName = block.dataset.bookName || '';
            newDiv.dataset.chapterNum = block.dataset.chapterNum || '';
            newDiv.dataset.verseNum = block.dataset.verseNum || '';
            newDiv.dataset.splitVerse = 'true';
            newDiv.dataset.verseCont = 'true';
            newDiv.dataset.edited = 'true';
            if (block.dataset.splitVerseEnd === 'true') {
                newDiv.dataset.splitVerseEnd = 'true';
                delete block.dataset.splitVerseEnd;
            }
            block.dataset.splitVerse = 'true';
            block.dataset.edited = 'true';

            const curLvl = parseIndentLevel(block);
            if (curLvl > 0) {
                newDiv.style.marginLeft = `${curLvl * 2.25}rem`;
                newDiv.classList.add('has-indent');
            }
            newDiv.appendChild(tailFrag);
            block.parentNode.insertBefore(newDiv, block.nextSibling);

            setActiveBlock(newDiv);
            hideCursorHandleOnly();
            positionIndentHandleForBlock(newDiv);

            if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
            if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
            if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);

            showToast('Line broken! Drag the left grip to indent.');
        } catch (err) {
            showToast('Could not split there — drag the handle slightly.');
        }
    }

    function executeMergeBlockUp(targetBlock) {
        if (!isFlowModeOn()) return;
        const block = targetBlock || state.cursorBlock || state.activeBlock;
        if (!canMergeBlockUp(block)) {
            showToast('Only split clauses of the same verse can be joined upward.');
            return;
        }
        const prev = block.previousElementSibling;
        const prevTxt = prev.textContent || '';
        if (prevTxt.length && !/\s$/.test(prevTxt)) prev.appendChild(document.createTextNode(' '));
        while (block.firstChild) prev.appendChild(block.firstChild);
        if (block.dataset.splitVerseEnd === 'true') prev.dataset.splitVerseEnd = 'true';
        prev.dataset.edited = 'true';
        block.remove();

        setActiveBlock(prev);
        hideCursorHandleOnly();
        positionIndentHandleForBlock(prev);

        if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
        if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
        if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
        showToast('Joined clause with line above.');
    }

    function buildHandlesDOM() {
        if (document.getElementById('lfCursorOverlay')) return;

        const overlay = document.createElement('div');
        overlay.id = 'lfCursorOverlay';
        overlay.innerHTML = `<div id="lfCursorBar"></div><div id="lfCursorKnob" title="Drag across words to move break point"><div id="lfCursorDrop"></div></div>`;
        document.body.appendChild(overlay);

        const pill = document.createElement('div');
        pill.id = 'lfCursorMiniPill';
        pill.innerHTML = `
            <button type="button" id="lfMiniBreakBtn" class="lf-mini-pill-btn"><i class="fa-solid fa-scissors text-[10px]"></i><span>Break Line</span></button>
            <button type="button" id="lfMiniJoinBtn" class="lf-mini-pill-btn lf-btn-join hidden"><i class="fa-solid fa-arrow-turn-up text-[10px]"></i><span>Join Up</span></button>
            <button type="button" id="lfMiniDismissBtn" class="lf-mini-pill-btn lf-btn-dismiss" title="Hide handle"><i class="fa-solid fa-xmark"></i></button>
        `;
        document.body.appendChild(pill);

        const indentHandle = document.createElement('div');
        indentHandle.id = 'lfIndentHandle';
        indentHandle.title = 'Drag left or right to indent or outdent';
        indentHandle.innerHTML = `<i class="fa-solid fa-arrows-left-right"></i>`;
        document.body.appendChild(indentHandle);

        const indentBadge = document.createElement('div');
        indentBadge.id = 'lfIndentBadge';
        document.body.appendChild(indentBadge);

        document.getElementById('lfMiniBreakBtn').addEventListener('click', (e) => { e.stopPropagation(); executeBreakAtHandle(); });
        document.getElementById('lfMiniJoinBtn').addEventListener('click', (e) => { e.stopPropagation(); executeMergeBlockUp(state.cursorBlock || state.activeBlock); });
        document.getElementById('lfMiniDismissBtn').addEventListener('click', (e) => { e.stopPropagation(); hideAllHandles(); });

        const knob = document.getElementById('lfCursorKnob');
        let draggingCursor = false, fingerYOffset = 28, rafPending = false, lastMoveX = 0, lastMoveY = 0;

        knob.addEventListener('pointerdown', (e) => {
            if (!state.cursorBlock || !isFlowModeOn()) return;
            e.preventDefault();
            e.stopPropagation();
            draggingCursor = true;
            knob.classList.add('dragging');
            const caretMidY = state.cursorRect ? (state.cursorRect.top + state.cursorRect.height * 0.5) : (e.clientY - 28);
            fingerYOffset = Math.max(18, Math.min(48, e.clientY - caretMidY));
            try { knob.setPointerCapture(e.pointerId); } catch (err) {}
        });
        knob.addEventListener('pointermove', (e) => {
            if (!draggingCursor || !state.cursorBlock) return;
            e.preventDefault();
            lastMoveX = e.clientX;
            lastMoveY = e.clientY - fingerYOffset;
            if (!rafPending) {
                rafPending = true;
                requestAnimationFrame(() => {
                    rafPending = false;
                    if (!draggingCursor || !state.cursorBlock) return;
                    const snap = resolveWordSnapInBlock(state.cursorBlock, lastMoveX, lastMoveY);
                    if (snap) {
                        state.cursorNode = snap.node;
                        state.cursorOffset = snap.offset;
                        state.cursorRect = snap.rect;
                        renderCursorHandleVisuals();
                    }
                });
            }
        });
        const endCursorDrag = () => { draggingCursor = false; knob.classList.remove('dragging'); };
        knob.addEventListener('pointerup', endCursorDrag);
        knob.addEventListener('pointercancel', endCursorDrag);

        let draggingIndent = false, indentStartX = 0, indentStartLevel = 0, lastAppliedLevel = 0;
        indentHandle.addEventListener('pointerdown', (e) => {
            const blk = state.activeBlock;
            if (!blk || !isFlowModeOn()) return;
            e.preventDefault();
            e.stopPropagation();
            draggingIndent = true;
            indentStartX = e.clientX;
            indentStartLevel = parseIndentLevel(blk);
            lastAppliedLevel = indentStartLevel;
            indentHandle.classList.add('dragging');
            try { indentHandle.setPointerCapture(e.pointerId); } catch (err) {}
            showIndentLevelBadge(blk, indentStartLevel);
        });
        indentHandle.addEventListener('pointermove', (e) => {
            if (!draggingIndent || !state.activeBlock) return;
            e.preventDefault();
            const dx = e.clientX - indentStartX;
            const nextLvl = Math.max(0, Math.min(6, indentStartLevel + Math.round(dx / 30)));
            if (nextLvl !== lastAppliedLevel) {
                lastAppliedLevel = nextLvl;
                applyIndentLevelDirectly(state.activeBlock, nextLvl, false);
                positionIndentHandleForBlock(state.activeBlock);
                if (state.cursorBlock === state.activeBlock && state.cursorNode) {
                    const freshRect = measureCaretRect(state.cursorNode, state.cursorOffset);
                    if (freshRect) { state.cursorRect = freshRect; renderCursorHandleVisuals(); }
                }
                showIndentLevelBadge(state.activeBlock, nextLvl);
            }
        });
        const endIndentDrag = () => {
            if (!draggingIndent) return;
            draggingIndent = false;
            indentHandle.classList.remove('dragging');
            indentBadge.classList.remove('visible');
            if (state.activeBlock) {
                if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
                if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
                if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
            }
        };
        indentHandle.addEventListener('pointerup', endIndentDrag);
        indentHandle.addEventListener('pointercancel', endIndentDrag);

        let scrollRaf = false;
        const onScrollSync = () => {
            if (scrollRaf) return;
            scrollRaf = true;
            requestAnimationFrame(() => {
                scrollRaf = false;
                repositionVisibleHandles();
            });
        };
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.addEventListener('scroll', onScrollSync, { passive: true });
        const onViewportChange = () => {
            syncOrientationClass();
            ensureParallelVisibleAndScrollable();
            onScrollSync();
        };
        window.addEventListener('resize', onViewportChange, { passive: true });
        window.addEventListener('orientationchange', () => {
            onViewportChange();
            setTimeout(onViewportChange, 150);
            setTimeout(onViewportChange, 360);
        }, { passive: true });
    }

    function showIndentLevelBadge(blk, lvl) {
        const badge = document.getElementById('lfIndentBadge');
        if (!badge || !blk) return;
        const r = blk.getBoundingClientRect();
        badge.textContent = lvl === 0 ? 'Main Margin (Level 0)' : `Indent Level ${lvl}`;
        badge.style.left = `${Math.max(12, Math.min(window.innerWidth - 150, r.left))}px`;
        badge.style.top = `${Math.max(58, r.top - 32)}px`;
        badge.classList.add('visible');
    }

    function applyIndentLevelDirectly(blk, level, commitSave) {
        if (!blk) return;
        if (level === 0) {
            blk.style.marginLeft = '';
            blk.classList.remove('has-indent');
        } else {
            blk.style.marginLeft = `${level * 2.25}rem`;
            blk.classList.add('has-indent');
        }
        blk.dataset.edited = 'true';
        if (commitSave) {
            if (typeof window.refreshDocumentBlockAttributes === 'function') window.refreshDocumentBlockAttributes();
            if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
            if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
        }
    }

    function renderCursorHandleVisuals() {
        if (!isFlowModeOn()) { hideAllHandles(); return; }
        const overlay = document.getElementById('lfCursorOverlay');
        const bar = document.getElementById('lfCursorBar');
        const knob = document.getElementById('lfCursorKnob');
        const pill = document.getElementById('lfCursorMiniPill');
        const breakBtn = document.getElementById('lfMiniBreakBtn');
        const joinBtn = document.getElementById('lfMiniJoinBtn');
        if (!overlay || !bar || !knob || !pill || !state.cursorRect) return;

        const r = state.cursorRect;
        const mainEl = document.querySelector('main');
        const mRect = mainEl ? mainEl.getBoundingClientRect() : { top: 50, bottom: window.innerHeight - 60 };
        if (r.bottom < mRect.top + 30 || r.top > mRect.bottom - 10) {
            overlay.classList.remove('visible');
            pill.classList.remove('visible');
            return;
        }
        const h = Math.max(18, Math.min(34, r.height || 24));
        overlay.style.transform = `translate3d(${Math.round(r.left)}px, ${Math.round(r.top)}px, 0)`;
        bar.style.height = `${Math.round(h)}px`;
        knob.style.top = `${Math.round(h)}px`;
        overlay.classList.add('visible');

        if (breakBtn) breakBtn.style.opacity = canSplitAtCurrentCursor() ? '1' : '0.45';
        if (joinBtn) joinBtn.classList.toggle('hidden', !canMergeBlockUp(state.cursorBlock));

        pill.classList.add('visible');
        const pillW = pill.offsetWidth || 135;
        const pillLeft = Math.max(10, Math.min(window.innerWidth - pillW - 10, r.left - pillW / 2));
        const pillTop = (r.top - 44 > mRect.top + 8) ? (r.top - 42) : (r.bottom + 36);
        pill.style.left = `${Math.round(pillLeft)}px`;
        pill.style.top = `${Math.round(pillTop)}px`;
    }

    function positionIndentHandleForBlock(blk) {
        const handle = document.getElementById('lfIndentHandle');
        if (!handle) return;
        if (!blk || !isFlowModeOn() || !state.handlesEnabled || !document.body.contains(blk)) {
            handle.classList.remove('visible');
            return;
        }
        const mainEl = document.querySelector('main');
        const mRect = mainEl ? mainEl.getBoundingClientRect() : { top: 50, bottom: window.innerHeight - 60 };
        const r = blk.getBoundingClientRect();
        if (r.bottom < mRect.top + 30 || r.top > mRect.bottom - 10) {
            handle.classList.remove('visible');
            return;
        }
        handle.style.left = `${Math.round(Math.max(4, r.left - 34))}px`;
        handle.style.top = `${Math.round(r.top + Math.min(4, Math.max(0, (r.height - 32) / 2)))}px`;
        handle.classList.add('visible');
    }

    function repositionVisibleHandles() {
        if (!isFlowModeOn() || !state.handlesEnabled) { hideAllHandles(); return; }
        if (state.activeBlock && document.body.contains(state.activeBlock)) {
            positionIndentHandleForBlock(state.activeBlock);
        }
        if (state.cursorBlock && state.cursorNode && document.body.contains(state.cursorNode)) {
            const fresh = measureCaretRect(state.cursorNode, state.cursorOffset);
            if (fresh) { state.cursorRect = fresh; renderCursorHandleVisuals(); }
            else hideCursorHandleOnly();
        }
    }

    function hideCursorHandleOnly() {
        state.cursorBlock = null;
        state.cursorNode = null;
        state.cursorOffset = 0;
        state.cursorRect = null;
        document.getElementById('lfCursorOverlay')?.classList.remove('visible');
        document.getElementById('lfCursorMiniPill')?.classList.remove('visible');
    }

    function hideAllHandles() {
        hideCursorHandleOnly();
        document.getElementById('lfIndentHandle')?.classList.remove('visible');
        document.getElementById('lfIndentBadge')?.classList.remove('visible');
    }

    function dropCursorHandleAtTap(block, clientX, clientY) {
        if (!isFlowModeOn() || !state.handlesEnabled || !block) return;
        const snap = resolveWordSnapInBlock(block, clientX, clientY);
        if (!snap) return;
        state.cursorBlock = block;
        state.cursorNode = snap.node;
        state.cursorOffset = snap.offset;
        state.cursorRect = snap.rect;
        renderCursorHandleVisuals();
        positionIndentHandleForBlock(block);
    }

    // -------------------------------------------------------------------------
    // 5. ASYNC LEXICON ACCELERATOR & READ LOCK
    // -------------------------------------------------------------------------
    function installAsyncLexiconAccelerator() {
        if (!state.perfMode && !state.isTouch) return;

        if (typeof window.executeThayersSearch === 'function' && !window.executeThayersSearch.__lfAccelerated) {
            const origThayers = window.executeThayersSearch;
            let thTimer = 0;
            const wrapped = function (...args) {
                const container = document.getElementById('thayersResultsContainer');
                if (container && !container.dataset.lfBusy) {
                    container.dataset.lfBusy = '1';
                    if (!container.children.length) {
                        container.innerHTML = '<div class="p-6 text-center text-xs text-indigo-600 dark:text-indigo-300 font-semibold"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Loading Greek lexicon…</div>';
                    }
                }
                clearTimeout(thTimer);
                thTimer = setTimeout(() => {
                    try { origThayers.apply(this, args); } finally {
                        if (container) delete container.dataset.lfBusy;
                    }
                }, 35);
            };
            wrapped.__lfAccelerated = true;
            window.executeThayersSearch = wrapped;
        }

        if (typeof window.executeBdbSearch === 'function' && !window.executeBdbSearch.__lfAccelerated) {
            const origBdb = window.executeBdbSearch;
            let bdbTimer = 0;
            const wrapped = function (...args) {
                const container = document.getElementById('bdbResultsContainer');
                if (container && !container.dataset.lfBusy) {
                    container.dataset.lfBusy = '1';
                    if (!container.children.length) {
                        container.innerHTML = '<div class="p-6 text-center text-xs text-teal-600 dark:text-teal-300 font-semibold"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Loading Hebrew lexicon…</div>';
                    }
                }
                clearTimeout(bdbTimer);
                bdbTimer = setTimeout(() => {
                    try { origBdb.apply(this, args); } finally {
                        if (container) delete container.dataset.lfBusy;
                    }
                }, 35);
            };
            wrapped.__lfAccelerated = true;
            window.executeBdbSearch = wrapped;
        }

        const debounceInput = (inputId, fnName) => {
            const inp = document.getElementById(inputId);
            if (!inp || inp.dataset.lfDebounced) return;
            inp.dataset.lfDebounced = '1';
            if (inp.hasAttribute('oninput')) {
                inp.removeAttribute('oninput');
                let t = 0;
                inp.addEventListener('input', () => {
                    clearTimeout(t);
                    t = setTimeout(() => {
                        if (typeof window[fnName] === 'function') window[fnName]();
                    }, 200);
                });
            }
        };
        debounceInput('thayersSearchInput', 'executeThayersSearch');
        debounceInput('bdbSearchInput', 'executeBdbSearch');

        if (state.isTouch) {
            document.addEventListener('click', (e) => {
                const sidebar = document.getElementById('toolsSidebar');
                if (!sidebar || sidebar.classList.contains('sidebar-collapsed') || sidebar.classList.contains('hidden')) return;
                if (e.target.closest('#toolsSidebar') || e.target.closest('#sidebarToggleBtn')) return;
                if (typeof window.toggleToolsSidebar === 'function') window.toggleToolsSidebar();
            }, true);
        }
    }

    function applyEditorReadLock(lockOn, announce = false) {
        state.readLock = !!lockOn;
        const ed = document.getElementById('flowEditor');
        if (ed) {
            ed.setAttribute('spellcheck', 'false');
            ed.setAttribute('autocorrect', 'off');
            ed.setAttribute('autocapitalize', 'off');
            if (state.isTouch) {
                ed.setAttribute('contenteditable', state.readLock ? 'false' : 'true');
            }
        }
        if (!state.readLock) hideAllHandles();
        updateTabletBarUI();
        if (announce) {
            showToast(state.readLock
                ? 'Read Lock ON: Tap any word to highlight, hold for Lexicon'
                : 'Keyboard Edit ON: Type directly inside clauses');
        }
    }

    function toggleHandlesMode() {
        if (!isFlowModeOn()) {
            showToast('Switch to Flow mode first to use Break & Indent handles.');
            return;
        }
        state.handlesEnabled = !state.handlesEnabled;
        if (!state.handlesEnabled) {
            hideAllHandles();
            showToast('Flow Handles OFF: Tap words cleanly');
        } else {
            if (!state.readLock) applyEditorReadLock(true, false);
            if (state.activeBlock) positionIndentHandleForBlock(state.activeBlock);
            showToast('Flow Handles ON: Tap any word to drop the break cursor');
        }
        updateTabletBarUI();
    }

    function togglePerfMode() {
        state.perfMode = !state.perfMode;
        document.documentElement.classList.toggle('lf-tablet-turbo', state.perfMode);
        try { localStorage.setItem('lexflow_tablet_perf_mode', String(state.perfMode)); } catch (e) {}
        const btn = document.getElementById('lfTabletTurboBtn');
        if (btn) {
            btn.classList.toggle('lf-turbo-on', state.perfMode);
            btn.innerHTML = `<i class="fa-solid fa-gauge-high text-[11px]"></i><span>${state.perfMode ? 'Turbo: On' : 'Turbo: Off'}</span>`;
        }
        if (state.perfMode) installAsyncLexiconAccelerator();
        showToast(state.perfMode ? 'Turbo Mode ON: 60fps fast touch mode' : 'Turbo Mode OFF: Glass blur restored');
    }

    function setActiveBlock(blk) {
        state.activeBlock = blk;
        try { window.lastSelectedBlock = blk; } catch (err) {}
    }

    function parseIndentLevel(el) {
        if (!el || !el.style || !el.style.marginLeft) return 0;
        const ml = el.style.marginLeft.trim();
        const val = parseFloat(ml) || 0;
        if (val <= 0) return 0;
        return ml.endsWith('rem') || ml.endsWith('em')
            ? Math.min(6, Math.max(1, Math.round(val / 2.1)))
            : Math.min(6, Math.max(1, Math.round(val / 32)));
    }

    function adjustActiveBlockIndent(delta) {
        if (!isFlowModeOn()) {
            showToast('Switch to Flow mode to indent clauses.');
            return;
        }
        const blk = state.activeBlock || (typeof lastSelectedBlock !== 'undefined' ? lastSelectedBlock : null);
        if (!blk || !blk.dataset || !blk.dataset.bookNum) {
            showToast('Tap a clause first to indent or outdent.');
            return;
        }
        const next = Math.max(0, Math.min(6, parseIndentLevel(blk) + delta));
        applyIndentLevelDirectly(blk, next, true);
        repositionVisibleHandles();
    }

    function getActiveBookNum() {
        const blk = state.selectedBlock || state.activeBlock ||
            (typeof lastSelectedBlock !== 'undefined' ? lastSelectedBlock : null) ||
            (typeof findTopVisibleVerseBlock === 'function' ? findTopVisibleVerseBlock() : null);
        return (blk && blk.dataset && blk.dataset.bookNum) ? parseInt(blk.dataset.bookNum, 10) : 43;
    }

    function lookupActiveTouchSelection() {
        const sel = window.getSelection();
        const picked = cleanWord(sel ? sel.toString() : '') || state.selectedWord;
        openLexiconForWord(picked, getActiveBookNum(), state.selectedBlock || state.activeBlock, 'auto');
    }

    function openClauseNoteForActiveBlock() {
        hideAllHandles();
        const blk = state.selectedBlock || state.activeBlock || (typeof lastSelectedBlock !== 'undefined' ? lastSelectedBlock : null);
        if (blk && typeof window.openNoteDrawer === 'function') {
            window.openNoteDrawer(blk);
            return;
        }
        if (typeof window.lfOpenStudyDock === 'function') window.lfOpenStudyDock('notes', 'master');
        else if (typeof window.toggleMasterNoteDrawer === 'function') window.toggleMasterNoteDrawer();
    }

    // -------------------------------------------------------------------------
    // 6. FLOATING TABLET QUICK BAR (Clean & Mode-Aware)
    // -------------------------------------------------------------------------
    function buildTabletActionBar() {
        if (document.getElementById('lfTabletActionBar')) return;

        const bar = document.createElement('div');
        bar.id = 'lfTabletActionBar';
        if (state.isTouch) bar.classList.add('visible');

        bar.innerHTML = `
            <button type="button" id="lfTabActLookup" class="lf-tab-act-btn lf-act-primary" title="Look up tapped word in Greek/Hebrew Lexicon">
                <i class="fa-solid fa-book-atlas"></i><span id="lfTabActLookupLabel">Lexicon</span>
            </button>
            <button type="button" id="lfTabActParallel" class="lf-tab-act-btn lf-act-teal" title="Toggle Side-by-Side Original Language">
                <i class="fa-solid fa-columns"></i><span>Original</span>
            </button>
            <button type="button" id="lfTabActRecipes" class="lf-tab-act-btn lf-act-recipes" title="Browse 44 1-Tap Greek &amp; Hebrew Syntax Recipes">
                <i class="fa-solid fa-wand-magic-sparkles"></i><span>Recipes</span>
            </button>
            <button type="button" id="lfTabActSearch" class="lf-tab-act-btn" title="Open Bible &amp; Grammar Search">
                <i class="fa-solid fa-magnifying-glass text-indigo-300"></i><span>Search</span>
            </button>
            <button type="button" id="lfTabActCompare" class="lf-tab-act-btn" title="Compare Bible translations">
                <i class="fa-solid fa-code-compare text-sky-400"></i><span>Compare</span>
            </button>
            <button type="button" id="lfTabActBrief" class="lf-tab-act-btn" title="Open Passage Brief">
                <i class="fa-solid fa-sparkles text-teal-400"></i><span>Brief</span>
            </button>
            <button type="button" id="lfTabActNote" class="lf-tab-act-btn" title="Open Notes for tapped verse">
                <i class="fa-solid fa-note-sticky text-amber-400"></i><span>Note</span>
            </button>
            <span class="lf-tab-sep lf-flow-only-act"></span>
            <button type="button" id="lfTabActHandles" class="lf-tab-act-btn lf-flow-only-act" title="Toggle Flow Drag Handles">
                <i class="fa-solid fa-i-cursor text-[11px]"></i><span>Handles: Off</span>
            </button>
            <button type="button" id="lfTabActOutdent" class="lf-tab-act-btn lf-flow-only-act" title="Outdent clause">
                <i class="fa-solid fa-outdent"></i>
            </button>
            <button type="button" id="lfTabActIndent" class="lf-tab-act-btn lf-flow-only-act" title="Indent clause">
                <i class="fa-solid fa-indent"></i>
            </button>
            <span class="lf-tab-sep"></span>
            <button type="button" id="lfTabActEditToggle" class="lf-tab-act-btn lf-act-amber" title="Switch between Read Lock and Keyboard Typing">
                <i class="fa-solid fa-lock text-[11px]"></i><span>Read Lock</span>
            </button>
            <button type="button" id="lfBottomBarCollapseBtn" class="lf-tab-act-btn" title="Collapse bottom bar">
                <i class="fa-solid fa-chevron-down text-[11px]"></i>
            </button>
        `;

        document.body.appendChild(bar);

        const expandChip = document.createElement('button');
        expandChip.type = 'button';
        expandChip.id = 'lfBottomBarExpandChip';
        expandChip.title = 'Show Quick Bar';
        expandChip.innerHTML = `<i class="fa-solid fa-chevron-up text-[10px]"></i><span>Bar</span>`;
        expandChip.addEventListener('click', () => setBottomBarCollapsed(false));
        document.body.appendChild(expandChip);

        document.getElementById('lfBottomBarCollapseBtn').addEventListener('click', (e) => { e.stopPropagation(); setBottomBarCollapsed(true); });
        document.getElementById('lfTabActLookup').addEventListener('click', lookupActiveTouchSelection);
        document.getElementById('lfTabActParallel').addEventListener('click', () => {
            if (typeof window.toggleParallelOriginalPane === 'function') {
                window.toggleParallelOriginalPane();
                setTimeout(ensureParallelVisibleAndScrollable, 60);
            }
        });
        document.getElementById('lfTabActRecipes').addEventListener('click', (e) => {
            e.stopPropagation();
            hideAllHandles();
            hideLongPressPopover();
            installSelfContainedSyntaxRecipesEngine();
            if (typeof window.openBetaSyntaxRecipesModal === 'function') {
                window.openBetaSyntaxRecipesModal(e);
            } else if (typeof window.openGrammarSearchModal === 'function') {
                window.openGrammarSearchModal();
            }
        });
        document.getElementById('lfTabActSearch').addEventListener('click', (e) => {
            e.stopPropagation();
            hideAllHandles();
            hideLongPressPopover();
            if (typeof window.openGrammarSearchModal === 'function') {
                window.openGrammarSearchModal();
            }
        });
        document.getElementById('lfTabActCompare').addEventListener('click', () => {
            hideAllHandles();
            if (typeof window.lfOpenStudyDock === 'function') window.lfOpenStudyDock('compare');
        });
        document.getElementById('lfTabActBrief').addEventListener('click', () => {
            hideAllHandles();
            if (typeof window.lfOpenPassageBrief === 'function') window.lfOpenPassageBrief();
        });
        document.getElementById('lfTabActNote').addEventListener('click', openClauseNoteForActiveBlock);
        document.getElementById('lfTabActHandles').addEventListener('click', toggleHandlesMode);
        document.getElementById('lfTabActOutdent').addEventListener('click', () => adjustActiveBlockIndent(-1));
        document.getElementById('lfTabActIndent').addEventListener('click', () => adjustActiveBlockIndent(1));
        document.getElementById('lfTabActEditToggle').addEventListener('click', () => applyEditorReadLock(!state.readLock, true));

        updateTabletBarUI();
    }

    function updateTabletBarUI() {
        const lookupLabel = document.getElementById('lfTabActLookupLabel');
        if (lookupLabel) {
            if (state.selectedWord) {
                const shortW = state.selectedWord.length > 14 ? state.selectedWord.slice(0, 13) + '…' : state.selectedWord;
                lookupLabel.textContent = `“${shortW}”`;
            } else {
                lookupLabel.textContent = 'Lexicon';
            }
        }
        const hBtn = document.getElementById('lfTabActHandles');
        if (hBtn) {
            hBtn.classList.toggle('lf-act-teal', state.handlesEnabled && isFlowModeOn());
            hBtn.innerHTML = `<i class="fa-solid fa-i-cursor text-[11px]"></i><span>${state.handlesEnabled ? 'Handles: On' : 'Handles: Off'}</span>`;
        }
        const editBtn = document.getElementById('lfTabActEditToggle');
        if (editBtn) {
            if (state.readLock) {
                editBtn.classList.remove('lf-act-edit-on');
                editBtn.classList.add('lf-act-amber');
                editBtn.innerHTML = `<i class="fa-solid fa-lock text-[11px]"></i><span>Read Lock</span>`;
            } else {
                editBtn.classList.remove('lf-act-amber');
                editBtn.classList.add('lf-act-edit-on');
                editBtn.innerHTML = `<i class="fa-solid fa-keyboard text-[11px]"></i><span>Keyboard</span>`;
            }
        }
    }

    // -------------------------------------------------------------------------
    // 7. STUDY DOCK TOUCH RESIZING
    // -------------------------------------------------------------------------
    function enhanceStudyDockForTouch() {
        const dock = document.getElementById('lfStudyDock');
        if (!dock || dock.dataset.lfTouchUpgraded) return false;
        dock.dataset.lfTouchUpgraded = 'true';

        dock.style.setProperty('--lf-sheet-h', `${Math.max(32, Math.min(82, state.sheetHeightPct))}dvh`);

        const dragBar = document.createElement('div');
        dragBar.id = 'lfSheetDragBar';
        dragBar.innerHTML = `
            <button type="button" class="lf-split-mode-pill lf-portrait-split-toggle" title="Switch Portrait layout between Bottom Half and Right Side">
                ${state.portraitSplitMode === 'right' ? '⬓ Bottom' : '◧ Right'}
            </button>
            <div id="lfSheetDragPill"></div>
            <button type="button" id="lfSheetToggleHeightBtn" class="px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 cursor-pointer">
                Tall
            </button>
        `;
        dock.prepend(dragBar);

        const toggleBtn = document.getElementById('lfSheetToggleHeightBtn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                state.sheetExpanded = !state.sheetExpanded;
                const nextPct = state.sheetExpanded ? 78 : 50;
                state.sheetHeightPct = nextPct;
                dock.style.setProperty('--lf-sheet-h', `${nextPct}dvh`);
                toggleBtn.textContent = state.sheetExpanded ? 'Half' : 'Tall';
                try { localStorage.setItem('lexflow_tablet_sheet_h', String(nextPct)); } catch (err) {}
            });
        }

        let startY = 0, startH = 0, draggingSheet = false;
        dragBar.addEventListener('pointerdown', (e) => {
            if (e.target && e.target.closest('button')) return;
            draggingSheet = true;
            startY = e.clientY;
            startH = dock.getBoundingClientRect().height;
            try { dragBar.setPointerCapture(e.pointerId); } catch (err) {}
        });
        dragBar.addEventListener('pointermove', (e) => {
            if (!draggingSheet) return;
            const dy = startY - e.clientY;
            const vh = window.innerHeight || 800;
            const pct = Math.max(30, Math.min(86, Math.round(((startH + dy) / vh) * 100)));
            state.sheetHeightPct = pct;
            dock.style.setProperty('--lf-sheet-h', `${pct}dvh`);
        });
        const stopSheetDrag = () => {
            if (!draggingSheet) return;
            draggingSheet = false;
            try { localStorage.setItem('lexflow_tablet_sheet_h', String(state.sheetHeightPct)); } catch (err) {}
        };
        dragBar.addEventListener('pointerup', stopSheetDrag);
        dragBar.addEventListener('pointercancel', stopSheetDrag);

        const handle = document.getElementById('lfDockResizeHandle');
        if (handle) {
            let startX = 0, startW = 0, draggingSide = false;
            handle.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'mouse') return;
                e.preventDefault();
                draggingSide = true;
                startX = e.clientX;
                startW = dock.getBoundingClientRect().width;
                handle.classList.add('dragging');
                try { handle.setPointerCapture(e.pointerId); } catch (err) {}
            });
            handle.addEventListener('pointermove', (e) => {
                if (!draggingSide) return;
                const dx = startX - e.clientX;
                const nextW = Math.max(320, Math.min(Math.floor(window.innerWidth * 0.68), startW + dx));
                dock.style.width = `${nextW}px`;
                try { localStorage.setItem('lexflow_dock_width', String(nextW)); } catch (err) {}
            });
            const stopSideDrag = () => { draggingSide = false; handle.classList.remove('dragging'); };
            handle.addEventListener('pointerup', stopSideDrag);
            handle.addEventListener('pointercancel', stopSideDrag);
        }

        return true;
    }

    // -------------------------------------------------------------------------
    // 8. NATIVE TAP + SCROLL ISOLATION ENGINE (ENGLISH + ORIGINAL LANGUAGE)
    // -------------------------------------------------------------------------
    function installNativeTapAndScrollEngine() {
        if (!state.isTouch) return;

        // 1. Track touch timestamps (ZERO class mutations on pointerdown -> zero MutationObserver wakeups!)
        document.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch' || e.pointerType === 'pen') {
                state.lastTouchTs = Date.now();
            }
        }, { passive: true, capture: true });

        // 2. Block synthetic post-tap mousemove storms in #flowEditor & #parallelOriginalPane
        document.addEventListener('mousemove', (e) => {
            if (Date.now() - state.lastTouchTs < 900) {
                const ed = document.getElementById('flowEditor');
                const par = document.getElementById('parallelOriginalPane');
                if ((ed && ed.contains(e.target)) || (par && par.contains(e.target))) {
                    e.stopImmediatePropagation();
                }
            }
        }, true);

        // 3. CRITICAL SCROLL FIX + 0ms POINTERUP TAP FOR SIDE-BY-SIDE ORIGINAL PANE
        const parallelPane = document.getElementById('parallelOriginalPane');
        const parallelContent = document.getElementById('parallelOriginalContent');
        const flowEd = document.getElementById('flowEditor');

        if (parallelPane && !parallelPane.dataset.lfTouchScrollFixed) {
            parallelPane.dataset.lfTouchScrollFixed = '1';

            const claimParallelScroll = () => {
                try {
                    isUserHoveringParallelPane = true;
                    parallelScrollLockUntil = Date.now() + 2600;
                } catch (e) {}
            };
            parallelPane.addEventListener('touchstart', claimParallelScroll, { passive: true });
            parallelPane.addEventListener('pointerdown', claimParallelScroll, { passive: true });

            if (parallelContent) {
                // Zero layout reads inside touchmove! Native CSS overscroll-behavior-y:contain + touch-action:pan-y
                // keeps scrolling 100% on the GPU compositor thread at 60-120fps.
                parallelContent.addEventListener('touchstart', () => {
                    try {
                        isUserHoveringParallelPane = true;
                        parallelScrollLockUntil = Date.now() + 2600;
                    } catch (err) {}
                }, { passive: true });

                // Zero-delay pointerup tap on Greek/Hebrew tokens (fires 0ms on lift instead of waiting for click!)
                let parDownX = 0, parDownY = 0, parDownTs = 0, parDownTok = null, parHandledUntil = 0;

                parallelContent.addEventListener('pointerdown', (e) => {
                    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
                    const tok = e.target && e.target.closest && e.target.closest('.orig-word-token');
                    parDownTok = tok || null;
                    parDownX = e.clientX;
                    parDownY = e.clientY;
                    parDownTs = Date.now();
                }, { passive: true });

                parallelContent.addEventListener('pointerup', (e) => {
                    if (!parDownTok || (e.pointerType !== 'touch' && e.pointerType !== 'pen')) return;
                    const tok = parDownTok;
                    parDownTok = null;
                    if (state.pinchActive || Date.now() < state.pinchUntil || state.longPressActive || Date.now() < state.longPressUntil) return;
                    if (Date.now() - parDownTs > 360) return;
                    if (Math.hypot(e.clientX - parDownX, e.clientY - parDownY) > 10) return;

                    parHandledUntil = Date.now() + 500;
                    if (state.lastTappedOrigTok !== tok) {
                        state.lastTappedOrigTok = tok;
                        try {
                            isWordHoverPinned = false;
                            if (typeof window.handleOriginalTokenHover === 'function') {
                                window.handleOriginalTokenHover(tok);
                            }
                            isWordHoverPinned = true;
                            if (typeof window.updateFreezeBadgeUI === 'function') window.updateFreezeBadgeUI();
                        } catch (err) {}
                        const bNum = parseInt(tok.dataset.bookNum || '43', 10);
                        const w = tok.dataset.strongs || tok.dataset.lemma || tok.dataset.surface || tok.textContent || '';
                        state.selectedWord = cleanWord(tok.dataset.surface || tok.textContent || '');
                        updateTabletBarUI();
                        injectQuickLexButtonIntoParallelBar(tok, w, bNum);
                    } else {
                        state.lastTappedOrigTok = null;
                        if (typeof window.handleOriginalTokenClick === 'function') {
                            window.handleOriginalTokenClick(tok);
                        }
                    }
                }, { passive: true });

                // Swallow the delayed synthetic click so the 1st tap never accidentally triggers native handleOriginalTokenClick
                parallelContent.addEventListener('click', (e) => {
                    const tok = e.target && e.target.closest && e.target.closest('.orig-word-token');
                    if (!tok) return;
                    if (Date.now() < parHandledUntil || state.pinchActive || Date.now() < state.pinchUntil || state.longPressActive || Date.now() < state.longPressUntil) {
                        e.preventDefault();
                        e.stopImmediatePropagation();
                    }
                }, true);
            }
        }

        // 4. ZERO-DELAY 0ms POINTERUP TAP FOR MAIN BIBLE TEXT (#flowEditor)
        if (flowEd && !flowEd.dataset.lfTouchReleaseBound) {
            flowEd.dataset.lfTouchReleaseBound = '1';
            let edDownX = 0, edDownY = 0, edDownTs = 0, edDownBlk = null, edHandledUntil = 0;

            flowEd.addEventListener('touchstart', () => {
                try { isUserHoveringParallelPane = false; } catch (e) {}
            }, { passive: true });

            flowEd.addEventListener('pointerdown', (e) => {
                if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
                if (e.target && e.target.closest && e.target.closest('.lf-cf-inline-badge, .ot-in-nt-inline-badge, button, a')) {
                    edDownBlk = null;
                    return;
                }
                const blk = e.target && e.target.closest && e.target.closest('div[data-book-num][data-chapter-num][data-verse-num]:not(.lex-chapter-banner)');
                edDownBlk = blk || null;
                edDownX = e.clientX;
                edDownY = e.clientY;
                edDownTs = Date.now();
            }, { passive: true });

            flowEd.addEventListener('pointerup', (e) => {
                if (!edDownBlk || (e.pointerType !== 'touch' && e.pointerType !== 'pen')) return;
                const blk = edDownBlk;
                edDownBlk = null;
                if (state.pinchActive || Date.now() < state.pinchUntil || state.longPressActive || Date.now() < state.longPressUntil) return;
                if (Date.now() - edDownTs > 360) return;
                if (Math.hypot(e.clientX - edDownX, e.clientY - edDownY) > 10) return;

                edHandledUntil = Date.now() + 500;
                setActiveBlock(blk);

                if (isFlowModeOn() && state.handlesEnabled && state.readLock) {
                    dropCursorHandleAtTap(blk, e.clientX, e.clientY);
                } else {
                    hideAllHandles();
                    handleSingleTapOnEditorWord(blk, e.clientX, e.clientY);
                }
            }, { passive: true });

            // Fallback click handler for mouse / stylus clicks not handled by pointerup
            flowEd.addEventListener('click', (e) => {
                if (Date.now() < edHandledUntil) {
                    e.stopPropagation();
                    return;
                }
                if (e.target && e.target.closest && e.target.closest('.lf-cf-inline-badge, .ot-in-nt-inline-badge, button, a')) return;
                const blk = e.target && e.target.closest && e.target.closest('div[data-book-num][data-chapter-num][data-verse-num]:not(.lex-chapter-banner)');
                if (!blk) return;
                if (state.pinchActive || Date.now() < state.pinchUntil || state.longPressActive || Date.now() < state.longPressUntil) { hideAllHandles(); return; }
                setActiveBlock(blk);
                if (isFlowModeOn() && state.handlesEnabled && state.readLock) {
                    dropCursorHandleAtTap(blk, e.clientX, e.clientY);
                } else {
                    hideAllHandles();
                    handleSingleTapOnEditorWord(blk, e.clientX, e.clientY);
                }
            }, { passive: true });
        }

        // Dismiss handles when tapping outside editor
        document.addEventListener('click', (e) => {
            if (e.target.closest('#flowEditor, #lfCursorOverlay, #lfCursorMiniPill, #lfIndentHandle, #lfTabletActionBar')) return;
            hideAllHandles();
        }, true);

        // Throttle syncOverlayControls on touch devices for 60fps smoothness
        if (typeof window.syncOverlayControls === 'function' && !window.syncOverlayControls.__lfTouchThrottled) {
            const origSync = window.syncOverlayControls;
            let syncRaf = 0;
            const throttled = function () {
                if (document.body.classList.contains('hide-text-flow')) return;
                if (syncRaf) return;
                syncRaf = requestAnimationFrame(() => {
                    syncRaf = 0;
                    origSync();
                });
            };
            throttled.__lfTouchThrottled = true;
            window.syncOverlayControls = throttled;
        }
    }

    // -------------------------------------------------------------------------
    // 9. PORTRAIT & LANDSCAPE SIDE-BY-SIDE ENGINE (RESEARCH MODE FIX!)
    // -------------------------------------------------------------------------
    function applyPortraitSplitMode(mode, announce = false) {
        const clean = mode === 'right' ? 'right' : 'bottom';
        state.portraitSplitMode = clean;
        try { localStorage.setItem('lexflow_portrait_split_mode', clean); } catch (e) {}

        document.documentElement.classList.toggle('lf-portrait-split-bottom', clean === 'bottom');
        document.documentElement.classList.toggle('lf-portrait-split-right', clean === 'right');
        syncOrientationClass();

        document.querySelectorAll('.lf-portrait-split-toggle').forEach((btn) => {
            btn.textContent = clean === 'right' ? '⬓ Bottom' : '◧ Right';
            btn.title = clean === 'right' ? 'Switch Portrait split to Bottom Half' : 'Switch Portrait split to Right Side';
        });

        if (announce) {
            showToast(clean === 'right' ? 'Portrait Split: Right Side (50/50)' : 'Portrait Split: Bottom Half');
        }
    }

    function wireVerticalSheetDrag(handleEl, cssVarName, storageKey, stateProp) {
        if (!handleEl || handleEl.dataset.lfSheetDragBound) return;
        handleEl.dataset.lfSheetDragBound = '1';
        let startY = 0, startH = 0, dragging = false;

        handleEl.addEventListener('pointerdown', (e) => {
            if (state.portraitSplitMode === 'right') return;
            if (e.target && e.target.closest('button')) return;
            dragging = true;
            startY = e.clientY;
            const panel = handleEl.parentElement;
            startH = panel ? panel.getBoundingClientRect().height : (window.innerHeight * 0.46);
            try { handleEl.setPointerCapture(e.pointerId); } catch (err) {}
        });
        handleEl.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const dy = startY - e.clientY;
            const vh = window.innerHeight || 800;
            const pct = Math.max(26, Math.min(82, Math.round(((startH + dy) / vh) * 100)));
            state[stateProp] = pct;
            document.documentElement.style.setProperty(cssVarName, `${pct}dvh`);
        });
        const stop = () => {
            if (!dragging) return;
            dragging = false;
            try { localStorage.setItem(storageKey, String(state[stateProp])); } catch (err) {}
        };
        handleEl.addEventListener('pointerup', stop);
        handleEl.addEventListener('pointercancel', stop);
    }

    function ensureParallelVisibleAndScrollable() {
        const pane = document.getElementById('parallelOriginalPane');
        if (!pane) return;
        enhanceParallelPaneForPortrait();
        const portrait = isPortraitLayout();
        document.documentElement.classList.toggle('lf-is-portrait', portrait);

        const isOpen = !pane.classList.contains('hidden');
        document.body.classList.toggle('lf-parallel-open', isOpen);
        syncParallelPanePortal(pane, isOpen, portrait);
        if (!isOpen) return;

        const contentEl = document.getElementById('parallelOriginalContent');
        if (contentEl && !contentEl.children.length && typeof window.syncParallelOriginalPane === 'function') {
            window.syncParallelOriginalPane(true).catch(() => {});
        }
    }

    function wrapFitParallelPaneForPortrait() {
        if (typeof window.fitParallelPaneToViewport === 'function' && !window.fitParallelPaneToViewport.__lfTabletWrapped) {
            const origFit = window.fitParallelPaneToViewport;
            const wrappedFit = function (...args) {
                syncOrientationClass();
                const pane = document.getElementById('parallelOriginalPane');
                if (pane && isPortraitLayout() && state.portraitSplitMode === 'bottom') {
                    pane.style.top = '';
                    pane.style.height = '';
                    pane.style.maxHeight = '';
                    return;
                }
                return origFit.apply(this, args);
            };
            wrappedFit.__lfTabletWrapped = true;
            window.fitParallelPaneToViewport = wrappedFit;
            try { fitParallelPaneToViewport = wrappedFit; } catch (e) {}
        }
    }

    function enhanceParallelPaneForPortrait() {
        const pane = document.getElementById('parallelOriginalPane');
        if (!pane || pane.dataset.lfPortraitReady) return;
        pane.dataset.lfPortraitReady = '1';

        document.documentElement.style.setProperty('--lf-parallel-sheet-h', `${Math.max(28, Math.min(80, state.parallelSheetPct))}dvh`);

        const bar = document.createElement('div');
        bar.id = 'lfParallelPortraitBar';
        bar.innerHTML = `
            <button type="button" class="lf-split-mode-pill lf-portrait-split-toggle" title="Switch Portrait layout between Bottom Half and Right Side">
                ${state.portraitSplitMode === 'right' ? '⬓ Bottom' : '◧ Right'}
            </button>
            <div id="lfParallelDragPill" style="width:48px;height:5px;border-radius:999px;background:rgba(148,163,184,0.8);flex-shrink:0;"></div>
            <div style="display:inline-flex;align-items:center;gap:6px;">
                <button type="button" id="lfParallelSnapBtn" class="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 cursor-pointer">Tall</button>
                <button type="button" id="lfParallelCloseBtn" class="px-2 py-0.5 rounded-md text-xs font-bold text-gray-500 hover:text-red-500 cursor-pointer" title="Close Side-by-Side Original">✕</button>
            </div>
        `;
        pane.prepend(bar);

        bar.querySelector('#lfParallelSnapBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            const isTall = state.parallelSheetPct >= 66;
            const nextPct = isTall ? 46 : 74;
            state.parallelSheetPct = nextPct;
            document.documentElement.style.setProperty('--lf-parallel-sheet-h', `${nextPct}dvh`);
            e.currentTarget.textContent = isTall ? 'Tall' : 'Half';
            try { localStorage.setItem('lexflow_parallel_sheet_h', String(nextPct)); } catch (err) {}
        });
        bar.querySelector('#lfParallelCloseBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof window.toggleParallelOriginalPane === 'function') window.toggleParallelOriginalPane(false);
        });

        wireVerticalSheetDrag(bar, '--lf-parallel-sheet-h', 'lexflow_parallel_sheet_h', 'parallelSheetPct');

        let syncTimer = 0;
        const obs = new MutationObserver(() => {
            clearTimeout(syncTimer);
            syncTimer = setTimeout(ensureParallelVisibleAndScrollable, 15);
        });
        obs.observe(pane, { attributes: true, attributeFilter: ['class'] });
        ensureParallelVisibleAndScrollable();
    }

    function enhanceLxxDrawerForPortrait() {
        const drawer = document.getElementById('lfLxxDrawer');
        if (!drawer || drawer.dataset.lfPortraitReady) return false;
        drawer.dataset.lfPortraitReady = '1';

        document.documentElement.style.setProperty('--lf-lxx-sheet-h', `${Math.max(28, Math.min(82, state.lxxSheetPct))}dvh`);

        const bar = document.createElement('div');
        bar.id = 'lfLxxPortraitBar';
        bar.innerHTML = `
            <button type="button" class="lf-split-mode-pill lf-portrait-split-toggle">
                ${state.portraitSplitMode === 'right' ? '⬓ Bottom' : '◧ Right'}
            </button>
            <div id="lfLxxDragPill" style="width:48px;height:5px;border-radius:999px;background:rgba(13,148,136,0.45);flex-shrink:0;"></div>
            <button type="button" id="lfLxxSnapBtn" class="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 cursor-pointer">Tall</button>
        `;
        drawer.prepend(bar);

        bar.querySelector('#lfLxxSnapBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            const isTall = state.lxxSheetPct >= 66;
            const nextPct = isTall ? 48 : 76;
            state.lxxSheetPct = nextPct;
            document.documentElement.style.setProperty('--lf-lxx-sheet-h', `${nextPct}dvh`);
            e.currentTarget.textContent = isTall ? 'Tall' : 'Half';
            try { localStorage.setItem('lexflow_lxx_sheet_h', String(nextPct)); } catch (err) {}
        });
        wireVerticalSheetDrag(bar, '--lf-lxx-sheet-h', 'lexflow_lxx_sheet_h', 'lxxSheetPct');
        return true;
    }

    function initPortraitSplitSupport() {
        syncOrientationClass();
        wrapFitParallelPaneForPortrait();
        applyPortraitSplitMode(state.portraitSplitMode, false);
        enhanceParallelPaneForPortrait();
        enhanceLxxDrawerForPortrait();

        document.addEventListener('click', (e) => {
            const btn = e.target && e.target.closest && e.target.closest('.lf-portrait-split-toggle');
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();
            applyPortraitSplitMode(state.portraitSplitMode === 'right' ? 'bottom' : 'right', true);
            ensureParallelVisibleAndScrollable();
        });

        if (!document.getElementById('lfLxxDrawer')) {
            const mo = new MutationObserver(() => {
                if (enhanceLxxDrawerForPortrait()) mo.disconnect();
            });
            mo.observe(document.body, { childList: true });
        }
    }
    window.lfSetPortraitSplitMode = (mode) => applyPortraitSplitMode(mode, true);

    // -------------------------------------------------------------------------
    // 10. NATIVE LONG-PRESS WORD ACTION SHEET (ENGLISH & ORIGINAL LANGUAGES)
    // -------------------------------------------------------------------------
    function ensureLongPressPopover() {
        let pop = document.getElementById('lfLongPressLexPopover');
        if (pop) return pop;

        pop = document.createElement('div');
        pop.id = 'lfLongPressLexPopover';
        pop.innerHTML = `
            <div class="lf-lp-header">
                <span class="lf-lp-word" id="lfLpWordLabel">Word</span>
                <span class="lf-lp-ref" id="lfLpRefLabel"></span>
                <button type="button" id="lfLpCloseBtn" style="border:none;background:transparent;font-size:16px;font-weight:800;cursor:pointer;color:inherit;padding:0 4px;" title="Close">✕</button>
            </div>
            <div class="lf-lp-actions">
                <button type="button" id="lfLpPrimaryLexBtn" class="lf-lp-btn lf-lp-primary">
                    <span id="lfLpPrimaryLexLabel">Thayer's Greek Lexicon</span><span>→</span>
                </button>
                <button type="button" id="lfLpSecondaryLexBtn" class="lf-lp-btn lf-lp-teal">
                    <span id="lfLpSecondaryLexLabel">BDB Hebrew Lexicon</span><span>→</span>
                </button>
                <button type="button" id="lfLpDockBtn" class="lf-lp-btn">
                    <span>Open in Study Dock</span><span>→</span>
                </button>
                <button type="button" id="lfLpParallelBtn" class="lf-lp-btn">
                    <span>Highlight in Side-by-Side Original</span><span>⇄</span>
                </button>
                <button type="button" id="lfLpNoteBtn" class="lf-lp-btn">
                    <span>Add Exegetical Note</span><span>✎</span>
                </button>
                <button type="button" id="lfLpFlowBreakBtn" class="lf-lp-btn hidden">
                    <span>Break Line at This Word</span><span>✂</span>
                </button>
            </div>
        `;
        document.body.appendChild(pop);

        pop.querySelector('#lfLpCloseBtn').addEventListener('click', (e) => { e.stopPropagation(); hideLongPressPopover(); });

        pop.querySelector('#lfLpPrimaryLexBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            const isOt = getLongPressBookNum() <= 39;
            const tok = state.lastLongPressOrigTok;
            if (tok && typeof window.handleOriginalTokenClick === 'function') {
                hideLongPressPopover();
                window.handleOriginalTokenClick(tok);
            } else {
                openLexiconForWord(state.lastLongPressWord || state.selectedWord, getLongPressBookNum(), state.lastLongPressBlock, isOt ? 'bdb' : 'thayers');
            }
        });

        pop.querySelector('#lfLpSecondaryLexBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            const isOt = getLongPressBookNum() <= 39;
            openLexiconForWord(state.lastLongPressWord || state.selectedWord, getLongPressBookNum(), state.lastLongPressBlock, isOt ? 'thayers' : 'bdb');
        });

        pop.querySelector('#lfLpDockBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            const w = state.lastLongPressWord || state.selectedWord || '';
            const sub = (/[\u0590-\u05FF]/.test(w) || (!/[\u0370-\u03FF\u1F00-\u1FFF]/.test(w) && getLongPressBookNum() <= 39)) ? 'hebrew' : 'greek';
            hideLongPressPopover();
            if (typeof window.lfOpenStudyDock === 'function') {
                window.lfOpenStudyDock('lexicon', sub);
                const inp = document.getElementById(sub === 'hebrew' ? 'bdbSearchInput' : 'thayersSearchInput');
                if (inp && w) { inp.value = w; inp.dispatchEvent(new Event('input', { bubbles: true })); }
            }
        });

        pop.querySelector('#lfLpParallelBtn').addEventListener('click', async (e) => {
            e.stopPropagation();
            const blk = state.lastLongPressBlock;
            const x = state.lastLongPressX, y = state.lastLongPressY;
            hideLongPressPopover();
            const pane = document.getElementById('parallelOriginalPane');
            if (pane && pane.classList.contains('hidden') && typeof window.toggleParallelOriginalPane === 'function') {
                await window.toggleParallelOriginalPane(true);
                ensureParallelVisibleAndScrollable();
            }
            if (blk && !state.lastLongPressIsOrig) {
                setTimeout(() => handleSingleTapOnEditorWord(blk, x, y), 120);
            }
        });

        pop.querySelector('#lfLpNoteBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            const blk = state.lastLongPressBlock || state.activeBlock;
            hideLongPressPopover();
            if (blk && typeof window.openNoteDrawer === 'function') window.openNoteDrawer(blk);
            else if (typeof window.toggleMasterNoteDrawer === 'function') window.toggleMasterNoteDrawer();
        });

        pop.querySelector('#lfLpFlowBreakBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            const blk = state.lastLongPressBlock;
            const x = state.lastLongPressX, y = state.lastLongPressY;
            hideLongPressPopover();
            if (blk && isFlowModeOn()) {
                state.handlesEnabled = true;
                dropCursorHandleAtTap(blk, x, y);
            }
        });

        return pop;
    }

    function getLongPressBookNum() {
        const blk = state.lastLongPressBlock || state.activeBlock;
        return (blk && blk.dataset && blk.dataset.bookNum) ? parseInt(blk.dataset.bookNum, 10) : getActiveBookNum();
    }

    function hideLongPressPopover() {
        const pop = document.getElementById('lfLongPressLexPopover');
        if (pop) pop.classList.remove('open');
        state.longPressActive = false;
    }

    function showLongPressPopover(word, blk, anchorX, anchorY, isOrig = false, origTok = null) {
        if (!word) return;
        const pop = ensureLongPressPopover();
        state.lastLongPressWord = word;
        state.lastLongPressBlock = blk || state.activeBlock;
        state.lastLongPressIsOrig = !!isOrig;
        state.lastLongPressOrigTok = origTok || null;
        state.lastLongPressX = anchorX;
        state.lastLongPressY = anchorY;

        try { if (navigator.vibrate) navigator.vibrate(14); } catch (e) {}

        const bNum = getLongPressBookNum();
        const isOt = bNum <= 39;
        const bName = (blk && blk.dataset && blk.dataset.bookName) || '';
        const ch = (blk && blk.dataset && blk.dataset.chapterNum) || '';
        const vs = (blk && blk.dataset && blk.dataset.verseNum) || '';

        pop.querySelector('#lfLpWordLabel').textContent = `“${word}”`;
        pop.querySelector('#lfLpRefLabel').textContent = (bName && ch && vs) ? `${bName} ${ch}:${vs}` : '';
        pop.querySelector('#lfLpPrimaryLexLabel').textContent = isOt ? 'BDB Hebrew Lexicon (OT)' : "Thayer's Greek Lexicon (NT)";
        pop.querySelector('#lfLpSecondaryLexLabel').textContent = isOt ? "Thayer's Greek Lexicon" : 'BDB Hebrew Lexicon';
        pop.querySelector('#lfLpFlowBreakBtn').classList.toggle('hidden', !isFlowModeOn() || isOrig);

        hideAllHandles();
        pop.classList.add('open');

        const rect = pop.getBoundingClientRect();
        const w = rect.width || 255;
        const h = rect.height || 235;
        const x = Math.max(12, Math.min(window.innerWidth - w - 12, (anchorX || window.innerWidth / 2) - w / 2));
        let y = (anchorY || window.innerHeight / 2) - h - 18;
        if (y < 64) y = Math.min(window.innerHeight - h - 16, (anchorY || 120) + 26);
        pop.style.left = `${Math.round(x)}px`;
        pop.style.top = `${Math.round(y)}px`;
    }

    function installLongPressHandler() {
        if (!state.isTouch) return;

        const bindLongPressOnContainer = (container, isOrigPane) => {
            if (!container || container.dataset.lfLongPressV9Bound) return;
            container.dataset.lfLongPressV9Bound = '1';

            let pressTimer = 0, startX = 0, startY = 0, startTarget = null, didLongPress = false;
            const cancelTimer = () => {
                if (pressTimer) { clearTimeout(pressTimer); pressTimer = 0; }
            };

            container.addEventListener('pointerdown', (e) => {
                if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
                if (state.pinchActive || Date.now() < state.pinchUntil) { cancelTimer(); return; }
                if (e.target && e.target.closest && e.target.closest('button, a, .lf-cf-inline-badge, .ot-in-nt-inline-badge')) return;
                startX = e.clientX;
                startY = e.clientY;
                startTarget = e.target;
                didLongPress = false;
                state.longPressActive = false;
                cancelTimer();

                pressTimer = setTimeout(() => {
                    pressTimer = 0;
                    if (state.pinchActive || Date.now() < state.pinchUntil) return;
                    didLongPress = true;
                    state.longPressActive = true;
                    state.longPressUntil = Date.now() + 1200;

                    try { const s = window.getSelection(); if (s && s.removeAllRanges) s.removeAllRanges(); } catch (err) {}

                    if (isOrigPane) {
                        const tok = startTarget && startTarget.closest ? startTarget.closest('.orig-word-token') : null;
                        if (!tok) return;
                        const w = tok.dataset.surface || tok.dataset.lemma || cleanWord(tok.textContent || '');
                        try {
                            isWordHoverPinned = false;
                            if (typeof window.handleOriginalTokenHover === 'function') window.handleOriginalTokenHover(tok);
                            isWordHoverPinned = true;
                        } catch (err) {}
                        state.selectedWord = cleanWord(w);
                        updateTabletBarUI();
                        showLongPressPopover(cleanWord(w) || w, tok, startX, startY, true, tok);
                    } else {
                        const blk = startTarget && startTarget.closest ? startTarget.closest('div[data-book-num][data-chapter-num][data-verse-num]:not(.lex-chapter-banner)') : null;
                        if (!blk) return;
                        const hit = getWordHitAtPoint(startX, startY, blk);
                        if (!hit) return;
                        setActiveBlock(blk);
                        state.selectedWord = hit.word;
                        state.selectedBlock = blk;
                        paintSingleWordHighlightBox(hit.rect);
                        updateTabletBarUI();
                        showLongPressPopover(hit.word, blk, startX, startY, false, null);
                    }
                }, 360);
            }, { passive: true });

            container.addEventListener('pointermove', (e) => {
                if (!pressTimer) return;
                if (state.pinchActive || Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancelTimer();
            }, { passive: true });
            container.addEventListener('touchstart', (e) => {
                if (e.touches && e.touches.length >= 2) cancelTimer();
            }, { passive: true });

            const onEnd = () => {
                cancelTimer();
                if (didLongPress) state.longPressUntil = Date.now() + 750;
            };
            container.addEventListener('pointerup', onEnd, { passive: true });
            container.addEventListener('pointercancel', onEnd, { passive: true });

            container.addEventListener('contextmenu', (e) => {
                if (didLongPress || Date.now() < state.longPressUntil || state.readLock) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                }
            }, true);

            container.addEventListener('click', (e) => {
                if (didLongPress || Date.now() < state.longPressUntil) {
                    e.stopImmediatePropagation();
                    didLongPress = false;
                }
            }, true);
        };

        bindLongPressOnContainer(document.getElementById('flowEditor'), false);
        bindLongPressOnContainer(document.getElementById('parallelOriginalContent'), true);

        document.addEventListener('pointerdown', (e) => {
            const pop = document.getElementById('lfLongPressLexPopover');
            if (!pop || !pop.classList.contains('open')) return;
            if (e.target && e.target.closest && e.target.closest('#lfLongPressLexPopover')) return;
            hideLongPressPopover();
        }, { passive: true, capture: true });
    }

    // -------------------------------------------------------------------------
    // 11. MODE SYNC (READ / FLOW / RESEARCH) + COMPACT TOP BAR + PWA INSTALL
    // -------------------------------------------------------------------------
    function setBottomBarCollapsed(collapsed) {
        state.bottomBarCollapsed = !!collapsed;
        try { localStorage.setItem('lexflow_tablet_bar_collapsed', String(state.bottomBarCollapsed)); } catch (e) {}
        document.documentElement.classList.toggle('lf-bottom-bar-collapsed', state.bottomBarCollapsed);
    }

    function setTopBarExpanded(expanded) {
        const next = !!expanded;
        const header = document.querySelector('header');
        const spacer = document.getElementById('lfHeaderSpacer');
        if (header) {
            header.style.transform = '';
            header.classList.remove('lf-header-dragging');
            if (next && !state.topBarExpanded && spacer) {
                // Lock spacer to collapsed header height so <main> has ZERO vertical jump or reflow!
                const h = Math.round(header.getBoundingClientRect().height);
                spacer.style.height = `${Math.max(46, h + 14)}px`;
            }
        }
        state.topBarExpanded = next;
        document.documentElement.classList.toggle('lf-top-expanded', next);
        const btn = document.getElementById('lfTopMoreBtn');
        if (btn) {
            btn.innerHTML = next
                ? `<i class="fa-solid fa-chevron-up text-[10px]"></i><span>Close</span>`
                : `<i class="fa-solid fa-chevron-down text-[10px]"></i><span>More</span>`;
        }
    }

    function syncTabletAccountPillLabel() {
        const pill = document.getElementById('lfTabletAccountBtn');
        if (!pill) return;
        let signedInName = '';
        try {
            const rawAcct = localStorage.getItem('lexflow_sql_account_v1');
            if (rawAcct) {
                const parsed = JSON.parse(rawAcct);
                if (parsed && parsed.email) signedInName = String(parsed.email).split('@')[0];
            }
        } catch (e) {}
        if (!signedInName) {
            const topLbl = document.getElementById('topAccountStatusLabel');
            const txt = topLbl ? (topLbl.textContent || '').trim() : '';
            if (txt && !/settings|sign\s*in/i.test(txt)) signedInName = txt;
        }
        if (signedInName) {
            const shortName = signedInName.length > 14 ? signedInName.slice(0, 13) + '…' : signedInName;
            pill.innerHTML = `<i class="fa-solid fa-cloud-arrow-up text-[11px] text-emerald-600 dark:text-emerald-400"></i><span>${shortName}</span>`;
            pill.title = `Signed in as ${signedInName} — Tap for Cloud Sync & Settings`;
        } else {
            pill.innerHTML = `<i class="fa-solid fa-right-to-bracket text-[11px] text-indigo-500"></i><span>Sign In / Sync</span>`;
            pill.title = 'Sign in to sync your projects, notes & themes across devices';
        }
    }

    function injectCompactTopMenuToggle() {
        if (!state.isTouch) return;
        if (window.__lfStudioUiLoaded || document.documentElement.classList.contains('lf-studio-active')) return;
        const header = document.querySelector('header');
        const leftGroup = header && header.firstElementChild;
        if (!leftGroup) return;

        if (!document.getElementById('lfTabletAccountBtn')) {
            const acctBtn = document.createElement('button');
            acctBtn.type = 'button';
            acctBtn.id = 'lfTabletAccountBtn';
            acctBtn.className = 'glass-control px-2.5 py-1.5 text-xs font-bold text-gray-800 dark:text-gray-100 cursor-pointer';
            acctBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (typeof window.openSettingsModal === 'function') {
                    window.openSettingsModal();
                } else {
                    const topSet = document.getElementById('topSettingsBtn');
                    if (topSet) topSet.click();
                }
            });
            leftGroup.appendChild(acctBtn);
            syncTabletAccountPillLabel();

            // Keep tablet Sign In / Sync pill automatically updated whenever account state changes
            const topLbl = document.getElementById('topAccountStatusLabel');
            if (topLbl && typeof MutationObserver !== 'undefined') {
                new MutationObserver(syncTabletAccountPillLabel).observe(topLbl, { childList: true, characterData: true, subtree: true });
            }
            setTimeout(syncTabletAccountPillLabel, 1200);
        }

        if (!document.getElementById('lfTopMoreBtn')) {
            const moreBtn = document.createElement('button');
            moreBtn.type = 'button';
            moreBtn.id = 'lfTopMoreBtn';
            moreBtn.className = 'glass-control px-2.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer';
            moreBtn.title = 'Swipe down or tap to open Passage Jump, Translation & Tools drawer';
            moreBtn.innerHTML = `<i class="fa-solid fa-chevron-down text-[10px]"></i><span>More</span>`;
            moreBtn.addEventListener('click', (e) => { e.stopPropagation(); setTopBarExpanded(!state.topBarExpanded); });
            leftGroup.appendChild(moreBtn);
        }

        // Insert invisible spacer right after <header> so lifting <header> to position:fixed causes ZERO reflow!
        if (!document.getElementById('lfHeaderSpacer') && header.parentNode) {
            const sp = document.createElement('div');
            sp.id = 'lfHeaderSpacer';
            header.parentNode.insertBefore(sp, header.nextSibling);
        }

        // Tap-anywhere-outside backdrop to dismiss the pull-down header drawer immediately
        if (!document.getElementById('lfHeaderBackdrop')) {
            const bd = document.createElement('div');
            bd.id = 'lfHeaderBackdrop';
            bd.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                e.stopPropagation();
                setTopBarExpanded(false);
            });
            document.body.appendChild(bd);
        }

        // Native pull-down / swipe-up grip pill at the bottom edge of <header>
        if (!document.getElementById('lfHeaderSwipeGrip')) {
            const grip = document.createElement('div');
            grip.id = 'lfHeaderSwipeGrip';
            grip.title = 'Swipe down to open menu, swipe up to close';
            grip.innerHTML = '<div id="lfHeaderSwipePill"></div>';
            header.appendChild(grip);

            grip.addEventListener('click', (e) => {
                e.stopPropagation();
                setTopBarExpanded(!state.topBarExpanded);
            });

            // Smooth swipe-down / swipe-up gesture across BOTH the grip pill AND the whole header!
            let swiping = false, startY = 0, startX = 0, lastDy = 0, moved = false;

            const onSwipeStart = (e) => {
                if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
                if (e.target && e.target.closest && e.target.closest('input, select, textarea')) return;
                swiping = true;
                startY = e.clientY;
                startX = e.clientX;
                lastDy = 0;
                moved = false;
            };

            const onSwipeMove = (e) => {
                if (!swiping) return;
                const dy = e.clientY - startY;
                const dx = e.clientX - startX;
                if (!moved && Math.abs(dy) < 10) return;
                if (!moved && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    swiping = false;
                    return;
                }
                moved = true;
                lastDy = dy;

                if (state.topBarExpanded && dy < 0) {
                    // Live finger-follow upward drag to close the drawer like a native iOS/Android sheet!
                    header.classList.add('lf-header-dragging');
                    header.style.transform = `translate3d(0, ${Math.max(-220, dy)}px, 0)`;
                }
            };

            const onSwipeEnd = () => {
                if (!swiping) return;
                swiping = false;
                header.classList.remove('lf-header-dragging');
                header.style.transform = '';
                if (!moved) return;

                if (!state.topBarExpanded && lastDy > 26) {
                    setTopBarExpanded(true);
                } else if (state.topBarExpanded && lastDy < -28) {
                    setTopBarExpanded(false);
                }
            };

            header.addEventListener('pointerdown', onSwipeStart, { passive: true });
            header.addEventListener('pointermove', onSwipeMove, { passive: true });
            header.addEventListener('pointerup', onSwipeEnd, { passive: true });
            header.addEventListener('pointercancel', onSwipeEnd, { passive: true });

            // Auto-close the pull-down header drawer right after tapping an action inside it
            header.addEventListener('click', (e) => {
                if (!state.topBarExpanded) return;
                const btn = e.target && e.target.closest && e.target.closest('button');
                if (!btn) return;
                if (btn.id === 'lfTopMoreBtn' || btn.id === 'lfTabletTurboBtn' || btn.id === 'lfCfTagsPill' || btn.id === 'toggleOtInNtBadgesBtn') return;
                setTimeout(() => setTopBarExpanded(false), 90);
            });
        }

        setTopBarExpanded(false);
    }

    function injectTurboToggleButton() {
        const header = document.querySelector('header');
        const leftGroup = header && header.firstElementChild;
        if (!leftGroup || document.getElementById('lfTabletTurboBtn')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'lfTabletTurboBtn';
        btn.className = 'glass-control px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer';
        if (state.perfMode) btn.classList.add('lf-turbo-on');
        btn.title = 'Toggle Tablet Turbo Performance Mode';
        btn.innerHTML = `<i class="fa-solid fa-gauge-high text-[11px]"></i><span>${state.perfMode ? 'Turbo: On' : 'Turbo: Off'}</span>`;
        btn.addEventListener('click', togglePerfMode);
        leftGroup.appendChild(btn);
    }

    function installModeAndResearchSync() {
        document.addEventListener('click', (e) => {
            const pill = e.target && e.target.closest && e.target.closest('.lf-mode-pill, [data-mode="read"], [data-mode="flow"], [data-mode="research"], [data-st-mode="read"], [data-st-mode="flow"], [data-st-mode="research"]');
            if (!pill) return;
            const mode = (pill.dataset && (pill.dataset.mode || pill.dataset.stMode)) || (pill.textContent || '').trim().toLowerCase();

            if (mode.includes('read')) {
                state.handlesEnabled = false;
                hideAllHandles();
                if (state.isTouch) applyEditorReadLock(true, false);
                updateTabletBarUI();
            } else if (mode.includes('flow')) {
                state.handlesEnabled = true;
                if (state.isTouch) applyEditorReadLock(true, false);
                updateTabletBarUI();
            } else if (mode.includes('research')) {
                state.handlesEnabled = false;
                hideAllHandles();
                if (state.isTouch) applyEditorReadLock(true, false);
                updateTabletBarUI();
                // Guarantee Side-by-Side Original opens cleanly in BOTH Portrait & Landscape when Research mode is clicked!
                setTimeout(() => {
                    const pane = document.getElementById('parallelOriginalPane');
                    if (pane && pane.classList.contains('hidden') && typeof window.toggleParallelOriginalPane === 'function') {
                        window.toggleParallelOriginalPane(true).then(() => ensureParallelVisibleAndScrollable());
                    } else {
                        ensureParallelVisibleAndScrollable();
                    }
                }, 60);
            }
        }, { passive: true });

        document.addEventListener('click', (e) => {
            const btn = e.target && e.target.closest && e.target.closest('#sidebarParallelBtn, #toggleParallelPaneBtn, [onclick*="toggleParallelOriginalPane"]');
            if (!btn) return;
            setTimeout(ensureParallelVisibleAndScrollable, 50);
        }, true);

        // Keep handles hidden whenever Flow Mode is turned off (ONLY fire when hide-text-flow actually changes!)
        let lastFlowHiddenState = document.body.classList.contains('hide-text-flow');
        new MutationObserver(() => {
            const nowHidden = document.body.classList.contains('hide-text-flow');
            if (nowHidden === lastFlowHiddenState) return;
            lastFlowHiddenState = nowHidden;
            if (nowHidden) {
                state.handlesEnabled = false;
                hideAllHandles();
            }
            updateTabletBarUI();
        }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    function registerLexFlowServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        const proto = window.location.protocol;
        if (proto !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') return;
        navigator.serviceWorker.register('./sw.js', { scope: './' }).then((reg) => {
            try { reg.update(); } catch (e) {}
            if (reg.waiting) try { reg.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
        }).catch(() => {});
    }

    function ensureInstallGuideModal() {
        let ov = document.getElementById('lfInstallGuideOverlay');
        if (ov) return ov;
        ov = document.createElement('div');
        ov.id = 'lfInstallGuideOverlay';
        ov.innerHTML = `
            <div id="lfInstallGuideCard" role="dialog" aria-modal="true" aria-label="Install LexFlow App">
                <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid rgba(148,163,184,0.25);">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <img src="./lexflow-icon.png" alt="LexFlow" style="width:36px;height:36px;border-radius:10px;object-fit:cover;box-shadow:0 2px 8px rgba(79,70,229,0.28);">
                        <div>
                            <div style="font-size:15px;font-weight:800;">Install LexFlow App</div>
                            <div style="font-size:11.5px;opacity:0.72;">Full-screen app icon • Automatic updates</div>
                        </div>
                    </div>
                    <button type="button" id="lfInstallGuideCloseBtn" style="border:none;background:transparent;font-size:18px;font-weight:700;cursor:pointer;color:inherit;padding:4px 8px;">✕</button>
                </div>
                <div id="lfInstallGuideBody" style="padding:16px 18px;display:flex;flex-direction:column;gap:10px;"></div>
                <div style="padding:12px 18px;border-top:1px solid rgba(148,163,184,0.2);display:flex;justify-content:flex-end;">
                    <button type="button" id="lfInstallGuideDoneBtn" style="padding:8px 18px;border-radius:10px;border:none;background:#4f46e5;color:#ffffff;font-size:12.5px;font-weight:700;cursor:pointer;">Got It</button>
                </div>
            </div>
        `;
        document.body.appendChild(ov);
        const close = () => ov.classList.remove('open');
        ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
        ov.querySelector('#lfInstallGuideCloseBtn').addEventListener('click', close);
        ov.querySelector('#lfInstallGuideDoneBtn').addEventListener('click', close);
        return ov;
    }

    function openInstallGuideModal() {
        const ov = ensureInstallGuideModal();
        const body = ov.querySelector('#lfInstallGuideBody');
        if (!body) return;
        if (state.isIOS) {
            body.innerHTML = `
                <div class="lf-inst-step"><span class="lf-inst-num">1</span><div>Tap the <strong>Share</strong> button (<strong>⎋</strong>) in Safari's toolbar.</div></div>
                <div class="lf-inst-step"><span class="lf-inst-num">2</span><div>Tap <strong>Add to Home Screen</strong>.</div></div>
                <div class="lf-inst-step"><span class="lf-inst-num">3</span><div>Tap <strong>Add</strong> — LexFlow now opens full-screen like a native iPad app.</div></div>
            `;
        } else if (state.isAndroid) {
            body.innerHTML = `
                <div class="lf-inst-step"><span class="lf-inst-num">1</span><div>Tap your browser menu (<strong>⋮</strong> in Chrome/Brave, or <strong>≡</strong> in Samsung Internet).</div></div>
                <div class="lf-inst-step"><span class="lf-inst-num">2</span><div>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</div></div>
                <div class="lf-inst-step"><span class="lf-inst-num">3</span><div>Tap <strong>Install</strong> to launch LexFlow full-screen with its own home screen icon.</div></div>
            `;
        } else {
            body.innerHTML = `
                <div class="lf-inst-step"><span class="lf-inst-num">1</span><div>Click the <strong>Install</strong> icon in your browser address bar or menu.</div></div>
                <div class="lf-inst-step"><span class="lf-inst-num">2</span><div>Choose <strong>Install LexFlow</strong> to run it in its own standalone window.</div></div>
            `;
        }
        ov.classList.add('open');
    }

    async function handleInstallAppClick() {
        if (isStandaloneApp()) { showToast('LexFlow is already installed as an app!'); return; }
        if (deferredInstallPrompt) {
            try {
                deferredInstallPrompt.prompt();
                const choice = await deferredInstallPrompt.userChoice;
                if (choice && choice.outcome === 'accepted') {
                    deferredInstallPrompt = null;
                    updateInstallButtonsUI();
                    return;
                }
            } catch (err) {}
        }
        openInstallGuideModal();
    }

    function updateInstallButtonsUI() {
        const installed = isStandaloneApp();
        ['lfHeaderInstallAppBtn', 'lfSidebarInstallAppBtn'].forEach((id) => {
            const btn = document.getElementById(id);
            if (btn) btn.style.display = installed ? 'none' : '';
        });
    }

    function injectInstallAppButtons() {
        if (isStandaloneApp()) return;
        const header = document.querySelector('header');
        const leftGroup = header && header.firstElementChild;
        if (leftGroup && !document.getElementById('lfHeaderInstallAppBtn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'lfHeaderInstallAppBtn';
            btn.className = 'glass-control px-2.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5 cursor-pointer';
            btn.innerHTML = `<i class="fa-solid fa-mobile-screen-button text-[11px]"></i><span>Install App</span>`;
            btn.addEventListener('click', handleInstallAppClick);
            leftGroup.appendChild(btn);
        }
        const sidebar = document.getElementById('toolsSidebar');
        const firstCol = sidebar && sidebar.firstElementChild;
        if (firstCol && !document.getElementById('lfSidebarInstallAppBtn')) {
            const sBtn = document.createElement('button');
            sBtn.type = 'button';
            sBtn.id = 'lfSidebarInstallAppBtn';
            sBtn.className = 'glass-control w-full !bg-indigo-600 hover:!bg-indigo-700 text-white text-xs font-bold px-3.5 py-2.5 flex items-center justify-between cursor-pointer shadow-sm';
            sBtn.innerHTML = `<span class="flex items-center space-x-2.5"><i class="fa-solid fa-download w-4 text-center"></i><span>Install LexFlow App</span></span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/20">Android / iOS</span>`;
            sBtn.addEventListener('click', handleInstallAppClick);
            firstCol.appendChild(sBtn);
        }
        updateInstallButtonsUI();
    }
    window.lfInstallApp = handleInstallAppClick;

    // -------------------------------------------------------------------------
    // 12. NATIVE 2-FINGER PINCH-TO-ZOOM ENGINE (ZERO 1-FINGER SCROLL OVERHEAD!)
    //     - Dynamically binds `{ passive: false }` touchmove ONLY during 2-finger pinch
    //     - Independently scales Main Bible Text, Side-by-Side Original, or Tagged LXX
    //     - Re-anchors the verse between your fingers so text never jumps on zoom!
    // -------------------------------------------------------------------------
    let pinchHudTimer = 0;

    function applyPaneZoomScale(target, scale, persist = false) {
        const clamped = Math.round(Math.max(0.75, Math.min(2.0, scale)) * 100) / 100;
        if (target === 'parallel') {
            state.zoomParallel = clamped;
            document.documentElement.style.setProperty('--lf-zoom-parallel', String(clamped));
            if (persist) try { localStorage.setItem('lexflow_tablet_zoom_parallel', String(clamped)); } catch (e) {}
        } else if (target === 'lxx') {
            state.zoomLxx = clamped;
            document.documentElement.style.setProperty('--lf-zoom-lxx', String(clamped));
            if (persist) try { localStorage.setItem('lexflow_tablet_zoom_lxx', String(clamped)); } catch (e) {}
        } else {
            state.zoomMain = clamped;
            document.documentElement.style.setProperty('--lf-zoom-main', String(clamped));
            if (persist) try { localStorage.setItem('lexflow_tablet_zoom_main', String(clamped)); } catch (e) {}
        }
        return clamped;
    }

    function ensurePinchZoomHud() {
        let hud = document.getElementById('lfPinchZoomHud');
        if (hud) return hud;
        hud = document.createElement('div');
        hud.id = 'lfPinchZoomHud';
        hud.innerHTML = `
            <span id="lfPinchZoomHudText">Text · 100%</span>
            <button type="button" id="lfPinchZoomResetBtn" title="Reset text size to 100%">Reset</button>
        `;
        document.body.appendChild(hud);
        hud.querySelector('#lfPinchZoomResetBtn').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const tgt = state.lastPinchTarget || 'main';
            const scroller = getPinchScrollerForTarget(tgt);
            const anchor = findAnchorElementAtY(tgt, window.innerHeight * 0.35);
            const prevTop = anchor ? anchor.getBoundingClientRect().top : null;

            applyPaneZoomScale(tgt, 1.0, true);
            if (scroller && anchor && prevTop !== null) {
                const delta = anchor.getBoundingClientRect().top - prevTop;
                if (Math.abs(delta) > 0.5) scroller.scrollTop += delta;
            }
            if (tgt === 'main' && isFlowModeOn() && typeof window.syncOverlayControls === 'function') {
                requestAnimationFrame(() => window.syncOverlayControls());
            }
            showPinchZoomHud(tgt, 1.0, 1100);
        });
        return hud;
    }

    function showPinchZoomHud(target, scale, autoHideMs = 2200) {
        const hud = ensurePinchZoomHud();
        state.lastPinchTarget = target;
        const pct = Math.round(scale * 100);
        const label = target === 'parallel' ? 'Original' : (target === 'lxx' ? 'LXX' : 'Text');
        const txt = hud.querySelector('#lfPinchZoomHudText');
        const resetBtn = hud.querySelector('#lfPinchZoomResetBtn');
        if (txt) txt.textContent = `${label} · ${pct}%`;
        if (resetBtn) resetBtn.style.display = (pct === 100) ? 'none' : 'inline-block';
        hud.classList.add('visible');

        clearTimeout(pinchHudTimer);
        if (autoHideMs > 0) {
            pinchHudTimer = setTimeout(() => {
                hud.classList.remove('visible');
            }, autoHideMs);
        }
    }

    function getPinchScrollerForTarget(target) {
        if (target === 'parallel') return document.getElementById('parallelOriginalContent');
        if (target === 'lxx') return document.querySelector('#lfLxxDrawer .lf-lxx-body');
        return document.querySelector('main');
    }

    function findAnchorElementAtY(target, clientY) {
        if (target === 'parallel') {
            const content = document.getElementById('parallelOriginalContent');
            if (!content) return null;
            const blocks = content.querySelectorAll('.parallel-verse-block');
            for (let i = 0; i < blocks.length; i++) {
                const r = blocks[i].getBoundingClientRect();
                if (r.bottom >= clientY) return blocks[i];
            }
            return blocks[0] || null;
        }
        if (target === 'lxx') {
            const body = document.querySelector('#lfLxxDrawer .lf-lxx-body');
            if (!body) return null;
            const rows = body.querySelectorAll('.lf-lxx-verse-row');
            for (let i = 0; i < rows.length; i++) {
                const r = rows[i].getBoundingClientRect();
                if (r.bottom >= clientY) return rows[i];
            }
            return rows[0] || null;
        }
        // Main Bible text: O(log N) binary search across #flowEditor.children!
        const ed = document.getElementById('flowEditor');
        if (!ed || !ed.children.length) return null;
        const children = ed.children;
        let lo = 0, hi = children.length - 1, idx = 0;
        while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            if (children[mid].getBoundingClientRect().bottom < clientY) {
                lo = mid + 1;
            } else {
                idx = mid;
                hi = mid - 1;
            }
        }
        return children[idx] || null;
    }

    function detectPinchTarget(t0, t1) {
        const checkEl = (el) => {
            if (!el || !el.closest) return null;
            if (el.closest('#lfLxxDrawer')) return 'lxx';
            if (el.closest('#parallelOriginalPane')) return 'parallel';
            if (el.closest('#flowEditor, main')) return 'main';
            return null;
        };
        const a = checkEl(t0.target);
        if (a) return a;
        const b = checkEl(t1.target);
        if (b) return b;
        const midEl = document.elementFromPoint((t0.clientX + t1.clientX) / 2, (t0.clientY + t1.clientY) / 2);
        return checkEl(midEl);
    }

    function installNativePinchZoomEngine() {
        // Restore any saved zoom scales immediately on startup
        applyPaneZoomScale('main', state.zoomMain, false);
        applyPaneZoomScale('parallel', state.zoomParallel, false);
        applyPaneZoomScale('lxx', state.zoomLxx, false);

        if (!state.isTouch) return;

        let pinchTarget = null;
        let pinchScroller = null;
        let pinchAnchorEl = null;
        let pinchAnchorStartTop = 0;
        let pinchStartDist = 0;
        let pinchStartScale = 1;
        let pinchRaf = 0;
        let pendingScale = 1;

        const onPinchMove = (e) => {
            if (!state.pinchActive || !e.touches || e.touches.length < 2) return;
            e.preventDefault();
            const t0 = e.touches[0], t1 = e.touches[1];
            const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
            if (!pinchStartDist || dist < 10) return;

            const rawScale = pinchStartScale * (dist / pinchStartDist);
            pendingScale = Math.round(Math.max(0.75, Math.min(2.0, rawScale)) * 100) / 100;

            if (!pinchRaf) {
                pinchRaf = requestAnimationFrame(() => {
                    pinchRaf = 0;
                    if (!state.pinchActive || !pinchTarget) return;
                    const applied = applyPaneZoomScale(pinchTarget, pendingScale, false);
                    if (pinchScroller && pinchAnchorEl && pinchAnchorEl.isConnected) {
                        const delta = pinchAnchorEl.getBoundingClientRect().top - pinchAnchorStartTop;
                        if (Math.abs(delta) > 0.5) {
                            pinchScroller.scrollTop += delta;
                        }
                    }
                    showPinchZoomHud(pinchTarget, applied, 0);
                });
            }
        };

        const endPinch = (e) => {
            if (!state.pinchActive) return;
            if (e && e.touches && e.touches.length >= 2) return;

            window.removeEventListener('touchmove', onPinchMove, { capture: true });
            window.removeEventListener('touchend', endPinch, { capture: true });
            window.removeEventListener('touchcancel', endPinch, { capture: true });

            if (pinchRaf) { cancelAnimationFrame(pinchRaf); pinchRaf = 0; }

            const finalTarget = pinchTarget;
            const finalScale = finalTarget === 'parallel'
                ? state.zoomParallel
                : (finalTarget === 'lxx' ? state.zoomLxx : state.zoomMain);

            if (finalTarget) {
                applyPaneZoomScale(finalTarget, finalScale, true);
                showPinchZoomHud(finalTarget, finalScale, 2200);
                if (finalTarget === 'main' && isFlowModeOn() && typeof window.syncOverlayControls === 'function') {
                    requestAnimationFrame(() => window.syncOverlayControls());
                }
            }

            state.pinchActive = false;
            state.pinchUntil = Date.now() + 450;
            pinchTarget = null;
            pinchScroller = null;
            pinchAnchorEl = null;
        };

        // Single passive touchstart listener: ZERO cost during normal 1-finger scrolling!
        document.addEventListener('touchstart', (e) => {
            if (!e.touches || e.touches.length !== 2) return;
            const t0 = e.touches[0], t1 = e.touches[1];
            const target = detectPinchTarget(t0, t1);
            if (!target) return;

            const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
            if (dist < 16) return;

            state.pinchActive = true;
            state.pinchUntil = Date.now() + 800;
            pinchTarget = target;
            pinchScroller = getPinchScrollerForTarget(target);
            pinchStartDist = dist;
            pinchStartScale = target === 'parallel'
                ? state.zoomParallel
                : (target === 'lxx' ? state.zoomLxx : state.zoomMain);

            const midY = (t0.clientY + t1.clientY) / 2;
            pinchAnchorEl = findAnchorElementAtY(target, midY);
            pinchAnchorStartTop = pinchAnchorEl ? pinchAnchorEl.getBoundingClientRect().top : midY;

            // Hide popovers/highlight box cleanly while resizing text
            hideLongPressPopover();
            hideAllHandles();
            const hoverBox = document.getElementById('englishHoverHighlightBox');
            if (hoverBox) hoverBox.style.display = 'none';

            showPinchZoomHud(target, pinchStartScale, 0);

            window.addEventListener('touchmove', onPinchMove, { passive: false, capture: true });
            window.addEventListener('touchend', endPinch, { passive: true, capture: true });
            window.addEventListener('touchcancel', endPinch, { passive: true, capture: true });
        }, { passive: true, capture: true });

        window.lfResetTabletZoom = (target = 'all') => {
            if (target === 'all') {
                applyPaneZoomScale('main', 1, true);
                applyPaneZoomScale('parallel', 1, true);
                applyPaneZoomScale('lxx', 1, true);
            } else {
                applyPaneZoomScale(target, 1, true);
            }
            showToast('Text zoom reset to 100%');
        };
    }


    // -------------------------------------------------------------------------
    // 12C. SELF-CONTAINED SYNTAX RECIPES (44 OT/NT) + MORPHOLOGY ENGINE
    //      Works automatically on BOTH index.html AND beta.html (no HTML edits!)
    // -------------------------------------------------------------------------
    function ensureResponsiveRecipesModalDOM() {
        let modal = document.getElementById('lfBetaRecipesModal');
        if (modal) return modal;
        modal = document.createElement('div');
        modal.id = 'lfBetaRecipesModal';
        modal.className = 'hidden fixed inset-0 z-[650] bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4';
        modal.addEventListener('click', (e) => {
            if (e.target === modal && typeof window.closeBetaSyntaxRecipesMenu === 'function') {
                window.closeBetaSyntaxRecipesMenu();
            }
        });
        modal.innerHTML = `
            <div class="glass-panel w-full sm:max-w-2xl max-h-[90dvh] sm:max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-2xl border-2 border-amber-400 dark:border-amber-600 shadow-2xl overflow-hidden bg-white dark:bg-zinc-900">
                <div class="sm:hidden pt-2 pb-1 flex justify-center bg-gradient-to-r from-amber-50 via-white to-emerald-50 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 shrink-0">
                    <div class="w-11 h-1.5 rounded-full bg-amber-300 dark:bg-zinc-600"></div>
                </div>
                <div class="px-4 sm:px-5 py-3 bg-gradient-to-r from-amber-50/95 via-white/95 to-emerald-50/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-b border-amber-200 dark:border-zinc-700 flex items-center justify-between gap-2 shrink-0">
                    <div class="flex items-center space-x-2.5 min-w-0">
                        <div class="bg-amber-500 text-white p-2 rounded-xl shadow-xs shrink-0">
                            <i class="fa-solid fa-wand-magic-sparkles text-sm"></i>
                        </div>
                        <div class="min-w-0">
                            <h4 class="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white truncate">Greek &amp; Hebrew Syntax Recipes</h4>
                            <p class="text-[11px] text-gray-600 dark:text-gray-300 truncate">Tap any recipe to load &bull; Tap <strong>Run &rarr;</strong> for instant hits</p>
                        </div>
                    </div>
                    <button type="button" onclick="closeBetaSyntaxRecipesMenu()" class="w-9 h-9 rounded-xl bg-gray-100 dark:bg-zinc-800 hover:bg-red-500 hover:text-white text-gray-600 dark:text-gray-300 font-bold text-lg flex items-center justify-center shrink-0 cursor-pointer transition" title="Close Recipes (Esc)">&times;</button>
                </div>
                <div class="px-4 sm:px-5 py-2.5 bg-white/95 dark:bg-zinc-900/95 border-b border-gray-200/80 dark:border-zinc-800 space-y-2 shrink-0">
                    <div class="flex flex-wrap items-center justify-between gap-1.5">
                        <div id="lfBetaRecipesSectionTabs" class="flex items-center flex-wrap gap-1.5"></div>
                        <div id="lfBetaRecipesLangTabs" class="flex items-center gap-1"></div>
                    </div>
                    <div class="relative">
                        <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-gray-400 text-xs"></i>
                        <input type="text" id="lfBetaRecipesFilterInput" oninput="setBetaRecipesSearchFilter(this.value)" placeholder="Filter 44 recipes (e.g. Keep On, Colwell, Periphrastic, Weqatal, Hiphil, Sharp)..." class="select-text w-full pl-8 pr-8 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white outline-none focus:border-amber-500">
                        <button type="button" onclick="const i=document.getElementById('lfBetaRecipesFilterInput'); if(i){ i.value=''; setBetaRecipesSearchFilter(''); i.focus(); }" class="absolute right-2.5 top-1.5 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-red-500 text-sm font-bold cursor-pointer">&times;</button>
                    </div>
                </div>
                <div id="lfBetaRecipesList" class="flex-1 p-3.5 sm:p-4 space-y-2.5 overflow-y-auto custom-scrollbar bg-gray-50/75 dark:bg-zinc-950/60" style="-webkit-overflow-scrolling: touch;"></div>
            </div>
        `;
        document.body.appendChild(modal);
        return modal;
    }

    function installSelfContainedSyntaxRecipesEngine() {
        ensureResponsiveRecipesModalDOM();
        // If beta.html already installed the Syntax Recipes engine, keep it and just ensure UI buttons exist!
        if (typeof window.openBetaSyntaxRecipesModal === 'function') {
            injectSyntaxRecipesButtonsEverywhere();
            return;
        }
        if (window.__lfTabletSyntaxEngineInstalled) {
            injectSyntaxRecipesButtonsEverywhere();
            return;
        }
        window.__lfTabletSyntaxEngineInstalled = true;

        const escapeHtmlText = typeof window.escapeHtmlText === 'function'
            ? window.escapeHtmlText
            : function (str) {
                return String(str == null ? '' : str)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            };

        /* =====================================================================
           1. HEBREW (MorphHB) & GREEK (MorphGNT) ADVANCED MORPHOLOGY UPGRADES
           ===================================================================== */
        const HEBREW_STEM_TAGS = ['Qal', 'Niphal', 'Piel', 'Pual', 'Hiphil', 'Hophal', 'Hithpael', 'Polel', 'Poal'];
        const GREEK_VOICE_TAGS = ['Active', 'Middle', 'Passive'];
        const GREEK_CASE_TAGS = ['Nominative', 'Genitive', 'Dative', 'Accusative', 'Vocative'];
        const GENDER_TAGS = ['Masculine', 'Feminine', 'Neuter'];
        const NUMBER_TAGS = ['Singular', 'Plural', 'Dual'];

        const HEBREW_SKIP_PARTICLES = new Set(['את', 'לא', 'אל', 'גם', 'נא', 'כי']);
        const HEBREW_SKIP_STRONGS = new Set(['H853', 'H3808', 'H408', 'H4994', 'H1571']);
        const GREEK_SKIP_PARTICLES = new Set(['δε', 'γαρ', 'ουν', 'μεν', 'τε', 'γε', 'δη']);

        window.decodeHebrewMorphProfile = function decodeHebrewMorphProfile(morphCode, surface = '', lemma = '', strongs = '', gloss = '') {
            const tags = new Set();
            let pos = '';
            let mood = '';
            let stem = '';
            let caseState = '';
            let gender = '';
            let number = '';
            let person = '';

            // 1. Parse OpenScriptures MorphHB code accurately (handles prefixes AND suffixes like "HC/Vqw3ms/Sp3ms", "HVpi1cs/Sp2ms", "HR/Vqc/Sp3ms")
            const rawMorph = String(morphCode || '').replace(/^[HA]/, '');
            const segments = rawMorph.split('/').filter(Boolean);

            const prefixSegs = [];
            const suffixSegs = [];
            let mainSeg = '';

            for (let i = 0; i < segments.length; i++) {
                const seg = segments[i];
                if (seg.startsWith('S')) {
                    suffixSegs.push(seg);
                } else if (!mainSeg && i < segments.length - 1 && (/^[CR]/.test(seg) || /^T[dir]/.test(seg))) {
                    // Prefix segment before main content word (e.g. HC/, HR/, HTd/, HR/Td/)
                    const restHasCore = segments.slice(i + 1).some(s => !s.startsWith('S'));
                    if (restHasCore) {
                        prefixSegs.push(seg);
                    } else {
                        mainSeg = seg;
                    }
                } else if (!mainSeg) {
                    mainSeg = seg;
                } else {
                    // Rare multi-stem segment: prefer V/N/A over particle
                    if (/^[VNA]/.test(seg) && !/^[VNA]/.test(mainSeg)) {
                        prefixSegs.push(mainSeg);
                        mainSeg = seg;
                    }
                }
            }
            if (!mainSeg && segments.length > 0) {
                mainSeg = segments.find(s => !s.startsWith('S')) || segments[0];
            }

            let hasArticlePrefix = false;
            prefixSegs.forEach(seg => {
                if (seg.startsWith('R')) {
                    tags.add('Preposition');
                    tags.add('Prep Prefix');
                    tags.add('Dative');
                }
                if (seg.startsWith('Td')) {
                    tags.add('Article');
                    tags.add('Articular');
                    tags.add('Particle');
                    hasArticlePrefix = true;
                }
                if (seg.startsWith('C')) {
                    tags.add('Conjunction');
                    tags.add('Vav Prefix');
                }
                if (seg.startsWith('T') && !seg.startsWith('Td')) {
                    tags.add('Particle');
                }
            });

            if (suffixSegs.length > 0) {
                tags.add('Has Suffix');
            }

            if (mainSeg) {
                const pChar = mainSeg[0];
                if (pChar === 'V') {
                    pos = 'Verb';
                    tags.add('Verb');
                    const stemChar = mainSeg[1] || '';
                    const conjChar = mainSeg[2] || '';
                    const stemMap = {
                        'q': 'Qal', 'N': 'Niphal', 'p': 'Piel', 'P': 'Pual',
                        'h': 'Hiphil', 'H': 'Hophal', 't': 'Hithpael', 'o': 'Polel',
                        'O': 'Poal', 'M': 'Poal', 'r': 'Hithpael', 'l': 'Piel', 'L': 'Pual',
                        'K': 'Hophal', 'Q': 'Qal'
                    };
                    if (stemMap[stemChar]) {
                        stem = stemMap[stemChar];
                        tags.add(stem);
                        if (stem === 'Qal' || stem === 'Piel' || stem === 'Hiphil') tags.add('Active');
                        if (stem === 'Niphal' || stem === 'Pual' || stem === 'Hophal' || stem === 'Poal') tags.add('Passive');
                        if (stem === 'Hithpael') tags.add('Middle');
                    }

                    if (conjChar === 'p') {
                        mood = 'Perfect';
                        tags.add('Perfect'); tags.add('Indicative'); tags.add('Finite Verb');
                    } else if (conjChar === 'q') {
                        mood = 'Weqatal';
                        tags.add('Weqatal'); tags.add('Perfect'); tags.add('Indicative'); tags.add('Finite Verb');
                    } else if (conjChar === 'i') {
                        mood = 'Imperfect';
                        tags.add('Imperfect'); tags.add('Indicative'); tags.add('Finite Verb');
                    } else if (conjChar === 'w') {
                        mood = 'Wayyiqtol';
                        tags.add('Wayyiqtol'); tags.add('Imperfect'); tags.add('Indicative'); tags.add('Finite Verb');
                    } else if (conjChar === 'v') {
                        mood = 'Imperative';
                        tags.add('Imperative'); tags.add('Finite Verb');
                    } else if (conjChar === 'j') {
                        mood = 'Jussive';
                        tags.add('Jussive'); tags.add('Subjunctive'); tags.add('Finite Verb');
                    } else if (conjChar === 'h') {
                        mood = 'Cohortative';
                        tags.add('Cohortative'); tags.add('Subjunctive'); tags.add('Finite Verb');
                    } else if (conjChar === 'a') {
                        mood = 'Infinitive Absolute';
                        tags.add('Infinitive Absolute'); tags.add('Infinitive');
                    } else if (conjChar === 'c') {
                        mood = 'Infinitive Construct';
                        tags.add('Infinitive Construct'); tags.add('Infinitive');
                    } else if (conjChar === 'r') {
                        mood = 'Participle';
                        tags.add('Participle'); tags.add('Active Participle'); tags.add('Active');
                        if (!hasArticlePrefix) tags.add('Anarthrous');
                    } else if (conjChar === 's') {
                        mood = 'Participle';
                        tags.add('Participle'); tags.add('Passive Participle'); tags.add('Passive');
                        if (!hasArticlePrefix) tags.add('Anarthrous');
                    }

                    const rest = mainSeg.slice(3);
                    if (rest.includes('1')) { person = '1st Person'; tags.add('1st Person'); }
                    if (rest.includes('2')) { person = '2nd Person'; tags.add('2nd Person'); }
                    if (rest.includes('3')) { person = '3rd Person'; tags.add('3rd Person'); }
                    if (rest.includes('m')) { gender = 'Masculine'; tags.add('Masculine'); }
                    if (rest.includes('f')) { gender = 'Feminine'; tags.add('Feminine'); }
                    if (rest.includes('s')) { number = 'Singular'; tags.add('Singular'); }
                    if (rest.includes('p')) { number = 'Plural'; tags.add('Plural'); }
                    if (rest.endsWith('c')) { caseState = 'Construct'; tags.add('Construct'); tags.add('Genitive'); }
                    else if (rest.endsWith('a')) { caseState = 'Absolute'; tags.add('Absolute'); tags.add('Nominative'); }
                } else if (pChar === 'N') {
                    pos = 'Noun';
                    tags.add('Noun');
                    if (mainSeg[1] === 'p') tags.add('Proper Noun');
                    if (!hasArticlePrefix) tags.add('Anarthrous');
                    const rest = mainSeg.slice(2);
                    if (rest.includes('m')) { gender = 'Masculine'; tags.add('Masculine'); }
                    if (rest.includes('f')) { gender = 'Feminine'; tags.add('Feminine'); }
                    if (rest.includes('s')) { number = 'Singular'; tags.add('Singular'); }
                    if (rest.includes('p')) { number = 'Plural'; tags.add('Plural'); }
                    if (rest.includes('d')) { number = 'Dual'; tags.add('Dual'); }
                    if (rest.includes('c')) { caseState = 'Construct'; tags.add('Construct'); tags.add('Genitive'); }
                    if (rest.includes('a')) { caseState = 'Absolute'; tags.add('Absolute'); tags.add('Nominative'); }
                } else if (pChar === 'A') {
                    pos = 'Adjective';
                    tags.add('Adjective');
                    if (!hasArticlePrefix) tags.add('Anarthrous');
                    const rest = mainSeg.slice(2);
                    if (rest.includes('m')) { gender = 'Masculine'; tags.add('Masculine'); }
                    if (rest.includes('f')) { gender = 'Feminine'; tags.add('Feminine'); }
                    if (rest.includes('s')) { number = 'Singular'; tags.add('Singular'); }
                    if (rest.includes('p')) { number = 'Plural'; tags.add('Plural'); }
                    if (rest.includes('c')) { caseState = 'Construct'; tags.add('Construct'); tags.add('Genitive'); }
                    if (rest.includes('a')) { caseState = 'Absolute'; tags.add('Absolute'); }
                } else if (pChar === 'P') {
                    pos = 'Pronoun'; tags.add('Pronoun');
                } else if (pChar === 'R') {
                    pos = 'Preposition'; tags.add('Preposition');
                } else if (pChar === 'D') {
                    pos = 'Adverb'; tags.add('Adverb');
                } else if (pChar === 'C') {
                    pos = 'Conjunction'; tags.add('Conjunction');
                } else if (pChar === 'T') {
                    pos = mainSeg[1] === 'd' ? 'Article' : 'Particle';
                    tags.add('Particle');
                    if (mainSeg[1] === 'd') { tags.add('Article'); tags.add('Articular'); }
                }
            }

            // Fallback heuristic if morphCode was absent
            if (!pos) {
                const cons = typeof normalizeHebrewConsonants === 'function' ? normalizeHebrewConsonants(surface || lemma) : '';
                const gLower = (gloss || '').toLowerCase();
                if (/\bto\s+[a-z]+/i.test(gLower)) {
                    pos = 'Verb';
                    tags.add('Verb');
                    tags.add('Finite Verb');
                    if (cons.startsWith('ו') && (surface || '').includes('ַ')) {
                        mood = 'Wayyiqtol';
                        tags.add('Wayyiqtol'); tags.add('Imperfect'); tags.add('Indicative');
                    } else if (cons.startsWith('ה') && cons.length >= 4) {
                        stem = 'Hiphil'; tags.add('Hiphil');
                    } else {
                        stem = 'Qal'; tags.add('Qal'); tags.add('Active');
                    }
                } else {
                    pos = 'Noun'; tags.add('Noun');
                    if (!hasArticlePrefix) tags.add('Anarthrous');
                }
                if (cons.endsWith('ים')) { gender = 'Masculine'; number = 'Plural'; tags.add('Masculine'); tags.add('Plural'); }
                else if (cons.endsWith('ות')) { gender = 'Feminine'; number = 'Plural'; tags.add('Feminine'); tags.add('Plural'); }
                else if (cons.endsWith('ה') || cons.endsWith('ת')) { gender = 'Feminine'; number = 'Singular'; tags.add('Feminine'); tags.add('Singular'); }
                else { gender = 'Masculine'; number = 'Singular'; tags.add('Masculine'); tags.add('Singular'); }
            }

            const extras = [];
            if (prefixSegs.length) extras.push(prefixSegs.map(p => p.startsWith('C') ? 'Conj+' : (p.startsWith('R') ? 'Prep+' : (p.startsWith('Td') ? 'Art+' : ''))).join(''));
            if (suffixSegs.length) extras.push('+Suffix');
            const summaryParts = [pos, stem, mood, caseState, gender, number, person, extras.filter(Boolean).join('')].filter(Boolean);
            return {
                pos,
                mood,
                stem,
                voice: stem,
                caseState,
                gender,
                number,
                person,
                tags: Array.from(tags),
                summary: summaryParts.join(', ') || 'Hebrew Word'
            };
        };

        const origAnalyzeGreek = window.analyzeGreekTokenMorphology;
        window.analyzeGreekTokenMorphology = function analyzeGreekTokenMorphology(surface = '', lemma = '', strongs = '', gloss = '', morphHint = '') {
            if (morphHint && morphHint.includes(':')) {
                const [posCode, parseCode] = morphHint.split(':');
                const tags = new Set();
                let pos = '', mood = '', voice = '', tense = '', caseState = '', gender = '', number = '', person = '';

                if (posCode === 'V-') { pos = 'Verb'; tags.add('Verb'); }
                else if (posCode === 'N-') { pos = 'Noun'; tags.add('Noun'); }
                else if (posCode === 'A-') { pos = 'Adjective'; tags.add('Adjective'); }
                else if (posCode === 'RA') { pos = 'Article'; tags.add('Article'); tags.add('Particle'); }
                else if (posCode && posCode.startsWith('R')) { pos = 'Pronoun'; tags.add('Pronoun'); }
                else if (posCode === 'P-') { pos = 'Preposition'; tags.add('Preposition'); }
                else if (posCode === 'C-') { pos = 'Conjunction'; tags.add('Conjunction'); }
                else if (posCode === 'D-') { pos = 'Adverb'; tags.add('Adverb'); }
                else if (posCode === 'I-') { pos = 'Exclamation'; tags.add('Exclamation'); tags.add('Particle'); }
                else { pos = 'Particle'; tags.add('Particle'); }

                if (parseCode && parseCode.length >= 7) {
                    const [pChar, tChar, vChar, mChar, cChar, nChar, gChar] = parseCode;

                    if (pChar === '1') { person = '1st Person'; tags.add('1st Person'); }
                    else if (pChar === '2') { person = '2nd Person'; tags.add('2nd Person'); }
                    else if (pChar === '3') { person = '3rd Person'; tags.add('3rd Person'); }

                    if (tChar === 'P') { tense = 'Present'; tags.add('Present'); }
                    else if (tChar === 'I') { tense = 'Imperfect'; tags.add('Imperfect'); }
                    else if (tChar === 'F') { tense = 'Future'; tags.add('Future'); }
                    else if (tChar === 'A') { tense = 'Aorist'; tags.add('Aorist'); }
                    else if (tChar === 'X') { tense = 'Perfect'; tags.add('Perfect'); }
                    else if (tChar === 'Y') { tense = 'Pluperfect'; tags.add('Pluperfect'); tags.add('Perfect'); }

                    if (vChar === 'A') { voice = 'Active'; tags.add('Active'); }
                    else if (vChar === 'M') { voice = 'Middle'; tags.add('Middle'); }
                    else if (vChar === 'P') { voice = 'Passive'; tags.add('Passive'); }

                    if (mChar === 'I') { mood = 'Indicative'; tags.add('Indicative'); tags.add('Verb'); tags.add('Finite Verb'); }
                    else if (mChar === 'D') { mood = 'Imperative'; tags.add('Imperative'); tags.add('Verb'); tags.add('Finite Verb'); }
                    else if (mChar === 'S') { mood = 'Subjunctive'; tags.add('Subjunctive'); tags.add('Verb'); tags.add('Finite Verb'); }
                    else if (mChar === 'O') { mood = 'Optative'; tags.add('Optative'); tags.add('Verb'); tags.add('Finite Verb'); }
                    else if (mChar === 'N') { mood = 'Infinitive'; tags.add('Infinitive'); tags.add('Verb'); }
                    else if (mChar === 'P') { mood = 'Participle'; tags.add('Participle'); tags.add('Verb'); }

                    if (cChar === 'N') { caseState = 'Nominative'; tags.add('Nominative'); }
                    else if (cChar === 'G') { caseState = 'Genitive'; tags.add('Genitive'); }
                    else if (cChar === 'D') { caseState = 'Dative'; tags.add('Dative'); }
                    else if (cChar === 'A') { caseState = 'Accusative'; tags.add('Accusative'); }
                    else if (cChar === 'V') { caseState = 'Vocative'; tags.add('Vocative'); }

                    if (nChar === 'S') { number = 'Singular'; tags.add('Singular'); }
                    else if (nChar === 'P') { number = 'Plural'; tags.add('Plural'); }

                    if (gChar === 'M') { gender = 'Masculine'; tags.add('Masculine'); }
                    else if (gChar === 'F') { gender = 'Feminine'; tags.add('Feminine'); }
                    else if (gChar === 'N') { gender = 'Neuter'; tags.add('Neuter'); }
                }

                const summaryParts = [pos, tense, voice, mood, caseState, gender, number, person].filter(Boolean);
                return {
                    pos, tense, mood, voice, stem: '', caseState, gender, number, person,
                    tags: Array.from(tags),
                    summary: summaryParts.join(', ') || 'Greek Word'
                };
            }
            const res = typeof origAnalyzeGreek === 'function'
                ? origAnalyzeGreek(surface, lemma, strongs, gloss, morphHint)
                : { pos: 'Word', tags: [], summary: 'Greek Word' };
            if (res && Array.isArray(res.tags)) {
                if (res.tags.includes('Verb') && !res.tags.includes('Infinitive') && !res.tags.includes('Participle') && !res.tags.includes('Finite Verb')) {
                    res.tags.push('Finite Verb');
                }
            }
            return res;
        };

        const origEnrichRoles = window.enrichVerseTokensWithSyntacticRoles;
        window.enrichVerseTokensWithSyntacticRoles = function enrichVerseTokensWithSyntacticRoles(analyzedTokens, isOt) {
            if (typeof origEnrichRoles === 'function') origEnrichRoles(analyzedTokens, isOt);
            if (!Array.isArray(analyzedTokens) || analyzedTokens.length === 0) return;

            if (!isOt) {
                // Greek NT: Detect Articular vs. Anarthrous on every Noun, Adjective & Participle
                const shareTag = (aTags, bTags, list) => {
                    const aHit = list.find(t => aTags.includes(t));
                    const bHit = list.find(t => bTags.includes(t));
                    if (!aHit || !bHit) return true;
                    return aHit === bHit;
                };
                for (let i = 0; i < analyzedTokens.length; i++) {
                    const tok = analyzedTokens[i];
                    const tTags = tok.tags || [];
                    const isCandidate = tTags.includes('Noun') || tTags.includes('Adjective') || tTags.includes('Participle');
                    if (!isCandidate) continue;
                    let foundArt = false;
                    // Look back up to 2 tokens (allowing 1 intervening postpositive or attributive modifier)
                    for (let back = 1; back <= 2 && i - back >= 0; back++) {
                        const prev = analyzedTokens[i - back];
                        const pTags = prev.tags || [];
                        if (pTags.includes('Article')) {
                            if (
                                shareTag(pTags, tTags, GREEK_CASE_TAGS) &&
                                shareTag(pTags, tTags, NUMBER_TAGS) &&
                                shareTag(pTags, tTags, GENDER_TAGS)
                            ) {
                                foundArt = true;
                                break;
                            }
                        } else if (back === 1) {
                            const nl = (prev.normLemma || prev.norm || '').toLowerCase();
                            const canBridge = GREEK_SKIP_PARTICLES.has(nl) || pTags.includes('Adjective') || pTags.includes('Adverb');
                            if (!canBridge) break;
                        }
                    }
                    if (foundArt) {
                        if (!tTags.includes('Articular')) tTags.push('Articular');
                    } else {
                        if (!tTags.includes('Anarthrous')) tTags.push('Anarthrous');
                    }
                }
            }
        };

        /* =====================================================================
           2. EXPAND SUB-CATEGORY CATALOG & TAG ALIASES (CORE + ADVANCED)
           ===================================================================== */
        if (typeof elementSubCategoryCatalog !== 'undefined') {
            // Add Article element
            elementSubCategoryCatalog['Article'] = {
                title: 'Definite Article Sub-Categories (Greek ὁ/ἡ/τό · Hebrew הַ)',
                defaultPosTag: 'Article',
                groups: [
                    {
                        groupTitle: 'Case (Greek NT)',
                        items: [
                            { tag: 'Nominative', label: 'Nominative (ὁ / ἡ / τό)' },
                            { tag: 'Genitive', label: 'Genitive (τοῦ / τῆς / τῶν)' },
                            { tag: 'Dative', label: 'Dative (τῷ / τῇ / τοῖς)' },
                            { tag: 'Accusative', label: 'Accusative (τόν / τήν / τούς)' }
                        ]
                    },
                    {
                        groupTitle: 'Gender & Number',
                        items: [
                            { tag: 'Masculine', label: 'Masculine' },
                            { tag: 'Feminine', label: 'Feminine' },
                            { tag: 'Neuter', label: 'Neuter' },
                            { tag: 'Singular', label: 'Singular' },
                            { tag: 'Plural', label: 'Plural' }
                        ]
                    }
                ]
            };

            // Upgrade Verb groups with Infinitive Absolute / Infinitive Construct / Wayyiqtol / Weqatal / Finite Verb / Prefixes & Suffixes
            if (elementSubCategoryCatalog['Verb']) {
                elementSubCategoryCatalog['Verb'].groups.push({
                    groupTitle: 'Advanced Hebrew & Greek Syntax Tags (Infinitive Abs/Const, Finite, Narrative & Prefixes)',
                    items: [
                        { tag: 'Infinitive Absolute', label: 'Hebrew Infinitive Absolute ("Surely...")' },
                        { tag: 'Infinitive Construct', label: 'Hebrew Infinitive Construct ("To / When...")' },
                        { tag: 'Finite Verb', label: 'Any Finite Verb (Excludes Infinitives & Participles)' },
                        { tag: 'Wayyiqtol', label: 'Hebrew Wayyiqtol (Vav-Consecutive Narrative)' },
                        { tag: 'Weqatal', label: 'Hebrew Weqatal (Vav-Consecutive Perfect)' },
                        { tag: 'Prep Prefix', label: 'Hebrew Preposition Prefix (בְּ / לְ / כְּ / מִן)' },
                        { tag: 'Vav Prefix', label: 'Hebrew Vav Conjunction Prefix (וְ)' },
                        { tag: 'Has Suffix', label: 'Hebrew Pronominal Suffix Attached' }
                    ]
                });
            }

            // Upgrade Noun groups with Articular / Anarthrous / Proper Noun / Prefixes & Suffixes
            if (elementSubCategoryCatalog['Noun']) {
                elementSubCategoryCatalog['Noun'].groups.push({
                    groupTitle: 'Definiteness & Hebrew Affixes (Granville Sharp / Construct & Suffixes)',
                    items: [
                        { tag: 'Articular', label: 'Articular (Has Definite Article)' },
                        { tag: 'Anarthrous', label: 'Anarthrous (No Definite Article)' },
                        { tag: 'Proper Noun', label: 'Proper Noun (Hebrew Name / Place)' },
                        { tag: 'Prep Prefix', label: 'Hebrew Preposition Prefix (בְּ / לְ / כְּ / מִן)' },
                        { tag: 'Vav Prefix', label: 'Hebrew Vav Conjunction Prefix (וְ — Disjunctive Clauses)' },
                        { tag: 'Has Suffix', label: 'Hebrew Pronominal Suffix Attached' }
                    ]
                });
            }

            // Upgrade Participle groups with Articular / Anarthrous / Active & Passive Participle
            if (elementSubCategoryCatalog['Participle']) {
                elementSubCategoryCatalog['Participle'].groups.push({
                    groupTitle: 'Definiteness & Hebrew Participle Voice',
                    items: [
                        { tag: 'Articular', label: 'Articular Participle (Has Article — "The one who...")' },
                        { tag: 'Anarthrous', label: 'Anarthrous Participle (No Article — Adverbial/Circumstantial)' },
                        { tag: 'Active Participle', label: 'Hebrew Active Participle' },
                        { tag: 'Passive Participle', label: 'Hebrew Passive Participle' }
                    ]
                });
            }

            // Upgrade Adjective groups with Articular / Anarthrous
            if (elementSubCategoryCatalog['Adjective']) {
                elementSubCategoryCatalog['Adjective'].groups.push({
                    groupTitle: 'Definiteness',
                    items: [
                        { tag: 'Articular', label: 'Articular (Has Article)' },
                        { tag: 'Anarthrous', label: 'Anarthrous (No Article)' }
                    ]
                });
            }
        }

        const extraTagAliases = {
            'infinitive_absolute': 'Infinitive Absolute', 'inf_abs': 'Infinitive Absolute', 'infabs': 'Infinitive Absolute', 'infinitiveabs': 'Infinitive Absolute',
            'infinitive_construct': 'Infinitive Construct', 'inf_const': 'Infinitive Construct', 'inf_cst': 'Infinitive Construct', 'infcst': 'Infinitive Construct',
            'finite_verb': 'Finite Verb', 'finite': 'Finite Verb',
            'wayyiqtol': 'Wayyiqtol', 'waw_consecutive': 'Wayyiqtol', 'vav_consecutive': 'Wayyiqtol',
            'weqatal': 'Weqatal',
            'jussive': 'Jussive', 'cohortative': 'Cohortative',
            'optative': 'Optative', 'pluperfect': 'Pluperfect',
            'neuter': 'Neuter', 'masculine': 'Masculine', 'feminine': 'Feminine',
            'singular': 'Singular', 'plural': 'Plural', 'dual': 'Dual',
            'particle': 'Particle', 'article': 'Article',
            '1st_person': '1st Person', '2nd_person': '2nd Person', '3rd_person': '3rd Person',
            'articular': 'Articular', 'has_article': 'Articular',
            'anarthrous': 'Anarthrous', 'no_article': 'Anarthrous',
            'prep_prefix': 'Prep Prefix', 'vav_prefix': 'Vav Prefix', 'has_suffix': 'Has Suffix', 'suffix': 'Has Suffix',
            'active_participle': 'Active Participle', 'passive_participle': 'Passive Participle',
            'proper_noun': 'Proper Noun', 'polel': 'Polel', 'poal': 'Poal'
        };
        if (typeof constructRoleAndTagAliasMap !== 'undefined') {
            Object.assign(constructRoleAndTagAliasMap, extraTagAliases);
        }
        if (typeof strictMorphKeywordMap !== 'undefined') {
            Object.assign(strictMorphKeywordMap, extraTagAliases);
        }

        /* =====================================================================
           3. SIMPLIFIED PLAIN-ENGLISH SCHEMA SYNTAX + ADJACENT (NEXT) SUPPORT
           ===================================================================== */
        const origParseCustomSchema = window.parseCustomSearchSchema;
        const origEvalSingleClause = window.evaluateSingleClauseOnTokens;

        function preprocessPlainEnglishSchema(rawQuery) {
            let q = String(rawQuery || '').trim();
            if (!q) return q;
            // Preserve quoted phrases while normalizing plain-English operators outside quotes
            const quotedParts = [];
            q = q.replace(/"[^"]*"/g, (m) => {
                quotedParts.push(m);
                return `__QPHRASE_${quotedParts.length - 1}__`;
            });

            // Plain-English positional keywords: FIRST word -> &word, LAST word -> word&
            q = q.replace(/\bFIRST\s+([^\s()]+)/gi, '&$1');
            q = q.replace(/\bLAST\s+([^\s()]+)/gi, '$1&');

            // Plain-English proximity: word1 WITHIN 3 word2 -> word1 3-word2
            q = q.replace(/([^\s()]+)\s+\bWITHIN\s+(\d+)\s+(?:WORDS?\s+)?([^\s()]+)/gi, '$1 $2-$3');

            // Plain-English ordered before: word1 BEFORE word2 -> word1-word2
            q = q.replace(/([^\s()]+)\s+\bBEFORE\s+([^\s()]+)/gi, '$1-$2');

            // Plain-English adjacent: word1 NEXT word2 -> word1>>word2 (handled as ORDERED_ADJ below)
            q = q.replace(/([^\s()]+)\s+\bNEXT\s+([^\s()]+)/gi, '$1>>$2');

            // Plain-English XOR: word1 XOR word2 -> word1.word2
            q = q.replace(/([^\s()]+)\s+\bXOR\s+([^\s()]+)/gi, '$1.$2');

            // Plain-English OR inside parentheses: (love OR hope OR peace) -> (love, hope, peace)
            q = q.replace(/\(([^)]+)\)/g, (m, inner) => '(' + inner.replace(/\s+\bOR\b\s+/gi, ', ') + ')');

            // Plain-English OR outside parentheses: love OR hope -> (love, hope)
            q = q.replace(/([^\s(),]+(?:\s+\bOR\b\s+[^\s(),]+)+)/gi, (m) => {
                const items = m.split(/\s+\bOR\b\s+/i).map(s => s.trim()).filter(Boolean);
                return items.length >= 2 ? `(${items.join(', ')})` : m;
            });

            // Plain-English AND -> space
            q = q.replace(/\s+\bAND\b\s+/gi, ' ');

            // Restore quoted phrases
            q = q.replace(/__QPHRASE_(\d+)__/g, (_, idx) => quotedParts[parseInt(idx, 10)] || '');
            return q.trim();
        }

        window.parseCustomSearchSchema = function parseCustomSearchSchema(rawQuery) {
            const converted = preprocessPlainEnglishSchema(rawQuery);
            const clauses = [];
            // Extract `word1>>word2` adjacent pairs first
            const remainingTokens = [];
            const adjRegex = /([^\s()]+>>[^\s()]+)/g;
            let lastPos = 0, m;
            while ((m = adjRegex.exec(converted)) !== null) {
                if (m.index > lastPos) remainingTokens.push(converted.slice(lastPos, m.index));
                const seq = m[1].split('>>').map(s => s.trim()).filter(Boolean);
                if (seq.length >= 2) {
                    clauses.push({ type: 'ORDERED_ADJ', words: seq });
                }
                lastPos = m.index + m[0].length;
            }
            if (lastPos < converted.length) remainingTokens.push(converted.slice(lastPos));
            const restStr = remainingTokens.join(' ').trim();
            if (restStr && typeof origParseCustomSchema === 'function') {
                clauses.push(...origParseCustomSchema(restStr));
            }
            return clauses;
        };

        window.evaluateSingleClauseOnTokens = function evaluateSingleClauseOnTokens(clause, unitTokens) {
            if (clause && clause.type === 'ORDERED_ADJ') {
                const words = clause.words || [];
                const len = unitTokens.length;
                if (words.length < 2 || len < words.length) return { matched: false, matchedIndices: [] };
                const matchedSet = new Set();
                for (let start = 0; start <= len - words.length; start++) {
                    let ok = true;
                    for (let k = 0; k < words.length; k++) {
                        if (!matchUnitTokenAgainstPattern(words[k], unitTokens[start + k], start + k, len)) {
                            ok = false;
                            break;
                        }
                    }
                    if (ok) {
                        for (let k = 0; k < words.length; k++) matchedSet.add(start + k);
                    }
                }
                return { matched: matchedSet.size > 0, matchedIndices: Array.from(matchedSet) };
            }
            return typeof origEvalSingleClause === 'function'
                ? origEvalSingleClause(clause, unitTokens)
                : { matched: false, matchedIndices: [] };
        };

        /* =====================================================================
           4. UPGRADED CONSTRUCT CHAIN FORMAT, CONNECTOR POPOVER & EVALUATOR
              (Adjacent NEXT, Ordered Within N, Same Root, Same Stem, Agree, NOT)
           ===================================================================== */
        function normalizeBetaNode(node, idx) {
            const out = Object.assign({
                elemType: 'Word',
                connector: 'AND',
                maxDist: 3,
                sameRoot: false,
                sameStem: false,
                agreeMorph: false,
                skipParticle: false,
                wordsList: [],
                currentWordInput: '',
                subTags: []
            }, node || {});
            // Upgrade legacy PROX_3 / PROX_5
            if (out.connector === 'PROX_3') { out.connector = 'PROX'; out.maxDist = 3; }
            else if (out.connector === 'PROX_5') { out.connector = 'PROX'; out.maxDist = 5; }
            if (idx === 0) {
                out.connector = 'AND';
                out.sameRoot = false;
                out.sameStem = false;
                out.agreeMorph = false;
                out.skipParticle = false;
            }
            return out;
        }

        function formatConnectorPillLabel(node) {
            const n = normalizeBetaNode(node, 1);
            let main = '+ ANY ORDER';
            if (n.connector === 'BEFORE') main = '→ BEFORE';
            else if (n.connector === 'NEXT') main = '→ NEXT WORD';
            else if (n.connector === 'ORD_PROX') main = `→ WITHIN ${n.maxDist || 3}`;
            else if (n.connector === 'PROX') main = `↔ WITHIN ${n.maxDist || 3}`;
            else if (n.connector === 'NOT_NEXT') main = '✕ NOT NEXT';

            const badges = [];
            if (n.sameRoot) badges.push('Same Root');
            if (n.sameStem) badges.push('Same Stem');
            if (n.agreeMorph) badges.push('Agree');
            if (n.skipParticle && (n.connector === 'NEXT' || n.connector === 'NOT_NEXT')) badges.push('±Part');

            return { main, badges };
        }

        function serializeConnectorToken(node) {
            const n = normalizeBetaNode(node, 1);
            const mods = [];
            if (n.sameRoot) mods.push('SameRoot');
            if (n.sameStem) mods.push('SameStem');
            if (n.agreeMorph) mods.push('Agree');
            if (n.skipParticle) mods.push('SkipParticle');
            const modStr = mods.length ? `(${mods.join(',')})` : '';

            if (n.connector === 'NEXT') return `NEXT${modStr}`;
            if (n.connector === 'BEFORE') return `BEFORE${modStr}`;
            if (n.connector === 'ORD_PROX') return `BEFORE_WITHIN_${n.maxDist || 3}${modStr}`;
            if (n.connector === 'PROX') return `WITHIN_${n.maxDist || 3}${modStr}`;
            if (n.connector === 'NOT_NEXT') return `NOT_NEXT${modStr}`;
            return mods.length ? `AND${modStr}` : 'AND';
        }

        window.hasConstructChainSyntax = function hasConstructChainSyntax(rawQuery) {
            const q = String(rawQuery || '');
            return /@\[[^\]]+\]/.test(q) || /\[[A-Za-z][^\]\[]*\]/.test(q);
        };

        window.syncDragDropCanvasToSearchInput = function syncDragDropCanvasToSearchInput() {
            const inp = document.getElementById('grammarSearchInput');
            if (!inp) return;
            if (!Array.isArray(dragDropCanvasNodes) || dragDropCanvasNodes.length === 0) return;

            const parts = [];
            dragDropCanvasNodes.forEach((rawNode, idx) => {
                const node = normalizeBetaNode(rawNode, idx);
                dragDropCanvasNodes[idx] = node;
                const words = (node.wordsList || []).filter(Boolean);
                let wordPrefix = '';
                if (words.length === 1) wordPrefix = words[0];
                else if (words.length > 1) wordPrefix = `(${words.join(', ')})`;

                const tags = Array.from(new Set((node.subTags || []).filter(Boolean)));
                let slotExpr = '';
                if (tags.length > 0) {
                    const basePos = tags[0];
                    const rest = tags.slice(1);
                    const tagBody = rest.length > 0 ? `${basePos}: ${rest.join(', ')}` : basePos;
                    slotExpr = `${wordPrefix}[${tagBody}]`;
                } else {
                    slotExpr = wordPrefix || '*';
                }

                if (idx > 0) {
                    parts.push(serializeConnectorToken(node));
                }
                parts.push(slotExpr);
            });
            inp.value = parts.join(' ');
        };

        window.parseConstructChainQuery = function parseConstructChainQuery(rawQuery) {
            const q = String(rawQuery || '').trim();
            if (!window.hasConstructChainSyntax(q)) return [];

            // Tokenize preserving:
            //   word[Tag: Sub1, Sub2], (w1, w2)[Tag], [Verb: Infinitive Absolute]
            //   word@[Tag1, Tag2], (w1, w2)@[Tag1], 3-word@[Tag]
            //   NEXT(SameRoot,SkipParticle), BEFORE(SameRoot), WITHIN_3(Agree), BEFORE_WITHIN_3, NOT_NEXT, ->
            const tokenRegex = /(\([^)]+\)@?\[[^\]]+\]|[^\s\[\]@()]*@?\[[^\]]+\]|(?:NEXT|BEFORE_WITHIN_\d+|ORDERED_WITHIN_\d+|WITHIN_\d+|BEFORE|NOT_NEXT|AND)\([^)]*\)|->|[^\s]+)/gi;
            const rawParts = q.match(tokenRegex) || [];
            const slots = [];

            let pending = {
                type: 'AND',
                maxDist: null,
                sameRoot: false,
                sameStem: false,
                agreeMorph: false,
                skipParticle: false
            };

            const applyMods = (modText) => {
                if (!modText) return;
                modText.split(/[,;+|/\s]+/).forEach(rawM => {
                    const m = rawM.trim().toLowerCase().replace(/[\s_-]+/g, '');
                    if (m === 'sameroot' || m === 'samelemma' || m === 'cognate') pending.sameRoot = true;
                    else if (m === 'samestem' || m === 'samevoice' || m === 'samebinyan') pending.sameStem = true;
                    else if (m === 'agree' || m === 'agreement' || m === 'agreemorph') pending.agreeMorph = true;
                    else if (m === 'skipparticle' || m === 'skippart' || m === 'ignoreparticle') pending.skipParticle = true;
                });
            };

            for (let i = 0; i < rawParts.length; i++) {
                let piece = rawParts[i].trim();
                if (!piece) continue;

                // Standalone plain-English connector tokens (with optional (mods))
                const connMatch = piece.match(/^(NEXT|BEFORE_WITHIN_(\d+)|ORDERED_WITHIN_(\d+)|WITHIN_(\d+)|BEFORE|NOT_NEXT|AND)(?:\(([^)]*)\))?$/i);
                if (connMatch) {
                    const kw = connMatch[1].toUpperCase();
                    if (kw === 'NEXT') { pending.type = 'NEXT'; pending.maxDist = 1; }
                    else if (kw === 'BEFORE') { pending.type = 'BEFORE'; pending.maxDist = null; }
                    else if (kw === 'NOT_NEXT') { pending.type = 'NOT_NEXT'; pending.maxDist = 1; }
                    else if (kw === 'AND') { pending.type = 'AND'; pending.maxDist = null; }
                    else if (connMatch[2] || connMatch[3]) {
                        pending.type = 'ORD_PROX';
                        pending.maxDist = parseInt(connMatch[2] || connMatch[3], 10) || 3;
                    } else if (connMatch[4]) {
                        pending.type = 'PROX';
                        pending.maxDist = parseInt(connMatch[4], 10) || 3;
                    }
                    applyMods(connMatch[5] || '');
                    continue;
                }

                // Multi-word `WITHIN 3` typed manually
                if (/^WITHIN$/i.test(piece) && i + 1 < rawParts.length && /^\d+$/.test(rawParts[i + 1])) {
                    pending.type = 'PROX';
                    pending.maxDist = parseInt(rawParts[i + 1], 10) || 3;
                    i++;
                    continue;
                }

                if (piece === '->' || piece === '-') {
                    pending.type = 'BEFORE';
                    continue;
                }
                if (piece === '+') {
                    pending.type = 'AND';
                    continue;
                }
                if (/^(?:SAME_?ROOT|SAME_?STEM|AGREE|SKIP_?PARTICLE)$/i.test(piece)) {
                    applyMods(piece);
                    continue;
                }

                const proxPrefix = piece.match(/^(\d+)-(.+)$/);
                if (proxPrefix) {
                    pending.type = 'PROX';
                    pending.maxDist = parseInt(proxPrefix[1], 10) || 3;
                    piece = proxPrefix[2].trim();
                }

                // Parse slot: `word@[Tags]` OR `word[Tags]` OR `[Verb: Infinitive Absolute]`
                const tagMatch = piece.match(/^([^@\[\]]*)@?\[([^\]]+)\]$/);
                if (tagMatch) {
                    const wordPart = (tagMatch[1] || '').trim() || '*';
                    const rawTagStr = tagMatch[2]
                        .replace(/:/g, ',')
                        .replace(/\b(1st|2nd|3rd)\s+person\b/gi, '$1_person')
                        .replace(/\bdirect\s+object\b/gi, 'direct_object')
                        .replace(/\bindirect\s+object\b/gi, 'indirect_object')
                        .replace(/\binfinitive\s+absolute\b/gi, 'infinitive_absolute')
                        .replace(/\binfinitive\s+construct\b/gi, 'infinitive_construct')
                        .replace(/\bfinite\s+verb\b/gi, 'finite_verb')
                        .replace(/\bprep\s+prefix\b/gi, 'prep_prefix')
                        .replace(/\bvav\s+prefix\b/gi, 'vav_prefix')
                        .replace(/\bhas\s+suffix\b/gi, 'has_suffix')
                        .replace(/\bhas\s+article\b/gi, 'has_article')
                        .replace(/\bno\s+article\b/gi, 'no_article')
                        .replace(/\bactive\s+participle\b/gi, 'active_participle')
                        .replace(/\bpassive\s+participle\b/gi, 'passive_participle')
                        .replace(/\bproper\s+noun\b/gi, 'proper_noun');

                    const parsedTags = [];
                    rawTagStr.split(/[,;+|/]+|\s+/).forEach(t => {
                        const cleanT = t.trim().toLowerCase();
                        if (!cleanT) return;
                        const mapped = constructRoleAndTagAliasMap[cleanT];
                        if (mapped && !parsedTags.includes(mapped)) {
                            parsedTags.push(mapped);
                        }
                    });
                    slots.push({
                        slotIndex: slots.length + 1,
                        wordPattern: wordPart,
                        requiredTags: parsedTags,
                        connectorFromPrev: slots.length === 0 ? 'AND' : pending.type,
                        maxDistFromPrev: pending.maxDist,
                        sameRootWithPrev: slots.length > 0 && pending.sameRoot,
                        sameStemWithPrev: slots.length > 0 && pending.sameStem,
                        agreeWithPrev: slots.length > 0 && pending.agreeMorph,
                        skipParticleFromPrev: slots.length > 0 && pending.skipParticle,
                        displayBadge: `Slot ${slots.length + 1}: ${wordPart === '*' ? '' : wordPart + ' '}[${parsedTags.join(', ')}]`
                    });
                } else {
                    slots.push({
                        slotIndex: slots.length + 1,
                        wordPattern: piece,
                        requiredTags: [],
                        connectorFromPrev: slots.length === 0 ? 'AND' : pending.type,
                        maxDistFromPrev: pending.maxDist,
                        sameRootWithPrev: slots.length > 0 && pending.sameRoot,
                        sameStemWithPrev: slots.length > 0 && pending.sameStem,
                        agreeWithPrev: slots.length > 0 && pending.agreeMorph,
                        skipParticleFromPrev: slots.length > 0 && pending.skipParticle,
                        displayBadge: `Slot ${slots.length + 1}: ${piece}`
                    });
                }

                pending = { type: 'AND', maxDist: null, sameRoot: false, sameStem: false, agreeMorph: false, skipParticle: false };
            }
            return slots;
        };

        function isSkippableParticleToken(tok) {
            if (!tok) return false;
            const st = (tok.strongs || '').toUpperCase();
            if (HEBREW_SKIP_STRONGS.has(st)) return true;
            const nl = (tok.normLemma || tok.norm || '').toLowerCase();
            if (HEBREW_SKIP_PARTICLES.has(nl) || GREEK_SKIP_PARTICLES.has(nl)) return true;
            const tags = tok.tags || [];
            if (tags.includes('Particle') && !tags.includes('Article') && !tags.includes('Verb') && !tags.includes('Noun')) return true;
            return false;
        }

        function checkTokensShareRoot(tokA, tokB) {
            if (!tokA || !tokB) return false;
            const sA = (tokA.strongs || '').toUpperCase();
            const sB = (tokB.strongs || '').toUpperCase();
            if (sA && sB) return sA === sB;
            const lA = (tokA.normLemma || tokA.norm || '').toLowerCase();
            const lB = (tokB.normLemma || tokB.norm || '').toLowerCase();
            if (lA && lB) return lA === lB;
            return false;
        }

        function checkTokensShareStemOrVoice(tokA, tokB) {
            if (!tokA || !tokB) return false;
            const aTags = tokA.tags || [];
            const bTags = tokB.tags || [];
            const aStem = HEBREW_STEM_TAGS.find(t => aTags.includes(t));
            const bStem = HEBREW_STEM_TAGS.find(t => bTags.includes(t));
            if (aStem && bStem) return aStem === bStem;
            const aVoice = GREEK_VOICE_TAGS.find(t => aTags.includes(t));
            const bVoice = GREEK_VOICE_TAGS.find(t => bTags.includes(t));
            if (aVoice && bVoice) return aVoice === bVoice;
            return false;
        }

        function checkTokensMorphAgreement(tokA, tokB) {
            if (!tokA || !tokB) return false;
            const aTags = tokA.tags || [];
            const bTags = tokB.tags || [];
            let checkedAny = false;
            for (const grp of [GREEK_CASE_TAGS, NUMBER_TAGS, GENDER_TAGS]) {
                const aHit = grp.find(t => aTags.includes(t));
                const bHit = grp.find(t => bTags.includes(t));
                if (aHit && bHit) {
                    checkedAny = true;
                    if (aHit !== bHit) return false;
                }
            }
            return checkedAny;
        }

        window.evaluateConstructChainOnVerseTokens = function evaluateConstructChainOnVerseTokens(constructSlots, analyzedVerseTokens, engVerseText = '') {
            const len = analyzedVerseTokens.length;
            if (!constructSlots || constructSlots.length === 0 || len === 0) {
                return { matched: false, matchedTokens: [], matchedEngWords: [] };
            }

            const engVerseTextLower = String(engVerseText || '').toLowerCase();

            // Precompute candidate token indices for every slot
            const slotCandidates = constructSlots.map(slot => {
                const indices = [];
                for (let i = 0; i < len; i++) {
                    const tok = analyzedVerseTokens[i];
                    let tagsOk = true;
                    for (const reqTag of slot.requiredTags) {
                        // Only treat Participles as matching generic `Verb` when no finite/infinitive tag was explicitly requested
                        if (
                            reqTag === 'Verb' &&
                            tok.tags &&
                            tok.tags.includes('Participle') &&
                            !slot.requiredTags.includes('Finite Verb') &&
                            !slot.requiredTags.includes('Infinitive') &&
                            !slot.requiredTags.includes('Infinitive Absolute') &&
                            !slot.requiredTags.includes('Infinitive Construct')
                        ) {
                            continue;
                        }
                        if (reqTag === 'Subject' && tok.tags && (tok.tags.includes('Genitive') || tok.tags.includes('Dative') || tok.tags.includes('Accusative'))) {
                            const hasAgreeingParticiple = analyzedVerseTokens.some((otherTok, oIdx) =>
                                Math.abs(oIdx - i) <= 4 &&
                                otherTok.tags &&
                                otherTok.tags.includes('Participle') &&
                                ((tok.tags.includes('Genitive') && otherTok.tags.includes('Genitive')) ||
                                 (tok.tags.includes('Dative') && otherTok.tags.includes('Dative')) ||
                                 (tok.tags.includes('Accusative') && otherTok.tags.includes('Accusative')))
                            );
                            if (hasAgreeingParticiple) continue;
                        }
                        if (!tok.tags || !tok.tags.includes(reqTag)) {
                            tagsOk = false;
                            break;
                        }
                    }
                    if (!tagsOk) continue;
                    if (!strictMatchConstructSlotWord(slot.wordPattern, tok, i, len, engVerseTextLower)) continue;
                    indices.push(i);
                }
                return indices;
            });

            // Non-negated slots must have at least one candidate
            for (let s = 0; s < constructSlots.length; s++) {
                if (constructSlots[s].connectorFromPrev !== 'NOT_NEXT' && slotCandidates[s].length === 0) {
                    return { matched: false, matchedTokens: [], matchedEngWords: [] };
                }
            }

            // Detect whether explicit relational constraints (NEXT / SameRoot / SameStem / Agree) are in play
            const hasExplicitPositionalConstraint = constructSlots.some(s =>
                s.connectorFromPrev === 'NEXT' || s.connectorFromPrev === 'ORD_PROX' || s.sameRootWithPrev || s.agreeWithPrev
            );

            const subjectSlotIndices = [];
            const verbSlotIndices = [];
            const objectSlotIndices = [];
            constructSlots.forEach((s, idx) => {
                if (s.connectorFromPrev === 'NOT_NEXT') return;
                if (s.requiredTags.includes('Subject') || (s.requiredTags.includes('Nominative') && !hasExplicitPositionalConstraint)) subjectSlotIndices.push(idx);
                if (s.requiredTags.includes('Verb') || s.requiredTags.includes('Participle')) verbSlotIndices.push(idx);
                if (s.requiredTags.includes('Object') || (s.requiredTags.includes('Accusative') && !hasExplicitPositionalConstraint)) objectSlotIndices.push(idx);
            });

            const chosenAssignment = new Array(constructSlots.length).fill(-1);

            function checkPairLink(slot, prevTokIdx, tokIdx) {
                const prevTok = analyzedVerseTokens[prevTokIdx];
                const curTok = analyzedVerseTokens[tokIdx];
                const cType = slot.connectorFromPrev || 'AND';

                if (cType === 'BEFORE') {
                    if (!(prevTokIdx < tokIdx)) return false;
                } else if (cType === 'NEXT') {
                    if (tokIdx <= prevTokIdx) return false;
                    if (tokIdx === prevTokIdx + 1) {
                        // Direct adjacency
                    } else if (slot.skipParticleFromPrev && tokIdx === prevTokIdx + 2 && isSkippableParticleToken(analyzedVerseTokens[prevTokIdx + 1])) {
                        // Allowed 1 intervening particle (e.g. Hebrew לֹא/אֵת or Greek δέ/γάρ)
                    } else {
                        return false;
                    }
                } else if (cType === 'ORD_PROX') {
                    const maxD = slot.maxDistFromPrev || 3;
                    const d = tokIdx - prevTokIdx;
                    if (!(d >= 1 && d <= maxD)) return false;
                } else if (cType === 'PROX') {
                    const maxD = slot.maxDistFromPrev || 3;
                    if (Math.abs(tokIdx - prevTokIdx) > maxD) return false;
                }

                if (slot.sameRootWithPrev && !checkTokensShareRoot(prevTok, curTok)) return false;
                if (slot.sameStemWithPrev && !checkTokensShareStemOrVoice(prevTok, curTok)) return false;
                if (slot.agreeWithPrev && !checkTokensMorphAgreement(prevTok, curTok)) return false;
                return true;
            }

            function backtrack(slotPos) {
                if (slotPos === constructSlots.length) {
                    // Enforce Subject-Verb / Verb-Object governance ONLY when Subject/Object roles were explicitly requested
                    for (const sSlot of subjectSlotIndices) {
                        if (!constructSlots[sSlot].requiredTags.includes('Subject')) continue;
                        for (const vSlot of verbSlotIndices) {
                            if (sSlot === vSlot) continue;
                            const sTokIdx = chosenAssignment[sSlot];
                            const vTokIdx = chosenAssignment[vSlot];
                            if (sTokIdx < 0 || vTokIdx < 0) continue;
                            const sTok = analyzedVerseTokens[sTokIdx];
                            const vTok = analyzedVerseTokens[vTokIdx];
                            if (vTok.tags && vTok.tags.includes('Participle') && !sTok.tags.includes('Nominative')) {
                                const sameCase = (sTok.tags.includes('Genitive') && vTok.tags.includes('Genitive')) ||
                                                 (sTok.tags.includes('Dative') && vTok.tags.includes('Dative')) ||
                                                 (sTok.tags.includes('Accusative') && vTok.tags.includes('Accusative'));
                                const sameNum = (sTok.tags.includes('Singular') && vTok.tags.includes('Singular')) ||
                                                (sTok.tags.includes('Plural') && vTok.tags.includes('Plural'));
                                if (!sameCase || !sameNum || Math.abs(vTokIdx - sTokIdx) > 5) return false;
                            } else if (!checkClauseLevelSubjectVerbAgreement(sTok, sTokIdx, vTok, vTokIdx, analyzedVerseTokens)) {
                                return false;
                            }
                        }
                    }
                    for (const vSlot of verbSlotIndices) {
                        for (const oSlot of objectSlotIndices) {
                            if (!constructSlots[oSlot].requiredTags.includes('Object')) continue;
                            if (vSlot === oSlot) continue;
                            const vTokIdx = chosenAssignment[vSlot];
                            const oTokIdx = chosenAssignment[oSlot];
                            if (vTokIdx < 0 || oTokIdx < 0) continue;
                            if (!checkClauseLevelVerbObjectGovernance(
                                analyzedVerseTokens[vTokIdx], vTokIdx,
                                analyzedVerseTokens[oTokIdx], oTokIdx,
                                analyzedVerseTokens
                            )) {
                                return false;
                            }
                        }
                    }
                    return true;
                }

                const slot = constructSlots[slotPos];
                // Negated link: ensure NO candidate for this slot satisfies NEXT (with sameRoot/sameStem/agree) after prev slot!
                if (slotPos > 0 && slot.connectorFromPrev === 'NOT_NEXT') {
                    let prevPos = slotPos - 1;
                    while (prevPos >= 0 && chosenAssignment[prevPos] < 0) prevPos--;
                    const prevTokIdx = prevPos >= 0 ? chosenAssignment[prevPos] : -1;
                    if (prevTokIdx >= 0) {
                        const testSlot = Object.assign({}, slot, { connectorFromPrev: 'NEXT' });
                        const forbiddenHit = slotCandidates[slotPos].some(candIdx => checkPairLink(testSlot, prevTokIdx, candIdx));
                        if (forbiddenHit) return false;
                    }
                    chosenAssignment[slotPos] = -2; // sentinel for satisfied negation
                    return backtrack(slotPos + 1);
                }

                const candidates = slotCandidates[slotPos];
                for (let c = 0; c < candidates.length; c++) {
                    const tokIdx = candidates[c];
                    if (constructSlots.length > 1 && chosenAssignment.slice(0, slotPos).includes(tokIdx)) {
                        continue;
                    }
                    if (slotPos > 0) {
                        let prevPos = slotPos - 1;
                        while (prevPos >= 0 && chosenAssignment[prevPos] < 0) prevPos--;
                        if (prevPos >= 0 && !checkPairLink(slot, chosenAssignment[prevPos], tokIdx)) {
                            continue;
                        }
                    }
                    chosenAssignment[slotPos] = tokIdx;
                    if (backtrack(slotPos + 1)) return true;
                }
                return false;
            }

            if (!backtrack(0)) {
                return { matched: false, matchedTokens: [], matchedEngWords: [] };
            }

            const matchedTokens = [];
            const matchedIndices = [];
            chosenAssignment.forEach((tokIdx, sIdx) => {
                if (tokIdx >= 0) {
                    matchedIndices.push(tokIdx);
                    matchedTokens.push(Object.assign({}, analyzedVerseTokens[tokIdx], {
                        chainSlotLabel: constructSlots[sIdx].displayBadge
                    }));
                }
            });

            const matchedEngWordsSet = new Set();
            constructSlots.forEach(slot => {
                if (slot.connectorFromPrev === 'NOT_NEXT') return;
                const rawPat = String(slot.wordPattern || '').trim().toLowerCase().replace(/[^a-z]/g, '');
                if (!rawPat) return;
                const conceptEntry = Object.entries(strictConstructConceptLexemes).find(([k, cfg]) =>
                    k === rawPat || cfg.engForms.includes(rawPat)
                );
                if (conceptEntry) {
                    conceptEntry[1].engForms.forEach(ef => matchedEngWordsSet.add(ef));
                } else {
                    getEnglishSearchTerms(rawPat).forEach(st => matchedEngWordsSet.add(st));
                }
            });

            return {
                matched: true,
                matchedTokens,
                matchedIndices,
                matchedEngWords: Array.from(matchedEngWordsSet)
            };
        };

        

        // Override loadDragDropPreset to preserve extended connector flags!
        window.loadDragDropPreset = function loadDragDropPreset(presetNodes, targetScope, targetLangMode = null) {
            dragDropCanvasNodes = (presetNodes || []).map((n, i) => {
                const meta = elementSubCategoryCatalog[n.elemType] || elementSubCategoryCatalog['Word'];
                const baseTags = meta && meta.defaultPosTag ? [meta.defaultPosTag] : [];
                const combinedTags = Array.from(new Set([...baseTags, ...(n.subTags || [])]));
                return normalizeBetaNode({
                    elemType: n.elemType || 'Word',
                    connector: i === 0 ? 'AND' : (n.connector || 'AND'),
                    maxDist: n.maxDist || 3,
                    sameRoot: !!n.sameRoot,
                    sameStem: !!n.sameStem,
                    agreeMorph: !!n.agreeMorph,
                    skipParticle: !!n.skipParticle,
                    wordsList: Array.isArray(n.wordsList) ? [...n.wordsList] : [],
                    currentWordInput: '',
                    subTags: combinedTags
                }, i);
            });
            if (targetLangMode && typeof setGrammarSearchLanguageMode === 'function') {
                setGrammarSearchLanguageMode(targetLangMode);
            }
            if (targetScope) {
                const scopeSel = document.getElementById('grammarScopeSelect');
                if (scopeSel) {
                    scopeSel.value = targetScope;
                    scopeSel.dataset.userChanged = 'true';
                }
            }
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
        };

        

        /* =====================================================================
           6. BUILT-IN SYNTAX RECIPES (LAYPERSON ESSENTIALS + ADVANCED EXEGESIS)
           ===================================================================== */
        const BETA_SYNTAX_RECIPES = [
            // --- SECTION 1: LAYPERSON ESSENTIALS (PLAIN-ENGLISH STUDY) ---
            {
                id: 'lay_grk_ongoing_cmd',
                section: 'layperson',
                name: '"Keep On Doing..." (Ongoing Commands)',
                badge: 'NT Greek',
                desc: 'Spots commands framed as a daily lifestyle/habit rather than a one-time act (e.g. Matt 7:7 "keep asking", 1 Thess 5:17 "pray continually").',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Present', 'Imperative'] }
                ]
            },
            {
                id: 'lay_grk_stop_doing',
                section: 'layperson',
                name: '"Stop Doing That!" (μή + Present Imperative)',
                badge: 'NT Greek',
                desc: 'Often tells readers to stop an action already in progress (e.g. Matt 6:25 "stop worrying", John 20:17 "stop clinging").',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Word', wordsList: ['μή'], subTags: [] },
                    { elemType: 'Verb', connector: 'NEXT', skipParticle: true, wordsList: [], subTags: ['Verb', 'Present', 'Imperative'] }
                ]
            },
            {
                id: 'lay_grk_never_ever',
                section: 'layperson',
                name: '"Never, Ever!" (Strongest Possible Guarantee)',
                badge: 'NT Greek',
                desc: 'Greek double negative (οὐ μή + Subjunctive) signals absolute certainty—"by no means / never ever" (e.g. John 6:37, John 10:28).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Word', wordsList: ['οὐ'], subTags: [] },
                    { elemType: 'Word', connector: 'NEXT', wordsList: ['μή'], subTags: [] },
                    { elemType: 'Verb', connector: 'ORD_PROX', maxDist: 3, wordsList: [], subTags: ['Verb', 'Subjunctive'] }
                ]
            },
            {
                id: 'lay_grk_still_true',
                section: 'layperson',
                name: '"Done in the Past, Still True Today" (Perfect Tense)',
                badge: 'NT Greek',
                desc: 'Highlights completed actions whose results are still standing right now (e.g. John 19:30 "It is finished", Matt 4:4 "It stands written").',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Perfect', 'Indicative'] }
                ]
            },
            {
                id: 'lay_grk_so_that',
                section: 'layperson',
                name: '"So That..." Purpose & Goal Statements (ἵνα)',
                badge: 'NT Greek',
                desc: 'Instantly highlights the "why" behind a miracle, prayer, or command using ἵνα + Subjunctive (e.g. John 3:16, John 20:31).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Word', wordsList: ['ἵνα'], subTags: [] },
                    { elemType: 'Verb', connector: 'ORD_PROX', maxDist: 5, wordsList: [], subTags: ['Verb', 'Subjunctive'] }
                ]
            },
            {
                id: 'lay_grk_the_one_who',
                section: 'layperson',
                name: '"The One Who..." (People Defined by Action)',
                badge: 'NT Greek',
                desc: 'Article + agreeing Participle labels someone by an ongoing trait (e.g. "the one who overcomes" Rev 2–3, "everyone who loves" 1 John 4:7).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Article', wordsList: [], subTags: ['Article'] },
                    { elemType: 'Participle', connector: 'NEXT', agreeMorph: true, skipParticle: true, wordsList: [], subTags: ['Participle'] }
                ]
            },
            {
                id: 'lay_grk_yall_cmds',
                section: 'layperson',
                name: '"Y\'all!" Community Commands (2nd Person Plural)',
                badge: 'NT Greek',
                desc: 'Reveals commands aimed at the whole church together—hidden by English "you" (e.g. Eph 5:18 "be filled", Gal 6:2 "bear one another\'s burdens").',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Imperative', '2nd Person', 'Plural'] }
                ]
            },
            {
                id: 'lay_grk_divine_passive',
                section: 'layperson',
                name: '"God as the Unseen Actor" (Divine Passive)',
                badge: 'NT Greek',
                desc: 'Finds 3rd-person passive verbs often used to refer reverently to God\'s action without naming Him directly (e.g. Matt 5:4, Mark 2:5).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Passive', '3rd Person'] }
                ]
            },
            {
                id: 'lay_heb_hiphil_cause',
                section: 'layperson',
                name: '"Caused to Happen" (Causative Hiphil Verbs)',
                badge: 'OT Hebrew',
                desc: 'Turns an ordinary verb into cause-and-effect ("know" → "make known", "live" → "give life"; e.g. Ps 23:2, Ps 25:4).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Hiphil'] }
                ]
            },
            {
                id: 'lay_heb_piel_force',
                section: 'layperson',
                name: '"With Full Force!" (Intensive Piel Verbs)',
                badge: 'OT Hebrew',
                desc: 'Often adds intensity, effort, or repetition ("break" → "shatter", "teach" → "teach diligently"; e.g. Deut 6:7, Ps 46:9).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Piel'] }
                ]
            },
            {
                id: 'lay_heb_hithpael_self',
                section: 'layperson',
                name: '"Doing It to Yourself / Together" (Hithpael)',
                badge: 'OT Hebrew',
                desc: 'Signals reflexive or back-and-forth action—humbling oneself, praying, or walking intimately with God (e.g. Gen 5:24, 2 Chr 7:14).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Hithpael'] }
                ]
            },
            {
                id: 'lay_heb_blessings_jussive',
                section: 'layperson',
                name: 'Blessings & Prayers ("May the LORD..." · Jussive)',
                badge: 'OT Hebrew',
                desc: 'Finds indirect wishes, blessings, and divine decrees (e.g. Gen 1:3 "Let there be light", Num 6:24 "May the LORD bless you").',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Jussive'] }
                ]
            },
            {
                id: 'lay_heb_let_us_cohortative',
                section: 'layperson',
                name: '"Let Us..." Invitations & Resolve (Cohortative)',
                badge: 'OT Hebrew',
                desc: 'Spots 1st-person invitations and heartfelt resolve ("Let us sing", "I will praise"; e.g. Gen 1:26, Ps 95:1).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Cohortative'] }
                ]
            },
            {
                id: 'lay_heb_story_backbone',
                section: 'layperson',
                name: '"And Then..." Storytelling Backbone (Wayyiqtol)',
                badge: 'OT Hebrew',
                desc: 'Traces the main narrative plotline; seeing where the chain pauses highlights background details or dramatic emphasis (e.g. Gen 1, Exod 14).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Wayyiqtol'] }
                ]
            },
            {
                id: 'lay_heb_hinneh_zoom',
                section: 'layperson',
                name: '"Look! / Zoom In!" (Hebrew Hinneh Spotlight)',
                badge: 'OT Hebrew',
                desc: 'הִנֵּה ("behold/look") acts like a movie camera cutting to a character\'s point of view at a turning point (e.g. Gen 1:31, Gen 28:12, Isa 7:14).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Word', wordsList: ['הִנֵּה'], subTags: ['Particle'] }
                ]
            },
            {
                id: 'lay_heb_thou_shalt_not',
                section: 'layperson',
                name: 'Timeless "Thou Shalt Not" Laws (לֹא + Imperfect)',
                badge: 'OT Hebrew',
                desc: 'Permanent, absolute prohibitions in the Law—distinct from temporary right-now warnings (e.g. Ten Commandments, Exod 20:3–17).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Word', wordsList: ['לֹא'], subTags: [] },
                    { elemType: 'Verb', connector: 'NEXT', wordsList: [], subTags: ['Verb', 'Imperfect', '2nd Person'] }
                ]
            },
            {
                id: 'lay_heb_in_order_to',
                section: 'layperson',
                name: '"In Order To..." Action Goals (Infinitive Construct)',
                badge: 'OT Hebrew',
                desc: 'Uncovers purpose and mission statements with a prepositional prefix like לְ (e.g. Gen 2:15 "to work it", Isa 61:1 "to proclaim").',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Infinitive Construct', 'Prep Prefix'] }
                ]
            },

            // --- SECTION 2: ADVANCED EXEGETICAL SYNTAX ---
            {
                id: 'heb_inf_abs_impf',
                section: 'advanced',
                name: 'Hebrew Emphatic Infinitive Absolute ("Surely you will die")',
                badge: 'OT Hebrew',
                desc: 'Infinitive Absolute immediately followed by an Imperfect verb of the exact same Hebrew root (e.g. Gen 2:17, Gen 22:17, Exod 19:5).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Infinitive Absolute'] },
                    { elemType: 'Verb', connector: 'NEXT', sameRoot: true, skipParticle: true, wordsList: [], subTags: ['Verb', 'Imperfect'] }
                ]
            },
            {
                id: 'heb_inf_abs_any_finite',
                section: 'advanced',
                name: 'Hebrew Cognate Infinitive Absolute (All Finite Verbs)',
                badge: 'OT Hebrew',
                desc: 'Infinitive Absolute + Same Root + any Finite Verb (catches Imperfect, Perfect, Imperative & Jussive intensifiers across the entire OT).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Infinitive Absolute'] },
                    { elemType: 'Verb', connector: 'NEXT', sameRoot: true, skipParticle: true, wordsList: [], subTags: ['Verb', 'Finite Verb'] }
                ]
            },
            {
                id: 'heb_construct_chain',
                section: 'advanced',
                name: 'Hebrew Construct Chain ("House of the LORD")',
                badge: 'OT Hebrew',
                desc: 'A Construct-state Noun immediately followed by another Noun ("X of Y" genitive relationship).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Noun', wordsList: [], subTags: ['Noun', 'Construct'] },
                    { elemType: 'Noun', connector: 'NEXT', wordsList: [], subTags: ['Noun'] }
                ]
            },
            {
                id: 'heb_temporal_inf_const',
                section: 'advanced',
                name: 'Hebrew Temporal Infinitive Construct ("When he spoke...")',
                badge: 'OT Hebrew',
                desc: 'Infinitive Construct with a Prepositional Prefix (בְּ/כְּ/לְ) and Pronominal Suffix attached.',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Infinitive Construct', 'Prep Prefix', 'Has Suffix'] }
                ]
            },
            {
                id: 'grk_genitive_absolute',
                section: 'advanced',
                name: 'Greek Genitive Absolute',
                badge: 'NT Greek',
                desc: 'A Genitive Participle within 3 words of a Genitive Noun or Pronoun agreeing in Case, Gender & Number.',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Participle', wordsList: [], subTags: ['Participle', 'Genitive'] },
                    { elemType: 'Noun', connector: 'PROX', maxDist: 3, agreeMorph: true, wordsList: [], subTags: ['Noun', 'Genitive'] }
                ]
            },
            {
                id: 'grk_attendant_circumstance',
                section: 'advanced',
                name: 'Greek Attendant Circumstance ("Going... make disciples")',
                badge: 'NT Greek',
                desc: 'An Aorist Participle preceding an Aorist Imperative verb in the same verse (e.g. Matt 28:19).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Participle', wordsList: [], subTags: ['Participle', 'Aorist'] },
                    { elemType: 'Verb', connector: 'BEFORE', wordsList: [], subTags: ['Verb', 'Aorist', 'Imperative'] }
                ]
            },
            {
                id: 'grk_granville_sharp',
                section: 'advanced',
                name: 'Greek Granville Sharp Pattern ("God and Savior")',
                badge: 'NT Greek',
                desc: 'Article + Singular Noun + καί + Singular Anarthrous (no article) Noun (e.g. Titus 2:13, 2 Pet 1:1).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Article', wordsList: [], subTags: ['Article', 'Singular'] },
                    { elemType: 'Noun', connector: 'NEXT', agreeMorph: true, wordsList: [], subTags: ['Noun', 'Singular'] },
                    { elemType: 'Conjunction', connector: 'NEXT', wordsList: ['καί'], subTags: ['Conjunction'] },
                    { elemType: 'Noun', connector: 'NEXT', wordsList: [], subTags: ['Noun', 'Singular', 'Anarthrous'] }
                ]
            },
            // --- NEW INTERMEDIATE & ADVANCED GREEK (NT) RECIPES ---
            {
                id: 'adv_grk_periphrastic',
                section: 'advanced',
                name: 'Periphrastic Constructions (εἰμί + Participle)',
                badge: 'NT Greek',
                desc: 'Emphatic continuous, progressive, or stative verbal ideas combining a form of εἰμί with a Participle (e.g. Mark 1:22, John 19:20, Acts 1:14).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: ['εἰμί'], subTags: ['Verb'] },
                    { elemType: 'Participle', connector: 'PROX', maxDist: 3, wordsList: [], subTags: ['Participle'] }
                ]
            },
            {
                id: 'adv_grk_articular_inf',
                section: 'advanced',
                name: 'Articular Infinitive (τό/τοῦ/τῷ + Infinitive)',
                badge: 'NT Greek',
                desc: 'Greek\'s verbal-noun clause for purpose (εἰς τό / τοῦ), time (ἐν τῷ "while..."), or cause (διὰ τό "because..."; e.g. Matt 13:25, Phil 1:21).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Article', wordsList: [], subTags: ['Article', 'Neuter', 'Singular'] },
                    { elemType: 'Verb', connector: 'NEXT', skipParticle: true, wordsList: [], subTags: ['Verb', 'Infinitive'] }
                ]
            },
            {
                id: 'adv_grk_3rd_class_cond',
                section: 'advanced',
                name: '3rd Class Conditional (ἐάν + Subjunctive)',
                badge: 'NT Greek',
                desc: 'Open/probable conditions ("If / whenever...")—especially prominent in John\'s Gospel and 1 John (e.g. John 15:7, 1 John 1:7).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Conjunction', wordsList: ['ἐάν'], subTags: ['Conjunction'] },
                    { elemType: 'Verb', connector: 'ORD_PROX', maxDist: 5, wordsList: [], subTags: ['Verb', 'Subjunctive'] }
                ]
            },
            {
                id: 'adv_grk_2nd_class_cond',
                section: 'advanced',
                name: '2nd Class Contrary-to-Fact (εἰ + Past Ind. … ἄν)',
                badge: 'NT Greek',
                desc: 'Flags counterfactual arguments—"If X had been true (and it isn\'t), then Y would have happened" (e.g. John 11:21, Gal 1:10).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Conjunction', wordsList: ['εἰ'], subTags: ['Conjunction'] },
                    { elemType: 'Verb', connector: 'BEFORE', wordsList: [], subTags: ['Verb', 'Imperfect'] },
                    { elemType: 'Word', connector: 'BEFORE', wordsList: ['ἄν'], subTags: [] }
                ]
            },
            {
                id: 'adv_grk_colwell',
                section: 'advanced',
                name: 'Pre-Verbal Anarthrous Predicate Noun (Colwell\'s Pattern)',
                badge: 'NT Greek',
                desc: 'Qualitative/definite anarthrous nominatives placed before εἰμί—central to NT Christology (e.g. John 1:1c θεὸς ἦν ὁ λόγος, 1 John 4:8).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Noun', wordsList: [], subTags: ['Noun', 'Nominative', 'Anarthrous'] },
                    { elemType: 'Verb', connector: 'ORD_PROX', maxDist: 3, wordsList: ['εἰμί'], subTags: ['Verb'] }
                ]
            },
            {
                id: 'adv_grk_cognate_emphasis',
                section: 'advanced',
                name: 'Greek Cognate Emphasis (Same-Root Noun + Verb)',
                badge: 'NT Greek',
                desc: 'Hebraistic intensifiers sharing the exact same Greek root (e.g. Matt 2:10 "rejoiced with great joy", Luke 22:15 "earnestly desired", 2 Tim 4:7).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Noun', wordsList: [], subTags: ['Noun'] },
                    { elemType: 'Verb', connector: 'PROX', maxDist: 3, sameRoot: true, wordsList: [], subTags: ['Verb'] }
                ]
            },
            {
                id: 'adv_grk_prohib_aor_subj',
                section: 'advanced',
                name: 'Prohibitive Aorist Subjunctive (μή + Aor. Subj.)',
                badge: 'NT Greek',
                desc: 'Contrasts with μή + Present Imperative ("stop doing"); commonly forbids starting or committing an act (e.g. Matt 5:17, Matt 6:13).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Word', wordsList: ['μή'], subTags: [] },
                    { elemType: 'Verb', connector: 'NEXT', skipParticle: true, wordsList: [], subTags: ['Verb', 'Aorist', 'Subjunctive'] }
                ]
            },
            {
                id: 'adv_grk_hortatory_subj',
                section: 'advanced',
                name: 'Hortatory Subjunctive (1st Pl. "Let Us...")',
                badge: 'NT Greek',
                desc: 'Maps structural "Let us..." hinges—the backbone of Hebrews\' warning and encouragement sections (e.g. Heb 4:16, 10:23, 12:1).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Subjunctive', '1st Person', 'Plural'] }
                ]
            },
            {
                id: 'adv_grk_double_article',
                section: 'advanced',
                name: 'Double-Article Attributive (ὁ + Noun + ὁ + Adj.)',
                badge: 'NT Greek',
                desc: 'Emphatic repeated-article modifier—"the shepherd, the good one" (e.g. John 10:11 ὁ ποιμὴν ὁ καλός, 1 John 1:2).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Article', wordsList: [], subTags: ['Article'] },
                    { elemType: 'Noun', connector: 'NEXT', agreeMorph: true, wordsList: [], subTags: ['Noun'] },
                    { elemType: 'Article', connector: 'NEXT', wordsList: [], subTags: ['Article'] },
                    { elemType: 'Adjective', connector: 'NEXT', agreeMorph: true, wordsList: [], subTags: ['Adjective'] }
                ]
            },
            {
                id: 'adv_grk_optative',
                section: 'advanced',
                name: 'Rare Optative Mood (Wishes, Prayers & μὴ γένοιτο)',
                badge: 'NT Greek',
                desc: 'Only ~68 Optatives occur in the entire NT—every hit is a high-signal prayer, blessing, or emphatic "May it never be!" (e.g. Rom 6:2).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Optative'] }
                ]
            },
            {
                id: 'adv_grk_pluperfect',
                section: 'advanced',
                name: 'Rare Pluperfect Tense (Past-Before-Past State)',
                badge: 'NT Greek',
                desc: 'Only ~86 Pluperfects appear in the NT—highlights an existing background state already completed before the main story (e.g. Matt 7:25).',
                scope: 'nt',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Pluperfect'] }
                ]
            },
            // --- NEW INTERMEDIATE & ADVANCED HEBREW (OT) RECIPES ---
            {
                id: 'adv_heb_post_inf_abs',
                section: 'advanced',
                name: 'Post-Positive Infinitive Absolute (Continuous Action)',
                badge: 'OT Hebrew',
                desc: 'Finite verb followed by a same-root Infinitive Absolute—conveys persistent or repeated action (e.g. Gen 19:9, Josh 24:10, 2 Sam 15:30).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Finite Verb'] },
                    { elemType: 'Verb', connector: 'NEXT', sameRoot: true, skipParticle: true, wordsList: [], subTags: ['Verb', 'Infinitive Absolute'] }
                ]
            },
            {
                id: 'adv_heb_cognate_acc',
                section: 'advanced',
                name: 'Hebrew Cognate Accusative (Same-Root Verb + Noun)',
                badge: 'OT Hebrew',
                desc: 'Classic Semitic paronomasia where a verb pairs with a noun from its own root (e.g. Gen 28:20 "vowed a vow", Gen 37:5, Jonah 1:10).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb'] },
                    { elemType: 'Noun', connector: 'PROX', maxDist: 3, sameRoot: true, wordsList: [], subTags: ['Noun'] }
                ]
            },
            {
                id: 'adv_heb_triple_construct',
                section: 'advanced',
                name: 'Triple Construct Chain (3-Noun Genitive Cascade)',
                badge: 'OT Hebrew',
                desc: 'Stacked "the X of the Y of the Z" chains common in liturgical titles and genealogies (e.g. Isa 2:3 "house of the God of Jacob", Gen 47:9).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Noun', wordsList: [], subTags: ['Noun', 'Construct'] },
                    { elemType: 'Noun', connector: 'NEXT', wordsList: [], subTags: ['Noun', 'Construct'] },
                    { elemType: 'Noun', connector: 'NEXT', wordsList: [], subTags: ['Noun'] }
                ]
            },
            {
                id: 'adv_heb_al_jussive',
                section: 'advanced',
                name: 'Immediate Jussive Prohibition (אַל + Jussive)',
                badge: 'OT Hebrew',
                desc: 'Contrasts with timeless לֹא + Imperfect laws; catches urgent right-now warnings and prayers (e.g. Ps 27:9 "Do not hide your face!").',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Word', wordsList: ['אַל'], subTags: [] },
                    { elemType: 'Verb', connector: 'NEXT', wordsList: [], subTags: ['Verb', 'Jussive'] }
                ]
            },
            {
                id: 'adv_heb_weqatal_seq',
                section: 'advanced',
                name: 'Weqatal Sequence (Law, Covenant & Prophecy Chains)',
                badge: 'OT Hebrew',
                desc: 'Procedural/future mirror of Wayyiqtol; maps covenant instruction chains and prophetic promises (e.g. Deut 6:5–9, Isa 2:2–4).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Weqatal'] }
                ]
            },
            {
                id: 'adv_heb_disjunctive_vav',
                section: 'advanced',
                name: 'Disjunctive Vav + Subject (Narrative Contrast/Scene Shift)',
                badge: 'OT Hebrew',
                desc: 'Spots where a narrator breaks the Wayyiqtol mainline with וְ + Noun + Perfect for contrast or background (e.g. Gen 4:2, Gen 6:8 "But Noah found favor").',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Noun', wordsList: [], subTags: ['Noun', 'Vav Prefix'] },
                    { elemType: 'Verb', connector: 'NEXT', wordsList: [], subTags: ['Verb', 'Perfect'] }
                ]
            },
            {
                id: 'adv_heb_hinneh_ptcp',
                section: 'advanced',
                name: 'Imminent Future (הִנֵּה + Participle · "About To...")',
                badge: 'OT Hebrew',
                desc: 'Announces impending divine intervention in Genesis and prophetic oracles (e.g. Gen 6:17 "I am about to bring a flood", Isa 43:19).',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Word', wordsList: ['הִנֵּה'], subTags: ['Particle'] },
                    { elemType: 'Participle', connector: 'ORD_PROX', maxDist: 3, wordsList: [], subTags: ['Participle'] }
                ]
            },
            {
                id: 'adv_heb_stem_wordplay_qal_niphal',
                section: 'advanced',
                name: 'Same-Root Stem Wordplay (Qal ↔ Niphal)',
                badge: 'OT Hebrew',
                desc: 'Uncovers poetic prayer reversals where the same root shifts from active Qal to passive Niphal (e.g. Jer 17:14 "Heal me, and I shall be healed").',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Qal'] },
                    { elemType: 'Verb', connector: 'PROX', maxDist: 5, sameRoot: true, wordsList: [], subTags: ['Verb', 'Niphal'] }
                ]
            },
            {
                id: 'adv_heb_stem_wordplay_hiphil_qal',
                section: 'advanced',
                name: 'Same-Root Stem Wordplay (Hiphil ↔ Qal)',
                badge: 'OT Hebrew',
                desc: 'Catches causative-to-simple wordplay on the same Hebrew root within a verse (e.g. Lam 5:21 "Restore us, and we shall return").',
                scope: 'ot',
                langMode: 'original',
                nodes: [
                    { elemType: 'Verb', wordsList: [], subTags: ['Verb', 'Hiphil'] },
                    { elemType: 'Verb', connector: 'PROX', maxDist: 5, sameRoot: true, wordsList: [], subTags: ['Verb', 'Qal'] }
                ]
            }
        ];

        let activeBetaRecipesSectionFilter = 'all';
        let activeBetaRecipesLangFilter = 'all';
        let activeBetaRecipesSearchText = '';

        function renderBetaRecipeCardHtml(r) {
            return `
                <div class="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-zinc-800/95 hover:bg-amber-50/90 dark:hover:bg-zinc-700/90 border border-gray-200 dark:border-zinc-700 shadow-2xs transition flex items-start justify-between gap-2.5">
                    <div class="min-w-0 flex-1 cursor-pointer" onclick="loadBetaSyntaxRecipeById('${r.id}', false)">
                        <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="px-1.5 py-0.5 rounded text-[10px] font-extrabold ${r.scope === 'ot' ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300' : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'}">${r.badge}</span>
                            <strong class="text-xs text-gray-900 dark:text-white leading-snug">${escapeHtmlText(r.name)}</strong>
                        </div>
                        <div class="text-[11px] text-gray-600 dark:text-gray-300 mt-1 leading-snug">${escapeHtmlText(r.desc)}</div>
                    </div>
                    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 shrink-0">
                        <button type="button" onclick="loadBetaSyntaxRecipeById('${r.id}', false)" class="px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-zinc-900 hover:bg-amber-500 hover:text-white text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-zinc-600 font-bold text-[11px] cursor-pointer transition" title="Load into Search so you can add a Book/Ch filter or tweak it">Load</button>
                        <button type="button" onclick="loadBetaSyntaxRecipeById('${r.id}', true)" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] shadow-xs cursor-pointer transition" title="Load &amp; Run immediately">Run &rarr;</button>
                    </div>
                </div>
            `;
        }

        function renderBetaSyntaxRecipesPopoverContent() {
            const tabsEl = document.getElementById('lfBetaRecipesSectionTabs');
            const langEl = document.getElementById('lfBetaRecipesLangTabs');
            const listEl = document.getElementById('lfBetaRecipesList');
            if (!listEl) return;

            const qFilter = activeBetaRecipesSearchText.trim().toLowerCase();
            const matchesFilter = (r) => {
                if (activeBetaRecipesLangFilter !== 'all' && r.scope !== activeBetaRecipesLangFilter) return false;
                if (!qFilter) return true;
                return `${r.name} ${r.desc} ${r.badge}`.toLowerCase().includes(qFilter);
            };

            const allLay = BETA_SYNTAX_RECIPES.filter(r => r.section === 'layperson');
            const allAdv = BETA_SYNTAX_RECIPES.filter(r => r.section !== 'layperson');
            const layRecipes = allLay.filter(matchesFilter);
            const advRecipes = allAdv.filter(matchesFilter);

            if (tabsEl) {
                const tabs = [
                    { key: 'all',       label: `All (${BETA_SYNTAX_RECIPES.length})`,        activeCls: 'bg-amber-500 text-white border-amber-500' },
                    { key: 'layperson', label: `Layperson (${allLay.length})`,                activeCls: 'bg-emerald-600 text-white border-emerald-600' },
                    { key: 'advanced',  label: `Advanced (${allAdv.length})`,                 activeCls: 'bg-indigo-600 text-white border-indigo-600' }
                ];
                tabsEl.innerHTML = tabs.map(t => {
                    const isAct = activeBetaRecipesSectionFilter === t.key;
                    return `<button type="button" onclick="setBetaRecipesSectionFilter('${t.key}')" class="px-3 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${isAct ? t.activeCls + ' shadow-2xs' : 'bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-zinc-700 hover:border-amber-400'}">${t.label}</button>`;
                }).join('');
            }

            if (langEl) {
                const lTabs = [
                    { key: 'all', label: 'OT + NT', activeCls: 'bg-gray-800 dark:bg-zinc-200 text-white dark:text-zinc-900 border-gray-800' },
                    { key: 'nt',  label: 'Greek NT', activeCls: 'bg-indigo-600 text-white border-indigo-600' },
                    { key: 'ot',  label: 'Hebrew OT', activeCls: 'bg-teal-600 text-white border-teal-600' }
                ];
                langEl.innerHTML = lTabs.map(t => {
                    const isAct = activeBetaRecipesLangFilter === t.key;
                    return `<button type="button" onclick="setBetaRecipesLangFilter('${t.key}')" class="px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${isAct ? t.activeCls : 'bg-white dark:bg-zinc-800 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-zinc-700 hover:border-indigo-400'}">${t.label}</button>`;
                }).join('');
            }

            const sectionsHtml = [];

            if ((activeBetaRecipesSectionFilter === 'all' || activeBetaRecipesSectionFilter === 'layperson') && layRecipes.length > 0) {
                const layNt = layRecipes.filter(r => r.scope === 'nt');
                const layOt = layRecipes.filter(r => r.scope === 'ot');
                sectionsHtml.push(`
                    <div class="space-y-2">
                        <div class="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                            <div>
                                <div class="font-extrabold text-xs text-emerald-900 dark:text-emerald-200 flex items-center space-x-1.5">
                                    <i class="fa-solid fa-lightbulb text-emerald-600 dark:text-emerald-400"></i>
                                    <span>Layperson Essentials &mdash; Plain-English Study</span>
                                </div>
                                <div class="text-[10.5px] text-emerald-700 dark:text-emerald-300">Everyday questions answered directly from Greek &amp; Hebrew</div>
                            </div>
                            <span class="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">${layRecipes.length}</span>
                        </div>
                        ${layNt.length ? `<div class="px-1 pt-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">New Testament (Greek &middot; ${layNt.length})</div><div class="space-y-1.5">${layNt.map(renderBetaRecipeCardHtml).join('')}</div>` : ''}
                        ${layOt.length ? `<div class="px-1 pt-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">Old Testament (Hebrew &middot; ${layOt.length})</div><div class="space-y-1.5">${layOt.map(renderBetaRecipeCardHtml).join('')}</div>` : ''}
                    </div>
                `);
            }

            if ((activeBetaRecipesSectionFilter === 'all' || activeBetaRecipesSectionFilter === 'advanced') && advRecipes.length > 0) {
                const advNt = advRecipes.filter(r => r.scope === 'nt');
                const advOt = advRecipes.filter(r => r.scope === 'ot');
                sectionsHtml.push(`
                    <div class="space-y-2 ${sectionsHtml.length > 0 ? 'pt-3 border-t-2 border-dashed border-gray-200 dark:border-zinc-700' : ''}">
                        <div class="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between">
                            <div>
                                <div class="font-extrabold text-xs text-indigo-900 dark:text-indigo-200 flex items-center space-x-1.5">
                                    <i class="fa-solid fa-scroll text-indigo-600 dark:text-indigo-400"></i>
                                    <span>Advanced Exegetical Syntax</span>
                                </div>
                                <div class="text-[10.5px] text-indigo-700 dark:text-indigo-300">Multi-word constructions, discourse shifts, wordplay &amp; rare forms</div>
                            </div>
                            <span class="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">${advRecipes.length}</span>
                        </div>
                        ${advNt.length ? `<div class="px-1 pt-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">New Testament (Greek &middot; ${advNt.length})</div><div class="space-y-1.5">${advNt.map(renderBetaRecipeCardHtml).join('')}</div>` : ''}
                        ${advOt.length ? `<div class="px-1 pt-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">Old Testament (Hebrew &middot; ${advOt.length})</div><div class="space-y-1.5">${advOt.map(renderBetaRecipeCardHtml).join('')}</div>` : ''}
                    </div>
                `);
            }

            listEl.innerHTML = sectionsHtml.length > 0
                ? sectionsHtml.join('')
                : `<div class="p-6 text-center text-xs text-gray-500 dark:text-gray-400 italic">No recipes match "${escapeHtmlText(activeBetaRecipesSearchText)}".</div>`;
        }

        window.setBetaRecipesSearchFilter = function setBetaRecipesSearchFilter(val) {
            activeBetaRecipesSearchText = String(val || '');
            renderBetaSyntaxRecipesPopoverContent();
        };

        window.setBetaRecipesSectionFilter = function setBetaRecipesSectionFilter(sectionKey) {
            activeBetaRecipesSectionFilter = sectionKey || 'all';
            renderBetaSyntaxRecipesPopoverContent();
        };

        window.setBetaRecipesLangFilter = function setBetaRecipesLangFilter(langKey) {
            activeBetaRecipesLangFilter = langKey || 'all';
            renderBetaSyntaxRecipesPopoverContent();
        };

        window.openBetaSyntaxRecipesModal = function openBetaSyntaxRecipesModal(ev) {
            if (ev) { ev.preventDefault(); ev.stopPropagation(); }
            const modal = document.getElementById('lfBetaRecipesModal');
            if (!modal) return;
            if (modal.parentElement !== document.body) document.body.appendChild(modal);
            modal.style.setProperty('z-index', '2147483610', 'important');
            renderBetaSyntaxRecipesPopoverContent();
            modal.classList.remove('hidden');
        };

        window.toggleBetaSyntaxRecipesMenu = function toggleBetaSyntaxRecipesMenu(ev) {
            if (ev) { ev.preventDefault(); ev.stopPropagation(); }
            const modal = document.getElementById('lfBetaRecipesModal');
            if (!modal) return;
            if (!modal.classList.contains('hidden')) {
                modal.classList.add('hidden');
                return;
            }
            window.openBetaSyntaxRecipesModal(ev);
        };

        window.closeBetaSyntaxRecipesMenu = function closeBetaSyntaxRecipesMenu() {
            const modal = document.getElementById('lfBetaRecipesModal');
            if (modal) modal.classList.add('hidden');
        };

        window.loadBetaSyntaxRecipeById = function loadBetaSyntaxRecipeById(recipeId, runImmediately = false) {
            const r = BETA_SYNTAX_RECIPES.find(x => x.id === recipeId);
            if (!r) return;
            closeBetaSyntaxRecipesMenu();

            // Close sidebar on tablet/phone if open
            const sb = document.getElementById('toolsSidebar');
            if (sb && !sb.classList.contains('sidebar-collapsed') && window.innerWidth < 1024 && typeof toggleToolsSidebar === 'function') {
                toggleToolsSidebar();
            }

            // Ensure Search Studio modal is open when loading (not running) so user sees query & can optionally pick a Book/Ch
            const searchModal = document.getElementById('grammarSearchModal');
            if (!runImmediately && searchModal && searchModal.classList.contains('hidden')) {
                if (typeof openGrammarSearchModal === 'function') openGrammarSearchModal();
                else searchModal.classList.remove('hidden');
            }
            // Hide results popup if user chose "Load" from inside results popup so they can edit book/query
            if (!runImmediately) {
                const resPop = document.getElementById('grammarResultsPopupModal');
                if (resPop) resPop.classList.add('hidden');
            }

            // Only force-open the Drag-and-Drop canvas on desktop screens (>= 1024px) so phone/tablet stays clean & usable
            if (window.innerWidth >= 1024 && typeof toggleDragDropWorkspaceVisibility === 'function') {
                toggleDragDropWorkspaceVisibility(true);
            }

            loadDragDropPreset(r.nodes, r.scope, r.langMode);

            if (runImmediately) {
                executeGrammarMorphSearch(true);
            } else {
                switchGrammarSearchTab('current');
                const bcIn = document.getElementById('grammarBookChapFilterInput');
                if (bcIn) {
                    bcIn.classList.add('ring-2', 'ring-amber-400');
                    setTimeout(() => bcIn.classList.remove('ring-2', 'ring-amber-400'), 1800);
                }
            }
        };

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const modal = document.getElementById('lfBetaRecipesModal');
                if (modal && !modal.classList.contains('hidden')) {
                    closeBetaSyntaxRecipesMenu();
                }
            }
        });

        

        injectSyntaxRecipesButtonsEverywhere();
    }

    function injectSyntaxRecipesButtonsEverywhere() {
        // 1. Always inject bright amber "Syntax Recipes (44)" button inside #grammarSearchModal mode bar
        const origModeTab = document.getElementById('searchLangModeTab_original');
        if (origModeTab && origModeTab.parentElement && !document.getElementById('lfBetaRecipesModeBarBtn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'lfBetaRecipesModeBarBtn';
            btn.className = 'px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs shadow-sm transition cursor-pointer inline-flex items-center space-x-1.5 shrink-0';
            btn.title = 'Browse 44 1-Click Greek & Hebrew Syntax Recipes (Layperson Essentials + Advanced Exegesis)';
            btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles text-xs"></i><span>Syntax Recipes</span><span class="px-1.5 py-0.5 rounded-full bg-white/25 text-[10px] font-extrabold">44</span>';
            btn.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                ensureResponsiveRecipesModalDOM();
                if (typeof window.openBetaSyntaxRecipesModal === 'function') window.openBetaSyntaxRecipesModal(ev);
            });
            origModeTab.parentElement.appendChild(btn);
        }

        // 2. Always inject "Syntax Recipes (OT/NT)" button in #toolsSidebar right under Grammar Guide
        const sidebar = document.getElementById('toolsSidebar');
        if (sidebar && !document.getElementById('lfBetaRecipesSidebarBtn')) {
            const guideBtn = sidebar.querySelector('button[onclick*="openGrammarCompanionModal"]');
            if (guideBtn && guideBtn.parentElement) {
                const sBtn = document.createElement('button');
                sBtn.type = 'button';
                sBtn.id = 'lfBetaRecipesSidebarBtn';
                sBtn.className = 'glass-control w-full text-amber-800 dark:text-amber-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
                sBtn.title = 'Open 44 1-Click Greek & Hebrew Syntax Recipes (Layperson Essentials + Advanced Exegesis)';
                sBtn.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-wand-magic-sparkles text-amber-500 w-4 text-center"></i><span>Syntax Recipes (OT/NT)</span></span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">44</span>';
                sBtn.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    ensureResponsiveRecipesModalDOM();
                    if (typeof window.openBetaSyntaxRecipesModal === 'function') window.openBetaSyntaxRecipesModal(ev);
                });
                guideBtn.parentElement.insertBefore(sBtn, guideBtn.nextSibling);
            }
        }

        // 3. Inject a "Recipes" button inside #grammarResultsPopupModal header if not already present
        const resModal = document.getElementById('grammarResultsPopupModal');
        if (resModal && !document.getElementById('lfBetaRecipesResultsBtn')) {
            const editBtn = resModal.querySelector('button[onclick*="returnToGrammarFilterBuilder"]');
            if (editBtn && editBtn.parentElement) {
                const rBtn = document.createElement('button');
                rBtn.type = 'button';
                rBtn.id = 'lfBetaRecipesResultsBtn';
                rBtn.className = 'px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition cursor-pointer inline-flex items-center space-x-1.5 shrink-0';
                rBtn.title = 'Browse 44 Greek & Hebrew Syntax Recipes';
                rBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles text-[10px]"></i><span>Recipes</span>';
                rBtn.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    ensureResponsiveRecipesModalDOM();
                    if (typeof window.openBetaSyntaxRecipesModal === 'function') window.openBetaSyntaxRecipesModal(ev);
                });
                editBtn.parentElement.insertBefore(rBtn, editBtn.nextSibling);
            }
        }
    }

    // -------------------------------------------------------------------------
    // 12B. NATIVE TABLET & PHONE SYNTAX RECIPES SHEET + PHONE SEARCH POLISH
    // -------------------------------------------------------------------------
    function installTabletRecipesAndSearchEnhancements() {
        installSelfContainedSyntaxRecipesEngine();

        // 1. Swipe-down-to-dismiss on #lfBetaRecipesModal header / drag bar (native iOS/Android sheet feel)
        const bindRecipesSwipeDismiss = () => {
            const modal = ensureResponsiveRecipesModalDOM();
            if (!modal || modal.dataset.lfSwipeBound) return;
            const panel = modal.firstElementChild;
            if (!panel) return;
            modal.dataset.lfSwipeBound = '1';

            let dragging = false, startY = 0, lastDy = 0;
            panel.addEventListener('pointerdown', (e) => {
                if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
                if (e.target && e.target.closest && e.target.closest('#lfBetaRecipesList, input, button, select')) return;
                dragging = true;
                startY = e.clientY;
                lastDy = 0;
                panel.style.transition = 'none';
            }, { passive: true });
            panel.addEventListener('pointermove', (e) => {
                if (!dragging) return;
                const dy = e.clientY - startY;
                if (dy > 0) {
                    lastDy = dy;
                    panel.style.transform = `translate3d(0, ${Math.min(260, dy)}px, 0)`;
                }
            }, { passive: true });
            const endSwipe = () => {
                if (!dragging) return;
                dragging = false;
                panel.style.transition = 'transform 0.16s ease-out';
                panel.style.transform = '';
                if (lastDy > 68 && typeof window.closeBetaSyntaxRecipesMenu === 'function') {
                    window.closeBetaSyntaxRecipesMenu();
                }
            };
            panel.addEventListener('pointerup', endSwipe, { passive: true });
            panel.addEventListener('pointercancel', endSwipe, { passive: true });
        };
        bindRecipesSwipeDismiss();

        // 2. On narrow phones (< 768px), auto-collapse the desktop Drag-and-Drop canvas when empty
        //    so the Search bar, Syntax Recipes (44) button, Book/Ch filter & Results fit cleanly with zero cutoff!
        const collapseDragDropOnPhoneIfEmpty = () => {
            if (window.innerWidth >= 768) return;
            let hasNodes = false;
            try {
                hasNodes = (typeof dragDropCanvasNodes !== 'undefined' && Array.isArray(dragDropCanvasNodes) && dragDropCanvasNodes.length > 0) ||
                           (Array.isArray(window.dragDropCanvasNodes) && window.dragDropCanvasNodes.length > 0);
            } catch (e) {}
            if (!hasNodes) {
                if (typeof window.toggleDragDropWorkspaceVisibility === 'function') {
                    window.toggleDragDropWorkspaceVisibility(false);
                } else {
                    const wrap = document.getElementById('dragDropSearchWorkspaceWrap');
                    if (wrap) wrap.classList.add('hidden');
                    const lbl = document.getElementById('toggleDragDropWorkspaceBtnLabel');
                    if (lbl) lbl.textContent = 'Show Drag & Drop Builder';
                }
            }
        };

        if (typeof window.openGrammarSearchModal === 'function' && !window.openGrammarSearchModal.__lfTabletWrapped) {
            const origOpenSearch = window.openGrammarSearchModal;
            const wrappedOpenSearch = function (...args) {
                const ret = origOpenSearch.apply(this, args);
                injectSyntaxRecipesButtonsEverywhere();
                bindRecipesSwipeDismiss();
                collapseDragDropOnPhoneIfEmpty();
                // Scroll modal back to top cleanly on phone/tablet
                const panel = document.querySelector('#grammarSearchModal > .glass-panel');
                if (panel) panel.scrollTop = 0;
                return ret;
            };
            wrappedOpenSearch.__lfTabletWrapped = true;
            window.openGrammarSearchModal = wrappedOpenSearch;
            try { openGrammarSearchModal = wrappedOpenSearch; } catch (e) {}
        }

        // Also handle case where Search Modal is already open when tablet engine finishes booting
        const sm = document.getElementById('grammarSearchModal');
        if (sm && !sm.classList.contains('hidden')) {
            injectSyntaxRecipesButtonsEverywhere();
            collapseDragDropOnPhoneIfEmpty();
        }
    }

    // -------------------------------------------------------------------------
    // 13. INITIALIZATION
    // -------------------------------------------------------------------------
    function initTabletEngine() {
        syncOrientationClass();
        buildHandlesDOM();
        applyEditorReadLock(state.readLock, false);
        buildTabletActionBar();
        injectTurboToggleButton();
        installAsyncLexiconAccelerator();
        installNativeTapAndScrollEngine();
        initPortraitSplitSupport();
        registerLexFlowServiceWorker();
        injectInstallAppButtons();
        injectCompactTopMenuToggle();
        setBottomBarCollapsed(state.bottomBarCollapsed);
        installModeAndResearchSync();
        installLongPressHandler();
        installNativePinchZoomEngine();
        installTabletRecipesAndSearchEnhancements();

        if (!enhanceStudyDockForTouch()) {
            let tries = 0;
            const t = setInterval(() => {
                tries++;
                if (enhanceStudyDockForTouch() || tries > 25) clearInterval(t);
            }, 150);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(initTabletEngine, 180));
    } else {
        setTimeout(initTabletEngine, 180);
    }
})();
