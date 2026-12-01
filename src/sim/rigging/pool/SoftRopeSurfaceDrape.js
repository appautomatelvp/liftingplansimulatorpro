// @purpose: Tạo đường dây rủ trên bề mặt nóc/cạnh hàng và lắng mềm theo trọng lực + bán kính uốn

import {
    cargoLocalFromWorld,
    cargoWorldFromLocal,
    cargoRoofAtXZ
} from './CargoWrapSolidAndRoof.js';
import { pushPointClear, ropeSkip } from './RopeClearanceAndWrap.js';
import {
    enforceMinBendRadius,
    ejectFromCargoSolid
} from './RopeLengthAndBendSolver.js';
import { catenaryPoints } from './CatenaryAndPolylineUtils.js';

// Corner/edge drape under gravity: sit ON the lid, large-R roll, then catenary belly to B
export function seedSurfaceDrape(pointA, pointB, solid, pad, targetLen, minBendR, deps) {
    const { THREE } = deps;
    const locA = cargoLocalFromWorld(pointA, deps);
    const locB = cargoLocalFromWorld(pointB, deps);
    const R = Math.max(0.20, minBendR || 0.24);
    // Touch height = lid (solid.roofY already includes rope pad) — no extra float
    const sitY = solid.roofY;

    // Drop point on lid under A (or nearest inboard point if A is outside)
    const roofStart = new THREE.Vector3(
        THREE.MathUtils.clamp(locA.x, solid.ox - solid.hx + R * 0.2, solid.ox + solid.hx - R * 0.2),
        sitY,
        THREE.MathUtils.clamp(locA.z, solid.oz - solid.hz + R * 0.2, solid.oz + solid.hz - R * 0.2)
    );

    // Edge facing B (or the outer face if B is still over the lid)
    const aimX = locB.x - solid.ox;
    const aimZ = locB.z - solid.oz;
    let edge = new THREE.Vector3();
    let outN = new THREE.Vector3();
    // Prefer the edge that the A→B chord actually crosses
    const fromOutside = Math.abs(locA.x - solid.ox) > solid.hx - 0.05 || Math.abs(locA.z - solid.oz) > solid.hz - 0.05;
    if (Math.abs(aimX) * solid.hz >= Math.abs(aimZ) * solid.hx) {
        const sx = Math.sign(aimX) || (fromOutside ? Math.sign(locA.x - solid.ox) || 1 : 1);
        edge.set(
            solid.ox + sx * solid.hx,
            sitY,
            THREE.MathUtils.clamp(0.65 * locB.z + 0.35 * locA.z, solid.oz - solid.hz + R * 0.15, solid.oz + solid.hz - R * 0.15)
        );
        outN.set(sx, 0, 0);
    } else {
        const sz = Math.sign(aimZ) || 1;
        edge.set(
            THREE.MathUtils.clamp(0.65 * locB.x + 0.35 * locA.x, solid.ox - solid.hx + R * 0.15, solid.ox + solid.hx - R * 0.15),
            sitY,
            solid.oz + sz * solid.hz
        );
        outN.set(0, 0, sz);
    }

    const filletIn = edge.clone().addScaledVector(outN, -R);
    filletIn.y = sitY;
    const leave = edge.clone().addScaledVector(outN, R * 0.15);
    leave.y = sitY - R; // bottom of fillet — leave point toward B
    // If B is still near the lid, leave toward B at sit height instead of diving the full R
    if (locB.y > sitY - R * 0.6) {
        leave.y = Math.min(sitY - 0.04, locB.y + 0.02);
        leave.addScaledVector(outN, pad * 0.5);
    }

    const wRoof = cargoWorldFromLocal(roofStart, deps);
    const wFilletIn = cargoWorldFromLocal(filletIn, deps);
    const wLeave = cargoWorldFromLocal(leave, deps);

    // Supported length (no free belly yet)
    let supported = pointA.distanceTo(wRoof) + wRoof.distanceTo(wFilletIn) + (Math.PI * 0.5 * R);
    const freeChord = wLeave.distanceTo(pointB);
    const hangBudget = Math.max(0, targetLen - supported - freeChord);

    const ctrl = [pointA.clone()];

    // A → lid: soft drop with gravity belly, then sit ON the roof
    for (let i = 1; i <= 5; i++) {
        const t = i / 5;
        const p = pointA.clone().lerp(wRoof, t);
        const slackDrop = Math.max(0, pointA.y - sitY);
        if (t < 1 && slackDrop > 0.05) {
            p.y -= Math.min(slackDrop * 0.35, hangBudget * 0.15 + 0.08) * Math.sin(t * Math.PI);
        }
        const roofY = cargoRoofAtXZ(p.x, p.z, pad * 0.5, deps);
        if (roofY != null && t > 0.45) p.y = Math.max(p.y, roofY);
        ctrl.push(p);
    }
    ctrl[ctrl.length - 1].copy(wRoof);

    // Across lid to fillet — keep glued to sitY (đúng trọng lực: nằm trên nóc)
    for (let i = 1; i <= 6; i++) {
        const p = wRoof.clone().lerp(wFilletIn, i / 6);
        const roofY = cargoRoofAtXZ(p.x, p.z, pad * 0.5, deps);
        p.y = roofY != null ? roofY : sitY;
        if (i > 0 && i < 6 && hangBudget > 0.2) {
            p.y -= 0.02 * Math.sin((i / 6) * Math.PI);
            if (roofY != null) p.y = Math.max(p.y, roofY - 0.005);
        }
        ctrl.push(p);
    }

    // Large-R corner roll — steel cable rests on the edge, never sharp fold
    const arcN = 10;
    for (let i = 1; i <= arcN; i++) {
        const t = i / arcN;
        const ang = t * Math.PI * 0.5;
        const loc = filletIn.clone();
        loc.addScaledVector(outN, R * (1 - Math.cos(ang)));
        loc.y = sitY - R * Math.sin(ang);
        ctrl.push(cargoWorldFromLocal(loc, deps));
    }
    ctrl[ctrl.length - 1].copy(wLeave);

    // Free span leave → B: true catenary belly (độ võng theo trọng lực)
    const freeLen = Math.max(freeChord, freeChord + hangBudget);
    const freeCat = catenaryPoints(wLeave, pointB, freeLen, 12, deps);
    if (freeCat && freeCat.length > 2) {
        for (let i = 1; i < freeCat.length; i++) ctrl.push(freeCat[i]);
    } else {
        const sag = Math.min(hangBudget * 0.5, Math.max(0.12, hangBudget * 0.4));
        for (let i = 1; i <= 8; i++) {
            const t = i / 8;
            const p = wLeave.clone().lerp(pointB, t);
            p.y -= sag * Math.sin(t * Math.PI);
            ctrl.push(p);
        }
        ctrl[ctrl.length - 1].copy(pointB);
    }
    return ctrl;
}

