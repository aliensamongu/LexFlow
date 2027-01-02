/* ============================================================================
 * LexFlow Guided Inductive Study Mode (js/lexflow-study-mode.js)
 * Full-Screen App-Inside-An-App: Observation -> Context -> Interpretation -> Application
 *
 * 1. Locked Progressive Stepper: Each hermeneutical stage stays locked until the
 *    previous stage's core checkpoints are completed.
 * 2. Step 1 (Observation): Load any Bible passage range onto an interactive canvas
 *    with Highlight, Underline, Double Underline, Circle, Box, and Wavy markup +
 *    customizable Themes (Theology, Christ, Love, Man, Sin, etc.) & live Theme Tally.
 * 3. Step 2 (Context): Interactive Concentric Circles of Context (Immediate with live
 *    surrounding verse peek, Book & Literary Genre with hermeneutical guardrails,
 *    Authorial Corpus, Historical/Cultural, Canonical/Redemptive-Historical).
 * 4. Step 3 (Interpretation): Interactive Reed-Kellogg Clause & Phrase Diagrammer
 *    (Baselines, Subordinate L-Shelves, 2-Way & 3-Way Compound Forks, Dashed Vertical
 *    Conjunctions, Horizontal/Diagonal Dashed Connectors, L-Returns, Highlight Ovals,
 *    Snap-to-Grid, Drag/Resize, Hebrews 1:1-4 Template, PNG/SVG Export) + Synthesis.
 * 5. Step 4 (Application): Hermeneutical Bridge (Original Audience Understanding &
 *    Application -> Measuring the Bridge -> Head/Heart/Hands + SPECK + Prayer) +
 *    Full Study Guide Export (Print/PDF, Markdown, Send to LexFlow Master Notes).
 * ============================================================================ */
(function () {
    'use strict';

    if (window.__lfStudyModeLoaded) return;
    window.__lfStudyModeLoaded = true;

    const STORAGE_KEY = 'lexflow_study_sessions_v1';
    const ACTIVE_ID_KEY = 'lexflow_study_active_id_v1';
    const THEME_LIBRARY_KEY = 'lexflow_study_theme_sets_v1';
    const THEME_NEW_STUDY_MODE_KEY = 'lexflow_study_theme_new_mode_v1';
    const DIAGRAM_STORAGE_KEY = 'lexflow_diagrams_v1';
    const DIAGRAM_ACTIVE_ID_KEY = 'lexflow_diagram_active_id_v1';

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

    const BOOK_USFM_CODES = [
        '', 'GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA',
        '1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO',
        'ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO',
        'OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL',
        'MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH',
        'PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS',
        '1PE','2PE','1JN','2JN','3JN','JUD','REV'
    ];

    const BOOK_ALIASES = {
        gen:1, ge:1, gn:1, genesis:1,
        exo:2, ex:2, exod:2, exodus:2,
        lev:3, le:3, lv:3, leviticus:3,
        num:4, nu:4, nm:4, nb:4, numbers:4,
        deu:5, dt:5, deut:5, deuteronomy:5,
        jos:6, josh:6, joshua:6,
        jdg:7, judg:7, judges:7,
        rut:8, ru:8, ruth:8,
        '1sa':9, '1sam':9, '1samuel':9,
        '2sa':10, '2sam':10, '2samuel':10,
        '1ki':11, '1kgs':11, '1king':11, '1kings':11,
        '2ki':12, '2kgs':12, '2king':12, '2kings':12,
        '1ch':13, '1chr':13, '1chron':13, '1chronicles':13,
        '2ch':14, '2chr':14, '2chron':14, '2chronicles':14,
        ezr:15, ezra:15,
        neh:16, nehemiah:16,
        est:17, esth:17, esther:17,
        job:18, jb:18,
        psa:19, ps:19, psm:19, psalm:19, psalms:19,
        pro:20, pr:20, prov:20, proverbs:20,
        ecc:21, eccl:21, ecclesiastes:21,
        sng:22, song:22, sos:22, songofsolomon:22, songofsongs:22,
        isa:23, is:23, isaiah:23,
        jer:24, je:24, jeremiah:24,
        lam:25, la:25, lamentations:25,
        ezk:26, eze:26, ezek:26, ezekiel:26,
        dan:27, da:27, dn:27, daniel:27,
        hos:28, ho:28, hosea:28,
        jol:29, joe:29, joel:29,
        amo:30, am:30, amos:30,
        oba:31, ob:31, obad:31, obadiah:31,
        jon:32, jnh:32, jonah:32,
        mic:33, mi:33, micah:33,
        nam:34, na:34, nah:34, nahum:34,
        hab:35, habakkuk:35,
        zep:36, zeph:36, zephaniah:36,
        hag:37, haggai:37,
        zec:38, zech:38, zechariah:38,
        mal:39, malachi:39,
        mat:40, mt:40, matt:40, matthew:40,
        mrk:41, mk:41, mar:41, mark:41,
        luk:42, lk:42, luke:42,
        jhn:43, jn:43, joh:43, john:43,
        act:44, ac:44, acts:44,
        rom:45, ro:45, rm:45, romans:45,
        '1co':46, '1cor':46, '1corinthians':46,
        '2co':47, '2cor':47, '2corinthians':47,
        gal:48, ga:48, galatians:48,
        eph:49, ephesians:49,
        php:50, phil:50, philippians:50,
        col:51, colossians:51,
        '1th':52, '1thess':52, '1thessalonians':52,
        '2th':53, '2thess':53, '2thessalonians':53,
        '1ti':54, '1tim':54, '1timothy':54,
        '2ti':55, '2tim':55, '2timothy':55,
        tit:56, titus:56,
        phm:57, phlm:57, philemon:57,
        heb:58, hebrews:58,
        jas:59, jam:59, james:59,
        '1pe':60, '1pet':60, '1peter':60,
        '2pe':61, '2pet':61, '2peter':61,
        '1jn':62, '1joh':62, '1john':62,
        '2jn':63, '2joh':63, '2john':63,
        '3jn':64, '3joh':64, '3john':64,
        jud:65, jude:65,
        rev:66, re:66, revelation:66
    };

    const DEFAULT_THEMES = [
        { id: 'theology', name: 'Theology / God', color: '#f59e0b', style: 'highlight' },
        { id: 'christ',   name: 'Christ / Son',   color: '#6366f1', style: 'box' },
        { id: 'love',     name: 'Love / Grace',   color: '#f43f5e', style: 'circle' },
        { id: 'man',      name: 'Man / People',   color: '#0ea5e9', style: 'underline' },
        { id: 'sin',      name: 'Sin / Contrast', color: '#dc2626', style: 'wavy' },
        { id: 'promise',  name: 'Promise / Spirit', color: '#10b981', style: 'highlight' },
        { id: 'hinge',    name: 'Hinge Words',    color: '#d97706', style: 'double' }
    ];

    const DEFAULT_GRAMMAR_MARKS = [
        { id: 'gram_subj',   name: 'Main Subject',       color: '#0ea5e9', style: 'underline' },
        { id: 'gram_verb',   name: 'Main Verb',          color: '#f43f5e', style: 'box' },
        { id: 'gram_obj',    name: 'Main Direct Object', color: '#84cc16', style: 'highlight' },
        { id: 'gram_subcl',  name: 'Sub. Clause',        color: '#ec4899', style: 'wavy' },
        { id: 'gram_voc',    name: 'Vocative',           color: '#f59e0b', style: 'circle' },
        { id: 'gram_inf',    name: 'Infinitives',        color: '#a855f7', style: 'double' }
    ];

    const DEFAULT_THEME_SETS = [
        {
            id: 'set_general',
            name: 'General Inductive',
            permanent: true,
            checked: true,
            items: JSON.parse(JSON.stringify(DEFAULT_THEMES))
        },
        {
            id: 'set_grammar',
            name: 'Grammar',
            permanent: true,
            checked: false,
            items: JSON.parse(JSON.stringify(DEFAULT_GRAMMAR_MARKS))
        }
    ];

    const MARK_STYLES = [
        { id: 'select',    label: 'Select',      icon: 'fa-arrow-pointer' },
        { id: 'highlight', label: 'Highlight',   icon: 'fa-highlighter' },
        { id: 'underline', label: 'Underline',   icon: 'fa-underline' },
        { id: 'double',    label: 'Double Line', icon: 'fa-equals' },
        { id: 'circle',    label: 'Circle',      icon: 'fa-circle' },
        { id: 'box',       label: 'Box',         icon: 'fa-square' },
        { id: 'wavy',      label: 'Wavy',        icon: 'fa-wave-square' },
        { id: 'erase',     label: 'Eraser',      icon: 'fa-eraser' }
    ];

    const GENRE_GUARDRAILS = {
        'Epistle / Letter': {
            tip: 'Epistles are occasional documents written to real churches facing concrete issues. Trace logical connectors (for, therefore, because, so that), distinguish indicative (what God has done) from imperative (how we respond), and read paragraphs as unified arguments.'
        },
        'Narrative': {
            tip: 'Biblical narrative records what happened (descriptive) without always commanding us to copy every human action (prescriptive). Watch plot tension, dialogue, repetition, and how God acts as the ultimate hero of the story.'
        },
        'Gospel': {
            tip: 'Read Gospels both horizontally (how Matthew, Mark, Luke, or John uniquely arranges the scene) and vertically (how this teaching or miracle reveals Jesus as Messiah and fulfills the Old Testament).'
        },
        'Poetry / Wisdom': {
            tip: 'Hebrew poetry rhymes thoughts rather than sounds (synonymous, antithetic, and synthetic parallelism). Proverbs state general wisdom principles rather than unconditional mechanical guarantees; Psalms model honest covenant prayer.'
        },
        'Prophecy': {
            tip: 'Prophets act as covenant prosecutors calling Israel back to the Torah. Watch for covenant blessings/curses, poetic hyperbole, and both near-term historical fulfillment and ultimate Messianic fulfillment.'
        },
        'Law / Covenant': {
            tip: 'Read Old Testament laws in light of the Mosaic covenant and their fulfillment in Christ. Ask what moral principle about God’s character and neighbor-love stands behind civil or ceremonial statutes.'
        },
        'Apocalyptic': {
            tip: 'Apocalyptic literature uses vivid symbolic imagery rooted in Old Testament prophets (Daniel, Ezekiel, Zechariah) to comfort suffering believers with God’s sovereign victory. Interpret symbols by Scripture first, not modern headlines.'
        }
    };

    const CONTEXT_RINGS = [
        {
            id: 'immediate',
            num: 1,
            short: 'Immediate',
            title: 'Ring 1: Immediate Context (Preceding & Following Verses)',
            subtitle: 'The single most decisive context. Never isolate a verse from the paragraph and argument surrounding it.',
            color: '#10b981',
            required: true,
            placeholder: 'What happens or is argued right BEFORE this passage? What comes right AFTER it? How does this passage fit into the immediate flow of thought?'
        },
        {
            id: 'book',
            num: 2,
            short: 'Book & Genre',
            title: 'Ring 2: Book Context & Literary Genre',
            subtitle: 'Every passage serves the book’s overall purpose and obeys the rules of its literary genre.',
            color: '#3b82f6',
            required: false,
            placeholder: 'What is the overarching theme and purpose of this book? Where does this passage sit in the book’s outline or argument?'
        },
        {
            id: 'authorial',
            num: 3,
            short: 'Authorial',
            title: 'Ring 3: Authorial Writings & Vocabulary',
            subtitle: 'How does this human author typically use these key words, metaphors, and theological motifs across their writings?',
            color: '#6366f1',
            required: false,
            placeholder: 'Who wrote this book? What signature themes, key terms, or parallel passages from this author’s other writings shed light here?'
        },
        {
            id: 'historical',
            num: 4,
            short: 'Historical',
            title: 'Ring 4: Historical, Cultural & Audience Setting',
            subtitle: 'A text cannot mean today what it could never have meant to its original recipients.',
            color: '#f59e0b',
            required: false,
            placeholder: 'Who was the original audience? What historical crisis, geography, persecution, false teaching, or cultural customs shaped this passage?'
        },
        {
            id: 'canonical',
            num: 5,
            short: 'Canonical',
            title: 'Ring 5: Redemptive-Historical & Whole-Bible Context',
            subtitle: 'Scripture interprets Scripture. Trace Old Testament roots, covenant progression, and Christ-centered fulfillment.',
            color: '#8b5cf6',
            required: false,
            placeholder: 'What OT quotations, allusions, or promises echo here? How does this passage fit into Creation → Fall → Redemption → Consummation and point to Christ?'
        }
    ];

    const SPECK_ITEMS = [
        { id: 'sin',      letter: 'S', label: 'Sin to forsake or confess' },
        { id: 'promise',  letter: 'P', label: 'Promise to trust & claim' },
        { id: 'example',  letter: 'E', label: 'Example to follow (or avoid)' },
        { id: 'command',  letter: 'C', label: 'Command to obey' },
        { id: 'knowledge',letter: 'K', label: 'Knowledge of God to treasure' }
    ];

    /* =========================================================================
       1. STATE & STORAGE ENGINE
       ========================================================================= */
    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function cloneObj(o) {
        return JSON.parse(JSON.stringify(o));
    }

    function getNewStudyThemeMode() {
        try {
            const v = localStorage.getItem(THEME_NEW_STUDY_MODE_KEY);
            if (v === 'keep' || v === 'restart' || v === 'blank') return v;
        } catch (e) {}
        return 'keep';
    }

    function setNewStudyThemeMode(mode) {
        if (mode !== 'keep' && mode !== 'restart' && mode !== 'blank') return;
        try { localStorage.setItem(THEME_NEW_STUDY_MODE_KEY, mode); } catch (e) {}
    }

    function normalizeThemeSet(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const items = Array.isArray(raw.items) ? raw.items.filter((it) => it && it.id && it.name).map((it) => ({
            id: String(it.id),
            name: String(it.name),
            color: String(it.color || '#6366f1'),
            style: String(it.style || 'highlight')
        })) : [];
        return {
            id: String(raw.id || ('set_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5))),
            name: String(raw.name || 'Untitled Theme'),
            permanent: Boolean(raw.permanent),
            checked: raw.checked !== false,
            items
        };
    }

    function loadPermanentThemeSets() {
        try {
            const raw = localStorage.getItem(THEME_LIBRARY_KEY);
            if (raw !== null) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return parsed.map(normalizeThemeSet).filter(Boolean).map((ts) => Object.assign({}, ts, { permanent: true }));
                }
            }
        } catch (e) {}
        return cloneObj(DEFAULT_THEME_SETS);
    }

    function savePermanentThemeSets(sets) {
        try {
            const clean = (sets || []).map(normalizeThemeSet).filter(Boolean).map((ts) => Object.assign({}, ts, { permanent: true }));
            localStorage.setItem(THEME_LIBRARY_KEY, JSON.stringify(clean));
        } catch (e) {}
    }

    function syncThemeSetToPermanentLibrary(themeSet) {
        if (!themeSet || !themeSet.id) return;
        const lib = loadPermanentThemeSets();
        const idx = lib.findIndex((x) => x.id === themeSet.id);
        if (themeSet.permanent) {
            const copy = normalizeThemeSet(cloneObj(themeSet));
            copy.permanent = true;
            if (idx >= 0) lib[idx] = copy;
            else lib.push(copy);
        } else if (idx >= 0) {
            lib.splice(idx, 1);
        }
        savePermanentThemeSets(lib);
    }

    function removeThemeSetFromPermanentLibrary(setId) {
        const lib = loadPermanentThemeSets().filter((x) => x.id !== setId);
        savePermanentThemeSets(lib);
    }

    function getInitialThemeSetsForNewStudy() {
        const mode = getNewStudyThemeMode();
        if (mode === 'blank') return [];
        if (mode === 'restart') {
            return cloneObj(DEFAULT_THEME_SETS).map((ts) => Object.assign({}, ts, { permanent: false }));
        }
        return loadPermanentThemeSets();
    }

    function syncFlatThemesMirror(s) {
        const flat = [];
        (s.themeSets || []).forEach((ts) => {
            (ts.items || []).forEach((it) => {
                flat.push(Object.assign({}, it, { setId: ts.id, setName: ts.name }));
            });
        });
        s.themes = flat;
    }

    function ensureSessionThemeSets(s) {
        if (Array.isArray(s.themeSets)) {
            s.themeSets = s.themeSets.map(normalizeThemeSet).filter(Boolean);
            syncFlatThemesMirror(s);
            return s.themeSets;
        }
        // Seamless one-time migration from legacy flat `s.themes`
        const legacy = Array.isArray(s.themes) ? s.themes : [];
        const defaultIds = new Set(DEFAULT_THEMES.map((t) => t.id));
        const builtIns = legacy.filter((t) => t && !t.custom && defaultIds.has(t.id));
        const customs = legacy.filter((t) => t && (t.custom || !defaultIds.has(t.id)));
        const sets = [];
        sets.push({
            id: 'set_general',
            name: 'General Inductive',
            permanent: true,
            checked: true,
            items: builtIns.length ? cloneObj(builtIns) : cloneObj(DEFAULT_THEMES)
        });
        if (customs.length) {
            const customSet = {
                id: 'set_custom_migrated',
                name: 'My Custom Marks',
                permanent: true,
                checked: true,
                items: customs.map((c) => ({ id: c.id, name: c.name, color: c.color || '#6366f1', style: c.style || 'highlight' }))
            };
            sets.push(customSet);
        }
        sets.push(cloneObj(DEFAULT_THEME_SETS[1])); // Starter Grammar set (unchecked by default)
        s.themeSets = sets.map(normalizeThemeSet).filter(Boolean);
        syncFlatThemesMirror(s);
        return s.themeSets;
    }

    function getAllThemeMarksMap(s) {
        ensureSessionThemeSets(s);
        const map = new Map();
        (s.themeSets || []).forEach((ts) => {
            (ts.items || []).forEach((it) => {
                map.set(it.id, Object.assign({}, it, { setId: ts.id, setName: ts.name }));
            });
        });
        return map;
    }

    function getCheckedThemeMarks(s) {
        ensureSessionThemeSets(s);
        const list = [];
        (s.themeSets || []).forEach((ts) => {
            if (!ts.checked) return;
            (ts.items || []).forEach((it) => {
                list.push(Object.assign({}, it, { setId: ts.id, setName: ts.name }));
            });
        });
        return list;
    }

    function createBlankSession(refStr = '') {
        const initSets = getInitialThemeSetsForNewStudy();
        const sess = {
            id: 'study_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            title: refStr || 'New Inductive Study',
            passageRef: refStr || '',
            bookNum: 0,
            chapter: 1,
            startVerse: 1,
            endVerse: 1,
            translation: 'BSB',
            verses: [], // [{ verse: 1, text: '...' }]
            tokens: [], // flattened tokens for markup: [{ verse, text, spaceAfter }]
            marks: {},  // tokenIndex -> { themeId, style, groupId }
            themeSets: initSets,
            themes: [],
            unlockedStep: 1, // 1..4
            completedSteps: { 1: false, 2: false, 3: false, 4: false },
            activeStep: 1,
            obsNotes: {
                whoWhat: '',
                patterns: '',
                questions: ''
            },
            context: {
                activeRing: 'immediate',
                genre: 'Epistle / Letter',
                rings: {
                    immediate: '',
                    book: '',
                    authorial: '',
                    historical: '',
                    canonical: ''
                },
                surroundingBefore: [],
                surroundingAfter: []
            },
            diagram: {
                canvasTheme: 'dark', // 'dark' | 'light'
                snapToGrid: true,
                zoom: 1,
                nodes: [],
                customChips: null
            },
            interp: {
                bigIdea: '',
                structureFlow: '',
                wordInsights: '',
                timelessPrinciple: ''
            },
            application: {
                origUnderstanding: '',
                origApplication: '',
                bridgeDifferences: '',
                analogyOfFaith: '',
                speck: [],
                head: '',
                heart: '',
                hands: '',
                prayer: ''
            },
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        syncFlatThemesMirror(sess);
        return sess;
    }

    function createBlankDiagramDoc(refStr = '', customTitle = '') {
        const cleanRef = String(refStr || '').trim();
        const title = String(customTitle || '').trim() || cleanRef || 'Untitled Diagram';
        return {
            id: 'diag_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            title,
            passageRef: cleanRef,
            bookNum: 0,
            chapter: 1,
            startVerse: 1,
            endVerse: 1,
            translation: 'BSB',
            verses: [],
            diagram: {
                canvasTheme: 'dark',
                snapToGrid: true,
                zoom: 1,
                canvasW: 0,
                canvasH: 0,
                nodes: [],
                customChips: null
            },
            notes: '',
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
    }

    let sessions = [];
    let activeSessionId = null;
    let isStudyOpen = false;

    let diagramDocs = [];
    let activeDiagramDocId = null;
    let isDiagramOpen = false;

    // Transient UI state (Observation & Diagram)
    let activeThemeId = '';
    let activeMarkStyle = 'select';
    let isDraggingObs = false;
    let obsDragStartIdx = -1;
    let obsDragCurIdx = -1;
    let obsUndoStack = [];

    let selectedDiagramNodeId = null;
    let selectedDiagramNodeIds = new Set();
    let selectedDiagramBranchIdx = 0;
    let diagUndoStack = [];
    let diagDragState = null;
    let diagMarqueeBox = null; // { x1, y1, x2, y2 } in SVG coords while box-selecting
    let diagLeftPanelOpen = true;
    let diagRightPanelOpen = false; // Collapsed by default to give Diagram Canvas full width!
    let diagChipDropType = 'subshelf'; // 'subshelf' | 'baseline' | 'append'
    let diagChipGranularity = 'phrases'; // 'phrases' | 'words'
    let diagChipSplitMode = false; // Toggle button for touch/tablet or click-only splitting
    let diagChipModHeld = false;   // Live Cmd (Mac) / Ctrl (PC) key state
    let diagWordMultiMode = false; // Toggle button for 1-tap multi-word selection in Words mode
    let diagSelectedWordKeys = new Set(); // Set<"verse:chipIdx"> selected in Words mode
    let diagLastWordAnchor = null; // { flatIdx, verse, chipIdx } for Shift+Click range select
    let diagLastClickInfo = { id: null, slot: null, ts: 0 };
    let diagInlineEditState = null; // { nodeId, slot }
    let diagAutoLoadTimer = null;
    let diagPassageLoadSeq = 0;
    const chapterVersesMemCache = new Map(); // "VER:book:chap" -> { verses, translation }

    function clearDiagramSelection() {
        selectedDiagramNodeId = null;
        selectedDiagramNodeIds.clear();
    }

    function setSingleDiagramSelection(id) {
        selectedDiagramNodeId = id || null;
        selectedDiagramNodeIds.clear();
        if (id) selectedDiagramNodeIds.add(id);
    }

    function loadAllSessions() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            sessions = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            sessions = [];
        }
        try {
            activeSessionId = localStorage.getItem(ACTIVE_ID_KEY) || null;
        } catch (e) {}
        if (sessions.length === 0) {
            const initRef = detectCurrentLexFlowPassageSuggestion();
            const s = createBlankSession(initRef);
            sessions.push(s);
            activeSessionId = s.id;
        } else if (!sessions.some((s) => s.id === activeSessionId)) {
            activeSessionId = sessions[0].id;
        }
    }

    function saveAllSessions() {
        const cur = getActiveSession();
        if (cur) cur.updatedAt = Date.now();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
            if (activeSessionId) localStorage.setItem(ACTIVE_ID_KEY, activeSessionId);
        } catch (e) {}
    }

    function getActiveSession() {
        let s = sessions.find((x) => x.id === activeSessionId);
        if (!s) {
            if (!sessions.length) {
                s = createBlankSession(detectCurrentLexFlowPassageSuggestion());
                sessions.push(s);
            } else {
                s = sessions[0];
            }
            activeSessionId = s.id;
        }
        ensureSessionThemeSets(s);
        if (!s.completedSteps) s.completedSteps = { 1: false, 2: false, 3: false, 4: false };
        if (!s.unlockedStep) s.unlockedStep = 1;
        if (!s.obsNotes) s.obsNotes = { whoWhat: '', patterns: '', questions: '' };
        if (!s.context) s.context = { activeRing: 'immediate', genre: 'Epistle / Letter', rings: { immediate: '', book: '', authorial: '', historical: '', canonical: '' }, surroundingBefore: [], surroundingAfter: [] };
        if (!s.diagram) s.diagram = { canvasTheme: 'dark', snapToGrid: true, zoom: 1, nodes: [] };
        if (!s.interp) s.interp = { bigIdea: '', structureFlow: '', wordInsights: '', timelessPrinciple: '' };
        if (typeof s.interp.structureFlow !== 'string') s.interp.structureFlow = '';
        if (!s.application) s.application = { origUnderstanding: '', origApplication: '', bridgeDifferences: '', analogyOfFaith: '', speck: [], head: '', heart: '', hands: '', prayer: '' };
        return s;
    }

    function loadAllDiagrams() {
        let hadSaved = false;
        try {
            const raw = localStorage.getItem(DIAGRAM_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    diagramDocs = parsed;
                    hadSaved = true;
                }
            }
        } catch (e) {
            diagramDocs = [];
        }
        try {
            activeDiagramDocId = localStorage.getItem(DIAGRAM_ACTIVE_ID_KEY) || null;
        } catch (e) {}

        // One-time seamless migration: if the user already drew diagrams inside older Study sessions, bring them into the Diagram tab!
        if (!hadSaved) {
            diagramDocs = [];
            try {
                const rawStudy = localStorage.getItem(STORAGE_KEY);
                const oldSessions = rawStudy ? JSON.parse(rawStudy) : [];
                if (Array.isArray(oldSessions)) {
                    oldSessions.forEach((sess) => {
                        if (sess && sess.diagram && Array.isArray(sess.diagram.nodes) && sess.diagram.nodes.length > 0) {
                            const migrated = createBlankDiagramDoc(sess.passageRef || sess.title || 'Migrated Diagram', sess.title || sess.passageRef || 'Migrated Diagram');
                            migrated.bookNum = sess.bookNum || 0;
                            migrated.chapter = sess.chapter || 1;
                            migrated.startVerse = sess.startVerse || 1;
                            migrated.endVerse = sess.endVerse || 1;
                            migrated.translation = sess.translation || 'BSB';
                            migrated.verses = Array.isArray(sess.verses) ? JSON.parse(JSON.stringify(sess.verses)) : [];
                            migrated.diagram = JSON.parse(JSON.stringify(sess.diagram));
                            migrated.notes = (sess.interp && sess.interp.wordInsights) ? sess.interp.wordInsights : '';
                            diagramDocs.push(migrated);
                        }
                    });
                }
            } catch (e) {}
        }

        if (diagramDocs.length === 0) {
            const initRef = detectCurrentLexFlowPassageSuggestion();
            const d = createBlankDiagramDoc(initRef);
            diagramDocs.push(d);
            activeDiagramDocId = d.id;
        } else if (!diagramDocs.some((d) => d.id === activeDiagramDocId)) {
            activeDiagramDocId = diagramDocs[0].id;
        }
        saveAllDiagrams(false);
    }

    function saveAllDiagrams(updateBadge = true) {
        const cur = getActiveDiagramDoc();
        if (cur) cur.updatedAt = Date.now();
        try {
            localStorage.setItem(DIAGRAM_STORAGE_KEY, JSON.stringify(diagramDocs));
            if (activeDiagramDocId) localStorage.setItem(DIAGRAM_ACTIVE_ID_KEY, activeDiagramDocId);
        } catch (e) {}
        if (updateBadge) {
            const stEl = document.getElementById('lfDiagSaveStatus');
            if (stEl) {
                stEl.textContent = 'Saved';
                stEl.style.color = '#10b981';
            }
            const selEl = document.getElementById('lfDiagDocSelect');
            if (selEl && cur) {
                const opt = selEl.querySelector(`option[value="${CSS.escape(cur.id)}"]`);
                if (opt) {
                    const cnt = (cur.diagram.nodes || []).length;
                    opt.textContent = `${cur.title || cur.passageRef || 'Untitled Diagram'} (${cnt} shape${cnt === 1 ? '' : 's'})`;
                }
            }
        }
    }

    function getActiveDiagramDoc() {
        let d = diagramDocs.find((x) => x.id === activeDiagramDocId);
        if (!d) {
            if (!diagramDocs.length) {
                d = createBlankDiagramDoc(detectCurrentLexFlowPassageSuggestion());
                diagramDocs.push(d);
            } else {
                d = diagramDocs[0];
            }
            activeDiagramDocId = d.id;
        }
        if (!d.diagram) d.diagram = { canvasTheme: 'dark', snapToGrid: true, zoom: 1, canvasW: 0, canvasH: 0, nodes: [], customChips: null };
        if (!Array.isArray(d.diagram.nodes)) d.diagram.nodes = [];
        if (typeof d.diagram.canvasW !== 'number' || !Number.isFinite(d.diagram.canvasW)) d.diagram.canvasW = 0;
        if (typeof d.diagram.canvasH !== 'number' || !Number.isFinite(d.diagram.canvasH)) d.diagram.canvasH = 0;
        if (!Array.isArray(d.verses)) d.verses = [];
        if (typeof d.notes !== 'string') d.notes = '';
        return d;
    }

    function setDiagPassageBadge(state, text = '') {
        const el = document.getElementById('lfDiagAutoLoadBadge');
        if (!el) return;
        if (state === 'loading') {
            el.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i>';
            el.style.color = 'var(--lf-studio-accent, #4f46e5)';
            el.title = text || 'Loading passage...';
        } else if (state === 'ok') {
            el.innerHTML = '<i class="fa-solid fa-circle-check text-[11px]"></i>';
            el.style.color = '#10b981';
            el.title = text || 'Passage synced';
        } else if (state === 'warn') {
            el.innerHTML = '<i class="fa-solid fa-circle-exclamation text-[11px]"></i>';
            el.style.color = '#f59e0b';
            el.title = text || 'Check reference format';
        } else {
            el.innerHTML = '';
            el.title = '';
        }
    }

    async function loadPassageIntoDiagramDoc(refInput, keepCustomTitle = false, opts = {}) {
        const silent = Boolean(opts.silent);
        const inPlace = Boolean(opts.inPlace);
        const forcedTrans = opts.translation || null;
        const sourceInputId = opts.sourceInputId || '';

        const parsed = parsePassageRef(refInput);
        if (!parsed) {
            if (!silent) {
                showStudyToast('Enter a valid reference like "Hebrews 1:1-4" or "Romans 8:1-11".', 'warn');
                setDiagPassageBadge('warn', 'Enter a reference like Hebrews 1:1-4');
            }
            return false;
        }

        const seq = ++diagPassageLoadSeq;
        setDiagPassageBadge('loading', `Loading ${parsed.displayRef}...`);
        if (!silent) showStudyToast(`Loading ${parsed.displayRef}...`, 'info');

        const dBefore = getActiveDiagramDoc();
        const wantTrans = forcedTrans || (dBefore.translation && dBefore.translation !== 'Custom' ? dBefore.translation : null);
        const fetched = await fetchChapterVerses(parsed.bookNum, parsed.chapter, wantTrans);
        if (seq !== diagPassageLoadSeq) return false; // Newer request superseded this one

        if (!fetched || !fetched.verses.length) {
            setDiagPassageBadge('warn', 'Could not fetch chapter');
            if (!silent) showStudyToast('Could not fetch that chapter right now — click "Paste" to load offline.', 'warn');
            return false;
        }
        const maxV = fetched.verses[fetched.verses.length - 1].verse;
        const clampedEnd = Math.min(parsed.endVerse, maxV);
        const ranged = fetched.verses.filter((v) => v.verse >= parsed.startVerse && v.verse <= clampedEnd);
        if (!ranged.length) {
            setDiagPassageBadge('warn', 'Verse range not found');
            if (!silent) showStudyToast(`No verses found in ${parsed.displayRef}.`, 'warn');
            return false;
        }

        const d = getActiveDiagramDoc();
        const prettyRef = clampedEnd > parsed.startVerse
            ? `${parsed.bookName} ${parsed.chapter}:${parsed.startVerse}–${clampedEnd}`
            : `${parsed.bookName} ${parsed.chapter}:${parsed.startVerse}`;

        const oldRef = d.passageRef;
        d.passageRef = prettyRef;
        if (!keepCustomTitle && (!d.title || d.title === 'Untitled Diagram' || d.title === oldRef)) {
            d.title = prettyRef;
        }
        d.bookNum = parsed.bookNum;
        d.chapter = parsed.chapter;
        d.startVerse = parsed.startVerse;
        d.endVerse = clampedEnd;
        d.translation = fetched.translation || 'BSB';
        d.verses = ranged;
        d.diagram.customChips = null;
        clearSelectedMultiWords();
        saveAllDiagrams(true);

        if (inPlace && document.getElementById('lfDiagPassageList')) {
            // Smooth in-place update so typing cursor in the passage box NEVER loses focus!
            refreshPassageChipsInPlace(d);
            const metaEl = document.getElementById('lfDiagHeaderRefMeta');
            if (metaEl) metaEl.textContent = `${prettyRef}${d.translation ? ' · ' + d.translation : ''}`;
            const transEl = document.getElementById('lfDiagTransSelect');
            if (transEl) {
                const staleCustom = transEl.querySelector('option[value="__CUSTOM_ACTIVE__"]');
                if (staleCustom) staleCustom.remove();
                if (transEl.querySelector(`option[value="${CSS.escape(d.translation)}"]`)) {
                    transEl.value = d.translation;
                }
            }
            ['lfDiagTopPassageInput', 'lfDiagPassageInput'].forEach((id) => {
                const inp = document.getElementById(id);
                if (!inp) return;
                // Only rewrite if not actively focused, OR if explicitly committed (not silent)
                if (!silent || (document.activeElement !== inp && id !== sourceInputId)) {
                    inp.value = prettyRef;
                }
            });
            // Auto-expand left Passage Chips panel if user changed passage while sidebar was hidden
            if (!diagLeftPanelOpen) {
                diagLeftPanelOpen = true;
                document.getElementById('lfDiagLeftPanel')?.classList.remove('collapsed');
                document.getElementById('lfDiagToggleLeftBtn')?.classList.add('primary');
            }
            setDiagPassageBadge('ok', `Loaded ${prettyRef} (${ranged.length}v)`);
        } else {
            renderDiagramStudio();
            setDiagPassageBadge('ok', `Loaded ${prettyRef} (${ranged.length}v)`);
        }

        if (!silent) {
            showStudyToast(`Loaded ${prettyRef} (${ranged.length} verse${ranged.length === 1 ? '' : 's'})!`, 'ok');
        }
        return true;
    }

    function showStudyToast(msg, tone = 'info') {
        let el = document.getElementById('lfStudyToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'lfStudyToast';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.dataset.tone = tone;
        el.classList.add('show');
        clearTimeout(el.__t);
        el.__t = setTimeout(() => el.classList.remove('show'), 2600);
    }

    /* =========================================================================
       2. PASSAGE PARSING & LIVE FETCHING (DOM -> CACHE -> HELLOAO BSB)
       ========================================================================= */
    function detectCurrentLexFlowPassageSuggestion() {
        try {
            const topBlk = typeof window.findTopVisibleVerseBlock === 'function' ? window.findTopVisibleVerseBlock() : null;
            const bNum = (topBlk && parseInt(topBlk.dataset.bookNum, 10)) || window.currentRenderedBookNum || 58;
            const cNum = (topBlk && parseInt(topBlk.dataset.chapterNum, 10)) || 1;
            const bName = BOOK_NAMES_66[bNum] || 'Hebrews';
            return `${bName} ${cNum}:1-6`;
        } catch (e) {
            return 'Hebrews 1:1-4';
        }
    }

    function parsePassageRef(raw) {
        const clean = String(raw || '').trim().replace(/[–—]/g, '-');
        if (!clean) return null;
        // Match: [Book Name] [Chapter](:[StartVerse](-[EndVerse])?)?
        const m = clean.match(/^((?:[1-3]\s*)?[A-Za-z]+(?:\s+[A-Za-z]+)*)\s+(\d+)(?:\s*:\s*(\d+)(?:\s*-\s*(\d+))?)?$/);
        if (!m) return null;
        const bookKey = m[1].toLowerCase().replace(/[^a-z0-9]/g, '');
        let bookNum = BOOK_ALIASES[bookKey] || 0;
        if (!bookNum) {
            for (let i = 1; i <= 66; i++) {
                const norm = BOOK_NAMES_66[i].toLowerCase().replace(/[^a-z0-9]/g, '');
                if (norm.startsWith(bookKey)) { bookNum = i; break; }
            }
        }
        if (!bookNum) return null;
        const chapter = Math.max(1, parseInt(m[2], 10) || 1);
        const startVerse = m[3] ? Math.max(1, parseInt(m[3], 10)) : 1;
        const endVerse = m[4] ? Math.max(startVerse, parseInt(m[4], 10)) : (m[3] ? startVerse : 999);
        const bookName = BOOK_NAMES_66[bookNum];
        const displayRef = m[3]
            ? (endVerse > startVerse ? `${bookName} ${chapter}:${startVerse}-${endVerse}` : `${bookName} ${chapter}:${startVerse}`)
            : `${bookName} ${chapter}`;
        return { bookNum, bookName, chapter, startVerse, endVerse, displayRef };
    }

    function extractChapterVersesFromEditor(bookNum, chapter) {
        const ed = document.getElementById('flowEditor');
        if (!ed) return null;
        const blocks = Array.from(ed.querySelectorAll(
            `div[data-book-num="${bookNum}"][data-chapter-num="${chapter}"][data-verse-num]:not(.lex-chapter-banner):not(.lex-section-heading)`
        ));
        if (!blocks.length) return null;
        const map = new Map();
        blocks.forEach((blk) => {
            const v = parseInt(blk.dataset.verseNum, 10);
            if (!v) return;
            const clone = blk.cloneNode(true);
            clone.querySelectorAll('.verse-num, sup, button, .lf-cf-inline-badge, .ot-in-nt-inline-badge').forEach((n) => n.remove());
            const txt = (clone.textContent || '').replace(/\s+/g, ' ').trim();
            if (!txt) return;
            map.set(v, map.has(v) ? (map.get(v) + ' ' + txt) : txt);
        });
        if (!map.size) return null;
        return Array.from(map.entries())
            .sort((a, b) => a[0] - b[0])
            .map(([verse, text]) => ({ verse, text }));
    }

    async function fetchChapterVerses(bookNum, chapter, forcedTranslation = null) {
        const activeDomVer = (document.getElementById('otVersionSelect')?.value || 'BSB').toUpperCase();
        const targetVer = (forcedTranslation || activeDomVer || 'BSB').toUpperCase();
        const cacheKey = `${targetVer}:${bookNum}:${chapter}`;
        if (chapterVersesMemCache.has(cacheKey)) {
            return chapterVersesMemCache.get(cacheKey);
        }

        // 1. Live DOM (when matching the requested translation!)
        if (!forcedTranslation || targetVer === activeDomVer) {
            const domVerses = extractChapterVersesFromEditor(bookNum, chapter);
            if (domVerses && domVerses.length > 0) {
                const resObj = { verses: domVerses, translation: activeDomVer };
                chapterVersesMemCache.set(cacheKey, resObj);
                return resObj;
            }
        }

        // 2. Public Domain HelloAO API (supports BSB, WEB, KJV, ASV, YLT, LSV, FBV, ULT)
        const usfm = BOOK_USFM_CODES[bookNum];
        const apiVerMap = { BSB: 'BSB', WEB: 'ENGWEBP', KJV: 'eng_kjv', ASV: 'eng_asv', YLT: 'eng_ylt', LSV: 'eng_lsv', FBV: 'eng_fbv', MSB: 'BSB', ULT: 'eng_ult' };
        const tryVers = [apiVerMap[targetVer] || 'BSB', 'BSB'];
        for (const vCode of Array.from(new Set(tryVers))) {
            try {
                const res = await fetch(`https://bible.helloao.org/api/${vCode}/${usfm}/${chapter}.json`);
                if (!res.ok) continue;
                const data = await res.json();
                const items = data && data.chapter && Array.isArray(data.chapter.content) ? data.chapter.content : [];
                const verses = [];
                items.forEach((it) => {
                    if (!it || it.type !== 'verse') return;
                    const vNum = parseInt(it.number, 10);
                    if (!vNum) return;
                    const parts = Array.isArray(it.content) ? it.content : [];
                    const text = parts.map((p) => {
                        if (typeof p === 'string') return p;
                        if (p && typeof p.text === 'string') return p.text;
                        return '';
                    }).join(' ').replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
                    if (text) verses.push({ verse: vNum, text });
                });
                if (verses.length > 0) {
                    const resolvedVer = (vCode === 'BSB' && targetVer !== 'MSB') ? 'BSB' : targetVer;
                    const resObj = { verses, translation: resolvedVer };
                    chapterVersesMemCache.set(cacheKey, resObj);
                    return resObj;
                }
            } catch (e) {}
        }

        // 3. Offline sample fallback for Hebrews 1:1-4 if completely offline
        if (bookNum === 58 && chapter === 1) {
            return {
                translation: 'BSB',
                verses: [
                    { verse: 1, text: 'On many past occasions and in many different ways, God spoke to our fathers through the prophets.' },
                    { verse: 2, text: 'But in these last days He has spoken to us by His Son, whom He appointed heir of all things, and through whom He made the universe.' },
                    { verse: 3, text: 'The Son is the radiance of God’s glory and the exact representation of His nature, upholding all things by His powerful word. After He had provided purification for sins, He sat down at the right hand of the Majesty on high.' },
                    { verse: 4, text: 'So He became as far superior to the angels as the name He has inherited is excellent beyond theirs.' }
                ]
            };
        }
        return null;
    }

    function tokenizeVerses(verses) {
        const tokens = [];
        (verses || []).forEach((vObj) => {
            const words = String(vObj.text || '').trim().split(/\s+/).filter(Boolean);
            words.forEach((w, idx) => {
                tokens.push({
                    verse: vObj.verse,
                    isVerseStart: idx === 0,
                    text: w
                });
            });
        });
        return tokens;
    }

    // Smartly parses pasted Bible text from ESV, NIV, NASB, CSB, EHV, Logos, BibleGateway, etc.
    // Supports line-by-line verses, inline verse numbers ("1 In the beginning... 2 Now..."),
    // superscript digits ("¹ In the beginning... ² Now..."), bracketed numbers ("[1] ..."),
    // chapter:verse prefixes ("1:1 ..."), or plain unnumbered paragraphs.
    function parsePastedCustomScripture(rawText, opts = {}) {
        const stripFootnotes = opts.stripFootnotes !== false;
        let text = String(rawText || '').replace(/\r\n?/g, '\n').trim();
        if (!text) return [];

        // Convert Unicode superscript digits (⁰¹²³⁴⁵⁶⁷⁸⁹) into regular digits separated cleanly
        const supMap = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9' };
        text = text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => ' ' + m.split('').map((ch) => supMap[ch] || '').join('') + ' ');

        if (stripFootnotes) {
            // Remove common copy-pasted footnote callouts like [a], [1a], †, ‡, ᵃᵇᶜ
            text = text
                .replace(/\[[a-z]{1,2}\]/gi, '')
                .replace(/[†‡§¶]/g, '')
                .replace(/[ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ]+/g, '');
        }

        // Normalize bracketed verse numbers like [12] when followed by text
        text = text.replace(/(?:^|\s)\[(\d{1,3})\](?=\s*[A-Za-z“"‘'(])/g, ' $1 ');

        // Remove optional "Chapter:Verse" chapter prefix like "1:1 " -> "1 "
        text = text.replace(/(?:^|\n|\s)\d{1,3}:(\d{1,3})(?=\s+[A-Za-z“"‘'(])/g, ' $1');

        const cleanedLines = text.split(/\n+/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

        // Case A: Every line (or majority of lines) begins with a verse number
        const numberedLineCount = cleanedLines.filter((l) => /^\d{1,3}\b/.test(l)).length;
        if (cleanedLines.length >= 2 && numberedLineCount >= Math.ceil(cleanedLines.length * 0.6)) {
            const verses = [];
            cleanedLines.forEach((line) => {
                const m = line.match(/^(\d{1,3})[.):]?\s+(.+)$/);
                if (m) {
                    verses.push({ verse: parseInt(m[1], 10), text: m[2].trim() });
                } else if (verses.length) {
                    verses[verses.length - 1].text += ' ' + line;
                } else {
                    verses.push({ verse: 1, text: line });
                }
            });
            if (verses.length) return verses;
        }

        // Case B: Inline verse numbers inside a paragraph (e.g. "1 Long ago... 2 but in these last days... 3 He is...")
        const flat = cleanedLines.join(' ').replace(/\s+/g, ' ').trim();
        const markerRe = /(?:^|\s)(\d{1,3})[.)]?(?=\s+[A-Za-z“"‘'(])/g;
        const matches = [];
        let m;
        while ((m = markerRe.exec(flat)) !== null) {
            const num = parseInt(m[1], 10);
            if (!num || num > 176) continue;
            if (matches.length === 0) {
                matches.push({ num, start: m.index, textStart: markerRe.lastIndex });
            } else {
                const prev = matches[matches.length - 1].num;
                if (num > prev && num <= prev + 5) {
                    matches.push({ num, start: m.index, textStart: markerRe.lastIndex });
                }
            }
        }
        if (matches.length >= 2 || (matches.length === 1 && matches[0].start === 0)) {
            const verses = [];
            for (let i = 0; i < matches.length; i++) {
                const cur = matches[i];
                const endPos = (i + 1 < matches.length) ? matches[i + 1].start : flat.length;
                const vText = flat.slice(cur.textStart, endPos).trim();
                if (vText) verses.push({ verse: cur.num, text: vText });
            }
            if (verses.length) return verses;
        }

        // Case C: Plain unnumbered text -> each non-empty line becomes a verse block
        return cleanedLines.map((line, i) => ({ verse: i + 1, text: line }));
    }

    async function loadPassageIntoActiveSession(refInput, forcedTranslation = null) {
        const parsed = parsePassageRef(refInput);
        if (!parsed) {
            showStudyToast('Enter a valid reference like "Hebrews 1:1-4" or "Romans 8:1-11".', 'warn');
            return false;
        }
        showStudyToast(`Loading ${parsed.displayRef}...`, 'info');
        const sBefore = getActiveSession();
        const builtInVers = new Set(['BSB', 'WEB', 'KJV', 'ASV', 'YLT', 'LSV', 'FBV', 'ULT']);
        const fallbackVer = (sBefore.translation && builtInVers.has(String(sBefore.translation).toUpperCase())) ? sBefore.translation : null;
        const wantTrans = (forcedTranslation && !String(forcedTranslation).startsWith('__')) ? forcedTranslation : fallbackVer;
        const fetched = await fetchChapterVerses(parsed.bookNum, parsed.chapter, wantTrans);
        if (!fetched || !fetched.verses.length) {
            showStudyToast('Could not fetch that chapter right now — use "Paste Custom Text" to load offline.', 'warn');
            return false;
        }
        const maxV = fetched.verses[fetched.verses.length - 1].verse;
        const clampedEnd = Math.min(parsed.endVerse, maxV);
        const ranged = fetched.verses.filter((v) => v.verse >= parsed.startVerse && v.verse <= clampedEnd);
        if (!ranged.length) {
            showStudyToast(`No verses found in ${parsed.displayRef}.`, 'warn');
            return false;
        }

        const before = fetched.verses.filter((v) => v.verse >= Math.max(1, parsed.startVerse - 4) && v.verse < parsed.startVerse);
        const after = fetched.verses.filter((v) => v.verse > clampedEnd && v.verse <= Math.min(maxV, clampedEnd + 4));

        const s = getActiveSession();
        const prettyRef = clampedEnd > parsed.startVerse
            ? `${parsed.bookName} ${parsed.chapter}:${parsed.startVerse}–${clampedEnd}`
            : `${parsed.bookName} ${parsed.chapter}:${parsed.startVerse}`;

        s.passageRef = prettyRef;
        s.title = prettyRef;
        s.bookNum = parsed.bookNum;
        s.chapter = parsed.chapter;
        s.startVerse = parsed.startVerse;
        s.endVerse = clampedEnd;
        s.translation = fetched.translation || 'BSB';
        s.verses = ranged;
        s.tokens = tokenizeVerses(ranged);
        s.marks = {};
        if (s.diagram) s.diagram.customChips = null;
        s.context.surroundingBefore = before;
        s.context.surroundingAfter = after;
        // Auto-suggest genre by canonical book number
        s.context.genre = guessGenreForBook(parsed.bookNum);
        obsUndoStack = [];
        saveAllSessions();
        renderStudyStudio();
        showStudyToast(`Loaded ${prettyRef} (${ranged.length} verse${ranged.length === 1 ? '' : 's'})!`, 'ok');
        return true;
    }

    function guessGenreForBook(bookNum) {
        if (!bookNum) return 'Epistle / Letter';
        if (bookNum >= 45 && bookNum <= 65) return 'Epistle / Letter';
        if (bookNum >= 40 && bookNum <= 43) return 'Gospel';
        if (bookNum === 66 || bookNum === 27) return 'Apocalyptic';
        if (bookNum >= 18 && bookNum <= 22) return 'Poetry / Wisdom';
        if (bookNum >= 23 && bookNum <= 39) return 'Prophecy';
        if (bookNum === 3 || bookNum === 5) return 'Law / Covenant';
        return 'Narrative';
    }

    /* =========================================================================
       3. LOCK / COMPLETION VALIDATION RULES (STRICT STEP-BY-STEP PROGRESSION)
       ========================================================================= */
    function getStepCompletionStatus(s) {
        const markCount = Object.keys(s.marks || {}).length;
        const obsHasText = Boolean(
            (s.obsNotes.whoWhat || '').trim().length >= 8 ||
            (s.obsNotes.patterns || '').trim().length >= 8 ||
            (s.obsNotes.questions || '').trim().length >= 8
        );
        const step1 = {
            passageLoaded: (s.tokens || []).length > 0,
            enoughMarks: markCount >= 3,
            hasNotes: obsHasText,
            markCount
        };
        step1.ready = step1.passageLoaded && step1.enoughMarks && step1.hasNotes;

        const ringEntries = Object.entries(s.context.rings || {});
        const filledRings = ringEntries.filter(([, v]) => String(v || '').trim().length >= 10).map(([k]) => k);
        const immDone = filledRings.includes('immediate');
        const step2 = {
            immediateDone: immDone,
            filledCount: filledRings.length,
            filledRings,
            enoughRings: filledRings.length >= 3
        };
        step2.ready = step2.immediateDone && step2.enoughRings;

        const hasBigIdea = String(s.interp.bigIdea || '').trim().length >= 10;
        const hasSynthesis = Boolean(
            String(s.interp.structureFlow || '').trim().length >= 8 ||
            String(s.interp.wordInsights || '').trim().length >= 8 ||
            String(s.interp.timelessPrinciple || '').trim().length >= 8
        );
        const step3 = {
            hasBigIdea,
            hasSynthesis
        };
        step3.ready = step3.hasBigIdea && step3.hasSynthesis;

        const hasOrig = String(s.application.origUnderstanding || '').trim().length >= 8 &&
                        String(s.application.origApplication || '').trim().length >= 8;
        const hasPersonal = String(s.application.head || '').trim().length >= 6 ||
                            String(s.application.heart || '').trim().length >= 6 ||
                            String(s.application.hands || '').trim().length >= 6;
        const step4 = {
            hasOrig,
            hasPersonal
        };
        step4.ready = step4.hasOrig && step4.hasPersonal;

        return { 1: step1, 2: step2, 3: step3, 4: step4 };
    }

    function attemptCompleteCurrentStep(stepNum) {
        const s = getActiveSession();
        const st = getStepCompletionStatus(s);
        if (!st[stepNum].ready) {
            if (stepNum === 1) {
                showStudyToast('To unlock Context: load a passage, mark at least 3 words/phrases, and jot down an observation note.', 'warn');
            } else if (stepNum === 2) {
                showStudyToast('Context is key! Complete Ring 1 (Immediate Context) plus at least 2 more Context Rings to unlock Interpretation.', 'warn');
            } else if (stepNum === 3) {
                showStudyToast('To unlock Application: write your Main Point / Big Idea plus at least one syntax, structure, or theological principle note.', 'warn');
            } else if (stepNum === 4) {
                showStudyToast('Complete both Original Audience questions and at least one Personal Application (Head/Heart/Hands) to finish.', 'warn');
            }
            return;
        }
        s.completedSteps[stepNum] = true;
        if (stepNum < 4) {
            s.unlockedStep = Math.max(s.unlockedStep || 1, stepNum + 1);
            s.activeStep = stepNum + 1;
            saveAllSessions();
            renderStudyStudio();
            const names = { 2: 'Context (Concentric Circles)', 3: 'Interpretation (Meaning & Synthesis)', 4: 'Application (Hermeneutical Bridge)' };
            showStudyToast(`Step ${stepNum} complete! Unlocked Step ${stepNum + 1}: ${names[stepNum + 1]}.`, 'ok');
        } else {
            saveAllSessions();
            renderStudyStudio();
            showStudyToast('Inductive Bible Study completed! You can export or send it to LexFlow Master Notes.', 'ok');
            openStudyReportModal();
        }
    }

    function switchToStep(stepNum) {
        const s = getActiveSession();
        if (stepNum > (s.unlockedStep || 1)) {
            const prevName = ['', 'Observation', 'Context', 'Interpretation'][stepNum - 1];
            showStudyToast(`Locked — complete Step ${stepNum - 1} (${prevName}) first to unlock this step.`, 'warn');
            return;
        }
        s.activeStep = stepNum;
        saveAllSessions();
        renderStudyStudio();
    }

    /* =========================================================================
       4. CSS STYLES (FULL-SCREEN STUDIO APP, MARKUP STYLES & DIAGRAMMER)
       ========================================================================= */
    function ensureStudyModeStyles() {
        if (document.getElementById('lfStudyModeStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfStudyModeStyles';
        st.textContent = `
            #lfStudyModeOverlay,
            #lfDiagramModeOverlay {
                position: fixed;
                inset: 0;
                z-index: 2147483560;
                display: none;
                flex-direction: column;
                background: var(--lf-studio-app-bg, #f8fafc);
                color: var(--lf-studio-ink, #1e293b);
                font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
                overflow: hidden;
            }
            #lfStudyModeOverlay.open,
            #lfDiagramModeOverlay.open {
                display: flex;
            }
            .lf-diag-standalone-body {
                flex: 1 1 0%;
                min-height: 0;
                display: flex;
                flex-direction: column;
                padding: 10px 12px max(10px, env(safe-area-inset-bottom)) 12px;
                overflow: hidden;
            }
            .lf-diag-standalone-body .lf-diag-shell {
                flex: 1 1 0%;
                height: auto;
                min-height: 0;
            }

            /* Top Studio Header */
            .lf-sm-topbar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: max(8px, env(safe-area-inset-top)) 14px 8px 14px;
                background: var(--lf-studio-bar-bg, rgba(255,255,255,0.95));
                border-bottom: 1px solid var(--lf-studio-border, rgba(99,102,241,0.22));
                flex-shrink: 0;
                flex-wrap: wrap;
            }
            .lf-sm-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                height: 32px;
                padding: 0 11px;
                border-radius: 10px;
                border: 1px solid var(--lf-studio-border, rgba(99,102,241,0.25));
                background: rgba(148, 163, 184, 0.11);
                color: var(--lf-studio-ink, #1e293b);
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                transition: all 0.14s ease;
                touch-action: manipulation;
            }
            .lf-sm-btn:hover {
                border-color: var(--lf-studio-accent, #4f46e5);
                background: rgba(99, 102, 241, 0.14);
            }
            .lf-sm-btn.primary {
                background: var(--lf-studio-accent, #4f46e5);
                border-color: var(--lf-studio-accent, #4f46e5);
                color: #ffffff;
            }
            .lf-sm-btn.primary:hover { filter: brightness(1.07); }
            .lf-sm-btn.emerald {
                background: #059669;
                border-color: #059669;
                color: #ffffff;
            }
            .lf-sm-btn.emerald:hover { background: #047857; }
            .lf-sm-btn.danger {
                color: #ef4444;
                border-color: rgba(239, 68, 68, 0.35);
            }
            .lf-sm-btn.danger:hover {
                background: rgba(239, 68, 68, 0.12);
            }
            .lf-sm-btn:disabled {
                opacity: 0.48;
                cursor: not-allowed;
            }

            /* Progressive Locked Stepper Bar */
            .lf-sm-stepper {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                padding: 8px 14px;
                background: var(--lf-studio-page-bg, #ffffff);
                border-bottom: 1px solid var(--lf-studio-border, rgba(99,102,241,0.2));
                flex-shrink: 0;
                overflow-x: auto;
                scrollbar-width: none;
            }
            .lf-sm-stepper::-webkit-scrollbar { display: none; }
            .lf-sm-step-pill {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 7px 14px;
                border-radius: 999px;
                border: 1.5px solid var(--lf-studio-border, rgba(148,163,184,0.35));
                background: rgba(148, 163, 184, 0.08);
                color: var(--lf-studio-ink, #1e293b);
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                transition: all 0.15s ease;
            }
            .lf-sm-step-pill .step-badge {
                width: 22px;
                height: 22px;
                border-radius: 999px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 11px;
                font-weight: 800;
                background: rgba(148, 163, 184, 0.22);
            }
            .lf-sm-step-pill.active {
                background: var(--lf-studio-accent, #4f46e5);
                border-color: var(--lf-studio-accent, #4f46e5);
                color: #ffffff;
                box-shadow: 0 4px 14px rgba(79, 70, 229, 0.30);
            }
            .lf-sm-step-pill.active .step-badge {
                background: rgba(255, 255, 255, 0.24);
                color: #ffffff;
            }
            .lf-sm-step-pill.done:not(.active) {
                border-color: rgba(16, 185, 129, 0.55);
                background: rgba(16, 185, 129, 0.12);
                color: #059669;
            }
            html.dark .lf-sm-step-pill.done:not(.active) { color: #34d399; }
            .lf-sm-step-pill.done:not(.active) .step-badge {
                background: #10b981;
                color: #ffffff;
            }
            .lf-sm-step-pill.locked {
                opacity: 0.52;
                cursor: not-allowed;
                border-style: dashed;
            }
            .lf-sm-step-arrow {
                color: var(--lf-studio-muted, #94a3b8);
                font-size: 10px;
                flex-shrink: 0;
            }

            /* Workspace Body & Cards */
            .lf-sm-body {
                flex: 1 1 0%;
                min-height: 0;
                overflow-y: auto;
                -webkit-overflow-scrolling: touch;
                padding: 14px 16px 24px 16px;
            }
            .lf-sm-grid-2 {
                display: grid;
                grid-template-columns: minmax(0, 1.55fr) minmax(300px, 0.95fr);
                gap: 14px;
                max-width: 1520px;
                margin: 0 auto;
                align-items: start;
            }
            @media (max-width: 1024px) {
                .lf-sm-grid-2 { grid-template-columns: minmax(0, 1fr); }
            }
            .lf-sm-card {
                background: var(--lf-studio-page-bg, #ffffff);
                border: 1px solid var(--lf-studio-border, rgba(99,102,241,0.22));
                border-radius: 16px;
                padding: 14px 16px;
                box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
            }
            .lf-sm-input, .lf-sm-textarea, .lf-sm-select {
                width: 100%;
                border-radius: 10px;
                border: 1px solid var(--lf-studio-border, rgba(148,163,184,0.38));
                background: rgba(148, 163, 184, 0.08);
                color: var(--lf-studio-ink, #1e293b);
                font-size: 12.5px;
                padding: 8px 10px;
                outline: none;
                font-family: inherit;
                box-sizing: border-box;
            }
            .lf-sm-input:focus, .lf-sm-textarea:focus, .lf-sm-select:focus {
                border-color: var(--lf-studio-accent, #4f46e5);
                box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.16);
            }
            .lf-sm-textarea {
                min-height: 76px;
                resize: vertical;
                line-height: 1.5;
            }
            .lf-sm-label {
                display: block;
                font-size: 11px;
                font-weight: 800;
                text-transform: uppercase;
                letter-spacing: 0.04em;
                color: var(--lf-studio-muted, #64748b);
                margin-bottom: 5px;
            }

            /* Step 1: Observation Canvas & Markup Token Styles */
            .lf-obs-canvas {
                font-family: var(--lf-studio-font, Georgia, serif);
                font-size: 20px;
                line-height: 2.15;
                padding: 18px 20px;
                border-radius: 14px;
                border: 1px solid var(--lf-studio-border, rgba(99,102,241,0.22));
                background: var(--lf-studio-page-bg, #ffffff);
                user-select: none;
                -webkit-user-select: none;
                min-height: 220px;
            }
            .lf-obs-canvas.is-select-mode {
                user-select: text;
                -webkit-user-select: text;
                cursor: text;
            }
            .lf-obs-canvas.is-select-mode .lf-obs-tok,
            .lf-obs-canvas.is-select-mode .lf-obs-phrase {
                cursor: text;
            }
            .lf-obs-canvas.is-select-mode .lf-obs-tok:hover {
                background: transparent;
            }
            .lf-theme-set-pill {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 4px 8px 4px 7px;
                border-radius: 10px;
                border: 1.5px solid var(--lf-studio-border, rgba(148,163,184,0.36));
                background: rgba(148, 163, 184, 0.08);
                color: var(--lf-studio-ink, #1e293b);
                font-size: 11.5px;
                font-weight: 700;
                transition: all 0.14s ease;
                user-select: none;
            }
            .lf-theme-set-pill.checked {
                border-color: var(--lf-studio-accent, #4f46e5);
                background: rgba(99, 102, 241, 0.11);
            }
            .lf-theme-set-pill label {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                cursor: pointer;
            }
            .lf-theme-set-pill input[type="checkbox"] {
                accent-color: var(--lf-studio-accent, #4f46e5);
                width: 13px;
                height: 13px;
                cursor: pointer;
                margin: 0;
            }
            .lf-theme-set-icon-btn {
                border: none;
                background: transparent;
                padding: 0 2px;
                cursor: pointer;
                font-size: 11px;
                line-height: 1;
                color: var(--lf-studio-muted, #64748b);
                transition: color 0.12s ease, transform 0.12s ease;
            }
            .lf-theme-set-icon-btn:hover {
                color: var(--lf-studio-accent, #4f46e5);
                transform: scale(1.12);
            }
            .lf-theme-set-icon-btn.is-perm {
                color: #f59e0b;
            }
            .lf-theme-set-icon-btn.is-del:hover {
                color: #ef4444;
            }
            .lf-theme-group-box {
                padding: 8px 10px;
                border-radius: 12px;
                border: 1px solid var(--lf-studio-border, rgba(148,163,184,0.28));
                background: rgba(148, 163, 184, 0.05);
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .lf-theme-group-hdr {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-wrap: wrap;
                font-size: 11px;
                font-weight: 800;
                color: var(--lf-studio-ink, #1e293b);
            }
            .lf-obs-vnum {
                display: inline-block;
                font-family: 'Inter', system-ui, sans-serif;
                font-size: 0.62em;
                font-weight: 800;
                vertical-align: super;
                color: var(--lf-studio-vnum, #d97706);
                margin: 0 4px 0 8px;
                user-select: none;
            }
            .lf-obs-vnum:first-child { margin-left: 0; }
            .lf-obs-tok {
                display: inline;
                padding: 2px 3px;
                border-radius: 4px;
                cursor: pointer;
                transition: background-color 0.08s ease;
                -webkit-box-decoration-break: clone;
                box-decoration-break: clone;
            }
            .lf-obs-tok:hover {
                background: rgba(99, 102, 241, 0.14);
            }
            .lf-obs-tok.lf-obs-dragging {
                background: rgba(99, 102, 241, 0.28) !important;
                outline: 1.5px dashed var(--lf-studio-accent, #4f46e5);
            }
            .lf-obs-phrase {
                display: inline;
                padding: 1px 4px;
                margin: 0 1px;
                cursor: pointer;
                -webkit-box-decoration-break: clone;
                box-decoration-break: clone;
            }
            .lf-obs-phrase.mk-highlight {
                border-radius: 6px;
                background: var(--mk-bg);
                padding: 2px 5px;
            }
            .lf-obs-phrase.mk-underline {
                border-bottom: 2.5px solid var(--mk-col);
                padding-bottom: 1px;
            }
            .lf-obs-phrase.mk-double {
                border-bottom: 4px double var(--mk-col);
                padding-bottom: 1px;
            }
            .lf-obs-phrase.mk-circle {
                border: 2px solid var(--mk-col);
                border-radius: 999px;
                padding: 1px 8px;
                background: var(--mk-soft);
            }
            .lf-obs-phrase.mk-box {
                border: 2px solid var(--mk-col);
                border-radius: 4px;
                padding: 1px 6px;
                background: var(--mk-soft);
            }
            .lf-obs-phrase.mk-wavy {
                text-decoration: underline wavy var(--mk-col);
                text-decoration-thickness: 2px;
                text-underline-offset: 4px;
            }

            .lf-theme-chip {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 5px 10px;
                border-radius: 999px;
                border: 1.5px solid rgba(148, 163, 184, 0.35);
                background: rgba(148, 163, 184, 0.08);
                color: var(--lf-studio-ink, #1e293b);
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.14s ease;
            }
            .lf-theme-chip.active {
                border-color: var(--chip-col);
                box-shadow: 0 0 0 2px var(--chip-col);
                background: rgba(148, 163, 184, 0.18);
            }
            .lf-style-btn {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 5px 9px;
                border-radius: 9px;
                border: 1px solid var(--lf-studio-border, rgba(148,163,184,0.35));
                background: rgba(148, 163, 184, 0.08);
                color: var(--lf-studio-ink, #1e293b);
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
            }
            .lf-style-btn.active {
                background: var(--lf-studio-accent, #4f46e5);
                border-color: var(--lf-studio-accent, #4f46e5);
                color: #ffffff;
            }

            /* Step 2: Concentric Circles of Context */
            .lf-ctx-ring-svg circle {
                cursor: pointer;
                transition: opacity 0.16s ease, stroke-width 0.16s ease;
            }
            .lf-ctx-ring-svg circle:hover {
                opacity: 0.96;
            }
            .lf-ctx-ring-btn {
                display: flex;
                align-items: center;
                justify-content: space-between;
                width: 100%;
                padding: 9px 12px;
                border-radius: 12px;
                border: 1.5px solid var(--lf-studio-border, rgba(148,163,184,0.28));
                background: rgba(148, 163, 184, 0.06);
                color: var(--lf-studio-ink, #1e293b);
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                text-align: left;
                transition: all 0.14s ease;
            }
            .lf-ctx-ring-btn.active {
                border-color: var(--ring-col);
                background: rgba(99, 102, 241, 0.10);
                box-shadow: 0 0 0 1px var(--ring-col);
            }

            /* Step 3: Full-Width Reed-Kellogg Phrase Diagrammer + Collapsible Sidebars */
            .lf-diag-shell {
                display: flex;
                align-items: stretch;
                gap: 10px;
                width: 100%;
                height: calc(100dvh - 196px);
                min-height: 520px;
                position: relative;
            }
            @media (max-width: 960px) {
                .lf-diag-shell {
                    flex-direction: column;
                    height: auto;
                }
            }
            .lf-diag-left-panel {
                width: 268px;
                flex-shrink: 0;
                display: flex;
                flex-direction: column;
                border-radius: 16px;
                border: 1px solid var(--lf-studio-border, rgba(99,102,241,0.25));
                background: var(--lf-studio-page-bg, #ffffff);
                overflow: hidden;
                box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
            }
            .lf-diag-left-panel.collapsed {
                display: none;
            }
            @media (max-width: 960px) {
                .lf-diag-left-panel {
                    width: 100%;
                    max-height: 240px;
                }
            }
            .lf-diag-panel-hdr {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                padding: 9px 11px;
                border-bottom: 1px solid var(--lf-studio-border, rgba(148,163,184,0.22));
                background: var(--lf-studio-bar-bg, rgba(255,255,255,0.94));
                flex-shrink: 0;
            }
            .lf-diag-passage-list {
                flex: 1 1 0%;
                min-height: 0;
                overflow-y: auto;
                padding: 10px;
                display: flex;
                flex-direction: column;
                gap: 10px;
                -webkit-overflow-scrolling: touch;
            }
            .lf-diag-verse-group {
                display: flex;
                flex-direction: column;
                gap: 5px;
            }
            .lf-diag-verse-hdr {
                font-size: 10px;
                font-weight: 800;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                color: var(--lf-studio-vnum, #d97706);
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .lf-diag-chip-wrap {
                display: flex;
                flex-wrap: wrap;
                gap: 5px;
            }
            .lf-diag-phrase-chip {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 5px 9px;
                border-radius: 9px;
                border: 1px solid var(--lf-studio-border, rgba(99,102,241,0.32));
                background: rgba(99, 102, 241, 0.08);
                color: var(--lf-studio-ink, #1e293b);
                font-size: 12px;
                font-weight: 600;
                line-height: 1.3;
                cursor: grab;
                text-align: left;
                font-family: Georgia, serif;
                transition: background-color 0.12s ease, border-color 0.12s ease, transform 0.08s ease;
                user-select: none;
            }
            .lf-diag-phrase-chip:hover {
                background: var(--lf-studio-accent, #4f46e5);
                border-color: var(--lf-studio-accent, #4f46e5);
                color: #ffffff;
            }
            .lf-diag-phrase-chip:active {
                cursor: grabbing;
                transform: scale(0.97);
            }
            .lf-diag-phrase-chip.is-used {
                background: rgba(16, 185, 129, 0.12);
                border-color: rgba(16, 185, 129, 0.42);
                opacity: 0.82;
            }
            .lf-chip-text {
                display: inline;
                line-height: 1.45;
            }
            .lf-chip-word {
                display: inline;
            }
            .lf-chip-gap {
                display: inline-block;
                width: 4px;
                position: relative;
                vertical-align: baseline;
                transition: width 0.1s ease;
            }
            /* Live Cmd (Mac) / Ctrl (PC) or Split-Mode Styling */
            .lf-diag-passage-list.split-mode .lf-diag-phrase-chip[data-splittable="1"] {
                cursor: col-resize;
                border-style: dashed;
                border-color: #f59e0b;
                background: rgba(245, 158, 11, 0.09);
            }
            .lf-diag-passage-list.split-mode .lf-diag-phrase-chip[data-splittable="1"]:hover {
                background: rgba(245, 158, 11, 0.16);
                border-color: #d97706;
                color: var(--lf-studio-ink, #1e293b);
            }
            .lf-diag-passage-list.split-mode .lf-diag-phrase-chip[data-splittable="1"] .lf-chip-gap {
                width: 9px;
            }
            .lf-diag-passage-list.split-mode .lf-diag-phrase-chip[data-splittable="1"] .lf-chip-gap::after {
                content: '';
                position: absolute;
                left: 50%;
                top: -2px;
                bottom: -2px;
                width: 1px;
                transform: translateX(-50%);
                background: rgba(217, 119, 6, 0.34);
                border-radius: 2px;
            }
            .lf-diag-passage-list.split-mode .lf-diag-phrase-chip[data-splittable="1"] .lf-chip-gap.is-cut-target::after {
                width: 2.5px;
                top: -4px;
                bottom: -4px;
                background: #ea580c;
                box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.38);
            }
            .lf-diag-chip-merge {
                display: none;
                align-items: center;
                justify-content: center;
                width: 18px;
                height: 18px;
                align-self: center;
                border-radius: 999px;
                border: 1px dashed rgba(99, 102, 241, 0.55);
                background: rgba(99, 102, 241, 0.10);
                color: var(--lf-studio-accent, #4f46e5);
                font-size: 11px;
                font-weight: 800;
                line-height: 1;
                cursor: pointer;
                padding: 0;
                transition: all 0.12s ease;
            }
            .lf-diag-chip-merge:hover {
                background: var(--lf-studio-accent, #4f46e5);
                border-color: var(--lf-studio-accent, #4f46e5);
                color: #ffffff;
                transform: scale(1.12);
            }
            .lf-diag-passage-list.split-mode .lf-diag-chip-merge {
                display: inline-flex;
            }
            .lf-diag-phrase-chip.is-word-selected {
                background: var(--lf-studio-accent, #4f46e5) !important;
                border-color: var(--lf-studio-accent, #4f46e5) !important;
                color: #ffffff !important;
                opacity: 1 !important;
                box-shadow: 0 2px 8px rgba(79, 70, 229, 0.34);
            }
            .lf-diag-phrase-chip.is-word-selected i {
                color: #ffffff !important;
            }
            .lf-diag-multi-tray {
                display: none;
                flex-direction: column;
                gap: 6px;
                padding: 8px 9px;
                border-bottom: 1px solid var(--lf-studio-border);
                background: rgba(79, 70, 229, 0.09);
                flex-shrink: 0;
            }
            .lf-diag-multi-tray.open {
                display: flex;
            }
            .lf-diag-multi-preview {
                display: flex;
                align-items: center;
                gap: 6px;
                padding: 5px 8px;
                border-radius: 9px;
                border: 1.5px dashed var(--lf-studio-accent, #4f46e5);
                background: var(--lf-studio-page-bg, #ffffff);
                color: var(--lf-studio-ink, #1e293b);
                font-family: Georgia, serif;
                font-size: 12px;
                font-weight: 700;
                line-height: 1.3;
                cursor: grab;
                user-select: none;
            }
            .lf-diag-multi-preview:active {
                cursor: grabbing;
            }
            .lf-diag-stage-shell {
                flex: 1 1 0%;
                min-width: 0;
                display: flex;
                flex-direction: column;
                border-radius: 16px;
                border: 1px solid var(--lf-studio-border, rgba(99,102,241,0.25));
                background: var(--lf-studio-page-bg, #ffffff);
                overflow: hidden;
                min-height: 460px;
                box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
                position: relative;
            }
            .lf-diag-toolbar {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 5px;
                padding: 8px 10px;
                border-bottom: 1px solid var(--lf-studio-border, rgba(148,163,184,0.22));
                background: var(--lf-studio-bar-bg, rgba(255,255,255,0.94));
                flex-shrink: 0;
            }
            .lf-diag-canvas-scroll {
                flex: 1 1 0%;
                min-height: 360px;
                overflow: auto;
                position: relative;
                touch-action: none;
            }
            .lf-diag-canvas-scroll.theme-dark {
                background-color: #08090c;
                background-image: radial-gradient(rgba(148, 163, 184, 0.18) 1px, transparent 1px);
                background-size: 16px 16px;
            }
            .lf-diag-canvas-scroll.theme-light {
                background-color: #fcfbf7;
                background-image: radial-gradient(rgba(100, 116, 139, 0.20) 1px, transparent 1px);
                background-size: 16px 16px;
            }
            .lf-diag-canvas-scroll.drag-over {
                box-shadow: inset 0 0 0 3px var(--lf-studio-accent, #4f46e5);
            }
            .lf-diag-stage-wrap {
                position: relative;
                display: inline-block;
                min-width: 100%;
                min-height: 100%;
                vertical-align: top;
            }
            .lf-diag-edge-expand {
                position: absolute;
                z-index: 15;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                border: 1px dashed rgba(99, 102, 241, 0.55);
                background: rgba(15, 23, 42, 0.72);
                color: #c7d2fe;
                font-family: 'Inter', system-ui, sans-serif;
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
                opacity: 0.52;
                transition: opacity 0.14s ease, background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
                user-select: none;
            }
            .lf-diag-canvas-scroll.theme-light .lf-diag-edge-expand {
                background: rgba(255, 255, 255, 0.86);
                color: #4338ca;
                border-color: rgba(79, 70, 229, 0.45);
            }
            .lf-diag-edge-expand:hover {
                opacity: 1;
                background: #4f46e5;
                color: #ffffff !important;
                border-color: #4f46e5;
            }
            .lf-diag-edge-expand.right {
                top: 50%;
                right: 10px;
                transform: translateY(-50%);
                padding: 12px 7px;
                border-radius: 10px;
                writing-mode: vertical-rl;
                text-orientation: mixed;
            }
            .lf-diag-edge-expand.bottom {
                left: 50%;
                bottom: 10px;
                transform: translateX(-50%);
                padding: 6px 14px;
                border-radius: 10px;
            }
            .lf-diag-edge-expand.corner {
                right: 10px;
                bottom: 10px;
                padding: 6px 10px;
                border-radius: 10px;
            }
            .lf-diag-zoom-pill {
                display: inline-flex;
                align-items: center;
                border-radius: 9px;
                border: 1px solid var(--lf-studio-border, rgba(99,102,241,0.25));
                background: rgba(148, 163, 184, 0.10);
                overflow: hidden;
                height: 28px;
            }
            .lf-diag-zoom-pill button {
                border: none;
                background: transparent;
                color: var(--lf-studio-ink, #1e293b);
                font-size: 11px;
                font-weight: 800;
                padding: 0 7px;
                height: 100%;
                cursor: pointer;
                transition: background-color 0.12s ease, color 0.12s ease;
            }
            .lf-diag-zoom-pill button:hover {
                background: var(--lf-studio-accent, #4f46e5);
                color: #ffffff;
            }
            .lf-diag-inline-input {
                position: absolute;
                z-index: 40;
                min-width: 140px;
                height: 30px;
                padding: 2px 9px;
                border-radius: 7px;
                border: 2px solid #4f46e5;
                background: #ffffff;
                color: #0f172a;
                font-family: Georgia, serif;
                font-size: 15px;
                font-weight: 500;
                box-shadow: 0 8px 24px rgba(15, 23, 42, 0.35);
                outline: none;
            }
            .lf-diag-canvas-scroll.theme-dark .lf-diag-inline-input {
                background: #18181b;
                color: #f8fafc;
                border-color: #818cf8;
            }
            .lf-diag-inspector {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
                padding: 8px 11px;
                border-top: 1px solid var(--lf-studio-border, rgba(148,163,184,0.22));
                background: var(--lf-studio-bar-bg, rgba(255,255,255,0.96));
                font-size: 11.5px;
                flex-shrink: 0;
            }
            .lf-diag-right-drawer {
                width: 345px;
                flex-shrink: 0;
                display: flex;
                flex-direction: column;
                border-radius: 16px;
                border: 1px solid var(--lf-studio-border, rgba(99,102,241,0.25));
                background: var(--lf-studio-page-bg, #ffffff);
                box-shadow: 0 4px 18px rgba(15, 23, 42, 0.08);
                overflow: hidden;
            }
            .lf-diag-right-drawer.collapsed {
                display: none;
            }
            @media (max-width: 960px) {
                .lf-diag-right-drawer {
                    width: 100%;
                }
            }
            .lf-diag-right-body {
                flex: 1 1 0%;
                min-height: 0;
                overflow-y: auto;
                padding: 12px 14px;
                display: flex;
                flex-direction: column;
                gap: 11px;
            }
            .lf-diag-status-dot {
                width: 8px;
                height: 8px;
                border-radius: 999px;
                display: inline-block;
                flex-shrink: 0;
            }

            /* Step Footer */
            .lf-sm-footer {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 16px max(10px, env(safe-area-inset-bottom)) 16px;
                background: var(--lf-studio-bar-bg, rgba(255,255,255,0.96));
                border-top: 1px solid var(--lf-studio-border, rgba(99,102,241,0.22));
                flex-shrink: 0;
            }
            .lf-sm-chk-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 4px 10px;
                border-radius: 999px;
                font-size: 11px;
                font-weight: 700;
                background: rgba(148, 163, 184, 0.14);
                color: var(--lf-studio-muted, #64748b);
            }
            .lf-sm-chk-pill.ok {
                background: rgba(16, 185, 129, 0.16);
                color: #059669;
            }
            html.dark .lf-sm-chk-pill.ok { color: #34d399; }

            /* Toast & Sub-Modals */
            #lfStudyToast {
                position: fixed;
                bottom: 72px;
                left: 50%;
                transform: translateX(-50%) translateY(10px);
                z-index: 2147483640;
                padding: 9px 16px;
                border-radius: 999px;
                background: #0f172a;
                color: #f8fafc;
                font-size: 12px;
                font-weight: 700;
                box-shadow: 0 10px 28px rgba(0,0,0,0.34);
                opacity: 0;
                pointer-events: none;
                transition: opacity 0.18s ease, transform 0.18s ease;
                max-width: min(92vw, 560px);
                text-align: center;
            }
            #lfStudyToast.show {
                opacity: 1;
                transform: translateX(-50%) translateY(0);
            }
            #lfStudyToast[data-tone="ok"] { background: #065f46; border: 1px solid #34d399; }
            #lfStudyToast[data-tone="warn"] { background: #92400e; border: 1px solid #fbbf24; }

            #lfStudySubModalBackdrop {
                position: fixed;
                inset: 0;
                z-index: 2147483625;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
                background: rgba(2, 6, 23, 0.62);
            }
            #lfStudySubModalBackdrop.open { display: flex; }
            #lfStudySubModalCard {
                width: min(760px, 96vw);
                max-height: 88dvh;
                display: flex;
                flex-direction: column;
                border-radius: 18px;
                background: var(--lf-studio-page-bg, #ffffff);
                color: var(--lf-studio-ink, #1e293b);
                border: 1.5px solid var(--lf-studio-border, rgba(99,102,241,0.35));
                box-shadow: 0 24px 60px rgba(0,0,0,0.38);
                overflow: hidden;
            }
        `;
        document.head.appendChild(st);
    }

    /* =========================================================================
       5. DOM SCAFFOLD & OPEN / CLOSE LIFECYCLE
       ========================================================================= */
    function ensureStudyDOM() {
        ensureStudyModeStyles();
        let ov = document.getElementById('lfStudyModeOverlay');
        if (!ov) {
            ov = document.createElement('div');
            ov.id = 'lfStudyModeOverlay';
            ov.setAttribute('role', 'dialog');
            ov.setAttribute('aria-modal', 'true');
            ov.setAttribute('aria-label', 'LexFlow Inductive Bible Study Mode');
            document.body.appendChild(ov);
        }
        if (!document.getElementById('lfStudySubModalBackdrop')) {
            const bd = document.createElement('div');
            bd.id = 'lfStudySubModalBackdrop';
            bd.innerHTML = `<div id="lfStudySubModalCard"></div>`;
            bd.addEventListener('click', (e) => { if (e.target === bd) closeStudySubModal(); });
            document.body.appendChild(bd);
        }
        return ov;
    }

    function openStudySubModal(title, bodyHtml, footerHtml) {
        const bd = document.getElementById('lfStudySubModalBackdrop');
        const card = document.getElementById('lfStudySubModalCard');
        if (!bd || !card) return;
        card.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 16px;border-bottom:1px solid var(--lf-studio-border);">
                <div style="font-weight:800;font-size:14px;">${title}</div>
                <button type="button" id="lfStudySubModalClose" style="border:none;background:transparent;color:inherit;font-size:18px;font-weight:800;cursor:pointer;">&times;</button>
            </div>
            <div style="flex:1;overflow-y:auto;padding:14px 16px;">${bodyHtml}</div>
            ${footerHtml ? `<div style="padding:11px 16px;border-top:1px solid var(--lf-studio-border);display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">${footerHtml}</div>` : ''}
        `;
        card.querySelector('#lfStudySubModalClose').addEventListener('click', closeStudySubModal);
        bd.classList.add('open');
    }

    function closeStudySubModal() {
        document.getElementById('lfStudySubModalBackdrop')?.classList.remove('open');
    }

    function ensureDiagramDOM() {
        ensureStudyDOM(); // ensures shared styles, toast, and sub-modal backdrop exist
        let ov = document.getElementById('lfDiagramModeOverlay');
        if (!ov) {
            ov = document.createElement('div');
            ov.id = 'lfDiagramModeOverlay';
            ov.setAttribute('role', 'dialog');
            ov.setAttribute('aria-modal', 'true');
            ov.setAttribute('aria-label', 'LexFlow Reed-Kellogg Phrase Diagram Studio');
            document.body.appendChild(ov);
        }
        return ov;
    }

    window.openLexFlowStudyMode = function openLexFlowStudyMode() {
        if (isDiagramOpen && typeof window.closeLexFlowDiagramMode === 'function') {
            window.closeLexFlowDiagramMode();
        }
        loadAllSessions();
        const ov = ensureStudyDOM();
        isStudyOpen = true;
        document.documentElement.classList.add('lf-study-mode-open');
        ov.classList.add('open');

        // Auto-load passage on brand new empty session so user sees text immediately!
        const s = getActiveSession();
        if (!s.tokens || s.tokens.length === 0) {
            const suggested = s.passageRef || detectCurrentLexFlowPassageSuggestion();
            s.passageRef = suggested;
            renderStudyStudio();
            loadPassageIntoActiveSession(suggested);
        } else {
            renderStudyStudio();
        }
        if (typeof window.syncLexFlowStudioModeSegment === 'function') {
            try { window.syncLexFlowStudioModeSegment(); } catch (e) {}
        }
    };

    window.closeLexFlowStudyMode = function closeLexFlowStudyMode() {
        isStudyOpen = false;
        isDraggingObs = false;
        if (window.__lfObsPointerUpHandler) {
            window.removeEventListener('pointerup', window.__lfObsPointerUpHandler);
            window.__lfObsPointerUpHandler = null;
        }
        saveAllSessions();
        document.documentElement.classList.remove('lf-study-mode-open');
        document.getElementById('lfStudyModeOverlay')?.classList.remove('open');
        closeStudySubModal();
        if (typeof window.syncLexFlowStudioModeSegment === 'function') {
            try { window.syncLexFlowStudioModeSegment(); } catch (e) {}
        }
    };

    window.isLexFlowStudyModeOpen = () => isStudyOpen;

    window.openLexFlowDiagramMode = function openLexFlowDiagramMode(prefillRef = null, prefillCustom = null) {
        if (isStudyOpen && typeof window.closeLexFlowStudyMode === 'function') {
            window.closeLexFlowStudyMode();
        }
        loadAllDiagrams();
        const ov = ensureDiagramDOM();
        isDiagramOpen = true;
        document.documentElement.classList.add('lf-diagram-mode-open');
        ov.classList.add('open');

        const d = getActiveDiagramDoc();
        if (prefillCustom && Array.isArray(prefillCustom.verses) && prefillCustom.verses.length && !(d.diagram.nodes || []).length) {
            d.passageRef = prefillCustom.passageRef || prefillRef || 'Custom Passage';
            d.title = d.passageRef;
            d.translation = prefillCustom.translation || 'Custom';
            d.verses = JSON.parse(JSON.stringify(prefillCustom.verses));
            d.diagram.customChips = null;
            clearSelectedMultiWords();
            saveAllDiagrams(true);
            renderDiagramStudio();
        } else if (prefillRef && !d.verses.length && !(d.diagram.nodes || []).length) {
            d.passageRef = prefillRef;
            d.title = prefillRef;
            renderDiagramStudio();
            loadPassageIntoDiagramDoc(prefillRef);
        } else if (!d.verses || d.verses.length === 0) {
            const suggested = d.passageRef || detectCurrentLexFlowPassageSuggestion();
            d.passageRef = suggested;
            renderDiagramStudio();
            if (suggested) loadPassageIntoDiagramDoc(suggested);
        } else {
            renderDiagramStudio();
        }
        if (typeof window.syncLexFlowStudioModeSegment === 'function') {
            try { window.syncLexFlowStudioModeSegment(); } catch (e) {}
        }
    };

    window.closeLexFlowDiagramMode = function closeLexFlowDiagramMode() {
        if (isDiagramOpen) {
            closeInlineCanvasEditor(true, getActiveDiagramDoc());
            saveAllDiagrams(false);
        }
        clearTimeout(diagAutoLoadTimer);
        isDiagramOpen = false;
        diagDragState = null;
        diagMarqueeBox = null;
        diagChipModHeld = false;
        document.documentElement.classList.remove('lf-diagram-mode-open');
        document.getElementById('lfDiagramModeOverlay')?.classList.remove('open');
        closeStudySubModal();
        if (typeof window.syncLexFlowStudioModeSegment === 'function') {
            try { window.syncLexFlowStudioModeSegment(); } catch (e) {}
        }
    };

    window.isLexFlowDiagramModeOpen = () => isDiagramOpen;

    /* =========================================================================
       6. MASTER RENDERER
       ========================================================================= */
    function renderStudyStudio() {
        const ov = ensureStudyDOM();
        const s = getActiveSession();
        const status = getStepCompletionStatus(s);
        const step = Math.min(s.activeStep || 1, s.unlockedStep || 1);
        s.activeStep = step;

        const sessionOptions = sessions.map((sess) => {
            const doneCount = Object.values(sess.completedSteps || {}).filter(Boolean).length;
            const sel = sess.id === s.id ? 'selected' : '';
            return `<option value="${escapeHtml(sess.id)}" ${sel}>${escapeHtml(sess.title || 'Untitled Study')} (${doneCount}/4)</option>`;
        }).join('');

        const stepsMeta = [
            { num: 1, title: '1. Observation', sub: 'Markup & Themes' },
            { num: 2, title: '2. Context', sub: 'Concentric Circles' },
            { num: 3, title: '3. Interpretation', sub: 'Meaning & Synthesis' },
            { num: 4, title: '4. Application', sub: 'Then → Bridge → Now' }
        ];

        const stepperHtml = stepsMeta.map((m, idx) => {
            const isLocked = m.num > (s.unlockedStep || 1);
            const isDone = Boolean(s.completedSteps[m.num]);
            const isAct = m.num === step;
            const cls = `lf-sm-step-pill${isAct ? ' active' : ''}${isDone ? ' done' : ''}${isLocked ? ' locked' : ''}`;
            const badge = isLocked
                ? '<i class="fa-solid fa-lock text-[10px]"></i>'
                : (isDone ? '<i class="fa-solid fa-check text-[10px]"></i>' : String(m.num));
            return `
                ${idx > 0 ? '<i class="fa-solid fa-chevron-right lf-sm-step-arrow"></i>' : ''}
                <button type="button" class="${cls}" data-sm-step="${m.num}" title="${isLocked ? 'Complete previous step to unlock' : m.sub}">
                    <span class="step-badge">${badge}</span>
                    <span>${m.title}</span>
                </button>
            `;
        }).join('');

        let bodyHtml = '';
        if (step === 1) bodyHtml = renderStep1ObservationHtml(s, status[1]);
        else if (step === 2) bodyHtml = renderStep2ContextHtml(s, status[2]);
        else if (step === 3) bodyHtml = renderStep3InterpretationHtml(s, status[3]);
        else bodyHtml = renderStep4ApplicationHtml(s, status[4]);

        const footerHtml = renderStepFooterHtml(s, step, status[step]);

        ov.innerHTML = `
            <div class="lf-sm-topbar">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <button type="button" id="lfSmExitBtn" class="lf-sm-btn" title="Return to main LexFlow workspace">
                        <i class="fa-solid fa-arrow-left text-[11px]"></i>
                        <span>Back to LexFlow</span>
                    </button>
                    <div style="display:flex;align-items:center;gap:7px;">
                        <span style="width:26px;height:26px;border-radius:8px;background:var(--lf-studio-accent,#4f46e5);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px;">
                            <i class="fa-solid fa-graduation-cap"></i>
                        </span>
                        <div>
                            <div style="font-weight:800;font-size:13.5px;line-height:1.1;">Inductive Study Studio</div>
                            <div style="font-size:10.5px;color:var(--lf-studio-muted,#64748b);">${escapeHtml(s.passageRef || 'Choose a passage to begin')} ${s.translation ? '· ' + escapeHtml(s.translation) : ''}</div>
                        </div>
                    </div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <select id="lfSmSessionSelect" class="lf-sm-select" style="width:auto;min-width:170px;height:32px;padding:0 8px;font-weight:700;" title="Switch between saved Study Sessions">${sessionOptions}</select>
                    <button type="button" id="lfSmTopPasteBtn" class="lf-sm-btn" title="Paste your own Bible translation (ESV, NIV, NASB, EHV, CSB, etc.) into this study">
                        <i class="fa-solid fa-paste text-[10px]" style="color:var(--lf-studio-accent,#4f46e5);"></i><span>Paste Version</span>
                    </button>
                    <button type="button" id="lfSmNewSessionBtn" class="lf-sm-btn" title="Start a new passage study">
                        <i class="fa-solid fa-plus text-[10px]"></i><span>New Study</span>
                    </button>
                    <button type="button" id="lfSmReportBtn" class="lf-sm-btn" title="View, Print, Copy, or Send Study Guide to LexFlow Master Notes">
                        <i class="fa-solid fa-file-lines text-[11px]"></i><span>Study Guide</span>
                    </button>
                    ${sessions.length > 1 ? `<button type="button" id="lfSmDeleteSessionBtn" class="lf-sm-btn danger" title="Delete this study session"><i class="fa-solid fa-trash text-[10px]"></i></button>` : ''}
                </div>
            </div>
            <div class="lf-sm-stepper">${stepperHtml}</div>
            <div class="lf-sm-body" id="lfSmBodyScroll">${bodyHtml}</div>
            <div class="lf-sm-footer">${footerHtml}</div>
        `;

        bindTopChromeEvents(ov);
        if (step === 1) bindStep1Events(ov, s);
        else if (step === 2) bindStep2Events(ov, s);
        else if (step === 3) bindStep3Events(ov, s);
        else bindStep4Events(ov, s);
    }

    function renderStepFooterHtml(s, step, st) {
        let checks = '';
        let nextLabel = '';
        if (step === 1) {
            checks = `
                <span class="lf-sm-chk-pill ${st.passageLoaded ? 'ok' : ''}"><i class="fa-solid ${st.passageLoaded ? 'fa-circle-check' : 'fa-circle'}"></i> Passage Loaded</span>
                <span class="lf-sm-chk-pill ${st.enoughMarks ? 'ok' : ''}"><i class="fa-solid ${st.enoughMarks ? 'fa-circle-check' : 'fa-circle'}"></i> Marked ${st.markCount}/3+ Words</span>
                <span class="lf-sm-chk-pill ${st.hasNotes ? 'ok' : ''}"><i class="fa-solid ${st.hasNotes ? 'fa-circle-check' : 'fa-circle'}"></i> Observation Note</span>
            `;
            nextLabel = s.unlockedStep >= 2 ? 'Continue to Step 2: Context →' : 'Complete Observation & Unlock Context →';
        } else if (step === 2) {
            checks = `
                <span class="lf-sm-chk-pill ${st.immediateDone ? 'ok' : ''}"><i class="fa-solid ${st.immediateDone ? 'fa-circle-check' : 'fa-circle'}"></i> Ring 1: Immediate Context</span>
                <span class="lf-sm-chk-pill ${st.enoughRings ? 'ok' : ''}"><i class="fa-solid ${st.enoughRings ? 'fa-circle-check' : 'fa-circle'}"></i> ${st.filledCount}/3+ Context Rings</span>
            `;
            nextLabel = s.unlockedStep >= 3 ? 'Continue to Step 3: Interpretation →' : 'Complete Context & Unlock Interpretation →';
        } else if (step === 3) {
            checks = `
                <span class="lf-sm-chk-pill ${st.hasBigIdea ? 'ok' : ''}"><i class="fa-solid ${st.hasBigIdea ? 'fa-circle-check' : 'fa-circle'}"></i> Main Point / Big Idea</span>
                <span class="lf-sm-chk-pill ${st.hasSynthesis ? 'ok' : ''}"><i class="fa-solid ${st.hasSynthesis ? 'fa-circle-check' : 'fa-circle'}"></i> Syntax / Principle Note</span>
            `;
            nextLabel = s.unlockedStep >= 4 ? 'Continue to Step 4: Application →' : 'Complete Interpretation & Unlock Application →';
        } else {
            checks = `
                <span class="lf-sm-chk-pill ${st.hasOrig ? 'ok' : ''}"><i class="fa-solid ${st.hasOrig ? 'fa-circle-check' : 'fa-circle'}"></i> Original Audience Answered</span>
                <span class="lf-sm-chk-pill ${st.hasPersonal ? 'ok' : ''}"><i class="fa-solid ${st.hasPersonal ? 'fa-circle-check' : 'fa-circle'}"></i> Concrete Application</span>
            `;
            nextLabel = 'Complete Study & Open Study Guide ✓';
        }

        const prevBtn = step > 1
            ? `<button type="button" id="lfSmPrevStepBtn" class="lf-sm-btn"><i class="fa-solid fa-arrow-left text-[10px]"></i><span>Back</span></button>`
            : '';

        return `
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">${checks}</div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                ${prevBtn}
                <button type="button" id="lfSmCompleteStepBtn" class="lf-sm-btn ${st.ready ? 'emerald' : 'primary'}">
                    <span>${nextLabel}</span>
                </button>
            </div>
        `;
    }

    function bindTopChromeEvents(ov) {
        ov.querySelector('#lfSmExitBtn')?.addEventListener('click', window.closeLexFlowStudyMode);
        ov.querySelector('#lfSmSessionSelect')?.addEventListener('change', (e) => {
            activeSessionId = e.target.value;
            clearDiagramSelection();
            saveAllSessions();
            renderStudyStudio();
        });
        ov.querySelector('#lfSmTopPasteBtn')?.addEventListener('click', () => openPastePassageModal(getActiveSession()));
        ov.querySelector('#lfSmNewSessionBtn')?.addEventListener('click', () => {
            const s = createBlankSession(detectCurrentLexFlowPassageSuggestion());
            sessions.unshift(s);
            activeSessionId = s.id;
            clearDiagramSelection();
            saveAllSessions();
            renderStudyStudio();
            loadPassageIntoActiveSession(s.passageRef);
        });
        ov.querySelector('#lfSmDeleteSessionBtn')?.addEventListener('click', () => {
            if (sessions.length <= 1) return;
            if (!confirm('Delete this saved Study Session?')) return;
            sessions = sessions.filter((x) => x.id !== activeSessionId);
            activeSessionId = sessions[0].id;
            clearDiagramSelection();
            saveAllSessions();
            renderStudyStudio();
        });
        ov.querySelector('#lfSmReportBtn')?.addEventListener('click', openStudyReportModal);
        ov.querySelectorAll('[data-sm-step]').forEach((btn) => {
            btn.addEventListener('click', () => switchToStep(parseInt(btn.dataset.smStep, 10)));
        });
        ov.querySelector('#lfSmPrevStepBtn')?.addEventListener('click', () => {
            const s = getActiveSession();
            if (s.activeStep > 1) switchToStep(s.activeStep - 1);
        });
        ov.querySelector('#lfSmCompleteStepBtn')?.addEventListener('click', () => {
            const s = getActiveSession();
            attemptCompleteCurrentStep(s.activeStep || 1);
        });
        ov.querySelector('#lfSmOpenBigIdeaPill')?.addEventListener('click', () => {
            diagRightPanelOpen = true;
            renderStudyStudio();
            setTimeout(() => document.getElementById('lfInterpBigIdea')?.focus(), 40);
        });
    }

    /* =========================================================================
       7. STEP 1: OBSERVATION (PASSAGE LOADER, MARKUP CANVAS & CUSTOM THEMES)
       ========================================================================= */
    function hexToRgba(hex, alpha) {
        const clean = String(hex || '#6366f1').replace('#', '');
        const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
        const num = parseInt(full, 16);
        if (Number.isNaN(num)) return `rgba(99,102,241,${alpha})`;
        const r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
        return `rgba(${r},${g},${b},${alpha})`;
    }

    function renderObservationTokensHtml(s) {
        if (!s.tokens || !s.tokens.length) {
            return `<div style="text-align:center;padding:34px 16px;color:var(--lf-studio-muted,#64748b);font-family:Inter,sans-serif;font-size:13px;">
                <i class="fa-solid fa-book-open text-2xl mb-2 block opacity-50"></i>
                Enter a Scripture range above (for example, <strong>Hebrews 1:1-4</strong> or <strong>Romans 8:1-11</strong>) and click <strong>Load Passage</strong> to begin observing the text.
            </div>`;
        }

        const themeMap = getAllThemeMarksMap(s);
        const marks = s.marks || {};
        let out = '';
        let i = 0;

        while (i < s.tokens.length) {
            const tok = s.tokens[i];
            if (tok.isVerseStart) {
                out += `<span class="lf-obs-vnum">${tok.verse}</span>`;
            }
            const m = marks[i];
            if (m && m.themeId && themeMap.has(m.themeId)) {
                const th = themeMap.get(m.themeId);
                const grp = m.groupId || (`single_${i}`);
                let j = i;
                while (
                    j + 1 < s.tokens.length &&
                    !s.tokens[j + 1].isVerseStart &&
                    marks[j + 1] &&
                    marks[j + 1].groupId === grp &&
                    marks[j + 1].themeId === m.themeId &&
                    marks[j + 1].style === m.style
                ) {
                    j++;
                }
                const styleId = m.style || th.style || 'highlight';
                const cssVars = `--mk-col:${th.color};--mk-bg:${hexToRgba(th.color, 0.28)};--mk-soft:${hexToRgba(th.color, 0.12)};`;
                let inner = '';
                for (let k = i; k <= j; k++) {
                    inner += `<span class="lf-obs-tok" data-tok-idx="${k}">${escapeHtml(s.tokens[k].text)}</span>${k < j ? ' ' : ''}`;
                }
                out += `<span class="lf-obs-phrase mk-${escapeHtml(styleId)}" style="${cssVars}" title="${escapeHtml(th.name)} (${styleId}) — click to toggle or erase">${inner}</span> `;
                i = j + 1;
            } else {
                out += `<span class="lf-obs-tok" data-tok-idx="${i}">${escapeHtml(tok.text)}</span> `;
                i++;
            }
        }
        return out;
    }

    function buildThemeTallyHtml(s) {
        const themeMap = getAllThemeMarksMap(s);
        const marks = s.marks || {};
        const groupsByTheme = new Map();
        themeMap.forEach((_, id) => groupsByTheme.set(id, []));

        let i = 0;
        while (i < (s.tokens || []).length) {
            const m = marks[i];
            if (m && themeMap.has(m.themeId)) {
                const grp = m.groupId || (`single_${i}`);
                let j = i;
                while (
                    j + 1 < s.tokens.length &&
                    !s.tokens[j + 1].isVerseStart &&
                    marks[j + 1] &&
                    marks[j + 1].groupId === grp
                ) {
                    j++;
                }
                const phrase = s.tokens.slice(i, j + 1).map((t) => t.text).join(' ');
                const v = s.tokens[i].verse;
                groupsByTheme.get(m.themeId).push({ phrase, verse: v });
                i = j + 1;
            } else {
                i++;
            }
        }

        const items = [];
        groupsByTheme.forEach((hits, themeId) => {
            if (!hits.length) return;
            const th = themeMap.get(themeId);
            items.push(`
                <div style="padding:7px 9px;border-radius:10px;border:1px solid ${hexToRgba(th.color, 0.35)};background:${hexToRgba(th.color, 0.08)};margin-bottom:6px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;font-weight:800;margin-bottom:4px;">
                        <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <span style="width:9px;height:9px;border-radius:999px;background:${th.color};"></span>
                            <span>${escapeHtml(th.name)}</span>
                            ${th.setName ? `<span style="font-size:10px;font-weight:700;opacity:0.65;">(${escapeHtml(th.setName)})</span>` : ''}
                        </span>
                        <span style="font-family:monospace;font-size:10.5px;opacity:0.8;">${hits.length}&times;</span>
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:4px;">
                        ${hits.map((h) => `<span style="font-size:11px;padding:1px 6px;border-radius:6px;background:rgba(148,163,184,0.16);"><strong>v${h.verse}</strong> ${escapeHtml(h.phrase)}</span>`).join('')}
                    </div>
                </div>
            `);
        });

        if (!items.length) {
            return `<div style="font-size:11.5px;color:var(--lf-studio-muted,#64748b);font-style:italic;padding:6px 2px;">
                Click any word—or click &amp; drag across a phrase—on the canvas to mark themes. Marked words automatically tally here!
            </div>`;
        }
        return items.join('');
    }

    function renderStep1ObservationHtml(s) {
        ensureSessionThemeSets(s);
        const allMarksMap = getAllThemeMarksMap(s);
        const checkedMarks = getCheckedThemeMarks(s);
        if (activeThemeId && !allMarksMap.has(activeThemeId)) {
            activeThemeId = checkedMarks[0]?.id || '';
        }
        const activeMarkObj = activeThemeId ? allMarksMap.get(activeThemeId) : null;
        const isSelectMode = activeMarkStyle === 'select';
        const isEraseMode = activeMarkStyle === 'erase';
        const newStudyMode = getNewStudyThemeMode();

        // 1A. Checkable Theme Sets list (check to show a theme's named marks underneath)
        const themeSetsChecklistHtml = (s.themeSets || []).length
            ? (s.themeSets || []).map((ts) => `
                <div class="lf-theme-set-pill ${ts.checked ? 'checked' : ''}" data-theme-set-id="${escapeHtml(ts.id)}">
                    <label title="Check to show '${escapeHtml(ts.name)}' named marks below">
                        <input type="checkbox" data-toggle-theme-set="${escapeHtml(ts.id)}" ${ts.checked ? 'checked' : ''}>
                        <span>${escapeHtml(ts.name)}</span>
                        <span style="font-size:10px;opacity:0.65;">(${(ts.items || []).length})</span>
                    </label>
                    <button type="button" class="lf-theme-set-icon-btn ${ts.permanent ? 'is-perm' : ''}" data-perm-theme-set="${escapeHtml(ts.id)}" title="${ts.permanent ? 'Saved Permanently for future studies (click to make This Study Only)' : 'This Study Only (click to save Permanently for future studies)'}">
                        <i class="fa-${ts.permanent ? 'solid' : 'regular'} fa-star"></i>
                    </button>
                    <button type="button" class="lf-theme-set-icon-btn is-del" data-del-theme-set="${escapeHtml(ts.id)}" title="Erase theme '${escapeHtml(ts.name)}'">&times;</button>
                </div>
            `).join('')
            : `<span style="font-size:11.5px;color:var(--lf-studio-muted);font-style:italic;">No themes yet — click <strong>+ New Theme</strong> to create one (or click <strong>Reset</strong> to load starter themes).</span>`;

        // 1B. Named Marks nested underneath each checked Theme Set
        const checkedSets = (s.themeSets || []).filter((ts) => ts.checked);
        const checkedGroupsHtml = checkedSets.length
            ? checkedSets.map((ts) => {
                const chipsHtml = (ts.items || []).length
                    ? (ts.items || []).map((mk) => {
                        const isAct = mk.id === activeThemeId && !isSelectMode && !isEraseMode;
                        return `
                            <button type="button" class="lf-theme-chip ${isAct ? 'active' : ''}" data-obs-theme="${escapeHtml(mk.id)}" data-obs-set="${escapeHtml(ts.id)}" style="--chip-col:${mk.color};" title="${escapeHtml(mk.name)} (${escapeHtml(mk.style || 'highlight')}) — click to mark, click again for Select mode">
                                <span style="width:10px;height:10px;border-radius:999px;background:${mk.color};flex-shrink:0;"></span>
                                <span>${escapeHtml(mk.name)}</span>
                                <span class="lf-del-theme" data-del-mark="${escapeHtml(mk.id)}" data-del-mark-set="${escapeHtml(ts.id)}" title="Erase '${escapeHtml(mk.name)}'" style="margin-left:2px;opacity:0.62;font-weight:900;">&times;</span>
                            </button>
                        `;
                    }).join('')
                    : `<span style="font-size:11px;color:var(--lf-studio-muted);font-style:italic;">No named marks in this theme yet — click <strong>+ Add Mark</strong>.</span>`;
                return `
                    <div class="lf-theme-group-box">
                        <div class="lf-theme-group-hdr">
                            <span style="display:inline-flex;align-items:center;gap:6px;">
                                <span>${escapeHtml(ts.name)}</span>
                                <span style="font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:999px;background:${ts.permanent ? 'rgba(245,158,11,0.16)' : 'rgba(148,163,184,0.18)'};color:${ts.permanent ? '#d97706' : 'var(--lf-studio-muted)'};">${ts.permanent ? '★ Permanent' : 'This Study'}</span>
                            </span>
                            <div style="display:inline-flex;align-items:center;gap:4px;">
                                <button type="button" class="lf-sm-btn" data-add-mark-set="${escapeHtml(ts.id)}" style="height:23px;padding:0 8px;font-size:10.5px;" title="Add a named highlight/mark under '${escapeHtml(ts.name)}'">
                                    <i class="fa-solid fa-plus text-[9px]"></i><span>Add Mark</span>
                                </button>
                                <button type="button" class="lf-sm-btn" data-rename-theme-set="${escapeHtml(ts.id)}" style="height:23px;padding:0 7px;font-size:10px;" title="Rename theme '${escapeHtml(ts.name)}'">
                                    <i class="fa-solid fa-pen text-[9px]"></i>
                                </button>
                            </div>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;gap:6px;">${chipsHtml}</div>
                    </div>
                `;
            }).join('')
            : `<div style="font-size:11.5px;color:var(--lf-studio-muted);font-style:italic;padding:4px 2px;">Check one or more Themes above (e.g., <strong>General Inductive</strong> or <strong>Grammar</strong>) to access their named marks here.</div>`;

        const styleBtns = MARK_STYLES.map((ms, idx) => `
            ${idx === 1 ? '<span style="width:1px;height:18px;background:var(--lf-studio-border);margin:0 2px;"></span>' : ''}
            <button type="button" class="lf-style-btn ${activeMarkStyle === ms.id ? 'active' : ''}" data-obs-style="${ms.id}" title="${ms.id === 'select' ? 'Select / Read Mode — click words freely without highlighting them (Esc)' : ms.label}">
                <i class="fa-solid ${ms.icon} text-[10px]"></i>
                <span>${ms.label}</span>
            </button>
        `).join('');

        const transList = ['BSB', 'WEB', 'KJV', 'ASV', 'YLT', 'LSV', 'FBV', 'ULT'];
        const rawTrans = String(s.translation || 'BSB').trim();
        const isCustomTrans = Boolean(rawTrans && !transList.includes(rawTrans.toUpperCase()));
        const curTrans = isCustomTrans ? '__CUSTOM_ACTIVE__' : (rawTrans.toUpperCase() || 'BSB');
        const obsTransOptions = [
            isCustomTrans ? `<option value="__CUSTOM_ACTIVE__" selected>★ ${escapeHtml(rawTrans)}</option>` : '',
            ...transList.map((v) => `<option value="${v}" ${v === curTrans ? 'selected' : ''}>${v}</option>`),
            `<option value="__PASTE_OWN__">✎ Paste Own Version…</option>`
        ].join('');

        const tipHtml = isSelectMode
            ? `<i class="fa-solid fa-arrow-pointer mr-1" style="color:var(--lf-studio-accent);"></i><strong>Select Mode:</strong> Clicking or dragging words will <strong>not</strong> highlight them. Click any Named Mark above when you’re ready to highlight.`
            : (isEraseMode
                ? `<i class="fa-solid fa-eraser mr-1" style="color:#ef4444;"></i><strong>Eraser Active:</strong> Click or drag across marked words to remove highlights. Click <strong>Select</strong> (or press <strong>Esc</strong>) to stop erasing.`
                : `<i class="fa-solid fa-highlighter mr-1" style="color:${activeMarkObj ? activeMarkObj.color : 'var(--lf-studio-accent)'};"></i><strong>Marking${activeMarkObj ? ` with “${escapeHtml(activeMarkObj.setName)} · ${escapeHtml(activeMarkObj.name)}”` : ''}:</strong> Click or drag across a phrase to mark it. Click <strong>Select</strong> (or press <strong>Esc</strong>) to browse without highlighting.`);

        return `
            <div class="lf-sm-grid-2">
                <!-- LEFT: Passage Loader + Theme Palette + Interactive Observation Canvas -->
                <div style="display:flex;flex-direction:column;gap:12px;">
                    <div class="lf-sm-card" style="display:flex;flex-direction:column;gap:10px;">
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                            <div style="flex:1;min-width:170px;position:relative;">
                                <input type="text" id="lfObsPassageInput" class="lf-sm-input" value="${escapeHtml(s.passageRef)}" placeholder="Passage range (e.g. Hebrews 1:1-4, Romans 8:1-11, Psalm 23)" style="font-weight:700;padding-left:10px;">
                            </div>
                            <select id="lfObsTransSelect" class="lf-sm-select" style="flex:0 0 auto;width:96px;height:32px;padding:0 6px;font-size:11.5px;font-weight:800;" title="Switch Bible translation or choose Paste Own Version">${obsTransOptions}</select>
                            <button type="button" id="lfObsLoadPassageBtn" class="lf-sm-btn primary">
                                <i class="fa-solid fa-book-open text-[10px]"></i><span>Load</span>
                            </button>
                            <button type="button" id="lfObsPasteTextBtn" class="lf-sm-btn" style="border-style:dashed;" title="Paste text from ESV, NIV, NASB, EHV, CSB, or any version onto the Observation canvas">
                                <i class="fa-solid fa-paste text-[10px]" style="color:var(--lf-studio-accent,#4f46e5);"></i><span>Paste Own Version</span>
                            </button>
                        </div>

                        <!-- Themes Checklist + Nested Named Marks -->
                        <div style="border-top:1px solid var(--lf-studio-border);padding-top:9px;display:flex;flex-direction:column;gap:8px;">
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                                <span class="lf-sm-label" style="margin:0;">1. Themes (Check to Show Named Marks)</span>
                                <div style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;">
                                    <select id="lfObsNewStudyThemeMode" class="lf-sm-select" style="width:auto;height:26px;padding:0 6px;font-size:10.5px;font-weight:700;" title="Choose whether each New Study keeps your ★ Permanent Themes or restarts fresh">
                                        <option value="keep" ${newStudyMode === 'keep' ? 'selected' : ''}>New Study: Keep ★ Saved</option>
                                        <option value="restart" ${newStudyMode === 'restart' ? 'selected' : ''}>New Study: Restart Defaults</option>
                                        <option value="blank" ${newStudyMode === 'blank' ? 'selected' : ''}>New Study: Start Blank</option>
                                    </select>
                                    <button type="button" id="lfObsAddThemeBtn" class="lf-sm-btn primary" style="height:26px;font-size:11px;padding:0 9px;" title="Create a new Theme (e.g., Grammar, Covenant, Christology) to organize named highlights">
                                        <i class="fa-solid fa-plus text-[9px]"></i><span>New Theme</span>
                                    </button>
                                    <button type="button" id="lfObsResetThemesBtn" class="lf-sm-btn" style="height:26px;font-size:11px;padding:0 8px;" title="Load Saved Permanent Themes, Restore Starter Themes, or Clear All Themes in this study">
                                        <i class="fa-solid fa-arrows-rotate text-[9px]"></i><span>Reset</span>
                                    </button>
                                </div>
                            </div>
                            <div style="display:flex;flex-wrap:wrap;gap:6px;">${themeSetsChecklistHtml}</div>
                            <div style="display:flex;flex-direction:column;gap:7px;">${checkedGroupsHtml}</div>
                        </div>

                        <!-- Tool & Markup Style Row -->
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid var(--lf-studio-border);padding-top:9px;">
                            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                                <span class="lf-sm-label" style="margin:0 4px 0 0;">2. Tool &amp; Style:</span>
                                ${styleBtns}
                            </div>
                            <div style="display:flex;align-items:center;gap:5px;">
                                <button type="button" id="lfObsUndoBtn" class="lf-sm-btn" style="height:28px;font-size:11px;" ${obsUndoStack.length ? '' : 'disabled'}><i class="fa-solid fa-rotate-left text-[10px]"></i><span>Undo</span></button>
                                <button type="button" id="lfObsClearMarksBtn" class="lf-sm-btn danger" style="height:28px;font-size:11px;">Clear Marks</button>
                            </div>
                        </div>
                    </div>

                    <!-- Interactive Observation Text Canvas -->
                    <div class="lf-obs-canvas ${isSelectMode ? 'is-select-mode' : ''}" id="lfObsCanvas">
                        ${renderObservationTokensHtml(s)}
                    </div>
                    <div style="font-size:11px;color:var(--lf-studio-muted,#64748b);padding:0 4px;">
                        ${tipHtml}
                    </div>
                </div>

                <!-- RIGHT: Live Theme Tally + Guided Inductive Observation Notes -->
                <div style="display:flex;flex-direction:column;gap:12px;">
                    <div class="lf-sm-card">
                        <div class="lf-sm-label" style="display:flex;align-items:center;justify-content:space-between;">
                            <span><i class="fa-solid fa-tags mr-1"></i>Marked Themes &amp; Repetitions</span>
                            <span style="font-family:monospace;">${Object.keys(s.marks || {}).length} words</span>
                        </div>
                        <div id="lfObsThemeTally" style="max-height:220px;overflow-y:auto;">${buildThemeTallyHtml(s)}</div>
                    </div>

                    <div class="lf-sm-card" style="display:flex;flex-direction:column;gap:10px;">
                        <div style="font-weight:800;font-size:13px;display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-magnifying-glass" style="color:var(--lf-studio-accent);"></i>
                            <span>Inductive Observation Notes</span>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfObsWhoWhat">Who, What, Where &amp; When? (Key People &amp; Actions)</label>
                            <textarea id="lfObsWhoWhat" class="lf-sm-textarea" placeholder="Who is speaking? Who is addressed? What main verbs or actions dominate the passage?">${escapeHtml(s.obsNotes.whoWhat)}</textarea>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfObsPatterns">Repeated Words, Contrasts, Lists &amp; Hinge Words</label>
                            <textarea id="lfObsPatterns" class="lf-sm-textarea" placeholder="Notice repeated words, contrasts (but, yet), comparisons (as, like), cause/effect (for, therefore, so that), or progression...">${escapeHtml(s.obsNotes.patterns)}</textarea>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfObsQuestions">Questions Raised by the Text (To Investigate Next)</label>
                            <textarea id="lfObsQuestions" class="lf-sm-textarea" placeholder="What terms, metaphors, OT echoes, or logical links need deeper study in Context & Interpretation?">${escapeHtml(s.obsNotes.questions)}</textarea>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function applyMarkRange(s, idxA, idxB) {
        if (activeMarkStyle === 'select') return;
        const allMarksMap = getAllThemeMarksMap(s);
        if (activeMarkStyle !== 'erase' && (!activeThemeId || !allMarksMap.has(activeThemeId))) {
            showStudyToast('Pick a Named Mark under a checked Theme first (or stay in Select mode).', 'warn');
            return;
        }
        const start = Math.max(0, Math.min(idxA, idxB));
        const end = Math.min(s.tokens.length - 1, Math.max(idxA, idxB));
        obsUndoStack.push(JSON.stringify(s.marks || {}));
        if (obsUndoStack.length > 35) obsUndoStack.shift();

        if (activeMarkStyle === 'erase') {
            for (let k = start; k <= end; k++) delete s.marks[k];
        } else {
            // If clicking a single already-marked token with the exact same theme & style, toggle it off cleanly
            if (start === end && s.marks[start] && s.marks[start].themeId === activeThemeId && s.marks[start].style === activeMarkStyle) {
                const grp = s.marks[start].groupId;
                Object.keys(s.marks).forEach((k) => {
                    if (grp ? s.marks[k].groupId === grp : Number(k) === start) delete s.marks[k];
                });
            } else {
                const groupId = 'g_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
                for (let k = start; k <= end; k++) {
                    s.marks[k] = { themeId: activeThemeId, style: activeMarkStyle, groupId };
                }
            }
        }
        saveAllSessions();
        const canvas = document.getElementById('lfObsCanvas');
        if (canvas) canvas.innerHTML = renderObservationTokensHtml(s);
        const tally = document.getElementById('lfObsThemeTally');
        if (tally) tally.innerHTML = buildThemeTallyHtml(s);
        refreshFooterOnly();
    }

    function refreshFooterOnly() {
        const s = getActiveSession();
        const status = getStepCompletionStatus(s);
        const footer = document.querySelector('#lfStudyModeOverlay .lf-sm-footer');
        if (!footer) return;
        footer.innerHTML = renderStepFooterHtml(s, s.activeStep, status[s.activeStep]);
        footer.querySelector('#lfSmPrevStepBtn')?.addEventListener('click', () => {
            if (s.activeStep > 1) switchToStep(s.activeStep - 1);
        });
        footer.querySelector('#lfSmCompleteStepBtn')?.addEventListener('click', () => {
            attemptCompleteCurrentStep(s.activeStep || 1);
        });
        footer.querySelector('#lfSmOpenBigIdeaPill')?.addEventListener('click', () => {
            diagRightPanelOpen = true;
            renderStudyStudio();
            setTimeout(() => document.getElementById('lfInterpBigIdea')?.focus(), 40);
        });
    }

    function openCreateThemeSetModal(s) {
        const bodyHtml = `
            <div style="display:flex;flex-direction:column;gap:12px;">
                <div>
                    <label class="lf-sm-label">Theme Name</label>
                    <input type="text" id="lfNewThemeSetName" class="lf-sm-input" placeholder="e.g. Grammar, Covenant, Christology, Sermon Outline...">
                </div>
                <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;cursor:pointer;padding:8px 10px;border-radius:10px;background:rgba(245,158,11,0.09);border:1px solid rgba(245,158,11,0.28);">
                    <input type="checkbox" id="lfNewThemeSetPerm" checked style="accent-color:#d97706;width:14px;height:14px;">
                    <span>★ Save permanently in my Theme Library (available for future studies)</span>
                </label>
                <div style="font-size:11.5px;color:var(--lf-studio-muted);line-height:1.45;">
                    After creating the Theme, add as many named color highlights/marks underneath it as you like (for example: <em>Main Subject</em>, <em>Main Verb</em>, <em>Sub. Clause</em>).
                </div>
            </div>
        `;
        const footerHtml = `
            <button type="button" class="lf-sm-btn" id="lfNewThemeSetCancel">Cancel</button>
            <button type="button" class="lf-sm-btn" id="lfNewThemeSetCreateOnly">Create Theme</button>
            <button type="button" class="lf-sm-btn primary" id="lfNewThemeSetCreateAndAdd">Create &amp; Add Marks →</button>
        `;
        openStudySubModal('Create New Observation Theme', bodyHtml, footerHtml);
        const card = document.getElementById('lfStudySubModalCard');
        const nameInp = card.querySelector('#lfNewThemeSetName');
        const permChk = card.querySelector('#lfNewThemeSetPerm');
        card.querySelector('#lfNewThemeSetCancel').addEventListener('click', closeStudySubModal);

        const doCreate = (openAddMarkAfter) => {
            const name = (nameInp.value || '').trim();
            if (!name) { showStudyToast('Please enter a Theme name.', 'warn'); nameInp.focus(); return; }
            ensureSessionThemeSets(s);
            const newSet = {
                id: 'set_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
                name,
                permanent: Boolean(permChk.checked),
                checked: true,
                items: []
            };
            s.themeSets.push(newSet);
            syncFlatThemesMirror(s);
            if (newSet.permanent) syncThemeSetToPermanentLibrary(newSet);
            saveAllSessions();
            closeStudySubModal();
            renderStudyStudio();
            if (openAddMarkAfter) {
                openAddNamedMarkModal(s, newSet.id);
            } else {
                showStudyToast(`Theme "${name}" created!`, 'ok');
            }
        };

        card.querySelector('#lfNewThemeSetCreateOnly').addEventListener('click', () => doCreate(false));
        card.querySelector('#lfNewThemeSetCreateAndAdd').addEventListener('click', () => doCreate(true));
        nameInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doCreate(true); } });
        setTimeout(() => nameInp.focus(), 35);
    }

    function openRenameThemeSetModal(s, setId) {
        ensureSessionThemeSets(s);
        const ts = s.themeSets.find((x) => x.id === setId);
        if (!ts) return;
        openStudySubModal(
            'Rename Theme',
            `
                <div style="display:flex;flex-direction:column;gap:8px;">
                    <label class="lf-sm-label">Theme Name</label>
                    <input type="text" id="lfRenameThemeSetInp" class="lf-sm-input" value="${escapeHtml(ts.name)}" placeholder="Theme name...">
                </div>
            `,
            `
                <button type="button" class="lf-sm-btn" id="lfRenameThemeSetCancel">Cancel</button>
                <button type="button" class="lf-sm-btn primary" id="lfRenameThemeSetSave">Save Name</button>
            `
        );
        const card = document.getElementById('lfStudySubModalCard');
        const inp = card.querySelector('#lfRenameThemeSetInp');
        card.querySelector('#lfRenameThemeSetCancel').addEventListener('click', closeStudySubModal);
        const commit = () => {
            const val = (inp.value || '').trim();
            if (!val) { showStudyToast('Please enter a Theme name.', 'warn'); return; }
            ts.name = val;
            syncFlatThemesMirror(s);
            if (ts.permanent) syncThemeSetToPermanentLibrary(ts);
            saveAllSessions();
            closeStudySubModal();
            renderStudyStudio();
            showStudyToast(`Renamed theme to "${val}".`, 'ok');
        };
        card.querySelector('#lfRenameThemeSetSave').addEventListener('click', commit);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } });
        setTimeout(() => { inp.focus(); inp.select(); }, 35);
    }

    function openAddNamedMarkModal(s, targetSetId) {
        ensureSessionThemeSets(s);
        const ts = s.themeSets.find((x) => x.id === targetSetId) || s.themeSets[0];
        if (!ts) { openCreateThemeSetModal(s); return; }
        const presets = ['#f59e0b','#6366f1','#f43f5e','#0ea5e9','#10b981','#dc2626','#a855f7','#14b8a6','#ec4899','#84cc16'];
        const setOptions = s.themeSets.map((x) => `<option value="${escapeHtml(x.id)}" ${x.id === ts.id ? 'selected' : ''}>${escapeHtml(x.name)}</option>`).join('');

        const bodyHtml = `
            <div style="display:flex;flex-direction:column;gap:12px;">
                <div>
                    <label class="lf-sm-label">Theme</label>
                    <select id="lfNewMarkSetSel" class="lf-sm-select" style="font-weight:700;">${setOptions}</select>
                </div>
                <div>
                    <label class="lf-sm-label">Named Mark / Highlight</label>
                    <input type="text" id="lfNewMarkName" class="lf-sm-input" placeholder="e.g. Main Subject, Main Verb, Direct Object, Covenant, Promise...">
                </div>
                <div>
                    <label class="lf-sm-label">Color</label>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        ${presets.map((c) => `<button type="button" class="lf-color-swatch" data-swatch="${c}" style="width:26px;height:26px;border-radius:999px;background:${c};border:2px solid rgba(15,23,42,0.2);cursor:pointer;"></button>`).join('')}
                        <input type="color" id="lfNewMarkColor" value="#0ea5e9" style="width:36px;height:28px;border:none;background:transparent;cursor:pointer;">
                    </div>
                </div>
                <div>
                    <label class="lf-sm-label">Default Mark Style</label>
                    <select id="lfNewMarkStyle" class="lf-sm-select">
                        <option value="highlight">Highlight</option>
                        <option value="underline">Underline</option>
                        <option value="double">Double Underline</option>
                        <option value="circle">Circle / Oval</option>
                        <option value="box">Box</option>
                        <option value="wavy">Wavy Underline</option>
                    </select>
                </div>
            </div>
        `;
        const footerHtml = `
            <button type="button" class="lf-sm-btn" id="lfNewMarkCancel">Done</button>
            <button type="button" class="lf-sm-btn" id="lfNewMarkAddMore">+ Save &amp; Add Another</button>
            <button type="button" class="lf-sm-btn primary" id="lfNewMarkSave">Save Mark</button>
        `;
        openStudySubModal(`Add Named Mark to “${escapeHtml(ts.name)}”`, bodyHtml, footerHtml);
        const card = document.getElementById('lfStudySubModalCard');
        const setSel = card.querySelector('#lfNewMarkSetSel');
        const nameInp = card.querySelector('#lfNewMarkName');
        const colInp = card.querySelector('#lfNewMarkColor');
        const styleSel = card.querySelector('#lfNewMarkStyle');
        card.querySelectorAll('[data-swatch]').forEach((b) => {
            b.addEventListener('click', () => { colInp.value = b.dataset.swatch; });
        });
        card.querySelector('#lfNewMarkCancel').addEventListener('click', closeStudySubModal);

        const doSave = (keepOpen) => {
            const name = (nameInp.value || '').trim();
            if (!name) { showStudyToast('Please enter a name for this mark.', 'warn'); nameInp.focus(); return; }
            const destSet = s.themeSets.find((x) => x.id === setSel.value) || ts;
            const color = colInp.value || '#0ea5e9';
            const style = styleSel.value || 'highlight';
            const newMark = { id: 'mk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), name, color, style };
            destSet.items.push(newMark);
            destSet.checked = true;
            syncFlatThemesMirror(s);
            if (destSet.permanent) syncThemeSetToPermanentLibrary(destSet);
            activeThemeId = newMark.id;
            activeMarkStyle = style;
            saveAllSessions();
            renderStudyStudio();
            if (keepOpen) {
                nameInp.value = '';
                const nextIdx = (presets.indexOf(color) + 1) % presets.length;
                colInp.value = presets[nextIdx];
                nameInp.focus();
                showStudyToast(`Added "${name}" to ${destSet.name}!`, 'ok');
            } else {
                closeStudySubModal();
                showStudyToast(`Added "${name}" to ${destSet.name}!`, 'ok');
            }
        };

        card.querySelector('#lfNewMarkAddMore').addEventListener('click', () => doSave(true));
        card.querySelector('#lfNewMarkSave').addEventListener('click', () => doSave(false));
        nameInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doSave(false); } });
        setTimeout(() => nameInp.focus(), 35);
    }

    function openResetThemesModal(s) {
        const lib = loadPermanentThemeSets();
        const bodyHtml = `
            <div style="display:flex;flex-direction:column;gap:10px;font-size:12.5px;">
                <div style="color:var(--lf-studio-muted);line-height:1.45;">
                    Manage the Themes loaded into <strong>${escapeHtml(s.passageRef || s.title || 'this study')}</strong>:
                </div>
                <button type="button" id="lfRstLoadPermBtn" class="lf-sm-btn" style="height:auto;padding:10px 12px;justify-content:flex-start;text-align:left;white-space:normal;">
                    <i class="fa-solid fa-star" style="color:#f59e0b;font-size:14px;"></i>
                    <div>
                        <div style="font-weight:800;">Load My ★ Permanent Theme Library (${lib.length} theme${lib.length === 1 ? '' : 's'})</div>
                        <div style="font-size:11px;font-weight:500;opacity:0.78;">Pulls in all themes you’ve starred as Permanent (keeps any existing highlights on this passage).</div>
                    </div>
                </button>
                <button type="button" id="lfRstSaveAllPermBtn" class="lf-sm-btn" style="height:auto;padding:10px 12px;justify-content:flex-start;text-align:left;white-space:normal;">
                    <i class="fa-solid fa-floppy-disk" style="color:#10b981;font-size:14px;"></i>
                    <div>
                        <div style="font-weight:800;">Save Current Themes as My Permanent Default Set</div>
                        <div style="font-size:11px;font-weight:500;opacity:0.78;">Marks all themes in this study as ★ Permanent so every new study starts with them.</div>
                    </div>
                </button>
                <button type="button" id="lfRstStarterBtn" class="lf-sm-btn" style="height:auto;padding:10px 12px;justify-content:flex-start;text-align:left;white-space:normal;">
                    <i class="fa-solid fa-rotate-left" style="color:var(--lf-studio-accent);font-size:14px;"></i>
                    <div>
                        <div style="font-weight:800;">Restore Starter Themes (General Inductive + Grammar)</div>
                        <div style="font-size:11px;font-weight:500;opacity:0.78;">Resets this study’s themes back to the built-in General Inductive &amp; Grammar starter sets.</div>
                    </div>
                </button>
                <button type="button" id="lfRstClearAllBtn" class="lf-sm-btn danger" style="height:auto;padding:10px 12px;justify-content:flex-start;text-align:left;white-space:normal;">
                    <i class="fa-solid fa-trash" style="font-size:14px;"></i>
                    <div>
                        <div style="font-weight:800;">Erase All Themes in This Study (Start Blank)</div>
                        <div style="font-size:11px;font-weight:500;opacity:0.78;">Clears the theme list in this study so you can build fresh custom themes from scratch.</div>
                    </div>
                </button>
            </div>
        `;
        openStudySubModal('Manage & Reset Observation Themes', bodyHtml, `<button type="button" class="lf-sm-btn" id="lfRstCloseBtn">Close</button>`);
        const card = document.getElementById('lfStudySubModalCard');
        card.querySelector('#lfRstCloseBtn').addEventListener('click', closeStudySubModal);

        card.querySelector('#lfRstLoadPermBtn').addEventListener('click', () => {
            const loaded = loadPermanentThemeSets();
            const byId = new Map((s.themeSets || []).map((x) => [x.id, x]));
            loaded.forEach((p) => byId.set(p.id, p));
            s.themeSets = Array.from(byId.values());
            syncFlatThemesMirror(s);
            saveAllSessions();
            closeStudySubModal();
            renderStudyStudio();
            showStudyToast(`Loaded ${loaded.length} Permanent Theme${loaded.length === 1 ? '' : 's'}!`, 'ok');
        });

        card.querySelector('#lfRstSaveAllPermBtn').addEventListener('click', () => {
            ensureSessionThemeSets(s);
            s.themeSets.forEach((ts) => { ts.permanent = true; });
            savePermanentThemeSets(s.themeSets);
            setNewStudyThemeMode('keep');
            saveAllSessions();
            closeStudySubModal();
            renderStudyStudio();
            showStudyToast('Saved current themes permanently for all future studies!', 'ok');
        });

        card.querySelector('#lfRstStarterBtn').addEventListener('click', () => {
            s.themeSets = cloneObj(DEFAULT_THEME_SETS);
            syncFlatThemesMirror(s);
            activeThemeId = '';
            activeMarkStyle = 'select';
            saveAllSessions();
            closeStudySubModal();
            renderStudyStudio();
            showStudyToast('Restored General Inductive & Grammar starter themes.', 'ok');
        });

        card.querySelector('#lfRstClearAllBtn').addEventListener('click', () => {
            if (!confirm('Erase all themes from this study? (Your ★ Permanent Library will stay safe unless you delete individual starred themes.)')) return;
            s.themeSets = [];
            syncFlatThemesMirror(s);
            activeThemeId = '';
            activeMarkStyle = 'select';
            saveAllSessions();
            closeStudySubModal();
            renderStudyStudio();
            showStudyToast('Cleared all themes from this study.', 'info');
        });
    }

    function openPastePassageModal(s) {
        const builtInVers = new Set(['BSB', 'WEB', 'KJV', 'ASV', 'YLT', 'LSV', 'FBV', 'ULT']);
        const isAlreadyCustom = Boolean(s.translation && !builtInVers.has(String(s.translation).toUpperCase()));
        // Start blank when switching from a built-in version so user can Cmd/Ctrl+V immediately; pre-fill if editing an existing custom paste
        const initialTxt = isAlreadyCustom ? (s.verses || []).map((v) => `${v.verse} ${v.text}`).join('\n') : '';
        const initialVer = isAlreadyCustom ? String(s.translation) : '';
        const quickVerLabels = ['ESV', 'NIV', 'NASB', 'CSB', 'EHV', 'NKJV', 'NLT', 'NRSV', 'Custom'];

        openStudySubModal(
            'Paste Your Own Bible Version → Study Canvas',
            `
                <div style="display:flex;flex-direction:column;gap:11px;">
                    <div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(130px,0.8fr);gap:8px;">
                        <div>
                            <label class="lf-sm-label">Passage Title / Reference</label>
                            <input type="text" id="lfPasteRefInp" class="lf-sm-input" value="${escapeHtml(s.passageRef)}" placeholder="e.g. Hebrews 1:1-4">
                        </div>
                        <div>
                            <label class="lf-sm-label">Version Label (Optional)</label>
                            <input type="text" id="lfPasteVerInp" class="lf-sm-input" value="${escapeHtml(initialVer)}" placeholder="e.g. ESV, NIV, EHV">
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:-4px;">
                        <span style="font-size:10px;font-weight:800;text-transform:uppercase;color:var(--lf-studio-muted);margin-right:2px;">Quick Label:</span>
                        ${quickVerLabels.map((vl) => `<button type="button" data-study-paste-ver="${vl}" class="lf-style-btn ${initialVer.toUpperCase() === vl.toUpperCase() ? 'active' : ''}" style="padding:2px 7px;font-size:10.5px;">${vl}</button>`).join('')}
                    </div>
                    <div>
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                            <label class="lf-sm-label" style="margin:0;">Paste Scripture Text (Works with inline or superscript verse numbers)</label>
                            <div style="display:inline-flex;gap:5px;">
                                <button type="button" id="lfStudyPasteClipBtn" class="lf-sm-btn" style="height:24px;padding:0 8px;font-size:10.5px;" title="Read text directly from your clipboard">
                                    <i class="fa-solid fa-clipboard text-[9px]"></i><span>Paste Clipboard</span>
                                </button>
                                <button type="button" id="lfStudyPasteClearBtn" class="lf-sm-btn" style="height:24px;padding:0 8px;font-size:10.5px;">Clear</button>
                            </div>
                        </div>
                        <textarea id="lfPasteTextInp" class="lf-sm-textarea" style="min-height:175px;font-family:Georgia,serif;font-size:15px;line-height:1.55;" placeholder="Paste any passage from ESV, NIV, NASB, EHV, CSB, BibleGateway, Logos, or your own translation...&#10;&#10;Example:&#10;1 Long ago, at many times and in many ways, God spoke to our fathers by the prophets, 2 but in these last days he has spoken to us by his Son...">${escapeHtml(initialTxt)}</textarea>
                    </div>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 10px;border-radius:10px;background:rgba(99,102,241,0.07);border:1px solid var(--lf-studio-border);">
                        <label style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;cursor:pointer;">
                            <input type="checkbox" id="lfStudyPasteCleanFnChk" checked style="accent-color:var(--lf-studio-accent,#4f46e5);">
                            <span>Clean footnote letters ([a], †, ᵃ)</span>
                        </label>
                        <div id="lfStudyPastePreviewStats" style="font-size:11px;font-weight:700;color:var(--lf-studio-muted);">Paste text above to preview study canvas</div>
                    </div>
                    <div id="lfStudyPastePreviewBox" style="display:none;max-height:82px;overflow-y:auto;padding:7px 10px;border-radius:10px;background:rgba(148,163,184,0.08);border:1px dashed var(--lf-studio-border);font-family:Georgia,serif;font-size:12.5px;line-height:1.5;"></div>
                </div>
            `,
            `
                <button type="button" class="lf-sm-btn" id="lfPasteCancel">Cancel</button>
                <button type="button" class="lf-sm-btn primary" id="lfPasteApply">
                    <i class="fa-solid fa-highlighter text-[10px]"></i><span>Load onto Study Canvas</span>
                </button>
            `
        );

        const card = document.getElementById('lfStudySubModalCard');
        const refInp = card.querySelector('#lfPasteRefInp');
        const verInp = card.querySelector('#lfPasteVerInp');
        const txtInp = card.querySelector('#lfPasteTextInp');
        const cleanChk = card.querySelector('#lfStudyPasteCleanFnChk');
        const statsEl = card.querySelector('#lfStudyPastePreviewStats');
        const previewEl = card.querySelector('#lfStudyPastePreviewBox');

        const updatePreview = () => {
            const raw = (txtInp.value || '').trim();
            if (!raw) {
                statsEl.textContent = 'Paste text above to preview study canvas';
                previewEl.style.display = 'none';
                previewEl.innerHTML = '';
                return;
            }
            const verses = parsePastedCustomScripture(raw, { stripFootnotes: cleanChk.checked });
            const toks = tokenizeVerses(verses);
            statsEl.innerHTML = `<span style="color:#10b981;">✓ ${verses.length} verse${verses.length === 1 ? '' : 's'}</span> · <strong>${toks.length}</strong> markable words ready`;
            previewEl.style.display = 'block';
            previewEl.innerHTML = verses.slice(0, 3).map((v) =>
                `<span style="margin-right:6px;"><sup style="color:var(--lf-studio-vnum,#d97706);font-family:Inter,sans-serif;font-weight:800;">${v.verse}</sup> ${escapeHtml(v.text)}</span>`
            ).join('') + (verses.length > 3 ? `<span style="font-family:Inter,sans-serif;font-size:11px;color:var(--lf-studio-muted);"> (+${verses.length - 3} more verse${verses.length - 3 === 1 ? '' : 's'}…)</span>` : '');
        };

        txtInp.addEventListener('input', updatePreview);
        cleanChk.addEventListener('change', updatePreview);
        updatePreview();

        card.querySelectorAll('[data-study-paste-ver]').forEach((b) => {
            b.addEventListener('click', () => {
                verInp.value = b.dataset.studyPasteVer;
                card.querySelectorAll('[data-study-paste-ver]').forEach((x) => x.classList.toggle('active', x === b));
            });
        });

        card.querySelector('#lfStudyPasteClipBtn')?.addEventListener('click', async () => {
            try {
                const clip = await navigator.clipboard.readText();
                if (clip && clip.trim()) {
                    txtInp.value = clip.trim();
                    updatePreview();
                    showStudyToast('Pasted from clipboard!', 'ok');
                } else {
                    showStudyToast('Clipboard is empty — copy a Bible passage first, or press Cmd/Ctrl+V in the box.', 'info');
                }
            } catch (err) {
                txtInp.focus();
                showStudyToast('Press Cmd+V (Mac) or Ctrl+V (PC) inside the text box to paste.', 'info');
            }
        });

        card.querySelector('#lfStudyPasteClearBtn')?.addEventListener('click', () => {
            txtInp.value = '';
            updatePreview();
            txtInp.focus();
        });

        card.querySelector('#lfPasteCancel').addEventListener('click', closeStudySubModal);

        card.querySelector('#lfPasteApply').addEventListener('click', () => {
            const ref = (refInp.value || '').trim() || 'Custom Passage';
            const verLabel = (verInp.value || '').trim() || 'Custom';
            const raw = (txtInp.value || '').trim();
            if (!raw) { showStudyToast('Paste your Bible text into the box first.', 'warn'); txtInp.focus(); return; }
            const verses = parsePastedCustomScripture(raw, { stripFootnotes: cleanChk.checked });
            if (!verses.length) { showStudyToast('Could not detect any text to load.', 'warn'); return; }

            s.passageRef = ref;
            s.title = ref;
            s.translation = verLabel;
            s.verses = verses;
            s.tokens = tokenizeVerses(verses);
            s.marks = {};
            obsUndoStack = [];
            if (s.diagram) s.diagram.customChips = null;

            // Auto-detect book & literary genre if the reference matches a Bible book (and silently load surrounding verses for Step 2 Context peek!)
            const parsed = parsePassageRef(ref);
            if (parsed) {
                s.bookNum = parsed.bookNum;
                s.chapter = parsed.chapter;
                s.startVerse = verses[0]?.verse || parsed.startVerse;
                s.endVerse = verses[verses.length - 1]?.verse || parsed.endVerse;
                s.context.genre = guessGenreForBook(parsed.bookNum);
                fetchChapterVerses(parsed.bookNum, parsed.chapter, 'BSB').then((fetched) => {
                    if (!fetched || !fetched.verses.length) return;
                    const maxV = fetched.verses[fetched.verses.length - 1].verse;
                    s.context.surroundingBefore = fetched.verses.filter((v) => v.verse >= Math.max(1, s.startVerse - 4) && v.verse < s.startVerse);
                    s.context.surroundingAfter = fetched.verses.filter((v) => v.verse > s.endVerse && v.verse <= Math.min(maxV, s.endVerse + 4));
                    saveAllSessions();
                }).catch(() => {});
            } else {
                s.context.surroundingBefore = [];
                s.context.surroundingAfter = [];
            }

            s.activeStep = 1;
            saveAllSessions();
            closeStudySubModal();
            renderStudyStudio();
            showStudyToast(`Loaded "${ref}" (${verLabel} · ${verses.length}v) onto Observation canvas!`, 'ok');
        });

        setTimeout(() => txtInp.focus(), 35);
    }

    function bindStep1Events(ov, s) {
        const refInp = ov.querySelector('#lfObsPassageInput');
        const transSel = ov.querySelector('#lfObsTransSelect');
        const getPickedTrans = () => (transSel?.value && !transSel.value.startsWith('__')) ? transSel.value : null;

        ov.querySelector('#lfObsLoadPassageBtn')?.addEventListener('click', () => {
            loadPassageIntoActiveSession(refInp?.value || '', getPickedTrans());
        });
        refInp?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); loadPassageIntoActiveSession(refInp.value, getPickedTrans()); }
        });
        transSel?.addEventListener('change', () => {
            if (transSel.value === '__PASTE_OWN__') {
                openPastePassageModal(s);
                return;
            }
            if (transSel.value === '__CUSTOM_ACTIVE__') return;
            const curRef = (refInp?.value || s.passageRef || '').trim();
            if (curRef) loadPassageIntoActiveSession(curRef, transSel.value);
        });
        ov.querySelector('#lfObsPasteTextBtn')?.addEventListener('click', () => openPastePassageModal(s));
        ov.querySelector('#lfObsNewStudyThemeMode')?.addEventListener('change', (e) => {
            setNewStudyThemeMode(e.target.value);
            const msgMap = {
                keep: 'New studies will keep your ★ Permanent Themes.',
                restart: 'Each new study will restart with fresh starter themes.',
                blank: 'Each new study will start with a blank theme list.'
            };
            showStudyToast(msgMap[e.target.value] || 'Updated New Study theme setting.', 'info');
        });
        ov.querySelector('#lfObsAddThemeBtn')?.addEventListener('click', () => openCreateThemeSetModal(s));
        ov.querySelector('#lfObsResetThemesBtn')?.addEventListener('click', () => openResetThemesModal(s));

        // Check / uncheck Theme Sets to show or hide their named marks underneath
        ov.querySelectorAll('[data-toggle-theme-set]').forEach((chk) => {
            chk.addEventListener('change', () => {
                const setId = chk.dataset.toggleThemeSet;
                const ts = (s.themeSets || []).find((x) => x.id === setId);
                if (!ts) return;
                ts.checked = Boolean(chk.checked);
                if (ts.permanent) syncThemeSetToPermanentLibrary(ts);
                saveAllSessions();
                renderStudyStudio();
            });
        });

        // Toggle Permanent (★) vs This Study Only (☆) on any Theme Set
        ov.querySelectorAll('[data-perm-theme-set]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const setId = btn.dataset.permThemeSet;
                const ts = (s.themeSets || []).find((x) => x.id === setId);
                if (!ts) return;
                ts.permanent = !ts.permanent;
                syncThemeSetToPermanentLibrary(ts);
                saveAllSessions();
                renderStudyStudio();
                showStudyToast(ts.permanent ? `Saved "${ts.name}" ★ permanently for future studies.` : `"${ts.name}" is now for This Study Only.`, 'ok');
            });
        });

        // Erase ANY Theme Set (built-in or custom)
        ov.querySelectorAll('[data-del-theme-set]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const setId = btn.dataset.delThemeSet;
                const ts = (s.themeSets || []).find((x) => x.id === setId);
                if (!ts) return;
                const msg = ts.permanent
                    ? `Erase theme "${ts.name}"? (This also removes it from your ★ Permanent Library.)`
                    : `Erase theme "${ts.name}" from this study?`;
                if (!confirm(msg)) return;
                const removedIds = new Set((ts.items || []).map((it) => it.id));
                s.themeSets = (s.themeSets || []).filter((x) => x.id !== setId);
                if (ts.permanent) removeThemeSetFromPermanentLibrary(setId);
                if (removedIds.has(activeThemeId)) {
                    activeThemeId = '';
                    if (activeMarkStyle !== 'erase') activeMarkStyle = 'select';
                }
                syncFlatThemesMirror(s);
                saveAllSessions();
                renderStudyStudio();
                showStudyToast(`Erased theme "${ts.name}".`, 'info');
            });
        });

        // Add Named Mark under a Theme Set / Rename Theme Set
        ov.querySelectorAll('[data-add-mark-set]').forEach((btn) => {
            btn.addEventListener('click', () => openAddNamedMarkModal(s, btn.dataset.addMarkSet));
        });
        ov.querySelectorAll('[data-rename-theme-set]').forEach((btn) => {
            btn.addEventListener('click', () => openRenameThemeSetModal(s, btn.dataset.renameThemeSet));
        });

        // Click Named Mark chip (arm it, click active mark again to switch back to Select Mode, or click × to erase mark)
        ov.querySelectorAll('[data-obs-theme]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const del = e.target.closest('[data-del-mark]');
                if (del) {
                    e.stopPropagation();
                    const delId = del.dataset.delMark;
                    const setId = del.dataset.delMarkSet;
                    const ts = (s.themeSets || []).find((x) => x.id === setId);
                    if (ts) {
                        ts.items = (ts.items || []).filter((it) => it.id !== delId);
                        if (ts.permanent) syncThemeSetToPermanentLibrary(ts);
                    }
                    if (activeThemeId === delId) {
                        const rem = getCheckedThemeMarks(s);
                        activeThemeId = rem[0]?.id || '';
                        if (!activeThemeId && activeMarkStyle !== 'erase') activeMarkStyle = 'select';
                    }
                    syncFlatThemesMirror(s);
                    saveAllSessions();
                    renderStudyStudio();
                    return;
                }
                const tid = btn.dataset.obsTheme;
                const allMap = getAllThemeMarksMap(s);
                const mk = allMap.get(tid);
                if (!mk) return;
                // Clicking the already-active mark toggles back to Select Mode so you can read freely!
                if (activeThemeId === tid && activeMarkStyle !== 'select' && activeMarkStyle !== 'erase') {
                    activeMarkStyle = 'select';
                    renderStudyStudio();
                    return;
                }
                activeThemeId = tid;
                activeMarkStyle = mk.style || 'highlight';
                renderStudyStudio();
            });
        });

        ov.querySelectorAll('[data-obs-style]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const nextStyle = btn.dataset.obsStyle;
                activeMarkStyle = nextStyle;
                if (nextStyle !== 'select' && nextStyle !== 'erase') {
                    const allMap = getAllThemeMarksMap(s);
                    if (!activeThemeId || !allMap.has(activeThemeId)) {
                        const checked = getCheckedThemeMarks(s);
                        if (checked.length) {
                            activeThemeId = checked[0].id;
                        } else {
                            showStudyToast('Check a Theme and add/pick a Named Mark first.', 'warn');
                            activeMarkStyle = 'select';
                        }
                    }
                }
                renderStudyStudio();
            });
        });

        ov.querySelector('#lfObsUndoBtn')?.addEventListener('click', () => {
            if (!obsUndoStack.length) return;
            try { s.marks = JSON.parse(obsUndoStack.pop()); } catch (e) {}
            saveAllSessions();
            renderStudyStudio();
        });

        ov.querySelector('#lfObsClearMarksBtn')?.addEventListener('click', () => {
            if (!Object.keys(s.marks || {}).length) return;
            if (!confirm('Clear all markings on this passage?')) return;
            obsUndoStack.push(JSON.stringify(s.marks));
            s.marks = {};
            saveAllSessions();
            renderStudyStudio();
        });

        // Interactive Click & Drag Phrase Marking on #lfObsCanvas
        const canvas = ov.querySelector('#lfObsCanvas');
        if (canvas) {
            const highlightDragPreview = () => {
                const a = Math.min(obsDragStartIdx, obsDragCurIdx);
                const b = Math.max(obsDragStartIdx, obsDragCurIdx);
                canvas.querySelectorAll('.lf-obs-tok').forEach((el) => {
                    const idx = parseInt(el.dataset.tokIdx, 10);
                    el.classList.toggle('lf-obs-dragging', idx >= a && idx <= b);
                });
            };
            const finishDrag = () => {
                if (!isDraggingObs) return;
                isDraggingObs = false;
                const a = obsDragStartIdx, b = obsDragCurIdx;
                obsDragStartIdx = -1;
                obsDragCurIdx = -1;
                if (a >= 0 && b >= 0) applyMarkRange(s, a, b);
            };
            canvas.addEventListener('pointerdown', (e) => {
                if (activeMarkStyle === 'select') return;
                const tok = e.target.closest('.lf-obs-tok');
                if (!tok) return;
                e.preventDefault();
                isDraggingObs = true;
                obsDragStartIdx = parseInt(tok.dataset.tokIdx, 10);
                obsDragCurIdx = obsDragStartIdx;
                highlightDragPreview();
            });
            canvas.addEventListener('pointermove', (e) => {
                if (!isDraggingObs) return;
                const el = document.elementFromPoint(e.clientX, e.clientY);
                const tok = el && el.closest ? el.closest('.lf-obs-tok') : null;
                if (!tok) return;
                const idx = parseInt(tok.dataset.tokIdx, 10);
                if (!Number.isNaN(idx) && idx !== obsDragCurIdx) {
                    obsDragCurIdx = idx;
                    highlightDragPreview();
                }
            });
            if (window.__lfObsPointerUpHandler) {
                window.removeEventListener('pointerup', window.__lfObsPointerUpHandler);
            }
            window.__lfObsPointerUpHandler = finishDrag;
            window.addEventListener('pointerup', finishDrag);
            canvas.addEventListener('pointerup', finishDrag);
        }

        // Bind Observation Notes
        const bindArea = (id, key) => {
            const el = ov.querySelector('#' + id);
            if (!el) return;
            el.addEventListener('input', () => {
                s.obsNotes[key] = el.value;
                saveAllSessions();
                refreshFooterOnly();
            });
        };
        bindArea('lfObsWhoWhat', 'whoWhat');
        bindArea('lfObsPatterns', 'patterns');
        bindArea('lfObsQuestions', 'questions');
    }

    /* =========================================================================
       8. STEP 2: CONTEXT — CONCENTRIC CIRCLES OF CONTEXT
       ========================================================================= */
    function renderConcentricCirclesSvg(s, filledRings) {
        const activeId = s.context.activeRing || 'immediate';
        // Draw from outermost (Ring 5) to innermost (Ring 1) so inner rings sit on top!
        const ringsVisual = [
            { id: 'canonical',  r: 158, cy: 170, labelY: 32,  color: '#8b5cf6', label: '5. Canonical / Whole Bible' },
            { id: 'historical', r: 128, cy: 170, labelY: 62,  color: '#f59e0b', label: '4. Historical & Cultural' },
            { id: 'authorial',  r: 98,  cy: 170, labelY: 92,  color: '#6366f1', label: '3. Authorial Corpus' },
            { id: 'book',       r: 68,  cy: 170, labelY: 122, color: '#3b82f6', label: '2. Book & Genre' },
            { id: 'immediate',  r: 38,  cy: 170, labelY: 170, color: '#10b981', label: '1. Immediate' }
        ];

        const svgInner = ringsVisual.map((rv) => {
            const isAct = rv.id === activeId;
            const isDone = filledRings.includes(rv.id);
            const fillOp = isAct ? 0.34 : (isDone ? 0.22 : 0.10);
            const sw = isAct ? 3.2 : (isDone ? 2.2 : 1.4);
            return `
                <g data-ctx-ring="${rv.id}" style="cursor:pointer;">
                    <circle cx="170" cy="${rv.cy}" r="${rv.r}" fill="${hexToRgba(rv.color, fillOp)}" stroke="${rv.color}" stroke-width="${sw}"></circle>
                    <text x="170" y="${rv.labelY}" text-anchor="middle" dominant-baseline="middle" fill="currentColor" font-size="${rv.id === 'immediate' ? '10.5' : '11'}" font-weight="${isAct ? '800' : '700'}" style="pointer-events:none;">
                        ${isDone ? '✓ ' : ''}${rv.label}
                    </text>
                </g>
            `;
        }).join('');

        return `
            <svg viewBox="0 0 340 340" class="lf-ctx-ring-svg" style="width:100%;max-width:330px;height:auto;display:block;margin:0 auto;">
                ${svgInner}
            </svg>
        `;
    }

    function renderStep2ContextHtml(s, st2) {
        const activeId = s.context.activeRing || 'immediate';
        const activeMeta = CONTEXT_RINGS.find((r) => r.id === activeId) || CONTEXT_RINGS[0];
        const ringListHtml = CONTEXT_RINGS.map((r) => {
            const isAct = r.id === activeId;
            const isDone = st2.filledRings.includes(r.id);
            return `
                <button type="button" class="lf-ctx-ring-btn ${isAct ? 'active' : ''}" data-ctx-ring="${r.id}" style="--ring-col:${r.color};">
                    <span style="display:flex;align-items:center;gap:8px;">
                        <span style="width:22px;height:22px;border-radius:999px;background:${isDone ? '#10b981' : hexToRgba(r.color, 0.2)};color:${isDone ? '#fff' : r.color};display:inline-flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;">
                            ${isDone ? '<i class="fa-solid fa-check"></i>' : r.num}
                        </span>
                        <span>${r.short}${r.required ? ' <span style="font-size:10px;color:#10b981;">(Required)</span>' : ''}</span>
                    </span>
                    <span style="font-size:10.5px;opacity:0.7;">${isDone ? 'Saved' : 'Open'}</span>
                </button>
            `;
        }).join('');

        // Extra contextual helper panel per ring
        let ringHelperHtml = '';
        if (activeId === 'immediate') {
            const bef = s.context.surroundingBefore || [];
            const aft = s.context.surroundingAfter || [];
            ringHelperHtml = `
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:12px;">
                    <div style="padding:10px 12px;border-radius:12px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.28);">
                        <div class="lf-sm-label" style="color:#059669;">Preceding Verses (Before ${escapeHtml(s.passageRef)})</div>
                        <div style="font-family:Georgia,serif;font-size:13.5px;line-height:1.6;">
                            ${bef.length ? bef.map((v) => `<div><strong style="color:var(--lf-studio-vnum);font-family:Inter,sans-serif;font-size:11px;">v${v.verse}</strong> ${escapeHtml(v.text)}</div>`).join('') : '<em style="opacity:0.7;">Start of chapter — check the closing verses of the previous chapter!</em>'}
                        </div>
                    </div>
                    <div style="padding:10px 12px;border-radius:12px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.28);">
                        <div class="lf-sm-label" style="color:#059669;">Following Verses (After ${escapeHtml(s.passageRef)})</div>
                        <div style="font-family:Georgia,serif;font-size:13.5px;line-height:1.6;">
                            ${aft.length ? aft.map((v) => `<div><strong style="color:var(--lf-studio-vnum);font-family:Inter,sans-serif;font-size:11px;">v${v.verse}</strong> ${escapeHtml(v.text)}</div>`).join('') : '<em style="opacity:0.7;">End of chapter — check the opening verses of the next chapter!</em>'}
                        </div>
                    </div>
                </div>
            `;
        } else if (activeId === 'book') {
            const genres = Object.keys(GENRE_GUARDRAILS);
            const curGenre = s.context.genre || 'Epistle / Letter';
            const guard = GENRE_GUARDRAILS[curGenre] || GENRE_GUARDRAILS['Epistle / Letter'];
            ringHelperHtml = `
                <div style="margin-bottom:12px;">
                    <div class="lf-sm-label">Select Literary Genre</div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                        ${genres.map((g) => `<button type="button" class="lf-style-btn ${curGenre === g ? 'active' : ''}" data-ctx-genre="${escapeHtml(g)}">${escapeHtml(g)}</button>`).join('')}
                    </div>
                    <div style="padding:10px 12px;border-radius:12px;background:rgba(59,130,246,0.10);border:1px solid rgba(59,130,246,0.32);font-size:12px;line-height:1.5;">
                        <strong><i class="fa-solid fa-compass mr-1"></i>Hermeneutical Guardrail (${escapeHtml(curGenre)}):</strong> ${escapeHtml(guard.tip)}
                    </div>
                </div>
            `;
        }

        return `
            <div class="lf-sm-grid-2" style="grid-template-columns:minmax(310px, 0.9fr) minmax(0, 1.45fr);">
                <!-- LEFT: Concentric Circles SVG + Ring Picker -->
                <div class="lf-sm-card" style="display:flex;flex-direction:column;gap:10px;">
                    <div style="text-align:center;">
                        <div style="font-weight:800;font-size:14px;">Concentric Circles of Context</div>
                        <div style="font-size:11.5px;color:var(--lf-studio-muted,#64748b);">Context is always king — click any ring to study outward from the passage</div>
                    </div>
                    ${renderConcentricCirclesSvg(s, st2.filledRings)}
                    <div style="display:flex;flex-direction:column;gap:6px;">${ringListHtml}</div>
                </div>

                <!-- RIGHT: Active Context Ring Workbench -->
                <div class="lf-sm-card" style="display:flex;flex-direction:column;gap:12px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid var(--lf-studio-border);">
                        <div>
                            <div style="font-size:15px;font-weight:800;color:${activeMeta.color};">${activeMeta.title}</div>
                            <div style="font-size:12px;color:var(--lf-studio-muted,#64748b);margin-top:2px;">${activeMeta.subtitle}</div>
                        </div>
                        <span style="font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;background:${hexToRgba(activeMeta.color, 0.16)};color:${activeMeta.color};">Ring ${activeMeta.num} of 5</span>
                    </div>

                    ${ringHelperHtml}

                    <div>
                        <label class="lf-sm-label" for="lfCtxRingTextarea">Your Contextual Findings for ${escapeHtml(s.passageRef)}</label>
                        <textarea id="lfCtxRingTextarea" class="lf-sm-textarea" style="min-height:175px;font-size:13.5px;" placeholder="${escapeHtml(activeMeta.placeholder)}">${escapeHtml(s.context.rings[activeId] || '')}</textarea>
                    </div>

                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:6px;border-top:1px dashed var(--lf-studio-border);">
                        <span style="font-size:11.5px;color:var(--lf-studio-muted,#64748b);">
                            Need quick background tools? Peek at LexFlow's Atlas or Lexicons anytime without losing your progress.
                        </span>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button type="button" id="lfCtxNextRingBtn" class="lf-sm-btn primary">
                                <span>Next Context Ring →</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function bindStep2Events(ov, s) {
        ov.querySelectorAll('[data-ctx-ring]').forEach((el) => {
            el.addEventListener('click', () => {
                s.context.activeRing = el.dataset.ctxRing;
                saveAllSessions();
                renderStudyStudio();
            });
        });
        ov.querySelectorAll('[data-ctx-genre]').forEach((btn) => {
            btn.addEventListener('click', () => {
                s.context.genre = btn.dataset.ctxGenre;
                saveAllSessions();
                renderStudyStudio();
            });
        });
        const ta = ov.querySelector('#lfCtxRingTextarea');
        if (ta) {
            ta.addEventListener('input', () => {
                s.context.rings[s.context.activeRing || 'immediate'] = ta.value;
                saveAllSessions();
                refreshFooterOnly();
            });
        }
        ov.querySelector('#lfCtxNextRingBtn')?.addEventListener('click', () => {
            const idx = CONTEXT_RINGS.findIndex((r) => r.id === (s.context.activeRing || 'immediate'));
            const next = CONTEXT_RINGS[(idx + 1) % CONTEXT_RINGS.length];
            s.context.activeRing = next.id;
            saveAllSessions();
            renderStudyStudio();
        });
    }

    /* =========================================================================
       9. STEP 3: INTERPRETATION — REED-KELLOGG PHRASE DIAGRAMMER + SYNTHESIS
       ========================================================================= */
    function computeDefaultPhraseGroups(s, granularity = 'phrases') {
        const groups = [];
        (s.verses || []).forEach((v) => {
            const raw = String(v.text || '').trim();
            if (!raw) return;
            let segs = [];
            if (granularity === 'words') {
                segs = raw.split(/\s+/).filter(Boolean);
            } else {
                segs = raw
                    .replace(/([,;:.!?—–])\s+/g, '$1|')
                    .replace(/\s+(and|but|for|whom|through whom|through|from|with|upon|into|unto|among|before|over|under|beyond|without|by|in|to|of|at|on|after|having|as|than)\s+/gi, '|$1 ')
                    .split('|')
                    .map((x) => x.trim())
                    .filter(Boolean);
            }
            if (segs.length) {
                groups.push({ verse: v.verse, chips: segs });
            }
        });
        return groups;
    }

    function splitPassageByVerseChips(s, granularity = 'phrases') {
        if (granularity === 'words') {
            return computeDefaultPhraseGroups(s, 'words');
        }
        if (!Array.isArray(s.diagram.customChips) || !s.diagram.customChips.length) {
            s.diagram.customChips = computeDefaultPhraseGroups(s, 'phrases');
        }
        return s.diagram.customChips;
    }

    function splitPhraseChipAtWord(s, verseNum, chipIdx, splitAfterWordIdx) {
        const groups = splitPassageByVerseChips(s, 'phrases');
        const grp = groups.find((g) => Number(g.verse) === Number(verseNum));
        if (!grp || !Array.isArray(grp.chips) || !grp.chips[chipIdx]) return false;
        const words = String(grp.chips[chipIdx]).trim().split(/\s+/).filter(Boolean);
        if (words.length < 2) return false;
        const cut = Math.max(0, Math.min(words.length - 2, splitAfterWordIdx));
        const left = words.slice(0, cut + 1).join(' ');
        const right = words.slice(cut + 1).join(' ');
        if (!left || !right) return false;
        grp.chips.splice(chipIdx, 1, left, right);
        saveAllDiagrams();
        refreshPassageChipsInPlace(s);
        return true;
    }

    function mergeAdjacentPhraseChips(s, verseNum, leftChipIdx) {
        const groups = splitPassageByVerseChips(s, 'phrases');
        const grp = groups.find((g) => Number(g.verse) === Number(verseNum));
        if (!grp || !Array.isArray(grp.chips) || leftChipIdx < 0 || leftChipIdx + 1 >= grp.chips.length) return false;
        const combined = `${grp.chips[leftChipIdx]} ${grp.chips[leftChipIdx + 1]}`.replace(/\s+/g, ' ').trim();
        grp.chips.splice(leftChipIdx, 2, combined);
        saveAllDiagrams();
        refreshPassageChipsInPlace(s);
        return true;
    }

    function resetPassagePhraseChips(s) {
        s.diagram.customChips = computeDefaultPhraseGroups(s, 'phrases');
        saveAllDiagrams();
        refreshPassageChipsInPlace(s);
        showStudyToast('Reset phrase chips to default breaks.', 'info');
    }

    function clearSelectedMultiWords() {
        diagSelectedWordKeys.clear();
        diagLastWordAnchor = null;
    }

    function getSelectedMultiWordInfo(s) {
        if (diagChipGranularity !== 'words' || !diagSelectedWordKeys.size) {
            return { count: 0, words: [], phrase: '' };
        }
        const groups = splitPassageByVerseChips(s, 'words');
        const words = [];
        groups.forEach((g) => {
            (g.chips || []).forEach((w, ci) => {
                if (diagSelectedWordKeys.has(`${g.verse}:${ci}`)) {
                    words.push(String(w || '').trim());
                }
            });
        });
        const cleanWords = words.filter(Boolean);
        return {
            count: cleanWords.length,
            words: cleanWords,
            phrase: cleanWords.join(' ')
        };
    }

    function renderChipModeControlsHtml() {
        if (diagChipGranularity === 'words') {
            return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
                    <button type="button" id="lfDiagMultiWordsBtn" class="lf-style-btn ${diagWordMultiMode ? 'active' : ''}" style="padding:3px 8px;font-size:10.5px;" title="Toggle Multi-Select Mode to tap multiple single words at once (also works anytime with Shift+Click or Cmd/Ctrl+Click)">
                        <i class="fa-solid fa-check-double text-[9px]"></i><span>Multi-Select${diagWordMultiMode ? ': ON' : ''}</span>
                    </button>
                    <button type="button" id="lfDiagClearWordSelBtn" class="lf-style-btn" style="padding:3px 7px;font-size:10.5px;" ${diagSelectedWordKeys.size ? '' : 'disabled'} title="Clear selected words (Esc)">
                        <i class="fa-solid fa-xmark text-[9px]"></i><span>Clear</span>
                    </button>
                </div>
                <div style="font-size:10.5px;color:var(--lf-studio-muted);line-height:1.35;">
                    Use <strong>Multi-Select</strong>, <strong>Shift+Click</strong> a range, or <strong>⌘/Ctrl+Click</strong> to pick multiple words at once. Drag onto any line to <strong>append</strong>.
                </div>
            `;
        }
        return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
                <button type="button" id="lfDiagSplitChipsBtn" class="lf-style-btn ${diagChipSplitMode ? 'active' : ''}" style="padding:3px 8px;font-size:10.5px;" title="Toggle Split/Merge Mode (or hold Cmd on Mac / Ctrl on PC)">
                    <i class="fa-solid fa-scissors text-[9px]"></i><span>Split / Merge</span>
                </button>
                <button type="button" id="lfDiagResetChipsBtn" class="lf-style-btn" style="padding:3px 7px;font-size:10.5px;" title="Restore default phrase chip breaks">
                    <i class="fa-solid fa-rotate-left text-[9px]"></i><span>Reset</span>
                </button>
            </div>
            <div style="font-size:10.5px;color:var(--lf-studio-muted);line-height:1.35;">
                Hold <strong>⌘ Cmd</strong> (Mac) / <strong>Ctrl</strong> (PC) &amp; click between words to split a chip, or drag onto any line to <strong>append</strong>.
            </div>
        `;
    }

    function renderMultiWordTrayHtml(s) {
        const info = getSelectedMultiWordInfo(s);
        if (!info.count) return '';
        const hasSelShape = Boolean(
            selectedDiagramNodeIds.size === 1 &&
            selectedDiagramNodeId &&
            (s.diagram.nodes || []).some((x) => x.id === selectedDiagramNodeId && !x.locked)
        );
        return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:10.5px;font-weight:800;color:var(--lf-studio-accent);">${info.count} word${info.count === 1 ? '' : 's'} selected</span>
                <button type="button" id="lfDiagMultiTrayClear" class="lf-style-btn" style="padding:1px 6px;font-size:10px;" title="Clear word selection (Esc)">Clear</button>
            </div>
            <div id="lfDiagMultiPreviewDrag" class="lf-diag-multi-preview" draggable="true" title="Drag onto any existing line to append, or onto empty canvas to create a new shape">
                <i class="fa-solid fa-grip-vertical text-[10px]" style="color:var(--lf-studio-accent);flex-shrink:0;"></i>
                <span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(info.phrase)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
                <button type="button" id="lfDiagMultiAddLineBtn" class="lf-sm-btn primary" style="height:25px;padding:0 8px;font-size:10.5px;flex:1;" title="${hasSelShape ? 'Append selected words onto the selected line on canvas' : 'Place selected words on a new line'}">
                    <i class="fa-solid fa-plus text-[9px]"></i><span>${hasSelShape ? 'Add to Line' : 'Place'}</span>
                </button>
                <button type="button" id="lfDiagMultiNewShelfBtn" class="lf-sm-btn" style="height:25px;padding:0 7px;font-size:10.5px;" title="Create a new L-Shelf with all selected words">L-Shelf</button>
                <button type="button" id="lfDiagMultiNewBaseBtn" class="lf-sm-btn" style="height:25px;padding:0 7px;font-size:10.5px;" title="Create a new Baseline with all selected words">Baseline</button>
            </div>
        `;
    }

    function syncPassageSplitModeVisual() {
        const list = document.getElementById('lfDiagPassageList');
        const active = (diagChipGranularity === 'phrases') && (diagChipModHeld || diagChipSplitMode);
        if (list) list.classList.toggle('split-mode', active);
        const btn = document.getElementById('lfDiagSplitChipsBtn');
        if (btn) btn.classList.toggle('active', diagChipSplitMode);
        const mBtn = document.getElementById('lfDiagMultiWordsBtn');
        if (mBtn) {
            mBtn.classList.toggle('active', diagWordMultiMode);
            mBtn.innerHTML = `<i class="fa-solid fa-check-double text-[9px]"></i><span>Multi-Select${diagWordMultiMode ? ': ON' : ''}</span>`;
        }
        const cBtn = document.getElementById('lfDiagClearWordSelBtn');
        if (cBtn) cBtn.disabled = diagSelectedWordKeys.size === 0;
    }

    function normalizeDiagramNode(n) {
        if (!n) return n;
        // Seamlessly upgrade legacy fork2 / fork3 nodes into dynamic N-branch compound nodes
        if (n.type === 'fork2') {
            n.type = 'compound';
            n.compoundStyle = n.compoundStyle || 'open';
            if (!Array.isArray(n.branches)) {
                n.branches = [n.text || '', n.text2 || ''];
            }
        } else if (n.type === 'fork3') {
            n.type = 'compound';
            n.compoundStyle = n.compoundStyle || 'open';
            if (!Array.isArray(n.branches)) {
                n.branches = [n.text || '', n.text2 || '', n.text3 || ''];
            }
        }
        if (n.type === 'compound') {
            if (!Array.isArray(n.branches) || n.branches.length < 2) {
                n.branches = [n.text || '', ''];
            }
            if (!n.compoundStyle) n.compoundStyle = 'open'; // 'open' | 'closed' | 'stack'
            n.flipped = Boolean(n.flipped);
            if (!['both', 'right', 'left', 'none'].includes(n.stemMode)) {
                n.stemMode = 'both';
            }
        }
        if (n.type === 'note') {
            if (n.wrapStyle !== 'brackets' && n.wrapStyle !== 'parens' && n.wrapStyle !== 'none') {
                n.wrapStyle = 'none';
            }
            if (!n.color || n.color === '#f59e0b') n.color = 'auto';
        }
        return n;
    }

    const DIAG_NOTE_WRAP_KEY = 'lexflow_diag_note_wrap_v1';
    function getPreferredDiagramNoteWrap() {
        try {
            const v = localStorage.getItem(DIAG_NOTE_WRAP_KEY);
            if (v === 'brackets' || v === 'parens' || v === 'none') return v;
        } catch (e) {}
        return 'brackets';
    }
    function setPreferredDiagramNoteWrap(style) {
        if (style !== 'brackets' && style !== 'parens' && style !== 'none') return;
        try { localStorage.setItem(DIAG_NOTE_WRAP_KEY, style); } catch (e) {}
    }
    function formatDiagramNoteDisplayText(rawText, wrapStyle) {
        const t = String(rawText || '').trim();
        if (!t) return '';
        if (wrapStyle === 'brackets') {
            return (t.startsWith('[') && t.endsWith(']')) ? t : `[${t}]`;
        }
        if (wrapStyle === 'parens') {
            return (t.startsWith('(') && t.endsWith(')')) ? t : `(${t})`;
        }
        return t;
    }

    function collectUsedDiagramTexts(s) {
        const exact = new Set();
        const words = new Set();
        (s.diagram.nodes || []).forEach((raw) => {
            const n = normalizeDiagramNode(raw);
            const add = (val) => {
                const c = String(val || '').trim().toLowerCase();
                if (!c) return;
                exact.add(c);
                c.split(/\s+/).filter(Boolean).forEach((w) => words.add(w));
            };
            add(n.text);
            add(n.label);
            if (Array.isArray(n.branches)) n.branches.forEach(add);
        });
        return { exact, words };
    }

    const CONJUNCTION_CHIP_WORDS = new Set([
        'and', 'but', 'or', 'nor', 'yet', 'for', 'so', 'both', 'neither', 'either',
        'as', 'than', 'and also', 'but also', 'not only', 'or else', 'as well as'
    ]);

    function isConjunctionChipText(txt) {
        const clean = String(txt || '').trim().toLowerCase().replace(/^[,;:.!?—–]+|[,;:.!?—–]+$/g, '').trim();
        return CONJUNCTION_CHIP_WORDS.has(clean);
    }

    function pushDiagUndo(s) {
        diagUndoStack.push(JSON.stringify(s.diagram.nodes || []));
        if (diagUndoStack.length > 40) diagUndoStack.shift();
    }

    // BLANK shapes by default — NEVER auto-fill with hardcoded passage words!
    function makeDefaultDiagramNode(type, customText = '', baseX = 112, baseY = 96, isLight = false) {
        const id = 'dn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        const col = isLight ? '#334155' : '#cbd5e1';
        const defs = {
            baseline:       { type: 'baseline', x: baseX, y: baseY, w: 192, h: 0,   text: customText || '', label: '', color: col, dashed: false, fontSize: 17 },
            subshelf:       { type: 'subshelf', x: baseX, y: baseY, w: 176, h: 48,  text: customText || '', label: '', color: col, dashed: false, fontSize: 16 },
            compound_open:  { type: 'compound', compoundStyle: 'open',   x: baseX, y: baseY, w: 224, h: 96,  branches: [customText || '', ''], label: '', color: col, dashed: false, fontSize: 16 },
            compound_closed:{ type: 'compound', compoundStyle: 'closed', x: baseX, y: baseY, w: 272, h: 96,  branches: [customText || '', ''], label: '', color: col, dashed: false, fontSize: 16 },
            compound_stack: { type: 'compound', compoundStyle: 'stack',  x: baseX, y: baseY, w: 224, h: 112, branches: [customText || '', ''], label: '', color: col, dashed: true,  fontSize: 16 },
            vdrop:          { type: 'vdrop',    x: baseX, y: baseY, w: 0,   h: 128, text: '', label: customText || '', color: col, dashed: true,  fontSize: 14 },
            hdash:          { type: 'hdash',    x: baseX, y: baseY, w: 112, h: 0,   text: '', label: customText || '', color: col, dashed: true,  fontSize: 14 },
            diag:           { type: 'diag',     x: baseX, y: baseY, w: 112, h: 96,  text: '', label: customText || '', color: col, dashed: true,  fontSize: 14 },
            lreturn:        { type: 'lreturn',  x: baseX, y: baseY, w: 240, h: 80,  text: '', label: '',               color: col, dashed: true,  fontSize: 14 },
            oval:           { type: 'oval',     x: baseX, y: baseY, w: 240, h: 36,  text: customText || '', label: '', color: '#facc15', dashed: false, fontSize: 16 },
            note:           { type: 'note',     x: baseX, y: baseY, w: 144, h: 28,  text: customText || '', label: '', color: 'auto', wrapStyle: getPreferredDiagramNoteWrap(), dashed: false, fontSize: 15 }
        };
        return Object.assign({ id }, defs[type] || defs.baseline);
    }

    function loadHebrewsDemoDiagram(s) {
        pushDiagUndo(s);
        s.diagram.canvasTheme = 'dark';
        const c = '#a8a29e';
        s.diagram.nodes = [
            { id: 'h1',  type: 'baseline', x: 64,  y: 56,  w: 176, h: 0,   text: 'God spoke',                     label: '', color: c, dashed: false, fontSize: 17 },
            { id: 'h2',  type: 'vdrop',    x: 64,  y: 56,  w: 0,   h: 224, text: '',                              label: 'but', color: c, dashed: true, fontSize: 14 },
            { id: 'h3',  type: 'subshelf', x: 208, y: 56,  w: 112, h: 48,  text: 'Long ago',                      label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h4',  type: 'compound', compoundStyle: 'open', x: 208, y: 104, w: 224, h: 84, branches: ['at many times', 'in many ways'], label: 'and', color: c, dashed: false, fontSize: 16 },
            { id: 'h5',  type: 'subshelf', x: 208, y: 156, w: 128, h: 44,  text: 'to our fathers',                label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h6',  type: 'subshelf', x: 208, y: 200, w: 144, h: 44,  text: 'by the prophets',               label: '', color: c, dashed: false, fontSize: 16 },

            { id: 'h7',  type: 'baseline', x: 64,  y: 280, w: 160, h: 0,   text: 'he has spoken',                 label: '', color: c, dashed: false, fontSize: 17 },
            { id: 'h8',  type: 'subshelf', x: 160, y: 280, w: 150, h: 44,  text: 'in these last days',            label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h9',  type: 'subshelf', x: 160, y: 324, w: 100, h: 38,  text: 'to us',                         label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h10', type: 'subshelf', x: 160, y: 362, w: 112, h: 42,  text: 'by his Son',                    label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h11', type: 'hdash',    x: 272, y: 404, w: 72,  h: 0,   text: '',                              label: '', color: c, dashed: true, fontSize: 14 },
            { id: 'h12', type: 'baseline', x: 344, y: 404, w: 224, h: 0,   text: 'whom he appointed the heir',    label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h13', type: 'subshelf', x: 528, y: 404, w: 112, h: 44,  text: 'of all things',                 label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h14', type: 'lreturn',  x: 248, y: 404, w: 264, h: 112, text: '',                              label: '', color: c, dashed: true, fontSize: 14 },
            { id: 'h15', type: 'baseline', x: 328, y: 468, w: 184, h: 0,   text: 'he created the world',          label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h16', type: 'subshelf', x: 400, y: 468, w: 176, h: 40,  text: 'through whom also',             label: '', color: c, dashed: false, fontSize: 16 },

            { id: 'h17', type: 'compound', compoundStyle: 'open', x: 64, y: 590, w: 300, h: 168, branches: ['He is the radiance', 'the exact imprint', 'he upholds the universe'], label: 'and  and', color: c, dashed: false, fontSize: 16 },
            { id: 'h18', type: 'subshelf', x: 268, y: 590, w: 120, h: 48,  text: 'of the glory',                  label: '', color: c, dashed: false, fontSize: 15 },
            { id: 'h19', type: 'subshelf', x: 356, y: 638, w: 80,  h: 44,  text: 'of God',                        label: '', color: c, dashed: false, fontSize: 15 },
            { id: 'h20', type: 'subshelf', x: 284, y: 674, w: 124, h: 44,  text: 'of his nature',                 label: '', color: c, dashed: false, fontSize: 15 },
            { id: 'h21', type: 'subshelf', x: 244, y: 758, w: 128, h: 44,  text: 'by the word',                   label: '', color: c, dashed: false, fontSize: 15 },
            { id: 'h22', type: 'subshelf', x: 336, y: 802, w: 128, h: 44,  text: 'of his power',                  label: '', color: c, dashed: false, fontSize: 15 },

            { id: 'h23', type: 'baseline', x: 144, y: 924, w: 160, h: 0,   text: 'he sat down',                   label: '', color: c, dashed: false, fontSize: 17 },
            { id: 'h24', type: 'subshelf', x: 240, y: 924, w: 224, h: 48,  text: 'After making purification',     label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h25', type: 'subshelf', x: 352, y: 972, w: 96,  h: 44,  text: 'for sins',                      label: '', color: c, dashed: false, fontSize: 15 },
            { id: 'h26', type: 'subshelf', x: 240, y: 972, w: 160, h: 72,  text: 'at the right hand',             label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h27', type: 'subshelf', x: 320, y: 1044, w: 144, h: 48, text: 'of the Majesty',                label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h28', type: 'subshelf', x: 416, y: 1092, w: 96,  h: 44, text: 'on high',                       label: '', color: c, dashed: false, fontSize: 15 },
            { id: 'h29', type: 'subshelf', x: 240, y: 1044, w: 296, h: 152, text: 'having become as much superior', label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h30', type: 'subshelf', x: 352, y: 1196, w: 112, h: 44, text: 'to angels',                     label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h31', type: 'diag',     x: 448, y: 1200, w: 112, h: 100, text: '',                             label: 'as', color: c, dashed: true, fontSize: 14 },
            { id: 'h32', type: 'baseline', x: 560, y: 1300, w: 248, h: 0,  text: 'the name is more excellent',    label: '', color: c, dashed: false, fontSize: 16 },
            { id: 'h33', type: 'oval',     x: 548, y: 1272, w: 268, h: 36, text: '',                              label: '', color: '#facc15', dashed: false, fontSize: 16 },
            { id: 'h34', type: 'subshelf', x: 736, y: 1300, w: 116, h: 48, text: 'than theirs',                   label: '', color: c, dashed: false, fontSize: 15 },
            { id: 'h35', type: 'vdrop',    x: 608, y: 1300, w: 0,   h: 92, text: '',                              label: '', color: c, dashed: true, fontSize: 14 },
            { id: 'h36', type: 'baseline', x: 552, y: 1392, w: 256, h: 0,  text: '(which)   he has inherited',    label: '', color: c, dashed: false, fontSize: 16 }
        ];
        clearDiagramSelection();
        diagInlineEditState = null;
        saveAllDiagrams();
        renderDiagramStudio();
        showStudyToast('Loaded Hebrews 1:1–4 Reed-Kellogg phrase diagram template!', 'ok');
    }

    function getCompoundGeometry(n) {
        const branches = Array.isArray(n.branches) && n.branches.length >= 2 ? n.branches : ['', ''];
        const count = branches.length;
        const style = n.compoundStyle || 'open';
        const flipped = Boolean(n.flipped);
        const stemMode = ['both', 'right', 'left', 'none'].includes(n.stemMode) ? n.stemMode : 'both';
        const showLeftStem = stemMode === 'both' || stemMode === 'left';
        const showRightStem = stemMode === 'both' || stemMode === 'right';
        const totalH = Math.max((count - 1) * 44, n.h || (count - 1) * 56);
        const midY = n.y + totalH / 2;
        const ys = branches.map((_, i) => (count === 1 ? n.y : n.y + (totalH * i) / (count - 1)));
        const barT = 0.78;
        const barY1 = midY - (midY - ys[0]) * barT;
        const barY2 = midY + (ys[count - 1] - midY) * barT;

        if (style === 'stack') {
            const totalW = 28 + Math.max(120, (n.w || 220) - 28);
            const leftX = n.x;
            const rightX = n.x + totalW;
            if (flipped) {
                const shelfStartX = leftX;
                const shelfEndX = rightX - 28;
                return {
                    branches, count, style, flipped, totalH, midY, ys,
                    leftX, rightX, stemX: leftX, apexX: rightX, splitX: shelfEndX,
                    shelfStartX, shelfEndX, rejoinX: rightX, endX: rightX,
                    barX: rightX, barY1: ys[0], barY2: ys[count - 1],
                    labelBoxX: rightX - 26, labelBoxW: 36
                };
            }
            const shelfStartX = leftX + 28;
            return {
                branches, count, style, flipped, totalH, midY, ys,
                leftX, rightX, stemX: leftX, apexX: leftX, splitX: shelfStartX,
                shelfStartX, shelfEndX: rightX, rejoinX: rightX, endX: rightX,
                barX: leftX, barY1: ys[0], barY2: ys[count - 1],
                labelBoxX: leftX - 10, labelBoxW: 36
            };
        }
        if (style === 'closed') {
            const leftX = n.x;
            const apexX = leftX + 36;
            const splitX = apexX + 42;
            const shelfW = Math.max(110, (n.w || 272) - 156);
            const shelfEndX = splitX + shelfW;
            const rejoinX = shelfEndX + 42;
            const rightX = rejoinX + 36;
            const barX = flipped
                ? (rejoinX - (rejoinX - shelfEndX) * barT)
                : (apexX + (splitX - apexX) * barT);
            const labelBoxX = flipped ? (shelfEndX + 1) : (apexX - 2);
            const labelBoxW = Math.max(36, (flipped ? (rejoinX - shelfEndX) : (splitX - apexX)) + 1);
            return {
                branches, count, style, flipped, stemMode, showLeftStem, showRightStem, totalH, midY, ys,
                leftX, rightX, stemX: leftX, apexX, splitX,
                visLeftX: showLeftStem ? leftX : apexX,
                visRightX: showRightStem ? rightX : rejoinX,
                shelfStartX: splitX, shelfEndX, rejoinX, endX: rightX,
                barX, barY1, barY2, labelBoxX, labelBoxW
            };
        }
        // Default: 'open' compound fork (normal: opens right; flipped: shelves on left, fork/stem on right)
        const totalW = 84 + Math.max(110, (n.w || 224) - 84);
        const leftX = n.x;
        const rightX = n.x + totalW;
        if (flipped) {
            const shelfStartX = leftX;
            const shelfEndX = rightX - 84;
            const apexX = rightX - 32;
            const barX = apexX - (apexX - shelfEndX) * barT;
            const showOpenStem = stemMode !== 'none';
            return {
                branches, count, style, flipped, stemMode, showLeftStem: false, showRightStem: showOpenStem, totalH, midY, ys,
                leftX, rightX, stemX: leftX, apexX, splitX: shelfEndX,
                visLeftX: leftX,
                visRightX: showOpenStem ? rightX : apexX,
                shelfStartX, shelfEndX, rejoinX: apexX, endX: rightX,
                barX, barY1, barY2,
                labelBoxX: shelfEndX + 1,
                labelBoxW: Math.max(36, (apexX - shelfEndX) + 1)
            };
        }
        const apexX = leftX + 32;
        const splitX = apexX + 52;
        const barX = apexX + (splitX - apexX) * barT;
        const showOpenStem = stemMode !== 'none';
        return {
            branches, count, style, flipped, stemMode, showLeftStem: showOpenStem, showRightStem: false, totalH, midY, ys,
            leftX, rightX, stemX: leftX, apexX, splitX,
            visLeftX: showOpenStem ? leftX : apexX,
            visRightX: rightX,
            shelfStartX: splitX, shelfEndX: rightX, rejoinX: rightX, endX: rightX,
            barX, barY1, barY2,
            labelBoxX: apexX - 2,
            labelBoxW: Math.max(36, (splitX - apexX) + 1)
        };
    }

    function getInlineEditAnchor(n, slot) {
        normalizeDiagramNode(n);
        const fs = n.fontSize || 16;
        if (n.type === 'baseline') {
            return { x: n.x + 4, y: n.y - fs - 14, w: Math.max(160, n.w), value: n.text || '', placeholder: 'Type clause or phrase...' };
        }
        if (n.type === 'subshelf') {
            return { x: n.x + 6, y: n.y + n.h - fs - 14, w: Math.max(160, n.w), value: n.text || '', placeholder: 'Type modifier or phrase...' };
        }
        if (n.type === 'compound') {
            const gm = getCompoundGeometry(n);
            if (slot === 'label') {
                return { x: Math.max(8, gm.barX - 55), y: gm.midY - 15, w: 110, value: n.label || '', placeholder: 'and / but / or' };
            }
            const bIdx = Math.max(0, Math.min(gm.count - 1, parseInt(String(slot || 'b0').replace('b', ''), 10) || 0));
            return {
                x: gm.shelfStartX + 4,
                y: gm.ys[bIdx] - fs - 14,
                w: Math.max(160, gm.shelfEndX - gm.shelfStartX),
                value: gm.branches[bIdx] || '',
                placeholder: `Branch ${bIdx + 1} text...`
            };
        }
        if (n.type === 'vdrop') {
            return { x: n.x + 8, y: n.y + n.h / 2 - 15, w: 115, value: n.label || '', placeholder: 'but / for / and' };
        }
        if (n.type === 'hdash') {
            return { x: n.x + Math.max(0, n.w / 2 - 55), y: n.y - 32, w: 115, value: n.label || '', placeholder: 'connector label...' };
        }
        if (n.type === 'diag') {
            return { x: n.x + n.w / 2 - 48, y: n.y + n.h / 2 - 22, w: 110, value: n.label || '', placeholder: 'as / than / that' };
        }
        if (n.type === 'oval') {
            return { x: n.x + 10, y: n.y + 3, w: Math.max(150, n.w - 20), value: n.text || '', placeholder: 'Optional highlight text...' };
        }
        if (n.type === 'note') {
            return { x: n.x, y: n.y - fs - 8, w: Math.max(160, n.w), value: n.text || '', placeholder: 'Type label / note...' };
        }
        return null;
    }

    function getDiagramNodeBounds(rawNode) {
        const n = normalizeDiagramNode(rawNode);
        const fs = n.fontSize || 16;
        if (n.type === 'baseline') {
            return { x1: n.x, y1: n.y - fs - 10, x2: n.x + Math.max(60, n.w || 160), y2: n.y + 8 };
        }
        if (n.type === 'subshelf') {
            return { x1: n.x, y1: n.y, x2: n.x + Math.max(60, n.w || 160), y2: n.y + Math.max(24, n.h || 48) + 8 };
        }
        if (n.type === 'compound') {
            const gm = getCompoundGeometry(n);
            const bx1 = gm.visLeftX != null ? gm.visLeftX : gm.stemX;
            const bx2 = gm.visRightX != null ? gm.visRightX : gm.endX;
            return { x1: bx1, y1: n.y - fs - 10, x2: bx2, y2: n.y + gm.totalH + 10 };
        }
        if (n.type === 'vdrop') {
            return { x1: n.x - 14, y1: n.y, x2: n.x + 22, y2: n.y + Math.max(28, n.h || 120) };
        }
        if (n.type === 'hdash') {
            return { x1: n.x, y1: n.y - 16, x2: n.x + Math.max(36, n.w || 110), y2: n.y + 12 };
        }
        if (n.type === 'diag') {
            const x2 = n.x + (n.w || 0), y2 = n.y + (n.h || 0);
            return { x1: Math.min(n.x, x2) - 6, y1: Math.min(n.y, y2) - 6, x2: Math.max(n.x, x2) + 6, y2: Math.max(n.y, y2) + 6 };
        }
        if (n.type === 'lreturn') {
            return { x1: n.x, y1: n.y, x2: n.x + Math.max(40, n.w || 200), y2: n.y + Math.max(28, n.h || 80) + 6 };
        }
        if (n.type === 'oval') {
            return { x1: n.x, y1: n.y, x2: n.x + Math.max(40, n.w || 200), y2: n.y + Math.max(24, n.h || 36) };
        }
        if (n.type === 'note') {
            const dispTxt = formatDiagramNoteDisplayText(n.text, n.wrapStyle);
            const noteW = Math.max(96, n.w || 140, dispTxt.length * 9 + 18);
            return { x1: n.x - 4, y1: n.y - fs - 4, x2: n.x + noteW, y2: n.y + 8 };
        }
        return { x1: n.x || 0, y1: n.y || 0, x2: (n.x || 0) + 120, y2: (n.y || 0) + 40 };
    }

    function getSelectedDiagramNodes(s) {
        const nodes = s.diagram.nodes || [];
        const validIds = new Set(nodes.map((x) => x.id));
        Array.from(selectedDiagramNodeIds).forEach((id) => {
            if (!validIds.has(id)) selectedDiagramNodeIds.delete(id);
        });
        if (selectedDiagramNodeId && !validIds.has(selectedDiagramNodeId)) {
            selectedDiagramNodeId = null;
        }
        if (!selectedDiagramNodeId && selectedDiagramNodeIds.size > 0) {
            selectedDiagramNodeId = Array.from(selectedDiagramNodeIds)[0];
        } else if (selectedDiagramNodeId && !selectedDiagramNodeIds.has(selectedDiagramNodeId)) {
            selectedDiagramNodeIds.add(selectedDiagramNodeId);
        }
        return nodes.filter((x) => selectedDiagramNodeIds.has(x.id)).map(normalizeDiagramNode);
    }

    function getNodeGroupMemberIds(s, node) {
        if (!node) return [];
        if (!node.groupId) return [node.id];
        return (s.diagram.nodes || []).filter((x) => x.groupId === node.groupId).map((x) => x.id);
    }

    function groupSelectedDiagramNodes(s) {
        const sel = getSelectedDiagramNodes(s);
        if (sel.length < 2) {
            showStudyToast('Draw a box around 2 or more shapes (or Shift+Click) to group them.', 'warn');
            return;
        }
        pushDiagUndo(s);
        const gid = 'grp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
        sel.forEach((n) => { n.groupId = gid; });
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
        showStudyToast(`Grouped ${sel.length} shapes together — click any one to move them as a unit.`, 'ok');
    }

    function ungroupSelectedDiagramNodes(s) {
        const sel = getSelectedDiagramNodes(s);
        if (!sel.length) return;
        pushDiagUndo(s);
        sel.forEach((n) => { delete n.groupId; });
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
        showStudyToast('Ungrouped selected shapes.', 'info');
    }

    function setLockOnSelectedDiagramNodes(s, shouldLock) {
        const sel = getSelectedDiagramNodes(s);
        if (!sel.length) return;
        pushDiagUndo(s);
        if (shouldLock) {
            // If locking 2+ shapes that aren't already in a single shared group, bind them into a group automatically!
            const uniqueGroups = new Set(sel.map((n) => n.groupId || ''));
            if (sel.length >= 2 && (uniqueGroups.has('') || uniqueGroups.size > 1)) {
                const gid = 'grp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
                sel.forEach((n) => { n.groupId = gid; });
            }
            sel.forEach((n) => { n.locked = true; });
            showStudyToast(sel.length > 1 ? `Locked group of ${sel.length} shapes in place.` : 'Locked shape in place.', 'ok');
        } else {
            sel.forEach((n) => { n.locked = false; });
            showStudyToast(sel.length > 1 ? `Unlocked ${sel.length} shapes — ready to move or edit.` : 'Unlocked shape.', 'ok');
        }
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
    }

    function toggleLockForGroupId(s, groupId) {
        const members = (s.diagram.nodes || []).filter((x) => x.groupId === groupId);
        if (!members.length) return;
        pushDiagUndo(s);
        const allLocked = members.every((m) => Boolean(m.locked));
        members.forEach((m) => { m.locked = !allLocked; });
        selectedDiagramNodeIds = new Set(members.map((m) => m.id));
        selectedDiagramNodeId = members[0].id;
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
        showStudyToast(!allLocked ? `Locked group (${members.length} shapes).` : `Unlocked group (${members.length} shapes).`, 'ok');
    }

    function toggleLockForSingleNode(s, nodeId) {
        const node = (s.diagram.nodes || []).find((x) => x.id === nodeId);
        if (!node) return;
        pushDiagUndo(s);
        node.locked = !node.locked;
        setSingleDiagramSelection(node.id);
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
        showStudyToast(node.locked ? 'Locked shape.' : 'Unlocked shape.', 'ok');
    }

    function alignSelectedDiagramNodesLeft(s) {
        const sel = getSelectedDiagramNodes(s).filter((n) => !n.locked);
        if (sel.length < 2) {
            showStudyToast('Unlock at least 2 selected shapes to align them.', 'warn');
            return;
        }
        pushDiagUndo(s);
        const minX = Math.min(...sel.map((n) => n.x));
        sel.forEach((n) => { n.x = minX; });
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
        showStudyToast(`Aligned ${sel.length} shapes to left edge.`, 'ok');
    }

    function duplicateSelectedDiagramNodes(s) {
        const sel = getSelectedDiagramNodes(s);
        if (!sel.length) return;
        pushDiagUndo(s);
        const groupMap = new Map();
        const newIds = [];
        sel.forEach((n) => {
            const copy = JSON.parse(JSON.stringify(n));
            copy.id = 'dn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
            copy.x += 24;
            copy.y += 32;
            copy.locked = false;
            if (copy.groupId) {
                if (!groupMap.has(copy.groupId)) {
                    groupMap.set(copy.groupId, 'grp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5));
                }
                copy.groupId = groupMap.get(copy.groupId);
            }
            s.diagram.nodes.push(copy);
            newIds.push(copy.id);
        });
        selectedDiagramNodeIds = new Set(newIds);
        selectedDiagramNodeId = newIds[0] || null;
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
    }

    function deleteSelectedDiagramNodes(s) {
        const sel = getSelectedDiagramNodes(s);
        if (!sel.length) return;
        const unlockedIds = new Set(sel.filter((n) => !n.locked).map((n) => n.id));
        if (!unlockedIds.size) {
            showStudyToast('Locked — click Unlock before deleting.', 'warn');
            return;
        }
        pushDiagUndo(s);
        s.diagram.nodes = (s.diagram.nodes || []).filter((x) => !unlockedIds.has(x.id));
        unlockedIds.forEach((id) => selectedDiagramNodeIds.delete(id));
        if (selectedDiagramNodeId && !selectedDiagramNodeIds.has(selectedDiagramNodeId)) {
            selectedDiagramNodeId = selectedDiagramNodeIds.size ? Array.from(selectedDiagramNodeIds)[0] : null;
        }
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
        if (unlockedIds.size < sel.length) {
            showStudyToast('Deleted unlocked shapes (locked shapes were kept).', 'info');
        }
    }

    function renderDiagramGroupFramesSvg(s, isDark) {
        const groups = new Map();
        (s.diagram.nodes || []).forEach((raw) => {
            const n = normalizeDiagramNode(raw);
            if (!n.groupId) return;
            if (!groups.has(n.groupId)) groups.set(n.groupId, []);
            groups.get(n.groupId).push(n);
        });
        let out = '';
        groups.forEach((members, gid) => {
            if (!members.length) return;
            let gx1 = Infinity, gy1 = Infinity, gx2 = -Infinity, gy2 = -Infinity;
            members.forEach((m) => {
                const b = getDiagramNodeBounds(m);
                gx1 = Math.min(gx1, b.x1);
                gy1 = Math.min(gy1, b.y1);
                gx2 = Math.max(gx2, b.x2);
                gy2 = Math.max(gy2, b.y2);
            });
            const pad = 10;
            const x = Math.max(4, gx1 - pad);
            const y = Math.max(22, gy1 - pad);
            const w = Math.max(48, (gx2 - gx1) + pad * 2);
            const h = Math.max(36, (gy2 - gy1) + pad * 2);
            const allLocked = members.every((m) => Boolean(m.locked));
            const isSel = members.some((m) => selectedDiagramNodeIds.has(m.id));
            const strokeCol = allLocked ? '#f59e0b' : (isSel ? '#6366f1' : (isDark ? 'rgba(99,102,241,0.55)' : 'rgba(79,70,229,0.45)'));
            const fillCol = allLocked
                ? (isDark ? 'rgba(245,158,11,0.08)' : 'rgba(245,158,11,0.07)')
                : (isSel ? 'rgba(99,102,241,0.07)' : 'rgba(99,102,241,0.03)');
            const dash = allLocked ? 'stroke-dasharray="none"' : 'stroke-dasharray="6,4"';
            const pillBg = allLocked ? '#d97706' : (isSel ? '#4f46e5' : (isDark ? '#334155' : '#64748b'));
            const pillTxt = allLocked ? `🔒 Locked (${members.length})` : `Group (${members.length}) · 🔓`;
            const pillW = allLocked ? 86 : 92;

            out += `<g class="lf-diag-group-frame" data-dn-group-frame="${escapeHtml(gid)}">`;
            out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isSel || allLocked ? '1.8' : '1.2'}" ${dash} pointer-events="none"></rect>`;
            out += `<g data-dn-lock-group="${escapeHtml(gid)}" style="cursor:pointer;" pointer-events="all">`;
            out += `<rect x="${x}" y="${Math.max(2, y - 19)}" width="${pillW}" height="18" rx="9" fill="${pillBg}"></rect>`;
            out += `<text x="${x + pillW / 2}" y="${Math.max(11, y - 10)}" fill="#ffffff" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="700" text-anchor="middle" dominant-baseline="middle">${pillTxt}</text>`;
            out += `</g>`;
            out += `</g>`;
        });
        return out;
    }

    function renderSingleDiagramNodeSvg(rawNode, isDark, isSelected, forExport = false, showResizeHandles = true) {
        const n = normalizeDiagramNode(rawNode);
        const autoInk = isDark ? '#ffffff' : '#0f172a';
        const isAutoCol = !n.color || n.color === 'auto';
        const stroke = isAutoCol ? (isDark ? '#cbd5e1' : '#334155') : n.color;
        const textFill = n.type === 'note'
            ? (isAutoCol ? autoInk : n.color)
            : (n.type === 'oval' ? stroke : (isDark ? '#f1f5f9' : '#0f172a'));
        const ghostFill = isDark ? 'rgba(148,163,184,0.42)' : 'rgba(100,116,139,0.52)';
        const dashAttr = n.dashed ? 'stroke-dasharray="4,4"' : '';
        const fs = n.fontSize || 16;
        const isLocked = Boolean(n.locked);
        const allowHandles = isSelected && !forExport && showResizeHandles && !isLocked;
        const selRing = isSelected && !forExport
            ? (isLocked
                ? 'stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="4,2" fill="rgba(245,158,11,0.10)"'
                : 'stroke="#6366f1" stroke-width="1.6" stroke-dasharray="3,2" fill="rgba(99,102,241,0.09)"')
            : '';
        const handleCol = '#38bdf8';

        const renderSlotText = (val, x, y, slotName, extraAttrs = '') => {
            const hasVal = String(val || '').trim().length > 0;
            if (!hasVal) return '';
            return `<text data-dn-slot="${slotName}" x="${x}" y="${y}" fill="${textFill}" font-family="Georgia, serif" font-size="${fs}" ${extraAttrs} style="cursor:text;">${escapeHtml(val)}</text>`;
        };

        let g = `<g data-dn-id="${escapeHtml(n.id)}" style="cursor:${isLocked ? 'not-allowed' : 'move'};">`;

        if (n.type === 'baseline') {
            if (isSelected && !forExport) g += `<rect x="${n.x - 6}" y="${n.y - fs - 12}" width="${n.w + 12}" height="${fs + 24}" rx="6" ${selRing}></rect>`;
            g += `<rect data-dn-slot="text" x="${n.x - 4}" y="${n.y - fs - 12}" width="${Math.max(56, n.w + 8)}" height="${fs + 24}" fill="transparent" pointer-events="all"></rect>`;
            g += `<line x1="${n.x}" y1="${n.y}" x2="${n.x + n.w}" y2="${n.y}" stroke="${stroke}" stroke-width="1.8" ${dashAttr}></line>`;
            g += renderSlotText(n.text, n.x + 8, n.y - 7, 'text');
            if (allowHandles) {
                g += `<circle data-dn-handle="w" cx="${n.x + n.w}" cy="${n.y}" r="6" fill="${handleCol}" stroke="#fff" stroke-width="1.5" style="cursor:ew-resize;" pointer-events="all"></circle>`;
            }
        } else if (n.type === 'subshelf') {
            const bottomY = n.y + n.h;
            if (isSelected && !forExport) g += `<rect x="${n.x - 6}" y="${n.y - 4}" width="${n.w + 12}" height="${n.h + 16}" rx="6" ${selRing}></rect>`;
            g += `<rect data-dn-slot="text" x="${n.x - 6}" y="${n.y - 2}" width="${Math.max(56, n.w + 12)}" height="${Math.max(30, n.h + 14)}" fill="transparent" pointer-events="all"></rect>`;
            g += `<path d="M ${n.x} ${n.y} L ${n.x} ${bottomY} L ${n.x + n.w} ${bottomY}" fill="none" stroke="${stroke}" stroke-width="1.6" ${dashAttr}></path>`;
            g += renderSlotText(n.text, n.x + 10, bottomY - 7, 'text');
            if (allowHandles) {
                g += `<circle data-dn-handle="w" cx="${n.x + n.w}" cy="${bottomY}" r="6" fill="${handleCol}" stroke="#fff" stroke-width="1.5" style="cursor:ew-resize;" pointer-events="all"></circle>`;
                g += `<circle data-dn-handle="h" cx="${n.x}" cy="${bottomY}" r="6" fill="#10b981" stroke="#fff" stroke-width="1.5" style="cursor:ns-resize;" pointer-events="all"></circle>`;
            }
        } else if (n.type === 'compound') {
            const gm = getCompoundGeometry(n);
            const frameL = gm.visLeftX != null ? gm.visLeftX : gm.stemX;
            const frameR = gm.visRightX != null ? gm.visRightX : gm.endX;
            const frameW = Math.max(48, frameR - frameL);
            if (isSelected && !forExport) {
                g += `<rect x="${frameL - 6}" y="${n.y - fs - 12}" width="${frameW + 12}" height="${gm.totalH + fs + 24}" rx="7" ${selRing}></rect>`;
            }
            // Background hit zone for moving whole compound block
            g += `<rect x="${frameL - 4}" y="${n.y - fs - 10}" width="${frameW + 8}" height="${gm.totalH + fs + 20}" fill="transparent" pointer-events="all"></rect>`;

            const hasConjLabel = Boolean(String(n.label || '').trim());
            if (gm.style === 'stack') {
                // Parallel stacked shelves joined by vertical dashed conjunction line (left or flipped right)
                g += `<line x1="${gm.barX}" y1="${gm.ys[0]}" x2="${gm.barX}" y2="${gm.ys[gm.count - 1]}" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="4,4"></line>`;
                gm.ys.forEach((by) => {
                    g += `<line x1="${gm.leftX}" y1="${by}" x2="${gm.rightX}" y2="${by}" stroke="${stroke}" stroke-width="1.7"></line>`;
                });
                g += `<rect data-dn-slot="label" x="${gm.labelBoxX}" y="${gm.ys[0]}" width="${gm.labelBoxW}" height="${Math.max(32, gm.totalH)}" fill="transparent" pointer-events="all"></rect>`;
                if (hasConjLabel) {
                    const lblX = gm.flipped ? (gm.barX - 12) : (gm.barX + 12);
                    g += `<text data-dn-slot="label" x="${lblX}" y="${gm.midY}" fill="${textFill}" font-family="Georgia, serif" font-size="${Math.max(12, fs - 2)}" text-anchor="middle" transform="rotate(90 ${lblX} ${gm.midY})" style="cursor:text;">${escapeHtml(n.label)}</text>`;
                }
            } else if (gm.style === 'open' && gm.flipped) {
                // Flipped Open Compound Fork (shelves on LEFT converging into V-fork + optional exit stem on RIGHT)
                g += `<polyline points="${gm.shelfStartX},${gm.ys[0]} ${gm.shelfEndX},${gm.ys[0]} ${gm.apexX},${gm.midY} ${gm.shelfEndX},${gm.ys[gm.count - 1]} ${gm.shelfStartX},${gm.ys[gm.count - 1]}" fill="none" stroke="${stroke}" stroke-width="1.6"></polyline>`;
                for (let bi = 1; bi < gm.count - 1; bi++) {
                    const by = gm.ys[bi];
                    const t = Math.abs(by - gm.midY) / Math.max(1, gm.totalH / 2);
                    const diagX = gm.apexX - (gm.apexX - gm.shelfEndX) * t;
                    // Stop cleanly at the dashed conjunction bar — never invade into the conjunction space!
                    const rightStopX = Math.min(gm.barX, diagX);
                    g += `<line x1="${gm.shelfStartX}" y1="${by}" x2="${rightStopX.toFixed(1)}" y2="${by}" stroke="${stroke}" stroke-width="1.6"></line>`;
                }
                if (gm.showRightStem) {
                    g += `<line x1="${gm.apexX}" y1="${gm.midY}" x2="${gm.rightX}" y2="${gm.midY}" stroke="${stroke}" stroke-width="1.6"></line>`;
                }
                // Dashed vertical conjunction line inside the right V-fork
                g += `<line x1="${gm.barX.toFixed(1)}" y1="${gm.barY1.toFixed(1)}" x2="${gm.barX.toFixed(1)}" y2="${gm.barY2.toFixed(1)}" stroke="${stroke}" stroke-width="1.4" stroke-dasharray="3,3"></line>`;
                g += `<rect data-dn-slot="label" x="${gm.labelBoxX}" y="${gm.ys[0]}" width="${gm.labelBoxW}" height="${Math.max(32, gm.totalH)}" fill="transparent" pointer-events="all"></rect>`;
                if (hasConjLabel) {
                    const lblX = gm.barX + 10;
                    g += `<text data-dn-slot="label" x="${lblX.toFixed(1)}" y="${gm.midY}" fill="${textFill}" font-family="Georgia, serif" font-size="${Math.max(12, fs - 2)}" text-anchor="middle" transform="rotate(90 ${lblX.toFixed(1)} ${gm.midY})" style="cursor:text;">${escapeHtml(n.label)}</text>`;
                }
            } else {
                // Normal Open Fork (opens right) OR Closed Bracket (both sides, conjunction bar flips left/right)
                const conjOnRight = (gm.style === 'closed' && gm.flipped);
                if (gm.showLeftStem) {
                    g += `<line x1="${gm.leftX}" y1="${gm.midY}" x2="${gm.apexX}" y2="${gm.midY}" stroke="${stroke}" stroke-width="1.6"></line>`;
                }
                g += `<polyline points="${gm.shelfEndX},${gm.ys[0]} ${gm.splitX},${gm.ys[0]} ${gm.apexX},${gm.midY} ${gm.splitX},${gm.ys[gm.count - 1]} ${gm.shelfEndX},${gm.ys[gm.count - 1]}" fill="none" stroke="${stroke}" stroke-width="1.6"></polyline>`;
                for (let bi = 1; bi < gm.count - 1; bi++) {
                    const by = gm.ys[bi];
                    const t = Math.abs(by - gm.midY) / Math.max(1, gm.totalH / 2);
                    const diagX = gm.apexX + (gm.splitX - gm.apexX) * t;
                    // When the dashed conjunction bar is on the left, stop added inner branches right at gm.barX!
                    const leftStopX = conjOnRight ? diagX : Math.max(gm.barX, diagX);
                    g += `<line x1="${leftStopX.toFixed(1)}" y1="${by}" x2="${gm.shelfEndX}" y2="${by}" stroke="${stroke}" stroke-width="1.6"></line>`;
                }
                if (gm.style === 'closed') {
                    g += `<polyline points="${gm.shelfEndX},${gm.ys[0]} ${gm.rejoinX},${gm.midY} ${gm.shelfEndX},${gm.ys[gm.count - 1]}" fill="none" stroke="${stroke}" stroke-width="1.6"></polyline>`;
                    for (let bi = 1; bi < gm.count - 1; bi++) {
                        const by = gm.ys[bi];
                        const t = Math.abs(by - gm.midY) / Math.max(1, gm.totalH / 2);
                        const rDiagX = gm.rejoinX - (gm.rejoinX - gm.shelfEndX) * t;
                        // When flipped (dashed bar on right), stop added inner branches cleanly at gm.barX!
                        const rightStopX = conjOnRight ? Math.min(gm.barX, rDiagX) : rDiagX;
                        g += `<line x1="${gm.shelfEndX}" y1="${by}" x2="${rightStopX.toFixed(1)}" y2="${by}" stroke="${stroke}" stroke-width="1.6"></line>`;
                    }
                    if (gm.showRightStem) {
                        g += `<line x1="${gm.rejoinX}" y1="${gm.midY}" x2="${gm.rightX}" y2="${gm.midY}" stroke="${stroke}" stroke-width="1.6"></line>`;
                    }
                }
                // Dashed vertical conjunction line inside the active V-fork
                g += `<line x1="${gm.barX.toFixed(1)}" y1="${gm.barY1.toFixed(1)}" x2="${gm.barX.toFixed(1)}" y2="${gm.barY2.toFixed(1)}" stroke="${stroke}" stroke-width="1.4" stroke-dasharray="3,3"></line>`;
                g += `<rect data-dn-slot="label" x="${gm.labelBoxX}" y="${gm.ys[0]}" width="${gm.labelBoxW}" height="${Math.max(32, gm.totalH)}" fill="transparent" pointer-events="all"></rect>`;
                if (hasConjLabel) {
                    const lblX = conjOnRight ? (gm.barX + 10) : (gm.barX - 8);
                    const rot = conjOnRight ? 90 : -90;
                    g += `<text data-dn-slot="label" x="${lblX.toFixed(1)}" y="${gm.midY}" fill="${textFill}" font-family="Georgia, serif" font-size="${Math.max(12, fs - 2)}" text-anchor="middle" transform="rotate(${rot} ${lblX.toFixed(1)} ${gm.midY})" style="cursor:text;">${escapeHtml(n.label)}</text>`;
                }
            }

            // Per-branch clickable hit strips & text (clean shelves with zero placeholder words)
            gm.branches.forEach((bTxt, bi) => {
                const by = gm.ys[bi];
                const slot = `b${bi}`;
                g += `<rect data-dn-slot="${slot}" x="${gm.shelfStartX}" y="${by - fs - 10}" width="${Math.max(70, gm.shelfEndX - gm.shelfStartX)}" height="${fs + 16}" fill="transparent" pointer-events="all"></rect>`;
                g += renderSlotText(bTxt, gm.shelfStartX + 8, by - 7, slot);
            });

            if (allowHandles) {
                g += `<circle data-dn-handle="wh" cx="${gm.endX}" cy="${gm.ys[gm.count - 1]}" r="6" fill="${handleCol}" stroke="#fff" stroke-width="1.5" style="cursor:nwse-resize;" pointer-events="all"></circle>`;
            }
        } else if (n.type === 'vdrop') {
            const midY = n.y + n.h / 2;
            if (isSelected && !forExport) g += `<rect x="${n.x - 16}" y="${n.y - 4}" width="34" height="${n.h + 8}" rx="6" ${selRing}></rect>`;
            g += `<rect data-dn-slot="label" x="${n.x - 14}" y="${n.y}" width="30" height="${Math.max(28, n.h)}" fill="transparent" pointer-events="all"></rect>`;
            g += `<line x1="${n.x}" y1="${n.y}" x2="${n.x}" y2="${n.y + n.h}" stroke="${stroke}" stroke-width="1.6" ${dashAttr}></line>`;
            if (String(n.label || '').trim()) {
                g += `<text data-dn-slot="label" x="${n.x + 12}" y="${midY}" fill="${textFill}" font-family="Georgia, serif" font-size="${fs}" text-anchor="middle" transform="rotate(90 ${n.x + 12} ${midY})" style="cursor:text;">${escapeHtml(n.label)}</text>`;
            }
            if (allowHandles) {
                g += `<circle data-dn-handle="h" cx="${n.x}" cy="${n.y + n.h}" r="6" fill="${handleCol}" stroke="#fff" stroke-width="1.5" style="cursor:ns-resize;" pointer-events="all"></circle>`;
            }
        } else if (n.type === 'hdash') {
            if (isSelected && !forExport) g += `<rect x="${n.x - 4}" y="${n.y - 18}" width="${n.w + 8}" height="34" rx="6" ${selRing}></rect>`;
            g += `<rect data-dn-slot="label" x="${n.x - 2}" y="${n.y - 16}" width="${Math.max(36, n.w + 4)}" height="32" fill="transparent" pointer-events="all"></rect>`;
            g += `<line x1="${n.x}" y1="${n.y}" x2="${n.x + n.w}" y2="${n.y}" stroke="${stroke}" stroke-width="1.6" ${dashAttr}></line>`;
            if (n.label) {
                g += `<text data-dn-slot="label" x="${n.x + n.w / 2}" y="${n.y - 6}" fill="${textFill}" font-family="Georgia, serif" font-size="${fs}" text-anchor="middle" style="cursor:text;">${escapeHtml(n.label)}</text>`;
            }
            if (allowHandles) {
                g += `<circle data-dn-handle="w" cx="${n.x + n.w}" cy="${n.y}" r="6" fill="${handleCol}" stroke="#fff" stroke-width="1.5" style="cursor:ew-resize;" pointer-events="all"></circle>`;
            }
        } else if (n.type === 'diag') {
            const x2 = n.x + n.w, y2 = n.y + n.h;
            const mx = (n.x + x2) / 2, my = (n.y + y2) / 2;
            const deg = Math.atan2(n.h, n.w) * (180 / Math.PI);
            if (isSelected && !forExport) g += `<rect x="${Math.min(n.x, x2) - 8}" y="${Math.min(n.y, y2) - 8}" width="${Math.abs(n.w) + 16}" height="${Math.abs(n.h) + 16}" rx="6" ${selRing}></rect>`;
            g += `<line data-dn-slot="label" x1="${n.x}" y1="${n.y}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="22" pointer-events="all"></line>`;
            g += `<line x1="${n.x}" y1="${n.y}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="1.6" ${dashAttr}></line>`;
            if (String(n.label || '').trim()) {
                g += `<text data-dn-slot="label" x="${mx + 6}" y="${my - 6}" fill="${textFill}" font-family="Georgia, serif" font-size="${fs}" text-anchor="middle" transform="rotate(${deg.toFixed(1)} ${mx + 6} ${my - 6})" style="cursor:text;">${escapeHtml(n.label)}</text>`;
            }
            if (allowHandles) {
                g += `<circle data-dn-handle="wh" cx="${x2}" cy="${y2}" r="6" fill="${handleCol}" stroke="#fff" stroke-width="1.5" style="cursor:nwse-resize;" pointer-events="all"></circle>`;
            }
        } else if (n.type === 'lreturn') {
            const bottomY = n.y + n.h;
            const rightX = n.x + n.w;
            if (isSelected && !forExport) g += `<rect x="${n.x - 6}" y="${n.y - 4}" width="${n.w + 12}" height="${n.h + 12}" rx="6" ${selRing}></rect>`;
            g += `<path d="M ${n.x} ${n.y} L ${n.x} ${bottomY} L ${rightX} ${bottomY}" fill="none" stroke="transparent" stroke-width="20" pointer-events="all"></path>`;
            g += `<path d="M ${n.x} ${n.y} L ${n.x} ${bottomY} L ${rightX} ${bottomY} L ${rightX} ${bottomY - 22}" fill="none" stroke="${stroke}" stroke-width="1.6" ${dashAttr}></path>`;
            if (allowHandles) {
                g += `<circle data-dn-handle="wh" cx="${rightX}" cy="${bottomY}" r="6" fill="${handleCol}" stroke="#fff" stroke-width="1.5" style="cursor:nwse-resize;" pointer-events="all"></circle>`;
            }
        } else if (n.type === 'oval') {
            const rx = Math.min(n.h / 2, 22);
            g += `<rect data-dn-slot="text" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${rx}" ry="${rx}" fill="${hexToRgba(stroke, 0.11)}" stroke="${stroke}" stroke-width="3.2" ${dashAttr} style="filter:drop-shadow(0 0 6px ${hexToRgba(stroke, 0.52)});" pointer-events="all"></rect>`;
            if (n.text) {
                g += `<text data-dn-slot="text" x="${n.x + n.w / 2}" y="${n.y + n.h / 2 + 5}" fill="${isDark ? '#fef08a' : '#713f12'}" font-family="Georgia, serif" font-size="${fs}" text-anchor="middle" style="cursor:text;">${escapeHtml(n.text)}</text>`;
            }
            if (allowHandles) {
                g += `<circle data-dn-handle="wh" cx="${n.x + n.w}" cy="${n.y + n.h}" r="6" fill="${handleCol}" stroke="#fff" stroke-width="1.5" style="cursor:nwse-resize;" pointer-events="all"></circle>`;
            }
        } else if (n.type === 'note') {
            const displayNoteTxt = formatDiagramNoteDisplayText(n.text, n.wrapStyle);
            const hasNoteTxt = Boolean(displayNoteTxt);
            const boxW = Math.max(96, n.w || 144, displayNoteTxt.length * 9 + 18);
            if (isSelected && !forExport) g += `<rect x="${n.x - 6}" y="${n.y - fs - 6}" width="${boxW + 12}" height="${fs + 14}" rx="6" ${selRing}></rect>`;
            else if (!hasNoteTxt && !forExport) g += `<rect x="${n.x - 4}" y="${n.y - fs - 4}" width="${Math.max(88, n.w)}" height="${fs + 10}" rx="5" fill="none" stroke="${ghostFill}" stroke-width="1.2" stroke-dasharray="3,3"></rect>`;
            g += `<rect data-dn-slot="text" x="${n.x - 6}" y="${n.y - fs - 6}" width="${boxW + 12}" height="${fs + 14}" fill="transparent" pointer-events="all"></rect>`;
            g += renderSlotText(displayNoteTxt, n.x, n.y, 'text', 'font-weight="600"');
        }

        if (isLocked && !n.groupId && !forExport) {
            const b = getDiagramNodeBounds(n);
            const bx = Math.round(b.x2 - 8);
            const by = Math.round(Math.max(4, b.y1 - 8));
            g += `<g data-dn-unlock-node="${escapeHtml(n.id)}" style="cursor:pointer;" pointer-events="all">`;
            g += `<circle cx="${bx}" cy="${by}" r="9" fill="#d97706" stroke="#ffffff" stroke-width="1.4"></circle>`;
            g += `<text x="${bx}" y="${by + 1}" fill="#ffffff" font-size="9.5" text-anchor="middle" dominant-baseline="middle">🔒</text>`;
            g += `</g>`;
        }

        g += `</g>`;
        return g;
    }

    const DIAG_MIN_W = 1400;
    const DIAG_MIN_H = 1000;
    const DIAG_EXPAND_CHUNK = 640; // Exact 40 x 16px grid chunk
    const DIAG_AUTO_BUFFER = 240;

    function computeDiagramContentBounds(s) {
        const nodes = s.diagram.nodes || [];
        if (!nodes.length) {
            return { minX: 0, minY: 0, maxX: 0, maxY: 0, hasNodes: false };
        }
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        nodes.forEach((raw) => {
            const n = normalizeDiagramNode(raw);
            const b = getDiagramNodeBounds(n);
            // Also guard against long text extending slightly beyond box width
            let textRight = b.x2;
            const fs = n.fontSize || 16;
            const charW = fs * 0.56;
            if (n.text) textRight = Math.max(textRight, (n.x || 0) + String(n.text).length * charW + 24);
            if (n.type === 'compound' && Array.isArray(n.branches)) {
                const gm = getCompoundGeometry(n);
                n.branches.forEach((br) => {
                    if (br) textRight = Math.max(textRight, gm.shelfStartX + String(br).length * charW + 24);
                });
            }
            minX = Math.min(minX, b.x1);
            minY = Math.min(minY, b.y1);
            maxX = Math.max(maxX, textRight);
            maxY = Math.max(maxY, b.y2);
        });
        return {
            minX: Number.isFinite(minX) ? minX : 0,
            minY: Number.isFinite(minY) ? minY : 0,
            maxX: Number.isFinite(maxX) ? maxX : 0,
            maxY: Number.isFinite(maxY) ? maxY : 0,
            hasNodes: true
        };
    }

    function computeDiagramExportBounds(s) {
        const c = computeDiagramContentBounds(s);
        if (!c.hasNodes) {
            return { minX: 0, minY: 0, width: 1180, height: 640 };
        }
        const pad = 48;
        const minX = Math.max(0, Math.floor(c.minX - pad));
        const minY = Math.max(0, Math.floor(c.minY - pad));
        const width = Math.max(360, Math.ceil(c.maxX - minX + pad));
        const height = Math.max(240, Math.ceil(c.maxY - minY + pad));
        return { minX, minY, width, height };
    }

    function computeDiagramSvgSize(s) {
        const z = s.diagram.zoom || 1;
        const scroller = document.getElementById('lfDiagScroll');
        const viewW = scroller ? Math.ceil(scroller.clientWidth / z) : 0;
        const viewH = scroller ? Math.ceil(scroller.clientHeight / z) : 0;
        const content = computeDiagramContentBounds(s);

        let maxX = Math.max(DIAG_MIN_W, viewW, Number(s.diagram.canvasW) || 0);
        let maxY = Math.max(DIAG_MIN_H, viewH, Number(s.diagram.canvasH) || 0);

        if (content.hasNodes) {
            const needX = content.maxX + 360;
            const needY = content.maxY + 360;
            if (needX > maxX) {
                const steps = Math.ceil((needX - maxX) / DIAG_EXPAND_CHUNK);
                maxX += steps * DIAG_EXPAND_CHUNK;
            }
            if (needY > maxY) {
                const steps = Math.ceil((needY - maxY) / DIAG_EXPAND_CHUNK);
                maxY += steps * DIAG_EXPAND_CHUNK;
            }
        }
        maxX = Math.ceil(maxX / 16) * 16;
        maxY = Math.ceil(maxY / 16) * 16;
        return { maxX, maxY };
    }

    function ensureDiagramCanvasRoom(s, targetRightX, targetBottomY) {
        const cur = computeDiagramSvgSize(s);
        let expandedX = false;
        let expandedY = false;
        if (targetRightX > cur.maxX - DIAG_AUTO_BUFFER) {
            const nextW = Math.ceil((Math.max(cur.maxX, targetRightX + DIAG_AUTO_BUFFER) + DIAG_EXPAND_CHUNK) / 16) * 16;
            s.diagram.canvasW = nextW;
            expandedX = true;
        }
        if (targetBottomY > cur.maxY - DIAG_AUTO_BUFFER) {
            const nextH = Math.ceil((Math.max(cur.maxY, targetBottomY + DIAG_AUTO_BUFFER) + DIAG_EXPAND_CHUNK) / 16) * 16;
            s.diagram.canvasH = nextH;
            expandedY = true;
        }
        return { expandedX, expandedY };
    }

    function expandDiagramCanvas(s, addW, addH, scrollToward = true) {
        const cur = computeDiagramSvgSize(s);
        const nextW = cur.maxX + (addW || 0);
        const nextH = cur.maxY + (addH || 0);
        s.diagram.canvasW = nextW;
        s.diagram.canvasH = nextH;
        saveAllDiagrams();
        refreshDiagramSvgInPlace(s);
        const scroller = document.getElementById('lfDiagScroll');
        if (scroller && scrollToward) {
            const z = s.diagram.zoom || 1;
            const targetLeft = addW > 0 ? Math.min(scroller.scrollWidth, scroller.scrollLeft + Math.round(addW * 0.55 * z)) : scroller.scrollLeft;
            const targetTop = addH > 0 ? Math.min(scroller.scrollHeight, scroller.scrollTop + Math.round(addH * 0.55 * z)) : scroller.scrollTop;
            scroller.scrollTo({ left: targetLeft, top: targetTop, behavior: 'smooth' });
        }
        showStudyToast(`Canvas expanded to ${nextW} × ${nextH} px`, 'ok');
    }

    function shiftDiagramMargin(s, shiftX, shiftY) {
        const nodes = s.diagram.nodes || [];
        if (!nodes.length) {
            expandDiagramCanvas(s, shiftX, shiftY, false);
            return;
        }
        pushDiagUndo(s);
        const dx = Math.round((shiftX || 0) / 16) * 16;
        const dy = Math.round((shiftY || 0) / 16) * 16;
        nodes.forEach((n) => {
            n.x = (n.x || 0) + dx;
            n.y = (n.y || 0) + dy;
        });
        const cur = computeDiagramSvgSize(s);
        s.diagram.canvasW = Math.max(s.diagram.canvasW || 0, cur.maxX + dx);
        s.diagram.canvasH = Math.max(s.diagram.canvasH || 0, cur.maxY + dy);
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
        const dirLabel = dx > 0 && dy > 0 ? 'top & left' : (dx > 0 ? 'left' : 'top');
        showStudyToast(`Added ${dx || dy}px breathing room on ${dirLabel} (Ctrl/Cmd+Z to undo).`, 'ok');
    }

    function trimDiagramCanvasSpace(s) {
        s.diagram.canvasW = 0;
        s.diagram.canvasH = 0;
        saveAllDiagrams();
        refreshDiagramSvgInPlace(s);
        const { maxX, maxY } = computeDiagramSvgSize(s);
        showStudyToast(`Trimmed unused space (${maxX} × ${maxY} px).`, 'info');
    }

    function setDiagramZoom(s, nextZoom) {
        const clamped = Math.max(0.5, Math.min(1.5, Math.round(nextZoom * 10) / 10));
        const scroller = document.getElementById('lfDiagScroll');
        const oldZ = s.diagram.zoom || 1;
        let centerX = 0, centerY = 0;
        if (scroller) {
            centerX = (scroller.scrollLeft + scroller.clientWidth / 2) / oldZ;
            centerY = (scroller.scrollTop + scroller.clientHeight / 2) / oldZ;
        }
        s.diagram.zoom = clamped;
        saveAllDiagrams();
        refreshDiagramSvgInPlace(s);
        const zLbl = document.getElementById('lfDiagZoomResetBtn');
        if (zLbl) zLbl.textContent = `${Math.round(clamped * 100)}%`;
        if (scroller) {
            scroller.scrollLeft = Math.max(0, Math.round(centerX * clamped - scroller.clientWidth / 2));
            scroller.scrollTop = Math.max(0, Math.round(centerY * clamped - scroller.clientHeight / 2));
        }
    }

    function getSmartVisibleDropPos(s) {
        const nodes = s.diagram.nodes || [];
        const z = s.diagram.zoom || 1;
        const scroller = document.getElementById('lfDiagScroll');
        const snap = (v) => (s.diagram.snapToGrid ? Math.round(v / 16) * 16 : Math.round(v));
        if (!scroller) {
            return { x: snap(80 + (nodes.length % 4) * 48), y: snap(64 + nodes.length * 46) };
        }
        const vLeft = scroller.scrollLeft / z;
        const vTop = scroller.scrollTop / z;
        const vRight = vLeft + scroller.clientWidth / z;
        const vBottom = vTop + scroller.clientHeight / z;

        // Place neatly below the lowest visible node (or near top-left of current viewport if empty)
        let lowestVisibleY = -1;
        let anchorX = vLeft + 80;
        nodes.forEach((raw) => {
            const b = getDiagramNodeBounds(raw);
            if (b.x2 >= vLeft && b.x1 <= vRight && b.y2 >= vTop && b.y1 <= vBottom) {
                if (b.y2 > lowestVisibleY) {
                    lowestVisibleY = b.y2;
                    anchorX = Math.max(vLeft + 48, Math.min(vRight - 240, raw.x || (vLeft + 80)));
                }
            }
        });
        let x = snap(Math.max(32, anchorX));
        let y = snap(lowestVisibleY > 0 ? lowestVisibleY + 44 : Math.max(56, vTop + 72));
        // Keep within comfortable view or auto-expand smoothly downward
        ensureDiagramCanvasRoom(s, x + 280, y + 120);
        return { x, y };
    }

    function renderDiagramSvgInnerHtml(s, forExport = false) {
        const isDark = s.diagram.canvasTheme !== 'light';
        const showHandles = selectedDiagramNodeIds.size <= 1;
        const groupFramesHtml = forExport ? '' : renderDiagramGroupFramesSvg(s, isDark);
        const nodesHtml = (s.diagram.nodes || []).map((n) =>
            renderSingleDiagramNodeSvg(n, isDark, !forExport && selectedDiagramNodeIds.has(n.id), forExport, showHandles)
        ).join('');
        let marqueeHtml = '';
        if (!forExport && diagMarqueeBox) {
            const mx = Math.min(diagMarqueeBox.x1, diagMarqueeBox.x2);
            const my = Math.min(diagMarqueeBox.y1, diagMarqueeBox.y2);
            const mw = Math.max(2, Math.abs(diagMarqueeBox.x2 - diagMarqueeBox.x1));
            const mh = Math.max(2, Math.abs(diagMarqueeBox.y2 - diagMarqueeBox.y1));
            marqueeHtml = `<rect id="lfDiagMarqueeRect" x="${mx}" y="${my}" width="${mw}" height="${mh}" rx="4" fill="rgba(99,102,241,0.14)" stroke="#6366f1" stroke-width="1.6" stroke-dasharray="5,4" pointer-events="none"></rect>`;
        }
        return groupFramesHtml + nodesHtml + marqueeHtml;
    }

    function renderDiagramSvgMarkup(s, forExport = false) {
        if (forExport) {
            const exp = computeDiagramExportBounds(s);
            return `
                <svg id="lfStudyDiagSvgExport" xmlns="http://www.w3.org/2000/svg" width="${exp.width}" height="${exp.height}" viewBox="${exp.minX} ${exp.minY} ${exp.width} ${exp.height}" style="display:block;">
                    ${renderDiagramSvgInnerHtml(s, true)}
                </svg>
            `;
        }
        const { maxX, maxY } = computeDiagramSvgSize(s);
        const z = s.diagram.zoom || 1;
        return `
            <div id="lfDiagStageWrap" class="lf-diag-stage-wrap">
                <svg id="lfStudyDiagSvg" xmlns="http://www.w3.org/2000/svg" width="${Math.round(maxX * z)}" height="${Math.round(maxY * z)}" viewBox="0 0 ${maxX} ${maxY}" style="display:block;">
                    ${renderDiagramSvgInnerHtml(s, false)}
                </svg>
                <button type="button" id="lfDiagExpandRightEdgeBtn" class="lf-diag-edge-expand right" title="Add +640px more room to the right">+ Expand Right</button>
                <button type="button" id="lfDiagExpandBottomEdgeBtn" class="lf-diag-edge-expand bottom" title="Add +640px more room below">+ Expand Down</button>
                <button type="button" id="lfDiagExpandCornerBtn" class="lf-diag-edge-expand corner" title="Add +640px room both right &amp; down"><i class="fa-solid fa-up-right-and-down-left-from-center text-[10px]"></i><span>+ Both</span></button>
            </div>
        `;
    }

    function renderDiagramInspectorHtml(s) {
        const sel = getSelectedDiagramNodes(s);
        const colors = ['#cbd5e1', '#a8a29e', '#334155', '#facc15', '#38bdf8', '#34d399', '#fb7185', '#c084fc'];

        if (!sel.length) {
            const { maxX, maxY } = computeDiagramSvgSize(s);
            return `
                <span style="color:var(--lf-studio-muted,#64748b);font-size:11.5px;flex:1;min-width:220px;"><i class="fa-solid fa-vector-square mr-1"></i><strong>Drag near edges</strong> to auto-expand canvas &bull; <strong>Drag empty space</strong> to box-select &bull; <strong>Double-click</strong> any line to type</span>
                <span id="lfDiagCanvasSizeLbl" style="font-family:monospace;font-size:11px;font-weight:700;color:var(--lf-studio-muted,#64748b);padding:2px 7px;border-radius:7px;background:rgba(148,163,184,0.12);" title="Current scrollable canvas dimensions (PNG export auto-crops to your diagram)">${maxX} × ${maxY} px</span>
                <button type="button" id="lfDiagShiftDownBtn" class="lf-sm-btn" style="height:25px;padding:0 8px;font-size:10.5px;" title="Insert +240px blank space at the top by shifting all shapes down">+ Top Space</button>
                <button type="button" id="lfDiagShiftRightBtn" class="lf-sm-btn" style="height:25px;padding:0 8px;font-size:10.5px;" title="Insert +240px blank space on the left by shifting all shapes right">+ Left Space</button>
            `;
        }

        // MULTI-SELECTION INSPECTOR (2+ shapes selected via Marquee Box, Shift+Click, or Group click)
        if (sel.length > 1) {
            const allLocked = sel.every((n) => Boolean(n.locked));
            const anyLocked = sel.some((n) => Boolean(n.locked));
            const groupIds = new Set(sel.map((n) => n.groupId).filter(Boolean));
            const allSameGroup = groupIds.size === 1 && sel.every((n) => Boolean(n.groupId));
            const anyGrouped = groupIds.size > 0;

            return `
                <span style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;background:${allLocked ? 'rgba(245,158,11,0.18)' : 'rgba(99,102,241,0.16)'};color:${allLocked ? '#d97706' : 'var(--lf-studio-accent)'};font-weight:800;font-size:11px;">
                    <i class="fa-solid ${allLocked ? 'fa-lock' : 'fa-object-group'} text-[10px]"></i>
                    <span>${sel.length} Selected${allSameGroup ? ' · Grouped' : ''}${allLocked ? ' · Locked' : ''}</span>
                </span>
                ${!allSameGroup ? `<button type="button" id="lfDnGroupBtn" class="lf-sm-btn primary" style="height:28px;padding:0 10px;font-size:11px;" title="Bind these shapes together so clicking any one moves the whole group (Ctrl/Cmd+G)"><i class="fa-solid fa-object-group text-[10px]"></i><span>Group Together</span></button>` : ''}
                ${anyGrouped ? `<button type="button" id="lfDnUngroupBtn" class="lf-sm-btn" style="height:28px;padding:0 9px;font-size:11px;" title="Separate shapes so they can be moved individually (Ctrl/Cmd+Shift+G)"><i class="fa-solid fa-object-ungroup text-[10px]"></i><span>Ungroup</span></button>` : ''}
                ${allLocked
                    ? `<button type="button" id="lfDnUnlockBtn" class="lf-sm-btn emerald" style="height:28px;padding:0 10px;font-size:11px;" title="Unlock this group so you can move or edit it (Ctrl/Cmd+L)"><i class="fa-solid fa-lock-open text-[10px]"></i><span>Unlock Group</span></button>`
                    : `<button type="button" id="lfDnLockBtn" class="lf-sm-btn" style="height:28px;padding:0 10px;font-size:11px;border-color:#f59e0b;color:#d97706;" title="Lock this group in place so it cannot be accidentally moved or deleted (Ctrl/Cmd+L)"><i class="fa-solid fa-lock text-[10px]"></i><span>${anyLocked ? 'Lock All' : 'Lock Group'}</span></button>`
                }
                ${!allLocked ? `<button type="button" id="lfDnAlignLeftBtn" class="lf-sm-btn" style="height:28px;padding:0 9px;font-size:11px;" title="Align left edges of selected shapes"><i class="fa-solid fa-align-left text-[10px]"></i><span>Align Left</span></button>` : ''}
                ${!allLocked && sel.some((x) => x.type === 'compound') ? `<button type="button" id="lfDnFlipCompoundBtn" class="lf-sm-btn" style="height:28px;padding:0 9px;font-size:11px;" title="Flip selected compound fork(s) horizontally (Left ↔ Right)"><i class="fa-solid fa-left-right text-[10px]"></i><span>Flip Fork</span></button>` : ''}
                ${sel.some((x) => x.type === 'note') ? `
                    <div style="display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:8px;border:1px solid var(--lf-studio-border);background:rgba(148,163,184,0.10);" title="Wrap selected Text Labels in brackets, parentheses, or plain text">
                        <button type="button" data-dn-wrap="brackets" class="lf-sm-btn" style="height:24px;padding:0 7px;font-size:11px;border:none;">[ ]</button>
                        <button type="button" data-dn-wrap="parens" class="lf-sm-btn" style="height:24px;padding:0 7px;font-size:11px;border:none;">( )</button>
                        <button type="button" data-dn-wrap="none" class="lf-sm-btn" style="height:24px;padding:0 7px;font-size:11px;border:none;">Plain</button>
                    </div>
                ` : ''}
                <div style="display:inline-flex;align-items:center;gap:4px;" title="Color all selected shapes">
                    ${sel.some((x) => x.type === 'note') ? `<button type="button" data-dn-color="auto" title="Auto Ink (Black on Light / White on Dark)" style="width:18px;height:18px;border-radius:999px;background:linear-gradient(135deg,#0f172a 50%,#ffffff 50%);border:1px solid rgba(148,163,184,0.7);cursor:pointer;"></button>` : ''}
                    ${colors.map((c) => `<button type="button" data-dn-color="${c}" style="width:18px;height:18px;border-radius:999px;background:${c};border:1px solid rgba(148,163,184,0.55);cursor:pointer;"></button>`).join('')}
                </div>
                <button type="button" id="lfDnDupBtn" class="lf-sm-btn" style="height:28px;font-size:11px;" title="Duplicate selected group"><i class="fa-solid fa-copy"></i><span>Duplicate</span></button>
                <button type="button" id="lfDnDelBtn" class="lf-sm-btn danger" style="height:28px;font-size:11px;" title="Delete unlocked shapes (Del)"><i class="fa-solid fa-trash"></i></button>
            `;
        }

        // SINGLE-SHAPE INSPECTOR
        const n = sel[0];
        const isLocked = Boolean(n.locked);
        let textInputsHtml = '';

        if (n.type === 'compound') {
            const branches = n.branches || ['', ''];
            textInputsHtml = branches.map((bVal, bi) => `
                <input type="text" data-dn-branch-inp="${bi}" class="lf-sm-input" style="width:148px;height:28px;padding:0 8px;" value="${escapeHtml(bVal)}" placeholder="Shelf ${bi + 1}..." ${isLocked ? 'disabled' : ''}>
            `).join('') + `
                <input type="text" id="lfDnLabel" class="lf-sm-input" style="width:76px;height:28px;padding:0 8px;" value="${escapeHtml(n.label || '')}" placeholder="conj." title="Conjunction on the vertical dashed line" ${isLocked ? 'disabled' : ''}>
                <button type="button" id="lfDnAddBranchBtn" class="lf-sm-btn primary" style="height:28px;padding:0 9px;font-size:11px;" title="Add another parallel shelf to this compound element" ${isLocked ? 'disabled' : ''}>+ Branch</button>
                ${branches.length > 2 ? `<button type="button" id="lfDnRemBranchBtn" class="lf-sm-btn" style="height:28px;padding:0 8px;font-size:11px;" title="Remove last branch" ${isLocked ? 'disabled' : ''}>− Branch</button>` : ''}
                <select id="lfDnCompoundStyleSel" class="lf-sm-select" style="width:auto;height:28px;padding:0 6px;font-size:11px;font-weight:700;" title="Compound Diagram Style" ${isLocked ? 'disabled' : ''}>
                    <option value="open" ${n.compoundStyle === 'open' ? 'selected' : ''}>Open Fork</option>
                    <option value="closed" ${n.compoundStyle === 'closed' ? 'selected' : ''}>Closed Bracket</option>
                    <option value="stack" ${n.compoundStyle === 'stack' ? 'selected' : ''}>Parallel Stack</option>
                </select>
                <button type="button" id="lfDnFlipCompoundBtn" class="lf-sm-btn ${n.flipped ? 'primary' : ''}" style="height:28px;padding:0 9px;font-size:11px;" title="Flip compound fork horizontally (Left ↔ Right)" ${isLocked ? 'disabled' : ''}>
                    <i class="fa-solid fa-left-right text-[10px]"></i><span>${n.flipped ? 'Flipped' : 'Flip'}</span>
                </button>
                ${n.compoundStyle !== 'stack' ? (() => {
                    const smLblMap = n.compoundStyle === 'closed'
                        ? { both: 'Stems: Both', right: 'Stem: Right', left: 'Stem: Left', none: 'Stems: Off' }
                        : { both: 'Stem: On', right: 'Stem: On', left: 'Stem: On', none: 'Stem: Off' };
                    const curMode = n.stemMode || 'both';
                    return `<button type="button" id="lfDnStemCompoundBtn" class="lf-sm-btn ${curMode !== 'both' ? 'primary' : ''}" style="height:28px;padding:0 9px;font-size:11px;" title="Toggle entry/exit stems (Click to hide left stem, right stem, or both)" ${isLocked ? 'disabled' : ''}><span>${smLblMap[curMode] || 'Stems: Both'}</span></button>`;
                })() : ''}
            `;
        } else {
            if (n.type !== 'vdrop' && n.type !== 'hdash' && n.type !== 'diag' && n.type !== 'lreturn') {
                textInputsHtml += `<input type="text" id="lfDnText1" class="lf-sm-input" style="width:205px;height:28px;padding:0 8px;" value="${escapeHtml(n.text || '')}" placeholder="Type phrase or clause..." ${isLocked ? 'disabled' : ''}>`;
            }
            if (n.type === 'vdrop' || n.type === 'hdash' || n.type === 'diag') {
                textInputsHtml += `<input type="text" id="lfDnLabel" class="lf-sm-input" style="width:110px;height:28px;padding:0 8px;" value="${escapeHtml(n.label || '')}" placeholder="and / but / as" ${isLocked ? 'disabled' : ''}>`;
            }
            if (n.type === 'baseline' || n.type === 'subshelf') {
                textInputsHtml += `<button type="button" id="lfDnConvertCompoundBtn" class="lf-sm-btn" style="height:28px;padding:0 9px;font-size:11px;" title="Convert this shelf into a Compound Element with 2+ branches" ${isLocked ? 'disabled' : ''}><i class="fa-solid fa-code-branch text-[10px]"></i><span>Make Compound</span></button>`;
            }
            if (n.type === 'note') {
                const ws = n.wrapStyle || 'none';
                textInputsHtml += `
                    <div style="display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:9px;border:1px solid var(--lf-studio-border);background:rgba(148,163,184,0.10);" title="Choose Brackets [word], Parentheses (word), or Plain text (remembers your choice)">
                        <button type="button" data-dn-wrap="brackets" class="lf-sm-btn ${ws === 'brackets' ? 'primary' : ''}" style="height:24px;padding:0 8px;font-size:11px;${ws === 'brackets' ? '' : 'border:none;background:transparent;'}" ${isLocked ? 'disabled' : ''} title="Brackets: [text]">[ ]</button>
                        <button type="button" data-dn-wrap="parens" class="lf-sm-btn ${ws === 'parens' ? 'primary' : ''}" style="height:24px;padding:0 8px;font-size:11px;${ws === 'parens' ? '' : 'border:none;background:transparent;'}" ${isLocked ? 'disabled' : ''} title="Parentheses: (text)">( )</button>
                        <button type="button" data-dn-wrap="none" class="lf-sm-btn ${ws === 'none' ? 'primary' : ''}" style="height:24px;padding:0 8px;font-size:11px;${ws === 'none' ? '' : 'border:none;background:transparent;'}" ${isLocked ? 'disabled' : ''} title="Plain text (no brackets or parentheses)">Plain</button>
                    </div>
                `;
            }
        }

        const labelMap = { baseline: 'Baseline', subshelf: 'L-Shelf', compound: `Compound (${(n.branches || []).length})`, vdrop: 'Vert. Conj.', hdash: 'Horiz. Dash', diag: 'Diagonal', lreturn: 'L-Return', oval: 'Oval', note: 'Text' };
        const isAutoNoteCol = n.type === 'note' && (!n.color || n.color === 'auto');
        return `
            <span style="font-weight:800;font-size:11px;text-transform:uppercase;color:${isLocked ? '#d97706' : 'var(--lf-studio-accent)'};">${isLocked ? '🔒 ' : ''}${escapeHtml(labelMap[n.type] || n.type)}</span>
            ${textInputsHtml}
            ${n.type !== 'compound' && n.type !== 'note' ? `<button type="button" id="lfDnDashToggle" class="lf-sm-btn" style="height:28px;font-size:11px;" ${isLocked ? 'disabled' : ''}>${n.dashed ? 'Dashed' : 'Solid'}</button>` : ''}
            <div style="display:inline-flex;align-items:center;gap:4px;">
                ${n.type === 'note' ? `<button type="button" data-dn-color="auto" title="Auto Ink (Black on Light / White on Dark)" style="width:18px;height:18px;border-radius:999px;background:linear-gradient(135deg,#0f172a 50%,#ffffff 50%);border:${isAutoNoteCol ? '2.5px solid #4f46e5' : '1px solid rgba(148,163,184,0.7)'};cursor:pointer;"></button>` : ''}
                ${colors.map((c) => `<button type="button" data-dn-color="${c}" style="width:18px;height:18px;border-radius:999px;background:${c};border:${n.color === c ? '2.5px solid #4f46e5' : '1px solid rgba(148,163,184,0.5)'};cursor:pointer;"></button>`).join('')}
            </div>
            ${isLocked
                ? `<button type="button" id="lfDnUnlockBtn" class="lf-sm-btn emerald" style="height:28px;padding:0 9px;font-size:11px;" title="Unlock shape (Ctrl/Cmd+L)"><i class="fa-solid fa-lock-open text-[10px]"></i><span>Unlock</span></button>`
                : `<button type="button" id="lfDnLockBtn" class="lf-sm-btn" style="height:28px;padding:0 9px;font-size:11px;border-color:#f59e0b;color:#d97706;" title="Lock shape in place (Ctrl/Cmd+L)"><i class="fa-solid fa-lock text-[10px]"></i><span>Lock</span></button>`
            }
            <button type="button" id="lfDnDupBtn" class="lf-sm-btn" style="height:28px;font-size:11px;" title="Duplicate"><i class="fa-solid fa-copy"></i></button>
            <button type="button" id="lfDnDelBtn" class="lf-sm-btn danger" style="height:28px;font-size:11px;" title="Delete (Del)"><i class="fa-solid fa-trash"></i></button>
        `;
    }

    function renderPassageSidebarContentHtml(s) {
        const groups = splitPassageByVerseChips(s, diagChipGranularity);
        if (!groups.length) {
            return `<div style="font-size:11.5px;color:var(--lf-studio-muted);padding:12px;text-align:center;">Enter a passage reference above (e.g. <strong>Hebrews 1:1-4</strong>) and click <strong>Load</strong> to populate phrase chips here.</div>`;
        }
        const usedInfo = collectUsedDiagramTexts(s);
        const allowSplit = diagChipGranularity === 'phrases';
        const isWordsMode = diagChipGranularity === 'words';
        let flatWordIdx = 0;

        return groups.map((g) => `
            <div class="lf-diag-verse-group">
                <div class="lf-diag-verse-hdr">
                    <span>Verse ${g.verse}</span>
                    <span style="flex:1;height:1px;background:var(--lf-studio-border);"></span>
                </div>
                <div class="lf-diag-chip-wrap">
                    ${g.chips.map((txt, ci) => {
                        const normTxt = txt.trim().toLowerCase();
                        const isUsed = isWordsMode
                            ? (usedInfo.words.has(normTxt) || usedInfo.exact.has(normTxt))
                            : usedInfo.exact.has(normTxt);
                        const wordKey = `${g.verse}:${ci}`;
                        const myFlatIdx = flatWordIdx++;
                        const isWordSel = isWordsMode && diagSelectedWordKeys.has(wordKey);
                        const words = String(txt).trim().split(/\s+/).filter(Boolean);
                        const splittable = allowSplit && words.length > 1;
                        const innerHtml = splittable
                            ? words.map((w, wi) => `<span class="lf-chip-word" data-widx="${wi}">${escapeHtml(w)}</span>${wi < words.length - 1 ? `<span class="lf-chip-gap" data-split-after="${wi}">&nbsp;</span>` : ''}`).join('')
                            : escapeHtml(txt);
                        const mergeBtn = (allowSplit && ci < g.chips.length - 1)
                            ? `<button type="button" class="lf-diag-chip-merge" data-merge-verse="${g.verse}" data-merge-idx="${ci}" title="Combine adjacent chips into one">+</button>`
                            : '';
                        const tipText = isWordsMode
                            ? 'Click to place · Shift+Click for range · Cmd/Ctrl+Click (or Multi-Select) to pick multiple words · Drag onto any line to append'
                            : (splittable
                                ? 'Click/Drag to add (drag onto existing line to append) · Hold Cmd/Ctrl & click between words to split'
                                : 'Click to add · Drag onto any line to append');
                        return `<button type="button" draggable="true" class="lf-diag-phrase-chip ${isUsed ? 'is-used' : ''} ${isWordSel ? 'is-word-selected' : ''}" data-drop-phrase="${escapeHtml(txt)}" data-chip-verse="${g.verse}" data-chip-idx="${ci}" data-word-key="${wordKey}" data-word-flat-idx="${myFlatIdx}" data-splittable="${splittable ? '1' : '0'}" title="${tipText}">${isUsed ? '<i class="fa-solid fa-check text-[9px]" style="color:#10b981;"></i>' : ''}<span class="lf-chip-text">${innerHtml}</span></button>${mergeBtn}`;
                    }).join('')}
                </div>
            </div>
        `).join('');
    }

    function renderDiagramStudio() {
        const ov = ensureDiagramDOM();
        const d = getActiveDiagramDoc();
        const isDark = d.diagram.canvasTheme !== 'light';
        const hasNotes = String(d.notes || '').trim().length > 0;
        const palette = [
            { type: 'baseline',        label: 'Baseline',      icon: 'fa-minus' },
            { type: 'subshelf',        label: 'L-Shelf',       icon: 'fa-turn-up fa-rotate-90' },
            { type: 'compound_open',   label: 'Compound Fork', icon: 'fa-code-branch' },
            { type: 'compound_closed', label: 'Compound Join', icon: 'fa-diagram-next' },
            { type: 'compound_stack',  label: 'Compound Stack',icon: 'fa-bars-staggered' },
            { type: 'vdrop',           label: 'Vert. Conj.',   icon: 'fa-arrows-up-down' },
            { type: 'hdash',           label: 'Horiz. Dash',   icon: 'fa-ellipsis' },
            { type: 'diag',            label: 'Diagonal',      icon: 'fa-slash' },
            { type: 'lreturn',         label: 'L-Return',      icon: 'fa-reply' },
            { type: 'oval',            label: 'Highlight Oval',icon: 'fa-circle-notch' },
            { type: 'note',            label: 'Text Label',    icon: 'fa-font' }
        ];

        const docOptions = diagramDocs.map((doc) => {
            const cnt = (doc.diagram && Array.isArray(doc.diagram.nodes)) ? doc.diagram.nodes.length : 0;
            const sel = doc.id === d.id ? 'selected' : '';
            return `<option value="${escapeHtml(doc.id)}" ${sel}>${escapeHtml(doc.title || doc.passageRef || 'Untitled Diagram')} (${cnt} shape${cnt === 1 ? '' : 's'})</option>`;
        }).join('');

        const transList = ['BSB', 'WEB', 'KJV', 'ASV', 'YLT', 'LSV', 'FBV', 'ULT'];
        const rawTrans = String(d.translation || 'BSB').trim();
        const isCustomTrans = Boolean(rawTrans && !transList.includes(rawTrans.toUpperCase()));
        const curTrans = isCustomTrans ? '__CUSTOM_ACTIVE__' : (rawTrans.toUpperCase() || 'BSB');
        const transOptions = [
            isCustomTrans ? `<option value="__CUSTOM_ACTIVE__" selected>★ ${escapeHtml(rawTrans)}</option>` : '',
            ...transList.map((v) => `<option value="${v}" ${v === curTrans ? 'selected' : ''}>${v}</option>`),
            `<option value="__PASTE_OWN__">✎ Paste Own Version…</option>`
        ].join('');

        ov.innerHTML = `
            <div class="lf-sm-topbar">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <button type="button" id="lfDiagExitBtn" class="lf-sm-btn" title="Return to main LexFlow workspace">
                        <i class="fa-solid fa-arrow-left text-[11px]"></i>
                        <span>Back to LexFlow</span>
                    </button>
                    <div style="display:flex;align-items:center;gap:7px;">
                        <span style="width:26px;height:26px;border-radius:8px;background:var(--lf-studio-accent,#4f46e5);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px;">
                            <i class="fa-solid fa-sitemap"></i>
                        </span>
                        <div>
                            <div style="font-weight:800;font-size:13.5px;line-height:1.1;">Phrase Diagram Studio</div>
                            <div style="font-size:10.5px;color:var(--lf-studio-muted,#64748b);display:flex;align-items:center;gap:6px;">
                                <span id="lfDiagHeaderRefMeta">${escapeHtml(d.passageRef || 'Blank Canvas')}${d.translation && d.verses.length ? ' · ' + escapeHtml(d.translation) : ''}</span>
                                <span>·</span>
                                <span id="lfDiagSaveStatus" style="color:#10b981;font-weight:700;">Saved</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- LIVE AUTO-UPDATING PASSAGE BAR RIGHT IN THE HEADER -->
                <div class="lf-diag-passage-bar" style="display:flex;align-items:center;gap:5px;padding:3px 6px;border-radius:12px;border:1.5px solid var(--lf-studio-border,rgba(99,102,241,0.32));background:rgba(99,102,241,0.06);flex:1 1 300px;min-width:280px;max-width:440px;box-sizing:border-box;overflow:hidden;">
                    <i class="fa-solid fa-book-bible text-[12px]" style="color:var(--lf-studio-accent,#4f46e5);margin-left:4px;flex-shrink:0;"></i>
                    <input type="text" id="lfDiagTopPassageInput" class="lf-sm-input" style="flex:1 1 110px;width:0;min-width:92px;height:28px;border:none;background:transparent;padding:0 4px;font-size:12.5px;font-weight:700;box-shadow:none;" value="${escapeHtml(d.passageRef)}" placeholder="Passage (e.g. Rom 1:1-7)" title="Type any Scripture passage — phrase chips update automatically!">
                    <span id="lfDiagAutoLoadBadge" style="width:15px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${d.verses.length ? '<i class="fa-solid fa-circle-check text-[11px]" style="color:#10b981;"></i>' : ''}</span>
                    <select id="lfDiagTransSelect" class="lf-sm-select" style="flex:0 0 auto;width:72px;min-width:64px;max-width:86px;height:26px;padding:0 5px;font-size:11px;font-weight:800;border-radius:8px;" title="Switch Bible translation or choose Paste Own Version">${transOptions}</select>
                    <button type="button" id="lfDiagTopLoadBtn" class="lf-sm-btn primary" style="flex-shrink:0;height:26px;padding:0 9px;font-size:11px;border-radius:8px;" title="Update Passage Chips immediately (also updates automatically as you type)">Go</button>
                    <button type="button" id="lfDiagTopPasteBtn" class="lf-sm-btn" style="flex-shrink:0;height:26px;padding:0 8px;font-size:11px;border-radius:8px;" title="Paste any translation (ESV, NIV, NASB, EHV, CSB, etc.) and convert it into diagram chips">
                        <i class="fa-solid fa-paste text-[10px]" style="color:var(--lf-studio-accent,#4f46e5);"></i><span>Paste</span>
                    </button>
                </div>

                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;">
                    <select id="lfDiagDocSelect" class="lf-sm-select" style="width:auto;min-width:140px;max-width:210px;height:32px;padding:0 8px;font-weight:700;text-overflow:ellipsis;" title="Switch between saved Diagrams">${docOptions}</select>
                    <button type="button" id="lfDiagSaveBtn" class="lf-sm-btn emerald" title="Save this diagram now (Ctrl/Cmd+S)">
                        <i class="fa-solid fa-floppy-disk text-[11px]"></i><span>Save</span>
                    </button>
                    <button type="button" id="lfDiagRenameBtn" class="lf-sm-btn" title="Rename this diagram">
                        <i class="fa-solid fa-pen text-[10px]"></i><span>Rename</span>
                    </button>
                    <button type="button" id="lfDiagNewBtn" class="lf-sm-btn primary" title="Start a new blank diagram">
                        <i class="fa-solid fa-plus text-[10px]"></i><span>New Diagram</span>
                    </button>
                    <button type="button" id="lfDiagSendNotesBtn" class="lf-sm-btn" title="Send this SVG diagram &amp; notes to LexFlow Master Notes">
                        <i class="fa-solid fa-book-open text-[10px]"></i><span>To Notes</span>
                    </button>
                    <button type="button" id="lfDiagDeleteBtn" class="lf-sm-btn danger" title="Delete this saved diagram">
                        <i class="fa-solid fa-trash text-[10px]"></i><span>Delete</span>
                    </button>
                </div>
            </div>

            <div class="lf-diag-standalone-body">
                <div class="lf-diag-shell">
                    <!-- LEFT COLLAPSIBLE SIDEBAR: PASSAGE LOADER & PHRASE CHIPS -->
                    <aside class="lf-diag-left-panel ${diagLeftPanelOpen ? '' : 'collapsed'}" id="lfDiagLeftPanel">
                        <div class="lf-diag-panel-hdr">
                            <div style="font-weight:800;font-size:12px;display:flex;align-items:center;gap:6px;">
                                <i class="fa-solid fa-align-left" style="color:var(--lf-studio-accent);"></i>
                                <span>Passage Chips</span>
                            </div>
                            <button type="button" id="lfDiagHideLeftBtn" class="lf-sm-btn" style="height:24px;padding:0 7px;font-size:10.5px;" title="Collapse Passage Panel">‹ Hide</button>
                        </div>
                        <div style="padding:7px 9px;border-bottom:1px solid var(--lf-studio-border);display:flex;flex-direction:column;gap:6px;background:rgba(148,163,184,0.05);flex-shrink:0;">
                            <div style="display:flex;align-items:center;gap:4px;">
                                <input type="text" id="lfDiagPassageInput" class="lf-sm-input" style="height:28px;padding:0 7px;font-size:11.5px;font-weight:700;" value="${escapeHtml(d.passageRef)}" placeholder="e.g. Hebrews 1:1-4">
                                <button type="button" id="lfDiagLoadPassageBtn" class="lf-sm-btn primary" style="height:28px;padding:0 8px;font-size:11px;" title="Load passage verses into chips">Load</button>
                            </div>
                            <button type="button" id="lfDiagPastePassageBtn" class="lf-sm-btn" style="width:100%;height:27px;padding:0 8px;font-size:11px;border-style:dashed;" title="Paste text from ESV, NIV, NASB, EHV, CSB, or any version and convert it into chips">
                                <i class="fa-solid fa-paste text-[10px]" style="color:var(--lf-studio-accent,#4f46e5);"></i><span>Paste Own Version → Chips</span>
                            </button>
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
                                <span style="font-size:10px;font-weight:800;text-transform:uppercase;color:var(--lf-studio-muted);">View:</span>
                                <div style="display:inline-flex;gap:3px;">
                                    <button type="button" data-chip-gran="phrases" class="lf-style-btn ${diagChipGranularity === 'phrases' ? 'active' : ''}" style="padding:2px 7px;font-size:10.5px;">Phrases</button>
                                    <button type="button" data-chip-gran="words" class="lf-style-btn ${diagChipGranularity === 'words' ? 'active' : ''}" style="padding:2px 7px;font-size:10.5px;">Words</button>
                                </div>
                            </div>
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
                                <span style="font-size:10px;font-weight:800;text-transform:uppercase;color:var(--lf-studio-muted);">On Click:</span>
                                <div style="display:inline-flex;gap:3px;flex-wrap:wrap;justify-content:flex-end;">
                                    <button type="button" data-chip-drop="subshelf" class="lf-style-btn ${diagChipDropType === 'subshelf' ? 'active' : ''}" style="padding:2px 6px;font-size:10.5px;" title="Click creates a new L-Shelf (or fills blank selected line)">L-Shelf</button>
                                    <button type="button" data-chip-drop="baseline" class="lf-style-btn ${diagChipDropType === 'baseline' ? 'active' : ''}" style="padding:2px 6px;font-size:10.5px;" title="Click creates a new Baseline (or fills blank selected line)">Baseline</button>
                                    <button type="button" data-chip-drop="append" class="lf-style-btn ${diagChipDropType === 'append' ? 'active' : ''}" style="padding:2px 6px;font-size:10.5px;" title="Click appends words directly onto the currently selected line without replacing">+ Append</button>
                                </div>
                            </div>
                            <div id="lfDiagChipModeControls" style="display:flex;flex-direction:column;gap:5px;">
                                ${renderChipModeControlsHtml()}
                            </div>
                        </div>
                        <div id="lfDiagMultiWordTray" class="lf-diag-multi-tray ${(diagChipGranularity === 'words' && diagSelectedWordKeys.size > 0) ? 'open' : ''}">
                            ${renderMultiWordTrayHtml(d)}
                        </div>
                        <div class="lf-diag-passage-list ${(diagChipGranularity === 'phrases' && (diagChipModHeld || diagChipSplitMode)) ? 'split-mode' : ''}" id="lfDiagPassageList">
                            ${renderPassageSidebarContentHtml(d)}
                        </div>
                    </aside>

                    <!-- CENTER: FULL-WIDTH REED-KELLOGG DIAGRAM CANVAS -->
                    <div class="lf-diag-stage-shell">
                        <div class="lf-diag-toolbar">
                            <button type="button" id="lfDiagToggleLeftBtn" class="lf-sm-btn ${diagLeftPanelOpen ? 'primary' : ''}" style="height:28px;padding:0 9px;font-size:11px;" title="Show or hide full Passage Phrase Chips panel">
                                <i class="fa-solid fa-align-left text-[10px]"></i><span>Passage</span>
                            </button>
                            <span style="width:1px;height:18px;background:var(--lf-studio-border);margin:0 2px;"></span>
                            ${palette.map((p) => `
                                <button type="button" class="lf-sm-btn" style="height:28px;padding:0 8px;font-size:11px;" data-add-shape="${p.type}" title="Add blank ${p.label} shape">
                                    <i class="fa-solid ${p.icon} text-[10px]" style="color:var(--lf-studio-accent);"></i>
                                    <span>${p.label}</span>
                                </button>
                            `).join('')}
                            <span style="flex:1;"></span>
                            <div class="lf-diag-zoom-pill" title="Zoom diagram canvas (50%–150%)">
                                <button type="button" id="lfDiagZoomOutBtn" title="Zoom out">−</button>
                                <button type="button" id="lfDiagZoomResetBtn" title="Reset zoom to 100%">${Math.round((d.diagram.zoom || 1) * 100)}%</button>
                                <button type="button" id="lfDiagZoomInBtn" title="Zoom in">+</button>
                            </div>
                            <button type="button" id="lfDiagExpandSpaceBtn" class="lf-sm-btn" style="height:28px;padding:0 8px;font-size:11px;" title="Add +640px more room right &amp; down (canvas also grows automatically as you drag near edges)"><i class="fa-solid fa-expand text-[10px]" style="color:var(--lf-studio-accent);"></i><span>+ Space</span></button>
                            <button type="button" id="lfDiagTrimSpaceBtn" class="lf-sm-btn" style="height:28px;padding:0 8px;font-size:11px;" title="Trim unused blank canvas margin back to fit your diagram">Trim</button>
                            <button type="button" id="lfDiagThemeBtn" class="lf-sm-btn" style="height:28px;font-size:11px;" title="Toggle Classic Dark Diagram vs Light Paper">${isDark ? '☾ Dark' : '☀ Light'}</button>
                            <button type="button" id="lfDiagSnapBtn" class="lf-sm-btn ${d.diagram.snapToGrid ? 'primary' : ''}" style="height:28px;font-size:11px;" title="Snap shapes to 16px grid">Grid</button>
                            <button type="button" id="lfDiagUndoBtn" class="lf-sm-btn" style="height:28px;font-size:11px;" ${diagUndoStack.length ? '' : 'disabled'} title="Undo"><i class="fa-solid fa-rotate-left"></i></button>
                            <button type="button" id="lfDiagDemoBtn" class="lf-sm-btn" style="height:28px;font-size:11px;" title="Load Hebrews 1:1–4 Example Diagram">Heb 1 Demo</button>
                            <button type="button" id="lfDiagExportPngBtn" class="lf-sm-btn" style="height:28px;font-size:11px;" title="Export Diagram as PNG Image"><i class="fa-solid fa-image"></i><span>PNG</span></button>
                            <button type="button" id="lfDiagClearBtn" class="lf-sm-btn danger" style="height:28px;font-size:11px;">Clear</button>
                            <span style="width:1px;height:18px;background:var(--lf-studio-border);margin:0 2px;"></span>
                            <button type="button" id="lfDiagToggleRightBtn" class="lf-sm-btn ${diagRightPanelOpen ? 'primary' : ''}" style="height:28px;padding:0 10px;font-size:11px;" title="Show or hide optional Syntax Notes sidebar">
                                <span class="lf-diag-status-dot" style="background:${hasNotes ? '#10b981' : '#94a3b8'};"></span>
                                <i class="fa-solid fa-note-sticky text-[10px]"></i>
                                <span>Syntax Notes</span>
                            </button>
                        </div>

                        <div id="lfDiagScroll" class="lf-diag-canvas-scroll ${isDark ? 'theme-dark' : 'theme-light'}">
                            ${renderDiagramSvgMarkup(d, false)}
                        </div>

                        <div id="lfDiagInspector" class="lf-diag-inspector">
                            ${renderDiagramInspectorHtml(d)}
                        </div>
                    </div>

                    <!-- RIGHT COLLAPSIBLE SIDEBAR: OPTIONAL SYNTAX NOTES -->
                    <aside class="lf-diag-right-drawer ${diagRightPanelOpen ? '' : 'collapsed'}" id="lfDiagRightDrawer">
                        <div class="lf-diag-panel-hdr">
                            <div style="font-weight:800;font-size:13px;display:flex;align-items:center;gap:6px;">
                                <i class="fa-solid fa-note-sticky" style="color:#f59e0b;"></i>
                                <span>Syntax Notes</span>
                            </div>
                            <button type="button" id="lfDiagHideRightBtn" class="lf-sm-btn" style="height:24px;padding:0 8px;font-size:10.5px;" title="Collapse sidebar for full canvas width">Hide ›</button>
                        </div>
                        <div class="lf-diag-right-body">
                            <div style="font-size:11.5px;color:var(--lf-studio-muted);line-height:1.45;">
                                Capture clause observations, main verbs, prepositional relationships, or Greek/Hebrew syntax notes for <strong>${escapeHtml(d.title || d.passageRef || 'this diagram')}</strong>.
                            </div>
                            <textarea id="lfDiagNotesTextarea" class="lf-sm-textarea" style="flex:1;min-height:280px;font-size:13px;" placeholder="e.g. Main clause: 'God spoke ... he has spoken'. Three parallel descriptions of the Son in v.3...">${escapeHtml(d.notes || '')}</textarea>
                        </div>
                    </aside>
                </div>
            </div>
        `;

        bindDiagramStudioEvents(ov, d);
    }

    function renderStep3InterpretationHtml(s) {
        const filledRings = CONTEXT_RINGS
            .map((r) => ({ meta: r, text: String((s.context.rings || {})[r.id] || '').trim() }))
            .filter((x) => x.text.length > 0);

        return `
            <div class="lf-sm-grid-2">
                <!-- LEFT: Marked Passage Reference + Context Snapshot + Optional Diagram Tab Link -->
                <div style="display:flex;flex-direction:column;gap:12px;">
                    <div class="lf-sm-card">
                        <div class="lf-sm-label" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                            <span><i class="fa-solid fa-highlighter mr-1"></i>Your Observed Passage (${escapeHtml(s.passageRef || 'Passage')})</span>
                            <span style="font-family:monospace;opacity:0.75;">${escapeHtml(s.translation || 'BSB')}</span>
                        </div>
                        <div class="lf-obs-canvas" style="min-height:120px;font-size:17px;line-height:1.95;padding:12px 14px;pointer-events:none;">
                            ${renderObservationTokensHtml(s)}
                        </div>
                        ${(s.obsNotes.whoWhat || s.obsNotes.patterns || s.obsNotes.questions) ? `
                            <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--lf-studio-border);font-size:12px;line-height:1.5;display:flex;flex-direction:column;gap:5px;">
                                ${s.obsNotes.whoWhat ? `<div><strong>People &amp; Actions:</strong> ${escapeHtml(s.obsNotes.whoWhat)}</div>` : ''}
                                ${s.obsNotes.patterns ? `<div><strong>Patterns &amp; Hinges:</strong> ${escapeHtml(s.obsNotes.patterns)}</div>` : ''}
                                ${s.obsNotes.questions ? `<div><strong>Questions to Answer:</strong> ${escapeHtml(s.obsNotes.questions)}</div>` : ''}
                            </div>
                        ` : ''}
                    </div>

                    <div class="lf-sm-card" style="display:flex;flex-direction:column;gap:8px;">
                        <div class="lf-sm-label" style="margin:0;"><i class="fa-solid fa-bullseye mr-1"></i>Context Summary (${escapeHtml(s.context.genre || 'Epistle / Letter')})</div>
                        ${filledRings.length ? filledRings.map((fr) => `
                            <div style="padding:8px 10px;border-radius:10px;background:${hexToRgba(fr.meta.color, 0.08)};border-left:3px solid ${fr.meta.color};font-size:12px;line-height:1.45;">
                                <strong style="color:${fr.meta.color};">${escapeHtml(fr.meta.short)}:</strong> ${escapeHtml(fr.text)}
                            </div>
                        `).join('') : '<div style="font-size:12px;color:var(--lf-studio-muted);font-style:italic;">No context notes recorded yet.</div>'}
                    </div>

                    <div class="lf-sm-card" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:rgba(99,102,241,0.06);">
                        <div style="font-size:12px;line-height:1.4;">
                            <div style="font-weight:800;"><i class="fa-solid fa-sitemap mr-1" style="color:var(--lf-studio-accent);"></i>Want to Diagram the Syntax Visually?</div>
                            <div style="color:var(--lf-studio-muted);font-size:11.5px;">Diagramming lives in its own dedicated <strong>Diagram</strong> tab so you can map syntax anytime—even before starting a study.</div>
                        </div>
                        <button type="button" id="lfStudyOpenDiagramTabBtn" class="lf-sm-btn primary">
                            <i class="fa-solid fa-sitemap text-[10px]"></i><span>Open Diagram Tab</span>
                        </button>
                    </div>
                </div>

                <!-- RIGHT: Exegetical Interpretation Workbench -->
                <div class="lf-sm-card" style="display:flex;flex-direction:column;gap:12px;">
                    <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:7px;padding-bottom:8px;border-bottom:1px solid var(--lf-studio-border);">
                        <i class="fa-solid fa-lightbulb" style="color:#f59e0b;"></i>
                        <span>Exegetical Interpretation &amp; Synthesis</span>
                    </div>
                    <div>
                        <label class="lf-sm-label" for="lfInterpBigIdea">1. Main Point / Big Idea (Author’s Primary Message) *</label>
                        <textarea id="lfInterpBigIdea" class="lf-sm-textarea" style="min-height:95px;font-size:13.5px;" placeholder="In 1–2 clear sentences, what is the central point the biblical author is communicating in this passage?">${escapeHtml(s.interp.bigIdea)}</textarea>
                    </div>
                    <div>
                        <label class="lf-sm-label" for="lfInterpStructure">2. Structure &amp; Flow of Thought (Main Clauses &amp; Argument)</label>
                        <textarea id="lfInterpStructure" class="lf-sm-textarea" style="min-height:88px;font-size:13px;" placeholder="How do the main clauses, subordinate phrases, contrasts, and logical hinges build the author’s argument?">${escapeHtml(s.interp.structureFlow || '')}</textarea>
                    </div>
                    <div>
                        <label class="lf-sm-label" for="lfInterpWords">3. Key Word, Grammar &amp; Syntax Insights</label>
                        <textarea id="lfInterpWords" class="lf-sm-textarea" style="min-height:88px;font-size:13px;" placeholder="Note decisive Greek/Hebrew words, verb tenses, participles, OT quotations, or cross-references that unlock the meaning...">${escapeHtml(s.interp.wordInsights)}</textarea>
                    </div>
                    <div>
                        <label class="lf-sm-label" for="lfInterpPrinciple">4. Timeless Theological Principle (The Bridge Truth)</label>
                        <textarea id="lfInterpPrinciple" class="lf-sm-textarea" style="min-height:88px;font-size:13px;" placeholder="State the enduring theological truth about God, Christ, humanity, or salvation that carries across the bridge into Step 4...">${escapeHtml(s.interp.timelessPrinciple)}</textarea>
                    </div>
                </div>
            </div>
        `;
    }

    // In-place SVG content update (NEVER destroys the <svg> element so events & double-clicks never break!)
    function refreshDiagramSvgInPlace(s) {
        const svg = document.getElementById('lfStudyDiagSvg');
        if (!svg) return;
        const { maxX, maxY } = computeDiagramSvgSize(s);
        const z = s.diagram.zoom || 1;
        svg.setAttribute('width', String(Math.round(maxX * z)));
        svg.setAttribute('height', String(Math.round(maxY * z)));
        svg.setAttribute('viewBox', `0 0 ${maxX} ${maxY}`);
        svg.innerHTML = renderDiagramSvgInnerHtml(s, false);
        const szLbl = document.getElementById('lfDiagCanvasSizeLbl');
        if (szLbl) szLbl.textContent = `${maxX} × ${maxY} px`;
    }

    function bindChipModeControlsEvents(s) {
        const wrap = document.getElementById('lfDiagChipModeControls');
        if (!wrap) return;
        wrap.querySelector('#lfDiagSplitChipsBtn')?.addEventListener('click', () => {
            if (diagChipGranularity !== 'phrases') {
                diagChipGranularity = 'phrases';
                clearSelectedMultiWords();
                document.querySelectorAll('#lfDiagramModeOverlay [data-chip-gran]').forEach((x) => x.classList.toggle('active', x.dataset.chipGran === 'phrases'));
            }
            diagChipSplitMode = !diagChipSplitMode;
            syncPassageSplitModeVisual();
            if (diagChipSplitMode) {
                showStudyToast('Split Mode ON — click between any two words to split a chip, or click + to merge.', 'info');
            }
        });
        wrap.querySelector('#lfDiagResetChipsBtn')?.addEventListener('click', () => {
            if (diagChipGranularity !== 'phrases') {
                diagChipGranularity = 'phrases';
                clearSelectedMultiWords();
                document.querySelectorAll('#lfDiagramModeOverlay [data-chip-gran]').forEach((x) => x.classList.toggle('active', x.dataset.chipGran === 'phrases'));
            }
            resetPassagePhraseChips(s);
        });
        wrap.querySelector('#lfDiagMultiWordsBtn')?.addEventListener('click', () => {
            diagWordMultiMode = !diagWordMultiMode;
            syncPassageSplitModeVisual();
            if (diagWordMultiMode) {
                showStudyToast('Multi-Select ON — tap words to combine them, then click Add to Line or drag them onto a line!', 'info');
            }
        });
        wrap.querySelector('#lfDiagClearWordSelBtn')?.addEventListener('click', () => {
            clearSelectedMultiWords();
            refreshPassageChipsInPlace(s);
        });
    }

    function placeTextOnSelectedOrNewNode(s, txt, forceMode = null) {
        const cleanTxt = String(txt || '').trim();
        if (!cleanTxt) return;
        closeInlineCanvasEditor(true, s);
        const mode = forceMode || diagChipDropType; // 'subshelf' | 'baseline' | 'append'

        const selRaw = (selectedDiagramNodeIds.size === 1 && selectedDiagramNodeId)
            ? (s.diagram.nodes || []).find((x) => x.id === selectedDiagramNodeId && !x.locked)
            : null;

        if (selRaw && mode !== 'new_subshelf' && mode !== 'new_baseline') {
            const selNode = normalizeDiagramNode(selRaw);
            const forceAppend = (mode === 'append');

            if (selNode.type === 'compound') {
                if (isConjunctionChipText(cleanTxt) && !String(selNode.label || '').trim()) {
                    pushDiagUndo(s);
                    appendSlotTextValue(selNode, 'label', cleanTxt);
                    saveAllDiagrams();
                    updateDiagramSvgAndInspector(s);
                    showStudyToast(`Snapped "${cleanTxt}" onto dashed conjunction line.`, 'ok');
                    return;
                }
                const emptyIdx = selNode.branches.findIndex((b) => !String(b || '').trim());
                if (forceAppend) {
                    const targetIdx = Math.max(0, Math.min(selectedDiagramBranchIdx, selNode.branches.length - 1));
                    pushDiagUndo(s);
                    const combined = appendSlotTextValue(selNode, `b${targetIdx}`, cleanTxt);
                    saveAllDiagrams();
                    updateDiagramSvgAndInspector(s);
                    showStudyToast(`Added "${cleanTxt}" → "${combined}"`, 'ok');
                    return;
                }
                if (emptyIdx >= 0) {
                    pushDiagUndo(s);
                    appendSlotTextValue(selNode, `b${emptyIdx}`, cleanTxt);
                    selectedDiagramBranchIdx = emptyIdx;
                    saveAllDiagrams();
                    updateDiagramSvgAndInspector(s);
                    return;
                }
            } else if (selNode.type === 'vdrop' || selNode.type === 'hdash' || selNode.type === 'diag') {
                if (forceAppend || !String(selNode.label || '').trim()) {
                    pushDiagUndo(s);
                    const combined = appendSlotTextValue(selNode, 'label', cleanTxt);
                    saveAllDiagrams();
                    updateDiagramSvgAndInspector(s);
                    if (forceAppend) showStudyToast(`Added "${cleanTxt}" → "${combined}"`, 'ok');
                    return;
                }
            } else if (selNode.type === 'baseline' || selNode.type === 'subshelf' || selNode.type === 'oval' || selNode.type === 'note') {
                if (forceAppend || !String(selNode.text || '').trim()) {
                    pushDiagUndo(s);
                    const combined = appendSlotTextValue(selNode, 'text', cleanTxt);
                    saveAllDiagrams();
                    updateDiagramSvgAndInspector(s);
                    if (forceAppend) showStudyToast(`Added "${cleanTxt}" → "${combined}"`, 'ok');
                    return;
                }
            }
        }

        // Otherwise create a new line cleanly inside the visible canvas (auto-expanding if needed)
        const pos = getSmartVisibleDropPos(s);
        const isLight = s.diagram.canvasTheme === 'light';
        const dropType = (mode === 'baseline' || mode === 'new_baseline') ? 'baseline' : 'subshelf';
        pushDiagUndo(s);
        const node = makeDefaultDiagramNode(dropType, cleanTxt, pos.x, pos.y, isLight);
        node.w = Math.max(144, Math.min(760, cleanTxt.length * 9 + 30));
        s.diagram.nodes.push(node);
        const nb = getDiagramNodeBounds(node);
        ensureDiagramCanvasRoom(s, nb.x2, nb.y2);
        setSingleDiagramSelection(node.id);
        saveAllDiagrams();
        updateDiagramSvgAndInspector(s);
    }

    function refreshMultiWordTrayInPlace(s) {
        const tray = document.getElementById('lfDiagMultiWordTray');
        if (!tray) return;
        const info = getSelectedMultiWordInfo(s);
        const show = diagChipGranularity === 'words' && info.count > 0;
        tray.classList.toggle('open', show);
        tray.innerHTML = show ? renderMultiWordTrayHtml(s) : '';
        syncPassageSplitModeVisual();
        if (!show) return;

        const preview = tray.querySelector('#lfDiagMultiPreviewDrag');
        if (preview) {
            preview.addEventListener('dragstart', (e) => {
                const curInfo = getSelectedMultiWordInfo(s);
                if (!curInfo.phrase) { e.preventDefault(); return; }
                if (e.dataTransfer) {
                    e.dataTransfer.setData('text/plain', curInfo.phrase);
                    e.dataTransfer.setData('application/x-lf-multiword', '1');
                    e.dataTransfer.effectAllowed = 'copy';
                }
            });
        }
        tray.querySelector('#lfDiagMultiTrayClear')?.addEventListener('click', () => {
            clearSelectedMultiWords();
            refreshPassageChipsInPlace(s);
        });
        tray.querySelector('#lfDiagMultiAddLineBtn')?.addEventListener('click', () => {
            const curInfo = getSelectedMultiWordInfo(s);
            if (!curInfo.phrase) return;
            clearSelectedMultiWords();
            placeTextOnSelectedOrNewNode(s, curInfo.phrase, 'append');
        });
        tray.querySelector('#lfDiagMultiNewShelfBtn')?.addEventListener('click', () => {
            const curInfo = getSelectedMultiWordInfo(s);
            if (!curInfo.phrase) return;
            clearSelectedMultiWords();
            placeTextOnSelectedOrNewNode(s, curInfo.phrase, 'new_subshelf');
        });
        tray.querySelector('#lfDiagMultiNewBaseBtn')?.addEventListener('click', () => {
            const curInfo = getSelectedMultiWordInfo(s);
            if (!curInfo.phrase) return;
            clearSelectedMultiWords();
            placeTextOnSelectedOrNewNode(s, curInfo.phrase, 'new_baseline');
        });
    }

    function refreshPassageChipsInPlace(s) {
        const ctrlWrap = document.getElementById('lfDiagChipModeControls');
        if (ctrlWrap) {
            ctrlWrap.innerHTML = renderChipModeControlsHtml();
            bindChipModeControlsEvents(s);
        }
        const list = document.getElementById('lfDiagPassageList');
        if (!list) return;
        const st = list.scrollTop;
        list.innerHTML = renderPassageSidebarContentHtml(s);
        list.scrollTop = st;
        refreshMultiWordTrayInPlace(s);
        syncPassageSplitModeVisual();
        bindPassageChipEvents(list, s);
    }

    function updateDiagramSvgAndInspector(s) {
        refreshDiagramSvgInPlace(s);
        const insp = document.getElementById('lfDiagInspector');
        if (insp) {
            insp.innerHTML = renderDiagramInspectorHtml(s);
            bindInspectorEvents(insp, s);
        }
        refreshPassageChipsInPlace(s);
    }

    function closeInlineCanvasEditor(commit = true, s = null) {
        const inp = document.getElementById('lfDiagInlineEditor');
        if (!inp) { diagInlineEditState = null; return; }
        const st = diagInlineEditState;
        diagInlineEditState = null;
        const val = inp.value;
        inp.remove();

        if (commit && st) {
            const doc = s || getActiveDiagramDoc();
            const raw = (doc.diagram.nodes || []).find((x) => x.id === st.nodeId);
            if (raw) {
                const n = normalizeDiagramNode(raw);
                applySlotTextValue(n, st.slot, val);
                saveAllDiagrams();
                updateDiagramSvgAndInspector(doc);
            }
        }
    }

    function getSlotTextValue(n, slot) {
        if (!n) return '';
        if (n.type === 'compound') {
            if (slot === 'label') return String(n.label || '');
            const bi = Math.max(0, Math.min((n.branches || []).length - 1, parseInt(String(slot || 'b0').replace('b', ''), 10) || 0));
            return String((n.branches || [])[bi] || '');
        }
        if (slot === 'label' || n.type === 'vdrop' || n.type === 'hdash' || n.type === 'diag') {
            return String(n.label || '');
        }
        return String(n.text || '');
    }

    function applySlotTextValue(n, slot, val) {
        const text = String(val || '');
        if (n.type === 'compound') {
            if (slot === 'label') {
                n.label = text;
            } else {
                const bi = Math.max(0, Math.min((n.branches || []).length - 1, parseInt(String(slot || 'b0').replace('b', ''), 10) || 0));
                n.branches[bi] = text;
                // Auto-widen compound shelf if text is longer
                const maxLen = Math.max(...n.branches.map((b) => String(b || '').length));
                const neededW = Math.max(224, maxLen * 9 + 128);
                if (neededW > (n.w || 224)) n.w = Math.min(760, neededW);
            }
        } else if (slot === 'label' || n.type === 'vdrop' || n.type === 'hdash' || n.type === 'diag') {
            n.label = text;
            if (n.type === 'hdash' && text.length > 0) {
                const neededW = Math.max(100, text.length * 9 + 24);
                if (neededW > (n.w || 100)) n.w = Math.min(540, neededW);
            }
        } else {
            n.text = text;
            if ((n.type === 'baseline' || n.type === 'subshelf') && text.length > 0) {
                const neededW = Math.max(144, text.length * 9 + 30);
                if (neededW > (n.w || 160)) n.w = Math.min(760, neededW);
            } else if (n.type === 'oval' && text.length > 0) {
                const neededW = Math.max(132, text.length * 9 + 44);
                if (neededW > (n.w || 132)) n.w = Math.min(640, neededW);
            } else if (n.type === 'note' && text.length > 0) {
                const dispLen = formatDiagramNoteDisplayText(text, n.wrapStyle).length;
                const neededW = Math.max(96, dispLen * 9 + 22);
                n.w = Math.min(680, neededW);
            }
        }
    }

    function appendSlotTextValue(n, slot, incoming) {
        const addTxt = String(incoming || '').trim();
        if (!addTxt) return getSlotTextValue(n, slot);
        const existing = getSlotTextValue(n, slot).trim();
        const combined = existing ? `${existing} ${addTxt}` : addTxt;
        applySlotTextValue(n, slot, combined);
        return combined;
    }

    function openInlineCanvasEditor(s, nodeId, slot = null) {
        closeInlineCanvasEditor(true, s);
        const scroller = document.getElementById('lfDiagScroll');
        const raw = (s.diagram.nodes || []).find((x) => x.id === nodeId);
        if (!scroller || !raw) return;
        const n = normalizeDiagramNode(raw);
        const effectiveSlot = slot || (n.type === 'compound' ? 'b0' : ((n.type === 'vdrop' || n.type === 'hdash' || n.type === 'diag') ? 'label' : 'text'));
        const anchor = getInlineEditAnchor(n, effectiveSlot);
        if (!anchor) return;

        diagInlineEditState = { nodeId: n.id, slot: effectiveSlot };
        const z = s.diagram.zoom || 1;
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.id = 'lfDiagInlineEditor';
        inp.className = 'lf-diag-inline-input';
        inp.value = anchor.value;
        inp.placeholder = anchor.placeholder;
        inp.style.left = `${Math.max(4, Math.round(anchor.x * z))}px`;
        inp.style.top = `${Math.max(4, Math.round(anchor.y * z))}px`;
        inp.style.width = `${Math.round(Math.max(150, anchor.w * z))}px`;
        scroller.appendChild(inp);

        inp.addEventListener('pointerdown', (e) => e.stopPropagation());
        inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                closeInlineCanvasEditor(true, s);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                closeInlineCanvasEditor(false, s);
            } else if (e.key === 'Tab' && n.type === 'compound') {
                e.preventDefault();
                const curIdx = parseInt(String(effectiveSlot).replace('b', ''), 10) || 0;
                const nextIdx = (curIdx + 1) % n.branches.length;
                closeInlineCanvasEditor(true, s);
                openInlineCanvasEditor(s, n.id, `b${nextIdx}`);
            }
        });
        inp.addEventListener('blur', () => {
            if (diagInlineEditState && diagInlineEditState.nodeId === n.id) {
                closeInlineCanvasEditor(true, s);
            }
        });

        setTimeout(() => { inp.focus(); inp.select(); }, 10);
    }

    function bindInspectorEvents(insp, s) {
        const sel = getSelectedDiagramNodes(s);
        if (!sel.length) {
            insp.querySelector('#lfDiagShiftDownBtn')?.addEventListener('click', () => shiftDiagramMargin(s, 0, 240));
            insp.querySelector('#lfDiagShiftRightBtn')?.addEventListener('click', () => shiftDiagramMargin(s, 240, 0));
            return;
        }

        // Shared Group / Lock / Color / Duplicate / Delete buttons (work for single OR multi-selection!)
        insp.querySelector('#lfDnGroupBtn')?.addEventListener('click', () => groupSelectedDiagramNodes(s));
        insp.querySelector('#lfDnUngroupBtn')?.addEventListener('click', () => ungroupSelectedDiagramNodes(s));
        insp.querySelector('#lfDnLockBtn')?.addEventListener('click', () => setLockOnSelectedDiagramNodes(s, true));
        insp.querySelector('#lfDnUnlockBtn')?.addEventListener('click', () => setLockOnSelectedDiagramNodes(s, false));
        insp.querySelector('#lfDnAlignLeftBtn')?.addEventListener('click', () => alignSelectedDiagramNodesLeft(s));
        insp.querySelector('#lfDnFlipCompoundBtn')?.addEventListener('click', () => {
            const comps = sel.filter((item) => item.type === 'compound' && !item.locked);
            if (!comps.length) return;
            pushDiagUndo(s);
            comps.forEach((item) => { item.flipped = !item.flipped; });
            saveAllDiagrams();
            updateDiagramSvgAndInspector(s);
        });
        insp.querySelector('#lfDnDupBtn')?.addEventListener('click', () => duplicateSelectedDiagramNodes(s));
        insp.querySelector('#lfDnDelBtn')?.addEventListener('click', () => deleteSelectedDiagramNodes(s));

        insp.querySelectorAll('[data-dn-color]').forEach((b) => {
            b.addEventListener('click', () => {
                pushDiagUndo(s);
                sel.forEach((item) => { item.color = b.dataset.dnColor; });
                saveAllDiagrams();
                updateDiagramSvgAndInspector(s);
            });
        });

        insp.querySelectorAll('[data-dn-wrap]').forEach((b) => {
            b.addEventListener('click', () => {
                const wrap = b.dataset.dnWrap;
                if (wrap !== 'brackets' && wrap !== 'parens' && wrap !== 'none') return;
                pushDiagUndo(s);
                setPreferredDiagramNoteWrap(wrap);
                sel.forEach((item) => {
                    if (item.type === 'note' && !item.locked) {
                        item.wrapStyle = wrap;
                        const dispLen = formatDiagramNoteDisplayText(item.text, wrap).length;
                        if (dispLen > 0) item.w = Math.min(680, Math.max(96, dispLen * 9 + 22));
                    }
                });
                saveAllDiagrams();
                updateDiagramSvgAndInspector(s);
            });
        });

        if (sel.length !== 1) return;
        const n = sel[0];

        const wireText = (id, slot) => {
            const el = insp.querySelector('#' + id);
            if (!el) return;
            el.addEventListener('input', () => {
                applySlotTextValue(n, slot, el.value);
                saveAllDiagrams();
                refreshDiagramSvgInPlace(s);
                refreshPassageChipsInPlace(s);
            });
        };
        wireText('lfDnText1', 'text');
        wireText('lfDnLabel', 'label');

        insp.querySelectorAll('[data-dn-branch-inp]').forEach((el) => {
            const bi = parseInt(el.dataset.dnBranchInp, 10) || 0;
            el.addEventListener('focus', () => { selectedDiagramBranchIdx = bi; });
            el.addEventListener('input', () => {
                applySlotTextValue(n, `b${bi}`, el.value);
                saveAllDiagrams();
                refreshDiagramSvgInPlace(s);
                refreshPassageChipsInPlace(s);
            });
        });

        insp.querySelector('#lfDnAddBranchBtn')?.addEventListener('click', () => {
            if (n.locked) return;
            pushDiagUndo(s);
            n.branches.push('');
            n.h = Math.max(n.h || 96, (n.branches.length - 1) * 52);
            selectedDiagramBranchIdx = n.branches.length - 1;
            saveAllDiagrams();
            updateDiagramSvgAndInspector(s);
            openInlineCanvasEditor(s, n.id, `b${n.branches.length - 1}`);
        });

        insp.querySelector('#lfDnRemBranchBtn')?.addEventListener('click', () => {
            if (n.locked || !Array.isArray(n.branches) || n.branches.length <= 2) return;
            pushDiagUndo(s);
            n.branches.pop();
            n.h = Math.max((n.branches.length - 1) * 48, (n.h || 96) - 48);
            selectedDiagramBranchIdx = Math.min(selectedDiagramBranchIdx, n.branches.length - 1);
            saveAllDiagrams();
            updateDiagramSvgAndInspector(s);
        });

        insp.querySelector('#lfDnCompoundStyleSel')?.addEventListener('change', (e) => {
            if (n.locked) return;
            pushDiagUndo(s);
            n.compoundStyle = e.target.value;
            if (n.compoundStyle === 'closed' && n.w < 272) n.w = 272;
            saveAllDiagrams();
            updateDiagramSvgAndInspector(s);
        });

        insp.querySelector('#lfDnStemCompoundBtn')?.addEventListener('click', () => {
            if (n.locked) return;
            pushDiagUndo(s);
            if (n.compoundStyle === 'closed') {
                const order = ['both', 'right', 'left', 'none'];
                const curIdx = order.indexOf(n.stemMode || 'both');
                n.stemMode = order[(curIdx + 1) % order.length];
            } else {
                n.stemMode = (n.stemMode === 'none') ? 'both' : 'none';
            }
            saveAllDiagrams();
            updateDiagramSvgAndInspector(s);
        });

        insp.querySelector('#lfDnConvertCompoundBtn')?.addEventListener('click', () => {
            if (n.locked) return;
            pushDiagUndo(s);
            const existingText = n.text || '';
            n.type = 'compound';
            n.compoundStyle = 'open';
            n.branches = [existingText, ''];
            n.label = '';
            n.w = Math.max(240, (n.w || 180) + 64);
            n.h = 88;
            selectedDiagramBranchIdx = 1;
            saveAllDiagrams();
            updateDiagramSvgAndInspector(s);
            openInlineCanvasEditor(s, n.id, 'b1');
        });

        insp.querySelector('#lfDnDashToggle')?.addEventListener('click', () => {
            if (n.locked) return;
            pushDiagUndo(s);
            n.dashed = !n.dashed;
            saveAllDiagrams();
            updateDiagramSvgAndInspector(s);
        });
    }

    function bindSvgPointerHandlers(scroller, s) {
        const svg = scroller.querySelector('#lfStudyDiagSvg');
        if (!svg || svg.dataset.lfBound === '1') return;
        svg.dataset.lfBound = '1';

        const snapVal = (v) => (s.diagram.snapToGrid ? Math.round(v / 16) * 16 : Math.round(v));
        const clientToSvg = (cx, cy) => {
            const r = svg.getBoundingClientRect();
            const z = s.diagram.zoom || 1;
            return { x: (cx - r.left) / z, y: (cy - r.top) / z };
        };

        svg.addEventListener('pointerdown', (e) => {
            closeInlineCanvasEditor(true, s);

            // 1. Direct click on a Group Padlock pill or single-shape Padlock badge
            const lockGrpBtn = e.target.closest('[data-dn-lock-group]');
            if (lockGrpBtn) {
                e.preventDefault();
                e.stopPropagation();
                toggleLockForGroupId(s, lockGrpBtn.getAttribute('data-dn-lock-group'));
                return;
            }
            const unlockSingleBtn = e.target.closest('[data-dn-unlock-node]');
            if (unlockSingleBtn) {
                e.preventDefault();
                e.stopPropagation();
                toggleLockForSingleNode(s, unlockSingleBtn.getAttribute('data-dn-unlock-node'));
                return;
            }

            const handle = e.target.closest('[data-dn-handle]');
            const slotEl = e.target.closest('[data-dn-slot]');
            const g = e.target.closest('[data-dn-id]');

            // Helper: gently scroll & auto-expand when pointer nears any edge of #lfDiagScroll
            const stepEdgeAutoScroll = (clientX, clientY, allowExpand) => {
                const sr = scroller.getBoundingClientRect();
                const edge = 56;
                let vx = 0, vy = 0;
                if (clientX > sr.right - edge) vx = Math.min(22, Math.max(6, Math.round((clientX - (sr.right - edge)) * 0.4)));
                else if (clientX < sr.left + edge && scroller.scrollLeft > 0) vx = -Math.min(22, Math.max(6, Math.round(((sr.left + edge) - clientX) * 0.4)));
                if (clientY > sr.bottom - edge) vy = Math.min(22, Math.max(6, Math.round((clientY - (sr.bottom - edge)) * 0.4)));
                else if (clientY < sr.top + edge && scroller.scrollTop > 0) vy = -Math.min(22, Math.max(6, Math.round(((sr.top + edge) - clientY) * 0.4)));

                if (!vx && !vy) return false;
                if (allowExpand) {
                    const curSize = computeDiagramSvgSize(s);
                    let grew = false;
                    if (vx > 0 && scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 90) {
                        s.diagram.canvasW = curSize.maxX + DIAG_EXPAND_CHUNK;
                        grew = true;
                    }
                    if (vy > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 90) {
                        s.diagram.canvasH = curSize.maxY + DIAG_EXPAND_CHUNK;
                        grew = true;
                    }
                    if (grew) refreshDiagramSvgInPlace(s);
                }
                const prevL = scroller.scrollLeft;
                const prevT = scroller.scrollTop;
                if (vx) scroller.scrollLeft += vx;
                if (vy) scroller.scrollTop += vy;
                return (scroller.scrollLeft !== prevL || scroller.scrollTop !== prevT);
            };

            // 2. EMPTY CANVAS CLICK/DRAG -> MARQUEE BOX SELECTION!
            if (!g) {
                e.preventDefault();
                const startPt = clientToSvg(e.clientX, e.clientY);
                const additive = Boolean(e.shiftKey);
                const baseIds = additive ? new Set(selectedDiagramNodeIds) : new Set();
                let didDragMarquee = false;
                let lastMX = e.clientX, lastMY = e.clientY;
                let marqueeRaf = 0;

                const updateMarqueeAt = (cx, cy) => {
                    const curPt = clientToSvg(cx, cy);
                    if (!didDragMarquee && (Math.abs(curPt.x - startPt.x) > 4 || Math.abs(curPt.y - startPt.y) > 4)) {
                        didDragMarquee = true;
                    }
                    if (!didDragMarquee) return;
                    diagMarqueeBox = { x1: startPt.x, y1: startPt.y, x2: curPt.x, y2: curPt.y };
                    const mx1 = Math.min(startPt.x, curPt.x);
                    const my1 = Math.min(startPt.y, curPt.y);
                    const mx2 = Math.max(startPt.x, curPt.x);
                    const my2 = Math.max(startPt.y, curPt.y);

                    const nextSel = new Set(baseIds);
                    (s.diagram.nodes || []).forEach((rawNode) => {
                        const b = getDiagramNodeBounds(rawNode);
                        const intersects = !(b.x2 < mx1 || b.x1 > mx2 || b.y2 < my1 || b.y1 > my2);
                        if (intersects) {
                            getNodeGroupMemberIds(s, rawNode).forEach((mid) => nextSel.add(mid));
                        }
                    });
                    selectedDiagramNodeIds = nextSel;
                    selectedDiagramNodeId = nextSel.size ? Array.from(nextSel)[0] : null;
                    refreshDiagramSvgInPlace(s);
                };

                const marqueeAutoTick = () => {
                    marqueeRaf = 0;
                    if (!didDragMarquee) return;
                    if (stepEdgeAutoScroll(lastMX, lastMY, false)) {
                        updateMarqueeAt(lastMX, lastMY);
                        marqueeRaf = requestAnimationFrame(marqueeAutoTick);
                    }
                };

                const onMarqueeMove = (ev) => {
                    lastMX = ev.clientX;
                    lastMY = ev.clientY;
                    updateMarqueeAt(lastMX, lastMY);
                    if (didDragMarquee && !marqueeRaf) {
                        marqueeRaf = requestAnimationFrame(marqueeAutoTick);
                    }
                };

                const onMarqueeUp = () => {
                    if (marqueeRaf) cancelAnimationFrame(marqueeRaf);
                    window.removeEventListener('pointermove', onMarqueeMove);
                    window.removeEventListener('pointerup', onMarqueeUp);
                    window.removeEventListener('pointercancel', onMarqueeUp);
                    diagMarqueeBox = null;
                    if (!didDragMarquee && !additive) {
                        clearDiagramSelection();
                    }
                    updateDiagramSvgAndInspector(s);
                };

                window.addEventListener('pointermove', onMarqueeMove);
                window.addEventListener('pointerup', onMarqueeUp);
                window.addEventListener('pointercancel', onMarqueeUp);
                return;
            }

            // 3. CLICK / DRAG ON A SHAPE (Supports Group Selection, Shift+Click Toggle, Multi-Drag & Lock Guard!)
            const id = g.getAttribute('data-dn-id');
            const raw = (s.diagram.nodes || []).find((x) => x.id === id);
            if (!raw) return;
            const node = normalizeDiagramNode(raw);
            const clickedSlot = slotEl ? slotEl.getAttribute('data-dn-slot') : null;
            if (clickedSlot && clickedSlot.startsWith('b')) {
                selectedDiagramBranchIdx = parseInt(clickedSlot.slice(1), 10) || 0;
            }

            e.preventDefault();
            e.stopPropagation();

            // Reliable manual double-click detection
            const now = Date.now();
            const isDoubleTap = !handle && !e.shiftKey && diagLastClickInfo.id === id && (now - diagLastClickInfo.ts) < 380;
            diagLastClickInfo = { id, slot: clickedSlot, ts: now };

            const groupMembers = e.altKey ? [id] : getNodeGroupMemberIds(s, node);

            if (e.shiftKey) {
                if (selectedDiagramNodeIds.has(id)) {
                    groupMembers.forEach((mid) => selectedDiagramNodeIds.delete(mid));
                    selectedDiagramNodeId = selectedDiagramNodeIds.size ? Array.from(selectedDiagramNodeIds)[0] : null;
                } else {
                    groupMembers.forEach((mid) => selectedDiagramNodeIds.add(mid));
                    selectedDiagramNodeId = id;
                }
                updateDiagramSvgAndInspector(s);
                return;
            }

            if (!selectedDiagramNodeIds.has(id)) {
                selectedDiagramNodeIds = new Set(groupMembers);
                selectedDiagramNodeId = id;
            } else {
                // Already in active selection — keep full multi-selection so dragging moves ALL selected shapes together!
                selectedDiagramNodeId = id;
            }
            updateDiagramSvgAndInspector(s);

            if (isDoubleTap) {
                diagLastClickInfo = { id: null, slot: null, ts: 0 };
                if (node.locked) {
                    showStudyToast('Locked — click Unlock in the bottom bar (or the 🔒 icon) to edit text.', 'warn');
                    return;
                }
                openInlineCanvasEditor(s, id, clickedSlot);
                return;
            }

            // Lock guard: prevent dragging or resizing locked shapes/groups
            if (node.locked) {
                let warned = false;
                const onLockedMove = (ev) => {
                    if (!warned && (Math.abs(ev.clientX - e.clientX) > 6 || Math.abs(ev.clientY - e.clientY) > 6)) {
                        warned = true;
                        showStudyToast('Locked — click Unlock (or the 🔒 badge) to move this group.', 'warn');
                    }
                };
                const onLockedUp = () => {
                    window.removeEventListener('pointermove', onLockedMove);
                    window.removeEventListener('pointerup', onLockedUp);
                    window.removeEventListener('pointercancel', onLockedUp);
                };
                window.addEventListener('pointermove', onLockedMove);
                window.addEventListener('pointerup', onLockedUp);
                window.addEventListener('pointercancel', onLockedUp);
                return;
            }

            pushDiagUndo(s);
            const z = s.diagram.zoom || 1;
            const moveTargets = handle
                ? [{ node, origX: node.x, origY: node.y }]
                : getSelectedDiagramNodes(s).filter((item) => !item.locked).map((item) => ({ node: item, origX: item.x, origY: item.y }));

            diagDragState = {
                node,
                moveTargets,
                mode: handle ? handle.getAttribute('data-dn-handle') : 'move',
                startClientX: e.clientX,
                startClientY: e.clientY,
                lastClientX: e.clientX,
                lastClientY: e.clientY,
                startScrollLeft: scroller.scrollLeft,
                startScrollTop: scroller.scrollTop,
                origX: node.x,
                origY: node.y,
                origW: node.w,
                origH: node.h,
                zoom: z,
                moved: false,
                rafId: 0
            };

            const applyDragAtPointer = (cx, cy) => {
                if (!diagDragState) return;
                const dx = ((cx - diagDragState.startClientX) + (scroller.scrollLeft - diagDragState.startScrollLeft)) / diagDragState.zoom;
                const dy = ((cy - diagDragState.startClientY) + (scroller.scrollTop - diagDragState.startScrollTop)) / diagDragState.zoom;
                if (Math.abs(dx) > 3 || Math.abs(dy) > 3) diagDragState.moved = true;
                if (!diagDragState.moved) return;

                const nd = diagDragState.node;
                let maxEdgeX = 0;
                let maxEdgeY = 0;
                if (diagDragState.mode === 'move') {
                    // Compute uniform snapped delta so every shape in a marquee/group keeps exact relative alignment!
                    let sdx = snapVal(diagDragState.origX + dx) - diagDragState.origX;
                    let sdy = snapVal(diagDragState.origY + dy) - diagDragState.origY;
                    diagDragState.moveTargets.forEach((it) => {
                        if (it.origX + sdx < 8) sdx = 8 - it.origX;
                        if (it.origY + sdy < 24) sdy = 24 - it.origY;
                    });
                    diagDragState.moveTargets.forEach((it) => {
                        it.node.x = Math.round(it.origX + sdx);
                        it.node.y = Math.round(it.origY + sdy);
                        const b = getDiagramNodeBounds(it.node);
                        if (b.x2 > maxEdgeX) maxEdgeX = b.x2;
                        if (b.y2 > maxEdgeY) maxEdgeY = b.y2;
                    });
                } else {
                    if (diagDragState.mode === 'w') {
                        nd.w = Math.max(36, snapVal(diagDragState.origW + dx));
                    } else if (diagDragState.mode === 'h') {
                        nd.h = Math.max(24, snapVal(diagDragState.origH + dy));
                    } else if (diagDragState.mode === 'wh') {
                        if (nd.type === 'diag') {
                            nd.w = snapVal(diagDragState.origW + dx);
                            nd.h = snapVal(diagDragState.origH + dy);
                        } else {
                            nd.w = Math.max(80, snapVal(diagDragState.origW + dx));
                            nd.h = Math.max(32, snapVal(diagDragState.origH + dy));
                        }
                    }
                    const b = getDiagramNodeBounds(nd);
                    maxEdgeX = b.x2;
                    maxEdgeY = b.y2;
                }
                ensureDiagramCanvasRoom(s, maxEdgeX, maxEdgeY);
                refreshDiagramSvgInPlace(s);
            };

            const dragEdgeScrollTick = () => {
                if (!diagDragState) return;
                diagDragState.rafId = 0;
                if (diagDragState.moved && stepEdgeAutoScroll(diagDragState.lastClientX, diagDragState.lastClientY, true)) {
                    applyDragAtPointer(diagDragState.lastClientX, diagDragState.lastClientY);
                    diagDragState.rafId = requestAnimationFrame(dragEdgeScrollTick);
                }
            };

            const onMove = (ev) => {
                if (!diagDragState) return;
                diagDragState.lastClientX = ev.clientX;
                diagDragState.lastClientY = ev.clientY;
                applyDragAtPointer(ev.clientX, ev.clientY);
                if (diagDragState.moved && !diagDragState.rafId) {
                    diagDragState.rafId = requestAnimationFrame(dragEdgeScrollTick);
                }
            };

            const onUp = () => {
                if (diagDragState && diagDragState.rafId) cancelAnimationFrame(diagDragState.rafId);
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                const didMove = diagDragState && diagDragState.moved;
                if (!didMove) {
                    diagUndoStack.pop();
                } else {
                    saveAllDiagrams();
                    refreshDiagramSvgInPlace(s);
                }
                diagDragState = null;
            };

            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onUp);
        });

        // Native dblclick fallback as well
        svg.addEventListener('dblclick', (e) => {
            if (e.target.closest('[data-dn-lock-group], [data-dn-unlock-node]')) return;
            const g = e.target.closest('[data-dn-id]');
            if (!g) return;
            const slotEl = e.target.closest('[data-dn-slot]');
            const id = g.getAttribute('data-dn-id');
            const node = (s.diagram.nodes || []).find((x) => x.id === id);
            if (node && node.locked) {
                showStudyToast('Locked — click Unlock in the bottom bar (or the 🔒 icon) to edit text.', 'warn');
                return;
            }
            if (!selectedDiagramNodeIds.has(id)) {
                setSingleDiagramSelection(id);
            } else {
                selectedDiagramNodeId = id;
            }
            updateDiagramSvgAndInspector(s);
            openInlineCanvasEditor(s, id, slotEl ? slotEl.getAttribute('data-dn-slot') : null);
        });

        // HTML5 Drag & Drop: Drag a phrase chip from the Left Passage Panel onto a shape OR empty canvas!
        scroller.addEventListener('dragover', (e) => {
            if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('text/plain')) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            scroller.classList.add('drag-over');
            // Gently scroll & auto-expand canvas while dragging a phrase chip near right/bottom edge
            const sr = scroller.getBoundingClientRect();
            const edge = 52;
            const curSize = computeDiagramSvgSize(s);
            let grew = false;
            if (e.clientX > sr.right - edge) {
                if (scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 80) {
                    s.diagram.canvasW = curSize.maxX + DIAG_EXPAND_CHUNK;
                    grew = true;
                }
                scroller.scrollLeft += 14;
            } else if (e.clientX < sr.left + edge && scroller.scrollLeft > 0) {
                scroller.scrollLeft -= 14;
            }
            if (e.clientY > sr.bottom - edge) {
                if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 80) {
                    s.diagram.canvasH = curSize.maxY + DIAG_EXPAND_CHUNK;
                    grew = true;
                }
                scroller.scrollTop += 14;
            } else if (e.clientY < sr.top + edge && scroller.scrollTop > 0) {
                scroller.scrollTop -= 14;
            }
            if (grew) refreshDiagramSvgInPlace(s);
        });
        scroller.addEventListener('dragleave', () => {
            scroller.classList.remove('drag-over');
        });
        scroller.addEventListener('drop', (e) => {
            scroller.classList.remove('drag-over');
            const phrase = (e.dataTransfer && e.dataTransfer.getData('text/plain') || '').trim();
            if (!phrase) return;
            const wasMultiWord = Boolean(e.dataTransfer && e.dataTransfer.getData('application/x-lf-multiword') === '1');
            e.preventDefault();

            const hitEl = document.elementFromPoint(e.clientX, e.clientY);
            const g = hitEl && hitEl.closest ? hitEl.closest('[data-dn-id]') : null;
            if (g) {
                const id = g.getAttribute('data-dn-id');
                const raw = (s.diagram.nodes || []).find((x) => x.id === id);
                if (raw) {
                    const node = normalizeDiagramNode(raw);
                    if (node.locked) {
                        showStudyToast('That shape is locked — unlock it first to drop text onto it.', 'warn');
                        return;
                    }
                    const slotEl = hitEl.closest('[data-dn-slot]');
                    let slot = slotEl ? slotEl.getAttribute('data-dn-slot') : null;
                    if (node.type === 'compound') {
                        if (!slot) {
                            const dropPt = clientToSvg(e.clientX, e.clientY);
                            const gm = getCompoundGeometry(node);
                            const hitLabelZone = dropPt.x >= (gm.labelBoxX - 4) && dropPt.x <= (gm.labelBoxX + gm.labelBoxW + 4);
                            if (hitLabelZone || (isConjunctionChipText(phrase) && !String(node.label || '').trim())) {
                                slot = 'label';
                            } else {
                                // Pick the branch closest vertically to where the user dropped the word!
                                let closestIdx = 0;
                                let bestDist = Infinity;
                                gm.ys.forEach((by, bi) => {
                                    const dY = Math.abs(dropPt.y - by);
                                    if (dY < bestDist) {
                                        bestDist = dY;
                                        closestIdx = bi;
                                    }
                                });
                                slot = `b${closestIdx}`;
                            }
                        }
                        if (slot && slot.startsWith('b')) {
                            selectedDiagramBranchIdx = parseInt(slot.slice(1), 10) || 0;
                        }
                    }
                    const targetSlot = slot || 'text';
                    const hadExisting = Boolean(getSlotTextValue(node, targetSlot).trim());
                    pushDiagUndo(s);
                    let finalVal;
                    if (e.altKey) {
                        applySlotTextValue(node, targetSlot, phrase);
                        finalVal = phrase;
                    } else {
                        finalVal = appendSlotTextValue(node, targetSlot, phrase);
                    }
                    if (wasMultiWord) clearSelectedMultiWords();
                    setSingleDiagramSelection(node.id);
                    saveAllDiagrams();
                    updateDiagramSvgAndInspector(s);
                    if (targetSlot === 'label') {
                        showStudyToast(hadExisting && !e.altKey ? `Added "${phrase}" → "${finalVal}"` : `Snapped "${phrase}" onto dashed conjunction line.`, 'ok');
                    } else {
                        showStudyToast(hadExisting && !e.altKey ? `Added "${phrase}" to line → "${finalVal}"` : `Placed "${phrase}" onto line.`, 'ok');
                    }
                    return;
                }
            }

            // Dropped onto empty canvas -> create shape right where user dropped it!
            const pt = clientToSvg(e.clientX, e.clientY);
            const x = Math.max(16, snapVal(pt.x - 24));
            const y = Math.max(32, snapVal(pt.y));
            const isLight = s.diagram.canvasTheme === 'light';
            const newDropType = diagChipDropType === 'baseline' ? 'baseline' : 'subshelf';
            pushDiagUndo(s);
            const node = makeDefaultDiagramNode(newDropType, phrase, x, y, isLight);
            node.w = Math.max(144, Math.min(760, phrase.length * 9 + 30));
            s.diagram.nodes.push(node);
            const nb = getDiagramNodeBounds(node);
            ensureDiagramCanvasRoom(s, nb.x2, nb.y2);
            if (wasMultiWord) clearSelectedMultiWords();
            setSingleDiagramSelection(node.id);
            saveAllDiagrams();
            updateDiagramSvgAndInspector(s);
        });
    }

    function findNearestChipGap(btn, clientX, clientY) {
        const gaps = Array.from(btn.querySelectorAll('.lf-chip-gap'));
        if (!gaps.length) return null;
        let best = null;
        let bestDist = Infinity;
        gaps.forEach((gap) => {
            const r = gap.getBoundingClientRect();
            const cx = (r.left + r.right) / 2;
            const cy = (r.top + r.bottom) / 2;
            // Weight vertical distance higher so wrapped multi-line chips always snap to the active line
            const d = Math.hypot(clientX - cx, (clientY - cy) * 2.6);
            if (d < bestDist) {
                bestDist = d;
                best = gap;
            }
        });
        return best;
    }

    function bindPassageChipEvents(container, s) {
        if (!container) return;
        const nextDropPos = () => {
            const count = (s.diagram.nodes || []).length;
            return { x: 80 + (count % 4) * 48, y: 64 + count * 46 };
        };

        // Merge buttons between adjacent chips (shown when Cmd/Ctrl is held or Split Mode is active)
        container.querySelectorAll('[data-merge-verse]').forEach((mBtn) => {
            mBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                mergeAdjacentPhraseChips(
                    s,
                    parseInt(mBtn.dataset.mergeVerse, 10),
                    parseInt(mBtn.dataset.mergeIdx, 10)
                );
            });
        });

        container.querySelectorAll('[data-drop-phrase]').forEach((btn) => {
            const clearCutPreview = () => {
                btn.querySelectorAll('.lf-chip-gap.is-cut-target').forEach((g) => g.classList.remove('is-cut-target'));
            };

            btn.addEventListener('pointermove', (e) => {
                if (diagChipGranularity !== 'phrases') return;
                const wantSplit = Boolean(e.metaKey || e.ctrlKey || diagChipSplitMode);
                if (e.metaKey || e.ctrlKey) {
                    if (!diagChipModHeld) { diagChipModHeld = true; syncPassageSplitModeVisual(); }
                }
                if (!wantSplit || btn.dataset.splittable !== '1') {
                    clearCutPreview();
                    return;
                }
                const nearest = findNearestChipGap(btn, e.clientX, e.clientY);
                btn.querySelectorAll('.lf-chip-gap').forEach((g) => {
                    g.classList.toggle('is-cut-target', g === nearest);
                });
            });

            btn.addEventListener('pointerleave', clearCutPreview);

            // Prevent macOS Ctrl+Click context menu when splitting chips
            btn.addEventListener('contextmenu', (e) => {
                if (diagChipGranularity === 'phrases' && (e.ctrlKey || e.metaKey || diagChipSplitMode) && btn.dataset.splittable === '1') {
                    e.preventDefault();
                    e.stopPropagation();
                    const nearest = findNearestChipGap(btn, e.clientX, e.clientY);
                    if (nearest) {
                        splitPhraseChipAtWord(
                            s,
                            parseInt(btn.dataset.chipVerse, 10),
                            parseInt(btn.dataset.chipIdx, 10),
                            parseInt(nearest.dataset.splitAfter, 10)
                        );
                    }
                }
            });

            btn.addEventListener('dragstart', (e) => {
                if (diagChipGranularity === 'phrases' && (e.metaKey || e.ctrlKey || diagChipModHeld || diagChipSplitMode)) {
                    e.preventDefault();
                    return;
                }
                if (e.dataTransfer) {
                    const wKey = btn.dataset.wordKey || '';
                    if (diagChipGranularity === 'words' && diagSelectedWordKeys.size > 0 && diagSelectedWordKeys.has(wKey)) {
                        const info = getSelectedMultiWordInfo(s);
                        e.dataTransfer.setData('text/plain', info.phrase || btn.dataset.dropPhrase || '');
                        e.dataTransfer.setData('application/x-lf-multiword', '1');
                    } else {
                        e.dataTransfer.setData('text/plain', btn.dataset.dropPhrase || '');
                    }
                    e.dataTransfer.effectAllowed = 'copy';
                }
            });

            btn.addEventListener('click', (e) => {
                const txt = btn.dataset.dropPhrase || '';
                if (!txt) return;

                // 1. PHRASES MODE: Cmd/Ctrl + Click (or Split Mode) splits phrase chip between words
                if (diagChipGranularity === 'phrases' && (e.metaKey || e.ctrlKey || diagChipSplitMode)) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (btn.dataset.splittable !== '1') {
                        showStudyToast('Single-word chip — click a + dot between two chips to merge them.', 'info');
                        return;
                    }
                    const nearest = btn.querySelector('.lf-chip-gap.is-cut-target') || findNearestChipGap(btn, e.clientX, e.clientY);
                    if (nearest) {
                        splitPhraseChipAtWord(
                            s,
                            parseInt(btn.dataset.chipVerse, 10),
                            parseInt(btn.dataset.chipIdx, 10),
                            parseInt(nearest.dataset.splitAfter, 10)
                        );
                    }
                    return;
                }

                // 2. WORDS MODE: Multi-Word Selection via Shift+Click (range), Cmd/Ctrl+Click (toggle), or Multi-Select toggle
                if (diagChipGranularity === 'words') {
                    const wKey = btn.dataset.wordKey || '';
                    const flatIdx = parseInt(btn.dataset.wordFlatIdx, 10);
                    const vNum = parseInt(btn.dataset.chipVerse, 10);
                    const cIdx = parseInt(btn.dataset.chipIdx, 10);

                    if (e.shiftKey && diagLastWordAnchor && Number.isFinite(flatIdx)) {
                        e.preventDefault();
                        e.stopPropagation();
                        const lo = Math.min(diagLastWordAnchor.flatIdx, flatIdx);
                        const hi = Math.max(diagLastWordAnchor.flatIdx, flatIdx);
                        const allBtns = Array.from(container.querySelectorAll('[data-word-key]'));
                        if (!e.metaKey && !e.ctrlKey && !diagWordMultiMode) {
                            diagSelectedWordKeys.clear();
                        }
                        allBtns.forEach((bEl) => {
                            const f = parseInt(bEl.dataset.wordFlatIdx, 10);
                            if (f >= lo && f <= hi) {
                                diagSelectedWordKeys.add(bEl.dataset.wordKey);
                            }
                        });
                        allBtns.forEach((bEl) => {
                            bEl.classList.toggle('is-word-selected', diagSelectedWordKeys.has(bEl.dataset.wordKey));
                        });
                        refreshMultiWordTrayInPlace(s);
                        return;
                    }

                    if (e.metaKey || e.ctrlKey || diagWordMultiMode) {
                        e.preventDefault();
                        e.stopPropagation();
                        if (diagSelectedWordKeys.has(wKey)) {
                            diagSelectedWordKeys.delete(wKey);
                        } else {
                            diagSelectedWordKeys.add(wKey);
                        }
                        diagLastWordAnchor = { flatIdx, verse: vNum, chipIdx: cIdx };
                        btn.classList.toggle('is-word-selected', diagSelectedWordKeys.has(wKey));
                        refreshMultiWordTrayInPlace(s);
                        return;
                    }

                    // Plain click in Words mode: remember anchor so user can immediately Shift+Click a second word to grab a range!
                    diagLastWordAnchor = { flatIdx, verse: vNum, chipIdx: cIdx };
                    if (diagSelectedWordKeys.size > 0) {
                        if (diagSelectedWordKeys.has(wKey)) {
                            // Clicking one of the highlighted words places the whole selected multi-word phrase!
                            const info = getSelectedMultiWordInfo(s);
                            clearSelectedMultiWords();
                            placeTextOnSelectedOrNewNode(s, info.phrase || txt, null);
                            return;
                        }
                        clearSelectedMultiWords();
                    }
                }

                // 3. Place single clicked chip (respects On Click: L-Shelf / Baseline / + Append, and never silently replaces)
                const clickMode = (e.shiftKey && diagChipGranularity !== 'words') ? 'baseline' : null;
                placeTextOnSelectedOrNewNode(s, txt, clickMode);
            });
        });
    }

    function exportDiagramAsPng(s) {
        const exp = computeDiagramExportBounds(s);
        const svgStr = renderDiagramSvgMarkup(s, true);
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgStr, 'image/svg+xml');
        const clone = doc.documentElement;
        const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bgRect.setAttribute('x', String(exp.minX));
        bgRect.setAttribute('y', String(exp.minY));
        bgRect.setAttribute('width', String(exp.width));
        bgRect.setAttribute('height', String(exp.height));
        bgRect.setAttribute('fill', s.diagram.canvasTheme !== 'light' ? '#08090c' : '#fcfbf7');
        clone.insertBefore(bgRect, clone.firstChild);

        const xml = new XMLSerializer().serializeToString(clone);
        const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = exp.width * 2;
            canvas.height = exp.height * 2;
            const ctx = canvas.getContext('2d');
            ctx.scale(2, 2);
            ctx.drawImage(img, 0, 0, exp.width, exp.height);
            URL.revokeObjectURL(url);
            const pngUrl = canvas.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = pngUrl;
            a.download = `${(s.passageRef || 'LexFlow-Diagram').replace(/[^a-z0-9]+/gi, '_')}.png`;
            a.click();
            showStudyToast(`Diagram exported as PNG (${exp.width} × ${exp.height} px)!`, 'ok');
        };
        img.src = url;
    }

    function openNewDiagramModal() {
        const suggested = detectCurrentLexFlowPassageSuggestion();
        openStudySubModal(
            'Start New Diagram',
            `
                <div style="display:flex;flex-direction:column;gap:11px;">
                    <div>
                        <label class="lf-sm-label">Passage Reference (Optional — loads phrase chips automatically)</label>
                        <input type="text" id="lfNewDiagRefInp" class="lf-sm-input" value="${escapeHtml(suggested)}" placeholder="e.g. Hebrews 1:1-4, Romans 8:1-4, Ephesians 1:3-14">
                    </div>
                    <div>
                        <label class="lf-sm-label">Diagram Title (Optional — defaults to passage reference)</label>
                        <input type="text" id="lfNewDiagTitleInp" class="lf-sm-input" placeholder="e.g. Hebrews 1:1-4 — Supremacy of the Son">
                    </div>
                </div>
            `,
            `
                <button type="button" class="lf-sm-btn" id="lfNewDiagCancel">Cancel</button>
                <button type="button" class="lf-sm-btn" id="lfNewDiagBlank">Create Blank Canvas</button>
                <button type="button" class="lf-sm-btn primary" id="lfNewDiagCreate">Create &amp; Load Passage</button>
            `
        );
        const card = document.getElementById('lfStudySubModalCard');
        const refEl = card.querySelector('#lfNewDiagRefInp');
        const titleEl = card.querySelector('#lfNewDiagTitleInp');
        card.querySelector('#lfNewDiagCancel').addEventListener('click', closeStudySubModal);

        const doCreate = (loadRef) => {
            const ref = (refEl.value || '').trim();
            const customTitle = (titleEl.value || '').trim();
            const doc = createBlankDiagramDoc(loadRef ? ref : '', customTitle || (loadRef ? ref : 'Untitled Diagram'));
            diagramDocs.unshift(doc);
            activeDiagramDocId = doc.id;
            clearDiagramSelection();
            diagUndoStack = [];
            diagInlineEditState = null;
            saveAllDiagrams();
            closeStudySubModal();
            renderDiagramStudio();
            if (loadRef && ref) {
                loadPassageIntoDiagramDoc(ref, Boolean(customTitle));
            } else {
                showStudyToast(`Started new diagram "${doc.title}".`, 'ok');
            }
        };

        card.querySelector('#lfNewDiagBlank').addEventListener('click', () => doCreate(false));
        card.querySelector('#lfNewDiagCreate').addEventListener('click', () => doCreate(true));
        refEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doCreate(true); } });
        titleEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doCreate(true); } });
        setTimeout(() => { refEl.focus(); refEl.select(); }, 30);
    }

    function openRenameDiagramModal(d) {
        openStudySubModal(
            'Rename Diagram',
            `
                <div style="display:flex;flex-direction:column;gap:8px;">
                    <label class="lf-sm-label">Diagram Title</label>
                    <input type="text" id="lfRenameDiagInp" class="lf-sm-input" value="${escapeHtml(d.title || d.passageRef || '')}" placeholder="Enter diagram title...">
                </div>
            `,
            `
                <button type="button" class="lf-sm-btn" id="lfRenameDiagCancel">Cancel</button>
                <button type="button" class="lf-sm-btn primary" id="lfRenameDiagSave">Save Name</button>
            `
        );
        const card = document.getElementById('lfStudySubModalCard');
        const inp = card.querySelector('#lfRenameDiagInp');
        card.querySelector('#lfRenameDiagCancel').addEventListener('click', closeStudySubModal);
        const commit = () => {
            const val = (inp.value || '').trim();
            if (!val) { showStudyToast('Please enter a title.', 'warn'); return; }
            d.title = val;
            saveAllDiagrams();
            closeStudySubModal();
            renderDiagramStudio();
            showStudyToast(`Renamed diagram to "${val}".`, 'ok');
        };
        card.querySelector('#lfRenameDiagSave').addEventListener('click', commit);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } });
        setTimeout(() => { inp.focus(); inp.select(); }, 30);
    }

    function openPasteDiagramPassageModal(d) {
        const builtInVers = new Set(['BSB', 'WEB', 'KJV', 'ASV', 'YLT', 'LSV', 'FBV', 'ULT']);
        const isAlreadyCustom = Boolean(d.translation && !builtInVers.has(String(d.translation).toUpperCase()));
        // If user already pasted a custom version, pre-fill it for easy editing; otherwise start blank so Cmd/Ctrl+V works immediately!
        const initialTxt = isAlreadyCustom ? (d.verses || []).map((v) => `${v.verse} ${v.text}`).join('\n') : '';
        const initialVer = isAlreadyCustom ? String(d.translation) : '';
        const quickVerLabels = ['ESV', 'NIV', 'NASB', 'CSB', 'EHV', 'NKJV', 'NLT', 'NRSV', 'Custom'];

        openStudySubModal(
            'Paste Your Own Bible Version → Convert to Chips',
            `
                <div style="display:flex;flex-direction:column;gap:11px;">
                    <div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(130px,0.8fr);gap:8px;">
                        <div>
                            <label class="lf-sm-label">Passage Title / Reference</label>
                            <input type="text" id="lfDiagPasteRefInp" class="lf-sm-input" value="${escapeHtml(d.passageRef || d.title)}" placeholder="e.g. Hebrews 1:1-4">
                        </div>
                        <div>
                            <label class="lf-sm-label">Version Label (Optional)</label>
                            <input type="text" id="lfDiagPasteVerInp" class="lf-sm-input" value="${escapeHtml(initialVer)}" placeholder="e.g. ESV, NIV, EHV">
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:-4px;">
                        <span style="font-size:10px;font-weight:800;text-transform:uppercase;color:var(--lf-studio-muted);margin-right:2px;">Quick Label:</span>
                        ${quickVerLabels.map((vl) => `<button type="button" data-paste-ver="${vl}" class="lf-style-btn ${initialVer.toUpperCase() === vl.toUpperCase() ? 'active' : ''}" style="padding:2px 7px;font-size:10.5px;">${vl}</button>`).join('')}
                    </div>
                    <div>
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                            <label class="lf-sm-label" style="margin:0;">Paste Scripture Text (Works with inline or superscript verse numbers)</label>
                            <div style="display:inline-flex;gap:5px;">
                                <button type="button" id="lfDiagPasteClipboardBtn" class="lf-sm-btn" style="height:24px;padding:0 8px;font-size:10.5px;" title="Read text directly from your clipboard">
                                    <i class="fa-solid fa-clipboard text-[9px]"></i><span>Paste Clipboard</span>
                                </button>
                                <button type="button" id="lfDiagPasteClearBtn" class="lf-sm-btn" style="height:24px;padding:0 8px;font-size:10.5px;">Clear</button>
                            </div>
                        </div>
                        <textarea id="lfDiagPasteTextInp" class="lf-sm-textarea" style="min-height:170px;font-family:Georgia,serif;font-size:15px;line-height:1.55;" placeholder="Paste any passage from ESV, NIV, NASB, EHV, CSB, BibleGateway, Logos, or your own translation...&#10;&#10;Example:&#10;1 Long ago, at many times and in many ways, God spoke to our fathers by the prophets, 2 but in these last days he has spoken to us by his Son...">${escapeHtml(initialTxt)}</textarea>
                    </div>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 10px;border-radius:10px;background:rgba(99,102,241,0.07);border:1px solid var(--lf-studio-border);">
                        <label style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;cursor:pointer;">
                            <input type="checkbox" id="lfDiagPasteCleanFnChk" checked style="accent-color:var(--lf-studio-accent,#4f46e5);">
                            <span>Clean footnote letters ([a], †, ᵃ)</span>
                        </label>
                        <div id="lfDiagPastePreviewStats" style="font-size:11px;font-weight:700;color:var(--lf-studio-muted);">Paste text above to preview chips</div>
                    </div>
                    <div id="lfDiagPastePreviewChips" style="display:none;flex-wrap:wrap;gap:4px;max-height:76px;overflow-y:auto;padding:6px 8px;border-radius:10px;background:rgba(148,163,184,0.08);border:1px dashed var(--lf-studio-border);"></div>
                </div>
            `,
            `
                <button type="button" class="lf-sm-btn" id="lfDiagPasteCancel">Cancel</button>
                <button type="button" class="lf-sm-btn" id="lfDiagPasteApplyWords" title="Convert pasted text into single-word chips (supports Multi-Select)">
                    <i class="fa-solid fa-cubes text-[10px]"></i><span>Convert to Single Words</span>
                </button>
                <button type="button" class="lf-sm-btn primary" id="lfDiagPasteApplyPhrases" title="Convert pasted text into editable phrase chips">
                    <i class="fa-solid fa-wand-magic-sparkles text-[10px]"></i><span>Convert to Phrase Chips</span>
                </button>
            `
        );

        const card = document.getElementById('lfStudySubModalCard');
        const refInp = card.querySelector('#lfDiagPasteRefInp');
        const verInp = card.querySelector('#lfDiagPasteVerInp');
        const txtInp = card.querySelector('#lfDiagPasteTextInp');
        const cleanChk = card.querySelector('#lfDiagPasteCleanFnChk');
        const statsEl = card.querySelector('#lfDiagPastePreviewStats');
        const previewEl = card.querySelector('#lfDiagPastePreviewChips');

        const updatePreview = () => {
            const raw = (txtInp.value || '').trim();
            if (!raw) {
                statsEl.textContent = 'Paste text above to preview chips';
                previewEl.style.display = 'none';
                previewEl.innerHTML = '';
                return;
            }
            const verses = parsePastedCustomScripture(raw, { stripFootnotes: cleanChk.checked });
            const fakeDoc = { verses };
            const phraseGroups = computeDefaultPhraseGroups(fakeDoc, 'phrases');
            const wordGroups = computeDefaultPhraseGroups(fakeDoc, 'words');
            const phraseList = phraseGroups.flatMap((g) => g.chips);
            const wordCount = wordGroups.reduce((acc, g) => acc + g.chips.length, 0);
            statsEl.innerHTML = `<span style="color:#10b981;">✓ ${verses.length} verse${verses.length === 1 ? '' : 's'}</span> · <strong>${phraseList.length}</strong> phrase chips · <strong>${wordCount}</strong> words`;
            previewEl.style.display = 'flex';
            previewEl.innerHTML = phraseList.slice(0, 14).map((ch) =>
                `<span style="padding:2px 7px;border-radius:7px;background:rgba(99,102,241,0.12);border:1px solid var(--lf-studio-border);font-family:Georgia,serif;font-size:11px;">${escapeHtml(ch)}</span>`
            ).join('') + (phraseList.length > 14 ? `<span style="font-size:10.5px;color:var(--lf-studio-muted);align-self:center;">+${phraseList.length - 14} more…</span>` : '');
        };

        txtInp.addEventListener('input', updatePreview);
        cleanChk.addEventListener('change', updatePreview);
        updatePreview();

        card.querySelectorAll('[data-paste-ver]').forEach((b) => {
            b.addEventListener('click', () => {
                verInp.value = b.dataset.pasteVer;
                card.querySelectorAll('[data-paste-ver]').forEach((x) => x.classList.toggle('active', x === b));
            });
        });

        card.querySelector('#lfDiagPasteClipboardBtn')?.addEventListener('click', async () => {
            try {
                const clip = await navigator.clipboard.readText();
                if (clip && clip.trim()) {
                    txtInp.value = clip.trim();
                    updatePreview();
                    showStudyToast('Pasted from clipboard!', 'ok');
                } else {
                    showStudyToast('Clipboard is empty — copy a Bible passage first, or press Cmd/Ctrl+V in the box.', 'info');
                }
            } catch (err) {
                txtInp.focus();
                showStudyToast('Press Cmd+V (Mac) or Ctrl+V (PC) inside the text box to paste.', 'info');
            }
        });

        card.querySelector('#lfDiagPasteClearBtn')?.addEventListener('click', () => {
            txtInp.value = '';
            updatePreview();
            txtInp.focus();
        });

        card.querySelector('#lfDiagPasteCancel').addEventListener('click', closeStudySubModal);

        const applyPasted = (targetGranularity) => {
            const ref = (refInp.value || '').trim() || 'Custom Passage';
            const verLabel = (verInp.value || '').trim() || 'Custom';
            const raw = (txtInp.value || '').trim();
            if (!raw) { showStudyToast('Paste your Bible text into the box first.', 'warn'); txtInp.focus(); return; }
            const verses = parsePastedCustomScripture(raw, { stripFootnotes: cleanChk.checked });
            if (!verses.length) { showStudyToast('Could not detect any text to convert.', 'warn'); return; }

            const oldRef = d.passageRef;
            d.passageRef = ref;
            if (!d.title || d.title === 'Untitled Diagram' || d.title === oldRef) d.title = ref;
            d.translation = verLabel;
            d.verses = verses;
            d.diagram.customChips = null;
            clearSelectedMultiWords();
            diagChipGranularity = targetGranularity;
            if (targetGranularity === 'words') {
                diagChipSplitMode = false;
            } else {
                diagWordMultiMode = false;
            }
            diagLeftPanelOpen = true;
            saveAllDiagrams(true);
            closeStudySubModal();
            renderDiagramStudio();
            const modeLbl = targetGranularity === 'words' ? 'Single-Word Chips' : 'Phrase Chips';
            showStudyToast(`Converted "${ref}" (${verLabel}) into ${modeLbl}!`, 'ok');
        };

        card.querySelector('#lfDiagPasteApplyPhrases').addEventListener('click', () => applyPasted('phrases'));
        card.querySelector('#lfDiagPasteApplyWords').addEventListener('click', () => applyPasted('words'));
        setTimeout(() => txtInp.focus(), 35);
    }

    function deleteActiveDiagramDoc() {
        const cur = getActiveDiagramDoc();
        const label = cur.title || cur.passageRef || 'this diagram';
        if (!confirm(`Delete "${label}"? This cannot be undone.`)) return;
        diagramDocs = diagramDocs.filter((x) => x.id !== cur.id);
        if (diagramDocs.length === 0) {
            const fresh = createBlankDiagramDoc('');
            diagramDocs.push(fresh);
            activeDiagramDocId = fresh.id;
        } else {
            activeDiagramDocId = diagramDocs[0].id;
        }
        clearDiagramSelection();
        diagUndoStack = [];
        diagInlineEditState = null;
        saveAllDiagrams();
        renderDiagramStudio();
        showStudyToast(`Deleted "${label}".`, 'info');
    }

    function sendDiagramToMasterNotes(d) {
        const master = document.getElementById('masterNoteEditor');
        if (!master) { showStudyToast('Master Notes editor not found.', 'warn'); return; }
        const bg = d.diagram.canvasTheme !== 'light' ? '#08090c' : '#fcfbf7';
        const svgMarkup = (d.diagram.nodes || []).length
            ? `<div style="margin:8px 0;padding:10px;border-radius:10px;background:${bg};overflow:auto;">${renderDiagramSvgMarkup(d, true)}</div>`
            : '';
        const notesHtml = String(d.notes || '').trim()
            ? `<div style="white-space:pre-wrap;font-size:13px;line-height:1.55;margin-top:8px;">${escapeHtml(d.notes)}</div>`
            : '';
        master.innerHTML += `
            <div style="margin:12px 0;padding:14px;border-radius:12px;border:1px solid #818cf8;background:rgba(99,102,241,0.06);">
                <h3 style="margin:0 0 8px 0;font-weight:800;">Phrase Diagram: ${escapeHtml(d.title || d.passageRef || 'Untitled Diagram')}</h3>
                ${svgMarkup}
                ${notesHtml}
            </div>
        `;
        if (typeof window.saveActiveProjectData === 'function') {
            try { window.saveActiveProjectData(false); } catch (e) {}
        }
        showStudyToast('Sent diagram to LexFlow Master Notes!', 'ok');
    }

    function bindDiagramStudioEvents(ov, d) {
        const scroller = ov.querySelector('#lfDiagScroll');
        const insp = ov.querySelector('#lfDiagInspector');
        const pList = ov.querySelector('#lfDiagPassageList');
        if (scroller) bindSvgPointerHandlers(scroller, d);
        if (insp) bindInspectorEvents(insp, d);
        if (pList) bindPassageChipEvents(pList, d);
        bindChipModeControlsEvents(d);
        refreshMultiWordTrayInPlace(d);

        // Top Bar: Exit, Switch Saved Diagram, Save, Rename, New Diagram, Send to Notes, Delete
        ov.querySelector('#lfDiagExitBtn')?.addEventListener('click', window.closeLexFlowDiagramMode);
        ov.querySelector('#lfDiagDocSelect')?.addEventListener('change', (e) => {
            closeInlineCanvasEditor(true, d);
            saveAllDiagrams(false);
            activeDiagramDocId = e.target.value;
            clearDiagramSelection();
            clearSelectedMultiWords();
            diagUndoStack = [];
            saveAllDiagrams(false);
            renderDiagramStudio();
        });
        ov.querySelector('#lfDiagSaveBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(true, d);
            saveAllDiagrams(true);
            showStudyToast(`Saved "${d.title || d.passageRef || 'Diagram'}"!`, 'ok');
        });
        ov.querySelector('#lfDiagRenameBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(true, d);
            openRenameDiagramModal(d);
        });
        ov.querySelector('#lfDiagNewBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(true, d);
            openNewDiagramModal();
        });
        ov.querySelector('#lfDiagSendNotesBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(true, d);
            sendDiagramToMasterNotes(d);
        });
        ov.querySelector('#lfDiagDeleteBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(false, d);
            deleteActiveDiagramDoc();
        });

        // Live Auto-Updating Passage Loader (Top Header Bar + Left Sidebar synced!)
        const topRefInp = ov.querySelector('#lfDiagTopPassageInput');
        const sideRefInp = ov.querySelector('#lfDiagPassageInput');
        const transSel = ov.querySelector('#lfDiagTransSelect');

        const scheduleAutoPassageLoad = (val, sourceId) => {
            clearTimeout(diagAutoLoadTimer);
            const raw = String(val || '').trim();
            if (!raw) {
                setDiagPassageBadge('idle');
                return;
            }
            // Don't prematurely fire while the user is mid-range like "Hebrews 1:" or "Hebrews 1:1-"
            if (/[:\-–—]$/.test(raw)) {
                setDiagPassageBadge('loading', 'Finish typing verse range...');
                return;
            }
            const parsed = parsePassageRef(raw);
            if (!parsed) {
                setDiagPassageBadge('idle');
                return;
            }
            const curDoc = getActiveDiagramDoc();
            const rawSelTrans = transSel?.value || '';
            const curTransVal = (rawSelTrans && !rawSelTrans.startsWith('__') ? rawSelTrans : (curDoc.translation || 'BSB')).toUpperCase();
            if (
                curDoc.verses.length > 0 &&
                curDoc.bookNum === parsed.bookNum &&
                curDoc.chapter === parsed.chapter &&
                curDoc.startVerse === parsed.startVerse &&
                (parsed.endVerse === 999 || curDoc.endVerse === parsed.endVerse) &&
                String(curDoc.translation || '').toUpperCase() === curTransVal
            ) {
                setDiagPassageBadge('ok', `Loaded ${curDoc.passageRef}`);
                return;
            }
            setDiagPassageBadge('loading', `Updating to ${parsed.displayRef}...`);
            diagAutoLoadTimer = setTimeout(() => {
                loadPassageIntoDiagramDoc(raw, false, {
                    silent: true,
                    inPlace: true,
                    translation: curTransVal,
                    sourceInputId: sourceId
                });
            }, 520);
        };

        const wirePassageInput = (inp, otherInp) => {
            if (!inp) return;
            inp.addEventListener('input', () => {
                if (otherInp && otherInp.value !== inp.value) otherInp.value = inp.value;
                scheduleAutoPassageLoad(inp.value, inp.id);
            });
            inp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    clearTimeout(diagAutoLoadTimer);
                    const pickT = (transSel?.value && !transSel.value.startsWith('__')) ? transSel.value : null;
                    loadPassageIntoDiagramDoc(inp.value, false, {
                        silent: false,
                        inPlace: true,
                        translation: pickT,
                        sourceInputId: inp.id
                    });
                }
            });
            inp.addEventListener('blur', () => {
                const raw = String(inp.value || '').trim();
                const parsed = parsePassageRef(raw);
                if (!parsed) return;
                const curDoc = getActiveDiagramDoc();
                const rawSelTrans = transSel?.value || '';
                const curTransVal = (rawSelTrans && !rawSelTrans.startsWith('__') ? rawSelTrans : (curDoc.translation || 'BSB')).toUpperCase();
                if (
                    curDoc.bookNum !== parsed.bookNum ||
                    curDoc.chapter !== parsed.chapter ||
                    curDoc.startVerse !== parsed.startVerse ||
                    (parsed.endVerse !== 999 && curDoc.endVerse !== parsed.endVerse)
                ) {
                    clearTimeout(diagAutoLoadTimer);
                    loadPassageIntoDiagramDoc(raw, false, {
                        silent: true,
                        inPlace: true,
                        translation: curTransVal,
                        sourceInputId: ''
                    });
                }
            });
        };

        wirePassageInput(topRefInp, sideRefInp);
        wirePassageInput(sideRefInp, topRefInp);

        const getValidBuiltInTrans = () => (transSel?.value && !transSel.value.startsWith('__')) ? transSel.value : null;
        ov.querySelector('#lfDiagTopLoadBtn')?.addEventListener('click', () => {
            clearTimeout(diagAutoLoadTimer);
            loadPassageIntoDiagramDoc(topRefInp?.value || sideRefInp?.value || '', false, {
                silent: false,
                inPlace: true,
                translation: getValidBuiltInTrans()
            });
        });
        ov.querySelector('#lfDiagLoadPassageBtn')?.addEventListener('click', () => {
            clearTimeout(diagAutoLoadTimer);
            loadPassageIntoDiagramDoc(sideRefInp?.value || topRefInp?.value || '', false, {
                silent: false,
                inPlace: true,
                translation: getValidBuiltInTrans()
            });
        });
        transSel?.addEventListener('change', () => {
            clearTimeout(diagAutoLoadTimer);
            if (transSel.value === '__PASTE_OWN__') {
                openPasteDiagramPassageModal(d);
                return;
            }
            if (transSel.value === '__CUSTOM_ACTIVE__') return;
            const curRef = (topRefInp?.value || sideRefInp?.value || d.passageRef || '').trim();
            if (curRef) {
                loadPassageIntoDiagramDoc(curRef, false, {
                    silent: false,
                    inPlace: true,
                    translation: transSel.value
                });
            }
        });
        ov.querySelector('#lfDiagTopPasteBtn')?.addEventListener('click', () => openPasteDiagramPassageModal(d));
        ov.querySelector('#lfDiagPastePassageBtn')?.addEventListener('click', () => openPasteDiagramPassageModal(d));

        const nextDropPos = () => getSmartVisibleDropPos(d);

        // Collapsible Left (Passage) & Right (Syntax Notes) Sidebars
        const toggleLeft = () => {
            diagLeftPanelOpen = !diagLeftPanelOpen;
            ov.querySelector('#lfDiagLeftPanel')?.classList.toggle('collapsed', !diagLeftPanelOpen);
            ov.querySelector('#lfDiagToggleLeftBtn')?.classList.toggle('primary', diagLeftPanelOpen);
        };
        const toggleRight = () => {
            diagRightPanelOpen = !diagRightPanelOpen;
            ov.querySelector('#lfDiagRightDrawer')?.classList.toggle('collapsed', !diagRightPanelOpen);
            ov.querySelector('#lfDiagToggleRightBtn')?.classList.toggle('primary', diagRightPanelOpen);
        };
        ov.querySelector('#lfDiagToggleLeftBtn')?.addEventListener('click', toggleLeft);
        ov.querySelector('#lfDiagHideLeftBtn')?.addEventListener('click', toggleLeft);
        ov.querySelector('#lfDiagToggleRightBtn')?.addEventListener('click', toggleRight);
        ov.querySelector('#lfDiagHideRightBtn')?.addEventListener('click', toggleRight);

        ov.querySelectorAll('[data-chip-gran]').forEach((b) => {
            b.addEventListener('click', () => {
                diagChipGranularity = b.dataset.chipGran;
                if (diagChipGranularity !== 'phrases') diagChipSplitMode = false;
                if (diagChipGranularity !== 'words') {
                    diagWordMultiMode = false;
                    clearSelectedMultiWords();
                }
                ov.querySelectorAll('[data-chip-gran]').forEach((x) => x.classList.toggle('active', x.dataset.chipGran === diagChipGranularity));
                refreshPassageChipsInPlace(d);
            });
        });
        ov.querySelectorAll('[data-chip-drop]').forEach((b) => {
            b.addEventListener('click', () => {
                diagChipDropType = b.dataset.chipDrop;
                ov.querySelectorAll('[data-chip-drop]').forEach((x) => x.classList.toggle('active', x.dataset.chipDrop === diagChipDropType));
            });
        });

        // Add BLANK shapes cleanly (zero hardcoded text or conjunctions!)
        ov.querySelectorAll('[data-add-shape]').forEach((btn) => {
            btn.addEventListener('click', () => {
                closeInlineCanvasEditor(true, d);
                pushDiagUndo(d);
                const pos = nextDropPos();
                const isLight = d.diagram.canvasTheme === 'light';
                const node = makeDefaultDiagramNode(btn.dataset.addShape, '', pos.x, pos.y, isLight);
                d.diagram.nodes.push(node);
                const nb = getDiagramNodeBounds(node);
                ensureDiagramCanvasRoom(d, nb.x2, nb.y2);
                setSingleDiagramSelection(node.id);
                selectedDiagramBranchIdx = 0;
                saveAllDiagrams();
                updateDiagramSvgAndInspector(d);
                if (node.type === 'note') {
                    openInlineCanvasEditor(d, node.id, 'text');
                }
            });
        });

        ov.querySelector('#lfDiagZoomOutBtn')?.addEventListener('click', () => setDiagramZoom(d, (d.diagram.zoom || 1) - 0.1));
        ov.querySelector('#lfDiagZoomInBtn')?.addEventListener('click', () => setDiagramZoom(d, (d.diagram.zoom || 1) + 0.1));
        ov.querySelector('#lfDiagZoomResetBtn')?.addEventListener('click', () => setDiagramZoom(d, 1));
        ov.querySelector('#lfDiagExpandSpaceBtn')?.addEventListener('click', () => expandDiagramCanvas(d, DIAG_EXPAND_CHUNK, DIAG_EXPAND_CHUNK, true));
        ov.querySelector('#lfDiagTrimSpaceBtn')?.addEventListener('click', () => trimDiagramCanvasSpace(d));
        ov.querySelector('#lfDiagExpandRightEdgeBtn')?.addEventListener('click', () => expandDiagramCanvas(d, DIAG_EXPAND_CHUNK, 0, true));
        ov.querySelector('#lfDiagExpandBottomEdgeBtn')?.addEventListener('click', () => expandDiagramCanvas(d, 0, DIAG_EXPAND_CHUNK, true));
        ov.querySelector('#lfDiagExpandCornerBtn')?.addEventListener('click', () => expandDiagramCanvas(d, DIAG_EXPAND_CHUNK, DIAG_EXPAND_CHUNK, true));

        ov.querySelector('#lfDiagThemeBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(true, d);
            d.diagram.canvasTheme = d.diagram.canvasTheme === 'light' ? 'dark' : 'light';
            const darkMode = d.diagram.canvasTheme !== 'light';
            d.diagram.nodes.forEach((n) => {
                if (n.color === '#cbd5e1' || n.color === '#334155' || n.color === '#a8a29e') {
                    n.color = darkMode ? '#cbd5e1' : '#334155';
                } else if (n.type === 'note' && (n.color === '#ffffff' || n.color === '#0f172a' || n.color === '#000000')) {
                    n.color = 'auto';
                }
            });
            saveAllDiagrams();
            renderDiagramStudio();
        });
        ov.querySelector('#lfDiagSnapBtn')?.addEventListener('click', () => {
            d.diagram.snapToGrid = !d.diagram.snapToGrid;
            saveAllDiagrams();
            renderDiagramStudio();
        });
        ov.querySelector('#lfDiagUndoBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(false, d);
            if (!diagUndoStack.length) return;
            try { d.diagram.nodes = JSON.parse(diagUndoStack.pop()); } catch (e) {}
            clearDiagramSelection();
            saveAllDiagrams();
            renderDiagramStudio();
        });
        ov.querySelector('#lfDiagDemoBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(false, d);
            if ((d.diagram.nodes || []).length > 0 && !confirm('Replace current diagram with the Hebrews 1:1–4 example?')) return;
            loadHebrewsDemoDiagram(d);
        });
        ov.querySelector('#lfDiagExportPngBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(true, d);
            exportDiagramAsPng(d);
        });
        ov.querySelector('#lfDiagClearBtn')?.addEventListener('click', () => {
            closeInlineCanvasEditor(false, d);
            if (!(d.diagram.nodes || []).length) return;
            if (!confirm('Clear all shapes from this diagram canvas?')) return;
            pushDiagUndo(d);
            d.diagram.nodes = [];
            clearDiagramSelection();
            saveAllDiagrams();
            renderDiagramStudio();
        });

        const notesTa = ov.querySelector('#lfDiagNotesTextarea');
        if (notesTa) {
            notesTa.addEventListener('input', () => {
                d.notes = notesTa.value;
                saveAllDiagrams();
                const dot = ov.querySelector('#lfDiagToggleRightBtn .lf-diag-status-dot');
                if (dot) dot.style.background = String(d.notes || '').trim().length > 0 ? '#10b981' : '#94a3b8';
            });
        }
    }

    function bindStep3Events(ov, s) {
        const wireInterp = (id, key) => {
            const el = ov.querySelector('#' + id);
            if (!el) return;
            el.addEventListener('input', () => {
                s.interp[key] = el.value;
                saveAllSessions();
                refreshFooterOnly();
            });
        };
        wireInterp('lfInterpBigIdea', 'bigIdea');
        wireInterp('lfInterpStructure', 'structureFlow');
        wireInterp('lfInterpWords', 'wordInsights');
        wireInterp('lfInterpPrinciple', 'timelessPrinciple');

        ov.querySelector('#lfStudyOpenDiagramTabBtn')?.addEventListener('click', () => {
            const builtInVers = new Set(['BSB', 'WEB', 'KJV', 'ASV', 'YLT', 'LSV', 'FBV', 'ULT']);
            const isCustom = Boolean(s.translation && !builtInVers.has(String(s.translation).toUpperCase()) && (s.verses || []).length > 0);
            window.openLexFlowDiagramMode(
                s.passageRef || null,
                isCustom ? { passageRef: s.passageRef, translation: s.translation, verses: s.verses } : null
            );
        });
    }

    /* =========================================================================
       10. STEP 4: APPLICATION — HERMENEUTICAL BRIDGE (THEN -> BRIDGE -> NOW)
       ========================================================================= */
    function renderStep4ApplicationHtml(s) {
        const app = s.application;
        const speckSet = new Set(app.speck || []);

        return `
            <div style="max-width:1280px;margin:0 auto;display:flex;flex-direction:column;gap:14px;">
                <!-- Reference Banner: Big Idea & Principle from Interpretation -->
                <div class="lf-sm-card" style="background:linear-gradient(135deg, rgba(79,70,229,0.10), rgba(16,185,129,0.08));">
                    <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--lf-studio-accent);">
                        Anchor from Interpretation (${escapeHtml(s.passageRef)})
                    </div>
                    <div style="font-size:14px;font-weight:700;margin-top:4px;line-height:1.45;">
                        ${escapeHtml(s.interp.bigIdea || '(No Big Idea recorded yet)')}
                    </div>
                    ${s.interp.timelessPrinciple ? `<div style="font-size:12.5px;margin-top:6px;opacity:0.86;"><strong>Timeless Principle:</strong> ${escapeHtml(s.interp.timelessPrinciple)}</div>` : ''}
                </div>

                <!-- 3-Stage Hermeneutical Bridge Cards -->
                <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(320px, 1fr));gap:14px;">
                    <!-- Card 1: Then & There (Original Audience) -->
                    <div class="lf-sm-card" style="display:flex;flex-direction:column;gap:10px;border-top:3px solid #f59e0b;">
                        <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:7px;">
                            <span style="width:24px;height:24px;border-radius:999px;background:rgba(245,158,11,0.18);color:#d97706;display:inline-flex;align-items:center;justify-content:center;font-size:11px;">1</span>
                            <span>Original Audience (“Then &amp; There”)</span>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfAppOrigUnd">How would the original audience have understood this? *</label>
                            <textarea id="lfAppOrigUnd" class="lf-sm-textarea" style="min-height:105px;" placeholder="Put yourself in the first readers’ sandals. What would they have heard, felt, and understood immediately?">${escapeHtml(app.origUnderstanding)}</textarea>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfAppOrigApp">How would the original audience have applied this? *</label>
                            <textarea id="lfAppOrigApp" class="lf-sm-textarea" style="min-height:105px;" placeholder="What specific obedience, endurance, repentance, or worship did the author call them to practice?">${escapeHtml(app.origApplication)}</textarea>
                        </div>
                    </div>

                    <!-- Card 2: Crossing the Bridge (Hermeneutical Guardrails) -->
                    <div class="lf-sm-card" style="display:flex;flex-direction:column;gap:10px;border-top:3px solid #6366f1;">
                        <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:7px;">
                            <span style="width:24px;height:24px;border-radius:999px;background:rgba(99,102,241,0.18);color:#4f46e5;display:inline-flex;align-items:center;justify-content:center;font-size:11px;">2</span>
                            <span>Crossing the Hermeneutical Bridge</span>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfAppDiff">Differences Between Their World &amp; Ours</label>
                            <textarea id="lfAppDiff" class="lf-sm-textarea" style="min-height:105px;" placeholder="Note covenantal (Old vs. New Covenant), cultural, linguistic, or historical differences so we don't misapply what was unique to them...">${escapeHtml(app.bridgeDifferences)}</textarea>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfAppAnalogy">Analogy of Faith (Harmony with Whole Scripture)</label>
                            <textarea id="lfAppAnalogy" class="lf-sm-textarea" style="min-height:105px;" placeholder="How does the rest of Scripture confirm, clarify, or fulfill this principle in Christ?">${escapeHtml(app.analogyOfFaith)}</textarea>
                        </div>
                    </div>

                    <!-- Card 3: Here & Now (Personal & Communal Application) -->
                    <div class="lf-sm-card" style="display:flex;flex-direction:column;gap:10px;border-top:3px solid #10b981;">
                        <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:7px;">
                            <span style="width:24px;height:24px;border-radius:999px;background:rgba(16,185,129,0.18);color:#059669;display:inline-flex;align-items:center;justify-content:center;font-size:11px;">3</span>
                            <span>Living It Out (“Here &amp; Now”)</span>
                        </div>
                        <div>
                            <span class="lf-sm-label">SPECK Checkpoints (Click all that apply)</span>
                            <div style="display:flex;flex-wrap:wrap;gap:5px;">
                                ${SPECK_ITEMS.map((sp) => `
                                    <button type="button" class="lf-style-btn ${speckSet.has(sp.id) ? 'active' : ''}" data-app-speck="${sp.id}" title="${sp.label}">
                                        <strong>${sp.letter}</strong><span>${sp.label.split(' ')[0]}</span>
                                    </button>
                                `).join('')}
                            </div>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfAppHead">Head — Truth to Believe / Mind to Renew</label>
                            <textarea id="lfAppHead" class="lf-sm-textarea" style="min-height:66px;" placeholder="What truth about God or the gospel corrects my thinking?">${escapeHtml(app.head)}</textarea>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfAppHeart">Heart — Affections, Repentance &amp; Worship</label>
                            <textarea id="lfAppHeart" class="lf-sm-textarea" style="min-height:66px;" placeholder="What should lead me to confess sin, rest in Christ, or praise God?">${escapeHtml(app.heart)}</textarea>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfAppHands">Hands — Concrete Obedience This Week</label>
                            <textarea id="lfAppHands" class="lf-sm-textarea" style="min-height:66px;" placeholder="What specific, measurable action will I take in my family, church, or calling?">${escapeHtml(app.hands)}</textarea>
                        </div>
                        <div>
                            <label class="lf-sm-label" for="lfAppPrayer">Prayer Response</label>
                            <textarea id="lfAppPrayer" class="lf-sm-textarea" style="min-height:56px;" placeholder="Turn what you studied into a brief prayer...">${escapeHtml(app.prayer)}</textarea>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function bindStep4Events(ov, s) {
        const wire = (id, key) => {
            const el = ov.querySelector('#' + id);
            if (!el) return;
            el.addEventListener('input', () => {
                s.application[key] = el.value;
                saveAllSessions();
                refreshFooterOnly();
            });
        };
        wire('lfAppOrigUnd', 'origUnderstanding');
        wire('lfAppOrigApp', 'origApplication');
        wire('lfAppDiff', 'bridgeDifferences');
        wire('lfAppAnalogy', 'analogyOfFaith');
        wire('lfAppHead', 'head');
        wire('lfAppHeart', 'heart');
        wire('lfAppHands', 'hands');
        wire('lfAppPrayer', 'prayer');

        ov.querySelectorAll('[data-app-speck]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.appSpeck;
                const set = new Set(s.application.speck || []);
                if (set.has(id)) set.delete(id);
                else set.add(id);
                s.application.speck = Array.from(set);
                saveAllSessions();
                btn.classList.toggle('active', set.has(id));
            });
        });
    }

    /* =========================================================================
       11. STUDY GUIDE REPORT & EXPORT (PRINT / MARKDOWN / SEND TO MASTER NOTES)
       ========================================================================= */
    function buildStudyReportMarkdown(s) {
        const lines = [];
        lines.push(`# Inductive Bible Study: ${s.passageRef || s.title}`);
        lines.push(`*Translation: ${s.translation || 'BSB'} · Genre: ${s.context.genre || 'Epistle / Letter'}*\n`);

        lines.push(`## 1. Observation`);
        if ((s.verses || []).length) {
            lines.push(s.verses.map((v) => `**${v.verse}** ${v.text}`).join(' '));
            lines.push('');
        }
        if (s.obsNotes.whoWhat) lines.push(`- **Who / What / Where / When:** ${s.obsNotes.whoWhat}`);
        if (s.obsNotes.patterns) lines.push(`- **Patterns, Repetitions & Hinge Words:** ${s.obsNotes.patterns}`);
        if (s.obsNotes.questions) lines.push(`- **Questions Raised:** ${s.obsNotes.questions}`);
        lines.push('');

        lines.push(`## 2. Concentric Circles of Context`);
        CONTEXT_RINGS.forEach((r) => {
            const val = (s.context.rings[r.id] || '').trim();
            if (val) lines.push(`- **${r.title}:** ${val}`);
        });
        lines.push('');

        lines.push(`## 3. Interpretation`);
        if (s.interp.bigIdea) lines.push(`- **Main Point / Big Idea:** ${s.interp.bigIdea}`);
        if (s.interp.structureFlow) lines.push(`- **Structure & Flow of Thought:** ${s.interp.structureFlow}`);
        if (s.interp.wordInsights) lines.push(`- **Key Word & Syntax Insights:** ${s.interp.wordInsights}`);
        if (s.interp.timelessPrinciple) lines.push(`- **Timeless Theological Principle:** ${s.interp.timelessPrinciple}`);
        lines.push('');

        lines.push(`## 4. Application (Hermeneutical Bridge)`);
        if (s.application.origUnderstanding) lines.push(`- **Original Audience Understanding:** ${s.application.origUnderstanding}`);
        if (s.application.origApplication) lines.push(`- **Original Audience Application:** ${s.application.origApplication}`);
        if (s.application.bridgeDifferences) lines.push(`- **Differences Across the Bridge:** ${s.application.bridgeDifferences}`);
        if (s.application.analogyOfFaith) lines.push(`- **Analogy of Faith:** ${s.application.analogyOfFaith}`);
        if (s.application.head) lines.push(`- **Head (Belief):** ${s.application.head}`);
        if (s.application.heart) lines.push(`- **Heart (Worship/Repentance):** ${s.application.heart}`);
        if (s.application.hands) lines.push(`- **Hands (Obedience This Week):** ${s.application.hands}`);
        if (s.application.prayer) lines.push(`- **Prayer:** ${s.application.prayer}`);
        return lines.join('\n');
    }

    function openStudyReportModal() {
        const s = getActiveSession();
        const md = buildStudyReportMarkdown(s);
        const htmlBody = `
            <div style="font-size:13px;line-height:1.65;display:flex;flex-direction:column;gap:12px;">
                <div style="padding:12px 14px;border-radius:12px;background:rgba(99,102,241,0.08);border:1px solid var(--lf-studio-border);">
                    <div style="font-size:16px;font-weight:800;">${escapeHtml(s.passageRef || s.title)}</div>
                    <div style="font-size:11.5px;opacity:0.75;">${escapeHtml(s.translation || 'BSB')} &bull; ${escapeHtml(s.context.genre || '')}</div>
                </div>
                <pre style="white-space:pre-wrap;font-family:inherit;margin:0;padding:12px;border-radius:12px;background:rgba(148,163,184,0.09);border:1px solid var(--lf-studio-border);font-size:12.5px;">${escapeHtml(md)}</pre>
            </div>
        `;
        const footerHtml = `
            <button type="button" id="lfRepCopyMdBtn" class="lf-sm-btn"><i class="fa-solid fa-copy"></i><span>Copy Markdown</span></button>
            <button type="button" id="lfRepSendNotesBtn" class="lf-sm-btn emerald"><i class="fa-solid fa-book-open"></i><span>Send to LexFlow Master Notes</span></button>
            <button type="button" id="lfRepPrintBtn" class="lf-sm-btn primary"><i class="fa-solid fa-print"></i><span>Print / Save PDF</span></button>
        `;
        openStudySubModal(`Inductive Study Guide — ${escapeHtml(s.passageRef || s.title)}`, htmlBody, footerHtml);

        const card = document.getElementById('lfStudySubModalCard');
        card.querySelector('#lfRepCopyMdBtn')?.addEventListener('click', () => {
            navigator.clipboard?.writeText(md).then(() => showStudyToast('Copied Study Guide as Markdown!', 'ok')).catch(() => showStudyToast('Clipboard unavailable.', 'warn'));
        });
        card.querySelector('#lfRepSendNotesBtn')?.addEventListener('click', () => {
            const master = document.getElementById('masterNoteEditor');
            if (!master) { showStudyToast('Master Notes editor not found.', 'warn'); return; }
            const block = `
                <div style="margin:12px 0;padding:14px;border-radius:12px;border:1px solid #818cf8;background:rgba(99,102,241,0.06);">
                    <h3 style="margin:0 0 8px 0;font-weight:800;">Inductive Study: ${escapeHtml(s.passageRef || s.title)}</h3>
                    <div style="white-space:pre-wrap;font-size:13px;line-height:1.55;">${escapeHtml(md)}</div>
                </div>
            `;
            master.innerHTML += block;
            if (typeof window.saveActiveProjectData === 'function') {
                try { window.saveActiveProjectData(false); } catch (e) {}
            }
            showStudyToast('Sent Study Guide to LexFlow Master Notes!', 'ok');
        });
        card.querySelector('#lfRepPrintBtn')?.addEventListener('click', () => {
            const win = window.open('', 'LexFlowStudyPrint', 'width=920,height=820');
            if (!win) { showStudyToast('Please allow pop-ups to print.', 'warn'); return; }
            win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>LexFlow Inductive Study — ${escapeHtml(s.passageRef)}</title><style>body{font-family:Georgia,serif;max-width:820px;margin:32px auto;padding:0 20px;color:#111827;line-height:1.65;}h1,h2,h3{font-family:Inter,system-ui,sans-serif;}pre{white-space:pre-wrap;font-family:Georgia,serif;font-size:14px;}</style></head><body><h1>Inductive Bible Study: ${escapeHtml(s.passageRef || s.title)}</h1><pre>${escapeHtml(md)}</pre></body></html>`);
            win.document.close();
            setTimeout(() => win.print(), 250);
        });
    }

    // Track Cmd (Mac) / Ctrl (PC) live so Passage Phrase Chips light up split handles while held
    const clearHeldChipMod = () => {
        if (!diagChipModHeld) return;
        diagChipModHeld = false;
        syncPassageSplitModeVisual();
        document.querySelectorAll('#lfDiagPassageList .lf-chip-gap.is-cut-target').forEach((g) => g.classList.remove('is-cut-target'));
    };
    window.addEventListener('keyup', (e) => {
        if (!diagChipModHeld) return;
        if (e.key === 'Meta' || e.key === 'Control' || (!e.metaKey && !e.ctrlKey)) {
            clearHeldChipMod();
        }
    });
    window.addEventListener('blur', clearHeldChipMod);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearHeldChipMod();
    });
    // Self-heal if OS shortcut (like macOS Cmd+Shift+4 screenshot) swallowed keyup
    document.addEventListener('pointermove', (e) => {
        if (diagChipModHeld && !e.metaKey && !e.ctrlKey) clearHeldChipMod();
    }, { passive: true });
    document.addEventListener('pointerdown', (e) => {
        if (diagChipModHeld && !e.metaKey && !e.ctrlKey) clearHeldChipMod();
    }, { passive: true });

    // Keyboard shortcuts inside Study Mode & Standalone Diagram Mode
    document.addEventListener('keydown', (e) => {
        if (!isStudyOpen && !isDiagramOpen) return;

        if (isDiagramOpen && (e.key === 'Meta' || e.key === 'Control' || e.metaKey || e.ctrlKey)) {
            if (!diagChipModHeld) {
                diagChipModHeld = true;
                syncPassageSplitModeVisual();
            }
        }

        const subBd = document.getElementById('lfStudySubModalBackdrop');
        if (e.key === 'Escape') {
            if (subBd && subBd.classList.contains('open')) {
                e.preventDefault();
                closeStudySubModal();
            } else if (isStudyOpen && activeMarkStyle !== 'select') {
                e.preventDefault();
                activeMarkStyle = 'select';
                renderStudyStudio();
            } else if (isDiagramOpen && diagSelectedWordKeys.size > 0) {
                e.preventDefault();
                clearSelectedMultiWords();
                refreshPassageChipsInPlace(getActiveDiagramDoc());
            } else if (isDiagramOpen && diagWordMultiMode) {
                e.preventDefault();
                diagWordMultiMode = false;
                syncPassageSplitModeVisual();
            } else if (isDiagramOpen && diagChipSplitMode) {
                e.preventDefault();
                diagChipSplitMode = false;
                syncPassageSplitModeVisual();
            } else if (isDiagramOpen && selectedDiagramNodeIds.size > 0) {
                e.preventDefault();
                clearDiagramSelection();
                updateDiagramSvgAndInspector(getActiveDiagramDoc());
            }
            return;
        }

        const mod = e.metaKey || e.ctrlKey;
        if (isDiagramOpen && mod && e.key.toLowerCase() === 's') {
            e.preventDefault();
            const d = getActiveDiagramDoc();
            closeInlineCanvasEditor(true, d);
            saveAllDiagrams(true);
            showStudyToast(`Saved "${d.title || d.passageRef || 'Diagram'}"!`, 'ok');
            return;
        }

        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        if (!isDiagramOpen) return;

        const d = getActiveDiagramDoc();

        if (mod && e.key.toLowerCase() === 'a') {
            e.preventDefault();
            selectedDiagramNodeIds = new Set((d.diagram.nodes || []).map((x) => x.id));
            selectedDiagramNodeId = selectedDiagramNodeIds.size ? Array.from(selectedDiagramNodeIds)[0] : null;
            updateDiagramSvgAndInspector(d);
            return;
        }
        if (mod && e.key.toLowerCase() === 'z' && diagUndoStack.length) {
            e.preventDefault();
            try { d.diagram.nodes = JSON.parse(diagUndoStack.pop()); } catch (err) {}
            clearDiagramSelection();
            saveAllDiagrams();
            renderDiagramStudio();
            return;
        }
        if (mod && e.key.toLowerCase() === 'g' && selectedDiagramNodeIds.size > 0) {
            e.preventDefault();
            if (e.shiftKey) ungroupSelectedDiagramNodes(d);
            else groupSelectedDiagramNodes(d);
            return;
        }
        if (mod && e.key.toLowerCase() === 'l' && selectedDiagramNodeIds.size > 0) {
            e.preventDefault();
            const sel = getSelectedDiagramNodes(d);
            const allLocked = sel.length > 0 && sel.every((n) => Boolean(n.locked));
            setLockOnSelectedDiagramNodes(d, !allLocked);
            return;
        }
        if ((e.key === 'Delete' || e.key === 'Backspace') && selectedDiagramNodeIds.size > 0) {
            e.preventDefault();
            deleteSelectedDiagramNodes(d);
            return;
        }
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedDiagramNodeIds.size > 0) {
            const unlocked = getSelectedDiagramNodes(d).filter((n) => !n.locked);
            if (!unlocked.length) {
                showStudyToast('Locked — click Unlock to nudge this group.', 'warn');
                return;
            }
            e.preventDefault();
            const step = e.shiftKey ? 2 : 16;
            const dx = e.key === 'ArrowLeft' ? -step : (e.key === 'ArrowRight' ? step : 0);
            const dy = e.key === 'ArrowUp' ? -step : (e.key === 'ArrowDown' ? step : 0);
            pushDiagUndo(d);
            let maxNX = 0, maxNY = 0;
            unlocked.forEach((n) => {
                n.x = Math.max(8, n.x + dx);
                n.y = Math.max(24, n.y + dy);
                const b = getDiagramNodeBounds(n);
                if (b.x2 > maxNX) maxNX = b.x2;
                if (b.y2 > maxNY) maxNY = b.y2;
            });
            ensureDiagramCanvasRoom(d, maxNX, maxNY);
            saveAllDiagrams();
            refreshDiagramSvgInPlace(d);
        }
    });
})();
