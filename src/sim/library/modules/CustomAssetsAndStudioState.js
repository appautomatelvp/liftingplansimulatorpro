// @purpose: Lưu/nạp tài sản 3D tùy chỉnh vào localStorage, đổi chế độ Studio, hiệu chuẩn tự trọng kiện và cập nhật kích thước/CoG
export function saveCustomAssetsToLocalStorage(deps) {
    const { libraryCatalog, LOCAL_STORAGE_CUSTOM_3D_KEY } = deps;
    try {
        const customItems = (libraryCatalog.cargo || []).filter(item => item.id && (item.id.startsWith('composite_') || item.id.startsWith('custom_')));
        const serializable = customItems.map(item => ({
            id: item.id,
            name: item.name,
            sub: item.sub,
            L: item.L,
            W: item.W,
            H: item.H,
            weight: item.weight,
            cogX: item.cogX,
            cogY: item.cogY,
            cogZ: item.cogZ,
            anchors: item.anchors,
            badge: item.badge,
            assemblyData: item.assemblyData
        }));
        localStorage.setItem(LOCAL_STORAGE_CUSTOM_3D_KEY, JSON.stringify(serializable));
    } catch (e) {
        console.warn('[LocalStorage] Save custom assets error:', e);
    }
}

export function restoreCustomAssetsFromLocalStorage(deps) {
    const { LOCAL_STORAGE_CUSTOM_3D_KEY, AssemblyEngine, buildAssemblyPartMesh, customCargoMeshes, libraryCatalog } = deps;
    try {
        const raw = localStorage.getItem(LOCAL_STORAGE_CUSTOM_3D_KEY);
        if (!raw) return;
        const items = JSON.parse(raw);
        if (!Array.isArray(items)) return;

        items.forEach(item => {
            if (item.assemblyData) {
                const Ctor = (typeof window !== 'undefined' && window.CAE?.AssemblyEngine) || AssemblyEngine;
                const tempEngine = new Ctor();
                tempEngine.assemblyName = item.assemblyData.name || item.name;
                tempEngine.basePart = item.assemblyData.basePart;
                tempEngine.cargoParts = item.assemblyData.cargoParts || [];
                const group = tempEngine.buildAssemblyGroup(buildAssemblyPartMesh);
                customCargoMeshes[item.id] = group;
            }
            const exists = libraryCatalog.cargo.some(c => c.id === item.id);
            if (!exists) {
                libraryCatalog.cargo.unshift(item);
            }
        });
    } catch (e) {
        console.warn('[LocalStorage] Restore custom assets error:', e);
    }
}

export function switchStudioMode(mode, deps) {
    const {
        setCurrentStudioMode, getCurrentUploaded3DResult, getSelectedLibraryItem,
        getActiveLibraryCategory, getLastUploadedImage, showPendingGroupInPreview,
        previewLibraryItemIn3D, drawDefaultSampleSilhouetteAndExtrude,
        renderAssemblyPartsUI, updateAssembly3DPreview
    } = deps;
    setCurrentStudioMode(mode);
    const btnFile = document.getElementById('tab-mode-file3d');
    const btnImg = document.getElementById('tab-mode-img3d');
    const btnAssembly = document.getElementById('tab-mode-assembly');
    const panelFile = document.getElementById('panel-upload-file3d');
    const panelImg = document.getElementById('panel-upload-img3d');
    const panelAssembly = document.getElementById('panel-assembly-studio');
    const singleTools = document.getElementById('box-single-asset-tools');

    [btnFile, btnImg, btnAssembly].forEach(btn => {
        if (!btn) return;
        btn.className = 'py-1.5 rounded text-[11px] font-bold text-slate-300 hover:text-white flex items-center justify-center gap-1 transition-all';
    });

    if (panelFile) panelFile.classList.add('hidden');
    if (panelImg) { panelImg.classList.add('hidden'); panelImg.classList.remove('flex'); }
    if (panelAssembly) { panelAssembly.classList.add('hidden'); panelAssembly.classList.remove('flex'); }

    if (mode === 'file3d') {
        if (btnFile) btnFile.className = 'py-1.5 rounded text-[11px] font-bold bg-sky-600 text-white flex items-center justify-center gap-1 transition-all shadow-md';
        if (panelFile) panelFile.classList.remove('hidden');
        if (singleTools) singleTools.classList.remove('hidden');
        const currentUploaded3DResult = getCurrentUploaded3DResult();
        const selectedLibraryItem = getSelectedLibraryItem();
        if (currentUploaded3DResult) {
            showPendingGroupInPreview(currentUploaded3DResult.root, 'Mô hình 3D nạp từ File');
        } else if (selectedLibraryItem) {
            previewLibraryItemIn3D(selectedLibraryItem, getActiveLibraryCategory());
        }
    } else if (mode === 'img3d') {
        if (btnImg) btnImg.className = 'py-1.5 rounded text-[11px] font-bold bg-amber-500 text-slate-950 flex items-center justify-center gap-1 transition-all shadow-md';
        if (panelImg) { panelImg.classList.remove('hidden'); panelImg.classList.add('flex'); }
        if (singleTools) singleTools.classList.remove('hidden');
        if (!getLastUploadedImage()) drawDefaultSampleSilhouetteAndExtrude();
    } else if (mode === 'assembly') {
        if (btnAssembly) btnAssembly.className = 'py-1.5 rounded text-[11px] font-bold bg-amber-500 text-slate-950 flex items-center justify-center gap-1 transition-all shadow-lg border border-amber-400';
        if (panelAssembly) { panelAssembly.classList.remove('hidden'); panelAssembly.classList.add('flex'); }
        if (singleTools) singleTools.classList.add('hidden');
        renderAssemblyPartsUI();
        updateAssembly3DPreview();
    }
}

