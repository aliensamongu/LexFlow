/* LexFlow Search, Visual Analytics, Grammar Guide & OT-in-NT Engine (js/lexflow-search-analytics.js) */
        /* =========================================================================
           OT & NT GRAMMAR, PART OF SPEECH & EXACT MORPHOLOGICAL FORM SEARCH ENGINE
           ========================================================================= */

        function decodeHebrewMorphProfile(morphCode, surface = '', lemma = '', strongs = '', gloss = '') {
            const tags = new Set();
            let pos = '';
            let mood = '';
            let stem = '';
            let caseState = '';
            let gender = '';
            let number = '';
            let person = '';

            // 1. Parse OpenScriptures morphhb code (e.g. "HVqv2ms", "HTd/Ncmpc", "HR/Ncfsc")
            const rawMorph = (morphCode || '').replace(/^[HA]/, '');
            const segments = rawMorph.split('/').filter(Boolean);
            const mainSeg = segments.length > 0 ? segments[segments.length - 1] : '';

            // Check prefix segments (e.g. R = Preposition, T = Particle/Article, C = Conjunction)
            segments.slice(0, -1).forEach(seg => {
                if (seg.startsWith('R')) { tags.add('Preposition'); tags.add('Dative'); }
                if (seg.startsWith('Td')) { tags.add('Article'); tags.add('Particle'); }
                if (seg.startsWith('C')) { tags.add('Conjunction'); }
            });

            if (mainSeg) {
                const pChar = mainSeg[0];
                if (pChar === 'V') {
                    pos = 'Verb';
                    tags.add('Verb');
                    const stemChar = mainSeg[1] || '';
                    const conjChar = mainSeg[2] || '';
                    const stemMap = {
                        'q': 'Qal', 'N': 'Niphal', 'p': 'Piel', 'P': 'Pual',
                        'h': 'Hiphil', 'H': 'Hophal', 't': 'Hithpael', 'o': 'Polel', 'M': 'Poal'
                    };
                    if (stemMap[stemChar]) {
                        stem = stemMap[stemChar];
                        tags.add(stem);
                        if (stem === 'Qal') tags.add('Active');
                        if (stem === 'Niphal' || stem === 'Pual' || stem === 'Hophal') tags.add('Passive');
                        if (stem === 'Hithpael') tags.add('Middle');
                    }
                    const conjMap = {
                        'p': 'Perfect', 'q': 'Perfect',
                        'i': 'Imperfect', 'w': 'Imperfect',
                        'v': 'Imperative',
                        'r': 'Participle', 's': 'Participle',
                        'a': 'Infinitive', 'c': 'Infinitive',
                        'j': 'Jussive', 'h': 'Cohortative'
                    };
                    if (conjMap[conjChar]) {
                        mood = conjMap[conjChar];
                        tags.add(mood);
                        if (conjChar === 'p' || conjChar === 'q' || conjChar === 'i' || conjChar === 'w') tags.add('Indicative');
                        if (conjChar === 'j' || conjChar === 'h') tags.add('Subjunctive');
                        if (conjChar === 'r') tags.add('Active');
                        if (conjChar === 's') tags.add('Passive');
                    }
                    const rest = mainSeg.slice(3);
                    if (rest.includes('1')) { person = '1st Person'; tags.add('1st Person'); }
                    if (rest.includes('2')) { person = '2nd Person'; tags.add('2nd Person'); }
                    if (rest.includes('3')) { person = '3rd Person'; tags.add('3rd Person'); }
                    if (rest.includes('m')) { gender = 'Masculine'; tags.add('Masculine'); }
                    if (rest.includes('f')) { gender = 'Feminine'; tags.add('Feminine'); }
                    if (rest.includes('s')) { number = 'Singular'; tags.add('Singular'); }
                    if (rest.includes('p')) { number = 'Plural'; tags.add('Plural'); }
                    if (rest.includes('c')) { caseState = 'Construct'; tags.add('Construct'); tags.add('Genitive'); }
                    if (rest.includes('a')) { caseState = 'Absolute'; tags.add('Absolute'); tags.add('Nominative'); }
                } else if (pChar === 'N') {
                    pos = 'Noun';
                    tags.add('Noun');
                    const rest = mainSeg.slice(2);
                    if (rest.includes('m')) { gender = 'Masculine'; tags.add('Masculine'); }
                    if (rest.includes('f')) { gender = 'Feminine'; tags.add('Feminine'); }
                    if (rest.includes('s')) { number = 'Singular'; tags.add('Singular'); }
                    if (rest.includes('p')) { number = 'Plural'; tags.add('Plural'); }
                    if (rest.includes('d')) { number = 'Dual'; tags.add('Dual'); }
                    if (rest.includes('c')) { caseState = 'Construct'; tags.add('Construct'); tags.add('Genitive'); }
                    if (rest.includes('a')) { caseState = 'Absolute'; tags.add('Absolute'); tags.add('Nominative'); }
                } else if (pChar === 'A') {
                    pos = 'Adjective';
                    tags.add('Adjective');
                    const rest = mainSeg.slice(2);
                    if (rest.includes('m')) { gender = 'Masculine'; tags.add('Masculine'); }
                    if (rest.includes('f')) { gender = 'Feminine'; tags.add('Feminine'); }
                    if (rest.includes('s')) { number = 'Singular'; tags.add('Singular'); }
                    if (rest.includes('p')) { number = 'Plural'; tags.add('Plural'); }
                    if (rest.includes('c')) { caseState = 'Construct'; tags.add('Construct'); tags.add('Genitive'); }
                    if (rest.includes('a')) { caseState = 'Absolute'; tags.add('Absolute'); }
                } else if (pChar === 'P') {
                    pos = 'Pronoun';
                    tags.add('Pronoun');
                } else if (pChar === 'R') {
                    pos = 'Preposition';
                    tags.add('Preposition');
                } else if (pChar === 'D') {
                    pos = 'Adverb';
                    tags.add('Adverb');
                } else if (pChar === 'C') {
                    pos = 'Conjunction';
                    tags.add('Conjunction');
                } else if (pChar === 'T') {
                    pos = 'Particle';
                    tags.add('Particle');
                }
            }

            // 2. Fallback heuristic analysis if morphCode was empty (e.g. from WLCC or Strong's dictionary)
            if (!pos) {
                const cons = normalizeHebrewConsonants(surface || lemma);
                const gLower = (gloss || '').toLowerCase();
                if (/\bto\s+[a-z]+/i.test(gLower)) {
                    pos = 'Verb';
                    tags.add('Verb');
                    if (cons.startsWith('ו') && (surface || '').includes('ַ')) {
                        mood = 'Imperfect';
                        tags.add('Imperfect');
                        tags.add('Indicative');
                    } else if (cons.startsWith('ה') && cons.length >= 4) {
                        stem = 'Hiphil';
                        tags.add('Hiphil');
                    } else {
                        stem = 'Qal';
                        tags.add('Qal');
                        tags.add('Active');
                    }
                } else {
                    pos = 'Noun';
                    tags.add('Noun');
                }
                if (cons.endsWith('ים')) { gender = 'Masculine'; number = 'Plural'; tags.add('Masculine'); tags.add('Plural'); }
                else if (cons.endsWith('ות')) { gender = 'Feminine'; number = 'Plural'; tags.add('Feminine'); tags.add('Plural'); }
                else if (cons.endsWith('ה') || cons.endsWith('ת')) { gender = 'Feminine'; number = 'Singular'; tags.add('Feminine'); tags.add('Singular'); }
                else { gender = 'Masculine'; number = 'Singular'; tags.add('Masculine'); tags.add('Singular'); }
            }

            const summaryParts = [pos, stem, mood, caseState, gender, number, person].filter(Boolean);
            return {
                pos,
                mood,
                stem,
                voice: stem,
                caseState,
                gender,
                number,
                person,
                tags: Array.from(tags),
                summary: summaryParts.join(', ') || 'Hebrew Word'
            };
        }

        const greekPrepositionsSet = new Set(['εν', 'εις', 'εκ', 'εξ', 'απο', 'προς', 'δια', 'υπο', 'επι', 'κατα', 'μετα', 'περι', 'υπερ', 'παρα', 'προ', 'συν', 'ανα', 'αντι', 'αχρι', 'μεχρι', 'εως', 'χωρις', 'ενωπιον']);
        const greekConjunctionsSet = new Set(['και', 'δε', 'γαρ', 'ουν', 'αλλα', 'αλλ', 'οτι', 'ινα', 'ως', 'ει', 'εαν', 'ουδε', 'μηδε', 'ουτε', 'μητε', 'τε', 'καθως', 'ωστε', 'διο', 'αρα', 'επει', 'επειδη']);
        const greekPronounsSet = new Set(['αυτος', 'αυτου', 'αυτω', 'αυτον', 'αυτη', 'αυτης', 'αυτην', 'αυτο', 'αυτων', 'αυτοις', 'αυτους', 'αυτας', 'αυτα', 'εγω', 'μου', 'μοι', 'με', 'ημεις', 'ημων', 'ημιν', 'ημας', 'συ', 'σου', 'σοι', 'σε', 'υμεις', 'υμων', 'υμιν', 'υμας', 'ουτος', 'τουτο', 'τουτου', 'τουτω', 'ταυτα', 'ουτοι', 'εκεινος', 'ος', 'η', 'ο', 'ου', 'ω', 'ον', 'ης', 'ην', 'οι', 'ων', 'οις', 'ους', 'αι', 'ας', 'α', 'τις', 'τι', 'τινος', 'εαυτου', 'εαυτον', 'εαυτοις', 'αλληλων']);
        const greekArticlesSet = new Set(['ο', 'η', 'το', 'του', 'της', 'τω', 'τη', 'τον', 'την', 'οι', 'αι', 'τα', 'των', 'τοις', 'ταις', 'τους', 'τας']);
        const greekKnownImperativesSet = new Set(['ιδου', 'ιδε', 'λαβε', 'λαβετε', 'φαγειν', 'φαγετε', 'πιετε', 'υπαγε', 'υπαγετε', 'ερχου', 'ερχεσθε', 'ακολουθει', 'ακολουθειτε', 'πιστευε', 'πιστευετε', 'χαιρε', 'χαιρετε', 'προσευχεσθε', 'γρηγορειτε', 'στητε', 'αγαπατε', 'αγαπησατε', 'μετανοειτε', 'μετανοησον', 'ακουε', 'ακουετε', 'βλεπε', 'βλεπετε', 'ορα', 'ορατε', 'φοβου', 'φοβεισθε', 'θαρσει', 'θαρσειτε']);

        function analyzeGreekTokenMorphology(surface = '', lemma = '', strongs = '', gloss = '', morphHint = '') {
            // 0. If authentic MorphGNT code is available (e.g. "V-:--PAPGMS-" or "V-:2PAD-S--" or "N-:----GMS-"), decode it directly!
            if (morphHint && morphHint.includes(':')) {
                const [posCode, parseCode] = morphHint.split(':');
                const tags = new Set();
                let pos = '';
                let mood = '';
                let voice = '';
                let tense = '';
                let caseState = '';
                let gender = '';
                let number = '';
                let person = '';

                if (posCode === 'V-') { pos = 'Verb'; tags.add('Verb'); }
                else if (posCode === 'N-') { pos = 'Noun'; tags.add('Noun'); }
                else if (posCode === 'A-') { pos = 'Adjective'; tags.add('Adjective'); }
                else if (posCode === 'RA') { pos = 'Particle'; tags.add('Particle'); tags.add('Article'); }
                else if (posCode && posCode.startsWith('R')) { pos = 'Pronoun'; tags.add('Pronoun'); }
                else if (posCode === 'P-') { pos = 'Preposition'; tags.add('Preposition'); }
                else if (posCode === 'C-') { pos = 'Conjunction'; tags.add('Conjunction'); }
                else if (posCode === 'D-') { pos = 'Adverb'; tags.add('Adverb'); }
                else { pos = 'Particle'; tags.add('Particle'); }

                if (parseCode && parseCode.length >= 7) {
                    const pChar = parseCode[0];
                    const tChar = parseCode[1];
                    const vChar = parseCode[2];
                    const mChar = parseCode[3];
                    const cChar = parseCode[4];
                    const nChar = parseCode[5];
                    const gChar = parseCode[6];

                    if (pChar === '1') { person = '1st Person'; tags.add('1st Person'); }
                    else if (pChar === '2') { person = '2nd Person'; tags.add('2nd Person'); }
                    else if (pChar === '3') { person = '3rd Person'; tags.add('3rd Person'); }

                    if (tChar === 'P') { tense = 'Present'; tags.add('Present'); }
                    else if (tChar === 'I') { tense = 'Imperfect'; tags.add('Imperfect'); }
                    else if (tChar === 'F') { tense = 'Future'; tags.add('Future'); }
                    else if (tChar === 'A') { tense = 'Aorist'; tags.add('Aorist'); }
                    else if (tChar === 'X' || tChar === 'Y') { tense = 'Perfect'; tags.add('Perfect'); }

                    if (vChar === 'A') { voice = 'Active'; tags.add('Active'); }
                    else if (vChar === 'M') { voice = 'Middle'; tags.add('Middle'); }
                    else if (vChar === 'P') { voice = 'Passive'; tags.add('Passive'); }

                    if (mChar === 'I') { mood = 'Indicative'; tags.add('Indicative'); tags.add('Verb'); }
                    else if (mChar === 'D') { mood = 'Imperative'; tags.add('Imperative'); tags.add('Verb'); }
                    else if (mChar === 'S') { mood = 'Subjunctive'; tags.add('Subjunctive'); tags.add('Verb'); }
                    else if (mChar === 'O') { mood = 'Optative'; tags.add('Optative'); tags.add('Verb'); }
                    else if (mChar === 'N') { mood = 'Infinitive'; tags.add('Infinitive'); tags.add('Verb'); }
                    else if (mChar === 'P') { mood = 'Participle'; tags.add('Participle'); tags.add('Verb'); }

                    if (cChar === 'N') { caseState = 'Nominative'; tags.add('Nominative'); }
                    else if (cChar === 'G') { caseState = 'Genitive'; tags.add('Genitive'); }
                    else if (cChar === 'D') { caseState = 'Dative'; tags.add('Dative'); }
                    else if (cChar === 'A') { caseState = 'Accusative'; tags.add('Accusative'); }
                    else if (cChar === 'V') { caseState = 'Vocative'; tags.add('Vocative'); }

                    if (nChar === 'S') { number = 'Singular'; tags.add('Singular'); }
                    else if (nChar === 'P') { number = 'Plural'; tags.add('Plural'); }

                    if (gChar === 'M') { gender = 'Masculine'; tags.add('Masculine'); }
                    else if (gChar === 'F') { gender = 'Feminine'; tags.add('Feminine'); }
                    else if (gChar === 'N') { gender = 'Neuter'; tags.add('Neuter'); }
                }

                const summaryParts = [pos, tense, voice, mood, caseState, gender, number, person].filter(Boolean);
                return {
                    pos,
                    tense,
                    mood,
                    voice,
                    stem: '',
                    caseState,
                    gender,
                    number,
                    person,
                    tags: Array.from(tags),
                    summary: summaryParts.join(', ') || 'Greek Word'
                };
            }
            const tags = new Set();
            const normSurf = normalizeGreekWord(surface);
            const normLem = normalizeGreekWord(lemma || surface);
            const gLower = (gloss || '').toLowerCase();

            let pos = '';
            let mood = '';
            let voice = '';
            let tense = '';
            let caseState = '';
            let gender = '';
            let number = '';
            let person = '';

            // 1. Check Article / Preposition / Conjunction / Pronoun first
            if (strongs === 'G3588' || greekArticlesSet.has(normSurf)) {
                pos = 'Particle';
                tags.add('Particle');
                tags.add('Article');
                if (['ο', 'του', 'τω', 'τον', 'οι', 'των', 'τοις', 'τους'].includes(normSurf)) { gender = 'Masculine'; tags.add('Masculine'); }
                else if (['η', 'της', 'τη', 'την', 'αι', 'ταις', 'τας'].includes(normSurf)) { gender = 'Feminine'; tags.add('Feminine'); }
                else { gender = 'Neuter'; tags.add('Neuter'); }
                if (['ο', 'η', 'το', 'οι', 'αι', 'τα'].includes(normSurf)) { caseState = 'Nominative'; tags.add('Nominative'); }
                else if (['του', 'της', 'των'].includes(normSurf)) { caseState = 'Genitive'; tags.add('Genitive'); }
                else if (['τω', 'τη', 'τοις', 'ταις'].includes(normSurf)) { caseState = 'Dative'; tags.add('Dative'); }
                else { caseState = 'Accusative'; tags.add('Accusative'); }
                number = ['οι', 'αι', 'τα', 'των', 'τοις', 'ταις', 'τους', 'τας'].includes(normSurf) ? 'Plural' : 'Singular';
                tags.add(number);
            } else if (greekPrepositionsSet.has(normSurf) || greekPrepositionsSet.has(normLem)) {
                pos = 'Preposition';
                tags.add('Preposition');
            } else if (greekConjunctionsSet.has(normSurf) || greekConjunctionsSet.has(normLem)) {
                pos = 'Conjunction';
                tags.add('Conjunction');
            } else if (greekPronounsSet.has(normSurf) || greekPronounsSet.has(normLem)) {
                pos = 'Pronoun';
                tags.add('Pronoun');
                if (normSurf.endsWith('ου') || normSurf.endsWith('ης') || normSurf.endsWith('ων')) { caseState = 'Genitive'; tags.add('Genitive'); }
                else if (normSurf.endsWith('ω') || normSurf.endsWith('οις') || normSurf.endsWith('αις') || normSurf.endsWith('ιν')) { caseState = 'Dative'; tags.add('Dative'); }
                else if (normSurf.endsWith('ον') || normSurf.endsWith('ην') || normSurf.endsWith('ους') || normSurf.endsWith('ας')) { caseState = 'Accusative'; tags.add('Accusative'); }
                else { caseState = 'Nominative'; tags.add('Nominative'); }
                number = (normSurf.endsWith('ων') || normSurf.endsWith('οις') || normSurf.endsWith('ους') || normSurf.endsWith('αις') || normSurf.endsWith('ας') || normSurf.endsWith('οι') || normSurf.endsWith('αι') || normSurf.endsWith('εις') || normSurf.endsWith('ιν')) ? 'Plural' : 'Singular';
                tags.add(number);
            } else {
                // Determine if Lemma is Verb, Noun, Adjective, or Adverb
                const isVerbLemma = normLem.endsWith('ω') || normLem.endsWith('ομαι') || normLem.endsWith('εομαι') || normLem.endsWith('αομαι') || normLem.endsWith('ωμαι') || normLem.endsWith('μι') || normLem.endsWith('αμαι') || /\bto\s+[a-z]/i.test(gLower) || /(ησεν|ασεν|εσεν|ωσεν|ησαν|ασαν|εσαν|ωσαν|ηκα|ακα|εκα|ωκα|ηκεν|ακεν|εκεν|ωκεν|ομεν|ετε|ουσιν|ουσι|ομαι|εται|ονται|θην|θης|θη|θησαν)$/.test(normSurf);

                // Check Participle Endings (Exact Case, Gender, Number, Voice!)
                const ptcpPatterns = [
                    // Active / Aorist Passive Participles: Genitive Masculine/Neuter Singular (-οντος, -αντος, -εντος, -θεντος, -κοτος)
                    { rx: /(οντος|αντος|ουντος|εντος|θεντος|κοτος)$/, voice: 'Active', caseState: 'Genitive', gender: 'Masculine', number: 'Singular' },
                    // Middle/Passive Participles: Genitive Masculine/Neuter Singular (-ομενου, -ουμενου, -αμενου, -μενου)
                    { rx: /(ομενου|ουμενου|αμενου|μενου)$/, voice: 'Middle', caseState: 'Genitive', gender: 'Masculine', number: 'Singular' },
                    // Genitive Feminine Singular Participles (-ουσης, -ασης, -εισης, -θεισης, -ομενης, -μενης)
                    { rx: /(ουσης|ασης|εισης|θεισης|ομενης|ουμενης|αμενης|μενης)$/, voice: 'Active', caseState: 'Genitive', gender: 'Feminine', number: 'Singular' },
                    // Genitive Plural Participles (-οντων, -αντων, -ουντων, -θεντων, -κοτων, -ομενων, -μενων)
                    { rx: /(οντων|αντων|ουντων|θεντων|κοτων|ομενων|ουμενων|αμενων|μενων)$/, voice: 'Active', caseState: 'Genitive', gender: 'Masculine', number: 'Plural' },
                    // Dative Masculine/Neuter Singular Participles (-οντι, -αντι, -ουντι, -θεντι, -κοτι, -ομενω, -μενω)
                    { rx: /(οντι|αντι|ουντι|θεντι|κοτι|ομενω|ουμενω|αμενω|μενω)$/, voice: 'Active', caseState: 'Dative', gender: 'Masculine', number: 'Singular' },
                    // Dative Plural Participles (-ουσιν, -ασιν, -θεισιν, -ομενοις, -μενοις, -ομεναις)
                    { rx: /(ομενοις|ουμενοις|αμενοις|μενοις|ουσαις|ομεναις)$/, voice: 'Middle', caseState: 'Dative', gender: 'Masculine', number: 'Plural' },
                    // Accusative Masculine Singular Participles (-οντα, -αντα, -ουντα, -θεντα, -κοτα, -ομενον, -μενον)
                    { rx: /(οντα|αντα|ουντα|θεντα|κοτα|ομενον|ουμενον|αμενον|μενον)$/, voice: 'Active', caseState: 'Accusative', gender: 'Masculine', number: 'Singular' },
                    // Accusative Feminine Singular Participles (-ουσαν, -ασαν, -θεισαν, -ομενην, -μενην)
                    { rx: /(ουσαν|ασαν|θεισαν|ομενην|μενην)$/, voice: 'Active', caseState: 'Accusative', gender: 'Feminine', number: 'Singular' },
                    // Accusative Masculine Plural Participles (-οντας, -αντας, -ουντας, -θεντας, -ομενους, -μενους)
                    { rx: /(οντας|αντας|ουντας|θεντας|ομενους|ουμενους|αμενους|μενους)$/, voice: 'Active', caseState: 'Accusative', gender: 'Masculine', number: 'Plural' },
                    // Nominative Masculine Singular Participles (-ων, -ας, -θεις, -κως, -ομενος, -ουμενος, -αμενος, -μενος)
                    { rx: /(ομενος|ουμενος|αμενος|μενος)$/, voice: 'Middle', caseState: 'Nominative', gender: 'Masculine', number: 'Singular' },
                    { rx: /(θεις|κως)$/, voice: 'Passive', caseState: 'Nominative', gender: 'Masculine', number: 'Singular' },
                    // Nominative Feminine Singular Participles (-ουσα, -ασα, -θεισα, -υια, -ομενη, -μενη)
                    { rx: /(ουσα|ασα|θεισα|υια|ομενη|ουμενη|αμενη|μενη)$/, voice: 'Active', caseState: 'Nominative', gender: 'Feminine', number: 'Singular' },
                    // Nominative Masculine Plural Participles (-οντες, -αντες, -ουντες, -θεντες, -κοτες, -ομενοι, -μενοι)
                    { rx: /(οντες|αντες|ουντες|θεντες|κοτες|ομενοι|ουμενοι|αμενοι|μενοι)$/, voice: 'Active', caseState: 'Nominative', gender: 'Masculine', number: 'Plural' },
                    // Nominative Feminine Plural Participles (-ουσαι, -ασαι, -θεισαι, -ομεναι, -μεναι)
                    { rx: /(ουσαι|ασαι|θεισαι|ομεναι|μεναι)$/, voice: 'Active', caseState: 'Nominative', gender: 'Feminine', number: 'Plural' }
                ];

                let matchedPtcp = null;
                for (const pat of ptcpPatterns) {
                    if (normSurf.length >= 4 && pat.rx.test(normSurf)) {
                        matchedPtcp = pat;
                        break;
                    }
                }
                if (!matchedPtcp && isVerbLemma && normSurf.endsWith('ων') && !normSurf.endsWith('μων')) {
                    matchedPtcp = { voice: 'Active', caseState: 'Nominative', gender: 'Masculine', number: 'Singular' };
                }

                if (matchedPtcp && (isVerbLemma || /(μενος|μενου|μενω|μενον|μενοι|μενων|μενοις|μενους|οντος|οντες|οντων|θεις|θεντος|θεντες|κως|κοτος)$/.test(normSurf))) {
                    pos = 'Verb';
                    mood = 'Participle';
                    voice = normSurf.includes('θη') || normSurf.includes('θεν') || normSurf.includes('θεις') ? 'Passive' : matchedPtcp.voice;
                    caseState = matchedPtcp.caseState;
                    gender = matchedPtcp.gender;
                    number = matchedPtcp.number;
                    tags.add('Verb');
                    tags.add('Participle');
                    tags.add(voice);
                    if (voice === 'Middle') tags.add('Passive');
                    tags.add(caseState);
                    tags.add(gender);
                    tags.add(number);
                } else if (isVerbLemma || greekKnownImperativesSet.has(normSurf)) {
                    pos = 'Verb';
                    tags.add('Verb');
                    // Check Infinitive
                    if (/(ειν|σαι|ναι|εσθαι|ασθαι|θηναι|εναι)$/.test(normSurf) && normSurf.length >= 4) {
                        mood = 'Infinitive';
                        voice = /(εσθαι|ασθαι|θηναι)$/.test(normSurf) ? 'Passive' : 'Active';
                        tags.add('Infinitive');
                        tags.add(voice);
                    }
                    // Check Imperative
                    else if (greekKnownImperativesSet.has(normSurf) || /(ετω|ετωσαν|ατω|ατωσαν|θητι|θητω|εσθω|ασθω|ησον|ασον|ησατε|ατε|θητε)$/.test(normSurf)) {
                        mood = 'Imperative';
                        voice = /(θητι|θητω|θητε|εσθω|ασθω|εσθε)$/.test(normSurf) ? 'Passive' : 'Active';
                        number = /(ετε|ατε|θητε|εσθε|ασθε|ετωσαν|ατωσαν)$/.test(normSurf) ? 'Plural' : 'Singular';
                        person = /(ετω|ατω|θητω|εσθω|ετωσαν)$/.test(normSurf) ? '3rd Person' : '2nd Person';
                        tags.add('Imperative');
                        tags.add(voice);
                        tags.add(number);
                        tags.add(person);
                    }
                    // Check Subjunctive
                    else if (/(ωμεν|ητε|ωσιν|ωμαι|ηται|ωνται|σωμεν|σητε|σωσιν|θωμεν|θωσιν)$/.test(normSurf)) {
                        mood = 'Subjunctive';
                        voice = /(ωμαι|ηται|ωνται|θωμεν|θωσιν)$/.test(normSurf) ? 'Passive' : 'Active';
                        number = /(ωμεν|ητε|ωσιν|ωνται|σωμεν|σητε|σωσιν|θωμεν|θωσιν)$/.test(normSurf) ? 'Plural' : 'Singular';
                        tags.add('Subjunctive');
                        tags.add(voice);
                        tags.add(number);
                    }
                    // Default Finite Verb: Indicative
                    else {
                        mood = 'Indicative';
                        voice = /(ομαι|εται|ονται|ομεθα|θη|θησαν)$/.test(normSurf) ? 'Passive' : 'Active';
                        number = /(ομεν|ετε|ουσιν|ουσι|αν|ον|καμεν|κασιν|ονται|θησαν)$/.test(normSurf) ? 'Plural' : 'Singular';
                        tags.add('Indicative');
                        tags.add(voice);
                        tags.add(number);
                    }
                } else {
                    // Noun / Adjective / Adverb
                    if (normSurf.endsWith('ως') && normLem.endsWith('ως')) {
                        pos = 'Adverb';
                        tags.add('Adverb');
                    } else if (/(good|holy|righteous|great|new|eternal|faithful|beloved|blessed|pure|true|dead|living|first|last|all|every|many|one)/i.test(gLower)) {
                        pos = 'Adjective';
                        tags.add('Adjective');
                    } else {
                        pos = 'Noun';
                        tags.add('Noun');
                    }

                    if (pos === 'Noun' || pos === 'Adjective') {
                        if (/(ου|ης|εως|ματος|ων)$/.test(normSurf)) { caseState = 'Genitive'; tags.add('Genitive'); }
                        else if (/(ω|η|ει|ματι|οις|αις|σιν|σι)$/.test(normSurf)) { caseState = 'Dative'; tags.add('Dative'); }
                        else if (/(ον|ην|αν|ιν|μα|ους|ας)$/.test(normSurf)) { caseState = 'Accusative'; tags.add('Accusative'); }
                        else { caseState = 'Nominative'; tags.add('Nominative'); }

                        if (/(ων|οις|αις|ους|ας|οι|αι|εις|τα|ματων|σιν)$/.test(normSurf)) { number = 'Plural'; tags.add('Plural'); }
                        else { number = 'Singular'; tags.add('Singular'); }

                        if (normLem.endsWith('η') || normLem.endsWith('α') || normLem.endsWith('ις') || normSurf.endsWith('ης') || normSurf.endsWith('ην')) {
                            gender = 'Feminine';
                            tags.add('Feminine');
                        } else if (normLem.endsWith('ον') || normLem.endsWith('μα')) {
                            gender = 'Neuter';
                            tags.add('Neuter');
                        } else {
                            gender = 'Masculine';
                            tags.add('Masculine');
                        }
                    }
                }
            }

            const summaryParts = [pos, mood, voice, caseState, gender, number, person].filter(Boolean);
            return {
                pos,
                tense,
                mood,
                voice,
                stem: '',
                caseState,
                gender,
                number,
                person,
                tags: Array.from(tags),
                summary: summaryParts.join(', ') || 'Greek Word'
            };
        }

        function analyzeTokenMorphology(tok, isOt) {
            if (isOt) {
                const resolved = resolveHebrewSurfaceWord(tok.surface || '', tok.strongs || '');
                return {
                    ...decodeHebrewMorphProfile(tok.morph || '', tok.surface || '', resolved.lemma || tok.surface, resolved.strongs || tok.strongs || '', resolved.gloss || ''),
                    resolved
                };
            } else {
                const resolved = resolveGreekSurfaceWord(tok.surface || '', tok.lemma || '', tok.strongs || '');
                return {
                    ...analyzeGreekTokenMorphology(tok.surface || '', resolved.lemma || tok.lemma || tok.surface, resolved.strongs || tok.strongs || '', resolved.gloss || '', tok.morph || ''),
                    resolved
                };
            }
        }

        const curatedGrammarCrossRefSuggestions = {
            'Imperative': [
                { ref: '1 Peter 1:13-16', title: '1 Peter 1:13–16 (NT Apostolic Imperatives)', desc: 'Classic chain of Urgent Aorist Imperatives: "gird up the loins of your mind... set your hope fully... be holy in all your conduct."' },
                { ref: 'Ephesians 6:10-17', title: 'Ephesians 6:10–17 (Armor of God Imperatives)', desc: 'Rich series of Greek Imperatives ("be strong", "put on", "stand firm", "take up") supported by subordinate participles.' },
                { ref: 'Deuteronomy 6:4-7', title: 'Deuteronomy 6:4–7 (The Shema — Hebrew Imperative)', desc: 'Opens with the famous Qal Imperative שְׁמַע (Shema, "Hear / Listen, O Israel!") followed by covenant commands.' },
                { ref: 'Isaiah 6:8-10', title: 'Isaiah 6:8–10 (Prophetic Commission Imperatives)', desc: 'Divine commission using Hebrew Imperatives: "Go (לֵךְ), and say to this people: Keep on hearing..."' }
            ],
            'Participle': [
                { ref: 'Isaiah 6:1-3', title: 'Isaiah 6:1–3 (Throne Room Participles)', desc: 'Vivid Hebrew Participles painting an ongoing scene: the Lord "sitting" (יֹשֵׁב), his robe "filling" (מְלֵאִים), seraphim "standing" (עֹמְדִים).' },
                { ref: '1 Peter 1:3-9', title: '1 Peter 1:3–9 (Cascading Greek Participles)', desc: 'One continuous Greek sentence driven by Participles ("rejoicing", "grieved", "not having seen", "believing", "receiving").' },
                { ref: 'Ephesians 1:3-14', title: 'Ephesians 1:3–14 (Hymn of Redemption Participles)', desc: 'Paul links every spiritual blessing with Genitive, Nominative, and Accusative Participles ("having predestined", "having made known").' },
                { ref: 'Colossians 1:9-12', title: 'Colossians 1:9–12 (Four Walk Participles)', desc: 'Four Greek Participles defining a worthy walk: "bearing fruit", "increasing", "being strengthened", "giving thanks".' }
            ],
            'Infinitive': [
                { ref: 'Genesis 1:14-18', title: 'Genesis 1:14–18 (Purpose Infinitives in Creation)', desc: 'Repeated Hebrew Infinitive Constructs with לְ ("to divide", "to give light", "to rule over the day and night").' },
                { ref: 'Romans 3:24-26', title: 'Romans 3:24–26 (Greek Purpose Infinitives)', desc: 'Uses Greek Infinitives ("to demonstrate His righteousness") to show the ultimate purpose of the cross.' }
            ],
            'Hiphil': [
                { ref: 'Genesis 1:4-7', title: 'Genesis 1:4–7 (Causative Hiphil — "Divided / Separated")', desc: 'God causes a separation (וַיַּבְדֵּל, Hiphil Imperfect of בדל) between light and darkness, and waters from waters.' },
                { ref: 'Numbers 6:24-26', title: 'Numbers 6:24–26 (Aaronic Blessing — Hiphil)', desc: '"The LORD make His face shine (יָאֵר, Hiphil) upon you and be gracious to you."' }
            ],
            'Default': [
                { ref: 'Isaiah 6:1-8', title: 'Isaiah 6:1–8 (Hebrew Narrative, Participles & Imperatives)', desc: 'Rich Old Testament passage combining narrative verbs, descriptive participles, construct nouns, and prophetic imperatives.' },
                { ref: '1 Peter 1:1-9', title: '1 Peter 1:1–9 (Greek Participles, Genitive Chains & Clauses)', desc: 'Ideal New Testament passage for exploring Greek cases, participles, and subordinate thought-flow clauses.' },
                { ref: 'Genesis 1:1-8', title: 'Genesis 1:1–8 (Creation Narrative & Jussives)', desc: 'Explore Hebrew wayyiqtol narrative verbs, jussives ("Let there be..."), and Hiphil causative stems.' }
            ]
        };

        let activeGrammarSearchTab = 'current';

        function getSavedLastFiveSearches() {
            try {
                const raw = localStorage.getItem('lexflow_last_five_searches_v1');
                const arr = raw ? JSON.parse(raw) : [];
                return Array.isArray(arr) ? arr.slice(0, 5) : [];
            } catch (e) {
                return [];
            }
        }

        function recordSearchInLastFiveHistory(entry) {
            if (!entry || (!entry.rawQuery && (!entry.dropdownTags || entry.dropdownTags.length === 0))) return;
            const list = getSavedLastFiveSearches();
            const sig = [
                (entry.rawQuery || '').trim().toLowerCase(),
                (entry.dropdownTags || []).join(','),
                entry.scope || 'both',
                entry.unitType || 'verse',
                (entry.bookChapFilterRaw || '').trim().toLowerCase()
            ].join('||');

            const filtered = list.filter(item => item.sig !== sig);
            filtered.unshift({
                sig: sig,
                rawQuery: entry.rawQuery || '',
                dropdownValues: entry.dropdownValues || {},
                dropdownTags: entry.dropdownTags || [],
                scope: entry.scope || 'both',
                unitType: entry.unitType || 'verse',
                bookChapFilterRaw: entry.bookChapFilterRaw || '',
                hitCount: entry.hitCount || 0,
                bookCount: entry.bookCount || 0,
                timestamp: Date.now()
            });
            const trimmed = filtered.slice(0, 5);
            try {
                localStorage.setItem('lexflow_last_five_searches_v1', JSON.stringify(trimmed));
            } catch (e) {}
            updateLastFiveSearchesTabBadge();
            renderLastFiveSearchesTab();
            saveUniversalProfileState();
        }

        function updateLastFiveSearchesTabBadge() {
            const lbl = document.getElementById('lastFiveSearchesTabLabel');
            const list = getSavedLastFiveSearches();
            if (lbl) {
                lbl.textContent = `Last 5 Searches (${list.length}/5)`;
            }
        }

        function switchGrammarSearchTab(tabName) {
            activeGrammarSearchTab = tabName === 'history' ? 'history' : 'current';
            const curBtn = document.getElementById('grammarSearchTabBtn_current');
            const histBtn = document.getElementById('grammarSearchTabBtn_history');
            const curBox = document.getElementById('grammarSearchResultsContainer');
            const histBox = document.getElementById('grammarLastFiveSearchesContainer');

            if (activeGrammarSearchTab === 'history') {
                if (curBtn) curBtn.className = 'px-3 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-zinc-700 font-bold text-[11px] border border-gray-300/80 dark:border-zinc-700 transition cursor-pointer flex items-center space-x-1.5';
                if (histBtn) histBtn.className = 'px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[11px] shadow-sm transition cursor-pointer flex items-center space-x-1.5';
                if (curBox) curBox.classList.add('hidden');
                if (histBox) histBox.classList.remove('hidden');
                renderLastFiveSearchesTab();
            } else {
                if (curBtn) curBtn.className = 'px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[11px] shadow-sm transition cursor-pointer flex items-center space-x-1.5';
                if (histBtn) histBtn.className = 'px-3 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-zinc-700 font-bold text-[11px] border border-gray-300/80 dark:border-zinc-700 transition cursor-pointer flex items-center space-x-1.5';
                if (curBox) curBox.classList.remove('hidden');
                if (histBox) histBox.classList.add('hidden');
            }
            updateLastFiveSearchesTabBadge();
        }

        function renderLastFiveSearchesTab() {
            const histBox = document.getElementById('grammarLastFiveSearchesContainer');
            if (!histBox) return;
            const list = getSavedLastFiveSearches();
            updateLastFiveSearchesTabBadge();

            if (list.length === 0) {
                histBox.innerHTML = `
                    <div class="p-8 text-center rounded-2xl bg-white/90 dark:bg-zinc-800/90 border border-gray-200 dark:border-zinc-700 max-w-xl mx-auto my-6 space-y-2">
                        <div class="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                            <i class="fa-solid fa-clock-rotate-left"></i>
                        </div>
                        <div class="text-sm font-bold text-gray-900 dark:text-white">No Recent Searches Yet</div>
                        <p class="text-xs text-gray-500 dark:text-gray-400">Your last 5 executed searches are automatically saved here so you can re-run or compare them anytime with 1 click.</p>
                    </div>
                `;
                return;
            }

            const scopeNames = {
                both: 'Both OT & NT',
                nt: 'New Testament (Greek)',
                ot: 'Old Testament (Hebrew)',
                book: 'Current Book',
                chapter: 'Current Chapter'
            };

            const cardsHtml = list.map((item, idx) => {
                const titleStr = item.rawQuery || (item.dropdownTags && item.dropdownTags.length ? item.dropdownTags.join(', ') : 'Grammar Search');
                const scopeLabel = item.bookChapFilterRaw ? `Filter: ${item.bookChapFilterRaw}` : (scopeNames[item.scope] || 'Both OT & NT');
                const timeStr = item.timestamp ? new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                return `
                    <div class="p-3.5 rounded-xl bg-white dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm flex flex-wrap items-center justify-between gap-3 hover:border-indigo-400 transition">
                        <div class="space-y-1">
                            <div class="flex items-center flex-wrap gap-2">
                                <span class="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[11px]">#${idx + 1}</span>
                                <span class="font-bold text-sm text-gray-900 dark:text-white">${escapeHtmlText(titleStr)}</span>
                                <span class="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[11px]">${Number(item.hitCount || 0).toLocaleString()} hits (${item.bookCount || 0} books)</span>
                            </div>
                            <div class="text-[11px] text-gray-500 dark:text-gray-400 flex items-center flex-wrap gap-2">
                                <span><i class="fa-solid fa-layer-group mr-1 text-indigo-400"></i>${escapeHtmlText(scopeLabel)}</span>
                                <span>&bull;</span>
                                <span>Unit: ${escapeHtmlText((item.unitType || 'verse').toUpperCase())}</span>
                                ${timeStr ? `<span>&bull; Saved at ${escapeHtmlText(timeStr)}</span>` : ''}
                            </div>
                        </div>
                        <div class="flex items-center space-x-2">
                            <button type="button" onclick="rerunSavedHistorySearch(${idx})" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5">
                                <i class="fa-solid fa-play text-[10px]"></i>
                                <span>Run Search &rarr;</span>
                            </button>
                            <button type="button" onclick="removeSavedHistorySearch(${idx})" class="px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-zinc-900 hover:bg-red-500 hover:text-white text-gray-500 dark:text-gray-400 text-xs font-bold transition cursor-pointer" title="Remove from Last 5 Searches">
                                <i class="fa-solid fa-trash-can text-[10px]"></i>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

            histBox.innerHTML = `
                <div class="max-w-4xl mx-auto space-y-3">
                    <div class="flex items-center justify-between pb-1">
                        <div>
                            <h4 class="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-200"><i class="fa-solid fa-clock-rotate-left text-indigo-500 mr-1.5"></i>Last 5 Searches Performed</h4>
                            <p class="text-[11px] text-gray-500 dark:text-gray-400">Click <strong>Run Search &rarr;</strong> on any entry below to reload its exact query, filters, and results.</p>
                        </div>
                        <button type="button" onclick="clearAllSavedHistorySearches()" class="px-2.5 py-1 rounded-lg bg-gray-200/80 dark:bg-zinc-800 hover:bg-red-500 hover:text-white text-gray-700 dark:text-gray-300 text-[11px] font-bold transition cursor-pointer">
                            Clear History
                        </button>
                    </div>
                    ${cardsHtml}
                </div>
            `;
        }

        function rerunSavedHistorySearch(idx) {
            const list = getSavedLastFiveSearches();
            const item = list[idx];
            if (!item) return;
            const inp = document.getElementById('grammarSearchInput');
            if (inp) inp.value = item.rawQuery || '';
            const dv = item.dropdownValues || {};
            ['gfPos', 'gfMood', 'gfCase', 'gfGender', 'gfNumber', 'gfVoice'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = dv[id] || '';
            });
            const scopeSel = document.getElementById('grammarScopeSelect');
            if (scopeSel && item.scope) scopeSel.value = item.scope;
            const unitSel = document.getElementById('grammarUnitSelect');
            if (unitSel && item.unitType) unitSel.value = item.unitType;
            const bookChapIn = document.getElementById('grammarBookChapFilterInput');
            if (bookChapIn) bookChapIn.value = item.bookChapFilterRaw || '';

            switchGrammarSearchTab('current');
            executeGrammarMorphSearch(false);
        }

        function removeSavedHistorySearch(idx) {
            const list = getSavedLastFiveSearches();
            list.splice(idx, 1);
            try { localStorage.setItem('lexflow_last_five_searches_v1', JSON.stringify(list)); } catch (e) {}
            renderLastFiveSearchesTab();
            saveUniversalProfileState();
        }

        function clearAllSavedHistorySearches() {
            try { localStorage.removeItem('lexflow_last_five_searches_v1'); } catch (e) {}
            renderLastFiveSearchesTab();
            saveUniversalProfileState();
        }

        function clearActiveGrammarSearchFieldsAndResults() {
            const inp = document.getElementById('grammarSearchInput');
            if (inp) inp.value = '';
            ['gfPos', 'gfMood', 'gfCase', 'gfGender', 'gfNumber', 'gfVoice'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            const bookChapIn = document.getElementById('grammarBookChapFilterInput');
            if (bookChapIn) bookChapIn.value = '';
            const scopeSel = document.getElementById('grammarScopeSelect');
            if (scopeSel) {
                scopeSel.value = 'both';
                delete scopeSel.dataset.userChanged;
            }
            const unitSel = document.getElementById('grammarUnitSelect');
            if (unitSel) unitSel.value = 'verse';

            lastGrammarSearchAllResults = [];
            lastGrammarSearchRequiredTags = [];
            lastGrammarSearchWordFilters = [];
            activeGrammarBookFilter = 'all';
            dragDropCanvasNodes = [];
            renderDragDropVisualDiagram();
            const popModal = document.getElementById('elementSubCategoryPopupModal');
            if (popModal) popModal.classList.add('hidden');

            const container = document.getElementById('grammarSearchResultsContainer');
            if (container) {
                const histCount = getSavedLastFiveSearches().length;
                container.innerHTML = `
                    <div class="p-8 text-center rounded-2xl bg-white/90 dark:bg-zinc-800/90 border border-gray-200/90 dark:border-zinc-700 max-w-2xl mx-auto my-6 space-y-3">
                        <div class="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto shadow-sm">
                            <i class="fa-solid fa-magnifying-glass text-base"></i>
                        </div>
                        <div class="text-sm font-bold text-gray-900 dark:text-white">Ready to Search English, Greek (SRGNT), or Hebrew (WLC)</div>
                        <p class="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                            Type a word or custom schema query above, pick any combination of <strong>Part of Speech, Mood/Tense, Case/State, Gender, Number, or Voice/Stem</strong>, and click <strong>Search</strong>.
                        </p>
                        <div class="flex items-center justify-center flex-wrap gap-2 pt-1">
                            <button type="button" onclick="toggleDragDropWorkspaceVisibility(true); loadDragDropPreset([ { elemType: 'Noun', wordsList: ['god'], subTags: ['Subject'] }, { connector: 'AND', elemType: 'Verb', wordsList: ['love'], subTags: [] } ], 'nt');" class="px-3 py-1.5 rounded-xl bg-teal-100 dark:bg-teal-950/80 text-teal-900 dark:text-teal-200 border border-teal-300 dark:border-teal-700 text-xs font-bold hover:bg-teal-600 hover:text-white transition cursor-pointer">
                                <i class="fa-solid fa-shapes mr-1"></i>Load Example Drag &amp; Drop Chain (Noun + Verb)
                            </button>
                            <button type="button" onclick="document.getElementById('customSchemaSyntaxGuideBox').classList.remove('hidden')" class="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-bold hover:bg-amber-500 hover:text-white transition cursor-pointer">
                                <i class="fa-solid fa-wand-magic-sparkles mr-1"></i>View Example Searches &amp; Schema Guide
                            </button>
                            <button type="button" onclick="switchGrammarSearchTab('history')" class="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-zinc-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-zinc-700 text-xs font-bold hover:bg-indigo-600 hover:text-white transition cursor-pointer">
                                <i class="fa-solid fa-clock-rotate-left mr-1"></i>Open Last 5 Searches (${histCount}/5)
                            </button>
                        </div>
                    </div>
                `;
            }
        }

        function openGrammarSearchModal(initialQuery = '') {
            const modal = document.getElementById('grammarSearchModal');
            if (modal) modal.classList.remove('hidden');

            const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
            const curBookNum = anchorBlk ? parseInt(anchorBlk.dataset.bookNum || '40', 10) : 40;
            const scopeSel = document.getElementById('grammarScopeSelect');

            renderGrammarSmartSuggestions(curBookNum);
            switchGrammarSearchTab('current');

            if (initialQuery && initialQuery.trim()) {
                ['gfPos', 'gfMood', 'gfCase', 'gfGender', 'gfNumber', 'gfVoice'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.value = '';
                });
                const bookChapIn = document.getElementById('grammarBookChapFilterInput');
                if (bookChapIn) bookChapIn.value = '';
                const inp = document.getElementById('grammarSearchInput');
                if (inp) inp.value = initialQuery.trim();
                if (scopeSel) {
                    scopeSel.value = curBookNum <= 39 ? 'ot' : 'nt';
                }
                executeGrammarMorphSearch(false);
            } else {
                toggleDragDropWorkspaceVisibility(true);
                clearActiveGrammarSearchFieldsAndResults();
            }
        }

        function closeGrammarSearchModal() {
            // Clear all active search inputs, dropdown filters, and results when closing the Search window
            clearActiveGrammarSearchFieldsAndResults();
            const guideBox = document.getElementById('customSchemaSyntaxGuideBox');
            if (guideBox) guideBox.classList.add('hidden');
            const chainBox = document.getElementById('syntacticChainBuilderPanel');
            if (chainBox) chainBox.classList.add('hidden');
            const trBox = document.getElementById('transliterationGuideBox');
            if (trBox) trBox.classList.add('hidden');
            const modal = document.getElementById('grammarSearchModal');
            if (modal) modal.classList.add('hidden');
        }

        function runSchemaExample(queryStr, scopeVal) {
            ['gfPos', 'gfMood', 'gfCase', 'gfGender', 'gfNumber', 'gfVoice'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            const inp = document.getElementById('grammarSearchInput');
            if (inp) inp.value = queryStr;
            if (scopeVal) {
                const scopeSel = document.getElementById('grammarScopeSelect');
                if (scopeSel) {
                    scopeSel.value = scopeVal;
                    scopeSel.dataset.userChanged = 'true';
                }
            }
            const bookChapIn = document.getElementById('grammarBookChapFilterInput');
            if (bookChapIn) bookChapIn.value = '';
            executeGrammarMorphSearch(false);
        }

        function renderGrammarSmartSuggestions(curBookNum = 40) {
            const bar = document.getElementById('grammarSmartSuggestionsBar');
            if (!bar) return;

            let studied = lastStudiedWordContext;
            if (!studied) {
                const isOt = curBookNum <= 39;
                studied = isOt
                    ? { surface: 'יֹשֵׁב', lemma: 'יָשַׁב', strongs: 'H3427', gloss: 'sitting, dwelling', isOt: true, morphCode: 'HVqrmsa' }
                    : { surface: 'ἀγαλλιώμενοι', lemma: 'ἀγαλλιάω', strongs: 'G21', gloss: 'rejoicing greatly', isOt: false, morphCode: '' };
            }

            const morphProfile = analyzeTokenMorphology({
                surface: studied.surface,
                lemma: studied.lemma,
                strongs: studied.strongs,
                morph: studied.morphCode
            }, studied.isOt);

            const focusCategory = morphProfile.mood === 'Imperative' ? 'Imperative'
                : (morphProfile.mood === 'Participle' ? 'Participle'
                : (morphProfile.mood === 'Infinitive' ? 'Infinitive'
                : (morphProfile.stem === 'Hiphil' ? 'Hiphil' : 'Default')));

            const suggestions = curatedGrammarCrossRefSuggestions[focusCategory] || curatedGrammarCrossRefSuggestions['Default'];
            const exactFormQuery = morphProfile.summary.replace(/\b(Hebrew Word|Greek Word)\b/g, '').trim() || 'Participle';
            const safeExactQuery = exactFormQuery.replace(/'/g, "\\'");
            const primaryMoodOrPos = morphProfile.mood || morphProfile.pos || 'Verb';

            const passageChipsHtml = suggestions.slice(0, 3).map(item => `
                <div class="p-2.5 rounded-xl bg-white/90 dark:bg-zinc-900/90 border border-indigo-200/70 dark:border-zinc-700 flex flex-col justify-between gap-1.5 shadow-sm">
                    <div>
                        <div class="font-bold text-xs text-indigo-700 dark:text-indigo-300">${escapeHtmlText(item.title)}</div>
                        <div class="text-[11px] text-gray-600 dark:text-gray-300 leading-snug mt-0.5">${escapeHtmlText(item.desc)}</div>
                    </div>
                    <div class="flex items-center gap-1.5 pt-1">
                        <button type="button" onclick="jumpToSuggestedGrammarPassage('${item.ref}', '${primaryMoodOrPos}')" class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold transition cursor-pointer flex items-center space-x-1">
                            <i class="fa-solid fa-magnifying-glass text-[9px]"></i>
                            <span>Search ${escapeHtmlText(primaryMoodOrPos)}s in ${escapeHtmlText(item.ref.split(':')[0])}</span>
                        </button>
                        <button type="button" onclick="closeGrammarSearchModal(); document.getElementById('passageRefInput').value='${item.ref}'; updatePassageContext();" class="px-2 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-teal-600 hover:text-white text-gray-700 dark:text-gray-300 text-[10px] font-semibold transition cursor-pointer">
                            Open Passage &rarr;
                        </button>
                    </div>
                </div>
            `).join('');

            const compactPassagePills = suggestions.slice(0, 3).map(item =>
                `<button type="button" onclick="jumpToSuggestedGrammarPassage('${item.ref}', '${primaryMoodOrPos}')" class="px-2 py-0.5 rounded-md bg-white/90 dark:bg-zinc-900 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200 dark:border-zinc-700 transition cursor-pointer shadow-sm" title="${escapeHtmlText(item.desc)}"><i class="fa-solid fa-compass mr-1 text-[9px]"></i>${escapeHtmlText(item.ref)} (${escapeHtmlText(primaryMoodOrPos)}s)</button>`
            ).join('');

            bar.innerHTML = `
                <div class="space-y-1.5">
                    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div class="flex items-center flex-wrap gap-1.5">
                            <span class="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold uppercase tracking-wider"><i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Suggested</span>
                            <span class="text-gray-700 dark:text-gray-200">Studying <strong class="font-serif text-xs" dir="${studied.isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(studied.surface)}</strong> ${studied.strongs ? `<span class="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">(${escapeHtmlText(studied.strongs)})</span>` : ''}:</span>
                            <button type="button" onclick="runQuickGrammarCommand('${safeExactQuery}')" class="px-2 py-0.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold shadow-sm transition cursor-pointer" title="Search this exact morphological form">
                                <i class="fa-solid fa-filter mr-1 text-[9px]"></i>Exact: ${escapeHtmlText(exactFormQuery)}
                            </button>
                            <span class="text-gray-400 dark:text-gray-500 hidden sm:inline">|</span>
                            <span class="text-gray-600 dark:text-gray-300 font-semibold hidden sm:inline">Relevant Passages:</span>
                            ${compactPassagePills}
                        </div>
                        <button type="button" onclick="document.getElementById('grammarSuggestedCardsDrawer').classList.toggle('hidden')" class="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer shrink-0">
                            <span>Details &darr;</span>
                        </button>
                    </div>
                    <div id="grammarSuggestedCardsDrawer" class="hidden grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
                        ${passageChipsHtml}
                    </div>
                </div>
            `;
        }

        async function jumpToSuggestedGrammarPassage(refStr, grammarTerm) {
            const parsed = parseScriptureReference(refStr);
            if (parsed) {
                const passageInput = document.getElementById('passageRefInput');
                if (passageInput) passageInput.value = refStr;
                scrollToPassageInDocument(parsed, true);
                const scopeSel = document.getElementById('grammarScopeSelect');
                if (scopeSel) scopeSel.value = 'chapter';
                runQuickGrammarCommand(grammarTerm);
            }
        }

        function syncGrammarCommandFromFilters() {
            const parts = [
                document.getElementById('gfPos').value,
                document.getElementById('gfMood').value,
                document.getElementById('gfVoice').value,
                document.getElementById('gfCase').value,
                document.getElementById('gfGender').value,
                document.getElementById('gfNumber').value
            ].filter(Boolean);
            const inp = document.getElementById('grammarSearchInput');
            if (inp) {
                const curVal = inp.value.trim();
                const isCurPureGrammar = !curVal || isPureGrammarCommandQuery(curVal);
                if (isCurPureGrammar) {
                    inp.value = parts.join(', ');
                }
            }
            // Wait for the user to finish building their full query and click 'Search' or press 'Enter'
        }

        function resetGrammarSearchFilters() {
            ['gfPos', 'gfMood', 'gfCase', 'gfGender', 'gfNumber', 'gfVoice'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            const inp = document.getElementById('grammarSearchInput');
            if (inp) inp.value = '';
            const bookChapIn = document.getElementById('grammarBookChapFilterInput');
            if (bookChapIn) bookChapIn.value = '';
            executeGrammarMorphSearch(false);
        }

        function runQuickGrammarCommand(cmdStr) {
            ['gfPos', 'gfMood', 'gfCase', 'gfGender', 'gfNumber', 'gfVoice'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            const inp = document.getElementById('grammarSearchInput');
            if (inp) inp.value = cmdStr;
            executeGrammarMorphSearch(false);
        }

        // =========================================================================
        // LEXFLOW CUSTOM SEARCH SCHEMA PARSER & EVALUATOR (ENGLISH + GREEK + HEBREW)
        // =========================================================================
        // =========================================================================
        // ACCORDANCE-STYLE SYNTACTIC WORD & ROLE CHAIN BUILDER (SUBJECT + VERB + OBJECT)
        // =========================================================================
        let activeGrammarSearchLangMode = 'english'; // 'english' | 'original'
        let lastFocusedChainSlotIdx = 0;

        let syntacticChainSlotsState = [
            { connector: 'AND', word: 'god', wordsList: ['god'], tagsList: ['Subject'], role: 'Subject', pos: '', mood: '', voice: '' },
            { connector: 'AND', word: 'love', wordsList: ['love'], tagsList: ['Verb'], role: '', pos: 'Verb', mood: '', voice: '' }
        ];

        function setGrammarSearchLanguageMode(mode) {
            activeGrammarSearchLangMode = (mode === 'original') ? 'original' : 'english';
            const engBtn = document.getElementById('searchLangModeTab_english');
            const origBtn = document.getElementById('searchLangModeTab_original');
            const rootsBar = document.getElementById('originalLanguageQuickRootsBar');
            const subHint = document.getElementById('searchLangModeSubHint');
            const inp = document.getElementById('grammarSearchInput');

            if (activeGrammarSearchLangMode === 'original') {
                if (engBtn) engBtn.className = 'px-4 py-1.5 rounded-xl bg-white dark:bg-zinc-800 text-gray-700 dark:text-gray-200 hover:bg-indigo-600 hover:text-white font-bold text-xs border border-gray-300 dark:border-zinc-700 shadow-sm transition cursor-pointer flex items-center space-x-2';
                if (origBtn) origBtn.className = 'px-4 py-1.5 rounded-xl bg-teal-600 text-white font-bold text-xs shadow-sm transition cursor-pointer flex items-center space-x-2';
                if (rootsBar) rootsBar.classList.remove('hidden');
                if (subHint) {
                    subHint.className = 'text-[11px] font-semibold text-teal-800 dark:text-teal-300';
                    subHint.innerHTML = '<i class="fa-solid fa-scroll mr-1"></i>Original Language Mode: Search Greek (SRGNT) &amp; Hebrew (WLC) roots, Strong\x27s codes, and chained grammar tags';
                }
                if (inp) {
                    inp.placeholder = 'Search Greek/Hebrew roots, Strong\x27s (G25, H430), or chained grammar (e.g. θεός@[Subject] ἀγαπάω@[Verb] κόσμος@[Object])...';
                }
            } else {
                if (engBtn) engBtn.className = 'px-4 py-1.5 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-sm transition cursor-pointer flex items-center space-x-2';
                if (origBtn) origBtn.className = 'px-4 py-1.5 rounded-xl bg-white dark:bg-zinc-800 text-gray-700 dark:text-gray-200 hover:bg-teal-600 hover:text-white font-bold text-xs border border-gray-300 dark:border-zinc-700 shadow-sm transition cursor-pointer flex items-center space-x-2';
                if (rootsBar) rootsBar.classList.add('hidden');
                if (subHint) {
                    subHint.className = 'text-[11px] font-semibold text-indigo-700 dark:text-indigo-300';
                    subHint.innerHTML = '<i class="fa-solid fa-link mr-1"></i>English Search Mode: Search English words/schema or link them directly to Greek &amp; Hebrew grammar chains';
                }
                if (inp) {
                    inp.placeholder = 'Search English schema (e.g. god 3-love | god (love, hope, peace) | ~ god of my heart) or chained grammar (god@[Subject] love@[Verb])...';
                }
            }

            const panel = document.getElementById('syntacticChainBuilderPanel');
            if (panel && !panel.classList.contains('hidden')) {
                renderSyntacticChainSlotsUI();
            }
        }

        function insertOriginalRootIntoActiveSearch(lemmaStr, strongsCode, targetScope) {
            if (targetScope) {
                const scopeSel = document.getElementById('grammarScopeSelect');
                if (scopeSel) {
                    scopeSel.value = targetScope;
                    scopeSel.dataset.userChanged = 'true';
                }
            }
            const panel = document.getElementById('syntacticChainBuilderPanel');
            if (panel && !panel.classList.contains('hidden')) {
                const targetIdx = (lastFocusedChainSlotIdx >= 0 && lastFocusedChainSlotIdx < syntacticChainSlotsState.length)
                    ? lastFocusedChainSlotIdx
                    : (syntacticChainSlotsState.length - 1);
                addWordToChainSlot(targetIdx, lemmaStr);
                return;
            }
            const inp = document.getElementById('grammarSearchInput');
            if (inp) {
                const cur = inp.value.trim();
                inp.value = cur ? `${cur} ${lemmaStr}` : lemmaStr;
                inp.focus();
            }
        }

        function normalizeChainSlotObject(slot) {
            if (!Array.isArray(slot.wordsList)) {
                const initW = (slot.word || '').trim();
                slot.wordsList = (initW && initW !== '*') ? [initW] : [];
            }
            if (!Array.isArray(slot.tagsList)) {
                slot.tagsList = [slot.role, slot.pos, slot.mood, slot.voice].filter(Boolean);
            }
            return slot;
        }

        function toggleSyntacticChainBuilderPanel(forceState) {
            const panel = document.getElementById('syntacticChainBuilderPanel');
            if (!panel) return;
            const willShow = typeof forceState === 'boolean' ? forceState : panel.classList.contains('hidden');
            panel.classList.toggle('hidden', !willShow);
            if (willShow) {
                renderSyntacticChainSlotsUI();
            }
        }

        function renderSyntacticChainSlotsUI() {
            const container = document.getElementById('syntacticChainSlotsContainer');
            if (!container) return;

            const roleOptions = [
                { val: '', label: '+ Syntactic Role...' },
                { val: 'Subject', label: 'Subject (Doer — Gk. Nominative / Heb. Subject)' },
                { val: 'Object', label: 'Direct Object (Receiver — Gk. Accusative / Heb. אֵת)' },
                { val: 'IndirectObject', label: 'Indirect Object (To/For — Gk. Dative / Heb. לְ)' },
                { val: 'Possessive', label: 'Possessive / Source (Of — Gk. Genitive / Construct)' }
            ];
            const posOptions = [
                { val: '', label: '+ Part of Speech...' },
                { val: 'Verb', label: 'Verb (Action)' },
                { val: 'Noun', label: 'Noun' },
                { val: 'Adjective', label: 'Adjective' },
                { val: 'Pronoun', label: 'Pronoun' },
                { val: 'Participle', label: 'Participle (-ing)' },
                { val: 'Preposition', label: 'Preposition' },
                { val: 'Adverb', label: 'Adverb' },
                { val: 'Article', label: 'Article (The)' },
                { val: 'Particle', label: 'Particle' }
            ];
            const moodOptions = [
                { val: '', label: '+ Mood / Tense...' },
                { val: 'Indicative', label: 'Indicative (Statement)' },
                { val: 'Imperative', label: 'Imperative (Command)' },
                { val: 'Subjunctive', label: 'Subjunctive (Purpose/Cond)' },
                { val: 'Participle', label: 'Participle (-ing)' },
                { val: 'Infinitive', label: 'Infinitive (To do)' },
                { val: 'Present', label: 'Present' },
                { val: 'Aorist', label: 'Aorist' },
                { val: 'Perfect', label: 'Perfect' },
                { val: 'Imperfect', label: 'Imperfect' },
                { val: 'Future', label: 'Future' }
            ];
            const voiceOptions = [
                { val: '', label: '+ Voice / Stem / Case / Num...' },
                { val: 'Active', label: 'Active Voice' },
                { val: 'Middle', label: 'Middle Voice' },
                { val: 'Passive', label: 'Passive Voice' },
                { val: 'Qal', label: 'Hebrew Qal (Simple)' },
                { val: 'Niphal', label: 'Hebrew Niphal (Passive)' },
                { val: 'Piel', label: 'Hebrew Piel (Intensive)' },
                { val: 'Hiphil', label: 'Hebrew Hiphil (Causative)' },
                { val: 'Hithpael', label: 'Hebrew Hithpael (Reflexive)' },
                { val: 'Nominative', label: 'Nominative Case' },
                { val: 'Accusative', label: 'Accusative Case' },
                { val: 'Genitive', label: 'Genitive Case' },
                { val: 'Dative', label: 'Dative Case' },
                { val: 'Construct', label: 'Hebrew Construct State' },
                { val: 'Absolute', label: 'Hebrew Absolute State' },
                { val: 'Masculine', label: 'Masculine' },
                { val: 'Feminine', label: 'Feminine' },
                { val: 'Neuter', label: 'Neuter' },
                { val: 'Singular', label: 'Singular' },
                { val: 'Plural', label: 'Plural' },
                { val: '1st Person', label: '1st Person' },
                { val: '2nd Person', label: '2nd Person' },
                { val: '3rd Person', label: '3rd Person' }
            ];
            const connectorOptions = [
                { val: 'AND', label: '+ AND (Any Word Order in Verse/Sentence)' },
                { val: 'BEFORE', label: '→ FOLLOWED BY (In Word Order)' },
                { val: 'PROX_3', label: '↔ WITHIN 3 WORDS (≤ 3 words apart)' },
                { val: 'PROX_5', label: '↔ WITHIN 5 WORDS (≤ 5 words apart)' }
            ];

            const placeholderText = activeGrammarSearchLangMode === 'original'
                ? 'Type Greek/Hebrew root, Strong\x27s (G25), or English meaning...'
                : 'Type word (e.g. love, god, world, or * for any)...';

            container.innerHTML = syntacticChainSlotsState.map((rawSlot, idx) => {
                const slot = normalizeChainSlotObject(rawSlot);
                const connectorHtml = idx > 0 ? `
                    <div class="flex items-center space-x-2 py-0.5 pl-3">
                        <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-500">Chain Link:</span>
                        <select onchange="updateSyntacticChainSlot(${idx}, 'connector', this.value)" class="glass-control px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 outline-none cursor-pointer">
                            ${connectorOptions.map(co => `<option value="${co.val}" ${slot.connector === co.val ? 'selected' : ''}>${escapeHtmlText(co.label)}</option>`).join('')}
                        </select>
                    </div>
                ` : '';

                const wordChipsHtml = (slot.wordsList && slot.wordsList.length > 0)
                    ? slot.wordsList.map((w, wIdx) => `
                        <span class="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-700 font-bold text-[11px]">
                            <span>${escapeHtmlText(w)}</span>
                            <button type="button" onclick="removeWordFromChainSlot(${idx}, ${wIdx})" class="text-indigo-500 hover:text-red-500 font-bold ml-1 cursor-pointer" title="Remove word">&times;</button>
                        </span>
                    `).join('<span class="text-[10px] font-bold text-gray-400">OR</span>')
                    : `<span class="text-[11px] italic text-gray-400">Any word (*)</span>`;

                const tagChipsHtml = (slot.tagsList && slot.tagsList.length > 0)
                    ? slot.tagsList.map((tg, tIdx) => `
                        <span class="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200 border border-teal-300 dark:border-teal-700 font-bold text-[11px]">
                            <span>${escapeHtmlText(tg)}</span>
                            <button type="button" onclick="removeTagFromChainSlot(${idx}, ${tIdx})" class="text-teal-600 hover:text-red-500 font-bold ml-1 cursor-pointer" title="Remove grammar tag">&times;</button>
                        </span>
                    `).join('<span class="text-[10px] font-bold text-teal-600">+</span>')
                    : `<span class="text-[11px] italic text-gray-400">Any grammar</span>`;

                return `
                    ${connectorHtml}
                    <div class="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-indigo-200/90 dark:border-zinc-700 space-y-2 shadow-sm">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-mono font-bold text-[11px] shrink-0">Word #${idx + 1}</span>
                            <div class="flex items-center flex-1 min-w-[210px] gap-1">
                                <input type="text" id="chainSlotWordInput_${idx}" value="${escapeHtmlText(slot.word || '')}"
                                       placeholder="${placeholderText}"
                                       onfocus="lastFocusedChainSlotIdx = ${idx}"
                                       oninput="onChainSlotWordInputChange(${idx}, this.value)"
                                       onkeydown="if(event.key === '+'){ event.preventDefault(); addTypedWordToChainSlot(${idx}); }"
                                       class="select-text glass-control flex-1 min-w-[140px] px-2.5 py-1.5 text-xs font-bold text-gray-900 dark:text-white outline-none">
                                <button type="button" onclick="addTypedWordToChainSlot(${idx})" class="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/90 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 font-bold text-[11px] shrink-0 transition cursor-pointer flex items-center space-x-1" title="Add another word/synonym to this slot (e.g. love + compassion)">
                                    <i class="fa-solid fa-plus text-[10px]"></i>
                                    <span>Word</span>
                                </button>
                            </div>
                            <select onchange="addTagToChainSlotFromSelect(${idx}, this)" class="glass-control px-2 py-1.5 text-[11px] font-bold text-teal-800 dark:text-teal-300 outline-none cursor-pointer" title="Add a Syntactic Role (Subject, Direct Object, Indirect Object, Possessive)">
                                ${roleOptions.map(ro => `<option value="${ro.val}">${escapeHtmlText(ro.label)}</option>`).join('')}
                            </select>
                            <select onchange="addTagToChainSlotFromSelect(${idx}, this)" class="glass-control px-2 py-1.5 text-[11px] font-semibold text-gray-800 dark:text-gray-200 outline-none cursor-pointer" title="Add Part of Speech tag">
                                ${posOptions.map(po => `<option value="${po.val}">${escapeHtmlText(po.label)}</option>`).join('')}
                            </select>
                            <select onchange="addTagToChainSlotFromSelect(${idx}, this)" class="glass-control px-2 py-1.5 text-[11px] font-semibold text-gray-800 dark:text-gray-200 outline-none cursor-pointer" title="Add Mood or Tense tag">
                                ${moodOptions.map(mo => `<option value="${mo.val}">${escapeHtmlText(mo.label)}</option>`).join('')}
                            </select>
                            <select onchange="addTagToChainSlotFromSelect(${idx}, this)" class="glass-control px-2 py-1.5 text-[11px] font-semibold text-gray-800 dark:text-gray-200 outline-none cursor-pointer" title="Add Voice, Hebrew Stem, Case, Gender, or Number tag">
                                ${voiceOptions.map(vo => `<option value="${vo.val}">${escapeHtmlText(vo.label)}</option>`).join('')}
                            </select>
                            <button type="button" onclick="insertSyntacticChainSlotAfter(${idx})" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm transition cursor-pointer flex items-center space-x-1 shrink-0" title="Add another chained Word / Role slot below this row">
                                <i class="fa-solid fa-plus text-[10px]"></i>
                                <span>Add Slot</span>
                            </button>
                            ${syntacticChainSlotsState.length > 1 ? `
                                <button type="button" onclick="removeSyntacticChainSlot(${idx})" class="px-2 py-1.5 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-red-500 hover:text-white text-gray-500 text-xs font-bold transition cursor-pointer shrink-0" title="Remove this slot">
                                    <i class="fa-solid fa-trash-can text-[10px]"></i>
                                </button>
                            ` : ''}
                        </div>

                        <!-- Active Multi-Word & Multi-Grammar Tag Pills Row for This Slot -->
                        <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-gray-100 dark:border-zinc-800 text-[11px]">
                            <div class="flex items-center flex-wrap gap-1.5">
                                <span class="font-bold text-gray-500 dark:text-gray-400 text-[10px] uppercase tracking-wider">Words in Slot #${idx + 1}:</span>
                                ${wordChipsHtml}
                            </div>
                            <div class="flex items-center flex-wrap gap-1.5">
                                <span class="font-bold text-teal-700 dark:text-teal-400 text-[10px] uppercase tracking-wider">Grammar Tags (${slot.tagsList.length}):</span>
                                ${tagChipsHtml}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        function onChainSlotWordInputChange(idx, val) {
            const slot = normalizeChainSlotObject(syntacticChainSlotsState[idx]);
            if (!slot) return;
            slot.word = val;
            const trimmed = (val || '').trim();
            if (slot.wordsList.length <= 1) {
                slot.wordsList = (trimmed && trimmed !== '*') ? [trimmed] : [];
            } else if (trimmed && trimmed !== '*') {
                slot.wordsList[slot.wordsList.length - 1] = trimmed;
            }
            syncSyntacticChainToSearchBox();
        }

        function addTypedWordToChainSlot(idx) {
            const inp = document.getElementById('chainSlotWordInput_' + idx);
            const val = inp ? inp.value.trim() : '';
            addWordToChainSlot(idx, val);
        }

        function addWordToChainSlot(idx, wordVal) {
            const slot = normalizeChainSlotObject(syntacticChainSlotsState[idx]);
            if (!slot) return;
            const clean = (wordVal || '').trim();
            if (clean && clean !== '*' && !slot.wordsList.includes(clean)) {
                slot.wordsList.push(clean);
            }
            slot.word = '';
            renderSyntacticChainSlotsUI();
            syncSyntacticChainToSearchBox();
            const inp = document.getElementById('chainSlotWordInput_' + idx);
            if (inp) inp.focus();
        }

        function removeWordFromChainSlot(idx, wordIdx) {
            const slot = normalizeChainSlotObject(syntacticChainSlotsState[idx]);
            if (!slot) return;
            slot.wordsList.splice(wordIdx, 1);
            slot.word = slot.wordsList.length === 1 ? slot.wordsList[0] : '';
            renderSyntacticChainSlotsUI();
            syncSyntacticChainToSearchBox();
        }

        function addTagToChainSlotFromSelect(idx, selectEl) {
            const val = selectEl ? selectEl.value : '';
            if (!val) return;
            const slot = normalizeChainSlotObject(syntacticChainSlotsState[idx]);
            if (!slot) return;
            if (!slot.tagsList.includes(val)) {
                slot.tagsList.push(val);
            }
            selectEl.value = '';
            renderSyntacticChainSlotsUI();
            syncSyntacticChainToSearchBox();
        }

        function removeTagFromChainSlot(idx, tagIdx) {
            const slot = normalizeChainSlotObject(syntacticChainSlotsState[idx]);
            if (!slot) return;
            slot.tagsList.splice(tagIdx, 1);
            renderSyntacticChainSlotsUI();
            syncSyntacticChainToSearchBox();
        }

        function insertSyntacticChainSlotAfter(idx) {
            const newSlot = {
                connector: 'AND',
                word: '',
                wordsList: [],
                tagsList: [],
                role: '',
                pos: '',
                mood: '',
                voice: ''
            };
            syntacticChainSlotsState.splice(idx + 1, 0, newSlot);
            lastFocusedChainSlotIdx = idx + 1;
            renderSyntacticChainSlotsUI();
            syncSyntacticChainToSearchBox();
        }

        function buildConstructQueryStringFromSlots() {
            const parts = [];
            syntacticChainSlotsState.forEach((rawSlot, idx) => {
                const slot = normalizeChainSlotObject(rawSlot);
                const activeWords = (slot.wordsList && slot.wordsList.length > 0)
                    ? slot.wordsList.filter(Boolean)
                    : ((slot.word && slot.word.trim() && slot.word.trim() !== '*') ? [slot.word.trim()] : []);
                let wordExpr = '*';
                if (activeWords.length === 1) {
                    wordExpr = activeWords[0];
                } else if (activeWords.length > 1) {
                    wordExpr = `(${activeWords.join(', ')})`;
                }

                const uniqueTags = Array.from(new Set((slot.tagsList || []).filter(Boolean)));
                const tokenExpr = uniqueTags.length > 0
                    ? `${wordExpr}@[${uniqueTags.join(', ')}]`
                    : wordExpr;

                if (idx > 0) {
                    if (slot.connector === 'BEFORE') {
                        parts.push('->');
                        parts.push(tokenExpr);
                    } else if (slot.connector === 'PROX_3') {
                        parts.push(`3-${tokenExpr}`);
                    } else if (slot.connector === 'PROX_5') {
                        parts.push(`5-${tokenExpr}`);
                    } else {
                        parts.push(tokenExpr);
                    }
                } else {
                    parts.push(tokenExpr);
                }
            });
            return parts.join(' ');
        }

        function syncSyntacticChainToSearchBox() {
            const inp = document.getElementById('grammarSearchInput');
            if (inp) {
                inp.value = buildConstructQueryStringFromSlots();
            }
            ['gfPos', 'gfMood', 'gfCase', 'gfGender', 'gfNumber', 'gfVoice'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
        }

        function updateSyntacticChainSlot(idx, field, val) {
            const slot = normalizeChainSlotObject(syntacticChainSlotsState[idx]);
            if (!slot) return;
            slot[field] = val;
            syncSyntacticChainToSearchBox();
        }

        function addSyntacticChainSlot() {
            syntacticChainSlotsState.push({
                connector: 'AND',
                word: '',
                wordsList: [],
                tagsList: ['Object'],
                role: 'Object',
                pos: '',
                mood: '',
                voice: ''
            });
            lastFocusedChainSlotIdx = syntacticChainSlotsState.length - 1;
            renderSyntacticChainSlotsUI();
            syncSyntacticChainToSearchBox();
        }

        function removeSyntacticChainSlot(idx) {
            if (syntacticChainSlotsState.length <= 1) return;
            syntacticChainSlotsState.splice(idx, 1);
            renderSyntacticChainSlotsUI();
            syncSyntacticChainToSearchBox();
        }

        function resetSyntacticChainSlots() {
            syntacticChainSlotsState = [
                { connector: 'AND', word: 'god', wordsList: ['god'], tagsList: ['Subject'], role: 'Subject', pos: '', mood: '', voice: '' },
                { connector: 'AND', word: 'love', wordsList: ['love'], tagsList: ['Verb'], role: '', pos: 'Verb', mood: '', voice: '' }
            ];
            renderSyntacticChainSlotsUI();
            syncSyntacticChainToSearchBox();
        }

        function loadConstructPresetIntoBuilder(slotsArray, targetScope) {
            syntacticChainSlotsState = slotsArray.map((s, i) => {
                const w = s.word !== undefined ? s.word : '*';
                const wList = Array.isArray(s.wordsList) ? s.wordsList : ((w && w !== '*') ? [w] : []);
                const tList = Array.isArray(s.tagsList) ? s.tagsList : [s.role, s.pos, s.mood, s.voice].filter(Boolean);
                return {
                    connector: i === 0 ? 'AND' : (s.connector || 'AND'),
                    word: w === '*' ? '' : w,
                    wordsList: wList,
                    tagsList: tList,
                    role: s.role || '',
                    pos: s.pos || '',
                    mood: s.mood || '',
                    voice: s.voice || ''
                };
            });
            if (targetScope) {
                const scopeSel = document.getElementById('grammarScopeSelect');
                if (scopeSel) {
                    scopeSel.value = targetScope;
                    scopeSel.dataset.userChanged = 'true';
                }
            }
            const panel = document.getElementById('syntacticChainBuilderPanel');
            if (panel) panel.classList.remove('hidden');
            renderSyntacticChainSlotsUI();
            syncSyntacticChainToSearchBox();
        }

        // High-precision English -> Original Greek & Hebrew Lexeme / Strong's Map for Construct Searches
        const biblicalConstructConceptMap = {
            'god': { strongs: ['G2316', 'H430', 'H410', 'H433'], lemmas: ['θεοσ', 'אלהים', 'אל', 'אלוה'], glossStems: ['god', 'deity', 'almighty'] },
            'lord': { strongs: ['G2962', 'H3068', 'H136', 'H113'], lemmas: ['κυριοσ', 'יהוה', 'אדני', 'אדון'], glossStems: ['lord', 'master', 'jehovah', 'yahweh'] },
            'jesus': { strongs: ['G2424'], lemmas: ['ιησουσ'], glossStems: ['jesus'] },
            'christ': { strongs: ['G5547', 'H4899'], lemmas: ['χριστοσ', 'משיח'], glossStems: ['christ', 'messiah', 'anointed'] },
            'spirit': { strongs: ['G4151', 'H7307'], lemmas: ['πνευμα', 'רוח'], glossStems: ['spirit', 'ghost', 'breath'] },
            'father': { strongs: ['G3962', 'H1'], lemmas: ['πατηρ', 'אב'], glossStems: ['father'] },
            'son': { strongs: ['G5207', 'H1121'], lemmas: ['υιοσ', 'τεκνον', 'בן'], glossStems: ['son', 'child'] },
            'world': { strongs: ['G2889', 'G165', 'G3625', 'H8398', 'H776'], lemmas: ['κοσμοσ', 'αιων', 'οικουμενη', 'תבל', 'ארץ'], glossStems: ['world', 'earth', 'age'] },
            'love': { strongs: ['G25', 'G26', 'G5368', 'G5360', 'H157', 'H160', 'H2617'], lemmas: ['αγαπαω', 'αγαπη', 'φιλεω', 'אהב', 'אהבה', 'חסד'], glossStems: ['love', 'loved', 'loveth', 'loving', 'beloved', 'lovingkindness'] },
            'believe': { strongs: ['G4100', 'H539'], lemmas: ['πιστευω', 'אמן'], glossStems: ['believe', 'believed', 'believeth', 'believing', 'trust'] },
            'faith': { strongs: ['G4102', 'G4100', 'H530', 'H539'], lemmas: ['πιστισ', 'πιστευω', 'אמונה'], glossStems: ['faith', 'faithful', 'belief', 'believe'] },
            'hope': { strongs: ['G1680', 'G1679', 'H8615', 'H3176', 'H6960'], lemmas: ['ελπισ', 'ελπιζω', 'תקוה', 'יחל', 'קוה'], glossStems: ['hope', 'hoped', 'wait', 'trust'] },
            'peace': { strongs: ['G1515', 'H7965'], lemmas: ['ειρηνη', 'שלום'], glossStems: ['peace'] },
            'grace': { strongs: ['G5485', 'H2580'], lemmas: ['χαρισ', 'חן'], glossStems: ['grace', 'favor', 'favour'] },
            'sin': { strongs: ['G266', 'G264', 'G268', 'H2403', 'H2398', 'H5771', 'H6588'], lemmas: ['αμαρτια', 'αμαρτανω', 'חטאה', 'חטא', 'עון', 'פשע'], glossStems: ['sin', 'sinned', 'sinner', 'iniquity', 'transgression'] },
            'save': { strongs: ['G4982', 'G4991', 'H3467', 'H5337'], lemmas: ['σωζω', 'σωτηρια', 'ישע', 'נצל'], glossStems: ['save', 'saved', 'saveth', 'salvation', 'deliver', 'rescue'] },
            'law': { strongs: ['G3551', 'H8451'], lemmas: ['νομοσ', 'תורה'], glossStems: ['law', 'torah'] },
            'word': { strongs: ['G3056', 'G4487', 'H1697', 'H565'], lemmas: ['λογοσ', 'ρημα', 'דבר', 'אמרה'], glossStems: ['word', 'saying', 'speech'] },
            'life': { strongs: ['G2222', 'G2198', 'G979', 'H2416', 'H2421'], lemmas: ['ζωη', 'ζαω', 'חי', 'חיה'], glossStems: ['life', 'live', 'living', 'alive'] },
            'light': { strongs: ['G5457', 'H216'], lemmas: ['φωσ', 'אור'], glossStems: ['light', 'shine'] },
            'flesh': { strongs: ['G4561', 'H1320'], lemmas: ['σαρξ', 'בשר'], glossStems: ['flesh'] },
            'heart': { strongs: ['G2588', 'H3820', 'H3824'], lemmas: ['καρδια', 'לב', 'לבב'], glossStems: ['heart', 'mind'] },
            'soul': { strongs: ['G5590', 'H5315'], lemmas: ['ψυχη', 'נפש'], glossStems: ['soul', 'life'] },
            'man': { strongs: ['G444', 'G435', 'H120', 'H376', 'H582'], lemmas: ['ανθρωποσ', 'ανηρ', 'אדם', 'איש', 'אנוש'], glossStems: ['man', 'men', 'mankind', 'human'] },
            'know': { strongs: ['G1097', 'G1492', 'G1921', 'H3045'], lemmas: ['γινωσκω', 'οιδα', 'επιγινωσκω', 'ידע'], glossStems: ['know', 'knew', 'known', 'perceive', 'understand'] },
            'see': { strongs: ['G3708', 'G991', 'G2334', 'G1492', 'H7200', 'H2372'], lemmas: ['οραω', 'βλεπω', 'θεωρεω', 'ראה', 'חזה'], glossStems: ['see', 'saw', 'seen', 'behold', 'look'] },
            'give': { strongs: ['G1325', 'G5483', 'H5414'], lemmas: ['διδωμι', 'χαριζομαι', 'נתן'], glossStems: ['give', 'gave', 'given', 'grant', 'bestow'] },
            'send': { strongs: ['G649', 'G3992', 'H7971'], lemmas: ['αποστελλω', 'πεμπω', 'שלח'], glossStems: ['send', 'sent'] },
            'speak': { strongs: ['G2980', 'G3004', 'H1696', 'H559'], lemmas: ['λαλεω', 'λεγω', 'דבר', 'אמר'], glossStems: ['speak', 'spoke', 'spoken', 'say', 'said', 'tell'] },
            'say': { strongs: ['G3004', 'G2036', 'G2980', 'H559', 'H1696'], lemmas: ['λεγω', 'ειπον', 'λαλεω', 'אמר', 'דבר'], glossStems: ['say', 'said', 'speak', 'spoke'] },
            'hear': { strongs: ['G191', 'H8085'], lemmas: ['ακουω', 'שמע'], glossStems: ['hear', 'heard', 'hearken', 'listen'] },
            'walk': { strongs: ['G4043', 'H1980', 'H3212'], lemmas: ['περιπατεω', 'הלך'], glossStems: ['walk', 'walked'] },
            'keep': { strongs: ['G5083', 'G5442', 'H8104'], lemmas: ['τηρεω', 'φυλασσω', 'שמר'], glossStems: ['keep', 'kept', 'guard', 'observe'] },
            'abide': { strongs: ['G3306', 'H3427'], lemmas: ['μενω', 'ישב'], glossStems: ['abide', 'remain', 'dwell', 'continue'] },
            'behold': { strongs: ['G2400', 'G2396', 'H2009', 'H2005', 'H7200'], lemmas: ['ιδου', 'ιδε', 'הנה', 'הן'], glossStems: ['behold', 'lo', 'see', 'look'] },
            'woe': { strongs: ['G3759', 'H1945', 'H188', 'H337'], lemmas: ['ουαι', 'הוי', 'אוי'], glossStems: ['woe', 'alas'] },
            'amen': { strongs: ['G281', 'H543'], lemmas: ['αμην', 'אמן'], glossStems: ['amen', 'truly', 'verily', 'so be it'] },
            'hallelujah': { strongs: ['G239', 'H1984'], lemmas: ['αλληλουια', 'הלל'], glossStems: ['hallelujah', 'alleluia', 'praise'] }
        };

        // =========================================================================
        // DRAG-AND-DROP SEARCH WINDOW & SUB-CATEGORY POP-UP MENU ENGINE
        // =========================================================================
        let dragDropCanvasNodes = [];
        let activeEditingCanvasNodeIdx = -1;
        let currentDraggedElementType = '';

        const elementSubCategoryCatalog = {
            'Word': {
                title: 'Word (Lexeme) — English, Greek, Hebrew, or Transliteration',
                defaultPosTag: '',
                groups: [
                    {
                        groupTitle: 'Syntactic Role in Clause (Original Language Role)',
                        items: [
                            { tag: 'Subject', label: 'Subject (Doer — Gk. Nominative / Heb. Subject)' },
                            { tag: 'Object', label: 'Direct Object (Receiver — Gk. Accusative / Heb. אֵת)' },
                            { tag: 'IndirectObject', label: 'Indirect Object (To/For — Gk. Dative / Heb. לְ)' },
                            { tag: 'Possessive', label: 'Possessive / Source (Of — Gk. Genitive / Construct)' }
                        ]
                    },
                    {
                        groupTitle: 'Part of Speech',
                        items: [
                            { tag: 'Noun', label: 'Noun' },
                            { tag: 'Verb', label: 'Verb' },
                            { tag: 'Adjective', label: 'Adjective' },
                            { tag: 'Adverb', label: 'Adverb' },
                            { tag: 'Pronoun', label: 'Pronoun' },
                            { tag: 'Preposition', label: 'Preposition' },
                            { tag: 'Conjunction', label: 'Conjunction' },
                            { tag: 'Exclamation', label: 'Exclamation / Interjection' },
                            { tag: 'Participle', label: 'Participle (-ing)' }
                        ]
                    },
                    {
                        groupTitle: 'Verb Voice / Hebrew Stem (Binyan)',
                        items: [
                            { tag: 'Active', label: 'Active Voice' },
                            { tag: 'Middle', label: 'Middle Voice' },
                            { tag: 'Passive', label: 'Passive Voice' },
                            { tag: 'Qal', label: 'Hebrew Qal (Simple)' },
                            { tag: 'Niphal', label: 'Hebrew Niphal (Passive)' },
                            { tag: 'Piel', label: 'Hebrew Piel (Intensive)' },
                            { tag: 'Hiphil', label: 'Hebrew Hiphil (Causative)' },
                            { tag: 'Hithpael', label: 'Hebrew Hithpael (Reflexive)' }
                        ]
                    },
                    {
                        groupTitle: 'Verb Tense / Aspect & Mood',
                        items: [
                            { tag: 'Present', label: 'Present' },
                            { tag: 'Aorist', label: 'Aorist' },
                            { tag: 'Imperfect', label: 'Imperfect' },
                            { tag: 'Perfect', label: 'Perfect' },
                            { tag: 'Future', label: 'Future' },
                            { tag: 'Indicative', label: 'Indicative (Statement)' },
                            { tag: 'Imperative', label: 'Imperative (Command)' },
                            { tag: 'Subjunctive', label: 'Subjunctive (Purpose/Cond)' },
                            { tag: 'Infinitive', label: 'Infinitive (To do)' },
                            { tag: 'Participle', label: 'Participle (-ing)' }
                        ]
                    },
                    {
                        groupTitle: 'Case / State, Gender & Number',
                        items: [
                            { tag: 'Nominative', label: 'Nominative Case' },
                            { tag: 'Accusative', label: 'Accusative Case' },
                            { tag: 'Genitive', label: 'Genitive Case' },
                            { tag: 'Dative', label: 'Dative Case' },
                            { tag: 'Construct', label: 'Hebrew Construct State' },
                            { tag: 'Absolute', label: 'Hebrew Absolute State' },
                            { tag: 'Masculine', label: 'Masculine' },
                            { tag: 'Feminine', label: 'Feminine' },
                            { tag: 'Neuter', label: 'Neuter' },
                            { tag: 'Singular', label: 'Singular' },
                            { tag: 'Plural', label: 'Plural' }
                        ]
                    }
                ]
            },
            'Noun': {
                title: 'Noun Sub-Categories (Role, Case/State, Gender, Number)',
                defaultPosTag: 'Noun',
                groups: [
                    {
                        groupTitle: 'Syntactic Role in Sentence',
                        items: [
                            { tag: 'Subject', label: 'Subject (Doer — Greek Nominative / Hebrew Subject)' },
                            { tag: 'Object', label: 'Direct Object (Receiver — Greek Accusative / Hebrew אֵת)' },
                            { tag: 'IndirectObject', label: 'Indirect Object (Recipient — Greek Dative / Hebrew לְ)' },
                            { tag: 'Possessive', label: 'Possessive / Source ("Of" — Greek Genitive / Hebrew Construct)' }
                        ]
                    },
                    {
                        groupTitle: 'Case (Greek NT) & State (Hebrew OT)',
                        items: [
                            { tag: 'Nominative', label: 'Nominative (Subject Case)' },
                            { tag: 'Accusative', label: 'Accusative (Direct Object Case)' },
                            { tag: 'Genitive', label: 'Genitive (Possessive / "Of" Case)' },
                            { tag: 'Dative', label: 'Dative ("To / In / By" Case)' },
                            { tag: 'Vocative', label: 'Vocative (Direct Address)' },
                            { tag: 'Construct', label: 'Hebrew Construct State ("Bound / Of")' },
                            { tag: 'Absolute', label: 'Hebrew Absolute State' }
                        ]
                    },
                    {
                        groupTitle: 'Gender & Number',
                        items: [
                            { tag: 'Masculine', label: 'Masculine' },
                            { tag: 'Feminine', label: 'Feminine' },
                            { tag: 'Neuter', label: 'Neuter' },
                            { tag: 'Singular', label: 'Singular' },
                            { tag: 'Plural', label: 'Plural' },
                            { tag: 'Dual', label: 'Dual (Hebrew Pairs)' }
                        ]
                    }
                ]
            },
            'Verb': {
                title: 'Verb Sub-Categories (Voice/Stem, Tense/Aspect, Mood, Person, Number)',
                defaultPosTag: 'Verb',
                groups: [
                    {
                        groupTitle: 'Voice (Greek NT) & Stem / Binyan (Hebrew OT)',
                        items: [
                            { tag: 'Active', label: 'Active Voice (Subject performs action)' },
                            { tag: 'Middle', label: 'Middle Voice (Self-interest / Reflexive)' },
                            { tag: 'Passive', label: 'Passive Voice (Subject receives action)' },
                            { tag: 'Qal', label: 'Hebrew Qal (Simple Active)' },
                            { tag: 'Niphal', label: 'Hebrew Niphal (Simple Passive / Reflexive)' },
                            { tag: 'Piel', label: 'Hebrew Piel (Intensive Active)' },
                            { tag: 'Pual', label: 'Hebrew Pual (Intensive Passive)' },
                            { tag: 'Hiphil', label: 'Hebrew Hiphil (Causative Active)' },
                            { tag: 'Hophal', label: 'Hebrew Hophal (Causative Passive)' },
                            { tag: 'Hithpael', label: 'Hebrew Hithpael (Reflexive / Reciprocal)' }
                        ]
                    },
                    {
                        groupTitle: 'Tense / Aspect (Greek & Hebrew Conjugations)',
                        items: [
                            { tag: 'Present', label: 'Present (Ongoing / Unfolding Action)' },
                            { tag: 'Aorist', label: 'Aorist (Summary Snapshot Action)' },
                            { tag: 'Imperfect', label: 'Imperfect (Unfolding Past / Hebrew Yiqtol)' },
                            { tag: 'Perfect', label: 'Perfect (Completed with Ongoing Result / Hebrew Qatal)' },
                            { tag: 'Future', label: 'Future (Expectation)' },
                            { tag: 'Pluperfect', label: 'Pluperfect (Past Completed)' }
                        ]
                    },
                    {
                        groupTitle: 'Mood',
                        items: [
                            { tag: 'Indicative', label: 'Indicative (Statement of Fact / Reality)' },
                            { tag: 'Imperative', label: 'Imperative (Direct Command)' },
                            { tag: 'Subjunctive', label: 'Subjunctive (Purpose / Condition / Hortatory)' },
                            { tag: 'Optative', label: 'Optative (Wish / Prayer)' },
                            { tag: 'Infinitive', label: 'Infinitive (Verbal Noun — "To do")' },
                            { tag: 'Participle', label: 'Participle (Verbal Adjective — "-ing")' },
                            { tag: 'Jussive', label: 'Hebrew Jussive (3rd Person Volitional)' },
                            { tag: 'Cohortative', label: 'Hebrew Cohortative (1st Person "Let us...")' }
                        ]
                    },
                    {
                        groupTitle: 'Person, Number & Gender',
                        items: [
                            { tag: '1st Person', label: '1st Person (I / We)' },
                            { tag: '2nd Person', label: '2nd Person (You)' },
                            { tag: '3rd Person', label: '3rd Person (He / She / It / They)' },
                            { tag: 'Singular', label: 'Singular' },
                            { tag: 'Plural', label: 'Plural' },
                            { tag: 'Masculine', label: 'Masculine' },
                            { tag: 'Feminine', label: 'Feminine' },
                            { tag: 'Neuter', label: 'Neuter' }
                        ]
                    }
                ]
            },
            'Adjective': {
                title: 'Adjective Sub-Categories (Case/State, Gender, Number, Role)',
                defaultPosTag: 'Adjective',
                groups: [
                    {
                        groupTitle: 'Case / State & Syntactic Role',
                        items: [
                            { tag: 'Nominative', label: 'Nominative (Subject / Predicate Adjective)' },
                            { tag: 'Accusative', label: 'Accusative (Direct Object Modifier)' },
                            { tag: 'Genitive', label: 'Genitive (Possessive / "Of" Modifier)' },
                            { tag: 'Dative', label: 'Dative (Indirect Object Modifier)' },
                            { tag: 'Construct', label: 'Hebrew Construct State' },
                            { tag: 'Absolute', label: 'Hebrew Absolute State' }
                        ]
                    },
                    {
                        groupTitle: 'Gender & Number',
                        items: [
                            { tag: 'Masculine', label: 'Masculine' },
                            { tag: 'Feminine', label: 'Feminine' },
                            { tag: 'Neuter', label: 'Neuter' },
                            { tag: 'Singular', label: 'Singular' },
                            { tag: 'Plural', label: 'Plural' }
                        ]
                    }
                ]
            },
            'Adverb': {
                title: 'Adverb Sub-Categories (Manner, Time, Negation, Place & Degree)',
                defaultPosTag: 'Adverb',
                groups: [
                    {
                        groupTitle: 'Common Biblical Adverb Types (Click to pre-fill or filter)',
                        items: [
                            { tag: 'Adverb', label: 'All Adverbs (Manner, Time, Place, Degree)' }
                        ]
                    }
                ],
                quickWords: [
                    { word: 'now', label: 'Now (νῦν / עַתָּה)' },
                    { word: 'not', label: 'Not / Negation (οὐ / μή / לֹא)' },
                    { word: 'truly', label: 'Truly / Verily (ἀμήν / ἀληθῶς)' },
                    { word: 'very', label: 'Very / Exceedingly (λίαν / מְאֹד)' },
                    { word: 'always', label: 'Always (πάντοτε / תָּמִיד)' },
                    { word: 'quickly', label: 'Quickly / Soon (ταχύ / מַהֵר)' }
                ]
            },
            'Preposition': {
                title: 'Preposition Sub-Categories (Spatial, Temporal, Instrumental & Case)',
                defaultPosTag: 'Preposition',
                groups: [
                    {
                        groupTitle: 'Preposition Grammatical Features',
                        items: [
                            { tag: 'Preposition', label: 'All Prepositions (Greek & Hebrew)' },
                            { tag: 'IndirectObject', label: 'Prepositional / Indirect Object Role' }
                        ]
                    }
                ],
                quickWords: [
                    { word: 'in', label: 'In / By (ἐν / בְּ)' },
                    { word: 'into', label: 'Into / Unto (εἰς / אֶל)' },
                    { word: 'from', label: 'From / Out of (ἐκ / ἀπό / מִן)' },
                    { word: 'through', label: 'Through / Because of (διά)' },
                    { word: 'to', label: 'To / For (πρός / לְ)' },
                    { word: 'with', label: 'With (σύν / μετά / עִם)' },
                    { word: 'upon', label: 'Upon / Over (ἐπί / עַל)' },
                    { word: 'according', label: 'According to / Against (κατά)' }
                ]
            },
            'Conjunction': {
                title: 'Conjunction Sub-Categories (Coordinating, Causal, Purpose, Conditional)',
                defaultPosTag: 'Conjunction',
                groups: [
                    {
                        groupTitle: 'Conjunction Grammatical Features',
                        items: [
                            { tag: 'Conjunction', label: 'All Conjunctions (Logical Connectors)' }
                        ]
                    }
                ],
                quickWords: [
                    { word: 'for', label: 'Causal: For / Because (γάρ / ὅτι / כִּי)' },
                    { word: 'therefore', label: 'Inferential: Therefore (οὖν / διό / לָכֵן)' },
                    { word: 'but', label: 'Adversative: But / Yet (δέ / ἀλλά)' },
                    { word: 'that', label: 'Purpose / Content: That / So that (ἵνα / ὅτι)' },
                    { word: 'if', label: 'Conditional: If (εἰ / ἐάν / אִם)' },
                    { word: 'and', label: 'Coordinating: And (καί / וְ)' }
                ]
            },
            'Exclamation': {
                title: 'Exclamation / Interjection Sub-Categories (Behold!, Woe!, Amen!, O!)',
                defaultPosTag: 'Exclamation',
                groups: [
                    {
                        groupTitle: 'Exclamation & Interjection Sub-Categories',
                        items: [
                            { tag: 'Exclamation', label: 'All Exclamations & Interjections (Greek & Hebrew)' },
                            { tag: 'Particle', label: 'Emphatic / Attention Particle' }
                        ]
                    }
                ],
                quickWords: [
                    { word: 'behold', label: 'Behold! / Look! (ἰδού G2400 / הִנֵּה H2009)' },
                    { word: 'woe', label: 'Woe! / Alas! (οὐαί G3759 / הוֹי H1945)' },
                    { word: 'amen', label: 'Amen! / Truly! (ἀμήν G281 / אָמֵן H543)' },
                    { word: 'hallelujah', label: 'Hallelujah! (ἀλληλούϊα G239 / הַלְלוּ־יָהּ)' }
                ]
            },
            'Pronoun': {
                title: 'Pronoun Sub-Categories (Role, Case, Person, Gender, Number)',
                defaultPosTag: 'Pronoun',
                groups: [
                    {
                        groupTitle: 'Syntactic Role & Case',
                        items: [
                            { tag: 'Subject', label: 'Subject (Nominative Pronoun — I, He, You, Who)' },
                            { tag: 'Object', label: 'Direct Object (Accusative Pronoun — Me, Him, Whom)' },
                            { tag: 'Possessive', label: 'Possessive (Genitive Pronoun — My, His, Our, Whose)' },
                            { tag: 'IndirectObject', label: 'Indirect Object (Dative Pronoun — To Me, To Him)' },
                            { tag: 'Nominative', label: 'Nominative' },
                            { tag: 'Accusative', label: 'Accusative' },
                            { tag: 'Genitive', label: 'Genitive' },
                            { tag: 'Dative', label: 'Dative' }
                        ]
                    },
                    {
                        groupTitle: 'Person, Gender & Number',
                        items: [
                            { tag: '1st Person', label: '1st Person (I / We)' },
                            { tag: '2nd Person', label: '2nd Person (You)' },
                            { tag: '3rd Person', label: '3rd Person (He / She / It / They)' },
                            { tag: 'Masculine', label: 'Masculine' },
                            { tag: 'Feminine', label: 'Feminine' },
                            { tag: 'Neuter', label: 'Neuter' },
                            { tag: 'Singular', label: 'Singular' },
                            { tag: 'Plural', label: 'Plural' }
                        ]
                    }
                ]
            },
            'Participle': {
                title: 'Participle Sub-Categories (Tense/Aspect, Voice/Stem, Case/Role, Gender, Number)',
                defaultPosTag: 'Participle',
                groups: [
                    {
                        groupTitle: 'Tense / Aspect & Voice / Stem',
                        items: [
                            { tag: 'Present', label: 'Present Participle (Simultaneous / Ongoing "-ing")' },
                            { tag: 'Aorist', label: 'Aorist Participle (Antecedent / Summary "having done")' },
                            { tag: 'Perfect', label: 'Perfect Participle (Completed State)' },
                            { tag: 'Active', label: 'Active Voice' },
                            { tag: 'Middle', label: 'Middle Voice' },
                            { tag: 'Passive', label: 'Passive Voice' },
                            { tag: 'Qal', label: 'Hebrew Qal Participle' },
                            { tag: 'Niphal', label: 'Hebrew Niphal Participle' },
                            { tag: 'Piel', label: 'Hebrew Piel Participle' },
                            { tag: 'Hiphil', label: 'Hebrew Hiphil Participle' }
                        ]
                    },
                    {
                        groupTitle: 'Case / Syntactic Role, Gender & Number',
                        items: [
                            { tag: 'Subject', label: 'Subject / Nominative Participle' },
                            { tag: 'Object', label: 'Object / Accusative Participle' },
                            { tag: 'Possessive', label: 'Genitive Participle (Genitive Absolute / Modifier)' },
                            { tag: 'IndirectObject', label: 'Dative Participle' },
                            { tag: 'Masculine', label: 'Masculine' },
                            { tag: 'Feminine', label: 'Feminine' },
                            { tag: 'Neuter', label: 'Neuter' },
                            { tag: 'Singular', label: 'Singular' },
                            { tag: 'Plural', label: 'Plural' }
                        ]
                    }
                ]
            }
        };

        function toggleDragDropWorkspaceVisibility(forceShow) {
            const wrap = document.getElementById('dragDropSearchWorkspaceWrap');
            const lbl = document.getElementById('toggleDragDropWorkspaceBtnLabel');
            if (!wrap) return;
            const willHide = typeof forceShow === 'boolean' ? !forceShow : !wrap.classList.contains('hidden');
            wrap.classList.toggle('hidden', willHide);
            if (lbl) {
                lbl.textContent = willHide ? 'Show Drag & Drop Builder' : 'Hide Drag & Drop Builder';
            }
        }

        function onDragStartSearchElement(ev, elemType) {
            currentDraggedElementType = elemType;
            if (ev.dataTransfer) {
                ev.dataTransfer.setData('text/plain', elemType);
                ev.dataTransfer.effectAllowed = 'copy';
            }
        }

        function onDragOverSearchCanvas(ev) {
            ev.preventDefault();
            if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
            const box = document.getElementById('dragDropSearchCanvasBox');
            if (box) box.classList.add('ring-4', 'ring-indigo-400/50', 'bg-indigo-50/40');
        }

        function onDragLeaveSearchCanvas(ev) {
            const box = document.getElementById('dragDropSearchCanvasBox');
            if (box) box.classList.remove('ring-4', 'ring-indigo-400/50', 'bg-indigo-50/40');
        }

        function onDropSearchCanvas(ev) {
            ev.preventDefault();
            const box = document.getElementById('dragDropSearchCanvasBox');
            if (box) box.classList.remove('ring-4', 'ring-indigo-400/50', 'bg-indigo-50/40');
            const elemType = (ev.dataTransfer && ev.dataTransfer.getData('text/plain')) || currentDraggedElementType || 'Word';
            dropElementIntoSearchCanvas(elemType, true);
        }

        function dropElementIntoSearchCanvas(elemType, openPopupImmediately = true) {
            const meta = elementSubCategoryCatalog[elemType] || elementSubCategoryCatalog['Word'];
            const initialSubTags = meta.defaultPosTag ? [meta.defaultPosTag] : [];
            const newNode = {
                elemType: elemType,
                connector: 'AND',
                wordsList: [],
                currentWordInput: '',
                subTags: initialSubTags
            };
            dragDropCanvasNodes.push(newNode);
            const newIdx = dragDropCanvasNodes.length - 1;
            lastFocusedChainSlotIdx = newIdx;
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
            if (openPopupImmediately) {
                openElementSubCategoryPopup(newIdx);
            }
        }

        function renderDragDropVisualDiagram() {
            const container = document.getElementById('dragDropVisualDiagramNodes');
            if (!container) return;

            if (dragDropCanvasNodes.length === 0) {
                container.innerHTML = `
                    <div class="w-full py-7 text-center text-gray-400 dark:text-gray-500 border border-dashed border-gray-200 dark:border-zinc-800 rounded-xl my-auto">
                        <div class="text-sm font-bold text-gray-600 dark:text-gray-300 mb-1">
                            <i class="fa-solid fa-arrows-up-down-left-right text-indigo-500 mr-1.5"></i>Drag &amp; Drop Any Element Here (e.g. <strong>Noun</strong>, <strong>Verb</strong>, <strong>Word (lexeme)</strong>)
                        </div>
                        <div class="text-xs">
                            As soon as you drop an element into this Search Window, a pop-up menu will open so you can choose its <strong>Sub-Categories</strong> (Voice, Tense, Mood, Subject/Object Role, Case) and optional <strong>English or Original Word</strong>.
                        </div>
                    </div>
                `;
                return;
            }

            const connectorCycleLabels = {
                'AND': '+ AND (Any Order)',
                'BEFORE': '→ IN ORDER',
                'PROX_3': '↔ ≤ 3 WORDS',
                'PROX_5': '↔ ≤ 5 WORDS'
            };

            container.innerHTML = dragDropCanvasNodes.map((node, idx) => {
                const displayType = node.elemType === 'Word' ? 'Word (lexeme)' : node.elemType;
                // Sub-category pills excluding the base POS tag if other sub-categories are selected
                const visibleSubTags = node.subTags.filter(t => t !== node.elemType);
                const hasWords = node.wordsList && node.wordsList.length > 0;

                const subCatPillsHtml = [];
                if (hasWords) {
                    subCatPillsHtml.push(`
                        <div onclick="openElementSubCategoryPopup(${idx})" class="px-3.5 py-2 rounded-2xl bg-indigo-100 dark:bg-indigo-950/90 hover:bg-indigo-600 hover:text-white text-indigo-900 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-700 font-bold text-xs shadow-sm transition cursor-pointer text-center min-w-[130px]" title="Click to edit word(s) or sub-categories">
                            <i class="fa-solid fa-quote-left text-[9px] opacity-60 mr-1"></i>${escapeHtmlText(node.wordsList.join(' OR '))}
                        </div>
                    `);
                }
                if (visibleSubTags.length > 0) {
                    visibleSubTags.forEach(st => {
                        subCatPillsHtml.push(`
                            <div onclick="openElementSubCategoryPopup(${idx})" class="px-3.5 py-2 rounded-2xl bg-gray-200/95 dark:bg-zinc-800 hover:bg-teal-600 hover:text-white text-gray-800 dark:text-gray-100 border border-gray-300 dark:border-zinc-600 font-bold text-xs shadow-sm transition cursor-pointer text-center min-w-[130px]" title="Click to edit sub-categories">
                                ${escapeHtmlText(st)}
                            </div>
                        `);
                    });
                }
                if (subCatPillsHtml.length === 0) {
                    subCatPillsHtml.push(`
                        <div onclick="openElementSubCategoryPopup(${idx})" class="px-3.5 py-2.5 rounded-2xl bg-gray-200/90 dark:bg-zinc-800 hover:bg-indigo-600 hover:text-white text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-zinc-600 font-bold text-xs shadow-sm transition cursor-pointer text-center min-w-[130px]" title="Click to select sub-categories">
                            Sub category <i class="fa-solid fa-caret-down ml-1 text-[10px]"></i>
                        </div>
                    `);
                } else {
                    subCatPillsHtml.push(`
                        <button type="button" onclick="openElementSubCategoryPopup(${idx})" class="px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-zinc-800/90 hover:bg-indigo-600 hover:text-white text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-zinc-700 font-bold text-[10px] transition cursor-pointer">
                            + Edit / Add Sub-Category
                        </button>
                    `);
                }

                const connectorBetweenCols = idx > 0 ? `
                    <div class="flex flex-col items-center justify-center self-center pt-2">
                        <button type="button" onclick="cycleDragDropNodeConnector(${idx})" class="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-zinc-800 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-zinc-700 font-bold text-[10px] transition cursor-pointer shadow-xs" title="Click to toggle word order link (Any Order -> In Order -> Within 3 Words -> Within 5 Words)">
                            ${escapeHtmlText(connectorCycleLabels[node.connector] || '+ AND')}
                        </button>
                    </div>
                ` : '';

                return `
                    ${connectorBetweenCols}
                    <!-- Visual Tree Column Matching User Diagram: [ Top Element Pill ] -> | Vertical Line -> [ Sub category ] -->
                    <div class="flex flex-col items-center min-w-[145px] group relative">
                        <!-- Top Parent Element Block -->
                        <div class="relative flex items-center justify-center w-full">
                            <button type="button" onclick="openElementSubCategoryPopup(${idx})"
                                    class="w-full px-4 py-2.5 rounded-2xl bg-gray-300/95 dark:bg-zinc-700 hover:bg-indigo-600 hover:text-white text-gray-900 dark:text-white font-extrabold text-xs shadow-sm border border-gray-400/70 dark:border-zinc-500 transition cursor-pointer text-center">
                                ${escapeHtmlText(displayType)}
                            </button>
                            <button type="button" onclick="removeDragDropCanvasNode(${idx})"
                                    class="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold shadow flex items-center justify-center cursor-pointer"
                                    title="Remove this element">
                                &times;
                            </button>
                        </div>

                        <!-- Vertical Stem Line (|) Connecting Element to Sub-Category Box Below -->
                        <div class="w-0.5 h-5 bg-gray-400 dark:bg-zinc-500"></div>

                        <!-- Hanging Sub-Category Stack Connected by Vertical Lines -->
                        <div class="flex flex-col items-center space-y-1.5 w-full">
                            ${subCatPillsHtml.map((pillHtml, pIdx) => `
                                ${pIdx > 0 ? '<div class="w-0.5 h-2.5 bg-gray-300 dark:bg-zinc-600"></div>' : ''}
                                ${pillHtml}
                            `).join('')}
                        </div>
                    </div>
                `;
            }).join('');
        }

        function cycleDragDropNodeConnector(idx) {
            const node = dragDropCanvasNodes[idx];
            if (!node) return;
            const order = ['AND', 'BEFORE', 'PROX_3', 'PROX_5'];
            const cur = order.indexOf(node.connector || 'AND');
            node.connector = order[(cur + 1) % order.length];
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
        }

        function removeDragDropCanvasNode(idx) {
            dragDropCanvasNodes.splice(idx, 1);
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
        }

        function clearDragDropSearchCanvas() {
            dragDropCanvasNodes = [];
            renderDragDropVisualDiagram();
            const inp = document.getElementById('grammarSearchInput');
            if (inp) inp.value = '';
        }

        function loadDragDropPreset(presetNodes, targetScope) {
            dragDropCanvasNodes = presetNodes.map((n, i) => {
                const meta = elementSubCategoryCatalog[n.elemType] || elementSubCategoryCatalog['Word'];
                const baseTags = meta.defaultPosTag ? [meta.defaultPosTag] : [];
                const combinedTags = Array.from(new Set([...baseTags, ...(n.subTags || [])]));
                return {
                    elemType: n.elemType || 'Word',
                    connector: i === 0 ? 'AND' : (n.connector || 'AND'),
                    wordsList: Array.isArray(n.wordsList) ? [...n.wordsList] : [],
                    currentWordInput: '',
                    subTags: combinedTags
                };
            });
            if (targetScope) {
                const scopeSel = document.getElementById('grammarScopeSelect');
                if (scopeSel) {
                    scopeSel.value = targetScope;
                    scopeSel.dataset.userChanged = 'true';
                }
            }
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
        }

        function syncDragDropCanvasToSearchInput() {
            const inp = document.getElementById('grammarSearchInput');
            if (!inp) return;
            if (dragDropCanvasNodes.length === 0) {
                return;
            }
            const parts = [];
            dragDropCanvasNodes.forEach((node, idx) => {
                const words = (node.wordsList || []).filter(Boolean);
                let wordExpr = '*';
                if (words.length === 1) wordExpr = words[0];
                else if (words.length > 1) wordExpr = `(${words.join(', ')})`;

                const tags = Array.from(new Set((node.subTags || []).filter(Boolean)));
                const tokenExpr = tags.length > 0
                    ? `${wordExpr}@[${tags.join(', ')}]`
                    : wordExpr;

                if (idx > 0) {
                    if (node.connector === 'BEFORE') {
                        parts.push('->');
                        parts.push(tokenExpr);
                    } else if (node.connector === 'PROX_3') {
                        parts.push(`3-${tokenExpr}`);
                    } else if (node.connector === 'PROX_5') {
                        parts.push(`5-${tokenExpr}`);
                    } else {
                        parts.push(tokenExpr);
                    }
                } else {
                    parts.push(tokenExpr);
                }
            });
            inp.value = parts.join(' ');
        }

        function openElementSubCategoryPopup(nodeIdx) {
            const node = dragDropCanvasNodes[nodeIdx];
            if (!node) return;
            activeEditingCanvasNodeIdx = nodeIdx;
            lastFocusedChainSlotIdx = nodeIdx;

            const modal = document.getElementById('elementSubCategoryPopupModal');
            const badge = document.getElementById('subCatPopupElementBadge');
            const title = document.getElementById('subCatPopupTitle');
            const body = document.getElementById('subCatPopupBody');
            if (!modal || !body) return;

            const meta = elementSubCategoryCatalog[node.elemType] || elementSubCategoryCatalog['Word'];
            if (badge) badge.textContent = node.elemType === 'Word' ? 'Word (lexeme)' : node.elemType;
            if (title) title.textContent = meta.title;

            renderElementSubCategoryPopupBody();
            modal.classList.remove('hidden');
            setTimeout(() => {
                const wordIn = document.getElementById('popupElementWordInput');
                if (wordIn) wordIn.focus();
            }, 40);
        }

        function renderElementSubCategoryPopupBody() {
            const body = document.getElementById('subCatPopupBody');
            const node = dragDropCanvasNodes[activeEditingCanvasNodeIdx];
            if (!body || !node) return;

            const meta = elementSubCategoryCatalog[node.elemType] || elementSubCategoryCatalog['Word'];
            const wordPillsHtml = (node.wordsList && node.wordsList.length > 0)
                ? node.wordsList.map((w, wIdx) => `
                    <span class="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-indigo-600 text-white font-bold text-xs shadow-xs">
                        <span>${escapeHtmlText(w)}</span>
                        <button type="button" onclick="removeWordFromEditingCanvasNode(${wIdx})" class="hover:text-red-200 font-bold cursor-pointer">&times;</button>
                    </span>
                `).join('<span class="text-[10px] font-bold text-gray-400">OR</span>')
                : `<span class="text-xs italic text-gray-400">Any ${escapeHtmlText(node.elemType)} word (leave blank to match all, or type an English / Greek / Hebrew word above)</span>`;

            const quickWordsHtml = (meta.quickWords && meta.quickWords.length > 0) ? `
                <div class="flex items-center flex-wrap gap-1.5 pt-1">
                    <span class="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">Quick Biblical ${escapeHtmlText(node.elemType)}s:</span>
                    ${meta.quickWords.map(qw => `
                        <button type="button" onclick="addWordToEditingCanvasNode('${escapeHtmlText(qw.word)}')" class="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-zinc-800 hover:bg-indigo-600 hover:text-white text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-zinc-700 font-semibold text-[11px] transition cursor-pointer">
                            + ${escapeHtmlText(qw.label)}
                        </button>
                    `).join('')}
                </div>
            ` : '';

            const groupsHtml = (meta.groups || []).map(grp => `
                <div class="p-3 rounded-xl bg-gray-50 dark:bg-zinc-800/80 border border-gray-200 dark:border-zinc-700 space-y-2">
                    <div class="font-bold text-xs text-gray-800 dark:text-gray-100">${escapeHtmlText(grp.groupTitle)}</div>
                    <div class="flex flex-wrap gap-2">
                        ${grp.items.map(item => {
                            const isSelected = node.subTags.includes(item.tag);
                            return `
                                <button type="button" onclick="toggleSubCategoryTagOnEditingNode('${item.tag}')"
                                        class="px-3 py-1.5 rounded-xl font-bold text-xs border transition cursor-pointer flex items-center space-x-1.5 ${isSelected ? 'bg-teal-600 text-white border-teal-600 shadow-sm' : 'bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-zinc-700 hover:border-teal-500'}">
                                    <i class="fa-solid ${isSelected ? 'fa-square-check' : 'fa-square'} text-[11px]"></i>
                                    <span>${escapeHtmlText(item.label)}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>
            `).join('');

            body.innerHTML = `
                <!-- 1. Word / Lexeme Filter (English -> Original Language Bridge, Greek/Hebrew, or Transliteration) -->
                <div class="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-zinc-800/90 border border-indigo-200 dark:border-zinc-700 space-y-2.5">
                    <div class="flex items-center justify-between">
                        <label class="font-bold text-xs text-indigo-950 dark:text-indigo-200">
                            <i class="fa-solid fa-language text-indigo-600 mr-1"></i>Word / Lexeme for this ${escapeHtmlText(node.elemType)} (Use English to search Original Languages, or type Greek/Hebrew/Transliteration):
                        </label>
                        <span class="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">Optional</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <input type="text" id="popupElementWordInput"
                               placeholder="Type English word (e.g. God, love, world, behold), Greek/Hebrew, or transliteration (theos, agapao, elohim)..."
                               onkeydown="if(event.key === 'Enter'){ event.preventDefault(); commitTypedWordInPopup(); }"
                               oninput="onPopupWordLiveInput(this.value)"
                               class="select-text glass-control flex-1 px-3 py-2 text-xs font-bold text-gray-900 dark:text-white outline-none">
                        <button type="button" onclick="commitTypedWordInPopup()" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition cursor-pointer flex items-center space-x-1 shrink-0" title="Add word to this element (you can add multiple words!)">
                            <i class="fa-solid fa-plus text-[10px]"></i>
                            <span>+ Add Word</span>
                        </button>
                    </div>
                    <div class="flex items-center flex-wrap gap-1.5 pt-0.5" id="popupElementActiveWordsWrap">
                        <span class="text-[10px] font-bold uppercase tracking-wider text-gray-500 mr-1">Active Word(s):</span>
                        ${wordPillsHtml}
                    </div>
                    ${quickWordsHtml}
                </div>

                <!-- 2. Sub-Categories for this Part of Speech -->
                <div class="space-y-2.5">
                    ${groupsHtml}
                </div>
            `;
        }

        function onPopupWordLiveInput(val) {
            const node = dragDropCanvasNodes[activeEditingCanvasNodeIdx];
            if (!node) return;
            node.currentWordInput = val;
        }

        function commitTypedWordInPopup() {
            const inp = document.getElementById('popupElementWordInput');
            if (!inp) return;
            const val = inp.value.trim();
            if (!val) {
                closeElementSubCategoryPopup();
                return;
            }
            addWordToEditingCanvasNode(val);
            inp.value = '';
            node = dragDropCanvasNodes[activeEditingCanvasNodeIdx];
            if (node) node.currentWordInput = '';
        }

        function addWordToEditingCanvasNode(wordStr) {
            const node = dragDropCanvasNodes[activeEditingCanvasNodeIdx];
            if (!node) return;
            const clean = (wordStr || '').trim();
            if (clean && clean !== '*' && !node.wordsList.includes(clean)) {
                node.wordsList.push(clean);
            }
            node.currentWordInput = '';
            renderElementSubCategoryPopupBody();
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
        }

        function removeWordFromEditingCanvasNode(wIdx) {
            const node = dragDropCanvasNodes[activeEditingCanvasNodeIdx];
            if (!node) return;
            node.wordsList.splice(wIdx, 1);
            renderElementSubCategoryPopupBody();
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
        }

        function toggleSubCategoryTagOnEditingNode(tagStr) {
            const node = dragDropCanvasNodes[activeEditingCanvasNodeIdx];
            if (!node) return;
            const idx = node.subTags.indexOf(tagStr);
            if (idx >= 0) {
                node.subTags.splice(idx, 1);
            } else {
                node.subTags.push(tagStr);
            }
            renderElementSubCategoryPopupBody();
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
        }

        function clearCurrentEditingNodeSubCategories() {
            const node = dragDropCanvasNodes[activeEditingCanvasNodeIdx];
            if (!node) return;
            const meta = elementSubCategoryCatalog[node.elemType] || elementSubCategoryCatalog['Word'];
            node.subTags = meta.defaultPosTag ? [meta.defaultPosTag] : [];
            node.wordsList = [];
            node.currentWordInput = '';
            renderElementSubCategoryPopupBody();
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
        }

        function removeCurrentEditingCanvasNode() {
            if (activeEditingCanvasNodeIdx >= 0 && activeEditingCanvasNodeIdx < dragDropCanvasNodes.length) {
                dragDropCanvasNodes.splice(activeEditingCanvasNodeIdx, 1);
            }
            closeElementSubCategoryPopup(true);
        }

        function closeElementSubCategoryPopup(skipPendingWordCommit = false) {
            if (!skipPendingWordCommit && activeEditingCanvasNodeIdx >= 0 && dragDropCanvasNodes[activeEditingCanvasNodeIdx]) {
                const inp = document.getElementById('popupElementWordInput');
                const pending = inp ? inp.value.trim() : '';
                if (pending && pending !== '*') {
                    const node = dragDropCanvasNodes[activeEditingCanvasNodeIdx];
                    if (!node.wordsList.includes(pending)) {
                        node.wordsList.push(pending);
                    }
                    node.currentWordInput = '';
                }
            }
            const modal = document.getElementById('elementSubCategoryPopupModal');
            if (modal) modal.classList.add('hidden');
            activeEditingCanvasNodeIdx = -1;
            renderDragDropVisualDiagram();
            syncDragDropCanvasToSearchInput();
        }

        const constructRoleAndTagAliasMap = {
            'exclamation': 'Exclamation', 'exclamations': 'Exclamation', 'interjection': 'Exclamation',
            'subject': 'Subject', 'subj': 'Subject', 'doer': 'Subject',
            'object': 'Object', 'obj': 'Object', 'direct_object': 'Object', 'directobject': 'Object', 'receiver': 'Object',
            'indirect_object': 'IndirectObject', 'indirectobject': 'IndirectObject', 'iobj': 'IndirectObject', 'recipient': 'IndirectObject',
            'possessive': 'Possessive', 'poss': 'Possessive', 'source': 'Possessive',
            'verb': 'Verb', 'verbs': 'Verb', 'action': 'Verb',
            'noun': 'Noun', 'nouns': 'Noun',
            'adjective': 'Adjective', 'adjectives': 'Adjective', 'adj': 'Adjective',
            'pronoun': 'Pronoun', 'pronouns': 'Pronoun', 'pron': 'Pronoun',
            'preposition': 'Preposition', 'prepositions': 'Preposition', 'prep': 'Preposition',
            'conjunction': 'Conjunction', 'conjunctions': 'Conjunction', 'conj': 'Conjunction',
            'adverb': 'Adverb', 'adverbs': 'Adverb', 'adv': 'Adverb',
            'particle': 'Particle', 'particles': 'Particle', 'article': 'Article', 'exclamation': 'Exclamation', 'exclamations': 'Exclamation', 'interjection': 'Exclamation', 'art': 'Article',
            'imperative': 'Imperative', 'imperatives': 'Imperative', 'impv': 'Imperative', 'command': 'Imperative',
            'participle': 'Participle', 'participles': 'Participle', 'ptcp': 'Participle',
            'infinitive': 'Infinitive', 'infinitives': 'Infinitive', 'inf': 'Infinitive',
            'indicative': 'Indicative', 'indicatives': 'Indicative', 'ind': 'Indicative',
            'subjunctive': 'Subjunctive', 'subjunctives': 'Subjunctive',
            'optative': 'Optative',
            'present': 'Present', 'pres': 'Present',
            'imperfect': 'Imperfect', 'impf': 'Imperfect',
            'future': 'Future', 'fut': 'Future',
            'aorist': 'Aorist', 'aor': 'Aorist',
            'perfect': 'Perfect', 'perf': 'Perfect',
            'pluperfect': 'Pluperfect',
            'jussive': 'Jussive', 'cohortative': 'Cohortative',
            'nominative': 'Nominative', 'nom': 'Nominative',
            'genitive': 'Genitive', 'gen': 'Genitive',
            'dative': 'Dative', 'dat': 'Dative',
            'accusative': 'Accusative', 'acc': 'Accusative',
            'vocative': 'Vocative', 'voc': 'Vocative',
            'construct': 'Construct', 'const': 'Construct',
            'absolute': 'Absolute', 'abs': 'Absolute',
            'masculine': 'Masculine', 'masc': 'Masculine',
            'feminine': 'Feminine', 'fem': 'Feminine',
            'neuter': 'Neuter', 'neut': 'Neuter',
            'singular': 'Singular', 'sg': 'Singular', 'sing': 'Singular',
            'plural': 'Plural', 'pl': 'Plural', 'plur': 'Plural',
            'dual': 'Dual',
            'active': 'Active', 'act': 'Active',
            'passive': 'Passive', 'pass': 'Passive',
            'middle': 'Middle', 'mid': 'Middle',
            'qal': 'Qal', 'niphal': 'Niphal', 'piel': 'Piel', 'pual': 'Pual',
            'hiphil': 'Hiphil', 'hophal': 'Hophal', 'hithpael': 'Hithpael',
            '1st_person': '1st Person', '2nd_person': '2nd Person', '3rd_person': '3rd Person',
            '1st': '1st Person', '2nd': '2nd Person', '3rd': '3rd Person'
        };

        function hasConstructChainSyntax(rawQuery) {
            return /@\[[^\]]+\]/.test(String(rawQuery || ''));
        }

        function parseConstructChainQuery(rawQuery) {
            const q = String(rawQuery || '').trim();
            if (!hasConstructChainSyntax(q)) return [];

            // Tokenize keeping `word@[Tag1, Tag2]`, `(w1, w2)@[Tag1]`, `->`, `3-word@[Tag]`, etc.
            const tokenRegex = /(\([^)]+\)@\[[^\]]+\]|[^\s@]+@\[[^\]]+\]|->|[^\s]+)/g;
            const rawParts = q.match(tokenRegex) || [];
            const slots = [];
            let pendingConnector = 'AND';
            let pendingDist = null;

            for (let i = 0; i < rawParts.length; i++) {
                let piece = rawParts[i].trim();
                if (!piece) continue;
                if (piece === '->' || piece === '-') {
                    pendingConnector = 'BEFORE';
                    continue;
                }
                if (piece === '+' || piece.toLowerCase() === 'and') {
                    pendingConnector = 'AND';
                    continue;
                }
                const proxPrefix = piece.match(/^(\d+)-(.+)$/);
                if (proxPrefix) {
                    pendingConnector = 'PROX';
                    pendingDist = parseInt(proxPrefix[1], 10) || 3;
                    piece = proxPrefix[2].trim();
                }

                const tagMatch = piece.match(/^(.+?)@\[([^\]]+)\]$/);
                if (tagMatch) {
                    const wordPart = tagMatch[1].trim() || '*';
                    const rawTagStr = tagMatch[2]
                        .replace(/(1st|2nd|3rd)\s+person/gi, '$1_person')
                        .replace(/direct\s+object/gi, 'direct_object')
                        .replace(/indirect\s+object/gi, 'indirect_object');
                    const parsedTags = [];
                    rawTagStr.split(/[,;+|/]+|\s+/).forEach(t => {
                        const cleanT = t.trim().toLowerCase();
                        if (!cleanT) return;
                        const mapped = constructRoleAndTagAliasMap[cleanT];
                        if (mapped && !parsedTags.includes(mapped)) {
                            parsedTags.push(mapped);
                        }
                    });
                    slots.push({
                        slotIndex: slots.length + 1,
                        wordPattern: wordPart,
                        requiredTags: parsedTags,
                        connectorFromPrev: slots.length === 0 ? 'AND' : pendingConnector,
                        maxDistFromPrev: pendingDist,
                        displayBadge: `Slot ${slots.length + 1}: ${wordPart === '*' ? 'Any' : wordPart} [${parsedTags.join(', ')}]`
                    });
                } else {
                    // Plain word in the middle of a construct query
                    slots.push({
                        slotIndex: slots.length + 1,
                        wordPattern: piece,
                        requiredTags: [],
                        connectorFromPrev: slots.length === 0 ? 'AND' : pendingConnector,
                        maxDistFromPrev: pendingDist,
                        displayBadge: `Slot ${slots.length + 1}: ${piece}`
                    });
                }
                pendingConnector = 'AND';
                pendingDist = null;
            }
            return slots;
        }

        const greekExclamationLemmas = new Set(['ιδου', 'ιδε', 'ουαι', 'αμην', 'ω', 'εα', 'ουα', 'αλληλουια', 'μακαριοσ']);
        const greekExclamationStrongs = new Set(['G2400', 'G2396', 'G3759', 'G281', 'G5599', 'G1436', 'G3758', 'G239']);
        const hebrewExclamationLemmas = new Set(['הנה', 'הן', 'הוי', 'אוי', 'אהה', 'חלילה', 'נא', 'אמן', 'בי']);
        const hebrewExclamationStrongs = new Set(['H2009', 'H2005', 'H1945', 'H188', 'H162', 'H2486', 'H4994', 'H543', 'H994']);

        function enrichVerseTokensWithSyntacticRoles(analyzedTokens, isOt) {
            if (!Array.isArray(analyzedTokens) || analyzedTokens.length === 0) return;
            analyzedTokens.forEach(tok => {
                if (!Array.isArray(tok.tags)) tok.tags = [];
                const sCode = (tok.strongs || '').toUpperCase();
                const nLem = tok.normLemma || tok.norm || '';
                const gLow = (tok.gloss || '').toLowerCase();
                if (!isOt) {
                    if (greekExclamationStrongs.has(sCode) || greekExclamationLemmas.has(nLem) || /\b(behold|woe|alas|amen|lo)\b/.test(gLow)) {
                        if (!tok.tags.includes('Exclamation')) tok.tags.push('Exclamation');
                    }
                } else {
                    if (hebrewExclamationStrongs.has(sCode) || hebrewExclamationLemmas.has(nLem) || /\b(behold|woe|alas|amen|lo|oh)\b/.test(gLow)) {
                        if (!tok.tags.includes('Exclamation')) tok.tags.push('Exclamation');
                    }
                }
            });

            if (!isOt) {
                // Greek NT: Map morphological Cases directly to syntactic roles
                analyzedTokens.forEach(tok => {
                    if (!Array.isArray(tok.tags)) tok.tags = [];
                    const isSubstantiveOrMod = tok.tags.includes('Noun') || tok.tags.includes('Pronoun') || tok.tags.includes('Adjective') || tok.tags.includes('Participle') || tok.tags.includes('Article');
                    if (tok.tags.includes('Nominative') && isSubstantiveOrMod) {
                        if (!tok.tags.includes('Subject')) tok.tags.push('Subject');
                    }
                    if (tok.tags.includes('Accusative') && isSubstantiveOrMod) {
                        if (!tok.tags.includes('Object')) tok.tags.push('Object');
                    }
                    if (tok.tags.includes('Dative') && isSubstantiveOrMod) {
                        if (!tok.tags.includes('IndirectObject')) tok.tags.push('IndirectObject');
                    }
                    if (tok.tags.includes('Genitive') && isSubstantiveOrMod) {
                        if (!tok.tags.includes('Possessive')) tok.tags.push('Possessive');
                    }
                });
            } else {
                // Hebrew OT: Use definite direct object marker אֵת (H853), prepositions, construct state, and verb-argument order
                let seenFiniteVerb = false;
                for (let idx = 0; idx < analyzedTokens.length; idx++) {
                    const tok = analyzedTokens[idx];
                    if (!Array.isArray(tok.tags)) tok.tags = [];
                    const prevTok = idx > 0 ? analyzedTokens[idx - 1] : null;
                    const prev2Tok = idx > 1 ? analyzedTokens[idx - 2] : null;

                    const isEtMarker = (t) => t && (t.strongs === 'H853' || t.norm === 'את');
                    if (tok.tags.includes('Verb')) {
                        seenFiniteVerb = true;
                    }
                    const isNominal = tok.tags.includes('Noun') || tok.tags.includes('Pronoun') || tok.tags.includes('Adjective');
                    const followedEt = isEtMarker(prevTok) || (prevTok && prevTok.tags && prevTok.tags.includes('Article') && isEtMarker(prev2Tok));

                    if (followedEt && isNominal) {
                        if (!tok.tags.includes('Object')) tok.tags.push('Object');
                        if (!tok.tags.includes('Accusative')) tok.tags.push('Accusative');
                    } else if (tok.tags.includes('Construct')) {
                        if (!tok.tags.includes('Possessive')) tok.tags.push('Possessive');
                    } else if (tok.tags.includes('Preposition') || tok.tags.includes('Dative')) {
                        if (!tok.tags.includes('IndirectObject')) tok.tags.push('IndirectObject');
                    } else if (isNominal && !isEtMarker(tok)) {
                        // In Hebrew VSO / SVO clauses, an unmarked Absolute noun/pronoun is the Subject (or post-verbal unmarked Object)
                        if (!tok.tags.includes('Subject')) tok.tags.push('Subject');
                        if (!tok.tags.includes('Nominative')) tok.tags.push('Nominative');
                        if (seenFiniteVerb && !tok.tags.includes('Object')) {
                            tok.tags.push('Object');
                        }
                    }
                }
            }
        }

        function matchOriginalTokenToWordPattern(wordPatternRaw, tokObj, idx, totalLen) {
            const raw = String(wordPatternRaw || '').trim();
            if (!raw || raw === '*' || raw.toLowerCase() === 'any') return true;

            // Support parenthetical OR list: e.g. `(god, lord)` or `(christ, jesus)`
            if (raw.startsWith('(') && raw.endsWith(')')) {
                const opts = raw.slice(1, -1).split(/[,|/]+/).map(s => s.trim()).filter(Boolean);
                return opts.some(opt => matchOriginalTokenToWordPattern(opt, tokObj, idx, totalLen));
            }
            if (raw.includes('/')) {
                const opts = raw.split('/').map(s => s.trim()).filter(Boolean);
                return opts.some(opt => matchOriginalTokenToWordPattern(opt, tokObj, idx, totalLen));
            }

            // 1. Direct match against Greek/Hebrew surface, lemma, Strong's code, or transliteration
            if (matchUnitTokenAgainstPattern(raw, tokObj, idx, totalLen)) {
                return true;
            }

            // 2. English Concept & Gloss Matching against Original Greek/Hebrew Token
            const isPrefix = raw.endsWith('*') && raw.length > 1;
            const cleanEng = normalizeSchemaToken(isPrefix ? raw.slice(0, -1) : raw);
            if (!cleanEng || !/^[a-z0-9]+$/.test(cleanEng)) return false;

            const stemEng = cleanEng.replace(/(ing|ed|eth|est|es|s)$/, '');
            const concept = biblicalConstructConceptMap[cleanEng] || (stemEng.length >= 3 ? biblicalConstructConceptMap[stemEng] : null);
            if (concept) {
                if (tokObj.strongs && concept.strongs && concept.strongs.includes(tokObj.strongs.toUpperCase())) {
                    return true;
                }
                if (tokObj.normLemma && concept.lemmas && concept.lemmas.includes(tokObj.normLemma)) {
                    return true;
                }
                if (tokObj.norm && concept.lemmas && concept.lemmas.includes(tokObj.norm)) {
                    return true;
                }
            }

            // 3. Check whole words in token's English glosses / Strong's definition
            if (!tokObj._cachedGlossWords) {
                const combinedGloss = [tokObj.gloss || '', tokObj.fullGloss || '', tokObj.kjvDef || '', tokObj.strongsDef || ''].join(' ').toLowerCase();
                tokObj._cachedGlossWords = combinedGloss.split(/[^a-z]+/).filter(w => w.length >= 2 && !fuzzyStopWords.has(w));
            }
            const gWords = tokObj._cachedGlossWords;
            if (isPrefix) {
                return gWords.some(gw => gw.startsWith(cleanEng));
            }
            if (gWords.includes(cleanEng)) return true;
            if (stemEng.length >= 3 && gWords.some(gw => gw === stemEng || gw.replace(/(ing|ed|eth|est|es|s)$/, '') === stemEng)) {
                return true;
            }
            return false;
        }

        // High-precision Primary Lexeme & Concept Map for Construct Searches (@)
                const strictConstructConceptLexemes = {
                    'god': {
                        strongs: ['G2316', 'H430', 'H410', 'H433'],
                        lemmas: ['θεοσ', 'אלהים', 'אל', 'אלוה'],
                        engForms: ['god', 'deity', 'almighty']
                    },
                    'lord': {
                        strongs: ['G2962', 'H3068', 'H136', 'H113'],
                        lemmas: ['κυριοσ', 'יהוה', 'אדני', 'אדון'],
                        engForms: ['lord', 'master', 'yahweh', 'jehovah']
                    },
                    'jesus': {
                        strongs: ['G2424'],
                        lemmas: ['ιησουσ'],
                        engForms: ['jesus']
                    },
                    'christ': {
                        strongs: ['G5547', 'H4899'],
                        lemmas: ['χριστοσ', 'משיח'],
                        engForms: ['christ', 'messiah', 'anointed']
                    },
                    'spirit': {
                        strongs: ['G4151', 'H7307'],
                        lemmas: ['πνευμα', 'רוח'],
                        engForms: ['spirit', 'ghost', 'breath']
                    },
                    'father': {
                        strongs: ['G3962', 'H1'],
                        lemmas: ['πατηρ', 'אב'],
                        engForms: ['father', 'fathers']
                    },
                    'son': {
                        strongs: ['G5207', 'H1121'],
                        lemmas: ['υιοσ', 'τεκνον', 'בן'],
                        engForms: ['son', 'sons', 'child']
                    },
                    'world': {
                        strongs: ['G2889', 'G165', 'G3625', 'H8398', 'H776'],
                        lemmas: ['κοσμοσ', 'αιων', 'οικουμενη', 'ארץ', 'תבל'],
                        engForms: ['world', 'earth', 'age']
                    },
                    'heaven': {
                        strongs: ['G3772', 'H8064'],
                        lemmas: ['ουρανοσ', 'שמים'],
                        engForms: ['heaven', 'heavens', 'sky']
                    },
                    'call': {
                        strongs: ['G2564', 'G4341', 'G1941', 'G5455', 'G3687', 'G4779', 'G1528', 'H7121'],
                        lemmas: ['καλεω', 'προσκαλεομαι', 'επικαλεω', 'φωνεω', 'ονομαζω', 'συγκαλεω', 'εισκαλεομαι', 'קרא'],
                        engForms: ['call', 'calls', 'called', 'calling', 'calleth', 'named']
                    },
                    'love': {
                        strongs: ['G25', 'G26', 'G5368', 'G5360', 'H157', 'H160', 'H2617'],
                        lemmas: ['αγαπαω', 'αγαπη', 'φιλεω', 'אהב', 'אהבה', 'חסד'],
                        engForms: ['love', 'loves', 'loved', 'loving', 'loveth', 'beloved']
                    },
                    'believe': {
                        strongs: ['G4100', 'H539'],
                        lemmas: ['πιστευω', 'אמן'],
                        engForms: ['believe', 'believes', 'believed', 'believing', 'believeth', 'trust']
                    },
                    'save': {
                        strongs: ['G4982', 'G4991', 'H3467', 'H5337'],
                        lemmas: ['σωζω', 'σωτηρια', 'ישע', 'נצל'],
                        engForms: ['save', 'saves', 'saved', 'saving', 'saveth', 'deliver', 'delivered', 'rescue']
                    },
                    'send': {
                        strongs: ['G649', 'G3992', 'H7971'],
                        lemmas: ['αποστελλω', 'πεμπω', 'שלח'],
                        engForms: ['send', 'sends', 'sent', 'sending', 'sendeth']
                    },
                    'give': {
                        strongs: ['G1325', 'G5483', 'H5414'],
                        lemmas: ['διδωμι', 'χαριζομαι', 'נתן'],
                        engForms: ['give', 'gives', 'gave', 'given', 'giving', 'giveth', 'grant', 'granted']
                    },
                    'say': {
                        strongs: ['G3004', 'G2036', 'G2980', 'H559', 'H1696'],
                        lemmas: ['λεγω', 'ειπον', 'λαλεω', 'אמר', 'דבר'],
                        engForms: ['say', 'says', 'said', 'saying', 'saith', 'speak', 'spoke', 'spoken', 'tell', 'told']
                    },
                    'know': {
                        strongs: ['G1097', 'G1492', 'H3045'],
                        lemmas: ['γινωσκω', 'οιδα', 'ידע'],
                        engForms: ['know', 'knows', 'knew', 'known', 'knowing', 'knoweth']
                    },
                    'create': {
                        strongs: ['G2936', 'H1254'],
                        lemmas: ['κτιζω', 'ברא'],
                        engForms: ['create', 'creates', 'created', 'creating', 'creator']
                    }
                };

                function strictMatchConstructSlotWord(wordPatternRaw, tok, idx, totalLen, engVerseTextLower) {
                    if (!wordPatternRaw || wordPatternRaw === '*') return true;
                    const subPatterns = String(wordPatternRaw)
                        .replace(/^\(|\)$/g, '')
                        .split(/\s*(?:,|\bOR\b|\|)\s*/i)
                        .map(s => s.trim())
                        .filter(Boolean);
                    if (subPatterns.length > 1) {
                        return subPatterns.some(sp => strictMatchConstructSlotWord(sp, tok, idx, totalLen, engVerseTextLower));
                    }

                    const cleanPat = String(wordPatternRaw).trim();
                    const lowPat = cleanPat.toLowerCase().replace(/[^a-z0-9\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff*]/g, '');
                    if (!lowPat) return true;

                    // 1. If the user typed a known core concept in English (e.g. 'god', 'call', 'love', 'world'), enforce strict primary lexeme + English verse verification
                    const conceptFrames = Object.entries(strictConstructConceptLexemes).find(([key, cfg]) =>
                        key === lowPat || cfg.engForms.includes(lowPat)
                    );
                    if (conceptFrames) {
                        const [, cfg] = conceptFrames;
                        const tokStrong = (tok.strongs || '').toUpperCase();
                        const tokNormLemma = (tok.normLemma || '').toLowerCase();
                        const strongHit = tokStrong && cfg.strongs.includes(tokStrong);
                        const lemmaHit = tokNormLemma && cfg.lemmas.includes(tokNormLemma);
                        if (!strongHit && !lemmaHit) return false;

                        // If English verse text is available, also verify the English verse actually translates this word with one of its target English forms (prevents λέγω 'say/tell' from ever matching 'call')
                        if (engVerseTextLower) {
                            const hasEngWordInVerse = cfg.engForms.some(ef => {
                                const re = new RegExp(`\\b${ef.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
                                return re.test(engVerseTextLower);
                            });
                            if (!hasEngWordInVerse) return false;
                        }
                        return true;
                    }

                    // 2. If the user typed Greek, Hebrew, Strong's #, or Transliteration, use matchOriginalTokenToWordPattern but block secondary Strong's definition noise
                    const hasOrigOrStrong = /[\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff]/.test(cleanPat) || /^[GH]\d+$/i.test(cleanPat);
                    if (hasOrigOrStrong) {
                        return matchOriginalTokenToWordPattern(cleanPat, tok, idx, totalLen);
                    }

                    // 3. For any other English word (or transliteration), check transliteration first, then primary gloss ONLY (stripping parenthetical explanatory notes like "(of heaven)" or "(by implication)")
                    const tokTranslit = (tok.translit || '').toLowerCase().replace(/[^a-z]/g, '');
                    if (tokTranslit && lowPat.length >= 3 && (tokTranslit === lowPat || tok.normLemma === lowPat)) {
                        return true;
                    }

                    const primaryGlossClean = String(tok.strongsDef || tok.gloss || '')
                        .replace(/\([^)]*\)/g, ' ')
                        .replace(/\[[^\]]*\]/g, ' ')
                        .toLowerCase();
                    const searchStems = getEnglishSearchTerms(lowPat);
                    const glossHit = searchStems.some(stem => {
                        if (stem.length < 3) return false;
                        const re = new RegExp(`\\b${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
                        return re.test(primaryGlossClean);
                    });
                    if (!glossHit) return false;

                    if (engVerseTextLower) {
                        const verseHasStem = searchStems.some(stem => {
                            const re = new RegExp(`\\b${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
                            return re.test(engVerseTextLower);
                        });
                        if (!verseHasStem) return false;
                    }
                    return true;
                }

                function checkClauseLevelSubjectVerbAgreement(subjTok, subjIdx, verbTok, verbIdx, allTokens) {
                    if (!subjTok || !verbTok) return false;
                    const sTags = subjTok.tags || [];
                    const vTags = verbTok.tags || [];

                    // 1. A finite verb or participle acting as the main verb of a Subject CANNOT be an Infinitive
                    // (Unless the subject is Accusative in an articular infinitive, which is not a Nominative Subject)
                    if (vTags.includes('Infinitive') && !sTags.includes('Accusative')) {
                        return false;
                    }

                    // 2. If the Verb is a Participle, it must agree with the Subject in Case (Nominative for NT), Number, and Gender (or be anarthrous/substantival predicate)
                    if (vTags.includes('Participle')) {
                        if (sTags.includes('Nominative') && !vTags.includes('Nominative')) return false;
                        if (sTags.includes('Singular') && vTags.includes('Plural')) return false;
                        if (sTags.includes('Plural') && vTags.includes('Singular')) return false;
                        if (sTags.includes('Masculine') && (vTags.includes('Feminine') || vTags.includes('Neuter'))) return false;
                        if (sTags.includes('Feminine') && (vTags.includes('Masculine') || vTags.includes('Neuter'))) return false;
                    } else {
                        // 3. Finite Verb Person & Number Agreement:
                        // A Noun (like 'God' / θεός / אֱלֹהִים) is inherently 3rd Person. It CANNOT be the grammatical subject of a 1st Person ("I tell") or 2nd Person ("you call") verb!
                        const isSubjNounOr3rdPron = sTags.includes('Noun') || sTags.includes('Adjective') || sTags.includes('Participle') || sTags.includes('3rd Person');
                        if (isSubjNounOr3rdPron && !sTags.includes('1st Person') && !sTags.includes('2nd Person')) {
                            if (vTags.includes('1st Person') || vTags.includes('2nd Person')) {
                                return false;
                            }
                            if (vTags.includes('Imperative') && !vTags.includes('3rd Person')) {
                                return false;
                            }
                        }
                        // Number Agreement (Singular vs. Plural, allowing Hebrew majestic plural אֱלֹהִים H430 to pair with singular verbs, and Greek neuter plural subjects with singular verbs)
                        const isHebrewElohim = (subjTok.strongs === 'H430' || subjTok.normLemma === 'אלהים');
                        const isGreekNeuterPlural = (sTags.includes('Neuter') && sTags.includes('Plural'));
                        if (!isHebrewElohim && !isGreekNeuterPlural) {
                            if (sTags.includes('Singular') && vTags.includes('Plural')) return false;
                            if (sTags.includes('Plural') && vTags.includes('Singular')) return false;
                        }
                    }

                    // 4. Same-Clause Syntactic Proximity & Boundary Check:
                    // Do not allow Subject and Verb to be separated by sentence-terminal punctuation or hard clause-breaking conjunctions (like γάρ, ὅτι, ἀλλά, διότι, εἰ) or another competing finite verb + subject
                    const minI = Math.min(subjIdx, verbIdx);
                    const maxI = Math.max(subjIdx, verbIdx);
                    if (maxI - minI > 9) return false;

                    const hardClauseBreakLemmas = new Set(['γαρ', 'οτι', 'διοτι', 'αλλα', 'ουν', 'εαν', 'ει', 'ωστε', 'καθωσ', 'כי', 'אם', 'אולם']);
                    const relativePronounLemmas = new Set(['οσ', 'οστις', 'אשר']);
                    let finiteVerbsBetween = 0;

                    for (let k = minI; k < maxI; k++) {
                        const cur = allTokens[k];
                        const rawDisp = String(cur.displaySurface || cur.surface || '');
                        // Sentence-ending or colon/question punctuation between tokens breaks the clause
                        if (/[.;··!?׃]/.test(rawDisp)) {
                            return false;
                        }
                        if (k > minI) {
                            const nl = (cur.normLemma || '').toLowerCase();
                            if (hardClauseBreakLemmas.has(nl)) {
                                return false;
                            }
                            // Allow relative pronoun right after the Subject (e.g. "God, who called...") only if the verb is immediately inside that relative clause
                            if (relativePronounLemmas.has(nl) && k !== minI + 1) {
                                return false;
                            }
                            const ct = cur.tags || [];
                            if (ct.includes('Verb') && !ct.includes('Participle') && !ct.includes('Infinitive')) {
                                finiteVerbsBetween++;
                                if (finiteVerbsBetween >= 1) return false;
                            }
                        }
                    }

                    return true;
                }

                function checkClauseLevelVerbObjectGovernance(verbTok, verbIdx, objTok, objIdx, allTokens) {
                    if (!verbTok || !objTok) return false;
                    const minI = Math.min(verbIdx, objIdx);
                    const maxI = Math.max(verbIdx, objIdx);
                    if (maxI - minI > 9) return false;

                    const hardClauseBreakLemmas = new Set(['γαρ', 'οτι', 'διοτι', 'αλλα', 'ουν', 'εαν', 'ει', 'ωστε', 'כי', 'אם']);
                    for (let k = minI; k < maxI; k++) {
                        const cur = allTokens[k];
                        const rawDisp = String(cur.displaySurface || cur.surface || '');
                        if (/[.;··!?׃]/.test(rawDisp)) return false;
                        if (k > minI) {
                            const nl = (cur.normLemma || '').toLowerCase();
                            if (hardClauseBreakLemmas.has(nl)) return false;
                            const ct = cur.tags || [];
                            if (ct.includes('Verb') && !ct.includes('Participle') && !ct.includes('Infinitive')) {
                                return false;
                            }
                        }
                    }
                    return true;
                }

                function evaluateConstructChainOnVerseTokens(constructSlots, analyzedVerseTokens, engVerseText = '') {
                    const len = analyzedVerseTokens.length;
                    if (!constructSlots || constructSlots.length === 0 || len === 0) {
                        return { matched: false, matchedTokens: [], matchedEngWords: [] };
                    }

                    const engVerseTextLower = String(engVerseText || '').toLowerCase();

                    // Find candidate token indices for each slot
                    const slotCandidates = constructSlots.map(slot => {
                        const indices = [];
                        for (let i = 0; i < len; i++) {
                            const tok = analyzedVerseTokens[i];
                            let tagsOk = true;
                            for (const reqTag of slot.requiredTags) {
                                // Allow a Verb slot to also match substantival/attributive Participles when God is "the One calling" (ὁ καλέσας / τοῦ καλέσαντος)
                                if (reqTag === 'Verb' && tok.tags && tok.tags.includes('Participle')) {
                                    continue;
                                }
                                // Allow a Subject slot to match Genitive/Dative head nouns ONLY when paired with an agreeing attributive Participle (e.g. τοῦ θεοῦ τοῦ καλέσαντος — "of the God who called")
                                if (reqTag === 'Subject' && tok.tags && (tok.tags.includes('Genitive') || tok.tags.includes('Dative') || tok.tags.includes('Accusative'))) {
                                    const hasAgreeingParticiple = analyzedVerseTokens.some((otherTok, oIdx) =>
                                        Math.abs(oIdx - i) <= 4 &&
                                        otherTok.tags &&
                                        otherTok.tags.includes('Participle') &&
                                        ((tok.tags.includes('Genitive') && otherTok.tags.includes('Genitive')) ||
                                         (tok.tags.includes('Dative') && otherTok.tags.includes('Dative')) ||
                                         (tok.tags.includes('Accusative') && otherTok.tags.includes('Accusative')))
                                    );
                                    if (hasAgreeingParticiple) continue;
                                }
                                if (!tok.tags || !tok.tags.includes(reqTag)) {
                                    tagsOk = false;
                                    break;
                                }
                            }
                            if (!tagsOk) continue;
                            if (!strictMatchConstructSlotWord(slot.wordPattern, tok, i, len, engVerseTextLower)) continue;
                            indices.push(i);
                        }
                        return indices;
                    });

                    if (slotCandidates.some(arr => arr.length === 0)) {
                        return { matched: false, matchedTokens: [], matchedEngWords: [] };
                    }

                    // Identify which slots are Subject, Verb, and Object so we enforce true syntactic binding across them
                    const subjectSlotIndices = [];
                    const verbSlotIndices = [];
                    const objectSlotIndices = [];
                    constructSlots.forEach((s, idx) => {
                        if (s.requiredTags.includes('Subject') || s.requiredTags.includes('Nominative')) subjectSlotIndices.push(idx);
                        if (s.requiredTags.includes('Verb') || s.requiredTags.includes('Participle')) verbSlotIndices.push(idx);
                        if (s.requiredTags.includes('Object') || s.requiredTags.includes('Accusative')) objectSlotIndices.push(idx);
                    });

                    const chosenAssignment = new Array(constructSlots.length).fill(-1);
                    function backtrack(slotPos) {
                        if (slotPos === constructSlots.length) {
                            // Enforce Clause-Level Subject <-> Verb Agreement & Governance
                            for (const sSlot of subjectSlotIndices) {
                                for (const vSlot of verbSlotIndices) {
                                    if (sSlot === vSlot) continue;
                                    const sTokIdx = chosenAssignment[sSlot];
                                    const vTokIdx = chosenAssignment[vSlot];
                                    const sTok = analyzedVerseTokens[sTokIdx];
                                    const vTok = analyzedVerseTokens[vTokIdx];

                                    // Special support for Attributive Participle phrases (e.g. "God who called" = τοῦ θεοῦ τοῦ καλέσαντος in Gal 1:15, 1 Pet 1:15, 5:10, 2 Tim 1:9, 1 Thess 2:12)
                                    if (vTok.tags && vTok.tags.includes('Participle') && !sTok.tags.includes('Nominative')) {
                                        const sameCase = (sTok.tags.includes('Genitive') && vTok.tags.includes('Genitive')) ||
                                                         (sTok.tags.includes('Dative') && vTok.tags.includes('Dative')) ||
                                                         (sTok.tags.includes('Accusative') && vTok.tags.includes('Accusative'));
                                        const sameNum = (sTok.tags.includes('Singular') && vTok.tags.includes('Singular')) ||
                                                        (sTok.tags.includes('Plural') && vTok.tags.includes('Plural'));
                                        if (!sameCase || !sameNum || Math.abs(vTokIdx - sTokIdx) > 5) return false;
                                    } else if (!checkClauseLevelSubjectVerbAgreement(sTok, sTokIdx, vTok, vTokIdx, analyzedVerseTokens)) {
                                        return false;
                                    }
                                }
                            }
                            // Enforce Clause-Level Verb <-> Object Governance
                            for (const vSlot of verbSlotIndices) {
                                for (const oSlot of objectSlotIndices) {
                                    if (vSlot === oSlot) continue;
                                    const vTokIdx = chosenAssignment[vSlot];
                                    const oTokIdx = chosenAssignment[oSlot];
                                    if (!checkClauseLevelVerbObjectGovernance(
                                        analyzedVerseTokens[vTokIdx], vTokIdx,
                                        analyzedVerseTokens[oTokIdx], oTokIdx,
                                        analyzedVerseTokens
                                    )) {
                                        return false;
                                    }
                                }
                            }
                            return true;
                        }

                        const candidates = slotCandidates[slotPos];
                        const slot = constructSlots[slotPos];

                        for (let c = 0; c < candidates.length; c++) {
                            const tokIdx = candidates[c];
                            if (constructSlots.length > 1 && chosenAssignment.slice(0, slotPos).includes(tokIdx)) {
                                continue;
                            }
                            if (slotPos > 0) {
                                const prevTokIdx = chosenAssignment[slotPos - 1];
                                if (slot.connectorFromPrev === 'BEFORE' && !(prevTokIdx < tokIdx)) {
                                    continue;
                                }
                                if (slot.connectorFromPrev === 'PROX' && slot.maxDistFromPrev) {
                                    if (Math.abs(tokIdx - prevTokIdx) > slot.maxDistFromPrev) {
                                        continue;
                                    }
                                }
                            }
                            chosenAssignment[slotPos] = tokIdx;
                            if (backtrack(slotPos + 1)) return true;
                        }
                        return false;
                    }

                    if (!backtrack(0)) {
                        return { matched: false, matchedTokens: [], matchedEngWords: [] };
                    }

                    const matchedTokens = chosenAssignment.map((tokIdx, sIdx) => {
                        const baseTok = analyzedVerseTokens[tokIdx];
                        return Object.assign({}, baseTok, {
                            chainSlotLabel: constructSlots[sIdx].displayBadge
                        });
                    });

                    // Collect exact English target words for clean highlighting in the English verse
                    const matchedEngWordsSet = new Set();
                    constructSlots.forEach(slot => {
                        const rawPat = String(slot.wordPattern || '').trim().toLowerCase().replace(/[^a-z]/g, '');
                        if (!rawPat) return;
                        const conceptEntry = Object.entries(strictConstructConceptLexemes).find(([k, cfg]) =>
                            k === rawPat || cfg.engForms.includes(rawPat)
                        );
                        if (conceptEntry) {
                            conceptEntry[1].engForms.forEach(ef => matchedEngWordsSet.add(ef));
                        } else {
                            getEnglishSearchTerms(rawPat).forEach(st => matchedEngWordsSet.add(st));
                        }
                    });

                    return {
                        matched: true,
                        matchedTokens: matchedTokens,
                        matchedIndices: chosenAssignment,
                        matchedEngWords: Array.from(matchedEngWordsSet)
                    };
                }
        const strictMorphKeywordMap = {
            'verb': 'Verb', 'verbs': 'Verb',
            'noun': 'Noun', 'nouns': 'Noun',
            'adjective': 'Adjective', 'adjectives': 'Adjective',
            'pronoun': 'Pronoun', 'pronouns': 'Pronoun',
            'preposition': 'Preposition', 'prepositions': 'Preposition',
            'conjunction': 'Conjunction', 'conjunctions': 'Conjunction',
            'adverb': 'Adverb', 'adverbs': 'Adverb',
            'particle': 'Particle', 'particles': 'Particle', 'article': 'Article',
            'imperative': 'Imperative', 'imperatives': 'Imperative',
            'participle': 'Participle', 'participles': 'Participle',
            'infinitive': 'Infinitive', 'infinitives': 'Infinitive',
            'indicative': 'Indicative', 'indicatives': 'Indicative',
            'subjunctive': 'Subjunctive', 'subjunctives': 'Subjunctive',
            'optative': 'Optative',
            'present': 'Present', 'imperfect': 'Imperfect', 'future': 'Future',
            'aorist': 'Aorist', 'perfect': 'Perfect', 'pluperfect': 'Pluperfect',
            'jussive': 'Jussive', 'cohortative': 'Cohortative',
            'nominative': 'Nominative', 'genitive': 'Genitive', 'dative': 'Dative', 'accusative': 'Accusative', 'vocative': 'Vocative',
            'construct': 'Construct', 'absolute': 'Absolute',
            'masculine': 'Masculine', 'feminine': 'Feminine', 'neuter': 'Neuter',
            'singular': 'Singular', 'plural': 'Plural', 'dual': 'Dual',
            'active': 'Active', 'passive': 'Passive', 'middle': 'Middle',
            'qal': 'Qal', 'niphal': 'Niphal', 'piel': 'Piel', 'pual': 'Pual',
            'hiphil': 'Hiphil', 'hophal': 'Hophal', 'hithpael': 'Hithpael', 'polel': 'Polel', 'poal': 'Poal',
            '1st_person': '1st Person', '2nd_person': '2nd Person', '3rd_person': '3rd Person',
            '1st': '1st Person', '2nd': '2nd Person', '3rd': '3rd Person'
        };

        function normalizeGrammarCommandTokens(rawQuery) {
            return String(rawQuery || '')
                .trim()
                .replace(/\b(1st|2nd|3rd)\s+person\b/gi, '$1_person')
                .split(/[\s,;+]+/)
                .map(s => s.trim().toLowerCase().replace(/\.$/, ''))
                .filter(t => Boolean(t) && t !== 'person');
        }

        function isPureGrammarCommandQuery(rawQuery) {
            const q = String(rawQuery || '').trim();
            if (!q) return false;
            if (/["“”'()~&!*.\-]/.test(q)) return false;
            const tokens = normalizeGrammarCommandTokens(q);
            if (tokens.length === 0) return false;
            return tokens.every(t => Boolean(strictMorphKeywordMap[t]) || t === 'ot' || t === 'nt' || t === 'greek' || t === 'hebrew');
        }

        function normalizeSchemaToken(w) {
            if (!w) return '';
            let s = String(w).toLowerCase().trim();
            s = s.replace(/^[^a-z0-9\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff]+|[^a-z0-9\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff]+$/gi, '');
            if (/[\u0370-\u03ff\u1f00-\u1fff]/.test(s)) {
                s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ');
            }
            if (/[\u0590-\u05ff]/.test(s)) {
                s = s.normalize('NFD').replace(/[\u0591-\u05C7]/g, '');
            }
            return s;
        }

        function tokenizeSchemaUnitText(text) {
            const rawParts = String(text || '').split(/\s+/).filter(Boolean);
            const tokens = [];
            rawParts.forEach(raw => {
                const sub = raw.split(/[—–\/]+/).filter(Boolean);
                sub.forEach(piece => {
                    const norm = normalizeSchemaToken(piece);
                    if (norm) {
                        tokens.push({ raw: piece, norm: norm });
                    }
                });
            });
            return tokens;
        }

        const biblicalFuzzyClusters = [
            ['god', 'lord', 'almighty', 'creator', 'father', 'most', 'high', 'elohim', 'yhwh', 'jehovah', 'theos', 'kyrios'],
            ['see', 'sees', 'saw', 'seen', 'seeing', 'seeth', 'behold', 'beholds', 'beheld', 'look', 'looks', 'looked', 'looking', 'watch', 'watches', 'eyes', 'sight', 'perceive', 'perceives', 'searches', 'knows', 'knoweth'],
            ['heart', 'hearts', 'soul', 'souls', 'mind', 'minds', 'spirit', 'inward', 'inner', 'kardia', 'lev', 'levav'],
            ['love', 'loves', 'loved', 'loving', 'loveth', 'lovingkindness', 'mercy', 'compassion', 'charity', 'affection', 'agape', 'agapao', 'chesed'],
            ['peace', 'peaceable', 'peaceful', 'rest', 'quietness', 'calm', 'shalom', 'eirene'],
            ['hope', 'hopes', 'hoped', 'hoping', 'trust', 'wait', 'expectation', 'confident', 'elpis'],
            ['faith', 'faithful', 'believe', 'believes', 'believed', 'believing', 'trust', 'pistis', 'pisteuo'],
            ['strength', 'strong', 'might', 'mighty', 'power', 'powerful', 'rock', 'fortress', 'refuge', 'shield', 'portion'],
            ['save', 'saves', 'saved', 'saving', 'salvation', 'deliver', 'delivered', 'rescue', 'redeem', 'redeemer', 'savior', 'saviour'],
            ['fear', 'fears', 'feared', 'afraid', 'dread', 'terror', 'tremble', 'dismayed'],
            ['joy', 'joyful', 'rejoice', 'rejoices', 'rejoiced', 'rejoicing', 'glad', 'gladness', 'delight'],
            ['sin', 'sins', 'sinned', 'sinner', 'sinners', 'transgression', 'iniquity', 'trespass', 'evil', 'wickedness'],
            ['word', 'words', 'saying', 'sayings', 'voice', 'commandment', 'law', 'scripture', 'logos', 'rhema', 'dabar'],
            ['light', 'lamp', 'shine', 'shines', 'shining', 'brightness', 'glory', 'phos', 'or'],
            ['life', 'live', 'lives', 'living', 'alive', 'quickened', 'zoe', 'chayyim']
        ];

        const fuzzyStopWords = new Set(['of', 'the', 'a', 'an', 'in', 'to', 'for', 'with', 'on', 'at', 'from', 'by', 'is', 'was', 'are', 'be', 'my', 'your', 'his', 'her', 'our', 'their', 'me', 'you', 'him', 'us', 'them', 'that', 'which', 'who']);

        function getFuzzyEquivalents(normWord) {
            const eq = new Set([normWord]);
            const stem = normWord.replace(/(ing|ed|eth|est|es|s|ly)$/, '');
            if (stem.length >= 3) eq.add(stem);
            for (const cluster of biblicalFuzzyClusters) {
                if (cluster.includes(normWord) || (stem.length >= 3 && cluster.includes(stem))) {
                    cluster.forEach(w => eq.add(w));
                }
            }
            return { eqSet: eq, stem: stem.length >= 3 ? stem : normWord };
        }

        function parseCustomSearchSchema(rawQuery) {
            let q = String(rawQuery || '').trim();
            if (!q) return [];

            q = q.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
            const clauses = [];

            // 1. Standalone ~ fuzzy phrase
            if (q.startsWith('~')) {
                const fuzzyBody = q.slice(1).replace(/^["']|["']$/g, '').trim();
                if (fuzzyBody) {
                    clauses.push({
                        type: 'FUZZY',
                        phrase: fuzzyBody,
                        words: tokenizeSchemaUnitText(fuzzyBody).map(t => t.norm)
                    });
                    return clauses;
                }
            }

            // 2. Check if query is "* phrase" or "phrase *" (e.g. "* love of god" or "(* love of god)")
            let unwrapped = q;
            if (unwrapped.startsWith('(') && unwrapped.endsWith(')') && !unwrapped.includes(',')) {
                unwrapped = unwrapped.slice(1, -1).trim();
            }
            if (/^\*\s+[^\s"()!~.&*\-]+(\s+[^\s"()!~.&*\-]+)+$/.test(unwrapped)) {
                const phraseWords = unwrapped.replace(/^\*\s+/, '').trim().split(/\s+/);
                clauses.push({
                    type: 'PHRASE',
                    words: phraseWords,
                    requireLeadingWords: true,
                    requireTrailingWords: false
                });
                return clauses;
            }
            if (/^[^\s"()!~.&*\-]+(\s+[^\s"()!~.&*\-]+)+\s+\*$/.test(unwrapped)) {
                const phraseWords = unwrapped.replace(/\s+\*$/, '').trim().split(/\s+/);
                clauses.push({
                    type: 'PHRASE',
                    words: phraseWords,
                    requireLeadingWords: false,
                    requireTrailingWords: true
                });
                return clauses;
            }

            // 3. Tokenize preserving "quoted phrases", (parenthetical groups), and ~ fuzzy clauses
            const rawTokens = [];
            let i = 0;
            while (i < q.length) {
                while (i < q.length && /\s/.test(q[i])) i++;
                if (i >= q.length) break;

                if (q[i] === '"') {
                    let endQ = q.indexOf('"', i + 1);
                    if (endQ === -1) endQ = q.length;
                    const phraseInside = q.slice(i + 1, endQ).trim();
                    rawTokens.push({ kind: 'QUOTED', value: phraseInside });
                    i = endQ + 1;
                } else if (q[i] === '(') {
                    let depth = 0;
                    let startP = i;
                    while (i < q.length) {
                        if (q[i] === '(') depth++;
                        else if (q[i] === ')') {
                            depth--;
                            if (depth === 0) { i++; break; }
                        }
                        i++;
                    }
                    const insideParens = q.slice(startP + 1, Math.max(startP + 1, i - 1)).trim();
                    rawTokens.push({ kind: 'PARENS', value: insideParens });
                } else if (q[i] === '~') {
                    i++;
                    while (i < q.length && /\s/.test(q[i])) i++;
                    if (q[i] === '"') {
                        let endQ = q.indexOf('"', i + 1);
                        if (endQ === -1) endQ = q.length;
                        rawTokens.push({ kind: 'FUZZY', value: q.slice(i + 1, endQ).trim() });
                        i = endQ + 1;
                    } else {
                        const rest = q.slice(i).trim();
                        rawTokens.push({ kind: 'FUZZY', value: rest });
                        break;
                    }
                } else {
                    let startW = i;
                    while (i < q.length && !/\s/.test(q[i]) && q[i] !== '"' && q[i] !== '(' && q[i] !== ')') {
                        i++;
                    }
                    rawTokens.push({ kind: 'ATOM', value: q.slice(startW, i) });
                }
            }

            // 4. Parse token stream into composable schema AST clauses
            let idx = 0;
            while (idx < rawTokens.length) {
                const cur = rawTokens[idx];

                if (cur.kind === 'FUZZY') {
                    clauses.push({
                        type: 'FUZZY',
                        phrase: cur.value,
                        words: tokenizeSchemaUnitText(cur.value).map(t => t.norm)
                    });
                    idx++;
                    continue;
                }

                if (cur.kind === 'QUOTED') {
                    let pVal = cur.value.trim();
                    let reqLead = false;
                    let reqTrail = false;
                    if (pVal.startsWith('*')) {
                        reqLead = true;
                        pVal = pVal.replace(/^\*+\s*/, '');
                    }
                    if (pVal.endsWith('*') && /\s+\*+$/.test(pVal)) {
                        reqTrail = true;
                        pVal = pVal.replace(/\s+\*+$/, '');
                    }
                    const words = pVal.split(/\s+/).filter(Boolean);
                    clauses.push({
                        type: 'PHRASE',
                        words,
                        requireLeadingWords: reqLead,
                        requireTrailingWords: reqTrail
                    });
                    idx++;
                    continue;
                }

                if (cur.kind === 'PARENS') {
                    if (!cur.value.includes(',') && cur.value.trim().startsWith('*')) {
                        const pWords = cur.value.trim().replace(/^\*+\s*/, '').split(/\s+/).filter(Boolean);
                        clauses.push({
                            type: 'PHRASE',
                            words: pWords,
                            requireLeadingWords: true,
                            requireTrailingWords: false
                        });
                    } else if (!cur.value.includes(',') && /\s+\*$/.test(cur.value.trim())) {
                        const pWords = cur.value.trim().replace(/\s+\*+$/, '').split(/\s+/).filter(Boolean);
                        clauses.push({
                            type: 'PHRASE',
                            words: pWords,
                            requireLeadingWords: false,
                            requireTrailingWords: true
                        });
                    } else {
                        const options = cur.value.split(',').map(s => s.trim()).filter(Boolean);
                        clauses.push({
                            type: 'PAREN_OR',
                            options
                        });
                    }
                    idx++;
                    continue;
                }

                const val = cur.value;
                if (val === '!') {
                    idx++;
                    continue;
                }

                // Specialty: `word ! word-word !` (e.g. `god ! love-peace` or `god ! love-peace !`)
                if (idx + 2 < rawTokens.length && rawTokens[idx + 1].kind === 'ATOM' && rawTokens[idx + 1].value === '!') {
                    const beforeTerms = [val];
                    let scan = idx + 1;
                    let matchedMultiBefore = false;
                    while (scan + 1 < rawTokens.length && rawTokens[scan].value === '!') {
                        const rhs = rawTokens[scan + 1].value;
                        if (rhs.includes('-') && !/^\d+-/.test(rhs)) {
                            const cleanRhs = rhs.replace(/!+$/, '');
                            const dashParts = cleanRhs.split('-').filter(Boolean);
                            if (dashParts.length >= 2) {
                                const targetWord = dashParts[dashParts.length - 1];
                                beforeTerms.push(...dashParts.slice(0, -1));
                                clauses.push({
                                    type: 'MULTI_BEFORE',
                                    beforeTerms,
                                    afterTerm: targetWord
                                });
                                idx = scan + 2;
                                if (idx < rawTokens.length && rawTokens[idx].value === '!') idx++;
                                matchedMultiBefore = true;
                                break;
                            }
                        } else {
                            beforeTerms.push(rhs.replace(/!+$/, ''));
                            scan += 2;
                        }
                    }
                    if (matchedMultiBefore) continue;
                }

                // Compact `god!love-peace!` without spaces
                if (val.includes('!') && val.includes('-')) {
                    const cleaned = val.replace(/!+$/, '');
                    const bangParts = cleaned.split('!').map(s => s.trim()).filter(Boolean);
                    const lastPart = bangParts[bangParts.length - 1];
                    if (lastPart && lastPart.includes('-')) {
                        const dashParts = lastPart.split('-').filter(Boolean);
                        const afterTerm = dashParts[dashParts.length - 1];
                        const beforeTerms = [...bangParts.slice(0, -1), ...dashParts.slice(0, -1)];
                        clauses.push({
                            type: 'MULTI_BEFORE',
                            beforeTerms,
                            afterTerm
                        });
                        idx++;
                        continue;
                    }
                }

                // Proximity: `word number-word` (e.g. `god 3-love`)
                if (idx + 1 < rawTokens.length && rawTokens[idx + 1].kind === 'ATOM' && /^\d+-.+/.test(rawTokens[idx + 1].value)) {
                    const proxMatch = rawTokens[idx + 1].value.match(/^(\d+)-(.+)$/);
                    if (proxMatch) {
                        clauses.push({
                            type: 'PROXIMITY',
                            word1: val,
                            maxDist: parseInt(proxMatch[1], 10),
                            word2: proxMatch[2]
                        });
                        idx += 2;
                        continue;
                    }
                }

                // Leading `*` followed by quoted phrase
                if (val === '*') {
                    if (idx + 1 < rawTokens.length && rawTokens[idx + 1].kind === 'QUOTED') {
                        const pWords = rawTokens[idx + 1].value.trim().split(/\s+/).filter(Boolean);
                        clauses.push({
                            type: 'PHRASE',
                            words: pWords,
                            requireLeadingWords: true,
                            requireTrailingWords: false
                        });
                        idx += 2;
                        continue;
                    }
                    clauses.push({ type: 'ANY_WORD' });
                    idx++;
                    continue;
                }

                // `word * word` sequence
                if (idx + 2 < rawTokens.length && rawTokens[idx + 1].kind === 'ATOM' && rawTokens[idx + 1].value === '*' && rawTokens[idx + 2].kind === 'ATOM') {
                    clauses.push({
                        type: 'ORDERED_SEQ',
                        words: [val, '*', rawTokens[idx + 2].value]
                    });
                    idx += 3;
                    continue;
                }

                // Exclusive OR: `word.word` (e.g. `god.love`)
                if (val.includes('.') && !val.startsWith('.') && !val.endsWith('.')) {
                    const xorWords = val.split('.').map(s => s.trim()).filter(Boolean);
                    if (xorWords.length >= 2) {
                        clauses.push({
                            type: 'XOR',
                            words: xorWords
                        });
                        idx++;
                        continue;
                    }
                }

                // Ordered Sequence: `word-word` (e.g. `god-love`)
                if (val.includes('-') && !val.startsWith('-') && !val.endsWith('-')) {
                    const seqWords = val.split('-').map(s => s.trim()).filter(Boolean);
                    if (seqWords.length >= 2) {
                        clauses.push({
                            type: 'ORDERED_SEQ',
                            words: seqWords
                        });
                        idx++;
                        continue;
                    }
                }

                // First AND Last word of unit: `&word&`
                if (val.startsWith('&') && val.endsWith('&') && val.length > 2) {
                    clauses.push({
                        type: 'FIRST_AND_LAST',
                        word: val.slice(1, -1)
                    });
                    idx++;
                    continue;
                }

                // Standard word / prefix `word*` / first `&word` / last `word&`
                clauses.push({
                    type: 'WORD',
                    word: val
                });
                idx++;
            }

            return clauses;
        }

        function toggleTransliterationGuideBox(forceState) {
            const box = document.getElementById('transliterationGuideBox');
            if (!box) return;
            const willShow = typeof forceState === 'boolean' ? forceState : box.classList.contains('hidden');
            box.classList.toggle('hidden', !willShow);
        }

        function switchTranslitGuideSection(sec) {
            ['hebrewVowels', 'hebrewCons', 'greek'].forEach(k => {
                const secEl = document.getElementById('translitSection_' + k);
                const btnEl = document.getElementById('translitGuideTab_' + k);
                const isAct = k === sec;
                if (secEl) secEl.classList.toggle('hidden', !isAct);
                if (btnEl) {
                    btnEl.className = isAct
                        ? 'px-2.5 py-1 rounded-lg bg-teal-600 text-white font-bold text-[11px] cursor-pointer'
                        : 'px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-zinc-700 font-bold text-[11px] cursor-pointer';
                }
            });
        }

        function setTransliterationExampleQuery(queryStr, targetScope) {
            if (targetScope) {
                const scopeSel = document.getElementById('grammarScopeSelect');
                if (scopeSel) {
                    scopeSel.value = targetScope;
                    scopeSel.dataset.userChanged = 'true';
                }
            }
            const inp = document.getElementById('grammarSearchInput');
            if (inp) {
                inp.value = queryStr;
                inp.focus();
            }
        }

        function insertTranslitTokenIntoInput(romanChar, origChar) {
            const panel = document.getElementById('syntacticChainBuilderPanel');
            const useRoman = Boolean(romanChar);
            const charToInsert = useRoman ? romanChar : origChar;
            if (panel && !panel.classList.contains('hidden')) {
                const slotIdx = (lastFocusedChainSlotIdx >= 0 && lastFocusedChainSlotIdx < syntacticChainSlotsState.length)
                    ? lastFocusedChainSlotIdx : 0;
                const slotIn = document.getElementById('chainSlotWordInput_' + slotIdx);
                if (slotIn) {
                    slotIn.value = (slotIn.value || '') + charToInsert;
                    onChainSlotWordInputChange(slotIdx, slotIn.value);
                    slotIn.focus();
                    return;
                }
            }
            const inp = document.getElementById('grammarSearchInput');
            if (inp) {
                inp.value = (inp.value || '') + charToInsert;
                inp.focus();
            }
        }

        function normalizeTranslitAscii(str) {
            if (!str) return '';
            return String(str)
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[ʼ'’‘`ʿʾ]/g, '')
                .replace(/:/g, '')
                .replace(/[^a-z0-9]/g, '');
        }

        function generateGreekRomanTransliterations(greekStr) {
            if (!greekStr || !/[\u0370-\u03ff\u1f00-\u1fff]/.test(greekStr)) return [];
            const nfd = greekStr.toLowerCase().normalize('NFD');
            const hasRoughBreathing = /\u0314/.test(nfd);
            const clean = nfd.replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ');

            const mapStd = {
                'α':'a', 'β':'b', 'γ':'g', 'δ':'d', 'ε':'e', 'ζ':'z', 'η':'e', 'θ':'th',
                'ι':'i', 'κ':'k', 'λ':'l', 'μ':'m', 'ν':'n', 'ξ':'x', 'ο':'o', 'π':'p',
                'ρ':'r', 'σ':'s', 'τ':'t', 'υ':'u', 'φ':'ph', 'χ':'ch', 'ψ':'ps', 'ω':'o'
            };
            const mapAlt = {
                'α':'a', 'β':'b', 'γ':'g', 'δ':'d', 'ε':'e', 'ζ':'z', 'η':'e', 'θ':'q',
                'ι':'i', 'κ':'c', 'λ':'l', 'μ':'m', 'ν':'n', 'ξ':'ks', 'ο':'o', 'π':'p',
                'ρ':'r', 'σ':'s', 'τ':'t', 'υ':'y', 'φ':'f', 'χ':'kh', 'ψ':'ps', 'ω':'w'
            };

            let s1 = '';
            let s2 = '';
            for (let i = 0; i < clean.length; i++) {
                const ch = clean[i];
                const nxt = clean[i + 1] || '';
                if (ch === 'γ' && (nxt === 'γ' || nxt === 'κ' || nxt === 'χ' || nxt === 'ξ')) {
                    s1 += 'n';
                    s2 += 'n';
                } else {
                    s1 += (mapStd[ch] !== undefined ? mapStd[ch] : '');
                    s2 += (mapAlt[ch] !== undefined ? mapAlt[ch] : '');
                }
            }
            // Also produce 'y' variant for upsilon when not part of au/eu/ou diphthong
            const s3 = s1.replace(/([^aeo])u/g, '$1y').replace(/^u/, 'y');
            const out = new Set([s1, s2, s3].filter(Boolean));
            if (hasRoughBreathing) {
                out.add('h' + s1);
                out.add('h' + s3);
            }
            return Array.from(out);
        }

        function generateHebrewRomanTransliterations(hebStr) {
            if (!hebStr || !/[\u0590-\u05ff]/.test(hebStr)) return [];
            const nfd = hebStr.normalize('NFD');
            // Strip cantillation marks (U+0591..U+05AF, U+05BD, U+05BF, U+05C0, U+05C3..U+05C7) while keeping vowel points (U+05B0..U+05BC, U+05C1, U+05C2)
            const pointed = nfd.replace(/[\u0591-\u05AF\u05BD\u05BF\u05C0\u05C3-\u05C7]/g, '');

            const consMap = {
                'א': '', 'ב': 'b', 'ג': 'g', 'ד': 'd', 'ה': 'h', 'ו': 'w', 'ז': 'z',
                'ח': 'ch', 'ט': 't', 'י': 'y', 'כ': 'k', 'ך': 'k', 'ל': 'l', 'מ': 'm',
                'ם': 'm', 'נ': 'n', 'ן': 'n', 'ס': 's', 'ע': '', 'פ': 'p', 'ף': 'p',
                'צ': 'ts', 'ץ': 'ts', 'ק': 'q', 'ר': 'r', 'ש': 'sh', 'ת': 't'
            };
            const vowelMap = {
                '\u05B0': 'e',  // Sheva
                '\u05B1': 'e',  // Hataf Segol
                '\u05B2': 'a',  // Hataf Patah
                '\u05B3': 'o',  // Hataf Qamets
                '\u05B4': 'i',  // Hiriq
                '\u05B5': 'e',  // Tsere
                '\u05B6': 'e',  // Segol
                '\u05B7': 'a',  // Patah
                '\u05B8': 'a',  // Qamets
                '\u05B9': 'o',  // Holam
                '\u05BA': 'o',  // Holam Haser
                '\u05BB': 'u'   // Qibbuts
            };

            let phoneticFull = '';
            let michiganCode = '';
            let consOnly = '';

            let i = 0;
            while (i < pointed.length) {
                const ch = pointed[i];
                if (consMap[ch] !== undefined) {
                    let cStd = consMap[ch];
                    let cCode = ch === 'א' ? "'" : (ch === 'ע' ? "'" : cStd);
                    let vowelsAfter = '';
                    let codeVowelsAfter = '';
                    let hasDagesh = false;
                    let isSin = false;
                    let hasHolam = false;

                    let j = i + 1;
                    while (j < pointed.length && /[\u05B0-\u05BC\u05C1\u05C2]/.test(pointed[j])) {
                        const mk = pointed[j];
                        if (mk === '\u05BC') hasDagesh = true;
                        else if (mk === '\u05C2') isSin = true;
                        else if (mk === '\u05B9' || mk === '\u05BA') { hasHolam = true; vowelsAfter += 'o'; codeVowelsAfter += 'o'; }
                        else if (mk === '\u05B0') { vowelsAfter += 'e'; codeVowelsAfter += ':'; }
                        else if (vowelMap[mk]) { vowelsAfter += vowelMap[mk]; codeVowelsAfter += vowelMap[mk]; }
                        j++;
                    }

                    if (ch === 'ש') {
                        cStd = isSin ? 's' : 'sh';
                        cCode = isSin ? 's' : 'sh';
                    }
                    // Mater lectionis: וֹ (Holam male = 'o'), וּ (Shureq = 'u')
                    if (ch === 'ו' && hasHolam && vowelsAfter === 'o') {
                        phoneticFull += 'o';
                        michiganCode += 'ow';
                        consOnly += 'w';
                        i = j;
                        continue;
                    }
                    if (ch === 'ו' && hasDagesh && !vowelsAfter) {
                        phoneticFull += 'u';
                        michiganCode += 'uw';
                        consOnly += 'w';
                        i = j;
                        continue;
                    }
                    // Hiriq/Tsere/Segol followed by unvoweled Yod (בִי / בֵי)
                    if (ch === 'י' && !vowelsAfter && phoneticFull && /[ie]$/.test(phoneticFull)) {
                        michiganCode += 'y';
                        consOnly += 'y';
                        i = j;
                        continue;
                    }
                    // Silent final He (ה) with a preceding vowel and no vowel of its own
                    if (ch === 'ה' && j >= pointed.length && !vowelsAfter && !hasDagesh && /[aeiou]$/.test(phoneticFull)) {
                        phoneticFull += 'h';
                        michiganCode += 'h';
                        consOnly += 'h';
                        i = j;
                        continue;
                    }

                    phoneticFull += cStd + vowelsAfter;
                    michiganCode += cCode + codeVowelsAfter;
                    consOnly += (cStd || '');
                    i = j;
                } else {
                    i++;
                }
            }

            const cleanPhon = phoneticFull.replace(/ee+/g, 'e').replace(/ii+/g, 'i').replace(/oo+/g, 'o').replace(/uu+/g, 'u');
            // Variant without vocal sheva 'e' at start (e.g. breshit & bereshit, shlom & shalom)
            const noSchwa = cleanPhon.replace(/^([bgdhwzchtklmnsprq]|sh|ts)e/, '$1');
            // Variant replacing 'ch'->'h', 'ts'->'tz'/'s', 'q'->'k', 'b'->'v', 'w'->'v'
            const alt1 = cleanPhon.replace(/ch/g, 'h').replace(/ts/g, 'tz').replace(/q/g, 'k').replace(/w/g, 'v');
            const alt2 = cleanPhon.replace(/b/g, 'v').replace(/p/g, 'f').replace(/k/g, 'kh');
            const cleanCode = normalizeTranslitAscii(michiganCode);

            return Array.from(new Set([cleanPhon, noSchwa, alt1, alt2, cleanCode, consOnly].filter(Boolean)));
        }

        function getOrBuildTokenTranslitCandidates(tokObj) {
            if (tokObj._cachedTranslitSet) return tokObj._cachedTranslitSet;
            const cands = new Set();
            if (tokObj.translit) {
                cands.add(tokObj.translit.toLowerCase());
                cands.add(normalizeTranslitAscii(tokObj.translit));
                // Also normalize w->v, ch->h, ts->tz on lexicon translit
                const normT = normalizeTranslitAscii(tokObj.translit);
                cands.add(normT.replace(/w/g, 'v'));
                cands.add(normT.replace(/ch/g, 'h'));
                cands.add(normT.replace(/sh/g, 's'));
                // Strip initial/medial schwa 'e' for flexible matching
                cands.add(normT.replace(/h$/g, ''));
            }
            const rawScripts = [tokObj.surface || '', tokObj.lemma || ''].filter(Boolean);
            rawScripts.forEach(s => {
                if (/[\u0370-\u03ff\u1f00-\u1fff]/.test(s)) {
                    generateGreekRomanTransliterations(s).forEach(t => cands.add(t));
                }
                if (/[\u0590-\u05ff]/.test(s)) {
                    generateHebrewRomanTransliterations(s).forEach(t => {
                        cands.add(t);
                        cands.add(t.replace(/h$/g, ''));
                    });
                }
            });
            tokObj._cachedTranslitSet = Array.from(cands).filter(Boolean);
            return tokObj._cachedTranslitSet;
        }

        function matchUnitTokenAgainstPattern(patternRaw, tokObj, idx, totalLen) {
            let pat = String(patternRaw || '').trim();
            if (!pat) return false;
            if (pat === '*') return true;

            let mustBeFirst = false;
            let mustBeLast = false;
            if (pat.startsWith('&') && pat.endsWith('&') && pat.length > 2) {
                mustBeFirst = true;
                mustBeLast = true;
                pat = pat.slice(1, -1);
            } else if (pat.startsWith('&') && pat.length > 1) {
                mustBeFirst = true;
                pat = pat.slice(1);
            } else if (pat.endsWith('&') && pat.length > 1) {
                mustBeLast = true;
                pat = pat.slice(0, -1);
            }

            if (mustBeFirst && idx !== 0) return false;
            if (mustBeLast && idx !== totalLen - 1) return false;

            const isPrefixWildcard = pat.endsWith('*') && pat.length > 1;
            const cleanPat = normalizeSchemaToken(isPrefixWildcard ? pat.slice(0, -1) : pat);
            if (!cleanPat) return false;

            const candidates = [tokObj.norm];
            if (tokObj.normLemma) candidates.push(tokObj.normLemma);
            if (tokObj.strongs) candidates.push(tokObj.strongs.toLowerCase());
            if (tokObj.translit) candidates.push(tokObj.translit.toLowerCase());
            // Include full Greek & Hebrew (consonantal + vowel-pointed!) Roman transliteration candidates
            if (tokObj.surface || tokObj.lemma || tokObj.translit) {
                const translitCands = getOrBuildTokenTranslitCandidates(tokObj);
                for (let t = 0; t < translitCands.length; t++) {
                    candidates.push(translitCands[t]);
                }
            }
            const asciiPat = normalizeTranslitAscii(isPrefixWildcard ? pat.slice(0, -1) : pat);

            if (isPrefixWildcard) {
                // Strictly startsWith — never matches in the middle of a word
                return candidates.some(c => c && (c.startsWith(cleanPat) || (asciiPat && c.startsWith(asciiPat))));
            }
            return candidates.some(c => c === cleanPat || (asciiPat && c === asciiPat));
        }

        function findMatchingIndicesForPattern(patternRaw, unitTokens) {
            const hits = [];
            const len = unitTokens.length;
            for (let i = 0; i < len; i++) {
                if (matchUnitTokenAgainstPattern(patternRaw, unitTokens[i], i, len)) {
                    hits.push(i);
                }
            }
            return hits;
        }

        function evaluateSingleClauseOnTokens(clause, unitTokens) {
            const len = unitTokens.length;
            if (len === 0) return { matched: false, matchedIndices: [] };

            if (clause.type === 'ANY_WORD') {
                return { matched: len > 0, matchedIndices: [] };
            }

            if (clause.type === 'WORD') {
                const hits = findMatchingIndicesForPattern(clause.word, unitTokens);
                return { matched: hits.length > 0, matchedIndices: hits };
            }

            if (clause.type === 'FIRST_AND_LAST') {
                const firstOk = matchUnitTokenAgainstPattern(clause.word, unitTokens[0], 0, len);
                const lastOk = matchUnitTokenAgainstPattern(clause.word, unitTokens[len - 1], len - 1, len);
                if (firstOk && lastOk) {
                    return { matched: true, matchedIndices: len === 1 ? [0] : [0, len - 1] };
                }
                return { matched: false, matchedIndices: [] };
            }

            if (clause.type === 'XOR') {
                let presentOptionCount = 0;
                let collectedIndices = [];
                for (const opt of clause.words) {
                    const hits = findMatchingIndicesForPattern(opt, unitTokens);
                    if (hits.length > 0) {
                        presentOptionCount++;
                        collectedIndices.push(...hits);
                    }
                }
                if (presentOptionCount === 1) {
                    return { matched: true, matchedIndices: collectedIndices };
                }
                return { matched: false, matchedIndices: [] };
            }

            if (clause.type === 'PAREN_OR') {
                let anyMatched = false;
                const collectedIndices = [];
                for (const opt of clause.options) {
                    const subClauses = parseCustomSearchSchema(opt);
                    const subRes = evaluateSchemaClausesOnTokens(subClauses, unitTokens);
                    if (subRes.matched) {
                        anyMatched = true;
                        collectedIndices.push(...subRes.matchedIndices);
                    }
                }
                return { matched: anyMatched, matchedIndices: collectedIndices };
            }

            if (clause.type === 'PROXIMITY') {
                const hits1 = findMatchingIndicesForPattern(clause.word1, unitTokens);
                const hits2 = findMatchingIndicesForPattern(clause.word2, unitTokens);
                const matchedIdxSet = new Set();
                for (const i1 of hits1) {
                    for (const i2 of hits2) {
                        const dist = Math.abs(i1 - i2);
                        if (dist >= 1 && dist <= clause.maxDist) {
                            matchedIdxSet.add(i1);
                            matchedIdxSet.add(i2);
                        }
                    }
                }
                return { matched: matchedIdxSet.size > 0, matchedIndices: Array.from(matchedIdxSet) };
            }

            if (clause.type === 'ORDERED_SEQ') {
                const words = clause.words.filter(w => w !== '*');
                if (words.length === 0) return { matched: true, matchedIndices: [] };
                const posLists = words.map(w => findMatchingIndicesForPattern(w, unitTokens));
                if (posLists.some(list => list.length === 0)) return { matched: false, matchedIndices: [] };

                const matchedChain = [];
                function backtrack(step, prevIdx, currentChain) {
                    if (step === posLists.length) {
                        matchedChain.push(...currentChain);
                        return true;
                    }
                    for (const candidateIdx of posLists[step]) {
                        if (candidateIdx > prevIdx) {
                            if (backtrack(step + 1, candidateIdx, [...currentChain, candidateIdx])) {
                                return true;
                            }
                        }
                    }
                    return false;
                }
                const ok = backtrack(0, -1, []);
                return { matched: ok, matchedIndices: matchedChain };
            }

            if (clause.type === 'MULTI_BEFORE') {
                const afterHits = findMatchingIndicesForPattern(clause.afterTerm, unitTokens);
                if (afterHits.length === 0) return { matched: false, matchedIndices: [] };

                for (const afterIdx of afterHits) {
                    const matchedBefores = [];
                    let allBeforeOk = true;
                    for (const bTerm of clause.beforeTerms) {
                        const bHits = findMatchingIndicesForPattern(bTerm, unitTokens).filter(bi => bi < afterIdx);
                        if (bHits.length === 0) {
                            allBeforeOk = false;
                            break;
                        }
                        matchedBefores.push(bHits[0]);
                    }
                    if (allBeforeOk) {
                        return { matched: true, matchedIndices: [...matchedBefores, afterIdx] };
                    }
                }
                return { matched: false, matchedIndices: [] };
            }

            if (clause.type === 'PHRASE') {
                const pWords = clause.words;
                if (pWords.length === 0) return { matched: false, matchedIndices: [] };
                const matchedIdxSet = new Set();
                let foundPhrase = false;

                for (let start = 0; start <= len - pWords.length; start++) {
                    if (clause.requireLeadingWords && start < 1) continue;
                    if (clause.requireTrailingWords && (start + pWords.length) >= len) continue;

                    let allMatch = true;
                    const spanIndices = [];
                    for (let k = 0; k < pWords.length; k++) {
                        const pw = pWords[k];
                        if (pw === '*') {
                            spanIndices.push(start + k);
                            continue;
                        }
                        if (!matchUnitTokenAgainstPattern(pw, unitTokens[start + k], start + k, len)) {
                            allMatch = false;
                            break;
                        }
                        spanIndices.push(start + k);
                    }
                    if (allMatch) {
                        foundPhrase = true;
                        spanIndices.forEach(idx => matchedIdxSet.add(idx));
                    }
                }
                return { matched: foundPhrase, matchedIndices: Array.from(matchedIdxSet) };
            }

            if (clause.type === 'FUZZY') {
                const qWords = clause.words.filter(Boolean);
                if (qWords.length === 0) return { matched: false, matchedIndices: [] };
                const contentWords = qWords.filter(w => !fuzzyStopWords.has(w));
                const activeWords = contentWords.length > 0 ? contentWords : qWords;

                const wordFuzzyProfiles = activeWords.map(w => ({
                    orig: w,
                    ...getFuzzyEquivalents(w)
                }));

                const profileHits = wordFuzzyProfiles.map(prof => {
                    const hits = [];
                    for (let i = 0; i < len; i++) {
                        const tNorm = unitTokens[i].norm;
                        const tLem = unitTokens[i].normLemma || '';
                        const isExact = (tNorm === prof.orig || tLem === prof.orig);
                        const isStemOrSyn = prof.eqSet.has(tNorm) || (tLem && prof.eqSet.has(tLem)) || (prof.stem.length >= 4 && tNorm.startsWith(prof.stem));
                        if (isExact || isStemOrSyn) {
                            hits.push({ idx: i, isExact });
                        }
                    }
                    return hits;
                });

                if (profileHits.some(h => h.length === 0)) {
                    return { matched: false, matchedIndices: [] };
                }

                if (profileHits.length === 1) {
                    return { matched: true, matchedIndices: profileHits[0].map(h => h.idx) };
                }

                let bestScore = -9999;
                let bestIndices = [];
                for (const h0 of profileHits[0]) {
                    const chosen = [h0.idx];
                    let minIdx = h0.idx;
                    let maxIdx = h0.idx;
                    let exactCount = h0.isExact ? 1 : 0;
                    let possible = true;
                    for (let p = 1; p < profileHits.length; p++) {
                        let bestPeer = null;
                        let bestPeerMetric = -9999;
                        for (const hp of profileHits[p]) {
                            const d = Math.abs(hp.idx - h0.idx);
                            if (d === 0) continue;
                            const metric = (hp.isExact ? 30 : 0) - d;
                            if (metric > bestPeerMetric) {
                                bestPeerMetric = metric;
                                bestPeer = hp;
                            }
                        }
                        if (!bestPeer) { possible = false; break; }
                        chosen.push(bestPeer.idx);
                        if (bestPeer.isExact) exactCount++;
                        if (bestPeer.idx < minIdx) minIdx = bestPeer.idx;
                        if (bestPeer.idx > maxIdx) maxIdx = bestPeer.idx;
                    }
                    const span = maxIdx - minIdx;
                    if (possible && span <= 12) {
                        const score = (exactCount * 50) - span;
                        if (score > bestScore) {
                            bestScore = score;
                            bestIndices = chosen;
                        }
                    }
                }

                if (bestIndices.length > 0) {
                    return { matched: true, matchedIndices: bestIndices };
                }
                return { matched: false, matchedIndices: [] };
            }

            return { matched: false, matchedIndices: [] };
        }

        function evaluateSchemaClausesOnTokens(clauses, unitTokens) {
            if (!clauses || clauses.length === 0) return { matched: false, matchedIndices: [] };
            const allIndices = new Set();
            for (const c of clauses) {
                const res = evaluateSingleClauseOnTokens(c, unitTokens);
                if (!res.matched) return { matched: false, matchedIndices: [] };
                res.matchedIndices.forEach(i => allIndices.add(i));
            }
            return { matched: true, matchedIndices: Array.from(allIndices) };
        }

        // Group raw verses into the requested Search Unit: 'verse', 'sentence', or 'paragraph'
        function buildSearchUnitsFromVerses(verseList, unitType) {
            if (!Array.isArray(verseList) || verseList.length === 0) return [];
            if (unitType === 'verse') {
                return verseList;
            }

            // Group verses by book + chapter first
            const byChapter = new Map();
            verseList.forEach(v => {
                const cKey = `${v.bookNum}_${v.chapter}`;
                if (!byChapter.has(cKey)) byChapter.set(cKey, []);
                byChapter.get(cKey).push(v);
            });

            const units = [];
            byChapter.forEach(chapVerses => {
                if (unitType === 'sentence') {
                    // Split into sentences across the chapter (a sentence may be part of a verse or span multiple verses!)
                    let currentWords = [];
                    let startV = chapVerses[0].verse;
                    let endV = chapVerses[0].verse;
                    const baseMeta = chapVerses[0];

                    const flushSentence = () => {
                        if (currentWords.length === 0) return;
                        units.push({
                            bookNum: baseMeta.bookNum,
                            bookName: baseMeta.bookName,
                            chapter: baseMeta.chapter,
                            verse: startV,
                            endVerse: endV,
                            unitLabel: startV !== endV ? `${baseMeta.bookName} ${baseMeta.chapter}:${startV}–${endV} (Sentence)` : `${baseMeta.bookName} ${baseMeta.chapter}:${startV} (Sentence)`,
                            isOt: baseMeta.isOt,
                            text: currentWords.join(' ')
                        });
                        currentWords = [];
                    };

                    chapVerses.forEach(v => {
                        const tokens = String(v.text || '').split(/\s+/).filter(Boolean);
                        tokens.forEach(tok => {
                            if (currentWords.length === 0) startV = v.verse;
                            endV = v.verse;
                            currentWords.push(tok);
                            // Check if token ends with sentence-terminal punctuation (., !, ?, ;, Greek ·, Hebrew ׃)
                            if (/[.!?;·׃]["'”’)\]]*$/.test(tok)) {
                                flushSentence();
                            }
                        });
                    });
                    flushSentence();
                } else if (unitType === 'paragraph') {
                    // Group chapter verses into literary paragraphs (splitting on paragraph transition starters or every 4 verses)
                    let currentVerses = [];
                    const flushParagraph = () => {
                        if (currentVerses.length === 0) return;
                        const first = currentVerses[0];
                        const last = currentVerses[currentVerses.length - 1];
                        units.push({
                            bookNum: first.bookNum,
                            bookName: first.bookName,
                            chapter: first.chapter,
                            verse: first.verse,
                            endVerse: last.verse,
                            unitLabel: first.verse !== last.verse ? `${first.bookName} ${first.chapter}:${first.verse}–${last.verse} (Paragraph)` : `${first.bookName} ${first.chapter}:${first.verse} (Paragraph)`,
                            isOt: first.isOt,
                            text: currentVerses.map(cv => cv.text).join(' ')
                        });
                        currentVerses = [];
                    };

                    chapVerses.forEach((v, idx) => {
                        const startsNewPara = idx > 0 && (
                            currentVerses.length >= 5 ||
                            (currentVerses.length >= 3 && /^(Now |Then |Therefore |After |And God said|And the Lord |Beloved,|Brothers,|Brethren,|For this reason|In those days)/i.test(String(v.text || '').trim()))
                        );
                        if (startsNewPara) flushParagraph();
                        currentVerses.push(v);
                    });
                    flushParagraph();
                }
            });

            return units;
        }

        function parseBookChapterFilterInput(rawFilterStr) {
            const s = String(rawFilterStr || '').trim();
            if (!s) return null;
            const parsed = parseScriptureReference(s);
            if (parsed) {
                const hasExplicitChapter = /\d/.test(s.replace(/^[123]\s*[a-zA-Z]+/, '').trim());
                return {
                    bookNum: parsed.bookNum,
                    chapter: hasExplicitChapter ? parsed.chapter : null
                };
            }
            const low = s.toLowerCase();
            const matchedBook = bibleBooksList.find(b =>
                b.name.toLowerCase() === low ||
                b.name.toLowerCase().startsWith(low) ||
                b.abbr.some(a => a === low)
            );
            if (matchedBook) {
                return { bookNum: matchedBook.num, chapter: null };
            }
            return null;
        }

        let lastGrammarSearchAllResults = [];
        let lastGrammarSearchRequiredTags = [];
        let lastGrammarSearchWordFilters = [];
        let activeGrammarBookFilter = 'all';
        let activeGrammarDisplayLimit = 100;

        async function executeGrammarMorphSearch(openInSeparateWindow = false) {
            const container = document.getElementById('grammarSearchResultsContainer');
            if (!container) return;

            ensureLexiconLookupMaps();
            const rawQuery = (document.getElementById('grammarSearchInput') ? document.getElementById('grammarSearchInput').value : '').trim();
            const unitSel = document.getElementById('grammarUnitSelect');
            const unitType = unitSel ? unitSel.value : 'verse';
            const bookChapFilterRaw = document.getElementById('grammarBookChapFilterInput') ? document.getElementById('grammarBookChapFilterInput').value.trim() : '';
            const bookChapFilter = parseBookChapterFilterInput(bookChapFilterRaw);

            // Collect explicitly selected Grammar Dropdown Filters
            const dropdownTags = [
                document.getElementById('gfPos') ? document.getElementById('gfPos').value : '',
                document.getElementById('gfMood') ? document.getElementById('gfMood').value : '',
                document.getElementById('gfVoice') ? document.getElementById('gfVoice').value : '',
                document.getElementById('gfCase') ? document.getElementById('gfCase').value : '',
                document.getElementById('gfGender') ? document.getElementById('gfGender').value : '',
                document.getElementById('gfNumber') ? document.getElementById('gfNumber').value : ''
            ].filter(Boolean);

            let requiredTags = [];
            let schemaClauses = [];
            let constructChainSlots = [];
            let scopeOverride = null;

            if (rawQuery) {
                if (hasConstructChainSyntax(rawQuery)) {
                    constructChainSlots = parseConstructChainQuery(rawQuery);
                } else if (isPureGrammarCommandQuery(rawQuery)) {
                    // Pure grammar query in the text box is authoritative — derive requiredTags strictly from it and sync dropdowns to match!
                    const tokens = normalizeGrammarCommandTokens(rawQuery);
                    tokens.forEach(tok => {
                        if (tok === 'ot' || tok === 'hebrew') scopeOverride = 'ot';
                        else if (tok === 'nt' || tok === 'greek') scopeOverride = 'nt';
                        else if (strictMorphKeywordMap[tok] && !requiredTags.includes(strictMorphKeywordMap[tok])) {
                            requiredTags.push(strictMorphKeywordMap[tok]);
                        }
                    });
                    const syncDropdown = (id, options) => {
                        const el = document.getElementById(id);
                        if (!el) return;
                        const hit = options.find(o => requiredTags.includes(o));
                        el.value = hit || '';
                    };
                    syncDropdown('gfPos', ['Verb', 'Noun', 'Adjective', 'Pronoun', 'Preposition', 'Conjunction', 'Adverb', 'Particle']);
                    syncDropdown('gfMood', ['Imperative', 'Participle', 'Infinitive', 'Indicative', 'Subjunctive', 'Present', 'Aorist', 'Perfect', 'Imperfect', 'Future']);
                    syncDropdown('gfCase', ['Nominative', 'Genitive', 'Dative', 'Accusative', 'Construct', 'Absolute']);
                    syncDropdown('gfGender', ['Masculine', 'Feminine', 'Neuter']);
                    syncDropdown('gfNumber', ['Singular', 'Plural', 'Dual']);
                    syncDropdown('gfVoice', ['Active', 'Passive', 'Middle', 'Qal', 'Niphal', 'Piel', 'Hiphil', 'Hithpael']);
                } else {
                    requiredTags = [...dropdownTags];
                    schemaClauses = parseCustomSearchSchema(rawQuery);
                }
            } else {
                requiredTags = [...dropdownTags];
            }

            if (typeof switchGrammarSearchTab === 'function' && activeGrammarSearchTab !== 'current') {
                switchGrammarSearchTab('current');
            }
            if (!rawQuery && requiredTags.length === 0 && !bookChapFilterRaw) {
                clearActiveGrammarSearchFieldsAndResults();
                return;
            }
            const hasOrigScriptInQuery = /[\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff]/.test(rawQuery) || /\b[GH]\d+\b/i.test(rawQuery);
            const scopeSel = document.getElementById('grammarScopeSelect');
            const scope = scopeOverride || (scopeSel ? scopeSel.value : 'both');

            const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
            const curBookNum = anchorBlk ? parseInt(anchorBlk.dataset.bookNum || '40', 10) : 40;
            const curChapNum = anchorBlk ? parseInt(anchorBlk.dataset.chapterNum || '1', 10) : 1;

            container.innerHTML = `<div class="p-6 text-center text-xs text-gray-500 dark:text-gray-400"><i class="fa-solid fa-spinner fa-spin mr-2 text-indigo-500"></i>Searching ${escapeHtmlText(unitType)}s across selected scope...</div>`;

            // Build lookup map of all English verses across the 66 books for instant English Schema Searching & display
            const allEngCorpusVerses = await getFullCorpusVerses('emtv', true);
            const engVerseMap = new Map();
            allEngCorpusVerses.forEach(ev => {
                engVerseMap.set(`${ev.bookNum}_${ev.chapter}_${ev.verse}`, ev.text);
            });

            // Fast Path for English Schema Search when no morphology tags, Construct Chain slots, or Greek/Hebrew characters are required!
            if (activeGrammarSearchLangMode !== 'original' && schemaClauses.length > 0 && constructChainSlots.length === 0 && requiredTags.length === 0 && !hasOrigScriptInQuery) {
                let candidateEngVerses = allEngCorpusVerses.filter(ev => {
                    if (bookChapFilter) {
                        if (ev.bookNum !== bookChapFilter.bookNum) return false;
                        if (bookChapFilter.chapter && ev.chapter !== bookChapFilter.chapter) return false;
                        return true;
                    }
                    if (scope === 'chapter') return ev.bookNum === curBookNum && ev.chapter === curChapNum;
                    if (scope === 'book') return ev.bookNum === curBookNum;
                    if (scope === 'nt') return ev.bookNum >= 40 && ev.bookNum <= 66;
                    if (scope === 'ot') return ev.bookNum >= 1 && ev.bookNum <= 39;
                    return true;
                }).map(ev => ({
                    ...ev,
                    isOt: ev.bookNum <= 39
                }));

                const searchUnits = buildSearchUnitsFromVerses(candidateEngVerses, unitType);
                const results = [];

                for (let uIdx = 0; uIdx < searchUnits.length; uIdx++) {
                    const unit = searchUnits[uIdx];
                    const engTokens = tokenizeSchemaUnitText(unit.text);
                    const evalRes = evaluateSchemaClausesOnTokens(schemaClauses, engTokens);
                    if (!evalRes.matched) continue;

                    const matchedWordsList = Array.from(new Set(evalRes.matchedIndices.map(i => engTokens[i].raw.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')).filter(Boolean)));

                    // Also check if original Greek/Hebrew tokens are cached for this verse so we can show corresponding original language chips!
                    const vKey = `${unit.bookNum}_${unit.chapter}_${unit.verse}`;
                    const matchedOrigTokens = [];
                    if (unit.isOt && scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey)) {
                        const wlcToks = scriptureDataCache.wlcVerseTokensMap.get(vKey);
                        wlcToks.slice(0, 6).forEach((rt, wIdx) => {
                            const mInfo = analyzeTokenMorphology(rt, true);
                            const mGlossLow = (mInfo.resolved.glossLower || '');
                            if (matchedWordsList.some(mw => mw.length >= 3 && mGlossLow.includes(mw.toLowerCase()))) {
                                const sCode = mInfo.resolved.strongs || rt.strongs || '';
                                const rawLex = (sCode && typeof strongsHebrewDictionary !== 'undefined') ? strongsHebrewDictionary[sCode] : null;
                                matchedOrigTokens.push({
                                    surface: rt.surface,
                                    lemma: mInfo.resolved.lemma || rt.surface,
                                    strongs: sCode,
                                    translit: mInfo.resolved.translit || '',
                                    gloss: (mInfo.resolved.gloss || '').split(';').slice(0, 2).join('; ').slice(0, 80),
                                    fullGloss: mInfo.resolved.gloss || '',
                                    strongsDef: rawLex ? (rawLex.strongs_def || '') : (mInfo.resolved.gloss || ''),
                                    kjvDef: rawLex ? ((rawLex.kjv_def || '').replace(/^:\s*--+/, '').trim()) : '',
                                    derivation: rawLex ? (rawLex.derivation || '') : '',
                                    morphSummary: mInfo.summary,
                                    tags: mInfo.tags,
                                    wordIdx: wIdx,
                                    totalWords: wlcToks.length
                                });
                            }
                        });
                    } else if (!unit.isOt && scriptureDataCache.srgntVerseTokensMap && scriptureDataCache.srgntVerseTokensMap.has(vKey)) {
                        const srgntToks = scriptureDataCache.srgntVerseTokensMap.get(vKey);
                        srgntToks.forEach((rt, wIdx) => {
                            const mInfo = analyzeTokenMorphology(rt, false);
                            const mGlossLow = (mInfo.resolved.glossLower || '');
                            if (matchedWordsList.some(mw => mw.length >= 3 && mGlossLow.includes(mw.toLowerCase()))) {
                                const sCode = mInfo.resolved.strongs || rt.strongs || '';
                                const rawLex = (sCode && typeof strongsGreekDictionary !== 'undefined') ? strongsGreekDictionary[sCode] : null;
                                matchedOrigTokens.push({
                                    surface: rt.surface,
                                    lemma: mInfo.resolved.lemma || rt.surface,
                                    strongs: sCode,
                                    translit: mInfo.resolved.translit || '',
                                    gloss: (mInfo.resolved.gloss || '').split(';').slice(0, 2).join('; ').slice(0, 80),
                                    fullGloss: mInfo.resolved.gloss || '',
                                    strongsDef: rawLex ? (rawLex.strongs_def || '') : (mInfo.resolved.gloss || ''),
                                    kjvDef: rawLex ? ((rawLex.kjv_def || '').replace(/^:\s*--+/, '').trim()) : '',
                                    derivation: rawLex ? (rawLex.derivation || '') : '',
                                    morphSummary: mInfo.summary,
                                    tags: mInfo.tags,
                                    wordIdx: wIdx,
                                    totalWords: srgntToks.length
                                });
                            }
                        });
                    }

                    results.push({
                        bookNum: unit.bookNum,
                        bookName: unit.bookName,
                        chapter: unit.chapter,
                        verse: unit.verse,
                        endVerse: unit.endVerse || unit.verse,
                        unitLabel: unit.unitLabel || '',
                        isOt: unit.isOt,
                        engTextOverride: unit.text,
                        matchedEngWordsOverride: matchedWordsList,
                        origText: '',
                        matchedTokens: matchedOrigTokens
                    });
                }

                lastGrammarSearchAllResults = results;
                lastGrammarSearchRequiredTags = requiredTags;
                lastGrammarSearchWordFilters = [rawQuery, `Unit: ${unitType.charAt(0).toUpperCase() + unitType.slice(1)}`];
                activeGrammarBookFilter = 'all';
                activeGrammarDisplayLimit = 100;

                const fastBookSet = new Set(results.map(r => r.bookNum));
                recordSearchInLastFiveHistory({
                    rawQuery: rawQuery,
                    dropdownValues: {
                        gfPos: document.getElementById('gfPos') ? document.getElementById('gfPos').value : '',
                        gfMood: document.getElementById('gfMood') ? document.getElementById('gfMood').value : '',
                        gfCase: document.getElementById('gfCase') ? document.getElementById('gfCase').value : '',
                        gfGender: document.getElementById('gfGender') ? document.getElementById('gfGender').value : '',
                        gfNumber: document.getElementById('gfNumber') ? document.getElementById('gfNumber').value : '',
                        gfVoice: document.getElementById('gfVoice') ? document.getElementById('gfVoice').value : ''
                    },
                    dropdownTags: requiredTags,
                    scope: scope,
                    unitType: unitType,
                    bookChapFilterRaw: bookChapFilterRaw,
                    hitCount: results.length,
                    bookCount: fastBookSet.size
                });
                if (dragDropCanvasNodes.length > 0) {
                    toggleDragDropWorkspaceVisibility(false);
                }
                renderGrammarSearchResults(results, requiredTags, lastGrammarSearchWordFilters);
                if (openInSeparateWindow) {
                    openGrammarResultsPopupModal();
                }
                return;
            }

            // Original Language / Morphology / Combined Search Path
            const versesToScan = [];
            if (bookChapFilter) {
                const bNum = bookChapFilter.bookNum;
                if (bNum <= 39) {
                    if (bookChapFilter.chapter) {
                        const cv = await fetchHebrewChapterFast(bNum, bookChapFilter.chapter);
                        cv.forEach(v => versesToScan.push({ ...v, isOt: true }));
                    } else {
                        const bv = await fetchHebrewBookVerses(bNum);
                        bv.forEach(v => versesToScan.push({ ...v, isOt: true }));
                    }
                } else {
                    const bv = await fetchGreekNtBookVerses(bNum);
                    bv.filter(v => !bookChapFilter.chapter || v.chapter === bookChapFilter.chapter)
                      .forEach(v => versesToScan.push({ ...v, isOt: false }));
                }
            } else if (scope === 'chapter') {
                if (curBookNum <= 39) {
                    const chapVerses = await fetchHebrewChapterFast(curBookNum, curChapNum);
                    chapVerses.forEach(v => versesToScan.push({ ...v, isOt: true }));
                } else {
                    const bookVerses = await fetchGreekNtBookVerses(curBookNum);
                    bookVerses.filter(v => v.chapter === curChapNum).forEach(v => versesToScan.push({ ...v, isOt: false }));
                }
            } else if (scope === 'book') {
                if (curBookNum <= 39) {
                    const bookVerses = await fetchHebrewBookVerses(curBookNum);
                    bookVerses.forEach(v => versesToScan.push({ ...v, isOt: true }));
                } else {
                    const bookVerses = await fetchGreekNtBookVerses(curBookNum);
                    bookVerses.forEach(v => versesToScan.push({ ...v, isOt: false }));
                }
            } else if (scope === 'nt') {
                const allNtBookNums = [];
                for (let b = 40; b <= 66; b++) allNtBookNums.push(b);
                const batchLoaded = await Promise.all(allNtBookNums.map(b => fetchGreekNtBookVerses(b)));
                batchLoaded.forEach(bv => {
                    if (Array.isArray(bv)) bv.forEach(v => versesToScan.push({ ...v, isOt: false }));
                });
            } else if (scope === 'ot') {
                const otBooksToScan = [];
                for (let b = 1; b <= 39; b++) otBooksToScan.push(b);
                const batchLoaded = await Promise.all(otBooksToScan.map(b => fetchHebrewBookVerses(b)));
                batchLoaded.forEach(bv => {
                    if (Array.isArray(bv)) bv.forEach(v => versesToScan.push({ ...v, isOt: true }));
                });
            } else {
                const otPriorityBooks = [1, 2, 5, 19, 20, 23, 24, 28, 38];
                if (curBookNum >= 1 && curBookNum <= 39 && !otPriorityBooks.includes(curBookNum)) {
                    otPriorityBooks.unshift(curBookNum);
                }
                const allNtBookNums = [];
                for (let b = 40; b <= 66; b++) allNtBookNums.push(b);
                const [otLoaded, ntLoaded] = await Promise.all([
                    Promise.all(otPriorityBooks.map(b => fetchHebrewBookVerses(b))),
                    Promise.all(allNtBookNums.map(b => fetchGreekNtBookVerses(b)))
                ]);
                otLoaded.forEach(bv => {
                    if (Array.isArray(bv)) bv.forEach(v => versesToScan.push({ ...v, isOt: true }));
                });
                ntLoaded.forEach(bv => {
                    if (Array.isArray(bv)) bv.forEach(v => versesToScan.push({ ...v, isOt: false }));
                });
            }

            const results = [];
            for (let i = 0; i < versesToScan.length; i++) {
                const v = versesToScan[i];
                const vKey = `${v.bookNum}_${v.chapter}_${v.verse}`;
                let rawToks = [];

                if (v.isOt) {
                    const pre = (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey))
                        ? scriptureDataCache.wlcVerseTokensMap.get(vKey)
                        : null;
                    if (pre && pre.length > 0) {
                        rawToks = pre;
                    } else {
                        v.text.replace(/\s*-\s*/g, '־').split(/\s+/).filter(Boolean).forEach(sw => {
                            sw.split('־').forEach(mp => {
                                const c = mp.replace(/^[-־]+|[-־]+$/g, '').trim();
                                if (c) rawToks.push({ surface: c, strongs: '', morph: '' });
                            });
                        });
                    }
                } else {
                    const srgntToks = (scriptureDataCache.srgntVerseTokensMap && scriptureDataCache.srgntVerseTokensMap.has(vKey))
                        ? scriptureDataCache.srgntVerseTokensMap.get(vKey)
                        : [];
                    if (srgntToks.length > 0) {
                        rawToks = srgntToks;
                    } else {
                        const words = v.text.split(/\s+/).filter(Boolean);
                        words.forEach(rw => {
                            const cleanSurf = rw.replace(/[,.;··—\[\]]/g, '').trim();
                            if (cleanSurf) rawToks.push({ surface: cleanSurf, lemma: '', strongs: '', morph: '' });
                        });
                    }
                }

                // Analyze all tokens in the verse
                const analyzedVerseTokens = rawToks.map((rt, wIdx) => {
                    const morphInfo = analyzeTokenMorphology(rt, v.isOt);
                    const sCode = morphInfo.resolved.strongs || rt.strongs || '';
                    let rawLexItem = null;
                    if (sCode) {
                        if (v.isOt && typeof strongsHebrewDictionary !== 'undefined') {
                            rawLexItem = strongsHebrewDictionary[sCode];
                        } else if (!v.isOt && typeof strongsGreekDictionary !== 'undefined') {
                            rawLexItem = strongsGreekDictionary[sCode];
                        }
                    }
                    return {
                        surface: rt.surface,
                        norm: normalizeSchemaToken(rt.surface),
                        lemma: morphInfo.resolved.lemma || rt.surface,
                        normLemma: normalizeSchemaToken(morphInfo.resolved.lemma || rt.surface),
                        strongs: sCode,
                        translit: morphInfo.resolved.translit || (rawLexItem ? (rawLexItem.translit || rawLexItem.xlit || '') : ''),
                        pronounce: rawLexItem ? (rawLexItem.pron || '') : '',
                        gloss: (morphInfo.resolved.gloss || '').split(';').slice(0, 2).join('; ').slice(0, 80),
                        fullGloss: morphInfo.resolved.gloss || '',
                        strongsDef: rawLexItem ? (rawLexItem.strongs_def || '') : (morphInfo.resolved.gloss || ''),
                        kjvDef: rawLexItem ? ((rawLexItem.kjv_def || '').replace(/^:\s*--+/, '').trim()) : '',
                        derivation: rawLexItem ? (rawLexItem.derivation || '') : '',
                        morphSummary: morphInfo.summary,
                        tags: morphInfo.tags,
                        wordIdx: wIdx,
                        totalWords: rawToks.length
                    };
                });

                // Enrich every Greek & Hebrew token with syntactic role tags (Subject, Object, IndirectObject, Possessive)
                enrichVerseTokensWithSyntacticRoles(analyzedVerseTokens, v.isOt);

                // Path A: Accordance-Style Chained Construct Query (e.g. `god@[Subject] love@[Verb] world@[Object]`)
                if (constructChainSlots.length > 0) {
                    const chainRes = evaluateConstructChainOnVerseTokens(constructChainSlots, analyzedVerseTokens);
                    if (!chainRes.matched) continue;
                    results.push({
                        bookNum: v.bookNum,
                        bookName: v.bookName,
                        chapter: v.chapter,
                        verse: v.verse,
                        endVerse: v.verse,
                        unitLabel: '',
                        isOt: v.isOt,
                        engTextOverride: engVerseMap.get(vKey) || '',
                        matchedEngWordsOverride: [],
                        origText: v.text,
                        matchedTokens: chainRes.matchedTokens
                    });
                    continue;
                }

                // Path B: Standard Schema Clauses + Required Morphology Tags
                let schemaMatchedOrigIndices = [];
                let schemaMatchedEngWords = [];
                if (schemaClauses.length > 0) {
                    const origSchemaRes = evaluateSchemaClausesOnTokens(schemaClauses, analyzedVerseTokens);
                    const engText = engVerseMap.get(vKey) || '';
                    const engToks = tokenizeSchemaUnitText(engText);
                    const engSchemaRes = engToks.length > 0 ? evaluateSchemaClausesOnTokens(schemaClauses, engToks) : { matched: false, matchedIndices: [] };
                    // If English words matched in Original Language Mode, also highlight the corresponding Greek/Hebrew tokens in this verse!
                    if (!origSchemaRes.matched && engSchemaRes.matched && schemaClauses.length === 1 && schemaClauses[0].type === 'WORD') {
                        const patW = schemaClauses[0].word;
                        analyzedVerseTokens.forEach((at, tIdx) => {
                            if (matchOriginalTokenToWordPattern(patW, at, tIdx, analyzedVerseTokens.length)) {
                                origSchemaRes.matched = true;
                                origSchemaRes.matchedIndices.push(tIdx);
                            }
                        });
                    }

                    if (!origSchemaRes.matched && !engSchemaRes.matched) continue;
                    if (origSchemaRes.matched) {
                        schemaMatchedOrigIndices = origSchemaRes.matchedIndices;
                    }
                    if (engSchemaRes.matched) {
                        schemaMatchedEngWords = engSchemaRes.matchedIndices.map(idx => engToks[idx].raw.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')).filter(Boolean);
                    }
                }

                // Filter tokens by required morphology tags (if any) or schemaMatchedOrigIndices
                const matchedTokensInVerse = analyzedVerseTokens.filter((at, wIdx) => {
                    for (const reqTag of requiredTags) {
                        if (!at.tags.includes(reqTag)) return false;
                    }
                    if (schemaClauses.length > 0 && requiredTags.length === 0 && schemaMatchedOrigIndices.length > 0) {
                        return schemaMatchedOrigIndices.includes(wIdx);
                    }
                    return true;
                });

                if (requiredTags.length > 0 && matchedTokensInVerse.length === 0) continue;

                results.push({
                    bookNum: v.bookNum,
                    bookName: v.bookName,
                    chapter: v.chapter,
                    verse: v.verse,
                    endVerse: v.verse,
                    unitLabel: '',
                    isOt: v.isOt,
                    engTextOverride: engVerseMap.get(vKey) || '',
                    matchedEngWordsOverride: schemaMatchedEngWords,
                    origText: v.text,
                    matchedTokens: matchedTokensInVerse
                });
            }

            const filterLabels = [];
            if (rawQuery && !isPureGrammarCommandQuery(rawQuery)) filterLabels.push(rawQuery);
            if (unitType !== 'verse') filterLabels.push(`Unit: ${unitType.charAt(0).toUpperCase() + unitType.slice(1)}`);

            lastGrammarSearchAllResults = results;
            lastGrammarSearchRequiredTags = requiredTags;
            lastGrammarSearchWordFilters = filterLabels;
            activeGrammarBookFilter = 'all';
            activeGrammarDisplayLimit = 100;

            const morphBookSet = new Set(results.map(r => r.bookNum));
            recordSearchInLastFiveHistory({
                rawQuery: rawQuery,
                dropdownValues: {
                    gfPos: document.getElementById('gfPos') ? document.getElementById('gfPos').value : '',
                    gfMood: document.getElementById('gfMood') ? document.getElementById('gfMood').value : '',
                    gfCase: document.getElementById('gfCase') ? document.getElementById('gfCase').value : '',
                    gfGender: document.getElementById('gfGender') ? document.getElementById('gfGender').value : '',
                    gfNumber: document.getElementById('gfNumber') ? document.getElementById('gfNumber').value : '',
                    gfVoice: document.getElementById('gfVoice') ? document.getElementById('gfVoice').value : ''
                },
                dropdownTags: requiredTags,
                scope: scope,
                unitType: unitType,
                bookChapFilterRaw: bookChapFilterRaw,
                hitCount: results.length,
                bookCount: morphBookSet.size
            });
            if (dragDropCanvasNodes.length > 0) {
                toggleDragDropWorkspaceVisibility(false);
            }
            renderGrammarSearchResults(results, requiredTags, filterLabels);
            if (openInSeparateWindow) {
                openGrammarResultsPopupModal();
            }
        }

        function filterGrammarResultsByBook(bookNumOrAll) {
            activeGrammarBookFilter = bookNumOrAll;
            activeGrammarDisplayLimit = 100;
            renderGrammarSearchResults(lastGrammarSearchAllResults, lastGrammarSearchRequiredTags, lastGrammarSearchWordFilters);
        }

        function loadMoreGrammarSearchResults() {
            activeGrammarDisplayLimit += 120;
            renderGrammarSearchResults(lastGrammarSearchAllResults, lastGrammarSearchRequiredTags, lastGrammarSearchWordFilters);
        }

        let detachedSearchHitsBrowserWin = null;

        // =========================================================================
        // IN-APP GREEK & HEBREW GRAMMAR COMPANION (SIMPLE LAYPERSON + DEEP SYNTAX)
        // =========================================================================
        const deepExegeticalGrammarLibrary = [
            {
                tag: 'Adverb',
                lang: 'both',
                title: 'Adverb (Manner, Time, Place, Degree & Emphasis)',
                simple: 'Modifies a verb, adjective, or clause by answering HOW (manner), WHEN (time), WHERE (place), or TO WHAT EXTENT (degree).',
                deep: 'In Greek (NT), many adverbs of manner are formed by adding -ως to an adjective stem (such as Hebrews 1:1 Πολυμερῶς καὶ πολυτρόπως — "in many portions and in many ways", placed at the very start of the book for rhetorical emphasis and alliteration!). Greek & Hebrew adverbs also include temporal markers (πάλαι "long ago", νῦν "now", עַתָּה "now"), spatial markers, and emphatic/negative adverbs (οὐ, μή, לֹא, אַל, מְאֹד "very/exceedingly").',
                question: 'Ask: Does this adverb highlight HOW the action was done (manner), WHEN it happened (time), or its intensity (degree)?',
                exampleRef: 'Hebrews 1:1',
                exampleDesc: '"In many portions (Πολυμερῶς, Adverb) and in many ways (πολυτρόπως, Adverb) long ago (πάλαι, Adverb) God spoke..."',
                searchCmd: 'Adverb',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/adverb.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/adverb.html',
                extraUrl: 'https://www.ntgreek.org/learn_nt_greek/grkindex.htm',
                extraLabel: 'NTGreek Guide'
            },
            {
                tag: 'Verb',
                lang: 'both',
                title: 'Verb (Action, State, Aspect & Stem System)',
                simple: 'The engine of the sentence—expresses an action, occurrence, or state of being.',
                deep: 'Biblical Greek and Hebrew verbs pack rich theological and narrative nuance into a single word: Greek verbs encode Aspect (Present unfolding, Aorist summary snapshot, Perfect completed with continuing results), Voice (Active, Middle, Passive), and Mood (Indicative, Imperative, Subjunctive, Optative, Infinitive, Participle). Hebrew verbs encode Stem/Binyan (Qal simple, Niphal passive/reflexive, Piel intensive, Hiphil causative, Hithpael reflexive) and Conjugation (Perfect/Qatal, Imperfect/Yiqtol, Imperative, Participle, Infinitive).',
                question: 'Ask: Is this a main finite verb driving the sentence forward, or a supporting participle/infinitive?',
                exampleRef: 'Genesis 1:1 / Hebrews 1:2',
                exampleDesc: '"God created (בָּרָא, Hebrew Verb)... God spoke (ἐλάλησεν, Greek Verb) to us in His Son."',
                searchCmd: 'Verb',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/verb.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/stable/verb.html',
                extraUrl: 'https://www.billmounce.com/biblestudygreek/class',
                extraLabel: 'Mounce Verbs'
            },
            {
                tag: 'Noun',
                lang: 'both',
                title: 'Noun (Person, Place, Thing, Concept & Case/State Role)',
                simple: 'Names a person, place, object, or theological concept (e.g., God, Spirit, grace, faith, covenant).',
                deep: 'In Greek, a noun\'s case ending (Nominative subject, Genitive "of/from", Dative "to/in/by", Accusative object, Vocative address) tells you its exact role in the sentence regardless of word order. In Hebrew, nouns have Gender (Masculine/Feminine), Number (Singular, Plural, or Dual for natural pairs like heavens/eyes/hands), and State (Absolute independent vs. Construct bound "of").',
                question: 'Ask: What grammatical role does this noun play in the clause (Subject, Direct Object, Possessor/Source, or Instrument)?',
                exampleRef: 'Hebrews 1:1',
                exampleDesc: '"God (ὁ θεός, Nominative Subject) spoke to the fathers (τοῖς πατράσιν, Dative Indirect Object) in the prophets (τοῖς προφήταις)."',
                searchCmd: 'Noun',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/noun.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/noun.html',
                extraUrl: 'https://www.billmounce.com/biblestudygreek/class',
                extraLabel: 'Mounce Nouns'
            },
            {
                tag: 'Adjective',
                lang: 'both',
                title: 'Adjective (Attributive, Predicate & Substantival Modifiers)',
                simple: 'Describes a quality or attribute of a noun ("holy", "faithful", "good", "precious") or stands in as a noun ("the holy ones").',
                deep: 'In both Greek and Hebrew, adjectives operate in three classic positions: (1) Attributive (with the article, directly modifying a noun: "the good shepherd"), (2) Predicate (without the article, making a statement with an implied "is": "God is faithful" / "Blessed is the man"), and (3) Substantival (standing alone with an article as a noun: "the righteous", "the saints" = οἱ ἅγιοι).',
                question: 'Ask: Is this adjective describing a noun, making a statement ("X is Y"), or functioning as a noun itself ("the ___ ones")?',
                exampleRef: '2 Peter 1:1',
                exampleDesc: '"to those who have received a faith of equal standing / equally precious (ἰσότιμον, Adjective)..."',
                searchCmd: 'Adjective',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/adjective.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/adjective.html',
                extraUrl: 'https://www.ntgreek.org/learn_nt_greek/grkindex.htm',
                extraLabel: 'NTGreek Adjectives'
            },
            {
                tag: 'Pronoun',
                lang: 'both',
                title: 'Pronoun (Personal, Relative, Demonstrative & Reflexive)',
                simple: 'Stands in for a noun ("He", "you", "us", "whom", "this", "Himself") to track participants across clauses.',
                deep: 'Tracking pronoun antecedents is vital for Thought Flow analysis! Since Greek & Hebrew verbs already contain their own subject pronoun inside the verb ending, an explicit nominative pronoun (ἐγώ "I", σύ "you", αὐτός "He Himself", הוּא "He") is added specifically for contrast, focus, or emphasis ("I myself", "You alone"). Relative pronouns (ὅς, ἥ, ὅ / אֲשֶׁר "who/which/through whom") introduce subordinate clauses that unpack a person\'s work (like Hebrews 1:2–3 "through whom... who being...").',
                question: 'Ask: Who is the exact antecedent this pronoun refers back to, and is it added for special emphasis?',
                exampleRef: 'Hebrews 1:2',
                exampleDesc: '"spoken to us (ἡμῖν, Personal Pronoun) in His Son, whom (ὅν, Relative Pronoun) He appointed heir, through whom (δι’ οὗ)..."',
                searchCmd: 'Pronoun',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/pronoun.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/pronoun.html',
                extraUrl: '',
                extraLabel: ''
            },
            {
                tag: 'Preposition',
                lang: 'both',
                title: 'Preposition (Relational Markers of Sphere, Agency & Direction)',
                simple: 'Shows how a noun relates to the action in space, time, sphere, agency, or means ("in", "through", "unto", "from").',
                deep: 'In Greek, a preposition\'s meaning shifts with the case of its object: e.g., διά + Genitive means "through" (intermediate agency: δι’ οὗ "through whom He made the universe"), whereas διά + Accusative means "because of / on account of". ἐν ("in/by") marks sphere or instrument; εἰς ("into/unto") marks direction or goal. In Hebrew, the three inseparable prepositions בְּ ("in/by/with"), לְ ("to/for"), and כְּ ("like/as"), along with מִן ("from/more than") and עַל ("upon/over"), anchor clause relationships.',
                question: 'Ask: Does this prepositional phrase show sphere ("in Christ"), agency ("through whom"), source ("from"), or goal ("unto")?',
                exampleRef: 'Hebrews 1:1–2',
                exampleDesc: '"spoke in (ἐν) the prophets... in (ἐν) a Son... through (διά + Genitive) whom He made the universe."',
                searchCmd: 'Preposition',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/preposition.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/preposition.html',
                extraUrl: 'https://www.billmounce.com/biblestudygreek/class',
                extraLabel: 'Mounce Prepositions'
            },
            {
                tag: 'Conjunction',
                lang: 'both',
                title: 'Conjunction (Logical Hinge-Words & Discourse Connectors)',
                simple: 'Connects words, phrases, or clauses and signals the logical flow of thought ("and", "but", "for", "therefore", "so that").',
                deep: 'Conjunctions are the road signs of biblical argument! Coordinating conjunctions link parallel ideas (καί / וְ "and/even", δέ "but/and/now", ἀλλά "strong contrast: but rather"), while inferential/grounding conjunctions reveal the author\'s logic: γάρ / כִּי ("for / because" — giving the reason/ground), οὖν / διό ("therefore" — drawing the conclusion), ὅτι ("that / because"), and ἵνα ("in order that" — purpose/result).',
                question: 'Ask: What logical relationship does this hinge-word establish between the clause before it and the clause after it?',
                exampleRef: 'Hebrews 1:4–5',
                exampleDesc: '"For (γάρ, Explanatory Ground) to which of the angels did He ever say..."',
                searchCmd: 'Conjunction',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/conjunction.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/conjunction.html',
                extraUrl: 'https://www.billmounce.com/biblestudygreek/class',
                extraLabel: 'Mounce Phrasing'
            },
            {
                tag: 'Particle',
                lang: 'both',
                title: 'Particle & Definite Article (Definiteness, Object Markers & Nuance)',
                simple: 'Includes the Definite Article ("the") and small grammatical markers that signal definiteness, direct objects, or emphasis.',
                deep: 'In Greek, the article (ὁ, ἡ, τό) is a pointer: its presence identifies a specific, known person or concept ("the God", "the faith"), while its intentional absence (anarthrous) often highlights quality, nature, or character (e.g., ἐν υἱῷ in Heb 1:2 — "in one who is Son!"). When a single article governs two singular personal nouns joined by καί (Granville Sharp\'s Rule, e.g., 2 Pet 1:1 τοῦ θεοῦ ἡμῶν καὶ σωτῆρος Ἰησοῦ Χριστοῦ), both titles refer to the exact same Person ("our God and Savior, Jesus Christ"). In Hebrew, Particle includes the article הַ ("the") and the untranslated direct-object marker אֵת.',
                question: 'Ask: Does the presence or absence of the article highlight a specific identity ("the") or character/quality?',
                exampleRef: '2 Peter 1:1 / Genesis 1:1',
                exampleDesc: '"of our God and Savior (τοῦ θεοῦ ἡμῶν καὶ σωτῆρος)... אֵת הַשָּׁמַיִם (Direct Object Marker + Article)."',
                searchCmd: 'Particle',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/determiner_article.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/definiteness.html',
                extraUrl: '',
                extraLabel: ''
            },
            {
                tag: 'Future',
                lang: 'greek',
                title: 'Future Tense-Form (Expectation, Promise & Imperatival Commands)',
                simple: 'Points to an action that will take place in the future ("will be", "shall come") or states a solemn command ("You shall...").',
                deep: 'In the New Testament, the Future tense expresses (1) Predictive Future (eschatological promise and certainty guaranteed by God\'s character, e.g. Heb 1:5 "I will be [ἔσομαι] to Him a Father"), or (2) Imperatival Future (especially in Old Testament citations like "You shall love the Lord your God").',
                question: 'Ask: Is this Future tense declaring a guaranteed divine promise or issuing a covenant command?',
                exampleRef: 'Hebrews 1:5',
                exampleDesc: '"I will be (ἔσομαι, Future Middle Indicative) to Him a Father, and He will be (ἔσται) to Me a Son."',
                searchCmd: 'Verb, Future',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/tense_future.html',
                uhgUrl: '',
                extraUrl: '',
                extraLabel: ''
            },
            {
                tag: 'Hithpael',
                lang: 'hebrew',
                title: 'Hithpael Stem (Reflexive, Reciprocal or Iterative Hebrew Stem)',
                simple: 'Hebrew verb stem where the subject acts upon itself ("sanctify oneself", "walk to and fro") or mutually ("converse").',
                deep: 'Recognizable by its הִתְ (hit-) prefix, the Hithpael expresses reflexive action (e.g., הִתְקַדֵּשׁ "consecrate/sanctify oneself"), iterative movement (e.g., מִתְהַלֵּךְ in Gen 3:8, God "walking back and forth" in the garden), or intercessory prayer (הִתְפַּלֵּל "pray").',
                question: 'Ask: How is the subject acting upon itself or engaging in a mutual/ongoing relationship?',
                exampleRef: 'Genesis 5:24',
                exampleDesc: '"And Enoch walked (וַיִּתְהַלֵּךְ, Hithpael Imperfect) with God..."',
                searchCmd: 'Hithpael',
                uggUrl: '',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/stem_hithpael.html',
                extraUrl: 'https://dailydoseofhebrew.com/learn/learn-39/',
                extraLabel: 'Daily Dose Hithpael'
            },
            {
                tag: 'Participle',
                lang: 'both',
                title: 'Participle (Greek & Hebrew Verbal Adjective)',
                simple: 'A "-ing" or "having been..." verbal word that connects a supporting action to the main verb or describes a person/thing.',
                deep: 'In Greek (NT), participles are the master connectors of thought flow: (1) Adverbial Participles tell you WHEN (Temporal: "while/after doing"), HOW (Means: "by doing"), WHY (Cause: "because he did" or Purpose: "in order to do"), or ALTHOUGH (Concession) the main verb happens.Present participles usually show simultaneous/ongoing action ("while doing"), while Aorist participles often show antecedent or summary action ("having done"). (2) Adjectival/Substantival Participles with the article ("the one believing" = ὁ πιστεύων) identify a person by their defining characteristic. In Hebrew (OT), active/passive participles depict unbroken, continuous action or a person\'s vocation ("the Lord sitting [יֹשֵׁב] on the throne").',
                question: 'Ask: Is this participle describing a noun ("the one who...") or explaining HOW/WHEN/WHY the main verb happens?',
                exampleRef: '1 Peter 1:8',
                exampleDesc: '"whom having not seen (ἰδόντες, Aorist Participle) you love, in whom now not seeing (ὁρῶντες, Present Participle) yet believing (πιστεύοντες) you rejoice..."',
                searchCmd: 'Participle',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/verb_participle.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/participle_active.html',
                extraUrl: 'https://www.ntgreek.org/learn_nt_greek/participles.htm',
                extraLabel: 'NTGreek Participles'
            },
            {
                tag: 'Imperative',
                lang: 'both',
                title: 'Imperative Mood (Commands, Appeals & Prayers)',
                simple: 'A direct command, urgent appeal, exhortation, or prayer directed to someone ("Do this!", "Listen!", "Be holy!").',
                deep: 'In Greek, the tense of an Imperative reveals the author\'s aspectual framing: an Aorist Imperative calls for decisive, whole-action obedience or urgency ("Put on the armor once for all", "Repent!"), whereas a Present Imperative commands ongoing lifestyle practice or continuing an action ("Keep on asking", "Continue walking in love"). In Hebrew, the Imperative (2nd person) partners with the Cohortative (1st person "Let us...") and Jussive (3rd person "Let him/may it be...") to form the volitional command system.',
                question: 'Ask: Is the author calling for a decisive turning point (Aorist Imperative) or an ongoing daily habit (Present Imperative)?',
                exampleRef: '1 Peter 1:13',
                exampleDesc: '"set your hope fully (ἐλπίσατε, Aorist Imperative) on the grace being brought to you..."',
                searchCmd: 'Imperative',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/mood_imperative.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/verb_imperative.html',
                extraUrl: 'https://www.billmounce.com/biblestudygreek/class',
                extraLabel: 'Mounce Verbs'
            },
            {
                tag: 'Indicative',
                lang: 'both',
                title: 'Indicative Mood (Assertions of Reality & Fact)',
                simple: 'The mood of certainty and declaration—presents an action as an actual fact or reality from the speaker\'s viewpoint.',
                deep: 'In Greek, the Indicative is the only mood that grammaticalizes absolute time (past, present, future) alongside verbal aspect. In biblical theology, the "Indicatives of Grace" (what God HAS done in Christ) always form the foundation for the "Imperatives of Response" (how believers are called to live).',
                question: 'Ask: What foundational truth or work of God is being declared here before any command is given?',
                exampleRef: 'Hebrews 1:2',
                exampleDesc: '"In these last days He spoke (ἐλάλησεν, Aorist Active Indicative) to us in His Son..."',
                searchCmd: 'Indicative',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/mood_indicative.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/stable/verb.html',
                extraUrl: 'https://www.ntgreek.org/learn_nt_greek/verbs-mood.htm',
                extraLabel: 'NTGreek Moods'
            },
            {
                tag: 'Subjunctive',
                lang: 'both',
                title: 'Subjunctive Mood (Purpose, Condition & Exhortation)',
                simple: 'Expresses purpose ("in order that / so that"), probable conditions ("if"), or shared exhortation ("let us...").',
                deep: 'The Greek Subjunctive moves from actualized fact into the realm of projection, intention, and contingency: (1) Purpose Clauses with ἵνα or ὅπως ("so that you may..."), (2) Hortatory Subjunctive (1st person plural: "Let us draw near!"), (3) Emphatic Negation of the future with οὐ μή ("shall never perish!"), and (4) Third-Class Conditional ("if + subjunctive" = open/probable condition).',
                question: 'Ask: Does this Subjunctive express God\'s purpose (ἵνα = "so that"), a "Let us..." exhortation, or an "if" condition?',
                exampleRef: '1 John 1:9',
                exampleDesc: '"If we confess (ὁμολογῶμεν, Present Subjunctive) our sins, He is faithful and just that He may forgive (ἀφῇ, Aorist Subjunctive)..."',
                searchCmd: 'Subjunctive',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/mood_subjunctive.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/verb_cohortative.html',
                extraUrl: 'https://www.ntgreek.org/pdf/subjunctive_uses.pdf',
                extraLabel: 'NTGreek Subjunctive PDF'
            },
            {
                tag: 'Infinitive',
                lang: 'both',
                title: 'Infinitive (Verbal Noun — "To Do")',
                simple: 'A verbal noun ("to do / in order to do") that frequently expresses purpose, result, time, or completes a verb.',
                deep: 'In Greek, an Infinitive with τοῦ or εἰς τό/πρὸς τό often marks Purpose ("in order to...") or Result ("so as to..."); with ἐν τῷ it marks Contemporaneous Time ("while doing..."), and with μετὰ τό it marks Subsequent Time ("after doing..."). In Hebrew, the Infinitive Construct (often with prefix לְ "to") expresses purpose/time, while the Infinitive Absolute placed right before its own verb intensely emphasizes certainty ("You shall surely die!" — מוֹת תָּמוּת).',
                question: 'Ask: Does this infinitive explain the goal/purpose ("in order to") or time ("when/while") of the action?',
                exampleRef: 'Hebrews 1:6',
                exampleDesc: '"And let all the angels of God worship (προσκυνήσάτωσαν) Him..."',
                searchCmd: 'Infinitive',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/verb_infinitive.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/infinitive_construct.html',
                extraUrl: 'https://www.ntgreek.org/pdf/infinitive_uses.pdf',
                extraLabel: 'NTGreek Infinitive Chart'
            },
            {
                tag: 'Present',
                lang: 'greek',
                title: 'Present Tense-Form (Imperfective / Unfolding Aspect)',
                simple: 'Portrays an action from the inside as ongoing, unfolding in real time, continuous, or habitual.',
                deep: 'In Koine Greek verbal aspect, the Present tense-form is "internal/imperfective"—like watching a live video stream rather than a single snapshot. Depending on context, it can be Progressive ("is happening right now"), Customary/Iterative ("regularly happens"), Conative ("attempting/starting to do"), or Historical Present (vividly narrating a past event as if unfolding before your eyes, e.g., λέγει "he says!").',
                question: 'Ask: Why did the author zoom in to show this action as an ongoing process or vivid scene?',
                exampleRef: 'Hebrews 1:7',
                exampleDesc: '"And of the angels He says (λέγει, Present Active Indicative)..."',
                searchCmd: 'Verb, Present',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/tense_present.html',
                uhgUrl: '',
                extraUrl: 'https://www.ntgreek.org/learn_nt_greek/verbs-tense.htm',
                extraLabel: 'NTGreek Tenses'
            },
            {
                tag: 'Aorist',
                lang: 'greek',
                title: 'Aorist Tense-Form (Perfective / Summary Snapshot Aspect)',
                simple: 'Portrays an action as a complete whole or summary "snapshot" without focusing on its internal duration.',
                deep: 'A common myth is that Aorist always means "once-for-all instant action." In modern Greek linguistics, the Aorist is the "default/summary (perfective) aspect"—like looking at a whole parade from a helicopter rather than standing on the street. In the Indicative it usually refers to past events (Constative/Summary, Ingressive "began to", or Culminative "completed").',
                question: 'Ask: Is this Aorist summarizing a whole event as a completed fact or marking the decisive start of an action?',
                exampleRef: 'Hebrews 1:2',
                exampleDesc: '"God spoke (ἐλάλησεν, Aorist) to us in His Son, whom He appointed (ἔθηκεν, Aorist) heir..."',
                searchCmd: 'Verb, Aorist',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/tense_aorist.html',
                uhgUrl: '',
                extraUrl: 'https://www.ntgreek.org/learn_nt_greek/verbs-tense.htm',
                extraLabel: 'NTGreek Aorist'
            },
            {
                tag: 'Perfect',
                lang: 'both',
                title: 'Perfect Tense / Conjugation (Completed Action with Continuing State)',
                simple: 'Greek: A past action whose results remain in force right now ("has been done and still stands"). Hebrew: Completed/whole action.',
                deep: 'In Greek, the Perfect tense is heavily frontgrounded—it combines a completed action with an ongoing state of affairs resulting from it (e.g., γέγραπται "It stands written!"; τετέλεσται "It has been finished and remains accomplished!"). In Biblical Hebrew, the Qatal (Perfect) conjugation views an action as complete, whole, or stative.',
                question: 'Ask: What lasting present reality or status continues today because this action was completed in the past?',
                exampleRef: 'Hebrews 1:4',
                exampleDesc: '"by so much as He has inherited (κεκληρονόμηκεν, Perfect Active Indicative) a more excellent name..."',
                searchCmd: 'Perfect',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/tense_perfect.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/verb_perfect.html',
                extraUrl: 'https://www.ntgreek.org/learn_nt_greek/verbs-tense.htm',
                extraLabel: 'NTGreek Perfect'
            },
            {
                tag: 'Imperfect',
                lang: 'both',
                title: 'Imperfect Tense / Conjugation (Unfolding Action)',
                simple: 'Greek: Continuous or repeated action in past time ("was doing / kept on doing"). Hebrew (Yiqtol): Unfolding, future, or habitual action.',
                deep: 'In Greek, the Imperfect puts you inside a past scene as it was unfolding ("was teaching", "kept asking", or "began to..."). In Hebrew, the Yiqtol (Imperfect) portrays incomplete, unfolding, future, modal ("may/should"), or habitual action, while the Wayyiqtol (waw-consecutive imperfect) drives the main storyline forward ("And God said...").',
                question: 'Ask: What ongoing background action or repeated habit in the past is being painted here?',
                exampleRef: 'Genesis 1:3',
                exampleDesc: '"And God said (וַיֹּאמֶר, Qal Imperfect consecutive): Let there be (יְהִי, Jussive/Imperfect) light..."',
                searchCmd: 'Imperfect',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/tense_imperfect.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/verb_imperfect.html',
                extraUrl: 'https://dailydoseofhebrew.com/learn/learn-15/',
                extraLabel: 'Daily Dose Hebrew'
            },
            {
                tag: 'Genitive',
                lang: 'greek',
                title: 'Genitive Case ("Of / From" — Description, Possession & Source)',
                simple: 'The case of "of" or "from"—narrows down, defines, shows possession, origin, or relationship between two nouns.',
                deep: 'When you see a Greek Genitive ("the love of God" = ἡ ἀγάπη τοῦ θεοῦ), always ask which Genitive nuance fits the context: (1) Possessive ("belonging to"), (2) Subjective Genitive ("God loves us"), (3) Objective Genitive ("our love for God"), (4) Genitive of Source/Origin ("righteousness that comes from God"), (5) Attributive/Descriptive ("glorious power"), or (6) Genitive Absolute (a noun + participle in the genitive forming a background time/circumstance clause).',
                question: 'Ask: In "X of Y", does Y possess X, produce X (Subjective), receive X (Objective), or describe the quality of X?',
                exampleRef: '2 Peter 1:1',
                exampleDesc: '"in the righteousness of our God and Savior (τοῦ θεοῦ ἡμῶν καὶ σωτῆρος, Genitive)..."',
                searchCmd: 'Genitive',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/case_genitive.html',
                uhgUrl: '',
                extraUrl: 'https://www.ntgreek.org/pdf/genitive_case.pdf',
                extraLabel: 'NTGreek Genitive Sheet'
            },
            {
                tag: 'Dative',
                lang: 'greek',
                title: 'Dative Case ("To / For / In / By" — Interest, Sphere & Instrument)',
                simple: 'Shows who benefits ("to/for"), where something takes place ("in"), or the means used ("by/with").',
                deep: 'The Greek Dative combines three rich functions: (1) Indirect Object / Personal Interest ("spoke TO us", "for your benefit"), (2) Locative / Sphere ("walking IN the Spirit", "in Christ"), and (3) Instrumental / Means ("saved BY grace", "by His powerful word" = τῷ ῥήματι τῆς δυνάμεως αὐτοῦ in Heb 1:3).',
                question: 'Ask: Does this Dative point to the recipient ("to"), the sphere/location ("in"), or the instrument/means ("by/with")?',
                exampleRef: 'Hebrews 1:3',
                exampleDesc: '"upholding all things by the word (τῷ ῥήματι, Dative of Means/Instrument) of His power..."',
                searchCmd: 'Dative',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/case_dative.html',
                uhgUrl: '',
                extraUrl: 'https://www.billmounce.com/biblestudygreek/class',
                extraLabel: 'Mounce Cases'
            },
            {
                tag: 'Nominative',
                lang: 'greek',
                title: 'Nominative Case (Subject & Identity)',
                simple: 'Identifies the subject doing the action, or renames/describes the subject after "is/was" (Predicate Nominative).',
                deep: 'In Greek, word order is flexible—the Nominative ending (not just coming first in the sentence!) tells you who is performing the verb. When two Nominatives appear with a linking verb like εἰμί (e.g., John 1:1 καὶ θεὸς ἦν ὁ λόγος), the noun with the article (ὁ λόγος) is the Subject ("the Word") and the anarthrous Nominative placed up front for emphasis (θεός) describes His nature ("was God").',
                question: 'Ask: Is this Nominative the subject driving the verb, or a Predicate Nominative defining who/what the subject is?',
                exampleRef: '2 Peter 1:1',
                exampleDesc: '"Simon Peter, a servant and apostle (δοῦλος καὶ ἀπόστολος, Nominative)..."',
                searchCmd: 'Nominative',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/case_nominative.html',
                uhgUrl: '',
                extraUrl: 'https://www.billmounce.com/biblestudygreek/class',
                extraLabel: 'Mounce Nominative'
            },
            {
                tag: 'Accusative',
                lang: 'greek',
                title: 'Accusative Case (Direct Object & Extent)',
                simple: 'Identifies the direct object that directly receives the verb\'s action, or the extent of time/space.',
                deep: 'The Accusative limits or receives the impact of a transitive verb. It also serves as the "Subject of an Infinitive" (where an accusative noun performs the infinitive action) or marks Extent of Time/Space ("for forty days").',
                question: 'Ask: What person or thing is directly receiving the action of the verb?',
                exampleRef: 'Hebrews 1:2',
                exampleDesc: '"through whom also He made the ages/universe (τοὺς αἰῶνας, Accusative Direct Object)."',
                searchCmd: 'Accusative',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/case_accusative.html',
                uhgUrl: '',
                extraUrl: 'https://www.billmounce.com/biblestudygreek/class',
                extraLabel: 'Mounce Cases'
            },
            {
                tag: 'Active',
                lang: 'both',
                title: 'Active Voice (Subject Performs the Action)',
                simple: 'The grammatical subject directly performs or produces the action of the verb.',
                deep: 'Active voice highlights personal agency and responsibility when applied to human subjects, or sovereign initiative when applied to God (e.g., "God created", "God spoke", "He appointed").',
                question: 'Ask: Who is the active agent initiating this action?',
                exampleRef: 'Hebrews 1:2',
                exampleDesc: '"whom He appointed (ἔθηκεν, Aorist Active) heir of all things..."',
                searchCmd: 'Active',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/voice_active.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/stem_qal.html',
                extraUrl: '',
                extraLabel: ''
            },
            {
                tag: 'Middle',
                lang: 'greek',
                title: 'Middle Voice (Subject-Affected, Personal Involvement or Deponent)',
                simple: 'The subject performs the action with special personal involvement, for their own interest, or upon themselves.',
                deep: 'In Greek, the Middle voice signals that the subject is deeply intertwined with the action ("for himself/itself", e.g. Heb 1:3 δι’ ἑαυτοῦ καθαρισμὸν ποιησάμενος — "having made purification for sins [Middle Participle]"). Many Greek verbs are "middle-only / deponent" because their meaning naturally involves the subject\'s inner life, movement, or speech (e.g., ἔρχομαι "come", ἀποκρίνομαι "answer").',
                question: 'Ask: Does the Middle voice emphasize the subject\'s personal investment in the action ("for Himself")?',
                exampleRef: 'Hebrews 1:3',
                exampleDesc: '"having made (ποιησάμενος, Aorist Middle Participle) purification for sins..."',
                searchCmd: 'Middle',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/voice_middle.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/stem_hithpael.html',
                extraUrl: '',
                extraLabel: ''
            },
            {
                tag: 'Passive',
                lang: 'both',
                title: 'Passive Voice (Subject Receives the Action & "Divine Passive")',
                simple: 'The subject is acted upon ("was built", "be multiplied", "have been saved").',
                deep: 'In both Old and New Testaments, a Passive verb without an explicit agent is frequently a "Theological / Divine Passive"—a reverent way of indicating that God Himself is the unseen agent performing the work (e.g., "Grace and peace be multiplied [πληθυνθείη] to you" = may God multiply grace and peace to you!).',
                question: 'Ask: Who is the implied agent performing this passive action—is it a "Divine Passive" pointing to God\'s work?',
                exampleRef: '2 Peter 1:2',
                exampleDesc: '"Grace and peace be multiplied (πληθυνθείη, Aorist Passive Optative) to you..."',
                searchCmd: 'Passive',
                uggUrl: 'https://ugg.readthedocs.io/en/latest/voice_passive.html',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/stem_niphal.html',
                extraUrl: '',
                extraLabel: ''
            },
            {
                tag: 'Qal',
                lang: 'hebrew',
                title: 'Qal Stem (Simple / Grundstamm Hebrew Verb Stem)',
                simple: 'The foundational, unaugmented Hebrew verb stem (~70% of all OT verbs), expressing simple action or state.',
                deep: 'In the Hebrew Binyanim (verb building-blocks), Qal ("light/simple") is the base root before adding intensive (Piel) or causative (Hiphil) prefixes/doubling. For example, בָּרָא (bara, Qal Perfect in Gen 1:1) is used in the Qal stem exclusively with God as its subject ("created").',
                question: 'Ask: What is the core, foundational action of this three-letter Hebrew root?',
                exampleRef: 'Genesis 1:1',
                exampleDesc: '"In the beginning God created (בָּרָא, Qal Perfect 3ms) the heavens and the earth."',
                searchCmd: 'Qal',
                uggUrl: '',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/stem_qal.html',
                extraUrl: 'https://dailydoseofhebrew.com/learn/learn-11/',
                extraLabel: 'Daily Dose Qal'
            },
            {
                tag: 'Piel',
                lang: 'hebrew',
                title: 'Piel Stem (Intensive, Factitive or Repeated Action)',
                simple: 'Intensifies a Hebrew verb root—showing thoroughness, repeated energy, or bringing about a state.',
                deep: 'Marked by doubling the middle root letter (dagesh forte), the Piel stem either (1) turns a stative Qal root into an active "factitive" verb (e.g., Qal קָדַשׁ "be holy" -> Piel קִדֵּשׁ "make/declare holy, sanctify"), or (2) expresses intensive, eager, or repeated action (e.g., מְרַחֶפֶת in Gen 1:2, "was hovering/fluttering" over the waters).',
                question: 'Ask: How does the Piel stem intensify this root or show someone actively bringing a state into reality?',
                exampleRef: 'Genesis 1:2',
                exampleDesc: '"And the Spirit of God was hovering (מְרַחֶפֶת, Piel Participle fs) over the face of the waters."',
                searchCmd: 'Piel',
                uggUrl: '',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/stem_piel.html',
                extraUrl: 'https://dailydoseofhebrew.com/learn/learn-28/',
                extraLabel: 'Daily Dose Piel'
            },
            {
                tag: 'Hiphil',
                lang: 'hebrew',
                title: 'Hiphil Stem (Causative Hebrew Verb Stem)',
                simple: 'Expresses CAUSATION—"to cause someone/something to do or become X" (e.g., "cause to divide", "cause to shine").',
                deep: 'Recognizable by its הִ (hi-) prefix and י (yod) vowel, the Hiphil is one of the richest theological stems in the Old Testament: Qal בּוֹא ("come") becomes Hiphil הֵבִיא ("bring"); Qal יָשַׁע ("be delivered") becomes Hiphil הוֹשִׁיעַ ("save / bring salvation"); Qal זָכַר ("remember") becomes Hiphil הִזְכִּיר ("cause to remember / proclaim").',
                question: 'Ask: Who is causing this action or state to happen to someone else?',
                exampleRef: 'Genesis 1:4',
                exampleDesc: '"And God caused a separation / divided (וַיַּבְדֵּל, Hiphil Imperfect) between the light and the darkness."',
                searchCmd: 'Hiphil',
                uggUrl: '',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/stem_hiphil.html',
                extraUrl: 'https://dailydoseofhebrew.com/learn/learn-35/',
                extraLabel: 'Daily Dose Hiphil'
            },
            {
                tag: 'Niphal',
                lang: 'hebrew',
                title: 'Niphal Stem (Passive, Reflexive or Tolerative Hebrew Stem)',
                simple: 'The passive or reflexive counterpart of the Qal stem ("be done", "show oneself", "be seen").',
                deep: 'Marked by a נִ (ni-) prefix, Niphal functions as (1) Simple Passive ("was created", "be blessed"), (2) Reflexive ("hid himself"), or (3) Tolerative ("let oneself be found/entreated", as when God lets Himself be found by those who seek Him).',
                question: 'Ask: Is the subject being acted upon (Passive) or acting upon/revealing itself (Reflexive)?',
                exampleRef: 'Genesis 1:9',
                exampleDesc: '"Let the waters be gathered (יִקָּווּ, Niphal Imperfect) and let the dry land appear (תֵּרָאֶה, Niphal)."',
                searchCmd: 'Niphal',
                uggUrl: '',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/stem_niphal.html',
                extraUrl: 'https://dailydoseofhebrew.com/learn/learn-22/',
                extraLabel: 'Daily Dose Niphal'
            },
            {
                tag: 'Construct',
                lang: 'hebrew',
                title: 'Construct State (סְמִיכוּת — Hebrew Bound "Of" Chain)',
                simple: 'Binds a Hebrew noun directly to the next noun to mean "X of Y" (e.g., "Spirit of God", "face of the deep").',
                deep: 'Instead of using a separate word for "of", Biblical Hebrew places the first noun in the "Construct State" (often shortening its vowels or changing feminine -ah to -at) and binds it tightly to the following "Absolute" noun. The entire Construct Chain functions as a single unit, and if the final noun is definite (has "the" or is a proper name like God), the whole chain becomes definite ("THE Spirit of God" = רוּחַ אֱלֹהִים)!',
                question: 'Ask: What following noun is this Construct word bound to ("... of ___")?',
                exampleRef: 'Genesis 1:2',
                exampleDesc: '"over the face of (פְּנֵי, Construct Plural) the waters... Spirit of (רוּחַ, Construct) God."',
                searchCmd: 'Construct',
                uggUrl: '',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/state_construct.html',
                extraUrl: 'https://freehebrew.online/resources/',
                extraLabel: 'Aleph with Beth Guides'
            },
            {
                tag: 'Absolute',
                lang: 'hebrew',
                title: 'Absolute State (Independent Hebrew Noun / Participle)',
                simple: 'The normal, unbound dictionary state of a Hebrew noun (or final anchor noun at the end of a Construct "of" chain).',
                deep: 'An Absolute noun stands on its own grammatically or serves as the anchor (genitive) noun that completes a preceding Construct chain. When an Infinitive Absolute appears alongside a finite verb of the same root, it adds emphatic certainty ("surely / indeed").',
                question: 'Ask: Does this Absolute noun stand alone, or does it complete a preceding Construct ("of") chain?',
                exampleRef: 'Genesis 1:1',
                exampleDesc: '"In the beginning God (אֱלֹהִים, Noun Masculine Plural Absolute) created..."',
                searchCmd: 'Absolute',
                uggUrl: '',
                uhgUrl: 'https://uhg.readthedocs.io/en/latest/state_absolute.html',
                extraUrl: '',
                extraLabel: ''
            }
        ];

        // =========================================================================
        // VISUAL ANALYTICS & COMPARATIVE FINDINGS STUDIO ENGINE
        // (Soft-Muted Editorial Palette — Colorful, Harmonious, Never Blinding!)
        // =========================================================================
        const editorialChartPalette = [
            { hex: '#5b6abf', lightBg: 'rgba(91, 106, 191, 0.14)', border: '#4a58a8', name: 'Slate Indigo' },
            { hex: '#d97757', lightBg: 'rgba(217, 119, 87, 0.14)', border: '#c26142', name: 'Warm Terracotta' },
            { hex: '#3d9982', lightBg: 'rgba(61, 153, 130, 0.14)', border: '#2e7d69', name: 'Sage Teal' },
            { hex: '#d49b3b', lightBg: 'rgba(212, 155, 59, 0.14)', border: '#b88228', name: 'Muted Gold' },
            { hex: '#8b6bb1', lightBg: 'rgba(139, 107, 177, 0.14)', border: '#735399', name: 'Dusty Plum' },
            { hex: '#4a90a4', lightBg: 'rgba(74, 144, 164, 0.14)', border: '#387688', name: 'Ocean Slate' },
            { hex: '#c26d85', lightBg: 'rgba(194, 109, 133, 0.14)', border: '#a8556c', name: 'Rose Clay' },
            { hex: '#6b9e58', lightBg: 'rgba(107, 158, 88, 0.14)', border: '#548243', name: 'Olive Moss' }
        ];

        const biblicalScopeGroups = {
            'james': { label: 'James (Ch. 1–5)', books: [59] },
            'paul': { label: "Paul's Epistles (Rom–Phlm, 13 Books)", books: [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57] },
            'paul_major': { label: 'Paul & James (Rom, Gal, Eph, Phil, Col, Jas)', books: [45, 48, 49, 50, 51, 59] },
            'ephesians': { label: 'Ephesians (Ch. 1–6)', books: [49] },
            'romans_james': { label: 'Romans & James', books: [45, 59] },
            'general_epistles': { label: 'General Epistles (Heb–Jude, 8 Books)', books: [58, 59, 60, 61, 62, 63, 64, 65] },
            'gospels_acts': { label: 'Gospels & Acts (Matt–Acts)', books: [40, 41, 42, 43, 44] },
            'johannine': { label: 'Johannine Writings (John, 1–3 Jn, Rev)', books: [43, 62, 63, 64, 66] },
            'torah': { label: 'Pentateuch / Torah (Gen–Deut)', books: [1, 2, 3, 4, 5] },
            'gen_isa': { label: 'Genesis & Isaiah', books: [1, 23] },
            'nt': { label: 'New Testament (All 27 Books: Matt–Rev)', books: Array.from({ length: 27 }, (_, i) => 40 + i) },
            'ot': { label: 'Old Testament (All 39 Books: Gen–Mal)', books: Array.from({ length: 39 }, (_, i) => 1 + i) },
            'both': { label: 'Entire Bible (All 66 Books: Gen–Rev)', books: Array.from({ length: 66 }, (_, i) => 1 + i) },
            'current_book': { label: 'Current Workspace Book', books: [] }
        };

        let activeAnalyticsChartMode = 'bar';
        let analyticsSeriesConfigs = [
            { id: 's1', label: 'Imperative (New Testament)', query: 'Imperative', scopeKey: 'nt' }
        ];
        let computedAnalyticsSeriesResults = [];
        let activeDrilldownBucketKey = null;

        function getScopeBookNumbers(scopeKey) {
            if (!scopeKey) return Array.from({ length: 27 }, (_, i) => 40 + i);
            if (biblicalScopeGroups[scopeKey] && biblicalScopeGroups[scopeKey].books.length > 0) {
                return biblicalScopeGroups[scopeKey].books;
            }
            if (scopeKey === 'current_book') {
                const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
                const curB = anchorBlk ? parseInt(anchorBlk.dataset.bookNum || '40', 10) : 40;
                return [curB];
            }
            if (scopeKey.startsWith('book_')) {
                const bNum = parseInt(scopeKey.replace('book_', ''), 10);
                if (bNum >= 1 && bNum <= 66) return [bNum];
            }
            return Array.from({ length: 27 }, (_, i) => 40 + i);
        }

        function getShortScopeName(scopeKey) {
            if (!scopeKey) return 'NT';
            if (scopeKey === 'nt') return 'Entire NT';
            if (scopeKey === 'ot') return 'Entire OT';
            if (scopeKey === 'both') return 'All 66 Books';
            if (scopeKey === 'paul') return "Paul's Writings";
            if (scopeKey === 'general_epistles') return 'General Epistles';
            if (scopeKey === 'gospels_acts') return 'Gospels & Acts';
            if (scopeKey === 'johannine') return 'Johannine';
            if (scopeKey === 'torah') return 'Pentateuch';
            if (scopeKey.startsWith('book_')) {
                const bNum = parseInt(scopeKey.slice(5), 10);
                return bibleBooksList[bNum - 1] ? bibleBooksList[bNum - 1].name : scopeKey;
            }
            if (biblicalScopeGroups[scopeKey]) {
                return biblicalScopeGroups[scopeKey].label.split('(')[0].replace(/^(Book:|Corpus:|Comparison:|Scope:)\s*/i, '').trim();
            }
            return scopeKey;
        }

        function buildScopeOptionsHtml(selectedKey) {
            const groupEntries = [
                ['nt', 'Scope: Entire New Testament (All 27 Books)'],
                ['ot', 'Scope: Entire Old Testament (All 39 Books)'],
                ['both', 'Scope: Entire Bible (All 66 Books: OT & NT)'],
                ['current_book', 'Scope: Current Workspace Book'],
                ['paul', "Corpus: Paul's Epistles (Rom–Phlm, 13 Books)"],
                ['general_epistles', 'Corpus: General Epistles (Hebrews–Jude, 8 Books)'],
                ['gospels_acts', 'Corpus: Gospels & Acts (Matt–Acts, 5 Books)'],
                ['johannine', 'Corpus: Johannine Writings (John, 1–3 Jn, Rev)'],
                ['torah', 'Corpus: Pentateuch / Torah (Gen–Deut, 5 Books)'],
                ['paul_major', 'Group: James + Key Pauline Letters (Rom, Gal, Eph, Phil, Col, Jas)'],
                ['romans_james', 'Group: Romans & James'],
                ['gen_isa', 'Group: Genesis & Isaiah (OT)']
            ];

            let html = groupEntries.map(([k, lbl]) =>
                `<option value="${k}" ${selectedKey === k ? 'selected' : ''}>${escapeHtmlText(lbl)}</option>`
            ).join('');

            html += `<optgroup label="Individual Bible Books (All 66 Books)">`;
            bibleBooksList.forEach(b => {
                const bk = `book_${b.num}`;
                html += `<option value="${bk}" ${selectedKey === bk ? 'selected' : ''}>Book: ${escapeHtmlText(b.name)}</option>`;
            });
            html += `</optgroup>`;
            return html;
        }

        // Parse a series query string into individual nuance slots so the dropdown menus always reflect the active query!
        function decomposeSeriesQueryIntoNuanceSlots(rawQuery) {
            const slots = {
                pos: '',
                tense: '',
                mood: '',
                voice: '',
                caseState: '',
                gender: '',
                number: '',
                person: '',
                wordText: ''
            };
            const q = String(rawQuery || '').trim();
            if (!q) return slots;

            if (isPureGrammarCommandQuery(q)) {
                const tags = [];
                normalizeGrammarCommandTokens(q).forEach(tok => {
                    if (strictMorphKeywordMap[tok]) tags.push(strictMorphKeywordMap[tok]);
                });
                const pick = (opts) => opts.find(o => tags.includes(o)) || '';
                slots.pos = pick(['Verb', 'Noun', 'Adjective', 'Pronoun', 'Preposition', 'Conjunction', 'Adverb', 'Particle', 'Article']);
                slots.tense = pick(['Present', 'Aorist', 'Perfect', 'Imperfect', 'Future', 'Pluperfect']);
                slots.mood = pick(['Indicative', 'Imperative', 'Subjunctive', 'Optative', 'Infinitive', 'Participle', 'Jussive', 'Cohortative']);
                slots.voice = pick(['Active', 'Middle', 'Passive', 'Qal', 'Niphal', 'Piel', 'Pual', 'Hiphil', 'Hophal', 'Hithpael', 'Polel', 'Poal']);
                slots.caseState = pick(['Nominative', 'Genitive', 'Dative', 'Accusative', 'Vocative', 'Construct', 'Absolute']);
                slots.gender = pick(['Masculine', 'Feminine', 'Neuter']);
                slots.number = pick(['Singular', 'Plural', 'Dual']);
                slots.person = pick(['1st Person', '2nd Person', '3rd Person']);
            } else {
                slots.wordText = q;
            }
            return slots;
        }

        function buildDropdownHtml(optionsList, currentVal, onChangeJs) {
            return `<select onchange="${onChangeJs}" class="glass-control px-2 py-1 text-[11px] font-semibold ${currentVal ? 'text-indigo-700 dark:text-indigo-300 border-indigo-400 font-bold' : 'text-gray-700 dark:text-gray-300'} outline-none cursor-pointer">` +
                optionsList.map(([val, label]) => `<option value="${escapeHtmlText(val)}" ${currentVal === val ? 'selected' : ''}>${escapeHtmlText(label)}</option>`).join('') +
                `</select>`;
        }

        function renderAnalyticsSeriesBuilderRows() {
            const container = document.getElementById('analyticsSeriesBuilderRows');
            if (!container) return;

            const posOptions = [
                ['', 'Part of Speech: Any'],
                ['Verb', 'POS: Verb'],
                ['Noun', 'POS: Noun'],
                ['Adjective', 'POS: Adjective'],
                ['Pronoun', 'POS: Pronoun'],
                ['Preposition', 'POS: Preposition'],
                ['Conjunction', 'POS: Conjunction'],
                ['Adverb', 'POS: Adverb'],
                ['Particle', 'POS: Particle / Article']
            ];
            const tenseOptions = [
                ['', 'Tense / Aspect: Any'],
                ['Present', 'Tense: Present'],
                ['Aorist', 'Tense: Aorist'],
                ['Perfect', 'Tense: Perfect'],
                ['Imperfect', 'Tense: Imperfect'],
                ['Future', 'Tense: Future']
            ];
            const moodOptions = [
                ['', 'Mood / Form: Any'],
                ['Indicative', 'Mood: Indicative'],
                ['Imperative', 'Mood: Imperative'],
                ['Subjunctive', 'Mood: Subjunctive'],
                ['Optative', 'Mood: Optative'],
                ['Infinitive', 'Form: Infinitive'],
                ['Participle', 'Form: Participle'],
                ['Cohortative', 'Hebrew: Cohortative'],
                ['Jussive', 'Hebrew: Jussive']
            ];
            const voiceOptions = [
                ['', 'Voice / Stem: Any'],
                ['Active', 'Voice: Active'],
                ['Middle', 'Voice: Middle'],
                ['Passive', 'Voice: Passive'],
                ['Qal', 'Stem: Qal (Simple)'],
                ['Niphal', 'Stem: Niphal (Passive/Refl)'],
                ['Piel', 'Stem: Piel (Intensive)'],
                ['Pual', 'Stem: Pual (Intensive Pass)'],
                ['Hiphil', 'Stem: Hiphil (Causative)'],
                ['Hophal', 'Stem: Hophal (Causative Pass)'],
                ['Hithpael', 'Stem: Hithpael (Reflexive)']
            ];
            const caseOptions = [
                ['', 'Case / State: Any'],
                ['Nominative', 'Case: Nominative'],
                ['Genitive', 'Case: Genitive'],
                ['Dative', 'Case: Dative'],
                ['Accusative', 'Case: Accusative'],
                ['Vocative', 'Case: Vocative'],
                ['Construct', 'State: Construct (Hebrew)'],
                ['Absolute', 'State: Absolute (Hebrew)']
            ];
            const genderOptions = [
                ['', 'Gender: Any'],
                ['Masculine', 'Gender: Masculine'],
                ['Feminine', 'Gender: Feminine'],
                ['Neuter', 'Gender: Neuter']
            ];
            const numberOptions = [
                ['', 'Number: Any'],
                ['Singular', 'Number: Singular'],
                ['Plural', 'Number: Plural'],
                ['Dual', 'Number: Dual']
            ];
            const personOptions = [
                ['', 'Person: Any'],
                ['1st Person', 'Person: 1st Person'],
                ['2nd Person', 'Person: 2nd Person'],
                ['3rd Person', 'Person: 3rd Person']
            ];

            container.innerHTML = analyticsSeriesConfigs.map((sc, idx) => {
                const col = editorialChartPalette[idx % editorialChartPalette.length];
                const slots = decomposeSeriesQueryIntoNuanceSlots(sc.query);

                return `
                    <div class="p-3 rounded-xl bg-gray-50/95 dark:bg-zinc-900/90 border-2 space-y-2" style="border-color: ${col.hex};">
                        <!-- Top Row of Series Card: Badge + Scope Dropdown + Custom Word/Query Box + Remove Button -->
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center flex-wrap gap-2 flex-1">
                                <span class="px-2 py-0.5 rounded-md text-white font-bold text-[11px] flex items-center space-x-1 shrink-0" style="background-color: ${col.hex};">
                                    <span>Series ${String.fromCharCode(65 + idx)}</span>
                                </span>
                                <select onchange="updateAnalyticsSeriesScope(${idx}, this.value)" class="glass-control px-2.5 py-1 text-[11px] font-bold text-gray-800 dark:text-gray-100 outline-none cursor-pointer">
                                    ${buildScopeOptionsHtml(sc.scopeKey)}
                                </select>
                                <div class="flex items-center gap-1.5 flex-1 min-w-[200px]">
                                    <span class="text-[10px] font-bold uppercase tracking-wider text-gray-400 shrink-0">Active Filter / Word:</span>
                                    <input type="text" value="${escapeHtmlText(sc.query)}" onchange="updateAnalyticsSeriesRawQuery(${idx}, this.value)" onkeydown="if(event.key==='Enter') updateAnalyticsSeriesRawQuery(${idx}, this.value);" placeholder="Pick from dropdown menus below OR type any word/schema (e.g. faith*, god 3-lov*, λόγος)..." class="select-text flex-1 px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 text-[11px] font-mono font-bold text-indigo-700 dark:text-indigo-300 outline-none">
                                </div>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <button type="button" onclick="clearAnalyticsSeriesNuanceSlots(${idx})" class="px-2 py-0.5 rounded text-[10px] font-semibold text-gray-500 hover:text-indigo-600 cursor-pointer" title="Reset dropdowns on this series">Clear Slots</button>
                                ${analyticsSeriesConfigs.length > 1 ? `
                                    <button type="button" onclick="removeAnalyticsComparisonSeries(${idx})" class="text-gray-400 hover:text-red-500 px-1.5 py-0.5 text-xs font-bold cursor-pointer" title="Remove Series">
                                        <i class="fa-solid fa-trash-can"></i>
                                    </button>
                                ` : ''}
                            </div>
                        </div>

                        <!-- Bottom Row of Series Card: 8 Nuance Dropdown Menus (POS, Tense, Mood, Voice/Stem, Case/State, Gender, Number, Person) -->
                        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
                            ${buildDropdownHtml(posOptions, slots.pos, `updateAnalyticsSeriesNuanceSlot(${idx}, 'pos', this.value)`)}
                            ${buildDropdownHtml(tenseOptions, slots.tense, `updateAnalyticsSeriesNuanceSlot(${idx}, 'tense', this.value)`)}
                            ${buildDropdownHtml(moodOptions, slots.mood, `updateAnalyticsSeriesNuanceSlot(${idx}, 'mood', this.value)`)}
                            ${buildDropdownHtml(voiceOptions, slots.voice, `updateAnalyticsSeriesNuanceSlot(${idx}, 'voice', this.value)`)}
                            ${buildDropdownHtml(caseOptions, slots.caseState, `updateAnalyticsSeriesNuanceSlot(${idx}, 'caseState', this.value)`)}
                            ${buildDropdownHtml(genderOptions, slots.gender, `updateAnalyticsSeriesNuanceSlot(${idx}, 'gender', this.value)`)}
                            ${buildDropdownHtml(numberOptions, slots.number, `updateAnalyticsSeriesNuanceSlot(${idx}, 'number', this.value)`)}
                            ${buildDropdownHtml(personOptions, slots.person, `updateAnalyticsSeriesNuanceSlot(${idx}, 'person', this.value)`)}
                        </div>
                    </div>
                `;
            }).join('');
        }

        function refreshSeriesLabelFromQueryAndScope(seriesObj) {
            const shortScope = getShortScopeName(seriesObj.scopeKey);
            const q = (seriesObj.query || 'All').trim();
            seriesObj.label = `${q} (${shortScope})`;
        }

        function updateAnalyticsSeriesNuanceSlot(idx, slotName, newVal) {
            const sc = analyticsSeriesConfigs[idx];
            if (!sc) return;
            const slots = decomposeSeriesQueryIntoNuanceSlots(sc.query);
            slots[slotName] = newVal;

            const assembled = [
                slots.pos,
                slots.tense,
                slots.mood,
                slots.voice,
                slots.caseState,
                slots.gender,
                slots.number,
                slots.person
            ].filter(Boolean);

            sc.query = assembled.length > 0 ? assembled.join(', ') : (slots.wordText || 'Verb');
            refreshSeriesLabelFromQueryAndScope(sc);
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function clearAnalyticsSeriesNuanceSlots(idx) {
            const sc = analyticsSeriesConfigs[idx];
            if (!sc) return;
            sc.query = 'Verb';
            refreshSeriesLabelFromQueryAndScope(sc);
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function updateAnalyticsSeriesRawQuery(idx, rawVal) {
            const sc = analyticsSeriesConfigs[idx];
            if (!sc) return;
            sc.query = String(rawVal || '').trim() || 'Verb';
            refreshSeriesLabelFromQueryAndScope(sc);
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function updateAnalyticsSeriesScope(idx, scopeVal) {
            const sc = analyticsSeriesConfigs[idx];
            if (!sc) return;
            sc.scopeKey = scopeVal;
            refreshSeriesLabelFromQueryAndScope(sc);
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function addAnalyticsComparisonSeries() {
            if (analyticsSeriesConfigs.length >= 7) return;
            const baseScope = analyticsSeriesConfigs[0] ? analyticsSeriesConfigs[0].scopeKey : 'nt';
            const sampleDefaults = ['Indicative', 'Participle', 'Subjunctive', 'Infinitive', 'Present', 'Aorist', 'Perfect'];
            const usedQueries = new Set(analyticsSeriesConfigs.map(s => s.query));
            const nextQ = sampleDefaults.find(d => !usedQueries.has(d)) || 'Indicative';
            const newSeries = {
                id: 's' + Date.now(),
                label: '',
                query: nextQ,
                scopeKey: baseScope
            };
            refreshSeriesLabelFromQueryAndScope(newSeries);
            analyticsSeriesConfigs.push(newSeries);
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function resetAnalyticsToSingleSeries() {
            if (analyticsSeriesConfigs.length > 1) {
                analyticsSeriesConfigs = [analyticsSeriesConfigs[0]];
                updateNuanceMenuButtonSummary();
                renderAnalyticsSeriesBuilderRows();
                executeVisualAnalyticsComparison();
            }
        }

        function removeAnalyticsComparisonSeries(idx) {
            if (analyticsSeriesConfigs.length <= 1) return;
            analyticsSeriesConfigs.splice(idx, 1);
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        const nuancePickerCategories = [
            {
                title: 'Mood / Form',
                items: ['Indicative', 'Imperative', 'Subjunctive', 'Optative', 'Infinitive', 'Participle', 'Cohortative', 'Jussive']
            },
            {
                title: 'Tense / Aspect',
                items: ['Present', 'Aorist', 'Perfect', 'Imperfect', 'Future']
            },
            {
                title: 'Voice & Hebrew Stem',
                items: ['Active', 'Middle', 'Passive', 'Qal', 'Niphal', 'Piel', 'Pual', 'Hiphil', 'Hophal', 'Hithpael']
            },
            {
                title: 'Part of Speech',
                items: ['Verb', 'Noun', 'Adjective', 'Pronoun', 'Preposition', 'Conjunction', 'Adverb', 'Particle']
            },
            {
                title: 'Case & Hebrew State',
                items: ['Nominative', 'Genitive', 'Dative', 'Accusative', 'Vocative', 'Construct', 'Absolute']
            },
            {
                title: 'Gender',
                items: ['Masculine', 'Feminine', 'Neuter']
            },
            {
                title: 'Number',
                items: ['Singular', 'Plural', 'Dual']
            },
            {
                title: 'Person',
                items: ['1st Person', '2nd Person', '3rd Person']
            }
        ];

        function renderNuancePickerCheckboxes() {
            const grid = document.getElementById('analyticsNuanceCheckboxesGrid');
            const scopeSel = document.getElementById('nuanceMenuGlobalScopeSelect');
            if (!grid) return;

            const currentScope = analyticsSeriesConfigs[0] ? analyticsSeriesConfigs[0].scopeKey : 'nt';
            if (scopeSel) {
                scopeSel.innerHTML = buildScopeOptionsHtml(currentScope);
            }

            // Determine currently active single-tag queries across analyticsSeriesConfigs
            const activeQueriesSet = new Set(analyticsSeriesConfigs.map(s => s.query.trim()));
            const firstSeriesSlots = analyticsSeriesConfigs[0] ? decomposeSeriesQueryIntoNuanceSlots(analyticsSeriesConfigs[0].query) : {};
            const slotVals = new Set(Object.values(firstSeriesSlots).filter(Boolean));

            grid.innerHTML = nuancePickerCategories.map(cat => `
                <div class="p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800/80 border border-gray-200/80 dark:border-zinc-700 space-y-1.5">
                    <div class="font-bold text-[10px] uppercase tracking-wider text-indigo-600 dark:text-indigo-400 border-b border-gray-200 dark:border-zinc-700 pb-1">${escapeHtmlText(cat.title)}</div>
                    <div class="space-y-1">
                        ${cat.items.map(item => {
                            const isChecked = activeQueriesSet.has(item) || (analyticsSeriesConfigs.length === 1 && slotVals.has(item));
                            return `
                                <label class="flex items-center space-x-2 text-[11px] font-medium text-gray-800 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-300 cursor-pointer select-none">
                                    <input type="checkbox" class="nuance-picker-cb accent-indigo-600 rounded cursor-pointer" value="${escapeHtmlText(item)}" ${isChecked ? 'checked' : ''} onchange="onNuanceCheckboxChange()">
                                    <span>${escapeHtmlText(item)}</span>
                                </label>
                            `;
                        }).join('')}
                    </div>
                </div>
            `).join('');

            updateNuanceMenuButtonSummary();
        }

        function updateNuanceMenuButtonSummary() {
            const btnLabel = document.getElementById('analyticsNuanceMenuBtnLabel');
            if (!btnLabel) return;
            const count = analyticsSeriesConfigs.length;
            if (count === 1) {
                btnLabel.innerHTML = `Nuances: <strong>${escapeHtmlText(analyticsSeriesConfigs[0].query)}</strong> &#9662;`;
            } else {
                btnLabel.innerHTML = `Comparing <strong>${count} Nuances / Series</strong> &#9662;`;
            }
        }

        function toggleAnalyticsNuancePickerMenu(e) {
            if (e) e.stopPropagation();
            const pop = document.getElementById('analyticsNuancePickerPopover');
            if (!pop) return;
            if (pop.classList.contains('hidden')) {
                renderNuancePickerCheckboxes();
                pop.classList.remove('hidden');
            } else {
                pop.classList.add('hidden');
            }
        }

        function closeAnalyticsNuancePickerMenu() {
            const pop = document.getElementById('analyticsNuancePickerPopover');
            if (pop) pop.classList.add('hidden');
        }

        function getCheckedNuanceValues() {
            return Array.from(document.querySelectorAll('.nuance-picker-cb:checked')).map(cb => cb.value);
        }

        function onNuanceCheckboxChange() {
            const checked = getCheckedNuanceValues();
            if (checked.length === 0) return;

            const modeRadio = document.querySelector('input[name="nuanceCheckBehavior"]:checked');
            const mode = modeRadio ? modeRadio.value : 'compare_each';
            const scopeSel = document.getElementById('nuanceMenuGlobalScopeSelect');
            const baseScope = (scopeSel && scopeSel.value) ? scopeSel.value : (analyticsSeriesConfigs[0] ? analyticsSeriesConfigs[0].scopeKey : 'nt');

            if (mode === 'combine_exact') {
                // Combine all checked checkboxes into a single exact-form series (e.g. Verb, Present, Imperative)
                const combinedQ = checked.join(', ');
                const sObj = {
                    id: 'comb_' + Date.now(),
                    label: '',
                    query: combinedQ,
                    scopeKey: baseScope
                };
                refreshSeriesLabelFromQueryAndScope(sObj);
                analyticsSeriesConfigs = [sObj];
            } else {
                // Compare each checked item side-by-side as its own series!
                analyticsSeriesConfigs = checked.slice(0, 8).map((qTerm, idx) => {
                    const sObj = {
                        id: 'chk_' + idx + '_' + Date.now(),
                        label: '',
                        query: qTerm,
                        scopeKey: baseScope
                    };
                    refreshSeriesLabelFromQueryAndScope(sObj);
                    return sObj;
                });
            }

            updateNuanceMenuButtonSummary();
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function addCheckedNuancesAsNewCombinedSeries() {
            const checked = getCheckedNuanceValues();
            if (checked.length === 0) return;
            const scopeSel = document.getElementById('nuanceMenuGlobalScopeSelect');
            const baseScope = (scopeSel && scopeSel.value) ? scopeSel.value : (analyticsSeriesConfigs[0] ? analyticsSeriesConfigs[0].scopeKey : 'nt');
            const combinedQ = checked.join(', ');
            const sObj = {
                id: 'comb_' + Date.now(),
                label: '',
                query: combinedQ,
                scopeKey: baseScope
            };
            refreshSeriesLabelFromQueryAndScope(sObj);
            if (analyticsSeriesConfigs.length >= 8) analyticsSeriesConfigs.shift();
            analyticsSeriesConfigs.push(sObj);
            updateNuanceMenuButtonSummary();
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function clearAllNuancePickerCheckboxes() {
            document.querySelectorAll('.nuance-picker-cb').forEach(cb => { cb.checked = false; });
        }

        function applyGlobalScopeToAllAnalyticsSeries(newScopeKey) {
            if (!newScopeKey) return;
            analyticsSeriesConfigs.forEach(sc => {
                sc.scopeKey = newScopeKey;
                refreshSeriesLabelFromQueryAndScope(sc);
            });
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function openVisualAnalyticsStudioFromCurrentSearch(useCurrentSearch = true) {
            const modal = document.getElementById('visualAnalyticsModal');
            if (modal) modal.classList.remove('hidden');

            setTimeout(() => { if (typeof updateNuanceMenuButtonSummary === 'function') updateNuanceMenuButtonSummary(); }, 20);

            if (useCurrentSearch) {
                const rawQuery = (document.getElementById('grammarSearchInput') ? document.getElementById('grammarSearchInput').value : '').trim();
                const scopeSel = document.getElementById('grammarScopeSelect');
                const scopeVal = scopeSel ? scopeSel.value : 'nt';
                const bookChapRaw = document.getElementById('grammarBookChapFilterInput') ? document.getElementById('grammarBookChapFilterInput').value.trim() : '';
                const parsedBC = parseBookChapterFilterInput(bookChapRaw);

                const activeQ = rawQuery || ([...lastGrammarSearchRequiredTags].join(', ')) || 'Imperative';
                let targetScopeKey = 'nt';
                if (parsedBC && parsedBC.bookNum) {
                    targetScopeKey = `book_${parsedBC.bookNum}`;
                } else if (scopeVal === 'book' || scopeVal === 'chapter') {
                    const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
                    const curB = anchorBlk ? parseInt(anchorBlk.dataset.bookNum || '40', 10) : 40;
                    targetScopeKey = `book_${curB}`;
                } else if (scopeVal === 'nt' || scopeVal === 'ot' || scopeVal === 'both') {
                    targetScopeKey = scopeVal;
                }

                // Show JUST what the user searched by default (1 series) — they can add or compare any other nuance via the dropdowns or "+ Add Series to Compare"!
                const s1 = { id: 's1', label: '', query: activeQ, scopeKey: targetScopeKey };
                refreshSeriesLabelFromQueryAndScope(s1);
                analyticsSeriesConfigs = [s1];
            }

            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function pinCurrentSearchToAnalyticsComparison() {
            const rawQuery = (document.getElementById('grammarSearchInput') ? document.getElementById('grammarSearchInput').value : '').trim();
            const activeQ = rawQuery || ([...lastGrammarSearchRequiredTags].join(', ')) || 'Imperative';
            const scopeSel = document.getElementById('grammarScopeSelect');
            const scopeVal = scopeSel ? scopeSel.value : 'nt';
            const bookChapRaw = document.getElementById('grammarBookChapFilterInput') ? document.getElementById('grammarBookChapFilterInput').value.trim() : '';
            const parsedBC = parseBookChapterFilterInput(bookChapRaw);
            let targetScopeKey = 'nt';
            if (parsedBC && parsedBC.bookNum) {
                targetScopeKey = `book_${parsedBC.bookNum}`;
            } else if (scopeVal === 'book' || scopeVal === 'chapter') {
                const anchorBlk = findTopVisibleVerseBlock() || findViewportAnchorBlock();
                const curB = anchorBlk ? parseInt(anchorBlk.dataset.bookNum || '40', 10) : 40;
                targetScopeKey = `book_${curB}`;
            } else if (scopeVal === 'nt' || scopeVal === 'ot' || scopeVal === 'both') {
                targetScopeKey = scopeVal;
            }

            if (analyticsSeriesConfigs.length >= 7) {
                analyticsSeriesConfigs.shift();
            }
            const pinned = {
                id: 's' + Date.now(),
                label: '',
                query: activeQ,
                scopeKey: targetScopeKey
            };
            refreshSeriesLabelFromQueryAndScope(pinned);
            analyticsSeriesConfigs.push(pinned);

            const modal = document.getElementById('visualAnalyticsModal');
            if (modal) modal.classList.remove('hidden');
            renderAnalyticsSeriesBuilderRows();
            executeVisualAnalyticsComparison();
        }

        function closeVisualAnalyticsModal() {
            const modal = document.getElementById('visualAnalyticsModal');
            if (modal) modal.classList.add('hidden');
        }

        function setVisualAnalyticsChartMode(mode) {
            activeAnalyticsChartMode = mode || 'bar';
            ['bar', 'pie', 'line', 'heatmap', 'table'].forEach(m => {
                const btn = document.getElementById(`vizTabBtn_${m}`);
                if (!btn) return;
                if (m === activeAnalyticsChartMode) {
                    btn.className = 'px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] shadow-sm transition cursor-pointer flex items-center space-x-1';
                } else {
                    btn.className = 'px-2.5 py-1 rounded-lg text-gray-600 dark:text-gray-400 font-bold text-[11px] transition cursor-pointer flex items-center space-x-1';
                }
            });
            renderVisualAnalyticsOutput();
        }

        async function evaluateSingleAnalyticsSeries(seriesConfig) {
            const rawQ = String(seriesConfig.query || '').trim();
            const bookNums = getScopeBookNumbers(seriesConfig.scopeKey);
            const isGrammar = isPureGrammarCommandQuery(rawQ);
            const reqTags = [];
            let schemaAst = [];

            if (isGrammar) {
                normalizeGrammarCommandTokens(rawQ).forEach(tok => {
                    if (strictMorphKeywordMap[tok] && !reqTags.includes(strictMorphKeywordMap[tok])) {
                        reqTags.push(strictMorphKeywordMap[tok]);
                    }
                });
            } else {
                schemaAst = parseCustomSearchSchema(rawQ);
            }

            const hasOrigChars = /[\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff]/.test(rawQ) || /\b[GH]\d+\b/i.test(rawQ);
            const allEngCorpusVerses = await getFullCorpusVerses('emtv', true);
            const hits = [];
            const verseTotalsByBook = new Map();
            const verseTotalsByChap = new Map();

            // Count total verses per book & chapter in scope for normalized density calculations
            allEngCorpusVerses.forEach(ev => {
                if (!bookNums.includes(ev.bookNum)) return;
                verseTotalsByBook.set(ev.bookNum, (verseTotalsByBook.get(ev.bookNum) || 0) + 1);
                const ck = `${ev.bookNum}_${ev.chapter}`;
                verseTotalsByChap.set(ck, (verseTotalsByChap.get(ck) || 0) + 1);
            });

            if (!isGrammar && !hasOrigChars && schemaAst.length > 0) {
                // Fast English Schema evaluation across selected books
                const scopeVerses = allEngCorpusVerses.filter(ev => bookNums.includes(ev.bookNum));
                scopeVerses.forEach(ev => {
                    const engToks = tokenizeSchemaUnitText(ev.text);
                    const res = evaluateSchemaClausesOnTokens(schemaAst, engToks);
                    if (res.matched) {
                        const matchedWords = res.matchedIndices.map(i => engToks[i].raw.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')).filter(Boolean);
                        hits.push({
                            bookNum: ev.bookNum,
                            bookName: ev.bookName,
                            chapter: ev.chapter,
                            verse: ev.verse,
                            matchCount: Math.max(1, matchedWords.length),
                            sampleWords: matchedWords.slice(0, 3),
                            text: ev.text
                        });
                    }
                });
            } else {
                // Original Language Morphology or Greek/Hebrew Schema evaluation across selected books
                const otBookNums = bookNums.filter(b => b <= 39);
                const ntBookNums = bookNums.filter(b => b >= 40);
                const [otLoaded, ntLoaded] = await Promise.all([
                    Promise.all(otBookNums.map(b => fetchHebrewBookVerses(b))),
                    Promise.all(ntBookNums.map(b => fetchGreekNtBookVerses(b)))
                ]);
                const versesToScan = [];
                otLoaded.forEach(bv => { if (Array.isArray(bv)) bv.forEach(v => versesToScan.push({ ...v, isOt: true })); });
                ntLoaded.forEach(bv => { if (Array.isArray(bv)) bv.forEach(v => versesToScan.push({ ...v, isOt: false })); });

                for (let i = 0; i < versesToScan.length; i++) {
                    const v = versesToScan[i];
                    const vKey = `${v.bookNum}_${v.chapter}_${v.verse}`;
                    let rawToks = [];
                    if (v.isOt) {
                        rawToks = (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey))
                            ? scriptureDataCache.wlcVerseTokensMap.get(vKey)
                            : [];
                    } else {
                        rawToks = (scriptureDataCache.srgntVerseTokensMap && scriptureDataCache.srgntVerseTokensMap.has(vKey))
                            ? scriptureDataCache.srgntVerseTokensMap.get(vKey)
                            : [];
                    }
                    if (!rawToks || rawToks.length === 0) continue;

                    const matchedTokSurfaces = [];
                    rawToks.forEach(rt => {
                        const mInfo = analyzeTokenMorphology(rt, v.isOt);
                        if (isGrammar) {
                            for (const rtTag of reqTags) {
                                if (!mInfo.tags.includes(rtTag)) return;
                            }
                            matchedTokSurfaces.push(`${rt.surface} (${mInfo.resolved.lemma || rt.surface})`);
                        } else {
                            const tokObj = {
                                norm: normalizeSchemaToken(rt.surface),
                                normLemma: normalizeSchemaToken(mInfo.resolved.lemma || rt.surface),
                                strongs: mInfo.resolved.strongs || rt.strongs || '',
                                translit: mInfo.resolved.translit || ''
                            };
                            if (schemaAst.every(c => evaluateSingleClauseOnTokens(c, [tokObj]).matched)) {
                                matchedTokSurfaces.push(`${rt.surface}`);
                            }
                        }
                    });

                    if (matchedTokSurfaces.length > 0) {
                        hits.push({
                            bookNum: v.bookNum,
                            bookName: v.bookName,
                            chapter: v.chapter,
                            verse: v.verse,
                            matchCount: matchedTokSurfaces.length,
                            sampleWords: matchedTokSurfaces.slice(0, 3),
                            text: v.text
                        });
                    }
                }
            }

            return {
                config: seriesConfig,
                bookNums,
                hits,
                verseTotalsByBook,
                verseTotalsByChap
            };
        }

        async function executeVisualAnalyticsComparison() {
            const canvas = document.getElementById('visualAnalyticsMainCanvas');
            if (!canvas) return;

            canvas.innerHTML = `<div class="p-10 text-center text-xs text-gray-500 dark:text-gray-400"><i class="fa-solid fa-spinner fa-spin mr-2 text-indigo-500"></i>Computing comparative findings &amp; building visual charts...</div>`;
            ensureLexiconLookupMaps();

            computedAnalyticsSeriesResults = [];
            for (let i = 0; i < analyticsSeriesConfigs.length; i++) {
                const sc = analyticsSeriesConfigs[i];
                const colObj = editorialChartPalette[i % editorialChartPalette.length];
                const res = await evaluateSingleAnalyticsSeries(sc);
                computedAnalyticsSeriesResults.push({
                    ...res,
                    colorObj: colObj,
                    seriesIdx: i
                });
            }

            activeDrilldownBucketKey = null;
            renderVisualAnalyticsOutput();
        }

        function computeUnifiedAnalyticsBuckets() {
            const groupModeSel = document.getElementById('analyticsAxisGroupingSelect');
            const rawGroupMode = groupModeSel ? groupModeSel.value : 'auto';
            const metricModeSel = document.getElementById('analyticsMetricModeSelect');
            const metricMode = metricModeSel ? metricModeSel.value : 'count';

            // Collect union of all books across all active series
            const unionBooksSet = new Set();
            computedAnalyticsSeriesResults.forEach(sr => {
                sr.bookNums.forEach(b => unionBooksSet.add(b));
            });
            const unionBooks = Array.from(unionBooksSet).sort((a, b) => a - b);

            const groupByChapter = (rawGroupMode === 'chapter') || (rawGroupMode === 'auto' && unionBooks.length <= 2);

            const bucketsMap = new Map();
            const allEngVerses = (scriptureDataCache.fullVerses && scriptureDataCache.fullVerses.emtv) ? scriptureDataCache.fullVerses.emtv : [];

            if (groupByChapter) {
                allEngVerses.forEach(ev => {
                    if (!unionBooksSet.has(ev.bookNum)) return;
                    const bKey = `${ev.bookNum}_${ev.chapter}`;
                    if (!bucketsMap.has(bKey)) {
                        const shortB = bookShortAbbrevMap[ev.bookNum] || ev.bookName;
                        bucketsMap.set(bKey, {
                            key: bKey,
                            label: unionBooks.length === 1 ? `${ev.bookName} ${ev.chapter}` : `${shortB} ${ev.chapter}`,
                            shortLabel: unionBooks.length === 1 ? `Ch. ${ev.chapter}` : `${shortB} ${ev.chapter}`,
                            bookNum: ev.bookNum,
                            chapter: ev.chapter,
                            totalVerses: 0,
                            seriesValues: computedAnalyticsSeriesResults.map(() => ({ rawCount: 0, verseCount: 0, density: 0, hits: [] }))
                        });
                    }
                    bucketsMap.get(bKey).totalVerses++;
                });
            } else {
                unionBooks.forEach(bNum => {
                    const bObj = bibleBooksList[bNum - 1] || { name: 'Book ' + bNum, num: bNum };
                    const bKey = `book_${bNum}`;
                    const vCount = allEngVerses.filter(ev => ev.bookNum === bNum).length || 100;
                    bucketsMap.set(bKey, {
                        key: bKey,
                        label: bObj.name,
                        shortLabel: bookShortAbbrevMap[bNum] || bObj.name,
                        bookNum: bNum,
                        chapter: null,
                        totalVerses: vCount,
                        seriesValues: computedAnalyticsSeriesResults.map(() => ({ rawCount: 0, verseCount: 0, density: 0, hits: [] }))
                    });
                });
            }

            computedAnalyticsSeriesResults.forEach((sr, sIdx) => {
                sr.hits.forEach(hit => {
                    const bKey = groupByChapter ? `${hit.bookNum}_${hit.chapter}` : `book_${hit.bookNum}`;
                    const bucket = bucketsMap.get(bKey);
                    if (!bucket) return;
                    const sv = bucket.seriesValues[sIdx];
                    sv.rawCount += hit.matchCount;
                    sv.verseCount += 1;
                    sv.hits.push(hit);
                });
            });

            const buckets = Array.from(bucketsMap.values());
            buckets.forEach(b => {
                b.seriesValues.forEach(sv => {
                    sv.density = b.totalVerses > 0 ? Number(((sv.rawCount / b.totalVerses) * 100).toFixed(1)) : 0;
                    sv.displayVal = metricMode === 'density' ? sv.density : sv.rawCount;
                });
            });

            return { buckets, groupByChapter, metricMode };
        }

        function drillDownAnalyticsBucket(bucketKey) {
            activeDrilldownBucketKey = (activeDrilldownBucketKey === bucketKey) ? null : bucketKey;
            renderVisualAnalyticsOutput();
            const drillEl = document.getElementById('analyticsBucketDrilldownCard');
            if (drillEl) drillEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        let detachedAnalyticsBrowserWin = null;

        function renderVisualAnalyticsOutput() {
            const canvas = document.getElementById('visualAnalyticsMainCanvas');
            const drillContainer = document.getElementById('visualAnalyticsDrilldownContainer');
            if (!canvas || computedAnalyticsSeriesResults.length === 0) return;

            const { buckets, groupByChapter, metricMode } = computeUnifiedAnalyticsBuckets();
            const unitSuffix = metricMode === 'density' ? ' per 100 verses' : ' occurrences';

            // 1. Build Selected Visual Mode FIRST (Right at the Very Top of the Window!)
            let visualBodyHtml = '';
            if (activeAnalyticsChartMode === 'bar') {
                visualBodyHtml = buildEditorialBarChartHtml(buckets, metricMode, unitSuffix);
            } else if (activeAnalyticsChartMode === 'pie') {
                const seriesTotalsTmp = computedAnalyticsSeriesResults.map(sr => ({
                    label: sr.config.label,
                    totalOccurrences: sr.hits.reduce((acc, h) => acc + h.matchCount, 0),
                    colorObj: sr.colorObj
                }));
                visualBodyHtml = buildEditorialPieDonutHtml(buckets, seriesTotalsTmp, metricMode);
            } else if (activeAnalyticsChartMode === 'line') {
                visualBodyHtml = buildEditorialTrendLineSvgHtml(buckets, metricMode, unitSuffix);
            } else if (activeAnalyticsChartMode === 'heatmap') {
                visualBodyHtml = buildEditorialHeatmapGridHtml(buckets, metricMode);
            } else {
                visualBodyHtml = buildEditorialComparativeTableHtml(buckets, [], metricMode);
            }

            // 2. Build Compact KPI Summary Strip Below the Main Chart
            const seriesTotals = computedAnalyticsSeriesResults.map((sr, sIdx) => {
                const totalOccurrences = sr.hits.reduce((acc, h) => acc + h.matchCount, 0);
                const totalMatchedVerses = sr.hits.length;
                let scopeTotalVerses = 0;
                sr.bookNums.forEach(bNum => {
                    scopeTotalVerses += (sr.verseTotalsByBook.get(bNum) || 0);
                });
                const overallDensity = scopeTotalVerses > 0 ? ((totalOccurrences / scopeTotalVerses) * 100).toFixed(1) : '0.0';
                return {
                    label: sr.config.label,
                    query: sr.config.query,
                    colorObj: sr.colorObj,
                    totalOccurrences,
                    totalMatchedVerses,
                    scopeTotalVerses,
                    overallDensity
                };
            });

            const grandTotalOccurrences = seriesTotals.reduce((acc, st) => acc + st.totalOccurrences, 0);

            const kpiCardsHtml = `
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${Math.min(4, seriesTotals.length + 1)} gap-3">
                    ${seriesTotals.map((st, idx) => {
                        const pctShare = grandTotalOccurrences > 0 ? Math.round((st.totalOccurrences / grandTotalOccurrences) * 100) : 0;
                        return `
                            <div class="p-3 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border-l-4 shadow-sm space-y-0.5" style="border-left-color: ${st.colorObj.hex};">
                                <div class="flex items-center justify-between text-[11px]">
                                    <span class="font-bold text-gray-700 dark:text-gray-200 truncate">${escapeHtmlText(st.label)}</span>
                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" style="background: ${st.colorObj.lightBg}; color: ${st.colorObj.hex};">${pctShare}% share</span>
                                </div>
                                <div class="flex items-baseline space-x-2">
                                    <span class="text-xl font-extrabold text-gray-900 dark:text-white">${st.totalOccurrences.toLocaleString()}</span>
                                    <span class="text-[11px] text-gray-500 dark:text-gray-400">hits in <strong>${st.totalMatchedVerses.toLocaleString()}</strong> verses &bull; <strong>${st.overallDensity}</strong>/100v</span>
                                </div>
                            </div>
                        `;
                    }).join('')}
                    ${seriesTotals.length >= 2 ? `
                        <div class="p-3 rounded-2xl bg-gradient-to-br from-indigo-50/90 to-teal-50/90 dark:from-zinc-800 dark:to-zinc-800/90 border border-indigo-200/80 dark:border-zinc-700 shadow-sm flex flex-col justify-center">
                            <div class="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300"><i class="fa-solid fa-scale-balanced mr-1"></i>Comparative Ratio</div>
                            <div class="text-xs font-bold text-gray-900 dark:text-white leading-snug mt-0.5">
                                ${seriesTotals[0].totalOccurrences > 0 && seriesTotals[1].totalOccurrences > 0
                                    ? `<strong>${escapeHtmlText(seriesTotals[0].label)}</strong> vs. <strong>${escapeHtmlText(seriesTotals[1].label)}</strong>: <strong>1 : ${(seriesTotals[1].totalOccurrences / seriesTotals[0].totalOccurrences).toFixed(2)}</strong> (${Math.round((seriesTotals[0].totalOccurrences / (seriesTotals[0].totalOccurrences + seriesTotals[1].totalOccurrences)) * 100)}% vs. ${Math.round((seriesTotals[1].totalOccurrences / (seriesTotals[0].totalOccurrences + seriesTotals[1].totalOccurrences)) * 100)}%)`
                                    : `Comparing across ${buckets.length} ${groupByChapter ? 'chapters' : 'books'}.`}
                            </div>
                        </div>
                    ` : ''}
                </div>
            `;

            // Put the Visual Chart FIRST at the very top, and KPI cards right underneath!
            canvas.innerHTML = visualBodyHtml + kpiCardsHtml;

            // 3. Render Drill-down verses below the Series Builder card
            if (drillContainer) {
                const targetBucket = activeDrilldownBucketKey
                    ? buckets.find(b => b.key === activeDrilldownBucketKey)
                    : (buckets.find(b => b.seriesValues.some(sv => sv.rawCount > 0)) || null);
                drillContainer.innerHTML = targetBucket ? buildBucketDrilldownVersesHtml(targetBucket) : '';
            }

            if (detachedAnalyticsBrowserWin && !detachedAnalyticsBrowserWin.closed) {
                populateDetachedAnalyticsBrowserWindow();
            }
        }

        function buildEditorialBarChartHtml(buckets, metricMode, unitSuffix) {
            let maxVal = 1;
            buckets.forEach(b => {
                b.seriesValues.forEach(sv => {
                    if (sv.displayVal > maxVal) maxVal = sv.displayVal;
                });
            });

            const legendHtml = computedAnalyticsSeriesResults.map(sr => `
                <div class="flex items-center space-x-1.5 text-xs">
                    <span class="w-3.5 h-3.5 rounded-sm inline-block" style="background-color: ${sr.colorObj.hex};"></span>
                    <span class="font-bold text-gray-700 dark:text-gray-200">${escapeHtmlText(sr.config.label)}</span>
                </div>
            `).join('');

            const rowsHtml = buckets.map(b => {
                const isSelected = activeDrilldownBucketKey === b.key;
                const barsForBucket = b.seriesValues.map((sv, sIdx) => {
                    const col = computedAnalyticsSeriesResults[sIdx].colorObj;
                    const widthPct = sv.displayVal > 0 ? Math.max(3, Math.round((sv.displayVal / maxVal) * 100)) : 0;
                    const valText = metricMode === 'density' ? `${sv.displayVal} / 100v (${sv.rawCount})` : `${sv.rawCount}`;
                    return `
                        <div class="flex items-center gap-2">
                            <div class="flex-1 h-5 bg-gray-100 dark:bg-zinc-900 rounded-lg overflow-hidden relative">
                                <div class="h-full rounded-lg transition-all duration-300" style="width: ${widthPct}%; background: linear-gradient(90deg, ${col.hex}dd, ${col.hex});"></div>
                            </div>
                            <span class="w-28 text-right font-mono text-xs font-bold text-gray-800 dark:text-gray-100 shrink-0">${valText}</span>
                        </div>
                    `;
                }).join('');

                return `
                    <div onclick="drillDownAnalyticsBucket('${b.key}')" class="p-3 rounded-xl bg-white dark:bg-zinc-800/90 border ${isSelected ? 'border-indigo-500 ring-2 ring-indigo-400/40' : 'border-gray-200/80 dark:border-zinc-700'} hover:border-indigo-400 transition cursor-pointer grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <div class="sm:col-span-3 flex items-center justify-between sm:block">
                            <div class="font-bold text-xs text-gray-900 dark:text-white">${escapeHtmlText(b.label)}</div>
                            <div class="text-[10px] text-gray-400">${b.totalVerses} verses</div>
                        </div>
                        <div class="sm:col-span-9 space-y-1.5">
                            ${barsForBucket}
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-zinc-700">
                        <div>
                            <h4 class="font-bold text-sm text-gray-900 dark:text-white">Side-by-Side Comparative Bar Chart (${escapeHtmlText(unitSuffix.trim())})</h4>
                            <p class="text-[11px] text-gray-500 dark:text-gray-400">Placed right at the top for full-view scanning &bull; Click any bar row to inspect its matched verses</p>
                        </div>
                        <div class="flex items-center flex-wrap gap-3">${legendHtml}</div>
                    </div>
                    <div class="space-y-2">
                        ${rowsHtml}
                    </div>
                </div>
            `;
        }

        function buildSvgDonutHtml(slices, centerTitle, centerSub) {
            const total = slices.reduce((acc, s) => acc + s.value, 0);
            if (total <= 0) {
                return `<div class="p-6 text-center text-xs text-gray-400">No occurrences in this view.</div>`;
            }
            const radius = 68;
            const circumference = 2 * Math.PI * radius;
            let accumPct = 0;

            const circlesHtml = slices.map(s => {
                const pct = s.value / total;
                const dash = pct * circumference;
                const offset = -accumPct * circumference;
                accumPct += pct;
                return `<circle r="${radius}" cx="95" cy="95" fill="transparent" stroke="${s.color}" stroke-width="28" stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>`;
            }).join('');

            const legendItemsHtml = slices.map(s => {
                const pct = Math.round((s.value / total) * 100);
                return `
                    <div class="flex items-center justify-between gap-2 py-1 border-b border-gray-100 dark:border-zinc-700/60 text-xs">
                        <div class="flex items-center space-x-2 truncate">
                            <span class="w-3 h-3 rounded-full shrink-0" style="background-color: ${s.color};"></span>
                            <span class="font-semibold text-gray-800 dark:text-gray-200 truncate">${escapeHtmlText(s.label)}</span>
                        </div>
                        <span class="font-mono font-bold text-gray-700 dark:text-gray-300 shrink-0">${s.value.toLocaleString()} (${pct}%)</span>
                    </div>
                `;
            }).join('');

            return `
                <div class="flex flex-col sm:flex-row items-center gap-5">
                    <div class="relative w-[190px] h-[190px] shrink-0 flex items-center justify-center">
                        <svg width="190" height="190" viewBox="0 0 190 190" class="-rotate-90">
                            ${circlesHtml}
                        </svg>
                        <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                            <span class="text-xl font-extrabold text-gray-900 dark:text-white">${total.toLocaleString()}</span>
                            <span class="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">${escapeHtmlText(centerSub)}</span>
                        </div>
                    </div>
                    <div class="flex-1 w-full space-y-1 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                        <div class="text-xs font-bold text-gray-900 dark:text-white mb-1">${escapeHtmlText(centerTitle)}</div>
                        ${legendItemsHtml}
                    </div>
                </div>
            `;
        }

        function buildEditorialPieDonutHtml(buckets, seriesTotals, metricMode) {
            const seriesSlices = seriesTotals.map(st => ({
                label: st.label,
                value: st.totalOccurrences,
                color: st.colorObj.hex
            }));

            const bucketSlices = buckets
                .map((b, idx) => ({
                    label: b.label,
                    value: b.seriesValues.reduce((acc, sv) => acc + sv.rawCount, 0),
                    color: editorialChartPalette[idx % editorialChartPalette.length].hex
                }))
                .filter(s => s.value > 0)
                .sort((a, b) => b.value - a.value)
                .slice(0, 8);

            return `
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm">
                        ${buildSvgDonutHtml(seriesSlices, 'Proportional Share by Search Series', 'Total Hits')}
                    </div>
                    <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm">
                        ${buildSvgDonutHtml(bucketSlices, 'Distribution Across Top Books / Chapters', 'Combined Hits')}
                    </div>
                </div>
            `;
        }

        function buildEditorialTrendLineSvgHtml(buckets, metricMode, unitSuffix) {
            if (buckets.length === 0) return '';
            const width = 860;
            const height = 270;
            const padLeft = 48;
            const padRight = 28;
            const padTop = 24;
            const padBottom = 46;
            const plotW = width - padLeft - padRight;
            const plotH = height - padTop - padBottom;

            let maxVal = 1;
            buckets.forEach(b => {
                b.seriesValues.forEach(sv => {
                    if (sv.displayVal > maxVal) maxVal = sv.displayVal;
                });
            });

            const xForIdx = (i) => buckets.length === 1 ? (padLeft + plotW / 2) : (padLeft + (i / (buckets.length - 1)) * plotW);
            const yForVal = (v) => padTop + plotH - ((v / maxVal) * plotH);

            // Horizontal grid lines
            const gridLines = [0, 0.25, 0.5, 0.75, 1].map(frac => {
                const y = padTop + plotH * (1 - frac);
                const labelVal = metricMode === 'density' ? (maxVal * frac).toFixed(1) : Math.round(maxVal * frac);
                return `
                    <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="4 4" />
                    <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.6">${labelVal}</text>
                `;
            }).join('');

            // X-axis labels
            const step = Math.max(1, Math.ceil(buckets.length / 12));
            const xLabels = buckets.map((b, i) => {
                if (i % step !== 0 && i !== buckets.length - 1) return '';
                const x = xForIdx(i);
                return `<text x="${x}" y="${height - 14}" text-anchor="middle" font-size="10" font-weight="600" fill="currentColor" opacity="0.75">${escapeHtmlText(b.shortLabel)}</text>`;
            }).join('');

            // Polylines & dots for each series
            const seriesPaths = computedAnalyticsSeriesResults.map((sr, sIdx) => {
                const col = sr.colorObj.hex;
                const pts = buckets.map((b, i) => `${xForIdx(i).toFixed(1)},${yForVal(b.seriesValues[sIdx].displayVal).toFixed(1)}`);
                const areaPts = `${xForIdx(0).toFixed(1)},${padTop + plotH} ` + pts.join(' ') + ` ${xForIdx(buckets.length - 1).toFixed(1)},${padTop + plotH}`;
                const circles = buckets.map((b, i) => {
                    const cx = xForIdx(i).toFixed(1);
                    const cy = yForVal(b.seriesValues[sIdx].displayVal).toFixed(1);
                    const val = b.seriesValues[sIdx].displayVal;
                    return `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${col}" stroke="#ffffff" stroke-width="1.5" class="cursor-pointer" onclick="drillDownAnalyticsBucket('${b.key}')"><title>${escapeHtmlText(b.label)} — ${escapeHtmlText(sr.config.label)}: ${val}</title></circle>`;
                }).join('');

                return `
                    <polygon points="${areaPts}" fill="${col}" fill-opacity="0.12" />
                    <polyline fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" />
                    ${circles}
                `;
            }).join('');

            const legendHtml = computedAnalyticsSeriesResults.map(sr => `
                <div class="flex items-center space-x-1.5 text-xs">
                    <span class="w-3 h-3 rounded-full inline-block" style="background-color: ${sr.colorObj.hex};"></span>
                    <span class="font-bold text-gray-700 dark:text-gray-200">${escapeHtmlText(sr.config.label)}</span>
                </div>
            `).join('');

            return `
                <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm space-y-3 text-gray-800 dark:text-gray-100">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-zinc-700">
                        <div>
                            <h4 class="font-bold text-sm">Chapter / Book Progression Trend Wave (${escapeHtmlText(unitSuffix.trim())})</h4>
                            <p class="text-[11px] text-gray-500 dark:text-gray-400">Tracks how each grammatical form or word rises and falls across the flow of the text (click any point to inspect verses)</p>
                        </div>
                        <div class="flex items-center flex-wrap gap-3">${legendHtml}</div>
                    </div>
                    <div class="w-full overflow-x-auto">
                        <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto min-w-[540px]">
                            ${gridLines}
                            ${seriesPaths}
                            ${xLabels}
                        </svg>
                    </div>
                </div>
            `;
        }

        function buildEditorialHeatmapGridHtml(buckets, metricMode) {
            let maxVal = 1;
            buckets.forEach(b => {
                b.seriesValues.forEach(sv => {
                    if (sv.displayVal > maxVal) maxVal = sv.displayVal;
                });
            });

            const seriesRowsHtml = computedAnalyticsSeriesResults.map((sr, sIdx) => {
                const col = sr.colorObj.hex;
                const cellsHtml = buckets.map(b => {
                    const sv = b.seriesValues[sIdx];
                    const intensity = sv.displayVal > 0 ? Math.max(0.16, Math.min(0.92, sv.displayVal / maxVal)) : 0.05;
                    const bgStyle = sv.displayVal > 0
                        ? `background-color: ${col}; opacity: ${(0.25 + intensity * 0.75).toFixed(2)}; color: #ffffff;`
                        : `background-color: rgba(156, 163, 175, 0.12);`;
                    return `
                        <button type="button" onclick="drillDownAnalyticsBucket('${b.key}')" class="p-2.5 rounded-xl border border-gray-200/60 dark:border-zinc-700/60 flex flex-col items-center justify-center transition hover:scale-105 cursor-pointer" style="${bgStyle}" title="${escapeHtmlText(b.label)} — ${escapeHtmlText(sr.config.label)}: ${sv.rawCount} hits (${sv.density} per 100v)">
                            <span class="text-[10px] font-bold opacity-90">${escapeHtmlText(b.shortLabel)}</span>
                            <span class="font-mono text-sm font-extrabold mt-0.5">${sv.displayVal}</span>
                        </button>
                    `;
                }).join('');

                return `
                    <div class="space-y-2">
                        <div class="flex items-center space-x-2">
                            <span class="w-3 h-3 rounded-sm inline-block" style="background-color: ${col};"></span>
                            <span class="font-bold text-xs text-gray-900 dark:text-white">${escapeHtmlText(sr.config.label)}</span>
                        </div>
                        <div class="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
                            ${cellsHtml}
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm space-y-4">
                    <div>
                        <h4 class="font-bold text-sm text-gray-900 dark:text-white">Concentration Heatmap Grid</h4>
                        <p class="text-[11px] text-gray-500 dark:text-gray-400">Deeper editorial shading indicates higher concentration of matches (click any tile to view verses below)</p>
                    </div>
                    <div class="space-y-4">${seriesRowsHtml}</div>
                </div>
            `;
        }

        function buildEditorialComparativeTableHtml(buckets, seriesTotals, metricMode) {
            const headersHtml = computedAnalyticsSeriesResults.map(sr => `
                <th class="px-3 py-2 text-right font-bold" style="color: ${sr.colorObj.hex};">${escapeHtmlText(sr.config.label)} (Hits)</th>
                <th class="px-3 py-2 text-right font-semibold text-gray-500 dark:text-gray-400">Density / 100v</th>
            `).join('');

            const rowsHtml = buckets.map(b => {
                const rowSum = b.seriesValues.reduce((acc, sv) => acc + sv.rawCount, 0);
                const cols = b.seriesValues.map(sv => `
                    <td class="px-3 py-2 text-right font-mono font-bold text-gray-900 dark:text-white">${sv.rawCount}</td>
                    <td class="px-3 py-2 text-right font-mono text-gray-500 dark:text-gray-400">${sv.density}</td>
                `).join('');
                const ratioCell = (b.seriesValues.length >= 2 && rowSum > 0)
                    ? `${Math.round((b.seriesValues[0].rawCount / rowSum) * 100)}% / ${Math.round((b.seriesValues[1].rawCount / rowSum) * 100)}%`
                    : `${rowSum}`;

                return `
                    <tr onclick="drillDownAnalyticsBucket('${b.key}')" class="border-b border-gray-100 dark:border-zinc-700/70 hover:bg-indigo-50/50 dark:hover:bg-zinc-700/40 cursor-pointer transition">
                        <td class="px-3 py-2 font-bold text-gray-900 dark:text-white">${escapeHtmlText(b.label)}</td>
                        <td class="px-3 py-2 text-right font-mono text-gray-500">${b.totalVerses}</td>
                        ${cols}
                        <td class="px-3 py-2 text-right font-mono font-bold text-indigo-600 dark:text-indigo-300">${ratioCell}</td>
                    </tr>
                `;
            }).join('');

            return `
                <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm space-y-3 overflow-x-auto">
                    <div class="flex items-center justify-between">
                        <h4 class="font-bold text-sm text-gray-900 dark:text-white">Comparative Findings Data Table</h4>
                        <span class="text-[11px] text-gray-500">Click any row to inspect the matching verses below</span>
                    </div>
                    <table class="w-full text-xs text-left border-collapse">
                        <thead>
                            <tr class="border-b-2 border-gray-200 dark:border-zinc-700 text-[11px] uppercase tracking-wider">
                                <th class="px-3 py-2">Book / Chapter</th>
                                <th class="px-3 py-2 text-right">Total Verses</th>
                                ${headersHtml}
                                <th class="px-3 py-2 text-right">${computedAnalyticsSeriesResults.length >= 2 ? 'A / B Share' : 'Total'}</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rowsHtml}
                        </tbody>
                    </table>
                </div>
            `;
        }

        function buildBucketDrilldownVersesHtml(bucket) {
            const seriesCards = bucket.seriesValues.map((sv, sIdx) => {
                const sr = computedAnalyticsSeriesResults[sIdx];
                const col = sr.colorObj;
                const verseItems = sv.hits.slice(0, 18).map(h => `
                    <div class="p-2 rounded-lg bg-gray-50 dark:bg-zinc-900/90 border border-gray-200/70 dark:border-zinc-700 flex items-start justify-between gap-2 text-xs">
                        <div class="space-y-0.5">
                            <div>
                                <span class="font-mono font-bold text-indigo-600 dark:text-indigo-400">${escapeHtmlText(h.bookName)} ${h.chapter}:${h.verse}</span>
                                <span class="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold" style="background: ${col.lightBg}; color: ${col.hex};">${escapeHtmlText(h.sampleWords.join(', '))}</span>
                            </div>
                            <div class="font-serif text-gray-700 dark:text-gray-300 line-clamp-2">${escapeHtmlText(h.text)}</div>
                        </div>
                        <button type="button" onclick="closeVisualAnalyticsModal(); scrollToPassageInDocument({bookNum:${h.bookNum},chapter:${h.chapter},startVerse:${h.verse},endVerse:${h.verse}}, true);" class="px-2 py-1 rounded bg-indigo-50 dark:bg-zinc-800 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-[10px] font-bold shrink-0 cursor-pointer">
                            Go &rarr;
                        </button>
                    </div>
                `).join('');

                return `
                    <div class="space-y-2">
                        <div class="flex items-center justify-between pb-1 border-b-2" style="border-color: ${col.hex};">
                            <span class="font-bold text-xs" style="color: ${col.hex};">${escapeHtmlText(sr.config.label)} in ${escapeHtmlText(bucket.label)}</span>
                            <span class="font-mono text-xs font-bold text-gray-700 dark:text-gray-300">${sv.rawCount} hits (${sv.verseCount} verses)</span>
                        </div>
                        <div class="space-y-1.5 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                            ${verseItems || '<div class="text-xs text-gray-400 italic py-2">0 hits in this section.</div>'}
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <div id="analyticsBucketDrilldownCard" class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border-2 border-indigo-200 dark:border-zinc-700 shadow-sm space-y-3">
                    <div class="flex items-center justify-between">
                        <h4 class="font-bold text-xs uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                            <i class="fa-solid fa-magnifying-glass-chart mr-1.5"></i>Verse Breakdown for ${escapeHtmlText(bucket.label)}
                        </h4>
                        <span class="text-[11px] text-gray-500">Click any book/chapter bar or row above to switch section</span>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-${Math.min(3, bucket.seriesValues.length)} gap-4">
                        ${seriesCards}
                    </div>
                </div>
            `;
        }

        function exportAnalyticsFindingsCsv() {
            const { buckets } = computeUnifiedAnalyticsBuckets();
            if (!buckets || buckets.length === 0) return;

            const headers = ['Book/Chapter', 'Total Verses'];
            computedAnalyticsSeriesResults.forEach(sr => {
                headers.push(`"${sr.config.label.replace(/"/g, '""')} (Hits)"`);
                headers.push(`"${sr.config.label.replace(/"/g, '""')} (Density per 100v)"`);
            });
            const lines = [headers.join(',')];

            buckets.forEach(b => {
                const row = [`"${b.label.replace(/"/g, '""')}"`, b.totalVerses];
                b.seriesValues.forEach(sv => {
                    row.push(sv.rawCount);
                    row.push(sv.density);
                });
                lines.push(row.join(','));
            });

            const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'lexflow-comparative-findings.csv';
            a.click();
            URL.revokeObjectURL(url);
        }

        function insertAnalyticsTableIntoMasterNotes() {
            const { buckets } = computeUnifiedAnalyticsBuckets();
            if (!buckets || buckets.length === 0) return;

            const title = computedAnalyticsSeriesResults.map(sr => sr.config.label).join(' vs. ');
            const rowsHtml = buckets.map(b => {
                const vals = b.seriesValues.map(sv => `${sv.rawCount} (${sv.density}/100v)`).join(' | ');
                return `<li><strong>${escapeHtmlText(b.label)}:</strong> ${vals}</li>`;
            }).join('');

            const noteBlockHtml = `<div style="margin-top:8px;padding:10px;border-left:3px solid #5b6abf;background:rgba(91,106,191,0.08);border-radius:4px;"><strong>Comparative Study: ${escapeHtmlText(title)}</strong><ul>${rowsHtml}</ul></div>`;
            closeVisualAnalyticsModal();
            addNoteToPassageClauseNotes(noteBlockHtml, { openDrawer: true });
        }

        function detachVisualAnalyticsToBrowserWindow() {
            const win = window.open('', 'LexFlowVisualAnalyticsWindow', 'width=1240,height=880,resizable=yes,scrollbars=yes');
            if (!win) return;
            detachedAnalyticsBrowserWin = win;
            populateDetachedAnalyticsBrowserWindow();
            win.focus();
        }

        function populateDetachedAnalyticsBrowserWindow() {
            if (!detachedAnalyticsBrowserWin || detachedAnalyticsBrowserWin.closed) return;
            const win = detachedAnalyticsBrowserWin;
            const isDark = document.documentElement.classList.contains('dark');
            const borderCol = (currentAppBorderColor && currentAppBorderColor !== 'classic') ? currentAppBorderColor : '#5b6abf';

            const canvasEl = document.getElementById('visualAnalyticsMainCanvas');
            const seriesBuilderEl = document.getElementById('analyticsSeriesBuilderRows');
            const drillEl = document.getElementById('visualAnalyticsDrilldownContainer');
            const chartAndKpiHtml = canvasEl ? canvasEl.innerHTML : '';
            const seriesBuilderHtml = seriesBuilderEl ? seriesBuilderEl.innerHTML : '';
            const drilldownHtml = drillEl ? drillEl.innerHTML : '';

            const catVal = document.getElementById('analyticsCategoryQuickMenu') ? document.getElementById('analyticsCategoryQuickMenu').value : 'custom';
            const groupVal = document.getElementById('analyticsAxisGroupingSelect') ? document.getElementById('analyticsAxisGroupingSelect').value : 'auto';
            const metricVal = document.getElementById('analyticsMetricModeSelect') ? document.getElementById('analyticsMetricModeSelect').value : 'count';

            const htmlDoc = `<!DOCTYPE html>
<html class="${isDark ? 'dark' : ''}">
<head>
    <meta charset="UTF-8">
    <title>LexFlow Visual Analytics &amp; Comparative Findings Studio</title>
    <script src="https://cdn.tailwindcss.com"><\/script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <script>
        tailwind.config = { darkMode: 'class' };
    <\/script>
    <style>
        body {
            margin: 0;
            padding: 18px 22px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: ${isDark ? '#18181b' : '#f8fafc'};
            color: ${isDark ? '#f4f4f5' : '#111827'};
        }
        .studio-topbar {
            position: sticky;
            top: 0;
            z-index: 40;
            padding: 12px 18px;
            border-radius: 16px;
            background: ${isDark ? 'rgba(24,24,27,0.96)' : 'rgba(255,255,255,0.97)'};
            border: 2px solid ${borderCol};
            margin-bottom: 16px;
            box-shadow: 0 6px 20px rgba(0,0,0,0.08);
            backdrop-filter: blur(12px);
        }
        .glass-control {
            border-radius: 8px;
            border: 1px solid ${isDark ? '#3f3f46' : '#d1d5db'};
            background: ${isDark ? '#27272a' : '#ffffff'};
        }
    </style>
</head>
<body>
    <div class="studio-topbar flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center flex-wrap gap-2">
            <strong class="text-sm font-bold">LexFlow Visual Analytics</strong>
            <div class="flex items-center gap-1 bg-gray-100 dark:bg-zinc-800 p-1 rounded-xl border border-gray-200 dark:border-zinc-700 text-xs">
                <button onclick="window.setChartMode('bar')" class="px-2.5 py-1 rounded-lg font-bold cursor-pointer ${activeAnalyticsChartMode === 'bar' ? 'bg-indigo-600 text-white' : ''}">Bar Chart</button>
                <button onclick="window.setChartMode('pie')" class="px-2.5 py-1 rounded-lg font-bold cursor-pointer ${activeAnalyticsChartMode === 'pie' ? 'bg-indigo-600 text-white' : ''}">Pie &amp; Donut</button>
                <button onclick="window.setChartMode('line')" class="px-2.5 py-1 rounded-lg font-bold cursor-pointer ${activeAnalyticsChartMode === 'line' ? 'bg-indigo-600 text-white' : ''}">Trend Line</button>
                <button onclick="window.setChartMode('heatmap')" class="px-2.5 py-1 rounded-lg font-bold cursor-pointer ${activeAnalyticsChartMode === 'heatmap' ? 'bg-indigo-600 text-white' : ''}">Heatmap</button>
                <button onclick="window.setChartMode('table')" class="px-2.5 py-1 rounded-lg font-bold cursor-pointer ${activeAnalyticsChartMode === 'table' ? 'bg-indigo-600 text-white' : ''}">Data Table</button>
            </div>

            <div style="position:relative;display:inline-block;">
                <button onclick="const el=document.getElementById('popoutNuanceMenu'); el.style.display=el.style.display==='none'?'block':'none';" class="glass-control px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer">
                    <i class="fa-solid fa-list-check mr-1"></i>Choose &amp; Compare Nuances (${analyticsSeriesConfigs.length} Active) &#9662;
                </button>
                <div id="popoutNuanceMenu" style="display:none;position:absolute;left:0;top:110%;width:720px;max-width:92vw;z-index:80;padding:14px;border-radius:16px;background:${isDark ? '#18181b' : '#ffffff'};border:2px solid #6366f1;box-shadow:0 10px 30px rgba(0,0,0,0.22);">
                    <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;margin-bottom:8px;border-bottom:1px solid ${isDark ? '#3f3f46' : '#e5e7eb'};">
                        <strong class="text-xs">Check Any 1, 2, or More Nuances to Compare Side-by-Side</strong>
                        <button onclick="document.getElementById('popoutNuanceMenu').style.display='none'" class="text-xs font-bold text-red-500 cursor-pointer">&times; Close</button>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        ${nuancePickerCategories.map(cat => {
                            const activeSet = new Set(analyticsSeriesConfigs.map(s => s.query.trim()));
                            return `<div class="p-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 space-y-1">
                                <div class="font-bold text-[10px] uppercase text-indigo-600 dark:text-indigo-400 border-b border-gray-200 dark:border-zinc-700 pb-0.5">${escapeHtmlText(cat.title)}</div>
                                ${cat.items.map(item => `
                                    <label class="flex items-center space-x-1.5 text-[11px] cursor-pointer">
                                        <input type="checkbox" class="pop-nuance-cb accent-indigo-600 cursor-pointer" value="${escapeHtmlText(item)}" ${activeSet.has(item) ? 'checked' : ''} onchange="window.onPopoutNuanceCheckChange()">
                                        <span>${escapeHtmlText(item)}</span>
                                    </label>
                                `).join('')}
                            </div>`;
                        }).join('')}
                    </div>
                </div>
            </div>

            <select onchange="window.setGrouping(this.value)" class="glass-control px-2.5 py-1 text-xs font-bold cursor-pointer">
                <option value="auto" ${groupVal === 'auto' ? 'selected' : ''}>Breakdown: Auto</option>
                <option value="chapter" ${groupVal === 'chapter' ? 'selected' : ''}>By Chapter</option>
                <option value="book" ${groupVal === 'book' ? 'selected' : ''}>By Book</option>
            </select>
            <select onchange="window.setMetric(this.value)" class="glass-control px-2.5 py-1 text-xs font-bold text-teal-700 dark:text-teal-300 cursor-pointer">
                <option value="count" ${metricVal === 'count' ? 'selected' : ''}>Metric: Total Hits</option>
                <option value="density" ${metricVal === 'density' ? 'selected' : ''}>Metric: Density / 100v</option>
            </select>
        </div>
        <div class="flex items-center flex-wrap gap-1.5 text-xs">
            <button onclick="window.addAnalyticsComparisonSeries()" class="px-3 py-1 rounded-lg bg-teal-600 text-white font-bold cursor-pointer">+ Add Series to Compare</button>
            <button onclick="window.resetAnalyticsToSingleSeries()" class="px-2.5 py-1 rounded-lg bg-gray-200 dark:bg-zinc-700 font-bold cursor-pointer">Single Series Only</button>
            <button onclick="window.exportCsv()" class="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer">Export CSV</button>
        </div>
    </div>

    <!-- 1. CHART & KPI SUMMARY RIGHT AT THE VERY TOP -->
    <div id="popoutVizCanvas" class="space-y-4">${chartAndKpiHtml}</div>

    <!-- 2. GRAMMAR NUANCE DROPDOWN MENU BUILDER -->
    <div id="popoutSeriesMenuSection" class="mt-4 p-4 rounded-2xl bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 space-y-2.5">
        <div class="text-xs font-bold">Grammar Nuance &amp; Search Series Menu (Pick any Tense, Mood, Voice/Stem, Case, Gender, Number, Person, or Scope)</div>
        <div id="popoutSeriesBuilder" class="space-y-2.5">${seriesBuilderHtml}</div>
    </div>

    <!-- 3. VERSE DRILL-DOWN BELOW -->
    <div id="popoutVizDrilldown" class="mt-4">${drilldownHtml}</div>
</body>
</html>`;

            win.document.open();
            win.document.write(htmlDoc);
            win.document.close();

            // Attach all interactive callbacks to the popout window so every dropdown menu works live inside the Pop-Out Window!
            win.setChartMode = (m) => { setVisualAnalyticsChartMode(m); };
            win.setGrouping = (g) => {
                const el = document.getElementById('analyticsAxisGroupingSelect');
                if (el) el.value = g;
                renderVisualAnalyticsOutput();
            };
            win.setMetric = (mt) => {
                const el = document.getElementById('analyticsMetricModeSelect');
                if (el) el.value = mt;
                renderVisualAnalyticsOutput();
            };
            win.applyAnalyticsCategoryMenuSelection = (cv) => {
                const el = document.getElementById('analyticsCategoryQuickMenu');
                if (el) el.value = cv;
                applyAnalyticsCategoryMenuSelection(cv);
            };
            win.updateAnalyticsSeriesNuanceSlot = (idx, slotName, newVal) => {
                updateAnalyticsSeriesNuanceSlot(idx, slotName, newVal);
            };
            win.updateAnalyticsSeriesRawQuery = (idx, rawVal) => {
                updateAnalyticsSeriesRawQuery(idx, rawVal);
            };
            win.updateAnalyticsSeriesScope = (idx, scopeVal) => {
                updateAnalyticsSeriesScope(idx, scopeVal);
            };
            win.clearAnalyticsSeriesNuanceSlots = (idx) => {
                clearAnalyticsSeriesNuanceSlots(idx);
            };
            win.onPopoutNuanceCheckChange = () => {
                const checked = Array.from(win.document.querySelectorAll('.pop-nuance-cb:checked')).map(cb => cb.value);
                if (checked.length === 0) return;
                const baseScope = analyticsSeriesConfigs[0] ? analyticsSeriesConfigs[0].scopeKey : 'nt';
                analyticsSeriesConfigs = checked.slice(0, 8).map((qTerm, idx) => {
                    const sObj = { id: 'pchk_' + idx + '_' + Date.now(), label: '', query: qTerm, scopeKey: baseScope };
                    refreshSeriesLabelFromQueryAndScope(sObj);
                    return sObj;
                });
                updateNuanceMenuButtonSummary();
                renderAnalyticsSeriesBuilderRows();
                executeVisualAnalyticsComparison();
            };
            win.addAnalyticsComparisonSeries = () => {
                addAnalyticsComparisonSeries();
            };
            win.resetAnalyticsToSingleSeries = () => {
                resetAnalyticsToSingleSeries();
            };
            win.removeAnalyticsComparisonSeries = (idx) => {
                removeAnalyticsComparisonSeries(idx);
            };
            win.exportCsv = () => { exportAnalyticsFindingsCsv(); };
            win.drillDownAnalyticsBucket = (bKey) => { drillDownAnalyticsBucket(bKey); };
            win.closeVisualAnalyticsModal = () => {};
            win.scrollToPassageInDocument = (refObj, highlight) => {
                closeVisualAnalyticsModal();
                scrollToPassageInDocument(refObj, highlight);
            };
        }

        let activeGrammarCompanionLang = 'all';

        function openGrammarCompanionModal(filterQuery = '', langFilter = 'all') {
            const modal = document.getElementById('grammarCompanionModal');
            if (!modal) return;
            modal.classList.remove('hidden');
            activeGrammarCompanionLang = langFilter || 'all';
            const inp = document.getElementById('grammarCompanionSearchInput');
            if (inp) inp.value = filterQuery || '';
            updateGrammarCompanionLangTabStyles();
            renderGrammarCompanionCards();
        }

        function closeGrammarCompanionModal() {
            const modal = document.getElementById('grammarCompanionModal');
            if (modal) modal.classList.add('hidden');
        }

        function openKudosCreditsModal() {
            const modal = document.getElementById('kudosCreditsModal');
            if (modal) modal.classList.remove('hidden');
        }

        function closeKudosCreditsModal() {
            const modal = document.getElementById('kudosCreditsModal');
            if (modal) modal.classList.add('hidden');
        }

        function setGrammarCompanionLangFilter(langVal) {
            activeGrammarCompanionLang = langVal || 'all';
            updateGrammarCompanionLangTabStyles();
            renderGrammarCompanionCards();
        }

        function updateGrammarCompanionLangTabStyles() {
            const map = {
                'all': document.getElementById('gcLangTabAll'),
                'greek': document.getElementById('gcLangTabGreek'),
                'hebrew': document.getElementById('gcLangTabHebrew')
            };
            Object.keys(map).forEach(k => {
                const btn = map[k];
                if (!btn) return;
                if (k === activeGrammarCompanionLang) {
                    btn.className = 'px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold shadow-sm transition cursor-pointer';
                } else {
                    btn.className = 'px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 font-bold hover:bg-indigo-600 hover:text-white transition cursor-pointer';
                }
            });
        }

        function renderGrammarCompanionCards() {
            const container = document.getElementById('grammarCompanionCardsContainer');
            if (!container) return;

            const query = (document.getElementById('grammarCompanionSearchInput') ? document.getElementById('grammarCompanionSearchInput').value : '').trim().toLowerCase();
            const depthMode = document.getElementById('grammarCompanionDepthSelect') ? document.getElementById('grammarCompanionDepthSelect').value : 'both';

            const langFiltered = deepExegeticalGrammarLibrary.filter(item => {
                if (activeGrammarCompanionLang === 'greek' && item.lang === 'hebrew') return false;
                if (activeGrammarCompanionLang === 'hebrew' && item.lang === 'greek') return false;
                return true;
            });

            let filtered = langFiltered;
            if (query) {
                const rawTerms = query.split(/[\s,]+/).map(t => t.trim().toLowerCase()).filter(t => t.length >= 2 && t !== 'person');
                // 1. First check if any topic's tag or title directly matches the query terms (using word boundaries so "adverb" matches "Adverb", NOT "adverbial"!)
                const tagOrTitleMatches = langFiltered.filter(item => {
                    const tagLow = item.tag.toLowerCase();
                    const titleLow = item.title.toLowerCase();
                    return rawTerms.some(t => {
                        if (tagLow === t) return true;
                        const wb = new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
                        return wb.test(tagLow) || wb.test(titleLow);
                    });
                });

                if (tagOrTitleMatches.length > 0) {
                    // Sort so exact tag match comes first!
                    filtered = tagOrTitleMatches.sort((a, b) => {
                        const aExact = rawTerms.includes(a.tag.toLowerCase()) ? 1 : 0;
                        const bExact = rawTerms.includes(b.tag.toLowerCase()) ? 1 : 0;
                        return bExact - aExact;
                    });
                } else {
                    // 2. Fallback to full-text search across simple/deep descriptions if the user typed a free-text phrase (like "snapshot" or "causative")
                    filtered = langFiltered.filter(item => {
                        const hay = `${item.tag} ${item.title} ${item.simple} ${item.deep} ${item.exampleDesc}`.toLowerCase();
                        return rawTerms.some(t => hay.includes(t));
                    });
                }
            }

            if (filtered.length === 0) {
                container.innerHTML = `<div class="col-span-2 p-8 text-center text-gray-500 dark:text-gray-400 text-xs bg-white/80 dark:bg-zinc-800/60 rounded-xl border border-gray-200 dark:border-zinc-700">No matching grammar topics found for "${escapeHtmlText(query)}". Try clearing the filter above!</div>`;
                return;
            }

            container.innerHTML = filtered.map(item => {
                const langBadge = item.lang === 'hebrew'
                    ? `<span class="px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 font-mono text-[10px] font-bold">Hebrew (OT &bull; UHG)</span>`
                    : (item.lang === 'greek'
                        ? `<span class="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 font-mono text-[10px] font-bold">Greek (NT &bull; UGG)</span>`
                        : `<span class="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 font-mono text-[10px] font-bold">Greek &amp; Hebrew</span>`);

                const extLinks = [];
                if (item.uggUrl) extLinks.push(`<a href="${item.uggUrl}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded bg-gray-100 dark:bg-zinc-800 hover:bg-indigo-600 hover:text-white text-gray-700 dark:text-gray-300 text-[10px] font-bold transition" title="Explore topic on unfoldingWord Greek Grammar (outside link)">UGG &nearr;</a>`);
                if (item.uhgUrl) extLinks.push(`<a href="${item.uhgUrl}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded bg-gray-100 dark:bg-zinc-800 hover:bg-teal-600 hover:text-white text-gray-700 dark:text-gray-300 text-[10px] font-bold transition" title="Explore topic on unfoldingWord Hebrew Grammar (outside link)">UHG &nearr;</a>`);
                if (item.extraUrl) extLinks.push(`<a href="${item.extraUrl}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded bg-gray-100 dark:bg-zinc-800 hover:bg-amber-600 hover:text-white text-gray-700 dark:text-gray-300 text-[10px] font-bold transition" title="Explore external grammar guide">${escapeHtmlText(item.extraLabel || 'More')} &nearr;</a>`);

                const safeCmd = item.searchCmd.replace(/'/g, "\\'");

                return `
                    <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm flex flex-col justify-between space-y-3">
                        <div class="space-y-2.5">
                            <div class="flex items-start justify-between gap-2 pb-2 border-b border-gray-100 dark:border-zinc-700">
                                <div>
                                    <h4 class="font-bold text-sm text-gray-900 dark:text-white">${escapeHtmlText(item.title)}</h4>
                                </div>
                                ${langBadge}
                            </div>

                            ${depthMode !== 'deep' ? `
                                <div class="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/70 text-xs">
                                    <div class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-0.5"><i class="fa-solid fa-seedling mr-1"></i>Layperson Summary (In Plain English)</div>
                                    <div class="text-gray-800 dark:text-gray-100 font-medium leading-relaxed">${escapeHtmlText(item.simple)}</div>
                                </div>
                            ` : ''}

                            ${depthMode !== 'simple' ? `
                                <div class="p-3 rounded-xl bg-indigo-50/60 dark:bg-zinc-900/80 border border-indigo-200/70 dark:border-zinc-700 text-xs space-y-2">
                                    <div class="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400"><i class="fa-solid fa-microscope mr-1"></i>Deep Exegetical Syntax &amp; Usage</div>
                                    <p class="text-gray-700 dark:text-gray-300 leading-relaxed">${escapeHtmlText(item.deep)}</p>
                                    <div class="p-2 rounded-lg bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200">
                                        <strong>Key Study Question:</strong> ${escapeHtmlText(item.question)}
                                    </div>
                                    <div class="text-[11px] text-gray-600 dark:text-gray-400 italic">
                                        <strong>Scripture Example (${escapeHtmlText(item.exampleRef)}):</strong> ${escapeHtmlText(item.exampleDesc)}
                                    </div>
                                </div>
                            ` : ''}
                        </div>

                        <div class="pt-2 border-t border-gray-100 dark:border-zinc-700/70 flex flex-wrap items-center justify-between gap-2">
                            <button type="button" onclick="closeGrammarCompanionModal(); openGrammarSearchModal('${safeCmd}');" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition cursor-pointer flex items-center space-x-1.5">
                                <i class="fa-solid fa-magnifying-glass text-[10px]"></i>
                                <span>Search "${escapeHtmlText(item.tag)}" in LexFlow</span>
                            </button>
                            <div class="flex items-center flex-wrap gap-1">
                                ${extLinks.join('')}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        function switchRightClickPopoverGrammarTab(mode) {
            const simpleBox = document.getElementById('rcPopoverSimpleGrammarBox');
            const deepBox = document.getElementById('rcPopoverDeepGrammarBox');
            const btnSimple = document.getElementById('rcTabSimpleBtn');
            const btnDeep = document.getElementById('rcTabDeepBtn');
            if (!simpleBox || !deepBox) return;

            if (mode === 'deep') {
                simpleBox.classList.add('hidden');
                deepBox.classList.remove('hidden');
                if (btnDeep) btnDeep.className = 'px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold shadow-sm cursor-pointer';
                if (btnSimple) btnSimple.className = 'px-2.5 py-1 rounded-lg bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-[10px] font-bold cursor-pointer';
            } else {
                deepBox.classList.add('hidden');
                simpleBox.classList.remove('hidden');
                if (btnSimple) btnSimple.className = 'px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold shadow-sm cursor-pointer';
                if (btnDeep) btnDeep.className = 'px-2.5 py-1 rounded-lg bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-[10px] font-bold cursor-pointer';
            }
        }

        const plainEnglishGrammarExplanations = {
            'Verb': 'Action or state of being',
            'Noun': 'Person, place, thing, or idea',
            'Adjective': 'Describes or modifies a noun',
            'Pronoun': 'Stands in for a noun (he, you, who, this)',
            'Preposition': 'Shows relationship in space, time, or logic (in, through, unto)',
            'Conjunction': 'Connects words or clauses (and, but, for, therefore)',
            'Adverb': 'Modifies a verb or adjective (how, when, where)',
            'Particle': 'Small grammatical marker or article adding nuance or definiteness',
            'Imperative': 'Direct command or urgent appeal ("Do this!")',
            'Participle': 'Verbal adjective ("-ing" / "having been...") linking side-action to a main clause',
            'Infinitive': 'Verbal noun ("to do / in order to...") expressing purpose, result, or complement',
            'Indicative': 'Statement of actual fact or reality from the author\'s viewpoint',
            'Subjunctive': 'Realm of possibility, purpose ("in order that"), or exhortation ("let us")',
            'Present': 'Ongoing, unfolding, or continuous action in progress',
            'Aorist': 'Snapshot / summary view of an action as a complete whole',
            'Perfect': 'Completed past action with continuing results or state in the present',
            'Imperfect': 'Continuous or repeated action unfolding in past time ("was doing")',
            'Future': 'Action anticipated to occur in the future',
            'Active': 'Subject performs the action',
            'Middle': 'Subject acts with personal involvement, self-interest, or reflexively',
            'Passive': 'Subject receives the action ("was being built / was prepared")',
            'Nominative': 'Subject case — the person or thing doing the naming/acting',
            'Genitive': 'Case of possession, source, description, or time ("of / during")',
            'Dative': 'Case of personal interest, indirect object, location, or instrument ("to / in / by")',
            'Accusative': 'Direct object or extent of the action',
            'Construct': 'Hebrew bound form meaning "of" (linked directly to the following noun)',
            'Absolute': 'Hebrew independent (unbound) noun or participle state',
            'Qal': 'Simple / basic Hebrew verb stem (active or state)',
            'Niphal': 'Hebrew passive or reflexive stem ("be done / do to oneself")',
            'Piel': 'Hebrew intensive active stem (thorough or repeated action)',
            'Pual': 'Hebrew intensive passive stem',
            'Hiphil': 'Hebrew causative stem ("cause someone to do / bring about")',
            'Hophal': 'Hebrew causative passive stem ("be caused to")',
            'Hithpael': 'Hebrew reflexive or reciprocal stem ("act upon oneself")',
            'Masculine': 'Grammatical masculine gender',
            'Feminine': 'Grammatical feminine gender',
            'Neuter': 'Grammatical neuter gender',
            'Singular': 'Single person or item (1)',
            'Plural': 'Multiple persons or items (2+)',
            'Dual': 'Natural pair (two eyes, hands, heavens)'
        };

        function buildPlainEnglishMorphBadgesHtml(morphSummary) {
            const parts = (morphSummary || '').split(',').map(s => s.trim()).filter(Boolean);
            return parts.map(p => {
                const desc = plainEnglishGrammarExplanations[p] || 'Grammatical form tag';
                return `<div class="p-2 rounded-lg bg-amber-50/90 dark:bg-zinc-900 border border-amber-200/80 dark:border-zinc-700 text-xs">
                    <span class="font-bold text-amber-800 dark:text-amber-300">${escapeHtmlText(p)}:</span>
                    <span class="text-gray-700 dark:text-gray-300 ml-1">${escapeHtmlText(desc)}</span>
                </div>`;
            }).join('');
        }

        function getActiveScopeDisplayName() {
            const scopeSel = document.getElementById('grammarScopeSelect');
            if (!scopeSel || !scopeSel.options[scopeSel.selectedIndex]) return 'Selected Scope';
            return scopeSel.options[scopeSel.selectedIndex].text;
        }

        function openGrammarResultsPopupModal() {
            const searchModal = document.getElementById('grammarSearchModal');
            if (searchModal) searchModal.classList.add('hidden');

            const popupModal = document.getElementById('grammarResultsPopupModal');
            if (popupModal) popupModal.classList.remove('hidden');

            const queryLabel = [...lastGrammarSearchRequiredTags, ...lastGrammarSearchWordFilters].join(' + ') || 'All Matched Forms';
            const qBadge = document.getElementById('separateResultsQueryBadge');
            if (qBadge) qBadge.textContent = queryLabel;
            const sBadge = document.getElementById('separateResultsScopeBadge');
            if (sBadge) sBadge.textContent = getActiveScopeDisplayName();

            renderGrammarSearchResultsIntoTarget(
                document.getElementById('separateGrammarResultsContainer'),
                lastGrammarSearchAllResults,
                lastGrammarSearchRequiredTags,
                lastGrammarSearchWordFilters,
                true
            );
        }

        function closeGrammarResultsPopupModal() {
            const popupModal = document.getElementById('grammarResultsPopupModal');
            if (popupModal) popupModal.classList.add('hidden');
        }

        function returnToGrammarFilterBuilder() {
            closeGrammarResultsPopupModal();
            const searchModal = document.getElementById('grammarSearchModal');
            if (searchModal) searchModal.classList.remove('hidden');
        }

        async function loadVerseOriginalTokensIntoHitCard(btnEl, bookNum, chapter, verse, isOt) {
            const card = btnEl ? btnEl.closest('.grammar-hit-card') : null;
            if (!card) return;
            const chipsWrap = card.querySelector('.grammar-hit-chips-wrap');
            if (!chipsWrap) return;

            btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i>Loading Greek/Hebrew tokens...';
            ensureLexiconLookupMaps();

            let rawToks = [];
            if (isOt) {
                await fetchHebrewChapterFast(bookNum, chapter);
                const vKey = `${bookNum}_${chapter}_${verse}`;
                if (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey)) {
                    rawToks = scriptureDataCache.wlcVerseTokensMap.get(vKey);
                }
            } else {
                const toks = await getSrgntTokensForSingleVerse(bookNum, chapter, verse);
                if (toks && toks.length > 0) rawToks = toks;
            }

            if (!rawToks || rawToks.length === 0) {
                btnEl.innerHTML = 'Original tokens available in main reader';
                return;
            }

            const chipsHtml = rawToks.slice(0, 14).map((rt, tIdx) => {
                const morphInfo = analyzeTokenMorphology(rt, isOt);
                const sCode = morphInfo.resolved.strongs || rt.strongs || '';
                let rawLexItem = null;
                if (sCode) {
                    if (isOt && typeof strongsHebrewDictionary !== 'undefined') rawLexItem = strongsHebrewDictionary[sCode];
                    else if (!isOt && typeof strongsGreekDictionary !== 'undefined') rawLexItem = strongsGreekDictionary[sCode];
                }
                const mt = {
                    surface: rt.surface,
                    lemma: morphInfo.resolved.lemma || rt.surface,
                    strongs: sCode,
                    translit: morphInfo.resolved.translit || (rawLexItem ? (rawLexItem.translit || rawLexItem.xlit || '') : ''),
                    gloss: (morphInfo.resolved.gloss || '').split(';').slice(0, 2).join('; ').slice(0, 80),
                    fullGloss: morphInfo.resolved.gloss || '',
                    strongsDef: rawLexItem ? (rawLexItem.strongs_def || '') : (morphInfo.resolved.gloss || ''),
                    kjvDef: rawLexItem ? ((rawLexItem.kjv_def || '').replace(/^:\s*--+/, '').trim()) : '',
                    derivation: rawLexItem ? (rawLexItem.derivation || '') : '',
                    morphSummary: morphInfo.summary,
                    isOt: isOt
                };
                const tokenPayload = encodeURIComponent(JSON.stringify(mt));
                return `
                    <button type="button" data-token-json="${tokenPayload}" onclick="toggleHitTokenStudyDrawer(this, ${tIdx})" class="px-2.5 py-1.5 rounded-lg bg-indigo-50/90 dark:bg-zinc-900 hover:bg-indigo-600 hover:text-white border border-indigo-200 dark:border-zinc-700 transition flex items-center flex-wrap gap-1.5 text-left cursor-pointer shadow-sm group" title="Click to expand full Lexicon definition &amp; Plain-English Grammar Breakdown">
                        <span class="font-serif font-bold text-sm text-gray-900 dark:text-white group-hover:text-white" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(mt.surface)}</span>
                        ${mt.strongs ? `<span class="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">${escapeHtmlText(mt.strongs)}</span>` : ''}
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700">${escapeHtmlText(mt.morphSummary)}</span>
                        ${mt.gloss ? `<span class="text-[11px] text-gray-600 dark:text-gray-300 group-hover:text-indigo-100 truncate max-w-[210px]">&mdash; ${escapeHtmlText(mt.gloss)}</span>` : ''}
                        <i class="fa-solid fa-circle-info text-[10px] text-indigo-400 group-hover:text-white ml-0.5"></i>
                    </button>
                `;
            }).join('');

            chipsWrap.innerHTML = chipsHtml;
        }

        function toggleHitTokenStudyDrawer(btnEl, tokenIndex) {
            const card = btnEl ? btnEl.closest('.grammar-hit-card') : null;
            if (!card) return;
            const drawer = card.querySelector('.grammar-hit-token-drawer');
            if (!drawer) return;

            const currentActiveIdx = drawer.dataset.activeTokenIdx;
            if (!drawer.classList.contains('hidden') && String(currentActiveIdx) === String(tokenIndex)) {
                drawer.classList.add('hidden');
                drawer.dataset.activeTokenIdx = '';
                return;
            }

            const rawJson = btnEl.dataset.tokenJson;
            if (!rawJson) return;
            let mt = null;
            try { mt = JSON.parse(decodeURIComponent(rawJson)); } catch (e) { return; }

            drawer.dataset.activeTokenIdx = String(tokenIndex);
            drawer.classList.remove('hidden');

            const isOt = mt.isOt;
            const safeCode = (mt.strongs || mt.lemma || mt.surface).replace(/'/g, "\\'");
            const lexCall = isOt ? `openBdbModal('${safeCode}')` : `openThayersModal('${safeCode}')`;
            const safeSurf = (mt.surface || '').replace(/'/g, "\\'");
            const safeTrans = (mt.translit || '').replace(/'/g, "\\'");
            const safeExactMorph = (mt.morphSummary || '').replace(/'/g, "\\'");

            drawer.innerHTML = `
                <div class="p-4 mt-2 rounded-xl bg-gradient-to-br from-indigo-50/95 via-white to-amber-50/80 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-2 border-indigo-300 dark:border-indigo-700 shadow-md space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-200/70 dark:border-zinc-700">
                        <div class="flex items-center flex-wrap gap-2">
                            <span class="font-serif font-bold text-xl text-gray-900 dark:text-white" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(mt.surface)}</span>
                            <span class="text-xs text-gray-500 dark:text-gray-400">(Root: <strong class="font-serif text-sm text-gray-800 dark:text-gray-200" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(mt.lemma || mt.surface)}</strong>)</span>
                            ${mt.translit ? `<span class="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 font-mono text-xs font-bold">${escapeHtmlText(mt.translit)}</span>` : ''}
                            ${mt.strongs ? `<span class="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-bold">${escapeHtmlText(mt.strongs)}</span>` : ''}
                            <button type="button" onclick="pronounceOriginalWord('${safeSurf}', '${safeTrans}', ${isOt})" class="px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-xs font-bold transition cursor-pointer flex items-center space-x-1">
                                <i class="fa-solid fa-volume-high text-[10px]"></i>
                                <span>Pronounce</span>
                            </button>
                        </div>
                        <button type="button" onclick="this.closest('.grammar-hit-token-drawer').classList.add('hidden')" class="text-gray-400 hover:text-red-500 text-xs font-bold px-2 py-0.5 cursor-pointer">
                            <i class="fa-solid fa-xmark mr-1"></i>Close
                        </button>
                    </div>

                    <!-- Full Unabridged Lexicon Definition -->
                    <div class="space-y-1.5 text-xs">
                        <div class="font-bold uppercase tracking-wider text-[10px] text-indigo-600 dark:text-indigo-400">
                            <i class="fa-solid fa-book-open mr-1"></i>${isOt ? 'BDB / Strong\'s Hebrew Definition' : 'Thayer\'s / Strong\'s Greek Definition'}
                        </div>
                        <div class="p-2.5 rounded-lg bg-white/90 dark:bg-zinc-800/90 border border-gray-200 dark:border-zinc-700 text-gray-800 dark:text-gray-100 leading-relaxed">
                            <p><strong>Meaning:</strong> ${escapeHtmlText(mt.strongsDef || mt.fullGloss || mt.gloss || 'See full lexicon entry.')}</p>
                            ${mt.kjvDef ? `<p class="mt-1 text-gray-600 dark:text-gray-300"><strong>English Translations:</strong> ${escapeHtmlText(mt.kjvDef)}</p>` : ''}
                            ${mt.derivation ? `<p class="mt-1 text-gray-500 dark:text-gray-400"><strong>Derivation / Root:</strong> ${escapeHtmlText(mt.derivation)}</p>` : ''}
                        </div>
                    </div>

                    <!-- Plain-English Breakdown of the Morphology Badge -->
                    <div class="space-y-1.5">
                        <div class="font-bold uppercase tracking-wider text-[10px] text-amber-700 dark:text-amber-400">
                            <i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Plain-English Grammar Breakdown (${escapeHtmlText(mt.morphSummary)})
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            ${buildPlainEnglishMorphBadgesHtml(mt.morphSummary)}
                        </div>
                    </div>

                    <!-- Action Buttons -->
                    <div class="flex flex-wrap items-center gap-2 pt-1">
                        <button type="button" onclick="${lexCall}" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5">
                            <i class="fa-solid fa-book-bookmark text-xs"></i>
                            <span>Open Full ${isOt ? 'BDB Hebrew' : 'Thayer\'s Greek'} Lexicon Window</span>
                        </button>
                        <button type="button" onclick="runQuickGrammarCommand('${safeExactMorph}')" class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5">
                            <i class="fa-solid fa-filter text-xs"></i>
                            <span>Filter Search by Exact Form: "${escapeHtmlText(mt.morphSummary)}"</span>
                        </button>
                    </div>
                </div>
            `;
        }

        async function toggleGrammarHitContext(btnEl, bookNum, chapter, verseNum, isOt) {
            const card = btnEl ? btnEl.closest('.grammar-hit-card') : null;
            if (!card) return;
            const ctxDrawer = card.querySelector('.grammar-hit-context-drawer');
            if (!ctxDrawer) return;

            if (!ctxDrawer.classList.contains('hidden')) {
                ctxDrawer.classList.add('hidden');
                btnEl.innerHTML = '<i class="fa-solid fa-align-left text-[10px]"></i><span>+ Context</span>';
                return;
            }

            ctxDrawer.classList.remove('hidden');
            ctxDrawer.innerHTML = '<div class="text-xs text-gray-500 py-2"><i class="fa-solid fa-spinner fa-spin mr-1.5 text-indigo-500"></i>Loading surrounding verses...</div>';
            btnEl.innerHTML = '<i class="fa-solid fa-chevron-up text-[10px]"></i><span>Hide Context</span>';

            const minV = Math.max(1, verseNum - 2);
            const maxV = verseNum + 2;
            const contextLines = [];

            for (let v = minV; v <= maxV; v++) {
                let engTxt = '';
                if (editor) {
                    const blks = Array.from(editor.querySelectorAll(
                        `div[data-book-num="${bookNum}"][data-chapter-num="${chapter}"][data-verse-num="${v}"]:not(.lex-chapter-banner)`
                    ));
                    engTxt = blks.map(b => (b.textContent || '').trim()).join(' ');
                }
                let origTxt = '';
                if (isOt) {
                    const chapVerses = await fetchHebrewChapterFast(bookNum, chapter);
                    const hitV = chapVerses.find(cv => cv.verse === v);
                    if (hitV) origTxt = hitV.text;
                } else {
                    const bookVerses = await fetchGreekNtBookVerses(bookNum);
                    const hitV = bookVerses.find(cv => cv.chapter === chapter && cv.verse === v);
                    if (hitV) origTxt = hitV.text;
                }
                if (!engTxt && !origTxt) continue;
                const isTarget = (v === verseNum);
                contextLines.push(`
                    <div class="p-2 rounded-lg ${isTarget ? 'bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700' : 'bg-white/60 dark:bg-zinc-900/50'} space-y-1">
                        <div class="flex items-center justify-between text-[11px]">
                            <span class="font-mono font-bold ${isTarget ? 'text-amber-700 dark:text-amber-300' : 'text-indigo-600 dark:text-indigo-400'}">v.${v} ${isTarget ? '(Matched Verse)' : ''}</span>
                        </div>
                        ${engTxt ? `<div class="font-serif text-sm text-gray-800 dark:text-gray-100 leading-relaxed">${escapeHtmlText(engTxt)}</div>` : ''}
                        ${origTxt ? `<div class="font-serif text-sm text-gray-600 dark:text-gray-300 leading-relaxed" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(origTxt)}</div>` : ''}
                    </div>
                `);
            }

            ctxDrawer.innerHTML = `
                <div class="pt-2 mt-2 border-t border-indigo-100 dark:border-zinc-700 space-y-1.5">
                    <div class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Surrounding Passage Context (vv. ${minV}&ndash;${maxV})</div>
                    ${contextLines.join('') || '<div class="text-xs text-gray-500">Surrounding verses available in main reader.</div>'}
                </div>
            `;
        }

        function renderGrammarSearchResults(results, requiredTags, wordFilters) {
            renderGrammarSearchResultsIntoTarget(
                document.getElementById('grammarSearchResultsContainer'),
                results,
                requiredTags,
                wordFilters,
                false
            );
            const sepModal = document.getElementById('grammarResultsPopupModal');
            if (sepModal && !sepModal.classList.contains('hidden')) {
                renderGrammarSearchResultsIntoTarget(
                    document.getElementById('separateGrammarResultsContainer'),
                    results,
                    requiredTags,
                    wordFilters,
                    true
                );
            }
            if (detachedSearchHitsBrowserWin && !detachedSearchHitsBrowserWin.closed) {
                populateDetachedBrowserResultsWindow();
            }
        }

        function renderGrammarSearchResultsIntoTarget(container, results, requiredTags, wordFilters, isSeparateModalView = false) {
            if (!container) return;

            const queryLabel = [...requiredTags, ...wordFilters].join(' + ') || 'All Words (Select a filter or type a command above)';
            container.innerHTML = '';

            // Compute per-book breakdown so user can see hits across all books and click any book to filter
            const bookCountsMap = new Map();
            results.forEach(r => {
                const prev = bookCountsMap.get(r.bookNum) || { bookNum: r.bookNum, bookName: r.bookName, count: 0 };
                prev.count++;
                bookCountsMap.set(r.bookNum, prev);
            });
            const bookCountsList = Array.from(bookCountsMap.values());

            const filteredResults = activeGrammarBookFilter === 'all'
                ? results
                : results.filter(r => String(r.bookNum) === String(activeGrammarBookFilter));

            const bookFilterPillsHtml = bookCountsList.length > 1
                ? `<div class="flex items-center gap-1.5 overflow-x-auto py-1 pt-1.5 border-t border-gray-100 dark:border-zinc-700/70 custom-scrollbar">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-gray-400 shrink-0 mr-1">Books (${bookCountsList.length}):</span>
                    <button type="button" onclick="filterGrammarResultsByBook('all')" class="px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 transition cursor-pointer ${activeGrammarBookFilter === 'all' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-gray-100 dark:bg-zinc-900 text-gray-700 dark:text-gray-300 hover:bg-indigo-100 dark:hover:bg-zinc-700'}">
                        All Books (${results.length})
                    </button>
                    ${bookCountsList.map(bc => `
                        <button type="button" onclick="filterGrammarResultsByBook('${bc.bookNum}')" class="px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 transition cursor-pointer ${String(activeGrammarBookFilter) === String(bc.bookNum) ? 'bg-indigo-600 text-white shadow-sm' : 'bg-gray-100 dark:bg-zinc-900 text-gray-700 dark:text-gray-300 hover:bg-indigo-100 dark:hover:bg-zinc-700'}">
                            ${escapeHtmlText(bc.bookName)} <span class="opacity-75">(${bc.count})</span>
                        </button>
                    `).join('')}
                   </div>`
                : '';

            const separateWinActionBtns = !isSeparateModalView
                ? `<div class="flex items-center flex-wrap gap-1.5">
                    <button type="button" onclick="toggleDragDropWorkspaceVisibility(true)" class="px-3 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950 hover:bg-indigo-600 hover:text-white text-indigo-800 dark:text-indigo-200 text-[11px] font-bold border border-indigo-300 dark:border-indigo-700 transition cursor-pointer flex items-center space-x-1.5" title="Re-open the Drag-and-Drop Elements &amp; Search Window Canvas to edit your blocks">
                        <i class="fa-solid fa-shapes text-[10px]"></i>
                        <span>Edit Drag &amp; Drop Blocks</span>
                    </button>
                    <button type="button" onclick="openVisualAnalyticsStudioFromCurrentSearch(true)" class="px-3 py-1 rounded-lg bg-amber-600/90 hover:bg-amber-600 text-white text-[11px] font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5" title="Visualize these search findings as Bar Charts, Pie/Donut Charts, Trends, or Comparative Tables">
                        <i class="fa-solid fa-chart-pie text-[10px]"></i>
                        <span>Visualize &amp; Compare</span>
                    </button>
                    <button type="button" onclick="pinCurrentSearchToAnalyticsComparison()" class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800 transition cursor-pointer flex items-center space-x-1" title="Add this search as a new comparison series in the Visual Analytics Studio">
                        <i class="fa-solid fa-plus text-[10px]"></i>
                        <span>Pin to Compare</span>
                    </button>
                    <button type="button" onclick="openGrammarResultsPopupModal()" class="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5" title="Open hits in a dedicated full-height Separate Window">
                        <i class="fa-solid fa-window-restore text-[10px]"></i>
                        <span>Separate Window</span>
                    </button>
                    <button type="button" onclick="detachGrammarResultsToBrowserWindow()" class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-zinc-900 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200 dark:border-zinc-700 transition cursor-pointer flex items-center space-x-1" title="Pop out hits into a movable standalone browser window">
                        <i class="fa-solid fa-up-right-from-square text-[10px]"></i>
                        <span>Pop Out &nearr;</span>
                    </button>
                   </div>`
                : `<div class="flex items-center flex-wrap gap-1.5">
                    <button type="button" onclick="openVisualAnalyticsStudioFromCurrentSearch(true)" class="px-3 py-1 rounded-lg bg-amber-600/90 hover:bg-amber-600 text-white text-[11px] font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5">
                        <i class="fa-solid fa-chart-pie text-[10px]"></i>
                        <span>Visualize &amp; Compare Findings</span>
                    </button>
                    <button type="button" onclick="pinCurrentSearchToAnalyticsComparison()" class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800 transition cursor-pointer flex items-center space-x-1">
                        <i class="fa-solid fa-plus text-[10px]"></i>
                        <span>Pin Series to Compare</span>
                    </button>
                   </div>`;

            const summaryBar = document.createElement('div');
            summaryBar.className = 'flex flex-col gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-800 border border-indigo-200/80 dark:border-zinc-700 text-xs shadow-sm sticky top-0 z-10';
            summaryBar.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center flex-wrap gap-2">
                        <span class="font-bold text-gray-800 dark:text-gray-100"><i class="fa-solid fa-check-circle text-emerald-500 mr-1.5"></i>Found <strong>${filteredResults.length.toLocaleString()}</strong> matching verse${filteredResults.length === 1 ? '' : 's'} ${bookCountsList.length > 1 && activeGrammarBookFilter === 'all' ? `across <strong>${bookCountsList.length} books</strong>` : ''}</span>
                        <span class="px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold">${escapeHtmlText(queryLabel)}</span>
                    </div>
                    ${separateWinActionBtns}
                </div>
                ${bookFilterPillsHtml}
            `;
            container.appendChild(summaryBar);

            if (filteredResults.length === 0) {
                const emptyEl = document.createElement('div');
                emptyEl.className = 'p-8 text-center text-gray-500 dark:text-gray-400 text-xs bg-white/80 dark:bg-zinc-800/60 rounded-xl border border-gray-200 dark:border-zinc-700 space-y-2';
                emptyEl.innerHTML = `
                    <div class="text-sm font-bold text-gray-700 dark:text-gray-200">No matches found in this scope for "${escapeHtmlText(queryLabel)}"</div>
                    <div>Try switching the <strong>Scope</strong> dropdown above to <strong>Current Book</strong>, <strong>New Testament (Greek)</strong>, or <strong>Old Testament (Hebrew)</strong>!</div>
                `;
                container.appendChild(emptyEl);
                return;
            }

            const visibleSlice = filteredResults.slice(0, activeGrammarDisplayLimit);

            visibleSlice.forEach(item => {
                // Find English verse/sentence/paragraph text from item.engTextOverride or DOM
                let engVerseText = item.engTextOverride || '';
                let verseBlocks = [];
                if (!engVerseText && editor) {
                    verseBlocks = Array.from(editor.querySelectorAll(
                        `div[data-book-num="${item.bookNum}"][data-chapter-num="${item.chapter}"][data-verse-num="${item.verse}"]:not(.lex-chapter-banner)`
                    ));
                    engVerseText = verseBlocks.map(b => (b.textContent || '').trim()).join(' ');
                }

               let matchedEngWords = (item.matchedEngWordsOverride && item.matchedEngWordsOverride.length > 0)
                    ? item.matchedEngWordsOverride.slice()
                    : [];
                if (matchedEngWords.length === 0 && item.matchedTokens && item.matchedTokens.length > 0) {
                    const hlStopWords = new Set(['the', 'to', 'of', 'in', 'and', 'for', 'that', 'are', 'self', 'his', 'her', 'him', 'them', 'with', 'from', 'into', 'upon', 'unto', 'out', 'not', 'but', 'one', 'who', 'which', 'what', 'when', 'where', 'idiom', 'literally', 'figuratively', 'properly', 'compare']);
                    const directEngHits = new Set();
                    item.matchedTokens.forEach(mt => {
                        const stCode = (mt.strongs || '').toUpperCase();
                        if (typeof strictConstructConceptLexemes !== 'undefined') {
                            Object.values(strictConstructConceptLexemes).forEach(cfg => {
                                if (stCode && cfg.strongs.includes(stCode)) {
                                    cfg.engForms.forEach(ef => directEngHits.add(ef));
                                }
                            });
                        }
                        const cleanDefs = String((mt.strongsDef || '') + ' ' + (mt.kjvDef || '') + ' ' + (mt.fullGloss || mt.gloss || ''))
                            .replace(/\([^)]*\)/g, ' ')
                            .replace(/\[[^\]]*\]/g, ' ')
                            .toLowerCase()
                            .split(/[^a-z]+/)
                            .filter(w => w.length >= 3 && !hlStopWords.has(w));
                        cleanDefs.forEach(cw => {
                            getEnglishSearchTerms(cw).forEach(stem => {
                                if (stem.length >= 3 && !hlStopWords.has(stem)) directEngHits.add(stem);
                            });
                        });
                    });
                    if (engVerseText && directEngHits.size > 0) {
                        const verseWords = engVerseText.split(/[^a-zA-Z]+/).filter(Boolean);
                        verseWords.forEach(vw => {
                            const vwLow = vw.toLowerCase();
                            if (hlStopWords.has(vwLow)) return;
                            const vwStems = getEnglishSearchTerms(vwLow);
                            if (directEngHits.has(vwLow) || vwStems.some(s => directEngHits.has(s))) {
                                matchedEngWords.push(vw);
                            }
                        });
                    }
                }
                const highlightedEngHtml = engVerseText
                    ? highlightEnglishWordsInHtmlString(engVerseText, matchedEngWords)
                    : '';

                const tokenChipsHtml = item.matchedTokens.slice(0, 8).map((mt, tIdx) => {
                    const tokenPayload = encodeURIComponent(JSON.stringify({ ...mt, isOt: item.isOt }));
                    return `
                        <button type="button" data-token-json="${tokenPayload}" onclick="toggleHitTokenStudyDrawer(this, ${tIdx})" class="px-2.5 py-1.5 rounded-lg bg-indigo-50/90 dark:bg-zinc-900 hover:bg-indigo-600 hover:text-white border border-indigo-200 dark:border-zinc-700 transition flex items-center flex-wrap gap-1.5 text-left cursor-pointer shadow-sm group" title="Click to expand full Lexicon definition &amp; Plain-English Grammar Breakdown">
                            ${mt.chainSlotLabel ? `<span class="px-1.5 py-0.5 rounded bg-teal-600 text-white font-mono text-[10px] font-bold shadow-sm">${escapeHtmlText(mt.chainSlotLabel)}</span>` : ''}
                            <span class="font-serif font-bold text-sm text-gray-900 dark:text-white group-hover:text-white" dir="${item.isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(mt.surface)}</span>
                            ${mt.strongs ? `<span class="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">${escapeHtmlText(mt.strongs)}</span>` : ''}
                            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700">${escapeHtmlText(mt.morphSummary)}</span>
                            ${mt.gloss ? `<span class="text-[11px] text-gray-600 dark:text-gray-300 group-hover:text-indigo-100 truncate max-w-[210px]">&mdash; ${escapeHtmlText(mt.gloss)}</span>` : ''}
                            <i class="fa-solid fa-circle-info text-[10px] text-indigo-400 group-hover:text-white ml-0.5"></i>
                        </button>
                    `;
                }).join('');

                const card = document.createElement('div');
                card.className = 'grammar-hit-card p-4 rounded-xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm space-y-2.5';
                card.innerHTML = `
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-zinc-700/70">
                        <div class="flex items-center space-x-2">
                            <span class="px-2.5 py-0.5 rounded-md font-mono text-xs font-bold ${item.isOt ? 'bg-teal-600' : 'bg-indigo-600'} text-white shadow-sm">${escapeHtmlText(item.unitLabel || (item.bookName + ' ' + item.chapter + ':' + item.verse))}</span>
                            <span class="text-[11px] font-semibold text-gray-500 dark:text-gray-400">${item.isOt ? 'Hebrew OT (WLC)' : 'Greek NT (SRGNT)'}</span>
                        </div>
                        <div class="flex items-center space-x-1.5">
                            <button type="button" onclick="toggleGrammarHitContext(this, ${item.bookNum}, ${item.chapter}, ${item.verse}, ${item.isOt})" class="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-zinc-900 hover:bg-teal-600 hover:text-white text-gray-700 dark:text-gray-300 text-xs font-semibold border border-gray-200 dark:border-zinc-700 transition flex items-center space-x-1 cursor-pointer" title="View surrounding verses in context">
                                <i class="fa-solid fa-align-left text-[10px]"></i>
                                <span>+ Context</span>
                            </button>
                            <button type="button" onclick="closeGrammarSearchModal(); closeGrammarResultsPopupModal(); scrollToPassageInDocument({bookNum:${item.bookNum},chapter:${item.chapter},startVerse:${item.verse},endVerse:${item.verse}}, true);" class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-800 transition flex items-center space-x-1 cursor-pointer">
                                <span>Jump to Verse</span>
                                <i class="fa-solid fa-arrow-right text-[10px]"></i>
                            </button>
                        </div>
                    </div>
                    <div class="grammar-hit-chips-wrap flex flex-wrap gap-2">${tokenChipsHtml || `<button type="button" onclick="loadVerseOriginalTokensIntoHitCard(this, ${item.bookNum}, ${item.chapter}, ${item.verse}, ${item.isOt})" class="px-2.5 py-1 rounded-lg bg-indigo-50/80 dark:bg-zinc-900 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold border border-indigo-200/80 dark:border-zinc-700 transition cursor-pointer flex items-center space-x-1.5"><i class="fa-solid fa-language text-xs"></i><span>Inspect ${item.isOt ? 'Hebrew (WLC)' : 'Greek (SRGNT)'} Words &amp; Grammar in v.${item.verse}</span></button>`}</div>
                    <div class="grammar-hit-token-drawer hidden"></div>
                    ${highlightedEngHtml ? `<div class="font-serif text-base leading-relaxed text-gray-800 dark:text-gray-100 pt-1">${highlightedEngHtml}</div>` : ''}
                    <div class="grammar-hit-context-drawer hidden"></div>
                `;
                container.appendChild(card);
            });

            if (filteredResults.length > visibleSlice.length) {
                const moreBtnWrap = document.createElement('div');
                moreBtnWrap.className = 'pt-2 pb-4 text-center';
                moreBtnWrap.innerHTML = `
                    <button type="button" onclick="loadMoreGrammarSearchResults()" class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer">
                        Show Next 120 Results (Showing ${visibleSlice.length.toLocaleString()} of ${filteredResults.length.toLocaleString()})
                    </button>
                `;
                container.appendChild(moreBtnWrap);
            }
        }

        function jumpFromDetachedWindow(bookNum, chapter, verse) {
            closeGrammarSearchModal();
            closeGrammarResultsPopupModal();
            scrollToPassageInDocument({ bookNum, chapter, startVerse: verse, endVerse: verse }, true);
        }

        function openLexiconFromDetachedWindow(code, isOt) {
            if (isOt) {
                openBdbModal(code);
            } else {
                openThayersModal(code);
            }
        }

        function detachGrammarResultsToBrowserWindow() {
            const win = window.open('', 'LexFlowSearchResultsWindow', 'width=1020,height=840,resizable=yes,scrollbars=yes');
            if (!win) {
                openGrammarResultsPopupModal();
                return;
            }
            detachedSearchHitsBrowserWin = win;
            populateDetachedBrowserResultsWindow();
            win.focus();
        }

        function populateDetachedBrowserResultsWindow() {
            if (!detachedSearchHitsBrowserWin || detachedSearchHitsBrowserWin.closed) return;
            const win = detachedSearchHitsBrowserWin;
            const isDark = document.documentElement.classList.contains('dark');
            const borderCol = (currentAppBorderColor && currentAppBorderColor !== 'classic') ? currentAppBorderColor : '#3b82f6';
            const queryLabel = [...lastGrammarSearchRequiredTags, ...lastGrammarSearchWordFilters].join(' + ') || 'All Matched Forms';
            const scopeName = getActiveScopeDisplayName();

            // Precompute English highlighted text and context for all results
            const enrichedResults = lastGrammarSearchAllResults.map(item => {
                let engVerseText = item.engTextOverride || '';
                let verseBlocks = [];
                if (!engVerseText && editor) {
                    verseBlocks = Array.from(editor.querySelectorAll(
                        `div[data-book-num="${item.bookNum}"][data-chapter-num="${item.chapter}"][data-verse-num="${item.verse}"]:not(.lex-chapter-banner)`
                    ));
                    engVerseText = verseBlocks.map(b => (b.textContent || '').trim()).join(' ');
                }

                let matchedEngWords = (item.matchedEngWordsOverride && item.matchedEngWordsOverride.length > 0)
                    ? item.matchedEngWordsOverride
                    : [];
                if (matchedEngWords.length === 0 && item.matchedTokens && item.matchedTokens.length > 0) {
                    if (verseBlocks.length === 0 && engVerseText) {
                        const fakeBlk = document.createElement('div');
                        fakeBlk.textContent = engVerseText;
                        verseBlocks = [fakeBlk];
                    }
                    const fakeOrigDomTokens = item.matchedTokens.map(mt => ({
                        dataset: {
                            gloss: (mt.gloss || '').toLowerCase(),
                            wordIdx: String(mt.wordIdx),
                            totalWords: String(mt.totalWords)
                        }
                    }));
                    const matchedEngCands = findBestEnglishWordsForOriginalTokens(verseBlocks, fakeOrigDomTokens);
                    matchedEngWords = matchedEngCands.map(c => c.word);
                }
                const highlightedEngHtml = engVerseText
                    ? highlightEnglishWordsInHtmlString(engVerseText, matchedEngWords)
                    : '';

                const contextVerses = [];
                const allEngList = (scriptureDataCache.fullVerses && scriptureDataCache.fullVerses.emtv) ? scriptureDataCache.fullVerses.emtv : [];
                for (let cv = Math.max(1, item.verse - 2); cv <= item.verse + 2; cv++) {
                    let cTxt = '';
                    const hitEv = allEngList.find(ev => ev.bookNum === item.bookNum && ev.chapter === item.chapter && ev.verse === cv);
                    if (hitEv) {
                        cTxt = hitEv.text;
                    } else if (editor) {
                        const cBlks = Array.from(editor.querySelectorAll(
                            `div[data-book-num="${item.bookNum}"][data-chapter-num="${item.chapter}"][data-verse-num="${cv}"]:not(.lex-chapter-banner)`
                        ));
                        cTxt = cBlks.map(b => (b.textContent || '').trim()).join(' ');
                    }
                    if (cTxt) contextVerses.push({ v: cv, text: cTxt, isTarget: cv === item.verse });
                }

                return {
                    ...item,
                    highlightedEngHtml,
                    contextVerses
                };
            });

            // Build helper that renders the Book Bar and Cards HTML directly from parent or popout state
            const buildPopoutBookBarAndCardsHtml = (bookFilterVal, exactFormVal, limitVal) => {
                const bookCountsMap = new Map();
                enrichedResults.forEach(r => {
                    if (exactFormVal && (!r.matchedTokens || !r.matchedTokens.some(mt => mt.morphSummary === exactFormVal))) return;
                    const prev = bookCountsMap.get(r.bookNum) || { bookNum: r.bookNum, bookName: r.bookName, count: 0 };
                    prev.count++;
                    bookCountsMap.set(r.bookNum, prev);
                });
                const bookCountsList = Array.from(bookCountsMap.values());
                const filtered = enrichedResults.filter(r => {
                    if (bookFilterVal !== 'all' && String(r.bookNum) !== String(bookFilterVal)) return false;
                    if (exactFormVal) {
                        return r.matchedTokens && r.matchedTokens.some(mt => mt.morphSummary === exactFormVal);
                    }
                    return true;
                });

                const totalAllBooks = bookCountsList.reduce((acc, b) => acc + b.count, 0);
                const bookBarHtml =
                    `<button class="book-btn ${bookFilterVal === 'all' ? 'active' : ''}" onclick="window.filterByBook('all')">All Books (${totalAllBooks})</button>` +
                    bookCountsList.map(bc =>
                        `<button class="book-btn ${String(bookFilterVal) === String(bc.bookNum) ? 'active' : ''}" onclick="window.filterByBook('${bc.bookNum}')">${escapeHtmlText(bc.bookName)} (${bc.count})</button>`
                    ).join('');

                const visible = filtered.slice(0, limitVal);
                const cardsHtml = visible.map((item, cardIdx) => {
                    const chipsHtml = (item.matchedTokens && item.matchedTokens.length > 0)
                        ? item.matchedTokens.slice(0, 8).map((mt, tokIdx) =>
                            `<button type="button" class="word-chip" onclick="window.toggleTokenInspector(${cardIdx}, ${tokIdx})" title="Click to expand full Lexicon definition &amp; Plain-English Grammar Breakdown">` +
                                `<strong style="font-family:serif;font-size:15px;" dir="${item.isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(mt.surface)}</strong>` +
                                (mt.strongs ? `<span style="font-family:monospace;font-size:10px;padding:2px 6px;border-radius:4px;background:#4f46e5;color:#fff;">${escapeHtmlText(mt.strongs)}</span>` : '') +
                                `<span class="morph-pill">${escapeHtmlText(mt.morphSummary)}</span>` +
                                (mt.gloss ? `<span style="font-size:11px;opacity:0.85;">&mdash; ${escapeHtmlText(mt.gloss)}</span>` : '') +
                                `<span style="font-size:10px;opacity:0.7;">&#9660; Details</span>` +
                            `</button>`
                          ).join('')
                        : `<button type="button" class="word-chip" onclick="window.loadOrigTokensForCard(${cardIdx}, ${item.bookNum}, ${item.chapter}, ${item.verse}, ${item.isOt ? 'true' : 'false'})">` +
                            `<span>&#128214; Inspect ${item.isOt ? 'Hebrew (WLC)' : 'Greek (SRGNT)'} Words &amp; Grammar in v.${item.verse}</span>` +
                          `</button>`;

                    const ctxHtml = (item.contextVerses && item.contextVerses.length > 0)
                        ? item.contextVerses.map(cv =>
                            `<div style="padding:6px 10px;border-radius:7px;margin-top:4px;background:${cv.isTarget ? (isDark ? '#451a03' : '#fef3c7') : (isDark ? '#18181b' : '#f8fafc')};border:1px solid ${cv.isTarget ? '#f59e0b' : (isDark ? '#3f3f46' : '#e2e8f0')};font-size:13px;font-family:Georgia,serif;">` +
                                `<strong style="font-family:monospace;font-size:11px;color:#4f46e5;margin-right:6px;">v.${cv.v}:</strong>${escapeHtmlText(cv.text)}` +
                            `</div>`
                          ).join('')
                        : `<div style="font-size:12px;opacity:0.75;padding:6px;">Click "Jump to Verse in Main Window" to load full chapter context.</div>`;

                    const badgeTitle = item.unitLabel || `${item.bookName} ${item.chapter}:${item.verse}`;

                    return `<div class="hit-card" id="popout-card-${cardIdx}">` +
                        `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-bottom:8px;margin-bottom:10px;border-bottom:1px solid ${isDark ? '#3f3f46' : '#f3f4f6'};">` +
                            `<div>` +
                                `<span style="padding:3px 9px;border-radius:6px;background:${item.isOt ? '#0d9488' : '#4f46e5'};color:#fff;font-family:monospace;font-weight:700;font-size:12px;">${escapeHtmlText(badgeTitle)}</span>` +
                                `<span style="font-size:11px;margin-left:8px;opacity:0.7;">${item.isOt ? 'Hebrew OT (WLC)' : 'Greek NT (SRGNT)'}</span>` +
                            `</div>` +
                            `<div style="display:flex;gap:6px;">` +
                                `<button onclick="window.toggleContextDrawer(${cardIdx})" style="padding:5px 10px;border-radius:8px;background:${isDark ? '#18181b' : '#f3f4f6'};color:${isDark ? '#e4e4e7' : '#374151'};border:1px solid ${isDark ? '#3f3f46' : '#d1d5db'};font-size:11px;font-weight:700;cursor:pointer;">+ Context</button>` +
                                `<button onclick="window.jumpToMain(${item.bookNum}, ${item.chapter}, ${item.verse})" style="padding:5px 12px;border-radius:8px;background:#4f46e5;color:#fff;border:none;font-size:12px;font-weight:700;cursor:pointer;">Jump to Verse in Main Window &rarr;</button>` +
                            `</div>` +
                        `</div>` +
                        `<div id="popout-chips-${cardIdx}" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;">${chipsHtml}</div>` +
                        `<div id="inspector-${cardIdx}" class="inspector-drawer" style="display:none;"></div>` +
                        (item.highlightedEngHtml ? `<div style="font-family:Georgia,serif;font-size:15px;line-height:1.6;padding-top:4px;">${item.highlightedEngHtml}</div>` : '') +
                        `<div id="ctx-drawer-${cardIdx}" style="display:none;margin-top:10px;padding-top:8px;border-top:1px dashed ${isDark ? '#3f3f46' : '#cbd5e1'};">` +
                            `<div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#0d9488;margin-bottom:4px;">Surrounding Passage Context</div>` +
                            ctxHtml +
                        `</div>` +
                    `</div>`;
                }).join('');

                const moreHtml = (filtered.length > visible.length)
                    ? `<button onclick="window.showMorePopout()" style="padding:9px 20px;border-radius:10px;background:#4f46e5;color:#fff;border:none;font-size:12px;font-weight:700;cursor:pointer;">Show Next 120 Results (Showing ${visible.length} of ${filtered.length})</button>`
                    : '';

                return { bookBarHtml, cardsHtml, moreHtml, filteredCount: filtered.length, filteredList: filtered };
            };

            const initialRender = buildPopoutBookBarAndCardsHtml(activeGrammarBookFilter, '', activeGrammarDisplayLimit);

            const htmlDoc = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>LexFlow Search Hits — ${escapeHtmlText(queryLabel)}</title>
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 16px 20px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: ${isDark ? '#18181b' : '#f8fafc'};
            color: ${isDark ? '#f4f4f5' : '#111827'};
        }
        mark.sg-theme-word-modal {
            background: #fde68a;
            color: #78350f;
            padding: 1px 5px;
            border-radius: 5px;
            font-weight: 700;
            border: 1px solid #f59e0b;
        }
        .header-box {
            position: sticky;
            top: 0;
            z-index: 30;
            padding: 14px 18px;
            border-radius: 14px;
            background: ${isDark ? 'rgba(24,24,27,0.96)' : 'rgba(255,255,255,0.97)'};
            border: 2px solid ${borderCol};
            margin-bottom: 16px;
            box-shadow: 0 6px 20px rgba(0,0,0,0.1);
            backdrop-filter: blur(12px);
        }
        .book-bar {
            display: flex;
            gap: 6px;
            overflow-x: auto;
            padding-top: 10px;
            margin-top: 10px;
            border-top: 1px solid ${isDark ? '#3f3f46' : '#e5e7eb'};
            padding-bottom: 4px;
        }
        .book-btn {
            padding: 5px 11px;
            border-radius: 8px;
            font-size: 11px;
            font-weight: 700;
            cursor: pointer;
            border: 1px solid ${isDark ? '#3f3f46' : '#d1d5db'};
            white-space: nowrap;
            background: ${isDark ? '#27272a' : '#f3f4f6'};
            color: ${isDark ? '#e4e4e7' : '#374151'};
            transition: all 0.15s ease;
        }
        .book-btn:hover {
            border-color: #4f46e5;
            color: #4f46e5;
        }
        .book-btn.active {
            background: #4f46e5;
            color: #ffffff;
            border-color: #4f46e5;
        }
        .hit-card {
            padding: 14px 16px;
            border-radius: 14px;
            background: ${isDark ? '#27272a' : '#ffffff'};
            border: 1.5px solid ${borderCol};
            margin-bottom: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        }
        .word-chip {
            padding: 7px 11px;
            border-radius: 9px;
            border: 1.5px solid ${isDark ? '#52525b' : '#c7d2fe'};
            background: ${isDark ? '#18181b' : '#eef2ff'};
            color: ${isDark ? '#f4f4f5' : '#1e1b4b'};
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 7px;
            font-size: 12px;
            transition: all 0.15s ease;
            text-align: left;
        }
        .word-chip:hover {
            background: #4f46e5;
            color: #ffffff;
            border-color: #4338ca;
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(79,70,229,0.28);
        }
        .word-chip:hover .morph-pill {
            background: #fef3c7;
            color: #92400e;
        }
        .morph-pill {
            font-size: 11px;
            padding: 2px 7px;
            border-radius: 5px;
            background: ${isDark ? '#451a03' : '#fef3c7'};
            color: ${isDark ? '#fde68a' : '#92400e'};
            font-weight: 700;
        }
        .inspector-drawer {
            margin-top: 10px;
            padding: 14px 16px;
            border-radius: 12px;
            background: ${isDark ? '#18181b' : '#f5f3ff'};
            border: 2px solid #6366f1;
            box-shadow: 0 4px 14px rgba(99,102,241,0.15);
        }
        .grammar-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 8px;
            margin-top: 8px;
        }
        .grammar-tag-box {
            padding: 7px 10px;
            border-radius: 8px;
            background: ${isDark ? '#27272a' : '#ffffff'};
            border: 1px solid ${isDark ? '#3f3f46' : '#fde68a'};
            font-size: 12px;
        }
        .toast-banner {
            display: none;
            margin-top: 8px;
            padding: 6px 12px;
            border-radius: 8px;
            background: #059669;
            color: #fff;
            font-size: 12px;
            font-weight: 700;
        }
    </style>
</head>
<body>
    <div class="header-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
                <strong style="font-size:15px;">LexFlow Search Hits Window</strong>
                <span id="popoutQueryBadge" style="margin-left:10px;padding:3px 10px;border-radius:999px;background:#4f46e5;color:#fff;font-size:12px;font-weight:700;">${escapeHtmlText(queryLabel)}</span>
                <span style="margin-left:6px;font-size:12px;opacity:0.8;">${escapeHtmlText(scopeName)} &bull; <strong id="popoutCountLabel">${initialRender.filteredCount.toLocaleString()}</strong> matching verses</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
                <button id="popoutResetFormFilterBtn" onclick="window.clearExactFormSubfilter()" style="display:none;padding:4px 10px;border-radius:7px;background:#ef4444;color:#fff;border:none;font-size:11px;font-weight:700;cursor:pointer;">Reset Form Filter &times;</button>
                <span style="font-size:11px;opacity:0.75;">Click any word/grammar chip below to view its full Lexicon &amp; Grammar Guide right here!</span>
            </div>
        </div>
        <div id="popoutToastBanner" class="toast-banner"></div>
        <div id="popoutBookBar" class="book-bar">${initialRender.bookBarHtml}</div>
    </div>
    <div id="popoutCardsContainer">${initialRender.cardsHtml}</div>
    <div id="popoutLoadMoreContainer" style="text-align:center;padding:12px 0 28px;">${initialRender.moreHtml}</div>
</body>
</html>`;

            win.document.open();
            win.document.write(htmlDoc);
            win.document.close();

            // Directly wire interactive functions onto the child window from the parent window (zero script-string escaping bugs!)
            let popBookFilter = activeGrammarBookFilter;
            let popExactFormFilter = '';
            let popLimit = activeGrammarDisplayLimit;
            let currentFilteredSlice = initialRender.filteredList;

            const showPopoutToast = (msg) => {
                const el = win.document.getElementById('popoutToastBanner');
                if (!el) return;
                el.textContent = msg;
                el.style.display = 'block';
                setTimeout(() => { el.style.display = 'none'; }, 3500);
            };

            const refreshPopoutDom = () => {
                const rendered = buildPopoutBookBarAndCardsHtml(popBookFilter, popExactFormFilter, popLimit);
                currentFilteredSlice = rendered.filteredList;
                const bb = win.document.getElementById('popoutBookBar');
                const cc = win.document.getElementById('popoutCardsContainer');
                const mc = win.document.getElementById('popoutLoadMoreContainer');
                const cl = win.document.getElementById('popoutCountLabel');
                if (bb) bb.innerHTML = rendered.bookBarHtml;
                if (cc) cc.innerHTML = rendered.cardsHtml;
                if (mc) mc.innerHTML = rendered.moreHtml;
                if (cl) cl.textContent = rendered.filteredCount.toLocaleString();
            };

            win.filterByBook = (bookNumOrAll) => {
                popBookFilter = String(bookNumOrAll);
                popLimit = 100;
                activeGrammarBookFilter = bookNumOrAll;
                refreshPopoutDom();
            };

            win.showMorePopout = () => {
                popLimit += 120;
                refreshPopoutDom();
            };

            win.filterByExactMorph = (morphSummary) => {
                popExactFormFilter = morphSummary;
                popLimit = 100;
                const resetBtn = win.document.getElementById('popoutResetFormFilterBtn');
                if (resetBtn) resetBtn.style.display = 'inline-block';
                const qBadge = win.document.getElementById('popoutQueryBadge');
                if (qBadge) qBadge.textContent = morphSummary;
                refreshPopoutDom();
                showPopoutToast('Filtered hits to exact form: ' + morphSummary);
            };

            win.clearExactFormSubfilter = () => {
                popExactFormFilter = '';
                const resetBtn = win.document.getElementById('popoutResetFormFilterBtn');
                if (resetBtn) resetBtn.style.display = 'none';
                const qBadge = win.document.getElementById('popoutQueryBadge');
                if (qBadge) qBadge.textContent = queryLabel;
                refreshPopoutDom();
            };

            win.toggleContextDrawer = (cardIdx) => {
                const el = win.document.getElementById('ctx-drawer-' + cardIdx);
                if (!el) return;
                el.style.display = (el.style.display === 'none') ? 'block' : 'none';
            };

            win.jumpToMain = (bookNum, chapter, verse) => {
                jumpFromDetachedWindow(bookNum, chapter, verse);
                const bObj = bibleBooksList.find(b => b.num === bookNum);
                showPopoutToast(`✓ Main Workspace scrolled to ${bObj ? bObj.name : 'Book'} ${chapter}:${verse}!`);
            };

            win.speakPopoutWord = (surface, translit, isOt) => {
                pronounceOriginalWord(surface, translit, isOt);
            };

            win.loadOrigTokensForCard = async (cardIdx, bookNum, chapter, verse, isOt) => {
                const chipsEl = win.document.getElementById('popout-chips-' + cardIdx);
                if (chipsEl) chipsEl.innerHTML = '<span style="font-size:12px;opacity:0.75;">Loading Greek/Hebrew tokens...</span>';
                ensureLexiconLookupMaps();
                let rawToks = [];
                if (isOt) {
                    await fetchHebrewChapterFast(bookNum, chapter);
                    const vKey = `${bookNum}_${chapter}_${verse}`;
                    if (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey)) {
                        rawToks = scriptureDataCache.wlcVerseTokensMap.get(vKey);
                    }
                } else {
                    const toks = await getSrgntTokensForSingleVerse(bookNum, chapter, verse);
                    if (toks && toks.length > 0) rawToks = toks;
                }
                const targetItem = currentFilteredSlice[cardIdx];
                if (!targetItem || !rawToks || rawToks.length === 0) return;

                targetItem.matchedTokens = rawToks.slice(0, 14).map((rt, tIdx) => {
                    const morphInfo = analyzeTokenMorphology(rt, isOt);
                    const sCode = morphInfo.resolved.strongs || rt.strongs || '';
                    let rawLexItem = null;
                    if (sCode) {
                        if (isOt && typeof strongsHebrewDictionary !== 'undefined') rawLexItem = strongsHebrewDictionary[sCode];
                        else if (!isOt && typeof strongsGreekDictionary !== 'undefined') rawLexItem = strongsGreekDictionary[sCode];
                    }
                    return {
                        surface: rt.surface,
                        lemma: morphInfo.resolved.lemma || rt.surface,
                        strongs: sCode,
                        translit: morphInfo.resolved.translit || (rawLexItem ? (rawLexItem.translit || rawLexItem.xlit || '') : ''),
                        gloss: (morphInfo.resolved.gloss || '').split(';').slice(0, 2).join('; ').slice(0, 80),
                        fullGloss: morphInfo.resolved.gloss || '',
                        strongsDef: rawLexItem ? (rawLexItem.strongs_def || '') : (morphInfo.resolved.gloss || ''),
                        kjvDef: rawLexItem ? ((rawLexItem.kjv_def || '').replace(/^:\s*--+/, '').trim()) : '',
                        derivation: rawLexItem ? (rawLexItem.derivation || '') : '',
                        morphSummary: morphInfo.summary
                    };
                });

                if (chipsEl) {
                    chipsEl.innerHTML = targetItem.matchedTokens.map((mt, tokIdx) =>
                        `<button type="button" class="word-chip" onclick="window.toggleTokenInspector(${cardIdx}, ${tokIdx})">` +
                            `<strong style="font-family:serif;font-size:15px;" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(mt.surface)}</strong>` +
                            (mt.strongs ? `<span style="font-family:monospace;font-size:10px;padding:2px 6px;border-radius:4px;background:#4f46e5;color:#fff;">${escapeHtmlText(mt.strongs)}</span>` : '') +
                            `<span class="morph-pill">${escapeHtmlText(mt.morphSummary)}</span>` +
                            (mt.gloss ? `<span style="font-size:11px;opacity:0.85;">&mdash; ${escapeHtmlText(mt.gloss)}</span>` : '') +
                            `<span style="font-size:10px;opacity:0.7;">&#9660; Details</span>` +
                        `</button>`
                    ).join('');
                }
            };

            win.toggleTokenInspector = (cardIdx, tokIdx) => {
                const drawer = win.document.getElementById('inspector-' + cardIdx);
                if (!drawer) return;
                const item = currentFilteredSlice[cardIdx];
                if (!item || !item.matchedTokens || !item.matchedTokens[tokIdx]) return;
                const mt = item.matchedTokens[tokIdx];

                const key = `${cardIdx}_${tokIdx}`;
                if (drawer.style.display === 'block' && drawer.dataset.activeKey === key) {
                    drawer.style.display = 'none';
                    drawer.dataset.activeKey = '';
                    return;
                }
                drawer.dataset.activeKey = key;
                drawer.style.display = 'block';

                const parts = (mt.morphSummary || '').split(',').map(s => s.trim()).filter(Boolean);
                const grammarTagsHtml = parts.map(p => {
                    const desc = plainEnglishGrammarExplanations[p] || 'Grammatical form tag';
                    return `<div class="grammar-tag-box"><strong style="color:#d97706;">${escapeHtmlText(p)}:</strong> <span>${escapeHtmlText(desc)}</span></div>`;
                }).join('');

                const safeSurf = (mt.surface || '').replace(/'/g, "\\'");
                const safeTrans = (mt.translit || '').replace(/'/g, "\\'");
                const safeMorph = (mt.morphSummary || '').replace(/'/g, "\\'");
                const lexHeading = item.isOt ? 'BDB / Strongs Hebrew Definition:' : 'Thayers / Strongs Greek Definition:';

                drawer.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-bottom:10px;border-bottom:1px solid ${isDark ? '#3f3f46' : '#c7d2fe'};">
                        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
                            <strong style="font-family:serif;font-size:22px;" dir="${item.isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(mt.surface)}</strong>
                            <span style="font-size:12px;opacity:0.8;">(Root: <strong style="font-family:serif;font-size:15px;">${escapeHtmlText(mt.lemma || mt.surface)}</strong>)</span>
                            ${mt.translit ? `<span style="padding:2px 8px;border-radius:6px;background:#f3e8ff;color:#6b21a8;font-family:monospace;font-size:12px;font-weight:700;">${escapeHtmlText(mt.translit)}</span>` : ''}
                            ${mt.strongs ? `<span style="padding:2px 8px;border-radius:6px;background:#4f46e5;color:#fff;font-family:monospace;font-size:12px;font-weight:700;">${escapeHtmlText(mt.strongs)}</span>` : ''}
                            <button onclick="window.speakPopoutWord('${safeSurf}', '${safeTrans}', ${item.isOt ? 'true' : 'false'})" style="padding:4px 10px;border-radius:999px;background:#4f46e5;color:#fff;border:none;font-size:11px;font-weight:700;cursor:pointer;">&#128266; Pronounce</button>
                        </div>
                        <button onclick="document.getElementById('inspector-${cardIdx}').style.display='none'" style="background:none;border:none;color:#ef4444;font-weight:700;cursor:pointer;font-size:12px;">&#10005; Close</button>
                    </div>
                    <div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:${isDark ? '#27272a' : '#ffffff'};border:1px solid ${isDark ? '#3f3f46' : '#e0e7ff'};font-size:13px;line-height:1.55;">
                        <div><strong style="color:#4f46e5;">${lexHeading}</strong> ${escapeHtmlText(mt.strongsDef || mt.fullGloss || mt.gloss || 'See full lexicon entry.')}</div>
                        ${mt.kjvDef ? `<div style="margin-top:5px;opacity:0.9;"><strong>English Translations:</strong> ${escapeHtmlText(mt.kjvDef)}</div>` : ''}
                        ${mt.derivation ? `<div style="margin-top:5px;opacity:0.8;font-size:12px;"><strong>Derivation / Root:</strong> ${escapeHtmlText(mt.derivation)}</div>` : ''}
                    </div>
                    <div style="margin-top:10px;">
                        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#d97706;">Plain-English Grammar Breakdown (${escapeHtmlText(mt.morphSummary)})</div>
                        <div class="grammar-grid">${grammarTagsHtml}</div>
                    </div>
                    <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;">
                        <button onclick="window.filterByExactMorph('${safeMorph}')" style="padding:6px 12px;border-radius:8px;background:#d97706;color:#fff;border:none;font-size:12px;font-weight:700;cursor:pointer;">&#128269; Filter Hits to Exact Form: "${escapeHtmlText(mt.morphSummary)}"</button>
                        <button onclick="window.toggleContextDrawer(${cardIdx})" style="padding:6px 12px;border-radius:8px;background:#0d9488;color:#fff;border:none;font-size:12px;font-weight:700;cursor:pointer;">&#128214; View Surrounding Verses in Context</button>
                        <button onclick="window.jumpToMain(${item.bookNum}, ${item.chapter}, ${item.verse})" style="padding:6px 12px;border-radius:8px;background:#4f46e5;color:#fff;border:none;font-size:12px;font-weight:700;cursor:pointer;">Jump to ${escapeHtmlText(item.bookName)} ${item.chapter}:${item.verse} in Main Window &rarr;</button>
                    </div>
                `;
            };
        }

        // Initial synchronous restore from window.name or localStorage (prevents any color/theme loss on reload!)
        (() => {
            const winBundle = readWindowNameProfileBackup();
            let savedBundle = winBundle;
            if (!savedBundle) {
                try {
                    const rawUniv = localStorage.getItem('lexflow_universal_profile_v1');
                    if (rawUniv) savedBundle = JSON.parse(rawUniv);
                } catch (e) {}
            }

            // 1. Light Theme by default unless explicitly saved as 'dark'
            const themePref = (savedBundle && savedBundle.settings && savedBundle.settings.theme)
                || localStorage.getItem('lexflow_theme_v2')
                || 'light';
            if (themePref === 'dark') {
                document.documentElement.classList.add('dark');
                const themeIcon = document.getElementById('themeIcon');
                if (themeIcon) themeIcon.className = "fa-solid fa-moon text-indigo-400 w-4 text-center";
            } else {
                document.documentElement.classList.remove('dark');
                const themeIcon = document.getElementById('themeIcon');
                if (themeIcon) themeIcon.className = "fa-solid fa-sun text-amber-500 w-4 text-center";
            }

            // 2. Restore saved Border Color (defaults to Blue #3b82f6)
            const savedBorder = (savedBundle && savedBundle.settings && savedBundle.settings.borderColor)
                || localStorage.getItem('lexflow_border_color')
                || '#3b82f6';
            setAppBorderColor(savedBorder, false);

            // 3. Text Flow, Lines & Labels collapsed/hidden by default unless user explicitly saved 'false'
            const tfHiddenPref = (savedBundle && savedBundle.settings && typeof savedBundle.settings.isTextFlowHidden === 'boolean')
                ? savedBundle.settings.isTextFlowHidden
                : (localStorage.getItem('lexflow_text_flow_hidden') !== null ? localStorage.getItem('lexflow_text_flow_hidden') === 'true' : true);
            toggleTextFlowVisibility(!tfHiddenPref, false);

            // 3b. Subordinate Hover Focus OFF by default unless user explicitly turned it on via lexflow_sub_focus_v2
            isSubordinateHoverFocusEnabled = localStorage.getItem('lexflow_sub_focus_v2') === 'true';
            if (typeof syncSubordinateHoverUI === 'function') syncSubordinateHoverUI();

            const floatPill = document.getElementById('floatingSubFocusLockPill');
            if (floatPill) {
                floatPill.addEventListener('mouseenter', () => {
                    if (subFocusClearTimer) {
                        clearTimeout(subFocusClearTimer);
                        subFocusClearTimer = null;
                    }
                });
            }

            // 4. Initialize SQLite Relational Database (sql.js) & Single Sign-In Account Sync
            setTimeout(() => {
                if (typeof initLexFlowSqlDatabase === 'function') {
                    initLexFlowSqlDatabase();
                }
            }, 120);
        })();

	/* =========================================================================
           SEMANTIC TRANSLATION MOSAIC (2D PROPORTIONAL SLICED BOX TREEMAP)
           Shows how any Greek (SRGNT) or Hebrew (WLC) word is translated into English
           across the active Bible version, with clickable tiles & verse drill-down!
           ========================================================================= */

        let currentMosaicState = null;

        function ensureTranslationMosaicModalExists() {
            if (document.getElementById('translationMosaicModal')) return;
            const modalHtml = `
                <div id="translationMosaicModal" class="fixed inset-0 z-[585] bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 hidden">
                    <div class="glass-panel w-full max-w-6xl h-[92vh] flex flex-col relative overflow-hidden">
                        <!-- Header -->
                        <div class="px-5 py-3.5 bg-gradient-to-r from-indigo-50/95 via-white/95 to-teal-50/95 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-b border-indigo-200/80 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-3 shrink-0">
                            <div class="flex items-center space-x-3">
                                <div class="p-2 rounded-xl text-white shadow-sm" style="background: linear-gradient(135deg, #4f46e5, #0d9488);">
                                    <i class="fa-solid fa-table-cells-large text-sm"></i>
                                </div>
                                <div>
                                    <div class="flex items-center flex-wrap gap-2">
                                        <h3 id="mosaicModalTitle" class="text-base font-bold text-gray-900 dark:text-white">Semantic Translation Mosaic</h3>
                                        <span id="mosaicTotalHitsBadge" class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700">0 occurrences</span>
                                        <span id="mosaicActiveVersionBadge" class="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800">BSB</span>
                                    </div>
                                    <p id="mosaicModalSubtitle" class="text-xs text-gray-600 dark:text-gray-300 mt-0.5">Proportional 2D Sliced Box showing every English word used to translate this original root • Click any slice to inspect its verses</p>
                                </div>
                            </div>
                            <div class="flex items-center flex-wrap gap-2">
                                <!-- Quick Search Any Root or Strong's Inside Mosaic -->
                                <div class="flex items-center bg-white/90 dark:bg-zinc-800 rounded-xl px-2.5 py-1 border border-gray-300 dark:border-zinc-700 space-x-1.5">
                                    <i class="fa-solid fa-magnifying-glass text-indigo-500 text-xs"></i>
                                    <input type="text" id="mosaicDirectLookupInput" placeholder="Strong's or Greek/Heb (e.g. G25, H2617, λόγος)..."
                                           onkeydown="if(event.key==='Enter'){ event.preventDefault(); runDirectMosaicLookupFromInput(); }"
                                           class="select-text bg-transparent text-xs font-semibold text-gray-800 dark:text-gray-100 outline-none w-44 sm:w-52">
                                    <button type="button" onclick="runDirectMosaicLookupFromInput()" class="px-2 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition cursor-pointer">Slice</button>
                                </div>
                                <button type="button" id="mosaicOpenLexiconBtn" class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5">
                                    <i class="fa-solid fa-book-open text-xs"></i>
                                    <span>Lexicon</span>
                                </button>
                                <button type="button" onclick="closeTranslationMosaicModal()" class="text-gray-400 hover:text-red-500 dark:hover:text-gray-200 text-lg font-bold px-2 py-0.5 rounded transition cursor-pointer" title="Close Translation Mosaic (Esc)">
                                    <i class="fa-solid fa-xmark"></i>
                                </button>
                            </div>
                        </div>

                        <!-- Scrollable Body: 1. Proportional Sliced Box (2D Treemap) + Spectrum Bar -> 2. Filtered Verses Concordance -->
                        <div class="flex-1 p-4 sm:p-5 overflow-y-auto custom-scrollbar space-y-4 bg-gray-50/70 dark:bg-zinc-900/70">
                            <!-- 1. SLICED BOX CONTAINER -->
                            <div id="mosaicTreemapContainer" class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm space-y-3">
                            </div>

                            <!-- 2. CLICKED SLICE VERSE CONCORDANCE LIST -->
                            <div id="mosaicVersesDrilldownContainer" class="space-y-2.5">
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', modalHtml);
        }

        function closeTranslationMosaicModal() {
            const modal = document.getElementById('translationMosaicModal');
            if (modal) modal.classList.add('hidden');
        }

        async function runDirectMosaicLookupFromInput() {
            const inp = document.getElementById('mosaicDirectLookupInput');
            if (!inp || !inp.value.trim()) return;
            const q = inp.value.trim();
            ensureLexiconLookupMaps();

            // Check if Strong's number (G#### or H####)
            const sMatch = q.match(/^([GHgh])0*(\d{1,4})$/);
            if (sMatch) {
                const prefix = sMatch[1].toUpperCase();
                const code = prefix + sMatch[2];
                const isOt = (prefix === 'H');
                const dict = isOt
                    ? (typeof strongsHebrewDictionary !== 'undefined' ? strongsHebrewDictionary[code] : null)
                    : (typeof strongsGreekDictionary !== 'undefined' ? strongsGreekDictionary[code] : null);
                const lemma = dict ? (dict.lemma || code) : code;
                await openTranslationMosaicModal({ strongs: code, lemma, surface: lemma, isOt });
                return;
            }

            // Check if Hebrew or Greek script
            if (/[\u0590-\u05FF]/.test(q)) {
                const res = resolveHebrewSurfaceWord(q, '');
                await openTranslationMosaicModal({
                    strongs: res.strongs || '',
                    lemma: res.lemma || q,
                    surface: q,
                    isOt: true
                });
                return;
            }
            if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(q)) {
                const res = resolveGreekSurfaceWord(q, q, '');
                await openTranslationMosaicModal({
                    strongs: res.strongs || '',
                    lemma: res.lemma || q,
                    surface: q,
                    isOt: false
                });
                return;
            }

            // Otherwise search English / transliteration in Strong's dictionaries
            const low = q.toLowerCase();
            if (typeof strictConstructConceptLexemes !== 'undefined' && strictConstructConceptLexemes[low]) {
                const cfg = strictConstructConceptLexemes[low];
                const code = cfg.strongs[0];
                const isOt = code.startsWith('H');
                await openTranslationMosaicModal({ strongs: code, lemma: cfg.lemmas[0] || q, surface: q, isOt });
                return;
            }
            if (greekByNormLemmaMap) {
                for (const [k, obj] of greekByNormLemmaMap.entries()) {
                    if (k.startsWith('G') && (obj.translit.toLowerCase() === low || obj.kjvGlossLower.includes(low))) {
                        await openTranslationMosaicModal({ strongs: obj.strongs, lemma: obj.lemma, surface: obj.lemma, isOt: false });
                        return;
                    }
                }
            }
        }

        // Binary-Tree 2D Squarified Treemap Layout Algorithm:
        //Recursively partitions a [0..100]% x [0..100]% box into crisp proportional rectangles!
        function computeSlicedBoxTreemapLayout(items, x = 0, y = 0, w = 100, h = 100) {
            if (!items || items.length === 0) return [];
            if (items.length === 1) {
                return [{ ...items[0], x, y, w, h }];
            }
            const total = items.reduce((acc, it) => acc + it.count, 0);
            if (total <= 0) return [];

            let halfSum = 0;
            let splitIdx = 0;
            for (let i = 0; i < items.length - 1; i++) {
                halfSum += items[i].count;
                splitIdx = i + 1;
                if (halfSum >= total * 0.45) break;
            }

            const leftItems = items.slice(0, splitIdx);
            const rightItems = items.slice(splitIdx);
            const leftRatio = halfSum / total;

            // Split horizontally (left/right) if box is wider than tall, or vertically (top/bottom) if taller than wide
            if (w >= h) {
                const w1 = w * leftRatio;
                return [
                    ...computeSlicedBoxTreemapLayout(leftItems, x, y, w1, h),
                    ...computeSlicedBoxTreemapLayout(rightItems, x + w1, y, w - w1, h)
                ];
            } else {
                const h1 = h * leftRatio;
                return [
                    ...computeSlicedBoxTreemapLayout(leftItems, x, y, w, h1),
                    ...computeSlicedBoxTreemapLayout(rightItems, x, y + h1, w, h - h1)
                ];
            }
        }

        const mosaicSlicePalette = [
            { bg: 'linear-gradient(135deg, #4f46e5, #4338ca)', border: '#6366f1', text: '#ffffff', pillBg: '#eef2ff', pillText: '#4338ca' },
            { bg: 'linear-gradient(135deg, #0d9488, #0f766e)', border: '#14b8a6', text: '#ffffff', pillBg: '#f0fdfa', pillText: '#0f766e' },
            { bg: 'linear-gradient(135deg, #0284c7, #0369a1)', border: '#38bdf8', text: '#ffffff', pillBg: '#f0f9ff', pillText: '#0369a1' },
            { bg: 'linear-gradient(135deg, #7c3aed, #6d28d9)', border: '#a78bfa', text: '#ffffff', pillBg: '#f5f3ff', pillText: '#6d28d9' },
            { bg: 'linear-gradient(135deg, #d97706, #b45309)', border: '#fbbf24', text: '#ffffff', pillBg: '#fffbeb', pillText: '#b45309' },
            { bg: 'linear-gradient(135deg, #059669, #047857)', border: '#34d399', text: '#ffffff', pillBg: '#ecfdf5', pillText: '#047857' },
            { bg: 'linear-gradient(135deg, #e11d48, #be123c)', border: '#fb7185', text: '#ffffff', pillBg: '#fff1f2', pillText: '#be123c' },
            { bg: 'linear-gradient(135deg, #2563eb, #1d4ed8)', border: '#60a5fa', text: '#ffffff', pillBg: '#eff6ff', pillText: '#1d4ed8' },
            { bg: 'linear-gradient(135deg, #9333ea, #7e22ce)', border: '#c084fc', text: '#ffffff', pillBg: '#faf5ff', pillText: '#7e22ce' },
            { bg: 'linear-gradient(135deg, #ea580c, #c2410c)', border: '#fb923c', text: '#ffffff', pillBg: '#fff7ed', pillText: '#c2410c' },
            { bg: 'linear-gradient(135deg, #475569, #334155)', border: '#94a3b8', text: '#ffffff', pillBg: '#f1f5f9', pillText: '#334155' }
        ];

        function findBestEnglishRenderingInVerseForToken(engVerseText, tokIdx, totalToks, glossTermsSet, kjvPrimaryTermsSet, isOt) {
            if (!engVerseText) return '(untranslated / idiom)';
            const rawWords = engVerseText.split(/\s+/).filter(Boolean);
            if (rawWords.length === 0) return '(untranslated / idiom)';

            const relPos = totalToks > 1 ? (tokIdx / (totalToks - 1)) : 0.5;
            const strictStopWords = new Set([
                'the', 'and', 'of', 'to', 'in', 'a', 'an', 'that', 'for', 'with', 'on', 'as', 'at', 'by', 'from',
                'is', 'was', 'are', 'were', 'be', 'been', 'will', 'shall', 'have', 'has', 'had', 'do', 'does', 'did',
                'not', 'no', 'but', 'or', 'if', 'when', 'who', 'whom', 'which', 'what', 'this', 'these', 'those',
                'he', 'him', 'his', 'she', 'her', 'it', 'its', 'they', 'them', 'their', 'we', 'us', 'our', 'you', 'your', 'i', 'me', 'my'
            ]);

            let bestWordDisplay = '';
            let bestWordKey = '';
            let bestScore = -1;

            for (let i = 0; i < rawWords.length; i++) {
                const cleanW = rawWords[i].replace(/^[^a-zA-Z0-9’']+|[^a-zA-Z0-9’']+$/g, '');
                const lowW = cleanW.toLowerCase().replace(/[^a-z]/g, '');
                if (lowW.length < 2) continue;

                const engRelPos = rawWords.length > 1 ? (i / (rawWords.length - 1)) : 0.5;
                const posProx = 1 - Math.abs(engRelPos - relPos);
                const wordStems = getEnglishSearchTerms(lowW);

                let score = 0;
                const isStop = strictStopWords.has(lowW);

                // Priority 1: Exact or stem match in KJV / Primary Lexicon Glosses
                if (kjvPrimaryTermsSet.has(lowW) || wordStems.some(s => kjvPrimaryTermsSet.has(s))) {
                    score = (isStop ? 90 : 350) + (posProx * 60);
                }
                // Priority 2: Match in broader Strong's / BDB / Thayer's definition terms
                else if (glossTermsSet.has(lowW) || wordStems.some(s => glossTermsSet.has(s))) {
                    score = (isStop ? 60 : 210) + (posProx * 50);
                }

                if (score > bestScore) {
                    bestScore = score;
                    bestWordDisplay = cleanW.toLowerCase();
                    bestWordKey = lowW;
                }
            }

            if (bestScore > 0 && bestWordKey) {
                return bestWordDisplay;
            }

            // Fallback: nearest non-stopword content word at the proportional verse position
            const approxIdx = Math.min(rawWords.length - 1, Math.max(0, Math.round(relPos * (rawWords.length - 1))));
            for (let d = 0; d <= 3; d++) {
                for (const candIdx of [approxIdx + d, approxIdx - d]) {
                    if (candIdx >= 0 && candIdx < rawWords.length) {
                        const cw = rawWords[candIdx].replace(/^[^a-zA-Z0-9’']+|[^a-zA-Z0-9’']+$/g, '').toLowerCase();
                        if (cw.length >= 3 && !strictStopWords.has(cw)) {
                            return cw;
                        }
                    }
                }
            }
            return '(contextual / phrase)';
        }

        async function openTranslationMosaicModal(wordInput) {
            ensureTranslationMosaicModalExists();
            ensureLexiconLookupMaps();

            const modal = document.getElementById('translationMosaicModal');
            const treemapBox = document.getElementById('mosaicTreemapContainer');
            const drilldownBox = document.getElementById('mosaicVersesDrilldownContainer');
            const titleEl = document.getElementById('mosaicModalTitle');
            const badgeEl = document.getElementById('mosaicTotalHitsBadge');
            const verBadgeEl = document.getElementById('mosaicActiveVersionBadge');
            const lexBtn = document.getElementById('mosaicOpenLexiconBtn');

            if (!modal || !treemapBox || !drilldownBox) return;
            if (modal.parentElement !== document.body) document.body.appendChild(modal);
            modal.style.setProperty('z-index', '2147483560', 'important');
            if (!modal.dataset.lfBackdropBound) {
                modal.dataset.lfBackdropBound = '1';
                modal.addEventListener('click', (ev) => {
                    if (ev.target === modal) closeTranslationMosaicModal();
                });
            }
            modal.classList.remove('hidden');

            let strongs = (wordInput && wordInput.strongs) ? String(wordInput.strongs).toUpperCase() : '';
            let lemma = (wordInput && wordInput.lemma) ? wordInput.lemma : ((wordInput && wordInput.surface) || '');
            const surface = (wordInput && wordInput.surface) || lemma;
            const isOt = (wordInput && typeof wordInput.isOt === 'boolean')
                ? wordInput.isOt
                : (strongs.startsWith('H') || /[\u0590-\u05FF]/.test(lemma || surface));

            // Resolve Strong's & Lemma if only surface/lemma was passed
            if (!strongs || !lemma) {
                const resolved = isOt
                    ? resolveHebrewSurfaceWord(surface || lemma, strongs)
                    : resolveGreekSurfaceWord(surface || lemma, lemma, strongs);
                if (resolved) {
                    if (!strongs && resolved.strongs) strongs = resolved.strongs.toUpperCase();
                    if (!lemma && resolved.lemma) lemma = resolved.lemma;
                }
            }

            const dictObj = isOt
                ? (strongs && typeof strongsHebrewDictionary !== 'undefined' ? strongsHebrewDictionary[strongs] : null)
                : (strongs && typeof strongsGreekDictionary !== 'undefined' ? strongsGreekDictionary[strongs] : null);

            if (dictObj && dictObj.lemma) lemma = dictObj.lemma;
            const translit = dictObj ? (dictObj.translit || dictObj.xlit || '') : '';
            const kjvDefRaw = dictObj ? ((dictObj.kjv_def || '').replace(/^:\s*--+/, '').trim()) : '';
            const strongsDefRaw = dictObj ? (dictObj.strongs_def || '') : '';

            const activeVerLabel = currentOtVersionSlug || 'BSB';
            if (verBadgeEl) verBadgeEl.textContent = `${activeVerLabel} English`;
            if (titleEl) {
                titleEl.innerHTML = `
                    <span class="font-serif text-xl font-bold mr-1.5" dir="${isOt ? 'rtl' : 'ltr'}">${escapeHtmlText(lemma || surface)}</span>
                    ${translit ? `<span class="text-xs italic font-normal text-gray-500 dark:text-gray-400 mr-1">(${escapeHtmlText(translit)})</span>` : ''}
                    ${strongs ? `<span class="px-2 py-0.5 text-xs font-mono font-bold rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">${escapeHtmlText(strongs)}</span>` : ''}
                `;
            }
            if (lexBtn) {
                lexBtn.onclick = () => {
                    closeTranslationMosaicModal();
                    if (isOt) openBdbModal(strongs || lemma || surface);
                    else openThayersModal(strongs || lemma || surface);
                };
            }

            treemapBox.innerHTML = `<div class="p-8 text-center text-xs text-gray-500 dark:text-gray-400"><i class="fa-solid fa-spinner fa-spin mr-2 text-indigo-500"></i>Scanning ${isOt ? 'Hebrew Old Testament (WLC)' : 'Greek New Testament (SRGNT)'} &amp; building proportional Translation Mosaic for <strong>${escapeHtmlText(lemma || strongs)}</strong>...</div>`;
            drilldownBox.innerHTML = '';

            // Build gloss word sets for accurate English word alignment in each verse
            const kjvPrimaryTermsSet = new Set();
            const glossTermsSet = new Set();
            const stopSet = new Set([
                'the', 'and', 'to', 'of', 'in', 'a', 'an', 'for', 'with', 'that', 'is', 'was', 'be', 'by', 'or', 'as', 'at',
                'from', 'on', 'into', 'out', 'up', 'so', 'it', 'its', 'this', 'which', 'while', 'thus', 'also', 'more', 'most',
                'very', 'other', 'another', 'such', 'some', 'any', 'one', 'two', 'used', 'use', 'sense', 'meaning', 'means',
                'denotes', 'denoting', 'implying', 'expressing', 'application', 'widest', 'different', 'reflexive', 'utterly',
                'properly', 'literally', 'figuratively', 'generally', 'especially', 'specifically', 'usually', 'commonly',
                'often', 'sometimes', 'probably', 'perhaps', 'apparently', 'strictly', 'broadly', 'chiefly', 'mostly',
                'idiom', 'compare', 'primary', 'verb', 'noun', 'adjective', 'adverb', 'preposition', 'conjunction',
                'particle', 'pronoun', 'active', 'passive', 'middle', 'position', 'posture', 'action', 'state', 'manner',
                'person', 'thing', 'something', 'someone', 'anything', 'greek', 'hebrew', 'chaldee', 'aramaic', 'latin',
                'english', 'etc', 'viz', 'cf'
            ]);

            // Iteratively strip nested parentheses/braces/brackets & Strong's cross-refs so commentary notes never leak into glosses
            const stripNestedCommentary = (raw) => {
                let out = String(raw || '');
                let prev;
                let guard = 0;
                do {
                    prev = out;
                    out = out.replace(/\([^()]*\)/g, ' ').replace(/\{[^{}]*\}/g, ' ').replace(/\[[^\[\]]*\]/g, ' ');
                } while (out !== prev && ++guard < 8);
                return out.replace(/[(){}\[\]]/g, ' ').replace(/\b[gh]\d+\b/gi, ' ');
            };

            const addCleanGlossWord = (targetSet, w) => {
                if (w.length < 2 || stopSet.has(w)) return;
                targetSet.add(w);
                getEnglishSearchTerms(w).forEach(st => {
                    if (st && st.length >= 2 && !stopSet.has(st)) targetSet.add(st);
                });
            };

            stripNestedCommentary(kjvDefRaw).toLowerCase().split(/[^a-z]+/).forEach(w => addCleanGlossWord(kjvPrimaryTermsSet, w));
            stripNestedCommentary(kjvDefRaw + ' ' + strongsDefRaw).toLowerCase().split(/[^a-z]+/).forEach(w => addCleanGlossWord(glossTermsSet, w));

            // Modern BSB equivalents not listed verbatim in 1890 KJV Strong's glosses
            const mosaicModernBsbAliases = {
                'G5087': {
                    primary: ['serve', 'serves', 'served', 'resolve', 'resolved', 'resolving', 'place', 'placed', 'placing', 'assign', 'assigned', 'destine', 'destined', 'establish', 'established', 'kneel', 'knelt', 'kneeling'],
                    secondary: ['falling', 'knees']
                }
            };
            if (strongs && mosaicModernBsbAliases[strongs]) {
                const aliasCfg = mosaicModernBsbAliases[strongs];
                (aliasCfg.primary || []).forEach(w => {
                    addCleanGlossWord(kjvPrimaryTermsSet, w);
                    addCleanGlossWord(glossTermsSet, w);
                });
                (aliasCfg.secondary || []).forEach(w => addCleanGlossWord(glossTermsSet, w));
            }
            if (typeof strictConstructConceptLexemes !== 'undefined') {
                Object.values(strictConstructConceptLexemes).forEach(cfg => {
                    if (strongs && cfg.strongs.includes(strongs)) {
                        cfg.engForms.forEach(ef => {
                            kjvPrimaryTermsSet.add(ef);
                            glossTermsSet.add(ef);
                        });
                    }
                });
            }

            // Load English verses & Original Testament verses
            const allEngVerses = await getFullCorpusVerses('emtv', true);
            const engMap = new Map();
            allEngVerses.forEach(ev => {
                engMap.set(`${ev.bookNum}_${ev.chapter}_${ev.verse}`, ev.text);
            });

            const normTargetLemma = isOt ? normalizeHebrewConsonants(lemma || surface) : normalizeGreekWord(lemma || surface);
            const matchingVerseHits = [];

            if (!isOt) {
                // Scan all 27 Greek NT Books
                const ntNums = [];
                for (let b = 40; b <= 66; b++) ntNums.push(b);
                const ntBooks = await Promise.all(ntNums.map(b => fetchGreekNtBookVerses(b)));
                ntBooks.forEach(bv => {
                    if (!Array.isArray(bv)) return;
                    bv.forEach(v => {
                        const vKey = `${v.bookNum}_${v.chapter}_${v.verse}`;
                        const toks = (scriptureDataCache.srgntVerseTokensMap && scriptureDataCache.srgntVerseTokensMap.has(vKey))
                            ? scriptureDataCache.srgntVerseTokensMap.get(vKey)
                            : [];
                        toks.forEach((tok, tIdx) => {
                            const tStrong = (tok.strongs || '').toUpperCase();
                            const tLem = normalizeGreekWord(tok.lemma || tok.surface || '');
                            let isHit = false;
                            if (strongs && tStrong === strongs) isHit = true;
                            else if (normTargetLemma && tLem === normTargetLemma) isHit = true;
                            else if (strongs && !tStrong && tLem) {
                                const res = resolveGreekSurfaceWord(tok.surface || '', tok.lemma || '', '');
                                if (res && res.strongs === strongs) isHit = true;
                            }
                            if (isHit) {
                                const engText = engMap.get(vKey) || '';
                                const engWord = findBestEnglishRenderingInVerseForToken(engText, tIdx, toks.length, glossTermsSet, kjvPrimaryTermsSet, false);
                                matchingVerseHits.push({
                                    bookNum: v.bookNum,
                                    bookName: v.bookName,
                                    chapter: v.chapter,
                                    verse: v.verse,
                                    origSurface: tok.surface || lemma,
                                    origVerseText: v.text,
                                    engVerseText: engText,
                                    engRendering: engWord
                                });
                            }
                        });
                    });
                });
            } else {
                // Scan Hebrew OT Books (prioritizing loaded books + full WLC)
                const otVerses = await getHebrewOldTestamentVerses();
                for (let i = 0; i < otVerses.length; i++) {
                    const v = otVerses[i];
                    const vKey = `${v.bookNum}_${v.chapter}_${v.verse}`;
                    const toks = (scriptureDataCache.wlcVerseTokensMap && scriptureDataCache.wlcVerseTokensMap.has(vKey))
                        ? scriptureDataCache.wlcVerseTokensMap.get(vKey)
                        : [];
                    if (toks.length > 0) {
                        toks.forEach((tok, tIdx) => {
                            const tStrong = (tok.strongs || '').toUpperCase();
                            let isHit = false;
                            if (strongs && tStrong === strongs) {
                                isHit = true;
                            } else if (!tStrong && normTargetLemma) {
                                const c = normalizeHebrewConsonants(tok.surface || '');
                                if (c === normTargetLemma) isHit = true;
                            }
                            if (isHit) {
                                const engText = engMap.get(vKey) || '';
                                const engWord = findBestEnglishRenderingInVerseForToken(engText, tIdx, toks.length, glossTermsSet, kjvPrimaryTermsSet, true);
                                matchingVerseHits.push({
                                    bookNum: v.bookNum,
                                    bookName: v.bookName,
                                    chapter: v.chapter,
                                    verse: v.verse,
                                    origSurface: tok.surface || lemma,
                                    origVerseText: v.text,
                                    engVerseText: engText,
                                    engRendering: engWord
                                });
                            }
                        });
                    }
                }
            }

            if (badgeEl) {
                badgeEl.textContent = `${matchingVerseHits.length.toLocaleString()} occurrence${matchingVerseHits.length === 1 ? '' : 's'}`;
            }

            if (matchingVerseHits.length === 0) {
                treemapBox.innerHTML = `<div class="p-6 text-center text-sm text-gray-500">No occurrences found for <strong>${escapeHtmlText(lemma || strongs)}</strong>. Try typing another Strong's code (e.g. G25, G3056, H430, H2617) in the top box.</div>`;
                return;
            }

            // Group occurrences by English rendering (merging singular/capitalization cleanly)
            const groupsMap = new Map();
            matchingVerseHits.forEach(hit => {
                const key = (hit.engRendering || '(contextual)').toLowerCase().trim();
                if (!groupsMap.has(key)) {
                    groupsMap.set(key, {
                        key: key,
                        label: key.charAt(0).toUpperCase() + key.slice(1),
                        count: 0,
                        hits: []
                    });
                }
                const g = groupsMap.get(key);
                g.count++;
                g.hits.push(hit);
            });

            const sortedGroups = Array.from(groupsMap.values()).sort((a, b) => b.count - a.count);

            // Take top 10 distinct English translations as main slices, and bundle any tail into "Other Renderings"
            let displaySlices = sortedGroups.slice(0, 10);
            if (sortedGroups.length > 10) {
                const tail = sortedGroups.slice(10);
                const tailHits = [];
                let tailCount = 0;
                tail.forEach(t => {
                    tailCount += t.count;
                    tailHits.push(...t.hits);
                });
                displaySlices.push({
                    key: '__other__',
                    label: `Other (${tail.length} words)`,
                    count: tailCount,
                    hits: tailHits,
                    subWords: tail.map(t => `${t.label} (${t.count})`).join(', ')
                });
            }

            currentMosaicState = {
                strongs,
                lemma,
                translit,
                isOt,
                totalOccurrences: matchingVerseHits.length,
                allHits: matchingVerseHits,
                slices: displaySlices,
                selectedSliceKey: displaySlices[0].key
            };

            renderTranslationMosaicUI();
        }

        function selectMosaicTranslationSlice(sliceKey) {
            if (!currentMosaicState) return;
            currentMosaicState.selectedSliceKey = sliceKey;
            renderTranslationMosaicUI();
        }

        function renderTranslationMosaicUI() {
            if (!currentMosaicState) return;
            const treemapBox = document.getElementById('mosaicTreemapContainer');
            const drilldownBox = document.getElementById('mosaicVersesDrilldownContainer');
            if (!treemapBox || !drilldownBox) return;

            const { strongs, lemma, isOt, totalOccurrences, allHits, slices, selectedSliceKey } = currentMosaicState;
            const laidOutSlices = computeSlicedBoxTreemapLayout(slices, 0, 0, 100, 100);

            // 1. Build Horizontal Stacked Spectrum Bar
            const spectrumSegmentsHtml = slices.map((s, idx) => {
                const pct = ((s.count / totalOccurrences) * 100).toFixed(1);
                const pal = mosaicSlicePalette[idx % mosaicSlicePalette.length];
                const isSelected = (selectedSliceKey === s.key);
                return `
                    <div onclick="selectMosaicTranslationSlice('${escapeHtmlText(s.key)}')"
                         style="width: ${Math.max(2.5, parseFloat(pct))}%; background: ${pal.bg};"
                         class="h-full transition-all cursor-pointer relative group ${isSelected ? 'ring-2 ring-white z-10 brightness-110' : 'opacity-90 hover:opacity-100'}"
                         title="${escapeHtmlText(s.label)}: ${s.count}× (${pct}%) — Click to view verses">
                    </div>
                `;
            }).join('');

            // 2. Build 2D Proportional Sliced Box (Squarified Treemap)
            const treemapTilesHtml = laidOutSlices.map((tile, idx) => {
                const pct = ((tile.count / totalOccurrences) * 100).toFixed(1);
                const pal = mosaicSlicePalette[idx % mosaicSlicePalette.length];
                const isSelected = (selectedSliceKey === tile.key);
                const isCompact = (tile.w < 14 || tile.h < 18);

                return `
                    <div onclick="selectMosaicTranslationSlice('${escapeHtmlText(tile.key)}')"
                         style="left: ${tile.x}%; top: ${tile.y}%; width: ${tile.w}%; height: ${tile.h}%; padding: 3px;"
                         class="absolute transition-all duration-150 cursor-pointer select-none">
                        <div style="background: ${pal.bg}; border: 2px solid ${isSelected ? '#ffffff' : pal.border};"
                             class="w-full h-full rounded-xl p-2 sm:p-3 flex flex-col justify-between overflow-hidden shadow-sm transition transform hover:scale-[1.01] ${isSelected ? 'ring-4 ring-amber-400/90 shadow-lg z-10' : 'opacity-95 hover:opacity-100'}"
                             title="${escapeHtmlText(tile.label)} — ${tile.count} occurrences (${pct}%)${tile.subWords ? ': ' + escapeHtmlText(tile.subWords) : ''}">
                            <div class="flex items-start justify-between gap-1 min-w-0">
                                <span class="font-extrabold ${isCompact ? 'text-xs' : 'text-sm sm:text-base'} text-white truncate leading-tight drop-shadow-xs">
                                    "${escapeHtmlText(tile.label)}"
                                </span>
                                ${isSelected ? '<i class="fa-solid fa-circle-check text-amber-300 text-xs shrink-0"></i>' : ''}
                            </div>
                            <div class="flex items-baseline justify-between gap-1 mt-auto pt-1">
                                <span class="font-mono font-extrabold ${isCompact ? 'text-[11px]' : 'text-sm sm:text-lg'} text-white drop-shadow-xs">
                                    ${tile.count.toLocaleString()}&times;
                                </span>
                                <span class="px-1.5 py-0.5 rounded bg-black/25 text-white/95 font-mono text-[10px] font-bold">
                                    ${pct}%
                                </span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            // 3. Build Clickable Filter Pills Row (Includes "All Occurrences" + Each Slice)
            const filterPillsHtml = [
                `<button type="button" onclick="selectMosaicTranslationSlice('__all__')" class="px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${selectedSliceKey === '__all__' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm' : 'bg-gray-100 dark:bg-zinc-900 text-gray-700 dark:text-gray-300 hover:bg-gray-200'}">
                    <span>All Translations</span>
                    <span class="px-1.5 py-0.5 rounded-full bg-black/15 text-[10px] font-mono">${totalOccurrences}</span>
                </button>`,
                ...slices.map((s, idx) => {
                    const pal = mosaicSlicePalette[idx % mosaicSlicePalette.length];
                    const isSelected = (selectedSliceKey === s.key);
                    const pct = Math.round((s.count / totalOccurrences) * 100);
                    return `
                        <button type="button" onclick="selectMosaicTranslationSlice('${escapeHtmlText(s.key)}')"
                                style="${isSelected ? `background: ${pal.bg}; color: #fff; border-color: ${pal.border};` : ''}"
                                class="px-3 py-1 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center space-x-1.5 ${isSelected ? 'shadow-sm scale-105' : 'bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-zinc-700 hover:border-indigo-400'}">
                            <span>"${escapeHtmlText(s.label)}"</span>
                            <span class="text-[10px] font-mono opacity-85">${s.count}&times; (${pct}%)</span>
                        </button>
                    `;
                })
            ].join('');

            treemapBox.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="text-xs font-bold text-gray-800 dark:text-gray-100 flex items-center space-x-2">
                        <i class="fa-solid fa-shapes text-indigo-500"></i>
                        <span>Proportional Translation Box — Click any tile below to filter verses by that English translation:</span>
                    </div>
                    <span class="text-[11px] text-gray-500 dark:text-gray-400">Area of each box = exact share of biblical occurrences</span>
                </div>

                <!-- Horizontal Spectrum Bar -->
                <div class="w-full h-3.5 rounded-full overflow-hidden flex bg-gray-200 dark:bg-zinc-700 p-0.5 gap-0.5 shadow-inner">
                    ${spectrumSegmentsHtml}
                </div>

                <!-- 2D Sliced Box Treemap Canvas -->
                <div class="relative w-full h-[250px] sm:h-[290px] rounded-2xl bg-slate-100 dark:bg-zinc-950/90 border border-gray-200/90 dark:border-zinc-800 overflow-hidden p-1">
                    ${treemapTilesHtml}
                </div>

                <!-- Clickable Slice Pills -->
                <div class="flex items-center flex-wrap gap-1.5 pt-1">
                    ${filterPillsHtml}
                </div>
            `;

            // 4. Render the Filtered Verses Concordance Below
            const activeSliceObj = slices.find(s => s.key === selectedSliceKey);
            const activeHits = (selectedSliceKey === '__all__' || !activeSliceObj) ? allHits : activeSliceObj.hits;
            const activeLabel = (selectedSliceKey === '__all__' || !activeSliceObj)
                ? `All English Translations (${activeHits.length} verses)`
                : `Translated as "${activeSliceObj.label}" (${activeHits.length} of ${totalOccurrences} occurrences — ${((activeHits.length / totalOccurrences) * 100).toFixed(1)}%)`;

            const visibleHits = activeHits.slice(0, 80);
            const cardsHtml = visibleHits.map(hit => {
                const hlEngWords = (hit.engRendering && !hit.engRendering.startsWith('(')) ? [hit.engRendering] : [];
                const highlightedEng = highlightEnglishWordsInHtmlString(hit.engVerseText || '', hlEngWords);
                return `
                    <div class="p-3.5 rounded-xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 hover:border-indigo-400 transition shadow-xs space-y-1.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center flex-wrap gap-2">
                                <span class="px-2.5 py-0.5 rounded-md bg-indigo-600 text-white font-mono text-xs font-bold">${escapeHtmlText(hit.bookName)} ${hit.chapter}:${hit.verse}</span>
                                <span class="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 font-bold text-xs border border-amber-300 dark:border-amber-700">
                                    English: "${escapeHtmlText(hit.engRendering)}"
                                </span>
                                <span class="text-xs text-gray-500 dark:text-gray-400 font-serif font-bold" dir="${isOt ? 'rtl' : 'ltr'}">
                                    &larr; ${escapeHtmlText(hit.origSurface)}
                                </span>
                            </div>
                            <button type="button" onclick="closeTranslationMosaicModal(); scrollToPassageInDocument({bookNum:${hit.bookNum},chapter:${hit.chapter},startVerse:${hit.verse},endVerse:${hit.verse}}, true);"
                                    class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-zinc-900 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-zinc-700 transition cursor-pointer flex items-center space-x-1">
                                <span>Jump to Verse</span>
                                <i class="fa-solid fa-arrow-right text-[10px]"></i>
                            </button>
                        </div>
                        <div class="font-serif text-base leading-relaxed text-gray-900 dark:text-gray-100">${highlightedEng}</div>
                    </div>
                `;
            }).join('');

            drilldownBox.innerHTML = `
                <div class="flex items-center justify-between px-1 pt-1">
                    <div class="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        <i class="fa-solid fa-list-check mr-1.5"></i>${escapeHtmlText(activeLabel)}
                    </div>
                    ${activeHits.length > 80 ? `<span class="text-[11px] text-gray-500">Showing first 80 of ${activeHits.length} verses</span>` : ''}
                </div>
                <div class="space-y-2">
                    ${cardsHtml}
                </div>
            `;
        }

        // Automatically add a "Translation Mosaic" button to the Lexicon Banners & Right-Click Popover
        (function hookTranslationMosaicButtons() {
            const origBannerFn = window.buildPlainEnglishLexiconBanner;
            if (typeof origBannerFn === 'function') {
                window.buildPlainEnglishLexiconBanner = function(entry, isHebrew = false) {
                    const baseHtml = origBannerFn(entry, isHebrew);
                    if (!entry) return baseHtml;
                    const safeStrong = (entry.strongs || '').replace(/'/g, "\\'");
                    const safeLemma = (entry.lemma || '').replace(/'/g, "\\'");
                    const mosaicBtnHtml = `
                        <div class="mt-2.5 pt-2.5 border-t border-indigo-200/60 dark:border-zinc-700 flex items-center justify-between flex-wrap gap-2">
                            <span class="text-xs text-gray-600 dark:text-gray-300 font-medium"><i class="fa-solid fa-table-cells-large text-indigo-500 mr-1.5"></i>See every English word used to translate <strong dir="${isHebrew ? 'rtl' : 'ltr'}">${escapeHtmlText(entry.lemma || entry.strongs)}</strong> across the Bible:</span>
                            <button type="button" onclick="openTranslationMosaicModal({strongs:'${safeStrong}', lemma:'${safeLemma}', isOt:${isHebrew ? 'true' : 'false'}})" class="px-3 py-1 rounded-xl text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5" style="background: linear-gradient(135deg, #4f46e5, #0d9488);">
                                <i class="fa-solid fa-table-cells-large text-[11px]"></i>
                                <span>Open Translation Mosaic (Sliced Box) &rarr;</span>
                            </button>
                        </div>
                    `;
                    return baseHtml + mosaicBtnHtml;
                };
            }

            const origHoverBarFn = window.updateParallelHoverInfoBar;
            if (typeof origHoverBarFn === 'function') {
                window.updateParallelHoverInfoBar = function(engWord, origTokenEl) {
                    origHoverBarFn(engWord, origTokenEl);
                    const pinBtn = document.getElementById('parallelWordPinBtn');
                    if (pinBtn && origTokenEl && !document.getElementById('parallelHoverMosaicBtn')) {
                        const safeStrong = (origTokenEl.dataset.strongs || '').replace(/'/g, "\\'");
                        const safeLemma = (origTokenEl.dataset.lemma || origTokenEl.dataset.surface || '').replace(/'/g, "\\'");
                        const isOt = parseInt(origTokenEl.dataset.bookNum || '40', 10) <= 39;
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.id = 'parallelHoverMosaicBtn';
                        btn.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 hover:bg-indigo-600 hover:text-white transition cursor-pointer flex items-center space-x-1';
                        btn.title = 'Open 2D Sliced Box showing every English translation of this root across the Bible';
                        btn.innerHTML = '<i class="fa-solid fa-table-cells-large text-[9px]"></i><span>Translation Mosaic</span>';
                        btn.onclick = () => openTranslationMosaicModal({ strongs: safeStrong, lemma: safeLemma, isOt });
                        pinBtn.parentNode.insertBefore(btn, pinBtn);
                    }
                };
            }
        })();

	/* =========================================================================
           OT-IN-THE-NT INTERTEXTUAL QUOTATION, ALLUSION & LIVE SCANNER ENGINE
           1. 3-Tier Color-Coded Badges: Direct Quote (Amber), Allusion (Indigo), Echo/Typology (Teal)
           2. Dynamic Live OT Allusion Scanner: Finds OT parallels for ANY NT verse via Greek<->Hebrew root bridges
           3. Side-by-Side 4-Way Comparison: NT English + SRGNT Greek vs. OT English + WLC Hebrew
           ========================================================================= */

        const otInNtMasterDatabase = {
            // HEBREWS 1–2 (Quotations, Allusions & Typological Echoes)
            '58_1_2': [
                {
                    tier: 'allusion',
                    type: 'Messianic Allusion',
                    otRef: 'Psalms 2:8',
                    otBookNum: 19, otChap: 2, otVerse: 8, otEndVerse: 8,
                    theme: 'Appointed Heir of All Things (κληρονόμος πάντων)',
                    sharedRoots: [
                        { heb: 'נַחֲלָה', hCode: 'H5159', grk: 'κληρονόμος', gCode: 'G2818', eng: 'heir / inheritance' },
                        { heb: 'גּוֹי', hCode: 'H1471', grk: 'πᾶς', gCode: 'G3956', eng: 'all things / nations' }
                    ],
                    application: 'Alludes to the Father’s promise to the Davidic King in Psalm 2:8 ("Ask of Me, and I will make the nations Your heritage"), expanding the inheritance from earthly nations to the entire created universe ("all things").'
                }
            ],
            '58_1_3': [
                {
                    tier: 'allusion',
                    type: 'Enthronement Allusion',
                    otRef: 'Psalms 110:1',
                    otBookNum: 19, otChap: 110, otVerse: 1, otEndVerse: 1,
                    theme: 'Messianic Royal Session at God’s Right Hand',
                    sharedRoots: [
                        { heb: 'יָשַׁב', hCode: 'H3427', grk: 'καθίζω', gCode: 'G2523', eng: 'sat down / sit' },
                        { heb: 'יָמִין', hCode: 'H3225', grk: 'δεξιός', gCode: 'G1188', eng: 'right hand' }
                    ],
                    application: 'After making purification for sins as High Priest, the Son assumes the Messianic throne of Psalm 110:1 ("Sit at My right hand"), uniting priestly atonement with royal sovereignty over the cosmos.'
                }
            ],
            '58_1_5': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 2:7',
                    otBookNum: 19, otChap: 2, otVerse: 7, otEndVerse: 7,
                    theme: 'Royal Davidic Sonship & Eternal Decree',
                    sharedRoots: [
                        { heb: 'בֵּן', hCode: 'H1121', grk: 'υἱός', gCode: 'G5207', eng: 'Son' },
                        { heb: 'יָלַד', hCode: 'H3205', grk: 'γεννάω', gCode: 'G1080', eng: 'begotten / fathered' },
                        { heb: 'יוֹם', hCode: 'H3117', grk: 'σήμερον', gCode: 'G4594', eng: 'today' }
                    ],
                    application: 'The author cites the royal enthronement decree of Psalm 2:7 to prove that "Son" is an exalted covenantal-royal title that God never conferred upon any angel.'
                },
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: '2 Samuel 7:14',
                    otBookNum: 10, otChap: 7, otVerse: 14, otEndVerse: 14,
                    theme: 'The Davidic Covenant Promise ("I Will Be to Him a Father")',
                    sharedRoots: [
                        { heb: 'אָב', hCode: 'H1', grk: 'πατήρ', gCode: 'G3962', eng: 'Father' },
                        { heb: 'בֵּן', hCode: 'H1121', grk: 'υἱός', gCode: 'G5207', eng: 'Son' }
                    ],
                    application: 'Applies Nathan’s covenant oracle to David’s seed (2 Sam 7:14) directly to Jesus as the ultimate Davidic Heir whose filial relationship with the Father surpasses all angelic messengers.'
                }
            ],
            '58_1_6': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 97:7',
                    otBookNum: 19, otChap: 97, otVerse: 7, otEndVerse: 7,
                    theme: 'All God’s Angels Commanded to Worship the Son (cf. Deut 32:43 LXX)',
                    sharedRoots: [
                        { heb: 'שָׁחָה', hCode: 'H7812', grk: 'προσκυνέω', gCode: 'G4352', eng: 'worship / bow down' },
                        { heb: 'אֱלֹהִים', hCode: 'H430', grk: 'ἄγγελος', gCode: 'G32', eng: 'angels / heavenly beings' }
                    ],
                    application: 'When the Father brings His Firstborn into the world, the angels are commanded to worship Him (προσκυνέω)—demonstrating that the Son shares the divine identity of YHWH.'
                }
            ],
            '58_1_7': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 104:4',
                    otBookNum: 19, otChap: 104, otVerse: 4, otEndVerse: 4,
                    theme: 'Angels as Wind & Flaming Fire Servants',
                    sharedRoots: [
                        { heb: 'מַלְאָךְ', hCode: 'H4397', grk: 'ἄγγελος', gCode: 'G32', eng: 'angels / messengers' },
                        { heb: 'רוּחַ', hCode: 'H7307', grk: 'πνεῦμα', gCode: 'G4151', eng: 'winds / spirits' },
                        { heb: 'אֵשׁ', hCode: 'H784', grk: 'πῦρ', gCode: 'G4442', eng: 'fire' }
                    ],
                    application: 'Contrasts the mutable, servant nature of angels (who are "made" winds and flames of fire at God’s command) with the eternal, unchanging throne of the Son in verses 8–12.'
                }
            ],
            '58_1_8': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 45:6',
                    otBookNum: 19, otChap: 45, otVerse: 6, otEndVerse: 7,
                    theme: 'The Son Addressed Directly as God (ὁ θεός) Whose Throne Is Forever',
                    sharedRoots: [
                        { heb: 'כִּסֵּא', hCode: 'H3678', grk: 'θρόνος', gCode: 'G2362', eng: 'throne' },
                        { heb: 'אֱלֹהִים', hCode: 'H430', grk: 'θεός', gCode: 'G2316', eng: 'God' },
                        { heb: 'עוֹלָם', hCode: 'H5769', grk: 'αἰών', gCode: 'G165', eng: 'forever and ever' }
                    ],
                    application: 'Speaking *to* the Son, the Father addresses Him with the vocative "O God" (ὁ θεός, rendering אֱלֹהִים in Ps 45:6) and declares His royal scepter to be one of eternal uprightness.'
                }
            ],
            '58_1_9': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 45:7',
                    otBookNum: 19, otChap: 45, otVerse: 7, otEndVerse: 7,
                    theme: 'Anointed with the Oil of Gladness Above His Companions',
                    sharedRoots: [
                        { heb: 'צֶדֶק', hCode: 'H6664', grk: 'δικαιοσύνη', gCode: 'G1343', eng: 'righteousness' },
                        { heb: 'מָשַׁח', hCode: 'H4886', grk: 'χρίω', gCode: 'G5548', eng: 'anointed' },
                        { heb: 'שָׂשׂוֹן', hCode: 'H8342', grk: 'ἀγαλλίασις', gCode: 'G20', eng: 'gladness / joy' }
                    ],
                    application: 'Highlights the Messianic anointing (χρίω, the verb behind Χριστός) of the Son as righteous King, elevated far above all His companions.'
                }
            ],
            '58_1_10': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 102:25',
                    otBookNum: 19, otChap: 102, otVerse: 25, otEndVerse: 27,
                    theme: 'The Son as YHWH the Unchanging Creator of Earth & Heavens',
                    sharedRoots: [
                        { heb: 'יָסַד', hCode: 'H3245', grk: 'θεμελιόω', gCode: 'G2311', eng: 'laid the foundation' },
                        { heb: 'אֶרֶץ', hCode: 'H776', grk: 'γῆ', gCode: 'G1093', eng: 'earth' },
                        { heb: 'שָׁמַיִם', hCode: 'H8064', grk: 'οὐρανός', gCode: 'G3772', eng: 'heavens' }
                    ],
                    application: 'Remarkably applies a Psalm addressed to YHWH the Creator (Ps 102:25–27) directly to the Son—showing that the Son laid the foundations of the earth and remains immutable when creation wears out like a garment.'
                }
            ],
            '58_1_13': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 110:1',
                    otBookNum: 19, otChap: 110, otVerse: 1, otEndVerse: 1,
                    theme: 'Climactic Enthronement Oracle ("Sit at My Right Hand")',
                    sharedRoots: [
                        { heb: 'יָשַׁב', hCode: 'H3427', grk: 'κάθημαι', gCode: 'G2521', eng: 'sit' },
                        { heb: 'אֹיֵב', hCode: 'H341', grk: 'ἐχθρός', gCode: 'G2190', eng: 'enemies' },
                        { heb: 'רֶגֶל', hCode: 'H7272', grk: 'πούς', gCode: 'G4228', eng: 'footstool / feet' }
                    ],
                    application: 'Forms an inclusio with verse 3: Psalm 110:1 is the master text of Hebrews, proving the Son’s present heavenly reign while angels serve as ministering spirits to the heirs of salvation.'
                }
            ],
            '58_2_6': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 8:4',
                    otBookNum: 19, otChap: 8, otVerse: 4, otEndVerse: 6,
                    theme: 'The Son of Man Crowned with Glory & Honor',
                    sharedRoots: [
                        { heb: 'אֱנוֹשׁ', hCode: 'H582', grk: 'ἄνθρωπος', gCode: 'G444', eng: 'man' },
                        { heb: 'זָכַר', hCode: 'H2142', grk: 'μιμνῄσκω', gCode: 'G3403', eng: 'mindful / remember' },
                        { heb: 'פָּקַד', hCode: 'H6485', grk: 'ἐπισκέπτομαι', gCode: 'G1980', eng: 'care for / visit' }
                    ],
                    application: 'Reads Psalm 8 christologically: humanity failed to exercise dominion, but Jesus stepped into our humanity ("for a little while lower than the angels") to taste death and lead many sons to glory.'
                }
            ],
            '58_3_7': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 95:7',
                    otBookNum: 19, otChap: 95, otVerse: 7, otEndVerse: 11,
                    theme: '"Today, If You Hear His Voice, Do Not Harden Your Hearts"',
                    sharedRoots: [
                        { heb: 'יוֹם', hCode: 'H3117', grk: 'σήμερον', gCode: 'G4594', eng: 'Today' },
                        { heb: 'קוֹל', hCode: 'H6963', grk: 'φωνή', gCode: 'G5456', eng: 'voice' },
                        { heb: 'קָשָׁה', hCode: 'H7185', grk: 'σκληρύνω', gCode: 'G4645', eng: 'harden' },
                        { heb: 'לֵבָב', hCode: 'H3824', grk: 'καρδία', gCode: 'G2588', eng: 'hearts' }
                    ],
                    application: 'Attribute Psalm 95 directly to the living speech of the Holy Spirit ("Therefore, as the Holy Spirit says"), turning Israel’s wilderness testing at Meribah into an urgent present-tense warning for the church.'
                }
            ],
            '58_4_4': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Genesis 2:2',
                    otBookNum: 1, otChap: 2, otVerse: 2, otEndVerse: 2,
                    theme: 'God’s Seventh-Day Creation Rest (κατάπαυσις / שָׁבַת)',
                    sharedRoots: [
                        { heb: 'שָׁבַת', hCode: 'H7673', grk: 'καταπαύω', gCode: 'G2664', eng: 'rested' },
                        { heb: 'שְׁבִיעִי', hCode: 'H7637', grk: 'ἕβδομος', gCode: 'G1442', eng: 'seventh' },
                        { heb: 'מְלָאכָה', hCode: 'H4399', grk: 'ἔργον', gCode: 'G2041', eng: 'works' }
                    ],
                    application: 'Links Genesis 2:2 with Psalm 95:11 ("My rest") to prove that Joshua’s conquest of Canaan did not exhaust God’s promised rest—a Sabbath-rest remains open for the people of God through faith in Christ.'
                }
            ],
            '58_5_6': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 110:4',
                    otBookNum: 19, otChap: 110, otVerse: 4, otEndVerse: 4,
                    theme: 'A Priest Forever According to the Order of Melchizedek',
                    sharedRoots: [
                        { heb: 'כֹּהֵן', hCode: 'H3548', grk: 'ἱερεύς', gCode: 'G2409', eng: 'priest' },
                        { heb: 'עוֹלָם', hCode: 'H5769', grk: 'αἰών', gCode: 'G165', eng: 'forever' },
                        { heb: 'מַלְכִּי־צֶדֶק', hCode: 'H4442', grk: 'Μελχισεδέκ', gCode: 'G3198', eng: 'Melchizedek' }
                    ],
                    application: 'Pairs Psalm 2:7 (Royal Son) with Psalm 110:4 (Eternal Priest) to show that the Father appointed Christ to a superior, indestructible priesthood prefigured by Melchizedek in Genesis 14.'
                }
            ],
            '58_8_8': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Jeremiah 31:31',
                    otBookNum: 24, otChap: 31, otVerse: 31, otEndVerse: 34,
                    theme: 'The Promise of the New Covenant (διαθήκη καινή / בְּרִית חֲדָשָׁה)',
                    sharedRoots: [
                        { heb: 'בְּרִית', hCode: 'H1285', grk: 'διαθήκη', gCode: 'G1242', eng: 'covenant' },
                        { heb: 'חָדָשׁ', hCode: 'H2319', grk: 'καινός', gCode: 'G2537', eng: 'new' },
                        { heb: 'תּוֹרָה', hCode: 'H8451', grk: 'νόμος', gCode: 'G3551', eng: 'laws' }
                    ],
                    application: 'Quotes the longest OT passage in the entire NT (Jer 31:31–34) to demonstrate that the Old Covenant was always intended to be fulfilled and superseded by Christ’s internal, forgiving New Covenant.'
                }
            ],
            // GOSPELS, PAULINE EPISTLES, PETRINE EPISTLES & REVELATION
            '40_1_23': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Isaiah 7:14',
                    otBookNum: 23, otChap: 7, otVerse: 14, otEndVerse: 14,
                    theme: 'The Virgin Conception & Immanuel ("God With Us")',
                    sharedRoots: [
                        { heb: 'עַלְמָה', hCode: 'H5959', grk: 'παρθένος', gCode: 'G3933', eng: 'virgin' },
                        { heb: 'הָרָה', hCode: 'H2029', grk: 'γαστήρ', gCode: 'G1064', eng: 'conceive / with child' },
                        { heb: 'עִמָּנוּ אֵל', hCode: 'H6005', grk: 'Ἐμμανουήλ', gCode: 'G1694', eng: 'Immanuel (God with us)' }
                    ],
                    application: 'Matthew identifies Jesus’ virgin conception by the Holy Spirit as the ultimate fulfillment of Isaiah’s Immanuel sign—God personally dwelling with His people.'
                }
            ],
            '40_2_6': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Micah 5:2',
                    otBookNum: 33, otChap: 5, otVerse: 2, otEndVerse: 2,
                    theme: 'The Messianic Ruler Born in Bethlehem',
                    sharedRoots: [
                        { heb: 'בֵּית לֶחֶם', hCode: 'H1035', grk: 'Βηθλέεμ', gCode: 'G965', eng: 'Bethlehem' },
                        { heb: 'מָשַׁל', hCode: 'H4910', grk: 'ἡγέομαι', gCode: 'G2233', eng: 'ruler / governor' }
                    ],
                    application: 'Combines Micah 5:2 with 2 Samuel 5:2 ("shepherd My people Israel") to show that the Davidic Messiah comes from humble Bethlehem to shepherd God’s flock.'
                }
            ],
            '40_2_15': [
                {
                    tier: 'quote',
                    type: 'Typological Fulfillment Quotation',
                    otRef: 'Hosea 11:1',
                    otBookNum: 28, otChap: 11, otVerse: 1, otEndVerse: 1,
                    theme: '"Out of Egypt I Called My Son" — Jesus as True Israel',
                    sharedRoots: [
                        { heb: 'מִצְרַיִם', hCode: 'H4714', grk: 'Αἴγυπτος', gCode: 'G125', eng: 'Egypt' },
                        { heb: 'קָרָא', hCode: 'H7121', grk: 'καλέω', gCode: 'G2564', eng: 'called' },
                        { heb: 'בֵּן', hCode: 'H1121', grk: 'υἱός', gCode: 'G5207', eng: 'Son' }
                    ],
                    application: 'Classic corporate-to-Christ typology: Hosea 11:1 looked back to Israel’s Exodus out of Egypt as God’s "son" (Exod 4:22); Matthew shows that Jesus recapitulates Israel’s history as the obedient Divine Son.'
                }
            ],
            '40_3_3': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Isaiah 40:3',
                    otBookNum: 23, otChap: 40, otVerse: 3, otEndVerse: 3,
                    theme: 'The Voice in the Wilderness Preparing the Way of the LORD',
                    sharedRoots: [
                        { heb: 'קוֹל', hCode: 'H6963', grk: 'φωνή', gCode: 'G5456', eng: 'voice' },
                        { heb: 'מִדְבָּר', hCode: 'H4057', grk: 'ἔρημος', gCode: 'G2048', eng: 'wilderness' },
                        { heb: 'דֶּרֶךְ', hCode: 'H1870', grk: 'ὁδός', gCode: 'G3598', eng: 'way' }
                    ],
                    application: 'Applies Isaiah’s prophecy of preparing the highway for YHWH (יְהוָה) directly to John the Baptist preparing the way for Jesus ("the Lord", κύριος).'
                }
            ],
            '40_4_4': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Deuteronomy 8:3',
                    otBookNum: 5, otChap: 8, otVerse: 3, otEndVerse: 3,
                    theme: 'Man Lives by Every Word Proceeding from the Mouth of God',
                    sharedRoots: [
                        { heb: 'לֶחֶם', hCode: 'H3899', grk: 'ἄρτος', gCode: 'G740', eng: 'bread' },
                        { heb: 'חָיָה', hCode: 'H2421', grk: 'ζάω', gCode: 'G2198', eng: 'live' },
                        { heb: 'פֶּה', hCode: 'H6310', grk: 'στόμα', gCode: 'G4750', eng: 'mouth' }
                    ],
                    application: 'Where Israel grumbled in the wilderness, Jesus, the true Son, succeeds in the wilderness by trusting every word (ῥῆμα) proceeding from the Father’s mouth.'
                }
            ],
            '40_5_1': [
                {
                    tier: 'echo',
                    type: 'Typological Echo (New Sinai)',
                    otRef: 'Exodus 19:3',
                    otBookNum: 2, otChap: 19, otVerse: 3, otEndVerse: 3,
                    theme: 'Jesus Ascends the Mountain (τὸ ὄρος) as the Greater Moses',
                    sharedRoots: [
                        { heb: 'הַר', hCode: 'H2022', grk: 'ὄρος', gCode: 'G3735', eng: 'mountain' },
                        { heb: 'עָלָה', hCode: 'H5927', grk: 'ἀναβαίνω', gCode: 'G305', eng: 'went up / ascended' }
                    ],
                    application: 'After passing through the waters (Matt 3) and the wilderness for 40 days (Matt 4), Jesus ascends the mountain (ἀνέβη εἰς τὸ ὄρος, matching Exod 19:3 LXX) to deliver the authoritative Torah of the Kingdom.'
                }
            ],
            '43_1_1': [
                {
                    tier: 'echo',
                    type: 'Creation Echo',
                    otRef: 'Genesis 1:1',
                    otBookNum: 1, otChap: 1, otVerse: 1, otEndVerse: 3,
                    theme: '"In the Beginning" (Ἐν ἀρχῇ / בְּרֵאשִׁית) — The Eternal Word & New Creation',
                    sharedRoots: [
                        { heb: 'רֵאשִׁית', hCode: 'H7225', grk: 'ἀρχή', gCode: 'G746', eng: 'beginning' },
                        { heb: 'אֱלֹהִים', hCode: 'H430', grk: 'θεός', gCode: 'G2316', eng: 'God' },
                        { heb: 'אָמַר', hCode: 'H559', grk: 'λόγος', gCode: 'G3056', eng: 'Word / spoke' }
                    ],
                    application: 'John deliberately opens with the exact Greek words of Genesis 1:1 LXX (Ἐν ἀρχῇ) to reveal that the divine Word by whom God spoke creation into existence is a distinct Person who was eternally with God and was God.'
                }
            ],
            '43_1_14': [
                {
                    tier: 'allusion',
                    type: 'Tabernacle & Shekinah Allusion',
                    otRef: 'Exodus 40:34',
                    otBookNum: 2, otChap: 40, otVerse: 34, otEndVerse: 35,
                    theme: 'The Word "Tabernacled" (ἐσκήνωσεν) & We Beheld His Glory',
                    sharedRoots: [
                        { heb: 'שָׁכַן', hCode: 'H7931', grk: 'σκηνόω', gCode: 'G4637', eng: 'dwelt / tabernacled' },
                        { heb: 'כָּבוֹד', hCode: 'H3519', grk: 'δόξα', gCode: 'G1391', eng: 'glory' },
                        { heb: 'חֶסֶד', hCode: 'H2617', grk: 'χάρις', gCode: 'G5485', eng: 'grace / steadfast love' },
                        { heb: 'אֱמֶת', hCode: 'H571', grk: 'ἀλήθεια', gCode: 'G225', eng: 'truth / faithfulness' }
                    ],
                    application: 'Alludes to both the Tabernacle glory of Exodus 40:34 (σκηνόω shares consonants sk-n with Hebrew שָׁכַן / מִשְׁכָּן) and God’s covenantal self-revelation to Moses in Exodus 34:6 ("abounding in חֶסֶד וֶאֱמֶת" = "full of grace and truth").'
                }
            ],
            '43_1_29': [
                {
                    tier: 'allusion',
                    type: 'Sacrificial Allusion',
                    otRef: 'Isaiah 53:7',
                    otBookNum: 23, otChap: 53, otVerse: 7, otEndVerse: 7,
                    theme: '"Behold, the Lamb of God Who Takes Away the Sin of the World"',
                    sharedRoots: [
                        { heb: 'שֶׂה', hCode: 'H7716', grk: 'ἀμνός', gCode: 'G286', eng: 'Lamb' },
                        { heb: 'נָשָׂא', hCode: 'H5375', grk: 'αἴρω', gCode: 'G142', eng: 'takes away / bears' },
                        { heb: 'חֵטְא', hCode: 'H2399', grk: 'ἁμαρτία', gCode: 'G266', eng: 'sin' }
                    ],
                    application: 'Synthesizes the Passover lamb of Exodus 12, Abraham’s promise in Genesis 22:8 ("God will provide for Himself the lamb"), and the sin-bearing Servant of Isaiah 53:7, 12.'
                }
            ],
            '43_3_14': [
                {
                    tier: 'allusion',
                    type: 'Typological Allusion',
                    otRef: 'Numbers 21:8',
                    otBookNum: 4, otChap: 21, otVerse: 8, otEndVerse: 9,
                    theme: 'The Bronze Serpent Lifted Up in the Wilderness',
                    sharedRoots: [
                        { heb: 'נָחָשׁ', hCode: 'H5175', grk: 'ὄφις', gCode: 'G3789', eng: 'serpent' },
                        { heb: 'מִדְבָּר', hCode: 'H4057', grk: 'ἔρημος', gCode: 'G2048', eng: 'wilderness' },
                        { heb: 'חָיָה', hCode: 'H2421', grk: 'ζωή', gCode: 'G2222', eng: 'live / eternal life' }
                    ],
                    application: 'Jesus compares His crucifixion ("lifted up", ὑψόω) to Moses lifting up the bronze serpent on a pole so that everyone who looks in faith receives eternal life instead of perishing.'
                }
            ],
            '43_12_38': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Isaiah 53:1',
                    otBookNum: 23, otChap: 53, otVerse: 1, otEndVerse: 1,
                    theme: 'The Suffering Servant & the Arm of the Lord Revealed',
                    sharedRoots: [
                        { heb: 'אָמַן', hCode: 'H539', grk: 'πιστεύω', gCode: 'G4100', eng: 'believed' },
                        { heb: 'שְׁמוּעָה', hCode: 'H8052', grk: 'ἀκοή', gCode: 'G189', eng: 'report / message' },
                        { heb: 'זְרוֹעַ', hCode: 'H2220', grk: 'βραχίων', gCode: 'G1023', eng: 'arm' }
                    ],
                    application: 'Explains Israel’s unbelief in Jesus’ signs as the fulfillment of Isaiah’s fourth Servant Song, where the arm of the Lord is revealed in the paradox of the Crucified Messiah.'
                }
            ],
            '45_1_17': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Habakkuk 2:4',
                    otBookNum: 35, otChap: 2, otVerse: 4, otEndVerse: 4,
                    theme: 'The Righteous Shall Live by Faith (אֱמוּנָה / πίστις)',
                    sharedRoots: [
                        { heb: 'צַדִּיק', hCode: 'H6662', grk: 'δίκαιος', gCode: 'G1342', eng: 'righteous / just' },
                        { heb: 'אֱמוּנָה', hCode: 'H530', grk: 'πίστις', gCode: 'G4102', eng: 'faith / faithfulness' },
                        { heb: 'חָיָה', hCode: 'H2421', grk: 'ζάω', gCode: 'G2198', eng: 'live' }
                    ],
                    application: 'Paul anchors the thesis of Romans in Habakkuk 2:4: right standing with God and eschatological life come through faith from first to last.'
                }
            ],
            '45_3_10': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Psalms 14:1',
                    otBookNum: 19, otChap: 14, otVerse: 1, otEndVerse: 3,
                    theme: 'Universal Human Unrighteousness ("There Is None Righteous")',
                    sharedRoots: [
                        { heb: 'צַדִּיק', hCode: 'H6662', grk: 'δίκαιος', gCode: 'G1342', eng: 'righteous' },
                        { heb: 'אֶחָד', hCode: 'H259', grk: 'εἷς', gCode: 'G1520', eng: 'not even one' }
                    ],
                    application: 'Opens a catena of OT Scriptures proving that both Jews and Greeks are under sin and in need of the righteousness of God through faith in Jesus Christ.'
                }
            ],
            '45_4_3': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Genesis 15:6',
                    otBookNum: 1, otChap: 15, otVerse: 6, otEndVerse: 6,
                    theme: 'Abraham Believed God & It Was Credited to Him as Righteousness',
                    sharedRoots: [
                        { heb: 'אָמַן', hCode: 'H539', grk: 'πιστεύω', gCode: 'G4100', eng: 'believed' },
                        { heb: 'חָשַׁב', hCode: 'H2803', grk: 'λογίζομαι', gCode: 'G3049', eng: 'credited / counted' },
                        { heb: 'צְדָקָה', hCode: 'H6666', grk: 'δικαιοσύνη', gCode: 'G1343', eng: 'righteousness' }
                    ],
                    application: 'Demonstrates from Torah itself that Abraham was justified by faith (πιστεύω = Hiphil הֶאֱמִין) decades before circumcision or the Mosaic Law.'
                }
            ],
            '48_3_11': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Habakkuk 2:4',
                    otBookNum: 35, otChap: 2, otVerse: 4, otEndVerse: 4,
                    theme: 'Justification by Faith vs. Works of the Law',
                    sharedRoots: [
                        { heb: 'צַדִּיק', hCode: 'H6662', grk: 'δίκαιος', gCode: 'G1342', eng: 'righteous' },
                        { heb: 'אֱמוּנָה', hCode: 'H530', grk: 'πίστις', gCode: 'G4102', eng: 'faith' },
                        { heb: 'חָיָה', hCode: 'H2421', grk: 'ζάω', gCode: 'G2198', eng: 'live' }
                    ],
                    application: 'Contrasts Habakkuk 2:4 ("by faith") with Leviticus 18:5 ("by doing them") to show that no one is justified before God by the Law.'
                }
            ],
            '60_1_16': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Leviticus 19:2',
                    otBookNum: 3, otChap: 19, otVerse: 2, otEndVerse: 2,
                    theme: '"You Shall Be Holy, For I Am Holy" (קָדוֹשׁ / ἅγιος)',
                    sharedRoots: [
                        { heb: 'קָדוֹשׁ', hCode: 'H6918', grk: 'ἅγιος', gCode: 'G40', eng: 'holy' },
                        { heb: 'הָיָה', hCode: 'H1961', grk: 'εἰμί', gCode: 'G1510', eng: 'be / am' }
                    ],
                    application: 'Peter grounds New Covenant holiness in the character of God Himself from the Holiness Code of Leviticus (Lev 11:44; 19:2).'
                }
            ],
            '60_1_19': [
                {
                    tier: 'allusion',
                    type: 'Passover & Sacrificial Allusion',
                    otRef: 'Exodus 12:5',
                    otBookNum: 2, otChap: 12, otVerse: 5, otEndVerse: 5,
                    theme: 'Precious Blood of Christ as a Lamb Unblemished and Spotless',
                    sharedRoots: [
                        { heb: 'תָּמִים', hCode: 'H8549', grk: 'ἄμωμος', gCode: 'G299', eng: 'unblemished / without defect' },
                        { heb: 'שֶׂה', hCode: 'H7716', grk: 'ἀμνός', gCode: 'G286', eng: 'lamb' },
                        { heb: 'דָּם', hCode: 'H1818', grk: 'αἷμα', gCode: 'G129', eng: 'blood' }
                    ],
                    application: 'Alludes to the Passover lamb of Exodus 12:5 (תָּמִים rendered ἄμωμος in LXX) and Isaiah 53:7 to show that believers are ransomed from futile ways by the costly blood of the true Passover Lamb.'
                }
            ],
            '60_1_24': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Isaiah 40:6',
                    otBookNum: 23, otChap: 40, otVerse: 6, otEndVerse: 8,
                    theme: 'The Grass Withers, But the Word of the Lord Endures Forever',
                    sharedRoots: [
                        { heb: 'בָּשָׂר', hCode: 'H1320', grk: 'σάρξ', gCode: 'G4561', eng: 'flesh' },
                        { heb: 'חָצִיר', hCode: 'H2682', grk: 'χόρτος', gCode: 'G5528', eng: 'grass' },
                        { heb: 'דָּבָר', hCode: 'H1697', grk: 'ῥῆμα', gCode: 'G4487', eng: 'word' }
                    ],
                    application: 'Identifies Isaiah’s "imperishable word of our God" that abides forever with the good news (τὸ ῥῆμα) of Christ preached to believers (1 Pet 1:25).'
                }
            ],
            '60_2_6': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Isaiah 28:16',
                    otBookNum: 23, otChap: 28, otVerse: 16, otEndVerse: 16,
                    theme: 'The Chosen & Precious Cornerstone in Zion',
                    sharedRoots: [
                        { heb: 'אֶבֶן', hCode: 'H68', grk: 'λίθος', gCode: 'G3037', eng: 'stone' },
                        { heb: 'פִּנָּה', hCode: 'H6438', grk: 'ἀκρογωνιαῖος', gCode: 'G204', eng: 'cornerstone' },
                        { heb: 'יָקָר', hCode: 'H3368', grk: 'ἔντιμος', gCode: 'G1784', eng: 'precious' }
                    ],
                    application: 'Weaves together three "Stone" passages (Isa 28:16; Ps 118:22; Isa 8:14) to present Christ as the living Cornerstone upon whom believers are built as a spiritual house.'
                }
            ],
            '60_2_9': [
                {
                    tier: 'allusion',
                    type: 'Sinai Covenant Allusion',
                    otRef: 'Exodus 19:5',
                    otBookNum: 2, otChap: 19, otVerse: 5, otEndVerse: 6,
                    theme: 'A Chosen Race, a Royal Priesthood, a Holy Nation, a People for His Possession',
                    sharedRoots: [
                        { heb: 'מַמְלָכָה', hCode: 'H4467', grk: 'βασίλειος', gCode: 'G934', eng: 'royal / kingdom' },
                        { heb: 'כֹּהֵן', hCode: 'H3548', grk: 'ἱεράτευμα', gCode: 'G2406', eng: 'priesthood / priests' },
                        { heb: 'גּוֹי', hCode: 'H1471', grk: 'ἔθνος', gCode: 'G1484', eng: 'nation' },
                        { heb: 'קָדוֹשׁ', hCode: 'H6918', grk: 'ἅγιος', gCode: 'G40', eng: 'holy' }
                    ],
                    application: 'Directly transfers Israel’s Sinai titles of honor (Exod 19:5–6 LXX: βασίλειον ἱεράτευμα καὶ ἔθνος ἅγιον + Isa 43:20–21) to the multi-ethnic New Covenant church in Christ.'
                }
            ],
            '60_2_22': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Isaiah 53:9',
                    otBookNum: 23, otChap: 53, otVerse: 9, otEndVerse: 9,
                    theme: 'The Sinless Suffering Servant ("He Committed No Sin")',
                    sharedRoots: [
                        { heb: 'חָמָס', hCode: 'H2555', grk: 'ἁμαρτία', gCode: 'G266', eng: 'sin / violence' },
                        { heb: 'מִרְמָה', hCode: 'H4820', grk: 'δόλος', gCode: 'G1388', eng: 'deceit' },
                        { heb: 'פֶּה', hCode: 'H6310', grk: 'στόμα', gCode: 'G4750', eng: 'mouth' }
                    ],
                    application: 'Walks line by line through Isaiah 53:4–12 in 1 Peter 2:22–25 to show Christ’s substitutionary bearing of our sins in His body on the tree.'
                }
            ],
            '61_2_22': [
                {
                    tier: 'quote',
                    type: 'Direct Quotation',
                    otRef: 'Proverbs 26:11',
                    otBookNum: 20, otChap: 26, otVerse: 11, otEndVerse: 11,
                    theme: 'Wisdom Proverb on False Teachers Returning to Defilement',
                    sharedRoots: [
                        { heb: 'כֶּלֶב', hCode: 'H3611', grk: 'κύων', gCode: 'G2965', eng: 'dog' },
                        { heb: 'שׁוּב', hCode: 'H7725', grk: 'ἐπιστρέφω', gCode: 'G1994', eng: 'returns / turns back' },
                        { heb: 'קֵא', hCode: 'H6892', grk: 'ἐξέραμα', gCode: 'G1829', eng: 'vomit' }
                    ],
                    application: 'Applies Proverbs 26:11 to apostate false teachers whose inward nature was never transformed, showing why they return to the defilements of the world.'
                }
            ],
            '61_3_8': [
                {
                    tier: 'allusion',
                    type: 'Allusion / Echo',
                    otRef: 'Psalms 90:4',
                    otBookNum: 19, otChap: 90, otVerse: 4, otEndVerse: 4,
                    theme: 'A Thousand Years as One Day in the Sight of the Lord',
                    sharedRoots: [
                        { heb: 'אֶלֶף', hCode: 'H505', grk: 'χίλιοι', gCode: 'G5507', eng: 'thousand' },
                        { heb: 'שָׁנָה', hCode: 'H8141', grk: 'ἔτος', gCode: 'G2094', eng: 'years' },
                        { heb: 'יוֹם', hCode: 'H3117', grk: 'ἡμέρα', gCode: 'G2250', eng: 'day' }
                    ],
                    application: 'Echoes Moses’ prayer in Psalm 90:4 to answer scoffers: God’s apparent delay in judgment is not slowness, but eternal perspective and patient mercy toward repentance.'
                }
            ],
            '61_3_13': [
                {
                    tier: 'allusion',
                    type: 'Prophetic Allusion',
                    otRef: 'Isaiah 65:17',
                    otBookNum: 23, otChap: 65, otVerse: 17, otEndVerse: 17,
                    theme: 'New Heavens and a New Earth Where Righteousness Dwells (cf. Isa 66:22)',
                    sharedRoots: [
                        { heb: 'חָדָשׁ', hCode: 'H2319', grk: 'καινός', gCode: 'G2537', eng: 'new' },
                        { heb: 'שָׁמַיִם', hCode: 'H8064', grk: 'οὐρανός', gCode: 'G3772', eng: 'heavens' },
                        { heb: 'אֶרֶץ', hCode: 'H776', grk: 'γῆ', gCode: 'G1093', eng: 'earth' }
                    ],
                    application: 'Grounds Christian eschatological hope in Isaiah’s promise of a renewed cosmos purged of sin where righteousness permanently dwells.'
                }
            ],
            '66_1_13': [
                {
                    tier: 'allusion',
                    type: 'Apocalyptic Allusion',
                    otRef: 'Daniel 7:13',
                    otBookNum: 27, otChap: 7, otVerse: 13, otEndVerse: 14,
                    theme: 'One Like a Son of Man With Hair White as Wool (Ancient of Days + Son of Man)',
                    sharedRoots: [
                        { heb: 'בַּר', hCode: 'H1247', grk: 'υἱός', gCode: 'G5207', eng: 'Son' },
                        { heb: 'אֱנָשׁ', hCode: 'H606', grk: 'ἄνθρωπος', gCode: 'G444', eng: 'man' },
                        { heb: 'לְבוּשׁ', hCode: 'H3830', grk: 'ἐνδύω', gCode: 'G1746', eng: 'clothed / garment' }
                    ],
                    application: 'John’s vision of the risen Christ blends the "One like a son of man" (Dan 7:13) with the snow-white hair of the "Ancient of Days" (Dan 7:9), revealing Jesus’ full deity.'
                }
            ],
            '66_21_1': [
                {
                    tier: 'echo',
                    type: 'New Creation Echo',
                    otRef: 'Isaiah 65:17',
                    otBookNum: 23, otChap: 65, otVerse: 17, otEndVerse: 18,
                    theme: 'A New Heaven and a New Earth (Consummation of Isaiah’s Vision)',
                    sharedRoots: [
                        { heb: 'חָדָשׁ', hCode: 'H2319', grk: 'καινός', gCode: 'G2537', eng: 'new' },
                        { heb: 'שָׁמַיִם', hCode: 'H8064', grk: 'οὐρανός', gCode: 'G3772', eng: 'heaven' },
                        { heb: 'אֶרֶץ', hCode: 'H776', grk: 'γῆ', gCode: 'G1093', eng: 'earth' }
                    ],
                    application: 'Brings the entire biblical canon full circle from Genesis 1:1 through Isaiah 65:17 to the consummated New Creation where God dwells with humanity forever.'
                }
            ]
        };

      let isOtInNtBadgesVisible = localStorage.getItem('lexflow_ot_in_nt_badges') !== 'false';
	

        function syncOtInNtToggleSwitchUI() {
            document.body.classList.toggle('hide-ot-in-nt-badges', !isOtInNtBadgesVisible);
            const tbBtn = document.getElementById('toggleOtInNtBadgesBtn');
            const tbLabel = document.getElementById('toggleOtInNtBadgesLabel');
            const tbDot = document.getElementById('toggleOtInNtBadgesDot');
            if (tbLabel) tbLabel.textContent = isOtInNtBadgesVisible ? 'OT-in-NT: On' : 'OT-in-NT: Off';
            if (tbBtn) {
                tbBtn.className = isOtInNtBadgesVisible
                    ? 'glass-control inline-flex items-center space-x-1.5 cursor-pointer select-none px-3 py-1.5 text-amber-700 dark:text-amber-300 font-bold border-amber-300/80 dark:border-amber-700/80'
                    : 'glass-control inline-flex items-center space-x-1.5 cursor-pointer select-none px-3 py-1.5 text-gray-500 dark:text-gray-400 font-semibold opacity-80';
            }
            if (tbDot) {
                tbDot.className = isOtInNtBadgesVisible
                    ? 'w-2 h-2 rounded-full bg-amber-500 shadow-xs'
                    : 'w-2 h-2 rounded-full bg-gray-400 dark:bg-zinc-600';
            }
        }

        function toggleOtInNtBadgesVisibility(forceState) {
            isOtInNtBadgesVisible = (typeof forceState === 'boolean') ? forceState : !isOtInNtBadgesVisible;
            try { localStorage.setItem('lexflow_ot_in_nt_badges', String(isOtInNtBadgesVisible)); } catch (e) {}
            syncOtInNtToggleSwitchUI();
            if (typeof syncOverlayControls === 'function') syncOverlayControls();
        }

        function ensureOtInNtModalAndStylesExist() {
            const parallelBtn = document.getElementById('toggleParallelPaneBtn');
            if (parallelBtn && !document.getElementById('toggleOtInNtBadgesBtn')) {
                const switchBtn = document.createElement('button');
                switchBtn.type = 'button';
                switchBtn.id = 'toggleOtInNtBadgesBtn';
                switchBtn.onmousedown = (e) => e.preventDefault();
                switchBtn.onclick = () => toggleOtInNtBadgesVisibility();
                switchBtn.title = 'Toggle OT-in-NT Quotation & Allusion Badges On or Off (On by default)';
                switchBtn.innerHTML = `<i class="fa-solid fa-scroll text-amber-500 text-xs"></i><span id="toggleOtInNtBadgesLabel">OT-in-NT: On</span><span id="toggleOtInNtBadgesDot" class="w-2 h-2 rounded-full bg-amber-500"></span>`;
                parallelBtn.parentNode.insertBefore(switchBtn, parallelBtn.nextSibling);
            }
            syncOtInNtToggleSwitchUI();

            if (!document.getElementById('otInNtStyles')) {
                const styleEl = document.createElement('style');
                styleEl.id = 'otInNtStyles';
                styleEl.textContent = `
                    body.hide-ot-in-nt-badges .ot-in-nt-inline-badge { display: none !important; }
                    .ot-in-nt-inline-badge {
                        display: inline-flex;
                        align-items: center;
                        gap: 4px;
                        margin-left: 8px;
                        padding: 1px 8px;
                        border-radius: 9999px;
                        font-family: 'Inter', sans-serif;
                        font-size: 11px;
                        font-weight: 700;
                        line-height: 1.4;
                        cursor: pointer;
                        user-select: none;
                        vertical-align: middle;
                        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
                        transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.15s ease;
                    }
                    .ot-in-nt-inline-badge.tier-quote {
                        background: linear-gradient(135deg, rgba(245, 158, 11, 0.18), rgba(217, 119, 6, 0.18));
                        color: #b45309;
                        border: 1px solid rgba(245, 158, 11, 0.65);
                    }
                    .ot-in-nt-inline-badge.tier-allusion {
                        background: linear-gradient(135deg, rgba(99, 102, 241, 0.16), rgba(79, 70, 229, 0.18));
                        color: #4338ca;
                        border: 1px solid rgba(99, 102, 241, 0.6);
                    }
                    .ot-in-nt-inline-badge.tier-echo {
                        background: linear-gradient(135deg, rgba(13, 148, 136, 0.16), rgba(15, 118, 110, 0.18));
                        color: #0f766e;
                        border: 1px solid rgba(20, 184, 166, 0.6);
                    }
                    .ot-in-nt-inline-badge:hover {
                        transform: translateY(-1px) scale(1.03);
                        background: linear-gradient(135deg, #f59e0b, #4f46e5) !important;
                        color: #ffffff !important;
                        border-color: #4f46e5 !important;
                        box-shadow: 0 4px 10px rgba(79, 70, 229, 0.28);
                    }
                    html.dark .ot-in-nt-inline-badge.tier-quote {
                        background: linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(180, 83, 9, 0.28));
                        color: #fde68a;
                        border-color: rgba(251, 191, 36, 0.6);
                    }
                    html.dark .ot-in-nt-inline-badge.tier-allusion {
                        background: linear-gradient(135deg, rgba(99, 102, 241, 0.26), rgba(67, 56, 202, 0.3));
                        color: #c7d2fe;
                        border-color: rgba(129, 140, 248, 0.6);
                    }
                    html.dark .ot-in-nt-inline-badge.tier-echo {
                        background: linear-gradient(135deg, rgba(20, 184, 166, 0.25), rgba(15, 118, 110, 0.3));
                        color: #99f6e4;
                        border-color: rgba(45, 212, 191, 0.6);
                    }
                `;
                document.head.appendChild(styleEl);
            }

            if (!document.getElementById('otInNtComparisonModal')) {
                const modalHtml = `
                    <div id="otInNtComparisonModal" class="fixed inset-0 z-[588] bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 hidden">
                        <div class="glass-panel w-full max-w-6xl h-[92vh] flex flex-col relative overflow-hidden">
                            <!-- Header -->
                            <div class="px-5 py-3.5 bg-gradient-to-r from-amber-50/95 via-white/95 to-indigo-50/95 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-b border-amber-200/80 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-3 shrink-0">
                                <div class="flex items-center space-x-3">
                                    <div class="p-2 rounded-xl text-white shadow-sm" style="background: linear-gradient(135deg, #d97706, #4f46e5);">
                                        <i class="fa-solid fa-scroll text-sm"></i>
                                    </div>
                                    <div>
                                        <div class="flex items-center flex-wrap gap-2">
                                            <h3 id="otInNtModalTitle" class="text-base font-bold text-gray-900 dark:text-white">OT in the NT — Intertextual &amp; Allusion Studio</h3>
                                            <span id="otInNtTypeBadge" class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">Direct Quotation</span>
                                        </div>
                                        <p id="otInNtModalSubtitle" class="text-xs text-gray-600 dark:text-gray-300 mt-0.5">3-Tier Intertextual Engine: Direct Quotes (Amber) • Intentional Allusions (Indigo) • Typological Echoes &amp; Live Root Scanner (Teal)</p>
                                    </div>
                                </div>
                                <div class="flex items-center flex-wrap gap-2">
                                    <!-- Live Scanner Input for ANY NT Verse -->
                                    <div class="flex items-center bg-white/95 dark:bg-zinc-800 rounded-xl px-2.5 py-1 border border-indigo-200 dark:border-zinc-700 space-x-1.5">
                                        <i class="fa-solid fa-wand-magic-sparkles text-indigo-500 text-xs"></i>
                                        <input type="text" id="otInNtLiveScanInput" placeholder="Scan any NT verse (e.g. Heb 1:4, John 3:16, Rev 1:7)..."
                                               onkeydown="if(event.key==='Enter'){ event.preventDefault(); runLiveOtAllusionScanFromInput(); }"
                                               class="select-text bg-transparent text-xs font-semibold text-gray-800 dark:text-gray-100 outline-none w-48 sm:w-56">
                                        <button type="button" onclick="runLiveOtAllusionScanFromInput()" class="px-2.5 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition cursor-pointer">Scan OT Roots</button>
                                    </div>
                                    <select id="otInNtQuickPassageSelect" onchange="if(this.value) openOtInNtModalForVerseKey(this.value)" class="glass-control px-2.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 outline-none cursor-pointer" title="Browse Curated OT Quotations &amp; Allusions">
                                    </select>
                                    <button type="button" onclick="closeOtInNtComparisonModal()" class="text-gray-400 hover:text-red-500 dark:hover:text-gray-200 text-lg font-bold px-2 py-0.5 rounded transition cursor-pointer" title="Close (Esc)">
                                        <i class="fa-solid fa-xmark"></i>
                                    </button>
                                </div>
                            </div>

                            <!-- Body -->
                            <div id="otInNtModalBody" class="flex-1 p-4 sm:p-6 overflow-y-auto custom-scrollbar space-y-5 bg-gray-50/70 dark:bg-zinc-900/70">
                            </div>
                        </div>
                    </div>
                `;
                document.body.insertAdjacentHTML('beforeend', modalHtml);
            }
        }

        function closeOtInNtComparisonModal() {
            const modal = document.getElementById('otInNtComparisonModal');
            if (modal) modal.classList.add('hidden');
        }

        function decorateEditorWithOtInNtBadges() {
            if (!editor) return;
            ensureOtInNtModalAndStylesExist();

            editor.querySelectorAll('.ot-in-nt-inline-badge').forEach(b => b.remove());

            Object.keys(otInNtMasterDatabase).forEach(vKey => {
                const [bNum, cNum, vNum] = vKey.split('_');
                const quotes = otInNtMasterDatabase[vKey];
                if (!quotes || quotes.length === 0) return;

                const matchingBlocks = Array.from(editor.querySelectorAll(
                    `div[data-book-num="${bNum}"][data-chapter-num="${cNum}"][data-verse-num="${vNum}"]:not(.lex-chapter-banner)`
                ));
                if (matchingBlocks.length === 0) return;

                const targetBlock = matchingBlocks[matchingBlocks.length - 1];
                const refSummary = quotes.map(q => q.otRef).join(' • ');
                const primaryTier = quotes[0].tier || (quotes[0].type.toLowerCase().includes('quote') ? 'quote' : 'allusion');

                let tierClass = 'tier-quote';
                let iconClass = 'fa-scroll';
                let tierLabel = 'OT Quote';
                if (primaryTier === 'allusion') {
                    tierClass = 'tier-allusion';
                    iconClass = 'fa-link';
                    tierLabel = 'OT Allusion';
                } else if (primaryTier === 'echo') {
                    tierClass = 'tier-echo';
                    iconClass = 'fa-water';
                    tierLabel = 'OT Echo';
                }

                const badge = document.createElement('span');
                badge.className = `ot-in-nt-inline-badge ${tierClass}`;
                badge.contentEditable = 'false';
                badge.dataset.otNtKey = vKey;
                badge.title = `${quotes[0].type}: ${refSummary} — Click to compare NT Greek, OT Hebrew (WLC), and English side-by-side!`;
                badge.innerHTML = `<i class="fa-solid ${iconClass} text-[10px]"></i><span>${tierLabel}: ${escapeHtmlText(refSummary)}</span>`;
                badge.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openOtInNtModalForVerseKey(vKey);
                };
                targetBlock.appendChild(badge);
            });
        }

        function highlightSharedWordsInCompareText(text, wordsToHighlight, isOrig = false, isOt = false) {
            if (!text) return '<span class="italic text-gray-400">Loading text...</span>';
            let escaped = escapeHtmlText(text);
            if (!wordsToHighlight || wordsToHighlight.length === 0) return escaped;

            if (!isOrig) {
                const engTerms = [];
                wordsToHighlight.forEach(w => {
                    String(w).split(/[/,;]+/).forEach(part => {
                        const clean = part.trim().toLowerCase().replace(/[^a-z]/g, '');
                        if (clean.length >= 3) {
                            engTerms.push(clean);
                            getEnglishSearchTerms(clean).forEach(st => {
                                if (st.length >= 3) engTerms.push(st);
                            });
                        }
                    });
                });
                const unique = Array.from(new Set(engTerms));
                if (unique.length === 0) return escaped;
                const pat = unique.map(u => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
                return escaped.replace(new RegExp(`(\\b(?:${pat})[a-z]*)`, 'gi'), '<mark class="sg-theme-word-modal">$1</mark>');
            } else {
                const rawTokens = text.split(/\s+/);
                const targetNorms = wordsToHighlight.map(w => isOt ? normalizeHebrewConsonants(w) : normalizeGreekWord(w)).filter(Boolean);
                return rawTokens.map(tok => {
                    const normT = isOt ? normalizeHebrewConsonants(tok) : normalizeGreekWord(tok);
                    const isHit = normT && targetNorms.some(tn => normT === tn || (tn.length >= 3 && normT.includes(tn.slice(0, 3))));
                    return isHit
                        ? `<mark class="sg-theme-word-modal">${escapeHtmlText(tok)}</mark>`
                        : escapeHtmlText(tok);
                }).join(' ');
            }
        }

        // Dynamic Live OT Allusion & Shared-Root Scanner:
        // Extracts key theological Greek words in ANY NT verse, bridges them to Hebrew Strong's roots,
        // and finds the top Old Testament verses that share those roots!
        async function scanDynamicOtAllusionsForNtVerse(ntBookNum, ntChap, ntVerse) {
            ensureLexiconLookupMaps();
            const ntTokens = await getSrgntTokensForSingleVerse(ntBookNum, ntChap, ntVerse);
            if (!ntTokens || ntTokens.length === 0) return [];

            // 1. Identify content Greek words in the NT verse (excluding common articles/conjunctions/prepositions)
            const skipStrongs = new Set(['G3588', 'G2532', 'G1161', 'G1063', 'G3767', 'G1722', 'G1519', 'G1537', 'G575', 'G4314', 'G1223', 'G5259', 'G1909', 'G2596', 'G3326', 'G4012', 'G846', 'G1473', 'G4771', 'G3739', 'G3778', 'G1510', 'G3756', 'G3361', 'G2443', 'G3754', 'G5613', 'G235']);
            const skipNorms = new Set(['ο', 'η', 'το', 'του', 'της', 'τω', 'τη', 'τον', 'την', 'οι', 'αι', 'τα', 'των', 'τοις', 'ταις', 'τους', 'τας', 'και', 'δε', 'γαρ', 'ουν', 'εν', 'εις', 'εκ', 'εξ', 'απο', 'προς', 'δια', 'υπο', 'επι', 'κατα', 'μετα', 'περι', 'αυτος', 'αυτου', 'αυτω', 'αυτον', 'ος', 'ην', 'εστιν', 'εισιν', 'οτι', 'ινα', 'ως', 'ου', 'μη']);

            const ntKeyConcepts = [];
            const seenGStrongs = new Set();

            ntTokens.forEach(tok => {
                const res = resolveGreekSurfaceWord(tok.surface || '', tok.lemma || '', tok.strongs || '');
                const gStrong = (res && res.strongs) || tok.strongs || '';
                const normL = normalizeGreekWord((res && res.lemma) || tok.lemma || tok.surface || '');
                if (!normL || skipNorms.has(normL) || (gStrong && skipStrongs.has(gStrong))) return;
                if (gStrong && seenGStrongs.has(gStrong)) return;
                if (gStrong) seenGStrongs.add(gStrong);

                const rawGloss = ((res && res.kjvGlossLower) || (res && res.glossLower) || '').replace(/\([^)]*\)/g, ' ');
                const glossWords = rawGloss.split(/[^a-z]+/).filter(w => w.length >= 3 && !['the', 'and', 'for', 'with', 'that', 'from', 'into', 'upon', 'have', 'make', 'more', 'very', 'also', 'this', 'one'].includes(w));
                if (glossWords.length === 0) return;

                // Map Greek concept to top matching Hebrew Strong's numbers
                const matchedHebrewRoots = [];
                if (hebrewByStrongMap) {
                    const primaryTerms = glossWords.slice(0, 4);
                    hebrewByStrongMap.forEach((hObj, hCode) => {
                        if (matchedHebrewRoots.length >= 6) return;
                        const hKjv = (hObj.kjvGlossLower || '');
                        for (const pt of primaryTerms) {
                            if (pt.length >= 4 && new RegExp(`\\b${pt}\\b`, 'i').test(hKjv)) {
                                matchedHebrewRoots.push({ hCode, hebLemma: hObj.lemma, engMatch: pt });
                                break;
                            }
                        }
                    });
                }

                if (matchedHebrewRoots.length > 0) {
                    ntKeyConcepts.push({
                        grkSurface: tok.surface,
                        grkLemma: (res && res.lemma) || tok.lemma || tok.surface,
                        gCode: gStrong || '',
                        primaryEng: glossWords[0],
                        glossWords: new Set(glossWords.slice(0, 5)),
                        hebrewCandidates: matchedHebrewRoots
                    });
                }
            });

            if (ntKeyConcepts.length === 0) return [];

            // 2. Scan the English Old Testament corpus for verses sharing the highest concentration of these concepts
            const allEngVerses = await getFullCorpusVerses('emtv', true);
            const otEngVerses = allEngVerses.filter(v => v.bookNum >= 1 && v.bookNum <= 39);

            const scoredOtVerses = [];
            for (let i = 0; i < otEngVerses.length; i++) {
                const ov = otEngVerses[i];
                const textLow = ov.text.toLowerCase();
                const matchedConcepts = [];

                for (let c = 0; c < ntKeyConcepts.length; c++) {
                    const concept = ntKeyConcepts[c];
                    let hitEngWord = '';
                    for (const gw of concept.glossWords) {
                        if (gw.length >= 3 && textLow.includes(gw)) {
                            if (new RegExp(`\\b${gw}[a-z]*\\b`, 'i').test(textLow)) {
                                hitEngWord = gw;
                                break;
                            }
                        }
                    }
                    if (hitEngWord) {
                        matchedConcepts.push({ concept, hitEngWord });
                    }
                }

                const minRequired = ntKeyConcepts.length >= 2 ? 2 : 1;
                if (matchedConcepts.length >= minRequired) {
                    // Bonus for Psalms, Isaiah, Genesis, Exodus, Deuteronomy, Daniel, Zechariah (most frequently alluded OT books in NT)
                    const canonicalBonus = [19, 23, 1, 2, 5, 24, 26, 27, 38].includes(ov.bookNum) ? 25 : 0;
                    const score = (matchedConcepts.length * 100) + canonicalBonus - (ov.text.length * 0.08);
                    scoredOtVerses.push({
                        otVerseObj: ov,
                        matchedConcepts,
                        score
                    });
                }
            }

            scoredOtVerses.sort((a, b) => b.score - a.score);
            const topHits = scoredOtVerses.slice(0, 4);

            // 3. Convert top hits into comparison cards with resolved Hebrew WLC roots
            const dynamicCards = [];
            for (const hit of topHits) {
                const ov = hit.otVerseObj;
                const sharedRoots = hit.matchedConcepts.map(mc => {
                    const topHeb = mc.concept.hebrewCandidates[0] || { hebLemma: '', hCode: '' };
                    return {
                        heb: topHeb.hebLemma || 'WLC',
                        hCode: topHeb.hCode || '',
                        grk: mc.concept.grkLemma,
                        gCode: mc.concept.gCode,
                        eng: mc.hitEngWord
                    };
                });

                dynamicCards.push({
                    tier: 'echo',
                    type: `Dynamic Lexical Parallel (${sharedRoots.length} Shared Roots)`,
                    otRef: `${ov.bookName} ${ov.chapter}:${ov.verse}`,
                    otBookNum: ov.bookNum,
                    otChap: ov.chapter,
                    otVerse: ov.verse,
                    otEndVerse: ov.verse,
                    theme: `Shared Theological Vocabulary: ${sharedRoots.map(r => `"${r.eng}"`).join(' + ')}`,
                    sharedRoots,
                    application: `Detected via Live Lexical Bridge: Both this New Testament verse and ${ov.bookName} ${ov.chapter}:${ov.verse} share the key root concepts ${sharedRoots.map(r => `${r.grk} (${r.gCode}) ↔ ${r.heb} (${r.hCode}) ["${r.eng}"]`).join('; ')}.`
                });
            }
            return dynamicCards;
        }

        async function runLiveOtAllusionScanFromInput() {
            const inp = document.getElementById('otInNtLiveScanInput');
            if (!inp || !inp.value.trim()) return;
            const parsed = parseScriptureReference(inp.value.trim());
            if (!parsed || parsed.bookNum < 40) {
                alert('Please enter a New Testament verse reference (e.g., Hebrews 1:4, John 1:14, Romans 8:32, Revelation 1:7).');
                return;
            }
            const vKey = `${parsed.bookNum}_${parsed.chapter}_${parsed.startVerse}`;
            await openOtInNtModalForVerseKey(vKey, true);
        }

        async function openOtInNtModalForVerseKey(vKey, includeLiveScan = false) {
            ensureOtInNtModalAndStylesExist();
            const modal = document.getElementById('otInNtComparisonModal');
            const body = document.getElementById('otInNtModalBody');
            const titleEl = document.getElementById('otInNtModalTitle');
            const badgeEl = document.getElementById('otInNtTypeBadge');
            const selEl = document.getElementById('otInNtQuickPassageSelect');

            if (!modal || !body) return;
            modal.classList.remove('hidden');

            if (selEl) {
                const allKeys = Object.keys(otInNtMasterDatabase);
                selEl.innerHTML = `<option value="">Browse Curated NT Quotations &amp; Allusions (${allKeys.length})...</option>` + allKeys.map(k => {
                    const [b, c, v] = k.split('_').map(Number);
                    const bObj = bibleBooksList[b - 1] || { name: 'NT' };
                    const qList = otInNtMasterDatabase[k];
                    const otSummary = qList.map(q => q.otRef).join(', ');
                    const tIcon = qList[0].tier === 'allusion' ? '🔗' : (qList[0].tier === 'echo' ? '🌊' : '📜');
                    return `<option value="${k}" ${k === vKey ? 'selected' : ''}>${tIcon} ${escapeHtmlText(bObj.name)} ${c}:${v} &larr; ${escapeHtmlText(otSummary)}</option>`;
                }).join('');
            }

            const [ntBookNum, ntChap, ntVerse] = vKey.split('_').map(Number);
            const ntBookObj = bibleBooksList[ntBookNum - 1] || { name: 'New Testament' };
            const ntRefStr = `${ntBookObj.name} ${ntChap}:${ntVerse}`;
            const scanInput = document.getElementById('otInNtLiveScanInput');
            if (scanInput) scanInput.value = ntRefStr;

            body.innerHTML = `<div class="p-8 text-center text-xs text-gray-500"><i class="fa-solid fa-spinner fa-spin mr-2 text-indigo-500"></i>Loading NT Greek (SRGNT), OT Hebrew (WLC), and scanning intertextual root bridges for <strong>${escapeHtmlText(ntRefStr)}</strong>...</div>`;

            let quotes = otInNtMasterDatabase[vKey] ? [...otInNtMasterDatabase[vKey]] : [];

            // If this verse has no pre-curated entry OR user clicked "Scan OT Roots", run the Dynamic Live OT Allusion Scanner!
            if (quotes.length === 0 || includeLiveScan) {
                const scanned = await scanDynamicOtAllusionsForNtVerse(ntBookNum, ntChap, ntVerse);
                const existingRefs = new Set(quotes.map(q => q.otRef));
                scanned.forEach(sc => {
                    if (!existingRefs.has(sc.otRef)) {
                        quotes.push(sc);
                    }
                });
            }

            if (quotes.length === 0) {
                body.innerHTML = `<div class="p-8 text-center text-sm text-gray-500">No direct quotations or multi-root allusions found for <strong>${escapeHtmlText(ntRefStr)}</strong>. Try typing another NT verse above (e.g. Hebrews 1:3, John 1:14, 1 Peter 2:9) or selecting from the dropdown.</div>`;
                return;
            }

            if (titleEl) {
                titleEl.innerHTML = `${escapeHtmlText(ntRefStr)} <span class="text-amber-600 dark:text-amber-400 font-normal mx-1">&larr;</span> ${escapeHtmlText(quotes.map(q => q.otRef).slice(0, 3).join(' & '))}`;
            }
            if (badgeEl) {
                const topTier = quotes[0].tier || 'quote';
                badgeEl.textContent = quotes[0].type;
                badgeEl.className = topTier === 'allusion'
                    ? 'px-2.5 py-0.5 text-xs font-bold rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700'
                    : (topTier === 'echo'
                        ? 'px-2.5 py-0.5 text-xs font-bold rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-700'
                        : 'px-2.5 py-0.5 text-xs font-bold rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700');
            }

            const allEngVerses = await getFullCorpusVerses('emtv', true);
            const getEngRangeText = (bNum, ch, vStart, vEnd) => {
                return allEngVerses
                    .filter(ev => ev.bookNum === bNum && ev.chapter === ch && ev.verse >= vStart && ev.verse <= (vEnd || vStart))
                    .map(ev => (vEnd > vStart ? `[v${ev.verse}] ${ev.text}` : ev.text))
                    .join(' ');
            };

            const ntEngText = getEngRangeText(ntBookNum, ntChap, ntVerse, ntVerse);
            const ntGreekVerses = await fetchGreekNtBookVerses(ntBookNum);
            const ntGreekObj = ntGreekVerses.find(gv => gv.chapter === ntChap && gv.verse === ntVerse);
            const ntGreekText = ntGreekObj ? ntGreekObj.text : '';

            const cardsHtml = [];

            // Top bar allowing user to run a deeper Live Scan on the current verse if viewing curated quotes
            if (!includeLiveScan && otInNtMasterDatabase[vKey]) {
                cardsHtml.push(`
                    <div class="px-4 py-2.5 rounded-xl bg-indigo-50/80 dark:bg-zinc-800/90 border border-indigo-200 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span class="text-gray-700 dark:text-gray-200"><i class="fa-solid fa-wand-magic-sparkles text-indigo-500 mr-1.5"></i>Want to discover additional Old Testament lexical echoes &amp; shared roots for <strong>${escapeHtmlText(ntRefStr)}</strong> beyond the primary ${quotes.length === 1 ? 'citation' : 'citations'}?</span>
                        <button type="button" onclick="openOtInNtModalForVerseKey('${vKey}', true)" class="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition cursor-pointer shadow-xs">
                            + Scan Entire OT for Shared Roots in ${escapeHtmlText(ntRefStr)}
                        </button>
                    </div>
                `);
            }

            for (let qIdx = 0; qIdx < quotes.length; qIdx++) {
                const q = quotes[qIdx];
                const otEngText = getEngRangeText(q.otBookNum, q.otChap, q.otVerse, q.otEndVerse || q.otVerse);
                const otHebChapVerses = await fetchHebrewChapterFast(q.otBookNum, q.otChap);
                const otHebText = otHebChapVerses
                    .filter(hv => hv.verse >= q.otVerse && hv.verse <= (q.otEndVerse || q.otVerse))
                    .map(hv => (q.otEndVerse > q.otVerse ? `[v${hv.verse}] ${hv.text}` : hv.text))
                    .join(' ');

                const engSharedWords = (q.sharedRoots || []).map(sr => sr.eng);
                const grkSharedWords = (q.sharedRoots || []).map(sr => sr.grk);
                const hebSharedWords = (q.sharedRoots || []).map(sr => sr.heb);

                const hlNtEng = highlightSharedWordsInCompareText(ntEngText, engSharedWords, false, false);
                const hlOtEng = highlightSharedWordsInCompareText(otEngText, engSharedWords, false, true);
                const hlNtGrk = highlightSharedWordsInCompareText(ntGreekText, grkSharedWords, true, false);
                const hlOtHeb = highlightSharedWordsInCompareText(otHebText, hebSharedWords, true, true);

                const tierPillHtml = q.tier === 'allusion'
                    ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-300">🔗 ${escapeHtmlText(q.type)}</span>`
                    : (q.tier === 'echo'
                        ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-300">🌊 ${escapeHtmlText(q.type)}</span>`
                        : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300">📜 ${escapeHtmlText(q.type)}</span>`);

                const sharedRootChipsHtml = (q.sharedRoots || []).map(sr => `
                    <div class="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-amber-300/80 dark:border-zinc-700 shadow-xs flex items-center justify-between gap-3">
                        <div class="flex items-center flex-wrap gap-2">
                            <button type="button" onclick="closeOtInNtComparisonModal(); openBdbModal('${sr.hCode || sr.heb}');" class="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/80 hover:bg-teal-600 hover:text-white text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 font-serif font-bold text-base cursor-pointer transition" dir="rtl" title="Click to open Hebrew Lexicon for ${sr.hCode}">
                                ${escapeHtmlText(sr.heb)} ${sr.hCode ? `<span class="font-mono text-[10px] font-bold ml-1" dir="ltr">(${escapeHtmlText(sr.hCode)})</span>` : ''}
                            </button>
                            <i class="fa-solid fa-arrow-right-arrow-left text-amber-500 text-xs"></i>
                            <button type="button" onclick="closeOtInNtComparisonModal(); openThayersModal('${sr.gCode || sr.grk}');" class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 hover:bg-indigo-600 hover:text-white text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 font-serif font-bold text-sm cursor-pointer transition" title="Click to open Greek Lexicon for ${sr.gCode}">
                                ${escapeHtmlText(sr.grk)} ${sr.gCode ? `<span class="font-mono text-[10px] font-bold ml-1">(${escapeHtmlText(sr.gCode)})</span>` : ''}
                            </button>
                            <span class="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 font-bold text-xs">
                                "${escapeHtmlText(sr.eng)}"
                            </span>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            ${sr.hCode ? `<button type="button" onclick="openTranslationMosaicModal({strongs:'${sr.hCode}', lemma:'${sr.heb}', isOt:true})" class="px-2 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-teal-600 hover:text-white text-gray-700 dark:text-gray-300 text-[10px] font-bold transition cursor-pointer" title="View OT Translation Mosaic for ${sr.heb}">OT Mosaic</button>` : ''}
                            ${sr.gCode ? `<button type="button" onclick="openTranslationMosaicModal({strongs:'${sr.gCode}', lemma:'${sr.grk}', isOt:false})" class="px-2 py-1 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-indigo-600 hover:text-white text-gray-700 dark:text-gray-300 text-[10px] font-bold transition cursor-pointer" title="View NT Translation Mosaic for ${sr.grk}">NT Mosaic</button>` : ''}
                        </div>
                    </div>
                `).join('');

                cardsHtml.push(`
                    <div class="p-5 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-amber-300/80 dark:border-zinc-700 shadow-sm space-y-4">
                        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-200/80 dark:border-zinc-700">
                            <div class="flex items-center flex-wrap gap-2">
                                ${tierPillHtml}
                                <span class="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-mono text-xs font-bold">NT: ${escapeHtmlText(ntRefStr)}</span>
                                <i class="fa-solid fa-link text-amber-500 text-xs"></i>
                                <span class="px-2.5 py-1 rounded-lg bg-teal-600 text-white font-mono text-xs font-bold">OT Source: ${escapeHtmlText(q.otRef)}</span>
                                <span class="text-sm font-bold text-gray-900 dark:text-white ml-1">${escapeHtmlText(q.theme)}</span>
                            </div>
                            <div class="flex items-center space-x-2">
                                <button type="button" onclick="closeOtInNtComparisonModal(); scrollToPassageInDocument({bookNum:${q.otBookNum},chapter:${q.otChap},startVerse:${q.otVerse},endVerse:${q.otEndVerse || q.otVerse}}, true);" class="px-3 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/70 hover:bg-teal-600 hover:text-white text-teal-800 dark:text-teal-300 text-xs font-bold border border-teal-200 dark:border-teal-800 transition cursor-pointer">
                                    Jump to ${escapeHtmlText(q.otRef)} &rarr;
                                </button>
                                <button type="button" onclick="closeOtInNtComparisonModal(); scrollToPassageInDocument({bookNum:${ntBookNum},chapter:${ntChap},startVerse:${ntVerse},endVerse:${ntVerse}}, true);" class="px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-800 transition cursor-pointer">
                                    Jump to ${escapeHtmlText(ntRefStr)} &rarr;
                                </button>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <div class="p-4 rounded-xl bg-indigo-50/40 dark:bg-zinc-900/90 border border-indigo-200/80 dark:border-indigo-900/60 space-y-3">
                                <div class="flex items-center justify-between">
                                    <span class="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300"><i class="fa-solid fa-book-open mr-1.5"></i>New Testament (${escapeHtmlText(ntRefStr)})</span>
                                    <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">${escapeHtmlText(currentOtVersionSlug || 'BSB')} + SRGNT Greek</span>
                                </div>
                                <div class="p-3 rounded-lg bg-white dark:bg-zinc-800/90 border border-gray-200/70 dark:border-zinc-700 font-serif text-base leading-relaxed text-gray-900 dark:text-gray-100">
                                    ${hlNtEng}
                                </div>
                                <div class="p-3 rounded-lg bg-white dark:bg-zinc-800/90 border border-indigo-200/60 dark:border-zinc-700 font-serif text-lg leading-relaxed text-gray-900 dark:text-gray-100" dir="ltr">
                                    <div class="text-[10px] font-sans font-bold uppercase tracking-wider text-indigo-500 mb-1">SRGNT Greek New Testament:</div>
                                    ${hlNtGrk}
                                </div>
                            </div>

                            <div class="p-4 rounded-xl bg-teal-50/40 dark:bg-zinc-900/90 border border-teal-200/80 dark:border-teal-900/60 space-y-3">
                                <div class="flex items-center justify-between">
                                    <span class="text-[11px] font-extrabold uppercase tracking-wider text-teal-800 dark:text-teal-300"><i class="fa-solid fa-scroll mr-1.5"></i>Old Testament Source (${escapeHtmlText(q.otRef)})</span>
                                    <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">${escapeHtmlText(currentOtVersionSlug || 'BSB')} + WLC Hebrew</span>
                                </div>
                                <div class="p-3 rounded-lg bg-white dark:bg-zinc-800/90 border border-gray-200/70 dark:border-zinc-700 font-serif text-base leading-relaxed text-gray-900 dark:text-gray-100">
                                    ${hlOtEng}
                                </div>
                                <div class="p-3 rounded-lg bg-white dark:bg-zinc-800/90 border border-teal-200/60 dark:border-zinc-700 font-serif text-xl leading-loose text-gray-900 dark:text-gray-100 text-right" dir="rtl">
                                    <div class="text-[10px] font-sans font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 mb-1 text-left" dir="ltr">WLC Hebrew Old Testament:</div>
                                    ${hlOtHeb}
                                </div>
                            </div>
                        </div>

                        <div class="space-y-2 pt-1">
                            <div class="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center space-x-1.5">
                                <i class="fa-solid fa-language"></i>
                                <span>Shared Lexical Roots (Hebrew OT &rarr; Greek NT &rarr; English):</span>
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                                ${sharedRootChipsHtml}
                            </div>
                        </div>

                        <div class="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border-l-4 border-amber-500 text-xs leading-relaxed text-gray-800 dark:text-gray-200">
                            <div class="font-bold text-amber-900 dark:text-amber-300 mb-1 flex items-center space-x-1.5">
                                <i class="fa-solid fa-lightbulb text-amber-500"></i>
                                <span>How the New Testament Author Applies This Old Testament Text:</span>
                            </div>
                            <p>${escapeHtmlText(q.application)}</p>
                        </div>
                    </div>
                `);
            }

            body.innerHTML = cardsHtml.join('');
        }

        function ctxScanVerseForOtAllusions() {
            const blk = rightClickedBlock || lastSelectedBlock || findTopVisibleVerseBlock();
            hideContextMenu();
            if (!blk) return;
            const bNum = parseInt(blk.dataset.bookNum || '40', 10);
            const cNum = parseInt(blk.dataset.chapterNum || '1', 10);
            const vNum = parseInt(blk.dataset.verseNum || '1', 10);
            const vKey = `${bNum}_${cNum}_${vNum}`;
            openOtInNtModalForVerseKey(vKey, !otInNtMasterDatabase[vKey]);
        }

        // Automatically hook badges into the editor and add "Scan Verse for OT Quotes & Allusions" to the Right-Click Menu!
        (function initOtInNtEngineHooks() {
            const origRenderCorpus = window.renderFullCorpusIntoEditor;
            if (typeof origRenderCorpus === 'function') {
                window.renderFullCorpusIntoEditor = function(...args) {
                    origRenderCorpus.apply(this, args);
                    setTimeout(() => {
                        if (typeof decorateEditorWithOtInNtBadges === 'function') decorateEditorWithOtInNtBadges();
                    }, 60);
                };
            }
            setTimeout(decorateEditorWithOtInNtBadges, 600);

            // Inject Right-Click Context Menu option for scanning any NT verse for OT Allusions
            const ctxMenu = document.getElementById('contextMenu');
            if (ctxMenu && !document.getElementById('ctxItemOtInNtScan')) {
                const item = document.createElement('div');
                item.id = 'ctxItemOtInNtScan';
                item.className = 'ctx-item text-amber-600 dark:text-amber-400 font-semibold';
                item.innerHTML = '<i class="fa-solid fa-scroll text-xs"></i><span>OT in the NT (Quotes &amp; Allusions)</span>';
                item.onclick = () => ctxScanVerseForOtAllusions();
                ctxMenu.insertBefore(item, ctxMenu.firstChild);
            }
        })();

/* =========================================================================
           COLLAPSIBLE THOUGHT FLOW DOCUMENT TOOLBAR (COLLAPSED BY DEFAULT)
           ========================================================================= */
        (function initCollapsibleThoughtFlowToolbar() {
            function setupCollapsibleBar() {
                const parallelBtn = document.getElementById('toggleParallelPaneBtn');
                const mainEditorEl = document.getElementById('editor') || document.querySelector('[contenteditable="true"]');
                if (!parallelBtn || document.getElementById('thoughtFlowToolbarToggleBtn')) return;

                // Walk up ONLY to the inner toolbar card — NEVER any container that holds the biblical text editor!
                let toolbarCard = parallelBtn.parentElement;
                while (toolbarCard && toolbarCard !== document.body) {
                    if (mainEditorEl && toolbarCard.contains(mainEditorEl)) {
                        toolbarCard = null;
                        break;
                    }
                    const hasTitle = Array.from(toolbarCard.querySelectorAll('*')).some(
                        el => el.textContent && el.textContent.trim().startsWith('Thought Flow Document')
                    );
                    if (hasTitle && toolbarCard.children.length >= 2) {
                        break;
                    }
                    toolbarCard = toolbarCard.parentElement;
                }
                if (!toolbarCard) return;

                // Inject CSS that hides ONLY the inner button rows (never the biblical text)
                if (!document.getElementById('thoughtFlowCollapseStyles')) {
                    const st = document.createElement('style');
                    st.id = 'thoughtFlowCollapseStyles';
                    st.textContent = `
                        #thoughtFlowToolbarCard.is-collapsed .tf-collapsible-body {
                            display: none !important;
                        }
                        #thoughtFlowToolbarCard.is-collapsed {
                            padding-top: 8px !important;
                            padding-bottom: 8px !important;
                        }
                        #thoughtFlowToolbarCard.is-collapsed .tf-header-row {
                            margin-bottom: 0 !important;
                        }
                    `;
                    document.head.appendChild(st);
                }

                toolbarCard.id = 'thoughtFlowToolbarCard';
                toolbarCard.classList.add('is-collapsed'); // Collapsed by default!

                const directRows = Array.from(toolbarCard.children);
                if (directRows.length >= 2) {
                    const headerRow = directRows[0];
                    headerRow.classList.add('tf-header-row', 'cursor-pointer', 'select-none');
                    headerRow.style.position = 'relative';
                    headerRow.style.minHeight = '28px';

                    for (let i = 1; i < directRows.length; i++) {
                        directRows[i].classList.add('tf-collapsible-body');
                    }

                    // Centered Down/Up Arrow Toggle Button in the exact middle of the bar
                    const toggleBtn = document.createElement('button');
                    toggleBtn.type = 'button';
                    toggleBtn.id = 'thoughtFlowToolbarToggleBtn';
                    toggleBtn.style.position = 'absolute';
                    toggleBtn.style.left = '50%';
                    toggleBtn.style.bottom = '-11px';
                    toggleBtn.style.transform = 'translateX(-50%)';
                    toggleBtn.className = 'inline-flex items-center justify-center w-9 h-5 rounded-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700 border border-gray-300 dark:border-zinc-600 text-indigo-600 dark:text-indigo-400 shadow-sm transition cursor-pointer z-20';
                    toggleBtn.title = 'Expand Thought Flow toolbar';
                    toggleBtn.innerHTML = `<i id="tfToggleChevronIcon" class="fa-solid fa-chevron-down text-xs"></i>`;

                    const toggleAction = (e) => {
                        if (e) {
                            e.preventDefault();
                            e.stopPropagation();
                        }
                        const collapsed = toolbarCard.classList.toggle('is-collapsed');
                        const icon = document.getElementById('tfToggleChevronIcon');
                        if (icon) {
                            icon.className = collapsed
                                ? 'fa-solid fa-chevron-down text-xs'
                                : 'fa-solid fa-chevron-up text-xs';
                        }
                        toggleBtn.title = collapsed ? 'Expand Thought Flow toolbar' : 'Collapse Thought Flow toolbar';
                    };

                    toggleBtn.onclick = toggleAction;
                    headerRow.onclick = (e) => {
                        if (!e.target.closest('button')) toggleAction(e);
                    };

                    headerRow.appendChild(toggleBtn);
                }
            }

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => setTimeout(setupCollapsibleBar, 120));
            } else {
                setTimeout(setupCollapsibleBar, 120);
            }
        })();


