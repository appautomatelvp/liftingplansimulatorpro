/**
 * rigging/hook_pool — hook block, pad-eyes, sling pool
 * Split from legacy god-file (strangler Phase 2 + Wave 6). Shared scope via assemble.
 */
/**
 * rigging — part of the lifting simulator.
 * Thin façade delegating 3D rigging hardware, reusable sling pool, cargo shell push,
 * rope routing and catenary solvers to GFX.HookPoolModules (`src/sim/rigging/pool/*`).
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

        function fitPathToFixedLength(pts, pointA, pointB, L0, solid, pad) {
            return GFX.HookPoolModules.fitPathToFixedLength(pts, pointA, pointB, L0, solid, pad, _hookPoolDeps);
        }
        function resamplePolyline(ctrl, count) { return GFX.HookPoolModules.resamplePolyline(THREE, ctrl, count); }
        function ropeTautness(chord, L0, tension, swl) { return GFX.HookPoolModules.ropeTautness(THREE, chord, L0, tension, swl); }
        function polylineLength(pts) { return GFX.HookPoolModules.polylineLength(pts); }
        function ropeMinBendRadius(ropeR, meta) { return GFX.HookPoolModules.ropeMinBendRadius(THREE, ropeR, meta); }
        function enforceMinBendRadius(pts, minR) { return GFX.HookPoolModules.enforceMinBendRadius(THREE, pts, minR); }
        function ejectFromCargoSolid(worldPt, pad, solid) { return GFX.HookPoolModules.ejectFromCargoSolid(worldPt, pad, solid, _hookPoolDeps); }
        function seedSurfaceDrape(pointA, pointB, solid, pad, targetLen, minBendR) {
            return GFX.HookPoolModules.seedSurfaceDrape(pointA, pointB, solid, pad, targetLen, minBendR, _hookPoolDeps);
        }
        function settleSoftRope(pts, targetLen, pad, ends, allowA, allowB, gravityScale, solid, minBendR) {
            return GFX.HookPoolModules.settleSoftRope(pts, targetLen, pad, ends, allowA, allowB, gravityScale, solid, minBendR, _hookPoolDeps);
        }
        function solveDrapedRopePath(pointA, pointB, fixedLen, ropeR, allowA, allowB, meta) {
            return GFX.HookPoolModules.solveDrapedRopePath(pointA, pointB, fixedLen, ropeR, allowA, allowB, meta, _hookPoolDeps);
        }
        function slingPathPoints(pointA, pointB, fixedLen, meta) {
            return GFX.HookPoolModules.slingPathPoints(pointA, pointB, fixedLen, meta, _hookPoolDeps);
        }
        function buildBrokenStubHangPath(pin, tip, ropeLen, N, settleAmt) {
            return GFX.HookPoolModules.buildBrokenStubHangPath(pin, tip, ropeLen, N, settleAmt, _hookPoolDeps);
        }
        function trueCatenaryPoints(A, B, ropeLen, N) { return GFX.HookPoolModules.trueCatenaryPoints(THREE, A, B, ropeLen, N); }
        function catenaryPoints(A, B, ropeLen, segCount) { return GFX.HookPoolModules.catenaryPoints(A, B, ropeLen, segCount, _hookPoolDeps); }
        function tensionQuaternion(fromWorld, toWorld) { return GFX.HookPoolModules.tensionQuaternion(THREE, fromWorld, toWorld); }
        function pathLeaveArrive(from, to, len, role, index) { return GFX.HookPoolModules.pathLeaveArrive(THREE, from, to); }
        function restRopeOnCargo(pts) { return GFX.HookPoolModules.restRopeOnCargo(pts, _hookPoolDeps); }
        function smoothSlingPolyline(pts, passes) { return GFX.HookPoolModules.smoothSlingPolyline(pts, passes); }
        function resampleSlingPath(pts, segments) { return GFX.HookPoolModules.resampleSlingPath(THREE, pts, segments); }
