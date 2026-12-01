/**
 * library/reconstruction_export — 2D→3D, OBJ export, render loop
 * Split from legacy god-file (strangler Phase 2). Shared scope via assemble.
 */
        function _libDeps() {
            return {
                THREE, state, phy, replay, activeCargoVisual, camera, sceneRenderer, renderer,
                GFX: typeof GFX !== 'undefined' ? GFX : null,
                RIG: typeof RIG !== 'undefined' ? RIG : null,
                AssemblyEngine: typeof AssemblyEngine !== 'undefined' ? AssemblyEngine : null,
                HullOptimizer: typeof HullOptimizer !== 'undefined' ? HullOptimizer : null,
                LOCAL_STORAGE_CUSTOM_3D_KEY, libraryCatalog, studioPreviewGroup,
                customCargoMeshes, customBeamMeshes, customCraneMeshes, customHwMeshes,
                getLastUploadedImage: () => lastUploadedImage,
                setLastUploadedImage: (v) => { lastUploadedImage = v; },
                getPendingCustomGroup: () => pendingCustomGroup,
                setPendingCustomGroup: (v) => { pendingCustomGroup = v; },
                getCurrentUploaded3DResult: () => currentUploaded3DResult,
                getActiveLibraryCategory: () => activeLibraryCategory,
                setActiveLibraryCategory: (v) => { activeLibraryCategory = v; },
                getSelectedLibraryItem: () => selectedLibraryItem,
                setSelectedLibraryItem: (v) => { selectedLibraryItem = v; },
                getAssemblyEngine: () => assemblyEngine,
                setAssemblyEngine: (v) => { assemblyEngine = v; },
                getCurrentStudioMode: () => currentStudioMode,
                setCurrentStudioMode: (v) => { currentStudioMode = v; },
                applyCADFeatureEdges, addScaleReferenceVisuals, autoFrameStudioCamera,
                generateDemoSTLMechanicalPart, render3DLibraryGrid, previewLibraryItemIn3D,
                applyLibraryAssetToSimulation, buildCargoMesh, syncCoGSlidersFromState,
                drawDefaultSampleSilhouetteAndExtrude, rebuild3DFromUploadedImage,
                showPendingGroupInPreview, buildAssemblyPartMesh, updateAssembly3DPreview,
                renderAssemblyPartsUI, saveCustomAssetsToLocalStorage
            };
        }

        function drawDefaultSampleSilhouetteAndExtrude() { return GFX.LibraryModules.drawDefaultSampleSilhouetteAndExtrude(_libDeps()); }
        function handle2DImageUploadFor3D(e) { return GFX.LibraryModules.handle2DImageUploadFor3D(e, _libDeps()); }
        function rebuild3DFromUploadedImage(img) { return GFX.LibraryModules.rebuild3DFromUploadedImage(img, _libDeps()); }
        async function runAIVision3DReconstruction() { return GFX.LibraryModules.runAIVision3DReconstruction(); }
        function showPendingGroupInPreview(group, statsText) { return GFX.LibraryModules.showPendingGroupInPreview(group, statsText, _libDeps()); }
        function savePendingCustom3DToLibrary() { return GFX.LibraryModules.savePendingCustom3DToLibrary(_libDeps()); }
        function downloadTextFile(filename, text) { return GFX.LibraryModules.downloadTextFile(filename, text); }
        function exportCurrentActive3DToOBJ() { return GFX.LibraryModules.exportCurrentActive3DToOBJ(_libDeps()); }
        function buildAssemblyPartMesh(type, L, W, H, color) { return GFX.LibraryModules.buildAssemblyPartMesh(type, L, W, H, color, _libDeps()); }
        function updateAssembly3DPreview() { return GFX.LibraryModules.updateAssembly3DPreview(_libDeps()); }
        function renderAssemblyPartsUI() { return GFX.LibraryModules.renderAssemblyPartsUI(_libDeps()); }
        function saveAssemblyToLibraryAndSim() { return GFX.LibraryModules.saveAssemblyToLibraryAndSim(_libDeps()); }
        function saveCustomAssetsToLocalStorage() { return GFX.LibraryModules.saveCustomAssetsToLocalStorage(_libDeps()); }
        function restoreCustomAssetsFromLocalStorage() { return GFX.LibraryModules.restoreCustomAssetsFromLocalStorage(_libDeps()); }
        function switchStudioMode(mode) { return GFX.LibraryModules.switchStudioMode(mode, _libDeps()); }
        function calibratedWeight(type, L, W, H) { return GFX.LibraryModules.calibratedWeight(type, L, W, H, { THREE }); }
        function setDimAndCoG(vals) { return GFX.LibraryModules.setDimAndCoG(vals, { state, syncCoGSlidersFromState }); }
        function onWindowResize() { return GFX.LibraryModules.onWindowResize(_libDeps()); }
        function pushReplaySample() { return GFX.LibraryModules.pushReplaySample(_libDeps()); }
        function stepReplay(dt) { return GFX.LibraryModules.stepReplay(dt, _libDeps()); }

        const camRt = GFX.LibraryModules.createCameraRuntimeState(THREE);
        let prevFollowWorldPos = null;

        function easeInOutCubic(t) { return GFX.LibraryModules.easeInOutCubic(t); }

        function _camDeps() {
            return {
                THREE, state, phy, camera, controls, camRt,
                cargoComNow: typeof cargoComNow === 'function' ? cargoComNow : null,
                groundSurfaceY: typeof groundSurfaceY === 'function' ? groundSurfaceY : null,
                getDragTarget: () => (typeof dragTarget !== 'undefined' ? dragTarget : null),
                getCameraFollowMarker: () => (typeof cameraFollowMarker !== 'undefined' ? cameraFollowMarker : null),
                getPrevFollowWorldPos: () => prevFollowWorldPos,
                setPrevFollowWorldPos: (v) => { prevFollowWorldPos = v; camRt.prevFollowWorldPos = v; },
                getCamCinema: () => camRt.camCinema,
                setCamCinema: (v) => { camRt.camCinema = v; },
                getCinematicFocusWorld, ensureCameraFollowState, ensureUiPanBias,
                startCinematicUiFrame: typeof startCinematicUiFrame === 'function' ? startCinematicUiFrame : null,
                syncCameraFollowUI: typeof syncCameraFollowUI === 'function' ? syncCameraFollowUI : null,
                getActivityCameraFocusWorld, getCameraFollowTargetWorld, centerCameraOnFollowTarget,
                bakeCameraLockedOffset, seedFlycamFromView, cycleCargoAngleShot,
                applyUiSafePanNow, panVectorToPlaceWorldAtNdc, getUiSafeNdcCenter, invalidateUiSafeNdcCache
            };
        }

        function invalidateUiSafeNdcCache() { return GFX.LibraryModules.invalidateUiSafeNdcCache(camRt); }
        if (typeof window !== 'undefined') {
            window.invalidateUiSafeNdcCache = invalidateUiSafeNdcCache;
            if (typeof window.addEventListener === 'function') window.addEventListener('resize', invalidateUiSafeNdcCache, { passive: true });
        }
        function computeUiSafeNdcCenter() { return GFX.LibraryModules.computeUiSafeNdcCenter(camRt); }
        function getUiSafeNdcCenter(force) { return GFX.LibraryModules.getUiSafeNdcCenter(force, camRt); }
        function applyUiSafePanNow(focusWorld) { return GFX.LibraryModules.applyUiSafePanNow(focusWorld, _camDeps()); }
        function reframeAutoToUiSafeCenter(opts) { return GFX.LibraryModules.reframeAutoToUiSafeCenter(opts, _camDeps()); }
        if (typeof window !== 'undefined') {
            window.getUiSafeNdcCenter = getUiSafeNdcCenter;
            window.reframeAutoToUiSafeCenter = reframeAutoToUiSafeCenter;
            window.applyUiSafePanNow = applyUiSafePanNow;
        }

        function getCinematicFocusWorld(out) { return GFX.LibraryModules.getCinematicFocusWorld(out, _camDeps()); }
        function ensureCameraFollowState() { return GFX.LibraryModules.ensureCameraFollowState(_camDeps()); }
        function bakeCameraLockedOffset() { return GFX.LibraryModules.bakeCameraLockedOffset(_camDeps()); }
        function getHeroCameraOffset() { return GFX.LibraryModules.getHeroCameraOffset(THREE); }
        function computeCinematicHeroPose(opts) { return GFX.LibraryModules.computeCinematicHeroPose(opts, _camDeps()); }
        function frameCinematicHeroShot(opts) { return GFX.LibraryModules.frameCinematicHeroShot(opts, _camDeps()); }
        if (typeof window !== 'undefined') {
            window.frameCinematicHeroShot = frameCinematicHeroShot;
            window.playBootThirdsIntro = frameCinematicHeroShot;
            window.computeCinematicHeroPose = computeCinematicHeroPose;
        }

        function bootstrapCameraFollow() { return GFX.LibraryModules.bootstrapCameraFollow(_camDeps()); }
        function takeManualCameraControl(opts) { return GFX.LibraryModules.takeManualCameraControl(opts, _camDeps()); }
        function markCameraViewSettled(opts) { return GFX.LibraryModules.markCameraViewSettled(opts, _camDeps()); }
        function cycleCargoAngleShot(opts) { return GFX.LibraryModules.cycleCargoAngleShot(opts, _camDeps()); }
        function bakeCinematicHoldAngle(opts) { return GFX.LibraryModules.bakeCinematicHoldAngle(opts, _camDeps()); }
        function seedFlycamFromView() { return GFX.LibraryModules.seedFlycamFromView(_camDeps()); }
        function setCameraBehavior(behavior, opts) { return GFX.LibraryModules.setCameraBehavior(behavior, opts, _camDeps()); }
        function resolveCameraFocusKind(kind, index) { return GFX.LibraryModules.resolveCameraFocusKind(kind, index, _camDeps()); }
        function getActivityCameraFocusWorld() { return GFX.LibraryModules.getActivityCameraFocusWorld(_camDeps()); }
        function startCinematicFocusSubject(kind, index, opts) { return GFX.LibraryModules.startCinematicFocusSubject(kind, index, opts, _camDeps()); }
        function setCameraFocusOverride(kind, index, holdMs) { return GFX.LibraryModules.setCameraFocusOverride(kind, index, holdMs, _camDeps()); }
        function panVectorToPlaceWorldAtNdc(worldPoint, desiredNdc, out) { return GFX.LibraryModules.panVectorToPlaceWorldAtNdc(worldPoint, desiredNdc, out, _camDeps()); }
        function startCinematicUiFrame(opts) { return GFX.LibraryModules.startCinematicUiFrame(opts, _camDeps()); }
        function updateCameraCinema(dt) { return GFX.LibraryModules.updateCameraCinema(dt, _camDeps()); }
        function getCameraFollowTargetWorld() { return GFX.LibraryModules.getCameraFollowTargetWorld(_camDeps()); }
        function centerCameraOnFollowTarget() { return GFX.LibraryModules.centerCameraOnFollowTarget(_camDeps()); }
        function ensureUiPanBias(cf) { return GFX.LibraryModules.ensureUiPanBias(cf, THREE); }
        function refreshUiPanBias(worldTarget, force) { return GFX.LibraryModules.refreshUiPanBias(worldTarget, force, _camDeps()); }
        function updateCameraFollowSystem(dt) { return GFX.LibraryModules.updateCameraFollowSystem(dt, _camDeps()); }

        if (typeof window !== 'undefined') {
            window.bootstrapCameraFollow = bootstrapCameraFollow;
            window.takeManualCameraControl = takeManualCameraControl;
            window.markCameraViewSettled = markCameraViewSettled;
            window.setCameraBehavior = setCameraBehavior;
            window.bakeCinematicHoldAngle = bakeCinematicHoldAngle;
            window.cycleCargoAngleShot = cycleCargoAngleShot;
            window.setCameraFocusOverride = setCameraFocusOverride;
            window.startCinematicFocusSubject = startCinematicFocusSubject;
            window.startCinematicUiFrame = startCinematicUiFrame;
        }

        function animate() {
            requestAnimationFrame(animate);
            GFX.LibraryModules.runAnimateFrame({
                THREE, GFX: typeof GFX !== 'undefined' ? GFX : null,
                state, phy, replay, simClock, camRt,
                scene, camera, controls, renderer, sceneRenderer, envManager,
                simAudio: typeof simAudio !== 'undefined' ? simAudio : null,
                studioRenderer, studioControls, studioPreviewGroup, studioScene, studioCamera,
                cargoRootGroup, spreaderRootGroup, craneVehicleGroup, dunnageGroup,
                hookAssemblyGroup, padEyeMeshes, hwMeshes, sling3DPool,
                attachWorld: typeof attachWorld === 'function' ? attachWorld : null,
                stepReplay, stepPhysicsEngine, pushReplaySample, updateSceneAndTelemetry,
                updateWeatherFx: typeof updateWeatherFx === 'function' ? updateWeatherFx : null,
                updateCameraCinema, updateCameraFollowSystem,
                updateCableForceFlows: typeof updateCableForceFlows === 'function' ? updateCableForceFlows : null
            });
        }
