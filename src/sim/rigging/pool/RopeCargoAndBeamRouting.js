// @purpose: Điều hướng đoạn dây cáp vòng qua thân hàng, dầm ngáng và cắt giới hạn chiều dài

import {
    cargoLocalFromWorld,
    cargoWorldFromLocal,
    cargoWrapSolid
} from './CargoWrapSolidAndRoof.js';
import { pushPointClear, ropeSkip } from './RopeClearanceAndWrap.js';

// If a rendered segment still cuts the cargo solid, push the crest to the
// nearest exterior flank / roof-edge — never drag mid-span across the lid.
export function routeRopeAroundCargo(pts, pad, deps) {
    const { state, RIG, activeCargoVisual, ejectFromCargoSolid } = deps;
    if (!pts || pts.length < 2) return pts || [];
    const sfRoute = activeCargoVisual && activeCargoVisual.userData && activeCargoVisual.userData.trueSurfaceField;
    const plainBoxRoute = [
        'container', 'container_20ft_glb', 'iso20hc', 'iso40', 'container_40ft_glb', 'iso40hc', 'iso45hc', 'container10', 'iso53hc',
        'reefer', 'reefer20', 'reefer40', 'reefer45hc', 'halfheight', 'drybulk', 'crate',
        'flatrack', 'flatrack20', 'flatrack40hc', 'flatrack45hc', 'flatrack20fixed', 'flatrack40fixed',
        'platform', 'platform20', 'opentop', 'opentop20', 'opentop40', 'opentop40hc', 'hardtop20', 'hardtop40', 'hardtop40hc'
    ];
    if (sfRoute && (sfRoute.detectedSphere || !plainBoxRoute.includes(state.cargoType)) && RIG && RIG.conformPathToTrueCargoSurface) {
        const locOut = RIG.conformPathToTrueCargoSurface(
            pts.map(pt => cargoLocalFromWorld(pt, deps)),
            pad || 0.015,
            state.cargoType,
            state,
            sfRoute,
            false
        );
        return locOut.map(pt => cargoWorldFromLocal(pt, deps));
    }
    const solid = cargoWrapSolid(pad, deps);
    if (!solid) return pts.map(p => p.clone());
    const ropePad = Math.max(0.02, pad || 0.028);
    let out = pts.map(p => p.clone());
    const ends = [out[0].clone(), out[out.length - 1].clone()];

    for (let pass = 0; pass < 2; pass++) {
        const next = [out[0].clone()];
        let changed = false;
        for (let i = 0; i < out.length - 1; i++) {
            const a = out[i];
            const b = out[i + 1];
            let deepest = null;
            for (let s = 1; s <= 10; s++) {
                const t = s / 11;
                const w = a.clone().lerp(b, t);
                const loc = cargoLocalFromWorld(w, deps);
                const dx = Math.abs(loc.x - solid.ox) - solid.hx;
                const dy = Math.abs(loc.y - solid.oy) - solid.hy;
                const dz = Math.abs(loc.z - solid.oz) - solid.hz;
                if (dx < 0 && dy < 0 && dz < 0) {
                    const depth = Math.min(-dx, -dy, -dz);
                    if (!deepest || depth > deepest.depth) deepest = { loc, depth };
                }
            }
            if (deepest) {
                const loc = deepest.loc.clone();
                const toX = solid.hx - Math.abs(loc.x - solid.ox);
                const toZ = solid.hz - Math.abs(loc.z - solid.oz);
                const toRoof = solid.roofY - loc.y;
                const clear = Math.min(0.014, ropePad * 0.55);
                const crestLocal = loc.clone();
                // Snap to the nearest exterior face / roof-edge corner — no outward loop
                if (toRoof + 0.06 < Math.min(toX, toZ)) {
                    crestLocal.y = solid.roofY + clear * 0.5;
                    if (toX <= toZ) crestLocal.x = solid.ox + Math.sign(loc.x - solid.ox || 1) * (solid.hx + clear);
                    else crestLocal.z = solid.oz + Math.sign(loc.z - solid.oz || 1) * (solid.hz + clear);
                } else if (toX <= toZ) {
                    crestLocal.x = solid.ox + Math.sign(loc.x - solid.ox || 1) * (solid.hx + clear);
                } else {
                    crestLocal.z = solid.oz + Math.sign(loc.z - solid.oz || 1) * (solid.hz + clear);
                }
                next.push(cargoWorldFromLocal(crestLocal, deps));
                changed = true;
            }
            next.push(b.clone());
        }
        out = next;
        for (let i = 1; i < out.length - 1; i++) {
            out[i] = ejectFromCargoSolid(out[i], ropePad, solid);
        }
        out[0].copy(ends[0]);
        out[out.length - 1].copy(ends[1]);
        if (!changed) break;
    }
    return out;
}

