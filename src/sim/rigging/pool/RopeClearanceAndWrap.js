// @purpose: Giải đẩy điểm dây cáp khỏi hộp, ống, cầu, móc, nóc hàng và tạo góc ôm căng

import { pushOutOfCargoShellLocal } from './CargoShellPushAndTopY.js';
import {
    cargoLocalFromWorld,
    cargoWorldFromLocal,
    cargoWrapSolid,
    cargoRoofAtXZ
} from './CargoWrapSolidAndRoof.js';

export function releaseBox(THREE, q, center, quat, hx, hy, hz) {
    const local = q.clone().sub(center).applyQuaternion(quat.clone().invert());
    const dx = Math.abs(local.x) - hx;
    const dy = Math.abs(local.y) - hy;
    const dz = Math.abs(local.z) - hz;
    if (dx >= 0 || dy >= 0 || dz >= 0) return;
    let depth = -dx;
    const n = new THREE.Vector3(Math.sign(local.x) || 1, 0, 0);
    if (-dy < depth) { depth = -dy; n.set(0, Math.sign(local.y) || 1, 0); }
    if (-dz < depth) { depth = -dz; n.set(0, 0, Math.sign(local.z) || 1); }
    n.applyQuaternion(quat);
    q.addScaledVector(n, depth + 0.008);
}

export function releaseCapsule(THREE, q, a, b, rad) {
    const ab = b.clone().sub(a);
    const len2 = Math.max(1e-8, ab.lengthSq());
    const t = THREE.MathUtils.clamp(q.clone().sub(a).dot(ab) / len2, 0, 1);
    const c = a.clone().addScaledVector(ab, t);
    const d = q.clone().sub(c);
    const dist = d.length();
    if (dist >= rad) return;
    const n = dist > 1e-6 ? d.multiplyScalar(1 / dist) : new THREE.Vector3(0, 1, 0);
    q.copy(c).addScaledVector(n, rad + 0.006);
}

export function releaseSphere(THREE, q, x, y, z, rad) {
    const c = new THREE.Vector3(x, y, z);
    const d = q.clone().sub(c);
    const dist = d.length();
    if (dist >= rad) return;
    const n = dist > 1e-6 ? d.multiplyScalar(1 / dist) : new THREE.Vector3(0, 1, 0);
    q.copy(c).addScaledVector(n, rad + 0.006);
}

export function endSolidId(end) {
    if (!end) return null;
    if (end.kind === 'cargo') return 'cargo';
    if (end.kind === 'hook') return 'hook';
    if (end.kind === 'body') {
        const id = end.id || (end.body && end.body.id);
        return id ? 'beam:' + id : null;
    }
    return null;
}

export function liftRopeOntoCargoRoof(worldPt, pad, deps) {
    const { state, phy } = deps;
    const p = Math.max(0.02, pad || 0.028);
    const q = worldPt.clone();
    const solid = cargoWrapSolid(p, deps);
    const invQ = phy.cargoQuat.clone().invert();
    const loc = q.clone().sub(phy.cargoPos).applyQuaternion(invQ);

    if (!solid || loc.y < -state.H * 0.5 - 0.15) return q;

    const ax = Math.abs(loc.x - solid.ox);
    const az = Math.abs(loc.z - solid.oz);
    const inSolidXZ = ax <= solid.hx - p * 0.25 && az <= solid.hz - p * 0.25;

    // Side-hug: below the top bevel of the main solid → eject out the nearest side/shell face, do NOT teleport to roof!
    if (loc.y < solid.roofY - 0.22) {
        const nearFaceX = az <= solid.hz + p * 1.25 && ax >= solid.hx - p * 2.4 && ax <= solid.hx + p * 1.25;
        const nearFaceZ = ax <= solid.hx + p * 1.25 && az >= solid.hz - p * 2.4 && az <= solid.hz + p * 1.25;
        if (nearFaceX || nearFaceZ) {
            if (nearFaceX && (!nearFaceZ || (solid.hx - ax) <= (solid.hz - az))) {
                loc.x = solid.ox + Math.sign(loc.x - solid.ox || 1) * (solid.hx + p * 0.45);
            } else {
                loc.z = solid.oz + Math.sign(loc.z - solid.oz || 1) * (solid.hz + p * 0.45);
            }
        }
        // Always resolve against true 3D cargo shell (deck, bulkheads, OOG box) without forced upward roof teleport
        const pushed = pushOutOfCargoShellLocal(loc, p, false, deps);
        return pushed.applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
    }

    // Near or above the roof surface and inside the solid XZ footprint → rest on top of the roof
    if (inSolidXZ) {
        const roofY = cargoRoofAtXZ(q.x, q.z, p, deps);
        if (roofY != null && q.y < roofY) q.y = roofY;
    }
    const loc2 = q.clone().sub(phy.cargoPos).applyQuaternion(invQ);
    const pushed2 = pushOutOfCargoShellLocal(loc2, p, inSolidXZ, deps);
    const w2 = pushed2.applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
    if (inSolidXZ) {
        const roofY = cargoRoofAtXZ(w2.x, w2.z, p, deps);
        if (roofY != null && w2.y < roofY) w2.y = roofY;
    }
    return w2;
}

