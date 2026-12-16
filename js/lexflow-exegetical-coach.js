/* ============================================================================
 * LexFlow Exegetical Coach & Interactive Grammar Decision Helper
 * (js/lexflow-exegetical-coach.js)
 *
 * Bridges raw grammatical labels (Construct, Genitive, Participle, Stems,
 * Imperatives, Datives, Articles) to plain-English exegetical meaning:
 *   1. Just-in-Time "Unpack This" pills in Side-by-Side Hover & Right-Click Popover
 *   2. Interactive "Exegetical Decision Helper" Modal with "How to Test It"
 *      diagnostics & 1-Click "Add to Clause Notes"
 *   3. Layer 3 Upgrade for Grammar Companion ("What English Hides",
 *      Famous "Aha!" Verses with 1-Click Jump, and "Watch Out!" Guardrails)
 *   4. Auto-Detected "Key Grammar Patterns" Scanner for Chapter Briefing
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfExegeticalCoachLoaded) return;
    window.__lfExegeticalCoachLoaded = true;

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

    /* =========================================================================
       THE "BIG 7" EXEGETICAL WORKHORSE LIBRARY (OT HEBREW & NT GREEK)
       ========================================================================= */
    const COACH_TOPICS = {
        construct: {
            id: 'construct',
            shortLabel: 'OT Construct',
            badgeColor: '#0d9488',
            testament: 'OT Hebrew',
            title: 'Hebrew Construct Chains (Unpacking the "Of")',
            subtitle: 'Two or more Hebrew nouns fused into one conceptual unit (sĕmîḵût) where the first "leans" on the last.',
            layQuestion: 'What does the word "of" actually mean in this Hebrew phrase?',
            blindSpot: 'English flattens almost every Hebrew construct chain into the single word "of"—hiding whether the phrase expresses a vivid descriptive quality ("holy mountain"), who performs vs. receives an action ("love of the LORD"), source, material, or a superlative ("Song of Songs"). It also hides that definiteness ("the") flows backward from the final noun to the whole chain.',
            options: [
                {
                    id: 'attr',
                    name: 'Descriptive / Adjectival (Quality)',
                    tag: 'Very Common',
                    summary: 'The second noun acts like an adjective describing the character of the first (Hebrew has few adjectives!).',
                    test: 'Try turning the second noun into an adjective before the first: does "holy mountain" fit better than "mountain of holiness"?',
                    example: 'הַר־קָדְשִׁי ("mountain of my holiness" → "my holy mountain", Ps 2:6) · אִישׁ דָּמִים ("man of bloods" → "bloodthirsty man", Ps 5:6)',
                    paraphraseCue: 'Descriptive quality: "[adjective] [head noun]"'
                },
                {
                    id: 'obj',
                    name: 'Objective (Receiver of the Action)',
                    tag: 'High Impact',
                    summary: 'The first noun implies an action, and the second noun is the object receiving that action.',
                    test: 'Turn the first noun into a verb: is the second noun RECEIVING that action? (e.g., someone fears the LORD).',
                    example: 'יִרְאַת יְהוָה ("fear of the LORD" → "reverent awe toward the LORD", Prov 1:7)',
                    paraphraseCue: 'Objective: "[action] directed toward [second noun]"'
                },
                {
                    id: 'subj',
                    name: 'Subjective (Doer of the Action)',
                    tag: 'High Impact',
                    summary: 'The first noun implies an action, and the second noun is the actor performing it.',
                    test: 'Turn the first noun into a verb: is the second noun DOING that action? (e.g., the LORD loves Israel).',
                    example: 'אַהֲבַת יְהוָה ("love of the LORD" → "the LORD\'s love for Israel", 1 Kgs 10:9)',
                    paraphraseCue: 'Subjective: "[second noun] actively [verb]s"'
                },
                {
                    id: 'source',
                    name: 'Source / Origin ("Coming From")',
                    tag: 'Common',
                    summary: 'The second noun names the authoritative source or origin of the first.',
                    test: 'Replace "of" with "coming from" or "spoken/given by": does that clarify the authority behind the phrase?',
                    example: 'דְּבַר־יְהוָה ("word of the LORD" → "the word coming from the LORD", Jer 1:4)',
                    paraphraseCue: 'Source: "[first noun] coming from [second noun]"'
                },
                {
                    id: 'poss',
                    name: 'Possession / Belonging',
                    tag: 'Baseline',
                    summary: 'The final noun owns, governs, or stands in personal/family relationship with the first.',
                    test: 'Does adding "\'s" ("the king\'s house", "the LORD\'s temple") capture the whole point cleanly?',
                    example: 'בֵּית הַמֶּלֶךְ ("the king\'s palace", 1 Kgs 9:1) · בְּנֵי יִשְׂרָאֵל ("the sons/people of Israel")',
                    paraphraseCue: 'Possession: "[second noun]\'s [first noun]"'
                },
                {
                    id: 'material',
                    name: 'Material / Content ("Made Of / Filled With")',
                    tag: 'Common',
                    summary: 'The second noun specifies what the first is constructed out of or filled with.',
                    test: 'Try replacing "of" with "made of" or "filled with."',
                    example: 'לֻחֹת אֶבֶן ("tablets of stone" → "stone tablets", Exod 31:18)',
                    paraphraseCue: 'Material/Content: "[first noun] made of / full of [second noun]"'
                },
                {
                    id: 'superlative',
                    name: 'Superlative ("The Greatest / Most...")',
                    tag: 'Idiomatic',
                    summary: 'A singular construct noun paired with the plural of the same noun expresses the supreme degree.',
                    test: 'Is the same word repeated in singular + plural (e.g., "King of kings", "Song of songs")?',
                    example: 'קֹדֶשׁ הַקָּדָשִׁים ("the Most Holy Place", Exod 26:33) · שִׁיר הַשִּׁירִים ("the finest song", Song 1:1)',
                    paraphraseCue: 'Superlative: "the supreme / most [noun]"'
                },
                {
                    id: 'apposition',
                    name: 'Appositional / Participle-in-Construct',
                    tag: 'Identity',
                    summary: 'Either the second noun names the first ("river of Euphrates"), or a participle in construct names a settled group ("dwellers of the land").',
                    test: 'Does the second noun simply rename the first, OR does a participle + noun identify a settled group/character?',
                    example: 'נְהַר־פְּרָת ("the Euphrates River", Gen 15:18) · אֹהֲבֵי שְׁמֶךָ ("those who love your name", Ps 5:11)',
                    paraphraseCue: 'Identity/Apposition: "[head], namely [second noun]"'
                }
            ],
            ahaVerses: [
                { ref: 'Psalm 2:6', book: 19, chap: 2, verse: 6, note: 'הַר־קָדְשִׁי ("mountain of my holiness") — the suffix "my" attaches at the end but governs the whole chain: "my holy mountain."' },
                { ref: 'Proverbs 1:7', book: 20, chap: 1, verse: 7, note: 'יִרְאַת יְהוָה ("fear of the LORD") — classic Objective Construct: YHWH is the object of reverent awe, not the one afraid.' },
                { ref: 'Isaiah 2:3', book: 23, chap: 2, verse: 3, note: 'בֵּית אֱלֹהֵי יַעֲקֹב — a 3-noun construct cascade ("the house of the God of Jacob") binding worship directly to covenant history.' },
                { ref: 'Esther 8:15', book: 17, chap: 8, verse: 15, note: 'עֲטֶרֶת זָהָב גְּדוֹלָה — the feminine adjective "great" skips masculine "gold" and modifies feminine "crown": "a great golden crown."' },
                { ref: 'Psalm 3:1', book: 19, chap: 3, verse: 1, note: 'מִזְמוֹר לְדָוִד — Hebrew breaks the construct with לְ ("of/for") to keep it indefinite ("A psalm of David") instead of "The psalm of David."' }
            ],
            guardrails: [
                'Definiteness flows backward: a construct noun NEVER takes "the" (הַ־). Look at the LAST noun in the chain—if it is definite (article, suffix, or proper name), the whole chain is definite.',
                'Adjectives and possessive suffixes sit at the END of the chain. Check gender and number to tell whether an adjective describes the first noun or the last noun.',
                'Don\'t default to ownership ("X belongs to Y") when Hebrew is painting a vivid quality ("man of deceit" = "deceitful man").'
            ]
        },

        genitive: {
            id: 'genitive',
            shortLabel: 'NT Genitive',
            badgeColor: '#4f46e5',
            testament: 'NT Greek',
            title: 'Greek Genitives (Unpacking the "Of")',
            subtitle: 'Greek\'s "describing & connecting" case—carrying over a dozen distinct nuances that English flattens into "of."',
            layQuestion: 'How does this Genitive noun ("of ___") actually relate to the word it modifies?',
            blindSpot: 'English almost always renders the Greek Genitive with the single word "of." Yet in the New Testament, the difference between "faith IN Christ" (Objective) and "the faithfulness OF Christ" (Subjective), or "temple OF his body" (Apposition: "the temple, which IS his body"), can unlock an entire paragraph.',
            options: [
                {
                    id: 'subj',
                    name: 'Subjective Genitive (The Doer)',
                    tag: 'Theological Key',
                    summary: 'The Genitive noun is the actor performing the action implied by the head noun.',
                    test: 'Turn the head noun into a verb: is the Genitive noun DOING that action? (e.g., "Christ loves us").',
                    example: 'ἡ ἀγάπη τοῦ Χριστοῦ ("Christ\'s love for us controls us", 2 Cor 5:14)',
                    paraphraseCue: 'Subjective: "[Genitive noun] does [action]"'
                },
                {
                    id: 'obj',
                    name: 'Objective Genitive (The Receiver)',
                    tag: 'Theological Key',
                    summary: 'The Genitive noun is the target receiving the action implied by the head noun.',
                    test: 'Turn the head noun into a verb: is the Genitive noun RECEIVING that action? (e.g., "trusting IN Christ", "knowing God").',
                    example: 'πίστις Ἰησοῦ Χριστοῦ ("faith in Jesus Christ" [Obj.] vs. "faithfulness of Christ" [Subj.], Gal 2:16)',
                    paraphraseCue: 'Objective: "[action] directed toward [Genitive noun]"'
                },
                {
                    id: 'attr',
                    name: 'Descriptive / Attributive (Quality)',
                    tag: 'Very Common',
                    summary: 'The Genitive characterizes the head noun like a rich, emphatic adjective.',
                    test: 'Try converting the Genitive into an adjective: does "sinful body" or "glorious riches" capture the force?',
                    example: 'τὸ σῶμα τῆς ἁμαρτίας ("the body of sin" → "sinful body", Rom 6:6) · ὁ κριτὴς τῆς ἀδικίας ("unrighteous judge", Luke 18:6)',
                    paraphraseCue: 'Descriptive: "[adjective quality] [head noun]"'
                },
                {
                    id: 'source',
                    name: 'Source / Origin ("Coming From")',
                    tag: 'Common',
                    summary: 'The Genitive names the giver or source out of which the head noun originates.',
                    test: 'Try replacing "of" with "that comes from" or "given by."',
                    example: 'δικαιοσύνη θεοῦ ("the righteousness that comes from God", Rom 1:17; Phil 3:9; 2 Pet 1:1)',
                    paraphraseCue: 'Source: "[head noun] given by / coming from [Genitive noun]"'
                },
                {
                    id: 'apposition',
                    name: 'Apposition ("Namely / Which Is")',
                    tag: 'Metaphor Key',
                    summary: 'The Genitive explains or defines the exact identity of the head noun—especially in metaphors!',
                    test: 'Try replacing "of" with "namely" or "which is": does the second noun define what the metaphor actually is?',
                    example: 'τοῦ ναοῦ τοῦ σώματος αὐτοῦ ("the temple, which is his body", John 2:21) · "breastplate of righteousness" (= righteousness IS the breastplate, Eph 6:14)',
                    paraphraseCue: 'Apposition: "[head noun], namely / which is [Genitive noun]"'
                },
                {
                    id: 'poss',
                    name: 'Possession / Relationship',
                    tag: 'Baseline',
                    summary: 'Expresses ownership, family relationship, or allegiance.',
                    test: 'Does simple "\'s" or "belonging to" express the natural meaning cleanly?',
                    example: 'δοῦλος καὶ ἀπόστολος Ἰησοῦ Χριστοῦ ("a slave and apostle belonging to Jesus Christ", 2 Pet 1:1)',
                    paraphraseCue: 'Possession: "[head noun] belonging to [Genitive noun]"'
                },
                {
                    id: 'plenary',
                    name: 'Plenary Genitive (Intentionally Both!)',
                    tag: 'Nuanced',
                    summary: 'Sometimes an author (especially John or Paul) deliberately leaves both Subjective and Objective senses echoing together.',
                    test: 'Does the immediate context speak of BOTH God\'s love for us AND our love for God?',
                    example: 'ἡ ἀγάπη τοῦ θεοῦ ("the love of God" perfected in the believer, 1 John 2:5)',
                    paraphraseCue: 'Plenary: holds BOTH "[Genitive]\'s action" and "action toward [Genitive]" together'
                },
                {
                    id: 'gen_abs',
                    name: 'Genitive Absolute (Background Scene)',
                    tag: 'Narrative Frame',
                    summary: 'A Genitive noun/pronoun paired with a Genitive participle sets the background stage for the main clause.',
                    test: 'Is a Genitive noun/pronoun sitting right beside a Genitive participle? Translate it as a background clause ("While / After he was speaking...").',
                    example: 'ἔτι αὐτοῦ λαλοῦντος ("While he was still speaking...", Matt 17:5)',
                    paraphraseCue: 'Genitive Absolute: "While / After [Genitive subject] was [participle]..."'
                }
            ],
            ahaVerses: [
                { ref: 'Galatians 2:16', book: 48, chap: 2, verse: 16, note: 'διὰ πίστεως Ἰησοῦ Χριστοῦ — the most famous Subjective vs. Objective Genitive discussion in NT studies ("faith in Christ" vs. "Christ\'s faithfulness").' },
                { ref: '2 Corinthians 5:14', book: 47, chap: 5, verse: 14, note: 'ἡ ἀγάπη τοῦ Χριστοῦ — Subjective Genitive: the next line ("one died for all") proves it is Christ\'s love for us that compels Paul.' },
                { ref: 'John 2:21', book: 43, chap: 2, verse: 21, note: 'τοῦ ναοῦ τοῦ σώματος αὐτοῦ — Genitive of Apposition: "the temple, which is his body."' },
                { ref: 'Romans 6:6', book: 45, chap: 6, verse: 6, note: 'τὸ σῶμα τῆς ἁμαρτίας — Descriptive Genitive: "the body dominated by sin / sinful body."' },
                { ref: '2 Peter 1:1', book: 61, chap: 1, verse: 1, note: 'ἐν δικαιοσύνῃ τοῦ θεοῦ ἡμῶν καὶ σωτῆρος Ἰησοῦ Χριστοῦ — combines a Source/Possessive Genitive with a Granville Sharp Christological title!' }
            ],
            guardrails: [
                'Grammar alone rarely settles Subjective vs. Objective—the surrounding 3–5 verses ALWAYS have the deciding vote.',
                'Watch out for Genitives after metaphors ("helmet of salvation", "seal of the Spirit"): they are very often Appositional ("salvation IS the helmet").',
                'Remember that certain Greek prepositions (ἐκ, ἀπό, διά, περί, ὑπέρ) automatically require the Genitive case as part of their grammar.'
            ]
        },

        participle: {
            id: 'participle',
            shortLabel: 'Participles',
            badgeColor: '#0284c7',
            testament: 'OT & NT',
            title: 'Participles ("How This -ing Word Connects")',
            subtitle: 'Verbal adjectives that either name a person/group ("the one who...") or explain HOW, WHEN, or WHY the main verb happens.',
            layQuestion: 'Is this participle naming someone ("the one who...") or explaining how/when/why the main verb happens?',
            blindSpot: 'English translations often split participles into separate main sentences ("Go and make disciples") or flat "-ing" phrases, obscuring which verb is the actual command and how the participle fuels it (by means of, while, after, because, or even though).',
            options: [
                {
                    id: 'subst',
                    name: 'Substantival ("The One Who..." — Identity)',
                    tag: 'Check "The"',
                    summary: 'Acts like a noun to define a person or group by their ongoing characteristic action.',
                    test: 'In Greek, does it have a definite article ("the")? In Hebrew, is it in construct ("dwellers of...")? If yes, it likely names a person/group.',
                    example: 'πᾶς ὁ πιστεύων ("everyone who believes", John 3:16) · τοῦ καλέσαντος ἡμᾶς ("the one who called us", 2 Pet 1:3)',
                    paraphraseCue: 'Identity: "the one who [verb]s"'
                },
                {
                    id: 'means',
                    name: 'Means ("By Doing...")',
                    tag: 'High Impact',
                    summary: 'Explains the practical method or instrument by which the main verb is carried out.',
                    test: 'Ask "HOW is the main verb accomplished?" Try inserting "by [verb]-ing."',
                    example: 'σπουδὴν πᾶσαν παρεισενέγκαντες ("supply... by applying all diligence", 2 Pet 1:5) · Eph 5:18–19 ("be filled... by speaking/singing")',
                    paraphraseCue: 'Means: "[main verb] BY [participle]-ing"'
                },
                {
                    id: 'temporal',
                    name: 'Time ("While / After Doing...")',
                    tag: 'Common',
                    summary: 'Sets the timing relative to the main verb: Present participle = "while" (same time); Aorist participle = usually "after" (prior).',
                    test: 'Does "while..." (Present) or "after..." (Aorist) connect cleanly to the main action?',
                    example: 'ἀποφυγόντες ("after escaping from the corruption...", 2 Pet 1:4)',
                    paraphraseCue: 'Time: "While / After [participle]-ing, [main verb]"'
                },
                {
                    id: 'cause',
                    name: 'Cause ("Because...")',
                    tag: 'Common',
                    summary: 'Gives the reason or motivation behind the main verb.',
                    test: 'Try starting the phrase with "because..."—does it explain WHY the subject acted?',
                    example: 'δίκαιος ὢν ("because Joseph was a righteous man, he resolved...", Matt 1:19)',
                    paraphraseCue: 'Cause: "Because [subject] [participle], [main verb]"'
                },
                {
                    id: 'attendant',
                    name: 'Attendant Circumstance (Shares the Command)',
                    tag: 'Imperative Link',
                    summary: 'An Aorist participle right before an Aorist Imperative (or indicative) shares the urgency/command of the main verb.',
                    test: 'Is an Aorist participle sitting right before a command? Both actions work together, with the Imperative as the centerpiece.',
                    example: 'πορευθέντες οὖν μαθητεύσατε ("Going therefore, make disciples!" — "make disciples" is the main command, Matt 28:19)',
                    paraphraseCue: 'Attendant: "[participle] and [main command]" (focus stays on main verb)'
                },
                {
                    id: 'concessive',
                    name: 'Concessive ("Even Though / Although...")',
                    tag: 'Contrast',
                    summary: 'Highlights an unexpected contrast or tension with the main verb.',
                    test: 'Does the main verb happen IN SPITE OF the participle? Try "even though..."',
                    example: 'γνόντες τὸν θεὸν οὐχ ὡς θεὸν ἐδόξασαν ("even though they knew God, they did not honor him", Rom 1:21)',
                    paraphraseCue: 'Concessive: "Even though [participle], [main verb]"'
                }
            ],
            ahaVerses: [
                { ref: 'Matthew 28:19', book: 40, chap: 28, verse: 19, note: 'One main command ("make disciples" — Imperative) surrounded by three participles ("going", "baptizing", "teaching") showing how it happens.' },
                { ref: 'Ephesians 5:18', book: 49, chap: 5, verse: 18, note: '"Be filled with the Spirit" (v18) is followed by five participles in vv19–21 ("speaking", "singing", "making melody", "giving thanks", "submitting").' },
                { ref: '2 Peter 1:4', book: 61, chap: 1, verse: 4, note: 'ἀποφυγόντες (Aorist Participle) — "after escaping from the corruption that is in the world."' },
                { ref: 'Romans 1:21', book: 45, chap: 1, verse: 21, note: 'γνόντες τὸν θεόν — Concessive Participle: "although they knew God, they did not glorify him as God."' },
                { ref: 'John 3:16', book: 43, chap: 3, verse: 16, note: 'πᾶς ὁ πιστεύων — Articular Substantival Participle: "everyone who believes" (defined by ongoing faith).' }
            ],
            guardrails: [
                'Greek participles do NOT carry fixed past/present/future tense on their own—they express aspect relative to the main verb.',
                'Always check whether the Greek article ("the") is attached! An article usually signals a Substantival ("the one who...") or Adjectival participle rather than an adverbial one.',
                'In Hebrew, active participles often express continuous/ongoing action ("YHWH is guarding...") or a permanent role/occupation ("shepherd", "creator").'
            ]
        },

        verb_stems: {
            id: 'verb_stems',
            shortLabel: 'Verbs & Stems',
            badgeColor: '#7c3aed',
            testament: 'OT & NT',
            title: 'Greek Verb Aspect & Hebrew Verb Stems (Binyanim)',
            subtitle: 'How Greek portrays an action (snapshot vs. video vs. lasting result) and how Hebrew stems shift causation, intensity, or reflexivity.',
            layQuestion: 'Why did the biblical author choose THIS verb tense/aspect or Hebrew stem?',
            blindSpot: 'English verbs mainly tell you WHEN something happened (past, present, future). Greek verbs emphasize HOW the writer views the action (summary snapshot, unfolding process, or completed event with lasting results). Hebrew verb stems (Qal, Niphal, Piel, Hiphil, Hithpael) pack whole English helper phrases ("caused to...", "did to himself") into a single verb.',
            options: [
                {
                    id: 'grk_aorist',
                    name: 'Greek Aorist (Summary / Whole-Event Snapshot)',
                    tag: 'NT Greek',
                    summary: 'Views the action as a complete whole from the outside—the default storyline tense in Greek.',
                    test: 'Does the author simply state the event as a whole fact without zooming into its duration?',
                    example: 'ὁ λόγος σὰρξ ἐγένετο ("the Word became flesh", John 1:14)',
                    paraphraseCue: 'Aorist: views the action as a complete whole (default summary)'
                },
                {
                    id: 'grk_pres_impf',
                    name: 'Greek Present / Imperfect (Unfolding Video / Habit)',
                    tag: 'NT Greek',
                    summary: 'Zooms INSIDE the action to show ongoing process, repeated habit, or vivid immediacy.',
                    test: 'Try reading it as "keeps on [verb]-ing" or "was continually [verb]-ing"—does that fit the context?',
                    example: 'οὐχ ἁμαρτάνει ("does not keep on practicing sin as a lifestyle", 1 John 3:9)',
                    paraphraseCue: 'Present/Imperfect: ongoing process, habit, or vivid scene'
                },
                {
                    id: 'grk_perfect',
                    name: 'Greek Perfect (Past Action, Present Lasting Result)',
                    tag: 'NT High Signal',
                    summary: 'A completed past action whose results are still firmly in effect right now!',
                    test: 'Ask: "What completed event in the past has created a permanent state that STILL stands today?"',
                    example: 'Τετέλεσται ("It stands finished!", John 19:30) · Γέγραπται ("It stands written!", Matt 4:4)',
                    paraphraseCue: 'Perfect: completed in the past AND still in effect right now'
                },
                {
                    id: 'heb_hiphil',
                    name: 'Hebrew Hiphil Stem (Causative — "Caused To...")',
                    tag: 'OT Hebrew',
                    summary: 'Shows the subject causing someone or something else to perform the root action.',
                    test: 'Compare the Qal root ("to know", "to lie down") with Hiphil ("to make known", "to make lie down").',
                    example: 'יַרְבִּיצֵנִי ("He MAKES me lie down in green pastures", Ps 23:2) · הוֹדִיעֵנִי ("MAKE me know", Ps 25:4)',
                    paraphraseCue: 'Hiphil (Causative): "[subject] causes [object] to [root action]"'
                },
                {
                    id: 'heb_piel',
                    name: 'Hebrew Piel Stem (Factitive / Intensive / Repeated)',
                    tag: 'OT Hebrew',
                    summary: 'Frequently expresses making something into a state ("make holy" = sanctify), repeated effort, or heightened force.',
                    test: 'Check the BDB lexicon: does Piel turn an adjective/state into "make X" or intensify the Qal root ("break" → "shatter")?',
                    example: 'וְשִׁנַּנְתָּם ("teach them diligently / impress them repeatedly", Deut 6:7) · שִׁבֵּר ("shatters", Ps 46:9)',
                    paraphraseCue: 'Piel: factitive ("makes X") or heightened/repeated action'
                },
                {
                    id: 'heb_niphal_hithpael',
                    name: 'Hebrew Niphal (Passive) / Hithpael (Reflexive)',
                    tag: 'OT Hebrew',
                    summary: 'Niphal turns the action passive or middle ("was healed"); Hithpael shows reflexive ("humbled himself") or intimate reciprocal action ("walked back and forth with God").',
                    test: 'Is the subject receiving the action (Niphal), acting on themselves (Hithpael), or interacting back-and-forth?',
                    example: 'וַיִּתְהַלֵּךְ חֲנוֹךְ אֶת־הָאֱלֹהִים ("Enoch walked intimately with God", Gen 5:24) · 2 Chr 7:14 ("humble themselves")',
                    paraphraseCue: 'Niphal/Hithpael: passive / reflexive / intimate reciprocal action'
                },
                {
                    id: 'heb_inf_abs',
                    name: 'Hebrew Infinitive Absolute + Finite Verb ("Surely!")',
                    tag: 'OT Emphatic',
                    summary: 'Doubling the same Hebrew root (Infinitive Absolute + finite verb) signals absolute certainty or solemn emphasis.',
                    test: 'Are two forms of the exact same root sitting side-by-side? English renders this as "surely / certainly / utterly."',
                    example: 'מוֹת תָּמוּת ("dying you shall die" → "you shall surely die", Gen 2:17)',
                    paraphraseCue: 'Emphatic Infinitive Absolute: "certainly / surely [verb]"'
                },
                {
                    id: 'grk_divine_passive',
                    name: 'Divine Passive (God as the Unseen Actor)',
                    tag: 'NT & OT',
                    summary: 'Biblical authors often use a passive verb without naming the actor to point reverently to God doing the action.',
                    test: 'Who is the unnamed person doing the comforting, forgiving, or raising? Usually God Himself!',
                    example: 'αὐτοὶ παρακληθήσονται ("they shall be comforted [by God]", Matt 5:4) · ἀφίενταί σου αἱ ἁμαρτίαι ("your sins are forgiven [by God]", Mark 2:5)',
                    paraphraseCue: 'Divine Passive: "[subject] is [verb]ed BY GOD"'
                }
            ],
            ahaVerses: [
                { ref: 'John 19:30', book: 43, chap: 19, verse: 30, note: 'Τετέλεσται (Perfect Passive) — "It is finished": completed at the cross with results that stand forever.' },
                { ref: '1 John 3:9', book: 62, chap: 3, verse: 9, note: 'Present Indicative ἁμαρτάνει ("does not keep on practicing sin as a settled lifestyle") resolves an apparent contradiction with 1 John 1:8!' },
                { ref: 'Genesis 2:17', book: 1, chap: 2, verse: 17, note: 'מוֹת תָּמוּת — Infinitive Absolute + Imperfect of the same root: "you shall surely die."' },
                { ref: 'Psalm 23:2', book: 19, chap: 23, verse: 2, note: 'יַרְבִּיצֵנִי (Hiphil) — the Shepherd actively "causes me to lie down" in green pastures.' },
                { ref: 'Genesis 5:24', book: 1, chap: 5, verse: 24, note: 'וַיִּתְהַלֵּךְ (Hithpael) — depicts Enoch walking intimately, back and forth in fellowship with God.' }
            ],
            guardrails: [
                'MYTH-BUSTER: A Greek Aorist does NOT automatically mean "once for all time"! It is simply the author\'s default summary tense (for example, John 2:20 uses an Aorist for a 46-year temple building project).',
                'MYTH-BUSTER: A Hebrew Piel is NOT always "intensive." Many common verbs (like דִּבֵּר, "to speak") simply use Piel as their normal everyday active form—always verify in BDB.',
                'Always check the verb\'s lexical meaning AND context before building a sermon point on tense or stem alone.'
            ]
        },

        commands: {
            id: 'commands',
            shortLabel: 'Commands',
            badgeColor: '#e11d48',
            testament: 'OT & NT',
            title: 'Commands & Prohibitions ("One-Time Act or Daily Lifestyle?")',
            subtitle: 'Spotting ongoing habits vs. decisive calls, community "y\'all" commands, and timeless laws vs. right-now warnings.',
            layQuestion: 'Is this command urging a daily habit, a decisive act, a whole church ("y\'all"), or stopping something already happening?',
            blindSpot: 'Modern English uses one word ("you") for both an individual and a whole congregation, and uses identical phrasing ("Do not...") for "stop doing what you\'re already doing" vs. "don\'t ever start" vs. "timeless covenant law."',
            options: [
                {
                    id: 'pres_imp',
                    name: 'Greek Present Imperative (Ongoing / Lifestyle)',
                    tag: 'NT Habit',
                    summary: 'Frames the command as an ongoing pattern, continual practice, or settled way of life.',
                    test: 'Try adding "keep on..." or "continually...": does the passage describe daily Christian character?',
                    example: 'αἰτεῖτε... ζητεῖτε... κρούετε ("keep asking, keep seeking, keep knocking", Matt 7:7) · 1 Thess 5:17',
                    paraphraseCue: 'Present Imperative: "Keep on / Continually [command]"'
                },
                {
                    id: 'aor_imp',
                    name: 'Greek Aorist Imperative (Decisive / Specific Call)',
                    tag: 'NT Action',
                    summary: 'Calls for decisive, wholehearted, or specific action—and is also the normal respectful form in prayers to God.',
                    test: 'Is this a decisive step, a single action in a story, or a reverent petition in prayer?',
                    example: 'ἐπιχορηγήσατε ("make every effort to supply with your faith...", 2 Pet 1:5) · Matt 6:11 ("Give us today...")',
                    paraphraseCue: 'Aorist Imperative: decisive, specific, or wholehearted action'
                },
                {
                    id: 'me_pres',
                    name: 'Greek μή + Present Imperative ("Stop Doing...")',
                    tag: 'NT Prohibition',
                    summary: 'Frequently tells people to STOP an action that is already underway (or avoid an ongoing habit).',
                    test: 'Are the listeners already doing this in the scene? Try "Stop [verb]-ing!"',
                    example: 'μὴ μεριμνᾶτε ("stop worrying", Matt 6:25) · μή μου ἅπτου ("stop clinging to me", John 20:17)',
                    paraphraseCue: 'Prohibition (Present): "Stop [verb]-ing / Do not keep [verb]-ing"'
                },
                {
                    id: 'me_aor_subj',
                    name: 'Greek μή + Aorist Subjunctive ("Don\'t Even Start")',
                    tag: 'NT Prohibition',
                    summary: 'Forbids beginning or committing a specific action.',
                    test: 'Is the speaker warning against something they haven\'t done yet or must never commit?',
                    example: 'μὴ νομίσητε ("do not even suppose / think...", Matt 5:17)',
                    paraphraseCue: 'Prohibition (Aorist Subj.): "Do not start / Never commit [action]"'
                },
                {
                    id: 'heb_lo_impf',
                    name: 'Hebrew לֹא + Imperfect (Timeless Absolute Law)',
                    tag: 'OT Law',
                    summary: 'Permanent, universal prohibition—the exact grammar of the Ten Commandments.',
                    test: 'Is לֹא paired with a 2nd-person Imperfect verb? That marks an enduring moral/covenant law.',
                    example: 'לֹא תִּרְצָח ("You shall never murder", Exod 20:13)',
                    paraphraseCue: 'Absolute Law: permanent, timeless "You shall not..."'
                },
                {
                    id: 'heb_al_juss',
                    name: 'Hebrew אַל + Jussive (Immediate / Specific Warning)',
                    tag: 'OT Urgent',
                    summary: 'Urgent, right-now plea or warning tied to a specific moment.',
                    test: 'Is אַל paired with a Jussive verb? It expresses an immediate plea ("Please don\'t... right now!").',
                    example: 'אַל־תַּסְתֵּר פָּנֶיךָ מִמֶּנִּי ("Do not hide your face from me!", Ps 27:9)',
                    paraphraseCue: 'Immediate Warning/Plea: urgent right-now "Do not...!"'
                },
                {
                    id: 'yall_plural',
                    name: 'Community ("Y\'all") vs. Individual ("You")',
                    tag: 'Check Number!',
                    summary: 'Checking Singular vs. Plural reveals whether God is addressing one person or the whole church community together!',
                    test: 'Check the Number slot in parsing: if it says "2nd Person Plural," read it as "Y\'all (together as a church)..."',
                    example: 'πληροῦσθε ἐν πνεύματι ("Y\'all be filled with the Spirit together", Eph 5:18) · Gal 6:2',
                    paraphraseCue: '2nd Plural ("Y\'all"): a shared community command for the whole body'
                }
            ],
            ahaVerses: [
                { ref: 'John 20:17', book: 43, chap: 20, verse: 17, note: 'μή μου ἅπτου (Present Imperative) — Jesus isn\'t saying Mary can\'t touch Him; He says "Stop clinging to me" (she\'s already holding on!).' },
                { ref: 'Ephesians 5:18', book: 49, chap: 5, verse: 18, note: 'πληροῦσθε (Present Passive Imperative, 2nd Plural) — "Y\'all keep on being filled with the Spirit together!"' },
                { ref: 'Exodus 20:13', book: 2, chap: 20, verse: 13, note: 'לֹא תִּרְצָח (לֹא + Imperfect) — permanent, universal covenant law.' },
                { ref: 'Psalm 27:9', book: 19, chap: 27, verse: 9, note: 'אַל־תַּסְתֵּר (אַל + Jussive) — an urgent, personal, right-now cry to God.' },
                { ref: 'Matthew 6:25', book: 40, chap: 6, verse: 25, note: 'μὴ μεριμνᾶτε (Present Imperative) — "Stop being anxious about your life."' }
            ],
            guardrails: [
                'Don\'t press "stop doing" vs. "don\'t start" mechanically—context always decides whether the audience is already doing the action.',
                'In Greek prayers (like the Lord\'s Prayer, Matt 6:9–13), Imperatives are humble, respectful requests to God, never demanding orders.',
                'Common everyday verbs (like "go", "come", "listen") often stick to one default tense by habit, so don\'t over-read nuance into stock verbs.'
            ]
        },

        dative: {
            id: 'dative',
            shortLabel: 'NT Datives',
            badgeColor: '#d97706',
            testament: 'NT Greek',
            title: 'Greek Datives & Prepositions ("To, For, In, By, or With?")',
            subtitle: 'Greek\'s multi-purpose relationship case—showing WHO benefits, WHERE something happens, or BY WHAT MEANS.',
            layQuestion: 'Does this Dative mean "to/for someone," "in/within a sphere," or "by means of something"?',
            blindSpot: 'Greek can pack "to," "for," "in," "by," or "with" directly into a noun\'s Dative ending—sometimes with no preposition at all! Knowing which shade fits transforms key theological verses like "saved by grace" (Eph 2:8) and "dead to sin, alive to God" (Rom 6:11).',
            options: [
                {
                    id: 'indirect',
                    name: 'Indirect Object ("To / Unto Whom")',
                    tag: 'Baseline',
                    summary: 'Names the recipient of a gift, speech, or action.',
                    test: 'Ask: "TO whom is this being given, said, or multiplied?"',
                    example: 'χάρις ὑμῖν καὶ εἰρήνη πληθυνθείη ("May grace and peace be multiplied TO YOU", 2 Pet 1:2)',
                    paraphraseCue: 'Indirect Object: "to [Dative person]"'
                },
                {
                    id: 'means',
                    name: 'Means / Instrument ("By / With What")',
                    tag: 'High Impact',
                    summary: 'Identifies the tool, power, or instrument through which the verb happens.',
                    test: 'Try inserting "by means of" or "through": does it name the instrument that makes the verb happen?',
                    example: 'τῇ γὰρ χάριτί ἐστε σεσῳσμένοι ("for BY GRACE you have been saved", Eph 2:8) · 2 Pet 1:3 ("by his own glory")',
                    paraphraseCue: 'Instrument/Means: "by means of [Dative noun]"'
                },
                {
                    id: 'sphere',
                    name: 'Sphere / Location ("In / Within")',
                    tag: 'Pauline Key',
                    summary: 'Marks the realm, atmosphere, or spiritual union in which something exists or occurs (often with ἐν).',
                    test: 'Ask: "In what realm, location, or relationship does this take place?"',
                    example: 'τοῖς ἐν Χριστῷ Ἰησοῦ ("for those who are IN Christ Jesus", Rom 8:1) · ἐν ἐπιγνώσει τοῦ θεοῦ (2 Pet 1:2)',
                    paraphraseCue: 'Sphere: "in the realm / union of [Dative noun]"'
                },
                {
                    id: 'advantage',
                    name: 'Advantage / Disadvantage ("For the Sake Of / Against")',
                    tag: 'Relational',
                    summary: 'Shows who benefits from (or is harmed by) the action.',
                    test: 'Try "for the benefit of..." or "devoted to..."',
                    example: 'ζῇ τῷ θεῷ ("the life he lives, he lives FOR GOD", Rom 6:10)',
                    paraphraseCue: 'Advantage: "for the sake / honor of [Dative noun]"'
                },
                {
                    id: 'reference',
                    name: 'Reference / Respect ("With Respect To")',
                    tag: 'Nuanced',
                    summary: 'Limits or defines the exact respect in which a statement is true.',
                    test: 'Try "with respect to..." or "as far as ___ is concerned."',
                    example: 'νεκροὺς μὲν τῇ ἁμαρτίᾳ ("dead WITH RESPECT TO sin", Rom 6:11)',
                    paraphraseCue: 'Reference: "with respect to [Dative noun]"'
                }
            ],
            ahaVerses: [
                { ref: 'Ephesians 2:8', book: 49, chap: 2, verse: 8, note: 'τῇ γὰρ χάριτι — Dative of Means ("by grace") with no preposition at all!' },
                { ref: 'Romans 6:11', book: 45, chap: 6, verse: 11, note: 'νεκροὺς τῇ ἁμαρτίᾳ, ζῶντας δὲ τῷ θεῷ — Dative of Reference ("dead with respect to sin") paired with Dative of Advantage ("alive for God").' },
                { ref: 'Romans 8:1', book: 45, chap: 8, verse: 1, note: 'ἐν Χριστῷ Ἰησοῦ — Paul\'s signature Dative of Sphere marking spiritual union with Christ.' },
                { ref: '2 Peter 1:1', book: 61, chap: 1, verse: 1, note: 'τοῖς ἰσότιμον ἡμῖν λαχοῦσιν πίστιν — Dative of Association ("equal in value WITH us").' }
            ],
            guardrails: [
                'Greek ἐν + Dative is intentionally flexible: sometimes Paul blends Sphere ("in Christ") and Instrument ("by Christ") simultaneously.',
                'Always check whether the verb itself naturally requires a Dative direct object (verbs like πιστεύω "believe/trust", ἀκολουθέω "follow", and δουλεύω "serve" routinely take a Dative object).'
            ]
        },

        article: {
            id: 'article',
            shortLabel: 'The Article',
            badgeColor: '#059669',
            testament: 'OT & NT',
            title: 'The Definite Article ("Why \'The\' Is There — or Left Out")',
            subtitle: 'Greek (ὁ/ἡ/τό) and Hebrew (הַ־) use "the" as a spotlight—and omitting it often highlights nature or quality, NOT "a/an."',
            layQuestion: 'Why did the author include "the" here—or intentionally leave it out?',
            blindSpot: 'English speakers assume that "the" = definite and no "the" = indefinite ("a/an"). In Greek, there is NO indefinite article! Leaving "the" out (anarthrous) frequently spotlights character, essence, or quality—and sharing ONE "the" across two titles joined by "and" can unite both titles onto a single person.',
            options: [
                {
                    id: 'granville',
                    name: 'Granville Sharp Pattern (1 "The" + 2 Singular Titles)',
                    tag: 'Christology Key',
                    summary: 'In Greek, Article + Singular Personal Noun + καί ("and") + Singular Personal Noun (with NO second article) identifies ONE single person.',
                    test: 'Are two singular, non-proper personal titles joined by καί under ONE single definite article? Both titles describe the same person!',
                    example: 'τοῦ θεοῦ ἡμῶν καὶ σωτῆρος Ἰησοῦ Χριστοῦ ("our God and Savior Jesus Christ", 2 Pet 1:1; Titus 2:13)',
                    paraphraseCue: 'Granville Sharp: ONE single person who is BOTH [Title 1] and [Title 2]'
                },
                {
                    id: 'qualitative',
                    name: 'Anarthrous Qualitative (No "The" → Highlights Nature/Character)',
                    tag: 'Very Important',
                    summary: 'Dropping the article on a noun—especially before a linking verb like "is/was"—spotlights its essential quality or nature rather than making it "a/an."',
                    test: 'Does omitting "the" spotlight WHAT KIND or WHAT NATURE something has (rather than "one of many")?',
                    example: 'θεὸς ἦν ὁ λόγος ("the Word was fully divine/God in nature", John 1:1c) · ὁ θεὸς ἀγάπη ἐστίν ("God is love", 1 John 4:8)',
                    paraphraseCue: 'Qualitative: highlights the essential nature/character of [noun]'
                },
                {
                    id: 'spotlight',
                    name: 'Spotlight / Previous Reference ("That Specific One")',
                    tag: 'Common',
                    summary: 'Points back to someone or something already introduced in the passage, or spotlights a well-known reality.',
                    test: 'Was this person or concept just mentioned a few verses earlier? That\'s an "anaphoric" (pointing-back) article.',
                    example: 'ὁ λόγος ("the Word" introduced in John 1:1, spotlighted throughout vv1–14)',
                    paraphraseCue: 'Previous Reference: "that very [noun] just mentioned"'
                },
                {
                    id: 'substantiver',
                    name: 'Substantiver ("Turns Modifiers into Titles")',
                    tag: 'Common',
                    summary: 'Placing "the" in front of an adjective, participle, or phrase turns it into a noun or title.',
                    test: 'Is "the" sitting in front of an adjective or participle? Read it as "the one who..." or "the [adjective] ones."',
                    example: 'τοῦ καλέσαντος ἡμᾶς ("the One who called us", 2 Pet 1:3) · οἱ πτωχοί ("the poor", Matt 5:3)',
                    paraphraseCue: 'Substantiver: turns modifier into a title ("the one who...")'
                }
            ],
            ahaVerses: [
                { ref: '2 Peter 1:1', book: 61, chap: 1, verse: 1, note: 'τοῦ θεοῦ ἡμῶν καὶ σωτῆρος Ἰησοῦ Χριστοῦ — classic Granville Sharp construction affirming Jesus Christ as both "our God and Savior."' },
                { ref: 'Titus 2:13', book: 56, chap: 2, verse: 13, note: 'τοῦ μεγάλου θεοῦ καὶ σωτῆρος ἡμῶν Ἰησοῦ Χριστοῦ — one article unites "our great God and Savior Jesus Christ."' },
                { ref: 'John 1:1', book: 43, chap: 1, verse: 1, note: 'θεὸς ἦν ὁ λόγος — ὁ marks "the Word" as subject; anarthrous pre-verbal θεός highlights full divine essence without equating the Word with the Father.' },
                { ref: '1 John 4:8', book: 62, chap: 4, verse: 8, note: 'ὁ θεὸς ἀγάπη ἐστίν — "God" has the article (subject); anarthrous "love" expresses God\'s essential character (not "love is God").' }
            ],
            guardrails: [
                'NEVER assume an anarthrous (no "the") Greek noun automatically means "a / an" (indefinite)! Proper names, objects of prepositions, and qualitative nouns frequently drop "the" while remaining definite.',
                'Granville Sharp\'s rule applies strictly to SINGULAR, PERSONAL, NON-PROPER nouns joined by καί—it does NOT apply to plural nouns or impersonal concepts.'
            ]
        }
    };

    const TOPIC_ORDER = ['construct', 'genitive', 'participle', 'verb_stems', 'commands', 'dative', 'article'];

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function normGrk(str) {
        return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/[^\u0370-\u03ff]/g, '');
    }

    function normHeb(str) {
        return String(str || '').normalize('NFD').replace(/[\u0591-\u05C7]/g, '').replace(/[^\u05D0-\u05EA]/g, '');
    }

    function getScriptureCacheSafe() {
        try { if (typeof scriptureDataCache !== 'undefined' && scriptureDataCache) return scriptureDataCache; } catch (e) {}
        return window.scriptureDataCache || null;
    }

    function getVerseEnglishText(bookNum, chapNum, verseNum) {
        try {
            const ed = document.getElementById('flowEditor');
            if (ed) {
                const blks = Array.from(ed.querySelectorAll(
                    `div[data-book-num="${bookNum}"][data-chapter-num="${chapNum}"][data-verse-num="${verseNum}"]:not(.lex-chapter-banner):not(.lex-thought-spacer)`
                ));
                if (blks.length) {
                    const txt = blks.map(b => {
                        const cl = b.cloneNode(true);
                        cl.querySelectorAll('.ot-in-nt-inline-badge, .lf-cf-inline-badge, .lf-inline-list-spacer').forEach(n => n.remove());
                        return (cl.textContent || '').trim();
                    }).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
                    if (txt && /[A-Za-z]{2,}/.test(txt)) return txt;
                }
            }
            const sc = getScriptureCacheSafe();
            const list = sc && sc.fullVerses && sc.fullVerses.emtv;
            if (Array.isArray(list)) {
                const hit = list.find(r => r.bookNum === bookNum && r.chapter === chapNum && r.verse === verseNum);
                if (hit && hit.text) return hit.text;
            }
        } catch (e) {}
        return '';
    }

    /* =========================================================================
       1. JUST-IN-TIME DETECTOR & PHRASE EXTRACTOR FOR HOVER / RIGHT-CLICK
       ========================================================================= */
    function parseWordContextSignals(ctx) {
        if (!ctx) return null;
        const isOt = Boolean(ctx.isOt || (ctx.bookNum && ctx.bookNum <= 39));
        const morph = String(ctx.morph || ctx.morphCode || '').trim();
        const surf = ctx.surface || '';
        const lemma = ctx.lemma || surf;
        const strongs = String(ctx.strongs || '').toUpperCase();

        // Use lexflow-core's parseOriginalTokenMorphSummary if available
        let m = null;
        try {
            if (typeof window.parseOriginalTokenMorphSummary === 'function') {
                m = window.parseOriginalTokenMorphSummary(morph, surf, lemma, strongs, isOt);
            }
        } catch (e) {}

        if (isOt) {
            const cleanM = morph.replace(/^[HA]/, '');
            const segs = cleanM.split('/').filter(Boolean);
            const mainSeg = (m && m.mainSeg) || segs.find(s => /^[VNA]/.test(s)) || segs[0] || '';
            const isConstruct = Boolean((m && m.isConstruct) || (/^[VNA]/.test(mainSeg) && mainSeg.endsWith('c') && !/^V.c$/.test(mainSeg)));
            const isParticiple = Boolean((m && m.isParticiple) || /^V.[rs]/.test(mainSeg));
            const isInfAbs = /^V.a/.test(mainSeg);
            const isCommand = /^V.[vjh]/.test(mainSeg);
            const isVerb = Boolean((m && m.isVerb) || mainSeg.startsWith('V'));
            const stemChar = isVerb ? mainSeg[1] : '';
            const stemName = { q: 'Qal', N: 'Niphal', p: 'Piel', P: 'Pual', h: 'Hiphil', H: 'Hophal', t: 'Hithpael' }[stemChar] || '';

            if (isConstruct) {
                return {
                    topicId: 'construct',
                    pillLabel: isParticiple ? 'Unpack Construct Participle' : 'Unpack Construct ("Of")',
                    autoHint: isParticiple
                        ? 'This Hebrew Participle is in Construct State — it often names a settled group or identity ("those who...").'
                        : 'This Hebrew noun is in Construct State ("leaning" on the next noun) — test whether "of" here means Descriptive, Objective, Subjective, Source, or Possession!'
                };
            }
            if (isCommand) {
                return {
                    topicId: 'commands',
                    pillLabel: 'Unpack OT Command',
                    autoHint: 'Hebrew command/wish form (Imperative, Jussive, or Cohortative) — check if paired with אַל (immediate warning) or expressing a blessing/prayer.'
                };
            }
            if (isInfAbs) {
                return {
                    topicId: 'verb_stems',
                    pillLabel: 'Unpack Inf. Absolute',
                    autoHint: 'Hebrew Infinitive Absolute — check if the same root appears right next to it for "surely / certainly" emphasis!'
                };
            }
            if (isVerb && stemName && stemName !== 'Qal') {
                return {
                    topicId: 'verb_stems',
                    pillLabel: `Unpack ${stemName} Stem`,
                    autoHint: `Hebrew ${stemName} Stem — check how ${stemName} shifts the baseline root meaning (causative, intensive/factitive, passive, or reflexive).`
                };
            }
            if (isParticiple) {
                return {
                    topicId: 'participle',
                    pillLabel: 'Unpack Participle',
                    autoHint: 'Hebrew Participle — often portrays continuous action or a permanent role/title.'
                };
            }
            if (m && m.hasArticle) {
                return {
                    topicId: 'article',
                    pillLabel: 'Unpack Article',
                    autoHint: 'Definite Article prefix (הַ־) — spotlights a specific or previously introduced entity.'
                };
            }
            return null;
        } else {
            // Greek NT
            const parts = morph.split(':');
            const posCode = parts[0] || '';
            const pCode = parts[1] || '';
            const isVerb = posCode === 'V-' || (m && m.isVerb);
            const isParticiple = (isVerb && pCode[3] === 'P') || (m && m.isParticiple);
            const isImperative = (isVerb && pCode[3] === 'D');
            const isSubjunctive = (isVerb && pCode[3] === 'S');
            const isArticle = posCode === 'RA' || strongs === 'G3588' || (m && m.isArticle);
            const gramCase = (m && m.gramCase) || ({ N: 'Nominative', G: 'Genitive', D: 'Dative', A: 'Accusative', V: 'Vocative' }[pCode[4]] || '');
            const tense = (m && m.tense) || ({ P: 'Present', I: 'Imperfect', F: 'Future', A: 'Aorist', X: 'Perfect', Y: 'Pluperfect' }[pCode[1]] || '');
            const num = (m && m.number) || ({ S: 'Singular', P: 'Plural' }[pCode[5]] || '');

            if (isImperative) {
                return {
                    topicId: 'commands',
                    pillLabel: `Unpack ${tense || ''} Command`.trim(),
                    autoHint: `Greek ${tense || ''} Imperative${num ? ' (' + num + ')' : ''} — check whether it urges an ongoing lifestyle (Present) or decisive act (Aorist), and notice ${num === 'Plural' ? '2nd Plural ("y\'all" — addressed to the whole church!)' : 'the Singular/Plural audience'}.`
                };
            }
            if (isParticiple) {
                return {
                    topicId: 'participle',
                    pillLabel: 'Unpack Participle',
                    autoHint: `Greek ${tense || ''} Participle${gramCase ? ' (' + gramCase + ')' : ''} — test whether it names someone ("the one who...") or explains HOW (Means), WHEN (Time), or WHY (Cause) the main verb happens.`
                };
            }
            if (gramCase === 'Genitive' && !isArticle) {
                return {
                    topicId: 'genitive',
                    pillLabel: 'Unpack Genitive ("Of")',
                    autoHint: 'Greek Genitive noun/word — test whether "of" here is Subjective (the doer), Objective (the receiver), Descriptive (quality), Source ("from"), Apposition ("which is"), or Possession!'
                };
            }
            if (gramCase === 'Dative' && !isArticle) {
                return {
                    topicId: 'dative',
                    pillLabel: 'Unpack Dative',
                    autoHint: 'Greek Dative case — test whether it means "to/for" (Indirect Object/Advantage), "by means of" (Instrument), or "in/within" (Sphere).'
                };
            }
            if (isVerb && (tense === 'Perfect' || tense === 'Imperfect' || tense === 'Aorist' || tense === 'Present' || isSubjunctive)) {
                return {
                    topicId: 'verb_stems',
                    pillLabel: `Unpack ${tense || 'Verb'} Aspect`,
                    autoHint: tense === 'Perfect'
                        ? 'Greek Perfect Tense — high-signal form! Completed past action whose results still stand right now.'
                        : `Greek ${tense || ''} verb — notice how the author portrays the action (summary snapshot vs. unfolding process vs. lasting state).`
                };
            }
            if (isArticle) {
                return {
                    topicId: 'article',
                    pillLabel: 'Unpack Article',
                    autoHint: 'Greek Definite Article (ὁ/ἡ/τό) — check if it spotlights a specific person, turns a participle into a title, or links two singular titles (Granville Sharp).'
                };
            }
            return null;
        }
    }

    function extractContextualOriginalPhrase(ctx) {
        if (!ctx || !ctx.bookNum || !ctx.chapterNum || !ctx.verseNum) return ctx ? (ctx.surface || '') : '';
        const sc = getScriptureCacheSafe();
        const isOt = ctx.bookNum <= 39;
        const vKey = `${ctx.bookNum}_${ctx.chapterNum}_${ctx.verseNum}`;
        const tokMap = isOt ? (sc && sc.wlcVerseTokensMap) : (sc && sc.srgntVerseTokensMap);
        const toks = (tokMap && tokMap.get(vKey)) || [];
        if (!toks.length) return ctx.surface || '';

        let idx = typeof ctx.wordIdx === 'number' && ctx.wordIdx >= 0 && ctx.wordIdx < toks.length ? ctx.wordIdx : -1;
        if (idx === -1 && ctx.surface) {
            const targetNorm = isOt ? normHeb(ctx.surface) : normGrk(ctx.surface);
            idx = toks.findIndex(t => (isOt ? normHeb(t.surface) : normGrk(t.surface)) === targetNorm);
        }
        if (idx === -1) return ctx.surface || '';

        let s = Math.max(0, idx - 1);
        let e = Math.min(toks.length - 1, idx + 1);
        if (isOt) {
            // Expand forward through an entire Hebrew Construct chain!
            s = idx;
            e = idx;
            while (e < toks.length - 1) {
                const mStr = String(toks[e].morph || '').replace(/^[HA]/, '').split('/').pop() || '';
                if (/^[VNA].*c$/.test(mStr) && !/^V.c$/.test(mStr)) e++;
                else break;
            }
            if (e === idx && idx > 0) s = idx - 1;
            if (e === idx && idx < toks.length - 1) e = idx + 1;
        } else {
            // For Greek Genitives, expand backward 2 words to capture the head noun + article!
            const pCode = String(toks[idx].morph || '').split(':')[1] || '';
            if (pCode[4] === 'G') {
                s = Math.max(0, idx - 2);
                e = Math.min(toks.length - 1, idx + 1);
            }
        }
        return toks.slice(s, e + 1).map(t => t.displaySurface || t.surface || '').join(' ').trim();
    }

    // Helper called directly by lexflow-core.js inside updateParallelHoverInfoBar()
    function getExegeticalCoachButtonHtmlForHover(ctx) {
        const sig = parseWordContextSignals(ctx);
        if (!sig) return '';
        const payload = encodeURIComponent(JSON.stringify({
            topicId: sig.topicId,
            autoHint: sig.autoHint,
            surface: ctx.surface || '',
            lemma: ctx.lemma || '',
            strongs: ctx.strongs || '',
            engWord: ctx.engWord || '',
            morph: ctx.morphCode || ctx.morph || '',
            bookNum: ctx.bookNum || 1,
            chapterNum: ctx.chapterNum || 1,
            verseNum: ctx.verseNum || 1,
            wordIdx: typeof ctx.wordIdx === 'number' ? ctx.wordIdx : -1,
            isOt: Boolean(ctx.isOt)
        }));
        return `<button type="button" onclick="openExegeticalCoachFromEncoded('${payload}')" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition cursor-pointer inline-flex items-center space-x-1" title="Open Interactive Exegetical Decision Helper to unpack why this grammar matters in this verse"><i class="fa-solid fa-lightbulb text-[9px]"></i><span>${escapeHtml(sig.pillLabel)}</span></button>`;
    }
    window.getExegeticalCoachButtonHtmlForHover = getExegeticalCoachButtonHtmlForHover;

    // Helper called directly by lexflow-core.js inside openOriginalWordParsePopover()
    function getExegeticalCoachButtonHtmlForPopover(ctx) {
        const sig = parseWordContextSignals(ctx);
        if (!sig) return '';
        const payload = encodeURIComponent(JSON.stringify({
            topicId: sig.topicId,
            autoHint: sig.autoHint,
            surface: ctx.surface || '',
            lemma: ctx.lemma || '',
            strongs: ctx.strongs || '',
            engWord: ctx.engWord || '',
            morph: ctx.morph || ctx.morphCode || '',
            bookNum: ctx.bookNum || 1,
            chapterNum: ctx.chapterNum || 1,
            verseNum: ctx.verseNum || 1,
            wordIdx: typeof ctx.wordIdx === 'number' ? ctx.wordIdx : -1,
            isOt: Boolean(ctx.isOt)
        }));
        return `
            <div class="pt-1">
                <button type="button" onclick="if(typeof hideOriginalWordParsePopover==='function') hideOriginalWordParsePopover(); openExegeticalCoachFromEncoded('${payload}');" class="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-extrabold shadow-sm transition cursor-pointer flex items-center justify-between">
                    <span class="flex items-center space-x-1.5">
                        <i class="fa-solid fa-lightbulb"></i>
                        <span>${escapeHtml(sig.pillLabel)} — Why This Matters</span>
                    </span>
                    <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </button>
            </div>
        `;
    }
    window.getExegeticalCoachButtonHtmlForPopover = getExegeticalCoachButtonHtmlForPopover;

    window.openExegeticalCoachFromEncoded = function (encodedJson) {
        try {
            const data = JSON.parse(decodeURIComponent(encodedJson));
            openExegeticalCoachModal(data.topicId || 'construct', data);
        } catch (e) {
            openExegeticalCoachModal('construct', null);
        }
    };

    /* =========================================================================
       2. INTERACTIVE "EXEGETICAL DECISION HELPER" MODAL
       ========================================================================= */
    const coachState = {
        topicId: 'construct',
        activeTab: 'helper', // 'helper' | 'deepdive'
        selectedOptionId: '',
        context: null
    };

    function ensureCoachStyles() {
        if (document.getElementById('lfExegeticalCoachStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfExegeticalCoachStyles';
        st.textContent = `
            #lfExegeticalCoachOverlay {
                position: fixed;
                inset: 0;
                z-index: 2147483588;
                background: rgba(15, 23, 42, 0.65);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 12px;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            }
            #lfExegeticalCoachOverlay.open { display: flex; }
            .lf-ec-dialog {
                width: min(1060px, 96vw);
                max-height: 92dvh;
                border-radius: 20px;
                background: #ffffff;
                color: #0f172a;
                border: 2px solid rgba(245, 158, 11, 0.55);
                box-shadow: 0 24px 64px rgba(15, 23, 42, 0.42);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            html.dark .lf-ec-dialog {
                background: #111827;
                color: #f3f4f6;
                border-color: rgba(251, 191, 36, 0.45);
            }
            .lf-ec-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 4px 10px;
                border-radius: 999px;
                font-size: 11px;
                font-weight: 700;
                border: 1px solid rgba(148, 163, 184, 0.35);
                background: #ffffff;
                color: #334155;
                cursor: pointer;
                white-space: nowrap;
                transition: all 0.12s ease;
            }
            html.dark .lf-ec-pill {
                background: #1f2937;
                color: #e2e8f0;
                border-color: #374151;
            }
            .lf-ec-pill:hover, .lf-ec-pill.active {
                background: #d97706;
                color: #ffffff;
                border-color: #d97706;
            }
            .lf-ec-opt-card {
                border-radius: 13px;
                border: 1.5px solid rgba(148, 163, 184, 0.3);
                background: #ffffff;
                padding: 11px 13px;
                cursor: pointer;
                transition: border-color 0.14s, background-color 0.14s, box-shadow 0.14s;
            }
            html.dark .lf-ec-opt-card {
                background: #1f2937;
                border-color: #374151;
            }
            .lf-ec-opt-card:hover {
                border-color: #f59e0b;
            }
            .lf-ec-opt-card.selected {
                border-color: #d97706;
                background: #fffbeb;
                box-shadow: 0 4px 16px rgba(217, 119, 6, 0.16);
            }
            html.dark .lf-ec-opt-card.selected {
                border-color: #f59e0b;
                background: rgba(120, 53, 15, 0.32);
            }
            .lf-ec-grid-2 {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 10px;
            }
            @media (max-width: 780px) {
                .lf-ec-grid-2 { grid-template-columns: 1fr; }
            }
        `;
        document.head.appendChild(st);
    }

    function ensureCoachModalDom() {
        let ov = document.getElementById('lfExegeticalCoachOverlay');
        if (ov) return ov;
        ensureCoachStyles();

        ov = document.createElement('div');
        ov.id = 'lfExegeticalCoachOverlay';
        ov.innerHTML = `
            <div class="lf-ec-dialog" role="dialog" aria-modal="true" aria-label="Exegetical Coach & Grammar Decision Helper">
                <!-- Header -->
                <div style="padding:12px 18px;border-bottom:1px solid rgba(148,163,184,0.25);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0;" class="bg-gradient-to-r from-amber-50 via-white to-teal-50 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <div style="width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#d97706,#0d9488);color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                            <i class="fa-solid fa-lightbulb"></i>
                        </div>
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <strong style="font-size:15px;">Exegetical Coach &amp; Decision Helper</strong>
                                <span id="lfEcTestamentBadge" style="padding:2px 9px;border-radius:999px;font-size:10.5px;font-weight:800;background:#ccfbf1;color:#115e59;">OT Hebrew</span>
                            </div>
                            <div style="font-size:11px;opacity:0.74;">Turn raw Hebrew &amp; Greek grammar labels into clear, trustworthy Bible study insight</div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;">
                        <button type="button" id="lfEcTabHelperBtn" class="lf-ec-pill active"><i class="fa-solid fa-compass"></i><span>Decision Helper</span></button>
                        <button type="button" id="lfEcTabDeepBtn" class="lf-ec-pill"><i class="fa-solid fa-book-open"></i><span>Payoff, "Aha!" Verses &amp; Guardrails</span></button>
                        <button type="button" id="lfEcCloseBtn" style="border:none;background:transparent;font-size:19px;font-weight:800;cursor:pointer;color:inherit;padding:2px 8px;" title="Close (Esc)">✕</button>
                    </div>
                </div>

                <!-- Topic Switcher Strip -->
                <div id="lfEcTopicBar" style="padding:9px 18px;border-bottom:1px solid rgba(148,163,184,0.22);display:flex;flex-wrap:wrap;align-items:center;gap:6px;flex-shrink:0;" class="bg-slate-50/90 dark:bg-zinc-900/95"></div>

                <!-- Scrollable Content Body -->
                <div id="lfEcBody" style="flex:1 1 0%;min-height:0;overflow-y:auto;padding:16px 18px;display:flex;flex-direction:column;gap:14px;"></div>

                <!-- Footer -->
                <div style="padding:9px 18px;border-top:1px solid rgba(148,163,184,0.22);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:11px;flex-shrink:0;" class="bg-slate-50 dark:bg-zinc-950 text-gray-600 dark:text-gray-400">
                    <span><i class="fa-solid fa-shield-halved text-emerald-600 mr-1"></i>Remember: Grammar opens the options; the surrounding passage context always decides the best reading.</span>
                    <button type="button" id="lfEcOpenGrammarGuideBtn" class="lf-ec-pill" style="font-size:11px;"><i class="fa-solid fa-graduation-cap text-indigo-500"></i>Open Full Grammar Guide</button>
                </div>
            </div>
        `;
        document.body.appendChild(ov);

        ov.addEventListener('click', (e) => { if (e.target === ov) closeExegeticalCoachModal(); });
        ov.querySelector('#lfEcCloseBtn').addEventListener('click', closeExegeticalCoachModal);
        ov.querySelector('#lfEcTabHelperBtn').addEventListener('click', () => {
            coachState.activeTab = 'helper';
            renderCoachModalContent();
        });
        ov.querySelector('#lfEcTabDeepBtn').addEventListener('click', () => {
            coachState.activeTab = 'deepdive';
            renderCoachModalContent();
        });
        ov.querySelector('#lfEcOpenGrammarGuideBtn').addEventListener('click', () => {
            closeExegeticalCoachModal();
            if (typeof window.openGrammarCompanionModal === 'function') {
                const t = COACH_TOPICS[coachState.topicId];
                const lang = t && t.testament.includes('OT Hebrew') && !t.testament.includes('NT') ? 'hebrew' : (t && t.testament.includes('NT Greek') ? 'greek' : 'all');
                window.openGrammarCompanionModal('', lang);
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.classList.contains('open')) closeExegeticalCoachModal();
        });

        return ov;
    }

    function renderCoachModalContent() {
        const topic = COACH_TOPICS[coachState.topicId] || COACH_TOPICS.construct;
        const ov = ensureCoachModalDom();
        const badge = ov.querySelector('#lfEcTestamentBadge');
        if (badge) {
            badge.textContent = topic.testament;
            badge.style.background = topic.badgeColor + '22';
            badge.style.color = topic.badgeColor;
        }
        ov.querySelector('#lfEcTabHelperBtn').classList.toggle('active', coachState.activeTab === 'helper');
        ov.querySelector('#lfEcTabDeepBtn').classList.toggle('active', coachState.activeTab === 'deepdive');

        // Topic bar
        const topicBar = ov.querySelector('#lfEcTopicBar');
        topicBar.innerHTML = TOPIC_ORDER.map(tid => {
            const t = COACH_TOPICS[tid];
            const active = tid === coachState.topicId;
            return `<button type="button" data-ec-topic="${tid}" class="lf-ec-pill ${active ? 'active' : ''}" style="${active ? `background:${t.badgeColor};border-color:${t.badgeColor};color:#fff;` : ''}">${escapeHtml(t.shortLabel)}</button>`;
        }).join('');
        topicBar.querySelectorAll('[data-ec-topic]').forEach(btn => {
            btn.addEventListener('click', () => {
                coachState.topicId = btn.getAttribute('data-ec-topic');
                coachState.selectedOptionId = COACH_TOPICS[coachState.topicId].options[0].id;
                renderCoachModalContent();
            });
        });

        const body = ov.querySelector('#lfEcBody');
        const ctx = coachState.context;

        // Build contextual verse banner if opened from a specific verse/word
        let ctxBannerHtml = '';
        if (ctx && ctx.bookNum && ctx.chapterNum && ctx.verseNum) {
            const refLabel = `${BOOK_NAMES[ctx.bookNum] || 'Book'} ${ctx.chapterNum}:${ctx.verseNum}`;
            const isOt = ctx.bookNum <= 39;
            const phrase = ctx.phrase || extractContextualOriginalPhrase(ctx) || ctx.surface || '';
            const engVerse = getVerseEnglishText(ctx.bookNum, ctx.chapterNum, ctx.verseNum);
            ctxBannerHtml = `
                <div style="border-radius:14px;padding:12px 14px;border:1.5px solid ${topic.badgeColor}55;background:${topic.badgeColor}0d;display:flex;flex-direction:column;gap:6px;">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                            <span style="padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800;background:${topic.badgeColor};color:#fff;">${escapeHtml(refLabel)}</span>
                            ${phrase ? `<span dir="${isOt ? 'rtl' : 'ltr'}" style="font-family:${isOt ? "'SBL Hebrew','Frank Ruhl Libre',serif;font-size:21px;" : "'SBL Greek',Georgia,serif;font-size:17px;"}font-weight:800;">${escapeHtml(phrase)}</span>` : ''}
                            ${ctx.engWord ? `<span style="font-size:12px;font-weight:700;opacity:0.8;">(“${escapeHtml(ctx.engWord)}”)</span>` : ''}
                        </div>
                        <button type="button" id="lfEcClearCtxBtn" class="lf-ec-pill" style="padding:2px 8px;font-size:10px;">Clear Verse Context</button>
                    </div>
                    ${engVerse ? `<div style="font-family:Georgia,serif;font-size:14px;line-height:1.55;opacity:0.9;">${escapeHtml(engVerse)}</div>` : ''}
                    ${ctx.autoHint ? `<div style="font-size:11.5px;font-weight:600;color:${topic.badgeColor};"><i class="fa-solid fa-wand-magic-sparkles mr-1"></i>${escapeHtml(ctx.autoHint)}</div>` : ''}
                </div>
            `;
        }

        if (coachState.activeTab === 'helper') {
            if (!coachState.selectedOptionId || !topic.options.some(o => o.id === coachState.selectedOptionId)) {
                coachState.selectedOptionId = topic.options[0].id;
            }
            const chosen = topic.options.find(o => o.id === coachState.selectedOptionId) || topic.options[0];

            body.innerHTML = `
                ${ctxBannerHtml}
                <div style="display:flex;flex-direction:column;gap:4px;">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
                        <h4 style="font-size:16px;font-weight:800;margin:0;">${escapeHtml(topic.title)}</h4>
                        <span style="font-size:11.5px;font-weight:700;color:${topic.badgeColor};">Key Question: ${escapeHtml(topic.layQuestion)}</span>
                    </div>
                    <p style="font-size:12px;opacity:0.78;margin:0;">Click any interpretation below to test it against your verse, then save your takeaway straight into Clause Notes.</p>
                </div>

                <!-- Interactive Option Cards Grid -->
                <div class="lf-ec-grid-2">
                    ${topic.options.map(opt => {
                        const sel = opt.id === chosen.id;
                        return `
                            <div class="lf-ec-opt-card ${sel ? 'selected' : ''}" data-ec-opt="${opt.id}">
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                                    <strong style="font-size:13px;">${sel ? '<i class="fa-solid fa-circle-check text-amber-600 mr-1.5"></i>' : '<i class="fa-regular fa-circle opacity-45 mr-1.5"></i>'}${escapeHtml(opt.name)}</strong>
                                    <span style="padding:1px 7px;border-radius:999px;font-size:9.5px;font-weight:800;background:rgba(148,163,184,0.18);">${escapeHtml(opt.tag)}</span>
                                </div>
                                <div style="font-size:11.5px;opacity:0.86;line-height:1.45;margin-bottom:5px;">${escapeHtml(opt.summary)}</div>
                                <div style="font-size:11px;padding:5px 8px;border-radius:8px;background:rgba(245,158,11,0.10);line-height:1.4;">
                                    <strong style="color:#b45309;" class="dark:!text-amber-300">How to Test It:</strong> ${escapeHtml(opt.test)}
                                </div>
                                <div style="font-size:10.5px;opacity:0.74;margin-top:5px;font-style:italic;">Example: ${escapeHtml(opt.example)}</div>
                            </div>
                        `;
                    }).join('')}
                </div>

                <!-- Selected Interpretation Builder + Save to Clause Notes -->
                <div style="border-radius:14px;padding:13px 15px;border:1.5px solid rgba(16,185,129,0.45);background:rgba(16,185,129,0.06);display:flex;flex-direction:column;gap:8px;">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
                        <strong style="font-size:12.5px;color:#047857;" class="dark:!text-emerald-300"><i class="fa-solid fa-pen-to-square mr-1.5"></i>Your Takeaway: ${escapeHtml(chosen.name)}</strong>
                        <span style="font-size:11px;opacity:0.78;">${escapeHtml(chosen.paraphraseCue)}</span>
                    </div>
                    <textarea id="lfEcPersonalNoteInput" rows="2" placeholder="Optional: jot your plain-English paraphrase or observation for this verse..." style="width:100%;padding:8px 10px;border-radius:10px;border:1px solid rgba(148,163,184,0.45);background:#ffffff;color:#0f172a;font-size:12.5px;outline:none;resize:vertical;" class="select-text dark:!bg-zinc-900 dark:!text-gray-100"></textarea>
                    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
                        <button type="button" id="lfEcSwitchDeepInlineBtn" class="lf-ec-pill" style="font-size:11px;">
                            <i class="fa-solid fa-sparkles text-amber-500"></i>See Famous "Aha!" Verses &amp; Guardrails &rarr;
                        </button>
                        <button type="button" id="lfEcSaveToNotesBtn" style="padding:7px 16px;border-radius:999px;border:none;background:linear-gradient(135deg,#059669,#0d9488);color:#fff;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 4px 12px rgba(5,150,105,0.28);display:inline-flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-note-sticky"></i><span>Add Chosen Interpretation to Clause Notes</span>
                        </button>
                    </div>
                </div>
            `;

            body.querySelectorAll('[data-ec-opt]').forEach(card => {
                card.addEventListener('click', () => {
                    coachState.selectedOptionId = card.getAttribute('data-ec-opt');
                    renderCoachModalContent();
                });
            });
            body.querySelector('#lfEcSwitchDeepInlineBtn')?.addEventListener('click', () => {
                coachState.activeTab = 'deepdive';
                renderCoachModalContent();
            });
            body.querySelector('#lfEcSaveToNotesBtn')?.addEventListener('click', () => {
                saveChosenCoachTakeawayToNotes(topic, chosen);
            });
        } else {
            // TAB 2: What English Hides, Famous "Aha!" Verses (1-Click Jump), & Guardrails
            body.innerHTML = `
                ${ctxBannerHtml}
                <div style="border-radius:14px;padding:13px 15px;border:1px solid rgba(79,70,229,0.3);background:rgba(79,70,229,0.06);">
                    <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#4f46e5;margin-bottom:4px;" class="dark:!text-indigo-300">
                        <i class="fa-solid fa-eye-slash mr-1"></i>What English Hides ("The Translation Blind Spot")
                    </div>
                    <div style="font-size:13px;line-height:1.6;">${escapeHtml(topic.blindSpot)}</div>
                </div>

                <div style="border-radius:14px;padding:13px 15px;border:1px solid rgba(148,163,184,0.3);background:rgba(248,250,252,0.8);" class="dark:!bg-zinc-900/70">
                    <div style="font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#0d9488;margin-bottom:8px;" class="dark:!text-teal-300">
                        <i class="fa-solid fa-star mr-1"></i>Famous "Aha!" Verses (Click Jump to Study in LexFlow)
                    </div>
                    <div style="display:flex;flex-direction:column;gap:8px;">
                        ${topic.ahaVerses.map(v => `
                            <div style="padding:9px 11px;border-radius:10px;border:1px solid rgba(148,163,184,0.28);background:#ffffff;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;" class="dark:!bg-zinc-800/90">
                                <div style="flex:1 1 260px;">
                                    <strong style="font-size:12.5px;color:${topic.badgeColor};">${escapeHtml(v.ref)}</strong>
                                    <div style="font-size:12px;line-height:1.5;opacity:0.9;margin-top:2px;">${escapeHtml(v.note)}</div>
                                </div>
                                <button type="button" class="lf-ec-pill" data-ec-jump="${v.book}_${v.chap}_${v.verse}" style="padding:4px 10px;">Jump &rarr;</button>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div style="border-radius:14px;padding:13px 15px;border:1.5px solid rgba(225,29,72,0.32);background:rgba(225,29,72,0.06);">
                    <div style="font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#be123c;margin-bottom:7px;" class="dark:!text-rose-300">
                        <i class="fa-solid fa-triangle-exclamation mr-1"></i>"Watch Out!" Exegetical Guardrails
                    </div>
                    <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:12.5px;line-height:1.55;">
                        ${topic.guardrails.map(g => `<li>${escapeHtml(g)}</li>`).join('')}
                    </ul>
                </div>

                <div style="display:flex;justify-content:flex-end;">
                    <button type="button" id="lfEcBackToHelperBtn" class="lf-ec-pill active">&larr; Back to Interactive Decision Helper</button>
                </div>
            `;

            body.querySelectorAll('[data-ec-jump]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const [b, c, v] = btn.getAttribute('data-ec-jump').split('_').map(Number);
                    closeExegeticalCoachModal();
                    if (typeof window.lfAllowExplicitNavigation === 'function') window.lfAllowExplicitNavigation(4500);
                    if (typeof window.scrollToPassageInDocument === 'function') {
                        window.scrollToPassageInDocument({ bookNum: b, chapter: c, startVerse: v, endVerse: v }, true);
                    }
                });
            });
            body.querySelector('#lfEcBackToHelperBtn')?.addEventListener('click', () => {
                coachState.activeTab = 'helper';
                renderCoachModalContent();
            });
        }

        body.querySelector('#lfEcClearCtxBtn')?.addEventListener('click', () => {
            coachState.context = null;
            renderCoachModalContent();
        });
    }

    function saveChosenCoachTakeawayToNotes(topic, chosen) {
        const noteInput = document.getElementById('lfEcPersonalNoteInput');
        const userNote = noteInput ? noteInput.value.trim() : '';
        const ctx = coachState.context;
        const refLabel = (ctx && ctx.bookNum && ctx.chapterNum && ctx.verseNum)
            ? `${BOOK_NAMES[ctx.bookNum] || ''} ${ctx.chapterNum}:${ctx.verseNum}`
            : '';
        const phrase = ctx ? (ctx.phrase || extractContextualOriginalPhrase(ctx) || ctx.surface || '') : '';
        const snippet = `<div style="margin:8px 0;padding:9px 11px;border-left:3.5px solid ${topic.badgeColor};background:rgba(245,158,11,0.08);border-radius:6px;"><strong>💡 Exegetical Insight (${escapeHtml(topic.shortLabel)}${refLabel ? ' · ' + escapeHtml(refLabel) : ''}):</strong> ${phrase ? `<span style="font-family:Georgia,serif;font-weight:700;">${escapeHtml(phrase)}</span> — ` : ''}<strong>${escapeHtml(chosen.name)}</strong><br><span style="font-size:12px;opacity:0.88;">${escapeHtml(chosen.summary)}</span>${userNote ? `<br><em>My Note:</em> ${escapeHtml(userNote)}` : ''}</div>`;

        closeExegeticalCoachModal();

        let targetBlk = null;
        if (ctx && ctx.bookNum && ctx.chapterNum && ctx.verseNum) {
            const ed = document.getElementById('flowEditor');
            if (ed) {
                targetBlk = ed.querySelector(`div[data-book-num="${ctx.bookNum}"][data-chapter-num="${ctx.chapterNum}"][data-verse-num="${ctx.verseNum}"]:not(.lex-chapter-banner)`);
            }
        }
        if (typeof window.addNoteToPassageClauseNotes === 'function') {
            window.addNoteToPassageClauseNotes(snippet, {
                preferredBlock: targetBlk,
                preferredVerse: ctx ? ctx.verseNum : null,
                openDrawer: true,
                sourceLabel: 'Exegetical Coach'
            });
        } else {
            const masterEd = document.getElementById('masterNoteEditor');
            if (masterEd) {
                masterEd.innerHTML += snippet;
                if (typeof window.saveActiveProjectData === 'function') window.saveActiveProjectData(false);
            }
        }
    }

    function openExegeticalCoachModal(topicId = 'construct', contextObj = null, initialTab = 'helper') {
        coachState.topicId = COACH_TOPICS[topicId] ? topicId : 'construct';
        coachState.activeTab = initialTab === 'deepdive' ? 'deepdive' : 'helper';
        coachState.context = contextObj || null;
        coachState.selectedOptionId = COACH_TOPICS[coachState.topicId].options[0].id;
        const ov = ensureCoachModalDom();
        ov.classList.add('open');
        renderCoachModalContent();
    }

    function closeExegeticalCoachModal() {
        const ov = document.getElementById('lfExegeticalCoachOverlay');
        if (ov) ov.classList.remove('open');
    }

    window.openExegeticalCoachModal = openExegeticalCoachModal;
    window.closeExegeticalCoachModal = closeExegeticalCoachModal;

    /* =========================================================================
       3. UPGRADE GRAMMAR COMPANION MODAL WITH LAYER 3: PAYOFF, "AHA!" VERSES
          & GUARDRAILS + SIDEBAR ENTRY POINT
       ========================================================================= */
    function mapGrammarCardTitleToCoachTopic(titleText) {
        const t = String(titleText || '').toLowerCase();
        if (/\bconstruct\b|sĕmîḵût|smichut/i.test(t)) return 'construct';
        if (/\bgenitive\b/i.test(t)) return 'genitive';
        if (/\bparticiple\b/i.test(t)) return 'participle';
        if (/\bimperative\b|\bjussive\b|\bcohortative\b|\bcommand|\bprohibition/i.test(t)) return 'commands';
        if (/\bdative\b|\bpreposition/i.test(t)) return 'dative';
        if (/\barticle\b|\banarthrous|\bgranville/i.test(t)) return 'article';
        if (/\baorist\b|\bperfect\b|\bimperfect\b|\bpresent\b|\bhiphil\b|\bpiel\b|\bniphal\b|\bhithpael\b|\bqal\b|\binfinitive\b|\bpassive\b|\bvoice\b|\bwayyiqtol\b|\bweqatal\b/i.test(t)) return 'verb_stems';
        return null;
    }

    function enhanceGrammarCompanionCards() {
        const container = document.getElementById('grammarCompanionCardsContainer');
        if (!container) return;

        // Also inject a prominent "Interactive Decision Helper" button in #grammarCompanionModal header
        const modal = document.getElementById('grammarCompanionModal');
        if (modal && !document.getElementById('lfGcOpenCoachBtn')) {
            const kudosBtn = modal.querySelector('button[onclick*="openKudosCreditsModal"]');
            if (kudosBtn && kudosBtn.parentElement) {
                const coachBtn = document.createElement('button');
                coachBtn.type = 'button';
                coachBtn.id = 'lfGcOpenCoachBtn';
                coachBtn.className = 'px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow-sm transition cursor-pointer flex items-center space-x-1.5';
                coachBtn.innerHTML = '<i class="fa-solid fa-lightbulb text-xs"></i><span>Interactive Decision Helper</span>';
                coachBtn.title = 'Open interactive step-by-step Exegetical Coach (Constructs, Genitives, Participles, Stems, Commands, Datives, Articles)';
                coachBtn.addEventListener('click', () => {
                    if (typeof window.closeGrammarCompanionModal === 'function') window.closeGrammarCompanionModal();
                    openExegeticalCoachModal('construct', null, 'helper');
                });
                kudosBtn.parentElement.insertBefore(coachBtn, kudosBtn);
            }
        }

        // Enhance each rendered Grammar Companion card with Layer 3: Exegetical Payoff & Guardrails
        Array.from(container.children).forEach(card => {
            if (!card || card.dataset.lfCoachEnhanced === '1') return;
            const heading = card.querySelector('h4, h3, strong');
            const topicId = mapGrammarCardTitleToCoachTopic(heading ? heading.textContent : card.textContent.slice(0, 120));
            if (!topicId) return;
            card.dataset.lfCoachEnhanced = '1';

            const topic = COACH_TOPICS[topicId];
            const ahaPreview = topic.ahaVerses.slice(0, 2);
            const guardrail = topic.guardrails[0] || '';

            const layer3 = document.createElement('div');
            layer3.className = 'mt-3 pt-3 border-t border-amber-200/80 dark:border-zinc-700 space-y-2 text-xs';
            layer3.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="font-extrabold uppercase tracking-wider text-[10px] text-amber-700 dark:text-amber-300 flex items-center space-x-1">
                        <i class="fa-solid fa-lightbulb"></i>
                        <span>Exegetical Payoff &amp; Guardrails</span>
                    </span>
                    <button type="button" data-launch-coach="${topicId}" class="px-2.5 py-1 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10.5px] shadow-xs transition cursor-pointer inline-flex items-center space-x-1">
                        <span>Launch Decision Helper &rarr;</span>
                    </button>
                </div>
                <div class="p-2.5 rounded-lg bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 text-[11.5px] leading-relaxed text-gray-800 dark:text-gray-200">
                    <strong class="text-amber-800 dark:text-amber-300">What English Hides:</strong> ${escapeHtml(topic.blindSpot)}
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-[10.5px] font-bold text-teal-700 dark:text-teal-300">Famous "Aha!" Verses:</span>
                    ${ahaPreview.map(v => `<button type="button" data-aha-jump="${v.book}_${v.chap}_${v.verse}" class="px-2 py-0.5 rounded-full bg-teal-100/90 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-700 hover:bg-teal-600 hover:text-white font-bold text-[10.5px] transition cursor-pointer" title="${escapeHtml(v.note)}">${escapeHtml(v.ref)} &rarr;</button>`).join('')}
                </div>
                ${guardrail ? `<div class="text-[11px] text-rose-700 dark:text-rose-300 leading-snug"><strong><i class="fa-solid fa-triangle-exclamation mr-1"></i>Watch Out:</strong> ${escapeHtml(guardrail)}</div>` : ''}
            `;

            layer3.querySelector('[data-launch-coach]')?.addEventListener('click', () => {
                if (typeof window.closeGrammarCompanionModal === 'function') window.closeGrammarCompanionModal();
                openExegeticalCoachModal(topicId, null, 'helper');
            });
            layer3.querySelectorAll('[data-aha-jump]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const [b, c, v] = btn.getAttribute('data-aha-jump').split('_').map(Number);
                    if (typeof window.closeGrammarCompanionModal === 'function') window.closeGrammarCompanionModal();
                    if (typeof window.lfAllowExplicitNavigation === 'function') window.lfAllowExplicitNavigation(4500);
                    if (typeof window.scrollToPassageInDocument === 'function') {
                        window.scrollToPassageInDocument({ bookNum: b, chapter: c, startVerse: v, endVerse: v }, true);
                    }
                });
            });

            card.appendChild(layer3);
        });
    }

    function injectSidebarExegeticalCoachButton() {
        if (document.getElementById('sidebarExegeticalCoachBtn')) return;
        const grammarBtn = document.querySelector('#toolsSidebar button[onclick*="openGrammarCompanionModal"]');
        if (!grammarBtn || !grammarBtn.parentElement) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'sidebarExegeticalCoachBtn';
        btn.className = 'glass-control w-full text-amber-800 dark:text-amber-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
        btn.title = 'Open Interactive Exegetical Coach (Unpack OT Constructs, NT Genitives, Participles, Stems, Commands, Datives & Articles)';
        btn.innerHTML = '<span class="flex items-center space-x-2.5"><i class="fa-solid fa-lightbulb text-amber-500 w-4 text-center"></i><span>Exegetical Coach</span></span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">Helper</span>';
        btn.addEventListener('click', () => openExegeticalCoachModal('construct', null, 'helper'));
        grammarBtn.insertAdjacentElement('afterend', btn);
    }

    /* =========================================================================
       4. AUTO-DETECTED "KEY GRAMMAR PATTERNS" SCANNER FOR CHAPTER BRIEFING
       ========================================================================= */
    const HIGH_SIGNAL_NT_GEN_LEMMAS = new Set([
        'θεοσ', 'χριστοσ', 'κυριοσ', 'ιησουσ', 'πνευμα', 'πιστισ', 'αγαπη', 'χαρισ', 'δικαιοσυνη', 'αμαρτια', 'δοξα', 'ζωη', 'αληθεια', 'σωτηρια'
    ]);
    const HIGH_SIGNAL_OT_STRONGS = new Set(['H3068', 'H430', 'H136', 'H6944', 'H3519', 'H7307', 'H1285', 'H8451', 'H2617']);

    function scanChapterGrammarSpotlights(bookNum, chapter, chapterVerseNums, tokMap, isOt) {
        const hits = [];
        if (!tokMap || !Array.isArray(chapterVerseNums)) return hits;

        const seenSig = new Set();
        const pushHit = (item) => {
            const sig = `${item.verse}_${item.topicId}_${item.phrase}`;
            if (seenSig.has(sig)) return;
            seenSig.add(sig);
            hits.push(item);
        };

        chapterVerseNums.forEach(vNum => {
            const toks = tokMap.get(`${bookNum}_${chapter}_${vNum}`) || [];
            if (!toks.length) return;

            if (isOt) {
                for (let i = 0; i < toks.length; i++) {
                    const t = toks[i];
                    const cleanM = String(t.morph || '').replace(/^[HA]/, '');
                    const segs = cleanM.split('/').filter(Boolean);
                    const mainSeg = segs.find(s => /^[VNA]/.test(s)) || segs[0] || '';
                    const isConstruct = /^[VNA].*c$/.test(mainSeg) && !/^V.c$/.test(mainSeg);

                    // 1. Multi-word Hebrew Construct Chain (2+ nouns, or Participle in Construct)
                    if (isConstruct && i + 1 < toks.length) {
                        let end = i + 1;
                        while (end < toks.length - 1) {
                            const em = String(toks[end].morph || '').replace(/^[HA]/, '').split('/').pop() || '';
                            if (/^[VNA].*c$/.test(em) && !/^V.c$/.test(em)) end++;
                            else break;
                        }
                        const chainLen = end - i + 1;
                        const chainToks = toks.slice(i, end + 1);
                        const phrase = chainToks.map(x => x.displaySurface || x.surface || '').join(' ');
                        const isPtcp = /^V.[rs]/.test(mainSeg);
                        const hasDivine = chainToks.some(x => HIGH_SIGNAL_OT_STRONGS.has(String(x.strongs || '').toUpperCase()));

                        if (chainLen >= 3 || isPtcp || hasDivine) {
                            pushHit({
                                priority: chainLen >= 3 ? 95 : (hasDivine ? 90 : 80),
                                verse: vNum,
                                wordIdx: i,
                                topicId: 'construct',
                                label: chainLen >= 3 ? `${chainLen}-Noun Construct Chain` : (isPtcp ? 'Participle in Construct' : 'Construct Chain'),
                                badgeColor: '#0d9488',
                                phrase,
                                surface: t.surface || '',
                                strongs: t.strongs || '',
                                morph: t.morph || '',
                                why: chainLen >= 3
                                    ? `A ${chainLen}-word stacked construct cascade—definiteness flows from the final word to the whole unit.`
                                    : (isPtcp
                                        ? 'A participle in construct names a settled group or defining identity ("those who...").'
                                        : 'Pause on "of" here: test whether this construct means Descriptive quality, Objective, Subjective, or Source.')
                            });
                            i = end;
                            continue;
                        }
                    }

                    // 2. Hebrew Infinitive Absolute + Same-Root Finite Verb ("Surely...")
                    if (/^V.a/.test(mainSeg) && i + 1 < toks.length) {
                        const nxt = toks[i + 1];
                        const st1 = String(t.strongs || '').toUpperCase();
                        const st2 = String(nxt.strongs || '').toUpperCase();
                        if (st1 && st1 === st2) {
                            pushHit({
                                priority: 98,
                                verse: vNum,
                                wordIdx: i,
                                topicId: 'verb_stems',
                                label: 'Infinitive Absolute ("Surely!")',
                                badgeColor: '#7c3aed',
                                phrase: `${t.surface || ''} ${nxt.surface || ''}`.trim(),
                                surface: t.surface || '',
                                strongs: st1,
                                morph: t.morph || '',
                                why: 'Same Hebrew root doubled (Infinitive Absolute + finite verb) for solemn certainty ("surely / certainly").'
                            });
                            continue;
                        }
                    }

                    // 3. Standout Hiphil (Causative) or Hithpael (Reflexive) Verb
                    if (/^V[ht]/.test(mainSeg)) {
                        const isHiphil = mainSeg[1] === 'h';
                        pushHit({
                            priority: isHiphil ? 68 : 74,
                            verse: vNum,
                            wordIdx: i,
                            topicId: 'verb_stems',
                            label: isHiphil ? 'Hiphil (Causative)' : 'Hithpael (Reflexive)',
                            badgeColor: '#7c3aed',
                            phrase: t.displaySurface || t.surface || '',
                            surface: t.surface || '',
                            strongs: t.strongs || '',
                            morph: t.morph || '',
                            why: isHiphil
                                ? 'Causative Hiphil stem—check who is causing someone or something else to act.'
                                : 'Hithpael stem—check for reflexive ("to oneself") or intimate reciprocal action.'
                        });
                    }
                }
            } else {
                // NT Greek Scanner
                for (let i = 0; i < toks.length; i++) {
                    const t = toks[i];
                    const [pos, p] = String(t.morph || '').split(':');

                    // 1. Granville Sharp Pattern: Article (Sg) + Noun (Sg) + καί + Noun (Sg, no article before it)
                    if (pos === 'RA' && p && p[5] === 'S' && i + 3 < toks.length) {
                        const n1 = toks[i + 1], k = toks[i + 2], n2 = toks[i + 3];
                        const [pos1, p1] = String(n1.morph || '').split(':');
                        const [pos2, p2] = String(n2.morph || '').split(':');
                        if (pos1 === 'N-' && p1 && p1[5] === 'S' && normGrk(k.lemma || k.surface) === 'και' && pos2 === 'N-' && p2 && p2[5] === 'S' && p1[4] === p2[4]) {
                            const phrase = [t, n1, k, n2].map(x => x.displaySurface || x.surface || '').join(' ');
                            pushHit({
                                priority: 99,
                                verse: vNum,
                                wordIdx: i,
                                topicId: 'article',
                                label: 'Granville Sharp Pattern',
                                badgeColor: '#059669',
                                phrase,
                                surface: t.surface || '',
                                lemma: t.lemma || '',
                                strongs: t.strongs || '',
                                morph: t.morph || '',
                                why: 'One singular article governs two singular nouns joined by καί—check if both titles describe ONE single person!'
                            });
                        }
                    }

                    // 2. High-Signal Genitive (Subjective / Objective / Source / Apposition candidate)
                    if (pos === 'N-' && p && p[4] === 'G' && i > 0) {
                        const nl = normGrk(t.lemma || t.surface);
                        const prev1 = toks[i - 1];
                        const prev2 = i >= 2 ? toks[i - 2] : null;
                        const prev1Pos = String(prev1.morph || '').split(':')[0];
                        const prev2Pos = prev2 ? String(prev2.morph || '').split(':')[0] : '';
                        const headNoun = (prev1Pos === 'N-') ? prev1 : ((prev1Pos === 'RA' && prev2Pos === 'N-') ? prev2 : null);

                        if (headNoun && HIGH_SIGNAL_NT_GEN_LEMMAS.has(nl)) {
                            const sIdx = headNoun === prev2 ? i - 2 : i - 1;
                            const phrase = toks.slice(sIdx, i + 1).map(x => x.displaySurface || x.surface || '').join(' ');
                            pushHit({
                                priority: 92,
                                verse: vNum,
                                wordIdx: i,
                                topicId: 'genitive',
                                label: 'Key Genitive ("Of")',
                                badgeColor: '#4f46e5',
                                phrase,
                                surface: t.surface || '',
                                lemma: t.lemma || '',
                                strongs: t.strongs || '',
                                morph: t.morph || '',
                                why: 'Key theological "of" phrase—unpack whether this Genitive is Subjective (doer), Objective (receiver), Source ("from"), or Apposition.'
                            });
                        }
                    }

                    // 3. Genitive Absolute (Genitive Participle near Genitive Noun/Pronoun)
                    if (pos === 'V-' && p && p[3] === 'P' && p[4] === 'G') {
                        const neigh = [toks[i - 1], toks[i + 1]].find(nt => {
                            if (!nt) return false;
                            const [np, nparse] = String(nt.morph || '').split(':');
                            return (np === 'N-' || np.startsWith('R')) && np !== 'RA' && nparse && nparse[4] === 'G';
                        });
                        if (neigh) {
                            const sIdx = Math.max(0, i - 1);
                            const eIdx = Math.min(toks.length - 1, i + 1);
                            pushHit({
                                priority: 86,
                                verse: vNum,
                                wordIdx: i,
                                topicId: 'genitive',
                                label: 'Genitive Absolute',
                                badgeColor: '#4f46e5',
                                phrase: toks.slice(sIdx, eIdx + 1).map(x => x.displaySurface || x.surface || '').join(' '),
                                surface: t.surface || '',
                                lemma: t.lemma || '',
                                strongs: t.strongs || '',
                                morph: t.morph || '',
                                why: 'Background scene-setter ("While / After...") framing the main clause of this verse.'
                            });
                        }
                    }

                    // 4. Greek Perfect Tense (Past Action with Standing Result)
                    if (pos === 'V-' && p && p[1] === 'X') {
                        pushHit({
                            priority: 82,
                            verse: vNum,
                            wordIdx: i,
                            topicId: 'verb_stems',
                            label: 'Perfect Tense (Lasting Result)',
                            badgeColor: '#7c3aed',
                            phrase: t.displaySurface || t.surface || '',
                            surface: t.surface || '',
                            lemma: t.lemma || '',
                            strongs: t.strongs || '',
                            morph: t.morph || '',
                            why: 'Greek Perfect Tense—highlights a past completed action whose results still stand right now.'
                        });
                    }

                    // 5. Articular Substantival Participle ("The one who...")
                    if (pos === 'V-' && p && p[3] === 'P' && i > 0) {
                        const prev = toks[i - 1];
                        const [pp, pparse] = String(prev.morph || '').split(':');
                        if (pp === 'RA' && pparse && pparse[4] === p[4] && pparse[5] === p[5]) {
                            pushHit({
                                priority: 75,
                                verse: vNum,
                                wordIdx: i,
                                topicId: 'participle',
                                label: 'Articular Participle',
                                badgeColor: '#0284c7',
                                phrase: `${prev.displaySurface || prev.surface} ${t.displaySurface || t.surface}`,
                                surface: t.surface || '',
                                lemma: t.lemma || '',
                                strongs: t.strongs || '',
                                morph: t.morph || '',
                                why: 'Article + Participle ("the one who...") defines someone by an ongoing character trait or action.'
                            });
                        }
                    }
                }
            }
        });

        // Sort by exegetical signal strength, then verse order, capping at top 10 diverse spotlights
        hits.sort((a, b) => (b.priority - a.priority) || (a.verse - b.verse));
        const selected = [];
        const perTopicCount = {};
        for (let i = 0; i < hits.length && selected.length < 10; i++) {
            const h = hits[i];
            const tc = perTopicCount[h.topicId] || 0;
            if (tc >= 4 && selected.length >= 6) continue;
            perTopicCount[h.topicId] = tc + 1;
            selected.push(h);
        }
        selected.sort((a, b) => a.verse - b.verse);
        return selected;
    }
    window.scanChapterGrammarSpotlights = scanChapterGrammarSpotlights;

    /* =========================================================================
       BOOT & OBSERVERS
       ========================================================================= */
    function bootExegeticalCoach() {
        ensureCoachStyles();
        injectSidebarExegeticalCoachButton();
        enhanceGrammarCompanionCards();

        const gcContainer = document.getElementById('grammarCompanionCardsContainer');
        if (gcContainer && !gcContainer.__lfCoachObserved && typeof MutationObserver !== 'undefined') {
            gcContainer.__lfCoachObserved = true;
            const mo = new MutationObserver(() => enhanceGrammarCompanionCards());
            mo.observe(gcContainer, { childList: true });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootExegeticalCoach, 450));
    } else {
        setTimeout(bootExegeticalCoach, 450);
    }
    window.addEventListener('load', () => setTimeout(bootExegeticalCoach, 700));
})();
