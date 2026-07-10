(() => {
    'use strict';

    const PANEL_ID = 'livelatex-site-panel';
    const DEFAULT_OFFSET_RIGHT = 50;
    const DEFAULT_OFFSET_BOTTOM = 50;
    const QC = () => window.LiveLatexQualityColorizer;
    const ENGINE = () => window.LiveLatexEngine;

    const TOOLTIPS = {
        latexSelector: 'Waar LaTeX rendert. Voorbeeld: article, .markdown, message-content',
        latexScan: 'Hoe vaak opnieuw scannen. Voorbeeld: 800 (= 0,8 sec)',
        linkSelector: 'Welke links kleuren. Voorbeeld: a of a.torrent-link',
        unfoldSelector: 'Klik folded headers open. Voorbeeld: div.sp-head.folded.clickable',
        linkColor: 'Kleur voor onbezochte links. Voorbeeld: #8ab4f8 (lichtblauw)',
        visitedLinkColor: 'Kleur voor bezochte links. Voorbeeld: #c58af9 (paars)',
        baseHue: 'Gradient start. Voorbeeld: 300 (magenta)',
        endHue: 'Gradient eind. Voorbeeld: 120 (groen)',
        saturation: 'Verzadiging gradient. Voorbeeld: 100',
        lightness: 'Helderheid gradient. Voorbeeld: 72',
        colorizerScan: 'Hoe vaak links opnieuw kleuren. Voorbeeld: 3000',
        hideTerms: 'Verberg links met term. Voorbeeld: CAM, TS, DVD, 480p',
        pulseTerms: 'Rainbow animatie. Voorbeeld: 4K, REMUX, BluRay, 2026',
        extraTerms: 'Gekleurde termen. Voorbeeld: 1080p, x265, PROPER, Atmos',
    };

    function injectPanelStyle() {
        let style = document.getElementById('livelatex-site-panel-style');
        if (!style) {
            style = document.createElement('style');
            style.id = 'livelatex-site-panel-style';
            document.head.appendChild(style);
        }
        style.textContent = `
      #livelatex-site-panel {
        position: fixed; right: ${DEFAULT_OFFSET_RIGHT}px; bottom: ${DEFAULT_OFFSET_BOTTOM}px; z-index: 2147483647;
        font: 12px/1.35 system-ui, sans-serif;
        box-shadow: 0 12px 32px rgba(0,0,0,0.35);
      }
      #livelatex-site-panel.collapsed {
        width: 36px; height: 36px; overflow: visible;
        background: rgba(20, 20, 24, 0.94); color: white;
        border: 1px solid rgba(255,255,255,0.25); border-radius: 50%;
        padding: 0;
      }
      #livelatex-site-panel.collapsed.livelatex-active-glow {
        animation: livelatexFabPulse 2s ease-in-out infinite;
        border-color: rgba(138, 180, 248, 0.65);
      }
      #livelatex-site-panel.collapsed.livelatex-active-glow::before {
        content: '';
        position: absolute; z-index: 0;
        inset: -8px;
        border-radius: 50%;
        border: 2px solid rgba(138, 180, 248, 0.9);
        box-shadow: 0 0 16px rgba(138, 180, 248, 0.7), 0 0 32px rgba(138, 180, 248, 0.35);
        animation: livelatexFabRing 2s ease-in-out infinite;
        pointer-events: none;
      }
      #livelatex-site-panel.collapsed.livelatex-glow-intro::after {
        content: '';
        position: absolute; z-index: 0;
        inset: -10px;
        border-radius: 50%;
        border: 3px solid rgba(138, 180, 248, 0.95);
        animation: livelatexFabIntro 1.1s ease-out 3;
        pointer-events: none;
      }
      #livelatex-site-panel.collapsed .livelatex-panel-handle { position: relative; z-index: 1; }
      @keyframes livelatexFabPulse {
        0%, 100% { box-shadow: 0 0 12px rgba(138, 180, 248, 0.45), 0 0 24px rgba(138, 180, 248, 0.2); }
        50% { box-shadow: 0 0 24px rgba(138, 180, 248, 0.85), 0 0 40px rgba(138, 180, 248, 0.4); }
      }
      @keyframes livelatexFabRing {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.18); opacity: 0.45; }
      }
      @keyframes livelatexFabIntro {
        0% { transform: scale(0.9); opacity: 1; }
        100% { transform: scale(1.65); opacity: 0; }
      }
      #livelatex-site-panel.collapsed .livelatex-panel-body { display: none; }
      #livelatex-site-panel:not(.collapsed) {
        width: 310px; max-height: 72vh; overflow: auto;
        background: rgba(20, 20, 24, 0.94); color: white;
        border: 1px solid rgba(255,255,255,0.25); border-radius: 12px;
        padding: 12px;
      }
      #livelatex-site-panel.collapsed .livelatex-handle-label { display: none; }
      #livelatex-site-panel:not(.collapsed) .livelatex-handle-icon { display: none; }
      #livelatex-site-panel.collapsed .livelatex-panel-handle {
        width: 36px; height: 36px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        cursor: grab; font-size: 16px; user-select: none;
      }
      #livelatex-site-panel.collapsed .livelatex-panel-handle:active { cursor: grabbing; }
      #livelatex-site-panel:not(.collapsed) .livelatex-panel-handle {
        display: flex; justify-content: space-between; align-items: center;
        font-weight: 900; margin-bottom: 8px; cursor: grab; user-select: none;
      }
      #livelatex-site-panel:not(.collapsed) .livelatex-panel-handle:active { cursor: grabbing; }
      #livelatex-site-panel input, #livelatex-site-panel textarea {
        box-sizing: border-box; width: 100%; margin: 4px 0 8px; padding: 6px;
        border-radius: 6px; border: 1px solid rgba(255,255,255,0.25);
        background: rgba(255,255,255,0.08); color: white; font: inherit;
      }
      #livelatex-site-panel input[type="color"] {
        height: 32px; padding: 2px; cursor: pointer;
      }
      #livelatex-site-panel textarea { min-height: 48px; resize: vertical; }
      #livelatex-site-panel button {
        margin: 3px 4px 3px 0; padding: 6px 8px; border: 0; border-radius: 7px;
        background: hsl(217, 80%, 55%); color: white; font-weight: 700; cursor: pointer;
      }
      #livelatex-site-panel button.secondary { background: hsl(220, 15%, 35%); }
      #livelatex-site-panel label.ll-field-label {
        display: flex; align-items: center; gap: 6px;
        opacity: 0.9; font-weight: 700; margin-top: 2px;
      }
      #livelatex-site-panel .ll-tip-icon {
        flex-shrink: 0; width: 14px; height: 14px; border-radius: 50%;
        background: rgba(138, 180, 248, 0.22); color: #8ab4f8;
        font-size: 10px; font-weight: 900; line-height: 1;
        display: inline-flex; align-items: center; justify-content: center;
        cursor: help;
      }
      #livelatex-site-panel [data-tip] { cursor: help; }
      #livelatex-site-panel input[data-tip], #livelatex-site-panel textarea[data-tip] { cursor: text; }
      #livelatex-tooltip {
        display: none; position: fixed; z-index: 2147483647;
        max-width: min(280px, calc(100vw - 16px));
        padding: 8px 10px; background: rgba(12, 12, 18, 0.98); color: #e8eaed;
        border: 1px solid rgba(138, 180, 248, 0.55); border-radius: 8px;
        font: 11px/1.45 system-ui, sans-serif; box-shadow: 0 8px 28px rgba(0,0,0,0.5);
        pointer-events: none;
      }
      #livelatex-site-panel .livelatex-host-label { font-size: 11px; opacity: 0.75; margin-bottom: 6px; }
      #livelatex-site-panel .panel-section { border-top: 1px solid rgba(255,255,255,0.15); margin-top: 10px; padding-top: 10px; }
      #livelatex-site-panel .panel-section-title { font-weight: 900; margin-bottom: 8px; color: hsl(300, 80%, 75%); }
      #livelatex-site-panel .panel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
      #livelatex-site-panel .color-row { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    `;
    }

    function isDragPositioned(panel) {
        return panel.style.left !== '' && panel.style.top !== '';
    }

    function applyDefaultPosition(panel) {
        panel.style.left = '';
        panel.style.top = '';
        panel.style.right = `${DEFAULT_OFFSET_RIGHT}px`;
        panel.style.bottom = `${DEFAULT_OFFSET_BOTTOM}px`;
    }

    function syncPanelPosition(panel) {
        if (!panel) return;
        if (isDragPositioned(panel)) {
            ensureInViewport(panel);
            return;
        }
        applyDefaultPosition(panel);
    }

    function getCurrentTools(states) {
        return ENGINE().getSiteTools(location.hostname, states.siteToolsByHost);
    }

    function readPanelValues() {
        const qc = QC();
        return {
            latex: {
                selector: document.getElementById('livelatex-selector').value.trim(),
                scanIntervalMs: Number(document.getElementById('livelatex-scan-interval').value) || 800,
            },
            colorizer: {
                selector: document.getElementById('vam-selector').value.trim() || 'a',
                autoUnfoldSelector: document.getElementById('vam-unfold-selector').value.trim(),
                linkColor: document.getElementById('vam-link-color').value,
                visitedLinkColor: document.getElementById('vam-visited-color').value,
                baseHue: Number(document.getElementById('vam-base-hue').value),
                endHue: Number(document.getElementById('vam-end-hue').value),
                saturation: Number(document.getElementById('vam-saturation').value),
                lightness: Number(document.getElementById('vam-lightness').value),
                scanIntervalMs: Number(document.getElementById('vam-scan-interval').value) || 3000,
                hideTerms: qc.parseTerms(document.getElementById('vam-hide-terms').value),
                pulseTerms: qc.parseTerms(document.getElementById('vam-pulse-terms').value),
                extraTerms: qc.parseTerms(document.getElementById('vam-extra-terms').value),
            },
        };
    }

    function saveHostProfile(getStates) {
        const values = readPanelValues();
        if (!values.latex.selector) return;

        const hostname = location.hostname;
        chrome.storage.local.get({ siteToolsByHost: {} }, result => {
            const merged = ENGINE().mergeSiteToolsByHost(result.siteToolsByHost);
            merged[hostname] = values;
            chrome.storage.local.set({ siteToolsByHost: merged }, () => {
                const qc = QC();
                if (qc) qc.start(values.colorizer);
                triggerRerender();
            });
        });
    }

    function resetHostProfile(getStates) {
        const hostname = location.hostname;
        const qc = QC();
        if (qc) {
            qc.resetHostDefaults(hostname, () => {
                syncFields(getStates());
                triggerRerender();
            });
        }
    }

    function escAttr(s) {
        return String(s).replace(/"/g, '&quot;');
    }

    function tipLabel(text, tipKey) {
        const tip = TOOLTIPS[tipKey];
        return `<label class="ll-field-label" data-tip="${escAttr(tip)}"><span>${text}</span><span class="ll-tip-icon">?</span></label>`;
    }

    function tipAttr(tipKey) {
        return `data-tip="${escAttr(TOOLTIPS[tipKey])}"`;
    }

    function setupTooltips(root) {
        let tip = document.getElementById('livelatex-tooltip');
        if (!tip) {
            tip = document.createElement('div');
            tip.id = 'livelatex-tooltip';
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

    function buildPanelHtml(states, tools) {
        const t = tools || getCurrentTools(states);
        const latex = t.latex;
        const s = t.colorizer;
        return `
      <div class="livelatex-panel-handle" title="LiveLatex Site Tools">
        <span class="livelatex-handle-label">LiveLatex Site Tools</span>
        <span class="livelatex-handle-icon">⚙️</span>
      </div>
      <div class="livelatex-panel-body">
        <div class="livelatex-host-label">${location.hostname}</div>

        <div class="panel-section-title">LaTeX containers</div>
        ${tipLabel('CSS selector', 'latexSelector')}
        <input id="livelatex-selector" value="${escAttr(latex.selector)}" ${tipAttr('latexSelector')}>
        ${tipLabel('Scan interval ms', 'latexScan')}
        <input id="livelatex-scan-interval" type="number" min="500" value="${latex.scanIntervalMs || 800}" ${tipAttr('latexScan')}>
        <button id="livelatex-apply" type="button">Apply LaTeX</button>
        <button id="livelatex-rerender" class="secondary" type="button">Re-render</button>
        <button id="livelatex-reset-profile" class="secondary" type="button">Reset default</button>

        <div class="panel-section">
          <div class="panel-section-title">Quality Colorizer</div>
          ${tipLabel('Link selector', 'linkSelector')}
          <input id="vam-selector" value="${escAttr(s.selector || 'a')}" ${tipAttr('linkSelector')}>
          ${tipLabel('Auto-open selector', 'unfoldSelector')}
          <input id="vam-unfold-selector" value="${escAttr(s.autoUnfoldSelector || '')}" ${tipAttr('unfoldSelector')}>
          <div class="color-row">
            <div>
              ${tipLabel('Link color', 'linkColor')}
              <input id="vam-link-color" type="color" value="${escAttr(s.linkColor || '#8ab4f8')}" ${tipAttr('linkColor')}>
            </div>
            <div>
              ${tipLabel('Visited link color', 'visitedLinkColor')}
              <input id="vam-visited-color" type="color" value="${escAttr(s.visitedLinkColor || '#c58af9')}" ${tipAttr('visitedLinkColor')}>
            </div>
          </div>
          <div class="panel-grid">
            <div>${tipLabel('Start hue', 'baseHue')}<input id="vam-base-hue" type="number" value="${s.baseHue}" ${tipAttr('baseHue')}></div>
            <div>${tipLabel('End hue', 'endHue')}<input id="vam-end-hue" type="number" value="${s.endHue}" ${tipAttr('endHue')}></div>
            <div>${tipLabel('Saturation', 'saturation')}<input id="vam-saturation" type="number" value="${s.saturation}" ${tipAttr('saturation')}></div>
            <div>${tipLabel('Lightness', 'lightness')}<input id="vam-lightness" type="number" value="${s.lightness}" ${tipAttr('lightness')}></div>
          </div>
          ${tipLabel('Colorizer scan ms', 'colorizerScan')}
          <input id="vam-scan-interval" type="number" min="500" value="${s.scanIntervalMs || 3000}" ${tipAttr('colorizerScan')}>
          ${tipLabel('Hide terms (comma sep.)', 'hideTerms')}
          <textarea id="vam-hide-terms" ${tipAttr('hideTerms')}>${(s.hideTerms || []).join(', ')}</textarea>
          ${tipLabel('Rainbow pulse terms', 'pulseTerms')}
          <textarea id="vam-pulse-terms" ${tipAttr('pulseTerms')}>${(s.pulseTerms || []).join(', ')}</textarea>
          ${tipLabel('Extra color terms', 'extraTerms')}
          <textarea id="vam-extra-terms" ${tipAttr('extraTerms')}>${(s.extraTerms || []).join(', ')}</textarea>
          <button id="vam-save-settings" type="button">Apply Colorizer</button>
          <button id="vam-recolor-now" class="secondary" type="button">Recolor now</button>
        </div>
      </div>`;
    }

    function resetToDefaultPosition(panel) {
        applyDefaultPosition(panel);
    }

    function isPanelInViewport(panel) {
        const rect = panel.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;
        const margin = 12;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        return cx >= margin && cx <= window.innerWidth - margin
            && cy >= margin && cy <= window.innerHeight - margin;
    }

    function ensureInViewport(panel) {
        if (!panel || panel.style.display === 'none') return;
        if (!isPanelInViewport(panel)) {
            resetToDefaultPosition(panel);
            return;
        }
        const usesExplicitPos = panel.style.left !== '' && panel.style.top !== '';
        if (!usesExplicitPos) return;
        const rect = panel.getBoundingClientRect();
        const clamped = clampPosition(rect.left, rect.top, rect.width, rect.height);
        panel.style.left = `${clamped.left}px`;
        panel.style.top = `${clamped.top}px`;
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
    }

    function getAnchorCorner(panel) {
        const rect = panel.getBoundingClientRect();
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const px = rect.left + rect.width / 2;
        const py = rect.top + rect.height / 2;
        return {
            right: px >= cx,
            bottom: py >= cy,
        };
    }

    function anchorPointFromRect(rect, anchor) {
        return {
            x: anchor.right ? rect.right : rect.left,
            y: anchor.bottom ? rect.bottom : rect.top,
        };
    }

    function clampPosition(left, top, width, height) {
        const maxLeft = Math.max(0, window.innerWidth - width);
        const maxTop = Math.max(0, window.innerHeight - height);
        return {
            left: Math.min(Math.max(0, left), maxLeft),
            top: Math.min(Math.max(0, top), maxTop),
        };
    }

    function applyAnchorPosition(panel, anchor, point) {
        const rect = panel.getBoundingClientRect();
        const left = anchor.right ? point.x - rect.width : point.x;
        const top = anchor.bottom ? point.y - rect.height : point.y;
        const clamped = clampPosition(left, top, rect.width, rect.height);
        panel.style.left = `${clamped.left}px`;
        panel.style.top = `${clamped.top}px`;
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
    }

    let glowIntroTimer = null;

    function pulseGlowIntro(panel) {
        if (!panel) return;
        panel.classList.add('livelatex-glow-intro');
        if (glowIntroTimer) clearTimeout(glowIntroTimer);
        glowIntroTimer = setTimeout(() => {
            panel.classList.remove('livelatex-glow-intro');
            glowIntroTimer = null;
        }, 3600);
    }

    function updateGlow(panel, states, options = {}) {
        if (!panel) return;
        const s = states || (window.LiveLatexRuntime && window.LiveLatexRuntime.getStates());
        const active = s && s.isGlobalEnabled && s.universalEnabled && s.showSiteToolsPanel !== false;
        const shouldGlow = active && panel.classList.contains('collapsed') && panel.style.display !== 'none';
        panel.classList.toggle('livelatex-active-glow', shouldGlow);
        if (!shouldGlow) panel.classList.remove('livelatex-glow-intro');
        if (options.intro && shouldGlow) pulseGlowIntro(panel);
    }

    function toggleCollapsed(panel, getStates) {
        const rect = panel.getBoundingClientRect();
        const anchor = getAnchorCorner(panel);
        const point = anchorPointFromRect(rect, anchor);

        panel.classList.toggle('collapsed');
        applyAnchorPosition(panel, anchor, point);
        ensureInViewport(panel);
        updateGlow(panel, getStates ? getStates() : null);
    }

    function setupDrag(panel, getStates) {
        const handle = panel.querySelector('.livelatex-panel-handle');
        if (!handle || handle.dataset.dragWired) return;
        handle.dataset.dragWired = 'true';

        let dragging = false;
        let moved = false;
        let startX = 0;
        let startY = 0;
        let startLeft = 0;
        let startTop = 0;

        function clampPanelPosition(left, top) {
            const rect = panel.getBoundingClientRect();
            return clampPosition(left, top, rect.width, rect.height);
        }

        function setPosition(left, top) {
            const clamped = clampPanelPosition(left, top);
            panel.style.left = `${clamped.left}px`;
            panel.style.top = `${clamped.top}px`;
            panel.style.right = 'auto';
            panel.style.bottom = 'auto';
        }

        handle.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            dragging = true;
            moved = false;
            startX = e.clientX;
            startY = e.clientY;
            const rect = panel.getBoundingClientRect();
            startLeft = rect.left;
            startTop = rect.top;
            e.preventDefault();
        });

        window.addEventListener('mousemove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
            setPosition(startLeft + dx, startTop + dy);
        });

        window.addEventListener('mouseup', () => {
            if (!dragging) return;
            dragging = false;
            if (!moved) {
                toggleCollapsed(panel, getStates);
            } else {
                ensureInViewport(panel);
            }
        });

        if (!panel.dataset.resizeWired) {
            panel.dataset.resizeWired = 'true';
            window.addEventListener('resize', () => ensureInViewport(panel));
        }
    }

    function wirePanelEvents(getStates) {
        document.getElementById('livelatex-apply').addEventListener('click', () => saveHostProfile(getStates));
        document.getElementById('livelatex-rerender').addEventListener('click', triggerRerender);
        document.getElementById('livelatex-reset-profile').addEventListener('click', () => resetHostProfile(getStates));
        document.getElementById('vam-save-settings').addEventListener('click', () => saveHostProfile(getStates));

        document.getElementById('vam-recolor-now').addEventListener('click', () => {
            const qc = QC();
            if (qc) { qc.resetLinks(); qc.colorizeAll(); }
        });
    }

    function syncColorizerFields(s) {
        const map = {
            'vam-selector': s.selector,
            'vam-unfold-selector': s.autoUnfoldSelector,
            'vam-link-color': s.linkColor || '#8ab4f8',
            'vam-visited-color': s.visitedLinkColor || '#c58af9',
            'vam-base-hue': s.baseHue,
            'vam-end-hue': s.endHue,
            'vam-saturation': s.saturation,
            'vam-lightness': s.lightness,
            'vam-scan-interval': s.scanIntervalMs,
            'vam-hide-terms': (s.hideTerms || []).join(', '),
            'vam-pulse-terms': (s.pulseTerms || []).join(', '),
            'vam-extra-terms': (s.extraTerms || []).join(', '),
        };
        for (const [id, val] of Object.entries(map)) {
            const el = document.getElementById(id);
            if (el) el.value = val;
        }
    }

    function createPanel(getStates) {
        injectPanelStyle();
        if (document.getElementById(PANEL_ID)) return;

        const states = getStates();
        const tools = getCurrentTools(states);
        const panel = document.createElement('div');
        panel.id = PANEL_ID;
        panel.className = 'collapsed';
        panel.innerHTML = buildPanelHtml(states, tools);
        document.body.appendChild(panel);
        wirePanelEvents(getStates);
        setupDrag(panel, getStates);
        setupTooltips(panel);
        applyDefaultPosition(panel);
        ensureInViewport(panel);
        updateGlow(panel, states, { intro: true });
    }

    function triggerRerender() {
        if (window.LiveLatexRuntime) {
            window.LiveLatexRuntime.derender();
            window.LiveLatexRuntime.runRender();
        }
    }

    function syncVisibility(states, options = {}) {
        const panel = document.getElementById(PANEL_ID);
        if (!panel) return;
        const wasHidden = panel.style.display === 'none';
        const visible = states.isGlobalEnabled && states.universalEnabled && states.showSiteToolsPanel !== false;
        panel.style.display = visible ? '' : 'none';
        if (visible) ensureInViewport(panel);
        updateGlow(panel, states, { intro: options.intro || (wasHidden && visible) });
    }

    function syncFields(states) {
        const tools = getCurrentTools(states);
        const selectorInput = document.getElementById('livelatex-selector');
        const intervalInput = document.getElementById('livelatex-scan-interval');
        if (selectorInput) selectorInput.value = tools.latex.selector;
        if (intervalInput) intervalInput.value = tools.latex.scanIntervalMs || 800;
        syncColorizerFields(tools.colorizer);
    }

    function ensurePanel(getStates) {
        injectPanelStyle();
        if (!document.getElementById(PANEL_ID)) createPanel(getStates);
        const panel = document.getElementById(PANEL_ID);
        syncPanelPosition(panel);
        syncVisibility(getStates());
        syncFields(getStates());
    }

    window.LiveLatexSitePanel = {
        createPanel,
        ensurePanel,
        syncVisibility,
        syncFields,
        pulseGlowIntro: () => {
            const panel = document.getElementById(PANEL_ID);
            if (panel) pulseGlowIntro(panel);
        },
        resetPosition: () => {
            const panel = document.getElementById(PANEL_ID);
            if (panel) {
                panel.classList.add('collapsed');
                resetToDefaultPosition(panel);
                ensureInViewport(panel);
            }
        },
    };

    injectPanelStyle();
    const existingPanel = document.getElementById(PANEL_ID);
    if (existingPanel) syncPanelPosition(existingPanel);
})();