export function pushPointClear(p, rad, skip, deps) {
    const { THREE, phy, beamSegments, segmentEnds, beamCollisionRadius, supportY } = deps;
    const q = p.clone();
    const skipSet = skip || new Set();
    const ropePad = Math.max(0.024, rad || 0.024);
    for (let n = 0; n < 2; n++) {
        if (!skipSet.has('cargo')) q.copy(liftRopeOntoCargoRoof(q, ropePad, deps));
        (phy.beams || []).forEach(b => {
            if (skipSet.has('beam:' + b.id)) return;
            const segments = typeof beamSegments === 'function' ? beamSegments(b) : [segmentEnds(b)];
            segments.forEach(ends => {
                const beamRadius = typeof beamCollisionRadius === 'function'
                    ? beamCollisionRadius(b)
                    : (b.radius || 0.12);
                releaseCapsule(THREE, q, ends[0], ends[1], beamRadius + ropePad);
            });
        });
        if (!skipSet.has('hook')) {
            releaseSphere(THREE, q, phy.hookPos.x, phy.hookPos.y + 0.36, phy.hookPos.z, 0.24 + ropePad);
            releaseSphere(THREE, q, phy.hookPos.x, phy.hookPos.y - 0.20, phy.hookPos.z, 0.14 + ropePad);
        }
        const floor = supportY(q.x, q.z) + ropePad;
        if (q.y < floor) q.y = floor;
    }
    return q;
}

export function chordNeedsRoofDrape(a, b, samples, pad, deps) {
    const { THREE } = deps;
    const n = Math.max(8, samples | 0);
    const p = Math.max(0.025, pad || 0.03);
    const solid = cargoWrapSolid(p, deps);
    if (!solid) return false;
    for (let i = 1; i < n; i++) {
        const w = new THREE.Vector3().lerpVectors(a, b, i / n);
        const loc = cargoLocalFromWorld(w, deps);
        if (loc.y < solid.bottomY - 0.10) continue;
        const roofY = cargoRoofAtXZ(w.x, w.z, p, deps);
        if (roofY != null && w.y < roofY + 0.02) return true;
    }
    return false;
}

export function ropeSkip(p, ends, allowA, allowB) {
    // Only ignore the attached solid near its own pin — mid-span must still clear the beam/cargo
    const skip = new Set();
    const near2 = 0.40 * 0.40;
    if (ends && ends[0] && p.distanceToSquared(ends[0]) < near2) {
        (allowA || []).forEach(id => { if (id && id !== 'cargo') skip.add(id); });
    }
    if (ends && ends[1] && p.distanceToSquared(ends[1]) < near2) {
        (allowB || []).forEach(id => { if (id && id !== 'cargo') skip.add(id); });
    }
    return skip;
}

export function keepRopeClear(pts, rad, allowA, allowB, deps) {
    if (!pts || pts.length < 2) return pts || [];
    const ends = [pts[0].clone(), pts[pts.length - 1].clone()];
    const out = pts.map(p => p.clone());
    for (let pass = 0; pass < 3; pass++) {
        for (let i = 1; i < out.length - 1; i++) {
            out[i] = pushPointClear(out[i], rad, ropeSkip(out[i], ends, allowA, allowB), deps);
        }
    }
    out[0].copy(ends[0]);
    out[out.length - 1].copy(ends[1]);
    return out;
}

