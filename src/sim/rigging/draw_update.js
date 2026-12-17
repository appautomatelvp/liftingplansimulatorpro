/**
 * rigging/draw_update — rope draw / nhomSnug visuals
 * Split from legacy god-file (strangler Phase 2). Shared scope via assemble.
 */
        // ---------------------------------------------------------------------------------
        // Slack cable morphology is solved by a persistent material-aware XPBD chain.
        // ---------------------------------------------------------------------------------
        function simulateSlackRope(slingObj, A, B, L, pad, allowA, allowB, material, diameterMm) {
            const N = slingObj.numSegments;
            const normalizedMaterial = material === 'round_sling' || material === 'synthetic' ? 'web' : material;
            const cargoKey = `${state.cargoType}|${state.oogHasCargo !== false ? 1 : 0}|${state.oogTarp !== false ? 1 : 0}|${state.L.toFixed(2)}|${state.W.toFixed(2)}|${state.H.toFixed(2)}|${(state.oogOh || 0).toFixed(2)}|${(state.oogCargoH || 0).toFixed(2)}`;
            const invQ = phy.cargoQuat.clone().invert();
            const tmp = new THREE.Vector3();
            const loc = new THREE.Vector3();

            const isUpperRole = !!(slingObj.drawMeta && slingObj.drawMeta.role === 'upper');
            const solid = cargoWrapSolid(pad);
            const locA = cargoLocalFromWorld(A);
            const locB = cargoLocalFromWorld(B);
            const minEndLocalY = Math.min(locA.y, locB.y);
            const bothEndsAboveRoof = solid && (minEndLocalY >= solid.roofY - 0.65);

            // True 3D roof interior check: ONLY true when the point is actually inside the XZ footprint of `solid`
            const isOverRoofInterior = (w) => {
                if (!solid) return false;
                loc.copy(w).sub(phy.cargoPos).applyQuaternion(invQ);
                return (loc.y >= solid.bottomY - 0.15)
                    && Math.abs(loc.x - solid.ox) <= solid.hx + pad * 0.5
                    && Math.abs(loc.z - solid.oz) <= solid.hz + pad * 0.5;
            };

            // Only clamp to `solid.roofY` when the node is over the solid's XZ interior AND approaching from above
            const shouldClampToRoof = (w) => {
                if (!solid) return false;
                loc.copy(w).sub(phy.cargoPos).applyQuaternion(invQ);
                const isClosedBox = GFX?.CargoRiggingPool?.isClosedBoxIsoCargo
                    ? GFX.CargoRiggingPool.isClosedBoxIsoCargo(state)
                    : (state.cargoType === 'container' || state.cargoType === 'crate');
                if (isClosedBox) {
                    return Math.abs(loc.x) <= state.L * 0.5 + pad * 0.5 && Math.abs(loc.z) <= state.W * 0.5 + pad * 0.5;
                }
                const isFlatRackType = GFX?.CargoRiggingPool?.isDeckOogCargoType
                    ? GFX.CargoRiggingPool.isDeckOogCargoType(state)
                    : (state.cargoType === 'flatrack' || state.cargoType === 'flatrack20' || state.cargoType === 'platform' || state.cargoType === 'platform20');
                if (isFlatRackType) {
                    const hasCargo = state.oogHasCargo !== false;
                    if (hasCargo && isOverRoofInterior(w)) {
                        return isUpperRole || bothEndsAboveRoof || (loc.y >= solid.roofY - 0.25);
                    }
                    return false;
                }
                const isOpenTopType = state.cargoType === 'opentop' || state.cargoType === 'opentop40'
                    || state.cargoType === 'opentop40hc' || state.cargoType === 'halfheight'
                    || ((state.cargoType === 'hardtop20' || state.cargoType === 'hardtop40' || state.cargoType === 'hardtop40hc') && state.isoVariant === 'openRoof');
                if (isOpenTopType) {
                    return isOverRoofInterior(w) && (isUpperRole || bothEndsAboveRoof || loc.y >= solid.roofY - 0.25);
                }
                return isOverRoofInterior(w) && (bothEndsAboveRoof || loc.y >= solid.roofY - 0.25);
            };

            const outsideShell = (w) => {
                loc.copy(w).sub(phy.cargoPos).applyQuaternion(invQ);
                const o = pushOutOfCargoShellLocal(loc, pad, false);
                return o.distanceToSquared(loc) < 1e-10;
            };

            const clearExternalSolids = (p) => {
                const skip = ropeSkip(p, [A, B], allowA, allowB);
                const cleared = pushPointClear(p, pad, skip);
                p.copy(cleared);
            };

            const collide = (p, from) => {
                const prevPos = from ? from.clone() : null;
                let onHorizontalSurface = false;
                const floorY = supportY(p.x, p.z) + pad;
                if (p.y <= floorY + 0.004) {
                    p.y = floorY;
                    onHorizontalSurface = true;
                }
                if (shouldClampToRoof(p)) {
                    const roofY = cargoRoofAtXZ(p.x, p.z, pad);
                    if (roofY != null && p.y <= roofY + 0.004) {
                        p.y = roofY;
                        onHorizontalSurface = true;
                    }
                }
                if (!outsideShell(p)) {
                    if (from && outsideShell(from)) {
                        const STEPS = 8;
                        let lastOut = from;
                        for (let s = 1; s <= STEPS; s++) {
                            tmp.lerpVectors(from, p, s / STEPS);
                            if (tmp.y < floorY) tmp.y = floorY;
                            if (outsideShell(tmp)) { lastOut = tmp.clone(); } else break;
                        }
                        p.copy(lastOut);
                    }
                    tmp.copy(p).sub(phy.cargoPos).applyQuaternion(invQ);
                    const biasUp = shouldClampToRoof(p);
                    const out = pushOutOfCargoShellLocal(tmp.clone(), pad, biasUp);
                    if (out.distanceToSquared(tmp) > 1e-10) {
                        if (out.y > tmp.y + 0.002) onHorizontalSurface = true;
                        p.copy(out).applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
                    }
                }
                if (p.y < floorY) {
                    p.y = floorY;
                    onHorizontalSurface = true;
                }
                if (shouldClampToRoof(p)) {
                    const roofY = cargoRoofAtXZ(p.x, p.z, pad);
                    if (roofY != null && p.y < roofY) {
                        p.y = roofY;
                        onHorizontalSurface = true;
                    }
                }
                clearExternalSolids(p);
                // Surface Coulomb friction damping when resting on a roof, deck, or ground
                if (onHorizontalSurface && prevPos) {
                    p.x = THREE.MathUtils.lerp(p.x, prevPos.x, 0.32);
                    p.z = THREE.MathUtils.lerp(p.z, prevPos.z, 0.32);
                }
            };

            const CableDynClass = (typeof XPBDCableDynamics !== 'undefined')
                ? XPBDCableDynamics
                : ((typeof RIG !== 'undefined' && RIG.CableDynamicsXPBD) ? RIG.CableDynamicsXPBD : null);
            if (!CableDynClass) {
                return (typeof fitPathToLength === 'function')
                    ? fitPathToLength(A, B, L, 20, pathMeta)
                    : [A.clone(), B.clone()];
            }
            const solver = slingObj.ropeSim;
            if (!(solver instanceof CableDynClass)
                || solver.segments !== N
                || solver.material !== normalizedMaterial
                || slingObj._ropeSimCargoKey !== cargoKey
                || Math.abs(solver.lengthM - L) > 0.25 * L + 0.1
                || solver.positions[0]?.distanceTo(A) > 1.2
                || solver.positions[N]?.distanceTo(B) > 1.2) {
                slingObj.ropeSim = new CableDynClass({ lengthM: L, diameterMm: diameterMm || 16, material: normalizedMaterial, segments: N });
                slingObj.ropeSim.reset(A, B);
                slingObj._ropeSimCargoKey = cargoKey;
                slingObj._settledFrames = 0;
            }
            const isIdleState = !!(Math.abs(phy.cargoVel?.y || 0) < 0.005 && Math.abs(phy.cargoVel?.x || 0) < 0.005 && Math.abs(phy.cargoVel?.z || 0) < 0.005);
            const settledCached = (typeof RIG !== 'undefined' && RIG.tryReuseSettledSlackRope)
                ? RIG.tryReuseSettledSlackRope(slingObj, A, B, L, cargoKey, isIdleState)
                : null;
            if (settledCached) {
                return settledCached;
            }
            const xpbdIters = 14;
            const result = slingObj.ropeSim.step(1 / 60, A, B, {
                iterations: xpbdIters,
                collide: (point, index, radius) => collide(point, slingObj.ropeSim.previous[index], radius)
            });
            result[0].copy(A);
            result[result.length - 1].copy(B);
            if (typeof RIG !== 'undefined' && RIG.recordSolvedSlackRope) {
                return RIG.recordSolvedSlackRope(slingObj, A, B, L, cargoKey, result, isIdleState);
            }
            return result;
        }

        function update3DSlingGeometry(slingObj, pointA, pointB, fixedLen, slingStyle, isOverloaded) {

            const meta = slingObj.drawMeta || {};
            const tagSling = (o) => {
                if (!o || !o.userData) return;
                o.userData.gearKind = 'sling';
                o.userData.gearRole = meta.role || 'leg';
                o.userData.gearIndex = meta.index || 0;
            };
            const end = pointB;
            slingObj.group.visible = true;
            slingObj.group.matrixWorldAutoUpdate = true;
            const chord = pointA.distanceTo(end);
            const ropeR = 0.024;
            const cable = (phy.cables || []).find(c => c.role === meta.role && c.index === meta.index);
            const allowA = cable && endSolidId(cable.a) ? [endSolidId(cable.a)] : ['hook'];
            const allowB = cable && endSolidId(cable.b) ? [endSolidId(cable.b)] : [];

            const pathMeta = Object.assign({}, meta, {
                tautness: meta.tautness != null ? meta.tautness : 0
            });
            const gradeNow = meta.grade || '';
            let look = meta.slingType || slingStyle || 'wire';
            if (meta.slingType) {
                look = meta.slingType;
            } else if (slingStyle) {
                look = slingStyle;
            } else if (meta.grade === 'g80' || meta.grade === 'g100') {
                look = 'chain';
            } else if (meta.grade === 'poly') {
                look = 'web';
            } else if (meta.grade === 'hmpe') {
                look = 'round_sling';
            } else {
                look = 'wire';
            }

            const isChainNow = look === 'chain';
            const isFlatNow = look === 'web' || look === 'round_sling';
            const endpointsStatic = Boolean(slingObj.visA && slingObj.visB && slingObj.visA.distanceToSquared(pointA) < 1e-7 && slingObj.visB.distanceToSquared(end) < 1e-7);
            const rafStagger = Boolean(phy._inRafStep && !state.demoActive && state.renderPerf?.level === 0 && endpointsStatic);
            if (rafStagger && isChainNow && slingObj._lastLook === 'chain' && !meta.broken && !meta.selected && !isOverloaded && (phy.cables?.length || 0) >= 6 && slingObj.linkInstances?.count > 0 && slingObj.pathPoints?.length >= 2) {
                if ((((phy._rafFrameTick || 0) + (meta.index || 0) + (meta.role === 'upper' ? 1 : 0)) & 1) === 1) return;
            }
            const diaNowM = Math.max(6, meta.diaMm || (isFlatNow ? 50 : (isChainNow ? 16 : 20))) / 1000;
            // Collision radius = real half-thickness of what is drawn (single contact radius, zero gap)
            const simPad = isChainNow ? 0.85 * diaNowM
                : (isFlatNow ? 0.006 : diaNowM * 0.5 + 0.001);
            // Bending stiffness: steel wire rope resists tight folds (~8x dia); chain and straps fold freely
            const simStiffR = (isChainNow || isFlatNow) ? 0 : Math.max(0.12, 8 * diaNowM);
            const actualTension = (cable && cable.tensionT) || 0;
            // A segment whose pins happen to be exactly one nominal length apart
            // is not automatically loaded.  With no transmitted force, allow the
            // small real seating/link clearance of a loose sling to show as a
            // gravity catenary rather than a visually impossible horizontal bar.
            // An intact upper bridle in a lifted assembly is carrying at least the
            // suspended beam/rigging mass, even when a particular solver substep
            // reports a near-zero impulse.  Do not turn that load path into a
            // visual catenary: it is a tension member while the load is airborne.
            // This is deliberately limited to the upper tier; auxiliary ropes and
            // unloaded lower/extra slings continue to drape under gravity.
            // Every intact upper leg terminates at a beam/frame with non-zero
            // self-weight. It is therefore a loaded tension path even while the
            // editor is showing the convenient pose-locked placement preview.
            // Manufactured working length — NEVER grows with pin distance (that looks like rubber)
            const workLen = Math.max(0.16, (fixedLen != null && fixedLen > 0.15) ? fixedLen : ((cable && cable.L0 > 0.2) ? cable.L0 : chord));

            // Take-up / set-down order (gravity):
            //  HOIST:  uppers (near hook) taut first under gear weight → then lowers → then cargo
            //  LOWER:  lowers (near cargo) go slack first → beam seats on cargo → then uppers slack
            const beamBody = (cable && cable.a && cable.a.kind === 'body') ? cable.a.body
                : (cable && cable.b && cable.b.kind === 'body' ? cable.b.body : null);
            const cargoRoofY = (typeof cargoCeilingUnderBeam === 'function' && beamBody)
                ? cargoCeilingUnderBeam(beamBody.x.x, beamBody.x.z, (typeof getRigSpec === 'function') ? getRigSpec() : null, beamBody)
                : ((phy.cargoPos ? phy.cargoPos.y : 0) + (state.H || 2.6) * 0.5);
            const beamOffCargo = !!(beamBody && !beamBody.isRestingOnCargo
                && beamBody.x.y > cargoRoofY + 0.06);
            const beamOnCargo = !!(beamBody && (
                beamBody.isRestingOnCargo
                || !beamOffCargo
                || (typeof beamIsSuspended === 'function' && !beamIsSuspended(beamBody))
            ));
            const beamResting = !!(meta.role === 'leg' && beamOnCargo && !beamOffCargo);
            const cargoSuspended = !state.poseLock && (phy.groundClearance || 0) > 0.05;

            const geometricallyTaut = !meta.broken && chord >= workLen - 0.015;
            // Nhớm cáp: ropes are taken up to the live pin span while cargo stays on the quay.
            // Must still DRAW straight — do not force a gravity belly just because poseLock
            // reports near-zero solver tension.
            const nhomSnug = !!(phy && (phy._nhomFreezeSpreader || (state.poseLock && state.holdCableLength)))
                && geometricallyTaut;
            // Uppers look taut when they reach workLen while the beam is off the lid or when carrying suspended cargo
            const upperCarryingGear = meta.role === 'upper' && !meta.broken && (
                (beamOffCargo && chord >= workLen - 0.04)
                || (cargoSuspended && actualTension > 0.05)
                || nhomSnug
            );
            const lowerCarryingSuspendedLoad = meta.role === 'leg' && !meta.broken
                && cargoSuspended && actualTension > 0.05
                && !(cable && typeof lowerLegIsUnloadedByTopFailure === 'function' && lowerLegIsUnloadedByTopFailure(cable));
            const unifiedCtrl = typeof window !== 'undefined' && Boolean(window.SafeLiftUnifiedPhysics?.isControlling?.());
            const unifiedSlack = unifiedCtrl && !meta.broken && chord < workLen * 0.995;
            const unifiedTaut = unifiedCtrl && !meta.broken && !unifiedSlack
                && Boolean(cable && !cable.slack && (cable.tensionT || 0) > 0.05);
            const physicallyTaut = !meta.broken && !unifiedSlack && (
                unifiedTaut
                || upperCarryingGear
                || lowerCarryingSuspendedLoad
                || nhomSnug
                || (geometricallyTaut && !beamResting
                    && !(meta.role === 'leg' && beamOnCargo && actualTension < 0.15))
            );

            // Phase 2: Hooke's Law elastic elongation ΔL_e = T·L0/(E·A) when load-bearing.
            // Slack morphology keeps manufactured L0 (arc-length ±1 mm via fitPath / PhysicalCableSolver).
            const tensionN = Math.max(0, actualTension) * 1000 * 9.81;
            const diaM = Math.max(0.006, diaNowM);
            const areaM2 = Math.PI * (diaM * 0.5) * (diaM * 0.5);
            const E_Pa = isChainNow ? 200e9 : (isFlatNow ? 5e9 : 100e9);
            const deltaLe = (physicallyTaut || upperCarryingGear || lowerCarryingSuspendedLoad)
                ? (tensionN * workLen) / Math.max(1e-8, E_Pa * areaM2)
                : 0;
            const renderLen = workLen + Math.min(0.08, deltaLe);
            if (cable) {
                cable._elasticElongationM = deltaLe;
                cable._renderArcTargetM = renderLen;
            }
            if (upperCarryingGear || lowerCarryingSuspendedLoad || nhomSnug) {
                pathMeta.tautness = 1;
            } else if (!physicallyTaut) {
                pathMeta.tautness = beamResting ? 0 : Math.min(pathMeta.tautness || 0, 0.35);
            }
            let rawPts;
            let usedDynamicXPBD = false;
            let usedConvexEdgeKink = false;
            const applyConvexDeflect = (pA, pB) => {
                const hasOogDeck = /flatrack|platform|opentop|halfheight|hardtop/i.test(state?.cargoType || '') && state?.oogHasCargo !== false;
                if (!hasOogDeck && Math.abs(pA.x - pB.x) < 0.35 && Math.abs(pA.z - pB.z) < 0.35) return null;
                return RIG?.solveAndApplySlingEdgeDeflection?.({
                    pointA: pA, pointB: pB, state, phy, cable, meta, simPad,
                    diaMm: diaNowM * 1000, tensionN, segments: slingObj.numSegments, allowA, allowB, activeCargoVisual
                }) || null;
            };
            const diaForCache = Math.max(6, meta.diaMm || (look === 'web' ? 50 : (look === 'chain' ? 16 : 20)));
            const isGeomSlack = !meta.broken && cable && workLen > 0.25 && chord < workLen * 0.995;
            if (isGeomSlack) { cable.tensionT = 0; cable.slack = true; }
            const refArcL0 = (cable && cable._liveL0 > 0.1) ? cable._liveL0 : workLen;
            const staleSlackArc = isGeomSlack && ((cable._morphArcM || 0) < refArcL0 * 0.985 || (cable._morphArcM || 0) > refArcL0 * 1.012);
            if (!staleSlackArc && typeof RIG !== 'undefined' && RIG.canReuseSettledSlingDraw && RIG.canReuseSettledSlingDraw({
                slingObj, meta, cable, pointA, end, renderLen, look, diaMm: diaForCache,
                physicallyTaut, beamResting, isOverloaded, state, phy, actualTension
            })) {
                if (cable && !cable.broken) {
                    cable._liveL0 = workLen;
                    if (isGeomSlack) cable._morphArcM = workLen;
                    cable._liveA = cable._liveA ? cable._liveA.copy(pointA) : pointA.clone();
                    cable._liveB = cable._liveB ? cable._liveB.copy(end) : end.clone();
                }
                slingObj.group.visible = true;
                slingObj.group.matrixWorldAutoUpdate = true;
                return;
            }
            if (typeof RIG !== 'undefined' && RIG.recordStaticSlingDraw) {
                RIG.recordStaticSlingDraw({
                    slingObj, pointA, end, renderLen, look, diaMm: diaForCache,
                    physicallyTaut, beamResting, meta, state, actualTension, angleDanger: Boolean(cable?._angleDanger)
                });
            }

            const isBrokenStub = !!meta.broken && !!meta.brokenHalf;
            const drapeOntoSolids = (pts) => {
                let out = pts;
                out = routeRopeAroundCargo(out, Math.max(simPad, simPad));
                if (typeof routeRopeAroundBeams === 'function') {
                    out = routeRopeAroundBeams(out, Math.max(simPad, 0.028), allowA, allowB);
                }
                return out;
            };

            if (isBrokenStub) {
                if (typeof window !== 'undefined' && window.SafeLiftDestructionFx?.isCrateShattered?.() && meta.brokenHalf === 'lower') {
                    slingObj.group.visible = false;
                    slingObj.group.matrixWorldAutoUpdate = false;
                    return;
                }
                slingObj.ropeSim = null;
                const unifiedStubPts = unifiedCtrl && cable
                    ? (meta.brokenHalf === 'lower' ? cable.unifiedWhipLowerPts : cable.unifiedWhipUpperPts)
                    : null;
                if (Array.isArray(unifiedStubPts) && unifiedStubPts.length >= 2) {
                    usedDynamicXPBD = true;
                    rawPts = unifiedStubPts.map((p) => p.clone());
                } else {
                    const br = cable && cable.break;
                    const settleAmt = br
                        ? (meta.brokenHalf === 'upper' ? (br.settleU || 0) : (br.settleL || 0))
                        : 0;
                    const ageSettle = br ? THREE.MathUtils.clamp(((br.age || 0) - (br.wasTaut ? 0.45 : 0.12)) / 0.7, 0, 1) : 1;
                    const settle = Math.max(settleAmt, ageSettle);
                    rawPts = (typeof RIG !== 'undefined' && RIG.stepBrokenWhipPath)
                        ? RIG.stepBrokenWhipPath(slingObj, br, meta, pointA, end, workLen, look, state, phy.cargoPos, phy.cargoQuat, supportY(pointA.x, pointA.z))
                        : null;
                    if (!rawPts) rawPts = buildBrokenStubHangPath(pointA, end, renderLen, slingObj.numSegments, settle);
                    else if (settle > 0.05) {
                        const hangPts = buildBrokenStubHangPath(pointA, end, renderLen, rawPts.length - 1, settle);
                        const blend = THREE.MathUtils.clamp((settle - 0.05) / 0.95, 0, 1);
                        for (let i = 1; i < rawPts.length && i < hangPts.length; i++) {
                            rawPts[i].lerp(hangPts[i], blend);
                        }
                    }
                    for (let i = 1; i < rawPts.length; i++) {
                        if (typeof pushPointClear === 'function') {
                            rawPts[i].copy(pushPointClear(rawPts[i], simPad + 0.02, new Set()));
                        }
                    }
                }
            } else if (unifiedSlack && cable && Array.isArray(cable.xpbdNodes) && cable.xpbdNodes.length >= 3) {
                slingObj.ropeSim = null;
                rawPts = cable.xpbdNodes.map((p) => p.clone());
                rawPts[0].copy(pointA);
                rawPts[rawPts.length - 1].copy(end);
            } else if (unifiedTaut) {
                slingObj.ropeSim = null;
                if (workLen > 0.25 && chord > workLen * 1.08 && cable && !cable.broken && typeof window !== 'undefined' && window.SafeLiftUnifiedPhysics?.cutCable) {
                    window.SafeLiftUnifiedPhysics.cutCable(cable.index ?? 0, cable.role || 'leg');
                }
                rawPts = [pointA.clone(), end.clone()];
                const kinkPtsU = applyConvexDeflect(pointA, end);
                if (kinkPtsU) { rawPts = kinkPtsU; usedConvexEdgeKink = true; }
                else if (meta.role !== 'upper' && typeof RIG !== 'undefined' && RIG.wrapTautCableAroundCargoHull) {
                    const wrappedRes = RIG.wrapTautCableAroundCargoHull({
                        pA: pointA, pB: end, cargoPos: phy.cargoPos, cargoQuat: phy.cargoQuat,
                        dims: state, cargoType: state.cargoType, tensionN, pad: Math.max(0.035, simPad)
                    });
                    if (wrappedRes.wrapped) { rawPts = wrappedRes.points; if (cable) cable._routedAroundSolid = true; }
                }
            } else if (!unifiedSlack && (physicallyTaut || upperCarryingGear)) {
                // Phase 2 taut: razor-straight. Use PCS only when T is high enough for its
                // taut branch (T>5 kN); otherwise a low-T call would wrongly droop.
                slingObj.ropeSim = null;
                const PCS = (typeof CAE !== 'undefined' && CAE.PhysicalCableSolver) || null;
                if (!state.demoActive && PCS && tensionN > 5000) {
                    try {
                        const solver = new PCS(Math.max(workLen, chord), Math.max(8, diaNowM * 1000), isChainNow ? 200 : 110, 24);
                        const floorY = (typeof supportY === 'function')
                            ? Math.min(supportY(pointA.x, pointA.z), supportY(end.x, end.z)) - 0.02
                            : -1e3;
                        const res = solver.solveCableCurve3D(pointA, end, Math.max(tensionN, 5001), floorY);
                        rawPts = (res.points || []).map((p) => new THREE.Vector3(p.x, p.y, p.z));
                        if (cable) {
                            cable._maxSagM = res.maxTransverseDeviationM || 0;
                            cable._morphArcM = res.actualArcLength || renderLen;
                        }
                        // Enforce < 2 mm sag visually for suspended load paths
                        if ((res.maxTransverseDeviationM || 0) > 0.002) {
                            rawPts = [pointA.clone(), end.clone()];
                        }
                    } catch (_) {
                        rawPts = [pointA.clone(), end.clone()];
                    }
                } else {
                    rawPts = [pointA.clone(), end.clone()];
                    if (cable) { cable._maxSagM = 0; cable._morphArcM = renderLen; }
                }
                if (!rawPts || rawPts.length < 2) rawPts = [pointA.clone(), end.clone()];
                const kinkPts = applyConvexDeflect(pointA, end);
                if (kinkPts) {
                    rawPts = kinkPts;
                    usedConvexEdgeKink = true;
                } else {
                    if (cable) { cable._kinks = null; cable._kinked = false; cable._routedAroundSolid = false; }
                    const sfTaut = activeCargoVisual && activeCargoVisual.userData && activeCargoVisual.userData.trueSurfaceField;
                    const plainBoxTaut = ['container', 'container_20ft_glb', 'iso20hc', 'iso40', 'container_40ft_glb', 'iso40hc', 'iso45hc', 'container10', 'iso53hc', 'reefer', 'reefer40', 'reefer20', 'halfheight', 'drybulk', 'crate'].includes(state.cargoType);
                    const isOogContainerType = ['flatrack', 'flatrack20', 'flatrack40hc', 'flatrack45hc', 'flatrack20fixed', 'flatrack40fixed', 'platform', 'platform20', 'opentop', 'opentop20', 'opentop40', 'opentop40hc'].includes(state.cargoType);
                    if (isOogContainerType && meta.role !== 'upper' && typeof routeRopeAroundCargo === 'function') {
                        rawPts = routeRopeAroundCargo(rawPts, Math.max(0.035, simPad));
                    } else if (sfTaut && (sfTaut.detectedSphere || !plainBoxTaut) && meta.role !== 'upper' && typeof RIG !== 'undefined' && RIG.conformPathToTrueCargoSurface) {
                        rawPts = RIG.conformPathToTrueCargoSurface(rawPts.map(cargoLocalFromWorld), simPad, state.cargoType, state, sfTaut, true).map(cargoWorldFromLocal);
                    } else if (!plainBoxTaut && meta.role !== 'upper' && typeof RIG !== 'undefined' && RIG.wrapTautCableAroundCargoHull) {
                        const wrappedRes = RIG.wrapTautCableAroundCargoHull({
                            pA: pointA, pB: end, cargoPos: phy.cargoPos, cargoQuat: phy.cargoQuat,
                            dims: { L: state.L, W: state.W, H: state.H }, cargoType: state.cargoType,
                            tensionN, pad: Math.max(0.035, simPad)
                        });
                        if (wrappedRes.wrapped) { rawPts = wrappedRes.points; if (cable) cable._radialCrushN = wrappedRes.radialCrushN; }
                    }
                    if (cable && rawPts.length > 2) cable._routedAroundSolid = true;
                }
            } else if (!meta.broken && renderLen > chord + 0.005) {
                // Every slack live cable uses the same persistent physical solver,
                // including pose-locked startup scenes; there is no static spline fallback.
                usedDynamicXPBD = true;
                rawPts = simulateSlackRope(
                    slingObj, pointA, end, renderLen,
                    simPad, allowA, allowB, look,
                    Math.max(6, meta.diaMm || (look === 'web' ? 50 : (look === 'chain' ? 16 : 20)))
                );
                if (cable) {
                    let arc = 0;
                    for (let i = 1; i < rawPts.length; i++) arc += rawPts[i].distanceTo(rawPts[i - 1]);
                    cable._morphArcM = arc;
                }
            } else {
                slingObj.ropeSim = null;
                rawPts = solveDrapedRopePath(pointA, end, renderLen, ropeR, allowA, allowB, pathMeta);
                rawPts = drapeOntoSolids(rawPts);
            }
            if (!physicallyTaut && !upperCarryingGear && !usedConvexEdgeKink && !isBrokenStub && !meta.broken && typeof RIG !== 'undefined' && RIG.computeSeamlessSlackTautBlend && workLen > 0.25 && chord / workLen > 0.990 && chord / workLen < 1.003 && Array.isArray(rawPts) && rawPts.length >= 2) {
                const slackCurve = rawPts.length > 2 ? rawPts : (catenaryPoints(pointA, end, Math.max(renderLen, chord + 0.01), 12) || rawPts);
                rawPts = RIG.computeSeamlessSlackTautBlend(THREE, { chordM: chord, restLengthM: workLen, slackPts: slackCurve, tautPts: [pointA.clone(), end.clone()] }).points;
            }
            // Soften jagged polylines, then FORCE arc length back to exact workLen (inextensible)
            if (!usedConvexEdgeKink && !physicallyTaut && rawPts && rawPts.length > 3 && (!usedDynamicXPBD || look === 'wire')) {
                rawPts = smoothSlingPolyline(rawPts, isChainNow ? 2 : (look === 'wire' ? 3 : 1));
                rawPts = drapeOntoSolids(rawPts);
            }
            const segCount = slingObj.numSegments;
            let pts = usedConvexEdgeKink ? rawPts : resampleSlingPath(rawPts, segCount);
            if (!usedConvexEdgeKink && !physicallyTaut && !isBrokenStub && typeof RIG !== 'undefined' && RIG.deflectSlackPolylineOutsideObstaclesSI && RIG.collectActiveSolidObstaclesSI) {
                const slackObs = (RIG.getFrameCachedSolidObstaclesSI || RIG.collectActiveSolidObstaclesSI)({ state, phy });
                const skipSet = new Set([...(allowA || []), ...(allowB || [])].filter((id) => id !== 'cargo'));
                const safeSlack = RIG.deflectSlackPolylineOutsideObstaclesSI(pts, slackObs, simPad, skipSet);
                if (safeSlack.length > pts.length) { pts = resampleSlingPath(safeSlack.map((p) => new THREE.Vector3(p.x, p.y, p.z)), segCount); pts._obstacleDraped = true; }
            }
            if (isBrokenStub && phy.cargoPos && typeof RIG !== 'undefined' && RIG.enforcePostSolveSurfaceGuard) {
                const q = phy.cargoQuat || new THREE.Quaternion();
                const parts = RIG.buildCargoCompoundSubParts ? RIG.buildCargoCompoundSubParts(state.cargoType, state) : [{ kind: 'box', cx: 0, cy: 0, cz: 0, hx: (state.L || 6) * 0.5, hy: (state.H || 2.5) * 0.5, hz: (state.W || 2.4) * 0.5 }];
                const cols = parts.map((p) => {
                    const half = new THREE.Vector3(p.hx, p.hy, p.hz);
                    return { center: new THREE.Vector3(p.cx, p.cy, p.cz).applyQuaternion(q).add(phy.cargoPos), half, halfExtents: half, quat: q, shapeType: p.kind, radius: p.radius, halfLen: p.halfLen };
                });
                RIG.enforcePostSolveSurfaceGuard(pts, Math.max(simPad, 0.02), cols, typeof supportY === 'function' ? supportY : 0);
            }
            if (!physicallyTaut && !isBrokenStub && meta.role === 'leg' && state.beamType === 'container_spreader' && typeof RIG !== 'undefined' && RIG.pushPointsOutsideCargoBox) {
                RIG.pushPointsOutsideCargoBox(pts, phy.cargoPos, phy.cargoQuat, { hx: (state.L || 12.192) * 0.5, hy: (state.H || 2.591) * 0.5, hz: (state.W || 2.438) * 0.5, pad: 0.03 });
            }
            if (!usedDynamicXPBD && !isBrokenStub && !physicallyTaut && pts && pts.length >= 3 && typeof fitPathToFixedLength === 'function') {
                const solid = typeof cargoWrapSolid === 'function' ? cargoWrapSolid(simPad) : null;
                pts = fitPathToFixedLength(pts, pointA, end, workLen, solid, simPad);
            }
            // Length fitting and resampling can move a previously routed catenary
            // back through the cargo shell. Resolve contacts on the final rendered
            // nodes so the visible rope never clips through a roof or crate.
            if (!usedDynamicXPBD && !isBrokenStub && !physicallyTaut && pts && pts.length >= 3 && typeof pushPointClear === 'function') {
                const endSkipA = ropeSkip(pointA, [pointA, end], allowA, allowB);
                const endSkipB = ropeSkip(end, [pointA, end], allowA, allowB);
                for (let i = 1; i < pts.length - 1; i++) {
                    const t = i / (pts.length - 1);
                    const skip = t < 0.5 ? endSkipA : endSkipB;
                    pts[i].copy(pushPointClear(pts[i], simPad, skip));
                    const supportY = cargoRoofAtXZ(pts[i].x, pts[i].z, simPad);
                    if (supportY != null && pts[i].y < supportY) pts[i].y = supportY;
                }
                GFX?.CargoRiggingPool?.projectPolylineOutsideCargoObbs?.(THREE, pts, {
                    state, phy, padM: Math.max(0.032, simPad), resolveDeckOogGeometry, endLockA: pointA, endLockB: end,
                    floorYSampler: typeof supportY === 'function' ? supportY : null
                });
            }
            pts[0].copy(pointA);
            if (!isBrokenStub) {
                pts[pts.length - 1].copy(end);
                if (cable && !cable.broken && typeof RIG !== 'undefined' && RIG.enforceCablePolylineArcLength) {
                    const padDrape = Math.max(0.032, simPad);
                    const fSampler = typeof supportY === 'function' ? supportY : null;
                    if (!physicallyTaut) GFX?.CargoRiggingPool?.projectPolylineOutsideCargoObbs?.(THREE, pts, { state, phy, padM: padDrape, resolveDeckOogGeometry, endLockA: pointA, endLockB: end, floorYSampler: fSampler });
                    const roofFloor = (meta.role === 'upper' && typeof cargoRoofAtXZ === 'function')
                        ? (cargoRoofAtXZ(0.5 * (pointA.x + end.x), 0.5 * (pointA.z + end.z), simPad) || 0) : 0;
                    const midRoof = (meta.role === 'upper' && pts.length >= 3 && typeof cargoRoofAtXZ === 'function')
                        ? (cargoRoofAtXZ(pts[pts.length >> 1].x, pts[pts.length >> 1].z, simPad) || 0) : 0;
                    const fY = Math.max(roofFloor, midRoof, fSampler ? Math.max(0.02, fSampler(pointA.x, pointA.z) + simPad) : 0.02);
                    cable._morphArcM = RIG.enforceCablePolylineArcLength(pts, pointA, end, workLen, { isTaut: physicallyTaut, floorY: fY, role: meta.role, isEdgeKinked: usedConvexEdgeKink, preserveObstacleDrape: Boolean(pts._obstacleDraped) });
                    if (!physicallyTaut) GFX?.CargoRiggingPool?.projectPolylineOutsideCargoObbs?.(THREE, pts, { state, phy, padM: padDrape, resolveDeckOogGeometry, endLockA: pointA, endLockB: end, floorYSampler: fSampler });
                    if (!physicallyTaut && typeof RIG.detectAntiGravitySlackArchSI === 'function' && typeof RIG.solveObstacleAwareGravityDrapeSI === 'function') {
                        const obsSlack = (RIG.getFrameCachedSolidObstaclesSI || RIG.collectActiveSolidObstaclesSI)?.({ state, phy }) || [];
                        const skipObs = new Set([...(allowA || []), ...(allowB || [])].filter((id) => id !== 'cargo'));
                        const arch = RIG.detectAntiGravitySlackArchSI(pts, pointA, end, obsSlack, { floorY: fY, skipObstacleIds: skipObs });
                        if (arch.hasUpwardArch) {
                            const fixedPts = RIG.solveObstacleAwareGravityDrapeSI(pointA, end, workLen, { segments: pts.length - 1, obstacles: obsSlack, skipObstacleIds: skipObs, padM: padDrape, floorY: fY });
                            for (let k = 0; k < pts.length && k < fixedPts.length; k++) pts[k].set(fixedPts[k].x, fixedPts[k].y, fixedPts[k].z);
                            GFX?.CargoRiggingPool?.projectPolylineOutsideCargoObbs?.(THREE, pts, { state, phy, padM: padDrape, resolveDeckOogGeometry, endLockA: pointA, endLockB: end, floorYSampler: fSampler });
                            if (slingObj.ropeSim?.positions?.length === pts.length) for (let k = 0; k < pts.length; k++) { slingObj.ropeSim.positions[k].copy(pts[k]); slingObj.ropeSim.previous[k]?.copy(pts[k]); }
                        }
                    }
                    cable.xpbdNodes = pts.map((p) => p.clone());
                    cable._liveL0 = workLen;
                    cable._liveA = cable._liveA ? cable._liveA.copy(pointA) : pointA.clone();
                    cable._liveB = cable._liveB ? cable._liveB.copy(end) : end.clone();
                    if (look !== 'chain') { cable._termSeatA = null; cable._termSeatB = null; }
                    if (chord < workLen * 0.995) cable.tensionT = 0;
                }
            }
            if (!physicallyTaut && typeof RIG !== 'undefined' && RIG.applySlingPoolCapsuleSeparation) {
                RIG.applySlingPoolCapsuleSeparation(slingObj, sling3DPool, pts, simPad);
            }
            if (typeof RIG !== 'undefined' && RIG.stabilizeSlingPolylineMicroJitter && !isBrokenStub) {
                RIG.stabilizeSlingPolylineMicroJitter(pts, { cacheKey: `${meta.role || 'leg'}_${meta.index || 0}`, cargoVel: phy.cargoVel });
            }
            if (cable && pts.length >= 3) cable._renderedMidY = pts[pts.length >> 1].y;
            const reached = !meta.broken;

            const slingMeshNameMap = {
                wire: 'Wire_Rope_Sling',
                chain: 'Chain_Sling',
                web: 'Synthetic_Web_Sling',
                round_sling: 'Round_Sling',
                grommet: 'Grommet_Sling'
            };
            slingObj.group.name = slingMeshNameMap[look] || 'Wire_Rope_Sling';
            slingObj._lastLook = look;

            const wllNow = (cable && cable.swlT) || meta.swlT || state.wllPerLeg || 15.0;
            const singleWllNow = Math.max(0.2, wllNow / Math.max(1, meta.parts || 1));
            let mat = MATS.wireRope;
            if (look === 'chain') {
                mat = MATS.chainDark;
            } else if (look === 'web' || look === 'round_sling') {
                const getDynMat = (typeof window !== 'undefined' && window.getDynamicSlingMaterial)
                    || (typeof MATS !== 'undefined' && MATS.getDynamicSlingMaterial);
                if (getDynMat) {
                    mat = getDynMat(look, singleWllNow);
                } else {
                    mat = MATS.webGreen;
                }
                // Thin fabric must render from both faces
                if (mat && mat.side !== THREE.DoubleSide) {
                    mat = mat.clone();
                    mat.side = THREE.DoubleSide;
                }
            } else if (look === 'grommet') {
                mat = MATS.wireRope;
            }
            if (meta.broken || isOverloaded) mat = MATS.redMaster;
            else if (meta.selected) mat = MATS.lpSelected;
            else if (meta.ctrlHover) mat = MATS.lpCtrlHover || MATS.lpSelected;
            else if (!state.demoActive && actualTension > 0 && typeof GFX !== 'undefined' && GFX.resolveStressTintedMaterial) {
                mat = GFX.resolveStressTintedMaterial(mat, actualTension, wllNow, phy._stressMatCache || (phy._stressMatCache = new Map()));
            }

            // International Sling Angle Warning / cut-hover enter: red pulse
            if (cable && cable._isFlashing && cable._flashStartTime) {
                const elapsed = performance.now() - cable._flashStartTime;
                // Cut-tool hover = one quick blink (~0.36s); angle danger = 3 pulses
                const flashWindow = (cable._cutHoverFlash || cable._forceFlowFlash) ? 420 : 1080;
                if (elapsed < flashWindow) {
                    const isRedPhase = (Math.floor(elapsed / 120) % 2) === 0;
                    if (isRedPhase) {
                        mat = MATS.flashRed || MATS.redMaster;
                    }
                } else {
                    cable._isFlashing = false;
                    cable._cutHoverFlash = false;
                }
            } else if (cable && cable._angleDanger) {
                mat = MATS.redMaster;
            }

            const dia = Math.max(6, meta.diaMm || (look === 'web' ? 50 : (look === 'chain' ? 16 : 20)));
            const hiLite = !!(meta.selected || meta.ctrlHover);
            // diaScale: legacy factor, still used to size end thimbles / eyes.
            const diaScale = THREE.MathUtils.clamp(dia / (look === 'web' ? 50 : 18), 0.55, 2.6) * (hiLite ? 1.35 : 1);
            // bodyK: true-to-scale factor for the rope body. Base cylinder radius is 0.018 m,
            // so scale = (dia_mm / 2000) / 0.018 = dia_mm / 36 gives the real diameter.
            const bodyK = (Math.max(dia, 10) / 36) * (hiLite ? 1.15 : 1);
            // stockScale: sizing for chain links and end hardware (16mm stock -> 1.0)
            const stockScale = THREE.MathUtils.clamp((dia || 16) / 16, 0.5, 3.5);
            const N = Math.max(1, pts.length - 1);
            const upY = new THREE.Vector3(0, 1, 0);
            const chain = look === 'chain';

            // Termination visibility flags for 5 rigging types
            const showWireEye = (look === 'wire') && !meta.broken && chord > 0.35;
            const showWebEye = (look === 'web') && !meta.broken && chord > 0.35;
            // Intact: both ends. Cut stub is painted pin→tip so attached hardware is always end A.
            const showChainEnds = (look === 'chain') && chord > 0.35
                && (!meta.broken || !!meta.brokenHalf);
            const showChainEndA = showChainEnds;
            const showChainEndB = showChainEnds && !meta.brokenHalf && reached;
            const showRoundTag = (look === 'round_sling') && !meta.broken && chord > 0.35;
            const showGrommetEye = (look === 'grommet') && !meta.broken && chord > 0.35;

            // Select specialized CAD-grade geometry for segments
            let targetGeo = WIRE_SEG_GEO;
            if (look === 'web') targetGeo = WEB_SEG_GEO;
            else if (look === 'round_sling') targetGeo = ROUND_SEG_GEO;
            else if (look === 'grommet') targetGeo = GROMMET_SEG_GEO;

            // Hide unused segment meshes when drawing with reduced sample count
            for (let i = N; i < slingObj.segments.length; i++) {
                slingObj.segments[i].visible = false;
                if (slingObj.links && slingObj.links[i]) slingObj.links[i].visible = false;
            }

            const useContinuousWeb = (look === 'web') && !!slingObj.webRibbon && !!(typeof RIG !== 'undefined' && RIG.updateWebRibbonMesh);
            const bishopFrames = (!chain && !useContinuousWeb && (!physicallyTaut || usedConvexEdgeKink) && typeof RIG !== 'undefined' && RIG.computeBishopParallelTransportFrames)
                ? RIG.computeBishopParallelTransportFrames(THREE, pts, slingObj.parentNormalA, `seg_${meta.role || 'leg'}_${meta.index || 0}_${meta.brokenHalf || ''}`) : null;
            for (let i = 0; i < N; i++) {
                let seg = slingObj.segments[i];
                if (!seg && slingObj.segments[0]) {
                    seg = slingObj.segments[0].clone();
                    slingObj.group.add(seg);
                    slingObj.segments[i] = seg;
                    tagSling(seg);
                }
                if (!seg) continue;
                if (seg.geometry !== targetGeo) {
                    seg.geometry = targetGeo;
                }
                seg.material = mat;
                // Chain uses instanced oval links; continuous flat webbing uses seamless spline ribbon mesh
                seg.visible = !chain && !useContinuousWeb;
                seg.matrixWorldAutoUpdate = seg.visible;
                const segLen = Math.max(0.001, pts[i].distanceTo(pts[i + 1]));
                const tipDig = (!chain && (i === 0 || i === N - 1) && (showWireEye || showGrommetEye))
                    ? 0.022 * Math.max(1, bodyK) : 0;
                const overlapLen = segLen + tipDig + (i > 0 && i < N - 1 ? 0.018 * bodyK : 0.004);
                if (typeof RIG !== 'undefined' && RIG.applySlingSegmentTransform) {
                    RIG.applySlingSegmentTransform(THREE, seg, pts[i], pts[i + 1], upY, look, overlapLen, dia, actualTension, wllNow, i, N, bodyK, bishopFrames ? bishopFrames[i]?.normal : null);
                } else {
                    const segVec = new THREE.Vector3().subVectors(pts[i + 1], pts[i]);
                    seg.position.copy(pts[i]).lerp(pts[i + 1], 0.5);
                    segVec.normalize();
                    seg.quaternion.setFromUnitVectors(upY, segVec);
                    seg.scale.set(bodyK, overlapLen, bodyK);
                }
                if (slingObj.links && slingObj.links[i]) {
                    const link = slingObj.links[i];
                    link.visible = false;
                }
            }

            // Interlocked Grade-80 / Grade-100 chain link pitch p = 3d:
            // Center-to-center pitch under tension equals the inner link pitch p = 3d (48mm @ 16mm stock).
            // When taut, adjacent links rest metal-on-metal with ZERO air gap and zero penetration:
            // link i's top inner crown kisses link i+1's bottom inner crown snugly (tì vào nhau).
            if (chain && slingObj.linkInstances && (!meta.broken || meta.brokenHalf)) {
                const stockScale = THREE.MathUtils.clamp((dia || 16) / 16, 0.5, 3.5);
                const nominalPitch = CHAIN_NOMINAL_PITCH * stockScale;
                // 2-pass Laplacian smoothing + uniform arc-length resampling on slack/broken chains (zero wrinkles!)
                const chainPts = (!physicallyTaut && typeof RIG !== 'undefined' && RIG.smoothAndResampleChainPolyline)
                    ? RIG.smoothAndResampleChainPolyline(THREE, pts, nominalPitch)
                    : pts;
                const acc = [0];
                for (let k = 1; k < chainPts.length; k++) acc.push(acc[k - 1] + chainPts[k].distanceTo(chainPts[k - 1]));
                const total = acc[acc.length - 1] || 1;
                const linkCount = Math.max(3, Math.round(total / nominalPitch));

                // Chain links share one GPU draw call; grow the buffer only if a longer chain needs it.
                if (slingObj.linkInstances.instanceMatrix.count < linkCount) {
                    const oldInstances = slingObj.linkInstances;
                    const capacity = Math.max(linkCount, oldInstances.instanceMatrix.count * 2);
                    const instances = new THREE.InstancedMesh(CHAIN_LINK_GEO, mat, capacity);
                    instances.castShadow = false;
                    instances.receiveShadow = false;
                    instances.frustumCulled = false;
                    tagSling(instances);
                    slingObj.group.remove(oldInstances);
                    slingObj.group.add(instances);
                    slingObj.linkInstances = instances;
                }
                const instances = slingObj.linkInstances;
                instances.material = mat;

                const step = total / linkCount;
                const sy = step / CHAIN_NOMINAL_PITCH;
                const sx = stockScale;

                const leave0 = new THREE.Vector3().subVectors(chainPts[Math.min(1, chainPts.length - 1)], chainPts[0]);
                if (leave0.lengthSq() < 1e-8) leave0.copy(upY).negate();
                else leave0.normalize();
                const zEnd = (typeof RIG !== 'undefined' && RIG.resolveStableChainEndNormal)
                    ? RIG.resolveStableChainEndNormal(THREE, slingObj, leave0, slingObj.parentNormalA, slingObj.masterCouplingNormal)
                    : new THREE.Vector3(0, 0, 1);
                slingObj._chainCoherenceSynced = false;

                const writeLink = (typeof RIG !== 'undefined' && RIG.writeChainLinkInstanceMatrix)
                    ? RIG.writeChainLinkInstanceMatrix : null;
                const bishopFrames = (typeof RIG !== 'undefined' && RIG.computeParallelTransportChainFrames)
                    ? RIG.computeParallelTransportChainFrames(THREE, chainPts, acc, total, linkCount, zEnd, upY) : null;
                if (writeLink && bishopFrames) {
                    for (let i = 0; i < linkCount; i++) {
                        const f = bishopFrames[i];
                        if (f) writeLink(THREE, instances, i, f.p0, f.p1, f.t, f.normal, sx, sy, upY);
                    }
                } else {
                    let kCursor = 1;
                    for (let i = 0; i < linkCount; i++) {
                        const d = Math.min(total - 1e-4, Math.max(0, step * (i + 0.5)));
                        while (kCursor < acc.length - 1 && acc[kCursor] < d) kCursor++;
                        const span = Math.max(1e-6, acc[kCursor] - acc[kCursor - 1]);
                        const t = THREE.MathUtils.clamp((d - acc[kCursor - 1]) / span, 0, 1);
                        if (writeLink) writeLink(THREE, instances, i, chainPts[kCursor - 1], chainPts[kCursor], t, zEnd, sx, sy, upY);
                    }
                }
                instances.count = linkCount;
                instances.instanceMatrix.needsUpdate = true;
                tagSling(instances);
                instances.computeBoundingSphere();
            } else if (slingObj.linkInstances) {
                slingObj.linkInstances.count = 0;
            }

            // Orient forged eye-thimbles + swaged ferrules inward from pts[0] and pts[N]
            const dirFromA = new THREE.Vector3().subVectors(pts[Math.min(2, N)], pts[0]);
            if (dirFromA.lengthSq() < 1e-6) dirFromA.copy(upY);
            dirFromA.normalize();

            const dirFromB = new THREE.Vector3().subVectors(pts[Math.max(0, N - 2)], pts[N]);
            if (dirFromB.lengthSq() < 1e-6) dirFromB.copy(upY).negate();
            dirFromB.normalize();

            // Record exact joint departure tangents so shackles align in 100% unison with the rendered sling
            slingObj.dirLeave = dirFromA.clone();
            slingObj.dirArrive = dirFromB.clone();
            slingObj.visA = pts[0].clone();
            slingObj.visB = pts[N].clone();
            slingObj.pathPoints = pts.map(p => p.clone());
            if (slingObj.drawMeta) slingObj.drawMeta.renderedLength = polylineLength(pts);

            const eyeScale = THREE.MathUtils.clamp(diaScale, 0.72, 1.45);
            const ferruleExit = typeof wireEyeFerruleExit === 'function' ? wireEyeFerruleExit(eyeScale) : (0.195 * eyeScale);
            // 1. Wire Rope Eyes (Thimble + Ferrule)
            // Path pts[0]/pts[N] are just inside the swaged tip. Pull the eye back so the
            // ferrule cone + rope stub swallow the first rope segment (no severed-cable gap).
            // Eye loop is so le / vuông góc to the parent master/shackle plane (same rule as chain ends).
            if (slingObj.endEyeA && slingObj.endEyeB) {
                slingObj.endEyeA.visible = showWireEye;
                slingObj.endEyeB.visible = showWireEye && reached;
                const tipOverlap = 0.028 * eyeScale;
                const orientWireEye = (mesh, seat, leave, parentNormal) => {
                    const yAxis = leave.clone().normalize();
                    const nParent = (parentNormal && parentNormal.lengthSq() > 1e-8)
                        ? parentNormal.clone().normalize()
                        : new THREE.Vector3(0, 0, 1);
                    let zAxis = new THREE.Vector3().crossVectors(nParent, yAxis);
                    if (zAxis.lengthSq() < 1e-8) {
                        zAxis = Math.abs(yAxis.y) < 0.92
                            ? new THREE.Vector3(0, 1, 0).cross(yAxis)
                            : new THREE.Vector3(1, 0, 0).cross(yAxis);
                    }
                    zAxis.normalize();
                    const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();
                    zAxis.crossVectors(xAxis, yAxis).normalize();
                    mesh.position.copy(seat);
                    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
                    mesh.scale.setScalar(eyeScale);
                };
                if (showWireEye) {
                    const eyeOriginA = pts[0].clone();
                    const nA = (slingObj.parentNormalA && slingObj.parentNormalA.isVector3)
                        ? slingObj.parentNormalA : new THREE.Vector3(0, 0, 1);
                    orientWireEye(slingObj.endEyeA, eyeOriginA, dirFromA, nA);
                }
                if (showWireEye && reached) {
                    const eyeOriginB = pts[N].clone();
                    const nB = (slingObj.parentNormalB && slingObj.parentNormalB.isVector3)
                        ? slingObj.parentNormalB : new THREE.Vector3(0, 0, 1);
                    orientWireEye(slingObj.endEyeB, eyeOriginB, dirFromB, nB);
                }
            }

            if (slingObj.webRibbon) {
                if (useContinuousWeb && pts.length >= 2) {
                    const webSz = RIG.computeWebSlingVisualSize ? RIG.computeWebSlingVisualSize(dia) : { eyeScaleY: 1.0 };
                    slingObj.webRibbon.material = mat;
                    slingObj.webRibbon.visible = RIG.updateWebRibbonMesh(THREE, slingObj.webRibbon, pts, dia, {
                        hasEyeA: showWebEye,
                        hasEyeB: showWebEye && reached,
                        eyeInsetM: showWebEye ? (0.128 * webSz.eyeScaleY) : 0,
                        slackRatio: Math.min(1, chord / Math.max(0.05, workLen))
                    });
                } else {
                    slingObj.webRibbon.visible = false;
                }
            }

            // 2. Web Sling Becket Eyes (Folded Eye + Cross-Stitch + Safety Tag)
            if (slingObj.webEyeA && slingObj.webEyeB) {
                slingObj.webEyeA.visible = showWebEye;
                slingObj.webEyeB.visible = showWebEye && reached;
                const webSize = (typeof RIG !== 'undefined' && RIG.computeWebSlingVisualSize)
                    ? RIG.computeWebSlingVisualSize(dia)
                    : { eyeScaleX: THREE.MathUtils.clamp((dia / 1000) * 0.34 / 0.078, 0.42, 1.22), eyeScaleY: 0.9, eyeScaleZ: 0.55 };
                const orientWebEye = (mesh, seat, leave) => {
                    const yAxis = leave.clone().normalize();
                    const side = new THREE.Vector3().crossVectors(yAxis, upY);
                    if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
                    side.normalize();
                    // Right-handed basis (X × Y = +Z) prevents reflection inversion on eye orientation
                    const nrm = new THREE.Vector3().crossVectors(side, yAxis).normalize();
                    mesh.position.copy(seat);
                    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, yAxis, nrm));
                    mesh.scale.set(webSize.eyeScaleX, webSize.eyeScaleY, webSize.eyeScaleZ);
                    mesh.traverse(m => {
                        if (m.isMesh && (m.name === 'Web_Eye_Loop' || m.name === 'Web_Cuff')) m.material = mat;
                    });
                };
                if (showWebEye) orientWebEye(slingObj.webEyeA, pts[0], dirFromA);
                if (showWebEye && reached) orientWebEye(slingObj.webEyeB, pts[N], dirFromB);
            }

            // 3. Chain End Hardware — red đốt cuối so le / vuông góc with parent master/shackle.
            // Parent plane normal N; child oval normal = N × leave ⇒ child plane ⊥ parent plane.
            // Thickness seating: child tube stays on the OPENING side of the parent bearing plane
            // (seat = crown − 2·tubeR) so bars tì đè — not mid-tube weld.
            if (slingObj.chainTopA && slingObj.chainBotB) {
                slingObj.chainTopA.visible = !!showChainEndA;
                slingObj.chainBotB.visible = !!showChainEndB;
                // Keep end-links smaller than the parent master/shackle so the so-le nest reads clearly
                const endScale = THREE.MathUtils.clamp(stockScale * 0.82, 0.72, 1.12);
                const topLen = typeof chainTopAssemblyLength === 'function'
                    ? chainTopAssemblyLength(endScale) : (0.072 * endScale);
                const childTubeR = typeof chainEndLinkTubeRadius === 'function'
                    ? chainEndLinkTubeRadius(endScale) : (0.014 * endScale);
                const shackleTubeR = (typeof hardwareTubeRadius === 'function')
                    ? hardwareTubeRadius(state.hwType || 'bow_shackle', endScale)
                    : (0.0185 * endScale);
                const masterTubeR = 0.022 * endScale;
                const orientEndLink = (mesh, seat, leave, parentNormal, directNormal = null) => {
                    const yAxis = leave.clone().normalize();
                    let zAxis;
                    if (directNormal && directNormal.lengthSq() > 1e-8) {
                        zAxis = directNormal.clone().addScaledVector(yAxis, -directNormal.dot(yAxis));
                        if (zAxis.lengthSq() < 1e-8) zAxis.set(0, 0, 1);
                        zAxis.normalize();
                    } else {
                        const nParent = (parentNormal && parentNormal.lengthSq() > 1e-8)
                            ? parentNormal.clone().normalize()
                            : new THREE.Vector3(0, 0, 1);
                        zAxis = new THREE.Vector3().crossVectors(nParent, yAxis);
                        if (zAxis.lengthSq() < 1e-8) {
                            zAxis = Math.abs(yAxis.y) < 0.92
                                ? new THREE.Vector3(0, 1, 0).cross(yAxis)
                                : new THREE.Vector3(1, 0, 0).cross(yAxis);
                        }
                        zAxis.normalize();
                    }
                    const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();
                    zAxis.crossVectors(xAxis, yAxis).normalize();
                    mesh.position.copy(seat);
                    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
                    mesh.scale.setScalar(endScale);
                };
                if (showChainEndA) {
                    const leaveA = (slingObj.hwLeaveA && slingObj.hwLeaveA.lengthSq() > 1e-8)
                        ? slingObj.hwLeaveA.clone().normalize()
                        : ((slingObj.shackleDirA && slingObj.shackleDirA.lengthSq() > 1e-8)
                            ? slingObj.shackleDirA.clone().normalize() : dirFromA.clone());
                    const crownA = (typeof slingObj.bearingInsetA === 'number') ? slingObj.bearingInsetA : 0;
                    const bowDirA = (slingObj.bowAxisA && slingObj.bowAxisA.isVector3) ? slingObj.bowAxisA : leaveA;
                    const seatA = slingObj.masterSeatDirect && slingObj.pinA?.isVector3
                        ? slingObj.pinA.clone()
                        : ((slingObj.pinA && slingObj.pinA.isVector3)
                            ? slingObj.pinA.clone().addScaledVector(bowDirA, Math.max(0, crownA - childTubeR * 0.15))
                            : pts[0].clone().addScaledVector(leaveA, -(topLen - childTubeR)));
                    const nA = (slingObj.parentNormalA && slingObj.parentNormalA.isVector3)
                        ? slingObj.parentNormalA : new THREE.Vector3(0, 0, 1);
                    orientEndLink(slingObj.chainTopA, seatA, leaveA, nA, slingObj.masterSeatDirect ? slingObj.masterCouplingNormal : null);
                    if (cable) cable._termSeatA = cable._termSeatA ? cable._termSeatA.copy(seatA) : seatA.clone();
                }
                if (showChainEndB) {
                    const leaveB = (slingObj.hwLeaveB && slingObj.hwLeaveB.lengthSq() > 1e-8)
                        ? slingObj.hwLeaveB.clone().normalize()
                        : ((slingObj.shackleDirB && slingObj.shackleDirB.lengthSq() > 1e-8)
                            ? slingObj.shackleDirB.clone().normalize() : dirFromB.clone());
                    const crownB = (typeof slingObj.bearingInsetB === 'number') ? slingObj.bearingInsetB : 0;
                    const bowDirB = (slingObj.bowAxisB && slingObj.bowAxisB.isVector3) ? slingObj.bowAxisB : leaveB;
                    const seatB = (slingObj.pinB && slingObj.pinB.isVector3)
                        ? slingObj.pinB.clone().addScaledVector(bowDirB, Math.max(0, crownB - childTubeR * 0.15))
                        : pts[N].clone().addScaledVector(leaveB, -(topLen - childTubeR));
                    const nB = (slingObj.parentNormalB && slingObj.parentNormalB.isVector3)
                        ? slingObj.parentNormalB : new THREE.Vector3(0, 0, 1);
                    orientEndLink(slingObj.chainBotB, seatB, leaveB, nB);
                    if (cable) cable._termSeatB = cable._termSeatB ? cable._termSeatB.copy(seatB) : seatB.clone();
                }
            }

            // 4. Round Sling Tag (Orange/White Capacity Tag at 25% of span)
            if (slingObj.roundTag) {
                slingObj.roundTag.visible = showRoundTag;
                if (showRoundTag) {
                    const tagIdx = Math.max(1, Math.min(N - 1, Math.round(N * 0.25)));
                    const pPrev = pts[tagIdx - 1];
                    const pNext = pts[tagIdx + 1] || pts[tagIdx];
                    slingObj.roundTag.position.copy(pts[tagIdx]);
                    slingObj.roundTag.quaternion.copy(tensionQuaternion(pPrev, pNext));
                    slingObj.roundTag.scale.setScalar(bodyK * 0.9);
                }
            }

            // 5. Grommet Seizing Eyes (Double-strand loop + Wire Seizing Sleeve)
            if (slingObj.grommetEyeA && slingObj.grommetEyeB) {
                slingObj.grommetEyeA.visible = showGrommetEye;
                slingObj.grommetEyeB.visible = showGrommetEye && reached;
                if (showGrommetEye) {
                    slingObj.grommetEyeA.position.copy(pts[0]);
                    slingObj.grommetEyeA.quaternion.copy(tensionQuaternion(pts[0], pts[0].clone().add(dirFromA)));
                    slingObj.grommetEyeA.scale.setScalar(eyeScale);
                }
                if (showGrommetEye && reached) {
                    slingObj.grommetEyeB.position.copy(pts[N]);
                    slingObj.grommetEyeB.quaternion.copy(tensionQuaternion(pts[N], pts[N].clone().add(dirFromB)));
                    slingObj.grommetEyeB.scale.setScalar(eyeScale);
                }
            }

            // Inline 3D Forged Turnbuckle / Rigging Screw when legDeltaL[i] is non-zero
            if (slingObj.turnbuckle) {
                const deltaL = meta.role === 'leg' ? (state.legDeltaL[meta.index] || 0) : 0;
                const showTb = meta.role === 'leg' && !meta.broken && Math.abs(deltaL) > 0.004 && chord > 0.75;
                slingObj.turnbuckle.visible = showTb;
                if (showTb) {
                    const tbIdx = Math.max(2, Math.min(N - 2, Math.round(N * 0.72)));
                    const pPrev = pts[tbIdx - 1];
                    const pNext = pts[tbIdx + 1];
                    const tbDir = new THREE.Vector3().subVectors(pNext, pPrev);
                    if (tbDir.lengthSq() < 1e-6) tbDir.copy(upY);
                    tbDir.normalize();
                    slingObj.turnbuckle.position.copy(pts[tbIdx]);
                    slingObj.turnbuckle.quaternion.copy(tensionQuaternion(pPrev, pPrev.clone().add(tbDir)));
                }
            }

            slingObj.lastMid = pts[Math.floor(N / 2)].clone();
            tagSling(slingObj.group);
            (slingObj.segments || []).forEach(tagSling);
            (slingObj.links || []).forEach(tagSling);
            tagSling(slingObj.endEyeA);
            tagSling(slingObj.endEyeB);
            tagSling(slingObj.webEyeA);
            tagSling(slingObj.webEyeB);
            tagSling(slingObj.chainTopA);
            tagSling(slingObj.chainBotB);
            tagSling(slingObj.roundTag);
            tagSling(slingObj.grommetEyeA);
            tagSling(slingObj.grommetEyeB);
            tagSling(slingObj.turnbuckle);
            if (slingObj.pickers) {
                slingObj.pickers.forEach((picker, k) => {
                    const idx = Math.min(N, Math.round(((k + 1) / (slingObj.pickers.length + 1)) * N));
                    picker.position.copy(pts[idx]);
                    picker.visible = true;
                    tagSling(picker);
                });
            }
        }
