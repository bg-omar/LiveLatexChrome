(() => {
    'use strict';

    const DEFAULT_SETTINGS = window.LiveLatexEngine
        ? { ...window.LiveLatexEngine.DEFAULT_COLORIZER }
        : {
            selector: 'a',
            autoUnfoldSelector: 'div.sp-head.folded.clickable',
            scanIntervalMs: 3000,
            linkColor: '#8ab4f8',
            visitedLinkColor: '#c58af9',
            baseHue: 300,
            endHue: 120,
            saturation: 100,
            lightness: 72,
            hideTerms: ['540p', '480p', '360p', '240p', 'DVD', 'CAM', 'TS', 'TELESYNC', 'TC', 'HDTC', 'HDCAM'],
            pulseTerms: ['2026', '2025', '8640p', '4320p', '2880p', '2160p', 'UHD', '4K', '8K', 'HDR', 'HDR10', 'HDR10+', 'Dolby Vision', 'DV', 'REMUX', 'BluRay'],
            extraTerms: ['1080p', '720p', 'WEB-DL', 'x265', 'PROPER', 'Atmos'],
        };

    const originalHTML = new WeakMap();
    let settings = { ...DEFAULT_SETTINGS };
    let intervalId = null;
    let observer = null;
    let running = false;
    let currentHostname = location.hostname;

    function mergeSettings(stored) {
        return { ...DEFAULT_SETTINGS, ...(stored || {}) };
    }

    function getColorizerForHost(hostname, siteToolsByHost) {
        if (window.LiveLatexEngine) {
            return window.LiveLatexEngine.getSiteTools(hostname, siteToolsByHost).colorizer;
        }
        return mergeSettings(siteToolsByHost?.[hostname]?.colorizer);
    }

    function parseTerms(value) {
        return String(value || '')
            .split(',')
            .map(x => x.trim())
            .filter(Boolean);
    }

    function escapeRegExp(text) {
        return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function termRegex(term) {
        const escaped = escapeRegExp(term);
        return new RegExp(`(^|[^A-Za-z0-9])(${escaped})(?=$|[^A-Za-z0-9])`, 'gi');
    }

    function normalizeTerm(term) {
        return term.toLowerCase().replace(/\s+/g, ' ').trim();
    }

    function uniqueTerms(...groups) {
        const map = new Map();
        groups.flat().forEach(term => {
            const key = normalizeTerm(term);
            if (key && !map.has(key)) map.set(key, term);
        });
        return [...map.values()].sort((a, b) => b.length - a.length);
    }

    function makeColor(index, total) {
        const t = total <= 1 ? 0 : index / (total - 1);
        const hue = settings.baseHue + t * (settings.endHue - settings.baseHue);
        return `hsl(${hue}, ${settings.saturation}%, ${settings.lightness}%)`;
    }

    function isHiddenText(text) {
        return settings.hideTerms.some(term => termRegex(term).test(text));
    }

    function isPulseTerm(term) {
        const key = normalizeTerm(term);
        return settings.pulseTerms.some(x => normalizeTerm(x) === key);
    }

    function spanFor(match, term, color) {
        const safeText = match
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
        if (isPulseTerm(term)) {
            return `<span class="vam-rainbow-pulse">${safeText}</span>`;
        }
        return `<span class="vam-quality-tag" style="color:${color};">${safeText}</span>`;
    }

    function injectStyle() {
        const styleId = 'vam-quality-colorizer-style';
        const oldStyle = document.getElementById(styleId);
        if (oldStyle) oldStyle.remove();

        const sel = settings.selector || 'a';
        const linkColor = settings.linkColor || '#8ab4f8';
        const visitedColor = settings.visitedLinkColor || '#c58af9';

        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
      @keyframes vamRainbowPulse {
        0%   { color: hsl(270, 100%, 58%); text-shadow: 0 0 4px hsl(270, 100%, 65%); }
        20%  { color: hsl(300, 100%, 65%); text-shadow: 0 0 5px hsl(300, 100%, 70%); }
        40%  { color: hsl(340, 100%, 70%); text-shadow: 0 0 6px hsl(340, 100%, 75%); }
        60%  { color: hsl(35, 100%, 68%);  text-shadow: 0 0 5px hsl(35, 100%, 73%); }
        80%  { color: hsl(120, 100%, 68%); text-shadow: 0 0 5px hsl(120, 100%, 72%); }
        100% { color: hsl(270, 100%, 58%); text-shadow: 0 0 4px hsl(270, 100%, 65%); }
      }
      .vam-rainbow-pulse { font-weight: 900; animation: vamRainbowPulse 1.1s infinite linear; }
      .vam-quality-tag { font-weight: 900; }
      ${sel}:link { color: ${linkColor} !important; font-weight: 700; }
      ${sel}:visited { color: ${visitedColor} !important; font-weight: 200; }
    `;
        document.head.appendChild(style);
    }

    function autoUnfold() {
        if (!settings.autoUnfoldSelector) return;
        document.querySelectorAll(settings.autoUnfoldSelector).forEach(el => {
            if (!el.dataset.vamUnfolded) {
                el.dataset.vamUnfolded = 'true';
                el.click();
            }
        });
    }

    function resetLinks() {
        document.querySelectorAll(settings.selector || 'a').forEach(link => {
            if (originalHTML.has(link)) {
                link.innerHTML = originalHTML.get(link);
            }
            link.style.display = '';
            delete link.dataset.vamColorized;
        });
    }

    function colorizeTextContent(root, terms, colors) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                const tag = node.parentElement?.tagName;
                if (tag === 'SCRIPT' || tag === 'STYLE') return NodeFilter.FILTER_REJECT;
                if (node.parentElement?.closest('#livelatex-site-panel')) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });

        const textNodes = [];
        let node;
        while ((node = walker.nextNode())) textNodes.push(node);

        textNodes.forEach(textNode => {
            let newHTML = textNode.textContent;
            if (!newHTML) return;
            let nodeChanged = false;

            terms.forEach((term, idx) => {
                const regex = termRegex(term);
                if (regex.test(newHTML)) {
                    regex.lastIndex = 0;
                    newHTML = newHTML.replace(regex, (full, prefix, match) => {
                        nodeChanged = true;
                        return `${prefix}${spanFor(match, term, colors[idx])}`;
                    });
                }
            });

            if (nodeChanged) {
                const fragment = document.createDocumentFragment();
                const wrapper = document.createElement('span');
                wrapper.innerHTML = newHTML;
                while (wrapper.firstChild) fragment.appendChild(wrapper.firstChild);
                textNode.parentNode.replaceChild(fragment, textNode);
            }
        });
    }

    function colorizeLink(link, terms, colors) {
        if (link.dataset.vamColorized === 'true') return;
        if (!originalHTML.has(link)) originalHTML.set(link, link.innerHTML);

        const rawText = link.textContent || '';
        if (isHiddenText(rawText)) {
            link.style.display = 'none';
            link.dataset.vamColorized = 'true';
            return;
        }

        link.innerHTML = originalHTML.get(link);
        colorizeTextContent(link, terms, colors);
        link.dataset.vamColorized = 'true';
    }

    function colorizeAll() {
        autoUnfold();
        const terms = uniqueTerms(settings.extraTerms, settings.pulseTerms, settings.hideTerms);
        const colors = terms.map((_, i) => makeColor(i, terms.length));
        document.querySelectorAll(settings.selector || 'a').forEach(link => {
            colorizeLink(link, terms, colors);
        });
    }

    function restartInterval() {
        if (intervalId) clearInterval(intervalId);
        intervalId = setInterval(colorizeAll, Math.max(500, settings.scanIntervalMs || 3000));
    }

    function startObserver() {
        if (observer) observer.disconnect();
        observer = new MutationObserver(() => colorizeAll());
        observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    function stop() {
        running = false;
        if (intervalId) { clearInterval(intervalId); intervalId = null; }
        if (observer) { observer.disconnect(); observer = null; }
        resetLinks();
    }

    function applySettings(newSettings) {
        settings = mergeSettings(newSettings);
        injectStyle();
        resetLinks();
        colorizeAll();
        restartInterval();
    }

    function start(storedSettings) {
        settings = mergeSettings(storedSettings);
        if (running) {
            applySettings(settings);
            return;
        }
        running = true;
        injectStyle();
        colorizeAll();
        startObserver();
        restartInterval();
    }

    function saveHostSettings(hostname, hostProfile, callback) {
        chrome.storage.local.get({ siteToolsByHost: {} }, result => {
            const merged = window.LiveLatexEngine
                ? window.LiveLatexEngine.mergeSiteToolsByHost(result.siteToolsByHost)
                : { ...(result.siteToolsByHost || {}) };

            merged[hostname] = hostProfile;

            chrome.storage.local.set({ siteToolsByHost: merged }, () => {
                if (hostname === currentHostname) {
                    settings = mergeSettings(hostProfile.colorizer);
                    applySettings(settings);
                }
                if (callback) callback(merged);
            });
        });
    }

    function resetHostDefaults(hostname, callback) {
        chrome.storage.local.get({ siteToolsByHost: {} }, result => {
            const merged = window.LiveLatexEngine
                ? window.LiveLatexEngine.mergeSiteToolsByHost(result.siteToolsByHost)
                : { ...(result.siteToolsByHost || {}) };

            delete merged[hostname];

            chrome.storage.local.set({ siteToolsByHost: merged }, () => {
                if (hostname === currentHostname) {
                    const defaults = window.LiveLatexEngine
                        ? window.LiveLatexEngine.getSiteTools(hostname, merged)
                        : { colorizer: DEFAULT_SETTINGS };
                    settings = mergeSettings(defaults.colorizer);
                    applySettings(settings);
                }
                if (callback) callback(merged);
            });
        });
    }

    function initFromStorage(callback) {
        chrome.storage.local.get(
            window.LiveLatexEngine ? window.LiveLatexEngine.getBaseStorageDefaults() : { siteToolsByHost: {} },
            result => {
                let siteToolsByHost = result.siteToolsByHost;
                if (window.LiveLatexEngine && !siteToolsByHost) {
                    siteToolsByHost = window.LiveLatexEngine.migrateToSiteToolsByHost(result);
                } else if (window.LiveLatexEngine) {
                    siteToolsByHost = window.LiveLatexEngine.mergeSiteToolsByHost(siteToolsByHost);
                }
                currentHostname = location.hostname;
                settings = mergeSettings(getColorizerForHost(currentHostname, siteToolsByHost));
                if (callback) callback(settings, siteToolsByHost);
            }
        );
    }

    chrome.storage.onChanged.addListener(changes => {
        if (!running) return;
        if (changes.siteToolsByHost) {
            const merged = window.LiveLatexEngine
                ? window.LiveLatexEngine.mergeSiteToolsByHost(changes.siteToolsByHost.newValue)
                : changes.siteToolsByHost.newValue;
            settings = mergeSettings(getColorizerForHost(currentHostname, merged));
            applySettings(settings);
        }
    });

    window.LiveLatexQualityColorizer = {
        DEFAULT_SETTINGS,
        mergeSettings,
        parseTerms,
        getColorizerForHost,
        getSettings: () => settings,
        start,
        stop,
        saveHostSettings,
        resetHostDefaults,
        initFromStorage,
        colorizeAll,
        resetLinks,
    };
})();