// Soft settle: gravity belly + sit on lid/edge + bend stiffness
export function settleSoftRope(pts, targetLen, pad, ends, allowA, allowB, gravityScale, solid, minBendR, deps) {
    const { THREE } = deps;
    if (!pts || pts.length < 3) return pts;
    const n = pts.length - 1;
    const segLen = targetLen / n;
    const g = 0.12 * THREE.MathUtils.clamp(gravityScale == null ? 1 : gravityScale, 0, 1.6);
    const iters = solid ? 5 : 2;
    for (let it = 0; it < iters; it++) {
        // Gravity — deepen the võng
        for (let i = 1; i < pts.length - 1; i++) {
            pts[i].y -= g * (0.7 + 0.45 * Math.sin((i / n) * Math.PI));
        }
        for (let i = 1; i < pts.length - 1; i++) {
            if (solid) {
                const roofY = cargoRoofAtXZ(pts[i].x, pts[i].z, pad * 0.35, deps);
                if (roofY != null) {
                    if (pts[i].y < roofY + 0.35) pts[i].y = Math.max(pts[i].y, roofY);
                    if (pts[i].y < roofY) pts[i].y = roofY;
                } else {
                    pts[i] = ejectFromCargoSolid(pts[i], pad * 0.7, solid, deps);
                }
            }
            pts[i] = pushPointClear(pts[i], pad * 0.7, ropeSkip(pts[i], ends, allowA, allowB), deps);
        }
        for (let pass = 0; pass < 2; pass++) {
            for (let i = 0; i < n; i++) {
                const a = pts[i];
                const b = pts[i + 1];
                const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
                const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-8;
                const corr = (d - segLen) / d;
                if (i === 0) {
                    b.x -= dx * corr; b.y -= dy * corr; b.z -= dz * corr;
                } else if (i === n - 1) {
                    a.x += dx * corr; a.y += dy * corr; a.z += dz * corr;
                } else {
                    const h = corr * 0.5;
                    a.x += dx * h; a.y += dy * h; a.z += dz * h;
                    b.x -= dx * h; b.y -= dy * h; b.z -= dz * h;
                }
            }
            pts[0].copy(ends[0]);
            pts[pts.length - 1].copy(ends[1]);
        }
        if (minBendR > 0.05 && it === iters - 1) enforceMinBendRadius(THREE, pts, minBendR);
        pts[0].copy(ends[0]);
        pts[pts.length - 1].copy(ends[1]);
        if (solid) {
            for (let i = 1; i < pts.length - 1; i++) {
                const roofY = cargoRoofAtXZ(pts[i].x, pts[i].z, pad * 0.35, deps);
                if (roofY != null && pts[i].y < roofY + 0.25) {
                    pts[i].y = Math.max(pts[i].y, roofY);
                } else if (roofY == null) {
                    pts[i] = ejectFromCargoSolid(pts[i], pad * 0.7, solid, deps);
                }
            }
        }
    }
    return pts;
}