// Node-only tests miss a common failure mode: a rendered segment can pass
// through a beam while both end nodes are outside it. Route every crossing
// around the beam's outer capsule, with a small bridge over its upper skin.
export function routeRopeAroundBeams(pts, rad, allowA, allowB, deps) {
    const { THREE, phy, beamCollisionRadius, beamSegments, segmentEnds, closestOnSegments } = deps;
    if (!pts || pts.length < 2) return pts || [];
    const ends = [pts[0].clone(), pts[pts.length - 1].clone()];
    let out = pts.map(p => p.clone());
    const ropeRadius = Math.max(0.012, rad || 0.024);

    for (let pass = 0; pass < 2; pass++) {
        const next = [out[0].clone()];
        let changed = false;
        for (let i = 0; i < out.length - 1; i++) {
            const a = out[i];
            const b = out[i + 1];
            const mid = a.clone().lerp(b, 0.5);
            const skip = ropeSkip(mid, ends, allowA, allowB);
            let best = null;

            (phy.beams || []).forEach(beam => {
                if (skip.has('beam:' + beam.id)) return;
                const beamRadius = typeof beamCollisionRadius === 'function'
                    ? beamCollisionRadius(beam)
                    : (beam.radius || 0.12);
                const need = beamRadius + ropeRadius;
                const segments = typeof beamSegments === 'function' ? beamSegments(beam) : [segmentEnds(beam)];
                segments.forEach(segment => {
                    const hit = closestOnSegments(a, b, segment[0], segment[1]);
                    const distance = hit.pa.distanceTo(hit.pb);
                    if (distance >= need || (best && distance >= best.distance)) return;
                    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(beam.q).normalize();
                    let normal = distance > 1e-5
                        ? hit.pa.clone().sub(hit.pb).multiplyScalar(1 / distance)
                        : up.clone();
                    // A rope landing on steel takes the upper external path;
                    // this avoids a visually implausible under-cut through it.
                    if (normal.dot(up) < 0.25) normal = up;
                    best = { hit, distance, need, normal };
                });
            });

            if (best) {
                const direction = b.clone().sub(a);
                if (direction.lengthSq() > 1e-8) direction.normalize();
                else direction.set(1, 0, 0);
                const crest = best.hit.pb.clone().addScaledVector(best.normal, best.need + 0.006);
                const run = Math.min(Math.max(0.05, best.need * 1.15), a.distanceTo(b) * 0.42);
                const pre = crest.clone().addScaledVector(direction, -run);
                const post = crest.clone().addScaledVector(direction, run);
                next.push(pre, crest, post);
                changed = true;
            }
            next.push(b.clone());
        }
        out = next;
        for (let i = 1; i < out.length - 1; i++) {
            out[i] = pushPointClear(out[i], ropeRadius, ropeSkip(out[i], ends, allowA, allowB), deps);
        }
        out[0].copy(ends[0]);
        out[out.length - 1].copy(ends[1]);
        if (!changed) break;
    }
    return out;
}

export function trimRopeLength(THREE, pts, maxLen) {
    if (!pts || pts.length < 2) return { pts: pts || [], reached: true };
    const out = [pts[0].clone()];
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
        const step = pts[i].distanceTo(out[out.length - 1]);
        if (acc + step > maxLen + 1e-4) {
            const t = (maxLen - acc) / Math.max(1e-6, step);
            out.push(out[out.length - 1].clone().lerp(pts[i], THREE.MathUtils.clamp(t, 0, 1)));
            return { pts: out, reached: false };
        }
        acc += step;
        out.push(pts[i].clone());
    }
    return { pts: out, reached: true };
}
