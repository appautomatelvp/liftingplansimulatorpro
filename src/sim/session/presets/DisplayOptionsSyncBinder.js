// @purpose: Đồng bộ tùy chọn hiển thị kỹ thuật 3D (lực, góc, CAD edges, CoG, thước, HUD) và lưu localStorage
export function createSyncDisplayOptionsUI(deps) {
    const {
        state, scene, cargoRootGroup, spreaderRootGroup, applyCADFeatureEdges,
        getCargoGroundAngleGroup, updateCargoGroundAngleIndicator3D,
        getCogIndicatorGroup, getPlumbLineMesh
    } = deps;

    const syncDisplayOptionsUI = () => {
        const dOpt = state.displayOptions;
        if (!dOpt) return;

        const setChk = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.checked = Boolean(val);
        };

        setChk('chk-disp-forces', dOpt.showForces);
        setChk('chk-disp-angles', dOpt.showSlingAngles);
        setChk('chk-disp-ground', dOpt.showGroundAngle);
        setChk('chk-disp-hook', dOpt.showHookLoad);
        setChk('chk-disp-shackle', dOpt.showShackleLoads);
        setChk('chk-disp-lengths', dOpt.showSlingLengths);
        setChk('chk-disp-cog', dOpt.showCoG);
        setChk('chk-disp-vectors', dOpt.showVectors);
        setChk('chk-disp-angle-gizmo', dOpt.showSlingAngleGizmo !== 'off');
        setChk('chk-disp-cad', dOpt.showCADEdges);
        setChk('chk-disp-hud', dOpt.showHUD);
        setChk('chk-disp-ruler', dOpt.showRuler);

        const syncQt = (id, on) => {
            const b = document.getElementById(id);
            if (b) b.className = `pendant-btn !py-0.5 !px-1.5 text-[10px] font-bold whitespace-nowrap ${on ? 'emerald active' : 'text-slate-400 opacity-75'}`;
        };
        syncQt('btn-qt-angle', dOpt.showSlingAngleGizmo !== 'off');
        syncQt('btn-qt-tension', Boolean(dOpt.showForces));
        syncQt('btn-qt-ruler', Boolean(dOpt.showRuler));
        syncQt('btn-qt-cog', dOpt.showCoG !== false);

        if (typeof window !== 'undefined' && window.SafeLift?.localDataStore?.safeWriteLocalStore) {
            window.SafeLift.localDataStore.safeWriteLocalStore('safelift_display_opts_v1', dOpt);
        }

        // Backward-compatibility state sync
        state.showVectors = Boolean(dOpt.showVectors);
        state.showCADEdges = Boolean(dOpt.showCADEdges);
        state.showLPLabels = Boolean(dOpt.showForces || dOpt.showSlingAngles || dOpt.showShackleLoads || dOpt.showSlingLengths);
        state.showCoGLabel = Boolean(dOpt.showCoG);
        state.showGroundAngleIndicator = Boolean(dOpt.showGroundAngle);

        // Apply directly to 3D scene elements (generate CAD edges on demand for ALL meshes incl. async GLBs)
        const cadOn = Boolean(dOpt.showCADEdges);
        if (cadOn && typeof applyCADFeatureEdges === 'function') {
            if (cargoRootGroup) applyCADFeatureEdges(cargoRootGroup, false);
            if (spreaderRootGroup) applyCADFeatureEdges(spreaderRootGroup, false);
        }
        if (scene) scene.traverse(o => { if (o.userData?.isCADEdge) o.visible = cadOn; });
        const cargoGroundAngleGroup = typeof getCargoGroundAngleGroup === 'function' ? getCargoGroundAngleGroup() : null;
        if (cargoGroundAngleGroup) cargoGroundAngleGroup.visible = Boolean(dOpt.showGroundAngle);
        const lblGround = document.getElementById('lbl-ground-angle');
        if (lblGround) lblGround.style.display = (dOpt.showGroundAngle !== false) ? '' : 'none';
        if (typeof updateCargoGroundAngleIndicator3D === 'function') updateCargoGroundAngleIndicator3D();
        const cogIndicatorGroup = typeof getCogIndicatorGroup === 'function' ? getCogIndicatorGroup() : null;
        if (cogIndicatorGroup) cogIndicatorGroup.visible = Boolean(dOpt.showCoG);
        const plumbLineMesh = typeof getPlumbLineMesh === 'function' ? getPlumbLineMesh() : null;
        if (plumbLineMesh) plumbLineMesh.visible = Boolean(dOpt.showCoG);

        const hudBar = document.getElementById('top-telemetry-hud');
        if (hudBar) hudBar.style.display = dOpt.showHUD ? '' : 'none';

        const btnCad = document.getElementById('btn-toggle-cad-edges');
        if (btnCad) {
            const isCadOn = Boolean(dOpt.showCADEdges);
            btnCad.classList.toggle('active', isCadOn);
            btnCad.classList.toggle('border-sky-400', isCadOn);
            btnCad.classList.toggle('text-sky-300', isCadOn);
        }
        const btnXray = document.getElementById('btn-xray');
        if (btnXray) {
            btnXray.classList.toggle('active', Boolean(state.xrayCargo));
            btnXray.classList.toggle('border-sky-400', Boolean(state.xrayCargo));
            btnXray.classList.toggle('text-sky-300', Boolean(state.xrayCargo));
        }
        const btnVec = document.getElementById('btn-toggle-vectors');
        if (btnVec) {
            const isVecOn = Boolean(dOpt.showVectors || dOpt.showForces);
            btnVec.classList.toggle('active', isVecOn);
            btnVec.classList.toggle('border-sky-400', isVecOn);
            btnVec.classList.toggle('text-sky-300', isVecOn);
        }
    };

    window.syncDisplayOptionsUI = syncDisplayOptionsUI;
    return syncDisplayOptionsUI;
}
