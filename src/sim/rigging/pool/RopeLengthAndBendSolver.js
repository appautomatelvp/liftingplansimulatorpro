// @purpose: Bộ giải chiều dài cố định, bán kính uốn tối thiểu, độ căng và đẩy điểm khỏi khối hàng

import {
    cargoLocalFromWorld,
    cargoWorldFromLocal,
    cargoRoofAtXZ
} from './CargoWrapSolidAndRoof.js';
import { resolveMaterialSlackBendingProfile } from '../../../graphics/rigging/SlingTerminationAndRopeDetailBuilder.js';

// Force polyline arc length ≈ L0 with ends pinned (inextensible sling).
// Too long → take up toward chord; too short → deepen vertical gravity belly ONLY (never scale horizontal X/Z!).
export function fitPathToFixedLength(pts, pointA, pointB, L0, solid, pad, deps) {
    const { THREE } = deps;
    if (!pts || pts.length < 3) return pts || [];
    const N = pts.length - 1;
    const chord = Math.max(0.001, pointA.distanceTo(pointB));
    const target = Math.max(chord + 0.002, L0 || chord);
    const out = pts.map(p => p.clone());
    out[0].copy(pointA);
    out[N].copy(pointB);

    const measure = arr => {
        let a = 0;
        for (let i = 1; i < arr.length; i++) a += arr[i].distanceTo(arr[i - 1]);
        return a;
    };

    const clampSolidRoof = (p) => {
        if (!solid) return;
        const loc = cargoLocalFromWorld(p, deps);
        if (Math.abs(loc.x - solid.ox) <= solid.hx && Math.abs(loc.z - solid.oz) <= solid.hz && loc.y >= solid.bottomY - 0.10) {
            const roofY = cargoRoofAtXZ(p.x, p.z, pad * 0.35, deps);
            if (roofY != null && p.y < roofY) p.y = roofY;
        }
    };

    // Straight reference (clear of lid only where actually crossing solid footprint)
    const str = [];
    for (let i = 0; i <= N; i++) {
        const p = new THREE.Vector3().lerpVectors(pointA, pointB, i / N);
        clampSolidRoof(p);
        str.push(p);
    }
    str[0].copy(pointA);
    str[N].copy(pointB);

    let len = measure(out);
    // Path longer than L0: blend toward straight reference until arc === L0 within < 0.2 mm
    if (len > target + 0.0002) {
        const pureStr = [];
        for (let i = 0; i <= N; i++) {
            pureStr.push(new THREE.Vector3().lerpVectors(pointA, pointB, i / N));
        }
        const strLen = measure(str);
        const ref = (strLen <= target + 0.0001) ? str : pureStr;
        let lo = 0;
        let hi = 1;
        for (let k = 0; k < 28; k++) {
            const mid = 0.5 * (lo + hi);
            for (let i = 1; i < N; i++) {
                out[i].copy(pts[i]).lerp(ref[i], mid);
            }
            out[0].copy(pointA);
            out[N].copy(pointB);
            len = measure(out);
            if (len > target) lo = mid;
            else hi = mid;
        }
        const blend = 0.5 * (lo + hi);
        for (let i = 1; i < N; i++) out[i].copy(pts[i]).lerp(ref[i], blend);
    } else if (len < target - 0.0002) {
        // Path shorter than L0: deepen vertical gravity belly (-Y) ONLY.
        // NEVER scale horizontal (X, Z) offsets!
        const base = out.map(p => p.clone());
        let lo = 0;
        let hi = Math.max(0.35, (target - chord) * 1.45);
        for (let k = 0; k < 28; k++) {
            const sag = 0.5 * (lo + hi);
            for (let i = 1; i < N; i++) {
                const t = i / N;
                out[i].copy(base[i]);
                out[i].y -= sag * Math.sin(t * Math.PI);
                clampSolidRoof(out[i]);
            }
            out[0].copy(pointA);
            out[N].copy(pointB);
            len = measure(out);
            if (len < target) lo = sag;
            else hi = sag;
        }
    }
    out[0].copy(pointA);
    out[N].copy(pointB);
    return out;
}

export function resamplePolyline(THREE, ctrl, count) {
    if (!ctrl || ctrl.length < 2) return ctrl || [];
    const N = Math.max(2, count | 0);
    const acc = [0];
    for (let i = 1; i < ctrl.length; i++) acc.push(acc[i - 1] + ctrl[i].distanceTo(ctrl[i - 1]));
    const total = acc[acc.length - 1];
    const out = [ctrl[0].clone()];
    if (total < 1e-6) {
        for (let i = 1; i <= N; i++) out.push(ctrl[ctrl.length - 1].clone());
        return out;
    }
    let k = 1;
    for (let i = 1; i < N; i++) {
        const d = total * (i / N);
        while (k < acc.length - 1 && acc[k] < d) k++;
        const span = Math.max(1e-6, acc[k] - acc[k - 1]);
        out.push(ctrl[k - 1].clone().lerp(ctrl[k], THREE.MathUtils.clamp((d - acc[k - 1]) / span, 0, 1)));
    }
    out.push(ctrl[ctrl.length - 1].clone());
    return out;
}