export function settleRope(pts, rad, allowA, allowB, deps) {
    if (!pts || pts.length < 3) return pts;
    const ends = [pts[0].clone(), pts[pts.length - 1].clone()];
    for (let pass = 0; pass < 3; pass++) {
        for (let i = 1; i < pts.length - 1; i++) {
            pts[i] = pushPointClear(pts[i], rad, ropeSkip(pts[i], ends, allowA, allowB), deps);
        }
    }
    pts[0].copy(ends[0]);
    pts[pts.length - 1].copy(ends[1]);
    return pts;
}

// Taut wrap: climb the flank to the roof-edge corner, then go straight to
// the high pin. Leave point sits ON the cargo corner — no outward bulge.
export function seedTautCornerWrap(pointA, pointB, solid, pad, minBendR, deps) {
    const { THREE } = deps;
    const locA = cargoLocalFromWorld(pointA, deps);
    const locB = cargoLocalFromWorld(pointB, deps);
    // Only a hair of clearance so the leave point reads as the true corner
    const p = Math.max(0.008, Math.min(0.018, (pad || 0.028) * 0.45));
    const highIsA = locA.y >= locB.y;
    const locHigh = highIsA ? locA : locB;
    const locLow = highIsA ? locB : locA;
    const wHigh = highIsA ? pointA.clone() : pointB.clone();
    const wLow = highIsA ? pointB.clone() : pointA.clone();

    const faceScoreZ = Math.abs(locLow.z - solid.oz) / Math.max(1e-4, solid.hz);
    const faceScoreX = Math.abs(locLow.x - solid.ox) / Math.max(1e-4, solid.hx);
    const useZFace = faceScoreZ >= faceScoreX * 0.85;

    let edgeLocal;
    let outN;
    if (useZFace) {
        const sz = Math.sign(locLow.z - solid.oz) || 1;
        const edgeX = THREE.MathUtils.clamp(locHigh.x, solid.ox - solid.hx, solid.ox + solid.hx);
        edgeLocal = new THREE.Vector3(edgeX, solid.roofY, solid.oz + sz * (solid.hz + p));
        outN = new THREE.Vector3(0, 0, sz);
    } else {
        const sx = Math.sign(locLow.x - solid.ox) || 1;
        const edgeZ = THREE.MathUtils.clamp(locHigh.z, solid.oz - solid.hz, solid.oz + solid.hz);
        edgeLocal = new THREE.Vector3(solid.ox + sx * (solid.hx + p), solid.roofY, edgeZ);
        outN = new THREE.Vector3(sx, 0, 0);
    }

    const wCorner = cargoWorldFromLocal(edgeLocal, deps);
    const ctrl = [wLow];

    for (let i = 1; i <= 6; i++) {
        const t = i / 6;
        const loc = new THREE.Vector3(
            THREE.MathUtils.lerp(locLow.x, edgeLocal.x, t),
            THREE.MathUtils.lerp(locLow.y, edgeLocal.y, t),
            THREE.MathUtils.lerp(locLow.z, edgeLocal.z, t)
        );
        if (useZFace) {
            loc.z = solid.oz + Math.sign(outN.z) * (solid.hz + p);
            loc.x = THREE.MathUtils.clamp(loc.x, solid.ox - solid.hx, solid.ox + solid.hx);
        } else {
            loc.x = solid.ox + Math.sign(outN.x) * (solid.hx + p);
            loc.z = THREE.MathUtils.clamp(loc.z, solid.oz - solid.hz, solid.oz + solid.hz);
        }
        if (i === 6) loc.copy(edgeLocal);
        ctrl.push(cargoWorldFromLocal(loc, deps));
    }

    for (let i = 1; i <= 10; i++) {
        ctrl.push(wCorner.clone().lerp(wHigh, i / 10));
    }
    ctrl[ctrl.length - 1].copy(wHigh);

    if (highIsA) ctrl.reverse();
    return ctrl;
}
