/* ============================================================================
 * LexFlow Interactive Tutorial & On-Demand Refresher Studio (js/lexflow-tutorial.js)
 *
 * Self-contained interactive onboarding & modular refresher guide:
 * - 5 Focused Interactive Tracks (30 spotlight steps) covering every major studio
 * - Live 4-panel spotlight cutout (keeps highlighted controls natively clickable)
 * - Searchable Tutorial Hub & Step Picker so users can jump straight to any single
 *   topic or feature to refresh themselves anytime
 * - Contextual "?" buttons in Top Bar, Tools Sidebar, Diagram Studio & Study Mode
 * - Non-intrusive first-visit welcome card (saved in localStorage)
 * - Keyboard navigation: Left/Right arrows, Esc to close, Shift+? to open Hub
 * ============================================================================ */
(function () {
    'use strict';

    if (window.__lfTutorialLoaded) return;
    window.__lfTutorialLoaded = true;

    const PROGRESS_KEY = 'lexflow_tutorial_progress_v1';
    const WELCOME_KEY = 'lexflow_tutorial_welcome_seen_v1';
    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
    const MOD = isMac ? '⌘' : 'Ctrl+';

    /* =========================================================================
       1. PERSISTENT PROGRESS TRACKING
       ========================================================================= */
    function loadProgress() {
        try {
            const raw = localStorage.getItem(PROGRESS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    return {
                        completedTracks: Array.isArray(parsed.completedTracks) ? parsed.completedTracks : [],
                        visitedSteps: Array.isArray(parsed.visitedSteps) ? parsed.visitedSteps : []
                    };
                }
            }
        } catch (e) {}
        return { completedTracks: [], visitedSteps: [] };
    }

    function saveProgress(prog) {
        try {
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog));
        } catch (e) {}
    }

    function markStepVisited(stepId) {
        const p = loadProgress();
        if (!p.visitedSteps.includes(stepId)) {
            p.visitedSteps.push(stepId);
            saveProgress(p);
        }
    }

    function markTrackCompleted(trackId) {
        const p = loadProgress();
        if (!p.completedTracks.includes(trackId)) {
            p.completedTracks.push(trackId);
            saveProgress(p);
        }
    }

    function resetTutorialProgress() {
        try {
            localStorage.removeItem(PROGRESS_KEY);
        } catch (e) {}
        renderHubModalContent();
    }

    /* =========================================================================
       2. SAFE WORKSPACE HELPERS (PREPARE UI FOR EACH STEP WITHOUT DATA LOSS)
       ========================================================================= */
    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function ensureMainWorkspaceVisible() {
        try {
            if (typeof window.isLexFlowDiagramModeOpen === 'function' && window.isLexFlowDiagramModeOpen()) {
                if (typeof window.closeLexFlowDiagramMode === 'function') window.closeLexFlowDiagramMode();
            }
            if (typeof window.isLexFlowStudyModeOpen === 'function' && window.isLexFlowStudyModeOpen()) {
                if (typeof window.closeLexFlowStudyMode === 'function') window.closeLexFlowStudyMode();
            }
            if (typeof window.closeGrammarSearchModal === 'function') {
                const gm = document.getElementById('grammarSearchModal');
                if (gm && !gm.classList.contains('hidden')) window.closeGrammarSearchModal();
            }
            if (typeof window.toggleLexFlowAppearanceStudio === 'function') {
                window.toggleLexFlowAppearanceStudio(false);
            }
            // Exit Zen mode if top bar is hidden
            if (document.documentElement.classList.contains('lf-studio-zen')) {
                document.getElementById('lfZenRestoreCompactBtn')?.click();
            }
        } catch (e) {}
    }

    function setControlsDrawerOpen(shouldOpen) {
        const isOpen = document.documentElement.classList.contains('lf-studio-expanded');
        if (shouldOpen && !isOpen) {
            document.getElementById('lfStudioDrawerToggleBtn')?.click();
        } else if (!shouldOpen && isOpen) {
            document.getElementById('lfStudioDrawerToggleBtn')?.click();
        }
    }

    function setToolsSidebarOpen(shouldOpen) {
        const sb = document.getElementById('toolsSidebar');
        if (!sb) return;
        const isOpen = !sb.classList.contains('sidebar-collapsed');
        if (shouldOpen !== isOpen && typeof window.toggleToolsSidebar === 'function') {
            window.toggleToolsSidebar();
        }
    }

    function isElementVisible(el) {
        if (!el || !el.isConnected) return false;
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 4 && r.height > 4;
    }

    function resolveTargetElement(selectorOrList) {
        if (!selectorOrList) return null;
        const list = Array.isArray(selectorOrList) ? selectorOrList : [selectorOrList];
        for (let i = 0; i < list.length; i++) {
            const sel = list[i];
            if (!sel) continue;
            try {
                const el = document.querySelector(sel);
                if (isElementVisible(el)) return el;
            } catch (e) {}
        }
        return null;
    }

    /* =========================================================================
       3. TUTORIAL TRACKS & STEPS DEFINITION (5 TRACKS · 30 MODULAR STEPS)
       ========================================================================= */
    const TUTORIAL_TRACKS = [
        {
            id: 'quickstart',
            title: 'Quick Start & Navigation',
            shortTitle: 'Quick Start',
            icon: 'fa-rocket',
            accent: '#4f46e5',
            duration: '60 sec',
            summary: 'Learn the 5 workspace modes, Bible navigation, Reading & Theme Studio (Aa), Controls Drawer, and Zen Mode.',
            steps: [
                {
                    id: 'qs_modes',
                    title: '5 Dedicated Workspace Modes',
                    keywords: 'read flow diagram study research modes tabs switch',
                    selector: '#lfStudioModeSeg',
                    badge: 'Top Bar',
                    body: 'Switch smoothly between <strong>Read</strong> (clean Scripture reading), <strong>Flow</strong> (exegetical clause indentation), <strong>Diagram</strong> (Reed-Kellogg phrase diagrammer), <strong>Study</strong> (guided 4-step inductive method), and <strong>Research</strong> (side-by-side Greek &amp; Hebrew).',
                    tryHint: 'Tip: You can switch modes anytime without losing your place or notes.',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        setControlsDrawerOpen(false);
                        setToolsSidebarOpen(false);
                    }
                },
                {
                    id: 'qs_nav',
                    title: 'Jump to Any Book, Chapter, or Translation',
                    keywords: 'book chapter bible version translation preferred drag bsb ult net leb kjv',
                    selector: ['#lfStudioCommandBar .lf-st-nav', '#lfStudioBookSelect'],
                    badge: 'Navigation',
                    body: 'Use the Book and Chapter pickers (or arrows) to jump anywhere across all 66 books. Click the <strong>Bible version button</strong> to switch translations—or drag <code>⋮⋮</code> to the top of the list to set your <strong>★ Preferred Bible</strong>.',
                    tryHint: 'Try clicking the version pill to browse English, SBLGNT, and SRGNT texts.',
                    beforeEnter: () => { ensureMainWorkspaceVisible(); }
                },
                {
                    id: 'qs_appearance',
                    title: 'Reading Layout, Skins & System Fonts (Aa)',
                    keywords: 'aa theme skin font size paragraph verse headings dark mode paper parchment width',
                    selector: '#lfStudioAppearanceBtn',
                    badge: 'Appearance',
                    body: 'Open <strong>Aa</strong> to switch between <strong>Verse-by-Verse</strong> and <strong>Paragraphs</strong>, toggle Section Headings &amp; Verse Numbers, pick from <strong>8 theme skins</strong> (Frosted, Midnight, Parchment, Sepia, Forest, OLED), adjust font size, or enter any installed system font.',
                    actionLabel: 'Preview Aa Studio',
                    onAction: () => {
                        if (typeof window.toggleLexFlowAppearanceStudio === 'function') {
                            window.toggleLexFlowAppearanceStudio(true);
                        }
                    },
                    onLeave: () => {
                        if (typeof window.toggleLexFlowAppearanceStudio === 'function') {
                            window.toggleLexFlowAppearanceStudio(false);
                        }
                    },
                    beforeEnter: () => { ensureMainWorkspaceVisible(); }
                },
                {
                    id: 'qs_controls',
                    title: 'Unified Controls Drawer',
                    keywords: 'controls drawer toolbar power bar briefing compare tsk syntax split',
                    selector: '#lfStudioDrawerToggleBtn',
                    badge: 'Controls',
                    body: 'Click <strong>Controls</strong> to expand all phrasing, Chapter Briefing, Compare &amp; TSK, Syntax Split, Flowchart, and Study Dock buttons in one clean drawer—then collapse it again for an uncluttered page.',
                    actionLabel: 'Toggle Controls Drawer',
                    onAction: () => { setControlsDrawerOpen(!document.documentElement.classList.contains('lf-studio-expanded')); },
                    beforeEnter: () => { ensureMainWorkspaceVisible(); }
                },
                {
                    id: 'qs_tools',
                    title: 'Tools Sidebar, Projects & Devotionals',
                    keywords: 'tools sidebar projects devotional wels horner 365 maps grammar pdf export',
                    selector: '#lfStudioToolsBtn',
                    badge: 'Sidebar',
                    body: 'Open <strong>Tools</strong> for the In-App Grammar Guide, 44 Syntax Recipes, Visual Analytics, Bible Maps &amp; Photos, Master Notes, Devotional Reading Plans, PDF Export, and saved <strong>Workspace Projects</strong>.',
                    actionLabel: 'Peek at Tools Sidebar',
                    onAction: () => { setToolsSidebarOpen(true); },
                    onLeave: () => { setToolsSidebarOpen(false); },
                    beforeEnter: () => { ensureMainWorkspaceVisible(); setControlsDrawerOpen(false); }
                },
                {
                    id: 'qs_zen',
                    title: 'Distraction-Free Zen Mode & Shortcuts',
                    keywords: 'zen hide bar full screen shortcut keyboard settings',
                    selector: '#lfStudioZenBtn',
                    badge: 'Focus',
                    body: `Click the up-chevron (or press <strong>${MOD}\\</strong>) to hide the top bar completely for distraction-free reading. A slim floating pill at the top-right brings the bar back anytime. You can also reopen this tutorial anytime via the <strong>?</strong> button.`,
                    beforeEnter: () => { ensureMainWorkspaceVisible(); setToolsSidebarOpen(false); }
                }
            ]
        },
        {
            id: 'flow',
            title: 'Thought Flow & Phrasing',
            shortTitle: 'Thought Flow',
            icon: 'fa-diagram-project',
            accent: '#0f766e',
            duration: '2 min',
            summary: 'Split clauses, indent subordinate thoughts, label logical relationships, auto-split passages, and open the Sermon Editor.',
            steps: [
                {
                    id: 'fl_mode',
                    title: 'Enter Thought Flow Mode',
                    keywords: 'flow mode indent text flow enable',
                    selector: '#lfStudioModeSeg [data-st-mode="flow"]',
                    badge: 'Step 1',
                    body: 'Click <strong>Flow</strong> to reveal clause indentation, subordination connector lines, drag handles, and semantic relationship labels. Your borders automatically expand to full width so deeply indented clauses stay readable.',
                    actionLabel: 'Switch to Flow Mode',
                    onAction: () => {
                        if (typeof window.toggleTextFlowVisibility === 'function') window.toggleTextFlowVisibility(true);
                    },
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.toggleTextFlowVisibility === 'function') window.toggleTextFlowVisibility(true);
                        setControlsDrawerOpen(true);
                    }
                },
                {
                    id: 'fl_keys',
                    title: 'Split, Indent & Outdent Any Verse',
                    keywords: 'shift enter split tab shift tab indent outdent keyboard clause phrasing',
                    selector: ['#wordProcessorPane', '#flowEditor'],
                    badge: 'Core Editing',
                    body: 'Click anywhere inside a verse in the editor:<br>• <strong>Shift + Enter</strong> splits the clause onto a new line (or adds a blank thought spacer at the start/end of a line)<br>• <strong>Tab</strong> indents a subordinate clause; <strong>Shift + Tab</strong> outdents it<br>• Drag the left grip handles to indent or align parallel lists smoothly.',
                    tryHint: 'Tip: Right-click any clause for Attach Below, Exegetical Notes, and Lexicon lookup.',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.toggleTextFlowVisibility === 'function') window.toggleTextFlowVisibility(true);
                        setControlsDrawerOpen(false);
                    }
                },
                {
                    id: 'fl_arrows_labels',
                    title: 'Arrows, Semantic Labels & Undo / Redo',
                    keywords: 'arrows labels semantic purpose ground result undo redo ctrl z',
                    selector: ['#toggleSubArrowsBtn', '#lfStudioDrawer'],
                    badge: 'Visual Clarity',
                    body: `Toggle <strong>Arrows</strong> or <strong>Labels</strong> on/off independently while keeping your indented text flow intact. Every phrasing edit supports full <strong>Undo / Redo</strong> (<strong>${MOD}Z</strong> / <strong>${MOD}Shift+Z</strong>).`,
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.toggleTextFlowVisibility === 'function') window.toggleTextFlowVisibility(true);
                        setControlsDrawerOpen(true);
                    }
                },
                {
                    id: 'fl_autosplit',
                    title: '1-Click NT Syntax Split & English Split',
                    keywords: 'nt syntax split english split macula greek tree 7 rules auto split',
                    selector: ['#lfQuickNtSplitToolbarBtn', '#lfQuickEnglishSplitToolbarBtn', '#lfPowerQuickBar'],
                    badge: 'Smart Split',
                    body: 'Want a head start? <strong>NT Syntax Split</strong> uses MACULA Greek syntax trees to preview &amp; subordinate New Testament passages at 3 depth levels. <strong>English Split</strong> applies 7 grammatical rules across any OT or NT range—100% editable and undoable.',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        setControlsDrawerOpen(true);
                    }
                },
                {
                    id: 'fl_briefing_wb',
                    title: 'Chapter Briefing & 6-Version Compare + TSK',
                    keywords: 'chapter briefing repeated roots imperatives tsk cross references compare versions',
                    selector: ['#lfQuickBriefingToolbarBtn', '#lfQuickVerseWbToolbarBtn', '#lfPowerQuickBar'],
                    badge: 'Exegesis',
                    body: '<strong>Chapter Briefing</strong> scans the active chapter for repeated Greek/Hebrew roots, imperatives, OT-in-NT links, and grammar spotlights. <strong>Compare &amp; TSK</strong> diffs English versions side-by-side with 340,000+ Treasury of Scripture Knowledge cross-references.',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        setControlsDrawerOpen(true);
                    }
                },
                {
                    id: 'fl_flowchart',
                    title: 'Flowchart, Big Idea & Sermon / Lesson Editor',
                    keywords: 'flowchart big idea anchor truth sermon editor lesson wysiwyg outline word pdf',
                    selector: ['#lfFlowOpenBtn', '#lfStudioDrawer'],
                    badge: 'Preaching & Teaching',
                    body: 'Open <strong>Flowchart &amp; Big Idea</strong> to turn your indented clauses into an interactive tree diagram, mark the <strong>★ Anchor Truth</strong>, draft your Exegetical &amp; Homiletical Idea, and launch the full-screen <strong>Sermon / Lesson Editor</strong> with Word &amp; PDF export.',
                    onLeave: () => { setControlsDrawerOpen(false); },
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        setControlsDrawerOpen(true);
                    }
                }
            ]
        },
        {
            id: 'languages',
            title: 'Original Languages & Greek MSS',
            shortTitle: 'Greek & Hebrew',
            icon: 'fa-language',
            accent: '#7c3aed',
            duration: '2 min',
            summary: 'Use Side-by-Side Hebrew/Greek, Thayer’s/BDB/LSJ lexicons, and the 6-Edition Greek Critical Apparatus (including Movable ν).',
            steps: [
                {
                    id: 'lg_research',
                    title: 'Side-by-Side Original Language (Research Mode)',
                    keywords: 'research mode parallel original hebrew wlc greek srgnt hover lock',
                    selector: '#lfStudioModeSeg [data-st-mode="research"]',
                    badge: 'Parallel View',
                    body: `Click <strong>Research</strong> to open the Original Language pane (WLC Hebrew in OT, SRGNT Greek in NT) right alongside your English text. Hover any word to highlight its match across both panes, or <strong>${MOD}Click</strong> a word to lock it.`,
                    actionLabel: 'Open Research Mode',
                    onAction: () => {
                        if (typeof window.toggleTextFlowVisibility === 'function') window.toggleTextFlowVisibility(false);
                        if (typeof window.toggleParallelOriginalPane === 'function') window.toggleParallelOriginalPane(true);
                    },
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        setControlsDrawerOpen(false);
                        if (typeof window.toggleTextFlowVisibility === 'function') window.toggleTextFlowVisibility(false);
                        if (typeof window.toggleParallelOriginalPane === 'function') window.toggleParallelOriginalPane(true);
                    }
                },
                {
                    id: 'lg_parallel_bar',
                    title: 'Live Word Inspector & Lexicon Pop-Outs',
                    keywords: 'thayers abbott smith bdb gesenius lsj lexicon dictionary hover inspector',
                    selector: ['#parallelOriginalPane', '#wordProcessorPane'],
                    badge: 'Lexicons',
                    body: 'Select any word in the English or Original pane to open <strong>Thayer’s</strong> &amp; <strong>Abbott-Smith</strong> (NT), <strong>BDB</strong> &amp; <strong>Gesenius</strong> (OT), or <strong>LSJ (1940)</strong>. Lexicons float cleanly above your workspace—press <code>Esc</code> to close and return right where you were.',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.toggleParallelOriginalPane === 'function') window.toggleParallelOriginalPane(true);
                    }
                },
                {
                    id: 'lg_dock',
                    title: 'Open the Right-Hand Study Dock',
                    keywords: 'study dock compare translations notes lexicon resize font size',
                    selector: '#lfStudyDock',
                    badge: 'Study Dock',
                    body: `The <strong>Study Dock</strong> (shortcut <strong>${MOD}Shift+D</strong>) sits beside your Bible with tabs for <strong>Lexicon</strong>, <strong>Compare</strong>, and <strong>Notes</strong>. Drag its left edge to resize it or use <strong>A− / A+</strong> at the top to scale its reading text.`,
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.toggleParallelOriginalPane === 'function') window.toggleParallelOriginalPane(false);
                        if (typeof window.lfOpenStudyDock === 'function') window.lfOpenStudyDock('compare');
                    }
                },
                {
                    id: 'lg_compare_eng',
                    title: 'English Multi-Version Compare & Divergence',
                    keywords: 'english compare translations divergence unique wording top 5 preferred',
                    selector: ['#lfStudyDock [data-cmp-kind="english"]', '#lfCompareTransPills'],
                    badge: 'English Diff',
                    body: 'In <strong>Compare → English</strong>, compare your Top 5 Preferred Bibles (or All 12) for any verse. Click any verse in the main workspace to sync instantly, and toggle <strong>Diffs: On</strong> to spotlight unique wording across translations.',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.lfOpenStudyDock === 'function') window.lfOpenStudyDock('compare');
                        document.querySelector('#lfStudyDock [data-cmp-kind="english"]')?.click();
                    }
                },
                {
                    id: 'lg_compare_greek',
                    title: 'Greek MSS Critical Editions Compare (6 Editions)',
                    keywords: 'greek mss sblgnt srgnt nestle 1904 tischendorf westcott hort rp2018 byzantine textual variants',
                    selector: ['#lfStudyDock [data-cmp-kind="greek"]', '#lfCompareGreekBaseRow'],
                    badge: 'Greek MSS',
                    body: 'Switch to <strong>Greek MSS</strong> to compare <strong>SBLGNT</strong>, <strong>SRGNT</strong>, <strong>Nestle 1904</strong>, <strong>Tischendorf 8th</strong>, <strong>Westcott–Hort</strong>, and <strong>RP 2018 (Byzantine)</strong> side-by-side against whichever <strong>Base Edition</strong> you pick.',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.lfOpenStudyDock === 'function') window.lfOpenStudyDock('compare');
                        document.querySelector('#lfStudyDock [data-cmp-kind="greek"]')?.click();
                    }
                },
                {
                    id: 'lg_greek_colors',
                    title: '4-Color Textual Diff Key (Including Movable ν)',
                    keywords: 'movable nu yellow word blue underline order green form dashed underline popover',
                    selector: '#lfCompareContent',
                    badge: 'Diff Legend',
                    body: 'Every difference is color-coded and explained on hover/tap:<br>• <span style="background:rgba(253,224,71,0.55);color:#713f12;padding:0 5px;border-radius:4px;font-weight:700;">Yellow</span> — Different word, addition, or <code>[–]</code> omission<br>• <span style="text-decoration:underline #2563eb 2.5px;text-underline-offset:3px;font-weight:700;">Blue underline</span> — Word order transposition<br>• <span style="background:rgba(134,239,172,0.5);color:#14532d;padding:0 5px;border-radius:4px;font-weight:700;">Light green</span> — Same word, different grammatical form<br>• <span style="text-decoration:underline dashed #16a34a 2px;text-underline-offset:3px;font-weight:700;">Green dashed</span> — <strong>Movable ν</strong> spelling variant (e.g. <em>εἶπεν / εἶπε</em>).',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.lfOpenStudyDock === 'function') window.lfOpenStudyDock('compare');
                        document.querySelector('#lfStudyDock [data-cmp-kind="greek"]')?.click();
                    }
                }
            ]
        },
        {
            id: 'diagram',
            title: 'Phrase Diagram Studio',
            shortTitle: 'Diagram Studio',
            icon: 'fa-sitemap',
            accent: '#0284c7',
            duration: '2.5 min',
            summary: 'Master Reed-Kellogg phrase diagramming: passage chips, splitting/multi-selecting words, compound forks, grouping/locking, and expandable canvas.',
            steps: [
                {
                    id: 'dg_passage',
                    title: 'Live Passage Bar & Paste Any Translation',
                    keywords: 'diagram passage load paste esv niv nasb ehv csb custom version',
                    selector: ['#lfDiagTopPassageInput', '#lfDiagTopPasteBtn'],
                    badge: 'Passage Loader',
                    body: 'Type any Bible reference (like <em>Hebrews 1:1-4</em> or <em>Romans 8:1-4</em>) and the Passage Chips update automatically. Studying from ESV, NIV, NASB, or EHV? Click <strong>Paste Text</strong> to paste any translation and turn it straight into chips.',
                    beforeEnter: () => {
                        if (typeof window.openLexFlowDiagramMode === 'function') window.openLexFlowDiagramMode();
                    }
                },
                {
                    id: 'dg_chips',
                    title: 'Passage Chips: Phrases, Words, Split & Multi-Select',
                    keywords: 'chips phrases words split merge multi select shift click drag append',
                    selector: '#lfDiagLeftPanel',
                    badge: 'Passage Chips',
                    body: `Click or drag chips directly onto the canvas (or onto an existing line to <strong>append</strong>).<br>• In <strong>Phrases</strong> mode, hold <strong>${MOD}Click</strong> between words (or click <strong>Split / Merge</strong>) to break a chip apart or join neighbors.<br>• In <strong>Words</strong> mode, turn on <strong>Multi-Select</strong> (or <strong>Shift+Click</strong>) to grab multiple words at once.`,
                    beforeEnter: () => {
                        if (typeof window.openLexFlowDiagramMode === 'function') window.openLexFlowDiagramMode();
                        const lp = document.getElementById('lfDiagLeftPanel');
                        if (lp && lp.classList.contains('collapsed')) document.getElementById('lfDiagToggleLeftBtn')?.click();
                    }
                },
                {
                    id: 'dg_shapes',
                    title: 'Add Blank Reed-Kellogg Shapes & Compound Forks',
                    keywords: 'baseline l-shelf compound fork join stack vertical conjunction dashed oval label',
                    selector: '#lfDiagramModeOverlay .lf-diag-toolbar',
                    badge: 'Shape Palette',
                    body: 'Add <strong>Baselines</strong>, <strong>L-Shelves</strong>, <strong>Compound Forks / Joins / Stacks</strong> (with dynamic <code>+ Branch</code>), dashed conjunction lines, <strong>L-Returns</strong>, <strong>Highlight Ovals</strong>, and <strong>Text Labels</strong>. Double-click any line on the canvas to type directly in place.',
                    beforeEnter: () => {
                        if (typeof window.openLexFlowDiagramMode === 'function') window.openLexFlowDiagramMode();
                    }
                },
                {
                    id: 'dg_expand',
                    title: 'Auto-Expanding Canvas, Zoom & Trim',
                    keywords: 'expand canvas space zoom trim top space left space edge scroll big passage',
                    selector: ['#lfDiagExpandSpaceBtn', '#lfDiagZoomResetBtn', '#lfDiagScroll'],
                    badge: 'Expandable Sheet',
                    body: 'Never run out of room! Dragging any shape or phrase chip near the right or bottom edge <strong>automatically expands</strong> the canvas and smoothly scrolls with you. You can also click <strong>+ Space</strong>, the subtle edge tabs (<strong>+ Expand Right / Down</strong>), <strong>Zoom (− / +)</strong>, or <strong>Trim</strong> to tighten blank margin.',
                    beforeEnter: () => {
                        if (typeof window.openLexFlowDiagramMode === 'function') window.openLexFlowDiagramMode();
                    }
                },
                {
                    id: 'dg_group_lock',
                    title: 'Box-Select, Group, Lock & Top/Left Space',
                    keywords: 'marquee select group lock unlock align left nudge arrow keys top space left space',
                    selector: '#lfDiagInspector',
                    badge: 'Inspector Bar',
                    body: `Drag across empty canvas space to <strong>box-select</strong> multiple shapes at once. Then use the bottom bar to <strong>Group Together</strong> (<strong>${MOD}G</strong>), <strong>Lock Group</strong> (<strong>${MOD}L</strong>) so finished clauses don’t shift, <strong>Align Left</strong>, or add <strong>+ Top / + Left Space</strong>.`,
                    beforeEnter: () => {
                        if (typeof window.openLexFlowDiagramMode === 'function') window.openLexFlowDiagramMode();
                    }
                },
                {
                    id: 'dg_notes_export',
                    title: 'Save Multiple Diagrams, Syntax Notes & Tight-Cropped PNG',
                    keywords: 'save diagram rename new export png master notes syntax notes',
                    selector: ['#lfDiagDocSelect', '#lfDiagExportPngBtn'],
                    badge: 'Save & Export',
                    body: `Switch between saved diagrams anytime, save with <strong>${MOD}S</strong>, open the collapsible <strong>Syntax Notes</strong> drawer, send directly <strong>To Notes</strong>, or export a crisp <strong>PNG</strong>—which automatically crops tightly around your diagram even on a huge expanded canvas.`,
                    beforeEnter: () => {
                        if (typeof window.openLexFlowDiagramMode === 'function') window.openLexFlowDiagramMode();
                    }
                }
            ]
        },
        {
            id: 'study_search',
            title: 'Inductive Study & Syntax Search',
            shortTitle: 'Study & Search',
            icon: 'fa-graduation-cap',
            accent: '#d97706',
            duration: '2 min',
            summary: 'Walk through the 4-stage Inductive Bible Study studio, 44 1-Click Greek/Hebrew Syntax Recipes, Drag-and-Drop Search, and Visual Analytics.',
            steps: [
                {
                    id: 'ss_stepper',
                    title: 'Guided 4-Stage Inductive Study Stepper',
                    keywords: 'study mode inductive observation context interpretation application locked stepper',
                    selector: '#lfStudyModeOverlay .lf-sm-stepper',
                    badge: 'Study Mode',
                    body: 'Inductive Study Mode guides you through <strong>1. Observation → 2. Context → 3. Interpretation → 4. Application</strong>. Each stage unlocks after you complete the core checkpoints of the previous stage, keeping observation and context ahead of application.',
                    beforeEnter: () => {
                        if (typeof window.openLexFlowStudyMode === 'function') window.openLexFlowStudyMode();
                    }
                },
                {
                    id: 'ss_obs',
                    title: 'Step 1: Observation Markup & Custom Themes',
                    keywords: 'observation highlight circle box underline wavy themes tally markup',
                    selector: ['#lfObsCanvas', '#lfStudyModeOverlay .lf-sm-body'],
                    badge: 'Observation',
                    body: 'Click any word—or click &amp; drag across a phrase—to mark it with Highlights, Underlines, Circles, Boxes, or Wavy lines tied to themes like <strong>Theology</strong>, <strong>Christ</strong>, or custom themes you create. Every marked phrase tallies automatically on the right.',
                    beforeEnter: () => {
                        if (typeof window.openLexFlowStudyMode === 'function') window.openLexFlowStudyMode();
                    }
                },
                {
                    id: 'ss_report',
                    title: 'Context Rings, Bridge & Study Guide Export',
                    keywords: 'concentric circles context hermeneutical bridge speck study guide export pdf markdown',
                    selector: ['#lfSmReportBtn', '#lfSmCompleteStepBtn'],
                    badge: 'Finish & Export',
                    body: 'As you unlock Steps 2–4, you’ll map the <strong>5 Concentric Circles of Context</strong>, write your <strong>Main Point / Big Idea</strong>, and cross the <strong>Hermeneutical Bridge</strong> (Original Audience → Today). Click <strong>Study Guide</strong> anytime to print, copy Markdown, or send to Master Notes.',
                    beforeEnter: () => {
                        if (typeof window.openLexFlowStudyMode === 'function') window.openLexFlowStudyMode();
                    }
                },
                {
                    id: 'ss_search_modes',
                    title: 'English & Original-Language Syntax Search',
                    keywords: 'grammar search syntax english original greek hebrew transliteration within before next',
                    selector: ['#searchLangModeTab_original', '#grammarSearchInput'],
                    badge: 'Search Studio',
                    body: 'Open the magnifying glass search icon anytime to search English text OR Greek/Hebrew morphology (including plain Roman transliteration like <code>agapao</code> or <code>chesed</code>). Supports plain-English operators like <code>WITHIN 3</code>, <code>BEFORE</code>, <code>NEXT</code>, and <code>XOR</code>.',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.openGrammarSearchModal === 'function') window.openGrammarSearchModal();
                    }
                },
                {
                    id: 'ss_recipes',
                    title: '44 One-Click Greek & Hebrew Syntax Recipes',
                    keywords: '44 syntax recipes granville sharp colwell periphrastic infinitive absolute hiphil jussive templates',
                    selector: ['#lfBetaRecipesBtn', '#lfBetaRecipesModeBarBtn'],
                    badge: '44 Recipes',
                    body: 'Click <strong>Syntax Recipes (44)</strong> to run ready-made searches—from Layperson Essentials (<em>"Keep On Doing"</em>, <em>"Never, Ever!"</em>, <em>Causative Hiphil</em>) to Advanced Exegesis (<em>Infinitive Absolute</em>, <em>Granville Sharp</em>, <em>Colwell’s Pattern</em>).',
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.openGrammarSearchModal === 'function') window.openGrammarSearchModal();
                    }
                },
                {
                    id: 'ss_dragdrop',
                    title: 'Drag-and-Drop Builder, Saved Templates & Analytics',
                    keywords: 'drag and drop construct chain same root agreement save template visual analytics charts',
                    selector: '#dragDropSearchWorkspaceWrap',
                    badge: 'Construct Builder',
                    body: 'Drag elements like <strong>Verb</strong>, <strong>Noun</strong>, <strong>Participle</strong>, or <strong>Article</strong> into the Search Window, click the <strong>link pill</strong> between them for <em>Adjacent / Same Root / Agreement</em>, click <strong>Save Template</strong> to reuse anytime, or chart results in <strong>Visual Analytics</strong>.',
                    onLeave: () => {
                        if (typeof window.closeGrammarSearchModal === 'function') window.closeGrammarSearchModal();
                    },
                    beforeEnter: () => {
                        ensureMainWorkspaceVisible();
                        if (typeof window.openGrammarSearchModal === 'function') window.openGrammarSearchModal();
                    }
                }
            ]
        }
    ];

    function getAllStepsFlat() {
        const out = [];
        TUTORIAL_TRACKS.forEach((tr) => {
            tr.steps.forEach((st, idx) => {
                out.push({ track: tr, step: st, stepIdx: idx });
            });
        });
        return out;
    }

    /* =========================================================================
       4. TUTORIAL STYLES
       ========================================================================= */
    function ensureTutorialStyles() {
        if (document.getElementById('lfTutorialStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfTutorialStyles';
        st.textContent = `
            /* 4-Panel Spotlight Backdrop (leaves highlighted control 100% clickable!) */
            .lf-tut-dim-pane {
                position: fixed;
                z-index: 2147483630;
                background: rgba(2, 6, 23, 0.58);
                display: none;
                transition: top 0.16s ease, left 0.16s ease, width 0.16s ease, height 0.16s ease;
            }
            .lf-tut-dim-pane.open { display: block; }

            #lfTutSpotlightRing {
                position: fixed;
                z-index: 2147483632;
                display: none;
                pointer-events: none;
                border-radius: 12px;
                border: 2.5px solid #818cf8;
                box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.28), 0 0 24px rgba(99, 102, 241, 0.45);
                transition: top 0.16s ease, left 0.16s ease, width 0.16s ease, height 0.16s ease;
            }
            #lfTutSpotlightRing.open { display: block; }

            /* Floating Tour Instruction Card */
            #lfTutCard {
                position: fixed;
                z-index: 2147483636;
                display: none;
                width: min(390px, calc(100vw - 24px));
                border-radius: 18px;
                background: #ffffff;
                color: #0f172a;
                border: 1.5px solid rgba(99, 102, 241, 0.45);
                box-shadow: 0 24px 60px rgba(2, 6, 23, 0.42);
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                overflow: hidden;
            }
            html.dark #lfTutCard {
                background: #111827;
                color: #f1f5f9;
                border-color: rgba(129, 140, 248, 0.55);
            }
            #lfTutCard.open { display: block; }

            .lf-tut-card-hdr {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 11px 14px 9px 14px;
                border-bottom: 1px solid rgba(148, 163, 184, 0.22);
                background: linear-gradient(135deg, rgba(79, 70, 229, 0.09), rgba(14, 165, 233, 0.07));
            }
            .lf-tut-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 2px 8px;
                border-radius: 999px;
                font-size: 10.5px;
                font-weight: 800;
                letter-spacing: 0.02em;
            }
            .lf-tut-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                height: 30px;
                padding: 0 11px;
                border-radius: 9px;
                border: 1px solid rgba(148, 163, 184, 0.38);
                background: rgba(148, 163, 184, 0.12);
                color: inherit;
                font-family: inherit;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.13s ease;
                white-space: nowrap;
            }
            .lf-tut-btn:hover {
                border-color: #6366f1;
                background: rgba(99, 102, 241, 0.14);
            }
            .lf-tut-btn.primary {
                background: #4f46e5;
                border-color: #4f46e5;
                color: #ffffff;
            }
            .lf-tut-btn.primary:hover { background: #4338ca; }
            .lf-tut-btn.emerald {
                background: #059669;
                border-color: #059669;
                color: #ffffff;
            }
            .lf-tut-btn.emerald:hover { background: #047857; }
            .lf-tut-btn:disabled { opacity: 0.45; cursor: not-allowed; }

            /* Tutorial Hub Modal (Browse Tracks + Pick Any Specific Step) */
            #lfTutHubBackdrop {
                position: fixed;
                inset: 0;
                z-index: 2147483638;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 14px;
                background: rgba(2, 6, 23, 0.62);
                backdrop-filter: blur(4px);
                -webkit-backdrop-filter: blur(4px);
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
            }
            #lfTutHubBackdrop.open { display: flex; }

            #lfTutHubDialog {
                width: min(880px, 96vw);
                max-height: 90dvh;
                border-radius: 20px;
                background: #ffffff;
                color: #0f172a;
                border: 1.5px solid rgba(99, 102, 241, 0.42);
                box-shadow: 0 28px 72px rgba(2, 6, 23, 0.45);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            html.dark #lfTutHubDialog {
                background: #111827;
                color: #f1f5f9;
                border-color: rgba(129, 140, 248, 0.48);
            }

            .lf-tut-track-card {
                border-radius: 14px;
                border: 1.5px solid rgba(148, 163, 184, 0.28);
                background: rgba(248, 250, 252, 0.85);
                padding: 12px 14px;
                display: flex;
                flex-direction: column;
                gap: 8px;
                transition: border-color 0.14s ease, box-shadow 0.14s ease;
            }
            html.dark .lf-tut-track-card {
                background: rgba(31, 41, 55, 0.72);
                border-color: rgba(75, 85, 99, 0.55);
            }
            .lf-tut-track-card:hover {
                border-color: var(--tr-col, #6366f1);
            }

            .lf-tut-step-list {
                display: none;
                flex-direction: column;
                gap: 4px;
                padding-top: 8px;
                border-top: 1px dashed rgba(148, 163, 184, 0.35);
            }
            .lf-tut-step-list.open { display: flex; }

            .lf-tut-step-jump {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                width: 100%;
                text-align: left;
                padding: 6px 9px;
                border-radius: 9px;
                border: 1px solid transparent;
                background: rgba(148, 163, 184, 0.08);
                color: inherit;
                font-size: 11.5px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.12s ease;
            }
            .lf-tut-step-jump:hover {
                background: rgba(99, 102, 241, 0.14);
                border-color: rgba(99, 102, 241, 0.38);
            }

            /* Non-Intrusive First-Visit Welcome Toast Card */
            #lfTutWelcomeCard {
                position: fixed;
                right: 18px;
                bottom: max(18px, env(safe-area-inset-bottom));
                z-index: 2147483620;
                width: min(345px, calc(100vw - 24px));
                border-radius: 16px;
                background: #ffffff;
                color: #0f172a;
                border: 1.5px solid rgba(99, 102, 241, 0.45);
                box-shadow: 0 20px 50px rgba(2, 6, 23, 0.30);
                padding: 13px 15px;
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                display: none;
                flex-direction: column;
                gap: 9px;
            }
            html.dark #lfTutWelcomeCard {
                background: #111827;
                color: #f1f5f9;
                border-color: rgba(129, 140, 248, 0.5);
            }
            #lfTutWelcomeCard.open { display: flex; }

            /* Step Jump Dropdown inside Active Tour Card */
            .lf-tut-step-select {
                height: 26px;
                max-width: 175px;
                border-radius: 8px;
                border: 1px solid rgba(148, 163, 184, 0.38);
                background: rgba(148, 163, 184, 0.10);
                color: inherit;
                font-size: 11px;
                font-weight: 700;
                padding: 0 6px;
                outline: none;
                cursor: pointer;
            }
            html.dark .lf-tut-step-select option {
                background: #18181b;
                color: #f8fafc;
            }
        `;
        document.head.appendChild(st);
    }

    /* =========================================================================
       5. ACTIVE TOUR ENGINE (4-PANEL CUTOUT + AUTO-POSITIONING + INTERACTION)
       ========================================================================= */
    const tourState = {
        active: false,
        fullTourMode: false,
        trackIdx: 0,
        stepIdx: 0,
        repositionTimer: 0,
        currentStepObj: null
    };

    function ensureTourDOM() {
        ensureTutorialStyles();
        if (!document.getElementById('lfTutDimTop')) {
            ['Top', 'Bottom', 'Left', 'Right'].forEach((side) => {
                const d = document.createElement('div');
                d.id = `lfTutDim${side}`;
                d.className = 'lf-tut-dim-pane';
                d.addEventListener('click', (e) => {
                    e.stopPropagation();
                });
                document.body.appendChild(d);
            });
        }
        if (!document.getElementById('lfTutSpotlightRing')) {
            const ring = document.createElement('div');
            ring.id = 'lfTutSpotlightRing';
            document.body.appendChild(ring);
        }
        if (!document.getElementById('lfTutCard')) {
            const card = document.createElement('div');
            card.id = 'lfTutCard';
            card.setAttribute('role', 'dialog');
            card.setAttribute('aria-label', 'LexFlow Interactive Tutorial');
            document.body.appendChild(card);
        }
    }

    function positionSpotlightAndCard() {
        if (!tourState.active || !tourState.currentStepObj) return;
        const step = tourState.currentStepObj;
        const target = resolveTargetElement(step.selector);

        const dimTop = document.getElementById('lfTutDimTop');
        const dimBottom = document.getElementById('lfTutDimBottom');
        const dimLeft = document.getElementById('lfTutDimLeft');
        const dimRight = document.getElementById('lfTutDimRight');
        const ring = document.getElementById('lfTutSpotlightRing');
        const card = document.getElementById('lfTutCard');
        if (!dimTop || !card) return;

        const vw = window.innerWidth;
        const vh = window.innerHeight;

        if (target) {
            const rect = target.getBoundingClientRect();
            const pad = 6;
            const left = Math.max(0, Math.round(rect.left - pad));
            const top = Math.max(0, Math.round(rect.top - pad));
            const right = Math.min(vw, Math.round(rect.right + pad));
            const bottom = Math.min(vh, Math.round(rect.bottom + pad));
            const w = Math.max(0, right - left);
            const h = Math.max(0, bottom - top);

            // 4 dim panes surrounding the cutout
            dimTop.style.cssText = `top:0;left:0;width:${vw}px;height:${top}px;`;
            dimBottom.style.cssText = `top:${bottom}px;left:0;width:${vw}px;height:${Math.max(0, vh - bottom)}px;`;
            dimLeft.style.cssText = `top:${top}px;left:0;width:${left}px;height:${h}px;`;
            dimRight.style.cssText = `top:${top}px;left:${right}px;width:${Math.max(0, vw - right)}px;height:${h}px;`;
            [dimTop, dimBottom, dimLeft, dimRight].forEach((p) => p.classList.add('open'));

            ring.style.left = `${left}px`;
            ring.style.top = `${top}px`;
            ring.style.width = `${w}px`;
            ring.style.height = `${h}px`;
            ring.classList.add('open');

            // Position instruction card smartly near the spotlight without covering it
            const cw = card.offsetWidth || Math.min(390, vw - 24);
            const ch = card.offsetHeight || 220;
            const gap = 14;

            let cardTop = bottom + gap;
            let cardLeft = left + (w / 2) - (cw / 2);

            if (cardTop + ch > vh - 14) {
                // Try above target
                if (top - gap - ch >= 14) {
                    cardTop = top - gap - ch;
                } else if (right + gap + cw <= vw - 14) {
                    // Place to right of target
                    cardLeft = right + gap;
                    cardTop = Math.max(14, Math.min(vh - ch - 14, top + (h / 2) - (ch / 2)));
                } else if (left - gap - cw >= 14) {
                    // Place to left of target
                    cardLeft = left - gap - cw;
                    cardTop = Math.max(14, Math.min(vh - ch - 14, top + (h / 2) - (ch / 2)));
                } else {
                    // Safe bottom-center fallback
                    cardTop = Math.max(14, vh - ch - 16);
                    cardLeft = Math.max(12, (vw - cw) / 2);
                }
            }
            cardLeft = Math.max(12, Math.min(vw - cw - 12, Math.round(cardLeft)));
            cardTop = Math.max(12, Math.min(vh - ch - 12, Math.round(cardTop)));

            card.style.left = `${cardLeft}px`;
            card.style.top = `${cardTop}px`;
        } else {
            // Centered fallback when target is unavailable on narrow screens
            dimTop.style.cssText = `top:0;left:0;width:${vw}px;height:${vh}px;`;
            dimTop.classList.add('open');
            [dimBottom, dimLeft, dimRight].forEach((p) => p.classList.remove('open'));
            ring.classList.remove('open');

            const cw = card.offsetWidth || Math.min(390, vw - 24);
            const ch = card.offsetHeight || 220;
            card.style.left = `${Math.max(12, Math.round((vw - cw) / 2))}px`;
            card.style.top = `${Math.max(16, Math.round((vh - ch) / 2))}px`;
        }
    }

    function renderActiveStepCard() {
        const track = TUTORIAL_TRACKS[tourState.trackIdx];
        const step = track && track.steps[tourState.stepIdx];
        if (!track || !step) {
            stopTutorial(true);
            return;
        }
        tourState.currentStepObj = step;
        markStepVisited(step.id);

        const card = document.getElementById('lfTutCard');
        if (!card) return;

        const isFirst = tourState.stepIdx === 0 && (!tourState.fullTourMode || tourState.trackIdx === 0);
        const isLastInTrack = tourState.stepIdx === track.steps.length - 1;
        const hasNextTrack = tourState.fullTourMode && tourState.trackIdx < TUTORIAL_TRACKS.length - 1;
        const nextLabel = isLastInTrack
            ? (hasNextTrack ? `Next Track: ${TUTORIAL_TRACKS[tourState.trackIdx + 1].shortTitle} →` : 'Finish Track ✓')
            : 'Next →';

        const stepOptions = track.steps.map((s, i) =>
            `<option value="${i}" ${i === tourState.stepIdx ? 'selected' : ''}>${i + 1}. ${escapeHtml(s.title)}</option>`
        ).join('');

        const pct = Math.round(((tourState.stepIdx + 1) / track.steps.length) * 100);

        card.innerHTML = `
            <div style="height:3px;width:100%;background:rgba(148,163,184,0.22);">
                <div style="height:100%;width:${pct}%;background:${track.accent};transition:width 0.2s ease;"></div>
            </div>
            <div class="lf-tut-card-hdr">
                <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                    <span class="lf-tut-pill" style="background:${track.accent}22;color:${track.accent};">
                        <i class="fa-solid ${track.icon} text-[10px]"></i>
                        <span>${escapeHtml(track.shortTitle)}</span>
                    </span>
                    <span style="font-size:11px;font-weight:700;opacity:0.65;">${tourState.stepIdx + 1} / ${track.steps.length}</span>
                </div>
                <div style="display:flex;align-items:center;gap:5px;">
                    <button type="button" id="lfTutOpenHubFromCard" class="lf-tut-btn" style="height:24px;padding:0 7px;font-size:10.5px;" title="Jump to any other tutorial track or topic">
                        <i class="fa-solid fa-list-ul text-[9px]"></i><span>Topics</span>
                    </button>
                    <button type="button" id="lfTutCloseCardBtn" style="border:none;background:transparent;color:inherit;font-size:16px;font-weight:800;cursor:pointer;padding:0 4px;opacity:0.75;" title="Exit Tutorial (Esc)">&times;</button>
                </div>
            </div>

            <div style="padding:12px 14px;display:flex;flex-direction:column;gap:9px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                    <h4 style="margin:0;font-size:14px;font-weight:800;line-height:1.25;">${escapeHtml(step.title)}</h4>
                    ${step.badge ? `<span class="lf-tut-pill" style="background:rgba(148,163,184,0.18);opacity:0.88;">${escapeHtml(step.badge)}</span>` : ''}
                </div>
                <div style="font-size:12.5px;line-height:1.58;opacity:0.92;">${step.body}</div>
                ${step.tryHint ? `<div style="font-size:11px;padding:6px 9px;border-radius:9px;background:rgba(16,185,129,0.11);border:1px solid rgba(16,185,129,0.32);color:#047857;" class="dark:!text-emerald-300"><i class="fa-solid fa-hand-pointer mr-1"></i>${escapeHtml(step.tryHint)}</div>` : ''}
                ${step.actionLabel ? `
                    <div>
                        <button type="button" id="lfTutTryActionBtn" class="lf-tut-btn emerald" style="width:100%;">
                            <i class="fa-solid fa-play text-[10px]"></i><span>${escapeHtml(step.actionLabel)}</span>
                        </button>
                    </div>
                ` : ''}
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 14px;border-top:1px solid rgba(148,163,184,0.22);background:rgba(148,163,184,0.06);flex-wrap:wrap;">
                <select id="lfTutStepJumpSelect" class="lf-tut-step-select" title="Jump directly to any step in this track">${stepOptions}</select>
                <div style="display:flex;align-items:center;gap:5px;">
                    <button type="button" id="lfTutPrevBtn" class="lf-tut-btn" ${isFirst ? 'disabled' : ''}>← Back</button>
                    <button type="button" id="lfTutNextBtn" class="lf-tut-btn ${isLastInTrack && !hasNextTrack ? 'emerald' : 'primary'}">${escapeHtml(nextLabel)}</button>
                </div>
            </div>
        `;

        card.classList.add('open');

        card.querySelector('#lfTutCloseCardBtn')?.addEventListener('click', () => stopTutorial(false));
        card.querySelector('#lfTutOpenHubFromCard')?.addEventListener('click', () => {
            stopTutorial(false);
            openTutorialHub(track.id);
        });
        card.querySelector('#lfTutPrevBtn')?.addEventListener('click', () => stepTutorial(-1));
        card.querySelector('#lfTutNextBtn')?.addEventListener('click', () => stepTutorial(1));
        card.querySelector('#lfTutStepJumpSelect')?.addEventListener('change', (e) => {
            const idx = parseInt(e.target.value, 10);
            if (!Number.isNaN(idx)) goToStep(tourState.trackIdx, idx);
        });
        card.querySelector('#lfTutTryActionBtn')?.addEventListener('click', () => {
            if (typeof step.onAction === 'function') {
                try { step.onAction(); } catch (e) {}
                setTimeout(positionSpotlightAndCard, 120);
                setTimeout(positionSpotlightAndCard, 360);
            }
        });

        // Position now and again after any animations/layout shifts settle
        requestAnimationFrame(positionSpotlightAndCard);
        setTimeout(positionSpotlightAndCard, 150);
        setTimeout(positionSpotlightAndCard, 420);
    }

    function goToStep(trackIdx, stepIdx) {
        if (tourState.currentStepObj && typeof tourState.currentStepObj.onLeave === 'function') {
            try { tourState.currentStepObj.onLeave(); } catch (e) {}
        }
        const track = TUTORIAL_TRACKS[trackIdx];
        if (!track || !track.steps[stepIdx]) {
            stopTutorial(true);
            return;
        }
        tourState.trackIdx = trackIdx;
        tourState.stepIdx = stepIdx;
        const step = track.steps[stepIdx];

        if (typeof step.beforeEnter === 'function') {
            try { step.beforeEnter(); } catch (e) {}
        }

        // Give DOM/modals a beat to mount before measuring spotlight target
        setTimeout(() => {
            if (!tourState.active) return;
            renderActiveStepCard();
        }, 70);
    }

    function stepTutorial(delta) {
        if (!tourState.active) return;
        const track = TUTORIAL_TRACKS[tourState.trackIdx];
        if (!track) { stopTutorial(false); return; }

        const nextIdx = tourState.stepIdx + delta;
        if (nextIdx >= 0 && nextIdx < track.steps.length) {
            goToStep(tourState.trackIdx, nextIdx);
            return;
        }
        if (delta > 0) {
            markTrackCompleted(track.id);
            if (tourState.fullTourMode && tourState.trackIdx + 1 < TUTORIAL_TRACKS.length) {
                goToStep(tourState.trackIdx + 1, 0);
            } else {
                stopTutorial(true);
            }
            return;
        }
        if (delta < 0 && tourState.fullTourMode && tourState.trackIdx > 0) {
            const prevTrack = TUTORIAL_TRACKS[tourState.trackIdx - 1];
            goToStep(tourState.trackIdx - 1, prevTrack.steps.length - 1);
        }
    }

    function startTutorialTrack(trackId, startStepIdx = 0, fullTour = false) {
        closeTutorialHub();
        dismissWelcomeCard(false);
        ensureTourDOM();

        const tIdx = TUTORIAL_TRACKS.findIndex((t) => t.id === trackId);
        const safeTrackIdx = tIdx >= 0 ? tIdx : 0;
        const safeStepIdx = Math.max(0, Math.min(TUTORIAL_TRACKS[safeTrackIdx].steps.length - 1, startStepIdx || 0));

        tourState.active = true;
        tourState.fullTourMode = Boolean(fullTour);

        clearInterval(tourState.repositionTimer);
        tourState.repositionTimer = setInterval(positionSpotlightAndCard, 350);

        goToStep(safeTrackIdx, safeStepIdx);
    }

    function stopTutorial(completed = false) {
        if (tourState.currentStepObj && typeof tourState.currentStepObj.onLeave === 'function') {
            try { tourState.currentStepObj.onLeave(); } catch (e) {}
        }
        tourState.active = false;
        tourState.currentStepObj = null;
        clearInterval(tourState.repositionTimer);
        tourState.repositionTimer = 0;

        ['lfTutDimTop', 'lfTutDimBottom', 'lfTutDimLeft', 'lfTutDimRight', 'lfTutSpotlightRing', 'lfTutCard'].forEach((id) => {
            document.getElementById(id)?.classList.remove('open');
        });

        try { localStorage.setItem(WELCOME_KEY, '1'); } catch (e) {}

        if (completed) {
            showTutToast('Tutorial complete! Click the ? icon anytime to refresh on any topic.');
        }
    }

    function showTutToast(msg) {
        let el = document.getElementById('lfQuickToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'lfQuickToast';
            el.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:2147483640;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:700;background:#1e293b;color:#fff;box-shadow:0 10px 25px rgba(0,0,0,0.28);transition:opacity 0.2s;pointer-events:none;font-family:Inter,sans-serif;';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.style.opacity = '1';
        clearTimeout(el.__t);
        el.__t = setTimeout(() => { el.style.opacity = '0'; }, 2800);
    }

    /* =========================================================================
       6. TUTORIAL HUB MODAL (PICK ANY TRACK OR JUMP STRAIGHT TO ANY STEP)
       ========================================================================= */
    let hubExpandedTrackId = null;
    let hubFilterQuery = '';

    function detectCurrentWorkspaceContext() {
        try {
            if (typeof window.isLexFlowDiagramModeOpen === 'function' && window.isLexFlowDiagramModeOpen()) {
                return { trackId: 'diagram', label: 'Phrase Diagram Studio', stepIdx: 0 };
            }
            if (typeof window.isLexFlowStudyModeOpen === 'function' && window.isLexFlowStudyModeOpen()) {
                return { trackId: 'study_search', label: 'Inductive Study Mode', stepIdx: 0 };
            }
            const gm = document.getElementById('grammarSearchModal');
            if (gm && !gm.classList.contains('hidden')) {
                return { trackId: 'study_search', label: 'Syntax & Grammar Search', stepIdx: 3 };
            }
            const dock = document.getElementById('lfStudyDock');
            if (dock && dock.classList.contains('open')) {
                const greekActive = !!dock.querySelector('[data-cmp-kind="greek"].active');
                return {
                    trackId: 'languages',
                    label: greekActive ? 'Greek MSS Critical Compare' : 'Study Dock & Compare',
                    stepIdx: greekActive ? 4 : 2
                };
            }
            const par = document.getElementById('parallelOriginalPane');
            if (par && !par.classList.contains('hidden')) {
                return { trackId: 'languages', label: 'Side-by-Side Original (Research)', stepIdx: 0 };
            }
            if (!document.body.classList.contains('hide-text-flow')) {
                return { trackId: 'flow', label: 'Thought Flow & Phrasing', stepIdx: 0 };
            }
        } catch (e) {}
        return { trackId: 'quickstart', label: 'Quick Start & Navigation', stepIdx: 0 };
    }

    function ensureHubDOM() {
        ensureTutorialStyles();
        let bd = document.getElementById('lfTutHubBackdrop');
        if (bd) return bd;
        bd = document.createElement('div');
        bd.id = 'lfTutHubBackdrop';
        bd.setAttribute('role', 'dialog');
        bd.setAttribute('aria-modal', 'true');
        bd.setAttribute('aria-label', 'LexFlow Interactive Tutorial Hub');
        bd.innerHTML = `<div id="lfTutHubDialog"></div>`;
        bd.addEventListener('click', (e) => {
            if (e.target === bd) closeTutorialHub();
        });
        document.body.appendChild(bd);
        return bd;
    }

    function renderHubModalContent() {
        const dlg = document.getElementById('lfTutHubDialog');
        if (!dlg) return;

        const prog = loadProgress();
        const completedSet = new Set(prog.completedTracks || []);
        const visitedSet = new Set(prog.visitedSteps || []);
        const totalSteps = getAllStepsFlat().length;
        const visitedCount = visitedSet.size;
        const q = hubFilterQuery.trim().toLowerCase();

        // Filter tracks & matching steps
        const trackCardsHtml = TUTORIAL_TRACKS.map((tr) => {
            const matchingSteps = tr.steps
                .map((st, i) => ({ st, i }))
                .filter(({ st }) => {
                    if (!q) return true;
                    const hay = `${tr.title} ${tr.summary} ${st.title} ${st.body} ${st.keywords || ''}`.toLowerCase();
                    return hay.includes(q);
                });
            if (q && matchingSteps.length === 0) return '';

            const isDone = completedSet.has(tr.id);
            const stepsVisitedInTrack = tr.steps.filter((s) => visitedSet.has(s.id)).length;
            const isExpanded = Boolean(q) || hubExpandedTrackId === tr.id;

            const stepsListHtml = matchingSteps.map(({ st, i }) => {
                const seen = visitedSet.has(st.id);
                return `
                    <button type="button" class="lf-tut-step-jump" data-jump-track="${tr.id}" data-jump-step="${i}">
                        <span style="display:flex;align-items:center;gap:7px;min-width:0;">
                            <span style="width:18px;height:18px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;flex-shrink:0;background:${seen ? '#10b981' : tr.accent + '22'};color:${seen ? '#fff' : tr.accent};">
                                ${seen ? '✓' : (i + 1)}
                            </span>
                            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(st.title)}</span>
                        </span>
                        <span style="font-size:10.5px;color:${tr.accent};font-weight:800;flex-shrink:0;">Go →</span>
                    </button>
                `;
            }).join('');

            return `
                <div class="lf-tut-track-card" style="--tr-col:${tr.accent};">
                    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                        <div style="display:flex;align-items:flex-start;gap:10px;flex:1;min-width:210px;">
                            <div style="width:36px;height:36px;border-radius:11px;background:${tr.accent};color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;box-shadow:0 4px 12px ${tr.accent}44;">
                                <i class="fa-solid ${tr.icon}"></i>
                            </div>
                            <div style="min-width:0;">
                                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                    <strong style="font-size:13.5px;">${escapeHtml(tr.title)}</strong>
                                    <span class="lf-tut-pill" style="background:rgba(148,163,184,0.16);opacity:0.85;">${tr.steps.length} steps · ${tr.duration}</span>
                                    ${isDone
                                        ? '<span class="lf-tut-pill" style="background:rgba(16,185,129,0.16);color:#059669;">✓ Completed</span>'
                                        : (stepsVisitedInTrack > 0 ? `<span class="lf-tut-pill" style="background:${tr.accent}18;color:${tr.accent};">${stepsVisitedInTrack}/${tr.steps.length} seen</span>` : '')
                                    }
                                </div>
                                <div style="font-size:11.5px;opacity:0.78;margin-top:3px;line-height:1.45;">${escapeHtml(tr.summary)}</div>
                            </div>
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                            <button type="button" class="lf-tut-btn" data-toggle-steps="${tr.id}" title="Expand to pick a single step as a quick refresher">
                                <span>${isExpanded ? 'Hide Steps ▴' : 'Pick a Step ▾'}</span>
                            </button>
                            <button type="button" class="lf-tut-btn primary" style="background:${tr.accent};border-color:${tr.accent};" data-start-track="${tr.id}">
                                <i class="fa-solid fa-play text-[9px]"></i><span>${isDone ? 'Replay' : 'Start'}</span>
                            </button>
                        </div>
                    </div>
                    <div class="lf-tut-step-list ${isExpanded ? 'open' : ''}">
                        ${stepsListHtml}
                    </div>
                </div>
            `;
        }).filter(Boolean).join('');

        dlg.innerHTML = `
            <div style="padding:14px 18px;border-bottom:1px solid rgba(148,163,184,0.22);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:linear-gradient(135deg, rgba(79,70,229,0.10), rgba(14,165,233,0.08));flex-shrink:0;">
                <div style="display:flex;align-items:center;gap:10px;">
                    <div style="width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#4f46e5,#0284c7);color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;">
                        <i class="fa-solid fa-compass"></i>
                    </div>
                    <div>
                        <div style="font-size:15.5px;font-weight:800;line-height:1.15;">LexFlow Interactive Tutorial &amp; Quick Refresher</div>
                        <div style="font-size:11.5px;opacity:0.75;">Take the full tour, practice one feature track, or search &amp; jump straight to any single step</div>
                    </div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                    <button type="button" id="lfTutStartFullBtn" class="lf-tut-btn emerald">
                        <i class="fa-solid fa-play text-[10px]"></i><span>Full Guided Tour</span>
                    </button>
                    <button type="button" id="lfTutHubCloseBtn" style="border:none;background:transparent;color:inherit;font-size:20px;font-weight:800;cursor:pointer;padding:2px 7px;" title="Close (Esc)">&times;</button>
                </div>
            </div>

            <!-- Context-Aware 1-Click Current Area Refresher -->
            ${!q ? (() => {
                const ctx = detectCurrentWorkspaceContext();
                const ctxTrack = TUTORIAL_TRACKS.find((t) => t.id === ctx.trackId) || TUTORIAL_TRACKS[0];
                return `
                    <div style="padding:9px 18px;border-bottom:1px solid rgba(148,163,184,0.20);background:${ctxTrack.accent}12;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;flex-shrink:0;">
                        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                            <span style="width:24px;height:24px;border-radius:8px;background:${ctxTrack.accent};color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11px;flex-shrink:0;">
                                <i class="fa-solid ${ctxTrack.icon}"></i>
                            </span>
                            <div style="font-size:11.5px;line-height:1.3;">
                                <span style="opacity:0.72;font-weight:600;">Active workspace:</span>
                                <strong style="margin-left:3px;">${escapeHtml(ctx.label)}</strong>
                            </div>
                        </div>
                        <button type="button" id="lfTutRefreshActiveAreaBtn" data-ctx-track="${ctx.trackId}" data-ctx-step="${ctx.stepIdx}" class="lf-tut-btn primary" style="height:28px;background:${ctxTrack.accent};border-color:${ctxTrack.accent};font-size:11px;">
                            <i class="fa-solid fa-rotate-right text-[10px]"></i><span>Refresh This Area</span>
                        </button>
                    </div>
                `;
            })() : ''}

            <!-- Live Quick-Refresher Search Bar -->
            <div style="padding:10px 18px;border-bottom:1px solid rgba(148,163,184,0.20);display:flex;align-items:center;gap:10px;flex-wrap:wrap;flex-shrink:0;">
                <div style="position:relative;flex:1;min-width:220px;">
                    <i class="fa-solid fa-magnifying-glass" style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:11.5px;opacity:0.55;"></i>
                    <input type="text" id="lfTutHubSearchInput" value="${escapeHtml(hubFilterQuery)}" placeholder="Need a refresher? Search any topic (e.g. movable nu, expand canvas, split, lock, recipes, zen)..." style="width:100%;height:34px;padding:0 30px 0 32px;border-radius:10px;border:1px solid rgba(148,163,184,0.40);background:rgba(148,163,184,0.08);color:inherit;font-size:12px;font-weight:600;outline:none;box-sizing:border-box;">
                    ${hubFilterQuery ? `<button type="button" id="lfTutHubClearSearch" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);border:none;background:transparent;color:inherit;font-size:14px;font-weight:800;cursor:pointer;opacity:0.65;">&times;</button>` : ''}
                </div>
                <div style="font-size:11px;font-weight:700;opacity:0.75;white-space:nowrap;">
                    Explored <strong>${visitedCount}/${totalSteps}</strong> steps
                </div>
            </div>

            <!-- Tracks List -->
            <div style="flex:1;overflow-y:auto;padding:14px 18px;display:flex;flex-direction:column;gap:10px;">
                ${trackCardsHtml || `<div style="padding:28px;text-align:center;font-size:12.5px;opacity:0.7;">No tutorial topics matched "<strong>${escapeHtml(hubFilterQuery)}</strong>". Try searching for <em>flow</em>, <em>greek</em>, <em>diagram</em>, <em>chips</em>, <em>expand</em>, or <em>recipes</em>.</div>`}
            </div>

            <div style="padding:9px 18px;border-top:1px solid rgba(148,163,184,0.22);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;opacity:0.82;flex-shrink:0;">
                <span>Shortcut: Press <strong>Shift + ?</strong> anytime to open this Quick Refresher Hub · <strong>← / →</strong> to step during a tour</span>
                <button type="button" id="lfTutResetProgBtn" style="border:none;background:transparent;color:#6366f1;font-weight:700;font-size:11px;cursor:pointer;text-decoration:underline;">Reset Progress</button>
            </div>
        `;

        dlg.querySelector('#lfTutHubCloseBtn')?.addEventListener('click', closeTutorialHub);
        dlg.querySelector('#lfTutRefreshActiveAreaBtn')?.addEventListener('click', (e) => {
            const b = e.currentTarget;
            startTutorialTrack(b.dataset.ctxTrack, parseInt(b.dataset.ctxStep, 10) || 0, false);
        });
        dlg.querySelector('#lfTutStartFullBtn')?.addEventListener('click', () => startTutorialTrack(TUTORIAL_TRACKS[0].id, 0, true));
        dlg.querySelector('#lfTutResetProgBtn')?.addEventListener('click', resetTutorialProgress);

        const searchInp = dlg.querySelector('#lfTutHubSearchInput');
        if (searchInp) {
            searchInp.addEventListener('input', () => {
                hubFilterQuery = searchInp.value;
                const pos = searchInp.selectionStart;
                renderHubModalContent();
                const nextInp = document.getElementById('lfTutHubSearchInput');
                if (nextInp) {
                    nextInp.focus();
                    try { nextInp.setSelectionRange(pos, pos); } catch (e) {}
                }
            });
        }
        dlg.querySelector('#lfTutHubClearSearch')?.addEventListener('click', () => {
            hubFilterQuery = '';
            renderHubModalContent();
            document.getElementById('lfTutHubSearchInput')?.focus();
        });

        dlg.querySelectorAll('[data-start-track]').forEach((btn) => {
            btn.addEventListener('click', () => startTutorialTrack(btn.dataset.startTrack, 0, false));
        });
        dlg.querySelectorAll('[data-toggle-steps]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const tid = btn.dataset.toggleSteps;
                hubExpandedTrackId = (hubExpandedTrackId === tid) ? null : tid;
                renderHubModalContent();
            });
        });
        dlg.querySelectorAll('[data-jump-track]').forEach((btn) => {
            btn.addEventListener('click', () => {
                startTutorialTrack(btn.dataset.jumpTrack, parseInt(btn.dataset.jumpStep, 10) || 0, false);
            });
        });
    }

    function openTutorialHub(preExpandTrackId = null) {
        if (tourState.active) stopTutorial(false);
        dismissWelcomeCard(false);
        const bd = ensureHubDOM();
        if (preExpandTrackId) {
            hubExpandedTrackId = preExpandTrackId;
        } else {
            const ctx = detectCurrentWorkspaceContext();
            hubExpandedTrackId = ctx.trackId;
        }
        renderHubModalContent();
        bd.classList.add('open');
    }

    function closeTutorialHub() {
        document.getElementById('lfTutHubBackdrop')?.classList.remove('open');
    }

    /* =========================================================================
       7. NON-INTRUSIVE FIRST-VISIT WELCOME PROMPT
       ========================================================================= */
    function dismissWelcomeCard(persist = true) {
        const el = document.getElementById('lfTutWelcomeCard');
        if (el) el.classList.remove('open');
        if (persist) {
            try { localStorage.setItem(WELCOME_KEY, '1'); } catch (e) {}
        }
    }

    function maybeShowFirstVisitWelcome() {
        try {
            if (localStorage.getItem(WELCOME_KEY) === '1') return;
        } catch (e) {}
        ensureTutorialStyles();
        let card = document.getElementById('lfTutWelcomeCard');
        if (!card) {
            card = document.createElement('div');
            card.id = 'lfTutWelcomeCard';
            card.innerHTML = `
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span style="width:28px;height:28px;border-radius:9px;background:linear-gradient(135deg,#4f46e5,#0284c7);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">
                            <i class="fa-solid fa-compass"></i>
                        </span>
                        <div>
                            <div style="font-size:13px;font-weight:800;line-height:1.2;">New to LexFlow?</div>
                            <div style="font-size:11px;opacity:0.72;">Interactive 60-second walkthrough</div>
                        </div>
                    </div>
                    <button type="button" id="lfTutWelClose" style="border:none;background:transparent;color:inherit;font-size:16px;font-weight:800;cursor:pointer;opacity:0.65;">&times;</button>
                </div>
                <div style="font-size:12px;line-height:1.5;opacity:0.9;">
                    Learn the 5 study modes, Thought Flow phrasing, Greek MSS Compare, and Phrase Diagrams—or pick just one topic anytime from the <strong>?</strong> button.
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <button type="button" id="lfTutWelStart" class="lf-tut-btn primary" style="flex:1;">
                        <i class="fa-solid fa-rocket text-[10px]"></i><span>Quick Start (60s)</span>
                    </button>
                    <button type="button" id="lfTutWelHub" class="lf-tut-btn">All Topics</button>
                    <button type="button" id="lfTutWelLater" class="lf-tut-btn" style="border-color:transparent;background:transparent;opacity:0.72;padding:0 6px;">Later</button>
                </div>
            `;
            document.body.appendChild(card);

            card.querySelector('#lfTutWelClose')?.addEventListener('click', () => dismissWelcomeCard(true));
            card.querySelector('#lfTutWelLater')?.addEventListener('click', () => dismissWelcomeCard(true));
            card.querySelector('#lfTutWelStart')?.addEventListener('click', () => {
                dismissWelcomeCard(true);
                startTutorialTrack('quickstart', 0, false);
            });
            card.querySelector('#lfTutWelHub')?.addEventListener('click', () => {
                dismissWelcomeCard(true);
                openTutorialHub();
            });
        }
        card.classList.add('open');
    }

    /* =========================================================================
       8. INJECT "?" TUTORIAL TRIGGERS (TOP BAR, SIDEBAR, DIAGRAM & STUDY MODES)
       ========================================================================= */
    function injectTutorialTriggers() {
        // 1. Top Studio Command Bar right group
        const rightGroup = document.querySelector('#lfStudioCommandBar .lf-st-right');
        if (rightGroup && !document.getElementById('lfStudioTutorialBtn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'lfStudioTutorialBtn';
            btn.className = 'lf-st-btn lf-st-btn-icon';
            btn.title = 'Interactive Tutorial & Quick Feature Refresher (Shift+?)';
            btn.innerHTML = '<i class="fa-solid fa-circle-question text-[13px]" style="color:var(--lf-studio-accent, #4f46e5);"></i>';
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openTutorialHub();
            });
            const settingsBtn = document.getElementById('lfStudioSettingsBtn');
            if (settingsBtn && settingsBtn.parentElement === rightGroup) {
                rightGroup.insertBefore(btn, settingsBtn);
            } else {
                rightGroup.appendChild(btn);
            }
        }

        // 2. Left Tools Sidebar
        const sidebar = document.getElementById('toolsSidebar');
        if (sidebar && !document.getElementById('sidebarTutorialBtn')) {
            const kudosBtn = Array.from(sidebar.querySelectorAll('button')).find((b) => /Kudos\s*&\s*Credits/i.test(b.textContent || ''));
            if (kudosBtn && kudosBtn.parentElement) {
                const sBtn = document.createElement('button');
                sBtn.type = 'button';
                sBtn.id = 'sidebarTutorialBtn';
                sBtn.className = 'glass-control w-full text-indigo-700 dark:text-indigo-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
                sBtn.title = 'Open Interactive Tutorial & Topic Refresher Hub';
                sBtn.innerHTML = `
                    <span class="flex items-center space-x-2.5">
                        <i class="fa-solid fa-circle-question text-indigo-500 w-4 text-center"></i>
                        <span>Interactive Tutorial</span>
                    </span>
                    <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">Guide</span>
                `;
                sBtn.addEventListener('click', () => {
                    setToolsSidebarOpen(false);
                    openTutorialHub();
                });
                kudosBtn.parentElement.insertBefore(sBtn, kudosBtn);
            }
        }

        // 3. Contextual "?" refresher inside Diagram Studio top bar (when open)
        const diagTopRight = document.querySelector('#lfDiagramModeOverlay #lfDiagDeleteBtn')?.parentElement;
        if (diagTopRight && !document.getElementById('lfDiagTutorialBtn')) {
            const dBtn = document.createElement('button');
            dBtn.type = 'button';
            dBtn.id = 'lfDiagTutorialBtn';
            dBtn.className = 'lf-sm-btn';
            dBtn.title = 'Quick Diagram Studio Tutorial Refresher';
            dBtn.innerHTML = '<i class="fa-solid fa-circle-question text-[11px]" style="color:var(--lf-studio-accent,#4f46e5);"></i><span>Guide</span>';
            dBtn.addEventListener('click', () => openTutorialHub('diagram'));
            diagTopRight.appendChild(dBtn);
        }

        // 4. Contextual "?" refresher inside Study Mode top bar (when open)
        const studyTopRight = document.querySelector('#lfStudyModeOverlay #lfSmReportBtn')?.parentElement;
        if (studyTopRight && !document.getElementById('lfStudyTutorialBtn')) {
            const stBtn = document.createElement('button');
            stBtn.type = 'button';
            stBtn.id = 'lfStudyTutorialBtn';
            stBtn.className = 'lf-sm-btn';
            stBtn.title = 'Quick Inductive Study Tutorial Refresher';
            stBtn.innerHTML = '<i class="fa-solid fa-circle-question text-[11px]" style="color:var(--lf-studio-accent,#4f46e5);"></i><span>Guide</span>';
            stBtn.addEventListener('click', () => openTutorialHub('study_search'));
            studyTopRight.appendChild(stBtn);
        }

        // 5. Contextual "?" refresher inside Study Dock top bar (when open)
        const dockPopBtn = document.getElementById('lfDockPopOutBtn');
        if (dockPopBtn && dockPopBtn.parentElement && !document.getElementById('lfDockTutorialBtn')) {
            const dkBtn = document.createElement('button');
            dkBtn.type = 'button';
            dkBtn.id = 'lfDockTutorialBtn';
            dkBtn.className = 'px-2 py-1 rounded-lg text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 transition cursor-pointer';
            dkBtn.title = 'Quick Study Dock & Greek MSS Compare Tutorial Refresher';
            dkBtn.innerHTML = '<i class="fa-solid fa-circle-question"></i>';
            dkBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openTutorialHub('languages');
            });
            dockPopBtn.parentElement.insertBefore(dkBtn, dockPopBtn);
        }

        // 6. Contextual "?" refresher inside Grammar & Syntax Search Modal header
        const gmHeader = document.querySelector('#grammarSearchModal button[onclick="closeGrammarSearchModal()"]')?.parentElement;
        if (gmHeader && !document.getElementById('lfGrammarTutorialBtn')) {
            const gBtn = document.createElement('button');
            gBtn.type = 'button';
            gBtn.id = 'lfGrammarTutorialBtn';
            gBtn.className = 'px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 text-[11px] font-bold hover:bg-indigo-600 hover:text-white transition cursor-pointer flex items-center space-x-1';
            gBtn.title = 'Quick Refresher on Syntax Search, 44 Recipes & Drag-and-Drop Builder';
            gBtn.innerHTML = '<i class="fa-solid fa-circle-question text-[10px]"></i><span>Guide</span>';
            gBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openTutorialHub('study_search');
            });
            const closeBtn = gmHeader.querySelector('button[onclick="closeGrammarSearchModal()"]');
            gmHeader.insertBefore(gBtn, closeBtn);
        }
    }

    /* =========================================================================
       9. GLOBAL KEYBOARD SHORTCUTS & PUBLIC API
       ========================================================================= */
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const hub = document.getElementById('lfTutHubBackdrop');
            if (hub && hub.classList.contains('open')) {
                e.preventDefault();
                e.stopImmediatePropagation();
                closeTutorialHub();
                return;
            }
            if (tourState.active) {
                e.preventDefault();
                e.stopImmediatePropagation();
                stopTutorial(false);
                return;
            }
        }

        if (tourState.active) {
            const tag = (document.activeElement?.tagName || '').toLowerCase();
            if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
                if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    stepTutorial(1);
                    return;
                }
                if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    stepTutorial(-1);
                    return;
                }
            }
        }

        // Shift + ? opens Tutorial Hub when not typing inside an editor/input
        if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey) {
            const el = document.activeElement;
            const tag = (el?.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select' || (el && el.isContentEditable)) return;
            e.preventDefault();
            openTutorialHub();
        }
    }, true);

    window.addEventListener('resize', () => {
        if (tourState.active) positionSpotlightAndCard();
    }, { passive: true });

    // Public API for console or other LexFlow modules
    window.openLexFlowTutorialHub = openTutorialHub;
    window.startLexFlowTutorialTrack = startTutorialTrack;
    window.stopLexFlowTutorial = stopTutorial;

    function bootTutorial() {
        ensureTutorialStyles();
        injectTutorialTriggers();
        [250, 900, 2000].forEach((ms) => setTimeout(injectTutorialTriggers, ms));

        if (typeof MutationObserver !== 'undefined' && document.body) {
            let moT = 0;
            new MutationObserver(() => {
                if (moT) return;
                moT = setTimeout(() => {
                    moT = 0;
                    injectTutorialTriggers();
                }, 220);
            }).observe(document.body, { childList: true, subtree: true });
        }

        setTimeout(maybeShowFirstVisitWelcome, 1400);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootTutorial, 150));
    } else {
        setTimeout(bootTutorial, 150);
    }
})();
