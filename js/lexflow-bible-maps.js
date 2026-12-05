/* ============================================================================
 * LexFlow Bible Maps, Routes & Site Photos Studio (js/lexflow-bible-maps.js)
 *
 * Open-Licensed Data & Attribution:
 * - Biblical Place Geocoding & Verse Links: OpenBible.info (CC BY 4.0)
 *   https://github.com/openbibleinfo/Bible-Geocoding-Data
 * - Biblical Routes & Visuals Reference: United Bible Societies (UBS) Project
 *   MARBLE (© United Bible Societies 2023, Dr. Leen Ritmeyer — CC BY-SA 4.0)
 *   https://github.com/ubsicap/ubs-open-license
 * - Ancient World Geodata (Coastlines/Roads): Ancient World Mapping Center
 *   (AWMC, UNC Chapel Hill — ODbL 1.0) https://github.com/AWMC/geodata
 * - Archaeological & Site Photography: OpenBible.info image.jsonl metadata &
 *   Wikimedia Commons API (per-image CC BY / CC BY-SA / CC0 / Public Domain)
 * - Map Engine & Basemaps: Leaflet (BSD-2-Clause), Esri World Physical /
 *   World Imagery, OpenStreetMap contributors (ODbL 1.0)
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfBibleMapsLoaded) return;
    window.__lfBibleMapsLoaded = true;

    const MAPS_CACHE_DB = 'LexFlowBibleMapsCacheV1';
    const OPENBIBLE_BASE = 'https://cdn.jsdelivr.net/gh/openbibleinfo/Bible-Geocoding-Data@main/data/';
    const OPENBIBLE_RAW_BASE = 'https://raw.githubusercontent.com/openbibleinfo/Bible-Geocoding-Data/main/data/';
    const AWMC_ROADS_URLS = [
        'https://cdn.jsdelivr.net/gh/AWMC/geodata@master/Cultural-Data/roads/roads.geojson',
        'https://raw.githubusercontent.com/AWMC/geodata/master/Cultural-Data/roads/roads.geojson',
        'https://cdn.jsdelivr.net/gh/AWMC/geodata@main/Cultural-Data/roads/roads.geojson',
        'https://raw.githubusercontent.com/AWMC/geodata/main/Cultural-Data/roads/roads.geojson'
    ];

    // Offline / firewall fallback of major Biblical & Roman trade highways
    const FALLBACK_ANCIENT_ROADS = [
        { name: 'Via Maris (Way of the Sea)', coords: [[30.80, 31.83], [31.12, 33.80], [31.50, 34.47], [31.67, 34.57], [32.08, 34.78], [32.58, 35.18], [32.82, 35.53], [33.02, 35.57], [33.51, 36.28]] },
        { name: "King's Highway (Transjordan)", coords: [[29.53, 35.00], [30.33, 35.44], [31.18, 35.70], [31.72, 35.79], [31.95, 35.93], [32.28, 35.89], [32.62, 36.10], [33.51, 36.28]] },
        { name: 'Way of the Patriarchs (Ridge Route)', coords: [[31.25, 34.79], [31.52, 35.11], [31.70, 35.21], [31.78, 35.23], [31.94, 35.22], [32.21, 35.28], [32.58, 35.18]] },
        { name: 'Via Egnatia (Macedonia)', coords: [[41.32, 19.45], [40.64, 22.94], [40.82, 23.85], [41.01, 24.29], [40.94, 24.41], [41.01, 28.98]] },
        { name: 'Anatolian / Roman Highway (Asia Minor)', coords: [[37.94, 27.34], [38.42, 27.14], [38.49, 28.04], [37.84, 29.11], [38.31, 31.19], [37.87, 32.48], [37.35, 33.44], [36.92, 34.90], [36.20, 36.16]] },
        { name: 'Via Appia (Rome to Puteoli & Brundisium)', coords: [[41.89, 12.49], [41.29, 13.25], [40.82, 14.12], [41.13, 14.78], [40.63, 17.94]] }
    ];
    const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

    // OSIS & USFM book code -> 1-66 canonical book number
    const BOOK_CODE_TO_NUM = {
        gen: 1, exod: 2, exo: 2, lev: 3, num: 4, deut: 5, deu: 5, josh: 6, jos: 6, judg: 7, jdg: 7, ruth: 8, rut: 8,
        '1sam': 9, '1sa': 9, '2sam': 10, '2sa': 10, '1kgs': 11, '1ki': 11, '2kgs': 12, '2ki': 12,
        '1chr': 13, '1ch': 13, '2chr': 14, '2ch': 14, ezra: 15, ezr: 15, neh: 16, esth: 17, est: 17,
        job: 18, ps: 19, psa: 19, prov: 20, pro: 20, eccl: 21, ecc: 21, song: 22, sng: 22,
        isa: 23, jer: 24, lam: 25, ezek: 26, ezk: 26, dan: 27, hos: 28, joel: 29, jol: 29, amos: 30, amo: 30,
        obad: 31, oba: 31, jonah: 32, jon: 32, mic: 33, nah: 34, nam: 34, hab: 35, zeph: 36, zep: 36,
        hag: 37, zech: 38, zec: 38, mal: 39,
        matt: 40, mat: 40, mark: 41, mrk: 41, luke: 42, luk: 42, john: 43, jhn: 43, acts: 44, act: 44,
        rom: 45, '1cor': 46, '1co': 46, '2cor': 47, '2co': 47, gal: 48, eph: 49, phil: 50, php: 50, col: 51,
        '1thess': 52, '1th': 52, '2thess': 53, '2th': 53, '1tim': 54, '1ti': 54, '2tim': 55, '2ti': 55,
        titus: 56, tit: 56, phlm: 57, phm: 57, heb: 58, jas: 59, jam: 59, '1pet': 60, '1pe': 60,
        '2pet': 61, '2pe': 61, '1john': 62, '1jn': 62, '2john': 63, '2jn': 63, '3john': 64, '3jn': 64,
        jude: 65, jud: 65, rev: 66
    };

    const BOOK_NAMES_66 = [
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

    // Curated Classic Biblical Routes (Inspired by UBS Project MARBLE & OpenBible.info Coordinates)
    const CLASSIC_ROUTES = [
        {
            id: 'abraham',
            name: "Abraham's Journey (Ur to Canaan)",
            ref: 'Genesis 11:31–12:9',
            bookNum: 1, chapter: 12, color: '#d97706',
            chapters: ['1_11', '1_12', '1_13', '1_14', '1_21'],
            credit: 'Coordinates: OpenBible.info (CC BY 4.0) · Route Reference: UBS Project MARBLE (CC BY-SA 4.0)',
            stops: [
                { name: 'Ur of the Chaldeans', lat: 30.9625, lon: 46.1031, ref: 'Gen 11:31', note: 'Starting city in southern Mesopotamia (Tell el-Muqayyar).' },
                { name: 'Haran', lat: 36.8650, lon: 39.0314, ref: 'Gen 11:31–12:4', note: 'Northern Mesopotamian trade hub where Terah died and God called Abram.' },
                { name: 'Damascus (Region)', lat: 33.5138, lon: 36.2765, ref: 'Gen 14:15', note: 'Ancient Aramean oasis along the King’s Highway into Canaan.' },
                { name: 'Shechem (Oak of Moreh)', lat: 32.2137, lon: 35.2819, ref: 'Gen 12:6–7', note: 'First altar in Canaan between Mount Ebal and Mount Gerizim.' },
                { name: 'Bethel / Ai', lat: 31.9417, lon: 35.2219, ref: 'Gen 12:8', note: 'Highland ridge where Abram pitched his tent and called on the LORD.' },
                { name: 'Hebron (Oaks of Mamre)', lat: 31.5247, lon: 35.1107, ref: 'Gen 13:18', note: 'Abram’s primary encampment and burial cave of Machpelah.' },
                { name: 'Beersheba', lat: 31.2450, lon: 34.8408, ref: 'Gen 21:31', note: 'Well of the oath on the edge of the Negev.' }
            ]
        },
        {
            id: 'exodus',
            name: 'The Exodus & Wilderness Journey',
            ref: 'Exodus 12–40; Numbers 33',
            bookNum: 2, chapter: 12, color: '#dc2626',
            chapters: ['2_12', '2_13', '2_14', '2_15', '2_19', '2_20', '4_13', '4_33', '5_34', '6_6'],
            credit: 'Coordinates: OpenBible.info (CC BY 4.0) · Route Reference: UBS Project MARBLE (CC BY-SA 4.0)',
            stops: [
                { name: 'Rameses (Pi-Ramesses)', lat: 30.8000, lon: 31.8333, ref: 'Exod 12:37', note: 'Delta store city from which Israel departed Egypt.' },
                { name: 'Succoth', lat: 30.5530, lon: 32.0990, ref: 'Exod 12:37', note: 'First encampment in Wadi Tumilat.' },
                { name: 'Marah / Elim (Sinai Coast)', lat: 29.3600, lon: 32.9800, ref: 'Exod 15:23–27', note: 'Bitter waters healed and oasis of twelve springs.' },
                { name: 'Mount Sinai (Traditional Jebel Musa)', lat: 28.5392, lon: 33.9750, ref: 'Exod 19:1–20:21', note: 'Traditional site where Israel received the covenant and Ten Commandments.' },
                { name: 'Kadesh-Barnea', lat: 30.6486, lon: 34.4219, ref: 'Num 13:26', note: 'Wilderness oasis from which the twelve spies entered Canaan.' },
                { name: 'Mount Nebo (Plains of Moab)', lat: 31.7683, lon: 35.7253, ref: 'Deut 34:1', note: 'Summit overlooking Jericho and the Jordan Valley where Moses viewed the Promised Land.' },
                { name: 'Jericho', lat: 31.8711, lon: 35.4444, ref: 'Josh 6:1–20', note: 'First fortified city west of the Jordan River.' }
            ]
        },
        {
            id: 'galilee',
            name: "Jesus' Galilean Ministry & Road to Jerusalem",
            ref: 'Matthew 4–21; Mark 1–11; Luke 4–19',
            bookNum: 40, chapter: 4, color: '#2563eb',
            chapters: ['40_2', '40_4', '40_16', '40_21', '41_1', '41_4', '42_2', '42_4', '42_19', '43_2', '43_4'],
            credit: 'Coordinates: OpenBible.info (CC BY 4.0) · Route Reference: UBS Project MARBLE (CC BY-SA 4.0)',
            stops: [
                { name: 'Bethlehem', lat: 31.7043, lon: 35.2076, ref: 'Matt 2:1; Luke 2:4', note: 'Birthplace of Jesus in Judea.' },
                { name: 'Nazareth', lat: 32.7019, lon: 35.2978, ref: 'Luke 4:16', note: 'Jesus’ boyhood hometown in Lower Galilee.' },
                { name: 'Cana of Galilee', lat: 32.7469, lon: 35.3392, ref: 'John 2:1–11', note: 'First sign turning water into wine.' },
                { name: 'Capernaum', lat: 32.8803, lon: 35.5753, ref: 'Matt 4:13; Mark 1:21', note: 'Fishing village on the Sea of Galilee; headquarters of Jesus’ ministry.' },
                { name: 'Caesarea Philippi', lat: 33.2481, lon: 35.6944, ref: 'Matt 16:13–18', note: 'Base of Mount Hermon where Peter confessed Jesus as the Christ.' },
                { name: 'Samaria / Sychar (Jacob’s Well)', lat: 32.2094, lon: 35.2853, ref: 'John 4:5–26', note: 'Meeting with the Samaritan woman.' },
                { name: 'Jericho', lat: 31.8560, lon: 35.4440, ref: 'Luke 19:1–10', note: 'Healing of Bartimaeus and call of Zacchaeus.' },
                { name: 'Jerusalem', lat: 31.7781, lon: 35.2354, ref: 'Matt 21:1–28:10', note: 'Temple Mount, Gethsemane, Golgotha, and the Empty Tomb.' }
            ]
        },
        {
            id: 'paul1',
            name: "Paul's 1st Missionary Journey",
            ref: 'Acts 13–14',
            bookNum: 44, chapter: 13, color: '#059669',
            chapters: ['44_13', '44_14'],
            credit: 'Coordinates: OpenBible.info (CC BY 4.0) · Route Reference: UBS Project MARBLE (CC BY-SA 4.0)',
            stops: [
                { name: 'Antioch (Syria)', lat: 36.2021, lon: 36.1606, ref: 'Acts 13:1–3', note: 'Sending church for Paul and Barnabas.' },
                { name: 'Seleucia Pieria', lat: 36.1244, lon: 35.9219, ref: 'Acts 13:4', note: 'Mediterranean port of Syrian Antioch.' },
                { name: 'Salamis (Cyprus)', lat: 35.1844, lon: 33.9025, ref: 'Acts 13:5', note: 'Eastern port of Cyprus; synagogues preached.' },
                { name: 'Paphos (Cyprus)', lat: 34.7575, lon: 32.4058, ref: 'Acts 13:6–12', note: 'Proconsul Sergius Paulus believed.' },
                { name: 'Perga (Pamphylia)', lat: 36.9608, lon: 30.8533, ref: 'Acts 13:13', note: 'John Mark returned to Jerusalem here.' },
                { name: 'Pisidian Antioch', lat: 38.3056, lon: 31.1892, ref: 'Acts 13:14–50', note: 'Paul’s recorded synagogue sermon in Galatia.' },
                { name: 'Iconium', lat: 37.8714, lon: 32.4846, ref: 'Acts 14:1–6', note: 'Many Jews and Greeks believed.' },
                { name: 'Lystra', lat: 37.5750, lon: 32.4533, ref: 'Acts 14:8–20', note: 'Healing of crippled man; Paul stoned and left for dead.' },
                { name: 'Derbe', lat: 37.3539, lon: 33.4436, ref: 'Acts 14:20–21', note: 'Farthest eastern point before retracing to strengthen churches.' }
            ]
        },
        {
            id: 'paul2',
            name: "Paul's 2nd Missionary Journey (Into Europe)",
            ref: 'Acts 15:36–18:22',
            bookNum: 44, chapter: 16, color: '#7c3aed',
            chapters: ['44_15', '44_16', '44_17', '44_18'],
            credit: 'Coordinates: OpenBible.info (CC BY 4.0) · Route Reference: UBS Project MARBLE (CC BY-SA 4.0)',
            stops: [
                { name: 'Antioch (Syria)', lat: 36.2021, lon: 36.1606, ref: 'Acts 15:40', note: 'Paul and Silas set out overland through Syria and Cilicia.' },
                { name: 'Tarsus', lat: 36.9166, lon: 34.8952, ref: 'Acts 15:41', note: 'Paul’s birthplace in Cilicia.' },
                { name: 'Lystra', lat: 37.5750, lon: 32.4533, ref: 'Acts 16:1–3', note: 'Timothy joins Paul and Silas.' },
                { name: 'Troas', lat: 39.7525, lon: 26.1592, ref: 'Acts 16:8–11', note: 'Vision of the Macedonian man; Luke joins the narrative (“we”).' },
                { name: 'Philippi', lat: 41.0128, lon: 24.2867, ref: 'Acts 16:12–40', note: 'First church in Europe; Lydia and the Philippian jailer.' },
                { name: 'Thessalonica', lat: 40.6401, lon: 22.9444, ref: 'Acts 17:1–9', note: 'Capital of Macedonia on the Via Egnatia.' },
                { name: 'Berea', lat: 40.5244, lon: 22.2024, ref: 'Acts 17:10–14', note: 'Noble-minded Jews examining the Scriptures daily.' },
                { name: 'Athens', lat: 37.9722, lon: 23.7233, ref: 'Acts 17:16–34', note: 'Paul’s Areopagus speech on Mars Hill.' },
                { name: 'Corinth', lat: 37.9058, lon: 22.8800, ref: 'Acts 18:1–18', note: '18-month ministry with Aquila and Priscilla.' },
                { name: 'Ephesus', lat: 37.9411, lon: 27.3419, ref: 'Acts 18:19–21', note: 'Brief stop before sailing to Caesarea.' },
                { name: 'Caesarea Maritima', lat: 32.5000, lon: 34.8917, ref: 'Acts 18:22', note: 'Roman port city on the Judean coast.' }
            ]
        },
        {
            id: 'paul3',
            name: "Paul's 3rd Journey & Voyage to Rome",
            ref: 'Acts 18:23–28:31',
            bookNum: 44, chapter: 27, color: '#0284c7',
            chapters: ['44_19', '44_20', '44_21', '44_24', '44_27', '44_28'],
            credit: 'Coordinates: OpenBible.info (CC BY 4.0) · Route Reference: UBS Project MARBLE (CC BY-SA 4.0)',
            stops: [
                { name: 'Ephesus', lat: 37.9411, lon: 27.3419, ref: 'Acts 19:1–41', note: 'Nearly three years teaching in the lecture hall of Tyrannus.' },
                { name: 'Miletus', lat: 37.5308, lon: 27.2783, ref: 'Acts 20:17–38', note: 'Farewell address to the Ephesian elders.' },
                { name: 'Jerusalem', lat: 31.7781, lon: 35.2354, ref: 'Acts 21:17–23:30', note: 'Arrest in the temple courts.' },
                { name: 'Caesarea Maritima', lat: 32.5000, lon: 34.8917, ref: 'Acts 24–26', note: 'Trials before Felix, Festus, and Agrippa; appeal to Caesar.' },
                { name: 'Myra (Lycia)', lat: 36.2594, lon: 29.9853, ref: 'Acts 27:5–6', note: 'Boarded Alexandrian grain ship bound for Italy.' },
                { name: 'Fair Havens (Crete)', lat: 34.9267, lon: 24.8053, ref: 'Acts 27:8', note: 'Paul warns against sailing late in the season.' },
                { name: 'Malta (Melita)', lat: 35.9489, lon: 14.3956, ref: 'Acts 28:1–10', note: 'Shipwreck and winter ministry on the island.' },
                { name: 'Syracuse', lat: 37.0755, lon: 15.2866, ref: 'Acts 28:12', note: 'Three-day layover in Sicily.' },
                { name: 'Puteoli', lat: 40.8224, lon: 14.1225, ref: 'Acts 28:13', note: 'Italian port in the Bay of Naples.' },
                { name: 'Rome', lat: 41.8902, lon: 12.4922, ref: 'Acts 28:16–31', note: 'Two years proclaiming the kingdom of God unhindered.' }
            ]
        },
        {
            id: 'seven_churches',
            name: 'Seven Churches of Revelation (Asia Minor)',
            ref: 'Revelation 1–3',
            bookNum: 66, chapter: 2, color: '#e11d48',
            chapters: ['66_1', '66_2', '66_3'],
            credit: 'Coordinates: OpenBible.info (CC BY 4.0) · Route Reference: UBS Project MARBLE (CC BY-SA 4.0)',
            stops: [
                { name: 'Patmos', lat: 37.3106, lon: 26.5472, ref: 'Rev 1:9', note: 'Aegean island where John received the Revelation.' },
                { name: 'Ephesus', lat: 37.9411, lon: 27.3419, ref: 'Rev 2:1–7', note: '1st church — major port & administrative center.' },
                { name: 'Smyrna', lat: 38.4192, lon: 27.1389, ref: 'Rev 2:8–11', note: '2nd church — faithful through tribulation and poverty.' },
                { name: 'Pergamum', lat: 39.1325, lon: 27.1842, ref: 'Rev 2:12–17', note: '3rd church — provincial capital with lofty acropolis.' },
                { name: 'Thyatira', lat: 38.9189, lon: 27.8386, ref: 'Rev 2:18–29', note: '4th church — renowned for purple dye and trade guilds.' },
                { name: 'Sardis', lat: 38.4883, lon: 28.0403, ref: 'Rev 3:1–6', note: '5th church — ancient Lydian capital.' },
                { name: 'Philadelphia', lat: 38.3508, lon: 28.5172, ref: 'Rev 3:7–13', note: '6th church — open door of witness.' },
                { name: 'Laodicea', lat: 37.8356, lon: 29.1078, ref: 'Rev 3:14–22', note: '7th church — Lycus Valley banking & eye-salve center near Hierapolis and Colossae.' }
            ]
        }
    ];

    // Built-in offline starter fallback (used immediately while full 1,200+ OpenBible.info dataset downloads/caches)
    const STARTER_PLACES = [
        { id: 'jerusalem', name: 'Jerusalem', modern: 'Jerusalem', lat: 31.7781, lon: 35.2354, conf: 'High', wiki: 'Old City of Jerusalem', books: [6, 10, 11, 14, 15, 16, 19, 23, 24, 26, 40, 41, 42, 43, 44, 45, 48, 58, 66], verses: ['2Sam.5.6', 'Ps.122.3', 'Matt.21.1', 'Luke.19.41', 'Acts.1.8', 'Rev.21.2'] },
        { id: 'bethlehem', name: 'Bethlehem', modern: 'Bethlehem', lat: 31.7043, lon: 35.2076, conf: 'High', wiki: 'Bethlehem', books: [1, 8, 9, 33, 40, 42, 43], verses: ['Gen.35.19', 'Ruth.1.1', '1Sam.16.1', 'Mic.5.2', 'Matt.2.1', 'Luke.2.4'] },
        { id: 'nazareth', name: 'Nazareth', modern: 'Nazareth', lat: 32.7019, lon: 35.2978, conf: 'High', wiki: 'Nazareth', books: [40, 41, 42, 43, 44], verses: ['Matt.2.23', 'Luke.1.26', 'Luke.4.16', 'John.1.45'] },
        { id: 'capernaum', name: 'Capernaum', modern: 'Kfar Nahum', lat: 32.8803, lon: 35.5753, conf: 'High', wiki: 'Capernaum', books: [40, 41, 42, 43], verses: ['Matt.4.13', 'Mark.1.21', 'Luke.4.31', 'John.6.59'] },
        { id: 'sea_of_galilee', name: 'Sea of Galilee', modern: 'Lake Kinneret', lat: 32.8231, lon: 35.5831, conf: 'High', wiki: 'Sea of Galilee', books: [4, 6, 40, 41, 42, 43], verses: ['Matt.4.18', 'Mark.4.35', 'Luke.5.1', 'John.6.1', 'John.21.1'] },
        { id: 'jordan_river', name: 'Jordan River', modern: 'Jordan River', lat: 32.1500, lon: 35.5500, conf: 'High', wiki: 'Jordan River', books: [1, 4, 5, 6, 12, 40, 41, 42, 43], verses: ['Josh.3.17', '2Kgs.5.10', 'Matt.3.6', 'Mark.1.9'] },
        { id: 'jericho', name: 'Jericho', modern: 'Tell es-Sultan (Jericho)', lat: 31.8711, lon: 35.4444, conf: 'High', wiki: 'Tell es-Sultan', books: [4, 5, 6, 11, 12, 40, 41, 42, 58], verses: ['Josh.6.1', 'Luke.10.30', 'Luke.19.1', 'Heb.11.30'] },
        { id: 'ephesus', name: 'Ephesus', modern: 'Efes (Selçuk, Turkey)', lat: 37.9411, lon: 27.3419, conf: 'High', wiki: 'Ephesus', books: [44, 46, 49, 54, 55, 66], verses: ['Acts.19.1', 'Eph.1.1', '1Tim.1.3', 'Rev.2.1'] },
        { id: 'corinth', name: 'Corinth', modern: 'Ancient Corinth, Greece', lat: 37.9058, lon: 22.8800, conf: 'High', wiki: 'Ancient Corinth', books: [44, 46, 47, 55], verses: ['Acts.18.1', '1Cor.1.2', '2Cor.1.1'] },
        { id: 'rome', name: 'Rome', modern: 'Rome, Italy', lat: 41.8902, lon: 12.4922, conf: 'High', wiki: 'Roman Forum', books: [44, 45, 55], verses: ['Acts.28.16', 'Rom.1.7', '2Tim.1.17'] },
        { id: 'sinai', name: 'Mount Sinai', modern: 'Jebel Musa (Traditional)', lat: 28.5392, lon: 33.9750, conf: 'Medium', wiki: 'Mount Sinai', books: [2, 3, 4, 5, 7, 16, 19, 44, 48], verses: ['Exod.19.18', 'Exod.20.1', 'Gal.4.25'] },
        { id: 'ur', name: 'Ur of the Chaldeans', modern: 'Tell el-Muqayyar, Iraq', lat: 30.9625, lon: 46.1031, conf: 'High', wiki: 'Ziggurat of Ur', books: [1, 16], verses: ['Gen.11.28', 'Gen.11.31', 'Gen.15.7', 'Neh.9.7'] },
        { id: 'babylon', name: 'Babylon', modern: 'Hillah, Iraq', lat: 32.5364, lon: 44.4208, conf: 'High', wiki: 'Babylon', books: [1, 12, 14, 15, 19, 23, 24, 26, 27, 40, 60, 66], verses: ['Gen.11.9', 'Ps.137.1', 'Dan.1.1', '1Pet.5.13', 'Rev.18.2'] },
        { id: 'damascus', name: 'Damascus', modern: 'Damascus, Syria', lat: 33.5138, lon: 36.2765, conf: 'High', wiki: 'Old City of Damascus', books: [1, 10, 11, 12, 23, 24, 30, 44, 47, 48], verses: ['Gen.14.15', 'Acts.9.2', '2Cor.11.32', 'Gal.1.17'] },
        { id: 'antioch_syria', name: 'Antioch (Syria)', modern: 'Antakya, Turkey', lat: 36.2021, lon: 36.1606, conf: 'High', wiki: 'Antioch', books: [44, 48], verses: ['Acts.11.26', 'Acts.13.1', 'Gal.2.11'] },
        { id: 'philippi', name: 'Philippi', modern: 'Filippoi, Greece', lat: 41.0128, lon: 24.2867, conf: 'High', wiki: 'Philippi', books: [44, 50, 52], verses: ['Acts.16.12', 'Phil.1.1', '1Thess.2.2'] },
        { id: 'athens', name: 'Athens', modern: 'Athens, Greece', lat: 37.9722, lon: 23.7233, conf: 'High', wiki: 'Areopagus', books: [44, 52], verses: ['Acts.17.16', 'Acts.17.22', '1Thess.3.1'] },
        { id: 'patmos', name: 'Patmos', modern: 'Patmos Island, Greece', lat: 37.3106, lon: 26.5472, conf: 'High', wiki: 'Patmos', books: [66], verses: ['Rev.1.9'] }
    ];

    const state = {
        leafletReady: false,
        map: null,
        tileLayers: {},
        activeBasemap: 'physical',
        markersLayer: null,
        routeLayer: null,
        awmcRoadsLayer: null,
        awmcRoadsOn: false,
        datasetLoaded: false,
        datasetLoading: false,
        places: [],          // Normalized array of ancient place records
        byChapter: new Map(), // "bookNum_chapNum" -> Array<place>
        byBook: new Map(),    // bookNum -> Array<place>
        imagesById: new Map(), // image_id -> { file, credit, credit_url, license, description }
        photoCache: new Map(), // key -> { url, artist, license, sourceUrl, desc }
        scope: 'chapter',     // 'chapter' | 'book' | 'all' | 'routes'
        currentBookNum: 1,
        currentChapter: 1,
        selectedPlace: null,
        activeRouteId: null,
        searchQuery: ''
    };

    // -------------------------------------------------------------------------
    // 1. INDEXEDDB CACHE FOR OPENBIBLE.INFO GEOCODING INDEX
    // -------------------------------------------------------------------------
    function openMapsDb() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(MAPS_CACHE_DB, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('store')) db.createObjectStore('store');
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = (e) => reject(e.target.error);
        });
    }

    async function idbGet(key) {
        try {
            const db = await openMapsDb();
            return await new Promise((resolve) => {
                const tx = db.transaction('store', 'readonly');
                const req = tx.objectStore('store').get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
        } catch (e) { return null; }
    }

    async function idbSet(key, val) {
        try {
            const db = await openMapsDb();
            const tx = db.transaction('store', 'readwrite');
            tx.objectStore('store').put(val, key);
        } catch (e) {}
    }

    // -------------------------------------------------------------------------
    // 2. LAZY-LOAD LEAFLET + OPENBIBLE.INFO GEOCODING DATA (CC BY 4.0)
    // -------------------------------------------------------------------------
    function loadLeafletAssets() {
        if (window.L && typeof window.L.map === 'function') {
            state.leafletReady = true;
            return Promise.resolve(true);
        }
        return new Promise((resolve, reject) => {
            if (!document.getElementById('lfLeafletCss')) {
                const link = document.createElement('link');
                link.id = 'lfLeafletCss';
                link.rel = 'stylesheet';
                link.href = LEAFLET_CSS;
                document.head.appendChild(link);
            }
            const existing = document.getElementById('lfLeafletJs');
            if (existing) {
                existing.addEventListener('load', () => { state.leafletReady = true; resolve(true); });
                return;
            }
            const sc = document.createElement('script');
            sc.id = 'lfLeafletJs';
            sc.src = LEAFLET_JS;
            sc.onload = () => { state.leafletReady = true; resolve(true); };
            sc.onerror = (err) => reject(err);
            document.head.appendChild(sc);
        });
    }

    function parseOsisVerseCode(raw) {
        const str = typeof raw === 'string' ? raw : (raw && (raw.osis || raw.usx || raw.id || ''));
        if (!str) return null;
        // Handles "Gen.12.1", "GEN 12:1", "1Sam.17.1"
        const m = String(str).trim().match(/^([1-3]?[A-Za-z]+)[\.\s]+(\d+)[\.\:](\d+)/);
        if (!m) return null;
        const bKey = m[1].toLowerCase();
        const bookNum = BOOK_CODE_TO_NUM[bKey];
        if (!bookNum) return null;
        const chapter = parseInt(m[2], 10);
        const verse = parseInt(m[3], 10);
        return { bookNum, chapter, verse, osis: `${BOOK_NAMES_66[bookNum]} ${chapter}:${verse}` };
    }

    function parseLonLat(val) {
        if (!val) return null;
        if (typeof val === 'string') {
            const parts = val.split(',').map((n) => parseFloat(n.trim()));
            if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
                return { lon: parts[0], lat: parts[1] };
            }
        } else if (Array.isArray(val) && val.length >= 2) {
            const lon = parseFloat(val[0]), lat = parseFloat(val[1]);
            if (Number.isFinite(lon) && Number.isFinite(lat)) return { lon, lat };
        } else if (typeof val === 'object' && val.lat !== undefined && (val.lon !== undefined || val.lng !== undefined)) {
            const lat = parseFloat(val.lat), lon = parseFloat(val.lon !== undefined ? val.lon : val.lng);
            if (Number.isFinite(lon) && Number.isFinite(lat)) return { lon, lat };
        }
        return null;
    }

    async function fetchTextWithFallback(filename) {
        const urls = [OPENBIBLE_BASE + filename, OPENBIBLE_RAW_BASE + filename];
        for (let i = 0; i < urls.length; i++) {
            try {
                const res = await fetch(urls[i]);
                if (res.ok) return await res.text();
            } catch (e) {}
        }
        return null;
    }

    function indexPlacesInMemory(placesList, imagesObj) {
        state.places = placesList;
        state.byChapter = new Map();
        state.byBook = new Map();
        state.imagesById = new Map();

        if (imagesObj && typeof imagesObj === 'object') {
            Object.keys(imagesObj).forEach((k) => state.imagesById.set(k, imagesObj[k]));
        }

        for (let i = 0; i < placesList.length; i++) {
            const p = placesList[i];
            if (Array.isArray(p.chapKeys)) {
                for (let c = 0; c < p.chapKeys.length; c++) {
                    const ck = p.chapKeys[c];
                    let arr = state.byChapter.get(ck);
                    if (!arr) { arr = []; state.byChapter.set(ck, arr); }
                    arr.push(p);
                }
            }
            if (Array.isArray(p.bookNums)) {
                for (let b = 0; b < p.bookNums.length; b++) {
                    const bn = p.bookNums[b];
                    let arr = state.byBook.get(bn);
                    if (!arr) { arr = []; state.byBook.set(bn, arr); }
                    arr.push(p);
                }
            }
        }
    }

    function normalizeStarterPlaces() {
        const out = STARTER_PLACES.map((sp) => {
            const chapSet = new Set();
            const bookSet = new Set(sp.books || []);
            const verseRefs = [];
            (sp.verses || []).forEach((v) => {
                const parsed = parseOsisVerseCode(v);
                if (parsed) {
                    chapSet.add(`${parsed.bookNum}_${parsed.chapter}`);
                    bookSet.add(parsed.bookNum);
                    verseRefs.push(parsed);
                }
            });
            return {
                id: sp.id,
                name: sp.name,
                modern: sp.modern,
                lat: sp.lat,
                lon: sp.lon,
                conf: sp.conf,
                wikiHint: sp.wiki,
                imageId: '',
                thumbFile: '',
                types: [],
                verseCount: verseRefs.length,
                verses: verseRefs,
                chapKeys: Array.from(chapSet),
                bookNums: Array.from(bookSet),
                source: 'OpenBible.info (CC BY 4.0)'
            };
        });
        indexPlacesInMemory(out, {});
    }

    async function ensureOpenBibleDatasetLoaded() {
        if (state.datasetLoaded) return true;
        if (state.datasetLoading) return false;
        state.datasetLoading = true;

        updateStatusChip('Loading OpenBible.info Atlas (1,200+ biblical sites)…');

        try {
            const cached = await idbGet('openbible_geo_index_v1');
            if (cached && Array.isArray(cached.places) && cached.places.length > 400) {
                indexPlacesInMemory(cached.places, cached.images || {});
                state.datasetLoaded = true;
                state.datasetLoading = false;
                updateStatusChip(`OpenBible.info Atlas Ready · ${cached.places.length.toLocaleString()} sites`);
                return true;
            }

            const [ancientTxt, modernTxt, imageTxt] = await Promise.all([
                fetchTextWithFallback('ancient.jsonl'),
                fetchTextWithFallback('modern.jsonl'),
                fetchTextWithFallback('image.jsonl')
            ]);

            if (!ancientTxt) {
                state.datasetLoading = false;
                updateStatusChip('Offline Starter Atlas Ready (18 key sites + 7 routes)');
                return false;
            }

            // 1. Parse image.jsonl -> lookup by id
            const imagesMap = {};
            if (imageTxt) {
                const lines = imageTxt.split(/\r?\n/);
                for (let i = 0; i < lines.length; i++) {
                    const ln = lines[i].trim();
                    if (!ln) continue;
                    try {
                        const obj = JSON.parse(ln);
                        if (obj && obj.id) {
                            imagesMap[obj.id] = {
                                file: obj.file || '',
                                credit: obj.credit || '',
                                credit_url: obj.credit_url || '',
                                license: obj.license || '',
                                description: (obj.descriptions && (obj.descriptions.en || Object.values(obj.descriptions)[0])) || ''
                            };
                        }
                    } catch (e) {}
                }
            }

            // 2. Parse modern.jsonl -> coords & names by id
            const modernById = new Map();
            if (modernTxt) {
                const lines = modernTxt.split(/\r?\n/);
                for (let i = 0; i < lines.length; i++) {
                    const ln = lines[i].trim();
                    if (!ln) continue;
                    try {
                        const obj = JSON.parse(ln);
                        if (obj && obj.id) {
                            const coords = parseLonLat(obj.lonlat);
                            const thumb = obj.media && obj.media.thumbnail ? obj.media.thumbnail : null;
                            modernById.set(obj.id, {
                                name: obj.friendly_id || obj.name || '',
                                lon: coords ? coords.lon : null,
                                lat: coords ? coords.lat : null,
                                imageId: thumb ? (thumb.image_id || '') : '',
                                thumbFile: thumb ? (thumb.file || '') : ''
                            });
                        }
                    } catch (e) {}
                }
            }

            // 3. Parse ancient.jsonl -> unified place records indexed by chapter & book
            const parsedPlaces = [];
            const aLines = ancientTxt.split(/\r?\n/);
            for (let i = 0; i < aLines.length; i++) {
                const ln = aLines[i].trim();
                if (!ln) continue;
                let obj;
                try { obj = JSON.parse(ln); } catch (e) { continue; }
                if (!obj || !obj.id) continue;

                // Pick the highest-confidence resolution with valid lonlat
                let bestLon = null, bestLat = null, bestModern = '', bestScore = -1;
                let bestThumb = (obj.media && obj.media.thumbnail) || null;

                const idsArr = Array.isArray(obj.identifications) ? obj.identifications : [];
                for (let j = 0; j < idsArr.length; j++) {
                    const ident = idsArr[j];
                    const score = (ident.score && typeof ident.score.time_total === 'number')
                        ? ident.score.time_total
                        : (typeof ident.score === 'number' ? ident.score : (100 - j));
                    const resArr = Array.isArray(ident.resolutions) ? ident.resolutions : [];
                    for (let r = 0; r < resArr.length; r++) {
                        const res = resArr[r];
                        let coords = parseLonLat(res.lonlat);
                        let modRec = null;
                        if (res.land_or_water_id && modernById.has(res.land_or_water_id)) {
                            modRec = modernById.get(res.land_or_water_id);
                        } else if (ident.id && modernById.has(ident.id)) {
                            modRec = modernById.get(ident.id);
                        }
                        if (!coords && modRec && modRec.lat !== null) {
                            coords = { lat: modRec.lat, lon: modRec.lon };
                        }
                        if (coords && score > bestScore) {
                            bestScore = score;
                            bestLon = coords.lon;
                            bestLat = coords.lat;
                            bestModern = (modRec && modRec.name) || res.name || ident.id || '';
                            if (!bestThumb) {
                                bestThumb = (ident.media && ident.media.thumbnail) || (res.media && res.media.thumbnail) || (modRec && modRec.imageId ? { image_id: modRec.imageId, file: modRec.thumbFile } : null);
                            }
                        }
                    }
                }

                // Fallback: direct top-level lonlat if present
                if (bestLat === null && obj.lonlat) {
                    const c = parseLonLat(obj.lonlat);
                    if (c) { bestLat = c.lat; bestLon = c.lon; }
                }
                if (bestLat === null || bestLon === null) continue;

                const chapSet = new Set();
                const bookSet = new Set();
                const versesClean = [];
                const rawVerses = Array.isArray(obj.verses) ? obj.verses : [];
                for (let v = 0; v < rawVerses.length; v++) {
                    const pv = parseOsisVerseCode(rawVerses[v]);
                    if (pv) {
                        chapSet.add(`${pv.bookNum}_${pv.chapter}`);
                        bookSet.add(pv.bookNum);
                        if (versesClean.length < 40) versesClean.push(pv);
                    }
                }

                const confLabel = bestScore >= 300 ? 'High' : (bestScore >= 100 ? 'Medium' : 'Low');
                const cleanName = String(obj.friendly_id || obj.name || obj.id).replace(/\s+\d+$/, '').trim();

                parsedPlaces.push({
                    id: obj.id,
                    name: cleanName,
                    friendlyId: obj.friendly_id || cleanName,
                    modern: bestModern && !/^m[0-9a-f]{5,}$/i.test(bestModern) ? bestModern : cleanName,
                    lat: Math.round(bestLat * 10000) / 10000,
                    lon: Math.round(bestLon * 10000) / 10000,
                    conf: confLabel,
                    types: Array.isArray(obj.types) ? obj.types.slice(0, 3) : [],
                    imageId: bestThumb ? (bestThumb.image_id || '') : '',
                    thumbFile: bestThumb ? (bestThumb.file || '') : '',
                    verseCount: rawVerses.length || versesClean.length,
                    verses: versesClean,
                    chapKeys: Array.from(chapSet),
                    bookNums: Array.from(bookSet),
                    source: 'OpenBible.info (CC BY 4.0)'
                });
            }

            if (parsedPlaces.length > 400) {
                indexPlacesInMemory(parsedPlaces, imagesMap);
                state.datasetLoaded = true;
                await idbSet('openbible_geo_index_v1', { places: parsedPlaces, images: imagesMap, savedAt: Date.now() });
                updateStatusChip(`OpenBible.info Atlas · ${parsedPlaces.length.toLocaleString()} sites`);
            } else {
                updateStatusChip('Starter Atlas Ready (18 key sites + 7 routes)');
            }
        } catch (err) {
            console.warn('[LexFlow Maps] Fallback to starter atlas:', err);
            updateStatusChip('Starter Atlas Ready');
        } finally {
            state.datasetLoading = false;
        }
        return state.datasetLoaded;
    }

    // -------------------------------------------------------------------------
    // 3. LIVE SITE PHOTO LOADER WITH FULL PER-PHOTO CC ATTRIBUTION
    // -------------------------------------------------------------------------
    function stripHtml(html) {
        return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }

    async function fetchWikimediaFileInfo(fileTitle) {
        if (!fileTitle) return null;
        try {
            const normalized = fileTitle.startsWith('File:') ? fileTitle : ('File:' + fileTitle);
            const url = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(normalized)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=640&format=json&origin=*`;
            const res = await fetch(url);
            if (!res.ok) return null;
            const data = await res.json();
            const pages = data && data.query && data.query.pages;
            if (!pages) return null;
            const page = Object.values(pages)[0];
            const info = page && page.imageinfo && page.imageinfo[0];
            if (!info) return null;
            const meta = info.extmetadata || {};
            return {
                url: info.thumburl || info.url || '',
                sourceUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(normalized)}`,
                artist: stripHtml((meta.Artist && meta.Artist.value) || (meta.Credit && meta.Credit.value) || 'Wikimedia Commons Contributor'),
                license: stripHtml((meta.LicenseShortName && meta.LicenseShortName.value) || 'Creative Commons'),
                desc: stripHtml((meta.ImageDescription && meta.ImageDescription.value) || '').slice(0, 180)
            };
        } catch (e) { return null; }
    }

    async function searchWikimediaSitePhoto(queryName) {
        if (!queryName) return null;
        try {
            const q = `${queryName} filetype:bitmap`;
            const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q)}&gsrlimit=4&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=640&format=json&origin=*`;
            const res = await fetch(url);
            if (!res.ok) return null;
            const data = await res.json();
            const pages = data && data.query && data.query.pages;
            if (!pages) return null;
            const list = Object.values(pages);
            for (let i = 0; i < list.length; i++) {
                const info = list[i] && list[i].imageinfo && list[i].imageinfo[0];
                if (!info || !info.thumburl) continue;
                const title = String(list[i].title || '');
                if (/\.svg$|\.pdf$|flag|coat_of_arms|map/i.test(title)) continue;
                const meta = info.extmetadata || {};
                return {
                    url: info.thumburl || info.url,
                    sourceUrl: info.descriptionurl || '',
                    artist: stripHtml((meta.Artist && meta.Artist.value) || 'Wikimedia Commons Contributor'),
                    license: stripHtml((meta.LicenseShortName && meta.LicenseShortName.value) || 'Creative Commons'),
                    desc: stripHtml((meta.ImageDescription && meta.ImageDescription.value) || '').slice(0, 180)
                };
            }
        } catch (e) {}
        return null;
    }

    async function resolvePhotoForPlace(place) {
        if (!place) return null;
        const cacheKey = place.id || place.name;
        if (state.photoCache.has(cacheKey)) return state.photoCache.get(cacheKey);

        let result = null;
        const imgMeta = place.imageId ? state.imagesById.get(place.imageId) : null;

        // 1. If OpenBible.info image.jsonl points to a Wikimedia Commons file, fetch its crisp 640px photo + live CC metadata!
        if (imgMeta && imgMeta.credit_url && /commons\.wikimedia\.org\/wiki\/(File:[^#?]+)/i.test(imgMeta.credit_url)) {
            const match = imgMeta.credit_url.match(/commons\.wikimedia\.org\/wiki\/(File:[^#?]+)/i);
            if (match && match[1]) {
                const decodedTitle = decodeURIComponent(match[1]);
                const wm = await fetchWikimediaFileInfo(decodedTitle);
                if (wm && wm.url) {
                    result = {
                        url: wm.url,
                        sourceUrl: imgMeta.credit_url || wm.sourceUrl,
                        artist: imgMeta.credit || wm.artist,
                        license: imgMeta.license || wm.license,
                        desc: imgMeta.description || wm.desc,
                        indexedBy: 'OpenBible.info image.jsonl + Wikimedia Commons'
                    };
                }
            }
        }

        // 2. Fallback: Search Wikimedia Commons directly for the archaeological/historical site
        if (!result) {
            const searchTerm = place.wikiHint || (place.modern && place.modern !== place.name ? `${place.name} ${place.modern}` : `${place.name} archaeological OR Israel OR Bible`);
            const wm = await searchWikimediaSitePhoto(searchTerm);
            if (wm && wm.url) {
                result = Object.assign({}, wm, { indexedBy: 'Wikimedia Commons' });
            }
        }

        state.photoCache.set(cacheKey, result);
        return result;
    }

    // -------------------------------------------------------------------------
    // 4. MODAL UI, STYLES & LEAFLET INTERACTIVE MAP
    // -------------------------------------------------------------------------
    function ensureMapsStyles() {
        if (document.getElementById('lfBibleMapsStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfBibleMapsStyles';
        st.textContent = `
            #lfBibleMapsOverlay {
                position: fixed;
                inset: 0;
                z-index: 2147483578;
                background: rgba(15, 23, 42, 0.62);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 12px;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            }
            #lfBibleMapsOverlay.open { display: flex; }
            #lfBibleMapsDialog {
                width: min(1320px, 97vw);
                height: min(860px, 93dvh);
                border-radius: 20px;
                background: #ffffff;
                color: #0f172a;
                border: 2px solid rgba(14, 165, 233, 0.45);
                box-shadow: 0 24px 64px rgba(15, 23, 42, 0.38);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            html.dark #lfBibleMapsDialog {
                background: #111827;
                color: #f3f4f6;
                border-color: rgba(56, 189, 248, 0.4);
            }
            .lf-maps-header {
                padding: 11px 16px;
                background: linear-gradient(135deg, rgba(240, 249, 255, 0.96), rgba(238, 242, 255, 0.94));
                border-bottom: 1px solid rgba(148, 163, 184, 0.25);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-shrink: 0;
            }
            html.dark .lf-maps-header {
                background: linear-gradient(135deg, #0f172a, #1e1b4b);
                border-bottom-color: #334155;
            }
            .lf-maps-controls {
                padding: 8px 16px;
                border-bottom: 1px solid rgba(148, 163, 184, 0.2);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
                background: #f8fafc;
                flex-shrink: 0;
            }
            html.dark .lf-maps-controls {
                background: #18181b;
                border-bottom-color: #27272a;
            }
            .lf-maps-tab {
                padding: 5px 11px;
                border-radius: 999px;
                font-size: 11.5px;
                font-weight: 700;
                border: 1px solid rgba(148, 163, 184, 0.35);
                background: #ffffff;
                color: #334155;
                cursor: pointer;
                white-space: nowrap;
            }
            html.dark .lf-maps-tab {
                background: #27272a;
                color: #cbd5e1;
                border-color: #3f3f46;
            }
            .lf-maps-tab.active {
                background: #0284c7;
                color: #ffffff;
                border-color: #0284c7;
            }
            .lf-maps-body {
                flex: 1 1 0%;
                min-height: 0;
                display: grid;
                grid-template-columns: minmax(0, 1.45fr) minmax(290px, 380px);
                overflow: hidden;
            }
            @media (max-width: 860px) {
                .lf-maps-body {
                    grid-template-columns: 1fr;
                    grid-template-rows: 48% 52%;
                }
            }
            #lfBibleMapCanvasWrap {
                position: relative;
                width: 100%;
                height: 100%;
                min-height: 220px;
                background: #dbeafe;
            }
            #lfBibleMapCanvas {
                width: 100%;
                height: 100%;
                z-index: 1;
            }
            .lf-maps-basemap-bar {
                position: absolute;
                top: 10px;
                right: 10px;
                z-index: 420;
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
                padding: 4px;
                border-radius: 12px;
                background: rgba(255, 255, 255, 0.94);
                border: 1px solid rgba(148, 163, 184, 0.4);
                box-shadow: 0 4px 14px rgba(15, 23, 42, 0.16);
            }
            html.dark .lf-maps-basemap-bar {
                background: rgba(24, 24, 27, 0.94);
                border-color: #3f3f46;
            }
            .lf-bm-btn {
                padding: 4px 8px;
                border-radius: 8px;
                font-size: 11px;
                font-weight: 700;
                border: none;
                background: transparent;
                color: #334155;
                cursor: pointer;
            }
            html.dark .lf-bm-btn { color: #cbd5e1; }
            .lf-bm-btn.active {
                background: #0284c7;
                color: #ffffff;
            }
            .lf-maps-side {
                border-left: 1px solid rgba(148, 163, 184, 0.25);
                display: flex;
                flex-direction: column;
                min-height: 0;
                overflow: hidden;
                background: #ffffff;
            }
            html.dark .lf-maps-side {
                background: #111827;
                border-left-color: #27272a;
            }
            @media (max-width: 860px) {
                .lf-maps-side {
                    border-left: none;
                    border-top: 1px solid rgba(148, 163, 184, 0.25);
                }
            }
            #lfMapsPlaceDetail {
                padding: 12px 14px;
                border-bottom: 1px solid rgba(148, 163, 184, 0.25);
                background: rgba(240, 249, 255, 0.55);
                overflow-y: auto;
                max-height: 54%;
                flex-shrink: 0;
            }
            html.dark #lfMapsPlaceDetail {
                background: rgba(30, 41, 59, 0.55);
                border-bottom-color: #334155;
            }
            #lfMapsPlacesList {
                flex: 1 1 0%;
                min-height: 0;
                overflow-y: auto;
                padding: 8px 10px;
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .lf-place-card {
                padding: 8px 10px;
                border-radius: 12px;
                border: 1px solid rgba(148, 163, 184, 0.28);
                background: #f8fafc;
                cursor: pointer;
                transition: border-color 0.12s, background-color 0.12s;
            }
            html.dark .lf-place-card {
                background: #1f2937;
                border-color: #374151;
            }
            .lf-place-card:hover, .lf-place-card.selected {
                border-color: #0284c7;
                background: rgba(224, 242, 254, 0.72);
            }
            html.dark .lf-place-card:hover, html.dark .lf-place-card.selected {
                border-color: #38bdf8;
                background: rgba(12, 74, 110, 0.52);
            }
            .lf-maps-photo-box {
                margin-top: 8px;
                border-radius: 12px;
                overflow: hidden;
                border: 1px solid rgba(148, 163, 184, 0.3);
                background: #f1f5f9;
            }
            html.dark .lf-maps-photo-box {
                background: #18181b;
                border-color: #3f3f46;
            }
            .lf-maps-photo-box img {
                width: 100%;
                max-height: 175px;
                object-fit: cover;
                display: block;
            }
            .lf-maps-photo-credit {
                padding: 6px 8px;
                font-size: 10px;
                line-height: 1.4;
                color: #475569;
                background: rgba(248, 250, 252, 0.95);
            }
            html.dark .lf-maps-photo-credit {
                color: #94a3b8;
                background: #18181b;
            }
            .lf-maps-footer {
                padding: 7px 14px;
                font-size: 10.5px;
                color: #475569;
                background: #f8fafc;
                border-top: 1px solid rgba(148, 163, 184, 0.25);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                flex-shrink: 0;
            }
            html.dark .lf-maps-footer {
                background: #18181b;
                color: #94a3b8;
                border-top-color: #27272a;
            }
            .lf-verse-jump-chip {
                display: inline-flex;
                align-items: center;
                padding: 2px 7px;
                border-radius: 999px;
                font-size: 10.5px;
                font-weight: 700;
                background: #e0e7ff;
                color: #3730a3;
                border: 1px solid #c7d2fe;
                cursor: pointer;
                margin: 2px 3px 2px 0;
            }
            html.dark .lf-verse-jump-chip {
                background: #312e81;
                color: #c7d2fe;
                border-color: #4338ca;
            }
            /* Subtle Chapter Heading Map Pill inside .lex-chapter-banner */
            .lf-chapter-map-wrap {
                display: inline-flex;
                align-items: center;
                flex-wrap: wrap;
                gap: 6px;
                margin-left: 10px;
                vertical-align: middle;
                user-select: none;
            }
            .lf-chapter-map-pill,
            .lf-chapter-route-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 2px 9px;
                border-radius: 999px;
                font-family: 'Inter', sans-serif;
                font-size: 11px;
                font-weight: 700;
                line-height: 1.45;
                letter-spacing: 0;
                cursor: pointer;
                transition: transform 0.12s ease, background-color 0.14s ease, box-shadow 0.14s ease;
                white-space: nowrap;
            }
            .lf-chapter-map-pill {
                background: linear-gradient(135deg, rgba(14, 165, 233, 0.14), rgba(79, 70, 229, 0.12));
                color: #0369a1;
                border: 1px solid rgba(14, 165, 233, 0.45);
            }
            .lf-chapter-map-pill:hover {
                background: #0284c7;
                color: #ffffff;
                border-color: #0284c7;
                transform: translateY(-1px);
                box-shadow: 0 3px 10px rgba(2, 132, 199, 0.28);
            }
            html.dark .lf-chapter-map-pill {
                background: rgba(14, 165, 233, 0.18);
                color: #7dd3fc;
                border-color: rgba(56, 189, 248, 0.45);
            }
            html.dark .lf-chapter-map-pill:hover {
                background: #0284c7;
                color: #ffffff;
                border-color: #38bdf8;
            }
            .lf-chapter-route-pill {
                background: rgba(245, 158, 11, 0.14);
                color: #b45309;
                border: 1px solid rgba(245, 158, 11, 0.48);
            }
            .lf-chapter-route-pill:hover {
                background: #d97706;
                color: #ffffff;
                border-color: #d97706;
                transform: translateY(-1px);
                box-shadow: 0 3px 10px rgba(217, 119, 6, 0.28);
            }
            html.dark .lf-chapter-route-pill {
                background: rgba(245, 158, 11, 0.20);
                color: #fde68a;
                border-color: rgba(251, 191, 36, 0.48);
            }
            html.dark .lf-chapter-route-pill:hover {
                background: #d97706;
                color: #ffffff;
                border-color: #fbbf24;
            }
            @media print {
                .lf-chapter-map-wrap { display: none !important; }
            }
        `;
        document.head.appendChild(st);
    }

    function updateStatusChip(msg) {
        const el = document.getElementById('lfMapsStatusChip');
        if (el) el.textContent = msg;
    }

    function escapeHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function ensureMapsModalDom() {
        let ov = document.getElementById('lfBibleMapsOverlay');
        if (ov) return ov;
        ensureMapsStyles();

        ov = document.createElement('div');
        ov.id = 'lfBibleMapsOverlay';
        ov.innerHTML = `
            <div id="lfBibleMapsDialog" role="dialog" aria-modal="true" aria-label="Bible Maps, Routes and Site Photos">
                <div class="lf-maps-header">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <div style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#0284c7,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;">
                            <i class="fa-solid fa-map-location-dot"></i>
                        </div>
                        <div>
                            <div style="font-size:14.5px;font-weight:800;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <span>Bible Maps, Routes &amp; Site Photos</span>
                                <span id="lfMapsPassageBadge" style="padding:2px 9px;border-radius:999px;font-size:11px;font-weight:700;background:#e0f2fe;color:#0369a1;">Genesis 1</span>
                            </div>
                            <div id="lfMapsStatusChip" style="font-size:11px;opacity:0.75;">Open-Licensed Biblical Atlas</div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <button type="button" id="lfMapsSyncBtn" class="lf-maps-tab" title="Sync map to your currently visible passage in LexFlow">
                            <i class="fa-solid fa-crosshairs" style="margin-right:4px;color:#0284c7;"></i>Sync Passage
                        </button>
                        <button type="button" id="lfMapsCloseBtn" style="border:none;background:transparent;font-size:19px;font-weight:800;cursor:pointer;color:inherit;padding:2px 8px;" title="Close Bible Maps (Esc)">✕</button>
                    </div>
                </div>

                <div class="lf-maps-controls">
                    <button type="button" class="lf-maps-tab active" data-maps-scope="chapter">This Chapter</button>
                    <button type="button" class="lf-maps-tab" data-maps-scope="book">Whole Book</button>
                    <button type="button" class="lf-maps-tab" data-maps-scope="routes">Journeys &amp; Routes</button>
                    <button type="button" class="lf-maps-tab" data-maps-scope="all">All 1,200+ Sites</button>
                    <input type="search" id="lfMapsSearchInput" placeholder="Search place (e.g. Jerusalem, Capernaum, Ephesus, Sinai)…"
                           style="flex:1 1 180px;min-width:150px;padding:5px 11px;border-radius:999px;border:1px solid rgba(148,163,184,0.45);font-size:12px;outline:none;background:#fff;color:#0f172a;">
                </div>

                <div class="lf-maps-body">
                    <div id="lfBibleMapCanvasWrap">
                        <div id="lfBibleMapCanvas"></div>
                        <div class="lf-maps-basemap-bar">
                            <button type="button" class="lf-bm-btn active" data-bm="physical" title="Natural relief terrain with NO modern borders">Ancient Terrain</button>
                            <button type="button" class="lf-bm-btn" data-bm="satellite" title="Aerial satellite imagery">Satellite</button>
                            <button type="button" class="lf-bm-btn" data-bm="modern" title="Modern OpenStreetMap reference">Modern</button>
                            <button type="button" class="lf-bm-btn" id="lfAwmcRoadsBtn" title="Overlay Ancient World Mapping Center (AWMC) Roman roads (ODbL 1.0)">Ancient Roads</button>
                        </div>
                    </div>

                    <div class="lf-maps-side">
                        <div id="lfMapsPlaceDetail">
                            <div style="font-size:12px;opacity:0.75;">Select any pin on the map or place below to view scholarly confidence, site photography with Creative Commons credit, and linked verses.</div>
                        </div>
                        <div id="lfMapsPlacesList"></div>
                    </div>
                </div>

                <div class="lf-maps-footer">
                    <div>
                        <strong>Credits:</strong>
                        <a href="https://github.com/openbibleinfo/Bible-Geocoding-Data" target="_blank" rel="noopener noreferrer" style="color:#0284c7;text-decoration:underline;font-weight:600;">OpenBible.info</a> (CC BY 4.0) &bull;
                        <a href="https://github.com/ubsicap/ubs-open-license" target="_blank" rel="noopener noreferrer" style="color:#0284c7;text-decoration:underline;font-weight:600;">UBS Project MARBLE / Dr. L. Ritmeyer</a> (CC BY-SA 4.0) &bull;
                        <a href="https://github.com/AWMC/geodata" target="_blank" rel="noopener noreferrer" style="color:#0284c7;text-decoration:underline;font-weight:600;">AWMC</a> (ODbL 1.0) &bull;
                        <a href="https://commons.wikimedia.org" target="_blank" rel="noopener noreferrer" style="color:#0284c7;text-decoration:underline;font-weight:600;">Wikimedia Commons</a> (per-photo CC)
                    </div>
                    <button type="button" id="lfMapsOpenKudosBtn" style="border:none;background:transparent;color:#e11d48;font-weight:700;font-size:11px;cursor:pointer;">
                        <i class="fa-solid fa-heart" style="margin-right:3px;"></i>Full Kudos &amp; Licenses ↗
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        // Close handlers
        ov.addEventListener('click', (e) => { if (e.target === ov) closeBibleMapsModal(); });
        ov.querySelector('#lfMapsCloseBtn').addEventListener('click', closeBibleMapsModal);
        ov.querySelector('#lfMapsOpenKudosBtn').addEventListener('click', () => {
            closeBibleMapsModal();
            if (typeof window.openKudosCreditsModal === 'function') window.openKudosCreditsModal();
        });
        ov.querySelector('#lfMapsSyncBtn').addEventListener('click', () => {
            syncCurrentPassageFromEditor();
            state.scope = 'chapter';
            state.activeRouteId = null;
            refreshScopeTabsUI();
            renderMapAndSidebar();
        });

        // Scope tab handlers
        ov.querySelectorAll('[data-maps-scope]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.scope = btn.getAttribute('data-maps-scope');
                if (state.scope !== 'routes') state.activeRouteId = null;
                refreshScopeTabsUI();
                renderMapAndSidebar();
            });
        });

        // Search input handler
        let searchTimer = 0;
        const searchInp = ov.querySelector('#lfMapsSearchInput');
        searchInp.addEventListener('input', () => {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => {
                state.searchQuery = (searchInp.value || '').trim().toLowerCase();
                if (state.searchQuery.length >= 2 && state.scope !== 'all') {
                    state.scope = 'all';
                    refreshScopeTabsUI();
                }
                renderMapAndSidebar();
            }, 180);
        });

        // Basemap switcher handlers
        ov.querySelectorAll('[data-bm]').forEach((btn) => {
            btn.addEventListener('click', () => {
                switchBasemap(btn.getAttribute('data-bm'));
            });
        });

        // AWMC Ancient Roads toggle
        ov.querySelector('#lfAwmcRoadsBtn').addEventListener('click', toggleAwmcAncientRoads);

        // Esc key support
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.classList.contains('open')) closeBibleMapsModal();
        });

        return ov;
    }

    function refreshScopeTabsUI() {
        const ov = document.getElementById('lfBibleMapsOverlay');
        if (!ov) return;
        ov.querySelectorAll('[data-maps-scope]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-maps-scope') === state.scope);
        });
    }

    function initLeafletMapIfNeeded() {
        if (state.map || !window.L) return;
        const container = document.getElementById('lfBibleMapCanvas');
        if (!container) return;

        state.map = window.L.map(container, {
            center: [31.78, 35.23],
            zoom: 7,
            zoomControl: true,
            attributionControl: true
        });

        state.tileLayers = {
            physical: window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}', {
                maxZoom: 8,
                attribution: 'Esri World Physical · OpenBible.info (CC BY 4.0)'
            }),
            satellite: window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                maxZoom: 17,
                attribution: 'Esri World Imagery · OpenBible.info (CC BY 4.0)'
            }),
            modern: window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 18,
                attribution: '&copy; OpenStreetMap contributors (ODbL) · OpenBible.info (CC BY 4.0)'
            })
        };

        state.tileLayers.physical.addTo(state.map);
        state.markersLayer = window.L.layerGroup().addTo(state.map);
        state.routeLayer = window.L.layerGroup().addTo(state.map);
    }

    function switchBasemap(key) {
        if (!state.map || !state.tileLayers[key]) return;
        Object.keys(state.tileLayers).forEach((k) => {
            if (state.map.hasLayer(state.tileLayers[k])) state.map.removeLayer(state.tileLayers[k]);
        });
        state.tileLayers[key].addTo(state.map);
        state.activeBasemap = key;
        const ov = document.getElementById('lfBibleMapsOverlay');
        if (ov) {
            ov.querySelectorAll('[data-bm]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-bm') === key));
        }
    }

    function filterGeoJsonToBiblicalWorld(geo) {
        if (!geo || !Array.isArray(geo.features)) return geo;
        const inBox = (pt) => Array.isArray(pt) && pt.length >= 2 && pt[0] >= 8 && pt[0] <= 54 && pt[1] >= 24 && pt[1] <= 46;
        const keep = [];
        for (let i = 0; i < geo.features.length; i++) {
            const f = geo.features[i];
            const g = f && f.geometry;
            if (!g || !g.coordinates) continue;
            let hit = false;
            if (g.type === 'LineString') {
                for (let j = 0; j < g.coordinates.length; j += Math.max(1, Math.floor(g.coordinates.length / 4))) {
                    if (inBox(g.coordinates[j])) { hit = true; break; }
                }
            } else if (g.type === 'MultiLineString') {
                for (let k = 0; k < g.coordinates.length && !hit; k++) {
                    const seg = g.coordinates[k];
                    if (Array.isArray(seg) && seg.length && (inBox(seg[0]) || inBox(seg[seg.length - 1]))) hit = true;
                }
            }
            if (hit) keep.push(f);
        }
        return { type: 'FeatureCollection', features: keep };
    }

    async function toggleAwmcAncientRoads() {
        if (!state.map || !window.L) return;
        const btn = document.getElementById('lfAwmcRoadsBtn');
        state.awmcRoadsOn = !state.awmcRoadsOn;
        if (btn) btn.classList.toggle('active', state.awmcRoadsOn);

        if (!state.awmcRoadsOn) {
            if (state.awmcRoadsLayer && state.map.hasLayer(state.awmcRoadsLayer)) {
                state.map.removeLayer(state.awmcRoadsLayer);
            }
            updateStatusChip(`OpenBible.info Atlas · ${state.places.length.toLocaleString()} sites`);
            return;
        }

        if (state.awmcRoadsLayer) {
            state.awmcRoadsLayer.addTo(state.map);
            updateStatusChip(`AWMC Ancient Roads Active · ${state.places.length.toLocaleString()} sites`);
            return;
        }

        updateStatusChip('Loading AWMC Ancient Roman Roads (ODbL 1.0)…');
        let geo = null;
        try {
            const cachedRoads = await idbGet('awmc_biblical_roads_v1');
            if (cachedRoads && Array.isArray(cachedRoads.features) && cachedRoads.features.length > 50) {
                geo = cachedRoads;
            }
        } catch (e) {}

        if (!geo) {
            for (let i = 0; i < AWMC_ROADS_URLS.length; i++) {
                try {
                    const res = await fetch(AWMC_ROADS_URLS[i]);
                    if (!res.ok) continue;
                    const raw = await res.json();
                    if (raw && Array.isArray(raw.features) && raw.features.length > 0) {
                        geo = filterGeoJsonToBiblicalWorld(raw);
                        await idbSet('awmc_biblical_roads_v1', geo);
                        break;
                    }
                } catch (e) {}
            }
        }

        if (geo && Array.isArray(geo.features) && geo.features.length > 0) {
            state.awmcRoadsLayer = window.L.geoJSON(geo, {
                style: { color: '#b45309', weight: 1.7, opacity: 0.78, dashArray: '4,4' },
                interactive: false
            });
            if (state.awmcRoadsOn) state.awmcRoadsLayer.addTo(state.map);
            updateStatusChip(`AWMC Ancient Roads Active (${geo.features.length.toLocaleString()} segments · ODbL 1.0)`);
        } else {
            // Guaranteed built-in Biblical & Roman major highways fallback
            const group = window.L.layerGroup();
            FALLBACK_ANCIENT_ROADS.forEach((rd) => {
                const line = window.L.polyline(rd.coords, {
                    color: '#b45309',
                    weight: 2.5,
                    opacity: 0.85,
                    dashArray: '6,5'
                });
                line.bindTooltip(rd.name, { sticky: true });
                line.addTo(group);
            });
            state.awmcRoadsLayer = group;
            if (state.awmcRoadsOn) state.awmcRoadsLayer.addTo(state.map);
            updateStatusChip('Major Biblical & Roman Highways Active (Offline Fallback)');
        }
    }

    function syncCurrentPassageFromEditor() {
        let bNum = 1, chap = 1;
        try {
            const topBlk = typeof window.findTopVisibleVerseBlock === 'function' ? window.findTopVisibleVerseBlock() : null;
            if (topBlk && topBlk.dataset && topBlk.dataset.bookNum) {
                bNum = parseInt(topBlk.dataset.bookNum, 10) || 1;
                chap = parseInt(topBlk.dataset.chapterNum || '1', 10) || 1;
            }
        } catch (e) {}
        state.currentBookNum = bNum;
        state.currentChapter = chap;
        const badge = document.getElementById('lfMapsPassageBadge');
        if (badge) badge.textContent = `${BOOK_NAMES_66[bNum] || 'Genesis'} ${chap}`;
    }

    function jumpToVerseInLexFlow(bookNum, chapter, verse) {
        closeBibleMapsModal();
        if (typeof window.scrollToPassageInDocument === 'function') {
            window.scrollToPassageInDocument({
                bookNum: parseInt(bookNum, 10),
                chapter: parseInt(chapter, 10),
                startVerse: parseInt(verse || 1, 10),
                endVerse: parseInt(verse || 1, 10)
            }, true);
        }
    }

    async function selectPlaceOnMap(place, panToPin = true) {
        state.selectedPlace = place;
        const detail = document.getElementById('lfMapsPlaceDetail');
        const listEl = document.getElementById('lfMapsPlacesList');
        if (listEl) {
            listEl.querySelectorAll('.lf-place-card').forEach((c) => {
                c.classList.toggle('selected', c.dataset.placeId === String(place.id));
            });
        }
        if (panToPin && state.map && place.lat !== undefined && place.lon !== undefined) {
            const targetZoom = state.activeBasemap === 'physical' ? Math.min(8, Math.max(state.map.getZoom(), 7)) : Math.max(state.map.getZoom(), 10);
            state.map.setView([place.lat, place.lon], targetZoom, { animate: true });
        }

        if (!detail) return;
        const confBg = place.conf === 'High' ? '#dcfce7;color:#166534' : (place.conf === 'Medium' ? '#fef9c3;color:#854d0e' : '#fee2e2;color:#991b1b');
        const versesHtml = (place.verses || []).slice(0, 12).map((v) =>
            `<button type="button" class="lf-verse-jump-chip" data-jb="${v.bookNum}" data-jc="${v.chapter}" data-jv="${v.verse}">${escapeHtml(v.osis)}</button>`
        ).join('');

        detail.innerHTML = `
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                <div>
                    <div style="font-size:15px;font-weight:800;">${escapeHtml(place.name)}</div>
                    <div style="font-size:11px;opacity:0.75;">
                        Modern site: <strong>${escapeHtml(place.modern || place.name)}</strong> &bull;
                        <span style="font-family:monospace;">${place.lat.toFixed(3)}°, ${place.lon.toFixed(3)}°</span>
                    </div>
                </div>
                <span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:${confBg};white-space:nowrap;">${escapeHtml(place.conf || 'Scholarly')} conf.</span>
            </div>
            ${place.routeNote ? `<div style="margin-top:6px;font-size:11.5px;line-height:1.45;">${escapeHtml(place.routeNote)}</div>` : ''}
            <div id="lfMapsPhotoSlot" style="margin-top:8px;font-size:11px;opacity:0.7;">
                <i class="fa-solid fa-spinner fa-spin" style="margin-right:4px;"></i>Loading site photo &amp; license credit…
            </div>
            ${versesHtml ? `<div style="margin-top:8px;"><div style="font-size:10.5px;font-weight:700;opacity:0.75;margin-bottom:3px;">Mentioned in (${place.verseCount || place.verses.length} verses · tap to jump):</div><div>${versesHtml}</div></div>` : ''}
            <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" id="lfMapsAddNoteBtn" class="lf-maps-tab" style="font-size:11px;padding:4px 9px;">
                    <i class="fa-solid fa-note-sticky" style="margin-right:4px;color:#d97706;"></i>Add to Notes
                </button>
                <a href="https://www.openbible.info/geo/ancient/${encodeURIComponent(place.id || '')}" target="_blank" rel="noopener noreferrer" class="lf-maps-tab" style="font-size:11px;padding:4px 9px;text-decoration:none;">
                    OpenBible.info ↗
                </a>
            </div>
        `;

        detail.querySelectorAll('.lf-verse-jump-chip').forEach((btn) => {
            btn.addEventListener('click', () => {
                jumpToVerseInLexFlow(btn.dataset.jb, btn.dataset.jc, btn.dataset.jv);
            });
        });

        detail.querySelector('#lfMapsAddNoteBtn').addEventListener('click', () => {
            const noteText = `<p><strong>🗺 Biblical Place: ${escapeHtml(place.name)}</strong> (${escapeHtml(place.modern || place.name)}, ${place.lat.toFixed(3)}°, ${place.lon.toFixed(3)}° · Confidence: ${escapeHtml(place.conf || 'Scholarly')}). ${place.routeNote ? escapeHtml(place.routeNote) + ' ' : ''}<em>Source: OpenBible.info Bible Geocoding Data (CC BY 4.0).</em></p>`;
            const masterEd = document.getElementById('masterNoteEditor');
            if (masterEd) {
                masterEd.innerHTML += noteText;
                if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
                updateStatusChip(`Added "${place.name}" to Master Notes!`);
            }
        });

        // Resolve photo + exact CC credit asynchronously
        const photo = await resolvePhotoForPlace(place);
        const slot = document.getElementById('lfMapsPhotoSlot');
        if (!slot || state.selectedPlace !== place) return;
        if (photo && photo.url) {
            slot.innerHTML = `
                <div class="lf-maps-photo-box">
                    <img src="${escapeHtml(photo.url)}" alt="${escapeHtml(place.name)}" loading="lazy">
                    <div class="lf-maps-photo-credit">
                        ${photo.desc ? `<div style="margin-bottom:3px;font-weight:600;">${escapeHtml(photo.desc)}</div>` : ''}
                        <div>
                            <strong>Photo Credit:</strong> ${escapeHtml(photo.artist)} &bull;
                            <strong>License:</strong> ${escapeHtml(photo.license)}
                            ${photo.sourceUrl ? ` &bull; <a href="${escapeHtml(photo.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="color:#0284c7;text-decoration:underline;font-weight:700;">Source ↗</a>` : ''}
                        </div>
                    </div>
                </div>
            `;
        } else {
            slot.innerHTML = `<div style="font-size:11px;opacity:0.65;font-style:italic;">No open-licensed photo matched automatically. <a href="https://commons.wikimedia.org/w/index.php?search=${encodeURIComponent(place.name)}" target="_blank" rel="noopener noreferrer" style="color:#0284c7;text-decoration:underline;">Browse Wikimedia Commons ↗</a></div>`;
        }
    }

    function renderRouteOnMap(route) {
        if (!state.map || !window.L || !route) return;
        state.activeRouteId = route.id;
        state.markersLayer.clearLayers();
        state.routeLayer.clearLayers();

        const latlngs = route.stops.map((s) => [s.lat, s.lon]);
        window.L.polyline(latlngs, {
            color: route.color || '#4f46e5',
            weight: 3.5,
            opacity: 0.88,
            dashArray: '8, 6'
        }).addTo(state.routeLayer);

        route.stops.forEach((stop, idx) => {
            const marker = window.L.circleMarker([stop.lat, stop.lon], {
                radius: 8,
                fillColor: route.color || '#4f46e5',
                color: '#ffffff',
                weight: 2.5,
                fillOpacity: 0.95
            }).addTo(state.markersLayer);
            marker.bindTooltip(`${idx + 1}. ${stop.name}`, { direction: 'top', offset: [0, -6] });
            const pseudoPlace = {
                id: `route_${route.id}_${idx}`,
                name: `${idx + 1}. ${stop.name}`,
                modern: stop.name,
                lat: stop.lat,
                lon: stop.lon,
                conf: 'Route Stop',
                wikiHint: stop.name,
                routeNote: `${stop.ref} — ${stop.note}`,
                verses: [{ bookNum: route.bookNum, chapter: route.chapter, verse: 1, osis: stop.ref }],
                verseCount: 1
            };
            marker.on('click', () => selectPlaceOnMap(pseudoPlace, false));
        });

        const bounds = window.L.latLngBounds(latlngs);
        state.map.fitBounds(bounds.pad(0.22), { maxZoom: state.activeBasemap === 'physical' ? 8 : 10 });

        const detail = document.getElementById('lfMapsPlaceDetail');
        if (detail) {
            detail.innerHTML = `
                <div style="font-size:14.5px;font-weight:800;color:${route.color};">${escapeHtml(route.name)}</div>
                <div style="font-size:11.5px;font-weight:700;margin-top:2px;">${escapeHtml(route.ref)} &bull; ${route.stops.length} Key Stops</div>
                <div style="font-size:10.5px;opacity:0.78;margin-top:4px;">${escapeHtml(route.credit)}</div>
                <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px;">
                    ${route.stops.map((s, i) => `<button type="button" class="lf-verse-jump-chip" data-rstop="${i}">${i + 1}. ${escapeHtml(s.name)}</button>`).join('')}
                </div>
            `;
            detail.querySelectorAll('[data-rstop]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const idx = parseInt(btn.getAttribute('data-rstop'), 10);
                    const stop = route.stops[idx];
                    if (!stop) return;
                    selectPlaceOnMap({
                        id: `route_${route.id}_${idx}`,
                        name: `${idx + 1}. ${stop.name}`,
                        modern: stop.name,
                        lat: stop.lat,
                        lon: stop.lon,
                        conf: 'Route Stop',
                        wikiHint: stop.name,
                        routeNote: `${stop.ref} — ${stop.note}`,
                        verses: [{ bookNum: route.bookNum, chapter: route.chapter, verse: 1, osis: stop.ref }],
                        verseCount: 1
                    }, true);
                });
            });
        }
    }

    function renderMapAndSidebar() {
        if (!state.map || !window.L) return;
        const listEl = document.getElementById('lfMapsPlacesList');
        if (!listEl) return;

        // Routes mode
        if (state.scope === 'routes') {
            listEl.innerHTML = '';
            CLASSIC_ROUTES.forEach((r) => {
                const card = document.createElement('div');
                card.className = 'lf-place-card' + (state.activeRouteId === r.id ? ' selected' : '');
                card.innerHTML = `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                        <strong style="font-size:12.5px;color:${r.color};">${escapeHtml(r.name)}</strong>
                        <span style="font-size:10px;font-weight:700;opacity:0.7;">${r.stops.length} stops</span>
                    </div>
                    <div style="font-size:11px;opacity:0.75;margin-top:2px;">${escapeHtml(r.ref)}</div>
                `;
                card.addEventListener('click', () => {
                    listEl.querySelectorAll('.lf-place-card').forEach((c) => c.classList.remove('selected'));
                    card.classList.add('selected');
                    renderRouteOnMap(r);
                });
                listEl.appendChild(card);
            });
            const initialRoute = CLASSIC_ROUTES.find((r) => r.id === state.activeRouteId) || CLASSIC_ROUTES[0];
            renderRouteOnMap(initialRoute);
            return;
        }

        state.markersLayer.clearLayers();
        state.routeLayer.clearLayers();

        let matched = [];
        const chapKey = `${state.currentBookNum}_${state.currentChapter}`;
        if (state.scope === 'chapter') {
            matched = state.byChapter.get(chapKey) || [];
        } else if (state.scope === 'book') {
            matched = state.byBook.get(state.currentBookNum) || [];
        } else {
            matched = state.places;
        }

        if (state.searchQuery) {
            const q = state.searchQuery;
            matched = matched.filter((p) =>
                (p.name && p.name.toLowerCase().includes(q)) ||
                (p.modern && p.modern.toLowerCase().includes(q))
            );
        }

        // Sort by verse frequency descending, cap map markers to 120 for 60fps tablet smoothness
        matched = matched.slice().sort((a, b) => (b.verseCount || 0) - (a.verseCount || 0));
        const displayPlaces = matched.slice(0, 120);

        listEl.innerHTML = '';
        if (displayPlaces.length === 0) {
            const bookName = BOOK_NAMES_66[state.currentBookNum] || 'this passage';
            const detailEl = document.getElementById('lfMapsPlaceDetail');
            if (detailEl) {
                detailEl.innerHTML = `<div style="font-size:12px;opacity:0.8;">No named geographic sites in <strong>${escapeHtml(bookName)}${state.scope === 'chapter' ? ' ' + state.currentChapter : ''}</strong>. Try <strong>Whole Book</strong>, <strong>Journeys &amp; Routes</strong>, or search any place above.</div>`;
            }
            listEl.innerHTML = `
                <div style="padding:14px;text-align:center;font-size:12px;opacity:0.75;">
                    No specific places named in <strong>${escapeHtml(bookName)} ${state.scope === 'chapter' ? state.currentChapter : ''}</strong>.
                    <div style="margin-top:8px;display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">
                        <button type="button" id="lfMapsFallbackBookBtn" class="lf-maps-tab">View Whole Book</button>
                        <button type="button" id="lfMapsFallbackRoutesBtn" class="lf-maps-tab">Explore Journeys</button>
                    </div>
                </div>
            `;
            listEl.querySelector('#lfMapsFallbackBookBtn')?.addEventListener('click', () => {
                state.scope = 'book'; refreshScopeTabsUI(); renderMapAndSidebar();
            });
            listEl.querySelector('#lfMapsFallbackRoutesBtn')?.addEventListener('click', () => {
                state.scope = 'routes'; refreshScopeTabsUI(); renderMapAndSidebar();
            });
            return;
        }

        const latlngs = [];
        displayPlaces.forEach((p) => {
            latlngs.push([p.lat, p.lon]);
            const pinColor = p.conf === 'High' ? '#0284c7' : (p.conf === 'Medium' ? '#d97706' : '#64748b');
            const m = window.L.circleMarker([p.lat, p.lon], {
                radius: 7,
                fillColor: pinColor,
                color: '#ffffff',
                weight: 2,
                fillOpacity: 0.92
            }).addTo(state.markersLayer);
            m.bindTooltip(p.name, { direction: 'top', offset: [0, -5] });
            m.on('click', () => selectPlaceOnMap(p, false));

            const card = document.createElement('div');
            card.className = 'lf-place-card';
            card.dataset.placeId = String(p.id);
            card.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                    <strong style="font-size:12.5px;">${escapeHtml(p.name)}</strong>
                    <span style="font-size:10px;font-weight:700;opacity:0.7;">${p.verseCount || 0}v</span>
                </div>
                <div style="font-size:11px;opacity:0.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${escapeHtml(p.modern || p.name)} · ${escapeHtml(p.conf || 'Scholarly')}
                </div>
            `;
            card.addEventListener('click', () => selectPlaceOnMap(p, true));
            listEl.appendChild(card);
        });

        if (latlngs.length === 1) {
            state.map.setView(latlngs[0], state.activeBasemap === 'physical' ? 7 : 10);
        } else if (latlngs.length > 1) {
            const bounds = window.L.latLngBounds(latlngs);
            state.map.fitBounds(bounds.pad(0.24), { maxZoom: state.activeBasemap === 'physical' ? 8 : 10 });
        }

        selectPlaceOnMap(displayPlaces[0], false);
    }

    async function openBibleMapsModal(explicitBookNum = null, explicitChapter = null, options = {}) {
        const ov = ensureMapsModalDom();
        if (explicitBookNum && explicitChapter) {
            state.currentBookNum = parseInt(explicitBookNum, 10);
            state.currentChapter = parseInt(explicitChapter, 10);
            const badge = document.getElementById('lfMapsPassageBadge');
            if (badge) badge.textContent = `${BOOK_NAMES_66[state.currentBookNum] || 'Genesis'} ${state.currentChapter}`;
        } else {
            syncCurrentPassageFromEditor();
        }

        if (options && options.routeId) {
            state.scope = 'routes';
            state.activeRouteId = options.routeId;
        } else if (explicitBookNum && explicitChapter) {
            state.scope = 'chapter';
            state.activeRouteId = null;
        }
        refreshScopeTabsUI();

        ov.classList.add('open');

        if (!state.places.length) normalizeStarterPlaces();

        try {
            await loadLeafletAssets();
            initLeafletMapIfNeeded();
            setTimeout(() => { if (state.map) state.map.invalidateSize(); }, 80);
            renderMapAndSidebar();
            if (!state.datasetLoaded) {
                const loaded = await ensureOpenBibleDatasetLoaded();
                if (loaded && ov.classList.contains('open')) {
                    renderMapAndSidebar();
                }
            }
        } catch (err) {
            updateStatusChip('Map library could not load — check internet connection.');
        }
    }

    function closeBibleMapsModal() {
        const ov = document.getElementById('lfBibleMapsOverlay');
        if (ov) ov.classList.remove('open');
    }

    window.openBibleMapsModal = openBibleMapsModal;
    window.closeBibleMapsModal = closeBibleMapsModal;

    // -------------------------------------------------------------------------
    // 5. SUB-TOOLBAR QUICK LAUNCH PILL (NEXT TO TAGGED LXX / FLOWCHART)
    // -------------------------------------------------------------------------
    function injectQuickMapsButton() {
        const toolbar = document.querySelector('#wordProcessorPane .sticky');
        if (!toolbar || document.getElementById('lfQuickMapsToolbarBtn')) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'lfQuickMapsToolbarBtn';
        btn.className = 'glass-control inline-flex items-center space-x-1.5 cursor-pointer select-none px-2.5 py-1 text-sky-700 dark:text-sky-300 font-bold text-xs';
        btn.title = 'Open Bible Maps, Journeys & Site Photos (OpenBible.info CC BY 4.0 · UBS MARBLE CC BY-SA 4.0)';
        btn.innerHTML = '<i class="fa-solid fa-map-location-dot text-sky-500"></i><span>Maps &amp; Photos</span>';
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openBibleMapsModal();
        });
        const rightGroup = toolbar.lastElementChild || toolbar;
        rightGroup.appendChild(btn);
    }

    // -------------------------------------------------------------------------
    // 6. CHAPTER HEADING MAP PILLS INSIDE .lex-chapter-banner (ZERO CLUTTER)
    // -------------------------------------------------------------------------
    const ROUTE_BY_CHAP_KEY = new Map();
    CLASSIC_ROUTES.forEach((r) => {
        if (Array.isArray(r.chapters)) {
            r.chapters.forEach((ck) => {
                if (!ROUTE_BY_CHAP_KEY.has(ck)) ROUTE_BY_CHAP_KEY.set(ck, r);
            });
        }
    });

    function decorateChapterBannersWithMapPills() {
        const ed = document.getElementById('flowEditor') || document.getElementById('editor');
        if (!ed) return;
        ensureMapsStyles();

        const banners = ed.querySelectorAll(':scope > .lex-chapter-banner');
        if (!banners.length) return;

        for (let i = 0; i < banners.length; i++) {
            const banner = banners[i];
            const bNum = parseInt(banner.dataset.bookNum || '0', 10);
            const cNum = parseInt(banner.dataset.chapterNum || '0', 10);
            if (!bNum || !cNum) continue;

            const chapKey = `${bNum}_${cNum}`;
            const places = state.byChapter.get(chapKey) || [];
            const route = ROUTE_BY_CHAP_KEY.get(chapKey) || null;

            const existingWrap = banner.querySelector('.lf-chapter-map-wrap');
            if (!places.length && !route) {
                if (existingWrap) existingWrap.remove();
                continue;
            }

            const sig = `${places.length}_${route ? route.id : ''}`;
            if (existingWrap && existingWrap.dataset.mapSig === sig) continue;
            if (existingWrap) existingWrap.remove();

            const wrap = document.createElement('span');
            wrap.className = 'lf-chapter-map-wrap';
            wrap.contentEditable = 'false';
            wrap.dataset.mapSig = sig;

            if (places.length > 0) {
                const pill = document.createElement('button');
                pill.type = 'button';
                pill.className = 'lf-chapter-map-pill';
                const topPreview = places
                    .slice()
                    .sort((a, b) => (b.verseCount || 0) - (a.verseCount || 0))
                    .slice(0, 3)
                    .map((p) => p.name)
                    .join(', ');
                pill.title = `Open Bible Map for ${BOOK_NAMES_66[bNum] || ''} ${cNum}: ${topPreview}${places.length > 3 ? '…' : ''} (OpenBible.info CC BY 4.0)`;
                pill.innerHTML = `<i class="fa-solid fa-map-location-dot" style="font-size:10px;"></i><span>Map &middot; ${places.length} ${places.length === 1 ? 'Place' : 'Places'}</span>`;
                pill.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
                pill.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openBibleMapsModal(bNum, cNum);
                });
                wrap.appendChild(pill);
            }

            if (route) {
                const rPill = document.createElement('button');
                rPill.type = 'button';
                rPill.className = 'lf-chapter-route-pill';
                rPill.title = `View ${route.name} (${route.ref}) on the interactive map`;
                const shortName = route.name.replace(/\s*\([^)]*\)/g, '');
                rPill.innerHTML = `<i class="fa-solid fa-route" style="font-size:10px;"></i><span>${escapeHtml(shortName)}</span>`;
                rPill.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
                rPill.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openBibleMapsModal(bNum, cNum, { routeId: route.id });
                });
                wrap.appendChild(rPill);
            }

            banner.appendChild(wrap);
        }
    }

    window.decorateChapterBannersWithMapPills = decorateChapterBannersWithMapPills;

    function initChapterMapPillsBackground() {
        injectQuickMapsButton();

        // Hook corpus re-renders (e.g. switching BSB -> KJV -> WEB -> SRGNT) so pills stay present
        if (typeof window.renderFullCorpusIntoEditor === 'function' && !window.__lfMapsRenderHooked) {
            window.__lfMapsRenderHooked = true;
            const origRender = window.renderFullCorpusIntoEditor;
            window.renderFullCorpusIntoEditor = function (...args) {
                const res = origRender.apply(this, args);
                setTimeout(decorateChapterBannersWithMapPills, 140);
                return res;
            };
        }

        // Load starter index immediately, then hydrate full 1,200+ OpenBible.info index silently during idle time
        if (!state.places.length) normalizeStarterPlaces();
        decorateChapterBannersWithMapPills();

        const runIdleLoad = async () => {
            await ensureOpenBibleDatasetLoaded();
            decorateChapterBannersWithMapPills();
        };
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(() => { runIdleLoad(); }, { timeout: 2200 });
        } else {
            setTimeout(runIdleLoad, 1400);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(initChapterMapPillsBackground, 450));
    } else {
        setTimeout(initChapterMapPillsBackground, 450);
    }
})();
