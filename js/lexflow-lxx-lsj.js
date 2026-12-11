/* LexFlow Tagged LXX (Rahlfs 1935), CATSS, 3-Way Studio & LSJ Lexicon (js/lexflow-lxx-lsj.js) */
	/* === LEXFLOW CONNECTOR: TAGGED LXX (RAHLFS 1935) + RESIZABLE SPLIT + GREEK-ENGLISH CROSS-HIGHLIGHT + KUDOS === */
(function () {
    const REPO_OWNER = 'eliranwong';
    const REPO_NAME = 'LXX-Rahlfs-1935';
    const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
    const TREE_API_URL = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/master?recursive=1`;
    const RAW_BASE = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/master/`;
    const CDN_BASE = `https://cdn.jsdelivr.net/gh/${REPO_OWNER}/${REPO_NAME}@master/`;

    const IDB_NAME = 'LexFlow_LXX_Rahlfs1935_v3';
    const IDB_STORE = 'books';
    const IDB_META_STORE = 'meta';
    const WIDTH_STORE_KEY = 'lexflow_lxx_drawer_width_v1';

    const OT_BOOK_LIST = [
        [1, 'Genesis'], [2, 'Exodus'], [3, 'Leviticus'], [4, 'Numbers'], [5, 'Deuteronomy'],
        [6, 'Joshua'], [7, 'Judges'], [8, 'Ruth'], [9, '1 Samuel'], [10, '2 Samuel'],
        [11, '1 Kings'], [12, '2 Kings'], [13, '1 Chronicles'], [14, '2 Chronicles'], [15, 'Ezra'],
        [16, 'Nehemiah'], [17, 'Esther'], [18, 'Job'], [19, 'Psalm'], [20, 'Proverbs'],
        [21, 'Ecclesiastes'], [22, 'Song of Solomon'], [23, 'Isaiah'], [24, 'Jeremiah'], [25, 'Lamentations'],
        [26, 'Ezekiel'], [27, 'Daniel'], [28, 'Hosea'], [29, 'Joel'], [30, 'Amos'],
        [31, 'Obadiah'], [32, 'Jonah'], [33, 'Micah'], [34, 'Nahum'], [35, 'Habakkuk'],
        [36, 'Zephaniah'], [37, 'Haggai'], [38, 'Zechariah'], [39, 'Malachi']
    ];

    const BOOK_ALIAS_MAP = {
        gen: 1, genesis: 1, ge: 1, gn: 1,
        exod: 2, exodus: 2, ex: 2, exo: 2,
        lev: 3, leviticus: 3, le: 3, lv: 3,
        num: 4, numbers: 4, nu: 4, nm: 4, nb: 4,
        deut: 5, deuteronomy: 5, dt: 5, deu: 5,
        josh: 6, joshua: 6, jos: 6, josha: 6, joshb: 6,
        judg: 7, judges: 7, jdg: 7, jg: 7, judga: 7, judgb: 7,
        ruth: 8, ru: 8, rut: 8, rth: 8,
        '1sam': 9, '1sa': 9, '1sm': 9, '1kgdms': 9, '1reg': 9, '1kdms': 9, '1bas': 9, '1rgns': 9, isam: 9,
        '2sam': 10, '2sa': 10, '2sm': 10, '2kgdms': 10, '2reg': 10, '2kdms': 10, '2bas': 10, '2rgns': 10, iisam: 10,
        '1kgs': 11, '1ki': 11, '1kings': 11, '3kgdms': 11, '3reg': 11, '3kdms': 11, '3bas': 11, '3rgns': 11, '1kg': 11, ikgs: 11,
        '2kgs': 12, '2ki': 12, '2kings': 12, '4kgdms': 12, '4reg': 12, '4kdms': 12, '4bas': 12, '4rgns': 12, '2kg': 12, iikgs: 12,
        '1chr': 13, '1ch': 13, '1chron': 13, '1par': 13, ichr: 13,
        '2chr': 14, '2ch': 14, '2chron': 14, '2par': 14, iichr: 14,
        ezra: 15, ezr: 15, '2esd': 15, '2esdr': 15, esdrb: 15,
        neh: 16, nehemiah: 16, ne: 16,
        esth: 17, esther: 17, est: 17, es: 17,
        job: 18, jb: 18,
        ps: 19, psa: 19, pss: 19, psalm: 19, psalms: 19,
        prov: 20, proverbs: 20, pr: 20, pro: 20, prv: 20,
        eccl: 21, ecclesiastes: 21, ecc: 21, ec: 21, qoh: 21, qoheleth: 21,
        song: 22, cant: 22, sos: 22, sng: 22, ss: 22, songofsolomon: 22,
        isa: 23, isaiah: 23, is: 23,
        jer: 24, jeremiah: 24, je: 24, jr: 24,
        lam: 25, lamentations: 25, la: 25,
        ezek: 26, ezekiel: 26, eze: 26, ezk: 26,
        dan: 27, daniel: 27, da: 27, dn: 27, danog: 27, danth: 27,
        hos: 28, hosea: 28, ho: 28,
        joel: 29, jl: 29, joe: 29, jol: 29,
        amos: 30, am: 30, amo: 30,
        obad: 31, obadiah: 31, ob: 31, oba: 31,
        jonah: 32, jon: 32, jnh: 32,
        mic: 33, micah: 33, mi: 33,
        nah: 34, nahum: 34, na: 34, nam: 34,
        hab: 35, habakkuk: 35, hb: 35,
        zeph: 36, zephaniah: 36, zep: 36, zp: 36,
        hag: 37, haggai: 37, hg: 37,
        zech: 38, zechariah: 38, zec: 38, zc: 38,
        mal: 39, malachi: 39, ml: 39
    };

    const BOOK_NAME_BY_NUM = {};
    OT_BOOK_LIST.forEach(([num, name]) => { BOOK_NAME_BY_NUM[num] = name; });

    // Core accent-stripped LXX Greek -> English synonym bridge (catches BSB wording differences like ποιεω -> created)
    const GREEK_SYNONYM_MAP = {
        εν: ['in', 'into', 'on', 'at', 'by', 'with', 'among', 'within'],
        και: ['and', 'also', 'even', 'then', 'but'],
        δε: ['but', 'and', 'now', 'yet', 'then'],
        γαρ: ['for', 'because', 'since'],
        οτι: ['that', 'for', 'because', 'since'],
        εις: ['into', 'to', 'toward', 'for', 'unto'],
        εκ: ['from', 'out', 'of', 'off'],
        εξ: ['from', 'out', 'of', 'off'],
        απο: ['from', 'away', 'of', 'off'],
        προς: ['to', 'toward', 'with', 'unto', 'against'],
        επι: ['on', 'upon', 'over', 'above', 'at', 'to', 'surface'],
        δια: ['through', 'by', 'because', 'for'],
        μετα: ['with', 'after', 'among'],
        περι: ['about', 'concerning', 'around', 'for'],
        υπο: ['under', 'beneath', 'by', 'below'],
        υποκατω: ['under', 'beneath', 'below'],
        επανω: ['over', 'above', 'upon', 'surface'],
        ανα: ['between', 'among', 'up'],
        μεσον: ['between', 'midst', 'middle', 'among'],
        ου: ['not', 'no', 'never'], ουκ: ['not', 'no'], ουχ: ['not', 'no'], μη: ['not', 'no', 'never'],
        ο: ['the'], η: ['the'], το: ['the'],
        αυτος: ['he', 'him', 'his', 'she', 'her', 'it', 'its', 'they', 'them', 'their', 'self', 'same'],
        ουτος: ['this', 'these', 'that', 'those'],
        εκεινος: ['that', 'those'],
        εγω: ['i', 'me', 'my', 'mine', 'we', 'us', 'our'],
        συ: ['you', 'your', 'yours', 'thou', 'thee', 'thy'],
        ος: ['who', 'whom', 'whose', 'which', 'that'],
        τις: ['who', 'what', 'which', 'someone', 'anyone', 'any'],
        πας: ['all', 'every', 'whole', 'everything', 'everyone'],
        αρχη: ['beginning', 'start', 'first', 'origin', 'ruler', 'chief'],
        ποιεω: ['make', 'made', 'create', 'created', 'do', 'did', 'done', 'form', 'formed', 'work', 'build', 'built'],
        κτιζω: ['create', 'created', 'make', 'made'],
        πλαζω: ['form', 'formed', 'fashion'], πλασσω: ['form', 'formed', 'fashion', 'shape'],
        θεος: ['god', 'gods', 'lord'],
        κυριος: ['lord', 'master', 'sir'],
        ουρανος: ['heaven', 'heavens', 'sky', 'skies'],
        γη: ['earth', 'land', 'ground', 'soil', 'country'],
        αορατος: ['formless', 'unseen', 'invisible', 'empty'],
        ακατασκευαστος: ['void', 'empty', 'unformed', 'waste'],
        σκοτος: ['darkness', 'dark', 'gloom'],
        αβυσσος: ['deep', 'abyss', 'depths'],
        πνευμα: ['spirit', 'wind', 'breath'],
        επιφερω: ['hover', 'hovering', 'move', 'moving', 'swept'],
        υδωρ: ['water', 'waters'],
        λεγω: ['say', 'said', 'speak', 'spoke', 'spoken', 'tell', 'told', 'declare'],
        ειπον: ['say', 'said', 'speak', 'spoke', 'tell', 'told'],
        λαλεω: ['speak', 'spoke', 'spoken', 'talk', 'say', 'said'],
        γινομαι: ['be', 'become', 'became', 'was', 'were', 'came', 'happen', 'happened', 'let', 'there'],
        ειμι: ['be', 'is', 'am', 'are', 'was', 'were', 'been'],
        φως: ['light', 'daylight'],
        οραω: ['see', 'saw', 'seen', 'look', 'looked', 'behold', 'appear'],
        ειδον: ['see', 'saw', 'seen', 'look', 'behold'],
        καλος: ['good', 'fine', 'beautiful', 'fair'],
        αγαθος: ['good', 'kind', 'right'],
        διαχωριζω: ['separate', 'separated', 'divide', 'divided'],
        καλεω: ['call', 'called', 'name', 'named', 'summon'],
        ημερα: ['day', 'days', 'time'],
        νυξ: ['night', 'nights'],
        εσπερα: ['evening', 'dusk'],
        πρωι: ['morning', 'dawn', 'early'],
        εις_num: ['one', 'first'],
        μια: ['one', 'first'],
        πρωτος: ['first', 'former'],
        δευτερος: ['second'],
        τριτος: ['third'],
        στερεωμα: ['expanse', 'firmament', 'vault', 'dome', 'sky'],
        συναγω: ['gather', 'gathered', 'collect', 'assemble'],
        τοπος: ['place', 'spot', 'location'],
        ξηρος: ['dry', 'land', 'ground'],
        θαλασσα: ['sea', 'seas', 'ocean'],
        βλαστανω: ['sprout', 'produce', 'bring', 'grow'],
        βοτανη: ['vegetation', 'plants', 'herb', 'herbs', 'grass'],
        σπερμα: ['seed', 'seeds', 'offspring', 'descendants'],
        ξυλον: ['tree', 'trees', 'wood'],
        καρπος: ['fruit', 'fruits', 'produce'],
        γενος: ['kind', 'kinds', 'species', 'family'],
        ανθρωπος: ['man', 'men', 'mankind', 'human', 'people', 'person'],
        υιος: ['son', 'sons', 'child', 'children'],
        πατηρ: ['father', 'fathers', 'ancestors'],
        μητηρ: ['mother'],
        αδελφος: ['brother', 'brothers', 'sisters'],
        βασιλευς: ['king', 'kings', 'ruler'],
        βασιλεια: ['kingdom', 'reign'],
        αγγελος: ['angel', 'angels', 'messenger', 'messengers'],
        προφητης: ['prophet', 'prophets'],
        ιερευς: ['priest', 'priests'],
        λαος: ['people', 'peoples', 'nation'],
        εθνος: ['nation', 'nations', 'gentiles', 'peoples'],
        οικος: ['house', 'household', 'home', 'temple'],
        πολις: ['city', 'cities', 'town'],
        οδος: ['way', 'ways', 'road', 'path', 'paths'],
        λογος: ['word', 'words', 'message', 'speech', 'matter'],
        ονομα: ['name', 'names'],
        καρδια: ['heart', 'hearts', 'mind'],
        ψυχη: ['soul', 'life', 'living', 'being', 'creature', 'creatures'],
        χειρ: ['hand', 'hands', 'power'],
        δεξιος: ['right'],
        οφθαλμος: ['eye', 'eyes'],
        στομα: ['mouth'],
        φωνη: ['voice', 'sound'],
        αιμα: ['blood'],
        σαρξ: ['flesh', 'body', 'mankind'],
        διδωμι: ['give', 'gave', 'given', 'grant', 'put', 'set'],
        λαμβανω: ['take', 'took', 'taken', 'receive', 'received'],
        ερχομαι: ['come', 'came', 'go', 'went', 'enter'],
        πορευομαι: ['go', 'went', 'walk', 'walked', 'travel'],
        εχω: ['have', 'has', 'had', 'hold', 'possess'],
        γινωσκω: ['know', 'knew', 'known', 'understand'],
        ακουω: ['hear', 'heard', 'listen', 'listened', 'obey'],
        γραφω: ['write', 'wrote', 'written'],
        καθημαι: ['sit', 'sat', 'seated', 'dwell'],
        ιστημι: ['stand', 'stood', 'establish', 'set'],
        αγαπαω: ['love', 'loved'], αγαπη: ['love'],
        δικαιοσυνη: ['righteousness', 'justice'], δικαιος: ['righteous', 'just'],
        αμαρτια: ['sin', 'sins'],
        ειρηνη: ['peace'],
        δοξα: ['glory', 'splendor', 'honor'],
        δυναμις: ['power', 'might', 'strength', 'army'],
        σοφια: ['wisdom'],
        χαρις: ['grace', 'favor'],
        ελεος: ['mercy', 'lovingkindness', 'compassion', 'steadfast'],
        αληθεια: ['truth', 'faithfulness'],
        σωτηρια: ['salvation', 'deliverance'], σωζω: ['save', 'saved', 'deliver', 'rescue'],
        πιστις: ['faith', 'faithfulness', 'trust'], πιστευω: ['believe', 'believed', 'trust', 'trusted'],
        αιων: ['forever', 'eternal', 'age', 'ages', 'everlasting'],
        μεγας: ['great', 'large', 'mighty', 'loud'],
        πολυς: ['many', 'much', 'great', 'abundant'],
        αγιος: ['holy', 'sacred', 'saints'],
        ζωη: ['life'], ζαω: ['live', 'lived', 'living', 'alive'],
        θανατος: ['death'], αποθνησκω: ['die', 'died', 'dead'],
        πυρ: ['fire', 'flame'],
        θρονος: ['throne'],
        εχθρος: ['enemy', 'enemies', 'foe'],
        υποποδιον: ['footstool'],
        πους: ['foot', 'feet']
    };

    const IRREGULAR_EN_BASES = {
        made: 'make', making: 'make', created: 'create', creating: 'create',
        said: 'say', saying: 'say', spoke: 'speak', spoken: 'speak', speaking: 'speak',
        told: 'tell', telling: 'tell', saw: 'see', seen: 'see', seeing: 'see',
        was: 'be', were: 'be', is: 'be', am: 'be', are: 'be', been: 'be', being: 'be',
        became: 'become', becoming: 'become', came: 'come', coming: 'come',
        went: 'go', gone: 'go', going: 'go', gave: 'give', given: 'give', giving: 'give',
        took: 'take', taken: 'take', taking: 'take', had: 'have', has: 'have', having: 'have',
        did: 'do', done: 'do', doing: 'do', knew: 'know', known: 'know',
        heard: 'hear', hearing: 'hear', sat: 'sit', sitting: 'sit', seated: 'sit',
        stood: 'stand', standing: 'stand', wrote: 'write', written: 'write',
        brought: 'bring', sent: 'send', found: 'find', kept: 'keep', held: 'hold',
        left: 'leave', rose: 'rise', risen: 'rise', shone: 'shine', fell: 'fall', fallen: 'fall',
        men: 'man', children: 'child', feet: 'foot', peoples: 'people',
        waters: 'water', heavens: 'heaven', skies: 'sky', days: 'day', nights: 'night',
        gods: 'god', kings: 'king', sons: 'son', hands: 'hand', eyes: 'eye',
        words: 'word', nations: 'nation', enemies: 'enemy', trees: 'tree', seeds: 'seed',
        plants: 'plant', herbs: 'herb', seas: 'sea', creatures: 'creature',
        hovering: 'hover', separated: 'separate', dividing: 'divide', divided: 'divide',
        called: 'call', named: 'name', gathered: 'gather', sprouted: 'sprout', produced: 'produce'
    };

    const EN_STOPWORDS = new Set(['a', 'an', 'of', 'to', 'the', 'be', 'is', 'am', 'are', 'was', 'were', 'it', 'its']);

    const getEditor = () =>
        (typeof editor !== 'undefined' && editor) ||
        document.getElementById('editor') ||
        document.querySelector('[contenteditable="true"]');

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function stripHtmlTags(str) {
        return String(str || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    }

    function normalizeGreek(str) {
        return String(str || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/ς/g, 'σ')
            .replace(/[^α-ω]/g, '');
    }

    function stemEnglish(word) {
        const w = String(word || '').toLowerCase().replace(/[^a-z']/g, '').replace(/^'+|'+$/g, '');
        if (!w) return '';
        if (IRREGULAR_EN_BASES[w]) return IRREGULAR_EN_BASES[w];
        if (w.length > 5 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
        if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
        if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
        if (w.length > 4 && w.endsWith('es') && !w.endsWith('tes') && !w.endsWith('les')) return w.slice(0, -2);
        if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) return w.slice(0, -1);
        return w;
    }

    // --- 1. INDEXEDDB OFFLINE CACHE ---
    let idbPromise = null;
    const bookMemCache = new Map();
    let morphDescMap = {};
    let lxxReady = false;
    let activeSyncPromise = null;
    let lastSyncDiagnostic = '';

    try { indexedDB.deleteDatabase('LexFlow_LXX_Rahlfs1935_v1'); } catch (e) {}
    try { indexedDB.deleteDatabase('LexFlow_LXX_Rahlfs1935_v2'); } catch (e) {}

    function openIdb() {
        if (idbPromise) return idbPromise;
        idbPromise = new Promise((resolve, reject) => {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
                if (!db.objectStoreNames.contains(IDB_META_STORE)) db.createObjectStore(IDB_META_STORE);
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
        return idbPromise;
    }

    async function idbGet(storeName, key) {
        const db = await openIdb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const req = tx.objectStore(storeName).get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    async function idbPut(storeName, key, val) {
        const db = await openIdb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            const req = tx.objectStore(storeName).put(val, key);
            req.onsuccess = () => resolve(true);
            req.onerror = () => reject(req.error);
        });
    }

    async function idbClearAll() {
        const db = await openIdb();
        bookMemCache.clear();
        morphDescMap = {};
        lxxReady = false;
        return new Promise((resolve, reject) => {
            const tx = db.transaction([IDB_STORE, IDB_META_STORE], 'readwrite');
            tx.objectStore(IDB_STORE).clear();
            tx.objectStore(IDB_META_STORE).clear();
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error);
        });
    }

    async function getCachedBook(bookNum) {
        const bNum = parseInt(bookNum, 10);
        if (bookMemCache.has(bNum)) return bookMemCache.get(bNum);
        const data = await idbGet(IDB_STORE, bNum);
        if (data) bookMemCache.set(bNum, data);
        return data || null;
    }

    async function checkIfCached() {
        try {
            const meta = await idbGet(IDB_META_STORE, 'status');
            if (meta && meta.ready && meta.bookCount > 0) {
                lxxReady = true;
                const savedMorph = await idbGet(IDB_META_STORE, 'morphDesc');
                if (savedMorph) morphDescMap = savedMorph;
                return meta;
            }
        } catch (e) {}
        return null;
    }

    // --- 2. PURE-JS ZIP READER ---
    async function unzipTextFromBuffer(arrayBuffer) {
        const bytes = new Uint8Array(arrayBuffer);
        const dv = new DataView(arrayBuffer);
        const dec = new TextDecoder('utf-8');

        let eocd = -1;
        const minOffset = Math.max(0, bytes.length - 65557);
        for (let i = bytes.length - 22; i >= minOffset; i--) {
            if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
        }
        if (eocd === -1) throw new Error('Invalid ZIP archive');

        const cdSize = dv.getUint32(eocd + 12, true);
        const cdOffset = dv.getUint32(eocd + 16, true);
        const cdEnd = Math.min(bytes.length, cdOffset + cdSize);

        let chosen = null;
        let pos = cdOffset;
        while (pos + 46 <= cdEnd) {
            if (dv.getUint32(pos, true) !== 0x02014b50) break;
            const method = dv.getUint16(pos + 10, true);
            const compSize = dv.getUint32(pos + 20, true);
            const uncompSize = dv.getUint32(pos + 24, true);
            const nameLen = dv.getUint16(pos + 28, true);
            const extraLen = dv.getUint16(pos + 30, true);
            const commentLen = dv.getUint16(pos + 32, true);
            const lhOffset = dv.getUint32(pos + 42, true);
            const fileName = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
            pos += 46 + nameLen + extraLen + commentLen;

            if (fileName.endsWith('/') || fileName.startsWith('__MACOSX/')) continue;
            const isData = /\.(csv|tsv|txt)$/i.test(fileName);
            if (!chosen || (isData && uncompSize > (chosen.uncompSize || 0))) {
                chosen = { method, compSize, uncompSize, lhOffset, fileName };
            }
        }
        if (!chosen) throw new Error('ZIP contains no readable file');

        const lh = chosen.lhOffset;
        if (dv.getUint32(lh, true) !== 0x04034b50) throw new Error('Invalid ZIP local header');
        const lhNameLen = dv.getUint16(lh + 26, true);
        const lhExtraLen = dv.getUint16(lh + 28, true);
        const dataStart = lh + 30 + lhNameLen + lhExtraLen;
        const compBytes = bytes.subarray(dataStart, dataStart + chosen.compSize);

        if (chosen.method === 0) return dec.decode(compBytes);
        if (chosen.method === 8) {
            if (typeof DecompressionStream === 'undefined') {
                throw new Error('Browser lacks DecompressionStream — please update Chrome');
            }
            const ds = new DecompressionStream('deflate-raw');
            const stream = new Blob([compBytes]).stream().pipeThrough(ds);
            return await new Response(stream).text();
        }
        throw new Error(`Unsupported ZIP method: ${chosen.method}`);
    }

    async function fetchRepoTextFile(relPathOrList) {
        const baseCandidates = Array.isArray(relPathOrList) ? relPathOrList.filter(Boolean) : [relPathOrList].filter(Boolean);
        const candidates = [];
        const addCand = (p) => { if (p && !candidates.includes(p)) candidates.push(p); };
        baseCandidates.forEach((p) => {
            addCand(p);
            if (/\.csv\.zip$/i.test(p)) addCand(p.replace(/\.zip$/i, ''));
            else if (/\.csv$/i.test(p)) addCand(p + '.zip');
            else if (/\.tsv\.zip$/i.test(p)) addCand(p.replace(/\.zip$/i, ''));
            else if (/\.tsv$/i.test(p)) addCand(p + '.zip');
        });
        let lastErr = null;
        for (let c = 0; c < candidates.length; c++) {
            const relPath = candidates[c];
            const encodedRel = relPath.split('/').map((seg) => encodeURIComponent(seg)).join('/');
            const urls = [CDN_BASE + encodedRel, RAW_BASE + encodedRel];
            for (let i = 0; i < urls.length; i++) {
                try {
                    const res = await fetch(urls[i]);
                    if (!res.ok) throw new Error(`HTTP ${res.status} (${relPath})`);
                    const buf = await res.arrayBuffer();
                    const bytes = new Uint8Array(buf);
                    const isZip = /\.zip$/i.test(relPath) || (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b);
                    if (isZip) {
                        return await unzipTextFromBuffer(buf);
                    }
                    return new TextDecoder('utf-8').decode(bytes);
                } catch (err) {
                    lastErr = err;
                }
            }
        }
        throw lastErr || new Error(`Failed to fetch ${candidates[0] || 'file'}`);
    }

    // --- 3. <GRK> XML TAG EXTRACTOR + UNIVERSAL CSV/TSV PARSER ---
    function extractGrkTokensFromString(rawStr) {
        const str = String(rawStr || '');
        if (!str.includes('<grk')) return null;
        const out = [];
        const re = /<grk\b([^>]*)>([\s\S]*?)<\/grk>/gi;
        let m;
        while ((m = re.exec(str)) !== null) {
            const attrs = m[1] || '';
            const word = stripHtmlTags(m[2] || '');
            if (!word) continue;
            const idAttr = (attrs.match(/\bid\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
            const lexAttr = (attrs.match(/\blex\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
            const morphAttr = (attrs.match(/\bmorph\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
            const glossAttr = (attrs.match(/\bgloss\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
            const strongAttr = (attrs.match(/\bstrong(?:s)?\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
            const numIdMatch = idAttr.match(/\d+/);
            const numId = numIdMatch ? parseInt(numIdMatch[0], 10) : null;
            out.push({ word, idAttr, numId, lexAttr, morphAttr, glossAttr, strongAttr });
        }
        return out.length ? out : null;
    }

    function parseDelimitedRow(line, delim) {
        if (delim === '\t') return line.split('\t').map((c) => c.trim().replace(/^"(.*)"$/, '$1'));
        if (!line.includes('"')) return line.split(delim).map((c) => c.trim());
        const out = [];
        let cur = '';
        let inQ = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
                if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
                else inQ = !inQ;
            } else if (ch === delim && !inQ) {
                out.push(cur.trim());
                cur = '';
            } else {
                cur += ch;
            }
        }
        out.push(cur.trim());
        return out;
    }

    function detectDelimiter(sampleLines) {
        const candidates = ['\t', ',', ';', '|'];
        let best = '\t';
        let bestScore = -1;
        candidates.forEach((d) => {
            let total = 0;
            sampleLines.forEach((ln) => {
                const cleanLn = ln.replace(/<[^>]+>/g, '');
                for (let i = 0; i < cleanLn.length; i++) if (cleanLn[i] === d) total++;
            });
            const weight = d === '\t' ? 1.5 : 1.0;
            if (total > 0 && total * weight > bestScore) {
                bestScore = total * weight;
                best = d;
            }
        });
        return bestScore > 0 ? best : ',';
    }

    function stripWrap(s) {
        return String(s || '').trim().replace(/^[〔\[\(<"'`]+|[〕\]\)>"'`]+$/g, '').trim();
    }

    function resolveBookNum(rawBook) {
        const s = stripWrap(rawBook);
        if (!s) return null;
        if (/^\d+$/.test(s)) {
            const n = parseInt(s, 10);
            return n >= 1 && n <= 39 ? n : null;
        }
        const cleaned = s.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (BOOK_ALIAS_MAP[cleaned]) return BOOK_ALIAS_MAP[cleaned];
        const noZero = cleaned.replace(/^0+/, '');
        if (BOOK_ALIAS_MAP[noZero]) return BOOK_ALIAS_MAP[noZero];
        const bNumMatch = cleaned.match(/^b0?(\d{1,2})$/);
        if (bNumMatch) {
            const n = parseInt(bNumMatch[1], 10);
            return n >= 1 && n <= 39 ? n : null;
        }
        const prefixNum = cleaned.match(/^\d{1,2}([1-4]?[a-z]+)$/);
        if (prefixNum && BOOK_ALIAS_MAP[prefixNum[1]]) return BOOK_ALIAS_MAP[prefixNum[1]];
        const alphaPrefix = cleaned.match(/^([1-4]?[a-z]+)/);
        if (alphaPrefix && BOOK_ALIAS_MAP[alphaPrefix[1]]) return BOOK_ALIAS_MAP[alphaPrefix[1]];
        return null;
    }

    function parseRefFromRow(cols) {
        if (!cols || !cols.length) return null;
        const firstWid = /^\d+$/.test(stripWrap(cols[0])) ? parseInt(stripWrap(cols[0]), 10) : null;

        for (let i = 0; i < cols.length; i++) {
            const rawCell = cols[i] || '';
            if (rawCell.includes('<grk') || /[\u0370-\u03FF\u1F00-\u1FFF]/.test(rawCell)) continue;
            const cell = stripWrap(rawCell);
            if (!cell) continue;

            const bcvTag = cell.match(/^B(\d{1,2})C(\d{1,3})V(\d{1,3})/i);
            if (bcvTag) {
                const b = parseInt(bcvTag[1], 10), c = parseInt(bcvTag[2], 10), v = parseInt(bcvTag[3], 10);
                if (b >= 1 && b <= 39 && c > 0 && v > 0) return { wid: i > 0 ? firstWid : null, b, c, v, refColEnd: i };
            }

            if (/^\d{7,8}$/.test(cell)) {
                const padded = cell.padStart(8, '0');
                const b = parseInt(padded.slice(0, 2), 10);
                const c = parseInt(padded.slice(2, 5), 10);
                const v = parseInt(padded.slice(5, 8), 10);
                if (b >= 1 && b <= 39 && c >= 1 && c <= 151 && v >= 1 && v <= 180) {
                    return { wid: i > 0 ? firstWid : null, b, c, v, refColEnd: i };
                }
            }

            const combo = cell.match(/(?:^|[\s\[〔(])([1-4]?\s*[A-Za-z]+|\d{1,2})[\s._:/-]+(\d{1,3})[:._/-](\d{1,3})/);
            if (combo) {
                const b = resolveBookNum(combo[1]);
                const c = parseInt(combo[2], 10);
                const v = parseInt(combo[3], 10);
                if (b && c > 0 && c <= 155 && v > 0 && v <= 180) {
                    return { wid: i > 0 ? firstWid : null, b, c, v, refColEnd: i };
                }
            }
        }

        for (let i = 0; i < cols.length - 1; i++) {
            if ((cols[i] || '').includes('<grk')) continue;
            const b = resolveBookNum(cols[i]);
            if (!b) continue;
            const cv = stripWrap(cols[i + 1]).match(/^(\d{1,3})[:._/-](\d{1,3})/);
            if (cv) {
                const c = parseInt(cv[1], 10), v = parseInt(cv[2], 10);
                if (c > 0 && c <= 155 && v > 0 && v <= 180) {
                    return { wid: i > 0 ? firstWid : null, b, c, v, refColEnd: i + 1 };
                }
            }
        }

        for (let pass = 0; pass < 2; pass++) {
            for (let i = 0; i <= cols.length - 3; i++) {
                if ((cols[i] || '').includes('<grk')) continue;
                const rawB = stripWrap(cols[i]);
                if (pass === 0 && /^\d+$/.test(rawB)) continue;
                if (pass === 1 && !/^\d+$/.test(rawB)) continue;
                if (pass === 1 && i === 0 && cols.length >= 4 && /^\d+$/.test(stripWrap(cols[3]))) continue;
                const b = resolveBookNum(rawB);
                const rawC = stripWrap(cols[i + 1]);
                const rawV = stripWrap(cols[i + 2]);
                if (b && /^\d{1,3}$/.test(rawC) && /^\d{1,3}[a-z]?$/i.test(rawV)) {
                    const c = parseInt(rawC, 10), v = parseInt(rawV, 10);
                    if (c > 0 && c <= 155 && v > 0 && v <= 180) {
                        return { wid: i > 0 ? firstWid : null, b, c, v, refColEnd: i + 2 };
                    }
                }
            }
        }
        return null;
    }

    function looksLikeHeader(cols) {
        const joined = cols.join(' ').toLowerCase();
        if (joined.includes('<grk') || /[\u0370-\u03FF\u1F00-\u1FFF]/.test(joined)) return false;
        return /(?:^|\s)(id|word|book|chap|verse|ref|morph|lexeme|lemma|gloss|strong|translit|text|bcv)(?:\s|$)/i.test(joined) &&
            !parseRefFromRow(cols);
    }

    function extractPayloadColumn(cols, preferGreek) {
        if (cols.length === 1) return { wid: null, val: cols[0].trim() };
        const hasId = /^\d+$/.test(stripWrap(cols[0]));
        const wid = hasId ? parseInt(stripWrap(cols[0]), 10) : null;
        if (preferGreek) {
            for (let i = 0; i < cols.length; i++) {
                if (cols[i].includes('<grk') || /[\u0370-\u03FF\u1F00-\u1FFF]/.test(cols[i])) {
                    return { wid, val: cols[i].trim() };
                }
            }
        }
        return { wid, val: (cols[hasId ? 1 : cols.length - 1] || cols[cols.length - 1] || '').trim() };
    }

    function parseEnrichmentLayer(rawText, kind) {
        const out = { arr: [], byNumId: new Map(), dict: new Map(), extraStrongs: new Map(), extraGloss: new Map() };
        if (!rawText) return out;
        const lines = rawText.replace(/^\uFEFF/, '').split(/\r?\n/);
        const nonEmpty = [];
        for (let i = 0; i < lines.length; i++) {
            const ln = lines[i].trim();
            if (ln) nonEmpty.push(ln);
        }
        if (!nonEmpty.length) return out;

        const delim = detectDelimiter(nonEmpty.slice(0, 15));
        const startIdx = looksLikeHeader(parseDelimitedRow(nonEmpty[0], delim)) ? 1 : 0;

        for (let i = startIdx; i < nonEmpty.length; i++) {
            const cols = parseDelimitedRow(nonEmpty[i], delim);
            if (!cols.length) continue;

            const keys = [];
            let numId = null;
            const c0 = stripWrap(cols[0]);
            if (/^L\d+$/i.test(c0) || /^lxx\d+$/i.test(c0)) {
                keys.push(c0, c0.toUpperCase(), c0.toLowerCase());
                const mNum = c0.match(/\d+/);
                if (mNum && /^lxx/i.test(c0)) numId = parseInt(mNum[0], 10);
            } else if (/^\d+$/.test(c0)) {
                numId = parseInt(c0, 10);
                keys.push(`L${c0}`, `lxx${c0}`);
            } else if (c0 && cols.length >= 2) {
                keys.push(stripHtmlTags(c0));
            }

            for (let k = 1; k < cols.length; k++) {
                const ck = stripWrap(cols[k]);
                if (/^L\d+$/i.test(ck)) keys.push(ck, ck.toUpperCase());
                else if (/^lxx\d+$/i.test(ck)) {
                    keys.push(ck, ck.toLowerCase());
                    const mNum = ck.match(/\d+/);
                    if (mNum && numId === null) numId = parseInt(mNum[0], 10);
                }
            }

            let val = '';
            if (cols.length === 1) {
                val = stripHtmlTags(cols[0]);
            } else if (kind === 'lex') {
                for (let k = 0; k < cols.length; k++) {
                    if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(cols[k])) { val = stripHtmlTags(cols[k]); break; }
                }
                if (!val) val = stripHtmlTags(cols[1] || cols[cols.length - 1]);
                for (let k = 1; k < cols.length; k++) {
                    const ck = stripHtmlTags(cols[k]);
                    if (!ck || ck === val || /^L\d+$/i.test(ck) || /^lxx\d+$/i.test(ck)) continue;
                    if (/^[GH]\d{1,5}[a-z]?$/i.test(ck)) {
                        keys.forEach((key) => out.extraStrongs.set(key, ck.toUpperCase()));
                    } else if (/[A-Za-z]{2,}/.test(ck) && !/[\u0370-\u03FF\u1F00-\u1FFF]/.test(ck) && !/^[A-Z0-9._-]{1,12}$/.test(ck)) {
                        keys.forEach((key) => { if (!out.extraGloss.has(key)) out.extraGloss.set(key, ck); });
                    }
                }
            } else if (kind === 'gloss') {
                for (let k = 1; k < cols.length; k++) {
                    const ck = stripHtmlTags(cols[k]);
                    if (!ck || /^L\d+$/i.test(ck) || /^lxx\d+$/i.test(ck) || /^\d+$/.test(ck)) continue;
                    if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(ck)) continue;
                    val = ck;
                    break;
                }
                if (!val) val = stripHtmlTags(cols[cols.length - 1]);
            } else if (kind === 'strongs') {
                for (let k = 0; k < cols.length; k++) {
                    const ck = stripHtmlTags(cols[k]);
                    if (/^[GH]\d{1,5}[a-z]?$/i.test(ck)) { val = ck.toUpperCase(); break; }
                }
                if (!val) val = stripHtmlTags(cols[cols.length - 1]);
            } else {
                val = stripHtmlTags(cols[cols.length - 1]);
            }

            if (val) {
                out.arr.push(val);
                if (numId !== null) out.byNumId.set(numId, val);
                for (let ki = 0; ki < keys.length; ki++) {
                    if (keys[ki] && !out.dict.has(keys[ki])) out.dict.set(keys[ki], val);
                }
            } else {
                out.arr.push('');
            }
        }
        return out;
    }

    function lookupEnrichment(layer, { lexAttr, idAttr, numId, greekWord, lemma, seqIdx }) {
        if (!layer) return '';
        if (lexAttr) {
            const hit = layer.dict.get(lexAttr) || layer.dict.get(lexAttr.toUpperCase());
            if (hit) return hit;
        }
        if (idAttr) {
            const hit = layer.dict.get(idAttr) || layer.dict.get(idAttr.toLowerCase());
            if (hit) return hit;
        }
        if (numId !== null && numId !== undefined && layer.byNumId.has(numId)) return layer.byNumId.get(numId);
        if (lemma && layer.dict.has(lemma)) return layer.dict.get(lemma);
        if (greekWord && layer.dict.has(greekWord)) return layer.dict.get(greekWord);
        if (numId !== null && numId !== undefined && layer.arr.length > 100000 && layer.arr[numId - 1]) return layer.arr[numId - 1];
        if (seqIdx !== null && seqIdx !== undefined && layer.arr.length > 100000 && layer.arr[seqIdx]) return layer.arr[seqIdx];
        return '';
    }

    // --- 4. CATSS / RAHLFS GREEK MORPHOLOGY DECODER ---
    function decodeMorphology(rawCode) {
        const code = String(rawCode || '').trim();
        if (!code) return '';
        if (morphDescMap[code]) return morphDescMap[code];
        const compact = code.replace(/\s+/g, '');
        if (morphDescMap[compact]) return morphDescMap[compact];

        const norm = code.toUpperCase().replace(/[^A-Z0-9-]/g, ' ').replace(/\s+/g, ' ').trim();
        const parts = norm.split(/[\s-]+/).filter(Boolean);
        const rawPos = parts[0] || '';
        const basePos = rawPos.replace(/\d+$/, '');
        const tail = parts.slice(1).join('');

        const CASES = { N: 'Nominative', G: 'Genitive', D: 'Dative', A: 'Accusative', V: 'Vocative' };
        const NUMS = { S: 'Singular', P: 'Plural', D: 'Dual' };
        const GENS = { M: 'Masculine', F: 'Feminine', N: 'Neuter' };
        const TENSES = { P: 'Present', I: 'Imperfect', F: 'Future', A: 'Aorist', X: 'Perfect', Y: 'Pluperfect' };
        const VOICES = { A: 'Active', M: 'Middle', P: 'Passive', D: 'Middle/Passive', E: 'Middle/Passive', O: 'Passive Deponent' };
        const MOODS = { I: 'Indicative', S: 'Subjunctive', O: 'Optative', D: 'Imperative', M: 'Imperative', N: 'Infinitive', P: 'Participle' };

        function decodeCNG(str) {
            const out = [];
            if (!str) return out;
            let s = str;
            if (/^[123]/.test(s)) {
                out.push(`${s[0] === '1' ? '1st' : s[0] === '2' ? '2nd' : '3rd'} Person`);
                s = s.slice(1);
            }
            if (CASES[s[0]]) out.push(CASES[s[0]]);
            if (NUMS[s[1]]) out.push(NUMS[s[1]]);
            if (GENS[s[2]]) out.push(GENS[s[2]]);
            return out;
        }

        if (basePos === 'V' || rawPos.startsWith('V')) {
            const out = ['Verb'];
            let vStr = tail || rawPos.replace(/^V\d*/, '');
            let secondPrefix = '';
            if (vStr.startsWith('2')) { secondPrefix = '2nd '; vStr = vStr.slice(1); }
            let idx = 0;
            if (TENSES[vStr[idx]]) { out.push(`${secondPrefix}${TENSES[vStr[idx]]}`); idx++; }
            if (VOICES[vStr[idx]]) { out.push(VOICES[vStr[idx]]); idx++; }
            if (MOODS[vStr[idx]]) {
                const mood = MOODS[vStr[idx]];
                out.push(mood);
                idx++;
                const rest = vStr.slice(idx);
                if (mood === 'Participle') out.push(...decodeCNG(rest));
                else if (/^[123][SPD]/.test(rest)) {
                    out.push(`${rest[0] === '1' ? '1st' : rest[0] === '2' ? '2nd' : '3rd'} Person`);
                    if (NUMS[rest[1]]) out.push(NUMS[rest[1]]);
                }
            }
            return out.length > 1 ? out.join(' · ') : `Verb (${code})`;
        }

        const POS_LABELS = {
            N: 'Noun', A: 'Adjective', RA: 'Definite Article', RP: 'Personal Pronoun',
            RD: 'Demonstrative Pronoun', RR: 'Relative Pronoun', RI: 'Interrogative Pronoun',
            RX: 'Indefinite Pronoun', RC: 'Reciprocal Pronoun', RF: 'Reflexive Pronoun',
            P: 'Preposition', C: 'Conjunction', D: 'Adverb', X: 'Particle',
            I: 'Interjection', M: 'Number', T: 'Definite Article'
        };

        const posLabel = POS_LABELS[basePos] || POS_LABELS[basePos.slice(0, 2)] || POS_LABELS[basePos[0]];
        if (posLabel) {
            const out = [posLabel];
            const cng = decodeCNG(tail);
            if (cng.length) out.push(...cng);
            else if (tail.length >= 3) out.push(...decodeCNG(tail.slice(-3)));
            return out.join(' · ');
        }
        return code;
    }

    // --- 5. BIDIRECTIONAL ENGLISH (BSB/MT) <-> LXX PSALM VERSIFICATION ---
    function mapEnglishRefToLxx(bookNum, chap, verse) {
        const b = parseInt(bookNum, 10), c = parseInt(chap, 10), v = parseInt(verse, 10);
        if (b !== 19) return { b, c, v, note: '' };
        if (c <= 8 || c >= 148) return { b, c, v, note: '' };
        if (c === 9) return { b, c: 9, v, note: 'LXX Ps 9' };
        if (c === 10) return { b, c: 9, v: v + 21, note: `LXX Ps 9:${v + 21}` };
        if (c >= 11 && c <= 113) return { b, c: c - 1, v, note: `LXX Ps ${c - 1} (Eng Ps ${c})` };
        if (c === 114) return { b, c: 113, v, note: 'LXX Ps 113 (Eng Ps 114)' };
        if (c === 115) return { b, c: 113, v: v + 8, note: `LXX Ps 113:${v + 8} (Eng Ps 115)` };
        if (c === 116) {
            return v <= 9
                ? { b, c: 114, v, note: `LXX Ps 114:${v} (Eng Ps 116)` }
                : { b, c: 115, v: v - 9, note: `LXX Ps 115:${v - 9} (Eng Ps 116)` };
        }
        if (c >= 117 && c <= 146) return { b, c: c - 1, v, note: `LXX Ps ${c - 1} (Eng Ps ${c})` };
        if (c === 147) {
            return v <= 11
                ? { b, c: 146, v, note: `LXX Ps 146:${v} (Eng Ps 147)` }
                : { b, c: 147, v: v - 11, note: `LXX Ps 147:${v - 11} (Eng Ps 147)` };
        }
        return { b, c, v, note: '' };
    }

    function mapLxxRefToEnglish(bookNum, chap, verse) {
        const b = parseInt(bookNum, 10), c = parseInt(chap, 10), v = parseInt(verse, 10);
        if (b !== 19) return { b, c, v };
        if (c <= 8 || c >= 148) return { b, c, v };
        if (c === 9) return v <= 21 ? { b: 19, c: 9, v } : { b: 19, c: 10, v: v - 21 };
        if (c >= 10 && c <= 112) return { b: 19, c: c + 1, v };
        if (c === 113) return v <= 8 ? { b: 19, c: 114, v } : { b: 19, c: 115, v: v - 8 };
        if (c === 114) return { b: 19, c: 116, v };
        if (c === 115) return { b: 19, c: 116, v: v + 9 };
        if (c >= 116 && c <= 145) return { b: 19, c: c + 1, v };
        if (c === 146) return { b: 19, c: 147, v };
        if (c === 147) return { b: 19, c: 147, v: v + 11 };
        return { b, c, v };
    }

    // --- 6. GITHUB REPO DISCOVERY & ASSEMBLER ---
    async function fetchRepoPathList() {
        // 1. Try jsDelivr package tree API first (no 60/hr GitHub anonymous rate limit, works seamlessly on file:// & web)
        try {
            const jRes = await fetch(`https://data.jsdelivr.com/v1/packages/gh/${REPO_OWNER}/${REPO_NAME}@master?structure=flat`);
            if (jRes.ok) {
                const jJson = await jRes.json();
                const list = (jJson.files || []).map((f) => String(f.name || '').replace(/^\/+/, '')).filter(Boolean);
                if (list.length > 0) return list;
            }
        } catch (e) {}
        // 2. Fallback to GitHub Git Trees API
        try {
            const gRes = await fetch(TREE_API_URL);
            if (gRes.ok) {
                const gJson = await gRes.json();
                const list = (gJson.tree || []).filter((item) => item.type === 'blob').map((item) => item.path).filter(Boolean);
                if (list.length > 0) return list;
            }
        } catch (e) {}
        return [];
    }

    async function discoverRepoFiles() {
        const found = {
            versification: [
                '12-Marvel.Bible/00-versification_original.csv',
                '12-Marvel.Bible/00-versification_original.csv.zip',
                '08_versification/08_versification.csv'
            ],
            fallbackVersification: [],
            text: [
                '12-Marvel.Bible/01-text_accented.csv',
                '12-Marvel.Bible/01-text_accented.csv.zip',
                '01_wordlist_unicode/text_accented.csv',
                '01_wordlist_unicode/LXX-Rahlfs-1935_accented.csv'
            ],
            lexemes: [
                '12-Marvel.Bible/09-lexemes.csv',
                '12-Marvel.Bible/09-lexemes.csv.zip',
                '02_lexemes/lexemes.csv'
            ],
            gloss: [
                '12-Marvel.Bible/06-gloss.csv',
                '12-Marvel.Bible/06-gloss.csv.zip',
                '06_English_gloss/gloss.csv'
            ],
            morph: null, morphDesc: null, strongs: null, translit: null
        };
        try {
            const rawPaths = await fetchRepoPathList();
            const paths = rawPaths.filter((p) => /\.(csv|tsv|txt|zip)$/i.test(p) && !/readme|backup|license|declaration|\.py$/i.test(p));
            if (!paths.length) return found;

            const inDir = (prefix) => paths.filter((p) => p.toLowerCase().startsWith(prefix.toLowerCase()));
            const pickBest = (prefix, preferRe) => {
                const list = inDir(prefix);
                if (!list.length) return null;
                if (preferRe) { const hit = list.find((p) => preferRe.test(p)); if (hit) return hit; }
                return list.find((p) => /\.(csv|tsv|zip)$/i.test(p)) || list[0];
            };
            const pickMarvel = (re) => inDir('12-Marvel.Bible/').find((p) => re.test(p)) || null;

            const discoveredText = [
                pickMarvel(/01.*accented|text.*accented/i),
                pickMarvel(/accented/i),
                pickMarvel(/^12-Marvel\.Bible\/01/i),
                pickBest('01_wordlist_unicode/', /accented/i),
                pickBest('01_wordlist_unicode/', /csv|tsv|zip/i),
                paths.find((p) => /accented.*\.(csv|tsv|zip)$/i.test(p))
            ].filter(Boolean);
            if (discoveredText.length) found.text = [...new Set([...discoveredText, ...found.text])];

            const discoveredVers = [
                pickMarvel(/00.*versif|versif/i),
                ...inDir('08_versification/')
            ].filter(Boolean);
            if (discoveredVers.length) found.versification = [...new Set([...discoveredVers, ...found.versification])];

            const discoveredLex = [
                pickMarvel(/09.*lexem|lexem/i),
                pickBest('02_lexemes/', /lex|csv|tsv|zip/i),
                pickBest('09a_LXX_lexicon/', /lex|csv|tsv|zip/i)
            ].filter(Boolean);
            if (discoveredLex.length) found.lexemes = [...new Set([...discoveredLex, ...found.lexemes])];

            const discoveredGloss = [
                pickMarvel(/06.*gloss|gloss/i),
                pickBest('06_English_gloss/', /gloss|csv|tsv|zip/i)
            ].filter(Boolean);
            if (discoveredGloss.length) found.gloss = [...new Set([...discoveredGloss, ...found.gloss])];

            found.fallbackVersification = [...new Set([...inDir('08_versification/'), ...inDir('12-Marvel.Bible/').filter((p) => /versif/i.test(p))])];
            found.morph = pickBest('03a_morphology_with_JTauber_patches/', /morph|patch|csv|zip/i) || pickMarvel(/morph/i);
            found.morphDesc = pickBest('03b_descriptions_on_morphology_codes/', /desc|morph|csv|txt/i);
            found.strongs = pickBest('07_StrongNumber/', /strong|csv|txt|zip/i) || pickMarvel(/strong/i);
            found.translit = pickBest('04_SBL_transliteration/', /translit|sbl|csv|txt|zip/i) || pickMarvel(/translit/i);
        } catch (e) {}
        return found;
    }

    function assembleBooksMap(textRaw, versRaw, layers) {
        const { lexLayer, glossLayer, morphLayer, strongsLayer, translitLayer } = layers;
        const textLines = textRaw.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const textDelim = detectDelimiter(textLines.slice(0, 15));
        const textStart = looksLikeHeader(parseDelimitedRow(textLines[0] || '', textDelim)) ? 1 : 0;

        const booksMap = {};
        let totalWords = 0;

        const addTuple = (b, c, v, tuple) => {
            if (!booksMap[b]) booksMap[b] = {};
            if (!booksMap[b][c]) booksMap[b][c] = {};
            if (!booksMap[b][c][v]) booksMap[b][c][v] = [];
            booksMap[b][c][v].push(tuple);
            totalWords++;
        };

        const emitPayloadToVerse = (b, c, v, rawPayload, fallbackSeqIdx, fallbackNumId) => {
            const grkTokens = extractGrkTokensFromString(rawPayload);
            if (grkTokens) {
                grkTokens.forEach((gt) => {
                    const ctx = {
                        lexAttr: gt.lexAttr, idAttr: gt.idAttr,
                        numId: gt.numId !== null ? gt.numId : fallbackNumId,
                        greekWord: gt.word, lemma: '', seqIdx: fallbackSeqIdx
                    };
                    const lemma = lookupEnrichment(lexLayer, ctx);
                    ctx.lemma = lemma;
                    const morph = gt.morphAttr || lookupEnrichment(morphLayer, ctx);
                    const gloss =
                        gt.glossAttr ||
                        lookupEnrichment(glossLayer, ctx) ||
                        (gt.lexAttr && lexLayer && lexLayer.extraGloss.get(gt.lexAttr)) ||
                        '';
                    const strongs =
                        gt.strongAttr ||
                        lookupEnrichment(strongsLayer, ctx) ||
                        (gt.lexAttr && lexLayer && lexLayer.extraStrongs.get(gt.lexAttr)) ||
                        '';
                    const translit = lookupEnrichment(translitLayer, ctx);
                    addTuple(b, c, v, [gt.word, lemma, morph, gloss, strongs, translit]);
                });
                return;
            }
            const cleaned = stripHtmlTags(rawPayload);
            if (!cleaned) return;
            const words = cleaned.split(/\s+/).filter(Boolean);
            words.forEach((w) => {
                const seq = words.length === 1 ? fallbackSeqIdx : null;
                const nid = words.length === 1 ? fallbackNumId : null;
                const ctx = { lexAttr: '', idAttr: '', numId: nid, greekWord: w, lemma: '', seqIdx: seq };
                const lemma = lookupEnrichment(lexLayer, ctx);
                ctx.lemma = lemma;
                addTuple(b, c, v, [
                    w, lemma, lookupEnrichment(morphLayer, ctx),
                    lookupEnrichment(glossLayer, ctx), lookupEnrichment(strongsLayer, ctx),
                    lookupEnrichment(translitLayer, ctx)
                ]);
            });
        };

        let inlineRefHits = 0;
        const probeLimit = Math.min(textLines.length, textStart + 40);
        for (let i = textStart; i < probeLimit; i++) {
            if (parseRefFromRow(parseDelimitedRow(textLines[i], textDelim))) inlineRefHits++;
        }

        if (inlineRefHits >= 5) {
            let lastRef = null;
            for (let i = textStart; i < textLines.length; i++) {
                const cols = parseDelimitedRow(textLines[i], textDelim);
                const ref = parseRefFromRow(cols) || lastRef;
                if (ref) lastRef = ref;
                if (!ref) continue;
                const { wid, val } = extractPayloadColumn(cols, true);
                if (val) emitPayloadToVerse(ref.b, ref.c, ref.v, val, i - textStart, wid);
            }
            if (Object.keys(booksMap).length > 0) return { booksMap, tokenCount: totalWords };
        }

        const rowPayloads = [];
        const rowIdToIdx = new Map();
        for (let i = textStart; i < textLines.length; i++) {
            const cols = parseDelimitedRow(textLines[i], textDelim);
            if (!cols.length) continue;
            const { wid, val } = extractPayloadColumn(cols, true);
            if (!val) continue;
            const idx = rowPayloads.length;
            rowPayloads.push({ id: wid !== null ? wid : idx + 1, val });
            if (wid !== null) rowIdToIdx.set(wid, idx);
        }

        const versLines = versRaw.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const versDelim = detectDelimiter(versLines.slice(0, 15));
        const versStart = looksLikeHeader(parseDelimitedRow(versLines[0] || '', versDelim)) ? 1 : 0;
        const versRowCount = versLines.length - versStart;
        const isRowAligned = Math.abs(versRowCount - rowPayloads.length) <= Math.max(8000, rowPayloads.length * 0.35);

        if (isRowAligned) {
            let lastRef = null;
            for (let i = versStart; i < versLines.length; i++) {
                const cols = parseDelimitedRow(versLines[i], versDelim);
                const parsed = parseRefFromRow(cols);
                const ref = parsed || lastRef;
                if (parsed) lastRef = parsed;
                if (!ref) continue;
                const wid = parsed && parsed.wid !== null ? parsed.wid : (/^\d+$/.test(stripWrap(cols[0])) ? parseInt(stripWrap(cols[0]), 10) : null);
                const rIdx = wid !== null && rowIdToIdx.has(wid) ? rowIdToIdx.get(wid) : i - versStart;
                const item = rowPayloads[rIdx];
                if (item) emitPayloadToVerse(ref.b, ref.c, ref.v, item.val, rIdx, item.id);
            }
        } else {
            const parsedRefs = [];
            for (let i = versStart; i < versLines.length; i++) {
                const cols = parseDelimitedRow(versLines[i], versDelim);
                const ref = parseRefFromRow(cols);
                if (!ref) continue;
                const afterNums = [];
                for (let k = ref.refColEnd + 1; k < cols.length; k++) {
                    if (/^\d+$/.test(stripWrap(cols[k]))) afterNums.push(parseInt(stripWrap(cols[k]), 10));
                }
                parsedRefs.push({ ref, afterNums });
            }
            for (let i = 0; i < parsedRefs.length; i++) {
                const cur = parsedRefs[i], next = parsedRefs[i + 1];
                const sId = cur.ref.wid !== null ? cur.ref.wid : (cur.afterNums[0] !== undefined ? cur.afterNums[0] : null);
                let eId = cur.afterNums.length >= 2 && cur.afterNums[1] >= sId ? cur.afterNums[1] : null;
                if (eId === null && next) {
                    const nextStart = next.ref.wid !== null ? next.ref.wid : (next.afterNums[0] !== undefined ? next.afterNums[0] : null);
                    if (nextStart !== null) eId = nextStart - 1;
                }
                if (sId === null) continue;
                const startIdx = rowIdToIdx.has(sId) ? rowIdToIdx.get(sId) : sId - 1;
                const endIdx = eId !== null ? (rowIdToIdx.has(eId) ? rowIdToIdx.get(eId) : eId - 1) : startIdx;
                for (let tIdx = Math.max(0, startIdx); tIdx <= Math.min(rowPayloads.length - 1, endIdx); tIdx++) {
                    const item = rowPayloads[tIdx];
                    if (item) emitPayloadToVerse(cur.ref.b, cur.ref.c, cur.ref.v, item.val, tIdx, item.id);
                }
            }
        }
        return { booksMap, tokenCount: totalWords };
    }

    async function syncLxxFromGitHub(onProgress) {
        if (activeSyncPromise) return activeSyncPromise;
        const report = (pct, msg) => { if (typeof onProgress === 'function') onProgress(pct, msg); };

        activeSyncPromise = (async () => {
            try {
                lastSyncDiagnostic = '';
                report(6, 'Scanning eliranwong/LXX-Rahlfs-1935 on GitHub...');
                const files = await discoverRepoFiles();

                report(16, 'Downloading accented Greek text & versification...');
                const [versRaw, textRaw] = await Promise.all([
                    fetchRepoTextFile(files.versification),
                    fetchRepoTextFile(files.text)
                ]);

                report(38, 'Downloading lexemes & English glosses...');
                const [lexRaw, glossRaw] = await Promise.all([
                    fetchRepoTextFile(files.lexemes).catch(() => ''),
                    fetchRepoTextFile(files.gloss).catch(() => '')
                ]);

                report(56, 'Downloading morphology descriptions, Strong’s & transliteration...');
                const [morphRaw, morphDescRaw, strongsRaw, translitRaw] = await Promise.all([
                    files.morph ? fetchRepoTextFile(files.morph).catch(() => '') : Promise.resolve(''),
                    files.morphDesc ? fetchRepoTextFile(files.morphDesc).catch(() => '') : Promise.resolve(''),
                    files.strongs ? fetchRepoTextFile(files.strongs).catch(() => '') : Promise.resolve(''),
                    files.translit ? fetchRepoTextFile(files.translit).catch(() => '') : Promise.resolve('')
                ]);

                report(70, 'Extracting clean Greek text, lemmas, morphology & glosses...');
                const loadedMorphDesc = {};
                if (morphDescRaw) {
                    const mdLines = morphDescRaw.replace(/^\uFEFF/, '').split(/\r?\n/);
                    const mdDelim = detectDelimiter(mdLines.slice(0, 10));
                    mdLines.forEach((ln) => {
                        const cols = parseDelimitedRow(ln.trim(), mdDelim);
                        if (cols.length >= 2 && cols[0] && cols[1] && !looksLikeHeader(cols)) {
                            loadedMorphDesc[cols[0].trim()] = cols.slice(1).join(' · ').trim();
                        }
                    });
                }
                morphDescMap = loadedMorphDesc;

                const layers = {
                    lexLayer: parseEnrichmentLayer(lexRaw, 'lex'),
                    glossLayer: parseEnrichmentLayer(glossRaw, 'gloss'),
                    morphLayer: parseEnrichmentLayer(morphRaw, 'morph'),
                    strongsLayer: parseEnrichmentLayer(strongsRaw, 'strongs'),
                    translitLayer: parseEnrichmentLayer(translitRaw, 'translit')
                };

                let result = assembleBooksMap(textRaw, versRaw, layers);
                let bookNums = Object.keys(result.booksMap).map((k) => parseInt(k, 10)).filter((n) => n >= 1 && n <= 39);

                if (bookNums.length === 0 && files.fallbackVersification.length > 0) {
                    for (let i = 0; i < files.fallbackVersification.length; i++) {
                        try {
                            const fbVersRaw = await fetchRepoTextFile(files.fallbackVersification[i]);
                            result = assembleBooksMap(textRaw, fbVersRaw, layers);
                            bookNums = Object.keys(result.booksMap).map((k) => parseInt(k, 10)).filter((n) => n >= 1 && n <= 39);
                            if (bookNums.length > 0) break;
                        } catch (e) {}
                    }
                }

                if (bookNums.length === 0) throw new Error('Could not recognize CSV columns in repository');

                report(86, `Saving ${bookNums.length} Septuagint books to offline cache...`);
                for (let i = 0; i < bookNums.length; i++) {
                    const bNum = bookNums[i];
                    await idbPut(IDB_STORE, bNum, result.booksMap[bNum]);
                    bookMemCache.set(bNum, result.booksMap[bNum]);
                }

                const meta = { ready: true, bookCount: bookNums.length, tokenCount: result.tokenCount, syncedAt: Date.now() };
                await idbPut(IDB_META_STORE, 'morphDesc', loadedMorphDesc);
                await idbPut(IDB_META_STORE, 'status', meta);

                lxxReady = true;
                report(100, `Cached ${bookNums.length} LXX books (${result.tokenCount.toLocaleString()} Greek words) offline!`);
                return meta;
            } finally {
                activeSyncPromise = null;
            }
        })();

        return activeSyncPromise;
    }

    // --- 7. NON-DESTRUCTIVE BIDIRECTIONAL CROSS-HIGHLIGHTING ENGINE ---
    const supportsCssHighlights = typeof CSS !== 'undefined' && Boolean(CSS.highlights) && typeof Highlight !== 'undefined';

    function getCandidateTermsForGreekWord(tuple) {
        const [word, lemma, morph, gloss] = tuple;
        const terms = new Set();
        const addPhrase = (phrase) => {
            String(phrase || '')
                .replace(/\([^)]*\)/g, ' ')
                .split(/[,;/|]+/)
                .forEach((part) => {
                    const clean = part.trim().toLowerCase().replace(/^to\s+/, '');
                    if (!clean) return;
                    clean.split(/\s+/).forEach((tok) => {
                        const w = tok.replace(/[^a-z']/g, '');
                        if (!w) return;
                        terms.add(w);
                        const st = stemEnglish(w);
                        if (st) terms.add(st);
                    });
                });
        };

        if (gloss) addPhrase(gloss);

        const normLemma = normalizeGreek(lemma);
        const normWord = normalizeGreek(word);
        if (normLemma && GREEK_SYNONYM_MAP[normLemma]) {
            GREEK_SYNONYM_MAP[normLemma].forEach((t) => { terms.add(t); terms.add(stemEnglish(t)); });
        }
        if (normWord && GREEK_SYNONYM_MAP[normWord]) {
            GREEK_SYNONYM_MAP[normWord].forEach((t) => { terms.add(t); terms.add(stemEnglish(t)); });
        }

        // Definite article morphological cue
        const upperM = String(morph || '').toUpperCase();
        if (/^RA\b|^T\b/.test(upperM)) {
            terms.add('the');
        }
        return terms;
    }

    function getEffectiveGloss(tuple) {
        const [word, lemma, morph, gloss] = tuple;
        if (gloss) return gloss;
        const normL = normalizeGreek(lemma);
        const normW = normalizeGreek(word);
        if (normL && GREEK_SYNONYM_MAP[normL]) return GREEK_SYNONYM_MAP[normL][0];
        if (normW && GREEK_SYNONYM_MAP[normW]) return GREEK_SYNONYM_MAP[normW][0];
        if (/^RA\b|^T\b/i.test(morph || '')) return 'the';
        return '';
    }

    function getEnglishTokensForVerse(engBook, engChap, engVerse) {
        const ed = getEditor();
        if (!ed) return [];
        const blocks = ed.querySelectorAll(
            `div[data-book-num="${engBook}"][data-chapter-num="${engChap}"][data-verse-num="${engVerse}"]:not(.lex-chapter-banner):not(.lex-thought-spacer)`
        );
        if (!blocks.length) return [];

        const tokens = [];
        blocks.forEach((blk) => {
            const tw = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = tw.nextNode())) {
                if (node.parentElement && node.parentElement.closest('.ot-in-nt-inline-badge, sup, .verse-num')) continue;
                const val = node.nodeValue || '';
                const re = /[A-Za-z][A-Za-z'’-]*/g;
                let m;
                while ((m = re.exec(val)) !== null) {
                    const raw = m[0];
                    const lower = raw.toLowerCase().replace(/’/g, "'");
                    tokens.push({
                        raw,
                        lower,
                        stem: stemEnglish(lower),
                        node,
                        start: m.index,
                        end: m.index + raw.length,
                        idx: tokens.length
                    });
                }
            }
        });
        return tokens;
    }

    function scoreGreekToEnglishMatch(grkTuple, grkIdx, grkTotal, enTok, enTotal) {
        const terms = getCandidateTermsForGreekWord(grkTuple);
        if (!terms.size) return 0;

        let baseScore = 0;
        if (terms.has(enTok.lower)) {
            baseScore = EN_STOPWORDS.has(enTok.lower) ? 1.6 : 4.2;
        } else if (enTok.stem && terms.has(enTok.stem)) {
            baseScore = EN_STOPWORDS.has(enTok.lower) ? 1.3 : 3.5;
        } else if (enTok.stem.length >= 4) {
            for (const t of terms) {
                if (t.length >= 4 && (enTok.stem.startsWith(t) || t.startsWith(enTok.stem))) {
                    baseScore = 2.4;
                    break;
                }
            }
        }
        if (baseScore === 0) return 0;

        // Position-proximity tie-breaker so duplicate words (like two "the" or "and") pick the right occurrence
        const grkPos = grkTotal > 1 ? grkIdx / (grkTotal - 1) : 0.5;
        const enPos = enTotal > 1 ? enTok.idx / (enTotal - 1) : 0.5;
        const proximityBonus = Math.max(0, 1.15 - Math.abs(grkPos - enPos) * 1.4);
        return baseScore + proximityBonus;
    }

    function findMatchingEnglishTokens(lxxBook, lxxChap, lxxVerse, grkTuples, grkIdx) {
        const mapped = mapLxxRefToEnglish(lxxBook, lxxChap, lxxVerse);
        const enTokens = getEnglishTokensForVerse(mapped.b, mapped.c, mapped.v);
        if (!enTokens.length || !grkTuples || !grkTuples[grkIdx]) return [];

        const tuple = grkTuples[grkIdx];
        const isArticle = /^RA\b|^T\b/i.test(tuple[2] || '') || normalizeGreek(tuple[1]) === 'ο';

        // Smart article alignment: anchor Greek "the" directly before its governed noun's English match
        if (isArticle && grkIdx + 1 < grkTuples.length) {
            const nextMatches = findMatchingEnglishTokens(lxxBook, lxxChap, lxxVerse, grkTuples, grkIdx + 1);
            if (nextMatches.length > 0) {
                const headIdx = nextMatches[0].idx;
                if (headIdx > 0 && enTokens[headIdx - 1].lower === 'the') {
                    return [enTokens[headIdx - 1]];
                }
                if (headIdx > 1 && enTokens[headIdx - 2].lower === 'the') {
                    return [enTokens[headIdx - 2]];
                }
                // Greek often uses articles where English omits "the" (e.g., "ὁ θεὸς" -> "God")
                return [];
            }
        }

        const scored = [];
        for (let i = 0; i < enTokens.length; i++) {
            const s = scoreGreekToEnglishMatch(tuple, grkIdx, grkTuples.length, enTokens[i], enTokens.length);
            if (s > 0) scored.push({ tok: enTokens[i], score: s });
        }
        if (!scored.length) return [];

        scored.sort((a, b) => b.score - a.score);
        const best = scored[0];
        // Return the single best match (plus a tied adjacent word for 2-word idioms if very close)
        const picks = [best.tok];
        if (!EN_STOPWORDS.has(best.tok.lower) && scored.length > 1) {
            const second = scored[1];
            if (second.score >= best.score - 0.15 && Math.abs(second.tok.idx - best.tok.idx) <= 2) {
                picks.push(second.tok);
            }
        }
        return picks;
    }

    function setEditorRangesHighlight(kind, ranges) {
        const hlName = kind === 'pin' ? 'lf-lxx-en-pin' : 'lf-lxx-en-hover';
        if (supportsCssHighlights) {
            if (!ranges || !ranges.length) {
                CSS.highlights.delete(hlName);
            } else {
                try {
                    CSS.highlights.set(hlName, new Highlight(...ranges));
                } catch (e) {}
            }
            return;
        }
        // Fallback non-DOM overlay boxes if browser lacks CSS.highlights
        const layerId = kind === 'pin' ? 'lfLxxFallbackPinLayer' : 'lfLxxFallbackHoverLayer';
        let layer = document.getElementById(layerId);
        if (!ranges || !ranges.length) {
            if (layer) layer.innerHTML = '';
            return;
        }
        if (!layer) {
            layer = document.createElement('div');
            layer.id = layerId;
            layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99900;';
            document.body.appendChild(layer);
        }
        layer.innerHTML = '';
        const bg = kind === 'pin' ? 'rgba(20,184,166,0.28)' : 'rgba(251,191,36,0.38)';
        ranges.forEach((r) => {
            Array.from(r.getClientRects()).forEach((rect) => {
                const box = document.createElement('div');
                box.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;background:${bg};border-radius:3px;`;
                layer.appendChild(box);
            });
        });
    }

    function tokensToRanges(enTokens) {
        const ranges = [];
        enTokens.forEach((tok) => {
            if (!tok || !tok.node || !tok.node.isConnected) return;
            try {
                const r = document.createRange();
                r.setStart(tok.node, tok.start);
                r.setEnd(tok.node, tok.end);
                ranges.push(r);
            } catch (e) {}
        });
        return ranges;
    }

    function clearDrawerXrefClasses(cls) {
        const body = document.getElementById('lfLxxDrawerBody');
        if (!body) return;
        body.querySelectorAll(`.${cls}`).forEach((el) => el.classList.remove(cls));
    }

    function clearAllCrossHighlights() {
        setEditorRangesHighlight('hover', []);
        setEditorRangesHighlight('pin', []);
        clearDrawerXrefClasses('xref-hover');
        clearDrawerXrefClasses('selected');
        clearDrawerXrefClasses('lemma-match');
    }

    function applyGreekWordCrossHighlight({ lxxBook, lxxChap, lxxVerse, grkTuples, grkIdx, wordEl, mode }) {
        if (!drawerState.crossHighlight) {
            if (mode === 'hover') setEditorRangesHighlight('hover', []);
            return [];
        }
        const matchedEn = findMatchingEnglishTokens(lxxBook, lxxChap, lxxVerse, grkTuples, grkIdx);
        setEditorRangesHighlight(mode, tokensToRanges(matchedEn));

        // Highlight repeated occurrences of the same Greek lemma within the same verse
        if (wordEl && wordEl.parentElement) {
            const cls = mode === 'pin' ? 'lemma-match' : 'xref-hover';
            if (mode === 'pin') clearDrawerXrefClasses('lemma-match');
            else clearDrawerXrefClasses('xref-hover');

            const normL = normalizeGreek(grkTuples[grkIdx][1] || grkTuples[grkIdx][0]);
            if (normL.length >= 2) {
                wordEl.parentElement.querySelectorAll('.lf-lxx-word').forEach((sib) => {
                    if (sib === wordEl) return;
                    if (sib.dataset.normLemma === normL) sib.classList.add(cls);
                });
            }
            if (mode === 'hover') wordEl.classList.add('xref-hover');
        }
        return matchedEn;
    }

    // Reverse direction: Hovering English word in #editor highlights Greek word(s) in LXX drawer
    let editorHoverRaf = 0;
    let lastHoverSig = '';

    function handleEditorEnglishHover(clientX, clientY, isPinClick) {
        const drawer = document.getElementById('lfLxxDrawer');
        if (!drawer || !drawer.classList.contains('open') || !drawerState.crossHighlight || !lxxReady) return;

        const ed = getEditor();
        if (!ed) return;

        let caretRange = null;
        if (document.caretRangeFromPoint) {
            caretRange = document.caretRangeFromPoint(clientX, clientY);
        } else if (document.caretPositionFromPoint) {
            const pos = document.caretPositionFromPoint(clientX, clientY);
            if (pos && pos.offsetNode) {
                caretRange = document.createRange();
                caretRange.setStart(pos.offsetNode, pos.offset);
            }
        }
        if (!caretRange || !caretRange.startContainer || caretRange.startContainer.nodeType !== 3) {
            if (!isPinClick && lastHoverSig) {
                lastHoverSig = '';
                setEditorRangesHighlight('hover', []);
                clearDrawerXrefClasses('xref-hover');
            }
            return;
        }

        const textNode = caretRange.startContainer;
        if (!ed.contains(textNode) || (textNode.parentElement && textNode.parentElement.closest('.ot-in-nt-inline-badge'))) return;

        let blk = textNode.parentElement;
        while (blk && blk.parentElement !== ed) blk = blk.parentElement;
        if (!blk || !blk.dataset.bookNum || !blk.dataset.chapterNum || !blk.dataset.verseNum) return;

        const engB = parseInt(blk.dataset.bookNum, 10);
        const engC = parseInt(blk.dataset.chapterNum, 10);
        const engV = parseInt(blk.dataset.verseNum, 10);
        const mapped = mapEnglishRefToLxx(engB, engC, engV);

        // Only cross-highlight when the drawer is showing the matching OT book & chapter
        if (mapped.b !== drawerState.bookNum || mapped.c !== drawerState.chapter) return;

        const str = textNode.nodeValue || '';
        const off = caretRange.startOffset;
        let s = off, e = off;
        while (s > 0 && /[A-Za-z'’-]/.test(str[s - 1])) s--;
        while (e < str.length && /[A-Za-z'’-]/.test(str[e])) e++;
        const rawWord = str.slice(s, e);
        if (!rawWord || !/[A-Za-z]/.test(rawWord)) {
            if (!isPinClick && lastHoverSig) {
                lastHoverSig = '';
                setEditorRangesHighlight('hover', []);
                clearDrawerXrefClasses('xref-hover');
            }
            return;
        }

        const sig = `${engB}_${engC}_${engV}_${s}_${rawWord}`;
        if (!isPinClick && sig === lastHoverSig) return;
        lastHoverSig = sig;

        const enTokens = getEnglishTokensForVerse(engB, engC, engV);
        const hoveredTok = enTokens.find((t) => t.node === textNode && t.start === s);
        if (!hoveredTok) return;

        const bookData = bookMemCache.get(drawerState.bookNum);
        const chapData = bookData && bookData[drawerState.chapter];
        const grkTuples = chapData && chapData[mapped.v];
        if (!grkTuples || !grkTuples.length) return;

        // Score every Greek word in that verse against this English word
        let matchedGrkIndices = [];
        if (hoveredTok.lower === 'the' && hoveredTok.idx + 1 < enTokens.length) {
            // Find the Greek noun matching the next English word, then highlight its preceding Greek article
            const nextEn = enTokens[hoveredTok.idx + 1];
            let bestNounIdx = -1, bestNounScore = 0;
            grkTuples.forEach((gt, gi) => {
                const sc = scoreGreekToEnglishMatch(gt, gi, grkTuples.length, nextEn, enTokens.length);
                if (sc > bestNounScore) { bestNounScore = sc; bestNounIdx = gi; }
            });
            if (bestNounIdx > 0 && /^RA\b|^T\b/i.test(grkTuples[bestNounIdx - 1][2] || '')) {
                matchedGrkIndices.push(bestNounIdx - 1);
            }
        }

        if (!matchedGrkIndices.length) {
            const scored = [];
            grkTuples.forEach((gt, gi) => {
                const sc = scoreGreekToEnglishMatch(gt, gi, grkTuples.length, hoveredTok, enTokens.length);
                if (sc > 0) scored.push({ gi, sc });
            });
            scored.sort((a, b) => b.sc - a.sc);
            if (scored.length) {
                matchedGrkIndices.push(scored[0].gi);
                if (scored.length > 1 && scored[1].sc >= scored[0].sc - 0.25 && !EN_STOPWORDS.has(hoveredTok.lower)) {
                    matchedGrkIndices.push(scored[1].gi);
                }
            }
        }

        const mode = isPinClick ? 'pin' : 'hover';
        setEditorRangesHighlight(mode, tokensToRanges([hoveredTok]));

        const body = document.getElementById('lfLxxDrawerBody');
        if (!body) return;
        const cls = isPinClick ? 'selected' : 'xref-hover';
        clearDrawerXrefClasses(cls);

        const verseRow = body.querySelector(`.lf-lxx-verse-row[data-lxx-verse="${mapped.v}"]`);
        if (!verseRow) return;

        const wordEls = verseRow.querySelectorAll('.lf-lxx-word');
        let firstMatchedEl = null;
        matchedGrkIndices.forEach((gi) => {
            if (wordEls[gi]) {
                wordEls[gi].classList.add(cls);
                if (!firstMatchedEl) firstMatchedEl = wordEls[gi];
            }
        });

        if (isPinClick && firstMatchedEl && matchedGrkIndices.length) {
            const inspector = document.getElementById('lfLxxInspector');
            showWordTooltip(grkTuples[matchedGrkIndices[0]], firstMatchedEl, inspector, [hoveredTok]);
            // Gently scroll LXX drawer (never #editor) if the matched verse is out of drawer view
            const dr = body.getBoundingClientRect();
            const vr = verseRow.getBoundingClientRect();
            if (vr.top < dr.top || vr.bottom > dr.bottom) {
                verseRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
        }
    }

    function bindEditorCrossHighlightListeners() {
        if (window.__lfLxxEditorCrossHlBound) return;
        window.__lfLxxEditorCrossHlBound = true;

        document.addEventListener('mousemove', (e) => {
            const drawer = document.getElementById('lfLxxDrawer');
            if (!drawer || !drawer.classList.contains('open') || !drawerState.crossHighlight) return;
            const ed = getEditor();
            if (!ed || !ed.contains(e.target)) {
                if (lastHoverSig && !e.target.closest('#lfLxxDrawer')) {
                    lastHoverSig = '';
                    setEditorRangesHighlight('hover', []);
                    clearDrawerXrefClasses('xref-hover');
                }
                return;
            }
            const x = e.clientX, y = e.clientY;
            if (editorHoverRaf) return;
            editorHoverRaf = requestAnimationFrame(() => {
                editorHoverRaf = 0;
                handleEditorEnglishHover(x, y, false);
            });
        }, { passive: true });

        document.addEventListener('click', (e) => {
            const drawer = document.getElementById('lfLxxDrawer');
            if (!drawer || !drawer.classList.contains('open') || !drawerState.crossHighlight) return;
            const ed = getEditor();
            if (ed && ed.contains(e.target)) {
                handleEditorEnglishHover(e.clientX, e.clientY, true);
            }
        }, true);
    }

    // --- 8. STYLES, RESIZE HANDLE & SPLIT-SCREEN LAYOUT ---
    function getSavedDrawerWidth() {
        try {
            const w = parseInt(localStorage.getItem(WIDTH_STORE_KEY), 10);
            if (w && w >= 340 && w <= window.innerWidth * 0.78) return w;
        } catch (e) {}
        return Math.min(480, Math.round(window.innerWidth * 0.42));
    }

    function applyDrawerWidth(widthPx, persist) {
        const minW = 340;
        const maxW = Math.max(480, Math.round(window.innerWidth * 0.72));
        const clamped = Math.max(minW, Math.min(maxW, Math.round(widthPx)));
        document.documentElement.style.setProperty('--lf-lxx-drawer-w', `${clamped}px`);
        const drawer = document.getElementById('lfLxxDrawer');
        if (drawer) drawer.style.width = `${clamped}px`;
        const snapBtn = document.getElementById('lfLxxHalfSnapBtn');
        if (snapBtn) {
            const isHalf = Math.abs(clamped - window.innerWidth * 0.5) < 40;
            snapBtn.classList.toggle('active', isHalf);
            snapBtn.textContent = isHalf ? '◧ Compact' : '◧ 50%';
        }
        if (persist) {
            try { localStorage.setItem(WIDTH_STORE_KEY, String(clamped)); } catch (e) {}
        }
    }

    function setSplitLayoutActive(isOpen) {
        document.body.classList.toggle('lf-lxx-split-open', Boolean(isOpen));
        setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 60);
    }

    function ensureLxxStyles() {
        if (document.getElementById('lfLxxStudioStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfLxxStudioStyles';
        st.textContent = `
            ::highlight(lf-lxx-en-hover) {
                background-color: rgba(251, 191, 36, 0.45);
                color: inherit;
            }
            ::highlight(lf-lxx-en-pin) {
                background-color: rgba(20, 184, 166, 0.34);
                color: inherit;
            }
            @media (min-width: 860px) {
                body.lf-lxx-split-open main {
                    width: calc(100% - var(--lf-lxx-drawer-w, 460px) - 18px) !important;
                    max-width: calc(100vw - var(--lf-lxx-drawer-w, 460px) - 18px) !important;
                    box-sizing: border-box !important;
                    transition: width 0.12s ease, max-width 0.12s ease;
                }
                body.lf-lxx-resizing main,
                body.lf-lxx-resizing #lfLxxDrawer {
                    transition: none !important;
                    user-select: none !important;
                }
            }
            #lfLxxOpenBtn {
                display: inline-flex; align-items: center; gap: 5px;
                padding: 4px 10px; border-radius: 9999px;
                font-size: 11.5px; font-weight: 700; color: #0f766e;
                background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%);
                border: 1px solid #99f6e4; cursor: pointer;
                transition: all 0.15s ease; white-space: nowrap;
                box-shadow: 0 1px 2px rgba(15,118,110,0.08);
            }
            #lfLxxOpenBtn:hover {
                background: linear-gradient(135deg, #ccfbf1 0%, #99f6e4 100%);
                transform: translateY(-0.5px);
                box-shadow: 0 2px 6px rgba(15,118,110,0.16);
            }
            #lfLxxDrawer {
                position: fixed; top: 66px; right: 10px; bottom: 10px;
                width: var(--lf-lxx-drawer-w, 460px); max-width: 94vw; z-index: 99920;
                background: #ffffff; border: 1.5px solid #99f6e4; border-radius: 16px;
                box-shadow: 0 20px 56px rgba(15, 23, 42, 0.22);
                display: none; flex-direction: column; overflow: hidden;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #lfLxxDrawer.open { display: flex; }
            .lf-lxx-resize-handle {
                position: absolute; top: 0; bottom: 0; left: 0; width: 11px;
                cursor: ew-resize; z-index: 40;
                display: flex; align-items: center; justify-content: center;
                background: transparent; transition: background 0.14s ease;
            }
            .lf-lxx-resize-handle:hover,
            body.lf-lxx-resizing .lf-lxx-resize-handle {
                background: rgba(20, 184, 166, 0.14);
            }
            .lf-lxx-resize-grip {
                width: 4px; height: 46px; border-radius: 999px;
                background: #99f6e4; transition: background 0.14s ease, height 0.14s ease;
            }
            .lf-lxx-resize-handle:hover .lf-lxx-resize-grip,
            body.lf-lxx-resizing .lf-lxx-resize-grip {
                background: #0d9488; height: 64px;
            }
            .lf-lxx-head {
                display: flex; align-items: center; justify-content: space-between; gap: 8px;
                padding: 11px 14px 11px 18px; background: linear-gradient(135deg, #f0fdfa 0%, #ffffff 100%);
                border-bottom: 1px solid #e2e8f0;
            }
            .lf-lxx-controls {
                display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
                padding: 8px 14px 8px 18px; background: #f8fafc; border-bottom: 1px solid #e2e8f0;
            }
            .lf-lxx-select {
                border: 1px solid #cbd5e1; border-radius: 7px; padding: 4px 8px;
                font-size: 12px; font-weight: 600; color: #0f172a; background: #ffffff;
            }
            .lf-lxx-btn {
                border: 1px solid #cbd5e1; background: #ffffff; color: #334155;
                font-size: 11.5px; font-weight: 600; border-radius: 7px; padding: 4px 9px; cursor: pointer;
                transition: all 0.12s ease;
            }
            .lf-lxx-btn:hover { background: #f1f5f9; }
            .lf-lxx-btn.teal { background: #0f766e; color: #ffffff; border-color: #0f766e; }
            .lf-lxx-btn.teal:hover { background: #115e59; }
            .lf-lxx-btn.active { background: #ccfbf1; color: #0f766e; border-color: #5eead4; }
            .lf-lxx-body { flex: 1; overflow-y: auto; padding: 14px 16px 24px 20px; }
            .lf-lxx-verse-row { padding: 8px 6px; border-bottom: 1px solid #f1f5f9; line-height: 1.9; }
            .lf-lxx-vnum {
                display: inline-block; min-width: 24px; font-size: 10.5px; font-weight: 800;
                color: #0f766e; background: #f0fdfa; border: 1px solid #99f6e4;
                border-radius: 5px; text-align: center; padding: 0 4px;
                margin-right: 7px; vertical-align: middle; line-height: 1.6;
            }
            .lf-lxx-word {
                display: inline-flex; flex-direction: column; align-items: center;
                padding: 2px 5px; margin: 2px 2px; border-radius: 6px; cursor: pointer;
                vertical-align: top; transition: background 0.1s ease, box-shadow 0.1s ease;
            }
            .lf-lxx-word:hover { background: #fef3c7; }
            .lf-lxx-word.xref-hover {
                background: #fef3c7 !important;
                box-shadow: 0 0 0 1.5px #f59e0b;
            }
            .lf-lxx-word.xref-hover .lf-lxx-gloss-inline { color: #92400e; font-weight: 700; }
            .lf-lxx-word.selected {
                background: #ccfbf1 !important;
                box-shadow: 0 0 0 1.5px #0d9488;
            }
            .lf-lxx-word.selected .lf-lxx-gloss-inline { color: #115e59; font-weight: 700; }
            .lf-lxx-word.lemma-match {
                background: #e0f2fe;
                box-shadow: 0 0 0 1px #7dd3fc;
            }
            .lf-lxx-grk { font-family: "SBL Greek", "Gentium Plus", "Times New Roman", Georgia, serif; font-size: 17.5px; color: #0f172a; line-height: 1.35; }
            .lf-lxx-gloss-inline { font-size: 10.5px; color: #475569; line-height: 1.25; max-width: 112px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .lf-lxx-morph-inline { font-size: 9px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #0f766e; line-height: 1.15; }
            .lf-lxx-inspector { border-top: 1.5px solid #99f6e4; background: #f0fdfa; padding: 11px 16px 11px 20px; font-size: 12.5px; color: #0f172a; display: none; }
            .lf-lxx-inspector.open { display: block; }
            .lf-lxx-credit-bar {
                padding: 7px 14px 7px 18px; background: #f8fafc; border-top: 1px solid #e2e8f0;
                font-size: 10.5px; color: #64748b; display: flex; align-items: center; justify-content: space-between; gap: 6px;
            }
            .lf-lxx-credit-bar a { color: #0f766e; font-weight: 600; text-decoration: none; }
            .lf-lxx-credit-bar a:hover { text-decoration: underline; }
            .lf-lxx-inline-box { margin-top: 10px; padding: 10px 12px; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 9px; }
            .lf-lxx-inline-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; margin-bottom: 6px; }
            .lf-lxx-progress-track { width: 100%; height: 7px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin: 8px 0 4px; }
            .lf-lxx-progress-fill { height: 100%; background: linear-gradient(90deg, #0d9488, #4f46e5); width: 0%; transition: width 0.2s ease; }
            #lfLxxFloatTip {
                position: fixed; z-index: 100020; max-width: 320px;
                background: #0f172a; color: #f8fafc; border-radius: 10px; padding: 10px 13px;
                box-shadow: 0 12px 32px rgba(15,23,42,0.35); font-size: 12px; line-height: 1.45;
                display: none; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #lfLxxFloatTip.open { display: block; }
            #lfLxxKudosCard {
                margin-top: 12px; padding: 13px 15px; border-radius: 12px;
                border: 1.5px solid rgba(15, 118, 110, 0.32);
                background: linear-gradient(135deg, rgba(240, 253, 250, 0.92) 0%, rgba(238, 242, 255, 0.85) 100%);
                color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; text-align: left;
            }
            #lfLxxKudosCard a { color: #0f766e; font-weight: 600; text-decoration: underline; }
        `;
        document.head.appendChild(st);
    }

    function showWordTooltip(wordTuple, anchorEl, targetInspectorEl, matchedEnTokens) {
        const [w, l, m, g, s, t] = wordTuple;
        const parsedMorph = decodeMorphology(m);
        const effGloss = g || getEffectiveGloss(wordTuple);
        const matchedText = matchedEnTokens && matchedEnTokens.length
            ? matchedEnTokens.map((x) => `“${x.raw}”`).join(', ')
            : '';

        const html = `
            <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:4px;">
                <div style="display:flex;align-items:baseline;gap:8px;">
                    <span style="font-family:'SBL Greek','Gentium Plus',Georgia,serif;font-size:19px;font-weight:700;">${escapeHtml(w)}</span>
                    ${matchedText ? `<span style="font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;background:#fef3c7;color:#92400e;border:1px solid #fcd34d;">BSB: ${escapeHtml(matchedText)}</span>` : ''}
                </div>
                ${s ? `<span style="font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:4px;background:rgba(20,184,166,0.2);color:#5eead4;">Strong’s ${escapeHtml(s)}</span>` : ''}
            </div>
            ${l ? `<div><strong>Lemma:</strong> <span style="font-family:'SBL Greek',Georgia,serif;font-size:14.5px;">${escapeHtml(l)}</span>${t ? ` <span style="opacity:0.75;">(${escapeHtml(t)})</span>` : ''}</div>` : ''}
            ${effGloss ? `<div><strong>Gloss:</strong> ${escapeHtml(effGloss)}</div>` : ''}
            ${m ? `<div><strong>Morphology:</strong> <code style="font-size:11px;opacity:0.9;">${escapeHtml(m)}</code>${parsedMorph && parsedMorph !== m ? ` — ${escapeHtml(parsedMorph)}` : ''}</div>` : ''}
        `;

        if (targetInspectorEl) {
            targetInspectorEl.innerHTML = html.replace(/color:#5eead4/g, 'color:#0f766e');
            targetInspectorEl.classList.add('open');
            return;
        }

        let tip = document.getElementById('lfLxxFloatTip');
        if (!tip) {
            tip = document.createElement('div');
            tip.id = 'lfLxxFloatTip';
            document.body.appendChild(tip);
            document.addEventListener('click', (e) => {
                if (!e.target.closest('#lfLxxFloatTip, .lf-lxx-word')) tip.classList.remove('open');
            });
        }
        tip.innerHTML = html;
        tip.classList.add('open');
        const r = anchorEl.getBoundingClientRect();
        tip.style.top = `${Math.max(12, Math.min(window.innerHeight - tip.offsetHeight - 12, r.bottom + 8))}px`;
        tip.style.left = `${Math.max(12, Math.min(window.innerWidth - tip.offsetWidth - 12, r.left))}px`;
    }

    function renderTaggedWordsInto(container, wordTuples, { interlinear = false, inspectorEl = null, lxxBook = null, lxxChap = null, lxxVerse = null } = {}) {
        container.innerHTML = '';
        wordTuples.forEach((rawTuple, idx) => {
            let tuple = rawTuple;
            if (tuple[0] && tuple[0].includes('<grk')) {
                const parsed = extractGrkTokensFromString(tuple[0]);
                if (parsed && parsed[0]) {
                    tuple = [parsed[0].word, tuple[1], parsed[0].morphAttr || tuple[2], tuple[3], tuple[4], tuple[5]];
                }
            }
            const [w, l, m, g] = tuple;
            const effGloss = g || getEffectiveGloss(tuple);
            const span = document.createElement('span');
            span.className = 'lf-lxx-word';
            span.dataset.normLemma = normalizeGreek(l || w);
            span.title = [l, effGloss, m].filter(Boolean).join(' · ') || 'Click for parsing';
            span.innerHTML = `
                <span class="lf-lxx-grk">${escapeHtml(w)}</span>
                ${interlinear && effGloss ? `<span class="lf-lxx-gloss-inline">${escapeHtml(effGloss)}</span>` : ''}
                ${interlinear && m ? `<span class="lf-lxx-morph-inline">${escapeHtml(m)}</span>` : ''}
            `;

            if (lxxBook && lxxChap && lxxVerse) {
                span.onmouseenter = () => {
                    applyGreekWordCrossHighlight({
                        lxxBook, lxxChap, lxxVerse,
                        grkTuples: wordTuples, grkIdx: idx,
                        wordEl: span, mode: 'hover'
                    });
                };
                span.onmouseleave = () => {
                    setEditorRangesHighlight('hover', []);
                    clearDrawerXrefClasses('xref-hover');
                };
            }

            span.onclick = (e) => {
                e.stopPropagation();
                const root = document.getElementById('lfLxxDrawerBody') || container;
                root.querySelectorAll('.lf-lxx-word.selected').forEach((el) => el.classList.remove('selected'));
                span.classList.add('selected');
                let matchedEn = [];
                if (lxxBook && lxxChap && lxxVerse) {
                    matchedEn = applyGreekWordCrossHighlight({
                        lxxBook, lxxChap, lxxVerse,
                        grkTuples: wordTuples, grkIdx: idx,
                        wordEl: span, mode: 'pin'
                    });
                }
                showWordTooltip(tuple, span, inspectorEl, matchedEn);
            };
            container.appendChild(span);
        });
    }

    // --- 9. SIDE-BY-SIDE RESIZABLE TAGGED LXX DRAWER ---
    let drawerState = { bookNum: 1, chapter: 1, interlinear: true, crossHighlight: true };

    function detectEditorOtChapter() {
        const ed = getEditor();
        if (!ed) return null;
        const mainEl = document.querySelector('main');
        const topY = mainEl ? mainEl.getBoundingClientRect().top + 110 : 140;
        const children = ed.children;
        let lo = 0, hi = children.length - 1;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (children[mid].getBoundingClientRect().bottom <= topY) lo = mid + 1;
            else hi = mid;
        }
        for (let i = lo; i < Math.min(children.length, lo + 10); i++) {
            const ch = children[i];
            const b = parseInt(ch.dataset && ch.dataset.bookNum, 10);
            const c = parseInt(ch.dataset && ch.dataset.chapterNum, 10);
            if (b >= 1 && b <= 39 && c > 0) return { bookNum: b, chapter: c };
        }
        return null;
    }

    async function renderLxxDrawerBody() {
        const body = document.getElementById('lfLxxDrawerBody');
        const chapSel = document.getElementById('lfLxxChapSel');
        const bookSel = document.getElementById('lfLxxBookSel');
        const inspector = document.getElementById('lfLxxInspector');
        const statusBadge = document.getElementById('lfLxxStatusBadge');
        if (!body) return;

        clearAllCrossHighlights();
        if (!lxxReady) await checkIfCached();

        if (statusBadge) {
            statusBadge.textContent = lxxReady ? 'Offline Ready' : 'Not Synced';
            statusBadge.style.color = lxxReady ? '#047857' : '#b45309';
        }

        if (!lxxReady) {
            body.innerHTML = `
                <div style="text-align:center;padding:24px 12px;">
                    <div style="font-size:28px;margin-bottom:8px;">αΩ</div>
                    <strong style="font-size:15px;color:#0f172a;">Rahlfs 1935 Tagged Septuagint (LXX)</strong>
                    <p style="font-size:12.5px;color:#475569;margin:8px 0 16px;line-height:1.5;">
                        Connect directly to <code>eliranwong/LXX-Rahlfs-1935</code> on GitHub to download clean accented Greek text, lexemes, morphology parsing, and English glosses.<br/><br/>
                        Downloads once and caches permanently in Chrome for instant offline study.
                    </p>
                    <button type="button" class="lf-lxx-btn teal" id="lfLxxStartSyncBtn" style="padding:8px 16px;font-size:13px;">⬇ Download &amp; Cache Tagged LXX</button>
                    <div id="lfLxxSyncBox" style="margin-top:14px;display:none;">
                        <div class="lf-lxx-progress-track"><div class="lf-lxx-progress-fill" id="lfLxxProgFill"></div></div>
                        <div id="lfLxxProgMsg" style="font-size:11.5px;color:#475569;"></div>
                    </div>
                </div>
            `;
            const startBtn = body.querySelector('#lfLxxStartSyncBtn');
            startBtn.onclick = async () => {
                startBtn.disabled = true;
                const box = body.querySelector('#lfLxxSyncBox');
                const fill = body.querySelector('#lfLxxProgFill');
                const msg = body.querySelector('#lfLxxProgMsg');
                box.style.display = 'block';
                msg.style.color = '#475569';
                try {
                    await syncLxxFromGitHub((pct, text) => { fill.style.width = `${pct}%`; msg.textContent = text; });
                    renderLxxDrawerBody();
                } catch (err) {
                    startBtn.disabled = false;
                    msg.style.color = '#be123c';
                    msg.textContent = `Sync error: ${err.message}.`;
                }
            };
            return;
        }

        if (bookSel) bookSel.value = String(drawerState.bookNum);
        const bookData = await getCachedBook(drawerState.bookNum);
        if (!bookData) {
            body.innerHTML = `<div style="padding:24px;color:#64748b;text-align:center;">No cached data for ${escapeHtml(BOOK_NAME_BY_NUM[drawerState.bookNum] || 'Book')}.</div>`;
            return;
        }

        const chapters = Object.keys(bookData).map((k) => parseInt(k, 10)).sort((a, b) => a - b);
        if (!chapters.includes(drawerState.chapter)) drawerState.chapter = chapters[0] || 1;

        if (chapSel) {
            chapSel.innerHTML = chapters.map((c) => `<option value="${c}"${c === drawerState.chapter ? ' selected' : ''}>Ch. ${c}</option>`).join('');
        }

        const chapData = bookData[drawerState.chapter] || {};
        const verses = Object.keys(chapData).map((k) => parseInt(k, 10)).sort((a, b) => a - b);

        body.innerHTML = '';
        if (inspector) inspector.classList.remove('open');

        verses.forEach((vNum) => {
            const row = document.createElement('div');
            row.className = 'lf-lxx-verse-row';
            row.dataset.lxxVerse = String(vNum);
            const badge = document.createElement('span');
            badge.className = 'lf-lxx-vnum';
            badge.textContent = vNum;
            const wordsWrap = document.createElement('span');
            renderTaggedWordsInto(wordsWrap, chapData[vNum] || [], {
                interlinear: drawerState.interlinear,
                inspectorEl: inspector,
                lxxBook: drawerState.bookNum,
                lxxChap: drawerState.chapter,
                lxxVerse: vNum
            });
            row.appendChild(badge);
            row.appendChild(wordsWrap);
            body.appendChild(row);
        });
    }

    function ensureDrawerDOM() {
        if (document.getElementById('lfLxxDrawer')) return;
        ensureLxxStyles();
        bindEditorCrossHighlightListeners();

        const drawer = document.createElement('div');
        drawer.id = 'lfLxxDrawer';
        drawer.className = 'modal';
        drawer.innerHTML = `
            <div class="lf-lxx-resize-handle" id="lfLxxResizeHandle" title="Drag left or right to resize pane">
                <div class="lf-lxx-resize-grip"></div>
            </div>
            <div class="lf-lxx-head">
                <div>
                    <strong style="font-size:14.5px;color:#0f766e;">αΩ Tagged Septuagint (LXX)</strong>
                    <span id="lfLxxStatusBadge" style="margin-left:6px;font-size:10.5px;font-weight:700;"></span>
                    <div style="font-size:11px;color:#64748b;">Drag left edge to resize · Hover or click words to cross-highlight</div>
                </div>
                <div style="display:flex;gap:5px;align-items:center;">
                    <button type="button" class="lf-lxx-btn" id="lfLxxHalfSnapBtn" title="Toggle half-screen split view">◧ 50%</button>
                    <button type="button" class="lf-lxx-btn" id="lfLxxClearCacheBtn" title="Clear cached LXX and re-sync">↻</button>
                    <button type="button" class="lf-lxx-btn" id="lfLxxCloseDrawerBtn">✕</button>
                </div>
            </div>
            <div class="lf-lxx-controls">
                <select id="lfLxxBookSel" class="lf-lxx-select">
                    ${OT_BOOK_LIST.map(([num, name]) => `<option value="${num}">${escapeHtml(name)}</option>`).join('')}
                </select>
                <select id="lfLxxChapSel" class="lf-lxx-select"></select>
                <button type="button" class="lf-lxx-btn active" id="lfLxxInterlinearBtn">Glosses: On</button>
<button type="button" class="lf-lxx-btn active" id="lfLxxCrossHlBtn" title="Sync-highlight Greek words and matching English BSB words">Sync-HL: On</button>
                <button type="button" class="lf-lxx-btn" id="lfLxxSyncEditorBtn" title="Match OT chapter currently visible in LexFlow">Sync</button>
            </div>
            <div class="lf-lxx-body" id="lfLxxDrawerBody"></div>
            <div class="lf-lxx-inspector" id="lfLxxInspector"></div>
            <div class="lf-lxx-credit-bar">
                <span>Data: <a href="${REPO_URL}" target="_blank" rel="noopener">Eliran Wong (LXX-Rahlfs-1935)</a> · <a href="https://marvel.bible/" target="_blank" rel="noopener">Marvel.Bible</a></span>
                <span>CATSS / J. Tauber</span>
            </div>
        `;
        document.body.appendChild(drawer);
        applyDrawerWidth(getSavedDrawerWidth(), false);

        // Smooth drag-to-resize on the left edge handle
        const handle = drawer.querySelector('#lfLxxResizeHandle');
        let resizeRaf = 0;
        handle.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            document.body.classList.add('lf-lxx-resizing');

            const onMove = (ev) => {
                const desiredW = window.innerWidth - ev.clientX - 10;
                if (resizeRaf) cancelAnimationFrame(resizeRaf);
                resizeRaf = requestAnimationFrame(() => {
                    resizeRaf = 0;
                    applyDrawerWidth(desiredW, false);
                });
            };
            const onUp = (ev) => {
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
                document.body.classList.remove('lf-lxx-resizing');
                applyDrawerWidth(window.innerWidth - ev.clientX - 10, true);
                window.dispatchEvent(new Event('resize'));
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
        });

        // One-click 50% half-screen toggle
        drawer.querySelector('#lfLxxHalfSnapBtn').onclick = () => {
            const curW = drawer.getBoundingClientRect().width;
            const halfW = Math.round(window.innerWidth * 0.5);
            const targetW = Math.abs(curW - halfW) < 40 ? 440 : halfW;
            applyDrawerWidth(targetW, true);
            setTimeout(() => window.dispatchEvent(new Event('resize')), 140);
        };

        const closeDrawer = () => {
            drawer.classList.remove('open');
            clearAllCrossHighlights();
            setSplitLayoutActive(false);
        };
        drawer.querySelector('#lfLxxCloseDrawerBtn').onclick = closeDrawer;

        drawer.querySelector('#lfLxxBookSel').onchange = (e) => {
            drawerState.bookNum = parseInt(e.target.value, 10);
            drawerState.chapter = 1;
            renderLxxDrawerBody();
        };
        drawer.querySelector('#lfLxxChapSel').onchange = (e) => {
            drawerState.chapter = parseInt(e.target.value, 10);
            renderLxxDrawerBody();
        };
        const interBtn = drawer.querySelector('#lfLxxInterlinearBtn');
        interBtn.onclick = () => {
            drawerState.interlinear = !drawerState.interlinear;
            interBtn.textContent = drawerState.interlinear ? 'Glosses: On' : 'Glosses: Off';
            interBtn.classList.toggle('active', drawerState.interlinear);
            renderLxxDrawerBody();
        };
        const crossBtn = drawer.querySelector('#lfLxxCrossHlBtn');
        crossBtn.onclick = () => {
            drawerState.crossHighlight = !drawerState.crossHighlight;
            crossBtn.textContent = drawerState.crossHighlight ? 'Sync-HL: On' : 'Sync-HL: Off';
            crossBtn.classList.toggle('active', drawerState.crossHighlight);
            if (!drawerState.crossHighlight) clearAllCrossHighlights();
        };
        drawer.querySelector('#lfLxxSyncEditorBtn').onclick = () => {
            const ot = detectEditorOtChapter();
            if (ot) {
                const mapped = mapEnglishRefToLxx(ot.bookNum, ot.chapter, 1);
                drawerState.bookNum = mapped.b;
                drawerState.chapter = mapped.c;
                renderLxxDrawerBody();
            }
        };
        drawer.querySelector('#lfLxxClearCacheBtn').onclick = async () => {
            if (!confirm('Clear the locally cached LXX database and re-download from GitHub?')) return;
            await idbClearAll();
            renderLxxDrawerBody();
        };
    }

    function toggleLxxDrawer() {
        ensureDrawerDOM();
        const drawer = document.getElementById('lfLxxDrawer');
        if (drawer.classList.contains('open')) {
            drawer.classList.remove('open');
            clearAllCrossHighlights();
            setSplitLayoutActive(false);
            return;
        }
        const ot = detectEditorOtChapter();
        if (ot) {
            const mapped = mapEnglishRefToLxx(ot.bookNum, ot.chapter, 1);
            drawerState.bookNum = mapped.b;
            drawerState.chapter = mapped.c;
        }
        drawer.classList.add('open');
        setSplitLayoutActive(true);
        renderLxxDrawerBody();
    }

    // --- 10. AUTO-INJECT TAGGED LXX INTO THE OT-IN-NT COMPARISON MODAL ---
    function parseOtRefString(refStr) {
        const m = String(refStr || '').trim().match(/^([1-3]?\s*[A-Za-z]+(?:\s+[A-Za-z]+){0,2})\s+(\d+):(\d+)(?:[–-](\d+))?/);
        if (!m) return null;
        const b = resolveBookNum(m[1]);
        if (!b) return null;
        const c = parseInt(m[2], 10);
        const sv = parseInt(m[3], 10);
        const ev = m[4] ? parseInt(m[4], 10) : sv;
        return { b, c, sv, ev };
    }

    async function populateLxxInModalBox(boxEl, b, c, sv, ev, shift) {
        const mappedStart = mapEnglishRefToLxx(b, c, sv);
        const lxxBook = mappedStart.b;
        const lxxChap = mappedStart.c;
        const lxxSv = Math.max(1, mappedStart.v + shift);
        const lxxEv = Math.max(lxxSv, mappedStart.v + (ev - sv) + shift);

        const bookData = await getCachedBook(lxxBook);
        const chapData = bookData && bookData[lxxChap];
        const allTuples = [];
        if (chapData) {
            for (let v = lxxSv; v <= lxxEv; v++) {
                if (chapData[v]) allTuples.push(...chapData[v]);
            }
        }

        const refTag = lxxEv > lxxSv ? `${BOOK_NAME_BY_NUM[lxxBook]} ${lxxChap}:${lxxSv}–${lxxEv}` : `${BOOK_NAME_BY_NUM[lxxBook]} ${lxxChap}:${lxxSv}`;
        const lxxNote = mappedStart.note || shift !== 0 ? ` (${refTag} in LXX)` : '';

        boxEl.innerHTML = `
            <div class="lf-lxx-inline-head">
                <span style="font-size:10.5px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:#0f766e;">
                    αΩ Tagged LXX (Rahlfs 1935)${escapeHtml(lxxNote)}
                </span>
                <div style="display:flex;gap:4px;">
                    <button type="button" class="lf-lxx-btn" data-lxx-nudge="-1" title="Shift verse -1">−1v</button>
                    <button type="button" class="lf-lxx-btn" data-lxx-nudge="1" title="Shift verse +1">+1v</button>
                    <button type="button" class="lf-lxx-btn" data-lxx-inter="1">Glosses</button>
                </div>
            </div>
            <div class="lf-lxx-inline-words"></div>
            <div style="margin-top:6px;font-size:10px;color:#64748b;">
                Source: <a href="${REPO_URL}" target="_blank" rel="noopener" style="color:#0f766e;font-weight:600;text-decoration:none;">Eliran Wong · LXX-Rahlfs-1935 / Marvel.Bible</a>
            </div>
        `;

        const wordsEl = boxEl.querySelector('.lf-lxx-inline-words');
        let showGloss = false;
        const drawWords = () => {
            if (!allTuples.length) {
                wordsEl.innerHTML = `<span style="font-size:12px;color:#64748b;">Verse ${escapeHtml(refTag)} not found in LXX numbering — try −1v or +1v above.</span>`;
            } else {
                renderTaggedWordsInto(wordsEl, allTuples, { interlinear: showGloss });
            }
        };
        drawWords();

        boxEl.querySelectorAll('[data-lxx-nudge]').forEach((btn) => {
            btn.onclick = () => populateLxxInModalBox(boxEl, b, c, sv, ev, shift + parseInt(btn.getAttribute('data-lxx-nudge'), 10));
        });
        const gBtn = boxEl.querySelector('[data-lxx-inter]');
        gBtn.onclick = () => {
            showGloss = !showGloss;
            gBtn.classList.toggle('active', showGloss);
            drawWords();
        };
    }

    async function hydrateOtComparisonModal() {
        const overlay = document.getElementById('lfOtExpOverlay');
        if (!overlay || !overlay.classList.contains('open')) return;
        ensureLxxStyles();

        const items = overlay.querySelectorAll('.lf-ot-item');
        if (!items.length) return;
        if (!lxxReady) await checkIfCached();

        items.forEach((item) => {
            if (item.querySelector('.lf-lxx-inline-box')) return;
            const strongRef = item.querySelector('strong');
            const parsed = strongRef ? parseOtRefString(strongRef.textContent) : null;
            if (!parsed) return;

            const box = document.createElement('div');
            box.className = 'lf-lxx-inline-box';
            item.appendChild(box);

            if (lxxReady) {
                populateLxxInModalBox(box, parsed.b, parsed.c, parsed.sv, parsed.ev, 0);
            } else {
                box.innerHTML = `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                        <span style="font-size:11.5px;color:#0f766e;font-weight:600;">αΩ View Rahlfs 1935 Tagged Greek LXX for ${escapeHtml(strongRef.textContent)}</span>
                        <button type="button" class="lf-lxx-btn teal" data-lxx-load-now="1">Load Tagged LXX (Caches Offline)</button>
                    </div>
                    <div data-lxx-inline-prog="1" style="display:none;margin-top:6px;">
                        <div class="lf-lxx-progress-track"><div class="lf-lxx-progress-fill"></div></div>
                        <div style="font-size:11px;color:#475569;"></div>
                    </div>
                `;
                const loadBtn = box.querySelector('[data-lxx-load-now]');
                loadBtn.onclick = async () => {
                    loadBtn.disabled = true;
                    const prog = box.querySelector('[data-lxx-inline-prog]');
                    const fill = prog.querySelector('.lf-lxx-progress-fill');
                    const msg = prog.lastElementChild;
                    prog.style.display = 'block';
                    try {
                        await syncLxxFromGitHub((pct, txt) => { fill.style.width = `${pct}%`; msg.textContent = txt; });
                        overlay.querySelectorAll('.lf-lxx-inline-box').forEach((bEl) => bEl.remove());
                        hydrateOtComparisonModal();
                    } catch (err) {
                        loadBtn.disabled = false;
                        msg.style.color = '#be123c';
                        msg.textContent = `Could not load LXX: ${err.message}`;
                    }
                };
            }
        });
    }

    // --- 11. FULL ATTRIBUTION INSIDE "KUDOS & RESOURCE CREDITS" ---
    function buildLxxKudosCard() {
        const card = document.createElement('div');
        card.id = 'lfLxxKudosCard';
        card.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <strong style="font-size:14px;color:#0f766e;">αΩ Tagged Septuagint (LXX — Rahlfs 1935)</strong>
                <span style="font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:#ccfbf1;color:#0f766e;border:1px solid #99f6e4;">Open-Source Greek OT</span>
            </div>
            <p style="margin:0 0 6px;font-size:12.5px;line-height:1.5;color:#334155;">
                Accented Greek Septuagint text, lexemes, English glosses, Strong’s mappings, and SBL transliteration powered by
                <strong>Eliran Wong</strong>’s open-source
                <a href="${REPO_URL}" target="_blank" rel="noopener">LXX-Rahlfs-1935</a> project and
                <a href="https://marvel.bible/" target="_blank" rel="noopener">Marvel.Bible / UniqueBible.app</a>.
            </p>
            <p style="margin:0;font-size:11.5px;line-height:1.45;color:#475569;">
                Built upon the <strong>Rahlfs 1935 Septuaginta</strong> critical text, <strong>CATSS / CCAT</strong> (University of Pennsylvania) morphological tagging, and <strong>James Tauber</strong>’s morphology patches.
            </p>
        `;
        return card;
    }

    function injectLxxKudosCredit() {
        // Already included natively in #kudosCreditsModal with direct official license links
        return;

        const headings = document.querySelectorAll('h1, h2, h3, h4, strong, div');
        let kudosContainer = null;

        for (let i = 0; i < headings.length; i++) {
            const el = headings[i];
            if (el.closest('#lfLxxDrawer, #lfFlowModalOverlay, #lfOtExpOverlay')) continue;
            if (el.tagName === 'DIV' && el.children.length > 2) continue;
            const txt = (el.textContent || '').trim();
            if (txt.length < 5 || txt.length > 80) continue;
            if (!/(?:kudos|resource\s*credits|acknowledg|credits\s*&|attributions)/i.test(txt)) continue;
            if (el.closest('button')) continue;

            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;

            let cur = el.parentElement;
            let best = null;
            while (cur && cur !== document.body) {
                const cr = cur.getBoundingClientRect();
                const cs = window.getComputedStyle(cur);
                if (cr.width >= 300 && cr.height >= 160 && cr.width < window.innerWidth * 0.96) {
                    best = cur;
                    if (cur.getAttribute('role') === 'dialog' || cur.classList.contains('modal') || parseFloat(cs.borderRadius) >= 10) {
                        if (cur.textContent && !/Personal Workspace Settings & Themes/i.test(cur.textContent.slice(0, 140))) break;
                    }
                }
                cur = cur.parentElement;
            }
            if (best && !/Personal Workspace Settings & Themes/i.test((best.textContent || '').slice(0, 140))) {
                kudosContainer = best;
                break;
            }
        }
        if (!kudosContainer) return;

        const scrollables = Array.from(kudosContainer.querySelectorAll('div, section, ul')).filter((d) => {
            const cs = window.getComputedStyle(d);
            return /(auto|scroll)/.test(cs.overflowY || '') && d.getBoundingClientRect().height >= 120;
        });

        const targetParent = scrollables[0] || kudosContainer;
        const card = buildLxxKudosCard();
        const lastChild = targetParent.lastElementChild;
        if (
            targetParent === kudosContainer &&
            lastChild && lastChild.querySelector && lastChild.querySelector('button') &&
            lastChild.getBoundingClientRect().height < 72
        ) {
            targetParent.insertBefore(card, lastChild);
        } else {
            targetParent.appendChild(card);
        }
    }

    // --- 12. TOOLBAR BUTTON & OBSERVERS ---
    function injectLxxButton() {
        ensureLxxStyles();
        let btn = document.getElementById('lfLxxOpenBtn');
        if (!btn) {
            btn = document.createElement('button');
            btn.id = 'lfLxxOpenBtn';
            btn.type = 'button';
            btn.innerHTML = '<span>αΩ</span><span>Tagged LXX</span>';
            btn.title = 'Open Rahlfs 1935 Tagged Septuagint (Resizable Split + Cross-Highlighting)';
            btn.addEventListener('mousedown', (e) => e.stopPropagation());
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleLxxDrawer();
            });
        }

        btn.classList.remove('tf-collapsible-body');
        btn.style.setProperty('display', 'inline-flex', 'important');

        const flowBtn = document.getElementById('lfFlowOpenBtn');
        const toolbarCard = (flowBtn && flowBtn.parentElement && flowBtn.parentElement !== document.body)
            ? flowBtn.parentElement
            : (document.querySelector('.tf-header-row') && document.querySelector('.tf-header-row').parentElement);

        if (toolbarCard && toolbarCard.isConnected && toolbarCard.getBoundingClientRect().width > 120) {
            if (window.getComputedStyle(toolbarCard).position === 'static') toolbarCard.style.position = 'relative';
            const flowW = flowBtn ? Math.max(150, Math.ceil(flowBtn.getBoundingClientRect().width)) : 162;
            btn.style.position = 'absolute';
            btn.style.top = '7px';
            btn.style.right = `${flowW + 20}px`;
            btn.style.bottom = '';
            btn.style.zIndex = '35';
            if (btn.parentElement !== toolbarCard) toolbarCard.appendChild(btn);
            return;
        }

        btn.style.position = 'fixed';
        btn.style.top = '';
        btn.style.bottom = '18px';
        btn.style.right = '195px';
        btn.style.zIndex = '9990';
        if (btn.parentElement !== document.body) document.body.appendChild(btn);
    }

    function initLxxConnector() {
        checkIfCached();
        injectLxxButton();
        injectLxxKudosCredit();
        setTimeout(injectLxxButton, 300);
        setTimeout(injectLxxButton, 1000);

        document.addEventListener('click', (e) => {
            const btn = e.target && e.target.closest && e.target.closest('button, a, [role="button"]');
            if (btn && /kudos|credit/i.test(btn.textContent || '')) {
                setTimeout(injectLxxKudosCredit, 30);
                setTimeout(injectLxxKudosCredit, 180);
                setTimeout(injectLxxKudosCredit, 450);
            }
        }, true);

        if (document.body && typeof MutationObserver !== 'undefined') {
            let lxxConnTimer = 0;
            const obs = new MutationObserver(() => {
                if (lxxConnTimer) return;
                lxxConnTimer = setTimeout(() => {
                    lxxConnTimer = 0;
                    const ov = document.getElementById('lfOtExpOverlay');
                    if (ov && ov.classList.contains('open')) hydrateOtComparisonModal();
                    injectLxxKudosCredit();
                }, 260);
            });
            obs.observe(document.body, { childList: true, subtree: false });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLxxConnector);
    } else {
        initLxxConnector();
    }
})();

	/* === LEXFLOW ADD-ON: EXACT CATSS HEBREW (MT) <-> GREEK (LXX) WORD ALIGNMENT & 3-WAY SYNC === */
(function () {
    const CCAT_PARALLEL_URL = 'https://ccat.sas.upenn.edu/gopher/text/religion/biblical/parallel/';
    const CCAT_DECLARATION_URL = 'https://ccat.sas.upenn.edu/gopher/text/religion/biblical/parallel/00.user-declaration.txt';

    const IDB_NAME = 'LexFlow_CATSS_Parallel_v1';
    const IDB_STORE = 'books';
    const IDB_META = 'meta';

    const OT_BOOK_NAMES = {
        1: 'Genesis', 2: 'Exodus', 3: 'Leviticus', 4: 'Numbers', 5: 'Deuteronomy',
        6: 'Joshua', 7: 'Judges', 8: 'Ruth', 9: '1 Samuel', 10: '2 Samuel',
        11: '1 Kings', 12: '2 Kings', 13: '1 Chronicles', 14: '2 Chronicles', 15: 'Ezra',
        16: 'Nehemiah', 17: 'Esther', 18: 'Job', 19: 'Psalm', 20: 'Proverbs',
        21: 'Ecclesiastes', 22: 'Song of Solomon', 23: 'Isaiah', 24: 'Jeremiah', 25: 'Lamentations',
        26: 'Ezekiel', 27: 'Daniel', 28: 'Hosea', 29: 'Joel', 30: 'Amos',
        31: 'Obadiah', 32: 'Jonah', 33: 'Micah', 34: 'Nahum', 35: 'Habakkuk',
        36: 'Zephaniah', 37: 'Haggai', 38: 'Zechariah', 39: 'Malachi'
    };

    const BOOK_ALIASES = {
        gen: 1, genesis: 1, ge: 1, gn: 1,
        exod: 2, exodus: 2, ex: 2, exo: 2,
        lev: 3, leviticus: 3, le: 3, lv: 3,
        num: 4, numbers: 4, nu: 4, nm: 4,
        deut: 5, deuteronomy: 5, dt: 5, deu: 5,
        josh: 6, joshua: 6, jos: 6, josha: 6, joshb: 6,
        judg: 7, judges: 7, jdg: 7, judga: 7, judgb: 7,
        ruth: 8, ru: 8, rut: 8,
        '1sam': 9, '1sa': 9, '1kgdms': 9, '1reg': 9, '1sam1kgdms': 9, '1samk': 9,
        '2sam': 10, '2sa': 10, '2kgdms': 10, '2reg': 10, '2sam2kgdms': 10,
        '1kgs': 11, '1ki': 11, '1kings': 11, '3kgdms': 11, '3reg': 11, '1kgs3kgdms': 11,
        '2kgs': 12, '2ki': 12, '2kings': 12, '4kgdms': 12, '4reg': 12, '2kgs4kgdms': 12,
        '1chr': 13, '1ch': 13, '1chron': 13, '1par': 13,
        '2chr': 14, '2ch': 14, '2chron': 14, '2par': 14,
        ezra: 15, ezr: 15, '2esd': 15, '2esdr': 15, esdrb: 15,
        neh: 16, nehemiah: 16, ne: 16,
        esth: 17, esther: 17, est: 17,
        job: 18, jb: 18,
        ps: 19, psa: 19, pss: 19, psalm: 19, psalms: 19,
        prov: 20, proverbs: 20, pr: 20, pro: 20,
        eccl: 21, ecclesiastes: 21, ecc: 21, qoh: 21, qoheleth: 21,
        song: 22, cant: 22, sos: 22, sng: 22, canticles: 22,
        isa: 23, isaiah: 23, is: 23,
        jer: 24, jeremiah: 24, je: 24, jr: 24,
        lam: 25, lamentations: 25, la: 25,
        ezek: 26, ezekiel: 26, eze: 26, ezk: 26,
        dan: 27, daniel: 27, da: 27, dn: 27, danog: 27, danth: 27,
        hos: 28, hosea: 28, ho: 28,
        joel: 29, jl: 29, joe: 29,
        amos: 30, am: 30, amo: 30,
        obad: 31, obadiah: 31, ob: 31,
        jonah: 32, jon: 32, jnh: 32,
        mic: 33, micah: 33, mi: 33,
        nah: 34, nahum: 34, na: 34,
        hab: 35, habakkuk: 35, hb: 35,
        zeph: 36, zephaniah: 36, zep: 36,
        hag: 37, haggai: 37, hg: 37,
        zech: 38, zechariah: 38, zec: 38,
        mal: 39, malachi: 39, ml: 39
    };

    // Michigan-Claremont / CCAT ASCII Hebrew -> Unicode
    const CCAT_HEB_MAP = {
        ')': 'א', B: 'ב', G: 'ג', D: 'ד', H: 'ה', W: 'ו', Z: 'ז', X: 'ח', '+': 'ט',
        Y: 'י', K: 'כ', L: 'ל', M: 'מ', N: 'נ', S: 'ס', '(': 'ע', P: 'פ', C: 'צ',
        Q: 'ק', R: 'ר', '$': 'ש', '&': 'ש', '#': 'ש', T: 'ת'
    };
    const HEB_FINAL_MAP = { 'כ': 'ך', 'מ': 'ם', 'נ': 'ן', 'פ': 'ף', 'צ': 'ץ' };
    const HEB_UNFINAL_MAP = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };

    // TLG Greek Betacode -> Unicode
    const BETACODE_MAP = {
        A: 'α', B: 'β', G: 'γ', D: 'δ', E: 'ε', Z: 'ζ', H: 'η', Q: 'θ',
        I: 'ι', K: 'κ', L: 'λ', M: 'μ', N: 'ν', C: 'ξ', O: 'ο', P: 'π',
        R: 'ρ', S: 'σ', T: 'τ', U: 'υ', F: 'φ', X: 'χ', Y: 'ψ', W: 'ω'
    };

    const supportsCssHighlights = typeof CSS !== 'undefined' && Boolean(CSS.highlights) && typeof Highlight !== 'undefined';

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function normalizeGreek(str) {
        return String(str || '')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toLowerCase().replace(/ς/g, 'σ').replace(/[^α-ω]/g, '');
    }

    function normalizeHebrewConsonants(str) {
        let out = '';
        const s = String(str || '').replace(/[\u0591-\u05C7]/g, '');
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (ch >= '\u05D0' && ch <= '\u05EA') {
                out += HEB_UNFINAL_MAP[ch] || ch;
            }
        }
        return out;
    }

    function toFinalHebrewDisplay(rawHeb, hasTrailingSlash) {
        if (!rawHeb) return '';
        if (hasTrailingSlash) return rawHeb + '־';
        const last = rawHeb[rawHeb.length - 1];
        return HEB_FINAL_MAP[last] ? rawHeb.slice(0, -1) + HEB_FINAL_MAP[last] : rawHeb;
    }

    function ccatHebrewToUnicode(rawChunk) {
        // Strip braces/notes first; preserve slash awareness
        let clean = String(rawChunk || '').replace(/\{[^}]*\}/g, ' ').replace(/<[^>]*>/g, ' ').trim();
        // If Ketiv/Qere (*), keep first form before whitespace or split cleanly
        const hasTrailingSlash = /\/\s*$/.test(clean);
        let out = '';
        for (let i = 0; i < clean.length; i++) {
            const ch = clean[i];
            if (CCAT_HEB_MAP[ch]) out += CCAT_HEB_MAP[ch];
            else if (ch === '-' || ch === '\u05BE') out += '־';
            else if (ch === ' ') out += ' ';
        }
        out = out.replace(/\s+/g, ' ').trim();
        if (!out) return '';
        const words = out.split(' ').map((w, idx, arr) =>
            toFinalHebrewDisplay(w, hasTrailingSlash && idx === arr.length - 1)
        );
        return words.join(' ');
    }

    function betacodeToGreekWords(rawChunk) {
        const cleaned = String(rawChunk || '')
            .replace(/\{[^}]*\}/g, ' ')
            .replace(/<[^>]*>/g, ' ')
            .replace(/\[[^\]]*\]/g, ' ')
            .trim();
        if (!cleaned || /^[-+.=~?]+$/.test(cleaned)) return [];

        const rawTokens = cleaned.split(/\s+/).filter(Boolean);
        const words = [];
        rawTokens.forEach((tok) => {
            if (/^[-+.=~?@%#]+$/.test(tok)) return;
            const upper = tok.toUpperCase();
            let grk = '';
            for (let i = 0; i < upper.length; i++) {
                const mapped = BETACODE_MAP[upper[i]];
                if (mapped) grk += mapped;
            }
            if (grk) {
                const display = grk.endsWith('σ') ? grk.slice(0, -1) + 'ς' : grk;
                words.push({ display, key: grk });
            }
        });
        return words;
    }

    function resolveBookFromName(raw) {
        const s = String(raw || '').trim();
        if (!s) return null;
        // Strip leading digits + dot/underscore like "01.Genesis.par" or "19.Psalms.par"
        const base = s.replace(/\.[^.]+$/, '').replace(/^\d+[._-\s]+/, '');
        const key = base.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (BOOK_ALIASES[key]) return BOOK_ALIASES[key];
        // Handle "1Sam/1Kgdms"
        const firstPart = base.split(/[\/,(]/)[0].toLowerCase().replace(/[^a-z0-9]/g, '');
        if (BOOK_ALIASES[firstPart]) return BOOK_ALIASES[firstPart];
        const mPrefix = key.match(/^([1-4]?[a-z]+)/);
        if (mPrefix && BOOK_ALIASES[mPrefix[1]]) return BOOK_ALIASES[mPrefix[1]];
        return null;
    }

    // --- 1. INDEXEDDB CACHE FOR CATSS PARALLEL ALIGNMENT ---
    let idbPromise = null;
    const catssMemCache = new Map();
    let cachedBookNums = new Set();
    let tableModeActive = false;

    function openIdb() {
        if (idbPromise) return idbPromise;
        idbPromise = new Promise((resolve, reject) => {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
                if (!db.objectStoreNames.contains(IDB_META)) db.createObjectStore(IDB_META);
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
        return idbPromise;
    }

    async function idbGet(store, key) {
        const db = await openIdb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(store, 'readonly');
            const req = tx.objectStore(store).get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    async function idbPut(store, key, val) {
        const db = await openIdb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(store, 'readwrite');
            const req = tx.objectStore(store).put(val, key);
            req.onsuccess = () => resolve(true);
            req.onerror = () => reject(req.error);
        });
    }

    async function idbGetAllKeys() {
        const db = await openIdb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).getAllKeys();
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => reject(req.error);
        });
    }

    async function idbClearAll() {
        const db = await openIdb();
        catssMemCache.clear();
        cachedBookNums.clear();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([IDB_STORE, IDB_META], 'readwrite');
            tx.objectStore(IDB_STORE).clear();
            tx.objectStore(IDB_META).clear();
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error);
        });
    }

    async function refreshCachedBookList() {
        try {
            const keys = await idbGetAllKeys();
            cachedBookNums = new Set(keys.map((k) => parseInt(k, 10)).filter((n) => n >= 1 && n <= 39));
        } catch (e) {}
        updateCatssStatusBadges();
    }

    async function getCatssBook(bookNum) {
        const b = parseInt(bookNum, 10);
        if (!b || b < 1 || b > 39) return null;
        if (catssMemCache.has(b)) return catssMemCache.get(b);
        const data = await idbGet(IDB_STORE, b);
        if (data) catssMemCache.set(b, data);
        return data || null;
    }

    // --- 2. MULTI-FILE ZIP UNPACKER FOR .ZIP ARCHIVES OF .PAR FILES ---
    async function unzipParFilesFromBuffer(arrayBuffer) {
        const bytes = new Uint8Array(arrayBuffer);
        const dv = new DataView(arrayBuffer);
        const dec = new TextDecoder('utf-8');

        let eocd = -1;
        const minOffset = Math.max(0, bytes.length - 65557);
        for (let i = bytes.length - 22; i >= minOffset; i--) {
            if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
        }
        if (eocd === -1) throw new Error('Invalid ZIP file');

        const cdSize = dv.getUint32(eocd + 12, true);
        const cdOffset = dv.getUint32(eocd + 16, true);
        const cdEnd = Math.min(bytes.length, cdOffset + cdSize);

        const files = [];
        let pos = cdOffset;
        while (pos + 46 <= cdEnd) {
            if (dv.getUint32(pos, true) !== 0x02014b50) break;
            const method = dv.getUint16(pos + 10, true);
            const compSize = dv.getUint32(pos + 20, true);
            const nameLen = dv.getUint16(pos + 28, true);
            const extraLen = dv.getUint16(pos + 30, true);
            const commentLen = dv.getUint16(pos + 32, true);
            const lhOffset = dv.getUint32(pos + 42, true);
            const fileName = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
            pos += 46 + nameLen + extraLen + commentLen;

            if (fileName.endsWith('/') || fileName.startsWith('__MACOSX/')) continue;
            if (/readme|declaration|status|manual/i.test(fileName)) continue;
            if (!/\.(par|txt|mlxx)$/i.test(fileName)) continue;

            const lh = lhOffset;
            if (dv.getUint32(lh, true) !== 0x04034b50) continue;
            const lhNameLen = dv.getUint16(lh + 26, true);
            const lhExtraLen = dv.getUint16(lh + 28, true);
            const dataStart = lh + 30 + lhNameLen + lhExtraLen;
            const compBytes = bytes.subarray(dataStart, dataStart + compSize);

            let text = '';
            if (method === 0) {
                text = dec.decode(compBytes);
            } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
                const ds = new DecompressionStream('deflate-raw');
                const stream = new Blob([compBytes]).stream().pipeThrough(ds);
                text = await new Response(stream).text();
            }
            if (text) files.push({ fileName: fileName.split('/').pop(), text });
        }
        return files;
    }

    // --- 3. OFFICIAL CATSS .PAR PARSER (HEBREW COL A <-> GREEK COL B) ---
    function parseCatssParText(rawText, fileName) {
        const defaultBook = resolveBookFromName(fileName);
        const lines = String(rawText || '').replace(/^\uFEFF/, '').split(/\r?\n/);

        const books = {}; // books[bookNum][chap][verse] = [ { h, hk, hg, g, gk, f, n }, ... ]
        let curBook = defaultBook;
        let curChap = 0;
        let curVerse = 0;
        let altChap = 0;
        let altVerse = 0;
        let hebGroupIdx = 0;
        let prevEndedWithSlash = false;
        let rowCount = 0;

        const pushRow = (b, c, v, rowObj) => {
            if (!b || !c || !v) return;
            if (!books[b]) books[b] = {};
            if (!books[b][c]) books[b][c] = {};
            if (!books[b][c][v]) books[b][c][v] = [];
            books[b][c][v].push(rowObj);
        };

        for (let i = 0; i < lines.length; i++) {
            const rawLine = lines[i];
            if (!rawLine || !rawLine.trim()) continue;
            const trimmed = rawLine.trim();

            // Detect verse header: e.g. "Gen 1:1", "1Sam 2:10", "Ps 110(109):1", "Exod 36:8(37:1)"
            if (!rawLine.startsWith('\t') && !rawLine.startsWith('  ')) {
                const hdr = trimmed.match(/^([1-4]?\s*[A-Za-z][A-Za-z0-9/.-]*)\s+(\d+)(?:\((\d+)\))?:(\d+)(?:\((\d+)\))?/);
                if (hdr) {
                    const resolvedB = resolveBookFromName(hdr[1]) || defaultBook;
                    if (resolvedB) {
                        curBook = resolvedB;
                        curChap = parseInt(hdr[2], 10);
                        curVerse = parseInt(hdr[4], 10);
                        altChap = hdr[3] ? parseInt(hdr[3], 10) : 0;
                        altVerse = hdr[5] ? parseInt(hdr[5], 10) : 0;
                        hebGroupIdx = 0;
                        prevEndedWithSlash = false;
                        continue;
                    }
                }
                // Bare "1:1" chapter:verse header
                const bareHdr = trimmed.match(/^(\d+):(\d+)$/);
                if (bareHdr && curBook) {
                    curChap = parseInt(bareHdr[1], 10);
                    curVerse = parseInt(bareHdr[2], 10);
                    altChap = 0; altVerse = 0;
                    hebGroupIdx = 0; prevEndedWithSlash = false;
                    continue;
                }
            }

            if (!curBook || !curChap || !curVerse) continue;

            // Split into Column A (Hebrew MT) and Column B (Greek LXX)
            let colA = '', colB = '';
            if (rawLine.includes('\t')) {
                const tabIdx = rawLine.indexOf('\t');
                colA = rawLine.slice(0, tabIdx).trim();
                colB = rawLine.slice(tabIdx + 1).replace(/\t+/g, ' ').trim();
            } else {
                const multiSpace = rawLine.match(/^(\S.*?)\s{2,}(.+)$/);
                if (multiSpace) {
                    colA = multiSpace[1].trim();
                    colB = multiSpace[2].trim();
                } else {
                    // Single column line (could be Hebrew-only or Greek-only)
                    continue;
                }
            }

            // Collect CATSS text-critical notes ({...} or =retroversion)
            const notes = [];
            const braceNotesA = colA.match(/\{[^}]+\}/g);
            if (braceNotesA) notes.push(...braceNotesA);
            const braceNotesB = colB.match(/\{[^}]+\}/g);
            if (braceNotesB) notes.push(...braceNotesB);

            let mainA = colA;
            const eqMatch = colA.match(/=(.+)$/);
            if (eqMatch) {
                const retro = ccatHebrewToUnicode(eqMatch[1]);
                notes.push(retro ? `Vorlage: ${retro}` : `=${eqMatch[1].trim()}`);
                mainA = colA.slice(0, eqMatch.index).trim();
            }

            const isHebEmpty = !mainA || /^[-+.=~?]+$/.test(mainA.replace(/\{[^}]*\}/g, '').trim());
            const isGrkEmpty = !colB || /^[-+.=~?]+$/.test(colB.replace(/\{[^}]*\}/g, '').trim());

            const hebUni = isHebEmpty ? '' : ccatHebrewToUnicode(mainA);
            const hebKey = normalizeHebrewConsonants(hebUni);
            const endsWithSlash = !isHebEmpty && /\/\s*$/.test(mainA.replace(/\{[^}]*\}/g, '').trim());

            const grkList = isGrkEmpty ? [] : betacodeToGreekWords(colB);
            const grkDisp = grkList.map((x) => x.display).join(' ');
            const grkKeys = grkList.map((x) => x.key);

            if (!hebUni && !grkKeys.length) continue;

            let hg = -1;
            if (hebKey) {
                if (!prevEndedWithSlash && (hebGroupIdx > 0 || books[curBook]?.[curChap]?.[curVerse]?.some((r) => r.hg >= 0))) {
                    // Advance to next full Hebrew word group
                    const existing = books[curBook]?.[curChap]?.[curVerse] || [];
                    const maxHg = existing.reduce((mx, r) => Math.max(mx, r.hg), -1);
                    hg = maxHg + 1;
                } else {
                    const existing = books[curBook]?.[curChap]?.[curVerse] || [];
                    const maxHg = existing.reduce((mx, r) => Math.max(mx, r.hg), 0);
                    hg = maxHg;
                }
                hebGroupIdx = hg;
                prevEndedWithSlash = endsWithSlash;
            } else {
                // LXX plus line does not break an in-progress Hebrew prefix? Keep flag safe
            }

            let flag = '';
            if (!hebKey && grkKeys.length) flag = 'plus';
            else if (hebKey && !grkKeys.length) flag = 'minus';
            else if (eqMatch) flag = 'vorlage';

            const rowObj = {
                h: hebUni,
                hk: hebKey,
                hg,
                g: grkDisp,
                gk: grkKeys,
                f: flag,
                n: notes.join(' ')
            };

            pushRow(curBook, curChap, curVerse, rowObj);
            // If header carried a parenthetical alternate versification (e.g. Ps 110(109):1), index under both!
            if (altChap > 0 && (altChap !== curChap || (altVerse > 0 && altVerse !== curVerse))) {
                pushRow(curBook, altChap, altVerse || curVerse, rowObj);
            }
            rowCount++;
        }

        return { books, rowCount };
    }

    // --- 4. VERSIFICATION + VERSE ALIGNMENT RESOLUTION ---
    function mapLxxToEnglishRef(b, c, v) {
        if (b !== 19) return { b, c, v };
        if (c <= 8 || c >= 148) return { b, c, v };
        if (c === 9) return v <= 21 ? { b: 19, c: 9, v } : { b: 19, c: 10, v: v - 21 };
        if (c >= 10 && c <= 112) return { b: 19, c: c + 1, v };
        if (c === 113) return v <= 8 ? { b: 19, c: 114, v } : { b: 19, c: 115, v: v - 8 };
        if (c === 114) return { b: 19, c: 116, v };
        if (c === 115) return { b: 19, c: 116, v: v + 9 };
        if (c >= 116 && c <= 145) return { b: 19, c: c + 1, v };
        if (c === 146) return { b: 19, c: 147, v };
        if (c === 147) return { b: 19, c: 147, v: v + 11 };
        return { b, c, v };
    }

    function getCatssVerseRows(bookData, bookNum, lxxChap, lxxVerse) {
        if (!bookData) return null;
        // 1. Direct match (matches LXX versification or non-Psalm OT books)
        if (bookData[lxxChap] && bookData[lxxChap][lxxVerse]) return bookData[lxxChap][lxxVerse];
        // 2. Try MT/English versification (CATSS Psalms often keyed by MT Psalm number)
        const eng = mapLxxToEnglishRef(bookNum, lxxChap, lxxVerse);
        if (bookData[eng.c] && bookData[eng.c][eng.v]) return bookData[eng.c][eng.v];
        // 3. Superscription +/-1 verse fallback for Psalms
        if (bookNum === 19) {
            if (bookData[eng.c] && bookData[eng.c][eng.v - 1]) return bookData[eng.c][eng.v - 1];
            if (bookData[eng.c] && bookData[eng.c][eng.v + 1]) return bookData[eng.c][eng.v + 1];
        }
        return null;
    }

    // Order-preserving alignment of CATSS Greek tokens -> exact DOM indices in the Rahlfs 1935 LXX verse
    function alignCatssRowsToDomGreek(catssRows, domGreekKeys) {
        if (!catssRows || !catssRows.length) return { rowToDomIdxs: [], domIdxToRows: new Map() };

        const rowToDomIdxs = catssRows.map(() => []);
        const domIdxToRows = new Map();
        let cursor = 0;

        for (let rIdx = 0; rIdx < catssRows.length; rIdx++) {
            const gks = catssRows[rIdx].gk || [];
            for (let k = 0; k < gks.length; k++) {
                const target = gks[k];
                if (!target) continue;

                let matchedDom = -1;
                const lookMax = Math.min(domGreekKeys.length - 1, cursor + 5);

                // Exact match within small lookahead window
                for (let d = cursor; d <= lookMax; d++) {
                    if (domGreekKeys[d] === target) { matchedDom = d; break; }
                }
                // Prefix / elision / movable-nu fallback (e.g. εποιησε vs εποιησεν, δ vs δε)
                if (matchedDom === -1) {
                    const pLen = Math.min(3, target.length);
                    for (let d = cursor; d <= Math.min(domGreekKeys.length - 1, cursor + 3); d++) {
                        const cand = domGreekKeys[d];
                        if (!cand) continue;
                        if (
                            (target.length >= 3 && cand.startsWith(target.slice(0, pLen))) ||
                            (cand.length >= 3 && target.startsWith(cand.slice(0, Math.min(3, cand.length)))) ||
                            (target.length <= 2 && cand.startsWith(target[0]))
                        ) {
                            matchedDom = d;
                            break;
                        }
                    }
                }

                if (matchedDom !== -1) {
                    rowToDomIdxs[rIdx].push(matchedDom);
                    if (!domIdxToRows.has(matchedDom)) domIdxToRows.set(matchedDom, []);
                    domIdxToRows.get(matchedDom).push(rIdx);
                    cursor = matchedDom + 1;
                }
            }
        }
        return { rowToDomIdxs, domIdxToRows };
    }

    function getFullHebrewGroupInfo(catssRows, groupIdx) {
        if (groupIdx < 0) return null;
        const rows = catssRows.filter((r) => r.hg === groupIdx);
        if (!rows.length) return null;
        const parts = rows.map((r) => r.h).filter(Boolean);
        const fullDisplay = parts.join('').replace(/־(?=[^\s])/g, '');
        const fullConsonants = normalizeHebrewConsonants(fullDisplay);
        return { rows, parts, fullDisplay, fullConsonants };
    }

    // --- 5. LOCATE LEXFLOW'S BUILT-IN HEBREW SIDE-BY-SIDE WORDS (ZERO DOM MUTATION) ---
    function findHebrewWordRangesInPage(targetBook, targetChap, targetVerse, targetConsonants, targetGroupIdx) {
        const eng = mapLxxToEnglishRef(targetBook, targetChap, targetVerse);
        const candidates = [];

        // Scan visible elements outside #lfLxxDrawer that hold Hebrew Unicode text
        const hebRoots = [];
        const allVerseTagged = document.querySelectorAll(
            `[data-book-num="${eng.b}"][data-chapter-num="${eng.c}"][data-verse-num="${eng.v}"], ` +
            `[data-book="${eng.b}"][data-chapter="${eng.c}"][data-verse="${eng.v}"], ` +
            `[data-verse-num="${eng.v}"], [data-verse="${eng.v}"]`
        );
        allVerseTagged.forEach((el) => {
            if (el.closest('#lfLxxDrawer, #lfOtExpOverlay, #lfFlowModalOverlay')) return;
            if (/[\u05D0-\u05EA]/.test(el.textContent || '')) {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) hebRoots.push(el);
            }
        });

        // Fallback: if Hebrew side-by-side pane doesn't use data-verse attributes, scan visible Hebrew containers by verse number
        if (!hebRoots.length) {
            const containers = document.querySelectorAll('div, p, li, tr, span');
            for (let i = 0; i < containers.length; i++) {
                const el = containers[i];
                if (el.closest('#lfLxxDrawer, #lfOtExpOverlay, #lfFlowModalOverlay, script, style')) continue;
                if (el.children.length > 40) continue;
                const txt = el.textContent || '';
                if (!/[\u05D0-\u05EA]/.test(txt) || txt.length > 900) continue;
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                const leadNum = txt.trim().match(/^(?:v\.?\s*)?(\d{1,3})\b/);
                if (leadNum && parseInt(leadNum[1], 10) === eng.v) {
                    hebRoots.push(el);
                }
            }
        }

        if (!hebRoots.length) return [];

        // Collect every Hebrew word Range (splitting on spaces & Maqqef ־) inside the matched verse container(s)
        const hebTokens = [];
        const seenNodes = new Set();
        hebRoots.forEach((root) => {
            const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = tw.nextNode())) {
                if (seenNodes.has(node)) continue;
                seenNodes.add(node);
                const val = node.nodeValue || '';
                if (!/[\u05D0-\u05EA]/.test(val)) continue;
                const re = /[\u0591-\u05F4]+/g;
                let m;
                while ((m = re.exec(val)) !== null) {
                    // Split further on Maqqef (\u05BE) if needed, keeping full chunk too
                    const chunk = m[0];
                    const cons = normalizeHebrewConsonants(chunk);
                    if (!cons) continue;
                    hebTokens.push({
                        raw: chunk,
                        cons,
                        node,
                        start: m.index,
                        end: m.index + chunk.length,
                        idx: hebTokens.length
                    });
                }
            }
        });

        if (!hebTokens.length || !targetConsonants) return [];

        // Score by exact consonantal match + positional proximity to targetGroupIdx
        for (let i = 0; i < hebTokens.length; i++) {
            const t = hebTokens[i];
            let score = 0;
            if (t.cons === targetConsonants) score = 10;
            else if (t.cons.includes(targetConsonants) && targetConsonants.length >= 2) score = 7;
            else if (targetConsonants.includes(t.cons) && t.cons.length >= 2) score = 6;
            if (score > 0) {
                const dist = targetGroupIdx >= 0 ? Math.abs(i - targetGroupIdx) : 0;
                candidates.push({ tok: t, score: score - dist * 0.35 });
            }
        }

        if (!candidates.length) return [];
        candidates.sort((a, b) => b.score - a.score);
        const best = candidates[0].tok;
        try {
            const r = document.createRange();
            r.setStart(best.node, best.start);
            r.setEnd(best.node, best.end);
            return [{ range: r, raw: best.raw }];
        } catch (e) {
            return [];
        }
    }

    function setHebrewHighlight(kind, rangeObjs) {
        const name = kind === 'pin' ? 'lf-catss-heb-pin' : 'lf-catss-heb-hover';
        if (supportsCssHighlights) {
            if (!rangeObjs || !rangeObjs.length) CSS.highlights.delete(name);
            else {
                try { CSS.highlights.set(name, new Highlight(...rangeObjs.map((x) => x.range))); } catch (e) {}
            }
        }
    }

    // --- 6. BIDIRECTIONAL SYNC: LXX WORD <-> HEBREW SIDE-BY-SIDE & INSPECTOR ---
    function getDrawerBookChap() {
        const bSel = document.getElementById('lfLxxBookSel');
        const cSel = document.getElementById('lfLxxChapSel');
        return {
            bookNum: bSel ? parseInt(bSel.value, 10) : 0,
            chapNum: cSel ? parseInt(cSel.value, 10) : 0
        };
    }

    function isSyncHighlightEnabled() {
        const btn = document.getElementById('lfLxxCrossHlBtn');
        return !btn || btn.classList.contains('active');
    }

    async function handleLxxWordInteraction(wordEl, mode) {
        const verseRow = wordEl.closest('.lf-lxx-verse-row');
        if (!verseRow) return;
        const { bookNum, chapNum } = getDrawerBookChap();
        const lxxVerse = parseInt(verseRow.dataset.lxxVerse || '0', 10);
        if (!bookNum || !chapNum || !lxxVerse) return;

        const bookData = await getCatssBook(bookNum);
        if (!bookData) return;

        const catssRows = getCatssVerseRows(bookData, bookNum, chapNum, lxxVerse);
        if (!catssRows || !catssRows.length) return;

        const wordEls = Array.from(verseRow.querySelectorAll('.lf-lxx-word'));
        const domIdx = wordEls.indexOf(wordEl);
        if (domIdx < 0) return;

        const domGreekKeys = wordEls.map((el) => normalizeGreek(el.querySelector('.lf-lxx-grk')?.textContent || ''));
        const { rowToDomIdxs, domIdxToRows } = alignCatssRowsToDomGreek(catssRows, domGreekKeys);
        const matchedRowIdxs = domIdxToRows.get(domIdx) || [];
        if (!matchedRowIdxs.length) {
            if (mode === 'hover') setHebrewHighlight('hover', []);
            return;
        }

        const primaryRow = catssRows[matchedRowIdxs[0]];
        const groupInfo = primaryRow.hg >= 0 ? getFullHebrewGroupInfo(catssRows, primaryRow.hg) : null;

        // Highlight sibling Greek words translated from the SAME Hebrew word (e.g. ὁ + θεὸς from אֱלֹהִים)
        const sibCls = mode === 'pin' ? 'catss-heb-sibling-pin' : 'catss-heb-sibling-hover';
        document.querySelectorAll(`.${sibCls}`).forEach((el) => el.classList.remove(sibCls));
        if (groupInfo) {
            catssRows.forEach((r, ri) => {
                if (r.hg === primaryRow.hg) {
                    (rowToDomIdxs[ri] || []).forEach((di) => {
                        if (wordEls[di]) wordEls[di].classList.add(sibCls);
                    });
                }
            });
        }

        // Sync-highlight exact Hebrew word in LexFlow's Side-by-Side Hebrew pane
        let matchedHebSpans = [];
        if (isSyncHighlightEnabled() && groupInfo && groupInfo.fullConsonants) {
            matchedHebSpans = findHebrewWordRangesInPage(bookNum, chapNum, lxxVerse, groupInfo.fullConsonants, primaryRow.hg);
            setHebrewHighlight(mode, matchedHebSpans);
        } else if (mode === 'hover') {
            setHebrewHighlight('hover', []);
        }

        // On click (pin), inject the Exact CATSS Hebrew Alignment card into the LXX bottom inspector
        if (mode === 'pin') {
            const inspector = document.getElementById('lfLxxInspector');
            if (inspector) {
                setTimeout(() => {
                    const prev = inspector.querySelector('#lfCatssAlignBanner');
                    if (prev) prev.remove();

                    const banner = document.createElement('div');
                    banner.id = 'lfCatssAlignBanner';
                    banner.className = 'lf-catss-align-banner';

                    if (primaryRow.f === 'plus') {
                        banner.innerHTML = `
                            <span class="lf-catss-flag plus">+ LXX Plus</span>
                            <span style="font-size:12px;color:#334155;">No direct Masoretic Hebrew equivalent in CATSS alignment${primaryRow.n ? ` · <em>${escapeHtml(primaryRow.n)}</em>` : ''}</span>
                        `;
                    } else {
                        const pointedHeb = matchedHebSpans.length ? matchedHebSpans[0].raw : (groupInfo ? groupInfo.fullDisplay : primaryRow.h);
                        const partDetail = groupInfo && groupInfo.parts.length > 1
                            ? ` <span style="font-size:11px;color:#64748b;">(exact element: <span dir="rtl" style="font-family:'SBL Hebrew','Ezra SIL',serif;font-size:14px;color:#0f172a;">${escapeHtml(primaryRow.h)}</span>)</span>`
                            : '';
                        banner.innerHTML = `
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                    <span class="lf-catss-flag exact">MT ↔ LXX Exact</span>
                                    <span dir="rtl" style="font-family:'SBL Hebrew','Ezra SIL','Times New Roman',serif;font-size:21px;font-weight:700;color:#7c2d12;line-height:1.2;">${escapeHtml(pointedHeb)}</span>
                                    ${partDetail}
                                </div>
                                ${primaryRow.n ? `<span style="font-size:11px;color:#9a3412;font-style:italic;">${escapeHtml(primaryRow.n)}</span>` : ''}
                            </div>
                        `;
                    }
                    inspector.appendChild(banner);
                }, 0);
            }
        }
    }

    // Reverse direction: Hover or Click a HEBREW word in LexFlow's Side-by-Side pane -> light up EXACT Greek LXX word(s)
    let hebHoverRaf = 0;
    let lastHebSig = '';

    async function handlePageHebrewInteraction(clientX, clientY, isPinClick) {
        const drawer = document.getElementById('lfLxxDrawer');
        if (!drawer || !drawer.classList.contains('open') || !isSyncHighlightEnabled()) return;

        const { bookNum, chapNum } = getDrawerBookChap();
        if (!bookNum || !chapNum || !cachedBookNums.has(bookNum)) return;

        let caretRange = null;
        if (document.caretRangeFromPoint) caretRange = document.caretRangeFromPoint(clientX, clientY);
        else if (document.caretPositionFromPoint) {
            const p = document.caretPositionFromPoint(clientX, clientY);
            if (p && p.offsetNode) {
                caretRange = document.createRange();
                caretRange.setStart(p.offsetNode, p.offset);
            }
        }
        if (!caretRange || !caretRange.startContainer || caretRange.startContainer.nodeType !== 3) return;

        const textNode = caretRange.startContainer;
        if (textNode.parentElement && textNode.parentElement.closest('#lfLxxDrawer')) return;
        const val = textNode.nodeValue || '';
        if (!/[\u05D0-\u05EA]/.test(val)) return;

        const off = caretRange.startOffset;
        let s = off, e = off;
        while (s > 0 && /[\u0591-\u05F4]/.test(val[s - 1])) s--;
        while (e < val.length && /[\u0591-\u05F4]/.test(val[e])) e++;
        const rawHeb = val.slice(s, e);
        const consKey = normalizeHebrewConsonants(rawHeb);
        if (!consKey) return;

        const sig = `${bookNum}_${chapNum}_${s}_${consKey}`;
        if (!isPinClick && sig === lastHebSig) return;
        lastHebSig = sig;

        // Detect verse number from ancestor data attribute or leading number
        let verseNum = 0;
        let cur = textNode.parentElement;
        while (cur && cur !== document.body) {
            const vAttr = cur.dataset && (cur.dataset.verseNum || cur.dataset.verse);
            if (vAttr && /^\d+$/.test(vAttr)) { verseNum = parseInt(vAttr, 10); break; }
            const txt = (cur.textContent || '').trim();
            if (txt.length < 900) {
                const m = txt.match(/^(?:v\.?\s*)?(\d{1,3})\b/);
                if (m && cur.querySelectorAll('div, p').length <= 4) { verseNum = parseInt(m[1], 10); break; }
            }
            cur = cur.parentElement;
        }
        if (!verseNum) return;

        const bookData = await getCatssBook(bookNum);
        const catssRows = getCatssVerseRows(bookData, bookNum, chapNum, verseNum);
        if (!catssRows || !catssRows.length) return;

        // Find matching Hebrew group in CATSS rows
        const groupMap = new Map();
        catssRows.forEach((r, ri) => {
            if (r.hg < 0) return;
            if (!groupMap.has(r.hg)) groupMap.set(r.hg, []);
            groupMap.get(r.hg).push(ri);
        });

        let bestGroup = -1;
        let bestScore = 0;
        groupMap.forEach((rowIdxs, hg) => {
            const info = getFullHebrewGroupInfo(catssRows, hg);
            if (!info) return;
            let sc = 0;
            if (info.fullConsonants === consKey) sc = 10;
            else if (info.fullConsonants.includes(consKey) && consKey.length >= 2) sc = 7;
            else if (consKey.includes(info.fullConsonants) && info.fullConsonants.length >= 2) sc = 6;
            if (sc > bestScore) { bestScore = sc; bestGroup = hg; }
        });

        if (bestGroup < 0) return;

        // Highlight hovered/clicked Hebrew word in page
        try {
            const hr = document.createRange();
            hr.setStart(textNode, s);
            hr.setEnd(textNode, e);
            setHebrewHighlight(isPinClick ? 'pin' : 'hover', [{ range: hr, raw: rawHeb }]);
        } catch (err) {}

        // Highlight exact translated Greek word(s) inside #lfLxxDrawer
        const body = document.getElementById('lfLxxDrawerBody');
        if (!body) return;
        const verseRow = body.querySelector(`.lf-lxx-verse-row[data-lxx-verse="${verseNum}"]`);
        if (!verseRow) return;

        const wordEls = Array.from(verseRow.querySelectorAll('.lf-lxx-word'));
        const domGreekKeys = wordEls.map((el) => normalizeGreek(el.querySelector('.lf-lxx-grk')?.textContent || ''));
        const { rowToDomIdxs } = alignCatssRowsToDomGreek(catssRows, domGreekKeys);

        const cls = isPinClick ? 'catss-heb-sibling-pin' : 'catss-heb-sibling-hover';
        body.querySelectorAll(`.${cls}`).forEach((el) => el.classList.remove(cls));

        const matchedGrkEls = [];
        const groupRowIdxs = groupMap.get(bestGroup) || [];
        groupRowIdxs.forEach((ri) => {
            (rowToDomIdxs[ri] || []).forEach((di) => {
                if (wordEls[di]) {
                    wordEls[di].classList.add(cls);
                    matchedGrkEls.push(wordEls[di]);
                }
            });
        });

        if (isPinClick && matchedGrkEls.length) {
            matchedGrkEls[0].click();
            const br = body.getBoundingClientRect();
            const vr = verseRow.getBoundingClientRect();
            if (vr.top < br.top || vr.bottom > br.bottom) {
                verseRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
        }
    }

    // --- 7. INLINE MT <-> LXX PARALLEL TABLE VIEW INSIDE THE DRAWER ---
    async function renderParallelTableView() {
        const body = document.getElementById('lfLxxDrawerBody');
        if (!body) return;
        const { bookNum, chapNum } = getDrawerBookChap();
        const bookData = await getCatssBook(bookNum);

        if (!bookData) {
            body.innerHTML = `
                <div style="text-align:center;padding:28px 14px;">
                    <strong style="font-size:14.5px;color:#7c2d12;">No CATSS Alignment Loaded for ${escapeHtml(OT_BOOK_NAMES[bookNum] || 'this book')}</strong>
                    <p style="font-size:12.5px;color:#475569;margin:8px 0 14px;line-height:1.5;">
                        Click <strong>MT↔LXX</strong> above to import the free official CATSS <code>.par</code> file for ${escapeHtml(OT_BOOK_NAMES[bookNum] || 'this book')} (or all 39 books at once).
                    </p>
                    <button type="button" class="lf-lxx-btn teal" id="lfCatssOpenImpFromTable">Open MT↔LXX Importer</button>
                </div>
            `;
            const b = body.querySelector('#lfCatssOpenImpFromTable');
            if (b) b.onclick = () => openCatssManagerModal();
            return;
        }

        const chapData = bookData[chapNum] || bookData[mapLxxToEnglishRef(bookNum, chapNum, 1).c];
        if (!chapData) {
            body.innerHTML = `<div style="padding:24px;text-align:center;color:#64748b;">Chapter ${chapNum} not found in cached CATSS alignment.</div>`;
            return;
        }

        const verses = Object.keys(chapData).map((k) => parseInt(k, 10)).sort((a, b) => a - b);
        const frag = document.createDocumentFragment();

        verses.forEach((vNum) => {
            const rows = chapData[vNum] || [];
            const card = document.createElement('div');
            card.className = 'lf-catss-vblock';
            const rowsHtml = rows.map((r) => {
                const flagHtml = r.f === 'plus'
                    ? '<span class="lf-catss-flag plus">+ LXX</span>'
                    : r.f === 'minus'
                    ? '<span class="lf-catss-flag minus">− MT</span>'
                    : r.f === 'vorlage'
                    ? '<span class="lf-catss-flag vorlage">Vorlage</span>'
                    : '';
                return `
                    <tr>
                        <td dir="rtl" class="lf-catss-col-heb">${escapeHtml(r.h || '—')}</td>
                        <td class="lf-catss-col-grk">${escapeHtml(r.g || '—')}</td>
                        <td class="lf-catss-col-note">${flagHtml}${r.n ? ` <span>${escapeHtml(r.n)}</span>` : ''}</td>
                    </tr>
                `;
            }).join('');

            card.innerHTML = `
                <div class="lf-catss-vhead">${escapeHtml(OT_BOOK_NAMES[bookNum] || '')} ${chapNum}:${vNum}</div>
                <table class="lf-catss-table">
                    <thead><tr><th style="text-align:right;">Hebrew (MT)</th><th>Greek (LXX)</th><th>Notes</th></tr></thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            `;
            frag.appendChild(card);
        });

        body.innerHTML = '';
        body.appendChild(frag);
    }

    // --- 8. CATSS PARALLEL IMPORTER & STATUS MODAL ---
    function openCatssManagerModal() {
        ensureCatssStyles();
        let overlay = document.getElementById('lfCatssModalOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'lfCatssModalOverlay';
            overlay.className = 'modal';
            overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.remove('open'); });
            document.body.appendChild(overlay);
        }

        const loadedList = Array.from(cachedBookNums).sort((a, b) => a - b).map((n) => OT_BOOK_NAMES[n]).join(', ');

        overlay.innerHTML = `
            <div class="lf-catss-modal-card">
                <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;background:#fff7ed;border-bottom:1px solid #fed7aa;">
                    <div>
                        <strong style="font-size:15.5px;color:#7c2d12;">Exact Hebrew (MT) ↔ Greek (LXX) Word Alignment</strong>
                        <div style="font-size:11.5px;color:#9a3412;">CATSS Parallel Database (Tov &amp; Kraft, UPenn CCAT) · Offline IndexedDB</div>
                    </div>
                    <button type="button" class="lf-lxx-btn" id="lfCatssCloseBtn">✕</button>
                </div>
                <div style="padding:16px 18px 20px;display:flex;flex-direction:column;gap:12px;font-size:13px;color:#1e293b;overflow-y:auto;">
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;line-height:1.55;">
                        <strong>Step 1 — Free Non-Commercial Official Files:</strong><br/>
                        Open UPenn CCAT’s official <a href="${CCAT_PARALLEL_URL}" target="_blank" rel="noopener" style="color:#0f766e;font-weight:700;">CATSS Parallel Directory</a> and save any <code>.par</code> book files you want (e.g., <code>01.Genesis.par</code>, <code>19.Psalms.par</code>, <code>23.Isaiah.par</code>, or all 39 books). For personal/ministry use, please review the <a href="${CCAT_DECLARATION_URL}" target="_blank" rel="noopener" style="color:#0f766e;font-weight:600;">CCAT User Declaration</a>.
                    </div>
                    <div style="background:#f0fdfa;border:1.5px dashed #14b8a6;border-radius:10px;padding:16px;text-align:center;">
                        <strong style="color:#0f766e;display:block;margin-bottom:6px;">Step 2 — Import &amp; Cache Offline in LexFlow</strong>
                        <div style="font-size:12px;color:#475569;margin-bottom:12px;">Select one <code>.par</code> file, all 39 <code>.par</code> files at once, or a <code>.zip</code> archive.</div>
                        <input type="file" id="lfCatssFileInput" accept=".par,.txt,.zip" multiple style="display:none;" />
                        <button type="button" class="lf-lxx-btn teal" id="lfCatssPickFilesBtn" style="padding:8px 16px;font-size:13px;">⬆ Select CATSS .par / .zip File(s)</button>
                        <div id="lfCatssImportStatus" style="margin-top:10px;font-size:12px;color:#0f766e;font-weight:600;"></div>
                    </div>
                    <div style="font-size:12px;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 13px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                            <strong>Cached Alignment Books (${cachedBookNums.size} / 39):</strong>
                            ${cachedBookNums.size > 0 ? '<button type="button" class="lf-lxx-btn" id="lfCatssWipeBtn" style="font-size:11px;color:#be123c;">Clear Cache</button>' : ''}
                        </div>
                        <div style="line-height:1.45;color:#64748b;">${loadedList ? escapeHtml(loadedList) : 'None loaded yet. Once imported, hovering or clicking any Greek LXX word or Hebrew Side-by-Side word highlights its exact counterpart.'}</div>
                    </div>
                </div>
            </div>
        `;

        overlay.querySelector('#lfCatssCloseBtn').onclick = () => overlay.classList.remove('open');
        const fileInput = overlay.querySelector('#lfCatssFileInput');
        const statusEl = overlay.querySelector('#lfCatssImportStatus');
        overlay.querySelector('#lfCatssPickFilesBtn').onclick = () => fileInput.click();

        const wipeBtn = overlay.querySelector('#lfCatssWipeBtn');
        if (wipeBtn) {
            wipeBtn.onclick = async () => {
                if (!confirm('Clear all cached CATSS Hebrew-Greek alignments?')) return;
                await idbClearAll();
                await refreshCachedBookList();
                openCatssManagerModal();
            };
        }

        fileInput.onchange = async (e) => {
            const picked = Array.from(e.target.files || []);
            if (!picked.length) return;
            statusEl.style.color = '#0f766e';
            statusEl.textContent = `Reading ${picked.length} file(s)...`;

            let totalBooksSaved = 0;
            let totalRows = 0;
            try {
                for (let i = 0; i < picked.length; i++) {
                    const f = picked[i];
                    const items = /\.zip$/i.test(f.name)
                        ? await unzipParFilesFromBuffer(await f.arrayBuffer())
                        : [{ fileName: f.name, text: await f.text() }];

                    for (let j = 0; j < items.length; j++) {
                        statusEl.textContent = `Parsing ${items[j].fileName}...`;
                        const parsed = parseCatssParText(items[j].text, items[j].fileName);
                        const bNums = Object.keys(parsed.books).map((k) => parseInt(k, 10));
                        for (let bi = 0; bi < bNums.length; bi++) {
                            const bNum = bNums[bi];
                            await idbPut(IDB_STORE, bNum, parsed.books[bNum]);
                            catssMemCache.set(bNum, parsed.books[bNum]);
                            totalBooksSaved++;
                        }
                        totalRows += parsed.rowCount;
                    }
                }
                await refreshCachedBookList();
                statusEl.textContent = `✓ Imported ${totalBooksSaved} book(s) (${totalRows.toLocaleString()} exact MT↔LXX alignments) offline!`;
                if (tableModeActive) renderParallelTableView();
                setTimeout(() => openCatssManagerModal(), 900);
            } catch (err) {
                statusEl.style.color = '#be123c';
                statusEl.textContent = `Import error: ${err.message}`;
            }
        };

        overlay.classList.add('open');
    }

    // --- 9. STYLES, CONTROLS INJECTION & KUDOS ATTRIBUTION ---
    function ensureCatssStyles() {
        if (document.getElementById('lfCatssParallelStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfCatssParallelStyles';
        st.textContent = `
            ::highlight(lf-catss-heb-hover) {
                background-color: rgba(251, 146, 60, 0.42);
                color: inherit;
            }
            ::highlight(lf-catss-heb-pin) {
                background-color: rgba(234, 88, 12, 0.30);
                color: inherit;
            }
            .lf-lxx-word.catss-heb-sibling-hover {
                background: #ffedd5 !important;
                box-shadow: 0 0 0 1.5px #f97316;
            }
            .lf-lxx-word.catss-heb-sibling-pin {
                background: #fed7aa !important;
                box-shadow: 0 0 0 1.5px #ea580c;
            }
            .lf-catss-align-banner {
                margin-top: 8px; padding: 7px 10px; border-radius: 8px;
                background: #fff7ed; border: 1px solid #fdba74;
            }
            .lf-catss-flag {
                display: inline-block; font-size: 10px; font-weight: 800; text-transform: uppercase;
                letter-spacing: 0.04em; padding: 1.5px 7px; border-radius: 999px;
            }
            .lf-catss-flag.exact { background: #ffedd5; color: #9a3412; border: 1px solid #fdba74; }
            .lf-catss-flag.plus { background: #ccfbf1; color: #0f766e; border: 1px solid #5eead4; }
            .lf-catss-flag.minus { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
            .lf-catss-flag.vorlage { background: #ede9fe; color: #5b21b6; border: 1px solid #c4b5fd; }
            #lfCatssModalOverlay {
                position: fixed; inset: 0; z-index: 100050;
                background: rgba(15, 23, 42, 0.54); backdrop-filter: blur(4px);
                display: none; align-items: center; justify-content: center; padding: 18px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #lfCatssModalOverlay.open { display: flex; }
            .lf-catss-modal-card {
                width: min(620px, 95vw); max-height: 86vh; background: #ffffff;
                border-radius: 16px; border: 1.5px solid #fdba74; overflow: hidden;
                box-shadow: 0 24px 64px rgba(15, 23, 42, 0.35);
                display: flex; flex-direction: column;
            }
            .lf-catss-vblock { margin-bottom: 14px; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; }
            .lf-catss-vhead {
                background: #f8fafc; padding: 5px 10px; font-size: 11.5px; font-weight: 800;
                color: #0f766e; border-bottom: 1px solid #e2e8f0;
            }
            .lf-catss-table { width: 100%; border-collapse: collapse; font-size: 13px; }
            .lf-catss-table th {
                font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em;
                color: #64748b; background: #ffffff; padding: 4px 8px; border-bottom: 1px solid #f1f5f9; text-align: left;
            }
            .lf-catss-table td { padding: 5px 8px; border-bottom: 1px solid #f8fafc; vertical-align: middle; }
            .lf-catss-table tr:hover td { background: #fff7ed; }
            .lf-catss-col-heb { font-family: "SBL Hebrew", "Ezra SIL", "Times New Roman", serif; font-size: 18px; color: #7c2d12; text-align: right; width: 34%; }
            .lf-catss-col-grk { font-family: "SBL Greek", "Gentium Plus", Georgia, serif; font-size: 16px; color: #0f172a; width: 38%; }
            .lf-catss-col-note { font-size: 11px; color: #64748b; width: 28%; }
            #lfCatssKudosCard {
                margin-top: 10px; padding: 13px 15px; border-radius: 12px;
                border: 1.5px solid rgba(234, 88, 12, 0.30);
                background: linear-gradient(135deg, rgba(255, 247, 237, 0.95) 0%, rgba(254, 243, 199, 0.72) 100%);
                color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; text-align: left;
            }
            #lfCatssKudosCard a { color: #9a3412; font-weight: 600; text-decoration: underline; }
        `;
        document.head.appendChild(st);
    }

    function updateCatssStatusBadges() {
        const mgrBtn = document.getElementById('lfCatssMgrBtn');
        if (mgrBtn) {
            mgrBtn.textContent = cachedBookNums.size > 0 ? `MT↔LXX (${cachedBookNums.size})` : 'MT↔LXX';
            mgrBtn.classList.toggle('active', cachedBookNums.size > 0);
        }
    }

    function injectDrawerCatssControls() {
        const controls = document.querySelector('#lfLxxDrawer .lf-lxx-controls');
        if (!controls || document.getElementById('lfCatssMgrBtn')) return;
        ensureCatssStyles();

        const mgrBtn = document.createElement('button');
        mgrBtn.type = 'button';
        mgrBtn.id = 'lfCatssMgrBtn';
        mgrBtn.className = 'lf-lxx-btn';
        mgrBtn.title = 'Load official CATSS Parallel MT–LXX alignment (.par / .zip) for exact Hebrew-Greek word linking';
        mgrBtn.textContent = cachedBookNums.size > 0 ? `MT↔LXX (${cachedBookNums.size})` : 'MT↔LXX';
        mgrBtn.classList.toggle('active', cachedBookNums.size > 0);
        mgrBtn.onclick = () => openCatssManagerModal();

        const tblBtn = document.createElement('button');
        tblBtn.type = 'button';
        tblBtn.id = 'lfCatssTableBtn';
        tblBtn.className = 'lf-lxx-btn';
        tblBtn.title = 'Toggle line-by-line Hebrew (MT) ↔ Greek (LXX) alignment table';
        tblBtn.textContent = 'Table';
        tblBtn.onclick = () => {
            tableModeActive = !tableModeActive;
            tblBtn.classList.toggle('active', tableModeActive);
            if (tableModeActive) {
                renderParallelTableView();
            } else {
                const cSel = document.getElementById('lfLxxChapSel');
                if (cSel) cSel.dispatchEvent(new Event('change'));
            }
        };

        controls.appendChild(mgrBtn);
        controls.appendChild(tblBtn);

        // Keep Table view in sync when book/chapter changes
        const bSel = document.getElementById('lfLxxBookSel');
        const cSel = document.getElementById('lfLxxChapSel');
        if (bSel) bSel.addEventListener('change', () => { if (tableModeActive) setTimeout(renderParallelTableView, 60); });
        if (cSel) cSel.addEventListener('change', () => { if (tableModeActive) setTimeout(renderParallelTableView, 60); });

        // Delegate hover & click on Greek words inside #lfLxxDrawerBody for exact CATSS Hebrew alignment
        const body = document.getElementById('lfLxxDrawerBody');
        if (body && !body.__lfCatssBound) {
            body.__lfCatssBound = true;
            body.addEventListener('mouseover', (e) => {
                const w = e.target && e.target.closest && e.target.closest('.lf-lxx-word');
                if (w) handleLxxWordInteraction(w, 'hover');
            });
            body.addEventListener('mouseleave', () => {
                setHebrewHighlight('hover', []);
                document.querySelectorAll('.catss-heb-sibling-hover').forEach((el) => el.classList.remove('catss-heb-sibling-hover'));
            });
            body.addEventListener('click', (e) => {
                const w = e.target && e.target.closest && e.target.closest('.lf-lxx-word');
                if (w) handleLxxWordInteraction(w, 'pin');
            });
        }
    }

    function injectCatssKudosCard() {
        const lxxCard = document.getElementById('lfLxxKudosCard');
        if (!lxxCard || document.getElementById('lfCatssKudosCard')) return;
        ensureCatssStyles();

        const card = document.createElement('div');
        card.id = 'lfCatssKudosCard';
        card.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <strong style="font-size:14px;color:#7c2d12;">א↔α Parallel Aligned MT–LXX Database (CATSS)</strong>
                <span style="font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:#ffedd5;color:#9a3412;border:1px solid #fdba74;">Non-Commercial Scholarly Data</span>
            </div>
            <p style="margin:0 0 6px;font-size:12.5px;line-height:1.5;color:#334155;">
                Exact word-for-word Hebrew (Masoretic Text) to Greek (Septuagint) alignment powered by the
                <a href="${CCAT_PARALLEL_URL}" target="_blank" rel="noopener">CATSS Parallel Aligned Hebrew–Greek Jewish Scriptures</a>
                directed by <strong>Emanuel Tov</strong> (Jerusalem) and <strong>Robert A. Kraft</strong> (Philadelphia) via
                <strong>CCAT</strong> (Center for Computer Analysis of Texts, University of Pennsylvania).
            </p>
            <p style="margin:0;font-size:11.5px;line-height:1.45;color:#475569;">
                With gratitude to <strong>TLG (Thesaurus Linguae Graecae)</strong> and <strong>UBS (United Bible Societies)</strong> for derivative permissions. Imported locally by the user for free, non-commercial biblical study.
            </p>
        `;
        lxxCard.insertAdjacentElement('afterend', card);
    }

    function bindPageHebrewListeners() {
        if (window.__lfCatssPageHebBound) return;
        window.__lfCatssPageHebBound = true;

        document.addEventListener('mousemove', (e) => {
            const drawer = document.getElementById('lfLxxDrawer');
            if (!drawer || !drawer.classList.contains('open') || !cachedBookNums.size) return;
            if (e.target && e.target.closest && e.target.closest('#lfLxxDrawer')) return;
            const x = e.clientX, y = e.clientY;
            if (hebHoverRaf) return;
            hebHoverRaf = requestAnimationFrame(() => {
                hebHoverRaf = 0;
                handlePageHebrewInteraction(x, y, false);
            });
        }, { passive: true });

        document.addEventListener('click', (e) => {
            const drawer = document.getElementById('lfLxxDrawer');
            if (!drawer || !drawer.classList.contains('open') || !cachedBookNums.size) return;
            if (e.target && e.target.closest && e.target.closest('#lfLxxDrawer')) return;
            handlePageHebrewInteraction(e.clientX, e.clientY, true);
        }, true);
    }

    function initCatssAddon() {
        ensureCatssStyles();
        refreshCachedBookList();
        bindPageHebrewListeners();
        injectDrawerCatssControls();
        injectCatssKudosCard();

        if (document.body && typeof MutationObserver !== 'undefined') {
            let catssObsTimer = 0;
            const obs = new MutationObserver(() => {
                if (catssObsTimer) return;
                catssObsTimer = setTimeout(() => {
                    catssObsTimer = 0;
                    injectDrawerCatssControls();
                    injectCatssKudosCard();
                }, 320);
            });
            obs.observe(document.body, { childList: true, subtree: false });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCatssAddon);
    } else {
        initCatssAddon();
    }
})();

	/* === LEXFLOW FIX: NATIVE KUDOS CARDS (ELIRAN WONG + CATSS) === */
(function () {
    const REPO_URL = 'https://github.com/eliranwong/LXX-Rahlfs-1935';
    const CCAT_URL = 'https://ccat.sas.upenn.edu/gopher/text/religion/biblical/parallel/';

    function createNativeCreditCards() {
        const cardStyle = [
            'background:rgba(255,255,255,0.92)',
            'border:1.5px solid rgba(148,163,184,0.34)',
            'border-radius:14px',
            'padding:16px 18px',
            'box-shadow:0 2px 10px rgba(15,23,42,0.05)',
            'text-align:left',
            'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
            'box-sizing:border-box'
        ].join(';');

        const lxxCard = document.createElement('div');
        lxxCard.id = 'lfKudosLxxCardNative';
        lxxCard.style.cssText = cardStyle;
        lxxCard.innerHTML = `
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:4px;">
                <strong style="font-size:15px;color:#0f172a;line-height:1.3;">Tagged Septuagint (LXX — Rahlfs 1935)</strong>
                <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer" style="flex-shrink:0;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:#ccfbf1;color:#0f766e;text-decoration:none;white-space:nowrap;">GitHub ↗</a>
            </div>
            <div style="font-size:12.5px;font-weight:600;color:#0f766e;margin-bottom:8px;">
                Eliran Wong (LXX-Rahlfs-1935) &amp; <a href="https://marvel.bible/" target="_blank" rel="noopener noreferrer" style="color:#0f766e;text-decoration:underline;">Marvel.Bible</a> • Open-Source Greek OT
            </div>
            <p style="margin:0;font-size:13px;line-height:1.55;color:#334155;">
                Provides the accented Rahlfs 1935 Greek Septuagint text, lexemes, English glosses, Strong’s mappings, and SBL transliteration—built upon Alfred Rahlfs’ critical text, CATSS/CCAT morphological tagging, and James Tauber’s morphology patches.
            </p>
        `;

        const catssCard = document.createElement('div');
        catssCard.id = 'lfKudosCatssCardNative';
        catssCard.style.cssText = cardStyle;
        catssCard.innerHTML = `
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:4px;">
                <strong style="font-size:15px;color:#0f172a;line-height:1.3;">Parallel Aligned MT–LXX Database (CATSS)</strong>
                <a href="${CCAT_URL}" target="_blank" rel="noopener noreferrer" style="flex-shrink:0;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:#ffedd5;color:#9a3412;text-decoration:none;white-space:nowrap;">UPenn CCAT ↗</a>
            </div>
            <div style="font-size:12.5px;font-weight:600;color:#b45309;margin-bottom:8px;">
                Emanuel Tov, Robert A. Kraft &amp; CCAT (UPenn) • Non-Commercial Scholarship
            </div>
            <p style="margin:0;font-size:13px;line-height:1.55;color:#334155;">
                Provides the exact word-for-word Hebrew (Masoretic Text) to Greek (Septuagint) parallel alignment database, with gratitude to TLG (Thesaurus Linguae Graecae) and UBS (United Bible Societies). Imported locally by users for free, non-commercial study.
            </p>
        `;

        return { lxxCard, catssCard };
    }

    function findGrammarCard() {
        const nodes = document.querySelectorAll('h1, h2, h3, h4, h5, strong, div, p, span');
        let heading = null;
        for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            if (el.closest('#lfLxxDrawer, #lfFlowModalOverlay, #lfOtExpOverlay, #lfCatssModalOverlay, script, style')) continue;
            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            if (/^Online Biblical Grammar & Layperson Pedagogy Resources$/i.test(txt)) {
                if (!heading || heading.contains(el)) heading = el;
            }
        }
        if (!heading) return null;

        let cur = heading.parentElement;
        while (cur && cur !== document.body) {
            const txt = cur.textContent || '';
            if (/Bill Mounce/i.test(txt) && !/Thayer|Berean Standard Bible|OpenScriptures/i.test(txt)) {
                const parentTxt = cur.parentElement ? (cur.parentElement.textContent || '') : '';
                if (/Thayer|Berean Standard Bible|OpenScriptures/i.test(parentTxt)) {
                    return cur;
                }
            }
            cur = cur.parentElement;
        }
        return null;
    }

    function injectNativeKudosCards() {
        // Already included natively in #kudosCreditsModal with direct official license links
        return;

        const grammarCard = findGrammarCard();
        if (!grammarCard || !grammarCard.parentElement) return;

        // Clean up any older injected wrappers
        ['lfKudosVerifiedBundle', 'lfLxxKudosCard', 'lfCatssKudosCard'].forEach((id) => {
            const old = document.getElementById(id);
            if (old) old.remove();
        });

        const parent = grammarCard.parentElement;
        const { lxxCard, catssCard } = createNativeCreditCards();

        const parentCs = window.getComputedStyle(parent);
        const parentIsGrid =
            parentCs.display === 'grid' ||
            /grid-cols-2/i.test(parent.className || '');

        if (parentIsGrid) {
            parent.insertBefore(lxxCard, grammarCard);
            parent.insertBefore(catssCard, grammarCard);
            return;
        }

        const prev = grammarCard.previousElementSibling;
        if (
            prev &&
            /Thayer|Berean Standard Bible/i.test(prev.textContent || '') &&
            (window.getComputedStyle(prev).display === 'grid' || /grid-cols-2/i.test(prev.className || ''))
        ) {
            prev.appendChild(lxxCard);
            prev.appendChild(catssCard);
            return;
        }

        const row = document.createElement('div');
        row.id = 'lfKudosNativeRow';
        row.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-bottom:14px;';
        row.appendChild(lxxCard);
        row.appendChild(catssCard);
        parent.insertBefore(row, grammarCard);
    }

    function initNativeKudos() {
        injectNativeKudosCards();
        setTimeout(injectNativeKudosCards, 250);
        setTimeout(injectNativeKudosCards, 1000);

        document.addEventListener('click', (e) => {
            const btn = e.target && e.target.closest && e.target.closest('button, a, [role="button"]');
            if (btn && /kudos|credit/i.test(btn.textContent || '')) {
                setTimeout(injectNativeKudosCards, 20);
                setTimeout(injectNativeKudosCards, 150);
            }
        }, true);

        if (document.body && typeof MutationObserver !== 'undefined') {
            let natKudosTimer = 0;
            const obs = new MutationObserver(() => {
                if (natKudosTimer || document.getElementById('lfKudosLxxCardNative')) return;
                natKudosTimer = setTimeout(() => {
                    natKudosTimer = 0;
                    if (!document.getElementById('lfKudosLxxCardNative')) injectNativeKudosCards();
                }, 350);
            });
            obs.observe(document.body, { childList: true, subtree: false });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initNativeKudos);
    } else {
        initNativeKudos();
    }
})();

	/* === LEXFLOW ADD-ON: TOOLS -> LEXICON & RESEARCH -> "MT-LXX BOOKS" EXTERNAL LINK === */
(function () {
    const LINK_ID = 'lfToolsMtLxxLink';
    const LINK_TITLE = 'MT-LXX Books';
    const LINK_SUBTITLE = 'Download individual CATSS .par alignment files (UPenn CCAT)';
    const MT_LXX_URL = 'https://ccat.sas.upenn.edu/gopher/text/religion/biblical/parallel/';

    function findLexiconResearchHeading() {
        const nodes = document.querySelectorAll('h1, h2, h3, h4, h5, h6, div, span, p, strong, dt, li, label');
        let best = null;
        for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            if (el.closest('#lfLxxDrawer, #lfFlowModalOverlay, #lfOtExpOverlay, #lfCatssModalOverlay, #editor, script, style')) continue;
            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            if (txt.length > 52 || !/lexicon\s*(?:&|and)\s*research/i.test(txt)) continue;
            if (!best || best.contains(el)) best = el;
        }
        if (!best) return null;

        // Walk up out of any inner <span> so we land on the actual section header element
        let heading = best;
        while (
            heading.parentElement &&
            heading.parentElement !== document.body &&
            (heading.parentElement.textContent || '').replace(/\s+/g, ' ').trim().length <= 56 &&
            !heading.parentElement.querySelector('a, button')
        ) {
            heading = heading.parentElement;
        }
        return heading;
    }

    function updateClonedLinkContent(linkEl) {
        linkEl.removeAttribute('onclick');
        linkEl.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        linkEl.href = MT_LXX_URL;
        linkEl.target = '_blank';
        linkEl.rel = 'noopener noreferrer';
        linkEl.title = 'Open UPenn CCAT Parallel MT–LXX directory to download individual book (.par) files';

        const textNodes = [];
        const tw = document.createTreeWalker(linkEl, NodeFilter.SHOW_TEXT);
        let tn;
        while ((tn = tw.nextNode())) {
            if (tn.parentElement && tn.parentElement.closest('svg')) continue;
            const trimmed = (tn.nodeValue || '').trim();
            if (trimmed) textNodes.push({ node: tn, text: trimmed });
        }

        const wordNodes = [];
        textNodes.forEach((item) => {
            if (/^[↗→›»▸]+$/.test(item.text)) return;
            if (!/[A-Za-z0-9]/.test(item.text) && item.text.length <= 4) {
                item.node.nodeValue = '📚';
                return;
            }
            wordNodes.push(item);
        });

        if (wordNodes.length >= 2) {
            wordNodes[0].node.nodeValue = LINK_TITLE;
            wordNodes[1].node.nodeValue = LINK_SUBTITLE;
            for (let i = 2; i < wordNodes.length; i++) wordNodes[i].node.nodeValue = '';
        } else if (wordNodes.length === 1) {
            const orig = wordNodes[0].text;
            const hasArrow = /[↗→]/.test(orig);
            const hasLeadingSymbol = /^[^\x00-\x7F]+/.test(orig);
            wordNodes[0].node.nodeValue = `${hasLeadingSymbol ? '📚 ' : ''}${LINK_TITLE}${hasArrow ? ' ↗' : ''}`;
        } else {
            linkEl.textContent = `${LINK_TITLE} ↗`;
        }
    }

    function buildLinkFromTemplate(templateEl) {
        if (!templateEl) {
            const fallback = document.createElement('a');
            fallback.id = LINK_ID;
            fallback.href = MT_LXX_URL;
            fallback.target = '_blank';
            fallback.rel = 'noopener noreferrer';
            fallback.title = LINK_SUBTITLE;
            fallback.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 11px;margin-top:4px;border-radius:9px;text-decoration:none;color:#0f766e;background:rgba(240,253,250,0.9);border:1px solid rgba(15,118,110,0.22);font-size:13px;font-weight:600;';
            fallback.innerHTML = `<span>📚 ${LINK_TITLE}</span><span style="opacity:0.7;">↗</span>`;
            return fallback;
        }

        if (templateEl.tagName === 'LI') {
            const li = templateEl.cloneNode(true);
            li.id = LINK_ID;
            let a = li.querySelector('a');
            if (!a) {
                const btn = li.querySelector('button');
                a = document.createElement('a');
                if (btn) {
                    a.className = btn.className;
                    a.style.cssText = btn.style.cssText;
                    a.innerHTML = btn.innerHTML;
                    btn.replaceWith(a);
                } else {
                    li.innerHTML = '';
                    li.appendChild(a);
                }
            }
            a.style.textDecoration = 'none';
            updateClonedLinkContent(a);
            return li;
        }

        if (templateEl.tagName === 'A') {
            const a = templateEl.cloneNode(true);
            a.id = LINK_ID;
            updateClonedLinkContent(a);
            return a;
        }

        // Convert a sibling <button> template into a true external <a> link with identical classes
        const a = document.createElement('a');
        a.id = LINK_ID;
        a.className = templateEl.className;
        a.style.cssText = templateEl.style.cssText;
        a.style.textDecoration = 'none';
        a.innerHTML = templateEl.innerHTML;
        updateClonedLinkContent(a);
        return a;
    }

    function injectMtLxxToolsLink() {
        if (document.getElementById(LINK_ID)) return;

        const heading = findLexiconResearchHeading();
        if (!heading) return;

        // Case 1: Dedicated container immediately following the "Lexicon & Research" heading
        const nextEl = heading.nextElementSibling;
        if (nextEl && !/^(A|BUTTON)$/i.test(nextEl.tagName)) {
            const items = nextEl.querySelectorAll(':scope > li, :scope > a, :scope > button');
            if (items.length > 0) {
                const newEl = buildLinkFromTemplate(items[items.length - 1]);
                nextEl.appendChild(newEl);
                return;
            }
        }

        // Case 2: Flat sibling items under the same parent container
        let lastSectionItem = null;
        let cur = heading.nextElementSibling;
        while (cur) {
            const isItem = /^(A|BUTTON|LI)$/i.test(cur.tagName);
            const wrappedLink = !isItem && cur.children.length <= 2 ? cur.querySelector('a, button') : null;
            if (isItem) {
                lastSectionItem = cur;
            } else if (wrappedLink) {
                lastSectionItem = wrappedLink;
            } else {
                // Reached the next section header or divider
                break;
            }
            cur = cur.nextElementSibling;
        }

        if (lastSectionItem) {
            const anchorTarget = lastSectionItem.parentElement === heading.parentElement ? lastSectionItem : lastSectionItem.closest('div, li') || lastSectionItem;
            const newEl = buildLinkFromTemplate(lastSectionItem);
            anchorTarget.insertAdjacentElement('afterend', newEl);
            return;
        }

        // Fallback: insert directly after the heading
        heading.insertAdjacentElement('afterend', buildLinkFromTemplate(null));
    }

    function initMtLxxToolsLink() {
        injectMtLxxToolsLink();
        setTimeout(injectMtLxxToolsLink, 300);
        setTimeout(injectMtLxxToolsLink, 1000);

        document.addEventListener('click', (e) => {
            const btn = e.target && e.target.closest && e.target.closest('button, [role="button"]');
            if (btn && /tools/i.test(btn.textContent || '')) {
                setTimeout(injectMtLxxToolsLink, 25);
                setTimeout(injectMtLxxToolsLink, 150);
            }
        }, true);

        if (document.body && typeof MutationObserver !== 'undefined') {
            let mtLinkTimer = 0;
            const obs = new MutationObserver(() => {
                if (mtLinkTimer || document.getElementById(LINK_ID)) return;
                mtLinkTimer = setTimeout(() => {
                    mtLinkTimer = 0;
                    if (!document.getElementById(LINK_ID)) injectMtLxxToolsLink();
                }, 350);
            });
            obs.observe(document.body, { childList: true, subtree: false });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMtLxxToolsLink);
    } else {
        initMtLxxToolsLink();
    }
})();

	/* === LEXFLOW PATCH: UNSTICK CLICK-OFF FIX + 3-COLUMN PARALLEL STUDIO (ENGLISH | HEBREW | LXX) === */
(function () {
    const LXX_IDB_NAME = 'LexFlow_LXX_Rahlfs1935_v3';
    const CATSS_IDB_NAME = 'LexFlow_CATSS_Parallel_v1';
    const WLC_IDB_NAME = 'LexFlow_OSHB_WLC_v1';
    const FONT_SCALE_KEY = 'lexflow_lxx_font_scale_v1';

    const OT_BOOKS = [
        [1, 'Genesis', 'Gen'], [2, 'Exodus', 'Exod'], [3, 'Leviticus', 'Lev'], [4, 'Numbers', 'Num'], [5, 'Deuteronomy', 'Deut'],
        [6, 'Joshua', 'Josh'], [7, 'Judges', 'Judg'], [8, 'Ruth', 'Ruth'], [9, '1 Samuel', '1Sam'], [10, '2 Samuel', '2Sam'],
        [11, '1 Kings', '1Kgs'], [12, '2 Kings', '2Kgs'], [13, '1 Chronicles', '1Chr'], [14, '2 Chronicles', '2Chr'], [15, 'Ezra', 'Ezra'],
        [16, 'Nehemiah', 'Neh'], [17, 'Esther', 'Esth'], [18, 'Job', 'Job'], [19, 'Psalm', 'Ps'], [20, 'Proverbs', 'Prov'],
        [21, 'Ecclesiastes', 'Eccl'], [22, 'Song of Solomon', 'Song'], [23, 'Isaiah', 'Isa'], [24, 'Jeremiah', 'Jer'], [25, 'Lamentations', 'Lam'],
        [26, 'Ezekiel', 'Ezek'], [27, 'Daniel', 'Dan'], [28, 'Hosea', 'Hos'], [29, 'Joel', 'Joel'], [30, 'Amos', 'Amos'],
        [31, 'Obadiah', 'Obad'], [32, 'Jonah', 'Jonah'], [33, 'Micah', 'Mic'], [34, 'Nahum', 'Nah'], [35, 'Habakkuk', 'Hab'],
        [36, 'Zephaniah', 'Zeph'], [37, 'Haggai', 'Hag'], [38, 'Zechariah', 'Zech'], [39, 'Malachi', 'Mal']
    ];
    const BOOK_BY_NUM = {};
    OT_BOOKS.forEach(([n, name, osis]) => { BOOK_BY_NUM[n] = { n, name, osis }; });

    const HEB_UNFINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };

    const GRK_SYN = {
        εν: ['in', 'into', 'on', 'at', 'by', 'with', 'among'],
        και: ['and', 'also', 'even', 'then', 'but'],
        δε: ['but', 'and', 'now', 'yet', 'then'],
        γαρ: ['for', 'because', 'since'],
        οτι: ['that', 'for', 'because'],
        εις: ['into', 'to', 'toward', 'for'],
        εκ: ['from', 'out', 'of'], εξ: ['from', 'out', 'of'], απο: ['from', 'away', 'of'],
        προς: ['to', 'toward', 'with', 'against'],
        επι: ['on', 'upon', 'over', 'above', 'surface'],
        επανω: ['over', 'above', 'upon', 'surface'],
        υπο: ['under', 'beneath', 'below'], υποκατω: ['under', 'beneath', 'below'],
        μεσον: ['between', 'midst', 'middle'], ανα: ['between', 'among'],
        ο: ['the'], η: ['the'], το: ['the'],
        αρχη: ['beginning', 'start', 'first', 'origin', 'head', 'heads', 'headwater', 'headwaters', 'branch', 'branches', 'source'],
        αφοριζω: ['separate', 'separated', 'divide', 'divided', 'branch', 'branched', 'part', 'parted', 'split', 'set'],
        ποιεω: ['make', 'made', 'create', 'created', 'do', 'did', 'done', 'form', 'formed'],
        κτιζω: ['create', 'created', 'make', 'made'],
        θεος: ['god', 'gods', 'lord'], κυριος: ['lord', 'master'],
        ουρανος: ['heaven', 'heavens', 'sky', 'skies'],
        γη: ['earth', 'land', 'ground', 'soil'],
        αορατος: ['formless', 'unseen', 'invisible', 'empty'],
        ακατασκευαστος: ['void', 'empty', 'unformed'],
        σκοτος: ['darkness', 'dark'], αβυσσος: ['deep', 'abyss'],
        πνευμα: ['spirit', 'wind', 'breath'],
        επιφερω: ['hover', 'hovering', 'move', 'moving', 'swept'],
        υδωρ: ['water', 'waters'],
        λεγω: ['say', 'said', 'speak', 'spoke', 'tell', 'told'],
        ειπον: ['say', 'said', 'speak', 'spoke', 'tell', 'told'],
        γινομαι: ['be', 'become', 'became', 'was', 'were', 'came', 'let', 'there'],
        ειμι: ['be', 'is', 'am', 'are', 'was', 'were', 'been'],
        φως: ['light'],
        οραω: ['see', 'saw', 'seen', 'look', 'behold'], ειδον: ['see', 'saw', 'seen'],
        καλος: ['good', 'fine', 'beautiful'], αγαθος: ['good', 'kind'],
        διαχωριζω: ['separate', 'separated', 'divide', 'divided'],
        καλεω: ['call', 'called', 'name', 'named'],
        ημερα: ['day', 'days'], νυξ: ['night', 'nights'],
        εσπερα: ['evening'], πρωι: ['morning'],
        μια: ['one', 'first'], πρωτος: ['first'], δευτερος: ['second'], τριτος: ['third'],
        στερεωμα: ['expanse', 'firmament', 'vault', 'sky'],
        συναγω: ['gather', 'gathered', 'collect'],
        τοπος: ['place'], ξηρος: ['dry', 'land'], θαλασσα: ['sea', 'seas'],
        ανθρωπος: ['man', 'men', 'mankind', 'human', 'people'],
        υιος: ['son', 'sons', 'child', 'children'],
        καρδια: ['heart', 'hearts'], ψυχη: ['soul', 'life', 'living', 'creature', 'creatures'],
        λογος: ['word', 'words'], ονομα: ['name', 'names'], φωνη: ['voice', 'sound'],
        διδωμι: ['give', 'gave', 'given', 'put', 'set'],
        λαμβανω: ['take', 'took', 'taken', 'receive'],
        ερχομαι: ['come', 'came', 'go', 'went'],
        γινωσκω: ['know', 'knew', 'known'], ακουω: ['hear', 'heard', 'listen']
    };

    const IRREG_EN = {
        made: 'make', created: 'create', said: 'say', spoke: 'speak', spoken: 'speak',
        told: 'tell', saw: 'see', seen: 'see', was: 'be', were: 'be', is: 'be', are: 'be',
        became: 'become', came: 'come', went: 'go', gave: 'give', given: 'give',
        took: 'take', taken: 'take', had: 'have', did: 'do', done: 'do',
        knew: 'know', heard: 'hear', hovering: 'hover', separated: 'separate',
        divided: 'divide', called: 'call', named: 'name', gathered: 'gather',
        waters: 'water', heavens: 'heaven', skies: 'sky', days: 'day', nights: 'night',
        men: 'man', children: 'child', feet: 'foot', seas: 'sea', trees: 'tree', seeds: 'seed'
    };

    const EN_STOP = new Set(['a', 'an', 'of', 'to', 'the', 'be', 'is', 'am', 'are', 'was', 'were', 'it', 'its']);

    function escapeHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function normGreek(s) {
        return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/[^α-ω]/g, '');
    }

    function normHeb(s) {
        let out = '';
        const clean = String(s || '').replace(/[\u0591-\u05C7]/g, '');
        for (let i = 0; i < clean.length; i++) {
            const c = clean[i];
            if (c >= '\u05D0' && c <= '\u05EA') out += HEB_UNFINAL[c] || c;
        }
        return out;
    }

    function stemEn(word) {
        const w = String(word || '').toLowerCase().replace(/[^a-z']/g, '').replace(/^'+|'+$/g, '');
        if (!w) return '';
        if (IRREG_EN[w]) return IRREG_EN[w];
        if (w.length > 5 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
        if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
        if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
        if (w.length > 4 && w.endsWith('es') && !w.endsWith('tes') && !w.endsWith('les')) return w.slice(0, -2);
        if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) return w.slice(0, -1);
        return w;
    }

    function getEditorEl() {
        return (typeof editor !== 'undefined' && editor) || document.getElementById('editor') || document.querySelector('[contenteditable="true"]');
    }

    // =========================================================================
    // PART 1: FIX "STUCK" HIGHLIGHTS & RANDOM-WORD JUMPS ON CLICKING OFF
    // =========================================================================
    function clearAllPinnedAndHovered() {
        if (typeof CSS !== 'undefined' && CSS.highlights) {
            ['lf-lxx-en-hover', 'lf-lxx-en-pin', 'lf-catss-heb-hover', 'lf-catss-heb-pin'].forEach((k) => {
                try { CSS.highlights.delete(k); } catch (e) {}
            });
        }
        ['lfLxxFallbackHoverLayer', 'lfLxxFallbackPinLayer'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = '';
        });
        document.querySelectorAll(
            '#lfLxxDrawer .selected, #lfLxxDrawer .lemma-match, #lfLxxDrawer .xref-hover, #lfLxxDrawer .catss-heb-sibling-pin, #lfLxxDrawer .catss-heb-sibling-hover'
        ).forEach((el) => {
            el.classList.remove('selected', 'lemma-match', 'xref-hover', 'catss-heb-sibling-pin', 'catss-heb-sibling-hover');
        });
        const insp = document.getElementById('lfLxxInspector');
        if (insp) insp.classList.remove('open');
        const tip = document.getElementById('lfLxxFloatTip');
        if (tip) tip.classList.remove('open');
    }

    function clearHoverOnly() {
        if (typeof CSS !== 'undefined' && CSS.highlights) {
            ['lf-lxx-en-hover', 'lf-catss-heb-hover'].forEach((k) => {
                try { CSS.highlights.delete(k); } catch (e) {}
            });
        }
        const fLayer = document.getElementById('lfLxxFallbackHoverLayer');
        if (fLayer) fLayer.innerHTML = '';
        document.querySelectorAll('#lfLxxDrawer .xref-hover, #lfLxxDrawer .catss-heb-sibling-hover').forEach((el) => {
            el.classList.remove('xref-hover', 'catss-heb-sibling-hover');
        });
    }

    // Checks if (x, y) is truly inside an actual word (NOT empty whitespace/margin!)
    function isPointDirectlyOnTextWord(clientX, clientY) {
        let range = null;
        if (document.caretRangeFromPoint) {
            range = document.caretRangeFromPoint(clientX, clientY);
        } else if (document.caretPositionFromPoint) {
            const pos = document.caretPositionFromPoint(clientX, clientY);
            if (pos && pos.offsetNode) {
                range = document.createRange();
                range.setStart(pos.offsetNode, pos.offset);
            }
        }
        if (!range || !range.startContainer || range.startContainer.nodeType !== 3) return null;

        const node = range.startContainer;
        const text = node.nodeValue || '';
        const off = range.startOffset;
        const wordCharRe = /[A-Za-z'’\-\u0591-\u05F4\u0370-\u03FF\u1F00-\u1FFF]/;

        let s = off, e = off;
        if (s > 0 && !wordCharRe.test(text[s] || '') && wordCharRe.test(text[s - 1] || '')) {
            s--;
            e = s;
        }
        while (s > 0 && wordCharRe.test(text[s - 1])) s--;
        while (e < text.length && wordCharRe.test(text[e])) e++;
        if (e <= s) return null;

        try {
            const wr = document.createRange();
            wr.setStart(node, s);
            wr.setEnd(node, e);
            const rects = wr.getClientRects();
            const pad = 4;
            for (let i = 0; i < rects.length; i++) {
                const r = rects[i];
                if (clientX >= r.left - pad && clientX <= r.right + pad && clientY >= r.top - pad && clientY <= r.bottom + pad) {
                    return { node, start: s, end: e, text: text.slice(s, e) };
                }
            }
        } catch (err) {}
        return null;
    }

    let lastEditorPinKey = '';

    // Window capture phase runs BEFORE document capture phase — stops blank-space clicks from jumping!
    window.addEventListener('click', (e) => {
        // Ignore clicks inside our 3-Way Studio overlay (handled separately)
        if (e.target && e.target.closest && e.target.closest('#lfTriStudioOverlay')) return;

        const drawer = document.getElementById('lfLxxDrawer');
        if (!drawer || !drawer.classList.contains('open')) return;

        // 1. Clicking inside the LXX drawer body
        if (e.target && e.target.closest && e.target.closest('#lfLxxDrawerBody')) {
            const wordEl = e.target.closest('.lf-lxx-word');
            if (!wordEl) {
                // Clicked blank space between verses/margins inside drawer -> cleanly unpin
                clearAllPinnedAndHovered();
                lastEditorPinKey = '';
                return;
            }
            if (wordEl.classList.contains('selected')) {
                // Clicking the already-pinned word again toggles it OFF
                clearAllPinnedAndHovered();
                lastEditorPinKey = '';
                e.stopPropagation();
                return;
            }
            // Switching to a new Greek word -> wipe previous sibling pins cleanly first
            lastEditorPinKey = '';
            document.querySelectorAll('#lfLxxDrawer .catss-heb-sibling-pin, #lfLxxDrawer .lemma-match').forEach((el) => {
                el.classList.remove('catss-heb-sibling-pin', 'lemma-match');
            });
            return;
        }

        // 2. Clicking inside the bottom inspector (allow its dismiss button, ignore text selection)
        if (e.target && e.target.closest && e.target.closest('#lfLxxInspector')) return;

        // 3. Clicking inside the main editor or side-by-side Hebrew pane
        const ed = getEditorEl();
        const inEditor = ed && ed.contains(e.target);
        const isUiControl = e.target && e.target.closest && e.target.closest('button, a, input, select, .ot-in-nt-inline-badge, #lfLxxDrawer, .modal');

        if (!isUiControl) {
            const hitWord = isPointDirectlyOnTextWord(e.clientX, e.clientY);
            if (!hitWord) {
                // Clicked blank margin/whitespace! Unpin everything and block old document handlers from jumping
                clearAllPinnedAndHovered();
                lastEditorPinKey = '';
                if (inEditor) e.stopPropagation();
                return;
            }
            if (inEditor) {
                const key = `${hitWord.start}_${hitWord.text}`;
                if (key === lastEditorPinKey) {
                    clearAllPinnedAndHovered();
                    lastEditorPinKey = '';
                    e.stopPropagation();
                    return;
                }
                lastEditorPinKey = key;
                document.querySelectorAll('#lfLxxDrawer .catss-heb-sibling-pin, #lfLxxDrawer .lemma-match').forEach((el) => {
                    el.classList.remove('catss-heb-sibling-pin', 'lemma-match');
                });
            }
        }
    }, true);

    window.addEventListener('mousemove', (e) => {
        if (e.target && e.target.closest && e.target.closest('#lfTriStudioOverlay')) return;
        const drawer = document.getElementById('lfLxxDrawer');
        if (!drawer || !drawer.classList.contains('open')) return;
        const ed = getEditorEl();
        if (ed && ed.contains(e.target)) {
            if (!isPointDirectlyOnTextWord(e.clientX, e.clientY)) {
                clearHoverOnly();
                e.stopPropagation();
            }
        }
    }, true);

    window.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const tri = document.getElementById('lfTriStudioOverlay');
        if (tri && tri.classList.contains('open')) {
            if (triState.pinned) {
                clearTriPin();
            } else {
                closeTriStudio();
            }
            return;
        }
        clearAllPinnedAndHovered();
        lastEditorPinKey = '';
    });

    function addInspectorClearButton() {
        const insp = document.getElementById('lfLxxInspector');
        if (!insp || !insp.classList.contains('open') || insp.querySelector('#lfLxxInspDismissBtn')) return;
        insp.style.position = 'relative';
        const btn = document.createElement('button');
        btn.id = 'lfLxxInspDismissBtn';
        btn.type = 'button';
        btn.textContent = '✕';
        btn.title = 'Unpin word & clear highlight (Esc)';
        btn.style.cssText = 'position:absolute;top:7px;right:9px;border:1px solid #99f6e4;background:#ffffff;color:#0f766e;font-size:11px;font-weight:700;border-radius:6px;padding:1px 6px;cursor:pointer;';
        btn.onclick = (e) => {
            e.stopPropagation();
            clearAllPinnedAndHovered();
            lastEditorPinKey = '';
        };
        insp.appendChild(btn);
    }

    // =========================================================================
    // PART 2: DATA LOADERS (INDEXEDDB LXX + CATSS + WLC POINTED HEBREW + BSB)
    // =========================================================================
    const memLxx = new Map();
    const memCatss = new Map();
    const memWlc = new Map();
    const memBsbApi = new Map();

    async function readIdbBook(dbName, bookNum) {
        try {
            const db = await new Promise((resolve, reject) => {
                const req = indexedDB.open(dbName, 1);
                req.onupgradeneeded = (e) => {
                    const d = e.target.result;
                    if (!d.objectStoreNames.contains('books')) d.createObjectStore('books');
                    if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
            const data = await new Promise((resolve, reject) => {
                const tx = db.transaction('books', 'readonly');
                const req = tx.objectStore('books').get(bookNum);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
            db.close();
            return data;
        } catch (e) {
            return null;
        }
    }

    async function writeIdbBook(dbName, bookNum, val) {
        try {
            const db = await new Promise((resolve, reject) => {
                const req = indexedDB.open(dbName, 1);
                req.onupgradeneeded = (e) => {
                    const d = e.target.result;
                    if (!d.objectStoreNames.contains('books')) d.createObjectStore('books');
                    if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
            await new Promise((resolve, reject) => {
                const tx = db.transaction('books', 'readwrite');
                tx.objectStore('books').put(val, bookNum);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => reject(tx.error);
            });
            db.close();
        } catch (e) {}
    }

    async function getLxxBook(bookNum) {
        if (memLxx.has(bookNum)) return memLxx.get(bookNum);
        const data = await readIdbBook(LXX_IDB_NAME, bookNum);
        if (data) memLxx.set(bookNum, data);
        return data;
    }

    async function getCatssBook(bookNum) {
        if (memCatss.has(bookNum)) return memCatss.get(bookNum);
        const data = await readIdbBook(CATSS_IDB_NAME, bookNum);
        if (data) memCatss.set(bookNum, data);
        return data;
    }

    // Fetch & cache vocalized Westminster Leningrad Codex (OpenScriptures morphhb, CC BY 4.0)
    async function getWlcBook(bookNum) {
        if (memWlc.has(bookNum)) return memWlc.get(bookNum);
        const cached = await readIdbBook(WLC_IDB_NAME, bookNum);
        if (cached) {
            memWlc.set(bookNum, cached);
            return cached;
        }
        const info = BOOK_BY_NUM[bookNum];
        if (!info) return null;

        const urls = [
            `https://raw.githubusercontent.com/openscriptures/morphhb/master/wlc/${info.osis}.xml`,
            `https://cdn.jsdelivr.net/gh/openscriptures/morphhb@master/wlc/${info.osis}.xml`
        ];
        let xmlText = '';
        for (let i = 0; i < urls.length; i++) {
            try {
                const res = await fetch(urls[i]);
                if (res.ok) { xmlText = await res.text(); break; }
            } catch (e) {}
        }
        if (!xmlText) return null;

        const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
        const verseEls = doc.querySelectorAll('verse[osisID]');
        const parsed = {};

        verseEls.forEach((vEl) => {
            const osisId = vEl.getAttribute('osisID') || '';
            const parts = osisId.split('.');
            if (parts.length < 3) return;
            const c = parseInt(parts[1], 10);
            const v = parseInt(parts[2], 10);
            if (!c || !v) return;

            const words = [];
            const wNodes = vEl.querySelectorAll('w');
            wNodes.forEach((wEl) => {
                if (wEl.closest('note') || wEl.closest('[type="x-ketiv"]')) return;
                const raw = (wEl.textContent || '').replace(/\//g, '').trim();
                if (!raw) return;
                const nextSib = wEl.nextElementSibling;
                const hasMaqqef = Boolean(nextSib && nextSib.tagName.toLowerCase() === 'seg' && nextSib.getAttribute('type') === 'x-maqqef');
                const lemma = (wEl.getAttribute('lemma') || '').trim();
                const morph = (wEl.getAttribute('morph') || '').trim();
                words.push([raw, lemma, morph, hasMaqqef ? 1 : 0]);
            });

            if (words.length) {
                if (!parsed[c]) parsed[c] = {};
                parsed[c][v] = words;
            }
        });

        if (Object.keys(parsed).length > 0) {
            memWlc.set(bookNum, parsed);
            await writeIdbBook(WLC_IDB_NAME, bookNum, parsed);
            return parsed;
        }
        return null;
    }

    const memMaculaOt = new Map();
    async function getCachedMaculaOtBook(bookNum) {
        if (memMaculaOt.has(bookNum)) return memMaculaOt.get(bookNum);
        let data = null;
        try {
            if (typeof window.getCachedFileData === 'function') {
                data = await window.getCachedFileData(`lf_macula_book_v1_ot_${bookNum}`);
            }
        } catch (e) {}
        memMaculaOt.set(bookNum, data || null);
        return data || null;
    }

    // Read English BSB chapter from #editor first, or fetch cleanly from bolls.life if switching books
    async function getEnglishBsbChapter(bookNum, chapNum) {
        const out = {};
        const ed = getEditorEl();
        if (ed) {
            const blocks = ed.querySelectorAll(
                `div[data-book-num="${bookNum}"][data-chapter-num="${chapNum}"][data-verse-num]:not(.lex-chapter-banner):not(.lex-thought-spacer)`
            );
            blocks.forEach((blk) => {
                const v = parseInt(blk.dataset.verseNum, 10);
                if (!v) return;
                const clone = blk.cloneNode(true);
                clone.querySelectorAll('.ot-in-nt-inline-badge, sup, .verse-num').forEach((n) => n.remove());
                const txt = (clone.textContent || '').replace(/^\s*\d+\s+/, '').replace(/\s+/g, ' ').trim();
                if (txt) out[v] = out[v] ? `${out[v]} ${txt}` : txt;
            });
        }
        if (Object.keys(out).length > 0) return out;

        const key = `${bookNum}_${chapNum}`;
        if (memBsbApi.has(key)) return memBsbApi.get(key);
        try {
            const res = await fetch(`https://bolls.life/get-text/BSB/${bookNum}/${chapNum}/`);
            if (res.ok) {
                const arr = await res.json();
                if (Array.isArray(arr)) {
                    arr.forEach((row) => {
                        if (row && row.verse && row.text) {
                            out[row.verse] = String(row.text).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
                        }
                    });
                    if (Object.keys(out).length > 0) memBsbApi.set(key, out);
                }
            }
        } catch (e) {}
        return out;
    }

    function mapEngToLxx(b, c, v) {
        if (b !== 19) return { b, c, v };
        if (c <= 8 || c >= 148) return { b, c, v };
        if (c === 9) return { b: 19, c: 9, v };
        if (c === 10) return { b: 19, c: 9, v: v + 21 };
        if (c >= 11 && c <= 113) return { b: 19, c: c - 1, v };
        if (c === 114) return { b: 19, c: 113, v };
        if (c === 115) return { b: 19, c: 113, v: v + 8 };
        if (c === 116) return v <= 9 ? { b: 19, c: 114, v } : { b: 19, c: 115, v: v - 9 };
        if (c >= 117 && c <= 146) return { b: 19, c: c - 1, v };
        if (c === 147) return v <= 11 ? { b: 19, c: 146, v } : { b: 19, c: 147, v: v - 11 };
        return { b, c, v };
    }

    function decodeHebrewMorph(code) {
        const s = String(code || '').trim();
        if (!s) return '';
        const parts = s.replace(/^[HA]/, '').split('/');
        const STEMS = { q: 'Qal', N: 'Niphal', p: 'Piel', P: 'Pual', h: 'Hiphil', H: 'Hophal', t: 'Hithpael' };
        const FORMS = { p: 'Perfect', i: 'Imperfect', w: 'Wayyiqtol', v: 'Imperative', r: 'Active Participle', s: 'Passive Participle', a: 'Infinitive Absolute', c: 'Infinitive Construct' };
        const LABELS = [];
        parts.forEach((p) => {
            if (!p) return;
            const c0 = p[0];
            if (c0 === 'C') LABELS.push('Conjunction');
            else if (c0 === 'R') LABELS.push('Preposition');
            else if (c0 === 'T') LABELS.push(p[1] === 'd' ? 'Definite Article' : p[1] === 'o' ? 'Direct Object Marker' : 'Particle');
            else if (c0 === 'N') LABELS.push(p[1] === 'p' ? 'Proper Noun' : 'Noun');
            else if (c0 === 'A') LABELS.push('Adjective');
            else if (c0 === 'P') LABELS.push('Pronoun');
            else if (c0 === 'D') LABELS.push('Adverb');
            else if (c0 === 'S') LABELS.push('Pronominal Suffix');
            else if (c0 === 'V') {
                const bits = ['Verb'];
                if (STEMS[p[1]]) bits.push(STEMS[p[1]]);
                if (FORMS[p[2]]) bits.push(FORMS[p[2]]);
                LABELS.push(bits.join(' '));
            }
        });
        return LABELS.length ? LABELS.join(' + ') : s;
    }

    function decodeGreekMorph(rawCode) {
        const code = String(rawCode || '').trim();
        if (!code) return '';
        const norm = code.toUpperCase().replace(/[^A-Z0-9-]/g, ' ').replace(/\s+/g, ' ').trim();
        const parts = norm.split(/[\s-]+/).filter(Boolean);
        const basePos = (parts[0] || '').replace(/\d+$/, '');
        const tail = parts.slice(1).join('');
        const CASES = { N: 'Nominative', G: 'Genitive', D: 'Dative', A: 'Accusative', V: 'Vocative' };
        const NUMS = { S: 'Singular', P: 'Plural', D: 'Dual' };
        const GENS = { M: 'Masculine', F: 'Feminine', N: 'Neuter' };
        const TENSES = { P: 'Present', I: 'Imperfect', F: 'Future', A: 'Aorist', X: 'Perfect', Y: 'Pluperfect' };
        const VOICES = { A: 'Active', M: 'Middle', P: 'Passive', D: 'Middle/Passive', E: 'Middle/Passive' };
        const MOODS = { I: 'Indicative', S: 'Subjunctive', O: 'Optative', D: 'Imperative', M: 'Imperative', N: 'Infinitive', P: 'Participle' };
        const POS = { N: 'Noun', A: 'Adjective', RA: 'Article', RP: 'Pronoun', RD: 'Demonstrative', RR: 'Relative', P: 'Preposition', C: 'Conjunction', D: 'Adverb', X: 'Particle', T: 'Article' };
        const cng = (str) => {
            const out = [];
            if (!str) return out;
            if (CASES[str[0]]) out.push(CASES[str[0]]);
            if (NUMS[str[1]]) out.push(NUMS[str[1]]);
            if (GENS[str[2]]) out.push(GENS[str[2]]);
            return out;
        };
        if (basePos === 'V') {
            const out = ['Verb'];
            let v = tail.startsWith('2') ? tail.slice(1) : tail;
            let i = 0;
            if (TENSES[v[i]]) { out.push(TENSES[v[i]]); i++; }
            if (VOICES[v[i]]) { out.push(VOICES[v[i]]); i++; }
            if (MOODS[v[i]]) {
                const m = MOODS[v[i]]; out.push(m); i++;
                const rest = v.slice(i);
                if (m === 'Participle') out.push(...cng(rest));
                else if (/^[123][SPD]/.test(rest)) {
                    out.push(`${rest[0] === '1' ? '1st' : rest[0] === '2' ? '2nd' : '3rd'} Person`);
                    if (NUMS[rest[1]]) out.push(NUMS[rest[1]]);
                }
            }
            return out.join(' · ');
        }
        const pl = POS[basePos] || POS[basePos[0]];
        return pl ? [pl, ...cng(tail)].join(' · ') : code;
    }

    // =========================================================================
    // PART 3: 3-WAY ALIGNMENT GRAPH (ENGLISH <-> HEBREW <-> GREEK PER VERSE)
    // =========================================================================
    function buildVerseAlignmentGraph(enWords, hebWords, grkTuples, catssRows, maculaVerseWords) {
        // Links:
        //   hebToGrk[hIdx] = Set(gIdx), grkToHeb[gIdx] = Set(hIdx)
        //   grkToEn[gIdx]  = Set(eIdx), enToGrk[eIdx]  = Set(gIdx)
        //   hebToEn[hIdx]  = Set(eIdx), enToHeb[eIdx]  = Set(hIdx)
        //   hebMeta[hIdx]  = { notes, flag }
        //   grkMeta[gIdx]  = { notes, flag }
        const hebToGrk = hebWords.map(() => new Set());
        const grkToHeb = grkTuples.map(() => new Set());
        const grkToEn = grkTuples.map(() => new Set());
        const enToGrk = enWords.map(() => new Set());
        const hebToEn = hebWords.map(() => new Set());
        const enToHeb = enWords.map(() => new Set());
        const hebMeta = hebWords.map(() => ({ notes: [], flag: '' }));
        const grkMeta = grkTuples.map(() => ({ notes: [], flag: '' }));

        // 1. Exact Hebrew <-> Greek alignment via CATSS .par rows
        if (catssRows && catssRows.length) {
            // A) Align CATSS Greek tokens -> grkTuples[]
            const domGrkKeys = grkTuples.map((t) => normGreek(t[0]));
            const rowToGrk = catssRows.map(() => []);
            let gCur = 0;
            for (let ri = 0; ri < catssRows.length; ri++) {
                const gks = catssRows[ri].gk || [];
                for (let k = 0; k < gks.length; k++) {
                    const tgt = gks[k];
                    if (!tgt) continue;
                    let hit = -1;
                    for (let d = gCur; d <= Math.min(domGrkKeys.length - 1, gCur + 5); d++) {
                        if (domGrkKeys[d] === tgt) { hit = d; break; }
                    }
                    if (hit === -1) {
                        const p = tgt.slice(0, Math.min(3, tgt.length));
                        for (let d = gCur; d <= Math.min(domGrkKeys.length - 1, gCur + 3); d++) {
                            const cand = domGrkKeys[d];
                            if (cand && ((tgt.length >= 3 && cand.startsWith(p)) || (cand.length >= 3 && tgt.startsWith(cand.slice(0, 3))) || (tgt.length <= 2 && cand.startsWith(tgt[0])))) {
                                hit = d; break;
                            }
                        }
                    }
                    if (hit !== -1) {
                        rowToGrk[ri].push(hit);
                        if (catssRows[ri].f && !grkMeta[hit].flag) grkMeta[hit].flag = catssRows[ri].f;
                        if (catssRows[ri].n && !grkMeta[hit].notes.includes(catssRows[ri].n)) grkMeta[hit].notes.push(catssRows[ri].n);
                        gCur = hit + 1;
                    }
                }
            }

            // B) Group CATSS rows by Hebrew word group (hg) & align to pointed WLC hebWords[]
            const groupOrder = [];
            const groupRows = new Map();
            catssRows.forEach((r, ri) => {
                if (r.hg < 0) return;
                if (!groupRows.has(r.hg)) { groupRows.set(r.hg, []); groupOrder.push(r.hg); }
                groupRows.get(r.hg).push(ri);
            });

            const wlcCons = hebWords.map((w) => normHeb(w[0]));
            let hCur = 0;
            groupOrder.forEach((hg) => {
                const rIdxs = groupRows.get(hg);
                const fullCons = normHeb(rIdxs.map((ri) => catssRows[ri].h).join(''));
                if (!fullCons) return;

                let hit = -1;
                for (let h = hCur; h <= Math.min(wlcCons.length - 1, hCur + 4); h++) {
                    if (wlcCons[h] === fullCons) { hit = h; break; }
                }
                if (hit === -1) {
                    for (let h = hCur; h <= Math.min(wlcCons.length - 1, hCur + 3); h++) {
                        if (wlcCons[h] && (wlcCons[h].includes(fullCons) || fullCons.includes(wlcCons[h]))) {
                            hit = h; break;
                        }
                    }
                }
                if (hit === -1 && hCur < wlcCons.length) {
                    hit = hCur;
                }

                if (hit !== -1) {
                    rIdxs.forEach((ri) => {
                        const r = catssRows[ri];
                        if (r.f && !hebMeta[hit].flag) hebMeta[hit].flag = r.f;
                        if (r.n && !hebMeta[hit].notes.includes(r.n)) hebMeta[hit].notes.push(r.n);
                        rowToGrk[ri].forEach((gi) => {
                            hebToGrk[hit].add(gi);
                            grkToHeb[gi].add(hit);
                        });
                    });
                    hCur = hit + 1;
                }
            });
        }

        // 2. 3-Layer Automatic English <-> Hebrew <-> Greek Alignment
        const enParsed = enWords.map((raw, idx) => {
            const lower = raw.toLowerCase().replace(/[^a-z']/g, '');
            return { raw, lower, stem: stemEn(lower), idx };
        });

        const HEB_DEF_STOP = new Set([
            'a', 'an', 'the', 'to', 'of', 'in', 'or', 'and', 'for', 'by', 'with', 'from', 'on', 'at', 'as', 'be',
            'is', 'are', 'was', 'were', 'it', 'its', 'that', 'this', 'i', 'e', 'etc', 'fig', 'lit', 'also',
            'used', 'only', 'properly', 'specifically', 'generally', 'especially', 'prim', 'root', 'compare',
            'from', 'unused', 'same', 'word', 'meaning', 'sense', 'often', 'sometimes', 'usually', 'plural',
            'singular', 'causatively', 'intensively', 'metaphorically', 'hence', 'thus', 'one', 'any'
        ]);

        const addGlossWordsToSet = (rawStr, targetSet, skipStop) => {
            if (!rawStr) return;
            String(rawStr)
                .replace(/\{[^}]*\}/g, ' ')
                .replace(/\([^)]*\)/g, ' ')
                .replace(/\[[^\]]*\]/g, ' ')
                .split(/[,;/|:.!?]+/)
                .forEach((part) => {
                    part.trim().toLowerCase().replace(/^to\s+/, '').split(/\s+/).forEach((tok) => {
                        const clean = tok.replace(/[^a-z']/g, '');
                        if (!clean || clean.length < 2) return;
                        if (skipStop && HEB_DEF_STOP.has(clean)) return;
                        targetSet.add(clean);
                        const st = stemEn(clean);
                        if (st && st.length >= 2) targetSet.add(st);
                    });
                });
        };

        // Layer 1: Direct MACULA BSB Glosses mapped to WLC Hebrew tokens (exact BSB alignment when cached)
        const hebMaculaTerms = hebWords.map(() => new Set());
        if (Array.isArray(maculaVerseWords) && maculaVerseWords.length && hebWords.length) {
            const wlcCons = hebWords.map((w) => normHeb(w[0]));
            let hCursor = 0;
            maculaVerseWords.forEach((mw) => {
                if (!mw || !mw.gloss) return;
                const mCons = normHeb(mw.surface || '');
                let hit = -1;
                if (mCons) {
                    for (let h = hCursor; h <= Math.min(wlcCons.length - 1, hCursor + 4); h++) {
                        if (wlcCons[h] === mCons || wlcCons[h].includes(mCons) || mCons.includes(wlcCons[h])) {
                            hit = h; break;
                        }
                    }
                }
                if (hit !== -1) {
                    addGlossWordsToSet(mw.gloss, hebMaculaTerms[hit], false);
                    hCursor = hit;
                }
            });
        }

        // Layer 2A: Hebrew Strong's Dictionary terms (H1-H8674) for every WLC Hebrew token
        const hebDictTerms = hebWords.map((wTuple, hi) => {
            const set = new Set();
            const lemmaRaw = String((wTuple && wTuple[1]) || '');
            const morphRaw = String((wTuple && wTuple[2]) || '');
            if (typeof strongsHebrewDictionary !== 'undefined' && lemmaRaw) {
                const nums = lemmaRaw.match(/\d{1,4}/g) || [];
                nums.forEach((digits) => {
                    const code = 'H' + parseInt(digits, 10);
                    const entry = strongsHebrewDictionary[code] || strongsHebrewDictionary['H' + digits];
                    if (entry) {
                        addGlossWordsToSet(entry.kjv_def, set, true);
                        addGlossWordsToSet(entry.strongs_def, set, true);
                    }
                });
            }
            // Add common Hebrew prefix meanings (c=and, b=in, l=to/for, m=from, d=the)
            if (/^H?C\b|\bC\//i.test(morphRaw) || /\bc\//i.test(lemmaRaw)) set.add('and');
            if (/\bb\//i.test(lemmaRaw)) { set.add('in'); set.add('into'); set.add('on'); set.add('with'); }
            if (/\bl\//i.test(lemmaRaw)) { set.add('to'); set.add('for'); set.add('into'); }
            if (/\bm\//i.test(lemmaRaw)) { set.add('from'); set.add('out'); set.add('of'); }
            if (/\bd\//i.test(lemmaRaw)) set.add('the');
            return set;
        });

        // Layer 2B: Greek LXX gloss + synonym terms
        const grkTermsCache = grkTuples.map((tuple) => {
            const [w, l, m, g] = tuple;
            const set = new Set();
            if (g) addGlossWordsToSet(g, set, false);
            const nl = normGreek(l);
            const nw = normGreek(w);
            if (nl && GRK_SYN[nl]) GRK_SYN[nl].forEach((t) => { set.add(t); set.add(stemEn(t)); });
            if (nw && GRK_SYN[nw]) GRK_SYN[nw].forEach((t) => { set.add(t); set.add(stemEn(t)); });
            if (/^RA\b|^T\b/i.test(m || '')) set.add('the');
            return set;
        });

        const scoreTermSet = (terms, tokenIdx, totalTokens, eObj, weightBoost) => {
            if (!terms || !terms.size || !eObj.lower) return 0;
            let base = 0;
            if (terms.has(eObj.lower)) base = EN_STOP.has(eObj.lower) ? 1.5 : 4.2;
            else if (eObj.stem && terms.has(eObj.stem)) base = EN_STOP.has(eObj.lower) ? 1.2 : 3.5;
            else if (eObj.stem.length >= 4) {
                for (const t of terms) {
                    if (t.length >= 4 && (eObj.stem.startsWith(t) || t.startsWith(eObj.stem))) { base = 2.4; break; }
                }
            }
            if (!base) return 0;
            const tPos = totalTokens > 1 ? tokenIdx / (totalTokens - 1) : 0.5;
            const ePos = enParsed.length > 1 ? eObj.idx / (enParsed.length - 1) : 0.5;
            return base + (weightBoost || 0) + Math.max(0, 1.15 - Math.abs(tPos - ePos) * 1.4);
        };

        const linkEnAndHeb = (ei, hi) => {
            enToHeb[ei].add(hi);
            hebToEn[hi].add(ei);
        };
        const linkEnAndGrk = (ei, gi) => {
            enToGrk[ei].add(gi);
            grkToEn[gi].add(ei);
        };

        // Pass 1: MACULA exact BSB gloss -> Hebrew matching (highest precision)
        hebMaculaTerms.forEach((mTerms, hi) => {
            if (!mTerms.size) return;
            enParsed.forEach((eObj) => {
                if (!eObj.lower || EN_STOP.has(eObj.lower)) return;
                const sc = scoreTermSet(mTerms, hi, hebWords.length, eObj, 1.5);
                if (sc >= 4.2) linkEnAndHeb(eObj.idx, hi);
            });
        });

        // Pass 2: Greek non-articles -> English matching
        grkTuples.forEach((tuple, gi) => {
            const isArt = /^RA\b|^T\b/i.test(tuple[2] || '') || normGreek(tuple[1]) === 'ο';
            if (isArt) return;
            let best = null;
            enParsed.forEach((eObj) => {
                const sc = scoreTermSet(grkTermsCache[gi], gi, grkTuples.length, eObj, 0);
                if (sc > 0 && (!best || sc > best.sc)) best = { ei: eObj.idx, sc };
            });
            if (best) linkEnAndGrk(best.ei, gi);
        });

        // Pass 3: Hebrew Strong's -> English matching for every English content word still unlinked
        //         (catches OT Hebrew idioms & modern BSB words whose LXX gloss differs!)
        const EXTRA_EN_STOP = new Set([
            'and', 'the', 'a', 'an', 'of', 'to', 'in', 'into', 'for', 'from', 'on', 'upon', 'at', 'by', 'with',
            'as', 'be', 'is', 'am', 'are', 'was', 'were', 'been', 'being', 'it', 'its', 'that', 'this', 'these',
            'those', 'there', 'then', 'but', 'or', 'nor', 'so', 'not', 'no', 'if', 'his', 'her', 'their', 'my',
            'your', 'our', 'he', 'she', 'they', 'we', 'you', 'i', 'me', 'him', 'them', 'us', 'who', 'which', 'what'
        ]);

        enParsed.forEach((eObj) => {
            if (!eObj.lower || enToHeb[eObj.idx].size > 0 || enToGrk[eObj.idx].size > 0) return;
            if (EXTRA_EN_STOP.has(eObj.lower)) return;

            let bestHeb = null;
            for (let hi = 0; hi < hebWords.length; hi++) {
                const sc = scoreTermSet(hebDictTerms[hi], hi, hebWords.length, eObj, 0);
                if (sc >= 2.6 && (!bestHeb || sc > bestHeb.sc)) {
                    bestHeb = { hi, sc };
                }
            }
            if (bestHeb) {
                linkEnAndHeb(eObj.idx, bestHeb.hi);
                return;
            }

            // Secondary reverse check against Greek glosses for unmatched English content words
            let bestGrk = null;
            for (let gi = 0; gi < grkTuples.length; gi++) {
                const isArt = /^RA\b|^T\b/i.test(grkTuples[gi][2] || '') || normGreek(grkTuples[gi][1]) === 'ο';
                if (isArt) continue;
                const sc = scoreTermSet(grkTermsCache[gi], gi, grkTuples.length, eObj, 0);
                if (sc >= 2.4 && (!bestGrk || sc > bestGrk.sc)) {
                    bestGrk = { gi, sc };
                }
            }
            if (bestGrk) linkEnAndGrk(eObj.idx, bestGrk.gi);
        });

        // Pass 4: Greek articles anchor to "the" right before their governed noun
        grkTuples.forEach((tuple, gi) => {
            const isArt = /^RA\b|^T\b/i.test(tuple[2] || '') || normGreek(tuple[1]) === 'ο';
            if (!isArt || gi + 1 >= grkTuples.length) return;
            const nextEn = Array.from(grkToEn[gi + 1]);
            if (nextEn.length) {
                const head = nextEn[0];
                if (head > 0 && enParsed[head - 1].lower === 'the') {
                    linkEnAndGrk(head - 1, gi);
                }
            }
        });

        // Layer 3: Anchor-Based Monotonic Gap Matching (eliminates orphan English content words
        //          like BSB "branched" sitting right between two already-anchored words!)
        const getEnHebAnchor = (ei) => {
            if (enToHeb[ei].size) return Array.from(enToHeb[ei])[0];
            for (const gi of enToGrk[ei]) {
                if (grkToHeb[gi] && grkToHeb[gi].size) return Array.from(grkToHeb[gi])[0];
            }
            return -1;
        };

        const hebHasAnyEn = (hi) => {
            if (hebToEn[hi].size) return true;
            for (const gi of hebToGrk[hi]) {
                if (grkToEn[gi] && grkToEn[gi].size) return true;
            }
            return false;
        };

        const isHebMinorParticle = (hi) => {
            const wTuple = hebWords[hi];
            if (!wTuple) return true;
            const l = String(wTuple[1] || '');
            const m = String(wTuple[2] || '');
            // Direct object marker (H853), standalone conjunction, standalone article/preposition
            if (/\b853\b/.test(l)) return true;
            if (/^H?(C|To|Td|R)$/.test(m)) return true;
            return false;
        };

        if (hebWords.length > 0 && enParsed.length > 0) {
            for (let ei = 0; ei < enParsed.length; ei++) {
                const eObj = enParsed[ei];
                if (!eObj.lower || eObj.lower.length < 3 || EXTRA_EN_STOP.has(eObj.lower)) continue;
                if (enToHeb[ei].size > 0 || enToGrk[ei].size > 0) continue;

                // Find nearest anchored English tokens on the left & right
                let leftH = 0;
                for (let l = ei - 1; l >= 0; l--) {
                    const ah = getEnHebAnchor(l);
                    if (ah !== -1) { leftH = ah; break; }
                }
                let rightH = hebWords.length - 1;
                for (let r = ei + 1; r < enParsed.length; r++) {
                    const ah = getEnHebAnchor(r);
                    if (ah !== -1) { rightH = ah; break; }
                }

                const lo = Math.min(leftH, rightH);
                const hiBound = Math.max(leftH, rightH);
                const ePos = enParsed.length > 1 ? ei / (enParsed.length - 1) : 0.5;

                // Collect unmatched Hebrew content tokens inside [lo..hiBound] (or ±1 around expected slot)
                const candidates = [];
                for (let h = lo; h <= hiBound; h++) {
                    if (!hebHasAnyEn(h) && !isHebMinorParticle(h)) {
                        candidates.push(h);
                    }
                }
                if (candidates.length > 0 && candidates.length <= 3) {
                    let bestH = candidates[0];
                    let bestDist = Infinity;
                    candidates.forEach((h) => {
                        const hPos = hebWords.length > 1 ? h / (hebWords.length - 1) : 0.5;
                        const d = Math.abs(hPos - ePos);
                        if (d < bestDist) { bestDist = d; bestH = h; }
                    });
                    linkEnAndHeb(ei, bestH);
                }
            }
        }

        // Helper: given a clicked/hovered token in ANY column, compute the full 3-way highlight set
        function resolveTriad(lang, idx) {
            const enSet = new Set();
            const hebSet = new Set();
            const grkSet = new Set();

            if (lang === 'heb') {
                hebSet.add(idx);
                (hebToEn[idx] || []).forEach((ei) => enSet.add(ei));
                (hebToGrk[idx] || []).forEach((gi) => {
                    grkSet.add(gi);
                    (grkToEn[gi] || []).forEach((ei) => enSet.add(ei));
                });
            } else if (lang === 'grk') {
                grkSet.add(idx);
                (grkToEn[idx] || []).forEach((ei) => enSet.add(ei));
                (grkToHeb[idx] || []).forEach((hi) => {
                    hebSet.add(hi);
                    (hebToEn[hi] || []).forEach((ei) => enSet.add(ei));
                    // Also show sibling Greek words from the same Hebrew word
                    (hebToGrk[hi] || []).forEach((sgi) => {
                        grkSet.add(sgi);
                        (grkToEn[sgi] || []).forEach((ei) => enSet.add(ei));
                    });
                });
            } else if (lang === 'en') {
                enSet.add(idx);
                (enToHeb[idx] || []).forEach((hi) => {
                    hebSet.add(hi);
                    (hebToGrk[hi] || []).forEach((gi) => grkSet.add(gi));
                });
                (enToGrk[idx] || []).forEach((gi) => {
                    grkSet.add(gi);
                    (grkToHeb[gi] || []).forEach((hi) => {
                        hebSet.add(hi);
                        (hebToGrk[hi] || []).forEach((sgi) => grkSet.add(sgi));
                    });
                });
            }
            return { enSet, hebSet, grkSet };
        }

        return { hebMeta, grkMeta, resolveTriad };
    }

    // =========================================================================
    // PART 4: 3-COLUMN PARALLEL STUDIO UI (ENGLISH | HEBREW | GREEK LXX)
    // =========================================================================
    const triState = {
        bookNum: 1,
        chapter: 1,
        glosses: true,
        morph: true,
        syncHl: true,
        pinned: null, // { verse, lang, idx }
        verseStore: new Map() // verse -> { enWords, hebWords, grkTuples, graph, rowEl }
    };

    function getCurrentFontScale() {
        try {
            const s = parseFloat(localStorage.getItem(FONT_SCALE_KEY));
            if (s >= 0.75 && s <= 1.8) return s;
        } catch (e) {}
        return 1.0;
    }

    function setSharedFontScale(val) {
        const clamped = Math.max(0.75, Math.min(1.8, Math.round(val * 100) / 100));
        try { localStorage.setItem(FONT_SCALE_KEY, String(clamped)); } catch (e) {}
        const tri = document.getElementById('lfTriStudioOverlay');
        if (tri) tri.style.setProperty('--lf-tri-scale', String(clamped));
        const drawer = document.getElementById('lfLxxDrawer');
        if (drawer) drawer.style.setProperty('--lf-lxx-scale', String(clamped));
        const r1 = document.getElementById('lfTriFontReadout');
        if (r1) r1.textContent = `${Math.round(clamped * 100)}%`;
        const r2 = document.getElementById('lfLxxFontReadout');
        if (r2) r2.textContent = `${Math.round(clamped * 100)}%`;
    }

    function ensureTriStyles() {
        if (document.getElementById('lfTriStudioStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfTriStudioStyles';
        st.textContent = `
            #lfTriOpenBtn {
                border: 1px solid #5eead4;
                background: linear-gradient(135deg, #0f766e 0%, #0d9488 100%);
                color: #ffffff;
                font-size: 11px;
                font-weight: 700;
                border-radius: 7px;
                padding: 4px 8px;
                cursor: pointer;
                white-space: nowrap;
            }
            #lfTriOpenBtn:hover { filter: brightness(1.08); }
            #lfTriStudioOverlay {
                position: fixed; inset: 14px; z-index: 100030;
                background: rgba(255, 255, 255, 0.97);
                backdrop-filter: blur(12px);
                border: 1.5px solid #99f6e4; border-radius: 18px;
                box-shadow: 0 28px 80px rgba(15, 23, 42, 0.34);
                display: none; flex-direction: column; overflow: hidden;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #lfTriStudioOverlay.open { display: flex; }
            .lf-tri-topbar {
                display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
                padding: 11px 16px;
                background: linear-gradient(135deg, #f0fdfa 0%, #fff7ed 52%, #eef2ff 100%);
                border-bottom: 1px solid #e2e8f0;
            }
            .lf-tri-colheads {
                display: grid; grid-template-columns: 1fr 1fr 1.15fr;
                background: #f8fafc; border-bottom: 1.5px solid #e2e8f0;
                font-size: 11px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase;
            }
            .lf-tri-colheads > div { padding: 7px 14px; border-right: 1px solid #e2e8f0; }
            .lf-tri-colheads > div:last-child { border-right: none; }
            .lf-tri-body { flex: 1; overflow-y: auto; background: #ffffff; }
            .lf-tri-vrow {
                display: grid; grid-template-columns: 1fr 1fr 1.15fr;
                border-bottom: 1px solid #f1f5f9;
            }
            .lf-tri-vrow:nth-child(even) { background: rgba(248, 250, 252, 0.55); }
            .lf-tri-cell {
                padding: 10px 14px; border-right: 1px solid #f1f5f9; line-height: 1.85;
            }
            .lf-tri-cell:last-child { border-right: none; }
            .lf-tri-cell.heb-col { direction: rtl; text-align: right; }
            .lf-tri-vbadge {
                display: inline-block; min-width: 22px; font-size: calc(10.5px * var(--lf-tri-scale, 1));
                font-weight: 800; color: #0f766e; background: #f0fdfa; border: 1px solid #99f6e4;
                border-radius: 5px; text-align: center; padding: 0 4px; margin-right: 6px;
                line-height: 1.55; vertical-align: middle;
            }
            .lf-tri-cell.heb-col .lf-tri-vbadge { margin-right: 0; margin-left: 7px; color: #9a3412; background: #fff7ed; border-color: #fdba74; }
            .lf-tri-tok {
                display: inline-block; padding: 1px 3px; margin: 1px 1px; border-radius: 5px;
                cursor: pointer; transition: background 0.09s ease, box-shadow 0.09s ease;
                vertical-align: top;
            }
            .lf-tri-tok.en-tok {
                font-family: Georgia, "Times New Roman", serif;
                font-size: calc(15.5px * var(--lf-tri-scale, 1));
                color: #1e293b; line-height: 1.5;
            }
            .lf-tri-tok.heb-tok {
                font-family: "SBL Hebrew", "Ezra SIL", "Times New Roman", serif;
                font-size: calc(22px * var(--lf-tri-scale, 1));
                color: #7c2d12; line-height: 1.4; padding: 1px 4px;
            }
            .lf-tri-tok.grk-tok {
                display: inline-flex; flex-direction: column; align-items: center;
                padding: 2px 4px; margin: 1px 1.5px;
            }
            .lf-tri-grk-w {
                font-family: "SBL Greek", "Gentium Plus", Georgia, serif;
                font-size: calc(17.5px * var(--lf-tri-scale, 1));
                color: #0f172a; line-height: 1.3;
            }
            .lf-tri-grk-g {
                font-size: calc(10px * var(--lf-tri-scale, 1));
                color: #475569; line-height: 1.2; max-width: calc(116px * var(--lf-tri-scale, 1));
                overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
            }
            .lf-tri-grk-m {
                font-size: calc(9px * var(--lf-tri-scale, 1));
                font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
                color: #0f766e; line-height: 1.15;
            }
            #lfTriStudioOverlay.no-gloss .lf-tri-grk-g { display: none; }
            #lfTriStudioOverlay.no-morph .lf-tri-grk-m { display: none; }
            .lf-tri-tok.tri-hover {
                background: #fef3c7 !important;
                box-shadow: 0 0 0 1.5px #f59e0b;
            }
            .lf-tri-tok.heb-tok.tri-hover {
                background: #ffedd5 !important;
                box-shadow: 0 0 0 1.5px #f97316;
            }
            .lf-tri-tok.tri-pin {
                background: #ccfbf1 !important;
                box-shadow: 0 0 0 1.5px #0d9488;
            }
            .lf-tri-tok.heb-tok.tri-pin {
                background: #fed7aa !important;
                box-shadow: 0 0 0 1.5px #ea580c;
            }
            .lf-tri-inspector {
                display: none; border-top: 1.5px solid #99f6e4;
                background: linear-gradient(90deg, #f8fafc 0%, #fff7ed 50%, #f0fdfa 100%);
                padding: 10px 16px; position: relative;
            }
            .lf-tri-inspector.open { display: block; }
            .lf-tri-insp-grid {
                display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px;
                padding-right: 30px; font-size: calc(12.5px * var(--lf-tri-scale, 1));
            }
            .lf-tri-insp-box {
                background: rgba(255,255,255,0.88); border: 1px solid #e2e8f0;
                border-radius: 10px; padding: 8px 11px;
            }
        `;
        document.head.appendChild(st);
    }

    function clearTriClass(cls) {
        const body = document.getElementById('lfTriBody');
        if (!body) return;
        body.querySelectorAll(`.${cls}`).forEach((el) => el.classList.remove(cls));
    }

    function clearTriPin() {
        triState.pinned = null;
        clearTriClass('tri-pin');
        const insp = document.getElementById('lfTriInspector');
        if (insp) insp.classList.remove('open');
    }

    function applyTriHighlight(verseNum, lang, idx, mode) {
        const entry = triState.verseStore.get(verseNum);
        if (!entry) return null;
        const cls = mode === 'pin' ? 'tri-pin' : 'tri-hover';
        clearTriClass(cls);

        const triad = triState.syncHl
            ? entry.graph.resolveTriad(lang, idx)
            : {
                enSet: lang === 'en' ? new Set([idx]) : new Set(),
                hebSet: lang === 'heb' ? new Set([idx]) : new Set(),
                grkSet: lang === 'grk' ? new Set([idx]) : new Set()
            };

        const row = entry.rowEl;
        triad.enSet.forEach((i) => {
            const el = row.querySelector(`.lf-tri-tok.en-tok[data-i="${i}"]`);
            if (el) el.classList.add(cls);
        });
        triad.hebSet.forEach((i) => {
            const el = row.querySelector(`.lf-tri-tok.heb-tok[data-i="${i}"]`);
            if (el) el.classList.add(cls);
        });
        triad.grkSet.forEach((i) => {
            const el = row.querySelector(`.lf-tri-tok.grk-tok[data-i="${i}"]`);
            if (el) el.classList.add(cls);
        });
        return triad;
    }

    function renderTriInspector(verseNum, triad) {
        const insp = document.getElementById('lfTriInspector');
        const entry = triState.verseStore.get(verseNum);
        if (!insp || !entry || !triad) return;

        const enPicked = Array.from(triad.enSet).sort((a, b) => a - b).map((i) => entry.enWords[i]).filter(Boolean);
        const hebPicked = Array.from(triad.hebSet).sort((a, b) => a - b).map((i) => ({ w: entry.hebWords[i], meta: entry.graph.hebMeta[i] })).filter((x) => x.w);
        const grkPicked = Array.from(triad.grkSet).sort((a, b) => a - b).map((i) => ({ t: entry.grkTuples[i], meta: entry.graph.grkMeta[i] })).filter((x) => x.t);

        const enHtml = enPicked.length
            ? `<div style="font-family:Georgia,serif;font-size:17px;font-weight:700;color:#0f172a;">“${escapeHtml(enPicked.join(' '))}”</div>
               <div style="font-size:11.5px;color:#64748b;margin-top:3px;">${escapeHtml(BOOK_BY_NUM[triState.bookNum]?.name || '')} ${triState.chapter}:${verseNum} (BSB)</div>`
            : `<span style="color:#94a3b8;font-size:12px;">No direct English token matched</span>`;

        const hebHtml = hebPicked.length
            ? hebPicked.map(({ w, meta }) => `
                <div style="margin-bottom:4px;">
                    <span dir="rtl" style="font-family:'SBL Hebrew','Ezra SIL',serif;font-size:21px;font-weight:700;color:#7c2d12;">${escapeHtml(w[0])}</span>
                    ${w[1] ? `<span style="margin-left:6px;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:4px;background:#ffedd5;color:#9a3412;">H${escapeHtml(w[1])}</span>` : ''}
                    ${w[2] ? `<div style="font-size:11px;color:#475569;"><code>${escapeHtml(w[2])}</code> — ${escapeHtml(decodeHebrewMorph(w[2]))}</div>` : ''}
                    ${meta && meta.notes.length ? `<div style="font-size:11px;color:#9a3412;font-style:italic;">${escapeHtml(meta.notes.join(' '))}</div>` : ''}
                </div>
            `).join('')
            : `<span style="color:#0f766e;font-size:12px;font-weight:600;">+ LXX Plus (no direct Hebrew word in CATSS)</span>`;

        const grkHtml = grkPicked.length
            ? grkPicked.map(({ t, meta }) => `
                <div style="margin-bottom:4px;">
                    <span style="font-family:'SBL Greek',Georgia,serif;font-size:18px;font-weight:700;color:#0f172a;">${escapeHtml(t[0])}</span>
                    ${t[1] ? ` <span style="font-size:12.5px;color:#475569;">(${escapeHtml(t[1])})</span>` : ''}
                    ${t[4] ? `<span style="margin-left:5px;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:4px;background:#ccfbf1;color:#0f766e;">${escapeHtml(t[4])}</span>` : ''}
                    ${t[3] ? `<div style="font-size:12px;color:#334155;"><strong>Gloss:</strong> ${escapeHtml(t[3])}</div>` : ''}
                    ${t[2] ? `<div style="font-size:11px;color:#0f766e;"><code>${escapeHtml(t[2])}</code> — ${escapeHtml(decodeGreekMorph(t[2]))}</div>` : ''}
                    ${meta && meta.notes.length ? `<div style="font-size:11px;color:#9a3412;font-style:italic;">${escapeHtml(meta.notes.join(' '))}</div>` : ''}
                </div>
            `).join('')
            : `<span style="color:#991b1b;font-size:12px;font-weight:600;">− MT Minus (no direct Greek word in CATSS)</span>`;

        insp.innerHTML = `
            <button type="button" id="lfTriInspClose" title="Unpin (Esc)" style="position:absolute;top:8px;right:10px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:11px;font-weight:700;border-radius:6px;padding:2px 7px;cursor:pointer;">✕</button>
            <div class="lf-tri-insp-grid">
                <div class="lf-tri-insp-box">
                    <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#475569;margin-bottom:4px;">English (BSB)</div>
                    ${enHtml}
                </div>
                <div class="lf-tri-insp-box" style="border-color:#fed7aa;">
                    <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#9a3412;margin-bottom:4px;">Hebrew (MT — WLC / CATSS)</div>
                    ${hebHtml}
                </div>
                <div class="lf-tri-insp-box" style="border-color:#99f6e4;">
                    <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#0f766e;margin-bottom:4px;">Greek (LXX — Rahlfs 1935)</div>
                    ${grkHtml}
                </div>
            </div>
        `;
        insp.querySelector('#lfTriInspClose').onclick = () => clearTriPin();
        insp.classList.add('open');
    }

    async function renderTriStudioChapter() {
        const body = document.getElementById('lfTriBody');
        const chapSel = document.getElementById('lfTriChapSel');
        const bookSel = document.getElementById('lfTriBookSel');
        const catssBanner = document.getElementById('lfTriCatssBadge');
        if (!body) return;

        clearTriPin();
        triState.verseStore.clear();
        if (bookSel) bookSel.value = String(triState.bookNum);

        body.innerHTML = `<div style="padding:36px;text-align:center;color:#475569;font-size:13.5px;">Loading <strong>${escapeHtml(BOOK_BY_NUM[triState.bookNum]?.name || '')} ${triState.chapter}</strong> (BSB + Pointed WLC Hebrew + Tagged LXX)...</div>`;

        // Clear memoized CATSS in case user just imported a new .par book
        memCatss.delete(triState.bookNum);

        const [lxxBook, catssBook, wlcBook, maculaOtBook] = await Promise.all([
            getLxxBook(triState.bookNum),
            getCatssBook(triState.bookNum),
            getWlcBook(triState.bookNum),
            getCachedMaculaOtBook(triState.bookNum)
        ]);

        // Populate chapter dropdown from WLC or LXX
        const chapSource = wlcBook || lxxBook || {};
        const chaps = Object.keys(chapSource).map((k) => parseInt(k, 10)).filter((n) => n > 0).sort((a, b) => a - b);
        if (chaps.length && !chaps.includes(triState.chapter)) triState.chapter = chaps[0];
        if (chapSel) {
            chapSel.innerHTML = (chaps.length ? chaps : [1]).map((c) => `<option value="${c}"${c === triState.chapter ? ' selected' : ''}>Ch. ${c}</option>`).join('');
        }

        if (catssBanner) {
            if (catssBook) {
                catssBanner.textContent = `✓ CATSS Exact MT↔LXX Active`;
                catssBanner.style.background = '#ffedd5';
                catssBanner.style.color = '#9a3412';
                catssBanner.style.borderColor = '#fdba74';
            } else {
                catssBanner.textContent = `+ Import CATSS .par for ${BOOK_BY_NUM[triState.bookNum]?.name || 'Book'}`;
                catssBanner.style.background = '#f8fafc';
                catssBanner.style.color = '#64748b';
                catssBanner.style.borderColor = '#cbd5e1';
            }
        }

        const enChap = await getEnglishBsbChapter(triState.bookNum, triState.chapter);
        const wlcChap = (wlcBook && wlcBook[triState.chapter]) || {};

        // Collect sorted verse numbers
        const vSet = new Set();
        Object.keys(enChap).forEach((v) => vSet.add(parseInt(v, 10)));
        Object.keys(wlcChap).forEach((v) => vSet.add(parseInt(v, 10)));
        const lxxChapStart = mapEngToLxx(triState.bookNum, triState.chapter, 1).c;
        if (lxxBook && lxxBook[lxxChapStart]) {
            Object.keys(lxxBook[lxxChapStart]).forEach((v) => vSet.add(parseInt(v, 10)));
        }
        const verses = Array.from(vSet).filter((v) => v > 0).sort((a, b) => a - b);

        if (!verses.length) {
            body.innerHTML = `<div style="padding:36px;text-align:center;color:#64748b;">No verse data found for this chapter. Make sure Tagged LXX is synced first.</div>`;
            return;
        }

        const frag = document.createDocumentFragment();
        verses.forEach((vNum) => {
            const enText = enChap[vNum] || '';
            const enWords = enText ? enText.split(/\s+/).filter(Boolean) : [];

            const mappedLxx = mapEngToLxx(triState.bookNum, triState.chapter, vNum);
            const grkTuples = (lxxBook && lxxBook[mappedLxx.c] && lxxBook[mappedLxx.c][mappedLxx.v]) || [];

            // Resolve CATSS rows for this verse (check MT numbering first, then LXX numbering)
            let catssRows = null;
            if (catssBook) {
                catssRows = (catssBook[triState.chapter] && catssBook[triState.chapter][vNum]) ||
                    (catssBook[mappedLxx.c] && catssBook[mappedLxx.c][mappedLxx.v]) || null;
            }

            // Use pointed WLC Hebrew if available; fall back cleanly to CATSS Hebrew groups if offline
            let hebWords = wlcChap[vNum] || [];
            if (!hebWords.length && catssRows && catssRows.length) {
                const groups = new Map();
                catssRows.forEach((r) => {
                    if (r.hg < 0 || !r.h) return;
                    if (!groups.has(r.hg)) groups.set(r.hg, []);
                    groups.get(r.hg).push(r.h);
                });
                hebWords = Array.from(groups.values()).map((parts) => [parts.join('').replace(/־(?=[^\s])/g, ''), '', '', 0]);
            }

            const maculaVerseWords = (maculaOtBook && maculaOtBook.verses) ? (maculaOtBook.verses[`${triState.chapter}_${vNum}`] || null) : null;
            const graph = buildVerseAlignmentGraph(enWords, hebWords, grkTuples, catssRows, maculaVerseWords);

            const rowEl = document.createElement('div');
            rowEl.className = 'lf-tri-vrow';
            rowEl.dataset.v = String(vNum);

            // Column 1: English (BSB)
            const enCell = document.createElement('div');
            enCell.className = 'lf-tri-cell en-col';
            enCell.innerHTML = `<span class="lf-tri-vbadge">${vNum}</span>`;
            enWords.forEach((w, i) => {
                const sp = document.createElement('span');
                sp.className = 'lf-tri-tok en-tok';
                sp.dataset.lang = 'en';
                sp.dataset.v = String(vNum);
                sp.dataset.i = String(i);
                sp.textContent = w;
                enCell.appendChild(sp);
                enCell.appendChild(document.createTextNode(' '));
            });

            // Column 2: Hebrew (MT)
            const hebCell = document.createElement('div');
            hebCell.className = 'lf-tri-cell heb-col';
            hebCell.innerHTML = `<span class="lf-tri-vbadge">${vNum}</span>`;
            hebWords.forEach((wTuple, i) => {
                const sp = document.createElement('span');
                sp.className = 'lf-tri-tok heb-tok';
                sp.dataset.lang = 'heb';
                sp.dataset.v = String(vNum);
                sp.dataset.i = String(i);
                sp.textContent = wTuple[0];
                hebCell.appendChild(sp);
                hebCell.appendChild(document.createTextNode(wTuple[3] ? '־' : ' '));
            });

            // Column 3: Greek (LXX)
            const grkCell = document.createElement('div');
            grkCell.className = 'lf-tri-cell grk-col';
            grkCell.innerHTML = `<span class="lf-tri-vbadge">${mappedLxx.v}</span>`;
            grkTuples.forEach((t, i) => {
                const sp = document.createElement('span');
                sp.className = 'lf-tri-tok grk-tok';
                sp.dataset.lang = 'grk';
                sp.dataset.v = String(vNum);
                sp.dataset.i = String(i);
                sp.innerHTML = `
                    <span class="lf-tri-grk-w">${escapeHtml(t[0])}</span>
                    ${t[3] ? `<span class="lf-tri-grk-g">${escapeHtml(t[3])}</span>` : ''}
                    ${t[2] ? `<span class="lf-tri-grk-m">${escapeHtml(t[2])}</span>` : ''}
                `;
                grkCell.appendChild(sp);
            });

            rowEl.appendChild(enCell);
            rowEl.appendChild(hebCell);
            rowEl.appendChild(grkCell);
            frag.appendChild(rowEl);

            triState.verseStore.set(vNum, { enWords, hebWords, grkTuples, graph, rowEl });
        });

        body.innerHTML = '';
        body.appendChild(frag);
    }

    function ensureTriStudioDOM() {
        if (document.getElementById('lfTriStudioOverlay')) return;
        ensureTriStyles();

        const ov = document.createElement('div');
        ov.id = 'lfTriStudioOverlay';
        ov.className = 'modal';
        ov.innerHTML = `
            <div class="lf-tri-topbar">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong style="font-size:15px;color:#0f766e;">◫ 3-Way Parallel Studio</strong>
                    <select id="lfTriBookSel" class="lf-lxx-select">
                        ${OT_BOOKS.map(([n, name]) => `<option value="${n}">${escapeHtml(name)}</option>`).join('')}
                    </select>
                    <select id="lfTriChapSel" class="lf-lxx-select"></select>
                    <button type="button" class="lf-lxx-btn active" id="lfTriGlossBtn">Glosses: On</button>
                    <button type="button" class="lf-lxx-btn active" id="lfTriMorphBtn">Morph: On</button>
                    <button type="button" class="lf-lxx-btn active" id="lfTriSyncBtn">Sync-HL: On</button>
                    <button type="button" class="lf-lxx-btn" id="lfTriCatssBadge" title="Open CATSS MT↔LXX importer"></button>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                    <div class="lf-lxx-font-group" title="Adjust font size across all 3 columns">
                        <button type="button" class="lf-lxx-font-btn" id="lfTriFontDec">A−</button>
                        <span class="lf-lxx-font-readout" id="lfTriFontReadout">100%</span>
                        <button type="button" class="lf-lxx-font-btn" id="lfTriFontInc">A+</button>
                    </div>
                    <button type="button" class="lf-lxx-btn" id="lfTriCloseBtn">✕ Close</button>
                </div>
            </div>
            <div class="lf-tri-colheads">
                <div style="color:#334155;">English — Berean Standard Bible (BSB)</div>
                <div style="color:#9a3412;text-align:right;">Hebrew — Masoretic Text (WLC / CATSS)</div>
                <div style="color:#0f766e;">Greek — Tagged Septuagint (Rahlfs 1935)</div>
            </div>
            <div class="lf-tri-body" id="lfTriBody"></div>
            <div class="lf-tri-inspector" id="lfTriInspector"></div>
        `;
        document.body.appendChild(ov);
        setSharedFontScale(getCurrentFontScale());

        ov.querySelector('#lfTriCloseBtn').onclick = () => closeTriStudio();
        ov.querySelector('#lfTriBookSel').onchange = (e) => {
            triState.bookNum = parseInt(e.target.value, 10);
            triState.chapter = 1;
            renderTriStudioChapter();
        };
        ov.querySelector('#lfTriChapSel').onchange = (e) => {
            triState.chapter = parseInt(e.target.value, 10);
            renderTriStudioChapter();
        };

        const gBtn = ov.querySelector('#lfTriGlossBtn');
        gBtn.onclick = () => {
            triState.glosses = !triState.glosses;
            gBtn.textContent = triState.glosses ? 'Glosses: On' : 'Glosses: Off';
            gBtn.classList.toggle('active', triState.glosses);
            ov.classList.toggle('no-gloss', !triState.glosses);
        };
        const mBtn = ov.querySelector('#lfTriMorphBtn');
        mBtn.onclick = () => {
            triState.morph = !triState.morph;
            mBtn.textContent = triState.morph ? 'Morph: On' : 'Morph: Off';
            mBtn.classList.toggle('active', triState.morph);
            ov.classList.toggle('no-morph', !triState.morph);
        };
        const sBtn = ov.querySelector('#lfTriSyncBtn');
        sBtn.onclick = () => {
            triState.syncHl = !triState.syncHl;
            sBtn.textContent = triState.syncHl ? 'Sync-HL: On' : 'Sync-HL: Off';
            sBtn.classList.toggle('active', triState.syncHl);
            if (!triState.syncHl) { clearTriClass('tri-hover'); clearTriPin(); }
        };
        ov.querySelector('#lfTriCatssBadge').onclick = () => {
            const mgr = document.getElementById('lfCatssMgrBtn');
            if (mgr) mgr.click();
        };
        ov.querySelector('#lfTriFontDec').onclick = () => setSharedFontScale(getCurrentFontScale() - 0.1);
        ov.querySelector('#lfTriFontInc').onclick = () => setSharedFontScale(getCurrentFontScale() + 0.1);
        ov.querySelector('#lfTriFontReadout').onclick = () => setSharedFontScale(1.0);

        // Delegated hover & click inside #lfTriBody — clicking blank space or same word cleanly unpins!
        const body = ov.querySelector('#lfTriBody');
        body.addEventListener('mouseover', (e) => {
            const tok = e.target && e.target.closest && e.target.closest('.lf-tri-tok');
            if (!tok) { clearTriClass('tri-hover'); return; }
            applyTriHighlight(parseInt(tok.dataset.v, 10), tok.dataset.lang, parseInt(tok.dataset.i, 10), 'hover');
        });
        body.addEventListener('mouseleave', () => clearTriClass('tri-hover'));
        body.addEventListener('click', (e) => {
            const tok = e.target && e.target.closest && e.target.closest('.lf-tri-tok');
            if (!tok) {
                clearTriPin();
                return;
            }
            const v = parseInt(tok.dataset.v, 10);
            const lang = tok.dataset.lang;
            const i = parseInt(tok.dataset.i, 10);
            if (triState.pinned && triState.pinned.v === v && triState.pinned.lang === lang && triState.pinned.i === i) {
                clearTriPin();
                return;
            }
            triState.pinned = { v, lang, i };
            const triad = applyTriHighlight(v, lang, i, 'pin');
            renderTriInspector(v, triad);
        });
    }

    function openTriStudio() {
        ensureTriStudioDOM();
        // Sync to whatever book/chapter is active in the LXX drawer
        const bSel = document.getElementById('lfLxxBookSel');
        const cSel = document.getElementById('lfLxxChapSel');
        if (bSel && bSel.value) triState.bookNum = parseInt(bSel.value, 10);
        if (cSel && cSel.value) triState.chapter = parseInt(cSel.value, 10);

        const ov = document.getElementById('lfTriStudioOverlay');
        setSharedFontScale(getCurrentFontScale());
        ov.classList.add('open');
        renderTriStudioChapter();
    }

    function closeTriStudio() {
        clearTriPin();
        const ov = document.getElementById('lfTriStudioOverlay');
        if (ov) ov.classList.remove('open');
    }

    // Inject the "◫ 3-Way" button into the LXX drawer header
    function injectTriButton() {
        ensureTriStyles();
        const halfBtn = document.getElementById('lfLxxHalfSnapBtn');
        if (halfBtn && halfBtn.parentElement && !document.getElementById('lfTriOpenBtn')) {
            const btn = document.createElement('button');
            btn.id = 'lfTriOpenBtn';
            btn.type = 'button';
            btn.textContent = '◫ 3-Way';
            btn.title = 'Open 3-Column Parallel Studio (English BSB | Hebrew MT | Greek LXX) with Sync Highlighting';
            btn.onclick = () => openTriStudio();
            const fontGrp = document.getElementById('lfLxxFontGroup');
            halfBtn.parentElement.insertBefore(btn, fontGrp || halfBtn);
        }
        addInspectorClearButton();
    }

    function init() {
        injectTriButton();
        setTimeout(injectTriButton, 300);
        if (document.body && typeof MutationObserver !== 'undefined') {
            const obs = new MutationObserver(() => {
                injectTriButton();
                // Auto-refresh 3-Way Studio if user imports a new CATSS .par book while it's open
                const ov = document.getElementById('lfTriStudioOverlay');
                const catssModal = document.getElementById('lfCatssModalOverlay');
                if (ov && ov.classList.contains('open') && catssModal && !catssModal.classList.contains('open')) {
                    const mgrBtn = document.getElementById('lfCatssMgrBtn');
                    const sig = mgrBtn ? mgrBtn.textContent : '';
                    if (ov.dataset.lastCatssSig && ov.dataset.lastCatssSig !== sig) {
                        ov.dataset.lastCatssSig = sig;
                        renderTriStudioChapter();
                    } else if (!ov.dataset.lastCatssSig) {
                        ov.dataset.lastCatssSig = sig;
                    }
                }
            });
            obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();


	/* === LEXFLOW ADD-ON: PUBLIC-DOMAIN LSJ GREEK-ENGLISH LEXICON (PERSEUS / CELANO UNICODE + OFFLINE IDB) === */
(function () {
    const CELANO_RAW = 'https://raw.githubusercontent.com/gcelano/LSJ_GreekUnicode/master/';
    const CELANO_CDN = 'https://cdn.jsdelivr.net/gh/gcelano/LSJ_GreekUnicode@master/';
    const PERSEUS_RAW = 'https://raw.githubusercontent.com/PerseusDL/lexica/master/CTS_XML_TEI/perseus/pdllex/grc/lsj/';
    const PERSEUS_CDN = 'https://cdn.jsdelivr.net/gh/PerseusDL/lexica@master/CTS_XML_TEI/perseus/pdllex/grc/lsj/';

    const IDB_NAME = 'LexFlow_LSJ_Lexicon_v1';
    const IDB_VOLS = 'volumes';
    const IDB_META = 'meta';
    const TOTAL_VOLS = 27;

    const GREEK_ALPHA = 'αβγδεζηθικλμνξοπρστυφχψω';
    const ALPHA_RANK = {};
    for (let i = 0; i < GREEK_ALPHA.length; i++) ALPHA_RANK[GREEK_ALPHA[i]] = i;

    // Initial volume estimate across Perseus/Celano grc.lsj.perseus-eng1..27.xml (auto-corrects via binary search)
    const INITIAL_VOL_GUESS = {
        α: 1, β: 2, γ: 3, δ: 4, ε: 5, ζ: 7, η: 8, θ: 9, ι: 10, κ: 11, λ: 12,
        μ: 13, ν: 14, ξ: 15, ο: 16, π: 17, ρ: 18, σ: 19, τ: 20, υ: 21, φ: 22, χ: 23, ψ: 24, ω: 25
    };

    const BETA_TO_GRK = {
        A: 'α', B: 'β', G: 'γ', D: 'δ', E: 'ε', Z: 'ζ', H: 'η', Q: 'θ',
        I: 'ι', K: 'κ', L: 'λ', M: 'μ', N: 'ν', C: 'ξ', O: 'ο', P: 'π',
        R: 'ρ', S: 'σ', T: 'τ', U: 'υ', F: 'φ', X: 'χ', Y: 'ψ', W: 'ω'
    };

    const KOINE_TO_ATTIC_REWRITES = [
        [/^γινομ/, 'γιγνομ'],
        [/^γινωσκ/, 'γιγνωσκ'],
        [/^ουθει/, 'ουδει'],
        [/^μηθει/, 'μηδει'],
        [/^ειπον$/, 'λεγω'],
        [/^ειδον$/, 'οραω'],
        [/σσω$/, 'ττω'],
        [/σσα$/, 'ττα'],
        [/σσομ/, 'ττομ']
    ];

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function normGreek(s) {
        return String(s || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/ς/g, 'σ')
            .replace(/[^α-ω]/g, '');
    }

    function compareGreek(a, b) {
        const len = Math.min(a.length, b.length);
        for (let i = 0; i < len; i++) {
            const ra = ALPHA_RANK[a[i]];
            const rb = ALPHA_RANK[b[i]];
            if (ra !== rb) return (ra ?? 99) - (rb ?? 99);
        }
        return a.length - b.length;
    }

    function betacodeToGreekSimple(str) {
        const up = String(str || '').toUpperCase();
        let out = '';
        for (let i = 0; i < up.length; i++) {
            if (BETA_TO_GRK[up[i]]) out += BETA_TO_GRK[up[i]];
        }
        return out.endsWith('σ') ? out.slice(0, -1) + 'ς' : out;
    }

    // Allows searching LSJ using either Greek script OR simple Latin transliteration (e.g. "poieo", "arche", "theos")
    function latinToGreekQuery(raw) {
        const s = String(raw || '').trim();
        if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(s)) return normGreek(s);
        let low = s.toLowerCase().replace(/[^a-z]/g, '');
        if (!low) return '';
        low = low
            .replace(/th/g, 'θ')
            .replace(/ph/g, 'φ')
            .replace(/ch/g, 'χ')
            .replace(/ps/g, 'ψ')
            .replace(/rh/g, 'ρ')
            .replace(/^h(?=[aeiouy])/, '');
        const map = {
            a: 'α', b: 'β', g: 'γ', d: 'δ', e: 'ε', z: 'ζ', i: 'ι', k: 'κ',
            l: 'λ', m: 'μ', n: 'ν', x: 'ξ', o: 'ο', p: 'π', r: 'ρ', s: 'σ',
            t: 'τ', u: 'υ', y: 'υ', f: 'φ', c: 'κ', w: 'ω', q: 'θ', h: 'η'
        };
        let out = '';
        for (let i = 0; i < low.length; i++) {
            out += map[low[i]] || low[i];
        }
        return normGreek(out);
    }

    function getCandidateKeys(lemma, surfaceWord) {
        const list = [];
        const add = (k) => { if (k && !list.includes(k)) list.push(k); };
        const nLem = normGreek(lemma);
        const nSurf = normGreek(surfaceWord);
        add(nLem);
        if (nLem) {
            KOINE_TO_ATTIC_REWRITES.forEach(([re, rep]) => {
                if (re.test(nLem)) add(nLem.replace(re, rep));
            });
            // Handle long/short vowel transliteration variations (e/η, o/ω) for Latin queries
            if (nLem.endsWith('ο')) add(nLem.slice(0, -1) + 'ω');
            if (nLem.endsWith('ε')) add(nLem.slice(0, -1) + 'η');
        }
        add(nSurf);
        if (nSurf && nSurf.endsWith('ν') && nSurf.length > 3) add(nSurf.slice(0, -1));
        return list;
    }

    // --- 1. INDEXEDDB CACHE FOR LSJ VOLUMES ---
    let idbPromise = null;
    const volMemCache = new Map();
    let volIndexMeta = {}; // { [volNum]: { firstKey, lastKey, count, sparse } }
    const inflightVols = new Map();

    function openIdb() {
        if (idbPromise) return idbPromise;
        idbPromise = new Promise((resolve, reject) => {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_VOLS)) db.createObjectStore(IDB_VOLS);
                if (!db.objectStoreNames.contains(IDB_META)) db.createObjectStore(IDB_META);
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
        return idbPromise;
    }

    async function idbGet(store, key) {
        const db = await openIdb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(store, 'readonly');
            const req = tx.objectStore(store).get(key);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error);
        });
    }

    async function idbPut(store, key, val) {
        const db = await openIdb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(store, 'readwrite');
            const req = tx.objectStore(store).put(val, key);
            req.onsuccess = () => resolve(true);
            req.onerror = () => reject(req.error);
        });
    }

    async function idbClearAll() {
        const db = await openIdb();
        volMemCache.clear();
        volIndexMeta = {};
        return new Promise((resolve, reject) => {
            const tx = db.transaction([IDB_VOLS, IDB_META], 'readwrite');
            tx.objectStore(IDB_VOLS).clear();
            tx.objectStore(IDB_META).clear();
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error);
        });
    }

    async function loadMetaIndex() {
        if (Object.keys(volIndexMeta).length) return volIndexMeta;
        try {
            const saved = await idbGet(IDB_META, 'volIndex');
            if (saved) volIndexMeta = saved;
        } catch (e) {}
        return volIndexMeta;
    }

    async function saveMetaIndex() {
        try { await idbPut(IDB_META, 'volIndex', volIndexMeta); } catch (e) {}
    }

    async function getCachedVolume(volNum) {
        if (volMemCache.has(volNum)) return volMemCache.get(volNum);
        const vol = await idbGet(IDB_VOLS, volNum);
        if (vol) volMemCache.set(volNum, vol);
        return vol;
    }

    // --- 2. PERSEUS / CELANO TEI-XML PARSER & CLEAN HTML FORMATTER ---
    function formatTeiEntryToHtml(rawInnerXml) {
        // Rename TEI tags that collide with HTML5 table/head tags (especially <tr> = translation!)
        let safe = String(rawInnerXml || '')
            .replace(/<\?[\s\S]*?\?>/g, '')
            .replace(/<pb\b[^>]*\/?>/gi, '')
            .replace(/<milestone\b[^>]*\/?>/gi, '')
            .replace(/<([a-zA-Z0-9_-]+)\b([^>]*)\/>/g, '<$1$2></$1>')
            .replace(/<tr(?=[\s>])/gi, '<lsj-tr')
            .replace(/<\/tr>/gi, '</lsj-tr>')
            .replace(/<title(?=[\s>])/gi, '<lsj-title')
            .replace(/<\/title>/gi, '</lsj-title>')
            .replace(/<meta(?=[\s>])/gi, '<lsj-meta')
            .replace(/<link(?=[\s>])/gi, '<lsj-link')
            .replace(/<head(?=[\s>])/gi, '<lsj-head')
            .replace(/<\/head>/gi, '</lsj-head>');

        const tpl = document.createElement('template');
        tpl.innerHTML = safe;

        // Convert any Betacode <foreign lang="greek"> if Perseus fallback was used
        tpl.content.querySelectorAll('foreign, orth, quote').forEach((el) => {
            const lang = (el.getAttribute('lang') || el.getAttribute('xml:lang') || '').toLowerCase();
            const txt = (el.textContent || '').trim();
            if ((lang === 'greek' || lang === 'grc') && txt && !/[\u0370-\u03FF\u1F00-\u1FFF]/.test(txt) && /[a-zA-Z]/.test(txt)) {
                const conv = betacodeToGreekSimple(txt);
                if (conv) el.textContent = conv;
            }
        });

        // Add clean visual markers on <sense n="...">
        tpl.content.querySelectorAll('sense').forEach((sEl) => {
            const n = (sEl.getAttribute('n') || '').trim();
            const lvl = parseInt(sEl.getAttribute('level') || '2', 10);
            sEl.setAttribute('data-lvl', String(isNaN(lvl) ? 2 : lvl));
            if (n && n !== '0') {
                const badge = document.createElement('span');
                badge.className = lvl <= 1 ? 'lf-lsj-snum major' : 'lf-lsj-snum';
                badge.textContent = `${n}. `;
                sEl.insertBefore(badge, sEl.firstChild);
            }
        });

        // Wrap in a container to serialize and highlight LXX references cleanly
        const holder = document.createElement('div');
        holder.appendChild(tpl.content.cloneNode(true));
        let html = holder.innerHTML;
        // Highlight explicit Septuagint citations inside LSJ text!
        html = html.replace(/\bLXX\b/g, '<span class="lf-lsj-lxx-pill">LXX</span>');
        return html;
    }

    function parseLsjXmlVolume(xmlText, volNum) {
        const entriesByKey = {};
        let firstKey = '';
        let lastKey = '';
        let count = 0;

        const entryRe = /<entryFree\b([^>]*)>([\s\S]*?)<\/entryFree>/gi;
        let m;
        while ((m = entryRe.exec(xmlText)) !== null) {
            const attrs = m[1] || '';
            const inner = m[2] || '';
            const idAttr = (attrs.match(/\bid\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
            const keyAttr = (attrs.match(/\bkey\s*=\s*["']([^"']+)["']/i) || [])[1] || '';

            // Extract display headword from first <orth> tag
            const orthMatch = inner.match(/<orth\b[^>]*>([\s\S]*?)<\/orth>/i);
            let orth = orthMatch ? orthMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
            if (!orth || (!/[\u0370-\u03FF\u1F00-\u1FFF]/.test(orth) && keyAttr)) {
                orth = /[\u0370-\u03FF\u1F00-\u1FFF]/.test(keyAttr) ? keyAttr : betacodeToGreekSimple(keyAttr);
            }
            const cleanOrth = orth.replace(/^\*+/, '').trim();
            const normKey = normGreek(cleanOrth.replace(/[-–—]/g, ''));
            if (!normKey) continue;

            // Extract first 2 English translations (<tr>) for quick preview
            const trs = [];
            const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
            let tm;
            while ((tm = trRe.exec(inner)) !== null && trs.length < 3) {
                const t = tm[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
                if (t && !trs.includes(t)) trs.push(t);
            }

            if (!entriesByKey[normKey]) entriesByKey[normKey] = [];
            entriesByKey[normKey].push({
                id: idAttr,
                orth: cleanOrth,
                preview: trs.join('; '),
                rawXml: inner
            });

            if (!firstKey || compareGreek(normKey, firstKey) < 0) firstKey = normKey;
            if (!lastKey || compareGreek(normKey, lastKey) > 0) lastKey = normKey;
            count++;
        }

        return { volNum, firstKey, lastKey, count, sparse: count < 15, entriesByKey };
    }

    async function fetchAndCacheVolume(volNum, onStatus) {
        const existing = await getCachedVolume(volNum);
        if (existing) return existing;
        if (inflightVols.has(volNum)) return inflightVols.get(volNum);

        const p = (async () => {
            const fname = `grc.lsj.perseus-eng${volNum}.xml`;
            const urls = [
                CELANO_RAW + fname,
                CELANO_CDN + fname,
                PERSEUS_RAW + fname,
                PERSEUS_CDN + fname
            ];
            let xmlText = '';
            let lastErr = null;
            for (let i = 0; i < urls.length; i++) {
                try {
                    if (onStatus) onStatus(`Downloading LSJ volume ${volNum}/27...`);
                    const res = await fetch(urls[i]);
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    xmlText = await res.text();
                    if (xmlText && xmlText.includes('<entryFree')) break;
                } catch (err) {
                    lastErr = err;
                }
            }
            if (!xmlText || !xmlText.includes('<entryFree')) {
                throw lastErr || new Error(`Could not fetch LSJ volume ${volNum}`);
            }

            if (onStatus) onStatus(`Indexing LSJ volume ${volNum}/27...`);
            const volObj = parseLsjXmlVolume(xmlText, volNum);
            volMemCache.set(volNum, volObj);
            await idbPut(IDB_VOLS, volNum, volObj);
            await loadMetaIndex();
            volIndexMeta[volNum] = {
                firstKey: volObj.firstKey,
                lastKey: volObj.lastKey,
                count: volObj.count,
                sparse: volObj.sparse
            };
            await saveMetaIndex();
            return volObj;
        })();

        inflightVols.set(volNum, p);
        try {
            return await p;
        } finally {
            inflightVols.delete(volNum);
        }
    }

    // Smart adaptive locator: checks cached volumes first, then converges on the exact 1..27 volume in 1-2 fetches
    async function lookupInLsj(lemma, surfaceWord, onStatus) {
        await loadMetaIndex();
        const candidates = getCandidateKeys(lemma, surfaceWord);
        if (!candidates.length) return { query: lemma || surfaceWord || '', hits: [], suggestions: [] };

        const searchInVol = (vol, candList) => {
            if (!vol || !vol.entriesByKey) return [];
            for (let i = 0; i < candList.length; i++) {
                const list = vol.entriesByKey[candList[i]];
                if (list && list.length) return list.map((item) => ({ ...item, matchedKey: candList[i] }));
            }
            return [];
        };

        const findSuggestionsInVol = (vol, primaryKey) => {
            if (!vol || !vol.entriesByKey || !primaryKey) return [];
            const keys = Object.keys(vol.entriesByKey);
            const prefix = primaryKey.slice(0, Math.min(4, primaryKey.length));
            const out = [];
            for (let i = 0; i < keys.length; i++) {
                const k = keys[i];
                if (k.startsWith(prefix) || (primaryKey.length >= 4 && primaryKey.startsWith(k) && k.length >= 3)) {
                    const first = vol.entriesByKey[k][0];
                    if (first) out.push({ key: k, orth: first.orth, preview: first.preview });
                }
                if (out.length >= 16) break;
            }
            return out;
        };

        const primaryKey = candidates[0];

        // 1. Check already-cached volumes whose alphabetical range covers primaryKey
        const cachedNums = Object.keys(volIndexMeta).map((n) => parseInt(n, 10));
        for (let i = 0; i < cachedNums.length; i++) {
            const vn = cachedNums[i];
            const m = volIndexMeta[vn];
            if (!m || m.sparse) continue;
            for (let c = 0; c < candidates.length; c++) {
                const ck = candidates[c];
                if (compareGreek(ck, m.firstKey) >= 0 && compareGreek(ck, m.lastKey) <= 0) {
                    const vol = await getCachedVolume(vn);
                    const hits = searchInVol(vol, candidates);
                    if (hits.length) return { query: lemma || surfaceWord, hits, suggestions: [], volNum: vn };
                }
            }
        }

        // 2. Adaptive bounded binary search across volumes 1..27
        let lo = 1;
        let hi = TOTAL_VOLS;
        const visited = new Set();
        let guess = INITIAL_VOL_GUESS[primaryKey[0]] || 1;
        let lastRelevantVol = null;

        for (let step = 0; step < 7 && lo <= hi; step++) {
            let vIdx = step === 0 ? Math.max(lo, Math.min(hi, guess)) : Math.floor((lo + hi) / 2);
            while (visited.has(vIdx) && vIdx < hi) vIdx++;
            while (visited.has(vIdx) && vIdx > lo) vIdx--;
            if (visited.has(vIdx)) break;
            visited.add(vIdx);

            const vol = await fetchAndCacheVolume(vIdx, onStatus);
            const hits = searchInVol(vol, candidates);
            if (hits.length) {
                return { query: lemma || surfaceWord, hits, suggestions: [], volNum: vIdx };
            }

            if (vol.sparse || !vol.firstKey) {
                // Digamma/koppa/empty volume: nudge past it
                if (vIdx <= guess) lo = vIdx + 1;
                else hi = vIdx - 1;
                continue;
            }

            if (compareGreek(primaryKey, vol.firstKey) < 0) {
                hi = vIdx - 1;
            } else if (compareGreek(primaryKey, vol.lastKey) > 0) {
                lo = vIdx + 1;
            } else {
                // Primary key falls inside this volume's range, just not exact headword match
                lastRelevantVol = vol;
                break;
            }
            if (vol.firstKey[0] === primaryKey[0] || vol.lastKey[0] === primaryKey[0]) {
                lastRelevantVol = vol;
            }
        }

        // Also check alternate Attic candidate if it starts with a different letter (e.g. εἶπον -> λέγω)
        for (let c = 1; c < candidates.length; c++) {
            const alt = candidates[c];
            if (alt[0] === primaryKey[0]) continue;
            const altGuess = INITIAL_VOL_GUESS[alt[0]];
            if (altGuess) {
                const vol = await fetchAndCacheVolume(altGuess, onStatus);
                const hits = searchInVol(vol, [alt]);
                if (hits.length) return { query: lemma || surfaceWord, hits, suggestions: [], volNum: altGuess };
            }
        }

        const suggestions = lastRelevantVol ? findSuggestionsInVol(lastRelevantVol, primaryKey) : [];
        return { query: lemma || surfaceWord, hits: [], suggestions };
    }

    // --- 3. STYLES & SEARCHABLE LSJ LEXICON MODAL ---
    function ensureLsjStyles() {
        if (document.getElementById('lfLsjStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfLsjStyles';
        st.textContent = `
            .lf-lsj-trigger-btn {
                display: inline-flex; align-items: center; gap: 4px;
                border: 1px solid #818cf8; background: #eef2ff; color: #3730a3;
                font-size: 11px; font-weight: 700; border-radius: 999px;
                padding: 2px 9px; cursor: pointer; vertical-align: middle;
                transition: all 0.12s ease; white-space: nowrap;
            }
            .lf-lsj-trigger-btn:hover { background: #e0e7ff; border-color: #4f46e5; }
            #lfLsjModalOverlay {
                position: fixed; inset: 0; z-index: 100080;
                background: rgba(15, 23, 42, 0.56); backdrop-filter: blur(5px);
                display: none; align-items: center; justify-content: center; padding: 16px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #lfLsjModalOverlay.open { display: flex; }
            .lf-lsj-card {
                width: min(760px, 95vw); max-height: 88vh; background: #ffffff;
                border-radius: 18px; border: 1.5px solid #a5b4fc;
                box-shadow: 0 28px 72px rgba(15, 23, 42, 0.36);
                display: flex; flex-direction: column; overflow: hidden;
            }
            .lf-lsj-head {
                display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
                padding: 13px 18px;
                background: linear-gradient(135deg, #eef2ff 0%, #f0fdfa 100%);
                border-bottom: 1px solid #e2e8f0;
            }
            .lf-lsj-searchbar {
                display: flex; gap: 8px; padding: 10px 18px;
                background: #f8fafc; border-bottom: 1px solid #e2e8f0;
            }
            .lf-lsj-input {
                flex: 1; border: 1.5px solid #cbd5e1; border-radius: 9px;
                padding: 7px 12px; font-size: 14px; color: #0f172a; background: #ffffff;
                outline: none;
            }
            .lf-lsj-input:focus { border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79,70,229,0.12); }
            .lf-lsj-body {
                flex: 1; overflow-y: auto; padding: 16px 20px 24px;
                color: #1e293b; font-size: 14px; line-height: 1.68;
            }
            .lf-lsj-entry {
                padding: 14px 16px; margin-bottom: 14px;
                border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;
                box-shadow: 0 1px 4px rgba(15,23,42,0.04);
            }
            .lf-lsj-entry-head {
                display: flex; align-items: baseline; justify-content: space-between; gap: 10px;
                padding-bottom: 8px; margin-bottom: 10px; border-bottom: 1px solid #f1f5f9;
            }
            .lf-lsj-headword {
                font-family: "SBL Greek", "Gentium Plus", Georgia, serif;
                font-size: 24px; font-weight: 700; color: #312e81;
            }
            .lf-lsj-entry orth, .lf-lsj-entry foreign, .lf-lsj-entry quote {
                font-family: "SBL Greek", "Gentium Plus", Georgia, serif;
                font-size: 1.06em; color: #0f172a;
            }
            .lf-lsj-entry orth { font-weight: 700; color: #312e81; }
            .lf-lsj-entry lsj-tr {
                font-weight: 700; color: #0f766e;
                background: rgba(204, 251, 241, 0.45);
                padding: 0 3px; border-radius: 3px;
            }
            .lf-lsj-entry sense {
                display: block; margin-top: 6px; padding-left: 12px;
                border-left: 2px solid #e2e8f0;
            }
            .lf-lsj-entry sense[data-lvl="1"] {
                margin-top: 10px; border-left: 2.5px solid #818cf8; padding-left: 12px;
            }
            .lf-lsj-snum { font-weight: 800; color: #4338ca; }
            .lf-lsj-snum.major { color: #312e81; font-size: 1.05em; }
            .lf-lsj-entry bibl, .lf-lsj-entry author, .lf-lsj-entry lsj-title {
                font-size: 0.88em; color: #64748b; font-style: italic;
            }
            .lf-lsj-entry gramgrp, .lf-lsj-entry gen, .lf-lsj-entry pos, .lf-lsj-entry itype {
                font-size: 0.92em; color: #475569;
            }
            .lf-lsj-lxx-pill {
                display: inline-block; font-size: 10px; font-weight: 800; font-style: normal;
                padding: 0 5px; border-radius: 4px; background: #ccfbf1; color: #0f766e;
                border: 1px solid #5eead4; vertical-align: middle; letter-spacing: 0.03em;
            }
            .lf-lsj-sugg-chip {
                display: inline-flex; align-items: center; gap: 6px;
                padding: 5px 11px; margin: 4px; border-radius: 8px;
                border: 1px solid #cbd5e1; background: #f8fafc; cursor: pointer;
                font-size: 13px; color: #0f172a;
            }
            .lf-lsj-sugg-chip:hover { background: #eef2ff; border-color: #818cf8; }
            .lf-lsj-foot {
                padding: 9px 18px; background: #f8fafc; border-top: 1px solid #e2e8f0;
                display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
                font-size: 11px; color: #64748b;
            }
            .lf-lsj-foot a { color: #4338ca; font-weight: 600; text-decoration: none; }
            .lf-lsj-foot a:hover { text-decoration: underline; }
        `;
        document.head.appendChild(st);
    }

    let isCachingAll = false;

    async function ensureLsjModalDOM() {
        ensureLsjStyles();
        await loadMetaIndex();
        let ov = document.getElementById('lfLsjModalOverlay');
        if (ov) return ov;

        ov = document.createElement('div');
        ov.id = 'lfLsjModalOverlay';
        ov.className = 'modal';
        ov.addEventListener('click', (e) => { if (e.target === ov) ov.classList.remove('open'); });
        ov.innerHTML = `
            <div class="lf-lsj-card">
                <div class="lf-lsj-head">
                    <div>
                        <strong style="font-size:15.5px;color:#312e81;">📖 LSJ Greek–English Lexicon (1940)</strong>
                        <div style="font-size:11.5px;color:#475569;">Liddell–Scott–Jones · Perseus Digital Library / Celano Unicode · Offline IndexedDB</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;">
                        <button type="button" class="lf-lxx-btn" id="lfLsjCacheAllBtn" title="Download all 27 alphabetical volumes for 100% offline use"></button>
                        <button type="button" class="lf-lxx-btn" id="lfLsjCloseBtn">✕</button>
                    </div>
                </div>
                <div class="lf-lsj-searchbar">
                    <input type="text" id="lfLsjSearchInput" class="lf-lsj-input" placeholder="Search Greek lemma or transliteration (e.g. ποιέω, ἀρχή, poieo, logos)..." />
                    <button type="button" class="lf-lxx-btn teal" id="lfLsjSearchGoBtn" style="padding:0 16px;">Search</button>
                </div>
                <div class="lf-lsj-body" id="lfLsjBody"></div>
                <div class="lf-lsj-foot">
                    <span>Text: <strong>Liddell, Scott &amp; Jones (1940, Public Domain)</strong> · Digital: <a href="https://github.com/PerseusDL/lexica" target="_blank" rel="noopener">PerseusDL</a> &amp; <a href="https://github.com/gcelano/LSJ_GreekUnicode" target="_blank" rel="noopener">G. Celano</a></span>
                    <span id="lfLsjCacheStat"></span>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        ov.querySelector('#lfLsjCloseBtn').onclick = () => ov.classList.remove('open');
        const input = ov.querySelector('#lfLsjSearchInput');
        const runSearch = () => {
            const raw = input.value.trim();
            if (!raw) return;
            const grk = /[\u0370-\u03FF\u1F00-\u1FFF]/.test(raw) ? raw : latinToGreekQuery(raw);
            openLsjForWord(grk, raw);
        };
        ov.querySelector('#lfLsjSearchGoBtn').onclick = runSearch;
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') runSearch(); });

        ov.querySelector('#lfLsjCacheAllBtn').onclick = async () => {
            if (isCachingAll) return;
            await loadMetaIndex();
            const cachedCount = Object.keys(volIndexMeta).length;
            if (cachedCount >= TOTAL_VOLS) {
                if (!confirm('All 27 LSJ volumes are cached offline. Clear LSJ cache?')) return;
                await idbClearAll();
                refreshLsjCacheFooter();
                return;
            }
            if (!confirm('Download all 27 alphabetical LSJ volumes (~45 MB total) into Chrome IndexedDB for 100% offline use? (You can also just look up words one-by-one to cache letters automatically.)')) return;
            isCachingAll = true;
            const btn = ov.querySelector('#lfLsjCacheAllBtn');
            const stat = ov.querySelector('#lfLsjCacheStat');
            try {
                for (let v = 1; v <= TOTAL_VOLS; v++) {
                    if (volIndexMeta[v]) continue;
                    btn.textContent = `Caching ${v}/${TOTAL_VOLS}...`;
                    if (stat) stat.textContent = `Downloading volume ${v} of ${TOTAL_VOLS}...`;
                    await fetchAndCacheVolume(v);
                }
            } catch (err) {
                if (stat) stat.textContent = `Stopped: ${err.message}`;
            } finally {
                isCachingAll = false;
                refreshLsjCacheFooter();
            }
        };

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.classList.contains('open')) ov.classList.remove('open');
        });

        refreshLsjCacheFooter();
        return ov;
    }

    async function refreshLsjCacheFooter() {
        await loadMetaIndex();
        const count = Object.keys(volIndexMeta).length;
        const btn = document.getElementById('lfLsjCacheAllBtn');
        const stat = document.getElementById('lfLsjCacheStat');
        if (btn && !isCachingAll) {
            btn.textContent = count >= TOTAL_VOLS ? '✓ All 27 Offline' : `⬇ Cache All (${count}/27)`;
            btn.classList.toggle('active', count >= TOTAL_VOLS);
        }
        if (stat && !isCachingAll) {
            stat.textContent = `${count} / ${TOTAL_VOLS} letter volumes cached offline`;
        }
    }

    async function openLsjForWord(lemma, surfaceWord) {
        const ov = await ensureLsjModalDOM();
        const body = ov.querySelector('#lfLsjBody');
        const input = ov.querySelector('#lfLsjSearchInput');
        ov.classList.add('open');

        const displayQuery = (lemma || surfaceWord || '').trim();
        if (input && displayQuery) input.value = displayQuery;

        if (!displayQuery) {
            body.innerHTML = `
                <div style="text-align:center;padding:30px 14px;color:#475569;">
                    <div style="font-size:28px;margin-bottom:6px;">📖</div>
                    <strong style="color:#0f172a;font-size:15px;">Liddell–Scott–Jones Greek–English Lexicon</strong>
                    <p style="font-size:13px;max-width:460px;margin:8px auto 0;line-height:1.55;">
                        Type any Greek lemma above (or English letters like <code>poieo</code> or <code>logos</code>), or click <strong>📖 LSJ</strong> on any Greek word in the Tagged LXX drawer or 3-Way Parallel Studio. Each Greek letter caches offline automatically on first lookup.
                    </p>
                </div>
            `;
            refreshLsjCacheFooter();
            return;
        }

        body.innerHTML = `<div style="padding:30px;text-align:center;color:#4338ca;font-size:13.5px;">Looking up <strong>${escapeHtml(displayQuery)}</strong> in LSJ...</div>`;

        try {
            const res = await lookupInLsj(lemma, surfaceWord, (msg) => {
                body.innerHTML = `<div style="padding:30px;text-align:center;color:#4338ca;font-size:13.5px;">${escapeHtml(msg)}<div style="font-size:11.5px;color:#64748b;margin-top:6px;">Caches permanently offline after first download</div></div>`;
            });
            refreshLsjCacheFooter();

            if (res.hits.length) {
                body.innerHTML = res.hits.map((entry) => {
                    const formatted = formatTeiEntryToHtml(entry.rawXml);
                    const logeionLink = `https://logeion.uchicago.edu/${encodeURIComponent(entry.orth.replace(/[-–—]/g, ''))}`;
                    return `
                        <div class="lf-lsj-entry">
                            <div class="lf-lsj-entry-head">
                                <span class="lf-lsj-headword">${escapeHtml(entry.orth)}</span>
                                <a href="${logeionLink}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:700;color:#4338ca;text-decoration:none;">Logeion ↗</a>
                            </div>
                            <div class="lf-lsj-entry-content">${formatted}</div>
                        </div>
                    `;
                }).join('');
                return;
            }

            // No exact hit — render clickable close headword suggestions + Logeion fallback
            const suggHtml = res.suggestions.length
                ? `<div style="margin-top:14px;"><strong style="font-size:12.5px;color:#334155;">Nearby LSJ Headwords:</strong><div style="margin-top:6px;">${res.suggestions.map((s) =>
                    `<button type="button" class="lf-lsj-sugg-chip" data-lsj-pick="${escapeHtml(s.orth)}"><span style="font-family:'SBL Greek',Georgia,serif;font-size:16px;font-weight:700;color:#312e81;">${escapeHtml(s.orth)}</span>${s.preview ? `<span style="font-size:11.5px;color:#64748b;">${escapeHtml(s.preview.slice(0, 42))}</span>` : ''}</button>`
                ).join('')}</div></div>`
                : '';

            body.innerHTML = `
                <div style="padding:22px 10px;text-align:center;">
                    <strong style="color:#0f172a;font-size:15px;">No exact LSJ headword for “${escapeHtml(displayQuery)}”</strong>
                    <p style="font-size:12.5px;color:#64748b;margin:6px 0 10px;">Try searching the dictionary root form (lemma) or open directly on <a href="https://logeion.uchicago.edu/${encodeURIComponent(displayQuery)}" target="_blank" rel="noopener noreferrer" style="color:#4338ca;font-weight:700;">Logeion ↗</a>.</p>
                    ${suggHtml}
                </div>
            `;
            body.querySelectorAll('[data-lsj-pick]').forEach((btn) => {
                btn.onclick = () => openLsjForWord(btn.getAttribute('data-lsj-pick'), '');
            });
        } catch (err) {
            body.innerHTML = `<div style="padding:24px;text-align:center;color:#be123c;">LSJ lookup error: ${escapeHtml(err.message)}. Check your internet connection for the first download of this letter volume.</div>`;
        }
    }

    // --- 4. AUTO-INJECT "📖 LSJ" BUTTONS INTO DRAWER, 3-WAY STUDIO, OT-IN-NT TOOLTIP & KUDOS ---
    function extractLemmaAndWordFromStandardCard(container) {
        let lemma = '';
        let word = '';
        const firstGreek = container.querySelector('span[style*="SBL Greek"]');
        if (firstGreek) word = (firstGreek.textContent || '').trim();
        const divs = container.querySelectorAll('div');
        for (let i = 0; i < divs.length; i++) {
            const txt = divs[i].textContent || '';
            if (/^\s*Lemma:/i.test(txt)) {
                const sp = divs[i].querySelector('span');
                if (sp) lemma = (sp.textContent || '').trim();
                break;
            }
        }
        return { lemma: lemma || word, word };
    }

    function decorateStandardGreekCard(cardEl) {
        if (!cardEl || !cardEl.classList.contains('open')) return;
        if (cardEl.querySelector('.lf-lsj-trigger-btn')) return;
        const { lemma, word } = extractLemmaAndWordFromStandardCard(cardEl);
        if (!lemma && !word) return;

        ensureLsjStyles();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lf-lsj-trigger-btn';
        btn.innerHTML = `📖 LSJ`;
        btn.title = `Open full LSJ Greek–English Lexicon entry for ${lemma || word}`;
        btn.onclick = (e) => {
            e.stopPropagation();
            openLsjForWord(lemma, word);
        };

        const topRow = cardEl.firstElementChild;
        if (topRow && topRow.tagName === 'DIV') {
            btn.style.marginLeft = '6px';
            topRow.appendChild(btn);
        } else {
            cardEl.appendChild(btn);
        }
    }

    function decorateTriStudioGreekBox() {
        const triInsp = document.getElementById('lfTriInspector');
        if (!triInsp || !triInsp.classList.contains('open')) return;
        const boxes = triInsp.querySelectorAll('.lf-tri-insp-box');
        const grkBox = boxes[2];
        if (!grkBox || grkBox.querySelector('.lf-lsj-trigger-btn')) return;

        ensureLsjStyles();
        const rows = grkBox.querySelectorAll(':scope > div');
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            const spans = row.querySelectorAll('span');
            if (!spans.length) continue;
            const surface = (spans[0].textContent || '').trim();
            if (!/[\u0370-\u03FF\u1F00-\u1FFF]/.test(surface)) continue;
            let lemma = surface;
            if (spans[1]) {
                const m = (spans[1].textContent || '').match(/\(([^)]+)\)/);
                if (m && /[\u0370-\u03FF\u1F00-\u1FFF]/.test(m[1])) lemma = m[1].trim();
            }
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'lf-lsj-trigger-btn';
            btn.style.marginLeft = '6px';
            btn.textContent = '📖 LSJ';
            btn.title = `Look up ${lemma} in LSJ Greek–English Lexicon`;
            btn.onclick = (e) => {
                e.stopPropagation();
                openLsjForWord(lemma, surface);
            };
            const targetAnchor = spans[1] || spans[0];
            targetAnchor.insertAdjacentElement('afterend', btn);
        }
    }

    function injectLsjToolbarButton() {
        const controls = document.querySelector('#lfLxxDrawer .lf-lxx-controls');
        if (!controls || document.getElementById('lfLsjToolbarBtn')) return;
        ensureLsjStyles();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'lfLsjToolbarBtn';
        btn.className = 'lf-lxx-btn';
        btn.textContent = '📖 LSJ';
        btn.title = 'Open LSJ Greek–English Lexicon (1940 Public Domain · Perseus/Celano)';
        btn.onclick = () => openLsjForWord('', '');
        controls.appendChild(btn);
    }

    function injectLsjKudosCard() {
        // Already included natively in #kudosCreditsModal with direct official license links
        return;
        if (!catssCard || document.getElementById('lfKudosLsjCardNative')) return;

        const card = document.createElement('div');
        card.id = 'lfKudosLsjCardNative';
        card.style.cssText = catssCard.style.cssText;
        card.innerHTML = `
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:4px;">
                <strong style="font-size:15px;color:#0f172a;line-height:1.3;">Liddell–Scott–Jones (LSJ) Greek–English Lexicon</strong>
                <a href="https://github.com/PerseusDL/lexica" target="_blank" rel="noopener noreferrer" style="flex-shrink:0;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:#e0e7ff;color:#3730a3;text-decoration:none;white-space:nowrap;">PerseusDL ↗</a>
            </div>
            <div style="font-size:12.5px;font-weight:600;color:#4338ca;margin-bottom:8px;">
                H. G. Liddell, R. Scott &amp; H. S. Jones (1940) • Perseus Digital Library (Tufts) &amp; <a href="https://github.com/gcelano/LSJ_GreekUnicode" target="_blank" rel="noopener noreferrer" style="color:#4338ca;text-decoration:underline;">G. Celano</a>
            </div>
            <p style="margin:0;font-size:13px;line-height:1.55;color:#334155;">
                Provides full classical and Hellenistic Greek lexical entries (public-domain 1940 9th edition text). Digitized by the Perseus Digital Library (CC BY-SA 4.0) with Unicode TEI-XML conversion by Giuseppe G. A. Celano (CC BY-NC-SA), cached locally in IndexedDB for free non-commercial study.
            </p>
        `;
        catssCard.insertAdjacentElement('afterend', card);
    }

    function runDecorators() {
        injectLsjToolbarButton();
        decorateStandardGreekCard(document.getElementById('lfLxxInspector'));
        decorateStandardGreekCard(document.getElementById('lfLxxFloatTip'));
        decorateTriStudioGreekBox();
        injectLsjKudosCard();
    }

    function initLsj() {
        ensureLsjStyles();
        loadMetaIndex();
        runDecorators();
        setTimeout(runDecorators, 300);

        if (document.body && typeof MutationObserver !== 'undefined') {
            let lsjDecTimer = 0;
            const obs = new MutationObserver((muts) => {
                if (lsjDecTimer) return;
                if (muts.every((m) => m.target && m.target.closest && m.target.closest('#flowEditor, #parallelOriginalPane, #englishHoverHighlightBox, #lfTabletActionBar'))) return;
                lsjDecTimer = setTimeout(() => {
                    lsjDecTimer = 0;
                    runDecorators();
                }, 220);
            });
            obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLsj);
    else initLsj();
})();

	/* === LEXFLOW ADD-ON (FIXED): TAGGED LXX (RAHLFS 1935) + CATSS + LSJ INSIDE OT-IN-NT MODAL === */
(function () {
    const LXX_IDB_NAME = 'LexFlow_LXX_Rahlfs1935_v3';
    const CATSS_IDB_NAME = 'LexFlow_CATSS_Parallel_v1';
    const CARD_ID = 'lfOtNtLxxCardV2';

    const OT_REF_PATTERNS = [
        [22, 'Song\\s+of\\s+(?:Solomon|Songs)|Canticles|Song|Cant|SoS'],
        [13, '1\\s*Chronicles|1\\s*Chron|1\\s*Chr|1\\s*Ch'],
        [14, '2\\s*Chronicles|2\\s*Chron|2\\s*Chr|2\\s*Ch'],
        [9, '1\\s*Samuel|1\\s*Sam|1\\s*Sa'],
        [10, '2\\s*Samuel|2\\s*Sam|2\\s*Sa'],
        [11, '1\\s*Kings|1\\s*Kgs|1\\s*Ki'],
        [12, '2\\s*Kings|2\\s*Kgs|2\\s*Ki'],
        [5, 'Deuteronomy|Deut|Dt'],
        [21, 'Ecclesiastes|Eccl|Ecc|Qoheleth|Qoh'],
        [25, 'Lamentations|Lam'],
        [3, 'Leviticus|Lev'],
        [16, 'Nehemiah|Neh'],
        [1, 'Genesis|Gen'],
        [2, 'Exodus|Exod|Ex'],
        [4, 'Numbers|Num'],
        [6, 'Joshua|Josh'],
        [7, 'Judges|Judg|Jdg'],
        [8, 'Ruth'],
        [15, 'Ezra|Ezr'],
        [17, 'Esther|Esth|Est'],
        [18, 'Job'],
        [19, 'Psalms|Psalm|Pss|Psa|Ps'],
        [20, 'Proverbs|Prov|Pr'],
        [23, 'Isaiah|Isa'],
        [24, 'Jeremiah|Jer'],
        [26, 'Ezekiel|Ezek|Eze|Ezk'],
        [27, 'Daniel|Dan'],
        [28, 'Hosea|Hos'],
        [29, 'Joel'],
        [30, 'Amos'],
        [31, 'Obadiah|Obad'],
        [32, 'Jonah|Jon'],
        [33, 'Micah|Mic'],
        [34, 'Nahum|Nah'],
        [35, 'Habakkuk|Hab'],
        [36, 'Zephaniah|Zeph|Zep'],
        [37, 'Haggai|Hag'],
        [38, 'Zechariah|Zech|Zec'],
        [39, 'Malachi|Mal']
    ];

    const BOOK_NAMES = {
        1: 'Genesis', 2: 'Exodus', 3: 'Leviticus', 4: 'Numbers', 5: 'Deuteronomy',
        6: 'Joshua', 7: 'Judges', 8: 'Ruth', 9: '1 Samuel', 10: '2 Samuel',
        11: '1 Kings', 12: '2 Kings', 13: '1 Chronicles', 14: '2 Chronicles', 15: 'Ezra',
        16: 'Nehemiah', 17: 'Esther', 18: 'Job', 19: 'Psalm', 20: 'Proverbs',
        21: 'Ecclesiastes', 22: 'Song of Solomon', 23: 'Isaiah', 24: 'Jeremiah', 25: 'Lamentations',
        26: 'Ezekiel', 27: 'Daniel', 28: 'Hosea', 29: 'Joel', 30: 'Amos',
        31: 'Obadiah', 32: 'Jonah', 33: 'Micah', 34: 'Nahum', 35: 'Habakkuk',
        36: 'Zephaniah', 37: 'Haggai', 38: 'Zechariah', 39: 'Malachi'
    };

    const GRK_STOP = new Set([
        'και', 'ο', 'η', 'το', 'του', 'τησ', 'τον', 'την', 'των', 'τοις', 'ταις', 'τους', 'τας',
        'τω', 'τη', 'οι', 'αι', 'τα', 'εν', 'εις', 'εκ', 'εξ', 'δε', 'γαρ', 'οτι', 'μη', 'ου',
        'ουκ', 'ουχ', 'ως', 'αυτου', 'αυτης', 'αυτων', 'αυτω', 'αυτον', 'αυτην', 'σου', 'μου',
        'σοι', 'μοι', 'σε', 'με', 'εμου', 'ημων', 'ημιν', 'ημας', 'υμων', 'υμιν', 'υμας',
        'δια', 'δι', 'επι', 'επ', 'εφ', 'απο', 'απ', 'αφ', 'προς', 'υπο', 'κατα', 'μετα',
        'παρα', 'παρ', 'περι', 'ος', 'ον', 'ην', 'ου', 'ω', 'ων', 'οις', 'ους', 'ας', 'αλλα', 'αλλ'
    ]);

    const memLxx = new Map();
    let psalmVerseShift = 0;
    let lastRenderedSig = '';
    let renderRunId = 0;

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function normGreek(s) {
        return String(s || '')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toLowerCase().replace(/ς/g, 'σ').replace(/[^α-ω]/g, '');
    }

    function mapEngToLxx(b, c, v) {
        if (b !== 19) return { b, c, v };
        if (c <= 8 || c >= 148) return { b, c, v };
        if (c === 9) return { b: 19, c: 9, v };
        if (c === 10) return { b: 19, c: 9, v: v + 21 };
        if (c >= 11 && c <= 113) return { b: 19, c: c - 1, v };
        if (c === 114) return { b: 19, c: 113, v };
        if (c === 115) return { b: 19, c: 113, v: v + 8 };
        if (c === 116) return v <= 9 ? { b: 19, c: 114, v } : { b: 19, c: 115, v: v - 9 };
        if (c >= 117 && c <= 146) return { b: 19, c: c - 1, v };
        if (c === 147) return v <= 11 ? { b: 19, c: 146, v } : { b: 19, c: 147, v: v - 11 };
        return { b, c, v };
    }

    async function readIdbBook(dbName, bookNum) {
        try {
            const db = await new Promise((resolve, reject) => {
                const req = indexedDB.open(dbName, 1);
                req.onupgradeneeded = (e) => {
                    const d = e.target.result;
                    if (!d.objectStoreNames.contains('books')) d.createObjectStore('books');
                    if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
            const fetchKey = (k) => new Promise((resolve, reject) => {
                const tx = db.transaction('books', 'readonly');
                const req = tx.objectStore('books').get(k);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
            let data = await fetchKey(bookNum);
            if (!data) data = await fetchKey(String(bookNum));
            db.close();
            return data;
        } catch (e) {
            return null;
        }
    }

    async function getLxxBook(bookNum) {
        if (memLxx.has(bookNum)) return memLxx.get(bookNum);
        const data = await readIdbBook(LXX_IDB_NAME, bookNum);
        if (data) memLxx.set(bookNum, data);
        return data;
    }

    async function getCatssBook(bookNum) {
        return readIdbBook(CATSS_IDB_NAME, bookNum);
    }

    function parseOtRef(rawText) {
        const cleaned = String(rawText || '').replace(/\s+/g, ' ').trim();
        if (!cleaned) return null;
        for (let i = 0; i < OT_REF_PATTERNS.length; i++) {
            const [bookNum, pat] = OT_REF_PATTERNS[i];
            const re = new RegExp(`\\b(?:${pat})\\.?\\s+(\\d+):(\\d+)(?:\\s*[-–—]\\s*(\\d+))?`, 'i');
            const m = cleaned.match(re);
            if (m) {
                const chap = parseInt(m[1], 10);
                const vStart = parseInt(m[2], 10);
                const vEnd = m[3] ? Math.max(vStart, parseInt(m[3], 10)) : vStart;
                return { bookNum, chap, vStart, vEnd };
            }
        }
        return null;
    }

    function decodeGreekMorph(rawCode) {
        const code = String(rawCode || '').trim();
        if (!code) return '';
        const parts = code.toUpperCase().replace(/[^A-Z0-9-]/g, ' ').trim().split(/[\s-]+/).filter(Boolean);
        const basePos = (parts[0] || '').replace(/\d+$/, '');
        const tail = parts.slice(1).join('');
        const CASES = { N: 'Nominative', G: 'Genitive', D: 'Dative', A: 'Accusative', V: 'Vocative' };
        const NUMS = { S: 'Singular', P: 'Plural', D: 'Dual' };
        const GENS = { M: 'Masculine', F: 'Feminine', N: 'Neuter' };
        const TENSES = { P: 'Present', I: 'Imperfect', F: 'Future', A: 'Aorist', X: 'Perfect', Y: 'Pluperfect' };
        const VOICES = { A: 'Active', M: 'Middle', P: 'Passive', D: 'Mid/Pass', E: 'Mid/Pass' };
        const MOODS = { I: 'Indicative', S: 'Subjunctive', O: 'Optative', D: 'Imperative', M: 'Imperative', N: 'Infinitive', P: 'Participle' };
        const POS = { N: 'Noun', A: 'Adjective', RA: 'Article', RP: 'Pronoun', RD: 'Demonstrative', RR: 'Relative', P: 'Preposition', C: 'Conjunction', D: 'Adverb', X: 'Particle', T: 'Article' };
        const cng = (str) => [CASES[str[0]], NUMS[str[1]], GENS[str[2]]].filter(Boolean);
        if (basePos === 'V') {
            const out = ['Verb'];
            let v = tail.startsWith('2') ? tail.slice(1) : tail;
            let idx = 0;
            if (TENSES[v[idx]]) { out.push(TENSES[v[idx]]); idx++; }
            if (VOICES[v[idx]]) { out.push(VOICES[v[idx]]); idx++; }
            if (MOODS[v[idx]]) {
                const mood = MOODS[v[idx]]; out.push(mood); idx++;
                const rest = v.slice(idx);
                if (mood === 'Participle') out.push(...cng(rest));
                else if (/^[123][SPD]/.test(rest)) {
                    out.push(`${rest[0] === '1' ? '1st' : rest[0] === '2' ? '2nd' : '3rd'} Person`);
                    if (NUMS[rest[1]]) out.push(NUMS[rest[1]]);
                }
            }
            return out.join(' · ');
        }
        const pLabel = POS[basePos] || POS[basePos[0]];
        return pLabel ? [pLabel, ...cng(tail)].join(' · ') : code;
    }

    function alignCatssToVerse(catssRows, grkTuples) {
        if (!catssRows || !catssRows.length) return new Map();
        const domKeys = grkTuples.map((t) => normGreek(t[0]));
        const idxToRow = new Map();
        let cur = 0;
        for (let r = 0; r < catssRows.length; r++) {
            const gks = catssRows[r].gk || [];
            for (let k = 0; k < gks.length; k++) {
                const tgt = gks[k];
                if (!tgt) continue;
                let hit = -1;
                for (let d = cur; d <= Math.min(domKeys.length - 1, cur + 5); d++) {
                    if (domKeys[d] === tgt) { hit = d; break; }
                }
                if (hit === -1) {
                    const p = tgt.slice(0, Math.min(3, tgt.length));
                    for (let d = cur; d <= Math.min(domKeys.length - 1, cur + 3); d++) {
                        const c = domKeys[d];
                        if (c && ((tgt.length >= 3 && c.startsWith(p)) || (c.length >= 3 && tgt.startsWith(c.slice(0, 3))))) {
                            hit = d; break;
                        }
                    }
                }
                if (hit !== -1) {
                    idxToRow.set(hit, catssRows[r]);
                    cur = hit + 1;
                }
            }
        }
        return idxToRow;
    }

    function openLsjFromOtNt(lemma) {
        const clean = String(lemma || '').trim();
        if (!clean) return;
        const lsjBtn = document.getElementById('lfLsjToolbarBtn');
        if (lsjBtn) {
            lsjBtn.click();
            setTimeout(() => {
                const inp = document.getElementById('lfLsjSearchInput');
                const go = document.getElementById('lfLsjSearchGoBtn');
                if (inp && go) {
                    inp.value = clean;
                    go.click();
                }
            }, 70);
        } else {
            window.open(`https://logeion.uchicago.edu/${encodeURIComponent(clean)}`, '_blank', 'noopener,noreferrer');
        }
    }

    function ensureStyles() {
        if (document.getElementById('lfOtNtLxxStylesV2')) return;
        const st = document.createElement('style');
        st.id = 'lfOtNtLxxStylesV2';
        st.textContent = `
            #${CARD_ID} {
                margin-top: 12px;
                padding: 13px 16px;
                background: #ffffff;
                border: 1px solid #99f6e4;
                border-radius: 12px;
                box-shadow: 0 1px 4px rgba(15, 23, 42, 0.04);
                text-align: left;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            .lf-otnt-lxx-head {
                display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
                margin-bottom: 8px;
            }
            .lf-otnt-lxx-label {
                font-size: 10.5px; font-weight: 800; letter-spacing: 0.05em;
                text-transform: uppercase; color: #0f766e;
            }
            .lf-otnt-lxx-meta {
                display: inline-flex; align-items: center; gap: 5px;
                font-size: 10.5px; color: #475569; font-weight: 600;
            }
            .lf-otnt-nudge-btn {
                border: 1px solid #cbd5e1; background: #f8fafc; color: #334155;
                font-size: 10px; font-weight: 700; border-radius: 5px;
                padding: 1px 5px; cursor: pointer;
            }
            .lf-otnt-nudge-btn:hover { background: #f0fdfa; border-color: #14b8a6; color: #0f766e; }
            .lf-otnt-lxx-text {
                font-family: "SBL Greek", "Gentium Plus", Georgia, serif;
                font-size: 18px; line-height: 1.75; color: #0f172a;
            }
            .lf-otnt-lxx-vnum {
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                font-size: 10.5px; font-weight: 800; color: #0f766e;
                vertical-align: super; margin-right: 3px;
            }
            .lf-otnt-lxx-w {
                display: inline-block; padding: 0 3px; margin: 1px 1px; border-radius: 5px;
                cursor: pointer; transition: background 0.1s ease, box-shadow 0.1s ease;
            }
            .lf-otnt-lxx-w:hover { background: #f0fdfa; box-shadow: 0 0 0 1px #5eead4; }
            .lf-otnt-lxx-w.nt-match {
                background: #fef3c7; border: 1px solid #f59e0b; padding: 0 4px;
            }
            .lf-otnt-lxx-w.active {
                background: #ccfbf1 !important; box-shadow: 0 0 0 1.5px #0d9488;
            }
            .lf-otnt-lxx-insp {
                display: none; margin-top: 10px; padding: 8px 11px; border-radius: 9px;
                background: #f0fdfa; border: 1px solid #99f6e4;
                font-size: 12px; color: #1e293b; line-height: 1.5;
            }
            .lf-otnt-lxx-insp.open { display: block; }
        `;
        document.head.appendChild(st);
    }

    function findVisibleOtNtModalParts() {
        const nodes = document.querySelectorAll('div, span, p, h1, h2, h3, h4, h5, label, strong');
        let wlcLabel = null;
        for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            if (el.closest(`#${CARD_ID}, #lfOtNtLxxCard, #lfLxxDrawer, #lfTriStudioOverlay, #lfLsjModalOverlay, script, style`)) continue;
            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            if (/^WLC\s+HEBREW\s+OLD\s+TESTAMENT:?$/i.test(txt)) {
                const r = el.getBoundingClientRect();
                if (r.width > 40 && r.height > 6) {
                    if (!wlcLabel || wlcLabel.contains(el)) wlcLabel = el;
                }
            }
        }
        if (!wlcLabel) return null;

        // 1. Find the WLC card (smallest ancestor holding Hebrew text but NOT the pane header)
        let wlcCard = wlcLabel.parentElement;
        while (wlcCard && wlcCard !== document.body) {
            const txt = wlcCard.textContent || '';
            if (/[\u05D0-\u05EA]/.test(txt) && !/OLD TESTAMENT SOURCE|SRGNT/i.test(txt)) break;
            if (/OLD TESTAMENT SOURCE|SRGNT/i.test(txt)) { wlcCard = wlcLabel.parentElement; break; }
            wlcCard = wlcCard.parentElement;
        }
        if (!wlcCard || wlcCard === document.body) return null;

        // 2. Find the OT column (holds "OLD TESTAMENT SOURCE (PSALMS 2:8)")
        let otCol = wlcCard.parentElement;
        while (otCol && otCol !== document.body) {
            const txt = otCol.textContent || '';
            if (/OLD TESTAMENT SOURCE/i.test(txt) && !/SRGNT/i.test(txt)) break;
            if (/SRGNT/i.test(txt)) { otCol = null; break; }
            otCol = otCol.parentElement;
        }

        // 3. Walk all the way up to the FULL modal container (includes top header + <select> + both columns)
        let modalRoot = (otCol || wlcCard).parentElement;
        let fallbackRoot = modalRoot;
        while (modalRoot && modalRoot !== document.body) {
            const txt = modalRoot.textContent || '';
            if (/SRGNT/i.test(txt)) fallbackRoot = modalRoot;
            if (/SRGNT/i.test(txt) && (/Scan OT Roots/i.test(txt) || modalRoot.querySelector('select'))) {
                break;
            }
            modalRoot = modalRoot.parentElement;
        }
        if (!modalRoot || modalRoot === document.body) modalRoot = fallbackRoot || document.body;

        // 4. Extract OT reference — check OT column header first ("OLD TESTAMENT SOURCE (PSALMS 2:8)"), then <select>, then modal header
        let refObj = null;
        if (otCol) {
            const hdrCandidates = otCol.querySelectorAll('div, span, h1, h2, h3, h4, strong, p');
            for (let i = 0; i < hdrCandidates.length; i++) {
                const t = (hdrCandidates[i].textContent || '').replace(/\s+/g, ' ').trim();
                if (/OLD TESTAMENT SOURCE/i.test(t) && t.length < 120) {
                    refObj = parseOtRef(t);
                    if (refObj) break;
                }
            }
        }
        if (!refObj) {
            const selects = modalRoot.querySelectorAll('select');
            for (let i = 0; i < selects.length; i++) {
                const sel = selects[i];
                const optText = sel.options && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].text : sel.value;
                refObj = parseOtRef(optText);
                if (refObj) break;
            }
        }
        if (!refObj) {
            const hdrs = modalRoot.querySelectorAll('h1, h2, h3, h4, strong, div, span');
            for (let i = 0; i < hdrs.length; i++) {
                const t = (hdrs[i].textContent || '').replace(/\s+/g, ' ').trim();
                if (t.length >= 6 && t.length < 95 && /\d+:\d+/.test(t)) {
                    refObj = parseOtRef(t);
                    if (refObj) break;
                }
            }
        }

        // 5. Collect Greek tokens from the SRGNT box for automatic shared-root highlighting
        const ntTokens = [];
        const boxes = modalRoot.querySelectorAll('div, section, p');
        for (let i = 0; i < boxes.length; i++) {
            const el = boxes[i];
            if (el.closest(`#${CARD_ID}`)) continue;
            const txt = el.textContent || '';
            if (/SRGNT\s+GREEK\s+NEW\s+TESTAMENT/i.test(txt) && !/WLC\s+HEBREW/i.test(txt) && /[\u0370-\u03FF\u1F00-\u1FFF]/.test(txt) && txt.length < 2200) {
                const grkWords = txt.match(/[\u0370-\u03FF\u1F00-\u1FFF]+/g) || [];
                grkWords.forEach((w) => {
                    const nw = normGreek(w);
                    if (nw && nw.length >= 3 && !GRK_STOP.has(nw) && !ntTokens.includes(nw)) ntTokens.push(nw);
                });
                break;
            }
        }

        return { wlcCard, refObj, ntTokens };
    }

    function matchesNtGreek(tuple, ntTokens) {
        if (!ntTokens || !ntTokens.length) return false;
        const w = normGreek(tuple[0]);
        const lem = normGreek(tuple[1]);
        const candidates = [w, lem].filter((x) => x && x.length >= 3 && !GRK_STOP.has(x));
        for (let i = 0; i < candidates.length; i++) {
            const c = candidates[i];
            for (let j = 0; j < ntTokens.length; j++) {
                const nt = ntTokens[j];
                if (c === nt) return true;
                const minLen = Math.min(c.length, nt.length);
                if (minLen >= 5 && c.slice(0, 5) === nt.slice(0, 5)) return true;
                if (minLen >= 4 && minLen <= 6 && c.slice(0, 4) === nt.slice(0, 4)) return true;
            }
        }
        return false;
    }

    async function renderLxxCardInOtNt(force) {
        const parts = findVisibleOtNtModalParts();
        if (!parts || !parts.refObj) return;

        // Clean up any older V1 card if present
        const oldCard = document.getElementById('lfOtNtLxxCard');
        if (oldCard) oldCard.remove();

        const { wlcCard, refObj, ntTokens } = parts;
        const baseKey = `${refObj.bookNum}_${refObj.chap}_${refObj.vStart}_${refObj.vEnd}`;
        if (lastRenderedSig && !lastRenderedSig.startsWith(baseKey + '|')) {
            psalmVerseShift = 0;
        }

        const sig = `${baseKey}|${psalmVerseShift}|${ntTokens.slice(0, 8).join(',')}`;
        const existing = document.getElementById(CARD_ID);
        if (!force && existing && existing.isConnected && existing.dataset.sig === sig) return;

        ensureStyles();
        const runId = ++renderRunId;
        lastRenderedSig = sig;

        let card = existing;
        if (!card || !card.isConnected) {
            card = document.createElement('div');
            card.id = CARD_ID;
            wlcCard.insertAdjacentElement('afterend', card);
        }
        card.dataset.sig = sig;

        const [lxxBook, catssBook] = await Promise.all([
            getLxxBook(refObj.bookNum),
            getCatssBook(refObj.bookNum)
        ]);
        if (runId !== renderRunId) return;

        if (!lxxBook) {
            card.innerHTML = `
                <div class="lf-otnt-lxx-head">
                    <span class="lf-otnt-lxx-label">LXX GREEK SEPTUAGINT (RAHLFS 1935):</span>
                </div>
                <div style="font-size:12.5px;color:#475569;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                    <span>Tagged LXX is not cached in this browser yet.</span>
                    <button type="button" id="lfOtNtOpenSyncBtn" style="border:1px solid #0d9488;background:#0f766e;color:#ffffff;font-size:11.5px;font-weight:700;padding:4px 10px;border-radius:7px;cursor:pointer;">Open αΩ Tagged LXX to Sync</button>
                </div>
            `;
            const syncBtn = card.querySelector('#lfOtNtOpenSyncBtn');
            if (syncBtn) {
                syncBtn.onclick = () => {
                    const toggle = Array.from(document.querySelectorAll('button')).find((b) => /Tagged LXX/i.test(b.textContent || ''));
                    if (toggle) toggle.click();
                };
            }
            return;
        }

        const verseBlocks = [];
        let displayLxxRef = '';
        for (let v = refObj.vStart; v <= Math.min(refObj.vEnd, refObj.vStart + 8); v++) {
            const mapped = mapEngToLxx(refObj.bookNum, refObj.chap, Math.max(1, v + (refObj.bookNum === 19 ? psalmVerseShift : 0)));
            const tuples = (lxxBook[mapped.c] && lxxBook[mapped.c][mapped.v]) || [];
            if (tuples.length) {
                const catssRows = catssBook
                    ? ((catssBook[refObj.chap] && catssBook[refObj.chap][v]) || (catssBook[mapped.c] && catssBook[mapped.c][mapped.v]) || null)
                    : null;
                verseBlocks.push({ lxxChap: mapped.c, lxxVerse: mapped.v, tuples, catssMap: alignCatssToVerse(catssRows, tuples), catssRows });
                if (!displayLxxRef) displayLxxRef = `${BOOK_NAMES[refObj.bookNum]} ${mapped.c}:${mapped.v}`;
            }
        }
        if (verseBlocks.length > 1) {
            displayLxxRef += `–${verseBlocks[verseBlocks.length - 1].lxxVerse}`;
        }

        const isPsalm = refObj.bookNum === 19;
        const nudgeHtml = isPsalm
            ? `<button type="button" class="lf-otnt-nudge-btn" id="lfOtNtPrevV" title="Shift LXX Psalm verse -1 (superscription offset)">−1v</button><button type="button" class="lf-otnt-nudge-btn" id="lfOtNtNextV" title="Shift LXX Psalm verse +1 (superscription offset)">+1v</button>`
            : '';

        if (!verseBlocks.length) {
            card.innerHTML = `
                <div class="lf-otnt-lxx-head">
                    <span class="lf-otnt-lxx-label">LXX GREEK SEPTUAGINT (RAHLFS 1935):</span>
                    <span class="lf-otnt-lxx-meta">${nudgeHtml}</span>
                </div>
                <div style="font-size:12.5px;color:#64748b;">Verse not found at ${escapeHtml(BOOK_NAMES[refObj.bookNum] || '')} ${refObj.chap}:${refObj.vStart} in LXX versification.${isPsalm ? ' Try −1v or +1v above.' : ''}</div>
            `;
        } else {
            const bodyHtml = verseBlocks.map((vb, bi) => {
                const vPrefix = verseBlocks.length > 1 ? `<span class="lf-otnt-lxx-vnum">${vb.lxxVerse}</span>` : '';
                const wordsHtml = vb.tuples.map((t, wi) => {
                    const isMatch = matchesNtGreek(t, ntTokens);
                    return `<span class="lf-otnt-lxx-w${isMatch ? ' nt-match' : ''}" data-bi="${bi}" data-wi="${wi}">${escapeHtml(t[0])}</span>`;
                }).join(' ');
                return `${vPrefix}${wordsHtml}`;
            }).join(' ');

            card.innerHTML = `
                <div class="lf-otnt-lxx-head">
                    <span class="lf-otnt-lxx-label">LXX GREEK SEPTUAGINT (RAHLFS 1935):</span>
                    <span class="lf-otnt-lxx-meta">
                        <span>${escapeHtml(displayLxxRef)}</span>
                        ${nudgeHtml}
                    </span>
                </div>
                <div class="lf-otnt-lxx-text">${bodyHtml}</div>
                <div class="lf-otnt-lxx-insp" id="lfOtNtLxxInsp"></div>
            `;

            const inspEl = card.querySelector('#lfOtNtLxxInsp');
            card.querySelectorAll('.lf-otnt-lxx-w').forEach((wEl) => {
                wEl.onclick = (e) => {
                    e.stopPropagation();
                    const wasActive = wEl.classList.contains('active');
                    card.querySelectorAll('.lf-otnt-lxx-w.active').forEach((n) => n.classList.remove('active'));
                    if (wasActive) {
                        inspEl.classList.remove('open');
                        return;
                    }
                    wEl.classList.add('active');
                    const bi = parseInt(wEl.dataset.bi, 10);
                    const wi = parseInt(wEl.dataset.wi, 10);
                    const vb = verseBlocks[bi];
                    const t = vb.tuples[wi];
                    const catssRow = vb.catssMap.get(wi);

                    let hebBadge = '';
                    if (catssRow) {
                        if (catssRow.f === 'plus') {
                            hebBadge = `<span style="margin-left:6px;font-size:10px;font-weight:800;padding:1px 6px;border-radius:999px;background:#ccfbf1;color:#0f766e;">+ LXX Plus</span>`;
                        } else if (catssRow.h) {
                            const fullHeb = catssRow.hg >= 0 && vb.catssRows
                                ? vb.catssRows.filter((r) => r.hg === catssRow.hg).map((r) => r.h).join('').replace(/־(?=[^\s])/g, '')
                                : catssRow.h;
                            hebBadge = `<span style="margin-left:8px;padding:1px 7px;border-radius:6px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-weight:700;">MT: <span dir="rtl" style="font-family:'SBL Hebrew','Ezra SIL',serif;font-size:16px;">${escapeHtml(fullHeb)}</span></span>`;
                        }
                    }

                    inspEl.innerHTML = `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                            <div>
                                <span style="font-family:'SBL Greek',Georgia,serif;font-size:17px;font-weight:700;color:#0f172a;">${escapeHtml(t[0])}</span>
                                ${t[1] ? ` <span style="color:#475569;">(${escapeHtml(t[1])})</span>` : ''}
                                ${t[4] ? `<span style="margin-left:5px;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:4px;background:#ccfbf1;color:#0f766e;">${escapeHtml(t[4])}</span>` : ''}
                                ${hebBadge}
                            </div>
                            <button type="button" id="lfOtNtLsjBtn" style="border:1px solid #818cf8;background:#eef2ff;color:#3730a3;font-size:11px;font-weight:700;border-radius:999px;padding:2px 9px;cursor:pointer;">📖 LSJ</button>
                        </div>
                        ${t[3] ? `<div style="margin-top:3px;"><strong>Gloss:</strong> ${escapeHtml(t[3])}</div>` : ''}
                        ${t[2] ? `<div style="font-size:11px;color:#0f766e;"><code>${escapeHtml(t[2])}</code> — ${escapeHtml(decodeGreekMorph(t[2]))}</div>` : ''}
                    `;
                    inspEl.querySelector('#lfOtNtLsjBtn').onclick = (ev) => {
                        ev.stopPropagation();
                        openLsjFromOtNt(t[1] || t[0]);
                    };
                    inspEl.classList.add('open');
                };
            });
        }

        const prevBtn = card.querySelector('#lfOtNtPrevV');
        const nextBtn = card.querySelector('#lfOtNtNextV');
        if (prevBtn) prevBtn.onclick = (e) => { e.stopPropagation(); psalmVerseShift--; renderLxxCardInOtNt(true); };
        if (nextBtn) nextBtn.onclick = (e) => { e.stopPropagation(); psalmVerseShift++; renderLxxCardInOtNt(true); };
    }

    let checkTimer = 0;
    function scheduleCheck() {
        if (checkTimer) return;
        checkTimer = setTimeout(() => {
            checkTimer = 0;
            renderLxxCardInOtNt(false);
        }, 50);
    }

    function init() {
        scheduleCheck();
        document.addEventListener('change', scheduleCheck, true);
        document.addEventListener('click', (e) => {
            if (e.target && e.target.closest && e.target.closest(`#${CARD_ID}`)) return;
            setTimeout(scheduleCheck, 80);
        }, true);
        if (document.body && typeof MutationObserver !== 'undefined') {
            const obs = new MutationObserver((muts) => {
                const modal = document.getElementById('otInNtComparisonModal');
                if (!modal || modal.classList.contains('hidden')) return;
                if (muts.every((m) => m.target && m.target.closest && m.target.closest(`#${CARD_ID}`))) return;
                scheduleCheck();
            });
            obs.observe(document.body, { childList: true, subtree: true });
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();

	/* === LEXFLOW FIX v4: ZERO-LAG TAB + CMD/CTRL VISUAL BREAK GUIDE & 1-CLICK FLOW SPLIT === */
(function () {
    const isMac = /Mac|iPhone|iPad|iPod/i.test(
        (navigator.userAgentData && navigator.userAgentData.platform) ||
        navigator.platform ||
        navigator.userAgent ||
        ''
    );

    function isBreakMod(e) {
        return (isMac ? (e.metaKey && !e.ctrlKey) : (e.ctrlKey && !e.metaKey)) && !e.altKey && !e.shiftKey;
    }

    function getThoughtEditor() {
        return (typeof editor !== 'undefined' && editor) ||
            document.getElementById('flowEditor') ||
            document.getElementById('editor') ||
            document.querySelector('[contenteditable="true"]');
    }

    // -------------------------------------------------------------------------
    // 1. ZERO-LAG MUTATION OBSERVER SHIELD (KEEPS TAB INDENTING SNAPPY)
    // -------------------------------------------------------------------------
    const OrigMO = window.MutationObserver;
    if (OrigMO && !OrigMO.__lfFastShieldV3) {
        function FastMutationObserver(callback) {
            let isBodyObs = false;
            let timer = 0;
            let queued = [];

            const wrappedCb = (records, obs) => {
                if (!isBodyObs) {
                    callback(records, obs);
                    return;
                }
                const ed = getThoughtEditor();
                const relevant = ed
                    ? records.filter((r) => r.target !== ed && !ed.contains(r.target))
                    : records;
                if (!relevant.length) return;

                queued.push(...relevant);
                if (!timer) {
                    timer = setTimeout(() => {
                        const batch = queued;
                        queued = [];
                        timer = 0;
                        callback(batch, obs);
                    }, 80);
                }
            };

            const realObs = new OrigMO(wrappedCb);
            return {
                observe(target, options) {
                    if (target === document.body || target === document.documentElement) {
                        isBodyObs = true;
                    }
                    return realObs.observe(target, options);
                },
                disconnect() {
                    if (timer) { clearTimeout(timer); timer = 0; }
                    queued = [];
                    return realObs.disconnect();
                },
                takeRecords() {
                    return realObs.takeRecords();
                }
            };
        }
        FastMutationObserver.__lfFastShieldV3 = true;
        window.MutationObserver = FastMutationObserver;
    }

    // -------------------------------------------------------------------------
    // 2. CARET BOOKMARK + SINGLE-CLICK RELIABILITY GUARDIAN
    // -------------------------------------------------------------------------
    let lastCaret = null;
    let editorIntent = false;
    let pendingClick = null;
    let guardTimers = [];

    function cancelGuardTimers() {
        while (guardTimers.length) clearTimeout(guardTimers.pop());
    }

    function findBlockContainer(node, ed) {
        let cur = node && node.nodeType === 3 ? node.parentNode : node;
        while (cur && cur !== ed && cur !== document.body) {
            if (/^(DIV|P|LI|BLOCKQUOTE|H[1-6]|SECTION|ARTICLE)$/i.test(cur.tagName)) return cur;
            cur = cur.parentNode;
        }
        return ed;
    }

    function findNonEditableAncestor(node, ed) {
        let cur = node && node.nodeType === 3 ? node.parentNode : node;
        while (cur && cur !== ed && cur !== document.body) {
            if (
                (cur.getAttribute && cur.getAttribute('contenteditable') === 'false') ||
                (cur.classList && (cur.classList.contains('ot-in-nt-inline-badge') || cur.classList.contains('verse-num'))) ||
                cur.tagName === 'SUP'
            ) {
                return cur;
            }
            cur = cur.parentNode;
        }
        return null;
    }

    function getCharOffsetInBlock(block, targetNode, targetOffset) {
        try {
            const r = document.createRange();
            r.selectNodeContents(block);
            r.setEnd(targetNode, targetOffset);
            return r.toString().length;
        } catch (e) {
            return -1;
        }
    }

    function captureCurrentCaret() {
        const ed = getThoughtEditor();
        if (!ed) return;
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount || !sel.isCollapsed) return;
        const r = sel.getRangeAt(0);
        if (!ed.contains(r.startContainer)) return;
        const block = findBlockContainer(r.startContainer, ed);
        lastCaret = {
            node: r.startContainer,
            offset: r.startOffset,
            block,
            charOffset: getCharOffsetInBlock(block, r.startContainer, r.startOffset)
        };
    }

    function hasLiveCaretInEditor(ed) {
        if (!ed || document.activeElement !== ed) return false;
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount) return false;
        return ed.contains(sel.anchorNode);
    }

    function restoreBookmark(bm) {
        const ed = getThoughtEditor();
        if (!ed || !bm) return false;
        if (document.activeElement !== ed) ed.focus({ preventScroll: true });

        const sel = window.getSelection();
        if (!sel) return false;

        try {
            if (bm.node && bm.node.isConnected && ed.contains(bm.node)) {
                const maxOff = bm.node.nodeType === 3 ? bm.node.nodeValue.length : bm.node.childNodes.length;
                const r = document.createRange();
                r.setStart(bm.node, Math.max(0, Math.min(bm.offset, maxOff)));
                r.collapse(true);
                sel.removeAllRanges();
                sel.addRange(r);
                return true;
            }
            if (bm.block && bm.block.isConnected && ed.contains(bm.block) && bm.charOffset >= 0) {
                const tw = document.createTreeWalker(bm.block, NodeFilter.SHOW_TEXT);
                let rem = bm.charOffset;
                let n;
                let lastTxt = null;
                while ((n = tw.nextNode())) {
                    lastTxt = n;
                    if (rem <= n.nodeValue.length) {
                        const r = document.createRange();
                        r.setStart(n, rem);
                        r.collapse(true);
                        sel.removeAllRanges();
                        sel.addRange(r);
                        return true;
                    }
                    rem -= n.nodeValue.length;
                }
                if (lastTxt) {
                    const r = document.createRange();
                    r.setStart(lastTxt, lastTxt.nodeValue.length);
                    r.collapse(true);
                    sel.removeAllRanges();
                    sel.addRange(r);
                    return true;
                }
            }
        } catch (e) {}
        return false;
    }

    function getRawCaretRangeFromPoint(clientX, clientY) {
        let range = null;
        if (document.caretRangeFromPoint) {
            range = document.caretRangeFromPoint(clientX, clientY);
        } else if (document.caretPositionFromPoint) {
            const pos = document.caretPositionFromPoint(clientX, clientY);
            if (pos && pos.offsetNode) {
                range = document.createRange();
                range.setStart(pos.offsetNode, pos.offset);
                range.collapse(true);
            }
        }
        return range;
    }

    function placeCaretAtPoint(clientX, clientY, ed) {
        const range = getRawCaretRangeFromPoint(clientX, clientY);
        if (!range || !ed.contains(range.startContainer)) return false;

        const locked = findNonEditableAncestor(range.startContainer, ed);
        if (locked) {
            range.setStartAfter(locked);
            range.collapse(true);
        }

        if (document.activeElement !== ed) ed.focus({ preventScroll: true });
        const sel = window.getSelection();
        if (!sel) return false;
        sel.removeAllRanges();
        sel.addRange(range);
        captureCurrentCaret();
        return true;
    }

    function scheduleCaretGuard(bm) {
        cancelGuardTimers();
        const check = () => {
            if (!editorIntent) return;
            const ed = getThoughtEditor();
            if (!ed) return;
            if (!hasLiveCaretInEditor(ed)) {
                restoreBookmark(bm || lastCaret);
            }
        };
        Promise.resolve().then(check);
        requestAnimationFrame(check);
        guardTimers.push(setTimeout(check, 40));
        guardTimers.push(setTimeout(check, 140));
    }

    // -------------------------------------------------------------------------
    // 3. CMD (MAC) / CTRL (PC) VISUAL BREAK GUIDE + 1-CLICK CLAUSE SPLIT (FLOW)
    // -------------------------------------------------------------------------
    const breakGuideStyle = document.createElement('style');
    breakGuideStyle.id = 'lfFlowBreakGuideStyles';
    breakGuideStyle.textContent = `
        body.lf-flow-break-armed #flowEditor,
        body.lf-flow-break-armed #flowEditor > div:not(.lex-chapter-banner) {
            cursor: crosshair !important;
        }
        #lfFlowBreakGuide {
            position: fixed;
            pointer-events: none;
            z-index: 99990;
            display: none;
            width: 3px;
            border-radius: 999px;
            background: linear-gradient(180deg, #4f46e5 0%, #0d9488 100%);
            box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.24), 0 0 12px rgba(79, 70, 229, 0.55);
            transform: translateX(-1.5px);
            transition: top 0.04s ease-out, left 0.04s ease-out, height 0.04s ease-out, opacity 0.1s ease;
        }
        #lfFlowBreakGuide::before {
            content: '↵ Click to Break';
            position: absolute;
            bottom: calc(100% + 6px);
            left: 50%;
            transform: translateX(-50%);
            white-space: nowrap;
            padding: 2px 8px;
            border-radius: 999px;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            font-size: 10.5px;
            font-weight: 800;
            letter-spacing: 0.01em;
            color: #ffffff;
            background: linear-gradient(135deg, #4f46e5, #0d9488);
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.28);
        }
        #lfFlowBreakGuide::after {
            content: '';
            position: absolute;
            bottom: calc(100% + 1px);
            left: 50%;
            transform: translateX(-50%);
            border-left: 5px solid transparent;
            border-right: 5px solid transparent;
            border-top: 5px solid #3169b3;
        }
        #lfFlowBreakGuide.lf-break-flash {
            background: #10b981;
            box-shadow: 0 0 0 5px rgba(16, 185, 129, 0.38), 0 0 18px rgba(16, 185, 129, 0.75);
        }
        html.dark #lfFlowBreakGuide {
            background: linear-gradient(180deg, #818cf8 0%, #2dd4bf 100%);
            box-shadow: 0 0 0 2px rgba(129, 140, 248, 0.30), 0 0 14px rgba(45, 212, 191, 0.65);
        }
    `;
    document.head.appendChild(breakGuideStyle);

    let breakGuideEl = null;
    let isBreakModHeld = false;
    let lastPointerX = -1;
    let lastPointerY = -1;
    let currentSnappedTarget = null;
    let suppressNextClickTs = 0;

    function ensureBreakGuideEl() {
        if (!breakGuideEl) {
            breakGuideEl = document.createElement('div');
            breakGuideEl.id = 'lfFlowBreakGuide';
            document.body.appendChild(breakGuideEl);
        }
        return breakGuideEl;
    }

    function isAnyBlockingModalOpen() {
        const modalIds = [
            'thayersModal', 'bdbModal', 'wordOccurrencesModal', 'settingsModal',
            'grammarSearchModal', 'grammarResultsPopupModal', 'visualAnalyticsModal',
            'grammarCompanionModal', 'kudosCreditsModal', 'translationMosaicModal',
            'otInNtComparisonModal', 'bibleHubPopupWindow', 'srgntWebModal',
            'interlinearLightbox', 'lfCmdPaletteOverlay', 'lfExportStudioOverlay'
        ];
        for (let i = 0; i < modalIds.length; i++) {
            const m = document.getElementById(modalIds[i]);
            if (m && !m.classList.contains('hidden')) {
                try {
                    if (getComputedStyle(m).display !== 'none') return true;
                } catch (e) { return true; }
            }
        }
        const openOverlays = ['lfLsjModalOverlay', 'lfTriStudioOverlay', 'lfCatssModalOverlay', 'lfFlowModalOverlay'];
        for (let i = 0; i < openOverlays.length; i++) {
            const ov = document.getElementById(openOverlays[i]);
            if (ov && (ov.classList.contains('open') || ov.classList.contains('is-open'))) return true;
        }
        return false;
    }

    function isFlowBreakGuideEligible() {
        // Only activate when Text Flow is visible and Side-by-Side Original is closed (keeps Research Cmd+Click word lock untouched)
        if (document.body.classList.contains('hide-text-flow')) return false;
        const parallelPane = document.getElementById('parallelOriginalPane');
        if (parallelPane && !parallelPane.classList.contains('hidden')) return false;
        if (isAnyBlockingModalOpen()) return false;
        const active = document.activeElement;
        if (active && /^(INPUT|TEXTAREA|SELECT)$/i.test(active.tagName)) return false;
        return true;
    }

    function hideBreakGuide() {
        currentSnappedTarget = null;
        if (breakGuideEl) {
            breakGuideEl.style.display = 'none';
            breakGuideEl.classList.remove('lf-break-flash');
        }
        document.body.classList.remove('lf-flow-break-armed');
    }

    function measureCollapsedRect(node, offset) {
        try {
            const r = document.createRange();
            r.setStart(node, offset);
            r.collapse(true);
            const rects = r.getClientRects();
            if (rects && rects.length > 0 && rects[0].height > 4) {
                return rects[0];
            }
            if (node.nodeType === 3) {
                const len = node.nodeValue.length;
                if (len > 0) {
                    const probe = document.createRange();
                    if (offset < len) {
                        probe.setStart(node, offset);
                        probe.setEnd(node, offset + 1);
                        const pr = probe.getBoundingClientRect();
                        if (pr.height > 4) return { left: pr.left, top: pr.top, height: pr.height };
                    }
                    if (offset > 0) {
                        probe.setStart(node, offset - 1);
                        probe.setEnd(node, offset);
                        const pr = probe.getBoundingClientRect();
                        if (pr.height > 4) return { left: pr.right, top: pr.top, height: pr.height };
                    }
                }
            }
        } catch (e) {}
        return null;
    }

    function computeSnappedBreakTarget(clientX, clientY, ed) {
        if (!ed || clientX < 0 || clientY < 0) return null;
        const elAtPt = document.elementFromPoint(clientX, clientY);
        if (!elAtPt || !ed.contains(elAtPt)) return null;
        if (elAtPt.closest('button, a, input, select, .lex-chapter-banner, .ot-in-nt-inline-badge, .lf-cf-inline-badge, .flow-meta-group, .clause-semantic-anchor')) {
            return null;
        }

        const rawRange = getRawCaretRangeFromPoint(clientX, clientY);
        if (!rawRange || !ed.contains(rawRange.startContainer)) return null;

        let block = rawRange.startContainer.nodeType === 3 ? rawRange.startContainer.parentElement : rawRange.startContainer;
        while (block && block.parentElement !== ed) block = block.parentElement;
        if (!block || block.parentElement !== ed || block.classList.contains('lex-chapter-banner')) return null;

        let node = rawRange.startContainer;
        let offset = rawRange.startOffset;

        const locked = findNonEditableAncestor(node, ed);
        if (locked) return null;

        // Smart word-boundary snapping so you never accidentally slice a word in half
        if (node.nodeType === 3) {
            const text = node.nodeValue || '';
            const len = text.length;
            let idx = Math.max(0, Math.min(offset, len));
            const isWs = (ch) => !ch || /\s/.test(ch);

            // If cursor landed strictly inside a non-whitespace token (characters on both sides), snap to nearest word edge
            if (idx > 0 && idx < len && !isWs(text[idx - 1]) && !isWs(text[idx])) {
                let wStart = idx;
                while (wStart > 0 && !isWs(text[wStart - 1])) wStart--;
                let wEnd = idx;
                while (wEnd < len && !isWs(text[wEnd])) wEnd++;

                const rStart = measureCollapsedRect(node, wStart);
                const rEnd = measureCollapsedRect(node, wEnd);
                if (rStart && rEnd) {
                    const distStart = Math.abs(clientX - rStart.left);
                    const distEnd = Math.abs(clientX - rEnd.left);
                    offset = (distStart <= distEnd) ? wStart : wEnd;
                } else {
                    offset = ((idx - wStart) <= (wEnd - idx)) ? wStart : wEnd;
                }
            }
        }

        const snappedRange = document.createRange();
        try {
            snappedRange.setStart(node, offset);
            snappedRange.collapse(true);
        } catch (e) {
            return null;
        }

        const rect = measureCollapsedRect(node, offset);
        if (!rect || rect.height <= 4) return null;

        // Verify pointer is vertically near the actual text line (not way out in blank margin)
        if (clientY < rect.top - 14 || clientY > rect.top + rect.height + 14) return null;

        return { range: snappedRange, rect, block };
    }

    function updateBreakGuideAtPointer() {
        if (!isBreakModHeld || !isFlowBreakGuideEligible()) {
            hideBreakGuide();
            return;
        }
        const ed = getThoughtEditor();
        if (!ed) { hideBreakGuide(); return; }

        document.body.classList.add('lf-flow-break-armed');

        const snapped = computeSnappedBreakTarget(lastPointerX, lastPointerY, ed);
        if (!snapped) {
            currentSnappedTarget = null;
            if (breakGuideEl) breakGuideEl.style.display = 'none';
            return;
        }

        currentSnappedTarget = snapped;
        const el = ensureBreakGuideEl();
        const pad = 2;
        el.style.left = `${Math.round(snapped.rect.left)}px`;
        el.style.top = `${Math.round(snapped.rect.top - pad)}px`;
        el.style.height = `${Math.max(18, Math.round(snapped.rect.height + pad * 2))}px`;
        el.style.display = 'block';
    }

    window.addEventListener('mousemove', (e) => {
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        const modNow = isBreakMod(e);
        if (modNow !== isBreakModHeld) {
            isBreakModHeld = modNow;
        }
        if (isBreakModHeld) {
            updateBreakGuideAtPointer();
        } else if (breakGuideEl && breakGuideEl.style.display !== 'none') {
            hideBreakGuide();
        }
    }, { passive: true });

    window.addEventListener('scroll', () => {
        if (isBreakModHeld) hideBreakGuide();
    }, { passive: true, capture: true });

    window.addEventListener('blur', () => {
        isBreakModHeld = false;
        hideBreakGuide();
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            isBreakModHeld = false;
            hideBreakGuide();
        }
    });

    document.addEventListener('selectionchange', () => {
        const ed = getThoughtEditor();
        if (ed && document.activeElement === ed) captureCurrentCaret();
    });

    document.addEventListener('focusout', (e) => {
        const ed = getThoughtEditor();
        if (!ed || e.target !== ed) return;
        if (!editorIntent || e.relatedTarget) return;
        if (lastCaret) scheduleCaretGuard(lastCaret);
    }, true);

    window.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        const ed = getThoughtEditor();
        if (!ed) return;
        const insideEd = ed.contains(e.target);
        const onWidget = e.target && e.target.closest && e.target.closest('button, a, input, select, .ot-in-nt-inline-badge, .lf-cf-inline-badge, .lex-chapter-banner');

        if (insideEd && !onWidget) {
            editorIntent = true;
            cancelGuardTimers();

            // 1-CLICK VISUAL FLOW BREAK: Holding Cmd (Mac) / Ctrl (PC) + Single Click breaks the clause right at the visual guide!
            if (isBreakMod(e) && isFlowBreakGuideEligible()) {
                e.preventDefault();
                e.stopImmediatePropagation();
                lastPointerX = e.clientX;
                lastPointerY = e.clientY;

                const snapped = computeSnappedBreakTarget(e.clientX, e.clientY, ed) || currentSnappedTarget;
                if (snapped && snapped.range && typeof window.lfPerformFlowBlockSplit === 'function') {
                    suppressNextClickTs = Date.now() + 350;
                    const didSplit = window.lfPerformFlowBlockSplit(ed, snapped.range);
                    if (didSplit) {
                        captureCurrentCaret();
                        scheduleCaretGuard(lastCaret);
                        if (breakGuideEl) {
                            breakGuideEl.classList.add('lf-break-flash');
                            setTimeout(() => {
                                if (breakGuideEl) breakGuideEl.classList.remove('lf-break-flash');
                                if (isBreakModHeld) updateBreakGuideAtPointer();
                                else hideBreakGuide();
                            }, 160);
                        }
                    }
                }
                pendingClick = null;
                return;
            }

            // Side-by-Side Original / non-Flow modifier click fallback (keep caret clean)
            if (isBreakMod(e)) {
                pendingClick = null;
                return;
            }

            pendingClick = { x: e.clientX, y: e.clientY, detail: e.detail };
        } else {
            editorIntent = false;
            pendingClick = null;
            cancelGuardTimers();
        }
    }, true);

    // Suppress trailing synthetic click right after a 1-click Cmd/Ctrl clause break
    window.addEventListener('click', (e) => {
        if (Date.now() < suppressNextClickTs) {
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
        }
        if (!pendingClick) return;
        const clickInfo = pendingClick;
        pendingClick = null;

        if (clickInfo.detail > 1 || Math.hypot(e.clientX - clickInfo.x, e.clientY - clickInfo.y) >= 6) return;

        const ed = getThoughtEditor();
        if (!ed || !ed.contains(e.target)) return;

        const verifyClickCaret = () => {
            if (!editorIntent) return;
            const sel = window.getSelection();
            if (sel && sel.rangeCount && !sel.isCollapsed && ed.contains(sel.anchorNode)) return;
            if (!hasLiveCaretInEditor(ed)) {
                placeCaretAtPoint(clickInfo.x, clickInfo.y, ed);
            } else {
                captureCurrentCaret();
            }
        };

        requestAnimationFrame(verifyClickCaret);
        guardTimers.push(setTimeout(verifyClickCaret, 60));
    }, true);

    window.addEventListener('keydown', (e) => {
        const isModKey = isMac ? (e.key === 'Meta') : (e.key === 'Control');
        if (isModKey && !e.altKey && !e.shiftKey) {
            isBreakModHeld = true;
            updateBreakGuideAtPointer();
        } else if (isBreakModHeld && e.key !== 'Meta' && e.key !== 'Control') {
            // User is pressing a keyboard shortcut (Cmd+C, Cmd+Z, Cmd+K, etc.) — hide break guide immediately
            hideBreakGuide();
        }

        const active = document.activeElement;
        if (active && /^(INPUT|TEXTAREA|SELECT)$/i.test(active.tagName)) return;
        if (active && active.closest && active.closest('#lfLsjModalOverlay, #lfTriStudioOverlay, #lfCatssModalOverlay, #lfLxxDrawer, #lfWysiwygOverlay')) return;

        const ed = getThoughtEditor();
        if (!ed) return;

        if (ed === active || (active && ed.contains(active))) {
            editorIntent = true;
            if (e.key === 'Meta' || e.key === 'Control' || e.key === 'Tab') captureCurrentCaret();
        }
    }, true);

    window.addEventListener('keyup', (e) => {
        const releasedMod = isMac ? (e.key === 'Meta') : (e.key === 'Control');
        if (releasedMod || (!e.metaKey && !e.ctrlKey)) {
            isBreakModHeld = false;
            hideBreakGuide();
        }
        if (e.key !== 'Meta' && e.key !== 'Control' && e.key !== 'Enter' && e.key !== 'Tab') return;
        if (!editorIntent || !lastCaret) return;
        const active = document.activeElement;
        if (active && /^(INPUT|TEXTAREA|SELECT)$/i.test(active.tagName)) return;
        if (active && active.closest && active.closest('#lfLsjModalOverlay, #lfTriStudioOverlay, #lfCatssModalOverlay, #lfLxxDrawer')) return;

        scheduleCaretGuard(lastCaret);
    }, true);
})();
