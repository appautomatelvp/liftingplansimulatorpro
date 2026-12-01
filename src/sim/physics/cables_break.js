/**
 * physics/cables_break — anchors, XPBD loads, snap stubs
 * Split from legacy god-file (strangler Phase 2 + Wave 8). Shared scope via assemble.
 */
        const _cablesDeps = {
            get THREE() { return THREE; },
            get state() { return state; },
            get phy() { return phy; },
            get RIG() { return typeof RIG !== 'undefined' ? RIG : null; },
            get CAE() { return typeof CAE !== 'undefined' ? CAE : null; },
            get HOOK_MASTER_OFFSET_Y() { return typeof HOOK_MASTER_OFFSET_Y === 'number' ? HOOK_MASTER_OFFSET_Y : -0.56; },
            get STS_TWISTLOCK_FOOT_Y() { return typeof STS_TWISTLOCK_FOOT_Y === 'number' ? STS_TWISTLOCK_FOOT_Y : -0.34; },
            get cargoRootGroup() { return typeof cargoRootGroup !== 'undefined' ? cargoRootGroup : null; },
            get padEyeMeshes() { return padEyeMeshes; },
            get hwMeshes() { return hwMeshes; },
            get isStsDirectAttach() { return typeof isStsDirectAttach === 'function' ? isStsDirectAttach : null; },
            get computeRigPose() { return computeRigPose; },
            get pathLeaveArrive() { return pathLeaveArrive; },
            get legRestLength() { return legRestLength; },
            get getRigSpec() { return typeof getRigSpec === 'function' ? getRigSpec : null; },
            get tensionQuaternion() { return tensionQuaternion; },
            get orientPadEyeToPin() { return orientPadEyeToPin; },
            get tierPlan() { return tierPlan; },
            get memberSpec() { return typeof memberSpec === 'function' ? memberSpec : null; },
            get getLPBoundingSpan() { return getLPBoundingSpan; },
            get spanBase() { return spanBase; },
            get attachWorld() { return typeof attachWorld === 'function' ? attachWorld : null; },
            get hardwareCrownOffset() { return hardwareCrownOffset; },
            get getHitchFactor() { return typeof getHitchFactor === 'function' ? getHitchFactor : null; },
            get activeUpperIndexes() { return typeof activeUpperIndexes === 'function' ? activeUpperIndexes : null; },
            get cableIsBroken() { return typeof cableIsBroken === 'function' ? cableIsBroken : null; },
            get gearCableRecord() { return typeof gearCableRecord === 'function' ? gearCableRecord : null; },
            get customBeamMeshes() { return typeof customBeamMeshes !== 'undefined' ? customBeamMeshes : null; },
            get alphaFromTorque() { return alphaFromTorque; },
            get G_EARTH() { return G_EARTH; },
            get pushPointClear() { return typeof pushPointClear === 'function' ? pushPointClear : null; },
            get simRandom() { return simRandom; },
            get endVelocity() { return endVelocity; },
            get releaseSnapImpulse() { return releaseSnapImpulse; },
            get simAudio() { return typeof simAudio !== 'undefined' ? simAudio : null; },
            get supportY() { return typeof supportY === 'function' ? supportY : null; },
            get supportNormal() { return typeof supportNormal === 'function' ? supportNormal : null; },
            get cargoRoofAtXZ() { return typeof cargoRoofAtXZ === 'function' ? cargoRoofAtXZ : null; },
            get kickEnd() { return kickEnd; },
            get inertiaInverseAboutCog() { return inertiaInverseAboutCog; },
            get syncPoseLockUI() { return typeof syncPoseLockUI === 'function' ? syncPoseLockUI : null; },
            get cargoComNow() { return cargoComNow; },
            get checkTwinHalfDetachment() { return typeof checkTwinHalfDetachment === 'function' ? checkTwinHalfDetachment : null; },
            get cargoHasIntactLoadLegs() { return cargoHasIntactLoadLegs; },
            get clearStsTwinCableFlareState() { return typeof clearStsTwinCableFlareState === 'function' ? clearStsTwinCableFlareState : null; },
            get applyStsTwinCableFlareVisual() { return typeof applyStsTwinCableFlareVisual === 'function' ? applyStsTwinCableFlareVisual : null; },
            get syncTwinCableLugsFromFlare() { return typeof syncTwinCableLugsFromFlare === 'function' ? syncTwinCableLugsFromFlare : null; },
            get cargoAabbClearance() { return cargoAabbClearance; },
            get spawnSnapSparks() { return spawnSnapSparks; }
        };

        function placeLiftPoints() { return GFX.CableBreakModules.placeLiftPoints(_cablesDeps); }
        function spreaderLocalAnchor(i) { return GFX.CableBreakModules.spreaderLocalAnchor(i, _cablesDeps); }
        function slingAnchorWorld(i, rig) { return GFX.CableBreakModules.slingAnchorWorld(i, rig, _cablesDeps); }
        function padEyeRingWorld(i) { return GFX.CableBreakModules.padEyeRingWorld(i, _cablesDeps); }
        function cargoShackleScale(i) { return GFX.CableBreakModules.cargoShackleScale(i, _cablesDeps); }
        function slingCrownWorld(i) { return GFX.CableBreakModules.slingCrownWorld(i, _cablesDeps); }
        function lugEyeWorld(i) { return GFX.CableBreakModules.lugEyeWorld(i, _cablesDeps); }
        function hasExplicitCableLength(item, role) { return GFX.CableBreakModules.hasExplicitCableLength(item, role, state); }
        function cascadedSubBeamHalfSpan() { return GFX.CableBreakModules.cascadedSubBeamHalfSpan(_cablesDeps); }
        function cascadedTopOffsetY(hangerLenM) { return GFX.CableBreakModules.cascadedTopOffsetY(hangerLenM, _cablesDeps); }
        function effectiveSlingType(item) { return GFX.CableBreakModules.effectiveSlingType(item, state); }
        function legRestLength(i, spec) { return GFX.CableBreakModules.legRestLength(i, spec, _cablesDeps); }
        function autoSlingWll(rec, fallback) { return GFX.CableBreakModules.autoSlingWll(rec, fallback, state); }
        function evenTon(x, lo = 2) { return GFX.CableBreakModules.evenTon(x, lo); }
        function evenMm(x, lo = 8) { return GFX.CableBreakModules.evenMm(x, lo); }
        function slingSafetyFactor(type) { return GFX.CableBreakModules.slingSafetyFactor(type); }
        function autoSizeGearForLoad(weightT = state.weight, opts = {}) { return GFX.CableBreakModules.autoSizeGearForLoad(weightT, opts, _cablesDeps); }
        function relieveCableOverstretch(opts = {}) { return GFX.CableBreakModules.relieveCableOverstretch(opts, _cablesDeps); }
        if (typeof window !== 'undefined') {
            Object.assign(window, {
                cascadedTopOffsetY, cascadedSubBeamHalfSpan, autoSizeGearForLoad,
                evenTon, evenMm, slingSafetyFactor, relieveCableOverstretch
            });
        }

        function legSwl(i) { return GFX.CableBreakModules.legSwl(i, state); }
        function upperSwl(i) { return GFX.CableBreakModules.upperSwl(i, state); }
        function activeUpperIndexes() { return GFX.CableBreakModules.activeUpperIndexes(_cablesDeps); }
        function cableInvMass(r, n, quat, invI, invMass) { return GFX.CableBreakModules.cableInvMass(r, n, quat, invI, invMass, _cablesDeps); }
        function solve3(A, b) { return GFX.CableBreakModules.solve3(A, b); }
        function verticalShares(legs, weightT) { return GFX.CableBreakModules.verticalShares(legs, weightT); }
        function upperAnchorWorld(i, rig) { return GFX.CableBreakModules.upperAnchorWorld(i, rig, _cablesDeps); }
        function gearCableRecord(cable) { return GFX.CableBreakModules.gearCableRecord(cable, state); }
        function estimateCableMassKg(cable) { return GFX.CableBreakModules.estimateCableMassKg(cable, state); }
        function estimateCableSnapRecoil(cable, tensionT, massKg) { return GFX.CableBreakModules.estimateCableSnapRecoil(cable, tensionT, massKg, _cablesDeps); }
        function initCableBreak(cable, frac) { return GFX.CableBreakModules.initCableBreak(cable, frac, _cablesDeps); }
        function ensureCableBreakState(cable) { return GFX.CableBreakModules.ensureCableBreakState(cable, _cablesDeps); }
        function clearCableBreak(cable) { return GFX.CableBreakModules.clearCableBreak(cable, _cablesDeps); }

        function settleBrokenTipOnSolids(tip, vel, previous, pad) { return GFX.CableBreakModules.settleBrokenTipOnSolids(tip, vel, previous, pad, _cablesDeps); }
        function stepFreeRopeTip(tip, vel, pin, restLen, dt, opts) { return GFX.CableBreakModules.stepFreeRopeTip(tip, vel, pin, restLen, dt, opts, _cablesDeps); }
        function applyHangingStubPull(end, pin, tip, restLen, massKg, dt, invMass, invI, vCom, omega) { return GFX.CableBreakModules.applyHangingStubPull(end, pin, tip, restLen, massKg, dt, invMass, invI, vCom, omega, _cablesDeps); }
        function integrateBrokenCableStubs(dt, invMass, invI, vCom, omega) { return GFX.CableBreakModules.integrateBrokenCableStubs(dt, invMass, invI, vCom, omega, _cablesDeps); }
        function releaseSnapImpulse(cable) { return GFX.CableBreakModules.releaseSnapImpulse(cable, _cablesDeps); }
        function releaseRigForCableFailure() { return GFX.CableBreakModules.releaseRigForCableFailure(_cablesDeps); }
        function applyLostFrameBranchMoment(cable) { return GFX.CableBreakModules.applyLostFrameBranchMoment(cable, _cablesDeps); }
        function noteCableSnap(cable, message, frac) { return GFX.CableBreakModules.noteCableSnap(cable, message, frac, _cablesDeps); }

        function spawnSnapSparks(origin) {
            if (!origin) return;
            if (!phy.sparkGroup) {
                phy.sparkGroup = new THREE.Group();
                scene.add(phy.sparkGroup);
            }
            const geo = new THREE.SphereGeometry(0.035, 6, 6);
            for (let i = 0; i < 14; i++) {
                const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf97316 : 0xfacc15, transparent: true, opacity: 1 }));
                m.position.copy(origin);
                m.userData.vel = new THREE.Vector3((simRandom() - 0.5) * 6, simRandom() * 5, (simRandom() - 0.5) * 6);
                m.userData.life = 28;
                phy.sparkGroup.add(m);
            }
        }

        /**
         * Red force-flow FX: when a sling goes slack → taut under hoist, a glowing
         * tube + traveling beads run from the pull end down the load path.
         */
        function ensureForceFlowGroup() {
            if (!phy.forceFlowGroup) {
                phy.forceFlowGroup = new THREE.Group();
                phy.forceFlowGroup.name = 'CableForceFlowFX';
                scene.add(phy.forceFlowGroup);
            }
            if (!phy.forceFlows) phy.forceFlows = [];
            return phy.forceFlowGroup;
        }

        function cableForcePathPoints(cable) {
            if (!cable) return null;
            let pts = null;
            const pool = (typeof sling3DPool !== 'undefined') ? sling3DPool : [];
            const sling = pool.find(s => s && s.drawMeta
                && s.drawMeta.role === cable.role
                && s.drawMeta.index === cable.index
                && s.pathPoints && s.pathPoints.length >= 2
                && s.group && s.group.visible);
            if (sling) {
                pts = sling.pathPoints.map(p => p.clone());
            } else if (typeof attachWorld === 'function' && cable.a && cable.b) {
                pts = [attachWorld(cable.a).clone(), attachWorld(cable.b).clone()];
            }
            if (!pts || pts.length < 2) return null;
            // Flow along the load path toward the cargo / downhill from the pull.
            const towardCargo = !!(cable.b && cable.b.kind === 'cargo');
            const fromHook = !!(cable.a && cable.a.kind === 'hook');
            if (!towardCargo && !fromHook && pts[0].y < pts[pts.length - 1].y) {
                pts.reverse();
            }
            return pts;
        }

        function spawnCableForceFlow(cable) {
            if (!cable || (typeof cableIsBroken === 'function' && cableIsBroken(cable))) return;
            // STS headblock falls stay visually quiet — no red FX on the 8 verticals.
            if (cable.role === 'upper' && state.beamType === 'container_spreader') return;
            const pts = cableForcePathPoints(cable);
            if (!pts || pts.length < 2) return;
            const group = ensureForceFlowGroup();
            const key = `${cable.role || 'leg'}|${cable.index || 0}`;
            const recent = (phy.forceFlows || []).filter(f => f.key === key && f.age < 0.55).length;
            if (recent >= 2) return;

            const curvePts = pts.length >= 3 ? pts : [
                pts[0],
                pts[0].clone().lerp(pts[pts.length - 1], 0.5),
                pts[pts.length - 1]
            ];
            const curve = new THREE.CatmullRomCurve3(curvePts);
            const segs = Math.max(12, Math.min(40, curvePts.length * 6));
            const radius = 0.016 + Math.min(0.028, (cable.tensionT || 0.1) * 0.004);
            const tube = new THREE.Mesh(
                new THREE.TubeGeometry(curve, segs, radius, 5, false),
                new THREE.MeshBasicMaterial({
                    color: 0xef4444,
                    transparent: true,
                    opacity: 0.72,
                    depthTest: false,
                    depthWrite: false
                })
            );
            tube.renderOrder = 1001;

            const beads = new THREE.Group();
            const beadGeo = new THREE.SphereGeometry(0.038, 8, 8);
            const nBeads = 6;
            for (let i = 0; i < nBeads; i++) {
                const mat = new THREE.MeshBasicMaterial({
                    color: i % 2 ? 0xff1a1a : 0xf97316,
                    transparent: true,
                    opacity: 1,
                    depthTest: false,
                    depthWrite: false
                });
                const b = new THREE.Mesh(beadGeo, mat);
                b.userData.s = -i * 0.11;
                b.renderOrder = 1002;
                beads.add(b);
            }

            const root = new THREE.Group();
            root.add(tube);
            root.add(beads);
            group.add(root);

            phy.forceFlows.push({
                key,
                role: cable.role,
                index: cable.index,
                root,
                tube,
                beads,
                curve,
                age: 0,
                life: 1.45,
                speed: 1.65
            });
        }

        function updateCableForceFlows(dt) {
            if (!phy.forceFlows || !phy.forceFlows.length) return;
            const group = ensureForceFlowGroup();
            const step = Math.max(1e-4, dt || 0.016);
            for (let i = phy.forceFlows.length - 1; i >= 0; i--) {
                const f = phy.forceFlows[i];
                f.age += step;
                const u = f.age / Math.max(0.2, f.life);
                if (u >= 1) {
                    group.remove(f.root);
                    f.root.traverse(o => {
                        if (o.geometry) o.geometry.dispose();
                        if (o.material) {
                            if (Array.isArray(o.material)) o.material.forEach(m => m.dispose && m.dispose());
                            else if (o.material.dispose) o.material.dispose();
                        }
                    });
                    phy.forceFlows.splice(i, 1);
                    continue;
                }
                // Refresh path periodically so the red line sticks to a moving cable
                f._pathTick = (f._pathTick || 0) + 1;
                if (f.age < 1.0 && (f._pathTick % 4 === 0) && typeof attachWorld === 'function') {
                    const live = (phy.cables || []).find(c => c && c.role === f.role && c.index === f.index);
                    const pts = live ? cableForcePathPoints(live) : null;
                    if (pts && pts.length >= 2) {
                        const curvePts = pts.length >= 3 ? pts : [
                            pts[0],
                            pts[0].clone().lerp(pts[pts.length - 1], 0.5),
                            pts[pts.length - 1]
                        ];
                        f.curve = new THREE.CatmullRomCurve3(curvePts);
                        if (f.tube) {
                            if (f.tube.geometry) f.tube.geometry.dispose();
                            const segs = Math.max(12, Math.min(40, curvePts.length * 6));
                            f.tube.geometry = new THREE.TubeGeometry(f.curve, segs, 0.02, 5, false);
                        }
                    }
                }
                const fade = u < 0.12 ? (u / 0.12) : Math.max(0, 1 - (u - 0.12) / 0.88);
                if (f.tube && f.tube.material) {
                    f.tube.material.opacity = 0.2 + 0.55 * fade;
                }
                f.beads.children.forEach(b => {
                    b.userData.s += f.speed * step;
                    const t = THREE.MathUtils.clamp(b.userData.s, 0, 1);
                    if (f.curve) b.position.copy(f.curve.getPointAt(t));
                    if (b.material) {
                        b.material.opacity = (b.userData.s < 0 || b.userData.s > 1) ? 0 : fade;
                    }
                    const pulse = 0.8 + 0.4 * Math.abs(Math.sin((b.userData.s + f.age) * 16));
                    b.scale.setScalar(pulse);
                });
            }
        }

        function syncCableForceFlowTriggers() {
            (phy.cables || []).forEach(c => {
                if (!c || (typeof cableIsBroken === 'function' && cableIsBroken(c))) {
                    c._forceFlowWasSlack = true;
                    return;
                }
                const taut = !c.slack && (c.tensionT || 0) > 0.055;
                // First sample: arm the edge detector without firing (avoid FX on scene load)
                if (c._forceFlowWasSlack === undefined) {
                    c._forceFlowWasSlack = !taut;
                    return;
                }
                if (taut && c._forceFlowWasSlack) {
                    spawnCableForceFlow(c);
                    // Brief red flash on the sling body (same channel as cut-hover)
                    c._isFlashing = true;
                    c._flashStartTime = performance.now();
                    c._forceFlowFlash = true;
                    c._cutHoverFlash = true;
                }
                c._forceFlowWasSlack = !taut;
            });
        }
        if (typeof window !== 'undefined') {
            window.updateCableForceFlows = updateCableForceFlows;
            window.spawnCableForceFlow = spawnCableForceFlow;
            window.syncCableForceFlowTriggers = syncCableForceFlowTriggers;
        }

        function publishXpbdLoads() {
            for (let i = 0; i < 8; i++) {
                phy.legTensions[i] = 0;
                phy.legSlacks[i] = true;
                phy.legForceN[i] = 0;
                if (i < 8) phy.upperTensions[i] = 0;
            }
            // During take-up, never allow L0 < live span (prevents false Zone-3 snaps)
            if ((phy.hoistSpeed || 0) > 0.01 || phy.autoHoistActive || phy._trialLiftActive) {
                relieveCableOverstretch({ rising: true, margin: 0.01 });
            }
            const grossLoadT = phy.massBreakdown ? phy.massBreakdown.grossCraneLoadT : (state.weight + (phy.gearWeight || 1.0));
            const evalHwFn = (typeof CAE !== 'undefined' && CAE.evaluateShackleComponentLoad)
                ? CAE.evaluateShackleComponentLoad : (typeof window !== 'undefined' && window.CAE && window.CAE.evaluateShackleComponentLoad);
            (phy.cables || []).forEach(c => {
                const n = c.n || new THREE.Vector3(0, 1, 0);
                const endA = c.a && typeof attachWorld === 'function' ? attachWorld(c.a) : null;
                const endB = c.b && typeof attachWorld === 'function' ? attachWorld(c.b) : null;
                const horiz = (endA && endB && typeof RIG !== 'undefined' && RIG.computeHorizontalSlingAngleDeg)
                    ? RIG.computeHorizontalSlingAngleDeg(endA, endB)
                    : Math.max(0, Math.min(90, Math.asin(THREE.MathUtils.clamp(Math.abs(n.y), 0, 1)) * 180 / Math.PI));
                c.angleDeg = horiz;
                const slack = !(c.tensionT > 0.02) || cableIsBroken(c);
                if (c.role === 'leg' && c.index < 8 && state.gear.legs[c.index]) {
                    const leg = state.gear.legs[c.index];
                    phy.legAngleDeg[c.index] = horiz;
                    phy.legFactor[c.index] = 1 / Math.max(0.5, Math.abs(n.y));
                    phy.legSlacks[c.index] = slack;
                    const shock = (phy.shockFrames || 0) > 0 ? Math.min(1.35, Math.max(1.05, phy.shock || 1.18)) : 1;
                    // Clamp numerical solver impulse chatter to maximum physical dynamic load
                    const maxPhysicalLegT = grossLoadT * 2.0 * (phy.legFactor[c.index] || 1.0);
                    const physicalT = Math.min(c.tensionT, maxPhysicalLegT);
                    const seen = slack ? 0 : physicalT * shock;
                    phy.legTensions[c.index] = seen;
                    // Hitch-derated SWL (Phase 1) — Zone 2 overload does NOT snap
                    const hitchF = (typeof RIG !== 'undefined' && RIG.getHitchFactor)
                        ? RIG.getHitchFactor(state)
                        : 1.0;
                    const swlEff = legSwl(c.index) * hitchF;
                    const shackleItem = state.gear && state.gear.shackles ? state.gear.shackles[c.index] : null;
                    if (evalHwFn) {
                        const hwWll = (shackleItem && shackleItem.wllT) || state.shackleWll || Math.max(12, legSwl(c.index) * 1.1);
                        c._hardwareStress = evalHwFn({
                            wllT: hwWll, pinMm: shackleItem && shackleItem.pinDiaMm, jawMm: shackleItem && shackleItem.jawMm,
                            loadT: slack ? 0 : seen, bearingOn: c._bearingOn || 'bow', sideAngleDeg: c._sideAngleDeg || 0, hwType: state.hwType || 'bow_shackle'
                        });
                    }
                    const mbl = swlEff * Math.max(1.5, leg.sf || 5);
                    c._alarmZone = (!slack && seen > swlEff)
                        ? (seen >= mbl ? 3 : 2)
                        : 1;
                    c._elasticStretchVisual = (c._alarmZone === 2)
                        ? Math.min(1, (seen - swlEff) / Math.max(1e-3, mbl - swlEff))
                        : 0;
                    // Zone 3 only (T ≥ MBL). STS cable first-pick suppresses snaps —
                    // take-up impulse spikes were cutting healthy legs mid-hoist.
                    const stsCableTakeUp = state.beamType === 'container_spreader'
                        && (state.stsAttachMode || 'direct') === 'cable'
                        && ((phy.groundClearance || 0) < 0.50 || !!phy._stsCableTakeUp);
                    const liftClear = (phy.groundClearance || 0) >= 0.12;
                    if (stsCableTakeUp) {
                        phy.breakHold[c.index] = 0;
                    } else if (!slack && seen >= mbl && liftClear) {
                        phy.breakHold[c.index] = (phy.breakHold[c.index] || 0) + 1;
                    } else {
                        phy.breakHold[c.index] = 0;
                    }
                    if (phy.breakHold[c.index] >= 36) {
                        phy.shock = Math.max(phy.shock || 1, 2.0);
                        const legName = (typeof RIG !== 'undefined' && RIG.resolveCableLabel) ? RIG.resolveCableLabel(c, c.index, state, phy) : `LP${c.index + 1}`;
                        noteCableSnap(c, `Cáp ${legName} đứt Zone-3: T=${seen.toFixed(1)} t ≥ MBL ${mbl.toFixed(1)} t (SWL_eff ${swlEff.toFixed(1)} t × SF ${leg.sf || 5}, α≈${horiz.toFixed(0)}°). Cascade shock ≥2.`);
                        phy.legTensions[c.index] = 0;
                        phy.legSlacks[c.index] = true;
                    }
                }
                if (c.role === 'upper' && c.index < 8 && state.gear.uppers[c.index]) {
                    const upper = state.gear.uppers[c.index];
                    if (!phy.upperAngleDeg) phy.upperAngleDeg = [];
                    phy.upperAngleDeg[c.index] = horiz;
                    const shockU = (phy.shockFrames || 0) > 0 ? Math.min(1.35, Math.max(1.05, phy.shock || 1.18)) : 1;
                    const maxPhysicalUpperT = grossLoadT * 2.0 * (1 / Math.max(0.4, Math.abs(n.y)));
                    const physicalUT = Math.min(c.tensionT, maxPhysicalUpperT);
                    const seenU = slack ? 0 : physicalUT * shockU;
                    phy.upperTensions[c.index] = seenU;
                    if (evalHwFn) {
                        const hwWllU = state.shackleWll || Math.max(15, upperSwl(c.index) * 1.1);
                        c._hardwareStress = evalHwFn({ wllT: hwWllU, loadT: slack ? 0 : seenU, bearingOn: c._bearingOn || 'bow', sideAngleDeg: c._sideAngleDeg || 0, hwType: state.hwType || 'bow_shackle' });
                    }
                    const mbl = upperSwl(c.index) * Math.max(1.5, upper.sf || 5);
                    const liftClearU = (phy.groundClearance || 0) >= 0.12;
                    if (!slack && !upper.broken && seenU > mbl && liftClearU) phy.upperBreakHold[c.index] += 1;
                    else phy.upperBreakHold[c.index] = 0;
                    if (phy.upperBreakHold[c.index] >= 36) {
                        const upName = (typeof RIG !== 'undefined' && RIG.resolveCableLabel) ? RIG.resolveCableLabel(c, c.index, state, phy) : `LP${c.index + 1}`;
                        noteCableSnap(c, `Cáp ${upName} đứt: sức căng ${seenU.toFixed(1)} t vượt MBL ${mbl.toFixed(1)} t.`);
                        phy.upperTensions[c.index] = 0;
                    }
                }
                if (c.role === 'hanger' && state.gear.hangers && state.gear.hangers[c.index]) {
                    const hItem = state.gear.hangers[c.index];
                    const shockH = (phy.shockFrames || 0) > 0 ? Math.min(1.35, Math.max(1.05, phy.shock || 1.18)) : 1;
                    const maxPhysicalHangerT = grossLoadT * 2.0;
                    const physicalHT = Math.min(c.tensionT, maxPhysicalHangerT);
                    const seenH = slack ? 0 : physicalHT * shockH;
                    if (!phy.hangerTensions) phy.hangerTensions = [];
                    if (!phy.hangerAngleDeg) phy.hangerAngleDeg = [];
                    phy.hangerAngleDeg[c.index] = horiz;
                    phy.hangerTensions[c.index] = seenH;
                    if (evalHwFn) {
                        const hwWllH = state.shackleWll || Math.max(15, (hItem.swlT || 25) * 1.1);
                        c._hardwareStress = evalHwFn({ wllT: hwWllH, loadT: slack ? 0 : seenH, bearingOn: c._bearingOn || 'bow', sideAngleDeg: c._sideAngleDeg || 0, hwType: state.hwType || 'bow_shackle' });
                    }
                    if (!phy.hangerBreakHold) phy.hangerBreakHold = [];
                    const mbl = (hItem.swlT || 25) * Math.max(1.5, hItem.sf || 5);
                    const liftClearH = (phy.groundClearance || 0) >= 0.12;
                    if (!slack && !hItem.broken && seenH > mbl && liftClearH) {
                        phy.hangerBreakHold[c.index] = (phy.hangerBreakHold[c.index] || 0) + 1;
                    } else {
                        phy.hangerBreakHold[c.index] = 0;
                    }
                    if (phy.hangerBreakHold[c.index] >= 36) {
                        const hName = (typeof RIG !== 'undefined' && RIG.resolveCableLabel) ? RIG.resolveCableLabel(c, c.index, state, phy) : `LP${c.index + 1}`;
                        noteCableSnap(c, `Cáp ${hName} đứt: sức căng ${seenH.toFixed(1)} t vượt MBL ${mbl.toFixed(1)} t.`);
                        phy.hangerTensions[c.index] = 0;
                    }
                }
            });
            const taut = [];
            for (let i = 0; i < state.lugs.length; i++) if (!phy.legSlacks[i]) taut.push(Math.max(0, Math.min(90, phy.legAngleDeg[i])));
            if (taut.length) phy.maxAngleVert = Math.max(0, Math.min(90, 90 - Math.min.apply(null, taut)));
            // Slack → taut: spawn red force-flow along the load path
            if (typeof syncCableForceFlowTriggers === 'function') syncCableForceFlowTriggers();
        }

        function publishCableLoads() {
            if (phy.cables && phy.cables.length) {
                publishXpbdLoads();
                return;
            }
            const rig = computeRigPose();
            const weightT = state.weight;
            const rCog = new THREE.Vector3(state.cogX, state.cogY, state.cogZ).applyQuaternion(phy.cargoQuat);
            const com = phy.cargoPos.clone().add(rCog);
            const geos = [];
            for (let i = 0; i < 4; i++) {
                const eye = lugEyeWorld(i);
                const anchor = slingAnchorWorld(i, rig);
                const delta = anchor.clone().sub(eye);
                const dist = delta.length();
                const L0 = legRestLength(i, rig.spec);
                const n = dist > 1e-4 ? delta.multiplyScalar(1 / dist) : new THREE.Vector3(0, 1, 0);
                const horiz = Math.max(0, Math.min(90, Math.asin(THREE.MathUtils.clamp(Math.abs(n.y), 0, 1)) * 180 / Math.PI));
                phy.legAngleDeg[i] = horiz;
                phy.legFactor[i] = 1 / Math.max(0.5, n.y);
                const broken = !!state.gear.legs[i].broken;
                geos.push({ eye, n, dist, slack: broken || dist < L0 - 0.02, ny: n.y, rx: eye.x - com.x, rz: eye.z - com.z });
            }
            const tautIdx = geos.map((g, i) => (!g.slack ? i : -1)).filter(i => i >= 0);
            const targets = [0, 0, 0, 0];
            if (tautIdx.length) {
                const groundFactor = phy.groundClearance > 0.02
                    ? 1.0
                    : Math.max(0.1, Math.min(1.0, (phy.groundClearance + 0.01) / 0.03));
                const effectiveWeight = weightT * groundFactor;
                const shares = verticalShares(tautIdx.map(i => geos[i]), effectiveWeight);
                const maxAllowedShare = (weightT / Math.max(2, geos.length)) * 1.5;
                tautIdx.forEach((i, k) => {
                    const ny = Math.max(0.5, geos[i].ny);
                    const snatch = Math.max(0, -phy.cargoVel.y) * 0.1 + Math.abs(phy.hookVel.y) * 0.06;
                    const dyn = 1 + Math.min(0.25, snatch);
                    const rawShare = (phy.groundClearance < 0.02) ? Math.min(shares[k], maxAllowedShare) : shares[k];
                    targets[i] = rawShare / ny * dyn;
                    phy.legFactor[i] = (1 / ny) * dyn;
                });
            }
            for (let i = 0; i < 4; i++) {
                const leg = state.gear.legs[i];
                phy.legSlacks[i] = geos[i].slack;
                if (leg.broken) {
                    phy.legTensions[i] = 0;
                    phy.breakHold[i] = 0;
                    continue;
                }
                phy.legTensions[i] = THREE.MathUtils.lerp(phy.legTensions[i] || 0, targets[i], 0.65);
                if (phy.legSlacks[i] && phy.legTensions[i] < 0.05) phy.legTensions[i] = 0;
                const mbl = legSwl(i) * Math.max(1.5, leg.sf || 5);
                if (!phy.legSlacks[i] && targets[i] > mbl && phy.groundClearance >= 0.02) phy.breakHold[i] += 1;
                else phy.breakHold[i] = 0;
                if (phy.breakHold[i] >= 8) {
                    leg.broken = true;
                    phy.legTensions[i] = 0;
                    phy.legSlacks[i] = true;
                    const status = document.getElementById('sim-status-text');
                    const legLbl = (typeof RIG !== 'undefined' && RIG.resolveCableLabel) ? RIG.resolveCableLabel('leg', i, state, phy) : `LP${i + 1}`;
                    if (status) status.textContent = `Cáp ${legLbl} đứt: sức căng ${targets[i].toFixed(1)} t vượt MBL ${mbl.toFixed(1)} t (SWL ${legSwl(i).toFixed(1)} t × ${leg.sf || 5}, góc ngang ${phy.legAngleDeg[i].toFixed(0)}°, hệ số ${phy.legFactor[i].toFixed(2)}).`;
                }
            }

            const uppers = activeUpperIndexes();
            phy.upperTensions = [0, 0, 0, 0, 0, 0, 0, 0];
            const carried = tautIdx.length ? weightT : Math.max(0.2, phy.gearWeight);
            const upperLegs = [];
            uppers.forEach(i => {
                if (state.gear.uppers[i].broken) return;
                const end = upperAnchorWorld(i, rig);
                const delta = rig.master.clone().sub(end);
                const dist = delta.length();
                const L0 = upperRestLength(i, rig.spec);
                if (dist < L0 - 0.02 || dist < 1e-4) return;
                const n = delta.multiplyScalar(1 / dist);
                upperLegs.push({ i, ny: n.y, rx: end.x - rig.master.x, rz: end.z - rig.master.z });
            });
            if (upperLegs.length) {
                const shares = verticalShares(upperLegs, carried);
                upperLegs.forEach((leg, k) => {
                    const ny = Math.max(0.5, leg.ny);
                    phy.upperTensions[leg.i] = shares[k] / ny;
                });
            }
            uppers.forEach(i => {
                const upper = state.gear.uppers[i];
                const mbl = upperSwl(i) * Math.max(1.5, upper.sf || 5);
                const tension = phy.upperTensions[i] || 0;
                if (!upper.broken && tension > mbl && phy.groundClearance >= 0.02) phy.upperBreakHold[i] += 1;
                else phy.upperBreakHold[i] = 0;
                if (phy.upperBreakHold[i] >= 8) {
                    upper.broken = true;
                    phy.upperTensions[i] = 0;
                    const status = document.getElementById('sim-status-text');
                    const upLbl = (typeof RIG !== 'undefined' && RIG.resolveCableLabel) ? RIG.resolveCableLabel('upper', i, state, phy) : `LP${i + 1}`;
                    if (status) status.textContent = `Cáp ${upLbl} đứt: sức căng vượt MBL ${mbl.toFixed(1)} t sau khi nhân hệ số góc.`;
                }
            });
            const tautHoriz = tautIdx.map(i => Math.max(0, Math.min(90, phy.legAngleDeg[i])));
            if (tautHoriz.length) phy.maxAngleVert = Math.max(0, Math.min(90, 90 - Math.min(...tautHoriz)));
        }

        function inertiaInverseAboutCog(mass, L, W, H, cx, cy, cz) {
            const Ixx = Math.max(10, mass * (W * W + H * H) / 12);
            const Iyy = Math.max(10, mass * (L * L + W * W) / 12);
            const Izz = Math.max(10, mass * (L * L + H * H) / 12);
            return {
                Ixx: 1 / Ixx,
                Iyy: 1 / Iyy,
                Izz: 1 / Izz,
                Ixy: 0,
                Ixz: 0,
                Iyz: 0
            };
        }

        function applyInertiaInverse(invM, v) {
            return new THREE.Vector3(
                invM.Ixx * v.x + invM.Ixy * v.y + invM.Ixz * v.z,
                invM.Ixy * v.x + invM.Iyy * v.y + invM.Iyz * v.z,
                invM.Ixz * v.x + invM.Iyz * v.y + invM.Izz * v.z
            );
        }

        function alphaFromTorque(torqueWorld, quat, invM) {
            const invQ = quat.clone().invert();
            const local = torqueWorld.clone().applyQuaternion(invQ);
            return applyInertiaInverse(invM, local).applyQuaternion(quat);
        }

        function hoistSpeedScaleFactor() {
            return THREE.MathUtils.clamp(state.hoistSpeedScale != null ? state.hoistSpeedScale : 1, 0.25, 2.0);
        }

        function cargoHoistRates() {
            const scale = hoistSpeedScaleFactor();
            if (typeof RIG !== 'undefined' && RIG.computeUnifiedHoistRates) {
                return RIG.computeUnifiedHoistRates(scale);
            }
            const v = 0.85 * scale;
            return { up: v, down: v };
        }

        function winchSpeedForLoad() {
            return cargoHoistRates().up;
        }

        /** Alias — identical to cargoHoistRates (no STS-only boost). */
        function stsSpreaderHoistRates() {
            return cargoHoistRates();
        }

        /** Hold-button hoistSpeed (±). Identical for spreader and hook. */
        function hoistHoldSpeed(direction) {
            const r = cargoHoistRates();
            return direction >= 0 ? r.up : -r.down;
        }

        /** True when the winch / auto target is commanding a raise (not every autoHoist). */
        function isHoistRising() {
            if (phy._trialLiftActive) return true;
            if ((phy.hoistSpeed || 0) > 0.01) return true;
            if (phy.hookVel && phy.hookVel.y > 0.025) return true;
            if (phy.autoHoistActive && phy.hookTarget && phy.hookPos
                && phy.hookTarget.y > phy.hookPos.y + 0.02) return true;
            return false;
        }

        /** True when paying out / auto-lowering toward a lower target (incl. Hạ đất). */
        function isHoistLowering() {
            if (phy._setDownActive) return true;
            if ((phy.hoistSpeed || 0) < -0.01) return true;
            if (phy.hookVel && phy.hookVel.y < -0.025) return true;
            if (phy.autoHoistActive && phy.hookTarget && phy.hookPos
                && phy.hookTarget.y < phy.hookPos.y - 0.02) return true;
            return false;
        }

        if (typeof window !== 'undefined') {
            window.hoistSpeedScaleFactor = hoistSpeedScaleFactor;
            window.cargoHoistRates = cargoHoistRates;
            window.stsSpreaderHoistRates = stsSpreaderHoistRates;
            window.hoistHoldSpeed = hoistHoldSpeed;
            window.isHoistRising = isHoistRising;
            window.isHoistLowering = isHoistLowering;
        }

        // Ensures the 3D Hook Block + J-Hook + Master Link (extending down to y - 0.58m) NEVER penetrates
        // Ensures the 3D Hook Block + J-Hook + Master Link (extending down to y - 0.58m) NEVER penetrates
        // the Cargo outer shell, any Spreader/Lifting Beam body, or the Floor in any mode.
