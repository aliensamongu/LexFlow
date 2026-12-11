/* ============================================================================
 * LexFlow SBLGNT & WLC Vocabulary & Reader's Parsing Sheet Studio
 * (js/lexflow-vocab-sheet.js)
 *
 * 100% Open-Licensed Base Texts & Morphological Parsing:
 * - New Testament: SBLGNT (CC BY 4.0) + MorphGNT Parsing/Lemmas (CC BY-SA 3.0)
 * - Old Testament: WLC + OpenScriptures MorphHB Parsing/Strong's (CC BY 4.0 / PD)
 * - Glosses: Strong's Greek & Hebrew Dictionaries (Public Domain)
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfVocabSheetLoaded) return;
    window.__lfVocabSheetLoaded = true;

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

    const MORPHGNT_FILES = [
        '61-Mt-morphgnt.txt', '62-Mk-morphgnt.txt', '63-Lk-morphgnt.txt', '64-Jn-morphgnt.txt',
        '65-Ac-morphgnt.txt', '66-Ro-morphgnt.txt', '67-1Co-morphgnt.txt', '68-2Co-morphgnt.txt',
        '69-Ga-morphgnt.txt', '70-Eph-morphgnt.txt', '71-Php-morphgnt.txt', '72-Col-morphgnt.txt',
        '73-1Th-morphgnt.txt', '74-2Th-morphgnt.txt', '75-1Ti-morphgnt.txt', '76-2Ti-morphgnt.txt',
        '77-Tit-morphgnt.txt', '78-Phm-morphgnt.txt', '79-Heb-morphgnt.txt', '80-Jas-morphgnt.txt',
        '81-1Pe-morphgnt.txt', '82-2Pe-morphgnt.txt', '83-1Jn-morphgnt.txt', '84-2Jn-morphgnt.txt',
        '85-3Jn-morphgnt.txt', '86-Jud-morphgnt.txt', '87-Re-morphgnt.txt'
    ];

    const OSIS_OT_CODES = [
        'Gen', 'Exod', 'Lev', 'Num', 'Deut', 'Josh', 'Judg', 'Ruth', '1Sam', '2Sam',
        '1Kgs', '2Kgs', '1Chr', '2Chr', 'Ezra', 'Neh', 'Esth', 'Job', 'Ps', 'Prov',
        'Eccl', 'Song', 'Isa', 'Jer', 'Lam', 'Ezek', 'Dan', 'Hos', 'Joel', 'Amos',
        'Obad', 'Jonah', 'Mic', 'Nah', 'Hab', 'Zeph', 'Hag', 'Zech', 'Mal'
    ];

    // Fast high-frequency Greek NT seed table (used immediately until exact 27-book SBLGNT index finishes caching)
    const GREEK_HIGH_FREQ_SEED = {
        'ο': 19867, 'και': 9018, 'αυτος': 5597, 'συ': 2907, 'δε': 2792, 'εν': 2752, 'εγω': 2666, 'ειμι': 2462,
        'λεγω': 2354, 'εις': 1767, 'ου': 1606, 'ος': 1408, 'ουτος': 1388, 'θεος': 1317, 'οτι': 1296, 'πας': 1243,
        'μη': 1042, 'γαρ': 1041, 'ιησους': 917, 'εκ': 914, 'επι': 890, 'κυριος': 717, 'εχω': 708, 'προς': 700,
        'γινομαι': 669, 'δια': 667, 'ινα': 663, 'απο': 646, 'αλλα': 638, 'ερχομαι': 634, 'ποιεω': 568, 'τις': 555,
        'ανθρωπος': 550, 'χριστος': 529, 'ως': 504, 'ει': 502, 'ουν': 499, 'κατα': 473, 'μετα': 469, 'οραω': 454,
        'ακουω': 428, 'πολυς': 416, 'διδωμι': 415, 'πατηρ': 413, 'ημερα': 389, 'πνευμα': 379, 'υιος': 377, 'εαν': 351,
        'η': 343, 'αδελφος': 343, 'περι': 333, 'λογος': 330, 'εαυτου': 319, 'οιδα': 318, 'λαλεω': 296, 'ουρανος': 273,
        'μαθητης': 261, 'λαμβανω': 258, 'γη': 250, 'μεγας': 243, 'πιστις': 243, 'πιστευω': 241, 'ουδεις': 234,
        'αγιος': 233, 'αποκρινομαι': 231, 'ονομα': 231, 'γινωσκω': 222, 'υπο': 220, 'εξερχομαι': 218, 'ανηρ': 216,
        'γυνη': 215, 'τε': 215, 'δυναμαι': 210, 'θελω': 208, 'ουτως': 208, 'ιδου': 200, 'ιουδαιος': 195, 'εισερχομαι': 194,
        'παρα': 194, 'γραφω': 191, 'κοσμος': 186, 'καθως': 182, 'μεν': 179, 'χειρ': 177, 'ευρισκω': 176, 'οχλος': 175,
        'αμαρτια': 173, 'εργον': 169, 'δοξα': 166, 'πολις': 163, 'βασιλεια': 162, 'εθνος': 162, 'τοτε': 160,
        'παυλος': 158, 'καρδια': 156, 'πετρος': 156, 'ιστημι': 155, 'αλλος': 155, 'χαρις': 155, 'πορευομαι': 153,
        'υπερ': 150, 'καλεω': 148, 'νυν': 147, 'σαρξ': 147, 'εως': 146, 'προφητης': 144, 'αγαπαω': 143, 'λαος': 142,
        'σωμα': 142, 'παλιν': 141, 'ζαω': 140, 'φωνη': 139, 'δυο': 135, 'ζωη': 135, 'βλεπω': 132, 'αποστελλω': 132,
        'αμην': 129, 'νεκρος': 128, 'συν': 128, 'δουλος': 124, 'οταν': 123, 'αιων': 122, 'αρχιερευς': 122,
        'βαλλω': 122, 'θανατος': 120, 'δυναμις': 119, 'παραδιδωμι': 119, 'μενω': 118, 'απερχομαι': 117, 'ζητεω': 117,
        'αγαπη': 116, 'βασιλευς': 115, 'εκκλησια': 114, 'ιδιος': 114, 'κρινω': 114, 'οικος': 114, 'αποθνησκω': 111,
        'οσος': 110, 'αληθεια': 109, 'μελλω': 109, 'ολος': 109, 'παρακαλεω': 109, 'ανιστημι': 108, 'σωζω': 106,
        'ωρα': 106, 'οτε': 103, 'πως': 103, 'αγαθος': 102, 'εξουσια': 102, 'καλος': 100, 'οφθαλμος': 100, 'αιρω': 101,
        'δει': 101, 'οδος': 101, 'αλλων': 100, 'αλληλων': 100, 'φαινω': 31, 'τηρεω': 70, 'καθαριζω': 31
    };

    // Fast high-frequency Hebrew OT Strong's seed table (>100× in OT)
    const HEBREW_HIGH_FREQ_SEED = {
        'H3068': 6828, 'H559': 5316, 'H1121': 4941, 'H430': 2602, 'H4428': 2530, 'H776': 2504, 'H3117': 2301,
        'H376': 2188, 'H6440': 2126, 'H1004': 2055, 'H5971': 1869, 'H3027': 1627, 'H1697': 1454, 'H1': 1211,
        'H3478': 2507, 'H5869': 887, 'H5892': 1092, 'H6213': 2632, 'H935': 2592, 'H5414': 2014, 'H1980': 1554,
        'H7200': 1313, 'H8085': 1165, 'H1696': 1136, 'H3427': 1088, 'H3318': 1069, 'H7725': 1058, 'H3947': 965,
        'H3045': 947, 'H5927': 890, 'H7971': 847, 'H4191': 845, 'H398': 816, 'H7121': 736, 'H5375': 654,
        'H6965': 628, 'H7760': 586, 'H5975': 521, 'H5315': 755, 'H3820': 601, 'H7307': 378, 'H8034': 864,
        'H8141': 876, 'H6963': 506, 'H5650': 800, 'H802': 781, 'H251': 629, 'H1323': 587, 'H1961': 3576,
        'H3605': 5415, 'H853': 10978, 'H834': 5503, 'H3588': 4487, 'H5921': 5777, 'H413': 5518, 'H3808': 5188,
        'H4480': 7592, 'H5704': 1263, 'H5973': 1048, 'H2009': 1060, 'H2088': 1178, 'H1931': 1395, 'H589': 874,
        'H859': 749, 'H1992': 559, 'H7227': 478, 'H2896': 559, 'H1419': 527, 'H259': 976, 'H8147': 769,
        'H7969': 605, 'H1870': 706, 'H4325': 585, 'H8064': 421, 'H784': 376, 'H2719': 413, 'H4725': 401,
        'H1471': 558, 'H3548': 750, 'H5030': 316, 'H1285': 287, 'H8451': 220, 'H2617': 248, 'H7965': 237,
        'H3519': 200, 'H6944': 468, 'H6666': 157, 'H4941': 425, 'H8104': 468, 'H1288': 330, 'H157': 208
    };

    const VOCAB_DB_NAME = 'LexFlowVocabSheetV1';
    const EXCLUDED_STORAGE_KEY = 'lexflow_vocab_excluded_v1';
    const HIDE_EXCLUDED_STORAGE_KEY = 'lexflow_vocab_hide_excluded_v1';
    const EXPORT_EXCLUDED_MODE_KEY = 'lexflow_vocab_export_excluded_mode_v1';
    const memStore = new Map();

    function loadSavedExcludedSet() {
        try {
            const raw = localStorage.getItem(EXCLUDED_STORAGE_KEY);
            if (raw) {
                const arr = JSON.parse(raw);
                if (Array.isArray(arr)) return new Set(arr.filter(Boolean));
            }
        } catch (e) {}
        return new Set();
    }

    function saveExcludedSet(setObj) {
        try {
            localStorage.setItem(EXCLUDED_STORAGE_KEY, JSON.stringify(Array.from(setObj)));
        } catch (e) {}
    }

    function getExclusionKey(isOt, lemmaKey) {
        return `${isOt ? 'heb' : 'grk'}:${lemmaKey}`;
    }

    const state = {
        bookNum: 65,       // Jude default if nothing active
        chapter: 1,
        startVerse: 1,
        endVerse: 25,
        maxVerseInChapter: 25,
        activeTab: 'vocab',     // 'vocab' | 'parsing'
        freqMax: 0,             // 0 = All, 50, 30, 15, 5, 1
        posFilter: 'all',       // 'all' | 'content' | 'Verb' | 'Noun' | 'AdjAdv'
        sortBy: 'appearance',   // 'appearance' | 'rare' | 'freq' | 'alpha'
        hideGlosses: false,
        hideParsing: false,
        excludedSet: loadSavedExcludedSet(),
        hideExcluded: (function () { try { return localStorage.getItem(HIDE_EXCLUDED_STORAGE_KEY) === 'true'; } catch (e) { return false; } })(),
        exportExcludedMode: (function () { try { return localStorage.getItem(EXPORT_EXCLUDED_MODE_KEY) || 'hide'; } catch (e) { return 'hide'; } })(), // 'hide' | 'strike' | 'show'
        searchFilter: '',
        ntFreqMap: null,
        otFreqMap: null,
        isIndexingCorpus: false,
        lastTokens: [],
        lastVocabRows: [],
        lastAllVocabRows: [],
        lastVerseGroups: [],
        lastAllVerseGroups: [],
        reqToken: ''
    };

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function normGreek(s) {
        return String(s || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/ς/g, 'σ')
            .replace(/[^\u0370-\u03ff\u1f00-\u1fff]/g, '');
    }

    function normHebrewCons(s) {
        return String(s || '')
            .normalize('NFD')
            .replace(/[\u0591-\u05C7]/g, '')
            .replace(/[^\u05D0-\u05EA]/g, '');
    }

    function openVocabDb() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(VOCAB_DB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('store')) db.createObjectStore('store');
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = (e) => reject(e.target.error);
        });
    }

    async function idbGet(key) {
        if (memStore.has(key)) return memStore.get(key);
        try {
            const db = await openVocabDb();
            const val = await new Promise((resolve) => {
                const tx = db.transaction('store', 'readonly');
                const r = tx.objectStore('store').get(key);
                r.onsuccess = () => resolve(r.result || null);
                r.onerror = () => resolve(null);
            });
            if (val !== null) memStore.set(key, val);
            return val;
        } catch (e) {
            return null;
        }
    }

    async function idbSet(key, val) {
        memStore.set(key, val);
        try {
            const db = await openVocabDb();
            await new Promise((resolve) => {
                const tx = db.transaction('store', 'readwrite');
                tx.objectStore('store').put(val, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) {}
    }

    /* =========================================================================
       MORPHOLOGY DECODERS (SBLGNT / MorphGNT & WLC / MorphHB)
       ========================================================================= */
    function decodeGreekMorphDetailed(morphRaw) {
        const parts = String(morphRaw || '').split(':');
        const posCode = (parts[0] || '').trim();
        const parseCode = (parts[1] || '').trim();

        const posMap = {
            'V-': 'Verb', 'N-': 'Noun', 'A-': 'Adjective', 'D-': 'Adverb',
            'P-': 'Preposition', 'C-': 'Conjunction', 'RA': 'Article',
            'RD': 'Demonstrative Pronoun', 'RI': 'Interrogative/Indef. Pronoun',
            'RP': 'Personal Pronoun', 'RR': 'Relative Pronoun', 'X-': 'Particle', 'I-': 'Interjection'
        };
        const shortPosMap = {
            'V-': 'V', 'N-': 'N', 'A-': 'Adj', 'D-': 'Adv', 'P-': 'Prep', 'C-': 'Conj',
            'RA': 'Art', 'RD': 'Dem', 'RI': 'Indef', 'RP': 'Pron', 'RR': 'Rel', 'X-': 'Part', 'I-': 'Interj'
        };

        const pos = posMap[posCode] || 'Word';
        const posGroup = (posCode === 'V-') ? 'Verb'
            : (posCode === 'N-') ? 'Noun'
            : (posCode === 'A-' || posCode === 'D-') ? 'AdjAdv'
            : 'Function';
        const isFunctionWord = ['RA', 'C-', 'P-', 'RP', 'RD', 'RR', 'RI', 'X-'].includes(posCode);

        const tenseMap = { P: 'Present', I: 'Imperfect', F: 'Future', A: 'Aorist', X: 'Perfect', Y: 'Pluperfect' };
        const voiceMap = { A: 'Active', M: 'Middle', P: 'Passive' };
        const moodMap  = { I: 'Indicative', D: 'Imperative', S: 'Subjunctive', O: 'Optative', N: 'Infinitive', P: 'Participle' };
        const caseMap  = { N: 'Nominative', G: 'Genitive', D: 'Dative', A: 'Accusative', V: 'Vocative' };
        const numMap   = { S: 'Singular', P: 'Plural' };
        const genMap   = { M: 'Masculine', F: 'Feminine', N: 'Neuter' };
        const persMap  = { '1': '1st', '2': '2nd', '3': '3rd' };

        const tShort = { P: 'Pres', I: 'Impf', F: 'Fut', A: 'Aor', X: 'Perf', Y: 'Plup' };
        const vShort = { A: 'Act', M: 'Mid', P: 'Pass' };
        const mShort = { I: 'Ind', D: 'Impv', S: 'Subj', O: 'Opt', N: 'Inf', P: 'Ptcp' };
        const cShort = { N: 'Nom', G: 'Gen', D: 'Dat', A: 'Acc', V: 'Voc' };
        const nShort = { S: 'Sg', P: 'Pl' };
        const gShort = { M: 'Masc', F: 'Fem', N: 'Neut' };

        const fullBits = [pos];
        const compactBits = [shortPosMap[posCode] || posCode || 'W'];

        if (parseCode && parseCode.length >= 7) {
            const [pC, tC, vC, mC, cC, nC, gC] = parseCode;
            if (tenseMap[tC]) { fullBits.push(tenseMap[tC]); compactBits.push(tShort[tC]); }
            if (voiceMap[vC]) { fullBits.push(voiceMap[vC]); compactBits.push(vShort[vC]); }
            if (moodMap[mC])  { fullBits.push(moodMap[mC]);  compactBits.push(mShort[mC]); }
            if (persMap[pC])  { fullBits.push(persMap[pC] + ' Pers.'); compactBits.push(pC); }
            if (caseMap[cC])  { fullBits.push(caseMap[cC]);  compactBits.push(cShort[cC]); }
            if (genMap[gC])   { fullBits.push(genMap[gC]);   compactBits.push(gShort[gC]); }
            if (numMap[nC])   { fullBits.push(numMap[nC]);   compactBits.push(nShort[nC]); }
        }

        return {
            pos,
            posGroup,
            isFunctionWord,
            compact: compactBits.join(' '),
            full: fullBits.join(' · ')
        };
    }

    function decodeHebrewMorphDetailed(morphRaw) {
        const clean = String(morphRaw || '').replace(/^[HA]/, '');
        const segs = clean.split('/').filter(Boolean);
        const mainSeg = segs.length ? segs[segs.length - 1] : '';
        const prefixes = [];
        segs.slice(0, -1).forEach((s) => {
            if (s.startsWith('C')) prefixes.push('Conj');
            else if (s.startsWith('R')) prefixes.push('Prep');
            else if (s.startsWith('Td')) prefixes.push('Art');
            else if (s.startsWith('T')) prefixes.push('Part');
        });

        let pos = 'Word';
        let posGroup = 'Function';
        let isFunctionWord = false;
        const fullBits = [];
        const compactBits = [];

        if (mainSeg) {
            const c0 = mainSeg[0];
            if (c0 === 'V') {
                pos = 'Verb';
                posGroup = 'Verb';
                const stems = { q: 'Qal', N: 'Niphal', p: 'Piel', P: 'Pual', h: 'Hiphil', H: 'Hophal', t: 'Hithpael', o: 'Polel', O: 'Polal', M: 'Poal', r: 'Hithpolel' };
                const forms = { p: 'Perfect', q: 'Weqatal (Perf)', i: 'Imperfect', w: 'Wayyiqtol (Impf)', v: 'Imperative', r: 'Active Participle', s: 'Passive Participle', a: 'Infinitive Absolute', c: 'Infinitive Construct', j: 'Jussive', h: 'Cohortative' };
                const fShort = { p: 'Perf', q: 'Weq', i: 'Impf', w: 'Wayy', v: 'Impv', r: 'Ptcp', s: 'Pass.Ptcp', a: 'Inf.Abs', c: 'Inf.Cst', j: 'Juss', h: 'Coh' };
                const st = stems[mainSeg[1]] || '';
                const fm = forms[mainSeg[2]] || '';
                const fs = fShort[mainSeg[2]] || '';
                fullBits.push('Verb');
                if (st) { fullBits.push(st); compactBits.push(st); }
                if (fm) { fullBits.push(fm); compactBits.push(fs); }
                const rest = mainSeg.slice(3);
                const pgn = [];
                if (rest.includes('1')) { fullBits.push('1st Pers.'); pgn.push('1'); }
                else if (rest.includes('2')) { fullBits.push('2nd Pers.'); pgn.push('2'); }
                else if (rest.includes('3')) { fullBits.push('3rd Pers.'); pgn.push('3'); }
                if (rest.includes('m')) { fullBits.push('Masc.'); pgn.push('m'); }
                else if (rest.includes('f')) { fullBits.push('Fem.'); pgn.push('f'); }
                else if (rest.includes('c') && !rest.endsWith('c')) { fullBits.push('Common'); pgn.push('c'); }
                if (rest.includes('s')) { fullBits.push('Sg.'); pgn.push('s'); }
                else if (rest.includes('p')) { fullBits.push('Pl.'); pgn.push('p'); }
                if (pgn.length) compactBits.push(pgn.join(''));
            } else if (c0 === 'N') {
                pos = mainSeg[1] === 'p' ? 'Proper Noun' : 'Noun';
                posGroup = 'Noun';
                fullBits.push(pos);
                compactBits.push(mainSeg[1] === 'p' ? 'N.Pr' : 'N');
                const rest = mainSeg.slice(2);
                const sub = [];
                if (rest.includes('m')) { fullBits.push('Masc.'); sub.push('m'); }
                else if (rest.includes('f')) { fullBits.push('Fem.'); sub.push('f'); }
                if (rest.includes('s')) { fullBits.push('Sg.'); sub.push('s'); }
                else if (rest.includes('p')) { fullBits.push('Pl.'); sub.push('p'); }
                else if (rest.includes('d')) { fullBits.push('Dual'); sub.push('d'); }
                if (rest.endsWith('c')) { fullBits.push('Construct'); sub.push('cst'); }
                else if (rest.endsWith('a')) { fullBits.push('Absolute'); sub.push('abs'); }
                if (sub.length) compactBits.push(sub.join('.'));
            } else if (c0 === 'A') {
                pos = 'Adjective'; posGroup = 'AdjAdv';
                fullBits.push('Adjective'); compactBits.push('Adj');
                const rest = mainSeg.slice(2);
                if (rest.includes('m')) { fullBits.push('Masc.'); compactBits.push('m'); }
                if (rest.includes('f')) { fullBits.push('Fem.'); compactBits.push('f'); }
                if (rest.includes('s')) { fullBits.push('Sg.'); compactBits.push('s'); }
                if (rest.includes('p')) { fullBits.push('Pl.'); compactBits.push('p'); }
            } else if (c0 === 'D') {
                pos = 'Adverb'; posGroup = 'AdjAdv';
                fullBits.push('Adverb'); compactBits.push('Adv');
            } else if (c0 === 'R') {
                pos = 'Preposition'; isFunctionWord = true;
                fullBits.push('Preposition'); compactBits.push('Prep');
            } else if (c0 === 'C') {
                pos = 'Conjunction'; isFunctionWord = true;
                fullBits.push('Conjunction'); compactBits.push('Conj');
            } else if (c0 === 'P') {
                pos = 'Pronoun'; isFunctionWord = true;
                fullBits.push('Pronoun'); compactBits.push('Pron');
            } else if (c0 === 'T') {
                pos = mainSeg[1] === 'o' ? 'Direct Obj. Marker' : (mainSeg[1] === 'd' ? 'Article' : 'Particle');
                isFunctionWord = true;
                fullBits.push(pos); compactBits.push(mainSeg[1] === 'o' ? 'Obj' : 'Part');
            } else {
                fullBits.push(morphRaw || 'Hebrew Word');
                compactBits.push(morphRaw || 'W');
            }
        }

        const prefLabel = prefixes.length ? `${prefixes.join('+')}+` : '';
        return {
            pos,
            posGroup,
            isFunctionWord,
            compact: prefLabel + (compactBits.join(' ') || 'W'),
            full: (prefixes.length ? `[${prefixes.join(' + ')}] ` : '') + (fullBits.join(' · ') || 'Hebrew Word')
        };
    }

    function lookupLexiconInfo(isOt, surface, lemma, strongsHint) {
        if (!isOt) {
            if (typeof window.resolveGreekSurfaceWord === 'function') {
                const r = window.resolveGreekSurfaceWord(surface, lemma, strongsHint || '');
                if (r && (r.strongs || r.gloss)) {
                    const cleanGloss = cleanShortGloss(r.gloss || '');
                    return {
                        strongs: r.strongs || strongsHint || '',
                        lemma: lemma || r.lemma || surface,
                        translit: r.translit || '',
                        gloss: cleanGloss
                    };
                }
            }
            return { strongs: strongsHint || '', lemma: lemma || surface, translit: '', gloss: '' };
        } else {
            if (typeof window.resolveHebrewSurfaceWord === 'function') {
                const r = window.resolveHebrewSurfaceWord(surface, strongsHint || '');
                if (r && (r.strongs || r.gloss)) {
                    const cleanGloss = cleanShortGloss(r.gloss || '');
                    return {
                        strongs: r.strongs || strongsHint || '',
                        lemma: r.lemma || surface,
                        translit: r.translit || '',
                        gloss: cleanGloss
                    };
                }
            }
            return { strongs: strongsHint || '', lemma: lemma || surface, translit: '', gloss: '' };
        }
    }

    function cleanShortGloss(raw) {
        if (!raw) return '';
        let s = String(raw)
            .replace(/^[:\s-]+/, '')
            .replace(/\s+/g, ' ')
            .trim();
        const parts = s.split(/;|,\s*/).map(p => p.trim()).filter(Boolean);
        const dedup = [];
        parts.forEach((p) => {
            if (dedup.length < 4 && !dedup.some(d => d.toLowerCase() === p.toLowerCase())) {
                dedup.push(p);
            }
        });
        let out = dedup.join(', ');
        if (out.length > 76) out = out.slice(0, 73).trim() + '…';
        return out;
    }

    /* =========================================================================
       DATA LOADERS (SBLGNT/MorphGNT + WLC/MorphHB + EXACT CORPUS FREQUENCIES)
       ========================================================================= */
    async function loadBookMorphTokens(bookNum) {
        const isOt = bookNum <= 39;
        if (!isOt) {
            if (typeof window.fetchGreekNtBookVerses === 'function') {
                const verses = await window.fetchGreekNtBookVerses(bookNum);
                const tokMap = window.scriptureDataCache && window.scriptureDataCache.srgntVerseTokensMap;
                if (verses && verses.length && tokMap) {
                    return { verses, tokMap };
                }
            }
            // Standalone fallback directly from MorphGNT/SBLGNT CDN
            const fileName = MORPHGNT_FILES[bookNum - 40];
            const cacheKey = `vs_morphgnt_${bookNum}`;
            let parsed = await idbGet(cacheKey);
            if (!parsed && fileName) {
                const res = await fetch(`https://cdn.jsdelivr.net/gh/morphgnt/sblgnt@master/${fileName}`);
                if (res.ok) {
                    const txt = await res.text();
                    parsed = parseRawMorphGnt(txt, bookNum);
                    await idbSet(cacheKey, parsed);
                }
            }
            if (parsed) {
                const tokMap = new Map(Object.entries(parsed.tokens || {}));
                return { verses: parsed.verses || [], tokMap };
            }
            return { verses: [], tokMap: new Map() };
        } else {
            if (typeof window.fetchHebrewBookVerses === 'function') {
                const verses = await window.fetchHebrewBookVerses(bookNum);
                const tokMap = window.scriptureDataCache && window.scriptureDataCache.wlcVerseTokensMap;
                if (verses && verses.length && tokMap) {
                    return { verses, tokMap };
                }
            }
            const osis = OSIS_OT_CODES[bookNum - 1];
            const cacheKey = `vs_morphhb_${bookNum}`;
            let parsed = await idbGet(cacheKey);
            if (!parsed && osis) {
                const res = await fetch(`https://cdn.jsdelivr.net/gh/openscriptures/morphhb@master/wlc/${osis}.xml`);
                if (res.ok) {
                    const xml = await res.text();
                    parsed = parseRawMorphHb(xml, bookNum);
                    await idbSet(cacheKey, parsed);
                }
            }
            if (parsed) {
                const tokMap = new Map(Object.entries(parsed.tokens || {}));
                return { verses: parsed.verses || [], tokMap };
            }
            return { verses: [], tokMap: new Map() };
        }
    }

    function parseRawMorphGnt(txt, bookNum) {
        const tokens = {};
        const versesMap = new Map();
        const lines = String(txt || '').split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
            const cols = lines[i].trim().split(/\s+/);
            if (cols.length < 7) continue;
            const c = parseInt(cols[0].slice(2, 4), 10) || 1;
            const v = parseInt(cols[0].slice(4, 6), 10) || 1;
            const vk = `${bookNum}_${c}_${v}`;
            if (!tokens[vk]) {
                tokens[vk] = [];
                versesMap.set(vk, { bookNum, chapter: c, verse: v, words: [] });
            }
            const surf = cols[4].replace(/[,.;··—\[\]]/g, '').trim();
            const lem = cols[6].replace(/[,.;··—\[\]]/g, '').trim();
            versesMap.get(vk).words.push(cols[3]);
            tokens[vk].push({
                surface: surf || cols[3],
                displaySurface: cols[3],
                lemma: lem || surf,
                morph: `${cols[1]}:${cols[2]}`,
                strongs: ''
            });
        }
        const verses = [];
        versesMap.forEach((o) => verses.push({ bookNum: o.bookNum, chapter: o.chapter, verse: o.verse, text: o.words.join(' ') }));
        return { verses, tokens };
    }

    function parseRawMorphHb(xmlText, bookNum) {
        const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
        const vNodes = Array.from(doc.getElementsByTagName('verse'));
        const tokens = {};
        const verses = [];
        vNodes.forEach((vn) => {
            const parts = (vn.getAttribute('osisID') || '').split('.');
            if (parts.length < 3) return;
            const c = parseInt(parts[1], 10) || 1;
            const v = parseInt(parts[2], 10) || 1;
            const vk = `${bookNum}_${c}_${v}`;
            const wNodes = Array.from(vn.getElementsByTagName('w'));
            const list = [];
            const txtArr = [];
            wNodes.forEach((w) => {
                const surf = (w.textContent || '').replace(/\//g, '').trim();
                if (!surf) return;
                const m = (w.getAttribute('lemma') || '').match(/(\d{1,4})/);
                list.push({ surface: surf, strongs: m ? ('H' + m[1]) : '', morph: w.getAttribute('morph') || '' });
                txtArr.push(surf);
            });
            if (list.length) {
                tokens[vk] = list;
                verses.push({ bookNum, chapter: c, verse: v, text: txtArr.join(' ') });
            }
        });
        return { verses, tokens };
    }

    async function loadCachedCorpusFreq(isOt) {
        if (!isOt) {
            if (state.ntFreqMap) return state.ntFreqMap;
            const cached = await idbGet('sblgnt_nt_exact_freq_v1');
            if (cached && Object.keys(cached).length > 3000) {
                state.ntFreqMap = cached;
                return cached;
            }
            return null;
        } else {
            if (state.otFreqMap) return state.otFreqMap;
            const cached = await idbGet('wlc_ot_exact_freq_v1');
            if (cached && Object.keys(cached).length > 3000) {
                state.otFreqMap = cached;
                return cached;
            }
            return null;
        }
    }

    async function buildExactCorpusFrequencyIndex(isOt, onProgress) {
        if (state.isIndexingCorpus) return;
        state.isIndexingCorpus = true;
        try {
            const counts = {};
            const startB = isOt ? 1 : 40;
            const endB = isOt ? 39 : 66;
            const totalBooks = endB - startB + 1;
            let done = 0;

            const batchSize = 9;
            for (let b0 = startB; b0 <= endB; b0 += batchSize) {
                const proms = [];
                for (let b = b0; b < Math.min(endB + 1, b0 + batchSize); b++) {
                    proms.push((async (bn) => {
                        const { verses, tokMap } = await loadBookMorphTokens(bn);
                        verses.forEach((v) => {
                            const vk = `${bn}_${v.chapter}_${v.verse}`;
                            const arr = tokMap.get(vk) || [];
                            arr.forEach((t) => {
                                const key = isOt
                                    ? (t.strongs || normHebrewCons(t.surface))
                                    : normGreek(t.lemma || t.surface);
                                if (key) counts[key] = (counts[key] || 0) + 1;
                            });
                        });
                        done++;
                        if (onProgress) onProgress(done, totalBooks);
                    })(b));
                }
                await Promise.all(proms);
            }

            if (!isOt) {
                state.ntFreqMap = counts;
                await idbSet('sblgnt_nt_exact_freq_v1', counts);
            } else {
                state.otFreqMap = counts;
                await idbSet('wlc_ot_exact_freq_v1', counts);
            }
        } finally {
            state.isIndexingCorpus = false;
        }
    }

    function getCorpusFrequency(isOt, lemmaKey, strongsCode) {
        if (!isOt) {
            if (state.ntFreqMap && state.ntFreqMap[lemmaKey]) {
                return { count: state.ntFreqMap[lemmaKey], exact: true };
            }
            if (GREEK_HIGH_FREQ_SEED[lemmaKey]) {
                return { count: GREEK_HIGH_FREQ_SEED[lemmaKey], exact: false };
            }
            return { count: null, exact: false };
        } else {
            const k = strongsCode || lemmaKey;
            if (state.otFreqMap && state.otFreqMap[k]) {
                return { count: state.otFreqMap[k], exact: true };
            }
            if (strongsCode && HEBREW_HIGH_FREQ_SEED[strongsCode]) {
                return { count: HEBREW_HIGH_FREQ_SEED[strongsCode], exact: false };
            }
            return { count: null, exact: false };
        }
    }

    function getActiveWorkspaceRange() {
        // 1. Check passageRefInput if user entered a range (e.g. "Ephesians 1:3-14")
        try {
            const inp = document.getElementById('passageRefInput');
            if (inp && inp.value.trim() && typeof window.parseScriptureReference === 'function') {
                const p = window.parseScriptureReference(inp.value.trim());
                if (p && p.bookNum) {
                    return {
                        bookNum: p.bookNum,
                        chapter: p.chapter || 1,
                        startVerse: p.startVerse || 1,
                        endVerse: p.endVerse || 200
                    };
                }
            }
        } catch (e) {}
        // 2. Fallback to top visible verse block
        try {
            if (typeof window.findTopVisibleVerseBlock === 'function') {
                const blk = window.findTopVisibleVerseBlock();
                if (blk && blk.dataset && blk.dataset.bookNum) {
                    return {
                        bookNum: parseInt(blk.dataset.bookNum, 10) || 65,
                        chapter: parseInt(blk.dataset.chapterNum || '1', 10) || 1,
                        startVerse: 1,
                        endVerse: 200
                    };
                }
            }
        } catch (e) {}
        return { bookNum: window.currentRenderedBookNum || 65, chapter: 1, startVerse: 1, endVerse: 200 };
    }

    /* =========================================================================
       STYLES & MODAL DOM
       ========================================================================= */
    function ensureStyles() {
        if (document.getElementById('lfVocabSheetStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfVocabSheetStyles';
        st.textContent = `
            #lfVocabSheetOverlay {
                position: fixed;
                inset: 0;
                z-index: 2147483582;
                background: rgba(15, 23, 42, 0.65);
                backdrop-filter: blur(4px);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 10px;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            }
            #lfVocabSheetOverlay.open { display: flex; }
            .lf-vs-dialog {
                width: min(1220px, 97vw);
                height: 92dvh;
                border-radius: 20px;
                background: #ffffff;
                color: #0f172a;
                border: 2px solid rgba(15, 118, 110, 0.48);
                box-shadow: 0 26px 70px rgba(15, 23, 42, 0.38);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            html.dark .lf-vs-dialog {
                background: #111827;
                color: #f3f4f6;
                border-color: rgba(45, 212, 191, 0.45);
            }
            .lf-vs-head {
                padding: 11px 16px;
                background: linear-gradient(135deg, rgba(240, 253, 250, 0.98), rgba(238, 242, 255, 0.95));
                border-bottom: 1px solid rgba(148, 163, 184, 0.28);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-shrink: 0;
            }
            html.dark .lf-vs-head {
                background: linear-gradient(135deg, #042f2e, #0f172a);
                border-bottom-color: #334155;
            }
            .lf-vs-controls {
                padding: 9px 16px;
                background: #f8fafc;
                border-bottom: 1px solid rgba(148, 163, 184, 0.24);
                display: flex;
                flex-direction: column;
                gap: 7px;
                flex-shrink: 0;
            }
            html.dark .lf-vs-controls {
                background: #18181b;
                border-bottom-color: #27272a;
            }
            .lf-vs-pill {
                padding: 4px 10px;
                border-radius: 999px;
                font-size: 11.5px;
                font-weight: 700;
                border: 1px solid rgba(148, 163, 184, 0.42);
                background: #ffffff;
                color: #334155;
                cursor: pointer;
                transition: all 0.12s ease;
                display: inline-flex;
                align-items: center;
                gap: 5px;
            }
            html.dark .lf-vs-pill {
                background: #27272a;
                color: #e2e8f0;
                border-color: #3f3f46;
            }
            .lf-vs-pill.active {
                background: #0f766e;
                border-color: #0f766e;
                color: #ffffff !important;
                box-shadow: 0 2px 8px rgba(15, 118, 110, 0.28);
            }
            .lf-vs-tab {
                padding: 6px 13px;
                border-radius: 999px;
                font-size: 12px;
                font-weight: 800;
                border: 1px solid rgba(148, 163, 184, 0.42);
                background: #ffffff;
                color: #334155;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            html.dark .lf-vs-tab { background: #27272a; color: #e4e4e7; border-color: #3f3f46; }
            .lf-vs-tab.active {
                background: #4f46e5;
                border-color: #4f46e5;
                color: #ffffff !important;
            }
            .lf-vs-select, .lf-vs-input {
                padding: 4px 8px;
                border-radius: 8px;
                font-size: 12px;
                font-weight: 700;
                border: 1px solid rgba(148, 163, 184, 0.45);
                background: #ffffff;
                color: #0f172a;
                outline: none;
            }
            html.dark .lf-vs-select, html.dark .lf-vs-input {
                background: #27272a;
                color: #f3f4f6;
                border-color: #3f3f46;
            }
            .lf-vs-body {
                flex: 1 1 0%;
                min-height: 0;
                overflow-y: auto;
                padding: 14px 16px;
            }
            .lf-vs-table {
                width: 100%;
                border-collapse: collapse;
                font-size: 12.5px;
            }
            .lf-vs-table th {
                text-align: left;
                padding: 8px 10px;
                font-size: 11px;
                text-transform: uppercase;
                letter-spacing: 0.04em;
                color: #475569;
                background: #f1f5f9;
                border-bottom: 2px solid #cbd5e1;
                position: sticky;
                top: 0;
                z-index: 2;
            }
            html.dark .lf-vs-table th {
                background: #1f2937;
                color: #cbd5e1;
                border-bottom-color: #374151;
            }
            .lf-vs-table td {
                padding: 8px 10px;
                border-bottom: 1px solid rgba(148, 163, 184, 0.22);
                vertical-align: middle;
            }
            .lf-vs-table tr:hover td {
                background: rgba(15, 118, 110, 0.05);
            }
            .lf-vs-blur {
                filter: blur(6px);
                user-select: none;
                cursor: pointer;
                transition: filter 0.15s ease;
                background: rgba(148, 163, 184, 0.14);
                border-radius: 5px;
                padding: 2px 5px;
                display: inline-block;
            }
            .lf-vs-blur.revealed {
                filter: none;
                user-select: text;
                background: transparent;
            }
            .lf-vs-verse-card {
                border-radius: 14px;
                border: 1px solid rgba(148, 163, 184, 0.30);
                background: #f8fafc;
                margin-bottom: 13px;
                overflow: hidden;
            }
            html.dark .lf-vs-verse-card {
                background: #1f2937;
                border-color: #374151;
            }
            .lf-vs-verse-head {
                padding: 10px 14px;
                background: rgba(255, 255, 255, 0.85);
                border-bottom: 1px solid rgba(148, 163, 184, 0.22);
            }
            html.dark .lf-vs-verse-head {
                background: rgba(17, 24, 39, 0.72);
                border-bottom-color: #374151;
            }
            .lf-vs-row-excluded td {
                opacity: 0.52;
                background: rgba(148, 163, 184, 0.08);
            }
            .lf-vs-row-excluded .lf-vs-strike-target {
                text-decoration: line-through;
                text-decoration-thickness: 2px;
                text-decoration-color: #ef4444;
            }
            .lf-vs-word-toggle {
                margin-top: 3px;
                padding: 1px 7px;
                border-radius: 999px;
                font-size: 10px;
                font-weight: 700;
                border: 1px solid rgba(148, 163, 184, 0.45);
                background: transparent;
                color: #64748b;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 4px;
                transition: all 0.12s ease;
            }
            .lf-vs-word-toggle:hover {
                border-color: #ef4444;
                color: #dc2626;
                background: rgba(239, 68, 68, 0.08);
            }
            .lf-vs-word-toggle.is-excluded {
                border-color: #10b981;
                color: #059669;
                background: rgba(16, 185, 129, 0.12);
                opacity: 1 !important;
            }
            html.dark .lf-vs-word-toggle {
                color: #94a3b8;
                border-color: #475569;
            }
            html.dark .lf-vs-word-toggle.is-excluded {
                color: #34d399;
                border-color: #059669;
                background: rgba(16, 185, 129, 0.18);
            }
            .lf-vs-pill.warn-active {
                background: #dc2626;
                border-color: #dc2626;
                color: #ffffff !important;
                box-shadow: 0 2px 8px rgba(220, 38, 38, 0.25);
            }
            .lf-vs-foot {
                padding: 9px 16px;
                background: #f8fafc;
                border-top: 1px solid rgba(148, 163, 184, 0.25);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                font-size: 11px;
                color: #475569;
                flex-shrink: 0;
            }
            html.dark .lf-vs-foot {
                background: #18181b;
                color: #94a3b8;
                border-top-color: #27272a;
            }
        `;
        document.head.appendChild(st);
    }

    function ensureModalDom() {
        let ov = document.getElementById('lfVocabSheetOverlay');
        if (ov) return ov;
        ensureStyles();

        ov = document.createElement('div');
        ov.id = 'lfVocabSheetOverlay';
        const bookOpts = BOOK_NAMES.slice(1).map((nm, i) => `<option value="${i + 1}">${escapeHtml(nm)}</option>`).join('');

        ov.innerHTML = `
            <div class="lf-vs-dialog" role="dialog" aria-modal="true" aria-label="SBLGNT and WLC Vocab and Parsing Sheet">
                <div class="lf-vs-head">
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#0f766e,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;">
                            <i class="fa-solid fa-list-check"></i>
                        </div>
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <strong style="font-size:15px;">Vocab &amp; Reader's Parsing Sheet</strong>
                                <span id="lfVsEditionBadge" style="padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800;background:#ccfbf1;color:#115e59;">SBLGNT (CC BY 4.0)</span>
                                <span id="lfVsSummaryBadge" style="padding:2px 9px;border-radius:999px;font-size:11px;font-weight:700;background:#e0e7ff;color:#3730a3;">0 words</span>
                            </div>
                            <div style="font-size:11px;opacity:0.74;">Built on SBLGNT / MorphGNT (NT) &amp; WLC / MorphHB (OT) &bull; Frequency-filtered vocabulary &amp; verse-by-verse parsing</div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <button type="button" id="lfVsBuildFreqBtn" class="lf-vs-pill" style="background:#eef2ff;color:#3730a3;border-color:#a5b4fc;" title="Index all 27 SBLGNT books (or 39 WLC books) once &amp; cache offline for 100% exact Testament-wide word counts">
                            <i class="fa-solid fa-database"></i><span id="lfVsBuildFreqLabel">Exact NT Counts</span>
                        </button>
                        <select id="lfVsExportModeSel" class="lf-vs-select" style="font-size:11px;padding:4px 7px;" title="Choose whether struck-through / excluded words are hidden or shown when exporting to PDF, Anki/CSV, or Clause Notes">
                            <option value="hide">Export: Hide Struck</option>
                            <option value="strike">Export: Show Struck</option>
                            <option value="show">Export: Show All</option>
                        </select>
                        <button type="button" id="lfVsPrintPdfBtn" class="lf-vs-pill" style="background:#0f766e;color:#fff;border-color:#0f766e;" title="Open clean print-ready PDF study sheet">
                            <i class="fa-solid fa-print"></i><span>Print / PDF</span>
                        </button>
                        <button type="button" id="lfVsCsvBtn" class="lf-vs-pill" title="Download UTF-8 CSV ready for Anki flashcards or Excel">
                            <i class="fa-solid fa-file-csv" style="color:#059669;"></i><span>Anki / CSV</span>
                        </button>
                        <button type="button" id="lfVsCloseBtn" style="border:none;background:transparent;font-size:19px;font-weight:800;cursor:pointer;color:inherit;padding:2px 8px;" title="Close (Esc)">✕</button>
                    </div>
                </div>

                <div class="lf-vs-controls">
                    <!-- Row 1: Passage Range & View Tabs -->
                    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                            <button type="button" class="lf-vs-tab active" data-vs-tab="vocab">
                                <i class="fa-solid fa-layer-group"></i><span>Vocabulary Sheet</span>
                            </button>
                            <button type="button" class="lf-vs-tab" data-vs-tab="parsing">
                                <i class="fa-solid fa-book-open-reader"></i><span>Reader's Parsing (Verse-by-Verse)</span>
                            </button>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;">
                            <select id="lfVsBookSel" class="lf-vs-select" title="Bible Book">${bookOpts}</select>
                            <label style="font-size:11px;font-weight:700;opacity:0.75;">Ch</label>
                            <select id="lfVsChapSel" class="lf-vs-select" style="width:62px;" title="Chapter"></select>
                            <label style="font-size:11px;font-weight:700;opacity:0.75;">v</label>
                            <input type="number" id="lfVsStartV" class="lf-vs-input" min="1" max="176" value="1" style="width:54px;" title="Start Verse">
                            <span style="font-weight:800;">–</span>
                            <input type="number" id="lfVsEndV" class="lf-vs-input" min="1" max="176" value="25" style="width:54px;" title="End Verse">
                            <button type="button" id="lfVsSyncBtn" class="lf-vs-pill" title="Sync to the passage currently open in LexFlow">
                                <i class="fa-solid fa-crosshairs"></i><span>Sync</span>
                            </button>
                        </div>
                    </div>

                    <!-- Row 2: Frequency Thresholds, POS Filter, Sort & Self-Test Drill Toggles -->
                    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:7px;">
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;">
                            <span style="font-size:11px;font-weight:800;opacity:0.75;">Freq Filter:</span>
                            <button type="button" class="lf-vs-pill active" data-vs-freq="0">All Words</button>
                            <button type="button" class="lf-vs-pill" data-vs-freq="50">&le; 50&times;</button>
                            <button type="button" class="lf-vs-pill" data-vs-freq="30">&le; 30&times;</button>
                            <button type="button" class="lf-vs-pill" data-vs-freq="15">&le; 15&times;</button>
                            <button type="button" class="lf-vs-pill" data-vs-freq="5">Rare (&le; 5&times;)</button>
                            <button type="button" class="lf-vs-pill" data-vs-freq="1">Hapax (1&times;)</button>
                            <span style="opacity:0.3;">|</span>
                            <select id="lfVsPosSel" class="lf-vs-select" title="Filter by Part of Speech">
                                <option value="all">POS: All</option>
                                <option value="content">Content Words Only</option>
                                <option value="Verb">Verbs Only</option>
                                <option value="Noun">Nouns Only</option>
                                <option value="AdjAdv">Adj. &amp; Adv.</option>
                            </select>
                            <select id="lfVsSortSel" class="lf-vs-select" title="Sort Vocabulary List">
                                <option value="appearance">Sort: Passage Order</option>
                                <option value="rare">Sort: Rarest First</option>
                                <option value="freq">Sort: Most Frequent</option>
                                <option value="alpha">Sort: Alphabetical</option>
                            </select>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;">
                            <input type="text" id="lfVsSearchInput" class="lf-vs-input" placeholder="Filter lemma/gloss…" style="width:132px;">
                            <button type="button" id="lfVsHideExcludedBtn" class="lf-vs-pill" title="Toggle between hiding struck-through words completely or showing them struck-through so you can restore them">
                                <i class="fa-solid fa-strikethrough"></i><span id="lfVsHideExcludedLabel">Hide Struck (0)</span>
                            </button>
                            <button type="button" id="lfVsRestoreExcludedBtn" class="lf-vs-pill" style="display:none;color:#059669;border-color:#6ee7b7;" title="Restore struck-through words in this passage">
                                <i class="fa-solid fa-rotate-left"></i><span id="lfVsRestoreExcludedLabel">Restore</span>
                            </button>
                            <button type="button" id="lfVsHideGlossBtn" class="lf-vs-pill" title="Self-Test Mode: Blur glosses until you click a word">
                                <i class="fa-solid fa-eye-slash"></i><span>Quiz: Gloss</span>
                            </button>
                            <button type="button" id="lfVsHideParseBtn" class="lf-vs-pill" title="Self-Test Mode: Blur parsing tags (auto-switches to Reader's Parsing tab)">
                                <i class="fa-solid fa-eye-slash"></i><span>Quiz: Parse</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div id="lfVsBody" class="lf-vs-body custom-scrollbar"></div>

                <div class="lf-vs-foot">
                    <div>
                        <strong>Base Texts:</strong>
                        <a href="https://github.com/Faithlife/SBLGNT/blob/master/LICENSE" target="_blank" rel="noopener noreferrer" style="color:#4f46e5;text-decoration:underline;font-weight:700;">SBLGNT</a> (CC BY 4.0) &bull;
                        <a href="https://github.com/morphgnt/sblgnt/blob/master/README.md" target="_blank" rel="noopener noreferrer" style="color:#7c3aed;text-decoration:underline;font-weight:700;">MorphGNT</a> (CC BY-SA 3.0) &bull;
                        <a href="https://github.com/openscriptures/morphhb/blob/master/LICENSE.md" target="_blank" rel="noopener noreferrer" style="color:#0f766e;text-decoration:underline;font-weight:700;">WLC / MorphHB</a> (CC BY 4.0) &bull;
                        Click any <strong>Strong's #</strong> to open Thayer's / BDB
                    </div>
                    <button type="button" id="lfVsAddNotesBtn" class="lf-vs-pill" title="Insert this vocabulary list into your active Clause Notes">
                        <i class="fa-solid fa-note-sticky" style="color:#d97706;"></i><span>Add to Clause Notes</span>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        // Wire event handlers
        ov.addEventListener('click', (e) => { if (e.target === ov) closeVocabSheetModal(); });
        ov.querySelector('#lfVsCloseBtn').addEventListener('click', closeVocabSheetModal);

        ov.querySelectorAll('[data-vs-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.activeTab = btn.getAttribute('data-vs-tab');
                renderSheetView();
            });
        });

        ov.querySelectorAll('[data-vs-freq]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                state.freqMax = parseInt(btn.getAttribute('data-vs-freq'), 10) || 0;
                const isOt = state.bookNum <= 39;
                // Auto-build exact 27-book SBLGNT frequency index once if user picks a specific threshold on NT
                if (!isOt && state.freqMax > 0 && !state.ntFreqMap) {
                    const cached = await loadCachedCorpusFreq(false);
                    if (!cached) {
                        await triggerExactFreqBuild(false);
                    }
                }
                renderSheetView();
            });
        });

        ov.querySelector('#lfVsBookSel').addEventListener('change', async (e) => {
            state.bookNum = parseInt(e.target.value, 10) || 65;
            state.chapter = 1;
            state.startVerse = 1;
            state.endVerse = 200;
            await loadAndRenderPassage();
        });

        ov.querySelector('#lfVsChapSel').addEventListener('change', async (e) => {
            state.chapter = parseInt(e.target.value, 10) || 1;
            state.startVerse = 1;
            state.endVerse = 200;
            await loadAndRenderPassage();
        });

        const onVerseChange = () => {
            const sv = Math.max(1, parseInt(ov.querySelector('#lfVsStartV').value, 10) || 1);
            const ev = Math.max(sv, parseInt(ov.querySelector('#lfVsEndV').value, 10) || sv);
            state.startVerse = sv;
            state.endVerse = Math.min(state.maxVerseInChapter || 176, ev);
            renderSheetView();
        };
        ov.querySelector('#lfVsStartV').addEventListener('change', onVerseChange);
        ov.querySelector('#lfVsEndV').addEventListener('change', onVerseChange);

        ov.querySelector('#lfVsSyncBtn').addEventListener('click', async () => {
            const r = getActiveWorkspaceRange();
            state.bookNum = r.bookNum;
            state.chapter = r.chapter;
            state.startVerse = r.startVerse;
            state.endVerse = r.endVerse;
            await loadAndRenderPassage();
        });

        ov.querySelector('#lfVsPosSel').addEventListener('change', (e) => {
            state.posFilter = e.target.value;
            renderSheetView();
        });

        ov.querySelector('#lfVsSortSel').addEventListener('change', (e) => {
            state.sortBy = e.target.value;
            renderSheetView();
        });

        ov.querySelector('#lfVsSearchInput').addEventListener('input', (e) => {
            state.searchFilter = (e.target.value || '').trim().toLowerCase();
            renderSheetView();
        });

        ov.querySelector('#lfVsHideGlossBtn').addEventListener('click', () => {
            state.hideGlosses = !state.hideGlosses;
            renderSheetView();
        });

        ov.querySelector('#lfVsHideParseBtn').addEventListener('click', () => {
            state.hideParsing = !state.hideParsing;
            if (state.hideParsing && state.activeTab !== 'parsing') {
                state.activeTab = 'parsing';
            }
            renderSheetView();
        });

        const exportSel = ov.querySelector('#lfVsExportModeSel');
        if (exportSel) {
            exportSel.value = state.exportExcludedMode || 'hide';
            exportSel.addEventListener('change', (e) => {
                state.exportExcludedMode = e.target.value || 'hide';
                try { localStorage.setItem(EXPORT_EXCLUDED_MODE_KEY, state.exportExcludedMode); } catch (err) {}
            });
        }

        ov.querySelector('#lfVsHideExcludedBtn').addEventListener('click', () => {
            state.hideExcluded = !state.hideExcluded;
            try { localStorage.setItem(HIDE_EXCLUDED_STORAGE_KEY, String(state.hideExcluded)); } catch (err) {}
            renderSheetView();
        });

        ov.querySelector('#lfVsRestoreExcludedBtn').addEventListener('click', () => {
            const isOt = state.bookNum <= 39;
            // First restore any excluded words in the current passage; if none in current passage, restore all saved exclusions for this testament
            let restoredInPassage = 0;
            (state.lastAllVocabRows || []).forEach((r) => {
                const k = getExclusionKey(isOt, r.lemmaKey);
                if (state.excludedSet.has(k)) {
                    state.excludedSet.delete(k);
                    restoredInPassage++;
                }
            });
            if (restoredInPassage === 0) {
                const prefix = isOt ? 'heb:' : 'grk:';
                Array.from(state.excludedSet).forEach((k) => {
                    if (k.startsWith(prefix)) state.excludedSet.delete(k);
                });
            }
            saveExcludedSet(state.excludedSet);
            renderSheetView();
        });

        ov.querySelector('#lfVsBuildFreqBtn').addEventListener('click', () => {
            triggerExactFreqBuild(state.bookNum <= 39);
        });

        ov.querySelector('#lfVsPrintPdfBtn').addEventListener('click', exportPrintableStudySheet);
        ov.querySelector('#lfVsCsvBtn').addEventListener('click', exportAnkiCsv);
        ov.querySelector('#lfVsAddNotesBtn').addEventListener('click', addVocabSheetToClauseNotes);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.classList.contains('open')) {
                e.preventDefault();
                e.stopPropagation();
                closeVocabSheetModal();
            }
        }, true);

        return ov;
    }

    async function triggerExactFreqBuild(isOt) {
        const lbl = document.getElementById('lfVsBuildFreqLabel');
        const btn = document.getElementById('lfVsBuildFreqBtn');
        if (btn) btn.disabled = true;
        if (lbl) lbl.textContent = isOt ? 'Indexing 39 OT Books…' : 'Indexing 27 SBLGNT Books…';
        await buildExactCorpusFrequencyIndex(isOt, (done, total) => {
            if (lbl) lbl.textContent = `Indexing ${done}/${total}…`;
        });
        if (btn) btn.disabled = false;
        renderSheetView();
    }

    /* =========================================================================
       DATA PROCESSING & RENDERING
       ========================================================================= */
    let currentBookCache = { bookNum: 0, verses: [], tokMap: new Map() };

    async function loadAndRenderPassage() {
        const ov = ensureModalDom();
        const body = document.getElementById('lfVsBody');
        const reqToken = `${state.bookNum}_${state.chapter}_${Date.now()}`;
        state.reqToken = reqToken;

        const isOt = state.bookNum <= 39;
        const bName = BOOK_NAMES[state.bookNum] || 'Book';

        // Update selectors
        ov.querySelector('#lfVsBookSel').value = String(state.bookNum);
        const edBadge = document.getElementById('lfVsEditionBadge');
        if (edBadge) {
            edBadge.textContent = isOt ? 'WLC / MorphHB (CC BY 4.0)' : 'SBLGNT / MorphGNT (CC BY 4.0)';
            edBadge.style.background = isOt ? '#ccfbf1' : '#e0e7ff';
            edBadge.style.color = isOt ? '#115e59' : '#3730a3';
        }

        if (body) {
            body.innerHTML = `<div style="padding:36px;text-align:center;font-size:13px;opacity:0.75;"><i class="fa-solid fa-spinner fa-spin" style="color:#0f766e;margin-right:7px;"></i>Loading ${isOt ? 'WLC / MorphHB Hebrew' : 'SBLGNT / MorphGNT Greek'} tokens for <strong>${escapeHtml(bName)} ${state.chapter}</strong>…</div>`;
        }

        await loadCachedCorpusFreq(isOt);
        const loaded = await loadBookMorphTokens(state.bookNum);
        if (state.reqToken !== reqToken) return;

        currentBookCache = { bookNum: state.bookNum, verses: loaded.verses, tokMap: loaded.tokMap };

        // Populate chapter selector
        const chapNums = Array.from(new Set(loaded.verses.map(v => v.chapter))).sort((a, b) => a - b);
        const chapSel = ov.querySelector('#lfVsChapSel');
        if (chapNums.length) {
            if (!chapNums.includes(state.chapter)) state.chapter = chapNums[0];
            chapSel.innerHTML = chapNums.map(c => `<option value="${c}">${c}</option>`).join('');
            chapSel.value = String(state.chapter);
        } else {
            chapSel.innerHTML = '<option value="1">1</option>';
            state.chapter = 1;
        }

        const chapVerses = loaded.verses.filter(v => v.chapter === state.chapter).sort((a, b) => a.verse - b.verse);
        const maxV = chapVerses.length ? chapVerses[chapVerses.length - 1].verse : 1;
        state.maxVerseInChapter = maxV;
        if (state.startVerse > maxV) state.startVerse = 1;
        if (state.endVerse > maxV || state.endVerse < state.startVerse) state.endVerse = maxV;

        ov.querySelector('#lfVsStartV').value = String(state.startVerse);
        ov.querySelector('#lfVsStartV').max = String(maxV);
        ov.querySelector('#lfVsEndV').value = String(state.endVerse);
        ov.querySelector('#lfVsEndV').max = String(maxV);

        renderSheetView();
    }

    function computeFilteredData() {
        const isOt = state.bookNum <= 39;
        const chapVerses = currentBookCache.verses
            .filter(v => v.chapter === state.chapter && v.verse >= state.startVerse && v.verse <= state.endVerse)
            .sort((a, b) => a.verse - b.verse);

        const lemmaMap = new Map();
        const verseGroups = [];
        let orderCounter = 0;

        chapVerses.forEach((vObj) => {
            const vk = `${state.bookNum}_${state.chapter}_${vObj.verse}`;
            const rawToks = currentBookCache.tokMap.get(vk) || [];
            const decodedToks = [];

            rawToks.forEach((t) => {
                const surf = t.displaySurface || t.surface || '';
                const cleanSurf = t.surface || surf;
                if (!cleanSurf) return;
                const morph = isOt
                    ? decodeHebrewMorphDetailed(t.morph || '')
                    : decodeGreekMorphDetailed(t.morph || '');
                const lex = lookupLexiconInfo(isOt, cleanSurf, t.lemma || '', t.strongs || '');
                const lemmaDisplay = lex.lemma || t.lemma || cleanSurf;
                const lemmaKey = isOt
                    ? (lex.strongs || normHebrewCons(lemmaDisplay))
                    : normGreek(lemmaDisplay);
                const freqInfo = getCorpusFrequency(isOt, lemmaKey, lex.strongs);

                const tokItem = {
                    verse: vObj.verse,
                    surface: surf,
                    cleanSurface: cleanSurf,
                    lemma: lemmaDisplay,
                    lemmaKey,
                    strongs: lex.strongs,
                    translit: lex.translit,
                    gloss: lex.gloss,
                    pos: morph.pos,
                    posGroup: morph.posGroup,
                    isFunctionWord: morph.isFunctionWord,
                    parseCompact: morph.compact,
                    parseFull: morph.full,
                    corpusCount: freqInfo.count,
                    corpusExact: freqInfo.exact
                };

                decodedToks.push(tokItem);

                if (lemmaKey) {
                    if (!lemmaMap.has(lemmaKey)) {
                        lemmaMap.set(lemmaKey, {
                            order: orderCounter++,
                            lemma: lemmaDisplay,
                            lemmaKey,
                            strongs: lex.strongs,
                            translit: lex.translit,
                            gloss: lex.gloss,
                            pos: morph.pos,
                            posGroup: morph.posGroup,
                            isFunctionWord: morph.isFunctionWord,
                            inRangeCount: 0,
                            verses: new Set(),
                            sampleForms: new Set(),
                            corpusCount: freqInfo.count,
                            corpusExact: freqInfo.exact
                        });
                    }
                    const rec = lemmaMap.get(lemmaKey);
                    rec.inRangeCount++;
                    rec.verses.add(vObj.verse);
                    if (rec.sampleForms.size < 4) rec.sampleForms.add(cleanSurf);
                    if (!rec.strongs && lex.strongs) rec.strongs = lex.strongs;
                    if (!rec.gloss && lex.gloss) rec.gloss = lex.gloss;
                }
            });

            verseGroups.push({
                verse: vObj.verse,
                text: vObj.text,
                tokens: decodedToks
            });
        });

        const passesFilters = (item) => {
            if (state.posFilter === 'content' && item.isFunctionWord) return false;
            if (['Verb', 'Noun', 'AdjAdv'].includes(state.posFilter) && item.posGroup !== state.posFilter) return false;
            if (state.freqMax > 0) {
                if (item.corpusCount !== null) {
                    if (item.corpusCount > state.freqMax) return false;
                } else {
                    // When exact index isn't loaded yet, function words are very high frequency
                    if (item.isFunctionWord && state.freqMax <= 50) return false;
                }
            }
            if (state.searchFilter) {
                const hay = `${item.lemma} ${item.cleanSurface || ''} ${item.translit} ${item.gloss} ${item.strongs} ${item.pos}`.toLowerCase();
                if (!hay.includes(state.searchFilter)) return false;
            }
            return true;
        };

        let allVocabRows = Array.from(lemmaMap.values()).filter(passesFilters).map((r) => ({
            ...r,
            exKey: getExclusionKey(isOt, r.lemmaKey),
            isExcluded: state.excludedSet.has(getExclusionKey(isOt, r.lemmaKey))
        }));

        const sortRows = (arr) => {
            if (state.sortBy === 'rare') {
                arr.sort((a, b) => ((a.corpusCount || 99999) - (b.corpusCount || 99999)) || (a.order - b.order));
            } else if (state.sortBy === 'freq') {
                arr.sort((a, b) => (b.inRangeCount - a.inRangeCount) || ((b.corpusCount || 0) - (a.corpusCount || 0)));
            } else if (state.sortBy === 'alpha') {
                arr.sort((a, b) => a.lemma.localeCompare(b.lemma));
            } else {
                arr.sort((a, b) => a.order - b.order);
            }
            return arr;
        };

        sortRows(allVocabRows);
        const excludedInPassageCount = allVocabRows.filter(r => r.isExcluded).length;
        const vocabRows = state.hideExcluded ? allVocabRows.filter(r => !r.isExcluded) : allVocabRows;

        const allFilteredVerseGroups = verseGroups.map((vg) => {
            const matched = vg.tokens.filter(passesFilters).map((t) => ({
                ...t,
                exKey: getExclusionKey(isOt, t.lemmaKey),
                isExcluded: state.excludedSet.has(getExclusionKey(isOt, t.lemmaKey))
            }));
            return {
                verse: vg.verse,
                text: vg.text,
                totalInVerse: vg.tokens.length,
                tokens: matched
            };
        });

        const filteredVerseGroups = state.hideExcluded
            ? allFilteredVerseGroups.map(vg => ({ ...vg, tokens: vg.tokens.filter(t => !t.isExcluded) }))
            : allFilteredVerseGroups;

        state.lastAllVocabRows = allVocabRows;
        state.lastVocabRows = vocabRows;
        state.lastAllVerseGroups = allFilteredVerseGroups;
        state.lastVerseGroups = filteredVerseGroups;
        return { vocabRows, allVocabRows, filteredVerseGroups, totalUnique: lemmaMap.size, excludedInPassageCount };
    }

    function renderFreqBadge(count, exact, isOt) {
        const testLabel = isOt ? 'OT' : 'NT';
        if (count === null || count === undefined) {
            return `<span style="font-size:10.5px;opacity:0.55;" title="Click 'Exact ${testLabel} Counts' above to compute exact corpus count">—</span>`;
        }
        if (count === 1 && exact) {
            return `<span style="padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;background:#fef3c7;color:#92400e;border:1px solid #f59e0b;" title="Hapax Legomenon — appears only ONCE in the entire ${testLabel}!">1&times; Hapax</span>`;
        }
        if (count <= 10) {
            return `<span style="padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:800;background:#ede9fe;color:#5b21b6;">${count}&times; ${testLabel}</span>`;
        }
        if (count <= 50) {
            return `<span style="padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:700;background:#e0f2fe;color:#0369a1;">${count}&times; ${testLabel}</span>`;
        }
        return `<span style="font-size:11px;opacity:0.7;">${exact ? '' : '~'}${count.toLocaleString()}&times; ${testLabel}</span>`;
    }

    function renderSheetView() {
        const ov = ensureModalDom();
        const body = document.getElementById('lfVsBody');
        if (!body) return;

        const isOt = state.bookNum <= 39;
        const bName = BOOK_NAMES[state.bookNum] || 'Book';
        const refLabel = `${bName} ${state.chapter}:${state.startVerse}${state.endVerse > state.startVerse ? '–' + state.endVerse : ''}`;

        // Sync active button states
        ov.querySelectorAll('[data-vs-tab]').forEach(b => b.classList.toggle('active', b.getAttribute('data-vs-tab') === state.activeTab));
        ov.querySelectorAll('[data-vs-freq]').forEach(b => b.classList.toggle('active', parseInt(b.getAttribute('data-vs-freq'), 10) === state.freqMax));
        ov.querySelector('#lfVsHideGlossBtn').classList.toggle('active', state.hideGlosses);
        ov.querySelector('#lfVsHideParseBtn').classList.toggle('active', state.hideParsing);

        const hasExact = isOt ? Boolean(state.otFreqMap) : Boolean(state.ntFreqMap);
        const freqBtnLbl = document.getElementById('lfVsBuildFreqLabel');
        const freqBtn = document.getElementById('lfVsBuildFreqBtn');
        if (freqBtnLbl && freqBtn && !state.isIndexingCorpus) {
            if (hasExact) {
                freqBtnLbl.textContent = isOt ? 'Exact OT Counts ✓' : 'Exact NT Counts ✓';
                freqBtn.style.background = '#ecfdf5';
                freqBtn.style.color = '#065f46';
                freqBtn.style.borderColor = '#6ee7b7';
            } else {
                freqBtnLbl.textContent = isOt ? 'Load Exact OT Counts' : 'Load Exact NT Counts';
                freqBtn.style.background = '#eef2ff';
                freqBtn.style.color = '#3730a3';
                freqBtn.style.borderColor = '#a5b4fc';
            }
        }

        const { vocabRows, filteredVerseGroups, totalUnique, excludedInPassageCount } = computeFilteredData();

        const prefix = isOt ? 'heb:' : 'grk:';
        const totalExcludedInTestament = Array.from(state.excludedSet).filter(k => k.startsWith(prefix)).length;

        const hideExBtn = document.getElementById('lfVsHideExcludedBtn');
        const hideExLbl = document.getElementById('lfVsHideExcludedLabel');
        const restoreBtn = document.getElementById('lfVsRestoreExcludedBtn');
        const restoreLbl = document.getElementById('lfVsRestoreExcludedLabel');
        if (hideExBtn && hideExLbl) {
            hideExBtn.classList.toggle('warn-active', state.hideExcluded);
            hideExLbl.textContent = state.hideExcluded
                ? `Hidden (${excludedInPassageCount})`
                : `Hide Struck (${excludedInPassageCount})`;
        }
        if (restoreBtn && restoreLbl) {
            if (excludedInPassageCount > 0 || totalExcludedInTestament > 0) {
                restoreBtn.style.display = 'inline-flex';
                restoreLbl.textContent = excludedInPassageCount > 0
                    ? `Restore (${excludedInPassageCount})`
                    : `Clear Saved (${totalExcludedInTestament})`;
            } else {
                restoreBtn.style.display = 'none';
            }
        }

        const sumBadge = document.getElementById('lfVsSummaryBadge');
        if (sumBadge) {
            const totalParsedShown = filteredVerseGroups.reduce((acc, g) => acc + g.tokens.length, 0);
            const exNote = excludedInPassageCount > 0 ? ` · ${excludedInPassageCount} struck` : '';
            sumBadge.textContent = state.activeTab === 'vocab'
                ? `${vocabRows.length} of ${totalUnique} unique lemmas${exNote} · ${refLabel}`
                : `${totalParsedShown} parsed tokens across ${filteredVerseGroups.length} verses${exNote}`;
        }

        const dirAttr = isOt ? 'rtl' : 'ltr';
        const fontStyle = isOt
            ? "font-family:'SBL Hebrew','Frank Ruhl Libre',serif;font-size:21px;font-weight:700;"
            : "font-family:'SBL Greek',Georgia,serif;font-size:17px;font-weight:700;";

        if (state.activeTab === 'vocab') {
            if (!vocabRows.length) {
                body.innerHTML = `<div style="padding:36px;text-align:center;font-size:13px;opacity:0.75;">No vocabulary words match the current filter for <strong>${escapeHtml(refLabel)}</strong>. Try widening the frequency threshold or clearing the search filter.</div>`;
                return;
            }

            const rowsHtml = vocabRows.map((r, idx) => {
                const vList = Array.from(r.verses).sort((a, b) => a - b).map(v => `v${v}`).join(', ');
                const safeLem = r.lemma.replace(/'/g, "\\'");
                const safeXlit = (r.translit || '').replace(/'/g, "\\'");
                const strongBtn = r.strongs
                    ? `<button type="button" data-vs-lex="${escapeHtml(r.strongs)}" class="lf-vs-pill" style="padding:2px 8px;font-family:monospace;font-size:11px;color:${isOt ? '#0f766e' : '#6d28d9'};">${escapeHtml(r.strongs)}</button>`
                    : '<span style="opacity:0.45;">—</span>';
                const glossCell = state.hideGlosses
                    ? `<span class="lf-vs-blur" title="Click to reveal gloss">${escapeHtml(r.gloss || '—')}</span>`
                    : `<span>${escapeHtml(r.gloss || '—')}</span>`;

                const toggleBtnHtml = r.isExcluded
                    ? `<button type="button" data-vs-toggle-ex="${escapeHtml(r.exKey)}" class="lf-vs-word-toggle is-excluded" title="Restore this word to your study sheet and exports"><i class="fa-solid fa-eye"></i><span>Show</span></button>`
                    : `<button type="button" data-vs-toggle-ex="${escapeHtml(r.exKey)}" class="lf-vs-word-toggle" title="Strike through &amp; exclude this word (remembered across chapters)"><i class="fa-solid fa-strikethrough"></i><span>Hide</span></button>`;

                return `
                    <tr class="${r.isExcluded ? 'lf-vs-row-excluded' : ''}">
                        <td style="font-family:monospace;font-size:11px;opacity:0.6;width:36px;">${idx + 1}</td>
                        <td>
                            <div style="display:flex;align-items:center;gap:7px;">
                                <span dir="${dirAttr}" class="lf-vs-strike-target" style="${fontStyle}">${escapeHtml(r.lemma)}</span>
                                <button type="button" onclick="if(typeof speakOriginalWord==='function') speakOriginalWord('${safeLem}','${safeXlit}',${isOt});" style="border:none;background:transparent;cursor:pointer;color:#4f46e5;font-size:12px;" title="Pronounce word"><i class="fa-solid fa-volume-high"></i></button>
                            </div>
                            ${r.translit ? `<div class="lf-vs-strike-target" style="font-size:11px;font-style:italic;opacity:0.68;">${escapeHtml(r.translit)}</div>` : ''}
                            <div>${toggleBtnHtml}</div>
                        </td>
                        <td><span class="lf-vs-strike-target" style="padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(148,163,184,0.16);">${escapeHtml(r.pos)}</span></td>
                        <td class="lf-vs-strike-target" style="max-width:340px;line-height:1.45;">${glossCell}</td>
                        <td style="white-space:nowrap;">
                            <strong style="font-size:12px;">${r.inRangeCount}&times;</strong>
                            <div style="font-size:10.5px;opacity:0.68;">${escapeHtml(vList)}</div>
                        </td>
                        <td style="white-space:nowrap;">${renderFreqBadge(r.corpusCount, r.corpusExact, isOt)}</td>
                        <td style="white-space:nowrap;">${strongBtn}</td>
                    </tr>
                `;
            }).join('');

            body.innerHTML = `
                <table class="lf-vs-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Lemma (${isOt ? 'WLC Hebrew' : 'SBLGNT Greek'})</th>
                            <th>POS</th>
                            <th>English Gloss ${state.hideGlosses ? '(Click to Reveal)' : ''}</th>
                            <th>In Passage</th>
                            <th>${isOt ? 'OT Freq' : 'NT Freq'}</th>
                            <th>Strong's</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            `;
        } else {
            // TAB 2: READER'S PARSING SHEET (VERSE-BY-VERSE)
            if (!filteredVerseGroups.length) {
                body.innerHTML = `<div style="padding:36px;text-align:center;font-size:13px;opacity:0.75;">No verses found for <strong>${escapeHtml(refLabel)}</strong>.</div>`;
                return;
            }

            const cardsHtml = filteredVerseGroups.map((vg) => {
                const rowsHtml = vg.tokens.length
                    ? vg.tokens.map((t) => {
                        const parseCell = state.hideParsing
                            ? `<span class="lf-vs-blur" title="Click to reveal parsing"><strong>${escapeHtml(t.parseCompact)}</strong> <span style="opacity:0.72;">(${escapeHtml(t.parseFull)})</span></span>`
                            : `<strong style="color:${isOt ? '#0f766e' : '#4338ca'};" class="dark:!text-indigo-300">${escapeHtml(t.parseCompact)}</strong> <span style="font-size:11px;opacity:0.72;">&mdash; ${escapeHtml(t.parseFull)}</span>`;
                        const glossCell = state.hideGlosses
                            ? `<span class="lf-vs-blur" title="Click to reveal gloss">${escapeHtml(t.gloss || '—')}</span>`
                            : `<span>${escapeHtml(t.gloss || '—')}</span>`;
                        const strongBtn = t.strongs
                            ? `<button type="button" data-vs-lex="${escapeHtml(t.strongs)}" class="lf-vs-pill" style="padding:1px 7px;font-family:monospace;font-size:10.5px;">${escapeHtml(t.strongs)}</button>`
                            : '—';

                        const pToggleBtn = t.isExcluded
                            ? `<button type="button" data-vs-toggle-ex="${escapeHtml(t.exKey)}" class="lf-vs-word-toggle is-excluded" title="Restore this lemma to your study sheet and exports"><i class="fa-solid fa-eye"></i><span>Show</span></button>`
                            : `<button type="button" data-vs-toggle-ex="${escapeHtml(t.exKey)}" class="lf-vs-word-toggle" title="Strike through &amp; exclude this lemma (syncs with Vocabulary Sheet)"><i class="fa-solid fa-strikethrough"></i><span>Hide</span></button>`;

                        return `
                            <tr class="${t.isExcluded ? 'lf-vs-row-excluded' : ''}">
                                <td style="white-space:nowrap;">
                                    <div dir="${dirAttr}" class="lf-vs-strike-target" style="${fontStyle}">${escapeHtml(t.surface)}</div>
                                    <div>${pToggleBtn}</div>
                                </td>
                                <td dir="${dirAttr}" class="lf-vs-strike-target" style="${fontStyle} opacity:0.86;white-space:nowrap;">${escapeHtml(t.lemma)}</td>
                                <td class="lf-vs-strike-target">${parseCell}</td>
                                <td class="lf-vs-strike-target">${glossCell}</td>
                                <td style="white-space:nowrap;">${renderFreqBadge(t.corpusCount, t.corpusExact, isOt)}</td>
                                <td style="white-space:nowrap;">${strongBtn}</td>
                            </tr>
                        `;
                    }).join('')
                    : `<tr><td colspan="6" style="font-size:11.5px;opacity:0.65;font-style:italic;padding:8px 12px;">All ${vg.totalInVerse} words in v${vg.verse} are above your current frequency cutoff (common words hidden).</td></tr>`;

                return `
                    <div class="lf-vs-verse-card">
                        <div class="lf-vs-verse-head">
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;">
                                <span style="padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800;background:#4f46e5;color:#fff;">${escapeHtml(bName)} ${state.chapter}:${vg.verse}</span>
                                <span style="font-size:11px;opacity:0.68;">Showing ${vg.tokens.length} of ${vg.totalInVerse} words</span>
                            </div>
                            <div dir="${dirAttr}" style="${fontStyle} font-weight:500;line-height:1.72;">${escapeHtml(vg.text)}</div>
                        </div>
                        <table class="lf-vs-table">
                            <thead>
                                <tr>
                                    <th>Form</th>
                                    <th>Lemma</th>
                                    <th>Parsing</th>
                                    <th>Gloss</th>
                                    <th>Freq</th>
                                    <th>Strong's</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                    </div>
                `;
            }).join('');

            body.innerHTML = cardsHtml;
        }

        // Wire click-to-reveal quiz cells and clickable Strong's lexicon buttons
        body.querySelectorAll('.lf-vs-blur').forEach((el) => {
            el.addEventListener('click', () => el.classList.toggle('revealed'));
        });
        body.querySelectorAll('[data-vs-toggle-ex]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const key = btn.getAttribute('data-vs-toggle-ex');
                if (!key) return;
                const savedScroll = body.scrollTop;
                if (state.excludedSet.has(key)) state.excludedSet.delete(key);
                else state.excludedSet.add(key);
                saveExcludedSet(state.excludedSet);
                renderSheetView();
                body.scrollTop = savedScroll;
            });
        });
        body.querySelectorAll('[data-vs-lex]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const code = btn.getAttribute('data-vs-lex');
                if (!code) return;
                if (code.startsWith('H') && typeof window.openBdbModal === 'function') {
                    window.openBdbModal(code);
                } else if (typeof window.openThayersModal === 'function') {
                    window.openThayersModal(code);
                }
            });
        });
    }

    /* =========================================================================
       EXPORTS: PRINTABLE PDF STUDY SHEET, ANKI/CSV, AND CLAUSE NOTES
       ========================================================================= */
    function getExportDatasets() {
        const mode = state.exportExcludedMode || 'hide'; // 'hide' | 'strike' | 'show'
        const allVocab = state.lastAllVocabRows || state.lastVocabRows || [];
        const allVerses = state.lastAllVerseGroups || state.lastVerseGroups || [];

        const exportVocab = (mode === 'hide')
            ? allVocab.filter(r => !r.isExcluded)
            : allVocab;
        const exportVerses = (mode === 'hide')
            ? allVerses.map(vg => ({ ...vg, tokens: vg.tokens.filter(t => !t.isExcluded) }))
            : allVerses;

        return { mode, exportVocab, exportVerses };
    }

    function exportPrintableStudySheet() {
        const isOt = state.bookNum <= 39;
        const bName = BOOK_NAMES[state.bookNum] || 'Book';
        const refLabel = `${bName} ${state.chapter}:${state.startVerse}${state.endVerse > state.startVerse ? '–' + state.endVerse : ''}`;
        const freqLabel = state.freqMax > 0 ? `Words occurring ≤ ${state.freqMax}× in ${isOt ? 'OT' : 'NT'}` : 'All Words';
        const editionName = isOt ? 'WLC / OpenScriptures MorphHB (CC BY 4.0)' : 'SBLGNT (CC BY 4.0) / MorphGNT (CC BY-SA 3.0)';
        const { mode, exportVocab, exportVerses } = getExportDatasets();

        let contentHtml = '';
        if (state.activeTab === 'vocab') {
            const rows = exportVocab.map((r, i) => {
                const trCls = (mode === 'strike' && r.isExcluded) ? ' class="struck"' : '';
                return `
                    <tr${trCls}>
                        <td>${i + 1}</td>
                        <td dir="${isOt ? 'rtl' : 'ltr'}" class="orig">${escapeHtml(r.lemma)}${r.translit ? `<div class="xlit">${escapeHtml(r.translit)}</div>` : ''}</td>
                        <td>${escapeHtml(r.pos)}</td>
                        <td>${state.hideGlosses ? '&nbsp;' : escapeHtml(r.gloss || '')}</td>
                        <td>${r.inRangeCount}&times; (${Array.from(r.verses).sort((a,b)=>a-b).map(v=>'v'+v).join(',')})</td>
                        <td>${r.corpusCount ? `${r.corpusCount}&times;` : '—'}</td>
                        <td>${escapeHtml(r.strongs || '')}</td>
                    </tr>
                `;
            }).join('');
            contentHtml = `
                <table>
                    <thead><tr><th>#</th><th>Lemma</th><th>POS</th><th>English Gloss</th><th>Passage</th><th>${isOt ? 'OT' : 'NT'} Freq</th><th>Strong's</th></tr></thead>
                    <tbody>${rows}</tbody>
                </table>
            `;
        } else {
            contentHtml = exportVerses.map((vg) => `
                <div class="vblock">
                    <div class="vhead"><strong>${escapeHtml(bName)} ${state.chapter}:${vg.verse}</strong></div>
                    <div class="vtext" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtml(vg.text)}</div>
                    ${vg.tokens.length ? `
                        <table>
                            <thead><tr><th>Form</th><th>Lemma</th><th>Parsing</th><th>Gloss</th><th>Freq</th><th>Strong's</th></tr></thead>
                            <tbody>
                                ${vg.tokens.map(t => {
                                    const trCls = (mode === 'strike' && t.isExcluded) ? ' class="struck"' : '';
                                    return `
                                        <tr${trCls}>
                                            <td dir="${isOt ? 'rtl' : 'ltr'}" class="orig">${escapeHtml(t.surface)}</td>
                                            <td dir="${isOt ? 'rtl' : 'ltr'}" class="orig">${escapeHtml(t.lemma)}</td>
                                            <td>${state.hideParsing ? '&nbsp;' : `<strong>${escapeHtml(t.parseCompact)}</strong> (${escapeHtml(t.parseFull)})`}</td>
                                            <td>${state.hideGlosses ? '&nbsp;' : escapeHtml(t.gloss || '')}</td>
                                            <td>${t.corpusCount ? `${t.corpusCount}&times;` : '—'}</td>
                                            <td>${escapeHtml(t.strongs || '')}</td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    ` : '<div class="muted">No tokens matched the active filter in this verse.</div>'}
                </div>
            `).join('');
        }

        const totalExportItems = state.activeTab === 'vocab'
            ? exportVocab.length
            : exportVerses.reduce((a, g) => a + g.tokens.length, 0);
        const exModeLabel = mode === 'hide' ? 'Struck words hidden' : (mode === 'strike' ? 'Struck words shown struck-through' : 'All words shown');

        const w = window.open('', '_blank');
        if (!w) return;
        w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>LexFlow ${state.activeTab === 'vocab' ? 'Vocab Sheet' : 'Parsing Sheet'} — ${escapeHtml(refLabel)}</title>
            <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif; color: #111827; margin: 24px; font-size: 12px; }
                h1 { font-size: 19px; margin: 0 0 4px 0; }
                .meta { font-size: 11px; color: #475569; margin-bottom: 14px; border-bottom: 2px solid #0f766e; padding-bottom: 8px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
                th { text-align: left; background: #f1f5f9; border-bottom: 1.5px solid #94a3b8; padding: 5px 7px; font-size: 10px; text-transform: uppercase; }
                td { border-bottom: 1px solid #e2e8f0; padding: 5px 7px; vertical-align: top; }
                tr.struck td { opacity: 0.48; text-decoration: line-through; text-decoration-color: #dc2626; }
                .orig { font-family: 'SBL Greek', 'SBL Hebrew', Georgia, serif; font-size: ${isOt ? '17px' : '14px'}; font-weight: 700; }
                .xlit { font-family: sans-serif; font-size: 10px; font-weight: 400; color: #64748b; font-style: italic; }
                .vblock { break-inside: avoid; margin-bottom: 16px; }
                .vhead { font-size: 12px; color: #3730a3; margin-bottom: 3px; }
                .vtext { font-family: 'SBL Greek', 'SBL Hebrew', Georgia, serif; font-size: ${isOt ? '19px' : '15px'}; margin-bottom: 6px; padding: 6px 9px; background: #f8fafc; border-left: 3px solid #4f46e5; }
                .muted { font-size: 11px; color: #64748b; font-style: italic; }
                .foot { margin-top: 18px; font-size: 10px; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 6px; }
                @media print { body { margin: 12px; } }
            </style>
        </head><body>
            <h1>LexFlow ${state.activeTab === 'vocab' ? 'Vocabulary Sheet' : "Reader's Parsing Sheet"}: ${escapeHtml(refLabel)}</h1>
            <div class="meta"><strong>Base Text:</strong> ${escapeHtml(editionName)} &bull; <strong>Filter:</strong> ${escapeHtml(freqLabel)} &bull; <strong>Exclusions:</strong> ${escapeHtml(exModeLabel)} &bull; <strong>Items:</strong> ${totalExportItems}</div>
            ${contentHtml}
            <div class="foot">Generated by LexFlow &bull; SBLGNT (&copy; 2010 Society of Biblical Literature &amp; Logos Bible Software, CC BY 4.0) &bull; MorphGNT (CC BY-SA 3.0) &bull; WLC / OpenScriptures MorphHB (CC BY 4.0)</div>
            <script>window.onload = function(){ window.print(); };</script>
        </body></html>`);
        w.document.close();
    }

    function exportAnkiCsv() {
        const isOt = state.bookNum <= 39;
        const bName = BOOK_NAMES[state.bookNum] || 'Book';
        const refSlug = `${bName.replace(/\s+/g, '_')}_${state.chapter}_${state.startVerse}-${state.endVerse}`;
        const csvEsc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
        const { mode, exportVocab, exportVerses } = getExportDatasets();

        const lines = [];
        if (state.activeTab === 'vocab') {
            lines.push(['Lemma', 'Transliteration', 'POS', 'Gloss', 'Passage_Count', 'Verses', isOt ? 'OT_Frequency' : 'NT_Frequency', 'Strongs', 'Status', 'Passage'].map(csvEsc).join(','));
            exportVocab.forEach((r) => {
                const verses = Array.from(r.verses).sort((a,b)=>a-b).map(v=>`${bName} ${state.chapter}:${v}`).join('; ');
                const status = (mode === 'strike' && r.isExcluded) ? 'Excluded' : 'Active';
                lines.push([r.lemma, r.translit, r.pos, r.gloss, r.inRangeCount, verses, r.corpusCount || '', r.strongs, status, `${bName} ${state.chapter}:${state.startVerse}-${state.endVerse}`].map(csvEsc).join(','));
            });
        } else {
            lines.push(['Reference', 'Surface_Form', 'Lemma', 'Parsing_Compact', 'Parsing_Full', 'Gloss', isOt ? 'OT_Frequency' : 'NT_Frequency', 'Strongs', 'Status'].map(csvEsc).join(','));
            exportVerses.forEach((vg) => {
                vg.tokens.forEach((t) => {
                    const status = (mode === 'strike' && t.isExcluded) ? 'Excluded' : 'Active';
                    lines.push([`${bName} ${state.chapter}:${vg.verse}`, t.surface, t.lemma, t.parseCompact, t.parseFull, t.gloss, t.corpusCount || '', t.strongs, status].map(csvEsc).join(','));
                });
            });
        }

        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `LexFlow_${state.activeTab === 'vocab' ? 'Vocab' : 'Parsing'}_${refSlug}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function addVocabSheetToClauseNotes() {
        const isOt = state.bookNum <= 39;
        const bName = BOOK_NAMES[state.bookNum] || 'Book';
        const refLabel = `${bName} ${state.chapter}:${state.startVerse}${state.endVerse > state.startVerse ? '–' + state.endVerse : ''}`;
        const { mode, exportVocab } = getExportDatasets();
        const topItems = exportVocab.slice(0, 30).map((r) => {
            const st = (mode === 'strike' && r.isExcluded) ? ' style="text-decoration:line-through;opacity:0.55;"' : '';
            return `<li${st}><strong>${escapeHtml(r.lemma)}</strong>${r.translit ? ` <em>(${escapeHtml(r.translit)})</em>` : ''} [${escapeHtml(r.strongs || r.pos)}] — ${escapeHtml(r.gloss || '—')}${r.corpusCount ? ` <em>(${r.corpusCount}&times; ${isOt ? 'OT' : 'NT'})</em>` : ''}</li>`;
        }).join('');
        const snippet = `<div style="padding:8px 10px;border-left:3px solid #0f766e;background:rgba(15,118,110,0.06);border-radius:4px;"><strong>📚 ${isOt ? 'WLC' : 'SBLGNT'} Vocabulary Sheet (${escapeHtml(refLabel)}):</strong><ul style="margin:4px 0 0 18px;padding:0;">${topItems}</ul></div>`;
        closeVocabSheetModal();
        if (typeof window.addNoteToPassageClauseNotes === 'function') {
            window.addNoteToPassageClauseNotes(snippet, { preferredVerse: state.startVerse, openDrawer: true });
        } else {
            const m = document.getElementById('masterNoteEditor');
            if (m) {
                m.innerHTML += snippet;
                if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
            }
        }
    }

    /* =========================================================================
       PUBLIC API & ENTRY POINT INJECTION
       ========================================================================= */
    function openVocabSheetModal(bookNum = null, chapter = null, startVerse = null, endVerse = null, tab = null) {
        if (bookNum && chapter) {
            state.bookNum = parseInt(bookNum, 10);
            state.chapter = parseInt(chapter, 10);
            state.startVerse = parseInt(startVerse || 1, 10);
            state.endVerse = parseInt(endVerse || 200, 10);
        } else {
            const r = getActiveWorkspaceRange();
            state.bookNum = r.bookNum;
            state.chapter = r.chapter;
            state.startVerse = r.startVerse;
            state.endVerse = r.endVerse;
        }
        if (tab === 'vocab' || tab === 'parsing') state.activeTab = tab;
        const ov = ensureModalDom();
        ov.classList.add('open');
        loadAndRenderPassage();
    }

    function closeVocabSheetModal() {
        const ov = document.getElementById('lfVocabSheetOverlay');
        if (ov) ov.classList.remove('open');
    }

    window.openVocabSheetModal = openVocabSheetModal;
    window.closeVocabSheetModal = closeVocabSheetModal;

    function injectEntryPoints() {
        // 1. Sticky Power Quick Bar
        const leftSlot = document.getElementById('lfPowerBarLeft');
        if (leftSlot && !document.getElementById('lfQuickVocabSheetBtn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'lfQuickVocabSheetBtn';
            btn.className = 'glass-control inline-flex items-center space-x-1.5 cursor-pointer px-2.5 py-1 text-teal-700 dark:text-teal-300 font-bold text-xs';
            btn.title = "Open SBLGNT (NT) & WLC (OT) Vocabulary & Reader's Parsing Sheet (with Frequency Filters, Quiz Mode, PDF & Anki CSV Export)";
            btn.innerHTML = '<i class="fa-solid fa-list-check text-teal-500"></i><span>Vocab &amp; Parsing</span>';
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openVocabSheetModal();
            });
            leftSlot.appendChild(btn);
        }

        // 2. Left Tools Sidebar
        const sideAnchor = document.getElementById('sidebarTcStudioBtn') || document.getElementById('sidebarBibleMapsBtn');
        if (sideAnchor && !document.getElementById('sidebarVocabSheetBtn')) {
            const sBtn = document.createElement('button');
            sBtn.type = 'button';
            sBtn.id = 'sidebarVocabSheetBtn';
            sBtn.className = 'glass-control w-full text-teal-700 dark:text-teal-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
            sBtn.title = "Open SBLGNT & WLC Vocabulary & Reader's Parsing Sheet";
            sBtn.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-list-check text-teal-500 w-4 text-center"></i><span>Vocab &amp; Parsing Sheet</span></span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">SBL/WLC</span>';
            sBtn.addEventListener('click', () => openVocabSheetModal());
            sideAnchor.parentNode.insertBefore(sBtn, sideAnchor.nextSibling);
        }

        // 3. Right-Click Context Menu
        const ctxMenu = document.getElementById('contextMenu');
        if (ctxMenu && !document.getElementById('ctxItemVocabSheet')) {
            const item = document.createElement('div');
            item.id = 'ctxItemVocabSheet';
            item.className = 'ctx-item text-teal-600 dark:text-teal-400 font-semibold';
            item.innerHTML = '<i class="fa-solid fa-list-check text-xs"></i><span>Vocab &amp; Parsing Sheet</span>';
            item.addEventListener('click', () => {
                if (typeof window.hideContextMenu === 'function') window.hideContextMenu();
                openVocabSheetModal();
            });
            const tcItem = document.getElementById('ctxItemTextualCriticism');
            if (tcItem && tcItem.nextSibling) ctxMenu.insertBefore(item, tcItem.nextSibling);
            else ctxMenu.appendChild(item);
        }
    }

    function boot() {
        injectEntryPoints();
        setTimeout(injectEntryPoints, 950);
        setTimeout(injectEntryPoints, 2200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 520));
    } else {
        setTimeout(boot, 520);
    }
})();
