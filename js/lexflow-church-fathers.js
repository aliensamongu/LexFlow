/* ============================================================================
 * LexFlow Church Fathers Engine v2 (js/lexflow-church-fathers.js)
 * Full Old & New Testament Patristic Quotations & Commentary Explorer
 *
 * Fixes & Upgrades in v2:
 * 1. Parses BOTH `Book Chapter_Verse.toml` AND `Book Chapter_Verse-Chapter_Verse.toml`
 *    (e.g. `Hebrews 10_1-10_4.toml`, `Hebrews 10_19-10_25.toml`) + cross-chapter ranges
 *    + root book-folder structures (`Hebrews/...`).
 * 2. Bypasses jsDelivr's 50MB flat-list limit by using a single GitHub Tree call
 *    (keeping all ~100,000 returned paths), plus on-demand per-chapter author
 *    fetching & direct raw.githubusercontent.com fallback — zero rate-limit bursts!
 * 3. Automatically hooks/takes over ANY pre-existing `CF Tags` button in the top
 *    header so there is never a dead or duplicate toggle pill.
 * 4. Shows live loading feedback (`CF Tags: Loading...` -> `CF Tags: On`) and
 *    renders crisp inline badges on every visible verse that has patristic quotes.
 * 5. Includes built-in offline starter quotes (Genesis 1, John 1, Romans 8,
 *    Hebrews 1, Hebrews 10, 2 Peter 1) merged seamlessly with the live corpus.
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfChurchFathersV2Loaded) return;
    window.__lfChurchFathersV2Loaded = true;
    window.__lfChurchFathersLoaded = true;

    const CF_STORAGE_TOGGLE_KEY = 'lexflow_cf_tags_visible_v1';
    const CF_IDB_NAME = 'LexFlowPatristicCacheV3';
    const CF_IDB_STORE = 'patristic';
    const CF_INDEX_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

    const REPO_OWNER = 'HistoricalChristianFaith';
    const REPO_NAME = 'Commentaries-Database';
    let activeRepoBranch = 'master';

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
        [9, '1 Samuel', '1-samuel', ['1 samuel', '1samuel', 'i samuel', '1sam', '1sa', '1 kingdoms']],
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
        'Alcuin': { date: 'c. 795 AD', era: 'post-nicene' },
        'Theophylact of Ohrid': { date: 'c. 1090 AD', era: 'post-nicene' },
        'Thomas Aquinas': { date: 'c. 1265 AD', era: 'post-nicene' }
    };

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
    // 3. BUILT-IN INSTANT STARTER QUOTES (WORKS IMMEDIATELY / OFFLINE)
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
        '45_8': [
            { vs: 1, ve: 4, author: 'John Chrysostom', sourceTitle: 'Homilies on Romans, Homily XIII', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf111.vii.xv.html', quote: 'What the law could not do, in that it was weak through the flesh, God sending His own Son in the likeness of sinful flesh, and for sin, condemned sin in the flesh—not condemning the flesh, but sin, and winning the victory for our nature.' },
            { vs: 28, ve: 30, author: 'Augustine of Hippo', sourceTitle: 'On Rebuke and Grace, Ch. 23', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf105.xx.xxv.html', quote: 'For those who love God, all things work together for good—even their trials and stumblings—because He who called them according to His purpose conforms them to the image of His Son.' }
        ],
        '58_1': [
            { vs: 1, ve: 4, author: 'Clement of Rome', sourceTitle: 'First Epistle to the Corinthians, Ch. 36', sourceUrl: 'https://www.ccel.org/ccel/schaff/anf01.ii.ii.xxxvi.html', quote: 'Who, being the brightness of His majesty, is by so much greater than the angels, as He hath by inheritance obtained a more excellent name than they. For it is thus written: "Who maketh His angels spirits, and His ministers a flame of fire." (Earliest surviving patristic echo of Hebrews 1:3–7, c. 96 AD.)' },
            { vs: 1, ve: 4, author: 'John Chrysostom', sourceTitle: 'Homilies on Hebrews, Homily I & II', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf114.v.iii.html', quote: 'Because the Jews prided themselves on the prophets, Paul shows that the very same God who spoke through the prophets has now spoken in His Son—not merely a servant, but the Heir of all things, the Radiance of His glory, and the exact imprint of His substance, upholding all things by the word of His power.' },
            { vs: 3, ve: 3, author: 'Athanasius', sourceTitle: 'Four Discourses Against the Arians, Discourse I, §12', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf204.xxi.ii.ii.html', quote: 'Who can even imagine that the Radiance of God’s glory ever did not exist? For as light is never without its radiance, so the Father was never without the Son, who is the Radiance of His glory and the express image of His person.' },
            { vs: 3, ve: 4, author: 'Origen', sourceTitle: 'On First Principles (De Principiis), Book I, Ch. 2', sourceUrl: 'https://www.ccel.org/ccel/schaff/anf04.vi.v.iii.html', quote: 'Paul calls Him "the brightness of His glory, and the express image of His person," showing that the Son is generated from the Father as brightness is generated from light, co-eternal and inseparable from His glory.' }
        ],
        '58_10': [
            { vs: 1, ve: 4, author: 'John Chrysostom', sourceTitle: 'Homilies on Hebrews, Homily XVII', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf114.v.xix.html', quote: 'The Law had only a shadow—an outline sketch—not the very image of the good things to come. Because its sacrifices were repeated year after year, they were a continual reminder of sins rather than a once-for-all cleansing of the conscience.' },
            { vs: 5, ve: 10, author: 'Athanasius', sourceTitle: 'Festal Letters & On the Incarnation', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf204.html', quote: '"A body You have prepared for Me." Because the blood of bulls and goats could never abolish death or cleanse guilt, the Word took a true human body and offered it once for all according to the Father’s will, sanctifying us forever.' },
            { vs: 11, ve: 14, author: 'John Chrysostom', sourceTitle: 'Homilies on Hebrews, Homily XVIII', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf114.v.xx.html', quote: 'Every Levitical priest stands daily ministering, a posture of unfinished labor; but Christ, having offered one sacrifice for sins forever, sat down at the right hand of God—showing the completeness and finality of His priestly work.' },
            { vs: 19, ve: 25, author: 'John Chrysostom', sourceTitle: 'Homilies on Hebrews, Homily XIX', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf114.v.xxi.html', quote: 'Having boldness to enter the Holiest by the blood of Jesus, through the new and living way consecrated through the veil—that is, His flesh—let us draw near with a true heart, hold fast our confession, and not forsake the assembling of ourselves together, stirring one another up to love and good works.' },
            { vs: 26, ve: 31, author: 'Theodoret of Cyrus', sourceTitle: 'Interpretation of the Epistle to the Hebrews, Ch. 10', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf203.html', quote: 'He speaks not of ordinary weakness, but of deliberate apostasy—renouncing Christ after receiving full knowledge of the truth. Whoever rejects the one sacrifice of the Son has no second altar or second baptism left to appeal to.' },
            { vs: 32, ve: 39, author: 'Clement of Rome', sourceTitle: 'First Epistle to the Corinthians, Ch. 23 & 34', sourceUrl: 'https://www.ccel.org/ccel/schaff/anf01.ii.ii.xxiii.html', quote: 'Let us hold fast to endurance and faith, knowing that He who is coming will come and will not delay; for we are not of those who shrink back, but of those who believe to the preservation of the soul.' }
        ],
        '61_1': [
            { vs: 1, ve: 4, author: 'Athanasius', sourceTitle: 'Discourses Against the Arians & Letters to Serapion', sourceUrl: 'https://www.ccel.org/ccel/schaff/npnf204.html', quote: 'Through His precious and exceedingly great promises we become partakers of the divine nature—not by ceasing to be creatures, but by union with the Son through the indwelling Spirit who renews us in the image of God.' },
            { vs: 3, ve: 4, author: 'Cyril of Alexandria', sourceTitle: 'Commentary on 2 Peter & Thesaurus', sourceUrl: 'https://www.ccel.org/ccel/pearse/morefathers/files/', quote: 'His divine power has granted us everything pertaining to life and godliness through the true knowledge of Him who called us by His own glory and excellence, freeing us from the corruption that is in the world through disordered desire.' }
        ]
    };

    // -------------------------------------------------------------------------
    // 4. INDEXEDDB PERSISTENT CACHE (14-DAY BOOK/TREE INDEX + TOML QUOTES)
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
    // 5. PATH PARSER — SUPPORTS ALL COMMENTARIES-DATABASE NAMING FORMATS!
    //    - `John Chrysostom/Hebrews 10_1.toml`
    //    - `John Chrysostom/Hebrews 10_1-4.toml`
    //    - `John Chrysostom/Hebrews 10_1-10_4.toml`  <-- CRITICAL RANGE FORMAT!
    //    - `John Chrysostom/Hebrews 10_38-11_2.toml` <-- CROSS-CHAPTER FORMAT!
    //    - `Hebrews/10/1.toml` or `Hebrews/10_1-10_4.toml` (book-first folders)
    // -------------------------------------------------------------------------
    function parseRepoPathToIndexEntries(rawPath) {
        if (!rawPath) return [];
        const cleanPath = String(rawPath).replace(/^\/+/, '');
        if (!cleanPath.endsWith('.toml')) return [];

        const segs = cleanPath.split('/').filter(Boolean);
        if (segs.length < 2) return [];

        const fileName = segs[segs.length - 1].slice(0, -5); // strip .toml
        if (!fileName || fileName.toLowerCase() === 'metadata') return [];

        const results = [];
        const addSpan = (fatherName, bookNum, startChap, startVerse, endChap, endVerse) => {
            if (!bookNum || !startChap || !startVerse) return;
            const eChap = endChap || startChap;
            const eVerse = endVerse || startVerse;
            if (eChap === startChap) {
                results.push({
                    chapKey: `${bookNum}_${startChap}`,
                    entry: { f: fatherName, p: cleanPath, vs: startVerse, ve: Math.max(startVerse, eVerse) }
                });
            } else {
                // Cross-chapter range: tag tail of startChap and head of endChap
                results.push({
                    chapKey: `${bookNum}_${startChap}`,
                    entry: { f: fatherName, p: cleanPath, vs: startVerse, ve: startVerse + 15 }
                });
                results.push({
                    chapKey: `${bookNum}_${eChap}`,
                    entry: { f: fatherName, p: cleanPath, vs: 1, ve: Math.max(1, eVerse) }
                });
            }
        };

        // Format A: `[Father]/[Book] Chapter_Verse[-Chapter_Verse | -Verse].toml`
        const mA = fileName.match(
            /^(.+?)\s+(\d+)[_:](\d+)(?:\s*[-–—]\s*(?:(\d+)[_:])?(\d+))?$/
        );
        if (mA) {
            const bookNum = resolveBookNum(mA[1]);
            if (bookNum) {
                let fatherName = segs[0];
                if (resolveBookNum(fatherName) && segs.length >= 3) {
                    fatherName = segs[1];
                }
                const c1 = parseInt(mA[2], 10);
                const v1 = parseInt(mA[3], 10);
                const c2 = mA[4] ? parseInt(mA[4], 10) : c1;
                const v2 = mA[5] ? parseInt(mA[5], 10) : v1;
                addSpan(fatherName, bookNum, c1, v1, c2, v2);
                return results;
            }
        }

        // Format B: `[Book]/[Chapter]/[Verse].toml` or `[Book]/[Father]/[Chapter]_[Verse].toml`
        const rootBookNum = resolveBookNum(segs[0]);
        if (rootBookNum) {
            const mB1 = fileName.match(/^(\d+)[_:](\d+)(?:\s*[-–—]\s*(?:(\d+)[_:])?(\d+))?$/);
            if (mB1) {
                const fatherName = segs.length >= 3 ? segs[1] : 'Early Church Fathers';
                const c1 = parseInt(mB1[1], 10);
                const v1 = parseInt(mB1[2], 10);
                const c2 = mB1[3] ? parseInt(mB1[3], 10) : c1;
                const v2 = mB1[4] ? parseInt(mB1[4], 10) : v1;
                addSpan(fatherName, rootBookNum, c1, v1, c2, v2);
                return results;
            }
            if (segs.length >= 3 && /^\d+$/.test(segs[1])) {
                const c1 = parseInt(segs[1], 10);
                const mV = fileName.match(/^(\d+)(?:\s*[-–—]\s*(\d+))?$/);
                if (mV) {
                    const v1 = parseInt(mV[1], 10);
                    const v2 = mV[2] ? parseInt(mV[2], 10) : v1;
                    addSpan('Early Church Fathers', rootBookNum, c1, v1, c1, v2);
                    return results;
                }
            }
        }

        return results;
    }

    // -------------------------------------------------------------------------
    // 6. FAST NON-RATE-LIMITED CORPUS INDEXER + BOOK-ON-DEMAND LOADER
    // -------------------------------------------------------------------------
    let chapterIndex = {}; // chapKey ("58_10") -> [ { f, p, vs, ve }, ... ]
    let rootTreeFolders = null; // Map(lowerName -> { path, sha })
    let indexedPathSet = new Set();
    let loadedBookTrees = new Set();
    let totalIndexedFiles = 0;
    let totalIndexedFathers = 0;
    let isIndexLoading = false;
    let indexReady = false;
    let indexLoadPromise = null;
    let indexStatusText = 'Ready';
    let isCfTagsVisible = localStorage.getItem(CF_STORAGE_TOGGLE_KEY) === 'true';

    const quoteContentCache = new Map();
    const bookLoadPromises = new Map();

    function mergePathsIntoIndex(paths) {
        let added = 0;
        const fathersSet = new Set();
        Object.keys(chapterIndex).forEach((ck) => {
            chapterIndex[ck].forEach((e) => fathersSet.add(e.f));
        });

        for (let i = 0; i < paths.length; i++) {
            const p = paths[i];
            if (!p || indexedPathSet.has(p)) continue;
            const entries = parseRepoPathToIndexEntries(p);
            if (entries.length === 0) continue;
            indexedPathSet.add(p);
            entries.forEach(({ chapKey, entry }) => {
                if (!chapterIndex[chapKey]) chapterIndex[chapKey] = [];
                chapterIndex[chapKey].push(entry);
                fathersSet.add(entry.f);
            });
            added++;
        }

        if (added > 0) {
            totalIndexedFiles = indexedPathSet.size;
            totalIndexedFathers = fathersSet.size;
            Object.keys(chapterIndex).forEach((ck) => {
                chapterIndex[ck].sort((a, b) => {
                    const ma = getFatherMeta(a.f);
                    const mb = getFatherMeta(b.f);
                    const er = eraRank(ma.era) - eraRank(mb.era);
                    if (er !== 0) return er;
                    return a.f.localeCompare(b.f);
                });
            });
            indexStatusText = `${totalIndexedFiles.toLocaleString()} citations (${totalIndexedFathers} Fathers)`;
        }
        return added;
    }

    async function saveIndexToIDB() {
        if (totalIndexedFiles === 0) return;
        const rootFoldersArr = rootTreeFolders ? Array.from(rootTreeFolders.values()) : [];
        await idbSet('patristic_index_v3', {
            idx: chapterIndex,
            fileCount: totalIndexedFiles,
            fatherCount: totalIndexedFathers,
            branch: activeRepoBranch,
            rootFolders: rootFoldersArr,
            loadedBooks: Array.from(loadedBookTrees),
            savedAt: Date.now()
        });
    }

    async function ensureRootTreeFoldersLoaded() {
        if (rootTreeFolders) return rootTreeFolders;
        for (const branch of [activeRepoBranch, 'master', 'main']) {
            try {
                const res = await fetch(
                    `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${branch}`,
                    { headers: { Accept: 'application/vnd.github+json' } }
                );
                if (!res.ok) continue;
                const json = await res.json();
                if (json && Array.isArray(json.tree)) {
                    activeRepoBranch = branch;
                    const map = new Map();
                    json.tree.forEach((item) => {
                        if (item.type === 'tree' && item.path && item.sha && !item.path.startsWith('.')) {
                            map.set(item.path.toLowerCase(), { path: item.path, sha: item.sha });
                        }
                    });
                    rootTreeFolders = map;
                    return rootTreeFolders;
                }
            } catch (e) {}
        }
        return null;
    }

    async function ensureBookPatristicDataLoaded(bookNum) {
        if (!bookNum || loadedBookTrees.has(bookNum)) return;
        if (bookLoadPromises.has(bookNum)) return bookLoadPromises.get(bookNum);

        const bookObj = BOOK_BY_NUM[bookNum];
        if (!bookObj) return;

        const p = (async () => {
            try {
                const folders = await ensureRootTreeFoldersLoaded();
                if (!folders) return;

                // Check if the repo has a direct root folder for this book (e.g., `Hebrews`, `1 Corinthians`, `Acts`)
                const candidates = [bookObj.name.toLowerCase(), bookObj.slug.toLowerCase()];
                let bookFolder = null;
                for (const c of candidates) {
                    if (folders.has(c)) {
                        bookFolder = folders.get(c);
                        break;
                    }
                }

                if (bookFolder && bookFolder.sha) {
                    const res = await fetch(
                        `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${bookFolder.sha}?recursive=1`,
                        { headers: { Accept: 'application/vnd.github+json' } }
                    );
                    if (res.ok) {
                        const json = await res.json();
                        if (json && Array.isArray(json.tree)) {
                            const paths = [];
                            for (let i = 0; i < json.tree.length; i++) {
                                const it = json.tree[i];
                                if (it.type === 'blob' && it.path && it.path.endsWith('.toml')) {
                                    paths.push(`${bookFolder.path}/${it.path}`);
                                }
                            }
                            const added = mergePathsIntoIndex(paths);
                            loadedBookTrees.add(bookNum);
                            if (added > 0) {
                                await saveIndexToIDB();
                                updateCfToggleButtonUI();
                                if (isCfTagsVisible) scheduleDecorateVisibleCfBadges(true);
                            }
                        }
                    }
                } else {
                    loadedBookTrees.add(bookNum);
                }
            } catch (e) {}
        })();

        bookLoadPromises.set(bookNum, p);
        try {
            await p;
        } finally {
            bookLoadPromises.delete(bookNum);
        }
    }

    async function ensurePatristicIndexLoaded(forceRefresh = false) {
        if (indexReady && !forceRefresh) return chapterIndex;
        if (indexLoadPromise && !forceRefresh) return indexLoadPromise;

        indexLoadPromise = (async () => {
            isIndexLoading = true;
            try {
                if (!forceRefresh) {
                    const cached = await idbGet('patristic_index_v3');
                    if (
                        cached &&
                        cached.idx &&
                        cached.fileCount > 500 &&
                        Date.now() - (cached.savedAt || 0) < CF_INDEX_TTL_MS
                    ) {
                        chapterIndex = cached.idx;
                        totalIndexedFiles = cached.fileCount;
                        totalIndexedFathers = cached.fatherCount || 0;
                        activeRepoBranch = cached.branch || 'master';
                        indexedPathSet = new Set();
                        Object.keys(chapterIndex).forEach((ck) => {
                            chapterIndex[ck].forEach((e) => indexedPathSet.add(e.p));
                        });
                        if (Array.isArray(cached.rootFolders)) {
                            rootTreeFolders = new Map();
                            cached.rootFolders.forEach((f) => rootTreeFolders.set(f.path.toLowerCase(), f));
                        }
                        if (Array.isArray(cached.loadedBooks)) {
                            loadedBookTrees = new Set(cached.loadedBooks);
                        }
                        indexStatusText = `${totalIndexedFiles.toLocaleString()} citations (${totalIndexedFathers} Fathers)`;
                        indexReady = true;
                        isIndexLoading = false;
                        updateCfToggleButtonUI();
                        return chapterIndex;
                    }
                } else {
                    chapterIndex = {};
                    indexedPathSet = new Set();
                    loadedBookTrees = new Set();
                    totalIndexedFiles = 0;
                    totalIndexedFathers = 0;
                }

                indexStatusText = 'Loading patristic index...';
                updateCfToggleButtonUI();

                // 1. Single recursive GitHub Tree call (returns up to 100,000 paths in ONE API request!)
                let loadedAny = false;
                for (const branch of ['master', 'main']) {
                    try {
                        const res = await fetch(
                            `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${branch}?recursive=1`,
                            { headers: { Accept: 'application/vnd.github+json' } }
                        );
                        if (!res.ok) continue;
                        const json = await res.json();
                        if (json && Array.isArray(json.tree) && json.tree.length > 100) {
                            activeRepoBranch = branch;
                            const tomlPaths = [];
                            const rootMap = new Map();
                            for (let i = 0; i < json.tree.length; i++) {
                                const item = json.tree[i];
                                if (item.type === 'tree' && item.path && !item.path.includes('/') && !item.path.startsWith('.')) {
                                    rootMap.set(item.path.toLowerCase(), { path: item.path, sha: item.sha });
                                } else if (item.type === 'blob' && item.path && item.path.endsWith('.toml')) {
                                    tomlPaths.push(item.path);
                                }
                            }
                            if (rootMap.size > 0) rootTreeFolders = rootMap;
                            if (tomlPaths.length > 0) {
                                mergePathsIntoIndex(tomlPaths);
                                loadedAny = true;
                                break;
                            }
                        }
                    } catch (e) {}
                }

                // 2. Also ensure the root folder list is fetched (1 API call) if recursive call didn't populate it
                if (!rootTreeFolders) {
                    await ensureRootTreeFoldersLoaded();
                }

                if (loadedAny) {
                    await saveIndexToIDB();
                } else {
                    indexStatusText = 'Built-in Fathers + Book Lookup Ready';
                }
                indexReady = true;
            } catch (e) {
                indexStatusText = 'Built-in Fathers Ready';
                indexReady = true;
            } finally {
                isIndexLoading = false;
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
    // 7. TOML PARSER & ON-DEMAND QUOTE FETCHER (WITH IDB CACHING)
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
            const explicitAuthor = extractField('author') || extractField('father');
            const appendAuthor = extractField('append_to_author_name');
            const baseAuthor = explicitAuthor || defaultAuthor || 'Early Church Father';
            const author = appendAuthor ? `${baseAuthor}${appendAuthor}` : baseAuthor;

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

        const idbKey = 'toml_v2_' + p;
        const cached = await idbGet(idbKey);
        if (Array.isArray(cached) && cached.length > 0) {
            quoteContentCache.set(p, cached);
            return cached;
        }

        const encoded = encodeRepoPath(p);
        // Prefer raw.githubusercontent.com first (no jsDelivr 50MB package cap!), then jsDelivr fallback
        const urls = [
            `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${activeRepoBranch}/${encoded}`,
            `https://cdn.jsdelivr.net/gh/${REPO_OWNER}/${REPO_NAME}@${activeRepoBranch}/${encoded}`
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
            const maxV = Math.min(ve, vs + 45);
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
    // 8. STYLES, HEADER TOGGLE TAKEOVER, SIDEBAR CCEL CARD & MODAL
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
                background: linear-gradient(135deg, rgba(180, 83, 9, 0.14), rgba(217, 119, 6, 0.22));
                color: #92400e;
                border: 1px solid rgba(217, 119, 6, 0.55);
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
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
                background: rgba(255, 255, 255, 0.78);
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
                background: linear-gradient(135deg, #d97706, #b45309) !important;
                color: #ffffff !important;
                border-color: #b45309 !important;
                box-shadow: 0 3px 10px rgba(180, 83, 9, 0.28);
            }
            html.dark #lfCfHeaderToggleBtn {
                background: rgba(30, 41, 59, 0.75);
                color: #cbd5e1;
                border-color: rgba(100, 116, 139, 0.5);
            }
            html.dark #lfCfHeaderToggleBtn.cf-active {
                background: linear-gradient(135deg, #d97706, #92400e) !important;
                color: #fef3c7 !important;
                border-color: #f59e0b !important;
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
        const labelTxt = isCfTagsVisible
            ? (isIndexLoading ? 'CF Tags: Loading...' : 'CF Tags: On')
            : 'CF Tags: Off';
        if (lbl) {
            lbl.textContent = labelTxt;
        } else {
            btn.textContent = labelTxt;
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
            decorateVisibleChapterCfBadges(true);
            ensurePatristicIndexLoaded().then(() => {
                decorateVisibleChapterCfBadges(true);
            });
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
        // Check if ANY other script already created a `CF Tags` button in the header — if so, take it over cleanly!
        const existingOther = Array.from(document.querySelectorAll('header button, button')).find(
            (b) => b.id !== 'lfCfHeaderToggleBtn' && /^\s*CF\s*Tags\b/i.test((b.textContent || '').trim())
        );
        if (existingOther) {
            // If we already made our own button, remove the duplicate
            const oldOwn = document.getElementById('lfCfHeaderToggleBtn');
            if (oldOwn && oldOwn !== existingOther) oldOwn.remove();

            // Replace node with a clean clone so any old conflicting onclick listeners are stripped
            const cleanBtn = existingOther.cloneNode(false);
            cleanBtn.id = 'lfCfHeaderToggleBtn';
            cleanBtn.type = 'button';
            cleanBtn.innerHTML = `<span id="lfCfHeaderToggleLabel">${isCfTagsVisible ? 'CF Tags: On' : 'CF Tags: Off'}</span>`;
            cleanBtn.onmousedown = (e) => e.preventDefault();
            cleanBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleCfTagsVisibility();
            };
            existingOther.parentNode.replaceChild(cleanBtn, existingOther);
            updateCfToggleButtonUI();
            return;
        }

        if (document.getElementById('lfCfHeaderToggleBtn')) {
            updateCfToggleButtonUI();
            return;
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'lfCfHeaderToggleBtn';
        btn.onmousedown = (e) => e.preventDefault();
        btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleCfTagsVisibility();
        };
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
            if (header) header.appendChild(btn);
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
                Patristic quotations powered by Philip Schaff&rsquo;s 38-volume <em>Ante-Nicene, Nicene &amp; Post-Nicene Fathers</em> (CCEL / Calvin College) &amp; the open-source <a href="https://historicalchristian.faith" target="_blank" rel="noopener noreferrer" class="underline font-semibold text-amber-800 dark:text-amber-300">Historical Christian Faith</a> verse index.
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
                openChurchFathersModal(58, 10, 1, null);
            }
        };
        ctxMenu.insertBefore(item, ctxMenu.firstChild);
    }

    // -------------------------------------------------------------------------
    // 9. VISIBLE-CHAPTER INLINE BADGE DECORATOR (60FPS + ON-DEMAND BOOK LOAD)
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

        const mainBottom = mainEl.getBoundingClientRect().bottom + 450;
        let cur = topBlk.nextElementSibling;
        let hops = 0;
        while (cur && hops < 220) {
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

        // Trigger on-demand book subtree fetch for any visible book not yet loaded
        visibleKeys.forEach((ck) => {
            const bNum = parseInt(ck.split('_')[0], 10);
            if (bNum && !loadedBookTrees.has(bNum)) {
                ensureBookPatristicDataLoaded(bNum);
            }
        });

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
                badge.title = `${count} Early Church Father${count === 1 ? '' : 's'} on ${BOOK_BY_NUM[bNum] ? BOOK_BY_NUM[bNum].name : ''} ${cNum}:${vNum} (${info.fathers.slice(0, 6).join(', ')}${count > 6 ? '...' : ''}) — Click to read`;
                badge.innerHTML = (count <= 2 && previewNames.length <= 26)
                    ? `<i class="fa-solid fa-landmark-dome text-[10px]"></i><span>CF: ${escapeHtml(previewNames)}${extra}</span>`
                    : `<i class="fa-solid fa-landmark-dome text-[10px]"></i><span>CF · ${count}</span>`;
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
        }, force ? 40 : 110);
    }

    // -------------------------------------------------------------------------
    // 10. PATRISTIC READER MODAL (ERA FILTERS, SEARCH, FULL QUOTES, SAVE TO NOTES)
    // -------------------------------------------------------------------------
    let activeModalState = {
        bookNum: 58,
        chapterNum: 10,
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
                        <button type="button" id="lfCfRefreshIndexBtn" class="px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-zinc-800 hover:bg-indigo-600 hover:text-white text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-zinc-700 text-[11px] font-bold transition cursor-pointer" title="Refresh the Church Fathers index from GitHub">
                            <i class="fa-solid fa-arrows-rotate"></i>
                        </button>
                    </div>
                </div>

                <div id="lfCfVersePreviewBanner" class="px-5 py-2.5 bg-amber-50/70 dark:bg-amber-950/25 border-b border-amber-200/70 dark:border-zinc-800 text-xs text-gray-800 dark:text-gray-200 font-serif italic shrink-0 hidden"></div>

                <div id="lfCfModalBody" class="flex-1 p-5 overflow-y-auto custom-scrollbar space-y-3.5 bg-gray-50/70 dark:bg-zinc-900/70"></div>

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
                body.innerHTML = `<div class="p-8 text-center text-amber-700 dark:text-amber-300 text-xs font-semibold"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Refreshing Church Fathers citation index...</div>`;
            }
            await ensurePatristicIndexLoaded(true);
            await ensureBookPatristicDataLoaded(activeModalState.bookNum);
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
        await ensureBookPatristicDataLoaded(bookNum);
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
    // 11. CLEAN SAVE HOOK (NEVER LET CF BADGES LEAK INTO SAVED PROJECTS!)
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
    // 12. INITIALIZATION (INCLUDING LATE TAKEOVER CHECK FOR OTHER JS SCRIPTS)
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

        // Re-check after other scripts finish mounting (e.g. phase1 / phase2 / fix)
        [150, 700, 1800].forEach((ms) => {
            setTimeout(() => {
                ensureHeaderToggleButton();
                ensureSidebarCcelCard();
                ensureContextMenuEntry();
                hookCleanSaveAndRender();
                if (isCfTagsVisible) scheduleDecorateVisibleCfBadges(false);
            }, ms);
        });

        setTimeout(() => {
            ensurePatristicIndexLoaded();
        }, isCfTagsVisible ? 120 : 900);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initChurchFathersModule);
    } else {
        initChurchFathersModule();
    }
})();
