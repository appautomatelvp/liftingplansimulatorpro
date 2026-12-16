// @purpose: Tính độ mềm/xung đầu dây XPBD, hình học đoạn dầm ngáng và hộp va chạm thân cẩu

import { attachWorld } from './BeamSeedingAndAttach.js';
import {
    cargoComNow,
    writeCargoCom,
    spinQuat,
    basketUsesKinematicPose
} from './HookTautSyncAndStateHelpers.js';

export function endCompliance(end, n, invMass, invI, deps) {
    const { state, phy, hoistHookInvMass, cableInvMass } = deps;
    if (!end) return 0;
    if (end.kind === 'hook') return hoistHookInvMass(n);
    if (end.kind === 'cargo') return cableInvMass(attachWorld(end, deps).sub(cargoComNow(deps)), n, phy.cargoQuat, invI, invMass);
    if (!end.body || (state.beamType === 'basket' && basketUsesKinematicPose(deps))) return 0;
    return cableInvMass(attachWorld(end, deps).sub(end.body.x), n, end.body.q, end.body.invI, end.body.invMass);
}

export function endCompliancePos(end, n, invMass, invI, deps) {
    const { hoistHookInvMassPos } = deps;
    if (!end) return 0;
    if (end.kind === 'hook') return hoistHookInvMassPos(n);
    return endCompliance(end, n, invMass, invI, deps);
}

export function pushEnd(end, n, dl, invMass, invI, deps) {
    const { THREE, state, phy, hoistPushHook, alphaFromTorque } = deps;
    if (!end || !(Math.abs(dl) > 1e-12)) return;
    if (end.kind === 'hook') { hoistPushHook(n, dl); return; }
    const limited = (quat, tensor, origin, apply) => {
        const r = attachWorld(end, deps).sub(origin);
        let rot = alphaFromTorque(new THREE.Vector3().crossVectors(r, n.clone().multiplyScalar(dl)), quat, tensor);
        const th = rot.length();
        let use = dl;
        if (th > 0.08) {
            use = dl * (0.08 / th);
            rot = alphaFromTorque(new THREE.Vector3().crossVectors(r, n.clone().multiplyScalar(use)), quat, tensor);
        }
        apply(use, rot);
    };
    if (end.kind === 'cargo') {
        const com = cargoComNow(deps);
        limited(phy.cargoQuat, invI, com, (use, rot) => {
            com.addScaledVector(n, use * invMass);
            spinQuat(THREE, phy.cargoQuat, rot, 0.08);
            writeCargoCom(com, deps);
        });
        return;
    }
    const b = end.body;
    if (!b || (state.beamType === 'basket' && basketUsesKinematicPose(deps))) return;
    limited(b.q, b.invI, b.x, (use, rot) => {
        b.x.addScaledVector(n, use * b.invMass);
        spinQuat(THREE, b.q, rot, 0.08);
    });
}

export function kickEnd(end, n, j, invMass, invI, vCom, omega, deps) {
    const { THREE, state, phy, hoistKickHook, alphaFromTorque } = deps;
    if (!end || !(Math.abs(j) > 1e-9)) return;
    if (end.kind === 'hook') { hoistKickHook(n, j); return; }
    if (end.kind === 'cargo') {
        const r = attachWorld(end, deps).sub(cargoComNow(deps));
        vCom.addScaledVector(n, j * invMass);
        omega.add(alphaFromTorque(new THREE.Vector3().crossVectors(r, n.clone().multiplyScalar(j)), phy.cargoQuat, invI));
        return;
    }
    const b = end.body;
    if (!b || (state.beamType === 'basket' && basketUsesKinematicPose(deps))) return;
    const r = attachWorld(end, deps).sub(b.x);
    b.v.addScaledVector(n, j * b.invMass);
    b.w.add(alphaFromTorque(new THREE.Vector3().crossVectors(r, n.clone().multiplyScalar(j)), b.q, b.invI));
}

export function endVelocity(end, vCom, omega, deps) {
    const { THREE, phy } = deps;
    if (!end || end.kind === 'hook') return phy.hookVel.clone();
    if (end.kind === 'cargo') {
        const r = attachWorld(end, deps).sub(cargoComNow(deps));
        return vCom.clone().add(new THREE.Vector3().crossVectors(omega, r));
    }
    if (!end.body) return new THREE.Vector3();
    const r = attachWorld(end, deps).sub(end.body.x);
    return end.body.v.clone().add(new THREE.Vector3().crossVectors(end.body.w, r));
}

export function solidRadius(members, deps) {
    const { beamOuterDiameter, memberDiameter } = deps;
    let d = beamOuterDiameter();
    (members || []).forEach(id => { d = Math.max(d, memberDiameter(id)); });
    return d * 0.5 + 0.03;
}

export function beamCollisionRadius(b) {
    return Math.max(b && b.radius ? b.radius : 0.12, b && b.visualRadius ? b.visualRadius : 0.12);
}

