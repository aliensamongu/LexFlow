/* LexFlow Flowchart & Big Idea + WYSIWYG Sermon Studio (js/lexflow-flowchart-studio.js) */
	/* === LEXFLOW COMPLETE PATCH + FLOWCHART & BIG IDEA STUDIO === */
(function () {
    // Adjust subordination line visibility here (0.4 = 40%, 0.3 = subtler, 0.5 = darker)
    const SUBORDINATION_LINE_OPACITY = 0.4;

    const getEditor = () =>
        (typeof editor !== 'undefined' && editor) ||
        document.getElementById('editor') ||
        document.querySelector('[contenteditable="true"]');

    const getMainScroller = () => document.querySelector('main');

    function isInsideMainEditorText(target) {
        const ed = getEditor();
        if (!ed) return false;
        const targetEl = target && (target.nodeType === 3 ? target.parentElement : target);
        if (targetEl && targetEl.closest && targetEl.closest('input, textarea, select, [role="dialog"], .modal')) {
            return false;
        }
        const activeEl = document.activeElement;
        if (activeEl && activeEl.closest && activeEl.closest('input, textarea, select, [role="dialog"], .modal')) {
            return false;
        }
        if (targetEl && ed.contains(targetEl)) return true;
        if (activeEl && ed.contains(activeEl)) return true;
        return false;
    }

    function getThoughtFlowToolbar() {
        const btn =
            document.getElementById('toggleParallelPaneBtn') ||
            document.getElementById('toggleOtInNtBadgesBtn') ||
            document.getElementById('thoughtFlowToolbarToggleBtn');
        const ed = getEditor();
        if (!btn) return null;
        let node = btn.parentElement;
        let best = node;
        while (node && node !== document.body) {
            if (ed && node.contains(ed)) break;
            best = node;
            if (node.textContent && node.textContent.includes('Thought Flow Document')) {
                return node;
            }
            node = node.parentElement;
        }
        return best;
    }

    // =========================================================================
    // PART 1: REMOVE AUTO-SPLIT VERSES & RELATIONSHIP SUGGESTION PILLS
    // =========================================================================
    const AUTO_SPLIT_RE = /auto[\s_-]*split/i;
    const AUTO_SPLIT_CONTROL_SEL = 'button, input, select, textarea, [role="switch"], [role="menuitem"]';
    const SUGGEST_GLOBAL_RE =
        /(?:conjunction|rel(?:ationship)?|clause).*(?:suggest|hint|ghost|auto[\s_-]*detect)|(?:suggest|hint|auto[\s_-]*detect).*(?:conjunction|rel(?:ationship)?|clause)/i;
    const REL_SUGGEST_TEXT_RE =
        /["“'‘][^"”'’]{1,35}["”'’]\s*(?:→|⟶|->|➔|➜|⇒|➝|➞|—|–|-|\s)*[A-Za-z][A-Za-z\s/-]{1,35}\?/;
    const SUGGEST_META_RE =
        /(?:conjunction[\s_-]*suggest|rel(?:ationship)?[\s_-]*suggest|suggest(?:ed|ion)?[\s_-]*rel|clause[\s_-]*hint|rel[\s_-]*hint|ghost[\s_-]*rel|accept.*suggest|apply.*suggest)/i;

    function isDisabledStorageKey(key) {
        return typeof key === 'string' && (AUTO_SPLIT_RE.test(key) || SUGGEST_GLOBAL_RE.test(key));
    }

    function scrubJsonDisabledFlags(obj) {
        if (!obj || typeof obj !== 'object') return false;
        let changed = false;
        Object.keys(obj).forEach((k) => {
            if (isDisabledStorageKey(k)) {
                if (obj[k] !== false) {
                    obj[k] = false;
                    changed = true;
                }
            } else if (obj[k] && typeof obj[k] === 'object') {
                if (scrubJsonDisabledFlags(obj[k])) changed = true;
            }
        });
        return changed;
    }

    function scrubDisabledStorage() {
        [window.localStorage, window.sessionStorage].forEach((store) => {
            if (!store) return;
            try {
                const keys = [];
                for (let i = 0; i < store.length; i++) {
                    const k = store.key(i);
                    if (k) keys.push(k);
                }
                keys.forEach((k) => {
                    if (isDisabledStorageKey(k)) {
                        store.setItem(k, 'false');
                        return;
                    }
                    const val = store.getItem(k);
                    if (
                        typeof val === 'string' &&
                        val.length < 200000 &&
                        val[0] === '{' &&
                        (AUTO_SPLIT_RE.test(val) || SUGGEST_GLOBAL_RE.test(val))
                    ) {
                        try {
                            const parsed = JSON.parse(val);
                            if (scrubJsonDisabledFlags(parsed)) {
                                store.setItem(k, JSON.stringify(parsed));
                            }
                        } catch (e) {}
                    }
                });
            } catch (e) {}
        });
    }

    (function installStorageGuard() {
        if (typeof Storage === 'undefined' || !Storage.prototype || Storage.prototype.__lexflowNoAutoSplitV2) return;
        Storage.prototype.__lexflowNoAutoSplitV2 = true;
        const origSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            try {
                if (isDisabledStorageKey(key)) {
                    return origSetItem.call(this, key, 'false');
                }
                if (
                    typeof value === 'string' &&
                    value.length < 200000 &&
                    value[0] === '{' &&
                    (AUTO_SPLIT_RE.test(value) || SUGGEST_GLOBAL_RE.test(value))
                ) {
                    const parsed = JSON.parse(value);
                    if (scrubJsonDisabledFlags(parsed)) {
                        return origSetItem.call(this, key, JSON.stringify(parsed));
                    }
                }
            } catch (e) {}
            return origSetItem.apply(this, arguments);
        };
    })();

    function neutralizeDisabledGlobals() {
        const noopFalse = function () { return false; };
        const noopNull = function () { return null; };

        try {
            Object.getOwnPropertyNames(window).forEach((name) => {
                const isAutoSplit = AUTO_SPLIT_RE.test(name);
                const isRelSuggest = SUGGEST_GLOBAL_RE.test(name);
                if (!isAutoSplit && !isRelSuggest) return;
                if (/lexflowInspect/i.test(name)) return;
                try {
                    const val = window[name];
                    if (typeof val === 'function') {
                        window[name] = /^(get|detect|find|compute|infer)/i.test(name) ? noopNull : noopFalse;
                    } else if (typeof val === 'boolean') {
                        window[name] = false;
                        try {
                            Object.defineProperty(window, name, {
                                configurable: true,
                                get() { return false; },
                                set() {}
                            });
                        } catch (e) {}
                    }
                } catch (e) {}
            });
        } catch (e) {}

        try { if (typeof isAutoSplitVersesEnabled !== 'undefined') isAutoSplitVersesEnabled = false; } catch (e) {}
        try { if (typeof autoSplitVersesEnabled !== 'undefined') autoSplitVersesEnabled = false; } catch (e) {}
        try { if (typeof isAutoSplitEnabled !== 'undefined') isAutoSplitEnabled = false; } catch (e) {}
        try { if (typeof autoSplitEnabled !== 'undefined') autoSplitEnabled = false; } catch (e) {}
        try { if (typeof isAutoSplitActive !== 'undefined') isAutoSplitActive = false; } catch (e) {}
        try { if (typeof autoSplitActive !== 'undefined') autoSplitActive = false; } catch (e) {}
        try { if (typeof autoSplitVerses !== 'undefined' && typeof autoSplitVerses === 'boolean') autoSplitVerses = false; } catch (e) {}
        try { if (typeof autoSplitMode !== 'undefined' && typeof autoSplitMode === 'boolean') autoSplitMode = false; } catch (e) {}
        try { if (typeof isAutoSplitClausesEnabled !== 'undefined') isAutoSplitClausesEnabled = false; } catch (e) {}
        try { if (typeof autoSplitClausesEnabled !== 'undefined') autoSplitClausesEnabled = false; } catch (e) {}
        try { if (typeof isConjunctionSuggestionsEnabled !== 'undefined') isConjunctionSuggestionsEnabled = false; } catch (e) {}
        try { if (typeof showConjunctionSuggestions !== 'undefined') showConjunctionSuggestions = false; } catch (e) {}
        try { if (typeof showRelationshipSuggestions !== 'undefined') showRelationshipSuggestions = false; } catch (e) {}
        try { if (typeof isRelationshipSuggestionsEnabled !== 'undefined') isRelationshipSuggestionsEnabled = false; } catch (e) {}
    }

    function removeAutoSplitClasses() {
        const targets = [document.documentElement, document.body, getMainScroller(), getEditor()];
        targets.forEach((el) => {
            if (!el || !el.classList) return;
            Array.from(el.classList).forEach((cls) => {
                if (AUTO_SPLIT_RE.test(cls)) el.classList.remove(cls);
            });
        });
    }

    function getSafeAutoSplitRemovalTarget(el, ed) {
        let target = el;
        let parent = el.parentElement;
        while (parent && parent !== document.body && parent !== document.documentElement) {
            if (ed && (parent === ed || parent.contains(ed))) break;
            if (/^(MAIN|HEADER|NAV|FORM|SECTION|ARTICLE|ASIDE)$/i.test(parent.tagName)) break;
            const controls = parent.querySelectorAll(AUTO_SPLIT_CONTROL_SEL);
            const textLen = (parent.textContent || '').trim().length;
            if (controls.length <= 1 && textLen <= 220) {
                target = parent;
                parent = parent.parentElement;
            } else {
                break;
            }
        }
        return target;
    }

    function removeAutoSplitUI() {
        const ed = getEditor();
        const toRemove = new Set();

        const attrMatches = (el) => {
            const meta = [
                el.id || '',
                el.getAttribute && (el.getAttribute('name') || ''),
                el.getAttribute && (el.getAttribute('title') || ''),
                el.getAttribute && (el.getAttribute('aria-label') || ''),
                el.getAttribute && (el.getAttribute('onclick') || ''),
                el.getAttribute && (el.getAttribute('onchange') || ''),
                el.getAttribute && (el.getAttribute('data-action') || '')
            ].join(' ');
            return AUTO_SPLIT_RE.test(meta);
        };

        document.querySelectorAll('button, input, label, option, a, [role="button"], [role="switch"], [role="menuitem"]').forEach((el) => {
            if (ed && (el === ed || ed.contains(el))) return;
            if (el.closest('#lfFlowModalOverlay, #lfNtSyntaxSplitOverlay, #lfPowerQuickBar, #lfQuickNtSplitToolbarBtn, #sidebarNtSyntaxSplitBtn, #lfDockNtSyntaxSplitBtn')) return;
            const txt = (el.textContent || '').trim();
            if (attrMatches(el) || (txt.length > 0 && txt.length <= 140 && AUTO_SPLIT_RE.test(txt))) {
                if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) {
                    el.checked = false;
                    el.disabled = true;
                }
                el.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach((inp) => {
                    inp.checked = false;
                    inp.disabled = true;
                });
                toRemove.add(getSafeAutoSplitRemovalTarget(el, ed));
            }
        });

        document.querySelectorAll('span, p, div, li, dt, h4, h5').forEach((el) => {
            if (ed && (el === ed || ed.contains(el))) return;
            if (el.closest('#lfFlowModalOverlay, #lfNtSyntaxSplitOverlay, #lfPowerQuickBar, #lfQuickNtSplitToolbarBtn, #sidebarNtSyntaxSplitBtn, #lfDockNtSyntaxSplitBtn')) return;
            if (el.children.length > 2) return;
            const txt = (el.textContent || '').trim();
            if (!txt || txt.length > 140 || !AUTO_SPLIT_RE.test(txt)) return;

            const directWrap = el.closest('button, label, li, [role="menuitem"], [role="button"]');
            const base = directWrap && (!ed || !directWrap.contains(ed)) ? directWrap : el;
            const target = getSafeAutoSplitRemovalTarget(base, ed);
            target.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach((inp) => {
                inp.checked = false;
                inp.disabled = true;
            });
            toRemove.add(target);
        });

        toRemove.forEach((node) => {
            if (node && node.isConnected && (!ed || (node !== ed && !node.contains(ed)))) {
                node.remove();
            }
        });
    }

    function isDirectVerseBlock(el, ed) {
        return Boolean(ed && el && el.parentElement === ed && el.tagName === 'DIV');
    }

    function looksLikeSuggestionText(txt) {
        if (!txt || txt.length < 4 || txt.length > 100) return false;
        if (REL_SUGGEST_TEXT_RE.test(txt)) return true;
        if (txt.includes('\u{1F4A1}') && (txt.includes('?') || txt.includes('→') || txt.includes('->'))) return true;
        return false;
    }

    function elementMatchesSuggestionPill(el, ed, tfBar) {
        if (!el || el.nodeType !== 1) return false;
        if (
            el === ed ||
            (ed && el.contains(ed)) ||
            isDirectVerseBlock(el, ed) ||
            el.classList.contains('lex-chapter-banner') ||
            el.classList.contains('ot-in-nt-inline-badge') ||
            el.classList.contains('lf-cf-inline-badge')
        ) {
            return false;
        }
        if (el.closest('header, nav, [role="dialog"], .modal, #lfFlowModalOverlay')) return false;
        if (tfBar && tfBar.contains(el)) return false;

        const txt = (el.textContent || '').trim();
        if (txt.length > 100) return false;

        if (looksLikeSuggestionText(txt)) return true;

        const meta = [
            el.id || '',
            typeof el.className === 'string' ? el.className : '',
            el.getAttribute('title') || '',
            el.getAttribute('aria-label') || '',
            el.getAttribute('onclick') || ''
        ].join(' ');
        if (SUGGEST_META_RE.test(meta) && (txt.endsWith('?') || txt.includes('→') || txt.includes('->') || txt.length === 0)) {
            return true;
        }

        if (
            txt.length >= 3 &&
            el.children.length <= 4 &&
            Boolean(el.querySelector('i[class*="lightbulb" i], svg[class*="lightbulb" i], i[class*="wand" i], i[class*="sparkle" i]')) &&
            (txt.endsWith('?') || txt.includes('→') || txt.includes('->'))
        ) {
            return true;
        }

        return false;
    }

    function findSuggestionPillRoot(el, ed) {
        let cur = el;
        while (cur && cur.parentElement && cur.parentElement !== document.body && cur.parentElement !== document.documentElement) {
            const parent = cur.parentElement;
            if (
                parent === ed ||
                parent.contains(ed) ||
                isDirectVerseBlock(parent, ed) ||
                parent.classList.contains('lex-chapter-banner') ||
                /^(MAIN|HEADER|NAV|SECTION|ARTICLE|FORM|UL|OL)$/i.test(parent.tagName)
            ) {
                break;
            }
            const pTxt = (parent.textContent || '').trim();
            if (!looksLikeSuggestionText(pTxt) && pTxt !== (cur.textContent || '').trim()) break;
            const r = parent.getBoundingClientRect();
            if (r.width > 300 || r.height > 54) break;
            const siblingControls = Array.from(parent.children).some(
                (ch) =>
                    ch !== cur &&
                    (ch.tagName === 'BUTTON' || ch.tagName === 'A' || ch.hasAttribute('onclick')) &&
                    !looksLikeSuggestionText((ch.textContent || '').trim())
            );
            if (siblingControls) break;
            cur = parent;
            if (cur.tagName === 'BUTTON' || cur.tagName === 'A') break;
        }
        return cur;
    }

    function getVisibleEditorBlocks(ed) {
        if (!ed || !ed.children.length) return [];
        const children = ed.children;
        const n = children.length;
        let lo = 0;
        let hi = n;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (children[mid].getBoundingClientRect().bottom < -250) lo = mid + 1;
            else hi = mid;
        }
        const vis = [];
        for (let i = lo; i < n; i++) {
            const r = children[i].getBoundingClientRect();
            if (r.top > window.innerHeight + 250) break;
            vis.push(children[i]);
        }
        return vis;
    }

    function scrubPseudoSuggestionOnEl(el) {
        if (!el || el.nodeType !== 1) return;
        if (el.attributes) {
            const toStrip = [];
            for (let i = 0; i < el.attributes.length; i++) {
                const attr = el.attributes[i];
                if (attr.name.startsWith('data-') && (SUGGEST_META_RE.test(attr.name) || looksLikeSuggestionText(attr.value))) {
                    toStrip.push(attr.name);
                }
            }
            toStrip.forEach((name) => el.removeAttribute(name));
        }

        ['::before', '::after'].forEach((pseudo) => {
            const pcs = window.getComputedStyle(el, pseudo);
            if (!pcs || !pcs.content || pcs.content === 'none' || pcs.content === 'normal') return;
            const raw = pcs.content.replace(/^["']|["']$/g, '');
            if (looksLikeSuggestionText(raw)) {
                el.classList.add(pseudo === '::before' ? 'lexflow-hide-suggest-before' : 'lexflow-hide-suggest-after');
            }
        });
    }

    let isRemovingPills = false;
    function removeRelationshipSuggestionPills() {
        if (isRemovingPills) return;
        isRemovingPills = true;
        try {
            const ed = getEditor();
            const tfBar = getThoughtFlowToolbar();
            const pills = new Set();

            if (ed) {
                ed.querySelectorAll(
                    'button, span, a, [class*="suggest" i], [class*="hint" i], [class*="pill" i], [contenteditable="false"]'
                ).forEach((el) => {
                    if (elementMatchesSuggestionPill(el, ed, tfBar)) {
                        pills.add(findSuggestionPillRoot(el, ed));
                    }
                });

                const visBlocks = getVisibleEditorBlocks(ed);
                for (let i = 0; i < visBlocks.length; i++) {
                    const blk = visBlocks[i];
                    scrubPseudoSuggestionOnEl(blk);
                    for (let j = 0; j < blk.children.length; j++) {
                        scrubPseudoSuggestionOnEl(blk.children[j]);
                    }
                }
            }

            const walkOutsideEditor = (root) => {
                if (!root) return;
                for (let i = 0; i < root.children.length; i++) {
                    const child = root.children[i];
                    if (
                        child === ed ||
                        (tfBar && child === tfBar) ||
                        child.id === 'lfFlowModalOverlay' ||
                        child.tagName === 'SCRIPT' ||
                        child.tagName === 'STYLE' ||
                        child.tagName === 'HEADER' ||
                        child.tagName === 'NAV'
                    ) {
                        continue;
                    }
                    if (ed && child.contains(ed)) {
                        walkOutsideEditor(child);
                        continue;
                    }
                    if (child.closest('[role="dialog"], .modal')) continue;

                    if (elementMatchesSuggestionPill(child, ed, tfBar)) {
                        pills.add(findSuggestionPillRoot(child, ed));
                        continue;
                    }
                    child.querySelectorAll('button, span, a, div').forEach((sub) => {
                        if (elementMatchesSuggestionPill(sub, ed, tfBar)) {
                            pills.add(findSuggestionPillRoot(sub, ed));
                        }
                    });
                }
            };
            walkOutsideEditor(document.body);

            pills.forEach((pill) => {
                if (!pill || !pill.isConnected) return;
                if (ed && (pill === ed || pill.contains(ed) || isDirectVerseBlock(pill, ed))) return;
                if (ed && ed.contains(pill)) {
                    pill.remove();
                } else {
                    pill.style.setProperty('display', 'none', 'important');
                    pill.style.setProperty('visibility', 'hidden', 'important');
                    pill.style.setProperty('pointer-events', 'none', 'important');
                    pill.dataset.lexflowSuggestionHidden = '1';
                }
            });
        } finally {
            isRemovingPills = false;
        }
    }

    let autoSplitUiTimer = 0;
    let lastAutoSplitCleanTs = 0;
    function scheduleRemoveAutoSplitAndSuggestions() {
        if (autoSplitUiTimer) return;
        const elapsed = Date.now() - lastAutoSplitCleanTs;
        const delay = elapsed < 2000 ? (2000 - elapsed) : 140;
        autoSplitUiTimer = setTimeout(() => {
            autoSplitUiTimer = 0;
            lastAutoSplitCleanTs = Date.now();
            removeAutoSplitClasses();
            removeAutoSplitUI();
            removeRelationshipSuggestionPills();
        }, delay);
    }

    scrubDisabledStorage();
    neutralizeDisabledGlobals();

    // =========================================================================
    // PART 2: CHAPTER-BANNER GEOMETRY & CANVAS / PATH2D CROSS-CHAPTER FILTER
    // =========================================================================
    let cachedBannerRects = [];
    let cachedBannerTs = 0;

    function invalidateBannerCache() {
        cachedBannerTs = 0;
    }

    function getChapterBannerRects(forceFresh = false) {
        const now = Date.now();
        if (!forceFresh && now - cachedBannerTs < 60 && cachedBannerRects.length > 0) {
            return cachedBannerRects;
        }
        const ed = getEditor();
        if (!ed) return [];
        const banners = ed.querySelectorAll('.lex-chapter-banner');
        const rects = [];
        for (let i = 0; i < banners.length; i++) {
            const br = banners[i].getBoundingClientRect();
            if (br.height > 0) rects.push({ top: br.top, bottom: br.bottom });
        }
        cachedBannerRects = rects;
        cachedBannerTs = now;
        return rects;
    }

    function crossesAnyChapterBanner(top, bottom, bannerRects) {
        if (!bannerRects || !bannerRects.length) return false;
        let lo = 0;
        let hi = bannerRects.length;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (bannerRects[mid].bottom - 2 <= top) lo = mid + 1;
            else hi = mid;
        }
        return lo < bannerRects.length && bannerRects[lo].top + 2 < bottom;
    }

    function isEditorOverlayCanvas(canvas) {
        if (!canvas || !canvas.isConnected) return false;
        if (
            canvas.closest(
                'header, nav, [role="dialog"], .modal, #lfFlowModalOverlay, #visualAnalyticsMainCanvas, [id*="analytics" i], [id*="chart" i]'
            )
        ) {
            return false;
        }
        const ed = getEditor();
        if (!ed) return false;
        const cr = canvas.getBoundingClientRect();
        const er = ed.getBoundingClientRect();
        if (cr.width < 20 || cr.height < 40 || er.width === 0 || er.height === 0) return false;
        return cr.bottom >= er.top - 50 && cr.top <= er.bottom + 50 && cr.right >= er.left - 60 && cr.left <= er.right + 60;
    }

    (function installCanvasAndPath2DChapterGuard() {
        const proto = typeof CanvasRenderingContext2D !== 'undefined' && CanvasRenderingContext2D.prototype;
        if (!proto || proto.__lexflowChapterGuardV2) return;
        proto.__lexflowChapterGuardV2 = true;

        const origBeginPath = proto.beginPath;
        const origMoveTo = proto.moveTo;
        const origLineTo = proto.lineTo;
        const origQuadTo = proto.quadraticCurveTo;
        const origBezierTo = proto.bezierCurveTo;
        const origRect = proto.rect;
        const origClosePath = proto.closePath;
        const origStroke = proto.stroke;
        const origFill = proto.fill;
        const origFillRect = proto.fillRect;
        const origStrokeRect = proto.strokeRect;

        const pathStateMap = new WeakMap();
        const path2DStateMap = new WeakMap();
        let isReplaying = false;

        function getTransformMatrix(ctx) {
            if (typeof ctx.getTransform === 'function') {
                try { return ctx.getTransform(); } catch (e) {}
            }
            return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        }

        function toPoint(m, x, y) {
            return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
        }

        function createSubpath(cmd, pts) {
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.x < minX) minX = p.x;
                if (p.x > maxX) maxX = p.x;
                if (p.y < minY) minY = p.y;
                if (p.y > maxY) maxY = p.y;
            }
            return { cmds: [cmd], minX, maxX, minY, maxY };
        }

        function extendSubpath(sp, cmd, pts) {
            sp.cmds.push(cmd);
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.x < sp.minX) sp.minX = p.x;
                if (p.x > sp.maxX) sp.maxX = p.x;
                if (p.y < sp.minY) sp.minY = p.y;
                if (p.y > sp.maxY) sp.maxY = p.y;
            }
        }

        function getOrCreateState(map, key) {
            let st = map.get(key);
            if (!st) {
                st = { subpaths: [], current: null };
                map.set(key, st);
            }
            return st;
        }

        if (typeof Path2D !== 'undefined' && Path2D.prototype && !Path2D.prototype.__lexflowGuard) {
            Path2D.prototype.__lexflowGuard = true;
            const pMove = Path2D.prototype.moveTo;
            const pLine = Path2D.prototype.lineTo;
            const pQuad = Path2D.prototype.quadraticCurveTo;
            const pBez = Path2D.prototype.bezierCurveTo;
            const pRect = Path2D.prototype.rect;
            const pClose = Path2D.prototype.closePath;

            Path2D.prototype.moveTo = function (x, y) {
                if (!isReplaying) {
                    const st = getOrCreateState(path2DStateMap, this);
                    const sp = createSubpath(['moveTo', x, y], [{ x, y }]);
                    st.subpaths.push(sp);
                    st.current = sp;
                }
                return pMove.apply(this, arguments);
            };
            Path2D.prototype.lineTo = function (x, y) {
                if (!isReplaying) {
                    const st = getOrCreateState(path2DStateMap, this);
                    if (!st.current) {
                        const sp = createSubpath(['moveTo', x, y], [{ x, y }]);
                        st.subpaths.push(sp);
                        st.current = sp;
                    } else {
                        extendSubpath(st.current, ['lineTo', x, y], [{ x, y }]);
                    }
                }
                return pLine.apply(this, arguments);
            };
            Path2D.prototype.quadraticCurveTo = function (cpx, cpy, x, y) {
                if (!isReplaying) {
                    const st = getOrCreateState(path2DStateMap, this);
                    if (st.current) extendSubpath(st.current, ['quadraticCurveTo', cpx, cpy, x, y], [{ x: cpx, y: cpy }, { x, y }]);
                }
                return pQuad.apply(this, arguments);
            };
            Path2D.prototype.bezierCurveTo = function (cp1x, cp1y, cp2x, cp2y, x, y) {
                if (!isReplaying) {
                    const st = getOrCreateState(path2DStateMap, this);
                    if (st.current) {
                        extendSubpath(
                            st.current,
                            ['bezierCurveTo', cp1x, cp1y, cp2x, cp2y, x, y],
                            [{ x: cp1x, y: cp1y }, { x: cp2x, y: cp2y }, { x, y }]
                        );
                    }
                }
                return pBez.apply(this, arguments);
            };
            Path2D.prototype.rect = function (x, y, w, h) {
                if (!isReplaying) {
                    const st = getOrCreateState(path2DStateMap, this);
                    const sp = createSubpath(['rect', x, y, w, h], [{ x, y }, { x: x + w, y: y + h }]);
                    st.subpaths.push(sp);
                    st.current = sp;
                }
                return pRect.apply(this, arguments);
            };
            Path2D.prototype.closePath = function () {
                if (!isReplaying) {
                    const st = path2DStateMap.get(this);
                    if (st && st.current) st.current.cmds.push(['closePath']);
                }
                return pClose.apply(this, arguments);
            };
        }

        proto.beginPath = function () {
            if (!isReplaying && this.canvas && isEditorOverlayCanvas(this.canvas)) {
                pathStateMap.set(this, { subpaths: [], current: null });
            }
            return origBeginPath.apply(this, arguments);
        };

        proto.moveTo = function (x, y) {
            if (!isReplaying && this.canvas && isEditorOverlayCanvas(this.canvas)) {
                const st = getOrCreateState(pathStateMap, this);
                const pt = toPoint(getTransformMatrix(this), x, y);
                const sp = createSubpath(['moveTo', x, y], [pt]);
                st.subpaths.push(sp);
                st.current = sp;
            }
            return origMoveTo.apply(this, arguments);
        };

        proto.lineTo = function (x, y) {
            if (!isReplaying && this.canvas && isEditorOverlayCanvas(this.canvas)) {
                const st = getOrCreateState(pathStateMap, this);
                const pt = toPoint(getTransformMatrix(this), x, y);
                if (!st.current) {
                    const sp = createSubpath(['moveTo', x, y], [pt]);
                    st.subpaths.push(sp);
                    st.current = sp;
                } else {
                    extendSubpath(st.current, ['lineTo', x, y], [pt]);
                }
            }
            return origLineTo.apply(this, arguments);
        };

        proto.quadraticCurveTo = function (cpx, cpy, x, y) {
            if (!isReplaying && this.canvas && isEditorOverlayCanvas(this.canvas)) {
                const st = getOrCreateState(pathStateMap, this);
                if (st.current) {
                    const m = getTransformMatrix(this);
                    extendSubpath(st.current, ['quadraticCurveTo', cpx, cpy, x, y], [toPoint(m, cpx, cpy), toPoint(m, x, y)]);
                }
            }
            return origQuadTo.apply(this, arguments);
        };

        proto.bezierCurveTo = function (cp1x, cp1y, cp2x, cp2y, x, y) {
            if (!isReplaying && this.canvas && isEditorOverlayCanvas(this.canvas)) {
                const st = getOrCreateState(pathStateMap, this);
                if (st.current) {
                    const m = getTransformMatrix(this);
                    extendSubpath(
                        st.current,
                        ['bezierCurveTo', cp1x, cp1y, cp2x, cp2y, x, y],
                        [toPoint(m, cp1x, cp1y), toPoint(m, cp2x, cp2y), toPoint(m, x, y)]
                    );
                }
            }
            return origBezierTo.apply(this, arguments);
        };

        proto.rect = function (x, y, w, h) {
            if (!isReplaying && this.canvas && isEditorOverlayCanvas(this.canvas)) {
                const st = getOrCreateState(pathStateMap, this);
                const m = getTransformMatrix(this);
                const sp = createSubpath(['rect', x, y, w, h], [toPoint(m, x, y), toPoint(m, x + w, y + h)]);
                st.subpaths.push(sp);
                st.current = sp;
            }
            return origRect.apply(this, arguments);
        };

        proto.closePath = function () {
            if (!isReplaying && this.canvas && isEditorOverlayCanvas(this.canvas)) {
                const st = pathStateMap.get(this);
                if (st && st.current) st.current.cmds.push(['closePath']);
            }
            return origClosePath.apply(this, arguments);
        };

        function filterAndReplay(ctx, paintFn, paintArgs, isPath2D) {
            const canvas = ctx.canvas;
            if (!canvas || canvas.width <= 0 || canvas.height <= 0 || !isEditorOverlayCanvas(canvas)) {
                return paintFn.apply(ctx, paintArgs);
            }

            const st = isPath2D ? path2DStateMap.get(paintArgs[0]) : pathStateMap.get(ctx);
            if (!st || st.subpaths.length === 0) return paintFn.apply(ctx, paintArgs);

            const cr = canvas.getBoundingClientRect();
            const bannerRects = getChapterBannerRects();
            const scaleX = cr.width / canvas.width;
            const scaleY = cr.height / canvas.height;
            const m = isPath2D ? getTransformMatrix(ctx) : null;

            const kept = [];
            let blockedAny = false;
            for (let i = 0; i < st.subpaths.length; i++) {
                const sp = st.subpaths[i];
                let minX = sp.minX, maxX = sp.maxX, minY = sp.minY, maxY = sp.maxY;
                if (m) {
                    const p1 = toPoint(m, minX, minY);
                    const p2 = toPoint(m, maxX, maxY);
                    minX = Math.min(p1.x, p2.x);
                    maxX = Math.max(p1.x, p2.x);
                    minY = Math.min(p1.y, p2.y);
                    maxY = Math.max(p1.y, p2.y);
                }
                const viewTop = cr.top + minY * scaleY;
                const viewBottom = cr.top + maxY * scaleY;
                const viewW = (maxX - minX) * scaleX;
                const viewH = viewBottom - viewTop;

                if (viewH >= 8 && viewW <= 90 && crossesAnyChapterBanner(viewTop, viewBottom, bannerRects)) {
                    blockedAny = true;
                } else {
                    kept.push(sp);
                }
            }

            if (!blockedAny) return paintFn.apply(ctx, paintArgs);

            isReplaying = true;
            try {
                if (isPath2D) {
                    if (kept.length > 0) {
                        const filteredPath = new Path2D();
                        for (let i = 0; i < kept.length; i++) {
                            const cmds = kept[i].cmds;
                            for (let j = 0; j < cmds.length; j++) {
                                const c = cmds[j];
                                if (c[0] === 'moveTo') filteredPath.moveTo(c[1], c[2]);
                                else if (c[0] === 'lineTo') filteredPath.lineTo(c[1], c[2]);
                                else if (c[0] === 'quadraticCurveTo') filteredPath.quadraticCurveTo(c[1], c[2], c[3], c[4]);
                                else if (c[0] === 'bezierCurveTo') filteredPath.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
                                else if (c[0] === 'rect') filteredPath.rect(c[1], c[2], c[3], c[4]);
                                else if (c[0] === 'closePath') filteredPath.closePath();
                            }
                        }
                        const newArgs = Array.from(paintArgs);
                        newArgs[0] = filteredPath;
                        return paintFn.apply(ctx, newArgs);
                    }
                } else {
                    origBeginPath.call(ctx);
                    if (kept.length > 0) {
                        for (let i = 0; i < kept.length; i++) {
                            const cmds = kept[i].cmds;
                            for (let j = 0; j < cmds.length; j++) {
                                const c = cmds[j];
                                if (c[0] === 'moveTo') origMoveTo.call(ctx, c[1], c[2]);
                                else if (c[0] === 'lineTo') origLineTo.call(ctx, c[1], c[2]);
                                else if (c[0] === 'quadraticCurveTo') origQuadTo.call(ctx, c[1], c[2], c[3], c[4]);
                                else if (c[0] === 'bezierCurveTo') origBezierTo.call(ctx, c[1], c[2], c[3], c[4], c[5], c[6]);
                                else if (c[0] === 'rect') origRect.call(ctx, c[1], c[2], c[3], c[4]);
                                else if (c[0] === 'closePath') origClosePath.call(ctx);
                            }
                        }
                        return paintFn.apply(ctx, paintArgs);
                    }
                }
            } finally {
                isReplaying = false;
            }
        }

        proto.stroke = function () {
            if (!isReplaying) {
                const isP2D = typeof Path2D !== 'undefined' && arguments[0] instanceof Path2D;
                return filterAndReplay(this, origStroke, arguments, isP2D);
            }
            return origStroke.apply(this, arguments);
        };

        proto.fill = function () {
            if (!isReplaying) {
                const isP2D = typeof Path2D !== 'undefined' && arguments[0] instanceof Path2D;
                return filterAndReplay(this, origFill, arguments, isP2D);
            }
            return origFill.apply(this, arguments);
        };

        function shouldBlockCanvasRect(ctx, x, y, w, h) {
            const canvas = ctx.canvas;
            if (!canvas || canvas.width <= 0 || canvas.height <= 0 || !isEditorOverlayCanvas(canvas)) return false;
            const m = getTransformMatrix(ctx);
            const p1 = toPoint(m, x, y);
            const p2 = toPoint(m, x + w, y + h);
            const cr = canvas.getBoundingClientRect();
            const scaleX = cr.width / canvas.width;
            const scaleY = cr.height / canvas.height;
            const viewW = Math.abs(p2.x - p1.x) * scaleX;
            const viewTop = cr.top + Math.min(p1.y, p2.y) * scaleY;
            const viewBottom = cr.top + Math.max(p1.y, p2.y) * scaleY;
            return viewW <= 60 && viewBottom - viewTop >= 8 && crossesAnyChapterBanner(viewTop, viewBottom, getChapterBannerRects());
        }

        proto.fillRect = function (x, y, w, h) {
            if (!isReplaying && shouldBlockCanvasRect(this, x, y, w, h)) return;
            return origFillRect.apply(this, arguments);
        };

        proto.strokeRect = function (x, y, w, h) {
            if (!isReplaying && shouldBlockCanvasRect(this, x, y, w, h)) return;
            return origStrokeRect.apply(this, arguments);
        };
    })();

    // =========================================================================
    // PART 3: HARDWIRED SHIFT+ENTER BLOCK SPLIT (PLAIN ENTER DISABLED IN EDITOR)
    // =========================================================================
    function removeEmptyInlineSpans(root) {
        if (!root) return;
        root.querySelectorAll('span').forEach((sp) => {
            if (!sp.classList.contains('ot-in-nt-inline-badge') && sp.children.length === 0 && !sp.textContent) {
                sp.remove();
            }
        });
    }

    function createSplitClauseBlock(sourceBlock) {
        const newBlock = document.createElement('div');
        if (sourceBlock.dataset.bookNum) newBlock.dataset.bookNum = sourceBlock.dataset.bookNum;
        if (sourceBlock.dataset.bookName) newBlock.dataset.bookName = sourceBlock.dataset.bookName;
        if (sourceBlock.dataset.chapterNum) newBlock.dataset.chapterNum = sourceBlock.dataset.chapterNum;
        if (sourceBlock.dataset.verseNum) newBlock.dataset.verseNum = sourceBlock.dataset.verseNum;
        if (sourceBlock.style.marginLeft) newBlock.style.marginLeft = sourceBlock.style.marginLeft;
        if (sourceBlock.classList.contains('has-indent')) newBlock.classList.add('has-indent');
        if (sourceBlock.classList.contains('parallel-indent')) newBlock.classList.add('parallel-indent');
        return newBlock;
    }

    function trimLeadingWhitespaceInFragment(frag) {
        const tw = document.createTreeWalker(frag, NodeFilter.SHOW_TEXT);
        let firstTxt;
        while ((firstTxt = tw.nextNode())) {
            if (firstTxt.nodeValue) {
                const cleaned = firstTxt.nodeValue.replace(/^[ \t\u00A0]+/, '');
                firstTxt.nodeValue = cleaned;
                if (cleaned.length > 0) break;
            }
        }
    }

    function syncAfterSplit(ed, focusBlock) {
        invalidateBannerCache();
        if (focusBlock) {
            try { if (typeof activeThaversClauseBlock !== 'undefined') activeThaversClauseBlock = focusBlock; } catch (e) {}
            try { if (typeof lastSelectedBlock !== 'undefined') lastSelectedBlock = focusBlock; } catch (e) {}
        }
        try { if (typeof refreshDocumentBlockAttributes === 'function') refreshDocumentBlockAttributes(); } catch (e) {}
        try { if (typeof syncOverlayControls === 'function') syncOverlayControls(); } catch (e) {}
        try { if (typeof scheduleWordCountUpdate === 'function') scheduleWordCountUpdate(); } catch (e) {}
        scheduleRemoveAutoSplitAndSuggestions();
        scheduleFixSubordinationLines();
        setTimeout(() => {
            removeRelationshipSuggestionPills();
            scheduleFixSubordinationLines();
        }, 50);
    }

	function ensureSpacerSupport() {
        if (!document.getElementById('lexflowThoughtSpacerStyles')) {
            const st = document.createElement('style');
            st.id = 'lexflowThoughtSpacerStyles';
            st.textContent = `
                #editor .lex-thought-spacer,
                [contenteditable="true"] .lex-thought-spacer {
                    display: block !important;
                    min-height: 24px !important;
                    height: 24px !important;
                    margin: 0 !important;
                    padding: 0 !important;
                    border: none !important;
                    background: transparent !important;
                }
                #editor .lex-thought-spacer::before,
                #editor .lex-thought-spacer::after,
                [contenteditable="true"] .lex-thought-spacer::before,
                [contenteditable="true"] .lex-thought-spacer::after {
                    display: none !important;
                    content: none !important;
                }
            `;
            document.head.appendChild(st);
        }

        if (window.__lexflowSpacerDeleteBound) return;
        window.__lexflowSpacerDeleteBound = true;

        function isThoughtSpacer(el) {
            return Boolean(el && el.classList && (el.classList.contains('lex-thought-spacer') || el.dataset.thoughtSpacer === 'true'));
        }

        function placeCaretInBlock(sel, targetBlock, atEnd) {
            if (!sel || !targetBlock) return;
            const r = document.createRange();
            if (isThoughtSpacer(targetBlock)) {
                r.setStart(targetBlock, 0);
                r.collapse(true);
            } else {
                const tw = document.createTreeWalker(targetBlock, NodeFilter.SHOW_TEXT);
                let firstNode = null;
                let lastNode = null;
                let n;
                while ((n = tw.nextNode())) {
                    if (n.parentElement && n.parentElement.closest('.ot-in-nt-inline-badge')) continue;
                    if (n.nodeValue && n.nodeValue.length > 0) {
                        if (!firstNode) firstNode = n;
                        lastNode = n;
                    }
                }
                if (atEnd && lastNode) {
                    r.setStart(lastNode, lastNode.nodeValue.length);
                } else if (!atEnd && firstNode) {
                    r.setStart(firstNode, 0);
                } else {
                    r.setStart(targetBlock, 0);
                }
                r.collapse(true);
            }
            sel.removeAllRanges();
            sel.addRange(r);
        }

        window.addEventListener(
            'keydown',
            (e) => {
                if (e.key !== 'Backspace' && e.key !== 'Delete') return;
                const ed = getEditor();
                if (!ed || !isInsideMainEditorText(e.target)) return;
                const sel = window.getSelection();
                if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return;

                const range = sel.getRangeAt(0);
                let block = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer;
                while (block && block.parentElement !== ed) block = block.parentElement;
                if (!block || block.parentElement !== ed || block.classList.contains('lex-chapter-banner')) return;

                // 1. Pressing Backspace or Delete inside a spacer removes just the spacer
                if (isThoughtSpacer(block)) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    engageNativeJumpLock(1000);
                    const prev = block.previousElementSibling;
                    const next = block.nextElementSibling;
                    block.remove();
                    if (e.key === 'Backspace' && prev && !prev.classList.contains('lex-chapter-banner')) {
                        placeCaretInBlock(sel, prev, true);
                    } else if (next && !next.classList.contains('lex-chapter-banner')) {
                        placeCaretInBlock(sel, next, false);
                    } else if (prev) {
                        placeCaretInBlock(sel, prev, true);
                    }
                    syncAfterSplit(ed, null);
                    ed.dispatchEvent(new Event('input', { bubbles: true }));
                    return;
                }

                // 2. Pressing Backspace at the very start of a verse right below a spacer removes the spacer (never merges verses)
                if (e.key === 'Backspace' && isThoughtSpacer(block.previousElementSibling)) {
                    const preRange = document.createRange();
                    preRange.setStart(block, 0);
                    preRange.setEnd(range.startContainer, range.startOffset);
                    if (preRange.toString().replace(/[\s\u00A0\u200B]+/g, '') === '') {
                        e.preventDefault();
                        e.stopImmediatePropagation();
                        engageNativeJumpLock(1000);
                        block.previousElementSibling.remove();
                        placeCaretInBlock(sel, block, false);
                        syncAfterSplit(ed, block);
                        ed.dispatchEvent(new Event('input', { bubbles: true }));
                        return;
                    }
                }

                // 3. Pressing Delete at the very end of a verse right above a spacer removes the spacer
                if (e.key === 'Delete' && isThoughtSpacer(block.nextElementSibling)) {
                    const postRange = document.createRange();
                    postRange.setStart(range.startContainer, range.startOffset);
                    postRange.setEnd(block, block.childNodes.length);
                    const postClone = postRange.cloneContents();
                    postClone.querySelectorAll && postClone.querySelectorAll('.ot-in-nt-inline-badge').forEach((b) => b.remove());
                    if ((postClone.textContent || '').replace(/[\s\u00A0\u200B]+/g, '') === '') {
                        e.preventDefault();
                        e.stopImmediatePropagation();
                        engageNativeJumpLock(1000);
                        block.nextElementSibling.remove();
                        placeCaretInBlock(sel, block, true);
                        syncAfterSplit(ed, block);
                        ed.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                }
            },
            true
        );
    }

    function createThoughtSpacer(sourceBlock) {
        const spacer = document.createElement('div');
        spacer.className = 'lex-thought-spacer';
        spacer.dataset.thoughtSpacer = 'true';
        if (sourceBlock && sourceBlock.dataset.bookNum) spacer.dataset.bookNum = sourceBlock.dataset.bookNum;
        if (sourceBlock && sourceBlock.dataset.bookName) spacer.dataset.bookName = sourceBlock.dataset.bookName;
        if (sourceBlock && sourceBlock.dataset.chapterNum) spacer.dataset.chapterNum = sourceBlock.dataset.chapterNum;
        if (sourceBlock && sourceBlock.dataset.verseNum) spacer.dataset.verseNum = sourceBlock.dataset.verseNum;
        spacer.innerHTML = '<br>';
        return spacer;
    }

    function splitAnyBrInsideVerseBlocks(ed) {
        ensureSpacerSupport();
        if (!ed) return false;
        let didSplit = false;
        const blocks = Array.from(ed.children);
        for (let i = 0; i < blocks.length; i++) {
            let block = blocks[i];
            if (
                !block ||
                block.tagName !== 'DIV' ||
                block.classList.contains('lex-chapter-banner') ||
                block.classList.contains('lex-thought-spacer') ||
                block.dataset.thoughtSpacer === 'true'
            ) {
                continue;
            }
            let guard = 0;
            while (guard++ < 100) {
                const br = block.querySelector('br');
                if (!br) break;

                const badges = Array.from(block.querySelectorAll('.ot-in-nt-inline-badge'));
                badges.forEach((b) => b.remove());

                const afterRange = document.createRange();
                afterRange.setStartAfter(br);
                afterRange.setEnd(block, block.childNodes.length);
                const afterFrag = afterRange.extractContents();
                br.remove();

                trimLeadingWhitespaceInFragment(afterFrag);
                removeEmptyInlineSpans(block);
                removeEmptyInlineSpans(afterFrag);

                const beforeText = (block.textContent || '').trim();
                const afterText = (afterFrag.textContent || '').trim();

                if (!afterText) {
                    badges.forEach((b) => block.appendChild(b));
                    didSplit = true;
                    continue;
                }
                if (!beforeText) {
                    block.innerHTML = '';
                    block.appendChild(afterFrag);
                    badges.forEach((b) => block.appendChild(b));
                    didSplit = true;
                    continue;
                }

                const newBlock = createSplitClauseBlock(block);
                newBlock.appendChild(afterFrag);
                badges.forEach((b) => newBlock.appendChild(b));
                block.insertAdjacentElement('afterend', newBlock);
                block = newBlock;
                didSplit = true;
            }
        }
        if (didSplit) {
            syncAfterSplit(ed, null);
        }
        return didSplit;
    }

    function performHardwiredBlockSplit(ed) {
        ensureSpacerSupport();
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return false;

        const range = sel.getRangeAt(0).cloneRange();
        if (!ed.contains(range.startContainer)) return false;

        if (!range.collapsed) {
            if (range.toString().trim() === '') {
                range.deleteContents();
            } else {
                range.collapse(true);
            }
        }

        let block = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer;
        if (block === ed) {
            const childIdx = Math.min(range.startOffset, ed.children.length - 1);
            block = ed.children[childIdx];
            if (!block) return false;
            range.setStart(block, 0);
            range.collapse(true);
        }

        while (block && block.parentElement !== ed) {
            block = block.parentElement;
        }
        if (!block || block.parentElement !== ed || block.classList.contains('lex-chapter-banner')) {
            return false;
        }

        // Pressing Shift+Enter inside a spacer adds another blank thought-spacer line
        if (block.classList.contains('lex-thought-spacer') || block.dataset.thoughtSpacer === 'true') {
            const extraSpacer = createThoughtSpacer(block);
            block.insertAdjacentElement('afterend', extraSpacer);
            const spRange = document.createRange();
            spRange.setStart(extraSpacer, 0);
            spRange.collapse(true);
            sel.removeAllRanges();
            sel.addRange(spRange);
            ed.focus({ preventScroll: true });
            syncAfterSplit(ed, null);
            ed.dispatchEvent(new Event('input', { bubbles: true }));
            return true;
        }

        // If cursor is sitting inside an OT badge, snap it right before the badge
        const inBadge =
            range.startContainer.nodeType === 3
                ? range.startContainer.parentElement && range.startContainer.parentElement.closest('.ot-in-nt-inline-badge')
                : range.startContainer.closest && range.startContainer.closest('.ot-in-nt-inline-badge');
        if (inBadge && block.contains(inBadge)) {
            range.setStartBefore(inBadge);
            range.collapse(true);
        }

        const badges = Array.from(block.querySelectorAll('.ot-in-nt-inline-badge'));
        badges.forEach((b) => b.remove());

        if (!block.contains(range.startContainer)) {
            badges.forEach((b) => block.appendChild(b));
            return false;
        }

        const tailRange = document.createRange();
        tailRange.setStart(range.startContainer, range.startOffset);
        tailRange.setEnd(block, block.childNodes.length);
        const tailFrag = tailRange.extractContents();

        trimLeadingWhitespaceInFragment(tailFrag);
        removeEmptyInlineSpans(block);
        removeEmptyInlineSpans(tailFrag);

        const beforeText = (block.textContent || '').trim();
        const afterText = (tailFrag.textContent || '').trim();

        // At the very START or END of a line -> insert a clean blank thought-spacer break!
        if (!beforeText || !afterText) {
            if (tailFrag.childNodes.length > 0) block.appendChild(tailFrag);
            badges.forEach((b) => block.appendChild(b));

            const spacer = createThoughtSpacer(block);
            const caretRange = document.createRange();

            if (!beforeText && afterText) {
                // Cursor at start of line -> insert space ABOVE and push line down
                block.insertAdjacentElement('beforebegin', spacer);
                const firstTw = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
                let firstTxt = null;
                let tn;
                while ((tn = firstTw.nextNode())) {
                    if (tn.parentElement && tn.parentElement.closest('.ot-in-nt-inline-badge')) continue;
                    if (tn.nodeValue && tn.nodeValue.length > 0) { firstTxt = tn; break; }
                }
                if (firstTxt) caretRange.setStart(firstTxt, 0);
                else caretRange.setStart(block, 0);
            } else {
                // Cursor at end of line -> insert space BELOW and move cursor into it
                block.insertAdjacentElement('afterend', spacer);
                caretRange.setStart(spacer, 0);
            }

            caretRange.collapse(true);
            sel.removeAllRanges();
            sel.addRange(caretRange);
            ed.focus({ preventScroll: true });
            syncAfterSplit(ed, !beforeText ? block : null);
            ed.dispatchEvent(new Event('input', { bubbles: true }));
            return true;
        }

        // In the middle of a line -> split into two clause blocks
        const newBlock = createSplitClauseBlock(block);
        newBlock.appendChild(tailFrag);
        badges.forEach((b) => newBlock.appendChild(b));
        block.insertAdjacentElement('afterend', newBlock);

        const caretRange = document.createRange();
        const newTw = document.createTreeWalker(newBlock, NodeFilter.SHOW_TEXT);
        let caretTextNode = null;
        let tn;
        while ((tn = newTw.nextNode())) {
            if (tn.parentElement && tn.parentElement.closest('.ot-in-nt-inline-badge')) continue;
            if (tn.nodeValue && tn.nodeValue.length > 0) {
                caretTextNode = tn;
                break;
            }
        }
        if (caretTextNode) {
            caretRange.setStart(caretTextNode, 0);
        } else {
            caretRange.setStart(newBlock, 0);
        }
        caretRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(caretRange);

        ed.focus({ preventScroll: true });
        syncAfterSplit(ed, newBlock);
        ed.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
    }

    window.lfPerformFlowBlockSplit = function (targetEd, explicitRange) {
        const ed = targetEd || getEditor();
        if (!ed) return false;
        markEditorInteraction();
        engageNativeJumpLock(1500);
        if (explicitRange) {
            try {
                if (document.activeElement !== ed) ed.focus({ preventScroll: true });
                const sel = window.getSelection();
                if (sel) {
                    sel.removeAllRanges();
                    sel.addRange(explicitRange.cloneRange());
                }
            } catch (e) {}
        }
        return performHardwiredBlockSplit(ed);
    };

    // =========================================================================
    // PART 4: CLEAN OT-IN-NT BADGES (ZERO TEXT LEAK)
    // =========================================================================
    const LEAKED_OT_REGEX =
        /(?:\s*OT (?:Quote|Allusion|Echo):\s*(?:[1-3]\s+)?[A-Za-z]+(?:\s+[A-Za-z]+){0,3}\s+\d+:\d+(?:[-–,]\s*\d+(?::\d+)?)?(?:\s*[•·]\s*(?:[1-3]\s+)?[A-Za-z]+(?:\s+[A-Za-z]+){0,3}\s+\d+:\d+(?:[-–,]\s*\d+(?::\d+)?)?)*)+/g;

    function cleanLeakedOtArtifacts(root) {
        if (!root) return;
        root.querySelectorAll('i.fa-scroll, i.fa-link, i.fa-water').forEach((icon) => {
            if (!icon.closest('.ot-in-nt-inline-badge')) icon.remove();
        });
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const toClean = [];
        let n;
        while ((n = walker.nextNode())) {
            if (n.parentElement && n.parentElement.closest('.ot-in-nt-inline-badge')) continue;
            if (/OT (?:Quote|Allusion|Echo):/.test(n.nodeValue || '')) toClean.push(n);
        }
        toClean.forEach((node) => {
            node.nodeValue = node.nodeValue.replace(LEAKED_OT_REGEX, '');
            const parent = node.parentElement;
            if (
                node.nodeValue === '' &&
                parent &&
                parent.tagName === 'SPAN' &&
                !parent.textContent.trim() &&
                parent.children.length === 0
            ) {
                parent.remove();
            }
        });
    }

    function ensureFixStyles() {
        let st = document.getElementById('lexflowHardFixStyles');
        if (!st) {
            st = document.createElement('style');
            st.id = 'lexflowHardFixStyles';
            document.head.appendChild(st);
        }
        st.textContent = `
            main, #editor, [contenteditable="true"] { overflow-anchor: none !important; }
            .ot-in-nt-inline-badge { user-select: none; -webkit-user-select: none; }
            .ot-in-nt-inline-badge::after { content: attr(data-badge-label); }
            [data-lexflow-suggestion-hidden="1"],
            main [class*="conjunction-suggest" i],
            main [class*="rel-suggest" i],
            main [class*="suggested-rel" i],
            main [class*="suggestion-pill" i],
            #editor [class*="suggest" i],
            #editor [class*="conjunction-hint" i] {
                display: none !important;
                visibility: hidden !important;
                pointer-events: none !important;
            }
            .lexflow-hide-suggest-before::before { display: none !important; content: none !important; }
            .lexflow-hide-suggest-after::after { display: none !important; content: none !important; }
            body.lexflow-editing-active .passage-nav-pulse {
                animation: none !important;
                background-color: transparent !important;
                box-shadow: none !important;
            }
            #editor .has-indent::before,
            [contenteditable="true"] .has-indent::before {
                opacity: ${SUBORDINATION_LINE_OPACITY} !important;
            }
            #editor .lexflow-hide-cross-banner-before::before,
            [contenteditable="true"] .lexflow-hide-cross-banner-before::before {
                display: none !important;
                opacity: 0 !important;
            }
            #editor .lexflow-hide-cross-banner-after::after,
            [contenteditable="true"] .lexflow-hide-cross-banner-after::after {
                display: none !important;
                opacity: 0 !important;
            }
        `;
    }

    try {
        if (typeof decorateEditorWithOtInNtBadges === 'function') {
            const _cleanDecorate = function () {
                const ed = getEditor();
                if (!ed) return;
                if (typeof ensureOtInNtModalAndStylesExist === 'function') ensureOtInNtModalAndStylesExist();
                ensureFixStyles();

                ed.querySelectorAll('.ot-in-nt-inline-badge').forEach((b) => b.remove());
                cleanLeakedOtArtifacts(ed);
                removeRelationshipSuggestionPills();

                const badgesOn =
                    typeof isOtInNtBadgesVisible !== 'undefined'
                        ? isOtInNtBadgesVisible
                        : localStorage.getItem('lexflow_ot_in_nt_badges') !== 'false';
                if (!badgesOn || typeof otInNtMasterDatabase === 'undefined') return;

                Object.keys(otInNtMasterDatabase).forEach((vKey) => {
                    const [bNum, cNum, vNum] = vKey.split('_');
                    const quotes = otInNtMasterDatabase[vKey];
                    if (!quotes || quotes.length === 0) return;

                    const matchingBlocks = Array.from(
                        ed.querySelectorAll(
                            `div[data-book-num="${bNum}"][data-chapter-num="${cNum}"][data-verse-num="${vNum}"]:not(.lex-chapter-banner)`
                        )
                    );
                    if (matchingBlocks.length === 0) return;

                    const targetBlock = matchingBlocks[matchingBlocks.length - 1];
                    const refSummary = quotes.map((q) => q.otRef).join(' • ');
                    const primaryTier =
                        quotes[0].tier ||
                        (quotes[0].type && quotes[0].type.toLowerCase().includes('quote') ? 'quote' : 'allusion');

                    let tierClass = 'tier-quote', iconClass = 'fa-scroll', tierLabel = 'OT Quote';
                    if (primaryTier === 'allusion') {
                        tierClass = 'tier-allusion'; iconClass = 'fa-link'; tierLabel = 'OT Allusion';
                    } else if (primaryTier === 'echo') {
                        tierClass = 'tier-echo'; iconClass = 'fa-water'; tierLabel = 'OT Echo';
                    }

                    const badge = document.createElement('span');
                    badge.className = `ot-in-nt-inline-badge ${tierClass}`;
                    badge.contentEditable = 'false';
                    badge.dataset.otNtKey = vKey;
                    badge.setAttribute('data-badge-label', `${tierLabel}: ${refSummary}`);
                    badge.title = `${quotes[0].type}: ${refSummary} — Click to compare NT Greek, OT Hebrew (WLC), and English side-by-side!`;
                    badge.innerHTML = `<i class="fa-solid ${iconClass} text-[10px]" aria-hidden="true"></i>`;
                    badge.onclick = (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (typeof openOtInNtModalForVerseKey === 'function') openOtInNtModalForVerseKey(vKey);
                    };
                    targetBlock.appendChild(badge);
                });
            };
            decorateEditorWithOtInNtBadges = _cleanDecorate;
            window.decorateEditorWithOtInNtBadges = _cleanDecorate;
        }
    } catch (e) {}

    try {
        if (typeof toggleOtInNtBadgesVisibility === 'function') {
            const _origToggleOt = toggleOtInNtBadgesVisibility;
            const _wrappedToggle = function (...args) {
                const res = _origToggleOt.apply(this, args);
                if (typeof decorateEditorWithOtInNtBadges === 'function') decorateEditorWithOtInNtBadges();
                return res;
            };
            toggleOtInNtBadgesVisibility = _wrappedToggle;
            window.toggleOtInNtBadgesVisibility = _wrappedToggle;
        }
    } catch (e) {}

    try {
        if (typeof captureModifiedChaptersFromDOM === 'function') {
            const _origCapture = captureModifiedChaptersFromDOM;
            const _wrappedCapture = function (...args) {
                const ed = getEditor();
                const removed = [];
                if (ed) {
                    ed.querySelectorAll('.ot-in-nt-inline-badge').forEach((b) => {
                        removed.push({ parent: b.parentNode, next: b.nextSibling, node: b });
                        b.remove();
                    });
                    cleanLeakedOtArtifacts(ed);
                    removeRelationshipSuggestionPills();
                }
                try {
                    return _origCapture.apply(this, args);
                } finally {
                    removed.forEach(({ parent, next, node }) => {
                        if (parent && parent.isConnected) parent.insertBefore(node, next);
                    });
                }
            };
            captureModifiedChaptersFromDOM = _wrappedCapture;
            window.captureModifiedChaptersFromDOM = _wrappedCapture;
        }
    } catch (e) {}

    // =========================================================================
    // PART 5: HARD ENGINE-LEVEL SCROLL LOCK + VIEW-TOGGLE ANCHOR PINNING
    // =========================================================================
    const nativeScrollTopDesc =
        Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop') ||
        Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollTop');
    const nativeElScrollTo = Element.prototype.scrollTo;
    const nativeElScroll = Element.prototype.scroll;
    const nativeElScrollBy = Element.prototype.scrollBy;
    const nativeScrollIntoView = Element.prototype.scrollIntoView;
    const nativeWinScrollTo = window.scrollTo.bind(window);
    const nativeWinScroll = window.scroll.bind(window);
    const nativeWinScrollBy = window.scrollBy.bind(window);
    const nativeFocus = HTMLElement.prototype.focus;

    let hasUserInteractedWithEditor = false;
    let explicitNavAllowedUntil = 0;
    let parallelSyncAllowedUntil = 0;
    let nativeJumpLockUntil = 0;
    let pinnedAnchorUntil = 0;
    let pinnedAnchor = null;
    let pinnedAnchorRaf = 0;
    let isInternalRestore = false;
    const protectedScrollers = new Set();
    const lockedScrollPositions = new Map();
    let lockedWinY = null;

    const VIEW_TOGGLE_RE =
        /text[\s_-]*flow|lines|indent|subord|label|parallel|side[\s_-]*by[\s_-]*side|ot[\s_-]*in[\s_-]*nt|badge|clause[\s_-]*note|diagram|thought[\s_-]*flow|compact|spacing|font[\s_-]*size|dark[\s_-]*mode|theme|overlay|focus[\s_-]*mode|verse[\s_-]*num|toggle/i;
    const EXPLICIT_NAV_TEXT_RE = /^(?:go|load\s*text|search|open|jump|reset\s*document)$/i;

    function isJsScrollBlocked() {
        const now = Date.now();
        if (now < pinnedAnchorUntil) return true;
        if (!hasUserInteractedWithEditor) return false;
        if (now < explicitNavAllowedUntil) return false;
        if (now < parallelSyncAllowedUntil) return false;
        return true;
    }

    function releasePinnedAnchor() {
        pinnedAnchorUntil = 0;
        pinnedAnchor = null;
        if (pinnedAnchorRaf) {
            cancelAnimationFrame(pinnedAnchorRaf);
            pinnedAnchorRaf = 0;
        }
    }

    function allowExplicitNavigation(durationMs = 4500) {
        releasePinnedAnchor();
        nativeJumpLockUntil = 0;
        explicitNavAllowedUntil = Date.now() + durationMs;
        if (document.body) document.body.classList.remove('lexflow-editing-active');
    }
    window.lfAllowExplicitNavigation = allowExplicitNavigation;

    function markEditorInteraction() {
        hasUserInteractedWithEditor = true;
        explicitNavAllowedUntil = 0;
        if (document.body) document.body.classList.add('lexflow-editing-active');
        protectAllEditorScrollers();
    }

    function releaseNativeJumpLock() {
        nativeJumpLockUntil = 0;
        releasePinnedAnchor();
    }

    function getNativeScrollTop(el) {
        return nativeScrollTopDesc && nativeScrollTopDesc.get ? nativeScrollTopDesc.get.call(el) : el.scrollTop;
    }

    function setNativeScrollTop(el, val) {
        isInternalRestore = true;
        try {
            if (nativeScrollTopDesc && nativeScrollTopDesc.set) {
                nativeScrollTopDesc.set.call(el, val);
            } else {
                el.scrollTop = val;
            }
        } finally {
            isInternalRestore = false;
        }
    }

    function getEditorScroller() {
        const mainEl = getMainScroller();
        const ed = getEditor();
        if (mainEl && mainEl.scrollHeight > mainEl.clientHeight + 2) return mainEl;
        let node = ed ? ed.parentElement : null;
        while (node && node !== document.documentElement) {
            const cs = window.getComputedStyle(node);
            if (/(auto|scroll|overlay)/.test(cs.overflowY || '') && node.scrollHeight > node.clientHeight + 2) {
                return node;
            }
            node = node.parentElement;
        }
        return mainEl || document.scrollingElement;
    }

    function captureTopVisibleAnchor() {
        const ed = getEditor();
        const scroller = getEditorScroller();
        if (!ed || !scroller || !ed.children.length) return null;

        const scrollerRect =
            scroller === document.scrollingElement
                ? { top: 0, bottom: window.innerHeight }
                : scroller.getBoundingClientRect();
        const edRect = ed.getBoundingClientRect();
        if (edRect.width === 0 || edRect.height === 0) return null;

        const tfBar = getThoughtFlowToolbar();
        let startY = scrollerRect.top + 14;
        if (tfBar) {
            const tfr = tfBar.getBoundingClientRect();
            if (tfr.height > 0 && tfr.bottom > startY && tfr.bottom < window.innerHeight * 0.6) {
                startY = tfr.bottom + 8;
            }
        }

        let foundBlock = null;

        if (typeof document.elementsFromPoint === 'function') {
            const sampleXs = [
                edRect.left + edRect.width * 0.5,
                edRect.left + Math.min(220, edRect.width * 0.35),
                edRect.left + Math.min(80, edRect.width * 0.15)
            ];
            outer: for (let y = startY; y < Math.min(scrollerRect.bottom - 10, startY + 260); y += 18) {
                for (let xi = 0; xi < sampleXs.length; xi++) {
                    const x = sampleXs[xi];
                    if (x <= 0 || x >= window.innerWidth) continue;
                    const stack = document.elementsFromPoint(x, y);
                    for (let si = 0; si < stack.length; si++) {
                        let node = stack[si];
                        if (!ed.contains(node) || node === ed) continue;
                        while (node && node.parentElement !== ed) node = node.parentElement;
                        if (
                            node &&
                            node.parentElement === ed &&
                            node.tagName === 'DIV' &&
                            (node.classList.contains('lex-chapter-banner') || node.hasAttribute('data-verse-num'))
                        ) {
                            const r = node.getBoundingClientRect();
                            if (r.height > 0 && r.bottom > scrollerRect.top + 4) {
                                foundBlock = node;
                                break outer;
                            }
                        }
                    }
                }
            }
        }

        if (!foundBlock) {
            const children = ed.children;
            let lo = 0;
            let hi = children.length - 1;
            while (lo < hi) {
                const mid = (lo + hi) >> 1;
                const r = children[mid].getBoundingClientRect();
                if (r.height === 0 && r.width === 0) {
                    lo = mid + 1;
                    continue;
                }
                if (r.bottom < startY) lo = mid + 1;
                else hi = mid;
            }
            for (let i = Math.max(0, lo - 2); i < Math.min(children.length, lo + 8); i++) {
                const ch = children[i];
                if (ch.tagName !== 'DIV') continue;
                if (!ch.classList.contains('lex-chapter-banner') && !ch.hasAttribute('data-verse-num')) continue;
                const r = ch.getBoundingClientRect();
                if (r.height > 0 && r.bottom >= startY - 12) {
                    foundBlock = ch;
                    break;
                }
            }
        }

        if (!foundBlock) return null;

        const isBanner = foundBlock.classList.contains('lex-chapter-banner');
        const bookNum = foundBlock.dataset.bookNum || '';
        const chapterNum = foundBlock.dataset.chapterNum || '';
        const verseNum = foundBlock.dataset.verseNum || '';

        let verseSubIndex = 0;
        if (!isBanner && bookNum && chapterNum && verseNum) {
            let prev = foundBlock.previousElementSibling;
            while (
                prev &&
                !prev.classList.contains('lex-chapter-banner') &&
                prev.dataset.bookNum === bookNum &&
                prev.dataset.chapterNum === chapterNum &&
                prev.dataset.verseNum === verseNum
            ) {
                verseSubIndex++;
                prev = prev.previousElementSibling;
            }
        }

        return {
            el: foundBlock,
            scroller,
            isBanner,
            bookNum,
            chapterNum,
            verseNum,
            verseSubIndex,
            offsetFromScrollerTop: foundBlock.getBoundingClientRect().top - scrollerRect.top
        };
    }

    function resolveAnchorElement(ed, anchor) {
        if (!ed || !anchor) return null;
        if (anchor.el && anchor.el.isConnected && ed.contains(anchor.el)) {
            const r = anchor.el.getBoundingClientRect();
            if (r.height > 0 || r.width > 0) return anchor.el;
        }
        if (anchor.isBanner && anchor.bookNum && anchor.chapterNum) {
            const banner = ed.querySelector(
                `.lex-chapter-banner[data-book-num="${anchor.bookNum}"][data-chapter-num="${anchor.chapterNum}"]`
            );
            if (banner) { anchor.el = banner; return banner; }
        }
        if (anchor.bookNum && anchor.chapterNum && anchor.verseNum) {
            const matches = ed.querySelectorAll(
                `div[data-book-num="${anchor.bookNum}"][data-chapter-num="${anchor.chapterNum}"][data-verse-num="${anchor.verseNum}"]:not(.lex-chapter-banner)`
            );
            if (matches.length > 0) {
                const picked = matches[Math.min(anchor.verseSubIndex, matches.length - 1)];
                anchor.el = picked;
                return picked;
            }
        }
        if (anchor.bookNum && anchor.chapterNum) {
            const fallback =
                ed.querySelector(`.lex-chapter-banner[data-book-num="${anchor.bookNum}"][data-chapter-num="${anchor.chapterNum}"]`) ||
                ed.querySelector(`div[data-book-num="${anchor.bookNum}"][data-chapter-num="${anchor.chapterNum}"]`);
            if (fallback) { anchor.el = fallback; return fallback; }
        }
        return null;
    }

    function restorePinnedAnchor() {
        if (!pinnedAnchor || Date.now() > pinnedAnchorUntil) return;
        const ed = getEditor();
        const scroller =
            pinnedAnchor.scroller && pinnedAnchor.scroller.isConnected ? pinnedAnchor.scroller : getEditorScroller();
        if (!ed || !scroller) return;

        const target = resolveAnchorElement(ed, pinnedAnchor);
        if (!target) return;

        const scrollerRect =
            scroller === document.scrollingElement ? { top: 0 } : scroller.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        if (targetRect.height === 0 && targetRect.width === 0) return;

        const desiredTop = scrollerRect.top + pinnedAnchor.offsetFromScrollerTop;
        const delta = targetRect.top - desiredTop;
        if (Math.abs(delta) > 1.5) {
            const curTop = getNativeScrollTop(scroller);
            setNativeScrollTop(scroller, Math.max(0, curTop + delta));
        }
    }

    function engageAnchorPin(durationMs = 1500) {
        protectAllEditorScrollers();
        if (!pinnedAnchor || Date.now() > pinnedAnchorUntil) {
            const captured = captureTopVisibleAnchor();
            if (!captured) return;
            pinnedAnchor = captured;
        }
        explicitNavAllowedUntil = 0;
        nativeJumpLockUntil = 0;
        pinnedAnchorUntil = Date.now() + durationMs;

        const rafUntil = Date.now() + Math.min(durationMs, 420);
        const pump = () => {
            pinnedAnchorRaf = 0;
            if (!pinnedAnchor || Date.now() > pinnedAnchorUntil) return;
            restorePinnedAnchor();
            if (Date.now() < rafUntil) {
                pinnedAnchorRaf = requestAnimationFrame(pump);
            }
        };
        if (pinnedAnchorRaf) cancelAnimationFrame(pinnedAnchorRaf);
        pinnedAnchorRaf = requestAnimationFrame(pump);

        [0, 30, 80, 160, 280, 480, 750, 1050, 1350].forEach((ms) => {
            if (ms <= durationMs) setTimeout(restorePinnedAnchor, ms);
        });
    }

    function isViewLayoutToggle(target) {
        if (!target || target.nodeType !== 1) return false;
        if (target.closest('#lfFlowOpenBtn, #lfFlowModalOverlay')) return false;
        const ed = getEditor();
        if (ed && ed.contains(target)) return false;

        const tfBar = getThoughtFlowToolbar();
        const control = target.closest(
            'button, label, input, [role="switch"], [role="button"], [role="menuitem"], [onclick], li, .cursor-pointer'
        );
        const txt = ((control ? control.textContent : target.textContent) || '').trim();
        if (EXPLICIT_NAV_TEXT_RE.test(txt)) return false;

        if (tfBar && tfBar.contains(target)) {
            if (target.closest('select, input[type="text"], input[type="search"]')) return false;
            return true;
        }

        if (!control) return false;
        if (control.tagName === 'SELECT' || (control.tagName === 'INPUT' && !['checkbox', 'radio'].includes(control.type))) {
            return false;
        }

        const meta = [
            control.id || '',
            typeof control.className === 'string' ? control.className : '',
            control.getAttribute('title') || '',
            control.getAttribute('aria-label') || '',
            control.getAttribute('onclick') || '',
            control.getAttribute('onchange') || '',
            control.getAttribute('for') || '',
            txt.length <= 120 ? txt : ''
        ].join(' ');

        return VIEW_TOGGLE_RE.test(meta);
    }

    function protectScroller(el) {
        if (!el || protectedScrollers.has(el)) return;
        protectedScrollers.add(el);

        if (nativeScrollTopDesc && nativeScrollTopDesc.configurable) {
            try {
                Object.defineProperty(el, 'scrollTop', {
                    configurable: true,
                    get() { return nativeScrollTopDesc.get.call(this); },
                    set(val) {
                        if (!isInternalRestore && isJsScrollBlocked()) return;
                        nativeScrollTopDesc.set.call(this, val);
                    }
                });
            } catch (e) {}
        }

        el.addEventListener(
            'scroll',
            () => {
                invalidateBannerCache();
                if (!isInternalRestore && pinnedAnchor && Date.now() < pinnedAnchorUntil) {
                    restorePinnedAnchor();
                    return;
                }
                scheduleRemoveAutoSplitAndSuggestions();
                scheduleFixSubordinationLines();
                if (isInternalRestore || Date.now() > nativeJumpLockUntil) return;
                const lock = lockedScrollPositions.get(el);
                if (!lock) return;
                const cur = getNativeScrollTop(el);
                if (cur < lock.min || cur > lock.max) {
                    setNativeScrollTop(el, lock.base);
                }
            },
            { passive: true }
        );
    }

    function protectAllEditorScrollers() {
        const mainEl = getMainScroller();
        if (mainEl) protectScroller(mainEl);
        if (document.scrollingElement) protectScroller(document.scrollingElement);

        const ed = getEditor();
        let node = ed ? ed.parentElement : null;
        while (node && node !== document.documentElement) {
            const cs = window.getComputedStyle(node);
            if (/(auto|scroll|overlay)/.test(cs.overflowY || '') || node.scrollHeight > node.clientHeight + 2) {
                protectScroller(node);
            }
            node = node.parentElement;
        }
    }

    function enforceNativeJumpLock() {
        if (Date.now() > nativeJumpLockUntil) return;
        lockedScrollPositions.forEach((lock, el) => {
            if (!el || !el.isConnected) return;
            const cur = getNativeScrollTop(el);
            if (cur < lock.min || cur > lock.max) {
                setNativeScrollTop(el, lock.base);
            }
        });
        if (lockedWinY !== null && Math.abs(window.scrollY - lockedWinY) > 5) {
            isInternalRestore = true;
            try { nativeWinScrollTo(window.scrollX, lockedWinY); } finally { isInternalRestore = false; }
        }
    }

    function engageNativeJumpLock(durationMs = 1500) {
        protectAllEditorScrollers();
        lockedScrollPositions.clear();
        lockedWinY = window.scrollY;

        let caretNearBottom = false;
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
            const rect = sel.getRangeAt(0).getBoundingClientRect();
            if (rect && rect.bottom > window.innerHeight - 100) caretNearBottom = true;
        }

        protectedScrollers.forEach((el) => {
            const base = getNativeScrollTop(el);
            lockedScrollPositions.set(el, {
                base,
                min: Math.max(0, base - 2),
                max: base + (caretNearBottom ? 90 : 28)
            });
        });

        nativeJumpLockUntil = Date.now() + durationMs;
        requestAnimationFrame(enforceNativeJumpLock);
        [0, 16, 50, 120, 260, 500, 900].forEach((ms) => setTimeout(enforceNativeJumpLock, ms));
    }

    const wrapElScroll = (origFn) =>
        function (...args) {
            if (!isInternalRestore && isJsScrollBlocked() && protectedScrollers.has(this)) return;
            return origFn.apply(this, args);
        };
    if (nativeElScrollTo) Element.prototype.scrollTo = wrapElScroll(nativeElScrollTo);
    if (nativeElScroll) Element.prototype.scroll = wrapElScroll(nativeElScroll);
    if (nativeElScrollBy) Element.prototype.scrollBy = wrapElScroll(nativeElScrollBy);

    Element.prototype.scrollIntoView = function (...args) {
        const ed = getEditor();
        if (isJsScrollBlocked() && ed && (this === ed || ed.contains(this))) return;
        return nativeScrollIntoView.apply(this, args);
    };

    window.scrollTo = function (...args) {
        if (!isInternalRestore && isJsScrollBlocked()) return;
        return nativeWinScrollTo(...args);
    };
    window.scroll = function (...args) {
        if (!isInternalRestore && isJsScrollBlocked()) return;
        return nativeWinScroll(...args);
    };
    window.scrollBy = function (...args) {
        if (!isInternalRestore && isJsScrollBlocked()) return;
        return nativeWinScrollBy(...args);
    };

    HTMLElement.prototype.focus = function (options) {
        const ed = getEditor();
        if (isJsScrollBlocked() && ed && (this === ed || ed.contains(this))) {
            const opts =
                options && typeof options === 'object'
                    ? Object.assign({}, options, { preventScroll: true })
                    : { preventScroll: true };
            return nativeFocus.call(this, opts);
        }
        return nativeFocus.apply(this, arguments);
    };

    try {
        if (typeof scrollToPassageInDocument === 'function') {
            const _origScrollToPassage = scrollToPassageInDocument;
            const _guarded = function (...args) {
                if (isJsScrollBlocked()) return false;
                return _origScrollToPassage.apply(this, args);
            };
            scrollToPassageInDocument = _guarded;
            window.scrollToPassageInDocument = _guarded;
        }
    } catch (e) {}

    // =========================================================================
    // PART 6: SUBORDINATION LINES (CROSS-CHAPTER FILTER & 40% OPACITY)
    // =========================================================================
    let isFixingLines = false;
    let fixLinesRaf = 0;

    function filterSvgMultiPathD(pathEl, bannerRects) {
        const rawD = pathEl.dataset.lexflowOrigD || pathEl.getAttribute('d') || '';
        if (!rawD) return false;
        const parts = rawD.trim().split(/(?=[Mm])/).filter((s) => s.trim().length > 0);
        if (parts.length <= 1) return false;

        let ctm;
        try { ctm = pathEl.getScreenCTM(); } catch (e) { return false; }
        if (!ctm) return false;

        if (!pathEl.dataset.lexflowOrigD) pathEl.dataset.lexflowOrigD = rawD;

        let curX = 0, curY = 0;
        const kept = [];
        let changed = false;

        for (let i = 0; i < parts.length; i++) {
            const sub = parts[i].trim();
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            const recordPt = (x, y) => {
                const vx = ctm.a * x + ctm.c * y + ctm.e;
                const vy = ctm.b * x + ctm.d * y + ctm.f;
                if (vx < minX) minX = vx;
                if (vx > maxX) maxX = vx;
                if (vy < minY) minY = vy;
                if (vy > maxY) maxY = vy;
            };

            const cmdRegex = /([MmLlHhVvQqCcSsTtZz])([^MmLlHhVvQqCcSsTtZz]*)/g;
            let m;
            while ((m = cmdRegex.exec(sub)) !== null) {
                const cmd = m[1];
                const nums = (m[2].match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
                let idx = 0;
                if (cmd === 'M' || cmd === 'L' || cmd === 'T') {
                    while (idx + 1 < nums.length) { curX = nums[idx++]; curY = nums[idx++]; recordPt(curX, curY); }
                } else if (cmd === 'm' || cmd === 'l' || cmd === 't') {
                    while (idx + 1 < nums.length) { curX += nums[idx++]; curY += nums[idx++]; recordPt(curX, curY); }
                } else if (cmd === 'H') {
                    while (idx < nums.length) { curX = nums[idx++]; recordPt(curX, curY); }
                } else if (cmd === 'h') {
                    while (idx < nums.length) { curX += nums[idx++]; recordPt(curX, curY); }
                } else if (cmd === 'V') {
                    while (idx < nums.length) { curY = nums[idx++]; recordPt(curX, curY); }
                } else if (cmd === 'v') {
                    while (idx < nums.length) { curY += nums[idx++]; recordPt(curX, curY); }
                } else if (cmd === 'Q' || cmd === 'S') {
                    while (idx + 3 < nums.length) {
                        recordPt(nums[idx], nums[idx + 1]);
                        curX = nums[idx + 2]; curY = nums[idx + 3];
                        recordPt(curX, curY);
                        idx += 4;
                    }
                } else if (cmd === 'q' || cmd === 's') {
                    while (idx + 3 < nums.length) {
                        recordPt(curX + nums[idx], curY + nums[idx + 1]);
                        curX += nums[idx + 2]; curY += nums[idx + 3];
                        recordPt(curX, curY);
                        idx += 4;
                    }
                } else if (cmd === 'C') {
                    while (idx + 5 < nums.length) {
                        recordPt(nums[idx], nums[idx + 1]);
                        recordPt(nums[idx + 2], nums[idx + 3]);
                        curX = nums[idx + 4]; curY = nums[idx + 5];
                        recordPt(curX, curY);
                        idx += 6;
                    }
                } else if (cmd === 'c') {
                    while (idx + 5 < nums.length) {
                        recordPt(curX + nums[idx], curY + nums[idx + 1]);
                        recordPt(curX + nums[idx + 2], curY + nums[idx + 3]);
                        curX += nums[idx + 4]; curY += nums[idx + 5];
                        recordPt(curX, curY);
                        idx += 6;
                    }
                }
            }

            const w = maxX - minX;
            const h = maxY - minY;
            if (h >= 8 && w <= 90 && crossesAnyChapterBanner(minY, maxY, bannerRects)) {
                changed = true;
            } else {
                kept.push(sub);
            }
        }

        const nextD = kept.join(' ');
        if (pathEl.getAttribute('d') !== nextD) {
            pathEl.setAttribute('d', nextD);
        }
        return changed || kept.length < parts.length;
    }

    function getTranslateYFromMatrix(transformStr) {
        if (!transformStr || transformStr === 'none') return 0;
        const m2 = transformStr.match(/matrix\(([^)]+)\)/);
        if (m2) {
            const vals = m2[1].split(',').map(Number);
            return vals.length >= 6 && !Number.isNaN(vals[5]) ? vals[5] : 0;
        }
        const m3 = transformStr.match(/matrix3d\(([^)]+)\)/);
        if (m3) {
            const vals = m3[1].split(',').map(Number);
            return vals.length >= 14 && !Number.isNaN(vals[13]) ? vals[13] : 0;
        }
        return 0;
    }

    function checkPseudoLineCrossesBanner(blk, pseudo, hideClass, bannerRects) {
        const pcs = window.getComputedStyle(blk, pseudo);
        if (!pcs || !pcs.content || pcs.content === 'none' || pcs.display === 'none') {
            blk.classList.remove(hideClass);
            return;
        }
        const pw = parseFloat(pcs.width);
        const ph = parseFloat(pcs.height);
        const bLeft = parseFloat(pcs.borderLeftWidth) || 0;
        const bRight = parseFloat(pcs.borderRightWidth) || 0;
        const isLineLike = (!Number.isNaN(pw) && pw <= 24) || bLeft > 0 || bRight > 0;
        if (!isLineLike || Number.isNaN(ph) || ph < 12) return;

        const br = blk.getBoundingClientRect();
        const pTop = parseFloat(pcs.top);
        const pBot = parseFloat(pcs.bottom);
        const mTop = parseFloat(pcs.marginTop) || 0;
        const ty = getTranslateYFromMatrix(pcs.transform);

        let lineTop, lineBottom;
        if (!Number.isNaN(pTop)) {
            lineTop = br.top + pTop + mTop + ty;
            lineBottom = lineTop + ph;
        } else if (!Number.isNaN(pBot)) {
            lineBottom = br.bottom - pBot + ty;
            lineTop = lineBottom - ph;
        } else {
            return;
        }

        if (crossesAnyChapterBanner(lineTop, lineBottom, bannerRects)) {
            blk.classList.add(hideClass);
        } else {
            blk.classList.remove(hideClass);
        }
    }

    function hideLineElement(el) {
        el.style.setProperty('visibility', 'hidden', 'important');
        el.style.setProperty('opacity', '0', 'important');
        el.dataset.lexflowCrossBannerHidden = '1';
    }

    function showLineElement(el) {
        if (el.dataset.lexflowCrossBannerHidden === '1') {
            el.style.removeProperty('visibility');
            delete el.dataset.lexflowCrossBannerHidden;
        }
        el.style.setProperty('opacity', String(SUBORDINATION_LINE_OPACITY), 'important');
    }

    function fixSubordinationLines() {
        const ed = getEditor();
        if (!ed || isFixingLines) return;
        isFixingLines = true;
        try {
            const edRect = ed.getBoundingClientRect();
            if (edRect.width === 0 || edRect.height === 0) return;

            const bannerRects = getChapterBannerRects(true);
            const tfBar = getThoughtFlowToolbar();

            document.querySelectorAll('canvas').forEach((cv) => {
                if (isEditorOverlayCanvas(cv)) {
                    cv.style.setProperty('opacity', String(SUBORDINATION_LINE_OPACITY), 'important');
                }
            });

            const indentedBlocks = ed.querySelectorAll('.has-indent');
            for (let i = 0; i < indentedBlocks.length; i++) {
                const blk = indentedBlocks[i];
                const br = blk.getBoundingClientRect();
                if (br.bottom < -300 || br.top > window.innerHeight + 300) continue;

                const cs = window.getComputedStyle(blk);
                if (parseFloat(cs.borderLeftWidth) > 0 && cs.borderLeftStyle !== 'none') {
                    if (!blk.dataset.lexflowBaseBorderRgb) {
                        const m = (cs.borderLeftColor || '').match(
                            /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i
                        );
                        if (m) {
                            const baseA = m[4] !== undefined ? parseFloat(m[4]) : 1;
                            blk.dataset.lexflowBaseBorderRgb = `${m[1]},${m[2]},${m[3]},${baseA}`;
                        }
                    }
                    if (blk.dataset.lexflowBaseBorderRgb) {
                        const parts = blk.dataset.lexflowBaseBorderRgb.split(',').map(Number);
                        const alpha = Math.max(0.05, Math.min(1, parts[3] * SUBORDINATION_LINE_OPACITY));
                        blk.style.setProperty(
                            'border-left-color',
                            `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha.toFixed(3)})`,
                            'important'
                        );
                    }
                }
                checkPseudoLineCrossesBanner(blk, '::before', 'lexflow-hide-cross-banner-before', bannerRects);
                checkPseudoLineCrossesBanner(blk, '::after', 'lexflow-hide-cross-banner-after', bannerRects);
            }

            document.querySelectorAll('svg').forEach((svg) => {
                if (svg.closest('header, nav, button, [role="dialog"], .modal, #lfFlowModalOverlay, #visualAnalyticsMainCanvas')) return;
                if (tfBar && tfBar.contains(svg)) return;
                const shapes = svg.querySelectorAll('line, path, polyline, rect');
                if (shapes.length === 0) return;

                let hasEditorLine = false;
                shapes.forEach((shape) => {
                    const r = shape.getBoundingClientRect();
                    if (r.height < 10) return;
                    if (r.bottom < edRect.top - 50 || r.top > edRect.bottom + 50) return;
                    if (r.right < edRect.left - 50 || r.left > edRect.right - 40) return;

                    if (shape.tagName.toLowerCase() === 'path' && (shape.dataset.lexflowOrigD || shape.getAttribute('d') || '').split(/[Mm]/).length > 2) {
                        hasEditorLine = true;
                        shape.style.setProperty('opacity', String(SUBORDINATION_LINE_OPACITY), 'important');
                        filterSvgMultiPathD(shape, bannerRects);
                        return;
                    }

                    if (r.width > 90) return;
                    hasEditorLine = true;
                    if (crossesAnyChapterBanner(r.top, r.bottom, bannerRects)) {
                        hideLineElement(shape);
                    } else {
                        showLineElement(shape);
                    }
                });

                if (hasEditorLine) svg.dataset.lexflowLineOverlay = '1';
            });

            const seen = new Set();
            const checkHtmlLineEl = (el) => {
                if (!el || seen.has(el)) return;
                seen.add(el);
                if (el === ed || el.contains(ed) || el.classList.contains('lex-chapter-banner') || isDirectVerseBlock(el, ed)) {
                    return;
                }
                if (el.closest('header, nav, button, [role="dialog"], .modal, #lfFlowModalOverlay, .ot-in-nt-inline-badge')) return;
                if (tfBar && tfBar.contains(el)) return;

                const idCls = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''}`;
                if (/resizer|splitter|scrollbar|caret/i.test(idCls)) return;

                const cs = window.getComputedStyle(el);
                if (cs.position !== 'absolute' && cs.position !== 'fixed') return;
                if (/resize/.test(cs.cursor || '')) return;

                const r = el.getBoundingClientRect();
                if (r.height < 12 || r.width <= 0 || r.width > 60) return;
                if (r.left < edRect.left - 45 || r.right > edRect.right - 50) return;
                if (r.bottom < edRect.top - 50 || r.top > edRect.bottom + 50) return;

                const hasBg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
                const hasVertBorder = parseFloat(cs.borderLeftWidth) > 0 || parseFloat(cs.borderRightWidth) > 0;
                const isThinBar = r.width <= 12 && (hasBg || hasVertBorder);
                const isBracket = r.width <= 60 && !hasBg && hasVertBorder;
                if (!isThinBar && !isBracket) return;

                if (crossesAnyChapterBanner(r.top, r.bottom, bannerRects)) {
                    hideLineElement(el);
                } else {
                    showLineElement(el);
                }
            };

            const walkOverlayContainer = (root) => {
                if (!root) return;
                for (let i = 0; i < root.children.length; i++) {
                    const child = root.children[i];
                    if (child === ed || (tfBar && child === tfBar) || child.id === 'lfFlowModalOverlay') continue;
                    if (child.tagName === 'DIV' || child.tagName === 'SPAN') checkHtmlLineEl(child);
                    if (child.contains(ed)) {
                        walkOverlayContainer(child);
                    } else if (child.children.length > 0 && !child.closest('header, nav, [role="dialog"], .modal')) {
                        child.querySelectorAll('div, span').forEach(checkHtmlLineEl);
                    }
                }
            };

            const mainEl = getMainScroller();
            walkOverlayContainer(mainEl || (ed && ed.parentElement));
            if (mainEl && mainEl.parentElement) walkOverlayContainer(mainEl.parentElement);

            for (let i = 0; i < ed.children.length; i++) {
                const ch = ed.children[i];
                if (ch.hasAttribute('data-verse-num') || ch.classList.contains('lex-chapter-banner')) continue;
                checkHtmlLineEl(ch);
                if (ch.children.length > 0) ch.querySelectorAll('div, span').forEach(checkHtmlLineEl);
            }
        } finally {
            isFixingLines = false;
        }
    }

    function scheduleFixSubordinationLines() {
        if (fixLinesRaf) return;
        fixLinesRaf = requestAnimationFrame(() => {
            fixLinesRaf = 0;
            fixSubordinationLines();
        });
    }

    try {
        if (typeof syncOverlayControls === 'function') {
            const _origSyncOverlay = syncOverlayControls;
            const _wrappedSyncOverlay = function (...args) {
                invalidateBannerCache();
                const res = _origSyncOverlay.apply(this, args);
                restorePinnedAnchor();
                scheduleRemoveAutoSplitAndSuggestions();
                scheduleFixSubordinationLines();
                setTimeout(() => {
                    restorePinnedAnchor();
                    removeRelationshipSuggestionPills();
                    scheduleFixSubordinationLines();
                }, 50);
                return res;
            };
            syncOverlayControls = _wrappedSyncOverlay;
            window.syncOverlayControls = _wrappedSyncOverlay;
        }
    } catch (e) {}

    try {
        if (typeof refreshDocumentBlockAttributes === 'function') {
            const _origRefreshAttrs = refreshDocumentBlockAttributes;
            const _wrappedRefreshAttrs = function (...args) {
                invalidateBannerCache();
                const res = _origRefreshAttrs.apply(this, args);
                restorePinnedAnchor();
                scheduleRemoveAutoSplitAndSuggestions();
                scheduleFixSubordinationLines();
                return res;
            };
            refreshDocumentBlockAttributes = _wrappedRefreshAttrs;
            window.refreshDocumentBlockAttributes = _wrappedRefreshAttrs;
        }
    } catch (e) {}

    // =========================================================================
    // PART 7: GLOBAL EVENT HANDLERS (SHIFT+ENTER, ANCHOR-PINNING & NAVIGATION)
    // =========================================================================
    window.addEventListener(
        'keydown',
        (e) => {
            const ed = getEditor();
            if (!isInsideMainEditorText(e.target)) {
                if ((e.key === ' ' || e.key === 'Enter') && isViewLayoutToggle(e.target)) {
                    engageAnchorPin(1500);
                    return;
                }
                if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT' && !e.target.closest('#lfFlowModalOverlay')) {
                    allowExplicitNavigation(4500);
                }
                return;
            }

            markEditorInteraction();

            const isEnter = e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.keyCode === 13;
            if (isEnter) {
                e.preventDefault();
                e.stopImmediatePropagation();
                const isShiftEnter = e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey;
                const isModEnter = (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey;
                if ((isShiftEnter || isModEnter) && !e.repeat) {
                    engageNativeJumpLock(1500);
                    performHardwiredBlockSplit(ed);
                }
                return;
            }

            if (e.key === ' ' || e.code === 'Space') {
                engageNativeJumpLock(750);
            } else if (e.key === 'Backspace' || e.key === 'Delete') {
                engageNativeJumpLock(1500);
                invalidateBannerCache();
                setTimeout(() => {
                    removeRelationshipSuggestionPills();
                    scheduleFixSubordinationLines();
                }, 40);
            } else if (e.key === 'Tab') {
                engageNativeJumpLock(750);
                invalidateBannerCache();
                setTimeout(() => {
                    removeRelationshipSuggestionPills();
                    scheduleFixSubordinationLines();
                }, 40);
            } else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) {
                releaseNativeJumpLock();
            }
        },
        true
    );

    window.addEventListener(
        'beforeinput',
        (e) => {
            if (!isInsideMainEditorText(e.target)) return;
            markEditorInteraction();
            if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') {
                e.preventDefault();
                e.stopImmediatePropagation();
                return;
            }
            if (e.inputType && e.inputType.includes('delete')) {
                engageNativeJumpLock(1500);
            } else if (e.inputType === 'insertText') {
                engageNativeJumpLock(650);
            }
        },
        true
    );

    window.addEventListener(
        'wheel',
        (e) => {
            if (e.target && e.target.closest && e.target.closest('#lfFlowModalOverlay')) return;
            releaseNativeJumpLock();
            invalidateBannerCache();
            scheduleRemoveAutoSplitAndSuggestions();
            scheduleFixSubordinationLines();
            const mainEl = getMainScroller();
            if (mainEl && !mainEl.contains(e.target)) {
                parallelSyncAllowedUntil = Date.now() + 900;
            }
        },
        { passive: true, capture: true }
    );
    window.addEventListener('touchstart', releaseNativeJumpLock, { passive: true, capture: true });
    window.addEventListener(
        'resize',
        () => {
            invalidateBannerCache();
            restorePinnedAnchor();
            scheduleRemoveAutoSplitAndSuggestions();
            scheduleFixSubordinationLines();
        },
        { passive: true }
    );

    document.addEventListener(
        'mousedown',
        (e) => {
            if (e.target && e.target.closest && e.target.closest('#lfFlowModalOverlay')) return;

            for (const sc of protectedScrollers) {
                const r = sc.getBoundingClientRect();
                if (e.clientX >= r.right - 20 && e.clientX <= r.right + 2 && e.clientY >= r.top && e.clientY <= r.bottom) {
                    releaseNativeJumpLock();
                    return;
                }
            }

            if (isViewLayoutToggle(e.target)) {
                engageAnchorPin(1500);
                invalidateBannerCache();
                setTimeout(() => {
                    restorePinnedAnchor();
                    removeRelationshipSuggestionPills();
                    scheduleFixSubordinationLines();
                }, 40);
                return;
            }

            const ed = getEditor();
            if (ed && ed.contains(e.target)) {
                markEditorInteraction();
                invalidateBannerCache();
                setTimeout(() => {
                    removeRelationshipSuggestionPills();
                    scheduleFixSubordinationLines();
                }, 40);
                return;
            }

            const inTopHeader = e.clientY < 74 || Boolean(e.target.closest('header, nav'));
            const inNavPanel = Boolean(
                e.target.closest(
                    '[role="dialog"], .modal, [id*="Modal"], [id*="modal"], [id*="Search"], [id*="search"], [id*="Drawer"], [id*="Sidebar"], [id*="Tools"]'
                )
            );
            const interactive = e.target.closest('button, a, select, [role="button"], [onclick], li, .cursor-pointer');
            if (interactive && (inTopHeader || inNavPanel)) {
                allowExplicitNavigation(4500);
            }
        },
        true
    );

    document.addEventListener(
        'click',
        (e) => {
            if (e.target && e.target.closest && e.target.closest('#lfFlowModalOverlay')) return;
            const btn = e.target && e.target.closest && e.target.closest('button, [role="button"]');
            if (btn && /clear/i.test(btn.textContent || '')) {
                setTimeout(removeRelationshipSuggestionPills, 0);
                setTimeout(removeRelationshipSuggestionPills, 60);
                setTimeout(removeRelationshipSuggestionPills, 200);
            }
        },
        true
    );

    document.addEventListener(
        'change',
        (e) => {
            if (e.target && e.target.closest && e.target.closest('#lfFlowModalOverlay')) return;
            const ed = getEditor();
            if (isViewLayoutToggle(e.target)) {
                engageAnchorPin(1500);
                return;
            }
            if (e.target && e.target.tagName === 'SELECT' && (!ed || !ed.contains(e.target))) {
                allowExplicitNavigation(5500);
            }
        },
        true
    );

    let part7InputFixTimer = 0;
    document.addEventListener(
        'input',
        (e) => {
            const ed = getEditor();
            if (isInsideMainEditorText(e.target)) {
                markEditorInteraction();
                // Release layout anchor pin while user is actively typing so typing/spacebar never pulls scrollTop!
                pinnedAnchorUntil = 0;
                invalidateBannerCache();

                // Scope cleanup ONLY to the active block instead of scanning all 32,000+ verses!
                let activeBlk = null;
                const sel = window.getSelection();
                if (sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
                    let cur = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
                    while (cur && cur.parentElement !== ed) cur = cur.parentElement;
                    if (cur && cur.parentElement === ed) activeBlk = cur;
                }
                if (activeBlk) {
                    if (/OT (?:Quote|Allusion|Echo):/.test(activeBlk.textContent || '')) {
                        cleanLeakedOtArtifacts(activeBlk);
                    }
                    if (!activeBlk.classList.contains('lex-thought-spacer') && activeBlk.dataset.thoughtSpacer !== 'true' && activeBlk.querySelector('br')) {
                        splitAnyBrInsideVerseBlocks(ed);
                    }
                }

                clearTimeout(part7InputFixTimer);
                part7InputFixTimer = setTimeout(() => {
                    scheduleRemoveAutoSplitAndSuggestions();
                    scheduleFixSubordinationLines();
                }, 140);
            }
        },
        true
    );

    // =========================================================================
    // PART 8: VISUAL FLOWCHART, DISCOURSE GRAMMAR & EDITABLE BIG IDEA STUDIO
    // =========================================================================
    const STUDIO_STORAGE_KEY = 'lexflow_flowchart_studio_v1';

    const QUESTION_TAGS = [
        { id: 'main', simple: 'Main Point', grammar: 'Main Independent Clause', color: '#3730a3', bg: '#eef2ff', border: '#c7d2fe' },
        { id: 'when', simple: 'When?', grammar: 'Subordinate — Temporal Adverbial', color: '#0369a1', bg: '#e0f2fe', border: '#bae6fd' },
        { id: 'how', simple: 'How?', grammar: 'Subordinate — Means / Manner', color: '#0f766e', bg: '#ccfbf1', border: '#99f6e4' },
        { id: 'why', simple: 'Why?', grammar: 'Subordinate — Causal / Ground', color: '#b45309', bg: '#fef3c7', border: '#fde68a' },
        { id: 'sowhat', simple: 'So What?', grammar: 'Subordinate — Result / Purpose', color: '#047857', bg: '#d1fae5', border: '#a7f3d0' },
        { id: 'contrast', simple: 'Contrast', grammar: 'Coordinate — Adversative', color: '#be123c', bg: '#ffe4e6', border: '#fecdd3' },
        { id: 'who', simple: 'Who / What?', grammar: 'Relative / Descriptive Modifier', color: '#6d28d9', bg: '#ede9fe', border: '#ddd6fe' },
        { id: 'towhom', simple: 'To Whom?', grammar: 'Indirect Object / Recipient', color: '#4338ca', bg: '#e0e7ff', border: '#c7d2fe' },
        { id: 'where', simple: 'Where?', grammar: 'Locative / Spatial Modifier', color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' },
        { id: 'parallel', simple: 'Parallel List', grammar: 'Coordinate — Parallel Series', color: '#059669', bg: '#ecfdf5', border: '#6ee7b7' },
        { id: 'detail', simple: 'Detail', grammar: 'Coordinate / Participial Modifier', color: '#475569', bg: '#f8fafc', border: '#cbd5e1' },
        { id: 'custom', simple: 'Custom', grammar: 'Custom', color: '#78350f', bg: '#fde68a', border: '#f59e0b' }
    ];

    const TAG_MAP = {};
    QUESTION_TAGS.forEach((t) => { TAG_MAP[t.id] = t; });

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escapeXml(str) { return escapeHtml(str); }

    function toRoman(num) {
        const pairs = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
        let n = Math.max(1, num);
        let out = '';
        for (let i = 0; i < pairs.length; i++) {
            while (n >= pairs[i][0]) { out += pairs[i][1]; n -= pairs[i][0]; }
        }
        return out;
    }

    function loadStudioStore() {
        try {
            const raw = localStorage.getItem(STUDIO_STORAGE_KEY);
            return raw ? JSON.parse(raw) : { passages: {} };
        } catch (e) {
            return { passages: {} };
        }
    }

    function saveStudioStore(store) {
        try { localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(store)); } catch (e) {}
    }

    function extractCleanBlockText(block) {
        if (!block) return '';
        const clone = block.cloneNode(true);
        clone.querySelectorAll('.lf-readmode-note-pill, .ot-in-nt-inline-badge, .lf-luther-inline-badge, .lf-cf-inline-badge, .lf-inline-list-spacer, .flow-meta-group, .clause-semantic-anchor, .clause-drag-handle, [data-lexflow-suggestion-hidden="1"], i, svg, button').forEach((el) => el.remove());
        return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    }

    function inferTagId(text, level) {
        const t = (text || '').trim();
        if (level === 0) {
            if (/^(?:but|yet|however|nevertheless|instead|rather)\b/i.test(t)) return 'contrast';
            if (/^(?:therefore|so\b|thus|consequently|for this reason|hence)\b/i.test(t)) return 'sowhat';
            if (/^(?:for|because|since)\b/i.test(t)) return 'why';
            return 'main';
        }
        if (/^(?:but|yet|however|nevertheless|although|though|even though|not\b)/i.test(t)) return 'contrast';
        if (/^(?:when|after|before|while|until|since\s+(?:the|that|he|she|they)|on\s+many|in\s+these\s+last|in\s+the\s+beginning|at\s+that\s+time|during)\b/i.test(t)) return 'when';
        if (/^(?:for|because|since|seeing\s+that|inasmuch)\b/i.test(t)) return 'why';
        if (/^(?:therefore|so\s+that|in\s+order\s+(?:to|that)|that\s+(?:he|she|we|you|they|it)|thus|consequently|resulting)\b/i.test(t)) return 'sowhat';
        if (/^(?:by|through|with|in\s+many\s+different\s+ways|upholding|having|making|speaking|walking|living)\b/i.test(t)) return 'how';
        if (/^(?:to\s+(?:us|you|them|him|her|our|the|all|every)|unto)\b/i.test(t)) return 'towhom';
        if (/^(?:who|whom|whose|which|that\s+is|the\s+one\s+who)\b/i.test(t)) return 'who';
        if (/^(?:in\s+(?:heaven|earth|christ|him|the\s+world|the\s+city|jerusalem)|at\s+the\s+right\s+hand|above|beneath|upon|on\s+high|into)\b/i.test(t)) return 'where';
        return 'detail';
    }

	function detectCurrentVisibleContext() {
        const ed = getEditor();
        const mainEl = getMainScroller();
        if (!ed || !ed.children.length) return null;

        const mainRect = mainEl
            ? mainEl.getBoundingClientRect()
            : { top: 64, bottom: window.innerHeight };

        let viewTop = mainRect.top + 12;
        const tfBar = getThoughtFlowToolbar();
        if (tfBar) {
            const tfr = tfBar.getBoundingClientRect();
            if (tfr.height > 0 && tfr.bottom > viewTop && tfr.bottom < window.innerHeight * 0.65) {
                viewTop = tfr.bottom + 8;
            }
        }
        const viewBottom = Math.min(mainRect.bottom, window.innerHeight);

        function findVerseBlock(node) {
            let cur = node && (node.nodeType === 3 ? node.parentElement : node);
            while (cur && cur !== ed) {
                if (cur.parentElement === ed && cur.tagName === 'DIV' && cur.dataset.bookNum && cur.dataset.chapterNum) {
                    return cur;
                }
                cur = cur.parentElement;
            }
            return null;
        }

        // 1. Prefer the verse currently containing your cursor (or last edited) if it is visible
        let activeBlock = null;
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
            const sb = findVerseBlock(sel.anchorNode);
            if (sb) {
                const r = sb.getBoundingClientRect();
                if (r.bottom > viewTop - 40 && r.top < viewBottom) activeBlock = sb;
            }
        }
        if (
            !activeBlock &&
            window.__lexflowLastActiveBlock &&
            window.__lexflowLastActiveBlock.isConnected &&
            ed.contains(window.__lexflowLastActiveBlock)
        ) {
            const r = window.__lexflowLastActiveBlock.getBoundingClientRect();
            if (r.bottom > viewTop - 40 && r.top < viewBottom) activeBlock = window.__lexflowLastActiveBlock;
        }

        // 2. Scan strictly below the toolbar (never stepping backward into the previous book)
        const children = ed.children;
        let lo = 0;
        let hi = children.length - 1;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (children[mid].getBoundingClientRect().bottom <= viewTop) lo = mid + 1;
            else hi = mid;
        }

        const visibleBlocks = [];
        const chapterTotals = new Map();
        for (let i = lo; i < children.length; i++) {
            const ch = children[i];
            const r = ch.getBoundingClientRect();
            if (r.top >= viewBottom) break;
            if (ch.tagName !== 'DIV' || !ch.dataset.bookNum || !ch.dataset.chapterNum) continue;
            const overlap = Math.max(0, Math.min(r.bottom, viewBottom) - Math.max(r.top, viewTop));
            if (overlap <= 0) continue;
            visibleBlocks.push(ch);
            const key = `${ch.dataset.bookNum}_${ch.dataset.chapterNum}`;
            const cur = chapterTotals.get(key) || { height: 0, block: ch };
            cur.height += overlap;
            chapterTotals.set(key, cur);
        }

        // 3. Pick active block's chapter, or whichever chapter occupies the most screen space
        let winningBlock = activeBlock;
        if (!winningBlock) {
            let bestHeight = -1;
            chapterTotals.forEach((info) => {
                if (info.height > bestHeight) {
                    bestHeight = info.height;
                    winningBlock = info.block;
                }
            });
        }
        if (!winningBlock) {
            for (let i = lo; i < Math.min(children.length, lo + 12); i++) {
                const ch = children[i];
                if (ch.tagName === 'DIV' && ch.dataset.bookNum && ch.dataset.chapterNum) {
                    winningBlock = ch;
                    break;
                }
            }
        }
        if (!winningBlock) return null;

        const bookNum = String(winningBlock.dataset.bookNum);
        const chapterNum = String(winningBlock.dataset.chapterNum);
        let bookName = String(winningBlock.dataset.bookName || '');
        if (!bookName) {
            const banner = ed.querySelector(`.lex-chapter-banner[data-book-num="${bookNum}"][data-chapter-num="${chapterNum}"]`);
            if (banner && banner.textContent) {
                bookName = banner.textContent.replace(/\s+\d+\s*$/, '').trim();
            }
        }
        if (!bookName) bookName = 'Passage';

        let firstVisVerse = null;
        let lastVisVerse = null;
        visibleBlocks.forEach((b) => {
            if (
                !b.classList.contains('lex-chapter-banner') &&
                String(b.dataset.bookNum) === bookNum &&
                String(b.dataset.chapterNum) === chapterNum
            ) {
                const vn = parseInt(b.dataset.verseNum || '0', 10);
                if (vn > 0) {
                    if (firstVisVerse === null || vn < firstVisVerse) firstVisVerse = vn;
                    if (lastVisVerse === null || vn > lastVisVerse) lastVisVerse = vn;
                }
            }
        });

        const activeVerse =
            activeBlock && !activeBlock.classList.contains('lex-chapter-banner')
                ? parseInt(activeBlock.dataset.verseNum || '1', 10) || 1
                : null;
        const startVerse = firstVisVerse || activeVerse || 1;

        const chapBlocks = Array.from(
            ed.querySelectorAll(`div[data-book-num="${bookNum}"][data-chapter-num="${chapterNum}"]:not(.lex-chapter-banner)`)
        );
        let maxVerse = startVerse;
        let lastIndentedVerse = null;
        chapBlocks.forEach((b) => {
            const vn = parseInt(b.dataset.verseNum || '1', 10) || 1;
            if (vn > maxVerse) maxVerse = vn;
            const ml = parseFloat(b.style.marginLeft || '0') || 0;
            if (vn >= startVerse && vn <= startVerse + 8 && (ml > 0 || b.dataset.splitVerse === 'true')) {
                lastIndentedVerse = Math.max(lastIndentedVerse || vn, vn);
            }
        });

        let defaultEnd = lastIndentedVerse
            ? Math.min(maxVerse, Math.max(lastIndentedVerse, startVerse + 2))
            : Math.min(maxVerse, Math.max(startVerse + 3, Math.min(lastVisVerse || startVerse + 3, startVerse + 5)));
        if (activeVerse && activeVerse > defaultEnd) {
            defaultEnd = Math.min(maxVerse, activeVerse);
        }

        return { bookNum, bookName, chapterNum, startVerse, endVerse: defaultEnd, maxVerse };
    }

   function readPassageClauses(bookNum, chapterNum, startVerse, endVerse) {
        const ed = getEditor();
        if (!ed) return { nodes: [], roots: [] };

        // Self-heal any non-empty .lex-thought-spacer (e.g. a pasted extracted ^clause) before reading clauses!
        const chapterBanner = ed.querySelector(`div.lex-chapter-banner[data-book-num="${bookNum}"][data-chapter-num="${chapterNum}"]`);
        let scanEl = chapterBanner ? chapterBanner.nextElementSibling : ed.querySelector(`div[data-book-num="${bookNum}"][data-chapter-num="${chapterNum}"]`);
        let lastKnownVerse = '';
        let healedAnySpacer = false;
        while (scanEl && !scanEl.classList.contains('lex-chapter-banner')) {
            if (scanEl.dataset.verseNum) lastKnownVerse = scanEl.dataset.verseNum;
            const isSpacer = scanEl.classList.contains('lex-thought-spacer') || scanEl.dataset.thoughtSpacer === 'true';
            if (isSpacer && (scanEl.textContent || '').replace(/\u200B/g, '').trim().length > 0) {
                scanEl.classList.remove('lex-thought-spacer');
                delete scanEl.dataset.thoughtSpacer;
                if (!scanEl.dataset.bookNum) scanEl.dataset.bookNum = String(bookNum);
                if (!scanEl.dataset.chapterNum) scanEl.dataset.chapterNum = String(chapterNum);
                if (!scanEl.dataset.verseNum && lastKnownVerse) scanEl.dataset.verseNum = lastKnownVerse;
                scanEl.dataset.edited = 'true';
                healedAnySpacer = true;
            }
            if (!scanEl.dataset.bookNum && chapterBanner && (scanEl.textContent || '').trim().length > 0) {
                scanEl.dataset.bookNum = String(bookNum);
                scanEl.dataset.bookName = chapterBanner.dataset.bookName || '';
                scanEl.dataset.chapterNum = String(chapterNum);
                if (!scanEl.dataset.verseNum && lastKnownVerse) scanEl.dataset.verseNum = lastKnownVerse;
                healedAnySpacer = true;
            }
            scanEl = scanEl.nextElementSibling;
        }
        if (healedAnySpacer && typeof refreshLocalBlockAttributes === 'function' && chapterBanner && chapterBanner.nextElementSibling) {
            try { refreshLocalBlockAttributes(chapterBanner.nextElementSibling); } catch (e) {}
        }

        const rawBlocks = Array.from(
            ed.querySelectorAll(`div[data-book-num="${bookNum}"][data-chapter-num="${chapterNum}"]:not(.lex-chapter-banner):not(.lex-thought-spacer)`)
        );

        const filtered = [];
        rawBlocks.forEach((b) => {
            const vn = parseInt(b.dataset.verseNum || '0', 10);
            if (vn >= startVerse && vn <= endVerse) {
                const text = extractCleanBlockText(b);
                if (!text) return;

                // Measure true pixel margin & padding cleanly (avoids rem vs px mismatch!)
                const cs = window.getComputedStyle(b);
                const computedMarginPx = Math.max(0, Math.round(parseFloat(cs.marginLeft || '0') || 0));
                const computedPadPx = Math.max(0, Math.round(parseFloat(cs.paddingLeft || '0') || 0));
                const isAttachDown = b.classList.contains('attach-down');
                const isParallelClass = b.classList.contains('parallel-indent') || b.classList.contains('parallel-align-custom') || b.dataset.parallelAlign === 'true';

                // Detect spacebar-aligned parallel list items (2+ leading spaces or &nbsp;)
                const rawClone = b.cloneNode(true);
                rawClone.querySelectorAll('.ot-in-nt-inline-badge, .flow-meta-group, .clause-semantic-anchor, .clause-drag-handle').forEach((x) => x.remove());
                const rawStr = (rawClone.textContent || '').replace(/\u200B/g, '');
                const leadMatch = rawStr.match(/^[ \u00A0\t]+/);
                const leadingSpaces = leadMatch ? leadMatch[0].replace(/\t/g, '    ').length : 0;

                const isParallelList = isParallelClass || leadingSpaces >= 2 || (computedPadPx >= 28 && !isAttachDown && computedMarginPx === 0);

                // Quantize margin into clean ~24px (1.5rem) steps so tiny rounding diffs never split levels
                const marginBucketPx = Math.round(computedMarginPx / 12) * 12;

                filtered.push({
                    verseNum: vn,
                    text,
                    marginPx: marginBucketPx,
                    padPx: computedPadPx,
                    leadingSpaces,
                    isAttachDown,
                    isParallelList
                });
            }
        });

        // Build base indent levels from non-parallel margins (0px -> 0, 24px -> 1, 48px -> 2, etc.)
        const uniqueMargins = Array.from(new Set(filtered.map((f) => f.marginPx))).sort((a, b) => a - b);
        const levelLookup = {};
        uniqueMargins.forEach((px, idx) => { levelLookup[px] = idx; });

        const key = `${bookNum}_${chapterNum}:${startVerse}-${endVerse}`;
        const store = loadStudioStore();
        const savedEntry = store.passages && store.passages[key];
        const dirOverrides = (savedEntry && savedEntry.dirOverrides) || {};

        const nodes = filtered.map((f, idx) => {
            const baseLevel = levelLookup[f.marginPx] || 0;
            return {
                uid: `n_${idx}`,
                index: idx,
                verseNum: f.verseNum,
                text: f.text,
                baseLevel,
                level: baseLevel,
                isAttachDown: f.isAttachDown,
                isParallelList: f.isParallelList,
                defaultTagId: f.isParallelList ? 'parallel' : inferTagId(f.text, f.isAttachDown ? Math.max(1, baseLevel + 1) : baseLevel),
                children: [],
                parentUid: null,
                attachDir: 'root',
                canFlipDir: false,
                code: ''
            };
        });

        // Pre-pass 1: Resolve Parallel List items (spacebar-aligned, Shift-dragged, or parallel-indent)
        // They align as subordinate/parallel peers rather than dropping back to Level 0 Main Points!
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            if (!node.isParallelList) continue;
            const prev = i > 0 ? nodes[i - 1] : null;
            if (prev) {
                if (prev.baseLevel > 0) {
                    node.baseLevel = prev.baseLevel;
                    node.level = prev.baseLevel;
                } else if (node.baseLevel === 0) {
                    // Aligned inside a Level 0 clause's text -> subordinate parallel item under it (Level 1)
                    node.baseLevel = 1;
                    node.level = 1;
                }
            } else if (node.baseLevel === 0) {
                node.baseLevel = 1;
                node.level = 1;
            }
        }

        // Pre-pass 2: Build Bidirectional Hierarchy honoring Attach-to-Clause-Below (attach-down) & Parallel Lists — cycle-safe!
        const nodeByUid = new Map();
        nodes.forEach((n) => nodeByUid.set(n.uid, n));

        function wouldCreateCycle(childNode, candidateParent) {
            let cur = candidateParent;
            let guard = 0;
            while (cur && guard++ < nodes.length + 2) {
                if (cur === childNode || cur.uid === childNode.uid) return true;
                cur = cur.parentUid ? nodeByUid.get(cur.parentUid) : null;
            }
            return false;
        }

        const roots = [];
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];

            // EXPLICIT 'Attach to Clause Below' (attach-down): attach to next sibling/shallower clause below (never into its own deeper child!)
            if (node.isAttachDown) {
                let targetBelow = null;
                for (let j = i + 1; j < nodes.length; j++) {
                    if (!nodes[j].isAttachDown && !nodes[j].isParallelList && nodes[j].baseLevel <= node.baseLevel && !wouldCreateCycle(node, nodes[j])) {
                        targetBelow = nodes[j];
                        break;
                    }
                }
                if (!targetBelow) {
                    for (let j = i + 1; j < nodes.length; j++) {
                        if (!nodes[j].isAttachDown && nodes[j].baseLevel <= node.baseLevel && !wouldCreateCycle(node, nodes[j])) {
                            targetBelow = nodes[j];
                            break;
                        }
                    }
                }
                if (targetBelow) {
                    node.parentUid = targetBelow.uid;
                    node.attachDir = 'down';
                    node.level = targetBelow.baseLevel + 1;
                    node.defaultTagId = inferTagId(node.text, node.level);
                    targetBelow.children.push(node);
                    continue;
                }
            }

            if (node.baseLevel === 0 && !node.isParallelList) {
                node.level = 0;
                node.attachDir = 'root';
                roots.push(node);
                continue;
            }

            // Find nearest shallower ancestor above (skipping any node that would form a cycle!)
            let prevParent = null;
            for (let j = i - 1; j >= 0; j--) {
                if (nodes[j].baseLevel < node.baseLevel && !wouldCreateCycle(node, nodes[j])) {
                    prevParent = nodes[j];
                    break;
                }
            }

            let nextParent = null;
            for (let j = i + 1; j < nodes.length; j++) {
                if (!nodes[j].isAttachDown && nodes[j].baseLevel < node.baseLevel && !wouldCreateCycle(node, nodes[j])) {
                    nextParent = nodes[j];
                    break;
                }
            }

            if (prevParent && nextParent) {
                node.canFlipDir = true;
            }

            const override = dirOverrides[node.uid];
            let chosen = null;
            let dir = 'up';

            if (override === 'down' && nextParent) {
                chosen = nextParent;
                dir = 'down';
            } else if (override === 'up' && prevParent) {
                chosen = prevParent;
                dir = 'up';
            } else if (!prevParent && nextParent) {
                chosen = nextParent;
                dir = 'down';
            } else if (prevParent && !nextParent) {
                chosen = prevParent;
                dir = 'up';
            } else if (prevParent && nextParent) {
                if (!node.isParallelList && nextParent.baseLevel > prevParent.baseLevel) {
                    chosen = nextParent;
                    dir = 'down';
                } else {
                    chosen = prevParent;
                    dir = 'up';
                }
            }

            if (chosen && !wouldCreateCycle(node, chosen)) {
                node.parentUid = chosen.uid;
                node.attachDir = dir;
                chosen.children.push(node);
            } else {
                node.level = 0;
                node.attachDir = 'root';
                roots.push(node);
            }
        }

        // Safety guarantee: ensure EVERY clause in `nodes` is reachable from `roots` (zero vanished clauses!)
        const reachableUids = new Set();
        function markReachable(list) {
            list.forEach((n) => {
                if (reachableUids.has(n.uid)) return;
                reachableUids.add(n.uid);
                if (n.children.length > 0) markReachable(n.children);
            });
        }
        markReachable(roots);
        nodes.forEach((n) => {
            if (!reachableUids.has(n.uid)) {
                n.parentUid = null;
                n.attachDir = 'root';
                n.level = 0;
                roots.push(n);
                markReachable([n]);
            }
        });

        // Normalize true display depth (level) recursively from roots so children of attach-down blocks get accurate L1/L2/L3 depths
        const depthVisited = new Set();
        function normalizeDepths(list, depth) {
            list.forEach((n) => {
                if (depthVisited.has(n.uid)) return;
                depthVisited.add(n.uid);
                n.level = depth;
                if (depth > 0 && n.defaultTagId === 'main') {
                    n.defaultTagId = n.isParallelList ? 'parallel' : inferTagId(n.text, depth);
                }
                if (n.children.length > 0) normalizeDepths(n.children, depth + 1);
            });
        }
        normalizeDepths(roots, 0);

        // Auto-correct saved default Anchor Truth & unedited Grammatical Skeleton when hierarchy improves
        if (savedEntry && roots.length > 0) {
            const rootUids = new Set(roots.map((r) => r.uid));
            let changed = false;
            if (!savedEntry.anchorManuallySet && !rootUids.has(savedEntry.anchorUid)) {
                savedEntry.anchorUid = roots[0].uid;
                changed = true;
            }
            if (!savedEntry.skeletonEdited) {
                const freshSkeleton = buildDefaultSkeleton(nodes, savedEntry.anchorUid);
                if (savedEntry.skeleton !== freshSkeleton) {
                    savedEntry.skeleton = freshSkeleton;
                    changed = true;
                }
            }
            if (changed) saveStudioStore(store);
        }

        function assignCodes(list, prefix) {
            list.forEach((node, i) => {
                node.code = prefix ? `${prefix}.${i + 1}` : `${i + 1}.0`;
                if (node.children.length > 0) assignCodes(node.children, prefix ? `${prefix}.${i + 1}` : `${i + 1}`);
            });
        }
        assignCodes(roots, '');

        return { nodes, roots };
    }

    function buildDefaultSkeleton(nodes, anchorUid) {
        const l0 = nodes.filter((n) => n.level === 0 && !n.isAttachDown && !n.isParallelList);
        const picked = l0.length > 0 ? l0 : nodes.slice(0, 3);
        return picked.map((n) => `${n.uid === anchorUid ? '★ ' : ''}(v.${n.verseNum}) ${n.text}`).join('\n');
    }

    function getDisplayTagLabel(tag, tagId, customTagLabels, uid, mode) {
        if (tagId === 'custom') {
            const customTxt = customTagLabels && customTagLabels[uid] ? String(customTagLabels[uid]).trim() : '';
            return customTxt || 'Custom';
        }
        return mode === 'grammar' ? tag.grammar : tag.simple;
    }

    function buildDefaultPoints(nodes, roots, tagOverrides, customTagLabels) {
        const points = [];
        const l1 = nodes.filter((n) => n.level === 1);
        const source = l1.length > 0 ? l1 : roots;
        source.slice(0, 24).forEach((n) => {
            const tagId = (tagOverrides && tagOverrides[n.uid]) || n.defaultTagId;
            const tag = TAG_MAP[tagId] || TAG_MAP.detail;
            const snippet = n.text.length > 88 ? n.text.slice(0, 85).trim() + '…' : n.text;
            points.push({
                id: 'pt_' + Math.random().toString(36).slice(2, 8),
                ref: `v.${n.verseNum}`,
                tag: getDisplayTagLabel(tag, tagId, customTagLabels, n.uid, 'simple'),
                text: snippet
            });
        });
        return points;
    }

    function ensureStudioStyles() {
        if (document.getElementById('lfFlowStudioStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfFlowStudioStyles';
        st.textContent = `
            #lfFlowOpenBtn {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 4px 11px;
                border-radius: 9999px;
                font-size: 11.5px;
                font-weight: 600;
                color: #3730a3;
                background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);
                border: 1px solid #c7d2fe;
                cursor: pointer;
                transition: all 0.15s ease;
                margin-left: auto;
                white-space: nowrap;
                box-shadow: 0 1px 2px rgba(55,48,163,0.08);
            }
            #lfFlowOpenBtn:hover {
                background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%);
                transform: translateY(-0.5px);
                box-shadow: 0 2px 6px rgba(55,48,163,0.16);
            }
            #lfFlowModalOverlay {
                position: fixed;
                inset: 0;
                z-index: 99990;
                background: rgba(15, 23, 42, 0.52);
                backdrop-filter: blur(4px);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 18px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #lfFlowModalOverlay.is-open { display: flex; }
            #lfFlowDialog {
                width: min(1440px, 96vw);
                height: min(92vh, 960px);
                background: #f8fafc;
                color: #0f172a;
                border-radius: 16px;
                box-shadow: 0 24px 64px rgba(15, 23, 42, 0.35);
                border: 1px solid #e2e8f0;
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            .lf-flow-topbar {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 10px;
                padding: 12px 18px;
                background: #ffffff;
                border-bottom: 1px solid #e2e8f0;
            }
            .lf-flow-title {
                display: flex;
                align-items: center;
                gap: 8px;
                font-size: 15px;
                font-weight: 700;
                color: #1e1b4b;
                margin-right: 6px;
            }
            .lf-seg-group {
                display: inline-flex;
                background: #f1f5f9;
                padding: 3px;
                border-radius: 9px;
                border: 1px solid #e2e8f0;
            }
            .lf-seg-btn {
                border: none;
                background: transparent;
                padding: 5px 11px;
                border-radius: 6px;
                font-size: 12px;
                font-weight: 600;
                color: #475569;
                cursor: pointer;
                transition: all 0.14s ease;
            }
            .lf-seg-btn.active {
                background: #ffffff;
                color: #3730a3;
                box-shadow: 0 1px 3px rgba(15,23,42,0.1);
            }
            .lf-range-bar {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 9px;
                padding: 4px 10px;
                font-size: 12px;
                font-weight: 600;
                color: #334155;
            }
            .lf-range-bar input[type="number"] {
                width: 48px;
                padding: 2px 5px;
                border: 1px solid #cbd5e1;
                border-radius: 5px;
                font-size: 12px;
                font-weight: 600;
                color: #0f172a;
                background: #ffffff;
                text-align: center;
            }
            .lf-btn {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 6px 11px;
                border-radius: 8px;
                font-size: 12px;
                font-weight: 600;
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #334155;
                cursor: pointer;
                transition: all 0.13s ease;
            }
            .lf-btn:hover { background: #f1f5f9; border-color: #94a3b8; }
            .lf-btn-primary { background: #4338ca; color: #ffffff; border-color: #4338ca; }
            .lf-btn-primary:hover { background: #3730a3; border-color: #3730a3; }
            .lf-btn-xs { padding: 3px 8px; font-size: 11px; border-radius: 6px; }
            .lf-export-wrap { position: relative; margin-left: auto; display: inline-flex; gap: 8px; }
            .lf-export-menu {
                position: absolute;
                right: 0;
                top: calc(100% + 6px);
                width: 245px;
                background: #ffffff;
                border: 1px solid #cbd5e1;
                border-radius: 11px;
                box-shadow: 0 14px 36px rgba(15,23,42,0.18);
                padding: 6px;
                display: none;
                z-index: 50;
            }
            .lf-export-menu.open { display: block; }
            .lf-export-item {
                width: 100%;
                text-align: left;
                background: transparent;
                border: none;
                padding: 8px 10px;
                border-radius: 7px;
                font-size: 12.5px;
                font-weight: 500;
                color: #1e293b;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            .lf-export-item:hover { background: #eef2ff; color: #3730a3; }
            .lf-export-divider { height: 1px; background: #e2e8f0; margin: 5px 4px; }
            .lf-workspace {
                flex: 1;
                display: grid;
                grid-template-columns: minmax(0, 1.32fr) minmax(350px, 0.95fr);
                overflow: hidden;
            }
            @media (max-width: 980px) {
                .lf-workspace { grid-template-columns: 1fr; overflow-y: auto; }
            }
            .lf-canvas-pane {
                display: flex;
                flex-direction: column;
                overflow: hidden;
                border-right: 1px solid #e2e8f0;
                background: radial-gradient(circle at 1px 1px, #e2e8f0 1px, transparent 0) 0 0 / 22px 22px, #f8fafc;
            }
            .lf-pane-subbar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 8px 16px;
                background: rgba(255,255,255,0.92);
                border-bottom: 1px solid #e2e8f0;
                font-size: 11.5px;
                color: #64748b;
            }
            .lf-canvas-scroll { flex: 1; overflow-y: auto; padding: 20px 24px 44px; }
            .lf-tree-children {
                margin-left: 26px;
                padding-left: 18px;
                border-left: 2px solid rgba(100, 116, 139, 0.35);
                margin-top: 8px;
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .lf-node-wrap { position: relative; }
            .lf-tree-children > .lf-node-wrap::before {
                content: '';
                position: absolute;
                left: -18px;
                top: 22px;
                width: 18px;
                height: 2px;
                background: rgba(100, 116, 139, 0.35);
            }
            .lf-root-list { display: flex; flex-direction: column; gap: 14px; }
            .lf-card {
                background: #ffffff;
                border: 1.5px solid #cbd5e1;
                border-radius: 11px;
                padding: 10px 13px;
                box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
                transition: border-color 0.14s ease, box-shadow 0.14s ease;
            }
            .lf-card:hover { border-color: #94a3b8; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.07); }
            .lf-card.is-anchor {
                border: 2.5px solid #3730a3;
                background: linear-gradient(180deg, #eef2ff 0%, #ffffff 42%);
                box-shadow: 0 6px 20px rgba(55, 48, 163, 0.14);
            }
            .lf-card.is-attach-down {
                border-left: 3.5px dashed #6366f1;
            }
            .lf-card.is-parallel-item {
                border-left: 3.5px solid #10b981;
            }
            .lf-attach-badge {
                font-size: 10px;
                font-weight: 700;
                padding: 1px 7px;
                border-radius: 999px;
                background: #eef2ff;
                color: #4338ca;
                border: 1px dashed #818cf8;
            }
            .lf-parallel-badge {
                font-size: 10px;
                font-weight: 700;
                padding: 1px 7px;
                border-radius: 999px;
                background: #ecfdf5;
                color: #047857;
                border: 1px solid #6ee7b7;
            }
            .lf-card-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
            .lf-star-btn {
                border: none;
                background: transparent;
                cursor: pointer;
                font-size: 15px;
                line-height: 1;
                padding: 1px 3px;
                color: #cbd5e1;
                transition: transform 0.12s ease, color 0.12s ease;
            }
            .lf-star-btn:hover { transform: scale(1.15); color: #f59e0b; }
            .lf-star-btn.active { color: #d97706; }
            .lf-anchor-pill {
                font-size: 10.5px;
                font-weight: 800;
                letter-spacing: 0.04em;
                text-transform: uppercase;
                background: #3730a3;
                color: #ffffff;
                padding: 2px 8px;
                border-radius: 999px;
            }
            .lf-tag-select {
                appearance: none;
                -webkit-appearance: none;
                border-radius: 999px;
                padding: 2px 9px;
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
                border: 1px solid transparent;
                outline: none;
            }
            .lf-tag-select.is-custom-amber {
                background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%) !important;
                color: #78350f !important;
                border: 1px solid #f59e0b !important;
                box-shadow: 0 1px 2px rgba(217, 119, 6, 0.16);
            }
            .lf-custom-tag-input {
                border-radius: 999px;
                padding: 2px 10px;
                font-size: 11px;
                font-weight: 700;
                color: #78350f;
                background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
                border: 1px solid #f59e0b;
                outline: none;
                width: 145px;
                max-width: 220px;
                font-family: inherit;
                transition: box-shadow 0.14s ease, border-color 0.14s ease;
            }
            .lf-custom-tag-input::placeholder {
                color: #b45309;
                opacity: 0.7;
                font-weight: 600;
            }
            .lf-custom-tag-input:focus {
                border-color: #d97706;
                box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.22);
            }
            html.dark .lf-tag-select.is-custom-amber {
                background: linear-gradient(135deg, rgba(217, 119, 6, 0.34), rgba(180, 83, 9, 0.42)) !important;
                color: #fde68a !important;
                border-color: #f59e0b !important;
            }
            html.dark .lf-custom-tag-input {
                background: rgba(120, 53, 15, 0.45);
                color: #fef3c7;
                border-color: #f59e0b;
            }
            html.dark .lf-custom-tag-input::placeholder {
                color: #fcd34d;
                opacity: 0.72;
            }
            .lf-code-badge {
                font-size: 10.5px;
                font-weight: 700;
                font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
                color: #475569;
                background: #f1f5f9;
                border: 1px solid #e2e8f0;
                border-radius: 5px;
                padding: 1px 6px;
            }
            .lf-vbadge {
                margin-left: auto;
                font-size: 10.5px;
                font-weight: 700;
                background: #fef9c3;
                color: #854d0e;
                border: 1px solid #fde047;
                border-radius: 5px;
                padding: 1px 6px;
            }
            .lf-collapse-btn {
                border: 1px solid #e2e8f0;
                background: #f8fafc;
                color: #64748b;
                font-size: 10px;
                font-weight: 700;
                border-radius: 5px;
                padding: 1px 6px;
                cursor: pointer;
            }
            .lf-card-text { font-family: Georgia, "Times New Roman", serif; font-size: 14.5px; line-height: 1.5; color: #0f172a; }
            .lf-card.is-anchor .lf-card-text { font-size: 15.5px; font-weight: 600; color: #1e1b4b; }
            .lf-builder-pane { display: flex; flex-direction: column; overflow: hidden; background: #ffffff; }
            .lf-builder-scroll { flex: 1; overflow-y: auto; padding: 16px 20px 32px; display: flex; flex-direction: column; gap: 16px; }
            .lf-field-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 11px; padding: 12px 14px; }
            .lf-field-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
            .lf-field-label { font-size: 11px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; color: #3730a3; }
            .lf-field-hint { font-size: 11px; color: #64748b; margin-bottom: 6px; }
            .lf-input, .lf-textarea {
                width: 100%;
                box-sizing: border-box;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                padding: 8px 10px;
                font-size: 13px;
                line-height: 1.45;
                color: #0f172a;
                background: #ffffff;
                font-family: inherit;
                transition: border-color 0.13s ease, box-shadow 0.13s ease;
            }
            .lf-input:focus, .lf-textarea:focus { outline: none; border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12); }
            .lf-textarea { resize: vertical; min-height: 68px; }
            .lf-sub-row { display: grid; grid-template-columns: 78px 1fr; gap: 8px; align-items: start; margin-top: 7px; }
            .lf-sub-row label { font-size: 11.5px; font-weight: 700; color: #475569; padding-top: 8px; }
            .lf-points-list { display: flex; flex-direction: column; gap: 8px; }
            .lf-point-row {
                display: grid;
                grid-template-columns: 28px 1fr auto;
                gap: 6px;
                align-items: start;
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 8px;
                padding: 7px 8px;
            }
            .lf-point-num { font-weight: 800; font-size: 12px; color: #4338ca; padding-top: 6px; text-align: center; }
            .lf-point-inputs { display: flex; flex-direction: column; gap: 5px; }
            .lf-point-meta { display: flex; gap: 6px; }
            .lf-point-meta input { font-size: 11.5px; padding: 4px 7px; }
            .lf-point-actions { display: flex; flex-direction: column; gap: 3px; }
            .lf-icon-btn {
                border: 1px solid #e2e8f0;
                background: #f8fafc;
                color: #64748b;
                border-radius: 5px;
                width: 24px;
                height: 22px;
                font-size: 11px;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            .lf-icon-btn:hover { background: #e2e8f0; color: #0f172a; }
            .lf-icon-btn.del:hover { background: #ffe4e6; color: #be123c; border-color: #fecdd3; }
            .lf-overview-pane { flex: 1; overflow-y: auto; padding: 22px 28px 40px; background: #f8fafc; display: none; }
            .lf-overview-pane.active { display: block; }
            .lf-overview-card {
                background: #ffffff;
                border: 1px solid #cbd5e1;
                border-radius: 12px;
                padding: 16px 20px;
                margin-bottom: 14px;
                box-shadow: 0 2px 6px rgba(15,23,42,0.04);
            }
            .lf-toast {
                position: fixed;
                bottom: 24px;
                left: 50%;
                transform: translateX(-50%);
                background: #1e1b4b;
                color: #ffffff;
                padding: 9px 16px;
                border-radius: 999px;
                font-size: 12.5px;
                font-weight: 600;
                box-shadow: 0 8px 24px rgba(15,23,42,0.3);
                z-index: 100000;
                opacity: 0;
                pointer-events: none;
                transition: opacity 0.2s ease;
            }
            .lf-toast.show { opacity: 1; }
        `;
        document.head.appendChild(st);
    }

    function showToast(msg) {
        let t = document.getElementById('lfFlowToast');
        if (!t) {
            t = document.createElement('div');
            t.id = 'lfFlowToast';
            t.className = 'lf-toast';
            document.body.appendChild(t);
        }
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(t._timer);
        t._timer = setTimeout(() => t.classList.remove('show'), 2200);
    }

    let studioState = {
        bookNum: '58',
        bookName: 'Hebrews',
        chapterNum: '1',
        startVerse: 1,
        endVerse: 4,
        maxVerse: 14,
        mode: 'simple',
        tab: 'studio',
        parsed: { nodes: [], roots: [] },
        collapsed: {}
    };

    function currentPassageKey() {
        return `${studioState.bookNum}_${studioState.chapterNum}:${studioState.startVerse}-${studioState.endVerse}`;
    }

    function currentPassageTitle() {
        return studioState.startVerse === studioState.endVerse
            ? `${studioState.bookName} ${studioState.chapterNum}:${studioState.startVerse}`
            : `${studioState.bookName} ${studioState.chapterNum}:${studioState.startVerse}–${studioState.endVerse}`;
    }

    function getOrCreatePassageData() {
        const store = loadStudioStore();
        const key = currentPassageKey();
        let entry = store.passages[key];
        const { nodes, roots } = studioState.parsed;

        if (!entry) {
            const firstL0 = nodes.find((n) => n.level === 0) || nodes[0] || null;
            const anchorUid = firstL0 ? firstL0.uid : null;
            entry = {
                key,
                bookNum: studioState.bookNum,
                bookName: studioState.bookName,
                chapterNum: studioState.chapterNum,
                startVerse: studioState.startVerse,
                endVerse: studioState.endVerse,
                anchorUid,
                tagOverrides: {},
                customTagLabels: {},
                skeleton: buildDefaultSkeleton(nodes, anchorUid),
                skeletonEdited: false,
                exegeticalSubject: '',
                exegeticalComplement: '',
                homileticalProposition: '',
                points: buildDefaultPoints(nodes, roots, {}),
                pointsEdited: false,
                updatedAt: Date.now()
            };
            store.passages[key] = entry;
            saveStudioStore(store);
        } else {
            if (!entry.anchorUid && nodes.length > 0) {
                const firstL0 = nodes.find((n) => n.level === 0) || nodes[0];
                entry.anchorUid = firstL0.uid;
            }
            if (!entry.skeletonEdited && !entry.skeleton && nodes.length > 0) {
                entry.skeleton = buildDefaultSkeleton(nodes, entry.anchorUid);
            }
            if (!entry.pointsEdited && (!entry.points || entry.points.length === 0) && nodes.length > 0) {
                entry.points = buildDefaultPoints(nodes, roots, entry.tagOverrides || {}, entry.customTagLabels || {});
            }
        }
        return entry;
    }

    function updatePassageData(mutator) {
        const store = loadStudioStore();
        const key = currentPassageKey();
        let entry = store.passages[key] || getOrCreatePassageData();
        mutator(entry);
        entry.updatedAt = Date.now();
        store.passages[key] = entry;
        saveStudioStore(store);
        const statusEl = document.getElementById('lfSaveIndicator');
        if (statusEl) {
            statusEl.textContent = 'Saved';
            clearTimeout(statusEl._t);
            statusEl._t = setTimeout(() => { statusEl.textContent = 'Auto-saved'; }, 1200);
        }
        return entry;
    }

    function wrapTextLines(text, maxChars) {
        const words = String(text || '').split(/\s+/).filter(Boolean);
        const lines = [];
        let cur = '';
        words.forEach((w) => {
            if (!cur) cur = w;
            else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
            else { lines.push(cur); cur = w; }
        });
        if (cur) lines.push(cur);
        return lines.length ? lines : [''];
    }

    function buildExportSvg({ theme = 'light', includeBigIdea = true } = {}) {
        const entry = getOrCreatePassageData();
        const { roots } = studioState.parsed;
        const isDark = theme === 'dark';
        const isTransparent = theme === 'transparent';

        const bgFill = isTransparent ? 'none' : isDark ? '#0f172a' : '#f8fafc';
        const cardFill = isDark ? '#1e293b' : '#ffffff';
        const cardStroke = isDark ? '#334155' : '#cbd5e1';
        const anchorFill = isDark ? '#1e1b4b' : '#eef2ff';
        const anchorStroke = isDark ? '#818cf8' : '#3730a3';
        const textFill = isDark ? '#f1f5f9' : '#0f172a';
        const subTextFill = isDark ? '#94a3b8' : '#475569';
        const lineStroke = isDark ? 'rgba(148,163,184,0.45)' : 'rgba(100,116,139,0.45)';

        const W = 1280;
        const PAD_X = 48;
        const INDENT_X = 44;
        let curY = 44;
        const svgParts = [];

        svgParts.push(
            `<text x="${PAD_X}" y="${curY + 24}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="24" font-weight="800" fill="${isDark ? '#e0e7ff' : '#1e1b4b'}">${escapeXml(currentPassageTitle())}</text>`
        );
        svgParts.push(
            `<text x="${W - PAD_X}" y="${curY + 22}" text-anchor="end" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="13" font-weight="600" fill="${subTextFill}">${studioState.mode === 'grammar' ? 'Discourse Grammar Hierarchy' : 'Thought Flow Diagram'}</text>`
        );
        curY += 46;

        if (includeBigIdea && entry.homileticalProposition && entry.homileticalProposition.trim()) {
            const propLines = wrapTextLines(entry.homileticalProposition.trim(), 96);
            const boxH = 34 + propLines.length * 22;
            svgParts.push(
                `<rect x="${PAD_X}" y="${curY}" width="${W - PAD_X * 2}" height="${boxH}" rx="10" fill="${isDark ? '#1e293b' : '#eef2ff'}" stroke="${anchorStroke}" stroke-width="1.5"/>`
            );
            svgParts.push(
                `<text x="${PAD_X + 16}" y="${curY + 20}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="11" font-weight="800" letter-spacing="1" fill="${isDark ? '#a5b4fc' : '#3730a3'}">BIG IDEA / PROPOSITION</text>`
            );
            propLines.forEach((ln, idx) => {
                svgParts.push(
                    `<text x="${PAD_X + 16}" y="${curY + 42 + idx * 22}" font-family="Georgia,serif" font-size="16" font-weight="600" fill="${textFill}">${escapeXml(ln)}</text>`
                );
            });
            curY += boxH + 22;
        }

        const positioned = [];
        const connectors = [];

        function layoutNode(node, depth, parentBox) {
            const x = PAD_X + Math.min(depth, 6) * INDENT_X;
            const w = Math.max(360, W - x - PAD_X);
            const isAnchor = node.uid === entry.anchorUid;
            const tagId = (entry.tagOverrides && entry.tagOverrides[node.uid]) || node.defaultTagId;
            const tag = TAG_MAP[tagId] || TAG_MAP.detail;
            const maxChars = Math.max(36, Math.floor((w - 36) / 8.2));
            const lines = wrapTextLines(node.text, maxChars);
            const h = 38 + lines.length * 22 + 10;
            const y = curY;
            const box = { node, x, y, w, h, depth, isAnchor, tag, lines };
            positioned.push(box);

            if (parentBox) {
                connectors.push({ px: parentBox.x + 20, py: parentBox.y + parentBox.h, cx: x, cy: y + 24, color: isDark ? lineStroke : tag.color });
            }

            curY += h + (depth === 0 ? 14 : 10);
            if (!studioState.collapsed[node.uid] && node.children.length > 0) {
                node.children.forEach((ch) => layoutNode(ch, depth + 1, box));
            }
        }

        roots.forEach((r) => layoutNode(r, 0, null));

        connectors.forEach((c) => {
            svgParts.push(
                `<path d="M ${c.px} ${c.py} L ${c.px} ${c.cy} L ${c.cx} ${c.cy}" fill="none" stroke="${c.color}" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
            );
            svgParts.push(`<circle cx="${c.cx}" cy="${c.cy}" r="3" fill="${c.color}" fill-opacity="0.65"/>`);
        });

        positioned.forEach((b) => {
            const nodeTagId = (entry.tagOverrides && entry.tagOverrides[b.node.uid]) || b.node.defaultTagId;
            const resolvedLabel = getDisplayTagLabel(b.tag, nodeTagId, entry.customTagLabels || {}, b.node.uid, studioState.mode);
            const labelText = studioState.mode === 'grammar'
                ? `L${b.node.level} · ${b.node.code} · ${resolvedLabel}`
                : resolvedLabel;
            const stroke = b.isAnchor ? anchorStroke : cardStroke;
            const fill = b.isAnchor ? anchorFill : cardFill;
            const sw = b.isAnchor ? 2.5 : 1.3;

            svgParts.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`);

            let badgeX = b.x + 14;
            if (b.isAnchor) {
                svgParts.push(`<rect x="${badgeX}" y="${b.y + 10}" width="124" height="20" rx="10" fill="#3730a3"/>`);
                svgParts.push(
                    `<text x="${badgeX + 62}" y="${b.y + 24}" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff">★ ANCHOR TRUTH</text>`
                );
                badgeX += 132;
            }

            const pillW = Math.min(b.w - (badgeX - b.x) - 62, Math.max(76, labelText.length * 6.8 + 18));
            svgParts.push(
                `<rect x="${badgeX}" y="${b.y + 10}" width="${pillW}" height="20" rx="10" fill="${isDark ? '#0f172a' : b.tag.bg}" stroke="${isDark ? b.tag.color : b.tag.border}" stroke-width="1"/>`
            );
            svgParts.push(
                `<text x="${badgeX + 9}" y="${b.y + 24}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="11" font-weight="700" fill="${isDark ? '#e2e8f0' : b.tag.color}">${escapeXml(labelText)}</text>`
            );

            svgParts.push(
                `<rect x="${b.x + b.w - 46}" y="${b.y + 10}" width="34" height="20" rx="5" fill="${isDark ? '#422006' : '#fef9c3'}" stroke="${isDark ? '#a16207' : '#fde047'}" stroke-width="1"/>`
            );
            svgParts.push(
                `<text x="${b.x + b.w - 29}" y="${b.y + 24}" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="10.5" font-weight="700" fill="${isDark ? '#fde047' : '#854d0e'}">v${b.node.verseNum}</text>`
            );

            b.lines.forEach((ln, idx) => {
                svgParts.push(
                    `<text x="${b.x + 15}" y="${b.y + 52 + idx * 22}" font-family="Georgia,Times New Roman,serif" font-size="${b.isAnchor ? 15.5 : 14.5}" font-weight="${b.isAnchor ? '700' : '400'}" fill="${textFill}">${escapeXml(ln)}</text>`
                );
            });
        });

        const totalH = Math.max(300, curY + 34);
        const bgRect = bgFill !== 'none' ? `<rect x="0" y="0" width="${W}" height="${totalH}" fill="${bgFill}"/>` : '';
        return {
            width: W,
            height: totalH,
            svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${totalH}" viewBox="0 0 ${W} ${totalH}">${bgRect}${svgParts.join('')}</svg>`
        };
    }

    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 200);
    }

    function exportSvgFile(theme) {
        const { svg } = buildExportSvg({ theme, includeBigIdea: true });
        const safeName = currentPassageTitle().replace(/[^a-z0-9]+/gi, '_').toLowerCase();
        downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `lexflow_${safeName}.svg`);
        showToast('Vector SVG downloaded!');
    }

    function exportPngSlide(theme) {
        const { svg, width, height } = buildExportSvg({ theme, includeBigIdea: true });
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
            const scale = 2;
            const slideW = Math.max(1920, width * scale);
            const slideH = Math.max(1080, height * scale);
            const canvas = document.createElement('canvas');
            canvas.width = slideW;
            canvas.height = slideH;
            const ctx = canvas.getContext('2d');
            if (theme !== 'transparent') {
                ctx.fillStyle = theme === 'dark' ? '#0f172a' : '#f8fafc';
                ctx.fillRect(0, 0, slideW, slideH);
            }
            const fitScale = Math.min((slideW - 80) / width, (slideH - 80) / height);
            const drawW = width * fitScale;
            const drawH = height * fitScale;
            ctx.drawImage(img, (slideW - drawW) / 2, (slideH - drawH) / 2, drawW, drawH);
            URL.revokeObjectURL(url);
            canvas.toBlob((pngBlob) => {
                if (!pngBlob) return;
                const safeName = currentPassageTitle().replace(/[^a-z0-9]+/gi, '_').toLowerCase();
                downloadBlob(pngBlob, `lexflow_${safeName}_${theme}.png`);
                showToast(`PNG Slide (${theme}) downloaded!`);
            }, 'image/png');
        };
        img.onerror = () => { URL.revokeObjectURL(url); showToast('Could not render PNG — try SVG export.'); };
        img.src = url;
    }

    function buildMarkdownOutline(entry) {
        const title = entry.startVerse === entry.endVerse
            ? `${entry.bookName} ${entry.chapterNum}:${entry.startVerse}`
            : `${entry.bookName} ${entry.chapterNum}:${entry.startVerse}–${entry.endVerse}`;
        const lines = [`# ${title}`, ''];
        if (entry.homileticalProposition && entry.homileticalProposition.trim()) {
            lines.push(`**Big Idea (Homiletical Proposition):** ${entry.homileticalProposition.trim()}`, '');
        }
        if ((entry.exegeticalSubject || '').trim() || (entry.exegeticalComplement || '').trim()) {
            lines.push('## Exegetical Idea');
            if (entry.exegeticalSubject.trim()) lines.push(`- **Subject:** ${entry.exegeticalSubject.trim()}`);
            if (entry.exegeticalComplement.trim()) lines.push(`- **Complement:** ${entry.exegeticalComplement.trim()}`);
            lines.push('');
        }
        if (entry.skeleton && entry.skeleton.trim()) {
            lines.push('## Grammatical Skeleton', entry.skeleton.trim(), '');
        }
        if (entry.points && entry.points.length > 0) {
            lines.push('## Supporting Outline');
            entry.points.forEach((pt, idx) => {
                const meta = [pt.ref, pt.tag].filter(Boolean).join(' · ');
                lines.push(`${toRoman(idx + 1)}. ${pt.text || '(Untitled point)'}${meta ? ` *(${meta})*` : ''}`);
            });
            lines.push('');
        }
        return lines.join('\n');
    }

    function copyOutlineToClipboard() {
        const md = buildMarkdownOutline(getOrCreatePassageData());
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(md).then(() => showToast('Sermon / Study Outline copied!'));
        } else {
            const ta = document.createElement('textarea');
            ta.value = md;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            showToast('Sermon / Study Outline copied!');
        }
    }

    function exportPrintableStudySheet() {
        const entry = getOrCreatePassageData();
        const { svg } = buildExportSvg({ theme: 'light', includeBigIdea: false });
        const pointsHtml = (entry.points || [])
            .map((pt, idx) => {
                const meta = [pt.ref, pt.tag].filter(Boolean).join(' · ');
                return `<li><strong>${toRoman(idx + 1)}.</strong> ${escapeHtml(pt.text || '')}${meta ? ` <span class="meta">(${escapeHtml(meta)})</span>` : ''}</li>`;
            })
            .join('');

        const win = window.open('', '_blank', 'width=1000,height=850');
        if (!win) {
            showToast('Please allow pop-ups to print PDF.');
            return;
        }
        win.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(currentPassageTitle())} — LexFlow Study Sheet</title>
<style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 28px 36px; line-height: 1.5; }
    h1 { font-size: 22px; color: #1e1b4b; margin: 0 0 14px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
    .diagram { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; background: #f8fafc; margin-bottom: 20px; }
    .diagram svg { width: 100%; height: auto; display: block; }
    .sec { margin-bottom: 16px; page-break-inside: avoid; }
    .sec h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #3730a3; margin: 0 0 6px; }
    .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; font-size: 14px; white-space: pre-wrap; }
    .big-idea { background: #eef2ff; border-color: #818cf8; font-family: Georgia, serif; font-size: 16px; font-weight: 600; }
    ul { list-style: none; padding: 0; margin: 0; }
    li { padding: 5px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .meta { color: #64748b; font-size: 12px; }
    @media print { body { margin: 14mm; } }
</style>
</head>
<body>
    <h1>${escapeHtml(currentPassageTitle())} — Thought Flow &amp; Big Idea</h1>
    <div class="diagram">${svg}</div>
    ${entry.homileticalProposition ? `<div class="sec"><h2>Homiletical Proposition (Big Idea)</h2><div class="box big-idea">${escapeHtml(entry.homileticalProposition)}</div></div>` : ''}
    ${(entry.exegeticalSubject || entry.exegeticalComplement) ? `<div class="sec"><h2>Exegetical Idea (Then &amp; There)</h2><div class="box"><strong>Subject:</strong> ${escapeHtml(entry.exegeticalSubject || '—')}\n<strong>Complement:</strong> ${escapeHtml(entry.exegeticalComplement || '—')}</div></div>` : ''}
    ${entry.skeleton ? `<div class="sec"><h2>Grammatical Skeleton</h2><div class="box">${escapeHtml(entry.skeleton)}</div></div>` : ''}
    ${pointsHtml ? `<div class="sec"><h2>Supporting Outline</h2><ul>${pointsHtml}</ul></div>` : ''}
</body>
</html>`);
        win.document.close();
        setTimeout(() => {
            try { win.focus(); win.print(); } catch (e) {}
        }, 300);
    }

    function renderTreeNode(node, entry) {
        const isAnchor = node.uid === entry.anchorUid;
        const tagId = (entry.tagOverrides && entry.tagOverrides[node.uid]) || node.defaultTagId;
        const tag = TAG_MAP[tagId] || TAG_MAP.detail;
        const isCollapsed = Boolean(studioState.collapsed[node.uid]);
        const hasChildren = node.children.length > 0;

        const wrap = document.createElement('div');
        wrap.className = 'lf-node-wrap';

        const card = document.createElement('div');
        card.className = `lf-card${isAnchor ? ' is-anchor' : ''}${node.attachDir === 'down' ? ' is-attach-down' : ''}${node.isParallelList ? ' is-parallel-item' : ''}`;

        const head = document.createElement('div');
        head.className = 'lf-card-head';

        const starBtn = document.createElement('button');
        starBtn.type = 'button';
        starBtn.className = `lf-star-btn${isAnchor ? ' active' : ''}`;
        starBtn.title = isAnchor ? 'Anchor Truth of this passage' : 'Set as the 1 Anchor Truth';
        starBtn.textContent = isAnchor ? '★' : '☆';
        starBtn.onclick = () => {
            updatePassageData((d) => {
                d.anchorUid = node.uid;
                if (!d.skeletonEdited) d.skeleton = buildDefaultSkeleton(studioState.parsed.nodes, d.anchorUid);
            });
            renderStudioBody();
        };
        head.appendChild(starBtn);

        if (isAnchor) {
            const anchorPill = document.createElement('span');
            anchorPill.className = 'lf-anchor-pill';
            anchorPill.textContent = 'Anchor Truth';
            head.appendChild(anchorPill);
        }

        if (studioState.mode === 'grammar') {
            const codeBadge = document.createElement('span');
            codeBadge.className = 'lf-code-badge';
            codeBadge.textContent = `L${node.level} · ${node.code}`;
            head.appendChild(codeBadge);
        }

        const sel = document.createElement('select');
        sel.className = `lf-tag-select${tagId === 'custom' ? ' is-custom-amber' : ''}`;
        sel.style.backgroundColor = tag.bg;
        sel.style.color = tag.color;
        sel.style.borderColor = tag.border;
        sel.title = 'Click to change clause function';
        QUESTION_TAGS.forEach((opt) => {
            const o = document.createElement('option');
            o.value = opt.id;
            o.textContent = studioState.mode === 'grammar' ? opt.grammar : opt.simple;
            if (opt.id === tagId) o.selected = true;
            sel.appendChild(o);
        });
        sel.onchange = () => {
            const pickedVal = sel.value;
            updatePassageData((d) => {
                if (!d.tagOverrides) d.tagOverrides = {};
                d.tagOverrides[node.uid] = pickedVal;
            });
            renderFlowchartCanvas();
            if (pickedVal === 'custom') {
                setTimeout(() => {
                    const inp = document.querySelector(`.lf-custom-tag-input[data-custom-uid="${CSS.escape(node.uid)}"]`);
                    if (inp) inp.focus();
                }, 20);
            }
        };
        head.appendChild(sel);

        if (tagId === 'custom') {
            const customInput = document.createElement('input');
            customInput.type = 'text';
            customInput.className = 'lf-custom-tag-input';
            customInput.dataset.customUid = node.uid;
            customInput.placeholder = 'Type custom label…';
            customInput.value = (entry.customTagLabels && entry.customTagLabels[node.uid]) || '';
            customInput.title = 'Enter your custom clause label (auto-saved)';
            customInput.oninput = () => {
                const val = customInput.value;
                updatePassageData((d) => {
                    if (!d.customTagLabels) d.customTagLabels = {};
                    d.customTagLabels[node.uid] = val;
                });
            };
            customInput.onkeydown = (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    customInput.blur();
                }
            };
            head.appendChild(customInput);
        }

        if (node.attachDir === 'down') {
            const dirPill = document.createElement('span');
            dirPill.className = 'lf-attach-badge';
            dirPill.title = 'Attached downward to the main clause below it';
            dirPill.textContent = '↓ Leads into head';
            head.appendChild(dirPill);
        }
        if (node.isParallelList && tagId !== 'parallel') {
            const parPill = document.createElement('span');
            parPill.className = 'lf-parallel-badge';
            parPill.title = 'Parallel list item aligned with sibling thought';
            parPill.textContent = '∥ Parallel';
            head.appendChild(parPill);
        }

        if (hasChildren) {
            const colBtn = document.createElement('button');
            colBtn.type = 'button';
            colBtn.className = 'lf-collapse-btn';
            colBtn.textContent = isCollapsed ? `+ ${node.children.length} hidden` : `− ${node.children.length}`;
            colBtn.onclick = () => {
                studioState.collapsed[node.uid] = !isCollapsed;
                renderFlowchartCanvas();
            };
            head.appendChild(colBtn);
        }

        const vBadge = document.createElement('span');
        vBadge.className = 'lf-vbadge';
        vBadge.textContent = `v${node.verseNum}`;
        head.appendChild(vBadge);

        const body = document.createElement('div');
        body.className = 'lf-card-text';
        body.textContent = node.text;

        card.appendChild(head);
        card.appendChild(body);
        wrap.appendChild(card);

        if (hasChildren && !isCollapsed) {
            const kids = document.createElement('div');
            kids.className = 'lf-tree-children';
            node.children.forEach((ch) => kids.appendChild(renderTreeNode(ch, entry)));
            wrap.appendChild(kids);
        }

        return wrap;
    }

    function renderFlowchartCanvas() {
        const container = document.getElementById('lfFlowCanvasScroll');
        if (!container) return;
        const entry = getOrCreatePassageData();
        const { nodes, roots } = studioState.parsed;

        container.innerHTML = '';
        if (nodes.length === 0) {
            container.innerHTML = `<div style="padding:32px;text-align:center;color:#64748b;font-size:14px;">No verses found in ${escapeHtml(currentPassageTitle())}. Adjust the verse range above.</div>`;
            return;
        }

        const rootList = document.createElement('div');
        rootList.className = 'lf-root-list';
        roots.forEach((r) => rootList.appendChild(renderTreeNode(r, entry)));
        container.appendChild(rootList);

        const indentedCount = nodes.filter((n) => n.level > 0).length;
        const metaEl = document.getElementById('lfCanvasMeta');
        if (metaEl) {
            metaEl.textContent =
                indentedCount > 0
                    ? `${nodes.length} clauses (${indentedCount} indented) · Click ★ to set Anchor Truth`
                    : `${nodes.length} clauses · Tip: Indent lines with Tab in LexFlow to create visual branches`;
        }
    }

    function renderSupportingPoints(entry) {
        const listEl = document.getElementById('lfPointsList');
        if (!listEl) return;
        listEl.innerHTML = '';

        const pts = entry.points || [];
        if (pts.length === 0) {
            const empty = document.createElement('div');
            empty.style.cssText = 'font-size:12px;color:#64748b;padding:6px 2px;';
            empty.textContent = 'No supporting points yet. Click "+ Add Point" or "Re-draft".';
            listEl.appendChild(empty);
            return;
        }

        pts.forEach((pt, idx) => {
            const row = document.createElement('div');
            row.className = 'lf-point-row';

            const num = document.createElement('div');
            num.className = 'lf-point-num';
            num.textContent = `${toRoman(idx + 1)}.`;

            const inputsWrap = document.createElement('div');
            inputsWrap.className = 'lf-point-inputs';

            const textInput = document.createElement('input');
            textInput.type = 'text';
            textInput.className = 'lf-input';
            textInput.value = pt.text || '';
            textInput.placeholder = 'Type supporting point in your own words...';
            textInput.oninput = () => {
                updatePassageData((d) => {
                    d.pointsEdited = true;
                    if (d.points[idx]) d.points[idx].text = textInput.value;
                });
            };

            const metaRow = document.createElement('div');
            metaRow.className = 'lf-point-meta';

            const refInput = document.createElement('input');
            refInput.type = 'text';
            refInput.className = 'lf-input';
            refInput.style.width = '78px';
            refInput.value = pt.ref || '';
            refInput.placeholder = 'v.1–2';
            refInput.oninput = () => {
                updatePassageData((d) => {
                    d.pointsEdited = true;
                    if (d.points[idx]) d.points[idx].ref = refInput.value;
                });
            };

            const tagInput = document.createElement('input');
            tagInput.type = 'text';
            tagInput.className = 'lf-input';
            tagInput.value = pt.tag || '';
            tagInput.placeholder = 'Question / Function (e.g., Why?, How?, So What?)';
            tagInput.oninput = () => {
                updatePassageData((d) => {
                    d.pointsEdited = true;
                    if (d.points[idx]) d.points[idx].tag = tagInput.value;
                });
            };

            metaRow.appendChild(refInput);
            metaRow.appendChild(tagInput);
            inputsWrap.appendChild(textInput);
            inputsWrap.appendChild(metaRow);

            const actions = document.createElement('div');
            actions.className = 'lf-point-actions';

            const upBtn = document.createElement('button');
            upBtn.type = 'button';
            upBtn.className = 'lf-icon-btn';
            upBtn.textContent = '↑';
            upBtn.title = 'Move up';
            upBtn.disabled = idx === 0;
            upBtn.onclick = () => {
                const updated = updatePassageData((d) => {
                    d.pointsEdited = true;
                    if (idx > 0) {
                        const tmp = d.points[idx - 1];
                        d.points[idx - 1] = d.points[idx];
                        d.points[idx] = tmp;
                    }
                });
                renderSupportingPoints(updated);
            };

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'lf-icon-btn del';
            delBtn.textContent = '×';
            delBtn.title = 'Remove point';
            delBtn.onclick = () => {
                const updated = updatePassageData((d) => {
                    d.pointsEdited = true;
                    d.points.splice(idx, 1);
                });
                renderSupportingPoints(updated);
            };

            actions.appendChild(upBtn);
            actions.appendChild(delBtn);

            row.appendChild(num);
            row.appendChild(inputsWrap);
            row.appendChild(actions);
            listEl.appendChild(row);
        });
    }

    function renderBuilderPanel() {
        const entry = getOrCreatePassageData();
        const titleEl = document.getElementById('lfBuilderTitle');
        if (titleEl) titleEl.textContent = `Paragraph Builder · ${currentPassageTitle()}`;

        const skelEl = document.getElementById('lfSkeletonInput');
        if (skelEl) {
            skelEl.value = entry.skeleton || '';
            skelEl.oninput = () => {
                updatePassageData((d) => { d.skeleton = skelEl.value; d.skeletonEdited = true; });
            };
        }

        const subjEl = document.getElementById('lfExegSubjectInput');
        if (subjEl) {
            subjEl.value = entry.exegeticalSubject || '';
            subjEl.oninput = () => { updatePassageData((d) => { d.exegeticalSubject = subjEl.value; }); };
        }

        const compEl = document.getElementById('lfExegCompInput');
        if (compEl) {
            compEl.value = entry.exegeticalComplement || '';
            compEl.oninput = () => { updatePassageData((d) => { d.exegeticalComplement = compEl.value; }); };
        }

        const propEl = document.getElementById('lfHomPropInput');
        if (propEl) {
            propEl.value = entry.homileticalProposition || '';
            propEl.oninput = () => { updatePassageData((d) => { d.homileticalProposition = propEl.value; }); };
        }

        renderSupportingPoints(entry);
    }

    function renderChapterOverview() {
        const pane = document.getElementById('lfOverviewPane');
        if (!pane) return;
        const store = loadStudioStore();
        const items = Object.values(store.passages || {})
            .filter((p) => String(p.bookNum) === String(studioState.bookNum) && String(p.chapterNum) === String(studioState.chapterNum))
            .sort((a, b) => (a.startVerse || 0) - (b.startVerse || 0));

        pane.innerHTML = '';

        const header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;';
        header.innerHTML = `<div><h3 style="margin:0;font-size:17px;color:#1e1b4b;">${escapeHtml(studioState.bookName)} ${escapeHtml(studioState.chapterNum)} — Chapter Overview</h3><div style="font-size:12px;color:#64748b;">All saved paragraph Big Ideas and outlines for this chapter</div></div>`;
        const copyAllBtn = document.createElement('button');
        copyAllBtn.type = 'button';
        copyAllBtn.className = 'lf-btn lf-btn-primary';
        copyAllBtn.textContent = 'Copy Full Chapter Outline';
        copyAllBtn.onclick = () => {
            const fullMd = items.map((it) => buildMarkdownOutline(it)).join('\n---\n\n');
            if (!fullMd) { showToast('No saved paragraphs in this chapter yet.'); return; }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(fullMd).then(() => showToast('Full chapter outline copied!'));
            }
        };
        header.appendChild(copyAllBtn);
        pane.appendChild(header);

        if (items.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'lf-overview-card';
            empty.style.color = '#64748b';
            empty.textContent = 'Save your Exegetical Idea or Homiletical Proposition on any paragraph range to see it stacked here.';
            pane.appendChild(empty);
            return;
        }

        items.forEach((it) => {
            const card = document.createElement('div');
            card.className = 'lf-overview-card';
            const refLabel = it.startVerse === it.endVerse
                ? `${it.bookName} ${it.chapterNum}:${it.startVerse}`
                : `${it.bookName} ${it.chapterNum}:${it.startVerse}–${it.endVerse}`;

            const ptsHtml = (it.points || [])
                .map((pt, i) => `<li style="margin:3px 0;font-size:13px;"><strong>${toRoman(i + 1)}.</strong> ${escapeHtml(pt.text || '')} <span style="color:#64748b;font-size:11.5px;">${escapeHtml([pt.ref, pt.tag].filter(Boolean).join(' · '))}</span></li>`)
                .join('');

            card.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                    <strong style="font-size:15px;color:#3730a3;">${escapeHtml(refLabel)}</strong>
                    <button type="button" class="lf-btn lf-btn-xs" data-open-range="${it.startVerse}-${it.endVerse}">Edit Paragraph</button>
                </div>
                ${it.homileticalProposition ? `<div style="background:#eef2ff;border-left:3px solid #4338ca;padding:8px 12px;border-radius:6px;margin-bottom:8px;font-family:Georgia,serif;font-size:14.5px;font-weight:600;color:#1e1b4b;">${escapeHtml(it.homileticalProposition)}</div>` : ''}
                ${(it.exegeticalSubject || it.exegeticalComplement) ? `<div style="font-size:12.5px;color:#334155;margin-bottom:8px;"><strong>Exegetical:</strong> ${escapeHtml(it.exegeticalSubject || '')} ${escapeHtml(it.exegeticalComplement || '')}</div>` : ''}
                ${ptsHtml ? `<ul style="list-style:none;padding:0;margin:6px 0 0;">${ptsHtml}</ul>` : ''}
            `;
            const openBtn = card.querySelector('[data-open-range]');
            if (openBtn) {
                openBtn.onclick = () => {
                    studioState.startVerse = it.startVerse;
                    studioState.endVerse = it.endVerse;
                    studioState.tab = 'studio';
                    reloadAndRender();
                };
            }
            pane.appendChild(card);
        });
    }

    function renderStudioBody() {
        const ws = document.getElementById('lfWorkspaceSplit');
        const ov = document.getElementById('lfOverviewPane');
        const isOverview = studioState.tab === 'overview';
        if (ws) ws.style.display = isOverview ? 'none' : 'grid';
        if (ov) ov.classList.toggle('active', isOverview);

        document.querySelectorAll('[data-lf-mode]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-lf-mode') === studioState.mode);
        });
        document.querySelectorAll('[data-lf-tab]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-lf-tab') === studioState.tab);
        });

        const chapLbl = document.getElementById('lfRangeChapLabel');
        if (chapLbl) chapLbl.textContent = `${studioState.bookName} ${studioState.chapterNum}:`;
        const sIn = document.getElementById('lfStartVerseIn');
        const eIn = document.getElementById('lfEndVerseIn');
        if (sIn) { sIn.value = studioState.startVerse; sIn.max = studioState.maxVerse; }
        if (eIn) { eIn.value = studioState.endVerse; eIn.max = studioState.maxVerse; }

        if (isOverview) {
            renderChapterOverview();
        } else {
            renderFlowchartCanvas();
            renderBuilderPanel();
        }
    }

    function reloadAndRender() {
        studioState.parsed = readPassageClauses(
            studioState.bookNum,
            studioState.chapterNum,
            studioState.startVerse,
            studioState.endVerse
        );
        renderStudioBody();
    }

    function buildModalDOM() {
        if (document.getElementById('lfFlowModalOverlay')) return;
        ensureStudioStyles();

        const overlay = document.createElement('div');
        overlay.id = 'lfFlowModalOverlay';
        overlay.className = 'modal';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');

        overlay.innerHTML = `
            <div id="lfFlowDialog">
                <div class="lf-flow-topbar">
                    <div class="lf-flow-title">
                        <span style="display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;background:#eef2ff;color:#3730a3;font-size:14px;">❖</span>
                        <span>Flowchart &amp; Big Idea</span>
                    </div>

                    <div class="lf-seg-group">
                        <button type="button" class="lf-seg-btn active" data-lf-mode="simple">Simple Flow</button>
                        <button type="button" class="lf-seg-btn" data-lf-mode="grammar">Discourse Grammar</button>
                    </div>

                    <div class="lf-range-bar">
                        <span id="lfRangeChapLabel">Hebrews 1:</span>
                        <input id="lfStartVerseIn" type="number" min="1" value="1" aria-label="Start verse" />
                        <span>–</span>
                        <input id="lfEndVerseIn" type="number" min="1" value="4" aria-label="End verse" />
                        <button type="button" class="lf-btn lf-btn-xs" id="lfApplyRangeBtn">Apply</button>
                        <button type="button" class="lf-btn lf-btn-xs" id="lfWholeChapBtn" title="Load entire chapter">Whole Ch.</button>
                    </div>

                    <div class="lf-seg-group">
                        <button type="button" class="lf-seg-btn active" data-lf-tab="studio">Workspace</button>
                        <button type="button" class="lf-seg-btn" data-lf-tab="overview">Chapter Overview</button>
                    </div>

                    <div class="lf-export-wrap">
                        <button type="button" class="lf-btn" id="lfOpenWysiwygTopBtn" style="background:linear-gradient(135deg,#0f766e,#4f46e5);color:#ffffff;border-color:transparent;box-shadow:0 2px 10px rgba(79,70,229,0.28);" title="Open Dedicated Full-Screen WYSIWYG Sermon &amp; Lesson Studio"><span>✍️</span><span>Sermon / Lesson Editor</span></button>
                        <button type="button" class="lf-btn lf-btn-primary" id="lfExportToggleBtn">Export ▾</button>
                        <div class="lf-export-menu" id="lfExportMenu">
                            <button type="button" class="lf-export-item" data-lf-exp="png-light"><span>PNG Slide (Light 16:9)</span><span>🖼</span></button>
                            <button type="button" class="lf-export-item" data-lf-exp="png-dark"><span>PNG Slide (Dark 16:9)</span><span>🌙</span></button>
                            <button type="button" class="lf-export-item" data-lf-exp="png-transparent"><span>PNG (Transparent BG)</span><span>✨</span></button>
                            <div class="lf-export-divider"></div>
                            <button type="button" class="lf-export-item" data-lf-exp="svg-light"><span>Vector Diagram (SVG)</span><span>📐</span></button>
                            <button type="button" class="lf-export-item" data-lf-exp="print-pdf"><span>Printable Study Sheet (PDF)</span><span>🖨</span></button>
                            <button type="button" class="lf-export-item" data-lf-exp="copy-md"><span>Copy Sermon Outline</span><span>📋</span></button>
                        </div>
                        <button type="button" class="lf-btn" id="lfCloseModalBtn">✕ Close</button>
                    </div>
                </div>

                <div class="lf-workspace" id="lfWorkspaceSplit">
                    <div class="lf-canvas-pane">
                        <div class="lf-pane-subbar">
                            <span id="lfCanvasMeta">Click ★ to set Anchor Truth · Click any badge to edit Why? / How? / When? / So What?</span>
                            <button type="button" class="lf-btn lf-btn-xs" id="lfSyncFlowBtn">↻ Sync from Editor</button>
                        </div>
                        <div class="lf-canvas-scroll" id="lfFlowCanvasScroll"></div>
                    </div>

                    <div class="lf-builder-pane">
                        <div class="lf-pane-subbar">
                            <strong id="lfBuilderTitle" style="color:#1e1b4b;font-size:12px;">Paragraph Builder</strong>
                            <div style="display:flex;align-items:center;gap:8px;">
                                <span id="lfSaveIndicator" style="color:#059669;font-weight:600;">Auto-saved</span>
                                <button type="button" class="lf-btn lf-btn-xs lf-btn-primary" id="lfPopoutWysiwygBtn" title="Pop out into Full-Screen WYSIWYG Sermon &amp; Lesson Editor">⤢ Full-Screen Editor</button>
                            </div>
                        </div>
                        <div class="lf-builder-scroll">
                            <div class="lf-field-card">
                                <div class="lf-field-head">
                                    <span class="lf-field-label">1. Grammatical Skeleton</span>
                                    <button type="button" class="lf-btn lf-btn-xs" id="lfRepullSkelBtn" title="Overwrite with Level 0 clauses from Thought Flow">↻ Re-pull from Flow</button>
                                </div>
                                <div class="lf-field-hint">Pre-populated from your Level 0 clauses — edit or rewrite freely:</div>
                                <textarea id="lfSkeletonInput" class="lf-textarea" rows="3" placeholder="Main clauses of the paragraph..."></textarea>
                            </div>

                            <div class="lf-field-card">
                                <div class="lf-field-head">
                                    <span class="lf-field-label">2. Exegetical Idea (Then &amp; There)</span>
                                </div>
                                <div class="lf-sub-row">
                                    <label for="lfExegSubjectInput">Subject</label>
                                    <input id="lfExegSubjectInput" class="lf-input" type="text" placeholder="What the author is talking about..." />
                                </div>
                                <div class="lf-sub-row">
                                    <label for="lfExegCompInput">Complement</label>
                                    <textarea id="lfExegCompInput" class="lf-textarea" rows="2" placeholder="What the author says about that subject..."></textarea>
                                </div>
                            </div>

                            <div class="lf-field-card lf-hom-highlight" style="background:#eef2ff;border-color:#c7d2fe;">
                                <div class="lf-field-head">
                                    <span class="lf-field-label">3. Homiletical Proposition (Here &amp; Now)</span>
                                </div>
                                <div class="lf-field-hint">One clear, preachable Big Idea for today's audience:</div>
                                <textarea id="lfHomPropInput" class="lf-textarea" rows="2" placeholder="Because..., we must..."></textarea>
                            </div>

                            <div class="lf-field-card">
                                <div class="lf-field-head">
                                    <span class="lf-field-label">4. Supporting Points (Editable Outline)</span>
                                    <div style="display:flex;gap:5px;">
                                        <button type="button" class="lf-btn lf-btn-xs" id="lfRedraftPtsBtn" title="Regenerate draft points from your L1 branches">↻ Re-draft</button>
                                        <button type="button" class="lf-btn lf-btn-xs lf-btn-primary" id="lfAddPointBtn">+ Add Point</button>
                                    </div>
                                </div>
                                <div class="lf-field-hint">Auto-drafted from your indented branches — edit, reorder, or rewrite any line:</div>
                                <div class="lf-points-list" id="lfPointsList"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="lf-overview-pane" id="lfOverviewPane"></div>
            </div>
        `;

        document.body.appendChild(overlay);

        const closeModal = () => {
            overlay.classList.remove('is-open');
            const m = document.getElementById('lfExportMenu');
            if (m) m.classList.remove('open');
        };

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal();
            const expMenu = document.getElementById('lfExportMenu');
            if (expMenu && !e.target.closest('.lf-export-wrap')) expMenu.classList.remove('open');
        });

        document.getElementById('lfCloseModalBtn').onclick = closeModal;

        const openWysiwygHandler = (e) => {
            if (e) { e.preventDefault(); e.stopPropagation(); }
            if (typeof openSermonWysiwygStudio === 'function') openSermonWysiwygStudio();
        };
        const topWBtn = document.getElementById('lfOpenWysiwygTopBtn');
        const subWBtn = document.getElementById('lfPopoutWysiwygBtn');
        if (topWBtn) topWBtn.onclick = openWysiwygHandler;
        if (subWBtn) subWBtn.onclick = openWysiwygHandler;

        document.addEventListener('keydown', (e) => {
            const wyOv = document.getElementById('lfWysiwygOverlay');
            if (wyOv && wyOv.classList.contains('is-open')) return;
            if (e.key === 'Escape' && overlay.classList.contains('is-open')) closeModal();
        });

        overlay.querySelectorAll('[data-lf-mode]').forEach((btn) => {
            btn.onclick = () => {
                studioState.mode = btn.getAttribute('data-lf-mode');
                renderStudioBody();
            };
        });

        overlay.querySelectorAll('[data-lf-tab]').forEach((btn) => {
            btn.onclick = () => {
                studioState.tab = btn.getAttribute('data-lf-tab');
                renderStudioBody();
            };
        });

        const applyRange = () => {
            const s = Math.max(1, Math.min(studioState.maxVerse, parseInt(document.getElementById('lfStartVerseIn').value, 10) || 1));
            const e = Math.max(s, Math.min(studioState.maxVerse, parseInt(document.getElementById('lfEndVerseIn').value, 10) || s));
            studioState.startVerse = s;
            studioState.endVerse = e;
            studioState.collapsed = {};
            reloadAndRender();
        };

        document.getElementById('lfApplyRangeBtn').onclick = applyRange;
        document.getElementById('lfStartVerseIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') applyRange(); });
        document.getElementById('lfEndVerseIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') applyRange(); });

        document.getElementById('lfWholeChapBtn').onclick = () => {
            studioState.startVerse = 1;
            studioState.endVerse = studioState.maxVerse;
            studioState.collapsed = {};
            reloadAndRender();
        };

        document.getElementById('lfSyncFlowBtn').onclick = () => {
            reloadAndRender();
            showToast('Synced latest indentations from Thought Flow!');
        };

        document.getElementById('lfRepullSkelBtn').onclick = () => {
            const entry = getOrCreatePassageData();
            if (entry.skeletonEdited && entry.skeleton.trim() && !confirm('Replace your edited Grammatical Skeleton with a fresh draft from Thought Flow?')) {
                return;
            }
            const updated = updatePassageData((d) => {
                d.skeleton = buildDefaultSkeleton(studioState.parsed.nodes, d.anchorUid);
                d.skeletonEdited = false;
            });
            document.getElementById('lfSkeletonInput').value = updated.skeleton;
            showToast('Grammatical Skeleton refreshed from Flow.');
        };

        document.getElementById('lfRedraftPtsBtn').onclick = () => {
            const entry = getOrCreatePassageData();
            if (entry.pointsEdited && entry.points.length > 0 && !confirm('Replace your edited Supporting Points with a fresh draft from your Level 1 branches?')) {
                return;
            }
            const updated = updatePassageData((d) => {
                d.points = buildDefaultPoints(studioState.parsed.nodes, studioState.parsed.roots, d.tagOverrides || {}, d.customTagLabels || {});
                d.pointsEdited = false;
            });
            renderSupportingPoints(updated);
            showToast('Supporting Points re-drafted from Flow.');
        };

        document.getElementById('lfAddPointBtn').onclick = () => {
            const updated = updatePassageData((d) => {
                d.pointsEdited = true;
                if (!d.points) d.points = [];
                d.points.push({
                    id: 'pt_' + Math.random().toString(36).slice(2, 8),
                    ref: `v.${studioState.startVerse}`,
                    tag: '',
                    text: ''
                });
            });
            renderSupportingPoints(updated);
            const inputs = document.querySelectorAll('#lfPointsList .lf-point-row input[type="text"]');
            if (inputs.length >= 3) inputs[inputs.length - 3].focus();
        };

        const expToggle = document.getElementById('lfExportToggleBtn');
        const expMenu = document.getElementById('lfExportMenu');
        expToggle.onclick = (e) => {
            e.stopPropagation();
            expMenu.classList.toggle('open');
        };
        expMenu.querySelectorAll('[data-lf-exp]').forEach((item) => {
            item.onclick = () => {
                expMenu.classList.remove('open');
                const action = item.getAttribute('data-lf-exp');
                if (action === 'png-light') exportPngSlide('light');
                else if (action === 'png-dark') exportPngSlide('dark');
                else if (action === 'png-transparent') exportPngSlide('transparent');
                else if (action === 'svg-light') exportSvgFile('light');
                else if (action === 'print-pdf') exportPrintableStudySheet();
                else if (action === 'copy-md') copyOutlineToClipboard();
            };
        });
    }

    function openFlowchartStudio() {
        buildModalDOM();
        const ctx = detectCurrentVisibleContext();
        if (ctx) {
            studioState.bookNum = ctx.bookNum;
            studioState.bookName = ctx.bookName;
            studioState.chapterNum = ctx.chapterNum;
            studioState.startVerse = ctx.startVerse;
            studioState.endVerse = ctx.endVerse;
            studioState.maxVerse = ctx.maxVerse;
        }
        studioState.tab = 'studio';
        studioState.collapsed = {};
        reloadAndRender();
        document.getElementById('lfFlowModalOverlay').classList.add('is-open');
    }

    function injectStudioButton() {
        ensureStudioStyles();

        let btn = document.getElementById('lfFlowOpenBtn');
        if (!btn) {
            btn = document.createElement('button');
            btn.id = 'lfFlowOpenBtn';
            btn.type = 'button';
            btn.innerHTML = '<span>❖</span><span>Flowchart &amp; Big Idea</span>';
            btn.title = 'Open Visual Flowchart, Discourse Grammar & Editable Big Idea Builder';
            btn.addEventListener('mousedown', (e) => e.stopPropagation());
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openFlowchartStudio();
            });
        }

        // Prevent the collapsible toolbar script from hiding this button
        btn.classList.remove('tf-collapsible-body');
        btn.style.setProperty('display', 'inline-flex', 'important');

        const tfHeader = document.querySelector('.tf-header-row');
        const toolbarCard = (tfHeader && tfHeader.parentElement) || getThoughtFlowToolbar();

        if (toolbarCard && toolbarCard.isConnected && toolbarCard.getBoundingClientRect().width > 120) {
            if (window.getComputedStyle(toolbarCard).position === 'static') {
                toolbarCard.style.position = 'relative';
            }
            btn.style.position = 'absolute';
            btn.style.top = '7px';
            btn.style.right = '12px';
            btn.style.bottom = '';
            btn.style.marginLeft = '0';
            btn.style.zIndex = '35';
            if (btn.parentElement !== toolbarCard) {
                toolbarCard.appendChild(btn);
            }
            return;
        }

        // Safe visible fallback until the Thought Flow bar finishes initializing
        btn.style.position = 'fixed';
        btn.style.top = '';
        btn.style.bottom = '18px';
        btn.style.right = '22px';
        btn.style.zIndex = '9990';
        if (btn.parentElement !== document.body) {
            document.body.appendChild(btn);
        }
    }

    // =========================================================================
    // PART 8B: FULL-SCREEN POP-OUT WYSIWYG SERMON & LESSON STUDIO
    // Dedicated full-screen manuscript & outline editor with top quick-access
    // icon bar (Editor, Text Flow Preview, Notes, Outlines, Scripture, Drafts),
    // ministry templates (Sermon, Homiletical, Lesson, Exegetical Sermon),
    // multi-level outline numbering (Roman I.A.1.a, Decimal 1.1.1, Exegetical I.1.a),
    // rich formatting, auto-save, Word/PDF/Rich-Text export.
    // =========================================================================
    const WYSIWYG_STORAGE_KEY = 'lexflow_wysiwyg_studio_v1';
    const wysiwygState = {
        activeDocId: null,
        activeDrawer: null, // null | 'flow' | 'notes' | 'outlines' | 'scripture' | 'drafts'
        fontSizePx: 16,
        savedRange: null,
        saveTimer: 0
    };

    function loadWysiwygStore() {
        try {
            const raw = localStorage.getItem(WYSIWYG_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : null;
            if (parsed && typeof parsed === 'object' && parsed.docs) return parsed;
        } catch (e) {}
        return { docs: {}, lastByPassage: {} };
    }

    function saveWysiwygStore(store) {
        try { localStorage.setItem(WYSIWYG_STORAGE_KEY, JSON.stringify(store)); } catch (e) {}
    }

    function ensureWysiwygStyles() {
        if (document.getElementById('lfWysiwygStudioStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfWysiwygStudioStyles';
        st.textContent = `
            #lfWysiwygOverlay {
                position: fixed;
                inset: 0;
                z-index: 2147483592;
                display: none;
                flex-direction: column;
                background: #f8fafc;
                color: #0f172a;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #lfWysiwygOverlay.is-open { display: flex; }
            html.dark #lfWysiwygOverlay {
                background: #0b1120;
                color: #e2e8f0;
            }
            .lf-wy-header {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 9px 16px;
                background: #ffffff;
                border-bottom: 1px solid #e2e8f0;
                flex-shrink: 0;
            }
            html.dark .lf-wy-header {
                background: #111827;
                border-bottom-color: #1e293b;
            }
            .lf-wy-brand {
                display: flex;
                align-items: center;
                gap: 8px;
                min-width: 0;
            }
            .lf-wy-title-input {
                font-size: 14.5px;
                font-weight: 700;
                color: #0f172a;
                background: transparent;
                border: 1px solid transparent;
                border-radius: 7px;
                padding: 4px 8px;
                min-width: 190px;
                max-width: 310px;
                outline: none;
                transition: border-color 0.14s, background-color 0.14s;
            }
            .lf-wy-title-input:hover, .lf-wy-title-input:focus {
                border-color: #cbd5e1;
                background: #f8fafc;
            }
            html.dark .lf-wy-title-input { color: #f8fafc; }
            html.dark .lf-wy-title-input:hover, html.dark .lf-wy-title-input:focus {
                border-color: #334155;
                background: #1e293b;
            }
            .lf-wy-ref-pill {
                font-size: 11px;
                font-weight: 700;
                padding: 3px 9px;
                border-radius: 999px;
                background: #eef2ff;
                color: #3730a3;
                border: 1px solid #c7d2fe;
                white-space: nowrap;
            }
            html.dark .lf-wy-ref-pill {
                background: rgba(79, 70, 229, 0.25);
                color: #c7d2fe;
                border-color: #4f46e5;
            }
            /* Top Quick-Access Icon Strip */
            .lf-wy-icon-dock {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 3px;
                border-radius: 11px;
                background: #f1f5f9;
                border: 1px solid #e2e8f0;
                flex-wrap: wrap;
            }
            html.dark .lf-wy-icon-dock {
                background: #1e293b;
                border-color: #334155;
            }
            .lf-wy-dock-btn {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 5px 10px;
                border-radius: 8px;
                border: none;
                background: transparent;
                color: #475569;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                transition: all 0.13s ease;
            }
            .lf-wy-dock-btn:hover { background: rgba(99, 102, 241, 0.1); color: #3730a3; }
            .lf-wy-dock-btn.active {
                background: #4f46e5;
                color: #ffffff;
                box-shadow: 0 2px 8px rgba(79, 70, 229, 0.3);
            }
            html.dark .lf-wy-dock-btn { color: #cbd5e1; }
            html.dark .lf-wy-dock-btn:hover { background: rgba(129, 140, 248, 0.16); color: #e0e7ff; }
            html.dark .lf-wy-dock-btn.active { background: #4f46e5; color: #ffffff; }

            /* Formatting & Template Toolbar */
            .lf-wy-toolbar {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 5px;
                padding: 7px 16px;
                background: #f8fafc;
                border-bottom: 1px solid #e2e8f0;
                flex-shrink: 0;
            }
            html.dark .lf-wy-toolbar {
                background: #0f172a;
                border-bottom-color: #1e293b;
            }
            .lf-wy-sep {
                width: 1px;
                height: 20px;
                background: #cbd5e1;
                margin: 0 3px;
            }
            html.dark .lf-wy-sep { background: #334155; }
            .lf-wy-tbtn, .lf-wy-select {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                height: 28px;
                padding: 0 8px;
                border-radius: 7px;
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #334155;
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.12s ease;
            }
            .lf-wy-tbtn:hover, .lf-wy-select:hover { border-color: #6366f1; color: #3730a3; background: #eef2ff; }
            .lf-wy-tbtn.primary { background: #4f46e5; color: #ffffff; border-color: #4f46e5; }
            .lf-wy-tbtn.primary:hover { background: #4338ca; color: #ffffff; }
            html.dark .lf-wy-tbtn, html.dark .lf-wy-select {
                background: #1e293b;
                border-color: #334155;
                color: #e2e8f0;
            }
            html.dark .lf-wy-tbtn:hover, html.dark .lf-wy-select:hover {
                border-color: #818cf8;
                background: #312e81;
                color: #ffffff;
            }
            html.dark .lf-wy-tbtn.primary { background: #4f46e5; color: #ffffff; border-color: #6366f1; }

            /* Main Body: Optional Left Reference Drawer + Centered Full-Screen Editor Sheet */
            .lf-wy-body {
                flex: 1;
                min-height: 0;
                display: flex;
                overflow: hidden;
            }
            .lf-wy-drawer {
                width: 440px;
                max-width: 46vw;
                min-width: 300px;
                display: none;
                flex-direction: column;
                border-right: 1px solid #cbd5e1;
                background: #f1f5f9;
                overflow: hidden;
                flex-shrink: 0;
            }
            .lf-wy-drawer.open { display: flex; }
            html.dark .lf-wy-drawer {
                background: #0b1120;
                border-right-color: #1e293b;
            }
            @media (max-width: 900px) {
                .lf-wy-drawer.open {
                    position: fixed;
                    left: 0;
                    top: 102px;
                    bottom: 34px;
                    width: min(440px, 92vw);
                    max-width: 92vw;
                    z-index: 30;
                    box-shadow: 12px 0 36px rgba(0, 0, 0, 0.35);
                }
            }
            .lf-wy-drawer-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 9px 14px;
                background: #ffffff;
                border-bottom: 1px solid #e2e8f0;
                flex-shrink: 0;
            }
            html.dark .lf-wy-drawer-head {
                background: #111827;
                border-bottom-color: #1e293b;
            }
            .lf-wy-drawer-scroll {
                flex: 1;
                overflow-y: auto;
                padding: 14px;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .lf-wy-ref-card {
                background: #ffffff;
                border: 1px solid #cbd5e1;
                border-radius: 10px;
                padding: 10px 12px;
                font-size: 12.5px;
                line-height: 1.5;
            }
            html.dark .lf-wy-ref-card {
                background: #111827;
                border-color: #273449;
                color: #e2e8f0;
            }
            .lf-wy-canvas-wrap {
                flex: 1;
                min-width: 0;
                overflow-y: auto;
                padding: 26px 24px 72px;
                background: #eef2f7;
                display: flex;
                justify-content: center;
                align-items: flex-start;
            }
            html.dark .lf-wy-canvas-wrap {
                background: #060913;
            }
            .lf-wy-sheet {
                width: min(860px, 100%);
                min-height: calc(100vh - 210px);
                background: #ffffff;
                color: #0f172a;
                border: 1px solid #cbd5e1;
                border-radius: 14px;
                box-shadow: 0 14px 40px rgba(15, 23, 42, 0.08);
                padding: 42px 54px 64px;
                outline: none;
                font-family: Georgia, "Times New Roman", serif;
                font-size: 16px;
                line-height: 1.75;
                user-select: text !important;
                -webkit-user-select: text !important;
            }
            @media (max-width: 700px) {
                .lf-wy-sheet { padding: 24px 20px 48px; }
            }
            html.dark .lf-wy-sheet {
                background: #111827;
                color: #f1f5f9;
                border-color: #1e293b;
                box-shadow: 0 18px 48px rgba(0, 0, 0, 0.48);
            }
            .lf-wy-sheet h1 {
                font-family: 'Inter', sans-serif;
                font-size: 1.65em;
                font-weight: 800;
                margin: 0 0 0.35em 0;
                color: #1e1b4b;
                line-height: 1.25;
            }
            .lf-wy-sheet h2 {
                font-family: 'Inter', sans-serif;
                font-size: 1.2em;
                font-weight: 700;
                margin: 1.15em 0 0.35em 0;
                color: #3730a3;
                border-bottom: 1.5px solid rgba(99, 102, 241, 0.22);
                padding-bottom: 3px;
            }
            .lf-wy-sheet h3 {
                font-family: 'Inter', sans-serif;
                font-size: 1.02em;
                font-weight: 700;
                margin: 0.9em 0 0.25em 0;
                color: #0f766e;
            }
            html.dark .lf-wy-sheet h1 { color: #f8fafc; }
            html.dark .lf-wy-sheet h2 { color: #a5b4fc; border-bottom-color: rgba(129, 140, 248, 0.28); }
            html.dark .lf-wy-sheet h3 { color: #5eead4; }
            .lf-wy-sheet p { margin: 0 0 0.7em 0; }
            .lf-wy-sheet blockquote {
                margin: 0.85em 0;
                padding: 10px 16px;
                border-left: 4px solid #4f46e5;
                background: rgba(99, 102, 241, 0.08);
                border-radius: 0 8px 8px 0;
                font-style: italic;
            }
            html.dark .lf-wy-sheet blockquote {
                background: rgba(99, 102, 241, 0.16);
                border-left-color: #818cf8;
            }
            .lf-wy-callout {
                margin: 0.9em 0;
                padding: 11px 15px;
                border-radius: 10px;
                border: 1px solid rgba(16, 185, 129, 0.4);
                background: rgba(16, 185, 129, 0.09);
                font-family: 'Inter', sans-serif;
                font-size: 0.92em;
            }
            html.dark .lf-wy-callout {
                background: rgba(16, 185, 129, 0.14);
                border-color: rgba(52, 211, 153, 0.45);
            }
            .lf-wy-meta-box {
                margin: 0 0 1.1em 0;
                padding: 12px 16px;
                border-radius: 10px;
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                font-family: 'Inter', sans-serif;
                font-size: 0.88em;
                line-height: 1.55;
            }
            html.dark .lf-wy-meta-box {
                background: #1e293b;
                border-color: #334155;
            }
            .lf-wy-sheet ul { list-style: disc; padding-left: 1.7em; margin: 0.4em 0 0.8em 0; }
            .lf-wy-sheet li { margin: 0.25em 0; }

            /* Multi-Level Roman Outline System (I. -> A. -> 1. -> a. -> i.) */
            .lf-wy-sheet ol.lf-outline-roman { list-style-type: upper-roman; padding-left: 1.85em; margin: 0.45em 0 0.85em 0; }
            .lf-wy-sheet ol.lf-outline-roman > li { font-weight: 600; margin: 0.4em 0; }
            .lf-wy-sheet ol.lf-outline-roman ol { list-style-type: upper-alpha; padding-left: 1.6em; margin: 0.25em 0; font-weight: 400; }
            .lf-wy-sheet ol.lf-outline-roman ol ol { list-style-type: decimal; }
            .lf-wy-sheet ol.lf-outline-roman ol ol ol { list-style-type: lower-alpha; }
            .lf-wy-sheet ol.lf-outline-roman ol ol ol ol { list-style-type: lower-roman; }

            /* Multi-Level Decimal Outline System (1. -> 1.1 -> 1.1.1) */
            .lf-wy-sheet ol.lf-outline-decimal { counter-reset: lfdec; list-style-type: none; padding-left: 0.4em; margin: 0.45em 0 0.85em 0; }
            .lf-wy-sheet ol.lf-outline-decimal ol { counter-reset: lfdec; list-style-type: none; padding-left: 1.5em; margin: 0.25em 0; }
            .lf-wy-sheet ol.lf-outline-decimal li { counter-increment: lfdec; margin: 0.35em 0; }
            .lf-wy-sheet ol.lf-outline-decimal li::before {
                content: counters(lfdec, ".") ". ";
                font-family: 'Inter', sans-serif;
                font-weight: 700;
                color: #4f46e5;
                margin-right: 4px;
            }
            html.dark .lf-wy-sheet ol.lf-outline-decimal li::before { color: #818cf8; }

            /* Exegetical Sermon Outline System (I. -> 1. -> a.) */
            .lf-wy-sheet ol.lf-outline-exegetical { list-style-type: upper-roman; padding-left: 1.85em; margin: 0.45em 0 0.85em 0; }
            .lf-wy-sheet ol.lf-outline-exegetical > li { font-weight: 700; margin: 0.45em 0; }
            .lf-wy-sheet ol.lf-outline-exegetical ol { list-style-type: decimal; padding-left: 1.6em; margin: 0.25em 0; font-weight: 500; }
            .lf-wy-sheet ol.lf-outline-exegetical ol ol { list-style-type: lower-alpha; font-weight: 400; }

            /* Footer Status Bar */
            .lf-wy-footer {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 6px 18px;
                font-size: 11.5px;
                color: #64748b;
                background: #ffffff;
                border-top: 1px solid #e2e8f0;
                flex-shrink: 0;
            }
            html.dark .lf-wy-footer {
                background: #111827;
                color: #94a3b8;
                border-top-color: #1e293b;
            }
        `;
        document.head.appendChild(st);
    }

    function buildWysiwygTemplateHtml(templateKey, passageEntry) {
        const refTitle = currentPassageTitle();
        const entry = passageEntry || getOrCreatePassageData();
        const { nodes, roots } = studioState.parsed || { nodes: [], roots: [] };
        const skel = (entry.skeleton || '').trim();
        const subj = (entry.exegeticalSubject || '').trim();
        const comp = (entry.exegeticalComplement || '').trim();
        const exegIdea = [subj, comp].filter(Boolean).join(' — ');
        const homProp = (entry.homileticalProposition || '').trim();
        const pts = (entry.points && entry.points.length > 0)
            ? entry.points
            : buildDefaultPoints(nodes, roots, entry.tagOverrides || {}, entry.customTagLabels || {});
        const anchorNode = nodes.find((n) => n.uid === entry.anchorUid) || roots[0] || null;

        const renderPointsAsRoman = (cueList) => {
            if (!pts.length) {
                return `<li><strong>First Main Movement (${escapeHtml(refTitle)})</strong><ol>${cueList.map((c) => `<li>${c}</li>`).join('')}</ol></li>
                        <li><strong>Second Main Movement</strong><ol>${cueList.map((c) => `<li>${c}</li>`).join('')}</ol></li>`;
            }
            return pts.map((pt) => {
                const heading = [pt.text || 'Supporting Point', pt.ref ? `(${pt.ref})` : ''].filter(Boolean).join(' ');
                const tagBadge = pt.tag ? ` <em>[${escapeHtml(pt.tag)}]</em>` : '';
                return `<li><strong>${escapeHtml(heading)}</strong>${tagBadge}<ol>${cueList.map((c) => `<li>${c}</li>`).join('')}</ol></li>`;
            }).join('');
        };

        if (templateKey === 'blank') {
            return `<h1>${escapeHtml(refTitle)}</h1><p>Begin writing your sermon, lesson, or study outline here...</p>`;
        }

        if (templateKey === 'homiletical') {
            return `
                <h1>${escapeHtml(subj || refTitle)}</h1>
                <div class="lf-wy-meta-box">
                    <strong>Text:</strong> ${escapeHtml(refTitle)}<br>
                    <strong>Fallen Condition Focus (FCF):</strong> <em>What brokenness or spiritual need in both the original audience and today's hearers does this passage address?</em><br>
                    <strong>Exegetical Idea (Then &amp; There):</strong> ${escapeHtml(exegIdea || '[Subject + Complement from original context]')}<br>
                    <strong>Homiletical Proposition (Here &amp; Now):</strong> <strong>${escapeHtml(homProp || 'Because..., we must...')}</strong>
                </div>
                <h2>I. Introduction</h2>
                <ol class="lf-outline-roman">
                    <li>Opening Hook &amp; Shared Human Tension (FCF)</li>
                    <li>Scripture Reading &amp; Context (${escapeHtml(refTitle)})</li>
                    <li>Central Question &amp; Homiletical Big Idea: <em>${escapeHtml(homProp || '[State your preachable Big Idea clearly]')}</em></li>
                    <li>Transitional Sentence leading into the text</li>
                </ol>
                <h2>II. Homiletical Movements</h2>
                <ol class="lf-outline-roman">
                    ${renderPointsAsRoman([
                        '<strong>Explain the Text:</strong> Show how the clause flow establishes this truth',
                        '<strong>Illustrate:</strong> Connect with a concrete picture or real-life story',
                        '<strong>Apply (Here &amp; Now):</strong> What does faith and obedience look like this week?'
                    ])}
                </ol>
                <h2>III. Conclusion &amp; Gospel Appeal</h2>
                <ol class="lf-outline-roman">
                    <li>Restate the Big Idea in fresh words</li>
                    <li>Christ-Centered Gospel Anchor (Law &amp; Gospel resolution)</li>
                    <li>Specific Call to Response &amp; Closing Prayer</li>
                </ol>
            `;
        }

        if (templateKey === 'lesson') {
            const skelLines = skel ? skel.split(/\n+/).map((l) => `<li>${escapeHtml(l)}</li>`).join('') : '<li>List the main clauses from your Text Flow here</li>';
            const studyItems = pts.length
                ? pts.map((pt) => `<li><strong>${escapeHtml(pt.text || 'Key Observation')}</strong> ${pt.ref ? `<em>(${escapeHtml(pt.ref)})</em>` : ''}<ol><li><em>Observation / Meaning:</em> </li><li><em>Discussion Question:</em> </li></ol></li>`).join('')
                : `<li><strong>Key Passage Section 1</strong><ol><li><em>Observation / Meaning:</em> </li><li><em>Discussion Question:</em> </li></ol></li>`;
            return `
                <h1>Bible Study Lesson: ${escapeHtml(refTitle)}</h1>
                <div class="lf-wy-meta-box">
                    <strong>Scripture Passage:</strong> ${escapeHtml(refTitle)}<br>
                    <strong>Main Teaching Takeaway:</strong> ${escapeHtml(homProp || exegIdea || '[One sentence summary students should remember]')}<br>
                    <strong>Learning Objectives:</strong> Head (Know) · Heart (Trust) · Hands (Live)
                </div>
                <ol class="lf-outline-decimal">
                    <li><strong>Opening Icebreaker &amp; Context</strong>
                        <ol>
                            <li>Launch Question to engage the group:</li>
                            <li>Historical &amp; Literary Setting of ${escapeHtml(refTitle)}:</li>
                        </ol>
                    </li>
                    <li><strong>Observation: Following the Text Flow</strong>
                        <ol>
                            ${skelLines}
                        </ol>
                    </li>
                    <li><strong>Interpretation: Unpacking the Passage</strong>
                        <ol>
                            ${studyItems}
                        </ol>
                    </li>
                    <li><strong>Application &amp; Group Discussion</strong>
                        <ol>
                            <li>What does this passage reveal about Christ and His grace?</li>
                            <li>Where does this truth challenge or comfort us this week?</li>
                            <li>Take-Home Practice &amp; Prayer Requests:</li>
                        </ol>
                    </li>
                </ol>
            `;
        }

        if (templateKey === 'exegetical_sermon') {
            const treeItems = roots.length
                ? roots.map((r) => {
                    const kids = (r.children || []).map((ch) => {
                        const tObj = getTagById((entry.tagOverrides && entry.tagOverrides[ch.uid]) || ch.defaultTagId);
                        const lbl = getDisplayTagLabel(tObj, (entry.tagOverrides && entry.tagOverrides[ch.uid]) || ch.defaultTagId, entry.customTagLabels || {}, ch.uid, studioState.mode);
                        return `<li><strong>[${escapeHtml(lbl)}]</strong> (v.${ch.verseNum}) ${escapeHtml(ch.text)}<ol><li><em>Lexical / Syntactical Note:</em> </li><li><em>Theological &amp; Pastoral Point:</em> </li></ol></li>`;
                    }).join('');
                    return `<li><strong>Main Clause (v.${r.verseNum}): ${escapeHtml(r.text)}</strong>${kids ? `<ol>${kids}</ol>` : '<ol><li><em>Exegetical Analysis:</em> </li><li><em>Application:</em> </li></ol>'}</li>`;
                }).join('')
                : renderPointsAsRoman(['<em>Greek/Hebrew Word &amp; Grammar Observation:</em> ', '<em>Theological Significance:</em> ', '<em>Gospel Application:</em> ']);

            return `
                <h1>Exegetical Sermon: ${escapeHtml(refTitle)}</h1>
                <div class="lf-wy-meta-box">
                    <strong>Passage:</strong> ${escapeHtml(refTitle)}<br>
                    <strong>Anchor Truth:</strong> ${anchorNode ? `★ (v.${anchorNode.verseNum}) ${escapeHtml(anchorNode.text)}` : '[Select ★ Anchor Truth in Text Flow]'}<br>
                    <strong>Exegetical Idea (Subject + Complement):</strong> ${escapeHtml(exegIdea || '[State the author’s exact argument]')}<br>
                    <strong>Preaching Proposition:</strong> <strong>${escapeHtml(homProp || '[Bridge to today’s congregation]')}</strong>
                </div>
                <h2>Grammatical Skeleton</h2>
                <blockquote>${skel ? escapeHtml(skel).replace(/\n/g, '<br>') : escapeHtml(refTitle)}</blockquote>
                <h2>Exegetical &amp; Preaching Outline</h2>
                <ol class="lf-outline-exegetical">
                    ${treeItems}
                </ol>
                <div class="lf-wy-callout">
                    <strong>Christ-Centered Synthesis &amp; Conclusion:</strong> Tie the passage's grammatical climax to the finished work of Christ and close with a clear invitation to trust and obey.
                </div>
            `;
        }

        // Default: 'sermon' (Classic Preaching Outline I. -> A. -> 1. -> a.)
        return `
            <h1>${escapeHtml(subj || `Sermon on ${refTitle}`)}</h1>
            <div class="lf-wy-meta-box">
                <strong>Scripture Text:</strong> ${escapeHtml(refTitle)}<br>
                <strong>Big Idea / Theme:</strong> <strong>${escapeHtml(homProp || exegIdea || '[Enter your central preaching theme]')}</strong>
            </div>
            <ol class="lf-outline-roman">
                <li><strong>Introduction</strong>
                    <ol>
                        <li>Opening Illustration / Need</li>
                        <li>Read ${escapeHtml(refTitle)} &amp; Set the Context</li>
                        <li>Central Theme: <em>${escapeHtml(homProp || '[State the Big Idea]')}</em></li>
                    </ol>
                </li>
                ${renderPointsAsRoman([
                    '<strong>Explanation:</strong> Unpack what the text says',
                    '<strong>Illustration:</strong> Make the truth vivid',
                    '<strong>Application:</strong> Apply to everyday faith and life'
                ])}
                <li><strong>Conclusion</strong>
                    <ol>
                        <li>Summary of the Text's Call</li>
                        <li>Gospel Encouragement &amp; Closing Prayer</li>
                    </ol>
                </li>
            </ol>
        `;
    }

    function getActiveWysiwygDoc(createIfMissing = true) {
        const store = loadWysiwygStore();
        const pKey = currentPassageKey();
        if (wysiwygState.activeDocId && store.docs[wysiwygState.activeDocId]) {
            return store.docs[wysiwygState.activeDocId];
        }
        const linkedId = store.lastByPassage && store.lastByPassage[pKey];
        if (linkedId && store.docs[linkedId]) {
            wysiwygState.activeDocId = linkedId;
            return store.docs[linkedId];
        }
        if (!createIfMissing) return null;

        const id = 'doc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        const refTitle = currentPassageTitle();
        const doc = {
            id,
            title: `${refTitle} — Sermon`,
            passageKey: pKey,
            passageTitle: refTitle,
            template: 'sermon',
            html: buildWysiwygTemplateHtml('sermon'),
            updatedAt: Date.now()
        };
        store.docs[id] = doc;
        store.lastByPassage[pKey] = id;
        saveWysiwygStore(store);
        wysiwygState.activeDocId = id;
        return doc;
    }

    function persistActiveWysiwygDoc(immediate = false) {
        const run = () => {
            const sheet = document.getElementById('lfWysiwygSheet');
            const titleIn = document.getElementById('lfWysiwygTitleInput');
            const tplSel = document.getElementById('lfWysiwygTemplateSelect');
            if (!sheet || !wysiwygState.activeDocId) return;
            const store = loadWysiwygStore();
            const doc = store.docs[wysiwygState.activeDocId];
            if (!doc) return;
            doc.html = sheet.innerHTML;
            if (titleIn) doc.title = titleIn.value.trim() || `${currentPassageTitle()} — Draft`;
            if (tplSel) doc.template = tplSel.value;
            doc.updatedAt = Date.now();
            saveWysiwygStore(store);
            const st = document.getElementById('lfWysiwygSaveState');
            if (st) {
                st.textContent = 'Saved ✓';
                clearTimeout(st._t);
                st._t = setTimeout(() => { st.textContent = 'Auto-saved'; }, 1500);
            }
            updateWysiwygWordStats();
        };
        if (immediate) {
            clearTimeout(wysiwygState.saveTimer);
            run();
        } else {
            clearTimeout(wysiwygState.saveTimer);
            wysiwygState.saveTimer = setTimeout(run, 320);
        }
    }

    function updateWysiwygWordStats() {
        const sheet = document.getElementById('lfWysiwygSheet');
        const statsEl = document.getElementById('lfWysiwygStats');
        if (!sheet || !statsEl) return;
        const txt = (sheet.innerText || '').trim();
        const words = txt ? txt.split(/\s+/).filter(Boolean).length : 0;
        const mins = Math.max(1, Math.round(words / 130));
        statsEl.textContent = `${words.toLocaleString()} words · ~${mins} min speaking time`;
    }

    function saveWysiwygSelection() {
        const sheet = document.getElementById('lfWysiwygSheet');
        const sel = window.getSelection();
        if (!sheet || !sel || sel.rangeCount === 0) return;
        const r = sel.getRangeAt(0);
        if (sheet.contains(r.commonAncestorContainer)) {
            wysiwygState.savedRange = r.cloneRange();
        }
    }

    function insertHtmlIntoWysiwyg(htmlSnippet) {
        const sheet = document.getElementById('lfWysiwygSheet');
        if (!sheet) return;
        sheet.focus();
        const sel = window.getSelection();
        if (wysiwygState.savedRange && sheet.contains(wysiwygState.savedRange.commonAncestorContainer)) {
            sel.removeAllRanges();
            sel.addRange(wysiwygState.savedRange);
        } else {
            const endRange = document.createRange();
            endRange.selectNodeContents(sheet);
            endRange.collapse(false);
            sel.removeAllRanges();
            sel.addRange(endRange);
        }
        try {
            document.execCommand('insertHTML', false, htmlSnippet);
        } catch (e) {
            sheet.innerHTML += htmlSnippet;
        }
        saveWysiwygSelection();
        persistActiveWysiwygDoc(true);
        showToast('Inserted into editor!');
    }

    function applyOutlineListStyle(styleClass) {
        const sheet = document.getElementById('lfWysiwygSheet');
        if (!sheet) return;
        sheet.focus();
        const sel = window.getSelection();
        let node = sel && sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
        let ol = node ? (node.nodeType === 1 ? node : node.parentElement).closest('ol') : null;
        if (!ol || !sheet.contains(ol)) {
            document.execCommand('insertOrderedList', false, null);
            const sel2 = window.getSelection();
            const n2 = sel2 && sel2.rangeCount ? sel2.getRangeAt(0).startContainer : null;
            ol = n2 ? (n2.nodeType === 1 ? n2 : n2.parentElement).closest('ol') : null;
        }
        if (ol && sheet.contains(ol)) {
            while (ol.parentElement && ol.parentElement.closest('ol') && sheet.contains(ol.parentElement.closest('ol'))) {
                ol = ol.parentElement.closest('ol');
            }
            ol.classList.remove('lf-outline-roman', 'lf-outline-decimal', 'lf-outline-exegetical');
            ol.classList.add(styleClass);
        }
        persistActiveWysiwygDoc(true);
    }

    function renderWysiwygReferenceDrawer() {
        const drawer = document.getElementById('lfWysiwygDrawer');
        const titleEl = document.getElementById('lfWysiwygDrawerTitle');
        const scrollEl = document.getElementById('lfWysiwygDrawerScroll');
        if (!drawer || !titleEl || !scrollEl) return;

        document.querySelectorAll('.lf-wy-dock-btn').forEach((btn) => {
            const tab = btn.getAttribute('data-wy-dock');
            btn.classList.toggle('active', tab === (wysiwygState.activeDrawer || 'editor'));
        });

        if (!wysiwygState.activeDrawer) {
            drawer.classList.remove('open');
            const sheet = document.getElementById('lfWysiwygSheet');
            if (sheet) sheet.focus();
            return;
        }

        drawer.classList.add('open');
        scrollEl.innerHTML = '';
        const mode = wysiwygState.activeDrawer;
        const entry = getOrCreatePassageData();

        if (mode === 'flow') {
            titleEl.innerHTML = `❖ Text Flow Preview · ${escapeHtml(currentPassageTitle())}`;
            const { nodes, roots } = studioState.parsed || { nodes: [], roots: [] };

            const topActions = document.createElement('div');
            topActions.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
            topActions.innerHTML = `
                <button type="button" class="lf-wy-tbtn primary" id="lfWyInsertSkelBtn">+ Insert Grammatical Skeleton</button>
                <button type="button" class="lf-wy-tbtn" id="lfWySyncFlowMiniBtn">↻ Sync Flow</button>
            `;
            scrollEl.appendChild(topActions);
            topActions.querySelector('#lfWyInsertSkelBtn').onclick = () => {
                const sk = (entry.skeleton || buildDefaultSkeleton(nodes, entry.anchorUid) || '').trim();
                if (!sk) return;
                insertHtmlIntoWysiwyg(`<blockquote><strong>Grammatical Skeleton (${escapeHtml(currentPassageTitle())}):</strong><br>${escapeHtml(sk).replace(/\n/g, '<br>')}</blockquote>`);
            };
            topActions.querySelector('#lfWySyncFlowMiniBtn').onclick = () => {
                reloadAndRender();
                renderWysiwygReferenceDrawer();
                showToast('Text Flow synced from editor!');
            };

            if (!roots.length) {
                const empty = document.createElement('div');
                empty.className = 'lf-wy-ref-card';
                empty.textContent = 'No clauses found for this passage range. Indent verses in the main Thought Flow editor and click Sync Flow.';
                scrollEl.appendChild(empty);
                return;
            }

            const renderTree = (list, depth) => {
                const wrap = document.createElement('div');
                wrap.style.cssText = depth === 0
                    ? 'display:flex;flex-direction:column;gap:8px;'
                    : 'margin-left:16px;padding-left:10px;border-left:2px solid rgba(99,102,241,0.35);margin-top:6px;display:flex;flex-direction:column;gap:6px;';
                list.forEach((node) => {
                    const isAnchor = entry.anchorUid === node.uid;
                    const tagId = (entry.tagOverrides && entry.tagOverrides[node.uid]) || node.defaultTagId;
                    const tag = getTagById(tagId);
                    const lbl = getDisplayTagLabel(tag, tagId, entry.customTagLabels || {}, node.uid, studioState.mode);
                    const card = document.createElement('div');
                    card.className = 'lf-wy-ref-card';
                    if (isAnchor) card.style.borderColor = '#6366f1';
                    card.innerHTML = `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;flex-wrap:wrap;">
                            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                                ${isAnchor ? '<span style="font-size:10px;font-weight:800;padding:1px 6px;border-radius:999px;background:#4f46e5;color:#fff;">★ Anchor</span>' : ''}
                                <span style="font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:${tag.bg};color:${tag.color};border:1px solid ${tag.border};">${escapeHtml(lbl)}</span>
                                <span style="font-size:10px;font-weight:700;opacity:0.7;">v${node.verseNum}</span>
                            </div>
                            <button type="button" class="lf-wy-tbtn" style="height:22px;padding:0 7px;font-size:10.5px;">+ Insert</button>
                        </div>
                        <div style="font-family:Georgia,serif;font-size:13.5px;">${escapeHtml(node.text)}</div>
                    `;
                    card.querySelector('button').onclick = () => {
                        insertHtmlIntoWysiwyg(`<p><strong>(v.${node.verseNum} · ${escapeHtml(lbl)}):</strong> ${escapeHtml(node.text)}</p>`);
                    };
                    wrap.appendChild(card);
                    if (node.children && node.children.length > 0) {
                        wrap.appendChild(renderTree(node.children, depth + 1));
                    }
                });
                return wrap;
            };
            scrollEl.appendChild(renderTree(roots, 0));
            return;
        }

        if (mode === 'notes') {
            titleEl.innerHTML = `📝 Clause &amp; Master Notes`;
            const ed = getEditor();
            const clauseNotes = [];
            if (ed) {
                const blocks = Array.from(ed.querySelectorAll(`div[data-book-num="${studioState.bookNum}"][data-chapter-num="${studioState.chapterNum}"]:not(.lex-chapter-banner)`));
                blocks.forEach((b) => {
                    const noteHtml = (b.dataset.exegeticalNotes || '').trim();
                    if (!noteHtml) return;
                    const vNum = parseInt(b.dataset.verseNum || '0', 10);
                    clauseNotes.push({ vNum, clause: extractCleanBlockText(b), html: noteHtml });
                });
            }

            const hdr1 = document.createElement('div');
            hdr1.style.cssText = 'font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#6366f1;';
            hdr1.textContent = `Clause Notes (${studioState.bookName} ${studioState.chapterNum} · ${clauseNotes.length})`;
            scrollEl.appendChild(hdr1);

            if (!clauseNotes.length) {
                const empty = document.createElement('div');
                empty.className = 'lf-wy-ref-card';
                empty.style.opacity = '0.78';
                empty.textContent = 'No clause notes saved in this chapter yet. Add exegetical notes to any clause in the main workspace and they will appear here automatically.';
                scrollEl.appendChild(empty);
            } else {
                clauseNotes.forEach((cn) => {
                    const card = document.createElement('div');
                    card.className = 'lf-wy-ref-card';
                    card.innerHTML = `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
                            <strong style="font-size:11.5px;color:#059669;">v.${cn.vNum} · ${escapeHtml(cn.clause.slice(0, 48))}${cn.clause.length > 48 ? '…' : ''}</strong>
                            <button type="button" class="lf-wy-tbtn" style="height:22px;padding:0 7px;font-size:10.5px;">+ Insert</button>
                        </div>
                        <div style="font-size:12.5px;line-height:1.5;">${cn.html}</div>
                    `;
                    card.querySelector('button').onclick = () => {
                        insertHtmlIntoWysiwyg(`<div class="lf-wy-callout"><strong>Note (v.${cn.vNum}):</strong> ${cn.html}</div>`);
                    };
                    scrollEl.appendChild(card);
                });
            }

            const masterEd = document.getElementById('masterNoteEditor');
            const masterHtml = masterEd ? masterEd.innerHTML.trim() : '';
            const hdr2 = document.createElement('div');
            hdr2.style.cssText = 'font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#d97706;margin-top:6px;';
            hdr2.textContent = 'Master Exegetical Notes';
            scrollEl.appendChild(hdr2);

            const mCard = document.createElement('div');
            mCard.className = 'lf-wy-ref-card';
            if (masterHtml) {
                mCard.innerHTML = `
                    <div style="display:flex;justify-content:flex-end;margin-bottom:6px;">
                        <button type="button" class="lf-wy-tbtn" style="height:22px;padding:0 8px;font-size:10.5px;">+ Insert Master Notes</button>
                    </div>
                    <div style="font-size:12.5px;max-height:260px;overflow-y:auto;">${masterHtml}</div>
                `;
                mCard.querySelector('button').onclick = () => insertHtmlIntoWysiwyg(masterHtml);
            } else {
                mCard.style.opacity = '0.78';
                mCard.textContent = 'Master Exegetical Notes document is currently empty.';
            }
            scrollEl.appendChild(mCard);
            return;
        }

        if (mode === 'outlines') {
            titleEl.innerHTML = `📋 Big Idea &amp; Saved Outlines`;
            const addRowCard = (label, content, insertHtml) => {
                const c = document.createElement('div');
                c.className = 'lf-wy-ref-card';
                c.innerHTML = `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                        <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.04em;color:#6366f1;">${escapeHtml(label)}</strong>
                        ${content ? '<button type="button" class="lf-wy-tbtn" style="height:22px;padding:0 7px;font-size:10.5px;">+ Insert</button>' : ''}
                    </div>
                    <div style="font-size:12.5px;white-space:pre-wrap;">${content ? escapeHtml(content) : '<em style="opacity:0.6;">Not filled in yet</em>'}</div>
                `;
                const btn = c.querySelector('button');
                if (btn) btn.onclick = () => insertHtmlIntoWysiwyg(insertHtml);
                scrollEl.appendChild(c);
            };

            addRowCard('1. Grammatical Skeleton', entry.skeleton || '', `<blockquote><strong>Grammatical Skeleton:</strong><br>${escapeHtml(entry.skeleton || '').replace(/\n/g, '<br>')}</blockquote>`);
            const exegText = [entry.exegeticalSubject, entry.exegeticalComplement].filter(Boolean).join(' — ');
            addRowCard('2. Exegetical Idea (Then & There)', exegText, `<p><strong>Exegetical Idea:</strong> ${escapeHtml(exegText)}</p>`);
            addRowCard('3. Homiletical Proposition (Here & Now)', entry.homileticalProposition || '', `<div class="lf-wy-callout"><strong>Big Idea:</strong> ${escapeHtml(entry.homileticalProposition || '')}</div>`);

            const pts = entry.points || [];
            const ptsCard = document.createElement('div');
            ptsCard.className = 'lf-wy-ref-card';
            ptsCard.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
                    <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.04em;color:#6366f1;">4. Supporting Points (${pts.length})</strong>
                    ${pts.length ? '<button type="button" class="lf-wy-tbtn" style="height:22px;padding:0 7px;font-size:10.5px;">+ Insert Outline</button>' : ''}
                </div>
                ${pts.length ? `<ol style="margin:0;padding-left:18px;font-size:12.5px;">${pts.map((p) => `<li><strong>${escapeHtml(p.text || '')}</strong> <span style="opacity:0.65;">${escapeHtml([p.ref, p.tag].filter(Boolean).join(' · '))}</span></li>`).join('')}</ol>` : '<em style="opacity:0.6;">No points drafted yet</em>'}
            `;
            const insPtsBtn = ptsCard.querySelector('button');
            if (insPtsBtn) {
                insPtsBtn.onclick = () => {
                    insertHtmlIntoWysiwyg(`<ol class="lf-outline-roman">${pts.map((p) => `<li><strong>${escapeHtml(p.text || '')}</strong> ${p.ref ? `<em>(${escapeHtml(p.ref)})</em>` : ''}</li>`).join('')}</ol>`);
                };
            }
            scrollEl.appendChild(ptsCard);

            const store = loadStudioStore();
            const savedItems = Object.values(store.passages || {})
                .filter((p) => String(p.bookNum) === String(studioState.bookNum) && String(p.chapterNum) === String(studioState.chapterNum))
                .sort((a, b) => (a.startVerse || 0) - (b.startVerse || 0));
            if (savedItems.length > 1) {
                const chHdr = document.createElement('div');
                chHdr.style.cssText = 'font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#0f766e;margin-top:6px;';
                chHdr.textContent = `Other Saved Paragraphs in ${studioState.bookName} ${studioState.chapterNum}`;
                scrollEl.appendChild(chHdr);
                savedItems.forEach((it) => {
                    const rLbl = it.startVerse === it.endVerse ? `${it.bookName} ${it.chapterNum}:${it.startVerse}` : `${it.bookName} ${it.chapterNum}:${it.startVerse}–${it.endVerse}`;
                    const sc = document.createElement('div');
                    sc.className = 'lf-wy-ref-card';
                    sc.innerHTML = `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                            <strong>${escapeHtml(rLbl)}</strong>
                            <button type="button" class="lf-wy-tbtn" style="height:22px;padding:0 7px;font-size:10.5px;">+ Insert</button>
                        </div>
                        <div style="font-size:12px;">${escapeHtml(it.homileticalProposition || it.exegeticalSubject || 'Saved paragraph outline')}</div>
                    `;
                    sc.querySelector('button').onclick = () => {
                        insertHtmlIntoWysiwyg(`<h3>${escapeHtml(rLbl)}</h3>${it.homileticalProposition ? `<p><strong>${escapeHtml(it.homileticalProposition)}</strong></p>` : ''}`);
                    };
                    scrollEl.appendChild(sc);
                });
            }
            return;
        }

        if (mode === 'scripture') {
            titleEl.innerHTML = `📖 Scripture Text · ${escapeHtml(currentPassageTitle())}`;
            const ed = getEditor();
            const byVerse = new Map();
            if (ed) {
                const blocks = Array.from(ed.querySelectorAll(`div[data-book-num="${studioState.bookNum}"][data-chapter-num="${studioState.chapterNum}"]:not(.lex-chapter-banner):not(.lex-thought-spacer)`));
                blocks.forEach((b) => {
                    const vn = parseInt(b.dataset.verseNum || '0', 10);
                    if (vn >= studioState.startVerse && vn <= studioState.endVerse) {
                        const t = extractCleanBlockText(b);
                        if (!t) return;
                        byVerse.set(vn, byVerse.has(vn) ? `${byVerse.get(vn)} ${t}` : t);
                    }
                });
            }
            if (byVerse.size === 0) {
                const emp = document.createElement('div');
                emp.className = 'lf-wy-ref-card';
                emp.textContent = 'No verses loaded in the active range.';
                scrollEl.appendChild(emp);
                return;
            }
            const quoteAllBtn = document.createElement('button');
            quoteAllBtn.type = 'button';
            quoteAllBtn.className = 'lf-wy-tbtn primary';
            quoteAllBtn.textContent = `+ Quote Entire ${currentPassageTitle()}`;
            quoteAllBtn.onclick = () => {
                const joined = Array.from(byVerse.entries()).map(([v, txt]) => `<sup><strong>${v}</strong></sup> ${escapeHtml(txt)}`).join(' ');
                insertHtmlIntoWysiwyg(`<blockquote>${joined}<br><strong>— ${escapeHtml(currentPassageTitle())}</strong></blockquote>`);
            };
            scrollEl.appendChild(quoteAllBtn);

            byVerse.forEach((txt, vNum) => {
                const vc = document.createElement('div');
                vc.className = 'lf-wy-ref-card';
                vc.innerHTML = `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                        <strong style="font-size:11.5px;color:#d97706;">${escapeHtml(studioState.bookName)} ${studioState.chapterNum}:${vNum}</strong>
                        <button type="button" class="lf-wy-tbtn" style="height:22px;padding:0 7px;font-size:10.5px;">+ Quote</button>
                    </div>
                    <div style="font-family:Georgia,serif;font-size:13.5px;">${escapeHtml(txt)}</div>
                `;
                vc.querySelector('button').onclick = () => {
                    insertHtmlIntoWysiwyg(`<blockquote>“${escapeHtml(txt)}” — <strong>${escapeHtml(studioState.bookName)} ${studioState.chapterNum}:${vNum}</strong></blockquote>`);
                };
                scrollEl.appendChild(vc);
            });
            return;
        }

        if (mode === 'drafts') {
            titleEl.innerHTML = `📂 Saved Sermons &amp; Lessons`;
            const newBtn = document.createElement('button');
            newBtn.type = 'button';
            newBtn.className = 'lf-wy-tbtn primary';
            newBtn.textContent = `+ New Draft for ${currentPassageTitle()}`;
            newBtn.onclick = () => {
                persistActiveWysiwygDoc(true);
                const tplSel = document.getElementById('lfWysiwygTemplateSelect');
                const tpl = (tplSel && tplSel.value) || 'sermon';
                const store = loadWysiwygStore();
                const id = 'doc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
                const refTitle = currentPassageTitle();
                store.docs[id] = {
                    id,
                    title: `${refTitle} — ${tpl.replace('_', ' ')}`,
                    passageKey: currentPassageKey(),
                    passageTitle: refTitle,
                    template: tpl,
                    html: buildWysiwygTemplateHtml(tpl),
                    updatedAt: Date.now()
                };
                store.lastByPassage[currentPassageKey()] = id;
                saveWysiwygStore(store);
                wysiwygState.activeDocId = id;
                hydrateWysiwygEditorFromDoc(store.docs[id]);
                renderWysiwygReferenceDrawer();
                showToast('Created new draft!');
            };
            scrollEl.appendChild(newBtn);

            const store = loadWysiwygStore();
            const docs = Object.values(store.docs || {}).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
            docs.forEach((d) => {
                const isCur = d.id === wysiwygState.activeDocId;
                const dc = document.createElement('div');
                dc.className = 'lf-wy-ref-card';
                if (isCur) dc.style.borderColor = '#4f46e5';
                const dt = d.updatedAt ? new Date(d.updatedAt).toLocaleDateString() : '';
                dc.innerHTML = `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                        <strong style="font-size:13px;">${escapeHtml(d.title || 'Untitled Draft')}</strong>
                        <div style="display:flex;gap:4px;">
                            ${!isCur ? '<button type="button" data-open-doc="1" class="lf-wy-tbtn" style="height:22px;padding:0 7px;font-size:10.5px;">Open</button>' : '<span style="font-size:10px;font-weight:800;color:#4f46e5;">Active</span>'}
                            <button type="button" data-del-doc="1" class="lf-wy-tbtn" style="height:22px;padding:0 6px;font-size:10.5px;color:#e11d48;" title="Delete draft">✕</button>
                        </div>
                    </div>
                    <div style="font-size:11px;opacity:0.72;">${escapeHtml(d.passageTitle || '')} · ${escapeHtml(d.template || 'sermon')} · ${escapeHtml(dt)}</div>
                `;
                const openB = dc.querySelector('[data-open-doc]');
                if (openB) {
                    openB.onclick = () => {
                        persistActiveWysiwygDoc(true);
                        wysiwygState.activeDocId = d.id;
                        hydrateWysiwygEditorFromDoc(d);
                        renderWysiwygReferenceDrawer();
                    };
                }
                const delB = dc.querySelector('[data-del-doc]');
                if (delB) {
                    delB.onclick = () => {
                        if (!confirm(`Delete "${d.title || 'this draft'}"?`)) return;
                        const st2 = loadWysiwygStore();
                        delete st2.docs[d.id];
                        saveWysiwygStore(st2);
                        if (wysiwygState.activeDocId === d.id) {
                            wysiwygState.activeDocId = null;
                            const nextDoc = getActiveWysiwygDoc(true);
                            hydrateWysiwygEditorFromDoc(nextDoc);
                        }
                        renderWysiwygReferenceDrawer();
                    };
                }
                scrollEl.appendChild(dc);
            });
        }
    }

    function hydrateWysiwygEditorFromDoc(doc) {
        if (!doc) return;
        const titleIn = document.getElementById('lfWysiwygTitleInput');
        const refPill = document.getElementById('lfWysiwygRefPill');
        const tplSel = document.getElementById('lfWysiwygTemplateSelect');
        const sheet = document.getElementById('lfWysiwygSheet');
        if (titleIn) titleIn.value = doc.title || `${currentPassageTitle()} — Sermon`;
        if (refPill) refPill.textContent = doc.passageTitle || currentPassageTitle();
        if (tplSel) tplSel.value = doc.template || 'sermon';
        if (sheet) {
            sheet.innerHTML = doc.html || '';
            sheet.style.fontSize = `${wysiwygState.fontSizePx}px`;
        }
        updateWysiwygWordStats();
    }

    function exportWysiwygAsWordDoc() {
        persistActiveWysiwygDoc(true);
        const doc = getActiveWysiwygDoc(false);
        const sheet = document.getElementById('lfWysiwygSheet');
        if (!sheet) return;
        const title = (doc && doc.title) || currentPassageTitle();
        const htmlDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
            body{font-family:Georgia,serif;font-size:12pt;line-height:1.65;color:#111827;max-width:720px;margin:32px auto;}
            h1{font-family:Calibri,Arial,sans-serif;font-size:20pt;color:#1e1b4b;margin-bottom:8pt;}
            h2{font-family:Calibri,Arial,sans-serif;font-size:14pt;color:#3730a3;border-bottom:1px solid #cbd5e1;padding-bottom:3pt;margin-top:16pt;}
            h3{font-family:Calibri,Arial,sans-serif;font-size:12pt;color:#0f766e;}
            blockquote{border-left:3pt solid #4f46e5;padding:6pt 12pt;background:#f8fafc;font-style:italic;}
            .lf-wy-meta-box{padding:8pt 12pt;border:1px solid #cbd5e1;background:#f8fafc;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;margin-bottom:12pt;}
            .lf-wy-callout{padding:8pt 12pt;border:1px solid #10b981;background:#ecfdf5;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;}
            ol.lf-outline-roman{list-style-type:upper-roman;} ol.lf-outline-roman ol{list-style-type:upper-alpha;} ol.lf-outline-roman ol ol{list-style-type:decimal;} ol.lf-outline-roman ol ol ol{list-style-type:lower-alpha;}
            ol.lf-outline-exegetical{list-style-type:upper-roman;} ol.lf-outline-exegetical ol{list-style-type:decimal;} ol.lf-outline-exegetical ol ol{list-style-type:lower-alpha;}
        </style></head><body>${sheet.innerHTML}</body></html>`;
        const safeName = title.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
        downloadBlob(new Blob([htmlDoc], { type: 'application/msword;charset=utf-8' }), `${safeName || 'lexflow_sermon'}.doc`);
        showToast('Word (.doc) manuscript downloaded!');
    }

    function printWysiwygManuscript() {
        persistActiveWysiwygDoc(true);
        const doc = getActiveWysiwygDoc(false);
        const sheet = document.getElementById('lfWysiwygSheet');
        if (!sheet) return;
        const title = (doc && doc.title) || currentPassageTitle();
        const win = window.open('', '_blank', 'width=900,height=780');
        if (!win) { showToast('Please allow pop-ups to print PDF.'); return; }
        win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
            @page{margin:0.8in;}
            body{font-family:Georgia,serif;font-size:12pt;line-height:1.7;color:#0f172a;max-width:740px;margin:0 auto;}
            h1{font-family:-apple-system,Segoe UI,sans-serif;font-size:21pt;color:#1e1b4b;margin:0 0 10px;}
            h2{font-family:-apple-system,Segoe UI,sans-serif;font-size:14pt;color:#3730a3;border-bottom:1.5px solid #cbd5e1;padding-bottom:4px;margin-top:20px;}
            h3{font-family:-apple-system,Segoe UI,sans-serif;font-size:12pt;color:#0f766e;}
            blockquote{border-left:4px solid #4f46e5;padding:8px 14px;background:#f8fafc;font-style:italic;margin:12px 0;}
            .lf-wy-meta-box{padding:10px 14px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;font-family:-apple-system,Segoe UI,sans-serif;font-size:10.5pt;margin-bottom:16px;}
            .lf-wy-callout{padding:10px 14px;border:1px solid #10b981;border-radius:8px;background:#ecfdf5;font-family:-apple-system,Segoe UI,sans-serif;font-size:10.5pt;margin:12px 0;}
            ol.lf-outline-roman{list-style-type:upper-roman;padding-left:24px;} ol.lf-outline-roman ol{list-style-type:upper-alpha;} ol.lf-outline-roman ol ol{list-style-type:decimal;} ol.lf-outline-roman ol ol ol{list-style-type:lower-alpha;}
            ol.lf-outline-decimal{counter-reset:d;list-style:none;padding-left:6px;} ol.lf-outline-decimal ol{counter-reset:d;list-style:none;padding-left:22px;} ol.lf-outline-decimal li{counter-increment:d;} ol.lf-outline-decimal li::before{content:counters(d,".") ". ";font-weight:700;color:#4f46e5;}
            ol.lf-outline-exegetical{list-style-type:upper-roman;padding-left:24px;} ol.lf-outline-exegetical ol{list-style-type:decimal;} ol.lf-outline-exegetical ol ol{list-style-type:lower-alpha;}
        </style></head><body>${sheet.innerHTML}</body></html>`);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 300);
    }

    async function copyWysiwygRichText() {
        const sheet = document.getElementById('lfWysiwygSheet');
        if (!sheet) return;
        const html = sheet.innerHTML;
        const text = sheet.innerText || '';
        try {
            if (navigator.clipboard && window.ClipboardItem) {
                await navigator.clipboard.write([
                    new ClipboardItem({
                        'text/html': new Blob([html], { type: 'text/html' }),
                        'text/plain': new Blob([text], { type: 'text/plain' })
                    })
                ]);
                showToast('Copied formatted manuscript! Paste directly into Word, Pages, or Docs.');
                return;
            }
        } catch (e) {}
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            showToast('Copied manuscript text to clipboard!');
        }
    }

    function buildWysiwygDOM() {
        if (document.getElementById('lfWysiwygOverlay')) return;
        ensureWysiwygStyles();

        const ov = document.createElement('div');
        ov.id = 'lfWysiwygOverlay';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-label', 'Full-Screen Sermon & Lesson WYSIWYG Editor');

        ov.innerHTML = `
            <div class="lf-wy-header">
                <div class="lf-wy-brand">
                    <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#0f766e,#4f46e5);color:#fff;font-size:13px;flex-shrink:0;">✍️</span>
                    <input id="lfWysiwygTitleInput" class="lf-wy-title-input" type="text" autocomplete="off" placeholder="Sermon or Lesson Title..." />
                    <span id="lfWysiwygRefPill" class="lf-wy-ref-pill">Hebrews 1:1–4</span>
                </div>

                <!-- Compact Quick-Access Top Icons: Access Notes, Text Flows, Outlines, Scripture, Drafts & Seamlessly Return to Editor -->
                <div class="lf-wy-icon-dock" role="toolbar" aria-label="Study Resources Quick Switcher">
                    <button type="button" class="lf-wy-dock-btn active" data-wy-dock="editor" title="Focus Full-Screen Editor (close side reference panel)"><span>✍️</span><span>Editor</span></button>
                    <button type="button" class="lf-wy-dock-btn" data-wy-dock="flow" title="View live Text Flow tree pulled from your editor &amp; insert clauses"><span>❖</span><span>Text Flow</span></button>
                    <button type="button" class="lf-wy-dock-btn" data-wy-dock="notes" title="Access your Clause Notes &amp; Master Exegetical Notes"><span>📝</span><span>Notes</span></button>
                    <button type="button" class="lf-wy-dock-btn" data-wy-dock="outlines" title="Access Grammatical Skeleton, Big Idea &amp; Saved Outlines"><span>📋</span><span>Outlines</span></button>
                    <button type="button" class="lf-wy-dock-btn" data-wy-dock="scripture" title="Read &amp; quote verses from the active passage"><span>📖</span><span>Scripture</span></button>
                    <button type="button" class="lf-wy-dock-btn" data-wy-dock="drafts" title="Switch between saved sermons &amp; lessons or create a new draft"><span>📂</span><span>Drafts</span></button>
                </div>

                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="lf-wy-tbtn" id="lfWyCopyBtn" title="Copy formatted text for Word / Google Docs">📋 Copy</button>
                    <button type="button" class="lf-wy-tbtn" id="lfWyWordBtn" title="Download Word (.doc) file">⬇ Word</button>
                    <button type="button" class="lf-wy-tbtn primary" id="lfWyPrintBtn" title="Print or Save as PDF">🖨 Print / PDF</button>
                    <button type="button" class="lf-wy-tbtn" id="lfWyCloseBtn" title="Return to Flowchart &amp; Big Idea (Esc)">✕ Close</button>
                </div>
            </div>

            <div class="lf-wy-toolbar">
                <!-- Template Selector -->
                <span style="font-size:11px;font-weight:700;opacity:0.72;">Template:</span>
                <select id="lfWysiwygTemplateSelect" class="lf-wy-select" title="Choose Sermon or Lesson Outline Template">
                    <option value="sermon">Sermon (I. A. 1. a.)</option>
                    <option value="homiletical">Homiletical (Big Idea · I. A. 1.)</option>
                    <option value="lesson">Lesson (Decimal · 1. 1.1 1.2)</option>
                    <option value="exegetical_sermon">Exegetical Sermon (Clause Flow · I. 1. a.)</option>
                    <option value="blank">Blank Manuscript</option>
                </select>
                <button type="button" class="lf-wy-tbtn primary" id="lfWyApplyTemplateBtn" title="Load chosen template pre-filled from your current Text Flow &amp; Big Idea">Apply Template</button>

                <div class="lf-wy-sep"></div>

                <!-- Block Style -->
                <select id="lfWyBlockSelect" class="lf-wy-select" title="Paragraph / Heading Style">
                    <option value="P">Body Text</option>
                    <option value="H1">Title (H1)</option>
                    <option value="H2">Section (H2)</option>
                    <option value="H3">Sub-Heading (H3)</option>
                    <option value="BLOCKQUOTE">Scripture Quote</option>
                </select>

                <button type="button" class="lf-wy-tbtn" data-wy-cmd="bold" title="Bold (⌘/Ctrl+B)"><strong>B</strong></button>
                <button type="button" class="lf-wy-tbtn" data-wy-cmd="italic" title="Italic (⌘/Ctrl+I)"><em>I</em></button>
                <button type="button" class="lf-wy-tbtn" data-wy-cmd="underline" title="Underline (⌘/Ctrl+U)"><u>U</u></button>
                <button type="button" class="lf-wy-tbtn" data-wy-cmd="strikeThrough" title="Strikethrough"><s>S</s></button>

                <div class="lf-wy-sep"></div>

                <!-- Multi-Level Outline Systems -->
                <button type="button" class="lf-wy-tbtn" id="lfWyOutlineRomanBtn" title="Roman Outline (I. → A. → 1. → a.)">I. A. 1.</button>
                <button type="button" class="lf-wy-tbtn" id="lfWyOutlineDecBtn" title="Decimal Outline (1. → 1.1 → 1.1.1)">1. 1.1</button>
                <button type="button" class="lf-wy-tbtn" id="lfWyOutlineExegBtn" title="Exegetical Outline (I. → 1. → a.)">I. 1. a.</button>
                <button type="button" class="lf-wy-tbtn" data-wy-cmd="insertUnorderedList" title="Bulleted List">• List</button>
                <button type="button" class="lf-wy-tbtn" data-wy-cmd="indent" title="Indent Outline Level (Tab)">⇥</button>
                <button type="button" class="lf-wy-tbtn" data-wy-cmd="outdent" title="Outdent Outline Level (Shift+Tab)">⇤</button>

                <div class="lf-wy-sep"></div>

                <button type="button" class="lf-wy-tbtn" id="lfWyCalloutBtn" title="Insert Gospel / Application Callout Box">💡 Callout</button>
                <button type="button" class="lf-wy-tbtn" id="lfWyHighlightBtn" title="Highlight Selected Text">🖍</button>
                <button type="button" class="lf-wy-tbtn" data-wy-cmd="insertHorizontalRule" title="Insert Horizontal Divider">—</button>
                <button type="button" class="lf-wy-tbtn" data-wy-cmd="removeFormat" title="Clear Formatting">🧹</button>

                <div style="margin-left:auto;display:inline-flex;align-items:center;gap:4px;">
                    <button type="button" class="lf-wy-tbtn" id="lfWyZoomOutBtn" title="Smaller Font">A−</button>
                    <button type="button" class="lf-wy-tbtn" id="lfWyZoomInBtn" title="Larger Font">A+</button>
                </div>
            </div>

            <div class="lf-wy-body">
                <aside id="lfWysiwygDrawer" class="lf-wy-drawer" aria-label="Study Reference Panel">
                    <div class="lf-wy-drawer-head">
                        <strong id="lfWysiwygDrawerTitle" style="font-size:12.5px;">Reference</strong>
                        <button type="button" class="lf-wy-tbtn" id="lfWyReturnToEditorBtn" style="height:24px;padding:0 9px;font-size:11px;">← Return to Editor</button>
                    </div>
                    <div id="lfWysiwygDrawerScroll" class="lf-wy-drawer-scroll"></div>
                </aside>

                <div class="lf-wy-canvas-wrap">
                    <div id="lfWysiwygSheet" class="lf-wy-sheet" contenteditable="true" spellcheck="true"></div>
                </div>
            </div>

            <div class="lf-wy-footer">
                <div style="display:flex;align-items:center;gap:12px;">
                    <span id="lfWysiwygSaveState" style="color:#059669;font-weight:700;">Auto-saved</span>
                    <span id="lfWysiwygStats">0 words · ~1 min speaking time</span>
                </div>
                <div>Tip: Press <strong>Tab</strong> / <strong>Shift+Tab</strong> inside any numbered outline to step between <strong>I. → A. → 1. → a.</strong> or <strong>1. → 1.1</strong></div>
            </div>
        `;

        document.body.appendChild(ov);

        const sheet = ov.querySelector('#lfWysiwygSheet');
        const closeWysiwyg = () => {
            persistActiveWysiwygDoc(true);
            ov.classList.remove('is-open');
        };

        ov.querySelector('#lfWyCloseBtn').onclick = closeWysiwyg;
        ov.querySelector('#lfWyReturnToEditorBtn').onclick = () => {
            wysiwygState.activeDrawer = null;
            renderWysiwygReferenceDrawer();
        };

        ov.querySelectorAll('.lf-wy-dock-btn').forEach((btn) => {
            btn.onclick = () => {
                const target = btn.getAttribute('data-wy-dock');
                if (target === 'editor' || wysiwygState.activeDrawer === target) {
                    wysiwygState.activeDrawer = null;
                } else {
                    wysiwygState.activeDrawer = target;
                }
                renderWysiwygReferenceDrawer();
            };
        });

        ov.querySelectorAll('.lf-wy-tbtn').forEach((b) => {
            if (!b.id || b.getAttribute('data-wy-cmd')) {
                b.addEventListener('mousedown', (e) => e.preventDefault());
            }
        });
        ov.querySelectorAll('[data-wy-cmd]').forEach((btn) => {
            btn.onclick = () => {
                sheet.focus();
                document.execCommand(btn.getAttribute('data-wy-cmd'), false, null);
                saveWysiwygSelection();
                persistActiveWysiwygDoc();
            };
        });

        ov.querySelector('#lfWyBlockSelect').onchange = (e) => {
            sheet.focus();
            document.execCommand('formatBlock', false, e.target.value);
            saveWysiwygSelection();
            persistActiveWysiwygDoc();
        };

        ov.querySelector('#lfWyOutlineRomanBtn').onclick = () => applyOutlineListStyle('lf-outline-roman');
        ov.querySelector('#lfWyOutlineDecBtn').onclick = () => applyOutlineListStyle('lf-outline-decimal');
        ov.querySelector('#lfWyOutlineExegBtn').onclick = () => applyOutlineListStyle('lf-outline-exegetical');

        ov.querySelector('#lfWyCalloutBtn').onclick = () => {
            insertHtmlIntoWysiwyg(`<div class="lf-wy-callout"><strong>Gospel / Application Point:</strong> Write key takeaway here...</div><p><br></p>`);
        };
        ov.querySelector('#lfWyHighlightBtn').onclick = () => {
            sheet.focus();
            const isDark = document.documentElement.classList.contains('dark');
            document.execCommand('hiliteColor', false, isDark ? '#854d0e' : '#fef08a');
            persistActiveWysiwygDoc();
        };

        ov.querySelector('#lfWyZoomOutBtn').onclick = () => {
            wysiwygState.fontSizePx = Math.max(13, wysiwygState.fontSizePx - 1);
            sheet.style.fontSize = `${wysiwygState.fontSizePx}px`;
        };
        ov.querySelector('#lfWyZoomInBtn').onclick = () => {
            wysiwygState.fontSizePx = Math.min(24, wysiwygState.fontSizePx + 1);
            sheet.style.fontSize = `${wysiwygState.fontSizePx}px`;
        };

        ov.querySelector('#lfWyApplyTemplateBtn').onclick = () => {
            const tpl = ov.querySelector('#lfWysiwygTemplateSelect').value;
            const currentTxt = (sheet.innerText || '').trim();
            if (currentTxt.length > 40 && !confirm('Replace the current draft with the selected template? (Tip: You can create a new draft under 📂 Drafts first to keep both!)')) {
                return;
            }
            const html = buildWysiwygTemplateHtml(tpl);
            sheet.innerHTML = html;
            const titleIn = ov.querySelector('#lfWysiwygTitleInput');
            const labelMap = { sermon: 'Sermon', homiletical: 'Homiletical Sermon', lesson: 'Bible Study Lesson', exegetical_sermon: 'Exegetical Sermon', blank: 'Notes' };
            if (titleIn) titleIn.value = `${currentPassageTitle()} — ${labelMap[tpl] || 'Draft'}`;
            persistActiveWysiwygDoc(true);
            showToast(`Applied ${labelMap[tpl] || tpl} template!`);
        };

        ov.querySelector('#lfWysiwygTitleInput').oninput = () => persistActiveWysiwygDoc();
        ov.querySelector('#lfWyCopyBtn').onclick = copyWysiwygRichText;
        ov.querySelector('#lfWyWordBtn').onclick = exportWysiwygAsWordDoc;
        ov.querySelector('#lfWyPrintBtn').onclick = printWysiwygManuscript;

        sheet.addEventListener('input', () => {
            saveWysiwygSelection();
            persistActiveWysiwygDoc();
        });
        sheet.addEventListener('keyup', saveWysiwygSelection);
        sheet.addEventListener('mouseup', saveWysiwygSelection);
        sheet.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                document.execCommand(e.shiftKey ? 'outdent' : 'indent', false, null);
                persistActiveWysiwygDoc();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && ov.classList.contains('is-open')) {
                if (wysiwygState.activeDrawer) {
                    wysiwygState.activeDrawer = null;
                    renderWysiwygReferenceDrawer();
                } else {
                    closeWysiwyg();
                }
            }
        });
    }

    function openSermonWysiwygStudio(initialDrawer = null) {
        buildModalDOM();
        if (!studioState.parsed || !studioState.parsed.nodes || studioState.parsed.nodes.length === 0) {
            const ctx = detectCurrentVisibleContext();
            if (ctx) {
                studioState.bookNum = ctx.bookNum;
                studioState.bookName = ctx.bookName;
                studioState.chapterNum = ctx.chapterNum;
                studioState.startVerse = ctx.startVerse;
                studioState.endVerse = ctx.endVerse;
                studioState.maxVerse = ctx.maxVerse;
            }
            studioState.parsed = readPassageClauses(studioState.bookNum, studioState.chapterNum, studioState.startVerse, studioState.endVerse);
        }
        buildWysiwygDOM();
        const store = loadWysiwygStore();
        const linked = store.lastByPassage && store.lastByPassage[currentPassageKey()];
        wysiwygState.activeDocId = (linked && store.docs[linked]) ? linked : null;
        const doc = getActiveWysiwygDoc(true);
        hydrateWysiwygEditorFromDoc(doc);

        wysiwygState.activeDrawer = initialDrawer;
        renderWysiwygReferenceDrawer();
        document.getElementById('lfWysiwygOverlay').classList.add('is-open');
    }
    window.openSermonWysiwygStudio = openSermonWysiwygStudio;

    // =========================================================================
    // PART 9: INITIALIZATION
    // =========================================================================
    function initCleanState() {
        scrubDisabledStorage();
        neutralizeDisabledGlobals();
        removeAutoSplitClasses();
        removeAutoSplitUI();
        ensureFixStyles();
        protectAllEditorScrollers();
        removeRelationshipSuggestionPills();
        injectStudioButton();

        try {
            if (typeof ensureOtInNtModalAndStylesExist === 'function') ensureOtInNtModalAndStylesExist();
            if (typeof syncOtInNtToggleSwitchUI === 'function') syncOtInNtToggleSwitchUI();
        } catch (e) {}

        const ed = getEditor();
        if (ed && typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(() => {
                if (pinnedAnchor && Date.now() < pinnedAnchorUntil) restorePinnedAnchor();
            });
            ro.observe(ed);
        }

        const isNoiseTouchMutationTarget = (t) => {
            if (!t || t.nodeType !== 1) return true;
            if (t.id === 'englishHoverHighlightBox' || t.id === 'lfQuickToast' || t.id === 'parallelHoverInfoBar') return true;
            if (t.classList && (t.classList.contains('orig-word-token') || t.classList.contains('lf-cf-inline-badge') || t.classList.contains('lf-tap-pressed'))) return true;
            if (t.closest && t.closest('#parallelOriginalPane, #lfLongPressLexPopover, #lfTabletActionBar, #lfCursorOverlay, #lfCursorMiniPill, #lfWysiwygOverlay')) return true;
            return false;
        };

        const mainEl = getMainScroller();
        if (mainEl && typeof MutationObserver !== 'undefined') {
            const obs = new MutationObserver((mutations) => {
                if (pinnedAnchor && Date.now() < pinnedAnchorUntil) restorePinnedAnchor();
                const meaningful = mutations.filter((m) => !isNoiseTouchMutationTarget(m.target));
                if (meaningful.length === 0) return;
                if (meaningful.some((m) => m.addedNodes && m.addedNodes.length > 0)) {
                    scheduleRemoveAutoSplitAndSuggestions();
                }
                if (isFixingLines || document.body.classList.contains('hide-text-flow')) return;
                const curEd = getEditor();
                const shouldRun = meaningful.some((m) => {
                    const t = m.target;
                    if (!t) return false;
                    if (t.tagName && /^(svg|path|line|polyline|rect|g|canvas)$/i.test(t.tagName)) return true;
                    if (!curEd || (t !== curEd && !curEd.contains(t))) return true;
                    return false;
                });
                if (shouldRun) scheduleFixSubordinationLines();
            });
            obs.observe(mainEl, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['d', 'y1', 'y2', 'style', 'class']
            });
        }

        if (document.body && typeof MutationObserver !== 'undefined') {
            const uiObs = new MutationObserver((mutations) => {
                if (pinnedAnchor && Date.now() < pinnedAnchorUntil) restorePinnedAnchor();
                const hasMeaningfulAdd = mutations.some((m) => m.addedNodes && m.addedNodes.length > 0 && !isNoiseTouchMutationTarget(m.target));
                if (hasMeaningfulAdd) scheduleRemoveAutoSplitAndSuggestions();
            });
            uiObs.observe(document.body, { childList: true, subtree: true });
        }

        const runClean = () => {
            scrubDisabledStorage();
            neutralizeDisabledGlobals();
            removeAutoSplitClasses();
            removeAutoSplitUI();
            injectStudioButton();
            invalidateBannerCache();
            protectAllEditorScrollers();
            const curEd = getEditor();
            if (curEd) {
                cleanLeakedOtArtifacts(curEd);
                splitAnyBrInsideVerseBlocks(curEd);
            }
            try { if (typeof decorateEditorWithOtInNtBadges === 'function') decorateEditorWithOtInNtBadges(); } catch (e) {}
            try { if (typeof syncOverlayControls === 'function') syncOverlayControls(); } catch (e) {}
            removeRelationshipSuggestionPills();
            fixSubordinationLines();
        };

        runClean();
        setTimeout(() => { window.dispatchEvent(new Event('resize')); runClean(); }, 180);
        setTimeout(runClean, 850);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCleanState);
    } else {
        initCleanState();
    }
})();


	/* === LEXFLOW FIX: HARDWIRED SHIFT+TAB OUTDENT & ACTIVE VERSE TRACKER === */
(function () {
    const getEditor = () =>
        (typeof editor !== 'undefined' && editor) ||
        document.getElementById('editor') ||
        document.querySelector('[contenteditable="true"]');

    const getMainScroller = () => document.querySelector('main');

    let learnedStep = null;
    let learnedUnit = 'px';

    function getDirectVerseBlock(ed, node) {
        if (!ed || !node) return null;
        let cur = node.nodeType === 3 ? node.parentElement : node;
        while (cur && cur !== ed) {
            if (cur.parentElement === ed && cur.tagName === 'DIV') {
                return cur.classList.contains('lex-chapter-banner') ? null : cur;
            }
            cur = cur.parentElement;
        }
        return null;
    }

    function recordActiveVerseBlock(node) {
        const ed = getEditor();
        const blk = getDirectVerseBlock(ed, node);
        if (blk && blk.dataset.bookNum && blk.dataset.chapterNum) {
            window.__lexflowLastActiveBlock = blk;
        }
    }

    function parseCssLength(val) {
        const m = String(val || '').trim().match(/^([\d.]+)(px|rem|em)$/i);
        return m ? { num: parseFloat(m[1]), unit: m[2].toLowerCase() } : null;
    }

    function detectIndentStep(ed, unit, fallbackVal) {
        if (learnedStep && learnedStep > 0 && learnedUnit === unit) {
            return learnedStep;
        }
        let minPositive = Infinity;
        if (ed) {
            const indented = ed.querySelectorAll('.has-indent, div[style*="margin-left"]');
            const limit = Math.min(indented.length, 120);
            for (let i = 0; i < limit; i++) {
                const parsed = parseCssLength(indented[i].style.marginLeft);
                if (parsed && parsed.unit === unit && parsed.num > 0 && parsed.num < minPositive) {
                    minPositive = parsed.num;
                }
            }
        }
        if (Number.isFinite(minPositive) && minPositive > 0) return minPositive;
        if (unit === 'rem' || unit === 'em') return 2;
        if (fallbackVal && fallbackVal > 0 && fallbackVal <= 48) return fallbackVal;
        return 32;
    }

    function outdentSingleBlock(ed, block) {
        if (!block || block.classList.contains('lex-chapter-banner')) return false;
        let changed = false;

        // 1. Primary: step down inline marginLeft ONLY (strictly separate from parallel list alignment!)
        const ml = parseCssLength(block.style.marginLeft);
        if (ml && ml.num > 0) {
            const step = detectIndentStep(ed, ml.unit, ml.num);
            const nextNum = ml.num - step;
            if (nextNum <= step * 0.25) {
                block.style.marginLeft = '';
                block.classList.remove('has-indent');
            } else {
                const cleanVal = ml.unit === 'px' ? Math.round(nextNum) : Math.round(nextNum * 100) / 100;
                block.style.marginLeft = `${cleanVal}${ml.unit}`;
            }
            block.dataset.edited = 'true';
            changed = true;
        } else if (block.classList.contains('attach-down')) {
            // Level 0 clause with Attach-to-Clause-Below -> Shift+Tab cleanly detaches the downward arrow!
            block.classList.remove('attach-down');
            block.style.removeProperty('--attach-bottom');
            block.dataset.edited = 'true';
            changed = true;
        } else {
            // Fallback if indentation uses paddingLeft
            const pl = parseCssLength(block.style.paddingLeft);
            if (pl && pl.num > 0) {
                const step = detectIndentStep(ed, pl.unit, pl.num);
                const nextNum = pl.num - step;
                if (nextNum <= step * 0.25) {
                    block.style.paddingLeft = '';
                    block.classList.remove('has-indent');
                } else {
                    const cleanVal = pl.unit === 'px' ? Math.round(nextNum) : Math.round(nextNum * 100) / 100;
                    block.style.paddingLeft = `${cleanVal}${pl.unit}`;
                }
                block.dataset.edited = 'true';
                changed = true;
            }
        }

        // 2. Keep any data-indent / data-level attributes or indent-N classes in sync
        ['indent', 'indentLevel', 'level'].forEach((attr) => {
            if (block.dataset && block.dataset[attr] !== undefined) {
                const cur = parseInt(block.dataset[attr], 10);
                if (!Number.isNaN(cur) && cur > 0) {
                    const next = cur - 1;
                    if (next <= 0) {
                        delete block.dataset[attr];
                        block.classList.remove('has-indent');
                    } else {
                        block.dataset[attr] = String(next);
                    }
                    changed = true;
                }
            }
        });

        Array.from(block.classList).forEach((cls) => {
            const m = cls.match(/^(indent-|level-)(\d+)$/);
            if (m) {
                const cur = parseInt(m[2], 10);
                if (cur > 0) {
                    block.classList.remove(cls);
                    if (cur - 1 > 0) block.classList.add(`${m[1]}${cur - 1}`);
                    else block.classList.remove('has-indent');
                    changed = true;
                }
            }
        });

        return changed;
    }

    function getSelectedVerseBlocks(ed) {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return [];
        const range = sel.getRangeAt(0);
        const startBlk = getDirectVerseBlock(ed, range.startContainer);
        const endBlk = getDirectVerseBlock(ed, range.endContainer);
        if (!startBlk) return endBlk ? [endBlk] : [];
        if (!endBlk || startBlk === endBlk) return [startBlk];

        const blocks = [];
        let cur = startBlk;
        let guard = 0;
        while (cur && guard++ < 200) {
            if (cur.tagName === 'DIV' && !cur.classList.contains('lex-chapter-banner')) {
                blocks.push(cur);
            }
            if (cur === endBlk) break;
            cur = cur.nextElementSibling;
        }
        return blocks.length ? blocks : [startBlk];
    }

    // Track last active verse block for accurate Flowchart opening
    document.addEventListener('mousedown', (e) => recordActiveVerseBlock(e.target), true);
    document.addEventListener('keyup', (e) => recordActiveVerseBlock(e.target), true);
    document.addEventListener('selectionchange', () => {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) recordActiveVerseBlock(sel.anchorNode);
    });

    // Hardwire Shift+Tab to outdent cleanly (and learn LexFlow's exact Tab step size)
    window.addEventListener(
        'keydown',
        (e) => {
            if (e.key !== 'Tab') return;
            const ed = getEditor();
            const targetEl = e.target && (e.target.nodeType === 3 ? e.target.parentElement : e.target);
            if (!ed || !targetEl || !ed.contains(targetEl)) return;
            if (targetEl.closest('input, textarea, select, [role="dialog"], .modal, #lfFlowModalOverlay')) return;

            const sel = window.getSelection();
            if (sel && sel.rangeCount > 0) recordActiveVerseBlock(sel.anchorNode);

            // Plain Tab: let LexFlow indent normally, and learn the exact step size it uses
            if (!e.shiftKey) {
                const blk = sel && sel.rangeCount > 0 ? getDirectVerseBlock(ed, sel.anchorNode) : null;
                if (blk) {
                    const before = parseCssLength(blk.style.marginLeft) || { num: 0, unit: 'px' };
                    setTimeout(() => {
                        const after = parseCssLength(blk.style.marginLeft);
                        if (after && after.num > before.num) {
                            const delta = after.unit === before.unit ? after.num - before.num : after.num;
                            if (delta > 0) {
                                learnedStep = delta;
                                learnedUnit = after.unit;
                            }
                        }
                    }, 0);
                }
                return;
            }

            // Shift + Tab: intercept before LexFlow/browser so it ONLY outdents and NEVER merges lines
            if (!e.metaKey && !e.ctrlKey && !e.altKey) {
                e.preventDefault();
                e.stopImmediatePropagation();

                const blocks = getSelectedVerseBlocks(ed);
                if (blocks.length === 0) return;

                const mainEl = getMainScroller();
                const savedScrollTop = mainEl ? mainEl.scrollTop : null;
                const savedRange = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;

                let anyChanged = false;
                blocks.forEach((b) => {
                    if (outdentSingleBlock(ed, b)) anyChanged = true;
                });

                if (savedRange && sel) {
                    try {
                        sel.removeAllRanges();
                        sel.addRange(savedRange);
                    } catch (err) {}
                }

                if (anyChanged) {
                    try {
                        if (typeof refreshLocalBlockAttributes === 'function') refreshLocalBlockAttributes(blocks[0]);
                        else if (typeof refreshDocumentBlockAttributes === 'function') refreshDocumentBlockAttributes();
                    } catch (err) {}
                    try { if (typeof syncOverlayControls === 'function') syncOverlayControls(); } catch (err) {}
                    try { if (typeof scheduleSaveActiveProjectData === 'function') scheduleSaveActiveProjectData(); } catch (err) {}
                }

                if (mainEl && savedScrollTop !== null) {
                    [0, 16, 60].forEach((ms) => {
                        setTimeout(() => {
                            if (Math.abs(mainEl.scrollTop - savedScrollTop) > 4) {
                                mainEl.scrollTop = savedScrollTop;
                            }
                        }, ms);
                    });
                }
            }
        },
        true
    );
})();
	
	/* === LEXFLOW EXPANSION: FULL 27-BOOK NT OLD TESTAMENT QUOTES, ALLUSIONS & ECHOES === */
(function () {
    const OT_BOOKS = {
        Gen: [1, 'Genesis'], Exod: [2, 'Exodus'], Lev: [3, 'Leviticus'], Num: [4, 'Numbers'],
        Deut: [5, 'Deuteronomy'], Josh: [6, 'Joshua'], Judg: [7, 'Judges'], Ruth: [8, 'Ruth'],
        '1Sam': [9, '1 Samuel'], '2Sam': [10, '2 Samuel'], '1Kgs': [11, '1 Kings'], '2Kgs': [12, '2 Kings'],
        '1Chr': [13, '1 Chronicles'], '2Chr': [14, '2 Chronicles'], Ezra: [15, 'Ezra'], Neh: [16, 'Nehemiah'],
        Esth: [17, 'Esther'], Job: [18, 'Job'], Ps: [19, 'Psalm'], Prov: [20, 'Proverbs'],
        Eccl: [21, 'Ecclesiastes'], Song: [22, 'Song of Solomon'], Isa: [23, 'Isaiah'], Jer: [24, 'Jeremiah'],
        Lam: [25, 'Lamentations'], Ezek: [26, 'Ezekiel'], Dan: [27, 'Daniel'], Hos: [28, 'Hosea'],
        Joel: [29, 'Joel'], Amos: [30, 'Amos'], Obad: [31, 'Obadiah'], Jonah: [32, 'Jonah'],
        Mic: [33, 'Micah'], Nah: [34, 'Nahum'], Hab: [35, 'Habakkuk'], Zeph: [36, 'Zephaniah'],
        Hag: [37, 'Haggai'], Zech: [38, 'Zechariah'], Mal: [39, 'Malachi']
    };

    const NT_BOOK_NAMES = {
        40: 'Matthew', 41: 'Mark', 42: 'Luke', 43: 'John', 44: 'Acts', 45: 'Romans',
        46: '1 Corinthians', 47: '2 Corinthians', 48: 'Galatians', 49: 'Ephesians',
        50: 'Philippians', 51: 'Colossians', 52: '1 Thessalonians', 53: '2 Thessalonians',
        54: '1 Timothy', 55: '2 Timothy', 56: 'Titus', 57: 'Philemon', 58: 'Hebrews',
        59: 'James', 60: '1 Peter', 61: '2 Peter', 62: '1 John', 63: '2 John',
        64: '3 John', 65: 'Jude', 66: 'Revelation'
    };

    // Format: [ntKey, 'otRef|tierCode|themeNote', ...]  (q = Quote, a = Allusion, e = Echo)
    const FULL_NT_OT_DATA = [
        // --- 40. MATTHEW ---
        ['40_1_23', 'Isa 7:14|q|Virgin birth & Immanuel'],
        ['40_2_6', 'Mic 5:2|q|Ruler born in Bethlehem', '2Sam 5:2|a|Shepherd of Israel'],
        ['40_2_15', 'Hos 11:1|q|Out of Egypt I called My Son'],
        ['40_2_18', 'Jer 31:15|q|Rachel weeping for her children'],
        ['40_3_3', 'Isa 40:3|q|Voice crying in the wilderness'],
        ['40_3_17', 'Ps 2:7|a|My beloved Son', 'Isa 42:1|a|In whom I am well pleased'],
        ['40_4_4', 'Deut 8:3|q|Man shall not live on bread alone'],
        ['40_4_6', 'Ps 91:11-12|q|He will command His angels concerning you'],
        ['40_4_7', 'Deut 6:16|q|Do not put the Lord your God to the test'],
        ['40_4_10', 'Deut 6:13|q|Worship the Lord your God and serve Him only'],
        ['40_4_15', 'Isa 9:1|q|Land of Zebulun and Naphtali'],
        ['40_4_16', 'Isa 9:2|q|People sitting in darkness have seen a great light'],
        ['40_5_5', 'Ps 37:11|a|The meek shall inherit the earth'],
        ['40_5_21', 'Exod 20:13|q|You shall not murder'],
        ['40_5_27', 'Exod 20:14|q|You shall not commit adultery'],
        ['40_5_31', 'Deut 24:1|q|Certificate of divorce'],
        ['40_5_33', 'Lev 19:12|a|Do not swear falsely', 'Num 30:2|a|Keep your vows to the Lord'],
        ['40_5_38', 'Exod 21:24|q|Eye for eye and tooth for tooth'],
        ['40_5_43', 'Lev 19:18|q|Love your neighbor'],
        ['40_7_23', 'Ps 6:8|q|Depart from Me, you workers of lawlessness'],
        ['40_8_17', 'Isa 53:4|q|He Himself took our infirmities and bore our diseases'],
        ['40_9_13', 'Hos 6:6|q|I desire mercy, not sacrifice'],
        ['40_10_35', 'Mic 7:6|a|Household divided'],
        ['40_11_5', 'Isa 35:5-6|a|Blind see, lame walk', 'Isa 61:1|a|Good news preached to the poor'],
        ['40_11_10', 'Mal 3:1|q|I will send My messenger ahead of You'],
        ['40_11_29', 'Jer 6:16|a|You will find rest for your souls'],
        ['40_12_7', 'Hos 6:6|q|I desire mercy, not sacrifice'],
        ['40_12_18', 'Isa 42:1|q|Behold My Servant whom I have chosen'],
        ['40_12_19', 'Isa 42:2|q|He will not quarrel or cry out'],
        ['40_12_20', 'Isa 42:3|q|A bruised reed He will not break'],
        ['40_12_21', 'Isa 42:4|q|In His name the nations will put their hope'],
        ['40_12_40', 'Jonah 1:17|a|Three days and three nights in the belly of the fish'],
        ['40_13_14', 'Isa 6:9|q|Ever hearing but never understanding'],
        ['40_13_15', 'Isa 6:10|q|This people’s heart has grown callous'],
        ['40_13_35', 'Ps 78:2|q|I will open My mouth in parables'],
        ['40_15_4', 'Exod 20:12|q|Honor your father and mother', 'Exod 21:17|q|Whoever curses father or mother'],
        ['40_15_8', 'Isa 29:13|q|These people honor Me with their lips'],
        ['40_15_9', 'Isa 29:13|q|They worship Me in vain; teachings of men'],
        ['40_18_16', 'Deut 19:15|q|Every matter established by two or three witnesses'],
        ['40_19_4', 'Gen 1:27|q|Made them male and female'],
        ['40_19_5', 'Gen 2:24|q|The two will become one flesh'],
        ['40_19_18', 'Exod 20:13-16|q|Commands of the Decalogue'],
        ['40_19_19', 'Exod 20:12|q|Honor father and mother', 'Lev 19:18|q|Love your neighbor as yourself'],
        ['40_21_5', 'Zech 9:9|q|Your King comes to you, gentle and riding on a donkey', 'Isa 62:11|a|Say to Daughter Zion'],
        ['40_21_9', 'Ps 118:25-26|q|Blessed is He who comes in the name of the Lord'],
        ['40_21_13', 'Isa 56:7|q|My house will be called a house of prayer', 'Jer 7:11|q|A den of robbers'],
        ['40_21_16', 'Ps 8:2|q|From the lips of children and infants You have ordained praise'],
        ['40_21_42', 'Ps 118:22-23|q|The stone the builders rejected has become the cornerstone'],
        ['40_22_24', 'Deut 25:5|q|Levirate marriage law'],
        ['40_22_32', 'Exod 3:6|q|I am the God of Abraham, Isaac, and Jacob'],
        ['40_22_37', 'Deut 6:5|q|Love the Lord your God with all your heart'],
        ['40_22_39', 'Lev 19:18|q|Love your neighbor as yourself'],
        ['40_22_44', 'Ps 110:1|q|The Lord said to my Lord: Sit at My right hand'],
        ['40_23_39', 'Ps 118:26|q|Blessed is He who comes in the name of the Lord'],
        ['40_24_15', 'Dan 9:27|a|Abomination of desolation', 'Dan 11:31|a|Desecration of the sanctuary'],
        ['40_24_29', 'Isa 13:10|a|Sun darkened and stars fall', 'Joel 2:10|a|Cosmic shaking'],
        ['40_24_30', 'Dan 7:13|a|Son of Man coming on the clouds', 'Zech 12:10|a|Tribes of the earth will mourn'],
        ['40_26_28', 'Exod 24:8|a|Blood of the covenant', 'Jer 31:31|a|New covenant'],
        ['40_26_31', 'Zech 13:7|q|I will strike the Shepherd, and the sheep will be scattered'],
        ['40_26_64', 'Ps 110:1|a|Seated at the right hand of Power', 'Dan 7:13|a|Coming on the clouds of heaven'],
        ['40_27_9', 'Zech 11:12-13|q|Thirty pieces of silver and the potter’s field', 'Jer 32:6-9|a|Purchase of the field'],
        ['40_27_35', 'Ps 22:18|a|Divided His garments by casting lots'],
        ['40_27_43', 'Ps 22:8|a|He trusts in God; let God rescue Him'],
        ['40_27_46', 'Ps 22:1|q|My God, My God, why have You forsaken Me?'],

        // --- 41. MARK ---
        ['41_1_2', 'Mal 3:1|q|I will send My messenger ahead of You', 'Exod 23:20|a|Messenger before you on the way'],
        ['41_1_3', 'Isa 40:3|q|Prepare the way for the Lord'],
        ['41_1_11', 'Ps 2:7|a|You are My beloved Son', 'Isa 42:1|a|In You I am well pleased'],
        ['41_4_12', 'Isa 6:9-10|q|Seeing they may see and not perceive'],
        ['41_7_6', 'Isa 29:13|q|These people honor Me with their lips'],
        ['41_7_7', 'Isa 29:13|q|Teaching as doctrines the precepts of men'],
        ['41_7_10', 'Exod 20:12|q|Honor your father and mother', 'Exod 21:17|q|Whoever reviles father or mother'],
        ['41_9_48', 'Isa 66:24|q|Where their worm does not die and the fire is not quenched'],
        ['41_10_6', 'Gen 1:27|q|God made them male and female'],
        ['41_10_7', 'Gen 2:24|q|A man will leave his father and mother'],
        ['41_10_8', 'Gen 2:24|q|The two will become one flesh'],
        ['41_10_19', 'Exod 20:12-16|q|Commands of the Decalogue'],
        ['41_11_9', 'Ps 118:25-26|q|Hosanna! Blessed is He who comes in the name of the Lord'],
        ['41_11_17', 'Isa 56:7|q|House of prayer for all nations', 'Jer 7:11|q|Den of robbers'],
        ['41_12_1', 'Isa 5:1-2|a|Parable of the vineyard'],
        ['41_12_10', 'Ps 118:22|q|The stone the builders rejected has become the cornerstone'],
        ['41_12_11', 'Ps 118:23|q|This is from the Lord, and it is marvelous in our eyes'],
        ['41_12_19', 'Deut 25:5|q|Raise up offspring for his brother'],
        ['41_12_26', 'Exod 3:6|q|I am the God of Abraham, Isaac, and Jacob'],
        ['41_12_29', 'Deut 6:4|q|Hear, O Israel: The Lord our God, the Lord is One'],
        ['41_12_30', 'Deut 6:5|q|Love the Lord your God with all your heart'],
        ['41_12_31', 'Lev 19:18|q|Love your neighbor as yourself'],
        ['41_12_36', 'Ps 110:1|q|The Lord said to my Lord: Sit at My right hand'],
        ['41_13_14', 'Dan 9:27|a|Abomination of desolation'],
        ['41_13_24', 'Isa 13:10|a|Sun darkened and moon not giving its light'],
        ['41_13_26', 'Dan 7:13|a|Son of Man coming in the clouds'],
        ['41_14_24', 'Exod 24:8|a|My blood of the covenant'],
        ['41_14_27', 'Zech 13:7|q|I will strike the Shepherd, and the sheep will be scattered'],
        ['41_14_62', 'Ps 110:1|a|Seated at the right hand of Power', 'Dan 7:13|a|Coming with the clouds of heaven'],
        ['41_15_24', 'Ps 22:18|a|Dividing His garments by casting lots'],
        ['41_15_34', 'Ps 22:1|q|My God, My God, why have You forsaken Me?'],

        // --- 42. LUKE ---
        ['42_1_17', 'Mal 4:5-6|a|Spirit and power of Elijah turning hearts'],
        ['42_1_46', '1Sam 2:1|e|Echo of Hannah’s song of praise'],
        ['42_1_52', '1Sam 2:7|e|Brings down rulers and exalts the humble'],
        ['42_1_53', 'Ps 107:9|e|Satisfies the hungry with good things'],
        ['42_1_79', 'Isa 9:2|a|Shine on those living in darkness and shadow of death'],
        ['42_2_23', 'Exod 13:2|q|Every firstborn male consecrated to the Lord'],
        ['42_2_24', 'Lev 12:8|q|A pair of turtledoves or two young pigeons'],
        ['42_2_32', 'Isa 42:6|a|A light for revelation to the Gentiles', 'Isa 49:6|a|Light to the nations'],
        ['42_3_4', 'Isa 40:3|q|Voice of one calling in the wilderness'],
        ['42_3_5', 'Isa 40:4|q|Every valley filled and mountain brought low'],
        ['42_3_6', 'Isa 40:5|q|All mankind will see God’s salvation'],
        ['42_3_22', 'Ps 2:7|a|You are My beloved Son', 'Isa 42:1|a|In You I am well pleased'],
        ['42_4_4', 'Deut 8:3|q|Man shall not live on bread alone'],
        ['42_4_8', 'Deut 6:13|q|Worship the Lord your God and serve Him only'],
        ['42_4_10', 'Ps 91:11|q|He will command His angels concerning You'],
        ['42_4_11', 'Ps 91:12|q|They will lift You up in their hands'],
        ['42_4_12', 'Deut 6:16|q|Do not put the Lord your God to the test'],
        ['42_4_18', 'Isa 61:1|q|The Spirit of the Lord is on Me', 'Isa 58:6|q|Set the oppressed free'],
        ['42_4_19', 'Isa 61:2|q|Proclaim the year of the Lord’s favor'],
        ['42_7_22', 'Isa 35:5-6|a|Blind receive sight, lame walk', 'Isa 61:1|a|Good news preached to the poor'],
        ['42_7_27', 'Mal 3:1|q|I will send My messenger ahead of You'],
        ['42_8_10', 'Isa 6:9|q|Though seeing, they may not see'],
        ['42_10_27', 'Deut 6:5|q|Love the Lord your God', 'Lev 19:18|q|Love your neighbor as yourself'],
        ['42_13_27', 'Ps 6:8|q|Depart from Me, all you evildoers'],
        ['42_13_35', 'Ps 118:26|q|Blessed is He who comes in the name of the Lord'],
        ['42_18_20', 'Exod 20:12-16|q|Commands of the Decalogue'],
        ['42_19_38', 'Ps 118:26|q|Blessed is the King who comes in the name of the Lord'],
        ['42_19_46', 'Isa 56:7|q|My house will be a house of prayer', 'Jer 7:11|q|A den of robbers'],
        ['42_20_17', 'Ps 118:22|q|The stone the builders rejected has become the cornerstone'],
        ['42_20_28', 'Deut 25:5|q|Levirate marriage law'],
        ['42_20_37', 'Exod 3:6|q|The God of Abraham, Isaac, and Jacob'],
        ['42_20_42', 'Ps 110:1|q|The Lord said to my Lord: Sit at My right hand'],
        ['42_20_43', 'Ps 110:1|q|Until I make Your enemies a footstool'],
        ['42_21_27', 'Dan 7:13|a|Son of Man coming in a cloud with power'],
        ['42_22_20', 'Jer 31:31|a|New covenant in My blood', 'Exod 24:8|a|Blood of the covenant'],
        ['42_22_37', 'Isa 53:12|q|He was numbered with the transgressors'],
        ['42_22_69', 'Ps 110:1|a|Seated at the right hand of the power of God', 'Dan 7:13|a|Son of Man enthroned'],
        ['42_23_30', 'Hos 10:8|q|Say to the mountains, Fall on us'],
        ['42_23_46', 'Ps 31:5|q|Into Your hands I commit My spirit'],

        // --- 43. JOHN ---
        ['43_1_1', 'Gen 1:1|e|In the beginning — new creation echo'],
        ['43_1_14', 'Exod 40:34|e|Dwelt (tabernacled) among us & glory of the Lord'],
        ['43_1_23', 'Isa 40:3|q|Make straight the way for the Lord'],
        ['43_1_29', 'Isa 53:7|a|Lamb of God bearing sin', 'Exod 12:3|e|Passover Lamb'],
        ['43_1_51', 'Gen 28:12|a|Angels ascending and descending on the Son of Man'],
        ['43_2_17', 'Ps 69:9|q|Zeal for Your house will consume Me'],
        ['43_3_14', 'Num 21:8-9|a|Moses lifted up the serpent in the wilderness'],
        ['43_6_31', 'Ps 78:24|q|He gave them bread from heaven to eat', 'Exod 16:4|a|Manna from heaven'],
        ['43_6_45', 'Isa 54:13|q|They will all be taught by God'],
        ['43_7_38', 'Zech 14:8|a|Living waters flowing out', 'Isa 58:11|e|Spring whose waters never fail'],
        ['43_8_17', 'Deut 19:15|q|Testimony of two witnesses is valid'],
        ['43_8_58', 'Exod 3:14|a|Before Abraham was born, I AM'],
        ['43_10_11', 'Ezek 34:11-12|a|The Good Shepherd caring for His sheep'],
        ['43_10_34', 'Ps 82:6|q|I have said, You are gods'],
        ['43_12_13', 'Ps 118:25-26|q|Hosanna! Blessed is He who comes in the name of the Lord'],
        ['43_12_15', 'Zech 9:9|q|Do not be afraid, Daughter Zion; your King is coming'],
        ['43_12_38', 'Isa 53:1|q|Lord, who has believed our message?'],
        ['43_12_40', 'Isa 6:10|q|He has blinded their eyes and hardened their hearts'],
        ['43_13_18', 'Ps 41:9|q|He who shared My bread has lifted up his heel against Me'],
        ['43_15_25', 'Ps 35:19|q|They hated Me without reason', 'Ps 69:4|q|Hated without cause'],
        ['43_19_24', 'Ps 22:18|q|They divided My garments among them and cast lots'],
        ['43_19_28', 'Ps 69:21|a|Thirst on the cross'],
        ['43_19_36', 'Exod 12:46|q|Not one of His bones will be broken', 'Ps 34:20|q|Protects all His bones'],
        ['43_19_37', 'Zech 12:10|q|They will look on the One they have pierced'],

        // --- 44. ACTS ---
        ['44_1_20', 'Ps 69:25|q|May his place be deserted', 'Ps 109:8|q|May another take his position'],
        ['44_2_17', 'Joel 2:28|q|In the last days I will pour out My Spirit'],
        ['44_2_18', 'Joel 2:29|q|Even on My servants I will pour out My Spirit'],
        ['44_2_19', 'Joel 2:30|q|Wonders in the heavens above and signs on earth'],
        ['44_2_20', 'Joel 2:31|q|Sun turned to darkness and moon to blood'],
        ['44_2_21', 'Joel 2:32|q|Everyone who calls on the name of the Lord will be saved'],
        ['44_2_25', 'Ps 16:8|q|I saw the Lord always before me'],
        ['44_2_26', 'Ps 16:9|q|My heart is glad and my tongue rejoices'],
        ['44_2_27', 'Ps 16:10|q|You will not abandon my soul to Hades'],
        ['44_2_28', 'Ps 16:11|q|You have made known to me the paths of life'],
        ['44_2_34', 'Ps 110:1|q|The Lord said to my Lord: Sit at My right hand'],
        ['44_2_35', 'Ps 110:1|q|Until I make Your enemies a footstool'],
        ['44_3_22', 'Deut 18:15|q|The Lord God will raise up a prophet like me'],
        ['44_3_23', 'Deut 18:19|q|Anyone who does not listen will be cut off', 'Lev 23:29|a|Cut off from the people'],
        ['44_3_25', 'Gen 22:18|q|Through your offspring all peoples on earth will be blessed'],
        ['44_4_11', 'Ps 118:22|q|The stone you builders rejected has become the cornerstone'],
        ['44_4_24', 'Exod 20:11|a|Creator of heaven, earth, and sea', 'Ps 146:6|a|Maker of all things'],
        ['44_4_25', 'Ps 2:1|q|Why do the nations rage and the peoples plot in vain?'],
        ['44_4_26', 'Ps 2:2|q|Kings of the earth take their stand against the Lord’s Anointed'],
        ['44_7_3', 'Gen 12:1|q|Leave your country and your people'],
        ['44_7_6', 'Gen 15:13|q|Your descendants will be strangers in a foreign land 400 years'],
        ['44_7_7', 'Gen 15:14|q|I will punish the nation they serve', 'Exod 3:12|q|Worship Me in this place'],
        ['44_7_27', 'Exod 2:14|q|Who made you ruler and judge over us?'],
        ['44_7_32', 'Exod 3:6|q|I am the God of your fathers, Abraham, Isaac, and Jacob'],
        ['44_7_33', 'Exod 3:5|q|Take off your sandals, for the place is holy ground'],
        ['44_7_34', 'Exod 3:7-8|q|I have indeed seen the oppression of My people'],
        ['44_7_37', 'Deut 18:15|q|God will raise up for you a prophet like me'],
        ['44_7_40', 'Exod 32:1|q|Make us gods who will go before us'],
        ['44_7_42', 'Amos 5:25|q|Did you bring Me sacrifices forty years in the wilderness?'],
        ['44_7_43', 'Amos 5:26-27|q|I will send you into exile beyond Babylon'],
        ['44_7_49', 'Isa 66:1|q|Heaven is My throne, and the earth is My footstool'],
        ['44_7_50', 'Isa 66:2|q|Has not My hand made all these things?'],
        ['44_8_32', 'Isa 53:7|q|Led like a sheep to the slaughter'],
        ['44_8_33', 'Isa 53:8|q|In His humiliation He was deprived of justice'],
        ['44_13_22', '1Sam 13:14|a|A man after My own heart', 'Ps 89:20|a|I have found David My servant'],
        ['44_13_33', 'Ps 2:7|q|You are My Son; today I have begotten You'],
        ['44_13_34', 'Isa 55:3|q|I will give you the holy and sure blessings promised to David'],
        ['44_13_35', 'Ps 16:10|q|You will not let Your Holy One see decay'],
        ['44_13_41', 'Hab 1:5|q|Look, you scoffers, wonder and perish'],
        ['44_13_47', 'Isa 49:6|q|I have made you a light for the Gentiles'],
        ['44_15_16', 'Amos 9:11|q|I will rebuild David’s fallen tent'],
        ['44_15_17', 'Amos 9:12|q|That the rest of mankind may seek the Lord'],
        ['44_23_5', 'Exod 22:28|q|Do not speak evil about the ruler of your people'],
        ['44_28_26', 'Isa 6:9|q|Ever hearing but never understanding'],
        ['44_28_27', 'Isa 6:10|q|This people’s heart has become calloused'],

        // --- 45. ROMANS ---
        ['45_1_17', 'Hab 2:4|q|The righteous will live by faith'],
        ['45_2_6', 'Ps 62:12|q|God will repay each person according to what they have done', 'Prov 24:12|q|Repay according to works'],
        ['45_2_24', 'Isa 52:5|q|God’s name is blasphemed among the Gentiles because of you'],
        ['45_3_4', 'Ps 51:4|q|So that You may be proved right when You speak'],
        ['45_3_10', 'Ps 14:1|q|There is no one righteous, not even one', 'Eccl 7:20|a|Not a righteous person on earth'],
        ['45_3_11', 'Ps 14:2|q|There is no one who understands or seeks God'],
        ['45_3_12', 'Ps 14:3|q|All have turned away; no one does good'],
        ['45_3_13', 'Ps 5:9|q|Their throats are open graves', 'Ps 140:3|q|Poison of vipers is on their lips'],
        ['45_3_14', 'Ps 10:7|q|Their mouths are full of cursing and bitterness'],
        ['45_3_15', 'Isa 59:7|q|Their feet are swift to shed blood'],
        ['45_3_16', 'Isa 59:7|q|Ruin and misery mark their ways'],
        ['45_3_17', 'Isa 59:8|q|The way of peace they do not know'],
        ['45_3_18', 'Ps 36:1|q|There is no fear of God before their eyes'],
        ['45_3_20', 'Ps 143:2|a|No one will be declared righteous in His sight'],
        ['45_4_3', 'Gen 15:6|q|Abraham believed God, and it was credited to him as righteousness'],
        ['45_4_7', 'Ps 32:1|q|Blessed are those whose transgressions are forgiven'],
        ['45_4_8', 'Ps 32:2|q|Blessed is the one whose sin the Lord will never count against them'],
        ['45_4_17', 'Gen 17:5|q|I have made you a father of many nations'],
        ['45_4_18', 'Gen 15:5|q|So shall your offspring be'],
        ['45_7_7', 'Exod 20:17|q|You shall not covet'],
        ['45_8_36', 'Ps 44:22|q|For Your sake we face death all day long'],
        ['45_9_7', 'Gen 21:12|q|Through Isaac your offspring will be reckoned'],
        ['45_9_9', 'Gen 18:10|q|At the appointed time I will return, and Sarah will have a son'],
        ['45_9_12', 'Gen 25:23|q|The older will serve the younger'],
        ['45_9_13', 'Mal 1:2-3|q|Jacob I loved, but Esau I hated'],
        ['45_9_15', 'Exod 33:19|q|I will have mercy on whom I have mercy'],
        ['45_9_17', 'Exod 9:16|q|I raised you up for this very purpose, to display My power'],
        ['45_9_20', 'Isa 29:16|a|Shall what is formed say to the Potter?', 'Isa 45:9|a|Clay questioning the Potter'],
        ['45_9_25', 'Hos 2:23|q|I will call them My people who are not My people'],
        ['45_9_26', 'Hos 1:10|q|They will be called children of the living God'],
        ['45_9_27', 'Isa 10:22|q|Only the remnant will be saved'],
        ['45_9_28', 'Isa 10:23|q|The Lord will carry out His sentence with speed and finality'],
        ['45_9_29', 'Isa 1:9|q|Unless the Lord Almighty had left us descendants'],
        ['45_9_33', 'Isa 28:16|q|I lay in Zion a stone', 'Isa 8:14|q|A stone of stumbling and rock of offense'],
        ['45_10_5', 'Lev 18:5|q|The person who does these things will live by them'],
        ['45_10_6', 'Deut 30:12|q|Who will ascend into heaven?'],
        ['45_10_7', 'Deut 30:13|q|Who will descend into the deep?'],
        ['45_10_8', 'Deut 30:14|q|The word is near you; it is in your mouth and in your heart'],
        ['45_10_11', 'Isa 28:16|q|Anyone who believes in Him will never be put to shame'],
        ['45_10_13', 'Joel 2:32|q|Everyone who calls on the name of the Lord will be saved'],
        ['45_10_15', 'Isa 52:7|q|How beautiful are the feet of those who bring good news'],
        ['45_10_16', 'Isa 53:1|q|Lord, who has believed our message?'],
        ['45_10_18', 'Ps 19:4|q|Their voice has gone out into all the earth'],
        ['45_10_19', 'Deut 32:21|q|I will make you envious by those who are not a nation'],
        ['45_10_20', 'Isa 65:1|q|I was found by those who did not seek Me'],
        ['45_10_21', 'Isa 65:2|q|All day long I have held out My hands to a disobedient people'],
        ['45_11_3', '1Kgs 19:10|q|Lord, they have killed Your prophets'],
        ['45_11_4', '1Kgs 19:18|q|I have reserved for Myself seven thousand who have not bowed to Baal'],
        ['45_11_8', 'Deut 29:4|q|Eyes that could not see and ears that could not hear', 'Isa 29:10|q|Spirit of stupor'],
        ['45_11_9', 'Ps 69:22|q|May their table become a snare and a trap'],
        ['45_11_10', 'Ps 69:23|q|May their eyes be darkened so they cannot see'],
        ['45_11_26', 'Isa 59:20|q|The Deliverer will come from Zion'],
        ['45_11_27', 'Isa 59:21|q|This is My covenant with them', 'Isa 27:9|q|When I take away their sins'],
        ['45_11_34', 'Isa 40:13|q|Who has known the mind of the Lord?'],
        ['45_11_35', 'Job 41:11|q|Who has ever given to God, that God should repay them?'],
        ['45_12_19', 'Deut 32:35|q|It is Mine to avenge; I will repay'],
        ['45_12_20', 'Prov 25:21-22|q|If your enemy is hungry, feed him'],
        ['45_13_9', 'Exod 20:13-17|q|Commands of the Decalogue', 'Lev 19:18|q|Love your neighbor as yourself'],
        ['45_14_11', 'Isa 45:23|q|Every knee will bow before Me; every tongue will confess'],
        ['45_15_3', 'Ps 69:9|q|The insults of those who insult You have fallen on Me'],
        ['45_15_9', 'Ps 18:49|q|I will praise You among the Gentiles', '2Sam 22:50|q|Sing praises to Your name'],
        ['45_15_10', 'Deut 32:43|q|Rejoice, you Gentiles, with His people'],
        ['45_15_11', 'Ps 117:1|q|Praise the Lord, all you Gentiles'],
        ['45_15_12', 'Isa 11:10|q|The Root of Jesse will spring up; in Him the Gentiles will hope'],
        ['45_15_21', 'Isa 52:15|q|Those who were not told about Him will see'],

        // --- 46. 1 CORINTHIANS ---
        ['46_1_19', 'Isa 29:14|q|I will destroy the wisdom of the wise'],
        ['46_1_31', 'Jer 9:24|q|Let the one who boasts boast in the Lord'],
        ['46_2_9', 'Isa 64:4|q|What no eye has seen, what no ear has heard'],
        ['46_2_16', 'Isa 40:13|q|Who has known the mind of the Lord so as to instruct Him?'],
        ['46_3_19', 'Job 5:13|q|He catches the wise in their craftiness'],
        ['46_3_20', 'Ps 94:11|q|The Lord knows that the thoughts of the wise are futile'],
        ['46_5_7', 'Exod 12:21|a|Christ, our Passover Lamb, has been sacrificed'],
        ['46_5_13', 'Deut 17:7|q|Expel the wicked person from among you'],
        ['46_6_16', 'Gen 2:24|q|The two will become one flesh'],
        ['46_9_9', 'Deut 25:4|q|Do not muzzle an ox while it is treading out the grain'],
        ['46_10_7', 'Exod 32:6|q|The people sat down to eat and drink and got up to revel'],
        ['46_10_26', 'Ps 24:1|q|The earth is the Lord’s, and everything in it'],
        ['46_14_21', 'Isa 28:11-12|q|With other tongues and through the lips of foreigners I will speak'],
        ['46_15_25', 'Ps 110:1|a|Reign until He has put all enemies under His feet'],
        ['46_15_27', 'Ps 8:6|q|He has put everything under His feet'],
        ['46_15_32', 'Isa 22:13|q|Let us eat and drink, for tomorrow we die'],
        ['46_15_45', 'Gen 2:7|q|The first man Adam became a living being'],
        ['46_15_54', 'Isa 25:8|q|Death has been swallowed up in victory'],
        ['46_15_55', 'Hos 13:14|q|Where, O death, is your victory? Where, O death, is your sting?'],

        // --- 47. 2 CORINTHIANS ---
        ['47_3_3', 'Jer 31:33|a|Written on tablets of human hearts', 'Ezek 36:26|a|Heart of flesh'],
        ['47_3_13', 'Exod 34:33|a|Moses putting a veil over his face'],
        ['47_4_6', 'Gen 1:3|a|Let light shine out of darkness', 'Isa 9:2|e|Light shining in darkness'],
        ['47_4_13', 'Ps 116:10|q|I believed; therefore I have spoken'],
        ['47_6_2', 'Isa 49:8|q|In the time of My favor I heard you; in the day of salvation I helped you'],
        ['47_6_16', 'Lev 26:12|q|I will live with them and walk among them', 'Ezek 37:27|q|I will be their God'],
        ['47_6_17', 'Isa 52:11|q|Come out from them and be separate', 'Ezek 20:34|a|I will receive you'],
        ['47_6_18', '2Sam 7:14|q|I will be a Father to you', 'Isa 43:6|a|My sons and daughters'],
        ['47_8_15', 'Exod 16:18|q|The one who gathered much did not have too much'],
        ['47_9_7', 'Prov 22:8|e|God loves a cheerful giver (LXX)'],
        ['47_9_9', 'Ps 112:9|q|They have freely scattered their gifts to the poor'],
        ['47_10_17', 'Jer 9:24|q|Let the one who boasts boast in the Lord'],
        ['47_13_1', 'Deut 19:15|q|Every matter established by two or three witnesses'],

        // --- 48. GALATIANS ---
        ['48_2_16', 'Ps 143:2|a|By works of the law no one will be justified'],
        ['48_3_6', 'Gen 15:6|q|Abraham believed God, and it was credited to him as righteousness'],
        ['48_3_8', 'Gen 12:3|q|All nations will be blessed through you', 'Gen 18:18|q|Blessing to the nations'],
        ['48_3_10', 'Deut 27:26|q|Cursed is everyone who does not continue to do everything written in the Law'],
        ['48_3_11', 'Hab 2:4|q|The righteous will live by faith'],
        ['48_3_12', 'Lev 18:5|q|The person who does these things will live by them'],
        ['48_3_13', 'Deut 21:23|q|Cursed is everyone who is hung on a pole'],
        ['48_3_16', 'Gen 12:7|q|To your offspring (Seed)', 'Gen 22:18|a|Promise to the Seed'],
        ['48_4_27', 'Isa 54:1|q|Be glad, barren woman, you who never bore a child'],
        ['48_4_30', 'Gen 21:10|q|Get rid of the slave woman and her son'],
        ['48_5_14', 'Lev 19:18|q|Love your neighbor as yourself'],

        // --- 49. EPHESIANS ---
        ['49_1_20', 'Ps 110:1|a|Seated Him at His right hand in the heavenly realms'],
        ['49_1_22', 'Ps 8:6|q|God placed all things under His feet'],
        ['49_2_17', 'Isa 57:19|a|Peace to you who were far away and peace to those who were near', 'Isa 52:7|e|Proclaiming peace'],
        ['49_4_8', 'Ps 68:18|q|When He ascended on high, He took many captives and gave gifts'],
        ['49_4_25', 'Zech 8:16|a|Speak truthfully to your neighbor'],
        ['49_4_26', 'Ps 4:4|q|In your anger do not sin'],
        ['49_5_14', 'Isa 60:1|a|Arise, shine', 'Isa 26:19|e|Wake up from the dead'],
        ['49_5_31', 'Gen 2:24|q|A man will leave his father and mother and become one flesh'],
        ['49_6_2', 'Exod 20:12|q|Honor your father and mother', 'Deut 5:16|q|First commandment with a promise'],
        ['49_6_3', 'Exod 20:12|q|That it may go well with you and you may enjoy long life', 'Deut 5:16|q|Long life on the earth'],
        ['49_6_14', 'Isa 11:5|a|Belt of truth', 'Isa 59:17|a|Breastplate of righteousness'],
        ['49_6_15', 'Isa 52:7|a|Feet fitted with the readiness of the gospel of peace'],
        ['49_6_17', 'Isa 59:17|a|Helmet of salvation', 'Isa 49:2|e|Mouth like a sharpened sword'],

        // --- 50. PHILIPPIANS ---
        ['50_1_19', 'Job 13:16|a|This will turn out for my deliverance (verbatim LXX)'],
        ['50_2_10', 'Isa 45:23|a|At the name of Jesus every knee should bow'],
        ['50_2_11', 'Isa 45:23|a|Every tongue confess that Jesus Christ is Lord'],
        ['50_2_15', 'Deut 32:5|a|Crooked and warped generation', 'Dan 12:3|e|Shine like stars'],
        ['50_4_18', 'Exod 29:18|e|Fragrant offering, an acceptable sacrifice', 'Ezek 20:41|e|Pleasing aroma'],

        // --- 51. COLOSSIANS ---
        ['51_1_15', 'Ps 89:27|e|Firstborn over all creation', 'Gen 1:26|e|Image of God'],
        ['51_2_22', 'Isa 29:13|a|Human commands and teachings'],
        ['51_3_1', 'Ps 110:1|a|Christ is seated at the right hand of God'],
        ['51_3_10', 'Gen 1:26-27|e|Renewed in knowledge in the image of its Creator'],

        // --- 52. 1 THESSALONIANS ---
        ['52_2_4', 'Jer 11:20|e|God who tests our hearts'],
        ['52_4_5', 'Ps 79:6|e|Nations that do not know God', 'Jer 10:25|e|Peoples who do not know You'],
        ['52_4_6', 'Ps 94:1|e|The Lord is an avenger'],
        ['52_4_8', 'Ezek 36:27|e|God who gives you His Holy Spirit', 'Ezek 37:14|e|Put My Spirit in you'],
        ['52_5_8', 'Isa 59:17|a|Breastplate of faith and love, helmet of the hope of salvation'],

        // --- 53. 2 THESSALONIANS ---
        ['53_1_8', 'Isa 66:15|a|Coming in blazing fire', 'Jer 10:25|a|Vengeance on those who do not know God'],
        ['53_1_9', 'Isa 2:10|a|Shut out from the presence of the Lord and splendor of His might', 'Isa 2:19|a|Glory of His majesty'],
        ['53_1_10', 'Ps 89:7|e|Glorified in His holy people', 'Ps 68:35|e|Marveled at among His saints'],
        ['53_1_12', 'Isa 66:5|e|Name of the Lord glorified'],
        ['53_2_4', 'Dan 11:36|a|Exalts himself over everything called God', 'Ezek 28:2|a|Sets himself up in God’s temple'],
        ['53_2_8', 'Isa 11:4|a|Overthrow with the breath of His mouth'],

        // --- 54. 1 TIMOTHY ---
        ['54_2_13', 'Gen 2:7|a|Adam was formed first', 'Gen 2:22|a|Then Eve'],
        ['54_2_14', 'Gen 3:6|a|The woman was deceived', 'Gen 3:13|a|The serpent deceived me'],
        ['54_5_18', 'Deut 25:4|q|Do not muzzle an ox while it is treading out the grain'],
        ['54_5_19', 'Deut 19:15|a|Accusation supported by two or three witnesses'],
        ['54_6_15', 'Deut 10:17|e|King of kings and Lord of lords', 'Dan 2:47|e|Lord of kings'],

        // --- 55. 2 TIMOTHY ---
        ['55_2_19', 'Num 16:5|q|The Lord knows those who are His', 'Isa 26:13|e|Everyone who confesses the name of the Lord'],
        ['55_3_8', 'Exod 7:11|a|Magicians opposing Moses in Egypt'],
        ['55_4_14', 'Ps 62:12|a|The Lord will repay him for what he has done', 'Prov 24:12|a|Repay according to works'],
        ['55_4_17', 'Ps 22:21|e|Delivered from the lion’s mouth', 'Dan 6:22|e|Shut the mouths of the lions'],

        // --- 56. TITUS ---
        ['56_2_14', 'Ps 130:8|a|Redeem us from all wickedness', 'Exod 19:5|a|A people that are His very own', 'Ezek 37:23|e|Cleanse and save His people'],
        ['56_3_5', 'Ezek 36:25-27|e|Washing of rebirth and renewal by the Holy Spirit'],

        // --- 57. PHILEMON ---
        ['57_1_15', 'Gen 45:5|e|Providence in temporary separation (echo of Joseph)'],
        ['57_1_16', 'Deut 15:12-17|e|No longer merely a servant, but a beloved brother', 'Lev 25:39-43|e|Treat as a brother'],

        // --- 58. HEBREWS (COMPREHENSIVE) ---
        ['58_1_3', 'Ps 110:1|a|Sat down at the right hand of the Majesty in heaven'],
        ['58_1_5', 'Ps 2:7|q|You are My Son; today I have begotten You', '2Sam 7:14|q|I will be His Father, and He will be My Son'],
        ['58_1_6', 'Deut 32:43|q|Let all God’s angels worship Him', 'Ps 97:7|q|Worship Him, all you gods/angels'],
        ['58_1_7', 'Ps 104:4|q|He makes His angels winds, His servants flames of fire'],
        ['58_1_8', 'Ps 45:6|q|Your throne, O God, will last for ever and ever'],
        ['58_1_9', 'Ps 45:7|q|You have loved righteousness and hated wickedness'],
        ['58_1_10', 'Ps 102:25|q|In the beginning, Lord, You laid the foundations of the earth'],
        ['58_1_11', 'Ps 102:26|q|They will perish, but You remain'],
        ['58_1_12', 'Ps 102:27|q|You remain the same, and Your years will never end'],
        ['58_1_13', 'Ps 110:1|q|Sit at My right hand until I make Your enemies a footstool'],
        ['58_2_6', 'Ps 8:4|q|What is mankind that You are mindful of them?'],
        ['58_2_7', 'Ps 8:5|q|You made them a little lower than the angels'],
        ['58_2_8', 'Ps 8:6|q|You put everything under their feet'],
        ['58_2_12', 'Ps 22:22|q|I will declare Your name to My brothers and sisters'],
        ['58_2_13', 'Isa 8:17|q|I will put My trust in Him', 'Isa 8:18|q|Here am I, and the children God has given Me'],
        ['58_3_2', 'Num 12:7|a|Moses was faithful in all God’s house'],
        ['58_3_5', 'Num 12:7|a|Moses faithful as a servant in all God’s house'],
        ['58_3_7', 'Ps 95:7|q|Today, if you hear His voice'],
        ['58_3_8', 'Ps 95:8|q|Do not harden your hearts as in the rebellion'],
        ['58_3_9', 'Ps 95:9|q|Where your ancestors tested and tried Me'],
        ['58_3_10', 'Ps 95:10|q|For forty years I was angry with that generation'],
        ['58_3_11', 'Ps 95:11|q|So I declared on oath in My anger, They shall never enter My rest'],
        ['58_3_15', 'Ps 95:7-8|q|Today, if you hear His voice, do not harden your hearts'],
        ['58_4_3', 'Ps 95:11|q|They shall never enter My rest'],
        ['58_4_4', 'Gen 2:2|q|On the seventh day God rested from all His works'],
        ['58_4_5', 'Ps 95:11|q|They shall never enter My rest'],
        ['58_4_7', 'Ps 95:7-8|q|Today, if you hear His voice, do not harden your hearts'],
        ['58_5_5', 'Ps 2:7|q|You are My Son; today I have begotten You'],
        ['58_5_6', 'Ps 110:4|q|You are a priest forever, in the order of Melchizedek'],
        ['58_6_14', 'Gen 22:17|q|I will surely bless you and give you many descendants'],
        ['58_7_1', 'Gen 14:17-20|a|Melchizedek king of Salem meeting Abraham'],
        ['58_7_17', 'Ps 110:4|q|You are a priest forever, in the order of Melchizedek'],
        ['58_7_21', 'Ps 110:4|q|The Lord has sworn and will not change His mind'],
        ['58_8_5', 'Exod 25:40|q|See to it that you make everything according to the pattern shown on the mountain'],
        ['58_8_8', 'Jer 31:31|q|The days are coming when I will make a new covenant'],
        ['58_8_9', 'Jer 31:32|q|Not like the covenant I made with their ancestors'],
        ['58_8_10', 'Jer 31:33|q|I will put My laws in their minds and write them on their hearts'],
        ['58_8_11', 'Jer 31:34|q|No longer will they teach their neighbor, saying, Know the Lord'],
        ['58_8_12', 'Jer 31:34|q|I will forgive their wickedness and remember their sins no more'],
        ['58_9_20', 'Exod 24:8|q|This is the blood of the covenant, which God has commanded you to keep'],
        ['58_10_5', 'Ps 40:6|q|Sacrifice and offering You did not desire, but a body You prepared for Me'],
        ['58_10_6', 'Ps 40:6|q|With burnt offerings and sin offerings You were not pleased'],
        ['58_10_7', 'Ps 40:7-8|q|Here I am—it is written about Me in the scroll—I have come to do Your will'],
        ['58_10_12', 'Ps 110:1|a|Sat down at the right hand of God'],
        ['58_10_13', 'Ps 110:1|a|Waiting for His enemies to be made His footstool'],
        ['58_10_16', 'Jer 31:33|q|I will put My laws in their hearts and write them on their minds'],
        ['58_10_17', 'Jer 31:34|q|Their sins and lawless acts I will remember no more'],
        ['58_10_28', 'Deut 17:6|a|Put to death on the testimony of two or three witnesses'],
        ['58_10_30', 'Deut 32:35|q|It is Mine to avenge; I will repay', 'Deut 32:36|q|The Lord will judge His people'],
        ['58_10_37', 'Hab 2:3|q|He who is coming will come and will not delay', 'Isa 26:20|a|In just a little while'],
        ['58_10_38', 'Hab 2:4|q|My righteous one will live by faith'],
        ['58_11_4', 'Gen 4:4|a|Abel’s better sacrifice'],
        ['58_11_5', 'Gen 5:24|a|Enoch taken up without seeing death'],
        ['58_11_7', 'Gen 6:13-22|a|Noah building the ark in holy fear'],
        ['58_11_8', 'Gen 12:1-4|a|Abraham obeying the call to go out'],
        ['58_11_12', 'Gen 22:17|a|Descendants as numerous as the stars and sand'],
        ['58_11_18', 'Gen 21:12|q|It is through Isaac that your offspring will be reckoned'],
        ['58_11_21', 'Gen 47:31|a|Jacob worshiping as he leaned on the top of his staff'],
        ['58_11_31', 'Josh 2:1-21|a|Rahab welcoming the spies'],
        ['58_12_5', 'Prov 3:11|q|My son, do not make light of the Lord’s discipline'],
        ['58_12_6', 'Prov 3:12|q|The Lord disciplines the one He loves'],
        ['58_12_12', 'Isa 35:3|a|Strengthen your feeble arms and weak knees'],
        ['58_12_13', 'Prov 4:26|a|Make level paths for your feet'],
        ['58_12_15', 'Deut 29:18|a|See that no bitter root grows up to cause trouble'],
        ['58_12_18', 'Exod 19:12-19|a|Sinai: fire, darkness, gloom, storm', 'Deut 4:11|a|Mountain burning with fire'],
        ['58_12_20', 'Exod 19:12-13|q|If even an animal touches the mountain, it must be stoned'],
        ['58_12_21', 'Deut 9:19|q|Moses said, I am trembling with fear'],
        ['58_12_26', 'Hag 2:6|q|Once more I will shake not only the earth but also the heavens'],
        ['58_12_29', 'Deut 4:24|q|Our God is a consuming fire'],
        ['58_13_5', 'Deut 31:6|q|Never will I leave you; never will I forsake you', 'Josh 1:5|q|I will never leave or forsake you'],
        ['58_13_6', 'Ps 118:6|q|The Lord is my helper; I will not be afraid'],
        ['58_13_11', 'Lev 16:27|a|Bodies of Day of Atonement sacrifices burned outside the camp'],
        ['58_13_15', 'Hos 14:2|e|Fruit of lips that openly profess His name', 'Ps 50:14|e|Sacrifice of praise'],
        ['58_13_20', 'Zech 9:11|a|Blood of the eternal covenant', 'Isa 63:11|e|Great Shepherd brought up'],

        // --- 59. JAMES ---
        ['59_1_10', 'Isa 40:6-7|a|Pass away like a wild flower'],
        ['59_1_11', 'Isa 40:7-8|a|Scorching heat withers the grass'],
        ['59_2_8', 'Lev 19:18|q|Love your neighbor as yourself'],
        ['59_2_11', 'Exod 20:13-14|q|Do not commit adultery; do not murder'],
        ['59_2_21', 'Gen 22:9|a|Abraham offering Isaac on the altar'],
        ['59_2_23', 'Gen 15:6|q|Abraham believed God, and it was credited to him as righteousness', 'Isa 41:8|a|Called God’s friend'],
        ['59_2_25', 'Josh 2:1-15|a|Rahab sheltering the messengers'],
        ['59_4_5', 'Exod 20:5|e|God’s jealous longing', 'Gen 6:3-5|e|Spirit dwelling within'],
        ['59_4_6', 'Prov 3:34|q|God opposes the proud but shows favor to the humble'],
        ['59_5_4', 'Deut 24:14-15|a|Withheld wages crying out', 'Isa 5:9|e|Ears of the Lord Almighty'],
        ['59_5_11', 'Job 1:21-22|a|Perseverance of Job', 'Ps 103:8|a|The Lord is full of compassion and mercy'],
        ['59_5_17', '1Kgs 17:1|a|Elijah praying that it would not rain'],
        ['59_5_20', 'Prov 10:12|a|Cover over a multitude of sins'],

        // --- 60. 1 PETER ---
        ['60_1_16', 'Lev 11:44|q|Be holy, because I am holy', 'Lev 19:2|q|Call to holiness'],
        ['60_1_18', 'Isa 52:3|a|Redeemed not with perishable silver or gold'],
        ['60_1_19', 'Exod 12:5|a|Lamb without blemish or defect', 'Isa 53:7|a|Suffering Lamb'],
        ['60_1_24', 'Isa 40:6-7|q|All people are like grass, and all their glory like the flowers'],
        ['60_1_25', 'Isa 40:8|q|The word of the Lord endures forever'],
        ['60_2_3', 'Ps 34:8|q|You have tasted that the Lord is good'],
        ['60_2_6', 'Isa 28:16|q|I lay a stone in Zion, a chosen and precious cornerstone'],
        ['60_2_7', 'Ps 118:22|q|The stone the builders rejected has become the cornerstone'],
        ['60_2_8', 'Isa 8:14|q|A stone that causes people to stumble and a rock that makes them fall'],
        ['60_2_9', 'Exod 19:6|a|A royal priesthood, a holy nation', 'Isa 43:20-21|a|Chosen people declaring His praises'],
        ['60_2_10', 'Hos 2:23|a|Once you were not a people, now you are the people of God', 'Hos 1:10|a|Received mercy'],
        ['60_2_22', 'Isa 53:9|q|He committed no sin, and no deceit was found in His mouth'],
        ['60_2_24', 'Isa 53:4-5|a|By His wounds you have been healed', 'Isa 53:12|a|Bore our sins'],
        ['60_2_25', 'Isa 53:6|a|Like sheep going astray'],
        ['60_3_10', 'Ps 34:12-13|q|Whoever would love life must keep their tongue from evil'],
        ['60_3_11', 'Ps 34:14|q|Turn from evil and do good; seek peace and pursue it'],
        ['60_3_12', 'Ps 34:15-16|q|The eyes of the Lord are on the righteous'],
        ['60_3_14', 'Isa 8:12|q|Do not fear their threats; do not be frightened'],
        ['60_3_15', 'Isa 8:13|q|In your hearts revere Christ as Lord'],
        ['60_3_20', 'Gen 6:14-22|a|Noah’s ark and the flood'],
        ['60_3_22', 'Ps 110:1|a|At God’s right hand with angels in submission'],
        ['60_4_8', 'Prov 10:12|q|Love covers over a multitude of sins'],
        ['60_4_14', 'Isa 11:2|a|The Spirit of glory and of God rests on you'],
        ['60_4_18', 'Prov 11:31|q|If it is hard for the righteous to be saved, what will become of the ungodly?'],
        ['60_5_5', 'Prov 3:34|q|God opposes the proud but shows favor to the humble'],
        ['60_5_7', 'Ps 55:22|a|Cast all your anxiety on Him'],

        // --- 61. 2 PETER ---
        ['61_1_17', 'Ps 2:7|a|This is My Son', 'Isa 42:1|a|Whom I love; with Him I am well pleased'],
        ['61_2_5', 'Gen 6:8|a|Protected Noah', 'Gen 7:11|a|Flood on the ungodly world'],
        ['61_2_6', 'Gen 19:24-25|a|Sodom and Gomorrah burned to ashes'],
        ['61_2_15', 'Num 22:5-7|a|Way of Balaam son of Beor'],
        ['61_2_22', 'Prov 26:11|q|A dog returns to its vomit'],
        ['61_3_5', 'Gen 1:6-9|a|Earth formed out of water and by water'],
        ['61_3_8', 'Ps 90:4|a|With the Lord a day is like a thousand years'],
        ['61_3_12', 'Isa 34:4|a|Heavens dissolved by fire'],
        ['61_3_13', 'Isa 65:17|a|New heaven and a new earth', 'Isa 66:22|a|New creation where righteousness dwells'],

        // --- 62. 1 JOHN ---
        ['62_1_5', 'Ps 27:1|e|God is light', 'Isa 60:19|e|The Lord will be your everlasting light'],
        ['62_2_2', 'Lev 16:15-17|e|Atone/propitiation for sin'],
        ['62_2_27', 'Jer 31:34|e|You do not need anyone to teach you (New Covenant anointing)'],
        ['62_3_5', 'Isa 53:9|e|In Him is no sin'],
        ['62_3_12', 'Gen 4:8|a|Cain murdering his brother Abel'],
        ['62_4_12', 'Exod 33:20|e|No one has ever seen God'],
        ['62_5_3', 'Deut 10:12-13|e|Love for God is keeping His commands'],

        // --- 63. 2 JOHN ---
        ['63_1_5', 'Lev 19:18|e|Command to love one another'],
        ['63_1_8', 'Ruth 2:12|e|That you may receive a full reward (LXX echo)'],

        // --- 64. 3 JOHN ---
        ['64_1_11', 'Ps 34:14|e|Do not imitate what is evil but what is good', 'Ps 37:27|e|Turn from evil and do good'],

        // --- 65. JUDE ---
        ['65_1_5', 'Num 14:29-35|a|Destroyed those who did not believe after the Exodus'],
        ['65_1_6', 'Gen 6:1-4|a|Angels who did not keep their positions of authority'],
        ['65_1_7', 'Gen 19:4-25|a|Sodom and Gomorrah'],
        ['65_1_9', 'Zech 3:2|a|The Lord rebuke you!'],
        ['65_1_11', 'Gen 4:8|a|Way of Cain', 'Num 22:5|a|Balaam’s error', 'Num 16:1-35|a|Korah’s rebellion'],
        ['65_1_12', 'Ezek 34:2|a|Shepherds who feed only themselves', 'Prov 25:14|e|Clouds without rain'],
        ['65_1_13', 'Isa 57:20|a|Wild waves of the sea foaming up their shame'],
        ['65_1_23', 'Zech 3:2|a|Snatch others from the fire', 'Amos 4:11|a|Brand plucked from the burning'],

        // --- 66. REVELATION ---
        ['66_1_4', 'Exod 3:14|a|Him who is, and who was, and who is to come'],
        ['66_1_5', 'Ps 89:27|a|Firstborn and ruler of the kings of the earth', 'Ps 89:37|a|Faithful witness'],
        ['66_1_6', 'Exod 19:6|a|Made us to be a kingdom and priests'],
        ['66_1_7', 'Dan 7:13|a|Coming with the clouds', 'Zech 12:10|a|Those who pierced Him will mourn'],
        ['66_1_8', 'Isa 44:6|a|First and the Last', 'Exod 3:14|a|Who is, was, and is to come'],
        ['66_1_13', 'Dan 7:13|a|One like a Son of Man', 'Dan 10:5|a|Robe with a golden sash'],
        ['66_1_14', 'Dan 7:9|a|Hair white like wool', 'Dan 10:6|a|Eyes like blazing fire'],
        ['66_1_15', 'Ezek 1:24|a|Voice like rushing waters', 'Ezek 43:2|a|Sound of many waters'],
        ['66_1_16', 'Isa 49:2|a|Sharp sword coming from His mouth'],
        ['66_1_17', 'Isa 44:6|a|I am the First and the Last', 'Dan 10:9-10|a|Fell at His feet as though dead'],
        ['66_2_7', 'Gen 2:9|a|Tree of life in the paradise of God'],
        ['66_2_14', 'Num 25:1-2|a|Stumbling block of Balaam and Balak', 'Num 31:16|a|Balaam’s counsel'],
        ['66_2_17', 'Exod 16:14-15|a|Hidden manna', 'Isa 62:2|a|A new name'],
        ['66_2_20', '1Kgs 16:31|a|Jezebel', '2Kgs 9:22|a|Idolatry and sorceries of Jezebel'],
        ['66_2_23', 'Jer 17:10|a|I search hearts and minds', 'Ps 62:12|a|Repay each according to deeds'],
        ['66_2_27', 'Ps 2:9|q|He will rule them with an iron scepter and dash them to pieces like pottery'],
        ['66_3_7', 'Isa 22:22|a|Key of David: what He opens no one can shut'],
        ['66_3_9', 'Isa 45:14|a|Fall down at your feet', 'Isa 60:14|a|Acknowledge that I have loved you'],
        ['66_3_19', 'Prov 3:12|a|Those whom I love I rebuke and discipline'],
        ['66_4_2', 'Isa 6:1|a|Throne in heaven', 'Ezek 1:26|a|One seated on the throne'],
        ['66_4_3', 'Ezek 1:28|a|Rainbow encircling the throne'],
        ['66_4_6', 'Ezek 1:5|a|Four living creatures', 'Ezek 1:22|a|Sea of glass like crystal'],
        ['66_4_7', 'Ezek 1:10|a|Lion, ox, man, flying eagle'],
        ['66_4_8', 'Isa 6:2-3|a|Six wings; Holy, holy, holy is the Lord God Almighty'],
        ['66_5_1', 'Ezek 2:9-10|a|Scroll written on both sides'],
        ['66_5_5', 'Gen 49:9|a|Lion of the tribe of Judah', 'Isa 11:1|a|Root of David', 'Isa 11:10|a|Root of Jesse'],
        ['66_5_6', 'Isa 53:7|a|Lamb looking as if slain', 'Zech 4:10|a|Seven eyes of the Lord'],
        ['66_5_10', 'Exod 19:6|a|Kingdom and priests to serve our God'],
        ['66_5_11', 'Dan 7:10|a|Thousands upon thousands and ten thousand times ten thousand'],
        ['66_6_2', 'Zech 6:1-6|a|Four colored horses patrolling the earth'],
        ['66_6_12', 'Joel 2:31|a|Sun turned black and moon like blood', 'Isa 50:3|a|Heavens clothed in sackcloth'],
        ['66_6_13', 'Isa 34:4|a|Stars fell like figs from a fig tree'],
        ['66_6_14', 'Isa 34:4|a|Heavens receded like a scroll being rolled up'],
        ['66_6_15', 'Isa 2:19|a|Hid in caves and among the rocks'],
        ['66_6_16', 'Hos 10:8|a|Called to the mountains and rocks, Fall on us'],
        ['66_6_17', 'Joel 2:11|a|Great day of wrath — who can withstand it?', 'Mal 3:2|a|Who can endure the day of His coming?'],
        ['66_7_3', 'Ezek 9:4|a|Seal on the foreheads of God’s servants'],
        ['66_7_16', 'Isa 49:10|a|Never again will they hunger or thirst, nor will the sun beat down'],
        ['66_7_17', 'Isa 25:8|a|God will wipe away every tear from their eyes', 'Ps 23:2|a|Lead them to springs of living water'],
        ['66_8_7', 'Exod 9:24-25|a|Hail and fire', 'Joel 2:30|a|Blood and fire'],
        ['66_8_8', 'Jer 51:25|a|Burning mountain thrown into the sea', 'Exod 7:20|a|Water turned to blood'],
        ['66_9_3', 'Exod 10:12-15|a|Plague of locusts', 'Joel 2:4-10|a|Locust army'],
        ['66_10_9', 'Ezek 3:1-3|a|Eating the scroll sweet as honey'],
        ['66_11_1', 'Ezek 40:3|a|Measuring rod to measure the temple'],
        ['66_11_4', 'Zech 4:3|a|Two olive trees', 'Zech 4:14|a|Two lampstands before the Lord'],
        ['66_11_15', 'Dan 2:44|a|Eternal kingdom of God', 'Dan 7:14|a|He will reign forever and ever'],
        ['66_12_1', 'Gen 37:9|e|Sun, moon, and twelve stars'],
        ['66_12_5', 'Ps 2:9|a|Rule all the nations with an iron scepter', 'Isa 66:7|e|Birth of the male child'],
        ['66_12_9', 'Gen 3:1-15|a|That ancient serpent called the devil'],
        ['66_13_1', 'Dan 7:3|a|Beast coming out of the sea', 'Dan 7:7|a|Ten horns'],
        ['66_13_2', 'Dan 7:4-6|a|Leopard, bear, and lion'],
        ['66_13_5', 'Dan 7:8|a|Mouth uttering proud words', 'Dan 7:25|a|Time, times, and half a time (42 months)'],
        ['66_13_7', 'Dan 7:21|a|Wage war against God’s holy people and conquer them'],
        ['66_13_10', 'Jer 15:2|a|Destined for captivity / killed by the sword'],
        ['66_14_8', 'Isa 21:9|a|Fallen! Fallen is Babylon the Great', 'Jer 51:8|a|Sudden fall of Babylon'],
        ['66_14_10', 'Ps 75:8|a|Cup of His wrath poured full strength', 'Isa 51:17|a|Cup of fury'],
        ['66_14_14', 'Dan 7:13|a|One like a Son of Man seated on the cloud'],
        ['66_14_15', 'Joel 3:13|a|Take your sickle and reap, for the harvest is ripe'],
        ['66_14_20', 'Isa 63:3|a|Treading the winepress of wrath', 'Joel 3:13|a|Winepress is full'],
        ['66_15_3', 'Exod 15:1|a|Song of Moses', 'Deut 32:4|a|Just and true are Your ways', 'Ps 111:2|a|Great and marvelous are Your deeds'],
        ['66_15_4', 'Ps 86:9|a|All nations will come and worship before You', 'Jer 10:7|a|Who will not fear You?'],
        ['66_15_8', 'Exod 40:34-35|a|Temple filled with glory so no one could enter', 'Isa 6:4|a|Temple filled with smoke'],
        ['66_16_2', 'Exod 9:10|a|Plague of festering sores'],
        ['66_16_4', 'Exod 7:19-20|a|Rivers and springs turned to blood'],
        ['66_16_13', 'Exod 8:5-6|a|Plague of frogs'],
        ['66_17_1', 'Jer 51:13|a|Babylon sitting by many waters'],
        ['66_17_4', 'Jer 51:7|a|Golden cup in Babylon’s hand'],
        ['66_18_2', 'Isa 21:9|a|Fallen is Babylon', 'Isa 13:21|a|Haunt of wild creatures'],
        ['66_18_4', 'Jer 51:45|a|Come out of her, My people', 'Isa 48:20|a|Flee from Babylon'],
        ['66_18_7', 'Isa 47:7-8|a|I sit enthroned as queen; I am not a widow'],
        ['66_19_2', 'Deut 32:43|a|Avenged the blood of His servants', '2Kgs 9:7|a|Avenging the blood of the prophets'],
        ['66_19_13', 'Isa 63:1-3|a|Robe dipped in blood'],
        ['66_19_15', 'Ps 2:9|a|Rule with an iron scepter', 'Isa 11:4|a|Strike the nations with the rod of His mouth', 'Isa 63:3|a|Winepress of God’s fury'],
        ['66_19_16', 'Deut 10:17|a|Lord of lords', 'Dan 2:47|a|King of kings'],
        ['66_19_17', 'Ezek 39:17-20|a|Birds summoned to the great supper of God'],
        ['66_20_8', 'Ezek 38:2|a|Gog and Magog', 'Ezek 39:1|a|Gathered for battle'],
        ['66_20_11', 'Dan 7:9|a|Great white throne'],
        ['66_20_12', 'Dan 7:10|a|Books were opened', 'Ps 62:12|a|Judged according to what they had done'],
        ['66_21_1', 'Isa 65:17|a|A new heaven and a new earth', 'Isa 66:22|a|New heavens and new earth'],
        ['66_21_3', 'Ezek 37:27|a|God’s dwelling place is now among the people', 'Lev 26:11-12|a|They will be His people'],
        ['66_21_4', 'Isa 25:8|a|Wipe every tear from their eyes; no more death', 'Isa 65:19|a|No more weeping or crying'],
        ['66_21_6', 'Isa 55:1|a|Water of life without cost', 'Isa 44:6|a|Alpha and Omega, Beginning and End'],
        ['66_21_7', '2Sam 7:14|a|I will be their God and they will be My children'],
        ['66_21_10', 'Ezek 40:2|a|Carried to a great and high mountain to see the city'],
        ['66_21_12', 'Ezek 48:31-34|a|Twelve gates with the names of the twelve tribes'],
        ['66_21_23', 'Isa 60:19|a|No need of sun or moon, for the glory of God gives it light'],
        ['66_21_24', 'Isa 60:3|a|Nations will walk by its light and kings bring their splendor'],
        ['66_21_25', 'Isa 60:11|a|Its gates will never be shut'],
        ['66_22_1', 'Ezek 47:1|a|River of the water of life flowing from the throne', 'Zech 14:8|a|Living water flowing out'],
        ['66_22_2', 'Ezek 47:12|a|Tree of life bearing fruit every month; leaves for healing', 'Gen 2:9|a|Tree of life restored'],
        ['66_22_3', 'Zech 14:11|a|No longer will there be any curse', 'Gen 3:17|e|Reversal of the Eden curse'],
        ['66_22_5', 'Isa 60:19|a|No more night; the Lord God will give them light', 'Dan 7:18|a|Reign forever and ever'],
        ['66_22_12', 'Isa 40:10|a|My reward is with Me', 'Isa 62:11|a|His reward is with Him'],
        ['66_22_13', 'Isa 44:6|a|I am the Alpha and the Omega, the First and the Last'],
        ['66_22_16', 'Isa 11:1|a|Root and Offspring of David', 'Num 24:17|a|Bright Morning Star'],
        ['66_22_17', 'Isa 55:1|a|Let the one who is thirsty take the free gift of the water of life']
    ];

    const getEditor = () =>
        document.getElementById('flowEditor') ||
        (typeof editor !== 'undefined' && editor) ||
        document.getElementById('editor') ||
        document.querySelector('[contenteditable="true"]');

    function parseOtRefSpec(spec) {
        const parts = spec.split('|');
        const rawRef = (parts[0] || '').trim();
        const tierCode = (parts[1] || 'a').trim().toLowerCase();
        const note = (parts[2] || '').trim();

        const m = rawRef.match(/^([1-3]?[A-Za-z]+)\s+(\d+):(\d+)(?:-(\d+))?$/);
        if (!m) return null;

        const bookInfo = OT_BOOKS[m[1]];
        if (!bookInfo) return null;

        const otBookNum = bookInfo[0];
        const otBookName = bookInfo[1];
        const otChapter = parseInt(m[2], 10);
        const otStartVerse = parseInt(m[3], 10);
        const otEndVerse = m[4] ? parseInt(m[4], 10) : otStartVerse;
        const verseRange = otEndVerse > otStartVerse ? `${otStartVerse}–${otEndVerse}` : String(otStartVerse);
        const otRef = `${otBookName} ${otChapter}:${verseRange}`;

        const tier = tierCode === 'q' ? 'quote' : tierCode === 'e' ? 'echo' : 'allusion';
        const type = tier === 'quote' ? 'Direct OT Quotation' : tier === 'echo' ? 'OT Echo' : 'OT Allusion';

        return {
            otRef,
            type,
            tier,
            note,
            otBookNum,
            otBookName,
            otChapter,
            otStartVerse,
            otEndVerse,
            __expandedEntry: true
        };
    }

    function readLiveVersesFromEditor(bookNum, chapterNum, startVerse, endVerse) {
        const ed = getEditor();
        const chunks = [];
        const bNum = parseInt(bookNum, 10);
        const cNum = parseInt(chapterNum, 10);
        if (ed) {
            for (let v = startVerse; v <= endVerse; v++) {
                const blocks = ed.querySelectorAll(
                    `div[data-book-num="${bNum}"][data-chapter-num="${cNum}"][data-verse-num="${v}"]:not(.lex-chapter-banner):not(.lex-thought-spacer)`
                );
                if (!blocks.length) continue;
                const verseParts = [];
                blocks.forEach((b) => {
                    const clone = b.cloneNode(true);
                    clone.querySelectorAll('.ot-in-nt-inline-badge, [data-lexflow-suggestion-hidden="1"], i, svg, button').forEach((n) => n.remove());
                    const t = (clone.textContent || '').replace(/\s+/g, ' ').trim();
                    if (t) verseParts.push(t);
                });
                if (verseParts.length) {
                    chunks.push(endVerse > startVerse ? `[v.${v}] ${verseParts.join(' ')}` : verseParts.join(' '));
                }
            }
        }
        if (chunks.length > 0) return chunks.join(' ');

        // Book-level fallback: read instantaneously from full 66-book in-memory cache when target book is not currently in the DOM
        try {
            const corpusKey = (typeof currentCorpusType !== 'undefined' && currentCorpusType) ? currentCorpusType : 'emtv';
            const byBook = scriptureDataCache && scriptureDataCache.versesByBook && scriptureDataCache.versesByBook[corpusKey];
            const bookList = byBook ? byBook.get(bNum) : (scriptureDataCache && scriptureDataCache.fullVerses && scriptureDataCache.fullVerses[corpusKey]);
            if (Array.isArray(bookList)) {
                for (let i = 0; i < bookList.length; i++) {
                    const row = bookList[i];
                    if (row.bookNum === bNum && row.chapter === cNum && row.verse >= startVerse && row.verse <= endVerse) {
                        chunks.push(endVerse > startVerse ? `[v.${row.verse}] ${row.text}` : row.text);
                    }
                }
            }
        } catch (e) {}
        return chunks.join(' ');
    }

    function normalizeRefForDedup(refStr) {
        return String(refStr || '')
            .toLowerCase()
            .replace(/\bpsalms\b/g, 'psalm')
            .replace(/[–—]/g, '-')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function mergeFullNtDatabase() {
        if (typeof otInNtMasterDatabase === 'undefined') {
            window.otInNtMasterDatabase = {};
        }
        const db = typeof otInNtMasterDatabase !== 'undefined' ? otInNtMasterDatabase : window.otInNtMasterDatabase;

        // Inspect one existing starter entry so we match its exact field names if the native modal uses them
        let sampleEntry = null;
        const existingKeys = Object.keys(db);
        for (let i = 0; i < existingKeys.length; i++) {
            const arr = db[existingKeys[i]];
            if (Array.isArray(arr) && arr.length > 0 && arr[0] && !arr[0].__expandedEntry) {
                sampleEntry = arr[0];
                break;
            }
        }

        let addedCount = 0;
        FULL_NT_OT_DATA.forEach((row) => {
            const vKey = row[0];
            if (!Array.isArray(db[vKey])) db[vKey] = [];
            const existingArr = db[vKey];

            for (let i = 1; i < row.length; i++) {
                const parsed = parseOtRefSpec(row[i]);
                if (!parsed) continue;

                const normNew = normalizeRefForDedup(parsed.otRef);
                const alreadyExists = existingArr.some((item) => {
                    if (!item) return false;
                    const normOld = normalizeRefForDedup(item.otRef);
                    if (normOld === normNew) return true;
                    // Also skip duplicate same-chapter same-start-verse (e.g. Psalm 2:7 vs Psalms 2:7)
                    if (normOld.startsWith(normNew.split('-')[0]) || normNew.startsWith(normOld.split('-')[0])) {
                        return true;
                    }
                    return false;
                });
                if (alreadyExists) continue;

                // Build object compatible with native LexFlow schemas
                const entryObj = {
                    otRef: parsed.otRef,
                    type: parsed.type,
                    tier: parsed.tier,
                    otBookNum: parsed.otBookNum,
                    otBook: parsed.otBookName,
                    otBookName: parsed.otBookName,
                    otChapter: parsed.otChapter,
                    otChap: parsed.otChapter,
                    otVerse: parsed.otStartVerse,
                    otStartVerse: parsed.otStartVerse,
                    otEndVerse: parsed.otEndVerse,
                    note: parsed.note,
                    notes: parsed.note,
                    explanation: parsed.note,
                    summary: parsed.note,
                    commentary: parsed.note,
                    __expandedEntry: true
                };

                // Match any additional custom keys from starter entries with safe defaults
                if (sampleEntry) {
                    Object.keys(sampleEntry).forEach((k) => {
                        if (entryObj[k] === undefined) {
                            if (/booknum|otb/i.test(k) && typeof sampleEntry[k] === 'number') entryObj[k] = parsed.otBookNum;
                            else if (/chap/i.test(k) && typeof sampleEntry[k] === 'number') entryObj[k] = parsed.otChapter;
                            else if (/verse/i.test(k) && typeof sampleEntry[k] === 'number') entryObj[k] = parsed.otStartVerse;
                            else if (/note|desc|reason|context|theme|comment/i.test(k)) entryObj[k] = parsed.note;
                            else if (/ref/i.test(k)) entryObj[k] = parsed.otRef;
                            else if (typeof sampleEntry[k] === 'string') entryObj[k] = '';
                        }
                    });
                }

                existingArr.push(entryObj);
                addedCount++;
            }
        });

        window.__lexflowOtInNtExpandedCount = addedCount;
        console.log(`[LexFlow] Full 27-Book OT-in-NT expansion loaded: +${addedCount} links across ${Object.keys(db).length} NT verses.`);
    }

    // --- FAST SINGLE-PASS BADGE RENDERER (ZERO LAG WITH 600+ NT VERSES + EXTERNAL PILL SYNC) ---
    function ensureOtBadgeVisibilityStyles() {
        if (document.getElementById('lfOtInNtGuaranteeStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfOtInNtGuaranteeStyles';
        st.textContent = `
            body.hide-ot-in-nt-badges .ot-in-nt-inline-badge { display: none !important; }
            body:not(.hide-ot-in-nt-badges) .ot-in-nt-inline-badge {
                display: inline-flex !important;
                visibility: visible !important;
                opacity: 1 !important;
                align-items: center !important;
                gap: 4px !important;
                user-select: none !important;
                -webkit-user-select: none !important;
                pointer-events: auto !important;
            }
            .ot-in-nt-inline-badge::after {
                content: attr(data-badge-label) !important;
            }
        `;
        document.head.appendChild(st);
    }

    function isOtBadgesCurrentlyActive() {
        // Check header OT→NT / OT-in-NT pill text first if an external script (e.g. lexflow-fix.js) owns it
        const hdrPill = Array.from(document.querySelectorAll('header button, #toggleOtInNtBadgesBtn')).find(
            (b) => /OT\s*(?:→|-in-|-)\s*NT\s*:\s*(On|Off)/i.test((b.textContent || '').trim())
        );
        if (hdrPill) {
            const m = (hdrPill.textContent || '').match(/OT\s*(?:→|-in-|-)\s*NT\s*:\s*(On|Off)/i);
            if (m) return m[1].toLowerCase() === 'on';
        }
        if (document.body && document.body.classList.contains('hide-ot-in-nt-badges')) return false;
        if (typeof isOtInNtBadgesVisible !== 'undefined') return Boolean(isOtInNtBadgesVisible);
        return localStorage.getItem('lexflow_ot_in_nt_badges') !== 'false';
    }

    function showOtNtHintIfInOldTestament() {
        try {
            const topBlk = typeof window.findTopVisibleVerseBlock === 'function' ? window.findTopVisibleVerseBlock() : null;
            const bNum = topBlk && topBlk.dataset ? parseInt(topBlk.dataset.bookNum || '0', 10) : 0;
            if (bNum >= 1 && bNum <= 39) {
                let el = document.getElementById('lfQuickToast');
                if (!el) {
                    el = document.createElement('div');
                    el.id = 'lfQuickToast';
                    el.style.cssText = 'position:fixed;bottom:78px;left:50%;transform:translateX(-50%);z-index:950;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:700;background:#1e293b;color:#fff;box-shadow:0 8px 20px rgba(0,0,0,0.28);transition:opacity 0.18s;pointer-events:none;max-width:92vw;text-align:center;';
                    document.body.appendChild(el);
                }
                el.textContent = 'OT→NT Icons ON — Jump to any New Testament passage (e.g. Matthew, John, Romans, Hebrews) to view them.';
                el.style.opacity = '1';
                clearTimeout(el.__t);
                el.__t = setTimeout(() => { el.style.opacity = '0'; }, 3600);
            }
        } catch (e) {}
    }

    function installFastOtBadgeDecorator() {
        const fastDecorate = function (forceRebuild = false) {
            const ed = getEditor();
            if (!ed || !ed.children || ed.children.length === 0) return;
            try { if (typeof ensureOtInNtModalAndStylesExist === 'function') ensureOtInNtModalAndStylesExist(); } catch (e) {}
            ensureOtBadgeVisibilityStyles();

            const badgesOn = forceRebuild === true ? true : isOtBadgesCurrentlyActive();
            try { isOtInNtBadgesVisible = badgesOn; } catch (e) {}
            if (document.body) {
                document.body.classList.toggle('hide-ot-in-nt-badges', !badgesOn);
            }

            const db = typeof otInNtMasterDatabase !== 'undefined' ? otInNtMasterDatabase : window.otInNtMasterDatabase;
            if (!badgesOn || !db) {
                ed.querySelectorAll('.ot-in-nt-inline-badge').forEach((b) => b.remove());
                return;
            }

            // Skip redundant full rebuild if badges are already painted and not forced
            if (forceRebuild !== true && ed.querySelector('.ot-in-nt-inline-badge')) {
                return;
            }

            ed.querySelectorAll('.ot-in-nt-inline-badge').forEach((b) => b.remove());

            // Single linear scan over NT blocks in #flowEditor (~3ms total instead of 600x querySelectorAll)
            const lastBlockByKey = new Map();
            const children = ed.children;
            for (let i = 0; i < children.length; i++) {
                const ch = children[i];
                if (ch.tagName !== 'DIV') continue;
                const ds = ch.dataset;
                if (!ds || !ds.bookNum || !ds.chapterNum || !ds.verseNum) continue;
                if (parseInt(ds.bookNum, 10) < 40) continue;
                if (ch.classList.contains('lex-chapter-banner') || ch.classList.contains('lex-thought-spacer')) continue;
                const key = `${ds.bookNum}_${ds.chapterNum}_${ds.verseNum}`;
                if (db[key] && db[key].length > 0) {
                    lastBlockByKey.set(key, ch);
                }
            }

            lastBlockByKey.forEach((targetBlock, vKey) => {
                const quotes = db[vKey];
                if (!quotes || quotes.length === 0) return;

                const refSummary = quotes.map((q) => q.otRef).join(' • ');
                const primaryTier =
                    quotes[0].tier ||
                    (quotes[0].type && quotes[0].type.toLowerCase().includes('quote') ? 'quote' : 'allusion');

                let tierClass = 'tier-quote', iconClass = 'fa-scroll', tierLabel = 'OT Quote';
                if (primaryTier === 'allusion') {
                    tierClass = 'tier-allusion'; iconClass = 'fa-link'; tierLabel = 'OT Allusion';
                } else if (primaryTier === 'echo') {
                    tierClass = 'tier-echo'; iconClass = 'fa-water'; tierLabel = 'OT Echo';
                }

                const badge = document.createElement('span');
                badge.className = `ot-in-nt-inline-badge ${tierClass}`;
                badge.contentEditable = 'false';
                badge.dataset.otNtKey = vKey;
                badge.setAttribute('data-badge-label', `${tierLabel}: ${refSummary}`);
                badge.title = `${quotes[0].type}: ${refSummary} — Click to compare NT & OT side-by-side`;
                badge.innerHTML = `<i class="fa-solid ${iconClass} text-[10px]" aria-hidden="true"></i>`;
                badge.onmousedown = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                };
                badge.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openExpandedOtComparison(vKey);
                };
                targetBlock.appendChild(badge);
            });
        };

        try { decorateEditorWithOtInNtBadges = fastDecorate; } catch (e) {}
        window.decorateEditorWithOtInNtBadges = fastDecorate;

        // Watch body class specifically for `hide-ot-in-nt-badges` flipping Off -> On (O(1) boolean guard, zero lag!)
        if (!window.__lfOtNtSyncObserverInstalled && document.body && typeof MutationObserver !== 'undefined') {
            window.__lfOtNtSyncObserverInstalled = true;
            let wasHidden = document.body.classList.contains('hide-ot-in-nt-badges');
            new MutationObserver(() => {
                const nowHidden = document.body.classList.contains('hide-ot-in-nt-badges');
                if (nowHidden === wasHidden) return;
                wasHidden = nowHidden;
                try { isOtInNtBadgesVisible = !nowHidden; } catch (e) {}
                if (!nowHidden) {
                    fastDecorate(true);
                } else {
                    const ed = getEditor();
                    if (ed) ed.querySelectorAll('.ot-in-nt-inline-badge').forEach((b) => b.remove());
                }
            }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

            // Also hook clicks on ANY `OT→NT` / `OT-in-NT` toggle pill in the header (including lexflow-fix.js's pill!)
            document.addEventListener('click', (e) => {
                const btn = e.target && e.target.closest && e.target.closest('button');
                if (!btn) return;
                const txt = (btn.textContent || '').trim();
                if (btn.id === 'toggleOtInNtBadgesBtn' || /OT\s*(?:→|-in-|-)\s*NT/i.test(txt)) {
                    setTimeout(() => {
                        const onNow = isOtBadgesCurrentlyActive();
                        try { isOtInNtBadgesVisible = onNow; } catch (err) {}
                        if (document.body) document.body.classList.toggle('hide-ot-in-nt-badges', !onNow);
                        fastDecorate(onNow ? true : false);
                        if (onNow) showOtNtHintIfInOldTestament();
                    }, 35);
                }
            }, { passive: true });
        }
    }

    // --- SMART COMPARISON MODAL (USES NATIVE MODAL FOR ORIGINAL RICH ENTRIES, LIVE 66-BOOK MODAL FOR EXPANDED) ---
    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function ensureExpandedModalStyles() {
        if (document.getElementById('lfOtExpModalStyles')) return;
        const st = document.createElement('style');
        st.id = 'lfOtExpModalStyles';
        st.textContent = `
            #lfOtExpOverlay {
                position: fixed; inset: 0; z-index: 99995;
                background: rgba(15, 23, 42, 0.54); backdrop-filter: blur(4px);
                display: none; align-items: center; justify-content: center; padding: 18px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #lfOtExpOverlay.open { display: flex; }
            #lfOtExpCard {
                width: min(860px, 95vw); max-height: 88vh; overflow: hidden;
                background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;
                box-shadow: 0 24px 64px rgba(15, 23, 42, 0.35);
                display: flex; flex-direction: column;
            }
            .lf-ot-head {
                display: flex; align-items: center; justify-content: space-between;
                padding: 14px 20px; background: #f8fafc; border-bottom: 1px solid #e2e8f0;
            }
            .lf-ot-body { padding: 18px 20px 24px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; }
            .lf-ot-ntbox {
                background: #eef2ff; border: 1.5px solid #c7d2fe; border-radius: 11px; padding: 13px 16px;
            }
            .lf-ot-item {
                background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 11px; padding: 13px 16px;
            }
            .lf-ot-pill {
                display: inline-block; font-size: 10.5px; font-weight: 800; text-transform: uppercase;
                letter-spacing: 0.04em; padding: 2px 8px; border-radius: 999px;
            }
            .lf-ot-pill.quote { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
            .lf-ot-pill.allusion { background: #e0f2fe; color: #075985; border: 1px solid #7dd3fc; }
            .lf-ot-pill.echo { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; }
            .lf-ot-scripture { font-family: Georgia, "Times New Roman", serif; font-size: 15.5px; line-height: 1.6; color: #0f172a; margin-top: 7px; }
            .lf-ot-note { font-size: 12.5px; color: #475569; margin-top: 6px; font-style: italic; }
            .lf-ot-jump {
                border: 1px solid #c7d2fe; background: #ffffff; color: #3730a3;
                font-size: 11.5px; font-weight: 600; border-radius: 7px; padding: 4px 10px; cursor: pointer;
            }
            .lf-ot-jump:hover { background: #eef2ff; }
        `;
        document.head.appendChild(st);
    }

    function jumpToOtPassage(bookNum, chapterNum, verseNum) {
        const overlay = document.getElementById('lfOtExpOverlay');
        if (overlay) overlay.classList.remove('open');
        if (typeof window.lfAllowExplicitNavigation === 'function') {
            window.lfAllowExplicitNavigation(4500);
        }
        if (typeof window.scrollToPassageInDocument === 'function') {
            window.scrollToPassageInDocument({
                bookNum: parseInt(bookNum, 10),
                chapter: parseInt(chapterNum, 10),
                startVerse: parseInt(verseNum || 1, 10),
                endVerse: parseInt(verseNum || 1, 10)
            }, true);
        }
    }

    const nativeOpenOtModal = typeof openOtInNtModalForVerseKey === 'function' ? openOtInNtModalForVerseKey : null;

    function openExpandedOtComparison(vKey) {
        const db = typeof otInNtMasterDatabase !== 'undefined' ? otInNtMasterDatabase : window.otInNtMasterDatabase;
        const quotes = db && db[vKey];
        if (!quotes || !quotes.length) return;

        // If all entries on this verse are original starter entries (with hardcoded Greek/Hebrew), use native modal
        const allNative = quotes.every((q) => q && !q.__expandedEntry);
        if (allNative && nativeOpenOtModal) {
            try {
                nativeOpenOtModal(vKey);
                return;
            } catch (e) {}
        }

        // Hydrate live OT & NT English text from the user's loaded 66-book Bible
        ensureExpandedModalStyles();
        let overlay = document.getElementById('lfOtExpOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'lfOtExpOverlay';
            overlay.className = 'modal';
            overlay.setAttribute('role', 'dialog');
            overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.remove('open'); });
            document.body.appendChild(overlay);
        }

        const [ntB, ntC, ntV] = vKey.split('_').map((x) => parseInt(x, 10));
        const ntRef = `${NT_BOOK_NAMES[ntB] || 'NT'} ${ntC}:${ntV}`;
        const ntText = readLiveVersesFromEditor(ntB, ntC, ntV, ntV);

        const otCardsHtml = quotes
            .map((q, idx) => {
                const tier = q.tier || 'allusion';
                const tierLabel = tier === 'quote' ? 'OT Quote' : tier === 'echo' ? 'OT Echo' : 'OT Allusion';
                const otText =
                    (q.otBookNum && q.otChapter && q.otStartVerse
                        ? readLiveVersesFromEditor(q.otBookNum, q.otChapter, q.otStartVerse, q.otEndVerse || q.otStartVerse)
                        : '') ||
                    q.otText ||
                    q.otEnglish ||
                    '';
                const noteText = q.note || q.notes || q.explanation || q.summary || '';
                const jumpBtn =
                    q.otBookNum && q.otChapter && q.otStartVerse
                        ? `<button type="button" class="lf-ot-jump" data-ot-jump="${idx}">Jump to ${escapeHtml(q.otRef)} →</button>`
                        : '';
                return `
                    <div class="lf-ot-item">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                            <div style="display:flex;align-items:center;gap:8px;">
                                <span class="lf-ot-pill ${tier}">${tierLabel}</span>
                                <strong style="font-size:15px;color:#1e1b4b;">${escapeHtml(q.otRef)}</strong>
                            </div>
                            ${jumpBtn}
                        </div>
                        <div class="lf-ot-scripture">${escapeHtml(otText || '(Load full 66-book Bible to view OT text inline)')}</div>
                        ${noteText ? `<div class="lf-ot-note">${escapeHtml(noteText)}</div>` : ''}
                    </div>
                `;
            })
            .join('');

        const hasNativeOption = quotes.some((q) => q && !q.__expandedEntry) && nativeOpenOtModal;

        overlay.innerHTML = `
            <div id="lfOtExpCard">
                <div class="lf-ot-head">
                    <div>
                        <strong style="font-size:16px;color:#1e1b4b;">OT-in-NT Comparison · ${escapeHtml(ntRef)}</strong>
                        <div style="font-size:11.5px;color:#64748b;">${quotes.length} Old Testament connection${quotes.length === 1 ? '' : 's'} linked to this verse</div>
                    </div>
                    <div style="display:flex;gap:8px;">
                        ${hasNativeOption ? '<button type="button" class="lf-ot-jump" id="lfOtNativeModalBtn">Hebrew / Greek View</button>' : ''}
                        <button type="button" class="lf-ot-jump" id="lfOtCloseBtn" style="color:#334155;border-color:#cbd5e1;">✕ Close</button>
                    </div>
                </div>
                <div class="lf-ot-body">
                    <div class="lf-ot-ntbox">
                        <div style="font-size:11px;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;color:#3730a3;">New Testament · ${escapeHtml(ntRef)}</div>
                        <div class="lf-ot-scripture">${escapeHtml(ntText)}</div>
                    </div>
                    ${otCardsHtml}
                </div>
            </div>
        `;

        overlay.querySelector('#lfOtCloseBtn').onclick = () => overlay.classList.remove('open');
        const nativeBtn = overlay.querySelector('#lfOtNativeModalBtn');
        if (nativeBtn && nativeOpenOtModal) {
            nativeBtn.onclick = () => {
                overlay.classList.remove('open');
                nativeOpenOtModal(vKey);
            };
        }
        overlay.querySelectorAll('[data-ot-jump]').forEach((btn) => {
            btn.onclick = () => {
                const q = quotes[parseInt(btn.getAttribute('data-ot-jump'), 10)];
                if (q && q.otBookNum) jumpToOtPassage(q.otBookNum, q.otChapter, q.otStartVerse || 1);
            };
        });

        overlay.classList.add('open');
    }

    function initFullNtOtExpansion() {
        mergeFullNtDatabase();
        installFastOtBadgeDecorator();
        if (typeof decorateEditorWithOtInNtBadges === 'function') {
            decorateEditorWithOtInNtBadges();
            setTimeout(decorateEditorWithOtInNtBadges, 250);
            setTimeout(decorateEditorWithOtInNtBadges, 1000);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initFullNtOtExpansion);
    } else {
        initFullNtOtExpansion();
    }
})();

	/* === LEXFLOW FIX: 60FPS SMOOTH BORDER COLOR PICKER (DEFERRED TRIPLE-STORAGE COMMIT) === */
(function () {
    const PREVIEW_STYLE_ID = 'lfSmoothBorderColorPreviewStyle';
    const IDLE_COMMIT_MS = 380;

    let isCommitting = false;
    let activeInput = null;
    let pendingHex = null;
    let lastCommittedHex = null;
    let previewRaf = 0;
    let idleTimer = 0;
    let cachedTargets = null;

    function hexToRgb(hex) {
        const clean = String(hex || '').replace('#', '').trim();
        if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
        return {
            r: parseInt(clean.slice(0, 2), 16),
            g: parseInt(clean.slice(2, 4), 16),
            b: parseInt(clean.slice(4, 6), 16)
        };
    }

    function ensurePreviewStyleEl() {
        let st = document.getElementById(PREVIEW_STYLE_ID);
        if (!st) {
            st = document.createElement('style');
            st.id = PREVIEW_STYLE_ID;
            document.head.appendChild(st);
        }
        return st;
    }

    function findModalContainer(el) {
        let cur = el;
        let dialogCandidate = null;
        while (cur && cur !== document.body && cur !== document.documentElement) {
            const cs = window.getComputedStyle(cur);
            if (cur.getAttribute('role') === 'dialog' || cur.classList.contains('modal')) {
                dialogCandidate = cur;
            }
            if (cs.position === 'fixed') {
                // If this fixed node is a full-screen backdrop, prefer the centered dialog card inside it
                const r = cur.getBoundingClientRect();
                if (r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9) {
                    let child = el;
                    while (child && child.parentElement !== cur) child = child.parentElement;
                    return child || dialogCandidate || cur;
                }
                return cur;
            }
            cur = cur.parentElement;
        }
        return dialogCandidate;
    }

    function isBorderColorPicker(inputEl) {
        if (!inputEl || inputEl.tagName !== 'INPUT' || inputEl.type !== 'color') return false;
        const modal = findModalContainer(inputEl);
        const contextText = [
            inputEl.id || '',
            inputEl.name || '',
            inputEl.getAttribute('aria-label') || '',
            inputEl.title || '',
            inputEl.parentElement ? inputEl.parentElement.textContent || '' : '',
            modal ? (modal.textContent || '').slice(0, 600) : ''
        ].join(' ');
        return /border\s*color|workspace\s*settings|custom\s*border/i.test(contextText);
    }

    function collectPreviewTargets(inputEl) {
        const modal = findModalContainer(inputEl);
        const targets = {
            modal,
            cards: [],
            hexEl: null,
            hexTextNode: null,
            swatchEl: null,
            triggerEl: null
        };
        if (!modal) return targets;

        modal.setAttribute('data-lf-color-modal', '1');

        // 1. Find the trigger button/label wrapping or adjacent to the color input
        const trigger = inputEl.closest('label, button') || inputEl.parentElement;
        if (trigger && trigger !== modal) {
            targets.triggerEl = trigger;
            trigger.setAttribute('data-lf-color-trigger', '1');

            // Look for a separate custom swatch square inside the trigger
            const subEls = trigger.querySelectorAll('span, div');
            for (let i = 0; i < subEls.length; i++) {
                const s = subEls[i];
                if (s === inputEl || s.contains(inputEl)) continue;
                const r = s.getBoundingClientRect();
                const cs = window.getComputedStyle(s);
                const hasBg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
                if (hasBg && r.width >= 10 && r.width <= 38 && r.height >= 10 && r.height <= 38) {
                    targets.swatchEl = s;
                    s.setAttribute('data-lf-color-swatch', '1');
                    break;
                }
            }
        }

        // 2. Find the #xxxxxx hex badge & bordered section cards inside the settings modal
        const allEls = modal.querySelectorAll('div, section, span, code, button');
        for (let i = 0; i < allEls.length; i++) {
            const el = allEls[i];
            if (el === inputEl || el === targets.triggerEl || el === targets.swatchEl) continue;

            // Leaf hex readout pill (e.g., #4381e5)
            if (!targets.hexEl && el.children.length === 0) {
                const txt = (el.textContent || '').trim();
                if (/^#[0-9a-f]{6}$/i.test(txt)) {
                    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                    let tn;
                    while ((tn = tw.nextNode())) {
                        if (/#[0-9a-f]{6}/i.test(tn.nodeValue || '')) {
                            targets.hexEl = el;
                            targets.hexTextNode = tn;
                            el.setAttribute('data-lf-color-hex', '1');
                            break;
                        }
                    }
                    continue;
                }
            }

            // Inner rounded section cards with a visible border
            if (el.tagName === 'DIV' || el.tagName === 'SECTION') {
                const cs = window.getComputedStyle(el);
                const bw = parseFloat(cs.borderTopWidth) || 0;
                const r = el.getBoundingClientRect();
                if (bw >= 1 && r.width >= 240 && r.height >= 55 && cs.borderTopStyle !== 'none') {
                    el.setAttribute('data-lf-color-card', '1');
                    targets.cards.push(el);
                }
            }
        }

        return targets;
    }

    function clearPreviewStyles() {
        const st = document.getElementById(PREVIEW_STYLE_ID);
        if (st) st.textContent = '';

        if (cachedTargets) {
            if (cachedTargets.modal) cachedTargets.modal.removeAttribute('data-lf-color-modal');
            if (cachedTargets.hexEl) cachedTargets.hexEl.removeAttribute('data-lf-color-hex');
            if (cachedTargets.swatchEl) cachedTargets.swatchEl.removeAttribute('data-lf-color-swatch');
            if (cachedTargets.triggerEl) cachedTargets.triggerEl.removeAttribute('data-lf-color-trigger');
            cachedTargets.cards.forEach((c) => c.removeAttribute('data-lf-color-card'));
            cachedTargets = null;
        }
    }

    function paintSmoothPreview(hex) {
        const rgb = hexToRgb(hex);
        if (!rgb || !activeInput) return;

        if (!cachedTargets || !cachedTargets.modal || !cachedTargets.modal.isConnected) {
            cachedTargets = collectPreviewTargets(activeInput);
        }

        // Update #hex readout text node IN PLACE (zero childList MutationObserver triggers)
        if (cachedTargets.hexTextNode && cachedTargets.hexTextNode.isConnected) {
            cachedTargets.hexTextNode.nodeValue = cachedTargets.hexTextNode.nodeValue.replace(
                /#[0-9a-f]{6}/i,
                hex.toLowerCase()
            );
        }

        // Lightweight <style> in <head> paints modal, cards, swatch, and header borders in <0.5ms
        const { r, g, b } = rgb;
        const st = ensurePreviewStyleEl();
        st.textContent = `
            [data-lf-color-modal="1"] {
                border-color: rgba(${r}, ${g}, ${b}, 0.72) !important;
                box-shadow: 0 24px 64px rgba(15, 23, 42, 0.28), 0 0 0 1.5px rgba(${r}, ${g}, ${b}, 0.32) !important;
            }
            [data-lf-color-card="1"] {
                border-color: rgba(${r}, ${g}, ${b}, 0.48) !important;
            }
            [data-lf-color-hex="1"] {
                color: ${hex} !important;
                border-color: rgba(${r}, ${g}, ${b}, 0.35) !important;
                background-color: rgba(${r}, ${g}, ${b}, 0.11) !important;
            }
            [data-lf-color-swatch="1"] {
                background-color: ${hex} !important;
            }
            [data-lf-color-trigger="1"] {
                color: ${hex} !important;
                border-color: rgba(${r}, ${g}, ${b}, 0.45) !important;
            }
            header, .tf-header-row {
                border-color: rgba(${r}, ${g}, ${b}, 0.55) !important;
            }
        `;
    }

    function commitColorToNative(inputEl) {
        clearTimeout(idleTimer);
        idleTimer = 0;
        if (previewRaf) {
            cancelAnimationFrame(previewRaf);
            previewRaf = 0;
        }

        clearPreviewStyles();

        if (!inputEl || !inputEl.isConnected) return;
        const finalHex = inputEl.value;
        if (!finalHex || finalHex === lastCommittedHex) return;

        lastCommittedHex = finalHex;
        isCommitting = true;
        try {
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        } finally {
            isCommitting = false;
        }
    }

    // Intercept rapid color-picker drag events before LexFlow's triple-storage save fires
    window.addEventListener(
        'input',
        (e) => {
            if (isCommitting) return;
            const target = e.target;
            if (!isBorderColorPicker(target)) return;

            e.stopImmediatePropagation();

            activeInput = target;
            pendingHex = target.value;

            if (!previewRaf) {
                previewRaf = requestAnimationFrame(() => {
                    previewRaf = 0;
                    if (pendingHex) paintSmoothPreview(pendingHex);
                });
            }

            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => {
                commitColorToNative(target);
            }, IDLE_COMMIT_MS);
        },
        true
    );

    // Commit immediately when user finishes picking (Done / release)
    window.addEventListener(
        'change',
        (e) => {
            if (isCommitting) return;
            const target = e.target;
            if (!isBorderColorPicker(target)) return;
            commitColorToNative(target);
        },
        true
    );

    // Clear preview cleanly if user clicks a preset swatch (Blue, Red, Classic Glass, etc.) or closes modal
    document.addEventListener(
        'click',
        (e) => {
            if (!cachedTargets || !cachedTargets.modal) return;
            const btn = e.target && e.target.closest && e.target.closest('button');
            if (btn && btn !== cachedTargets.triggerEl && cachedTargets.modal.contains(btn)) {
                clearTimeout(idleTimer);
                clearPreviewStyles();
                lastCommittedHex = null;
            }
        },
        true
    );
})();


