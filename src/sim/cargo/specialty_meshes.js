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

        // Prefer centralized SafeLift3D i18n (src/i18n); fall back to module pack.
        const I18N = (typeof window !== 'undefined' && window.SafeLift && window.SafeLift.i18n && window.SafeLift.i18n.KEYS)
            ? window.SafeLift.i18n.KEYS
            : GFX.SpecialtyMeshes.I18N_FALLBACK;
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
            if (typeof ensureBeamPortAsset === 'function') ensureBeamPortAsset(beamType, state.stsSizeFt, state.stsTwinLift);
            const { spanX, spanZ } = getLPBoundingSpan();
            if (beamType !== 'container_spreader' && phy._stsHbVis && phy._stsHbVis.root) phy._stsHbVis.root.visible = false;

            spreaderRootGroup.name = GFX.SpecialtyMeshes.BEAM_MESH_NAMES[beamType] || 'Spreader_Beam';
            if (beamType === 'none') {
                spreaderRootGroup.visible = false;
                computeRiggingMassBreakdown();
                mountBeamBodies();
                return;
            }
            spreaderRootGroup.visible = true;

            const rigRef = typeof RIG !== 'undefined' ? RIG : null;
            if (beamType === 'container_spreader') {
                GFX.SpecialtyMeshes.buildStsSpreaderMeshes({
                    THREE, MATS, RIG: rigRef, state, spreaderRootGroup, customBeamMeshes,
                    resolveStsFitToCargo, addIsoTwistlockFeet, isStsDirectAttach, addPickMark, addJointShackle
                });
            } else {
                GFX.SpecialtyMeshes.buildMultiBeamSpreaderMeshes(beamType, spanX, spanZ, {
                    THREE, MATS, RIG: rigRef, state, spreaderRootGroup, customBeamMeshes,
                    memberSpec, memberDiameter, tagMember, dressTubularStrut, addModuliftEnd, addPickMark,
                    addJointShackle, addLugPlate, addIsoTwistlockFeet,
                    cascadedTopOffsetY: typeof cascadedTopOffsetY === 'function' ? cascadedTopOffsetY : null,
                    createLatticeBoomMesh,
                    applyCADFeatureEdges: typeof applyCADFeatureEdges === 'function' ? applyCADFeatureEdges : null,
                    buildTierMeshes
                });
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

