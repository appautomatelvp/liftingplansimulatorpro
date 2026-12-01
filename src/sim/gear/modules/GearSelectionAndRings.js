// @purpose: Cập nhật thông số live trên thanh Gear Editor, quản lý vòng sáng 3D quanh thiết bị đang chọn và thao tác chọn/bỏ chọn thiết bị
import { gearItemKey } from './GearCoreAndOverrides.js';
import { isOogCapableCargo, isDeckOogCargo } from './CargoIsoAndOogActions.js';
import { normalizeGearItem } from './GearMeshAndPosResolver.js';

export function refreshGearLive(deps) {
    const { state, phy, RIG, bi, memberSpec, resolveDeckOogGeometry } = deps;
    const live = document.getElementById('gear-editor-live');
    const panel = document.getElementById('gear-editor');
    if (!live || !panel || panel.style.display === 'none') return;
    const bits = state.gear.selection.map(s => {
        const hier = (RIG && RIG.resolveCableLabel && (s.kind === 'sling' || s.kind === 'shackle'))
            ? RIG.resolveCableLabel(s.kind === 'shackle' ? 'leg' : (s.role || 'leg'), s.index || 0, state, phy)
            : `LP${(s.index || 0) + 1}`;
        if (s.kind === 'sling' && s.role === 'upper') {
            const upItem = state.gear.uppers && state.gear.uppers[s.index];
            return (upItem && upItem.broken) ? `${hier} đứt` : `${hier} ${(phy.upperTensions[s.index] || 0).toFixed(2)} t`;
        }
        if (s.kind === 'sling' && s.role === 'hanger') {
            const hItem = state.gear.hangers && state.gear.hangers[s.index];
            const t = (phy.hangerTensions && phy.hangerTensions[s.index]) || 0;
            return (hItem && hItem.broken) ? `${hier} đứt` : `${hier} ${t.toFixed(2)} t`;
        }
        if (s.kind === 'sling' && s.role === 'extra') {
            const ex = (state.gear.extraCables || [])[s.index];
            return (ex && ex.broken) ? `${hier} đứt` : hier;
        }
        if (s.kind === 'sling') {
            const legItem = state.gear.legs && state.gear.legs[s.index];
            return (legItem && legItem.broken) ? `${hier} đứt` : `${hier} ${(phy.legTensions[s.index] || 0).toFixed(2)} t`;
        }
        if (s.kind === 'hook') return `${bi('gearHook')} SWL ${state.gear.hook.swlT} t`;
        if (s.kind === 'member') {
            const spec = typeof memberSpec === 'function' ? memberSpec(s.memberId) : null;
            return spec ? `${bi(spec.nameKey)} L ${spec.length.toFixed(2)} m · A ${spec.a.toFixed(2)} · B ${spec.b.toFixed(2)}` : bi('gearBeam');
        }
        if (s.kind === 'beam') return `${bi('gearBeam')} SWL ${state.gear.beam.swlT} t`;
        if (s.kind === 'cargo') {
            const iso = state.isoCode ? `ISO ${state.isoCode} · ` : '';
            let extra = '';
            if (isOogCapableCargo(null, state) && state.oogHasCargo !== false && isDeckOogCargo(null, state)
                && typeof resolveDeckOogGeometry === 'function') {
                const g = resolveDeckOogGeometry(state.L, state.W, state.H);
                if (g) extra = ` · hàng ${g.cL.toFixed(2)}×${g.cW.toFixed(2)}×${g.cH.toFixed(2)}`;
            } else if (isOogCapableCargo(null, state) && state.oogHasCargo === false) {
                extra = ' · rỗng';
            }
            return `${iso}Khung ${state.L.toFixed(2)}×${state.W.toFixed(2)}×${state.H.toFixed(2)} m${extra} · ${state.weight.toFixed(1)} t`;
        }
        return `Ma ní ${hier} SWL ${state.gear.shackles[s.index].swlT} t`;
    });
    live.textContent = bits.join(' · ');
}

