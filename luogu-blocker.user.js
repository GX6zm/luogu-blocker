// ==UserScript==
// @name         洛谷屏蔽讨论与题解（保留犇犇）
// @namespace    https://github.com/GX6zm/luogu-blocker
// @version      3.7
// @description  屏蔽洛谷主页"最近讨论"、题目页"相关讨论"，阻止访问题解页面（保留犇犇；不再隐藏题目标签）
// @author       GX6zm
// @match        https://www.luogu.com.cn/*
// @run-at       document-start
// @homepageURL  https://github.com/GX6zm/luogu-blocker
// @supportURL   https://github.com/GX6zm/luogu-blocker/issues
// @updateURL    https://raw.githubusercontent.com/GX6zm/luogu-blocker/main/luogu-blocker.user.js
// @downloadURL  https://raw.githubusercontent.com/GX6zm/luogu-blocker/main/luogu-blocker.user.js
// @license      MIT
// ==/UserScript==

(function() {
    'use strict';

    function getPathname(href) {
        if (!href) return '';
        try {
            return new URL(href, window.location.origin).pathname;
        } catch (_) {
            return '';
        }
    }

    function isSolutionPath(pathname) {
        return /^\/problem\/solution(\/|$)/.test(pathname) ||
            /^\/problem\/[^/]+\/solution(\/|$)/.test(pathname);
    }

    function isDiscussPath(href) {
        const p = getPathname(href);
        return /^\/discuss(\/|$)/.test(p);
    }

    // 讨论链接白名单：这些链接不隐藏、不拦截
    // /discuss/142324 与 /discuss/show/142324 是钩子等级说明帖
    function isWhitelistedDiscuss(href) {
        if (!href) return false;
        return /^\/discuss\/(show\/)?142324(\/|$)/.test(getPathname(href));
    }

    // 犇犇（信息流）判断：
    //   1) 站点路径是 /benben 或 /feed 开头的页面；
    //   2) 链接位于犇犇容器内部（#feed、.feed-li、.lg-index-benben、*benben* 等）；
    //   3) 兜底：链接所在卡片的文案符合"发表了新帖子 …… 快去看看吧！"这种新帖公告格式。
    // 命中任意一条就保留该讨论链接（不隐藏、可点击）。
    function isBenbenPath() {
        return /^\/(benben|feed)(\/|$)/.test(window.location.pathname);
    }

    function hasBenbenSignature(el) {
        var id = el.id || '';
        var cls = (typeof el.className === 'string' ? el.className : '') || '';
        var sig = id + ' ' + cls;
        return /benben|(^|[\s_-])feed([\s_-]|$)/i.test(sig);
    }

    var ANNOUNCE_RE = /发表了新帖子|发布了新帖子|发了一个新帖子/;
    var COME_RE = /快去看看吧|去看看|快来看看/;

    function isInBenben(el) {
        if (isBenbenPath()) return true;

        var cur = el;
        for (var i = 0; i < 12 && cur && cur !== document.body; i++) {
            if (hasBenbenSignature(cur)) return true;
            cur = cur.parentElement;
        }

        // 兜底：整块卡片的文字就是新帖公告，例如
        // "发表了新帖子 我该怎么办？ ，快去看看吧！"
        cur = el;
        for (var j = 0; j < 8 && cur && cur !== document.body; j++) {
            var txt = cur.textContent || '';
            if (txt.length > 2000) break;
            if (ANNOUNCE_RE.test(txt) && COME_RE.test(txt)) return true;
            cur = cur.parentElement;
        }
        return false;
    }

    function shouldKeepDiscussLink(el) {
        return isWhitelistedDiscuss(el.getAttribute('href')) || isInBenben(el);
    }

    // ========== 1. 屏蔽题解页面 ==========
    function blockSolutionPage(throwOnBlock) {
        const path = window.location.pathname;
        if (isSolutionPath(path)) {
            try { window.stop(); } catch (_) {}
            document.documentElement.innerHTML = `
                <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width,initial-scale=1">
                    <title>题解已屏蔽</title>
                    <style>
                        :root {
                            color-scheme: dark light;
                            --ag-bg: #0c0c0e;
                            --ag-glow: rgba(96, 165, 250, 0.08);
                            --ag-card: rgba(20, 20, 23, 0.92);
                            --ag-border: rgba(255, 255, 255, 0.08);
                            --ag-highlight: rgba(255, 255, 255, 0.07);
                            --ag-text: #f4f4f5;
                            --ag-sub: #a1a1aa;
                            --ag-muted: #71717a;
                            --ag-chip-bg: rgba(255, 255, 255, 0.04);
                            --ag-icon-bg: rgba(248, 113, 113, 0.12);
                            --ag-icon-border: rgba(248, 113, 113, 0.24);
                            --ag-icon-fg: #f87171;
                            --ag-primary-bg: #f4f4f5;
                            --ag-primary-fg: #09090b;
                            --ag-primary-hover: #ffffff;
                            --ag-ghost-bg: rgba(255, 255, 255, 0.05);
                            --ag-ghost-hover: rgba(255, 255, 255, 0.10);
                            --ag-shadow: 0 28px 72px -16px rgba(0, 0, 0, 0.72), 0 0 0 1px var(--ag-border), inset 0 1px 0 var(--ag-highlight);
                        }
                        @media (prefers-color-scheme: light) {
                            :root {
                                --ag-bg: #f6f6f7;
                                --ag-glow: rgba(59, 130, 246, 0.07);
                                --ag-card: rgba(255, 255, 255, 0.96);
                                --ag-border: rgba(15, 23, 42, 0.08);
                                --ag-highlight: rgba(255, 255, 255, 0.9);
                                --ag-text: #18181b;
                                --ag-sub: #52525b;
                                --ag-muted: #71717a;
                                --ag-chip-bg: rgba(15, 23, 42, 0.04);
                                --ag-icon-bg: rgba(239, 68, 68, 0.09);
                                --ag-icon-border: rgba(239, 68, 68, 0.2);
                                --ag-icon-fg: #dc2626;
                                --ag-primary-bg: #18181b;
                                --ag-primary-fg: #fafafa;
                                --ag-primary-hover: #27272a;
                                --ag-ghost-bg: rgba(15, 23, 42, 0.045);
                                --ag-ghost-hover: rgba(15, 23, 42, 0.085);
                                --ag-shadow: 0 24px 60px -16px rgba(15, 23, 42, 0.14), 0 0 0 1px var(--ag-border), inset 0 1px 0 var(--ag-highlight);
                            }
                        }
                        * { box-sizing: border-box; }
                        body {
                            margin: 0;
                            min-height: 100vh;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            padding: 24px;
                            background: radial-gradient(640px circle at 50% 0%, var(--ag-glow), transparent 68%), var(--ag-bg);
                            color: var(--ag-text);
                            font: 14px/1.6 Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
                            -webkit-font-smoothing: antialiased;
                        }
                        .ag-card {
                            width: min(420px, 100%);
                            padding: 32px 28px 26px;
                            border-radius: 18px;
                            background: var(--ag-card);
                            backdrop-filter: blur(20px) saturate(160%);
                            box-shadow: var(--ag-shadow);
                            text-align: center;
                        }
                        .ag-icon {
                            width: 48px;
                            height: 48px;
                            margin: 0 auto 18px;
                            border-radius: 14px;
                            display: grid;
                            place-items: center;
                            background: var(--ag-icon-bg);
                            border: 1px solid var(--ag-icon-border);
                            color: var(--ag-icon-fg);
                        }
                        h1 {
                            margin: 0 0 8px;
                            font-size: 19px;
                            font-weight: 600;
                            letter-spacing: -0.02em;
                        }
                        p {
                            margin: 0 0 16px;
                            color: var(--ag-sub);
                            font-size: 13.5px;
                            line-height: 1.65;
                        }
                        .ag-path {
                            display: inline-block;
                            max-width: 100%;
                            margin-bottom: 22px;
                            padding: 5px 10px;
                            border-radius: 8px;
                            border: 1px solid var(--ag-border);
                            background: var(--ag-chip-bg);
                            color: var(--ag-muted);
                            font: 12px/1.4 "JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace;
                            overflow: hidden;
                            text-overflow: ellipsis;
                            white-space: nowrap;
                        }
                        .ag-actions {
                            display: flex;
                            gap: 8px;
                            justify-content: center;
                        }
                        .ag-btn {
                            display: inline-flex;
                            align-items: center;
                            justify-content: center;
                            min-height: 36px;
                            padding: 0 16px;
                            border-radius: 10px;
                            font: 500 13px/1 inherit;
                            text-decoration: none;
                            cursor: pointer;
                            border: 1px solid transparent;
                            transition: background 150ms cubic-bezier(0.22, 1, 0.36, 1), transform 120ms ease, border-color 150ms ease;
                        }
                        .ag-btn:active { transform: scale(0.98); }
                        .ag-btn-primary {
                            background: var(--ag-primary-bg);
                            color: var(--ag-primary-fg);
                        }
                        .ag-btn-primary:hover { background: var(--ag-primary-hover); }
                        .ag-btn-ghost {
                            background: var(--ag-ghost-bg);
                            color: var(--ag-text);
                            border-color: var(--ag-border);
                        }
                        .ag-btn-ghost:hover { background: var(--ag-ghost-hover); }
                        .ag-foot {
                            margin-top: 20px;
                            color: var(--ag-muted);
                            font-size: 11px;
                            letter-spacing: 0.02em;
                        }
                    </style>
                </head>
                <body>
                    <main class="ag-card">
                        <div class="ag-icon" aria-hidden="true">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                                <path d="m9 9 6 6M15 9l-6 6"/>
                            </svg>
                        </div>
                        <h1>题解页面已屏蔽</h1>
                        <p>保持专注，请先独立思考并尝试推演后再查看题解。</p>
                        <div class="ag-path" id="ag-blocked-path"></div>
                        <div class="ag-actions">
                            <button type="button" class="ag-btn ag-btn-primary" id="ag-back">返回上一页</button>
                            <a class="ag-btn ag-btn-ghost" href="/">返回主页</a>
                        </div>
                        <div class="ag-foot">luogu-blocker · 专注模式</div>
                    </main>
                </body>
            `;
            const pathEl = document.getElementById('ag-blocked-path');
            if (pathEl) pathEl.textContent = path;
            const backBtn = document.getElementById('ag-back');
            if (backBtn) {
                backBtn.addEventListener('click', () => {
                    if (window.history.length > 1) window.history.back();
                    else window.location.href = '/';
                });
            }
            pageBlocked = true;
            if (throwOnBlock) throw new Error('Solution page blocked');
            return true;
        }
        return false;
    }
    let pageBlocked = false;
    blockSolutionPage(true);

    // ========== 2. 隐藏主页"最近讨论" ==========
    function createVisibleTextWalker(root) {
        return document.createTreeWalker(
            root,
            NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
            {
                acceptNode: function(node) {
                    if (node.nodeType === 1) {
                        const tag = node.tagName;
                        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG') {
                            return NodeFilter.FILTER_REJECT;
                        }
                        if (node.style && node.style.display === 'none') return NodeFilter.FILTER_REJECT;
                        if (node.dataset && (node.dataset.lgBlocked === '1' || node.dataset.lgRdHidden === '1')) {
                            return NodeFilter.FILTER_REJECT;
                        }
                        return NodeFilter.FILTER_SKIP;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );
    }

    function hideRecentDiscussBlock() {
        if (window.location.pathname !== '/' || !document.body) return;

        const walker = createVisibleTextWalker(document.body);
        const titles = [];
        let node;
        while ((node = walker.nextNode())) {
            if (node.textContent.trim() === '最近讨论') titles.push(node.parentElement);
        }

        for (const title of titles) {
            if (!title || title.dataset.lgBlocked === '1' || (title.closest && title.closest('[data-lg-blocked="1"]'))) continue;
            let cur = title.parentElement;
            let target = null;

            while (cur && cur !== document.body) {
                if (cur.querySelector && cur.querySelector('a[href*="/benben"]')) break;
                const replyCount = ((cur.textContent || '').match(/\d+\s*回复/g) || []).length;
                if (replyCount >= 3) { target = cur; break; }
                cur = cur.parentElement;
            }

            title.dataset.lgBlocked = '1';
            if (target) {
                target.style.display = 'none';
                target.dataset.lgBlocked = '1';
            } else {
                title.style.display = 'none';
                let sib = title.nextElementSibling;
                while (sib) {
                    if (sib.querySelector && sib.querySelector('a[href*="/benben"]')) break;
                    sib.style.display = 'none';
                    sib.dataset.lgBlocked = '1';
                    sib = sib.nextElementSibling;
                }
            }
        }
    }

    // ========== 3. 隐藏题目页"相关讨论" ==========
    function hideOneCard(startEl) {
        if (!startEl || startEl.dataset.lgRdHidden === '1' || (startEl.closest && startEl.closest('[data-lg-rd-hidden="1"]'))) return;
        startEl.dataset.lgRdHidden = '1';

        let cur = startEl;
        while (cur && cur !== document.body) {
            const cls = (typeof cur.className === 'string' ? cur.className : '') || '';
            if (/lfe-card|(^|\s)card(\s|$)|panel|box/i.test(cls) &&
                !/card-(body|header|head|footer|foot|title|content)/i.test(cls)) {
                cur.style.display = 'none';
                cur.dataset.lgRdHidden = '1';
                return;
            }
            cur = cur.parentElement;
        }

        let target = startEl;
        for (let i = 0; i < 4; i++) {
            const parent = target.parentElement;
            if (!parent || parent === document.body) break;

            const otherContentChildren = Array.from(parent.children).filter(function(c) {
                if (c === target) return false;
                const tag = c.tagName.toLowerCase();
                if (tag === 'script' || tag === 'style' || tag === 'br' || tag === 'svg') return false;
                if (c.style.display === 'none') return false;
                if ((c.textContent || '').trim()) return true;
                if (c.children.length > 0) return true;
                return false;
            });

            if (otherContentChildren.length === 0) {
                target = parent;
            } else {
                break;
            }
        }

        target.style.display = 'none';
        target.dataset.lgRdHidden = '1';
    }

    function hideRelatedDiscuss() {
        if (!/^\/problem\/[^/]+\/?$/.test(window.location.pathname) || !document.body) return;

        const walker = createVisibleTextWalker(document.body);
        const starts = [];
        let n;
        while ((n = walker.nextNode())) {
            const t = n.textContent.trim();
            if (t === '相关讨论' || t === '查看讨论') {
                starts.push(n.parentElement);
            }
        }

        for (const el of starts) hideOneCard(el);
    }

    // ========== 4. 隐藏讨论链接（犇犇与白名单除外） ==========
    // 说明：v3.4 用 CSS 全局隐藏 a[href^="/discuss/"]，会连犇犇里的讨论链接一起隐藏，
    // 这里改为只用 JS 判断，犇犇里的链接保持可见可点击。
    function hideDiscussLinks() {
        document.querySelectorAll('a[href*="/discuss"]').forEach(function(el) {
            if (!isDiscussPath(el.getAttribute('href') || el.href)) return;
            // 犇犇不动
            if (el.href && el.href.includes('/benben')) return;
            if (shouldKeepDiscussLink(el)) {
                if (el.style.display === 'none') el.style.removeProperty('display');
                return;
            }
            if (el.style.display !== 'none') el.style.display = 'none';
        });
    }

    // ========== 5. 统一调度与 SPA 路由拦截 ==========
    let runTimer = 0;

    function runAll() {
        runTimer = 0;
        if (blockSolutionPage(false)) return;
        if (!document.body) return;
        hideDiscussLinks();
        hideRecentDiscussBlock();
        hideRelatedDiscuss();
    }

    function scheduleRunAll() {
        if (runTimer) return;
        runTimer = window.setTimeout(runAll, 80);
    }

    function onRouteChange() {
        if (pageBlocked && !isSolutionPath(window.location.pathname)) {
            window.location.reload();
            return;
        }
        if (blockSolutionPage(false)) return;
        scheduleRunAll();
    }

    function installRouteHooks() {
        const wrap = function(method) {
            const orig = history[method];
            if (typeof orig !== 'function') return;
            history[method] = function() {
                const res = orig.apply(this, arguments);
                onRouteChange();
                return res;
            };
        };
        wrap('pushState');
        wrap('replaceState');
        window.addEventListener('popstate', onRouteChange);
    }

    function startObserver() {
        runAll();
        if (!document.body) return;
        new MutationObserver(scheduleRunAll).observe(document.body, { childList: true, subtree: true });
    }

    installRouteHooks();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startObserver);
    } else {
        startObserver();
    }

    // ========== 6. 点击拦截 ==========
    document.addEventListener('click', function(e) {
        const link = e.target.closest('a');
        if (!link || !link.href) return;
        if (link.href.includes('/benben')) return;
        // 犇犇里的讨论链接、白名单说明帖放行
        if (shouldKeepDiscussLink(link)) return;
        if (isDiscussPath(link.href)) {
            e.preventDefault(); e.stopPropagation(); return false;
        }
        if (isSolutionPath(getPathname(link.href))) {
            e.preventDefault(); e.stopPropagation(); return false;
        }
    }, true);

})();
