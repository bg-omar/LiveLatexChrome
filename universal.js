(() => {
    'use strict';

    let runtimeStarted = false;

    function getColorizerSettings(states) {
        if (!window.LiveLatexEngine) return null;
        return window.LiveLatexEngine.getSiteTools(location.hostname, states.siteToolsByHost).colorizer;
    }

    function stopUniversalTools() {
        if (window.LiveLatexQualityColorizer) window.LiveLatexQualityColorizer.stop();
        if (window.LiveLatexSitePanel) {
            window.LiveLatexSitePanel.syncVisibility({
                isGlobalEnabled: false,
                universalEnabled: false,
                showSiteToolsPanel: false
            });
        }
    }

    function startUniversalTools(states) {
        if (states.universalEnabled && window.LiveLatexSitePanel && window.LiveLatexRuntime) {
            window.LiveLatexSitePanel.ensurePanel(() => window.LiveLatexRuntime.getStates());
        } else if (window.LiveLatexSitePanel) {
            window.LiveLatexSitePanel.syncVisibility(states);
        }

        if (states.universalEnabled && window.LiveLatexQualityColorizer) {
            window.LiveLatexQualityColorizer.start(getColorizerSettings(states));
        } else if (window.LiveLatexQualityColorizer) {
            window.LiveLatexQualityColorizer.stop();
        }
    }

    function startIfEnabled() {
        chrome.storage.local.get(['isGlobalEnabled', 'universalEnabled', 'showSiteToolsPanel'], result => {
            if (!result.isGlobalEnabled || !result.universalEnabled) {
                stopUniversalTools();
                return;
            }

            if (runtimeStarted) {
                if (window.LiveLatexRuntime) startUniversalTools(window.LiveLatexRuntime.getStates());
                return;
            }

            runtimeStarted = true;
            window.LiveLatexEngine.startRuntime({
                onStatesLoaded: startUniversalTools
            });
        });
    }

    startIfEnabled();

    chrome.storage.onChanged.addListener(changes => {
        if (changes.universalEnabled || changes.isGlobalEnabled || changes.showSiteToolsPanel || changes.siteToolsByHost) {
            if (changes.universalEnabled && !changes.universalEnabled.newValue) {
                stopUniversalTools();
            }
            startIfEnabled();
            if (window.LiveLatexRuntime && window.LiveLatexSitePanel) {
                window.LiveLatexSitePanel.syncFields(window.LiveLatexRuntime.getStates());
            }
        }
    });
})();