export function calibratedWeight(type, L, W, H, deps) {
    const { THREE } = deps;
    const bands = {
        crate: [16, 28, 4.5, 2.6, 2.4],
        pipe: [12, 28, 8.0, 1.4, 1.4],
        container: [20, 24, 6.06, 2.44, 2.59],
        container_20ft_glb: [20, 24, 6.06, 2.44, 2.59],
        iso20hc: [20, 26, 6.06, 2.44, 2.90],
        open_top: [20, 24, 6.06, 2.44, 2.59],
        opentop: [20, 24, 6.06, 2.44, 2.59],
        opentop40: [22, 28, 12.19, 2.44, 2.59],
        flat_rack: [20, 28, 6.06, 2.44, 2.59],
        flatrack: [20, 28, 12.19, 2.44, 2.90],
        flatrack20: [20, 26, 6.06, 2.44, 2.59],
        platform: [16, 28, 12.19, 2.44, 0.61],
        platform20: [12, 24, 6.06, 2.44, 0.34],
        iso40: [24, 28, 12.19, 2.44, 2.59],
        container_40ft_glb: [24, 28, 12.19, 2.44, 2.59],
        iso40hc: [24, 28, 12.19, 2.44, 2.90],
        iso45hc: [24, 28, 13.72, 2.44, 2.90],
        iso53hc: [24, 28, 16.15, 2.59, 2.90],
        container10: [8, 12, 2.99, 2.44, 2.59],
        reefer: [24, 28, 12.19, 2.44, 2.90],
        reefer20: [20, 26, 6.06, 2.44, 2.59],
        isotank: [24, 28, 6.06, 2.44, 2.59],
        halfheight: [20, 28, 6.06, 2.44, 1.30],
        drybulk: [20, 28, 6.06, 2.44, 2.59],
        transformer: [48, 84, 5.2, 2.8, 3.2],
        vessel: [28, 56, 7.5, 2.6, 2.6],
        wind_nacelle: [66, 96, 8.5, 3.4, 3.6],
        excavator: [24, 36, 6.4, 3.0, 3.1],
        boat: [24, 44, 12.0, 3.4, 3.2],
        offshore_skid: [28, 44, 6.2, 3.2, 2.8],
        car: [8, 12, 9.0, 2.38, 2.80]
    };
    const band = bands[type];
    if (!band) return null;
    const ref = band[2] * band[3] * band[4];
    const vol = Math.max(0.05, L * W * H);
    const t = THREE.MathUtils.clamp((vol / ref - 1) / 0.35, -1, 1);
    const mid = (band[0] + band[1]) * 0.5;
    const span = (band[1] - band[0]) * 0.5;
    const raw = THREE.MathUtils.clamp(mid + t * span, band[0], band[1]);
    const even = Math.round(raw / 2) * 2;
    return Math.max(band[0], Math.min(band[1], even));
}

export function setDimAndCoG(vals, deps) {
    const { state, syncCoGSlidersFromState } = deps;
    state.L = vals.L; state.W = vals.W; state.H = vals.H; state.weight = vals.weight;
    state.cogX = vals.cogX; state.cogY = vals.cogY; state.cogZ = vals.cogZ;
    const inpL = document.getElementById('inp-L'); if (inpL) inpL.value = vals.L;
    const vL = document.getElementById('v-L'); if (vL) vL.textContent = vals.L.toFixed(2);
    const numL = document.getElementById('num-L'); if (numL) numL.value = vals.L.toFixed(2);

    const inpW = document.getElementById('inp-W'); if (inpW) inpW.value = vals.W;
    const vW = document.getElementById('v-W'); if (vW) vW.textContent = vals.W.toFixed(2);
    const numW = document.getElementById('num-W'); if (numW) numW.value = vals.W.toFixed(2);

    const inpH = document.getElementById('inp-H'); if (inpH) inpH.value = vals.H;
    const vH = document.getElementById('v-H'); if (vH) vH.textContent = vals.H.toFixed(2);
    const numH = document.getElementById('num-H'); if (numH) numH.value = vals.H.toFixed(2);

    const wEven = Math.max(2, Math.round(Number(vals.weight) / 2) * 2);
    vals.weight = wEven;
    state.weight = wEven;
    const inpWeight = document.getElementById('inp-Weight'); if (inpWeight) inpWeight.value = wEven;
    const vWeight = document.getElementById('v-Weight'); if (vWeight) vWeight.textContent = String(wEven);
    const numWeight = document.getElementById('num-Weight'); if (numWeight) numWeight.value = String(wEven);

    syncCoGSlidersFromState();
}