// 0 = fully slack (drape/hang), 1 = pulled to working length (straight)
// Driven by chord→L0 take-up only. Tension must NOT make a short chord look taut
// (that caused "straight then stretch like rubber" while the hook rose).
export function ropeTautness(THREE, chord, L0, tension, swl) {
    const rest = Math.max(0.2, L0 || chord);
    const c = Math.max(0.001, chord);
    if (c >= rest - 0.012) return 1.0;
    const slackFrac = THREE.MathUtils.clamp((rest - c) / Math.max(0.1, rest * 0.5), 0, 1);
    const lengthTaut = 1 - slackFrac;
    // Tiny load hint only in the last ~8% of take-up
    const near = c >= rest * 0.92;
    const loadTaut = near
        ? THREE.MathUtils.clamp((tension || 0) / Math.max(0.08, (swl || 5) * 0.12), 0, 0.25)
        : 0;
    const t = THREE.MathUtils.clamp(lengthTaut * 0.92 + loadTaut * 0.08, 0, 1);
    return t * t * (3 - 2 * t);
}

export function polylineLength(pts) {
    let acc = 0;
    for (let i = 1; i < pts.length; i++) acc += pts[i].distanceTo(pts[i - 1]);
    return acc;
}

// Bending-stiffness (EI) differentiated min bend radius: springy wire (>=9.5d) vs articulated chain vs flat webbing
export function ropeMinBendRadius(THREE, ropeR, meta) {
    const diaMm = (meta && Number(meta.diaMm) > 0) ? Number(meta.diaMm) : Math.max(14, (ropeR || 0.024) * 2000);
    const matKey = (meta && (meta.slingType || meta.grade)) || 'wire';
    const prof = resolveMaterialSlackBendingProfile(matKey, diaMm);
    return THREE.MathUtils.clamp(prof.minBendRadiusM, 0.010, 0.44);
}

export function enforceMinBendRadius(THREE, pts, minR) {
    if (!pts || pts.length < 3 || !(minR > 0.05)) return pts;
    for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < pts.length - 1; i++) {
            const a = pts[i - 1];
            const b = pts[i];
            const c = pts[i + 1];
            const ba = new THREE.Vector3().subVectors(a, b);
            const bc = new THREE.Vector3().subVectors(c, b);
            const la = ba.length();
            const lc = bc.length();
            if (la < 1e-5 || lc < 1e-5) continue;
            ba.multiplyScalar(1 / la);
            bc.multiplyScalar(1 / lc);
            const cos = THREE.MathUtils.clamp(ba.dot(bc), -1, 1);
            const ang = Math.acos(cos);
            const turn = Math.PI - ang;
            const maxTurn = Math.min(1.15, ((la + lc) * 0.5) / minR);
            if (turn <= maxTurn + 0.02) continue;
            // Flatten toward chord — increases local R
            const mid = a.clone().lerp(c, 0.5);
            const t = THREE.MathUtils.clamp(1 - maxTurn / Math.max(1e-4, turn), 0.1, 0.72);
            b.lerp(mid, t * 0.62);
        }
    }
    return pts;
}

// Hard eject any sample still inside the cargo shell (single-pad, no double-padding)
export function ejectFromCargoSolid(worldPt, pad, solid, deps) {
    const { state, RIG, activeCargoVisual } = deps;
    if (!solid) return worldPt.clone();
    const loc = cargoLocalFromWorld(worldPt, deps);
    const sfEject = activeCargoVisual && activeCargoVisual.userData && activeCargoVisual.userData.trueSurfaceField;
    const plainBoxEject = [
        'container', 'container_20ft_glb', 'iso20hc', 'iso40', 'container_40ft_glb', 'iso40hc', 'iso45hc', 'container10', 'iso53hc',
        'reefer', 'reefer20', 'reefer40', 'reefer45hc', 'halfheight', 'drybulk', 'crate',
        'flatrack', 'flatrack20', 'flatrack40hc', 'flatrack45hc', 'flatrack20fixed', 'flatrack40fixed',
        'platform', 'platform20', 'opentop', 'opentop20', 'opentop40', 'opentop40hc', 'hardtop20', 'hardtop40', 'hardtop40hc'
    ];
    if (sfEject && (sfEject.detectedSphere || !plainBoxEject.includes(state.cargoType)) && RIG && RIG.projectPointOntoTrueCargoSurface) {
        return cargoWorldFromLocal(
            RIG.projectPointOntoTrueCargoSurface(loc, pad || 0.015, state.cargoType, state, sfEject, false),
            deps
        );
    }
    const dx = Math.abs(loc.x - solid.ox) - solid.hx;
    const dy = Math.abs(loc.y - solid.oy) - solid.hy;
    const dz = Math.abs(loc.z - solid.oz) - solid.hz;
    if (dx >= 0 || dy >= 0 || dz >= 0) {
        if (dx <= 0 && dz <= 0 && loc.y < solid.roofY && (solid.roofY - loc.y) < 2.2) {
            loc.y = solid.roofY;
            return cargoWorldFromLocal(loc, deps);
        }
        return worldPt.clone();
    }
    let depth = -dx;
    let nx = Math.sign(loc.x - solid.ox) || 1, ny = 0, nz = 0;
    if (-dy < depth) { depth = -dy; nx = 0; ny = Math.sign(loc.y - solid.oy) || 1; nz = 0; }
    if (-dz < depth) { depth = -dz; nx = 0; ny = 0; nz = Math.sign(loc.z - solid.oz) || 1; }
    if (loc.y >= solid.oy - solid.hy * 0.05 && -dy <= depth * 1.35 + 0.02) {
        depth = -dy; nx = 0; ny = 1; nz = 0;
    }
    loc.x += nx * (depth + 0.002);
    loc.y += ny * (depth + 0.002);
    loc.z += nz * (depth + 0.002);
    return cargoWorldFromLocal(loc, deps);
}
