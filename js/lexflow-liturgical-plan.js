/* ============================================================================
 * LexFlow WELS Liturgical Reading Plan (js/lexflow-liturgical-plan.js)
 *
 * Features:
 * - Dynamic WELS Christian Worship Church Year Engine (Advent -> End Times)
 *   for any year, with automatic Series A / B / C detection
 * - Proportional 2D Mosaic Sliced Box + Stacked Spectrum Bar colored with
 *   traditional WELS Church Year liturgical colors (Advent Blue, Christmas
 *   White/Gold, Epiphany Emerald, Lent Purple, Holy Week Scarlet, Easter
 *   Festive Gold/White, Pentecost Green, End Times / Reformation Red)
 * - Every Scripture passage is a live hyperlink that jumps straight to the
 *   passage inside LexFlow's editor
 * - Daily Lectionary (OT + NT + Psalm) with local progress check-offs
 * - Sundays & Major Festivals (Christian Worship 3-Year Lectionary)
 * - Live WELS RSS Integration (Through My Bible + WELS Daily Devotions)
 *   with automatic Scripture link extraction & Wartburg Project Daily link
 * ============================================================================ */

(function () {
    'use strict';

    if (window.__lfLiturgicalPlanLoaded) return;
    window.__lfLiturgicalPlanLoaded = true;

    const STORAGE_KEY = 'lexflow_wels_liturgical_progress_v1';
    const FEED_CACHE_KEY = 'lexflow_wels_feeds_cache_v1';

    /* =========================================================================
       1. WELS CHURCH YEAR SEASONS & LITURGICAL COLOR PALETTE
       ========================================================================= */
    const SEASONS = [
        {
            id: 'advent',
            name: 'Advent',
            colorName: 'Blue',
            meaning: 'Hope, watchful expectation & preparation for Christ our King',
            bg: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)',
            solid: '#1d4ed8',
            border: '#93c5fd',
            pillBg: 'rgba(29, 78, 216, 0.14)',
            pillText: '#1d4ed8',
            darkPillText: '#93c5fd',
            icon: 'fa-star'
        },
        {
            id: 'christmas',
            name: 'Christmas',
            colorName: 'White & Gold',
            meaning: 'Purity, joy & light in the Incarnation of the Son of God',
            bg: 'linear-gradient(135deg, #d97706, #92400e)',
            solid: '#d97706',
            border: '#fde68a',
            pillBg: 'rgba(217, 119, 6, 0.14)',
            pillText: '#b45309',
            darkPillText: '#fcd34d',
            icon: 'fa-sun'
        },
        {
            id: 'epiphany',
            name: 'Epiphany',
            colorName: 'Green (Festivals: White)',
            meaning: 'Christ revealed as Light to the Gentiles & growth in faith',
            bg: 'linear-gradient(135deg, #059669, #065f46)',
            solid: '#059669',
            border: '#6ee7b7',
            pillBg: 'rgba(5, 150, 105, 0.14)',
            pillText: '#047857',
            darkPillText: '#6ee7b7',
            icon: 'fa-sparkles'
        },
        {
            id: 'lent',
            name: 'Lent',
            colorName: 'Purple',
            meaning: 'Repentance, reflection & solemn preparation for the cross',
            bg: 'linear-gradient(135deg, #7c3aed, #4c1d95)',
            solid: '#7c3aed',
            border: '#ddd6fe',
            pillBg: 'rgba(124, 58, 237, 0.14)',
            pillText: '#6d28d9',
            darkPillText: '#c4b5fd',
            icon: 'fa-cross'
        },
        {
            id: 'holyweek',
            name: 'Holy Week',
            colorName: 'Scarlet (Thu: White · Fri: Black)',
            meaning: 'The Passion, atoning blood & sacrificial death of our Savior',
            bg: 'linear-gradient(135deg, #991b1b, #450a0a)',
            solid: '#991b1b',
            border: '#fca5a5',
            pillBg: 'rgba(153, 27, 27, 0.16)',
            pillText: '#991b1b',
            darkPillText: '#fca5a5',
            icon: 'fa-crown'
        },
        {
            id: 'easter',
            name: 'Easter',
            colorName: 'White & Gold',
            meaning: 'Resurrection victory, new life & Ascension glory',
            bg: 'linear-gradient(135deg, #ca8a04, #854d0e)',
            solid: '#ca8a04',
            border: '#fef08a',
            pillBg: 'rgba(202, 138, 4, 0.16)',
            pillText: '#a16207',
            darkPillText: '#fde047',
            icon: 'fa-dove'
        },
        {
            id: 'pentecost',
            name: 'Pentecost',
            colorName: 'Green (Day: Red · Trinity: White)',
            meaning: 'The Holy Spirit & growing in Christian discipleship',
            bg: 'linear-gradient(135deg, #15803d, #14532d)',
            solid: '#15803d',
            border: '#86efac',
            pillBg: 'rgba(21, 128, 61, 0.14)',
            pillText: '#15803d',
            darkPillText: '#86efac',
            icon: 'fa-seedling'
        },
        {
            id: 'endtimes',
            name: 'End Times',
            colorName: 'Red (Christ the King: White)',
            meaning: 'Reformation heritage, Last Judgment, Saints Triumphant & Christ the King',
            bg: 'linear-gradient(135deg, #dc2626, #7f1d1d)',
            solid: '#dc2626',
            border: '#fecaca',
            pillBg: 'rgba(220, 38, 38, 0.14)',
            pillText: '#b91c1c',
            darkPillText: '#fca5a5',
            icon: 'fa-fire'
        }
    ];
    const SEASON_BY_ID = Object.fromEntries(SEASONS.map((s) => [s.id, s]));

    /* =========================================================================
       2. EXACT LITURGICAL DATE CALCULATIONS (ANY CHURCH YEAR)
       ========================================================================= */
    function makeUtcDate(y, m, d) {
        return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    }

    function addDays(dateObj, days) {
        const d = new Date(dateObj.getTime());
        d.setUTCDate(d.getUTCDate() + days);
        return d;
    }

    function dateKey(d) {
        const y = d.getUTCFullYear();
        const m = String(d.getUTCMonth() + 1).padStart(2, '0');
        const day = String(d.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function getTodayUtcDate() {
        const now = new Date();
        return makeUtcDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
    }

    function formatShortDate(d) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${months[d.getUTCMonth()]} ${d.getUTCDate()}`;
    }

    function formatFullDate(d) {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${days[d.getUTCDay()]}, ${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
    }

    // Meeus/Jones/Butcher Anonymous Gregorian Easter algorithm
    function computeEasterSunday(year) {
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31);
        const day = ((h + l - 7 * m + 114) % 31) + 1;
        return makeUtcDate(year, month, day);
    }

    // Advent 1 = 4th Sunday before Christmas Day (Nov 27 - Dec 3)
    function computeAdvent1(startYear) {
        const xmas = makeUtcDate(startYear, 12, 25);
        const dow = xmas.getUTCDay(); // 0=Sun..6=Sat
        const daysBackToAdvent4 = dow === 0 ? 7 : dow;
        return addDays(xmas, -(daysBackToAdvent4 + 21));
    }

    // Determine which Church Year (labeled by startYear / endYear, e.g. 2026-2027) a date falls into
    function getChurchYearStartForDate(d) {
        const y = d.getUTCFullYear();
        const adv1ThisYear = computeAdvent1(y);
        return d.getTime() >= adv1ThisYear.getTime() ? y : (y - 1);
    }

    function getLectionarySeriesLetter(startYear) {
        const mainYear = startYear + 1; // e.g., 2026-2027 -> mainYear 2027 -> 2027 % 3 === 2 -> Series B (Wait: check!)
        // Wait: 2025-2026 = Year A (2026 % 3 = 1); 2026-2027 = Year B (2027 % 3 = 2); 2027-2028 = Year C (2028 % 3 = 0)
        const r = mainYear % 3;
        return r === 1 ? 'A' : (r === 2 ? 'B' : 'C');
    }

    function computeChurchYearAnchors(startYear) {
        const endYear = startYear + 1;
        const advent1 = computeAdvent1(startYear);
        const nextAdvent1 = computeAdvent1(endYear);
        const christmas = makeUtcDate(startYear, 12, 25);
        const epiphany = makeUtcDate(endYear, 1, 6);
        const easter = computeEasterSunday(endYear);
        const ashWednesday = addDays(easter, -46);
        const palmSunday = addDays(easter, -7);
        const maundyThursday = addDays(easter, -3);
        const goodFriday = addDays(easter, -2);
        const ascension = addDays(easter, 39);
        const pentecost = addDays(easter, 49);
        const holyTrinity = addDays(easter, 56);
        const endTimesStart = addDays(nextAdvent1, -28); // 4 weeks before next Advent 1 (Reformation -> Christ the King)
        const christTheKing = addDays(nextAdvent1, -7);
        const yearEnd = addDays(nextAdvent1, -1);

        const seasonRanges = [
            { id: 'advent',    start: advent1,       end: addDays(christmas, -1) },
            { id: 'christmas', start: christmas,     end: addDays(epiphany, -1) },
            { id: 'epiphany',  start: epiphany,      end: addDays(ashWednesday, -1) },
            { id: 'lent',      start: ashWednesday,  end: addDays(palmSunday, -1) },
            { id: 'holyweek',  start: palmSunday,    end: addDays(easter, -1) },
            { id: 'easter',    start: easter,        end: addDays(pentecost, -1) },
            { id: 'pentecost', start: pentecost,     end: addDays(endTimesStart, -1) },
            { id: 'endtimes',  start: endTimesStart, end: yearEnd }
        ].map((r) => {
            const days = Math.round((r.end.getTime() - r.start.getTime()) / 86400000) + 1;
            return { ...SEASON_BY_ID[r.id], start: r.start, end: r.end, days };
        });

        const totalDays = seasonRanges.reduce((acc, s) => acc + s.days, 0);
        return {
            startYear,
            endYear,
            series: getLectionarySeriesLetter(startYear),
            advent1,
            christmas,
            epiphany,
            ashWednesday,
            palmSunday,
            maundyThursday,
            goodFriday,
            easter,
            ascension,
            pentecost,
            holyTrinity,
            endTimesStart,
            christTheKing,
            yearEnd,
            seasonRanges,
            totalDays
        };
    }

    /* =========================================================================
       3. DAILY LECTIONARY POOLS (WELS / LUTHERAN CHURCH YEAR READING PLAN)
       Each day receives an OT Reading + NT Reading + Seasonal Psalm
       ========================================================================= */
    const SEASON_DAILY_PLANS = {
        advent: {
            psalms: ['Psalm 24', 'Psalm 25', 'Psalm 80', 'Psalm 85', 'Psalm 122', 'Psalm 130', 'Psalm 146'],
            ot: [
                'Isaiah 1:1-20', 'Isaiah 2:1-22', 'Isaiah 5:1-25', 'Isaiah 6:1-13', 'Isaiah 7:1-25', 'Isaiah 8:1-22', 'Isaiah 9:1-7',
                'Isaiah 14:1-23', 'Isaiah 24:1-13', 'Isaiah 24:14-25:12', 'Isaiah 26:1-19', 'Isaiah 28:14-29', 'Isaiah 29:1-14', 'Isaiah 29:15-30:14',
                'Isaiah 30:15-26', 'Isaiah 30:27-31:9', 'Isaiah 32:1-20', 'Isaiah 33:1-24', 'Isaiah 34:1-17', 'Isaiah 35:1-10', 'Isaiah 40:1-17',
                'Isaiah 40:18-31', 'Isaiah 41:1-20', 'Isaiah 42:1-25', 'Isaiah 43:1-24', 'Isaiah 44:1-20', 'Isaiah 44:21-45:13', 'Isaiah 45:14-25'
            ],
            nt: [
                '1 Peter 1:1-12', '1 Peter 1:13-25', '1 Peter 2:1-12', '1 Peter 2:13-25', '1 Peter 3:1-22', '1 Peter 4:1-19', '1 Peter 5:1-14',
                '2 Peter 3:1-18', '1 John 1:1-2:14', '1 John 2:15-29', '1 John 3:1-24', '1 John 4:1-21', '1 John 5:1-21', '2 John 1:1-13',
                '3 John 1:1-14', 'Revelation 1:1-20', 'Revelation 2:1-29', 'Revelation 3:1-22', 'Revelation 4:1-11', 'Revelation 5:1-14', 'Revelation 7:1-17',
                'Luke 1:1-25', 'Luke 1:26-38', 'Luke 1:39-56', 'Luke 1:57-80', 'Matthew 1:1-25', 'Galatians 4:1-7', 'Titus 2:11-15'
            ]
        },
        christmas: {
            psalms: ['Psalm 98', 'Psalm 96', 'Psalm 97', 'Psalm 148', 'Psalm 111', 'Psalm 90'],
            ot: [
                'Isaiah 9:2-7', 'Isaiah 49:1-18', 'Isaiah 49:22-50:11', 'Isaiah 51:1-16', 'Isaiah 51:17-52:12', 'Isaiah 54:1-17',
                'Isaiah 55:1-13', 'Isaiah 58:1-14', 'Isaiah 59:1-21', 'Isaiah 60:1-22', 'Isaiah 61:1-11', 'Isaiah 62:1-12'
            ],
            nt: [
                'Luke 2:1-20', 'John 1:1-18', 'Matthew 2:1-12', 'Matthew 2:13-23', 'Luke 2:21-40', 'Luke 2:41-52',
                'Hebrews 1:1-14', 'Hebrews 2:1-18', 'Colossians 1:15-23', 'Titus 3:1-8', '1 Timothy 3:14-16', 'Philippians 2:1-11'
            ]
        },
        epiphany: {
            psalms: ['Psalm 72', 'Psalm 29', 'Psalm 36', 'Psalm 27', 'Psalm 112', 'Psalm 99', 'Psalm 2'],
            ot: [
                'Isaiah 60:1-6', 'Isaiah 63:1-19', 'Isaiah 64:1-12', 'Isaiah 65:1-25', 'Isaiah 66:1-24',
                'Genesis 1:1-25', 'Genesis 1:26-2:3', 'Genesis 2:4-25', 'Genesis 3:1-24', 'Genesis 4:1-26', 'Genesis 6:1-22', 'Genesis 7:1-24',
                'Genesis 8:1-22', 'Genesis 9:1-29', 'Genesis 11:1-9', 'Genesis 12:1-20', 'Genesis 13:1-18', 'Genesis 15:1-21', 'Genesis 17:1-27',
                'Genesis 18:1-33', 'Genesis 21:1-21', 'Genesis 22:1-19', 'Genesis 24:1-28', 'Genesis 25:19-34', 'Genesis 27:1-29', 'Genesis 28:1-22',
                'Genesis 29:1-30', 'Genesis 32:1-32', 'Genesis 35:1-29', 'Genesis 37:1-36', 'Genesis 39:1-23', 'Genesis 40:1-23', 'Genesis 41:1-40',
                'Genesis 42:1-38', 'Genesis 43:1-34', 'Genesis 44:1-34', 'Genesis 45:1-28', 'Genesis 46:1-34', 'Genesis 47:1-31', 'Genesis 48:1-22',
                'Genesis 49:1-33', 'Genesis 50:1-26', 'Job 1:1-22', 'Job 2:1-13', 'Job 3:1-26', 'Job 19:1-27', 'Job 38:1-41', 'Job 42:1-17',
                'Exodus 1:1-22', 'Exodus 2:1-25', 'Exodus 3:1-22', 'Exodus 4:1-31', 'Exodus 5:1-23', 'Exodus 6:1-13', 'Exodus 7:1-25',
                'Exodus 8:1-32', 'Exodus 9:1-35', 'Exodus 10:1-29', 'Exodus 11:1-10', 'Exodus 12:1-28', 'Exodus 12:29-51', 'Exodus 13:1-22'
            ],
            nt: [
                'Matthew 2:1-12', 'John 1:19-34', 'John 1:35-51', 'John 2:1-25', 'John 3:1-21', 'John 3:22-36', 'John 4:1-26',
                'John 4:27-42', 'John 4:43-54', 'John 5:1-18', 'John 5:19-30', 'John 5:31-47', 'John 6:1-21', 'John 6:22-40',
                'John 6:41-59', 'John 6:60-71', 'John 7:1-24', 'John 7:25-53', 'John 8:1-20', 'John 8:21-38', 'John 8:39-59',
                'John 9:1-23', 'John 9:24-41', 'John 10:1-21', 'John 10:22-42', 'John 11:1-27', 'John 11:28-57', 'Mark 1:1-20',
                'Mark 1:21-45', 'Mark 2:1-28', 'Mark 3:1-35', 'Mark 4:1-25', 'Mark 4:26-41', 'Mark 5:1-20', 'Mark 5:21-43',
                'Mark 6:1-29', 'Mark 6:30-56', 'Mark 7:1-23', 'Mark 7:24-37', 'Mark 8:1-21', 'Mark 8:22-38', 'Mark 9:1-29',
                'Romans 1:1-17', 'Romans 1:18-32', 'Romans 2:1-29', 'Romans 3:1-31', 'Romans 4:1-25', 'Romans 5:1-21', 'Romans 6:1-23',
                'Romans 7:1-25', 'Romans 8:1-17', 'Romans 8:18-39', 'Romans 9:1-33', 'Romans 10:1-21', 'Romans 11:1-36', 'Romans 12:1-21',
                'Romans 13:1-14', 'Romans 14:1-23', 'Romans 15:1-33', 'Romans 16:1-27', '2 Peter 1:12-21', 'Matthew 17:1-9'
            ]
        },
        lent: {
            psalms: ['Psalm 51', 'Psalm 32', 'Psalm 91', 'Psalm 25', 'Psalm 130', 'Psalm 27', 'Psalm 42', 'Psalm 143'],
            ot: [
                'Joel 2:12-19', 'Exodus 14:1-31', 'Exodus 15:1-27', 'Exodus 16:1-36', 'Exodus 17:1-16', 'Exodus 19:1-25', 'Exodus 20:1-26',
                'Exodus 24:1-18', 'Exodus 32:1-35', 'Exodus 33:1-23', 'Exodus 34:1-35', 'Exodus 40:1-38', 'Leviticus 16:1-34', 'Leviticus 19:1-18',
                'Numbers 11:1-35', 'Numbers 12:1-16', 'Numbers 13:1-33', 'Numbers 14:1-45', 'Numbers 16:1-35', 'Numbers 20:1-29', 'Numbers 21:1-20',
                'Numbers 22:1-41', 'Numbers 23:1-30', 'Numbers 24:1-25', 'Jeremiah 7:1-26', 'Jeremiah 11:1-23', 'Jeremiah 18:1-23', 'Jeremiah 20:7-18',
                'Jeremiah 26:1-24', 'Jeremiah 31:1-20', 'Jeremiah 31:27-37', 'Lamentations 1:1-22', 'Lamentations 2:1-22', 'Lamentations 3:1-36', 'Lamentations 3:37-66',
                'Lamentations 5:1-22', 'Zechariah 9:9-17', 'Zechariah 11:4-17', 'Zechariah 12:1-14', 'Zechariah 13:1-9'
            ],
            nt: [
                'Matthew 6:1-21', 'Mark 9:30-50', 'Mark 10:1-31', 'Mark 10:32-52', 'Mark 11:1-33', 'Mark 12:1-27', 'Mark 12:28-44',
                'Mark 13:1-37', '1 Corinthians 1:1-31', '1 Corinthians 2:1-16', '1 Corinthians 3:1-23', '1 Corinthians 4:1-21', '1 Corinthians 5:1-13', '1 Corinthians 6:1-20',
                '1 Corinthians 7:1-40', '1 Corinthians 8:1-13', '1 Corinthians 9:1-27', '1 Corinthians 10:1-33', '1 Corinthians 11:17-34', '1 Corinthians 12:1-31', '1 Corinthians 13:1-13',
                '1 Corinthians 14:1-25', '2 Corinthians 1:1-24', '2 Corinthians 2:1-17', '2 Corinthians 3:1-18', '2 Corinthians 4:1-18', '2 Corinthians 5:1-21', '2 Corinthians 6:1-18',
                '2 Corinthians 7:1-16', '2 Corinthians 8:1-24', '2 Corinthians 9:1-15', '2 Corinthians 10:1-18', '2 Corinthians 11:1-33', '2 Corinthians 12:1-21', '2 Corinthians 13:1-14',
                'Hebrews 3:1-19', 'Hebrews 4:1-16', 'Hebrews 5:1-14', 'Hebrews 7:1-28', 'Hebrews 9:1-28'
            ]
        },
        holyweek: {
            psalms: ['Psalm 118', 'Psalm 36', 'Psalm 71', 'Psalm 70', 'Psalm 116', 'Psalm 22', 'Psalm 31'],
            ot: [
                'Zechariah 9:9-12', 'Isaiah 42:1-9', 'Isaiah 49:1-7', 'Isaiah 50:4-10', 'Exodus 12:1-14', 'Isaiah 52:13-53:12', 'Job 14:1-14'
            ],
            nt: [
                'Mark 11:1-11', 'John 12:1-26', 'John 12:27-50', 'Luke 22:1-38', 'John 13:1-35', 'John 18:1-19:42', 'Matthew 27:57-66'
            ]
        },
        easter: {
            psalms: ['Psalm 118', 'Psalm 16', 'Psalm 23', 'Psalm 66', 'Psalm 98', 'Psalm 47', 'Psalm 110'],
            ot: [
                'Exodus 15:1-18', 'Isaiah 25:6-9', 'Isaiah 26:1-19', 'Ezekiel 37:1-14', 'Daniel 12:1-13', 'Hosea 6:1-6', 'Jonah 2:1-10',
                'Deuteronomy 1:1-18', 'Deuteronomy 4:1-20', 'Deuteronomy 4:21-40', 'Deuteronomy 5:1-22', 'Deuteronomy 6:1-25', 'Deuteronomy 7:1-26', 'Deuteronomy 8:1-20',
                'Deuteronomy 9:1-29', 'Deuteronomy 10:1-22', 'Deuteronomy 11:1-32', 'Deuteronomy 18:9-22', 'Deuteronomy 26:1-19', 'Deuteronomy 28:1-14', 'Deuteronomy 30:1-20',
                'Deuteronomy 31:1-30', 'Deuteronomy 32:1-47', 'Deuteronomy 34:1-12', 'Joshua 1:1-18', 'Joshua 2:1-24', 'Joshua 3:1-17', 'Joshua 4:1-24',
                'Joshua 5:1-15', 'Joshua 6:1-27', 'Joshua 7:1-26', 'Joshua 8:1-35', 'Joshua 10:1-27', 'Joshua 23:1-16', 'Joshua 24:1-33',
                'Ruth 1:1-22', 'Ruth 2:1-23', 'Ruth 3:1-18', 'Ruth 4:1-22', '2 Kings 2:1-18', 'Psalm 47:1-9', 'Psalm 110:1-7',
                'Psalm 68:1-20', 'Ezekiel 36:22-36', 'Joel 2:28-32', 'Isaiah 44:1-8', 'Numbers 11:24-30', 'Zechariah 4:1-14', 'Ezekiel 47:1-12'
            ],
            nt: [
                'Mark 16:1-8', 'John 20:1-18', 'Luke 24:13-35', 'Luke 24:36-53', 'John 20:19-31', 'John 21:1-25', '1 Corinthians 15:1-28',
                '1 Corinthians 15:29-58', 'Acts 1:1-26', 'Acts 2:1-21', 'Acts 2:22-47', 'Acts 3:1-26', 'Acts 4:1-37', 'Acts 5:1-42',
                'Acts 6:1-15', 'Acts 7:1-60', 'Acts 8:1-40', 'Acts 9:1-43', 'Acts 10:1-48', 'Acts 11:1-30', 'Acts 12:1-25',
                'Acts 13:1-52', 'Acts 14:1-28', 'Acts 15:1-41', 'Acts 16:1-40', 'Acts 17:1-34', 'Acts 18:1-28', 'Acts 19:1-41',
                'Acts 20:1-38', 'Acts 21:1-40', 'Acts 22:1-30', 'Acts 23:1-35', 'Acts 24:1-27', 'Acts 25:1-27', 'Acts 26:1-32',
                'Acts 27:1-44', 'Acts 28:1-31', 'Colossians 1:1-29', 'Colossians 2:1-23', 'Colossians 3:1-25', 'Colossians 4:1-18', 'Ephesians 1:1-23',
                'Ephesians 2:1-22', 'Ephesians 3:1-21', 'Ephesians 4:1-32', 'Ephesians 5:1-33', 'Ephesians 6:1-24', 'John 14:1-31', 'John 16:1-33'
            ]
        },
        pentecost: {
            psalms: ['Psalm 104', 'Psalm 8', 'Psalm 1', 'Psalm 19', 'Psalm 34', 'Psalm 84', 'Psalm 103', 'Psalm 119:1-16', 'Psalm 121', 'Psalm 139', 'Psalm 145'],
            ot: [
                'Judges 2:1-23', 'Judges 4:1-24', 'Judges 6:1-40', 'Judges 7:1-25', 'Judges 13:1-25', 'Judges 14:1-20', 'Judges 16:1-31',
                '1 Samuel 1:1-28', '1 Samuel 2:1-26', '1 Samuel 3:1-21', '1 Samuel 4:1-22', '1 Samuel 7:1-17', '1 Samuel 8:1-22', '1 Samuel 9:1-27',
                '1 Samuel 10:1-27', '1 Samuel 12:1-25', '1 Samuel 13:1-23', '1 Samuel 15:1-35', '1 Samuel 16:1-23', '1 Samuel 17:1-58', '1 Samuel 18:1-30',
                '1 Samuel 19:1-24', '1 Samuel 20:1-42', '1 Samuel 24:1-22', '1 Samuel 26:1-25', '1 Samuel 28:1-25', '1 Samuel 31:1-13',
                '2 Samuel 1:1-27', '2 Samuel 5:1-25', '2 Samuel 6:1-23', '2 Samuel 7:1-29', '2 Samuel 9:1-13', '2 Samuel 11:1-27', '2 Samuel 12:1-25',
                '2 Samuel 15:1-37', '2 Samuel 18:1-33', '2 Samuel 22:1-51', '2 Samuel 24:1-25',
                '1 Kings 1:1-53', '1 Kings 2:1-12', '1 Kings 3:1-28', '1 Kings 5:1-18', '1 Kings 8:1-66', '1 Kings 9:1-28', '1 Kings 10:1-29',
                '1 Kings 11:1-43', '1 Kings 12:1-33', '1 Kings 17:1-24', '1 Kings 18:1-46', '1 Kings 19:1-21', '1 Kings 21:1-29', '1 Kings 22:1-40',
                '2 Kings 1:1-18', '2 Kings 2:1-25', '2 Kings 4:1-44', '2 Kings 5:1-27', '2 Kings 6:1-23', '2 Kings 17:1-23', '2 Kings 18:1-37',
                '2 Kings 19:1-37', '2 Kings 20:1-21', '2 Kings 22:1-20', '2 Kings 23:1-30', '2 Kings 25:1-30',
                'Ezra 1:1-11', 'Ezra 3:1-13', 'Ezra 6:1-22', 'Ezra 7:1-28', 'Nehemiah 1:1-11', 'Nehemiah 2:1-20', 'Nehemiah 4:1-23',
                'Nehemiah 6:1-19', 'Nehemiah 8:1-18', 'Nehemiah 9:1-38', 'Esther 1:1-22', 'Esther 2:1-23', 'Esther 3:1-15', 'Esther 4:1-17',
                'Esther 5:1-14', 'Esther 6:1-14', 'Esther 7:1-10', 'Esther 8:1-17', 'Esther 9:1-32',
                'Proverbs 1:1-33', 'Proverbs 2:1-22', 'Proverbs 3:1-35', 'Proverbs 4:1-27', 'Proverbs 8:1-36', 'Proverbs 9:1-18', 'Proverbs 10:1-32',
                'Proverbs 15:1-33', 'Proverbs 16:1-33', 'Proverbs 22:1-29', 'Proverbs 31:1-31',
                'Ecclesiastes 1:1-18', 'Ecclesiastes 3:1-22', 'Ecclesiastes 5:1-20', 'Ecclesiastes 12:1-14',
                'Jeremiah 1:1-19', 'Jeremiah 2:1-19', 'Jeremiah 9:1-26', 'Jeremiah 17:1-27', 'Jeremiah 23:1-29', 'Jeremiah 29:1-14', 'Jeremiah 33:1-26',
                'Ezekiel 1:1-28', 'Ezekiel 2:1-3:15', 'Ezekiel 18:1-32', 'Ezekiel 33:1-20', 'Ezekiel 34:1-31', 'Ezekiel 36:1-38', 'Ezekiel 37:1-28',
                'Hosea 1:1-11', 'Hosea 2:1-23', 'Hosea 11:1-12', 'Hosea 14:1-9', 'Amos 1:1-15', 'Amos 5:1-27', 'Amos 7:1-17', 'Amos 9:1-15',
                'Jonah 1:1-17', 'Jonah 3:1-10', 'Jonah 4:1-11', 'Micah 1:1-16', 'Micah 4:1-13', 'Micah 5:1-15', 'Micah 6:1-16', 'Micah 7:1-20',
                'Habakkuk 1:1-17', 'Habakkuk 2:1-20', 'Habakkuk 3:1-19', 'Haggai 1:1-15', 'Haggai 2:1-23', 'Zechariah 1:1-21', 'Zechariah 3:1-10',
                'Zechariah 8:1-23', 'Malachi 1:1-14', 'Malachi 2:1-17', 'Malachi 3:1-18', 'Malachi 4:1-6'
            ],
            nt: [
                'Luke 3:1-22', 'Luke 4:1-30', 'Luke 4:31-44', 'Luke 5:1-39', 'Luke 6:1-26', 'Luke 6:27-49', 'Luke 7:1-35',
                'Luke 7:36-50', 'Luke 8:1-25', 'Luke 8:26-56', 'Luke 9:1-27', 'Luke 9:28-62', 'Luke 10:1-24', 'Luke 10:25-42',
                'Luke 11:1-28', 'Luke 11:29-54', 'Luke 12:1-34', 'Luke 12:35-59', 'Luke 13:1-35', 'Luke 14:1-35', 'Luke 15:1-32',
                'Luke 16:1-31', 'Luke 17:1-37', 'Luke 18:1-43', 'Luke 19:1-27', 'Luke 19:28-48', 'Luke 20:1-47', 'Luke 21:1-38',
                'Galatians 1:1-24', 'Galatians 2:1-21', 'Galatians 3:1-29', 'Galatians 4:1-31', 'Galatians 5:1-26', 'Galatians 6:1-18',
                'Philippians 1:1-30', 'Philippians 2:1-30', 'Philippians 3:1-21', 'Philippians 4:1-23',
                '1 Thessalonians 1:1-10', '1 Thessalonians 2:1-20', '1 Thessalonians 3:1-13', '1 Thessalonians 4:1-18', '1 Thessalonians 5:1-28',
                '2 Thessalonians 1:1-12', '2 Thessalonians 2:1-17', '2 Thessalonians 3:1-18',
                '1 Timothy 1:1-20', '1 Timothy 2:1-15', '1 Timothy 3:1-16', '1 Timothy 4:1-16', '1 Timothy 5:1-25', '1 Timothy 6:1-21',
                '2 Timothy 1:1-18', '2 Timothy 2:1-26', '2 Timothy 3:1-17', '2 Timothy 4:1-22', 'Titus 1:1-16', 'Titus 2:1-15', 'Titus 3:1-15', 'Philemon 1:1-25',
                'James 1:1-27', 'James 2:1-26', 'James 3:1-18', 'James 4:1-17', 'James 5:1-20',
                'Hebrews 6:1-20', 'Hebrews 8:1-13', 'Hebrews 10:1-39', 'Hebrews 11:1-22', 'Hebrews 11:23-40', 'Hebrews 12:1-29', 'Hebrews 13:1-25',
                'Matthew 3:1-17', 'Matthew 4:1-25', 'Matthew 5:1-20', 'Matthew 5:21-48', 'Matthew 6:1-34', 'Matthew 7:1-29', 'Matthew 8:1-34',
                'Matthew 9:1-38', 'Matthew 10:1-42', 'Matthew 11:1-30', 'Matthew 12:1-50', 'Matthew 13:1-30', 'Matthew 13:31-58', 'Matthew 14:1-36',
                'Matthew 15:1-39', 'Matthew 16:1-28', 'Matthew 17:1-27', 'Matthew 18:1-35', 'Matthew 19:1-30', 'Matthew 20:1-34', 'Matthew 21:1-46',
                'Matthew 22:1-46', 'Matthew 23:1-39'
            ]
        },
        endtimes: {
            psalms: ['Psalm 46', 'Psalm 90', 'Psalm 149', 'Psalm 93', 'Psalm 145', 'Psalm 146', 'Psalm 47'],
            ot: [
                'Jeremiah 31:31-34', 'Daniel 1:1-21', 'Daniel 2:1-23', 'Daniel 2:24-49', 'Daniel 3:1-30', 'Daniel 4:1-37', 'Daniel 5:1-31',
                'Daniel 6:1-28', 'Daniel 7:1-28', 'Daniel 8:1-27', 'Daniel 9:1-27', 'Daniel 10:1-21', 'Daniel 11:36-12:13', 'Joel 2:1-32',
                'Joel 3:1-21', 'Zephaniah 1:1-18', 'Zephaniah 2:1-15', 'Zephaniah 3:1-20', 'Isaiah 25:6-9', 'Isaiah 51:4-6', 'Isaiah 65:17-25',
                'Isaiah 66:18-24', 'Malachi 3:1-18', 'Malachi 4:1-6', 'Ezekiel 34:11-24', '2 Samuel 23:1-7', 'Daniel 7:13-14', 'Isaiah 11:1-10'
            ],
            nt: [
                'Romans 3:19-28', 'Matthew 24:1-28', 'Matthew 24:29-51', 'Matthew 25:1-30', 'Matthew 25:31-46', 'Jude 1:1-25', '2 Peter 1:1-21',
                '2 Peter 2:1-22', 'Revelation 6:1-17', 'Revelation 7:9-17', 'Revelation 8:1-13', 'Revelation 10:1-11', 'Revelation 11:1-19', 'Revelation 12:1-17',
                'Revelation 13:1-18', 'Revelation 14:1-20', 'Revelation 15:1-8', 'Revelation 17:1-18', 'Revelation 18:1-24', 'Revelation 19:1-21', 'Revelation 20:1-15',
                'Revelation 21:1-14', 'Revelation 21:15-27', 'Revelation 22:1-21', '1 Thessalonians 4:13-5:11', 'Colossians 1:13-20', 'John 18:33-37', '1 Corinthians 15:20-28'
            ]
        }
    };

    /* =========================================================================
       4. WELS CHRISTIAN WORSHIP SUNDAYS & MAJOR FESTIVALS (SERIES A, B, C)
       ========================================================================= */
    function buildSundaysAndFestivals(anchors) {
        const S = anchors.series;
        const pick = (a, b, c) => (S === 'A' ? a : (S === 'B' ? b : c));

        const list = [
            // ADVENT
            { date: anchors.advent1, season: 'advent', color: 'Blue', title: `First Sunday in Advent (Series ${S})`,
              first: pick('Isaiah 2:1-5', 'Isaiah 64:1-9', 'Jeremiah 33:14-16'),
              psalm: pick('Psalm 122', 'Psalm 80', 'Psalm 25'),
              second: pick('Romans 13:11-14', '1 Corinthians 1:3-9', '1 Thessalonians 3:9-13'),
              gospel: pick('Matthew 21:1-11', 'Mark 11:1-10', 'Luke 19:28-40') },
            { date: addDays(anchors.advent1, 7), season: 'advent', color: 'Blue', title: 'Second Sunday in Advent',
              first: pick('Isaiah 11:1-10', 'Isaiah 40:1-11', 'Malachi 3:1-7'),
              psalm: pick('Psalm 72', 'Psalm 85', 'Psalm 66'),
              second: pick('Romans 15:4-13', '2 Peter 3:8-14', 'Philippians 1:3-11'),
              gospel: pick('Matthew 3:1-12', 'Mark 1:1-8', 'Luke 3:1-6') },
            { date: addDays(anchors.advent1, 14), season: 'advent', color: 'Blue', title: 'Third Sunday in Advent',
              first: pick('Isaiah 35:1-10', 'Isaiah 61:1-11', 'Zephaniah 3:14-20'),
              psalm: pick('Psalm 146', 'Psalm 126', 'Isaiah 12:2-6'),
              second: pick('James 5:7-11', '1 Thessalonians 5:16-24', 'Philippians 4:4-7'),
              gospel: pick('Matthew 11:2-11', 'John 1:6-28', 'Luke 3:7-18') },
            { date: addDays(anchors.advent1, 21), season: 'advent', color: 'Blue', title: 'Fourth Sunday in Advent',
              first: pick('Isaiah 7:10-17', '2 Samuel 7:1-16', 'Micah 5:2-5'),
              psalm: pick('Psalm 24', 'Psalm 89', 'Psalm 80'),
              second: pick('Romans 1:1-7', 'Romans 16:25-27', 'Hebrews 10:5-10'),
              gospel: pick('Matthew 1:18-25', 'Luke 1:26-38', 'Luke 1:39-55') },

            // CHRISTMAS
            { date: addDays(anchors.christmas, -1), season: 'christmas', color: 'White & Gold', title: 'Christmas Eve',
              first: 'Isaiah 9:2-7', psalm: 'Psalm 96', second: 'Titus 2:11-14', gospel: 'Luke 2:1-20' },
            { date: anchors.christmas, season: 'christmas', color: 'White & Gold', title: 'The Nativity of Our Lord (Christmas Day)',
              first: 'Isaiah 52:7-10', psalm: 'Psalm 98', second: 'Hebrews 1:1-12', gospel: 'John 1:1-14' },

            // EPIPHANY
            { date: anchors.epiphany, season: 'epiphany', color: 'White & Gold', title: 'The Epiphany of Our Lord',
              first: 'Isaiah 60:1-6', psalm: 'Psalm 72', second: 'Ephesians 3:1-12', gospel: 'Matthew 2:1-12' },
            { date: (() => { const d = addDays(anchors.epiphany, (7 - anchors.epiphany.getUTCDay()) % 7 || 7); return d; })(),
              season: 'epiphany', color: 'White & Gold', title: 'Baptism of Our Lord (Epiphany 1)',
              first: pick('Isaiah 42:1-9', 'Genesis 1:1-5', 'Isaiah 43:1-7'),
              psalm: 'Psalm 29',
              second: pick('Romans 6:1-11', 'Romans 6:1-11', 'Titus 3:4-7'),
              gospel: pick('Matthew 3:13-17', 'Mark 1:4-11', 'Luke 3:15-22') },
            { date: addDays(anchors.ashWednesday, -3), season: 'epiphany', color: 'White & Gold', title: 'Transfiguration of Our Lord',
              first: pick('Exodus 24:9-18', '2 Kings 2:1-12', 'Exodus 34:29-35'),
              psalm: pick('Psalm 2', 'Psalm 50', 'Psalm 99'),
              second: pick('2 Peter 1:16-21', '2 Corinthians 4:3-6', '2 Corinthians 3:7-18'),
              gospel: pick('Matthew 17:1-9', 'Mark 9:2-9', 'Luke 9:28-36') },

            // LENT
            { date: anchors.ashWednesday, season: 'lent', color: 'Purple', title: 'Ash Wednesday',
              first: 'Joel 2:12-19', psalm: 'Psalm 51', second: '2 Corinthians 5:20-6:10', gospel: 'Matthew 6:1-21' },
            { date: addDays(anchors.ashWednesday, 4), season: 'lent', color: 'Purple', title: 'First Sunday in Lent',
              first: pick('Genesis 3:1-15', 'Genesis 22:1-18', 'Deuteronomy 26:1-11'),
              psalm: 'Psalm 91',
              second: pick('Romans 5:12-19', 'Romans 8:31-39', 'Romans 10:8-13'),
              gospel: pick('Matthew 4:1-11', 'Mark 1:9-15', 'Luke 4:1-13') },
            { date: addDays(anchors.ashWednesday, 11), season: 'lent', color: 'Purple', title: 'Second Sunday in Lent',
              first: pick('Genesis 12:1-9', 'Genesis 17:1-16', 'Jeremiah 26:8-15'),
              psalm: pick('Psalm 121', 'Psalm 22', 'Psalm 27'),
              second: pick('Romans 4:1-17', 'Romans 5:1-11', 'Philippians 3:17-4:1'),
              gospel: pick('John 3:1-17', 'Mark 8:31-38', 'Luke 13:31-35') },
            { date: addDays(anchors.ashWednesday, 18), season: 'lent', color: 'Purple', title: 'Third Sunday in Lent',
              first: pick('Exodus 17:1-7', 'Exodus 20:1-17', 'Exodus 3:1-15'),
              psalm: pick('Psalm 95', 'Psalm 19', 'Psalm 63'),
              second: pick('Romans 5:1-8', '1 Corinthians 1:18-25', '1 Corinthians 10:1-13'),
              gospel: pick('John 4:5-26', 'John 2:13-22', 'Luke 13:1-9') },
            { date: addDays(anchors.ashWednesday, 25), season: 'lent', color: 'Purple', title: 'Fourth Sunday in Lent',
              first: pick('1 Samuel 16:1-13', 'Numbers 21:4-9', 'Isaiah 12:1-6'),
              psalm: pick('Psalm 23', 'Psalm 32', 'Psalm 32'),
              second: pick('Ephesians 5:8-14', 'Ephesians 2:1-10', '2 Corinthians 5:16-21'),
              gospel: pick('John 9:1-41', 'John 3:14-21', 'Luke 15:1-32') },
            { date: addDays(anchors.ashWednesday, 32), season: 'lent', color: 'Purple', title: 'Fifth Sunday in Lent',
              first: pick('Ezekiel 37:1-14', 'Jeremiah 31:31-34', 'Isaiah 43:16-21'),
              psalm: pick('Psalm 130', 'Psalm 51', 'Psalm 126'),
              second: pick('Romans 8:6-11', 'Hebrews 5:7-10', 'Philippians 3:7-14'),
              gospel: pick('John 11:1-45', 'John 12:20-33', 'Luke 20:9-19') },

            // HOLY WEEK
            { date: anchors.palmSunday, season: 'holyweek', color: 'Scarlet', title: 'Palm Sunday / Sunday of the Passion',
              first: 'Zechariah 9:9-10', psalm: 'Psalm 118', second: 'Philippians 2:5-11',
              gospel: pick('Matthew 21:1-11', 'Mark 11:1-10', 'Luke 19:28-40') },
            { date: anchors.maundyThursday, season: 'holyweek', color: 'White', title: 'Holy Thursday (Maundy Thursday)',
              first: 'Exodus 12:1-14', psalm: 'Psalm 116', second: '1 Corinthians 11:23-32', gospel: 'John 13:1-35' },
            { date: anchors.goodFriday, season: 'holyweek', color: 'Black', title: 'Good Friday',
              first: 'Isaiah 52:13-53:12', psalm: 'Psalm 22', second: 'Hebrews 4:14-16', gospel: 'John 19:1-37' },

            // EASTER
            { date: anchors.easter, season: 'easter', color: 'White & Gold', title: 'The Resurrection of Our Lord (Easter Sunday)',
              first: 'Isaiah 25:6-9', psalm: 'Psalm 118', second: '1 Corinthians 15:1-11',
              gospel: pick('Matthew 28:1-10', 'Mark 16:1-8', 'Luke 24:1-12') },
            { date: addDays(anchors.easter, 7), season: 'easter', color: 'White & Gold', title: 'Second Sunday of Easter',
              first: pick('Acts 2:14-32', 'Acts 4:32-35', 'Acts 5:12-32'),
              psalm: 'Psalm 16',
              second: pick('1 Peter 1:3-9', '1 John 1:1-2:2', 'Revelation 1:4-18'),
              gospel: 'John 20:19-31' },
            { date: addDays(anchors.easter, 14), season: 'easter', color: 'White & Gold', title: 'Third Sunday of Easter',
              first: pick('Acts 2:36-41', 'Acts 3:11-20', 'Acts 9:1-20'),
              psalm: pick('Psalm 116', 'Psalm 4', 'Psalm 30'),
              second: pick('1 Peter 1:17-21', '1 John 3:1-7', 'Revelation 5:11-14'),
              gospel: pick('Luke 24:13-35', 'Luke 24:36-49', 'John 21:1-14') },
            { date: addDays(anchors.easter, 21), season: 'easter', color: 'White & Gold', title: 'Fourth Sunday of Easter (Good Shepherd)',
              first: pick('Acts 2:42-47', 'Acts 4:8-12', 'Acts 13:15-39'),
              psalm: 'Psalm 23',
              second: pick('1 Peter 2:19-25', '1 John 3:16-24', 'Revelation 7:9-17'),
              gospel: pick('John 10:1-10', 'John 10:11-18', 'John 10:22-30') },
            { date: addDays(anchors.easter, 28), season: 'easter', color: 'White & Gold', title: 'Fifth Sunday of Easter',
              first: pick('Acts 6:1-9', 'Acts 8:26-40', 'Acts 11:1-18'),
              psalm: pick('Psalm 33', 'Psalm 22', 'Psalm 148'),
              second: pick('1 Peter 2:4-10', '1 John 4:7-21', 'Revelation 21:1-6'),
              gospel: pick('John 14:1-12', 'John 15:1-8', 'John 13:31-35') },
            { date: anchors.ascension, season: 'easter', color: 'White & Gold', title: 'The Ascension of Our Lord',
              first: 'Acts 1:1-11', psalm: 'Psalm 47', second: 'Ephesians 1:15-23', gospel: 'Luke 24:44-53' },

            // PENTECOST & HOLY TRINITY
            { date: anchors.pentecost, season: 'pentecost', color: 'Red', title: 'The Day of Pentecost',
              first: pick('Numbers 11:24-30', 'Ezekiel 37:1-14', 'Genesis 11:1-9'),
              psalm: 'Psalm 104',
              second: 'Acts 2:1-21',
              gospel: pick('John 7:37-39', 'John 15:26-16:15', 'John 14:23-27') },
            { date: anchors.holyTrinity, season: 'pentecost', color: 'White & Gold', title: 'The Holy Trinity',
              first: pick('Genesis 1:1-2:3', 'Isaiah 6:1-8', 'Numbers 6:22-27'),
              psalm: 'Psalm 8',
              second: pick('2 Corinthians 13:11-14', 'Romans 8:12-17', 'Romans 5:1-5'),
              gospel: pick('Matthew 28:16-20', 'John 3:1-17', 'John 16:12-15') },
            { date: addDays(anchors.holyTrinity, 7), season: 'pentecost', color: 'Green', title: 'Second Sunday after Pentecost',
              first: pick('Deuteronomy 11:18-28', 'Deuteronomy 5:12-15', '1 Kings 8:22-43'),
              psalm: pick('Psalm 31', 'Psalm 81', 'Psalm 96'),
              second: pick('Romans 3:21-28', '2 Corinthians 4:5-12', 'Galatians 1:1-10'),
              gospel: pick('Matthew 7:21-29', 'Mark 2:23-3:6', 'Luke 7:1-10') },
            { date: addDays(anchors.holyTrinity, 35), season: 'pentecost', color: 'Green', title: 'Sixth Sunday after Pentecost',
              first: pick('Jeremiah 28:5-9', 'Lamentations 3:22-33', 'Isaiah 66:10-14'),
              psalm: pick('Psalm 89', 'Psalm 30', 'Psalm 66'),
              second: pick('Romans 6:12-23', '2 Corinthians 8:1-9', 'Galatians 6:1-16'),
              gospel: pick('Matthew 10:34-42', 'Mark 5:21-43', 'Luke 10:1-20') },
            { date: addDays(anchors.holyTrinity, 70), season: 'pentecost', color: 'Green', title: 'Eleventh Sunday after Pentecost',
              first: pick('1 Kings 19:9-18', 'Exodus 16:2-15', 'Genesis 15:1-6'),
              psalm: pick('Psalm 85', 'Psalm 78', 'Psalm 33'),
              second: pick('Romans 10:5-17', 'Ephesians 4:1-16', 'Hebrews 11:1-16'),
              gospel: pick('Matthew 14:22-33', 'John 6:24-35', 'Luke 12:32-40') },
            { date: addDays(anchors.holyTrinity, 105), season: 'pentecost', color: 'Green', title: 'Sixteenth Sunday after Pentecost',
              first: pick('Ezekiel 33:7-11', 'Isaiah 35:4-7', 'Exodus 32:7-14'),
              psalm: pick('Psalm 119:33-40', 'Psalm 146', 'Psalm 51'),
              second: pick('Romans 13:8-14', 'James 2:1-17', '1 Timothy 1:12-17'),
              gospel: pick('Matthew 18:15-20', 'Mark 7:31-37', 'Luke 15:1-10') },

            // END TIMES & REFORMATION
            { date: anchors.endTimesStart, season: 'endtimes', color: 'Red', title: 'End Time 1 — Reformation',
              first: 'Daniel 3:16-28', psalm: 'Psalm 46', second: 'Revelation 14:6-7', gospel: 'John 8:31-36' },
            { date: addDays(anchors.endTimesStart, 7), season: 'endtimes', color: 'Red', title: 'End Time 2 — Last Judgment',
              first: pick('Malachi 4:1-6', 'Daniel 12:1-3', 'Malachi 4:1-2'),
              psalm: 'Psalm 90',
              second: pick('1 Thessalonians 5:1-11', 'Hebrews 9:24-28', '2 Thessalonians 3:6-13'),
              gospel: pick('Matthew 25:31-46', 'Mark 13:24-37', 'Luke 21:5-19') },
            { date: addDays(anchors.endTimesStart, 14), season: 'endtimes', color: 'Red', title: 'End Time 3 — Saints Triumphant',
              first: 'Isaiah 25:6-9', psalm: 'Psalm 149', second: 'Revelation 7:9-17',
              gospel: pick('Matthew 5:1-12', 'John 11:32-44', 'Luke 20:27-38') },
            { date: anchors.christTheKing, season: 'endtimes', color: 'White & Gold', title: 'End Time 4 — Christ the King',
              first: pick('Ezekiel 34:11-24', 'Daniel 7:13-14', 'Jeremiah 23:1-6'),
              psalm: 'Psalm 93',
              second: pick('1 Corinthians 15:20-28', 'Revelation 1:4-8', 'Colossians 1:13-20'),
              gospel: pick('Matthew 25:31-46', 'John 18:33-37', 'Luke 23:35-43') }
        ];

        list.sort((a, b) => a.date.getTime() - b.date.getTime());
        return list;
    }

    function buildDailyScheduleForChurchYear(anchors) {
        const allDays = [];
        const sundaysMap = new Map();
        buildSundaysAndFestivals(anchors).forEach((sf) => sundaysMap.set(dateKey(sf.date), sf));

        anchors.seasonRanges.forEach((sRange) => {
            const plan = SEASON_DAILY_PLANS[sRange.id] || SEASON_DAILY_PLANS.pentecost;
            for (let offset = 0; offset < sRange.days; offset++) {
                const d = addDays(sRange.start, offset);
                const dk = dateKey(d);
                const festival = sundaysMap.get(dk) || null;
                const otRef = plan.ot[offset % plan.ot.length];
                const ntRef = plan.nt[offset % plan.nt.length];
                const psalmRef = festival ? festival.psalm : plan.psalms[offset % plan.psalms.length];
                const weekNum = Math.floor(offset / 7) + 1;
                const dayTitle = festival ? festival.title : `${sRange.name} · Week ${weekNum}`;
                const dayColor = festival ? festival.color : sRange.colorName;

                allDays.push({
                    date: d,
                    key: dk,
                    seasonId: sRange.id,
                    seasonName: sRange.name,
                    dayTitle,
                    colorLabel: dayColor,
                    isFestival: Boolean(festival),
                    ot: otRef,
                    nt: ntRef,
                    psalm: psalmRef,
                    festival
                });
            }
        });
        return allDays;
    }

    /* =========================================================================
       5. PROGRESS STORAGE & LIVE WELS ONLINE FEEDS (RSS2JSON + GRACEFUL FALLBACK)
       ========================================================================= */
    function getReadProgressMap() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (e) { return {}; }
    }

    function toggleDayReadStatus(dk) {
        const map = getReadProgressMap();
        if (map[dk]) delete map[dk];
        else map[dk] = Date.now();
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch (e) {}
        renderLiturgicalModalUI();
    }

    const BOOK_EXTRACT_REGEX = /\b((?:[1-3]\s*)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song of Solomon|Song of Songs|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation))\s+(\d+)(?::(\d+)(?:\s*[-–—]\s*(\d+(?::\d+)?))?)?/gi;

    function extractBibleRefsFromText(txt) {
        const clean = String(txt || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
        const found = [];
        const seen = new Set();
        let m;
        BOOK_EXTRACT_REGEX.lastIndex = 0;
        while ((m = BOOK_EXTRACT_REGEX.exec(clean)) !== null) {
            const ref = m[0].replace(/\s+/g, ' ').trim();
            const normKey = ref.toLowerCase();
            if (!seen.has(normKey)) {
                seen.add(normKey);
                found.push(ref);
            }
            if (found.length >= 4) break;
        }
        return found;
    }

    async function fetchWelsLiveFeeds(forceRefresh = false) {
        if (!forceRefresh) {
            try {
                const cachedRaw = localStorage.getItem(FEED_CACHE_KEY);
                if (cachedRaw) {
                    const parsed = JSON.parse(cachedRaw);
                    if (parsed && parsed.fetchedAt && (Date.now() - parsed.fetchedAt) < 30 * 60 * 1000) {
                        return parsed;
                    }
                }
            } catch (e) {}
        }

        const feeds = [
            { key: 'tmb', url: 'https://wels.net/bible3/feed/bible3/' },
            { key: 'daily', url: 'https://wels.net/dev-daily/feed/pt-dev-daily' }
        ];

        const result = { fetchedAt: Date.now(), tmb: [], daily: [], liveOk: false };
        await Promise.all(feeds.map(async (f) => {
            try {
                const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(f.url)}`;
                const res = await fetch(apiUrl);
                if (!res.ok) return;
                const json = await res.json();
                if (json && json.status === 'ok' && Array.isArray(json.items)) {
                    result.liveOk = true;
                    result[f.key] = json.items.slice(0, 7).map((it) => {
                        const combined = `${it.title || ''} ${it.description || ''} ${it.content || ''}`;
                        const snippet = String(it.description || it.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 260);
                        return {
                            title: String(it.title || '').trim(),
                            link: String(it.link || '').trim(),
                            pubDate: String(it.pubDate || '').trim(),
                            snippet,
                            refs: extractBibleRefsFromText(combined)
                        };
                    });
                }
            } catch (e) {}
        }));

        try { localStorage.setItem(FEED_CACHE_KEY, JSON.stringify(result)); } catch (e) {}
        return result;
    }

    /* =========================================================================
       6. HYPERLINK JUMP & DEVOTIONAL READING FOCUS MODE ENGINE
       Displays ONLY the verses for the chosen devotional reading, with a
       "← Back to Reading Plan" button right at the end of the passage!
       ========================================================================= */
    const devLinkRegistry = new Map();
    let devLinkSeq = 0;
    let activeDevotionalSession = null;
    let isInternalDevotionalJump = false;
    let devEditorObserver = null;
    let devHooksInstalled = false;

    function registerDevotionalLinkContext(ctx) {
        devLinkSeq++;
        const id = `__dev_${devLinkSeq}`;
        devLinkRegistry.set(id, ctx);
        return id;
    }

    function clearDevotionalLinkRegistry() {
        devLinkRegistry.clear();
        devLinkSeq = 0;
    }

    function ensureDevotionalFocusStyles() {
        if (document.getElementById('lfDevotionalFocusStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfDevotionalFocusStyles';
        st.textContent = `
            body.lf-devotional-focus-mode #flowEditor > *:not(.lf-dev-visible),
            html.lf-studio-active body.lf-devotional-focus-mode #flowEditor > *:not(.lf-dev-visible),
            html.lf-studio-active.lf-touch-device body.lf-devotional-focus-mode #flowEditor > *:not(.lf-dev-visible),
            html.lf-studio-active.lf-layout-paragraph body.hide-text-flow.lf-devotional-focus-mode #flowEditor > div[data-verse-num]:not(.lf-dev-visible),
            html.lf-studio-active.lf-touch-device.lf-layout-paragraph body.hide-text-flow.lf-devotional-focus-mode #flowEditor > div[data-verse-num]:not(.lf-dev-visible),
            html.lf-studio-active.lf-layout-paragraph body.hide-text-flow.lf-devotional-focus-mode #flowEditor > .lex-para-break:not(.lf-dev-visible),
            html.lf-studio-active body.lf-devotional-focus-mode #flowEditor > .lex-section-heading:not(.lf-dev-visible) {
                display: none !important;
            }
            html.lf-tablet-turbo body.lf-devotional-focus-mode #flowEditor > .lf-dev-visible {
                content-visibility: visible !important;
            }
            body.lf-devotional-focus-mode #flowEditor {
                min-height: 0 !important;
                padding-bottom: 0.75rem !important;
            }
            body.lf-devotional-focus-mode #lfBookNavFooter {
                display: none !important;
            }
            #lfDevotionalTopBar,
            #lfDevotionalBottomBar {
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            }
            .lf-dev-back-btn {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 9px 18px;
                border-radius: 999px;
                border: none;
                color: #ffffff;
                font-size: 13px;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 6px 18px rgba(15, 23, 42, 0.20);
                transition: transform 0.12s ease, filter 0.12s ease;
            }
            .lf-dev-back-btn:hover {
                transform: translateY(-1px);
                filter: brightness(1.06);
            }
            .lf-dev-sibling-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 5px 11px;
                border-radius: 10px;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                border: 1px solid rgba(148, 163, 184, 0.35);
                background: rgba(255, 255, 255, 0.85);
                color: #334155;
                transition: all 0.12s ease;
            }
            html.dark .lf-dev-sibling-pill {
                background: rgba(39, 39, 42, 0.88);
                color: #e2e8f0;
                border-color: rgba(82, 82, 91, 0.75);
            }
            .lf-dev-sibling-pill:hover {
                border-color: #4f46e5;
                color: #4f46e5;
            }
            html.dark .lf-dev-sibling-pill:hover {
                color: #a5b4fc;
                border-color: #818cf8;
            }
            .lf-dev-sibling-pill.is-current {
                background: rgba(79, 70, 229, 0.14);
                border-color: #4f46e5;
                color: #3730a3;
                cursor: default;
            }
            html.dark .lf-dev-sibling-pill.is-current {
                background: rgba(99, 102, 241, 0.25);
                border-color: #818cf8;
                color: #c7d2fe;
            }
        `;
        document.head.appendChild(st);
    }

    function parsePassageLinkRef(refStr) {
        const rawDisplay = String(refStr || '').trim();
        let cleaned = rawDisplay
            .replace(/[–—]/g, '-')
            .replace(/\bSong of Songs\b/gi, 'Song of Solomon')
            .replace(/\bPsalm\s+/gi, 'Psalms ');

        let startChap = 1, startVerse = 1, endChap = 1, endVerse = 999;
        let queryForCore = cleaned;

        // 1. Multi-chapter verse range: e.g. "Isaiah 24:14-25:12" or "1 John 1:1-2:14"
        const multiChap = cleaned.match(/^(.+?)\s+(\d+):(\d+)\s*-\s*(\d+):(\d+)$/);
        if (multiChap) {
            startChap = parseInt(multiChap[2], 10);
            startVerse = parseInt(multiChap[3], 10);
            endChap = parseInt(multiChap[4], 10);
            endVerse = parseInt(multiChap[5], 10);
            queryForCore = `${multiChap[1].trim()} ${startChap}:${startVerse}-200`;
        } else {
            // 2. Single-chapter verse range or single verse: e.g. "Isaiah 28:14-29" or "John 3:16"
            const singleChapV = cleaned.match(/^(.+?)\s+(\d+):(\d+)(?:\s*-\s*(\d+))?$/);
            if (singleChapV) {
                startChap = parseInt(singleChapV[2], 10);
                startVerse = parseInt(singleChapV[3], 10);
                endChap = startChap;
                endVerse = singleChapV[4] ? parseInt(singleChapV[4], 10) : startVerse;
                queryForCore = `${singleChapV[1].trim()} ${startChap}:${startVerse}-${endVerse}`;
            } else {
                // 3. Multi-chapter range: e.g. "Genesis 1-3"
                const chapRange = cleaned.match(/^([1-3]?\s*[A-Za-z][A-Za-z\s\.]+?)\s+(\d+)\s*-\s*(\d+)$/);
                if (chapRange) {
                    startChap = parseInt(chapRange[2], 10);
                    startVerse = 1;
                    endChap = parseInt(chapRange[3], 10);
                    endVerse = 999;
                    queryForCore = `${chapRange[1].trim()} ${startChap}`;
                } else {
                    // 4. Single whole chapter: e.g. "Psalm 122" or "Matthew 1"
                    const wholeChap = cleaned.match(/^([1-3]?\s*[A-Za-z][A-Za-z\s\.]+?)\s+(\d+)$/);
                    if (wholeChap) {
                        startChap = parseInt(wholeChap[2], 10);
                        startVerse = 1;
                        endChap = startChap;
                        endVerse = 999;
                        queryForCore = `${wholeChap[1].trim()} ${startChap}`;
                    }
                }
            }
        }

        if (typeof window.parseScriptureReference === 'function') {
            const parsed = window.parseScriptureReference(queryForCore);
            if (parsed) {
                return {
                    parsed,
                    displayRef: rawDisplay,
                    range: {
                        bookNum: parsed.bookNum,
                        bookName: parsed.bookName,
                        startChap,
                        startVerse,
                        endChap,
                        endVerse
                    }
                };
            }
        }
        return null;
    }

    function isNodeInDevotionalRange(el, range) {
        if (!el || !range || el.nodeType !== 1) return false;
        const b = parseInt(el.dataset.bookNum || '0', 10);
        const c = parseInt(el.dataset.chapterNum || '0', 10);
        if (b !== range.bookNum || c < range.startChap || c > range.endChap) return false;

        if (el.classList.contains('lex-chapter-banner')) {
            return true;
        }
        const v = parseInt(el.dataset.verseNum || el.dataset.anchorVerse || '0', 10);
        if (!v) return false;
        if (c === range.startChap && v < range.startVerse) return false;
        if (c === range.endChap && v > range.endVerse) return false;
        // Skip leading paragraph break right before the very first verse of the reading
        if (el.classList.contains('lex-para-break') && c === range.startChap && v === range.startVerse) {
            return false;
        }
        return true;
    }

    function applyDevotionalVisibilityFilter() {
        const ed = document.getElementById('flowEditor');
        if (!ed || !activeDevotionalSession) return;
        const range = activeDevotionalSession.range;
        const kids = ed.children;
        for (let i = 0; i < kids.length; i++) {
            const el = kids[i];
            if (isNodeInDevotionalRange(el, range)) {
                el.classList.add('lf-dev-visible');
                el.hidden = false;
            } else {
                el.classList.remove('lf-dev-visible');
                el.hidden = true;
            }
        }
        document.body.classList.add('lf-devotional-focus-mode');
        if (typeof window.syncOverlayControls === 'function') {
            window.syncOverlayControls();
        }
    }

    function installDevotionalWorkspaceHooks() {
        if (devHooksInstalled) return;
        devHooksInstalled = true;

        // 1. Keep Flow Mode overlay controls accurate when only devotional verses are visible
        if (typeof window.getVisibleViewportBlocks === 'function' && !window.getVisibleViewportBlocks.__lfDevWrapped) {
            const origGetVis = window.getVisibleViewportBlocks;
            const wrappedGetVis = function (...args) {
                if (activeDevotionalSession && document.body.classList.contains('lf-devotional-focus-mode')) {
                    const ed = document.getElementById('flowEditor');
                    if (ed) {
                        return Array.from(ed.children).filter(
                            (el) => el.classList.contains('lf-dev-visible') &&
                                    !el.classList.contains('lex-chapter-banner') &&
                                    (el.textContent || '').trim().length > 0
                        );
                    }
                }
                return origGetVis.apply(this, args);
            };
            wrappedGetVis.__lfDevWrapped = true;
            window.getVisibleViewportBlocks = wrappedGetVis;
        }

        // 2. Keep active verse detection focused on the visible devotional passage
        if (typeof window.findTopVisibleVerseBlock === 'function' && !window.findTopVisibleVerseBlock.__lfDevWrapped) {
            const origTopBlk = window.findTopVisibleVerseBlock;
            const wrappedTopBlk = function (...args) {
                if (activeDevotionalSession && document.body.classList.contains('lf-devotional-focus-mode')) {
                    const ed = document.getElementById('flowEditor');
                    if (ed) {
                        const firstVis = ed.querySelector('.lf-dev-visible:not(.lex-chapter-banner)');
                        if (firstVis) return firstVis;
                    }
                }
                return origTopBlk.apply(this, args);
            };
            wrappedTopBlk.__lfDevWrapped = true;
            window.findTopVisibleVerseBlock = wrappedTopBlk;
        }

        // 3. Auto-exit devotional focus mode whenever user explicitly navigates elsewhere (Go bar, Prev/Next Ch, TSK, etc.)
        if (typeof window.scrollToPassageInDocument === 'function' && !window.scrollToPassageInDocument.__lfDevWrapped) {
            const origScroll = window.scrollToPassageInDocument;
            const wrappedScroll = function (...args) {
                if (activeDevotionalSession && !isInternalDevotionalJump) {
                    exitDevotionalFocusMode(false);
                }
                return origScroll.apply(this, args);
            };
            wrappedScroll.__lfDevWrapped = true;
            window.scrollToPassageInDocument = wrappedScroll;
        }

        // 4. Preserve devotional focus if user switches Bible translation on the same book; exit if switching to a different book
        window.addEventListener('lexflow:bookRendered', (ev) => {
            if (!activeDevotionalSession || isInternalDevotionalJump) return;
            const renderedBook = ev && ev.detail ? parseInt(ev.detail.bookNum, 10) : 0;
            if (renderedBook && renderedBook === activeDevotionalSession.range.bookNum) {
                setTimeout(() => {
                    applyDevotionalVisibilityFilter();
                    scrollDevotionalReadingToTop();
                }, 40);
            } else {
                exitDevotionalFocusMode(false);
            }
        });
    }

    function renderDevotionalFocusChrome(session) {
        ensureDevotionalFocusStyles();
        const dualGrid = document.getElementById('workspaceDualGrid');
        if (!dualGrid || !dualGrid.parentElement) return;

        // Remove any previous devotional chrome bars first
        document.getElementById('lfDevotionalTopBar')?.remove();
        document.getElementById('lfDevotionalBottomBar')?.remove();

        const accent = session.accentSolid || '#1d4ed8';
        const planLabel = session.planLabel || 'Reading Plan';
        const daySubtitle = session.daySubtitle || '';
        const readings = Array.isArray(session.dayReadings) ? session.dayReadings : [];
        const curIdx = typeof session.currentIndex === 'number' ? session.currentIndex : -1;
        const nextReading = (curIdx >= 0 && curIdx + 1 < readings.length) ? readings[curIdx + 1] : null;

        // 1. Compact Top Devotional Banner (right above the passage)
        const topBar = document.createElement('div');
        topBar.id = 'lfDevotionalTopBar';
        topBar.className = 'mb-4 px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-zinc-800/85 border flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs print:hidden';
        topBar.style.borderColor = `${accent}55`;
        topBar.innerHTML = `
            <div class="flex items-center flex-wrap gap-2 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${accent};"></span>
                <span class="font-extrabold text-gray-900 dark:text-white">${escapeHtml(planLabel)}</span>
                <span class="px-2 py-0.5 rounded-full font-bold text-[11px]" style="background:${accent}1c;color:${accent};">${escapeHtml(session.displayRef)}</span>
                ${daySubtitle ? `<span class="text-[11px] text-gray-500 dark:text-gray-400 truncate">${escapeHtml(daySubtitle)}</span>` : ''}
            </div>
            <div class="flex items-center flex-wrap gap-1.5">
                <button type="button" id="lfDevTopBackBtn" class="px-2.5 py-1 rounded-xl text-white font-bold text-[11px] transition hover:brightness-105 cursor-pointer flex items-center space-x-1.5 shadow-2xs" style="background:${accent};">
                    <i class="fa-solid fa-arrow-left text-[10px]"></i>
                    <span>Back to Reading Plan</span>
                </button>
                <button type="button" id="lfDevTopFullBookBtn" class="glass-control px-2.5 py-1 text-[11px] font-bold text-gray-700 dark:text-gray-200 cursor-pointer" title="Exit reading focus and show the full book">
                    Show Full Book
                </button>
            </div>
        `;
        dualGrid.parentElement.insertBefore(topBar, dualGrid);

        topBar.querySelector('#lfDevTopBackBtn').addEventListener('click', () => returnToDevotionalReadingPlan());
        topBar.querySelector('#lfDevTopFullBookBtn').addEventListener('click', () => exitDevotionalFocusMode(false));

        // 2. Bottom Devotional Footer Card (right at the end of the passage!)
        const botBar = document.createElement('div');
        botBar.id = 'lfDevotionalBottomBar';
        botBar.className = 'mt-6 p-4 rounded-2xl bg-white/90 dark:bg-zinc-800/90 border shadow-sm space-y-3 print:hidden';
        botBar.style.borderColor = `${accent}55`;

        const siblingPillsHtml = readings.length > 1
            ? `
                <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-200/70 dark:border-zinc-700/70">
                    <span class="text-[11px] font-bold text-gray-500 dark:text-gray-400 mr-1">Day's Readings:</span>
                    ${readings.map((r, idx) => {
                        const isCur = idx === curIdx;
                        return `
                            <button type="button" data-dev-sib-idx="${idx}"
                                    class="lf-dev-sibling-pill ${isCur ? 'is-current' : ''}"
                                    ${isCur ? 'disabled' : ''}>
                                ${r.tag ? `<span class="text-[9.5px] uppercase opacity-75 font-extrabold">${escapeHtml(r.tag)}</span>` : ''}
                                <span>${escapeHtml(r.ref)}</span>
                                ${isCur ? '<i class="fa-solid fa-book-open text-[9px]"></i>' : '<i class="fa-solid fa-arrow-right text-[9px] opacity-60"></i>'}
                            </button>
                        `;
                    }).join('')}
                </div>
            `
            : '';

        botBar.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="space-y-0.5">
                    <div class="text-xs font-extrabold text-gray-900 dark:text-white flex items-center space-x-2">
                        <i class="fa-solid fa-bookmark" style="color:${accent};"></i>
                        <span>End of Reading &bull; ${escapeHtml(session.displayRef)}</span>
                    </div>
                    <div class="text-[11px] text-gray-500 dark:text-gray-400">
                        ${escapeHtml(planLabel)}${daySubtitle ? ' · ' + escapeHtml(daySubtitle) : ''}
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" id="lfDevBottomBackBtn" class="lf-dev-back-btn" style="background:linear-gradient(135deg, ${accent}, #4338ca);">
                        <i class="fa-solid fa-arrow-left"></i>
                        <span>Back to Reading Plan</span>
                    </button>
                    ${nextReading ? `
                        <button type="button" id="lfDevBottomNextBtn" class="glass-control px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer flex items-center space-x-1.5" title="Jump directly to the next reading for this day">
                            <span>Next: ${nextReading.tag ? escapeHtml(nextReading.tag) + ' ' : ''}${escapeHtml(nextReading.ref)}</span>
                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                        </button>
                    ` : ''}
                    <button type="button" id="lfDevBottomFullBookBtn" class="glass-control px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 cursor-pointer">
                        Show Full Book
                    </button>
                </div>
            </div>
            ${siblingPillsHtml}
        `;

        if (dualGrid.nextSibling) {
            dualGrid.parentElement.insertBefore(botBar, dualGrid.nextSibling);
        } else {
            dualGrid.parentElement.appendChild(botBar);
        }

        botBar.querySelector('#lfDevBottomBackBtn').addEventListener('click', () => returnToDevotionalReadingPlan());
        botBar.querySelector('#lfDevBottomFullBookBtn').addEventListener('click', () => exitDevotionalFocusMode(false));

        const nextBtn = botBar.querySelector('#lfDevBottomNextBtn');
        if (nextBtn && nextReading) {
            nextBtn.addEventListener('click', () => {
                openDevotionalPassageInFocusMode({
                    ...session,
                    refStr: nextReading.ref,
                    currentIndex: curIdx + 1
                });
            });
        }

        botBar.querySelectorAll('[data-dev-sib-idx]').forEach((pill) => {
            pill.addEventListener('click', () => {
                const idx = parseInt(pill.getAttribute('data-dev-sib-idx'), 10);
                const target = readings[idx];
                if (!target || idx === curIdx) return;
                openDevotionalPassageInFocusMode({
                    ...session,
                    refStr: target.ref,
                    currentIndex: idx
                });
            });
        });
    }

    function scrollDevotionalReadingToTop() {
        const mainEl = document.querySelector('main');
        const topBar = document.getElementById('lfDevotionalTopBar');
        const stickyBar = document.getElementById('lfPowerQuickBar');
        if (!mainEl) return;
        if (topBar) {
            const stickyVisible = Boolean(stickyBar && stickyBar.offsetParent !== null && !stickyBar.closest('#lfStudioDrawer'));
            const clearance = stickyVisible
                ? (stickyBar.getBoundingClientRect().bottom + 10)
                : (mainEl.getBoundingClientRect().top + 12);
            const delta = topBar.getBoundingClientRect().top - clearance;
            if (Math.abs(delta) > 2) mainEl.scrollTop += delta;
        } else {
            mainEl.scrollTop = 0;
        }
    }

    function startDevotionalEditorObserver() {
        stopDevotionalEditorObserver();
        const ed = document.getElementById('flowEditor');
        if (!ed || typeof MutationObserver === 'undefined') return;
        let timer = 0;
        devEditorObserver = new MutationObserver(() => {
            if (!activeDevotionalSession) return;
            if (timer) return;
            timer = setTimeout(() => {
                timer = 0;
                if (activeDevotionalSession) applyDevotionalVisibilityFilter();
            }, 60);
        });
        devEditorObserver.observe(ed, { childList: true });
    }

    function stopDevotionalEditorObserver() {
        if (devEditorObserver) {
            devEditorObserver.disconnect();
            devEditorObserver = null;
        }
    }

    function exitDevotionalFocusMode(keepScrollOnCurrentVerse = true) {
        const prevSession = activeDevotionalSession;
        activeDevotionalSession = null;
        stopDevotionalEditorObserver();

        document.body.classList.remove('lf-devotional-focus-mode');
        document.getElementById('lfDevotionalTopBar')?.remove();
        document.getElementById('lfDevotionalBottomBar')?.remove();

        const ed = document.getElementById('flowEditor');
        if (ed) {
            const kids = ed.children;
            for (let i = 0; i < kids.length; i++) {
                kids[i].classList.remove('lf-dev-visible');
                kids[i].hidden = false;
            }
        }
        if (typeof window.syncOverlayControls === 'function') {
            window.syncOverlayControls();
        }
        if (keepScrollOnCurrentVerse && prevSession && prevSession.range) {
            isInternalDevotionalJump = true;
            try {
                if (typeof window.scrollToPassageInDocument === 'function') {
                    window.scrollToPassageInDocument({
                        bookNum: prevSession.range.bookNum,
                        chapter: prevSession.range.startChap,
                        startVerse: prevSession.range.startVerse,
                        endVerse: prevSession.range.startVerse
                    }, false);
                }
            } finally {
                isInternalDevotionalJump = false;
            }
        }
    }
    window.exitDevotionalFocusMode = exitDevotionalFocusMode;

    function returnToDevotionalReadingPlan() {
        const planType = activeDevotionalSession ? activeDevotionalSession.planType : 'wels_daily';
        exitDevotionalFocusMode(true);
        if (planType === 'horner') {
            openHornerPlanModal();
        } else if (planType === 'plan365') {
            openBible365PlanModal();
        } else if (planType === 'wels_sundays') {
            openLiturgicalPlanModal('sundays');
        } else if (planType === 'wels_live') {
            openLiturgicalPlanModal('wels_live');
        } else {
            openLiturgicalPlanModal('daily');
        }
    }
    window.returnToDevotionalReadingPlan = returnToDevotionalReadingPlan;

    function openDevotionalPassageInFocusMode(ctx) {
        installDevotionalWorkspaceHooks();
        const refStr = ctx && ctx.refStr ? ctx.refStr : '';
        const res = parsePassageLinkRef(refStr);
        if (!res || !res.parsed) return;

        closeLiturgicalPlanModal();
        if (typeof closeHornerPlanModal === 'function') closeHornerPlanModal();
        if (typeof closeBible365PlanModal === 'function') closeBible365PlanModal();

        const inp = document.getElementById('passageRefInput');
        if (inp) inp.value = String(refStr || '').trim();

        activeDevotionalSession = {
            ...ctx,
            displayRef: res.displayRef,
            range: res.range
        };

        if (typeof window.lfAllowExplicitNavigation === 'function') {
            window.lfAllowExplicitNavigation(5000);
        }

        isInternalDevotionalJump = true;
        try {
            if (typeof window.scrollToPassageInDocument === 'function') {
                window.scrollToPassageInDocument(res.parsed, false);
            }
        } finally {
            isInternalDevotionalJump = false;
        }

        applyDevotionalVisibilityFilter();
        renderDevotionalFocusChrome(activeDevotionalSession);
        startDevotionalEditorObserver();

        // Scroll cleanly to the top of the focused devotional reading
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.scrollTop = 0;
        requestAnimationFrame(() => {
            applyDevotionalVisibilityFilter();
            scrollDevotionalReadingToTop();
        });
        setTimeout(() => {
            if (activeDevotionalSession) {
                applyDevotionalVisibilityFilter();
                scrollDevotionalReadingToTop();
            }
        }, 120);
    }

    function jumpToLiturgicalReading(refOrCtxId) {
        const key = String(refOrCtxId || '').trim();
        if (key && devLinkRegistry.has(key)) {
            openDevotionalPassageInFocusMode(devLinkRegistry.get(key));
            return;
        }
        // Fallback when called directly with a raw reference string (e.g. "Isaiah 28:14-29")
        openDevotionalPassageInFocusMode({
            refStr: key,
            planType: 'wels_daily',
            planLabel: 'WELS Liturgical Plan',
            daySubtitle: '',
            accentSolid: '#1d4ed8',
            dayReadings: [{ ref: key, tag: '' }],
            currentIndex: 0
        });
    }
    window.jumpToLiturgicalReading = jumpToLiturgicalReading;

    /* =========================================================================
       7. SQUARIFIED 2D MOSAIC TREEMAP LAYOUT (MATCHES TRANSLATION MOSAIC)
       ========================================================================= */
    function computeChurchYearTreemap(items, x, y, w, h) {
        if (!items || !items.length) return [];
        if (items.length === 1) return [{ ...items[0], x, y, w, h }];

        const total = items.reduce((s, it) => s + it.weight, 0) || 1;
        let acc = 0, splitIdx = 1;
        for (let i = 0; i < items.length - 1; i++) {
            acc += items[i].weight;
            splitIdx = i + 1;
            if (acc >= total * 0.45) break;
        }
        const leftItems = items.slice(0, splitIdx);
        const rightItems = items.slice(splitIdx);
        const leftSum = leftItems.reduce((s, it) => s + it.weight, 0);
        const ratio = leftSum / total;

        if (w >= h) {
            const lw = w * ratio;
            return [
                ...computeChurchYearTreemap(leftItems, x, y, lw, h),
                ...computeChurchYearTreemap(rightItems, x + lw, y, w - lw, h)
            ];
        } else {
            const lh = h * ratio;
            return [
                ...computeChurchYearTreemap(leftItems, x, y, w, lh),
                ...computeChurchYearTreemap(rightItems, x, y + lh, w, h - lh)
            ];
        }
    }

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /* =========================================================================
       8. MODAL STATE & RENDERER (MOSAIC CHURCH YEAR SLICES + HYPERLINKS)
       ========================================================================= */
    const todayUtc = getTodayUtcDate();
    const todayKey = dateKey(todayUtc);
    const defaultStartYear = getChurchYearStartForDate(todayUtc);

    const litState = {
        startYear: defaultStartYear,
        selectedSeasonId: '__today__', // '__today__' | '__all__' | seasonId
        activeTab: 'daily',            // 'daily' | 'sundays' | 'wels_live'
        liveFeeds: null,
        feedsLoading: false
    };

    function getTodaySeasonInfo() {
        const anchors = computeChurchYearAnchors(defaultStartYear);
        const found = anchors.seasonRanges.find((s) => todayUtc.getTime() >= s.start.getTime() && todayUtc.getTime() <= s.end.getTime());
        return { season: found || anchors.seasonRanges[0], anchors };
    }

    function renderPassageLinkPill(refStr, tagLabel, accentBg, accentText, planCtx = null) {
        const safeRef = escapeHtml(refStr);
        let clickArg;
        if (planCtx && typeof planCtx === 'object') {
            clickArg = registerDevotionalLinkContext({ ...planCtx, refStr });
        } else {
            clickArg = String(refStr || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        }
        return `
            <button type="button" onclick="jumpToLiturgicalReading('${clickArg}')"
                    style="background:${accentBg};color:${accentText};border:1px solid ${accentText}33;"
                    class="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-bold hover:brightness-95 hover:scale-[1.02] transition cursor-pointer shadow-2xs"
                    title="Click to read ONLY ${safeRef} in focused devotional view">
                ${tagLabel ? `<span class="text-[9.5px] uppercase tracking-wider opacity-75 font-extrabold">${escapeHtml(tagLabel)}</span>` : ''}
                <span class="underline decoration-dotted underline-offset-2">${safeRef}</span>
                <i class="fa-solid fa-arrow-up-right-from-square text-[9px] opacity-70"></i>
            </button>
        `;
    }

    function ensureLiturgicalModalDom() {
        let modal = document.getElementById('welsLiturgicalModal');
        if (modal) return modal;

        const html = `
            <div id="welsLiturgicalModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 hidden" style="z-index:2147483568;">
                <div class="glass-panel w-full max-w-6xl h-[92vh] flex flex-col relative overflow-hidden">
                    <!-- Header (Styled like Semantic Translation Mosaic) -->
                    <div class="px-5 py-3.5 bg-gradient-to-r from-blue-50/95 via-white/95 to-emerald-50/95 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-b border-indigo-200/80 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-3 shrink-0">
                        <div class="flex items-center space-x-3">
                            <div id="litHeaderSeasonIconBox" class="p-2 rounded-xl text-white shadow-sm" style="background: linear-gradient(135deg, #1d4ed8, #1e3a8a);">
                                <i class="fa-solid fa-church text-sm"></i>
                            </div>
                            <div>
                                <div class="flex items-center flex-wrap gap-2">
                                    <h3 class="text-base font-bold text-gray-900 dark:text-white">WELS Liturgical Reading Plan</h3>
                                    <span id="litSeriesBadge" class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700">2026–2027 · Series B</span>
                                    <span id="litProgressBadge" class="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">0/365 read</span>
                                </div>
                                <p class="text-xs text-gray-600 dark:text-gray-300 mt-0.5">Christian Worship Church Year Mosaic &bull; Click any season slice to browse or click any passage to jump straight into LexFlow</p>
                            </div>
                        </div>

                        <div class="flex items-center flex-wrap gap-2">
                            <select id="litChurchYearSelect" class="glass-control px-2.5 py-1.5 text-xs font-bold text-gray-800 dark:text-gray-100 outline-none cursor-pointer" title="Switch Church Year (Series A, B, or C)">
                            </select>
                            <button type="button" id="litJumpTodayBtn" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5">
                                <i class="fa-solid fa-calendar-day text-xs"></i>
                                <span>Today</span>
                            </button>
                            <button type="button" id="litCloseBtn" class="text-gray-400 hover:text-red-500 dark:hover:text-gray-200 text-lg font-bold px-2 py-0.5 rounded transition cursor-pointer" title="Close (Esc)">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </div>

                    <!-- Scrollable Body: 1. Proportional Church Year Mosaic Slices -> 2. View Switcher Tabs & Readings List -->
                    <div class="flex-1 p-4 sm:p-5 overflow-y-auto custom-scrollbar space-y-4 bg-gray-50/70 dark:bg-zinc-900/70">
                        <!-- 1. CHURCH YEAR MOSAIC SLICED BOX -->
                        <div id="litMosaicContainer" class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm space-y-3">
                        </div>

                        <!-- 2. VIEW MODE TABS (Daily Lectionary | Sundays & Festivals | Live WELS Online Feeds) -->
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center flex-wrap gap-1.5 bg-white/90 dark:bg-zinc-800/90 p-1 rounded-xl border border-gray-200 dark:border-zinc-700">
                                <button type="button" id="litTab_daily" class="px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer">
                                    <i class="fa-solid fa-book-bible mr-1.5"></i>Daily Lectionary (OT + NT)
                                </button>
                                <button type="button" id="litTab_sundays" class="px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer">
                                    <i class="fa-solid fa-calendar-week mr-1.5"></i>Sundays &amp; Festivals
                                </button>
                                <button type="button" id="litTab_wels_live" class="px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer">
                                    <i class="fa-solid fa-rss mr-1.5"></i>Live WELS Daily Feeds
                                </button>
                            </div>
                            <div class="flex items-center flex-wrap gap-2 text-[11px]">
                                <a href="https://wartburgproject.org/daily" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold">Wartburg Project Daily (EHV) &nearr;</a>
                                <span class="text-gray-300 dark:text-zinc-700">|</span>
                                <a href="https://wels.net/serving-you/bible/" target="_blank" rel="noopener noreferrer" class="text-teal-600 dark:text-teal-400 hover:underline font-semibold">WELS Through My Bible &nearr;</a>
                                <span class="text-gray-300 dark:text-zinc-700">|</span>
                                <a href="https://online.nph.net/church-year-calendar.html" target="_blank" rel="noopener noreferrer" class="text-amber-600 dark:text-amber-400 hover:underline font-semibold">NPH Church Year &nearr;</a>
                            </div>
                        </div>

                        <!-- 3. READINGS & LIVE FEED CARDS CONTAINER -->
                        <div id="litReadingsContainer" class="space-y-2.5">
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', html);
        modal = document.getElementById('welsLiturgicalModal');

        // Populate Year selector (last year, current year, next year)
        const yrSel = modal.querySelector('#litChurchYearSelect');
        [-1, 0, 1].forEach((offset) => {
            const sy = defaultStartYear + offset;
            const ser = getLectionarySeriesLetter(sy);
            const opt = document.createElement('option');
            opt.value = String(sy);
            opt.textContent = `${sy}–${sy + 1} (Series ${ser})`;
            yrSel.appendChild(opt);
        });
        yrSel.value = String(litState.startYear);
        yrSel.addEventListener('change', () => {
            litState.startYear = parseInt(yrSel.value, 10) || defaultStartYear;
            if (litState.startYear !== defaultStartYear && litState.selectedSeasonId === '__today__') {
                litState.selectedSeasonId = 'advent';
            }
            renderLiturgicalModalUI();
        });

        modal.addEventListener('click', (e) => { if (e.target === modal) closeLiturgicalPlanModal(); });
        modal.querySelector('#litCloseBtn').addEventListener('click', closeLiturgicalPlanModal);
        modal.querySelector('#litJumpTodayBtn').addEventListener('click', () => {
            litState.startYear = defaultStartYear;
            yrSel.value = String(defaultStartYear);
            litState.selectedSeasonId = '__today__';
            litState.activeTab = 'daily';
            renderLiturgicalModalUI();
        });

        ['daily', 'sundays', 'wels_live'].forEach((tabId) => {
            modal.querySelector(`#litTab_${tabId}`).addEventListener('click', () => {
                litState.activeTab = tabId;
                renderLiturgicalModalUI();
                if (tabId === 'wels_live' && !litState.liveFeeds && !litState.feedsLoading) {
                    loadAndRenderWelsFeeds(false);
                }
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
                closeLiturgicalPlanModal();
            }
        });

        return modal;
    }

    async function loadAndRenderWelsFeeds(forceRefresh = false) {
        litState.feedsLoading = true;
        renderLiturgicalModalUI();
        litState.liveFeeds = await fetchWelsLiveFeeds(forceRefresh);
        litState.feedsLoading = false;
        renderLiturgicalModalUI();
    }

    function selectLiturgicalSeasonSlice(seasonKey) {
        litState.selectedSeasonId = seasonKey;
        if (litState.activeTab === 'wels_live') litState.activeTab = 'daily';
        renderLiturgicalModalUI();
    }
    window.selectLiturgicalSeasonSlice = selectLiturgicalSeasonSlice;
    window.toggleLiturgicalDayRead = toggleDayReadStatus;
    window.refreshWelsLiveFeeds = () => loadAndRenderWelsFeeds(true);

    function renderLiturgicalModalUI() {
        const modal = document.getElementById('welsLiturgicalModal');
        if (!modal) return;
        clearDevotionalLinkRegistry();

        const anchors = computeChurchYearAnchors(litState.startYear);
        const dailySchedule = buildDailyScheduleForChurchYear(anchors);
        const sundaysList = buildSundaysAndFestivals(anchors);
        const progressMap = getReadProgressMap();

        // Count progress overall and per season
        const seasonReadCounts = {};
        let totalReadInYear = 0;
        dailySchedule.forEach((d) => {
            if (progressMap[d.key]) {
                totalReadInYear++;
                seasonReadCounts[d.seasonId] = (seasonReadCounts[d.seasonId] || 0) + 1;
            }
        });

        const todayEntry = dailySchedule.find((d) => d.key === todayKey) || null;
        const activeSeasonForHeader = todayEntry ? SEASON_BY_ID[todayEntry.seasonId] : anchors.seasonRanges[0];

        const headerIconBox = document.getElementById('litHeaderSeasonIconBox');
        if (headerIconBox && activeSeasonForHeader) headerIconBox.style.background = activeSeasonForHeader.bg;

        const seriesBadge = document.getElementById('litSeriesBadge');
        if (seriesBadge) seriesBadge.textContent = `${anchors.startYear}–${anchors.endYear} · Series ${anchors.series}`;

        const progBadge = document.getElementById('litProgressBadge');
        if (progBadge) progBadge.textContent = `${totalReadInYear}/${anchors.totalDays} read`;

        // Update Tab Styles
        ['daily', 'sundays', 'wels_live'].forEach((tabId) => {
            const btn = document.getElementById(`litTab_${tabId}`);
            if (!btn) return;
            const active = litState.activeTab === tabId;
            btn.className = active
                ? 'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer bg-indigo-600 text-white shadow-sm'
                : 'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700';
        });

        // ---------------------------------------------------------------------
        // 1. RENDER PROPORTIONAL 2D MOSAIC SLICED BOX + STACKED SPECTRUM BAR
        // ---------------------------------------------------------------------
        const mosaicBox = document.getElementById('litMosaicContainer');
        if (mosaicBox) {
            // Give shorter festival seasons a comfortable minimum visual weight in the 2D box while showing true % & day counts!
            const weightedSeasons = anchors.seasonRanges.map((s) => ({
                ...s,
                pct: ((s.days / anchors.totalDays) * 100).toFixed(1),
                readCount: seasonReadCounts[s.id] || 0,
                weight: Math.max(22, s.days)
            }));
            const tiles = computeChurchYearTreemap(weightedSeasons, 0, 0, 100, 100);

            // Calculate exact "Today" pin position on the spectrum bar
            let todayPct = null;
            if (todayEntry) {
                const idxToday = dailySchedule.findIndex((d) => d.key === todayKey);
                if (idxToday >= 0) todayPct = ((idxToday + 0.5) / anchors.totalDays) * 100;
            }

            const spectrumHtml = weightedSeasons.map((s) => {
                const isSel = litState.selectedSeasonId === s.id;
                return `
                    <div onclick="selectLiturgicalSeasonSlice('${s.id}')"
                         style="width:${Math.max(2.5, parseFloat(s.pct))}%;background:${s.bg};"
                         class="h-full transition-all cursor-pointer relative ${isSel ? 'ring-2 ring-white z-10 brightness-110' : 'opacity-90 hover:opacity-100'}"
                         title="${escapeHtml(s.name)} (${escapeHtml(s.colorName)}): ${formatShortDate(s.start)} – ${formatShortDate(s.end)} (${s.days} days)">
                    </div>
                `;
            }).join('');

            const tilesHtml = tiles.map((tile) => {
                const isSel = litState.selectedSeasonId === tile.id || (litState.selectedSeasonId === '__today__' && todayEntry && todayEntry.seasonId === tile.id);
                const isCompact = tile.w < 16 || tile.h < 28;
                const isTodayHere = todayEntry && todayEntry.seasonId === tile.id;

                return `
                    <div onclick="selectLiturgicalSeasonSlice('${tile.id}')"
                         style="left:${tile.x}%;top:${tile.y}%;width:${tile.w}%;height:${tile.h}%;padding:3px;"
                         class="absolute transition-all duration-150 cursor-pointer select-none">
                        <div style="background:${tile.bg};border:2px solid ${isSel ? '#ffffff' : tile.border};"
                             class="w-full h-full rounded-xl p-2 sm:p-2.5 flex flex-col justify-between overflow-hidden shadow-sm transition transform hover:scale-[1.01] ${isSel ? 'ring-4 ring-amber-400/90 shadow-lg z-10' : 'opacity-95 hover:opacity-100'}"
                             title="${escapeHtml(tile.name)} · ${escapeHtml(tile.colorName)} (${formatShortDate(tile.start)} – ${formatShortDate(tile.end)}) — ${escapeHtml(tile.meaning)}">
                            <div class="flex items-start justify-between gap-1 min-w-0">
                                <div class="min-w-0">
                                    <div class="font-extrabold ${isCompact ? 'text-xs' : 'text-sm sm:text-base'} text-white truncate leading-tight drop-shadow-xs">
                                        ${escapeHtml(tile.name)}
                                    </div>
                                    ${!isCompact ? `<div class="text-[10px] text-white/85 truncate font-semibold">${escapeHtml(tile.colorName)}</div>` : ''}
                                </div>
                                ${isTodayHere ? '<span class="px-1.5 py-0.5 rounded-full bg-white text-gray-900 font-extrabold text-[9px] uppercase tracking-wider shrink-0 shadow-xs">Today</span>' : (isSel ? '<i class="fa-solid fa-circle-check text-amber-300 text-xs shrink-0"></i>' : '')}
                            </div>
                            <div class="flex items-baseline justify-between gap-1 mt-auto pt-1">
                                <span class="font-mono font-bold ${isCompact ? 'text-[10px]' : 'text-xs'} text-white/95 truncate">
                                    ${formatShortDate(tile.start)}–${formatShortDate(tile.end)}
                                </span>
                                <span class="px-1.5 py-0.5 rounded bg-black/25 text-white/95 font-mono text-[10px] font-bold shrink-0">
                                    ${tile.readCount}/${tile.days}d
                                </span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            const pillsHtml = [
                todayEntry ? `
                    <button type="button" onclick="selectLiturgicalSeasonSlice('__today__')"
                            class="px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${litState.selectedSeasonId === '__today__' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-indigo-50 dark:bg-zinc-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-zinc-700'}">
                        <i class="fa-solid fa-calendar-day text-[10px]"></i>
                        <span>Today (${formatShortDate(todayUtc)})</span>
                    </button>
                ` : '',
                `<button type="button" onclick="selectLiturgicalSeasonSlice('__all__')"
                         class="px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${litState.selectedSeasonId === '__all__' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm' : 'bg-gray-100 dark:bg-zinc-900 text-gray-700 dark:text-gray-300 hover:bg-gray-200'}">
                    <span>Full Church Year</span>
                    <span class="px-1.5 py-0.5 rounded-full bg-black/15 text-[10px] font-mono">${anchors.totalDays}d</span>
                </button>`,
                ...weightedSeasons.map((s) => {
                    const isSel = litState.selectedSeasonId === s.id;
                    return `
                        <button type="button" onclick="selectLiturgicalSeasonSlice('${s.id}')"
                                style="${isSel ? `background:${s.bg};color:#fff;border-color:${s.border};` : ''}"
                                class="px-2.5 py-1 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center space-x-1.5 ${isSel ? 'shadow-sm scale-105' : 'bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-zinc-700 hover:border-indigo-400'}">
                            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${s.solid};"></span>
                            <span>${escapeHtml(s.name)}</span>
                            <span class="text-[10px] font-mono opacity-80">${s.days}d</span>
                        </button>
                    `;
                })
            ].join('');

            mosaicBox.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="text-xs font-bold text-gray-800 dark:text-gray-100 flex items-center space-x-2">
                        <i class="fa-solid fa-table-cells-large text-indigo-500"></i>
                        <span>WELS Church Year Color Mosaic (${anchors.startYear}–${anchors.endYear} · Series ${anchors.series})</span>
                    </div>
                    <div class="text-[11px] text-gray-500 dark:text-gray-400">
                        ${todayEntry ? `Today: <strong style="color:${activeSeasonForHeader.solid};">${escapeHtml(todayEntry.dayTitle)}</strong> (${escapeHtml(todayEntry.colorLabel)})` : 'Click any season slice to explore readings'}
                    </div>
                </div>

                <!-- Stacked Horizontal Liturgical Year Spectrum Bar -->
                <div class="relative w-full h-4 rounded-full overflow-hidden flex shadow-inner bg-gray-200 dark:bg-zinc-900">
                    ${spectrumHtml}
                    ${todayPct !== null ? `<div style="left:${todayPct}%;" class="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_8px_#000] z-20 pointer-events-none" title="Today: ${formatFullDate(todayUtc)}"></div>` : ''}
                </div>

                <!-- 2D Proportional Sliced Box (Church Year Seasons) -->
                <div class="relative w-full h-48 sm:h-56 rounded-2xl bg-gray-100/80 dark:bg-zinc-900/90 border border-gray-200 dark:border-zinc-700 overflow-hidden">
                    ${tilesHtml}
                </div>

                <!-- Season Filter Pills -->
                <div class="flex items-center flex-wrap gap-1.5 pt-1">
                    ${pillsHtml}
                </div>
            `;
        }

        // ---------------------------------------------------------------------
        // 2. RENDER ACTIVE TAB CONTENT (DAILY | SUNDAYS | LIVE WELS FEEDS)
        // ---------------------------------------------------------------------
        const readingsBox = document.getElementById('litReadingsContainer');
        if (!readingsBox) return;

        if (litState.activeTab === 'wels_live') {
            renderLiveWelsTab(readingsBox, todayEntry);
            return;
        }

        if (litState.activeTab === 'sundays') {
            const filteredSundays = (litState.selectedSeasonId === '__all__' || litState.selectedSeasonId === '__today__')
                ? sundaysList
                : sundaysList.filter((s) => s.season === litState.selectedSeasonId);

            readingsBox.innerHTML = filteredSundays.map((sf) => {
                const seasonObj = SEASON_BY_ID[sf.season] || SEASONS[0];
                const isToday = dateKey(sf.date) === todayKey;
                return `
                    <div class="p-3.5 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border ${isToday ? 'border-amber-400 ring-2 ring-amber-300/60' : 'border-gray-200/90 dark:border-zinc-700'} shadow-xs space-y-2">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center flex-wrap gap-2">
                                <span class="w-3 h-3 rounded-full shrink-0" style="background:${seasonObj.solid};"></span>
                                <span class="font-bold text-sm text-gray-900 dark:text-white">${escapeHtml(sf.title)}</span>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" style="background:${seasonObj.pillBg};color:${seasonObj.pillText};">${escapeHtml(sf.color)}</span>
                                ${isToday ? '<span class="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">TODAY</span>' : ''}
                            </div>
                            <span class="text-xs font-mono font-semibold text-gray-500 dark:text-gray-400">${formatFullDate(sf.date)}</span>
                        </div>
                        ${(() => {
                            const sfReadings = [
                                { ref: sf.first, tag: '1st' },
                                { ref: sf.psalm, tag: 'Psalm' },
                                { ref: sf.second, tag: '2nd' },
                                { ref: sf.gospel, tag: 'Gospel' }
                            ];
                            const baseCtx = {
                                planType: 'wels_sundays',
                                planLabel: 'WELS Sundays & Festivals',
                                daySubtitle: `${sf.title} · ${formatFullDate(sf.date)}`,
                                accentSolid: seasonObj.solid,
                                dayReadings: sfReadings
                            };
                            return `<div class="flex flex-wrap items-center gap-2 pt-0.5">
                                ${renderPassageLinkPill(sf.first, '1st', 'rgba(20,184,166,0.13)', '#0f766e', { ...baseCtx, currentIndex: 0 })}
                                ${renderPassageLinkPill(sf.psalm, 'Psalm', 'rgba(217,119,6,0.13)', '#b45309', { ...baseCtx, currentIndex: 1 })}
                                ${renderPassageLinkPill(sf.second, '2nd', 'rgba(99,102,241,0.13)', '#4338ca', { ...baseCtx, currentIndex: 2 })}
                                ${renderPassageLinkPill(sf.gospel, 'Gospel', 'rgba(225,29,72,0.13)', '#be123c', { ...baseCtx, currentIndex: 3 })}
                            </div>`;
                        })()}
                    </div>
                `;
            }).join('');
            return;
        }

        // TAB: DAILY LECTIONARY
        let daysToShow = [];
        if (litState.selectedSeasonId === '__today__' && todayEntry) {
            const idx = dailySchedule.findIndex((d) => d.key === todayKey);
            const startIdx = Math.max(0, idx - 1);
            const endIdx = Math.min(dailySchedule.length, idx + 7);
            daysToShow = dailySchedule.slice(startIdx, endIdx);
        } else if (litState.selectedSeasonId === '__all__') {
            daysToShow = dailySchedule;
        } else {
            daysToShow = dailySchedule.filter((d) => d.seasonId === litState.selectedSeasonId);
        }

        const activeSeasonBanner = (litState.selectedSeasonId !== '__all__' && litState.selectedSeasonId !== '__today__' && SEASON_BY_ID[litState.selectedSeasonId])
            ? (() => {
                const so = SEASON_BY_ID[litState.selectedSeasonId];
                return `
                    <div class="p-3 rounded-xl text-white flex flex-wrap items-center justify-between gap-2 shadow-sm" style="background:${so.bg};">
                        <div>
                            <div class="font-extrabold text-sm">${escapeHtml(so.name)} &bull; Liturgical Color: ${escapeHtml(so.colorName)}</div>
                            <div class="text-xs text-white/90">${escapeHtml(so.meaning)}</div>
                        </div>
                        <span class="px-2.5 py-1 rounded-lg bg-black/25 font-mono text-xs font-bold">${daysToShow.length} days</span>
                    </div>
                `;
            })()
            : '';

        const cardsHtml = daysToShow.map((d) => {
            const so = SEASON_BY_ID[d.seasonId] || SEASONS[0];
            const isToday = d.key === todayKey;
            const isDone = Boolean(progressMap[d.key]);
            return `
                <div class="p-3 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border ${isToday ? 'border-amber-400 ring-2 ring-amber-300/60' : 'border-gray-200/90 dark:border-zinc-700'} shadow-2xs flex flex-wrap items-center justify-between gap-2.5 transition ${isDone ? 'opacity-80' : ''}">
                    <div class="flex items-start space-x-3 min-w-[200px]">
                        <button type="button" onclick="toggleLiturgicalDayRead('${d.key}')"
                                class="mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center transition cursor-pointer shrink-0 ${isDone ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-300 dark:border-zinc-600 hover:border-emerald-500'}"
                                title="${isDone ? 'Mark unread' : 'Mark today\'s readings complete'}">
                            ${isDone ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
                        </button>
                        <div>
                            <div class="flex items-center flex-wrap gap-1.5">
                                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${so.solid};"></span>
                                <span class="font-bold text-xs sm:text-sm text-gray-900 dark:text-white ${isDone ? 'line-through opacity-75' : ''}">${formatFullDate(d.date)}</span>
                                ${isToday ? '<span class="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[9.5px] font-extrabold uppercase">Today</span>' : ''}
                            </div>
                            <div class="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                                <strong style="color:${so.solid};">${escapeHtml(d.dayTitle)}</strong> &bull; ${escapeHtml(d.colorLabel)}
                            </div>
                        </div>
                    </div>
                    ${(() => {
                        const dayReads = [
                            { ref: d.ot, tag: 'OT' },
                            { ref: d.nt, tag: 'NT' },
                            { ref: d.psalm, tag: 'Psalm' }
                        ];
                        const baseCtx = {
                            planType: 'wels_daily',
                            planLabel: 'WELS Liturgical Plan',
                            daySubtitle: `${formatFullDate(d.date)} · ${d.dayTitle}`,
                            accentSolid: so.solid,
                            dayReadings: dayReads
                        };
                        return `<div class="flex flex-wrap items-center gap-1.5">
                            ${renderPassageLinkPill(d.ot, 'OT', 'rgba(20,184,166,0.13)', '#0f766e', { ...baseCtx, currentIndex: 0 })}
                            ${renderPassageLinkPill(d.nt, 'NT', 'rgba(99,102,241,0.13)', '#4338ca', { ...baseCtx, currentIndex: 1 })}
                            ${renderPassageLinkPill(d.psalm, 'Psalm', 'rgba(217,119,6,0.13)', '#b45309', { ...baseCtx, currentIndex: 2 })}
                        </div>`;
                    })()}
                </div>
            `;
        }).join('');

        readingsBox.innerHTML = activeSeasonBanner + cardsHtml;
    }

    function renderLiveWelsTab(container, todayEntry) {
        if (litState.feedsLoading) {
            container.innerHTML = `
                <div class="p-8 text-center text-xs text-gray-500 dark:text-gray-400">
                    <i class="fa-solid fa-spinner fa-spin mr-2 text-indigo-500"></i>
                    Fetching live daily readings from <strong>wels.net</strong> (Through My Bible &amp; Daily Devotions)…
                </div>
            `;
            return;
        }

        const feeds = litState.liveFeeds;
        const renderFeedColumn = (title, subtitle, icon, accent, items, fallbackUrl, fallbackLabel) => `
            <div class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 space-y-3">
                <div class="flex items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-zinc-700">
                    <div>
                        <div class="font-bold text-sm text-gray-900 dark:text-white flex items-center space-x-2">
                            <i class="fa-solid ${icon}" style="color:${accent};"></i>
                            <span>${escapeHtml(title)}</span>
                        </div>
                        <div class="text-[11px] text-gray-500 dark:text-gray-400">${escapeHtml(subtitle)}</div>
                    </div>
                    <a href="${fallbackUrl}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-bold hover:underline shrink-0" style="color:${accent};">${escapeHtml(fallbackLabel)} &nearr;</a>
                </div>
                ${(items && items.length > 0) ? items.map((it) => `
                    <div class="p-3 rounded-xl bg-gray-50/90 dark:bg-zinc-900/80 border border-gray-200/70 dark:border-zinc-700/80 space-y-1.5">
                        <div class="flex items-start justify-between gap-2">
                            <a href="${escapeHtml(it.link)}" target="_blank" rel="noopener noreferrer" class="font-bold text-xs text-gray-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline">
                                ${escapeHtml(it.title)}
                            </a>
                            <span class="text-[10px] font-mono text-gray-400 shrink-0">${escapeHtml((it.pubDate || '').slice(0, 10))}</span>
                        </div>
                        ${it.refs && it.refs.length ? `
                            <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
                                ${it.refs.map((r, rIdx) => renderPassageLinkPill(r, 'Read', 'rgba(79,70,229,0.13)', '#4338ca', {
                                    planType: 'wels_live',
                                    planLabel: title,
                                    daySubtitle: it.title || '',
                                    accentSolid: accent,
                                    dayReadings: it.refs.map((rr) => ({ ref: rr, tag: 'Read' })),
                                    currentIndex: rIdx
                                })).join('')}
                            </div>
                        ` : ''}
                        ${it.snippet ? `<p class="text-[11.5px] text-gray-600 dark:text-gray-300 leading-relaxed">${escapeHtml(it.snippet)}…</p>` : ''}
                    </div>
                `).join('') : `
                    <div class="p-4 rounded-xl bg-gray-50 dark:bg-zinc-900 text-xs text-gray-600 dark:text-gray-300 space-y-2">
                        <p>Live RSS preview is temporarily unavailable offline or rate-limited. Open the official WELS page directly:</p>
                        <a href="${fallbackUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-white font-bold text-xs" style="background:${accent};">
                            <span>Open ${escapeHtml(title)}</span>
                            <i class="fa-solid fa-external-link text-[10px]"></i>
                        </a>
                    </div>
                `}
            </div>
        `;

        container.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs">
                <span class="text-gray-700 dark:text-gray-200">
                    <i class="fa-solid fa-satellite-dish text-indigo-500 mr-1.5"></i>
                    Live feeds from <strong>wels.net</strong> (Through My Bible + Daily Devotions) with clickable LexFlow passage links.
                </span>
                <div class="flex items-center gap-2">
                    <a href="https://wartburgproject.org/daily" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold hover:bg-amber-500 hover:text-white transition">Wartburg Project Daily &nearr;</a>
                    <button type="button" onclick="refreshWelsLiveFeeds()" class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition cursor-pointer">
                        <i class="fa-solid fa-arrows-rotate mr-1"></i>Refresh Feeds
                    </button>
                </div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                ${renderFeedColumn('WELS Through My Bible (3-Year)', 'Official WELS daily Bible chapter feed (wels.net/bible3)', 'fa-book-open-reader', '#0d9488', feeds ? feeds.tmb : [], 'https://wels.net/serving-you/bible/', 'wels.net')}
                ${renderFeedColumn('WELS Daily Devotions', 'Official daily Scripture meditation & prayer (wels.net/dev-daily)', 'fa-hands-praying', '#4f46e5', feeds ? feeds.daily : [], 'https://wels.net/serving-you/devotions/daily-devotions/', 'wels.net')}
            </div>
        `;
    }

    function openLiturgicalPlanModal(initialTab = null) {
        const modal = ensureLiturgicalModalDom();
        if (initialTab) litState.activeTab = initialTab;
        modal.classList.remove('hidden');
        renderLiturgicalModalUI();
        if (litState.activeTab === 'wels_live' && !litState.liveFeeds && !litState.feedsLoading) {
            loadAndRenderWelsFeeds(false);
        }
    }

    function closeLiturgicalPlanModal() {
        const modal = document.getElementById('welsLiturgicalModal');
        if (modal) modal.classList.add('hidden');
    }

    window.openLiturgicalPlanModal = openLiturgicalPlanModal;
    window.closeLiturgicalPlanModal = closeLiturgicalPlanModal;

    /* =========================================================================
       9. COMPLETE 66-BOOK CHAPTER INDEX (1,189 CHAPTERS) FOR READING PLANS
       ========================================================================= */
    const CANON_BOOKS = [
        { name: 'Genesis', ch: 50, sec: 'pentateuch' }, { name: 'Exodus', ch: 40, sec: 'pentateuch' },
        { name: 'Leviticus', ch: 27, sec: 'pentateuch' }, { name: 'Numbers', ch: 36, sec: 'pentateuch' },
        { name: 'Deuteronomy', ch: 34, sec: 'pentateuch' },
        { name: 'Joshua', ch: 24, sec: 'history' }, { name: 'Judges', ch: 21, sec: 'history' },
        { name: 'Ruth', ch: 4, sec: 'history' }, { name: '1 Samuel', ch: 31, sec: 'history' },
        { name: '2 Samuel', ch: 24, sec: 'history' }, { name: '1 Kings', ch: 22, sec: 'history' },
        { name: '2 Kings', ch: 25, sec: 'history' }, { name: '1 Chronicles', ch: 29, sec: 'history' },
        { name: '2 Chronicles', ch: 36, sec: 'history' }, { name: 'Ezra', ch: 10, sec: 'history' },
        { name: 'Nehemiah', ch: 13, sec: 'history' }, { name: 'Esther', ch: 10, sec: 'history' },
        { name: 'Job', ch: 42, sec: 'poetry' }, { name: 'Psalms', ch: 150, sec: 'poetry' },
        { name: 'Proverbs', ch: 31, sec: 'poetry' }, { name: 'Ecclesiastes', ch: 12, sec: 'poetry' },
        { name: 'Song of Solomon', ch: 8, sec: 'poetry' },
        { name: 'Isaiah', ch: 66, sec: 'major' }, { name: 'Jeremiah', ch: 52, sec: 'major' },
        { name: 'Lamentations', ch: 5, sec: 'major' }, { name: 'Ezekiel', ch: 48, sec: 'major' },
        { name: 'Daniel', ch: 12, sec: 'major' },
        { name: 'Hosea', ch: 14, sec: 'minor' }, { name: 'Joel', ch: 3, sec: 'minor' },
        { name: 'Amos', ch: 9, sec: 'minor' }, { name: 'Obadiah', ch: 1, sec: 'minor' },
        { name: 'Jonah', ch: 4, sec: 'minor' }, { name: 'Micah', ch: 7, sec: 'minor' },
        { name: 'Nahum', ch: 3, sec: 'minor' }, { name: 'Habakkuk', ch: 3, sec: 'minor' },
        { name: 'Zephaniah', ch: 3, sec: 'minor' }, { name: 'Haggai', ch: 2, sec: 'minor' },
        { name: 'Zechariah', ch: 14, sec: 'minor' }, { name: 'Malachi', ch: 4, sec: 'minor' },
        { name: 'Matthew', ch: 28, sec: 'gospels' }, { name: 'Mark', ch: 16, sec: 'gospels' },
        { name: 'Luke', ch: 24, sec: 'gospels' }, { name: 'John', ch: 21, sec: 'gospels' },
        { name: 'Acts', ch: 28, sec: 'gospels' },
        { name: 'Romans', ch: 16, sec: 'paul' }, { name: '1 Corinthians', ch: 16, sec: 'paul' },
        { name: '2 Corinthians', ch: 13, sec: 'paul' }, { name: 'Galatians', ch: 6, sec: 'paul' },
        { name: 'Ephesians', ch: 6, sec: 'paul' }, { name: 'Philippians', ch: 4, sec: 'paul' },
        { name: 'Colossians', ch: 4, sec: 'paul' }, { name: '1 Thessalonians', ch: 5, sec: 'paul' },
        { name: '2 Thessalonians', ch: 3, sec: 'paul' }, { name: '1 Timothy', ch: 6, sec: 'paul' },
        { name: '2 Timothy', ch: 4, sec: 'paul' }, { name: 'Titus', ch: 3, sec: 'paul' },
        { name: 'Philemon', ch: 1, sec: 'paul' },
        { name: 'Hebrews', ch: 13, sec: 'general' }, { name: 'James', ch: 5, sec: 'general' },
        { name: '1 Peter', ch: 5, sec: 'general' }, { name: '2 Peter', ch: 3, sec: 'general' },
        { name: '1 John', ch: 5, sec: 'general' }, { name: '2 John', ch: 1, sec: 'general' },
        { name: '3 John', ch: 1, sec: 'general' }, { name: 'Jude', ch: 1, sec: 'general' },
        { name: 'Revelation', ch: 22, sec: 'general' }
    ];
    const CANON_CH_MAP = Object.fromEntries(CANON_BOOKS.map((b) => [b.name, b.ch]));

    function expandBookListToChapters(bookNames) {
        const list = [];
        bookNames.forEach((bName) => {
            const total = CANON_CH_MAP[bName] || 1;
            for (let c = 1; c <= total; c++) {
                list.push({ book: bName, ch: c, ref: `${bName} ${c}` });
            }
        });
        return list;
    }

    function collapseChaptersToRanges(chapterItems) {
        if (!chapterItems || !chapterItems.length) return [];
        const groups = [];
        chapterItems.forEach((item) => {
            const last = groups[groups.length - 1];
            if (last && last.book === item.book && last.endCh + 1 === item.ch) {
                last.endCh = item.ch;
            } else {
                groups.push({ book: item.book, startCh: item.ch, endCh: item.ch, sec: item.sec || '' });
            }
        });
        return groups.map((g) => ({
            book: g.book,
            startCh: g.startCh,
            endCh: g.endCh,
            sec: g.sec,
            ref: g.startCh === g.endCh ? `${g.book} ${g.startCh}` : `${g.book} ${g.startCh}-${g.endCh}`
        }));
    }

    /* =========================================================================
       10. PROFESSOR GRANT HORNER'S 10-LIST BIBLE READING SYSTEM
       ========================================================================= */
    const HORNER_STORAGE_KEY = 'lexflow_grant_horner_state_v1';
    const HORNER_LISTS = [
        { id: 1,  name: 'Gospels',        short: 'List 1 · Gospels',      books: ['Matthew', 'Mark', 'Luke', 'John'],
          bg: 'linear-gradient(135deg, #be123c, #881337)', solid: '#be123c', border: '#fda4af' },
        { id: 2,  name: 'Pentateuch',     short: 'List 2 · Pentateuch',   books: ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'],
          bg: 'linear-gradient(135deg, #4338ca, #312e81)', solid: '#4338ca', border: '#a5b4fc' },
        { id: 3,  name: 'Epistles I',     short: 'List 3 · Epistles I',   books: ['Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', 'Hebrews'],
          bg: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)', solid: '#1d4ed8', border: '#93c5fd' },
        { id: 4,  name: 'Epistles II',    short: 'List 4 · Epistles II',  books: ['1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'],
          bg: 'linear-gradient(135deg, #7c3aed, #4c1d95)', solid: '#7c3aed', border: '#ddd6fe' },
        { id: 5,  name: 'Wisdom',         short: 'List 5 · Wisdom',       books: ['Job', 'Ecclesiastes', 'Song of Solomon'],
          bg: 'linear-gradient(135deg, #d97706, #92400e)', solid: '#d97706', border: '#fde68a' },
        { id: 6,  name: 'Psalms',         short: 'List 6 · Psalms',       books: ['Psalms'],
          bg: 'linear-gradient(135deg, #0d9488, #115e59)', solid: '#0d9488', border: '#99f6e4' },
        { id: 7,  name: 'Proverbs',       short: 'List 7 · Proverbs',     books: ['Proverbs'],
          bg: 'linear-gradient(135deg, #ea580c, #9a3412)', solid: '#ea580c', border: '#fed7aa' },
        { id: 8,  name: 'OT History',     short: 'List 8 · OT History',   books: ['Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther'],
          bg: 'linear-gradient(135deg, #059669, #065f46)', solid: '#059669', border: '#6ee7b7' },
        { id: 9,  name: 'Prophets',       short: 'List 9 · Prophets',     books: ['Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'],
          bg: 'linear-gradient(135deg, #9f1239, #4c0519)', solid: '#9f1239', border: '#fecdd3' },
        { id: 10, name: 'Acts',           short: 'List 10 · Acts',        books: ['Acts'],
          bg: 'linear-gradient(135deg, #0284c7, #075985)', solid: '#0284c7', border: '#bae6fd' }
    ].map((l) => {
        const chapters = expandBookListToChapters(l.books);
        return { ...l, chapters, total: chapters.length };
    });

    function loadHornerState() {
        try {
            const raw = localStorage.getItem(HORNER_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed.currentDay === 'number') return parsed;
            }
        } catch (e) {}
        return { currentDay: 1, checkedByDay: {}, selectedListId: '__all__' };
    }

    function saveHornerState(st) {
        try { localStorage.setItem(HORNER_STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
        hydrateDevotionalSidebarBadges();
    }

    let hornerState = loadHornerState();

    function getHornerReadingForListOnDay(listObj, dayNum) {
        const zeroIdx = Math.max(0, dayNum - 1);
        const pos = zeroIdx % listObj.total;
        const cycle = Math.floor(zeroIdx / listObj.total) + 1;
        return {
            chapterObj: listObj.chapters[pos],
            posInCycle: pos + 1,
            cycle
        };
    }

    function ensureHornerModalDom() {
        let modal = document.getElementById('hornerPlanModal');
        if (modal) return modal;

        const html = `
            <div id="hornerPlanModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 hidden" style="z-index:2147483569;">
                <div class="glass-panel w-full max-w-6xl h-[92vh] flex flex-col relative overflow-hidden">
                    <!-- Header -->
                    <div class="px-5 py-3.5 bg-gradient-to-r from-amber-50/95 via-white/95 to-indigo-50/95 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-b border-indigo-200/80 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-3 shrink-0">
                        <div class="flex items-center space-x-3">
                            <div class="p-2 rounded-xl text-white shadow-sm" style="background: linear-gradient(135deg, #d97706, #4338ca);">
                                <i class="fa-solid fa-layer-group text-sm"></i>
                            </div>
                            <div>
                                <div class="flex items-center flex-wrap gap-2">
                                    <h3 class="text-base font-bold text-gray-900 dark:text-white">Professor Grant Horner&rsquo;s 10-List Reading System</h3>
                                    <span id="hornerDayBadge" class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">Day 1</span>
                                    <span id="hornerTodayCountBadge" class="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">0/10 chapters</span>
                                </div>
                                <p class="text-xs text-gray-600 dark:text-gray-300 mt-0.5">10 chapters/day across 10 rotating genre lists (never repeats the exact same combination!) &bull; Click any chapter to jump straight into LexFlow</p>
                            </div>
                        </div>

                        <div class="flex items-center flex-wrap gap-1.5">
                            <button type="button" id="hornerPrevDayBtn" class="glass-control px-2.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer">&larr; Prev Day</button>
                            <div class="flex items-center bg-white/90 dark:bg-zinc-800 rounded-xl px-2 py-1 border border-gray-300 dark:border-zinc-700 space-x-1">
                                <span class="text-[11px] font-bold text-gray-500">Day</span>
                                <input type="number" id="hornerDayJumpInput" min="1" max="9999" value="1" class="select-text w-14 bg-transparent text-xs font-mono font-bold text-gray-900 dark:text-white outline-none text-center">
                                <button type="button" id="hornerDayJumpGoBtn" class="px-2 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold cursor-pointer">Go</button>
                            </div>
                            <button type="button" id="hornerNextDayBtn" class="glass-control px-2.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer">Next Day &rarr;</button>
                            <button type="button" id="hornerCloseBtn" class="text-gray-400 hover:text-red-500 dark:hover:text-gray-200 text-lg font-bold px-2 py-0.5 rounded transition cursor-pointer" title="Close (Esc)">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </div>

                    <!-- Scrollable Body -->
                    <div class="flex-1 p-4 sm:p-5 overflow-y-auto custom-scrollbar space-y-4 bg-gray-50/70 dark:bg-zinc-900/70">
                        <div id="hornerMosaicContainer" class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm space-y-3"></div>
                        <div id="hornerReadingsContainer" class="space-y-2.5"></div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', html);
        modal = document.getElementById('hornerPlanModal');

        modal.addEventListener('click', (e) => { if (e.target === modal) closeHornerPlanModal(); });
        modal.querySelector('#hornerCloseBtn').addEventListener('click', closeHornerPlanModal);
        modal.querySelector('#hornerPrevDayBtn').addEventListener('click', () => {
            hornerState.currentDay = Math.max(1, (hornerState.currentDay || 1) - 1);
            saveHornerState(hornerState);
            renderHornerModalUI();
        });
        modal.querySelector('#hornerNextDayBtn').addEventListener('click', () => {
            hornerState.currentDay = (hornerState.currentDay || 1) + 1;
            saveHornerState(hornerState);
            renderHornerModalUI();
        });
        const jumpFn = () => {
            const v = parseInt(modal.querySelector('#hornerDayJumpInput').value, 10);
            if (v && v >= 1) {
                hornerState.currentDay = v;
                saveHornerState(hornerState);
                renderHornerModalUI();
            }
        };
        modal.querySelector('#hornerDayJumpGoBtn').addEventListener('click', jumpFn);
        modal.querySelector('#hornerDayJumpInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); jumpFn(); }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) closeHornerPlanModal();
        });

        return modal;
    }

    window.selectHornerListSlice = function (listKey) {
        hornerState.selectedListId = listKey;
        renderHornerModalUI();
    };

    window.toggleHornerListChecked = function (listId) {
        const dKey = String(hornerState.currentDay || 1);
        if (!hornerState.checkedByDay) hornerState.checkedByDay = {};
        if (!hornerState.checkedByDay[dKey]) hornerState.checkedByDay[dKey] = {};
        if (hornerState.checkedByDay[dKey][listId]) delete hornerState.checkedByDay[dKey][listId];
        else hornerState.checkedByDay[dKey][listId] = true;
        saveHornerState(hornerState);
        renderHornerModalUI();
    };

    window.completeAllHornerDayAndAdvance = function () {
        const dKey = String(hornerState.currentDay || 1);
        if (!hornerState.checkedByDay) hornerState.checkedByDay = {};
        hornerState.checkedByDay[dKey] = {};
        HORNER_LISTS.forEach((l) => { hornerState.checkedByDay[dKey][l.id] = true; });
        hornerState.currentDay = (hornerState.currentDay || 1) + 1;
        hornerState.selectedListId = '__all__';
        saveHornerState(hornerState);
        renderHornerModalUI();
    };

    function renderHornerModalUI() {
        const modal = document.getElementById('hornerPlanModal');
        if (!modal) return;
        clearDevotionalLinkRegistry();
        const dayNum = Math.max(1, hornerState.currentDay || 1);
        const dKey = String(dayNum);
        const dayChecked = (hornerState.checkedByDay && hornerState.checkedByDay[dKey]) ? hornerState.checkedByDay[dKey] : {};
        const checkedCount = HORNER_LISTS.reduce((s, l) => s + (dayChecked[l.id] ? 1 : 0), 0);

        const dayBadge = document.getElementById('hornerDayBadge');
        const cntBadge = document.getElementById('hornerTodayCountBadge');
        const jumpInp = document.getElementById('hornerDayJumpInput');
        if (dayBadge) dayBadge.textContent = `Day ${dayNum}`;
        if (cntBadge) cntBadge.textContent = `${checkedCount}/10 chapters`;
        if (jumpInp) jumpInp.value = String(dayNum);

        // 1. Proportional 2D Mosaic of Grant Horner's 10 Genre Lists
        const mosaicBox = document.getElementById('hornerMosaicContainer');
        if (mosaicBox) {
            const weighted = HORNER_LISTS.map((l) => {
                const info = getHornerReadingForListOnDay(l, dayNum);
                return {
                    ...l,
                    info,
                    checked: Boolean(dayChecked[l.id]),
                    weight: Math.max(58, l.total)
                };
            });
            const tiles = computeChurchYearTreemap(weighted, 0, 0, 100, 100);

            const spectrumHtml = weighted.map((l) => {
                const pct = ((l.total / 1189) * 100).toFixed(1);
                const isSel = String(hornerState.selectedListId) === String(l.id);
                return `
                    <div onclick="selectHornerListSlice('${l.id}')"
                         style="width:${Math.max(2.5, parseFloat(pct))}%;background:${l.bg};"
                         class="h-full transition-all cursor-pointer ${isSel ? 'ring-2 ring-white z-10 brightness-110' : 'opacity-90 hover:opacity-100'}"
                         title="${escapeHtml(l.short)} (${l.total} chapters) — Day ${dayNum}: ${escapeHtml(l.info.chapterObj.ref)}">
                    </div>
                `;
            }).join('');

            const tilesHtml = tiles.map((tile) => {
                const isSel = String(hornerState.selectedListId) === String(tile.id);
                const isCompact = tile.w < 17 || tile.h < 32;
                return `
                    <div onclick="selectHornerListSlice('${tile.id}')"
                         style="left:${tile.x}%;top:${tile.y}%;width:${tile.w}%;height:${tile.h}%;padding:3px;"
                         class="absolute transition-all duration-150 cursor-pointer select-none">
                        <div style="background:${tile.bg};border:2px solid ${isSel ? '#ffffff' : tile.border};"
                             class="w-full h-full rounded-xl p-2 flex flex-col justify-between overflow-hidden shadow-sm transition transform hover:scale-[1.01] ${isSel ? 'ring-4 ring-amber-400/90 shadow-lg z-10' : 'opacity-95 hover:opacity-100'}"
                             title="${escapeHtml(tile.short)}: ${escapeHtml(tile.info.chapterObj.ref)} (Cycle #${tile.info.cycle}, Day ${tile.info.posInCycle}/${tile.total})">
                            <div class="flex items-start justify-between gap-1 min-w-0">
                                <div class="min-w-0">
                                    <div class="font-extrabold ${isCompact ? 'text-[11px]' : 'text-xs sm:text-sm'} text-white truncate leading-tight">
                                        ${tile.id}. ${escapeHtml(tile.name)}
                                    </div>
                                    <div class="text-[10.5px] font-bold text-amber-200 truncate">${escapeHtml(tile.info.chapterObj.ref)}</div>
                                </div>
                                ${tile.checked ? '<i class="fa-solid fa-circle-check text-emerald-300 text-xs shrink-0"></i>' : ''}
                            </div>
                            <div class="flex items-baseline justify-between gap-1 mt-auto pt-1">
                                <span class="text-[9.5px] font-mono text-white/85 truncate">Cycle ${tile.info.cycle}</span>
                                <span class="px-1.5 py-0.5 rounded bg-black/25 text-white/95 font-mono text-[9.5px] font-bold shrink-0">${tile.info.posInCycle}/${tile.total}</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            const filterPills = [
                `<button type="button" onclick="selectHornerListSlice('__all__')" class="px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${hornerState.selectedListId === '__all__' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm' : 'bg-gray-100 dark:bg-zinc-900 text-gray-700 dark:text-gray-300 hover:bg-gray-200'}">All 10 Lists (Day ${dayNum})</button>`,
                ...HORNER_LISTS.map((l) => {
                    const isSel = String(hornerState.selectedListId) === String(l.id);
                    return `
                        <button type="button" onclick="selectHornerListSlice('${l.id}')"
                                style="${isSel ? `background:${l.bg};color:#fff;border-color:${l.border};` : ''}"
                                class="px-2.5 py-1 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center space-x-1.5 ${isSel ? 'shadow-sm' : 'bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-zinc-700'}">
                            <span class="w-2 h-2 rounded-full" style="background:${l.solid};"></span>
                            <span>${l.id}. ${escapeHtml(l.name)}</span>
                        </button>
                    `;
                })
            ].join('');

            mosaicBox.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="text-xs font-bold text-gray-800 dark:text-gray-100 flex items-center space-x-2">
                        <i class="fa-solid fa-table-cells-large text-amber-500"></i>
                        <span>Grant Horner 10-List Genre Mosaic (1,189 Chapters Total)</span>
                    </div>
                    <button type="button" onclick="completeAllHornerDayAndAdvance()" class="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center space-x-1.5">
                        <i class="fa-solid fa-check-double text-[10px]"></i>
                        <span>Complete Day ${dayNum} &amp; Advance to Day ${dayNum + 1} &rarr;</span>
                    </button>
                </div>
                <div class="w-full h-3.5 rounded-full overflow-hidden flex shadow-inner bg-gray-200 dark:bg-zinc-900">${spectrumHtml}</div>
                <div class="relative w-full h-52 sm:h-60 rounded-2xl bg-gray-100/80 dark:bg-zinc-900/90 border border-gray-200 dark:border-zinc-700 overflow-hidden">${tilesHtml}</div>
                <div class="flex items-center flex-wrap gap-1.5 pt-1">${filterPills}</div>
            `;
        }

        // 2. Readings List (All 10 Chapters for Current Day, or Upcoming 14 Days of a Selected List)
        const box = document.getElementById('hornerReadingsContainer');
        if (!box) return;

        if (hornerState.selectedListId !== '__all__') {
            const listObj = HORNER_LISTS.find((l) => String(l.id) === String(hornerState.selectedListId));
            if (listObj) {
                const upcoming = [];
                for (let d = dayNum; d < dayNum + 14; d++) {
                    const inf = getHornerReadingForListOnDay(listObj, d);
                    upcoming.push({ day: d, ...inf });
                }
                box.innerHTML = `
                    <div class="p-3 rounded-xl text-white flex flex-wrap items-center justify-between gap-2 shadow-sm" style="background:${listObj.bg};">
                        <div>
                            <div class="font-extrabold text-sm">${escapeHtml(listObj.short)} &bull; ${listObj.total}-Day Continuous Loop</div>
                            <div class="text-xs text-white/90">Books: ${escapeHtml(listObj.books.join(', '))}</div>
                        </div>
                        <button type="button" onclick="selectHornerListSlice('__all__')" class="px-2.5 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-white text-xs font-bold cursor-pointer">&larr; Back to All 10 Lists</button>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        ${upcoming.map((u) => `
                            <div class="p-3 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border ${u.day === dayNum ? 'border-amber-400 ring-2 ring-amber-300/60' : 'border-gray-200/90 dark:border-zinc-700'} flex items-center justify-between gap-2">
                                <div>
                                    <div class="text-xs font-bold text-gray-900 dark:text-white">Day ${u.day} ${u.day === dayNum ? '<span class="ml-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[9px]">TODAY</span>' : ''}</div>
                                    <div class="text-[10.5px] text-gray-500 dark:text-gray-400">Cycle #${u.cycle} &bull; Ch ${u.posInCycle}/${listObj.total}</div>
                                </div>
                                ${renderPassageLinkPill(u.chapterObj.ref, '', 'rgba(79,70,229,0.13)', '#4338ca', {
                                    planType: 'horner',
                                    planLabel: 'Grant Horner 10-List',
                                    daySubtitle: `Day ${u.day} · ${listObj.short}`,
                                    accentSolid: listObj.solid,
                                    dayReadings: [{ ref: u.chapterObj.ref, tag: listObj.name }],
                                    currentIndex: 0
                                })}
                            </div>
                        `).join('')}
                    </div>
                `;
                return;
            }
        }

        // All 10 lists for the active day (2-column checklist grid)
        const hornerDayReads = HORNER_LISTS.map((hl) => ({
            ref: getHornerReadingForListOnDay(hl, dayNum).chapterObj.ref,
            tag: `L${hl.id}`
        }));
        box.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                ${HORNER_LISTS.map((l, lIdx) => {
                    const info = getHornerReadingForListOnDay(l, dayNum);
                    const isDone = Boolean(dayChecked[l.id]);
                    return `
                        <div class="p-3 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-2xs flex items-center justify-between gap-2.5 transition ${isDone ? 'opacity-75' : ''}">
                            <div class="flex items-start space-x-3 min-w-0">
                                <button type="button" onclick="toggleHornerListChecked(${l.id})"
                                        class="mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center transition cursor-pointer shrink-0 ${isDone ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-300 dark:border-zinc-600 hover:border-emerald-500'}"
                                        title="${isDone ? 'Mark unread' : 'Mark chapter read'}">
                                    ${isDone ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
                                </button>
                                <div class="min-w-0">
                                    <div class="flex items-center space-x-1.5">
                                        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${l.solid};"></span>
                                        <span class="font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate ${isDone ? 'line-through opacity-75' : ''}">${escapeHtml(l.short)}</span>
                                    </div>
                                    <div class="text-[11px] text-gray-500 dark:text-gray-400">
                                        Cycle #${info.cycle} &bull; Chapter ${info.posInCycle} of ${l.total}
                                    </div>
                                </div>
                            </div>
                            ${renderPassageLinkPill(info.chapterObj.ref, 'Read', `${l.solid}1f`, l.solid, {
                                planType: 'horner',
                                planLabel: 'Grant Horner 10-List',
                                daySubtitle: `Day ${dayNum} · ${l.short}`,
                                accentSolid: l.solid,
                                dayReadings: hornerDayReads,
                                currentIndex: lIdx
                            })}
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function openHornerPlanModal() {
        hornerState = loadHornerState();
        const modal = ensureHornerModalDom();
        modal.classList.remove('hidden');
        renderHornerModalUI();
    }

    function closeHornerPlanModal() {
        const modal = document.getElementById('hornerPlanModal');
        if (modal) modal.classList.add('hidden');
    }

    window.openHornerPlanModal = openHornerPlanModal;
    window.closeHornerPlanModal = closeHornerPlanModal;

    /* =========================================================================
       11. GENERIC 365-DAY BIBLE READING PLAN (CANONICAL & BALANCED OT+NT)
       ========================================================================= */
    const PLAN365_STORAGE_KEY = 'lexflow_bible_365_state_v1';
    const CANON_SECTIONS = [
        { id: 'pentateuch', name: 'Pentateuch',          books: 'Gen–Deut',     bg: 'linear-gradient(135deg, #4338ca, #312e81)', solid: '#4338ca', border: '#a5b4fc' },
        { id: 'history',    name: 'OT History',          books: 'Josh–Esth',    bg: 'linear-gradient(135deg, #059669, #065f46)', solid: '#059669', border: '#6ee7b7' },
        { id: 'poetry',     name: 'Poetry & Wisdom',     books: 'Job–Song',     bg: 'linear-gradient(135deg, #0d9488, #115e59)', solid: '#0d9488', border: '#99f6e4' },
        { id: 'major',      name: 'Major Prophets',      books: 'Isa–Dan',      bg: 'linear-gradient(135deg, #7c3aed, #4c1d95)', solid: '#7c3aed', border: '#ddd6fe' },
        { id: 'minor',      name: 'Minor Prophets',      books: 'Hos–Mal',      bg: 'linear-gradient(135deg, #d97706, #92400e)', solid: '#d97706', border: '#fde68a' },
        { id: 'gospels',    name: 'Gospels & Acts',      books: 'Matt–Acts',    bg: 'linear-gradient(135deg, #be123c, #881337)', solid: '#be123c', border: '#fda4af' },
        { id: 'paul',       name: 'Paul’s Epistles',     books: 'Rom–Phlm',     bg: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)', solid: '#1d4ed8', border: '#93c5fd' },
        { id: 'general',    name: 'General & Revelation',books: 'Heb–Rev',      bg: 'linear-gradient(135deg, #dc2626, #7f1d1d)', solid: '#dc2626', border: '#fecaca' }
    ];
    const CANON_SECTION_BY_ID = Object.fromEntries(CANON_SECTIONS.map((s) => [s.id, s]));

    let cached365Canonical = null;
    let cached365Balanced = null;

    function build365CanonicalSchedule() {
        if (cached365Canonical) return cached365Canonical;
        const allCh = [];
        CANON_BOOKS.forEach((b) => {
            for (let c = 1; c <= b.ch; c++) allCh.push({ book: b.name, ch: c, sec: b.sec });
        });
        const total = allCh.length; // 1189
        const days = [];
        for (let d = 0; d < 365; d++) {
            const startIdx = Math.floor((d * total) / 365);
            const endIdx = Math.floor(((d + 1) * total) / 365);
            const slice = allCh.slice(startIdx, endIdx);
            const ranges = collapseChaptersToRanges(slice);
            const primarySec = slice[0] ? slice[0].sec : 'pentateuch';
            days.push({
                day: d + 1,
                primarySec,
                chapterCount: slice.length,
                ranges
            });
        }
        cached365Canonical = days;
        return days;
    }

    function build365BalancedSchedule() {
        if (cached365Balanced) return cached365Balanced;
        const otCh = [];
        const ntCh = [];
        CANON_BOOKS.forEach((b, idx) => {
            for (let c = 1; c <= b.ch; c++) {
                if (idx < 39) otCh.push({ book: b.name, ch: c, sec: b.sec });
                else ntCh.push({ book: b.name, ch: c, sec: b.sec });
            }
        });
        const psalmsAndProv = [...expandBookListToChapters(['Psalms']), ...expandBookListToChapters(['Proverbs'])]; // 181 chapters
        const days = [];
        for (let d = 0; d < 365; d++) {
            const otStart = Math.floor((d * otCh.length) / 365);
            const otEnd = Math.floor(((d + 1) * otCh.length) / 365);
            const otRanges = collapseChaptersToRanges(otCh.slice(otStart, otEnd));

            const ntItem = ntCh[d % ntCh.length];
            const wisdomItem = psalmsAndProv[d % psalmsAndProv.length];
            const primarySec = otCh[otStart] ? otCh[otStart].sec : 'pentateuch';

            days.push({
                day: d + 1,
                primarySec,
                chapterCount: (otEnd - otStart) + 2,
                otRanges,
                ntRef: `${ntItem.book} ${ntItem.ch}`,
                wisdomRef: wisdomItem.ref
            });
        }
        cached365Balanced = days;
        return days;
    }

    function loadPlan365State() {
        const jan1 = `${todayUtc.getUTCFullYear()}-01-01`;
        try {
            const raw = localStorage.getItem(PLAN365_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    return {
                        mode: parsed.mode === 'balanced' ? 'balanced' : 'canonical',
                        startDate: parsed.startDate || jan1,
                        checkedDays: parsed.checkedDays || {},
                        selectedSection: parsed.selectedSection || '__today__'
                    };
                }
            }
        } catch (e) {}
        return { mode: 'canonical', startDate: jan1, checkedDays: {}, selectedSection: '__today__' };
    }

    function savePlan365State(st) {
        try { localStorage.setItem(PLAN365_STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
        hydrateDevotionalSidebarBadges();
    }

    let plan365State = loadPlan365State();

    function parseIsoDateUtc(iso) {
        const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return makeUtcDate(todayUtc.getUTCFullYear(), 1, 1);
        return makeUtcDate(parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10));
    }

    function getPlan365TodayDayNum() {
        const start = parseIsoDateUtc(plan365State.startDate);
        const diffDays = Math.floor((todayUtc.getTime() - start.getTime()) / 86400000) + 1;
        return Math.min(365, Math.max(1, diffDays));
    }

    function ensureBible365ModalDom() {
        let modal = document.getElementById('bible365PlanModal');
        if (modal) return modal;

        const html = `
            <div id="bible365PlanModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 hidden" style="z-index:2147483570;">
                <div class="glass-panel w-full max-w-6xl h-[92vh] flex flex-col relative overflow-hidden">
                    <!-- Header -->
                    <div class="px-5 py-3.5 bg-gradient-to-r from-emerald-50/95 via-white/95 to-sky-50/95 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-b border-emerald-200/80 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-3 shrink-0">
                        <div class="flex items-center space-x-3">
                            <div class="p-2 rounded-xl text-white shadow-sm" style="background: linear-gradient(135deg, #059669, #0284c7);">
                                <i class="fa-solid fa-calendar-check text-sm"></i>
                            </div>
                            <div>
                                <div class="flex items-center flex-wrap gap-2">
                                    <h3 class="text-base font-bold text-gray-900 dark:text-white">365-Day Through-the-Bible Reading Plan</h3>
                                    <span id="p365TodayBadge" class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">Day 1 / 365</span>
                                    <span id="p365ProgressBadge" class="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800">0/365 (0%)</span>
                                </div>
                                <p class="text-xs text-gray-600 dark:text-gray-300 mt-0.5">Read all 1,189 chapters in one year (Canonical Cover-to-Cover or Balanced OT + NT + Psalms/Proverbs) &bull; Click any passage to open in LexFlow</p>
                            </div>
                        </div>

                        <div class="flex items-center flex-wrap gap-2">
                            <div class="flex items-center space-x-1.5 bg-white/90 dark:bg-zinc-800 rounded-xl px-2.5 py-1 border border-gray-300 dark:border-zinc-700 text-xs">
                                <span class="text-[11px] font-semibold text-gray-500">Start:</span>
                                <input type="date" id="p365StartDateInput" class="bg-transparent text-xs font-bold text-gray-800 dark:text-gray-100 outline-none cursor-pointer">
                            </div>
                            <button type="button" id="p365StartTodayBtn" class="glass-control px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer" title="Set Day 1 to today's date">Start Today</button>
                            <button type="button" id="p365CloseBtn" class="text-gray-400 hover:text-red-500 dark:hover:text-gray-200 text-lg font-bold px-2 py-0.5 rounded transition cursor-pointer" title="Close (Esc)">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </div>

                    <!-- Scrollable Body -->
                    <div class="flex-1 p-4 sm:p-5 overflow-y-auto custom-scrollbar space-y-4 bg-gray-50/70 dark:bg-zinc-900/70">
                        <div id="p365MosaicContainer" class="p-4 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border border-gray-200/90 dark:border-zinc-700 shadow-sm space-y-3"></div>

                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-1.5 bg-white/90 dark:bg-zinc-800/90 p-1 rounded-xl border border-gray-200 dark:border-zinc-700">
                                <button type="button" id="p365Mode_canonical" class="px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer">
                                    <i class="fa-solid fa-book-open mr-1.5"></i>Canonical (Gen &rarr; Rev)
                                </button>
                                <button type="button" id="p365Mode_balanced" class="px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer">
                                    <i class="fa-solid fa-scale-balanced mr-1.5"></i>Balanced (OT + NT + Psalm/Prov)
                                </button>
                            </div>
                            <div class="flex items-center space-x-1.5 text-xs">
                                <span class="text-gray-500 font-semibold">Jump to Day:</span>
                                <input type="number" id="p365DaySearchInput" min="1" max="365" placeholder="1–365" class="select-text w-16 px-2 py-1 rounded-lg bg-white dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 text-xs font-mono font-bold text-gray-900 dark:text-white outline-none">
                                <button type="button" id="p365DaySearchBtn" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer">Show</button>
                            </div>
                        </div>

                        <div id="p365ReadingsContainer" class="space-y-2.5"></div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', html);
        modal = document.getElementById('bible365PlanModal');

        modal.addEventListener('click', (e) => { if (e.target === modal) closeBible365PlanModal(); });
        modal.querySelector('#p365CloseBtn').addEventListener('click', closeBible365PlanModal);
        modal.querySelector('#p365StartDateInput').addEventListener('change', (e) => {
            if (e.target.value) {
                plan365State.startDate = e.target.value;
                plan365State.selectedSection = '__today__';
                savePlan365State(plan365State);
                renderBible365ModalUI();
            }
        });
        modal.querySelector('#p365StartTodayBtn').addEventListener('click', () => {
            plan365State.startDate = todayKey;
            plan365State.selectedSection = '__today__';
            savePlan365State(plan365State);
            renderBible365ModalUI();
        });
        ['canonical', 'balanced'].forEach((m) => {
            modal.querySelector(`#p365Mode_${m}`).addEventListener('click', () => {
                plan365State.mode = m;
                savePlan365State(plan365State);
                renderBible365ModalUI();
            });
        });
        const jumpDay365 = () => {
            const v = parseInt(modal.querySelector('#p365DaySearchInput').value, 10);
            if (v >= 1 && v <= 365) {
                plan365State.selectedSection = `day_${v}`;
                renderBible365ModalUI();
            }
        };
        modal.querySelector('#p365DaySearchBtn').addEventListener('click', jumpDay365);
        modal.querySelector('#p365DaySearchInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); jumpDay365(); }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) closeBible365PlanModal();
        });

        return modal;
    }

    window.selectPlan365SectionSlice = function (secKey) {
        plan365State.selectedSection = secKey;
        renderBible365ModalUI();
    };

    window.togglePlan365DayChecked = function (dayNum) {
        const k = `${plan365State.mode}_${dayNum}`;
        if (!plan365State.checkedDays) plan365State.checkedDays = {};
        if (plan365State.checkedDays[k]) delete plan365State.checkedDays[k];
        else plan365State.checkedDays[k] = Date.now();
        savePlan365State(plan365State);
        renderBible365ModalUI();
    };

    function renderBible365ModalUI() {
        const modal = document.getElementById('bible365PlanModal');
        if (!modal) return;
        clearDevotionalLinkRegistry();

        const schedule = plan365State.mode === 'balanced' ? build365BalancedSchedule() : build365CanonicalSchedule();
        const startDateObj = parseIsoDateUtc(plan365State.startDate);
        const todayDayNum = getPlan365TodayDayNum();
        const checkedMap = plan365State.checkedDays || {};

        const secTotals = {};
        const secDone = {};
        let totalDone = 0;
        schedule.forEach((d) => {
            secTotals[d.primarySec] = (secTotals[d.primarySec] || 0) + 1;
            if (checkedMap[`${plan365State.mode}_${d.day}`]) {
                totalDone++;
                secDone[d.primarySec] = (secDone[d.primarySec] || 0) + 1;
            }
        });

        const dateInp = document.getElementById('p365StartDateInput');
        if (dateInp) dateInp.value = plan365State.startDate;
        const tBadge = document.getElementById('p365TodayBadge');
        if (tBadge) tBadge.textContent = `Today: Day ${todayDayNum} / 365`;
        const pBadge = document.getElementById('p365ProgressBadge');
        if (pBadge) pBadge.textContent = `${totalDone}/365 (${Math.round((totalDone / 365) * 100)}%)`;

        ['canonical', 'balanced'].forEach((m) => {
            const btn = document.getElementById(`p365Mode_${m}`);
            if (!btn) return;
            const active = plan365State.mode === m;
            btn.className = active
                ? 'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer bg-emerald-600 text-white shadow-sm'
                : 'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700';
        });

        // 1. Canonical Sections Mosaic (active sections for current mode)
        const mosaicBox = document.getElementById('p365MosaicContainer');
        if (mosaicBox) {
            const activeSections = CANON_SECTIONS.filter((s) => (secTotals[s.id] || 0) > 0).map((s) => ({
                ...s,
                daysCount: secTotals[s.id] || 0,
                doneCount: secDone[s.id] || 0,
                weight: Math.max(24, secTotals[s.id] || 0)
            }));
            const tiles = computeChurchYearTreemap(activeSections, 0, 0, 100, 100);
            const todaySecId = schedule[todayDayNum - 1] ? schedule[todayDayNum - 1].primarySec : activeSections[0].id;
            const todayPct = ((todayDayNum - 0.5) / 365) * 100;

            const spectrumHtml = activeSections.map((s) => {
                const pct = ((s.daysCount / 365) * 100).toFixed(1);
                const isSel = plan365State.selectedSection === s.id;
                return `
                    <div onclick="selectPlan365SectionSlice('${s.id}')"
                         style="width:${Math.max(2.5, parseFloat(pct))}%;background:${s.bg};"
                         class="h-full transition-all cursor-pointer ${isSel ? 'ring-2 ring-white z-10 brightness-110' : 'opacity-90 hover:opacity-100'}"
                         title="${escapeHtml(s.name)} (${escapeHtml(s.books)}): ${s.daysCount} days">
                    </div>
                `;
            }).join('');

            const tilesHtml = tiles.map((tile) => {
                const isSel = plan365State.selectedSection === tile.id || (plan365State.selectedSection === '__today__' && tile.id === todaySecId);
                const isCompact = tile.w < 17 || tile.h < 30;
                const isTodayHere = tile.id === todaySecId;
                return `
                    <div onclick="selectPlan365SectionSlice('${tile.id}')"
                         style="left:${tile.x}%;top:${tile.y}%;width:${tile.w}%;height:${tile.h}%;padding:3px;"
                         class="absolute transition-all duration-150 cursor-pointer select-none">
                        <div style="background:${tile.bg};border:2px solid ${isSel ? '#ffffff' : tile.border};"
                             class="w-full h-full rounded-xl p-2 sm:p-2.5 flex flex-col justify-between overflow-hidden shadow-sm transition transform hover:scale-[1.01] ${isSel ? 'ring-4 ring-amber-400/90 shadow-lg z-10' : 'opacity-95 hover:opacity-100'}">
                            <div class="flex items-start justify-between gap-1 min-w-0">
                                <div class="min-w-0">
                                    <div class="font-extrabold ${isCompact ? 'text-xs' : 'text-sm'} text-white truncate leading-tight">${escapeHtml(tile.name)}</div>
                                    <div class="text-[10px] text-white/85 truncate font-semibold">${escapeHtml(tile.books)}</div>
                                </div>
                                ${isTodayHere ? '<span class="px-1.5 py-0.5 rounded-full bg-white text-gray-900 font-extrabold text-[9px] uppercase shrink-0">Today</span>' : ''}
                            </div>
                            <div class="flex items-baseline justify-between gap-1 mt-auto pt-1">
                                <span class="text-[10px] font-mono text-white/90">${tile.daysCount} days</span>
                                <span class="px-1.5 py-0.5 rounded bg-black/25 text-white/95 font-mono text-[10px] font-bold">${tile.doneCount}/${tile.daysCount}</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            const pillsHtml = [
                `<button type="button" onclick="selectPlan365SectionSlice('__today__')" class="px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${plan365State.selectedSection === '__today__' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-emerald-50 dark:bg-zinc-900 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-zinc-700'}">Today (Day ${todayDayNum})</button>`,
                `<button type="button" onclick="selectPlan365SectionSlice('__all__')" class="px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${plan365State.selectedSection === '__all__' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm' : 'bg-gray-100 dark:bg-zinc-900 text-gray-700 dark:text-gray-300 hover:bg-gray-200'}">All 365 Days</button>`,
                ...activeSections.map((s) => {
                    const isSel = plan365State.selectedSection === s.id;
                    return `
                        <button type="button" onclick="selectPlan365SectionSlice('${s.id}')"
                                style="${isSel ? `background:${s.bg};color:#fff;border-color:${s.border};` : ''}"
                                class="px-2.5 py-1 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center space-x-1.5 ${isSel ? 'shadow-sm' : 'bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-zinc-700'}">
                            <span class="w-2 h-2 rounded-full" style="background:${s.solid};"></span>
                            <span>${escapeHtml(s.name)}</span>
                        </button>
                    `;
                })
            ].join('');

            mosaicBox.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="text-xs font-bold text-gray-800 dark:text-gray-100 flex items-center space-x-2">
                        <i class="fa-solid fa-table-cells-large text-emerald-500"></i>
                        <span>365-Day Scripture Progress Mosaic (${plan365State.mode === 'balanced' ? 'Balanced OT + NT + Wisdom' : 'Canonical Genesis → Revelation'})</span>
                    </div>
                    <span class="text-[11px] text-gray-500 dark:text-gray-400">Click any section slice to view those days</span>
                </div>
                <div class="relative w-full h-4 rounded-full overflow-hidden flex shadow-inner bg-gray-200 dark:bg-zinc-900">
                    ${spectrumHtml}
                    <div style="left:${todayPct}%;" class="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_8px_#000] z-20 pointer-events-none" title="Today: Day ${todayDayNum}"></div>
                </div>
                <div class="relative w-full h-44 sm:h-52 rounded-2xl bg-gray-100/80 dark:bg-zinc-900/90 border border-gray-200 dark:border-zinc-700 overflow-hidden">${tilesHtml}</div>
                <div class="flex items-center flex-wrap gap-1.5 pt-1">${pillsHtml}</div>
            `;
        }

        // 2. Render Day Cards
        const box = document.getElementById('p365ReadingsContainer');
        if (!box) return;

        let daysToShow = [];
        if (plan365State.selectedSection === '__today__') {
            const sIdx = Math.max(0, todayDayNum - 2);
            const eIdx = Math.min(365, todayDayNum + 8);
            daysToShow = schedule.slice(sIdx, eIdx);
        } else if (plan365State.selectedSection === '__all__') {
            daysToShow = schedule;
        } else if (String(plan365State.selectedSection).startsWith('day_')) {
            const targetD = parseInt(String(plan365State.selectedSection).slice(4), 10) || 1;
            const sIdx = Math.max(0, targetD - 1);
            const eIdx = Math.min(365, targetD + 9);
            daysToShow = schedule.slice(sIdx, eIdx);
        } else {
            daysToShow = schedule.filter((d) => d.primarySec === plan365State.selectedSection);
        }

        box.innerHTML = daysToShow.map((d) => {
            const secObj = CANON_SECTION_BY_ID[d.primarySec] || CANON_SECTIONS[0];
            const calDate = addDays(startDateObj, d.day - 1);
            const isToday = d.day === todayDayNum;
            const isDone = Boolean(checkedMap[`${plan365State.mode}_${d.day}`]);

            const day365Reads = plan365State.mode === 'balanced'
                ? [
                    ...d.otRanges.map((r) => ({ ref: r.ref, tag: 'OT' })),
                    { ref: d.ntRef, tag: 'NT' },
                    { ref: d.wisdomRef, tag: 'Ps/Pr' }
                  ]
                : d.ranges.map((r) => ({ ref: r.ref, tag: '' }));
            const p365BaseCtx = {
                planType: 'plan365',
                planLabel: '365-Day Bible Plan',
                daySubtitle: `Day ${d.day} · ${formatShortDate(calDate)} · ${secObj.name}`,
                accentSolid: secObj.solid,
                dayReadings: day365Reads
            };
            const linksHtml = plan365State.mode === 'balanced'
                ? [
                    ...d.otRanges.map((r, rIdx) => renderPassageLinkPill(r.ref, 'OT', 'rgba(20,184,166,0.13)', '#0f766e', { ...p365BaseCtx, currentIndex: rIdx })),
                    renderPassageLinkPill(d.ntRef, 'NT', 'rgba(99,102,241,0.13)', '#4338ca', { ...p365BaseCtx, currentIndex: d.otRanges.length }),
                    renderPassageLinkPill(d.wisdomRef, 'Ps/Pr', 'rgba(217,119,6,0.13)', '#b45309', { ...p365BaseCtx, currentIndex: d.otRanges.length + 1 })
                  ].join('')
                : d.ranges.map((r, rIdx) => renderPassageLinkPill(r.ref, '', `${secObj.solid}1f`, secObj.solid, { ...p365BaseCtx, currentIndex: rIdx })).join('');

            return `
                <div class="p-3 rounded-2xl bg-white/95 dark:bg-zinc-800/95 border ${isToday ? 'border-emerald-400 ring-2 ring-emerald-300/60' : 'border-gray-200/90 dark:border-zinc-700'} shadow-2xs flex flex-wrap items-center justify-between gap-2.5 transition ${isDone ? 'opacity-80' : ''}">
                    <div class="flex items-start space-x-3 min-w-[200px]">
                        <button type="button" onclick="togglePlan365DayChecked(${d.day})"
                                class="mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center transition cursor-pointer shrink-0 ${isDone ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-300 dark:border-zinc-600 hover:border-emerald-500'}"
                                title="${isDone ? 'Mark unread' : 'Mark Day ' + d.day + ' complete'}">
                            ${isDone ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
                        </button>
                        <div>
                            <div class="flex items-center flex-wrap gap-1.5">
                                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${secObj.solid};"></span>
                                <span class="font-bold text-xs sm:text-sm text-gray-900 dark:text-white ${isDone ? 'line-through opacity-75' : ''}">Day ${d.day} &bull; ${formatShortDate(calDate)}</span>
                                ${isToday ? '<span class="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9.5px] font-extrabold uppercase">Today</span>' : ''}
                            </div>
                            <div class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                                <strong style="color:${secObj.solid};">${escapeHtml(secObj.name)}</strong> &bull; ${d.chapterCount} chapters
                            </div>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">${linksHtml}</div>
                </div>
            `;
        }).join('');
    }

    function openBible365PlanModal() {
        plan365State = loadPlan365State();
        const modal = ensureBible365ModalDom();
        modal.classList.remove('hidden');
        renderBible365ModalUI();
    }

    function closeBible365PlanModal() {
        const modal = document.getElementById('bible365PlanModal');
        if (modal) modal.classList.add('hidden');
    }

    window.openBible365PlanModal = openBible365PlanModal;
    window.closeBible365PlanModal = closeBible365PlanModal;

    /* =========================================================================
       12. DEVOTIONAL SIDEBAR SELF-INJECTION & LIVE BADGE HYDRATION
       ========================================================================= */
    function ensureDevotionalSidebarPlanButtons() {
        const welsBtn = document.getElementById('sidebarLiturgicalPlanBtn');
        if (!welsBtn || !welsBtn.parentElement) return;
        const container = welsBtn.parentElement;

        if (!document.getElementById('sidebarHornerPlanBtn')) {
            const hBtn = document.createElement('button');
            hBtn.type = 'button';
            hBtn.id = 'sidebarHornerPlanBtn';
            hBtn.className = 'glass-control w-full text-amber-800 dark:text-amber-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
            hBtn.title = "Open Professor Grant Horner's 10-List Bible Reading System (10 chapters/day across 10 rotating genre lists)";
            hBtn.innerHTML = `
                <span class="flex items-center space-x-2.5">
                    <i class="fa-solid fa-layer-group text-amber-500 w-4 text-center"></i>
                    <span>Grant Horner 10-List</span>
                </span>
                <span id="sidebarHornerDayBadge" class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">Day 1</span>
            `;
            hBtn.addEventListener('click', () => openHornerPlanModal());
            container.appendChild(hBtn);
        }

        if (!document.getElementById('sidebarBible365PlanBtn')) {
            const bBtn = document.createElement('button');
            bBtn.type = 'button';
            bBtn.id = 'sidebarBible365PlanBtn';
            bBtn.className = 'glass-control w-full text-emerald-800 dark:text-emerald-300 text-xs font-semibold px-3.5 py-2.5 flex items-center justify-between cursor-pointer';
            bBtn.title = 'Open 365-Day Through-the-Bible Reading Plan (Canonical & Balanced OT+NT modes)';
            bBtn.innerHTML = `
                <span class="flex items-center space-x-2.5">
                    <i class="fa-solid fa-calendar-check text-emerald-500 w-4 text-center"></i>
                    <span>365-Day Bible Plan</span>
                </span>
                <span id="sidebarBible365Badge" class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">365d</span>
            `;
            bBtn.addEventListener('click', () => openBible365PlanModal());
            container.appendChild(bBtn);
        }
    }

    function hydrateDevotionalSidebarBadges() {
        ensureDevotionalSidebarPlanButtons();

        // 1. WELS Season Badge
        const { season } = getTodaySeasonInfo();
        const dot = document.getElementById('sidebarLitSeasonDot');
        const badge = document.getElementById('sidebarLitSeasonBadge');
        if (dot && season) dot.style.background = season.solid;
        if (badge && season) {
            badge.textContent = season.name;
            badge.style.background = season.pillBg;
            badge.style.color = season.solid;
        }

        // 2. Grant Horner Day Badge
        const hBadge = document.getElementById('sidebarHornerDayBadge');
        if (hBadge) {
            const hSt = loadHornerState();
            hBadge.textContent = `Day ${hSt.currentDay || 1}`;
        }

        // 3. 365-Day Progress Badge
        const bBadge = document.getElementById('sidebarBible365Badge');
        if (bBadge) {
            const pSt = loadPlan365State();
            const prefix = `${pSt.mode}_`;
            const done = Object.keys(pSt.checkedDays || {}).filter((k) => k.startsWith(prefix)).length;
            bBadge.textContent = done > 0 ? `${done}/365` : `Day ${getPlan365TodayDayNum()}`;
        }
    }

    function bootLiturgicalSuite() {
        installDevotionalWorkspaceHooks();
        hydrateDevotionalSidebarBadges();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootLiturgicalSuite, 220));
    } else {
        setTimeout(bootLiturgicalSuite, 220);
    }
})();
