// @purpose: Gắn sự kiện đồ họa HDRI/Dark Studio, âm thanh, ngôn ngữ, điều khiển Drawer/Panel và phím tắt 1-6/H/M/Esc
export function bindThemeGraphicsAndPanels(drawerState, deps) {
    const {
        GFX, state, MATS, getEnvManager, getSceneRenderer, getFloorMesh,
        simAudio, bindGearEditor, syncSoundButton, applyLang,
        toggleRightDrawer, openRightDrawer, closeRightDrawer,
        toggleLeftPanel, toggleRightPanel, syncSheetButtons,
        syncCableRest, holdCableLengths, syncRigFitButton,
        openGearEditor, restoreUserRigs, syncResetButtonState
    } = deps;

    bindGearEditor();
    const btnSound = document.getElementById('btn-sound-toggle');
    if (btnSound) {
        btnSound.addEventListener('click', () => {
            if (simAudio) {
                simAudio.toggleMute();
                syncSoundButton();
            }
        });
        syncSoundButton();
    }
    const langBtn = document.getElementById('btn-lang');
    if (langBtn) langBtn.addEventListener('click', () => {
        const api = (typeof window !== 'undefined' && window.SafeLift && window.SafeLift.i18n) ? window.SafeLift.i18n : null;
        if (api && typeof api.toggleLang === 'function') {
            state.lang = api.toggleLang();
        } else {
            state.lang = state.lang === 'vi' ? 'en' : 'vi';
        }
        applyLang();
    });

    // Photorealistic Graphics, HDRI Atmosphere & Quick Dark/Light Studio Theme Controls
    const syncQuickThemeButtons = ({ presetId, isLight }) => {
        const btnTop = document.getElementById('btn-quick-studio-theme');
        if (btnTop) { btnTop.textContent = isLight ? '☀️' : '🌙'; btnTop.classList.toggle('active', presetId === 'dark_studio' || isLight); }
        const btnPop = document.getElementById('btn-gfx-quick-theme');
        if (btnPop) btnPop.textContent = isLight ? '🌙 Chuyển về Dark Studio' : '☀️ Chuyển sang Light CAD Sheet';
        const sel = document.getElementById('sel-gfx-preset');
        if (sel && sel.value !== presetId) sel.value = presetId;
        window.__SAFELIFT_CONTRAST_UI__?.controller?.syncAutoContrast?.(presetId);
    };
    const studioThemeCtl = (GFX && GFX.createQuickStudioThemeController)
        ? GFX.createQuickStudioThemeController({
            getEnvManager: () => window.envManager || (typeof getEnvManager === 'function' ? getEnvManager() : null),
            getTechGrid: () => window._techGridFloor,
            getFloorMesh: () => (typeof getFloorMesh === 'function' ? getFloorMesh() : null),
            getQuayMaterial: () => MATS.quayConcrete,
            applyGroundFade: GFX.applyGroundHorizonFade,
            onModeChange: syncQuickThemeButtons
        }) : null;
    window._studioTheme = studioThemeCtl;

    const selGfxPreset = document.getElementById('sel-gfx-preset');
    if (selGfxPreset) {
        selGfxPreset.addEventListener('change', e => {
            const em = window.envManager || (typeof getEnvManager === 'function' ? getEnvManager() : null);
            if (em) em.applyPreset(e.target.value);
            if (studioThemeCtl) studioThemeCtl.syncFromPreset(e.target.value);
            window.__SAFELIFT_CONTRAST_UI__?.controller?.syncAutoContrast?.(e.target.value);
        });
    }
    ['btn-quick-studio-theme', 'btn-gfx-quick-theme'].forEach(id => {
        const el = document.getElementById(id);
        if (el && studioThemeCtl) el.addEventListener('click', () => studioThemeCtl.toggleDarkLight());
    });
    const selGfxQuality = document.getElementById('sel-gfx-quality');
    if (selGfxQuality) {
        selGfxQuality.addEventListener('change', e => {
            const sr = window.sceneRenderer || (typeof getSceneRenderer === 'function' ? getSceneRenderer() : null);
            if (sr) sr.setQuality(e.target.value);
        });
    }
    if (GFX && GFX.bindGraphicsToneControls) {
        GFX.bindGraphicsToneControls(() => window.sceneRenderer || (typeof getSceneRenderer === 'function' ? getSceneRenderer() : null));
    }
    const btnUploadHdri = document.getElementById('btn-upload-hdri');
    const inpHdri = document.getElementById('inp-custom-hdri');
    if (btnUploadHdri && inpHdri) {
        btnUploadHdri.addEventListener('click', () => inpHdri.click());
        inpHdri.addEventListener('change', async e => {
            const file = e.target.files && e.target.files[0];
            const em = window.envManager || (typeof getEnvManager === 'function' ? getEnvManager() : null);
            if (!file || !em) return;
            try {
                btnUploadHdri.textContent = '⏳ Nạp...';
                await em.loadHDREnvironment(file);
                btnUploadHdri.textContent = '✅ ' + file.name.slice(0, 8);
            } catch (err) {
                console.error('[Graphics] Failed to load custom HDRI:', err);
                alert('Lỗi nạp file HDRI/EXR: ' + (err.message || err));
                btnUploadHdri.textContent = '❌ Lỗi';
            }
        });
    }

    // Right-Side Drawer Navigation Buttons
    document.querySelectorAll('.drawer-nav-btn').forEach(btn => {
        btn.addEventListener('click', () => { toggleRightDrawer(btn.dataset.drawerTab); });
    });
    document.querySelectorAll('.drawer-inner-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => { openRightDrawer(btn.dataset.drawerTab); });
    });
    const btnCloseDrawer = document.getElementById('btn-close-drawer');
    if (btnCloseDrawer) {
        btnCloseDrawer.addEventListener('click', () => { closeRightDrawer(); });
    }
    const btnToggleDrawer = document.getElementById('btn-toggle-drawer');
    if (btnToggleDrawer) {
        btnToggleDrawer.addEventListener('click', () => {
            toggleRightDrawer((drawerState && drawerState.currentDrawerTab) || 'cargo');
        });
    }

    // 1. Panel Collapse & Fullscreen Clean View Buttons
    document.getElementById('btn-collapse-left').addEventListener('click', () => toggleLeftPanel());
    document.getElementById('btn-rig-fit').addEventListener('click', () => {
        state.rigFit = state.rigFit === 'auto' ? 'fixed' : 'auto';
        if (state.rigFit === 'auto') {
            state.holdCableLength = false;
            state.heldCableL0 = null;
            (state.gear.extraCables || []).forEach(ex => { ex.userSet = false; });
            syncCableRest(true);
        } else holdCableLengths();
        syncRigFitButton();
        const status = document.getElementById('sim-status-text');
        if (status) status.textContent = state.rigFit === 'auto'
            ? 'Chế độ Auto: đổi một kích thước thì cáp co giãn theo để vẫn lắp được.'
            : 'Chế độ cố định: chỉ đổi đúng món đang chọn. Chỗ không lắp được hiện thanh đỏ.';
    });
    document.getElementById('btn-gear-sheet').addEventListener('click', () => {
        if (!state.gear.selection.length) {
            const status = document.getElementById('sim-status-text');
            if (status) status.textContent = 'Bấm một sợi cáp, ma ní, dầm hoặc móc trên mô hình để mở thông số.';
            return;
        }
        openGearEditor();
    });
    document.getElementById('btn-toggle-hud').addEventListener('click', () => {
        document.body.classList.toggle('show-hud');
    });
    document.getElementById('btn-toggle-cam').addEventListener('click', () => {
        document.body.classList.toggle('show-cam');
    });
    syncRigFitButton();
    restoreUserRigs();
    document.getElementById('btn-collapse-right').addEventListener('click', () => toggleRightPanel());

    const btnFull = document.getElementById('btn-fullscreen-view');
    btnFull.addEventListener('click', () => {
        const gear = document.getElementById('gear-editor');
        const gearOpen = gear && gear.style.display !== 'none' && gear.style.display !== '';
        const any = !state.leftCollapsed || !state.rightCollapsed || gearOpen;
        if (any) {
            state.leftCollapsed = true;
            state.rightCollapsed = true;
            if (gear) gear.style.display = 'none';
            document.body.classList.remove('gear-editor-open');
            syncSheetButtons();
        } else toggleLeftPanel(false);
    });

    window.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
        if (window.UI?.layout?.shouldSuspend3DHotkeys()) {
            if (e.key === 'Escape' && window.UI.layout.handleEscape()) {
                e.preventDefault();
                return;
            }
            return;
        }
        if (e.key === 'Escape' && window.UI?.layout && window.UI.layout.handleEscape()) {
            e.preventDefault();
            return;
        }
        if (e.key === 'F1' || e.key === '1') { e.preventDefault(); toggleRightDrawer('crane'); }
        if (e.key === 'F2' || e.key === '2') { e.preventDefault(); toggleRightDrawer('rig'); }
        if (e.key === 'F3' || e.key === '3') { e.preventDefault(); toggleRightDrawer('gear'); }
        if (e.key === 'F4' || e.key === '4') { e.preventDefault(); toggleRightDrawer('cargo'); }
        if (e.key === 'F5' || e.key === '5') { e.preventDefault(); toggleRightDrawer('lugs'); }
        if (e.key === 'F6' || e.key === '6') { e.preventDefault(); toggleRightDrawer('site'); }
        if (e.key === 'h' || e.key === 'H') btnFull.click();
        if (e.key === 'm' || e.key === 'M') {
            if (simAudio) {
                simAudio.toggleMute();
                syncSoundButton();
            }
        }
    });
    syncResetButtonState();
}
