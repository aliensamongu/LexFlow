/* ============================================================================
 * LexFlow Native Tablet Engine (v13 — Native 2-Finger Pinch-to-Zoom + Swipe-Down/Up Top Drawer + 60fps Touch — js/lexflow-tablet-mode.js)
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

    if (window.__lfTabletModeV13Loaded) return;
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
        html.lf-tablet-turbo .glass-panel {
            background: rgba(255, 255, 255, 0.98) !important;
            box-shadow: 0 3px 12px rgba(15, 23, 42, 0.08) !important;
            transition: none !important;
        }
        html.dark.lf-tablet-turbo .glass-panel {
            background: rgba(24, 24, 27, 0.98) !important;
            box-shadow: 0 3px 14px rgba(0, 0, 0, 0.45) !important;
        }
        html.lf-tablet-turbo .glass-subpanel,
        html.lf-tablet-turbo .glass-control:not(.lf-turbo-on) {
            background: rgba(248, 250, 252, 0.98) !important;
            transition: none !important;
        }
        html.dark.lf-tablet-turbo .glass-subpanel,
        html.dark.lf-tablet-turbo .glass-control:not(.lf-turbo-on) {
            background: rgba(39, 39, 42, 0.98) !important;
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
            z-index: 475 !important;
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
            header {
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

        html.lf-touch-device header { padding: 8px 10px !important; gap: 8px !important; }
        html.lf-touch-device header button,
        html.lf-touch-device header .lf-mode-pill,
        html.lf-touch-device header select { white-space: nowrap !important; min-height: 36px; }
        html.lf-touch-device .lf-kbd { display: none !important; }

        @media (max-width: 1180px) {
            #wordProcessorPane { padding-left: 1.1rem !important; padding-right: 1rem !important; }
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

        html.lf-touch-device #lfTopMoreBtn,
        html.lf-touch-device #lfTabletAccountBtn,
        html.lf-touch-device #sidebarToggleBtn {
            display: inline-flex !important;
            align-items: center;
            gap: 5px;
            width: auto !important;
        }
        html.lf-touch-device #lfTabletAccountBtn {
            margin-left: auto !important;
        }
        html.lf-touch-device #topAccountStatusLabel {
            display: inline !important;
        }

        /* Compact single-row header by default with bottom pull-down grab pill */
        html.lf-touch-device header {
            position: relative !important;
            padding: 6px 10px 14px 10px !important;
            gap: 6px !important;
            touch-action: pan-x !important;
        }
        html.lf-touch-device:not(.lf-top-expanded) header > div:not(:first-child) > div.glass-control { display: none !important; }
        html.lf-touch-device:not(.lf-top-expanded) header > div:first-child > button:not(#sidebarToggleBtn):not(#lfTopMoreBtn):not(#lfTabletAccountBtn) { display: none !important; }
        html.lf-touch-device:not(.lf-top-expanded) header > div:first-child {
            width: 100% !important;
            flex: 1 1 100% !important;
            justify-content: flex-start !important;
        }

        /* Pull-down / Swipe-up native grab pill along the bottom edge of <header> */
        html.lf-touch-device #lfHeaderSwipeGrip {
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

        /* Expanded Top Drawer floats OVER the page (position: fixed -> ZERO reflow of 31,000 verses!) */
        html.lf-touch-device.lf-top-expanded #lfHeaderBackdrop {
            display: block !important;
            position: fixed;
            inset: 0;
            z-index: 492;
            background: rgba(15, 23, 42, 0.36);
            touch-action: none;
        }
        html.lf-touch-device.lf-top-expanded header {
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
        html.lf-touch-device #flowEditor > div:not(.lex-chapter-banner),
        html.lf-touch-device #flowEditor > blockquote {
            font-size: calc(1.15rem * var(--lf-zoom-main, 1)) !important;
        }
        html.lf-touch-device #flowEditor > .lex-chapter-banner {
            font-size: calc(1.05rem * var(--lf-zoom-main, 1)) !important;
        }
        html.lf-touch-device body.hide-text-flow #flowEditor > div[data-verse-head="true"]::before {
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
            font-size: calc(17.5px * var(--lf-zoom-lxx, 1)) !important;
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

    function syncOrientationClass() {
        const portrait = isPortraitLayout();
        document.documentElement.classList.toggle('lf-is-portrait', portrait);
        const pane = document.getElementById('parallelOriginalPane');
        if (pane && !pane.classList.contains('hidden')) {
            document.body.classList.add('lf-parallel-open');
            if (portrait && state.portraitSplitMode === 'bottom') {
                pane.style.top = '';
                pane.style.height = '';
                pane.style.maxHeight = '';
            }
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
        window.addEventListener('resize', () => { syncOrientationClass(); onScrollSync(); }, { passive: true });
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
        syncOrientationClass();

        const isOpen = !pane.classList.contains('hidden');
        document.body.classList.toggle('lf-parallel-open', isOpen);
        if (!isOpen) return;

        if (isPortraitLayout() && state.portraitSplitMode === 'bottom') {
            pane.style.top = '';
            pane.style.height = '';
            pane.style.maxHeight = '';
        }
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
            const pill = e.target && e.target.closest && e.target.closest('.lf-mode-pill, [data-mode="read"], [data-mode="flow"], [data-mode="research"]');
            if (!pill) return;
            const mode = (pill.dataset && pill.dataset.mode) || (pill.textContent || '').trim().toLowerCase();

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