export function updateGearSelectionRings(rt, deps) {
    const {
        THREE, state, phy, MATS, scene, getCamera,
        sling3DPool, hwMeshes, spreaderRootGroup, cargoRootGroup
    } = deps;
    if (!rt.ringPool) {
        rt.ringPool = new THREE.Group();
        if (scene) scene.add(rt.ringPool);
    }
    if (!rt.ringSharedGeo) {
        rt.ringSharedGeo = new THREE.TorusGeometry(0.28, 0.016, 8, 24);
    }
    const pool = rt.ringPool;
    const need = (state.gear.selection || []).length;
    while (pool.children.length < need) {
        pool.add(new THREE.Mesh(rt.ringSharedGeo, MATS.lpSelected));
    }
    for (let i = 0; i < pool.children.length; i++) {
        pool.children[i].visible = false;
    }
    const camera = getCamera();
    (state.gear.selection || []).forEach((sel, idx) => {
        const ring = pool.children[idx];
        if (!ring) return;
        let pos = null;
        if (sel.kind === 'sling') {
            const sling = (sling3DPool || []).find(s => s.group.visible && s.drawMeta && s.drawMeta.role === sel.role && s.drawMeta.index === sel.index);
            if (sling && sling.lastMid) pos = sling.lastMid;
        } else if (sel.kind === 'shackle' && hwMeshes && hwMeshes[sel.index]) {
            pos = new THREE.Vector3();
            hwMeshes[sel.index].getWorldPosition(pos);
        } else if (sel.kind === 'member') {
            pos = new THREE.Vector3();
            let body = null;
            const scanRoots = [];
            (phy.beamGroups || []).forEach(g => scanRoots.push(g));
            if (spreaderRootGroup) scanRoots.push(spreaderRootGroup);
            for (let ri = 0; ri < scanRoots.length && !body; ri++) {
                scanRoots[ri].traverse(o => {
                    if (!body && o.userData && o.userData.memberBody && o.userData.memberId === sel.memberId) body = o;
                });
            }
            if (body) body.getWorldPosition(pos);
            else if (phy.beams && phy.beams.length) pos.copy(phy.beams[0].x);
            else if (spreaderRootGroup) spreaderRootGroup.getWorldPosition(pos);
            else pos = null;
        } else if (sel.kind === 'beam') {
            pos = new THREE.Vector3();
            if (phy.beams && phy.beams.length) pos.copy(phy.beams[0].x);
            else if (spreaderRootGroup) spreaderRootGroup.getWorldPosition(pos);
            else pos = null;
        } else if (sel.kind === 'hook') {
            pos = phy.hookPos.clone();
        } else if (sel.kind === 'cargo' && cargoRootGroup) {
            pos = new THREE.Vector3();
            cargoRootGroup.getWorldPosition(pos);
        }
        if (!pos) return;
        ring.visible = true;
        ring.position.copy(pos);
        ring.lookAt(camera.position);
    });
}

export function setGearSelection(items, deps) {
    const { state, openGearEditor, closeGearEditor, syncCableControlsSelection, updateGearSelectionRings: refreshRings } = deps;
    const seen = new Set();
    state.gear.selection = [];
    (items || []).forEach(g => {
        const item = normalizeGearItem(g);
        const key = gearItemKey(item);
        if (seen.has(key)) return;
        seen.add(key);
        state.gear.selection.push(item);
    });
    if (state.gear.selection.length) {
        if (typeof openGearEditor === 'function') openGearEditor();
        if (typeof syncCableControlsSelection === 'function') syncCableControlsSelection();
        if (typeof refreshRings === 'function') refreshRings();
    } else {
        if (typeof closeGearEditor === 'function') closeGearEditor();
        if (typeof syncCableControlsSelection === 'function') syncCableControlsSelection();
        if (typeof refreshRings === 'function') refreshRings();
    }
}

export function applyGearSelection(gear, e, deps) {
    const { state } = deps;
    const inspect = e.detail === 2 || e.altKey;
    const multi = !inspect && !!(e.ctrlKey || e.metaKey);
    if (!inspect && !multi) return;
    const item = normalizeGearItem(gear);
    if (!multi) {
        setGearSelection([item], deps);
        return;
    }
    const idx = state.gear.selection.findIndex(s => gearItemKey(s) === gearItemKey(item));
    if (idx >= 0) state.gear.selection.splice(idx, 1);
    else state.gear.selection.push(item);
    setGearSelection(state.gear.selection.slice(), deps);
}
