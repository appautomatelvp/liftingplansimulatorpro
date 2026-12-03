// @purpose: Tính tải làm việc SWL, khối lượng nghịch đảo cáp, chia tải tĩnh 3x3 và khối lượng sợi cáp

import {
    spreaderLocalAnchor,
    cascadedTopOffsetY
} from './LiftPointAnchorsAndSpecs.js';
import {
    effectiveSlingType,
    autoSlingWll
} from './GearAutoSizingAndOverstretch.js';

export function legSwl(i, state) {
    const item = state.gear && state.gear.legs && state.gear.legs[i];
    if (item && item.swlT != null) return item.swlT;
    return autoSlingWll(item, state.wllPerLeg, state);
}

export function upperSwl(i, state) {
    const item = state.gear && state.gear.uppers && state.gear.uppers[i];
    if (item && item.swlT != null) return item.swlT;
    return autoSlingWll(item, state.wllPerLeg * 2, state);
}

export function activeUpperIndexes(deps) {
    const { state, customBeamMeshes } = deps;
    if (state.beamType === 'none') return [];
    if (state.beamType === 'frame' || state.beamType === 'container_spreader' || state.beamType === 'basket' || (customBeamMeshes && customBeamMeshes[state.beamType])) return [0, 1, 2, 3];
    return [0, 1];
}

export function cableInvMass(r, n, quat, invI, invMass, deps) {
    const { THREE, alphaFromTorque } = deps;
    const rxn = new THREE.Vector3().crossVectors(r, n);
    const ang = alphaFromTorque(rxn, quat, invI);
    const w = invMass + rxn.dot(ang);
    return Math.max(w, invMass * 0.25);
}

export function solve3(A, b) {
    const M = A.map((row, i) => [row[0], row[1], row[2], b[i]]);
    for (let k = 0; k < 3; k++) {
        let piv = k;
        for (let i = k + 1; i < 3; i++) if (Math.abs(M[i][k]) > Math.abs(M[piv][k])) piv = i;
        if (Math.abs(M[piv][k]) < 1e-8) return null;
        if (piv !== k) { const tmp = M[k]; M[k] = M[piv]; M[piv] = tmp; }
        for (let i = k + 1; i < 3; i++) {
            const f = M[i][k] / M[k][k];
            for (let j = k; j < 4; j++) M[i][j] -= f * M[k][j];
        }
    }
    const x = [0, 0, 0];
    for (let i = 2; i >= 0; i--) {
        let s = M[i][3];
        for (let j = i + 1; j < 3; j++) s -= M[i][j] * x[j];
        x[i] = s / M[i][i];
    }
    return x;
}

export function verticalShares(legs, weightT) {
    const n = legs.length;
    if (!n) return [];
    if (n === 1) return [weightT];
    let sx = 0, sz = 0, sxx = 0, szz = 0, sxz = 0;
    legs.forEach(L => {
        sx += L.rx; sz += L.rz; sxx += L.rx * L.rx; szz += L.rz * L.rz; sxz += L.rx * L.rz;
    });
    const coef = solve3(
        [[n, sx, sz], [sx, sxx + 1e-4, sxz], [sz, sxz, szz + 1e-4]],
        [weightT, 0, 0]
    );
    let V = legs.map(L => coef ? Math.max(0, coef[0] + coef[1] * L.rx + coef[2] * L.rz) : weightT / n);
    const sum = V.reduce((a, b) => a + b, 0);
    if (sum < 1e-4) V = legs.map(() => weightT / n);
    else V = V.map(v => v * weightT / sum);
    if (n >= 3) {
        const equal = weightT / n;
        const floorShare = equal * 0.34;
        if (V.some(v => v < floorShare)) {
            V = V.map(v => Math.max(v, floorShare));
            const lifted = V.reduce((a, b) => a + b, 0);
            V = V.map(v => v * weightT / lifted);
        }
    }
    return V;
}

export function upperAnchorWorld(i, rig, deps) {
    const { THREE, state, phy, attachWorld, memberSpec } = deps;
    const cable = (phy.cables || []).find(c => c.role === 'upper' && c.index === i);
    if (cable) return attachWorld(cable.b);
    const { beamType } = state;
    if (beamType === 'spreader' || beamType === 'lifting_beam') {
        const m = memberSpec('main');
        const x = i === 0 ? m.b : m.a;
        const y = beamType === 'lifting_beam' ? 0.24 : 0.22;
        return new THREE.Vector3(x, y, 0).applyQuaternion(rig.frameQ).add(rig.spreaderPos);
    }
    if (beamType === 'cascaded' || beamType === 'modular_truss') {
        const top = memberSpec(beamType === 'modular_truss' ? 'truss' : 'top');
        const x = i === 0 ? top.b : top.a;
        const yTop = cascadedTopOffsetY(undefined, deps);
        return new THREE.Vector3(x, yTop + 0.22, 0).applyQuaternion(rig.frameQ).add(rig.spreaderPos);
    }
    const low = spreaderLocalAnchor(i, deps);
    return new THREE.Vector3(low.x, Math.abs(low.y), low.z).applyQuaternion(rig.frameQ).add(rig.spreaderPos);
}

export function gearCableRecord(cable, state) {
    if (!cable) return null;
    if (cable.role === 'upper') return (state.gear.uppers && state.gear.uppers[cable.index]) || null;
    if (cable.role === 'leg') return (state.gear.legs && state.gear.legs[cable.index]) || null;
    if (cable.role === 'hanger') return (state.gear.hangers && state.gear.hangers[cable.index]) || null;
    if (cable.role === 'extra') return ((state.gear.extraCables || [])[cable.index]) || null;
    return null;
}

export function estimateCableMassKg(cable, state) {
    const rec = gearCableRecord(cable, state);
    if (rec && rec.massKg != null && rec.massKg > 0) return rec.massKg;
    const len = Math.max(0.4, (cable && cable.L0) || state.slingLength || 2.5);
    const look = effectiveSlingType(rec, state);
    const parts = Math.max(1, Math.min(4, (rec && rec.parts) || 1));
    const d = Math.max(8, (rec && rec.diaMm) || (look === 'web' || look === 'round_sling' ? 60 : 20));
    let baseKg = 0;
    if (look === 'chain') baseKg = 0.022 * d * d * len + 1.8;
    else if (look === 'web') baseKg = 0.018 * d * len + 0.9;
    else if (look === 'round_sling') baseKg = 0.016 * d * len + 1.1;
    else if (look === 'grommet') baseKg = 0.0072 * d * d * len + 2.8;
    else baseKg = 0.0041 * d * d * len + 2.2;
    return baseKg * parts;
}
