(() => {
    'use strict';

    const DEFAULT_COLORIZER = {
        selector: 'a',
        autoUnfoldSelector: 'div.sp-head.folded.clickable',
        scanIntervalMs: 3000,
        linkColor: '#8ab4f8',
        visitedLinkColor: '#c58af9',
        baseHue: 300,
        endHue: 120,
        saturation: 100,
        lightness: 72,
        hideTerms: [
            '540p', '480p', '360p', '240p', 'DVD', 'CAM', 'TS', 'TELESYNC', 'TC', 'HDTC', 'HDCAM',
        ],
        pulseTerms: [
            '2026', '2025', '8640p', '4320p', '2880p', '2160p', 'UHD', '4K', '8K',
            'HDR', 'HDR10', 'HDR10+', 'Dolby Vision', 'DV', 'REMUX', 'BluRay',
        ],
        extraTerms: [
            '2027', '2026', '2025', '2024', '2023', '2022', '8K', '4K', 'UHD',
            '8640p', '4320p', '2880p', '2160p', '1440p', '1080p', '900p', '720p', '576p', '540p', '480p', '360p', '240p',
            'BluRay', 'BDRip', 'BRRip', 'REMUX', 'WEB-DL', 'WEBRip', 'WEB', 'HDRip', 'DVDRip', 'DVD',
            'CAM', 'TS', 'TELESYNC', 'TC', 'HDTC', 'HDCAM',
            'HDR', 'HDR10', 'HDR10+', 'HLG', 'Dolby Vision', 'DV', 'SDR',
            'x264', 'x265', 'H264', 'H.264', 'H265', 'H.265', 'HEVC', 'AV1', 'VP9',
            'AAC', 'AC3', 'EAC3', 'DDP5.1', 'DDP7.1', 'DTS', 'DTS-HD', 'TrueHD', 'Atmos',
            'PROPER', 'REPACK', 'EXTENDED', 'UNRATED', 'DIRECTORS CUT', 'MULTI', 'SUBBED', 'DUBBED',
        ],
    };

    const DEFAULT_SITE_TOOLS = {
        _default: {
            latex: {
                selector: 'article, main, [role="main"], .markdown, .prose, .content',
                scanIntervalMs: 800,
            },
            colorizer: { ...DEFAULT_COLORIZER },
        },
        'chatgpt.com': {
            latex: { selector: 'message-content, .message-content' },
        },
        'gemini.google.com': {
            latex: { selector: 'message-content, .message-content' },
        },
        'claude.ai': {
            latex: { selector: '[data-testid="user-message"], [data-testid="assistant-message"]' },
        },
        'chat.deepseek.com': {
            latex: { selector: '.ds-markdown, .ds-message' },
        },
    };

    // Legacy flat profiles kept for migration only
    const DEFAULT_SITE_PROFILES = {
        _default: { selector: DEFAULT_SITE_TOOLS._default.latex.selector },
        'chatgpt.com': { selector: DEFAULT_SITE_TOOLS['chatgpt.com'].latex.selector },
        'gemini.google.com': { selector: DEFAULT_SITE_TOOLS['gemini.google.com'].latex.selector },
        'claude.ai': { selector: DEFAULT_SITE_TOOLS['claude.ai'].latex.selector },
        'chat.deepseek.com': { selector: DEFAULT_SITE_TOOLS['chat.deepseek.com'].latex.selector },
    };

    function deepMergeSiteTools(base, override) {
        if (!override) return { ...base };
        return {
            latex: { ...base.latex, ...(override.latex || {}) },
            colorizer: { ...base.colorizer, ...(override.colorizer || {}) },
        };
    }

    function mergeSiteToolsByHost(stored) {
        const merged = { ...DEFAULT_SITE_TOOLS };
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

    function getSiteTools(hostname, stored) {
        const all = mergeSiteToolsByHost(stored);
        const base = all._default;
        const host = all[hostname] || {};
        return deepMergeSiteTools(base, host);
    }

    function migrateToSiteToolsByHost(stored) {
        if (stored?.siteToolsByHost) {
            return mergeSiteToolsByHost(stored.siteToolsByHost);
        }

        const siteToolsByHost = mergeSiteToolsByHost(null);
        const oldProfiles = { ...DEFAULT_SITE_PROFILES, ...(stored?.siteProfiles || {}) };

        for (const [host, profile] of Object.entries(oldProfiles)) {
            if (host === '_default') {
                if (profile?.selector) {
                    siteToolsByHost._default.latex.selector = profile.selector;
                }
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

    function mergeSiteProfiles(stored) {
        return { ...DEFAULT_SITE_PROFILES, ...(stored || {}) };
    }

    function getSelectorForHost(hostname, siteProfilesOrTools) {
        if (siteProfilesOrTools && siteProfilesOrTools._default?.latex) {
            return getSiteTools(hostname, siteProfilesOrTools).latex.selector;
        }
        const profiles = mergeSiteProfiles(siteProfilesOrTools);
        const profile = profiles[hostname] || profiles._default;
        return profile?.selector || profiles._default.selector;
    }

    function getRenderContainers(states, hostname, siteToolsByHost) {
        const tools = getSiteTools(hostname, siteToolsByHost);
        const selector = tools.latex.selector;
        return [...document.querySelectorAll(selector)];
    }

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function replaceBalanced(text, prefixRegexStr, replacer) {
        let regex = new RegExp(prefixRegexStr, "g");
        let modified = true;
        let currentText = text;
        let maxDepth = 10;

        while (modified && maxDepth > 0) {
            modified = false;
            let out = "";
            let lastIdx = 0;
            let match;

            regex.lastIndex = 0;
            while ((match = regex.exec(currentText)) !== null) {
                let start = match.index;
                let openBraceIdx = start + match[0].length - 1;

                if (currentText[openBraceIdx] !== '{') continue;

                let depth = 1;
                let closeBraceIdx = -1;
                for (let i = openBraceIdx + 1; i < currentText.length; i++) {
                    if (currentText[i] === '\\') { i++; continue; }
                    if (currentText[i] === '{') depth++;
                    else if (currentText[i] === '}') depth--;

                    if (depth === 0) { closeBraceIdx = i; break; }
                }

                if (closeBraceIdx !== -1) {
                    out += currentText.substring(lastIdx, start);
                    let content = currentText.substring(openBraceIdx + 1, closeBraceIdx);
                    out += replacer(match, content);
                    lastIdx = closeBraceIdx + 1;
                    regex.lastIndex = lastIdx;
                    modified = true;
                }
            }
            out += currentText.substring(lastIdx);
            currentText = out;
            maxDepth--;
        }
        return currentText;
    }

    function renderMode(states, latex, isDisplay) {
        try {
            let rawLatex = latex
                .replace(/&amp;/g, "&")
                .replace(/&lt;/g, "<")
                .replace(/&gt;/g, ">")
                .replace(/′/g, "'")
                .replace(/″/g, "''");

            rawLatex = rawLatex.replace(/\\label\{[^}]*\}/g, "");

            return katex.renderToString(rawLatex.trim(), {
                displayMode: isDisplay,
                macros: states.customMacros || {},
                throwOnError: false,
                strict: "ignore",
                trust: true
            });
        } catch (error) {
            return `<span style="color:red;">[KaTeX Error: ${error.message}]</span>`;
        }
    }

    function renderLaTeX(states, hostname, siteToolsByHost) {
        if (typeof katex === 'undefined') return;

        const envRegex = /\\begin\{(equation|align|gather|multline|eqnarray)(\*?)\}([\s\S]*?)\\end\{\1\2\}/g;
        const blockRegex = /\\\[([\s\S]*?)\\\]/g;
        const doubleDollarRegex = /\$\$([\s\S]*?)\$\$/g;
        const inlineRegex = /\\\(([\s\S]*?)\\\)/g;
        const singleDollarRegex = /\$((?:[^$]|\\$)+?)\$/g;

        const codeContainers = document.querySelectorAll('code[data-test-id="code-content"], .cm-content');

        codeContainers.forEach(container => {
            if (container.nextElementSibling && container.nextElementSibling.classList.contains('livelatex-overlay')) return;
            if (!container.innerText || container.innerText.trim() === '') return;
            if (!container.innerText.includes('\\') && !container.innerText.includes('$')) return;

            let text = container.innerText;
            let htmlText = escapeHtml(text);

            if (states.enableProse) {
                htmlText = htmlText.replace(/\\begin\{tcolorbox\}(?:\[(.*?)\])?([\s\S]*?)\\end\{tcolorbox\}/g, (match, opts, body) => {
                    let title = "";
                    if (opts) {
                        const titleMatch = opts.match(/title\s*=\s*\{([^}]+)\}/) || opts.match(/title\s*=\s*([^,]+)/);
                        if (titleMatch) title = titleMatch[1];
                    }
                    const titleHtml = title ? `<div style="font-weight:bold;margin-bottom:8px;color:#8ab4f8;font-size:1.1em;border-bottom:1px solid #3c4043;padding-bottom:4px;">${title}</div>` : "";
                    return `<div style="background:#202124; border:1px solid #3c4043; border-left:4px solid #1a73e8; border-radius:6px; padding:12px; margin:16px 0; box-shadow:0 2px 6px rgba(0,0,0,0.2);">${titleHtml}<div style="color:#e8eaed;">${body.trim()}</div></div>`;
                });

                htmlText = htmlText.replace(/\\begin\{tabular\}\{[^}]*\}([\s\S]*?)\\end\{tabular\}/g, (match, body) => {
                    let cleanBody = body.replace(/\\toprule|\\midrule|\\bottomrule|\\hline/g, '').replace(/\\arraystretch[^\n]*/g, '');
                    let rows = cleanBody.split(/\\\\/).map(r => r.trim()).filter(r => r);
                    let trs = rows.map(r => {
                        let tds = r.split('&').map(c => `<td style="padding:6px 12px; border:1px solid #5f6368;">${c.trim()}</td>`).join('');
                        return `<tr>${tds}</tr>`;
                    }).join('');
                    return `<table style="border-collapse:collapse; margin:16px 0; width:100%; font-size:0.95em; color:#e8eaed;">${trs}</table>`;
                });

                htmlText = htmlText.replace(/\\begin\{figure\}(?:\[[^\]]*\])?([\s\S]*?)\\end\{figure\}/g, '<figure style="margin:16px 0; text-align:center;">$1</figure>');
                htmlText = htmlText.replace(/\\begin\{table\}(?:\[[^\]]*\])?([\s\S]*?)\\end\{table\}/g, '<div style="margin:16px 0; overflow-x:auto;">$1</div>');
                htmlText = htmlText.replace(/\\centering/g, '');

                htmlText = replaceBalanced(htmlText, "\\\\caption\\{", (m, c) => `<div style="opacity:0.8; font-size:0.85em; margin-top:8px; text-align:center; font-style:italic;">${c}</div>`);

                htmlText = htmlText.replace(/\\begin\{itemize\}(?:\[[^\]]*\])?([\s\S]*?)\\end\{itemize\}/g, (match, body) => {
                    let items = body.split(/(?:^|\n)\s*\\item\s*/).filter(i => i.trim() !== '');
                    return `<ul style="margin:12px 0 12px 24px; list-style-type:disc;">` + items.map(i => `<li style="margin-bottom:6px;">${i.trim()}</li>`).join('') + `</ul>`;
                });
                htmlText = htmlText.replace(/\\begin\{enumerate\}(?:\[[^\]]*\])?([\s\S]*?)\\end\{enumerate\}/g, (match, body) => {
                    let items = body.split(/(?:^|\n)\s*\\item\s*/).filter(i => i.trim() !== '');
                    return `<ol style="margin:12px 0 12px 24px; list-style-type:decimal;">` + items.map(i => `<li style="margin-bottom:6px;">${i.trim()}</li>`).join('') + `</ol>`;
                });

                htmlText = replaceBalanced(htmlText, "\\\\section\\*?\\{", (m, c) => `<h2 style="font-size:1.5em; color:#8ab4f8; font-weight:bold; margin-top:1.5em; margin-bottom:0.5em; border-bottom:1px solid #3c4043; padding-bottom:6px;">${c}</h2>`);
                htmlText = replaceBalanced(htmlText, "\\\\subsection\\*?\\{", (m, c) => `<h3 style="font-size:1.25em; color:#8ab4f8; font-weight:bold; margin-top:1.2em; margin-bottom:0.5em;">${c}</h3>`);
                htmlText = replaceBalanced(htmlText, "\\\\subsubsection\\*?\\{", (m, c) => `<h4 style="font-size:1.1em; color:#8ab4f8; font-weight:bold; margin-top:1em; margin-bottom:0.5em;">${c}</h4>`);
                htmlText = replaceBalanced(htmlText, "\\\\paragraph\\*?\\{", (m, c) => `<h5 style="font-size:1em; color:#e8eaed; font-weight:bold; margin-top:1em; margin-bottom:0.2em;">${c}</h5>`);

                htmlText = replaceBalanced(htmlText, "\\\\textbf\\{", (m, c) => `<strong style="color:#ffffff;">${c}</strong>`);
                htmlText = replaceBalanced(htmlText, "\\\\textit\\{", (m, c) => `<em>${c}</em>`);
                htmlText = replaceBalanced(htmlText, "\\\\emph\\{", (m, c) => `<em>${c}</em>`);
                htmlText = replaceBalanced(htmlText, "\\\\underline\\{", (m, c) => `<u>${c}</u>`);
                htmlText = replaceBalanced(htmlText, "\\\\texttt\\{", (m, c) => `<code style="background:#303134; padding:2px 4px; border-radius:4px;">${c}</code>`);

                htmlText = htmlText.replace(/\\verb\*?(.)(.*?)\1/g, '<code style="background:#303134; padding:2px 4px; border-radius:4px;">$2</code>');
            }

            if (states.enableEq) htmlText = htmlText.replace(envRegex, (match) => renderMode(states, match, true));
            if (states.enableBlock) htmlText = htmlText.replace(blockRegex, (_, latex) => renderMode(states, latex, true));
            if (states.enableDoubleDollar) htmlText = htmlText.replace(doubleDollarRegex, (_, latex) => renderMode(states, latex, true));
            if (states.enableInline) htmlText = htmlText.replace(inlineRegex, (_, latex) => renderMode(states, latex, false));
            if (states.enableSingleDollar) htmlText = htmlText.replace(singleDollarRegex, (_, latex) => renderMode(states, latex, false));

            const wrapper = document.createElement('div');
            wrapper.className = 'livelatex-overlay';
            wrapper.innerHTML = htmlText;
            wrapper.style.cssText = `white-space: pre-wrap; font-family: monospace; padding: 16px; background-color: transparent; color: inherit; overflow-x: auto;`;

            container.style.display = 'none';
            container.parentNode.insertBefore(wrapper, container.nextSibling);
        });

        const richContainers = getRenderContainers(states, hostname, siteToolsByHost);
        richContainers.forEach(container => {
            const treeWalker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    const parent = node.parentNode;
                    if (!parent || ['SCRIPT', 'STYLE'].includes(parent.tagName)) return NodeFilter.FILTER_REJECT;
                    if (parent.closest('.katex') || parent.closest('.livelatex-render-wrapper')) return NodeFilter.FILTER_REJECT;
                    if (parent.closest('#livelatex-site-panel')) return NodeFilter.FILTER_REJECT;
                    if (node.nodeValue.includes('\\') || node.nodeValue.includes('$')) return NodeFilter.FILTER_ACCEPT;
                    return NodeFilter.FILTER_SKIP;
                }
            });

            const nodesToProcess = [];
            let node;
            while ((node = treeWalker.nextNode())) nodesToProcess.push(node);

            nodesToProcess.forEach(textNode => {
                let text = textNode.nodeValue;
                let updatedText = text;
                const parent = textNode.parentNode;

                if (states.enableEq) {
                    updatedText = updatedText.replace(envRegex, (match) => {
                        const safeOriginal = match.replace(/"/g, '&quot;');
                        return `<span class="livelatex-render-wrapper" data-original="${safeOriginal}">${renderMode(states, match, true)}</span>`;
                    });
                }
                if (states.enableBlock) {
                    updatedText = updatedText.replace(blockRegex, (_, latex) =>
                        `<span class="livelatex-render-wrapper" data-original="\\[${latex.replace(/"/g, '&quot;')}\\]">${renderMode(states, latex, true)}</span>`
                    );
                }
                if (states.enableDoubleDollar) {
                    updatedText = updatedText.replace(doubleDollarRegex, (_, latex) =>
                        `<span class="livelatex-render-wrapper" data-original="$$${latex.replace(/"/g, '&quot;')}$$">${renderMode(states, latex, true)}</span>`
                    );
                }
                if (states.enableInline) {
                    updatedText = updatedText.replace(inlineRegex, (_, latex) =>
                        `<span class="livelatex-render-wrapper" data-original="\\(${latex.replace(/"/g, '&quot;')}\\)">${renderMode(states, latex, false)}</span>`
                    );
                }
                if (states.enableSingleDollar) {
                    updatedText = updatedText.replace(singleDollarRegex, (match, latex, offset, string) => {
                        const doubleDollarBefore = string.lastIndexOf('$$', offset);
                        const doubleDollarAfter = string.indexOf('$$', offset + match.length);
                        if (doubleDollarBefore !== -1 && doubleDollarAfter !== -1 && doubleDollarBefore < offset && doubleDollarAfter > offset) return match;
                        const before = string.slice(0, offset);
                        const after = string.slice(offset + match.length);
                        if (/[.!?]\s*$/.test(before) || /^\s*[.!?]/.test(after)) return match;

                        return `<span class="livelatex-render-wrapper" data-original="${match.replace(/"/g, '&quot;')}">${renderMode(states, latex, false)}</span>`;
                    });
                }

                if (updatedText !== text) {
                    const wrapper = document.createElement("span");
                    wrapper.innerHTML = updatedText;
                    parent.replaceChild(wrapper, textNode);
                }
            });
        });
    }

    function derenderLaTeX() {
        document.querySelectorAll('.livelatex-render-wrapper').forEach((element) => {
            const originalContent = element.getAttribute('data-original');
            if (originalContent) {
                element.replaceWith(document.createTextNode(originalContent));
            }
        });

        document.querySelectorAll('.livelatex-overlay').forEach(overlay => {
            const originalContainer = overlay.previousElementSibling;
            if (originalContainer) {
                originalContainer.style.display = '';
            }
            overlay.remove();
        });
    }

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

    function getBaseStorageDefaults() {
        return {
            enableEq: true,
            enableBlock: true,
            enableInline: true,
            enableDoubleDollar: true,
            enableSingleDollar: true,
            enableProse: true,
            isGlobalEnabled: true,
            universalEnabled: false,
            showSiteToolsPanel: true,
            scanIntervalMs: 800,
            activateChatgptCss: true,
            activateGeminiCss: true,
            activateClaudeCss: true,
            activateDeepseekCss: true,
            siteToolsByHost: mergeSiteToolsByHost(null),
            customMacros: { ...DEFAULT_MACROS }
        };
    }

    function shouldRender(states) {
        if (!states.isGlobalEnabled) return false;
        return states.enableEq || states.enableBlock || states.enableInline ||
            states.enableDoubleDollar || states.enableSingleDollar || states.enableProse;
    }

    function getLatexScanInterval(states, hostname) {
        const tools = getSiteTools(hostname, states.siteToolsByHost);
        return Math.max(500, tools.latex.scanIntervalMs || states.scanIntervalMs || 800);
    }

    function startRuntime(options = {}) {
        const { applyOptionalCss, onStatesLoaded } = options;
        let states = getBaseStorageDefaults();
        let intervalId = null;
        let observer = null;
        let migrationDone = false;

        function injectFixNumberingStyle() {
            if (document.getElementById('livelatex-fix-numbering')) return;
            const fixNumberingStyle = document.createElement('style');
            fixNumberingStyle.id = 'livelatex-fix-numbering';
            fixNumberingStyle.textContent = `
              body { counter-reset: katexEqnNo 0; }
              .katex-display { counter-reset: none !important; }
            `;
            document.head.appendChild(fixNumberingStyle);
        }

        function runRender() {
            if (!shouldRender(states)) return;
            states.siteToolsByHost = mergeSiteToolsByHost(states.siteToolsByHost);
            renderLaTeX(states, location.hostname, states.siteToolsByHost);
        }

        function restartInterval() {
            if (intervalId) clearInterval(intervalId);
            intervalId = setInterval(runRender, getLatexScanInterval(states, location.hostname));
        }

        function startObserver() {
            if (observer) observer.disconnect();
            observer = new MutationObserver(() => runRender());
            observer.observe(document.documentElement, { childList: true, subtree: true });
        }

        function syncPanel() {
            if (!window.LiveLatexSitePanel) return;
            if (states.universalEnabled && window.LiveLatexRuntime) {
                window.LiveLatexSitePanel.ensurePanel(() => window.LiveLatexRuntime.getStates());
            } else {
                window.LiveLatexSitePanel.syncVisibility(states);
            }
        }

        function applyMigration(result) {
            const migrated = migrateToSiteToolsByHost(result);
            states = { ...states, ...result };
            states.siteToolsByHost = migrated;

            if (!result.siteToolsByHost && !migrationDone) {
                migrationDone = true;
                chrome.storage.local.set({ siteToolsByHost: migrated });
            }
        }

        chrome.storage.local.get({
            ...getBaseStorageDefaults(),
            siteProfiles: DEFAULT_SITE_PROFILES,
            qualityColorizerSettings: null,
        }, (result) => {
            applyMigration(result);
            states.customMacros = mergeMacros(result.customMacros);
            injectFixNumberingStyle();
            if (applyOptionalCss) applyOptionalCss(states);
            if (onStatesLoaded) onStatesLoaded(states);
            syncPanel();
            runRender();
            restartInterval();
            startObserver();

            window.LiveLatexRuntime = {
                getStates: () => states,
                runRender,
                derender: derenderLaTeX
            };
        });

        chrome.storage.onChanged.addListener((changes) => {
            for (let key in changes) {
                if (key in states || key === 'siteToolsByHost') {
                    states[key] = changes[key].newValue;
                }
            }
            if (changes.siteToolsByHost) {
                states.siteToolsByHost = mergeSiteToolsByHost(states.siteToolsByHost);
            }
            if (changes.customMacros) {
                states.customMacros = mergeMacros(changes.customMacros.newValue);
            }

            if (changes.activateChatgptCss || changes.activateGeminiCss ||
                changes.activateClaudeCss || changes.activateDeepseekCss) {
                if (applyOptionalCss) applyOptionalCss(states);
            }

            if (changes.isGlobalEnabled && changes.isGlobalEnabled.newValue === false) {
                derenderLaTeX();
            } else if (changes.customMacros || changes.siteToolsByHost) {
                derenderLaTeX();
            }

            if (changes.universalEnabled || changes.showSiteToolsPanel) syncPanel();
            if (changes.siteToolsByHost || changes.scanIntervalMs) restartInterval();
            syncPanel();
            runRender();
        });

        chrome.runtime.onMessage.addListener((request) => {
            if (request.action === "DERENDER") derenderLaTeX();
            if (request.action === "RERENDER") {
                derenderLaTeX();
                runRender();
            }
        });

        return {
            getStates: () => states,
            runRender,
            derender: derenderLaTeX
        };
    }

    window.LiveLatexEngine = {
        DEFAULT_SITE_TOOLS,
        DEFAULT_COLORIZER,
        DEFAULT_SITE_PROFILES,
        mergeSiteToolsByHost,
        getSiteTools,
        migrateToSiteToolsByHost,
        mergeSiteProfiles,
        getSelectorForHost,
        getRenderContainers,
        renderLaTeX,
        derenderLaTeX,
        getBaseStorageDefaults,
        shouldRender,
        startRuntime
    };
})();
