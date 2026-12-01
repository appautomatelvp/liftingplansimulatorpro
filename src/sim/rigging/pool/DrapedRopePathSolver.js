// @purpose: Bộ giải quỹ đạo dây cáp mềm không giãn rủ quanh kiện hàng và điểm dây sling

import {
    cargoLocalFromWorld,
    cargoWrapSolid,
    cargoRoofAtXZ
} from './CargoWrapSolidAndRoof.js';
import {
    chordNeedsRoofDrape,
    seedTautCornerWrap
} from './RopeClearanceAndWrap.js';
import { routeRopeAroundCargo } from './RopeCargoAndBeamRouting.js';
import {
    fitPathToFixedLength,
    resamplePolyline,
    ropeMinBendRadius,
    ejectFromCargoSolid
} from './RopeLengthAndBendSolver.js';
import { catenaryPoints } from './CatenaryAndPolylineUtils.js';
import { seedSurfaceDrape, settleSoftRope } from './SoftRopeSurfaceDrape.js';

// Soft inextensible rope/chain: drapes under gravity, conforms to solids, straightens only as tautness→1
export function solveDrapedRopePath(pointA, pointB, fixedLen, ropeR, allowA, allowB, meta, deps) {
    const { THREE } = deps;
    const N = 40;
    const down = new THREE.Vector3(0, -1, 0);
    const m = meta || {};
    if (m.broken) {
        const chordBr = Math.max(0.001, pointA.distanceTo(pointB));
        const ropeLen = Math.max(chordBr, fixedLen || chordBr);
        const hung = catenaryPoints(pointA, pointB, ropeLen, N, deps);
        if (hung && hung.length > 2) return hung;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const t = i / N;
            const p = new THREE.Vector3().lerpVectors(pointA, pointB, t);
            p.addScaledVector(down, 0.22 * Math.sin(t * Math.PI) * Math.max(0, ropeLen - chordBr));
            pts.push(p);
        }
        pts[0].copy(pointA);
        pts[N].copy(pointB);
        return pts;
    }

    const chord = Math.max(0.001, pointA.distanceTo(pointB));
    // Exact working length — never draw longer than L0 just because the drape seed is long
    const L0 = Math.max(0.2, fixedLen || chord);
    const targetLen = L0;
    const slack = Math.max(0, L0 - chord);
    const ends = [pointA.clone(), pointB.clone()];
    const pad = Math.max(0.028, (ropeR || 0.024) + 0.006);
    const needsRoof = chordNeedsRoofDrape(pointA, pointB, 18, pad, deps);
    const solid = cargoWrapSolid(pad, deps);
    const tautness = THREE.MathUtils.clamp(m.tautness != null ? m.tautness : (slack <= 0.02 ? 1 : 0), 0, 1);
    const minR = ropeMinBendRadius(THREE, ropeR, m);

    // Overstretched / fully taut + clear air → straight working line
    if (chord >= L0 - 0.012 && !needsRoof) {
        const pts = [];
        for (let i = 0; i <= N; i++) pts.push(new THREE.Vector3().lerpVectors(pointA, pointB, i / N));
        return pts;
    }
    if (tautness > 0.97 && !needsRoof) {
        const pts = [];
        for (let i = 0; i <= N; i++) pts.push(new THREE.Vector3().lerpVectors(pointA, pointB, i / N));
        return pts;
    }

    // Check whether the A→B span actually crosses over/into the main solid footprint in local (X, Z)
    let spanCrossesSolid = false;
    let endsNearRoof = false;
    if (solid) {
        const locA = cargoLocalFromWorld(pointA, deps);
        const locB = cargoLocalFromWorld(pointB, deps);
        const marginY = 1.5;
        const nearY = (Math.max(locA.y, locB.y) >= solid.bottomY - marginY) && (Math.min(locA.y, locB.y) <= solid.roofY + 4.0);
        endsNearRoof = (Math.max(locA.y, locB.y) >= solid.roofY - 0.45);

        if (nearY) {
            const bothOutsidePosX = (locA.x - solid.ox > solid.hx + pad * 0.5) && (locB.x - solid.ox > solid.hx + pad * 0.5);
            const bothOutsideNegX = (locA.x - solid.ox < -solid.hx - pad * 0.5) && (locB.x - solid.ox < -solid.hx - pad * 0.5);
            const bothOutsidePosZ = (locA.z - solid.oz > solid.hz + pad * 0.5) && (locB.z - solid.oz > solid.hz + pad * 0.5);
            const bothOutsideNegZ = (locA.z - solid.oz < -solid.hz - pad * 0.5) && (locB.z - solid.oz < -solid.hz - pad * 0.5);

            if (!bothOutsidePosX && !bothOutsideNegX && !bothOutsidePosZ && !bothOutsideNegZ) {
                for (let s = 0; s <= 16; s++) {
                    const t = s / 16;
                    const lx = locA.x + (locB.x - locA.x) * t;
                    const lz = locA.z + (locB.z - locA.z) * t;
                    if (Math.abs(lx - solid.ox) <= solid.hx + pad * 0.5 && Math.abs(lz - solid.oz) <= solid.hz + pad * 0.5) {
                        spanCrossesSolid = true;
                        break;
                    }
                }
            }
        }
    }

    // If the free chord would pierce the shell: taut legs wrap the flank→corner
    // then go straight up to the high pin. Slack legs may still drape on the lid.
    let minCorner = chord;
    let sideWrapLen = chord;
    if (solid && (spanCrossesSolid || needsRoof)) {
        const locA = cargoLocalFromWorld(pointA, deps);
        const locB = cargoLocalFromWorld(pointB, deps);
        const locHigh = locA.y >= locB.y ? locA : locB;
        const locLow = locA.y >= locB.y ? locB : locA;
        const climb = Math.max(0, solid.roofY - locLow.y);
        const freeAir = Math.hypot(
            locHigh.x - THREE.MathUtils.clamp(locLow.x, solid.ox - solid.hx, solid.ox + solid.hx),
            Math.max(0, locHigh.y - solid.roofY),
            locHigh.z - (Math.abs(locLow.z - solid.oz) >= Math.abs(locLow.x - solid.ox)
                ? solid.oz + Math.sign(locLow.z - solid.oz || 1) * solid.hz
                : locLow.z)
        );
        sideWrapLen = climb + freeAir + minR * 0.5;
        minCorner = Math.max(chord + minR * 0.35, sideWrapLen);
    }
    const mustWrapExterior = !!(solid && (needsRoof || spanCrossesSolid) && chordNeedsRoofDrape(pointA, pointB, 24, pad, deps));
    const tautWrap = mustWrapExterior && (tautness >= 0.55 || slack <= 0.12);
    const canDrape = L0 >= minCorner - 0.05;
    const useLidDrape = !!(solid && spanCrossesSolid && !tautWrap
        && canDrape && (needsRoof || (slack > 0.06 && endsNearRoof)));
    const wrapTarget = mustWrapExterior ? Math.max(targetLen, minCorner + pad) : targetLen;

    let pts;
    if (tautWrap) {
        const seed = seedTautCornerWrap(pointA, pointB, solid, pad, minR, deps);
        pts = resamplePolyline(THREE, seed, N);
    } else if (useLidDrape) {
        const seed = seedSurfaceDrape(pointA, pointB, solid, pad, wrapTarget, minR, deps);
        pts = resamplePolyline(THREE, seed, N);
    } else {
        const cat = catenaryPoints(pointA, pointB, targetLen, N, deps);
        if (cat && cat.length > 2) {
            pts = cat;
        } else {
            pts = [pointA.clone()];
            const sag = Math.min(slack * 0.55, Math.max(0.12, slack * 0.42));
            for (let i = 1; i < N; i++) {
                const t = i / N;
                const p = new THREE.Vector3().lerpVectors(pointA, pointB, t);
                p.y -= sag * Math.sin(t * Math.PI);
                pts.push(p);
            }
            pts.push(pointB.clone());
        }
    }

    pts[0].copy(pointA);
    pts[pts.length - 1].copy(pointB);

    if (useLidDrape && tautness < 0.92) {
        const grav = (1 - tautness) * (0.7 + Math.min(1.0, slack / Math.max(0.2, targetLen * 0.15)));
        settleSoftRope(pts, wrapTarget, pad, ends, allowA, allowB, grav, solid, minR, deps);
    }

    if (tautWrap && solid) {
        for (let i = 1; i < pts.length - 1; i++) {
            const locI = cargoLocalFromWorld(pts[i], deps);
            const belowCrest = locI.y < solid.roofY + pad;
            const onFlankBand = Math.abs(locI.z - solid.oz) >= solid.hz - pad * 2
                || Math.abs(locI.x - solid.ox) >= solid.hx - pad * 2;
            if (belowCrest && onFlankBand) {
                pts[i] = ejectFromCargoSolid(pts[i], pad, solid, deps);
            } else {
                const dx = Math.abs(locI.x - solid.ox) - solid.hx;
                const dy = Math.abs(locI.y - solid.oy) - solid.hy;
                const dz = Math.abs(locI.z - solid.oz) - solid.hz;
                if (dx < 0 && dy < 0 && dz < 0) pts[i] = ejectFromCargoSolid(pts[i], pad, solid, deps);
            }
        }
    } else if (useLidDrape && solid) {
        pts = fitPathToFixedLength(pts, pointA, pointB, wrapTarget, solid, pad, deps);
        for (let i = 1; i < pts.length - 1; i++) {
            const locI = cargoLocalFromWorld(pts[i], deps);
            if (Math.abs(locI.x - solid.ox) <= solid.hx && Math.abs(locI.z - solid.oz) <= solid.hz) {
                const roofY = cargoRoofAtXZ(pts[i].x, pts[i].z, pad * 0.35, deps);
                if (roofY != null && pts[i].y < roofY) pts[i].y = roofY;
            } else {
                pts[i] = ejectFromCargoSolid(pts[i], pad, solid, deps);
            }
        }
        pts = fitPathToFixedLength(pts, pointA, pointB, wrapTarget, solid, pad, deps);
    } else if (!mustWrapExterior) {
        pts = fitPathToFixedLength(pts, pointA, pointB, targetLen, null, pad, deps);
    }

    pts = routeRopeAroundCargo(pts, pad, deps);
    pts[0].copy(pointA);
    pts[pts.length - 1].copy(pointB);
    return pts;
}

export function slingPathPoints(pointA, pointB, fixedLen, meta, deps) {
    return solveDrapedRopePath(pointA, pointB, fixedLen, 0.024, ['hook'], [], meta || { role: 'leg', broken: false }, deps);
}
