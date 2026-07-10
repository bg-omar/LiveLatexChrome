(() => {
    'use strict';

    function getColorizerSettings(states) {
        if (!window.LiveLatexEngine) return null;
        return window.LiveLatexEngine.getSiteTools(location.hostname, states.siteToolsByHost).colorizer;
    }

    function startUniversalTools(states) {
        if (states.universalEnabled && window.LiveLatexSitePanel) {
            window.LiveLatexSitePanel.ensurePanel(() =>
                window.LiveLatexRuntime ? window.LiveLatexRuntime.getStates() : states
            );
        } else if (window.LiveLatexSitePanel) {
            window.LiveLatexSitePanel.syncVisibility(states);
        }

        if (states.universalEnabled && window.LiveLatexQualityColorizer) {
            const qcSettings = getColorizerSettings(states);
            window.LiveLatexQualityColorizer.start(qcSettings);
        } else if (window.LiveLatexQualityColorizer) {
            window.LiveLatexQualityColorizer.stop();
        }
    }

    function applyOptionalCss(states) {
        const host = location.hostname;
        const id = 'livelatex-optional-css';
        const existing = document.getElementById(id);
        if (existing) existing.remove();

        let href = null;
        if (host.includes('chatgpt.com') && states.activateChatgptCss) href = chrome.runtime.getURL('chatgpt.css');
        if (host.includes('gemini.google.com') && states.activateGeminiCss) href = chrome.runtime.getURL('gemini.css');
        if (host.includes('claude.ai') && states.activateClaudeCss) href = chrome.runtime.getURL('claude.css');
        if (host.includes('chat.deepseek.com') && states.activateDeepseekCss) href = chrome.runtime.getURL('deepseek.css');

        if (href) {
            const link = document.createElement('link');
            link.id = id;
            link.rel = 'stylesheet';
            link.href = href;
            (document.head || document.documentElement).appendChild(link);
        }
    }

    window.LiveLatexEngine.startRuntime({
        applyOptionalCss,
        onStatesLoaded: startUniversalTools
    });

    chrome.storage.onChanged.addListener(changes => {
        if ((changes.universalEnabled || changes.isGlobalEnabled || changes.showSiteToolsPanel || changes.siteToolsByHost) && window.LiveLatexRuntime) {
            const states = window.LiveLatexRuntime.getStates();
            if (changes.universalEnabled) states.universalEnabled = changes.universalEnabled.newValue;
            if (changes.isGlobalEnabled) states.isGlobalEnabled = changes.isGlobalEnabled.newValue;
            if (changes.showSiteToolsPanel) states.showSiteToolsPanel = changes.showSiteToolsPanel.newValue;
            if (changes.siteToolsByHost) {
                states.siteToolsByHost = window.LiveLatexEngine.mergeSiteToolsByHost(changes.siteToolsByHost.newValue);
            }
            startUniversalTools(states);
            if (window.LiveLatexSitePanel) window.LiveLatexSitePanel.syncFields(states);
        }
    });
})();
