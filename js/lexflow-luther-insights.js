/* ============================================================================
 * LexFlow Luther's Insights & Public-Domain Reformation Commentary Suite
 * (js/lexflow-luther-insights.js)
 *
 * Public-Domain English Editions Included & Indexed by Scripture Reference:
 * 1. The Lenker Edition ("Standard Edition of Luther's Works", 1903–1910,
 *    ed. John Nicholas Lenker — Public Domain):
 *    - Luther's Church Postil (Gospel & Epistle Sermons for the Church Year)
 *    - Commentary on Genesis
 *    - Commentary on the Psalms
 *    - Commentary on 1 & 2 Peter and Jude
 * 2. Classic Public-Domain English Commentary on Galatians (1535 / 19th c.)
 * 3. The Philadelphia / Holman Edition ("Works of Martin Luther", Vols. 1–3,
 *    1915 & 1930 — U.S. Public Domain):
 *    - Ninety-Five Theses, The Freedom of a Christian, Babylonian Captivity,
 *      Treatise on Good Works, The Magnificat, Open Letter on Translating
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfLutherInsightsLoaded) return;
    window.__lfLutherInsightsLoaded = true;

    const STORAGE_BADGES_KEY = 'lexflow_luther_badges_enabled_v1';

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

    const COLLECTIONS = {
        postil: {
            id: 'postil',
            short: 'Church Postil',
            title: "Luther's Church Postil (Gospel & Epistle Sermons)",
            edition: 'Lenker Standard Edition (1904–1909 · Public Domain)',
            badgeBg: 'rgba(180, 83, 9, 0.15)',
            badgeColor: '#b45309',
            borderColor: '#d97706',
            archiveUrl: 'https://archive.org/search?query=%22Luther%27s+Church+Postil%22+Lenker'
        },
        genesis: {
            id: 'genesis',
            short: 'Genesis',
            title: 'Luther on Genesis (Creation, Fall & Promise)',
            edition: 'Lenker Standard Edition, Vols. 1–2 (1904–1910 · Public Domain)',
            badgeBg: 'rgba(13, 148, 136, 0.15)',
            badgeColor: '#0f766e',
            borderColor: '#0d9488',
            archiveUrl: 'https://archive.org/search?query=%22Luther+on+Genesis%22+Lenker'
        },
        psalms: {
            id: 'psalms',
            short: 'Psalms',
            title: 'Commentary on the Psalms',
            edition: 'Lenker Standard Edition & Classic English Translations (Public Domain)',
            badgeBg: 'rgba(29, 78, 216, 0.14)',
            badgeColor: '#1d4ed8',
            borderColor: '#2563eb',
            archiveUrl: 'https://archive.org/search?query=Luther+Psalms+Lenker'
        },
        peter: {
            id: 'peter',
            short: '1–2 Peter & Jude',
            title: 'Commentary on 1 & 2 Peter and Jude',
            edition: 'Lenker Standard Edition (1904 · Public Domain)',
            badgeBg: 'rgba(124, 58, 237, 0.14)',
            badgeColor: '#6d28d9',
            borderColor: '#7c3aed',
            archiveUrl: 'https://archive.org/search?query=Luther+%22Peter+and+Jude%22+Lenker'
        },
        galatians: {
            id: 'galatians',
            short: 'Galatians',
            title: 'Commentary on St. Paul’s Epistle to the Galatians',
            edition: 'Classic English Translation (1575 / 19th-Century Public Domain)',
            badgeBg: 'rgba(190, 18, 60, 0.14)',
            badgeColor: '#be123c',
            borderColor: '#e11d48',
            archiveUrl: 'https://www.ccel.org/ccel/luther/galatians'
        },
        treatises: {
            id: 'treatises',
            short: 'Philadelphia Vols. 1–3',
            title: 'Reformation Treatises (Philadelphia Edition, Vols. 1–3)',
            edition: 'Holman / Philadelphia Edition (1915 & 1930 · U.S. Public Domain)',
            badgeBg: 'rgba(67, 56, 202, 0.14)',
            badgeColor: '#4338ca',
            borderColor: '#4f46e5',
            archiveUrl: 'https://archive.org/search?query=%22Works+of+Martin+Luther%22+Holman'
        }
    };

    /* =========================================================================
       1. PUBLIC-DOMAIN LUTHER INSIGHTS CORPUS (INDEXED BY BOOK, CHAPTER, VERSE)
       ========================================================================= */
    const LUTHER_ENTRIES = [
        // --- LENKER GENESIS ---
        {
            id: 'gen_1_1', bookNum: 1, chapter: 1, verse: 1, endVerse: 3,
            ref: 'Genesis 1:1–3', collection: 'genesis',
            workTitle: 'Luther on Genesis (Lenker Vol. 1)',
            seasonTag: 'Holy Trinity / Creation',
            theme: 'Creation Out of Nothing by the Word Alone',
            quote: 'God needs no material, no instrument, no help; He speaks the Word, and immediately the things that were not come into being. Thus the entire creation is a work of the spoken Word, so that we may learn that God’s Word is not an empty sound, like our human words, but the almighty power of God Himself.',
            takeaway: 'Notice how Moses anchors creation in God’s speaking ("God said"). For Luther, the same creative Word that called light out of darkness is the Gospel Word that creates new life in the heart.'
        },
        {
            id: 'gen_1_26', bookNum: 1, chapter: 1, verse: 26, endVerse: 27,
            ref: 'Genesis 1:26–27', collection: 'genesis',
            workTitle: 'Luther on Genesis (Lenker Vol. 1)',
            seasonTag: 'Creation & Anthropology',
            theme: 'The Image of God & Original Righteousness',
            quote: 'God takes counsel with Himself—"Let Us make man"—showing both the mystery of the Holy Trinity and the singular dignity of humanity. Before the fall, Adam’s intellect was enlightened, his will was wholly aligned with God, and he knew God not by cold speculation, but with joyful trust and love.',
            takeaway: 'Luther emphasizes that the image of God was not merely a rational faculty, but living trust and fellowship with God—which Christ comes to restore.'
        },
        {
            id: 'gen_2_7', bookNum: 1, chapter: 2, verse: 7, endVerse: 7,
            ref: 'Genesis 2:7', collection: 'genesis',
            workTitle: 'Luther on Genesis (Lenker Vol. 1)',
            seasonTag: 'Creation',
            theme: 'Formed from the Dust, Quickened by God’s Breath',
            quote: 'Consider what you were before God breathed into you: a clod of earth! Yet God stoops down with His own hands to shape that dust and breathes into it His own breath of life, teaching us humility because of our clay and boundless gratitude because of our Creator.',
            takeaway: 'Draws together our earthly frailty and God’s personal, intimate care in giving life.'
        },
        {
            id: 'gen_3_15', bookNum: 1, chapter: 3, verse: 15, endVerse: 15,
            ref: 'Genesis 3:15', collection: 'genesis',
            workTitle: 'Luther on Genesis (Lenker Vol. 1)',
            seasonTag: 'Lent / Protoevangelium',
            theme: 'The First Gospel Promise (Protoevangelium)',
            quote: 'Here is the fountainhead of all Gospel promises! Before God pronounces the temporal sorrows of Adam and Eve, He first crushes Satan’s head with the promise of the Woman’s Seed. By faith in this single Word, Adam, Eve, and all the patriarchs were justified and saved just as we are.',
            takeaway: 'Luther calls Genesis 3:15 the sun from which all later messianic prophecies shine—showing Christ at the center of Scripture from the very third chapter of the Bible.'
        },
        {
            id: 'gen_12_1', bookNum: 1, chapter: 12, verse: 1, endVerse: 3,
            ref: 'Genesis 12:1–3', collection: 'genesis',
            workTitle: 'Luther on Genesis (Lenker Vol. 2)',
            seasonTag: 'Lent 2 / Promise',
            theme: 'Clinging to the Naked Word of Promise',
            quote: 'Abraham leaves behind everything visible and certain—country, kindred, and father’s house—and holds fast solely to the invisible Word of promise. In your Seed all nations shall be blessed: here Christ is promised anew as the universal blessing for Jew and Gentile alike.',
            takeaway: 'Faith’s essence is letting go of visible security to cling to God’s promise in Christ.'
        },
        {
            id: 'gen_15_6', bookNum: 1, chapter: 15, verse: 6, endVerse: 6,
            ref: 'Genesis 15:6', collection: 'genesis',
            workTitle: 'Luther on Genesis (Lenker Vol. 2)',
            seasonTag: 'Justification by Faith',
            theme: 'Abraham Believed God, and It Was Counted as Righteousness',
            quote: 'This is one of the chief passages of all Scripture, which St. Paul repeatedly cites in Romans 4 and Galatians 3. Righteousness before God does not consist in works or human merit, but in faith alone—which lays hold of God’s promise and gives God the glory of being truthful.',
            takeaway: 'Connects Moses and Paul directly: Old Testament saints were justified by the exact same faith in the promised Messiah.'
        },
        {
            id: 'gen_22_8', bookNum: 1, chapter: 22, verse: 8, endVerse: 14,
            ref: 'Genesis 22:8–14', collection: 'genesis',
            workTitle: 'Luther on Genesis (Lenker Vol. 2)',
            seasonTag: 'Lent / Mount Moriah',
            theme: 'The Lord Will Provide (YHWH-Yireh)',
            quote: 'When reason argues that the promise is dead if Isaac dies, faith answers: "God Himself will provide the lamb." On this very mountain, where Isaac is spared and a substitute ram is offered, God foreshadows His own beloved Son given up for the life of the world.',
            takeaway: 'Highlights substitutionary atonement foreshadowed in the ram caught in the thicket.'
        },

        // --- TREATISES: EXODUS ---
        {
            id: 'exod_20_2', bookNum: 2, chapter: 20, verse: 2, endVerse: 3,
            ref: 'Exodus 20:2–3', collection: 'treatises',
            workTitle: 'A Treatise on Good Works (Philadelphia Vol. 1)',
            seasonTag: 'First Commandment',
            theme: 'Faith as the Highest Good Work',
            quote: 'The first and highest, the most precious of all good works is faith in Christ. In this commandment—"I am the Lord your God; you shall have no other gods"—God first offers Himself as our gracious Savior, and asks that we trust Him above all things. Where faith is right, every other work flows rightly from it.',
            takeaway: 'Luther shows that the First Commandment is the root of all the others: sin begins in unbelief, and obedience begins in trusting God.'
        },

        // --- LENKER PSALMS ---
        {
            id: 'ps_1_1', bookNum: 19, chapter: 1, verse: 1, endVerse: 3,
            ref: 'Psalm 1:1–3', collection: 'psalms',
            workTitle: 'Commentary on the Psalms (Lenker)',
            seasonTag: 'Pentecost / Wisdom',
            theme: 'Planted by the Streams of Living Word',
            quote: 'The blessed man does not merely read the Word once and forget it; his delight is in the Law of the Lord, and he meditates in it day and night. Like a tree planted beside living streams, his leaf does not wither when the heat of temptation or cross-bearing comes.',
            takeaway: 'Meditation in Scripture is not dry duty—it is drinking deeply from living water.'
        },
        {
            id: 'ps_2_7', bookNum: 19, chapter: 2, verse: 7, endVerse: 12,
            ref: 'Psalm 2:7–12', collection: 'psalms',
            workTitle: 'Commentary on the Psalms (Lenker)',
            seasonTag: 'Epiphany / Transfiguration',
            theme: 'Kiss the Son: Refuge in the Anointed King',
            quote: 'Though the nations rage and rulers plot in vain against the Lord’s Anointed, the Father has installed His King on Zion. Therefore "Kiss the Son"—embrace Him in humble faith—for blessed are all who take refuge in Him.',
            takeaway: 'Reads Psalm 2 christologically as the Father’s enthronement of Christ and invitation to refuge.'
        },
        {
            id: 'ps_22_1', bookNum: 19, chapter: 22, verse: 1, endVerse: 18,
            ref: 'Psalm 22:1–18', collection: 'psalms',
            workTitle: 'Commentary on the Psalms (Lenker)',
            seasonTag: 'Good Friday / Holy Week',
            theme: 'Christ Praying Psalm 22 from the Cross',
            quote: 'No mere David ever had his hands and feet pierced or his garments divided by lot. Here Christ Himself speaks from the cross, bearing the whole weight of our sin and abandonment so that we might never be forsaken by God.',
            takeaway: 'Essential Good Friday background: Jesus’ cry on the cross opens the entire prayer of Psalm 22.'
        },
        {
            id: 'ps_23_1', bookNum: 19, chapter: 23, verse: 1, endVerse: 6,
            ref: 'Psalm 23:1–6', collection: 'psalms',
            workTitle: 'Commentary on the Psalms (Lenker)',
            seasonTag: 'Easter 4 (Good Shepherd)',
            theme: 'The Lord Is My Shepherd: Green Pastures in the Word',
            quote: 'See how David glories in a single little word: "The Lord is MY Shepherd." Faith makes Christ’s goodness personal. The green pastures and still waters are nothing else than the pure, comforting Word of the Gospel by which He refreshes weary souls even in the valley of the shadow of death.',
            takeaway: 'Notice the personal pronoun "my"—for Luther, true faith always grasps Christ "for me."'
        },
        {
            id: 'ps_46_1', bookNum: 19, chapter: 46, verse: 1, endVerse: 11,
            ref: 'Psalm 46:1–11', collection: 'psalms',
            workTitle: 'Commentary on the Psalms (Lenker)',
            seasonTag: 'End Time 1 — Reformation',
            theme: 'A Mighty Fortress Is Our God',
            quote: 'Though mountains shake and nations roar, "The Lord of hosts is with us; the God of Jacob is our fortress." The Church does not stand by human weapons or political might, but by God’s presence in her midst and His unbreakable Word.',
            takeaway: 'The scriptural inspiration behind Luther’s Reformation hymn "Ein feste Burg ist unser Gott."'
        },
        {
            id: 'ps_51_1', bookNum: 19, chapter: 51, verse: 1, endVerse: 12,
            ref: 'Psalm 51:1–12', collection: 'psalms',
            workTitle: 'Commentary on the Psalms (Lenker)',
            seasonTag: 'Ash Wednesday / Lent',
            theme: 'Two Things Only: Our Sin and God’s Mercy',
            quote: 'In this psalm there are two speakers and two subjects: the sinner acknowledging his deep-rooted corruption, and the merciful God blotting out transgression. Do not bring your own excuses or works; plead only His abundant mercy and ask for a clean heart.',
            takeaway: 'Luther’s classic summary of Psalm 51: true theology is knowing man as a sinner and God as the Justifier.'
        },
        {
            id: 'ps_110_1', bookNum: 19, chapter: 110, verse: 1, endVerse: 4,
            ref: 'Psalm 110:1–4', collection: 'psalms',
            workTitle: 'Commentary on the Psalms (Lenker)',
            seasonTag: 'Ascension / Easter',
            theme: 'Christ Our Seated King and Eternal High Priest',
            quote: 'This psalm is the crown and pearl of all psalms concerning Christ’s kingdom and priesthood. Seated at the Father’s right hand, He rules in the midst of His enemies not with an iron sword, but with the scepter of His Gospel Word, and intercedes forever as Priest after the order of Melchizedek.',
            takeaway: 'Explains why the New Testament quotes Psalm 110 more than any other Old Testament passage.'
        },
        {
            id: 'ps_118_17', bookNum: 19, chapter: 118, verse: 17, endVerse: 24,
            ref: 'Psalm 118:17–24', collection: 'psalms',
            workTitle: 'Commentary on the Psalms (Lenker)',
            seasonTag: 'Palm Sunday & Easter',
            theme: 'I Shall Not Die, but Live: Luther’s Coburg Motto',
            quote: 'This was my own beloved psalm in the darkest hours at Coburg: "I shall not die, but live, and declare the works of the Lord." Though the builders rejected the Stone, God has made Him the Cornerstone—this is the Lord’s doing, and it is marvelous in our eyes!',
            takeaway: 'Luther inscribed v. 17 on his study wall at Coburg Castle in 1530.'
        },
        {
            id: 'ps_130_1', bookNum: 19, chapter: 130, verse: 1, endVerse: 8,
            ref: 'Psalm 130:1–8', collection: 'psalms',
            workTitle: 'Commentary on the Psalms (Lenker)',
            seasonTag: 'Lent 5 / Pauline Psalms',
            theme: 'Out of the Depths: Plenteous Redemption',
            quote: 'If You, O Lord, should mark iniquities, who could stand? None—not even the holiest saint! Therefore our sole hope lies in the next word: "But there is forgiveness with You, that You may be feared." Grace comes first, and true reverence flows out of forgiveness.',
            takeaway: 'One of Luther’s four "Pauline Psalms" (32, 51, 130, 143) that teach pure grace.'
        },

        // --- LENKER CHURCH POSTIL: ISAIAH ---
        {
            id: 'isa_9_6', bookNum: 23, chapter: 9, verse: 6, endVerse: 7,
            ref: 'Isaiah 9:6–7', collection: 'postil',
            workTitle: "Luther's Church Postil — Christmas (Lenker)",
            seasonTag: 'Christmas',
            theme: 'Unto Us a Child Is Born, Unto Us a Son Is Given',
            quote: 'Mark those two golden words: "unto US." It would profit us little that a Child is born in Bethlehem unless He is born FOR US and given TO US. Faith lays hold of this gift and says: His righteousness is mine, His life is mine, and my sin He has taken upon Himself.',
            takeaway: 'Highlights the joyful exchange ("fröhlicher Wechsel") at the heart of Christmas.'
        },
        {
            id: 'isa_53_4', bookNum: 23, chapter: 53, verse: 4, endVerse: 6,
            ref: 'Isaiah 53:4–6', collection: 'postil',
            workTitle: "Luther's Church Postil — Passion (Lenker)",
            seasonTag: 'Good Friday',
            theme: 'The Lord Has Laid on Him the Iniquity of Us All',
            quote: 'Here Isaiah paints the passion of Christ so clearly that he seems more an Evangelist than a prophet. All our griefs, sins, and punishment were lifted from our shoulders and laid upon this innocent Lamb, so that by His wounds we are healed.',
            takeaway: 'Shows the substitutionary exchange of our sin for Christ’s healing.'
        },

        // --- LENKER CHURCH POSTIL & TREATISES: MATTHEW, MARK, LUKE, JOHN ---
        {
            id: 'matt_4_17', bookNum: 40, chapter: 4, verse: 17, endVerse: 17,
            ref: 'Matthew 4:17', collection: 'treatises',
            workTitle: 'The Ninety-Five Theses, Thesis 1 (Philadelphia Vol. 1)',
            seasonTag: 'Reformation / Repentance',
            theme: 'The Entire Life of Believers Should Be Repentance',
            quote: 'When our Lord and Master Jesus Christ said, "Repent" (Matt. 4:17), He willed the entire life of believers to be one of repentance—not merely a momentary outward penance, but a lifelong turning away from self-trust toward the mercy of God in Christ.',
            takeaway: 'The opening thesis of October 31, 1517, rooted directly in the Greek force of μετανοεῖτε.'
        },
        {
            id: 'matt_11_28', bookNum: 40, chapter: 11, verse: 28, endVerse: 30,
            ref: 'Matthew 11:28–30', collection: 'postil',
            workTitle: "Luther's Church Postil (Lenker)",
            seasonTag: 'Gospel Invitation',
            theme: 'Come to Me, All Who Labor and Are Heavy Laden',
            quote: 'Christ does not say, "First make yourselves worthy and then come to Me." He calls the weary, the burdened, and the conscience-stricken just as they are, promising that in Him alone they will find rest for their souls.',
            takeaway: 'Direct pastoral comfort for burdened consciences.'
        },
        {
            id: 'matt_21_5', bookNum: 40, chapter: 21, verse: 1, endVerse: 9,
            ref: 'Matthew 21:1–9', collection: 'postil',
            workTitle: "Luther's Church Postil — Advent 1 (Lenker)",
            seasonTag: 'Advent 1 / Palm Sunday',
            theme: 'Behold, Your King Is Coming to You, Humble and Gentle',
            quote: 'Look at the words: "Your King is coming TO YOU." You did not climb up to heaven to fetch Him; He comes down to you, meek and lowly, bringing salvation—not to frighten terrified sinners, but to rescue and comfort them.',
            takeaway: 'Luther’s classic Advent sermon on Christ’s threefold coming (in flesh, in Word/Sacrament, and in glory).'
        },
        {
            id: 'mark_16_16', bookNum: 41, chapter: 16, verse: 15, endVerse: 16,
            ref: 'Mark 16:15–16', collection: 'treatises',
            workTitle: 'The Babylonian Captivity of the Church (Philadelphia Vol. 2)',
            seasonTag: 'Ascension / Holy Baptism',
            theme: 'Whoever Believes and Is Baptized Will Be Saved',
            quote: 'To this promise we must cling with all our might: "He who believes and is baptized will be saved." Baptism is not a mere human ceremony; it is God’s own covenantal washing joined to His Word of promise, which remains a lifelong refuge whenever sin troubles the conscience.',
            takeaway: 'Explains why Luther wrote "Baptizatus sum" ("I am baptized") when tempted.'
        },
        {
            id: 'luke_1_46', bookNum: 42, chapter: 1, verse: 46, endVerse: 55,
            ref: 'Luke 1:46–55', collection: 'treatises',
            workTitle: 'The Magnificat (Philadelphia Vol. 3)',
            seasonTag: 'Advent 4 / Visitation',
            theme: 'Mary’s Song: God Looks Upon Lowliness',
            quote: 'Mary does not boast of her own greatness; she magnifies the Lord who looked upon her lowliness (ταπείνωσις)—her humble, nothing-in-itself estate. God’s eyes do not look upward toward the proud and self-sufficient, but downward into the depths toward the needy.',
            takeaway: 'One of Luther’s warmest devotional expositions, written in 1521 for Prince John Frederick.'
        },
        {
            id: 'luke_2_10', bookNum: 42, chapter: 2, verse: 10, endVerse: 14,
            ref: 'Luke 2:10–14', collection: 'postil',
            workTitle: "Luther's Church Postil — Christmas Day (Lenker)",
            seasonTag: 'Christmas Day',
            theme: 'Good News of Great Joy: Born to You a Savior',
            quote: 'Take note of the angel’s sermon: "Unto YOU is born this day a Savior, who is Christ the Lord." Before you can do a single good work, Christ is already born for you, wrapped in swaddling cloths, and laid in the manger as your own Savior.',
            takeaway: 'Distinguishes Christ first as Gift (sacramentum) before Christ as Example (exemplum).'
        },
        {
            id: 'luke_24_27', bookNum: 42, chapter: 24, verse: 25, endVerse: 32,
            ref: 'Luke 24:25–32', collection: 'postil',
            workTitle: "Luther's Church Postil — Easter Monday (Lenker)",
            seasonTag: 'Easter Season',
            theme: 'Beginning with Moses and All the Prophets, He Interpreted Christ',
            quote: 'Here the risen Lord Himself gives us the master key to the entire Old Testament: all of Moses and the Prophets point to Christ’s suffering and glory. When He opens the Scriptures to us, our hearts burn within us.',
            takeaway: 'Shows Luther’s Christ-centered hermeneutic across both Testaments.'
        },
        {
            id: 'john_1_14', bookNum: 43, chapter: 1, verse: 14, endVerse: 17,
            ref: 'John 1:14–17', collection: 'postil',
            workTitle: "Luther's Church Postil — Christmas (Lenker)",
            seasonTag: 'Christmas',
            theme: 'The Word Became Flesh and Dwelt Among Us',
            quote: 'He did not merely put on a garment or appear as a phantom; the eternal Word truly became flesh and blood like ours—yet without sin—so that in His flesh we might behold the Father’s glory full of grace and truth.',
            takeaway: 'Unpacks the incarnation as the bridge between the infinite God and fallen humanity.'
        },
        {
            id: 'john_1_29', bookNum: 43, chapter: 1, verse: 29, endVerse: 29,
            ref: 'John 1:29', collection: 'postil',
            workTitle: "Luther's Church Postil — Epiphany (Lenker)",
            seasonTag: 'Epiphany',
            theme: 'Behold, the Lamb of God, Who Takes Away the Sin of the World',
            quote: 'John the Baptist points away from himself with his finger straight to Christ: "Behold the Lamb of God!" He does not say, "Behold, take away your own sin," but "Behold Him who bears and takes away the sin of the entire world—and therefore yours too."',
            takeaway: 'A cornerstone verse for Luther’s teaching on objective justification.'
        },
        {
            id: 'john_3_16', bookNum: 43, chapter: 3, verse: 16, endVerse: 17,
            ref: 'John 3:16–17', collection: 'postil',
            workTitle: "Luther's Church Postil — Pentecost Monday (Lenker)",
            seasonTag: 'Pentecost / Gospel Core',
            theme: 'God So Loved the World: The Little Bible in One Verse',
            quote: 'Every word here is beyond measure: the Giver is God Himself; the motive is sheer, unmerited love ("so loved"); the recipient is not the righteous, but the perishing world; the Gift is His only-begotten Son; and the sole way of receiving Him is faith, so that none may perish.',
            takeaway: 'Luther’s famous exposition of John 3:16 word by word.'
        },
        {
            id: 'john_8_31', bookNum: 43, chapter: 8, verse: 31, endVerse: 36,
            ref: 'John 8:31–36', collection: 'postil',
            workTitle: "Luther's Church Postil — Reformation (Lenker)",
            seasonTag: 'Reformation',
            theme: 'If You Abide in My Word, the Truth Will Set You Free',
            quote: 'True discipleship is not satisfied with hearing the Word once; it abides and continues in Christ’s Word. Through that Word the Son sets us free from the tyranny of sin, death, and the devil—and whom the Son sets free is free indeed.',
            takeaway: 'The appointed Gospel for Reformation Day.'
        },
        {
            id: 'john_14_23', bookNum: 43, chapter: 14, verse: 23, endVerse: 27,
            ref: 'John 14:23–27', collection: 'postil',
            workTitle: "Luther's Church Postil — Pentecost Sunday (Lenker)",
            seasonTag: 'Pentecost Sunday',
            theme: 'The Father and Son Make Their Home with Those Who Keep His Word',
            quote: 'Where Christ’s Word is loved and kept, there the Holy Trinity comes and makes His dwelling—not in gold and stone temples, but in the believing heart. And He leaves a peace that the world can neither give nor take away.',
            takeaway: 'Connects the indwelling of the Spirit with the spoken and heard Word of Christ.'
        },

        // --- ROMANS & 1 CORINTHIANS ---
        {
            id: 'rom_1_17', bookNum: 45, chapter: 1, verse: 16, endVerse: 17,
            ref: 'Romans 1:16–17', collection: 'treatises',
            workTitle: 'Preface to the Complete Edition of Luther’s Latin Writings (Public Domain)',
            seasonTag: 'Reformation Breakthrough',
            theme: 'The Righteousness of God Revealed from Faith to Faith',
            quote: 'Night and day I pondered until I grasped the connection between "the righteousness of God is revealed in the Gospel" and "the righteous shall live by faith." Then I saw that the righteousness of God is that passive righteousness by which the merciful God justifies us by faith! Here I felt that I was altogether born again and had entered paradise itself through open gates.',
            takeaway: 'Luther’s own account of his tower discovery of the Gospel in Romans 1:17.'
        },
        {
            id: 'rom_3_28', bookNum: 45, chapter: 3, verse: 21, endVerse: 28,
            ref: 'Romans 3:21–28', collection: 'treatises',
            workTitle: 'On Translating: An Open Letter (Philadelphia Vol. 3 / Public Domain)',
            seasonTag: 'Reformation / Justification',
            theme: 'Justified by Faith Apart from Works of the Law',
            quote: 'St. Paul’s whole meaning here is crystal clear: works contribute nothing at all to justification—faith alone lays hold of Christ’s redemption. We are justified freely by His grace, so that all boasting is excluded and all glory belongs to Christ alone.',
            takeaway: 'Explains why "by faith alone" (sola fide) faithfully captures Paul’s "apart from works of the law."'
        },
        {
            id: '1cor_9_19', bookNum: 46, chapter: 9, verse: 19, endVerse: 19,
            ref: '1 Corinthians 9:19', collection: 'treatises',
            workTitle: 'The Freedom of a Christian (Philadelphia Vol. 2)',
            seasonTag: 'Christian Liberty & Service',
            theme: 'Free Lord of All, Dutiful Servant of All',
            quote: 'A Christian is a perfectly free lord of all, subject to none. A Christian is a perfectly dutiful servant of all, subject to all. By faith we soar above all things into God; by love we descend below all things to serve our neighbor in need.',
            takeaway: 'Luther’s famous twin thesis summarizing the Christian life in faith and love.'
        },

        // --- GALATIANS COMMENTARY ---
        {
            id: 'gal_2_16', bookNum: 48, chapter: 2, verse: 16, endVerse: 16,
            ref: 'Galatians 2:16', collection: 'galatians',
            workTitle: 'Commentary on Galatians (Public Domain)',
            seasonTag: 'Law & Gospel',
            theme: 'Justified by Faith in Christ, Not by Works of the Law',
            quote: 'True Christian righteousness is not an active righteousness of our own doing, but a passive righteousness which we receive from above—given to us by grace through faith in Jesus Christ, who gave Himself for our sins.',
            takeaway: 'Introduces Luther’s vital distinction between active righteousness (before people) and passive righteousness (before God).'
        },
        {
            id: 'gal_2_20', bookNum: 48, chapter: 2, verse: 20, endVerse: 20,
            ref: 'Galatians 2:20', collection: 'galatians',
            workTitle: 'Commentary on Galatians (Public Domain)',
            seasonTag: 'Union with Christ',
            theme: 'Christ Lives in Me: The Son of God Who Loved Me',
            quote: 'Read those words "who loved ME and gave Himself for ME" with great emphasis! Faith does not merely believe that Christ died for Peter and Paul; faith takes hold of Christ for oneself, so that Christ Himself becomes the very life of the believer.',
            takeaway: 'Shows how faith unites the believer personally to Christ.'
        },
        {
            id: 'gal_3_13', bookNum: 48, chapter: 3, verse: 13, endVerse: 13,
            ref: 'Galatians 3:13', collection: 'galatians',
            workTitle: 'Commentary on Galatians (Public Domain)',
            seasonTag: 'Atonement / Joyful Exchange',
            theme: 'Christ Redeemed Us by Becoming a Curse for Us',
            quote: 'All the prophets foresaw that Christ should become the greatest transgressor, murderer, thief, and sinner—not that He ever committed sin Himself, but because the Father laid all our sins upon Him so that in Him we might become the righteousness of God.',
            takeaway: 'Luther’s celebrated exposition of the "Joyful Exchange" (commercium admirabile).'
        },
        {
            id: 'gal_5_1', bookNum: 48, chapter: 5, verse: 1, endVerse: 6,
            ref: 'Galatians 5:1–6', collection: 'galatians',
            workTitle: 'Commentary on Galatians (Public Domain)',
            seasonTag: 'Christian Freedom',
            theme: 'For Freedom Christ Has Set Us Free: Faith Working Through Love',
            quote: 'Stand fast in the freedom of conscience won by Christ, and never let the Law rule over your conscience before God. Yet in outward life toward your neighbor, true faith is never idle—it works actively through love.',
            takeaway: 'Balances freedom of conscience before God with active love toward the neighbor.'
        },

        // --- LENKER 1 & 2 PETER AND JUDE ---
        {
            id: '1pet_1_3', bookNum: 60, chapter: 1, verse: 3, endVerse: 5,
            ref: '1 Peter 1:3–5', collection: 'peter',
            workTitle: 'Commentary on 1 & 2 Peter and Jude (Lenker)',
            seasonTag: 'Easter 2 / Living Hope',
            theme: 'Born Again to a Living Hope Through the Resurrection',
            quote: 'Peter overflows with praise because God has not given us a dead, earthly hope, but a living, imperishable inheritance kept in heaven—and keeps us by His power through faith until that salvation is revealed.',
            takeaway: 'Both the inheritance and the heir are guarded by God’s power.'
        },
        {
            id: '1pet_1_18', bookNum: 60, chapter: 1, verse: 18, endVerse: 19,
            ref: '1 Peter 1:18–19', collection: 'peter',
            workTitle: 'Commentary on 1 & 2 Peter and Jude (Lenker)',
            seasonTag: 'Redemption',
            theme: 'Redeemed Not with Silver or Gold, but with Precious Blood',
            quote: 'You were not purchased with perishable gold or silver, but with the precious blood of Christ, like that of a lamb without blemish or spot—echoed in our Small Catechism confession of how Christ has redeemed me, a lost and condemned person.',
            takeaway: 'Direct source for Luther’s Small Catechism explanation of the Second Article.'
        },
        {
            id: '1pet_2_9', bookNum: 60, chapter: 2, verse: 9, endVerse: 9,
            ref: '1 Peter 2:9', collection: 'peter',
            workTitle: 'Commentary on 1 & 2 Peter and Jude (Lenker)',
            seasonTag: 'Priesthood of All Believers',
            theme: 'A Royal Priesthood Proclaiming His Excellencies',
            quote: 'Through faith in Christ every baptized believer is consecrated a priest before God—having direct access to the Father in prayer, offering spiritual sacrifices, and proclaiming the wonderful deeds of Him who called us out of darkness into His marvelous light.',
            takeaway: 'Luther’s foundational text on the universal priesthood of all believers.'
        },
        {
            id: '1pet_3_21', bookNum: 60, chapter: 3, verse: 21, endVerse: 21,
            ref: '1 Peter 3:21', collection: 'peter',
            workTitle: 'Commentary on 1 & 2 Peter and Jude (Lenker)',
            seasonTag: 'Holy Baptism',
            theme: 'Baptism Now Saves You Through the Resurrection of Jesus Christ',
            quote: 'Baptism is not merely an outward washing away of dirt from the body, but the pledge of a good conscience toward God—drawing all its saving power from the resurrection of Jesus Christ.',
            takeaway: 'Links Baptism directly to Christ’s resurrection victory.'
        },
        {
            id: '1pet_5_7', bookNum: 60, chapter: 5, verse: 7, endVerse: 7,
            ref: '1 Peter 5:7', collection: 'peter',
            workTitle: 'Commentary on 1 & 2 Peter and Jude (Lenker)',
            seasonTag: 'Pentecost / Trust',
            theme: 'Cast All Your Anxieties on Him, Because He Cares for You',
            quote: 'We carry burdens that belong on God’s shoulders alone. Throw every care upon Him in prayer, knowing that He is not a distant judge, but a Father who personally cares for you.',
            takeaway: 'Practical encouragement for daily trust under the cross.'
        },
        {
            id: '2pet_1_19', bookNum: 61, chapter: 1, verse: 19, endVerse: 21,
            ref: '2 Peter 1:19–21', collection: 'peter',
            workTitle: 'Commentary on 1 & 2 Peter and Jude (Lenker)',
            seasonTag: 'Transfiguration / Scripture',
            theme: 'A Lamp Shining in a Dark Place Until the Day Dawns',
            quote: 'The prophetic Word is no product of human ingenuity; holy men spoke from God as they were carried along by the Holy Spirit. Until Christ returns in glory, this Word is our sure lamp in a dark world.',
            takeaway: 'Affirms the Spirit-breathed reliability and clarity of Scripture.'
        },
        {
            id: 'jude_1_3', bookNum: 65, chapter: 1, verse: 3, endVerse: 3,
            ref: 'Jude 1:3', collection: 'peter',
            workTitle: 'Commentary on 1 & 2 Peter and Jude (Lenker)',
            seasonTag: 'Apostolic Faith',
            theme: 'Contend Earnestly for the Faith Once Delivered',
            quote: 'The Gospel is not something we invent anew in every age; it is the apostolic faith once for all delivered to the saints, which we guard with courage and gentleness.',
            takeaway: 'Calls believers to hold fast to the apostolic Gospel.'
        }
    ];

    // Fast lookup map: "bookNum_chapter_verse" -> [entry, ...]
    const lutherByVerseKey = new Map();
    const lutherByBookChap = new Map();
    LUTHER_ENTRIES.forEach((entry) => {
        const startV = entry.verse;
        const endV = entry.endVerse || entry.verse;
        for (let v = startV; v <= endV; v++) {
            const vk = `${entry.bookNum}_${entry.chapter}_${v}`;
            if (!lutherByVerseKey.has(vk)) lutherByVerseKey.set(vk, []);
            lutherByVerseKey.get(vk).push(entry);
        }
        const bcKey = `${entry.bookNum}_${entry.chapter}`;
        if (!lutherByBookChap.has(bcKey)) lutherByBookChap.set(bcKey, []);
        lutherByBookChap.get(bcKey).push(entry);
    });

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getEditor() {
        return document.getElementById('flowEditor') || document.getElementById('editor');
    }

    function showLutherToast(msg, durationMs = 2800) {
        let el = document.getElementById('lfLutherToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'lfLutherToast';
            el.style.cssText = 'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:2147483596;padding:7px 15px;border-radius:999px;font-family:Inter,sans-serif;font-size:12px;font-weight:700;background:#1e293b;color:#fff;box-shadow:0 8px 22px rgba(0,0,0,0.28);pointer-events:none;transition:opacity 0.18s;max-width:92vw;text-align:center;';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.style.opacity = '1';
        clearTimeout(el.__t);
        el.__t = setTimeout(() => { el.style.opacity = '0'; }, durationMs);
    }

    function getActiveVisibleRef() {
        try {
            const topBlk = typeof window.findTopVisibleVerseBlock === 'function' ? window.findTopVisibleVerseBlock() : null;
            if (topBlk && topBlk.dataset && topBlk.dataset.bookNum) {
                return {
                    bookNum: parseInt(topBlk.dataset.bookNum, 10) || 1,
                    chapter: parseInt(topBlk.dataset.chapterNum || '1', 10) || 1,
                    verse: parseInt(topBlk.dataset.verseNum || '1', 10) || 1
                };
            }
        } catch (e) {}
        return { bookNum: window.currentRenderedBookNum || 1, chapter: 1, verse: 1 };
    }

    /* =========================================================================
       2. STYLES, HEADER TOGGLE PILL (`Luther: Off/On`) & INLINE VERSE BADGES
       ========================================================================= */
    let isLutherBadgesEnabled = localStorage.getItem(STORAGE_BADGES_KEY) === 'true';

    function ensureLutherStyles() {
        if (document.getElementById('lfLutherInsightsStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfLutherInsightsStyles';
        st.textContent = `
            body.hide-luther-badges .lf-luther-inline-badge {
                display: none !important;
            }
            .lf-luther-inline-badge {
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
                background: linear-gradient(135deg, rgba(180, 83, 9, 0.16), rgba(153, 27, 27, 0.14));
                color: #92400e;
                border: 1px solid rgba(217, 119, 6, 0.65);
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
                transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.15s ease;
            }
            html.dark .lf-luther-inline-badge {
                background: linear-gradient(135deg, rgba(217, 119, 6, 0.25), rgba(185, 28, 28, 0.22));
                color: #fcd34d;
                border-color: rgba(251, 191, 36, 0.55);
            }
            .lf-luther-inline-badge:hover {
                transform: translateY(-1px) scale(1.03);
                background: linear-gradient(135deg, #b45309, #991b1b) !important;
                color: #ffffff !important;
                border-color: #b45309 !important;
                box-shadow: 0 4px 10px rgba(180, 83, 9, 0.28);
            }
            .lf-luther-hdr-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 5px 11px;
                border-radius: 9999px;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                user-select: none;
                transition: all 0.15s ease;
                border: 1.5px solid rgba(148, 163, 184, 0.45);
                background: rgba(255, 255, 255, 0.72);
                color: #334155;
                white-space: nowrap;
            }
            html.dark .lf-luther-hdr-pill {
                background: rgba(30, 41, 59, 0.72);
                color: #e2e8f0;
                border-color: rgba(148, 163, 184, 0.30);
            }
            .lf-luther-hdr-pill.is-on {
                background: linear-gradient(135deg, rgba(254, 243, 199, 0.95), rgba(254, 226, 226, 0.92));
                color: #92400e;
                border-color: rgba(217, 119, 6, 0.75);
                box-shadow: 0 2px 8px rgba(217, 119, 6, 0.18);
            }
            html.dark .lf-luther-hdr-pill.is-on {
                background: linear-gradient(135deg, rgba(120, 53, 15, 0.75), rgba(127, 29, 29, 0.65));
                color: #fde68a;
                border-color: rgba(251, 191, 36, 0.65);
            }
        `;
        document.head.appendChild(st);
    }

    function syncLutherHeaderPillUI() {
        const btn = document.getElementById('lfHeaderLutherToggleBtn');
        if (!btn) return;
        btn.classList.toggle('is-on', isLutherBadgesEnabled);
        btn.innerHTML = `<i class="fa-solid fa-landmark text-[10px] ${isLutherBadgesEnabled ? 'text-amber-600 dark:text-amber-300' : 'opacity-65'}"></i><span>Luther: ${isLutherBadgesEnabled ? 'On' : 'Off'}</span>`;
        document.body.classList.toggle('hide-luther-badges', !isLutherBadgesEnabled);
    }

    function toggleLutherInlineBadges(forceState = null) {
        isLutherBadgesEnabled = typeof forceState === 'boolean' ? forceState : !isLutherBadgesEnabled;
        try { localStorage.setItem(STORAGE_BADGES_KEY, String(isLutherBadgesEnabled)); } catch (e) {}
        syncLutherHeaderPillUI();
        decorateEditorWithLutherBadges();

        if (isLutherBadgesEnabled) {
            const ref = getActiveVisibleRef();
            const chapEntries = lutherByBookChap.get(`${ref.bookNum}_${ref.chapter}`) || [];
            if (chapEntries.length > 0) {
                showLutherToast(`Luther Insights ON — ${chapEntries.length} note${chapEntries.length === 1 ? '' : 's'} in ${BOOK_NAMES[ref.bookNum]} ${ref.chapter}`, 2400);
            } else {
                showLutherToast('Luther Insights ON — Badges appear on Genesis, Psalms, Gospels, Romans, Galatians & 1–2 Peter', 3400);
            }
        }
    }
    window.toggleLutherInlineBadges = toggleLutherInlineBadges;

    function decorateEditorWithLutherBadges() {
        ensureLutherStyles();
        const ed = getEditor();
        if (!ed || !ed.children || ed.children.length === 0) return;

        ed.querySelectorAll('.lf-luther-inline-badge').forEach((b) => b.remove());
        if (!isLutherBadgesEnabled) return;

        // Track last block per verse key so badge attaches cleanly at the end of the verse
        const lastBlockByKey = new Map();
        const children = ed.children;
        for (let i = 0; i < children.length; i++) {
            const ch = children[i];
            if (ch.tagName !== 'DIV') continue;
            if (ch.classList.contains('lex-chapter-banner') || ch.classList.contains('lex-thought-spacer')) continue;
            const ds = ch.dataset;
            if (!ds || !ds.bookNum || !ds.chapterNum || !ds.verseNum) continue;
            const key = `${ds.bookNum}_${ds.chapterNum}_${ds.verseNum}`;
            if (lutherByVerseKey.has(key)) {
                lastBlockByKey.set(key, ch);
            }
        }

        // Only attach one badge per Luther entry (on its starting verse) so multi-verse ranges don't repeat badges on every verse
        const shownEntryIds = new Set();
        lastBlockByKey.forEach((targetBlock, vKey) => {
            const entries = (lutherByVerseKey.get(vKey) || []).filter((e) => !shownEntryIds.has(e.id));
            if (!entries.length) return;
            entries.forEach((e) => shownEntryIds.add(e.id));

            const primary = entries[0];
            const col = COLLECTIONS[primary.collection] || COLLECTIONS.postil;
            const badge = document.createElement('span');
            badge.className = 'lf-luther-inline-badge';
            badge.contentEditable = 'false';
            badge.title = `Martin Luther (${col.short}): ${primary.theme} — Click to read excerpt`;
            badge.innerHTML = `<i class="fa-solid fa-landmark text-[9px]"></i><span>Luther · ${escapeHtml(col.short)}${entries.length > 1 ? ` (+${entries.length - 1})` : ''}</span>`;
            badge.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                openLutherInsightsModal({
                    bookNum: primary.bookNum,
                    chapter: primary.chapter,
                    verse: primary.verse,
                    focusEntryId: primary.id
                });
            });
            targetBlock.appendChild(badge);
        });
    }
    window.decorateEditorWithLutherBadges = decorateEditorWithLutherBadges;

    /* =========================================================================
       3. FULL PUBLIC-DOMAIN VOLUMES ENGINE (INDEXEDDB + INTERNET ARCHIVE OCR)
       ========================================================================= */
    const LUTHER_VOLUMES = [
        {
            id: 'galatians_full',
            iaId: 'commentaryonstpa00luthuoft',
            shortTitle: 'Galatians Commentary',
            fullTitle: "A Commentary on St. Paul's Epistle to the Galatians",
            edition: 'Classic English Translation (1810 Print · Public Domain)',
            badgeBg: 'rgba(190, 18, 60, 0.14)',
            badgeColor: '#be123c',
            accent: '#e11d48',
            description: 'Complete verse-by-verse exposition of Galatians: Law and Gospel, passive righteousness, justification by faith alone, and Christian liberty.'
        },
        {
            id: 'genesis_vol2',
            iaId: 'commentaryongene02luth',
            shortTitle: 'Genesis (Lenker Vol. 2)',
            fullTitle: 'Commentary on Genesis (Vol. 2: Sin & the Flood)',
            edition: 'Lenker Standard Edition (1910 · Public Domain)',
            badgeBg: 'rgba(13, 148, 136, 0.15)',
            badgeColor: '#0f766e',
            accent: '#0d9488',
            description: 'John Nicholas Lenker English translation of Luther’s lectures on Genesis (the Fall, Cain and Abel, Noah, and the Ark).'
        },
        {
            id: 'postil_gospels_v10',
            iaId: 'precioussacredwr10luth',
            shortTitle: 'Church Postil · Gospels',
            fullTitle: "Luther's Church Postil: Gospel Sermons (Vol. 10)",
            edition: 'Lenker Standard Edition (1903 · Public Domain)',
            badgeBg: 'rgba(180, 83, 9, 0.15)',
            badgeColor: '#b45309',
            accent: '#d97706',
            description: 'Full Church Year Gospel sermons translated by John Nicholas Lenker for preaching, lectionary study, and devotion.'
        },
        {
            id: 'postil_historic',
            iaId: 'drmartinluthersc00luth',
            shortTitle: 'Church Postil (Complete)',
            fullTitle: "Dr. Martin Luther's Church-Postil (Sermons on the Epistles & Gospels)",
            edition: 'New Market English Edition (1869 · Public Domain)',
            badgeBg: 'rgba(217, 119, 6, 0.15)',
            badgeColor: '#92400e',
            accent: '#b45309',
            description: 'Complete single-volume English Church Postil covering the historic Sundays and festivals of the Christian year.'
        },
        {
            id: 'philadelphia_vol1',
            iaId: 'worksofmartinlut01luth',
            shortTitle: 'Works Vol. 1 (1915)',
            fullTitle: 'Works of Martin Luther, Vol. 1 (Philadelphia / Holman Edition)',
            edition: 'Philadelphia Edition, Vol. 1 (1915 · U.S. Public Domain)',
            badgeBg: 'rgba(67, 56, 202, 0.14)',
            badgeColor: '#4338ca',
            accent: '#4f46e5',
            description: 'Includes the Ninety-Five Theses (1517), Treatise on Baptism, Treatise on Good Works (1520), and The Papacy at Rome.'
        },
        {
            id: 'philadelphia_vol2',
            iaId: 'worksofmartinlut02luth',
            shortTitle: 'Works Vol. 2 (1916)',
            fullTitle: 'Works of Martin Luther, Vol. 2 (Philadelphia / Holman Edition)',
            edition: 'Philadelphia Edition, Vol. 2 (1916 · U.S. Public Domain)',
            badgeBg: 'rgba(29, 78, 216, 0.14)',
            badgeColor: '#1d4ed8',
            accent: '#2563eb',
            description: 'Includes The Babylonian Captivity of the Church, The Freedom of a Christian, Open Letter to the Christian Nobility, and The Fourteen of Consolation.'
        }
    ];

    const VOL_DB_NAME = 'LexFlowLutherVolumesV1';
    const volMemCache = new Map(); // volId -> { sections: [{ title, paragraphs: [] }], totalChars }
    const volPendingLoads = new Map();

    function openLutherVolDb() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(VOL_DB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('volumes')) db.createObjectStore('volumes');
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = (e) => reject(e.target.error);
        });
    }

    async function volIdbGet(key) {
        try {
            const db = await openLutherVolDb();
            return await new Promise((resolve) => {
                const tx = db.transaction('volumes', 'readonly');
                const req = tx.objectStore('volumes').get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
        } catch (e) { return null; }
    }

    async function volIdbSet(key, val) {
        try {
            const db = await openLutherVolDb();
            return await new Promise((resolve) => {
                const tx = db.transaction('volumes', 'readwrite');
                tx.objectStore('volumes').put(val, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) { return false; }
    }

    // Parse full OCR plain text into clean readable sections & paragraphs
    function parseOcrBookIntoSections(rawText, volMeta) {
        let cleaned = String(rawText || '')
            .replace(/\r\n/g, '\n')
            .replace(/\f/g, '\n\n')
            // Rejoin words broken across OCR line wraps (e.g. "right-\neousness" -> "righteousness")
            .replace(/([a-zA-Z]{2,})-\n([a-zA-Z]{2,})/g, '$1$2');

        // Split into raw paragraphs on blank lines
        const rawParas = cleaned
            .split(/\n{2,}/)
            .map((p) => p.replace(/\s+/g, ' ').trim())
            .filter((p) => {
                if (p.length < 3) return false;
                // Skip pure page-number / scanner noise lines
                if (/^[\d\s\-–—\.\|ivxlcdmIVXLCDM]+$/.test(p) && p.length < 18) return false;
                if (/^Digitized by Google$/i.test(p)) return false;
                return true;
            });

        const headingRegex = /^(?:CHAPTER\s+[IVXLCDM0-9]+|CHAP\.\s*[IVXLCDM0-9]+|PART\s+[IVXLCDM0-9]+|SERMON\s+(?:ON|FOR|[IVXLCDM0-9]+)|TREATISE\s+ON|PREFACE|INTRODUCTION|ARGUMENT\s+OF|EPISTLE\s+TO|FIRST\s+SUNDAY|SECOND\s+SUNDAY|THIRD\s+SUNDAY|FOURTH\s+SUNDAY|CHRISTMAS|EPIPHANY|ASH\s+WEDNESDAY|PALM\s+SUNDAY|GOOD\s+FRIDAY|EASTER|ASCENSION|PENTECOST|TRINITY|THESIS\s+I\b|NINETY-FIVE\s+THESES|THE\s+FREEDOM\s+OF\s+A\s+CHRISTIAN|THE\s+BABYLONIAN\s+CAPTIVITY|A\s+TREATISE\s+ON\s+GOOD\s+WORKS|GALATIANS\s+CHAPTER\s+[IVXLCDM0-9]+|GENESIS\s+CHAPTER\s+[IVXLCDM0-9]+)/i;

        const sections = [];
        let curSec = { title: 'Front Matter & Opening', paragraphs: [] };

        for (let i = 0; i < rawParas.length; i++) {
            const p = rawParas[i];
            const isHeading = (p.length <= 115 && headingRegex.test(p)) ||
                              (p.length >= 8 && p.length <= 72 && p === p.toUpperCase() && /[A-Z]{4,}/.test(p) && !/\d{3,}/.test(p));

            if (isHeading && curSec.paragraphs.length >= 4) {
                sections.push(curSec);
                curSec = { title: p.slice(0, 95), paragraphs: [] };
            } else {
                curSec.paragraphs.push(p);
                // Keep each section comfortably sized (~26 paragraphs) for fast mobile & desktop rendering
                if (curSec.paragraphs.length >= 26) {
                    sections.push(curSec);
                    const nextNum = sections.length + 1;
                    const firstWords = p.split(/\s+/).slice(0, 6).join(' ');
                    curSec = { title: `Section ${nextNum} · ${firstWords}…`, paragraphs: [] };
                }
            }
        }
        if (curSec.paragraphs.length > 0) {
            sections.push(curSec);
        }

        if (sections.length === 0) {
            sections.push({
                title: volMeta.shortTitle,
                paragraphs: ['Text extracted from archive volume. Switch to Page Scans view above to inspect original pages.']
            });
        }

        return {
            volId: volMeta.id,
            sections,
            totalParagraphs: sections.reduce((s, sec) => s + sec.paragraphs.length, 0)
        };
    }

    async function loadFullLutherVolume(volId) {
        const volMeta = LUTHER_VOLUMES.find((v) => v.id === volId) || LUTHER_VOLUMES[0];
        if (volMemCache.has(volMeta.id)) return volMemCache.get(volMeta.id);

        const cached = await volIdbGet(`vol_parsed_${volMeta.id}`);
        if (cached && Array.isArray(cached.sections) && cached.sections.length > 0) {
            volMemCache.set(volMeta.id, cached);
            return cached;
        }

        if (volPendingLoads.has(volMeta.id)) return volPendingLoads.get(volMeta.id);

        const prom = (async () => {
            const iaId = volMeta.iaId;
            let rawTxt = null;

            // 1. Direct Internet Archive OCR text URL (CORS-enabled)
            try {
                const res = await fetch(`https://archive.org/download/${iaId}/${iaId}_djvu.txt`);
                if (res.ok) rawTxt = await res.text();
            } catch (e) {}

            // 2. Fallback: query Internet Archive Metadata API to locate exact .txt filename
            if (!rawTxt) {
                try {
                    const metaRes = await fetch(`https://archive.org/metadata/${iaId}`);
                    if (metaRes.ok) {
                        const meta = await metaRes.json();
                        const files = Array.isArray(meta.files) ? meta.files : [];
                        const txtFile = files.find((f) => f && f.name && f.name.endsWith('_djvu.txt')) ||
                                        files.find((f) => f && f.name && f.name.endsWith('.txt'));
                        if (txtFile && txtFile.name) {
                            const fRes = await fetch(`https://archive.org/download/${iaId}/${encodeURIComponent(txtFile.name)}`);
                            if (fRes.ok) rawTxt = await fRes.text();
                        }
                    }
                } catch (e) {}
            }

            if (!rawTxt || rawTxt.trim().length < 200) return null;

            const parsed = parseOcrBookIntoSections(rawTxt, volMeta);
            volMemCache.set(volMeta.id, parsed);
            await volIdbSet(`vol_parsed_${volMeta.id}`, parsed);
            return parsed;
        })();

        volPendingLoads.set(volMeta.id, prom);
        const result = await prom;
        volPendingLoads.delete(volMeta.id);
        return result;
    }

    /* =========================================================================
       4. LUTHER'S INSIGHTS STUDIO MODAL (VERSE INSIGHTS + FULL VOLUMES READER)
       ========================================================================= */
    const lutherModalState = {
        studioTab: 'excerpts', // 'excerpts' | 'volumes'
        filterMode: 'passage', // 'passage' | 'all' | collectionId
        searchQuery: '',
        bookNum: 1,
        chapter: 1,
        verse: 1,
        focusEntryId: null,
        // Full Volumes Reader state
        selectedVolId: 'galatians_full',
        volSectionIdx: 0,
        volSearchQuery: '',
        volViewMode: 'text' // 'text' | 'scans'
    };

    function highlightSearchTermsHtml(text, query) {
        const safe = escapeHtml(text);
        const q = String(query || '').trim();
        if (q.length < 2) return safe;
        try {
            const escapedRe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            return safe.replace(new RegExp(`(${escapedRe})`, 'gi'), '<mark class="bg-amber-200 dark:bg-amber-800/80 text-gray-900 dark:text-white px-0.5 rounded">$1</mark>');
        } catch (e) {
            return safe;
        }
    }

    function sendParagraphToClauseNotes(volMeta, sectionTitle, paragraphText) {
        const snippetHtml = `<div style="padding:8px 10px;border-left:3px solid ${volMeta.accent || '#b45309'};background:rgba(180,83,9,0.07);border-radius:4px;"><strong>🏛 Martin Luther — ${escapeHtml(volMeta.shortTitle)} (${escapeHtml(sectionTitle)}):</strong><br>“${escapeHtml(paragraphText)}”<div style="font-size:10px;opacity:0.75;margin-top:3px;">${escapeHtml(volMeta.edition)}</div></div>`;
        closeLutherInsightsModal();
        if (typeof window.addNoteToPassageClauseNotes === 'function') {
            window.addNoteToPassageClauseNotes(snippetHtml, { openDrawer: true });
        } else {
            const masterEd = document.getElementById('masterNoteEditor');
            if (masterEd) {
                masterEd.innerHTML += snippetHtml;
                if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
            }
        }
    }

    function ensureLutherModalDom() {
        let ov = document.getElementById('lfLutherInsightsOverlay');
        if (ov) return ov;
        ensureLutherStyles();

        ov = document.createElement('div');
        ov.id = 'lfLutherInsightsOverlay';
        ov.style.cssText = 'position:fixed;inset:0;z-index:2147483584;background:rgba(15,23,42,0.62);display:none;align-items:center;justify-content:center;padding:12px;font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif;';
        ov.innerHTML = `
            <div class="glass-panel w-full max-w-5xl h-[92vh] flex flex-col relative overflow-hidden bg-white dark:bg-zinc-900">
                <!-- Header -->
                <div class="px-5 py-3 bg-gradient-to-r from-amber-50/95 via-white/95 to-rose-50/95 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-b border-amber-200/80 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div class="flex items-center space-x-3">
                        <div class="p-2 rounded-xl text-white shadow-sm" style="background:linear-gradient(135deg,#b45309,#991b1b);">
                            <i class="fa-solid fa-landmark text-sm"></i>
                        </div>
                        <div>
                            <div class="flex items-center flex-wrap gap-2">
                                <h3 class="text-base font-bold text-gray-900 dark:text-white">Martin Luther’s Works &amp; Postils</h3>
                                <span id="lfLutherContextBadge" class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">Genesis 1</span>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">Public Domain</span>
                            </div>
                            <p class="text-xs text-gray-600 dark:text-gray-300 mt-0.5">Verse-indexed insights &amp; full readable public-domain volumes (Lenker Edition, Galatians &amp; Philadelphia Vols. 1–2)</p>
                        </div>
                    </div>
                    <div class="flex items-center flex-wrap gap-2">
                        <!-- Primary Studio Mode Tabs: Curated Verse Insights vs. Full Volumes Reader -->
                        <div class="flex items-center bg-gray-200/80 dark:bg-zinc-800 p-1 rounded-xl border border-gray-300/70 dark:border-zinc-700">
                            <button type="button" id="lfLutherStudioTab_excerpts" class="px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5">
                                <i class="fa-solid fa-quote-left text-[10px]"></i>
                                <span>Verse Insights</span>
                            </button>
                            <button type="button" id="lfLutherStudioTab_volumes" class="px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5">
                                <i class="fa-solid fa-book-open text-[10px]"></i>
                                <span>Full Volumes Reader</span>
                            </button>
                        </div>
                        <button type="button" id="lfLutherModalBadgeToggle" class="px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer"></button>
                        <button type="button" id="lfLutherCloseBtn" class="text-gray-400 hover:text-red-500 dark:hover:text-gray-200 text-lg font-bold px-2 py-1 rounded transition cursor-pointer" title="Close (Esc)">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                </div>

                <!-- Sub-Bar 1: Excerpts Filter & Search Bar (Shown when studioTab === 'excerpts') -->
                <div id="lfLutherExcerptsSubBar" class="px-5 py-2.5 bg-white/90 dark:bg-zinc-900/95 border-b border-gray-200/80 dark:border-zinc-800 space-y-2 shrink-0">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center flex-wrap gap-1.5 text-xs" id="lfLutherFilterPills">
                            <button type="button" data-luth-filter="passage" class="px-3 py-1 rounded-xl font-bold transition cursor-pointer">This Chapter</button>
                            <button type="button" data-luth-filter="all" class="px-3 py-1 rounded-xl font-bold transition cursor-pointer">All Passages (${LUTHER_ENTRIES.length})</button>
                            <button type="button" data-luth-filter="postil" class="px-2.5 py-1 rounded-xl font-bold transition cursor-pointer">Church Postils</button>
                            <button type="button" data-luth-filter="genesis" class="px-2.5 py-1 rounded-xl font-bold transition cursor-pointer">Genesis</button>
                            <button type="button" data-luth-filter="psalms" class="px-2.5 py-1 rounded-xl font-bold transition cursor-pointer">Psalms</button>
                            <button type="button" data-luth-filter="galatians" class="px-2.5 py-1 rounded-xl font-bold transition cursor-pointer">Galatians</button>
                            <button type="button" data-luth-filter="peter" class="px-2.5 py-1 rounded-xl font-bold transition cursor-pointer">1–2 Peter &amp; Jude</button>
                            <button type="button" data-luth-filter="treatises" class="px-2.5 py-1 rounded-xl font-bold transition cursor-pointer">Vols. 1–3 Treatises</button>
                        </div>
                        <div class="relative min-w-[210px] flex-1 sm:flex-initial">
                            <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-amber-600 text-xs"></i>
                            <input type="text" id="lfLutherSearchInput" placeholder="Search faith, baptism, cross, grace..." class="select-text w-full pl-8 pr-7 py-1.5 rounded-xl bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-white border border-gray-300 dark:border-zinc-700 text-xs outline-none focus:border-amber-500">
                        </div>
                    </div>
                </div>

                <!-- Sub-Bar 2: Full Volumes Reader Toolbar (Shown when studioTab === 'volumes') -->
                <div id="lfLutherVolumesSubBar" class="hidden px-5 py-2.5 bg-white/95 dark:bg-zinc-900/95 border-b border-gray-200/80 dark:border-zinc-800 space-y-2 shrink-0">
                    <!-- Volume Picker Pills -->
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center flex-wrap gap-1.5 text-xs" id="lfLutherVolPills">
                            ${LUTHER_VOLUMES.map((v) => `
                                <button type="button" data-luth-vol="${v.id}" class="px-2.5 py-1 rounded-xl font-bold transition cursor-pointer">${escapeHtml(v.shortTitle)}</button>
                            `).join('')}
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button type="button" id="lfVolModeTextBtn" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer">Clean Text</button>
                            <button type="button" id="lfVolModeScansBtn" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer">Page Scans</button>
                        </div>
                    </div>
                    <!-- Chapter / Section TOC + In-Volume Search -->
                    <div id="lfVolNavRow" class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-zinc-800 text-xs">
                        <div class="flex items-center gap-1.5 flex-1 min-w-[240px]">
                            <button type="button" id="lfVolPrevSecBtn" class="glass-control px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer">&larr; Prev</button>
                            <select id="lfVolSectionSelect" class="glass-control flex-1 min-w-[160px] max-w-md px-2.5 py-1 text-xs font-bold text-gray-800 dark:text-gray-100 outline-none cursor-pointer"></select>
                            <button type="button" id="lfVolNextSecBtn" class="glass-control px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer">Next &rarr;</button>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <div class="relative min-w-[190px]">
                                <i class="fa-solid fa-magnifying-glass absolute left-2.5 top-2 text-amber-600 text-[11px]"></i>
                                <input type="text" id="lfVolSearchInput" placeholder="Search inside this volume..." class="select-text w-full pl-7 pr-6 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-white border border-gray-300 dark:border-zinc-700 text-xs outline-none focus:border-amber-500">
                            </div>
                            <button type="button" id="lfVolAddSelectionBtn" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs transition cursor-pointer flex items-center space-x-1" title="Highlight any text in the volume below and click to add it to Clause Notes">
                                <i class="fa-solid fa-highlighter text-[10px]"></i>
                                <span>Add Selection to Clause Notes</span>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Results / Reader Body -->
                <div id="lfLutherBody" class="flex-1 p-5 overflow-y-auto custom-scrollbar space-y-3.5 bg-gray-50/75 dark:bg-zinc-900/75 relative"></div>

                <!-- Footer -->
                <div class="px-5 py-2.5 bg-gray-50/95 dark:bg-zinc-900/95 border-t border-gray-200/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600 dark:text-gray-400 shrink-0">
                    <div id="lfLutherFooterCredits">
                        <strong>Public-Domain Editions:</strong>
                        Lenker Standard Edition (1903–1910) &bull; Commentary on Galatians &bull; Philadelphia Edition Vols. 1–2 (1915–1916) via Internet Archive
                    </div>
                    <button type="button" id="lfLutherFooterCloseBtn" class="px-4 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs cursor-pointer">Done</button>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        ov.addEventListener('click', (e) => { if (e.target === ov) closeLutherInsightsModal(); });
        ov.querySelector('#lfLutherCloseBtn').addEventListener('click', closeLutherInsightsModal);
        ov.querySelector('#lfLutherFooterCloseBtn').addEventListener('click', closeLutherInsightsModal);

        // Studio top tab switchers
        ov.querySelector('#lfLutherStudioTab_excerpts').addEventListener('click', () => {
            lutherModalState.studioTab = 'excerpts';
            renderLutherInsightsModal();
        });
        ov.querySelector('#lfLutherStudioTab_volumes').addEventListener('click', () => {
            lutherModalState.studioTab = 'volumes';
            renderLutherInsightsModal();
        });

        ov.querySelector('#lfLutherModalBadgeToggle').addEventListener('click', () => {
            toggleLutherInlineBadges();
            renderLutherInsightsModal();
        });

        // Excerpt filters
        ov.querySelectorAll('[data-luth-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                lutherModalState.filterMode = btn.getAttribute('data-luth-filter');
                lutherModalState.focusEntryId = null;
                renderLutherInsightsModal();
            });
        });

        ov.querySelector('#lfLutherSearchInput').addEventListener('input', (e) => {
            lutherModalState.searchQuery = e.target.value || '';
            if (lutherModalState.searchQuery.trim() && lutherModalState.filterMode === 'passage') {
                lutherModalState.filterMode = 'all';
            }
            renderLutherInsightsModal();
        });

        // Full Volume Reader controls
        ov.querySelectorAll('[data-luth-vol]').forEach((btn) => {
            btn.addEventListener('click', () => {
                lutherModalState.selectedVolId = btn.getAttribute('data-luth-vol');
                lutherModalState.volSectionIdx = 0;
                lutherModalState.volSearchQuery = '';
                const vInp = document.getElementById('lfVolSearchInput');
                if (vInp) vInp.value = '';
                renderLutherInsightsModal();
            });
        });

        ov.querySelector('#lfVolModeTextBtn').addEventListener('click', () => {
            lutherModalState.volViewMode = 'text';
            renderLutherInsightsModal();
        });
        ov.querySelector('#lfVolModeScansBtn').addEventListener('click', () => {
            lutherModalState.volViewMode = 'scans';
            renderLutherInsightsModal();
        });

        ov.querySelector('#lfVolPrevSecBtn').addEventListener('click', () => {
            if (lutherModalState.volSectionIdx > 0) {
                lutherModalState.volSectionIdx--;
                renderFullVolumeReaderBody();
            }
        });
        ov.querySelector('#lfVolNextSecBtn').addEventListener('click', () => {
            const cached = volMemCache.get(lutherModalState.selectedVolId);
            if (cached && lutherModalState.volSectionIdx + 1 < cached.sections.length) {
                lutherModalState.volSectionIdx++;
                renderFullVolumeReaderBody();
            }
        });
        ov.querySelector('#lfVolSectionSelect').addEventListener('change', (e) => {
            lutherModalState.volSectionIdx = parseInt(e.target.value, 10) || 0;
            renderFullVolumeReaderBody();
        });

        let volSearchTimer = 0;
        ov.querySelector('#lfVolSearchInput').addEventListener('input', (e) => {
            lutherModalState.volSearchQuery = e.target.value || '';
            clearTimeout(volSearchTimer);
            volSearchTimer = setTimeout(() => renderFullVolumeReaderBody(), 180);
        });

        ov.querySelector('#lfVolAddSelectionBtn').addEventListener('click', () => {
            const sel = window.getSelection ? window.getSelection().toString().trim() : '';
            if (!sel) {
                showLutherToast('Highlight any sentence or paragraph in the reader first, then click Add Selection!', 2800);
                return;
            }
            const volMeta = LUTHER_VOLUMES.find((v) => v.id === lutherModalState.selectedVolId) || LUTHER_VOLUMES[0];
            const cached = volMemCache.get(volMeta.id);
            const secTitle = (cached && cached.sections[lutherModalState.volSectionIdx])
                ? cached.sections[lutherModalState.volSectionIdx].title
                : volMeta.shortTitle;
            sendParagraphToClauseNotes(volMeta, secTitle, sel);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.style.display === 'flex') closeLutherInsightsModal();
        });

        return ov;
    }

    async function renderFullVolumeReaderBody() {
        const body = document.getElementById('lfLutherBody');
        if (!body) return;

        const volMeta = LUTHER_VOLUMES.find((v) => v.id === lutherModalState.selectedVolId) || LUTHER_VOLUMES[0];
        const navRow = document.getElementById('lfVolNavRow');
        if (navRow) {
            navRow.style.display = lutherModalState.volViewMode === 'scans' ? 'none' : 'flex';
        }

        // Mode B: Original Page Scans (Internet Archive BookReader iframe)
        if (lutherModalState.volViewMode === 'scans') {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                body.innerHTML = `
                    <div class="p-6 rounded-2xl bg-white dark:bg-zinc-800 border border-amber-300 dark:border-zinc-700 text-center space-y-3">
                        <div class="text-sm font-bold text-gray-900 dark:text-white"><i class="fa-solid fa-plane text-amber-600 mr-1.5"></i>You are currently offline</div>
                        <p class="text-xs text-gray-500 dark:text-gray-400">Original Page Scans stream from Internet Archive and require an internet connection. Switch back to <strong>Clean Text</strong> to read your cached offline copy.</p>
                        <button type="button" id="lfVolOfflineBackTextBtn" class="px-4 py-1.5 rounded-xl bg-amber-700 text-white text-xs font-bold cursor-pointer">Switch to Clean Text Reader</button>
                    </div>
                `;
                body.querySelector('#lfVolOfflineBackTextBtn')?.addEventListener('click', () => {
                    lutherModalState.volViewMode = 'text';
                    renderLutherInsightsModal();
                });
                return;
            }
            body.innerHTML = `
                <div class="flex flex-col h-full min-h-[420px] rounded-2xl overflow-hidden border border-amber-300/70 dark:border-zinc-700 bg-white dark:bg-zinc-950">
                    <div class="px-4 py-2 bg-amber-50/90 dark:bg-zinc-800 border-b border-amber-200/70 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                            <strong class="text-gray-900 dark:text-white">${escapeHtml(volMeta.fullTitle)}</strong>
                            <span class="text-gray-500 dark:text-gray-400 ml-2">${escapeHtml(volMeta.edition)}</span>
                        </div>
                        <a href="https://archive.org/details/${volMeta.iaId}" target="_blank" rel="noopener noreferrer" class="text-amber-700 dark:text-amber-300 font-bold hover:underline">Open on Internet Archive &nearr;</a>
                    </div>
                    <iframe src="https://archive.org/embed/${volMeta.iaId}" class="w-full flex-1 border-0" allowfullscreen title="${escapeHtml(volMeta.fullTitle)}"></iframe>
                </div>
            `;
            return;
        }

        // Mode A: Clean Text Reader (fetched & cached in IndexedDB)
        body.innerHTML = `
            <div class="p-10 text-center space-y-2.5">
                <div class="text-sm font-bold text-amber-800 dark:text-amber-300">
                    <i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading full public-domain volume: <strong>${escapeHtml(volMeta.fullTitle)}</strong>…
                </div>
                <p class="text-xs text-gray-500 dark:text-gray-400">
                    Downloading full text from Internet Archive and caching locally in your browser so future opens are instant.
                </p>
            </div>
        `;

        const loaded = await loadFullLutherVolume(volMeta.id);
        if (lutherModalState.studioTab !== 'volumes' || lutherModalState.selectedVolId !== volMeta.id) return;

        if (!loaded || !loaded.sections || !loaded.sections.length) {
            body.innerHTML = `
                <div class="p-6 rounded-2xl bg-white dark:bg-zinc-800 border border-amber-300 dark:border-zinc-700 text-center space-y-3">
                    <div class="text-sm font-bold text-gray-900 dark:text-white">Could not fetch plain text right now (offline or rate-limited).</div>
                    <p class="text-xs text-gray-500 dark:text-gray-400">You can still view the scanned pages directly or open the volume on Internet Archive:</p>
                    <div class="flex items-center justify-center gap-2">
                        <button type="button" id="lfVolFallbackScansBtn" class="px-3.5 py-1.5 rounded-xl bg-amber-700 text-white text-xs font-bold cursor-pointer">Switch to Page Scans View</button>
                        <a href="https://archive.org/details/${volMeta.iaId}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1.5 rounded-xl bg-gray-200 dark:bg-zinc-700 text-gray-800 dark:text-white text-xs font-bold">Open on Archive.org &nearr;</a>
                    </div>
                </div>
            `;
            body.querySelector('#lfVolFallbackScansBtn')?.addEventListener('click', () => {
                lutherModalState.volViewMode = 'scans';
                renderLutherInsightsModal();
            });
            return;
        }

        const q = lutherModalState.volSearchQuery.trim();
        const secSel = document.getElementById('lfVolSectionSelect');
        if (secSel) {
            secSel.innerHTML = loaded.sections.map((s, idx) =>
                `<option value="${idx}">${idx + 1}/${loaded.sections.length} · ${escapeHtml(s.title)}</option>`
            ).join('');
            lutherModalState.volSectionIdx = Math.max(0, Math.min(loaded.sections.length - 1, lutherModalState.volSectionIdx));
            secSel.value = String(lutherModalState.volSectionIdx);
        }

        const prevBtn = document.getElementById('lfVolPrevSecBtn');
        const nextBtn = document.getElementById('lfVolNextSecBtn');
        if (prevBtn) {
            prevBtn.disabled = lutherModalState.volSectionIdx <= 0;
            prevBtn.style.opacity = lutherModalState.volSectionIdx <= 0 ? '0.45' : '1';
        }
        if (nextBtn) {
            nextBtn.disabled = lutherModalState.volSectionIdx + 1 >= loaded.sections.length;
            nextBtn.style.opacity = lutherModalState.volSectionIdx + 1 >= loaded.sections.length ? '0.45' : '1';
        }

        // If user typed an in-volume search query, show matching paragraphs across the entire book!
        if (q.length >= 2) {
            const qLow = q.toLowerCase();
            const hits = [];
            for (let sIdx = 0; sIdx < loaded.sections.length; sIdx++) {
                const sec = loaded.sections[sIdx];
                for (let pIdx = 0; pIdx < sec.paragraphs.length; pIdx++) {
                    const pTxt = sec.paragraphs[pIdx];
                    if (pTxt.toLowerCase().includes(qLow)) {
                        hits.push({ sIdx, secTitle: sec.title, pTxt });
                        if (hits.length >= 60) break;
                    }
                }
                if (hits.length >= 60) break;
            }

            body.innerHTML = `
                <div class="p-3 rounded-xl bg-amber-50/90 dark:bg-zinc-800 border border-amber-300/70 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>Found <strong>${hits.length}${hits.length >= 60 ? '+' : ''}</strong> matching passages for <strong>“${escapeHtml(q)}”</strong> in <em>${escapeHtml(volMeta.shortTitle)}</em></span>
                    <button type="button" id="lfVolClearSearchBtn" class="px-2.5 py-1 rounded-lg bg-amber-700 text-white font-bold text-[11px] cursor-pointer">Clear Search &amp; Return to Chapter</button>
                </div>
                ${hits.length === 0 ? '<div class="p-8 text-center text-xs text-gray-500">No matches found in this volume. Try a shorter keyword.</div>' : hits.map((h, i) => `
                    <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 space-y-2 shadow-2xs">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-[11px] font-bold text-amber-800 dark:text-amber-300">Section ${h.sIdx + 1}: ${escapeHtml(h.secTitle)}</span>
                            <div class="flex items-center gap-1.5">
                                <button type="button" data-vol-hit-note="${i}" class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800 transition cursor-pointer">+ Clause Note</button>
                                <button type="button" data-vol-hit-open="${h.sIdx}" class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200 dark:border-indigo-800 transition cursor-pointer">Read in Context &rarr;</button>
                            </div>
                        </div>
                        <p class="font-serif text-[15px] leading-relaxed text-gray-900 dark:text-gray-100 select-text">${highlightSearchTermsHtml(h.pTxt, q)}</p>
                    </div>
                `).join('')}
            `;
            body.querySelector('#lfVolClearSearchBtn')?.addEventListener('click', () => {
                lutherModalState.volSearchQuery = '';
                const vInp = document.getElementById('lfVolSearchInput');
                if (vInp) vInp.value = '';
                renderFullVolumeReaderBody();
            });
            body.querySelectorAll('[data-vol-hit-open]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    lutherModalState.volSectionIdx = parseInt(btn.getAttribute('data-vol-hit-open'), 10) || 0;
                    lutherModalState.volSearchQuery = '';
                    const vInp = document.getElementById('lfVolSearchInput');
                    if (vInp) vInp.value = '';
                    renderFullVolumeReaderBody();
                });
            });
            body.querySelectorAll('[data-vol-hit-note]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const idx = parseInt(btn.getAttribute('data-vol-hit-note'), 10);
                    const h = hits[idx];
                    if (h) sendParagraphToClauseNotes(volMeta, h.secTitle, h.pTxt);
                });
            });
            return;
        }

        // Standard Section Reading View
        const sec = loaded.sections[lutherModalState.volSectionIdx] || loaded.sections[0];
        body.scrollTop = 0;
        body.innerHTML = `
            <div class="max-w-3xl mx-auto p-5 sm:p-7 rounded-2xl bg-white dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-xs space-y-4">
                <div class="pb-3 border-b border-amber-200/80 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <div class="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">${escapeHtml(volMeta.fullTitle)}</div>
                        <h4 class="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white mt-0.5">${escapeHtml(sec.title)}</h4>
                    </div>
                    <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                        Section ${lutherModalState.volSectionIdx + 1} of ${loaded.sections.length}
                    </span>
                </div>

                <div class="space-y-3.5 font-serif text-[16px] leading-[1.85] text-gray-900 dark:text-gray-100 select-text">
                    ${sec.paragraphs.map((p, pIdx) => `
                        <div class="group relative pr-24 rounded-lg hover:bg-amber-50/45 dark:hover:bg-zinc-900/60 px-2 py-1 -mx-2 transition">
                            <p>${escapeHtml(p)}</p>
                            <button type="button" data-sec-para-note="${pIdx}"
                                    class="opacity-70 group-hover:opacity-100 absolute right-1.5 top-1.5 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/80 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 font-sans text-[10.5px] font-bold border border-emerald-200 dark:border-emerald-800 transition cursor-pointer"
                                    title="Add this paragraph to Exegetical Clause Notes">
                                + Clause Note
                            </button>
                        </div>
                    `).join('')}
                </div>

                <div class="pt-4 border-t border-gray-200 dark:border-zinc-700 flex items-center justify-between text-xs font-sans">
                    <button type="button" id="lfVolBottomPrevBtn" class="glass-control px-3.5 py-1.5 font-bold text-amber-800 dark:text-amber-300 cursor-pointer" ${lutherModalState.volSectionIdx <= 0 ? 'disabled style="opacity:0.45;"' : ''}>&larr; Previous Section</button>
                    <span class="text-[11px] text-gray-500 dark:text-gray-400">${escapeHtml(volMeta.edition)}</span>
                    <button type="button" id="lfVolBottomNextBtn" class="glass-control px-3.5 py-1.5 font-bold text-amber-800 dark:text-amber-300 cursor-pointer" ${lutherModalState.volSectionIdx + 1 >= loaded.sections.length ? 'disabled style="opacity:0.45;"' : ''}>Next Section &rarr;</button>
                </div>
            </div>
        `;

        body.querySelectorAll('[data-sec-para-note]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-sec-para-note'), 10);
                const pTxt = sec.paragraphs[idx];
                if (pTxt) sendParagraphToClauseNotes(volMeta, sec.title, pTxt);
            });
        });

        body.querySelector('#lfVolBottomPrevBtn')?.addEventListener('click', () => {
            if (lutherModalState.volSectionIdx > 0) {
                lutherModalState.volSectionIdx--;
                renderFullVolumeReaderBody();
            }
        });
        body.querySelector('#lfVolBottomNextBtn')?.addEventListener('click', () => {
            if (lutherModalState.volSectionIdx + 1 < loaded.sections.length) {
                lutherModalState.volSectionIdx++;
                renderFullVolumeReaderBody();
            }
        });
    }

    function renderLutherInsightsModal() {
        const ov = ensureLutherModalDom();
        const { studioTab, filterMode, searchQuery, bookNum, chapter, focusEntryId } = lutherModalState;
        const bName = BOOK_NAMES[bookNum] || 'Bible';

        const ctxBadge = document.getElementById('lfLutherContextBadge');
        if (ctxBadge) ctxBadge.textContent = `${bName} ${chapter}`;

        // Sync top studio tabs
        const tabEx = document.getElementById('lfLutherStudioTab_excerpts');
        const tabVol = document.getElementById('lfLutherStudioTab_volumes');
        if (tabEx) {
            tabEx.className = studioTab === 'excerpts'
                ? 'px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 bg-amber-700 text-white shadow-xs'
                : 'px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 text-gray-700 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-zinc-700';
        }
        if (tabVol) {
            tabVol.className = studioTab === 'volumes'
                ? 'px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 bg-amber-700 text-white shadow-xs'
                : 'px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 text-gray-700 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-zinc-700';
        }

        const exBar = document.getElementById('lfLutherExcerptsSubBar');
        const volBar = document.getElementById('lfLutherVolumesSubBar');
        if (exBar) exBar.classList.toggle('hidden', studioTab !== 'excerpts');
        if (volBar) volBar.classList.toggle('hidden', studioTab !== 'volumes');

        const badgeToggle = document.getElementById('lfLutherModalBadgeToggle');
        if (badgeToggle) {
            badgeToggle.className = isLutherBadgesEnabled
                ? 'px-3 py-1.5 rounded-xl text-xs font-bold border bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-400 cursor-pointer'
                : 'px-3 py-1.5 rounded-xl text-xs font-bold border bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-zinc-700 cursor-pointer';
            badgeToggle.innerHTML = `<i class="fa-solid fa-tag mr-1"></i>Badges: ${isLutherBadgesEnabled ? 'On' : 'Off'}`;
        }

        // If user selected the Full Volumes Reader tab, render the full volume reader!
        if (studioTab === 'volumes') {
            ov.querySelectorAll('[data-luth-vol]').forEach((btn) => {
                const isSel = btn.getAttribute('data-luth-vol') === lutherModalState.selectedVolId;
                btn.className = isSel
                    ? 'px-3 py-1 rounded-xl font-bold transition cursor-pointer bg-amber-700 text-white shadow-sm'
                    : 'px-2.5 py-1 rounded-xl font-bold transition cursor-pointer bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-amber-100 dark:hover:bg-zinc-700';
            });
            const tBtn = document.getElementById('lfVolModeTextBtn');
            const sBtn = document.getElementById('lfVolModeScansBtn');
            if (tBtn) {
                tBtn.className = lutherModalState.volViewMode === 'text'
                    ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer bg-indigo-600 text-white'
                    : 'px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300';
            }
            if (sBtn) {
                sBtn.className = lutherModalState.volViewMode === 'scans'
                    ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer bg-indigo-600 text-white'
                    : 'px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300';
            }
            renderFullVolumeReaderBody();
            return;
        }

        ov.querySelectorAll('[data-luth-filter]').forEach((btn) => {
            const val = btn.getAttribute('data-luth-filter');
            const active = val === filterMode;
            btn.className = active
                ? 'px-3 py-1 rounded-xl font-bold transition cursor-pointer bg-amber-700 text-white shadow-sm'
                : 'px-2.5 py-1 rounded-xl font-bold transition cursor-pointer bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-amber-100 dark:hover:bg-zinc-700';
        });

        const q = searchQuery.trim().toLowerCase();
        let filtered = LUTHER_ENTRIES.filter((entry) => {
            if (q) {
                const hay = `${entry.ref} ${entry.theme} ${entry.quote} ${entry.takeaway} ${entry.seasonTag} ${entry.workTitle}`.toLowerCase();
                return hay.includes(q);
            }
            if (filterMode === 'passage') {
                return entry.bookNum === bookNum && entry.chapter === chapter;
            }
            if (filterMode === 'all') return true;
            return entry.collection === filterMode;
        });

        if (focusEntryId) {
            filtered.sort((a, b) => (a.id === focusEntryId ? -1 : (b.id === focusEntryId ? 1 : 0)));
        }

        const body = document.getElementById('lfLutherBody');
        if (!body) return;

        if (!filtered.length) {
            const bookMatches = LUTHER_ENTRIES.filter((e) => e.bookNum === bookNum);
            body.innerHTML = `
                <div class="p-6 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200 dark:border-zinc-700 text-center space-y-3">
                    <div class="text-sm font-bold text-gray-800 dark:text-gray-100">
                        No indexed excerpt for <strong>${escapeHtml(bName)} ${chapter}</strong> in the quick index.
                    </div>
                    <p class="text-xs text-gray-500 dark:text-gray-400 max-w-lg mx-auto">
                        ${bookMatches.length > 0
                            ? `We have ${bookMatches.length} indexed passage${bookMatches.length === 1 ? '' : 's'} in <strong>${escapeHtml(bName)}</strong>, or you can open the <strong>Full Volumes Reader</strong> tab to read and search the complete public-domain volumes inside LexFlow.`
                            : `Browse all ${LUTHER_ENTRIES.length} indexed excerpts or switch to the <strong>Full Volumes Reader</strong> tab to read the complete public-domain volumes directly inside LexFlow.`}
                    </p>
                    <div class="flex items-center justify-center flex-wrap gap-2 pt-1">
                        ${bookMatches.length > 0 ? `<button type="button" id="lfLutherShowBookBtn" class="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer">Show All ${escapeHtml(bName)} Notes (${bookMatches.length})</button>` : ''}
                        <button type="button" id="lfLutherShowAllBtn" class="px-3.5 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer">Browse All ${LUTHER_ENTRIES.length} Excerpts</button>
                        <button type="button" id="lfLutherOpenFullVolBtn" class="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">Open Full Volumes Reader &rarr;</button>
                    </div>
                </div>
            `;
            body.querySelector('#lfLutherShowBookBtn')?.addEventListener('click', () => {
                lutherModalState.filterMode = 'all';
                lutherModalState.searchQuery = bName;
                const inp = document.getElementById('lfLutherSearchInput');
                if (inp) inp.value = bName;
                renderLutherInsightsModal();
            });
            body.querySelector('#lfLutherShowAllBtn')?.addEventListener('click', () => {
                lutherModalState.filterMode = 'all';
                lutherModalState.searchQuery = '';
                const inp = document.getElementById('lfLutherSearchInput');
                if (inp) inp.value = '';
                renderLutherInsightsModal();
            });
            body.querySelector('#lfLutherOpenFullVolBtn')?.addEventListener('click', () => {
                lutherModalState.studioTab = 'volumes';
                renderLutherInsightsModal();
            });
            return;
        }

        const volByCollection = {
            galatians: 'galatians_full',
            genesis: 'genesis_vol2',
            postil: 'postil_gospels_v10',
            treatises: 'philadelphia_vol1'
        };

        body.innerHTML = filtered.map((entry) => {
            const col = COLLECTIONS[entry.collection] || COLLECTIONS.postil;
            const isFocused = entry.id === focusEntryId;
            const targetVolId = volByCollection[entry.collection] || 'galatians_full';
            return `
                <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border ${isFocused ? 'border-amber-500 ring-2 ring-amber-400/60' : 'border-gray-200/90 dark:border-zinc-700'} shadow-xs space-y-2.5" style="border-left:4px solid ${col.borderColor};">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center flex-wrap gap-2">
                            <span class="font-extrabold text-sm text-gray-900 dark:text-white">${escapeHtml(entry.ref)}</span>
                            <span class="px-2 py-0.5 rounded-full text-[10.5px] font-bold" style="background:${col.badgeBg};color:${col.badgeColor};">${escapeHtml(col.short)}</span>
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 dark:bg-zinc-900 text-gray-600 dark:text-gray-300">${escapeHtml(entry.seasonTag)}</span>
                        </div>
                        <div class="flex items-center flex-wrap gap-1.5">
                            <button type="button" data-luth-read-vol="${targetVolId}" class="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/70 hover:bg-amber-700 hover:text-white text-amber-800 dark:text-amber-300 text-[11px] font-bold border border-amber-300 dark:border-amber-800 transition cursor-pointer" title="Open the full public-domain volume inside LexFlow">
                                <i class="fa-solid fa-book-open mr-1"></i>Read Full Volume
                            </button>
                            <button type="button" data-luth-note="${entry.id}" class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800 transition cursor-pointer" title="Add this Luther excerpt to Clause Notes for the active passage range">
                                <i class="fa-solid fa-note-sticky mr-1"></i>Add to Clause Notes
                            </button>
                            <button type="button" data-luth-jump="${entry.id}" class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200 dark:border-indigo-800 transition cursor-pointer" title="Jump straight to ${escapeHtml(entry.ref)} in LexFlow">
                                Scripture &rarr;
                            </button>
                        </div>
                    </div>

                    <div class="text-xs font-bold text-amber-900 dark:text-amber-300">${escapeHtml(entry.theme)}</div>

                    <blockquote class="p-3 rounded-xl bg-amber-50/65 dark:bg-zinc-900/90 border border-amber-200/70 dark:border-zinc-700 font-serif text-[14.5px] leading-relaxed text-gray-900 dark:text-gray-100 italic">
                        “${escapeHtml(entry.quote)}”
                    </blockquote>

                    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600 dark:text-gray-300">
                        <div><strong class="text-gray-800 dark:text-gray-100">Study Note:</strong> ${escapeHtml(entry.takeaway)}</div>
                        <span class="text-[10.5px] font-semibold opacity-75 shrink-0">${escapeHtml(entry.workTitle)}</span>
                    </div>
                </div>
            `;
        }).join('');

        body.querySelectorAll('[data-luth-read-vol]').forEach((btn) => {
            btn.addEventListener('click', () => {
                lutherModalState.selectedVolId = btn.getAttribute('data-luth-read-vol') || 'galatians_full';
                lutherModalState.studioTab = 'volumes';
                lutherModalState.volViewMode = 'text';
                renderLutherInsightsModal();
            });
        });

        body.querySelectorAll('[data-luth-jump]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-luth-jump');
                const entry = LUTHER_ENTRIES.find((e) => e.id === id);
                if (!entry) return;
                closeLutherInsightsModal();
                if (typeof window.lfAllowExplicitNavigation === 'function') window.lfAllowExplicitNavigation(4500);
                if (typeof window.scrollToPassageInDocument === 'function') {
                    window.scrollToPassageInDocument({
                        bookNum: entry.bookNum,
                        chapter: entry.chapter,
                        startVerse: entry.verse,
                        endVerse: entry.endVerse || entry.verse
                    }, true);
                }
            });
        });

        body.querySelectorAll('[data-luth-note]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-luth-note');
                const entry = LUTHER_ENTRIES.find((e) => e.id === id);
                if (!entry) return;
                const snippetHtml = `<div style="padding:8px 10px;border-left:3px solid #b45309;background:rgba(180,83,9,0.07);border-radius:4px;"><strong>🏛 Martin Luther on ${escapeHtml(entry.ref)} (${escapeHtml(entry.workTitle)}):</strong><br>“${escapeHtml(entry.quote)}”</div>`;
                closeLutherInsightsModal();
                if (typeof window.addNoteToPassageClauseNotes === 'function') {
                    window.addNoteToPassageClauseNotes(snippetHtml, {
                        preferredVerse: entry.verse,
                        openDrawer: true
                    });
                } else {
                    const masterEd = document.getElementById('masterNoteEditor');
                    if (masterEd) {
                        masterEd.innerHTML += snippetHtml;
                        if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
                    }
                }
            });
        });
    }

    function openLutherInsightsModal(opts = {}) {
        const ref = (opts.bookNum && opts.chapter)
            ? { bookNum: parseInt(opts.bookNum, 10), chapter: parseInt(opts.chapter, 10), verse: parseInt(opts.verse || 1, 10) }
            : getActiveVisibleRef();

        lutherModalState.bookNum = ref.bookNum;
        lutherModalState.chapter = ref.chapter;
        lutherModalState.verse = ref.verse;
        lutherModalState.focusEntryId = opts.focusEntryId || null;

        if (opts.studioTab) {
            lutherModalState.studioTab = opts.studioTab;
        } else if (opts.volumeId) {
            lutherModalState.studioTab = 'volumes';
            lutherModalState.selectedVolId = opts.volumeId;
        } else {
            lutherModalState.studioTab = 'excerpts';
        }

        if (opts.filterMode) {
            lutherModalState.filterMode = opts.filterMode;
        } else if (opts.focusEntryId) {
            lutherModalState.filterMode = 'passage';
        } else {
            const hasChap = lutherByBookChap.has(`${ref.bookNum}_${ref.chapter}`);
            lutherModalState.filterMode = hasChap ? 'passage' : 'all';
        }

        const ov = ensureLutherModalDom();
        ov.style.display = 'flex';
        renderLutherInsightsModal();
    }

    function closeLutherInsightsModal() {
        const ov = document.getElementById('lfLutherInsightsOverlay');
        if (ov) ov.style.display = 'none';
    }

    window.openLutherInsightsModal = openLutherInsightsModal;
    window.closeLutherInsightsModal = closeLutherInsightsModal;
    window.loadFullLutherVolume = loadFullLutherVolume;
    window.LUTHER_VOLUMES = LUTHER_VOLUMES;

    /* =========================================================================
       4. HEADER PILL (`Luther: Off/On`), SIDEBAR, CONTEXT MENU & WELS HOOKS
       ========================================================================= */
    function injectLutherHeaderPill() {
        ensureLutherStyles();
        if (document.getElementById('lfHeaderLutherToggleBtn')) {
            syncLutherHeaderPillUI();
            return;
        }

        // Find the header container holding `CF Tags: Off` or `OT→NT: Off`
        const hdrButtons = Array.from(document.querySelectorAll('header button'));
        const cfOrOtBtn = hdrButtons.find((b) => /(?:CF\s*Tags|OT\s*(?:→|-in-|-)\s*NT)\s*:\s*(?:On|Off)/i.test((b.textContent || '').trim()));
        if (!cfOrOtBtn || !cfOrOtBtn.parentElement) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'lfHeaderLutherToggleBtn';
        btn.className = 'lf-luther-hdr-pill';
        btn.title = 'Toggle Martin Luther Public-Domain Commentary & Postil Badges on Verses (Lenker Edition, Galatians & Vols. 1–3)';
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleLutherInlineBadges();
        });

        cfOrOtBtn.parentElement.insertBefore(btn, cfOrOtBtn);
        syncLutherHeaderPillUI();
    }

    function injectLutherSidebarAndContextMenu() {
        // 1. Devotional Sidebar Button (right below 365-Day Bible Plan)
        const plan365Btn = document.getElementById('sidebarBible365PlanBtn') || document.getElementById('sidebarLiturgicalPlanBtn');
        if (plan365Btn && plan365Btn.parentElement && !document.getElementById('sidebarLutherInsightsBtn')) {
            const sBtn = document.createElement('button');
            sBtn.type = 'button';
            sBtn.id = 'sidebarLutherInsightsBtn';
            sBtn.className = 'glass-control w-full text-amber-800 dark:text-amber-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
            sBtn.title = "Open Martin Luther's Public-Domain Commentaries & Church Postils (Lenker Edition, Galatians & Vols. 1–3)";
            sBtn.innerHTML = `
                <span class="flex items-center space-x-2.5">
                    <i class="fa-solid fa-landmark text-amber-600 w-4 text-center"></i>
                    <span>Luther’s Insights</span>
                </span>
                <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">Postils</span>
            `;
            sBtn.addEventListener('click', () => openLutherInsightsModal());
            plan365Btn.parentElement.appendChild(sBtn);
        }

        // 2. Right-Click Context Menu Item
        const ctxMenu = document.getElementById('contextMenu');
        if (ctxMenu && !document.getElementById('ctxItemLutherInsights')) {
            const item = document.createElement('div');
            item.id = 'ctxItemLutherInsights';
            item.className = 'ctx-item text-amber-700 dark:text-amber-300 font-semibold';
            item.innerHTML = '<i class="fa-solid fa-landmark text-xs"></i><span>Luther’s Insights (Lenker / Postils)</span>';
            item.addEventListener('click', () => {
                if (typeof window.hideContextMenu === 'function') window.hideContextMenu();
                const blk = (typeof rightClickedBlock !== 'undefined' && rightClickedBlock) ||
                            (typeof lastSelectedBlock !== 'undefined' && lastSelectedBlock) ||
                            (typeof window.findTopVisibleVerseBlock === 'function' && window.findTopVisibleVerseBlock());
                if (blk && blk.dataset && blk.dataset.bookNum) {
                    openLutherInsightsModal({
                        bookNum: parseInt(blk.dataset.bookNum, 10),
                        chapter: parseInt(blk.dataset.chapterNum || '1', 10),
                        verse: parseInt(blk.dataset.verseNum || '1', 10)
                    });
                } else {
                    openLutherInsightsModal();
                }
            });
            ctxMenu.insertBefore(item, ctxMenu.firstChild);
        }
    }

    function hookWelsLiturgicalModalButton() {
        const tryInjectWelsHeaderBtn = () => {
            const modal = document.getElementById('welsLiturgicalModal');
            if (!modal || modal.querySelector('#welsLutherPostilBtn')) return;
            const todayBtn = modal.querySelector('#litJumpTodayBtn');
            if (!todayBtn || !todayBtn.parentElement) return;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'welsLutherPostilBtn';
            btn.className = 'px-3 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5';
            btn.title = "Open Luther's Church Postil Sermons & Public-Domain Commentaries";
            btn.innerHTML = '<i class="fa-solid fa-landmark text-xs"></i><span>Luther’s Postils</span>';
            btn.addEventListener('click', () => {
                if (typeof window.closeLiturgicalPlanModal === 'function') window.closeLiturgicalPlanModal();
                openLutherInsightsModal({ filterMode: 'postil' });
            });
            todayBtn.parentElement.insertBefore(btn, todayBtn);
        };

        tryInjectWelsHeaderBtn();
        if (typeof MutationObserver !== 'undefined') {
            let t = 0;
            const mo = new MutationObserver(() => {
                if (t) return;
                t = setTimeout(() => { t = 0; tryInjectWelsHeaderBtn(); }, 200);
            });
            mo.observe(document.body, { childList: true, subtree: true });
        }
    }

    function bootLutherInsights() {
        ensureLutherStyles();
        injectLutherHeaderPill();
        injectLutherSidebarAndContextMenu();
        hookWelsLiturgicalModalButton();
        decorateEditorWithLutherBadges();

        // Re-inject header pill if lexflow-fix.js / lexflow-church-fathers.js renders header pills slightly later
        setTimeout(() => {
            injectLutherHeaderPill();
            injectLutherSidebarAndContextMenu();
            decorateEditorWithLutherBadges();
        }, 700);
        setTimeout(() => {
            injectLutherHeaderPill();
            injectLutherSidebarAndContextMenu();
            decorateEditorWithLutherBadges();
        }, 1800);

        window.addEventListener('lexflow:bookRendered', () => {
            setTimeout(decorateEditorWithLutherBadges, 75);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootLutherInsights, 360));
    } else {
        setTimeout(bootLutherInsights, 360);
    }
})();
