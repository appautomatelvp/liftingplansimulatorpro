/**
 * rigging/hook_pool — hook block, pad-eyes, sling pool
 * Split from legacy god-file (strangler Phase 2). Shared scope via assemble.
 */
/**
 * rigging — part of the lifting simulator.
 * Builds authentic 3D rigging hardware (multi-sheave hook block, forged J-hook,
 * interlocked oval master link, ASME BTH-1 bored pad-eyes, Crosby G-2130/G-2150
 * shackles, eye-spliced thimbles/ferrules, and inline rigging turnbuckles).
 */

        const _hookPoolDeps = {
            get THREE() { return THREE; },
            get state() { return state; },
            get phy() { return phy; },
            get MATS() { return MATS; },
            get GFX() { return typeof GFX !== 'undefined' ? GFX : null; },
            get scene() { return typeof scene !== 'undefined' ? scene : null; },
            get HOOK_MASTER_OFFSET_Y() { return HOOK_MASTER_OFFSET_Y; },
            get padEyeMeshes() { return padEyeMeshes; },
            get hwMeshes() { return hwMeshes; },
            get forceArrows() { return forceArrows; },
            get sling3DPool() { return sling3DPool; },
            get customHwMeshes() { return typeof customHwMeshes !== 'undefined' ? customHwMeshes : null; },
            get createArticulated3DSling() { return createArticulated3DSling; },
            get createInlineTurnbuckleGroup() { return createInlineTurnbuckleGroup; },
            get createSlingEyeTerminationGroup() { return createSlingEyeTerminationGroup; },
            get RIG() { return typeof RIG !== 'undefined' ? RIG : null; },
            get CHAIN_NOMINAL_PITCH() { return CHAIN_NOMINAL_PITCH; },
            get CHAIN_LINK_GEO() { return CHAIN_LINK_GEO; },
            get CHAIN_NEST_PITCH() { return CHAIN_NEST_PITCH; },
            get WIRE_SEG_GEO() { return WIRE_SEG_GEO; },
            get createOvalChainLinkGroup() { return createOvalChainLinkGroup; },
            get resolveDeckOogGeometry() { return typeof resolveDeckOogGeometry === 'function' ? resolveDeckOogGeometry : null; },
            get activeCargoVisual() { return typeof activeCargoVisual !== 'undefined' ? activeCargoVisual : null; },
            get beamSegments() { return typeof beamSegments === 'function' ? beamSegments : null; },
            get segmentEnds() { return segmentEnds; },
            get beamCollisionRadius() { return typeof beamCollisionRadius === 'function' ? beamCollisionRadius : null; },
            get supportY() { return supportY; },
            get closestOnSegments() { return closestOnSegments; },
            get ejectFromCargoSolid() { return ejectFromCargoSolid; }
        };

        function createVariableTubeGeometry(curve, tubularSegments, radialSegments, radiusFn) {
            return GFX.HookPoolModules.createVariableTubeGeometry(THREE, curve, tubularSegments, radialSegments, radiusFn);
        }
        function createForgedCraneHookGroup() { return GFX.HookPoolModules.createForgedCraneHookGroup(_hookPoolDeps); }
        function createHookCheekPlateGeometry(depth) { return GFX.HookPoolModules.createHookCheekPlateGeometry(THREE, depth); }
        function buildHookAndRiggingPool() {
            const built = GFX.HookPoolModules.buildHookAndRiggingPool(_hookPoolDeps);
            hookAssemblyGroup = built.hookAssemblyGroup;
            masterLinkMesh = built.masterLinkMesh;
            plumbLineMesh = built.plumbLineMesh;
            cargoRootGroup = built.cargoRootGroup;
            cogIndicatorGroup = built.cogIndicatorGroup;
            cogDropLine = built.cogDropLine;
            spreaderRootGroup = built.spreaderRootGroup;
            return built;
        }
        function createOvalMasterLink(height, width, radius) { return GFX.HookPoolModules.createOvalMasterLink(height, width, radius, _hookPoolDeps); }
        function createBoredLugGeometry(baseHalfW, baseY, holeY, outerR, boreR, thickness) {
            return GFX.HookPoolModules.createBoredLugGeometry(THREE, baseHalfW, baseY, holeY, outerR, boreR, thickness);
        }
        function createBossRingGeometry(outerR, boreR, thickness) { return GFX.HookPoolModules.createBossRingGeometry(THREE, outerR, boreR, thickness); }
        function createDraggablePadEye(lpIndex) { return GFX.HookPoolModules.createDraggablePadEye(lpIndex, _hookPoolDeps); }

        function hardwareCrownOffset(type, scale) { return GFX.HookPoolModules.hardwareCrownOffset(type, scale); }
        function hardwareTubeRadius(type, scale) { return GFX.HookPoolModules.hardwareTubeRadius(type, scale); }
        function wireEyeFerruleExit(scale) { return GFX.HookPoolModules.wireEyeFerruleExit(scale); }
        function masterLinkHookBearingInset(scale) { return GFX.HookPoolModules.masterLinkHookBearingInset(scale); }
        function chainEndLinkTubeRadius(scale) { return GFX.HookPoolModules.chainEndLinkTubeRadius(scale); }
        function chainTopAssemblyLength(scale) { return GFX.HookPoolModules.chainTopAssemblyLength(scale); }
        function chainEndPathInset(scale, parentKind) { return GFX.HookPoolModules.chainEndPathInset(scale, parentKind, state); }
        function slingEyeScaleFromMeta(meta, look) { return GFX.HookPoolModules.slingEyeScaleFromMeta(meta, look, THREE); }
        function buildHardwareMesh(type) { return GFX.HookPoolModules.buildHardwareMesh(type, _hookPoolDeps); }

        function createHelicalWireStrandGeometry(radius = 0.018, length = 1.0, radialSegs = 18, heightSegs = 6) {
            return GFX.HookPoolModules.createHelicalWireStrandGeometry(THREE, radius, length, radialSegs, heightSegs);
        }
        function createRoundSlingWrinkleGeometry(radius = 0.018, length = 1.0, radialSegs = 16, heightSegs = 6) {
            return GFX.HookPoolModules.createRoundSlingWrinkleGeometry(THREE, radius, length, radialSegs, heightSegs);
        }
        function createChainEndHardwareGroup(isTop = true) { return GFX.HookPoolModules.createChainEndHardwareGroup(isTop, _hookPoolDeps); }
        function createRoundSlingTagGroup() { return GFX.HookPoolModules.createRoundSlingTagGroup(THREE); }
        function createGrommetSeizingEyeGroup() { return GFX.HookPoolModules.createGrommetSeizingEyeGroup(_hookPoolDeps); }
        function createSlingEyeTerminationGroup() { return GFX.HookPoolModules.createSlingEyeTerminationGroup(_hookPoolDeps); }
        function createWebEyeSleeveGroup() { return GFX.HookPoolModules.createWebEyeSleeveGroup(_hookPoolDeps); }
        function createInlineTurnbuckleGroup() { return GFX.HookPoolModules.createInlineTurnbuckleGroup(_hookPoolDeps); }
        function buildSlingLibraryPreviewMesh(presetId) { return GFX.HookPoolModules.buildSlingLibraryPreviewMesh(presetId, _hookPoolDeps); }

        const _hookPoolGeo = GFX.HookPoolModules.createSharedSlingGeometries(THREE);
        const {
            StadiumCurve,
            CHAIN_LINK_MAJOR,
            CHAIN_LINK_TUBE,
            CHAIN_LINK_STRAIGHT,
            CHAIN_LINK_GEO,
            CHAIN_NOMINAL_PITCH,
            CHAIN_NEST_PITCH,
            WIRE_SEG_GEO,
            ROUND_SEG_GEO,
            WEB_SEG_GEO,
            GROMMET_SEG_GEO
        } = _hookPoolGeo;

        function mergeBufferGeometries(geos) { return GFX.HookPoolModules.mergeBufferGeometries(THREE, geos); }
        function createGrommetDoubleStrandGeometry(radius = 0.013, length = 1.0, sep = 0.024) {
            return GFX.HookPoolModules.createGrommetDoubleStrandGeometry(THREE, radius, length, sep);
        }
        function createOvalChainLinkGroup() { return GFX.HookPoolModules.createOvalChainLinkGroup(_hookPoolDeps); }
        function createArticulated3DSling(numSegments, numLinks) {
            return GFX.HookPoolModules.createArticulated3DSling(numSegments, numLinks, _hookPoolDeps);
        }

        function releaseLocalBox(q, cx, cy, cz, hx, hy, hz, biasUp) {
            return GFX.HookPoolModules.releaseLocalBox(q, cx, cy, cz, hx, hy, hz, biasUp);
        }
        function pushOutOfCargoShellLocal(localPt, pad, biasUp) {
            return GFX.HookPoolModules.pushOutOfCargoShellLocal(localPt, pad, biasUp, _hookPoolDeps);
        }
        function pushOutOfCargoShellWorld(worldPt, pad, biasUp) {
            return GFX.HookPoolModules.pushOutOfCargoShellWorld(worldPt, pad, biasUp, _hookPoolDeps);
        }
        function cargoShellTopWorldY(worldX, worldZ, radiusMargin) {
            return GFX.HookPoolModules.cargoShellTopWorldY(worldX, worldZ, radiusMargin, _hookPoolDeps);
        }

        function releaseBox(q, center, quat, hx, hy, hz) { return GFX.HookPoolModules.releaseBox(THREE, q, center, quat, hx, hy, hz); }
        function releaseCapsule(q, a, b, rad) { return GFX.HookPoolModules.releaseCapsule(THREE, q, a, b, rad); }
        function releaseSphere(q, x, y, z, rad) { return GFX.HookPoolModules.releaseSphere(THREE, q, x, y, z, rad); }
        function endSolidId(end) { return GFX.HookPoolModules.endSolidId(end); }
        function cargoLocalFromWorld(worldPt) { return GFX.HookPoolModules.cargoLocalFromWorld(worldPt, _hookPoolDeps); }
        function cargoWorldFromLocal(localPt) { return GFX.HookPoolModules.cargoWorldFromLocal(localPt, _hookPoolDeps); }
        function cargoWrapSolid(pad) { return GFX.HookPoolModules.cargoWrapSolid(pad, _hookPoolDeps); }
        function cargoLocalRoofY(lx, lz, pad) { return GFX.HookPoolModules.cargoLocalRoofY(lx, lz, pad, _hookPoolDeps); }
        function cargoRoofAtXZ(worldX, worldZ, pad) { return GFX.HookPoolModules.cargoRoofAtXZ(worldX, worldZ, pad, _hookPoolDeps); }
        function liftRopeOntoCargoRoof(worldPt, pad) { return GFX.HookPoolModules.liftRopeOntoCargoRoof(worldPt, pad, _hookPoolDeps); }
        function pushPointClear(p, rad, skip) { return GFX.HookPoolModules.pushPointClear(p, rad, skip, _hookPoolDeps); }
        function chordNeedsRoofDrape(a, b, samples, pad) { return GFX.HookPoolModules.chordNeedsRoofDrape(a, b, samples, pad, _hookPoolDeps); }
        function ropeSkip(p, ends, allowA, allowB) { return GFX.HookPoolModules.ropeSkip(p, ends, allowA, allowB); }
        function keepRopeClear(pts, rad, allowA, allowB) { return GFX.HookPoolModules.keepRopeClear(pts, rad, allowA, allowB, _hookPoolDeps); }
        function settleRope(pts, rad, allowA, allowB) { return GFX.HookPoolModules.settleRope(pts, rad, allowA, allowB, _hookPoolDeps); }
        function seedTautCornerWrap(pointA, pointB, solid, pad, minBendR) {
            return GFX.HookPoolModules.seedTautCornerWrap(pointA, pointB, solid, pad, minBendR, _hookPoolDeps);
        }
        function routeRopeAroundCargo(pts, pad) { return GFX.HookPoolModules.routeRopeAroundCargo(pts, pad, _hookPoolDeps); }
        function routeRopeAroundBeams(pts, rad, allowA, allowB) {
            return GFX.HookPoolModules.routeRopeAroundBeams(pts, rad, allowA, allowB, _hookPoolDeps);
        }
        function trimRopeLength(pts, maxLen) { return GFX.HookPoolModules.trimRopeLength(THREE, pts, maxLen); }

        // Force polyline arc length ≈ L0 with ends pinned (inextensible sling).
        // Too long → take up toward chord; too short → deepen vertical gravity belly ONLY (never scale horizontal X/Z!).
        function fitPathToFixedLength(pts, pointA, pointB, L0, solid, pad) {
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
                const loc = cargoLocalFromWorld(p);
                if (Math.abs(loc.x - solid.ox) <= solid.hx && Math.abs(loc.z - solid.oz) <= solid.hz && loc.y >= solid.bottomY - 0.10) {
                    const roofY = cargoRoofAtXZ(p.x, p.z, pad * 0.35);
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

        function resamplePolyline(ctrl, count) {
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
        function ropeTautness(chord, L0, tension, swl) {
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

        function polylineLength(pts) {
            let acc = 0;
            for (let i = 1; i < pts.length; i++) acc += pts[i].distanceTo(pts[i - 1]);
            return acc;
        }

        // Heavy steel wire: min bend radius ≈ 8–12× rope diameter (no sharp folds)
        function ropeMinBendRadius(ropeR, meta) {
            const dia = Math.max(0.014, (ropeR || 0.024) * 2);
            const stiff = (meta && (meta.grade === 'g80' || meta.grade === 'g100')) ? 6.5 : 10.0;
            return THREE.MathUtils.clamp(dia * stiff, 0.16, 0.42);
        }

        function enforceMinBendRadius(pts, minR) {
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
        function ejectFromCargoSolid(worldPt, pad, solid) {
            if (!solid) return worldPt.clone();
            const loc = cargoLocalFromWorld(worldPt);
            const sfEject = activeCargoVisual && activeCargoVisual.userData && activeCargoVisual.userData.trueSurfaceField;
            const plainBoxEject = ['container', 'container_20ft_glb', 'iso20hc', 'iso40', 'container_40ft_glb', 'iso40hc', 'iso45hc', 'container10', 'iso53hc', 'reefer', 'reefer20', 'halfheight', 'drybulk', 'crate'];
            if (sfEject && (sfEject.detectedSphere || !plainBoxEject.includes(state.cargoType)) && typeof RIG !== 'undefined' && RIG.projectPointOntoTrueCargoSurface) {
                return cargoWorldFromLocal(RIG.projectPointOntoTrueCargoSurface(loc, pad || 0.015, state.cargoType, state, sfEject, false));
            }
            const dx = Math.abs(loc.x - solid.ox) - solid.hx;
            const dy = Math.abs(loc.y - solid.oy) - solid.hy;
            const dz = Math.abs(loc.z - solid.oz) - solid.hz;
            if (dx >= 0 || dy >= 0 || dz >= 0) {
                if (dx <= 0 && dz <= 0 && loc.y < solid.roofY && (solid.roofY - loc.y) < 2.2) {
                    loc.y = solid.roofY;
                    return cargoWorldFromLocal(loc);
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
            return cargoWorldFromLocal(loc);
        }

        // Corner/edge drape under gravity: sit ON the lid, large-R roll, then catenary belly to B
        function seedSurfaceDrape(pointA, pointB, solid, pad, targetLen, minBendR) {
            const locA = cargoLocalFromWorld(pointA);
            const locB = cargoLocalFromWorld(pointB);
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

            const wRoof = cargoWorldFromLocal(roofStart);
            const wFilletIn = cargoWorldFromLocal(filletIn);
            const wLeave = cargoWorldFromLocal(leave);

            // Supported length (no free belly yet)
            let supported = pointA.distanceTo(wRoof) + wRoof.distanceTo(wFilletIn) + (Math.PI * 0.5 * R);
            const freeChord = wLeave.distanceTo(pointB);
            const hangBudget = Math.max(0, targetLen - supported - freeChord);

            const ctrl = [pointA.clone()];

            // A → lid: soft drop with gravity belly, then sit ON the roof
            for (let i = 1; i <= 5; i++) {
                const t = i / 5;
                const p = pointA.clone().lerp(wRoof, t);
                // Free-air sag before touchdown
                const slackDrop = Math.max(0, pointA.y - sitY);
                if (t < 1 && slackDrop > 0.05) {
                    p.y -= Math.min(slackDrop * 0.35, hangBudget * 0.15 + 0.08) * Math.sin(t * Math.PI);
                }
                const roofY = cargoRoofAtXZ(p.x, p.z, pad * 0.5);
                if (roofY != null && t > 0.45) p.y = Math.max(p.y, roofY);
                ctrl.push(p);
            }
            ctrl[ctrl.length - 1].copy(wRoof);

            // Across lid to fillet — keep glued to sitY (đúng trọng lực: nằm trên nóc)
            for (let i = 1; i <= 6; i++) {
                const p = wRoof.clone().lerp(wFilletIn, i / 6);
                const roofY = cargoRoofAtXZ(p.x, p.z, pad * 0.5);
                p.y = roofY != null ? roofY : sitY;
                // Tiny mid-span belly on long lid runs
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
                ctrl.push(cargoWorldFromLocal(loc));
            }
            ctrl[ctrl.length - 1].copy(wLeave);

            // Free span leave → B: true catenary belly (độ võng theo trọng lực)
            const freeLen = Math.max(freeChord, freeChord + hangBudget);
            const freeCat = catenaryPoints(wLeave, pointB, freeLen, 12);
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
        function settleSoftRope(pts, targetLen, pad, ends, allowA, allowB, gravityScale, solid, minBendR) {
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
                    // Over the lid footprint: glue down onto the roof (contact), don't float
                    if (solid) {
                        const roofY = cargoRoofAtXZ(pts[i].x, pts[i].z, pad * 0.35);
                        if (roofY != null) {
                            if (pts[i].y < roofY + 0.35) pts[i].y = Math.max(pts[i].y, roofY);
                            // If settle pulled below, sit on lid
                            if (pts[i].y < roofY) pts[i].y = roofY;
                        } else {
                            pts[i] = ejectFromCargoSolid(pts[i], pad * 0.7, solid);
                        }
                    }
                    pts[i] = pushPointClear(pts[i], pad * 0.7, ropeSkip(pts[i], ends, allowA, allowB));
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
                if (minBendR > 0.05 && it === iters - 1) enforceMinBendRadius(pts, minBendR);
                pts[0].copy(ends[0]);
                pts[pts.length - 1].copy(ends[1]);
                // Re-glue lid contacts after bend pass
                if (solid) {
                    for (let i = 1; i < pts.length - 1; i++) {
                        const roofY = cargoRoofAtXZ(pts[i].x, pts[i].z, pad * 0.35);
                        if (roofY != null && pts[i].y < roofY + 0.25) {
                            pts[i].y = Math.max(pts[i].y, roofY);
                        } else if (roofY == null) {
                            pts[i] = ejectFromCargoSolid(pts[i], pad * 0.7, solid);
                        }
                    }
                }
            }
            return pts;
        }

        // Soft inextensible rope/chain: drapes under gravity, conforms to solids, straightens only as tautness→1
        function solveDrapedRopePath(pointA, pointB, fixedLen, ropeR, allowA, allowB, meta) {
            const N = 40;
            const down = new THREE.Vector3(0, -1, 0);
            const m = meta || {};
            if (m.broken) {
                const chordBr = Math.max(0.001, pointA.distanceTo(pointB));
                const ropeLen = Math.max(chordBr, fixedLen || chordBr);
                const hung = catenaryPoints(pointA, pointB, ropeLen, N);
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
            const needsRoof = chordNeedsRoofDrape(pointA, pointB, 18, pad);
            const solid = cargoWrapSolid(pad);
            const tautness = THREE.MathUtils.clamp(m.tautness != null ? m.tautness : (slack <= 0.02 ? 1 : 0), 0, 1);
            const minR = ropeMinBendRadius(ropeR, m);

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
                const locA = cargoLocalFromWorld(pointA);
                const locB = cargoLocalFromWorld(pointB);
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
                const locA = cargoLocalFromWorld(pointA);
                const locB = cargoLocalFromWorld(pointB);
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
            const mustWrapExterior = !!(solid && (needsRoof || spanCrossesSolid) && chordNeedsRoofDrape(pointA, pointB, 24, pad));
            const tautWrap = mustWrapExterior && (tautness >= 0.55 || slack <= 0.12);
            const canDrape = L0 >= minCorner - 0.05;
            const useLidDrape = !!(solid && spanCrossesSolid && !tautWrap
                && canDrape && (needsRoof || (slack > 0.06 && endsNearRoof)));
            const wrapTarget = mustWrapExterior ? Math.max(targetLen, minCorner + pad) : targetLen;

            let pts;
            if (tautWrap) {
                const seed = seedTautCornerWrap(pointA, pointB, solid, pad, minR);
                pts = resamplePolyline(seed, N);
            } else if (useLidDrape) {
                const seed = seedSurfaceDrape(pointA, pointB, solid, pad, wrapTarget, minR);
                pts = resamplePolyline(seed, N);
            } else {
                const cat = catenaryPoints(pointA, pointB, targetLen, N);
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
                settleSoftRope(pts, wrapTarget, pad, ends, allowA, allowB, grav, solid, minR);
            }

            if (tautWrap && solid) {
                // Keep the corner-wrap silhouette; never blend back toward a piercing chord
                // or glue free-air nodes onto the roof lid (that made the false 90° kink).
                for (let i = 1; i < pts.length - 1; i++) {
                    const locI = cargoLocalFromWorld(pts[i]);
                    const belowCrest = locI.y < solid.roofY + pad;
                    const onFlankBand = Math.abs(locI.z - solid.oz) >= solid.hz - pad * 2
                        || Math.abs(locI.x - solid.ox) >= solid.hx - pad * 2;
                    if (belowCrest && onFlankBand) {
                        pts[i] = ejectFromCargoSolid(pts[i], pad, solid);
                    } else {
                        const dx = Math.abs(locI.x - solid.ox) - solid.hx;
                        const dy = Math.abs(locI.y - solid.oy) - solid.hy;
                        const dz = Math.abs(locI.z - solid.oz) - solid.hz;
                        if (dx < 0 && dy < 0 && dz < 0) pts[i] = ejectFromCargoSolid(pts[i], pad, solid);
                    }
                }
            } else if (useLidDrape && solid) {
                pts = fitPathToFixedLength(pts, pointA, pointB, wrapTarget, solid, pad);
                for (let i = 1; i < pts.length - 1; i++) {
                    const locI = cargoLocalFromWorld(pts[i]);
                    if (Math.abs(locI.x - solid.ox) <= solid.hx && Math.abs(locI.z - solid.oz) <= solid.hz) {
                        const roofY = cargoRoofAtXZ(pts[i].x, pts[i].z, pad * 0.35);
                        if (roofY != null && pts[i].y < roofY) pts[i].y = roofY;
                    } else {
                        pts[i] = ejectFromCargoSolid(pts[i], pad, solid);
                    }
                }
                pts = fitPathToFixedLength(pts, pointA, pointB, wrapTarget, solid, pad);
            } else if (!mustWrapExterior) {
                pts = fitPathToFixedLength(pts, pointA, pointB, targetLen, null, pad);
            }

            pts = routeRopeAroundCargo(pts, pad);
            pts[0].copy(pointA);
            pts[pts.length - 1].copy(pointB);
            return pts;
        }

        function slingPathPoints(pointA, pointB, fixedLen, meta) {
            return solveDrapedRopePath(pointA, pointB, fixedLen, 0.024, ['hook'], [], meta || { role: 'leg', broken: false });
        }

        // Broken stub path: whip may swing the tip, but the settled shape is a
        // near-vertical hang under the pin — tip points straight down (no fishhook).
        function buildBrokenStubHangPath(pin, tip, ropeLen, N, settleAmt) {
            const n = Math.max(4, N | 0);
            const L = Math.max(0.12, ropeLen || pin.distanceTo(tip));
            const settle = THREE.MathUtils.clamp(settleAmt != null ? settleAmt : 0, 0, 1);
            // Blend tip toward vertical hang under pin as settle → 1
            const floorY = (typeof supportY === 'function') ? supportY(pin.x, pin.z) + 0.03 : (pin.y - L);
            const hangTip = new THREE.Vector3(
                pin.x,
                pin.y - Math.min(L * 0.995, Math.max(0.12, pin.y - floorY)),
                pin.z
            );
            if (typeof pushPointClear === 'function') {
                hangTip.copy(pushPointClear(hangTip, 0.03, new Set()));
                if (hangTip.y > pin.y - 0.05) {
                    hangTip.set(pin.x, pin.y - Math.min(L * 0.9, 0.35), pin.z);
                }
            }
            const end = tip.clone().lerp(hangTip, settle * 0.92);
            // Keep tip at/below pin and within rest length
            if (end.y > pin.y - 0.02) end.y = pin.y - 0.06;
            const rel = end.clone().sub(pin);
            const dist = rel.length();
            if (dist > L && dist > 1e-6) end.copy(pin).addScaledVector(rel.multiplyScalar(1 / dist), L);

            const pts = [];
            for (let i = 0; i <= n; i++) {
                const t = i / n;
                // Mostly straight hang; tiny pendulum bow only while still swinging
                const swing = (1 - settle) * 0.18;
                const bow = Math.sin(Math.PI * t) * swing;
                const p = pin.clone().lerp(end, t);
                // Lateral bow in the pin→tip horizontal direction (not upward)
                const latx = end.x - pin.x;
                const latz = end.z - pin.z;
                const latLen = Math.hypot(latx, latz);
                if (latLen > 1e-5 && swing > 0.01) {
                    p.x += (-latz / latLen) * bow * latLen;
                    p.z += (latx / latLen) * bow * latLen;
                }
                // Force monotonic drop — never climb toward the tip
                if (i > 0 && p.y > pts[i - 1].y - 0.001) {
                    p.y = pts[i - 1].y - Math.max(0.004, (pin.y - end.y) / n);
                }
                pts.push(p);
            }
            pts[0].copy(pin);
            pts[pts.length - 1].copy(end);
            // Last segment always faces down
            if (pts.length >= 2) {
                const last = pts[pts.length - 1];
                const prev = pts[pts.length - 2];
                if (last.y >= prev.y) last.y = prev.y - 0.02;
                // When settled, straighten last third onto the vertical
                if (settle > 0.35) {
                    for (let i = Math.floor(pts.length * 0.55); i < pts.length; i++) {
                        const t = (i - Math.floor(pts.length * 0.55)) / Math.max(1, pts.length - 1 - Math.floor(pts.length * 0.55));
                        const y = THREE.MathUtils.lerp(pts[Math.floor(pts.length * 0.55)].y, end.y, t);
                        pts[i].x = THREE.MathUtils.lerp(pts[i].x, end.x, settle);
                        pts[i].z = THREE.MathUtils.lerp(pts[i].z, end.z, settle);
                        pts[i].y = Math.min(pts[i].y, y);
                    }
                    pts[pts.length - 1].copy(end);
                }
            }
            return pts;
        }

        // True hanging-cable (catenary) curve for a rope of exact length ropeLen between A and B.
        // Solves  sqrt(s^2 - v^2) = 2a*sinh(h/(2a))  for the catenary parameter a (h = horizontal span,
        // v = height difference), so slack rope hangs under gravity exactly like a real cable.
        function trueCatenaryPoints(A, B, ropeLen, N) {
            const dx = B.x - A.x, dz = B.z - A.z;
            const h = Math.hypot(dx, dz);
            const v = B.y - A.y;
            if (h < 0.03 || !(ropeLen > Math.abs(v) + 1e-4)) return null;
            const r = Math.sqrt(Math.max(0, ropeLen * ropeLen - v * v)) / h;
            if (!(r > 1.000001)) return null;
            // sinh(u)/u = r, u = h/(2a)  (monotonic in u>0)
            let lo = 1e-6, hi = 1;
            while (Math.sinh(hi) / hi < r && hi < 600) hi *= 2;
            for (let k = 0; k < 60; k++) {
                const mid = 0.5 * (lo + hi);
                if (Math.sinh(mid) / mid < r) lo = mid; else hi = mid;
            }
            const u = 0.5 * (lo + hi);
            const a = h / (2 * u);
            if (!isFinite(a) || a <= 0) return null;
            const x0 = h / 2 - a * Math.atanh(THREE.MathUtils.clamp(v / ropeLen, -0.999999, 0.999999));
            const yAt = x => a * (Math.cosh((x - x0) / a) - Math.cosh(x0 / a));
            const yEnd = yAt(h);
            const ux = dx / h, uz = dz / h;
            const pts = [];
            for (let i = 0; i <= N; i++) {
                const x = h * i / N;
                // remove residual numerical error so ends land exactly on A and B
                const y = yAt(x) + (v - yEnd) * (x / h);
                pts.push(new THREE.Vector3(A.x + ux * x, A.y + y, A.z + uz * x));
            }
            pts[0].copy(A);
            pts[N].copy(B);
            return pts;
        }

        function catenaryPoints(A, B, ropeLen, segCount) {
            const straight = A.distanceTo(B);
            const N = segCount || 20;
            if (!(ropeLen > straight + 0.004)) return null;
            const trueCat = trueCatenaryPoints(A, B, ropeLen, N);
            if (trueCat) return trueCat;

            // Near-vertical span (h < 0.06m): form a natural vertical U-loop with tiny lateral separation
            // so the downward and upward strands do not fold 180° onto the exact same line.
            const dx = B.x - A.x, dz = B.z - A.z;
            const h = Math.hypot(dx, dz);
            const spreadDir = new THREE.Vector3();
            if (h > 1e-4) {
                spreadDir.set(dx / h, 0, dz / h);
            } else {
                const mid = A.clone().add(B).multiplyScalar(0.5).sub(phy.cargoPos || new THREE.Vector3());
                mid.y = 0;
                if (mid.lengthSq() > 1e-4) spreadDir.copy(mid.normalize());
                else spreadDir.set(1, 0, 0);
            }
            const spreadAmp = h < 0.06 ? Math.min(0.035, 0.5 * (0.06 - h) + 0.015) : 0;

            const dyBias = THREE.MathUtils.clamp((A.y - B.y) / Math.max(0.5, ropeLen), -0.35, 0.35);
            const buildSag = sag => {
                const pts = [A.clone()];
                for (let i = 1; i < N; i++) {
                    const t = i / N;
                    const s = Math.sin(t * Math.PI) * (1 + 0.22 * dyBias * (t - 0.5));
                    const p = new THREE.Vector3().lerpVectors(A, B, t);
                    p.y -= sag * s;
                    if (spreadAmp > 0) {
                        p.addScaledVector(spreadDir, spreadAmp * Math.sin(t * Math.PI));
                    }
                    pts.push(p);
                }
                pts.push(B.clone());
                return pts;
            };
            const arcLen = pts => polylineLength(pts);
            let lo = 0;
            let hi = Math.max(ropeLen - straight, ropeLen * 0.85);
            for (let k = 0; k < 14; k++) {
                const mid = 0.5 * (lo + hi);
                if (arcLen(buildSag(mid)) < ropeLen) lo = mid;
                else hi = mid;
            }
            return buildSag(0.5 * (lo + hi));
        }

        function tensionQuaternion(fromWorld, toWorld) {
            const yAxis = toWorld.clone().sub(fromWorld);
            if (yAxis.lengthSq() < 1e-8) yAxis.set(0, 1, 0);
            else yAxis.normalize();
            const down = new THREE.Vector3(0, -1, 0);
            const normal = new THREE.Vector3().crossVectors(yAxis, down);
            if (normal.lengthSq() < 1e-6) {
                const fallback = Math.abs(yAxis.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
                normal.crossVectors(yAxis, fallback);
            }
            normal.normalize();
            const xAxis = new THREE.Vector3().crossVectors(yAxis, normal).normalize();
            const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
            return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
        }

        function pathLeaveArrive(from, to, len, role, index) {
            // Clean pin→pin tangents for shackle aiming. Do NOT project onto the cargo roof —
            // that yanked arrive sideways along the lid and twisted shackles ~90° off the sling.
            const leave = new THREE.Vector3().subVectors(to, from);
            const arrive = new THREE.Vector3().subVectors(from, to);
            if (leave.lengthSq() < 1e-8) leave.set(0, 1, 0);
            if (arrive.lengthSq() < 1e-8) arrive.set(0, 1, 0);
            return { leave: leave.normalize(), arrive: arrive.normalize(), pts: null };
        }

        function restRopeOnCargo(pts) {
            if (!pts || pts.length < 3) return pts;
            for (let i = 1; i < pts.length - 1; i++) {
                pts[i] = pushOutOfCargoShellWorld(pts[i], 0.026);
            }
            return pts;
        }

        /** Chaikin corner-cutting — softens long gãy-đốt polylines into fluid bends. */
        function smoothSlingPolyline(pts, passes) {
            if (!pts || pts.length < 3) return pts || [];
            let cur = pts.map(p => p.clone());
            const nPass = Math.max(1, Math.min(3, passes | 0));
            for (let pass = 0; pass < nPass; pass++) {
                const next = [cur[0].clone()];
                for (let i = 0; i < cur.length - 1; i++) {
                    const a = cur[i];
                    const b = cur[i + 1];
                    next.push(a.clone().lerp(b, 0.25));
                    next.push(a.clone().lerp(b, 0.75));
                }
                next.push(cur[cur.length - 1].clone());
                // Keep endpoints exact; trim if explosion of points
                next[0].copy(pts[0]);
                next[next.length - 1].copy(pts[pts.length - 1]);
                cur = next;
            }
            return cur;
        }

        function resampleSlingPath(pts, segments) {
            const count = Math.max(1, segments);
            if (!pts || pts.length < 2) return pts || [];
            const acc = [0];
            for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
            const total = acc[acc.length - 1];
            const out = [pts[0].clone()];
            if (total < 1e-5) {
                for (let s = 1; s <= count; s++) out.push(pts[pts.length - 1].clone());
                return out;
            }
            let k = 1;
            for (let s = 1; s < count; s++) {
                const d = total * (s / count);
                while (k < acc.length - 1 && acc[k] < d) k++;
                const span = Math.max(1e-6, acc[k] - acc[k - 1]);
                const t = THREE.MathUtils.clamp((d - acc[k - 1]) / span, 0, 1);
                out.push(pts[k - 1].clone().lerp(pts[k], t));
            }
            out.push(pts[pts.length - 1].clone());
            return out;
        }

