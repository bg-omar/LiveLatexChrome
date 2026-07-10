document.addEventListener('DOMContentLoaded', () => {

    const SITE_CONFIG = {

        chatgpt:  { hosts: ['chatgpt.com'], label: 'ChatGPT' },

        gemini:   { hosts: ['gemini.google.com'], label: 'Gemini' },

        claude:   { hosts: ['claude.ai'], label: 'Claude' },

        deepseek: { hosts: ['chat.deepseek.com'], label: 'DeepSeek' },

    };



    const DEFAULT_SITE_TOOLS = {

        _default: {

            latex: {

                selector: 'article, main, [role="main"], .markdown, .prose, .content',

                scanIntervalMs: 800,

            },

            colorizer: {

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

            },

        },

        'chatgpt.com': { latex: { selector: 'message-content, .message-content' } },

        'gemini.google.com': { latex: { selector: 'message-content, .message-content' } },

        'claude.ai': { latex: { selector: '[data-testid="user-message"], [data-testid="assistant-message"]' } },

        'chat.deepseek.com': { latex: { selector: '.ds-markdown, .ds-message' } },

    };



    const DEFAULT_SITE_PROFILES = {

        _default: { selector: DEFAULT_SITE_TOOLS._default.latex.selector },

        'chatgpt.com': { selector: DEFAULT_SITE_TOOLS['chatgpt.com'].latex.selector },

        'gemini.google.com': { selector: DEFAULT_SITE_TOOLS['gemini.google.com'].latex.selector },

        'claude.ai': { selector: DEFAULT_SITE_TOOLS['claude.ai'].latex.selector },

        'chat.deepseek.com': { selector: DEFAULT_SITE_TOOLS['chat.deepseek.com'].latex.selector },

    };



    const SITES_WITH_AI_NAV = new Set(['chatgpt', 'gemini']);



    const toggles = {

        enableEq: document.getElementById('eqToggle'),

        enableBlock: document.getElementById('blockToggle'),

        enableInline: document.getElementById('inlineToggle'),

        enableDoubleDollar: document.getElementById('doubleDollarToggle'),

        enableSingleDollar: document.getElementById('singleDollarToggle'),

        enableProse: document.getElementById('proseToggle'),

        enableChatTree: document.getElementById('treeToggle'),

        enableSidebarSort: document.getElementById('sortToggle'),

        enableAutoScroll: document.getElementById('scrollToggle'),

        enableGeminiTree: document.getElementById('geminiTreeToggle'),

        enableGeminiScroll: document.getElementById('geminiScrollToggle'),

        activateChatgptCss: document.getElementById('activateChatgptCss'),

        activateGeminiCss: document.getElementById('activateGeminiCss'),

        activateClaudeCss: document.getElementById('activateClaudeCss'),

        activateDeepseekCss: document.getElementById('activateDeepseekCss'),

    };



    const btnGlobalToggle = document.getElementById('btnGlobalToggle');

    const btnUniversalToggle = document.getElementById('btnUniversalToggle');

    const btnShowPanelToggle = document.getElementById('btnShowPanelToggle');

    const showPanelRow = document.getElementById('showPanelRow');

    const globalToggleLabel = document.getElementById('globalToggleLabel');

    const universalToggleLabel = document.getElementById('universalToggleLabel');

    const showPanelToggleLabel = document.getElementById('showPanelToggleLabel');

    const appBody = document.getElementById('appBody');

    const scrollContent = document.querySelector('.scroll-content');

    const siteBanner = document.getElementById('siteBanner');

    const siteGenericHint = document.getElementById('siteGenericHint');

    const aiToolsTabBtn = document.getElementById('tabBtnAiNav');

    const profileHostname = document.getElementById('profileHostname');

    const profileUniversalHint = document.getElementById('profileUniversalHint');

    const profilePanelHint = document.getElementById('profilePanelHint');

    const siteSelectorInput = document.getElementById('siteSelectorInput');

    const scanIntervalInput = document.getElementById('scanIntervalInput');

    const btnSaveSiteProfile = document.getElementById('btnSaveSiteProfile');

    const btnResetSiteProfile = document.getElementById('btnResetSiteProfile');



    const macroContainer = document.getElementById('macroContainer');

    const btnAddMacro = document.getElementById('btnAddMacro');

    const btnSaveMacros = document.getElementById('btnSaveMacros');



    let currentSite = null;

    let currentHostname = null;

    let storedSiteToolsByHost = mergeSiteToolsByHost(null);

    let universalEnabled = false;

    let showSiteToolsPanel = true;



    const DEFAULT_MACROS = {
        "\\vswirl": "\\mathbf{v}_{\\!\\scriptscriptstyle\\boldsymbol{\\circlearrowleft}}",
        "\\rhocore": "\\rho_{\\text{core}}",
        "\\rhom": "\\rho_{\\!m}",
        "\\rhof": "\\rho_{\\!f}",
        "\\rhoE": "\\rho_{\\!E}",
        "\\rc": "r_c",
        "\\Lc": "\\lambda_c",
        "\\vswirltext": "\\mathbf{v}_{\\mathrm{swirl}}",
        "\\vscore": "\\mathbf{v}_{\\swirlarrow\\text{(core)}}",
        "\\vnorm": "\\lVert \\mathbf{v}_{\\scriptscriptstyle\\boldsymbol{\\circlearrowleft}} \\rVert",
        "\\Fmaxswirl": "F^{max}_{\\!\\scriptscriptstyle\\boldsymbol{\\circlearrowleft}}",
        "\\SwirlClock": "S_{(t)}^{\\!\\scriptscriptstyle\\boldsymbol{\\circlearrowleft}}"
    };

    function mergeMacros(stored) {
        if (!stored || Object.keys(stored).length === 0) return { ...DEFAULT_MACROS };
        return { ...DEFAULT_MACROS, ...stored };
    }

    const defaultStates = {

        enableEq: true, enableBlock: true, enableInline: true, enableDoubleDollar: true, enableSingleDollar: true, isGlobalEnabled: true, enableProse: true,

        universalEnabled: false,

        showSiteToolsPanel: true,

        scanIntervalMs: 800,

        enableChatTree: true,

        enableSidebarSort: true,

        enableAutoScroll: false, enableGeminiTree: true,

        activateChatgptCss: true,

        activateGeminiCss: true,

        activateClaudeCss: true,

        activateDeepseekCss: true,

        siteToolsByHost: mergeSiteToolsByHost(null),

        customMacros: { ...DEFAULT_MACROS }

    };



    function deepMergeSiteTools(base, override) {

        if (!override) return { ...base };

        return {

            latex: { ...base.latex, ...(override.latex || {}) },

            colorizer: { ...base.colorizer, ...(override.colorizer || {}) },

        };

    }



    function mergeSiteToolsByHost(stored) {

        const merged = JSON.parse(JSON.stringify(DEFAULT_SITE_TOOLS));

        if (!stored) return merged;

        for (const [host, profile] of Object.entries(stored)) {

            if (host === '_default') {

                merged._default = deepMergeSiteTools(DEFAULT_SITE_TOOLS._default, profile);

            } else {

                merged[host] = deepMergeSiteTools(DEFAULT_SITE_TOOLS._default, profile);

            }

        }

        return merged;

    }



    function getSiteTools(hostname) {

        const all = mergeSiteToolsByHost(storedSiteToolsByHost);

        const base = all._default;

        const host = all[hostname] || {};

        return deepMergeSiteTools(base, host);

    }



    function migrateToSiteToolsByHost(stored) {

        if (stored?.siteToolsByHost) return mergeSiteToolsByHost(stored.siteToolsByHost);



        const siteToolsByHost = mergeSiteToolsByHost(null);

        const oldProfiles = { ...DEFAULT_SITE_PROFILES, ...(stored?.siteProfiles || {}) };



        for (const [host, profile] of Object.entries(oldProfiles)) {

            if (host === '_default') {

                if (profile?.selector) siteToolsByHost._default.latex.selector = profile.selector;

                continue;

            }

            if (profile?.selector) {

                siteToolsByHost[host] = deepMergeSiteTools(

                    siteToolsByHost[host] || DEFAULT_SITE_TOOLS._default,

                    { latex: { selector: profile.selector } }

                );

            }

        }



        if (stored?.qualityColorizerSettings) {

            siteToolsByHost._default.colorizer = {

                ...siteToolsByHost._default.colorizer,

                ...stored.qualityColorizerSettings,

            };

        }



        if (stored?.scanIntervalMs) {

            siteToolsByHost._default.latex.scanIntervalMs = stored.scanIntervalMs;

        }



        return siteToolsByHost;

    }



    function getHostname(url) {

        if (!url) return null;

        try {

            return new URL(url).hostname;

        } catch (_) {

            return null;

        }

    }



    function detectSite(url) {

        const hostname = getHostname(url);

        if (!hostname) return null;

        for (const [key, config] of Object.entries(SITE_CONFIG)) {

            if (config.hosts.some(h => hostname === h || hostname.endsWith('.' + h))) {

                return key;

            }

        }

        return null;

    }



    function setupTabs() {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabPanels = document.querySelectorAll('.tab-panel');

        function activateTab(tabId) {
            tabBtns.forEach(btn => {
                btn.classList.toggle('active', btn.dataset.tab === tabId);
            });
            tabPanels.forEach(panel => {
                panel.classList.toggle('active', panel.id === `tab-${tabId}`);
            });
        }

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.classList.contains('site-hidden')) return;
                activateTab(btn.dataset.tab);
            });
        });

        return activateTab;
    }

    let activateTab = null;



    function setupTooltips(root) {
        let tip = document.getElementById('livelatex-popup-tooltip');
        if (!tip) {
            tip = document.createElement('div');
            tip.id = 'livelatex-popup-tooltip';
            document.body.appendChild(tip);
        }

        function hideTip() {
            tip.style.display = 'none';
        }

        function showTip(el) {
            const text = el.getAttribute('data-tip');
            if (!text) return;
            tip.textContent = text;
            tip.style.display = 'block';
            tip.style.visibility = 'hidden';

            const rect = el.getBoundingClientRect();
            let left = rect.left;
            let top = rect.top - tip.offsetHeight - 8;

            if (top < 8) top = rect.bottom + 8;
            if (left + tip.offsetWidth > window.innerWidth - 8) {
                left = window.innerWidth - tip.offsetWidth - 8;
            }
            if (left < 8) left = 8;

            tip.style.left = `${left}px`;
            tip.style.top = `${top}px`;
            tip.style.visibility = 'visible';
        }

        root.querySelectorAll('[data-tip]').forEach(el => {
            if (el.dataset.tipWired) return;
            el.dataset.tipWired = 'true';
            el.addEventListener('mouseenter', () => showTip(el));
            el.addEventListener('mouseleave', hideTip);
            el.addEventListener('focus', () => showTip(el));
            el.addEventListener('blur', hideTip);
        });
    }



    function loadSiteProfileUI() {

        if (!currentHostname) {

            profileHostname.textContent = 'Geen tab beschikbaar';

            siteSelectorInput.value = DEFAULT_SITE_TOOLS._default.latex.selector;

            return;

        }



        const tools = getSiteTools(currentHostname);

        profileHostname.textContent = currentHostname;

        siteSelectorInput.value = tools.latex.selector;

        scanIntervalInput.value = tools.latex.scanIntervalMs || 800;



        const isKnownAi = currentSite !== null;

        profileUniversalHint.classList.toggle('site-hidden', isKnownAi || universalEnabled);

        profilePanelHint.classList.toggle('site-hidden', !universalEnabled);

    }



    function applySiteContext(siteKey, hostname) {

        currentSite = siteKey;

        currentHostname = hostname;



        document.querySelectorAll('[data-site]').forEach(el => {

            const visible = siteKey && el.dataset.site === siteKey;

            el.classList.toggle('site-hidden', !visible);

        });



        if (siteKey && SITE_CONFIG[siteKey]) {

            siteBanner.textContent = `Instellingen voor: ${SITE_CONFIG[siteKey].label}`;

            siteGenericHint.classList.add('site-hidden');

        } else {

            siteBanner.textContent = 'Geen AI-site — alleen LaTeX';

            siteGenericHint.classList.remove('site-hidden');

        }



        if (aiToolsTabBtn) {

            const showAiNav = siteKey && SITES_WITH_AI_NAV.has(siteKey);

            aiToolsTabBtn.classList.toggle('site-hidden', !showAiNav);

            const aiNavPanel = document.getElementById('tab-aiNav');

            if (aiNavPanel) aiNavPanel.classList.toggle('site-hidden', !showAiNav);

            if (!showAiNav && aiToolsTabBtn.classList.contains('active') && activateTab) {
                activateTab('latex');
            }

        }



        loadSiteProfileUI();

    }



    function updateUniversalUI(isEnabled) {

        universalEnabled = isEnabled;

        btnUniversalToggle.checked = isEnabled;

        universalToggleLabel.innerText = isEnabled ? "Site Tools: AAN" : "Site Tools: UIT";

        showPanelRow.style.display = isEnabled ? '' : 'none';

        loadSiteProfileUI();

    }



    function updateShowPanelUI(isEnabled) {

        showSiteToolsPanel = isEnabled;

        btnShowPanelToggle.checked = isEnabled;

        showPanelToggleLabel.innerText = isEnabled ? "Site Tools zichtbaar: AAN" : "Site Tools zichtbaar: UIT";

    }



    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {

        const tab = tabs[0];

        const hostname = getHostname(tab?.url);

        const siteKey = detectSite(tab?.url);

        activateTab = setupTabs();
        applySiteContext(siteKey, hostname);
        setupTooltips(document.body);

        chrome.storage.local.get({
            ...defaultStates,
            siteProfiles: DEFAULT_SITE_PROFILES,
            qualityColorizerSettings: null,
        }, (result) => {

            storedSiteToolsByHost = migrateToSiteToolsByHost(result);

            if (!result.siteToolsByHost) {
                chrome.storage.local.set({ siteToolsByHost: storedSiteToolsByHost });
            }

            for (const key in toggles) toggles[key].checked = result[key];
            updateGlobalUI(result.isGlobalEnabled);
            updateUniversalUI(result.universalEnabled);
            updateShowPanelUI(result.showSiteToolsPanel !== false);

            const macros = mergeMacros(result.customMacros);
            renderMacroList(macros);

            loadSiteProfileUI();
        });

    });



    for (const key in toggles) {

        toggles[key].addEventListener('change', (e) => {

            chrome.storage.local.set({ [key]: e.target.checked });

        });

    }



    btnGlobalToggle.addEventListener('change', () => {

        const newState = btnGlobalToggle.checked;

        chrome.storage.local.set({ isGlobalEnabled: newState });

        updateGlobalUI(newState);

        if (!newState) {

            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {

                if (tabs[0]) chrome.tabs.sendMessage(tabs[0].id, { action: "DERENDER" });

            });

        }

    });



    btnUniversalToggle.addEventListener('change', () => {

        const newState = btnUniversalToggle.checked;

        chrome.storage.local.set({ universalEnabled: newState });

        updateUniversalUI(newState);

    });



    btnShowPanelToggle.addEventListener('change', () => {

        const newState = btnShowPanelToggle.checked;

        chrome.storage.local.set({ showSiteToolsPanel: newState });

        updateShowPanelUI(newState);

    });



    function updateGlobalUI(isEnabled) {

        btnGlobalToggle.checked = isEnabled;

        globalToggleLabel.innerText = isEnabled ? "LiveLatex: AAN" : "LiveLatex: UIT";

        if (isEnabled) {

            appBody.classList.remove('app-disabled');

        } else {

            appBody.classList.add('app-disabled');

        }

    }



    btnSaveSiteProfile.addEventListener('click', () => {

        if (!currentHostname) return;

        const selector = siteSelectorInput.value.trim();

        const scanIntervalMs = Number(scanIntervalInput.value) || 800;

        if (!selector) return;



        const current = getSiteTools(currentHostname);

        const hostProfile = {

            latex: { ...current.latex, selector, scanIntervalMs },

            colorizer: { ...current.colorizer },

        };



        storedSiteToolsByHost = mergeSiteToolsByHost(storedSiteToolsByHost);

        storedSiteToolsByHost[currentHostname] = hostProfile;



        chrome.storage.local.set({ siteToolsByHost: storedSiteToolsByHost });

    });



    btnResetSiteProfile.addEventListener('click', () => {

        if (!currentHostname) return;

        storedSiteToolsByHost = mergeSiteToolsByHost(storedSiteToolsByHost);

        delete storedSiteToolsByHost[currentHostname];

        chrome.storage.local.set({ siteToolsByHost: storedSiteToolsByHost }, () => {

            loadSiteProfileUI();

        });

    });



    function renderMacroList(macros) {

        macroContainer.innerHTML = '';

        for (const [key, val] of Object.entries(macros)) {

            addMacroRow(key, val);

        }

    }



    function addMacroRow(key = "", val = "", prepend = false) {

        const row = document.createElement('div');

        row.className = 'macro-row';



        const inputKey = document.createElement('input');

        inputKey.className = 'macro-key';

        inputKey.type = 'text';

        inputKey.value = key;



        const inputVal = document.createElement('input');

        inputVal.className = 'macro-val';

        inputVal.type = 'text';

        inputVal.value = val;



        const btnDel = document.createElement('button');

        btnDel.className = 'btn-delete';

        btnDel.type = 'button';

        btnDel.innerText = "X";

        btnDel.onclick = () => row.remove();



        row.appendChild(inputKey);

        row.appendChild(inputVal);

        row.appendChild(btnDel);

        if (prepend) {
            macroContainer.insertBefore(row, macroContainer.firstChild);
        } else {
            macroContainer.appendChild(row);
        }

        return row;

    }



    btnAddMacro.addEventListener('click', () => {

        addMacroRow("", "", true);
        if (activateTab) activateTab('macros');
        macroContainer.scrollTop = 0;
        const row = macroContainer.querySelector('.macro-row');
        if (row) row.querySelector('.macro-key')?.focus();

    });



    function collectMacrosFromDOM() {

        const newMacros = {};

        const rows = document.querySelectorAll('.macro-row');

        rows.forEach(row => {

            let k = row.querySelector('.macro-key').value.trim();

            let v = row.querySelector('.macro-val').value.trim();



            if (k && v) {

                if (!k.startsWith('\\')) k = '\\' + k;

                newMacros[k] = v;

            }

        });

        return newMacros;

    }



    function saveMacros() {

        const newMacros = collectMacrosFromDOM();

        chrome.storage.local.set({ customMacros: newMacros }, () => {

            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {

                if (tabs[0]?.id) chrome.tabs.sendMessage(tabs[0].id, { action: "RERENDER" });

            });

        });

    }



    btnSaveMacros.addEventListener('click', saveMacros);

});

