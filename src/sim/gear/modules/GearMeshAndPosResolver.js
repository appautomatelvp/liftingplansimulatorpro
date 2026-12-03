// @purpose: Chuẩn hóa item thiết bị, gom lưới mesh 3D, lấy tọa độ thế giới và chiếu tọa độ 3D ra pixel màn hình cho Gear Editor

export function normalizeGearItem(gear) {
    return {
        kind: gear.kind,
        role: gear.kind === 'sling' ? (gear.role || 'leg') : null,
        index: gear.index || 0,
        memberId: gear.memberId || null
    };
}

export function collectMeshesForGearItem(item, deps) {
    const { phy, hwMeshes, hookAssemblyGroup, cargoRootGroup, spreaderRootGroup } = deps;
    const out = [];
    if (!item) return out;
    const pushTraverse = (root) => {
        if (!root) return;
        root.traverse(o => {
            if (o.isMesh && o.material) out.push(o);
        });
    };
    if (item.kind === 'sling') {
        return out;
    }
    if (item.kind === 'shackle' && hwMeshes && hwMeshes[item.index]) {
        pushTraverse(hwMeshes[item.index]);
    } else if (item.kind === 'hook' && hookAssemblyGroup) {
        pushTraverse(hookAssemblyGroup);
    } else if (item.kind === 'cargo' && cargoRootGroup) {
        pushTraverse(cargoRootGroup);
    } else if (item.kind === 'beam') {
        pushTraverse(spreaderRootGroup);
        (phy.beamGroups || []).forEach(pushTraverse);
    } else if (item.kind === 'member') {
        const scanRoots = [];
        (phy.beamGroups || []).forEach(g => scanRoots.push(g));
        if (spreaderRootGroup) scanRoots.push(spreaderRootGroup);
        scanRoots.forEach(root => {
            root.traverse(o => {
                if (!o.isMesh || !o.material) return;
                if (o.userData && o.userData.memberId === item.memberId) out.push(o);
            });
        });
        if (!out.length) {
            pushTraverse(spreaderRootGroup);
            (phy.beamGroups || []).forEach(pushTraverse);
        }
    }
    return out;
}

export function worldPosForGearItem(item, deps) {
    const { THREE, phy, sling3DPool, hwMeshes, cargoRootGroup, spreaderRootGroup } = deps;
    if (!item) return null;
    if (item.kind === 'sling') {
        const sling = (sling3DPool || []).find(s => s.group && s.group.visible && s.drawMeta
            && s.drawMeta.role === item.role && s.drawMeta.index === item.index);
        return sling && sling.lastMid ? sling.lastMid.clone() : null;
    }
    if (item.kind === 'shackle' && hwMeshes && hwMeshes[item.index]) {
        const p = new THREE.Vector3();
        hwMeshes[item.index].getWorldPosition(p);
        return p;
    }
    if (item.kind === 'hook' && phy.hookPos) return phy.hookPos.clone();
    if (item.kind === 'cargo' && cargoRootGroup) {
        const p = new THREE.Vector3();
        cargoRootGroup.getWorldPosition(p);
        return p;
    }
    if (item.kind === 'beam' || item.kind === 'member') {
        const p = new THREE.Vector3();
        if (phy.beams && phy.beams[0] && phy.beams[0].x) return phy.beams[0].x.clone();
        if (spreaderRootGroup) {
            spreaderRootGroup.getWorldPosition(p);
            return p;
        }
    }
    return null;
}

export function worldToScreenPx(world, camera) {
    const v = world.clone().project(camera);
    return {
        x: (v.x * 0.5 + 0.5) * window.innerWidth,
        y: (-v.y * 0.5 + 0.5) * window.innerHeight,
        behind: v.z < -1 || v.z > 1
    };
}
