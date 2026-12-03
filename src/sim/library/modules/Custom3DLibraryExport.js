// @purpose: Xem trước mô hình 3D tùy chỉnh, lưu vào thư viện thiết bị và xuất file 3D định dạng OBJ chuẩn CAE
export function showPendingGroupInPreview(group, statsText, deps) {
    const { studioPreviewGroup, addScaleReferenceVisuals, autoFrameStudioCamera } = deps;
    while (studioPreviewGroup.children.length > 0) {
        studioPreviewGroup.remove(studioPreviewGroup.children[0]);
    }
    const clone = group.clone();
    studioPreviewGroup.add(clone);
    addScaleReferenceVisuals(studioPreviewGroup, clone);
    autoFrameStudioCamera(clone);
    document.getElementById('studio-preview-stats').textContent = statsText;
}

export function savePendingCustom3DToLibrary(deps) {
    const {
        THREE, state, libraryCatalog, customCargoMeshes, customBeamMeshes, customCraneMeshes, customHwMeshes,
        getPendingCustomGroup, getCurrentUploaded3DResult, generateDemoSTLMechanicalPart,
        setActiveLibraryCategory, setSelectedLibraryItem, saveCustomAssetsToLocalStorage,
        render3DLibraryGrid, previewLibraryItemIn3D, applyLibraryAssetToSimulation
    } = deps;

    if (!getPendingCustomGroup()) {
        generateDemoSTLMechanicalPart();
    }
    const pendingCustomGroup = getPendingCustomGroup();
    const currentUploaded3DResult = getCurrentUploaded3DResult();

    const name = document.getElementById('inp-asset-name').value.trim() || 'Mô Hình 3D Tùy Chỉnh';
    const cat = document.getElementById('inp-asset-category').value || 'cargo';
    const newId = `custom_${cat}_${Date.now()}`;

    let L = state.L;
    let H = state.H;
    let W = state.W;
    let anchors = [];
    let report = null;

    const inL = parseFloat(document.getElementById('inp-target-L')?.value);
    const inW = parseFloat(document.getElementById('inp-target-W')?.value);
    const inH = parseFloat(document.getElementById('inp-target-H')?.value);
    const inWeight = parseFloat(document.getElementById('inp-target-weight')?.value);

    if (currentUploaded3DResult && currentUploaded3DResult.report) {
        report = currentUploaded3DResult.report;
        const dims = report.dimensionsNormalized;
        if (dims) {
            L = dims.x;
            H = dims.y;
            W = dims.z;
        }
        anchors = currentUploaded3DResult.root?.userData?.anchors || [];
    } else if (pendingCustomGroup) {
        const bbox = new THREE.Box3().setFromObject(pendingCustomGroup);
        const sz = new THREE.Vector3();
        bbox.getSize(sz);
        L = sz.x;
        H = sz.y;
        W = sz.z;
        anchors = pendingCustomGroup.userData?.anchors || [];
    }

    if (!isNaN(inL) && inL > 0.1) L = inL;
    if (!isNaN(inW) && inW > 0.1) W = inW;
    if (!isNaN(inH) && inH > 0.1) H = inH;
    const targetWeight = (!isNaN(inWeight) && inWeight > 0.05) ? inWeight : state.weight;

    const customClone = pendingCustomGroup.clone();
    const bbox = new THREE.Box3().setFromObject(customClone);
    const sz = new THREE.Vector3();
    bbox.getSize(sz);
    if (sz.x > 0.001 && sz.y > 0.001 && sz.z > 0.001) {
        customClone.scale.multiply(new THREE.Vector3(L / sz.x, H / sz.y, W / sz.z));
    }

    if (cat === 'cargo') customCargoMeshes[newId] = customClone;
    else if (cat === 'beam') customBeamMeshes[newId] = customClone;
    else if (cat === 'crane') customCraneMeshes[newId] = customClone;
    else if (cat === 'hardware') customHwMeshes[newId] = customClone;

    const newItem = {
        id: newId,
        name,
        sub: `3D CAD Metric 1:1 (${L.toFixed(2)}×${H.toFixed(2)}×${W.toFixed(2)}m)`,
        L: parseFloat(L.toFixed(2)),
        W: parseFloat(W.toFixed(2)),
        H: parseFloat(H.toFixed(2)),
        weight: parseFloat(targetWeight.toFixed(1)),
        cogX: 0, cogY: 0, cogZ: 0,
        anchors,
        report,
        badge: 'Metric CAD 1:1'
    };

    libraryCatalog[cat].unshift(newItem);
    setActiveLibraryCategory(cat);
    setSelectedLibraryItem(newItem);

    saveCustomAssetsToLocalStorage();

    document.querySelectorAll('#lib-category-tabs button').forEach(b => {
        b.classList.toggle('active', b.dataset.cat === cat);
    });
    render3DLibraryGrid();
    previewLibraryItemIn3D(newItem, cat);
    applyLibraryAssetToSimulation(newItem, cat);
}

