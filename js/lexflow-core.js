/* LexFlow Core Engine (js/lexflow-core.js) */
        let currentProjectKey = 'lexflow_default';
        let isFocusModeActive = false;
        let rightClickedBlock = null;
        let activeNoteBlock = null;
        let activeLightboxBlock = null;
        let activeSemanticBlock = null;
        let activeThayersClauseBlock = null;
        let lastSelectedText = '';
        let lastSelectedBlock = null;
        let currentCorpusType = localStorage.getItem('lexflow_activeCorpus') || 'emtv';
        let isTextFlowHidden = true;
        let isSubordinationArrowsHidden = false;
        let isRelationLabelsHidden = false;
        try {
            isSubordinationArrowsHidden = localStorage.getItem('lexflow_hide_sub_arrows') === 'true';
            isRelationLabelsHidden = localStorage.getItem('lexflow_hide_rel_labels') === 'true';
        } catch (e) {}
        let projectModifiedChapters = { emtv: {}, srgnt: {} };
        let saveDebounceTimer = null;
        let wordCountDebounceTimer = null;
        let preEnterBlockRef = null;

        let currentRenderedBookNum = parseInt(localStorage.getItem('lexflow_last_book_num') || '1', 10) || 1;
        window.currentRenderedBookNum = currentRenderedBookNum;

        const scriptureDataCache = {
            emtvDoc: null,
            srgntText: null,
            thayersEntries: null,
            bdbtCache: {},
            fullVerses: { emtv: null, srgnt: null },
            versesByBook: { emtv: null, srgnt: null },
            srgntVerseTokensMap: null
        };

        function isEditorPopulatedWithScripture() {
            return Boolean(editor && editor.children && editor.children.length > 0 && editor.querySelector('.lex-chapter-banner, div[data-verse-num]'));
        }
        
        const projectSelect = document.getElementById('projectSelect');
        const globalSaveStatus = document.getElementById('globalSaveStatus');
        const editor = document.getElementById('flowEditor');
        const overlay = document.getElementById('controlsOverlay');
        const wordCountDisplay = document.getElementById('wordCountDisplay');
        const saveStatus = document.getElementById('saveStatus');
        const srgntStatus = document.getElementById('srgntStatus');
        const highlightToolbar = document.getElementById('highlightToolbar');
        const contextMenu = document.getElementById('contextMenu');
        const semanticMenu = document.getElementById('semanticMenu');
        
        const noteDrawer = document.getElementById('exegeticalNoteDrawer');
        const clauseNoteEditor = document.getElementById('clauseNoteEditor');
        const drawerClauseText = document.getElementById('drawerClauseText');

        const masterNoteDrawer = document.getElementById('masterNoteDrawer');
        const masterNoteEditor = document.getElementById('masterNoteEditor');

        const semanticPresetMap = {
            'Purpose': { dot: '#ef4444', bg: 'rgba(239,68,68,0.16)', text: '#ef4444' },
            'Result': { dot: '#ef4444', bg: 'rgba(239,68,68,0.16)', text: '#ef4444' },
            'Distinct': { dot: '#ef4444', bg: 'rgba(239,68,68,0.16)', text: '#ef4444' },
            'Means/Manner': { dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)', text: '#3b82f6' },
            'Affirmation': { dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)', text: '#3b82f6' },
            'Negation': { dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)', text: '#3b82f6' },
            'Elaboration': { dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)', text: '#3b82f6' },
            'Restatement': { dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)', text: '#3b82f6' },
            'Apposition': { dot: '#d4b483', bg: 'rgba(212,180,131,0.22)', text: '#c9a66b' },
            'Series': { dot: '#22c55e', bg: 'rgba(34,197,94,0.16)', text: '#22c55e' },
            'Coordinate': { dot: '#22c55e', bg: 'rgba(34,197,94,0.16)', text: '#22c55e' },
            'Concessive': { dot: '#991b1b', bg: 'rgba(153,27,27,0.22)', text: '#e11d48' },
            'Contrary': { dot: '#991b1b', bg: 'rgba(153,27,27,0.22)', text: '#e11d48' }
        };

        // Direct EMTV English-to-Greek Strong's & Synonym Bridge
        const emtvDirectStrongsBoost = {
            'bondservant': ['G1401', 'G1398', 'G3816'],
            'bondservants': ['G1401', 'G1398'],
            'servant': ['G1401', 'G1249', 'G3816', 'G2324'],
            'apostle': ['G652'],
            'apostles': ['G652'],
            'obtained': ['G2975', 'G2865', 'G5177', 'G2147'],
            'precious': ['G2472', 'G5093'],
            'like': ['G2472', 'G3664'],
            'faith': ['G4102'],
            'righteousness': ['G1343'],
            'savior': ['G4990'],
            'grace': ['G5485'],
            'peace': ['G1515'],
            'multiplied': ['G4129'],
            'knowledge': ['G1922', 'G1108'],
            'divine': ['G2304'],
            'power': ['G1411', 'G1849'],
            'godliness': ['G2150'],
            'glory': ['G1391'],
            'virtue': ['G703'],
            'promises': ['G1862'],
            'partakers': ['G2844', 'G3353'],
            'nature': ['G5449'],
            'corruption': ['G5356'],
            'lust': ['G1939'],
            'fathered': ['G1080'],
            'begotten': ['G1080', 'G3439'],
            'betrothed': ['G3423']
        };

        const emtvToThayersSynonyms = {
            'bondservant': ['bondservant', 'bondman', 'slave', 'servant'],
            'bondservants': ['bondservant', 'bondmen', 'bondman', 'slaves', 'slave', 'servants', 'servant'],
            'obtained': ['obtain', 'obtained', 'lot', 'attain', 'receive'],
            'fathered': ['begat', 'beget', 'begotten', 'father'],
            'begotten': ['begotten', 'beget', 'begat', 'born'],
            'betrothed': ['betrothed', 'espoused', 'affianced'],
            'midst': ['midst', 'middle', 'among'],
            'behold': ['behold', 'lo', 'see'],
            'righteous': ['righteous', 'just', 'upright'],
            'iniquity': ['iniquity', 'unrighteousness', 'lawlessness'],
            'lovingkindness': ['lovingkindness', 'mercy', 'kindness'],
            'propitiation': ['propitiation', 'expiation', 'mercy-seat'],
            'steward': ['steward', 'manager', 'overseer'],
            'partakers': ['partaker', 'partakers', 'sharer', 'partner', 'fellowship']
        };

        const bibleBooksList = [
            { name: 'Genesis', slug: 'genesis', num: 1, aliases: ['genesis', 'gen', 'ge', 'gn'] },
            { name: 'Exodus', slug: 'exodus', num: 2, aliases: ['exodus', 'exod', 'ex', 'exo'] },
            { name: 'Leviticus', slug: 'leviticus', num: 3, aliases: ['leviticus', 'lev', 'le', 'lv'] },
            { name: 'Numbers', slug: 'numbers', num: 4, aliases: ['numbers', 'num', 'nu', 'nm'] },
            { name: 'Deuteronomy', slug: 'deuteronomy', num: 5, aliases: ['deuteronomy', 'deut', 'dt', 'de'] },
            { name: 'Joshua', slug: 'joshua', num: 6, aliases: ['joshua', 'josh', 'jos'] },
            { name: 'Judges', slug: 'judges', num: 7, aliases: ['judges', 'judg', 'jdg'] },
            { name: 'Ruth', slug: 'ruth', num: 8, aliases: ['ruth', 'ru', 'rth'] },
            { name: '1 Samuel', slug: '1_samuel', num: 9, aliases: ['1samuel', '1sam', '1sa', '1sm'] },
            { name: '2 Samuel', slug: '2_samuel', num: 10, aliases: ['2samuel', '2sam', '2sa', '2sm'] },
            { name: '1 Kings', slug: '1_kings', num: 11, aliases: ['1kings', '1kgs', '1ki'] },
            { name: '2 Kings', slug: '2_kings', num: 12, aliases: ['2kings', '2kgs', '2ki'] },
            { name: '1 Chronicles', slug: '1_chronicles', num: 13, aliases: ['1chronicles', '1chr', '1ch'] },
            { name: '2 Chronicles', slug: '2_chronicles', num: 14, aliases: ['2chronicles', '2chr', '2ch'] },
            { name: 'Ezra', slug: 'ezra', num: 15, aliases: ['ezra', 'ezr'] },
            { name: 'Nehemiah', slug: 'nehemiah', num: 16, aliases: ['nehemiah', 'neh', 'ne'] },
            { name: 'Esther', slug: 'esther', num: 17, aliases: ['esther', 'esth', 'est'] },
            { name: 'Job', slug: 'job', num: 18, aliases: ['job', 'jb'] },
            { name: 'Psalms', slug: 'psalms', num: 19, aliases: ['psalms', 'psalm', 'ps', 'psa'] },
            { name: 'Proverbs', slug: 'proverbs', num: 20, aliases: ['proverbs', 'prov', 'pr', 'prv'] },
            { name: 'Ecclesiastes', slug: 'ecclesiastes', num: 21, aliases: ['ecclesiastes', 'eccl', 'ecc', 'ec'] },
            { name: 'Song of Solomon', slug: 'songs', num: 22, aliases: ['songofsolomon', 'song', 'songs', 'sos', 'cant'] },
            { name: 'Isaiah', slug: 'isaiah', num: 23, aliases: ['isaiah', 'isa', 'is'] },
            { name: 'Jeremiah', slug: 'jeremiah', num: 24, aliases: ['jeremiah', 'jer', 'je'] },
            { name: 'Lamentations', slug: 'lamentations', num: 25, aliases: ['lamentations', 'lam', 'la'] },
            { name: 'Ezekiel', slug: 'ezekiel', num: 26, aliases: ['ezekiel', 'ezek', 'eze'] },
            { name: 'Daniel', slug: 'daniel', num: 27, aliases: ['daniel', 'dan', 'da', 'dn'] },
            { name: 'Hosea', slug: 'hosea', num: 28, aliases: ['hosea', 'hos', 'ho'] },
            { name: 'Joel', slug: 'joel', num: 29, aliases: ['joel', 'jl', 'joe'] },
            { name: 'Amos', slug: 'amos', num: 30, aliases: ['amos', 'am'] },
            { name: 'Obadiah', slug: 'obadiah', num: 31, aliases: ['obadiah', 'obad', 'ob'] },
            { name: 'Jonah', slug: 'jonah', num: 32, aliases: ['jonah', 'jon', 'jnh'] },
            { name: 'Micah', slug: 'micah', num: 33, aliases: ['micah', 'mic', 'mi'] },
            { name: 'Nahum', slug: 'nahum', num: 34, aliases: ['nahum', 'nah', 'na'] },
            { name: 'Habakkuk', slug: 'habakkuk', num: 35, aliases: ['habakkuk', 'hab', 'hb'] },
            { name: 'Zephaniah', slug: 'zephaniah', num: 36, aliases: ['zephaniah', 'zeph', 'zep'] },
            { name: 'Haggai', slug: 'haggai', num: 37, aliases: ['haggai', 'hag', 'hg'] },
            { name: 'Zechariah', slug: 'zechariah', num: 38, aliases: ['zechariah', 'zech', 'zec'] },
            { name: 'Malachi', slug: 'malachi', num: 39, aliases: ['malachi', 'mal', 'ml'] },
            { name: 'Matthew', slug: 'matthew', num: 40, aliases: ['matthew', 'matt', 'mt', 'mat'] },
            { name: 'Mark', slug: 'mark', num: 41, aliases: ['mark', 'mk', 'mrk', 'mar'] },
            { name: 'Luke', slug: 'luke', num: 42, aliases: ['luke', 'lk', 'luk'] },
            { name: 'John', slug: 'john', num: 43, aliases: ['john', 'jhn', 'jn', 'joh'] },
            { name: 'Acts', slug: 'acts', num: 44, aliases: ['acts', 'act', 'ac'] },
            { name: 'Romans', slug: 'romans', num: 45, aliases: ['romans', 'rom', 'ro', 'rm'] },
            { name: '1 Corinthians', slug: '1_corinthians', num: 46, aliases: ['1corinthians', '1cor', '1co'] },
            { name: '2 Corinthians', slug: '2_corinthians', num: 47, aliases: ['2corinthians', '2cor', '2co'] },
            { name: 'Galatians', slug: 'galatians', num: 48, aliases: ['galatians', 'gal', 'ga'] },
            { name: 'Ephesians', slug: 'ephesians', num: 49, aliases: ['ephesians', 'eph', 'ep'] },
            { name: 'Philippians', slug: 'philippians', num: 50, aliases: ['philippians', 'php', 'phil', 'pp'] },
            { name: 'Colossians', slug: 'colossians', num: 51, aliases: ['colossians', 'col', 'co'] },
            { name: '1 Thessalonians', slug: '1_thessalonians', num: 52, aliases: ['1thessalonians', '1thess', '1th', '1thes'] },
            { name: '2 Thessalonians', slug: '2_thessalonians', num: 53, aliases: ['2thessalonians', '2thess', '2th', '2thes'] },
            { name: '1 Timothy', slug: '1_timothy', num: 54, aliases: ['1timothy', '1tim', '1ti'] },
            { name: '2 Timothy', slug: '2_timothy', num: 55, aliases: ['2timothy', '2tim', '2ti'] },
            { name: 'Titus', slug: 'titus', num: 56, aliases: ['titus', 'tit', 'ti'] },
            { name: 'Philemon', slug: 'philemon', num: 57, aliases: ['philemon', 'phlm', 'phm'] },
            { name: 'Hebrews', slug: 'hebrews', num: 58, aliases: ['hebrews', 'heb', 'he'] },
            { name: 'James', slug: 'james', num: 59, aliases: ['james', 'jas', 'jam', 'jm'] },
            { name: '1 Peter', slug: '1_peter', num: 60, aliases: ['1peter', '1pet', '1pe', '1pt'] },
            { name: '2 Peter', slug: '2_peter', num: 61, aliases: ['2peter', '2pet', '2pe', '2pt'] },
            { name: '1 John', slug: '1_john', num: 62, aliases: ['1john', '1jhn', '1jn', '1jo'] },
            { name: '2 John', slug: '2_john', num: 63, aliases: ['2john', '2jhn', '2jn', '2jo'] },
            { name: '3 John', slug: '3_john', num: 64, aliases: ['3john', '3jhn', '3jn', '3jo'] },
            { name: 'Jude', slug: 'jude', num: 65, aliases: ['jude', 'jud', 'jd'] },
            { name: 'Revelation', slug: 'revelation', num: 66, aliases: ['revelation', 'rev', 're', 'rv'] }
        ];

        const bookNumberMap = {};
        bibleBooksList.forEach(b => {
            bookNumberMap[b.name.toLowerCase().replace(/\s+/g, '')] = b.num;
            b.aliases.forEach(a => { bookNumberMap[a] = b.num; });
        });

        /* =========================================================================
           PERSISTENT BROWSER CACHE (IndexedDB) + CLEANUP OF OLD BINARY CACHE
           ========================================================================= */
        function openLexFlowCacheDB() {
            return new Promise((resolve, reject) => {
                const req = indexedDB.open('LexFlowCleanCacheV3', 1);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains('files')) {
                        db.createObjectStore('files');
                    }
                };
                req.onsuccess = (e) => resolve(e.target.result);
                req.onerror = (e) => reject(e.target.error);
            });
        }

        // Delete the old database that held the garbled binary Thayer's file
        try { indexedDB.deleteDatabase('LexFlowAssetCacheDB'); } catch (e) {}

        async function getCachedFileData(key) {
            try {
                const db = await openLexFlowCacheDB();
                return new Promise((resolve) => {
                    const tx = db.transaction('files', 'readonly');
                    const req = tx.objectStore('files').get(key);
                    req.onsuccess = () => resolve(req.result || null);
                    req.onerror = () => resolve(null);
                });
            } catch (e) {
                return null;
            }
        }

        async function setCachedFileData(key, value) {
            try {
                const db = await openLexFlowCacheDB();
                const tx = db.transaction('files', 'readwrite');
                tx.objectStore('files').put(value, key);
            } catch (e) {}
        }

        /* =========================================================================
           DIRECT SRGNT (.tsv) & EMTV (.xml) FULL-DOCUMENT WORKSPACE ENGINE
           ========================================================================= */

        function escapeHtmlText(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        }

        function parseScriptureReference(inputStr) {
            const raw = (inputStr || '').trim();
            if (!raw) return null;
            const match = raw.match(/^([1-3]?\s*[a-zA-Z\s\.]+?)(?:\s*(\d+)(?:\s*:\s*(\d+)(?:\s*[-–—]\s*(\d+))?)?)?$/);
            if (!match) return null;

            const bookKey = match[1].toLowerCase().replace(/[\s\.]+/g, '');
            const chapter = match[2] ? parseInt(match[2], 10) : 1;
            const startVerse = match[3] ? parseInt(match[3], 10) : 1;
            const endVerse = match[4] ? parseInt(match[4], 10) : (match[3] ? startVerse : 200);

            const bookObj = bibleBooksList.find(b =>
                b.aliases.includes(bookKey) ||
                b.name.toLowerCase().replace(/\s+/g, '') === bookKey ||
                b.name.toLowerCase().replace(/\s+/g, '').startsWith(bookKey)
            );
            if (!bookObj) return null;

            return {
                bookObj,
                bookNum: bookObj.num,
                ntIndex: bookObj.num - 39,
                bookName: bookObj.name,
                chapter,
                startVerse,
                endVerse: Math.max(startVerse, endVerse)
            };
        }

        const FULL_66_ENGLISH_SLUGS = ['BSB', 'ULT', 'MSB', 'LSV', 'FBV', 'NET', 'LEB', 'KJV', 'WEB', 'ASV', 'YLT'];
        const HELLOAO_TRANSLATION_IDS = {
            BSB: ['BSB'],
            ULT: ['eng_ult', 'eng_ulb'],
            MSB: ['eng_msb'],
            LSV: ['eng_lsv'],
            FBV: ['eng_fbv'],
            NET: ['eng_net'],
            WEB: ['eng_webp', 'eng_web'],
            KJV: ['eng_kjv'],
            ASV: ['eng_asv']
        };
        const THIAGOBODRUK_JSON_IDS = {
            LEB: 'en_leb',
            MSB: 'en_mbsb',
            LSV: 'en_lsv',
            WEB: 'en_web',
            KJV: 'en_kjv',
            ASV: 'en_asv',
            YLT: 'en_ylt'
        };
        const USFM_BOOK_CODE_TO_NUM = {
            GEN:1, EXO:2, LEV:3, NUM:4, DEU:5, JOS:6, JDG:7, RUT:8, '1SA':9, '2SA':10,
            '1KI':11, '2KI':12, '1CH':13, '2CH':14, EZR:15, NEH:16, EST:17, JOB:18, PSA:19, PRO:20,
            ECC:21, SNG:22, ISA:23, JER:24, LAM:25, EZK:26, DAN:27, HOS:28, JOL:29, AMO:30,
            OBA:31, JON:32, MIC:33, NAM:34, HAB:35, ZEP:36, HAG:37, ZEC:38, MAL:39,
            MAT:40, MRK:41, LUK:42, JHN:43, ACT:44, ROM:45, '1CO':46, '2CO':47, GAL:48, EPH:49,
            PHP:50, COL:51, '1TH':52, '2TH':53, '1TI':54, '2TI':55, TIT:56, PHM:57, HEB:58, JAS:59,
            '1PE':60, '2PE':61, '1JN':62, '2JN':63, '3JN':64, JUD:65, REV:66
        };
        const DOOR43_ULT_BOOK_FILES = [
            '', '01-GEN.usfm','02-EXO.usfm','03-LEV.usfm','04-NUM.usfm','05-DEU.usfm','06-JOS.usfm','07-JDG.usfm','08-RUT.usfm','09-1SA.usfm','10-2SA.usfm',
            '11-1KI.usfm','12-2KI.usfm','13-1CH.usfm','14-2CH.usfm','15-EZR.usfm','16-NEH.usfm','17-EST.usfm','18-JOB.usfm','19-PSA.usfm','20-PRO.usfm',
            '21-ECC.usfm','22-SNG.usfm','23-ISA.usfm','24-JER.usfm','25-LAM.usfm','26-EZK.usfm','27-DAN.usfm','28-HOS.usfm','29-JOL.usfm','30-AMO.usfm',
            '31-OBA.usfm','32-JON.usfm','33-MIC.usfm','34-NAM.usfm','35-HAB.usfm','36-ZEP.usfm','37-HAG.usfm','38-ZEC.usfm','39-MAL.usfm',
            '41-MAT.usfm','42-MRK.usfm','43-LUK.usfm','44-JHN.usfm','45-ACT.usfm','46-ROM.usfm','47-1CO.usfm','48-2CO.usfm','49-GAL.usfm','50-EPH.usfm',
            '51-PHP.usfm','52-COL.usfm','53-1TH.usfm','54-2TH.usfm','55-1TI.usfm','56-2TI.usfm','57-TIT.usfm','58-PHM.usfm','59-HEB.usfm','60-JAS.usfm',
            '61-1PE.usfm','62-2PE.usfm','63-1JN.usfm','64-2JN.usfm','65-3JN.usfm','66-JUD.usfm','67-REV.usfm'
        ];
        const BIBLE_VERSION_CATALOG = [
            { value: 'BSB',   label: 'BSB — Berean Standard Bible (Public Domain)' },
            { value: 'ULT',   label: 'ULT — unfoldingWord Literal Text (SRGNT/UHB Aligned · CC BY-SA)' },
            { value: 'MSB',   label: 'MSB — Majority Standard Bible (Public Domain)' },
            { value: 'LSV',   label: 'LSV — Literal Standard Version (CC BY-SA)' },
            { value: 'FBV',   label: 'FBV — Free Bible Version (CC BY-SA)' },
            { value: 'NET',   label: 'NET — NET Bible® (Non-Commercial)' },
            { value: 'LEB',   label: 'LEB — Lexham English Bible (Non-Commercial)' },
            { value: 'WEB',   label: 'WEB — World English Bible (Public Domain)' },
            { value: 'KJV',   label: 'KJV — King James Version (Public Domain)' },
            { value: 'ASV',   label: 'ASV — American Standard Version (Public Domain)' },
            { value: 'YLT',   label: "YLT — Young's Literal Translation (Public Domain)" },
            { value: 'EMTV',  label: 'EMTV — English Majority Text NT (+ BSB OT)' },
            { value: 'SBLGNT',label: 'SBLGNT / WLC — SBL Greek NT (CC BY 4.0) & Hebrew OT' },
            { value: 'SRGNT', label: 'SRGNT / WLC — Statistical Restoration Greek NT (CC BY 4.0) & Hebrew OT' }
        ];
        const BIBLE_VERSION_MAP = {};
        BIBLE_VERSION_CATALOG.forEach(item => { BIBLE_VERSION_MAP[item.value] = item; });

        function normalizeBibleVersionOrder(orderArr) {
            const seen = new Set();
            const out = [];
            if (Array.isArray(orderArr)) {
                orderArr.forEach(raw => {
                    const code = String(raw || '').trim().toUpperCase();
                    if (BIBLE_VERSION_MAP[code] && !seen.has(code)) {
                        seen.add(code);
                        out.push(code);
                    }
                });
            }
            BIBLE_VERSION_CATALOG.forEach(item => {
                if (!seen.has(item.value)) {
                    seen.add(item.value);
                    out.push(item.value);
                }
            });
            return out;
        }

        function loadSavedBibleVersionOrder() {
            try {
                const raw = localStorage.getItem('lexflow_bible_version_order_v1');
                if (raw) return normalizeBibleVersionOrder(JSON.parse(raw));
            } catch (e) {}
            return normalizeBibleVersionOrder(null);
        }

        let bibleVersionOrder = loadSavedBibleVersionOrder();
        let bibleOrderUpdatedAt = parseInt(localStorage.getItem('lexflow_bible_order_updated_at_v1') || '0', 10) || 0;
        let hasExplicitSessionBibleSwitch = false;

        function getPreferredBibleVersion() {
            return (bibleVersionOrder && bibleVersionOrder[0]) || 'BSB';
        }

        function saveBibleVersionOrderLocal(newOrder, tsOverride = null) {
            bibleVersionOrder = normalizeBibleVersionOrder(newOrder);
            if (tsOverride !== null) {
                bibleOrderUpdatedAt = Number(tsOverride) || Date.now();
            }
            try {
                localStorage.setItem('lexflow_bible_version_order_v1', JSON.stringify(bibleVersionOrder));
                localStorage.setItem('lexflow_bible_order_updated_at_v1', String(bibleOrderUpdatedAt || 0));
            } catch (e) {}
            syncNativeSelectOptionOrder();
            try {
                window.dispatchEvent(new CustomEvent('lexflow:bibleOrderChanged', {
                    detail: {
                        order: bibleVersionOrder.slice(),
                        preferred: getPreferredBibleVersion()
                    }
                }));
            } catch (e) {}
        }

        function syncNativeSelectOptionOrder() {
            const otSel = document.getElementById('otVersionSelect');
            if (!otSel) return;
            const prevVal = otSel.value;
            otSel.innerHTML = '';
            bibleVersionOrder.forEach((code, idx) => {
                const meta = BIBLE_VERSION_MAP[code];
                if (!meta) return;
                const opt = document.createElement('option');
                opt.value = meta.value;
                opt.textContent = idx === 0 ? `★ ${meta.label}` : meta.label;
                otSel.appendChild(opt);
            });
            if (prevVal && BIBLE_VERSION_MAP[prevVal]) otSel.value = prevVal;
        }

        const ORIGINAL_GREEK_SLUGS = ['SBLGNT', 'SRGNT'];
        const initialPreferred = getPreferredBibleVersion();
        const storedGreekRaw = (localStorage.getItem('lexflow_greek_edition') || '').toUpperCase();
        let currentOriginalGreekSlug = ORIGINAL_GREEK_SLUGS.includes(storedGreekRaw)
            ? storedGreekRaw
            : (ORIGINAL_GREEK_SLUGS.includes(initialPreferred) ? initialPreferred : 'SRGNT');
        const storedOtRaw = (localStorage.getItem('lexflow_ot_version') || '').toUpperCase();
        let currentOtVersionSlug = storedOtRaw || (!ORIGINAL_GREEK_SLUGS.includes(initialPreferred) ? initialPreferred : 'BSB');
        if (currentOtVersionSlug === 'NKJV' || (!FULL_66_ENGLISH_SLUGS.includes(currentOtVersionSlug) && currentOtVersionSlug !== 'EMTV' && !ORIGINAL_GREEK_SLUGS.includes(currentOtVersionSlug))) {
            currentOtVersionSlug = (!ORIGINAL_GREEK_SLUGS.includes(initialPreferred) ? initialPreferred : 'BSB');
            localStorage.setItem('lexflow_ot_version', currentOtVersionSlug);
        }
        // If the user's #1 Preferred Bible is SBLGNT or SRGNT and they didn't explicitly have another active corpus saved, honor it on boot!
        if (!localStorage.getItem('lexflow_activeCorpus') && ORIGINAL_GREEK_SLUGS.includes(initialPreferred)) {
            currentCorpusType = 'srgnt';
            currentOriginalGreekSlug = initialPreferred;
        }
        function getActiveBiblePickerCode() {
            return (wasOriginalLoadedBeforeParallel || currentCorpusType === 'srgnt')
                ? (currentOriginalGreekSlug === 'SBLGNT' ? 'SBLGNT' : 'SRGNT')
                : currentOtVersionSlug;
        }

        // Custom Drag-and-Drop Bible Picker Popover Engine
        let lfBibleDragFromIdx = -1;
        let lfBibleDragOverIdx = -1;
        let lfBibleDragOverPos = 'above';

        function ensureBiblePickerMenuDom() {
            let menu = document.getElementById('lfBiblePickerMenu');
            if (menu) return menu;
            menu = document.createElement('div');
            menu.id = 'lfBiblePickerMenu';
            menu.setAttribute('role', 'listbox');
            menu.setAttribute('aria-label', 'Bible Translations — Drag to reorder and set Preferred Bible');
            menu.innerHTML = `
                <div class="lf-bp-head">
                    <span><strong style="color:#4f46e5;" class="dark:!text-indigo-300">⋮⋮ Drag</strong> any Bible to the top to set your <strong>★ Preferred</strong></span>
                    <span id="lfBpSyncBadge" style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(16,185,129,0.14);color:#059669;">Local</span>
                </div>
                <div id="lfBiblePickerList" class="lf-bp-list custom-scrollbar"></div>
            `;
            document.body.appendChild(menu);

            document.addEventListener('click', (e) => {
                if (!menu.classList.contains('open')) return;
                if (e.target && e.target.closest && (e.target.closest('#lfBiblePickerMenu') || e.target.closest('#lfBiblePickerBtn') || e.target.closest('#lfStudioBibleBtn'))) return;
                closePreferredBiblePickerMenu();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && menu.classList.contains('open')) closePreferredBiblePickerMenu();
            });
            window.addEventListener('resize', () => {
                if (menu.classList.contains('open')) positionBiblePickerMenu();
            }, { passive: true });

            return menu;
        }

        let lastBiblePickerAnchorEl = null;
        function positionBiblePickerMenu(anchorOverride = null) {
            if (anchorOverride && anchorOverride.getBoundingClientRect) {
                lastBiblePickerAnchorEl = anchorOverride;
            }
            const nativeBtn = document.getElementById('lfBiblePickerBtn');
            const studioBtn = document.getElementById('lfStudioBibleBtn');
            let btn = lastBiblePickerAnchorEl;
            if (!btn || !btn.isConnected || btn.getBoundingClientRect().width === 0) {
                btn = (nativeBtn && nativeBtn.getBoundingClientRect().width > 0) ? nativeBtn : (studioBtn || nativeBtn);
            }
            const menu = document.getElementById('lfBiblePickerMenu');
            if (!btn || !menu) return;
            const r = btn.getBoundingClientRect();
            const menuW = Math.min(430, window.innerWidth * 0.94);
            let left = r.left;
            if (left + menuW > window.innerWidth - 10) left = Math.max(10, window.innerWidth - menuW - 10);
            const top = Math.min(window.innerHeight - 180, r.bottom + 6);
            menu.style.left = `${Math.round(left)}px`;
            menu.style.top = `${Math.round(top)}px`;
            menu.style.width = `${Math.round(menuW)}px`;
        }

        function updatePreferredBiblePickerButtonUI(activeCode) {
            const btnLbl = document.getElementById('lfBiblePickerBtnLabel');
            const btnStar = document.getElementById('lfBiblePickerBtnStar');
            const meta = BIBLE_VERSION_MAP[activeCode] || BIBLE_VERSION_CATALOG[0];
            const isPref = (activeCode === getPreferredBibleVersion());
            if (btnLbl && meta) btnLbl.textContent = meta.label;
            if (btnStar) btnStar.style.display = isPref ? 'inline' : 'none';
            const stLbl = document.getElementById('lfStudioBibleLabel');
            const stStar = document.getElementById('lfStudioBibleStar');
            if (stLbl) stLbl.textContent = activeCode || 'BSB';
            if (stStar) stStar.style.display = isPref ? 'inline' : 'none';
        }

        function reorderBibleVersionList(fromIdx, toIdx, autoLoadIfTopChanged = true) {
            if (fromIdx < 0 || toIdx < 0 || fromIdx >= bibleVersionOrder.length || toIdx >= bibleVersionOrder.length || fromIdx === toIdx) {
                return;
            }
            const prevTop = bibleVersionOrder[0];
            const nextOrder = bibleVersionOrder.slice();
            const [moved] = nextOrder.splice(fromIdx, 1);
            nextOrder.splice(toIdx, 0, moved);

            const nowTs = Date.now();
            if (typeof markExplicitUserModification === 'function') markExplicitUserModification();
            saveBibleVersionOrderLocal(nextOrder, nowTs);
            const newTop = bibleVersionOrder[0];

            renderPreferredBiblePickerList();
            const activeCode = getActiveBiblePickerCode();
            updatePreferredBiblePickerButtonUI(activeCode);

            // If a new Bible was dragged/starred into the #1 Preferred slot, load it immediately & sync to cloud!
            if (autoLoadIfTopChanged && newTop !== prevTop) {
                if (newTop !== activeCode) {
                    hasExplicitSessionBibleSwitch = true;
                    changeEnglishOtVersion(newTop);
                } else {
                    if (typeof saveUniversalProfileState === 'function') saveUniversalProfileState({ forceLiveSave: true });
                    if (currentSignedInAccount && currentSignedInAccount.accountId && typeof syncAccountWithCloudSql === 'function') {
                        syncAccountWithCloudSql(false, false).catch(() => {});
                    }
                }
                if (typeof showSettingsSyncStatus === 'function') {
                    showSettingsSyncStatus(`★ "${newTop}" is now your Preferred Bible and synced!`);
                }
                if (globalSaveStatus) {
                    globalSaveStatus.textContent = `★ Preferred: ${newTop}`;
                    setTimeout(() => { globalSaveStatus.textContent = 'Auto-saved'; }, 2400);
                }
            } else {
                if (typeof saveUniversalProfileState === 'function') saveUniversalProfileState({ forceLiveSave: true });
                if (currentSignedInAccount && currentSignedInAccount.accountId && typeof syncAccountWithCloudSql === 'function') {
                    syncAccountWithCloudSql(false, false).catch(() => {});
                }
            }
        }

        function clearBibleDropIndicators() {
            const listEl = document.getElementById('lfBiblePickerList');
            if (!listEl) return;
            listEl.querySelectorAll('.lf-bp-item').forEach(el => {
                el.classList.remove('drop-above', 'drop-below', 'is-dragging');
            });
        }

        function startTouchPointerReorderBible(rowEl, fromIdx, startEvt) {
            const listEl = document.getElementById('lfBiblePickerList');
            if (!listEl) return;
            startEvt.preventDefault();
            startEvt.stopPropagation();
            rowEl.classList.add('is-dragging');

            let targetIdx = fromIdx;
            const getClientY = (ev) => (ev.touches && ev.touches[0]) ? ev.touches[0].clientY : ev.clientY;

            const onMove = (ev) => {
                if (ev.cancelable) ev.preventDefault();
                const y = getClientY(ev);
                const rows = Array.from(listEl.querySelectorAll('.lf-bp-item'));
                rows.forEach(r => r.classList.remove('drop-above', 'drop-below'));
                for (let i = 0; i < rows.length; i++) {
                    const rect = rows[i].getBoundingClientRect();
                    if (y >= rect.top && y <= rect.bottom) {
                        const mid = rect.top + rect.height / 2;
                        if (y < mid) {
                            rows[i].classList.add('drop-above');
                            targetIdx = i;
                        } else {
                            rows[i].classList.add('drop-below');
                            targetIdx = Math.min(rows.length - 1, i + (fromIdx > i ? 1 : 0));
                        }
                        break;
                    } else if (i === 0 && y < rect.top) {
                        rows[0].classList.add('drop-above');
                        targetIdx = 0;
                        break;
                    } else if (i === rows.length - 1 && y > rect.bottom) {
                        rows[rows.length - 1].classList.add('drop-below');
                        targetIdx = rows.length - 1;
                        break;
                    }
                }
            };

            const onEnd = () => {
                window.removeEventListener('touchmove', onMove, { passive: false });
                window.removeEventListener('touchend', onEnd);
                window.removeEventListener('touchcancel', onEnd);
                clearBibleDropIndicators();
                if (targetIdx !== fromIdx) {
                    reorderBibleVersionList(fromIdx, targetIdx, true);
                }
            };

            window.addEventListener('touchmove', onMove, { passive: false });
            window.addEventListener('touchend', onEnd);
            window.addEventListener('touchcancel', onEnd);
        }

        function renderPreferredBiblePickerList() {
            const menu = ensureBiblePickerMenuDom();
            const listEl = menu.querySelector('#lfBiblePickerList');
            const syncBadge = menu.querySelector('#lfBpSyncBadge');
            if (!listEl) return;

            if (syncBadge) {
                const signedIn = Boolean(typeof currentSignedInAccount !== 'undefined' && currentSignedInAccount && currentSignedInAccount.accountId);
                syncBadge.textContent = signedIn ? '☁ Cloud Synced' : 'Saved Locally';
                syncBadge.style.background = signedIn ? 'rgba(16, 185, 129, 0.16)' : 'rgba(148, 163, 184, 0.18)';
                syncBadge.style.color = signedIn ? '#059669' : '#64748b';
            }

            const activeCode = getActiveBiblePickerCode();
            listEl.innerHTML = '';

            bibleVersionOrder.forEach((code, idx) => {
                const meta = BIBLE_VERSION_MAP[code];
                if (!meta) return;
                const isPreferred = (idx === 0);
                const isActive = (code === activeCode);

                const row = document.createElement('div');
                row.className = `lf-bp-item${isActive ? ' is-active' : ''}${isPreferred ? ' is-preferred' : ''}`;
                row.draggable = true;
                row.dataset.index = String(idx);
                row.dataset.code = code;
                row.setAttribute('role', 'option');
                row.setAttribute('aria-selected', String(isActive));

                row.innerHTML = `
                    <span class="lf-bp-handle" title="Drag up/down to reorder (top item = Preferred Bible)">⋮⋮</span>
                    <span class="lf-bp-check">${isActive ? '✓' : ''}</span>
                    <span class="lf-bp-text">${escapeHtmlText(meta.label)}</span>
                    ${isPreferred
                        ? '<span class="lf-bp-pref-badge" title="Your Preferred default Bible (syncs across browsers &amp; devices)">★ Preferred</span>'
                        : '<button type="button" class="lf-bp-star-btn" title="Move to top as Preferred Bible">☆</button>'
                    }
                `;

                const handleEl = row.querySelector('.lf-bp-handle');
                handleEl.addEventListener('click', (e) => e.stopPropagation());
                handleEl.addEventListener('touchstart', (e) => startTouchPointerReorderBible(row, idx, e), { passive: false });

                const starBtn = row.querySelector('.lf-bp-star-btn');
                if (starBtn) {
                    starBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        reorderBibleVersionList(idx, 0, true);
                    });
                }

                // Desktop HTML5 Drag-and-Drop
                row.addEventListener('dragstart', (e) => {
                    lfBibleDragFromIdx = idx;
                    row.classList.add('is-dragging');
                    try {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', code);
                    } catch (err) {}
                });
                row.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    if (lfBibleDragFromIdx === -1 || lfBibleDragFromIdx === idx) return;
                    try { e.dataTransfer.dropEffect = 'move'; } catch (err) {}
                    const rect = row.getBoundingClientRect();
                    const isAbove = (e.clientY < rect.top + rect.height / 2);
                    lfBibleDragOverIdx = idx;
                    lfBibleDragOverPos = isAbove ? 'above' : 'below';
                    listEl.querySelectorAll('.lf-bp-item').forEach(el => el.classList.remove('drop-above', 'drop-below'));
                    row.classList.add(isAbove ? 'drop-above' : 'drop-below');
                });
                row.addEventListener('dragleave', () => {
                    row.classList.remove('drop-above', 'drop-below');
                });
                row.addEventListener('drop', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const fromI = lfBibleDragFromIdx;
                    let toI = idx;
                    if (lfBibleDragOverPos === 'below' && fromI > idx) toI = idx + 1;
                    else if (lfBibleDragOverPos === 'above' && fromI < idx) toI = idx - 1;
                    lfBibleDragFromIdx = -1;
                    lfBibleDragOverIdx = -1;
                    clearBibleDropIndicators();
                    if (fromI !== -1 && fromI !== toI) {
                        reorderBibleVersionList(fromI, Math.max(0, Math.min(bibleVersionOrder.length - 1, toI)), true);
                    }
                });
                row.addEventListener('dragend', () => {
                    lfBibleDragFromIdx = -1;
                    lfBibleDragOverIdx = -1;
                    clearBibleDropIndicators();
                });

                // Click row -> switch active Bible immediately
                row.addEventListener('click', (e) => {
                    if (e.target && e.target.closest && e.target.closest('.lf-bp-handle, .lf-bp-star-btn')) return;
                    closePreferredBiblePickerMenu();
                    hasExplicitSessionBibleSwitch = true;
                    changeBibleCorpusSelection(code);
                });

                listEl.appendChild(row);
            });
        }

        function togglePreferredBiblePickerMenu(ev) {
            if (ev) { ev.preventDefault(); ev.stopPropagation(); }
            const anchorEl = (ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect) ? ev.currentTarget : null;
            const menu = ensureBiblePickerMenuDom();
            if (menu.classList.contains('open')) {
                closePreferredBiblePickerMenu();
            } else {
                renderPreferredBiblePickerList();
                positionBiblePickerMenu(anchorEl);
                menu.classList.add('open');
            }
        }

        function closePreferredBiblePickerMenu() {
            const menu = document.getElementById('lfBiblePickerMenu');
            if (menu) menu.classList.remove('open');
        }
        window.togglePreferredBiblePickerMenu = togglePreferredBiblePickerMenu;
        window.closePreferredBiblePickerMenu = closePreferredBiblePickerMenu;
        window.getPreferredBibleVersion = getPreferredBibleVersion;
        window.getBibleVersionOrder = () => normalizeBibleVersionOrder(bibleVersionOrder);

        function updateCorpusUIButtons(displayCorpusOverride = null) {
            const effectiveCorpus = displayCorpusOverride || (wasOriginalLoadedBeforeParallel ? 'srgnt' : currentCorpusType);
            const btnSrgnt = document.getElementById('btnLoadSrgnt');
            const btnEmtv = document.getElementById('btnLoadEmtv');
            const badge = document.getElementById('activeCorpusBadge');
            const otSel = document.getElementById('otVersionSelect');
            const desiredSelectVal = (effectiveCorpus === 'srgnt')
                ? (currentOriginalGreekSlug === 'SBLGNT' ? 'SBLGNT' : 'SRGNT')
                : currentOtVersionSlug;
            syncNativeSelectOptionOrder();
            if (otSel && otSel.value !== desiredSelectVal) {
                otSel.value = desiredSelectVal;
            }
            updatePreferredBiblePickerButtonUI(desiredSelectVal);
            if (btnSrgnt && btnEmtv) {
                if (effectiveCorpus === 'srgnt') {
                    btnSrgnt.className = 'text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-2.5 py-1 rounded transition shadow-sm ring-2 ring-indigo-400';
                    btnEmtv.className = 'text-xs bg-sky-600/80 hover:bg-sky-700 text-white font-semibold px-2.5 py-1 rounded transition shadow-sm opacity-80';
                } else {
                    btnEmtv.className = 'text-xs bg-sky-600 hover:bg-sky-700 text-white font-bold px-2.5 py-1 rounded transition shadow-sm ring-2 ring-sky-400';
                    btnSrgnt.className = 'text-xs bg-indigo-600/80 hover:bg-indigo-700 text-white font-semibold px-2.5 py-1 rounded transition shadow-sm opacity-80';
                }
            }
            if (badge) {
                const engLabel = (currentOtVersionSlug === 'EMTV')
                    ? 'Full BSB OT + EMTV NT (66 Books)'
                    : (currentOtVersionSlug === 'ULT'
                        ? 'Full ULT (SRGNT/UHB Aligned)'
                        : `Full ${currentOtVersionSlug} (66 Books)`);
                const footerLicEl = document.getElementById('lfActiveTranslationLicenseNotice');
                if (footerLicEl) {
                    if (effectiveCorpus === 'srgnt') {
                        footerLicEl.innerHTML = currentOriginalGreekSlug === 'SBLGNT'
                            ? '<a href="https://sblgnt.com/" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">SBLGNT</a> &copy; 2010 SBL &amp; Logos (<a href="https://github.com/Faithlife/SBLGNT/blob/master/LICENSE" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">CC BY 4.0</a>) &amp; WLC (Public Domain)'
                            : '<a href="https://greekcntr.org/" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">SRGNT</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">CC BY 4.0</a>) &amp; WLC (Public Domain)';
                    } else if (currentOtVersionSlug === 'ULT') {
                        footerLicEl.innerHTML = 'unfoldingWord&reg; Literal Text (<a href="https://www.unfoldingword.org/license" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">CC BY-SA 4.0</a>)';
                    } else if (currentOtVersionSlug === 'NET') {
                        footerLicEl.innerHTML = 'NET Bible&reg; &copy;1996, 2019 Biblical Studies Press (<a href="https://netbible.org" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">NET</a> &bull; <a href="https://netbible.com/copyright/" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">Non-Commercial License</a>)';
                    } else if (currentOtVersionSlug === 'LEB') {
                        footerLicEl.innerHTML = '<a href="https://www.lexhamenglishbible.com" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">Lexham English Bible (LEB)</a> &copy;2012 <a href="https://www.logos.com" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">Logos Bible Software</a> (Non-Commercial)';
                    } else if (currentOtVersionSlug === 'LSV') {
                        footerLicEl.innerHTML = 'Literal Standard Version &copy;2020 Covenant Press (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">CC BY-SA 4.0</a>)';
                    } else if (currentOtVersionSlug === 'FBV') {
                        footerLicEl.innerHTML = 'Free Bible Version (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">CC BY-SA 4.0</a>)';
                    } else if (currentOtVersionSlug === 'BSB' || currentOtVersionSlug === 'MSB') {
                        footerLicEl.innerHTML = `${currentOtVersionSlug} (<a href="https://berean.bible/terms.htm" target="_blank" rel="noopener noreferrer" class="underline hover:text-indigo-500">Public Domain</a>)`;
                    } else {
                        footerLicEl.innerHTML = `${currentOtVersionSlug} (Public Domain)`;
                    }
                }
                badge.textContent = effectiveCorpus === 'srgnt'
                    ? (currentOriginalGreekSlug === 'SBLGNT'
                        ? 'Full WLC (Hebrew OT) + SBLGNT (Greek NT · CC BY 4.0)'
                        : 'Full WLC (Hebrew OT) + SRGNT (Greek NT)')
                    : engLabel;
                badge.className = effectiveCorpus === 'srgnt'
                    ? 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                    : 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800';
            }
        }

async function loadSelectedTextFromMenu() {
            const sel = document.getElementById('otVersionSelect');
            const val = sel ? sel.value : (currentOtVersionSlug || 'BSB');
            await changeEnglishOtVersion(val);
        }

        function changeBibleCorpusSelection(val) {
            changeEnglishOtVersion(val);
        }

        async function changeEnglishOtVersion(newSlug) {
            if (!newSlug) return;
            const cleanSlug = String(newSlug).trim().toUpperCase();
            const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
            const anchorRef = anchorBlk ? {
                bookNum: parseInt(anchorBlk.dataset.bookNum || '1', 10),
                chapter: parseInt(anchorBlk.dataset.chapterNum || '1', 10),
                startVerse: parseInt(anchorBlk.dataset.verseNum || '1', 10),
                endVerse: parseInt(anchorBlk.dataset.verseNum || '1', 10)
            } : null;

            if (typeof markExplicitUserModification === 'function') {
                try { markExplicitUserModification(); } catch (e) {}
            }

            if (cleanSlug === 'SRGNT' || cleanSlug.startsWith('SRGNT') || cleanSlug === 'SBLGNT' || cleanSlug.startsWith('SBLGNT')) {
                const targetGreek = cleanSlug.startsWith('SBLGNT') ? 'SBLGNT' : 'SRGNT';
                const switchingGreekEdition = (targetGreek !== currentOriginalGreekSlug);
                currentOriginalGreekSlug = targetGreek;
                try { localStorage.setItem('lexflow_greek_edition', currentOriginalGreekSlug); } catch (e) {}
                if (switchingGreekEdition) {
                    scriptureDataCache.versesByBook.srgnt = null;
                }
                wasOriginalLoadedBeforeParallel = true;
                updateCorpusUIButtons('srgnt');
                await loadScriptureIntoWorkspace('srgnt', { silent: false, forceGreekEdition: currentOriginalGreekSlug });
                if (anchorRef) {
                    scrollToPassageInDocument(anchorRef, false);
                }
                if (typeof saveUniversalProfileState === 'function') {
                    try { saveUniversalProfileState({ forceLiveSave: true }); } catch (e) {}
                }
                if (typeof currentSignedInAccount !== 'undefined' && currentSignedInAccount && currentSignedInAccount.accountId && typeof syncAccountWithCloudSql === 'function') {
                    syncAccountWithCloudSql(false, false).catch(() => {});
                }
                return;
            }

            const prevSlug = currentOtVersionSlug;
            const prevWasOriginal = wasOriginalLoadedBeforeParallel;
            const prevCachedFull = scriptureDataCache.fullVerses.emtv;
            const prevCachedOt = scriptureDataCache.engOtVerses;

            wasOriginalLoadedBeforeParallel = false;
            currentOtVersionSlug = cleanSlug;
            scriptureDataCache.engOtVerses = null;
            scriptureDataCache.fullVerses.emtv = null;
            scriptureDataCache.versesByBook.emtv = null;
            updateCorpusUIButtons('emtv');

            const loadedOk = await loadScriptureIntoWorkspace('emtv', { silent: true, strictTranslation: true });
            if (!loadedOk) {
                // Revert cleanly — NEVER show another Bible's text under a mismatched badge!
                wasOriginalLoadedBeforeParallel = prevWasOriginal;
                currentOtVersionSlug = prevSlug;
                scriptureDataCache.fullVerses.emtv = prevCachedFull;
                scriptureDataCache.engOtVerses = prevCachedOt;
                updateCorpusUIButtons(prevWasOriginal ? 'srgnt' : 'emtv');
                if (srgntStatus) {
                    srgntStatus.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-500 mr-1"></i> Could not load ${cleanSlug} (check internet). Kept ${prevSlug}.`;
                }
                if (globalSaveStatus) {
                    globalSaveStatus.textContent = `${cleanSlug} failed to load`;
                    setTimeout(() => { globalSaveStatus.textContent = 'Auto-saved'; }, 3200);
                }
                return;
            }

            localStorage.setItem('lexflow_ot_version', currentOtVersionSlug);
            updateCorpusUIButtons('emtv');
            if (anchorRef) {
                scrollToPassageInDocument(anchorRef, false);
            }
            if (typeof saveUniversalProfileState === 'function') {
                try { saveUniversalProfileState({ forceLiveSave: true }); } catch (e) {}
            }
            if (typeof currentSignedInAccount !== 'undefined' && currentSignedInAccount && currentSignedInAccount.accountId && typeof syncAccountWithCloudSql === 'function') {
                syncAccountWithCloudSql(false, false).catch(() => {});
            }
        }

        function isNonVerseEditorNode(el) {
            return !el ||
                el.classList.contains('lex-chapter-banner') ||
                el.classList.contains('lex-section-heading') ||
                el.classList.contains('lex-para-break') ||
                (el.dataset && el.dataset.lfUiOnly === 'true');
        }

        function findTopVisibleVerseBlock() {
            const mainEl = document.querySelector('main');
            if (!editor || !mainEl || editor.children.length === 0) return null;
            const mainRect = mainEl.getBoundingClientRect();
            const targetTopY = mainRect.top + 102;

            const allChildren = editor.children;
            const total = allChildren.length;

            // Exact viewport binary search (15 steps for 32,000 verses, zero offsetParent drift)
            let low = 0;
            let high = total - 1;
            let idx = 0;
            while (low <= high) {
                const mid = (low + high) >> 1;
                const r = allChildren[mid].getBoundingClientRect();
                if (r.bottom < targetTopY) {
                    low = mid + 1;
                } else {
                    idx = mid;
                    high = mid - 1;
                }
            }

            for (let i = idx; i < Math.min(total, idx + 30); i++) {
                if (!isNonVerseEditorNode(allChildren[i])) {
                    return allChildren[i];
                }
            }
            for (let i = idx - 1; i >= 0; i--) {
                if (!isNonVerseEditorNode(allChildren[i])) {
                    return allChildren[i];
                }
            }
            return allChildren[idx] || null;
        }

        function findViewportAnchorBlock() {
            const mainEl = document.querySelector('main');
            if (!editor || !mainEl || editor.children.length === 0) return null;
            const mainRect = mainEl.getBoundingClientRect();

            const candidate = getActiveClauseBlock() || lastSelectedBlock || activeThayersClauseBlock;
            if (candidate && editor.contains(candidate)) {
                const cRect = candidate.getBoundingClientRect();
                if (cRect.bottom > mainRect.top + 60 && cRect.top < mainRect.bottom - 40) {
                    let head = candidate;
                    while (head && head.dataset && head.dataset.verseCont === 'true' && head.previousElementSibling && !head.previousElementSibling.classList.contains('lex-chapter-banner')) {
                        head = head.previousElementSibling;
                    }
                    return head;
                }
            }
            return findTopVisibleVerseBlock();
        }

        function toggleTextFlowVisibility(showFlow, persistNow = true) {
            const btn = document.getElementById('toggleTextFlowCheckbox');
            const track = document.getElementById('toggleTextFlowTrack');
            const knob = document.getElementById('toggleTextFlowKnob');
            const label = document.getElementById('toggleTextFlowLabel');

            if (typeof showFlow !== 'boolean') {
                showFlow = isTextFlowHidden;
            }

            const mainEl = document.querySelector('main');
            const anchorEl = findViewportAnchorBlock();
            const anchorPrevTop = anchorEl ? anchorEl.getBoundingClientRect().top : null;

           isTextFlowHidden = !showFlow;
   
    try { localStorage.setItem('lexflow_text_flow_hidden', String(isTextFlowHidden)); } catch (e) {}
    document.body.classList.toggle('hide-text-flow', isTextFlowHidden);

            if (btn) btn.setAttribute('aria-checked', String(!isTextFlowHidden));
            if (track) {
                track.className = isTextFlowHidden
                    ? 'relative inline-block w-9 h-5 bg-gray-300/80 dark:bg-zinc-600 rounded-full transition-colors duration-200'
                    : 'relative inline-block w-9 h-5 bg-indigo-600 rounded-full transition-colors duration-200';
            }
            if (knob) {
                knob.className = isTextFlowHidden
                    ? 'absolute top-[2px] left-[2px] bg-white border border-gray-300 rounded-full h-4 w-4 transition-transform duration-200 translate-x-0'
                    : 'absolute top-[2px] left-[2px] bg-white border border-gray-300 rounded-full h-4 w-4 transition-transform duration-200 translate-x-4';
            }
            if (label) {
                label.textContent = isTextFlowHidden
                    ? 'Text Flow: Hidden'
                    : 'Text Flow: Shown';
            }

            refreshDocumentBlockAttributes();

            if (mainEl && anchorEl && anchorPrevTop !== null) {
                const anchorNewTop = anchorEl.getBoundingClientRect().top;
                const delta = anchorNewTop - anchorPrevTop;
                if (Math.abs(delta) > 0.5) {
                    mainEl.scrollTop += delta;
                }
                requestAnimationFrame(() => {
                    const afterTop = anchorEl.getBoundingClientRect().top;
                    const afterDelta = afterTop - anchorPrevTop;
                    if (Math.abs(afterDelta) > 0.5) {
                        mainEl.scrollTop += afterDelta;
                    }
                    syncOverlayControls();
                });
            } else {
                syncOverlayControls();
            }
            if (typeof syncFlowVisualToggleUI === 'function') syncFlowVisualToggleUI();
            if (typeof updateSettingsModalBadges === 'function') updateSettingsModalBadges();
	if (persistNow) {
        if (typeof markExplicitUserModification === 'function') markExplicitUserModification();
        if (typeof saveUniversalProfileState === 'function') saveUniversalProfileState();

	}
    }

        function ensureFlowVisualToggleStyles() {
            if (document.getElementById('lfFlowVisualTogglesCss')) return;
            const style = document.createElement('style');
            style.id = 'lfFlowVisualTogglesCss';
            style.textContent = `
                body.hide-sub-arrows #flowEditor .has-indent::before,
                body.hide-sub-arrows #flowEditor .has-indent::after,
                body.hide-sub-arrows #flowEditor .sub-cont::before,
                body.hide-sub-arrows #flowEditor .sub-cont::after,
                body.hide-sub-arrows #flowEditor .sub-has-next::before,
                body.hide-sub-arrows #flowEditor .sub-has-next::after,
                body.hide-sub-arrows #flowEditor .attach-down::before,
                body.hide-sub-arrows #flowEditor .attach-down::after,
                body.hide-sub-arrows #flowEditor .attach-cont::before,
                body.hide-sub-arrows #flowEditor .attach-cont::after,
                body.hide-sub-arrows #flowEditor .attach-has-next::before,
                body.hide-sub-arrows #flowEditor .attach-has-next::after {
                    display: none !important;
                    content: none !important;
                    opacity: 0 !important;
                    border: none !important;
                    background: transparent !important;
                }
                body.hide-relation-labels #controlsOverlay .clause-semantic-anchor,
                body.hide-relation-labels #controlsOverlay .semantic-rel-pill,
                body.hide-relation-labels #controlsOverlay .semantic-dot-btn,
                body.hide-relation-labels #controlsOverlay .hinge-suggest-pill {
                    display: none !important;
                    pointer-events: none !important;
                }
            `;
            document.head.appendChild(style);
        }

        function ensureFlowVisualToggleButtonsDOM() {
            // 1. Thought Flow Toolbar (auto-injects on index.html or any page without static pills)
            const tfBtn = document.getElementById('toggleTextFlowCheckbox');
            if (tfBtn && tfBtn.parentElement && !document.getElementById('toggleSubArrowsBtn')) {
                const arrowsBtn = document.createElement('button');
                arrowsBtn.type = 'button';
                arrowsBtn.id = 'toggleSubArrowsBtn';
                arrowsBtn.setAttribute('aria-pressed', 'true');
                arrowsBtn.className = 'glass-control inline-flex items-center space-x-1.5 cursor-pointer select-none px-2.5 py-1.5 text-sky-700 dark:text-sky-300 font-bold';
                arrowsBtn.title = 'Show or hide subordination arrows & connector lines while keeping indented text flow';
                arrowsBtn.innerHTML = '<i class="fa-solid fa-code-branch text-sky-500 text-[11px]"></i><span id="toggleSubArrowsLabel">Arrows: On</span>';
                arrowsBtn.onmousedown = (e) => e.preventDefault();
                arrowsBtn.onclick = () => toggleSubordinationArrowsVisibility();

                const labelsBtn = document.createElement('button');
                labelsBtn.type = 'button';
                labelsBtn.id = 'toggleRelLabelsBtn';
                labelsBtn.setAttribute('aria-pressed', 'true');
                labelsBtn.className = 'glass-control inline-flex items-center space-x-1.5 cursor-pointer select-none px-2.5 py-1.5 text-amber-700 dark:text-amber-300 font-bold';
                labelsBtn.title = 'Show or hide semantic relation pills (Purpose, Ground, Result) & label dots';
                labelsBtn.innerHTML = '<i class="fa-solid fa-tags text-amber-500 text-[11px]"></i><span id="toggleRelLabelsLabel">Labels: On</span>';
                labelsBtn.onmousedown = (e) => e.preventDefault();
                labelsBtn.onclick = () => toggleRelationLabelsVisibility();

                tfBtn.parentElement.insertBefore(arrowsBtn, tfBtn.nextSibling);
                tfBtn.parentElement.insertBefore(labelsBtn, arrowsBtn.nextSibling);
            }

            // 2. Tools Sidebar fallback injection
            const focusBtn = document.getElementById('focusModeBtn');
            if (focusBtn && focusBtn.parentElement && !document.getElementById('sidebarSubArrowsBadge')) {
                const sbArr = document.createElement('button');
                sbArr.type = 'button';
                sbArr.className = 'glass-control w-full text-sky-700 dark:text-sky-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
                sbArr.title = 'Show or hide subordination arrows while preserving pure indented text flow';
                sbArr.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-code-branch text-sky-500 w-4 text-center"></i><span>Subordination Arrows</span></span><span id="sidebarSubArrowsBadge" class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300">Shown</span>';
                sbArr.onclick = () => toggleSubordinationArrowsVisibility();

                const sbLbl = document.createElement('button');
                sbLbl.type = 'button';
                sbLbl.className = 'glass-control w-full text-amber-700 dark:text-amber-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
                sbLbl.title = 'Show or hide semantic relation pills & label dots';
                sbLbl.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-tags text-amber-500 w-4 text-center"></i><span>Relation Labels</span></span><span id="sidebarRelLabelsBadge" class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">Shown</span>';
                sbLbl.onclick = () => toggleRelationLabelsVisibility();

                focusBtn.parentElement.insertBefore(sbArr, focusBtn.nextSibling);
                focusBtn.parentElement.insertBefore(sbLbl, sbArr.nextSibling);
            }

            // 3. Settings Modal fallback injection
            const tfSettingsBadge = document.getElementById('settingsTextFlowStateBadge');
            const tfSettingsCard = tfSettingsBadge ? tfSettingsBadge.closest('button') : null;
            if (tfSettingsCard && tfSettingsCard.parentElement && !document.getElementById('settingsSubArrowsStateBadge')) {
                const setArr = document.createElement('button');
                setArr.type = 'button';
                setArr.className = 'glass-control p-3 flex items-center justify-between text-left cursor-pointer';
                setArr.innerHTML = '<div><div class="font-bold text-gray-800 dark:text-gray-100">Subordination Arrows</div><div class="text-[11px] text-gray-500 dark:text-gray-400">Connector lines &amp; arrows (keeps indents)</div></div><span id="settingsSubArrowsStateBadge" class="px-2.5 py-1 rounded-full font-bold bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300">Shown</span>';
                setArr.onclick = () => toggleSubordinationArrowsVisibility();

                const setLbl = document.createElement('button');
                setLbl.type = 'button';
                setLbl.className = 'glass-control p-3 flex items-center justify-between text-left cursor-pointer';
                setLbl.innerHTML = '<div><div class="font-bold text-gray-800 dark:text-gray-100">Relation Labels</div><div class="text-[11px] text-gray-500 dark:text-gray-400">Semantic pills (Purpose, Ground, Result)</div></div><span id="settingsRelLabelsStateBadge" class="px-2.5 py-1 rounded-full font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">Shown</span>';
                setLbl.onclick = () => toggleRelationLabelsVisibility();

                tfSettingsCard.parentElement.insertBefore(setArr, tfSettingsCard.nextSibling);
                tfSettingsCard.parentElement.insertBefore(setLbl, setArr.nextSibling);
            }
        }

        function syncFlowVisualToggleUI() {
            ensureFlowVisualToggleStyles();
            document.body.classList.toggle('hide-sub-arrows', isSubordinationArrowsHidden);
            document.body.classList.toggle('hide-relation-labels', isRelationLabelsHidden);

            const arrowsBtn = document.getElementById('toggleSubArrowsBtn');
            const arrowsLbl = document.getElementById('toggleSubArrowsLabel');
            if (arrowsBtn) {
                arrowsBtn.setAttribute('aria-pressed', String(!isSubordinationArrowsHidden));
                arrowsBtn.className = !isSubordinationArrowsHidden
                    ? 'glass-control inline-flex items-center space-x-1.5 cursor-pointer select-none px-2.5 py-1.5 text-sky-700 dark:text-sky-300 font-bold'
                    : 'glass-control inline-flex items-center space-x-1.5 cursor-pointer select-none px-2.5 py-1.5 text-gray-500 dark:text-gray-400 font-semibold opacity-80';
            }
            if (arrowsLbl) {
                arrowsLbl.textContent = isSubordinationArrowsHidden ? 'Arrows: Off' : 'Arrows: On';
            }

            const labelsBtn = document.getElementById('toggleRelLabelsBtn');
            const labelsLbl = document.getElementById('toggleRelLabelsLabel');
            if (labelsBtn) {
                labelsBtn.setAttribute('aria-pressed', String(!isRelationLabelsHidden));
                labelsBtn.className = !isRelationLabelsHidden
                    ? 'glass-control inline-flex items-center space-x-1.5 cursor-pointer select-none px-2.5 py-1.5 text-amber-700 dark:text-amber-300 font-bold'
                    : 'glass-control inline-flex items-center space-x-1.5 cursor-pointer select-none px-2.5 py-1.5 text-gray-500 dark:text-gray-400 font-semibold opacity-80';
            }
            if (labelsLbl) {
                labelsLbl.textContent = isRelationLabelsHidden ? 'Labels: Off' : 'Labels: On';
            }

            const sbArrows = document.getElementById('sidebarSubArrowsBadge');
            if (sbArrows) {
                sbArrows.textContent = isSubordinationArrowsHidden ? 'Hidden' : 'Shown';
                sbArrows.className = isSubordinationArrowsHidden
                    ? 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-gray-400'
                    : 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300';
            }
            const sbLabels = document.getElementById('sidebarRelLabelsBadge');
            if (sbLabels) {
                sbLabels.textContent = isRelationLabelsHidden ? 'Hidden' : 'Shown';
                sbLabels.className = isRelationLabelsHidden
                    ? 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-gray-400'
                    : 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300';
            }

            const tabArrows = document.getElementById('lfTabActArrows');
            if (tabArrows) {
                tabArrows.classList.toggle('lf-act-teal', !isSubordinationArrowsHidden);
                const sp = tabArrows.querySelector('span');
                if (sp) sp.textContent = isSubordinationArrowsHidden ? 'Arrows: Off' : 'Arrows: On';
            }
            const tabLabels = document.getElementById('lfTabActLabels');
            if (tabLabels) {
                tabLabels.classList.toggle('lf-act-amber', !isRelationLabelsHidden);
                const sp = tabLabels.querySelector('span');
                if (sp) sp.textContent = isRelationLabelsHidden ? 'Labels: Off' : 'Labels: On';
            }

            if (typeof updateSettingsModalBadges === 'function') updateSettingsModalBadges();
        }

        function toggleSubordinationArrowsVisibility(showArrows, persistNow = true) {
            if (typeof showArrows !== 'boolean') {
                showArrows = isSubordinationArrowsHidden;
            }
            isSubordinationArrowsHidden = !showArrows;
            try { localStorage.setItem('lexflow_hide_sub_arrows', String(isSubordinationArrowsHidden)); } catch (e) {}
            syncFlowVisualToggleUI();
            if (persistNow) {
                if (typeof markExplicitUserModification === 'function') markExplicitUserModification();
                if (typeof saveUniversalProfileState === 'function') saveUniversalProfileState();
            }
        }

        function toggleRelationLabelsVisibility(showLabels, persistNow = true) {
            if (typeof showLabels !== 'boolean') {
                showLabels = isRelationLabelsHidden;
            }
            isRelationLabelsHidden = !showLabels;
            try { localStorage.setItem('lexflow_hide_rel_labels', String(isRelationLabelsHidden)); } catch (e) {}
            syncFlowVisualToggleUI();
            if (persistNow) {
                if (typeof markExplicitUserModification === 'function') markExplicitUserModification();
                if (typeof saveUniversalProfileState === 'function') saveUniversalProfileState();
            }
        }

        function injectTabletFlowVisualPills() {
            const bar = document.getElementById('lfTabletActionBar');
            if (!bar || document.getElementById('lfTabActArrows')) return;
            const handlesBtn = document.getElementById('lfTabActHandles');
            const insertBeforeEl = handlesBtn || bar.lastElementChild;

            const arrowsBtn = document.createElement('button');
            arrowsBtn.type = 'button';
            arrowsBtn.id = 'lfTabActArrows';
            arrowsBtn.className = 'lf-tab-act-btn lf-flow-only-act';
            arrowsBtn.title = 'Show or hide subordination arrows while keeping indented text flow';
            arrowsBtn.innerHTML = '<i class="fa-solid fa-code-branch text-[11px]"></i><span>Arrows: On</span>';
            arrowsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleSubordinationArrowsVisibility();
            });

            const labelsBtn = document.createElement('button');
            labelsBtn.type = 'button';
            labelsBtn.id = 'lfTabActLabels';
            labelsBtn.className = 'lf-tab-act-btn lf-flow-only-act';
            labelsBtn.title = 'Show or hide semantic relation label pills';
            labelsBtn.innerHTML = '<i class="fa-solid fa-tags text-[11px]"></i><span>Labels: On</span>';
            labelsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleRelationLabelsVisibility();
            });

            bar.insertBefore(arrowsBtn, insertBeforeEl);
            bar.insertBefore(labelsBtn, insertBeforeEl);
            syncFlowVisualToggleUI();
        }

        window.toggleSubordinationArrowsVisibility = toggleSubordinationArrowsVisibility;
        window.toggleRelationLabelsVisibility = toggleRelationLabelsVisibility;

        let wasOriginalLoadedBeforeParallel = false;

        async function loadScriptureIntoWorkspace(sourceType, options = {}) {
            const targetCorpus = (sourceType === 'srgnt') ? 'srgnt' : 'emtv';
            wasOriginalLoadedBeforeParallel = (targetCorpus === 'srgnt');

            // Preserve current passage scroll position if switching corpus while viewing a passage
            const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
            const savedBookNum = anchorBlk ? parseInt(anchorBlk.dataset.bookNum || '40', 10) : null;
            const savedChapNum = anchorBlk ? parseInt(anchorBlk.dataset.chapterNum || '1', 10) : null;
            const savedVerseNum = anchorBlk ? parseInt(anchorBlk.dataset.verseNum || '1', 10) : null;

            const isSwitchingCorpus = (targetCorpus !== currentCorpusType);
            if (isEditorPopulatedWithScripture() && isSwitchingCorpus) {
                captureModifiedChaptersFromDOM(currentCorpusType);
            }

            currentCorpusType = targetCorpus;
            try { localStorage.setItem('lexflow_activeCorpus', currentCorpusType); } catch (e) {}
            updateCorpusUIButtons(currentCorpusType);

            if (srgntStatus) {
                srgntStatus.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Loading ${currentCorpusType.toUpperCase()} Text...`;
            }

            try {
                const allVerses = await getFullCorpusVerses(currentCorpusType, options.silent === true, options.strictTranslation === true);
                if (!allVerses || allVerses.length === 0) {
                    if (srgntStatus) {
                        srgntStatus.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-500 mr-1"></i> Could not load ${currentCorpusType === 'srgnt' ? 'SRGNT/WLC' : currentOtVersionSlug}`;
                    }
                    return false;
                }

                const passageInputPre = document.getElementById('passageRefInput');
                const parsedInputPre = (!options.skipPassageScroll && passageInputPre && passageInputPre.value.trim())
                    ? parseScriptureReference(passageInputPre.value.trim())
                    : null;
                const initialBookNum = options.targetBookNum
                    || (parsedInputPre && parsedInputPre.bookNum)
                    || savedBookNum
                    || currentRenderedBookNum
                    || 1;

                window.renderFullCorpusIntoEditor(allVerses, currentCorpusType, initialBookNum);

                const passageInput = document.getElementById('passageRefInput');
                const refStr = (!options.skipPassageScroll && passageInput) ? passageInput.value.trim() : '';
                if (refStr) {
                    const parsedRef = parseScriptureReference(refStr);
                    if (parsedRef) {
                        scrollToPassageInDocument(parsedRef, false);
                    }
                }

                if (isSwitchingCorpus && savedBookNum && savedChapNum) {
                    scrollToPassageInDocument({
                        bookNum: savedBookNum,
                        chapter: savedChapNum,
                        startVerse: savedVerseNum || 1,
                        endVerse: savedVerseNum || 1
                    }, false);
                }
                if (isParallelViewActive) {
                    currentParallelChapKey = '';
                    await syncParallelOriginalPane(true, savedBookNum, savedChapNum, savedVerseNum);
                }
                if (srgntStatus) {
                    const loadedLabel = currentCorpusType === 'srgnt'
                        ? (currentOriginalGreekSlug === 'SBLGNT' ? 'WLC + SBLGNT (CC BY 4.0)' : 'WLC + SRGNT')
                        : currentOtVersionSlug;
                    srgntStatus.innerHTML = `<i class="fa-solid fa-check-circle mr-1"></i> Full ${loadedLabel} Loaded (${allVerses.length.toLocaleString()} verses)`;
                }
                return true;
            } catch (err) {
                console.error(err);
                if (srgntStatus) {
                    srgntStatus.innerHTML = `<i class="fa-solid fa-cloud-arrow-down mr-1"></i> SRGNT, EMTV & Thayer's Ready`;
                }
                return false;
            }
        }

        function parseWlcJsonToVersesAndTokens(data) {
            const verses = [];
            const tokensMap = scriptureDataCache.wlcVerseTokensMap || new Map();

            for (let i = 0; i < data.length; i++) {
                const row = data[i];
                const bNum = parseInt(row.book, 10);
                if (bNum < 1 || bNum > 39) continue;
                const bookObj = bibleBooksList[bNum - 1];
                if (!bookObj) continue;
                const chap = parseInt(row.chapter, 10) || 1;
                const verse = parseInt(row.verse, 10) || 1;
                const rawText = String(row.text || '');

                // Extract Hebrew words and any tagged <S>####</S> Strong's numbers
                const vKey = `${bNum}_${chap}_${verse}`;
                if (!tokensMap.has(vKey)) {
                    const tokList = [];
                    const segRegex = /([\u0590-\u05FF]+)(?:\s*<S>(\d+)<\/S>)?/gi;
                    let m;
                    while ((m = segRegex.exec(rawText)) !== null) {
                        const surf = m[1].trim();
                        const st = m[2] ? ('H' + m[2]) : '';
                        if (surf) tokList.push({ surface: surf, strongs: st });
                    }
                    if (tokList.length > 0) tokensMap.set(vKey, tokList);
                }

                const cleanText = rawText
                    .replace(/<S>\d+<\/S>/gi, '')
                    .replace(/<[^>]+>/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                if (cleanText) {
                    verses.push({
                        bookNum: bNum,
                        bookName: bookObj.name,
                        chapter: chap,
                        verse: verse,
                        text: cleanText
                    });
                }
            }

            scriptureDataCache.wlcVerseTokensMap = tokensMap;
            return verses;
        }

        const osisOtBookCodes = [
            'Gen', 'Exod', 'Lev', 'Num', 'Deut', 'Josh', 'Judg', 'Ruth', '1Sam', '2Sam',
            '1Kgs', '2Kgs', '1Chr', '2Chr', 'Ezra', 'Neh', 'Esth', 'Job', 'Ps', 'Prov',
            'Eccl', 'Song', 'Isa', 'Jer', 'Lam', 'Ezek', 'Dan', 'Hos', 'Joel', 'Amos',
            'Obad', 'Jonah', 'Mic', 'Nah', 'Hab', 'Zeph', 'Hag', 'Zech', 'Mal'
        ];

        function parseMorphHbBookXml(xmlText, bookNum) {
            const bookObj = bibleBooksList[bookNum - 1];
            if (!bookObj || !xmlText) return [];
            const xmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
            let verseNodes = Array.from(xmlDoc.getElementsByTagNameNS('*', 'verse'));
            if (verseNodes.length === 0) {
                verseNodes = Array.from(xmlDoc.getElementsByTagName('verse'));
            }
            const tokensMap = scriptureDataCache.wlcVerseTokensMap || new Map();
            const bookVerses = [];

            const collectWordAndSegNodes = (parent, tokList, textPieces) => {
                const children = parent.childNodes;
                for (let i = 0; i < children.length; i++) {
                    const cn = children[i];
                    if (cn.nodeType !== 1) continue;
                    const tag = (cn.localName || cn.nodeName || '').toLowerCase();
                    if (tag === 'note' || tag === 'Milestone') continue;
                    if (tag === 'rdg' && (cn.getAttribute('type') || '').includes('ketiv')) continue;
                    if (tag === 'w') {
                        const rawSurf = (cn.textContent || '').replace(/\//g, '').trim();
                        const lemmaAttr = cn.getAttribute('lemma') || '';
                        const morphAttr = cn.getAttribute('morph') || '';
                        const numMatch = lemmaAttr.match(/(\d{1,4})/);
                        const strongCode = numMatch ? ('H' + numMatch[1]) : '';
                        if (rawSurf) {
                            tokList.push({
                                surface: rawSurf,
                                strongs: strongCode,
                                morph: morphAttr,
                                hasTrailingMaqqef: false
                            });
                            textPieces.push(rawSurf);
                        }
                    } else if (tag === 'seg') {
                        const segType = cn.getAttribute('type') || '';
                        if ((segType.includes('maqqef') || (cn.textContent || '').includes('־')) && tokList.length > 0) {
                            tokList[tokList.length - 1].hasTrailingMaqqef = true;
                            if (textPieces.length > 0) {
                                textPieces[textPieces.length - 1] = textPieces[textPieces.length - 1] + '־';
                            }
                        }
                    } else {
                        collectWordAndSegNodes(cn, tokList, textPieces);
                    }
                }
            };

            verseNodes.forEach(vNode => {
                const osisID = vNode.getAttribute('osisID') || '';
                const parts = osisID.split('.');
                if (parts.length < 3) return;
                const chap = parseInt(parts[1], 10) || 1;
                const verse = parseInt(parts[2], 10) || 1;
                const vKey = `${bookNum}_${chap}_${verse}`;

                const tokList = [];
                const textPieces = [];
                collectWordAndSegNodes(vNode, tokList, textPieces);

                if (tokList.length > 0) {
                    tokensMap.set(vKey, tokList);
                    const combinedText = textPieces.join(' ').replace(/־\s+/g, '־').trim();
                    bookVerses.push({
                        bookNum,
                        bookName: bookObj.name,
                        chapter: chap,
                        verse,
                        text: combinedText
                    });
                }
            });

            scriptureDataCache.wlcVerseTokensMap = tokensMap;
            return bookVerses;
        }

        async function fetchHebrewChapterFast(bookNum, chapterNum) {
            if (bookNum < 1 || bookNum > 39) return [];
            const bookVerses = await fetchHebrewBookVerses(bookNum);
            const fromBook = bookVerses.filter(v => v.chapter === chapterNum);
            if (fromBook.length > 0) return fromBook;

            // Instant single-chapter fallback from Bolls API (WLCC / WLC)
            const bookObj = bibleBooksList[bookNum - 1];
            const tokensMap = scriptureDataCache.wlcVerseTokensMap || new Map();
            for (const slug of ['WLCC', 'WLC']) {
                try {
                    const res = await fetch(`https://bolls.life/get-text/${slug}/${bookNum}/${chapterNum}/`);
                    if (!res.ok) continue;
                    const data = await res.json();
                    if (!Array.isArray(data) || data.length === 0) continue;
                    const chapVerses = [];
                    data.forEach(row => {
                        const vNum = parseInt(row.verse, 10) || 1;
                        const rawText = String(row.text || '');
                        const vKey = `${bookNum}_${chapterNum}_${vNum}`;
                        if (!tokensMap.has(vKey)) {
                            const tokList = [];
                            const segRegex = /([\u0590-\u05FF]+)(?:\s*<S>(\d+)<\/S>)?/gi;
                            let m;
                            while ((m = segRegex.exec(rawText)) !== null) {
                                tokList.push({ surface: m[1].trim(), strongs: m[2] ? ('H' + m[2]) : '', hasTrailingMaqqef: false });
                            }
                            if (tokList.length > 0) tokensMap.set(vKey, tokList);
                        }
                        const cleanText = rawText.replace(/<S>\d+<\/S>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s*[-־]\s*/g, '־').replace(/\s+/g, ' ').trim();
                        if (cleanText) {
                            chapVerses.push({
                                bookNum,
                                bookName: bookObj ? bookObj.name : 'Old Testament',
                                chapter: chapterNum,
                                verse: vNum,
                                text: cleanText
                            });
                        }
                    });
                    scriptureDataCache.wlcVerseTokensMap = tokensMap;
                    if (chapVerses.length > 0) return chapVerses;
                } catch (e) {}
            }
            return [];
        }

        async function fetchHebrewBookVerses(bookNum) {
            if (bookNum < 1 || bookNum > 39) return [];
            if (!scriptureDataCache.wlcByBook) scriptureDataCache.wlcByBook = {};
            if (scriptureDataCache.wlcByBook[bookNum] && scriptureDataCache.wlcByBook[bookNum].length > 0) {
                return scriptureDataCache.wlcByBook[bookNum];
            }

            const cacheKey = `morphhb_book_v2_${bookNum}`;
            const cachedBook = await getCachedFileData(cacheKey);
            if (cachedBook && cachedBook.verses && cachedBook.verses.length > 0) {
                const tokensMap = scriptureDataCache.wlcVerseTokensMap || new Map();
                if (cachedBook.tokens) {
                    Object.keys(cachedBook.tokens).forEach(k => tokensMap.set(k, cachedBook.tokens[k]));
                }
                scriptureDataCache.wlcVerseTokensMap = tokensMap;
                scriptureDataCache.wlcByBook[bookNum] = cachedBook.verses;
                return cachedBook.verses;
            }

            // 1. Fetch OpenScriptures morphhb XML for this book from jsDelivr CDN (includes exact Strong's H# on every word!)
            const osisCode = osisOtBookCodes[bookNum - 1];
            if (osisCode) {
                try {
                    const url = `https://cdn.jsdelivr.net/gh/openscriptures/morphhb@master/wlc/${osisCode}.xml`;
                    const res = await fetch(url);
                    if (res.ok) {
                        const xmlText = await res.text();
                        const bookVerses = parseMorphHbBookXml(xmlText, bookNum);
                        if (bookVerses.length > 0) {
                            scriptureDataCache.wlcByBook[bookNum] = bookVerses;
                            const tokObj = {};
                            bookVerses.forEach(v => {
                                const vk = `${v.bookNum}_${v.chapter}_${v.verse}`;
                                if (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vk)) {
                                    tokObj[vk] = scriptureDataCache.wlcVerseTokensMap.get(vk);
                                }
                            });
                            await setCachedFileData(cacheKey, { verses: bookVerses, tokens: tokObj });
                            return bookVerses;
                        }
                    }
                } catch (e) {}
            }

            return [];
        }

        async function getHebrewOldTestamentVerses() {
            if (scriptureDataCache.wlcOtVerses && scriptureDataCache.wlcOtVerses.length > 1000) {
                return scriptureDataCache.wlcOtVerses;
            }

            // 1. Check local ./wlc.json or ./WLC.json in project folder
            for (const localPath of ['./wlc.json', './WLC.json', './wlcc.json']) {
                try {
                    const res = await fetch(localPath);
                    if (res.ok) {
                        const data = await res.json();
                        if (Array.isArray(data) && data.length > 1000) {
                            const verses = parseWlcJsonToVersesAndTokens(data);
                            if (verses.length > 1000) {
                                scriptureDataCache.wlcOtVerses = verses;
                                await setCachedFileData('wlc_ot_raw_json', data);
                                return verses;
                            }
                        }
                    }
                } catch (e) {}
            }

            // 2. Check IndexedDB cache
            const cachedRaw = await getCachedFileData('wlc_ot_raw_json');
            if (Array.isArray(cachedRaw) && cachedRaw.length > 1000) {
                const verses = parseWlcJsonToVersesAndTokens(cachedRaw);
                if (verses.length > 1000) {
                    scriptureDataCache.wlcOtVerses = verses;
                    return verses;
                }
            }

            // 3. Fetch Westminster Leningrad Codex (WLCC.json or WLC.json) from Bolls API
            for (const slug of ['WLCC', 'WLC', 'OT']) {
                try {
                    const res = await fetch(`https://bolls.life/static/translations/${slug}.json`);
                    if (res.ok) {
                        const data = await res.json();
                        if (Array.isArray(data) && data.length > 1000) {
                            await setCachedFileData('wlc_ot_raw_json', data);
                            const verses = parseWlcJsonToVersesAndTokens(data);
                            if (verses.length > 1000) {
                                scriptureDataCache.wlcOtVerses = verses;
                                return verses;
                            }
                        }
                    }
                } catch (e) {}
            }

            // 4. Fallback: Load all 39 books from OpenScriptures morphhb on jsDelivr CDN in parallel batches
            const allOtVerses = [];
            const batchSize = 10;
            for (let startB = 1; startB <= 39; startB += batchSize) {
                const promises = [];
                for (let b = startB; b < Math.min(40, startB + batchSize); b++) {
                    promises.push(fetchHebrewBookVerses(b));
                }
                const batchResults = await Promise.all(promises);
                batchResults.forEach(bv => {
                    if (Array.isArray(bv)) allOtVerses.push(...bv);
                });
            }
            if (allOtVerses.length > 1000) {
                scriptureDataCache.wlcOtVerses = allOtVerses;
                return allOtVerses;
            }

            return [];
        }

        function cleanBollsVerseText(rawText, slug = '') {
            let txt = String(rawText || '');
            // 1. Strip Strong's numbers, inline section headings, and ALL footnote / marginal-note tags WITH their content
            txt = txt
                .replace(/<S>\s*[GHgh]?\d+\s*<\/S>/gi, '')
                .replace(/<h[1-6]?[^>]*>[\s\S]*?<\/h[1-6]?>/gi, ' ')
                .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, '')
                .replace(/<f[^>]*>[\s\S]*?<\/f>/gi, '')
                .replace(/<fn[^>]*>[\s\S]*?<\/fn>/gi, '')
                .replace(/<note[^>]*>[\s\S]*?<\/note>/gi, '')
                .replace(/<rf[^>]*>[\s\S]*?<\/rf>/gi, '')
                .replace(/<small[^>]*>[\s\S]*?<\/small>/gi, '')
                .replace(/<span[^>]*class=["'][^"']*(?:foot|note|marg|ref|strong)[^"']*["'][^>]*>[\s\S]*?<\/span>/gi, '')
                .replace(/<br\s*\/?>\s*(?:[^<]*(?:Heb\.|Gr\.|Chald\.|Or,|or,)[\s\S]*)$/i, '');

            // 2. Strip remaining formatting tags (e.g. <i>...</i>) while keeping the Scripture words inside
            txt = txt
                .replace(/<[^>]+>/g, ' ')
                .replace(/&nbsp;/gi, ' ')
                .replace(/&amp;/gi, '&')
                .replace(/&quot;/gi, '"')
                .replace(/&#39;|&apos;/gi, "'")
                .replace(/\s+/g, ' ')
                .replace(/\s+([,.;:?!])/g, '$1')
                .trim();

            // 3. Fallback strip for untagged KJV 1769 translator marginal notes appended after verse-end punctuation
            //    (e.g. "...years: the day: Heb. between the day...", "...also. to rule the day: Heb. for the rule...", "...heaven. moving: or, creeping...")
            if (!slug || String(slug).toUpperCase() === 'KJV') {
                txt = txt.replace(/([.:;?!])\s+[A-Za-z][A-Za-z\s'’,\-]{0,42}:\s+(?:Heb\.|Gr\.|Chald\.|Or,|or,)\s+.*$/, '$1').trim();
            }
            return txt;
        }

        async function getEnglishOldTestamentVerses() {
            if (scriptureDataCache.engOtVerses && scriptureDataCache.engOtVerses.length > 1000) {
                return scriptureDataCache.engOtVerses;
            }

            const preferredSlug = currentOtVersionSlug || 'BSB';
            const cacheKey = `eng_ot_verses_${preferredSlug}_v3`;

            // 1. Check local ./ot.xml or ./ot.json in project folder
            try {
                const xmlRes = await fetch('./ot.xml');
                if (xmlRes.ok) {
                    const xmlText = await xmlRes.text();
                    const xmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
                    const extracted = extractAllVersesFromEmtvXml(xmlDoc).filter(v => v.bookNum >= 1 && v.bookNum <= 39);
                    if (extracted.length > 1000) {
                        scriptureDataCache.engOtVerses = extracted;
                        await setCachedFileData(cacheKey, extracted);
                        return extracted;
                    }
                }
            } catch (e) {}

            for (const localJson of ['./ot.json', './OT.json']) {
                try {
                    const jRes = await fetch(localJson);
                    if (jRes.ok) {
                        const data = await jRes.json();
                        if (Array.isArray(data) && data.length > 1000) {
                            const verses = [];
                            data.forEach(row => {
                                const bNum = parseInt(row.book || row.bookNum, 10);
                                if (bNum >= 1 && bNum <= 39) {
                                    const bookObj = bibleBooksList[bNum - 1];
                                    const cleanText = String(row.text || '').replace(/<S>\d+<\/S>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                                    if (bookObj && cleanText) {
                                        verses.push({ bookNum: bNum, bookName: bookObj.name, chapter: parseInt(row.chapter, 10) || 1, verse: parseInt(row.verse, 10) || 1, text: cleanText });
                                    }
                                }
                            });
                            if (verses.length > 1000) {
                                scriptureDataCache.engOtVerses = verses;
                                await setCachedFileData(cacheKey, verses);
                                return verses;
                            }
                        }
                    }
                } catch (e) {}
            }

            // 2. Check IndexedDB cache for the selected modern English OT version
            const cachedOt = await getCachedFileData(cacheKey);
            if (Array.isArray(cachedOt) && cachedOt.length > 1000) {
                scriptureDataCache.engOtVerses = cachedOt;
                return cachedOt;
            }

            // 3. Fetch Public-Domain English Old Testament (Books 1-39) from Bolls API (BSB, WEB, ASV, KJV, YLT)
        const allowedPublicDomainSlugs = ['BSB', 'WEB', 'ASV', 'KJV', 'YLT'];
        const safePreferred = allowedPublicDomainSlugs.includes(String(preferredSlug || '').toUpperCase()) ? String(preferredSlug).toUpperCase() : 'BSB';
        const slugOrder = [safePreferred, ...allowedPublicDomainSlugs].filter((v, i, a) => a.indexOf(v) === i);
            for (const slug of slugOrder) {
                try {
                    const res = await fetch(`https://bolls.life/static/translations/${slug}.json`);
                    if (!res.ok) continue;
                    const data = await res.json();
                    if (!Array.isArray(data) || data.length === 0) continue;

                    const otVerses = [];
                    const ntVerses = [];
                    for (let i = 0; i < data.length; i++) {
                        const row = data[i];
                        const bNum = parseInt(row.book, 10);
                        if (bNum < 1 || bNum > 66) continue;
                        const bookObj = bibleBooksList[bNum - 1];
                        if (!bookObj) continue;
                        const cleanText = cleanBollsVerseText(row.text, slug);
                        if (!cleanText) continue;
                        const vObj = {
                            bookNum: bNum,
                            bookName: bookObj.name,
                            chapter: parseInt(row.chapter, 10) || 1,
                            verse: parseInt(row.verse, 10) || 1,
                            text: cleanText
                        };
                        if (bNum <= 39) otVerses.push(vObj);
                        else ntVerses.push(vObj);
                    }

                    if (otVerses.length > 1000) {
                        scriptureDataCache.engOtVerses = otVerses;
                        await setCachedFileData(cacheKey, otVerses);
                        if (ntVerses.length > 1000) {
                            await setCachedFileData('remote_nt_emtv_modern', ntVerses);
                        }
                        return otVerses;
                    }
                } catch (e) {}
            }

            // 4. Fallback: Fetch Modern English Bible JSON (BBE) from jsDelivr CDN (thiagobodruk/bible)
            try {
                const res = await fetch('https://cdn.jsdelivr.net/gh/thiagobodruk/bible@master/json/en_bbe.json');
                if (res.ok) {
                    const booksData = await res.json();
                    if (Array.isArray(booksData) && booksData.length >= 39) {
                        const otVerses = [];
                        for (let bIdx = 0; bIdx < 39; bIdx++) {
                            const bObj = bibleBooksList[bIdx];
                            const bData = booksData[bIdx];
                            if (!bObj || !bData || !Array.isArray(bData.chapters)) continue;
                            bData.chapters.forEach((chapArr, cIdx) => {
                                if (!Array.isArray(chapArr)) return;
                                chapArr.forEach((vText, vIdx) => {
                                    const cleanText = String(vText || '').replace(/\{([^}]*)\}/g, '$1').replace(/\s+/g, ' ').trim();
                                    if (cleanText) {
                                        otVerses.push({
                                            bookNum: bObj.num,
                                            bookName: bObj.name,
                                            chapter: cIdx + 1,
                                            verse: vIdx + 1,
                                            text: cleanText
                                        });
                                    }
                                });
                            });
                        }
                        if (otVerses.length > 1000) {
                            scriptureDataCache.engOtVerses = otVerses;
                            await setCachedFileData('eng_ot_verses', otVerses);
                            return otVerses;
                        }
                    }
                }
            } catch (e) {}

            return [];
        }

        function normalizeDoor43StrongCode(rawStrong) {
            const raw = String(rawStrong || '').trim();
            if (!raw) return '';
            const parts = raw.split(/[:/\s,]+/).filter(Boolean);
            for (let i = parts.length - 1; i >= 0; i--) {
                const p = parts[i].toUpperCase();
                const m = p.match(/^([GH])0*(\d+)/);
                if (m) {
                    const prefix = m[1];
                    let digits = m[2];
                    // unfoldingWord UGNT/UHB uses 5-digit Strong's codes ending in a sub-sense digit (e.g. G35880 -> G3588, G06520 -> G652, H04300 -> H430)
                    if (/^[GH]\d{5}/.test(p) && digits.length >= 2) {
                        const trimmed = digits.slice(0, -1).replace(/^0+/, '');
                        if (trimmed) digits = trimmed;
                    } else {
                        digits = digits.replace(/^0+/, '');
                    }
                    if (digits) return prefix + digits;
                }
            }
            return '';
        }

        function normOrigForUltAlign(str) {
            return String(str || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f\u0591-\u05C7]/g, '')
                .toLowerCase()
                .replace(/ς/g, 'σ')
                .replace(/[^\u0370-\u03ff\u05d0-\u05ea]/g, '');
        }

        function parseDoor43UltBookUsfm(usfmText, bookNum) {
            const bookObj = bibleBooksList[bookNum - 1];
            if (!bookObj || !usfmText) return { verses: [], alignments: {} };

            const verses = [];
            const alignments = {}; // "book_chap_verse" -> [ { s, l, c, ew: [cleanEngWord, ...] } ]
            let curChap = 0;
            let curVerse = 0;
            let curBuf = '';

            const flushVerse = () => {
                if (!curChap || !curVerse || !curBuf) return;
                // Remove footnotes \f ... \f* and cross-references \x ... \x*
                let raw = curBuf
                    .replace(/\\f\b[\s\S]*?\\f\*/g, ' ')
                    .replace(/\\x\b[\s\S]*?\\x\*/g, ' ');

                // Extract exact \zaln-s ... \zaln-e\* alignment spans (supports nested \zaln-s for multi-word Greek/Hebrew phrases)
                const vAligns = [];
                const activeStack = [];
                const tokenRe = /\\zaln-s\s*\|([^\\*]*)\\\*|\\zaln-e\\\*|\\w\s+([^|\\]+?)(?:\|[^\\*]*)?\\w\*/g;
                let tm;
                while ((tm = tokenRe.exec(raw)) !== null) {
                    if (tm[1] !== undefined) {
                        const attrs = tm[1];
                        const stRaw = (attrs.match(/x-strong="([^"]+)"/) || [])[1] || '';
                        const lemRaw = (attrs.match(/x-lemma="([^"]+)"/) || [])[1] || '';
                        const cntRaw = (attrs.match(/x-content="([^"]+)"/) || [])[1] || '';
                        const entry = {
                            s: normalizeDoor43StrongCode(stRaw),
                            l: normOrigForUltAlign(lemRaw),
                            c: normOrigForUltAlign(cntRaw),
                            ew: []
                        };
                        activeStack.push(entry);
                        vAligns.push(entry);
                    } else if (tm[0].startsWith('\\zaln-e')) {
                        if (activeStack.length > 0) activeStack.pop();
                    } else if (tm[2] !== undefined) {
                        const engClean = tm[2].toLowerCase().replace(/[^a-z0-9']/g, '');
                        if (engClean && activeStack.length > 0) {
                            for (let k = 0; k < activeStack.length; k++) {
                                activeStack[k].ew.push(engClean);
                            }
                        }
                    }
                }

                // Extract crisp clean reading text
                const cleanText = raw
                    .replace(/\\zaln-s\s*\|[^\\*]*\\\*/g, '')
                    .replace(/\\zaln-e\\\*/g, '')
                    .replace(/\\w\s+([^|\\]+?)(?:\|[^\\*]*)?\\w\*/g, '$1')
                    .replace(/\\[a-z0-9]+\*?/gi, ' ')
                    .replace(/\s+/g, ' ')
                    .replace(/\s+([,.;:?!’”'\)])/g, '$1')
                    .replace(/([“‘\(])\s+/g, '$1')
                    .trim();

                if (cleanText) {
                    verses.push({
                        bookNum,
                        bookName: bookObj.name,
                        chapter: curChap,
                        verse: curVerse,
                        text: cleanText
                    });
                    const usefulAligns = vAligns.filter(a => a.ew.length > 0 && (a.s || a.l || a.c));
                    if (usefulAligns.length > 0) {
                        alignments[`${bookNum}_${curChap}_${curVerse}`] = usefulAligns;
                    }
                }
                curBuf = '';
            };

            const lines = usfmText.split(/\r?\n/);
            for (let i = 0; i < lines.length; i++) {
                const ln = lines[i].trim();
                if (!ln) continue;
                const cMatch = ln.match(/^\\c\s+(\d+)/);
                if (cMatch) {
                    flushVerse();
                    curChap = parseInt(cMatch[1], 10) || 0;
                    curVerse = 0;
                    continue;
                }
                if (/^\\(?:id|usfm|ide|h|toc\d*|mt\d*|s\d*|ms\d*|mr|r|d|cl|rem|ts)\b/i.test(ln)) {
                    if (/^\\(?:s\d*|ms\d*|mr|r)\b/i.test(ln)) flushVerse();
                    continue;
                }
                const vMatch = ln.match(/^\\v\s+(\d+)(?:-\d+)?\s*(.*)$/);
                if (vMatch) {
                    flushVerse();
                    curVerse = parseInt(vMatch[1], 10) || 0;
                    curBuf = vMatch[2] || '';
                } else if (curChap && curVerse) {
                    if (/^\\(?:p|q\d*|m|pi\d*|li\d*|b|nb|pc|pm\w*)\b/i.test(ln)) {
                        const stripped = ln.replace(/^\\[a-z0-9]+\s*/i, '');
                        if (stripped) curBuf += ' ' + stripped;
                    } else {
                        curBuf += ' ' + ln;
                    }
                }
            }
            flushVerse();
            return { verses, alignments };
        }

        const ultAlignBookPending = new Map();
        async function ensureUltBookAlignmentLoaded(bookNum) {
            const bNum = parseInt(bookNum, 10);
            if (!bNum || bNum < 1 || bNum > 66) return false;
            if (!scriptureDataCache.ultAlignMap) scriptureDataCache.ultAlignMap = new Map();
            if (!scriptureDataCache.ultAlignLoadedBooks) scriptureDataCache.ultAlignLoadedBooks = new Set();
            if (scriptureDataCache.ultAlignLoadedBooks.has(bNum)) return true;
            if (ultAlignBookPending.has(bNum)) return ultAlignBookPending.get(bNum);

            const prom = (async () => {
                const cacheKey = `ult_book_align_v1_${bNum}`;
                const cached = await getCachedFileData(cacheKey);
                if (cached && cached.alignments && Object.keys(cached.alignments).length > 0) {
                    Object.keys(cached.alignments).forEach(vk => scriptureDataCache.ultAlignMap.set(vk, cached.alignments[vk]));
                    scriptureDataCache.ultAlignLoadedBooks.add(bNum);
                    return true;
                }

                const usfmFile = DOOR43_ULT_BOOK_FILES[bNum];
                if (!usfmFile) return false;
                const urls = [
                    `https://git.door43.org/unfoldingWord/en_ult/raw/branch/master/${usfmFile}`,
                    `https://cdn.door43.org/u/unfoldingWord/en_ult/master/${usfmFile}`
                ];
                for (let i = 0; i < urls.length; i++) {
                    try {
                        const res = await fetch(urls[i]);
                        if (!res.ok) continue;
                        const txt = await res.text();
                        if (!txt || !txt.includes('\\v ')) continue;
                        const parsed = parseDoor43UltBookUsfm(txt, bNum);
                        if (Object.keys(parsed.alignments).length > 0) {
                            Object.keys(parsed.alignments).forEach(vk => scriptureDataCache.ultAlignMap.set(vk, parsed.alignments[vk]));
                            scriptureDataCache.ultAlignLoadedBooks.add(bNum);
                            await setCachedFileData(cacheKey, { alignments: parsed.alignments, savedAt: Date.now() });
                            return true;
                        }
                    } catch (e) {}
                }
                return false;
            })();

            ultAlignBookPending.set(bNum, prom);
            const ok = await prom;
            ultAlignBookPending.delete(bNum);
            return ok;
        }
        window.ensureUltBookAlignmentLoaded = ensureUltBookAlignmentLoaded;

        function extractHelloAoVerseText(contentItem) {
            if (!contentItem) return '';
            if (typeof contentItem.text === 'string' && contentItem.text.trim()) {
                return contentItem.text.replace(/\s+/g, ' ').trim();
            }
            if (Array.isArray(contentItem.content)) {
                const pieces = [];
                contentItem.content.forEach(part => {
                    if (typeof part === 'string') {
                        pieces.push(part);
                    } else if (part && typeof part === 'object') {
                        if (typeof part.text === 'string') pieces.push(part.text);
                        else if (part.lineBreak) pieces.push(' ');
                    }
                });
                return pieces.join(' ').replace(/\s+/g, ' ').replace(/\s+([,.;:?!’”'\)])/g, '$1').trim();
            }
            return '';
        }

        function parseHelloAoCompleteJson(data) {
            if (!data || !Array.isArray(data.books)) return [];
            const all66 = [];
            data.books.forEach(bEntry => {
                const bMeta = bEntry.book || bEntry;
                const rawId = String(bMeta.id || bEntry.id || '').toUpperCase();
                const bNum = USFM_BOOK_CODE_TO_NUM[rawId] || parseInt(bMeta.order || bEntry.order || '0', 10);
                if (!bNum || bNum < 1 || bNum > 66) return;
                const bookObj = bibleBooksList[bNum - 1];
                if (!bookObj) return;
                const chaps = Array.isArray(bEntry.chapters) ? bEntry.chapters : [];
                chaps.forEach(cEntry => {
                    const cObj = cEntry.chapter || cEntry;
                    const cNum = parseInt(cObj.number || cEntry.number || '0', 10);
                    if (!cNum) return;
                    const items = Array.isArray(cObj.content) ? cObj.content : [];
                    items.forEach(item => {
                        if (!item || item.type !== 'verse') return;
                        const vNum = parseInt(item.number, 10);
                        const txt = extractHelloAoVerseText(item);
                        if (vNum && txt) {
                            all66.push({
                                bookNum: bNum,
                                bookName: bookObj.name,
                                chapter: cNum,
                                verse: vNum,
                                text: txt
                            });
                        }
                    });
                });
            });
            all66.sort((a, b) => (a.bookNum - b.bookNum) || (a.chapter - b.chapter) || (a.verse - b.verse));
            return all66;
        }

        async function fetchHelloAoFull66Bible(cleanSlug) {
            const rawIds = HELLOAO_TRANSLATION_IDS[cleanSlug];
            if (!rawIds) return null;
            const idList = Array.isArray(rawIds) ? rawIds : [rawIds];
            for (let k = 0; k < idList.length; k++) {
                const helloId = idList[k];
                const urls = [
                    `https://bible.helloao.org/api/${helloId}/complete.simple.json`,
                    `https://bible.helloao.org/api/${helloId}/complete.json`
                ];
                for (let i = 0; i < urls.length; i++) {
                    try {
                        const res = await fetch(urls[i]);
                        if (!res.ok) continue;
                        const data = await res.json();
                        const parsed = parseHelloAoCompleteJson(data);
                        if (parsed.length > 20000) return parsed;
                    } catch (e) {}
                }
            }
            return null;
        }

        function parseThiagobodrukBibleJson(booksData) {
            if (!Array.isArray(booksData) || booksData.length < 66) return [];
            const all66 = [];
            for (let bIdx = 0; bIdx < 66; bIdx++) {
                const bObj = bibleBooksList[bIdx];
                const bData = booksData[bIdx];
                if (!bObj || !bData || !Array.isArray(bData.chapters)) continue;
                for (let cIdx = 0; cIdx < bData.chapters.length; cIdx++) {
                    const chapArr = bData.chapters[cIdx];
                    if (!Array.isArray(chapArr)) continue;
                    for (let vIdx = 0; vIdx < chapArr.length; vIdx++) {
                        const rawV = chapArr[vIdx];
                        if (typeof rawV !== 'string') continue;
                        const cleanText = rawV
                            .replace(/<[^>]+>/g, ' ')
                            .replace(/\{([^}]*)\}/g, '$1')
                            .replace(/\s+/g, ' ')
                            .replace(/\s+([,.;:?!’”'\)])/g, '$1')
                            .trim();
                        if (cleanText) {
                            all66.push({
                                bookNum: bObj.num,
                                bookName: bObj.name,
                                chapter: cIdx + 1,
                                verse: vIdx + 1,
                                text: cleanText
                            });
                        }
                    }
                }
            }
            return all66;
        }

        async function fetchThiagobodrukFull66Bible(cleanSlug) {
            const tbId = THIAGOBODRUK_JSON_IDS[cleanSlug];
            if (!tbId) return null;
            const urls = [
                `https://cdn.jsdelivr.net/gh/thiagobodruk/bible@master/json/${tbId}.json`,
                `https://raw.githubusercontent.com/thiagobodruk/bible/master/json/${tbId}.json`
            ];
            for (let i = 0; i < urls.length; i++) {
                try {
                    const res = await fetch(urls[i]);
                    if (!res.ok) continue;
                    const txt = (await res.text()).replace(/^\uFEFF/, '');
                    const data = JSON.parse(txt);
                    const parsed = parseThiagobodrukBibleJson(data);
                    if (parsed.length > 20000) return parsed;
                } catch (e) {}
            }
            return null;
        }

        function resolveLebBookNum(rawBookCode) {
            const clean = String(rawBookCode || '').trim().toLowerCase().replace(/[\s\.]+/g, '');
            if (!clean) return 0;
            if (bookNumberMap[clean]) return bookNumberMap[clean];
            const extra = {
                ge: 1, ex: 2, le: 3, nu: 4, dt: 5, jos: 6, jdg: 7, ru: 8,
                '1sa': 9, '2sa': 10, '1ki': 11, '2ki': 12, '1ch': 13, '2ch': 14,
                ezr: 15, ne: 16, es: 17, job: 18, ps: 19, pr: 20, ec: 21, so: 22,
                is: 23, je: 24, la: 25, eze: 26, da: 27, ho: 28, joe: 29, am: 30,
                ob: 31, jon: 32, mic: 33, na: 34, hab: 35, zep: 36, hag: 37, zec: 38, mal: 39,
                mt: 40, mk: 41, lk: 42, jn: 43, ac: 44, ro: 45, '1co': 46, '2co': 47,
                ga: 48, eph: 49, php: 50, col: 51, '1th': 52, '2th': 53, '1ti': 54, '2ti': 55,
                tit: 56, phm: 57, heb: 58, jas: 59, '1pe': 60, '2pe': 61, '1jn': 62, '2jn': 63, '3jn': 64,
                jude: 65, jud: 65, re: 66, rev: 66
            };
            if (extra[clean]) return extra[clean];
            const found = bibleBooksList.find(b =>
                b.aliases.includes(clean) ||
                b.name.toLowerCase().replace(/\s+/g, '').startsWith(clean)
            );
            return found ? found.num : 0;
        }

        function parseLebTabsText(tabsText) {
            if (!tabsText) return [];
            const lines = tabsText.split(/\r?\n/);
            const all66 = [];
            for (let i = 0; i < lines.length; i++) {
                const ln = lines[i].trim();
                if (!ln) continue;
                const cols = ln.split('\t');
                if (cols.length < 2) continue;
                let bNum = 0, chap = 0, verse = 0, txt = '';
                if (cols.length >= 4 && /^\d+$/.test(cols[1].trim()) && /^\d+$/.test(cols[2].trim())) {
                    bNum = resolveLebBookNum(cols[0]);
                    chap = parseInt(cols[1], 10);
                    verse = parseInt(cols[2], 10);
                    txt = cols.slice(3).join(' ');
                } else {
                    const m = cols[0].trim().match(/^([1-3]?\s*[A-Za-z]+)[\s\.]*(\d+)[:\.](\d+)$/);
                    if (m) {
                        bNum = resolveLebBookNum(m[1]);
                        chap = parseInt(m[2], 10);
                        verse = parseInt(m[3], 10);
                        txt = cols.slice(1).join(' ');
                    }
                }
                const bookObj = bNum ? bibleBooksList[bNum - 1] : null;
                const cleanText = String(txt || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                if (bookObj && chap > 0 && verse > 0 && cleanText) {
                    all66.push({ bookNum: bNum, bookName: bookObj.name, chapter: chap, verse, text: cleanText });
                }
            }
            all66.sort((a, b) => (a.bookNum - b.bookNum) || (a.chapter - b.chapter) || (a.verse - b.verse));
            return all66;
        }

        function parseLebLogosXml(xmlText) {
            if (!xmlText || !xmlText.includes('<')) return [];
            const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
            if (!doc || doc.querySelector('parsererror')) return [];
            // Strip Logos footnotes & headings before reading verse text
            doc.querySelectorAll('note, periscope, pericope, title, heading, head, ul').forEach(el => el.remove());

            // Format A: <verse> or <v> elements with id/osisID/n attributes
            const vNodes = doc.querySelectorAll('verse, v');
            if (vNodes.length > 20000) {
                const all66 = [];
                vNodes.forEach(vn => {
                    const refAttr = vn.getAttribute('id') || vn.getAttribute('osisID') || vn.getAttribute('ref') || '';
                    const m = refAttr.match(/^([1-3]?\s*[A-Za-z]+)[\s\.]+(\d+)[:\.](\d+)/);
                    if (!m) return;
                    const bNum = resolveLebBookNum(m[1]);
                    const bookObj = bNum ? bibleBooksList[bNum - 1] : null;
                    const chap = parseInt(m[2], 10);
                    const verse = parseInt(m[3], 10);
                    const txt = (vn.textContent || '').replace(/\s+/g, ' ').trim();
                    if (bookObj && chap && verse && txt) {
                        all66.push({ bookNum: bNum, bookName: bookObj.name, chapter: chap, verse, text: txt });
                    }
                });
                if (all66.length > 20000) return all66;
            }

            // Format B: Logos LEB milestone <verse-number id="Heb 1:1"> inside <book>/<chapter>
            const milestones = doc.querySelectorAll('verse-number');
            if (milestones.length > 20000) {
                const all66 = [];
                const walker = doc.createTreeWalker(doc.documentElement, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null, false);
                let curB = 0, curC = 0, curV = 0, buf = [];
                const flush = () => {
                    if (!curB || !curC || !curV) return;
                    const bookObj = bibleBooksList[curB - 1];
                    const cleanText = buf.join(' ').replace(/\s+/g, ' ').replace(/\s+([,.;:?!’”'\)])/g, '$1').trim();
                    if (bookObj && cleanText) {
                        all66.push({ bookNum: curB, bookName: bookObj.name, chapter: curC, verse: curV, text: cleanText });
                    }
                    buf = [];
                };
                let node;
                while ((node = walker.nextNode())) {
                    if (node.nodeType === 1) {
                        const tag = (node.localName || node.nodeName || '').toLowerCase();
                        if (tag === 'verse-number') {
                            flush();
                            const idAttr = node.getAttribute('id') || '';
                            const m = idAttr.match(/^([1-3]?\s*[A-Za-z]+)\s+(\d+):(\d+)/);
                            if (m) {
                                curB = resolveLebBookNum(m[1]);
                                curC = parseInt(m[2], 10) || 0;
                                curV = parseInt(m[3], 10) || 0;
                            }
                        }
                    } else if (node.nodeType === 3 && curB && curC && curV) {
                        const pTag = node.parentElement ? (node.parentElement.localName || node.parentElement.nodeName || '').toLowerCase() : '';
                        if (pTag !== 'verse-number' && pTag !== 'chapter-number') {
                            const t = (node.nodeValue || '').trim();
                            if (t) buf.push(t);
                        }
                    }
                }
                flush();
                if (all66.length > 20000) return all66;
            }
            return [];
        }

        async function fetchLebXmlOrTabsFull66Bible() {
            // 1. Optional local ./LEB.xml in the repo folder
            for (const localPath of ['./LEB.xml', './leb.xml']) {
                try {
                    const res = await fetch(localPath);
                    if (!res.ok) continue;
                    const parsed = parseLebLogosXml(await res.text());
                    if (parsed.length > 20000) return parsed;
                } catch (e) {}
            }
            // 2. Open GitHub mirror of Logos's official LEB.xml / LEB.tabs.txt (non-commercial)
            const tabUrls = [
                'https://cdn.jsdelivr.net/gh/adamb924/lexham-to-sqlite@master/LEB.tabs.txt',
                'https://raw.githubusercontent.com/adamb924/lexham-to-sqlite/master/LEB.tabs.txt'
            ];
            for (let i = 0; i < tabUrls.length; i++) {
                try {
                    const res = await fetch(tabUrls[i]);
                    if (!res.ok) continue;
                    const parsed = parseLebTabsText(await res.text());
                    if (parsed.length > 20000) return parsed;
                } catch (e) {}
            }
            const xmlUrls = [
                'https://cdn.jsdelivr.net/gh/adamb924/lexham-to-sqlite@master/LEB.stripped.xml',
                'https://raw.githubusercontent.com/adamb924/lexham-to-sqlite/master/LEB.stripped.xml'
            ];
            for (let i = 0; i < xmlUrls.length; i++) {
                try {
                    const res = await fetch(xmlUrls[i]);
                    if (!res.ok) continue;
                    const parsed = parseLebLogosXml(await res.text());
                    if (parsed.length > 20000) return parsed;
                } catch (e) {}
            }
            return null;
        }

        async function fetchBollsFull66Bible(cleanSlug) {
            try {
                const res = await fetch(`https://bolls.life/static/translations/${cleanSlug}.json`);
                if (!res.ok) return null;
                const data = await res.json();
                if (!Array.isArray(data) || data.length === 0) return null;
                const all66 = [];
                for (let i = 0; i < data.length; i++) {
                    const row = data[i];
                    const bNum = parseInt(row.book, 10);
                    if (bNum < 1 || bNum > 66) continue;
                    const bookObj = bibleBooksList[bNum - 1];
                    if (!bookObj) continue;
                    const cleanText = cleanBollsVerseText(row.text, cleanSlug);
                    if (!cleanText) continue;
                    all66.push({
                        bookNum: bNum,
                        bookName: bookObj.name,
                        chapter: parseInt(row.chapter, 10) || 1,
                        verse: parseInt(row.verse, 10) || 1,
                        text: cleanText
                    });
                }
                return all66.length > 20000 ? all66 : null;
            } catch (e) {
                return null;
            }
        }

        async function getEnglishFull66BibleVerses(slug) {
            const cleanSlug = String(slug || 'BSB').trim().toUpperCase();
            if (!FULL_66_ENGLISH_SLUGS.includes(cleanSlug)) return null;

            if (!scriptureDataCache.engFull66BySlug) scriptureDataCache.engFull66BySlug = {};
            if (scriptureDataCache.engFull66BySlug[cleanSlug] && scriptureDataCache.engFull66BySlug[cleanSlug].length > 20000) {
                if (cleanSlug === 'ULT') ensureUltBookAlignmentLoaded(currentRenderedBookNum || 1);
                return scriptureDataCache.engFull66BySlug[cleanSlug];
            }

            const cacheKey = `eng_full_66_${cleanSlug}_v4`;
            const cached = await getCachedFileData(cacheKey);
            if (Array.isArray(cached) && cached.length > 20000) {
                scriptureDataCache.engFull66BySlug[cleanSlug] = cached;
                scriptureDataCache.engOtVerses = cached.filter(v => v.bookNum >= 1 && v.bookNum <= 39);
                if (cleanSlug === 'ULT') ensureUltBookAlignmentLoaded(currentRenderedBookNum || 1);
                return cached;
            }

            let all66 = null;
            if (cleanSlug === 'LEB') {
                // LEB: Verified en_leb.json (thiagobodruk/bible) -> Official LEB.xml / LEB.tabs.txt -> Bolls fallback
                all66 = await fetchThiagobodrukFull66Bible('LEB');
                if (!all66) all66 = await fetchLebXmlOrTabsFull66Bible();
                if (!all66) all66 = await fetchBollsFull66Bible('LEB');
            } else if (['ULT', 'MSB', 'LSV', 'FBV'].includes(cleanSlug)) {
                all66 = await fetchHelloAoFull66Bible(cleanSlug);
                if (!all66) all66 = await fetchThiagobodrukFull66Bible(cleanSlug);
                if (!all66) all66 = await fetchBollsFull66Bible(cleanSlug);
            } else {
                all66 = await fetchBollsFull66Bible(cleanSlug);
                if (!all66) all66 = await fetchHelloAoFull66Bible(cleanSlug);
                if (!all66) all66 = await fetchThiagobodrukFull66Bible(cleanSlug);
            }

            if (all66 && all66.length > 20000) {
                scriptureDataCache.engFull66BySlug[cleanSlug] = all66;
                scriptureDataCache.engOtVerses = all66.filter(v => v.bookNum >= 1 && v.bookNum <= 39);
                await setCachedFileData(cacheKey, all66);
                if (cleanSlug === 'ULT') ensureUltBookAlignmentLoaded(currentRenderedBookNum || 1);
                return all66;
            }
            return null;
        }
        window.getEnglishFull66BibleVerses = getEnglishFull66BibleVerses;

        async function getFullCorpusVerses(sourceType, silent = false, strictTranslation = false) {
            const cacheSlot = (sourceType === 'srgnt' && currentOriginalGreekSlug === 'SBLGNT') ? 'sblgnt' : sourceType;
            if (scriptureDataCache.fullVerses[cacheSlot] && scriptureDataCache.fullVerses[cacheSlot].length > 0) {
                return scriptureDataCache.fullVerses[cacheSlot];
            }

            if (sourceType === 'emtv') {
                const selectedSlug = String(currentOtVersionSlug || 'BSB').trim().toUpperCase();
                if (FULL_66_ENGLISH_SLUGS.includes(selectedSlug)) {
                    const full66 = await getEnglishFull66BibleVerses(selectedSlug);
                    if (full66 && full66.length > 20000) {
                        scriptureDataCache.fullVerses.emtv = full66;
                        return full66;
                    }
                    // NEVER silently substitute BSB under another translation's badge!
                    if (strictTranslation) {
                        return null;
                    }
                    if (selectedSlug !== 'BSB') {
                        const fallbackBsb = await getEnglishFull66BibleVerses('BSB');
                        if (fallbackBsb && fallbackBsb.length > 20000) {
                            currentOtVersionSlug = 'BSB';
                            updateCorpusUIButtons('emtv');
                            if (srgntStatus) {
                                srgntStatus.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-500 mr-1"></i> ${selectedSlug} unavailable — showing BSB`;
                            }
                            scriptureDataCache.fullVerses.emtv = fallbackBsb;
                            return fallbackBsb;
                        }
                    }
                }

                let ntVerses = [];
                let otVerses = [];

                const xmlDoc = await getEmtvXmlDoc(true);
                if (xmlDoc) {
                    const extracted = extractAllVersesFromEmtvXml(xmlDoc);
                    otVerses = extracted.filter(v => v.bookNum >= 1 && v.bookNum <= 39);
                    ntVerses = extracted.filter(v => v.bookNum >= 40 && v.bookNum <= 66);
                }

                if (otVerses.length === 0) {
                    otVerses = await getEnglishOldTestamentVerses();
                }

                if (ntVerses.length === 0) {
                    const remoteNt = await fetchRemoteBibleFallback('emtv');
                    if (remoteNt && remoteNt.length > 0) ntVerses = remoteNt;
                }

                if (ntVerses.length === 0 && !silent) {
                    const pickedDoc = await getEmtvXmlDoc(false);
                    if (pickedDoc) {
                        const extracted = extractAllVersesFromEmtvXml(pickedDoc);
                        ntVerses = extracted.filter(v => v.bookNum >= 40 && v.bookNum <= 66);
                        if (otVerses.length === 0) {
                            otVerses = extracted.filter(v => v.bookNum >= 1 && v.bookNum <= 39);
                        }
                    }
                }

                const combined = [...otVerses, ...ntVerses];
                if (combined.length > 0) {
                    scriptureDataCache.fullVerses.emtv = combined;
                }
                return combined;
            } else {
                const otHebrewPromise = getHebrewOldTestamentVerses();
                let ntGreekVerses = [];

                if (currentOriginalGreekSlug === 'SBLGNT') {
                    // Load all 27 NT books of The Greek New Testament: SBL Edition (SBLGNT · CC BY 4.0) via MorphGNT/SBLGNT
                    const cachedSblAll = await getCachedFileData('sblgnt_nt_full_v1');
                    if (Array.isArray(cachedSblAll) && cachedSblAll.length > 7000) {
                        ntGreekVerses = cachedSblAll;
                    } else {
                        const batchSize = 9;
                        for (let startB = 40; startB <= 66; startB += batchSize) {
                            const proms = [];
                            for (let b = startB; b < Math.min(67, startB + batchSize); b++) {
                                proms.push(fetchGreekNtBookVerses(b));
                            }
                            const batchRes = await Promise.all(proms);
                            batchRes.forEach(bv => {
                                if (Array.isArray(bv)) ntGreekVerses.push(...bv);
                            });
                        }
                        if (ntGreekVerses.length > 7000) {
                            await setCachedFileData('sblgnt_nt_full_v1', ntGreekVerses);
                        }
                    }
                } else {
                    const tsvText = await getSrgntTsvText(true);
                    if (tsvText) {
                        ntGreekVerses = extractAllVersesFromSrgntTsv(tsvText);
                    }

                    if (ntGreekVerses.length === 0) {
                        const remoteNt = await fetchRemoteBibleFallback('srgnt');
                        if (remoteNt && remoteNt.length > 0) ntGreekVerses = remoteNt;
                    }

                    if (ntGreekVerses.length === 0 && !silent) {
                        const pickedTsv = await getSrgntTsvText(false);
                        if (pickedTsv) {
                            ntGreekVerses = extractAllVersesFromSrgntTsv(pickedTsv);
                        }
                    }
                }

                const otHebrewVerses = await otHebrewPromise;
                const combined = [...otHebrewVerses, ...ntGreekVerses];
                if (combined.length > 0) {
                    scriptureDataCache.fullVerses[cacheSlot] = combined;
                }
                return combined;
            }
        }

        async function fetchRemoteBibleFallback(sourceType) {
            const cacheKey = `remote_nt_${sourceType}_${currentOtVersionSlug || 'BSB'}_v2`;
            const cachedVerses = await getCachedFileData(cacheKey);
            if (Array.isArray(cachedVerses) && cachedVerses.length > 1000) {
                return cachedVerses;
            }

            const pdSlugs = ['BSB', 'WEB', 'ASV', 'KJV', 'YLT'];
        const safeCurrentSlug = pdSlugs.includes(String(currentOtVersionSlug || '').toUpperCase()) ? String(currentOtVersionSlug).toUpperCase() : 'BSB';
        const candidateSlugs = sourceType === 'srgnt'
            ? ['NT', 'TR', 'BYZ']
            : [safeCurrentSlug, ...pdSlugs].filter((v, i, a) => a.indexOf(v) === i);
            for (const slug of candidateSlugs) {
                try {
                    const res = await fetch(`https://bolls.life/static/translations/${slug}.json`);
                    if (!res.ok) continue;
                    const data = await res.json();
                    if (!Array.isArray(data) || data.length === 0) continue;

                    const verses = [];
                    for (let i = 0; i < data.length; i++) {
                        const row = data[i];
                        const bNum = parseInt(row.book, 10);
                        if (bNum < 40 || bNum > 66) continue;
                        const bookObj = bibleBooksList[bNum - 1];
                        if (!bookObj) continue;
                        const cleanText = cleanBollsVerseText(row.text, slug);
                        if (cleanText) {
                            verses.push({
                                bookNum: bNum,
                                bookName: bookObj.name,
                                chapter: parseInt(row.chapter, 10) || 1,
                                verse: parseInt(row.verse, 10) || 1,
                                text: cleanText
                            });
                        }
                    }

                    if (verses.length > 1000) {
                        await setCachedFileData(cacheKey, verses);
                        return verses;
                    }
                } catch (e) {}
            }
            return null;
        }

        async function getEmtvXmlDoc(silent = false) {
            if (scriptureDataCache.emtvDoc) return scriptureDataCache.emtvDoc;
            try {
                const res = await fetch('./emtv.xml');
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const xmlText = await res.text();
                await setCachedFileData('emtv.xml', xmlText);
                scriptureDataCache.emtvDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
                return scriptureDataCache.emtvDoc;
            } catch (e) {
                const cached = await getCachedFileData('emtv.xml');
                if (cached) {
                    scriptureDataCache.emtvDoc = new DOMParser().parseFromString(cached, 'application/xml');
                    return scriptureDataCache.emtvDoc;
                }
                if (silent) return null;
                return new Promise((resolve) => {
                    const input = document.getElementById('fallbackEmtvInput');
                    input.onchange = (ev) => {
                        const file = ev.target.files[0];
                        if (!file) { resolve(null); return; }
                        const reader = new FileReader();
                        reader.onload = async (rev) => {
                            await setCachedFileData('emtv.xml', rev.target.result);
                            scriptureDataCache.emtvDoc = new DOMParser().parseFromString(rev.target.result, 'application/xml');
                            resolve(scriptureDataCache.emtvDoc);
                        };
                        reader.readAsText(file);
                    };
                    input.click();
                });
            }
        }

        async function getSrgntTsvText(silent = false) {
            if (scriptureDataCache.srgntText) return scriptureDataCache.srgntText;
            try {
                const res = await fetch('./srgnt.tsv');
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const tsvText = await res.text();
                await setCachedFileData('srgnt.tsv', tsvText);
                scriptureDataCache.srgntText = tsvText;
                return scriptureDataCache.srgntText;
            } catch (e) {
                const cached = await getCachedFileData('srgnt.tsv');
                if (cached) {
                    scriptureDataCache.srgntText = cached;
                    return scriptureDataCache.srgntText;
                }
                if (silent) return null;
                return new Promise((resolve) => {
                    const input = document.getElementById('fallbackSrgntInput');
                    input.onchange = (ev) => {
                        const file = ev.target.files[0];
                        if (!file) { resolve(null); return; }
                        const reader = new FileReader();
                        reader.onload = async (rev) => {
                            await setCachedFileData('srgnt.tsv', rev.target.result);
                            scriptureDataCache.srgntText = rev.target.result;
                            resolve(scriptureDataCache.srgntText);
                        };
                        reader.readAsText(file);
                    };
                    input.click();
                });
            }
        }

        function resolveBookObjFromAttrOrIndex(bNode, bIdx, totalBooks) {
            const attrs = ['name', 'n', 'bname', 'bsname', 'osisID', 'id', 'title', 'number', 'bnumber', 'num'];
            for (const a of attrs) {
                const val = (bNode.getAttribute(a) || '').toLowerCase().trim();
                if (!val) continue;
                const cleanVal = val.replace(/[\s\.]+/g, '');
                if (bookNumberMap[cleanVal]) {
                    return bibleBooksList[bookNumberMap[cleanVal] - 1];
                }
                const asNum = parseInt(val, 10);
                if (!isNaN(asNum) && String(asNum) === val) {
                    const mappedNum = (totalBooks <= 27 && asNum >= 1 && asNum <= 27) ? (asNum + 39) : asNum;
                    if (mappedNum >= 1 && mappedNum <= 66) {
                        return bibleBooksList[mappedNum - 1];
                    }
                }
            }
            const fallbackNum = (totalBooks <= 27) ? (40 + bIdx) : (1 + bIdx);
            return bibleBooksList[Math.min(65, Math.max(0, fallbackNum - 1))];
        }

        function extractAllVersesFromEmtvXml(xmlDoc) {
            const results = [];
            const bookNodes = Array.from(xmlDoc.querySelectorAll('book, b, BIBLEBOOK, div[type="book"]'));
            if (bookNodes.length > 0) {
                bookNodes.forEach((bNode, bIdx) => {
                    const bookObj = resolveBookObjFromAttrOrIndex(bNode, bIdx, bookNodes.length);
                    if (!bookObj) return;
                    const chapNodes = Array.from(bNode.querySelectorAll('chapter, c, CHAPTER, div[type="chapter"]'));
                    chapNodes.forEach((cNode, cIdx) => {
                        const cVal = cNode.getAttribute('number') || cNode.getAttribute('n') || cNode.getAttribute('cnumber') || cNode.getAttribute('id') || cNode.getAttribute('num') || '';
                        const cMatch = cVal.match(/(\d+)$/);
                        const chapterNum = cMatch ? parseInt(cMatch[1], 10) : (cIdx + 1);
                        const verseNodes = Array.from(cNode.querySelectorAll('verse, v, VERS'));
                        verseNodes.forEach((vNode, vIdx) => {
                            const vAttr = vNode.getAttribute('number') || vNode.getAttribute('n') || vNode.getAttribute('vnumber') || vNode.getAttribute('id') || vNode.getAttribute('osisID') || '';
                            const vMatch = vAttr.match(/(\d+)$/);
                            const vNum = vMatch ? parseInt(vMatch[1], 10) : (vIdx + 1);
                            const txt = vNode.textContent.replace(/\s+/g, ' ').trim();
                            if (txt) {
                                results.push({
                                    bookNum: bookObj.num,
                                    bookName: bookObj.name,
                                    chapter: chapterNum,
                                    verse: vNum,
                                    text: txt
                                });
                            }
                        });
                    });
                });
                if (results.length > 0) return results;
            }

            const allVerses = Array.from(xmlDoc.querySelectorAll('verse, v, VERS'));
            allVerses.forEach(vNode => {
                const bAttr = (vNode.getAttribute('book') || vNode.getAttribute('b') || vNode.getAttribute('bname') || vNode.getAttribute('osisID') || vNode.getAttribute('ref') || '').toLowerCase();
                const cAttr = vNode.getAttribute('chapter') || vNode.getAttribute('c') || '';
                const vAttr = vNode.getAttribute('verse') || vNode.getAttribute('v') || vNode.getAttribute('number') || vNode.getAttribute('n') || '';
                if (!bAttr) return;

                let bookNum = null;
                let chapNum = parseInt(cAttr, 10);
                let verseNum = parseInt(vAttr, 10);

                if (bAttr.includes('.')) {
                    const parts = bAttr.split('.');
                    const cleanB = parts[0].replace(/[\s\.]+/g, '');
                    bookNum = bookNumberMap[cleanB] || null;
                    if (!chapNum && parts[1]) chapNum = parseInt(parts[1], 10);
                    if (!verseNum && parts[2]) verseNum = parseInt(parts[2], 10);
                } else {
                    const cleanB = bAttr.replace(/[\s\.]+/g, '');
                    const asNum = parseInt(cleanB, 10);
                    if (!isNaN(asNum)) {
                        bookNum = (asNum >= 1 && asNum <= 27) ? (asNum + 39) : asNum;
                    } else {
                        bookNum = bookNumberMap[cleanB] || null;
                    }
                }

                if (bookNum && chapNum && verseNum) {
                    const bookObj = bibleBooksList[bookNum - 1];
                    const txt = vNode.textContent.replace(/\s+/g, ' ').trim();
                    if (bookObj && txt) {
                        results.push({
                            bookNum: bookObj.num,
                            bookName: bookObj.name,
                            chapter: chapNum,
                            verse: verseNum,
                            text: txt
                        });
                    }
                }
            });

            return results;
        }

        function extractVersesFromEmtvXml(xmlDoc, parsedRef) {
            const all = extractAllVersesFromEmtvXml(xmlDoc);
            return all.filter(v =>
                v.bookNum === parsedRef.bookNum &&
                v.chapter === parsedRef.chapter &&
                v.verse >= parsedRef.startVerse &&
                v.verse <= parsedRef.endVerse
            );
        }

        function parseSrgntRowDetails(line, parsedRef = null) {
            const cols = line.split('\t');
            const col0 = cols[0].trim();

            let rowBook = null;
            let rowChap = null;
            let rowVerse = null;
            let textStartCol = 1;

            if (/^\d{6,12}$/.test(col0)) {
                const b2 = parseInt(col0.slice(0, 2), 10);
                rowBook = (b2 >= 1 && b2 <= 27) ? (b2 + 39) : b2;
                if (col0.length >= 8) {
                    rowChap = parseInt(col0.slice(2, 5), 10);
                    rowVerse = parseInt(col0.slice(5, 8), 10);
                } else {
                    rowChap = parseInt(col0.slice(2, 4), 10);
                    rowVerse = parseInt(col0.slice(4, 6), 10);
                }
                textStartCol = 1;
            } else if (cols.length >= 4 && /^\d+$/.test(cols[1].trim()) && /^\d+$/.test(cols[2].trim())) {
                const cleanB = col0.toLowerCase().replace(/[\s\.]+/g, '');
                const bNum = parseInt(cleanB, 10);
                if (!isNaN(bNum)) {
                    rowBook = (bNum >= 1 && bNum <= 27) ? (bNum + 39) : bNum;
                } else if (bookNumberMap[cleanB]) {
                    rowBook = bookNumberMap[cleanB];
                }
                rowChap = parseInt(cols[1].trim(), 10);
                rowVerse = parseInt(cols[2].trim(), 10);
                textStartCol = 3;
            } else {
                const refMatch = col0.match(/^([1-3]?\s*[a-zA-Z\.]+|\d+)[\s\.:]+(\d+)[\s\.:]+(\d+)/);
                if (refMatch) {
                    const bToken = refMatch[1].toLowerCase().replace(/[\s\.]+/g, '');
                    const bNum = parseInt(bToken, 10);
                    if (!isNaN(bNum)) {
                        rowBook = (bNum >= 1 && bNum <= 27) ? (bNum + 39) : bNum;
                    } else if (bookNumberMap[bToken]) {
                        rowBook = bookNumberMap[bToken];
                    }
                    rowChap = parseInt(refMatch[2], 10);
                    rowVerse = parseInt(refMatch[3], 10);
                    textStartCol = 1;
                }
            }

            const greekRegex = /[\u0370-\u03FF\u1F00-\u1FFF]/;
            const strongRegex = /^[Gg]?\d{3,4}$/;
            const greekCols = [];
            let strongCode = '';

            for (let c = textStartCol; c < cols.length; c++) {
                const cell = cols[c].trim();
                if (greekRegex.test(cell)) {
                    greekCols.push(cell);
                } else if (!strongCode && strongRegex.test(cell)) {
                    const num = parseInt(cell.replace(/^[Gg]/, ''), 10);
                    if (num > 0 && num <= 6000) strongCode = 'G' + num;
                }
            }

            const surfaceWord = greekCols[0] || (cols[textStartCol] ? cols[textStartCol].trim() : '');
            const lemmaWord = greekCols.length > 1 ? greekCols[greekCols.length - 1] : surfaceWord;

            return { rowBook, rowChap, rowVerse, surfaceWord, lemmaWord, strongCode };
        }

        function extractAllVersesFromSrgntTsv(tsvText) {
            const lines = tsvText.split(/\r?\n/);
            const verseWordsMap = new Map();
            const verseMetaMap = new Map();
            const tokensByVerseKey = new Map();

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;
                const info = parseSrgntRowDetails(line);
                if (!info.rowBook || !info.rowChap || !info.rowVerse || !info.surfaceWord) continue;

                const vKey = `${info.rowBook}_${info.rowChap}_${info.rowVerse}`;
                if (!verseWordsMap.has(vKey)) {
                    verseWordsMap.set(vKey, []);
                    verseMetaMap.set(vKey, { bookNum: info.rowBook, chapter: info.rowChap, verse: info.rowVerse });
                    tokensByVerseKey.set(vKey, []);
                }
                verseWordsMap.get(vKey).push(info.surfaceWord);
                tokensByVerseKey.get(vKey).push({
                    surface: info.surfaceWord.replace(/[,.;··—\[\]]/g, '').trim(),
                    lemma: info.lemmaWord.replace(/[,.;··—\[\]]/g, '').trim(),
                    strongs: info.strongCode
                });
            }

            if (!scriptureDataCache.srgntVerseTokensMap) {
                scriptureDataCache.srgntVerseTokensMap = tokensByVerseKey;
            } else {
                // Merge Strong's codes into existing MorphGNT tokens without overwriting MorphGNT morph codes or lemmas!
                tokensByVerseKey.forEach((tsvToks, vk) => {
                    const existing = scriptureDataCache.srgntVerseTokensMap.get(vk);
                    if (!existing || existing.length === 0) {
                        scriptureDataCache.srgntVerseTokensMap.set(vk, tsvToks);
                    } else {
                        existing.forEach((exTok, idx) => {
                            if (!exTok.strongs && tsvToks[idx] && tsvToks[idx].strongs) {
                                exTok.strongs = tsvToks[idx].strongs;
                            }
                        });
                    }
                });
            }

            const results = [];
            verseWordsMap.forEach((words, vKey) => {
                const meta = verseMetaMap.get(vKey);
                const bookObj = bibleBooksList[meta.bookNum - 1];
                if (!bookObj) return;
                const combined = words.join(' ').replace(/\s+([,.;··])/g, '$1').trim();
                if (combined) {
                    results.push({
                        bookNum: meta.bookNum,
                        bookName: bookObj.name,
                        chapter: meta.chapter,
                        verse: meta.verse,
                        text: combined
                    });
                }
            });

            return results;
        }

        function extractVersesFromSrgntTsv(tsvText, parsedRef) {
            const all = extractAllVersesFromSrgntTsv(tsvText);
            return all.filter(v =>
                v.bookNum === parsedRef.bookNum &&
                v.chapter === parsedRef.chapter &&
                v.verse >= parsedRef.startVerse &&
                v.verse <= parsedRef.endVerse
            );
        }

        const morphGntBookFiles = [
            '61-Mt-morphgnt.txt', '62-Mk-morphgnt.txt', '63-Lk-morphgnt.txt', '64-Jn-morphgnt.txt',
            '65-Ac-morphgnt.txt', '66-Ro-morphgnt.txt', '67-1Co-morphgnt.txt', '68-2Co-morphgnt.txt',
            '69-Ga-morphgnt.txt', '70-Eph-morphgnt.txt', '71-Php-morphgnt.txt', '72-Col-morphgnt.txt',
            '73-1Th-morphgnt.txt', '74-2Th-morphgnt.txt', '75-1Ti-morphgnt.txt', '76-2Ti-morphgnt.txt',
            '77-Tit-morphgnt.txt', '78-Phm-morphgnt.txt', '79-Heb-morphgnt.txt', '80-Jas-morphgnt.txt',
            '81-1Pe-morphgnt.txt', '82-2Pe-morphgnt.txt', '83-1Jn-morphgnt.txt', '84-2Jn-morphgnt.txt',
            '85-3Jn-morphgnt.txt', '86-Jud-morphgnt.txt', '87-Re-morphgnt.txt'
        ];

        function parseMorphGntBookText(txt, bookNum) {
            const bookObj = bibleBooksList[bookNum - 1];
            if (!bookObj || !txt) return [];
            const tokensMap = scriptureDataCache.srgntVerseTokensMap || new Map();
            const verseWordsMap = new Map();
            const verseMetaMap = new Map();

            const lines = txt.split(/\r?\n/);
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;
                const cols = line.split(/\s+/);
                if (cols.length < 7) continue;
                const bcv = cols[0];
                const chap = parseInt(bcv.slice(2, 4), 10) || 1;
                const verse = parseInt(bcv.slice(4, 6), 10) || 1;
                const posCode = cols[1];
                const parseCode = cols[2];
                const wordWithPunct = cols[3];
                const wordClean = cols[4].replace(/[,.;··—\[\]]/g, '').trim();
                const lemmaClean = cols[6].replace(/[,.;··—\[\]]/g, '').trim();

                const vKey = `${bookNum}_${chap}_${verse}`;
                if (!verseWordsMap.has(vKey)) {
                    verseWordsMap.set(vKey, []);
                    verseMetaMap.set(vKey, { bookNum, chapter: chap, verse });
                    const prevToks = tokensMap.get(vKey) || [];
                    verseMetaMap.get(vKey).prevStrongs = prevToks.map(pt => pt.strongs || '');
                    tokensMap.set(vKey, []);
                }
                const curArr = tokensMap.get(vKey);
                const prevStrongsArr = verseMetaMap.get(vKey).prevStrongs || [];
                const inheritedStrongs = prevStrongsArr[curArr.length] || '';
                verseWordsMap.get(vKey).push(wordWithPunct);
                curArr.push({
                    surface: wordClean || wordWithPunct,
                    displaySurface: wordWithPunct,
                    lemma: lemmaClean || wordClean,
                    strongs: inheritedStrongs,
                    morph: `${posCode}:${parseCode}`
                });
            }

            scriptureDataCache.srgntVerseTokensMap = tokensMap;
            const bookVerses = [];
            verseWordsMap.forEach((words, vKey) => {
                const meta = verseMetaMap.get(vKey);
                bookVerses.push({
                    bookNum: meta.bookNum,
                    bookName: bookObj.name,
                    chapter: meta.chapter,
                    verse: meta.verse,
                    text: words.join(' ')
                });
            });
            return bookVerses;
        }

        async function fetchGreekNtBookVerses(bookNum) {
            if (bookNum < 40 || bookNum > 66) return [];
            if (!scriptureDataCache.srgntByBook) scriptureDataCache.srgntByBook = {};
            if (scriptureDataCache.srgntByBook[bookNum] && scriptureDataCache.srgntByBook[bookNum].length > 0) {
                const sampleVk = `${bookNum}_1_1`;
                const sampleToks = scriptureDataCache.srgntVerseTokensMap ? scriptureDataCache.srgntVerseTokensMap.get(sampleVk) : null;
                if (sampleToks && sampleToks.length > 0 && sampleToks[0].morph) {
                    return scriptureDataCache.srgntByBook[bookNum];
                }
            }

            const cacheKey = `morphgnt_book_v1_${bookNum}`;
            const cached = await getCachedFileData(cacheKey);
            if (cached && cached.verses && cached.verses.length > 0) {
                const tokensMap = scriptureDataCache.srgntVerseTokensMap || new Map();
                if (cached.tokens) {
                    Object.keys(cached.tokens).forEach(k => {
                        const prev = tokensMap.get(k) || [];
                        const morphArr = cached.tokens[k] || [];
                        morphArr.forEach((mt, idx) => {
                            if (!mt.strongs && prev[idx] && prev[idx].strongs) {
                                mt.strongs = prev[idx].strongs;
                            }
                        });
                        tokensMap.set(k, morphArr);
                    });
                }
                scriptureDataCache.srgntVerseTokensMap = tokensMap;
                scriptureDataCache.srgntByBook[bookNum] = cached.verses;
                return cached.verses;
            }

            const fileName = morphGntBookFiles[bookNum - 40];
            if (fileName) {
                try {
                    const res = await fetch(`https://cdn.jsdelivr.net/gh/morphgnt/sblgnt@master/${fileName}`);
                    if (res.ok) {
                        const txt = await res.text();
                        const bookVerses = parseMorphGntBookText(txt, bookNum);
                        if (bookVerses.length > 0) {
                            scriptureDataCache.srgntByBook[bookNum] = bookVerses;
                            const tokObj = {};
                            bookVerses.forEach(v => {
                                const vk = `${v.bookNum}_${v.chapter}_${v.verse}`;
                                if (scriptureDataCache.srgntVerseTokensMap && scriptureDataCache.srgntVerseTokensMap.has(vk)) {
                                    tokObj[vk] = scriptureDataCache.srgntVerseTokensMap.get(vk);
                                }
                            });
                            await setCachedFileData(cacheKey, { verses: bookVerses, tokens: tokObj });
                            return bookVerses;
                        }
                    }
                } catch (e) {}
            }
            return [];
        }

        async function getSrgntTokensForSingleVerse(bookNum, chapter, verseNum) {
            const vKey = `${bookNum}_${chapter}_${verseNum}`;
            if (scriptureDataCache.srgntVerseTokensMap && scriptureDataCache.srgntVerseTokensMap.has(vKey)) {
                return scriptureDataCache.srgntVerseTokensMap.get(vKey);
            }
            if (bookNum >= 40 && bookNum <= 66) {
                await fetchGreekNtBookVerses(bookNum);
                if (scriptureDataCache.srgntVerseTokensMap && scriptureDataCache.srgntVerseTokensMap.has(vKey)) {
                    return scriptureDataCache.srgntVerseTokensMap.get(vKey);
                }
            }
            const tsvText = await getSrgntTsvText(true);
            if (tsvText) {
                extractAllVersesFromSrgntTsv(tsvText);
                if (scriptureDataCache.srgntVerseTokensMap && scriptureDataCache.srgntVerseTokensMap.has(vKey)) {
                    return scriptureDataCache.srgntVerseTokensMap.get(vKey);
                }
            }
            if (editor) {
                const matchingBlocks = Array.from(editor.querySelectorAll(`div[data-book-num="${bookNum}"][data-chapter-num="${chapter}"][data-verse-num="${verseNum}"]`));
                const greekRegex = /[\u0370-\u03FF\u1F00-\u1FFF]+/g;
                const fallbackTokens = [];
                matchingBlocks.forEach(b => {
                    const matches = (b.textContent || '').match(greekRegex);
                    if (matches) {
                        matches.forEach(w => fallbackTokens.push({ surface: w, lemma: w, strongs: '' }));
                    }
                });
                if (fallbackTokens.length > 0) return fallbackTokens;
            }
            return [];
        }

        function indexCorpusVersesByBook(allVerses, corpusType) {
            const key = corpusType || currentCorpusType || 'emtv';
            const existing = scriptureDataCache.versesByBook[key];
            if (existing && existing.__srcRef === allVerses && existing.size > 0) {
                return existing;
            }
            const byBook = new Map();
            for (let i = 0; i < allVerses.length; i++) {
                const v = allVerses[i];
                let list = byBook.get(v.bookNum);
                if (!list) {
                    list = [];
                    byBook.set(v.bookNum, list);
                }
                list.push(v);
            }
            byBook.__srcRef = allVerses;
            scriptureDataCache.versesByBook[key] = byBook;
            return byBook;
        }

        function updateBookNavFooterUI(bookNum, byBookMap) {
            const prevBtn = document.getElementById('lfPrevBookBtn');
            const prevLbl = document.getElementById('lfPrevBookLabel');
            const nextBtn = document.getElementById('lfNextBookBtn');
            const nextLbl = document.getElementById('lfNextBookLabel');
            const sel = document.getElementById('lfQuickBookSelect');

            const availNums = byBookMap ? Array.from(byBookMap.keys()).sort((a, b) => a - b) : bibleBooksList.map(b => b.num);
            if (sel && sel.options.length !== availNums.length) {
                sel.innerHTML = availNums.map(n => {
                    const bObj = bibleBooksList[n - 1];
                    return `<option value="${n}">${bObj ? bObj.name : ('Book ' + n)}</option>`;
                }).join('');
            }
            if (sel) sel.value = String(bookNum);

            const idx = availNums.indexOf(bookNum);
            const prevNum = idx > 0 ? availNums[idx - 1] : null;
            const nextNum = (idx >= 0 && idx < availNums.length - 1) ? availNums[idx + 1] : null;

            if (prevBtn && prevLbl) {
                if (prevNum) {
                    const pb = bibleBooksList[prevNum - 1];
                    prevLbl.textContent = pb ? pb.name : 'Previous Book';
                    prevBtn.disabled = false;
                    prevBtn.style.opacity = '1';
                    prevBtn.style.pointerEvents = 'auto';
                } else {
                    prevLbl.textContent = 'Start of Bible';
                    prevBtn.disabled = true;
                    prevBtn.style.opacity = '0.45';
                    prevBtn.style.pointerEvents = 'none';
                }
            }
            if (nextBtn && nextLbl) {
                if (nextNum) {
                    const nb = bibleBooksList[nextNum - 1];
                    nextLbl.textContent = nb ? nb.name : 'Next Book';
                    nextBtn.disabled = false;
                    nextBtn.style.opacity = '1';
                    nextBtn.style.pointerEvents = 'auto';
                } else {
                    nextLbl.textContent = 'End of Bible';
                    nextBtn.disabled = true;
                    nextBtn.style.opacity = '0.45';
                    nextBtn.style.pointerEvents = 'none';
                }
            }
        }

        function switchToBibleBook(targetBookNum, targetChapter = 1, targetVerse = 1) {
            const bNum = parseInt(targetBookNum, 10);
            if (!bNum || bNum < 1 || bNum > 66) return false;
            if (typeof window.lfAllowExplicitNavigation === 'function') {
                window.lfAllowExplicitNavigation(4500);
            }
            return scrollToPassageInDocument({
                bookNum: bNum,
                chapter: parseInt(targetChapter, 10) || 1,
                startVerse: parseInt(targetVerse, 10) || 1,
                endVerse: parseInt(targetVerse, 10) || 1
            }, false);
        }

        function stepRenderedBibleBook(delta) {
            const byBook = scriptureDataCache.versesByBook[currentCorpusType];
            const availNums = byBook ? Array.from(byBook.keys()).sort((a, b) => a - b) : bibleBooksList.map(b => b.num);
            const curIdx = availNums.indexOf(currentRenderedBookNum);
            const nextIdx = curIdx + delta;
            if (nextIdx < 0 || nextIdx >= availNums.length) return;
            switchToBibleBook(availNums[nextIdx], 1, 1);
        }

        function renderFullCorpusIntoEditor(allVerses, corpusType, targetBookNumOverride = null) {
            if (!editor || !Array.isArray(allVerses) || allVerses.length === 0) return;
            const activeCorpus = corpusType || currentCorpusType || 'emtv';
            editor.dataset.corpus = activeCorpus;

            const byBook = indexCorpusVersesByBook(allVerses, activeCorpus);
            let bookNum = parseInt(targetBookNumOverride || '0', 10);
            if (!bookNum || !byBook.has(bookNum)) {
                bookNum = (currentRenderedBookNum && byBook.has(currentRenderedBookNum))
                    ? currentRenderedBookNum
                    : (byBook.has(1) ? 1 : Array.from(byBook.keys())[0]);
            }

            currentRenderedBookNum = bookNum;
            window.currentRenderedBookNum = bookNum;
            editor.dataset.renderedBookNum = String(bookNum);
            try { localStorage.setItem('lexflow_last_book_num', String(bookNum)); } catch (e) {}

            const bookVerses = byBook.get(bookNum) || [];
            const savedMods = (projectModifiedChapters && projectModifiedChapters[activeCorpus]) ? projectModifiedChapters[activeCorpus] : {};
            const chapterOrder = [];
            const chaptersMap = new Map();

            for (let i = 0; i < bookVerses.length; i++) {
                const v = bookVerses[i];
                const chapKey = `${v.bookNum}_${v.chapter}`;
                if (!chaptersMap.has(chapKey)) {
                    chaptersMap.set(chapKey, {
                        bookNum: v.bookNum,
                        bookName: v.bookName,
                        chapter: v.chapter,
                        verses: []
                    });
                    chapterOrder.push(chapKey);
                }
                chaptersMap.get(chapKey).verses.push(v);
            }

            const htmlChunks = [];
            for (let c = 0; c < chapterOrder.length; c++) {
                const chapKey = chapterOrder[c];
                const chapObj = chaptersMap.get(chapKey);
                htmlChunks.push(
                    `<div class="lex-chapter-banner" contenteditable="false" data-book-num="${chapObj.bookNum}" data-book-name="${chapObj.bookName}" data-chapter-num="${chapObj.chapter}">${chapObj.bookName} ${chapObj.chapter}</div>`
                );

                if (savedMods[chapKey] && savedMods[chapKey].trim().length > 0) {
                    htmlChunks.push(savedMods[chapKey]);
                } else {
                    const vList = chapObj.verses;
                    for (let j = 0; j < vList.length; j++) {
                        const v = vList[j];
                        htmlChunks.push(
                            `<div data-book-num="${v.bookNum}" data-book-name="${v.bookName}" data-chapter-num="${v.chapter}" data-verse-num="${v.verse}" data-verse-head="true">${escapeHtmlText(v.text)}</div>`
                        );
                    }
                }
            }

            editor.innerHTML = htmlChunks.join('');
            updateBookNavFooterUI(bookNum, byBook);
            refreshDocumentBlockAttributes();
            syncOverlayControls();
            scheduleWordCountUpdate();
            try {
                window.dispatchEvent(new CustomEvent('lexflow:bookRendered', { detail: { bookNum, corpusType: activeCorpus } }));
            } catch (e) {}
        }

        function captureModifiedChaptersFromDOM(corpusType = currentCorpusType) {
            if (!editor) return;
            if (!projectModifiedChapters[corpusType]) {
                projectModifiedChapters[corpusType] = {};
            }

            const children = editor.children;
            let currentChapKey = null;
            let chapNodes = [];
            let chapIsModified = false;
            let prevVerseNum = null;

            const flushChapter = () => {
                if (!currentChapKey) return;
                if (chapIsModified && chapNodes.length > 0) {
                    projectModifiedChapters[corpusType][currentChapKey] = chapNodes.map(n => n.outerHTML).join('');
                } else {
                    delete projectModifiedChapters[corpusType][currentChapKey];
                }
            };

            for (let i = 0; i < children.length; i++) {
                const el = children[i];
                if (el.classList.contains('lex-section-heading') || el.classList.contains('lex-para-break') || (el.dataset && el.dataset.lfUiOnly === 'true')) {
                    continue;
                }
                if (el.classList.contains('lex-chapter-banner')) {
                    flushChapter();
                    currentChapKey = `${el.dataset.bookNum}_${el.dataset.chapterNum}`;
                    chapNodes = [];
                    chapIsModified = false;
                    prevVerseNum = null;
                    continue;
                }

                if (!currentChapKey && el.dataset.bookNum && el.dataset.chapterNum) {
                    currentChapKey = `${el.dataset.bookNum}_${el.dataset.chapterNum}`;
                }

                chapNodes.push(el);

                if (!chapIsModified) {
                    const vNum = el.dataset.verseNum;
                    const hasIndent = parseFloat(el.style.marginLeft || '0') > 0;
                    const hasRel = !!el.dataset.relation;
                    const hasNotes = !!el.dataset.exegeticalNotes;
                    const hasClasses = el.classList.contains('attach-down') || el.classList.contains('parallel-indent') || el.dataset.parallelAlign === 'true';
                    const hasInlineFmt = el.children.length > 0;
                    const isSplit = (vNum && vNum === prevVerseNum) || el.dataset.splitVerse === 'true';
                    const isEdited = el.dataset.edited === 'true';

                    if (hasIndent || hasRel || hasNotes || hasClasses || hasInlineFmt || isSplit || isEdited) {
                        chapIsModified = true;
                    }
                    prevVerseNum = vNum;
                }
            }
            flushChapter();
        }

        function scrollToPassageInDocument(parsedRef, highlightPulse = true) {
            if (!editor || !parsedRef) return false;
            const { bookNum, chapter, startVerse, endVerse } = parsedRef;

            // Book-level rendering: if target book is not currently in #flowEditor, save outgoing edits & swap to target book!
            if (bookNum && (currentRenderedBookNum !== bookNum || !editor.querySelector(`div[data-book-num="${bookNum}"]`))) {
                const activeSlot = (currentCorpusType === 'srgnt' && currentOriginalGreekSlug === 'SBLGNT') ? 'sblgnt' : currentCorpusType;
                const cachedCorpus = scriptureDataCache.fullVerses && (scriptureDataCache.fullVerses[activeSlot] || scriptureDataCache.fullVerses[currentCorpusType]);
                if (Array.isArray(cachedCorpus) && cachedCorpus.length > 0) {
                    if (isEditorPopulatedWithScripture()) {
                        captureModifiedChaptersFromDOM(currentCorpusType);
                    }
                    window.renderFullCorpusIntoEditor(cachedCorpus, currentCorpusType, bookNum);
                    const mainScrollReset = document.querySelector('main');
                    if (mainScrollReset) mainScrollReset.scrollTop = 0;
                }
            }

            let targetEl = editor.querySelector(
                `div[data-book-num="${bookNum}"][data-chapter-num="${chapter}"][data-verse-num="${startVerse}"]:not(.lex-chapter-banner)`
            );
            if (!targetEl) {
                targetEl = editor.querySelector(
                    `div.lex-chapter-banner[data-book-num="${bookNum}"][data-chapter-num="${chapter}"]`
                );
            }
            if (!targetEl) {
                targetEl = editor.querySelector(`div[data-book-num="${bookNum}"]`);
            }
            if (!targetEl) return false;

            activeThayersClauseBlock = targetEl;
            lastSelectedBlock = targetEl;
            const scrollTarget = (startVerse === 1 && targetEl.previousElementSibling && targetEl.previousElementSibling.classList.contains('lex-chapter-banner'))
                ? targetEl.previousElementSibling
                : targetEl;

            const mainEl = document.querySelector('main');
            if (mainEl) {
                parallelScrollLockUntil = Date.now() + 350;
                const mainRect = mainEl.getBoundingClientRect();
                const targetRect = scrollTarget.getBoundingClientRect();
                const desiredOffsetFromTop = 86; // Right below sticky toolbar
                mainEl.scrollTop += (targetRect.top - (mainRect.top + desiredOffsetFromTop));
            } else {
                scrollTarget.scrollIntoView({ behavior: 'auto', block: 'start' });
            }

            if (highlightPulse) {
                const rangeBlocks = Array.from(editor.querySelectorAll(
                    `div[data-book-num="${bookNum}"][data-chapter-num="${chapter}"]:not(.lex-chapter-banner)`
                )).filter(b => {
                    const v = parseInt(b.dataset.verseNum, 10);
                    return v >= startVerse && v <= endVerse;
                });

                rangeBlocks.forEach(b => b.classList.add('passage-nav-pulse'));
                setTimeout(() => {
                    rangeBlocks.forEach(b => b.classList.remove('passage-nav-pulse'));
                }, 1800);
            }

            syncOverlayControls();
            if (isParallelViewActive) {
                syncParallelOriginalPane(true, bookNum, chapter);
            }
            return true;
        }

        function populateWorkspaceWithVerses(verses) {
            if (!editor || !verses || verses.length === 0) return;
            const refInfo = parseCurrentRefRange();
            if (refInfo) {
                scrollToPassageInDocument({
                    bookNum: refInfo.book,
                    chapter: refInfo.chapter,
                    startVerse: refInfo.startVerse,
                    endVerse: refInfo.endVerse
                }, true);
            }
        }

        /* =========================================================================
           BUILT-IN THAYER'S & STRONG'S GREEK-ENGLISH LEXICON ENGINE (ZERO FILE PICKER)
           ========================================================================= */

        let currentThayersTab = 'entry';
        let currentThayersState = null;
        let thayersHistoryStack = [];

        function normalizeGreekWord(str) {
            if (!str) return '';
            return str
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/ς/g, 'σ')
                .replace(/[^\u0370-\u03ff\u1f00-\u1fff]/g, '');
        }

        async function getThayersEntries() {
            if (scriptureDataCache.thayersEntries && scriptureDataCache.thayersEntries.length > 0) {
                return scriptureDataCache.thayersEntries;
            }

            const entries = [];
            const byStrong = {};
            if (typeof strongsGreekDictionary !== 'undefined') {
                Object.keys(strongsGreekDictionary).forEach(code => {
                    const item = strongsGreekDictionary[code];
                    if (!item) return;
                    const normCode = 'G' + code.replace(/^[Gg]0*/, '').toUpperCase();
                    const lemma = (item.lemma || '').trim();
                    const translit = (item.translit || '').trim();
                    const strongsDef = (item.strongs_def || '').trim();
                    const kjvDef = (item.kjv_def || '').replace(/^:\s*--+/, '').trim();
                    const derivation = (item.derivation || '').trim();

                    const parts = [];
                    if (strongsDef) parts.push(`Definition: ${strongsDef}`);
                    if (kjvDef) parts.push(`English Glosses & Usage: ${kjvDef}`);
                    if (derivation) parts.push(`Derivation / Root: ${derivation}`);
                    const combinedDef = parts.join('\n');

                    const entryObj = {
                        strongs: normCode,
                        rawCode: code.toUpperCase(),
                        lemma,
                        normLemma: normalizeGreekWord(lemma),
                        translit,
                        strongsDef,
                        kjvDef,
                        derivation,
                        definition: combinedDef,
                        searchDefLower: combinedDef.toLowerCase()
                    };
                    entries.push(entryObj);
                    byStrong[normCode] = entryObj;
                    byStrong[code.toUpperCase()] = entryObj;
                });
            }

            scriptureDataCache.thayersEntries = entries;
            scriptureDataCache.thayersByStrong = byStrong;
            return entries;
        }

        function linkifyStrongsInText(str) {
            if (!str) return '';
            return str.replace(/\b[Gg]0*(\d{1,4})\b/g, (match, digits) => {
                const code = 'G' + digits;
                const byStrong = scriptureDataCache.thayersByStrong || {};
                const target = byStrong[code];
                const label = target && target.lemma ? `${code} (${target.lemma})` : code;
                const titleAttr = target ? `View entry for ${code}: ${target.lemma} (${target.translit || ''})` : `View entry for ${code}`;
                return `<button type="button" onclick="openRelatedStrongEntry('${code}')" class="inline-flex items-center space-x-1 px-2 py-0.5 mx-0.5 text-xs font-mono font-bold rounded-md bg-purple-100 dark:bg-purple-950/90 text-purple-700 dark:text-purple-300 hover:bg-purple-600 hover:text-white dark:hover:bg-purple-600 border border-purple-300 dark:border-purple-700 transition shadow-sm cursor-pointer" title="${titleAttr}"><span>${label}</span><i class="fa-solid fa-arrow-right text-[9px] ml-1"></i></button>`;
            });
        }

        function linkifyStrongsInHTML(htmlStr) {
            if (!htmlStr) return '';
            return htmlStr.split(/(<[^>]+>)/g).map(part => {
                if (part.startsWith('<')) return part;
                return linkifyStrongsInText(part);
            }).join('');
        }

        async function fetchExtendedThayersArticle(strongsOrGreek, targetElementId) {
            const el = document.getElementById(targetElementId);
            if (!el || !strongsOrGreek) return;

            if (scriptureDataCache.bdbtCache[strongsOrGreek]) {
                el.innerHTML = linkifyStrongsInHTML(scriptureDataCache.bdbtCache[strongsOrGreek]);
                el.classList.remove('hidden');
                return;
            }

            try {
                const res = await fetch(`https://bolls.life/dictionary-definition/BDBT/${encodeURIComponent(strongsOrGreek)}/?extended=true`);
                if (!res.ok) return;
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0 && data[0].definition) {
                    const cleanHTML = `<div class="mt-3.5 pt-3.5 border-t border-purple-100 dark:border-zinc-700 text-sm leading-relaxed text-gray-700 dark:text-gray-300"><div class="font-bold text-purple-700 dark:text-purple-300 mb-1.5 uppercase tracking-wider text-xs flex items-center space-x-1.5"><i class="fa-solid fa-scroll text-[11px]"></i><span>Unabridged Thayer's Greek Lexicon Entry:</span></div>${data[0].definition}</div>`;
                    scriptureDataCache.bdbtCache[strongsOrGreek] = cleanHTML;
                    const currentEl = document.getElementById(targetElementId);
                    if (currentEl) {
                        currentEl.innerHTML = linkifyStrongsInHTML(cleanHTML);
                        currentEl.classList.remove('hidden');
                    }
                }
            } catch (e) {}
        }

        async function openThayersModal(initialQuery = '', clauseBlock = null) {
            const modal = document.getElementById('thayersModal');
            const searchInput = document.getElementById('thayersSearchInput');
            activeThayersClauseBlock = clauseBlock || lastSelectedBlock || rightClickedBlock || activeNoteBlock;

            let effectiveQuery = (initialQuery !== undefined && initialQuery !== null) ? String(initialQuery).trim() : '';
            if (!effectiveQuery && typeof isWordHoverPinned !== 'undefined' && isWordHoverPinned && lastStudiedWordContext && !lastStudiedWordContext.isOt) {
                effectiveQuery = lastStudiedWordContext.strongs || lastStudiedWordContext.lemma || lastStudiedWordContext.surface || '';
            }

            if (modal) {
                modal.classList.remove('lf-docked-modal-host');
                if (modal.parentElement !== document.body) document.body.appendChild(modal);
                modal.style.setProperty('z-index', '2147483490', 'important');
                modal.classList.remove('hidden');
            }
            if (searchInput && (effectiveQuery || initialQuery !== undefined)) {
                searchInput.value = effectiveQuery;
            }

            await renderThayersVerseGreekBridge(activeThayersClauseBlock);
            await executeThayersSearch();
            const resEl = document.getElementById('thayersResultsContainer');
            if (resEl) resEl.scrollTop = 0;
        }

        function closeThayersModal() {
            const modal = document.getElementById('thayersModal');
            if (modal) modal.classList.add('hidden');
        }

        async function renderThayersVerseGreekBridge(clauseBlock) {
            const bar = document.getElementById('thayersVerseGreekBar');
            const chipsContainer = document.getElementById('thayersVerseGreekChips');
            const titleEl = document.getElementById('thayersVerseBridgeTitle');
            if (!bar || !chipsContainer) return;

            const searchInput = document.getElementById('thayersSearchInput');
            const hasSelectedWord = searchInput && searchInput.value.trim().length > 0;
            if (hasSelectedWord) {
                bar.classList.add('hidden');
                return;
            }

            const refInfo = parseCurrentRefRange(clauseBlock);
            const verseNum = (clauseBlock && clauseBlock.dataset.verseNum) ? parseInt(clauseBlock.dataset.verseNum, 10) : refInfo.startVerse;
            const bookObj = bibleBooksList.find(b => b.num === refInfo.book);

            if (!bookObj || refInfo.book < 40) {
                bar.classList.add('hidden');
                return;
            }

            const tokens = await getSrgntTokensForSingleVerse(refInfo.book, refInfo.chapter, verseNum);
            if (!tokens || tokens.length === 0) {
                bar.classList.add('hidden');
                return;
            }

            bar.classList.remove('hidden');
            titleEl.innerHTML = `<i class="fa-solid fa-link mr-1"></i>SRGNT Greek Words in ${bookObj.name} ${refInfo.chapter}:${verseNum} (Click any Greek word for Thayer's):`;
            chipsContainer.innerHTML = '';

            tokens.forEach(tok => {
                if (!tok.surface) return;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'px-2.5 py-1 bg-white dark:bg-zinc-800 hover:bg-purple-600 hover:text-white dark:hover:bg-purple-600 text-gray-800 dark:text-gray-100 rounded-md border border-indigo-200 dark:border-zinc-700 text-xs font-serif font-medium transition shadow-sm';
                btn.textContent = tok.surface;
                btn.title = tok.lemma && tok.lemma !== tok.surface ? `Lemma: ${tok.lemma}` : 'Click to look up in Thayer\'s';
                btn.onclick = () => {
                    const q = tok.strongs || tok.lemma || tok.surface;
                    document.getElementById('thayersSearchInput').value = q;
                    executeThayersSearch(tok);
                };
                chipsContainer.appendChild(btn);
            });
        }

        const biblicalIrregularLemmas = {
            'died': ['die', 'dead', 'death'],
            'dying': ['die', 'dead', 'death'],
            'dead': ['die', 'dead', 'death'],
            'saw': ['see', 'behold', 'vision', 'appear'],
            'seen': ['see', 'behold', 'appear'],
            'said': ['say', 'speak', 'utter'],
            'spake': ['speak', 'say', 'utter'],
            'spoke': ['speak', 'say', 'utter'],
            'spoken': ['speak', 'say', 'word'],
            'went': ['go', 'walk', 'depart', 'come'],
            'gone': ['go', 'walk', 'depart'],
            'came': ['come', 'enter', 'bring'],
            'gave': ['give', 'grant', 'deliver'],
            'given': ['give', 'grant', 'deliver'],
            'took': ['take', 'receive', 'fetch'],
            'taken': ['take', 'receive', 'capture'],
            'made': ['make', 'do', 'create', 'form'],
            'done': ['do', 'make', 'perform'],
            'knew': ['know', 'perceive', 'understand'],
            'known': ['know', 'perceive', 'understand'],
            'heard': ['hear', 'hearken', 'listen', 'obey'],
            'stood': ['stand', 'arise', 'establish'],
            'sat': ['sit', 'dwell', 'inhabit', 'remain'],
            'sitteth': ['sit', 'dwell', 'inhabit'],
            'sitting': ['sit', 'dwell', 'inhabit'],
            'fell': ['fall', 'cast', 'overthrow'],
            'fallen': ['fall', 'cast', 'overthrow'],
            'rose': ['rise', 'arise', 'stand'],
            'risen': ['rise', 'arise', 'stand'],
            'arose': ['arise', 'rise', 'stand'],
            'lifted': ['lift', 'exalt', 'bear', 'carry'],
            'high': ['high', 'exalt', 'lifted', 'lofty'],
            'filled': ['fill', 'full', 'fulfill'],
            'train': ['skirt', 'train', 'hem', 'robe'],
            'temple': ['temple', 'palace', 'sanctuary', 'house'],
            'throne': ['throne', 'seat'],
            'year': ['year'],
            'king': ['king', 'reign', 'royal'],
            'lord': ['lord', 'master', 'god', 'jehovah'],
            'flew': ['fly'],
            'cried': ['cry', 'call', 'proclaim'],
            'holy': ['holy', 'sacred', 'sanctify'],
            'hosts': ['host', 'army', 'warfare'],
            'earth': ['earth', 'land', 'ground'],
            'glory': ['glory', 'honor', 'majesty'],
            'smoke': ['smoke'],
            'shook': ['shake', 'tremble', 'quake'],
            'moved': ['move', 'shake', 'tremble'],
            'woe': ['woe', 'alas'],
            'undone': ['undone', 'cut off', 'perish', 'destroy', 'silent'],
            'unclean': ['unclean', 'defile', 'foul'],
            'lips': ['lip', 'speech', 'edge'],
            'eyes': ['eye', 'sight', 'fountain'],
            'touched': ['touch', 'reach', 'smite'],
            'iniquity': ['iniquity', 'guilt', 'punishment', 'sin'],
            'purged': ['purge', 'atone', 'forgive', 'cleanse', 'cover'],
            'atoned': ['atone', 'purge', 'forgive', 'cover'],
            'sent': ['send', 'stretch'],
            'smote': ['smite', 'strike', 'slay'],
            'smitten': ['smite', 'strike', 'slay'],
            'slew': ['slay', 'kill'],
            'slain': ['slay', 'kill'],
            'begat': ['beget', 'bear', 'bring forth'],
            'begotten': ['beget', 'bear', 'born'],
            'bore': ['bear', 'carry', 'bring forth'],
            'borne': ['bear', 'carry'],
            'born': ['bear', 'born', 'bring forth'],
            'brought': ['bring', 'carry', 'lead'],
            'sought': ['seek', 'inquire', 'require'],
            'fought': ['fight', 'war'],
            'taught': ['teach', 'instruct'],
            'built': ['build', 'establish'],
            'dwelt': ['dwell', 'inhabit', 'abide', 'sit'],
            'kept': ['keep', 'guard', 'watch', 'observe'],
            'wept': ['weep', 'mourn'],
            'fled': ['flee', 'escape'],
            'led': ['lead', 'guide'],
            'hid': ['hide', 'conceal'],
            'hidden': ['hide', 'conceal'],
            'broken': ['break', 'shatter', 'crush'],
            'chosen': ['choose', 'elect'],
            'written': ['write', 'record'],
            'swore': ['swear', 'oath'],
            'sworn': ['swear', 'oath']
        };

const modernBiblicalToLexiconSynonyms = {
            'formless': ['formlessness', 'without form', 'waste', 'desolation', 'empty', 'confusion', 'vain', 'nothing'],
            'void': ['emptiness', 'void', 'empty', 'waste'],
            'hovering': ['hover', 'flutter', 'move', 'brood', 'shake'],
            'hovered': ['hover', 'flutter', 'move', 'brood'],
            'expanse': ['firmament', 'expanse', 'canopy', 'vault'],
            'vault': ['firmament', 'expanse', 'arch'],
            'separated': ['divide', 'separate', 'sever', 'distinguish'],
            'separate': ['divide', 'separate', 'sever'],
            'livestock': ['cattle', 'beast', 'livestock', 'animal'],
            'offspring': ['seed', 'offspring', 'descendant', 'issue', 'child'],
            'descendants': ['seed', 'offspring', 'descendant', 'posterity'],
            'steadfast': ['lovingkindness', 'mercy', 'kindness', 'faithful', 'steadfast'],
            'unfailing': ['lovingkindness', 'mercy', 'kindness', 'fail'],
            'covenant': ['covenant', 'league', 'treaty', 'pledge'],
            'awesome': ['terrible', 'dreadful', 'fear', 'reverence', 'awesome'],
            'almighty': ['almighty', 'shaddai', 'all-sufficient'],
            'sovereign': ['lord', 'master', 'adonai', 'god'],
            'declarations': ['oracle', 'utterance', 'saith', 'declare'],
            'declares': ['saith', 'utter', 'declare', 'speak'],
            'atonement': ['atone', 'purge', 'cleanse', 'cover', 'propitiation', 'reconcile'],
            'radiance': ['brightness', 'effulgence', 'radiance', 'shining'],
            'representation': ['express image', 'impress', 'exact', 'character', 'stamp'],
            'upholding': ['uphold', 'bear', 'carry', 'sustain', 'bring'],
            'purification': ['purging', 'cleansing', 'purification', 'purify']
        };

        function getEnglishSearchTerms(rawWord) {
            const clean = rawWord.toLowerCase().replace(/[^a-z\-]/g, '').trim();
            if (!clean) return [];
            const terms = new Set([clean]);

            if (biblicalIrregularLemmas[clean]) {
                biblicalIrregularLemmas[clean].forEach(t => terms.add(t));
            }
            if (emtvToThayersSynonyms[clean]) {
                emtvToThayersSynonyms[clean].forEach(t => terms.add(t));
            }
            if (modernBiblicalToLexiconSynonyms[clean]) {
                modernBiblicalToLexiconSynonyms[clean].forEach(t => terms.add(t));
            }
            if (clean.startsWith('bond') && clean.length > 5) {
                terms.add('bondman');
                terms.add('slave');
                terms.add('servant');
            }
            // Handle -less, -ness, -ful, -ment, -ly derivatives (e.g. "formless" <-> "formlessness", "form")
            if (clean.endsWith('less') && clean.length >= 6) {
                terms.add(clean + 'ness');
                terms.add(clean.slice(0, -4));
            }
            if (clean.endsWith('ness') && clean.length >= 6) {
                terms.add(clean.slice(0, -4));
            }
            if (clean.endsWith('ful') && clean.length >= 6) {
                terms.add(clean.slice(0, -3));
            }
            if (clean.endsWith('ment') && clean.length >= 7) {
                terms.add(clean.slice(0, -4));
            }
            if (clean.endsWith('ly') && clean.length >= 5) {
                terms.add(clean.slice(0, -2));
            }
            if (clean.endsWith('ied') && clean.length >= 4) {
                terms.add(clean.slice(0, -3) + 'y');
                terms.add(clean.slice(0, -1));
            }
            if (clean.endsWith('ed') && clean.length >= 4) {
                terms.add(clean.slice(0, -1));
                terms.add(clean.slice(0, -2));
                if (clean.length >= 6 && clean[clean.length - 3] === clean[clean.length - 4]) {
                    terms.add(clean.slice(0, -3));
                }
            }
            if (clean.endsWith('eth') && clean.length >= 5) {
                terms.add(clean.slice(0, -3));
                terms.add(clean.slice(0, -2));
            }
            if (clean.endsWith('est') && clean.length >= 5) {
                terms.add(clean.slice(0, -3));
                terms.add(clean.slice(0, -2));
            }
            if (clean.endsWith('ing') && clean.length >= 5) {
                terms.add(clean.slice(0, -3));
                terms.add(clean.slice(0, -3) + 'e');
                if (clean.length >= 6 && clean[clean.length - 4] === clean[clean.length - 5]) {
                    terms.add(clean.slice(0, -4));
                }
            }
            if (clean.endsWith('ies') && clean.length >= 5) {
                terms.add(clean.slice(0, -3) + 'y');
            } else if (clean.endsWith('es') && clean.length >= 4) {
                terms.add(clean.slice(0, -2));
                terms.add(clean.slice(0, -1));
            } else if (clean.endsWith('s') && clean.length >= 4) {
                terms.add(clean.slice(0, -1));
            }
            return Array.from(terms);
        }

        function buildRelatedWordsForEntry(primaryEntry, scoredResults, entries, activeVerseNormLemmas, activeVerseStrongs) {
            if (!primaryEntry) return [];
            const byStrong = scriptureDataCache.thayersByStrong || {};
            const seenStrongs = new Set([primaryEntry.strongs.toUpperCase()]);
            const relatedList = [];

            const addRelated = (entryObj, relationLabel) => {
                if (!entryObj || !entryObj.strongs) return;
                const code = entryObj.strongs.toUpperCase();
                if (seenStrongs.has(code)) return;
                seenStrongs.add(code);
                const inVerse = (entryObj.normLemma && activeVerseNormLemmas.has(entryObj.normLemma)) ||
                                activeVerseStrongs.has(code);
                relatedList.push({
                    entry: entryObj,
                    relationLabel,
                    inCurrentVerse: inVerse
                });
            };

            // 1. Direct Strong's numbers referenced in the selected word's derivation / definition
            const refRegex = /\b[Gg]0*(\d{1,4})\b/g;
            let match;
            while ((match = refRegex.exec(primaryEntry.definition)) !== null) {
                const refCode = 'G' + match[1];
                if (byStrong[refCode]) {
                    addRelated(byStrong[refCode], 'Root / Derivation');
                }
            }

            // 2. Derivatives / Cognates in the lexicon that reference the selected word's Strong's number
            const primaryDigits = primaryEntry.strongs.replace(/^[Gg]0*/, '');
            if (primaryDigits) {
                const derivRegex = new RegExp(`\\b[Gg]0*${primaryDigits}\\b`);
                entries.forEach(e => {
                    if (e.derivation && derivRegex.test(e.derivation)) {
                        addRelated(e, 'Derivative / Cognate');
                    }
                });
            }

            // 3. Additional search matches / synonyms from scoredResults
            if (Array.isArray(scoredResults)) {
                scoredResults.slice(1, 25).forEach(item => {
                    addRelated(item.entry, 'Related Meaning / Synonym');
                });
            }

            // 4. Fallback Greek stem cognates if few related words were found
            if (relatedList.length < 5 && primaryEntry.normLemma && primaryEntry.normLemma.length >= 4) {
                const stem = primaryEntry.normLemma.slice(0, 4);
                entries.forEach(e => {
                    if (relatedList.length < 15 && e.normLemma && e.normLemma.startsWith(stem)) {
                        addRelated(e, 'Related Greek Stem');
                    }
                });
            }

            return relatedList;
        }

        function switchThayersTab(tabName) {
            currentThayersTab = (tabName === 'related') ? 'related' : 'entry';
            const entryBtn = document.getElementById('thayersTabEntryBtn');
            const relatedBtn = document.getElementById('thayersTabRelatedBtn');
            const entryPanel = document.getElementById('thayersEntryTabPanel');
            const relatedPanel = document.getElementById('thayersRelatedTabPanel');

            if (entryBtn && relatedBtn) {
                if (currentThayersTab === 'entry') {
                    entryBtn.className = 'px-3.5 py-1.5 text-xs font-bold rounded-md transition bg-purple-600 text-white shadow-sm flex items-center space-x-1.5 cursor-pointer';
                    relatedBtn.className = 'px-3.5 py-1.5 text-xs font-semibold rounded-md transition text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-300 flex items-center space-x-1.5 cursor-pointer';
                } else {
                    relatedBtn.className = 'px-3.5 py-1.5 text-xs font-bold rounded-md transition bg-purple-600 text-white shadow-sm flex items-center space-x-1.5 cursor-pointer';
                    entryBtn.className = 'px-3.5 py-1.5 text-xs font-semibold rounded-md transition text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-300 flex items-center space-x-1.5 cursor-pointer';
                }
            }

            if (entryPanel && relatedPanel) {
                entryPanel.classList.toggle('hidden', currentThayersTab !== 'entry');
                relatedPanel.classList.toggle('hidden', currentThayersTab !== 'related');
            }

            updateThayersBackButtonUI();
        }

        function updateThayersBackButtonUI() {
            const backBtn = document.getElementById('thayersBackBtn');
            const backLabel = document.getElementById('thayersBackBtnLabel');
            if (!backBtn || !backLabel) return;

            if (thayersHistoryStack.length > 0) {
                const prev = thayersHistoryStack[thayersHistoryStack.length - 1];
                const prevTitle = prev && prev.entry ? `${prev.entry.lemma || ''} (${prev.entry.strongs})` : 'Previous Word';
                backLabel.textContent = `Back to ${prevTitle.trim()}`;
                backBtn.classList.remove('hidden');
            } else if (currentThayersTab === 'related' && currentThayersState && currentThayersState.entry) {
                backLabel.textContent = `Back to ${currentThayersState.entry.lemma || currentThayersState.entry.strongs}`;
                backBtn.classList.remove('hidden');
            } else {
                backBtn.classList.add('hidden');
            }
        }

        async function openRelatedStrongEntry(strongCode) {
            if (!strongCode) return;
            const entries = await getThayersEntries();
            const byStrong = scriptureDataCache.thayersByStrong || {};
            const normCode = 'G' + String(strongCode).replace(/^[Gg]0*/, '').toUpperCase();
            const targetEntry = byStrong[normCode];
            if (!targetEntry) return;

            if (currentThayersState && currentThayersState.entry && currentThayersState.entry.strongs !== targetEntry.strongs) {
                thayersHistoryStack.push({
                    ...currentThayersState
                });
            }

            const activeVerseNormLemmas = new Set();
            const activeVerseStrongs = new Set();
            const refInfo = parseCurrentRefRange(activeThayersClauseBlock);
            const verseNum = (activeThayersClauseBlock && activeThayersClauseBlock.dataset.verseNum) ? parseInt(activeThayersClauseBlock.dataset.verseNum, 10) : refInfo.startVerse;
            if (refInfo.book >= 40) {
                const verseTokens = await getSrgntTokensForSingleVerse(refInfo.book, refInfo.chapter, verseNum);
                verseTokens.forEach(t => {
                    if (t.lemma) activeVerseNormLemmas.add(normalizeGreekWord(t.lemma));
                    if (t.surface) activeVerseNormLemmas.add(normalizeGreekWord(t.surface));
                    if (t.strongs) activeVerseStrongs.add(t.strongs.toUpperCase());
                });
            }

            const inVerse = (targetEntry.normLemma && activeVerseNormLemmas.has(targetEntry.normLemma)) ||
                            activeVerseStrongs.has(targetEntry.strongs.toUpperCase());
            const relatedWords = buildRelatedWordsForEntry(targetEntry, [], entries, activeVerseNormLemmas, activeVerseStrongs);

            currentThayersState = {
                entry: targetEntry,
                inCurrentVerse: inVerse,
                verseNum,
                relatedWords,
                highlightTerms: [],
                queryRaw: targetEntry.strongs
            };

            currentThayersTab = 'entry';
            renderCurrentThayersView();
        }

        function goBackThayersWord() {
            if (currentThayersTab === 'related' && thayersHistoryStack.length === 0) {
                switchThayersTab('entry');
                return;
            }
            if (thayersHistoryStack.length > 0) {
                const prevState = thayersHistoryStack.pop();
                currentThayersState = prevState;
                currentThayersTab = 'entry';
                renderCurrentThayersView();
            }
        }

        function renderCurrentThayersView() {
            const container = document.getElementById('thayersResultsContainer');
            const navBar = document.getElementById('thayersNavTabsBar');
            const countBadge = document.getElementById('thayersRelatedCountBadge');
            const summaryEl = document.getElementById('thayersActiveWordSummary');

            if (!container || !currentThayersState || !currentThayersState.entry) return;

            const { entry, inCurrentVerse, verseNum, relatedWords, highlightTerms } = currentThayersState;

            if (navBar) navBar.classList.remove('hidden');
            if (countBadge) countBadge.textContent = String(relatedWords.length);
            if (summaryEl) {
                summaryEl.innerHTML = `<span class="font-serif font-bold">${entry.lemma || ''}</span> <span class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">${entry.strongs}</span>`;
            }

            container.innerHTML = '';

            // 1. Selected Word Full Entry Tab Panel
            const entryPanel = document.createElement('div');
            entryPanel.id = 'thayersEntryTabPanel';
            entryPanel.className = currentThayersTab === 'entry' ? 'space-y-3' : 'space-y-3 hidden';

            if (thayersHistoryStack.length > 0) {
                const prev = thayersHistoryStack[thayersHistoryStack.length - 1];
                const backBanner = document.createElement('div');
                backBanner.className = 'flex items-center justify-between px-4 py-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs';
                backBanner.innerHTML = `
                    <button type="button" onclick="goBackThayersWord()" class="font-bold text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-white flex items-center space-x-2 transition cursor-pointer">
                        <i class="fa-solid fa-arrow-left"></i>
                        <span>Back to ${prev.entry.lemma || ''} (${prev.entry.strongs})</span>
                    </button>
                    <span class="text-gray-500 dark:text-gray-400 italic">Viewing related Strong's entry ${entry.strongs}</span>
                `;
                entryPanel.appendChild(backBanner);
            }

            const card = document.createElement('div');
            card.className = 'p-5 rounded-xl border border-purple-400 dark:border-purple-500 ring-1 ring-purple-400/40 transition bg-white dark:bg-zinc-800/95 shadow-sm';

            const badgeHTML = entry.strongs ? `<span class="px-2.5 py-0.5 text-xs font-mono font-bold rounded bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">${entry.strongs}</span>` : '';
            const lemmaHTML = entry.lemma ? `<span class="text-xl font-serif font-bold text-gray-900 dark:text-white">${entry.lemma}</span>` : '';
            const translitHTML = entry.translit ? `<span class="text-sm italic text-gray-500 dark:text-gray-400">(${entry.translit})</span>` : '';
            const inVerseBadge = inCurrentVerse ? `<span class="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"><i class="fa-solid fa-check mr-1"></i>Used in This Verse (v${verseNum})</span>` : '';

            let formattedDef = entry.definition;
            if (highlightTerms && highlightTerms.length > 0) {
                const pattern = highlightTerms.filter(t => t.length >= 3).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
                if (pattern) {
                    formattedDef = formattedDef.replace(new RegExp(`(\\b(?:${pattern})\\b)`, 'gi'), '<mark class="hl-yellow">$1</mark>');
                }
            }
            formattedDef = linkifyStrongsInText(formattedDef);

            const extId = 'thayerExt_selected';
            card.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-gray-100 dark:border-zinc-700/70">
                    <div class="flex items-center flex-wrap gap-2">
                        ${lemmaHTML}
                        ${translitHTML}
                        ${badgeHTML}
                        ${inVerseBadge}
                    </div>
                    <div class="flex items-center space-x-2">
                        <button type="button" onclick="switchThayersTab('related')" class="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-600 hover:text-white text-purple-700 dark:text-purple-300 text-xs font-semibold rounded-md border border-purple-200 dark:border-purple-800 transition flex items-center space-x-1 cursor-pointer">
                            <i class="fa-solid fa-diagram-project text-[10px]"></i>
                            <span>Related Words (${relatedWords.length})</span>
                        </button>
                        <button type="button" id="addThayerNoteBtn_selected" class="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-600 hover:text-white text-indigo-600 dark:text-indigo-300 text-xs font-semibold rounded-md border border-indigo-200 dark:border-indigo-800 transition flex items-center space-x-1 cursor-pointer">
                            <i class="fa-solid fa-plus text-[10px]"></i>
                            <span>Add to Clause Notes</span>
                        </button>
                    </div>
                </div>
                ${buildPlainEnglishLexiconBanner(entry, false)}
                <div class="text-sm leading-relaxed text-gray-700 dark:text-gray-200 font-sans whitespace-pre-line">${humanizeLexiconAbbreviations(formattedDef)}</div>
                <div id="${extId}" class="hidden"></div>
            `;

            entryPanel.appendChild(card);
            container.appendChild(entryPanel);

            if (entry.strongs) {
                fetchExtendedThayersArticle(entry.strongs, extId);
            }

            const addBtn = document.getElementById('addThayerNoteBtn_selected');
            if (addBtn) {
                addBtn.onclick = () => insertThayersEntryIntoClauseNotes(entry, extId, addBtn);
            }

            // 2. Related Words Tab Panel
            const relatedPanel = document.createElement('div');
            relatedPanel.id = 'thayersRelatedTabPanel';
            relatedPanel.className = currentThayersTab === 'related' ? 'space-y-3' : 'space-y-3 hidden';

            const relHeader = document.createElement('div');
            relHeader.className = 'flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-purple-50/80 dark:bg-zinc-800 border border-purple-200 dark:border-zinc-700 text-xs';
            relHeader.innerHTML = `
                <div class="flex items-center space-x-2">
                    <button type="button" onclick="switchThayersTab('entry')" class="px-2.5 py-1 bg-white dark:bg-zinc-900 hover:bg-purple-600 hover:text-white text-purple-700 dark:text-purple-300 font-bold rounded-md border border-purple-200 dark:border-purple-700 transition flex items-center space-x-1.5 shadow-sm cursor-pointer">
                        <i class="fa-solid fa-arrow-left"></i>
                        <span>Back to ${entry.lemma || entry.strongs}</span>
                    </button>
                    <span class="font-semibold text-gray-700 dark:text-gray-200">Related Words for <strong>${entry.lemma || ''} (${entry.strongs})</strong></span>
                </div>
                <span class="text-gray-500 dark:text-gray-400 italic">Click any Strong's number below to open its full entry</span>
            `;
            relatedPanel.appendChild(relHeader);

            if (relatedWords.length === 0) {
                const emptyRel = document.createElement('div');
                emptyRel.className = 'p-6 text-center text-gray-500 dark:text-gray-400 text-sm bg-white dark:bg-zinc-800/60 rounded-xl border border-gray-200 dark:border-zinc-700';
                emptyRel.textContent = `No additional related words found for ${entry.lemma || entry.strongs}.`;
                relatedPanel.appendChild(emptyRel);
            } else {
                relatedWords.forEach(({ entry: relEntry, relationLabel, inCurrentVerse: relInVerse }) => {
                    const relCard = document.createElement('div');
                    relCard.className = 'p-3.5 rounded-xl border border-gray-200 dark:border-zinc-700 hover:border-purple-400 dark:hover:border-purple-500 transition bg-white dark:bg-zinc-800/90 flex flex-col gap-1.5 shadow-sm';

                    const relVerseBadge = relInVerse ? `<span class="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"><i class="fa-solid fa-check mr-1"></i>In v${verseNum}</span>` : '';
                    const relTypeBadge = relationLabel ? `<span class="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-gray-100 dark:bg-zinc-700 text-gray-600 dark:text-gray-300">${relationLabel}</span>` : '';
                    const summaryText = linkifyStrongsInText(relEntry.strongsDef || relEntry.kjvDef || relEntry.definition.split('\n')[0] || '');

                    relCard.innerHTML = `
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center flex-wrap gap-2">
                                <button type="button" onclick="openRelatedStrongEntry('${relEntry.strongs}')" class="px-2.5 py-1 text-xs font-mono font-bold rounded-md bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition flex items-center space-x-1.5 cursor-pointer" title="Click to open full entry for ${relEntry.strongs}">
                                    <span>${relEntry.strongs}</span>
                                    <i class="fa-solid fa-arrow-right text-[10px]"></i>
                                </button>
                                <button type="button" onclick="openRelatedStrongEntry('${relEntry.strongs}')" class="text-base font-serif font-bold text-gray-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 transition cursor-pointer">
                                    ${relEntry.lemma || ''}
                                </button>
                                ${relEntry.translit ? `<span class="text-xs italic text-gray-500 dark:text-gray-400">(${relEntry.translit})</span>` : ''}
                                ${relTypeBadge}
                                ${relVerseBadge}
                            </div>
                            <button type="button" onclick="openRelatedStrongEntry('${relEntry.strongs}')" class="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center space-x-1 cursor-pointer">
                                <span>View Full Entry</span>
                                <i class="fa-solid fa-chevron-right text-[10px]"></i>
                            </button>
                        </div>
                        <div class="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">${summaryText}</div>
                    `;
                    relatedPanel.appendChild(relCard);
                });
            }

            container.appendChild(relatedPanel);
            switchThayersTab(currentThayersTab);
        }

        async function executeThayersSearch(clickedToken = null) {
            const container = document.getElementById('thayersResultsContainer');
            const navBar = document.getElementById('thayersNavTabsBar');
            const queryRaw = (document.getElementById('thayersSearchInput').value || '').trim();
            const entries = await getThayersEntries();

            await renderThayersVerseGreekBridge(activeThayersClauseBlock);

            if (!entries || !entries.length) {
                if (navBar) navBar.classList.add('hidden');
                container.innerHTML = `<div class="p-6 text-center text-gray-500 text-xs">Loading Greek Lexicon dictionary... please check your internet connection and try again.</div>`;
                return;
            }

            if (!queryRaw) {
                if (navBar) navBar.classList.add('hidden');
                container.innerHTML = `<div class="p-6 text-center text-gray-400 text-xs italic">Highlight any word in your EMTV or SRGNT workspace, click a Greek word chip from the verse bar above, or type a word in the search box.</div>`;
                return;
            }

            const greekRegex = /[\u0370-\u03FF\u1F00-\u1FFF]/;
            const strongQueryMatch = queryRaw.match(/^[Gg]?0*(\d{1,4}[a-z]?)$/);

            const activeVerseNormLemmas = new Set();
            const activeVerseStrongs = new Set();
            const refInfo = parseCurrentRefRange(activeThayersClauseBlock);
            const verseNum = (activeThayersClauseBlock && activeThayersClauseBlock.dataset.verseNum) ? parseInt(activeThayersClauseBlock.dataset.verseNum, 10) : refInfo.startVerse;
            if (refInfo.book >= 40) {
                const verseTokens = await getSrgntTokensForSingleVerse(refInfo.book, refInfo.chapter, verseNum);
                verseTokens.forEach(t => {
                    if (t.lemma) activeVerseNormLemmas.add(normalizeGreekWord(t.lemma));
                    if (t.surface) activeVerseNormLemmas.add(normalizeGreekWord(t.surface));
                    if (t.strongs) activeVerseStrongs.add(t.strongs.toUpperCase());
                });
            }

            let scoredResults = [];
            let highlightTerms = [queryRaw];

            // 1. Strong's Number Search (e.g. G1401)
            if (strongQueryMatch) {
                const targetStrong = 'G' + strongQueryMatch[1].toUpperCase();
                entries.forEach(e => {
                    if (e.strongs.toUpperCase() === targetStrong) {
                        scoredResults.push({ entry: e, score: 2000, inCurrentVerse: activeVerseStrongs.has(e.strongs.toUpperCase()) });
                    }
                });
            }
            // 2. Greek Word Search
            else if (greekRegex.test(queryRaw)) {
                const normQ = normalizeGreekWord(queryRaw);
                const normAlt = clickedToken && clickedToken.lemma ? normalizeGreekWord(clickedToken.lemma) : normQ;

                entries.forEach(e => {
                    if (!e.normLemma) return;
                    let score = 0;
                    if (e.lemma === queryRaw || (clickedToken && e.lemma === clickedToken.lemma)) {
                        score = 1500;
                    } else if (e.normLemma === normQ || e.normLemma === normAlt) {
                        score = 1300;
                    } else if (normQ.length >= 3 && (e.normLemma.startsWith(normQ.slice(0, -1)) || normQ.startsWith(e.normLemma.slice(0, -1)))) {
                        const commonLen = Math.min(e.normLemma.length, normQ.length) - 1;
                        if (commonLen >= 3 && e.normLemma.slice(0, commonLen) === normQ.slice(0, commonLen)) {
                            score = 700 + commonLen * 15;
                        }
                    } else if (e.searchDefLower.includes(queryRaw.toLowerCase())) {
                        score = 300;
                    }
                    if (score > 0) {
                        const inVerse = activeVerseNormLemmas.has(e.normLemma) || activeVerseStrongs.has(e.strongs.toUpperCase());
                        if (inVerse) score += 400;
                        scoredResults.push({ entry: e, score, inCurrentVerse: inVerse });
                    }
                });
            }
            // 3. English Word Search (EMTV English -> Thayer's / Strong's)
            else {
                const cleanKey = queryRaw.toLowerCase().replace(/[^a-z\-]/g, '').trim();
                const directStrongsList = emtvDirectStrongsBoost[cleanKey] || [];
                const searchTerms = getEnglishSearchTerms(queryRaw);
                highlightTerms = searchTerms;

                const regexList = searchTerms.map((term, idx) => ({
                    term,
                    isPrimary: idx === 0,
                    regex: new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
                }));

                entries.forEach(e => {
                    let score = 0;
                    const inVerse = (e.normLemma && activeVerseNormLemmas.has(e.normLemma)) ||
                                    (e.strongs && activeVerseStrongs.has(e.strongs.toUpperCase()));

                    const directIdx = directStrongsList.indexOf(e.strongs.toUpperCase());
                    if (directIdx !== -1) {
                        score = 1800 - (directIdx * 50);
                    }

                    for (const item of regexList) {
                        if (item.regex.test(e.definition)) {
                            const base = item.isPrimary ? 600 : 450;
                            const firstIdx = e.searchDefLower.indexOf(item.term);
                            const posBonus = (firstIdx >= 0 && firstIdx < 160) ? (160 - firstIdx) : 0;
                            score = Math.max(score, base + posBonus);
                        }
                    }

                    if (score > 0 && inVerse) {
                        score += 1000;
                    }

                    if (score > 0) {
                        scoredResults.push({ entry: e, score, inCurrentVerse: inVerse });
                    }
                });
            }

            scoredResults.sort((a, b) => b.score - a.score);

            if (scoredResults.length === 0) {
                if (navBar) navBar.classList.add('hidden');
                container.innerHTML = `<div class="p-6 text-center text-gray-500 dark:text-gray-400 text-sm">No matching entries found for <strong>"${queryRaw}"</strong>.</div>`;
                return;
            }

            const primaryResult = scoredResults[0];
            const relatedWords = buildRelatedWordsForEntry(
                primaryResult.entry,
                scoredResults,
                entries,
                activeVerseNormLemmas,
                activeVerseStrongs
            );

            thayersHistoryStack = [];
            currentThayersTab = 'entry';
            currentThayersState = {
                entry: primaryResult.entry,
                inCurrentVerse: primaryResult.inCurrentVerse,
                verseNum,
                relatedWords,
                highlightTerms: (!greekRegex.test(queryRaw) && !strongQueryMatch) ? highlightTerms : [],
                queryRaw
            };

            renderCurrentThayersView();
        }

        function insertThayersEntryIntoClauseNotes(entry, extId, btnEl) {
            const preferredBlock = activeThayersClauseBlock || activeNoteBlock || rightClickedBlock || lastSelectedBlock;
            const extEl = document.getElementById(extId);
            const extHTML = (extEl && !extEl.classList.contains('hidden')) ? `<div style="margin-top:6px;">${extEl.innerHTML}</div>` : '';
            const headerLabel = [entry.lemma, entry.translit ? `(${entry.translit})` : '', entry.strongs ? `[${entry.strongs}]` : ''].filter(Boolean).join(' ');
            const snippet = `<div style="margin: 8px 0; padding: 8px 10px; border-left: 3px solid #9333ea; background: rgba(147, 51, 234, 0.06); border-radius: 4px;"><strong>Thayer's Lexicon — ${headerLabel}:</strong><br>${entry.definition.replace(/\n/g, '<br>')}${extHTML}</div>`;

            const addedTo = addNoteToPassageClauseNotes(snippet, {
                preferredBlock,
                openDrawer: true,
                sourceLabel: "Thayer's Lexicon"
            });
            if (!addedTo) {
                alert('Please click on or load a scripture clause in the workspace first.');
                return;
            }

            if (btnEl) {
                const origHTML = btnEl.innerHTML;
                btnEl.innerHTML = `<i class="fa-solid fa-check text-[10px]"></i><span>Added to Clause Notes!</span>`;
                setTimeout(() => { btnEl.innerHTML = origHTML; }, 1400);
            }
        }
let activeGreekLexiconSource = 'thayers'; // 'thayers' | 'abbott'
        let activeHebrewLexiconSource = 'bdb';    // 'bdb' | 'gesenius'

        async function ensureAbbottSmithLoaded() {
            if (scriptureDataCache.abbottSmithByStrong) return scriptureDataCache.abbottSmithByStrong;
            const cached = await getCachedFileData('abbott_smith_map_v1');
            if (cached && Object.keys(cached).length > 500) {
                scriptureDataCache.abbottSmithByStrong = cached;
                return cached;
            }
            const map = {};
            const cdnUrls = [
                'https://cdn.jsdelivr.net/gh/translatable-exegetical-tools/Abbott-Smith@master/abbott-smith.tei.xml',
                'https://cdn.jsdelivr.net/gh/openscriptures/strongs@master/greek/strongs-greek-dictionary.xml'
            ];
            for (const url of cdnUrls) {
                try {
                    const res = await fetch(url);
                    if (!res.ok) continue;
                    const xmlText = await res.text();
                    if (!xmlText.includes('<entry')) continue;
                    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
                    const entries = Array.from(doc.getElementsByTagName('entry'));
                    entries.forEach(ent => {
                        const nAttr = ent.getAttribute('n') || ent.getAttribute('id') || '';
                        const gMatch = nAttr.match(/G?0*(\d{1,4})/i) || (ent.innerHTML || '').match(/G0*(\d{1,4})/i);
                        const orthNode = ent.getElementsByTagName('orth')[0] || ent.getElementsByTagName('form')[0];
                        const orth = orthNode ? (orthNode.textContent || '').trim() : '';
                        const normOrth = normalizeGreekWord(orth);
                        const senses = Array.from(ent.getElementsByTagName('sense')).map(s => (s.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
                        const fullTxt = senses.length > 0 ? senses.join('\n• ') : (ent.textContent || '').replace(/\s+/g, ' ').trim();
                        if (gMatch && fullTxt) {
                            const code = 'G' + gMatch[1];
                            map[code] = fullTxt;
                        }
                        if (normOrth && fullTxt && !map[normOrth]) {
                            map[normOrth] = fullTxt;
                        }
                    });
                    if (Object.keys(map).length > 500) {
                        scriptureDataCache.abbottSmithByStrong = map;
                        await setCachedFileData('abbott_smith_map_v1', map);
                        return map;
                    }
                } catch (e) {}
            }
            scriptureDataCache.abbottSmithByStrong = map;
            return map;
        }

        async function ensureGeseniusLoaded() {
            if (scriptureDataCache.geseniusByStrong) return scriptureDataCache.geseniusByStrong;
            const cached = await getCachedFileData('gesenius_hebrew_map_v1');
            if (cached && Object.keys(cached).length > 500) {
                scriptureDataCache.geseniusByStrong = cached;
                return cached;
            }
            const map = {};
            const cdnUrls = [
                'https://cdn.jsdelivr.net/gh/openscriptures/HebrewLexicon@master/HebrewStrong.xml',
                'https://cdn.jsdelivr.net/gh/openscriptures/HebrewLexicon@master/AugmentedStrong.xml'
            ];
            for (const url of cdnUrls) {
                try {
                    const res = await fetch(url);
                    if (!res.ok) continue;
                    const xmlText = await res.text();
                    if (!xmlText.includes('<entry')) continue;
                    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
                    const entries = Array.from(doc.getElementsByTagName('entry'));
                    entries.forEach(ent => {
                        const idAttr = (ent.getAttribute('id') || '').toUpperCase();
                        if (!/^H\d+$/.test(idAttr)) return;
                        const wNode = ent.getElementsByTagName('w')[0];
                        const posAttr = wNode ? (wNode.getAttribute('pos') || '') : '';
                        const pronAttr = wNode ? (wNode.getAttribute('pron') || '') : '';
                        const xlitAttr = wNode ? (wNode.getAttribute('xlit') || '') : '';
                        const sourceNode = ent.getElementsByTagName('source')[0];
                        const meaningNode = ent.getElementsByTagName('meaning')[0];
                        const usageNode = ent.getElementsByTagName('usage')[0];
                        const parts = [];
                        if (posAttr || xlitAttr || pronAttr) {
                            parts.push(`Form & Pronunciation: ${[posAttr, xlitAttr, pronAttr ? `(${pronAttr})` : ''].filter(Boolean).join(' • ')}`);
                        }
                        if (meaningNode) {
                            parts.push(`Gesenius / Classical Root Meaning: ${(meaningNode.textContent || '').replace(/\s+/g, ' ').trim()}`);
                        }
                        if (sourceNode) {
                            parts.push(`Etymology & Cognate Roots: ${(sourceNode.textContent || '').replace(/\s+/g, ' ').trim()}`);
                        }
                        if (usageNode) {
                            parts.push(`Old Testament Usage & Translations: ${(usageNode.textContent || '').replace(/\s+/g, ' ').trim()}`);
                        }
                        if (parts.length > 0) {
                            map[idAttr] = parts.join('\n\n');
                        }
                    });
                    if (Object.keys(map).length > 500) {
                        scriptureDataCache.geseniusByStrong = map;
                        await setCachedFileData('gesenius_hebrew_map_v1', map);
                        return map;
                    }
                } catch (e) {}
            }
            scriptureDataCache.geseniusByStrong = map;
            return map;
        }

        function setGreekLexiconSourceMode(source) {
            activeGreekLexiconSource = (source === 'abbott') ? 'abbott' : 'thayers';
            const modalTitle = document.querySelector('#thayersModal h3');
            const modalSub = document.getElementById('thayersModalSubtext');
            if (modalTitle) {
                modalTitle.innerHTML = `
                    <span class="inline-flex items-center flex-wrap gap-2">
                        <span>Greek New Testament Lexicon:</span>
                        <span class="inline-flex rounded-lg p-0.5 bg-purple-100 dark:bg-zinc-900 border border-purple-300 dark:border-zinc-700 text-xs">
                            <button type="button" onclick="setGreekLexiconSourceMode('thayers')" class="px-2.5 py-0.5 rounded-md font-bold transition cursor-pointer ${activeGreekLexiconSource === 'thayers' ? 'bg-purple-600 text-white shadow-xs' : 'text-purple-700 dark:text-purple-300'}">1. Thayer's (1889)</button>
                            <button type="button" onclick="setGreekLexiconSourceMode('abbott')" class="px-2.5 py-0.5 rounded-md font-bold transition cursor-pointer ${activeGreekLexiconSource === 'abbott' ? 'bg-indigo-600 text-white shadow-xs' : 'text-indigo-700 dark:text-indigo-300'}">2. Abbott-Smith (1922)</button>
                        </span>
                    </span>
                `;
            }
            if (modalSub) {
                modalSub.textContent = activeGreekLexiconSource === 'abbott'
                    ? "Abbott-Smith's Manual Greek Lexicon of the New Testament (Public Domain) • Search by English, Greek, or Strong's #"
                    : "Thayer's Greek-English Lexicon of the New Testament (Public Domain) • Search by English, Greek, or Strong's #";
            }
            if (currentThayersState && currentThayersState.entry) {
                renderCurrentThayersView();
                const entry = currentThayersState.entry;
                if (activeGreekLexiconSource === 'abbott') {
                    renderAbbottSmithArticleIntoTarget(entry, 'thayerExt_selected');
                } else if (entry.strongs) {
                    fetchExtendedThayersArticle(entry.strongs, 'thayerExt_selected');
                }
            }
        }

        async function renderAbbottSmithArticleIntoTarget(entry, targetElementId) {
            const el = document.getElementById(targetElementId);
            if (!el || !entry) return;
            el.classList.remove('hidden');
            el.innerHTML = `<div class="mt-3.5 pt-3.5 border-t border-indigo-100 dark:border-zinc-700 text-xs text-gray-500 italic"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Loading Abbott-Smith Manual Greek Lexicon entry...</div>`;
            const map = await ensureAbbottSmithLoaded();
            const rawText = (entry.strongs && map[entry.strongs]) || (entry.normLemma && map[entry.normLemma]) || '';
            if (rawText) {
                const formatted = linkifyStrongsInText(escapeHtmlText(rawText)).replace(/\n/g, '<br>');
                el.innerHTML = `
                    <div class="mt-3.5 pt-3.5 border-t border-indigo-200 dark:border-zinc-700 text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                        <div class="font-bold text-indigo-700 dark:text-indigo-300 mb-1.5 uppercase tracking-wider text-xs flex items-center space-x-1.5">
                            <i class="fa-solid fa-feather-pointed text-[11px]"></i>
                            <span>Abbott-Smith's Manual Greek Lexicon of the NT (1922 Public Domain):</span>
                        </div>
                        <div class="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-zinc-900/90 border border-indigo-200/80 dark:border-zinc-700 font-sans leading-relaxed">${humanizeLexiconAbbreviations(formatted)}</div>
                    </div>
                `;
            } else {
                // Fallback to Bolls/BDBT extended synthesis with Abbott-Smith header
                await fetchExtendedThayersArticle(entry.strongs, targetElementId);
            }
        }

        function setHebrewLexiconSourceMode(source) {
            activeHebrewLexiconSource = (source === 'gesenius') ? 'gesenius' : 'bdb';
            const modalTitle = document.querySelector('#bdbModal h3');
            const modalSub = document.getElementById('bdbModalSubtext');
            if (modalTitle) {
                modalTitle.innerHTML = `
                    <span class="inline-flex items-center flex-wrap gap-2">
                        <span>Hebrew Old Testament Lexicon:</span>
                        <span class="inline-flex rounded-lg p-0.5 bg-teal-100 dark:bg-zinc-900 border border-teal-300 dark:border-zinc-700 text-xs">
                            <button type="button" onclick="setHebrewLexiconSourceMode('bdb')" class="px-2.5 py-0.5 rounded-md font-bold transition cursor-pointer ${activeHebrewLexiconSource === 'bdb' ? 'bg-teal-600 text-white shadow-xs' : 'text-teal-800 dark:text-teal-300'}">1. BDB (Brown-Driver-Briggs)</button>
                            <button type="button" onclick="setHebrewLexiconSourceMode('gesenius')" class="px-2.5 py-0.5 rounded-md font-bold transition cursor-pointer ${activeHebrewLexiconSource === 'gesenius' ? 'bg-emerald-600 text-white shadow-xs' : 'text-emerald-800 dark:text-emerald-300'}">2. Gesenius Hebrew-Chaldee</button>
                        </span>
                    </span>
                `;
            }
            if (modalSub) {
                modalSub.textContent = activeHebrewLexiconSource === 'gesenius'
                    ? "Gesenius' Hebrew-Chaldee Lexicon to the Old Testament (Public Domain) • Search by English, Hebrew, or Strong's #"
                    : "Brown-Driver-Briggs (BDB) Hebrew-English Lexicon (Public Domain) • Search by English, Hebrew, Strong's #, or BDB ID";
            }
            if (currentBdbState && currentBdbState.entry) {
                renderCurrentBdbView();
                if (activeHebrewLexiconSource === 'gesenius') {
                    renderGeseniusArticleIntoTarget(currentBdbState.entry, 'bdbExt_selected');
                }
            }
        }

        async function renderGeseniusArticleIntoTarget(entry, targetElementId) {
            const el = document.getElementById(targetElementId);
            if (!el || !entry) return;
            el.classList.remove('hidden');
            el.innerHTML = `<div class="mt-3.5 pt-3.5 border-t border-emerald-100 dark:border-zinc-700 text-xs text-gray-500 italic"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Loading Gesenius' Hebrew-Chaldee Lexicon entry...</div>`;
            const map = await ensureGeseniusLoaded();
            const rawText = (entry.strongs && map[entry.strongs]) || '';
            const extraNotes = [];
            if (rawText) extraNotes.push(linkifyHebrewStrongsInText(escapeHtmlText(rawText)).replace(/\n/g, '<br>'));
            if (entry.derivation) extraNotes.push(`<strong>Root Etymology:</strong> ${linkifyHebrewStrongsInText(escapeHtmlText(entry.derivation))}`);
            if (entry.strongsDef) extraNotes.push(`<strong>Primary Sense:</strong> ${escapeHtmlText(entry.strongsDef)}`);
            if (entry.kjvDef) extraNotes.push(`<strong>Biblical Renderings:</strong> ${escapeHtmlText(entry.kjvDef)}`);

            el.innerHTML = `
                <div class="mt-3.5 pt-3.5 border-t border-emerald-200 dark:border-zinc-700 text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                    <div class="font-bold text-emerald-700 dark:text-emerald-300 mb-1.5 uppercase tracking-wider text-xs flex items-center space-x-1.5">
                        <i class="fa-solid fa-book-journal-whills text-[11px]"></i>
                        <span>Gesenius' Hebrew-Chaldee Lexicon &amp; Classical Root Analysis (Public Domain):</span>
                    </div>
                    <div class="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-zinc-900/90 border border-emerald-200/80 dark:border-zinc-700 space-y-2">
                        ${extraNotes.map(p => `<div>${humanizeLexiconAbbreviations(p)}</div>`).join('')}
                    </div>
                </div>
            `;
            // Also append extended Bolls Gesenius/BDBT article if available
            if (entry.strongs && scriptureDataCache.bdbtCache['BDB_' + entry.strongs]) {
                el.innerHTML += linkifyHebrewStrongsInHTML(scriptureDataCache.bdbtCache['BDB_' + entry.strongs]);
            }
        }

        function resolvePinnedLexiconQuery(cleanWord, wantOt) {
            if (typeof isWordHoverPinned === 'undefined' || !isWordHoverPinned) return cleanWord;
            if (typeof lastStudiedWordContext === 'undefined' || !lastStudiedWordContext) return cleanWord;
            const ctx = lastStudiedWordContext;
            if (Boolean(ctx.isOt) !== Boolean(wantOt)) return cleanWord;
            const lockedCode = ctx.strongs || ctx.lemma || ctx.surface || '';
            if (!lockedCode) return cleanWord;
            if (!cleanWord) return lockedCode;
            const lc = cleanWord.toLowerCase();
            const engMatch = ctx.engWord && ctx.engWord.toLowerCase().replace(/[^a-z']/g, '') === lc.replace(/[^a-z']/g, '');
            const surfMatch = ctx.surface && (ctx.surface === cleanWord || (wantOt && normalizeHebrewConsonants(ctx.surface) === normalizeHebrewConsonants(cleanWord)) || (!wantOt && normalizeGreekWord(ctx.surface) === normalizeGreekWord(cleanWord)));
            const lemMatch = ctx.lemma && (ctx.lemma === cleanWord || (wantOt && normalizeHebrewConsonants(ctx.lemma) === normalizeHebrewConsonants(cleanWord)) || (!wantOt && normalizeGreekWord(ctx.lemma) === normalizeGreekWord(cleanWord)));
            return (engMatch || surfMatch || lemMatch) ? lockedCode : cleanWord;
        }

        function lookupSelectedWordInGreekLexicon(source = 'thayers') {
            const currentSel = window.getSelection() ? window.getSelection().toString().trim() : '';
            const selText = currentSel || lastSelectedText || '';
            const cleanWord = selText.replace(/^[^\w\u0370-\u03FF\u1F00-\u1FFF]+|[^\w\u0370-\u03FF\u1F00-\u1FFF]+$/g, '');
            const query = resolvePinnedLexiconQuery(cleanWord, false);
            if (highlightToolbar) highlightToolbar.style.display = 'none';
            openThayersModal(query, lastSelectedBlock).then(() => {
                setGreekLexiconSourceMode(source);
            });
        }

        function lookupSelectedWordInHebrewLexicon(source = 'bdb') {
            const currentSel = window.getSelection() ? window.getSelection().toString().trim() : '';
            const selText = currentSel || lastSelectedText || '';
            const cleanWord = selText.replace(/^[^\w\u0590-\u05FF]+|[^\w\u0590-\u05FF]+$/g, '');
            const query = resolvePinnedLexiconQuery(cleanWord, true);
            if (highlightToolbar) highlightToolbar.style.display = 'none';
            openBdbModal(query, lastSelectedBlock).then(() => {
                setHebrewLexiconSourceMode(source);
            });
        }

        function lookupSelectedWordInThayers() {
            lookupSelectedWordInGreekLexicon('thayers');
        }

        function ctxLookupGreekLexicon(source = 'thayers') {
            const currentSel = window.getSelection() ? window.getSelection().toString().trim() : '';
            const selText = currentSel || lastSelectedText || '';
            const cleanWord = selText.replace(/^[^\w\u0370-\u03FF\u1F00-\u1FFF]+|[^\w\u0370-\u03FF\u1F00-\u1FFF]+$/g, '');
            const query = resolvePinnedLexiconQuery(cleanWord, false);
            const block = rightClickedBlock;
            hideContextMenu();
            openThayersModal(query, block).then(() => {
                setGreekLexiconSourceMode(source);
            });
        }

        function ctxLookupHebrewLexicon(source = 'bdb') {
            const currentSel = window.getSelection() ? window.getSelection().toString().trim() : '';
            const selText = currentSel || lastSelectedText || '';
            const cleanWord = selText.replace(/^[^\w\u0590-\u05FF]+|[^\w\u0590-\u05FF]+$/g, '');
            const query = resolvePinnedLexiconQuery(cleanWord, true);
            const block = rightClickedBlock;
            hideContextMenu();
            openBdbModal(query, block).then(() => {
                setHebrewLexiconSourceMode(source);
            });
        }

        function ctxLookupThayers() {
            ctxLookupGreekLexicon('thayers');
        }


        /* =========================================================================
           BROWN-DRIVER-BRIGGS (BDB) HEBREW-ENGLISH LEXICON ENGINE (XML + H1-H8674)
           ========================================================================= */

        let currentBdbTab = 'entry';
        let currentBdbState = null;
        let bdbHistoryStack = [];
        let activeBdbClauseBlock = null;

        function normalizeHebrewConsonants(str) {
            if (!str) return '';
            return str
                .normalize('NFD')
                .replace(/[\u0591-\u05C7]/g, '')
                .replace(/[^\u05D0-\u05EA]/g, '');
        }

        function normalizeHebrewPointed(str) {
            if (!str) return '';
            return str
                .normalize('NFC')
                .replace(/[\u0591-\u05AF\u05BD\u05BF\u05C0\u05C3-\u05C7]/g, '')
                .replace(/[^\u05B0-\u05EA]/g, '');
        }

        async function getBdbXmlDoc(silent = true) {
            if (scriptureDataCache.bdbXmlDoc) return scriptureDataCache.bdbXmlDoc;

            const cachedXml = await getCachedFileData('bdb.xml');
            if (cachedXml && cachedXml.includes('<lexicon')) {
                scriptureDataCache.bdbXmlDoc = new DOMParser().parseFromString(cachedXml, 'application/xml');
                return scriptureDataCache.bdbXmlDoc;
            }

            const localCandidateFiles = [
                './BrownDriverBriggs.xml',
                './bdb.xml',
                './BDB.xml',
                './hebrew_lexicon.xml'
            ];

            for (const path of localCandidateFiles) {
                try {
                    const res = await fetch(path);
                    if (!res.ok) continue;
                    const xmlText = await res.text();
                    if (xmlText && xmlText.includes('<entry')) {
                        await setCachedFileData('bdb.xml', xmlText);
                        scriptureDataCache.bdbXmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
                        return scriptureDataCache.bdbXmlDoc;
                    }
                } catch (e) {}
            }

            // Automatic CDN fallback for OpenScriptures BrownDriverBriggs.xml when running in Canvas or without local server
            try {
                const cdnRes = await fetch('https://cdn.jsdelivr.net/gh/openscriptures/HebrewLexicon@master/BrownDriverBriggs.xml');
                if (cdnRes.ok) {
                    const xmlText = await cdnRes.text();
                    if (xmlText && xmlText.includes('<entry')) {
                        await setCachedFileData('bdb.xml', xmlText);
                        scriptureDataCache.bdbXmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
                        return scriptureDataCache.bdbXmlDoc;
                    }
                }
            } catch (e) {}

            if (!silent) {
                return triggerManualBdbXmlUpload();
            }
            return null;
        }

        function triggerManualBdbXmlUpload() {
            return new Promise((resolve) => {
                const input = document.getElementById('fallbackBdbInput');
                if (!input) { resolve(null); return; }
                input.onchange = (ev) => {
                    const file = ev.target.files[0];
                    if (!file) { resolve(null); return; }
                    const reader = new FileReader();
                    reader.onload = async (rev) => {
                        const xmlText = rev.target.result;
                        await setCachedFileData('bdb.xml', xmlText);
                        scriptureDataCache.bdbXmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
                        scriptureDataCache.bdbEntries = null;
                        await getBdbEntries();
                        const badge = document.getElementById('bdbReadyBadge');
                        if (badge) {
                            badge.innerHTML = `<i class="fa-solid fa-check-circle mr-1"></i>Local ${escapeHtmlText(file.name)} Loaded`;
                        }
                        await executeBdbSearch();
                        resolve(scriptureDataCache.bdbXmlDoc);
                    };
                    reader.readAsText(file);
                };
                input.click();
            });
        }

        function formatBdbXmlNodeToHtml(node) {
            if (!node) return '';
            if (node.nodeType === 3) {
                return escapeHtmlText(node.nodeValue || '');
            }
            if (node.nodeType !== 1) return '';

            const tag = (node.localName || node.nodeName || '').toLowerCase();
            if (tag === 'status') return '';

            let inner = '';
            const childNodes = node.childNodes;
            for (let i = 0; i < childNodes.length; i++) {
                inner += formatBdbXmlNodeToHtml(childNodes[i]);
            }

            if (tag === 'w') {
                const srcId = node.getAttribute('src') || '';
                const modAttr = node.getAttribute('mod') || '';
                const modPrefix = modAttr ? `<span class="text-[10px] font-sans font-bold uppercase mr-1">${escapeHtmlText(modAttr)}</span>` : '';
                if (srcId) {
                    return `<button type="button" onclick="openRelatedBdbEntry('${escapeHtmlText(srcId)}')" class="inline-flex items-center space-x-1 px-2 py-0.5 mx-0.5 text-sm font-serif font-bold rounded-md bg-teal-100 dark:bg-teal-950/90 text-teal-800 dark:text-teal-300 hover:bg-teal-600 hover:text-white dark:hover:bg-teal-600 border border-teal-300 dark:border-teal-700 transition shadow-sm cursor-pointer" title="Open BDB Entry ${escapeHtmlText(srcId)}">${modPrefix}<span dir="rtl">${inner}</span><i class="fa-solid fa-arrow-right text-[9px] ml-1"></i></button>`;
                }
                return `<span class="font-serif font-bold text-base text-gray-900 dark:text-white mx-0.5" dir="rtl">${inner}</span>`;
            }
            if (tag === 'def') {
                return `<strong class="font-bold text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/40 px-1 rounded">${inner}</strong>`;
            }
            if (tag === 'pos') {
                return `<span class="px-1.5 py-0.5 text-[11px] font-mono font-semibold italic rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">${inner}</span>`;
            }
            if (tag === 'ref') {
                const refAttr = node.getAttribute('r') || '';
                return `<span class="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-200/60 dark:border-amber-800/60" title="${escapeHtmlText(refAttr)}">${inner}</span>`;
            }
            if (tag === 'sense') {
                const nAttr = node.getAttribute('n') || '';
                const label = nAttr ? `<span class="font-bold text-teal-700 dark:text-teal-400 mr-1.5">${escapeHtmlText(nAttr)}.</span>` : '';
                return `<div class="mt-2 pl-3 border-l-2 border-teal-300 dark:border-teal-700/80 leading-relaxed">${label}${inner}</div>`;
            }
            if (tag === 'foreign') {
                return `<em class="italic text-gray-600 dark:text-gray-400">${inner}</em>`;
            }
            if (tag === 'em' || tag === 'i') {
                return `<em class="italic">${inner}</em>`;
            }
            return inner;
        }

        function linkifyHebrewStrongsInText(str) {
            if (!str) return '';
            return str.replace(/\b[Hh]0*(\d{1,4})\b/g, (match, digits) => {
                const code = 'H' + digits;
                const byStrong = scriptureDataCache.bdbByStrong || {};
                const target = byStrong[code];
                const label = target && target.lemma ? `${code} (${target.lemma})` : code;
                const titleAttr = target ? `View entry for ${code}: ${target.lemma} (${target.translit || ''})` : `View entry for ${code}`;
                return `<button type="button" onclick="openRelatedBdbEntry('${code}')" class="inline-flex items-center space-x-1 px-2 py-0.5 mx-0.5 text-xs font-mono font-bold rounded-md bg-teal-100 dark:bg-teal-950/90 text-teal-700 dark:text-teal-300 hover:bg-teal-600 hover:text-white dark:hover:bg-teal-600 border border-teal-300 dark:border-teal-700 transition shadow-sm cursor-pointer" title="${titleAttr}"><span>${label}</span><i class="fa-solid fa-arrow-right text-[9px] ml-1"></i></button>`;
            });
        }

        function linkifyHebrewStrongsInHTML(htmlStr) {
            if (!htmlStr) return '';
            return htmlStr.split(/(<[^>]+>)/g).map(part => {
                if (part.startsWith('<')) return part;
                return linkifyHebrewStrongsInText(part);
            }).join('');
        }

        async function getBdbEntries() {
            if (scriptureDataCache.bdbEntries && scriptureDataCache.bdbEntries.length > 0) {
                return scriptureDataCache.bdbEntries;
            }

            const entries = [];
            const byStrong = {};
            const byBdbId = {};
            const bySectionId = {};
            const strongsByPointed = {};
            const strongsByCons = {};

            // 1. Load all 8,674 Strong's Hebrew entries
            if (typeof strongsHebrewDictionary !== 'undefined') {
                Object.keys(strongsHebrewDictionary).forEach(code => {
                    const item = strongsHebrewDictionary[code];
                    if (!item) return;
                    const normCode = 'H' + code.replace(/^[Hh]0*/, '').toUpperCase();
                    const lemma = (item.lemma || '').trim();
                    const pointed = normalizeHebrewPointed(lemma);
                    const cons = normalizeHebrewConsonants(lemma);
                    const translit = (item.xlit || '').trim();
                    const pron = (item.pron || '').trim();
                    const strongsDef = (item.strongs_def || '').trim();
                    const kjvDef = (item.kjv_def || '').replace(/^:\s*--+/, '').trim();
                    const derivation = (item.derivation || '').trim();

                    const parts = [];
                    if (strongsDef) parts.push(`Strong's Definition: ${strongsDef}`);
                    if (kjvDef) parts.push(`English Glosses & Usage: ${kjvDef}`);
                    if (derivation) parts.push(`Derivation / Root: ${derivation}`);
                    const combinedDef = parts.join('\n');

                    const entryObj = {
                        key: normCode,
                        strongs: normCode,
                        bdbId: '',
                        sectionId: '',
                        entryType: '',
                        pos: '',
                        lemma,
                        pointedLemma: pointed,
                        consLemma: cons,
                        translit: pron ? `${translit} / ${pron}` : translit,
                        strongsDef,
                        kjvDef,
                        derivation,
                        bdbHtml: '',
                        bdbPlainText: '',
                        bdbCrossRefs: [],
                        definition: combinedDef,
                        searchDefLower: combinedDef.toLowerCase()
                    };

                    entries.push(entryObj);
                    byStrong[normCode] = entryObj;
                    byStrong[code.toUpperCase()] = entryObj;
                    if (pointed) {
                        if (!strongsByPointed[pointed]) strongsByPointed[pointed] = [];
                        strongsByPointed[pointed].push(entryObj);
                    }
                    if (cons) {
                        if (!strongsByCons[cons]) strongsByCons[cons] = [];
                        strongsByCons[cons].push(entryObj);
                    }
                });
            }

            // 2. Parse the BDB XML document (local BrownDriverBriggs.xml / bdb.xml or cached/CDN) and merge/index every <entry>
            const xmlDoc = await getBdbXmlDoc(true);
            if (xmlDoc) {
                const xmlEntries = Array.from(xmlDoc.getElementsByTagName('entry'));
                xmlEntries.forEach(entryNode => {
                    const bdbId = (entryNode.getAttribute('id') || '').trim();
                    const entryType = (entryNode.getAttribute('type') || '').trim();
                    const parentSec = entryNode.parentElement;
                    const sectionId = (parentSec && (parentSec.localName === 'section' || parentSec.nodeName === 'section'))
                        ? (parentSec.getAttribute('id') || '').trim()
                        : (bdbId.split('.').slice(0, 2).join('.'));

                    const wNodes = Array.from(entryNode.getElementsByTagName('w'));
                    let headword = '';
                    const crossRefs = [];
                    wNodes.forEach(w => {
                        const src = (w.getAttribute('src') || '').trim();
                        if (src) {
                            crossRefs.push(src);
                        } else if (!headword) {
                            headword = (w.textContent || '').trim();
                        }
                    });
                    if (!headword && wNodes.length > 0) {
                        headword = (wNodes[0].textContent || '').trim();
                    }

                    const posNodes = Array.from(entryNode.getElementsByTagName('pos'));
                    const posStr = posNodes.map(p => (p.textContent || '').trim()).filter(Boolean).join(', ');

                    const defNodes = Array.from(entryNode.getElementsByTagName('def'));
                    const defsStr = defNodes.map(d => (d.textContent || '').trim()).filter(Boolean).join(', ');

                    const bdbHtml = formatBdbXmlNodeToHtml(entryNode);
                    const bdbPlain = (entryNode.textContent || '').replace(/\s+/g, ' ').trim();

                    const pointed = normalizeHebrewPointed(headword);
                    const cons = normalizeHebrewConsonants(headword);

                    // Match to Strong's Hebrew entry if possible
                    let matchedStrongObj = null;
                    if (pointed && strongsByPointed[pointed] && strongsByPointed[pointed].length > 0) {
                        matchedStrongObj = strongsByPointed[pointed].find(s => !s.bdbId) || strongsByPointed[pointed][0];
                    } else if (cons && strongsByCons[cons] && strongsByCons[cons].length > 0) {
                        matchedStrongObj = strongsByCons[cons].find(s => !s.bdbId) || strongsByCons[cons][0];
                    }

                    if (matchedStrongObj && !matchedStrongObj.bdbId) {
                        matchedStrongObj.bdbId = bdbId;
                        matchedStrongObj.sectionId = sectionId;
                        matchedStrongObj.entryType = entryType;
                        matchedStrongObj.pos = posStr;
                        matchedStrongObj.bdbDefsText = defsStr;
                        matchedStrongObj.bdbHtml = bdbHtml;
                        matchedStrongObj.bdbPlainText = bdbPlain;
                        matchedStrongObj.bdbCrossRefs = crossRefs;
                        if (defsStr) {
                            matchedStrongObj.definition = `BDB Glosses: ${defsStr}\n` + matchedStrongObj.definition;
                        }
                        matchedStrongObj.searchDefLower = (matchedStrongObj.definition + ' ' + defsStr).toLowerCase();
                        if (bdbId) byBdbId[bdbId.toLowerCase()] = matchedStrongObj;
                        if (sectionId) {
                            if (!bySectionId[sectionId]) bySectionId[sectionId] = [];
                            bySectionId[sectionId].push(matchedStrongObj);
                        }
                    } else {
                        const standaloneObj = {
                            key: bdbId || ('BDB_' + entries.length),
                            strongs: matchedStrongObj ? matchedStrongObj.strongs : '',
                            bdbId,
                            sectionId,
                            entryType,
                            pos: posStr,
                            lemma: headword,
                            pointedLemma: pointed,
                            consLemma: cons,
                            translit: matchedStrongObj ? matchedStrongObj.translit : '',
                            bdbDefsText: defsStr,
                            strongsDef: defsStr || (matchedStrongObj ? matchedStrongObj.strongsDef : ''),
                            kjvDef: matchedStrongObj ? matchedStrongObj.kjvDef : '',
                            derivation: matchedStrongObj ? matchedStrongObj.derivation : '',
                            bdbHtml,
                            bdbPlainText: bdbPlain,
                            bdbCrossRefs: crossRefs,
                            definition: matchedStrongObj ? matchedStrongObj.definition : (defsStr ? `BDB Glosses: ${defsStr}` : ''),
                            searchDefLower: ((defsStr || '') + ' ' + (matchedStrongObj ? matchedStrongObj.definition : '')).toLowerCase()
                        };
                        entries.push(standaloneObj);
                        if (bdbId) byBdbId[bdbId.toLowerCase()] = standaloneObj;
                        if (sectionId) {
                            if (!bySectionId[sectionId]) bySectionId[sectionId] = [];
                            bySectionId[sectionId].push(standaloneObj);
                        }
                    }
                });
            }

            scriptureDataCache.bdbEntries = entries;
            scriptureDataCache.bdbByStrong = byStrong;
            scriptureDataCache.bdbByBdbId = byBdbId;
            scriptureDataCache.bdbBySection = bySectionId;
            return entries;
        }

        async function fetchExtendedBdbArticle(strongsOrHeb, targetElementId) {
            const el = document.getElementById(targetElementId);
            if (!el || !strongsOrHeb) return;

            const cacheKey = 'BDB_' + strongsOrHeb;
            if (scriptureDataCache.bdbtCache[cacheKey]) {
                el.innerHTML = linkifyHebrewStrongsInHTML(scriptureDataCache.bdbtCache[cacheKey]);
                el.classList.remove('hidden');
                return;
            }

            try {
                const res = await fetch(`https://bolls.life/dictionary-definition/BDBT/${encodeURIComponent(strongsOrHeb)}/?extended=true`);
                if (!res.ok) return;
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0 && data[0].definition) {
                    const cleanHTML = `<div class="mt-3.5 pt-3.5 border-t border-teal-100 dark:border-zinc-700 text-sm leading-relaxed text-gray-700 dark:text-gray-300"><div class="font-bold text-teal-700 dark:text-teal-300 mb-1.5 uppercase tracking-wider text-xs flex items-center space-x-1.5"><i class="fa-solid fa-scroll text-[11px]"></i><span>Unabridged Brown-Driver-Briggs (BDB) Entry:</span></div>${data[0].definition}</div>`;
                    scriptureDataCache.bdbtCache[cacheKey] = cleanHTML;
                    const currentEl = document.getElementById(targetElementId);
                    if (currentEl) {
                        currentEl.innerHTML = linkifyHebrewStrongsInHTML(cleanHTML);
                        currentEl.classList.remove('hidden');
                    }
                }
            } catch (e) {}
        }

        async function getWlcTokensForSingleVerse(bookNum, chapter, verseNum) {
            const vKey = `${bookNum}_${chapter}_${verseNum}`;
            if (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey)) {
                return scriptureDataCache.wlcVerseTokensMap.get(vKey);
            }
            await fetchHebrewBookVerses(bookNum);
            if (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey)) {
                return scriptureDataCache.wlcVerseTokensMap.get(vKey);
            }
            if (editor) {
                const matchingBlocks = Array.from(editor.querySelectorAll(`div[data-book-num="${bookNum}"][data-chapter-num="${chapter}"][data-verse-num="${verseNum}"]`));
                const hebRegex = /[\u0590-\u05FF]+/g;
                const fallbackTokens = [];
                matchingBlocks.forEach(b => {
                    const matches = (b.textContent || '').match(hebRegex);
                    if (matches) {
                        matches.forEach(w => fallbackTokens.push({ surface: w, strongs: '' }));
                    }
                });
                if (fallbackTokens.length > 0) return fallbackTokens;
            }
            return [];
        }

        async function renderBdbVerseHebrewBridge(clauseBlock) {
            const bar = document.getElementById('bdbVerseHebrewBar');
            const chipsContainer = document.getElementById('bdbVerseHebrewChips');
            const titleEl = document.getElementById('bdbVerseBridgeTitle');
            if (!bar || !chipsContainer) return;

            const searchInput = document.getElementById('bdbSearchInput');
            const hasSelectedWord = searchInput && searchInput.value.trim().length > 0;
            if (hasSelectedWord) {
                bar.classList.add('hidden');
                return;
            }

            const refInfo = parseCurrentRefRange(clauseBlock);
            const verseNum = (clauseBlock && clauseBlock.dataset.verseNum) ? parseInt(clauseBlock.dataset.verseNum, 10) : refInfo.startVerse;
            const bookObj = bibleBooksList.find(b => b.num === refInfo.book);

            if (!bookObj || refInfo.book > 39) {
                bar.classList.add('hidden');
                return;
            }

            const tokens = await getWlcTokensForSingleVerse(refInfo.book, refInfo.chapter, verseNum);
            if (!tokens || tokens.length === 0) {
                bar.classList.add('hidden');
                return;
            }

            bar.classList.remove('hidden');
            titleEl.innerHTML = `<i class="fa-solid fa-link mr-1"></i>WLC Hebrew Words in ${bookObj.name} ${refInfo.chapter}:${verseNum} (Click any Hebrew word for BDB):`;
            chipsContainer.innerHTML = '';

            tokens.forEach(tok => {
                if (!tok.surface) return;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'px-2.5 py-1 bg-white dark:bg-zinc-800 hover:bg-teal-600 hover:text-white dark:hover:bg-teal-600 text-gray-800 dark:text-gray-100 rounded-md border border-teal-200 dark:border-zinc-700 text-sm font-serif font-bold transition shadow-sm cursor-pointer';
                btn.textContent = tok.surface;
                btn.title = tok.strongs ? `Strong's: ${tok.strongs}` : 'Click to look up in BDB';
                btn.onclick = () => {
                    const q = tok.strongs || tok.surface;
                    document.getElementById('bdbSearchInput').value = q;
                    executeBdbSearch();
                };
                chipsContainer.appendChild(btn);
            });
        }

        async function openBdbModal(initialQuery = '', clauseBlock = null) {
            const modal = document.getElementById('bdbModal');
            const searchInput = document.getElementById('bdbSearchInput');
            activeBdbClauseBlock = clauseBlock || lastSelectedBlock || rightClickedBlock || activeNoteBlock;

            let effectiveQuery = (initialQuery !== undefined && initialQuery !== null) ? String(initialQuery).trim() : '';
            if (!effectiveQuery && typeof isWordHoverPinned !== 'undefined' && isWordHoverPinned && lastStudiedWordContext && lastStudiedWordContext.isOt) {
                effectiveQuery = lastStudiedWordContext.strongs || lastStudiedWordContext.lemma || lastStudiedWordContext.surface || '';
            }

            if (modal) {
                modal.classList.remove('lf-docked-modal-host');
                if (modal.parentElement !== document.body) document.body.appendChild(modal);
                modal.style.setProperty('z-index', '2147483490', 'important');
                modal.classList.remove('hidden');
            }
            if (searchInput && (effectiveQuery || initialQuery !== undefined)) {
                searchInput.value = effectiveQuery;
            }

            await renderBdbVerseHebrewBridge(activeBdbClauseBlock);
            await executeBdbSearch();
            const resEl = document.getElementById('bdbResultsContainer');
            if (resEl) resEl.scrollTop = 0;
        }

        function closeBdbModal() {
            const modal = document.getElementById('bdbModal');
            if (modal) modal.classList.add('hidden');
        }

        function buildRelatedWordsForBdbEntry(primaryEntry, scoredResults, entries) {
            if (!primaryEntry) return [];
            const byStrong = scriptureDataCache.bdbByStrong || {};
            const byBdbId = scriptureDataCache.bdbByBdbId || {};
            const bySection = scriptureDataCache.bdbBySection || {};
            const seenKeys = new Set([primaryEntry.key, primaryEntry.strongs, primaryEntry.bdbId].filter(Boolean));
            const relatedList = [];

            const addRelated = (entryObj, relationLabel) => {
                if (!entryObj) return;
                const uniqueKey = entryObj.bdbId || entryObj.strongs || entryObj.key;
                if (!uniqueKey || seenKeys.has(uniqueKey)) return;
                seenKeys.add(uniqueKey);
                if (entryObj.strongs) seenKeys.add(entryObj.strongs);
                if (entryObj.bdbId) seenKeys.add(entryObj.bdbId);
                relatedList.push({
                    entry: entryObj,
                    relationLabel
                });
            };

            // 1. BDB Cross-References (<w src="a.ae.aa">)
            if (Array.isArray(primaryEntry.bdbCrossRefs)) {
                primaryEntry.bdbCrossRefs.forEach(refId => {
                    const target = byBdbId[refId.toLowerCase()];
                    if (target) {
                        addRelated(target, `BDB Cross-Ref (${refId})`);
                    }
                });
            }

            // 2. Sibling entries in the same BDB Root <section id="a.ab">
            if (primaryEntry.sectionId && bySection[primaryEntry.sectionId]) {
                bySection[primaryEntry.sectionId].forEach(sib => {
                    const label = sib.entryType === 'root' ? 'BDB Section Root' : 'Same BDB Root Section';
                    addRelated(sib, label);
                });
            }

            // 3. Strong's Hebrew numbers referenced in derivation / definition
            const refRegex = /\b[Hh]0*(\d{1,4})\b/g;
            let match;
            while ((match = refRegex.exec(primaryEntry.definition || '')) !== null) {
                const refCode = 'H' + match[1];
                if (byStrong[refCode]) {
                    addRelated(byStrong[refCode], 'Strong\'s Root / Derivation');
                }
            }

            // 4. Derivatives referencing this word's Strong's number
            if (primaryEntry.strongs) {
                const digits = primaryEntry.strongs.replace(/^[Hh]0*/, '');
                if (digits) {
                    const derivRegex = new RegExp(`\\b[Hh]0*${digits}\\b`);
                    entries.forEach(e => {
                        if (relatedList.length < 30 && e.derivation && derivRegex.test(e.derivation)) {
                            addRelated(e, 'Cognate / Derivative');
                        }
                    });
                }
            }

            // 5. Additional search matches / synonyms
            if (Array.isArray(scoredResults)) {
                scoredResults.slice(1, 22).forEach(item => {
                    addRelated(item.entry, 'Related Meaning / Synonym');
                });
            }

            return relatedList;
        }

        function switchBdbTab(tabName) {
            currentBdbTab = (tabName === 'related') ? 'related' : 'entry';
            const entryBtn = document.getElementById('bdbTabEntryBtn');
            const relatedBtn = document.getElementById('bdbTabRelatedBtn');
            const entryPanel = document.getElementById('bdbEntryTabPanel');
            const relatedPanel = document.getElementById('bdbRelatedTabPanel');

            if (entryBtn && relatedBtn) {
                if (currentBdbTab === 'entry') {
                    entryBtn.className = 'px-3.5 py-1.5 text-xs font-bold rounded-md transition bg-teal-600 text-white shadow-sm flex items-center space-x-1.5 cursor-pointer';
                    relatedBtn.className = 'px-3.5 py-1.5 text-xs font-semibold rounded-md transition text-gray-700 dark:text-gray-300 hover:text-teal-600 dark:hover:text-teal-300 flex items-center space-x-1.5 cursor-pointer';
                } else {
                    relatedBtn.className = 'px-3.5 py-1.5 text-xs font-bold rounded-md transition bg-teal-600 text-white shadow-sm flex items-center space-x-1.5 cursor-pointer';
                    entryBtn.className = 'px-3.5 py-1.5 text-xs font-semibold rounded-md transition text-gray-700 dark:text-gray-300 hover:text-teal-600 dark:hover:text-teal-300 flex items-center space-x-1.5 cursor-pointer';
                }
            }

            if (entryPanel && relatedPanel) {
                entryPanel.classList.toggle('hidden', currentBdbTab !== 'entry');
                relatedPanel.classList.toggle('hidden', currentBdbTab !== 'related');
            }

            updateBdbBackButtonUI();
        }

        function updateBdbBackButtonUI() {
            const backBtn = document.getElementById('bdbBackBtn');
            const backLabel = document.getElementById('bdbBackBtnLabel');
            if (!backBtn || !backLabel) return;

            if (bdbHistoryStack.length > 0) {
                const prev = bdbHistoryStack[bdbHistoryStack.length - 1];
                const codeLabel = prev.entry.strongs || prev.entry.bdbId || '';
                const prevTitle = prev && prev.entry ? `${prev.entry.lemma || ''} ${codeLabel ? '(' + codeLabel + ')' : ''}` : 'Previous Word';
                backLabel.textContent = `Back to ${prevTitle.trim()}`;
                backBtn.classList.remove('hidden');
            } else if (currentBdbTab === 'related' && currentBdbState && currentBdbState.entry) {
                backLabel.textContent = `Back to ${currentBdbState.entry.lemma || currentBdbState.entry.strongs || currentBdbState.entry.bdbId}`;
                backBtn.classList.remove('hidden');
            } else {
                backBtn.classList.add('hidden');
            }
        }

        async function openRelatedBdbEntry(codeOrBdbId) {
            if (!codeOrBdbId) return;
            const entries = await getBdbEntries();
            const byStrong = scriptureDataCache.bdbByStrong || {};
            const byBdbId = scriptureDataCache.bdbByBdbId || {};

            const raw = String(codeOrBdbId).trim();
            let targetEntry = null;
            if (/^[Hh]0*\d+$/.test(raw)) {
                const normCode = 'H' + raw.replace(/^[Hh]0*/, '').toUpperCase();
                targetEntry = byStrong[normCode];
            } else {
                targetEntry = byBdbId[raw.toLowerCase()] || byStrong[raw.toUpperCase()];
            }
            if (!targetEntry) return;

            if (currentBdbState && currentBdbState.entry && currentBdbState.entry.key !== targetEntry.key) {
                bdbHistoryStack.push({
                    ...currentBdbState
                });
            }

            const relatedWords = buildRelatedWordsForBdbEntry(targetEntry, [], entries);
            currentBdbState = {
                entry: targetEntry,
                relatedWords,
                highlightTerms: [],
                queryRaw: raw
            };

            currentBdbTab = 'entry';
            renderCurrentBdbView();
        }

        function goBackBdbWord() {
            if (currentBdbTab === 'related' && bdbHistoryStack.length === 0) {
                switchBdbTab('entry');
                return;
            }
            if (bdbHistoryStack.length > 0) {
                const prevState = bdbHistoryStack.pop();
                currentBdbState = prevState;
                currentBdbTab = 'entry';
                renderCurrentBdbView();
            }
        }

        function renderCurrentBdbView() {
            const container = document.getElementById('bdbResultsContainer');
            const navBar = document.getElementById('bdbNavTabsBar');
            const countBadge = document.getElementById('bdbRelatedCountBadge');
            const summaryEl = document.getElementById('bdbActiveWordSummary');

            if (!container || !currentBdbState || !currentBdbState.entry) return;

            const { entry, inCurrentVerse, verseNum, relatedWords, highlightTerms } = currentBdbState;

            if (navBar) navBar.classList.remove('hidden');
            if (countBadge) countBadge.textContent = String(relatedWords.length);
            if (summaryEl) {
                const idBadge = entry.strongs || entry.bdbId || '';
                summaryEl.innerHTML = `<span class="font-serif font-bold text-base" dir="rtl">${entry.lemma || ''}</span> ${idBadge ? `<span class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">${idBadge}</span>` : ''}`;
            }

            container.innerHTML = '';

            // 1. Selected Word Full Entry Tab Panel
            const entryPanel = document.createElement('div');
            entryPanel.id = 'bdbEntryTabPanel';
            entryPanel.className = currentBdbTab === 'entry' ? 'space-y-3' : 'space-y-3 hidden';

            if (bdbHistoryStack.length > 0) {
                const prev = bdbHistoryStack[bdbHistoryStack.length - 1];
                const prevCode = prev.entry.strongs || prev.entry.bdbId || '';
                const backBanner = document.createElement('div');
                backBanner.className = 'flex items-center justify-between px-4 py-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs';
                backBanner.innerHTML = `
                    <button type="button" onclick="goBackBdbWord()" class="font-bold text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-white flex items-center space-x-2 transition cursor-pointer">
                        <i class="fa-solid fa-arrow-left"></i>
                        <span>Back to ${prev.entry.lemma || ''} ${prevCode ? '(' + prevCode + ')' : ''}</span>
                    </button>
                    <span class="text-gray-500 dark:text-gray-400 italic">Viewing related BDB entry ${entry.strongs || entry.bdbId}</span>
                `;
                entryPanel.appendChild(backBanner);
            }

            const card = document.createElement('div');
            card.className = 'p-5 rounded-xl border border-teal-400 dark:border-teal-500 ring-1 ring-teal-400/40 transition bg-white dark:bg-zinc-800/95 shadow-sm';

            const strongBadgeHTML = entry.strongs ? `<span class="px-2.5 py-0.5 text-xs font-mono font-bold rounded bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">${entry.strongs}</span>` : '';
            const bdbIdBadgeHTML = entry.bdbId ? `<span class="px-2 py-0.5 text-xs font-mono font-semibold rounded bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800" title="BDB XML Entry ID">BDB ${entry.bdbId}</span>` : '';
            const rootTypeBadgeHTML = entry.entryType === 'root' ? `<span class="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">Root Entry</span>` : '';
            const posBadgeHTML = entry.pos ? `<span class="px-2 py-0.5 text-xs font-mono italic rounded bg-gray-100 dark:bg-zinc-700 text-gray-700 dark:text-gray-300" title="Part of Speech (e.g. n.m. = masculine noun, v. = verb, n.pr.loc. = proper noun of location)">${escapeHtmlText(entry.pos)}</span>` : '';
            const inVerseBadgeHTML = inCurrentVerse ? `<span class="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"><i class="fa-solid fa-check mr-1"></i>Used in This Verse (v${verseNum || 1})</span>` : '';
            const lemmaHTML = entry.lemma ? `<span class="text-2xl font-serif font-bold text-gray-900 dark:text-white" dir="rtl">${entry.lemma}</span>` : '';
            const translitHTML = entry.translit ? `<span class="text-sm italic text-gray-500 dark:text-gray-400">(${entry.translit})</span>` : '';

            let bdbXmlSectionHTML = '';
            if (entry.bdbHtml) {
                bdbXmlSectionHTML = `
                    <div class="mb-3.5 pb-3.5 border-b border-gray-100 dark:border-zinc-700/70">
                        <div class="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400 mb-1.5 flex items-center space-x-1.5">
                            <i class="fa-solid fa-book-journal-whills text-[10px]"></i>
                            <span>Brown-Driver-Briggs (BDB) XML Entry:</span>
                        </div>
                        <div class="text-sm leading-relaxed text-gray-800 dark:text-gray-100 font-sans">${entry.bdbHtml}</div>
                    </div>
                `;
            }

            let formattedDef = entry.definition || '';
            if (highlightTerms && highlightTerms.length > 0) {
                const pattern = highlightTerms.filter(t => t.length >= 3).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
                if (pattern) {
                    formattedDef = formattedDef.replace(new RegExp(`(\\b(?:${pattern})\\b)`, 'gi'), '<mark class="hl-yellow">$1</mark>');
                }
            }
            formattedDef = linkifyHebrewStrongsInText(formattedDef);

            const extId = 'bdbExt_selected';
            card.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-gray-100 dark:border-zinc-700/70">
                    <div class="flex items-center flex-wrap gap-2">
                        ${lemmaHTML}
                        ${translitHTML}
                        ${posBadgeHTML}
                        ${strongBadgeHTML}
                        ${bdbIdBadgeHTML}
                        ${rootTypeBadgeHTML}
                        ${inVerseBadgeHTML}
                    </div>
                    <div class="flex items-center space-x-2">
                        <button type="button" onclick="switchBdbTab('related')" class="px-2.5 py-1 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-600 hover:text-white text-teal-700 dark:text-teal-300 text-xs font-semibold rounded-md border border-teal-200 dark:border-teal-800 transition flex items-center space-x-1 cursor-pointer">
                            <i class="fa-solid fa-diagram-project text-[10px]"></i>
                            <span>Related Words (${relatedWords.length})</span>
                        </button>
                        <button type="button" id="addBdbNoteBtn_selected" class="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-600 hover:text-white text-indigo-600 dark:text-indigo-300 text-xs font-semibold rounded-md border border-indigo-200 dark:border-indigo-800 transition flex items-center space-x-1 cursor-pointer">
                            <i class="fa-solid fa-plus text-[10px]"></i>
                            <span>Add to Clause Notes</span>
                        </button>
                    </div>
                </div>
                ${buildPlainEnglishLexiconBanner(entry, true)}
                ${humanizeLexiconAbbreviations(bdbXmlSectionHTML)}
                <div class="text-sm leading-relaxed text-gray-700 dark:text-gray-200 font-sans whitespace-pre-line">${humanizeLexiconAbbreviations(formattedDef)}</div>
                <div id="${extId}" class="hidden"></div>
            `;

            entryPanel.appendChild(card);
            container.appendChild(entryPanel);

            if (!entry.bdbHtml && entry.strongs) {
                fetchExtendedBdbArticle(entry.strongs, extId);
            }

            const addBtn = document.getElementById('addBdbNoteBtn_selected');
            if (addBtn) {
                addBtn.onclick = () => insertBdbEntryIntoClauseNotes(entry, extId, addBtn);
            }

            // 2. Related Words Tab Panel
            const relatedPanel = document.createElement('div');
            relatedPanel.id = 'bdbRelatedTabPanel';
            relatedPanel.className = currentBdbTab === 'related' ? 'space-y-3' : 'space-y-3 hidden';

            const relHeader = document.createElement('div');
            relHeader.className = 'flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-teal-50/80 dark:bg-zinc-800 border border-teal-200 dark:border-zinc-700 text-xs';
            relHeader.innerHTML = `
                <div class="flex items-center space-x-2">
                    <button type="button" onclick="switchBdbTab('entry')" class="px-2.5 py-1 bg-white dark:bg-zinc-900 hover:bg-teal-600 hover:text-white text-teal-700 dark:text-teal-300 font-bold rounded-md border border-teal-200 dark:border-teal-700 transition flex items-center space-x-1.5 shadow-sm cursor-pointer">
                        <i class="fa-solid fa-arrow-left"></i>
                        <span>Back to ${entry.lemma || entry.strongs || entry.bdbId}</span>
                    </button>
                    <span class="font-semibold text-gray-700 dark:text-gray-200">Related Words for <strong dir="rtl">${entry.lemma || ''}</strong> <strong>(${entry.strongs || entry.bdbId})</strong></span>
                </div>
                <span class="text-gray-500 dark:text-gray-400 italic">Click any Strong's # or BDB ID below to open its full entry</span>
            `;
            relatedPanel.appendChild(relHeader);

            if (relatedWords.length === 0) {
                const emptyRel = document.createElement('div');
                emptyRel.className = 'p-6 text-center text-gray-500 dark:text-gray-400 text-sm bg-white dark:bg-zinc-800/60 rounded-xl border border-gray-200 dark:border-zinc-700';
                emptyRel.textContent = `No additional related words found for ${entry.lemma || entry.strongs || entry.bdbId}.`;
                relatedPanel.appendChild(emptyRel);
            } else {
                relatedWords.forEach(({ entry: relEntry, relationLabel }) => {
                    const relCard = document.createElement('div');
                    relCard.className = 'p-3.5 rounded-xl border border-gray-200 dark:border-zinc-700 hover:border-teal-400 dark:hover:border-teal-500 transition bg-white dark:bg-zinc-800/90 flex flex-col gap-1.5 shadow-sm';

                    const navTarget = relEntry.strongs || relEntry.bdbId;
                    const primaryCodeBadge = relEntry.strongs ? relEntry.strongs : `BDB ${relEntry.bdbId}`;
                    const secondaryBdbBadge = (relEntry.strongs && relEntry.bdbId)
                        ? `<button type="button" onclick="openRelatedBdbEntry('${relEntry.bdbId}')" class="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-500 hover:text-white transition cursor-pointer">BDB ${relEntry.bdbId}</button>`
                        : '';
                    const relTypeBadge = relationLabel ? `<span class="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-gray-100 dark:bg-zinc-700 text-gray-600 dark:text-gray-300">${relationLabel}</span>` : '';
                    const summaryText = linkifyHebrewStrongsInText(relEntry.strongsDef || relEntry.kjvDef || (relEntry.bdbPlainText ? relEntry.bdbPlainText.slice(0, 180) : '') || '');

                    relCard.innerHTML = `
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center flex-wrap gap-2">
                                <button type="button" onclick="openRelatedBdbEntry('${navTarget}')" class="px-2.5 py-1 text-xs font-mono font-bold rounded-md bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition flex items-center space-x-1.5 cursor-pointer" title="Click to open full entry for ${primaryCodeBadge}">
                                    <span>${primaryCodeBadge}</span>
                                    <i class="fa-solid fa-arrow-right text-[10px]"></i>
                                </button>
                                ${secondaryBdbBadge}
                                <button type="button" onclick="openRelatedBdbEntry('${navTarget}')" class="text-lg font-serif font-bold text-gray-900 dark:text-white hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer" dir="rtl">
                                    ${relEntry.lemma || ''}
                                </button>
                                ${relEntry.translit ? `<span class="text-xs italic text-gray-500 dark:text-gray-400">(${relEntry.translit})</span>` : ''}
                                ${relTypeBadge}
                            </div>
                            <button type="button" onclick="openRelatedBdbEntry('${navTarget}')" class="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline flex items-center space-x-1 cursor-pointer">
                                <span>View Full Entry</span>
                                <i class="fa-solid fa-chevron-right text-[10px]"></i>
                            </button>
                        </div>
                        <div class="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">${summaryText}</div>
                    `;
                    relatedPanel.appendChild(relCard);
                });
            }

            container.appendChild(relatedPanel);
            switchBdbTab(currentBdbTab);
        }

      async function executeBdbSearch() {
            await renderBdbVerseHebrewBridge(activeBdbClauseBlock);
            const container = document.getElementById('bdbResultsContainer');
            const navBar = document.getElementById('bdbNavTabsBar');
            const queryRaw = (document.getElementById('bdbSearchInput').value || '').trim();
            const entries = await getBdbEntries();

            if (!entries || !entries.length) {
                if (navBar) navBar.classList.add('hidden');
                container.innerHTML = `<div class="p-6 text-center text-gray-500 text-xs">Loading Hebrew Lexicon... please check your connection or click "Load Local BDB XML" above.</div>`;
                return;
            }

            if (!queryRaw) {
                if (navBar) navBar.classList.add('hidden');
                container.innerHTML = `<div class="p-6 text-center text-gray-400 text-xs italic">Highlight any word in your workspace and click "BDB" or "Gesenius", click any Hebrew word chip from the verse bar above, or type a word in the search box.</div>`;
                return;
            }

            const hebrewRegex = /[\u0590-\u05FF]/;
            const strongQueryMatch = queryRaw.match(/^[Hh]0*(\d{1,4}[a-z]?)$/);
            const bdbIdMatch = queryRaw.match(/^[a-z]\.[a-z]{1,3}\.[a-z]{1,3}$/i);

            // Check active Old Testament verse tokens for contextual verse boost & positional alignment
            const activeVerseConsLemmas = new Set();
            const activeVerseStrongs = new Set();
            let verseTokens = [];
            const refInfo = parseCurrentRefRange(activeBdbClauseBlock);
            const verseNum = (activeBdbClauseBlock && activeBdbClauseBlock.dataset.verseNum) ? parseInt(activeBdbClauseBlock.dataset.verseNum, 10) : refInfo.startVerse;
            if (refInfo.book >= 1 && refInfo.book <= 39) {
                verseTokens = await getWlcTokensForSingleVerse(refInfo.book, refInfo.chapter, verseNum);
                verseTokens.forEach(t => {
                    const resolved = resolveHebrewSurfaceWord(t.surface || '', t.strongs || '');
                    if (resolved && resolved.strongs) {
                        t.strongs = resolved.strongs;
                        activeVerseStrongs.add(resolved.strongs.toUpperCase());
                    }
                    if (t.surface) {
                        const c = normalizeHebrewConsonants(t.surface);
                        if (c) activeVerseConsLemmas.add(c);
                    }
                    if (t.strongs) activeVerseStrongs.add(t.strongs.toUpperCase());
                });
            }

            let scoredResults = [];
            let highlightTerms = [queryRaw];

            // 1. BDB Entry ID Search (e.g. a.ab.ac)
            if (bdbIdMatch) {
                const targetId = queryRaw.toLowerCase();
                entries.forEach(e => {
                    if (e.bdbId && e.bdbId.toLowerCase() === targetId) {
                        scoredResults.push({ entry: e, score: 2500, inCurrentVerse: false });
                    }
                });
            }
            // 2. Strong's Hebrew Number Search (e.g. H24 or H8414)
            else if (strongQueryMatch) {
                const targetStrong = 'H' + strongQueryMatch[1].toUpperCase();
                entries.forEach(e => {
                    if (e.strongs && e.strongs.toUpperCase() === targetStrong) {
                        const inVerse = activeVerseStrongs.has(targetStrong);
                        scoredResults.push({ entry: e, score: 2200 + (e.bdbHtml ? 200 : 0) + (inVerse ? 1000 : 0), inCurrentVerse: inVerse });
                    }
                });
            }
            // 3. Hebrew Word Search (Pointed or Unpointed)
            else if (hebrewRegex.test(queryRaw)) {
                const normPointed = normalizeHebrewPointed(queryRaw);
                const normCons = normalizeHebrewConsonants(queryRaw);
                const resolvedHeb = resolveHebrewSurfaceWord(queryRaw, '');
                const resolvedStrong = resolvedHeb && resolvedHeb.strongs ? resolvedHeb.strongs.toUpperCase() : '';

                entries.forEach(e => {
                    if (!e.consLemma) return;
                    let score = 0;
                    if (resolvedStrong && e.strongs === resolvedStrong) {
                        score = 2100;
                    } else if (e.lemma === queryRaw) {
                        score = 1800;
                    } else if (normPointed && e.pointedLemma === normPointed) {
                        score = 1600;
                    } else if (normCons && e.consLemma === normCons) {
                        score = 1350;
                    } else if (normCons.length >= 2 && (e.consLemma.startsWith(normCons) || normCons.startsWith(e.consLemma))) {
                        score = 750;
                    }
                    if (score > 0) {
                        const inVerse = (e.strongs && activeVerseStrongs.has(e.strongs)) || (e.consLemma && activeVerseConsLemmas.has(e.consLemma));
                        if (e.bdbHtml) score += 150;
                        if (inVerse) score += 1000;
                        scoredResults.push({ entry: e, score, inCurrentVerse: inVerse });
                    }
                });
            }
            // 4. English Word Search (Prioritizing <def> glosses, Strong's definitions, Prefix/Stem matches, and Active Verse words)
            else {
                if (/^\d{1,4}$/.test(queryRaw)) {
                    const targetStrong = 'H' + queryRaw.replace(/^0+/, '');
                    entries.forEach(e => {
                        if (e.strongs === targetStrong) {
                            scoredResults.push({ entry: e, score: 2200, inCurrentVerse: activeVerseStrongs.has(targetStrong) });
                        }
                    });
                }

                if (scoredResults.length === 0) {
                    const searchTerms = getEnglishSearchTerms(queryRaw);
                    highlightTerms = searchTerms;
                    const regexList = searchTerms.map((term, idx) => ({
                        term,
                        isPrimary: idx <= 1,
                        regex: new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'),
                        exactWordRegex: new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'),
                        infinitiveRegex: new RegExp(`\\bto\\s+${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
                    }));

                    entries.forEach(e => {
                        let score = 0;
                        const inVerse = (e.strongs && activeVerseStrongs.has(e.strongs)) ||
                                        (e.consLemma && Array.from(activeVerseConsLemmas).some(vc => vc === e.consLemma || (e.consLemma.length >= 3 && vc.includes(e.consLemma.slice(0, 2)))));

                        const coreGlossText = [e.bdbDefsText || '', e.strongsDef || '', e.kjvDef || ''].join(' ');

                        for (const item of regexList) {
                            if (item.exactWordRegex.test(coreGlossText) || (item.term.length >= 4 && item.regex.test(coreGlossText))) {
                                const isExactWord = item.exactWordRegex.test(coreGlossText);
                                let base = item.isPrimary ? (isExactWord ? 800 : 620) : (isExactWord ? 650 : 520);
                                if (e.strongsDef && item.infinitiveRegex.test(e.strongsDef)) {
                                    base += 220;
                                }
                                if (e.bdbDefsText && item.exactWordRegex.test(e.bdbDefsText)) {
                                    base += 180;
                                }
                                const firstIdx = coreGlossText.toLowerCase().indexOf(item.term);
                                const posBonus = (firstIdx >= 0 && firstIdx < 120) ? (120 - firstIdx) : 0;
                                score = Math.max(score, base + posBonus);
                            } else if (e.bdbPlainText && item.exactWordRegex.test(e.bdbPlainText)) {
                                score = Math.max(score, 160);
                            }
                        }

                        if (score > 0) {
                            if (e.bdbHtml && score >= 500) score += 80;
                            if (inVerse) score += 1400;
                            scoredResults.push({ entry: e, score, inCurrentVerse: inVerse });
                        }
                    });

                    // 5. Contextual Verse Fallback: If a modern English translation word had no direct lexical string match, align it by position to the Hebrew word in the active verse!
                    if (scoredResults.length === 0 && verseTokens.length > 0 && activeBdbClauseBlock) {
                        const blkText = (activeBdbClauseBlock.textContent || '').toLowerCase();
                        const charIdx = Math.max(0, blkText.indexOf(queryRaw.toLowerCase()));
                        const relPos = blkText.length > 1 ? (charIdx / blkText.length) : 0.5;
                        const approxTokIdx = Math.min(verseTokens.length - 1, Math.max(0, Math.round(relPos * (verseTokens.length - 1))));
                        const targetTok = verseTokens[approxTokIdx];
                        if (targetTok) {
                            const resolved = resolveHebrewSurfaceWord(targetTok.surface || '', targetTok.strongs || '');
                            const sCode = (resolved && resolved.strongs) || targetTok.strongs || '';
                            const byStrong = scriptureDataCache.bdbByStrong || {};
                            if (sCode && byStrong[sCode]) {
                                scoredResults.push({ entry: byStrong[sCode], score: 1500, inCurrentVerse: true });
                            }
                        }
                    }
                }
            }

            scoredResults.sort((a, b) => b.score - a.score);

            if (scoredResults.length === 0) {
                if (navBar) navBar.classList.add('hidden');
                container.innerHTML = `<div class="p-6 text-center text-gray-500 dark:text-gray-400 text-sm">No matching Hebrew entries found for <strong>"${escapeHtmlText(queryRaw)}"</strong>. Click any Hebrew word from the verse bar above to view its entry directly!</div>`;
                return;
            }

            const primaryResult = scoredResults[0];
            const relatedWords = buildRelatedWordsForBdbEntry(primaryResult.entry, scoredResults, entries);

            bdbHistoryStack = [];
            currentBdbTab = 'entry';
            currentBdbState = {
                entry: primaryResult.entry,
                inCurrentVerse: primaryResult.inCurrentVerse,
                verseNum,
                relatedWords,
                highlightTerms: (!hebrewRegex.test(queryRaw) && !strongQueryMatch && !bdbIdMatch) ? highlightTerms : [],
                queryRaw
            };

            renderCurrentBdbView();
            if (typeof activeHebrewLexiconSource !== 'undefined' && activeHebrewLexiconSource === 'gesenius') {
                renderGeseniusArticleIntoTarget(primaryResult.entry, 'bdbExt_selected');
            }
        }

        function insertBdbEntryIntoClauseNotes(entry, extId, btnEl) {
            const preferredBlock = activeBdbClauseBlock || activeThayersClauseBlock || activeNoteBlock || rightClickedBlock || lastSelectedBlock;
            const extEl = document.getElementById(extId);
            const extHTML = (extEl && !extEl.classList.contains('hidden')) ? `<div style="margin-top:6px;">${extEl.innerHTML}</div>` : '';
            const bdbBodyHTML = entry.bdbHtml ? `<div style="margin-bottom:6px;">${entry.bdbHtml}</div>` : '';
            const codeTag = [entry.strongs, entry.bdbId ? `BDB ${entry.bdbId}` : ''].filter(Boolean).join(' • ');
            const headerLabel = [entry.lemma, entry.translit ? `(${entry.translit})` : '', codeTag ? `[${codeTag}]` : ''].filter(Boolean).join(' ');
            const snippet = `<div style="margin: 8px 0; padding: 8px 10px; border-left: 3px solid #0d9488; background: rgba(13, 148, 136, 0.06); border-radius: 4px;"><strong>BDB Hebrew Lexicon — ${headerLabel}:</strong><br>${bdbBodyHTML}${entry.definition.replace(/\n/g, '<br>')}${extHTML}</div>`;

            const addedTo = addNoteToPassageClauseNotes(snippet, {
                preferredBlock,
                openDrawer: true,
                sourceLabel: 'BDB Hebrew Lexicon'
            });
            if (!addedTo) return;

            if (btnEl) {
                const origHTML = btnEl.innerHTML;
                btnEl.innerHTML = `<i class="fa-solid fa-check text-[10px]"></i><span>Added to Clause Notes!</span>`;
                setTimeout(() => { btnEl.innerHTML = origHTML; }, 1400);
            }
        }

        function lookupSelectedWordInBdb() {
            const currentSel = window.getSelection() ? window.getSelection().toString().trim() : '';
            const selText = currentSel || lastSelectedText || '';
            const cleanWord = selText.replace(/^[^\w\u0590-\u05FF]+|[^\w\u0590-\u05FF]+$/g, '');
            if (highlightToolbar) highlightToolbar.style.display = 'none';
            openBdbModal(cleanWord, lastSelectedBlock);
        }

        function ctxLookupBdb() {
            const currentSel = window.getSelection() ? window.getSelection().toString().trim() : '';
            const selText = currentSel || lastSelectedText || '';
            const cleanWord = selText.replace(/^[^\w\u0590-\u05FF]+|[^\w\u0590-\u05FF]+$/g, '');
            const block = rightClickedBlock;
            hideContextMenu();
            openBdbModal(cleanWord, block);
        }

        /* =========================================================================
           SIDE-BY-SIDE PARALLEL ORIGINAL LANGUAGE & HOVER WORD ALIGNMENT ENGINE
           ========================================================================= */

        let isParallelViewActive = false;
        let currentParallelChapKey = '';
        let lastHoveredEngKey = '';
        let greekByNormLemmaMap = null;
        let hebrewByStrongMap = null;
        let hebrewByPointedMap = null;
        let hebrewByConsMap = null;
        let parallelScrollLockUntil = 0;

        const bookShortAbbrevMap = {
            1: 'Gen.', 2: 'Ex.', 3: 'Lev.', 4: 'Num.', 5: 'Deut.', 6: 'Josh.', 7: 'Judg.', 8: 'Ruth',
            9: '1 Sam.', 10: '2 Sam.', 11: '1 Kgs.', 12: '2 Kgs.', 13: '1 Chr.', 14: '2 Chr.',
            15: 'Ezra', 16: 'Neh.', 17: 'Esth.', 18: 'Job', 19: 'Ps.', 20: 'Prov.', 21: 'Eccl.',
            22: 'Song', 23: 'Is.', 24: 'Jer.', 25: 'Lam.', 26: 'Ezek.', 27: 'Dan.', 28: 'Hos.',
            29: 'Joel', 30: 'Amos', 31: 'Obad.', 32: 'Jon.', 33: 'Mic.', 34: 'Nah.', 35: 'Hab.',
            36: 'Zeph.', 37: 'Hag.', 38: 'Zech.', 39: 'Mal.',
            40: 'Matt.', 41: 'Mark', 42: 'Luke', 43: 'John', 44: 'Acts', 45: 'Rom.', 46: '1 Cor.',
            47: '2 Cor.', 48: 'Gal.', 49: 'Eph.', 50: 'Phil.', 51: 'Col.', 52: '1 Thess.',
            53: '2 Thess.', 54: '1 Tim.', 55: '2 Tim.', 56: 'Titus', 57: 'Phlm.', 58: 'Heb.',
            59: 'Jas.', 60: '1 Pet.', 61: '2 Pet.', 62: '1 John', 63: '2 John', 64: '3 John',
            65: 'Jude', 66: 'Rev.'
        };

        // High-frequency Hebrew roots & irregular stems for instant morphological resolution
        const commonHebrewStemToStrong = {
            'שנה': 'H8141', 'שנת': 'H8141',
            'מות': 'H4191', 'מת': 'H4191',
            'מלך': 'H4428',
            'עזיהו': 'H5818', 'עזיה': 'H5818',
            'ראה': 'H7200', 'רא': 'H7200',
            'את': 'H853',
            'אדני': 'H136', 'אדן': 'H113',
            'ישב': 'H3427', 'יושב': 'H3427', 'שב': 'H3427',
            'על': 'H5921',
            'כסא': 'H3678',
            'רום': 'H7311', 'רם': 'H7311',
            'נשא': 'H5375', 'שא': 'H5375',
            'שול': 'H7757', 'שולי': 'H7757',
            'מלא': 'H4390',
            'היכל': 'H1964',
            'מעל': 'H4605',
            'לו': 'H3807',
            'שרף': 'H8314', 'שרפי': 'H8314',
            'עמד': 'H5975', 'עומד': 'H5975',
            'שש': 'H8337', 'שתי': 'H8147', 'שתים': 'H8147',
            'כנף': 'H3671', 'כנפי': 'H3671',
            'אחד': 'H259',
            'כסה': 'H3680', 'כס': 'H3680',
            'פנה': 'H6440', 'פני': 'H6440', 'פנים': 'H6440',
            'רגל': 'H7272', 'רגלי': 'H7272',
            'עוף': 'H5774',
            'קרא': 'H7121', 'קורא': 'H7121',
            'זה': 'H2088',
            'אל': 'H413',
            'אמר': 'H559', 'אומר': 'H559',
            'קדוש': 'H6918', 'קדש': 'H6918',
            'יהוה': 'H3068',
            'צבא': 'H6635',
            'כל': 'H3605',
            'ארץ': 'H776',
            'כבוד': 'H3519', 'כבד': 'H3519',
            'נוע': 'H5128', 'נע': 'H5128',
            'אמה': 'H520', 'אמות': 'H520',
            'סף': 'H5592', 'ספי': 'H5592',
            'קול': 'H6963',
            'בית': 'H1004',
            'עשן': 'H6227',
            'אוי': 'H188',
            'כי': 'H3588',
            'דמה': 'H1820', 'נדמיתי': 'H1820',
            'איש': 'H376',
            'טמא': 'H2931',
            'שפה': 'H8193', 'שפתי': 'H8193',
            'אנכי': 'H595', 'אני': 'H589',
            'תוך': 'H8432', 'בתוך': 'H8432',
            'עם': 'H5971',
            'עין': 'H5869', 'עיני': 'H5869',
            'יד': 'H3027', 'ביד': 'H3027',
            'רצפה': 'H7531',
            'לקח': 'H3947',
            'מלקחים': 'H4457',
            'מזבח': 'H4196',
            'נגע': 'H5060', 'גע': 'H5060',
            'פה': 'H6310', 'פי': 'H6310',
            'הנה': 'H2009',
            'סור': 'H5493', 'סר': 'H5493',
            'עון': 'H5771', 'עונך': 'H5771',
            'חטאת': 'H2403', 'חטאתך': 'H2403',
            'כפר': 'H3722',
            'שמע': 'H8085',
            'מי': 'H4310',
            'שלח': 'H7971',
            'הלך': 'H1980', 'ילך': 'H1980', 'לך': 'H1980',
            'הנני': 'H2005',
            'אלהים': 'H430',
            'ברא': 'H1254',
            'ראשית': 'H7225',
            'שמים': 'H8064',
            'היה': 'H1961', 'ויהי': 'H1961',
            'אור': 'H216',
            'טוב': 'H2896',
            'יום': 'H3117',
            'לילה': 'H3915',
            'מים': 'H4325',
            'אדם': 'H120',
            'בן': 'H1121',
            'בת': 'H1323',
            'אב': 'H1',
            'אם': 'H517',
            'אח': 'H251',
            'לב': 'H3820', 'לבב': 'H3824',
            'נפש': 'H5315',
            'רוח': 'H7307',
            'דבר': 'H1697',
            'תורה': 'H8451',
            'ברית': 'H1285',
            'חסד': 'H2617',
            'שלום': 'H7965',
            'נתן': 'H5414', 'תן': 'H5414',
            'עשה': 'H6213', 'עש': 'H6213',
            'בוא': 'H935', 'בא': 'H935',
            'יצא': 'H3318', 'צא': 'H3318',
            'שוב': 'H7725',
            'קום': 'H6965', 'קם': 'H6965',
            'ירד': 'H3381', 'רד': 'H3381',
            'עלה': 'H5927',
            'ידע': 'H3045', 'דע': 'H3045',
            'אהב': 'H157',
            'ירא': 'H3372',
            'ברך': 'H1288',
            'חיה': 'H2421', 'חי': 'H2416'
        };

        const englishFunctionWordGlosses = {
            'in': ['in', 'among', 'within', 'at', 'by', 'with'],
            'the': ['the', 'this', 'that'],
            'and': ['and', 'also', 'then', 'but', 'so'],
            'to': ['to', 'unto', 'for', 'toward', 'into'],
            'of': ['of', 'from'],
            'from': ['from', 'out', 'of'],
            'upon': ['upon', 'on', 'over', 'above', 'against'],
            'on': ['on', 'upon', 'over'],
            'with': ['with', 'by', 'together'],
            'for': ['for', 'because', 'unto', 'to'],
            'not': ['not', 'no', 'neither', 'nor'],
            'is': ['be', 'is', 'was', 'are'],
            'was': ['be', 'was', 'came', 'become'],
            'were': ['be', 'were', 'was'],
            'i': ['i', 'me', 'my', 'mine'],
            'me': ['i', 'me', 'my'],
            'my': ['i', 'me', 'my'],
            'his': ['he', 'him', 'his', 'it'],
            'him': ['he', 'him', 'his'],
            'he': ['he', 'him', 'his'],
            'who': ['who', 'which', 'that'],
            'that': ['that', 'which', 'because', 'for'],
            'one': ['one', 'first', 'each', 'another'],
            'another': ['this', 'one', 'other', 'another', 'brother'],
            'each': ['each', 'one', 'every'],
            'two': ['two', 'both', 'second'],
            'six': ['six'],
            'all': ['all', 'whole', 'every'],
            'whole': ['all', 'whole', 'every']
        };

        function ensureLexiconLookupMaps() {
            if (!greekByNormLemmaMap && typeof strongsGreekDictionary !== 'undefined') {
                greekByNormLemmaMap = new Map();
                Object.keys(strongsGreekDictionary).forEach(code => {
                    const item = strongsGreekDictionary[code];
                    if (!item) return;
                    const normCode = 'G' + code.replace(/^[Gg]0*/, '').toUpperCase();
                    const normL = normalizeGreekWord(item.lemma || '');
                    const kjvClean = (item.kjv_def || '').replace(/^:\s*--+/, '').trim();
                    const gloss = [kjvClean, item.strongs_def || ''].filter(Boolean).join('; ').trim();
                    const obj = {
                        strongs: normCode,
                        lemma: (item.lemma || '').trim(),
                        normLemma: normL,
                        translit: (item.translit || '').trim(),
                        kjvGlossLower: kjvClean.toLowerCase(),
                        gloss: gloss,
                        glossLower: gloss.toLowerCase()
                    };
                    if (normL && !greekByNormLemmaMap.has(normL)) {
                        greekByNormLemmaMap.set(normL, obj);
                    }
                    greekByNormLemmaMap.set(normCode, obj);
                });
            }

            if (!hebrewByConsMap && typeof strongsHebrewDictionary !== 'undefined') {
                hebrewByStrongMap = new Map();
                hebrewByPointedMap = new Map();
                hebrewByConsMap = new Map();
                Object.keys(strongsHebrewDictionary).forEach(code => {
                    const item = strongsHebrewDictionary[code];
                    if (!item) return;
                    const normCode = 'H' + code.replace(/^[Hh]0*/, '').toUpperCase();
                    const lemma = (item.lemma || '').trim();
                    const pointed = normalizeHebrewPointed(lemma);
                    const cons = normalizeHebrewConsonants(lemma);
                    const kjvClean = (item.kjv_def || '').replace(/^:\s*--+/, '').trim();
                    const gloss = [kjvClean, item.strongs_def || ''].filter(Boolean).join('; ').trim();
                    const obj = {
                        strongs: normCode,
                        lemma,
                        pointed,
                        cons,
                        translit: (item.xlit || '').trim(),
                        kjvGlossLower: kjvClean.toLowerCase(),
                        gloss,
                        glossLower: gloss.toLowerCase()
                    };
                    hebrewByStrongMap.set(normCode, obj);
                    if (pointed && !hebrewByPointedMap.has(pointed)) {
                        hebrewByPointedMap.set(pointed, obj);
                    }
                    if (cons) {
                        if (!hebrewByConsMap.has(cons)) {
                            hebrewByConsMap.set(cons, [obj]);
                        } else {
                            hebrewByConsMap.get(cons).push(obj);
                        }
                    }
                });
            }
        }

        function resolveHebrewSurfaceWord(surface, strongsHint = '') {
            ensureLexiconLookupMaps();
            const fallbackObj = { strongs: '', lemma: surface || '', translit: '', gloss: '', glossLower: '' };
            if (!hebrewByConsMap || !hebrewByStrongMap) return fallbackObj;

            const pointed = normalizeHebrewPointed(surface);
            const cons = normalizeHebrewConsonants(surface);

            // Determine any attached prefix glosses (e.g. ב=in, ו=and, ה=the, ל=to, מ=from, כ=as)
            const prefixGlosses = [];
            if (cons.startsWith('ו')) prefixGlosses.push('and', 'then', 'also');
            if (/^[וו]?[ב]/.test(cons)) prefixGlosses.push('in', 'with', 'by', 'at');
            if (/^[וו]?[ל]/.test(cons)) prefixGlosses.push('to', 'for', 'unto');
            if (/^[וו]?[מ]/.test(cons)) prefixGlosses.push('from', 'out', 'of', 'above', 'more');
            if (/^[וו]?[כ]/.test(cons)) prefixGlosses.push('as', 'like', 'when');
            if (/^[וו]?[ה]/.test(cons)) prefixGlosses.push('the');

            const withPrefixGloss = (baseObj) => {
                if (!baseObj || typeof baseObj !== 'object') return fallbackObj;
                const g = baseObj.gloss || '';
                const gl = baseObj.glossLower || g.toLowerCase();
                if (prefixGlosses.length === 0) return { ...baseObj, gloss: g, glossLower: gl };
                return {
                    ...baseObj,
                    gloss: (g + ' ' + prefixGlosses.join(' ')).trim(),
                    glossLower: (gl + ' ' + prefixGlosses.join(' ')).trim()
                };
            };

            if (strongsHint) {
                const normCode = 'H' + String(strongsHint).replace(/^[Hh]0*/, '').toUpperCase();
                if (hebrewByStrongMap.has(normCode)) {
                    return withPrefixGloss(hebrewByStrongMap.get(normCode));
                }
            }

            if (!cons) return fallbackObj;

            if (commonHebrewStemToStrong[cons] && hebrewByStrongMap.has(commonHebrewStemToStrong[cons])) {
                return withPrefixGloss(hebrewByStrongMap.get(commonHebrewStemToStrong[cons]));
            }
            if (pointed && hebrewByPointedMap.has(pointed)) {
                return withPrefixGloss(hebrewByPointedMap.get(pointed));
            }
            if (hebrewByConsMap.has(cons) && hebrewByConsMap.get(cons).length > 0) {
                return withPrefixGloss(hebrewByConsMap.get(cons)[0]);
            }

            const prefixes = ['', 'ו', 'ה', 'ב', 'ל', 'מ', 'כ', 'ש', 'וה', 'וב', 'ול', 'ומ', 'וכ', 'מה', 'וי', 'ות', 'וא', 'ונ', 'י', 'ת', 'א', 'נ', 'הת', 'מת'];
            const suffixes = ['', 'ים', 'ות', 'יו', 'יהם', 'יהן', 'יכם', 'ינו', 'הם', 'הן', 'כם', 'נו', 'תי', 'ת', 'ו', 'ה', 'י', 'ך', 'ם', 'ן'];

            for (const pre of prefixes) {
                if (pre && !cons.startsWith(pre)) continue;
                const afterPre = cons.slice(pre.length);
                if (afterPre.length < 2) continue;

                for (const suf of suffixes) {
                    if (suf && !afterPre.endsWith(suf)) continue;
                    const stem = suf ? afterPre.slice(0, -suf.length) : afterPre;
                    if (stem.length < 2) continue;

                    if (commonHebrewStemToStrong[stem] && hebrewByStrongMap.has(commonHebrewStemToStrong[stem])) {
                        return withPrefixGloss(hebrewByStrongMap.get(commonHebrewStemToStrong[stem]));
                    }
                    if (hebrewByConsMap.has(stem) && hebrewByConsMap.get(stem).length > 0) {
                        return withPrefixGloss(hebrewByConsMap.get(stem)[0]);
                    }
                    // Feminine construct ת -> ה (e.g. שנת -> שנה)
                    if (stem.endsWith('ת') && stem.length >= 3) {
                        const femHe = stem.slice(0, -1) + 'ה';
                        if (commonHebrewStemToStrong[femHe] && hebrewByStrongMap.has(commonHebrewStemToStrong[femHe])) {
                            return withPrefixGloss(hebrewByStrongMap.get(commonHebrewStemToStrong[femHe]));
                        }
                        if (hebrewByConsMap.has(femHe) && hebrewByConsMap.get(femHe).length > 0) {
                            return withPrefixGloss(hebrewByConsMap.get(femHe)[0]);
                        }
                    }
                    // Remove internal mater lectionis ו or י (e.g. יושב -> ישב, אומר -> אמר)
                    if (stem.length === 4 && (stem[1] === 'ו' || stem[1] === 'י' || stem[2] === 'ו' || stem[2] === 'י')) {
                        const drop1 = stem[0] + stem.slice(2);
                        const drop2 = stem.slice(0, 2) + stem[3];
                        if (commonHebrewStemToStrong[drop1] && hebrewByStrongMap.has(commonHebrewStemToStrong[drop1])) {
                            return withPrefixGloss(hebrewByStrongMap.get(commonHebrewStemToStrong[drop1]));
                        }
                        if (hebrewByConsMap.has(drop1) && hebrewByConsMap.get(drop1).length > 0) return withPrefixGloss(hebrewByConsMap.get(drop1)[0]);
                        if (commonHebrewStemToStrong[drop2] && hebrewByStrongMap.has(commonHebrewStemToStrong[drop2])) {
                            return withPrefixGloss(hebrewByStrongMap.get(commonHebrewStemToStrong[drop2]));
                        }
                        if (hebrewByConsMap.has(drop2) && hebrewByConsMap.get(drop2).length > 0) return withPrefixGloss(hebrewByConsMap.get(drop2)[0]);
                    }
                    // 2-consonant weak root expansions (hollow XוY / XיY, initial יXY / נXY, final XYה)
                    if (stem.length === 2) {
                        const candidates = [
                            stem[0] + 'ו' + stem[1],
                            stem[0] + 'י' + stem[1],
                            'י' + stem,
                            'נ' + stem,
                            stem + 'ה',
                            stem + stem[1]
                        ];
                        for (const cand of candidates) {
                            if (commonHebrewStemToStrong[cand] && hebrewByStrongMap.has(commonHebrewStemToStrong[cand])) {
                                return withPrefixGloss(hebrewByStrongMap.get(commonHebrewStemToStrong[cand]));
                            }
                            if (hebrewByConsMap.has(cand) && hebrewByConsMap.get(cand).length > 0) {
                                return withPrefixGloss(hebrewByConsMap.get(cand)[0]);
                            }
                        }
                    }
                }
            }

            return {
                strongs: '',
                lemma: surface || '',
                translit: '',
                gloss: prefixGlosses.join(' '),
                glossLower: prefixGlosses.join(' ')
            };
        }

        const commonGreekIrregularMap = {
            'ειδον': 'G1492', 'ειδεν': 'G1492', 'ιδων': 'G1492', 'ιδου': 'G2400',
            'ειπον': 'G3004', 'ειπεν': 'G3004', 'λεγει': 'G3004', 'λεγων': 'G3004',
            'ηλθεν': 'G2064', 'ηλθον': 'G2064', 'ελθων': 'G2064',
            'ελαβεν': 'G2983', 'ελαβον': 'G2983', 'λαβων': 'G2983',
            'εδωκεν': 'G1325', 'δωσει': 'G1325',
            'ην': 'G1510', 'εστιν': 'G1510', 'εισιν': 'G1510', 'ησαν': 'G1510', 'ων': 'G1510',
            'ο': 'G3588', 'η': 'G3588', 'το': 'G3588', 'του': 'G3588', 'τω': 'G3588', 'τον': 'G3588',
            'της': 'G3588', 'τη': 'G3588', 'την': 'G3588', 'οι': 'G3588', 'των': 'G3588', 'τοις': 'G3588', 'τους': 'G3588', 'τα': 'G3588',
            'και': 'G2532', 'δε': 'G1161', 'γαρ': 'G1063', 'ουν': 'G3767', 'αλλα': 'G235', 'αλλ': 'G235',
            'εν': 'G1722', 'εις': 'G1519', 'εκ': 'G1537', 'εξ': 'G1537', 'απο': 'G575', 'προς': 'G4314', 'δια': 'G1223', 'υπο': 'G5259', 'επι': 'G1909', 'κατα': 'G2596', 'μετα': 'G3326', 'περι': 'G4012',
            'αυτου': 'G846', 'αυτω': 'G846', 'αυτον': 'G846', 'αυτης': 'G846', 'αυτη': 'G846', 'αυτην': 'G846', 'αυτων': 'G846', 'αυτοις': 'G846', 'αυτους': 'G846',
            'μου': 'G1473', 'μοι': 'G1473', 'με': 'G1473', 'ημων': 'G1473', 'ημιν': 'G1473', 'ημας': 'G1473',
            'σου': 'G4771', 'σοι': 'G4771', 'σε': 'G4771', 'υμων': 'G4771', 'υμιν': 'G4771', 'υμας': 'G4771',
            'θεου': 'G2316', 'θεω': 'G2316', 'θεον': 'G2316', 'θεος': 'G2316',
            'κυριου': 'G2962', 'κυριω': 'G2962', 'κυριον': 'G2962', 'κυριος': 'G2962',
            'ιησου': 'G2424', 'ιησουν': 'G2424', 'ιησους': 'G2424',
            'χριστου': 'G5547', 'χριστω': 'G5547', 'χριστον': 'G5547', 'χριστος': 'G5547',
            'πνευματος': 'G4151', 'πνευματι': 'G4151', 'πνευμα': 'G4151'
        };

        function resolveGreekSurfaceWord(surface, lemmaHint = '', strongsHint = '') {
            ensureLexiconLookupMaps();
            if (!greekByNormLemmaMap) return { strongs: '', lemma: surface, translit: '', gloss: '' };

            if (strongsHint) {
                const normCode = 'G' + String(strongsHint).replace(/^[Gg]0*/, '').toUpperCase();
                if (greekByNormLemmaMap.has(normCode)) {
                    return greekByNormLemmaMap.get(normCode);
                }
            }

            const normSurf = normalizeGreekWord(surface);
            const normLem = lemmaHint ? normalizeGreekWord(lemmaHint) : normSurf;

            if (commonGreekIrregularMap[normSurf] && greekByNormLemmaMap.has(commonGreekIrregularMap[normSurf])) {
                return greekByNormLemmaMap.get(commonGreekIrregularMap[normSurf]);
            }
            if (normLem && greekByNormLemmaMap.has(normLem)) {
                return greekByNormLemmaMap.get(normLem);
            }
            if (normSurf && greekByNormLemmaMap.has(normSurf)) {
                return greekByNormLemmaMap.get(normSurf);
            }

            // Try stripping Greek inflected suffixes and matching stem
            const endings = ['ουσιν', 'ομεν', 'εται', 'ονται', 'μενος', 'μενου', 'μενοι', 'σατε', 'σαν', 'σας', 'ου', 'ω', 'ον', 'οι', 'ους', 'ων', 'οις', 'ης', 'η', 'ην', 'αι', 'ας', 'αις', 'ει', 'εις', 'ετε', 'εν', 'ος', 'ε', 'α', 'ι', 'ς'];
            for (const end of endings) {
                if (normSurf.length > end.length + 2 && normSurf.endsWith(end)) {
                    const stem = normSurf.slice(0, -end.length);
                    for (const nomEnd of ['ος', 'ω', 'η', 'α', 'ον', 'ις', 'μα', 'ευω', 'αω', 'εω', 'οω', 'μαι', '']) {
                        const cand = stem + nomEnd;
                        if (greekByNormLemmaMap.has(cand)) {
                            return greekByNormLemmaMap.get(cand);
                        }
                    }
                }
            }

            return { strongs: '', lemma: lemmaHint || surface, translit: '', gloss: '', glossLower: '' };
        }

        let isUserHoveringParallelPane = false;

        function fitParallelPaneToViewport() {
            const pane = document.getElementById('parallelOriginalPane');
            const mainEl = document.querySelector('main');
            if (!pane || pane.classList.contains('hidden') || !mainEl) return;
            const mainRect = mainEl.getBoundingClientRect();
            const stickyBar = document.querySelector('#wordProcessorPane > .sticky');
            const stickyH = stickyBar ? Math.ceil(stickyBar.getBoundingClientRect().height) : 52;
            const topOffset = Math.max(54, stickyH + 10);
            const availH = Math.max(260, Math.floor(mainRect.height - topOffset - 16));
            pane.style.top = `${topOffset}px`;
            pane.style.height = `${availH}px`;
            pane.style.maxHeight = `${availH}px`;
        }
        window.addEventListener('resize', () => {
            if (isParallelViewActive) fitParallelPaneToViewport();
        }, { passive: true });

        async function toggleParallelOriginalPane(forceState) {
            const pane = document.getElementById('parallelOriginalPane');
            const grid = document.getElementById('workspaceDualGrid');
            const wpPane = document.getElementById('wordProcessorPane');
            const btnLabel = document.getElementById('toggleParallelPaneLabel');
            const sideBadge = document.getElementById('sidebarParallelBadge');
            const hoverBox = document.getElementById('englishHoverHighlightBox');
            const mainEl = document.querySelector('main');

            // 1. Capture the exact verse block & screen offset BEFORE changing 1-col / 2-col layout!
            const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
            const savedBookNum = anchorBlk ? parseInt(anchorBlk.dataset.bookNum || '40', 10) : 40;
            const savedChapNum = anchorBlk ? parseInt(anchorBlk.dataset.chapterNum || '1', 10) : 1;
            const savedVerseNum = anchorBlk ? parseInt(anchorBlk.dataset.verseNum || '1', 10) : 1;
            const mainTop = mainEl ? mainEl.getBoundingClientRect().top : 0;
            const savedOffsetFromMainTop = (anchorBlk && mainEl)
                ? (anchorBlk.getBoundingClientRect().top - mainTop)
                : 96;

            const restoreAnchorScrollPosition = () => {
                if (!mainEl || !editor) return null;
                let targetBlk = (anchorBlk && editor.contains(anchorBlk)) ? anchorBlk : null;
                if (!targetBlk) {
                    targetBlk = editor.querySelector(
                        `div[data-book-num="${savedBookNum}"][data-chapter-num="${savedChapNum}"][data-verse-num="${savedVerseNum}"]:not(.lex-chapter-banner)`
                    ) || editor.querySelector(
                        `div[data-book-num="${savedBookNum}"][data-chapter-num="${savedChapNum}"]:not(.lex-chapter-banner)`
                    );
                }
                if (targetBlk) {
                    const mTop = mainEl.getBoundingClientRect().top;
                    const curOffset = targetBlk.getBoundingClientRect().top - mTop;
                    const delta = curOffset - savedOffsetFromMainTop;
                    if (Math.abs(delta) > 0.5) {
                        mainEl.scrollTop += delta;
                    }
                }
                return targetBlk;
            };

            parallelScrollLockUntil = Date.now() + 700;
            isParallelViewActive = (typeof forceState === 'boolean') ? forceState : !isParallelViewActive;

            if (isParallelViewActive) {
                // Keep the user's loaded corpus (SRGNT or EMTV) on the LEFT in #flowEditor, and open the companion language on the RIGHT in #parallelOriginalPane!
                wasOriginalLoadedBeforeParallel = (currentCorpusType === 'srgnt');
                if (pane) {
                    pane.classList.remove('hidden');
                    fitParallelPaneToViewport();
                }
                if (grid) grid.className = 'w-full grid grid-cols-1 lg:grid-cols-2 gap-6 items-start';
                if (wpPane) {
                    wpPane.classList.remove('max-w-5xl', 'xl:max-w-6xl');
                    wpPane.classList.add('max-w-7xl');
                }
                if (btnLabel) btnLabel.textContent = 'Side-by-Side Original: On';
                if (sideBadge) {
                    sideBadge.textContent = 'On';
                    sideBadge.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300';
                }

                // Immediately re-anchor <main> after the 2-column width reflow
                restoreAnchorScrollPosition();
                requestAnimationFrame(() => {
                    restoreAnchorScrollPosition();
                    syncOverlayControls();
                });

                currentParallelChapKey = '';
                await syncParallelOriginalPane(true, savedBookNum, savedChapNum, savedVerseNum);
                parallelScrollLockUntil = Date.now() + 450;
                restoreAnchorScrollPosition();
                requestAnimationFrame(() => {
                    fitParallelPaneToViewport();
                    restoreAnchorScrollPosition();
                    alignParallelScrollToMain(savedVerseNum);
                });
            } else {
                if (pane) pane.classList.add('hidden');
                if (grid) grid.className = 'w-full';
                if (wpPane) {
                    wpPane.classList.remove('max-w-7xl');
                    wpPane.classList.add('max-w-5xl', 'xl:max-w-6xl');
                }
                if (btnLabel) btnLabel.textContent = 'Side-by-Side Original: Off';
                if (sideBadge) {
                    sideBadge.textContent = 'Off';
                    sideBadge.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300';
                }
                if (hoverBox) hoverBox.style.display = 'none';

                // Since #flowEditor kept the user's loaded language on the left, closing Side-by-Side keeps their exact text in place with zero reload!

                // Immediately re-anchor <main> after returning to 1-column width so the passage never jumps
                restoreAnchorScrollPosition();
                requestAnimationFrame(() => {
                    restoreAnchorScrollPosition();
                    syncOverlayControls();
                });
            }
            syncOverlayControls();
        }

        async function syncParallelOriginalPane(forceRender = false, explicitBookNum = null, explicitChapNum = null, explicitVerseNum = null) {
            if (!isParallelViewActive) return;
            const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
            if (!anchorBlk && !explicitBookNum) return;

            const bookNum = explicitBookNum || parseInt((anchorBlk && anchorBlk.dataset.bookNum) || '40', 10);
            const chapterNum = explicitChapNum || parseInt((anchorBlk && anchorBlk.dataset.chapterNum) || '1', 10);
            const isLeftOriginalMode = (currentCorpusType === 'srgnt');
            const chapKey = `${bookNum}_${chapterNum}_${isLeftOriginalMode ? 'engRight' : 'origRight'}`;

            const contentEl = document.getElementById('parallelOriginalContent');
            if (!contentEl) return;

            if (!forceRender && chapKey === currentParallelChapKey && contentEl.querySelector('.orig-word-token')) {
                alignParallelScrollToMain();
                return;
            }

            const titleEl = document.getElementById('parallelPaneChapterTitle');
            const badgeEl = document.getElementById('parallelPaneCorpusBadge');

            const bookObj = bibleBooksList[bookNum - 1] || { name: 'Matthew', num: 40 };
            const isOt = bookNum <= 39;
            if (titleEl) titleEl.textContent = `${bookObj.name} ${chapterNum}`;

            if (isLeftOriginalMode) {
                // LEFT is Original Language (SRGNT / WLC), so RIGHT pane displays ENGLISH!
                if (badgeEl) {
                    const activeEngVer = (currentOtVersionSlug === 'EMTV') ? (isOt ? 'BSB' : 'EMTV') : (currentOtVersionSlug || 'BSB');
                    badgeEl.textContent = `${activeEngVer} English ${isOt ? 'OT' : 'NT'}`;
                    badgeEl.className = 'px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800';
                }
                contentEl.setAttribute('dir', 'ltr');
                contentEl.className = 'flex-1 overflow-y-auto custom-scrollbar pr-1 font-serif text-xl leading-relaxed text-gray-900 dark:text-gray-100 select-text text-left';
            } else {
                // LEFT is English (EMTV / BSB), so RIGHT pane displays ORIGINAL LANGUAGE!
                if (badgeEl) {
                    badgeEl.textContent = isOt ? 'WLC Hebrew OT' : (currentOriginalGreekSlug === 'SBLGNT' ? 'SBLGNT Greek NT (CC BY 4.0)' : 'SRGNT Greek NT');
                    badgeEl.className = isOt
                        ? 'px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                        : 'px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800';
                }
                contentEl.setAttribute('dir', isOt ? 'rtl' : 'ltr');
                contentEl.className = isOt
                    ? 'flex-1 overflow-y-auto custom-scrollbar pr-1 font-serif text-2xl leading-loose text-gray-900 dark:text-gray-100 select-text text-right'
                    : 'flex-1 overflow-y-auto custom-scrollbar pr-1 font-serif text-xl leading-loose text-gray-900 dark:text-gray-100 select-text text-left';
            }

            if (chapKey !== currentParallelChapKey) {
                contentEl.innerHTML = `<div class="p-4 text-xs text-gray-400 italic" dir="ltr"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Loading companion text for ${bookObj.name} ${chapterNum}...</div>`;
            }

            let chapVerses = [];
            if (isOt) {
                chapVerses = await fetchHebrewChapterFast(bookNum, chapterNum);
            } else {
                const bookVerses = await fetchGreekNtBookVerses(bookNum);
                if (bookVerses && bookVerses.length > 0) {
                    chapVerses = bookVerses.filter(v => v.chapter === chapterNum);
                } else {
                    const origVersesAll = await getFullCorpusVerses('srgnt', true);
                    chapVerses = origVersesAll.filter(v => v.bookNum === bookNum && v.chapter === chapterNum);
                }
            }

            if (chapVerses.length === 0) {
                currentParallelChapKey = '';
                contentEl.innerHTML = `<div class="p-4 text-xs text-gray-400 italic" dir="ltr">Unable to load text for ${bookObj.name} ${chapterNum}.</div>`;
                return;
            }

            currentParallelChapKey = chapKey;
            if (currentOtVersionSlug === 'ULT' && typeof ensureUltBookAlignmentLoaded === 'function') {
                ensureUltBookAlignmentLoaded(bookNum);
            }
            ensureLexiconLookupMaps();
            const shortBook = bookShortAbbrevMap[bookNum] || bookObj.name;

            // Build the Original Language token spans (either visible when English is on left, or hidden metadata bank when Original is on left!)
            const origTokenBankParts = [];
            for (let i = 0; i < chapVerses.length; i++) {
                const v = chapVerses[i];
                const vLabel = (i === 0) ? `${shortBook} ${chapterNum}:${v.verse}` : `${v.verse}`;
                if (!isLeftOriginalMode) {
                    origTokenBankParts.push(`<span class="parallel-verse-block" data-parallel-verse="${v.verse}">`);
                    origTokenBankParts.push(`<span class="parallel-vnum" dir="ltr">${escapeHtmlText(vLabel)}</span> `);
                }

                if (isOt) {
                    const vKey = `${bookNum}_${chapterNum}_${v.verse}`;
                    const preTaggedTokens = (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey))
                        ? scriptureDataCache.wlcVerseTokensMap.get(vKey)
                        : null;

                    let flatWords = [];
                    if (preTaggedTokens && preTaggedTokens.length > 0) {
                        flatWords = preTaggedTokens.map(pt => ({
                            surface: pt.surface,
                            strongs: pt.strongs || '',
                            morph: pt.morph || '',
                            hasTrailingMaqqef: !!pt.hasTrailingMaqqef
                        }));
                    } else {
                        const spaceWords = v.text.replace(/\s*-\s*/g, '־').split(/\s+/).filter(Boolean);
                        spaceWords.forEach(sw => {
                            const maqParts = sw.split('־');
                            maqParts.forEach((mp, mIdx) => {
                                const cleanedMp = mp.replace(/^[-־]+|[-־]+$/g, '').trim();
                                if (cleanedMp) flatWords.push({ surface: cleanedMp, strongs: '', hasTrailingMaqqef: mIdx < maqParts.length - 1 });
                            });
                        });
                    }

                    flatWords.forEach((fw, wIdx) => {
                        const resolved = resolveHebrewSurfaceWord(fw.surface, fw.strongs || '');
                        const glossAttr = escapeHtmlText(resolved.glossLower || '');
                        const kjvGlossAttr = escapeHtmlText(resolved.kjvGlossLower || '');
                        const strongAttr = escapeHtmlText(resolved.strongs || '');
                        const lemmaAttr = escapeHtmlText(resolved.lemma || fw.surface);
                        const xlitAttr = escapeHtmlText(resolved.translit || '');
                        const morphAttr = escapeHtmlText(fw.morph || '');
                        origTokenBankParts.push(
                            `<span class="orig-word-token" data-book-num="${bookNum}" data-chapter-num="${chapterNum}" data-verse-num="${v.verse}" data-word-idx="${wIdx}" data-total-words="${flatWords.length}" data-surface="${escapeHtmlText(fw.surface)}" data-strongs="${strongAttr}" data-lemma="${lemmaAttr}" data-translit="${xlitAttr}" data-kjv-gloss="${kjvGlossAttr}" data-gloss="${glossAttr}" data-morph="${morphAttr}" onmouseenter="handleOriginalTokenHover(this)" onmouseleave="clearParallelHoverHighlights()" onclick="handleOriginalTokenClick(this)" oncontextmenu="handleOriginalTokenRightClick(event, this); return false;">${escapeHtmlText(fw.surface)}</span>`
                        );
                        if (!isLeftOriginalMode) origTokenBankParts.push(fw.hasTrailingMaqqef ? '־' : ' ');
                    });
                } else {
                    const srgntTokens = await getSrgntTokensForSingleVerse(bookNum, chapterNum, v.verse);
                    const rawWords = v.text.split(/\s+/).filter(Boolean);
                    rawWords.forEach((rw, wIdx) => {
                        const cleanSurf = rw.replace(/[,.;··—\[\]]/g, '').trim();
                        const tokHint = srgntTokens[wIdx] || {};
                        const resolved = resolveGreekSurfaceWord(cleanSurf, tokHint.lemma || '', tokHint.strongs || '');
                        const glossAttr = escapeHtmlText(resolved.glossLower || '');
                        const kjvGlossAttr = escapeHtmlText(resolved.kjvGlossLower || '');
                        const strongAttr = escapeHtmlText(resolved.strongs || '');
                        const lemmaAttr = escapeHtmlText(resolved.lemma || cleanSurf);
                        const xlitAttr = escapeHtmlText(resolved.translit || '');
                        const morphAttr = escapeHtmlText(tokHint.morph || '');
                        origTokenBankParts.push(
                            `<span class="orig-word-token" data-book-num="${bookNum}" data-chapter-num="${chapterNum}" data-verse-num="${v.verse}" data-word-idx="${wIdx}" data-total-words="${rawWords.length}" data-surface="${escapeHtmlText(cleanSurf)}" data-strongs="${strongAttr}" data-lemma="${lemmaAttr}" data-translit="${xlitAttr}" data-kjv-gloss="${kjvGlossAttr}" data-gloss="${glossAttr}" data-morph="${morphAttr}" onmouseenter="handleOriginalTokenHover(this)" onmouseleave="clearParallelHoverHighlights()" onclick="handleOriginalTokenClick(this)" oncontextmenu="handleOriginalTokenRightClick(event, this); return false;">${escapeHtmlText(rw)}</span> `
                        );
                    });
                }

                if (!isLeftOriginalMode) {
                    origTokenBankParts.push(`</span> `);
                }
            }

            if (!isLeftOriginalMode) {
                contentEl.innerHTML = origTokenBankParts.join('');
            } else {
                // LEFT is Original Language (SRGNT/WLC), so render interactive ENGLISH verses in the Right pane (#parallelOriginalContent) + hidden origTokenBank for hover lookup!
                const allEngVerses = await getFullCorpusVerses('emtv', true);
                const engChapVerses = allEngVerses.filter(ev => ev.bookNum === bookNum && ev.chapter === chapterNum);
                const engHtmlParts = [];
                engChapVerses.forEach((ev, idx) => {
                    const vLabel = (idx === 0) ? `${shortBook} ${chapterNum}:${ev.verse}` : `${ev.verse}`;
                    const rawWords = String(ev.text || '').split(/\s+/).filter(Boolean);
                    const wordSpans = rawWords.map((rw, wIdx) => {
                        const cleanW = rw.replace(/^[^a-zA-Z0-9’']+|[^a-zA-Z0-9’']+$/g, '');
                        return `<span class="eng-parallel-token cursor-pointer rounded px-0.5 transition" data-book-num="${bookNum}" data-chapter-num="${chapterNum}" data-verse-num="${ev.verse}" data-word-idx="${wIdx}" data-total-words="${rawWords.length}" data-word="${escapeHtmlText(cleanW)}" onmouseenter="handleRightPaneEnglishWordHover(this)" onmouseleave="clearParallelHoverHighlights()">${escapeHtmlText(rw)}</span>`;
                    }).join(' ');
                    engHtmlParts.push(`<span class="parallel-verse-block" data-parallel-verse="${ev.verse}"><span class="parallel-vnum" dir="ltr">${escapeHtmlText(vLabel)}</span> ${wordSpans}</span> `);
                });
                engHtmlParts.push(`<div id="hiddenOrigTokensBank" class="hidden">${origTokenBankParts.join('')}</div>`);
                contentEl.innerHTML = engHtmlParts.join('');
            }

            // Precompute how many times each root/Strong's code appears in this chapter
            currentChapterRootCounts = new Map();
            contentEl.querySelectorAll('.orig-word-token').forEach(tok => {
                const key = tok.dataset.strongs || tok.dataset.lemma || '';
                if (!key) return;
                const prev = currentChapterRootCounts.get(key) || { count: 0, verses: new Set() };
                prev.count++;
                prev.verses.add(parseInt(tok.dataset.verseNum || '1', 10));
                currentChapterRootCounts.set(key, prev);
            });

            alignParallelScrollToMain(explicitVerseNum);
        }

        function getVerseBlocksFast(bookNum, chapterNum, verseNum, hintBlock = null) {
            if (!editor || !editor.children || editor.children.length === 0) return [];
            const bTarget = parseInt(bookNum, 10);
            const cTarget = parseInt(chapterNum, 10);
            const vTarget = parseInt(verseNum, 10);
            const matches = (el) =>
                el &&
                el.dataset &&
                !isNonVerseEditorNode(el) &&
                parseInt(el.dataset.bookNum, 10) === bTarget &&
                parseInt(el.dataset.chapterNum, 10) === cTarget &&
                parseInt(el.dataset.verseNum, 10) === vTarget;

            const collectContiguous = (seed) => {
                const out = [seed];
                let prev = seed.previousElementSibling;
                while (matches(prev)) { out.unshift(prev); prev = prev.previousElementSibling; }
                let next = seed.nextElementSibling;
                while (matches(next)) { out.push(next); next = next.nextElementSibling; }
                return out;
            };

            if (matches(hintBlock)) {
                return collectContiguous(hintBlock);
            }

            // O(log N) binary search across #flowEditor.children (15 steps for 31,102 verses!)
            const children = editor.children;
            const targetOrd = (bTarget * 1000000) + (cTarget * 1000) + vTarget;
            let lo = 0, hi = children.length - 1;
            while (lo <= hi) {
                const mid = (lo + hi) >> 1;
                const el = children[mid];
                const eb = parseInt((el.dataset && el.dataset.bookNum) || '0', 10);
                const ec = parseInt((el.dataset && el.dataset.chapterNum) || '0', 10);
                const ev = el.classList.contains('lex-chapter-banner')
                    ? 0
                    : parseInt((el.dataset && el.dataset.verseNum) || '0', 10);
                const ord = (eb * 1000000) + (ec * 1000) + ev;
                if (ord === targetOrd) {
                    if (!isNonVerseEditorNode(el)) {
                        return collectContiguous(el);
                    }
                    let walk = el.nextElementSibling;
                    let guard = 0;
                    while (walk && isNonVerseEditorNode(walk) && guard++ < 6) walk = walk.nextElementSibling;
                    if (matches(walk)) return collectContiguous(walk);
                    lo = mid + 1;
                    continue;
                }
                if (ord < targetOrd) lo = mid + 1;
                else hi = mid - 1;
            }
            return [];
        }
        window.getVerseBlocksFast = getVerseBlocksFast;

        function alignParallelScrollToMain(explicitVerseNum = null) {
            if (!isParallelViewActive || !editor) return;
            const contentEl = document.getElementById('parallelOriginalContent');
            const mainEl = document.querySelector('main');
            if (!contentEl || !mainEl) return;

            const cRect = contentEl.getBoundingClientRect();
            const mainRect = mainEl.getBoundingClientRect();
            const readingLineY = mainRect.top + 105;

            const anchorBlk = findTopVisibleVerseBlock();
            if (!anchorBlk && !explicitVerseNum) return;
            const [curB, curC] = (currentParallelChapKey || '40_1').split('_');
            const bookNum = anchorBlk ? anchorBlk.dataset.bookNum : curB;
            const chapNum = anchorBlk ? anchorBlk.dataset.chapterNum : curC;
            const verseNum = explicitVerseNum ? String(explicitVerseNum) : ((anchorBlk && anchorBlk.dataset.verseNum) || '1');

            const rightVerseEl = contentEl.querySelector(`.parallel-verse-block[data-parallel-verse="${verseNum}"]`);
            if (!rightVerseEl) return;

            // Find all left-pane clause blocks belonging to this same verse so multi-clause verses interpolate smoothly
            const leftVerseBlocks = getVerseBlocksFast(bookNum, chapNum, verseNum, anchorBlk);
            let fraction = 0;
            if (leftVerseBlocks.length > 0) {
                const firstRect = leftVerseBlocks[0].getBoundingClientRect();
                const lastRect = leftVerseBlocks[leftVerseBlocks.length - 1].getBoundingClientRect();
                const totalLeftH = Math.max(1, lastRect.bottom - firstRect.top);
                fraction = Math.min(1, Math.max(0, (readingLineY - firstRect.top) / totalLeftH));
            }

            const rRect = rightVerseEl.getBoundingClientRect();
            const rightVerseTopInScroll = (rRect.top - cRect.top) + contentEl.scrollTop;
            const rightVerseH = Math.max(1, rRect.height);
            const targetScrollTop = Math.max(0, (rightVerseTopInScroll + fraction * rightVerseH) - 18);

            if (Math.abs(contentEl.scrollTop - targetScrollTop) > 1.5) {
                parallelScrollLockUntil = Date.now() + 120;
                contentEl.scrollTop = targetScrollTop;
            }
        }

        function alignMainScrollToParallel() {
            if (!isParallelViewActive || !editor) return;
            if (!isUserHoveringParallelPane) return;
            if (Date.now() < parallelScrollLockUntil) return;

            const contentEl = document.getElementById('parallelOriginalContent');
            const mainEl = document.querySelector('main');
            if (!contentEl || !mainEl) return;

            const cRect = contentEl.getBoundingClientRect();
            const mainRect = mainEl.getBoundingClientRect();
            const rightReadingY = cRect.top + 18;
            const leftReadingY = mainRect.top + 105;

            const rightVerseBlocks = Array.from(contentEl.querySelectorAll('.parallel-verse-block'));
            if (rightVerseBlocks.length === 0) return;

            let activeRightVerseEl = rightVerseBlocks[0];
            for (let i = 0; i < rightVerseBlocks.length; i++) {
                const rv = rightVerseBlocks[i];
                const rvRect = rv.getBoundingClientRect();
                if (rvRect.bottom >= rightReadingY) {
                    activeRightVerseEl = rv;
                    break;
                }
            }

            const verseNum = activeRightVerseEl.dataset.parallelVerse || '1';
            const rvRect = activeRightVerseEl.getBoundingClientRect();
            const fraction = Math.min(1, Math.max(0, (rightReadingY - rvRect.top) / Math.max(1, rvRect.height)));

            const [bookNum, chapNum] = (currentParallelChapKey || '40_1').split('_');
            const leftVerseBlocks = getVerseBlocksFast(bookNum, chapNum, verseNum, null);
            if (leftVerseBlocks.length === 0) return;

            const firstLeftRect = leftVerseBlocks[0].getBoundingClientRect();
            const lastLeftRect = leftVerseBlocks[leftVerseBlocks.length - 1].getBoundingClientRect();
            const leftTotalH = Math.max(1, lastLeftRect.bottom - firstLeftRect.top);
            const currentLeftTargetScreenY = firstLeftRect.top + fraction * leftTotalH;
            const deltaY = currentLeftTargetScreenY - leftReadingY;

            if (Math.abs(deltaY) > 2) {
                parallelScrollLockUntil = Date.now() + 120;
                mainEl.scrollTop += deltaY;
            }
        }

       let isWordHoverModifierHeld = false;
        let isWordHoverPinned = false;

        function updateFreezeBadgeUI() {
            document.body.classList.toggle('parallel-word-locked', Boolean(isWordHoverPinned));
            const badge = document.getElementById('parallelWordPinBtn');
            if (!badge) return;
            badge.innerHTML = isWordHoverPinned
                ? '<i class="fa-solid fa-lock text-[10px]"></i><span>Word Locked</span>'
                : '<i class="fa-solid fa-thumbtack text-[10px]"></i><span>Lock Word</span>';
            badge.className = isWordHoverPinned
                ? 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white border border-indigo-700 shadow-sm flex items-center space-x-1 cursor-pointer'
                : 'px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-200/80 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-zinc-700 hover:bg-indigo-600 hover:text-white flex items-center space-x-1 cursor-pointer';
        }

        function isWordHoverFrozen(evt = null) {
            return Boolean(isWordHoverPinned);
        }

        function togglePinParallelWordHover() {
            isWordHoverPinned = !isWordHoverPinned;
            updateFreezeBadgeUI();
            if (!isWordHoverPinned) {
                clearParallelHoverHighlights();
            }
        }

        // Global Cmd+Click (Mac) / Ctrl+Click (PC) handler to lock/unlock the hovered word in Side-by-Side mode
        document.addEventListener('click', (e) => {
            if (!isParallelViewActive) return;
            if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
            const inLeftEditor = editor && editor.contains(e.target);
            const parallelPane = document.getElementById('parallelOriginalPane');
            const inRightPane = parallelPane && parallelPane.contains(e.target);
            if (!inLeftEditor && !inRightPane) return;

            // Don't intercept clicks on action buttons inside the info bar itself
            if (e.target.closest && e.target.closest('#parallelHoverInfoBar')) return;

            e.preventDefault();
            e.stopPropagation();

            if (!isWordHoverPinned) {
                // If clicking a new word while unlocked, make sure that word is highlighted first, then lock it
                const origTok = e.target.closest ? e.target.closest('.orig-word-token') : null;
                const engTok = e.target.closest ? e.target.closest('.eng-parallel-token') : null;
                if (origTok) {
                    handleOriginalTokenHover(origTok, null);
                } else if (engTok) {
                    handleRightPaneEnglishWordHover(engTok);
                } else if (inLeftEditor) {
                    handleEditorWordHoverMove(e);
                }
                isWordHoverPinned = true;
                updateFreezeBadgeUI();
            } else {
                // If already locked, Cmd/Ctrl+Click unlocks and immediately highlights the newly clicked word
                isWordHoverPinned = false;
                updateFreezeBadgeUI();
                const origTok = e.target.closest ? e.target.closest('.orig-word-token') : null;
                const engTok = e.target.closest ? e.target.closest('.eng-parallel-token') : null;
                if (origTok) {
                    handleOriginalTokenHover(origTok, null);
                } else if (engTok) {
                    handleRightPaneEnglishWordHover(engTok);
                } else if (inLeftEditor) {
                    handleEditorWordHoverMove(e);
                }
            }
        }, true);
        function clearParallelHoverHighlights(e = null) {
            if (isWordHoverFrozen(e)) return;
            const hoverBox = document.getElementById('englishHoverHighlightBox');
            if (hoverBox) hoverBox.style.display = 'none';
            const contentEl = document.getElementById('parallelOriginalContent');
            if (contentEl) {
                contentEl.querySelectorAll('.orig-word-active').forEach(el => el.classList.remove('orig-word-active'));
                contentEl.querySelectorAll('.parallel-verse-focused').forEach(el => el.classList.remove('parallel-verse-focused'));
            }
            lastHoveredEngKey = '';
        }


        /* =========================================================================
           LAYPERSON BIBLE STUDY HELPERS: PRONUNCIATION, PLAIN-ENGLISH GRAMMAR,
           ABBREVIATION DECODER, THEME TRACKER & GUIDED CLAUSE SPLITTING
           ========================================================================= */

        let isHingeWordGuideActive = true;
        let activeThemeRootCode = '';

        const scholarlyAbbrTooltips = {
            'n.m.': 'Masculine Noun (a person, place, thing, or idea)',
            'n.f.': 'Feminine Noun (a person, place, thing, or idea)',
            'n.[m.]': 'Masculine Noun (gender inferred from context)',
            'n.[f.]': 'Feminine Noun (gender inferred from context)',
            'n.pr.': 'Proper Name (the specific name of a person or place)',
            'n.pr.m.': 'Proper Name of a Man',
            'n.pr.f.': 'Proper Name of a Woman',
            'n.pr.loc.': 'Proper Name of a Location / Town / Region',
            'n.pr.loc': 'Proper Name of a Location / Town / Region',
            'n.pr.m': 'Proper Name of a Man',
            'n.pr.f': 'Proper Name of a Woman',
            'v.': 'Verb (an action or state of being)',
            'vb.': 'Verb (an action or state of being)',
            'adj.': 'Adjective (a word that describes a noun)',
            'adv.': 'Adverb (describes how, when, or where an action happens)',
            'prep.': 'Preposition (shows relationship like in, on, to, from, with)',
            'conj.': 'Conjunction (a connecting word like and, but, because, if)',
            'pron.': 'Pronoun (stands in for a noun, like he, you, who, this)',
            'ptcp.': 'Participle (a verbal adjective, often "-ing" like "sitting" or "saying")',
            'inf.': 'Infinitive ("to do" form of a verb, e.g. "to walk")',
            'impf.': 'Imperfect Tense (incomplete, ongoing, or unfolding action)',
            'pf.': 'Perfect Tense (completed action viewed as a whole)',
            'impv.': 'Imperative (a direct command or request)',
            'cstr.': 'Construct State ("of" relationship, e.g. "house of God")',
            'abs.': 'Absolute State (standalone form of a word)',
            'pl.': 'Plural (more than one)',
            'sg.': 'Singular (one)',
            'coll.': 'Collective Noun (a singular word referring to a group)',
            'Qal': 'Qal Stem: Simple, everyday active action (e.g. "he broke")',
            'Niphal': 'Niphal Stem: Passive or reflexive action (e.g. "it was broken")',
            'Piel': 'Piel Stem: Intensive, repeated, or deliberate action (e.g. "he shattered")',
            'Pual': 'Pual Stem: Passive intensive action (e.g. "it was shattered")',
            'Hiphil': 'Hiphil Stem: Causative action — causing someone/something to act (e.g. "he caused to reign")',
            'Hophal': 'Hophal Stem: Passive causative action (e.g. "he was made to reign")',
            'Hithpael': 'Hithpael Stem: Reflexive or mutual action (e.g. "he sanctified himself")',
            'fig.': 'Figurative / Metaphorical usage',
            'lit.': 'Literal word-for-word meaning',
            'cf.': 'Compare with (points to a related word or verse)',
            'q.v.': '"Which see" (look up that related entry for more detail)',
            'id.': '"The same" (has the same meaning or name as above)',
            'perh.': 'Perhaps / Possibly',
            'prob.': 'Probably',
            'usu.': 'Usually',
            'espec.': 'Especially',
            'concr.': 'Concrete (tangible, physical sense rather than abstract)'
        };

        function humanizeLexiconAbbreviations(htmlStr) {
            if (!htmlStr) return '';
            const keys = Object.keys(scholarlyAbbrTooltips).sort((a, b) => b.length - a.length);
            const parts = htmlStr.split(/(<[^>]+>)/g);
            return parts.map(part => {
                if (part.startsWith('<')) return part;
                let out = part;
                keys.forEach(k => {
                    const tip = scholarlyAbbrTooltips[k];
                    const escK = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    const rx = new RegExp(`(?<=^|[\\s(\\[,;])(${escK})(?=$|[\\s)\\],;:])`, 'g');
                    out = out.replace(rx, `<span class="lex-abbr-tip" title="${escapeHtmlText(tip)}">$1</span>`);
                });
                return out;
            }).join('');
        }

        function explainPosInPlainEnglish(posRaw, definitionText = '', isHebrew = false) {
            const p = (posRaw || '').toLowerCase();
            const d = (definitionText || '').toLowerCase();
            if (p.includes('n.pr.loc') || d.includes('n. pr. loc')) {
                return 'Proper Place Name — names a specific town, region, or geographical landmark';
            }
            if (p.includes('n.pr.m') || d.includes('n. pr. m')) {
                return 'Personal Name (Male) — names a specific person in biblical history';
            }
            if (p.includes('n.pr.f') || d.includes('n. pr. f')) {
                return 'Personal Name (Female) — names a specific woman in biblical history';
            }
            if (p.includes('n.pr') || d.includes('proper name')) {
                return 'Proper Noun — a specific name of a person, tribe, or place';
            }
            if (p.includes('v') || /^to\s+[a-z]/i.test((definitionText || '').replace(/^Definition:\s*/i, '').trim())) {
                return isHebrew
                    ? 'Hebrew Action/State Verb — expresses an action, event, or state of being'
                    : 'Greek Verb — expresses an action, ongoing process, or state of being';
            }
            if (p.includes('n.m') || p.includes('n.[m')) {
                return 'Masculine Noun — names a person, object, place, or concept';
            }
            if (p.includes('n.f') || p.includes('n.[f')) {
                return 'Feminine Noun — often used for objects, abstract qualities, or female persons';
            }
            if (p.includes('adj')) {
                return 'Adjective — a descriptive word that tells what kind or quality';
            }
            if (p.includes('prep')) {
                return 'Preposition — a relationship word (such as "in", "upon", "toward", or "from")';
            }
            if (p.includes('conj') || p.includes('part')) {
                return 'Connecting Particle / Conjunction — links clauses and ideas together';
            }
            return isHebrew
                ? 'Biblical Hebrew Root / Vocabulary Word'
                : 'New Testament Koine Greek Vocabulary Word';
        }

        function formatEasyPhonetic(translit, lemma = '') {
            if (!translit && !lemma) return '';
            let s = (translit || lemma || '').trim();
            const map = [
                [/ā|â/g, 'ah'],
                [/ē|ê/g, 'ey'],
                [/ī|î/g, 'ee'],
                [/ō|ô/g, 'oh'],
                [/ū|û/g, 'oo'],
                [/š|sh/g, 'sh'],
                [/ś/g, 's'],
                [/ṣ|ts/g, 'ts'],
                [/ḥ|ch/g, 'kh'],
                [/ṭ/g, 't'],
                [/ʾ|ʿ|’|'|`/g, ''],
                [/ĕ|ə/g, 'eh'],
                [/ă/g, 'a'],
                [/ŏ/g, 'o']
            ];
            map.forEach(([rx, rep]) => { s = s.replace(rx, rep); });
            s = s.replace(/\s+/g, '-');
            return s;
        }

        function speakOriginalWord(wordText, translitText = '', isHebrew = false) {
            try {
                if (!('speechSynthesis' in window)) return;
                window.speechSynthesis.cancel();
                const phonetic = formatEasyPhonetic(translitText, wordText);
                const utter = new SpeechSynthesisUtterance(wordText || phonetic);
                const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
                const targetLang = isHebrew ? 'he' : 'el';
                const matchedVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(targetLang));
                if (matchedVoice) {
                    utter.voice = matchedVoice;
                    utter.lang = matchedVoice.lang;
                    utter.rate = 0.82;
                } else {
                    // Use phonetic English reading if device doesn't have native Hebrew/Greek voice installed
                    utter.text = (phonetic || translitText || wordText).replace(/-/g, ' ');
                    utter.lang = 'en-US';
                    utter.rate = 0.82;
                }
                window.speechSynthesis.speak(utter);
            } catch (e) {}
        }

        function extractPlainEnglishTakeaway(entry, isHebrew = false) {
            const rawStrongs = (entry.strongsDef || '').replace(/^[:\s-]+/, '').trim();
            const rawKjv = (entry.kjvDef || '').replace(/^[:\s-]+/, '').replace(/\+\s*/g, '').trim();
            const rawBdbDefs = (entry.bdbDefsText || '').trim();

            let coreMeaning = '';
            if (isHebrew && rawBdbDefs) {
                const uniqueDefs = Array.from(new Set(rawBdbDefs.split(/[,;]+/).map(s => s.trim()).filter(Boolean))).slice(0, 6);
                coreMeaning = uniqueDefs.join(', ');
            }
            if (!coreMeaning && rawStrongs) {
                coreMeaning = rawStrongs;
            } else if (coreMeaning && rawStrongs && !coreMeaning.toLowerCase().includes(rawStrongs.slice(0, 12).toLowerCase())) {
                coreMeaning = `${coreMeaning} — ${rawStrongs}`;
            }

            let commonTranslations = '';
            if (rawKjv) {
                commonTranslations = rawKjv.split(/[,;]+/).map(s => s.trim()).filter(Boolean).slice(0, 8).join(', ');
            } else if (rawBdbDefs) {
                commonTranslations = rawBdbDefs;
            }

            if (!coreMeaning && entry.bdbPlainText) {
                coreMeaning = entry.bdbPlainText.slice(0, 160) + (entry.bdbPlainText.length > 160 ? '...' : '');
            }
            if (!coreMeaning) coreMeaning = 'See lexicon details below.';

            return {
                coreMeaning,
                commonTranslations,
                posPlain: explainPosInPlainEnglish(entry.pos || '', coreMeaning, isHebrew),
                phonetic: formatEasyPhonetic(entry.translit || '', entry.lemma || '')
            };
        }

        function parseOriginalTokenMorphSummary(morphRaw, surf, lemma, strongs, isOt) {
            const raw = String(morphRaw || '').trim();
            if (!isOt) {
                // MorphGNT format: "POS:PTVMCNG" (e.g. "N-:----GSM-", "P-:--------", "V-:--XPPDPM", "RA:----DPM-")
                if (raw && raw.includes(':')) {
                    const [posCode, parseCode] = raw.split(':');
                    const posMap = {
                        'N-': 'Noun', 'A-': 'Adjective', 'V-': 'Verb', 'RA': 'Definite Article',
                        'RD': 'Demonstrative Pronoun', 'RI': 'Interrogative/Indefinite Pronoun',
                        'RP': 'Personal Pronoun', 'RR': 'Relative Pronoun',
                        'P-': 'Preposition', 'C-': 'Conjunction', 'D-': 'Adverb',
                        'I-': 'Interjection', 'X-': 'Particle'
                    };
                    const pos = posMap[posCode] || (posCode && posCode.startsWith('R') ? 'Pronoun' : '');
                    let person = '', tense = '', voice = '', mood = '', gramCase = '', num = '', gen = '';
                    if (parseCode && parseCode.length >= 7) {
                        const [p, t, v, m, c, n, g] = parseCode;
                        if (p === '1') person = '1st Person';
                        else if (p === '2') person = '2nd Person';
                        else if (p === '3') person = '3rd Person';
                        if (t === 'P') tense = 'Present';
                        else if (t === 'I') tense = 'Imperfect';
                        else if (t === 'F') tense = 'Future';
                        else if (t === 'A') tense = 'Aorist';
                        else if (t === 'X') tense = 'Perfect';
                        else if (t === 'Y') tense = 'Pluperfect';
                        if (v === 'A') voice = 'Active';
                        else if (v === 'M') voice = 'Middle';
                        else if (v === 'P') voice = 'Passive';
                        if (m === 'I') mood = 'Indicative';
                        else if (m === 'D') mood = 'Imperative';
                        else if (m === 'S') mood = 'Subjunctive';
                        else if (m === 'O') mood = 'Optative';
                        else if (m === 'N') mood = 'Infinitive';
                        else if (m === 'P') mood = 'Participle';
                        if (c === 'N') gramCase = 'Nominative';
                        else if (c === 'G') gramCase = 'Genitive';
                        else if (c === 'D') gramCase = 'Dative';
                        else if (c === 'A') gramCase = 'Accusative';
                        else if (c === 'V') gramCase = 'Vocative';
                        if (n === 'S') num = 'Singular';
                        else if (n === 'P') num = 'Plural';
                        if (g === 'M') gen = 'Masculine';
                        else if (g === 'F') gen = 'Feminine';
                        else if (g === 'N') gen = 'Neuter';
                    }
                    return {
                        pos, person, tense, voice, mood, gramCase, num, gen,
                        isArticle: posCode === 'RA',
                        isPreposition: posCode === 'P-',
                        isConjunction: posCode === 'C-',
                        isPronoun: posCode && posCode.startsWith('R') && posCode !== 'RA',
                        isRelative: posCode === 'RR',
                        isVerb: posCode === 'V-',
                        isParticiple: mood === 'Participle',
                        isInfinitive: mood === 'Infinitive'
                    };
                }
                // Surface fallback when MorphGNT code isn't present
                const norm = normalizeGreekWord(surf || '');
                const st = (strongs || '').toUpperCase();
                let gramCase = '';
                if (st === 'G3588') {
                    if (['του', 'της', 'των'].includes(norm)) gramCase = 'Genitive';
                    else if (['τω', 'τη', 'τοις', 'ταις'].includes(norm)) gramCase = 'Dative';
                    else if (['τον', 'την', 'τους', 'τας'].includes(norm)) gramCase = 'Accusative';
                    else gramCase = 'Nominative';
                    return { pos: 'Definite Article', gramCase, isArticle: true };
                }
                if (['G1722','G1519','G1537','G575','G1223','G4314','G5259','G1909','G2596','G3326','G4012','G5228','G3844','G4862','G1799','G2193','G4253','G5565'].includes(st)) {
                    return { pos: 'Preposition', isPreposition: true };
                }
                if (['G2532','G1161','G1063','G3767','G235','G2443','G3754','G1487','G1437','G2228','G5037'].includes(st)) {
                    return { pos: 'Conjunction', isConjunction: true };
                }
                if (norm.endsWith('ου') || norm.endsWith('ης') || norm.endsWith('ων')) gramCase = 'Genitive';
                else if (norm.endsWith('ω') || norm.endsWith('οις') || norm.endsWith('αις')) gramCase = 'Dative';
                return { pos: '', gramCase };
            } else {
                // MorphHB format: e.g. "HNcmsc", "HR/Ncfsa", "HTd/Ncmsa", "HC/Vqw3ms", "HTo"
                const clean = raw.replace(/^[HA]/, '');
                const segs = clean.split('/').filter(Boolean);
                let hasVav = false, hasPrep = false, hasArticle = false, hasSuffix = false;
                let mainSeg = '';
                for (let i = 0; i < segs.length; i++) {
                    const s = segs[i];
                    if (s.startsWith('S')) { hasSuffix = true; continue; }
                    if (!mainSeg && i < segs.length - 1 && (/^[CR]/.test(s) || /^T[dir]/.test(s))) {
                        const restCore = segs.slice(i + 1).some(x => !x.startsWith('S'));
                        if (restCore) {
                            if (s.startsWith('C')) hasVav = true;
                            if (s.startsWith('R')) hasPrep = true;
                            if (s.startsWith('Td')) hasArticle = true;
                            continue;
                        }
                    }
                    if (!mainSeg) mainSeg = s;
                }
                if (!mainSeg && segs.length) mainSeg = segs.find(x => !x.startsWith('S')) || segs[0];
                const isConstruct = Boolean(mainSeg && /^[VNA]/.test(mainSeg) && mainSeg.endsWith('c') && !/^V.c$/.test(mainSeg));
                const isInfConstruct = Boolean(mainSeg && /^V.c$/.test(mainSeg));
                const isVerb = Boolean(mainSeg && mainSeg.startsWith('V'));
                const isParticiple = Boolean(mainSeg && /^V.[rs]/.test(mainSeg));
                const isPreposition = Boolean(mainSeg && mainSeg.startsWith('R'));
                const isDirectObjMarker = (strongs === 'H853' || mainSeg === 'To');
                return {
                    pos: isVerb ? 'Verb' : (mainSeg && mainSeg.startsWith('N') ? 'Noun' : (mainSeg && mainSeg.startsWith('A') ? 'Adjective' : (isPreposition ? 'Preposition' : ''))),
                    hasVav, hasPrep, hasArticle, hasSuffix, isConstruct, isInfConstruct,
                    isVerb, isParticiple, isPreposition, isDirectObjMarker, mainSeg
                };
            }
        }

        function inferPlainGrammarInsight(surf, lemma, strongs, isOt, morphRaw = '') {
            if (!surf) return '';
            const m = parseOriginalTokenMorphSummary(morphRaw, surf, lemma, strongs, isOt);
            if (!isOt) {
                if (morphRaw && morphRaw.includes(':') && m.pos) {
                    const parts = [m.pos];
                    if (m.tense || m.voice || m.mood) parts.push([m.tense, m.voice, m.mood].filter(Boolean).join(' '));
                    if (m.gramCase || m.num || m.gen) parts.push([m.gramCase, m.gen, m.num].filter(Boolean).join(' '));
                    if (m.person && !m.isParticiple && !m.isInfinitive) parts.push(m.person);
                    let extra = '';
                    if (m.gramCase === 'Genitive') extra = ' (often "of" — possession, source, or description)';
                    else if (m.gramCase === 'Dative') extra = ' (often "to / for / in / by")';
                    else if (m.isPreposition) {
                        const st = (strongs || '').toUpperCase();
                        if (st === 'G1722') extra = ' (takes Dative: "in / among / by / with")';
                        else if (st === 'G1519') extra = ' (takes Accusative: "into / to / for")';
                        else if (st === 'G1537' || st === 'G575') extra = ' (takes Genitive: "from / out of")';
                    } else if (m.isArticle) extra = ' ("the" — identifies a specific person or thing)';
                    return parts.join(' · ') + extra;
                }
                const norm = normalizeGreekWord(surf);
                const normLem = normalizeGreekWord(lemma || '');
                if (strongs === 'G3588') return 'Greek Definite Article ("the" — identifies a specific person or thing)';
                if (norm.endsWith('ων') && normLem.endsWith('ω')) return 'Participle ("-ing" continuous/accompanying action)';
                if (norm.endsWith('μενος') || norm.endsWith('μενοι') || norm.endsWith('μενον')) return 'Participle ("being / -ing" ongoing action)';
                if (norm.endsWith('θη') || norm.endsWith('θησαν')) return 'Passive Verb (the subject receives the action)';
                if (norm.endsWith('ειν') || norm.endsWith('σαι') || norm.endsWith('ναι')) return 'Infinitive ("to do" purpose or complement)';
                if (norm.endsWith('ου') || norm.endsWith('ης') || norm.endsWith('ων')) return 'Genitive Form (often "of" — shows possession, source, or description)';
                if (norm.endsWith('ω') || norm.endsWith('οις') || norm.endsWith('αις')) return 'Dative Form (often "to / for / in / by")';
                return '';
            } else {
                const cons = normalizeHebrewConsonants(surf);
                if (strongs === 'H853' || cons === 'את' || m.isDirectObjMarker) {
                    return 'Direct Object Marker (points to the receiver of the verb’s action; usually untranslated in English)';
                }
                const notes = [];
                if (m.pos) notes.push(m.pos);
                if (m.isConstruct) notes.push('Construct State ("... of ...")');
                if (m.isInfConstruct) notes.push('Infinitive Construct ("to / when...")');
                if (cons.startsWith('ו') && surf.includes('ַ') && cons.length >= 3) {
                    notes.push('Narrative Sequence ("And then...")');
                } else if (m.hasVav || cons.startsWith('ו')) {
                    notes.push('Prefix וְ ("And / Also")');
                }
                if (/^[וו]?ב/.test(cons) && cons.length >= 3 && !(lemma && normalizeHebrewConsonants(lemma).startsWith('ב'))) {
                    notes.push('Prefix בְּ ("In / With / By")');
                }
                if (/^[וו]?ל/.test(cons) && cons.length >= 3 && !(lemma && normalizeHebrewConsonants(lemma).startsWith('ל'))) {
                    notes.push('Prefix לְ ("To / For")');
                }
                if (/^[וו]?מ/.test(cons) && cons.length >= 3 && !(lemma && normalizeHebrewConsonants(lemma).startsWith('מ'))) {
                    notes.push('Prefix מִן ("From / Out of")');
                }
                if (m.hasArticle || (/^[וו]?ה/.test(cons) && cons.length >= 3 && !(lemma && normalizeHebrewConsonants(lemma).startsWith('ה')))) {
                    notes.push('Prefix הַ ("The" — definite article)');
                }
                if (cons.endsWith('ים') && cons.length >= 4 && !(lemma && normalizeHebrewConsonants(lemma).endsWith('ים'))) {
                    notes.push('Plural ending (-îm, "more than one")');
                } else if (cons.endsWith('ות') && cons.length >= 4) {
                    notes.push('Plural ending (-ôt)');
                }
                return notes.join(' · ');
            }
        }

        function getChapterOccurrencesForRoot(strongs, lemma) {
            const contentEl = document.getElementById('parallelOriginalContent');
            if (!contentEl) return { count: 0, verses: [] };
            const allTokens = Array.from(contentEl.querySelectorAll('.orig-word-token'));
            const matchedVerses = new Set();
            let count = 0;
            allTokens.forEach(tok => {
                const tStrong = tok.dataset.strongs || '';
                const tLemma = tok.dataset.lemma || '';
                if ((strongs && tStrong === strongs) || (!strongs && lemma && tLemma === lemma)) {
                    count++;
                    if (tok.dataset.verseNum) matchedVerses.add(parseInt(tok.dataset.verseNum, 10));
                }
            });
            return {
                count,
                verses: Array.from(matchedVerses).sort((a, b) => a - b)
            };
        }

        let currentOccurrencesModalState = null;

        function clearEditorThemeWordSpans() {
            if (!editor) return;
            editor.querySelectorAll('span.sg-theme-word-hl').forEach(span => {
                const parent = span.parentNode;
                while (span.firstChild) parent.insertBefore(span.firstChild, span);
                span.remove();
                if (parent && parent.normalize) parent.normalize();
            });
            editor.querySelectorAll('.theme-verse-left-glow').forEach(el => el.classList.remove('theme-verse-left-glow'));
        }

        function clearChapterRootThemeHighlight() {
            activeThemeRootCode = '';
            const contentEl = document.getElementById('parallelOriginalContent');
            if (contentEl) {
                contentEl.querySelectorAll('.orig-word-theme-match').forEach(el => el.classList.remove('orig-word-theme-match'));
            }
            clearEditorThemeWordSpans();
        }

        function findBestEnglishWordsForOriginalTokens(verseBlocks, matchedOrigTokens) {
            if (!verseBlocks || verseBlocks.length === 0 || !matchedOrigTokens || matchedOrigTokens.length === 0) return [];

            // Collect all English word ranges in the verse's DOM blocks
            const wordCandidates = [];
            verseBlocks.forEach(blk => {
                const walker = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, null, false);
                let tNode;
                while ((tNode = walker.nextNode())) {
                    const txt = tNode.nodeValue || '';
                    const wRegex = /[a-zA-Z’'-]+/g;
                    let m;
                    while ((m = wRegex.exec(txt)) !== null) {
                        wordCandidates.push({
                            node: tNode,
                            start: m.index,
                            end: m.index + m[0].length,
                            word: m[0]
                        });
                    }
                }
            });

            if (wordCandidates.length === 0) return [];

            const chosenIndices = new Set();
            matchedOrigTokens.forEach(tokEl => {
                const glossStr = (tokEl.dataset.gloss || '').toLowerCase();
                const wordIdx = parseInt(tokEl.dataset.wordIdx || '0', 10);
                const totalWords = Math.max(1, parseInt(tokEl.dataset.totalWords || '1', 10));
                const relPos = totalWords > 1 ? (wordIdx / (totalWords - 1)) : 0.5;

                let bestIdx = -1;
                let bestScore = -1;

                wordCandidates.forEach((cand, idx) => {
                    const cleanW = cand.word.toLowerCase().replace(/[^a-z]/g, '');
                    if (cleanW.length < 2) return;
                    const candRelPos = wordCandidates.length > 1 ? (idx / (wordCandidates.length - 1)) : 0.5;
                    const posProx = 1 - Math.abs(candRelPos - relPos);
                    const terms = new Set(getEnglishSearchTerms(cleanW));
                    if (englishFunctionWordGlosses[cleanW]) {
                        englishFunctionWordGlosses[cleanW].forEach(t => terms.add(t));
                    }
                    let score = 0;
                    for (const t of terms) {
                        if (t.length >= 2 && new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(glossStr)) {
                            score = Math.max(score, 100 + posProx * 25);
                        }
                    }
                    // Penalize already-chosen index slightly if multiple occurrences exist in the same verse
                    if (chosenIndices.has(idx)) score -= 45;
                    if (score > bestScore) {
                        bestScore = score;
                        bestIdx = idx;
                    }
                });

                if (bestIdx === -1 || bestScore <= 0) {
                    bestIdx = Math.min(wordCandidates.length - 1, Math.max(0, Math.round(relPos * (wordCandidates.length - 1))));
                }
                if (bestIdx >= 0 && wordCandidates[bestIdx]) {
                    chosenIndices.add(bestIdx);
                }
            });

            return Array.from(chosenIndices).sort((a, b) => b - a).map(i => wordCandidates[i]);
        }

        function highlightEnglishWordsInHtmlString(verseText, targetWords) {
            if (!verseText) return '';
            const escaped = escapeHtmlText(verseText);
            if (!targetWords || targetWords.length === 0) return escaped;
            const uniqueWords = Array.from(new Set(targetWords.map(w => w.replace(/[^a-zA-Z’'-]/g, '')).filter(w => w.length >= 2)));
            if (uniqueWords.length === 0) return escaped;
            const pattern = uniqueWords.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
            return escaped.replace(new RegExp(`(\\b(?:${pattern})\\b)`, 'gi'), '<mark class="sg-theme-word-modal">$1</mark>');
        }

        function toggleChapterRootThemeHighlight(strongs, lemma) {
            const contentEl = document.getElementById('parallelOriginalContent');
            if (!contentEl) return;
            const targetKey = strongs || lemma || '';
            if (!targetKey) return;

            // Clear previous theme highlights in both panes
            contentEl.querySelectorAll('.orig-word-theme-match').forEach(el => el.classList.remove('orig-word-theme-match'));
            clearEditorThemeWordSpans();

            activeThemeRootCode = targetKey;

            const [bookNum, chapNum] = (currentParallelChapKey || '1_1').split('_').map(Number);
            const tokensByVerse = new Map();
            let sampleToken = null;

            contentEl.querySelectorAll('.orig-word-token').forEach(tok => {
                const isMatch = (strongs && tok.dataset.strongs === strongs) || (!strongs && lemma && tok.dataset.lemma === lemma);
                if (isMatch) {
                    if (!sampleToken) sampleToken = tok;
                    tok.classList.add('orig-word-theme-match');
                    const vNum = parseInt(tok.dataset.verseNum || '1', 10);
                    if (!tokensByVerse.has(vNum)) tokensByVerse.set(vNum, []);
                    tokensByVerse.get(vNum).push(tok);
                }
            });

            // Highlight matching English words right in the main #flowEditor behind the popup
            const matchedWordsByVerse = new Map();
            if (editor && tokensByVerse.size > 0) {
                tokensByVerse.forEach((origToks, vNum) => {
                    const verseBlocks = Array.from(editor.querySelectorAll(
                        `div[data-book-num="${bookNum}"][data-chapter-num="${chapNum}"][data-verse-num="${vNum}"]:not(.lex-chapter-banner)`
                    ));
                    verseBlocks.forEach(blk => blk.classList.add('theme-verse-left-glow'));

                    const matchedCands = findBestEnglishWordsForOriginalTokens(verseBlocks, origToks);
                    const wordsForThisVerse = [];
                    matchedCands.forEach(cand => {
                        wordsForThisVerse.push(cand.word);
                        try {
                            const r = document.createRange();
                            r.setStart(cand.node, cand.start);
                            r.setEnd(cand.node, cand.end);
                            const span = document.createElement('span');
                            span.className = 'sg-theme-word-hl';
                            r.surroundContents(span);
                        } catch (e) {}
                    });
                    matchedWordsByVerse.set(vNum, wordsForThisVerse.reverse());
                });
            }

            // Open the Repeated Word & Context Explorer Popup Window
            openWordOccurrencesModal(bookNum, chapNum, strongs, lemma, sampleToken, tokensByVerse, matchedWordsByVerse);
        }

        function openWordOccurrencesModal(bookNum, chapNum, strongs, lemma, sampleToken, tokensByVerse, matchedWordsByVerse) {
            const modal = document.getElementById('wordOccurrencesModal');
            if (!modal) return;

            const bookObj = bibleBooksList[bookNum - 1] || { name: 'Genesis', num: 1 };
            const isOt = bookNum <= 39;
            const surf = sampleToken ? (sampleToken.dataset.surface || lemma) : lemma;
            const xlit = sampleToken ? (sampleToken.dataset.translit || '') : '';
            const gloss = sampleToken ? (sampleToken.dataset.gloss || '') : '';
            const shortGloss = gloss.split(';').slice(0, 3).join('; ').slice(0, 110);
            const phonetic = formatEasyPhonetic(xlit, lemma || surf);

            let totalCount = 0;
            tokensByVerse.forEach(arr => { totalCount += arr.length; });

            // Collect all verses of this chapter (both English and Original) for instant context display
            const allChapEnglishVerses = new Map();
            if (editor) {
                const chapBlocks = Array.from(editor.querySelectorAll(
                    `div[data-book-num="${bookNum}"][data-chapter-num="${chapNum}"]:not(.lex-chapter-banner)`
                ));
                chapBlocks.forEach(blk => {
                    const vNum = parseInt(blk.dataset.verseNum || '1', 10);
                    const prev = allChapEnglishVerses.get(vNum) || '';
                    allChapEnglishVerses.set(vNum, (prev ? prev + ' ' : '') + (blk.textContent || '').trim());
                });
            }

            currentOccurrencesModalState = {
                bookNum,
                chapNum,
                bookName: bookObj.name,
                isOt,
                strongs,
                lemma: lemma || surf,
                surf,
                xlit,
                phonetic,
                shortGloss,
                totalCount,
                tokensByVerse,
                matchedWordsByVerse,
                allChapEnglishVerses,
                globalContextRadius: 0,
                cardContextRadiusMap: {}
            };

            const titleEl = document.getElementById('occModalTitle');
            const badgeEl = document.getElementById('occModalCountBadge');
            const subEl = document.getElementById('occModalSubtitle');
            const pronBtn = document.getElementById('occModalPronounceBtn');
            const pronLabel = document.getElementById('occModalPronounceLabel');
            const lexBtn = document.getElementById('occModalOpenLexiconBtn');

            if (titleEl) {
                titleEl.innerHTML = `<span class="font-serif text-xl mr-1.5" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(lemma || surf)}</span> ${phonetic ? `<span class="text-sm font-normal italic text-gray-500 dark:text-gray-400">("${escapeHtmlText(phonetic)}")</span>` : ''} ${strongs ? `<span class="px-2 py-0.5 text-xs font-mono font-bold rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 ml-1">${escapeHtmlText(strongs)}</span>` : ''}`;
            }
            if (badgeEl) {
                badgeEl.textContent = `Used ${totalCount}× in ${bookObj.name} ${chapNum}`;
            }
            if (subEl) {
                subEl.textContent = shortGloss ? `Core Meaning: ${shortGloss}` : `Showing all occurrences in ${bookObj.name} ${chapNum} with highlighted English & Original words`;
            }
            if (pronLabel) {
                pronLabel.textContent = phonetic ? `Pronounce "${phonetic}"` : 'Listen';
            }
            if (pronBtn) {
                pronBtn.onclick = () => speakOriginalWord(lemma || surf, xlit, isOt);
            }
            if (lexBtn) {
                lexBtn.onclick = () => {
                    closeWordOccurrencesModal();
                    if (isOt) openBdbModal(strongs || lemma || surf);
                    else openThayersModal(strongs || lemma || surf);
                };
            }

            if (modal.parentElement !== document.body) document.body.appendChild(modal);
            modal.style.setProperty('z-index', '2147483565', 'important');
            if (!modal.dataset.lfBackdropBound) {
                modal.dataset.lfBackdropBound = '1';
                modal.addEventListener('click', (ev) => {
                    if (ev.target === modal) closeWordOccurrencesModal();
                });
            }
            setGlobalOccurrencesContextRadius(0);
            modal.classList.remove('hidden');
        }

        function closeWordOccurrencesModal() {
            const modal = document.getElementById('wordOccurrencesModal');
            if (modal) modal.classList.add('hidden');
            clearEditorThemeWordSpans();
        }

        function setGlobalOccurrencesContextRadius(radius) {
            if (!currentOccurrencesModalState) return;
            currentOccurrencesModalState.globalContextRadius = radius;
            currentOccurrencesModalState.cardContextRadiusMap = {};

            [0, 1, 2, 4].forEach(r => {
                const btn = document.getElementById(`occCtxBtn_${r}`);
                if (btn) {
                    btn.className = (r === radius)
                        ? 'px-2.5 py-1 rounded-md font-bold bg-amber-500 text-white shadow-sm transition cursor-pointer'
                        : 'px-2.5 py-1 rounded-md font-semibold bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-amber-500 hover:text-white transition cursor-pointer';
                }
            });

            renderWordOccurrencesModalCards();
        }

        function toggleSingleCardContextRadius(verseNum) {
            if (!currentOccurrencesModalState) return;
            const map = currentOccurrencesModalState.cardContextRadiusMap;
            const currentR = (map[verseNum] !== undefined) ? map[verseNum] : currentOccurrencesModalState.globalContextRadius;
            // Cycle: 0 -> 2 -> 4 -> 0
            map[verseNum] = (currentR === 0) ? 2 : (currentR === 2 ? 4 : 0);
            renderWordOccurrencesModalCards();
        }

        function renderWordOccurrencesModalCards() {
            const container = document.getElementById('occModalCardsContainer');
            if (!container || !currentOccurrencesModalState) return;

            const {
                bookNum,
                chapNum,
                bookName,
                isOt,
                strongs,
                lemma,
                tokensByVerse,
                matchedWordsByVerse,
                allChapEnglishVerses,
                globalContextRadius,
                cardContextRadiusMap
            } = currentOccurrencesModalState;

            const contentEl = document.getElementById('parallelOriginalContent');
            const verseNums = Array.from(tokensByVerse.keys()).sort((a, b) => a - b);
            const allChapVerseNums = Array.from(allChapEnglishVerses.keys()).sort((a, b) => a - b);
            const minChapV = allChapVerseNums.length > 0 ? allChapVerseNums[0] : 1;
            const maxChapV = allChapVerseNums.length > 0 ? allChapVerseNums[allChapVerseNums.length - 1] : 50;

            container.innerHTML = '';

            verseNums.forEach(vNum => {
                const matchedOrigToks = tokensByVerse.get(vNum) || [];
                const matchedEngWords = matchedWordsByVerse.get(vNum) || [];
                const engText = allChapEnglishVerses.get(vNum) || '';
                const highlightedEngHtml = highlightEnglishWordsInHtmlString(engText, matchedEngWords);

                // Build highlighted Original language verse preview
                let origPreviewHtml = '';
                if (contentEl) {
                    const verseToks = Array.from(contentEl.querySelectorAll(`.orig-word-token[data-verse-num="${vNum}"]`));
                    origPreviewHtml = verseToks.map(t => {
                        const isHit = (strongs && t.dataset.strongs === strongs) || (!strongs && lemma && t.dataset.lemma === lemma);
                        const s = escapeHtmlText(t.dataset.surface || '');
                        return isHit
                            ? `<mark class="sg-theme-word-modal">${s}</mark>`
                            : `<span>${s}</span>`;
                    }).join(' ');
                }

                const ctxRadius = (cardContextRadiusMap[vNum] !== undefined) ? cardContextRadiusMap[vNum] : globalContextRadius;
                let contextSectionHtml = '';

                if (ctxRadius > 0) {
                    const startV = Math.max(minChapV, vNum - ctxRadius);
                    const endV = Math.min(maxChapV, vNum + ctxRadius);
                    const ctxRows = [];

                    for (let cv = startV; cv <= endV; cv++) {
                        const cText = allChapEnglishVerses.get(cv) || '';
                        if (!cText) continue;
                        const isTarget = (cv === vNum);
                        const cWords = matchedWordsByVerse.get(cv) || [];
                        const renderedText = isTarget || cWords.length > 0
                            ? highlightEnglishWordsInHtmlString(cText, cWords.length > 0 ? cWords : matchedEngWords)
                            : escapeHtmlText(cText);

                        ctxRows.push(`
                            <div class="py-1.5 px-3 rounded-lg ${isTarget ? 'bg-amber-50/90 dark:bg-amber-950/35 border-l-4 border-amber-500 font-medium text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}">
                                <span class="font-mono text-[11px] font-bold ${isTarget ? 'text-amber-700 dark:text-amber-300' : 'text-gray-400 dark:text-gray-500'} mr-1.5">v${cv}</span>
                                <span class="font-serif text-base leading-relaxed">${renderedText}</span>
                            </div>
                        `);
                    }

                    contextSectionHtml = `
                        <div class="mt-3 pt-3 border-t border-amber-200/70 dark:border-zinc-700 bg-gray-50/80 dark:bg-zinc-900/70 rounded-xl p-3 space-y-1">
                            <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1 px-1">
                                <span><i class="fa-solid fa-book-open-reader mr-1.5"></i>Surrounding Passage Context (${bookName} ${chapNum}:${startV}–${endV})</span>
                                <div class="flex items-center space-x-2">
                                    ${ctxRadius < 5 ? `<button type="button" onclick="currentOccurrencesModalState.cardContextRadiusMap[${vNum}] = ${ctxRadius + 2}; renderWordOccurrencesModalCards();" class="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 hover:bg-amber-500 hover:text-white transition cursor-pointer">+ More Verses (&plusmn;${ctxRadius + 2})</button>` : ''}
                                    <button type="button" onclick="currentOccurrencesModalState.cardContextRadiusMap[${vNum}] = 0; renderWordOccurrencesModalCards();" class="text-gray-400 hover:text-red-500 transition cursor-pointer">Hide Context</button>
                                </div>
                            </div>
                            ${ctxRows.join('')}
                        </div>
                    `;
                }

                const matchedSummaryBadge = matchedEngWords.length > 0
                    ? `<span class="px-2 py-0.5 text-xs font-bold rounded bg-amber-100 dark:bg-amber-950/90 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700">English: "${escapeHtmlText(Array.from(new Set(matchedEngWords)).join('", "'))}"</span>`
                    : '';

                const card = document.createElement('div');
                card.className = 'p-4 rounded-xl bg-white/95 dark:bg-zinc-800/95 border border-amber-300/80 dark:border-amber-700/60 shadow-sm space-y-2.5';
                card.innerHTML = `
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-zinc-700/70">
                        <div class="flex items-center flex-wrap gap-2">
                            <span class="px-2.5 py-0.5 rounded-md font-mono text-xs font-bold bg-amber-500 text-white shadow-sm">${escapeHtmlText(bookName)} ${chapNum}:${vNum}</span>
                            ${matchedSummaryBadge}
                            <span class="text-xs text-gray-500 dark:text-gray-400 font-serif" dir="${isOt ? 'rtl' : 'ltr'}">&larr; ${matchedOrigToks.map(t => escapeHtmlText(t.dataset.surface || '')).join(', ')}</span>
                        </div>
                        <div class="flex items-center space-x-2">
                            <button type="button" onclick="toggleSingleCardContextRadius(${vNum})" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition flex items-center space-x-1.5 cursor-pointer ${ctxRadius > 0 ? 'bg-amber-500 text-white border-amber-600 shadow-sm' : 'bg-amber-50 dark:bg-zinc-900 hover:bg-amber-500 hover:text-white text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'}" title="Display surrounding verses before and after ${bookName} ${chapNum}:${vNum}">
                                <i class="fa-solid fa-arrows-up-down text-[10px]"></i>
                                <span>${ctxRadius > 0 ? `Context (&plusmn;${ctxRadius}v)` : '+ Context'}</span>
                            </button>
                            <button type="button" onclick="closeWordOccurrencesModal(); scrollToPassageInDocument({bookNum:${bookNum},chapter:${chapNum},startVerse:${vNum},endVerse:${vNum}}, true);" class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-xs font-semibold border border-indigo-200 dark:border-indigo-800 transition flex items-center space-x-1 cursor-pointer" title="Jump to ${bookName} ${chapNum}:${vNum} in your workspace">
                                <span>Jump to Verse</span>
                                <i class="fa-solid fa-arrow-right text-[10px]"></i>
                            </button>
                        </div>
                    </div>
                    <div class="font-serif text-lg leading-relaxed text-gray-900 dark:text-gray-100">${highlightedEngHtml}</div>
                    ${origPreviewHtml ? `<div class="font-serif ${isOt ? 'text-xl text-right' : 'text-base text-left'} leading-relaxed text-gray-600 dark:text-gray-300 pt-1 border-t border-gray-100/80 dark:border-zinc-700/50" dir="${isOt ? 'rtl' : 'ltr'}">${origPreviewHtml}</div>` : ''}
                    ${contextSectionHtml}
                `;
                container.appendChild(card);
            });
        }

        function buildPlainEnglishLexiconBanner(entry, isHebrew = false) {
            const info = extractPlainEnglishTakeaway(entry, isHebrew);
            const accentColor = isHebrew ? 'teal' : 'purple';
            const safeLemma = (entry.lemma || '').replace(/'/g, "\\'");
            const safeTranslit = (entry.translit || '').replace(/'/g, "\\'");

            // Check if this word appears in the currently loaded Side-by-Side chapter
            const occ = getChapterOccurrencesForRoot(entry.strongs || '', entry.lemma || '');
            let occVersesHTML = '';
            if (occ.count > 0 && currentParallelChapKey) {
                const [bNum, cNum] = currentParallelChapKey.split('_').map(Number);
                const bObj = bibleBooksList[bNum - 1];
                const bName = bObj ? bObj.name : '';
                const chips = occ.verses.map(v =>
                    `<button type="button" onclick="scrollToPassageInDocument({bookNum:${bNum},chapter:${cNum},startVerse:${v},endVerse:${v}}, true); ${isHebrew ? 'closeBdbModal()' : 'closeThayersModal()'};" class="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 hover:bg-amber-500 hover:text-white transition cursor-pointer" title="Jump to ${bName} ${cNum}:${v}">v${v}</button>`
                ).join(' ');
                const safeOccStrong = (entry.strongs || '').replace(/'/g, "\'");
                occVersesHTML = `
                    <div class="mt-2.5 pt-2.5 border-t border-${accentColor}-200/60 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span class="font-semibold text-gray-700 dark:text-gray-200"><i class="fa-solid fa-repeat text-amber-500 mr-1.5"></i>Repeated <strong>${occ.count}×</strong> in ${bName} ${cNum}:</span>
                        <div class="flex items-center flex-wrap gap-1.5">
                            ${chips}
                            <button type="button" onclick="toggleChapterRootThemeHighlight('${safeOccStrong}', '${safeLemma}')" class="px-2.5 py-0.5 text-[11px] font-bold rounded-lg bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition cursor-pointer inline-flex items-center space-x-1" title="Inspect all ${occ.count}× occurrences in ${bName} ${cNum} right on top of this Lexicon">
                                <i class="fa-solid fa-highlighter text-[10px]"></i>
                                <span>View Context Explorer &rarr;</span>
                            </button>
                        </div>
                    </div>
                `;
            }

            return `
                <div class="mb-4 p-3.5 rounded-xl bg-gradient-to-r from-${accentColor}-50/90 via-white to-indigo-50/70 dark:from-zinc-900 dark:via-zinc-900/95 dark:to-zinc-800 border border-${accentColor}-200 dark:border-${accentColor}-800/70 shadow-sm">
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div class="flex items-center space-x-2">
                            <span class="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-${accentColor}-600 text-white"><i class="fa-solid fa-user-graduate mr-1"></i>Plain-English Study Guide</span>
                            <span class="text-xs font-semibold text-gray-600 dark:text-gray-300">${escapeHtmlText(info.posPlain)}</span>
                        </div>
                        <button type="button" onclick="speakOriginalWord('${safeLemma}', '${safeTranslit}', ${isHebrew ? 'true' : 'false'})" class="px-2.5 py-1 rounded-lg bg-${accentColor}-100 dark:bg-${accentColor}-950/90 hover:bg-${accentColor}-600 hover:text-white text-${accentColor}-800 dark:text-${accentColor}-200 text-xs font-bold border border-${accentColor}-300 dark:border-${accentColor}-700 transition flex items-center space-x-1.5 cursor-pointer shadow-sm" title="Listen to pronunciation">
                            <i class="fa-solid fa-volume-high text-xs"></i>
                            <span>Pronounce${info.phonetic ? ': "' + escapeHtmlText(info.phonetic) + '"' : ''}</span>
                        </button>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs mt-1">
                        <div class="p-2.5 rounded-lg bg-white/85 dark:bg-zinc-800/80 border border-gray-200/70 dark:border-zinc-700">
                            <div class="text-[10px] font-bold uppercase tracking-wider text-${accentColor}-600 dark:text-${accentColor}-400 mb-0.5">Core Idea in Plain English</div>
                            <div class="text-gray-800 dark:text-gray-100 font-medium leading-relaxed">${escapeHtmlText(info.coreMeaning)}</div>
                        </div>
                        <div class="p-2.5 rounded-lg bg-white/85 dark:bg-zinc-800/80 border border-gray-200/70 dark:border-zinc-700">
                            <div class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-0.5">Common English Translations</div>
                            <div class="text-gray-700 dark:text-gray-200 leading-relaxed">${escapeHtmlText(info.commonTranslations || info.coreMeaning)}</div>
                        </div>
                    </div>
                    ${occVersesHTML}
                </div>
            `;
        }

        // Hinge-Word Detector: Maps clause-initial English connecting phrases to LexFlow Semantic Relations
        const hingeWordRules = [
            { regex: /^(therefore|thus|consequently|so\s+then|wherefore|for\s+this\s+reason)\b/i, word: 'Therefore', relation: 'Result', dot: '#ef4444', bg: 'rgba(239,68,68,0.16)', text: '#ef4444' },
            { regex: /^(so\s+that|in\s+order\s+that|that\s+he\s+might|that\s+they\s+might|that\s+you\s+may|to\s+the\s+end\s+that)\b/i, word: 'So that', relation: 'Purpose', dot: '#ef4444', bg: 'rgba(239,68,68,0.16)', text: '#ef4444' },
            { regex: /^(because|for|since|inasmuch\s+as)\b/i, word: 'For / Because', relation: 'Affirmation', dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)', text: '#3b82f6' },
            { regex: /^(by\s+means\s+of|through|by\s+[a-z]+ing|with)\b/i, word: 'By / Through', relation: 'Means/Manner', dot: '#3b82f6', bg: 'rgba(59,130,246,0.16)', text: '#3b82f6' },
            { regex: /^(but|yet|nevertheless|however|on\s+the\s+other\s+hand)\b/i, word: 'But / Yet', relation: 'Contrary', dot: '#991b1b', bg: 'rgba(153,27,27,0.22)', text: '#e11d48' },
            { regex: /^(although|though|even\s+though|even\s+if)\b/i, word: 'Although', relation: 'Concessive', dot: '#991b1b', bg: 'rgba(153,27,27,0.22)', text: '#e11d48' },
            { regex: /^(and\s+then|and|moreover|furthermore|likewise|also)\b/i, word: 'And / Series', relation: 'Coordinate', dot: '#22c55e', bg: 'rgba(34,197,94,0.16)', text: '#22c55e' }
        ];

        function detectClauseHingeSuggestion(text) {
            if (!text) return null;
            const cleaned = text.replace(/^[“"'‘’\s\d\.:;,-]+/, '').trim();
            for (const rule of hingeWordRules) {
                const m = cleaned.match(rule.regex);
                if (m) {
                    return {
                        matchedWord: m[1],
                        relation: rule.relation,
                        dot: rule.dot,
                        bg: rule.bg,
                        text: rule.text
                    };
                }
            }
            return null;
        }

        function toggleHingeWordSpotlight() {
            isHingeWordGuideActive = !isHingeWordGuideActive;
            const badge = document.getElementById('hingeWordToggleBadge');
            if (badge) {
                badge.textContent = isHingeWordGuideActive ? 'On' : 'Off';
                badge.className = isHingeWordGuideActive
                    ? 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                    : 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-gray-400';
            }
            syncOverlayControls();
        }

        /* =========================================================================
           7-RULE ENGLISH GRAMMATICAL AUTO-SPLIT PHRASING ENGINE
           1. Prepositions (except 'of' — genitive)
           2. Appositives
           3. Participles along with their modifiers
           4. Non-complementary Infinitives (excludes complementary/verb-completion infinitives)
           5. Relative Clauses (excludes substantival relatives like "those who", "the one who", "all that")
           6. Lists (comma-separated series & correlatives)
           7. Coordinate Conjunctions (and, but, or, nor, yet, so)
           ========================================================================= */
        const LF_SPLIT_MULTI_WORD_PREPS = [
            'in the midst of', 'in the presence of', 'in the sight of', 'into the midst of',
            'in accordance with', 'for the sake of', 'on behalf of', 'in front of',
            'in spite of', 'by means of', 'as far as', 'according to', 'because of',
            'instead of', 'apart from', 'away from', 'out of', 'along with', 'together with',
            'prior to', 'contrary to', 'due to', 'next to', 'near to', 'close to',
            'up to', 'down to', 'as for', 'as to', 'from among', 'from before', 'from under', 'from within'
        ];

        const LF_SPLIT_PROTECTED_IDIOMS = [
            'once and for all', 'forever and ever', 'ever and ever', 'from time to time',
            'day by day', 'face to face', 'one by one', 'little by little', 'side by side',
            'hand in hand', 'more and more', 'again and again', 'now and then', 'here and there',
            'to and fro', 'up and down', 'in and out', 'back and forth', 'by and by'
        ];

        const LF_SPLIT_SINGLE_PREPS = new Set([
            'in', 'into', 'on', 'upon', 'onto', 'for', 'from', 'to', 'toward', 'towards',
            'with', 'without', 'by', 'through', 'throughout', 'among', 'amongst', 'between',
            'against', 'before', 'after', 'under', 'underneath', 'beneath', 'over', 'above',
            'around', 'about', 'concerning', 'regarding', 'unto', 'until', 'till', 'since',
            'beyond', 'beside', 'besides', 'near', 'at', 'within', 'across', 'along',
            'amid', 'amidst', 'behind', 'below', 'during', 'except', 'inside', 'outside', 'via'
        ]); // Explicitly excludes 'of' (genitive)

        const LF_SPLIT_PARTICLE_PRONE_PREPS = new Set([
            'in', 'out', 'up', 'down', 'off', 'on', 'over', 'away', 'back', 'forth', 'around', 'by', 'through'
        ]);

        const LF_SPLIT_COORD_CONJS = new Set(['and', 'but', 'or', 'nor', 'yet', 'so']);

        const LF_SPLIT_DETERMINERS = new Set([
            'the', 'a', 'an', 'this', 'that', 'these', 'those', 'my', 'our', 'your', 'his', 'her', 'its', 'their',
            'every', 'any', 'some', 'no', 'all', 'each', 'both', 'many', 'much', 'few', 'several', 'certain', 'such', 'other', 'another', 'own'
        ]);

        const LF_SPLIT_PRONOUNS = new Set([
            'i', 'me', 'you', 'he', 'him', 'she', 'her', 'it', 'we', 'us', 'they', 'them',
            'myself', 'yourself', 'yourselves', 'himself', 'herself', 'itself', 'ourselves', 'themselves',
            'everyone', 'anyone', 'someone', 'nobody', 'nothing', 'everything', 'anything', 'something',
            'whoever', 'whomever', 'whatever', 'whosoever', 'none', 'one', 'ones', 'whom', 'which', 'who'
        ]);

        const LF_SPLIT_BE_AND_AUX = new Set([
            'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
            'have', 'has', 'had', 'do', 'does', 'did',
            'will', 'shall', 'would', 'should', 'can', 'could', 'may', 'might', 'must'
        ]);

        const LF_SPLIT_NON_PARTICIPLE_ING = new Set([
            'king', 'thing', 'nothing', 'anything', 'something', 'everything', 'morning', 'evening',
            'beginning', 'offering', 'blessing', 'dwelling', 'building', 'understanding', 'meaning',
            'feeling', 'spring', 'ring', 'wing', 'sing', 'bring', 'string', 'sling', 'sting',
            'lightning', 'offspring', 'wedding', 'clothing', 'everlasting', 'ceiling', 'sibling',
            'footing', 'heading', 'timing', 'meeting', 'greeting', 'warning', 'during', 'according',
            'concerning', 'regarding', 'including', 'excluding', 'following', 'surrounding'
        ]);

        const LF_SPLIT_PARTICIPLE_MOD_ADVERBS = new Set([
            'not', 'never', 'always', 'still', 'already', 'now', 'also', 'even', 'only', 'just',
            'thus', 'so', 'well', 'once', 'long', 'ever', 'all', 'having', 'being', 'thereby', 'hereafter'
        ]);

        const LF_SPLIT_COMMON_PAST_PARTICIPLES = new Set([
            'loved', 'beloved', 'kept', 'called', 'delivered', 'designated', 'appointed', 'chosen',
            'written', 'born', 'begotten', 'sent', 'given', 'made', 'known', 'seen', 'heard', 'found',
            'led', 'driven', 'cast', 'slain', 'killed', 'bound', 'broken', 'spoken', 'taken', 'brought',
            'hidden', 'forgiven', 'risen', 'fallen', 'clothed', 'crucified', 'filled', 'sanctified',
            'justified', 'redeemed', 'saved', 'condemned', 'blessed', 'cursed', 'crowned', 'sealed',
            'rooted', 'grounded', 'built', 'established', 'united', 'reconciled', 'washed', 'cleansed',
            'poured', 'scattered', 'gathered', 'numbered', 'named', 'prepared', 'promised', 'preached',
            'proclaimed', 'revealed', 'taught', 'trained', 'tested', 'tried', 'tempted', 'troubled',
            'persecuted', 'afflicted', 'oppressed', 'humbled', 'exalted', 'glorified', 'raised', 'seated',
            'buried', 'pierced', 'wounded', 'crushed', 'torn', 'sworn', 'sown', 'grown', 'shown',
            'drawn', 'thrown', 'held', 'laid', 'set', 'put', 'left', 'sold', 'told', 'paid', 'said',
            'entrusted', 'dedicated', 'consecrated', 'anointed', 'ordained', 'destined', 'predestined',
            'created', 'formed', 'fashioned', 'marked', 'counted', 'reckoned', 'credited', 'declared',
            'judged', 'convicted', 'healed', 'restored', 'renewed', 'transformed', 'conformed', 'changed',
            'adopted', 'grafted', 'planted', 'refined', 'purified', 'perfected', 'completed', 'finished',
            'fulfilled', 'accomplished', 'obtained', 'received', 'accepted', 'rejected', 'despised',
            'hated', 'mocked', 'betrayed', 'arrested', 'seized', 'imprisoned', 'chained', 'stoned',
            'sacrificed', 'destroyed', 'devoured', 'consumed', 'burned', 'withered', 'overcome',
            'conquered', 'defeated', 'subdued', 'amazed', 'astonished', 'burdened', 'anchored', 'fixed',
            'founded', 'supported', 'upheld', 'sustained', 'strengthened', 'empowered', 'equipped',
            'dressed', 'arrayed', 'adorned', 'wrapped', 'covered', 'veiled', 'protected', 'guarded',
            'preserved', 'reserved', 'honored', 'praised', 'manifested', 'exposed', 'opened', 'closed',
            'divided', 'separated', 'joined', 'connected', 'attached', 'married', 'betrothed', 'abandoned',
            'forsaken', 'forgotten', 'remembered', 'recorded', 'done', 'gone', 'begun', 'sung',
            'hung', 'struck', 'stricken', 'smitten', 'beaten', 'eaten', 'forbidden', 'shaken', 'stolen',
            'woven', 'trodden', 'bitten', 'lifted', 'offered', 'suffered', 'moved', 'stirred', 'compelled'
        ]);

        const LF_SPLIT_COMPLEMENTARY_INF_TRIGGERS = new Set([
            'want', 'wants', 'wanted', 'wanting', 'wish', 'wishes', 'wished', 'wishing',
            'desire', 'desires', 'desired', 'desiring', 'long', 'longs', 'longed', 'longing',
            'hope', 'hopes', 'hoped', 'hoping', 'expect', 'expects', 'expected', 'expecting',
            'plan', 'plans', 'planned', 'planning', 'intend', 'intends', 'intended', 'intending',
            'mean', 'means', 'meant', 'try', 'tries', 'tried', 'trying',
            'attempt', 'attempts', 'attempted', 'seek', 'seeks', 'sought', 'seeking',
            'strive', 'strives', 'strove', 'striving', 'endeavor', 'endeavors', 'endeavored',
            'begin', 'begins', 'began', 'begun', 'beginning', 'start', 'starts', 'started',
            'continue', 'continues', 'continued', 'continuing', 'cease', 'ceases', 'ceased', 'stop', 'stopped',
            'fail', 'fails', 'failed', 'refuse', 'refuses', 'refused', 'decline', 'declined',
            'choose', 'chooses', 'chose', 'chosen', 'decide', 'decides', 'decided',
            'determine', 'determines', 'determined', 'resolve', 'resolved', 'agree', 'agreed',
            'consent', 'consented', 'promise', 'promises', 'promised', 'vow', 'vowed', 'swear', 'swore',
            'dare', 'dares', 'dared', 'fear', 'fears', 'feared', 'hesitate', 'hesitated',
            'learn', 'learns', 'learned', 'forget', 'forgets', 'forgot', 'forgotten',
            'remember', 'remembers', 'remembered', 'manage', 'managed', 'happen', 'happened',
            'seem', 'seems', 'seemed', 'appear', 'appears', 'appeared', 'tend', 'tends', 'tended',
            'claim', 'claims', 'claimed', 'pretend', 'pretended', 'deserve', 'deserves', 'deserved',
            'need', 'needs', 'needed', 'ought', 'have', 'has', 'had', 'used', 'going', 'about',
            'tell', 'tells', 'told', 'ask', 'asks', 'asked', 'beg', 'begs', 'begged',
            'urge', 'urges', 'urged', 'encourage', 'encourages', 'encouraged', 'encouraging',
            'exhort', 'exhorts', 'exhorted', 'warn', 'warns', 'warned',
            'command', 'commands', 'commanded', 'order', 'orders', 'ordered',
            'instruct', 'instructs', 'instructed', 'teach', 'teaches', 'taught', 'teaching',
            'persuade', 'persuaded', 'compel', 'compelled', 'force', 'forced',
            'cause', 'causes', 'caused', 'allow', 'allows', 'allowed', 'permit', 'permits', 'permitted',
            'forbid', 'forbids', 'forbade', 'help', 'helps', 'helped', 'enable', 'enables', 'enabled',
            'empower', 'empowered', 'invite', 'invited', 'call', 'calls', 'called',
            'summon', 'summoned', 'appoint', 'appointed', 'remind', 'reminds', 'reminded',
            'beseech', 'besought', 'implore', 'implored', 'entreat', 'entreated', 'charge', 'charged',
            'consider', 'considers', 'considered', 'count', 'counted', 'deem', 'deemed', 'suppose',
            'able', 'unable', 'worthy', 'unworthy', 'ready', 'willing', 'unwilling', 'eager', 'anxious',
            'afraid', 'ashamed', 'glad', 'happy', 'pleased', 'delighted', 'careful', 'quick', 'slow',
            'free', 'bound', 'fitting', 'proper', 'right', 'good', 'better', 'best', 'hard', 'difficult',
            'easy', 'impossible', 'possible', 'necessary', 'essential', 'lawful', 'unlawful',
            'effort', 'necessity', 'authority', 'power', 'time', 'zeal', 'opportunity', 'reason', 'way', 'privilege', 'how'
        ]);

        const LF_SPLIT_BASE_VERBS = new Set([
            'be', 'have', 'do', 'say', 'go', 'get', 'make', 'know', 'think', 'take', 'see', 'come', 'want',
            'look', 'use', 'find', 'give', 'tell', 'work', 'call', 'try', 'ask', 'need', 'feel', 'become',
            'leave', 'put', 'mean', 'keep', 'let', 'begin', 'seem', 'help', 'talk', 'turn', 'start', 'show',
            'hear', 'play', 'run', 'move', 'live', 'believe', 'hold', 'bring', 'happen', 'write', 'provide',
            'sit', 'stand', 'lose', 'pay', 'meet', 'include', 'continue', 'set', 'learn', 'change', 'lead',
            'understand', 'watch', 'follow', 'stop', 'create', 'speak', 'read', 'allow', 'add', 'spend',
            'grow', 'open', 'walk', 'win', 'offer', 'remember', 'love', 'consider', 'appear', 'buy', 'wait',
            'serve', 'die', 'send', 'expect', 'build', 'stay', 'fall', 'cut', 'reach', 'kill', 'remain',
            'save', 'remind', 'encourage', 'contend', 'exhort', 'preach', 'proclaim', 'teach', 'baptize',
            'pray', 'praise', 'worship', 'bless', 'curse', 'forgive', 'heal', 'cleanse', 'sanctify',
            'justify', 'redeem', 'deliver', 'destroy', 'judge', 'condemn', 'reign', 'rule', 'inherit',
            'enter', 'depart', 'return', 'arise', 'rise', 'ascend', 'descend', 'dwell', 'abide', 'obey',
            'trust', 'hope', 'rejoice', 'weep', 'mourn', 'repent', 'confess', 'deny', 'testify', 'witness',
            'bear', 'endure', 'suffer', 'perish', 'eat', 'drink', 'sleep', 'wake', 'cast', 'throw', 'pour',
            'fill', 'bind', 'loose', 'break', 'tear', 'burn', 'wash', 'anoint', 'crown', 'honor', 'glorify',
            'exalt', 'humble', 'submit', 'resist', 'fight', 'strive', 'labor', 'harvest', 'reap', 'sow',
            'plant', 'water', 'gather', 'scatter', 'divide', 'separate', 'unite', 'reconcile', 'restore',
            'renew', 'transform', 'conform', 'equip', 'strengthen', 'establish', 'guard', 'protect',
            'preserve', 'receive', 'accept', 'reject', 'despise', 'hate', 'fear', 'revere', 'declare',
            'announce', 'reveal', 'manifest', 'fulfill', 'accomplish', 'complete', 'finish', 'obtain',
            'attain', 'possess', 'share', 'partake', 'intercede', 'mediate', 'atone', 'repay', 'reward',
            'punish', 'avenge', 'rescue', 'free', 'release', 'ransom', 'sell', 'present', 'dedicate',
            'consecrate', 'commit', 'entrust', 'command', 'order', 'warn', 'rebuke', 'correct',
            'discipline', 'train', 'instruct', 'guide', 'direct', 'prepare', 'form', 'observe', 'supply', 'supplement', 'bestow', 'apply', 'multiply', 'confirm', 'stumble', 'escape', 'lack'
        ]);

        const LF_SPLIT_SUBSTANTIVAL_REL_ANTECEDENTS = new Set([
            'those', 'he', 'she', 'him', 'her', 'they', 'them', 'one', 'ones', 'all',
            'everyone', 'anyone', 'someone', 'none', 'any', 'some', 'many', 'few', 'each',
            'everybody', 'anybody', 'somebody', 'nobody', 'everything', 'anything', 'something', 'nothing',
            'that', 'things', 'man', 'person', 'people', 'woman', 'child'
        ]);

        const LF_SPLIT_REPORTING_VERBS = new Set([
            'know', 'knows', 'knew', 'knowing', 'say', 'says', 'said', 'saying', 'tell', 'tells', 'told',
            'believe', 'believes', 'believed', 'see', 'sees', 'saw', 'hear', 'hears', 'heard',
            'think', 'thinks', 'thought', 'remind', 'reminds', 'reminded', 'testify', 'testifies', 'testified',
            'confess', 'confesses', 'confessed', 'swear', 'swore', 'pray', 'prays', 'prayed',
            'hope', 'hopes', 'hoped', 'fear', 'fears', 'feared', 'consider', 'considers', 'considered',
            'remember', 'remembers', 'remembered', 'understand', 'understands', 'understood',
            'declare', 'declares', 'declared', 'write', 'wrote', 'written', 'show', 'shows', 'showed',
            'prove', 'proves', 'proved', 'realize', 'realized', 'recognize', 'recognized', 'learn', 'learned',
            'persuaded', 'convinced', 'sure', 'certain', 'aware', 'glad', 'thankful'
        ]);

        const LF_SPLIT_FINITE_VERBS = new Set([
            ...LF_SPLIT_BE_AND_AUX,
            'said', 'spoke', 'went', 'came', 'gave', 'took', 'made', 'knew', 'saw', 'heard', 'stood',
            'sat', 'fell', 'rose', 'cried', 'sent', 'built', 'kept', 'led', 'held', 'told', 'found',
            'considered', 'slipped', 'change', 'deny', 'rejoice', 'pray', 'give', 'love', 'loved',
            'hated', 'believed', 'trusted', 'walked', 'lived', 'died', 'wrote', 'read', 'preached',
            'taught', 'answered', 'asked', 'called', 'blessed', 'cursed', 'saved', 'destroyed',
            'forgave', 'healed', 'raised', 'seated', 'filled', 'poured', 'brought', 'carried', 'bore'
        ]);

        const LF_SPLIT_NON_ADVERB_LY = new Set([
            'only', 'holy', 'early', 'daily', 'lovely', 'friendly', 'heavenly', 'earthly', 'godly', 'ungodly',
            'manly', 'kingly', 'deadly', 'bodily', 'ghostly', 'lively', 'lonely', 'lowly', 'silly', 'folly',
            'belly', 'ally', 'rally', 'tally', 'family', 'supply', 'apply', 'reply', 'multiply'
        ]);

        const LF_SPLIT_NON_PP_ED = new Set([
            'indeed', 'need', 'seed', 'feed', 'heed', 'weed', 'speed', 'greed', 'creed', 'bleed',
            'breed', 'steed', 'reed', 'deed', 'bed', 'red', 'shed', 'sled', 'wed', 'wicked',
            'naked', 'sacred', 'hatred', 'kindred', 'hundred', 'beloved'
        ]);

        const LF_SPLIT_CLAUSE_RESUME_OPENERS = new Set([
            'i', 'we', 'you', 'he', 'she', 'they', 'it', 'there', 'here',
            'even', 'as', 'when', 'while', 'if', 'unless', 'although', 'though',
            'because', 'since', 'that', 'then', 'now', 'therefore', 'thus',
            'behold', 'lo', 'truly', 'surely', 'indeed', 'let', 'may'
        ]);

        function splitEnglishVerseByGrammarRules(rawText) {
            const textStr = String(rawText || '').trim();
            if (!textStr) return [];

            // Tokenize preserving exact surface punctuation
            const tokens = [];
            const rawMatches = textStr.match(/\S+/g) || [];
            for (let i = 0; i < rawMatches.length; i++) {
                const raw = rawMatches[i];
                const leadM = raw.match(/^["“'‘(\[^]+/);
                const lead = leadM ? leadM[0] : '';
                const trailM = raw.match(/[.,;:!?—–"”'’)\]]+$/);
                const trail = trailM ? trailM[0] : '';
                const coreEnd = trail ? (raw.length - trail.length) : raw.length;
                const clean = raw.slice(lead.length, Math.max(lead.length, coreEnd));
                const lower = clean.toLowerCase().replace(/[^a-z'-]/g, '');
                tokens.push({
                    raw,
                    clean,
                    lower,
                    hasComma: trail.includes(','),
                    hasSemiColon: /[;:—]/.test(trail),
                    hasSentEnd: /[.?!]/.test(trail),
                    isCap: Boolean(clean && /[A-Z]/.test(clean[0]))
                });
            }

            const n = tokens.length;
            if (n < 3) return [{ text: textStr, level: 0, kind: 'main', relation: '' }];

            const lows = tokens.map(t => t.lower);
            const isLyAdv = (w) => w && w.length >= 5 && w.endsWith('ly') && !LF_SPLIT_NON_ADVERB_LY.has(w);

            const isInfinitiveAt = (idx) => {
                if (idx >= n - 1 || lows[idx] !== 'to') return false;
                const nxt = tokens[idx + 1];
                const nl = nxt.lower;
                if (!nl || LF_SPLIT_DETERMINERS.has(nl) || LF_SPLIT_PRONOUNS.has(nl) || LF_SPLIT_SINGLE_PREPS.has(nl) || nl === 'of') return false;
                if (nxt.isCap && !LF_SPLIT_BASE_VERBS.has(nl)) return false;
                if (isLyAdv(nl) && idx + 2 < n && LF_SPLIT_BASE_VERBS.has(lows[idx + 2])) return true;
                if (LF_SPLIT_BASE_VERBS.has(nl)) return true;
                if (idx + 2 < n && !nxt.hasComma && !nxt.hasSentEnd) {
                    const n2 = lows[idx + 2];
                    if (['me','you','him','her','us','them','it','the','a','an','his','our','your','my','their','this','that','all','for','in','with','against','into','out','up','down','away','back'].includes(n2)) {
                        if (!nl.endsWith('s') && !nl.endsWith('ness') && !nl.endsWith('tion') && !nl.endsWith('ment')) return true;
                    }
                }
                return false;
            };

            const isComplementaryInfinitive = (toIdx) => {
                if (toIdx >= 2 && lows[toIdx - 2] === 'in' && lows[toIdx - 1] === 'order') return false;
                if (toIdx >= 2 && lows[toIdx - 2] === 'so' && lows[toIdx - 1] === 'as') return false;
                for (let back = 1; back <= 5; back++) {
                    const bi = toIdx - back;
                    if (bi < 0) break;
                    const bt = tokens[bi];
                    if (bt.hasComma || bt.hasSemiColon || bt.hasSentEnd) break;
                    const bl = bt.lower;
                    if (LF_SPLIT_SINGLE_PREPS.has(bl) && bl !== 'about') break;
                    if (LF_SPLIT_COORD_CONJS.has(bl)) break;
                    if (LF_SPLIT_COMPLEMENTARY_INF_TRIGGERS.has(bl)) return true;
                }
                return false;
            };

            const isPresentParticipleAt = (idx) => {
                const low = lows[idx];
                if (!low || low.length < 5 || !low.endsWith('ing') || LF_SPLIT_NON_PARTICIPLE_ING.has(low) || idx === 0) return false;
                const prev = tokens[idx - 1];
                const pl = prev.lower;
                if (!prev.hasComma && (LF_SPLIT_DETERMINERS.has(pl) || ['great','new','good','evil','holy','true','first','last','living','everlasting'].includes(pl))) return false;
                if (!prev.hasComma && (LF_SPLIT_SINGLE_PREPS.has(pl) || pl === 'of')) return false;
                let j = idx - 1, steps = 0;
                while (j >= 0 && steps < 3 && !tokens[j].hasComma && !tokens[j].hasSemiColon) {
                    const jl = lows[j];
                    if (['am','is','are','was','were','be','been','keep','keeps','kept','continue','continued','begin','began','stop','stopped','cease','ceased'].includes(jl)) {
                        return false;
                    }
                    if (LF_SPLIT_PARTICIPLE_MOD_ADVERBS.has(jl) || isLyAdv(jl)) {
                        j--; steps++; continue;
                    }
                    break;
                }
                return true;
            };

            const isPastParticipleClauseAt = (idx) => {
                const t = tokens[idx];
                const low = t.lower;
                const isPpWord = LF_SPLIT_COMMON_PAST_PARTICIPLES.has(low) || (low.length >= 5 && low.endsWith('ed') && !LF_SPLIT_NON_PP_ED.has(low));
                if (!isPpWord || idx === 0) return false;

                let modStart = idx;
                while (modStart > 0 && !tokens[modStart - 1].hasComma && !tokens[modStart - 1].hasSemiColon) {
                    const ml = lows[modStart - 1];
                    if (['not','never','already','always','still','once','newly','well','long','also','even'].includes(ml) || isLyAdv(ml)) {
                        modStart--;
                    } else break;
                }
                if (modStart === 0) return false;
                const before = tokens[modStart - 1];
                const bl = before.lower;

                if (!before.hasComma && (LF_SPLIT_BE_AND_AUX.has(bl) || ['having','get','gets','got'].includes(bl))) return false;
                if (!before.hasComma && LF_SPLIT_DETERMINERS.has(bl)) return false;
                if (!before.hasComma && (LF_SPLIT_PRONOUNS.has(bl) || ['who','which','that','what'].includes(bl))) return false;

                if (before.hasComma || before.hasSemiColon) return true;

                if (!before.isCap && !LF_SPLIT_COORD_CONJS.has(bl) && !LF_SPLIT_SINGLE_PREPS.has(bl) && bl !== 'of') {
                    const hasNpHead = (modStart - 2 >= 0 && (LF_SPLIT_DETERMINERS.has(lows[modStart - 2]) || LF_SPLIT_SINGLE_PREPS.has(lows[modStart - 2]) || lows[modStart - 2] === 'of')) ||
                                      (modStart - 3 >= 0 && LF_SPLIT_DETERMINERS.has(lows[modStart - 3]));
                    if (hasNpHead && LF_SPLIT_COMMON_PAST_PARTICIPLES.has(low)) {
                        const nxtLow = (idx + 1 < n) ? lows[idx + 1] : '';
                        if (idx === n - 1 || t.hasComma || t.hasSentEnd || LF_SPLIT_SINGLE_PREPS.has(nxtLow) || ['of','once','long','forever','together','down','up','out','away','back','there','here'].includes(nxtLow) || isLyAdv(nxtLow)) {
                            return true;
                        }
                    }
                }
                return false;
            };

            // Protect indivisible idioms and multi-word prepositions / purpose openers
            const protectedBreaks = new Set();
            const multiPrepStarts = new Map();
            const multiOpenerStarts = new Map();

            const matchPhraseAt = (i, wordsArr) => {
                if (i + wordsArr.length > n) return false;
                for (let k = 0; k < wordsArr.length; k++) {
                    if (lows[i + k] !== wordsArr[k]) return false;
                }
                return true;
            };

            LF_SPLIT_PROTECTED_IDIOMS.forEach(idiom => {
                const iw = idiom.split(' ');
                for (let i = 0; i <= n - iw.length; i++) {
                    if (matchPhraseAt(i, iw)) {
                        for (let k = i + 1; k < i + iw.length; k++) protectedBreaks.add(k);
                    }
                }
            });

            const sortedMultiPreps = LF_SPLIT_MULTI_WORD_PREPS.slice().sort((a, b) => b.split(' ').length - a.split(' ').length);
            sortedMultiPreps.forEach(mp => {
                const mw = mp.split(' ');
                for (let i = 0; i <= n - mw.length; i++) {
                    if (!protectedBreaks.has(i) && matchPhraseAt(i, mw)) {
                        multiPrepStarts.set(i, mw.length);
                        for (let k = i + 1; k < i + mw.length; k++) protectedBreaks.add(k);
                    }
                }
            });

            const multiOpeners = [
                [['in', 'order', 'to'], 'infinitive'],
                [['so', 'as', 'to'], 'infinitive'],
                [['in', 'order', 'that'], 'subord'],
                [['so', 'that'], 'subord'],
                [['but', 'also'], 'coord'],
                [['and', 'also'], 'coord'],
                [['and', 'yet'], 'coord'],
                [['and', 'then'], 'coord'],
                [['and', 'so'], 'coord'],
                [['or', 'else'], 'coord']
            ];
            multiOpeners.forEach(([mw, mkind]) => {
                for (let i = 0; i <= n - mw.length; i++) {
                    if (matchPhraseAt(i, mw)) {
                        multiOpenerStarts.set(i, { len: mw.length, kind: mkind });
                        for (let k = i + 1; k < i + mw.length; k++) protectedBreaks.add(k);
                    }
                }
            });

            const breaks = new Map();
            const addBreak = (idx, kind, priority = 1, relation = '', subKind = '') => {
                if (idx <= 0 || idx >= n || protectedBreaks.has(idx)) return;
                const existing = breaks.get(idx);
                if (!existing || priority > existing.priority) {
                    breaks.set(idx, { kind, priority, relation, subKind });
                }
            };

            // 0. Sentence & major clause punctuation
            for (let i = 1; i < n; i++) {
                if (tokens[i - 1].hasSentEnd || tokens[i - 1].hasSemiColon) {
                    addBreak(i, tokens[i - 1].hasSentEnd ? 'sentence' : 'major', 10);
                }
            }

            // Rule 6: Lists (3+ comma-separated items or 2+ short items followed by ", and/or/nor")
            const segments = [];
            let segStart = 0;
            for (let i = 0; i < n; i++) {
                if (tokens[i].hasComma || tokens[i].hasSemiColon || tokens[i].hasSentEnd || i === n - 1) {
                    segments.push({ s: segStart, e: i, hasComma: tokens[i].hasComma });
                    segStart = i + 1;
                }
            }
            let sIdx = 0;
            while (sIdx < segments.length) {
                const run = [segments[sIdx]];
                let k = sIdx + 1;
                while (k < segments.length) {
                    const prevSeg = run[run.length - 1];
                    const curSeg = segments[k];
                    if (!prevSeg.hasComma) break;
                    const curLen = curSeg.e - curSeg.s + 1;
                    const curFirst = lows[curSeg.s];
                    const maxItemLen = ['and', 'or', 'nor'].includes(curFirst) ? 5 : 4;
                    if (curLen <= maxItemLen) {
                        let hasFinite = false;
                        for (let x = curSeg.s; x <= curSeg.e; x++) {
                            if (LF_SPLIT_FINITE_VERBS.has(lows[x])) { hasFinite = true; break; }
                        }
                        if (!hasFinite || curLen <= 3) {
                            run.push(curSeg);
                            k++;
                            if (['and', 'or', 'nor'].includes(curFirst)) break;
                            continue;
                        }
                    }
                    break;
                }
                if (run.length >= 3) {
                    let nonPrepItems = 0;
                    for (let r = 1; r < run.length; r++) {
                        const fl = lows[run[r].s];
                        if (!LF_SPLIT_SINGLE_PREPS.has(fl) && !['who','which','that','although','though','because'].includes(fl)) {
                            nonPrepItems++;
                        }
                    }
                    if (nonPrepItems >= 2) {
                        for (let r = 1; r < run.length; r++) {
                            addBreak(run[r].s, 'list', 6, 'Series');
                        }
                    }
                    sIdx = k;
                } else {
                    sIdx++;
                }
            }

            // Helper: when a prepositional phrase is closed by a comma and a clause resumes,
            // break after that comma so the resumed clause returns to the parent indent level
            const checkPrepCommaClose = (prepStartIdx) => {
                if (protectedBreaks.has(prepStartIdx)) return;
                let k = prepStartIdx + (multiPrepStarts.get(prepStartIdx) || 1);
                while (k < n) {
                    if (tokens[k].hasSentEnd || tokens[k].hasSemiColon) return;
                    if (tokens[k].hasComma) {
                        const nxtIdx = k + 1;
                        if (nxtIdx >= n) return;
                        const nxtLow = lows[nxtIdx];
                        let looksLikeClause = LF_SPLIT_CLAUSE_RESUME_OPENERS.has(nxtLow)
                            || LF_SPLIT_BE_AND_AUX.has(nxtLow)
                            || LF_SPLIT_FINITE_VERBS.has(nxtLow)
                            || LF_SPLIT_BASE_VERBS.has(nxtLow);
                        if (!looksLikeClause) {
                            for (let scan = nxtIdx; scan < Math.min(n, nxtIdx + 6); scan++) {
                                const sl = lows[scan];
                                if (LF_SPLIT_BE_AND_AUX.has(sl) || LF_SPLIT_FINITE_VERBS.has(sl) || (sl.length >= 4 && sl.endsWith('ed') && !LF_SPLIT_NON_PP_ED.has(sl))) {
                                    looksLikeClause = true;
                                    break;
                                }
                                if (tokens[scan].hasComma || tokens[scan].hasSemiColon || tokens[scan].hasSentEnd) break;
                            }
                        }
                        if (looksLikeClause) {
                            addBreak(nxtIdx, 'prepResume', 3);
                        }
                        return;
                    }
                    if (k > prepStartIdx && !protectedBreaks.has(k) && (LF_SPLIT_SINGLE_PREPS.has(lows[k]) || LF_SPLIT_COORD_CONJS.has(lows[k]) || multiPrepStarts.has(k))) {
                        return;
                    }
                    k++;
                }
            };

            // Sentence-initial prepositional phrase closed by a comma (e.g. "In the beginning, God created...")
            if (multiPrepStarts.has(0) || (LF_SPLIT_SINGLE_PREPS.has(lows[0]) && !isInfinitiveAt(0))) {
                checkPrepCommaClose(0);
            }

            // Main pass: Rules 1, 2, 3, 4, 5, 7
            for (let i = 1; i < n; i++) {
                if (protectedBreaks.has(i)) continue;
                const t = tokens[i];
                const low = t.lower;
                const prev = tokens[i - 1];
                const pl = prev.lower;

                if (multiOpenerStarts.has(i)) {
                    const mo = multiOpenerStarts.get(i);
                    if (mo.kind === 'infinitive') addBreak(i, 'infinitive', 8, 'Purpose');
                    else if (mo.kind === 'coord') addBreak(i, 'coord', 7, 'Coordinate');
                    else addBreak(i, 'subord', 7, 'Purpose');
                    continue;
                }

                if (multiPrepStarts.has(i)) {
                    addBreak(i, 'prep', 7);
                    checkPrepCommaClose(i);
                    continue;
                }

                // Rule 7: Coordinate Conjunctions
                if (LF_SPLIT_COORD_CONJS.has(low)) {
                    if (low === 'so') {
                        if (prev.hasComma || prev.hasSemiColon) addBreak(i, 'coord', 7, 'Result');
                    } else {
                        const rel = (low === 'but' || low === 'yet') ? 'Contrary' : 'Coordinate';
                        let nxtSub = '';
                        if (i + 1 < n) {
                            const nl = lows[i + 1];
                            if (LF_SPLIT_COMMON_PAST_PARTICIPLES.has(nl) || isPresentParticipleAt(i + 1)) nxtSub = 'participle';
                            else if (['who', 'whom', 'whose', 'which'].includes(nl)) nxtSub = 'relative';
                            else if (LF_SPLIT_SINGLE_PREPS.has(nl) && !isInfinitiveAt(i + 1)) nxtSub = 'prep';
                        }
                        addBreak(i, 'coord', 7, rel, nxtSub);
                    }
                    continue;
                }

                // Rule 5: Relative Clauses UNLESS Substantivals
                if (['who', 'whom', 'whose', 'which', 'where', 'wherein', 'whereby', 'whereof', 'whereupon'].includes(low)) {
                    if (!prev.hasComma && (LF_SPLIT_SINGLE_PREPS.has(pl) || pl === 'of')) {
                        addBreak(i - 1, 'relative', 8);
                        protectedBreaks.add(i);
                        continue;
                    }
                    if (!prev.hasComma && LF_SPLIT_SUBSTANTIVAL_REL_ANTECEDENTS.has(pl)) continue;
                    if (!prev.hasComma && i >= 2 && pl === 'one' && ['the','no','each','every','any','some'].includes(lows[i - 2])) continue;
                    addBreak(i, 'relative', 7);
                    continue;
                }

                if (low === 'that') {
                    if (!prev.hasComma && !LF_SPLIT_SUBSTANTIVAL_REL_ANTECEDENTS.has(pl) && !LF_SPLIT_SINGLE_PREPS.has(pl) && pl !== 'of' && !LF_SPLIT_REPORTING_VERBS.has(pl) && !LF_SPLIT_DETERMINERS.has(pl) && !LF_SPLIT_PRONOUNS.has(pl)) {
                        const nxtLow = (i + 1 < n) ? lows[i + 1] : '';
                        const looksRelFollow = LF_SPLIT_BE_AND_AUX.has(nxtLow) || LF_SPLIT_PRONOUNS.has(nxtLow) || LF_SPLIT_FINITE_VERBS.has(nxtLow) || ['not','never','always'].includes(nxtLow) || (nxtLow.endsWith('s') && !['this','his','us','as','is','was'].includes(nxtLow));
                        if (looksRelFollow) {
                            let repNearby = false;
                            for (let x = Math.max(0, i - 3); x < i; x++) {
                                if (LF_SPLIT_REPORTING_VERBS.has(lows[x])) { repNearby = true; break; }
                            }
                            if (!repNearby) addBreak(i, 'relative', 5);
                        }
                    }
                    continue;
                }

                // Rule 4: Non-complementary Infinitives
                if (low === 'to' && isInfinitiveAt(i)) {
                    if (!isComplementaryInfinitive(i)) {
                        const bIdx = (i > 1 && pl === 'not' && !tokens[i - 2].hasComma) ? (i - 1) : i;
                        addBreak(bIdx, 'infinitive', 7, 'Purpose');
                    }
                    continue;
                }

                // Rule 1: Single-word Prepositions (EXCEPT 'of')
                if (LF_SPLIT_SINGLE_PREPS.has(low)) {
                    if (LF_SPLIT_PARTICLE_PRONE_PREPS.has(low) && !prev.hasComma) {
                        const nxtT = (i + 1 < n) ? tokens[i + 1] : null;
                        const nxtL = nxtT ? nxtT.lower : '';
                        const isAfterVerb = LF_SPLIT_FINITE_VERBS.has(pl) || LF_SPLIT_BASE_VERBS.has(pl) || pl.endsWith('ed') || pl.endsWith('ing');
                        const noNpAfter = !nxtT || t.hasComma || t.hasSemiColon || t.hasSentEnd || LF_SPLIT_COORD_CONJS.has(nxtL) || ['who','which','that','when','while','because','if','although','though'].includes(nxtL) || isLyAdv(nxtL);
                        if (isAfterVerb && noNpAfter) continue;
                    }
                    if (low === 'about' && i + 1 < n && lows[i + 1] === 'to' && isInfinitiveAt(i + 1)) continue;
                    const rel = (low === 'by' || low === 'through') ? 'Means/Manner' : '';
                    addBreak(i, 'prep', 6, rel);
                    checkPrepCommaClose(i);
                    continue;
                }

                // Rule 3: Participles along with their modifiers
                if (isPresentParticipleAt(i) || isPastParticipleClauseAt(i)) {
                    let bIdx = i;
                    while (bIdx > 1 && !tokens[bIdx - 1].hasComma && !tokens[bIdx - 1].hasSemiColon && !tokens[bIdx - 1].hasSentEnd) {
                        const ml = lows[bIdx - 1];
                        if (LF_SPLIT_PARTICIPLE_MOD_ADVERBS.has(ml) || isLyAdv(ml)) bIdx--;
                        else break;
                    }
                    addBreak(bIdx, 'participle', 6);
                    continue;
                }

                // Rule 2: Appositives (comma-set-off noun phrase with no finite verb)
                if (prev.hasComma && !LF_SPLIT_SINGLE_PREPS.has(low) && low !== 'of' && !LF_SPLIT_COORD_CONJS.has(low) && !['although','though','because','since','if','unless','while','when','whereas','for','who','whom','whose','which','that'].includes(low)) {
                    let endK = i;
                    while (endK < n - 1 && !tokens[endK].hasComma && !tokens[endK].hasSemiColon && !tokens[endK].hasSentEnd) {
                        const nl = lows[endK + 1];
                        if (LF_SPLIT_COORD_CONJS.has(nl) || ['who','whom','whose','which','that'].includes(nl)) break;
                        endK++;
                    }
                    let hasFiniteVerb = false;
                    for (let x = i; x <= endK; x++) {
                        if (LF_SPLIT_FINITE_VERBS.has(lows[x])) { hasFiniteVerb = true; break; }
                    }
                    const spanLen = endK - i + 1;
                    const startsWithSubjOrAdv = ['i','we','you','he','she','they','it','there','now','then','therefore','thus','however','moreover','indeed','truly','surely','behold','lo'].includes(low);
                    const isCoordAdjPair = (i >= 2 && LF_SPLIT_DETERMINERS.has(lows[i - 2]) && !LF_SPLIT_DETERMINERS.has(low) && !t.isCap && spanLen <= 2);
                    if (!hasFiniteVerb && !startsWithSubjOrAdv && !isCoordAdjPair && spanLen <= 8) {
                        if (['a','an','the','my','our','your','his','her','its','their','one'].includes(low) || t.isCap || spanLen >= 2) {
                            addBreak(i, 'appositive', 6, 'Apposition');
                            if (tokens[endK].hasComma && endK + 1 < n && !LF_SPLIT_COORD_CONJS.has(lows[endK + 1])) {
                                addBreak(endK + 1, 'resume', 4);
                            }
                        }
                    }
                }
            }

            // Prevent stranded coordinators ("and" + break at i+1 -> "and kept" / "and who deny" / "and in Christ")
            // and stranded multi-word subordinators ("so that" + "through these" -> "so that through these")
            const sortedBreakIdxs = Array.from(breaks.keys()).sort((a, b) => a - b);
            sortedBreakIdxs.forEach(idx => {
                if (!breaks.has(idx)) return;
                const b = breaks.get(idx);
                if (b.kind === 'coord' && breaks.has(idx + 1)) {
                    b.subKind = breaks.get(idx + 1).kind;
                    breaks.delete(idx + 1);
                } else if (b.kind === 'subord' && multiOpenerStarts.has(idx)) {
                    const spanLen = multiOpenerStarts.get(idx).len || 2;
                    if (breaks.has(idx + spanLen)) {
                        breaks.delete(idx + spanLen);
                    }
                }
            });

            if (breaks.has(1) && (LF_SPLIT_COORD_CONJS.has(lows[0]) || LF_SPLIT_BE_AND_AUX.has(lows[0]) || ['for','now','then','yet','but','and','although','though','because','if','when','while'].includes(lows[0]))) {
                breaks.delete(1);
            }

            // Assemble chunks with clean parallel / subordinate indentation levels
            const cutPoints = [0, ...Array.from(breaks.keys()).sort((a, b) => a - b), n];
            const chunks = [];
            let curLevel = 0;
            let prepParentLevel = 0;
            const lastKindLevel = {};

            for (let ci = 0; ci < cutPoints.length - 1; ci++) {
                const s = cutPoints[ci];
                const e = cutPoints[ci + 1];
                const pieceText = tokens.slice(s, e).map(tk => tk.raw).join(' ').trim();
                if (!pieceText) continue;

                if (ci === 0) {
                    chunks.push({ text: pieceText, level: 0, kind: 'main', relation: '' });
                    curLevel = 0;
                    prepParentLevel = 0;
                    lastKindLevel.main = 0;
                    continue;
                }

                const binfo = breaks.get(s) || { kind: 'subord', relation: '', subKind: '' };
                const kind = binfo.kind;
                const subKind = binfo.subKind || '';
                const rel = binfo.relation || '';
                const prevChunk = chunks[chunks.length - 1] || { kind: 'main' };
                let lvl = curLevel;

                if (kind === 'sentence') {
                    lvl = 0;
                    prepParentLevel = 0;
                    Object.keys(lastKindLevel).forEach(k => delete lastKindLevel[k]);
                } else if (kind === 'major' || kind === 'resume') {
                    lvl = 0;
                    prepParentLevel = 0;
                } else if (kind === 'prepResume') {
                    lvl = prepParentLevel;
                } else if (kind === 'coord') {
                    if (subKind && lastKindLevel[subKind] !== undefined) {
                        lvl = lastKindLevel[subKind];
                    } else if (subKind) {
                        lvl = Math.max(1, curLevel);
                        lastKindLevel[subKind] = lvl;
                    } else {
                        lvl = curLevel;
                    }
                } else if (kind === 'list') {
                    lvl = (lastKindLevel.list !== undefined) ? lastKindLevel.list : Math.max(1, curLevel);
                    lastKindLevel.list = lvl;
                } else if (kind === 'appositive') {
                    lvl = curLevel < 2 ? Math.min(3, curLevel + 1) : curLevel;
                    lastKindLevel.appositive = lvl;
                } else if (kind === 'prep') {
                    if (prevChunk.kind === 'prep') {
                        lvl = curLevel;
                    } else {
                        prepParentLevel = curLevel;
                        lvl = Math.min(3, curLevel + 1);
                    }
                    lastKindLevel.prep = lvl;
                } else if (kind === 'participle') {
                    if (lastKindLevel.participle !== undefined) {
                        lvl = lastKindLevel.participle;
                    } else {
                        lvl = Math.min(3, Math.max(1, curLevel + (prevChunk.kind === 'prep' ? 0 : 1)));
                        lastKindLevel.participle = lvl;
                    }
                } else if (kind === 'infinitive') {
                    lvl = (prevChunk.kind === 'infinitive') ? curLevel : Math.min(3, curLevel + 1);
                    lastKindLevel.infinitive = lvl;
                } else if (kind === 'relative') {
                    lvl = (prevChunk.kind === 'relative') ? curLevel : Math.min(3, curLevel + 1);
                    lastKindLevel.relative = lvl;
                } else {
                    lvl = Math.min(3, curLevel + 1);
                }

                curLevel = lvl;
                chunks.push({ text: pieceText, level: lvl, kind: subKind || kind, relation: rel });
            }

            return chunks;
        }
        window.splitEnglishVerseByGrammarRules = splitEnglishVerseByGrammarRules;

        function autoSplitPassageClauses(opts = {}) {
            const ed = editor || document.getElementById('flowEditor');
            if (!ed) return { splitVerseCount: 0, totalClauses: 0 };

            let bookNum = opts && opts.bookNum ? String(opts.bookNum) : '';
            let chapNum = opts && opts.chapter ? String(opts.chapter) : '';
            let bookName = '';

            if (!bookNum || !chapNum) {
                const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
                if (anchorBlk && anchorBlk.dataset && anchorBlk.dataset.bookNum) {
                    bookNum = anchorBlk.dataset.bookNum;
                    chapNum = anchorBlk.dataset.chapterNum || '1';
                    bookName = anchorBlk.dataset.bookName || '';
                } else {
                    const firstVerseBlk = ed.querySelector('div[data-book-num][data-verse-num]:not(.lex-chapter-banner)');
                    if (firstVerseBlk) {
                        bookNum = firstVerseBlk.dataset.bookNum;
                        chapNum = firstVerseBlk.dataset.chapterNum || '1';
                        bookName = firstVerseBlk.dataset.bookName || '';
                    }
                }
            }
            if (!bookNum) return { splitVerseCount: 0, totalClauses: 0 };
            if (!chapNum) chapNum = '1';

            const startV = opts && opts.startVerse ? parseInt(opts.startVerse, 10) : 1;
            const endV = opts && opts.endVerse ? parseInt(opts.endVerse, 10) : 9999;
            const applyLabels = (opts && typeof opts.applyLabels === 'boolean') ? opts.applyLabels : true;

            const chapBlocks = Array.from(ed.querySelectorAll(
                `div[data-book-num="${bookNum}"][data-chapter-num="${chapNum}"]:not(.lex-chapter-banner):not(.lex-thought-spacer)`
            )).filter(blk => {
                const vn = parseInt(blk.dataset.verseNum || '0', 10);
                return vn >= startV && vn <= endV;
            });
            if (chapBlocks.length === 0) return { splitVerseCount: 0, totalClauses: 0 };
            if (!bookName) bookName = chapBlocks[0].dataset.bookName || '';

            if (isTextFlowHidden) toggleTextFlowVisibility(true);

            // Group blocks by verseNum so English Split ALWAYS cleanly applies the 7 English rules,
            // even if the chapter was previously split by NT Syntax Split or an earlier Auto-Split!
            const verseGroups = [];
            const groupByVerse = new Map();
            chapBlocks.forEach(blk => {
                const vNum = blk.dataset.verseNum || '';
                if (!groupByVerse.has(vNum)) {
                    const arr = [];
                    groupByVerse.set(vNum, arr);
                    verseGroups.push({ vNum, blocks: arr });
                }
                groupByVerse.get(vNum).push(blk);
            });

            let splitVerseCount = 0;
            let totalClauses = 0;

            verseGroups.forEach(({ blocks }) => {
                if (!blocks || blocks.length === 0) return;
                const headBlk = blocks[0];

                // Combine verse text across existing split lines (stripping inline badges) and preserve any exegetical notes
                const combinedParts = [];
                const preservedNotes = [];
                blocks.forEach(b => {
                    const clone = b.cloneNode(true);
                    clone.querySelectorAll('.ot-in-nt-inline-badge, .lf-cf-inline-badge, .lf-inline-list-spacer').forEach(n => n.remove());
                    const t = (clone.textContent || '').trim();
                    if (t) combinedParts.push(t);
                    if (b.dataset.exegeticalNotes && b.dataset.exegeticalNotes.trim()) {
                        preservedNotes.push(b.dataset.exegeticalNotes.trim());
                    }
                });
                const rawText = combinedParts.join(' ').replace(/\s+/g, ' ').trim();
                if (rawText.length < 10) return;

                // Apply the 7 English grammatical rules on English text (leave raw Greek/Hebrew untouched)
                if (!/[A-Za-z]{2,}/.test(rawText)) return;

                const parts = splitEnglishVerseByGrammarRules(rawText);
                if (!parts || parts.length === 0) return;

                // Remove old continuation blocks from prior splits before inserting the fresh 7-rule split
                for (let k = 1; k < blocks.length; k++) {
                    blocks[k].remove();
                }

                headBlk.textContent = parts[0].text;
                headBlk.style.marginLeft = '';
                headBlk.classList.remove('has-indent', 'attach-down', 'parallel-indent', 'parallel-align-custom');
                delete headBlk.dataset.relation;
                delete headBlk.dataset.relDot;
                delete headBlk.dataset.relBg;
                delete headBlk.dataset.relText;
                delete headBlk.dataset.splitVerse;
                delete headBlk.dataset.splitVerseEnd;
                delete headBlk.dataset.verseCont;
                delete headBlk.dataset.parallelAlign;
                headBlk.dataset.edited = 'true';
                if (preservedNotes.length > 0) {
                    headBlk.dataset.exegeticalNotes = preservedNotes.join('<hr style="margin:6px 0;opacity:0.25;">');
                }

                totalClauses += parts.length;
                if (parts.length <= 1) return;
                splitVerseCount++;

                let insertAfter = headBlk;
                for (let i = 1; i < parts.length; i++) {
                    const piece = parts[i];
                    const newDiv = document.createElement('div');
                    newDiv.dataset.bookNum = headBlk.dataset.bookNum;
                    newDiv.dataset.bookName = headBlk.dataset.bookName;
                    newDiv.dataset.chapterNum = headBlk.dataset.chapterNum;
                    newDiv.dataset.verseNum = headBlk.dataset.verseNum;
                    newDiv.dataset.edited = 'true';
                    newDiv.textContent = piece.text;

                    const indentRem = (piece.level || 0) * 1.5;
                    if (indentRem > 0) {
                        newDiv.style.marginLeft = `${indentRem}rem`;
                        newDiv.classList.add('has-indent');
                    }

                    if (applyLabels) {
                        const relName = piece.relation || '';
                        if (relName && typeof semanticPresetMap !== 'undefined' && semanticPresetMap[relName]) {
                            const preset = semanticPresetMap[relName];
                            newDiv.dataset.relation = relName;
                            newDiv.dataset.relDot = preset.dot;
                            newDiv.dataset.relBg = preset.bg;
                            newDiv.dataset.relText = preset.text;
                        } else {
                            const hinge = detectClauseHingeSuggestion(piece.text);
                            if (hinge) {
                                newDiv.dataset.relation = hinge.relation;
                                newDiv.dataset.relDot = hinge.dot;
                                newDiv.dataset.relBg = hinge.bg;
                                newDiv.dataset.relText = hinge.text;
                            }
                        }
                    }

                    insertAfter.parentNode.insertBefore(newDiv, insertAfter.nextSibling);
                    insertAfter = newDiv;
                }
            });

            refreshDocumentBlockAttributes();
            syncOverlayControls();
            if (typeof window.decorateEditorWithOtInNtBadges === 'function') window.decorateEditorWithOtInNtBadges();
            scheduleSaveActiveProjectData();

            if (globalSaveStatus) {
                globalSaveStatus.textContent = `English Split (7 Rules): ${bookName || 'Ch.'} ${chapNum} (${splitVerseCount}v)`;
                setTimeout(() => { globalSaveStatus.textContent = 'Auto-saved'; }, 3000);
            }
            return { splitVerseCount, totalClauses };
        }
        window.runEnglishGrammarAutoSplit = autoSplitPassageClauses;

        let lastStudiedWordContext = null;

        function updateParallelHoverInfoBar(engWord, origTokenEl, alignmentReason = '') {
            const infoBar = document.getElementById('parallelHoverInfoBar');
            if (!infoBar || !origTokenEl) return;
            const surf = origTokenEl.dataset.surface || '';
            const lemma = origTokenEl.dataset.lemma || surf;
            const strongs = origTokenEl.dataset.strongs || '';
            const xlit = origTokenEl.dataset.translit || '';
            const rawGloss = origTokenEl.dataset.gloss || '';
            const shortGloss = rawGloss.split(';').slice(0, 2).join('; ').slice(0, 85);
            const bookNum = parseInt(origTokenEl.dataset.bookNum || '40', 10);
            const isOt = bookNum <= 39;
            const morphRaw = origTokenEl.dataset.morph || '';

            lastStudiedWordContext = {
                engWord: engWord || '',
                surface: surf,
                lemma: lemma,
                strongs: strongs,
                translit: xlit,
                gloss: shortGloss,
                bookNum: bookNum,
                chapterNum: parseInt(origTokenEl.dataset.chapterNum || '1', 10),
                verseNum: parseInt(origTokenEl.dataset.verseNum || '1', 10),
                wordIdx: parseInt(origTokenEl.dataset.wordIdx || '-1', 10),
                isOt: isOt,
                morphCode: morphRaw
            };
            const coachUnpackBtnHtml = (typeof window.getExegeticalCoachButtonHtmlForHover === 'function')
                ? window.getExegeticalCoachButtonHtmlForHover(lastStudiedWordContext)
                : '';

            const phonetic = formatEasyPhonetic(xlit, lemma);
            const grammarNote = inferPlainGrammarInsight(surf, lemma, strongs, isOt, morphRaw);
            const occ = getChapterOccurrencesForRoot(strongs, lemma);
            const safeSurf = surf.replace(/'/g, "\\'");
            const safeXlit = xlit.replace(/'/g, "\\'");
            const safeStrong = strongs.replace(/'/g, "\\'");
            const safeLemma = lemma.replace(/'/g, "\\'");
            const isThemeActive = activeThemeRootCode && (activeThemeRootCode === strongs || activeThemeRootCode === lemma);

            infoBar.innerHTML = `
                <div class="w-full max-w-full min-w-0 flex flex-col gap-1.5">
                    <div class="flex items-center flex-wrap gap-x-1.5 gap-y-1 min-w-0 w-full">
                        ${engWord ? `<span class="px-2 py-0.5 rounded bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold border border-blue-400/50">"${escapeHtmlText(engWord)}"</span>${alignmentReason ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/90 text-amber-800 dark:text-amber-300 font-bold text-[10px] border border-amber-300/70 dark:border-amber-700">${escapeHtmlText(alignmentReason)}</span>` : ''}<i class="fa-solid fa-arrows-left-right text-blue-500 text-[10px]"></i>` : ''}
                        <span class="font-serif font-bold text-base text-gray-900 dark:text-white" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(surf)}</span>
                        ${lemma && lemma !== surf ? `<span class="text-gray-500 dark:text-gray-400 font-serif text-xs" dir="${isOt ? 'rtl' : 'ltr'}">(root: ${escapeHtmlText(lemma)})</span>` : ''}
                        <button type="button" onclick="speakOriginalWord('${safeSurf}', '${safeXlit}', ${isOt ? 'true' : 'false'})" class="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/90 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 font-semibold text-[11px] inline-flex items-center space-x-1 transition cursor-pointer" title="Click to hear pronunciation">
                            <i class="fa-solid fa-volume-high text-[10px]"></i>
                            <span>${escapeHtmlText(phonetic || xlit || 'Listen')}</span>
                        </button>
                        ${strongs ? `<span class="px-1.5 py-0.5 font-mono text-[10px] font-bold rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">${escapeHtmlText(strongs)}</span>` : ''}
                        ${shortGloss ? `<span class="text-gray-700 dark:text-gray-200 font-medium text-[11.5px] min-w-0 break-words">— ${escapeHtmlText(shortGloss)}</span>` : ''}
                    </div>
                    <div class="flex items-center flex-wrap gap-1.5 w-full min-w-0">
                        ${isOt
                            ? `<button type="button" onclick="openBdbModal('${safeStrong || safeLemma || safeSurf}').then(() => setHebrewLexiconSourceMode('bdb'))" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-xs transition cursor-pointer" title="Open exact word in BDB Hebrew Lexicon pop-out">BDB</button>
                               <button type="button" onclick="openBdbModal('${safeStrong || safeLemma || safeSurf}').then(() => setHebrewLexiconSourceMode('gesenius'))" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition cursor-pointer" title="Open exact word in Gesenius Hebrew Lexicon pop-out">Gesenius</button>`
                            : `<button type="button" onclick="openThayersModal('${safeStrong || safeLemma || safeSurf}').then(() => setGreekLexiconSourceMode('thayers'))" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-xs transition cursor-pointer" title="Open exact word in Thayer's Greek Lexicon pop-out">Thayer's</button>
                               <button type="button" onclick="openThayersModal('${safeStrong || safeLemma || safeSurf}').then(() => setGreekLexiconSourceMode('abbott'))" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition cursor-pointer" title="Open exact word in Abbott-Smith Greek Lexicon pop-out">Abbott-Smith</button>`
                        }
                        ${occ.count >= 1 ? `<button type="button" onclick="toggleChapterRootThemeHighlight('${safeStrong}', '${safeLemma}')" class="px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${isThemeActive ? 'bg-amber-500 text-white border-amber-600 shadow-sm' : (occ.count === 1 ? 'bg-teal-100/90 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700 hover:bg-teal-600 hover:text-white' : 'bg-amber-100/90 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-500 hover:text-white')}" title="${occ.count === 1 ? 'Only occurrence in this chapter — click to view in Context Explorer' : `Click to view all ${occ.count} occurrences of this root in this chapter`}"><i class="fa-solid ${occ.count === 1 ? 'fa-bullseye' : 'fa-highlighter'} mr-1"></i>${occ.count === 1 ? 'Used 1× (Only here)' : `Used ${occ.count}× in ch.`}</button>` : ''}
                        ${coachUnpackBtnHtml}
                        <button type="button" id="parallelWordPinBtn" onclick="togglePinParallelWordHover()" class="${(isWordHoverPinned || isWordHoverModifierHeld) ? 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white border border-indigo-700 shadow-sm inline-flex items-center space-x-1 cursor-pointer' : 'px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-200/80 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-zinc-700 hover:bg-indigo-600 hover:text-white inline-flex items-center space-x-1 cursor-pointer'}" title="Cmd/Ctrl+Click any word (or click here) to lock/unlock this word">
                            <i class="fa-solid ${(isWordHoverPinned || isWordHoverModifierHeld) ? 'fa-lock' : 'fa-thumbtack'} text-[10px]"></i>
                            <span>${isWordHoverPinned ? 'Word Locked' : 'Lock Word'}</span>
                        </button>
                    </div>
                    ${grammarNote ? `<div class="text-[11px] text-teal-700 dark:text-teal-300 font-medium flex items-start space-x-1.5 min-w-0 break-words"><i class="fa-solid fa-wand-magic-sparkles text-[10px] mt-0.5 shrink-0"></i><span class="min-w-0"><strong>Grammar:</strong> ${escapeHtmlText(grammarNote)}</span></div>` : ''}
                </div>
            `;
        }

        /* =========================================================================
           STRICT CASE-AWARE & NEIGHBOR-ANCHORED ENGLISH <-> ORIGINAL ALIGNMENT ENGINE
           ========================================================================= */
        const STRICT_ORIG_FUNCTION_GLOSSES = {
            // Core Greek Prepositions (strict lexical equivalents — prevents 'ἐν' from matching 'of'!)
            'G1722': { primary: ['in', 'within', 'among', 'by', 'with', 'at', 'on'], secondary: ['into', 'under', 'throughout'] }, // ἐν (Dative)
            'G1519': { primary: ['into', 'to', 'for', 'toward', 'unto', 'in'], secondary: ['against', 'among', 'until', 'on'] }, // εἰς (Accusative)
            'G1537': { primary: ['from', 'out', 'of', 'by', 'away'], secondary: ['among', 'with', 'since'] }, // ἐκ / ἐξ (Genitive)
            'G575':  { primary: ['from', 'away', 'of', 'by', 'since', 'off'], secondary: ['at', 'out'] }, // ἀπό (Genitive)
            'G1223': { primary: ['through', 'by', 'because', 'for', 'via'], secondary: ['with', 'after', 'during'] }, // διά
            'G4314': { primary: ['to', 'toward', 'with', 'for', 'at', 'against'], secondary: ['near', 'about', 'unto'] }, // πρός
            'G5259': { primary: ['by', 'under', 'beneath', 'from'], secondary: ['of', 'with'] }, // ὑπό
            'G1909': { primary: ['on', 'upon', 'over', 'at', 'to', 'against'], secondary: ['for', 'about', 'before', 'in'] }, // ἐπί
            'G2596': { primary: ['according', 'against', 'down', 'throughout', 'by'], secondary: ['for', 'as', 'in', 'to'] }, // κατά
            'G3326': { primary: ['with', 'after', 'among', 'between'], secondary: ['against'] }, // μετά
            'G4012': { primary: ['about', 'concerning', 'for', 'around', 'of'], secondary: ['regarding', 'over'] }, // περί
            'G5228': { primary: ['for', 'behalf', 'above', 'over', 'beyond'], secondary: ['about', 'concerning'] }, // ὑπέρ
            'G3844': { primary: ['from', 'beside', 'with', 'by', 'near'], secondary: ['than', 'beyond', 'at'] }, // παρά
            'G4862': { primary: ['with', 'together', 'beside'], secondary: [] }, // σύν
            'G1799': { primary: ['before', 'presence', 'sight'], secondary: ['front'] }, // ἐνώπιον
            'G2193': { primary: ['until', 'till', 'as', 'far', 'to'], secondary: ['while'] }, // ἕως
            'G4253': { primary: ['before', 'above'], secondary: ['ago'] }, // πρό
            'G5565': { primary: ['without', 'apart', 'besides'], secondary: [] }, // χωρίς
            // Core Greek Conjunctions, Particles, Articles & Pronouns
            'G2532': { primary: ['and', 'also', 'even', 'both', 'too'], secondary: ['but', 'yet', 'then'] }, // καί
            'G1161': { primary: ['but', 'and', 'now', 'yet', 'however', 'then'], secondary: ['moreover'] }, // δέ
            'G1063': { primary: ['for', 'because', 'since'], secondary: ['indeed'] }, // γάρ
            'G3767': { primary: ['therefore', 'then', 'so', 'consequently'], secondary: ['now'] }, // οὖν
            'G235':  { primary: ['but', 'yet', 'rather', 'however'], secondary: ['except', 'instead'] }, // ἀλλά
            'G2443': { primary: ['that', 'so', 'order', 'to'], secondary: [] }, // ἵνα
            'G3754': { primary: ['that', 'because', 'for', 'since'], secondary: [] }, // ὅτι
            'G1487': { primary: ['if', 'whether'], secondary: ['since'] }, // εἰ
            'G1437': { primary: ['if', 'whenever', 'unless'], secondary: ['though'] }, // ἐάν
            'G3756': { primary: ['not', 'no', 'never', 'nor', 'cannot'], secondary: [] }, // οὐ
            'G3361': { primary: ['not', 'no', 'never', 'lest'], secondary: [] }, // μή
            'G3588': { primary: ['the', 'those', 'who', 'which', 'one', 'ones', 'that'], secondary: ['he', 'she', 'they', 'this'] }, // ὁ/ἡ/τό
            'G846':  { primary: ['he', 'him', 'his', 'she', 'her', 'it', 'its', 'they', 'them', 'their', 'same', 'self', 'himself', 'themselves'], secondary: [] }, // αὐτός
            'G1473': { primary: ['i', 'me', 'my', 'mine', 'we', 'us', 'our', 'ours'], secondary: [] }, // ἐγώ
            'G4771': { primary: ['you', 'your', 'yours', 'thou', 'thee', 'thy', 'ye'], secondary: [] }, // σύ
            'G3739': { primary: ['who', 'whom', 'whose', 'which', 'that', 'what'], secondary: [] }, // ὅς
            'G3748': { primary: ['who', 'whoever', 'which', 'whatever', 'that'], secondary: [] }, // ὅστις
            'G3778': { primary: ['this', 'these', 'that', 'those', 'he', 'she', 'they'], secondary: [] }, // οὗτος
            'G1565': { primary: ['that', 'those', 'he', 'they'], secondary: [] }, // ἐκεῖνος
            'G1510': { primary: ['is', 'are', 'am', 'was', 'were', 'be', 'being', 'been', 'exist', 'exists'], secondary: [] }, // εἰμί
            'G5613': { primary: ['as', 'like', 'about', 'when', 'how'], secondary: [] }, // ὡς
            'G2228': { primary: ['or', 'than', 'either', 'nor'], secondary: [] }, // ἤ
            'G5037': { primary: ['and', 'both', 'also'], secondary: [] }, // τέ
            'G3761': { primary: ['nor', 'neither', 'not', 'even'], secondary: [] }, // οὐδέ
            'G3366': { primary: ['nor', 'neither', 'not'], secondary: [] }, // μηδέ
            'G3956': { primary: ['all', 'every', 'everyone', 'everything', 'whole', 'any'], secondary: [] }, // πᾶς
            'G5100': { primary: ['certain', 'some', 'someone', 'anyone', 'any', 'something', 'one'], secondary: ['men'] }, // τὶς
            // Core Hebrew Particles & Prepositions
            'H853':  { primary: [], secondary: [] }, // אֵת (Direct Object Marker — untranslated)
            'H5921': { primary: ['on', 'upon', 'over', 'above', 'against', 'about', 'concerning', 'for'], secondary: ['to', 'at', 'by'] }, // עַל
            'H413':  { primary: ['to', 'toward', 'into', 'unto', 'at'], secondary: ['for', 'against'] }, // אֶל
            'H4480': { primary: ['from', 'out', 'of', 'than', 'since', 'away'], secondary: ['by', 'because'] }, // מִן
            'H5973': { primary: ['with', 'beside', 'among'], secondary: ['against'] }, // עִם
            'H3588': { primary: ['for', 'because', 'that', 'when', 'if', 'but', 'surely'], secondary: ['although', 'though'] }, // כִּי
            'H834':  { primary: ['who', 'which', 'that', 'whom', 'where', 'what'], secondary: [] }, // אֲשֶׁר
            'H3808': { primary: ['not', 'no', 'never', 'nor'], secondary: [] }, // לֹא
            'H408':  { primary: ['not', 'no', 'never', 'neither'], secondary: [] }, // אַל
            'H2009': { primary: ['behold', 'look', 'see', 'lo'], secondary: [] }, // הִנֵּה
            'H1571': { primary: ['also', 'even', 'too', 'indeed', 'both'], secondary: ['yet'] }, // גַּם
            'H3605': { primary: ['all', 'every', 'whole', 'everyone', 'everything', 'any'], secondary: [] } // כֹּל
        };

        const ENGLISH_STOP_AND_HELPER_WORDS = new Set([
            'of', 'the', 'a', 'an', 'to', 'for', 'in', 'on', 'at', 'by', 'with', 'from', 'into', 'upon',
            'onto', 'unto', 'over', 'under', 'as', 'and', 'but', 'or', 'nor', 'so', 'yet', 'if', 'than',
            'is', 'are', 'am', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
            'will', 'shall', 'would', 'should', 'may', 'might', 'can', 'could', 'must',
            'who', 'whom', 'whose', 'which', 'that', 'this', 'these', 'those', 'there', 'it', 'its'
        ]);

        const BIBLICAL_ENG_TO_STRONGS_BRIDGE = {
            // Proper names & key NT/OT terms whose English form differs from Greek/Hebrew transliteration
            'jude': ['G2455'], 'judas': ['G2455'], 'judah': ['G2455', 'H3063'],
            'james': ['G2385'], 'jacob': ['G2384', 'H3290'],
            'jesus': ['G2424'], 'joshua': ['G2424', 'H3091'],
            'christ': ['G5547'], 'messiah': ['G5547', 'G3323', 'H4899'],
            'john': ['G2491'], 'peter': ['G4074'], 'paul': ['G3972'],
            'mary': ['G3137'], 'miriam': ['H4813'], 'moses': ['G3475', 'H4872'],
            'david': ['G1138', 'H1732'], 'abraham': ['G11', 'H85'],
            'israel': ['G2474', 'H3478'], 'jerusalem': ['G2419', 'G2414', 'H3389'],
            'egypt': ['G125', 'H4714'], 'elijah': ['G2243', 'H452'], 'isaiah': ['G2268', 'H3470'],
            'god': ['G2316', 'H430', 'H410', 'H433'], 'lord': ['G2962', 'G1203', 'H3068', 'H136', 'H113'],
            'father': ['G3962', 'H1'], 'son': ['G5207', 'H1121'], 'spirit': ['G4151', 'H7307'],
            'slave': ['G1401', 'H5650'], 'slaves': ['G1401', 'H5650'],
            'servant': ['G1401', 'G1249', 'G3816', 'H5650'], 'servants': ['G1401', 'G1249', 'H5650'],
            'brother': ['G80', 'H251'], 'brothers': ['G80', 'H251'], 'brethren': ['G80', 'H251'],
            'sister': ['G79', 'H269'], 'called': ['G2822', 'G2564', 'H7121'],
            'loved': ['G25', 'G27', 'H157'], 'beloved': ['G27', 'G25'], 'dear': ['G27'], 'friends': ['G27', 'G5384'],
            'love': ['G26', 'G25', 'G5368', 'H157', 'H160'],
            'kept': ['G5083', 'G5442', 'H8104'], 'keep': ['G5083', 'G5442', 'H8104'], 'preserved': ['G5083'],
            'mercy': ['G1656', 'G1653', 'H2617', 'H7356'], 'peace': ['G1515', 'H7965'],
            'grace': ['G5485', 'H2580'], 'multiplied': ['G4129'],
            'effort': ['G4710'], 'diligence': ['G4710'], 'making': ['G4160'],
            'write': ['G1125', 'H3789'], 'writing': ['G1125'], 'common': ['G2839'],
            'salvation': ['G4991', 'H3444', 'H8668'], 'necessity': ['G318'],
            'encourage': ['G3870'], 'urge': ['G3870'], 'exhort': ['G3870'],
            'contend': ['G1864'], 'earnestly': ['G1864'], 'faith': ['G4102', 'H530'],
            'delivered': ['G3860'], 'entrusted': ['G3860'], 'once': ['G530'],
            'saints': ['G40', 'H6918'], 'holy': ['G40', 'H6918'],
            'slipped': ['G3921'], 'crept': ['G3921'], 'secretly': ['G3921'],
            'designated': ['G4270'], 'marked': ['G4270'], 'condemnation': ['G2917'],
            'ungodly': ['G765'], 'change': ['G3346'], 'pervert': ['G3346'], 'turn': ['G3346'],
            'licentiousness': ['G766'], 'sensuality': ['G766'], 'immorality': ['G766'],
            'deny': ['G720'], 'only': ['G3441'], 'master': ['G1203', 'G2962'],
            'remind': ['G5279'], 'know': ['G1492', 'G1097', 'H3045'],
            'saved': ['G4982', 'H3467'], 'destroyed': ['G622', 'H6'], 'believe': ['G4100', 'G569', 'H539'],
            'heaven': ['G3772', 'H8064'], 'heavens': ['G3772', 'H8064'], 'earth': ['G1093', 'H776'],
            'beginning': ['G746', 'H7225'], 'created': ['G2936', 'H1254'], 'word': ['G3056', 'G4487', 'H1697'],
            'light': ['G5457', 'H216'], 'life': ['G2222', 'H2416'], 'truth': ['G225', 'H571'],
            'world': ['G2889', 'H8398'], 'sin': ['G266', 'H2403'], 'death': ['G2288', 'H4194'],
            'law': ['G3551', 'H8451'], 'heart': ['G2588', 'H3820'], 'soul': ['G5590', 'H5315'],
            'king': ['G935', 'H4428'], 'kingdom': ['G932', 'H4438'], 'church': ['G1577']
        };

        function scoreEnglishWordAgainstOrigToken(engWord, tokEl, idx, totalTokens, relPos, ultCtx) {
            const cleanEng = String(engWord || '').toLowerCase().replace(/[^a-z]/g, '');
            if (!cleanEng) return 0;

            const tokStrong = (tokEl.dataset.strongs || '').toUpperCase();
            const tokXlit = (tokEl.dataset.translit || '').toLowerCase().replace(/[^a-z]/g, '');
            const tokRelPos = totalTokens > 1 ? (idx / (totalTokens - 1)) : 0.5;
            const posProximity = 1 - Math.abs(tokRelPos - relPos);
            const isEngHelper = ENGLISH_STOP_AND_HELPER_WORDS.has(cleanEng);
            let score = 0;

            // 1. Exact unfoldingWord ULT alignment (highest priority when active)
            if (ultCtx && (ultCtx.strongs.size > 0 || ultCtx.lemmas.size > 0 || ultCtx.contents.size > 0)) {
                const normTokLem = normOrigForUltAlign(tokEl.dataset.lemma || '');
                const normTokSurf = normOrigForUltAlign(tokEl.dataset.surface || tokEl.textContent || '');
                if ((tokStrong && ultCtx.strongs.has(tokStrong)) ||
                    (normTokLem && ultCtx.lemmas.has(normTokLem)) ||
                    (normTokSurf && ultCtx.contents.has(normTokSurf))) {
                    score = Math.max(score, 1400 + (posProximity * 60));
                }
            }

            // 2. Strict Closed-Class Function Word Check (e.g. G1722 ἐν ONLY matches in/within/among/by/with/at/on — NEVER 'of'!)
            if (tokStrong && STRICT_ORIG_FUNCTION_GLOSSES[tokStrong]) {
                const strictCfg = STRICT_ORIG_FUNCTION_GLOSSES[tokStrong];
                if (strictCfg.primary.includes(cleanEng)) {
                    score = Math.max(score, 420 + (posProximity * 45));
                } else if (strictCfg.secondary.includes(cleanEng)) {
                    score = Math.max(score, 190 + (posProximity * 35));
                }
                return score; // NEVER fall back to messy Strong's definitions for closed-class prepositions/particles!
            }

            // 3. Direct Proper Name & Biblical Concept Strong's Bridge
            const searchTerms = new Set(getEnglishSearchTerms(cleanEng));
            if (BIBLICAL_ENG_TO_STRONGS_BRIDGE[cleanEng] && tokStrong && BIBLICAL_ENG_TO_STRONGS_BRIDGE[cleanEng].includes(tokStrong)) {
                score = Math.max(score, 620 + (posProximity * 45));
            }
            searchTerms.forEach(t => {
                if (typeof emtvDirectStrongsBoost !== 'undefined' && emtvDirectStrongsBoost[t] && tokStrong && emtvDirectStrongsBoost[t].includes(tokStrong)) {
                    score = Math.max(score, 560 + (posProximity * 40));
                }
                if (BIBLICAL_ENG_TO_STRONGS_BRIDGE[t] && tokStrong && BIBLICAL_ENG_TO_STRONGS_BRIDGE[t].includes(tokStrong)) {
                    score = Math.max(score, 540 + (posProximity * 40));
                }
            });

            // 4. Direct transliteration cognate check (e.g. apostolos <-> apostle, christos <-> christ)
            if (!isEngHelper && cleanEng.length >= 4 && tokXlit.length >= 4 && (tokXlit.startsWith(cleanEng.slice(0, 4)) || cleanEng.startsWith(tokXlit.slice(0, 4)))) {
                score = Math.max(score, 350 + (posProximity * 35));
            }

            // 5. Hebrew prefix check when English word is a preposition/conjunction attached to a Hebrew noun/verb
            const bookNum = parseInt(tokEl.dataset.bookNum || '40', 10);
            if (bookNum <= 39 && isEngHelper) {
                const m = parseOriginalTokenMorphSummary(tokEl.dataset.morph || '', tokEl.dataset.surface || '', tokEl.dataset.lemma || '', tokStrong, true);
                const cons = normalizeHebrewConsonants(tokEl.dataset.surface || '');
                if ((cleanEng === 'and' || cleanEng === 'then') && (m.hasVav || cons.startsWith('ו'))) {
                    score = Math.max(score, 260 + (posProximity * 45));
                } else if ((cleanEng === 'in' || cleanEng === 'with' || cleanEng === 'by' || cleanEng === 'at') && /^[וו]?ב/.test(cons)) {
                    score = Math.max(score, 280 + (posProximity * 45));
                } else if ((cleanEng === 'to' || cleanEng === 'for' || cleanEng === 'unto') && /^[וו]?ל/.test(cons)) {
                    score = Math.max(score, 280 + (posProximity * 45));
                } else if ((cleanEng === 'from' || cleanEng === 'of' || cleanEng === 'out') && /^[וו]?מ/.test(cons)) {
                    score = Math.max(score, 270 + (posProximity * 45));
                } else if ((cleanEng === 'as' || cleanEng === 'like') && /^[וו]?כ/.test(cons)) {
                    score = Math.max(score, 280 + (posProximity * 45));
                } else if (cleanEng === 'the' && m.hasArticle) {
                    score = Math.max(score, 260 + (posProximity * 45));
                }
            }

            // If this is an English stop/helper word (like "of", "the", "a", "for", "to", "are", "who"),
            // DO NOT match it against verbose Strong's definitions of random nouns/verbs!
            if (isEngHelper) {
                return score;
            }

            // 6. Content-word matching against KJV direct glosses and stripped Strong's definitions
            const glossStr = tokEl.dataset.gloss || '';
            const kjvGlossStr = tokEl.dataset.kjvGloss || '';
            const kjvDirectParts = kjvGlossStr
                ? kjvGlossStr.split(/[,;]+/).map(p => p.trim()).filter(p => p && !p.startsWith('+') && !p.startsWith('x '))
                : [];
            const kjvDirectStr = kjvDirectParts.join(', ');

            const termList = Array.from(searchTerms).filter(t => t.length >= 2 && !ENGLISH_STOP_AND_HELPER_WORDS.has(t));
            for (let ti = 0; ti < termList.length; ti++) {
                const term = termList[ti];
                const isPrimary = ti <= 1;
                const rx = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');

                const exactStandalone = kjvDirectParts.some(p => {
                    const cleanP = p.replace(/\([^)]*\)/g, '').replace(/^to\s+/i, '').trim();
                    return cleanP === term;
                });
                if (exactStandalone) {
                    score = Math.max(score, (isPrimary ? 360 : 285) + (posProximity * 40));
                } else if (kjvDirectStr && rx.test(kjvDirectStr)) {
                    score = Math.max(score, (isPrimary ? 275 : 220) + (posProximity * 40));
                } else if (kjvGlossStr && rx.test(kjvGlossStr)) {
                    score = Math.max(score, (isPrimary ? 130 : 100) + (posProximity * 25));
                } else if (rx.test(glossStr)) {
                    const strippedGloss = glossStr.replace(/\([^)]*\)/g, ' ').replace(/as a name[^;.]*/gi, ' ');
                    if (rx.test(strippedGloss)) {
                        score = Math.max(score, (isPrimary ? 155 : 120) + (posProximity * 25));
                    } else {
                        score = Math.max(score, 45 + (posProximity * 15));
                    }
                }
            }
            return score;
        }

        function findBestOrigIdxForContentWord(engWord, tokens, relPos, ultCtx) {
            let bestIdx = -1;
            let bestScore = 0;
            for (let i = 0; i < tokens.length; i++) {
                const sc = scoreEnglishWordAgainstOrigToken(engWord, tokens[i], i, tokens.length, relPos, ultCtx);
                if (sc > bestScore) {
                    bestScore = sc;
                    bestIdx = i;
                }
            }
            return { idx: bestIdx, score: bestScore };
        }

        function getVerseEnglishWordsContext(bookNum, chapterNum, verseNum, engWord, relPos, contextInfo) {
            if (contextInfo && Array.isArray(contextInfo.words) && contextInfo.words.length > 0 && typeof contextInfo.wordIdx === 'number') {
                return contextInfo;
            }
            // Reconstruct automatically (e.g., when called from tablet/phone tap engine without 6th arg)
            const blocks = getVerseBlocksFast(bookNum, chapterNum, verseNum, null);
            const words = [];
            const wordRx = /[a-zA-Z0-9’'-]+/g;
            blocks.forEach(vb => {
                const walker = document.createTreeWalker(vb, NodeFilter.SHOW_TEXT, null, false);
                let tn;
                while ((tn = walker.nextNode())) {
                    if (tn.parentElement && tn.parentElement.closest('.lf-cf-inline-badge, .ot-in-nt-inline-badge')) continue;
                    const txt = tn.nodeValue || '';
                    let m;
                    wordRx.lastIndex = 0;
                    while ((m = wordRx.exec(txt)) !== null) {
                        const cw = m[0].replace(/^[’'-]+|[’'-]+$/g, '');
                        if (cw) words.push(cw);
                    }
                }
            });
            if (words.length === 0) return { words: [engWord], wordIdx: 0 };
            const targetLow = String(engWord || '').toLowerCase().replace(/[^a-z]/g, '');
            const approxIdx = Math.round(relPos * (words.length - 1));
            let bestIdx = approxIdx;
            let bestDist = 9999;
            for (let i = 0; i < words.length; i++) {
                if (words[i].toLowerCase().replace(/[^a-z]/g, '') === targetLow) {
                    const d = Math.abs(i - approxIdx);
                    if (d < bestDist) { bestDist = d; bestIdx = i; }
                }
            }
            return { words, wordIdx: bestIdx };
        }

        function resolveEnglishHelperWordToOrigToken(cleanEng, tokens, relPos, bookNum, ctxInfo, ultCtx) {
            const isOt = bookNum <= 39;
            const words = (ctxInfo && ctxInfo.words) || [];
            const wIdx = (ctxInfo && typeof ctxInfo.wordIdx === 'number') ? ctxInfo.wordIdx : -1;
            const totalEng = Math.max(1, words.length);

            const findNeighborContent = (dir, maxSteps = 4) => {
                if (wIdx < 0 || words.length === 0) return null;
                for (let step = 1; step <= maxSteps; step++) {
                    const ni = wIdx + (dir * step);
                    if (ni < 0 || ni >= words.length) break;
                    const nw = String(words[ni] || '').toLowerCase().replace(/[^a-z]/g, '');
                    if (!nw || nw.length < 2) continue;
                    if (!ENGLISH_STOP_AND_HELPER_WORDS.has(nw) || ['you', 'us', 'me', 'him', 'her', 'them', 'our', 'my', 'your', 'his', 'their'].includes(nw)) {
                        const nRel = totalEng > 1 ? (ni / (totalEng - 1)) : relPos;
                        const hit = findBestOrigIdxForContentWord(nw, tokens, nRel, null);
                        if (hit.idx >= 0 && hit.score >= 120) {
                            return { word: words[ni], clean: nw, engIdx: ni, origIdx: hit.idx, token: tokens[hit.idx], score: hit.score };
                        }
                    }
                }
                return null;
            };

            const getMorph = (tok) => parseOriginalTokenMorphSummary(tok.dataset.morph || '', tok.dataset.surface || '', tok.dataset.lemma || '', tok.dataset.strongs || '', isOt);

            // 1. "of" -> Explicit genitive preposition (ἐκ/ἀπό/περί/מִן) OR Greek Genitive Case OR Hebrew Construct Chain!
            if (cleanEng === 'of') {
                const nextHit = findNeighborContent(1, 4);
                const prevHit = findNeighborContent(-1, 3);
                if (!isOt) {
                    if (nextHit) {
                        // First check if an explicit genitive preposition (ἐκ, ἀπό, περί, παρά) immediately precedes target
                        for (let back = 1; back <= 2; back++) {
                            const pi = nextHit.origIdx - back;
                            if (pi >= 0) {
                                const pSt = (tokens[pi].dataset.strongs || '').toUpperCase();
                                if (['G1537', 'G575', 'G4012', 'G3844'].includes(pSt)) {
                                    return { token: tokens[pi], reason: 'Preposition ("of / from")' };
                                }
                            }
                        }
                        // Otherwise check if nextHit (or immediately adjacent token) is Genitive!
                        const nm = getMorph(nextHit.token);
                        if (nm.gramCase === 'Genitive') {
                            return { token: nextHit.token, reason: 'Genitive case ("of")' };
                        }
                        if (nextHit.origIdx + 1 < tokens.length && getMorph(tokens[nextHit.origIdx + 1]).gramCase === 'Genitive') {
                            return { token: tokens[nextHit.origIdx + 1], reason: 'Genitive case ("of")' };
                        }
                    }
                    // Fallback: nearest Genitive noun/pronoun/adjective to relPos (never a Dative preposition like ἐν!)
                    let bestGenTok = null, bestGenDist = 999;
                    tokens.forEach((t, ti) => {
                        const m = getMorph(t);
                        if (m.gramCase === 'Genitive' && !m.isArticle) {
                            const d = Math.abs((tokens.length > 1 ? ti / (tokens.length - 1) : 0.5) - relPos);
                            if (d < bestGenDist) { bestGenDist = d; bestGenTok = t; }
                        }
                    });
                    if (bestGenTok && bestGenDist < 0.35) {
                        return { token: bestGenTok, reason: 'Genitive case ("of")' };
                    }
                } else {
                    // Hebrew OT: check for מִן (H4480) or Construct chain!
                    if (nextHit) {
                        const nCons = normalizeHebrewConsonants(nextHit.token.dataset.surface || '');
                        if (/^[וו]?מ/.test(nCons)) return { token: nextHit.token, reason: 'Hebrew מִן ("of / from")' };
                        if (nextHit.origIdx > 0 && (tokens[nextHit.origIdx - 1].dataset.strongs || '').toUpperCase() === 'H4480') {
                            return { token: tokens[nextHit.origIdx - 1], reason: 'Hebrew מִן ("of / from")' };
                        }
                        if (prevHit && getMorph(prevHit.token).isConstruct) {
                            return { token: nextHit.token, reason: 'Hebrew Construct ("of")' };
                        }
                        if (nextHit.origIdx > 0 && getMorph(tokens[nextHit.origIdx - 1]).isConstruct) {
                            return { token: nextHit.token, reason: 'Hebrew Construct ("of")' };
                        }
                    }
                }
            }

            // 2. "to" / "for" / "unto" -> Infinitive ("to write"), explicit preposition (εἰς/πρός/ὑπέρ/διά/γάρ/לְ/אֶל), OR Greek Dative case!
            if (cleanEng === 'to' || cleanEng === 'for' || cleanEng === 'unto') {
                const nextHit = findNeighborContent(1, 4);
                if (!isOt) {
                    // Clause-initial "For ..." often translates γάρ (G1063)
                    if (cleanEng === 'for' && wIdx <= 2) {
                        const garTok = tokens.find((t, ti) => (t.dataset.strongs || '').toUpperCase() === 'G1063' && ti <= 3);
                        if (garTok) return { token: garTok, reason: 'Conjunction ("for / because")' };
                    }
                    if (nextHit) {
                        const nm = getMorph(nextHit.token);
                        if (cleanEng === 'to' && nm.isInfinitive) {
                            return { token: nextHit.token, reason: 'Greek Infinitive ("to ...")' };
                        }
                        const allowedPreps = cleanEng === 'for'
                            ? ['G5228', 'G1519', 'G1223', 'G4012', 'G4314', 'G1909', 'G2596', 'G1063']
                            : ['G1519', 'G4314', 'G1909', 'G2193'];
                        for (let back = 1; back <= 3; back++) {
                            const pi = nextHit.origIdx - back;
                            if (pi >= 0) {
                                const pSt = (tokens[pi].dataset.strongs || '').toUpperCase();
                                if (allowedPreps.includes(pSt)) {
                                    return { token: tokens[pi], reason: '' };
                                }
                            }
                        }
                        if (nm.gramCase === 'Dative') {
                            // If "to those..." and an agreeing Dative article immediately precedes or heads it
                            const nextRaw = (wIdx + 1 < words.length) ? words[wIdx + 1].toLowerCase() : '';
                            if (nextRaw === 'those' || nextRaw === 'the') {
                                for (let back = 1; back <= 4; back++) {
                                    const ai = nextHit.origIdx - back;
                                    if (ai >= 0 && getMorph(tokens[ai]).isArticle && getMorph(tokens[ai]).gramCase === 'Dative') {
                                        return { token: tokens[ai], reason: 'Dative ("to those / to the")' };
                                    }
                                }
                            }
                            return { token: nextHit.token, reason: `Dative case ("${cleanEng}")` };
                        }
                    }
                } else {
                    if (cleanEng === 'for' && wIdx <= 2) {
                        const kiTok = tokens.find((t, ti) => (t.dataset.strongs || '').toUpperCase() === 'H3588' && ti <= 2);
                        if (kiTok) return { token: kiTok, reason: 'Hebrew כִּי ("for / because")' };
                    }
                    if (nextHit) {
                        const nCons = normalizeHebrewConsonants(nextHit.token.dataset.surface || '');
                        if (/^[וו]?ל/.test(nCons)) return { token: nextHit.token, reason: `Hebrew לְ ("${cleanEng}")` };
                        if (nextHit.origIdx > 0 && ['H413', 'H5921'].includes((tokens[nextHit.origIdx - 1].dataset.strongs || '').toUpperCase())) {
                            return { token: tokens[nextHit.origIdx - 1], reason: '' };
                        }
                    }
                }
            }

            // 3. "a" / "an" -> Indefinite noun (Greek & Hebrew have no indefinite article)
            if (cleanEng === 'a' || cleanEng === 'an') {
                const nextHit = findNeighborContent(1, 3);
                if (nextHit) {
                    return { token: nextHit.token, reason: 'Indefinite noun (no word for "a")' };
                }
            }

            // 4. "the" -> Agreeing Greek Article right before following noun (or anarthrous noun itself), or Hebrew הַ prefix
            if (cleanEng === 'the') {
                const nextHit = findNeighborContent(1, 3);
                if (nextHit) {
                    if (!isOt) {
                        const nm = getMorph(nextHit.token);
                        for (let back = 1; back <= 4; back++) {
                            const ai = nextHit.origIdx - back;
                            if (ai < 0) break;
                            const am = getMorph(tokens[ai]);
                            if (am.isArticle && (!nm.gramCase || !am.gramCase || am.gramCase === nm.gramCase)) {
                                return { token: tokens[ai], reason: 'Definite Article ("the")' };
                            }
                        }
                        return { token: nextHit.token, reason: 'Anarthrous noun (English adds "the")' };
                    } else {
                        return { token: nextHit.token, reason: getMorph(nextHit.token).hasArticle ? 'Hebrew Article הַ ("the")' : 'English adds "the"' };
                    }
                }
            }

            // 5. English auxiliary / linking verbs ("are", "is", "was", "were", "be", "been", "may", "have", "has", "had", "will", "shall")
            if (['are', 'is', 'am', 'was', 'were', 'be', 'been', 'being', 'may', 'might', 'will', 'shall', 'would', 'should', 'have', 'has', 'had', 'do', 'does', 'did'].includes(cleanEng)) {
                // First check if an explicit εἰμί (G1510) or הָיָה (H1961) sits nearby
                let eimiTok = null, eimiDist = 999;
                tokens.forEach((t, ti) => {
                    const st = (t.dataset.strongs || '').toUpperCase();
                    if ((!isOt && st === 'G1510') || (isOt && st === 'H1961')) {
                        const d = Math.abs((tokens.length > 1 ? ti / (tokens.length - 1) : 0.5) - relPos);
                        if (d < eimiDist) { eimiDist = d; eimiTok = t; }
                    }
                });
                if (eimiTok && eimiDist < 0.30) {
                    return { token: eimiTok, reason: '' };
                }
                // Otherwise anchor to the following verb / participle / predicate adjective (e.g. "are called", "be multiplied")
                const nextHit = findNeighborContent(1, 4);
                if (nextHit) {
                    return { token: nextHit.token, reason: 'Helper verb (part of verb form)' };
                }
            }

            // 6. "who" / "those" / "which" -> Explicit relative/demonstrative pronoun OR substantival Greek Article / Participle
            if (['who', 'whom', 'whose', 'which', 'those'].includes(cleanEng)) {
                let relTok = null, relDist = 999;
                tokens.forEach((t, ti) => {
                    const st = (t.dataset.strongs || '').toUpperCase();
                    const m = getMorph(t);
                    const isExplicit = (!isOt && (m.isRelative || ['G3739', 'G3748', 'G3778', 'G1565'].includes(st))) || (isOt && st === 'H834');
                    if (isExplicit) {
                        const d = Math.abs((tokens.length > 1 ? ti / (tokens.length - 1) : 0.5) - relPos);
                        if (d < relDist) { relDist = d; relTok = t; }
                    }
                });
                if (relTok && relDist < 0.35) return { token: relTok, reason: '' };
                if (!isOt) {
                    // Check for substantival article (e.g. "to those who are called" -> τοῖς) or participle ("who deny" -> ἀρνούμενοι)
                    const nextHit = findNeighborContent(1, 4);
                    if (nextHit) {
                        const nm = getMorph(nextHit.token);
                        if (nm.isParticiple) {
                            return { token: nextHit.token, reason: 'Participle ("who ...")' };
                        }
                        for (let back = 1; back <= 5; back++) {
                            const ai = nextHit.origIdx - back;
                            if (ai >= 0 && getMorph(tokens[ai]).isArticle) {
                                return { token: tokens[ai], reason: 'Substantival article ("those who")' };
                            }
                        }
                        return { token: nextHit.token, reason: 'Substantival ("those who")' };
                    }
                }
            }

            return null;
        }

        async function highlightMatchingOriginalWords(bookNum, chapterNum, verseNum, engWord, relPos, contextInfo = null) {
            const expectedPrefix = `${bookNum}_${chapterNum}_`;
            if (!currentParallelChapKey || !currentParallelChapKey.startsWith(expectedPrefix)) {
                await syncParallelOriginalPane(true, bookNum, chapterNum);
            }

            const contentEl = document.getElementById('parallelOriginalContent');
            if (!contentEl) return null;

            contentEl.querySelectorAll('.orig-word-active').forEach(el => el.classList.remove('orig-word-active'));
            contentEl.querySelectorAll('.parallel-verse-focused').forEach(el => el.classList.remove('parallel-verse-focused'));

            const verseSpan = contentEl.querySelector(`.parallel-verse-block[data-parallel-verse="${verseNum}"]`);
            if (verseSpan) {
                verseSpan.classList.add('parallel-verse-focused');
            }

            const tokens = Array.from(contentEl.querySelectorAll(`.orig-word-token[data-verse-num="${verseNum}"]`));
            if (tokens.length === 0) return null;

            const cleanEng = String(engWord || '').toLowerCase().replace(/[^a-z]/g, '');
            const ctxInfo = getVerseEnglishWordsContext(bookNum, chapterNum, verseNum, engWord, relPos, contextInfo);

            // 0. Exact unfoldingWord ULT <-> SRGNT/UGNT & UHB word alignment lookup (from Door43 \zaln-s tags!)
            const ultCtx = { strongs: new Set(), lemmas: new Set(), contents: new Set() };
            if (currentOtVersionSlug === 'ULT' && scriptureDataCache.ultAlignMap) {
                const vAligns = scriptureDataCache.ultAlignMap.get(`${bookNum}_${chapterNum}_${verseNum}`);
                if (Array.isArray(vAligns) && vAligns.length > 0) {
                    const cleanExact = String(engWord || '').toLowerCase().replace(/[^a-z0-9']/g, '');
                    vAligns.forEach(al => {
                        if (al.ew && (al.ew.includes(cleanExact) || al.ew.includes(cleanEng))) {
                            if (al.s) ultCtx.strongs.add(al.s.toUpperCase());
                            if (al.l) ultCtx.lemmas.add(al.l);
                            if (al.c) ultCtx.contents.add(al.c);
                        }
                    });
                }
            }

            // 1. Check syntactic helper-word resolver FIRST (unless ULT gave a direct alignment tag)
            let bestToken = null;
            let alignmentReason = '';
            if (ultCtx.strongs.size === 0 && ultCtx.lemmas.size === 0 && ENGLISH_STOP_AND_HELPER_WORDS.has(cleanEng)) {
                const helperRes = resolveEnglishHelperWordToOrigToken(cleanEng, tokens, relPos, bookNum, ctxInfo, ultCtx);
                if (helperRes && helperRes.token) {
                    bestToken = helperRes.token;
                    alignmentReason = helperRes.reason || '';
                }
            }

            // 2. Score every token in the verse with strict function-word rules + neighbor-phrase anchoring!
            if (!bestToken) {
                // Find adjacent English content word matches to disambiguate repeated words (e.g. "Jesus Christ" twice in Jude 1:1!)
                const prevEng = (ctxInfo.wordIdx > 0) ? ctxInfo.words[ctxInfo.wordIdx - 1] : '';
                const nextEng = (ctxInfo.wordIdx >= 0 && ctxInfo.wordIdx + 1 < ctxInfo.words.length) ? ctxInfo.words[ctxInfo.wordIdx + 1] : '';
                const prevClean = prevEng.toLowerCase().replace(/[^a-z]/g, '');
                const nextClean = nextEng.toLowerCase().replace(/[^a-z]/g, '');

                let bestScore = -1;
                tokens.forEach((tokEl, idx) => {
                    let score = scoreEnglishWordAgainstOrigToken(cleanEng, tokEl, idx, tokens.length, relPos, ultCtx);

                    // Neighbor-context bonus: if adjacent English word matches an adjacent Greek/Hebrew word, boost strongly!
                    if (score > 0) {
                        if (prevClean && !ENGLISH_STOP_AND_HELPER_WORDS.has(prevClean)) {
                            const prevPos = Math.max(0, relPos - (1 / Math.max(2, ctxInfo.words.length)));
                            for (const off of [-1, 1, -2]) {
                                const ni = idx + off;
                                if (ni >= 0 && ni < tokens.length) {
                                    if (scoreEnglishWordAgainstOrigToken(prevClean, tokens[ni], ni, tokens.length, prevPos, null) >= 180) {
                                        score += 55;
                                        break;
                                    }
                                }
                            }
                        }
                        if (nextClean && !ENGLISH_STOP_AND_HELPER_WORDS.has(nextClean)) {
                            const nextPos = Math.min(1, relPos + (1 / Math.max(2, ctxInfo.words.length)));
                            for (const off of [1, -1, 2]) {
                                const ni = idx + off;
                                if (ni >= 0 && ni < tokens.length) {
                                    if (scoreEnglishWordAgainstOrigToken(nextClean, tokens[ni], ni, tokens.length, nextPos, null) >= 180) {
                                        score += 55;
                                        break;
                                    }
                                }
                            }
                        }
                    }

                    if (score > bestScore) {
                        bestScore = score;
                        bestToken = tokEl;
                    }
                });

                // 3. Clean fallback if a rare English word had no direct gloss match
                if (!bestToken || bestScore <= 0) {
                    const approxIdx = Math.min(tokens.length - 1, Math.max(0, Math.round(relPos * (tokens.length - 1))));
                    bestToken = tokens[approxIdx];
                    alignmentReason = 'Approx. position';
                }
            }

            if (bestToken) {
                bestToken.classList.add('orig-word-active');
                updateParallelHoverInfoBar(engWord, bestToken, alignmentReason);
            }
            return bestToken;
        }

        function handleOriginalTokenHover(tokEl, evt = null) {
            if (!isParallelViewActive || !tokEl) return;
            if (isWordHoverFrozen(evt || window.event)) return;
            lastHoveredEngKey = `orig_${tokEl.dataset.bookNum || ''}_${tokEl.dataset.chapterNum || ''}_${tokEl.dataset.verseNum || ''}_${tokEl.dataset.wordIdx || ''}`;
            const contentEl = document.getElementById('parallelOriginalContent');
            if (contentEl) {
                contentEl.querySelectorAll('.orig-word-active').forEach(el => el.classList.remove('orig-word-active'));
            }
            tokEl.classList.add('orig-word-active');

            const bookNum = parseInt(tokEl.dataset.bookNum || '40', 10);
            const chapterNum = parseInt(tokEl.dataset.chapterNum || '1', 10);
            const verseNum = parseInt(tokEl.dataset.verseNum || '1', 10);
            const wordIdx = parseInt(tokEl.dataset.wordIdx || '0', 10);
            const totalWords = Math.max(1, parseInt(tokEl.dataset.totalWords || '1', 10));
            const relPos = totalWords > 1 ? (wordIdx / (totalWords - 1)) : 0.5;

            const verseBlocks = getVerseBlocksFast(bookNum, chapterNum, verseNum, null);
            if (verseBlocks.length === 0) {
                updateParallelHoverInfoBar('', tokEl);
                return;
            }

            // Collect all English word ranges in the matching verse blocks
            const wordCandidates = [];
            verseBlocks.forEach(blk => {
                const walker = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, null, false);
                let tNode;
                while ((tNode = walker.nextNode())) {
                    if (tNode.parentElement && tNode.parentElement.closest('.lf-cf-inline-badge, .ot-in-nt-inline-badge')) continue;
                    const txt = tNode.nodeValue || '';
                    const wRegex = /[a-zA-Z’'-]+/g;
                    let m;
                    while ((m = wRegex.exec(txt)) !== null) {
                        wordCandidates.push({
                            node: tNode,
                            start: m.index,
                            end: m.index + m[0].length,
                            word: m[0]
                        });
                    }
                }
            });

            if (wordCandidates.length === 0) {
                updateParallelHoverInfoBar('', tokEl);
                return;
            }

            // Exact unfoldingWord ULT alignment lookup for Original -> English hover
            const ultTargetEngWords = new Set();
            if (currentOtVersionSlug === 'ULT' && scriptureDataCache.ultAlignMap) {
                const vAligns = scriptureDataCache.ultAlignMap.get(`${bookNum}_${chapterNum}_${verseNum}`);
                if (Array.isArray(vAligns) && vAligns.length > 0) {
                    const tokStrong = (tokEl.dataset.strongs || '').toUpperCase();
                    const tokLem = normOrigForUltAlign(tokEl.dataset.lemma || '');
                    const tokSurf = normOrigForUltAlign(tokEl.dataset.surface || tokEl.textContent || '');
                    vAligns.forEach(al => {
                        const hit = (tokStrong && al.s && al.s.toUpperCase() === tokStrong)
                            || (tokLem && al.l && al.l === tokLem)
                            || (tokSurf && al.c && al.c === tokSurf);
                        if (hit && Array.isArray(al.ew)) {
                            al.ew.forEach(w => ultTargetEngWords.add(w));
                        }
                    });
                }
            }

            let bestCand = null;
            let bestScore = -1;
            wordCandidates.forEach((cand, idx) => {
                const cleanW = cand.word.toLowerCase().replace(/[^a-z]/g, '');
                const cleanWAp = cand.word.toLowerCase().replace(/[^a-z0-9']/g, '');
                if (cleanW.length < 1) return;
                const candRelPos = wordCandidates.length > 1 ? (idx / (wordCandidates.length - 1)) : 0.5;
                const posProx = 1 - Math.abs(candRelPos - relPos);
                let score = 0;

                if (ultTargetEngWords.size > 0 && (ultTargetEngWords.has(cleanWAp) || ultTargetEngWords.has(cleanW))) {
                    score = 1200 + posProx * 50;
                } else {
                    score = scoreEnglishWordAgainstOrigToken(cleanW, tokEl, wordIdx, totalWords, candRelPos, null);
                }

                if (score > bestScore) {
                    bestScore = score;
                    bestCand = cand;
                }
            });

            if (!bestCand || bestScore <= 0) {
                const approxIdx = Math.min(wordCandidates.length - 1, Math.max(0, Math.round(relPos * (wordCandidates.length - 1))));
                bestCand = wordCandidates[approxIdx];
            }

            if (bestCand) {
                const range = document.createRange();
                range.setStart(bestCand.node, bestCand.start);
                range.setEnd(bestCand.node, bestCand.end);
                const rects = range.getClientRects();
                const hoverBox = document.getElementById('englishHoverHighlightBox');
                const wrapperEl = document.getElementById('editorWrapper');
                if (rects.length > 0 && hoverBox && wrapperEl) {
                    const r = rects[0];
                    const wRect = wrapperEl.getBoundingClientRect();
                    hoverBox.style.display = 'block';
                    hoverBox.style.left = `${(r.left - wRect.left) - 2}px`;
                    hoverBox.style.top = `${(r.top - wRect.top) - 1}px`;
                    hoverBox.style.width = `${r.width + 4}px`;
                    hoverBox.style.height = `${r.height + 2}px`;
                }
                updateParallelHoverInfoBar(bestCand.word, tokEl);
            }
        }

       function handleOriginalTokenClick(tokEl) {
            if (!tokEl) return;
            if (window.event && (window.event.metaKey || window.event.ctrlKey)) return;
            const bookNum = parseInt(tokEl.dataset.bookNum || '40', 10);
            const strongs = tokEl.dataset.strongs || '';
            const lemma = tokEl.dataset.lemma || tokEl.dataset.surface || '';
            if (bookNum <= 39) {
                openBdbModal(strongs || lemma);
            } else {
                openThayersModal(strongs || lemma);
            }
        }
      
	function handleEditorWordHoverMove(e) {
            handleSubordinateClauseHoverMove(e);
            if (!isParallelViewActive || !editor) return;
            if (isWordHoverFrozen(e)) return;

            // 1. Find the exact clause/verse block in #flowEditor under the mouse
            let block = e.target && e.target.closest ? e.target.closest('#flowEditor > div:not(.lex-chapter-banner)') : null;
            if (!block) {
                // Fallback by Y coordinate if an overlay intercepted e.target
                const visBlocks = getVisibleViewportBlocks();
                for (let i = 0; i < visBlocks.length; i++) {
                    const bRect = visBlocks[i].getBoundingClientRect();
                    if (e.clientY >= bRect.top - 2 && e.clientY <= bRect.bottom + 2 && e.clientX >= bRect.left - 10 && e.clientX <= bRect.right + 10) {
                        block = visBlocks[i];
                        break;
                    }
                }
            }
            if (!block || block === editor || block.classList.contains('lex-chapter-banner')) {
                clearParallelHoverHighlights();
                return;
            }

            const bookNum = parseInt(block.dataset.bookNum || '40', 10);
            const chapterNum = parseInt(block.dataset.chapterNum || '1', 10);
            const verseNum = parseInt(block.dataset.verseNum || '1', 10);

            // 2. Collect all words across all blocks of this verse in #flowEditor and find the exact word under (e.clientX, e.clientY)
            const verseBlocks = getVerseBlocksFast(bookNum, chapterNum, verseNum, block);
            if (verseBlocks.length === 0) verseBlocks.push(block);

            const wordTokenRegex = /[a-zA-Z0-9’'\u0300-\u036F\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF\uFB1D-\uFB4F-]+/g;
            const allVerseWords = [];
            let hitWordIndex = -1;
            let hitRect = null;

            verseBlocks.forEach(vb => {
                const walker = document.createTreeWalker(vb, NodeFilter.SHOW_TEXT, null, false);
                let tNode;
                while ((tNode = walker.nextNode())) {
                    const txt = tNode.nodeValue || '';
                    let m;
                    wordTokenRegex.lastIndex = 0;
                    while ((m = wordTokenRegex.exec(txt)) !== null) {
                        const rawW = m[0];
                        const cleanW = rawW.replace(/^[’',.;··—\[\]־-]+|[’',.;··—\[\]־-]+$/g, '');
                        if (!cleanW) continue;

                        // If Hebrew maqqef (־) joins multiple words in one token, split or keep track
                        const wIdx = allVerseWords.length;
                        const entry = {
                            node: tNode,
                            start: m.index,
                            end: m.index + rawW.length,
                            word: cleanW,
                            block: vb,
                            wordIdx: wIdx
                        };
                        allVerseWords.push(entry);

                        if (vb === block && hitWordIndex === -1) {
                            const r = document.createRange();
                            r.setStart(tNode, entry.start);
                            r.setEnd(tNode, entry.end);
                            const rects = r.getClientRects();
                            for (let ri = 0; ri < rects.length; ri++) {
                                const rc = rects[ri];
                                if (e.clientX >= rc.left - 5 && e.clientX <= rc.right + 5 && e.clientY >= rc.top - 4 && e.clientY <= rc.bottom + 4) {
                                    hitWordIndex = wIdx;
                                    hitRect = rc;
                                    break;
                                }
                            }
                        }
                    }
                }
            });

            if (hitWordIndex === -1 || !hitRect) {
                clearParallelHoverHighlights();
                return;
            }

            const hitEntry = allVerseWords[hitWordIndex];
            const hoveredWord = hitEntry.word;

            // 3. Draw the blue highlight box around the hovered word in the left pane (#flowEditor)
            const hoverBox = document.getElementById('englishHoverHighlightBox');
            const wrapperEl = document.getElementById('editorWrapper');
            if (hoverBox && wrapperEl) {
                const wRect = wrapperEl.getBoundingClientRect();
                hoverBox.style.display = 'block';
                hoverBox.style.left = `${(hitRect.left - wRect.left) - 2}px`;
                hoverBox.style.top = `${(hitRect.top - wRect.top) - 1}px`;
                hoverBox.style.width = `${hitRect.width + 4}px`;
                hoverBox.style.height = `${hitRect.height + 2}px`;
            }

            const hoverKey = `${bookNum}_${chapterNum}_${verseNum}_${hitWordIndex}_${hoveredWord}`;
            if (hoverKey === lastHoveredEngKey) return;
            lastHoveredEngKey = hoverKey;

            // Relative word index (0.0 = first word of verse, 1.0 = last word of verse — works identically for RTL Hebrew and LTR English!)
            const relPos = allVerseWords.length > 1 ? (hitWordIndex / (allVerseWords.length - 1)) : 0.5;
            const isOrigScriptHovered = /[\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF\uFB1D-\uFB4F]/.test(hoveredWord);

            if (currentCorpusType === 'srgnt' || isOrigScriptHovered) {
                highlightMatchingRightPaneEnglishFromLeftOriginal(hoveredWord, bookNum, chapterNum, verseNum, relPos);
            } else {
                highlightMatchingOriginalWords(bookNum, chapterNum, verseNum, hoveredWord, relPos, {
                    words: allVerseWords.map(w => w.word),
                    wordIdx: hitWordIndex
                });
            }
        }

        async function highlightMatchingRightPaneEnglishFromLeftOriginal(origSurfaceWord, bookNum, chapterNum, verseNum, relativePos) {
            const expectedChapKey = `${bookNum}_${chapterNum}_engRight`;
            if (currentParallelChapKey !== expectedChapKey) {
                await syncParallelOriginalPane(true, bookNum, chapterNum);
            }

            const contentEl = document.getElementById('parallelOriginalContent');
            if (!contentEl) return;

            contentEl.querySelectorAll('.orig-word-active').forEach(el => {
                el.classList.remove('orig-word-active');
                if (el.classList.contains('eng-parallel-token')) {
                    el.style.backgroundColor = '';
                    el.style.border = '';
                    el.style.color = '';
                    el.style.boxShadow = '';
                }
            });
            contentEl.querySelectorAll('.parallel-verse-focused').forEach(el => el.classList.remove('parallel-verse-focused'));

            const verseSpan = contentEl.querySelector(`.parallel-verse-block[data-parallel-verse="${verseNum}"]`);
            if (verseSpan) {
                verseSpan.classList.add('parallel-verse-focused');
            }

            const bankTokens = Array.from(contentEl.querySelectorAll(`.orig-word-token[data-verse-num="${verseNum}"]`));
            const isOt = bookNum <= 39;
            let matchedOrigTok = null;

            // If hovering a maqqef-joined Hebrew word (e.g. עַל־פְּנֵי or וַיְהִי־אוֹר), check all parts
            const subParts = String(origSurfaceWord || '').split(/[-־]+/).filter(Boolean);
            const normTargets = subParts.map(sp => isOt ? normalizeHebrewConsonants(sp) : normalizeGreekWord(sp)).filter(Boolean);

            if (bankTokens.length > 0) {
                const approxIdx = Math.min(bankTokens.length - 1, Math.max(0, Math.round(relativePos * (bankTokens.length - 1))));
                let bestDist = 9999;
                bankTokens.forEach((t, tIdx) => {
                    const tSurf = t.dataset.surface || '';
                    const tNorm = isOt ? normalizeHebrewConsonants(tSurf) : normalizeGreekWord(tSurf);
                    if (tNorm && normTargets.some(nt => nt === tNorm || (nt.length >= 3 && (tNorm.includes(nt) || nt.includes(tNorm))))) {
                        const dist = Math.abs(tIdx - approxIdx);
                        if (dist < bestDist) {
                            bestDist = dist;
                            matchedOrigTok = t;
                        }
                    }
                });
                if (!matchedOrigTok) {
                    matchedOrigTok = bankTokens[approxIdx];
                }
            }

            // If bankToken didn't have a gloss (e.g. unpointed fallback), resolve it on the fly!
            let glossStr = matchedOrigTok ? ((matchedOrigTok.dataset.kjvGloss || '') + ' ' + (matchedOrigTok.dataset.gloss || '')).toLowerCase().trim() : '';
            let strongsCode = matchedOrigTok ? (matchedOrigTok.dataset.strongs || '').toUpperCase() : '';
            if (!glossStr && origSurfaceWord) {
                const liveResolved = isOt ? resolveHebrewSurfaceWord(origSurfaceWord, strongsCode) : resolveGreekSurfaceWord(origSurfaceWord, '', strongsCode);
                if (liveResolved) {
                    glossStr = ((liveResolved.kjvGlossLower || '') + ' ' + (liveResolved.glossLower || '')).trim();
                    if (!strongsCode && liveResolved.strongs) strongsCode = liveResolved.strongs.toUpperCase();
                }
            }

            const engSpans = Array.from(contentEl.querySelectorAll(`.eng-parallel-token[data-verse-num="${verseNum}"]`));
            if (engSpans.length === 0) {
                if (matchedOrigTok) updateParallelHoverInfoBar('', matchedOrigTok);
                return;
            }

            let bestEngSpan = null;
            let bestScore = -1;
            const origTokIdx = matchedOrigTok ? parseInt(matchedOrigTok.dataset.wordIdx || '0', 10) : 0;
            const origTotalToks = matchedOrigTok ? Math.max(1, parseInt(matchedOrigTok.dataset.totalWords || '1', 10)) : 1;

            engSpans.forEach((sp, idx) => {
                const cleanW = (sp.dataset.word || '').toLowerCase().replace(/[^a-z]/g, '');
                if (cleanW.length < 1) return;
                const spRelPos = engSpans.length > 1 ? (idx / (engSpans.length - 1)) : 0.5;
                const posProx = 1 - Math.abs(spRelPos - relativePos);
                let score = matchedOrigTok
                    ? scoreEnglishWordAgainstOrigToken(cleanW, matchedOrigTok, origTokIdx, origTotalToks, spRelPos, null)
                    : 0;

                if (strongsCode && typeof strictConstructConceptLexemes !== 'undefined') {
                    Object.values(strictConstructConceptLexemes).forEach(cfg => {
                        if (cfg.strongs.includes(strongsCode) && cfg.engForms.includes(cleanW)) {
                            score = Math.max(score, 650 + posProx * 40);
                        }
                    });
                }

                if (score > bestScore) {
                    bestScore = score;
                    bestEngSpan = sp;
                }
            });

            if (!bestEngSpan || bestScore <= 0) {
                bestEngSpan = engSpans[Math.min(engSpans.length - 1, Math.max(0, Math.round(relativePos * (engSpans.length - 1))))];
            }

            if (bestEngSpan) {
                if (typeof styleActiveRightPaneEnglishToken === 'function') {
                    styleActiveRightPaneEnglishToken(bestEngSpan);
                } else {
                    bestEngSpan.classList.add('orig-word-active');
                    bestEngSpan.style.backgroundColor = 'rgba(59, 130, 246, 0.28)';
                    bestEngSpan.style.border = '1.5px solid rgba(59, 130, 246, 0.88)';
                }
                if (matchedOrigTok) {
                    updateParallelHoverInfoBar(bestEngSpan.dataset.word || bestEngSpan.textContent, matchedOrigTok);
                }

            }
        }

        async function handleRightPaneEnglishWordHover(engSpanEl) {
            if (!isParallelViewActive || !engSpanEl) return;
            if (isWordHoverFrozen(window.event)) return;
            lastHoveredEngKey = `engRight_${engSpanEl.dataset.bookNum || ''}_${engSpanEl.dataset.chapterNum || ''}_${engSpanEl.dataset.verseNum || ''}_${engSpanEl.dataset.wordIdx || ''}`;

            const contentEl = document.getElementById('parallelOriginalContent');
            if (contentEl) {
                contentEl.querySelectorAll('.orig-word-active').forEach(el => {
                    el.classList.remove('orig-word-active');
                    if (el.classList.contains('eng-parallel-token')) {
                        el.style.backgroundColor = '';
                        el.style.border = '';
                        el.style.color = '';
                        el.style.boxShadow = '';
                    }
                });
            }
            if (typeof styleActiveRightPaneEnglishToken === 'function') {
                styleActiveRightPaneEnglishToken(engSpanEl);
            } else {
                engSpanEl.classList.add('orig-word-active');
                engSpanEl.style.backgroundColor = 'rgba(59, 130, 246, 0.28)';
            }

            const engWord = engSpanEl.dataset.word || engSpanEl.textContent.trim();
            const bookNum = parseInt(engSpanEl.dataset.bookNum || '40', 10);
            const chapterNum = parseInt(engSpanEl.dataset.chapterNum || '1', 10);
            const verseNum = parseInt(engSpanEl.dataset.verseNum || '1', 10);
            const wordIdx = parseInt(engSpanEl.dataset.wordIdx || '0', 10);
            const totalWords = Math.max(1, parseInt(engSpanEl.dataset.totalWords || '1', 10));
            const relPos = totalWords > 1 ? (wordIdx / (totalWords - 1)) : 0.5;

            const rightVerseEngSpans = contentEl ? Array.from(contentEl.querySelectorAll(`.eng-parallel-token[data-verse-num="${verseNum}"]`)) : [];
            const activeOrigTok = await highlightMatchingOriginalWords(bookNum, chapterNum, verseNum, engWord, relPos, {
                words: rightVerseEngSpans.map(s => s.dataset.word || s.textContent.trim()),
                wordIdx: wordIdx
            });
            const matchedTok = activeOrigTok || (contentEl ? contentEl.querySelector('.orig-word-token.orig-word-active') : null);
            if (!matchedTok || !editor) return;

            const isOt = bookNum <= 39;
            const targetSurf = matchedTok.dataset.surface || '';
            const normTarget = isOt ? normalizeHebrewConsonants(targetSurf) : normalizeGreekWord(targetSurf);

            const verseBlocks = getVerseBlocksFast(bookNum, chapterNum, verseNum, null);

            const origCandidates = [];
            for (const blk of verseBlocks) {
                const walker = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, null, false);
                let tNode;
                while ((tNode = walker.nextNode())) {
                    const txt = tNode.nodeValue || '';
                    const wRegex = /[\u0300-\u036F\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF\uFB1D-\uFB4F]+/g;
                    let m;
                    while ((m = wRegex.exec(txt)) !== null) {
                        origCandidates.push({
                            node: tNode,
                            start: m.index,
                            end: m.index + m[0].length,
                            word: m[0],
                            norm: isOt ? normalizeHebrewConsonants(m[0]) : normalizeGreekWord(m[0])
                        });
                    }
                }
            }

            if (origCandidates.length === 0) return;
            const approxOrigIdx = Math.min(origCandidates.length - 1, Math.max(0, Math.round(relPos * (origCandidates.length - 1))));
            let bestCand = null;
            let bestDist = 9999;

            origCandidates.forEach((cand, cIdx) => {
                if (cand.norm && (cand.norm === normTarget || (normTarget.length >= 3 && cand.norm.includes(normTarget)))) {
                    const dist = Math.abs(cIdx - approxOrigIdx);
                    if (dist < bestDist) {
                        bestDist = dist;
                        bestCand = cand;
                    }
                }
            });
            if (!bestCand) {
                bestCand = origCandidates[approxOrigIdx];
            }

            if (bestCand) {
                const r = document.createRange();
                r.setStart(bestCand.node, bestCand.start);
                r.setEnd(bestCand.node, bestCand.end);
                const rects = r.getClientRects();
                const hoverBox = document.getElementById('englishHoverHighlightBox');
                const wrapper = document.getElementById('editorWrapper');
                if (rects.length > 0 && hoverBox && wrapper) {
                    const wRect = wrapper.getBoundingClientRect();
                    const rect = rects[0];
                    hoverBox.style.display = 'block';
                    hoverBox.style.left = `${rect.left - wRect.left - 3}px`;
                    hoverBox.style.top = `${rect.top - wRect.top - 1}px`;
                    hoverBox.style.width = `${rect.width + 6}px`;
                    hoverBox.style.height = `${rect.height + 2}px`;
                }
            }
        }

        /* =========================================================================
           CORE LEXFLOW ENGINE
           ========================================================================= */

        function hexToRgba(hex, alpha) {
            let c = (hex || '#f97316').replace('#', '');
            if (c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
            const num = parseInt(c, 16);
            return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
        }

        function getSavedCustomRelations() {
            try {
                return JSON.parse(localStorage.getItem('lexflow_customRelations') || '[]');
            } catch (e) {
                return [];
            }
        }

        function renderSavedCustomRelations() {
            const container = document.getElementById('savedCustomRelList');
            if (!container) return;
            container.innerHTML = '';
            const list = getSavedCustomRelations();
            list.forEach(item => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'sem-chip';
                const bg = hexToRgba(item.color, 0.18);
                const border = hexToRgba(item.color, 0.45);
                btn.style.cssText = `background: ${bg}; color: ${item.color}; border: 1px solid ${border};`;
                btn.textContent = item.label;
                btn.onclick = () => applySemanticRelation(item.label, item.color, bg, item.color);
                container.appendChild(btn);
            });
        }

        function openSemanticMenuForBlock(block, anchorEl, e) {
            e.stopPropagation();
            hideContextMenu();
            activeSemanticBlock = block;
            renderSavedCustomRelations();

            const nameInput = document.getElementById('customRelNameInput');
            const colorInput = document.getElementById('customRelColorInput');
            if (nameInput) nameInput.value = '';
            if (colorInput) colorInput.value = block.dataset.relDot || '#f97316';

            semanticMenu.style.display = 'block';
            const rect = anchorEl.getBoundingClientRect();
            const menuW = semanticMenu.offsetWidth || 280;
            const menuH = semanticMenu.offsetHeight || 310;

            let left = rect.left;
            let top = rect.bottom + 6;
            if (left + menuW > window.innerWidth - 12) {
                left = Math.max(12, window.innerWidth - menuW - 12);
            }
            if (top + menuH > window.innerHeight - 12) {
                top = Math.max(12, rect.top - menuH - 6);
            }
            semanticMenu.style.left = `${left}px`;
            semanticMenu.style.top = `${top}px`;
        }

        function hideSemanticMenu() {
            if (semanticMenu) semanticMenu.style.display = 'none';
            activeSemanticBlock = null;
        }

        function applySemanticRelation(label, dotColor, bgColor, textColor) {
            if (!activeSemanticBlock) return;
            activeSemanticBlock.dataset.relation = label;
            activeSemanticBlock.dataset.relDot = dotColor;
            activeSemanticBlock.dataset.relBg = bgColor;
            activeSemanticBlock.dataset.relText = textColor;
            hideSemanticMenu();
            syncOverlayControls();
            saveActiveProjectData();
        }

        function applyCustomSemanticRelation() {
            if (!activeSemanticBlock) return;
            const nameInput = document.getElementById('customRelNameInput');
            const colorInput = document.getElementById('customRelColorInput');
            const label = (nameInput.value || '').trim() || 'Custom';
            const color = colorInput.value || '#f97316';
            const bg = hexToRgba(color, 0.18);

            const saved = getSavedCustomRelations();
            if (!saved.some(r => r.label.toLowerCase() === label.toLowerCase())) {
                saved.push({ label, color });
                localStorage.setItem('lexflow_customRelations', JSON.stringify(saved.slice(-10)));
            }
            applySemanticRelation(label, color, bg, color);
        }

        function clearClauseSemanticRelation() {
            if (!activeSemanticBlock) return;
            activeSemanticBlock.removeAttribute('data-relation');
            activeSemanticBlock.removeAttribute('data-rel-dot');
            activeSemanticBlock.removeAttribute('data-rel-bg');
            activeSemanticBlock.removeAttribute('data-rel-text');
            hideSemanticMenu();
            syncOverlayControls();
            saveActiveProjectData();
        }

        function initBibleHubSelects() {
            const bookSel = document.getElementById('bhBookSelect');
            const chapSel = document.getElementById('bhChapSelect');
            const verseSel = document.getElementById('bhVerseSelect');
            if (bookSel && bookSel.options.length === 0) {
                bibleBooksList.forEach(b => {
                    const opt = document.createElement('option');
                    opt.value = b.slug;
                    opt.textContent = b.name;
                    bookSel.appendChild(opt);
                });
            }
            if (chapSel && chapSel.options.length === 0) {
                for (let c = 1; c <= 150; c++) {
                    const opt = document.createElement('option');
                    opt.value = c;
                    opt.textContent = c;
                    chapSel.appendChild(opt);
                }
            }
            if (verseSel && verseSel.options.length === 0) {
                for (let v = 1; v <= 176; v++) {
                    const opt = document.createElement('option');
                    opt.value = v;
                    opt.textContent = v;
                    verseSel.appendChild(opt);
                }
            }
        }

        function parsePassageForBibleHub(inputStr) {
            const cleaned = (inputStr || '1 Peter 1:1').trim();
            const match = cleaned.match(/^([1-3]?\s*[a-zA-Z\s]+?)\s*([0-9]+)(?::([0-9]+))?/);
            if (match) {
                const rawBookKey = match[1].toLowerCase().replace(/\s+/g, '');
                const chapter = parseInt(match[2], 10) || 1;
                const firstVerse = match[3] ? parseInt(match[3], 10) : 1;
                const foundBook = bibleBooksList.find(b => b.aliases.includes(rawBookKey) || b.name.toLowerCase().replace(/\s+/g, '') === rawBookKey);
                return {
                    slug: foundBook ? foundBook.slug : '1_peter',
                    chapter: chapter,
                    verse: firstVerse
                };
            }
            return { slug: '1_peter', chapter: 1, verse: 1 };
        }

        function openBibleHubModal() {
            initBibleHubSelects();
            const passageVal = document.getElementById('passageRefInput').value;
            const parsed = parsePassageForBibleHub(passageVal);
            document.getElementById('bhBookSelect').value = parsed.slug;
            document.getElementById('bhChapSelect').value = parsed.chapter;
            document.getElementById('bhVerseSelect').value = parsed.verse;
            renderBibleHubViewer();
            document.getElementById('bibleHubPopupWindow').classList.remove('hidden');
        }

        function closeBibleHubModal() {
            document.getElementById('bibleHubPopupWindow').classList.add('hidden');
        }

        function stepBhVerse(direction) {
            const verseSelect = document.getElementById('bhVerseSelect');
            const newIdx = verseSelect.selectedIndex + direction;
            if (newIdx >= 0 && newIdx < verseSelect.options.length) {
                verseSelect.selectedIndex = newIdx;
                renderBibleHubViewer();
            }
        }

        function renderBibleHubViewer() {
            const bookSelect = document.getElementById('bhBookSelect');
            const slug = bookSelect.value || '1_peter';
            const bookName = bookSelect.options[bookSelect.selectedIndex] ? bookSelect.options[bookSelect.selectedIndex].text : '1 Peter';
            const chapter = document.getElementById('bhChapSelect').value || 1;
            const verse = document.getElementById('bhVerseSelect').value || 1;
            const targetUrl = `https://biblehub.com/interlinear/${slug}/${chapter}-${verse}.htm`;

            document.getElementById('bibleHubHeaderPassageBadge').textContent = `${bookName} ${chapter}:${verse}`;
            document.getElementById('bibleHubExternalLink').href = targetUrl;
            document.getElementById('bibleHubIframe').src = targetUrl;
        }

        function openSrgntWebModal() {
            const modal = document.getElementById('srgntWebModal');
            const iframe = document.getElementById('srgntIframe');
            const extLink = document.getElementById('srgntExternalLink');
            const subtext = document.getElementById('srgntModalSubtext');
            const passageVal = document.getElementById('passageRefInput').value.trim() || 'Not Set';
            const collationHomeUrl = 'https://greekcntr.org/collation/index.html';

            if (subtext) subtext.textContent = `Target Passage Reference: ${passageVal}`;
            if (extLink) extLink.href = collationHomeUrl;
            if (iframe && iframe.src !== collationHomeUrl) {
                iframe.src = collationHomeUrl;
            }
            if (modal) modal.classList.remove('hidden');
        }

        function closeSrgntWebModal() {
            const modal = document.getElementById('srgntWebModal');
            if (modal) modal.classList.add('hidden');
        }

        function closeInterlinearLightbox() {
            const lb = document.getElementById('interlinearLightbox');
            if (lb) lb.classList.add('hidden');
            activeLightboxBlock = null;
        }

        function clearPassageInput() {
            const passageInput = document.getElementById('passageRefInput');
            if (passageInput) {
                passageInput.value = '';
                passageInput.focus();
                saveActiveProjectData();
            }
        }

        function getActiveClauseBlock() {
            const selection = window.getSelection();
            if (!selection || !selection.rangeCount) return null;
            let node = selection.anchorNode;
            while (node && node.parentNode !== editor && node !== editor) {
                node = node.parentNode;
            }
            if (node && node !== editor && !node.classList.contains('lex-chapter-banner')) {
                return node;
            }
            return null;
        }

        function refreshDocumentBlockAttributes() {
            if (!editor) return;
            const children = editor.children;
            let prevBlock = null;
            let prevKey = '';
            let currentBookNum = '40';
            let currentBookName = 'Matthew';
            let currentChapNum = '1';

            for (let i = 0; i < children.length; i++) {
                const block = children[i];
                if (block.classList.contains('lex-section-heading') || block.classList.contains('lex-para-break') || (block.dataset && block.dataset.lfUiOnly === 'true')) {
                    continue;
                }
                if (block.classList.contains('lex-chapter-banner')) {
                    if (prevBlock && prevBlock.dataset.splitVerse === 'true') {
                        prevBlock.dataset.splitVerseEnd = 'true';
                    }
                    currentBookNum = block.dataset.bookNum || currentBookNum;
                    currentBookName = block.dataset.bookName || currentBookName;
                    currentChapNum = block.dataset.chapterNum || currentChapNum;
                    prevBlock = null;
                    prevKey = '';
                    continue;
                }

                // Auto-promote any thought-spacer that now contains typed or pasted text (e.g. extracted ^clause)
                if (block.classList.contains('lex-thought-spacer') || block.dataset.thoughtSpacer === 'true') {
                    if ((block.textContent || '').replace(/\u200B/g, '').trim().length > 0) {
                        block.classList.remove('lex-thought-spacer');
                        delete block.dataset.thoughtSpacer;
                        block.dataset.edited = 'true';
                    } else {
                        continue;
                    }
                }

                if (!block.dataset.bookNum) block.dataset.bookNum = currentBookNum;
                if (!block.dataset.bookName) block.dataset.bookName = currentBookName;
                if (!block.dataset.chapterNum) block.dataset.chapterNum = currentChapNum;
                if (!block.dataset.verseNum) {
                    block.dataset.verseNum = prevBlock && prevBlock.dataset.verseNum ? prevBlock.dataset.verseNum : '1';
                }

                const vKey = `${block.dataset.bookNum}_${block.dataset.chapterNum}_${block.dataset.verseNum}`;
                if (prevBlock && vKey === prevKey) {
                    prevBlock.dataset.splitVerse = 'true';
                    prevBlock.removeAttribute('data-split-verse-end');
                    block.dataset.splitVerse = 'true';
                    block.dataset.verseCont = 'true';
                    block.removeAttribute('data-verse-head');
                    block.removeAttribute('data-split-verse-end');
                } else {
                    if (prevBlock && prevBlock.dataset.splitVerse === 'true') {
                        prevBlock.dataset.splitVerseEnd = 'true';
                    }
                    block.dataset.verseHead = 'true';
                    block.removeAttribute('data-verse-cont');
                    block.removeAttribute('data-split-verse');
                    block.removeAttribute('data-split-verse-end');
                }

                const marginVal = parseFloat(block.style.marginLeft || '0');
                const hideLineForLegacyParallel = block.classList.contains('parallel-indent') && !block.classList.contains('parallel-align-custom');
                if (marginVal > 0 && !hideLineForLegacyParallel) {
                    block.classList.add('has-indent');
                } else {
                    block.classList.remove('has-indent');
                }

                prevBlock = block;
                prevKey = vKey;
            }

            if (prevBlock && prevBlock.dataset.splitVerse === 'true') {
                prevBlock.dataset.splitVerseEnd = 'true';
            }
        }

        // Ultra-fast single-chapter attribute refresh (<1ms vs scanning 32,000 verses!)
        function refreshLocalBlockAttributes(targetBlock) {
            if (!editor || !targetBlock || !editor.contains(targetBlock)) {
                return refreshDocumentBlockAttributes();
            }
            let startEl = targetBlock;
            while (startEl.previousElementSibling && !startEl.previousElementSibling.classList.contains('lex-chapter-banner')) {
                startEl = startEl.previousElementSibling;
            }
            const banner = startEl.previousElementSibling && startEl.previousElementSibling.classList.contains('lex-chapter-banner')
                ? startEl.previousElementSibling
                : null;
            let currentBookNum = (banner && banner.dataset.bookNum) || targetBlock.dataset.bookNum || '40';
            let currentBookName = (banner && banner.dataset.bookName) || targetBlock.dataset.bookName || 'Matthew';
            let currentChapNum = (banner && banner.dataset.chapterNum) || targetBlock.dataset.chapterNum || '1';

            let prevBlock = null;
            let prevKey = '';
            let cur = startEl;
            while (cur && !cur.classList.contains('lex-chapter-banner')) {
                if (cur.classList.contains('lex-section-heading') || cur.classList.contains('lex-para-break') || (cur.dataset && cur.dataset.lfUiOnly === 'true')) {
                    cur = cur.nextElementSibling;
                    continue;
                }
                if (cur.classList.contains('lex-thought-spacer') || cur.dataset.thoughtSpacer === 'true') {
                    if ((cur.textContent || '').replace(/\u200B/g, '').trim().length > 0) {
                        cur.classList.remove('lex-thought-spacer');
                        delete cur.dataset.thoughtSpacer;
                        cur.dataset.edited = 'true';
                    } else {
                        cur = cur.nextElementSibling;
                        continue;
                    }
                }
                if (!cur.dataset.bookNum) cur.dataset.bookNum = currentBookNum;
                if (!cur.dataset.bookName) cur.dataset.bookName = currentBookName;
                if (!cur.dataset.chapterNum) cur.dataset.chapterNum = currentChapNum;
                if (!cur.dataset.verseNum) {
                    cur.dataset.verseNum = prevBlock && prevBlock.dataset.verseNum ? prevBlock.dataset.verseNum : '1';
                }

                const vKey = `${cur.dataset.bookNum}_${cur.dataset.chapterNum}_${cur.dataset.verseNum}`;
                if (prevBlock && vKey === prevKey) {
                    prevBlock.dataset.splitVerse = 'true';
                    prevBlock.removeAttribute('data-split-verse-end');
                    cur.dataset.splitVerse = 'true';
                    cur.dataset.verseCont = 'true';
                    cur.removeAttribute('data-verse-head');
                    cur.removeAttribute('data-split-verse-end');
                } else {
                    if (prevBlock && prevBlock.dataset.splitVerse === 'true') {
                        prevBlock.dataset.splitVerseEnd = 'true';
                    }
                    cur.dataset.verseHead = 'true';
                    cur.removeAttribute('data-verse-cont');
                    cur.removeAttribute('data-split-verse');
                    cur.removeAttribute('data-split-verse-end');
                }

                const marginVal = parseFloat(cur.style.marginLeft || '0');
                const hideLineForLegacyParallel = cur.classList.contains('parallel-indent') && !cur.classList.contains('parallel-align-custom');
                if (marginVal > 0 && !hideLineForLegacyParallel) {
                    cur.classList.add('has-indent');
                } else {
                    cur.classList.remove('has-indent');
                }

                prevBlock = cur;
                prevKey = vKey;
                cur = cur.nextElementSibling;
            }
            if (prevBlock && prevBlock.dataset.splitVerse === 'true') {
                prevBlock.dataset.splitVerseEnd = 'true';
            }
        }

        let typingOverlaySyncTimer = 0;
        function scheduleSmoothOverlaySync(delayMs = 110) {
            clearTimeout(typingOverlaySyncTimer);
            typingOverlaySyncTimer = setTimeout(() => {
                const mainEl = document.querySelector('main');
                const savedTop = mainEl ? mainEl.scrollTop : null;
                syncOverlayControls();
                if (mainEl && savedTop !== null && Math.abs(mainEl.scrollTop - savedTop) > 1) {
                    mainEl.scrollTop = savedTop;
                }
            }, delayMs);
        }

        document.addEventListener('DOMContentLoaded', async () => {
            ensureFlowVisualToggleButtonsDOM();
            syncFlowVisualToggleUI();
            injectTabletFlowVisualPills();
            setTimeout(injectTabletFlowVisualPills, 600);
            setTimeout(injectTabletFlowVisualPills, 1500);
            initBibleHubSelects();
            populateProjectsMenu();
            updateCorpusUIButtons();
            await loadSelectedProject();

            const passageInput = document.getElementById('passageRefInput');
            if (passageInput) {
                passageInput.addEventListener('input', () => {
                    scheduleSaveActiveProjectData();
                });
                passageInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        updatePassageContext();
                    }
                });
            }

            if (clauseNoteEditor) {
                clauseNoteEditor.addEventListener('input', () => {
                    saveActiveNoteToBlock();
                });
                clauseNoteEditor.addEventListener('paste', handleNotePaste);
            }

            if (masterNoteEditor) {
                masterNoteEditor.addEventListener('input', () => {
                    scheduleSaveActiveProjectData();
                });
            }

            if (editor) {
                editor.addEventListener('input', () => {
                    const mainEl = document.querySelector('main');
                    const savedTop = mainEl ? mainEl.scrollTop : null;
                    const activeBlk = getActiveClauseBlock();
                    if (activeBlk) {
                        activeBlk.dataset.edited = 'true';
                        refreshLocalBlockAttributes(activeBlk);
                    }
                    if (mainEl && savedTop !== null && Math.abs(mainEl.scrollTop - savedTop) > 1) {
                        mainEl.scrollTop = savedTop;
                    }
                    scheduleSmoothOverlaySync(140);
                    scheduleWordCountUpdate();
                    scheduleSaveActiveProjectData();
                });

                editor.addEventListener('paste', () => {
                    setTimeout(() => {
                        refreshDocumentBlockAttributes();
                        syncOverlayControls();
                        scheduleSaveActiveProjectData();
                    }, 50);
                });

                editor.addEventListener('keydown', (e) => {
                    if (e.key === 'Tab') {
                        e.preventDefault();
                        if (e.shiftKey) { outdentLine(); } else { indentLine(); }
                    } else if (e.key === 'Enter' && !e.shiftKey) {
                        const activeBlk = getActiveClauseBlock();
                        preEnterBlockRef = activeBlk;
                        setTimeout(() => {
                            if (preEnterBlockRef && preEnterBlockRef.nextElementSibling && !preEnterBlockRef.nextElementSibling.classList.contains('lex-chapter-banner')) {
                                const newBlk = preEnterBlockRef.nextElementSibling;
                                newBlk.dataset.bookNum = preEnterBlockRef.dataset.bookNum || '40';
                                newBlk.dataset.bookName = preEnterBlockRef.dataset.bookName || 'Matthew';
                                newBlk.dataset.chapterNum = preEnterBlockRef.dataset.chapterNum || '1';
                                newBlk.dataset.verseNum = preEnterBlockRef.dataset.verseNum || '1';
                                if (newBlk.dataset.relation === preEnterBlockRef.dataset.relation) {
                                    newBlk.removeAttribute('data-relation');
                                    newBlk.removeAttribute('data-rel-dot');
                                    newBlk.removeAttribute('data-rel-bg');
                                    newBlk.removeAttribute('data-rel-text');
                                }
                                if (newBlk.dataset.exegeticalNotes === preEnterBlockRef.dataset.exegeticalNotes) {
                                    newBlk.removeAttribute('data-exegetical-notes');
                                }
                            }
                            refreshDocumentBlockAttributes();
                            syncOverlayControls();
                            scheduleSaveActiveProjectData();
                        }, 0);
                    } else if (e.key === 'Backspace') {
                        const sel = window.getSelection();
                        if (sel && sel.isCollapsed && sel.anchorOffset === 0) {
                            const blk = getActiveClauseBlock();
                            if (blk && blk.previousElementSibling && blk.previousElementSibling.classList.contains('lex-chapter-banner')) {
                                e.preventDefault();
                            }
                        }
                    } else if (e.key === 'Escape') {
                        // Close featured supporting modals first so the Lexicon stays open behind them
                        const mosaicM = document.getElementById('translationMosaicModal');
                        if (mosaicM && !mosaicM.classList.contains('hidden')) { closeTranslationMosaicModal(); return; }
                        const occM = document.getElementById('wordOccurrencesModal');
                        if (occM && !occM.classList.contains('hidden')) { closeWordOccurrencesModal(); return; }
                        const gcM = document.getElementById('grammarCompanionModal');
                        if (gcM && !gcM.classList.contains('hidden')) { closeGrammarCompanionModal(); return; }
                        const vaM = document.getElementById('visualAnalyticsModal');
                        if (vaM && !vaM.classList.contains('hidden')) { closeVisualAnalyticsModal(); return; }
                        const otntM = document.getElementById('otInNtComparisonModal');
                        if (otntM && !otntM.classList.contains('hidden')) { if (typeof closeOtInNtComparisonModal === 'function') closeOtInNtComparisonModal(); else otntM.classList.add('hidden'); return; }

                        unlockAndClearSubordinateFocus();
                        isWordHoverPinned = false;
                        updateFreezeBadgeUI();
                        hideContextMenu();
                        hideSemanticMenu();
                        closeNoteDrawer();
                        closeMasterNoteDrawer();
                        closeInterlinearLightbox();
                        closeSrgntWebModal();
                        closeBibleHubModal();
                        closeThayersModal();
                        closeBdbModal();
                        closeWordOccurrencesModal();
                        closeGrammarSearchModal();
                        closeSettingsModal();
                    }
                });

                editor.addEventListener('mouseup', () => {
                    const blk = getActiveClauseBlock();
                    if (blk) {
                        lastSelectedBlock = blk;
                        activeThayersClauseBlock = blk;
                    }
                });

                editor.addEventListener('contextmenu', (e) => {
                    // Check first if the user right-clicked on a Hebrew or Greek word!
                    const origHit = detectOriginalLanguageWordAtEvent(e);
                    if (origHit) {
                        e.preventDefault();
                        e.stopPropagation();
                        hideContextMenu();
                        openOriginalWordParsePopover(e.clientX, e.clientY, origHit);
                        return;
                    }
                    hideOriginalWordParsePopover();
                    let node = e.target;
                    while (node && node.parentNode !== editor && node !== editor) {
                        node = node.parentNode;
                    }
                    if (node && node !== editor && !node.classList.contains('lex-chapter-banner')) {
                        e.preventDefault();
                        rightClickedBlock = node;
                        activeThayersClauseBlock = node;
                        const sel = window.getSelection() ? window.getSelection().toString().trim() : '';
                        if (sel) lastSelectedText = sel;
                        showContextMenu(e.clientX, e.clientY);
                    }
                });

                document.addEventListener('contextmenu', (e) => {
                    if (e.target && e.target.closest && e.target.closest('#origWordParseMenu')) return;
                    if (editor && editor.contains(e.target)) return; // handled by editor contextmenu listener
                    const origHit = detectOriginalLanguageWordAtEvent(e);
                    if (origHit) {
                        e.preventDefault();
                        e.stopPropagation();
                        hideContextMenu();
                        openOriginalWordParsePopover(e.clientX, e.clientY, origHit);
                    } else {
                        hideOriginalWordParsePopover();
                    }
                });

                document.addEventListener('click', (e) => {
                    if (e.target && e.target.closest && !e.target.closest('#analyticsMultiNuanceDropdownWrap')) {
                        if (typeof closeAnalyticsNuancePickerMenu === 'function') closeAnalyticsNuancePickerMenu();
                    }
                    if (e.target && e.target.closest && !e.target.closest('#origWordParseMenu')) {
                        hideOriginalWordParsePopover();
                    }
                    if (contextMenu && !contextMenu.contains(e.target)) hideContextMenu();
                    if (semanticMenu && !semanticMenu.contains(e.target) && !e.target.closest('.clause-semantic-anchor')) {
                        hideSemanticMenu();
                    }
                });

                document.addEventListener('selectionchange', handleTextSelection);
                window.addEventListener('resize', syncOverlayControls);
                editor.addEventListener('mousemove', handleEditorWordHoverMove);
                editor.addEventListener('mouseleave', (e) => {
                    clearParallelHoverHighlights(e);
                    if (!isSubordinateFocusLocked) {
                        clearSubordinateFocusClasses();
                    }
                });
                editor.addEventListener('click', (e) => {
                    if (e.altKey || e.metaKey) {
                        let node = e.target;
                        while (node && node.parentNode !== editor && node !== editor) node = node.parentNode;
                        if (node && node !== editor && getBlockIndentLevel(node) > 0) {
                            e.preventDefault();
                            if (isSubordinateFocusLocked && currentSubFocusAnchorBlock === node) {
                                unlockAndClearSubordinateFocus();
                            } else {
                                isSubordinateFocusLocked = false;
                                toggleLockSubordinateFocus(node);
                            }
                        }
                    }
                });
                editor.addEventListener('dblclick', (e) => {
                    let node = e.target;
                    while (node && node.parentNode !== editor && node !== editor) node = node.parentNode;
                    if (node && node !== editor && getBlockIndentLevel(node) > 0) {
                        if (isSubordinateFocusLocked) {
                            unlockAndClearSubordinateFocus();
                        } else {
                            toggleLockSubordinateFocus(node);
                        }
                    }
                });

                const parallelPaneEl = document.getElementById('parallelOriginalPane');
                if (parallelPaneEl) {
                    parallelPaneEl.addEventListener('mouseenter', () => { isUserHoveringParallelPane = true; });
                    parallelPaneEl.addEventListener('mouseleave', () => { isUserHoveringParallelPane = false; });
                }
                const parallelContentEl = document.getElementById('parallelOriginalContent');
                if (parallelContentEl) {
                    let parScrollRaf = 0;
                    parallelContentEl.addEventListener('scroll', () => {
                        if (parScrollRaf) return;
                        parScrollRaf = requestAnimationFrame(() => {
                            parScrollRaf = 0;
                            try {
                                alignMainScrollToParallel();
                            } catch (err) {}
                        });
                    }, { passive: true });
                }

                const mainScrollEl = document.querySelector('main');
                if (mainScrollEl) {
                    let mainScrollRaf = 0;
                    mainScrollEl.addEventListener('scroll', () => {
                        if (mainScrollRaf) return;
                        mainScrollRaf = requestAnimationFrame(() => {
                            mainScrollRaf = 0;
                            if (!isTextFlowHidden) syncOverlayControls();
                            if (isParallelViewActive && Date.now() >= parallelScrollLockUntil) {
                                syncParallelOriginalPane(false).catch(() => {});
                            }
                            if (contextMenu && contextMenu.style.display === 'block') hideContextMenu();
                            if (semanticMenu && semanticMenu.style.display === 'block') hideSemanticMenu();
                        });
                    }, { passive: true });
                }
            }
        });

        function updatePassageContext() {
            const val = document.getElementById('passageRefInput').value.trim();
            scheduleSaveActiveProjectData();
            if (!val) return;
            const parsedRef = parseScriptureReference(val);
            if (parsedRef) {
                scrollToPassageInDocument(parsedRef, true);
            }
            if (!document.getElementById('bibleHubPopupWindow').classList.contains('hidden')) {
                const parsed = parsePassageForBibleHub(val);
                document.getElementById('bhBookSelect').value = parsed.slug;
                document.getElementById('bhChapSelect').value = parsed.chapter;
                document.getElementById('bhVerseSelect').value = parsed.verse;
                renderBibleHubViewer();
            }
        }

        /* TRUE RANGE-BASED VERSE DISTRIBUTION (Scoped to target passage so full Bible text is preserved) */
        function autoAssignVersesFromPassageRange(forceOverwrite = true) {
            if (!editor) return;
            const refInfo = parseCurrentRefRange();
            const startV = refInfo.startVerse;
            const endV = refInfo.endVerse;
            const totalVerses = Math.max(1, endV - startV + 1);

            const targetBlocks = Array.from(editor.querySelectorAll(
                `div[data-book-num="${refInfo.book}"][data-chapter-num="${refInfo.chapter}"]:not(.lex-chapter-banner)`
            )).filter(b => {
                const v = parseInt(b.dataset.verseNum, 10);
                return !v || (v >= startV && v <= endV);
            });

            if (targetBlocks.length > 0 && forceOverwrite) {
                targetBlocks.forEach((block, index) => {
                    let calculatedVerse = startV + Math.floor((index / targetBlocks.length) * totalVerses);
                    if (calculatedVerse > endV) calculatedVerse = endV;
                    if (calculatedVerse < startV) calculatedVerse = startV;
                    block.dataset.verseNum = calculatedVerse;
                });
            }

            refreshDocumentBlockAttributes();
            syncOverlayControls();
            scheduleSaveActiveProjectData();
        }

        function parseCurrentRefRange(contextBlock = null) {
            const blk = contextBlock || activeThayersClauseBlock || lastSelectedBlock || rightClickedBlock;
            const val = (document.getElementById('passageRefInput') ? document.getElementById('passageRefInput').value : '').toLowerCase().replace(/\s+/g, '');
            const match = val.match(/([0-9]?[a-z]+)([0-9]+)(?::([0-9]+)(?:-([0-9]+))?)?/);
            if (blk && blk.dataset && blk.dataset.bookNum && blk.dataset.chapterNum) {
                const bNum = parseInt(blk.dataset.bookNum, 10);
                const cNum = parseInt(blk.dataset.chapterNum, 10);
                const vNum = parseInt(blk.dataset.verseNum, 10) || 1;
                if (match) {
                    const mBook = bookNumberMap[match[1]] || bNum;
                    const mChap = parseInt(match[2], 10) || cNum;
                    if (mBook === bNum && mChap === cNum) {
                        const startV = match[3] ? parseInt(match[3], 10) : vNum;
                        const endV = match[4] ? parseInt(match[4], 10) : startV;
                        return { book: bNum, chapter: cNum, startVerse: startV, endVerse: endV };
                    }
                }
                return { book: bNum, chapter: cNum, startVerse: vNum, endVerse: vNum };
            }
            if (match) {
                const bookStr = match[1];
                const chapNum = parseInt(match[2], 10);
                const startV = match[3] ? parseInt(match[3], 10) : 1;
                const endV = match[4] ? parseInt(match[4], 10) : startV;
                const bookCode = bookNumberMap[bookStr] || 60;
                return { book: bookCode, chapter: chapNum, startVerse: startV, endVerse: endV };
            }
            return { book: 40, chapter: 1, startVerse: 1, endVerse: 25 };
        }

        // =========================================================================
        // ORIGINAL LANGUAGE ONLY (HEBREW & GREEK) RIGHT-CLICK LEXEME & PARSING POPOVER
        // =========================================================================
        function isOriginalLanguageScriptWord(wordStr) {
            if (!wordStr) return false;
            // Matches Greek (0370-03FF, 1F00-1FFF) or Hebrew (0590-05FF, FB1D-FB4F)
            return /[\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF\uFB1D-\uFB4F]/.test(wordStr);
        }

        function handleOriginalTokenRightClick(e, tokenEl) {
            if (!tokenEl) return false;
            e.preventDefault();
            e.stopPropagation();
            hideContextMenu();

            const bookNum = parseInt(tokenEl.dataset.bookNum || '40', 10);
            const chapterNum = parseInt(tokenEl.dataset.chapterNum || '1', 10);
            const verseNum = parseInt(tokenEl.dataset.verseNum || '1', 10);
            const wordIdx = parseInt(tokenEl.dataset.wordIdx || '0', 10);
            const isOt = bookNum <= 39;

            openOriginalWordParsePopover(e.clientX, e.clientY, {
                surface: tokenEl.dataset.surface || tokenEl.textContent.trim(),
                lemma: tokenEl.dataset.lemma || '',
                strongs: tokenEl.dataset.strongs || '',
                translit: tokenEl.dataset.translit || '',
                morph: tokenEl.dataset.morph || '',
                bookNum,
                chapterNum,
                verseNum,
                wordIdx,
                isOt
            });
            return false;
        }

        function detectOriginalLanguageWordAtEvent(e) {
            if (!e) return null;

            // 1. Check if right-clicked directly on an .orig-word-token
            const tokEl = e.target && e.target.closest ? e.target.closest('.orig-word-token') : null;
            if (tokEl) {
                const bookNum = parseInt(tokEl.dataset.bookNum || '40', 10);
                return {
                    surface: tokEl.dataset.surface || tokEl.textContent.trim(),
                    lemma: tokEl.dataset.lemma || '',
                    strongs: tokEl.dataset.strongs || '',
                    translit: tokEl.dataset.translit || '',
                    morph: tokEl.dataset.morph || '',
                    bookNum,
                    chapterNum: parseInt(tokEl.dataset.chapterNum || '1', 10),
                    verseNum: parseInt(tokEl.dataset.verseNum || '1', 10),
                    wordIdx: parseInt(tokEl.dataset.wordIdx || '0', 10),
                    isOt: bookNum <= 39
                };
            }

            // 2. Check if right-clicked on a Search Hit token chip ([data-token-json])
            const chipEl = e.target && e.target.closest ? e.target.closest('[data-token-json]') : null;
            if (chipEl && chipEl.dataset.tokenJson) {
                try {
                    const mt = JSON.parse(decodeURIComponent(chipEl.dataset.tokenJson));
                    if (mt && isOriginalLanguageScriptWord(mt.surface)) {
                        return {
                            surface: mt.surface,
                            lemma: mt.lemma || '',
                            strongs: mt.strongs || '',
                            translit: mt.translit || '',
                            morph: mt.morph || '',
                            morphSummaryPreset: mt.morphSummary || '',
                            isOt: Boolean(mt.isOt)
                        };
                    }
                } catch (err) {}
            }

            // 3. Extract the exact word under the mouse cursor using caretRangeFromPoint / caretPositionFromPoint
            let range = null;
            if (document.caretRangeFromPoint) {
                range = document.caretRangeFromPoint(e.clientX, e.clientY);
            } else if (document.caretPositionFromPoint) {
                const pos = document.caretPositionFromPoint(e.clientX, e.clientY);
                if (pos && pos.offsetNode) {
                    range = document.createRange();
                    range.setStart(pos.offsetNode, pos.offset);
                    range.setEnd(pos.offsetNode, pos.offset);
                }
            }

            let extractedWord = '';
            let contextNode = e.target;

            if (range && range.startContainer && range.startContainer.nodeType === 3) {
                const textNode = range.startContainer;
                contextNode = textNode.parentNode;
                const text = textNode.nodeValue || '';
                const offset = range.startOffset;
                const isOrigOrWordChar = (ch) => /[\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF\uFB1D-\uFB4Fa-zA-Z0-9’']/.test(ch || '');
                let start = offset;
                let end = offset;
                if (start > 0 && !isOrigOrWordChar(text[start]) && isOrigOrWordChar(text[start - 1])) {
                    start--;
                }
                if (isOrigOrWordChar(text[start])) {
                    while (start > 0 && isOrigOrWordChar(text[start - 1])) start--;
                    while (end < text.length && isOrigOrWordChar(text[end])) end++;
                    extractedWord = text.slice(start, end).trim();
                }
            }

            if (!extractedWord) {
                const sel = window.getSelection ? window.getSelection().toString().trim() : '';
                if (sel && sel.split(/\s+/).length === 1) {
                    extractedWord = sel;
                }
            }

            // Strictly trigger ONLY if the word under the right-click is Hebrew or Greek!
            if (!extractedWord || !isOriginalLanguageScriptWord(extractedWord)) {
                return null;
            }

            const isHebrew = /[\u0590-\u05FF\uFB1D-\uFB4F]/.test(extractedWord);
            let bookNum = isHebrew ? 1 : 40;
            let chapterNum = 1;
            let verseNum = 1;

            const blk = contextNode && contextNode.closest ? contextNode.closest('[data-book-num]') : null;
            if (blk) {
                bookNum = parseInt(blk.dataset.bookNum || (isHebrew ? '1' : '40'), 10);
                chapterNum = parseInt(blk.dataset.chapterNum || '1', 10);
                verseNum = parseInt(blk.dataset.verseNum || '1', 10);
            }

            return {
                surface: extractedWord.replace(/^[,.;··—\[\]־]+|[,.;··—\[\]־]+$/g, ''),
                lemma: '',
                strongs: '',
                translit: '',
                morph: '',
                bookNum,
                chapterNum,
                verseNum,
                isOt: isHebrew
            };
        }

        function hideOriginalWordParsePopover() {
            const menu = document.getElementById('origWordParseMenu');
            if (menu) menu.classList.add('hidden');
        }

        async function openOriginalWordParsePopover(clientX, clientY, wordInfo) {
            const menu = document.getElementById('origWordParseMenu');
            const content = document.getElementById('origWordParseMenuContent');
            if (!menu || !content || !wordInfo || !wordInfo.surface) return;

            ensureLexiconLookupMaps();
            const isOt = Boolean(wordInfo.isOt);
            const surface = wordInfo.surface;
            let lemma = wordInfo.lemma || '';
            let strongs = wordInfo.strongs || '';
            let translit = wordInfo.translit || '';
            let morphCode = wordInfo.morph || '';

            // If morphCode or lemma is missing and we have book/chapter/verse, check the verse's WLC or MorphGNT token cache!
            if ((!morphCode || !lemma || !strongs) && wordInfo.bookNum && wordInfo.chapterNum && wordInfo.verseNum) {
                const vKey = `${wordInfo.bookNum}_${wordInfo.chapterNum}_${wordInfo.verseNum}`;
                if (isOt) {
                    if (!scriptureDataCache.wlcVerseTokensMap || !scriptureDataCache.wlcVerseTokensMap.has(vKey)) {
                        try { await fetchHebrewChapterFast(wordInfo.bookNum, wordInfo.chapterNum); } catch (e) {}
                    }
                    const wlcToks = (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey))
                        ? scriptureDataCache.wlcVerseTokensMap.get(vKey)
                        : [];
                    if (wlcToks.length > 0) {
                        const normTarget = normalizeHebrewConsonants(surface);
                        const matchTok = (typeof wordInfo.wordIdx === 'number' && wlcToks[wordInfo.wordIdx])
                            ? wlcToks[wordInfo.wordIdx]
                            : wlcToks.find(t => t.surface === surface || normalizeHebrewConsonants(t.surface) === normTarget);
                        if (matchTok) {
                            if (!strongs && matchTok.strongs) strongs = matchTok.strongs;
                            if (!morphCode && matchTok.morph) morphCode = matchTok.morph;
                        }
                    }
                } else {
                    const srgntToks = await getSrgntTokensForSingleVerse(wordInfo.bookNum, wordInfo.chapterNum, wordInfo.verseNum);
                    if (srgntToks && srgntToks.length > 0) {
                        const normTarget = normalizeGreekWord(surface);
                        const matchTok = (typeof wordInfo.wordIdx === 'number' && srgntToks[wordInfo.wordIdx])
                            ? srgntToks[wordInfo.wordIdx]
                            : srgntToks.find(t => normalizeGreekWord(t.surface) === normTarget);
                        if (matchTok) {
                            if (!lemma && matchTok.lemma) lemma = matchTok.lemma;
                            if (!strongs && matchTok.strongs) strongs = matchTok.strongs;
                            if (!morphCode && matchTok.morph) morphCode = matchTok.morph;
                        }
                    }
                }
            }

            // Analyze full morphology and lexical root
            const morphInfo = analyzeTokenMorphology({
                surface,
                lemma,
                strongs,
                morph: morphCode
            }, isOt);

            const resolved = morphInfo.resolved || {};
            const finalLemma = lemma || resolved.lemma || surface;
            const finalStrongs = strongs || resolved.strongs || '';
            const finalTranslit = translit || resolved.translit || '';
            const finalMorphSummary = wordInfo.morphSummaryPreset || morphInfo.summary || (isOt ? 'Hebrew Word' : 'Greek Word');

            let rawLexEntry = null;
            if (finalStrongs) {
                if (isOt && typeof strongsHebrewDictionary !== 'undefined') {
                    rawLexEntry = strongsHebrewDictionary[finalStrongs];
                } else if (!isOt && typeof strongsGreekDictionary !== 'undefined') {
                    rawLexEntry = strongsGreekDictionary[finalStrongs];
                }
            }

            const pronStr = rawLexEntry ? (rawLexEntry.pron || '') : '';
            const strongsDef = rawLexEntry ? (rawLexEntry.strongs_def || '') : (resolved.gloss || '');
            const kjvDef = rawLexEntry ? ((rawLexEntry.kjv_def || '').replace(/^:\s*--+/, '').trim()) : '';
            const derivation = rawLexEntry ? (rawLexEntry.derivation || '') : '';
            const shortGloss = (kjvDef || strongsDef || resolved.gloss || '').split(';').slice(0, 3).join('; ').slice(0, 140);

            // Build slot-by-slot parsing rows
            const slotRows = [];
            if (morphInfo.pos) slotRows.push({ label: 'Part of Speech', val: morphInfo.pos });
            if (morphInfo.stem) slotRows.push({ label: 'Hebrew Stem (Binyan)', val: morphInfo.stem });
            if (morphInfo.tense) slotRows.push({ label: 'Tense / Aspect', val: morphInfo.tense });
            if (morphInfo.voice) slotRows.push({ label: 'Voice', val: morphInfo.voice });
            if (morphInfo.mood) slotRows.push({ label: 'Mood / Conjugation', val: morphInfo.mood });
            if (morphInfo.caseState) slotRows.push({ label: isOt ? 'State' : 'Case', val: morphInfo.caseState });
            if (morphInfo.person) slotRows.push({ label: 'Person', val: morphInfo.person });
            if (morphInfo.gender) slotRows.push({ label: 'Gender', val: morphInfo.gender });
            if (morphInfo.number) slotRows.push({ label: 'Number', val: morphInfo.number });

            const prefixInsight = typeof buildGrammarInsightForToken === 'function'
                ? buildGrammarInsightForToken(surface, finalLemma, isOt)
                : '';

            const slotGridHtml = slotRows.length > 0
                ? `<div class="grid grid-cols-2 gap-1.5 pt-1">
                    ${slotRows.map(sr => `
                        <div class="px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-zinc-800/90 border border-gray-200/80 dark:border-zinc-700">
                            <div class="text-[9px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">${escapeHtmlText(sr.label)}</div>
                            <div class="text-xs font-bold text-gray-900 dark:text-white">${escapeHtmlText(sr.val)}</div>
                        </div>
                    `).join('')}
                   </div>`
                : '';

            // Build both Simple (Layperson) AND Deep (In-App Syntax & Exegesis) breakdowns for each parsing tag!
            const summaryParts = finalMorphSummary.split(',').map(s => s.trim()).filter(Boolean);
            const plainNotesHtml = summaryParts
                .filter(p => plainEnglishGrammarExplanations && plainEnglishGrammarExplanations[p])
                .map(p => `<div class="text-[11px] text-gray-700 dark:text-gray-300"><strong class="text-amber-700 dark:text-amber-300">${escapeHtmlText(p)}:</strong> ${escapeHtmlText(plainEnglishGrammarExplanations[p])}</div>`)
                .join('');

            const matchedDeepEntries = summaryParts
                .map(p => (typeof deepExegeticalGrammarLibrary !== 'undefined') ? deepExegeticalGrammarLibrary.find(d => d.tag === p && (isOt ? d.lang !== 'greek' : d.lang !== 'hebrew')) : null)
                .filter(Boolean);

            const deepNotesHtml = matchedDeepEntries.length > 0
                ? matchedDeepEntries.map(d => {
                    const extHref = isOt ? (d.uhgUrl || d.extraUrl) : (d.uggUrl || d.extraUrl);
                    const extLabel = isOt ? (d.uhgUrl ? 'UHG' : (d.extraLabel || 'More')) : (d.uggUrl ? 'UGG' : (d.extraLabel || 'More'));
                    return `
                        <div class="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-indigo-200/80 dark:border-zinc-700 space-y-1">
                            <div class="flex items-center justify-between gap-2">
                                <span class="font-bold text-[11px] text-indigo-700 dark:text-indigo-300">${escapeHtmlText(d.title)}</span>
                                <div class="flex items-center gap-1 shrink-0">
                                    <button type="button" onclick="hideOriginalWordParsePopover(); openGrammarCompanionModal('${escapeHtmlText(d.tag)}', '${isOt ? 'hebrew' : 'greek'}');" class="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold hover:bg-indigo-600 hover:text-white cursor-pointer" title="Open full topic inside LexFlow Grammar Companion">In-App Guide</button>
                                    ${extHref ? `<a href="${extHref}" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-zinc-800 hover:bg-teal-600 hover:text-white text-gray-600 dark:text-gray-300 text-[9px] font-bold" title="Explore outside on ${escapeHtmlText(extLabel)}">${escapeHtmlText(extLabel)} &nearr;</a>` : ''}
                                </div>
                            </div>
                            <p class="text-[11px] text-gray-700 dark:text-gray-300 leading-snug">${escapeHtmlText(d.deep)}</p>
                            <div class="text-[10px] font-semibold text-amber-800 dark:text-amber-300 pt-0.5">${escapeHtmlText(d.question)}</div>
                        </div>
                    `;
                }).join('')
                : `<div class="text-[11px] text-gray-600 dark:text-gray-300">${plainNotesHtml}</div>`;

            const coachPopoverBtnHtml = (typeof window.getExegeticalCoachButtonHtmlForPopover === 'function')
                ? window.getExegeticalCoachButtonHtmlForPopover({
                    surface,
                    lemma: finalLemma,
                    strongs: finalStrongs,
                    morph: morphCode,
                    bookNum: wordInfo.bookNum || (isOt ? 1 : 40),
                    chapterNum: wordInfo.chapterNum || 1,
                    verseNum: wordInfo.verseNum || 1,
                    wordIdx: typeof wordInfo.wordIdx === 'number' ? wordInfo.wordIdx : -1,
                    isOt
                })
                : '';
            const safeSurf = surface.replace(/'/g, "\\'");
            const safeTrans = finalTranslit.replace(/'/g, "\\'");
            const safeLexCode = (finalStrongs || finalLemma || surface).replace(/'/g, "\\'");
            const safeExactMorph = finalMorphSummary.replace(/'/g, "\\'");
            const copyPayload = `${surface} (Lexeme: ${finalLemma}${finalStrongs ? ', ' + finalStrongs : ''}) — ${finalMorphSummary}${shortGloss ? ' — ' + shortGloss : ''}`.replace(/'/g, "\\'");

            content.innerHTML = `
                <!-- Header -->
                <div class="px-4 py-2.5 bg-gradient-to-r ${isOt ? 'from-teal-600 to-emerald-600' : 'from-indigo-600 to-blue-600'} text-white flex items-center justify-between">
                    <div class="flex items-center space-x-2">
                        <span class="px-2 py-0.5 rounded bg-white/20 font-mono text-[10px] font-bold uppercase tracking-wider">${isOt ? 'Hebrew (OT)' : 'Greek (NT)'}</span>
                        <span class="text-xs font-bold">Lexeme &amp; Morphological Parsing</span>
                    </div>
                    <div class="flex items-center space-x-1.5">
                        <button type="button" onclick="pronounceOriginalWord('${safeSurf}', '${safeTrans}', ${isOt})" class="px-2 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold transition cursor-pointer flex items-center space-x-1" title="Pronounce Word">
                            <i class="fa-solid fa-volume-high text-[9px]"></i>
                            <span>Pronounce</span>
                        </button>
                        <button type="button" onclick="hideOriginalWordParsePopover()" class="text-white/80 hover:text-white px-1.5 py-0.5 text-sm font-bold cursor-pointer" title="Close (Esc)">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                </div>

                <div class="p-4 space-y-3 text-xs max-h-[75vh] overflow-y-auto custom-scrollbar">
                    <!-- 1. Surface Form & Lexeme (Stacked Full-Width Cards so Long Words Never Overflow!) -->
                    <div class="space-y-2">
                        <div class="p-3 rounded-xl bg-gray-50/95 dark:bg-zinc-800/90 border border-gray-200/90 dark:border-zinc-700 flex items-center justify-between gap-3 overflow-hidden">
                            <div class="min-w-0 flex-1">
                                <div class="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Text Form (Inflected in Verse)</div>
                                <div class="font-serif font-bold text-xl sm:text-2xl text-gray-900 dark:text-white mt-0.5 break-all" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(surface)}</div>
                            </div>
                            ${finalTranslit ? `<div class="shrink-0 text-right"><span class="px-2 py-1 rounded-lg bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 font-mono text-xs font-bold">${escapeHtmlText(finalTranslit)}</span></div>` : ''}
                        </div>

                        <div class="p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/90 dark:border-indigo-800/80 overflow-hidden space-y-1">
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Lexeme (Dictionary Root)</span>
                                ${finalStrongs ? `<span class="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-[10px] font-bold">${escapeHtmlText(finalStrongs)}</span>` : ''}
                            </div>
                            <div class="flex items-baseline flex-wrap gap-2">
                                <span class="font-serif font-bold text-xl sm:text-2xl text-indigo-700 dark:text-indigo-300 break-all" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(finalLemma)}</span>
                                <span class="text-xs text-gray-700 dark:text-gray-200 font-medium leading-snug">&mdash; ${escapeHtmlText(shortGloss || 'Original root')}</span>
                            </div>
                        </div>
                    </div>

                    <!-- 2. Full Morphological Parsing Breakdown -->
                    <div class="space-y-1.5">
                        <div class="flex items-center justify-between">
                            <span class="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400"><i class="fa-solid fa-diagram-project mr-1"></i>Morphological Parsing</span>
                            ${morphCode ? `<span class="px-2 py-0.5 rounded bg-gray-100 dark:bg-zinc-800 font-mono text-[10px] text-gray-600 dark:text-gray-400" title="Raw Morphological Tag Code">Code: ${escapeHtmlText(morphCode)}</span>` : ''}
                        </div>
                        <div class="px-3 py-2 rounded-xl bg-amber-100/90 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700 font-bold text-xs text-amber-900 dark:text-amber-200">
                            ${escapeHtmlText(finalMorphSummary)}
                        </div>
                        ${slotGridHtml}
                        ${prefixInsight ? `<div class="px-2.5 py-1.5 rounded-lg bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300 font-medium"><i class="fa-solid fa-wand-magic-sparkles mr-1"></i>${escapeHtmlText(prefixInsight)}</div>` : ''}
                        ${coachPopoverBtnHtml}
                        <div class="pt-1 space-y-1.5">
                            <div class="flex items-center justify-between">
                                <div class="flex items-center gap-1">
                                    <button type="button" id="rcTabSimpleBtn" onclick="switchRightClickPopoverGrammarTab('simple')" class="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold shadow-sm cursor-pointer">Simple (Layperson)</button>
                                    <button type="button" id="rcTabDeepBtn" onclick="switchRightClickPopoverGrammarTab('deep')" class="px-2.5 py-1 rounded-lg bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-[10px] font-bold cursor-pointer">Go Deeper (In-App Syntax)</button>
                                </div>
                                <button type="button" onclick="hideOriginalWordParsePopover(); openGrammarCompanionModal('${escapeHtmlText(morphInfo.mood || morphInfo.stem || morphInfo.pos || '')}', '${isOt ? 'hebrew' : 'greek'}');" class="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer flex items-center space-x-1" title="Open Built-In Greek &amp; Hebrew Grammar Companion">
                                    <i class="fa-solid fa-graduation-cap text-[9px]"></i>
                                    <span>Full Grammar Guide</span>
                                </button>
                            </div>
                            <div id="rcPopoverSimpleGrammarBox" class="p-2.5 rounded-xl bg-gray-50/90 dark:bg-zinc-800/60 border border-gray-200/70 dark:border-zinc-700/70 space-y-1">
                                ${plainNotesHtml}
                            </div>
                            <div id="rcPopoverDeepGrammarBox" class="hidden space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                                ${deepNotesHtml}
                            </div>
                        </div>
                    </div>

                    <!-- 3. Quick Actions Footer -->
                    <div class="pt-2 border-t border-gray-200/80 dark:border-zinc-700/80 grid grid-cols-2 gap-1.5">
                        <button type="button" onclick="hideOriginalWordParsePopover(); ${isOt ? `openBdbModal('${safeLexCode}')` : `openThayersModal('${safeLexCode}')`};" class="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition cursor-pointer flex items-center justify-center space-x-1">
                            <i class="fa-solid fa-book-open text-[10px]"></i>
                            <span>Open ${isOt ? 'BDB' : 'Thayer\'s'} Lexicon</span>
                        </button>
                        <button type="button" onclick="hideOriginalWordParsePopover(); openGrammarSearchModal('${safeExactMorph}');" class="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold transition cursor-pointer flex items-center justify-center space-x-1" title="Find all words with this exact parsing">
                            <i class="fa-solid fa-filter text-[10px]"></i>
                            <span>Search Exact Parsing</span>
                        </button>
                        <button type="button" onclick="hideOriginalWordParsePopover(); openGrammarSearchModal('${ (finalStrongs || finalLemma).replace(/'/g, "\\'") }');" class="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold transition cursor-pointer flex items-center justify-center space-x-1" title="Find all occurrences of this Lexeme across Scripture">
                            <i class="fa-solid fa-magnifying-glass text-[10px]"></i>
                            <span>Search This Lexeme</span>
                        </button>
                        <button type="button" onclick="navigator.clipboard.writeText('${copyPayload}'); this.innerHTML='<i class=\'fa-solid fa-check text-emerald-500\'></i><span>Copied!</span>';" class="px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-200 text-[11px] font-bold transition cursor-pointer flex items-center justify-center space-x-1">
                            <i class="fa-solid fa-copy text-[10px]"></i>
                            <span>Copy Lexeme &amp; Parse</span>
                        </button>
                    </div>
                </div>
            `;

            menu.classList.remove('hidden');
            const winW = window.innerWidth;
            const winH = window.innerHeight;
            const menuW = menu.offsetWidth || 390;
            const menuH = menu.offsetHeight || 380;
            const leftPx = Math.max(10, Math.min(winW - menuW - 12, clientX + 6));
            const topPx = Math.max(10, Math.min(winH - menuH - 12, clientY + 6));
            menu.style.left = `${leftPx}px`;
            menu.style.top = `${topPx}px`;
        }

function showContextMenu(x, y) {
            if (!contextMenu) return;
            updateTestamentLexiconButtonsVisibility(rightClickedBlock);
            hideSemanticMenu();
            contextMenu.style.display = 'block';
            const winWidth = window.innerWidth;
            const winHeight = window.innerHeight;
            const menuWidth = contextMenu.offsetWidth;
            const menuHeight = contextMenu.offsetHeight;
            contextMenu.style.left = ((x + menuWidth > winWidth) ? winWidth - menuWidth - 10 : x) + 'px';
            contextMenu.style.top = ((y + menuHeight > winHeight) ? winHeight - menuHeight - 10 : y) + 'px';
        }

        function hideContextMenu() { if (contextMenu) contextMenu.style.display = 'none'; }
        function ctxToggleAttachDown() {
            if (rightClickedBlock) {
                if (isTextFlowHidden) toggleTextFlowVisibility(true);
                rightClickedBlock.classList.toggle('attach-down');
                rightClickedBlock.dataset.edited = 'true';
                refreshLocalBlockAttributes(rightClickedBlock);
                syncOverlayControls();
                scheduleSaveActiveProjectData();
            }
            hideContextMenu();
        }
        function ctxOpenNoteDrawer() { if (rightClickedBlock) openNoteDrawerForBlock(rightClickedBlock); hideContextMenu(); }
        function ctxStrikethroughSelection() { applyStrikethrough(); hideContextMenu(); }
        function ctxEllipsisSelection() { applyEllipsisCaret(); hideContextMenu(); }
        function ctxIndentLine() {
            if (rightClickedBlock) {
                if (isTextFlowHidden) toggleTextFlowVisibility(true);
                const current = parseFloat(rightClickedBlock.style.marginLeft || '0');
                rightClickedBlock.style.marginLeft = (current + 1.5) + 'rem';
                rightClickedBlock.dataset.edited = 'true';
                refreshLocalBlockAttributes(rightClickedBlock);
                syncOverlayControls();
                scheduleSaveActiveProjectData();
            }
            hideContextMenu();
        }
        function ctxToggleParallelIndent() {
            if (rightClickedBlock) {
                if (isTextFlowHidden) toggleTextFlowVisibility(true);
                rightClickedBlock.classList.toggle('parallel-indent');
                if (!rightClickedBlock.classList.contains('parallel-indent')) {
                    rightClickedBlock.classList.remove('parallel-align-custom');
                    rightClickedBlock.removeAttribute('data-parallel-align');
                    rightClickedBlock.style.removeProperty('--parallel-align-px');
                }
                rightClickedBlock.dataset.edited = 'true';
                refreshLocalBlockAttributes(rightClickedBlock);
                syncOverlayControls();
                scheduleSaveActiveProjectData();
            }
            hideContextMenu();
        }
        function ctxOutdentLine() {
            if (rightClickedBlock) {
                if (isTextFlowHidden) toggleTextFlowVisibility(true);
                const current = parseFloat(rightClickedBlock.style.marginLeft || '0') || 0;
                if (current > 0) {
                    const newMargin = Math.max(0, current - 1.5);
                    rightClickedBlock.style.marginLeft = newMargin > 0 ? newMargin + 'rem' : '';
                } else if (rightClickedBlock.classList.contains('attach-down')) {
                    rightClickedBlock.classList.remove('attach-down');
                    rightClickedBlock.style.removeProperty('--attach-bottom');
                }
                rightClickedBlock.dataset.edited = 'true';
                refreshLocalBlockAttributes(rightClickedBlock);
                syncOverlayControls();
                scheduleSaveActiveProjectData();
            }
            hideContextMenu();
        }
        function ctxDeleteLine() {
            if (rightClickedBlock && !rightClickedBlock.classList.contains('lex-chapter-banner')) {
                rightClickedBlock.remove();
                refreshDocumentBlockAttributes();
                syncOverlayControls();
                scheduleWordCountUpdate();
                scheduleSaveActiveProjectData();
            }
            hideContextMenu();
        }

        let isInternalClauseNoteWrite = false;

        function getPassageBoxParsedRange() {
            const inp = document.getElementById('passageRefInput');
            const raw = inp ? inp.value.trim() : '';
            if (!raw) return null;
            const parsed = parseScriptureReference(raw);
            if (!parsed) return null;
            return {
                ...parsed,
                rawLabel: raw
            };
        }

        function isBlockInsidePassageRange(block, rangeObj) {
            if (!block || !rangeObj || !block.dataset) return false;
            const bNum = parseInt(block.dataset.bookNum || '0', 10);
            const cNum = parseInt(block.dataset.chapterNum || '0', 10);
            const vNum = parseInt(block.dataset.verseNum || '0', 10);
            if (bNum !== rangeObj.bookNum || cNum !== rangeObj.chapter) return false;
            return vNum >= rangeObj.startVerse && vNum <= rangeObj.endVerse;
        }

        function resolveTargetClauseBlockForPassageRange(opts = {}) {
            if (!editor) return null;
            const rangeObj = getPassageBoxParsedRange();

            if (rangeObj) {
                // Ensure target book is rendered in #flowEditor if a different book is currently loaded
                if (currentRenderedBookNum !== rangeObj.bookNum || !editor.querySelector(`div[data-book-num="${rangeObj.bookNum}"]`)) {
                    const activeSlot = (currentCorpusType === 'srgnt' && currentOriginalGreekSlug === 'SBLGNT') ? 'sblgnt' : currentCorpusType;
                const cachedCorpus = scriptureDataCache.fullVerses && (scriptureDataCache.fullVerses[activeSlot] || scriptureDataCache.fullVerses[currentCorpusType]);
                    if (Array.isArray(cachedCorpus) && cachedCorpus.length > 0) {
                        if (isEditorPopulatedWithScripture()) {
                            captureModifiedChaptersFromDOM(currentCorpusType);
                        }
                        window.renderFullCorpusIntoEditor(cachedCorpus, currentCorpusType, rangeObj.bookNum);
                    }
                }

                // 1. If caller supplied a preferredBlock that IS inside the passage box range, honor it
                if (opts.preferredBlock && editor.contains(opts.preferredBlock) && isBlockInsidePassageRange(opts.preferredBlock, rangeObj)) {
                    return opts.preferredBlock;
                }

                // 2. If caller supplied a specific verse inside the passage box range, use its first clause
                if (opts.preferredVerse) {
                    const pv = parseInt(opts.preferredVerse, 10);
                    if (pv >= rangeObj.startVerse && pv <= rangeObj.endVerse) {
                        const vMatch = editor.querySelector(
                            `div[data-book-num="${rangeObj.bookNum}"][data-chapter-num="${rangeObj.chapter}"][data-verse-num="${pv}"]:not(.lex-chapter-banner):not(.lex-thought-spacer)`
                        );
                        if (vMatch) return vMatch;
                    }
                }

                // 3. Otherwise anchor all notes for this passage box range to the first clause in the range!
                const rangeBlocks = Array.from(editor.querySelectorAll(
                    `div[data-book-num="${rangeObj.bookNum}"][data-chapter-num="${rangeObj.chapter}"]:not(.lex-chapter-banner):not(.lex-thought-spacer)`
                )).filter((b) => {
                    const v = parseInt(b.dataset.verseNum || '0', 10);
                    return v >= rangeObj.startVerse && v <= rangeObj.endVerse;
                });
                if (rangeBlocks.length > 0) {
                    return rangeBlocks[0];
                }
            }

            // Fallback when #passageRefInput is empty: use preferredBlock, active/selected block, or top visible verse block
            const fallback = opts.preferredBlock || activeNoteBlock || activeThayersClauseBlock || (typeof activeBdbClauseBlock !== 'undefined' ? activeBdbClauseBlock : null) || rightClickedBlock || lastSelectedBlock || findTopVisibleVerseBlock();
            if (fallback && editor.contains(fallback) && !fallback.classList.contains('lex-chapter-banner')) {
                return fallback;
            }
            return Array.from(editor.children).find((b) => !b.classList.contains('lex-chapter-banner') && !b.classList.contains('lex-thought-spacer')) || null;
        }

        function refreshReadModeNoteIndicators() {
            if (!editor) return;
            editor.querySelectorAll('.lf-readmode-note-pill').forEach((el) => el.remove());
            const notedBlocks = editor.querySelectorAll('div[data-exegetical-notes]:not(.lex-chapter-banner)');
            notedBlocks.forEach((blk) => {
                const val = (blk.dataset.exegeticalNotes || '').trim();
                if (!val) return;
                const pill = document.createElement('span');
                pill.className = 'lf-readmode-note-pill';
                pill.contentEditable = 'false';
                pill.title = 'Click to view or edit Exegetical Clause Notes';
                pill.innerHTML = '<i class="fa-solid fa-file-lines text-[9px]"></i><span>Clause Note</span>';
                pill.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    openNoteDrawerForBlock(blk);
                });
                blk.appendChild(pill);
            });
        }

        function addNoteToPassageClauseNotes(noteHtml, opts = {}) {
            const cleanSnippet = String(noteHtml || '').trim();
            if (!cleanSnippet) return null;

            const targetBlock = resolveTargetClauseBlockForPassageRange(opts);
            if (!targetBlock) return null;

            const rangeObj = getPassageBoxParsedRange();
            const rangeBadgeHtml = (rangeObj && !cleanSnippet.includes('data-lf-range-tag'))
                ? `<div data-lf-range-tag="1" style="font-size:10.5px;font-weight:800;color:#4f46e5;margin-bottom:3px;text-transform:uppercase;letter-spacing:0.03em;"><i class="fa-solid fa-bookmark" style="margin-right:4px;"></i>Passage Range: ${escapeHtmlText(rangeObj.rawLabel)}</div>`
                : '';

            const wrappedSnippet = `<div class="lf-clause-note-entry" style="margin:8px 0;">${rangeBadgeHtml}${cleanSnippet}</div>`;
            const existingNotes = (targetBlock.dataset.exegeticalNotes || '').trim();

            isInternalClauseNoteWrite = true;
            try {
                targetBlock.dataset.exegeticalNotes = existingNotes ? (existingNotes + wrappedSnippet) : wrappedSnippet;
                targetBlock.dataset.edited = 'true';
            } finally {
                isInternalClauseNoteWrite = false;
            }

            if (activeNoteBlock === targetBlock && clauseNoteEditor) {
                clauseNoteEditor.innerHTML = targetBlock.dataset.exegeticalNotes;
            }

            refreshReadModeNoteIndicators();
            if (typeof syncOverlayControls === 'function') syncOverlayControls();
            if (typeof saveActiveProjectData === 'function') saveActiveProjectData(false);

            // Open the Exegetical Clause Notes drawer by default so the added note is immediately visible!
            if (opts.openDrawer !== false) {
                openNoteDrawerForBlock(targetBlock);
            }

            const refDisplay = rangeObj
                ? rangeObj.rawLabel
                : `${targetBlock.dataset.bookName || ''} ${targetBlock.dataset.chapterNum || 1}:${targetBlock.dataset.verseNum || 1}`.trim();

            let toastEl = document.getElementById('lfQuickToast');
            if (!toastEl) {
                toastEl = document.createElement('div');
                toastEl.id = 'lfQuickToast';
                toastEl.style.cssText = 'position:fixed;bottom:78px;left:50%;transform:translateX(-50%);z-index:2147483596;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:700;background:#1e293b;color:#fff;box-shadow:0 8px 20px rgba(0,0,0,0.28);transition:opacity 0.18s;pointer-events:none;max-width:92vw;text-align:center;';
                document.body.appendChild(toastEl);
            }
            toastEl.textContent = `Added to Clause Notes (${refDisplay})`;
            toastEl.style.opacity = '1';
            clearTimeout(toastEl.__t);
            toastEl.__t = setTimeout(() => { toastEl.style.opacity = '0'; }, 2600);

            return targetBlock;
        }
        window.addNoteToPassageClauseNotes = addNoteToPassageClauseNotes;

        // Universal Interceptor for External Scripts (Church Fathers, Maps, Phase 3, etc.):
        // 1) If an external script sets `data-exegetical-notes` directly on a block, ensure it lands on the
        //    #passageRefInput range block AND opens the Clause Notes drawer immediately!
        // 2) If an external modal's "Add to Notes" button writes into `masterNoteEditor`, redirect it into Clause Notes!
        (function installUniversalClauseNotesBridge() {
            if (window.__lfClauseNotesBridgeInstalled) return;
            window.__lfClauseNotesBridgeInstalled = true;

            if (editor && typeof MutationObserver !== 'undefined') {
                const attrObs = new MutationObserver((mutations) => {
                    if (isInternalClauseNoteWrite) return;
                    mutations.forEach((m) => {
                        if (m.type !== 'attributes' || m.attributeName !== 'data-exegetical-notes') return;
                        const mutatedBlk = m.target;
                        if (!mutatedBlk || !mutatedBlk.dataset) return;
                        const newVal = (mutatedBlk.dataset.exegeticalNotes || '').trim();
                        if (!newVal) return;

                        const prevVal = (m.oldValue || '').trim();
                        const addedChunk = (prevVal && newVal.startsWith(prevVal))
                            ? newVal.slice(prevVal.length).trim()
                            : newVal;
                        if (!addedChunk) return;

                        const rangeObj = getPassageBoxParsedRange();
                        const desiredTarget = resolveTargetClauseBlockForPassageRange({ preferredBlock: mutatedBlk });

                        isInternalClauseNoteWrite = true;
                        try {
                            if (desiredTarget && desiredTarget !== mutatedBlk) {
                                if (prevVal) mutatedBlk.dataset.exegeticalNotes = prevVal;
                                else mutatedBlk.removeAttribute('data-exegetical-notes');

                                const destPrev = (desiredTarget.dataset.exegeticalNotes || '').trim();
                                const rangeTag = rangeObj
                                    ? `<div data-lf-range-tag="1" style="font-size:10.5px;font-weight:800;color:#4f46e5;margin-bottom:3px;text-transform:uppercase;letter-spacing:0.03em;"><i class="fa-solid fa-bookmark" style="margin-right:4px;"></i>Passage Range: ${escapeHtmlText(rangeObj.rawLabel)}</div>`
                                    : '';
                                const wrapped = `<div class="lf-clause-note-entry" style="margin:8px 0;">${rangeTag}${addedChunk}</div>`;
                                desiredTarget.dataset.exegeticalNotes = destPrev ? (destPrev + wrapped) : wrapped;
                                desiredTarget.dataset.edited = 'true';
                            } else if (desiredTarget) {
                                desiredTarget.dataset.edited = 'true';
                            }
                        } finally {
                            isInternalClauseNoteWrite = false;
                        }

                        const finalBlk = desiredTarget || mutatedBlk;
                        refreshReadModeNoteIndicators();
                        if (typeof syncOverlayControls === 'function') syncOverlayControls();
                        if (typeof saveActiveProjectData === 'function') saveActiveProjectData(false);
                        openNoteDrawerForBlock(finalBlk);
                    });
                });
                attrObs.observe(editor, {
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['data-exegetical-notes'],
                    attributeOldValue: true
                });
            }

            // Capture any external modal button ("Add to Notes" / "Save to Notes") that dumps directly into #masterNoteEditor
            document.addEventListener('click', (e) => {
                const btn = e.target && e.target.closest && e.target.closest('button, a');
                if (!btn) return;
                if (btn.closest('#masterNoteDrawer, #exegeticalNoteDrawer')) return;
                const label = (btn.textContent || '').replace(/\s+/g, ' ').trim();
                if (!/\b(?:add|save|send)\b[\s\S]{0,28}\bnotes?\b/i.test(label)) return;
                if (!masterNoteEditor) return;

                const beforeMasterHtml = masterNoteEditor.innerHTML;
                setTimeout(() => {
                    const afterMasterHtml = masterNoteEditor.innerHTML;
                    if (afterMasterHtml !== beforeMasterHtml && afterMasterHtml.startsWith(beforeMasterHtml)) {
                        const hijackedSnippet = afterMasterHtml.slice(beforeMasterHtml.length).trim();
                        if (hijackedSnippet) {
                            masterNoteEditor.innerHTML = beforeMasterHtml;
                            if (masterNoteDrawer) masterNoteDrawer.classList.remove('open');
                            addNoteToPassageClauseNotes(hijackedSnippet, { openDrawer: true });
                        }
                    }
                }, 40);
            }, true);

            window.addEventListener('lexflow:bookRendered', (ev) => {
                if (currentOtVersionSlug === 'ULT' && ev && ev.detail && ev.detail.bookNum && typeof ensureUltBookAlignmentLoaded === 'function') {
                    ensureUltBookAlignmentLoaded(ev.detail.bookNum);
                }
                setTimeout(refreshReadModeNoteIndicators, 80);
            });
            setTimeout(refreshReadModeNoteIndicators, 600);
        })();

        function openNoteDrawerForBlock(block) {
            if (activeNoteBlock && activeNoteBlock !== block) {
                saveActiveNoteToBlock();
            }
            activeNoteBlock = block;
            const clone = block.cloneNode(true);
            clone.querySelectorAll('.lf-readmode-note-pill, .ot-in-nt-inline-badge, .lf-luther-inline-badge, .lf-cf-inline-badge').forEach((n) => n.remove());
            const vBadge = block.dataset.bookName ? `${block.dataset.bookName} ${block.dataset.chapterNum || 1}:${block.dataset.verseNum || 1} — ` : '';
            drawerClauseText.textContent = `${vBadge}"${clone.textContent.trim() || ''}"`;
            clauseNoteEditor.innerHTML = block.dataset.exegeticalNotes || '';
            noteDrawer.classList.add('open');
            if (masterNoteDrawer) masterNoteDrawer.classList.remove('open');
        }

        function closeNoteDrawer() {
            if (activeNoteBlock) {
                saveActiveNoteToBlock();
            }
            if (noteDrawer) noteDrawer.classList.remove('open');
            activeNoteBlock = null;
        }

        function saveActiveNoteToBlock() {
            if (!activeNoteBlock) return;
            const textContent = clauseNoteEditor.innerText.trim();
            const hasImages = clauseNoteEditor.querySelector('img') !== null;
            isInternalClauseNoteWrite = true;
            try {
                if (textContent.length > 0 || hasImages) {
                    activeNoteBlock.dataset.exegeticalNotes = clauseNoteEditor.innerHTML.trim();
                } else {
                    activeNoteBlock.removeAttribute('data-exegetical-notes');
                }
            } finally {
                isInternalClauseNoteWrite = false;
            }
            refreshReadModeNoteIndicators();
            syncOverlayControls();
            scheduleSaveActiveProjectData();
        }

        function execNoteCommand(cmd, value = null) {
            clauseNoteEditor.focus();
            document.execCommand(cmd, false, value);
            saveActiveNoteToBlock();
        }

        function handleNotePaste(e) {
            const items = (e.clipboardData || e.originalEvent.clipboardData).items;
            for (let item of items) {
                if (item.type.indexOf('image') === 0) {
                    e.preventDefault();
                    const blob = item.getAsFile();
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        const img = document.createElement('img');
                        img.src = event.target.result;
                        document.execCommand('insertHTML', false, img.outerHTML);
                        saveActiveNoteToBlock();
                    };
                    reader.readAsDataURL(blob);
                }
            }
        }

        function handleImageUpload(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const img = document.createElement('img');
                    img.src = event.target.result;
                    clauseNoteEditor.focus();
                    document.execCommand('insertHTML', false, img.outerHTML);
                    saveActiveNoteToBlock();
                };
                reader.readAsDataURL(file);
            }
        }

        function toggleMasterNoteDrawer() {
            if (masterNoteDrawer.classList.contains('open')) closeMasterNoteDrawer();
            else openMasterNoteDrawer();
        }

        function openMasterNoteDrawer() {
            closeNoteDrawer();
            masterNoteDrawer.classList.add('open');
        }

        function closeMasterNoteDrawer() {
            if (masterNoteDrawer) masterNoteDrawer.classList.remove('open');
            scheduleSaveActiveProjectData();
        }

        function importAllNotes(ignorePassageFilter = false) {
            if (activeNoteBlock) {
                saveActiveNoteToBlock();
            }
            if (!editor) return;
            if (isEditorPopulatedWithScripture()) {
                captureModifiedChaptersFromDOM(currentCorpusType);
            }
            const rangeFilter = !ignorePassageFilter ? getPassageBoxParsedRange() : null;
            const blocks = [];
            const savedMap = (projectModifiedChapters && projectModifiedChapters[currentCorpusType]) ? projectModifiedChapters[currentCorpusType] : {};
            const sortedChapKeys = Object.keys(savedMap).sort((a, b) => {
                const [ab, ac] = a.split('_').map(Number);
                const [bb, bc] = b.split('_').map(Number);
                return (ab - bb) || (ac - bc);
            });
            const parserBox = document.createElement('div');
            const seenChapKeys = new Set();
            sortedChapKeys.forEach(ck => {
                const html = savedMap[ck];
                if (!html || !html.includes('data-exegetical-notes')) return;
                seenChapKeys.add(ck);
                parserBox.innerHTML = html;
                Array.from(parserBox.querySelectorAll('div[data-exegetical-notes]:not(.lex-chapter-banner)')).forEach(el => {
                    if (!rangeFilter || isBlockInsidePassageRange(el, rangeFilter)) blocks.push(el);
                });
            });
            // Also include any unsaved notes currently visible in #flowEditor
            Array.from(editor.querySelectorAll('div[data-exegetical-notes]:not(.lex-chapter-banner)')).forEach(el => {
                const ck = `${el.dataset.bookNum}_${el.dataset.chapterNum}`;
                if (!seenChapKeys.has(ck)) {
                    if (!rangeFilter || isBlockInsidePassageRange(el, rangeFilter)) blocks.push(el);
                }
            });

            const passageRef = rangeFilter ? rangeFilter.rawLabel : 'All Books';
            let compiledHTML = `<h2 style="font-size: 1.15rem; font-weight: bold; margin-bottom: 1rem; color: #6366f1; border-bottom: 1px solid rgba(156, 163, 175, 0.3); padding-bottom: 0.5rem;">${escapeHtmlText(passageRef)} &bull; Compiled Exegetical Notes</h2>`;
            let notesFound = 0;

            blocks.forEach((block, index) => {
                const noteContent = block.dataset.exegeticalNotes;
                if (noteContent && noteContent.trim()) {
                    notesFound++;
                    const clauseText = block.textContent.trim();
                    const relation = block.dataset.relation || 'Main Clause / Subordination';
                    const bookLabel = block.dataset.bookName ? `${block.dataset.bookName} ${block.dataset.chapterNum || 1}:` : 'v';
                    const verseLabel = block.dataset.verseNum ? `${bookLabel}${block.dataset.verseNum} • ` : '';

                    compiledHTML += `
                        <div style="margin-bottom: 1.25rem; padding: 0.85rem; border-radius: 8px; border: 1px solid rgba(156, 163, 175, 0.3); background: rgba(156, 163, 175, 0.08);">
                            <div style="font-size: 0.8rem; font-weight: 600; color: #6366f1; margin-bottom: 0.25rem;">${verseLabel}Note #${index + 1} (${relation})</div>
                            <blockquote style="font-family: Georgia, serif; font-style: italic; opacity: 0.85; border-left: 2px solid #9ca3af; padding-left: 0.5rem; margin-bottom: 0.5rem; font-size: 0.95rem;">"${clauseText}"</blockquote>
                            <div style="font-size: 0.95rem; line-height: 1.5;">${noteContent}</div>
                        </div>
                    `;
                }
            });

            if (notesFound === 0) {
                compiledHTML += `<p style="font-style: italic; color: #9ca3af; font-size: 0.95rem;">No exegetical notes found in any clauses yet. Click the pen icon on any line to add notes first.</p>`;
            }
            masterNoteEditor.innerHTML = compiledHTML;
            scheduleSaveActiveProjectData();
        }

        function exportMasterNotesToPDF() {
            const printWindow = window.open('', '_blank');
            const passageRef = document.getElementById('passageRefInput').value.trim() || 'Master Exegetical Notes';
            const content = masterNoteEditor ? masterNoteEditor.innerHTML : '';
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>LexFlow Notes - ${passageRef}</title>
                    <style>
                        body { font-family: 'Inter', system-ui, sans-serif; padding: 45px; color: #111827; line-height: 1.6; }
                        img { max-width: 100%; border-radius: 8px; margin: 8px 0; }
                        @media print { body { padding: 20px; } }
                    </style>
                </head>
                <body>${content || '<p style="font-style: italic; color: #9ca3af;">No compiled notes found.</p>'}</body>
                </html>
            `);
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => { printWindow.print(); }, 300);
        }

        function clearMasterNotes() {
            if (confirm('Clear compiled master notes?')) { masterNoteEditor.innerHTML = ''; scheduleSaveActiveProjectData(); }
        }

        /* DEDICATED CLEAN PDF EXPORT */
        function exportCleanPDF() {
            const printWindow = window.open('', '_blank');
            const passageRef = document.getElementById('passageRefInput').value.trim();
            const parsedRef = passageRef ? parseScriptureReference(passageRef) : null;

            let blocks = [];
            if (parsedRef) {
                blocks = Array.from(editor.querySelectorAll(
                    `div[data-book-num="${parsedRef.bookNum}"][data-chapter-num="${parsedRef.chapter}"]:not(.lex-chapter-banner)`
                )).filter(b => {
                    const v = parseInt(b.dataset.verseNum, 10);
                    return b.textContent.trim().length > 0 && v >= parsedRef.startVerse && v <= parsedRef.endVerse;
                });
            } else {
                blocks = Array.from(editor.children).filter(b => {
                    if (isNonVerseEditorNode(b) || b.textContent.trim().length === 0) return false;
                    return parseFloat(b.style.marginLeft || '0') > 0 || b.dataset.relation || b.dataset.splitVerse === 'true' || b.classList.contains('attach-down');
                });
                if (blocks.length === 0) {
                    const activeBk = currentRenderedBookNum || 1;
                    blocks = Array.from(editor.querySelectorAll(`div[data-book-num="${activeBk}"][data-chapter-num="1"]:not(.lex-chapter-banner)`));
                }
            }

            let flowHTML = '';
            blocks.forEach(block => {
                const rawText = block.textContent || '';
                const text = rawText.trim();
                const styleAttr = block.getAttribute('style') || '';
                const marginMatch = styleAttr.match(/margin-left:\s*([0-9.]+)(rem|px|em)/);
                let marginLeftRem = marginMatch ? parseFloat(marginMatch[1]) : 0;

                if (block.classList.contains('parallel-indent')) {
                    marginLeftRem = Math.max(marginLeftRem, 5.0);
                }

                const isParallel = block.classList.contains('parallel-indent') || /^(\.+|\^|…)/.test(text);
                const isAttachedDown = block.classList.contains('attach-down');
                let relation = '';
                if (block.dataset.relation && !isRelationLabelsHidden) {
                    const relName = block.dataset.relation;
                    const preset = semanticPresetMap[relName];
                    const dotCol = block.dataset.relDot || (preset ? preset.dot : '#f97316');
                    const bgCol = block.dataset.relBg || (preset ? preset.bg : 'rgba(249,115,22,0.16)');
                    const txtCol = block.dataset.relText || (preset ? preset.text : '#ea580c');
                    relation = ` <span style="display:inline-flex; align-items:center; gap:4px; font-family:'Inter',sans-serif; font-size:10.5px; font-weight:700; color:${txtCol}; background:${bgCol}; border:1px solid ${dotCol}; padding:1px 7px; border-radius:9999px; margin-left:8px; vertical-align:middle;"><span style="width:6px; height:6px; border-radius:9999px; background:${dotCol}; display:inline-block;"></span>${relName}</span>`;
                }
                const verseNum = block.dataset.verseNum ? `<span style="font-size: 11px; font-weight: bold; color: #d97706; background: #fef3c7; padding: 2px 5px; border-radius: 4px; margin-right: 6px;">v${block.dataset.verseNum}</span>` : '';

                let borderLeftStyle = '';
                if (!isSubordinationArrowsHidden && (isAttachedDown || (marginLeftRem > 0 && !isParallel))) {
                    const styleType = isAttachedDown ? 'dashed' : 'solid';
                    borderLeftStyle = `border-left: 2.5px ${styleType} #9ca3af; padding-left: 1rem;`;
                }

                flowHTML += `
                    <div style="margin-left: ${marginLeftRem}rem; margin-bottom: 0.8rem; position: relative; ${borderLeftStyle}">
                        ${verseNum}${text}${relation}
                    </div>
                `;
            });

            const headerTitle = passageRef || 'Thought Flow Passage';
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>LexFlow - ${headerTitle}</title>
                    <style>
                        body { font-family: Georgia, serif; padding: 50px; color: #111827; line-height: 1.7; font-size: 15px; }
                        h1 { font-family: 'Inter', sans-serif; font-size: 20px; color: #1f2937; margin-bottom: 4px; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
                        .subtitle { font-family: 'Inter', sans-serif; font-size: 12px; color: #6b7280; margin-bottom: 30px; }
                        @media print {
                            body { padding: 20px; }
                        }
                    </style>
                </head>
                <body>
                    <h1>${headerTitle} &bull; Thought Flow Analysis</h1>
                    <div class="subtitle">Generated with LexFlow Exegetical Workspace</div>
                    <div style="margin-top: 20px;">
                        ${flowHTML || '<p style="font-style: italic; color: #9ca3af;">No thought flow content found.</p>'}
                    </div>
                    ${(() => {
                        const notedBlocks = blocks.filter(b => b.dataset.exegeticalNotes && b.dataset.exegeticalNotes.trim().length > 0);
                        if (notedBlocks.length === 0) return '';
                        let notesHtml = '<div style="margin-top: 36px; padding-top: 20px; border-top: 2px solid #e5e7eb; font-family: Inter, sans-serif;"><h2 style="font-size: 16px; color: #1f2937; margin-bottom: 12px;">Key Original Word Studies &amp; Exegetical Notes</h2>';
                        notedBlocks.forEach((nb, idx) => {
                            const vBadge = nb.dataset.verseNum ? `v${nb.dataset.verseNum}` : '';
                            const relBadge = nb.dataset.relation ? ` • ${nb.dataset.relation}` : '';
                            notesHtml += `<div style="margin-bottom: 12px; padding: 10px 14px; border-radius: 8px; background: #f8fafc; border: 1px solid #e2e8f0;"><div style="font-size: 11px; font-weight: 700; color: #4f46e5; margin-bottom: 4px;">${vBadge}${relBadge} — "${escapeHtmlText((nb.textContent || '').trim().slice(0, 90))}"</div><div style="font-size: 13px; color: #334155; line-height: 1.5;">${nb.dataset.exegeticalNotes}</div></div>`;
                        });
                        notesHtml += '</div>';
                        return notesHtml;
                    })()}
                </body>
                </html>
            `);
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => { printWindow.print(); }, 300);
        }

       function updateTestamentLexiconButtonsVisibility(contextBlock = null) {
            const blk = contextBlock || lastSelectedBlock || rightClickedBlock || findTopVisibleVerseBlock();
            const bookNum = blk && blk.dataset && blk.dataset.bookNum ? parseInt(blk.dataset.bookNum, 10) : 40;
            const isOt = bookNum >= 1 && bookNum <= 39;

            // 1. Floating Selection Toolbar buttons
            const btnThayers = document.getElementById('hlBtnThayers');
            const btnAbbott = document.getElementById('hlBtnAbbottSmith');
            const btnBdb = document.getElementById('hlBtnBdb');
            const btnGesenius = document.getElementById('hlBtnGesenius');

            if (btnThayers) btnThayers.classList.toggle('hidden', isOt);
            if (btnAbbott) btnAbbott.classList.toggle('hidden', isOt);
            if (btnBdb) btnBdb.classList.toggle('hidden', !isOt);
            if (btnGesenius) btnGesenius.classList.toggle('hidden', !isOt);

            // 2. Right-Click Context Menu items
            const ctxThayers = document.getElementById('ctxItemThayers');
            const ctxAbbott = document.getElementById('ctxItemAbbott');
            const ctxBdb = document.getElementById('ctxItemBdb');
            const ctxGesenius = document.getElementById('ctxItemGesenius');

            if (ctxThayers) ctxThayers.classList.toggle('hidden', isOt);
            if (ctxAbbott) ctxAbbott.classList.toggle('hidden', isOt);
            if (ctxBdb) ctxBdb.classList.toggle('hidden', !isOt);
            if (ctxGesenius) ctxGesenius.classList.toggle('hidden', !isOt);
        }

        function handleTextSelection() {
            const selection = window.getSelection();
            if (!selection || selection.isCollapsed || !editor.contains(selection.anchorNode)) {
                if (highlightToolbar) highlightToolbar.style.display = 'none';
                return;
            }
            const selStr = selection.toString().trim();
            if (selStr) {
                lastSelectedText = selStr;
                let node = selection.anchorNode;
                while (node && node.parentNode !== editor && node !== editor) node = node.parentNode;
                if (node && node !== editor && !node.classList.contains('lex-chapter-banner')) {
                    lastSelectedBlock = node;
                    activeThayersClauseBlock = node;
                }
            }
            updateTestamentLexiconButtonsVisibility(lastSelectedBlock);

            const range = selection.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            const wrapperRect = document.getElementById('editorWrapper').getBoundingClientRect();

            if (rect.width > 0 && highlightToolbar) {
                highlightToolbar.style.display = 'flex';
                highlightToolbar.style.top = (rect.top - wrapperRect.top - 44) + 'px';
                highlightToolbar.style.left = Math.max(10, (rect.left - wrapperRect.left + (rect.width / 2) - 160)) + 'px';
            }
        }

        function applyHighlight(colorClass) {
            const selection = window.getSelection();
            if (!selection.rangeCount || selection.isCollapsed) return;
            const range = selection.getRangeAt(0);
            const mark = document.createElement('mark');
            mark.className = colorClass;
            try { range.surroundContents(mark); } catch (e) { document.execCommand('hiliteColor', false, '#fef08a'); }
            selection.removeAllRanges();
            if (highlightToolbar) highlightToolbar.style.display = 'none';
            scheduleSaveActiveProjectData();
        }

        function applyUnderline(type) {
            const selection = window.getSelection();
            if (!selection.rangeCount || selection.isCollapsed) return;
            const range = selection.getRangeAt(0);
            const u = document.createElement('u');
            u.className = type === 'double' ? 'sg-ul-double' : 'sg-ul-single';
            try { range.surroundContents(u); } catch (e) { document.execCommand('underline', false, null); }
            selection.removeAllRanges();
            if (highlightToolbar) highlightToolbar.style.display = 'none';
            scheduleSaveActiveProjectData();
        }

        function applyStrikethrough() {
            const selection = window.getSelection();
            if (!selection.rangeCount || selection.isCollapsed) return;
            const range = selection.getRangeAt(0);
            const s = document.createElement('s');
            s.className = 'sg-strike';
            try { range.surroundContents(s); } catch (e) { document.execCommand('strikeThrough', false, null); }
            selection.removeAllRanges();
            if (highlightToolbar) highlightToolbar.style.display = 'none';
            scheduleSaveActiveProjectData();
        }

        function applyEllipsisCaret() {
            const selection = window.getSelection();
            if (!selection.rangeCount || selection.isCollapsed) return;
            const selectedText = selection.toString().trim();
            if (!selectedText) return;
            const formattedSnippet = `^${selectedText}`;
            navigator.clipboard.writeText(formattedSnippet).then(() => {
                const range = selection.getRangeAt(0);
                const span = document.createElement('span');
                span.className = 'sg-ellipsis-wrap';
                span.title = 'Extracted phrase (copied to clipboard)';
                span.textContent = `[...]`;
                range.deleteContents();
                range.insertNode(span);
                selection.removeAllRanges();
                if (highlightToolbar) highlightToolbar.style.display = 'none';
                scheduleSaveActiveProjectData();
            });
        }

        function clearSelectionFormatting() {
            const selection = window.getSelection();
            if (!selection.rangeCount) return;
            let node = selection.anchorNode;
            while (node && node !== editor) {
                if (node.tagName === 'MARK' || node.tagName === 'U' || node.tagName === 'S' || node.classList.contains('sg-ellipsis-wrap')) {
                    const parent = node.parentNode;
                    while (node.firstChild) parent.insertBefore(node.firstChild, node);
                    parent.removeChild(node);
                    break;
                }
                node = node.parentNode;
            }
            selection.removeAllRanges();
            if (highlightToolbar) highlightToolbar.style.display = 'none';
            scheduleSaveActiveProjectData();
        }

        function cleanEditorSpans(scopeRoot) {
            const root = scopeRoot || editor;
            if (!root) return;
            const sel = window.getSelection();
            const anchorNode = (sel && sel.rangeCount) ? sel.anchorNode : null;
            const spans = root.querySelectorAll('span:not(.flow-meta-group, .sg-ellipsis-wrap, .ot-in-nt-inline-badge, .sg-theme-word-hl)');
            spans.forEach(span => {
                if (anchorNode && span.contains(anchorNode)) return;
                while (span.firstChild) span.parentNode.insertBefore(span.firstChild, span);
                span.remove();
            });
        }

        function indentLine() {
            const block = getActiveClauseBlock();
            if (block) {
                if (isTextFlowHidden) toggleTextFlowVisibility(true);
                const mainEl = document.querySelector('main');
                const savedTop = mainEl ? mainEl.scrollTop : null;
                const currentMargin = parseFloat(block.style.marginLeft || '0');
                block.style.marginLeft = (currentMargin + 1.5) + 'rem';
                block.dataset.edited = 'true';
                refreshLocalBlockAttributes(block);
                syncOverlayControls();
                if (mainEl && savedTop !== null && Math.abs(mainEl.scrollTop - savedTop) > 1) {
                    mainEl.scrollTop = savedTop;
                }
                scheduleSaveActiveProjectData();
            }
        }

        function outdentLine() {
            const block = getActiveClauseBlock();
            if (block) {
                if (isTextFlowHidden) toggleTextFlowVisibility(true);
                const mainEl = document.querySelector('main');
                const savedTop = mainEl ? mainEl.scrollTop : null;
                const currentMargin = parseFloat(block.style.marginLeft || '0') || 0;
                if (currentMargin > 0) {
                    const newMargin = Math.max(0, currentMargin - 1.5);
                    block.style.marginLeft = newMargin > 0 ? newMargin + 'rem' : '';
                } else if (block.classList.contains('attach-down')) {
                    block.classList.remove('attach-down');
                    block.style.removeProperty('--attach-bottom');
                }
                block.dataset.edited = 'true';
                refreshLocalBlockAttributes(block);
                syncOverlayControls();
                if (mainEl && savedTop !== null && Math.abs(mainEl.scrollTop - savedTop) > 1) {
                    mainEl.scrollTop = savedTop;
                }
                scheduleSaveActiveProjectData();
            }
        }

        function getLineVisualLeft(block, hasIndentLine) {
            const blockRect = block.getBoundingClientRect();
            let textLeft = Infinity;
            const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null, false);
            let node;
            while ((node = walker.nextNode())) {
                const val = node.nodeValue || '';
                const match = val.match(/[^\s\u00A0\u200B]/);
                if (match) {
                    const range = document.createRange();
                    range.setStart(node, match.index);
                    range.setEnd(node, match.index + 1);
                    const cRect = range.getBoundingClientRect();
                    if (cRect.width > 0 || cRect.height > 0) {
                        textLeft = cRect.left;
                        break;
                    }
                }
            }
            if (textLeft === Infinity) {
                textLeft = blockRect.left;
            }
            return hasIndentLine ? Math.min(blockRect.left, textLeft) : textLeft;
        }

        function getLineVisualEnd(block, wrapperRect) {
            const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null, false);
            let node;
            let lastNode = null;
            let lastCharIndex = -1;
            while ((node = walker.nextNode())) {
                const val = node.nodeValue || '';
                for (let i = val.length - 1; i >= 0; i--) {
                    if (!/[\s\u00A0\u200B]/.test(val[i])) {
                        lastNode = node;
                        lastCharIndex = i;
                        break;
                    }
                }
            }
            if (lastNode && lastCharIndex !== -1) {
                const range = document.createRange();
                range.setStart(lastNode, lastCharIndex);
                range.setEnd(lastNode, lastCharIndex + 1);
                const cRect = range.getBoundingClientRect();
                if (cRect.width > 0 || cRect.height > 0) {
                    return {
                        x: Math.min(wrapperRect.width - 135, (cRect.right - wrapperRect.left) + 10),
                        y: (cRect.top - wrapperRect.top) + (cRect.height / 2)
                    };
                }
            }
            const rect = block.getBoundingClientRect();
            return {
                x: Math.min(wrapperRect.width - 135, (rect.left - wrapperRect.left) + 40),
                y: (rect.top - wrapperRect.top) + (rect.height / 2)
            };
        }

        function getVisibleViewportBlocks() {
            const allChildren = editor.children;
            const total = allChildren.length;
            if (total === 0) return [];

            if (isFocusModeActive) {
                return Array.from(editor.querySelectorAll('.focused-branch')).filter(
                    b => !b.classList.contains('lex-chapter-banner') && b.textContent.trim().length > 0
                );
            }

            if (total <= 180) {
                return Array.from(allChildren).filter(
                    b => !isNonVerseEditorNode(b) && b.textContent.trim().length > 0
                );
            }

            const mainEl = document.querySelector('main');
            const mainRect = mainEl ? mainEl.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
            const minScreenY = mainRect.top - 700;
            const maxScreenY = mainRect.bottom + 700;

            let low = 0;
            let high = total - 1;
            let startIdx = 0;
            while (low <= high) {
                const mid = (low + high) >> 1;
                const r = allChildren[mid].getBoundingClientRect();
                if (r.bottom < minScreenY) {
                    startIdx = mid;
                    low = mid + 1;
                } else {
                    high = mid - 1;
                }
            }

            startIdx = Math.max(0, startIdx - 15);
            const visible = [];
            for (let i = startIdx; i < total; i++) {
                const child = allChildren[i];
                const r = child.getBoundingClientRect();
                if (r.top > maxScreenY && visible.length > 25) break;
                if (!isNonVerseEditorNode(child) && child.textContent.trim().length > 0) {
                    visible.push(child);
                }
            }
            return visible;
        }

        function syncOverlayControls() {
            if (!editor || !overlay) return;
            overlay.innerHTML = '';

            if (isTextFlowHidden || document.body.classList.contains('hide-text-flow')) {
                return;
            }

            const wrapperRect = document.getElementById('editorWrapper').getBoundingClientRect();
            const blocks = getVisibleViewportBlocks();
            if (blocks.length === 0) return;

            const blockMeta = blocks.map(block => {
                const rawText = block.textContent || '';
                const text = rawText.trim();
                let level = 0;
                const styleAttr = block.getAttribute('style') || '';
                const marginMatch = styleAttr.match(/margin-left:\s*([0-9.]+)(rem|px|em)/);
                if (marginMatch) {
                    const val = parseFloat(marginMatch[1]);
                    level = val >= 1 ? Math.round(val / 1.5) : 1;
                }
                const isEllipsis = /^(\.+|\^|…)/.test(text);
                const isAttachDownBlock = block.classList.contains('attach-down');
                const hasLine = isAttachDownBlock || (level > 0 && !isEllipsis && (!block.classList.contains('parallel-indent') || block.classList.contains('parallel-align-custom')));
                const rect = block.getBoundingClientRect();
                const visualLeft = getLineVisualLeft(block, hasLine);
                const isParallelOnly = level === 0 && !isAttachDownBlock && (
                    block.classList.contains('parallel-indent') ||
                    block.classList.contains('parallel-align-custom') ||
                    block.dataset.parallelAlign === 'true' ||
                    (visualLeft > rect.left + 8)
                );
                const effectiveLeft = isParallelOnly ? visualLeft : rect.left;
                return { block, rawText, text, level, isEllipsis, hasLine, rect, visualLeft, isParallelOnly, effectiveLeft };
            });

            const isSameChapter = (aBlk, bBlk) => {
                if (!aBlk || !bBlk) return true;
                if (aBlk.dataset.bookNum && bBlk.dataset.bookNum && aBlk.dataset.bookNum !== bBlk.dataset.bookNum) return false;
                if (aBlk.dataset.chapterNum && bBlk.dataset.chapterNum && aBlk.dataset.chapterNum !== bBlk.dataset.chapterNum) return false;
                return true;
            };

            blockMeta.forEach((meta, index) => {
                const { block, text, isEllipsis, rect } = meta;
                let { level } = meta;
                const hasText = text.length > 0;

                if (!hasText) {
                    block.classList.remove('has-indent', 'sub-cont', 'sub-has-next', 'attach-down', 'attach-cont', 'attach-has-next', 'collapsed-active');
                    block.style.removeProperty('--sub-top');
                    block.style.removeProperty('--attach-bottom');
                    level = 0;
                } else {
                    const isAttachDown = block.classList.contains('attach-down');
                    const isUpwardSub = level > 0 && !isEllipsis && !isAttachDown;

                    if (isUpwardSub) {
                        block.classList.add('has-indent');
                        const lineX = rect.left;
                        let headIdx = -1;
                        let prevSibIdx = -1;
                        for (let p = index - 1; p >= 0; p--) {
                            const pm = blockMeta[p];
                            if (!isSameChapter(pm.block, block)) break;
                            if (pm.effectiveLeft < lineX - 6) {
                                headIdx = p;
                                break;
                            }
                            if (
                                prevSibIdx === -1 &&
                                Math.abs(pm.effectiveLeft - lineX) <= 6 &&
                                pm.level > 0 &&
                                !pm.isEllipsis &&
                                !pm.block.classList.contains('attach-down')
                            ) {
                                prevSibIdx = p;
                            }
                        }

                        let hasNextSib = false;
                        for (let q = index + 1; q < blockMeta.length; q++) {
                            const qm = blockMeta[q];
                            if (!isSameChapter(qm.block, block)) break;
                            if (qm.effectiveLeft < lineX - 6) break;
                            if (
                                Math.abs(qm.effectiveLeft - lineX) <= 6 &&
                                qm.level > 0 &&
                                !qm.isEllipsis &&
                                !qm.block.classList.contains('attach-down')
                            ) {
                                hasNextSib = true;
                                break;
                            }
                        }

                        block.classList.toggle('sub-cont', prevSibIdx !== -1);
                        block.classList.toggle('sub-has-next', hasNextSib);

                        if (prevSibIdx !== -1) {
                            if (prevSibIdx < index - 1) {
                                const prevRect = blockMeta[prevSibIdx].rect;
                                const topOffsetPx = (prevRect.bottom - rect.top) - 2;
                                block.style.setProperty('--sub-top', `${Math.min(-2, topOffsetPx)}px`);
                            } else {
                                block.style.setProperty('--sub-top', '-2px');
                            }
                        } else if (headIdx !== -1) {
                            const pRect = blockMeta[headIdx].rect;
                            const topOffsetPx = (pRect.bottom - rect.top) - 4;
                            block.style.setProperty('--sub-top', `${Math.min(-4, topOffsetPx)}px`);
                        } else {
                            block.style.setProperty('--sub-top', '-2px');
                        }
                    } else {
                        block.classList.remove('has-indent', 'sub-cont', 'sub-has-next');
                        block.style.removeProperty('--sub-top');
                    }

                    if (isAttachDown) {
                        const lineX = rect.left;
                        let targetBelowIdx = -1;
                        let nextAttachSibIdx = -1;
                        for (let p = index + 1; p < blockMeta.length; p++) {
                            const pm = blockMeta[p];
                            if (!isSameChapter(pm.block, block)) break;
                            if (pm.effectiveLeft < lineX - 6) {
                                targetBelowIdx = p;
                                break;
                            }
                            if (Math.abs(pm.effectiveLeft - lineX) <= 6) {
                                if (pm.block.classList.contains('attach-down')) {
                                    if (nextAttachSibIdx === -1) nextAttachSibIdx = p;
                                    break;
                                } else {
                                    targetBelowIdx = p;
                                    break;
                                }
                            }
                        }

                        let hasPrevAttachSib = false;
                        for (let q = index - 1; q >= 0; q--) {
                            const qm = blockMeta[q];
                            if (!isSameChapter(qm.block, block)) break;
                            if (qm.effectiveLeft < lineX - 6) break;
                            if (Math.abs(qm.effectiveLeft - lineX) <= 6) {
                                if (qm.block.classList.contains('attach-down')) {
                                    hasPrevAttachSib = true;
                                }
                                break;
                            }
                        }

                        block.classList.toggle('attach-cont', hasPrevAttachSib);
                        block.classList.toggle('attach-has-next', nextAttachSibIdx !== -1);

                        if (nextAttachSibIdx !== -1) {
                            if (nextAttachSibIdx > index + 1) {
                                const nextRect = blockMeta[nextAttachSibIdx].rect;
                                const bottomOffsetPx = (rect.bottom - nextRect.top) - 2;
                                block.style.setProperty('--attach-bottom', `${Math.min(-1, bottomOffsetPx)}px`);
                            } else {
                                block.style.setProperty('--attach-bottom', '-1px');
                            }
                        } else if (targetBelowIdx !== -1) {
                            const pRect = blockMeta[targetBelowIdx].rect;
                            const bottomOffsetPx = (rect.bottom - pRect.top) - 4;
                            block.style.setProperty('--attach-bottom', `${Math.min(-4, bottomOffsetPx)}px`);
                        } else {
                            block.style.setProperty('--attach-bottom', '-4px');
                        }
                    } else {
                        block.classList.remove('attach-cont', 'attach-has-next');
                        block.style.removeProperty('--attach-bottom');
                    }

                    if (!block.dataset.verseNum) {
                        block.dataset.verseNum = '1';
                    }

                    // 0a. Render Left-Edge Subordinate Indent Handle (⋮⋮) — click to hold (drag or press Tab/Shift+Tab to indent subordinate line)
                    const dragHandle = document.createElement('button');
                    dragHandle.type = 'button';
                    const isCustomParallel = block.classList.contains('parallel-align-custom') || block.classList.contains('parallel-indent');
                    const isHeldIndent = !!(heldClauseHandle && heldClauseHandle.block === block && heldClauseHandle.mode === 'indent');
                    dragHandle.className = `clause-drag-handle${isCustomParallel ? ' is-parallel-aligned' : ''}${isHeldIndent ? ' is-held' : ''}`;
                    dragHandle.innerHTML = '<i class="fa-solid fa-grip-vertical"></i>';
                    dragHandle.title = 'Click to hold (then drag or press Tab / Shift+Tab to move subordinate line • Drag left past Level 0 to detach Attach Below)';
                    const handleLeftPx = Math.round((rect.left - wrapperRect.left) - 22);
                    const handleTopPx = Math.round((rect.top - wrapperRect.top) + 6);
                    dragHandle.style.left = `${handleLeftPx}px`;
                    dragHandle.style.top = `${handleTopPx}px`;
                    dragHandle.onmousedown = (downEvt) => {
                        if (downEvt.button !== 0) return;
                        downEvt.preventDefault();
                        downEvt.stopPropagation();
                        startClauseHorizontalDrag(block, dragHandle, downEvt, 'indent');
                    };
                    dragHandle.addEventListener('touchstart', (tEvt) => {
                        if (!tEvt.touches || tEvt.touches.length !== 1) return;
                        tEvt.preventDefault();
                        tEvt.stopPropagation();
                        startClauseHorizontalDrag(block, dragHandle, tEvt, 'indent');
                    }, { passive: false });
                    overlay.appendChild(dragHandle);

                    // 0b. Render Parallel List Snap Dot/Notch (∥) — on Tablet & Phone, placed BELOW the clause so it is always visible & easy to drag in portrait or landscape!
                    const parHandle = document.createElement('button');
                    parHandle.type = 'button';
                    const isHeldParallel = !!(heldClauseHandle && heldClauseHandle.block === block && heldClauseHandle.mode === 'parallel');
                    parHandle.className = `clause-parallel-handle${isCustomParallel ? ' is-active-parallel' : ''}${isHeldParallel ? ' is-held' : ''}`;
                    parHandle.textContent = '∥';
                    parHandle.title = 'Parallel List Snap Dot: drag horizontally to snap under words or sibling list columns above';
                    const customPadVal = block.classList.contains('parallel-align-custom')
                        ? (parseFloat(block.style.getPropertyValue('--parallel-align-px') || '0') || 0)
                        : (block.classList.contains('parallel-indent') ? 80 : 0);
                    const hasSubLinePad = (level > 0 && !isEllipsis) || block.classList.contains('attach-down');
                    const isTouchOrCompact = document.documentElement.classList.contains('lf-touch-device')
                        || window.innerWidth <= 1024
                        || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
                    if (isTouchOrCompact) {
                        const textStartOffset = customPadVal >= 24 ? customPadVal : (hasSubLinePad ? 18 : 2);
                        const touchParLeftPx = Math.max(0, Math.round((rect.left - wrapperRect.left) + textStartOffset));
                        const touchParTopPx = Math.round((rect.bottom - wrapperRect.top) - 27);
                        parHandle.style.left = `${touchParLeftPx}px`;
                        parHandle.style.top = `${touchParTopPx}px`;
                        parHandle.dataset.touchBelowClause = 'true';
                    } else {
                        const parLeftPx = customPadVal >= 24
                            ? Math.round((rect.left - wrapperRect.left) + customPadVal - 14)
                            : (hasSubLinePad
                                ? Math.round((rect.left - wrapperRect.left) + 6)
                                : Math.max(-36, handleLeftPx - 12));
                        parHandle.style.left = `${parLeftPx}px`;
                        parHandle.style.top = `${handleTopPx + 2}px`;
                    }
                    parHandle.onmousedown = (downEvt) => {
                        if (downEvt.button !== 0) return;
                        downEvt.preventDefault();
                        downEvt.stopPropagation();
                        startClauseHorizontalDrag(block, parHandle, downEvt, 'parallel');
                    };
                    parHandle.addEventListener('touchstart', (tEvt) => {
                        if (!tEvt.touches || tEvt.touches.length !== 1) return;
                        tEvt.preventDefault();
                        tEvt.stopPropagation();
                        startClauseHorizontalDrag(block, parHandle, tEvt, 'parallel');
                    }, { passive: false });
                    overlay.appendChild(parHandle);

                    // 1. Render Small Clickable Semantic Dot / Pill Beside Each Clause
                    const endPos = getLineVisualEnd(block, wrapperRect);
                    const semAnchor = document.createElement('div');
                    semAnchor.className = 'clause-semantic-anchor';
                    semAnchor.style.left = `${endPos.x}px`;
                    semAnchor.style.top = `${endPos.y}px`;

                    const currentRelation = block.dataset.relation || '';
                    if (currentRelation) {
                        const preset = semanticPresetMap[currentRelation];
                        const dotCol = block.dataset.relDot || (preset ? preset.dot : '#f97316');
                        const bgCol = block.dataset.relBg || (preset ? preset.bg : 'rgba(249,115,22,0.18)');
                        const txtCol = block.dataset.relText || (preset ? preset.text : '#f97316');

                        const pill = document.createElement('span');
                        pill.className = 'semantic-rel-pill';
                        pill.style.backgroundColor = bgCol;
                        pill.style.color = txtCol;
                        pill.style.border = `1px solid ${dotCol}`;
                        pill.title = 'Click to change or clear semantic relationship';
                        pill.innerHTML = `<span class="semantic-rel-pill-dot" style="background-color: ${dotCol};"></span><span>${currentRelation}</span>`;
                        pill.onclick = (e) => openSemanticMenuForBlock(block, pill, e);
                        semAnchor.appendChild(pill);
                    } else {
                        const dotBtn = document.createElement('button');
                        dotBtn.type = 'button';
                        dotBtn.className = 'semantic-dot-btn';
                        dotBtn.title = 'Add semantic relationship';
                        dotBtn.onclick = (e) => openSemanticMenuForBlock(block, dotBtn, e);
                        semAnchor.appendChild(dotBtn);

                        if (isHingeWordGuideActive) {
                            const hinge = detectClauseHingeSuggestion(text);
                            if (hinge) {
                                const sugBtn = document.createElement('button');
                                sugBtn.type = 'button';
                                sugBtn.className = 'hinge-suggest-pill';
                                sugBtn.title = `Hinge word "${hinge.matchedWord}" detected! Click to apply "${hinge.relation}" label (or click dot for more options)`;
                                sugBtn.innerHTML = `<i class="fa-solid fa-lightbulb text-[9px] text-amber-500"></i><span>"${escapeHtmlText(hinge.matchedWord)}" &rarr; ${hinge.relation}?</span>`;
                                sugBtn.onclick = (e) => {
                                    e.stopPropagation();
                                    activeSemanticBlock = block;
                                    applySemanticRelation(hinge.relation, hinge.dot, hinge.bg, hinge.text);
                                };
                                semAnchor.appendChild(sugBtn);
                            }
                        }
                    }
                    overlay.appendChild(semAnchor);

                    // 2. Render Right-Side Verse, Thayer's Verse Lookup & Note Controls
                    const topOffset = rect.top - wrapperRect.top;
                    const group = document.createElement('div');
                    group.className = 'flow-meta-group';
                    group.style.top = (topOffset + 6) + 'px';

                    const verseBadge = document.createElement('span');
                    verseBadge.className = 'verse-badge';
                    verseBadge.textContent = `v${block.dataset.verseNum}`;
                    const fullRefTitle = block.dataset.bookName
                        ? `${block.dataset.bookName} ${block.dataset.chapterNum || 1}:${block.dataset.verseNum} (Click to change verse #)`
                        : 'Click to change verse number';
                    verseBadge.title = fullRefTitle;
                    verseBadge.onclick = () => {
                        const newV = prompt('Enter verse number:', block.dataset.verseNum);
                        if (newV !== null && !isNaN(newV) && newV.trim() !== '') {
                            block.dataset.verseNum = parseInt(newV, 10);
                            verseBadge.textContent = `v${block.dataset.verseNum}`;
                            refreshDocumentBlockAttributes();
                            scheduleSaveActiveProjectData();
                            syncOverlayControls();
                        }
                    };
                    group.appendChild(verseBadge);



                    const hasNotes = block.dataset.exegeticalNotes && block.dataset.exegeticalNotes.trim().length > 0;
                    const noteBtn = document.createElement('button');
                    noteBtn.className = hasNotes ? 'note-drawer-btn has-notes' : 'note-drawer-btn';
                    noteBtn.title = 'Open Exegetical Clause Notes';
                    noteBtn.innerHTML = hasNotes ? '<i class="fa-solid fa-file-lines"></i>' : '<i class="fa-solid fa-pen"></i>';
                    noteBtn.onclick = () => openNoteDrawerForBlock(block);

                    group.appendChild(noteBtn);
                    overlay.appendChild(group);
                }
            });
        }

        let heldClauseHandle = null; // { block: HTMLElement, mode: 'indent' | 'parallel' }
        let heldHudAutoHideTimer = 0;

        function ensureDragFeedbackEls() {
            let hud = document.getElementById('lfDragIndentHud');
            if (!hud) {
                hud = document.createElement('div');
                hud.id = 'lfDragIndentHud';
                document.body.appendChild(hud);
            }
            let guideLine = document.getElementById('lfParallelAlignGuideLine');
            if (!guideLine) {
                guideLine = document.createElement('div');
                guideLine.id = 'lfParallelAlignGuideLine';
                document.body.appendChild(guideLine);
            }
            return { hud, guideLine };
        }

        function flashHeldFeedback(block, text, isParallel, alignPadPx = null, sourceTopY = null, isSnapped = false) {
            const { hud, guideLine } = ensureDragFeedbackEls();
            clearTimeout(heldHudAutoHideTimer);
            const bRect = block.getBoundingClientRect();
            hud.textContent = text;
            hud.classList.toggle('parallel-mode', Boolean(isParallel));
            hud.style.left = `${Math.max(12, Math.round(bRect.left + (alignPadPx || 0) + 10))}px`;
            hud.style.top = `${Math.max(10, Math.round(bRect.top - 30))}px`;
            hud.style.display = 'block';

            if (isParallel && alignPadPx !== null && alignPadPx > 0) {
                const alignX = Math.round(bRect.left + alignPadPx);
                const topY = sourceTopY !== null
                    ? Math.max(60, Math.round(sourceTopY - 3))
                    : Math.max(60, Math.round(bRect.top - 36));
                const bottomY = Math.round(bRect.bottom + 4);
                guideLine.classList.toggle('snapped', Boolean(isSnapped));
                guideLine.style.left = `${alignX}px`;
                guideLine.style.top = `${topY}px`;
                guideLine.style.height = `${Math.max(24, bottomY - topY)}px`;
                guideLine.style.display = 'block';
            } else {
                guideLine.style.display = 'none';
                guideLine.classList.remove('snapped');
            }

            heldHudAutoHideTimer = setTimeout(() => {
                hud.style.display = 'none';
                guideLine.style.display = 'none';
                guideLine.classList.remove('snapped');
            }, 1300);
        }

        function setHeldClauseHandle(block, mode) {
            if (!block || !editor || !editor.contains(block)) {
                clearHeldClauseHandle();
                return;
            }
            heldClauseHandle = { block, mode: mode === 'parallel' ? 'parallel' : 'indent' };
            syncOverlayControls();
        }

        function clearHeldClauseHandle() {
            if (!heldClauseHandle) return;
            heldClauseHandle = null;
            clearTimeout(heldHudAutoHideTimer);
            const hud = document.getElementById('lfDragIndentHud');
            const guideLine = document.getElementById('lfParallelAlignGuideLine');
            if (hud) hud.style.display = 'none';
            if (guideLine) {
                guideLine.style.display = 'none';
                guideLine.classList.remove('snapped');
            }
            syncOverlayControls();
        }

        // Compute magnetic parallel-list snap stops from sibling parallel columns + word starts on the 1–3 preceding lines
        function computeParallelSnapStops(block) {
            if (!block) return [];
            const bRect = block.getBoundingClientRect();
            const startMarginRem = parseFloat(block.style.marginLeft || '0') || 0;
            const minBasePad = (startMarginRem > 0 || block.classList.contains('attach-down')) ? 19 : 0;
            const minStopPad = minBasePad + 12;
            const rawStops = [];

            // 1. Existing sibling parallel-aligned columns within ±6 lines (highest priority)
            const checkSiblingParallel = (sib) => {
                if (!sib || sib.classList.contains('lex-chapter-banner')) return;
                if (!sib.classList.contains('parallel-align-custom') && !sib.classList.contains('parallel-indent')) return;
                const sRect = sib.getBoundingClientRect();
                const sPad = sib.classList.contains('parallel-align-custom')
                    ? (parseFloat(sib.style.getPropertyValue('--parallel-align-px') || '0') || 0)
                    : 80;
                if (sPad <= 0) return;
                const padPx = Math.round((sRect.left + sPad) - bRect.left);
                if (padPx >= minStopPad && padPx <= 540) {
                    rawStops.push({
                        padPx,
                        label: 'Parallel List',
                        kind: 'list',
                        priority: 3,
                        sourceTop: Math.min(sRect.top, bRect.top)
                    });
                }
            };
            let cur = block.previousElementSibling;
            for (let i = 0; i < 6 && cur; i++, cur = cur.previousElementSibling) {
                if (cur.classList.contains('lex-chapter-banner')) break;
                checkSiblingParallel(cur);
            }
            cur = block.nextElementSibling;
            for (let i = 0; i < 6 && cur; i++, cur = cur.nextElementSibling) {
                if (cur.classList.contains('lex-chapter-banner')) break;
                checkSiblingParallel(cur);
            }

            // 2. Exact word-start X coordinates on the preceding 1–3 lines
            cur = block.previousElementSibling;
            let scannedLines = 0;
            while (cur && scannedLines < 3) {
                if (cur.classList.contains('lex-chapter-banner')) break;
                const txt = (cur.textContent || '').trim();
                if (txt.length > 0) {
                    const linePriority = scannedLines === 0 ? 2 : 1;
                    const walker = document.createTreeWalker(cur, NodeFilter.SHOW_TEXT, null, false);
                    let tn;
                    const rng = document.createRange();
                    while ((tn = walker.nextNode())) {
                        const val = tn.nodeValue || '';
                        const wordRe = /[^\s\u00A0]+/g;
                        let m;
                        while ((m = wordRe.exec(val)) !== null) {
                            try {
                                rng.setStart(tn, m.index);
                                rng.setEnd(tn, Math.min(val.length, m.index + 1));
                                const wr = rng.getBoundingClientRect();
                                if (wr && wr.width > 0) {
                                    const padPx = Math.round(wr.left - bRect.left);
                                    if (padPx >= minStopPad && padPx <= 540) {
                                        const cleanW = m[0].replace(/^[^a-zA-Z0-9\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF]+|[^a-zA-Z0-9\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF]+$/g, '').slice(0, 16) || m[0].slice(0, 16);
                                        rawStops.push({
                                            padPx,
                                            label: `"${cleanW}"`,
                                            kind: 'word',
                                            priority: linePriority,
                                            sourceTop: wr.top
                                        });
                                    }
                                }
                            } catch (e) {}
                        }
                    }
                    scannedLines++;
                }
                cur = cur.previousElementSibling;
            }

            // Deduplicate stops within 6px (keep highest priority: sibling parallel list > line directly above > earlier lines)
            rawStops.sort((a, b) => a.padPx - b.padPx || b.priority - a.priority);
            const merged = [];
            for (let i = 0; i < rawStops.length; i++) {
                const st = rawStops[i];
                const prev = merged[merged.length - 1];
                if (prev && Math.abs(st.padPx - prev.padPx) <= 6) {
                    if (st.priority > prev.priority) merged[merged.length - 1] = st;
                } else {
                    merged.push(st);
                }
            }
            return merged;
        }

        function applyParallelOffsetToBlock(block, padPx) {
            const startMarginRem = parseFloat(block.style.marginLeft || '0') || 0;
            const defaultLinePadPx = (startMarginRem > 0 || block.classList.contains('attach-down')) ? 19 : 0;
            const minClearThreshold = defaultLinePadPx + 8;

            if (padPx >= minClearThreshold) {
                block.classList.add('parallel-indent', 'parallel-align-custom');
                block.dataset.parallelAlign = 'true';
                block.style.setProperty('--parallel-align-px', `${Math.round(padPx)}px`);
            } else {
                block.classList.remove('parallel-indent', 'parallel-align-custom');
                block.removeAttribute('data-parallel-align');
                block.style.removeProperty('--parallel-align-px');
            }
            if (startMarginRem > 0) {
                block.classList.add('has-indent');
            } else {
                block.classList.remove('has-indent');
            }
            block.dataset.edited = 'true';
        }

        function stepHeldHandleWithTab(isShiftTab) {
            if (!heldClauseHandle || !heldClauseHandle.block || !editor || !editor.contains(heldClauseHandle.block)) return false;
            const { block, mode } = heldClauseHandle;
            if (isTextFlowHidden) toggleTextFlowVisibility(true);

            const mainEl = document.querySelector('main');
            const savedScrollTop = mainEl ? mainEl.scrollTop : null;

            if (mode === 'indent') {
                const currentMargin = parseFloat(block.style.marginLeft || '0') || 0;
                const currentLevel = Math.round(currentMargin / 1.5);
                let nextLevel = currentLevel;
                let hudMsg = '';

                if (isShiftTab) {
                    if (currentLevel > 0) {
                        nextLevel = Math.max(0, currentLevel - 1);
                        block.style.marginLeft = nextLevel > 0 ? `${nextLevel * 1.5}rem` : '';
                        hudMsg = nextLevel === 0 ? 'Level 0 (Main Point) • Held (Tab / Drag)' : `Level ${nextLevel} • Held (Tab / Drag)`;
                    } else if (block.classList.contains('attach-down')) {
                        block.classList.remove('attach-down');
                        block.style.removeProperty('--attach-bottom');
                        hudMsg = 'Detached Attach Below • Held';
                    } else {
                        hudMsg = 'Level 0 (Main Point) • Held';
                    }
                } else {
                    nextLevel = Math.min(9, currentLevel + 1);
                    block.style.marginLeft = `${nextLevel * 1.5}rem`;
                    hudMsg = `Level ${nextLevel} • Held (Tab / Shift+Tab / Drag)`;
                }

                block.classList.toggle('has-indent', nextLevel > 0);
                block.dataset.edited = 'true';
                refreshLocalBlockAttributes(block);
                syncOverlayControls();
                if (mainEl && savedScrollTop !== null && Math.abs(mainEl.scrollTop - savedScrollTop) > 1) {
                    mainEl.scrollTop = savedScrollTop;
                }
                scheduleSaveActiveProjectData();
                flashHeldFeedback(block, hudMsg, false);
                return true;
            } else {
                // Parallel Snap Notch held: Tab hops forward through word/list snap stops; Shift+Tab hops backward
                const startMarginRem = parseFloat(block.style.marginLeft || '0') || 0;
                const defaultLinePadPx = (startMarginRem > 0 || block.classList.contains('attach-down')) ? 19 : 0;
                const curPadPx = block.classList.contains('parallel-align-custom')
                    ? (parseFloat(block.style.getPropertyValue('--parallel-align-px') || '0') || defaultLinePadPx)
                    : (block.classList.contains('parallel-indent') ? 80 : defaultLinePadPx);

                const stops = computeParallelSnapStops(block);
                let targetStop = null;
                let nextPadPx = curPadPx;

                if (!isShiftTab) {
                    targetStop = stops.find((st) => st.padPx > curPadPx + 4) || null;
                    if (targetStop) {
                        nextPadPx = targetStop.padPx;
                    } else {
                        nextPadPx = Math.min(540, Math.max(defaultLinePadPx + 36, curPadPx + 36));
                    }
                } else {
                    for (let i = stops.length - 1; i >= 0; i--) {
                        if (stops[i].padPx < curPadPx - 4) {
                            targetStop = stops[i];
                            break;
                        }
                    }
                    if (targetStop) {
                        nextPadPx = targetStop.padPx;
                    } else {
                        nextPadPx = 0;
                    }
                }

                applyParallelOffsetToBlock(block, nextPadPx);
                refreshLocalBlockAttributes(block);
                syncOverlayControls();
                if (mainEl && savedScrollTop !== null && Math.abs(mainEl.scrollTop - savedScrollTop) > 1) {
                    mainEl.scrollTop = savedScrollTop;
                }
                scheduleSaveActiveProjectData();

                if (nextPadPx >= defaultLinePadPx + 8) {
                    const msg = targetStop
                        ? (targetStop.kind === 'list' ? `∥ Snapped to Parallel List (+${nextPadPx}px)` : `∥ Snapped under ${targetStop.label} (+${nextPadPx}px)`)
                        : `∥ Parallel Align (+${nextPadPx}px)`;
                    flashHeldFeedback(block, msg, true, nextPadPx, targetStop ? targetStop.sourceTop : null, Boolean(targetStop));
                } else {
                    flashHeldFeedback(block, startMarginRem > 0 ? `Back to Level ${Math.round(startMarginRem / 1.5)} Line` : 'Parallel Align Cleared (0px)', false);
                }
                return true;
            }
        }

        // Capture-phase keyboard & outside-click listeners for Click-to-Hold clause handles
        window.addEventListener('keydown', (e) => {
            if (!heldClauseHandle || !heldClauseHandle.block) return;
            if (!editor || !editor.contains(heldClauseHandle.block)) {
                clearHeldClauseHandle();
                return;
            }
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopImmediatePropagation();
                clearHeldClauseHandle();
                return;
            }
            if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
                e.preventDefault();
                e.stopImmediatePropagation();
                stepHeldHandleWithTab(e.shiftKey);
            }
        }, true);

        window.addEventListener('mousedown', (e) => {
            if (!heldClauseHandle) return;
            const t = e.target;
            if (t && t.closest && t.closest('.clause-drag-handle, .clause-parallel-handle')) return;
            clearHeldClauseHandle();
        }, true);

        function startClauseHorizontalDrag(block, handleEl, downEvt, forcedMode = 'indent') {
            if (!block || !editor) return;
            if (isTextFlowHidden) toggleTextFlowVisibility(true);

            // Immediately hold this handle active on the clause (so clicking holds it for Tab or Drag!)
            heldClauseHandle = { block, mode: forcedMode === 'parallel' ? 'parallel' : 'indent' };
            overlay.querySelectorAll('.clause-drag-handle.is-held, .clause-parallel-handle.is-held').forEach((el) => {
                if (el !== handleEl) el.classList.remove('is-held');
            });
            handleEl.classList.add('is-held');

            const { hud, guideLine } = ensureDragFeedbackEls();
            clearTimeout(heldHudAutoHideTimer);

            const getEvtPoint = (ev) => {
                if (ev && ev.touches && ev.touches.length > 0) {
                    return { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
                }
                if (ev && ev.changedTouches && ev.changedTouches.length > 0) {
                    return { x: ev.changedTouches[0].clientX, y: ev.changedTouches[0].clientY };
                }
                return { x: ev ? ev.clientX : 0, y: ev ? ev.clientY : 0 };
            };
            const isTouchDrag = Boolean(downEvt && downEvt.touches);
            const startPt = getEvtPoint(downEvt);
            const startX = startPt.x;
            const startMarginRem = parseFloat(block.style.marginLeft || '0') || 0;
            const hadAttachDownAtStart = block.classList.contains('attach-down');
            const defaultLinePadPx = (startMarginRem > 0 || hadAttachDownAtStart) ? 19 : 0;
            const startPadPx = block.classList.contains('parallel-align-custom')
                ? (parseFloat(block.style.getPropertyValue('--parallel-align-px') || '0') || defaultLinePadPx)
                : (block.classList.contains('parallel-indent') ? 80 : defaultLinePadPx);
            const STEP_PX = 24; // 1.5rem at 16px root font-size
            const SNAP_THRESHOLD_PX = 10;
            const mainEl = document.querySelector('main');
            const savedScrollTop = mainEl ? mainEl.scrollTop : null;

            const parallelStops = forcedMode === 'parallel' ? computeParallelSnapStops(block) : [];

            let lastAppliedLevel = Math.round(startMarginRem / 1.5);
            let lastAppliedPad = startPadPx;
            let didMove = false;

            handleEl.classList.add('dragging');
            document.body.style.cursor = forcedMode === 'parallel' ? 'col-resize' : 'ew-resize';
            document.body.style.userSelect = 'none';

            const updateHud = (clientX, clientY, text, isParallel) => {
                hud.textContent = text;
                hud.classList.toggle('parallel-mode', Boolean(isParallel));
                hud.style.left = `${Math.round(clientX + 14)}px`;
                hud.style.top = `${Math.round(clientY - 30)}px`;
                hud.style.display = 'block';
            };

            const showAlignmentHairline = (padPx, sourceTopY = null, isSnapped = false) => {
                const bRect = block.getBoundingClientRect();
                const alignX = Math.round(bRect.left + padPx);
                const prevEl = block.previousElementSibling;
                const topY = sourceTopY !== null
                    ? Math.max(60, Math.round(sourceTopY - 3))
                    : (prevEl && !prevEl.classList.contains('lex-chapter-banner')
                        ? Math.max(60, Math.round(prevEl.getBoundingClientRect().top - 4))
                        : Math.max(60, Math.round(bRect.top - 42)));
                const bottomY = Math.round(bRect.bottom + 4);
                guideLine.classList.toggle('snapped', Boolean(isSnapped));
                guideLine.style.left = `${alignX}px`;
                guideLine.style.top = `${topY}px`;
                guideLine.style.height = `${Math.max(24, bottomY - topY)}px`;
                guideLine.style.display = 'block';
            };

            const onMove = (moveEvt) => {
                if (isTouchDrag && moveEvt.cancelable) moveEvt.preventDefault();
                const pt = getEvtPoint(moveEvt);
                const dx = pt.x - startX;
                if (Math.abs(dx) > 3) didMove = true;
                if (!didMove) return;

                if (forcedMode === 'parallel') {
                    // MAGNETIC PARALLEL LIST SNAP: Keep subordinate line 100% intact and snap ONLY text offset to words/lists above!
                    const minClearThreshold = defaultLinePadPx + 8;
                    const rawPadPx = Math.max(0, Math.min(540, Math.round(startPadPx + dx)));

                    let snappedStop = null;
                    if (!moveEvt.altKey && rawPadPx >= minClearThreshold && parallelStops.length > 0) {
                        let bestDist = SNAP_THRESHOLD_PX + 1;
                        for (let i = 0; i < parallelStops.length; i++) {
                            const dist = Math.abs(parallelStops[i].padPx - rawPadPx);
                            if (dist < bestDist) {
                                bestDist = dist;
                                snappedStop = parallelStops[i];
                            }
                        }
                    }

                    const nextPadPx = snappedStop ? snappedStop.padPx : rawPadPx;

                    if (nextPadPx !== lastAppliedPad) {
                        lastAppliedPad = nextPadPx;
                        applyParallelOffsetToBlock(block, nextPadPx);
                        const bRect = block.getBoundingClientRect();
                        const wRect = document.getElementById('editorWrapper').getBoundingClientRect();
                        const hasSubPad = (parseFloat(block.style.marginLeft || '0') > 0) || block.classList.contains('attach-down');
                        const isBelowTouch = handleEl.dataset && handleEl.dataset.touchBelowClause === 'true';
                        const hLeft = isBelowTouch
                            ? Math.max(0, Math.round((bRect.left - wRect.left) + (nextPadPx >= minClearThreshold ? nextPadPx : (hasSubPad ? 18 : 2))))
                            : (nextPadPx >= minClearThreshold
                                ? Math.round((bRect.left - wRect.left) + nextPadPx - 14)
                                : (hasSubPad
                                    ? Math.round((bRect.left - wRect.left) + 6)
                                    : Math.max(-36, Math.round((bRect.left - wRect.left) - 34))));
                        handleEl.style.left = `${hLeft}px`;
                    }

                    if (nextPadPx >= minClearThreshold) {
                        showAlignmentHairline(nextPadPx, snappedStop ? snappedStop.sourceTop : null, Boolean(snappedStop));
                        const hudText = snappedStop
                            ? (snappedStop.kind === 'list' ? `∥ Snapped to Parallel List (+${nextPadPx}px)` : `∥ Snapped under ${snappedStop.label} (+${nextPadPx}px)`)
                            : `∥ Parallel Align (+${nextPadPx}px)`;
                        updateHud(pt.x, pt.y, hudText, true);
                    } else {
                        guideLine.style.display = 'none';
                        guideLine.classList.remove('snapped');
                        updateHud(pt.x, pt.y, lastAppliedLevel > 0 ? `Back to Level ${lastAppliedLevel} Line` : 'Flush Left (0px)', false);
                    }
                } else {
                    guideLine.style.display = 'none';
                    guideLine.classList.remove('snapped');
                    // SUBORDINATE INDENT / OUTDENT ONLY: Never touches parallel list alignment!
                    const deltaLevels = Math.round(dx / STEP_PX);
                    const baseLevel = Math.round(startMarginRem / 1.5);
                    const rawTargetLevel = baseLevel + deltaLevels;
                    const nextLevel = Math.max(0, Math.min(9, rawTargetLevel));

                    const shouldDetachAttachDown =
                        block.classList.contains('attach-down') &&
                        (rawTargetLevel < 0 || (baseLevel === 0 && dx <= -14));

                    if (shouldDetachAttachDown) {
                        block.classList.remove('attach-down');
                        block.style.removeProperty('--attach-bottom');
                        block.style.marginLeft = '';
                        block.classList.remove('has-indent');
                        block.dataset.edited = 'true';
                        lastAppliedLevel = 0;
                        const bRect = block.getBoundingClientRect();
                        const wRect = document.getElementById('editorWrapper').getBoundingClientRect();
                        handleEl.style.left = `${Math.round((bRect.left - wRect.left) - 22)}px`;
                        updateHud(pt.x, pt.y, 'Level 0 (Detached Attach Below)', false);
                        return;
                    }

                    if (nextLevel !== lastAppliedLevel) {
                        lastAppliedLevel = nextLevel;
                        block.style.marginLeft = nextLevel > 0 ? `${nextLevel * 1.5}rem` : '';
                        block.classList.toggle('has-indent', nextLevel > 0);
                        block.dataset.edited = 'true';
                        const bRect = block.getBoundingClientRect();
                        const wRect = document.getElementById('editorWrapper').getBoundingClientRect();
                        handleEl.style.left = `${Math.round((bRect.left - wRect.left) - 22)}px`;
                    }
                    const attachHint = block.classList.contains('attach-down')
                        ? (nextLevel === 0 ? ' (Drag further left to detach ↓)' : ' (↓ Attached Below)')
                        : '';
                    updateHud(
                        pt.x,
                        pt.y,
                        nextLevel === 0 ? `Level 0 (Main Point)${attachHint}` : `Level ${nextLevel}${attachHint}`,
                        false
                    );
                }
            };

            const onUp = () => {
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
                window.removeEventListener('touchmove', onMove, { passive: false });
                window.removeEventListener('touchend', onUp);
                window.removeEventListener('touchcancel', onUp);
                handleEl.classList.remove('dragging');
                document.body.style.cursor = '';
                document.body.style.userSelect = '';
                hud.style.display = 'none';
                guideLine.style.display = 'none';
                guideLine.classList.remove('snapped');

                if (didMove) {
                    refreshLocalBlockAttributes(block);
                    syncOverlayControls();
                    if (mainEl && savedScrollTop !== null && Math.abs(mainEl.scrollTop - savedScrollTop) > 1) {
                        mainEl.scrollTop = savedScrollTop;
                    }
                    scheduleSaveActiveProjectData();
                } else if (isTouchDrag && forcedMode === 'parallel') {
                    // Single tap on green parallel dot on touch devices: cycle to next parallel snap column!
                    stepHeldHandleWithTab(false);
                } else {
                    // Single click without drag: keep handle held in place and hint Tab / Drag!
                    syncOverlayControls();
                    const holdHint = forcedMode === 'parallel'
                        ? '∥ Parallel Notch Held — Drag or press Tab / Shift+Tab to snap (Esc to release)'
                        : '⋮⋮ Clause Handle Held — Drag or press Tab / Shift+Tab to indent (Esc to release)';
                    flashHeldFeedback(block, holdHint, forcedMode === 'parallel');
                }
            };

            if (isTouchDrag) {
                window.addEventListener('touchmove', onMove, { passive: false });
                window.addEventListener('touchend', onUp);
                window.addEventListener('touchcancel', onUp);
            } else {
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
            }
        }

        /* =========================================================================
           SUBORDINATE CLAUSE & SIBLINGS HOVER FOCUS MODE (WITH LOCK / UNLOCK)
           ========================================================================= */
        let isSubordinateHoverFocusEnabled = false;
        let isSubordinateFocusLocked = false;
        let currentSubFocusAnchorBlock = null;
        let lastHoveredSubordinateCandidateBlock = null;
        let activeSubFocusTouchedNodes = [];
        let currentSubFocusGroupSet = null;
        let subFocusClearTimer = null;

        function getBlockIndentLevel(block) {
            if (!block || block.classList.contains('lex-chapter-banner')) return 0;
            const ml = block.style ? block.style.marginLeft : '';
            if (ml) {
                const val = parseFloat(ml);
                if (val >= 0.5) return Math.max(1, Math.round(val / 1.5));
            }
            if (block.classList.contains('parallel-indent') || block.classList.contains('parallel-align-custom') || block.dataset.parallelAlign === 'true') {
                const padPx = parseFloat(block.style.getPropertyValue('--parallel-align-px') || '0') || 80;
                return Math.max(1, Math.round(padPx / 24));
            }
            return 0;
        }

        // O(1) sibling pointer walk — never copies editor.children (32,291 nodes)!
        function computeSubordinateSiblingGroup(targetBlock) {
            if (!editor || !targetBlock || targetBlock.classList.contains('lex-chapter-banner')) return null;
            const targetLevel = getBlockIndentLevel(targetBlock);
            if (targetLevel <= 0) return null;

            const upSiblings = [];
            let parentBlock = null;
            let curr = targetBlock.previousElementSibling;
            let guard = 0;
            while (curr && guard < 80) {
                guard++;
                if (curr.classList.contains('lex-chapter-banner')) break;
                const prevLevel = getBlockIndentLevel(curr);
                if (prevLevel >= targetLevel) {
                    upSiblings.push(curr);
                    curr = curr.previousElementSibling;
                } else {
                    parentBlock = curr;
                    break;
                }
            }
            upSiblings.reverse();

            const downSiblings = [];
            curr = targetBlock.nextElementSibling;
            guard = 0;
            while (curr && guard < 80) {
                guard++;
                if (curr.classList.contains('lex-chapter-banner')) break;
                const nextLevel = getBlockIndentLevel(curr);
                if (nextLevel >= targetLevel) {
                    downSiblings.push(curr);
                    curr = curr.nextElementSibling;
                } else {
                    break;
                }
            }

            const siblingBlocks = [...upSiblings, targetBlock, ...downSiblings];
            return {
                siblingBlocks,
                parentBlock,
                targetLevel
            };
        }

        function positionFloatingSubFocusPill(anchorBlock) {
            const pill = document.getElementById('floatingSubFocusLockPill');
            const btn = document.getElementById('floatingSubFocusLockBtn');
            const icon = document.getElementById('floatingSubFocusLockIcon');
            const txt = document.getElementById('floatingSubFocusLockText');
            if (!pill || !anchorBlock) return;

            const rect = anchorBlock.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) {
                pill.classList.add('hidden');
                return;
            }

            pill.classList.remove('hidden');
            const topPx = Math.max(64, Math.min(window.innerHeight - 44, rect.top + 2));
            const leftPx = Math.max(16, Math.min(window.innerWidth - 155, rect.right - 135));
            pill.style.top = `${topPx}px`;
            pill.style.left = `${leftPx}px`;

            if (isSubordinateFocusLocked) {
                if (btn) btn.className = 'px-3 py-1 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold shadow-lg border border-white/60 flex items-center space-x-1.5 transition cursor-pointer';
                if (icon) icon.className = 'fa-solid fa-lock-open text-[10px]';
                if (txt) txt.textContent = 'Unlock Focus';
            } else {
                if (btn) btn.className = 'px-3 py-1 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-lg border border-white/60 flex items-center space-x-1.5 transition cursor-pointer';
                if (icon) icon.className = 'fa-solid fa-thumbtack text-[10px]';
                if (txt) txt.textContent = 'Lock Focus';
            }
        }

        function applySubordinateSiblingFocusForBlock(block) {
            if (!editor) return;
            if (subFocusClearTimer) {
                clearTimeout(subFocusClearTimer);
                subFocusClearTimer = null;
            }
            const group = computeSubordinateSiblingGroup(block);
            if (!group || group.siblingBlocks.length === 0) {
                if (!isSubordinateFocusLocked) {
                    clearSubordinateFocusClasses();
                }
                return;
            }

            // Clear only previously touched nodes (~30 elements max instead of 32,291!)
            if (activeSubFocusTouchedNodes.length > 0) {
                for (let i = 0; i < activeSubFocusTouchedNodes.length; i++) {
                    activeSubFocusTouchedNodes[i].classList.remove('sub-sibling-focused', 'sub-parent-context', 'sub-local-dimmed');
                }
                activeSubFocusTouchedNodes = [];
            }

            currentSubFocusAnchorBlock = block;
            lastHoveredSubordinateCandidateBlock = block;
            const focusedSet = new Set(group.siblingBlocks);
            currentSubFocusGroupSet = focusedSet;

            for (let i = 0; i < group.siblingBlocks.length; i++) {
                const sb = group.siblingBlocks[i];
                sb.classList.add('sub-sibling-focused');
                activeSubFocusTouchedNodes.push(sb);
            }

            if (group.parentBlock) {
                group.parentBlock.classList.add('sub-parent-context');
                activeSubFocusTouchedNodes.push(group.parentBlock);
            }

            // Dim only nearby blocks in the surrounding viewport (~45 blocks up & down) for instant 0ms style update!
            const firstFocused = group.siblingBlocks[0];
            const lastFocused = group.siblingBlocks[group.siblingBlocks.length - 1];

            let walkUp = firstFocused.previousElementSibling;
            let countUp = 0;
            while (walkUp && countUp < 45) {
                countUp++;
                if (walkUp !== group.parentBlock && !focusedSet.has(walkUp)) {
                    walkUp.classList.add('sub-local-dimmed');
                    activeSubFocusTouchedNodes.push(walkUp);
                }
                walkUp = walkUp.previousElementSibling;
            }

            let walkDown = lastFocused.nextElementSibling;
            let countDown = 0;
            while (walkDown && countDown < 45) {
                countDown++;
                if (walkDown !== group.parentBlock && !focusedSet.has(walkDown)) {
                    walkDown.classList.add('sub-local-dimmed');
                    activeSubFocusTouchedNodes.push(walkDown);
                }
                walkDown = walkDown.nextElementSibling;
            }

            positionFloatingSubFocusPill(block);
            updateSubordinateFocusBannerUI(true);
        }

        function clearSubordinateFocusClasses() {
            if (subFocusClearTimer) {
                clearTimeout(subFocusClearTimer);
                subFocusClearTimer = null;
            }
            const pill = document.getElementById('floatingSubFocusLockPill');
            if (pill && !isSubordinateFocusLocked) pill.classList.add('hidden');

            if (!currentSubFocusAnchorBlock && activeSubFocusTouchedNodes.length === 0) return;
            for (let i = 0; i < activeSubFocusTouchedNodes.length; i++) {
                activeSubFocusTouchedNodes[i].classList.remove('sub-sibling-focused', 'sub-parent-context', 'sub-local-dimmed');
            }
            activeSubFocusTouchedNodes = [];
            currentSubFocusAnchorBlock = null;
            currentSubFocusGroupSet = null;
            updateSubordinateFocusBannerUI(false);
        }

        function updateSubordinateFocusBannerUI(isActive) {
            const banner = document.getElementById('focusBanner');
            const bannerText = document.getElementById('subFocusBannerText');
            const lockBtnIcon = document.getElementById('subFocusLockBtnIcon');
            const lockBtnLabel = document.getElementById('subFocusLockBtnLabel');
            const lockBtn = document.getElementById('subFocusLockToggleBtn');

            const tbLockBtn = document.getElementById('toolbarLockSubClauseBtn');
            const tbLockIcon = document.getElementById('toolbarLockSubClauseIcon');
            const tbLockLabel = document.getElementById('toolbarLockSubClauseLabel');

            if (isSubordinateFocusLocked) {
                if (tbLockBtn) tbLockBtn.className = 'glass-control px-2.5 py-1.5 bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-400 font-bold flex items-center space-x-1.5 cursor-pointer';
                if (tbLockIcon) tbLockIcon.className = 'fa-solid fa-lock-open text-[11px] text-amber-600';
                if (tbLockLabel) tbLockLabel.textContent = 'Unlock Clause';
            } else {
                if (tbLockBtn) tbLockBtn.className = 'glass-control px-2.5 py-1.5 text-indigo-600 dark:text-indigo-300 font-bold flex items-center space-x-1.5 cursor-pointer';
                if (tbLockIcon) tbLockIcon.className = 'fa-solid fa-thumbtack text-[11px]';
                if (tbLockLabel) tbLockLabel.textContent = 'Lock Clause';
            }

            if (!banner) return;

            if (!isActive && !isSubordinateFocusLocked) {
                if (!banner.classList.contains('hidden')) banner.classList.add('hidden');
                return;
            }
            if (banner.classList.contains('hidden')) banner.classList.remove('hidden');
            if (isSubordinateFocusLocked) {
                if (bannerText) {
                    bannerText.innerHTML = '<strong>Subordinate Focus Locked</strong> &bull; Studying this subordinate clause group in isolation (Click <strong>Unlock Focus</strong>, <strong>Double-Click</strong> clause, or press <strong>Esc</strong> to exit)';
                }
                if (lockBtnIcon) lockBtnIcon.className = 'fa-solid fa-lock-open text-[10px]';
                if (lockBtnLabel) lockBtnLabel.textContent = 'Unlock Focus';
                if (lockBtn) lockBtn.className = 'px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg transition shadow-sm flex items-center space-x-1.5 cursor-pointer';
            } else {
                if (bannerText) {
                    bannerText.innerHTML = '<strong>Subordinate Clause Focus</strong> &bull; Click the floating <strong>Lock Focus</strong> pill (or hold <strong>Shift/Cmd</strong>, <strong>Double-Click</strong>, or <strong>Alt+Click</strong> clause) to lock';
                }
                if (lockBtnIcon) lockBtnIcon.className = 'fa-solid fa-thumbtack text-[10px]';
                if (lockBtnLabel) lockBtnLabel.textContent = 'Lock Focus';
                if (lockBtn) lockBtn.className = 'px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition shadow-sm flex items-center space-x-1.5 cursor-pointer';
            }
        }

        function handleSubordinateClauseHoverMove(e) {
            if (!editor) return;

            // Track which indented clause the mouse is over even if hover-mode is Off, so clicking "Lock Clause" or Shift-hover knows which clause you're on
            let node = e.target;
            while (node && node.parentNode !== editor && node !== editor) {
                node = node.parentNode;
            }
            if (node && node !== editor && !node.classList.contains('lex-chapter-banner') && getBlockIndentLevel(node) > 0) {
                lastHoveredSubordinateCandidateBlock = node;
            }

            if (!isSubordinateHoverFocusEnabled || isSubordinateFocusLocked) return;

            // If user holds Shift or Cmd/Ctrl while a subordinate clause is focused, freeze the subordinate focus so they can move the mouse anywhere to click Lock Focus!
            if (isWordHoverFrozen(e) && currentSubFocusAnchorBlock) return;

            if (!node || node === editor || node.classList.contains('lex-chapter-banner')) {
                if (currentSubFocusAnchorBlock && !subFocusClearTimer) {
                    subFocusClearTimer = setTimeout(() => {
                        if (!isSubordinateFocusLocked) clearSubordinateFocusClasses();
                    }, 320);
                }
                return;
            }
            if (node === currentSubFocusAnchorBlock) {
                if (subFocusClearTimer) {
                    clearTimeout(subFocusClearTimer);
                    subFocusClearTimer = null;
                }
                return;
            }
            const level = getBlockIndentLevel(node);
            if (level > 0) {
                if (subFocusClearTimer) {
                    clearTimeout(subFocusClearTimer);
                    subFocusClearTimer = null;
                }
                if (currentSubFocusGroupSet && currentSubFocusGroupSet.has(node) && currentSubFocusAnchorBlock && getBlockIndentLevel(currentSubFocusAnchorBlock) === level) {
                    currentSubFocusAnchorBlock = node;
                    positionFloatingSubFocusPill(node);
                    return;
                }
                applySubordinateSiblingFocusForBlock(node);
            } else if (currentSubFocusAnchorBlock && !subFocusClearTimer) {
                // Brief 320ms grace period so moving mouse toward the floating "Lock Focus" pill or banner doesn't immediately drop focus!
                subFocusClearTimer = setTimeout(() => {
                    if (!isSubordinateFocusLocked) clearSubordinateFocusClasses();
                }, 320);
            }
        }

        function toggleLockSubordinateFocus(explicitBlock = null) {
            if (isSubordinateFocusLocked) {
                isSubordinateFocusLocked = false;
                clearSubordinateFocusClasses();
                return;
            }
            // Find target indented subordinate block (from explicitBlock, active hover, cursor selection, right-clicked block, or last hovered indented block)
            let targetBlk = explicitBlock || currentSubFocusAnchorBlock || getActiveClauseBlock() || rightClickedBlock || lastSelectedBlock || lastHoveredSubordinateCandidateBlock;
            if (!targetBlk || getBlockIndentLevel(targetBlk) <= 0) {
                // If the cursor's current block isn't indented, check if lastHoveredSubordinateCandidateBlock is indented
                if (lastHoveredSubordinateCandidateBlock && getBlockIndentLevel(lastHoveredSubordinateCandidateBlock) > 0) {
                    targetBlk = lastHoveredSubordinateCandidateBlock;
                }
            }
            if (targetBlk && getBlockIndentLevel(targetBlk) > 0) {
                isSubordinateFocusLocked = true;
                applySubordinateSiblingFocusForBlock(targetBlk);
            } else {
                // Let the user know how to pick a subordinate clause to lock
                const banner = document.getElementById('focusBanner');
                const bannerText = document.getElementById('subFocusBannerText');
                if (banner && bannerText) {
                    banner.classList.remove('hidden');
                    bannerText.innerHTML = '<strong>Tip:</strong> First indent a subordinate clause (with <strong>Indent &rarr;</strong> or <strong>Tab</strong>) and click inside it (or <strong>Double-Click</strong> / <strong>Alt+Click</strong> any indented clause) to lock focus on it!';
                    setTimeout(() => {
                        if (!isSubordinateFocusLocked && !currentSubFocusAnchorBlock) banner.classList.add('hidden');
                    }, 4500);
                }
            }
        }

        function ctxLockSubordinateFocus() {
            hideContextMenu();
            if (rightClickedBlock && getBlockIndentLevel(rightClickedBlock) > 0) {
                if (isSubordinateFocusLocked && currentSubFocusAnchorBlock === rightClickedBlock) {
                    unlockAndClearSubordinateFocus();
                } else {
                    isSubordinateFocusLocked = false;
                    toggleLockSubordinateFocus(rightClickedBlock);
                }
            } else {
                toggleLockSubordinateFocus();
            }
        }

        function unlockAndClearSubordinateFocus() {
            isSubordinateFocusLocked = false;
            clearSubordinateFocusClasses();
        }

        function syncSubordinateHoverUI() {
            const badge = document.getElementById('subFocusModeBadge');
            if (badge) {
                badge.textContent = isSubordinateHoverFocusEnabled ? 'On' : 'Off';
                badge.className = isSubordinateHoverFocusEnabled
                    ? 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                    : 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-gray-400';
            }
            const tbLabel = document.getElementById('toolbarSubHoverLabel');
            const tbBtn = document.getElementById('toolbarSubHoverToggleBtn');
            if (tbLabel) {
                tbLabel.textContent = isSubordinateHoverFocusEnabled ? 'Sub-Hover: On' : 'Sub-Hover: Off';
            }
            if (tbBtn) {
                tbBtn.className = isSubordinateHoverFocusEnabled
                    ? 'glass-control px-2.5 py-1.5 text-indigo-700 dark:text-indigo-300 border-indigo-400 font-bold flex items-center space-x-1.5 cursor-pointer'
                    : 'glass-control px-2.5 py-1.5 text-gray-600 dark:text-gray-300 font-semibold flex items-center space-x-1.5 cursor-pointer';
            }
            updateSettingsModalBadges();
        }

        function toggleSubordinateHoverFocusMode() {
            isSubordinateHoverFocusEnabled = !isSubordinateHoverFocusEnabled;
            try { localStorage.setItem('lexflow_sub_focus_v2', String(isSubordinateHoverFocusEnabled)); } catch (e) {}
            syncSubordinateHoverUI();
            if (!isSubordinateHoverFocusEnabled && !isSubordinateFocusLocked) {
                clearSubordinateFocusClasses();
            }
            saveUniversalProfileState();
        }

        function toggleFocusMode() {
            toggleSubordinateHoverFocusMode();
        }

        function scheduleWordCountUpdate() {
            if (wordCountDebounceTimer) clearTimeout(wordCountDebounceTimer);
            wordCountDebounceTimer = setTimeout(updateWordCount, 350);
        }

        function updateWordCount() {
            if (!editor || !wordCountDisplay) return;
            const text = editor.textContent || '';
            const words = text.trim() ? text.trim().split(/\s+/).length : 0;
            wordCountDisplay.textContent = `${words.toLocaleString()} words`;
        }

        function toggleAttachDown() {
            const block = getActiveClauseBlock();
            if (block) {
                if (isTextFlowHidden) toggleTextFlowVisibility(true);
                block.classList.toggle('attach-down');
                block.dataset.edited = 'true';
                refreshLocalBlockAttributes(block);
                syncOverlayControls();
                scheduleSaveActiveProjectData();
            }
        }

        function clearTextFlow() {
            if (confirm('Reset your thought flow formatting and restore the clean full text?')) {
                projectModifiedChapters[currentCorpusType] = {};
                loadScriptureIntoWorkspace(currentCorpusType, { silent: true });
                scheduleSaveActiveProjectData();
            }
        }

        function getDeletedProjectsMap() {
            try {
                const raw = localStorage.getItem('lexflow_deleted_projects_v1');
                const parsed = raw ? JSON.parse(raw) : {};
                return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
            } catch (e) {
                return {};
            }
        }
        function saveDeletedProjectsMap(map) {
            try {
                localStorage.setItem('lexflow_deleted_projects_v1', JSON.stringify(map || {}));
            } catch (e) {}
        }
        function getCatalogUpdatedAtMap() {
            try {
                const raw = localStorage.getItem('lexflow_catalog_updated_at_v1');
                const parsed = raw ? JSON.parse(raw) : {};
                return (parsed && typeof parsed === 'object') ? parsed : {};
            } catch (e) {
                return {};
            }
        }
        function saveCatalogUpdatedAtMap(map) {
            try {
                localStorage.setItem('lexflow_catalog_updated_at_v1', JSON.stringify(map || {}));
            } catch (e) {}
        }
        function getProjectsCatalog() {
            let parsed = {};
            try {
                parsed = JSON.parse(localStorage.getItem('lexflow_catalog') || localStorage.getItem('scriptureGram_catalog') || '{}') || {};
            } catch (e) {
                parsed = {};
            }
            if (!parsed['lexflow_default']) {
                parsed = Object.assign({ 'lexflow_default': 'Default Scratchpad' }, parsed);
            }
            return parsed;
        }
        function populateProjectsMenu() {
            const catalog = getProjectsCatalog();
            try { localStorage.setItem('lexflow_catalog', JSON.stringify(catalog)); } catch (e) {}
            const keys = Object.keys(catalog);
            if (projectSelect) {
                projectSelect.innerHTML = '';
                keys.forEach(key => {
                    const opt = document.createElement('option');
                    opt.value = key;
                    opt.textContent = catalog[key];
                    projectSelect.appendChild(opt);
                });
                if (catalog[currentProjectKey]) {
                    projectSelect.value = currentProjectKey;
                } else {
                    currentProjectKey = 'lexflow_default';
                    projectSelect.value = 'lexflow_default';
                }
            }
            const settingsSel = document.getElementById('settingsProjectSelect');
            if (settingsSel) {
                settingsSel.innerHTML = '';
                keys.forEach(key => {
                    const opt = document.createElement('option');
                    opt.value = key;
                    opt.textContent = catalog[key];
                    settingsSel.appendChild(opt);
                });
                settingsSel.value = currentProjectKey;
            }
            const countBadge = document.getElementById('settingsProjectsCountBadge');
            if (countBadge) {
                countBadge.textContent = `${keys.length} project${keys.length === 1 ? '' : 's'} saved`;
            }
        }
        function switchProjectFromSettings(projKey) {
            if (!projKey) return;
            currentProjectKey = projKey;
            if (projectSelect) projectSelect.value = projKey;
            try { localStorage.setItem('lexflow_activeProjectKey', currentProjectKey); } catch (e) {}
            loadSelectedProject();
            showSettingsSyncStatus(`Switched active project to "${getProjectsCatalog()[projKey] || projKey}".`);
        }

        function scheduleSaveActiveProjectData() {
            if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
            saveDebounceTimer = setTimeout(saveActiveProjectData, 280);
        }

        let currentAppBorderColor = '#3b82f6';
        let lastExplicitUserChangeAt = Number(localStorage.getItem('lexflow_last_user_change_at') || 0);
        function markExplicitUserModification() {
            lastExplicitUserChangeAt = Date.now();
            try { localStorage.setItem('lexflow_last_user_change_at', String(lastExplicitUserChangeAt)); } catch (e) {}
        }

        function readWindowNameProfileBackup() {
            try {
                if (window.name && window.name.startsWith('LEXFLOW_STATE_V1:')) {
                    return JSON.parse(window.name.slice('LEXFLOW_STATE_V1:'.length));
                }
            } catch (e) {}
            return null;
        }

        function writeWindowNameProfileBackup(bundle) {
            try {
                window.name = 'LEXFLOW_STATE_V1:' + JSON.stringify(bundle);
            } catch (e) {}
        }

        let hasHydratedActiveProject = false;

        function parseProjectDataSafely(raw) {
            if (!raw) return null;
            let cur = raw;
            for (let depth = 0; depth < 3; depth++) {
                if (typeof cur === 'string') {
                    const trimmed = cur.trim();
                    if (!trimmed) return null;
                    try {
                        cur = JSON.parse(trimmed);
                    } catch (e) {
                        return { textFlowHTML: trimmed, passageRef: '' };
                    }
                } else {
                    break;
                }
            }
            return (cur && typeof cur === 'object' && !Array.isArray(cur)) ? cur : null;
        }

        function stripEmptyHtmlText(htmlStr) {
            if (!htmlStr) return '';
            return String(htmlStr)
                .replace(/<[^>]*>/g, ' ')
                .replace(/&nbsp;/gi, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function countProjectModifiedChapters(pObj) {
            if (!pObj || typeof pObj !== 'object') return 0;
            const mc = pObj.modifiedChapters || {};
            let count = 0;
            ['emtv', 'srgnt'].forEach(cType => {
                const cmap = mc[cType];
                if (cmap && typeof cmap === 'object') {
                    Object.keys(cmap).forEach(k => {
                        if (cmap[k] && String(cmap[k]).trim().length > 0) count++;
                    });
                }
            });
            return count;
        }

        function scoreProjectDataRichness(pObj) {
            const parsed = parseProjectDataSafely(pObj);
            if (!parsed) return 0;
            let score = 0;
            const chapCount = countProjectModifiedChapters(parsed);
            if (chapCount > 0) score += chapCount * 100;
            const refStr = parsed.passageRef ? String(parsed.passageRef).trim() : '';
            if (refStr) {
                const pr = (typeof parseScriptureReference === 'function') ? parseScriptureReference(refStr) : null;
                if (pr) {
                    score += (pr.bookNum === 1 && pr.chapter === 1) ? 5 : 35;
                } else {
                    score += 3;
                }
            }
            if (stripEmptyHtmlText(parsed.textFlowHTML).length > 0) score += 25;
            if (stripEmptyHtmlText(parsed.masterNotesHTML).length > 0) score += 10;
            return score;
        }

        function projectHasMeaningfulContent(pObj) {
            return scoreProjectDataRichness(pObj) > 0;
        }

        function getEffectiveActivePassageRefStr() {
            const inp = document.getElementById('passageRefInput');
            const typed = inp ? inp.value.trim() : '';
            if (typed) return typed;
            // If user navigated via Quick Jump or scrolling (leaving the input blank), infer from visible verse or modified chapters!
            if (typeof findTopVisibleVerseBlock === 'function') {
                const topBlk = findTopVisibleVerseBlock();
                if (topBlk && topBlk.dataset && topBlk.dataset.bookNum && topBlk.dataset.chapterNum) {
                    const bNum = parseInt(topBlk.dataset.bookNum, 10);
                    const cNum = parseInt(topBlk.dataset.chapterNum, 10);
                    const vNum = parseInt(topBlk.dataset.verseNum || '1', 10) || 1;
                    const bObj = bibleBooksList[bNum - 1];
                    if (bObj && !(bNum === 1 && cNum === 1 && vNum === 1)) {
                        return `${bObj.name} ${cNum}:${vNum}`;
                    }
                }
            }
            if (projectModifiedChapters) {
                for (const cType of [currentCorpusType, 'emtv', 'srgnt']) {
                    const cmap = projectModifiedChapters[cType];
                    if (cmap && typeof cmap === 'object') {
                        const keys = Object.keys(cmap).filter(k => cmap[k] && String(cmap[k]).trim().length > 0);
                        const chosen = keys.find(k => k !== '1_1') || keys[0];
                        if (chosen) {
                            const [bStr, cStr] = chosen.split('_');
                            const bObj = bibleBooksList[parseInt(bStr, 10) - 1];
                            if (bObj && cStr) return `${bObj.name} ${cStr}:1`;
                        }
                    }
                }
            }
            return '';
        }

        async function fetchSingleProjectFromCloudSql(projKey) {
            if (!projKey || !currentSignedInAccount || !currentSignedInAccount.accountId) return null;
            const acctId = currentSignedInAccount.accountId;
            let remoteBundle = null;
            try {
                const sbClient = (typeof getLexFlowSupabaseClient === 'function') ? getLexFlowSupabaseClient() : null;
                if (sbClient) {
                    const { data: rows, error: selErr } = await sbClient
                        .from('lexflow_sync')
                        .select('payload')
                        .eq('account_id', acctId);
                    if (!selErr && Array.isArray(rows) && rows.length > 0 && rows[0].payload) {
                        remoteBundle = typeof rows[0].payload === 'string' ? JSON.parse(rows[0].payload) : rows[0].payload;
                    }
                }
            } catch (e) {}
            if (!remoteBundle) {
                try {
                    const resp = await fetch(`${LEXFLOW_SUPABASE_REST_URL}?account_id=eq.${encodeURIComponent(acctId)}`, {
                        method: 'GET',
                        headers: { 'Content-Type': 'application/json', 'apikey': LEXFLOW_SUPABASE_KEY }
                    });
                    if (resp.ok) {
                        const rows = await resp.json();
                        if (Array.isArray(rows) && rows.length > 0 && rows[0].payload) {
                            remoteBundle = typeof rows[0].payload === 'string' ? JSON.parse(rows[0].payload) : rows[0].payload;
                        }
                    }
                } catch (e) {}
            }
            if (remoteBundle && remoteBundle.projects && remoteBundle.projects[projKey]) {
                return parseProjectDataSafely(remoteBundle.projects[projKey]);
            }
            return null;
        }

        function buildCompletePersonalProfileBundle(options = {}) {
            const skipDomCapture = Boolean(options && options.skipDomCapture);
            const canCaptureLiveDom = !skipDomCapture && hasHydratedActiveProject && isEditorPopulatedWithScripture() && lastLoadedProjectKey === currentProjectKey;

            let storedCurrent = null;
            try {
                const rawStored = localStorage.getItem(currentProjectKey);
                if (rawStored) storedCurrent = parseProjectDataSafely(rawStored);
            } catch (e) {}

            let currentProjData = storedCurrent;
            if (canCaptureLiveDom) {
                captureModifiedChaptersFromDOM(currentCorpusType);
                const liveProjData = {
                    activeCorpus: currentCorpusType,
                    modifiedChapters: projectModifiedChapters,
                    masterNotesHTML: masterNoteEditor ? masterNoteEditor.innerHTML : '',
                    passageRef: getEffectiveActivePassageRefStr(),
                    updatedAt: Date.now()
                };
                const liveScore = scoreProjectDataRichness(liveProjData);
                const storedScore = scoreProjectDataRichness(storedCurrent);
                // Never clobber a richer stored project with an empty shell during background syncs
                if (liveScore > 0 || storedScore === 0 || options.forceLiveSave) {
                    currentProjData = liveProjData;
                    try {
                        localStorage.setItem(currentProjectKey, JSON.stringify(currentProjData));
                    } catch (e) {}
                }
            }

            const catalog = getProjectsCatalog();
            const projectsMap = {};
            if (currentProjData) {
                projectsMap[currentProjectKey] = currentProjData;
            }
            Object.keys(catalog).forEach(k => {
                if (k === currentProjectKey && projectsMap[currentProjectKey]) return;
                try {
                    const raw = localStorage.getItem(k);
                    const parsedP = parseProjectDataSafely(raw);
                    if (parsedP) projectsMap[k] = parsedP;
                } catch (e) {}
            });
            if (!projectsMap['lexflow_default']) {
                try {
                    const defRaw = localStorage.getItem('lexflow_default');
                    if (defRaw) projectsMap['lexflow_default'] = JSON.parse(defRaw);
                } catch (e) {}
            }

            return {
                version: 'lexflow_personal_v1',
                updatedAt: lastExplicitUserChangeAt || Date.now(),
                explicitModifiedAt: lastExplicitUserChangeAt || 0,
                settings: {
                    borderColor: currentAppBorderColor || '#3b82f6',
                    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
                    otVersion: currentOtVersionSlug || 'BSB',
                    greekEdition: currentOriginalGreekSlug || 'SRGNT',
                    bibleVersionOrder: normalizeBibleVersionOrder(bibleVersionOrder),
                    bibleOrderUpdatedAt: bibleOrderUpdatedAt || 0,
                    preferredBible: getPreferredBibleVersion(),
                    isTextFlowHidden: !!isTextFlowHidden,
                    isSubordinationArrowsHidden: !!isSubordinationArrowsHidden,
                    isRelationLabelsHidden: !!isRelationLabelsHidden,
                    studioPrefs: (typeof window.getLexFlowStudioPrefs === 'function') ? window.getLexFlowStudioPrefs() : null,
                    isHingeWordGuideActive: !!isHingeWordGuideActive,
                    isSubordinateHoverFocusEnabled: !!isSubordinateHoverFocusEnabled,
                    activeCorpus: currentCorpusType || 'emtv',
                    activeProjectKey: currentProjectKey || 'lexflow_default',
                    customRelations: getSavedCustomRelations()
                },
                catalog: catalog,
                catalogUpdatedAt: getCatalogUpdatedAtMap(),
                projects: projectsMap,
                deletedProjects: getDeletedProjectsMap(),
                lastFiveSearches: (typeof getSavedLastFiveSearches === 'function') ? getSavedLastFiveSearches() : []
            };
        }

        function saveUniversalProfileState(options = {}) {
            const bundle = buildCompletePersonalProfileBundle(options);
            try {
                localStorage.setItem('lexflow_universal_profile_v1', JSON.stringify(bundle));
                localStorage.setItem('lexflow_border_color', bundle.settings.borderColor);
                localStorage.setItem('lexflow_theme_v2', bundle.settings.theme);
                localStorage.setItem('lexflow_ot_version', bundle.settings.otVersion);
                if (Array.isArray(bundle.settings.bibleVersionOrder)) {
                    localStorage.setItem('lexflow_bible_version_order_v1', JSON.stringify(bundle.settings.bibleVersionOrder));
                    localStorage.setItem('lexflow_bible_order_updated_at_v1', String(bundle.settings.bibleOrderUpdatedAt || 0));
                }
                localStorage.setItem('lexflow_text_flow_hidden', String(bundle.settings.isTextFlowHidden));
                localStorage.setItem('lexflow_hide_sub_arrows', String(!!bundle.settings.isSubordinationArrowsHidden));
                localStorage.setItem('lexflow_hide_rel_labels', String(!!bundle.settings.isRelationLabelsHidden));
                localStorage.setItem('lexflow_hinge_guide', String(bundle.settings.isHingeWordGuideActive));
                localStorage.setItem('lexflow_sub_focus', String(bundle.settings.isSubordinateHoverFocusEnabled));
                if (currentSignedInAccount && currentSignedInAccount.accountId) {
                    localStorage.setItem('lexflow_acct_bundle_' + currentSignedInAccount.accountId, JSON.stringify(bundle));
                }
                localStorage.setItem('lexflow_acct_bundle_local_default_user', JSON.stringify(bundle));
            } catch (e) {}
            writeWindowNameProfileBackup(bundle);
            setCachedFileData('universal_workspace_profile_v1', bundle);
            if (currentSignedInAccount && currentSignedInAccount.accountId) {
                setCachedFileData('acct_bundle_' + currentSignedInAccount.accountId, bundle);
            }
            if (typeof syncBundleToSqlTables === 'function') {
                try { syncBundleToSqlTables(bundle); } catch (sqlErr) {}
            }
            if (typeof scheduleAutoCloudSqlSync === 'function') {
                try { scheduleAutoCloudSqlSync(); } catch (syncErr) {}
            }
            return bundle;
        }

        function applyPersonalSettingsFromBundle(bundle, reloadWorkspace = false, preserveCurrentPassage = false) {
            if (!bundle || !bundle.settings) return;
            const s = bundle.settings;

            if (s.borderColor) {
                setAppBorderColor(s.borderColor, false);
            }
            if (s.theme === 'dark') {
                document.documentElement.classList.add('dark');
                try { localStorage.setItem('lexflow_theme_v2', 'dark'); } catch (e) {}
                const themeIcon = document.getElementById('themeIcon');
                if (themeIcon) themeIcon.className = "fa-solid fa-moon text-indigo-400 w-4 text-center";
            } else {
                document.documentElement.classList.remove('dark');
                try { localStorage.setItem('lexflow_theme_v2', 'light'); } catch (e) {}
                const themeIcon = document.getElementById('themeIcon');
                if (themeIcon) themeIcon.className = "fa-solid fa-sun text-amber-500 w-4 text-center";
            }
            let syncedPreferredChanged = false;
            const prevPreferredBeforeSync = getPreferredBibleVersion();
            if (Array.isArray(s.bibleVersionOrder) && s.bibleVersionOrder.length > 0) {
                const incomingOrderTs = Number(s.bibleOrderUpdatedAt || bundle.explicitModifiedAt || bundle.updatedAt || 0);
                if (incomingOrderTs >= (bibleOrderUpdatedAt || 0) || bibleOrderUpdatedAt === 0) {
                    saveBibleVersionOrderLocal(s.bibleVersionOrder, incomingOrderTs);
                    if (getPreferredBibleVersion() !== prevPreferredBeforeSync) {
                        syncedPreferredChanged = true;
                    }
                }
            }
            const preferredAfterSync = getPreferredBibleVersion();
            if (s.otVersion) {
                const normVer = String(s.otVersion).trim().toUpperCase();
                if (FULL_66_ENGLISH_SLUGS.includes(normVer) || normVer === 'EMTV') {
                    currentOtVersionSlug = normVer;
                }
            } else if (preferredAfterSync && !ORIGINAL_GREEK_SLUGS.includes(preferredAfterSync)) {
                currentOtVersionSlug = preferredAfterSync;
            }
            if (s.greekEdition && ORIGINAL_GREEK_SLUGS.includes(String(s.greekEdition).toUpperCase())) {
                currentOriginalGreekSlug = String(s.greekEdition).toUpperCase();
                try { localStorage.setItem('lexflow_greek_edition', currentOriginalGreekSlug); } catch (e) {}
            }
            updateCorpusUIButtons();
            const openPicker = document.getElementById('lfBiblePickerMenu');
            if (openPicker && openPicker.classList.contains('open')) {
                renderPreferredBiblePickerList();
            }
            // When a signed-in user syncs a Preferred Bible from another browser/device, apply it seamlessly!
            if (syncedPreferredChanged && !hasExplicitSessionBibleSwitch && isEditorPopulatedWithScripture()) {
                const curActiveCode = getActiveBiblePickerCode();
                if (preferredAfterSync && preferredAfterSync !== curActiveCode) {
                    const targetIsOrigGreek = ORIGINAL_GREEK_SLUGS.includes(preferredAfterSync);
                    if (targetIsOrigGreek) {
                        currentOriginalGreekSlug = preferredAfterSync;
                        try { localStorage.setItem('lexflow_greek_edition', currentOriginalGreekSlug); } catch (e) {}
                        scriptureDataCache.versesByBook.srgnt = null;
                        wasOriginalLoadedBeforeParallel = true;
                        updateCorpusUIButtons('srgnt');
                        loadScriptureIntoWorkspace('srgnt', { silent: true }).catch(() => {});
                    } else {
                        wasOriginalLoadedBeforeParallel = false;
                        currentOtVersionSlug = preferredAfterSync;
                        try { localStorage.setItem('lexflow_ot_version', preferredAfterSync); } catch (e) {}
                        scriptureDataCache.engOtVerses = null;
                        scriptureDataCache.fullVerses.emtv = null;
                        scriptureDataCache.versesByBook.emtv = null;
                        updateCorpusUIButtons('emtv');
                        loadScriptureIntoWorkspace('emtv', { silent: true }).catch(() => {});
                    }
                }
            }
            if (typeof s.isTextFlowHidden === 'boolean') {
                toggleTextFlowVisibility(!s.isTextFlowHidden, false);
            }
            if (typeof s.isSubordinationArrowsHidden === 'boolean') {
                toggleSubordinationArrowsVisibility(!s.isSubordinationArrowsHidden, false);
            }
            if (typeof s.isRelationLabelsHidden === 'boolean') {
                toggleRelationLabelsVisibility(!s.isRelationLabelsHidden, false);
            }
            if (s.studioPrefs && typeof window.applyLexFlowStudioPrefs === 'function') {
                window.applyLexFlowStudioPrefs(s.studioPrefs, false);
            }
            if (typeof s.isHingeWordGuideActive === 'boolean') {
                isHingeWordGuideActive = s.isHingeWordGuideActive;
                const hBadge = document.getElementById('hingeWordToggleBadge');
                if (hBadge) {
                    hBadge.textContent = isHingeWordGuideActive ? 'On' : 'Off';
                    hBadge.className = isHingeWordGuideActive
                        ? 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                        : 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-gray-400';
                }
            }
            if (localStorage.getItem('lexflow_sub_focus_v2') !== null) {
                isSubordinateHoverFocusEnabled = localStorage.getItem('lexflow_sub_focus_v2') === 'true';
            } else {
                isSubordinateHoverFocusEnabled = false;
            }
            if (typeof syncSubordinateHoverUI === 'function') syncSubordinateHoverUI();
            if (Array.isArray(s.customRelations)) {
                try { localStorage.setItem('lexflow_customRelations', JSON.stringify(s.customRelations)); } catch (e) {}
            }
            // Merge & enforce project deletion tombstones so deleted projects never resurrect
            const mergedDeleted = Object.assign({}, getDeletedProjectsMap());
            if (bundle.deletedProjects && typeof bundle.deletedProjects === 'object') {
                Object.keys(bundle.deletedProjects).forEach(dk => {
                    if (dk === 'lexflow_default') return;
                    const ts = Number(bundle.deletedProjects[dk]) || Date.now();
                    if (!mergedDeleted[dk] || ts > mergedDeleted[dk]) mergedDeleted[dk] = ts;
                });
            }
            saveDeletedProjectsMap(mergedDeleted);

            const localCatNow = getProjectsCatalog();
            const localCatTs = getCatalogUpdatedAtMap();
            const bundleCat = (bundle.catalog && typeof bundle.catalog === 'object') ? bundle.catalog : {};
            const bundleCatTs = (bundle.catalogUpdatedAt && typeof bundle.catalogUpdatedAt === 'object') ? bundle.catalogUpdatedAt : {};
            const mergedCatTs = Object.assign({}, localCatTs);
            const mergedCatalog = { 'lexflow_default': 'Default Scratchpad' };
            const allCatKeys = new Set([...Object.keys(localCatNow), ...Object.keys(bundleCat)]);
            allCatKeys.forEach(k => {
                const lTs = Number(localCatTs[k]) || 0;
                const bTs = Number(bundleCatTs[k]) || 0;
                const hasL = Object.prototype.hasOwnProperty.call(localCatNow, k);
                const hasB = Object.prototype.hasOwnProperty.call(bundleCat, k);
                if (hasL && hasB) {
                    if (lTs > bTs) {
                        mergedCatalog[k] = localCatNow[k];
                        mergedCatTs[k] = lTs;
                    } else {
                        mergedCatalog[k] = bundleCat[k];
                        if (bTs) mergedCatTs[k] = bTs;
                    }
                } else if (hasB) {
                    mergedCatalog[k] = bundleCat[k];
                    if (bTs) mergedCatTs[k] = bTs;
                } else if (hasL) {
                    mergedCatalog[k] = localCatNow[k];
                    if (lTs) mergedCatTs[k] = lTs;
                }
            });
            Object.keys(mergedDeleted).forEach(dk => {
                if (dk === 'lexflow_default') return;
                delete mergedCatalog[dk];
                delete mergedCatTs[dk];
                try { localStorage.removeItem(dk); } catch (e) {}
                try { setCachedFileData('project_' + dk, null); } catch (e) {}
            });
            try { localStorage.setItem('lexflow_catalog', JSON.stringify(mergedCatalog)); } catch (e) {}
            saveCatalogUpdatedAtMap(mergedCatTs);

            if (bundle.projects) {
                Object.keys(bundle.projects).forEach(k => {
                    if (k !== 'lexflow_default' && mergedDeleted[k]) return;
                    const parsedNew = parseProjectDataSafely(bundle.projects[k]);
                    if (parsedNew) {
                        let existingLocal = null;
                        try { existingLocal = parseProjectDataSafely(localStorage.getItem(k)); } catch (e) {}
                        const chosen = (existingLocal && scoreProjectDataRichness(existingLocal) > 0 && scoreProjectDataRichness(parsedNew) === 0)
                            ? existingLocal
                            : parsedNew;
                        try { localStorage.setItem(k, JSON.stringify(chosen)); } catch (e) {}
                        setCachedFileData('project_' + k, chosen);
                    }
                });
            }
            if (Array.isArray(bundle.lastFiveSearches) && bundle.lastFiveSearches.length > 0) {
                try { localStorage.setItem('lexflow_last_five_searches_v1', JSON.stringify(bundle.lastFiveSearches.slice(0, 5))); } catch (e) {}
                if (typeof updateLastFiveSearchesTabBadge === 'function') updateLastFiveSearchesTabBadge();
            }
            if (!preserveCurrentPassage && s.activeProjectKey && mergedCatalog[s.activeProjectKey] && !mergedDeleted[s.activeProjectKey]) {
                currentProjectKey = s.activeProjectKey;
                try { localStorage.setItem('lexflow_activeProjectKey', currentProjectKey); } catch (e) {}
            } else if (!mergedCatalog[currentProjectKey] || mergedDeleted[currentProjectKey]) {
                currentProjectKey = 'lexflow_default';
                try { localStorage.setItem('lexflow_activeProjectKey', currentProjectKey); } catch (e) {}
            }
            if (currentProjectKey !== lastLoadedProjectKey) {
                hasHydratedActiveProject = false;
            }
            populateProjectsMenu();
            updateSettingsModalBadges();
            // Persist the applied bundle WITHOUT capturing the unhydrated DOM over the newly restored project!
            try {
                const syncedBundle = buildCompletePersonalProfileBundle({ skipDomCapture: true });
                localStorage.setItem('lexflow_universal_profile_v1', JSON.stringify(syncedBundle));
                writeWindowNameProfileBackup(syncedBundle);
                setCachedFileData('universal_workspace_profile_v1', syncedBundle);
            } catch (e) {}
            if (reloadWorkspace) {
                loadSelectedProject(true, false);
            }
        }

        function saveActiveProjectData(showToast = false) {
            markExplicitUserModification();
            if (isEditorPopulatedWithScripture()) {
                captureModifiedChaptersFromDOM(currentCorpusType);
            }
            const projectData = {
                activeCorpus: currentCorpusType,
                modifiedChapters: projectModifiedChapters,
                masterNotesHTML: masterNoteEditor ? masterNoteEditor.innerHTML : '',
                passageRef: getEffectiveActivePassageRefStr(),
                updatedAt: Date.now()
            };
            try {
                localStorage.setItem(currentProjectKey, JSON.stringify(projectData));
            } catch (e) {}
            setCachedFileData('project_' + currentProjectKey, projectData);
            saveUniversalProfileState({ forceLiveSave: true });
            if (globalSaveStatus) {
                globalSaveStatus.textContent = showToast ? 'Project Saved!' : 'Saving...';
                setTimeout(() => { globalSaveStatus.textContent = 'Auto-saved'; }, 1200);
            }
        }

	
	let hasRestoredInitialProfileOnce = false;
        let lastLoadedProjectKey = currentProjectKey;
        let activeProjectLoadSeq = 0;

        function resolveProjectTargetPassageRef(projectData, projectTitle = '') {
            // Collect modified chapters first so we can verify whether a saved passageRef matches real project edits
            const modChapKeys = [];
            if (projectData && projectData.modifiedChapters) {
                for (const cType of [projectData.activeCorpus || currentCorpusType, 'emtv', 'srgnt']) {
                    const cmap = projectData.modifiedChapters[cType];
                    if (cmap && typeof cmap === 'object') {
                        Object.keys(cmap).forEach(k => {
                            if (cmap[k] && cmap[k].trim().length > 0 && !modChapKeys.includes(k)) {
                                modChapKeys.push(k);
                            }
                        });
                    }
                }
            }
            const modChapSet = new Set(modChapKeys);

            // Parse explicit saved passageRef
            let explicitCandidate = null;
            const explicitRef = (projectData && projectData.passageRef) ? String(projectData.passageRef).trim() : '';
            if (explicitRef) {
                const p = parseScriptureReference(explicitRef);
                if (p) explicitCandidate = { refStr: explicitRef, parsed: p };
            }

            // Parse reference embedded inside the project title, e.g. "Divine Power (2Pet 1:1-4)" or "heb1 Study"
            let titleCandidate = null;
            if (projectTitle) {
                const parenMatch = projectTitle.match(/\(([^)]+)\)/);
                if (parenMatch) {
                    const pParen = parseScriptureReference(parenMatch[1].trim());
                    if (pParen) titleCandidate = { refStr: parenMatch[1].trim(), parsed: pParen };
                }
                if (!titleCandidate) {
                    const cleanedTitle = projectTitle
                        .replace(/\b(study|notes|flow|diagram|project)\b/gi, '')
                        .replace(/([a-zA-Z])(\d)/g, '$1 $2')
                        .trim();
                    const pTitle = parseScriptureReference(cleanedTitle);
                    if (pTitle) titleCandidate = { refStr: `${pTitle.bookName} ${pTitle.chapter}:${pTitle.startVerse}`, parsed: pTitle };
                }
            }

            // Build candidate from modified chapters (prefer non-Genesis-1 if multiple chapters exist, and target exact first modified verse!)
            let modCandidate = null;
            if (modChapKeys.length > 0) {
                const chosenKey = modChapKeys.find(k => k !== '1_1') || modChapKeys[0];
                const [bStr, cStr] = chosenKey.split('_');
                const bNum = parseInt(bStr, 10);
                const cNum = parseInt(cStr, 10);
                const bObj = bibleBooksList[bNum - 1];
                if (bObj && cNum) {
                    let targetVerse = 1;
                    try {
                        const rawHtml = (projectData.modifiedChapters[projectData.activeCorpus || currentCorpusType] || {})[chosenKey]
                            || (projectData.modifiedChapters.emtv || {})[chosenKey]
                            || (projectData.modifiedChapters.srgnt || {})[chosenKey]
                            || '';
                        if (rawHtml) {
                            const tmp = document.createElement('div');
                            tmp.innerHTML = rawHtml;
                            const modEl = Array.from(tmp.children).find(el =>
                                parseFloat(el.style.marginLeft || '0') > 0 ||
                                !!el.dataset.relation ||
                                !!el.dataset.exegeticalNotes ||
                                el.dataset.splitVerse === 'true' ||
                                el.dataset.edited === 'true' ||
                                el.classList.contains('parallel-indent') ||
                                el.classList.contains('attach-down')
                            );
                            if (modEl && modEl.dataset && modEl.dataset.verseNum) {
                                targetVerse = parseInt(modEl.dataset.verseNum, 10) || 1;
                            }
                        }
                    } catch (e) {}
                    modCandidate = {
                        refStr: `${bObj.name} ${cNum}:${targetVerse}`,
                        parsed: { bookObj: bObj, bookNum: bNum, bookName: bObj.name, chapter: cNum, startVerse: targetVerse, endVerse: targetVerse }
                    };
                }
            }

            // 1. If explicit saved passageRef matches a modified chapter (or no other modified/title target overrides a stray Gen 1), use it
            if (explicitCandidate) {
                const expKey = `${explicitCandidate.parsed.bookNum}_${explicitCandidate.parsed.chapter}`;
                const looksStaleGen1 = expKey === '1_1' && !modChapSet.has('1_1') && (titleCandidate || modCandidate);
                if (!looksStaleGen1 && (modChapSet.size === 0 || modChapSet.has(expKey) || !titleCandidate)) {
                    return explicitCandidate;
                }
            }

            // 2. Reference embedded inside the project title
            if (titleCandidate) return titleCandidate;

            // 3. First modified chapter stored inside the project's thought-flow diagram
            if (modCandidate) return modCandidate;

            // 4. Fallback to explicit saved passageRef if present
            if (explicitCandidate) return explicitCandidate;

            return null;
        }

        async function loadSelectedProject(skipInitialBundleRestore = false, isExplicitUserSwitch = false) {
            const myLoadSeq = ++activeProjectLoadSeq;
            if (isExplicitUserSwitch && typeof window.lfAllowExplicitNavigation === 'function') {
                window.lfAllowExplicitNavigation(6000);
            }
            let bestBundle = null;
            if (!hasRestoredInitialProfileOnce && !skipInitialBundleRestore) {
                hasRestoredInitialProfileOnce = true;
                const winBundle = readWindowNameProfileBackup();
                const idbBundle = await getCachedFileData('universal_workspace_profile_v1');
                let localBundle = null;
                try {
                    const rawLocal = localStorage.getItem('lexflow_universal_profile_v1');
                    if (rawLocal) localBundle = JSON.parse(rawLocal);
                } catch (e) {}
                const candidates = [winBundle, idbBundle, localBundle].filter(b => b && b.settings);
                if (candidates.length > 0) {
                    candidates.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
                    bestBundle = candidates[0];
                    applyPersonalSettingsFromBundle(bestBundle, false, true);
                }
                if (!isExplicitUserSwitch) {
                    currentProjectKey = 'lexflow_default';
                    lastLoadedProjectKey = 'lexflow_default';
                    if (projectSelect) projectSelect.value = 'lexflow_default';
                }
            }

            if (!projectSelect) return;

            // If the user explicitly picked a different project from the dropdown, save the outgoing project first!
            const targetKey = (isExplicitUserSwitch && projectSelect.value)
                ? projectSelect.value
                : ((projectSelect.value && getProjectsCatalog()[projectSelect.value] && !skipInitialBundleRestore)
                    ? projectSelect.value
                    : currentProjectKey);

            if (isExplicitUserSwitch && hasHydratedActiveProject && lastLoadedProjectKey && lastLoadedProjectKey !== targetKey && isEditorPopulatedWithScripture()) {
                const liveCat = getProjectsCatalog();
                const delMap = getDeletedProjectsMap();
                if (liveCat[lastLoadedProjectKey] && !delMap[lastLoadedProjectKey]) {
                    const prevKey = currentProjectKey;
                    currentProjectKey = lastLoadedProjectKey;
                    // Capture live edits, but never overwrite a richer stored project with an empty screen!
                    let prevStored = null;
                    try { prevStored = parseProjectDataSafely(localStorage.getItem(lastLoadedProjectKey)); } catch (e) {}
                    captureModifiedChaptersFromDOM(currentCorpusType);
                    const liveOutgoing = {
                        activeCorpus: currentCorpusType,
                        modifiedChapters: projectModifiedChapters,
                        masterNotesHTML: masterNoteEditor ? masterNoteEditor.innerHTML : '',
                        passageRef: getEffectiveActivePassageRefStr(),
                        updatedAt: Date.now()
                    };
                    if (scoreProjectDataRichness(liveOutgoing) > 0 || scoreProjectDataRichness(prevStored) === 0) {
                        saveActiveProjectData(false);
                    }
                    currentProjectKey = prevKey;
                }
            }

            currentProjectKey = targetKey || 'lexflow_default';
            lastLoadedProjectKey = currentProjectKey;

            populateProjectsMenu();
            if (currentProjectKey && Array.from(projectSelect.options).some(o => o.value === currentProjectKey)) {
                projectSelect.value = currentProjectKey;
            } else {
                currentProjectKey = projectSelect.value || 'lexflow_default';
            }
            try { localStorage.setItem('lexflow_activeProjectKey', currentProjectKey); } catch (e) {}

            let rawData = localStorage.getItem(currentProjectKey);
            if (!rawData && currentProjectKey === 'lexflow_default') rawData = localStorage.getItem('scriptureGram_default');

            projectModifiedChapters = { emtv: {}, srgnt: {} };
            const passageInput = document.getElementById('passageRefInput');

            hasHydratedActiveProject = false;
            let projectData = parseProjectDataSafely(rawData);
            let bestScore = scoreProjectDataRichness(projectData);

            // Always check all local backup stores (IndexedDB, profile bundles, SQLite) whenever local copy lacks chapters/passageRef!
            if (bestScore < 35) {
                const recoverySources = [];
                if (bestBundle && bestBundle.projects && bestBundle.projects[currentProjectKey]) {
                    recoverySources.push(bestBundle.projects[currentProjectKey]);
                }
                try {
                    const cachedProj = await getCachedFileData('project_' + currentProjectKey);
                    if (cachedProj) recoverySources.push(cachedProj);
                } catch (e) {}
                try {
                    const acctKey = currentSignedInAccount && currentSignedInAccount.accountId
                        ? ('lexflow_acct_bundle_' + currentSignedInAccount.accountId)
                        : '';
                    const bundleKeys = [acctKey, 'lexflow_universal_profile_v1', 'lexflow_acct_bundle_local_default_user'].filter(Boolean);
                    for (const bk of bundleKeys) {
                        const rawB = localStorage.getItem(bk);
                        if (!rawB) continue;
                        const parsedB = JSON.parse(rawB);
                        if (parsedB && parsedB.projects && parsedB.projects[currentProjectKey]) {
                            recoverySources.push(parsedB.projects[currentProjectKey]);
                        }
                    }
                } catch (e) {}
                try {
                    const idbBund = await getCachedFileData('universal_workspace_profile_v1');
                    if (idbBund && idbBund.projects && idbBund.projects[currentProjectKey]) {
                        recoverySources.push(idbBund.projects[currentProjectKey]);
                    }
                } catch (e) {}
                // Check in-browser SQLite relational table (`lexflow_projects`)
                try {
                    if (lexFlowSqlDb && lexFlowSqlEngineReady) {
                        const safeKey = String(currentProjectKey).replace(/'/g, "''");
                        const pRes = lexFlowSqlDb.exec(`SELECT active_corpus, passage_ref, master_notes_html, modified_chapters_json, updated_at FROM lexflow_projects WHERE project_key = '${safeKey}' ORDER BY updated_at DESC LIMIT 1`);
                        if (pRes && pRes.length && pRes[0].values.length) {
                            const r = pRes[0].values[0];
                            let modCh = { emtv: {}, srgnt: {} };
                            try { modCh = JSON.parse(r[3] || '{"emtv":{},"srgnt":{}}'); } catch (e) {}
                            recoverySources.push({
                                activeCorpus: r[0] || 'emtv',
                                passageRef: r[1] || '',
                                masterNotesHTML: r[2] || '',
                                modifiedChapters: modCh,
                                updatedAt: r[4] || Date.now()
                            });
                        }
                    }
                } catch (e) {}

                let healedFromBackup = false;
                for (const srcItem of recoverySources) {
                    const cand = parseProjectDataSafely(srcItem);
                    const candScore = scoreProjectDataRichness(cand);
                    if (candScore > bestScore || (candScore === bestScore && candScore > 0 && ((cand.updatedAt || 0) > ((projectData && projectData.updatedAt) || 0)))) {
                        projectData = cand;
                        bestScore = candScore;
                        healedFromBackup = true;
                    }
                }

                // If user explicitly clicked Open / switched projects and ALL local stores still lack chapters & passageRef, pull live copy from Supabase Cloud!
                if (isExplicitUserSwitch && bestScore < 25 && currentSignedInAccount && currentSignedInAccount.accountId) {
                    if (globalSaveStatus) globalSaveStatus.textContent = 'Checking cloud backup...';
                    const cloudCopy = await fetchSingleProjectFromCloudSql(currentProjectKey);
                    if (myLoadSeq !== activeProjectLoadSeq) return;
                    const cloudScore = scoreProjectDataRichness(cloudCopy);
                    if (cloudScore > bestScore) {
                        projectData = cloudCopy;
                        bestScore = cloudScore;
                        healedFromBackup = true;
                    }
                }

                if (healedFromBackup && projectData) {
                    try { localStorage.setItem(currentProjectKey, JSON.stringify(projectData)); } catch (e) {}
                    try { setCachedFileData('project_' + currentProjectKey, projectData); } catch (e) {}
                }
            }

            const catalog = getProjectsCatalog();
            const projectTitle = catalog[currentProjectKey] || '';
            let resolvedTargetRef = null;

            if (projectData) {
                if (projectData.activeCorpus) {
                    currentCorpusType = (projectData.activeCorpus === 'srgnt') ? 'srgnt' : 'emtv';
                    try { localStorage.setItem('lexflow_activeCorpus', currentCorpusType); } catch (e) {}
                }
                if (projectData.modifiedChapters) {
                    projectModifiedChapters = {
                        emtv: projectData.modifiedChapters.emtv || {},
                        srgnt: projectData.modifiedChapters.srgnt || {}
                    };
                } else if (projectData.textFlowHTML && projectData.textFlowHTML.trim()) {
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = projectData.textFlowHTML;
                    const legacyBlocks = Array.from(tempDiv.children).filter(b => !b.classList.contains('lex-chapter-banner') && b.textContent.trim().length > 0);
                    if (legacyBlocks.length > 0 && legacyBlocks.length < 400) {
                        const parsed = parseScriptureReference(projectData.passageRef || '1 Peter 1:1');
                        const bNum = parsed ? parsed.bookNum : 60;
                        const bName = parsed ? parsed.bookName : '1 Peter';
                        const cNum = parsed ? parsed.chapter : 1;
                        legacyBlocks.forEach(b => {
                            if (!b.dataset.bookNum) b.dataset.bookNum = String(bNum);
                            if (!b.dataset.bookName) b.dataset.bookName = bName;
                            if (!b.dataset.chapterNum) b.dataset.chapterNum = String(cNum);
                            if (!b.dataset.verseNum) b.dataset.verseNum = '1';
                        });
                        projectModifiedChapters[currentCorpusType][`${bNum}_${cNum}`] = legacyBlocks.map(b => b.outerHTML).join('');
                    }
                }

                if (masterNoteEditor) masterNoteEditor.innerHTML = projectData.masterNotesHTML || '';
                resolvedTargetRef = resolveProjectTargetPassageRef(projectData, projectTitle);
                if (passageInput) {
                    passageInput.value = resolvedTargetRef ? resolvedTargetRef.refStr : '';
                }

               
                
            } else {
                if (masterNoteEditor) masterNoteEditor.innerHTML = '';
                resolvedTargetRef = resolveProjectTargetPassageRef(null, projectTitle);
                if (passageInput) {
                    passageInput.value = resolvedTargetRef ? resolvedTargetRef.refStr : '';
                }
            }

            updateCorpusUIButtons();
            const projInitialBookNum = (resolvedTargetRef && resolvedTargetRef.parsed && resolvedTargetRef.parsed.bookNum) ? resolvedTargetRef.parsed.bookNum : 1;
            await loadScriptureIntoWorkspace(currentCorpusType, { silent: true, skipPassageScroll: true, targetBookNum: projInitialBookNum });
            if (myLoadSeq !== activeProjectLoadSeq) return;
            hasHydratedActiveProject = true;

            if (!isExplicitUserSwitch && currentProjectKey === 'lexflow_default') {
                resolvedTargetRef = {
                    refStr: '',
                    parsed: { bookObj: bibleBooksList[0], bookNum: 1, bookName: 'Genesis', chapter: 1, startVerse: 1, endVerse: 1 }
                };
                if (passageInput) passageInput.value = '';
            }
            if (resolvedTargetRef && resolvedTargetRef.parsed) {
                let userScrolledAway = false;
                const cancelFollowUpJumps = () => { userScrolledAway = true; };
                window.addEventListener('wheel', cancelFollowUpJumps, { passive: true, once: true });
                window.addEventListener('touchstart', cancelFollowUpJumps, { passive: true, once: true });

                const doJumpToProjectRef = (withPulse = true) => {
                    if (myLoadSeq !== activeProjectLoadSeq || userScrolledAway) return;
                    if (typeof window.lfAllowExplicitNavigation === 'function') {
                        window.lfAllowExplicitNavigation(5500);
                    }
                    scrollToPassageInDocument(resolvedTargetRef.parsed, withPulse);
                };
                requestAnimationFrame(() => doJumpToProjectRef(true));
                setTimeout(() => doJumpToProjectRef(false), 120);
                setTimeout(() => doJumpToProjectRef(false), 320);
            }

            if (isExplicitUserSwitch && globalSaveStatus) {
                const openedLabel = projectTitle || 'Project';
                const openedMsg = (resolvedTargetRef && resolvedTargetRef.refStr)
                    ? `Opened "${openedLabel}" (${resolvedTargetRef.refStr})`
                    : `Opened "${openedLabel}"`;
                globalSaveStatus.textContent = openedMsg;
                setTimeout(() => {
                    if (globalSaveStatus && globalSaveStatus.textContent === openedMsg) {
                        globalSaveStatus.textContent = 'Auto-saved';
                    }
                }, 2500);
            }
        }

        let pendingDeleteConfirmTimer = null;
        function saveCurrentAsNewProject(inputElementId = 'sidebarNewProjectNameInput') {
            const nameInput = document.getElementById(inputElementId)
                || document.getElementById('sidebarNewProjectNameInput')
                || document.getElementById('settingsNewProjectNameInput');
            const passageVal = getEffectiveActivePassageRefStr();
            const catalog = getProjectsCatalog();
            const customCount = Object.keys(catalog).length;
            let title = (nameInput && nameInput.value.trim()) ? nameInput.value.trim() : '';
            if (!title) {
                title = passageVal ? `${passageVal} Study` : `Study Project ${customCount}`;
            }

            const nowTs = Date.now();
            const newKey = 'lexflow_proj_' + nowTs;
            catalog[newKey] = title;
            try { localStorage.setItem('lexflow_catalog', JSON.stringify(catalog)); } catch (e) {}
            const catTs = getCatalogUpdatedAtMap();
            catTs[newKey] = nowTs;
            saveCatalogUpdatedAtMap(catTs);
            currentProjectKey = newKey;
            lastLoadedProjectKey = newKey;
            hasHydratedActiveProject = true;
            try { localStorage.setItem('lexflow_activeProjectKey', currentProjectKey); } catch (e) {}

            if (nameInput) nameInput.value = '';
            saveActiveProjectData(true);
            populateProjectsMenu();
            if (projectSelect) projectSelect.value = newKey;
            const settingsSel = document.getElementById('settingsProjectSelect');
            if (settingsSel) settingsSel.value = newKey;

            showSettingsSyncStatus(`Saved new project "${title}"! Synced to your profile & account.`);
            if (globalSaveStatus) {
                globalSaveStatus.textContent = `Saved "${title}"!`;
                setTimeout(() => { globalSaveStatus.textContent = 'Auto-saved'; }, 2200);
            }
        }

        function openInlineRenameProject(scope = 'settings') {
            const isSidebar = (scope === 'sidebar' || scope === 'projectSelect');
            const selEl = isSidebar ? projectSelect : (document.getElementById('settingsProjectSelect') || projectSelect);
            const barEl = document.getElementById(isSidebar ? 'sidebarRenameProjectBar' : 'settingsRenameProjectBar');
            const inpEl = document.getElementById(isSidebar ? 'sidebarRenameProjectInput' : 'settingsRenameProjectInput');
            const targetKey = (selEl && selEl.value) ? selEl.value : currentProjectKey;
            if (!targetKey || !barEl || !inpEl) return;

            const catalog = getProjectsCatalog();
            const currentTitle = catalog[targetKey] || (targetKey === 'lexflow_default' ? 'Default Scratchpad' : targetKey);
            barEl.dataset.targetKey = targetKey;
            inpEl.value = currentTitle;
            barEl.classList.remove('hidden');
            setTimeout(() => {
                inpEl.focus();
                inpEl.select();
            }, 20);
        }

        function closeInlineRenameProject(scope = 'settings') {
            const scopes = (scope === 'all') ? ['settings', 'sidebar'] : [scope === 'sidebar' || scope === 'projectSelect' ? 'sidebar' : 'settings'];
            scopes.forEach(sc => {
                const barEl = document.getElementById(sc === 'sidebar' ? 'sidebarRenameProjectBar' : 'settingsRenameProjectBar');
                if (barEl) {
                    barEl.classList.add('hidden');
                    delete barEl.dataset.targetKey;
                }
            });
        }

        function commitInlineRenameProject(scope = 'settings') {
            const isSidebar = (scope === 'sidebar' || scope === 'projectSelect');
            const selEl = isSidebar ? projectSelect : (document.getElementById('settingsProjectSelect') || projectSelect);
            const barEl = document.getElementById(isSidebar ? 'sidebarRenameProjectBar' : 'settingsRenameProjectBar');
            const inpEl = document.getElementById(isSidebar ? 'sidebarRenameProjectInput' : 'settingsRenameProjectInput');
            if (!inpEl) return;

            const targetKey = (barEl && barEl.dataset.targetKey) || (selEl && selEl.value) || currentProjectKey;
            const newTitle = (inpEl.value || '').trim();
            if (!targetKey || !newTitle) {
                inpEl.focus();
                return;
            }

            const catalog = getProjectsCatalog();
            const oldTitle = catalog[targetKey] || targetKey;
            if (newTitle === oldTitle) {
                closeInlineRenameProject('all');
                return;
            }

            const now = Date.now();
            markExplicitUserModification();
            catalog[targetKey] = newTitle;
            try { localStorage.setItem('lexflow_catalog', JSON.stringify(catalog)); } catch (e) {}

            const catTs = getCatalogUpdatedAtMap();
            catTs[targetKey] = now;
            saveCatalogUpdatedAtMap(catTs);

            // Bump updatedAt on the project's stored object so every storage layer stays consistent
            try {
                const existingRaw = localStorage.getItem(targetKey);
                if (existingRaw) {
                    const parsedObj = JSON.parse(existingRaw);
                    if (parsedObj && typeof parsedObj === 'object') {
                        parsedObj.updatedAt = now;
                        localStorage.setItem(targetKey, JSON.stringify(parsedObj));
                        setCachedFileData('project_' + targetKey, parsedObj);
                    }
                }
            } catch (e) {}

            if (lexFlowSqlDb && lexFlowSqlEngineReady) {
                try {
                    lexFlowSqlDb.run(
                        `UPDATE lexflow_projects SET project_title = ?, updated_at = ? WHERE project_key = ?`,
                        [newTitle, now, targetKey]
                    );
                } catch (e) {}
            }

            closeInlineRenameProject('all');
            populateProjectsMenu();
            if (projectSelect && catalog[targetKey]) projectSelect.value = currentProjectKey;
            const settingsSel = document.getElementById('settingsProjectSelect');
            if (settingsSel && catalog[targetKey]) settingsSel.value = currentProjectKey;

            saveUniversalProfileState({ forceLiveSave: true });
            if (currentSignedInAccount && currentSignedInAccount.accountId && typeof syncAccountWithCloudSql === 'function') {
                syncAccountWithCloudSql(false).catch(() => {});
            }

            showSettingsSyncStatus(`Renamed "${oldTitle}" → "${newTitle}" and saved!`);
            if (globalSaveStatus) {
                globalSaveStatus.textContent = `Renamed to "${newTitle}"`;
                setTimeout(() => { globalSaveStatus.textContent = 'Auto-saved'; }, 2600);
            }
        }

        let pendingSettingsDeleteTimer = null;
        function deleteProjectFromSettings() {
            const settingsSel = document.getElementById('settingsProjectSelect');
            const targetKey = (settingsSel && settingsSel.value) ? settingsSel.value : currentProjectKey;
            const delLbl = document.getElementById('settingsDeleteProjectBtnLabel');
            if (!delLbl || delLbl.dataset.confirming !== 'true') {
                if (delLbl) {
                    delLbl.dataset.confirming = 'true';
                    delLbl.textContent = targetKey === 'lexflow_default' ? 'Reset?' : 'Confirm?';
                    if (pendingSettingsDeleteTimer) clearTimeout(pendingSettingsDeleteTimer);
                    pendingSettingsDeleteTimer = setTimeout(() => {
                        delLbl.dataset.confirming = 'false';
                        delLbl.textContent = 'Delete';
                    }, 3500);
                }
                return;
            }
            delLbl.dataset.confirming = 'false';
            delLbl.textContent = 'Delete';
            closeInlineRenameProject('all');

            if (targetKey !== currentProjectKey) {
                currentProjectKey = targetKey;
            }
            const sideLbl = document.getElementById('deleteProjectBtnLabel');
            if (sideLbl) sideLbl.dataset.confirming = 'true';
            deleteCurrentProject();
        }

        function renameCurrentProject(selectElementId = 'settingsProjectSelect') {
            openInlineRenameProject(selectElementId === 'projectSelect' ? 'sidebar' : 'settings');
        }
        window.openInlineRenameProject = openInlineRenameProject;
        window.closeInlineRenameProject = closeInlineRenameProject;
        window.commitInlineRenameProject = commitInlineRenameProject;
        window.deleteProjectFromSettings = deleteProjectFromSettings;
        window.renameCurrentProject = renameCurrentProject;

        function deleteCurrentProject() {
            const delLabel = document.getElementById('deleteProjectBtnLabel');
            if (!delLabel || delLabel.dataset.confirming !== 'true') {
                if (delLabel) {
                    delLabel.dataset.confirming = 'true';
                    delLabel.textContent = currentProjectKey === 'lexflow_default' ? 'Click to Reset' : 'Confirm Delete?';
                    if (pendingDeleteConfirmTimer) clearTimeout(pendingDeleteConfirmTimer);
                    pendingDeleteConfirmTimer = setTimeout(() => {
                        delLabel.dataset.confirming = 'false';
                        delLabel.textContent = 'Delete';
                    }, 3500);
                }
                return;
            }
            delLabel.dataset.confirming = 'false';
            delLabel.textContent = 'Delete';

            if (currentProjectKey === 'lexflow_default') {
                projectModifiedChapters = { emtv: {}, srgnt: {} };
                if (masterNoteEditor) masterNoteEditor.innerHTML = '';
                if (document.getElementById('passageRefInput')) document.getElementById('passageRefInput').value = '';
                try {
                    localStorage.removeItem('lexflow_default');
                    localStorage.removeItem('scriptureGram_default');
                } catch (e) {}
                saveUniversalProfileState();
                loadScriptureIntoWorkspace(currentCorpusType, { silent: true });
                showSettingsSyncStatus('Default Scratchpad reset.');
                return;
            }

            const removedKey = currentProjectKey;
            markExplicitUserModification();
            const deletedMap = getDeletedProjectsMap();
            deletedMap[removedKey] = Date.now();
            saveDeletedProjectsMap(deletedMap);

            try { localStorage.removeItem(removedKey); } catch (e) {}
            try { setCachedFileData('project_' + removedKey, null); } catch (e) {}
            const catalog = getProjectsCatalog();
            const removedTitle = catalog[removedKey] || removedKey;
            delete catalog[removedKey];
            try { localStorage.setItem('lexflow_catalog', JSON.stringify(catalog)); } catch (e) {}
            if (lexFlowSqlDb && lexFlowSqlEngineReady) {
                try {
                    lexFlowSqlDb.run(`DELETE FROM lexflow_projects WHERE project_key = ?`, [removedKey]);
                    lexFlowSqlDb.run(`DELETE FROM lexflow_clause_notes WHERE project_key = ?`, [removedKey]);
                } catch (e) {}
            }
            currentProjectKey = 'lexflow_default';
            lastLoadedProjectKey = 'lexflow_default';
            try { localStorage.setItem('lexflow_activeProjectKey', currentProjectKey); } catch (e) {}
            if (projectSelect) projectSelect.value = 'lexflow_default';
            saveUniversalProfileState();
            populateProjectsMenu();
            loadSelectedProject(true);
            showSettingsSyncStatus(`Deleted project "${removedTitle}".`);
        }

        function exportAllProjects() {
            exportUniversalProfileFile();
        }

        function importAllProjects(e) {
            importUniversalProfileFile(e);
        }

        function exportUniversalProfileFile() {
            const bundle = saveUniversalProfileState();
            const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'lexflow-personal-profile.lexflow.json';
            a.click();
            URL.revokeObjectURL(url);
            showSettingsSyncStatus('Personal Profile file downloaded! Load it in any browser to restore your exact colors, settings, projects & notes.');
        }

        function importUniversalProfileFile(e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    if (data.version === 'lexflow_personal_v1' || data.settings) {
                        applyPersonalSettingsFromBundle(data, true);
                        saveUniversalProfileState();
                        showSettingsSyncStatus('Complete Personal Profile (colors, settings, projects & notes) restored!');
                    } else if (data.catalog || data.projects) {
                        if (data.catalog) localStorage.setItem('lexflow_catalog', JSON.stringify(data.catalog));
                        if (data.projects) {
                            Object.keys(data.projects).forEach(key => {
                                if (data.projects[key]) localStorage.setItem(key, data.projects[key]);
                            });
                        }
                        populateProjectsMenu();
                        loadSelectedProject();
                        saveUniversalProfileState();
                        showSettingsSyncStatus('Projects & notes successfully imported!');
                    }
                } catch (err) {
                    showSettingsSyncStatus('Unable to read profile file. Please select a valid .json or .lexflow file.');
                }
            };
            reader.readAsText(file);
        }

        function copyUniversalSyncCode(btnEl) {
            const bundle = saveUniversalProfileState();
            const encoded = 'LEXFLOW1:' + btoa(unescape(encodeURIComponent(JSON.stringify(bundle))));
            navigator.clipboard.writeText(encoded).then(() => {
                if (btnEl) {
                    const orig = btnEl.innerHTML;
                    btnEl.innerHTML = '<i class="fa-solid fa-check text-emerald-500"></i><span>Sync Code Copied!</span>';
                    setTimeout(() => { btnEl.innerHTML = orig; }, 1800);
                }
                showSettingsSyncStatus('Sync Code copied to clipboard! Paste it into Settings in any other browser to transfer everything.');
            }).catch(() => {});
        }

        function applyUniversalSyncCodeFromInput() {
            const input = document.getElementById('universalSyncCodeInput');
            if (!input || !input.value.trim()) return;
            let raw = input.value.trim();
            if (raw.startsWith('LEXFLOW1:')) raw = raw.slice('LEXFLOW1:'.length);
            try {
                const jsonStr = decodeURIComponent(escape(atob(raw)));
                const bundle = JSON.parse(jsonStr);
                applyPersonalSettingsFromBundle(bundle, true);
                saveUniversalProfileState();
                input.value = '';
                showSettingsSyncStatus('Sync Code applied! All colors, themes, projects & notes have been restored.');
            } catch (e) {
                showSettingsSyncStatus('Invalid Sync Code. Make sure you copied the full code.');
            }
        }

        function showSettingsSyncStatus(msg) {
            const el = document.getElementById('settingsSyncStatusMsg');
            if (!el) return;
            el.textContent = msg;
            el.classList.remove('hidden');
            setTimeout(() => { el.classList.add('hidden'); }, 5000);
        }

        // =========================================================================
        // SUPABASE CLOUD POSTGRESQL (`azpxyxjdumcgiblkqtxt.supabase.co`) + SQLITE SYNC
        // =========================================================================
        const LEXFLOW_SUPABASE_URL = 'https://azpxyxjdumcgiblkqtxt.supabase.co';
        const LEXFLOW_SUPABASE_KEY = 'sb_publishable_4A_1e_vZfhtP9gawqiJ3jg_kB2zUERC';
        const LEXFLOW_SUPABASE_REST_URL = 'https://azpxyxjdumcgiblkqtxt.supabase.co/rest/v1/lexflow_sync';
        let lexFlowSupabaseClient = null;
        let lexFlowSqlDb = null;
        let lexFlowSqlEngineReady = false;
        let currentSignedInAccount = null; // { accountId, email, passHash, cloudSyncId, lastSyncedAt }
        let autoCloudSyncTimer = null;

        function getLexFlowSupabaseClient() {
            if (lexFlowSupabaseClient) return lexFlowSupabaseClient;
            if (window.supabase && typeof window.supabase.createClient === 'function') {
                try {
                    lexFlowSupabaseClient = window.supabase.createClient(LEXFLOW_SUPABASE_URL, LEXFLOW_SUPABASE_KEY, {
                        auth: { persistSession: true, autoRefreshToken: true }
                    });
                } catch (e) {}
            }
            return lexFlowSupabaseClient;
        }

        function mergeRemoteAndLocalBundles(remoteBundle, localBundle, preferRemoteSettings = true) {
            if (!remoteBundle || !remoteBundle.settings) return localBundle;
            if (!localBundle || !localBundle.settings) return remoteBundle;

            // Merge project deletion tombstones from both local & cloud so deleted projects stay deleted everywhere!
            const mergedDeleted = {};
            const addTombstones = (srcMap) => {
                if (!srcMap || typeof srcMap !== 'object') return;
                Object.keys(srcMap).forEach(dk => {
                    if (dk === 'lexflow_default') return;
                    const ts = Number(srcMap[dk]) || 1;
                    if (!mergedDeleted[dk] || ts > mergedDeleted[dk]) mergedDeleted[dk] = ts;
                });
            };
            addTombstones(localBundle.deletedProjects);
            addTombstones(remoteBundle.deletedProjects);

            // Merge catalogs using per-project rename timestamps (so local renames NEVER revert on cloud sync!)
            const locCat = (localBundle.catalog && typeof localBundle.catalog === 'object') ? localBundle.catalog : {};
            const remCat = (remoteBundle.catalog && typeof remoteBundle.catalog === 'object') ? remoteBundle.catalog : {};
            const locCatTs = (localBundle.catalogUpdatedAt && typeof localBundle.catalogUpdatedAt === 'object') ? localBundle.catalogUpdatedAt : {};
            const remCatTs = (remoteBundle.catalogUpdatedAt && typeof remoteBundle.catalogUpdatedAt === 'object') ? remoteBundle.catalogUpdatedAt : {};
            const mergedCatTs = {};
            const mergedCatalog = { lexflow_default: 'Default Scratchpad' };
            const preferRemoteTitleFallback = preferRemoteSettings || ((remoteBundle.explicitModifiedAt || remoteBundle.updatedAt || 0) > (localBundle.explicitModifiedAt || 0));
            const allCatalogKeys = new Set(['lexflow_default', ...Object.keys(locCat), ...Object.keys(remCat)]);
            allCatalogKeys.forEach(k => {
                if (k !== 'lexflow_default' && mergedDeleted[k]) return;
                const hasL = Object.prototype.hasOwnProperty.call(locCat, k);
                const hasR = Object.prototype.hasOwnProperty.call(remCat, k);
                const lTs = Number(locCatTs[k]) || 0;
                const rTs = Number(remCatTs[k]) || 0;
                if (hasL && hasR) {
                    if (lTs > rTs) {
                        mergedCatalog[k] = locCat[k];
                        mergedCatTs[k] = lTs;
                    } else if (rTs > lTs) {
                        mergedCatalog[k] = remCat[k];
                        mergedCatTs[k] = rTs;
                    } else {
                        mergedCatalog[k] = preferRemoteTitleFallback ? remCat[k] : locCat[k];
                        if (lTs) mergedCatTs[k] = lTs;
                    }
                } else if (hasL) {
                    mergedCatalog[k] = locCat[k];
                    if (lTs) mergedCatTs[k] = lTs;
                } else if (hasR) {
                    mergedCatalog[k] = remCat[k];
                    if (rTs) mergedCatTs[k] = rTs;
                }
            });

            // Merge projects map (keep whichever copy of each non-deleted project has a newer updatedAt or non-empty content)
            const mergedProjects = {};
            const allProjKeys = new Set([
                ...Object.keys(localBundle.projects || {}),
                ...Object.keys(remoteBundle.projects || {}),
                ...Object.keys(mergedCatalog)
            ]);
            allProjKeys.forEach(k => {
                if (k !== 'lexflow_default' && mergedDeleted[k]) return;
                let locP = (localBundle.projects || {})[k];
                let remP = (remoteBundle.projects || {})[k];
                if (typeof locP === 'string') { try { locP = JSON.parse(locP); } catch (e) { locP = null; } }
                if (typeof remP === 'string') { try { remP = JSON.parse(remP); } catch (e) { remP = null; } }
                if (remP && !locP) {
                    mergedProjects[k] = remP;
                } else if (locP && !remP) {
                    mergedProjects[k] = locP;
                } else if (remP && locP) {
                    const remScore = scoreProjectDataRichness(remP);
                    const locScore = scoreProjectDataRichness(locP);
                    const remChaps = countProjectModifiedChapters(remP);
                    const locChaps = countProjectModifiedChapters(locP);
                    if (remChaps > 0 && locChaps === 0) {
                        mergedProjects[k] = remP;
                    } else if (locChaps > 0 && remChaps === 0) {
                        mergedProjects[k] = locP;
                    } else if (remScore > 0 && locScore === 0) {
                        mergedProjects[k] = remP;
                    } else if (locScore > 0 && remScore === 0) {
                        mergedProjects[k] = locP;
                    } else {
                        mergedProjects[k] = ((remP.updatedAt || 0) >= (locP.updatedAt || 0)) ? remP : locP;
                    }
                }
            });

            // Merge Last 5 Searches
            const combinedSearches = [
                ...(Array.isArray(remoteBundle.lastFiveSearches) ? remoteBundle.lastFiveSearches : []),
                ...(Array.isArray(localBundle.lastFiveSearches) ? localBundle.lastFiveSearches : [])
            ];
            combinedSearches.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
            const seenSigs = new Set();
            const mergedSearches = [];
            combinedSearches.forEach(item => {
                if (!item || !item.sig || seenSigs.has(item.sig)) return;
                seenSigs.add(item.sig);
                mergedSearches.push(item);
            });

            const useRemoteSettings = preferRemoteSettings || ((remoteBundle.explicitModifiedAt || remoteBundle.updatedAt || 0) >= (localBundle.explicitModifiedAt || 0));
            const chosenSettings = useRemoteSettings
                ? Object.assign({}, localBundle.settings, remoteBundle.settings)
                : Object.assign({}, remoteBundle.settings, localBundle.settings);

            // Reconcile Preferred Bible order strictly by its dedicated timestamp so newest reorder always wins across devices!
            const locOrd = localBundle.settings && Array.isArray(localBundle.settings.bibleVersionOrder) ? localBundle.settings.bibleVersionOrder : null;
            const remOrd = remoteBundle.settings && Array.isArray(remoteBundle.settings.bibleVersionOrder) ? remoteBundle.settings.bibleVersionOrder : null;
            const locOrdTs = Number((localBundle.settings && localBundle.settings.bibleOrderUpdatedAt) || 0);
            const remOrdTs = Number((remoteBundle.settings && remoteBundle.settings.bibleOrderUpdatedAt) || 0);
            if (locOrd && remOrd) {
                if (locOrdTs > remOrdTs) {
                    chosenSettings.bibleVersionOrder = normalizeBibleVersionOrder(locOrd);
                    chosenSettings.bibleOrderUpdatedAt = locOrdTs;
                    chosenSettings.preferredBible = chosenSettings.bibleVersionOrder[0];
                } else if (remOrdTs > locOrdTs || useRemoteSettings) {
                    chosenSettings.bibleVersionOrder = normalizeBibleVersionOrder(remOrd);
                    chosenSettings.bibleOrderUpdatedAt = remOrdTs;
                    chosenSettings.preferredBible = chosenSettings.bibleVersionOrder[0];
                } else {
                    chosenSettings.bibleVersionOrder = normalizeBibleVersionOrder(locOrd);
                    chosenSettings.bibleOrderUpdatedAt = locOrdTs;
                    chosenSettings.preferredBible = chosenSettings.bibleVersionOrder[0];
                }
            } else if (remOrd) {
                chosenSettings.bibleVersionOrder = normalizeBibleVersionOrder(remOrd);
                chosenSettings.bibleOrderUpdatedAt = remOrdTs;
                chosenSettings.preferredBible = chosenSettings.bibleVersionOrder[0];
            } else if (locOrd) {
                chosenSettings.bibleVersionOrder = normalizeBibleVersionOrder(locOrd);
                chosenSettings.bibleOrderUpdatedAt = locOrdTs;
                chosenSettings.preferredBible = chosenSettings.bibleVersionOrder[0];
            }

            // Keep activeProjectKey valid (never switch back to a deleted project!)
            if (chosenSettings.activeProjectKey && (!mergedCatalog[chosenSettings.activeProjectKey] || mergedDeleted[chosenSettings.activeProjectKey])) {
                chosenSettings.activeProjectKey = 'lexflow_default';
            } else if (useRemoteSettings && remoteBundle.settings && remoteBundle.settings.activeProjectKey && remoteBundle.settings.activeProjectKey !== 'lexflow_default' && mergedCatalog[remoteBundle.settings.activeProjectKey] && !mergedDeleted[remoteBundle.settings.activeProjectKey]) {
                chosenSettings.activeProjectKey = remoteBundle.settings.activeProjectKey;
            }

            return {
                version: 'lexflow_personal_v1',
                updatedAt: Math.max(remoteBundle.updatedAt || 0, localBundle.updatedAt || 0, Date.now()),
                explicitModifiedAt: Math.max(remoteBundle.explicitModifiedAt || remoteBundle.updatedAt || 0, localBundle.explicitModifiedAt || 0),
                settings: chosenSettings,
                catalog: mergedCatalog,
                catalogUpdatedAt: mergedCatTs,
                projects: mergedProjects,
                deletedProjects: mergedDeleted,
                lastFiveSearches: mergedSearches.slice(0, 5)
            };
        }

        function simpleAccountHash(str) {
            let h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
            for (let i = 0, ch; i < str.length; i++) {
                ch = str.charCodeAt(i);
                h1 = Math.imul(h1 ^ ch, 2654435761);
                h2 = Math.imul(h2 ^ ch, 1597334677);
            }
            h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
            h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
            return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
        }

        function createRelationalSqlSchema(db) {
            if (!db) return;
            db.run(`
                CREATE TABLE IF NOT EXISTS lexflow_accounts (
                    account_id TEXT PRIMARY KEY,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    cloud_bucket_id TEXT,
                    updated_at INTEGER
                );
                CREATE TABLE IF NOT EXISTS lexflow_user_settings (
                    account_id TEXT PRIMARY KEY,
                    border_color TEXT NOT NULL DEFAULT '#3b82f6',
                    theme TEXT NOT NULL DEFAULT 'light',
                    ot_version TEXT NOT NULL DEFAULT 'BSB',
                    is_text_flow_hidden INTEGER NOT NULL DEFAULT 1,
                    is_hinge_guide_active INTEGER NOT NULL DEFAULT 0,
                    is_sub_focus_enabled INTEGER NOT NULL DEFAULT 1,
                    active_corpus TEXT NOT NULL DEFAULT 'emtv',
                    active_project_key TEXT NOT NULL DEFAULT 'lexflow_default',
                    custom_relations_json TEXT,
                    updated_at INTEGER
                );
                CREATE TABLE IF NOT EXISTS lexflow_projects (
                    project_key TEXT NOT NULL,
                    account_id TEXT NOT NULL,
                    project_title TEXT NOT NULL,
                    active_corpus TEXT,
                    passage_ref TEXT,
                    master_notes_html TEXT,
                    modified_chapters_json TEXT,
                    updated_at INTEGER,
                    PRIMARY KEY (project_key, account_id)
                );
                CREATE TABLE IF NOT EXISTS lexflow_clause_notes (
                    note_id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL,
                    project_key TEXT NOT NULL,
                    chapter_ref TEXT NOT NULL,
                    clause_html TEXT,
                    updated_at INTEGER
                );
            `);
            try { db.run(`ALTER TABLE lexflow_user_settings ADD COLUMN bible_order_json TEXT`); } catch (e) {}
            try { db.run(`ALTER TABLE lexflow_user_settings ADD COLUMN bible_order_updated_at INTEGER DEFAULT 0`); } catch (e) {}
            try { db.run(`ALTER TABLE lexflow_user_settings ADD COLUMN is_sub_arrows_hidden INTEGER DEFAULT 0`); } catch (e) {}
            try { db.run(`ALTER TABLE lexflow_user_settings ADD COLUMN is_rel_labels_hidden INTEGER DEFAULT 0`); } catch (e) {}
        }

        async function persistSqlBinaryToStorage() {
            if (!lexFlowSqlDb) return;
            try {
                const binaryArray = lexFlowSqlDb.export();
                await setCachedFileData('lexflow_sqlite_db_v1', Array.from(binaryArray));
            } catch (e) {}
        }

        async function initLexFlowSqlDatabase() {
            try {
                const savedAccountRaw = localStorage.getItem('lexflow_sql_account_v1');
                if (savedAccountRaw) {
                    currentSignedInAccount = JSON.parse(savedAccountRaw);
                }
            } catch (e) {}

            try {
                const customUrl = localStorage.getItem('lexflow_custom_sql_url') || '';
                const customKey = localStorage.getItem('lexflow_custom_sql_key') || '';
                const urlIn = document.getElementById('customCloudSqlUrlInput');
                const keyIn = document.getElementById('customCloudSqlKeyInput');
                if (urlIn) urlIn.value = customUrl;
                if (keyIn) keyIn.value = customKey;
            } catch (e) {}

            if (typeof window.initSqlJs === 'function') {
                try {
                    const SQL = await window.initSqlJs({
                        locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${file}`
                    });
                    const savedBytes = await getCachedFileData('lexflow_sqlite_db_v1');
                    if (savedBytes && Array.isArray(savedBytes) && savedBytes.length > 0) {
                        lexFlowSqlDb = new SQL.Database(new Uint8Array(savedBytes));
                    } else {
                        lexFlowSqlDb = new SQL.Database();
                    }
                    createRelationalSqlSchema(lexFlowSqlDb);
                    lexFlowSqlEngineReady = true;
                } catch (err) {
                    lexFlowSqlEngineReady = false;
                }
            }

            const currentBundle = buildCompletePersonalProfileBundle();
            syncBundleToSqlTables(currentBundle);
            updateSqlAccountUI();

            if (currentSignedInAccount && currentSignedInAccount.email) {
                syncAccountWithCloudSql(false);
            }
        }

        function getActiveSqlAccountId() {
            if (currentSignedInAccount && currentSignedInAccount.accountId) {
                return currentSignedInAccount.accountId;
            }
            return 'local_default_user';
        }

        function syncBundleToSqlTables(bundle) {
            if (!bundle || !bundle.settings) return;
            const acctId = getActiveSqlAccountId();
            const email = (currentSignedInAccount && currentSignedInAccount.email) ? currentSignedInAccount.email : 'local@device';
            const passHash = (currentSignedInAccount && currentSignedInAccount.passHash) ? currentSignedInAccount.passHash : 'local';
            const cloudId = (currentSignedInAccount && currentSignedInAccount.cloudSyncId) ? currentSignedInAccount.cloudSyncId : '';
            const now = bundle.updatedAt || Date.now();
            const s = bundle.settings;

            if (lexFlowSqlDb && lexFlowSqlEngineReady) {
                try {
                    lexFlowSqlDb.run(
                        `INSERT OR REPLACE INTO lexflow_accounts (account_id, email, password_hash, cloud_bucket_id, updated_at) VALUES (?, ?, ?, ?, ?)`,
                        [acctId, email, passHash, cloudId, now]
                    );
                    lexFlowSqlDb.run(
                        `INSERT OR REPLACE INTO lexflow_user_settings (
                            account_id, border_color, theme, ot_version, is_text_flow_hidden,
                            is_hinge_guide_active, is_sub_focus_enabled, active_corpus,
                            active_project_key, custom_relations_json, bible_order_json,
                            bible_order_updated_at, is_sub_arrows_hidden, is_rel_labels_hidden, updated_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            acctId,
                            s.borderColor || '#3b82f6',
                            s.theme || 'light',
                            s.otVersion || 'BSB',
                            s.isTextFlowHidden ? 1 : 0,
                            s.isHingeWordGuideActive ? 1 : 0,
                            s.isSubordinateHoverFocusEnabled ? 1 : 0,
                            s.activeCorpus || 'emtv',
                            s.activeProjectKey || 'lexflow_default',
                            JSON.stringify(s.customRelations || []),
                            JSON.stringify(normalizeBibleVersionOrder(s.bibleVersionOrder || bibleVersionOrder)),
                            Number(s.bibleOrderUpdatedAt || bibleOrderUpdatedAt || 0),
                            s.isSubordinationArrowsHidden ? 1 : 0,
                            s.isRelationLabelsHidden ? 1 : 0,
                            now
                        ]
                    );

                    const catalog = bundle.catalog || { lexflow_default: 'Default Scratchpad' };
                    const projects = bundle.projects || {};
                    Object.keys(catalog).forEach(projKey => {
                        const title = catalog[projKey] || projKey;
                        let pObj = projects[projKey];
                        if (typeof pObj === 'string') {
                            try { pObj = JSON.parse(pObj); } catch (e) { pObj = {}; }
                        }
                        if (!pObj || typeof pObj !== 'object') pObj = {};
                        const modChaps = pObj.modifiedChapters || { emtv: {}, srgnt: {} };
                        lexFlowSqlDb.run(
                            `INSERT OR REPLACE INTO lexflow_projects (
                                project_key, account_id, project_title, active_corpus,
                                passage_ref, master_notes_html, modified_chapters_json, updated_at
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                            [
                                projKey,
                                acctId,
                                title,
                                pObj.activeCorpus || 'emtv',
                                pObj.passageRef || '',
                                pObj.masterNotesHTML || '',
                                JSON.stringify(modChaps),
                                pObj.updatedAt || now
                            ]
                        );

                        ['emtv', 'srgnt'].forEach(corpusKey => {
                            const cmap = modChaps[corpusKey] || {};
                            Object.keys(cmap).forEach(chKey => {
                                const noteId = `${acctId}:${projKey}:${corpusKey}:${chKey}`;
                                lexFlowSqlDb.run(
                                    `INSERT OR REPLACE INTO lexflow_clause_notes (note_id, account_id, project_key, chapter_ref, clause_html, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
                                    [noteId, acctId, projKey, `${corpusKey}:${chKey}`, cmap[chKey] || '', now]
                                );
                            });
                        });
                    });

                    if (bundle.deletedProjects && typeof bundle.deletedProjects === 'object') {
                        Object.keys(bundle.deletedProjects).forEach(dk => {
                            if (dk === 'lexflow_default') return;
                            try {
                                lexFlowSqlDb.run(`DELETE FROM lexflow_projects WHERE project_key = ?`, [dk]);
                                lexFlowSqlDb.run(`DELETE FROM lexflow_clause_notes WHERE project_key = ?`, [dk]);
                            } catch (e) {}
                        });
                    }
                    persistSqlBinaryToStorage();
                } catch (e) {}
            }
            refreshSqlInspectorPreview();
        }

        function loadBundleFromSqlTables(accountIdOverride) {
            const acctId = accountIdOverride || getActiveSqlAccountId();
            // 1. Check direct account bundle in localStorage first (fastest & most up-to-date)
            let directBundle = null;
            try {
                const rawDirect = localStorage.getItem('lexflow_acct_bundle_' + acctId);
                if (rawDirect) directBundle = JSON.parse(rawDirect);
            } catch (e) {}

            if (!lexFlowSqlDb || !lexFlowSqlEngineReady) return directBundle;
            try {
                const safeAcct = String(acctId).replace(/'/g, "''");
                const setRes = lexFlowSqlDb.exec(`SELECT border_color, theme, ot_version, is_text_flow_hidden, is_hinge_guide_active, is_sub_focus_enabled, active_corpus, active_project_key, custom_relations_json, updated_at, bible_order_json, bible_order_updated_at, is_sub_arrows_hidden, is_rel_labels_hidden FROM lexflow_user_settings WHERE account_id = '${safeAcct}'`);
                if (!setRes || !setRes.length || !setRes[0].values.length) return directBundle;
                const row = setRes[0].values[0];
                let customRels = [];
                try { customRels = JSON.parse(row[8] || '[]'); } catch (e) {}
                let sqlBibleOrder = null;
                try { if (row[10]) sqlBibleOrder = normalizeBibleVersionOrder(JSON.parse(row[10])); } catch (e) {}
                const sqlBibleOrderTs = Number(row[11] || 0);

                const catalog = { lexflow_default: 'Default Scratchpad' };
                const projects = {};
                const projRes = lexFlowSqlDb.exec(`SELECT project_key, project_title, active_corpus, passage_ref, master_notes_html, modified_chapters_json, updated_at FROM lexflow_projects WHERE account_id = '${safeAcct}'`);
                if (projRes && projRes.length && projRes[0].values.length) {
                    projRes[0].values.forEach(pRow => {
                        const pKey = pRow[0];
                        catalog[pKey] = pRow[1] || pKey;
                        let modCh = { emtv: {}, srgnt: {} };
                        try { modCh = JSON.parse(pRow[5] || '{"emtv":{},"srgnt":{}}'); } catch (e) {}
                        projects[pKey] = JSON.stringify({
                            activeCorpus: pRow[2] || 'emtv',
                            passageRef: pRow[3] || '',
                            masterNotesHTML: pRow[4] || '',
                            modifiedChapters: modCh,
                            updatedAt: pRow[6] || Date.now()
                        });
                    });
                }

                const sqlBundle = {
                    version: 'lexflow_personal_v1',
                    updatedAt: row[9] || Date.now(),
                    settings: {
                        borderColor: row[0] || '#3b82f6',
                        theme: row[1] || 'light',
                        otVersion: row[2] || 'BSB',
                        isTextFlowHidden: Boolean(row[3]),
                        isSubordinationArrowsHidden: Boolean(row[12]),
                        isRelationLabelsHidden: Boolean(row[13]),
                        isHingeWordGuideActive: Boolean(row[4]),
                        isSubordinateHoverFocusEnabled: Boolean(row[5]),
                        activeCorpus: row[6] || 'emtv',
                        activeProjectKey: row[7] || 'lexflow_default',
                        customRelations: customRels,
                        bibleVersionOrder: sqlBibleOrder || normalizeBibleVersionOrder(null),
                        bibleOrderUpdatedAt: sqlBibleOrderTs,
                        preferredBible: (sqlBibleOrder && sqlBibleOrder[0]) || (row[2] || 'BSB')
                    },
                    catalog: catalog,
                    projects: projects
                };

                if (directBundle && (directBundle.updatedAt || 0) >= (sqlBundle.updatedAt || 0)) {
                    return directBundle;
                }
                return sqlBundle;
            } catch (e) {
                return directBundle;
            }
        }

        function refreshSqlInspectorPreview() {
            const summaryEl = document.getElementById('sqlTableRowCountSummary');
            const dumpEl = document.getElementById('sqlLiveDumpPreview');
            if (!lexFlowSqlDb || !lexFlowSqlEngineReady) {
                if (summaryEl) summaryEl.textContent = 'SQL Tables: 4 active (Ready)';
                return;
            }
            try {
                const countQuery = (tbl) => {
                    const r = lexFlowSqlDb.exec(`SELECT COUNT(*) FROM ${tbl}`);
                    return (r && r[0] && r[0].values[0]) ? r[0].values[0][0] : 0;
                };
                const cAcct = countQuery('lexflow_accounts');
                const cSet = countQuery('lexflow_user_settings');
                const cProj = countQuery('lexflow_projects');
                const cNotes = countQuery('lexflow_clause_notes');

                if (summaryEl) {
                    summaryEl.textContent = `SQL Rows: ${cAcct} acct • ${cSet} settings • ${cProj} projects • ${cNotes} clause groups`;
                }
                if (dumpEl) {
                    const setRes = lexFlowSqlDb.exec(`SELECT account_id, border_color, theme, ot_version, active_project_key FROM lexflow_user_settings LIMIT 3`);
                    const projRes = lexFlowSqlDb.exec(`SELECT project_key, project_title, passage_ref, updated_at FROM lexflow_projects LIMIT 5`);
                    let lines = [
                        `-- SQLite Relational Engine (sql.js WebAssembly) --`,
                        `-- Tables: lexflow_accounts (${cAcct}), lexflow_user_settings (${cSet}), lexflow_projects (${cProj}), lexflow_clause_notes (${cNotes})`
                    ];
                    if (setRes && setRes[0]) {
                        lines.push(`SELECT * FROM lexflow_user_settings;`);
                        setRes[0].values.forEach(v => {
                            lines.push(`  -> account='${v[0]}' | border='${v[1]}' | theme='${v[2]}' | ot='${v[3]}' | project='${v[4]}'`);
                        });
                    }
                    if (projRes && projRes[0]) {
                        lines.push(`SELECT project_key, project_title, passage_ref FROM lexflow_projects;`);
                        projRes[0].values.forEach(v => {
                            lines.push(`  -> key='${v[0]}' | title='${v[1]}' | ref='${v[2] || 'all'}'`);
                        });
                    }
                    dumpEl.textContent = lines.join('\n');
                }
            } catch (e) {}
        }

        function toggleSqlInspectorPanel() {
            const panel = document.getElementById('sqlInspectorCollapsible');
            if (!panel) return;
            panel.classList.toggle('hidden');
            refreshSqlInspectorPreview();
        }

        function exportSqlDatabaseFile() {
            if (!lexFlowSqlDb || !lexFlowSqlEngineReady) {
                showSettingsSyncStatus('SQL engine initializing — please try again in a moment.');
                return;
            }
            const bundle = saveUniversalProfileState();
            syncBundleToSqlTables(bundle);
            const binaryArray = lexFlowSqlDb.export();
            const blob = new Blob([binaryArray], { type: 'application/x-sqlite3' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const acctSlug = (currentSignedInAccount && currentSignedInAccount.email)
                ? currentSignedInAccount.email.replace(/[^a-z0-9]/gi, '_').toLowerCase()
                : 'workspace';
            a.download = `lexflow-${acctSlug}.sqlite`;
            a.click();
            URL.revokeObjectURL(url);
            showSettingsSyncStatus('Downloaded relational SQLite database (.sqlite) containing all accounts, colors, projects, and clause notes!');
        }

        function saveCustomCloudSqlConfig() {
            const urlIn = document.getElementById('customCloudSqlUrlInput');
            const keyIn = document.getElementById('customCloudSqlKeyInput');
            try {
                if (urlIn) localStorage.setItem('lexflow_custom_sql_url', urlIn.value.trim());
                if (keyIn) localStorage.setItem('lexflow_custom_sql_key', keyIn.value.trim());
            } catch (e) {}
            showSettingsSyncStatus('Custom Cloud SQL endpoint configuration saved.');
        }

        function updateSqlAccountUI() {
            const signedOutBox = document.getElementById('sqlAccountSignedOutBox');
            const signedInBox = document.getElementById('sqlAccountSignedInBox');
            const emailLabel = document.getElementById('sqlSignedInEmailLabel');
            const topLabel = document.getElementById('topAccountStatusLabel');
            const badge = document.getElementById('sqlDbStatusBadge');

            if (currentSignedInAccount && currentSignedInAccount.email) {
                if (signedOutBox) signedOutBox.classList.add('hidden');
                if (signedInBox) signedInBox.classList.remove('hidden');
                if (emailLabel) emailLabel.textContent = currentSignedInAccount.email;
                if (topLabel) topLabel.textContent = currentSignedInAccount.email.split('@')[0];
                if (badge) {
                    badge.innerHTML = '<i class="fa-solid fa-cloud-arrow-up mr-1"></i>SQL Cloud Synced';
                }
            } else {
                if (signedOutBox) signedOutBox.classList.remove('hidden');
                if (signedInBox) signedInBox.classList.add('hidden');
                if (topLabel) topLabel.textContent = 'Settings • Sign In';
                if (badge) {
                    badge.innerHTML = '<i class="fa-solid fa-database mr-1"></i>SQL Engine Active';
                }
            }
            refreshSqlInspectorPreview();
        }

        async function signInLexFlowSqlAccount() {
            const emailInput = document.getElementById('sqlAccountEmailInput');
            const passInput = document.getElementById('sqlAccountPasswordInput');
            const email = emailInput ? emailInput.value.trim().toLowerCase() : '';
            const password = passInput ? passInput.value : '';

            if (!email || !password) {
                showSettingsSyncStatus('Please enter both an Email/Username and a Password to sign in.');
                return;
            }

            const accountId = 'acct_' + simpleAccountHash(email + '::' + password);
            const passHash = simpleAccountHash(password + '::lexflow_salt');

            currentSignedInAccount = {
                accountId: accountId,
                email: email,
                passHash: passHash,
                cloudSyncId: LEXFLOW_SUPABASE_URL,
                lastSyncedAt: Date.now()
            };
            try {
                localStorage.setItem('lexflow_sql_account_v1', JSON.stringify(currentSignedInAccount));
            } catch (e) {}

            // 1. Merge any local account data on this browser first
            const currentSessionBundle = buildCompletePersonalProfileBundle();
            const existingSqlBundle = loadBundleFromSqlTables(accountId);
            if (existingSqlBundle && existingSqlBundle.settings) {
                const localMerged = mergeRemoteAndLocalBundles(existingSqlBundle, currentSessionBundle, false);
                applyPersonalSettingsFromBundle(localMerged, true);
            }

         clearPassageSearchBox();
            updateSqlAccountUI();
            // 2. Immediately pull & merge from live Supabase cloud database (`azpxyxjdumcgiblkqtxt.supabase.co`), then push unified state!
            await syncAccountWithCloudSql(true, true);
            clearPassageSearchBox();
        }

        function clearPassageSearchBox() {
            const pInput = document.getElementById('passageRefInput');
            if (pInput) {
                pInput.value = '';
                pInput.defaultValue = '';
            }
            try {
                localStorage.removeItem('lexflow_lastPassageRef');
                sessionStorage.removeItem('lexflow_lastPassageRef');
            } catch (e) {}
        }

        function signOutLexFlowSqlAccount() {
            saveUniversalProfileState();
            currentSignedInAccount = null;
            clearPassageSearchBox();
            try {
                localStorage.removeItem('lexflow_sql_account_v1');
            } catch (e) {}
            updateSqlAccountUI();
            showSettingsSyncStatus('Signed out. Your theme, border color, and projects remain safely saved.');
        }
        

        function scheduleAutoCloudSqlSync() {
            if (!currentSignedInAccount || !currentSignedInAccount.email) return;
            if (autoCloudSyncTimer) clearTimeout(autoCloudSyncTimer);
            autoCloudSyncTimer = setTimeout(() => {
                syncAccountWithCloudSql(false, false);
            }, 1500);
        }

        async function syncAccountWithCloudSql(isManual = false, isFreshSignIn = false) {
            if (!currentSignedInAccount || !currentSignedInAccount.accountId) {
                if (isManual) showSettingsSyncStatus('Please sign in first to sync with your Supabase Cloud database.');
                return;
            }
            const acctId = currentSignedInAccount.accountId;
            let localBundle = buildCompletePersonalProfileBundle();
            syncBundleToSqlTables(localBundle);

            const lastSyncEl = document.getElementById('sqlLastSyncTimeLabel');
            if (lastSyncEl && isManual) {
                lastSyncEl.textContent = 'Syncing with Supabase Cloud (azpxyxjdumcgiblkqtxt.supabase.co)...';
            }

            let cloudSyncedOk = false;
            let tableMissingWarning = false;
            const sbClient = getLexFlowSupabaseClient();

            // 1. Official Supabase JS Client against `public.lexflow_sync`
            if (sbClient) {
                try {
                    const { data: rows, error: selErr } = await sbClient
                        .from('lexflow_sync')
                        .select('account_id, email, payload, updated_at')
                        .eq('account_id', acctId);

                    if (selErr) {
                        const errCode = String(selErr.code || '');
                        const errMsg = String(selErr.message || '');
                        if (errCode === 'PGRST205' || errCode === '42P01' || errMsg.includes('lexflow_sync')) {
                            tableMissingWarning = true;
                        }
                    } else {
                        if (Array.isArray(rows) && rows.length > 0 && rows[0].payload) {
                            const remoteBundle = typeof rows[0].payload === 'string'
                                ? JSON.parse(rows[0].payload)
                                : rows[0].payload;
                            // On a fresh sign-in (or when remote was modified more recently), merge remote settings & projects into local!
                            const preferRemote = isFreshSignIn || ((remoteBundle.explicitModifiedAt || rows[0].updated_at || 0) > (localBundle.explicitModifiedAt || 0));
                            const mergedBundle = mergeRemoteAndLocalBundles(remoteBundle, localBundle, preferRemote);
                            applyPersonalSettingsFromBundle(mergedBundle, false, true);
                            syncBundleToSqlTables(mergedBundle);
                            localBundle = mergedBundle;
                        }

                        const { error: upsErr } = await sbClient
                            .from('lexflow_sync')
                            .upsert({
                                account_id: acctId,
                                email: currentSignedInAccount.email,
                                payload: localBundle,
                                updated_at: Date.now()
                            }, { onConflict: 'account_id' });

                        if (!upsErr) {
                            cloudSyncedOk = true;
                        }
                    }
                } catch (e) {}
            }

            // 2. Direct PostgREST fallback to `https://azpxyxjdumcgiblkqtxt.supabase.co/rest/v1/lexflow_sync`
            if (!cloudSyncedOk && !tableMissingWarning) {
                try {
                    const headers = {
                        'Content-Type': 'application/json',
                        'apikey': LEXFLOW_SUPABASE_KEY
                    };
                    const getResp = await fetch(`${LEXFLOW_SUPABASE_REST_URL}?account_id=eq.${encodeURIComponent(acctId)}`, {
                        method: 'GET',
                        headers: headers
                    });
                    if (getResp.ok) {
                        const rows = await getResp.json();
                        if (Array.isArray(rows) && rows.length > 0 && rows[0].payload) {
                            const remoteBundle = typeof rows[0].payload === 'string'
                                ? JSON.parse(rows[0].payload)
                                : rows[0].payload;
                            const preferRemote = isFreshSignIn || ((remoteBundle.explicitModifiedAt || rows[0].updated_at || 0) > (localBundle.explicitModifiedAt || 0));
                            const mergedBundle = mergeRemoteAndLocalBundles(remoteBundle, localBundle, preferRemote);
                            applyPersonalSettingsFromBundle(mergedBundle, false, true);
                            syncBundleToSqlTables(mergedBundle);
                            localBundle = mergedBundle;
                        }
                        const postResp = await fetch(LEXFLOW_SUPABASE_REST_URL, {
                            method: 'POST',
                            headers: Object.assign({}, headers, { 'Prefer': 'resolution=merge-duplicates' }),
                            body: JSON.stringify({
                                account_id: acctId,
                                email: currentSignedInAccount.email,
                                payload: localBundle,
                                updated_at: Date.now()
                            })
                        });
                        if (postResp.ok) {
                            cloudSyncedOk = true;
                        }
                    } else if (getResp.status === 404) {
                        tableMissingWarning = true;
                    }
                } catch (e) {}
            }

            const badge = document.getElementById('sqlDbStatusBadge');
            const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            if (cloudSyncedOk) {
                if (badge) {
                    badge.innerHTML = '<i class="fa-solid fa-cloud-check mr-1"></i>Supabase Cloud Connected';
                }
                if (lastSyncEl) {
                    lastSyncEl.textContent = `Synced with Supabase Cloud (LexFlow) at ${timeStr}`;
                }
                if (isManual) {
                    const projCount = Object.keys(localBundle.catalog || {}).length;
                    showSettingsSyncStatus(
                        `Connected to Supabase (${currentSignedInAccount.email}) — synced border theme (${localBundle.settings.borderColor}), ${projCount} project(s), and notes across all browsers!`
                    );
                }
            } else if (tableMissingWarning) {
                if (lastSyncEl) {
                    lastSyncEl.textContent = `Supabase connected — run the lexflow_sync table SQL in your Supabase SQL Editor to finish table setup`;
                }
                if (isManual) {
                    showSettingsSyncStatus(
                        `Supabase key verified! Please make sure you clicked green "Run" on the CREATE TABLE public.lexflow_sync query in your Supabase SQL Editor.`
                    );
                }
            } else {
                if (lastSyncEl) {
                    lastSyncEl.textContent = `Saved locally at ${timeStr} (Supabase sync will retry when online)`;
                }
                if (isManual) {
                    showSettingsSyncStatus(`Signed in as ${currentSignedInAccount.email} — settings and projects saved.`);
                }
            }
        }

        function openSettingsModal() {
            updateSettingsModalBadges();
            updateSqlAccountUI();
            const modal = document.getElementById('settingsModal');
            if (modal) modal.classList.remove('hidden');
        }

        function closeSettingsModal() {
            const modal = document.getElementById('settingsModal');
            if (modal) modal.classList.add('hidden');
        }

        function updateSettingsModalBadges() {
            const isDark = document.documentElement.classList.contains('dark');
            const themeBadge = document.getElementById('settingsThemeStateBadge');
            if (themeBadge) {
                themeBadge.textContent = isDark ? 'Dark Glass' : 'Light Glass';
                themeBadge.className = isDark
                    ? 'px-2.5 py-1 rounded-full font-bold bg-indigo-950 text-indigo-300 border border-indigo-700'
                    : 'px-2.5 py-1 rounded-full font-bold bg-amber-100 text-amber-800 border border-amber-300';
            }
            const tfBadge = document.getElementById('settingsTextFlowStateBadge');
            if (tfBadge) {
                tfBadge.textContent = isTextFlowHidden ? 'Hidden' : 'Shown';
                tfBadge.className = isTextFlowHidden
                    ? 'px-2.5 py-1 rounded-full font-bold bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300'
                    : 'px-2.5 py-1 rounded-full font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300';
            }
            const arrBadge = document.getElementById('settingsSubArrowsStateBadge');
            if (arrBadge) {
                arrBadge.textContent = isSubordinationArrowsHidden ? 'Hidden' : 'Shown';
                arrBadge.className = isSubordinationArrowsHidden
                    ? 'px-2.5 py-1 rounded-full font-bold bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300'
                    : 'px-2.5 py-1 rounded-full font-bold bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300';
            }
            const lblBadge = document.getElementById('settingsRelLabelsStateBadge');
            if (lblBadge) {
                lblBadge.textContent = isRelationLabelsHidden ? 'Hidden' : 'Shown';
                lblBadge.className = isRelationLabelsHidden
                    ? 'px-2.5 py-1 rounded-full font-bold bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300'
                    : 'px-2.5 py-1 rounded-full font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300';
            }
            const sfBadge = document.getElementById('settingsSubFocusStateBadge');
            if (sfBadge) {
                sfBadge.textContent = isSubordinateHoverFocusEnabled ? 'On' : 'Off';
                sfBadge.className = isSubordinateHoverFocusEnabled
                    ? 'px-2.5 py-1 rounded-full font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                    : 'px-2.5 py-1 rounded-full font-bold bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-gray-400';
            }
            const hgBadge = document.getElementById('settingsHingeStateBadge');
            if (hgBadge) {
                hgBadge.textContent = isHingeWordGuideActive ? 'On' : 'Off';
                hgBadge.className = isHingeWordGuideActive
                    ? 'px-2.5 py-1 rounded-full font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                    : 'px-2.5 py-1 rounded-full font-bold bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-gray-400';
            }
            const hexBadge = document.getElementById('settingsActiveBorderHexBadge');
            if (hexBadge) {
                hexBadge.textContent = currentAppBorderColor === 'classic' ? 'Classic Frosted' : currentAppBorderColor;
            }
        }

        function toggleToolsSidebar() {
            const sidebar = document.getElementById('toolsSidebar');
            if (!sidebar) return;
            sidebar.classList.toggle('sidebar-collapsed');
            setTimeout(() => {
                syncOverlayControls();
            }, 280);
        }

        function setAppBorderColor(colorVal, persistNow = true) {
            currentAppBorderColor = colorVal || '#3b82f6';
            const root = document.documentElement;
            const customInput = document.getElementById('customAppBorderColorInput');
            try { localStorage.setItem('lexflow_border_color', currentAppBorderColor); } catch (e) {}

            document.querySelectorAll('[data-border-swatch]').forEach(btn => {
                const isMatch = btn.dataset.borderSwatch.toLowerCase() === String(currentAppBorderColor).toLowerCase();
                btn.classList.toggle('active-swatch', isMatch);
                btn.classList.toggle('ring-2', isMatch);
                btn.classList.toggle('ring-offset-2', isMatch);
                btn.classList.toggle('ring-indigo-500', isMatch);
            });

            if (!colorVal || colorVal === 'classic') {
                root.style.setProperty('--app-border-solid', '#6366f1');
                root.style.setProperty('--app-border-light', 'rgba(255, 255, 255, 0.92)');
                root.style.setProperty('--app-border-dark', 'rgba(148, 163, 184, 0.34)');
                root.style.setProperty('--app-border-sub-light', 'rgba(255, 255, 255, 0.88)');
                root.style.setProperty('--app-border-sub-dark', 'rgba(148, 163, 184, 0.28)');
                root.style.setProperty('--app-border-glow', 'rgba(99, 102, 241, 0.08)');
            } else {
                if (customInput && /^#[0-9a-fA-F]{6}$/.test(colorVal)) {
                    customInput.value = colorVal;
                }
                root.style.setProperty('--app-border-solid', colorVal);
                root.style.setProperty('--app-border-light', hexToRgba(colorVal, 0.82));
                root.style.setProperty('--app-border-dark', hexToRgba(colorVal, 0.75));
                root.style.setProperty('--app-border-sub-light', hexToRgba(colorVal, 0.62));
                root.style.setProperty('--app-border-sub-dark', hexToRgba(colorVal, 0.56));
                root.style.setProperty('--app-border-glow', hexToRgba(colorVal, 0.24));
            }

            updateSettingsModalBadges();
            if (persistNow) {
                markExplicitUserModification();
                saveUniversalProfileState();
                if (lexFlowSqlDb && lexFlowSqlEngineReady) {
                    try {
                        const safeCol = String(currentAppBorderColor).replace(/'/g, "''");
                        lexFlowSqlDb.run(`UPDATE lexflow_user_settings SET border_color = '${safeCol}', updated_at = ${Date.now()}`);
                        persistSqlBinaryToStorage();
                    } catch (e) {}
                }
            }
        }

        function toggleTheme() {
            const html = document.documentElement;
            const themeIcon = document.getElementById('themeIcon');
            html.classList.toggle('dark');
            const isDark = html.classList.contains('dark');
            try { localStorage.setItem('lexflow_theme_v2', isDark ? 'dark' : 'light'); } catch (e) {}
            if (themeIcon) themeIcon.className = isDark ? "fa-solid fa-moon text-indigo-400 w-4 text-center" : "fa-solid fa-sun text-amber-500 w-4 text-center";
            markExplicitUserModification();
            updateSettingsModalBadges();
            saveUniversalProfileState();
        }