export function calibrateBeamCollisionProxy(b, deps) {
    const { THREE, state } = deps;
    if (!b || !b.group) return;
    b.group.updateMatrixWorld(true);
    const toBeamLocal = new THREE.Matrix4().copy(b.group.matrixWorld).invert();
    const bounds = new THREE.Box3();
    b.group.traverse(child => {
        if (!child.isMesh || !child.geometry) return;
        if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
        if (!child.geometry.boundingBox) return;
        const childBounds = child.geometry.boundingBox.clone()
            .applyMatrix4(child.matrixWorld)
            .applyMatrix4(toBeamLocal);
        bounds.union(childBounds);
    });
    if (bounds.isEmpty()) return;
    const size = bounds.getSize(new THREE.Vector3());
    if (b.axis === 'x') {
        b.collisionLength = Math.max(b.length, size.x + 0.02);
        b.visualRadius = state.beamType === 'lifting_beam'
            ? 0.20
            : (Math.max(Math.abs(bounds.min.y), Math.abs(bounds.max.y), Math.abs(bounds.min.z), Math.abs(bounds.max.z)) + 0.008);
    } else if (b.axis === 'z') {
        b.collisionLength = Math.max(b.length, size.z + 0.02);
        b.visualRadius = Math.max(Math.abs(bounds.min.x), Math.abs(bounds.max.x), Math.abs(bounds.min.y), Math.abs(bounds.max.y)) + 0.008;
    } else {
        b.visualRadius = Math.max(Math.abs(bounds.min.y), Math.abs(bounds.max.y)) + 0.008;
        // v8.7.1: ngáng STS — bán kính va chạm chỉ là bề dày kết cấu, không tính headblock/vật cao (từng đo 8.93 m)
        if (state.beamType === 'container_spreader') b.visualRadius = Math.min(b.visualRadius, 0.6);
    }
}

export function beamAxis(THREE, b) {
    return new THREE.Vector3(b.axis === 'z' ? 0 : 1, 0, b.axis === 'z' ? 1 : 0).applyQuaternion(b.q);
}

export function segmentEnds(THREE, b) {
    const axis = beamAxis(THREE, b);
    const half = Math.max(0.05, (b.collisionLength || b.length) * 0.5);
    return [b.x.clone().addScaledVector(axis, -half), b.x.clone().addScaledVector(axis, half)];
}

export function beamSegments(b, deps) {
    const { THREE, state, getLPBoundingSpan } = deps;
    if (!b || b.axis !== 'frame') return [segmentEnds(THREE, b)];
    const localX = new THREE.Vector3(1, 0, 0).applyQuaternion(b.q);
    const localZ = new THREE.Vector3(0, 0, 1).applyQuaternion(b.q);
    const span = getLPBoundingSpan();
    const halfX = (span.spanX || state.L || 6.0) * 0.5;
    const halfZ = (span.spanZ || state.W || 2.4) * 0.5;
    const c0 = b.x.clone().addScaledVector(localX, halfX).addScaledVector(localZ, halfZ);
    const c1 = b.x.clone().addScaledVector(localX, -halfX).addScaledVector(localZ, halfZ);
    const c2 = b.x.clone().addScaledVector(localX, -halfX).addScaledVector(localZ, -halfZ);
    const c3 = b.x.clone().addScaledVector(localX, halfX).addScaledVector(localZ, -halfZ);
    return [[c0, c1], [c1, c2], [c2, c3], [c3, c0]];
}

export function closestOnSegments(THREE, p1, q1, p2, q2) {
    const d1 = q1.clone().sub(p1);
    const d2 = q2.clone().sub(p2);
    const r = p1.clone().sub(p2);
    const a = d1.dot(d1);
    const e = d2.dot(d2);
    const f = d2.dot(r);
    let s = 0;
    let t = 0;
    const eps = 1e-8;
    if (a <= eps && e <= eps) return { pa: p1.clone(), pb: p2.clone() };
    if (a <= eps) {
        t = THREE.MathUtils.clamp(f / e, 0, 1);
    } else {
        const c = d1.dot(r);
        if (e <= eps) {
            s = THREE.MathUtils.clamp(-c / a, 0, 1);
        } else {
            const b = d1.dot(d2);
            const denom = a * e - b * b;
            s = denom > eps ? THREE.MathUtils.clamp((b * f - c * e) / denom, 0, 1) : 0;
            t = (b * s + f) / e;
            if (t < 0) {
                t = 0;
                s = THREE.MathUtils.clamp(-c / a, 0, 1);
            } else if (t > 1) {
                t = 1;
                s = THREE.MathUtils.clamp((b - c) / a, 0, 1);
            }
        }
    }
    return { pa: p1.clone().addScaledVector(d1, s), pb: p2.clone().addScaledVector(d2, t) };
}

export function craneSolids(state) {
    const t = state.craneType;
    if (t === 'hook_only') return [];
    if (t === 'gantry') {
        return [
            { c: [-9.5, 8.2, -7.0], h: [0.35, 8.2, 0.35] },
            { c: [-9.5, 8.2,  7.0], h: [0.35, 8.2, 0.35] },
            { c: [ 9.5, 8.2, -7.0], h: [0.35, 8.2, 0.35] },
            { c: [ 9.5, 8.2,  7.0], h: [0.35, 8.2, 0.35] }
        ];
    }
    if (t === 'crawler') return [{ c: [-8.5, 1.8, -7.5], h: [2.5, 1.8, 3.4] }];
    return [{ c: [-7.5, 1.4, -8.5], h: [2.2, 1.5, 4.8] }];
}
