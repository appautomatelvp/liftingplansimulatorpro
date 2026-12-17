// @purpose: Quản lý menu dropdown thanh trên, nút HUD mở rộng, checkbox hiển thị 3D và 4 nút bật/tắt nhanh (Quick Toggles)
export function bindTopDropdownsAndToggles(syncDisplayOptionsUI, deps) {
    const {
        state, cargoRootGroup, spreaderRootGroup, applyCADFeatureEdges,
        toggleLeftPanel, openRightDrawer, applyLang
    } = deps;

    const allDropdowns = [
        { menuId: 'menu-camera', btnId: 'btn-menu-camera', panelId: 'dropdown-panel-camera', arrowId: 'arrow-camera-menu' },
        { menuId: 'menu-display', btnId: 'btn-display-options', panelId: 'display-options-popover', arrowId: 'arrow-display-options' },
        { menuId: 'menu-gfx', btnId: 'btn-toggle-gfx', panelId: 'gfx-menu-popover', arrowId: 'arrow-gfx-menu' },
        { menuId: 'menu-docs', btnId: 'btn-menu-docs', panelId: 'dropdown-panel-docs', arrowId: 'arrow-docs-menu' },
        { menuId: 'menu-system', btnId: 'btn-menu-system', panelId: 'dropdown-panel-system', arrowId: 'arrow-system-menu' }
    ];

    function closeAllTopDropdowns() {
        allDropdowns.forEach(d => {
            const panel = document.getElementById(d.panelId);
            if (panel) {
                panel.classList.add('hidden');
                panel.classList.remove('open');
            }
            const wrap = document.getElementById(d.menuId);
            if (wrap) wrap.classList.remove('open');
            const btn = document.getElementById(d.btnId);
            if (btn) btn.setAttribute('aria-expanded', 'false');
            if (d.arrowId) {
                const arrow = document.getElementById(d.arrowId);
                if (arrow) arrow.style.transform = 'rotate(0deg)';
            }
        });
    }
    if (window.UI?.layout) {
        window.UI.layout.closeAllMenus = closeAllTopDropdowns;
    }

    allDropdowns.forEach(d => {
        const btn = document.getElementById(d.btnId);
        const panel = document.getElementById(d.panelId);
        const wrap = document.getElementById(d.menuId);
        if (btn && panel) {
            btn.setAttribute('aria-haspopup', 'true');
            btn.setAttribute('aria-expanded', 'false');
            panel.addEventListener('click', (e) => e.stopPropagation());
            panel.addEventListener('pointerdown', (e) => e.stopPropagation());

            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isCurrentlyHidden = panel.classList.contains('hidden');
                closeAllTopDropdowns();
                if (isCurrentlyHidden) {
                    panel.classList.remove('hidden');
                    panel.classList.add('open');
                    if (wrap) wrap.classList.add('open');
                    btn.setAttribute('aria-expanded', 'true');
                    panel.style.zIndex = 'var(--z-popover)';
                    if (d.arrowId) {
                        const arrow = document.getElementById(d.arrowId);
                        if (arrow) arrow.style.transform = 'rotate(180deg)';
                    }
                    const rect = btn.getBoundingClientRect();
                    const pWidth = panel.offsetWidth || 280;
                    let safeLeft = rect.left;
                    if (safeLeft + pWidth > window.innerWidth - 16) {
                        safeLeft = Math.max(12, window.innerWidth - pWidth - 16);
                    }
                    if (safeLeft < 12) safeLeft = 12;
                    panel.style.position = 'fixed';
                    panel.style.top = `${rect.bottom + 6}px`;
                    panel.style.left = `${safeLeft}px`;
                    panel.style.right = 'auto';
                }
            });
        }
    });

    ['btn-open-compliance', 'btn-open-liftplan', 'btn-open-plan-wizard', 'btn-quick-export-pdf', 'btn-open-3d-library', 'btn-open-user-guide', 'btn-system-user-guide', 'btn-open-visit-counter'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', () => closeAllTopDropdowns());
    });
    ['dropdown-panel-camera', 'dropdown-panel-docs', 'dropdown-panel-system'].forEach(pid => {
        document.getElementById(pid)?.addEventListener('click', (e) => {
            if (e.target?.closest?.('button') && !e.target.closest('[data-keep-menu-open]')) {
                queueMicrotask(() => closeAllTopDropdowns());
            }
        });
    });
    document.querySelectorAll('#dropdown-panel-camera .cam-btn').forEach(btn => {
        btn.addEventListener('click', () => closeAllTopDropdowns());
    });
    document.getElementById('btn-display-close')?.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllTopDropdowns();
    });
    document.getElementById('btn-close-gfx-popover')?.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllTopDropdowns();
    });
    window.addEventListener('click', () => closeAllTopDropdowns());

    const btnToggleHudExtra = document.getElementById('btn-toggle-hud-extra');
    if (btnToggleHudExtra) {
        btnToggleHudExtra.addEventListener('click', (e) => {
            e.stopPropagation();
            const extraItems = document.querySelectorAll('.hud-extra-stat');
            let isNowExpanded = false;
            extraItems.forEach(el => {
                el.classList.toggle('hidden');
                if (!el.classList.contains('hidden')) isNowExpanded = true;
            });
            btnToggleHudExtra.textContent = isNowExpanded ? '− Gọn Lại' : '+ Chi Tiết';
            btnToggleHudExtra.className = isNowExpanded
                ? 'shrink-0 px-1 py-0.5 rounded text-[8px] font-mono font-bold text-amber-300 bg-amber-950/80 border border-amber-500/60 transition'
                : 'shrink-0 px-1 py-0.5 rounded text-[8px] font-mono font-bold text-slate-400 hover:text-amber-300 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 transition';
        });
    }

    document.getElementById('btn-display-all')?.addEventListener('click', () => {
        Object.keys(state.displayOptions).forEach(k => { state.displayOptions[k] = k === 'showSlingAngleGizmo' ? 'always' : true; });
        syncDisplayOptionsUI();
    });
    document.getElementById('btn-display-none')?.addEventListener('click', () => {
        Object.keys(state.displayOptions).forEach(k => { state.displayOptions[k] = k === 'showSlingAngleGizmo' ? 'off' : false; });
        syncDisplayOptionsUI();
    });

    const bindChk = (id, key) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', () => {
                state.displayOptions[key] = el.checked;
                syncDisplayOptionsUI();
            });
        }
    };
    bindChk('chk-disp-forces', 'showForces');
    bindChk('chk-disp-angles', 'showSlingAngles');
    bindChk('chk-disp-ground', 'showGroundAngle');
    bindChk('chk-disp-hook', 'showHookLoad');
    bindChk('chk-disp-shackle', 'showShackleLoads');
    bindChk('chk-disp-lengths', 'showSlingLengths');
    bindChk('chk-disp-cog', 'showCoG');
    bindChk('chk-disp-vectors', 'showVectors');
    document.getElementById('chk-disp-angle-gizmo')?.addEventListener('change', (e) => {
        state.displayOptions.showSlingAngleGizmo = e.target.checked ? 'always' : 'off';
        syncDisplayOptionsUI();
    });
    bindChk('chk-disp-cad', 'showCADEdges');
    bindChk('chk-disp-hud', 'showHUD');
    bindChk('chk-disp-ruler', 'showRuler');

    const bindQt = (id, fn) => document.getElementById(id)?.addEventListener('click', (e) => { e.stopPropagation(); fn(); syncDisplayOptionsUI(); });
    bindQt('btn-qt-angle', () => { state.displayOptions.showSlingAngleGizmo = state.displayOptions.showSlingAngleGizmo === 'off' ? 'always' : 'off'; });
    bindQt('btn-qt-tension', () => { state.displayOptions.showForces = !state.displayOptions.showForces; });
    bindQt('btn-qt-ruler', () => { state.displayOptions.showRuler = !state.displayOptions.showRuler; });
    bindQt('btn-qt-cog', () => { state.displayOptions.showCoG = !(state.displayOptions.showCoG !== false); });

    document.getElementById('btn-toggle-cad-edges')?.addEventListener('click', () => {
        state.displayOptions.showCADEdges = !state.displayOptions.showCADEdges;
        if (state.displayOptions.showCADEdges && typeof applyCADFeatureEdges === 'function') {
            applyCADFeatureEdges(cargoRootGroup, false);
            applyCADFeatureEdges(spreaderRootGroup, false);
        }
        syncDisplayOptionsUI();
    });
    document.getElementById('btn-toggle-vectors')?.addEventListener('click', () => {
        const turnOn = !state.displayOptions.showVectors || !state.displayOptions.showForces;
        state.displayOptions.showVectors = turnOn;
        state.displayOptions.showForces = turnOn;
        syncDisplayOptionsUI();
    });
    document.getElementById('btn-toggle-lp-labels')?.addEventListener('click', () => {
        const cur = state.displayOptions.showForces || state.displayOptions.showSlingAngles;
        state.displayOptions.showForces = !cur;
        state.displayOptions.showSlingAngles = !cur;
        syncDisplayOptionsUI();
    });
    document.getElementById('btn-toggle-cog-label')?.addEventListener('click', () => {
        state.displayOptions.showCoG = !state.displayOptions.showCoG;
        syncDisplayOptionsUI();
    });
    document.getElementById('btn-hide-all-indicators')?.addEventListener('click', () => {
        const anyOn = Object.values(state.displayOptions).some(Boolean);
        Object.keys(state.displayOptions).forEach(k => { state.displayOptions[k] = !anyOn; });
        syncDisplayOptionsUI();
    });

    syncDisplayOptionsUI();
    toggleLeftPanel(true);
    openRightDrawer('rig');
    applyLang();
}