export function downloadTextFile(filename, text) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCurrentActive3DToOBJ(deps) {
    const {
        AssemblyEngine, getAssemblyEngine, setAssemblyEngine,
        getCurrentStudioMode, getPendingCustomGroup, getSelectedLibraryItem,
        studioPreviewGroup, buildAssemblyPartMesh
    } = deps;
    try {
        let assemblyEngine = getAssemblyEngine();
        if (!assemblyEngine) {
            const Ctor = (typeof window !== 'undefined' && window.CAE?.AssemblyEngine) || AssemblyEngine;
            assemblyEngine = new Ctor();
            setAssemblyEngine(assemblyEngine);
        }

        let objText = '';
        let filename = 'Custom_3D_Model.obj';

        if (getCurrentStudioMode() === 'assembly') {
            const group = assemblyEngine.buildAssemblyGroup(buildAssemblyPartMesh);
            const phyRes = assemblyEngine.computePhysics();
            const name = (assemblyEngine.assemblyName || 'To_Hop_3D').replace(/\s+/g, '_');
            filename = `${name}.obj`;
            objText = assemblyEngine.exportToOBJ(group, {
                name: assemblyEngine.assemblyName,
                dimensions: phyRes.totalDims,
                weight: phyRes.totalMass,
                cog: phyRes.cog,
                partCount: phyRes.partCount
            });
        } else {
            let targetGroup = null;
            let exportName = 'Custom_Asset';
            let exportDims = { L: 6.0, H: 2.5, W: 2.4 };
            let exportWeight = 20.0;
            let exportCog = { x: 0, y: 0, z: 0 };

            const pendingCustomGroup = getPendingCustomGroup();
            const selectedLibraryItem = getSelectedLibraryItem();

            if (pendingCustomGroup) {
                targetGroup = pendingCustomGroup;
                const inpName = document.getElementById('inp-asset-name')?.value.trim();
                if (inpName) exportName = inpName;
                const inL = parseFloat(document.getElementById('inp-target-L')?.value);
                const inW = parseFloat(document.getElementById('inp-target-W')?.value);
                const inH = parseFloat(document.getElementById('inp-target-H')?.value);
                const inWgt = parseFloat(document.getElementById('inp-target-weight')?.value);
                if (!isNaN(inL) && inL > 0) exportDims.L = inL;
                if (!isNaN(inH) && inH > 0) exportDims.H = inH;
                if (!isNaN(inW) && inW > 0) exportDims.W = inW;
                if (!isNaN(inWgt) && inWgt > 0) exportWeight = inWgt;
            } else if (selectedLibraryItem) {
                exportName = selectedLibraryItem.name || 'Library_Item';
                exportDims = {
                    L: selectedLibraryItem.L || 6.0,
                    H: selectedLibraryItem.H || 2.5,
                    W: selectedLibraryItem.W || 2.4
                };
                exportWeight = selectedLibraryItem.weight || 20.0;
                exportCog = {
                    x: selectedLibraryItem.cogX || 0,
                    y: selectedLibraryItem.cogY || 0,
                    z: selectedLibraryItem.cogZ || 0
                };
                targetGroup = studioPreviewGroup.children.find(ch => ch.name !== 'scale_references') || studioPreviewGroup;
            }

            if (!targetGroup) {
                alert('Không có vật thể 3D nào để xuất file OBJ!');
                return;
            }

            const cleanClone = targetGroup.clone();
            const refs = cleanClone.getObjectByName('scale_references');
            if (refs) cleanClone.remove(refs);

            filename = `${exportName.replace(/[^a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]/g, '_')}.obj`;
            objText = assemblyEngine.exportToOBJ(cleanClone, {
                name: exportName,
                dimensions: exportDims,
                weight: exportWeight,
                cog: exportCog,
                partCount: 1
            });
        }

        downloadTextFile(filename, objText);

        const statusEl = document.getElementById('sim-status-text');
        if (statusEl) {
            statusEl.textContent = `📥 Đã xuất thành công file 3D "${filename}" với chuẩn CAE Digital Twin!`;
        }
    } catch (err) {
        console.error('[Export OBJ Error]', err);
        alert(`Lỗi khi xuất file OBJ: ${err.message}`);
    }
}
