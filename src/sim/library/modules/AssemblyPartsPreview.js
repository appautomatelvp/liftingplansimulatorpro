// @purpose: Dựng mesh từng phần tử tổ hợp 3D, cập nhật khung xem trước tổ hợp và lưu tổ hợp vào thư viện/mô phỏng
export function buildAssemblyPartMesh(type, L, W, H, color, deps) {
    const { THREE, customCargoMeshes, buildCargoMesh } = deps;
    let partObj = null;
    if (customCargoMeshes[type]) {
        partObj = customCargoMeshes[type].clone();
        const bbox = new THREE.Box3().setFromObject(partObj);
        const sz = new THREE.Vector3();
        bbox.getSize(sz);
        if (sz.x > 0.001 && sz.y > 0.001 && sz.z > 0.001) {
            partObj.scale.multiply(new THREE.Vector3(L / sz.x, H / sz.y, W / sz.z));
        }
    } else {
        partObj = buildCargoMesh(type, L, W, H);
    }
    if (color && partObj) {
        partObj.traverse(child => {
            if (child.isMesh && child.material) {
                const name = (child.name || '').toLowerCase();
                if (!name.includes('glass') && !name.includes('wheel') && !name.includes('tire')) {
                    if (Array.isArray(child.material)) {
                        child.material = child.material.map(m => {
                            const cm = m.clone();
                            cm.color = new THREE.Color(color);
                            return cm;
                        });
                    } else {
                        child.material = child.material.clone();
                        child.material.color = new THREE.Color(color);
                    }
                }
            }
        });
    }
    return partObj;
}

export function updateAssembly3DPreview(deps) {
    const {
        getAssemblyEngine, HullOptimizer, studioPreviewGroup, buildAssemblyPartMesh,
        setPendingCustomGroup, addScaleReferenceVisuals, autoFrameStudioCamera
    } = deps;
    const assemblyEngine = getAssemblyEngine();
    if (!assemblyEngine) return;
    const phyRes = assemblyEngine.computePhysics();

    const elWeight = document.getElementById('assembly-gross-weight');
    const elDims = document.getElementById('assembly-dims-text');
    const elCog = document.getElementById('assembly-cog-text');
    const elBadge = document.getElementById('assembly-status-badge');

    if (elWeight) elWeight.textContent = `${phyRes.totalMass.toFixed(1)} T`;
    if (elDims) elDims.textContent = `${phyRes.totalDims.L.toFixed(2)} × ${phyRes.totalDims.H.toFixed(2)} × ${phyRes.totalDims.W.toFixed(2)}m`;
    if (elCog) elCog.textContent = `(${phyRes.cog.x.toFixed(2)}, ${phyRes.cog.y.toFixed(2)}, ${phyRes.cog.z.toFixed(2)})`;
    if (elBadge) {
        const ecc = Math.hypot(phyRes.cog.x, phyRes.cog.z);
        if (ecc <= 0.20) {
            elBadge.className = 'px-1.5 py-0.2 rounded text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-500/40';
            elBadge.textContent = '🟢 Cân bằng tốt';
        } else if (ecc <= 0.60) {
            elBadge.className = 'px-1.5 py-0.2 rounded text-[9px] bg-amber-950 text-amber-300 border border-amber-500/40';
            elBadge.textContent = `🟡 Lệch CoG ${ecc.toFixed(2)}m`;
        } else {
            elBadge.className = 'px-1.5 py-0.2 rounded text-[9px] bg-rose-950 text-rose-300 border border-rose-500/40';
            elBadge.textContent = `🔴 Lệch CoG lớn (${ecc.toFixed(2)}m)`;
        }
    }

    while (studioPreviewGroup.children.length > 0) {
        studioPreviewGroup.remove(studioPreviewGroup.children[0]);
    }
    const group = assemblyEngine.buildAssemblyGroup(buildAssemblyPartMesh);
    setPendingCustomGroup(group);
    studioPreviewGroup.add(group);
    addScaleReferenceVisuals(studioPreviewGroup, group);
    autoFrameStudioCamera(group);

    const opt = (typeof window !== 'undefined' && window.CAE?.HullOptimizer) || HullOptimizer;
    const tris = opt.getTriCount(group);
    const statsEl = document.getElementById('studio-preview-stats');
    if (statsEl) {
        statsEl.textContent = `Tổ hợp 3D: ${assemblyEngine.assemblyName} | ${phyRes.partCount} kiện | ${tris.toLocaleString()} tris | ${phyRes.totalMass.toFixed(1)}T`;
    }
}

export function saveAssemblyToLibraryAndSim(deps) {
    const {
        THREE, getAssemblyEngine, buildAssemblyPartMesh, customCargoMeshes, libraryCatalog,
        setActiveLibraryCategory, setSelectedLibraryItem, saveCustomAssetsToLocalStorage,
        render3DLibraryGrid, applyLibraryAssetToSimulation
    } = deps;
    const assemblyEngine = getAssemblyEngine();
    if (!assemblyEngine) return;
    const nameInput = document.getElementById('inp-assembly-name');
    const name = nameInput ? nameInput.value.trim() : (assemblyEngine.assemblyName || 'Tổ Hợp Kiện Hàng 3D');
    assemblyEngine.assemblyName = name;

    const phyRes = assemblyEngine.computePhysics();
    const group = assemblyEngine.buildAssemblyGroup(buildAssemblyPartMesh);

    const bbox = new THREE.Box3().setFromObject(group);
    const center = new THREE.Vector3();
    bbox.getCenter(center);
    group.position.x -= center.x;
    group.position.z -= center.z;

    const newId = `composite_${Date.now()}`;
    customCargoMeshes[newId] = group;

    const newItem = {
        id: newId,
        name,
        sub: `Tổ hợp 3D CAE (${phyRes.partCount} kiện · ${phyRes.totalDims.L.toFixed(1)}×${phyRes.totalDims.H.toFixed(1)}×${phyRes.totalDims.W.toFixed(1)}m)`,
        L: parseFloat(phyRes.totalDims.L.toFixed(2)),
        W: parseFloat(phyRes.totalDims.W.toFixed(2)),
        H: parseFloat(phyRes.totalDims.H.toFixed(2)),
        weight: parseFloat(phyRes.totalMass.toFixed(1)),
        cogX: parseFloat(phyRes.cog.x.toFixed(3)),
        cogY: parseFloat(phyRes.cog.y.toFixed(3)),
        cogZ: parseFloat(phyRes.cog.z.toFixed(3)),
        anchors: phyRes.anchors,
        badge: '3D Assembly',
        assemblyData: {
            name,
            basePart: JSON.parse(JSON.stringify(assemblyEngine.basePart)),
            cargoParts: JSON.parse(JSON.stringify(assemblyEngine.cargoParts)),
            phy: JSON.parse(JSON.stringify(phyRes))
        }
    };

    libraryCatalog.cargo.unshift(newItem);
    setActiveLibraryCategory('cargo');
    setSelectedLibraryItem(newItem);

    saveCustomAssetsToLocalStorage();
    render3DLibraryGrid();
    applyLibraryAssetToSimulation(newItem, 'cargo');

    if (typeof window !== 'undefined' && window.UI?.layout) window.UI.layout.closeModal('library-studio-modal');
    else document.getElementById('library-studio-modal')?.classList.remove('open');

    const statusEl = document.getElementById('sim-status-text');
    if (statusEl) {
        statusEl.textContent = `✅ Đã lưu và đưa tổ hợp 3D "${name}" (${phyRes.totalMass.toFixed(1)}T) vào sơ đồ cẩu hàng!`;
    }
}
