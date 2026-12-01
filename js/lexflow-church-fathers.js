/* ============================================================================
 * LexFlow Church Fathers Engine (js/lexflow-church-fathers.js)
 * Full Old & New Testament Patristic Quotations & Commentary Explorer
 *
 * - Streams 70,000+ public-domain patristic quotations (Ante-Nicene, Nicene &
 *   Post-Nicene Fathers) from HistoricalChristianFaith/Commentaries-Database
 *   via CORS-friendly CDN (jsDelivr + raw.githubusercontent.com) with 7-day
 *   IndexedDB caching so virtually every NT & OT verse has rich coverage.
 * - Matches both single-verse files (`Hebrews 1_1.toml`) and multi-verse range
 *   files (`Hebrews 1_1-4.toml`) across every verse in the range.
 * - Adds `CF Tags: Off / On` toggle pill next to `OT→NT`, inline verse badges
 *   for visible chapters only (zero lag on 31,102 verses), a full Patristic
 *   Reader Modal with era filtering + search + 1-click Add to Clause/Master
 *   Notes, right-click menu lookup, and CCEL/HCF credits card in the sidebar.
 * - Strips `.lf-cf-inline-badge` safely during `captureModifiedChaptersFromDOM`
 *   so badges never leak into saved projects or cloud sync.
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfChurchFathersLoaded) return;
    window.__lfChurchFathersLoaded = true;

    const CF_STORAGE_TOGGLE_KEY = 'lexflow_cf_tags_visible_v1';
    const CF_IDB_NAME = 'LexFlowPatristicCacheV2';
    const CF_IDB_STORE = 'patristic';
    const CF_INDEX_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

    const REPO_OWNER = 'HistoricalChristianFaith';
    const REPO_NAME = 'Commentaries-Database';
    const REPO_BRANCH = 'master';

    // -------------------------------------------------------------------------
    // 1. CANONICAL BOOK MAPPING (66 BOOKS + PATRISTIC ALIASES)
    // -------------------------------------------------------------------------
    const BOOKS = [
        [1, 'Genesis', 'genesis', ['genesis', 'gen', 'ge', 'gn']],
        [2, 'Exodus', 'exodus', ['exodus', 'exod', 'ex', 'exo']],
        [3, 'Leviticus', 'leviticus', ['leviticus', 'lev', 'le', 'lv']],
        [4, 'Numbers', 'numbers', ['numbers', 'num', 'nu', 'nm']],
        [5, 'Deuteronomy', 'deuteronomy', ['deuteronomy', 'deut', 'dt', 'de']],
        [6, 'Joshua', 'joshua', ['joshua', 'josh', 'jos']],
        [7, 'Judges', 'judges', ['judges', 'judg', 'jdg']],
        [8, 'Ruth', 'ruth', ['ruth', 'ru', 'rth']],
        [9, '1 Samuel', '1-samuel', ['1 samuel', '1samuel', 'i samuel', '1sam', '1sa', '1 kingdoms', '1kings_lxx']],
        [10, '2 Samuel', '2-samuel', ['2 samuel', '2samuel', 'ii samuel', '2sam', '2sa', '2 kingdoms']],
        [11, '1 Kings', '1-kings', ['1 kings', '1kings', 'i kings', '1kgs', '1ki', '3 kingdoms']],
        [12, '2 Kings', '2-kings', ['2 kings', '2kings', 'ii kings', '2kgs', '2ki', '4 kingdoms']],
        [13, '1 Chronicles', '1-chronicles', ['1 chronicles', '1chronicles', 'i chronicles', '1chr', '1ch']],
        [14, '2 Chronicles', '2-chronicles', ['2 chronicles', '2chronicles', 'ii chronicles', '2chr', '2ch']],
        [15, 'Ezra', 'ezra', ['ezra', 'ezr']],
        [16, 'Nehemiah', 'nehemiah', ['nehemiah', 'neh', 'ne']],
        [17, 'Esther', 'esther', ['esther', 'esth', 'est']],
        [18, 'Job', 'job', ['job', 'jb']],
        [19, 'Psalms', 'psalms', ['psalms', 'psalm', 'ps', 'psa']],
        [20, 'Proverbs', 'proverbs', ['proverbs', 'prov', 'pr', 'prv']],
        [21, 'Ecclesiastes', 'ecclesiastes', ['ecclesiastes', 'eccl', 'ecc', 'qoheleth']],
        [22, 'Song of Solomon', 'song-of-solomon', ['song of solomon', 'song of songs', 'songofsolomon', 'songofsongs', 'songs', 'song', 'canticles', 'cant']],
        [23, 'Isaiah', 'isaiah', ['isaiah', 'isa', 'is', 'isaias']],
        [24, 'Jeremiah', 'jeremiah', ['jeremiah', 'jer', 'je', 'jeremias']],
        [25, 'Lamentations', 'lamentations', ['lamentations', 'lam', 'la']],
        [26, 'Ezekiel', 'ezekiel', ['ezekiel', 'ezek', 'eze', 'ezechiel']],
        [27, 'Daniel', 'daniel', ['daniel', 'dan', 'da', 'dn']],
        [28, 'Hosea', 'hosea', ['hosea', 'hos', 'ho', 'osee']],
        [29, 'Joel', 'joel', ['joel', 'jl', 'joe']],
        [30, 'Amos', 'amos', ['amos', 'am']],
        [31, 'Obadiah', 'obadiah', ['obadiah', 'obad', 'ob', 'abdias']],
        [32, 'Jonah', 'jonah', ['jonah', 'jon', 'jnh', 'jonas']],
        [33, 'Micah', 'micah', ['micah', 'mic', 'mi', 'micheas']],
        [34, 'Nahum', 'nahum', ['nahum', 'nah', 'na']],
        [35, 'Habakkuk', 'habakkuk', ['habakkuk', 'hab', 'hb', 'habacuc']],
        [36, 'Zephaniah', 'zephaniah', ['zephaniah', 'zeph', 'zep', 'sophonias']],
        [37, 'Haggai', 'haggai', ['haggai', 'hag', 'hg', 'aggeus']],
        [38, 'Zechariah', 'zechariah', ['zechariah', 'zech', 'zec', 'zacharias']],
        [39, 'Malachi', 'malachi', ['malachi', 'mal', 'ml', 'malachias']],
        [40, 'Matthew', 'matthew', ['matthew', 'matt', 'mt', 'mat']],
        [41, 'Mark', 'mark', ['mark', 'mk', 'mrk', 'mar']],
        [42, 'Luke', 'luke', ['luke', 'lk', 'luk']],
        [43, 'John', 'john', ['john', 'jhn', 'jn', 'joh']],
        [44, 'Acts', 'acts', ['acts', 'acts of the apostles', 'act', 'ac']],
        [45, 'Romans', 'romans', ['romans', 'rom', 'ro', 'rm']],
        [46, '1 Corinthians', '1-corinthians', ['1 corinthians', '1corinthians', 'i corinthians', '1cor', '1co']],
        [47, '2 Corinthians', '2-corinthians', ['2 corinthians', '2corinthians', 'ii corinthians', '2cor', '2co']],
        [48, 'Galatians', 'galatians', ['galatians', 'gal', 'ga']],
        [49, 'Ephesians', 'ephesians', ['ephesians', 'eph', 'ep']],
        [50, 'Philippians', 'philippians', ['philippians', 'php', 'phil', 'pp']],
        [51, 'Colossians', 'colossians', ['colossians', 'col', 'co']],
        [52, '1 Thessalonians', '1-thessalonians', ['1 thessalonians', '1thessalonians', 'i thessalonians', '1thess', '1th', '1thes']],
        [53, '2 Thessalonians', '2-thessalonians', ['2 thessalonians', '2thessalonians', 'ii thessalonians', '2thess', '2th', '2thes']],
        [54, '1 Timothy', '1-timothy', ['1 timothy', '1timothy', 'i timothy', '1tim', '1ti']],
        [55, '2 Timothy', '2-timothy', ['2 timothy', '2timothy', 'ii timothy', '2tim', '2ti']],
        [56, 'Titus', 'titus', ['titus', 'tit', 'ti']],
        [57, 'Philemon', 'philemon', ['philemon', 'phlm', 'phm']],
        [58, 'Hebrews', 'hebrews', ['hebrews', 'heb', 'he']],
        [59, 'James', 'james', ['james', 'jas', 'jam', 'jm']],
        [60, '1 Peter', '1-peter', ['1 peter', '1peter', 'i peter', '1pet', '1pe', '1pt']],
        [61, '2 Peter', '2-peter', ['2 peter', '2peter', 'ii peter', '2pet', '2pe', '2pt']],
        [62, '1 John', '1-john', ['1 john', '1john', 'i john', '1jhn', '1jn', '1jo']],
        [63, '2 John', '2-john', ['2 john', '2john', 'ii john', '2jhn', '2jn', '2jo']],
        [64, '3 John', '3-john', ['3 john', '3john', 'iii john', '3jhn', '3jn', '3jo']],
        [65, 'Jude', 'jude', ['jude', 'jud', 'jd']],
        [66, 'Revelation', 'revelation', ['revelation', 'revelations', 'rev', 're', 'rv', 'apocalypse']]
    ];

    const BOOK_BY_NUM = {};
    const BOOK_ALIAS_TO_NUM = {};
    BOOKS.forEach(([num, name, slug, aliases]) => {
        BOOK_BY_NUM[num] = { num, name, slug };
        BOOK_ALIAS_TO_NUM[name.toLowerCase()] = num;
        BOOK_ALIAS_TO_NUM[name.toLowerCase().replace(/\s+/g, '')] = num;
        aliases.forEach((a) => {
            BOOK_ALIAS_TO_NUM[a.toLowerCase()] = num;
            BOOK_ALIAS_TO_NUM[a.toLowerCase().replace(/\s+/g, '')] = num;
        });
    });

    function resolveBookNum(bookRaw) {
        if (!bookRaw) return null;
        const clean = String(bookRaw)
            .toLowerCase()
            .replace(/[_-]+/g, ' ')
            .replace(/\./g, '')
            .replace(/\s+/g, ' ')
            .trim();
        if (BOOK_ALIAS_TO_NUM[clean]) return BOOK_ALIAS_TO_NUM[clean];
        const compact = clean.replace(/\s+/g, '');
        if (BOOK_ALIAS_TO_NUM[compact]) return BOOK_ALIAS_TO_NUM[compact];
        return null;
    }

    // -------------------------------------------------------------------------
    // 2. CHURCH FATHER METADATA (DATES & ERA CLASSIFICATION)
    // -------------------------------------------------------------------------
    const FATHER_META = {
        'Clement of Rome': { date: 'c. 96 AD', era: 'ante-nicene' },
        'Didache': { date: 'c. 100 AD', era: 'ante-nicene' },
        'Ignatius of Antioch': { date: 'c. 110 AD', era: 'ante-nicene' },
        'Polycarp': { date: 'c. 115 AD', era: 'ante-nicene' },
        'Polycarp of Smyrna': { date: 'c. 115 AD', era: 'ante-nicene' },
        'Epistle of Barnabas': { date: 'c. 130 AD', era: 'ante-nicene' },
        'Papias': { date: 'c. 130 AD', era: 'ante-nicene' },
        'Shepherd of Hermas': { date: 'c. 140 AD', era: 'ante-nicene' },
        'Justin Martyr': { date: 'c. 155 AD', era: 'ante-nicene' },
        'Tatian': { date: 'c. 170 AD', era: 'ante-nicene' },
        'Athenagoras': { date: 'c. 177 AD', era: 'ante-nicene' },
        'Theophilus of Antioch': { date: 'c. 180 AD', era: 'ante-nicene' },
        'Irenaeus': { date: 'c. 180 AD', era: 'ante-nicene' },
        'Irenaeus of Lyons': { date: 'c. 180 AD', era: 'ante-nicene' },
        'Clement of Alexandria': { date: 'c. 195 AD', era: 'ante-nicene' },
        'Tertullian': { date: 'c. 200 AD', era: 'ante-nicene' },
        'Hippolytus of Rome': { date: 'c. 215 AD', era: 'ante-nicene' },
        'Hippolytus': { date: 'c. 215 AD', era: 'ante-nicene' },
        'Origen': { date: 'c. 230 AD', era: 'ante-nicene' },
        'Origen of Alexandria': { date: 'c. 230 AD', era: 'ante-nicene' },
        'Cyprian': { date: 'c. 250 AD', era: 'ante-nicene' },
        'Cyprian of Carthage': { date: 'c. 250 AD', era: 'ante-nicene' },
        'Novatian': { date: 'c. 250 AD', era: 'ante-nicene' },
        'Gregory Thaumaturgus': { date: 'c. 260 AD', era: 'ante-nicene' },
        'Dionysius of Alexandria': { date: 'c. 260 AD', era: 'ante-nicene' },
        'Methodius': { date: 'c. 290 AD', era: 'ante-nicene' },
        'Victorinus of Pettau': { date: 'c. 300 AD', era: 'ante-nicene' },
        'Arnobius': { date: 'c. 305 AD', era: 'ante-nicene' },
        'Lactantius': { date: 'c. 310 AD', era: 'ante-nicene' },
        'Eusebius of Caesarea': { date: 'c. 325 AD', era: 'nicene' },
        'Athanasius': { date: 'c. 350 AD', era: 'nicene' },
        'Athanasius of Alexandria': { date: 'c. 350 AD', era: 'nicene' },
        'Aphrahat the Persian Sage': { date: 'c. 340 AD', era: 'nicene' },
        'Cyril of Jerusalem': { date: 'c. 350 AD', era: 'nicene' },
        'Hilary of Poitiers': { date: 'c. 360 AD', era: 'nicene' },
        'Ephrem the Syrian': { date: 'c. 365 AD', era: 'nicene' },
        'Basil of Caesarea': { date: 'c. 370 AD', era: 'nicene' },
        'Basil the Great': { date: 'c. 370 AD', era: 'nicene' },
        'Gregory of Nazianzus': { date: 'c. 380 AD', era: 'nicene' },
        'Gregory of Nyssa': { date: 'c. 385 AD', era: 'nicene' },
        'Didymus the Blind': { date: 'c. 385 AD', era: 'nicene' },
        'Ambrose of Milan': { date: 'c. 385 AD', era: 'nicene' },
        'Ambrosiaster': { date: 'c. 380 AD', era: 'nicene' },
        'Epiphanius of Salamis': { date: 'c. 385 AD', era: 'nicene' },
        'John Chrysostom': { date: 'c. 395 AD', era: 'nicene' },
        'Jerome': { date: 'c. 405 AD', era: 'nicene' },
        'Rufinus of Aquileia': { date: 'c. 405 AD', era: 'nicene' },
        'Theodore of Mopsuestia': { date: 'c. 415 AD', era: 'nicene' },
        'Augustine of Hippo': { date: 'c. 415 AD', era: 'nicene' },
        'Augustine': { date: 'c. 415 AD', era: 'nicene' },
        'John Cassian': { date: 'c. 425 AD', era: 'nicene' },
        'Cyril of Alexandria': { date: 'c. 430 AD', era: 'nicene' },
        'Theodoret of Cyrus': { date: 'c. 445 AD', era: 'nicene' },
        'Theodoret of Cyrrhus': { date: 'c. 445 AD', era: 'nicene' },
        'Peter Chrysologus': { date: 'c. 445 AD', era: 'nicene' },
        'Leo the Great': { date: 'c. 450 AD', era: 'nicene' },
        'Severus of Antioch': { date: 'c. 520 AD', era: 'post-nicene' },
        'Caesarius of Arles': { date: 'c. 530 AD', era: 'post-nicene' },
        'Cassiodorus': { date: 'c. 550 AD', era: 'post-nicene' },
        'Oecumenius': { date: 'c. 550 AD', era: 'post-nicene' },
        'Gregory the Great': { date: 'c. 595 AD', era: 'post-nicene' },
        'Andreas of Caesarea': { date: 'c. 600 AD', era: 'post-nicene' },
        'Isidore of Seville': { date: 'c. 620 AD', era: 'post-nicene' },
        'Maximus the Confessor': { date: 'c. 640 AD', era: 'post-nicene' },
        'Bede the Venerable': { date: 'c. 720 AD', era: 'post-nicene' },
        'Bede': { date: 'c. 720 AD', era: 'post-nicene' },
        'John of Damascus': { date: 'c. 735 AD', era: 'post-nicene' },
        'John Damascene': { date: 'c. 735 AD', era: 'post-nicene' },
        'Theophylact of Ohrid': { date: 'c. 1090 AD', era: 'post-nicene' },
        'Thomas Aquinas': { date: 'c. 1265 AD', era: 'post-nicene' }
    };

    const PRIORITY_FATHERS = [
        'John Chrysostom', 'Augustine of Hippo', 'Jerome', 'Origen', 'Cyril of Alexandria',
        'Theodoret of Cyrus', 'Irenaeus', 'Tertullian', 'Clement of Alexandria', 'Athanasius',
        'Basil of Caesarea', 'Gregory of Nyssa', 'Gregory of Nazianzus', 'Ambrose of Milan',
        'Hilary of Poitiers', 'Cyprian', 'Ignatius of Antioch', 'Justin Martyr', 'Hippolytus of Rome',
        'Ephrem the Syrian', 'Gregory the Great', 'Bede the Venerable', 'John of Damascus',
        'John Damascene', 'Leo the Great', 'Cyril of Jerusalem', 'Clement of Rome', 'Polycarp',
        'Eusebius of Caesarea', 'Ambrosiaster', 'Theodore of Mopsuestia', 'Didymus the Blind',
        'Novatian', 'Lactantius', 'Theophylact of Ohrid', 'Oecumenius', 'Andreas of Caesarea',
        'John Cassian', 'Peter Chrysologus', 'Maximus the Confessor'
    ];

    function getFatherMeta(name) {
        if (!name) return { date: 'Early Church', era: 'nicene' };
        if (FATHER_META[name]) return FATHER_META[name];
        const lower = name.toLowerCase();
        for (const k of Object.keys(FATHER_META)) {
            if (lower.includes(k.toLowerCase()) || k.toLowerCase().includes(lower)) {
                return FATHER_META[k];
            }
        }
        if (/council of nicaea|council of constantinople|council of ephesus|council of chalcedon/i.test(name)) {
            return { date: '4th–5th c.', era: 'nicene' };
        }
        return { date: 'Patristic Era', era: 'post-nicene' };
    }

    function eraRank(era) {
        if (era === 'ante-nicene') return 1;
        if (era === 'nicene') return 2;
        return 3;
    }

    function eraBadgeInfo(era) {
        if (era === 'ante-nicene') {
            return { label: 'Ante-Nicene', cls: 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700' };
        }
        if (era === 'nicene') {
            return { label: 'Nicene', cls: 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700' };
        }
        return { label: 'Post-Nicene', cls: 'bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700' };
    }

    // -------------------------------------------------------------------------
    // 3. BUILT-IN INSTANT STARTER QUOTES (WORKS OFFLINE & WHILE INDEX LOADS)
    //    Merged seamlessly with the live 70,000+ database without duplicates!
    // -------------------------------------------------------------------------
    const BUILTIN_QUOTES = {
        '1_1': [
            { vs: 1, ve: 1, author: 'Irenaeus', sourceTitle: 'Against Heresies, Book II, Ch. 2', sourceUrl: 'https://www.ccel.org/ccel/schaff/anf01.ix.iii.iii.html', quote: 'For God did not stand in need of angels to make the things which He had determined with Himself beforehand should be made, as if He did not possess His own hands. For with Him were always present the Word and Wisdom, the Son and the Spirit, by whom and in whom, freely and spontaneously, He made all things.' },
            { vs: 1, ve: 2, author: 'Basil of Caesarea', sourceTitle: 'Hexaemeron, Homily I & II', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf208.viii.ii.html', quote: '"In the beginning God created the heaven and the earth." The beginning of time is not yet time, nor even the least particle of it. And the Spirit of God was hovering over the waters—that is, preparing the nature of water to produce living beings, just as a bird broods over her eggs and imparts vital force to them.' },
            { vs: 1, ve: 3, author: 'Augustine of Hippo', sourceTitle: 'Confessions, Book XI, Ch. 5–9', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf101.vi.xi.html', quote: 'In this Beginning, O God, You made heaven and earth, in Your Word, in Your Son, in Your Power, in Your Wisdom, in Your Truth, wondrously speaking and wondrously making. Who shall comprehend it?' }
        ],
        '43_1': [
            { vs: 1, ve: 3, author: 'Irenaeus', sourceTitle: 'Against Heresies, Book III, Ch. 11', sourceUrl: 'https://www.ccel.org/ccel/schaff/anf01.ix.iv.xii.html', quote: 'John, the disciple of the Lord, preaches this faith, and seeks by the proclamation of the Gospel to remove that error which by Cerinthus had been sown among men... declaring that there is one Almighty God, who made all things by His Word, both visible and invisible.' },
            { vs: 1, ve: 1, author: 'John Chrysostom', sourceTitle: 'Homilies on the Gospel of John, Homily II', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf114.iv.iv.html', quote: 'Moses begins with the creation of the world, saying, "In the beginning God created the heaven and the earth." John, however, rising above all created things, leads us straight to the Creator Himself: "In the beginning was the Word," showing His eternity.' },
            { vs: 14, ve: 14, author: 'Athanasius', sourceTitle: 'On the Incarnation, §54', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf204.vii.html', quote: 'For the Son of God became man so that we might become God [partakers of the divine nature]; and He manifested Himself by a body that we might receive the idea of the unseen Father.' }
        ],
        '58_1': [
            { vs: 1, ve: 2, author: 'Clement of Rome', sourceTitle: 'First Epistle to the Corinthians, Ch. 36', sourceUrl: 'https://www.ccel.org/ccel/schaff/anf01.ii.ii.xxxvi.html', quote: 'Who, being the brightness of His majesty, is by so much greater than the angels, as He hath by inheritance obtained a more excellent name than they. For it is thus written: "Who maketh His angels spirits, and His ministers a flame of fire." (Earliest surviving patristic echo of Hebrews 1:3–7, c. 96 AD!)' },
            { vs: 1, ve: 4, author: 'John Chrysostom', sourceTitle: 'Homilies on the Epistle to the Hebrews, Homily I & II', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf114.v.iii.html', quote: 'Because the Jews prided themselves on the prophets, Paul shows that the very same God who spoke through the prophets has now spoken in His Son—not merely a servant, but the Heir of all things, the Radiance of His glory, and the exact imprint of His substance, upholding all things by the word of His power.' },
            { vs: 3, ve: 3, author: 'Athanasius', sourceTitle: 'Four Discourses Against the Arians, Discourse I, §12', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf204.xxi.ii.ii.html', quote: 'Who can even imagine that the Radiance of God’s glory ever did not exist? For as light is never without its radiance, so the Father was never without the Son, who is the Radiance of His glory and the express image of His person.' },
            { vs: 3, ve: 4, author: 'Origen', sourceTitle: 'On First Principles (De Principiis), Book I, Ch. 2', sourceUrl: 'https://www.ccel.org/ccel/schaff/anf04.vi.v.iii.html', quote: 'Paul calls Him "the brightness of His glory, and the express image of His person," showing that the Son is generated from the Father as brightness is generated from light, co-eternal and inseparable from His glory.' }
        ],
        '61_1': [
            { vs: 1, ve: 4, author: 'Athanasius', sourceTitle: 'Discourses Against the Arians & Letters to Serapion', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf204.html', quote: 'Through His precious and exceedingly great promises we become partakers of the divine nature—not by ceasing to be creatures, but by union with the Son through the indwelling Spirit who renews us in the image of God.' },
            { vs: 3, ve: 4, author: 'Cyril of Alexandria', sourceTitle: 'Commentary on 2 Peter & Thesaurus', sourceUrl: 'https://www.ccel.org/ccel/pearse/morefathers/files/', quote: 'His divine power has granted us everything pertaining to life and godliness through the true knowledge of Him who called us by His own glory and excellence, freeing us from the corruption that is in the world through disordered desire.' }
        ]
    };

    // -------------------------------------------------------------------------
    // 4. INDEXEDDB PERSISTENT CACHE (7-DAY INDEX + INDIVIDUAL TOML QUOTES)
    // -------------------------------------------------------------------------
    let dbPromise = null;
    function openPatristicDB() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve) => {
            try {
                const req = indexedDB.open(CF_IDB_NAME, 1);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(CF_IDB_STORE)) {
                        db.createObjectStore(CF_IDB_STORE);
                    }
                };
                req.onsuccess = (e) => resolve(e.target.result);
                req.onerror = () => resolve(null);
            } catch (e) {
                resolve(null);
            }
        });
        return dbPromise;
    }

    async function idbGet(key) {
        const db = await openPatristicDB();
        if (!db) return null;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(CF_IDB_STORE, 'readonly');
                const req = tx.objectStore(CF_IDB_STORE).get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            } catch (e) {
                resolve(null);
            }
        });
    }

    async function idbSet(key, val) {
        const db = await openPatristicDB();
        if (!db) return;
        try {
            const tx = db.transaction(CF_IDB_STORE, 'readwrite');
            tx.objectStore(CF_IDB_STORE).put(val, key);
        } catch (e) {}
    }

    // -------------------------------------------------------------------------
    // 5. FULL CORPUS INDEX LOADER (70,000+ FILES, 3-TIER CORS FALLBACK)
    // -------------------------------------------------------------------------
    let chapterIndex = null;
    let totalIndexedFiles = 0;
    let totalIndexedFathers = 0;
    let indexLoadPromise = null;
    let indexStatusText = 'Ready';
    let isCfTagsVisible = localStorage.getItem(CF_STORAGE_TOGGLE_KEY) === 'true';

    const quoteContentCache = new Map();

    function parseRepoPathToIndexEntry(rawPath) {
        if (!rawPath) return null;
        const cleanPath = String(rawPath).replace(/^\/+/, '');
        if (!cleanPath.endsWith('.toml')) return null;

        const slashIdx = cleanPath.lastIndexOf('/');
        if (slashIdx <= 0) return null;

        const dirPart = cleanPath.slice(0, slashIdx);
        const fileName = cleanPath.slice(slashIdx + 1, -5);
        if (fileName.toLowerCase() === 'metadata') return null;

        const dirSegs = dirPart.split('/').filter(Boolean);
        let fatherName = dirSegs[dirSegs.length - 1];
        if (/^(commentaries|data|books|ot|nt)$/i.test(fatherName) && dirSegs.length > 1) {
            fatherName = dirSegs[0];
        }

        const m = fileName.match(/^(.+?)\s+(\d+)[_:](\d+)(?:\s*[-–—_]\s*(\d+))?$/);
        if (!m) return null;

        const bookNum = resolveBookNum(m[1]);
        if (!bookNum) return null;

        const chapter = parseInt(m[2], 10);
        const vs = parseInt(m[3], 10);
        const ve = m[4] ? Math.max(vs, parseInt(m[4], 10)) : vs;
        if (!chapter || !vs) return null;

        return {
            chapKey: `${bookNum}_${chapter}`,
            entry: { f: fatherName, p: cleanPath, vs, ve }
        };
    }

    function buildChapterIndexFromPaths(paths) {
        const idx = {};
        const fathersSet = new Set();
        let fileCount = 0;

        for (let i = 0; i < paths.length; i++) {
            const parsed = parseRepoPathToIndexEntry(paths[i]);
            if (!parsed) continue;
            if (!idx[parsed.chapKey]) idx[parsed.chapKey] = [];
            idx[parsed.chapKey].push(parsed.entry);
            fathersSet.add(parsed.entry.f);
            fileCount++;
        }

        Object.keys(idx).forEach((ck) => {
            idx[ck].sort((a, b) => {
                const ma = getFatherMeta(a.f);
                const mb = getFatherMeta(b.f);
                const er = eraRank(ma.era) - eraRank(mb.era);
                if (er !== 0) return er;
                return a.f.localeCompare(b.f);
            });
        });

        return { idx, fileCount, fatherCount: fathersSet.size };
    }

    async function fetchRepoPathsTier1JsDelivr() {
        for (const branch of [REPO_BRANCH, 'main']) {
            try {
                const url = `https://data.jsdelivr.com/v1/packages/gh/${REPO_OWNER}/${REPO_NAME}@${branch}?structure=flat`;
                const res = await fetch(url);
                if (!res.ok) continue;
                const json = await res.json();
                if (json && Array.isArray(json.files) && json.files.length > 500) {
                    return {
                        branch,
                        paths: json.files.map((f) => f.name || '').filter((p) => p.endsWith('.toml'))
                    };
                }
            } catch (e) {}
        }
        return null;
    }

    async function fetchRepoPathsTier2GitHubTree() {
        for (const branch of [REPO_BRANCH, 'main']) {
            try {
                const url = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${branch}?recursive=1`;
                const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
                if (!res.ok) continue;
                const json = await res.json();
                if (json && Array.isArray(json.tree) && json.tree.length > 500) {
                    const paths = [];
                    for (let i = 0; i < json.tree.length; i++) {
                        const item = json.tree[i];
                        if (item.type === 'blob' && item.path && item.path.endsWith('.toml')) {
                            paths.push(item.path);
                        }
                    }
                    if (paths.length > 500) {
                        return { branch, paths, truncated: Boolean(json.truncated) };
                    }
                }
            } catch (e) {}
        }
        return null;
    }

    async function fetchRepoPathsTier3PriorityFathers() {
        for (const branch of [REPO_BRANCH, 'main']) {
            try {
                const rootRes = await fetch(
                    `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${branch}`,
                    { headers: { Accept: 'application/vnd.github+json' } }
                );
                if (!rootRes.ok) continue;
                const rootJson = await rootRes.json();
                if (!rootJson || !Array.isArray(rootJson.tree)) continue;

                const folderMap = new Map();
                rootJson.tree.forEach((item) => {
                    if (item.type === 'tree' && item.path && item.sha && !item.path.startsWith('.')) {
                        folderMap.set(item.path.toLowerCase(), item);
                    }
                });

                const selectedFolders = [];
                PRIORITY_FATHERS.forEach((pf) => {
                    const match = folderMap.get(pf.toLowerCase());
                    if (match) selectedFolders.push(match);
                });
                for (const [, item] of folderMap.entries()) {
                    if (selectedFolders.length >= 42) break;
                    if (!selectedFolders.includes(item)) selectedFolders.push(item);
                }

                const allPaths = [];
                const batchSize = 8;
                for (let i = 0; i < selectedFolders.length; i += batchSize) {
                    const slice = selectedFolders.slice(i, i + batchSize);
                    const results = await Promise.all(
                        slice.map(async (folder) => {
                            try {
                                const r = await fetch(
                                    `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${folder.sha}?recursive=1`,
                                    { headers: { Accept: 'application/vnd.github+json' } }
                                );
                                if (!r.ok) return [];
                                const j = await r.json();
                                if (!j || !Array.isArray(j.tree)) return [];
                                return j.tree
                                    .filter((t) => t.type === 'blob' && t.path && t.path.endsWith('.toml'))
                                    .map((t) => `${folder.path}/${t.path}`);
                            } catch (e) {
                                return [];
                            }
                        })
                    );
                    results.forEach((arr) => {
                        for (let k = 0; k < arr.length; k++) allPaths.push(arr[k]);
                    });
                }

                if (allPaths.length > 100) {
                    return { branch, paths: allPaths };
                }
            } catch (e) {}
        }
        return null;
    }

    let activeRepoBranch = REPO_BRANCH;

    async function ensurePatristicIndexLoaded(forceRefresh = false) {
        if (chapterIndex && !forceRefresh) return chapterIndex;
        if (indexLoadPromise && !forceRefresh) return indexLoadPromise;

        indexLoadPromise = (async () => {
            try {
                if (!forceRefresh) {
                    const cached = await idbGet('patristic_index_v2');
                    if (
                        cached &&
                        cached.idx &&
                        cached.fileCount > 500 &&
                        Date.now() - (cached.savedAt || 0) < CF_INDEX_TTL_MS
                    ) {
                        chapterIndex = cached.idx;
                        totalIndexedFiles = cached.fileCount;
                        totalIndexedFathers = cached.fatherCount || 0;
                        activeRepoBranch = cached.branch || REPO_BRANCH;
                        indexStatusText = `${totalIndexedFiles.toLocaleString()} citations (${totalIndexedFathers} Fathers)`;
                        updateCfToggleButtonUI();
                        return chapterIndex;
                    }
                }

                indexStatusText = 'Indexing 70k+ Fathers...';
                updateCfToggleButtonUI();

                let result = await fetchRepoPathsTier1JsDelivr();
                if (!result || !result.paths || result.paths.length < 500) {
                    result = await fetchRepoPathsTier2GitHubTree();
                }
                if (!result || !result.paths || result.paths.length < 500) {
                    result = await fetchRepoPathsTier3PriorityFathers();
                }

                if (result && result.paths && result.paths.length > 0) {
                    activeRepoBranch = result.branch || REPO_BRANCH;
                    const built = buildChapterIndexFromPaths(result.paths);
                    chapterIndex = built.idx;
                    totalIndexedFiles = built.fileCount;
                    totalIndexedFathers = built.fatherCount;
                    indexStatusText = `${totalIndexedFiles.toLocaleString()} citations (${totalIndexedFathers} Fathers)`;
                    await idbSet('patristic_index_v2', {
                        idx: chapterIndex,
                        fileCount: totalIndexedFiles,
                        fatherCount: totalIndexedFathers,
                        branch: activeRepoBranch,
                        savedAt: Date.now()
                    });
                } else {
                    chapterIndex = {};
                    indexStatusText = 'Built-in Fathers Ready';
                }
            } catch (err) {
                chapterIndex = chapterIndex || {};
                indexStatusText = 'Built-in Fathers Ready';
            } finally {
                updateCfToggleButtonUI();
                if (isCfTagsVisible) {
                    scheduleDecorateVisibleCfBadges(true);
                }
            }
            return chapterIndex;
        })();

        return indexLoadPromise;
    }

    // -------------------------------------------------------------------------
    // 6. TOML PARSER & ON-DEMAND QUOTE FETCHER (WITH IDB CACHING)
    // -------------------------------------------------------------------------
    const RE_TRIPLE_SINGLE_QUOTE = /quote\s*=\s*'''([\s\S]*?)'''/;
    const RE_TRIPLE_DOUBLE_QUOTE = new RegExp('quote\\s*=\\s*"' + '""([\\s\\S]*?)"' + '""');
    const RE_DOUBLE_QUOTE = /quote\s*=\s*"((?:\\.|[^"\\])*)"/;
    const RE_SINGLE_QUOTE = /quote\s*=\s*'([^']*)'/;

    function parsePatristicToml(tomlText, defaultAuthor, vs, ve) {
        if (!tomlText) return [];
        const entries = [];
        const blocks = tomlText.split(/^\s*\[\[commentary\]\]\s*$/m);

        for (let i = 1; i < blocks.length; i++) {
            const blk = blocks[i];
            if (!blk || !blk.trim()) continue;

            let quote = '';
            const mTripleSingle = blk.match(RE_TRIPLE_SINGLE_QUOTE);
            const mTripleDouble = !mTripleSingle ? blk.match(RE_TRIPLE_DOUBLE_QUOTE) : null;
            const mDouble = (!mTripleSingle && !mTripleDouble) ? blk.match(RE_DOUBLE_QUOTE) : null;
            const mSingle = (!mTripleSingle && !mTripleDouble && !mDouble) ? blk.match(RE_SINGLE_QUOTE) : null;

            if (mTripleSingle) {
                quote = mTripleSingle[1];
            } else if (mTripleDouble) {
                quote = mTripleDouble[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
            } else if (mDouble) {
                quote = mDouble[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
            } else if (mSingle) {
                quote = mSingle[1];
            }

            quote = (quote || '').replace(/\r\n/g, '\n').trim();
            if (!quote) continue;

            const extractField = (key) => {
                const re1 = new RegExp(`^\\s*${key}\\s*=\\s*'''([\\s\\S]*?)'''`, 'm');
                const r1 = blk.match(re1);
                if (r1) return r1[1].trim();
                const re2 = new RegExp(`^\\s*${key}\\s*=\\s*"((?:\\\\.|[^"\\\\])*)"`, 'm');
                const r2 = blk.match(re2);
                if (r2) return r2[1].replace(/\\"/g, '"').trim();
                const re3 = new RegExp(`^\\s*${key}\\s*=\\s*'([^']*)'`, 'm');
                const r3 = blk.match(re3);
                if (r3) return r3[1].trim();
                return '';
            };

            const sourceTitle = extractField('source_title') || extractField('source') || '';
            const sourceUrl = extractField('source_url') || '';
            const appendAuthor = extractField('append_to_author_name');
            const author = appendAuthor ? `${defaultAuthor}${appendAuthor}` : defaultAuthor;

            entries.push({
                author,
                quote,
                sourceTitle,
                sourceUrl,
                vs,
                ve
            });
        }
        return entries;
    }

    function encodeRepoPath(repoPath) {
        return repoPath
            .split('/')
            .map((seg) => encodeURIComponent(seg))
            .join('/');
    }

    async function fetchSingleTomlQuotes(indexItem) {
        if (!indexItem || !indexItem.p) return [];
        const p = indexItem.p;
        if (quoteContentCache.has(p)) return quoteContentCache.get(p);

        const idbKey = 'toml_' + p;
        const cached = await idbGet(idbKey);
        if (Array.isArray(cached) && cached.length > 0) {
            quoteContentCache.set(p, cached);
            return cached;
        }

        const encoded = encodeRepoPath(p);
        const urls = [
            `https://cdn.jsdelivr.net/gh/${REPO_OWNER}/${REPO_NAME}@${activeRepoBranch}/${encoded}`,
            `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${activeRepoBranch}/${encoded}`
        ];

        for (const url of urls) {
            try {
                const res = await fetch(url);
                if (!res.ok) continue;
                const txt = await res.text();
                const parsed = parsePatristicToml(txt, indexItem.f, indexItem.vs, indexItem.ve);
                if (parsed.length > 0) {
                    quoteContentCache.set(p, parsed);
                    idbSet(idbKey, parsed);
                    return parsed;
                }
            } catch (e) {}
        }
        return [];
    }

    function getVersePatristicMatches(bookNum, chapterNum, verseNum) {
        const chapKey = `${bookNum}_${chapterNum}`;
        const matches = [];
        const seenPaths = new Set();

        if (chapterIndex && Array.isArray(chapterIndex[chapKey])) {
            const list = chapterIndex[chapKey];
            for (let i = 0; i < list.length; i++) {
                const it = list[i];
                if (verseNum >= it.vs && verseNum <= it.ve) {
                    if (!seenPaths.has(it.p)) {
                        seenPaths.add(it.p);
                        matches.push({ type: 'remote', item: it });
                    }
                }
            }
        }

        const remoteAuthors = new Set(matches.map((m) => m.item.f.toLowerCase()));
        const builtins = BUILTIN_QUOTES[chapKey] || [];
        builtins.forEach((bq) => {
            if (verseNum >= bq.vs && verseNum <= bq.ve) {
                if (!remoteAuthors.has(bq.author.toLowerCase())) {
                    matches.push({ type: 'builtin', quote: bq });
                }
            }
        });

        return matches;
    }

    function getChapterVerseCountMap(bookNum, chapterNum) {
        const chapKey = `${bookNum}_${chapterNum}`;
        const verseMap = new Map();

        const addEntry = (vs, ve, fatherName) => {
            const maxV = Math.min(ve, vs + 40);
            for (let v = vs; v <= maxV; v++) {
                let rec = verseMap.get(v);
                if (!rec) {
                    rec = { count: 0, fathers: [] };
                    verseMap.set(v, rec);
                }
                rec.count++;
                if (!rec.fathers.includes(fatherName)) {
                    rec.fathers.push(fatherName);
                }
            }
        };

        if (chapterIndex && Array.isArray(chapterIndex[chapKey])) {
            const list = chapterIndex[chapKey];
            for (let i = 0; i < list.length; i++) {
                addEntry(list[i].vs, list[i].ve, list[i].f);
            }
        }

        const builtins = BUILTIN_QUOTES[chapKey] || [];
        builtins.forEach((bq) => addEntry(bq.vs, bq.ve, bq.author));

        return verseMap;
    }

    // -------------------------------------------------------------------------
    // 7. STYLES, HEADER TOGGLE (`CF Tags: Off/On`), SIDEBAR CCEL CARD & MODAL
    // -------------------------------------------------------------------------
    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function injectStyles() {
        if (document.getElementById('lfChurchFathersStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfChurchFathersStyles';
        st.textContent = `
            body.hide-cf-tags .lf-cf-inline-badge { display: none !important; }
            .lf-cf-inline-badge {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                margin-left: 7px;
                padding: 1px 8px;
                border-radius: 9999px;
                font-family: 'Inter', sans-serif;
                font-size: 11px;
                font-weight: 700;
                line-height: 1.4;
                cursor: pointer;
                user-select: none;
                vertical-align: middle;
                background: linear-gradient(135deg, rgba(180, 83, 9, 0.14), rgba(217, 119, 6, 0.20));
                color: #92400e;
                border: 1px solid rgba(217, 119, 6, 0.52);
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
                transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.15s ease, color 0.15s ease;
            }
            .lf-cf-inline-badge:hover {
                transform: translateY(-1px) scale(1.03);
                background: linear-gradient(135deg, #b45309, #d97706) !important;
                color: #ffffff !important;
                border-color: #b45309 !important;
                box-shadow: 0 4px 10px rgba(180, 83, 9, 0.28);
            }
            html.dark .lf-cf-inline-badge {
                background: linear-gradient(135deg, rgba(217, 119, 6, 0.24), rgba(146, 64, 14, 0.30));
                color: #fde68a;
                border-color: rgba(251, 191, 36, 0.55);
            }
            #lfCfHeaderToggleBtn {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 5px 11px;
                border-radius: 9999px;
                font-family: 'Inter', sans-serif;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                user-select: none;
                transition: all 0.15s ease;
                border: 1px solid rgba(203, 213, 225, 0.85);
                background: rgba(255, 255, 255, 0.72);
                color: #475569;
                box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06);
                white-space: nowrap;
            }
            #lfCfHeaderToggleBtn:hover {
                border-color: #d97706;
                color: #b45309;
                background: rgba(254, 243, 199, 0.85);
            }
            #lfCfHeaderToggleBtn.cf-active {
                background: linear-gradient(135deg, #d97706, #b45309);
                color: #ffffff;
                border-color: #b45309;
                box-shadow: 0 3px 10px rgba(180, 83, 9, 0.28);
            }
            html.dark #lfCfHeaderToggleBtn {
                background: rgba(30, 41, 59, 0.75);
                color: #cbd5e1;
                border-color: rgba(100, 116, 139, 0.5);
            }
            html.dark #lfCfHeaderToggleBtn.cf-active {
                background: linear-gradient(135deg, #d97706, #92400e);
                color: #fef3c7;
                border-color: #f59e0b;
            }
            #lfChurchFathersModal {
                z-index: 2147483582 !important;
            }
            .lf-cf-quote-card {
                border-radius: 0.9rem;
                border: 1px solid rgba(217, 119, 6, 0.28);
                background: rgba(255, 255, 255, 0.92);
                padding: 1rem 1.15rem;
                box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
            }
            html.dark .lf-cf-quote-card {
                background: rgba(24, 31, 48, 0.92);
                border-color: rgba(245, 158, 11, 0.30);
            }
            .lf-cf-era-tab {
                padding: 4px 10px;
                border-radius: 9999px;
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.14s ease;
                border: 1px solid rgba(203, 213, 225, 0.8);
                background: rgba(255, 255, 255, 0.8);
                color: #475569;
            }
            .lf-cf-era-tab.active {
                background: #b45309;
                color: #ffffff;
                border-color: #b45309;
            }
            html.dark .lf-cf-era-tab {
                background: rgba(39, 39, 42, 0.85);
                color: #d4d4d8;
                border-color: rgba(82, 82, 91, 0.7);
            }
            html.dark .lf-cf-era-tab.active {
                background: #d97706;
                color: #ffffff;
                border-color: #f59e0b;
            }
            .lf-ccel-sidebar-card {
                border-radius: 1rem;
                background: linear-gradient(135deg, rgba(254, 249, 231, 0.92), rgba(254, 243, 199, 0.72));
                border: 1.5px solid rgba(245, 158, 11, 0.38);
                padding: 0.75rem 0.85rem;
                box-shadow: 0 2px 8px rgba(180, 83, 9, 0.07);
            }
            html.dark .lf-ccel-sidebar-card {
                background: linear-gradient(135deg, rgba(69, 26, 3, 0.45), rgba(120, 53, 15, 0.25));
                border-color: rgba(245, 158, 11, 0.35);
            }
        `;
        document.head.appendChild(st);
    }

    function updateCfToggleButtonUI() {
        document.body.classList.toggle('hide-cf-tags', !isCfTagsVisible);
        const btn = document.getElementById('lfCfHeaderToggleBtn');
        if (!btn) return;
        btn.classList.toggle('cf-active', isCfTagsVisible);
        const lbl = document.getElementById('lfCfHeaderToggleLabel');
        if (lbl) {
            lbl.textContent = isCfTagsVisible ? 'CF Tags: On' : 'CF Tags: Off';
        }
        btn.title = isCfTagsVisible
            ? `Church Fathers Inline Tags: ON (${indexStatusText}) — Click to hide`
            : `Show Early Church Fathers Quotations & Commentary Tags (${indexStatusText})`;
    }

    function toggleCfTagsVisibility(forceState) {
        isCfTagsVisible = typeof forceState === 'boolean' ? forceState : !isCfTagsVisible;
        try {
            localStorage.setItem(CF_STORAGE_TOGGLE_KEY, String(isCfTagsVisible));
        } catch (e) {}
        updateCfToggleButtonUI();

        if (isCfTagsVisible) {
            ensurePatristicIndexLoaded().then(() => {
                decorateVisibleChapterCfBadges(true);
            });
            decorateVisibleChapterCfBadges(true);
        } else {
            const ed = document.getElementById('flowEditor');
            if (ed) ed.querySelectorAll('.lf-cf-inline-badge').forEach((b) => b.remove());
        }
        if (typeof window.syncOverlayControls === 'function') {
            setTimeout(() => window.syncOverlayControls(), 30);
        }
    }
    window.toggleCfTagsVisibility = toggleCfTagsVisibility;

    function ensureHeaderToggleButton() {
        if (document.getElementById('lfCfHeaderToggleBtn')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'lfCfHeaderToggleBtn';
        btn.onmousedown = (e) => e.preventDefault();
        btn.onclick = () => toggleCfTagsVisibility();
        btn.innerHTML = `<span id="lfCfHeaderToggleLabel">${isCfTagsVisible ? 'CF Tags: On' : 'CF Tags: Off'}</span>`;

        const allBtns = Array.from(document.querySelectorAll('header button, #toggleOtInNtBadgesBtn'));
        const otNtPill = allBtns.find(
            (b) =>
                b.id === 'toggleOtInNtBadgesBtn' ||
                /OT\s*[→\-]\s*NT/i.test(b.textContent || '')
        );

        if (otNtPill && otNtPill.parentElement) {
            otNtPill.parentElement.insertBefore(btn, otNtPill);
        } else {
            const header = document.querySelector('header');
            if (header) {
                header.appendChild(btn);
            }
        }
        updateCfToggleButtonUI();
    }

    function ensureSidebarCcelCard() {
        if (document.getElementById('lfCcelSidebarKudosCard')) return;
        const projBar = document.getElementById('workspaceProjectBar');
        if (!projBar || !projBar.parentElement) return;

        if (/Christian Classics Ethereal Library/i.test(projBar.parentElement.textContent || '')) return;

        const card = document.createElement('div');
        card.id = 'lfCcelSidebarKudosCard';
        card.className = 'lf-ccel-sidebar-card text-[11px] space-y-1.5';
        card.innerHTML = `
            <div class="flex items-start justify-between gap-2">
                <div class="font-bold text-amber-900 dark:text-amber-300 leading-tight flex items-start gap-1.5">
                    <i class="fa-solid fa-landmark-dome text-amber-600 dark:text-amber-400 mt-0.5 shrink-0"></i>
                    <span>Christian Classics Ethereal Library (CCEL) &amp; Historical Christian Faith</span>
                </div>
                <a href="https://ccel.org" target="_blank" rel="noopener noreferrer" class="text-[10.5px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0">ccel.org &#8599;</a>
            </div>
            <p class="text-[10.5px] leading-relaxed text-amber-950/80 dark:text-amber-100/80">
                Patristic quotations powered by Philip Schaff&rsquo;s 38-volume <em>Ante-Nicene, Nicene &amp; Post-Nicene Fathers</em> (CCEL / Calvin College) &amp; the open-source <a href="https://historicalchristian.faith" target="_blank" rel="noopener noreferrer" class="underline font-semibold text-amber-800 dark:text-amber-300">Historical Christian Faith</a> verse index (70,000+ citations).
            </p>
        `;
        projBar.parentElement.insertBefore(card, projBar);
    }

    function ensureContextMenuEntry() {
        const ctxMenu = document.getElementById('contextMenu');
        if (!ctxMenu || document.getElementById('ctxItemChurchFathers')) return;

        const item = document.createElement('div');
        item.id = 'ctxItemChurchFathers';
        item.className = 'ctx-item text-amber-700 dark:text-amber-300 font-semibold';
        item.innerHTML = '<i class="fa-solid fa-landmark-dome text-xs"></i><span>Church Fathers on This Verse</span>';
        item.onclick = () => {
            if (ctxMenu) ctxMenu.style.display = 'none';
            const blk =
                (typeof rightClickedBlock !== 'undefined' && rightClickedBlock) ||
                (typeof lastSelectedBlock !== 'undefined' && lastSelectedBlock) ||
                (typeof findTopVisibleVerseBlock === 'function' ? findTopVisibleVerseBlock() : null);
            if (blk && blk.dataset && blk.dataset.bookNum && blk.dataset.chapterNum) {
                openChurchFathersModal(
                    parseInt(blk.dataset.bookNum, 10),
                    parseInt(blk.dataset.chapterNum, 10),
                    parseInt(blk.dataset.verseNum || '1', 10) || 1,
                    blk
                );
            } else {
                openChurchFathersModal(58, 1, 1, null);
            }
        };
        ctxMenu.insertBefore(item, ctxMenu.firstChild);
    }

    // -------------------------------------------------------------------------
    // 8. VISIBLE-CHAPTER INLINE BADGE DECORATOR (60FPS, ZERO 31K-NODE LAG)
    // -------------------------------------------------------------------------
    let cfDecorateTimer = 0;
    let lastDecoratedChaptersSig = '';

    function getVisibleChapterKeysInViewport() {
        const ed = document.getElementById('flowEditor');
        const mainEl = document.querySelector('main');
        if (!ed || !mainEl || ed.children.length === 0) return [];

        const topBlk = typeof window.findTopVisibleVerseBlock === 'function'
            ? window.findTopVisibleVerseBlock()
            : ed.querySelector('div[data-book-num][data-chapter-num]:not(.lex-chapter-banner)');
        if (!topBlk || !topBlk.dataset || !topBlk.dataset.bookNum || !topBlk.dataset.chapterNum) return [];

        const keys = [];
        const addKey = (b, c) => {
            if (!b || !c) return;
            const k = `${b}_${c}`;
            if (!keys.includes(k)) keys.push(k);
        };

        const bNum = parseInt(topBlk.dataset.bookNum, 10);
        const cNum = parseInt(topBlk.dataset.chapterNum, 10);
        addKey(bNum, cNum);

        const mainBottom = mainEl.getBoundingClientRect().bottom + 400;
        let cur = topBlk.nextElementSibling;
        let hops = 0;
        while (cur && hops < 180) {
            hops++;
            const rect = cur.getBoundingClientRect();
            if (rect.top > mainBottom) break;
            if (cur.dataset && cur.dataset.bookNum && cur.dataset.chapterNum) {
                addKey(parseInt(cur.dataset.bookNum, 10), parseInt(cur.dataset.chapterNum, 10));
            }
            cur = cur.nextElementSibling;
        }
        return keys;
    }

    function decorateVisibleChapterCfBadges(force = false) {
        const ed = document.getElementById('flowEditor');
        if (!ed) return;

        if (!isCfTagsVisible) {
            ed.querySelectorAll('.lf-cf-inline-badge').forEach((b) => b.remove());
            lastDecoratedChaptersSig = '';
            return;
        }

        const visibleKeys = getVisibleChapterKeysInViewport();
        if (visibleKeys.length === 0) return;

        const sig = `${visibleKeys.join(',')}|${totalIndexedFiles}`;
        if (!force && sig === lastDecoratedChaptersSig && ed.querySelector('.lf-cf-inline-badge')) {
            return;
        }
        lastDecoratedChaptersSig = sig;

        const visSet = new Set(visibleKeys);
        ed.querySelectorAll('.lf-cf-inline-badge').forEach((b) => {
            if (!visSet.has(b.dataset.cfChapKey) || force) {
                b.remove();
            }
        });

        visibleKeys.forEach((chapKey) => {
            const [bNum, cNum] = chapKey.split('_').map(Number);
            const verseMap = getChapterVerseCountMap(bNum, cNum);
            if (verseMap.size === 0) return;

            const chapBlocks = ed.querySelectorAll(
                `div[data-book-num="${bNum}"][data-chapter-num="${cNum}"]:not(.lex-chapter-banner)`
            );
            const lastBlockByVerse = new Map();
            chapBlocks.forEach((blk) => {
                const v = parseInt(blk.dataset.verseNum, 10);
                if (v) lastBlockByVerse.set(v, blk);
            });

            verseMap.forEach((info, vNum) => {
                const targetBlk = lastBlockByVerse.get(vNum);
                if (!targetBlk) return;
                if (targetBlk.querySelector(`.lf-cf-inline-badge[data-cf-vkey="${bNum}_${cNum}_${vNum}"]`)) return;

                const count = info.fathers.length;
                const previewNames = info.fathers.slice(0, 2).join(', ');
                const extra = count > 2 ? ` +${count - 2}` : '';

                const badge = document.createElement('span');
                badge.className = 'lf-cf-inline-badge';
                badge.contentEditable = 'false';
                badge.dataset.cfChapKey = chapKey;
                badge.dataset.cfVkey = `${bNum}_${cNum}_${vNum}`;
                badge.title = `${count} Early Church Father${count === 1 ? '' : 's'} quote or comment on ${BOOK_BY_NUM[bNum] ? BOOK_BY_NUM[bNum].name : ''} ${cNum}:${vNum} (${info.fathers.slice(0, 6).join(', ')}${count > 6 ? '...' : ''}) — Click to read`;
                badge.innerHTML = `<i class="fa-solid fa-landmark-dome text-[10px]"></i><span>CF · ${count}</span>`;
                if (count <= 2 && previewNames.length <= 26) {
                    badge.innerHTML = `<i class="fa-solid fa-landmark-dome text-[10px]"></i><span>CF: ${escapeHtml(previewNames)}${extra}</span>`;
                }
                badge.onmousedown = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                };
                badge.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openChurchFathersModal(bNum, cNum, vNum, targetBlk);
                };
                targetBlk.appendChild(badge);
            });
        });
    }

    function scheduleDecorateVisibleCfBadges(force = false) {
        if (!isCfTagsVisible) return;
        clearTimeout(cfDecorateTimer);
        cfDecorateTimer = setTimeout(() => {
            decorateVisibleChapterCfBadges(force);
        }, force ? 40 : 120);
    }

    // -------------------------------------------------------------------------
    // 9. PATRISTIC READER MODAL (ERA FILTERS, SEARCH, FULL QUOTES, SAVE TO NOTES)
    // -------------------------------------------------------------------------
    let activeModalState = {
        bookNum: 58,
        chapterNum: 1,
        verseNum: 1,
        clauseBlock: null,
        quotes: [],
        eraFilter: 'all',
        searchFilter: ''
    };

    function ensureModalExists() {
        if (document.getElementById('lfChurchFathersModal')) return;
        const wrap = document.createElement('div');
        wrap.id = 'lfChurchFathersModal';
        wrap.className = 'fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 hidden';
        wrap.innerHTML = `
            <div class="glass-panel w-full max-w-5xl h-[90vh] flex flex-col relative overflow-hidden">
                <!-- Header -->
                <div class="px-5 py-3.5 bg-gradient-to-r from-amber-50/95 via-white/95 to-indigo-50/95 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-b border-amber-200/80 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div class="flex items-center space-x-3">
                        <div class="bg-amber-600 p-2 rounded-xl text-white shadow-sm">
                            <i class="fa-solid fa-landmark-dome text-sm"></i>
                        </div>
                        <div>
                            <div class="flex items-center flex-wrap gap-2">
                                <h3 id="lfCfModalTitle" class="text-sm sm:text-base font-bold text-gray-900 dark:text-white">Early Church Fathers</h3>
                                <span id="lfCfModalCountBadge" class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">0 quotes</span>
                            </div>
                            <p id="lfCfModalSubtitle" class="text-[11px] text-gray-600 dark:text-gray-300">Ante-Nicene, Nicene &amp; Post-Nicene Fathers (CCEL / Historical Christian Faith)</p>
                        </div>
                    </div>
                    <div class="flex items-center flex-wrap gap-2">
                        <button type="button" id="lfCfPrevVerseBtn" class="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-800 hover:bg-amber-600 hover:text-white text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-zinc-700 text-xs font-bold transition cursor-pointer" title="Previous Verse">&larr; Prev v</button>
                        <button type="button" id="lfCfNextVerseBtn" class="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-800 hover:bg-amber-600 hover:text-white text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-zinc-700 text-xs font-bold transition cursor-pointer" title="Next Verse">Next v &rarr;</button>
                        <a id="lfCfExternalHcfLink" href="https://historicalchristian.faith" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/80 hover:bg-amber-600 hover:text-white text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-bold transition">Full Chapter &#8599;</a>
                        <button type="button" id="lfCfCloseModalBtn" class="text-gray-400 hover:text-red-500 dark:hover:text-gray-200 text-lg font-bold px-2 py-0.5 rounded transition cursor-pointer" title="Close (Esc)">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                </div>

                <!-- Filter & Search Bar -->
                <div class="px-5 py-2.5 bg-white/90 dark:bg-zinc-900/95 border-b border-gray-200/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                    <div class="flex items-center flex-wrap gap-1.5" id="lfCfEraTabsWrap">
                        <button type="button" class="lf-cf-era-tab active" data-era="all">All Eras</button>
                        <button type="button" class="lf-cf-era-tab" data-era="ante-nicene">Ante-Nicene (c. 90–325)</button>
                        <button type="button" class="lf-cf-era-tab" data-era="nicene">Nicene (325–451)</button>
                        <button type="button" class="lf-cf-era-tab" data-era="post-nicene">Post-Nicene (451+)</button>
                    </div>
                    <div class="flex items-center gap-2 flex-1 max-w-sm justify-end">
                        <div class="relative flex-1 min-w-[170px]">
                            <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-gray-400 text-xs"></i>
                            <input type="text" id="lfCfSearchInput" placeholder="Filter by Father or keyword..." class="select-text w-full pl-8 pr-6 py-1.5 rounded-xl bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-white border border-gray-300 dark:border-zinc-700 text-xs outline-none focus:border-amber-500">
                        </div>
                        <button type="button" id="lfCfRefreshIndexBtn" class="px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-zinc-800 hover:bg-indigo-600 hover:text-white text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-zinc-700 text-[11px] font-bold transition cursor-pointer" title="Refresh the 70,000+ Church Fathers index from GitHub">
                            <i class="fa-solid fa-arrows-rotate"></i>
                        </button>
                    </div>
                </div>

                <!-- Scripture Verse Banner -->
                <div id="lfCfVersePreviewBanner" class="px-5 py-2.5 bg-amber-50/70 dark:bg-amber-950/25 border-b border-amber-200/70 dark:border-zinc-800 text-xs text-gray-800 dark:text-gray-200 font-serif italic shrink-0 hidden"></div>

                <!-- Quotes Body -->
                <div id="lfCfModalBody" class="flex-1 p-5 overflow-y-auto custom-scrollbar space-y-3.5 bg-gray-50/70 dark:bg-zinc-900/70"></div>

                <!-- Footer -->
                <div class="px-5 py-2.5 bg-gray-50/90 dark:bg-zinc-900/90 border-t border-gray-200/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 dark:text-gray-400 shrink-0">
                    <span id="lfCfModalFooterStats">Patristic Corpus Ready</span>
                    <span>Sources: CCEL (Philip Schaff ANF/NPNF) &amp; HistoricalChristianFaith Open Patristic Database</span>
                </div>
            </div>
        `;
        document.body.appendChild(wrap);

        wrap.addEventListener('click', (e) => {
            if (e.target === wrap) closeChurchFathersModal();
        });
        document.getElementById('lfCfCloseModalBtn').onclick = () => closeChurchFathersModal();
        document.getElementById('lfCfPrevVerseBtn').onclick = () => {
            if (activeModalState.verseNum > 1) {
                openChurchFathersModal(activeModalState.bookNum, activeModalState.chapterNum, activeModalState.verseNum - 1, null);
            }
        };
        document.getElementById('lfCfNextVerseBtn').onclick = () => {
            openChurchFathersModal(activeModalState.bookNum, activeModalState.chapterNum, activeModalState.verseNum + 1, null);
        };
        document.getElementById('lfCfSearchInput').addEventListener('input', (e) => {
            activeModalState.searchFilter = (e.target.value || '').trim().toLowerCase();
            renderModalQuotesList();
        });
        document.getElementById('lfCfRefreshIndexBtn').onclick = async () => {
            const body = document.getElementById('lfCfModalBody');
            if (body) {
                body.innerHTML = `<div class="p-8 text-center text-amber-700 dark:text-amber-300 text-xs font-semibold"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Refreshing full 70,000+ Church Fathers citation index...</div>`;
            }
            await ensurePatristicIndexLoaded(true);
            openChurchFathersModal(activeModalState.bookNum, activeModalState.chapterNum, activeModalState.verseNum, activeModalState.clauseBlock);
        };
        document.getElementById('lfCfEraTabsWrap').addEventListener('click', (e) => {
            const btn = e.target.closest('.lf-cf-era-tab');
            if (!btn) return;
            activeModalState.eraFilter = btn.dataset.era || 'all';
            document.querySelectorAll('#lfCfEraTabsWrap .lf-cf-era-tab').forEach((b) => {
                b.classList.toggle('active', b === btn);
            });
            renderModalQuotesList();
        });
    }

    function closeChurchFathersModal() {
        const m = document.getElementById('lfChurchFathersModal');
        if (m) m.classList.add('hidden');
    }
    window.closeChurchFathersModal = closeChurchFathersModal;

    function getVerseTextFromWorkspace(bookNum, chapterNum, verseNum) {
        const ed = document.getElementById('flowEditor');
        if (!ed) return '';
        const blks = Array.from(
            ed.querySelectorAll(`div[data-book-num="${bookNum}"][data-chapter-num="${chapterNum}"][data-verse-num="${verseNum}"]:not(.lex-chapter-banner)`)
        );
        if (blks.length === 0) return '';
        return blks
            .map((b) => {
                const clone = b.cloneNode(true);
                clone.querySelectorAll('.lf-cf-inline-badge, .ot-in-nt-inline-badge').forEach((n) => n.remove());
                return (clone.textContent || '').trim();
            })
            .filter(Boolean)
            .join(' ');
    }

    function addPatristicQuoteToNotes(q, targetType, btnEl) {
        const bookObj = BOOK_BY_NUM[activeModalState.bookNum] || { name: 'Scripture' };
        const refLabel =
            q.ve > q.vs
                ? `${bookObj.name} ${activeModalState.chapterNum}:${q.vs}–${q.ve}`
                : `${bookObj.name} ${activeModalState.chapterNum}:${q.vs}`;
        const meta = getFatherMeta(q.author);
        const noteHtml = `
            <div style="margin:8px 0;padding:8px 12px;border-left:3px solid #d97706;background:rgba(245,158,11,0.08);border-radius:6px;">
                <div><strong>${escapeHtml(q.author)}</strong> (${escapeHtml(meta.date)}) on <em>${escapeHtml(refLabel)}</em>${q.sourceTitle ? ` — ${escapeHtml(q.sourceTitle)}` : ''}</div>
                <div style="margin-top:4px;">&ldquo;${escapeHtml(q.quote).replace(/\n/g, '<br>')}&rdquo;</div>
            </div>
        `;

        if (targetType === 'clause') {
            let blk = activeModalState.clauseBlock;
            if (!blk || !blk.isConnected) {
                const ed = document.getElementById('flowEditor');
                if (ed) {
                    blk = ed.querySelector(
                        `div[data-book-num="${activeModalState.bookNum}"][data-chapter-num="${activeModalState.chapterNum}"][data-verse-num="${activeModalState.verseNum}"]:not(.lex-chapter-banner)`
                    );
                }
            }
            if (blk) {
                const prev = blk.dataset.exegeticalNotes || '';
                blk.dataset.exegeticalNotes = prev + noteHtml;
                if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();
                if (typeof window.syncOverlayControls === 'function') window.syncOverlayControls();
            }
        } else {
            const masterEd = document.getElementById('masterNoteEditor');
            if (masterEd) {
                masterEd.innerHTML += noteHtml;
                if (typeof window.scheduleSaveActiveProjectData === 'function') window.scheduleSaveActiveProjectData();
            }
        }

        if (btnEl) {
            const orig = btnEl.innerHTML;
            btnEl.innerHTML = '<i class="fa-solid fa-check text-[10px]"></i><span>Added!</span>';
            setTimeout(() => {
                btnEl.innerHTML = orig;
            }, 1500);
        }
    }

    function renderModalQuotesList() {
        const body = document.getElementById('lfCfModalBody');
        const countBadge = document.getElementById('lfCfModalCountBadge');
        const footerStats = document.getElementById('lfCfModalFooterStats');
        if (!body) return;

        const bookObj = BOOK_BY_NUM[activeModalState.bookNum] || { name: 'Scripture', slug: 'matthew' };
        const eraFilter = activeModalState.eraFilter || 'all';
        const qTerm = activeModalState.searchFilter || '';

        const filtered = activeModalState.quotes.filter((item) => {
            const meta = getFatherMeta(item.author);
            if (eraFilter !== 'all' && meta.era !== eraFilter) return false;
            if (qTerm) {
                const hay = `${item.author} ${item.sourceTitle || ''} ${item.quote || ''}`.toLowerCase();
                if (!hay.includes(qTerm)) return false;
            }
            return true;
        });

        if (countBadge) {
            countBadge.textContent = `${filtered.length} quotation${filtered.length === 1 ? '' : 's'}`;
        }
        if (footerStats) {
            footerStats.textContent = `Indexed Corpus: ${indexStatusText}`;
        }

        if (filtered.length === 0) {
            const hcfUrl = `https://historicalchristian.faith/${bookObj.slug}/${activeModalState.chapterNum}`;
            const ccelSearch = `https://www.ccel.org/search/fulltext/${encodeURIComponent(`${bookObj.name} ${activeModalState.chapterNum}:${activeModalState.verseNum}`)}`;
            body.innerHTML = `
                <div class="p-8 text-center space-y-3 rounded-2xl bg-white/85 dark:bg-zinc-800/85 border border-gray-200 dark:border-zinc-700">
                    <div class="text-amber-500 text-2xl"><i class="fa-solid fa-scroll"></i></div>
                    <div class="font-bold text-sm text-gray-800 dark:text-gray-100">No matching Church Father quotations in this filter for ${escapeHtml(bookObj.name)} ${activeModalState.chapterNum}:${activeModalState.verseNum}</div>
                    <p class="text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                        Try switching to <strong>All Eras</strong>, stepping to an adjacent verse, or browsing the full chapter archive below.
                    </p>
                    <div class="flex items-center justify-center flex-wrap gap-2 pt-1">
                        <a href="${hcfUrl}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition">Browse ${escapeHtml(bookObj.name)} ${activeModalState.chapterNum} on HistoricalChristian.faith &#8599;</a>
                        <a href="${ccelSearch}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition">Search CCEL &#8599;</a>
                    </div>
                </div>
            `;
            return;
        }

        body.innerHTML = '';
        filtered.forEach((q) => {
            const meta = getFatherMeta(q.author);
            const eraB = eraBadgeInfo(meta.era);
            const rangeText =
                q.ve > q.vs
                    ? `${bookObj.name} ${activeModalState.chapterNum}:${q.vs}–${q.ve}`
                    : `${bookObj.name} ${activeModalState.chapterNum}:${q.vs}`;

            const card = document.createElement('div');
            card.className = 'lf-cf-quote-card space-y-2.5';

            const safeUrl = q.sourceUrl && /^https?:\/\//i.test(q.sourceUrl) ? q.sourceUrl : '';
            card.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-zinc-700/70">
                    <div class="flex items-center flex-wrap gap-2">
                        <span class="font-bold text-sm text-gray-900 dark:text-white">${escapeHtml(q.author)}</span>
                        <span class="text-[11px] font-mono text-gray-500 dark:text-gray-400">(${escapeHtml(meta.date)})</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${eraB.cls}">${eraB.label}</span>
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300">${escapeHtml(rangeText)}</span>
                    </div>
                    <div class="flex items-center flex-wrap gap-1.5">
                        <button type="button" class="lf-cf-add-clause px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200 dark:border-indigo-800 transition flex items-center space-x-1 cursor-pointer">
                            <i class="fa-solid fa-plus text-[9px]"></i><span>Clause Notes</span>
                        </button>
                        <button type="button" class="lf-cf-add-master px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/70 hover:bg-amber-600 hover:text-white text-amber-800 dark:text-amber-300 text-[11px] font-bold border border-amber-200 dark:border-amber-800 transition flex items-center space-x-1 cursor-pointer">
                            <i class="fa-solid fa-book-open text-[9px]"></i><span>Master Notes</span>
                        </button>
                    </div>
                </div>
                <div class="text-sm leading-relaxed text-gray-800 dark:text-gray-200 font-serif whitespace-pre-line">${escapeHtml(q.quote)}</div>
                <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-gray-500 dark:text-gray-400">
                    <span class="italic">${q.sourceTitle ? escapeHtml(q.sourceTitle) : 'Early Church Patristic Commentary'}</span>
                    ${safeUrl ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">Read Full Source &#8599;</a>` : ''}
                </div>
            `;

            card.querySelector('.lf-cf-add-clause').onclick = (ev) => addPatristicQuoteToNotes(q, 'clause', ev.currentTarget);
            card.querySelector('.lf-cf-add-master').onclick = (ev) => addPatristicQuoteToNotes(q, 'master', ev.currentTarget);
            body.appendChild(card);
        });
    }

    async function openChurchFathersModal(bookNum, chapterNum, verseNum, clauseBlock = null) {
        ensureModalExists();
        const modal = document.getElementById('lfChurchFathersModal');
        const titleEl = document.getElementById('lfCfModalTitle');
        const subEl = document.getElementById('lfCfModalSubtitle');
        const previewEl = document.getElementById('lfCfVersePreviewBanner');
        const body = document.getElementById('lfCfModalBody');
        const extLink = document.getElementById('lfCfExternalHcfLink');
        const searchIn = document.getElementById('lfCfSearchInput');

        const bookObj = BOOK_BY_NUM[bookNum] || { name: 'Scripture', slug: 'matthew' };
        activeModalState = {
            bookNum,
            chapterNum,
            verseNum,
            clauseBlock,
            quotes: [],
            eraFilter: 'all',
            searchFilter: ''
        };

        if (searchIn) searchIn.value = '';
        document.querySelectorAll('#lfCfEraTabsWrap .lf-cf-era-tab').forEach((b) => {
            b.classList.toggle('active', b.dataset.era === 'all');
        });

        if (titleEl) titleEl.textContent = `Early Church Fathers on ${bookObj.name} ${chapterNum}:${verseNum}`;
        if (subEl) subEl.textContent = `Ante-Nicene, Nicene & Post-Nicene Fathers • ${indexStatusText}`;
        if (extLink) extLink.href = `https://historicalchristian.faith/${bookObj.slug}/${chapterNum}`;

        const verseTxt = getVerseTextFromWorkspace(bookNum, chapterNum, verseNum);
        if (previewEl) {
            if (verseTxt) {
                previewEl.textContent = `${bookObj.name} ${chapterNum}:${verseNum} — “${verseTxt}”`;
                previewEl.classList.remove('hidden');
            } else {
                previewEl.classList.add('hidden');
            }
        }

        if (modal) modal.classList.remove('hidden');
        if (body) {
            body.innerHTML = `<div class="p-8 text-center text-amber-700 dark:text-amber-300 text-xs font-semibold"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading Church Fathers quotations for ${escapeHtml(bookObj.name)} ${chapterNum}:${verseNum}...</div>`;
        }

        await ensurePatristicIndexLoaded();
        if (activeModalState.bookNum !== bookNum || activeModalState.chapterNum !== chapterNum || activeModalState.verseNum !== verseNum) {
            return;
        }

        const matches = getVersePatristicMatches(bookNum, chapterNum, verseNum);
        const remoteItems = matches.filter((m) => m.type === 'remote').map((m) => m.item);
        const builtinQuotes = matches.filter((m) => m.type === 'builtin').map((m) => m.quote);

        const loadedQuotes = [...builtinQuotes];

        const toFetch = remoteItems.slice(0, 36);
        for (let i = 0; i < toFetch.length; i += 10) {
            const batch = toFetch.slice(i, i + 10);
            const batchRes = await Promise.all(batch.map((item) => fetchSingleTomlQuotes(item)));
            batchRes.forEach((arr) => {
                arr.forEach((q) => loadedQuotes.push(q));
            });
            if (activeModalState.bookNum !== bookNum || activeModalState.chapterNum !== chapterNum || activeModalState.verseNum !== verseNum) {
                return;
            }
        }

        const seenSigs = new Set();
        const deduped = [];
        loadedQuotes.forEach((q) => {
            const sig = `${(q.author || '').toLowerCase()}::${(q.quote || '').slice(0, 80).toLowerCase()}`;
            if (seenSigs.has(sig)) return;
            seenSigs.add(sig);
            deduped.push(q);
        });

        deduped.sort((a, b) => {
            const ma = getFatherMeta(a.author);
            const mb = getFatherMeta(b.author);
            const er = eraRank(ma.era) - eraRank(mb.era);
            if (er !== 0) return er;
            return (a.author || '').localeCompare(b.author || '');
        });

        activeModalState.quotes = deduped;
        renderModalQuotesList();
    }
    window.openChurchFathersModal = openChurchFathersModal;

    // -------------------------------------------------------------------------
    // 10. CLEAN SAVE HOOK (NEVER LET CF BADGES LEAK INTO SAVED PROJECTS!)
    // -------------------------------------------------------------------------
    function hookCleanSaveAndRender() {
        if (typeof window.captureModifiedChaptersFromDOM === 'function' && !window.captureModifiedChaptersFromDOM.__lfCfWrapped) {
            const origCap = window.captureModifiedChaptersFromDOM;
            const wrapped = function (...args) {
                const ed = document.getElementById('flowEditor');
                const removed = [];
                if (ed) {
                    ed.querySelectorAll('.lf-cf-inline-badge').forEach((b) => {
                        removed.push({ parent: b.parentNode, next: b.nextSibling, node: b });
                        b.remove();
                    });
                }
                try {
                    return origCap.apply(this, args);
                } finally {
                    removed.forEach((r) => {
                        try {
                            if (r.parent && r.parent.isConnected) {
                                r.parent.insertBefore(r.node, r.next && r.next.parentNode === r.parent ? r.next : null);
                            }
                        } catch (e) {}
                    });
                }
            };
            wrapped.__lfCfWrapped = true;
            window.captureModifiedChaptersFromDOM = wrapped;
            try {
                captureModifiedChaptersFromDOM = wrapped;
            } catch (e) {}
        }

        if (typeof window.renderFullCorpusIntoEditor === 'function' && !window.renderFullCorpusIntoEditor.__lfCfWrapped) {
            const origRender = window.renderFullCorpusIntoEditor;
            const wrappedRender = function (...args) {
                const res = origRender.apply(this, args);
                lastDecoratedChaptersSig = '';
                if (isCfTagsVisible) {
                    scheduleDecorateVisibleCfBadges(true);
                }
                return res;
            };
            wrappedRender.__lfCfWrapped = true;
            window.renderFullCorpusIntoEditor = wrappedRender;
            try {
                renderFullCorpusIntoEditor = wrappedRender;
            } catch (e) {}
        }

        if (typeof window.scrollToPassageInDocument === 'function' && !window.scrollToPassageInDocument.__lfCfWrapped) {
            const origScroll = window.scrollToPassageInDocument;
            const wrappedScroll = function (...args) {
                const res = origScroll.apply(this, args);
                if (isCfTagsVisible) {
                    scheduleDecorateVisibleCfBadges(false);
                }
                return res;
            };
            wrappedScroll.__lfCfWrapped = true;
            window.scrollToPassageInDocument = wrappedScroll;
            try {
                scrollToPassageInDocument = wrappedScroll;
            } catch (e) {}
        }
    }

    // -------------------------------------------------------------------------
    // 11. INITIALIZATION
    // -------------------------------------------------------------------------
    function initChurchFathersModule() {
        injectStyles();
        ensureHeaderToggleButton();
        ensureSidebarCcelCard();
        ensureContextMenuEntry();
        hookCleanSaveAndRender();
        updateCfToggleButtonUI();

        const mainEl = document.querySelector('main');
        if (mainEl) {
            mainEl.addEventListener(
                'scroll',
                () => {
                    if (isCfTagsVisible) scheduleDecorateVisibleCfBadges(false);
                },
                { passive: true }
            );
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const m = document.getElementById('lfChurchFathersModal');
                if (m && !m.classList.contains('hidden')) {
                    closeChurchFathersModal();
                }
            }
        });

        setTimeout(() => {
            ensureHeaderToggleButton();
            ensureSidebarCcelCard();
            ensureContextMenuEntry();
            hookCleanSaveAndRender();
            ensurePatristicIndexLoaded();
        }, isCfTagsVisible ? 200 : 1200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initChurchFathersModule);
    } else {
        initChurchFathersModule();
    }
})();
