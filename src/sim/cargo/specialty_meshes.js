/**
 * cargo/specialty_meshes — reefer, open-top, car/ship, rebuild helpers
 * Split from legacy god-file (strangler Phase 2). Shared scope via assemble.
 */
        function addReeferMachineryUnit(targetGroup, L, W, H) {
            return GFX.SpecialtyMeshes.addReeferMachineryUnit(targetGroup, L, W, H, { THREE });
        }

        function addOpenTopTopAssembly(targetGroup, L, W, H) {
            return GFX.SpecialtyMeshes.addOpenTopTopAssembly(targetGroup, L, W, H, { THREE, MATS, state });
        }

        function addIsoFamily(group, type, L, W, H) {
            return GFX.SpecialtyMeshes.addIsoFamily(group, type, L, W, H, {
                THREE, MATS, addOpenTopContainer3D, addFlatRackContainer3D,
                addIsoTankContainer3D, addCornerCastings, addDeckOogCargoOverlay, addCorrugatedShell
            });
        }

        function addRealisticCar(group, L, W, H) {
            return GFX.SpecialtyMeshes.addRealisticCar(group, L, W, H, { THREE, MATS });
        }

        function addRealisticShip(group, L, W, H) {
            return GFX.SpecialtyMeshes.addRealisticShip(group, L, W, H, { THREE, MATS });
        }

        function applyXRayToCargo(group, isXray) {
            return GFX.SpecialtyMeshes.applyXRayToCargo(group, isXray);
        }
        window.applyXRayToCargo = applyXRayToCargo;

        function buildCargoMesh(type, L, W, H) {
            return GFX.SpecialtyMeshes.buildCargoMeshCore(type, L, W, H, {
                THREE, MATS, GFX: typeof GFX !== 'undefined' ? GFX : null, state,
                customCargoMeshes, applyCADFeatureEdges: typeof applyCADFeatureEdges === 'function' ? applyCADFeatureEdges : null,
                tintIsoCadClone, stampIsoTopTwistlockHoles, addOpenTopOogCargoAndTarp,
                measureCadDeckTopY, addDeckOogCargoOverlay, installIsoTankPressureVesselBarrel,
                addIsoTankXBracing, buildFrom20ftCadLengthened,
                addReeferMachineryUnit, addOpenTopTopAssembly,
                addIsoFamily, addCorrugatedShell, addRealisticCar, addRealisticShip
            });
        }

        // Prefer centralized SafeLift3D i18n (src/i18n); fall back to local pack.
        const I18N = (typeof window !== 'undefined' && window.SafeLift && window.SafeLift.i18n && window.SafeLift.i18n.KEYS)
            ? window.SafeLift.i18n.KEYS
            : {
                vi: {
                    hudHook: 'Tải Móc', hudHookUtil: '% SWL Móc', hudGross: 'Tổng Tải', hudRig: 'Bộ Treo',
                    hudBeta: 'Góc β', hudTf: 'Hệ số TF', hudLeg: '% SWL Cáp', hudMbl: 'MBL Min',
                    hudRadius: 'Bán kính R', hudCog: 'Lệch CoG', hudTilt: 'Nghiêng', hudClear: 'Cách Sàn', hudSpan: 'Nhịp dầm',
                    gearAuto: 'Theo thông số chung', gearCut: 'Cắt cáp', gearRepair: 'Nối lại', gearClear: 'Bỏ chọn',
                    cutTool: 'Cắt',
                    cutToolTitle: 'Kéo cắt cáp: bật rồi bấm vào cáp/xích để cắt đúng chỗ',
                    memLen: 'Chiều dài làm việc', pickA: 'Điểm bắt cáp A (từ tâm)', pickB: 'Điểm bắt cáp B (từ tâm)',
                    memSwl: 'SWL thanh', memMass: 'Tự trọng thanh', beamSwl: 'SWL cả bộ dầm', beamSf: 'Hệ số an toàn SF',
                    autoVal: 'Tự động', mixedVal: 'Khác nhau',
                    memTop: 'Dầm ngáng trên', memLowPlus: 'Dầm ngáng dưới +X', memLowMinus: 'Dầm ngáng dưới −X',
                    memTubular: 'Ngáng ống Modulift', memMain: 'Dầm nâng chữ H', memRailPos: 'Thanh dọc +Z', memRailNeg: 'Thanh dọc −Z',
                    memEndPos: 'Thanh đầu +X', memEndNeg: 'Thanh đầu −X', memBarPos: 'Dầm vòng +X', memBarNeg: 'Dầm vòng −X', memTruss: 'Dầm giàn trên',
                    gearBeam: 'Bộ dầm ngáng', gearHook: 'Móc cẩu', gearAsm: 'SWL bộ dầm'
                },
                en: {
                    hudHook: 'Hook Load', hudHookUtil: '% Hook SWL', hudGross: 'Gross Load', hudRig: 'Rigging',
                    hudBeta: 'Angle β', hudTf: 'TF Factor', hudLeg: '% Leg SWL', hudMbl: 'MBL Min',
                    hudRadius: 'Radius R', hudCog: 'CoG Off', hudTilt: 'Tilt', hudClear: 'Clearance', hudSpan: 'Span',
                    gearAuto: 'Use global', gearCut: 'Cut sling', gearRepair: 'Reeve', gearClear: 'Clear',
                    cutTool: 'Cut',
                    cutToolTitle: 'Cable scissors: turn on, then click a rope/chain to cut at that point',
                    memLen: 'Working length', pickA: 'Pick point A from centre', pickB: 'Pick point B from centre',
                    memSwl: 'Member SWL', memMass: 'Member self-weight', beamSwl: 'Assembly SWL', beamSf: 'Factor of safety',
                    autoVal: 'Automatic', mixedVal: 'Mixed',
                    memTop: 'Upper spreader beam', memLowPlus: 'Lower spreader +X', memLowMinus: 'Lower spreader −X',
                    memTubular: 'Modulift tubular strut', memMain: 'H-section lifting beam', memRailPos: 'Longitudinal +Z', memRailNeg: 'Longitudinal −Z',
                    memEndPos: 'End beam +X', memEndNeg: 'End beam −X', memBarPos: 'Basket beam +X', memBarNeg: 'Basket beam −X', memTruss: 'Upper truss beam',
                    gearBeam: 'Spreader assembly', gearHook: 'Hook', gearAsm: 'Assembly SWL'
                }
            };
        function t(key) {
            const api = (typeof window !== 'undefined' && window.SafeLift && window.SafeLift.i18n) ? window.SafeLift.i18n : null;
            if (api && typeof api.t === 'function') return api.t(key, state.lang);
            const pack = I18N[state.lang] || I18N.en;
            return pack[key] || key;
        }
        function bi(key) {
            return t(key);
        }
        function L(en, vi) {
            const api = (typeof window !== 'undefined' && window.SafeLift && window.SafeLift.i18n) ? window.SafeLift.i18n : null;
            if (api && typeof api.L === 'function') return api.L(en, vi, state.lang);
            return state.lang === 'en' ? en : vi;
        }

        function spanBase() {
            const xs = state.lugs.map(p => Math.abs(p.x));
            const zs = state.lugs.map(p => Math.abs(p.z));
            let spanX = Math.max(1.2, Math.max(...xs) * 2);
            let spanZ = Math.max(0.8, Math.max(...zs) * 2);
            const beam = state.gear && state.gear.beam;
            if (beam && beam.lengthM != null) spanX = Math.max(0.6, beam.lengthM);
            if (beam && beam.widthM != null) spanZ = Math.max(0.4, beam.widthM);
            return { spanX, spanZ };
        }

        function isoTwistlockSpan(ft) { return GFX.SpecialtyMeshes.isoTwistlockSpan(ft, state); }
        if (typeof window !== 'undefined') window.isoTwistlockSpan = isoTwistlockSpan;

        function stsFtFromCargoLength(L) { return GFX.SpecialtyMeshes.stsFtFromCargoLength(L, state); }
        function stsSpreaderSizeIndependent() { return GFX.SpecialtyMeshes.stsSpreaderSizeIndependent(state); }
        if (typeof window !== 'undefined') window.stsSpreaderSizeIndependent = stsSpreaderSizeIndependent;

        function resolveStsFitToCargo() { return GFX.SpecialtyMeshes.resolveStsFitToCargo({ state, isoCornerHoleHalf }); }
        if (typeof window !== 'undefined') window.resolveStsFitToCargo = resolveStsFitToCargo;

        function measureStsCadFramePlanSpan(root) { return GFX.SpecialtyMeshes.measureStsCadFramePlanSpan(root, { THREE }); }
        function measureStsCadTwistlockSpan(root) { return GFX.SpecialtyMeshes.measureStsCadTwistlockSpan(root, { THREE }); }
        function addIsoTwistlockFeet(parent, halfX, halfZ, yTop, isTwin = false) {
            return GFX.SpecialtyMeshes.addIsoTwistlockFeet(parent, halfX, halfZ, yTop, isTwin, { THREE, MATS });
        }
        function isStsDirectAttach() { return GFX.SpecialtyMeshes.isStsDirectAttach(state); }
        if (typeof window !== 'undefined') window.isStsDirectAttach = isStsDirectAttach;

        const STS_HB_VIS_LOCALS = GFX.SpecialtyMeshes.STS_HB_VIS_LOCALS;
        function ensureStsHeadblockVisual() {
            return GFX.SpecialtyMeshes.ensureStsHeadblockVisual({ THREE, RIG: typeof RIG !== 'undefined' ? RIG : null, scene, phy });
        }
        function clearStsHeadblockVisual() { return GFX.SpecialtyMeshes.clearStsHeadblockVisual({ phy }); }
        function updateStsHeadblockVisual() {
            return GFX.SpecialtyMeshes.updateStsHeadblockVisual({ THREE, RIG: typeof RIG !== 'undefined' ? RIG : null, scene, state, phy });
        }
        if (typeof window !== 'undefined') {
            window.updateStsHeadblockVisual = updateStsHeadblockVisual;
            window.clearStsHeadblockVisual = clearStsHeadblockVisual;
        }

        function _beamMassDeps() {
            return {
                THREE, RIG: typeof RIG !== 'undefined' ? RIG : null,
                CAE: typeof CAE !== 'undefined' ? CAE : null,
                state, phy, jointLinks, spanBase, resolveStsFitToCargo, isoTwistlockSpan,
                effectiveSlingType: typeof effectiveSlingType === 'function' ? effectiveSlingType : null
            };
        }
        function memberCatalog() { return GFX.SpecialtyMeshes.memberCatalog(state); }
        function memberStore(id) { return GFX.SpecialtyMeshes.memberStore(id, state); }
        function memberSpec(id) { return GFX.SpecialtyMeshes.memberSpec(id, _beamMassDeps()); }
        function getLPBoundingSpan() { return GFX.SpecialtyMeshes.getLPBoundingSpan(_beamMassDeps()); }
        function beamOuterDiameter() { return GFX.SpecialtyMeshes.beamOuterDiameter({ THREE, state }); }
        function memberDiameter(id) { return GFX.SpecialtyMeshes.memberDiameter(id, { THREE, state }); }
        function estimateMemberStructuralMassKg(id) { return GFX.SpecialtyMeshes.estimateMemberStructuralMassKg(id, _beamMassDeps()); }
        function markMassBreakdownDirty() { return GFX.SpecialtyMeshes.markMassBreakdownDirty(phy); }
        if (typeof window !== 'undefined') window.markMassBreakdownDirty = markMassBreakdownDirty;
        function computeRiggingMassBreakdown() { return GFX.SpecialtyMeshes.computeRiggingMassBreakdown(_beamMassDeps()); }

        function _beamHardwareDeps() {
            return {
                THREE, MATS, state, spreaderRootGroup, jointLinks,
                createBossRingGeometry, buildHardwareMesh, memberDiameter
            };
        }
        function tagMember(mesh, id) { return GFX.SpecialtyMeshes.tagMember(mesh, id, _beamHardwareDeps()); }
        function addLugPlate(x, y, z, memberId, boreAlongX) { return GFX.SpecialtyMeshes.addLugPlate(x, y, z, memberId, boreAlongX, _beamHardwareDeps()); }
        function addModuliftEnd(x, y, memberId, outward, twinLowerEars) { return GFX.SpecialtyMeshes.addModuliftEnd(x, y, memberId, outward, twinLowerEars, _beamHardwareDeps()); }
        function dressTubularStrut(length, y, axis, memberId, originX = 0, originZ = 0) { return GFX.SpecialtyMeshes.dressTubularStrut(length, y, axis, memberId, originX, originZ, _beamHardwareDeps()); }
        function addPickMark(x, y, z, id) { return GFX.SpecialtyMeshes.addPickMark(x, y, z, id, _beamHardwareDeps()); }
        function addJointShackle(x, y, z, memberId, link) { return GFX.SpecialtyMeshes.addJointShackle(x, y, z, memberId, link, _beamHardwareDeps()); }

        // Coalesce rapid OD/length/type tweaks into one mesh rebuild (keeps 1080p UI responsive)
        let _spreaderRebuildTimer = null;
        function scheduleRebuildSpreaderVisuals(delayMs) {
            const ms = delayMs == null ? 90 : delayMs;
            if (_spreaderRebuildTimer) clearTimeout(_spreaderRebuildTimer);
            _spreaderRebuildTimer = setTimeout(() => {
                _spreaderRebuildTimer = null;
                rebuildSpreaderVisuals();
            }, ms);
        }
        function flushRebuildSpreaderVisuals() {
            if (_spreaderRebuildTimer) {
                clearTimeout(_spreaderRebuildTimer);
                _spreaderRebuildTimer = null;
                rebuildSpreaderVisuals();
            }
        }
        if (typeof window !== 'undefined') {
            window.scheduleRebuildSpreaderVisuals = scheduleRebuildSpreaderVisuals;
            window.flushRebuildSpreaderVisuals = flushRebuildSpreaderVisuals;
        }

        function markRenderPerfBurst(ms) {
            if (!state.renderPerf) state.renderPerf = { level: 2, emaMs: 16.7, burstUntil: 0 };
            state.renderPerf.burstUntil = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + (ms || 1600);
            state.renderPerf.level = 0;
            // Invalidate sling geometry caches so first frame after rebuild redraws seating
            if (Array.isArray(sling3DPool)) {
                sling3DPool.forEach(s => {
                    s._cacheA = null;
                    s._cacheB = null;
                    s._cacheLen = null;
                    s._cacheTaut = null;
                });
            }
        }
        if (typeof window !== 'undefined') window.markRenderPerfBurst = markRenderPerfBurst;

        function rebuildSpreaderVisuals() {
            if (_spreaderRebuildTimer) {
                clearTimeout(_spreaderRebuildTimer);
                _spreaderRebuildTimer = null;
            }
            if (typeof markMassBreakdownDirty === 'function') markMassBreakdownDirty();
            markRenderPerfBurst(1800);
            disposeBeamGroups();
            jointLinks.length = 0;
            while (spreaderRootGroup.children.length > 0) spreaderRootGroup.remove(spreaderRootGroup.children[0]);

            const { beamType } = state;
            if (typeof ensureBeamPortAsset === 'function') {
                ensureBeamPortAsset(beamType, state.stsSizeFt, state.stsTwinLift);
            }
            const { spanX, spanZ } = getLPBoundingSpan();
            if (beamType !== 'container_spreader' && phy._stsHbVis && phy._stsHbVis.root) {
                phy._stsHbVis.root.visible = false;
            }

            const BEAM_MESH_NAMES = {
                none: 'Bridle_Sling',
                spreader: 'Modular_Spreader_Beam',
                modulift_spreader_glb: 'Modular_Spreader_Beam',
                lifting_beam: 'Lifting_Beam',
                h_beam: 'H_Beam_Spreader',
                cascaded: 'Cascaded_Spreader_System',
                inline4: 'Cascaded_Spreader_System',
                spatial8: 'Cascaded_Spreader_System',
                inline8: 'Cascaded_Spreader_System',
                container_spreader: 'ISO_Container_Spreader',
                frame: 'H_Beam_Spreader',
                modular_truss: 'Spreader_Beam',
                basket: 'Spreader_Beam'
            };
            spreaderRootGroup.name = BEAM_MESH_NAMES[beamType] || 'Spreader_Beam';

            if (beamType === 'none') {
                spreaderRootGroup.visible = false;
                computeRiggingMassBreakdown();
                mountBeamBodies();
                return;
            }
            spreaderRootGroup.visible = true;

            if (beamType === 'container_spreader') {
                // Yellow body + pins follow chosen STS ISO class (20/40/45/twin).
                // Linked direct: resolveStsFitToCargo already matched ft → cargo outer.
                // Cable / unlinked: mesh stays at user stsSizeFt even if box is another size.
                const fit = resolveStsFitToCargo();
                const { outerL, outerW, halfX, halfZ, ft, iso } = fit;
                const halfOuterX = outerL * 0.5;
                const halfOuterZ = outerW * 0.5;
                const targetOuterL = (iso && iso.outerL) || outerL;
                const targetOuterW = (iso && iso.outerW) || outerW;
                const targetSpanX = (iso && iso.spanX) || (halfX * 2);
                const targetSpanZ = (iso && iso.spanZ) || (halfZ * 2);

                // Beam pitch = selected STS twistlock centres (not cargo footprint when independent)
                if (state.gear && state.gear.beam) {
                    state.gear.beam.lengthM = targetSpanX;
                    state.gear.beam.widthM = targetSpanZ;
                }

                const stsKey = state.stsTwinLift
                    ? 'sts_spreader_twin'
                    : (ft <= 20 ? 'sts_spreader_20' : (ft >= 45 ? 'sts_spreader_45' : 'sts_spreader_40'));
                const stsCad = customBeamMeshes && customBeamMeshes[stsKey];

                if (stsCad) {
                    const cad = stsCad.clone(true);
                    if (typeof RIG !== 'undefined' && RIG.calibrateStsCadToIsoEnvelope) {
                        RIG.calibrateStsCadToIsoEnvelope(cad, {
                            outerLength: targetOuterL,
                            outerWidth: targetOuterW,
                            endBeamBottomY: -0.34
                        });
                    } else {
                        cad.updateMatrixWorld(true);
                        const box = new THREE.Box3().setFromObject(cad);
                        const sz = new THREE.Vector3(), c = new THREE.Vector3();
                        box.getSize(sz); box.getCenter(c);
                        cad.position.sub(c);
                        cad.scale.set(targetOuterL / Math.max(0.5, sz.x), 1, targetOuterW / Math.max(0.5, sz.z));
                    }

                    // Hide CAD twistlocks — procedural feet sit on exact ISO hole centres
                    cad.traverse(o => {
                        const n = `${o.name || ''} ${o.material?.name || ''}`.toLowerCase();
                        if (n.includes('twistlock')) {
                            o.visible = false;
                            return;
                        }
                        if (!o.isMesh) return;
                        o.castShadow = true;
                        o.receiveShadow = true;
                        o.userData.gearKind = 'member';
                        o.userData.memberId = 'spreader_main';
                        o.userData.memberBody = true;
                    });

                    // Calibration for STS Twin-Lift center mechanism: ensure twin center modules align with container corners (X = ±0.1405m)
                    if (state.stsTwinLift) {
                        cad.traverse(child => {
                            if (!child.isMesh || !child.geometry) return;
                            const n = (child.name || '').toLowerCase();
                            if (n.includes('twinlift_center_module')) {
                                const pos = child.geometry.attributes.position;
                                if (pos && !child.userData._twinFitted) {
                                    let needsShift = false;
                                    for (let i = 0; i < pos.count; i++) {
                                        const x = pos.getX(i);
                                        if (x < -0.28 && x > -0.6) { needsShift = true; break; }
                                    }
                                    if (needsShift) {
                                        for (let i = 0; i < pos.count; i++) {
                                            const x = pos.getX(i);
                                            if (x < -0.22 && x > -0.6) pos.setX(i, x + 0.1995);
                                            else if (x > 0.22 && x < 0.6) pos.setX(i, x - 0.1995);
                                        }
                                        pos.needsUpdate = true;
                                        child.geometry.computeBoundingBox();
                                    }
                                    child.userData._twinFitted = true;
                                }
                            }
                        });
                    }

                    if (!(typeof RIG !== 'undefined' && RIG.calibrateStsCadToIsoEnvelope)) {
                        const box3 = new THREE.Box3().setFromObject(cad);
                        cad.position.y -= (box3.min.y + 0.34);
                    }

                    cad.userData.gearKind = 'member';
                    cad.userData.memberId = 'spreader_main';
                    cad.userData.memberBody = true;
                    spreaderRootGroup.add(cad);
                } else {
                    const yellow = MATS.spreaderYellow || MATS.yellowHazard;
                    const bar = new THREE.Mesh(new THREE.BoxGeometry(outerL * 0.52, 0.55, 0.85), yellow);
                    bar.userData.gearKind = 'member';
                    bar.userData.memberId = 'spreader_main';
                    bar.userData.memberBody = true;
                    spreaderRootGroup.add(bar);
                    [-1, 1].forEach(sx => {
                        const end = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, Math.min(2.438, outerW)), yellow);
                        // End beams flush to exact ISO container outer corners (zero overhang, underside at -0.34)
                        end.position.set(sx * (halfOuterX - 0.275), -0.09, 0);
                        end.userData.gearKind = 'member';
                        end.userData.memberId = sx > 0 ? 'endPlus' : 'endMinus';
                        end.userData.memberBody = true;
                        spreaderRootGroup.add(end);
                    });
                    if (state.stsTwinLift) {
                        [-1, 1].forEach(sx => {
                            const midBlock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, outerW), yellow);
                            midBlock.position.set(sx * 0.1405, -0.05, 0);
                            midBlock.userData.gearKind = 'member';
                            midBlock.userData.memberId = sx > 0 ? 'twinCenterPlus' : 'twinCenterMinus';
                            midBlock.userData.memberBody = true;
                            spreaderRootGroup.add(midBlock);
                        });
                    }
                }

                // Corner locator pads: guarantee yellow reaches exactly ±outer/2 even if CAD drifts
                {
                    const yellow = MATS.spreaderYellow || MATS.yellowHazard;
                    const pads = new THREE.Group();
                    pads.name = 'STS_OuterCornerPads';
                    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach((s, i) => {
                        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.22), yellow);
                        pad.position.set(s[0] * (halfOuterX - 0.11), -0.18, s[1] * (halfOuterZ - 0.11));
                        pad.userData.gearKind = 'member';
                        pad.userData.memberId = 'spreader_main';
                        pad.userData.memberBody = true;
                        pad.name = `OuterCorner_${i}`;
                        pads.add(pad);
                    });
                    spreaderRootGroup.add(pads);
                }

                // Twistlock feet follow selected STS pitch (housing bottom flush at -0.34 m).
                addIsoTwistlockFeet(spreaderRootGroup, halfX, halfZ, -0.32, state.stsTwinLift);
                if (typeof RIG !== 'undefined' && RIG.applyBrommaStsChassisFinish) {
                    RIG.applyBrommaStsChassisFinish(THREE, spreaderRootGroup, { outerL: targetOuterL, outerW: targetOuterW, halfX, halfZ });
                }

                // Cable hang: shackle / leg pick points sit above CARGO corner holes so the
                // four legs hang near-vertical (normal hoist). Angled 40→20 outer-corner
                // hang caused endless sway + Zone-3 snaps. Mesh may still be a longer STS.
                const cableHang = typeof isStsDirectAttach === 'function'
                    ? !isStsDirectAttach()
                    : (state.stsAttachMode || 'direct') === 'cable';
                const hangX = cableHang
                    ? (fit.cargoHalfX != null ? fit.cargoHalfX : halfX)
                    : halfX;
                const hangZ = cableHang
                    ? (fit.cargoHalfZ != null ? fit.cargoHalfZ : halfZ)
                    : halfZ;

                addPickMark(hangX, 0, hangZ, 'corner0');
                addPickMark(-hangX, 0, hangZ, 'corner1');
                addPickMark(-hangX, 0, -hangZ, 'corner2');
                addPickMark(hangX, 0, -hangZ, 'corner3');

                if (cableHang) {
                    // Always mount STS shackles directly on the Spreader's actual End-Beam corners (never float outside a 20ft spreader)
                    [
                        [halfX, halfZ, 0], [-halfX, halfZ, 1],
                        [-halfX, -halfZ, 2], [halfX, -halfZ, 3]
                    ].forEach(row => {
                        addJointShackle(row[0], -0.28, row[1], 'spreader_main', { role: 'leg', index: row[2] });
                    });
                }

            } else if (beamType === 'spreader') {
                // MODULIFT MODULAR TUBULAR COMPRESSION SPREADER STRUT
                const main = memberSpec('main');
                const od = memberDiameter('main');
                // End fittings ~0.30 m each side; pipe must overlap taper so no air gap
                const endInset = 0.30;
                const spanAB = Math.abs(main.a - main.b);
                const coreLen = Math.max(0.3, spanAB - endInset * 2);
                const midX = (main.a + main.b) * 0.5;
                const strutPipe = new THREE.Mesh(new THREE.CylinderGeometry(od / 2, od / 2, coreLen, 28));
                strutPipe.rotation.z = Math.PI / 2;
                strutPipe.position.set(midX, 0, 0);
                tagMember(strutPipe, 'main');
                dressTubularStrut(coreLen, 0, 'x', 'main');

                addModuliftEnd(main.a, 0, 'main', main.a >= main.b ? 1 : -1, true);
                addModuliftEnd(main.b, 0, 'main', main.b > main.a ? 1 : -1, true);

                addPickMark(main.a, 0, 0, 'main');
                addPickMark(main.b, 0, 0, 'main');

                // Separated upper (+0.22m) and twin lower (-0.22m, ±0.065m) forged shackles
                addJointShackle(main.a,  0.22,  0.000, 'main', { role: 'upper', index: 1 });
                addJointShackle(main.a, -0.22,  0.065, 'main', { role: 'leg',   index: 0 });
                addJointShackle(main.a, -0.22, -0.065, 'main', { role: 'leg',   index: 3 });

                addJointShackle(main.b,  0.22,  0.000, 'main', { role: 'upper', index: 0 });
                addJointShackle(main.b, -0.22,  0.065, 'main', { role: 'leg',   index: 1 });
                addJointShackle(main.b, -0.22, -0.065, 'main', { role: 'leg',   index: 2 });

            } else if (beamType === 'lifting_beam') {
                const main = memberSpec('main');
                const topMode = state.liftingBeamTopMode || 'bridle2';
                const bottomMode = state.liftingBeamBottomMode || 'cable';
                if (typeof RIG !== 'undefined' && RIG.buildHStyleLiftingBeamMeshes) {
                    RIG.buildHStyleLiftingBeamMeshes({
                        group: spreaderRootGroup,
                        yellowMat: MATS.yellowHazard,
                        darkMat: MATS.darkSteel,
                        spanX: main.length,
                        spanZ,
                        cargoDims: state,
                        topMode,
                        bottomMode,
                        tagMesh: tagMember,
                        addLug: addLugPlate,
                        addPick: addPickMark,
                        addShackle: addJointShackle,
                        addTwistlockFeet: addIsoTwistlockFeet
                    });
                } else {
                    const web = new THREE.Mesh(new THREE.BoxGeometry(main.length, 0.274, 0.028, 32, 1, 1));
                    tagMember(web, 'main');
                }

            } else if (beamType === 'cascaded' || beamType === 'modular_truss') {
                const topId = beamType === 'modular_truss' ? 'truss' : 'top';
                const top = memberSpec(topId);
                // Must match physics beamRecipe yTop (pin-to-pin hanger = hangerSlingLength)
                const yTop = (typeof cascadedTopOffsetY === 'function')
                    ? cascadedTopOffsetY()
                    : Math.max(beamType === 'modular_truss' ? 1.25 : 1.40, (state.hangerSlingLength || 2) + 0.40);
                if (beamType === 'modular_truss') {
                    const trussMat = (MATS.yellowHazard && MATS.yellowHazard.clone)
                        ? MATS.yellowHazard.clone()
                        : MATS.yellowHazard;
                    if (trussMat && trussMat.metalness != null) {
                        trussMat.metalness = 0.55;
                        trussMat.roughness = 0.38;
                    }
                    const truss = createLatticeBoomMesh(top.length, 0.52, trussMat);
                    truss.rotation.z = -Math.PI / 2;
                    truss.position.set(-top.length / 2, yTop, 0);
                    truss.userData.memberId = topId;
                    truss.userData.gearKind = 'member';
                    truss.traverse(o => {
                        if (o.isMesh) {
                            o.userData.gearKind = 'member';
                            o.userData.memberId = topId;
                            o.userData.memberBody = true;
                            o.castShadow = true;
                            o.receiveShadow = true;
                        }
                    });
                    if (typeof applyCADFeatureEdges === 'function') applyCADFeatureEdges(truss, false);
                    spreaderRootGroup.add(truss);
                } else {
                    const od = memberDiameter(topId);
                    const endInset = 0.30;
                    const coreLen = Math.max(0.3, Math.abs(top.a - top.b) - endInset * 2);
                    const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(od / 2, od / 2, coreLen, 24));
                    mainPipe.rotation.z = Math.PI / 2;
                    mainPipe.position.set((top.a + top.b) * 0.5, yTop, 0);
                    tagMember(mainPipe, topId);
                    dressTubularStrut(coreLen, yTop, 'x', topId);
                }
                addModuliftEnd(top.a, yTop, topId, top.a >= 0 ? 1 : -1, false);
                addModuliftEnd(top.b, yTop, topId, top.b >= 0 ? 1 : -1, false);

                // 2-4-4 visuals: each sub-beam gets TWO hangers to its two ends (V), never a centre drop
                [
                    { spec: memberSpec('lowPlus'), x: top.a, hA: 0, hB: 1 },
                    { spec: memberSpec('lowMinus'), x: top.b, hA: 2, hB: 3 }
                ].forEach(({ spec, x, hA, hB }) => {
                    const sod = Math.max(0.08, memberDiameter(spec.id));
                    const sub = new THREE.Mesh(new THREE.CylinderGeometry(sod / 2, sod / 2, spec.length, 22));
                    sub.rotation.x = Math.PI / 2;
                    sub.position.set(x, 0, 0);
                    tagMember(sub, spec.id);
                    dressTubularStrut(spec.length, 0, 'z', spec.id, x, 0);
                    // Top eyes of sub-beam at BOTH ends (hanger landing) + underside leg eyes
                    addLugPlate(x,  0.18, spec.a, spec.id, true);
                    addLugPlate(x,  0.18, spec.b, spec.id, true);
                    addLugPlate(x, -0.18, spec.a, spec.id, true);
                    addLugPlate(x, -0.18, spec.b, spec.id, true);
                    const upperIndex = x >= 0 ? 1 : 0;
                    const legPos = x >= 0 ? 0 : 1;
                    const legNeg = x >= 0 ? 3 : 2;
                    addJointShackle(x, yTop + 0.22, 0, topId, { role: 'upper', index: upperIndex });
                    // Twin drop from main-beam end fitting
                    addJointShackle(x, yTop - 0.22,  0.06, topId, { role: 'hanger', index: hA });
                    addJointShackle(x, yTop - 0.22, -0.06, topId, { role: 'hanger', index: hB });
                    addJointShackle(x, 0.18, spec.a, spec.id, { role: 'hangerB', index: hA });
                    addJointShackle(x, 0.18, spec.b, spec.id, { role: 'hangerB', index: hB });
                    addJointShackle(x, -0.18, spec.a, spec.id, { role: 'leg', index: legPos });
                    addJointShackle(x, -0.18, spec.b, spec.id, { role: 'leg', index: legNeg });
                    // Placeholder V stubs (stripped by mountBeamBodies; XPBD draws live cables)
                    const hangerLen = Math.max(0.35, (typeof cascadedTopOffsetY === 'function'
                        ? (state.hangerSlingLength || 2.0)
                        : (yTop - 0.40)));
                    [spec.a, spec.b].forEach((zEnd, i) => {
                        const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, hangerLen, 8), MATS.wireRope);
                        stub.position.set(x, 0.18 + hangerLen * 0.5, zEnd * 0.15);
                        stub.userData.isHanger = true;
                        stub.userData.gearKind = 'member';
                        stub.userData.memberId = spec.id;
                        stub.userData.hangerIndex = i === 0 ? hA : hB;
                        spreaderRootGroup.add(stub);
                    });
                });

            } else if (beamType === 'frame') {
                // 4-POINT RECTANGULAR BOX-SECTION LIFTING FRAME
                const thick = 0.18;
                ['railPos', 'railNeg'].forEach(id => {
                    const spec = memberSpec(id);
                    const z = id === 'railPos' ? spanZ / 2 : -spanZ / 2;
                    const rail = new THREE.Mesh(new THREE.BoxGeometry(spec.length + thick, thick, thick));
                    rail.position.z = z;
                    tagMember(rail, id);
                    addPickMark(spec.a, 0, z, id);
                    addPickMark(spec.b, 0, z, id);
                });
                ['endPos', 'endNeg'].forEach(id => {
                    const spec = memberSpec(id);
                    const x = id === 'endPos' ? spanX / 2 : -spanX / 2;
                    const end = new THREE.Mesh(new THREE.BoxGeometry(thick, thick, spec.length + thick));
                    end.position.x = x;
                    tagMember(end, id);
                    addPickMark(x, 0, spec.a, id);
                    addPickMark(x, 0, spec.b, id);
                });
                [[spanX / 2, spanZ / 2, 0], [-spanX / 2, spanZ / 2, 1], [-spanX / 2, -spanZ / 2, 2], [spanX / 2, -spanZ / 2, 3]].forEach(([x, z, i]) => {
                    const id = z > 0 ? 'railPos' : 'railNeg';
                    // Corner stiffener gusset + separated upper/lower lugs
                    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.28), MATS.darkSteel);
                    gusset.position.set(x, 0, z);
                    gusset.userData.memberId = id;
                    gusset.userData.gearKind = 'member';
                    spreaderRootGroup.add(gusset);
                    addLugPlate(x,  0.18, z, id, false);
                    addLugPlate(x, -0.18, z, id, false);
                    addJointShackle(x,  0.18, z, id, { role: 'upper', index: i });
                    addJointShackle(x, -0.18, z, id, { role: 'leg',   index: i });
                });

            } else if (beamType === 'basket') {
                [{ id: 'barPos', x: spanX / 2 }, { id: 'barNeg', x: -spanX / 2 }].forEach(({ id, x }) => {
                    const spec = memberSpec(id);
                    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, spec.length, 24));
                    bar.rotation.x = Math.PI / 2;
                    bar.position.set(x, 0, 0);
                    tagMember(bar, id);
                    addPickMark(x, 0, spec.a, id);
                    addPickMark(x, 0, spec.b, id);
                    const legA = x > 0 ? 0 : 1;
                    const legB = x > 0 ? 3 : 2;
                    addLugPlate(x,  0.14, spec.a, id, true);
                    addLugPlate(x, -0.14, spec.a, id, true);
                    addLugPlate(x,  0.14, spec.b, id, true);
                    addLugPlate(x, -0.14, spec.b, id, true);
                    addJointShackle(x,  0.14, spec.a, id, { role: 'upper', index: legA });
                    addJointShackle(x, -0.14, spec.a, id, { role: 'leg',   index: legA });
                    addJointShackle(x,  0.14, spec.b, id, { role: 'upper', index: legB });
                    addJointShackle(x, -0.14, spec.b, id, { role: 'leg',   index: legB });
                });

            } else if (beamType === 'inline4' || beamType === 'inline8' || beamType === 'spatial8') {
                buildTierMeshes(beamType);

            } else if (customBeamMeshes[beamType]) {
                const customB = customBeamMeshes[beamType].clone();
                if (!(customB.userData && customB.userData.isNormalizedAsset)) {
                    const bbox = new THREE.Box3().setFromObject(customB);
                    const sz = new THREE.Vector3();
                    bbox.getSize(sz);
                    customB.scale.multiply(new THREE.Vector3(
                        (spanX + 0.3) / Math.max(0.2, sz.x),
                        1.0,
                        (spanZ + 0.2) / Math.max(0.2, sz.z)
                    ));
                }
                spreaderRootGroup.add(customB);
            }
            if (typeof GFX !== 'undefined' && GFX.stampSpreaderBrandDecals) {
                GFX.stampSpreaderBrandDecals(THREE, spreaderRootGroup, beamType, spanX);
            }

            computeRiggingMassBreakdown();
            spreaderRootGroup.userData.gearKind = 'beam';
            spreaderRootGroup.userData.gearIndex = 0;
            placeExtraPicks();
            mountBeamBodies();
        }

