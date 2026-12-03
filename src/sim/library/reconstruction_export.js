// @purpose: Mặt tiền zero-alloc nối 13 module thư viện 3D, camera và vòng lặp khung hình chính (Strangler Fig Wave 2 + Perf Step 3)
/**
 * library/reconstruction_export — 2D→3D, OBJ export, render loop
 * Split from legacy god-file (strangler Phase 2 + Wave 2). Shared scope via assemble.
 */
        const _libDepsObj = {
            get THREE() { return THREE; },
            get state() { return state; },
            get phy() { return phy; },
            get replay() { return replay; },
            get activeCargoVisual() { return activeCargoVisual; },
            get camera() { return camera; },
            get sceneRenderer() { return sceneRenderer; },
            get renderer() { return renderer; },
            get GFX() { return typeof GFX !== 'undefined' ? GFX : null; },
            get RIG() { return typeof RIG !== 'undefined' ? RIG : null; },
            get AssemblyEngine() { return typeof AssemblyEngine !== 'undefined' ? AssemblyEngine : null; },
            get HullOptimizer() { return typeof HullOptimizer !== 'undefined' ? HullOptimizer : null; },
            get LOCAL_STORAGE_CUSTOM_3D_KEY() { return LOCAL_STORAGE_CUSTOM_3D_KEY; },
            get libraryCatalog() { return libraryCatalog; },
            get studioPreviewGroup() { return studioPreviewGroup; },
            get customCargoMeshes() { return customCargoMeshes; },
            get customBeamMeshes() { return customBeamMeshes; },
            get customCraneMeshes() { return customCraneMeshes; },
            get customHwMeshes() { return customHwMeshes; },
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
            get applyCADFeatureEdges() { return applyCADFeatureEdges; },
            get addScaleReferenceVisuals() { return addScaleReferenceVisuals; },
            get autoFrameStudioCamera() { return autoFrameStudioCamera; },
            get generateDemoSTLMechanicalPart() { return generateDemoSTLMechanicalPart; },
            get render3DLibraryGrid() { return render3DLibraryGrid; },
            get previewLibraryItemIn3D() { return previewLibraryItemIn3D; },
            get applyLibraryAssetToSimulation() { return applyLibraryAssetToSimulation; },
            get buildCargoMesh() { return buildCargoMesh; },
            get syncCoGSlidersFromState() { return syncCoGSlidersFromState; },
            get drawDefaultSampleSilhouetteAndExtrude() { return drawDefaultSampleSilhouetteAndExtrude; },
            get rebuild3DFromUploadedImage() { return rebuild3DFromUploadedImage; },
            get showPendingGroupInPreview() { return showPendingGroupInPreview; },
            get buildAssemblyPartMesh() { return buildAssemblyPartMesh; },
            get updateAssembly3DPreview() { return updateAssembly3DPreview; },
            get renderAssemblyPartsUI() { return renderAssemblyPartsUI; },
            get saveCustomAssetsToLocalStorage() { return saveCustomAssetsToLocalStorage; }
        };

        function drawDefaultSampleSilhouetteAndExtrude() { return GFX.LibraryModules.drawDefaultSampleSilhouetteAndExtrude(_libDepsObj); }
        function handle2DImageUploadFor3D(e) { return GFX.LibraryModules.handle2DImageUploadFor3D(e, _libDepsObj); }
        function rebuild3DFromUploadedImage(img) { return GFX.LibraryModules.rebuild3DFromUploadedImage(img, _libDepsObj); }
        async function runAIVision3DReconstruction() { return GFX.LibraryModules.runAIVision3DReconstruction(); }
        function showPendingGroupInPreview(group, statsText) { return GFX.LibraryModules.showPendingGroupInPreview(group, statsText, _libDepsObj); }
        function savePendingCustom3DToLibrary() { return GFX.LibraryModules.savePendingCustom3DToLibrary(_libDepsObj); }
        function downloadTextFile(filename, text) { return GFX.LibraryModules.downloadTextFile(filename, text); }
        function exportCurrentActive3DToOBJ() { return GFX.LibraryModules.exportCurrentActive3DToOBJ(_libDepsObj); }
        function buildAssemblyPartMesh(type, L, W, H, color) { return GFX.LibraryModules.buildAssemblyPartMesh(type, L, W, H, color, _libDepsObj); }
        function updateAssembly3DPreview() { return GFX.LibraryModules.updateAssembly3DPreview(_libDepsObj); }
        function renderAssemblyPartsUI() { return GFX.LibraryModules.renderAssemblyPartsUI(_libDepsObj); }
        function saveAssemblyToLibraryAndSim() { return GFX.LibraryModules.saveAssemblyToLibraryAndSim(_libDepsObj); }
        function saveCustomAssetsToLocalStorage() { return GFX.LibraryModules.saveCustomAssetsToLocalStorage(_libDepsObj); }
        function restoreCustomAssetsFromLocalStorage() { return GFX.LibraryModules.restoreCustomAssetsFromLocalStorage(_libDepsObj); }
        function switchStudioMode(mode) { return GFX.LibraryModules.switchStudioMode(mode, _libDepsObj); }
        function calibratedWeight(type, L, W, H) { return GFX.LibraryModules.calibratedWeight(type, L, W, H, _libDepsObj); }
        function setDimAndCoG(vals) { return GFX.LibraryModules.setDimAndCoG(vals, _libDepsObj); }
        function onWindowResize() { return GFX.LibraryModules.onWindowResize(_libDepsObj); }
        function pushReplaySample() { return GFX.LibraryModules.pushReplaySample(_libDepsObj); }
        function stepReplay(dt) { return GFX.LibraryModules.stepReplay(dt, _libDepsObj); }

        const camRt = GFX.LibraryModules.createCameraRuntimeState(THREE);
        let prevFollowWorldPos = null;

        function easeInOutCubic(t) { return GFX.LibraryModules.easeInOutCubic(t); }

        const _camDepsObj = {
            get THREE() { return THREE; },
            get state() { return state; },
            get phy() { return phy; },
            get camera() { return camera; },
            get controls() { return controls; },
            get camRt() { return camRt; },
            get cargoComNow() { return typeof cargoComNow === 'function' ? cargoComNow : null; },
            get groundSurfaceY() { return typeof groundSurfaceY === 'function' ? groundSurfaceY : null; },
            getDragTarget: () => (typeof dragTarget !== 'undefined' ? dragTarget : null),
            getCameraFollowMarker: () => (typeof cameraFollowMarker !== 'undefined' ? cameraFollowMarker : null),
            getPrevFollowWorldPos: () => prevFollowWorldPos,
            setPrevFollowWorldPos: (v) => { prevFollowWorldPos = v; camRt.prevFollowWorldPos = v; },
            getCamCinema: () => camRt.camCinema,
            setCamCinema: (v) => { camRt.camCinema = v; },
            get getCinematicFocusWorld() { return getCinematicFocusWorld; },
            get ensureCameraFollowState() { return ensureCameraFollowState; },
            get ensureUiPanBias() { return ensureUiPanBias; },
            get startCinematicUiFrame() { return typeof startCinematicUiFrame === 'function' ? startCinematicUiFrame : null; },
            get syncCameraFollowUI() { return typeof syncCameraFollowUI === 'function' ? syncCameraFollowUI : null; },
            get getActivityCameraFocusWorld() { return getActivityCameraFocusWorld; },
            get getCameraFollowTargetWorld() { return getCameraFollowTargetWorld; },
            get centerCameraOnFollowTarget() { return centerCameraOnFollowTarget; },
            get bakeCameraLockedOffset() { return bakeCameraLockedOffset; },
            get seedFlycamFromView() { return seedFlycamFromView; },
            get cycleCargoAngleShot() { return cycleCargoAngleShot; },
            get applyUiSafePanNow() { return applyUiSafePanNow; },
            get panVectorToPlaceWorldAtNdc() { return panVectorToPlaceWorldAtNdc; },
            get getUiSafeNdcCenter() { return getUiSafeNdcCenter; },
            get invalidateUiSafeNdcCache() { return invalidateUiSafeNdcCache; }
        };

        function invalidateUiSafeNdcCache() { return GFX.LibraryModules.invalidateUiSafeNdcCache(camRt); }
        function computeUiSafeNdcCenter() { return GFX.LibraryModules.computeUiSafeNdcCenter(camRt); }
        function getUiSafeNdcCenter(force) { return GFX.LibraryModules.getUiSafeNdcCenter(force, camRt); }
        function applyUiSafePanNow(focusWorld) { return GFX.LibraryModules.applyUiSafePanNow(focusWorld, _camDepsObj); }
        function reframeAutoToUiSafeCenter(opts) { return GFX.LibraryModules.reframeAutoToUiSafeCenter(opts, _camDepsObj); }
        function getCinematicFocusWorld(out) { return GFX.LibraryModules.getCinematicFocusWorld(out, _camDepsObj); }
        function ensureCameraFollowState() { return GFX.LibraryModules.ensureCameraFollowState(_camDepsObj); }
        function bakeCameraLockedOffset() { return GFX.LibraryModules.bakeCameraLockedOffset(_camDepsObj); }
        function getHeroCameraOffset() { return GFX.LibraryModules.getHeroCameraOffset(THREE); }
        function computeCinematicHeroPose(opts) { return GFX.LibraryModules.computeCinematicHeroPose(opts, _camDepsObj); }
        function frameCinematicHeroShot(opts) { return GFX.LibraryModules.frameCinematicHeroShot(opts, _camDepsObj); }
        function bootstrapCameraFollow() { return GFX.LibraryModules.bootstrapCameraFollow(_camDepsObj); }
        function takeManualCameraControl(opts) { return GFX.LibraryModules.takeManualCameraControl(opts, _camDepsObj); }
        function markCameraViewSettled(opts) { return GFX.LibraryModules.markCameraViewSettled(opts, _camDepsObj); }
        function cycleCargoAngleShot(opts) { return GFX.LibraryModules.cycleCargoAngleShot(opts, _camDepsObj); }
        function bakeCinematicHoldAngle(opts) { return GFX.LibraryModules.bakeCinematicHoldAngle(opts, _camDepsObj); }
        function seedFlycamFromView() { return GFX.LibraryModules.seedFlycamFromView(_camDepsObj); }
        function setCameraBehavior(behavior, opts) { return GFX.LibraryModules.setCameraBehavior(behavior, opts, _camDepsObj); }
        function resolveCameraFocusKind(kind, index) { return GFX.LibraryModules.resolveCameraFocusKind(kind, index, _camDepsObj); }
        function getActivityCameraFocusWorld() { return GFX.LibraryModules.getActivityCameraFocusWorld(_camDepsObj); }
        function startCinematicFocusSubject(kind, index, opts) { return GFX.LibraryModules.startCinematicFocusSubject(kind, index, opts, _camDepsObj); }
        function setCameraFocusOverride(kind, index, holdMs) { return GFX.LibraryModules.setCameraFocusOverride(kind, index, holdMs, _camDepsObj); }
        function panVectorToPlaceWorldAtNdc(worldPoint, desiredNdc, out) { return GFX.LibraryModules.panVectorToPlaceWorldAtNdc(worldPoint, desiredNdc, out, _camDepsObj); }
        function startCinematicUiFrame(opts) { return GFX.LibraryModules.startCinematicUiFrame(opts, _camDepsObj); }
        function updateCameraCinema(dt) { return GFX.LibraryModules.updateCameraCinema(dt, _camDepsObj); }
        function getCameraFollowTargetWorld() { return GFX.LibraryModules.getCameraFollowTargetWorld(_camDepsObj); }
        function centerCameraOnFollowTarget() { return GFX.LibraryModules.centerCameraOnFollowTarget(_camDepsObj); }
        function ensureUiPanBias(cf) { return GFX.LibraryModules.ensureUiPanBias(cf, THREE); }
        function refreshUiPanBias(worldTarget, force) { return GFX.LibraryModules.refreshUiPanBias(worldTarget, force, _camDepsObj); }
        function updateCameraFollowSystem(dt) { return GFX.LibraryModules.updateCameraFollowSystem(dt, _camDepsObj); }

        if (typeof window !== 'undefined') {
            Object.assign(window, {
                invalidateUiSafeNdcCache, getUiSafeNdcCenter, reframeAutoToUiSafeCenter, applyUiSafePanNow,
                frameCinematicHeroShot, playBootThirdsIntro: frameCinematicHeroShot, computeCinematicHeroPose,
                bootstrapCameraFollow, takeManualCameraControl, markCameraViewSettled, setCameraBehavior,
                bakeCinematicHoldAngle, cycleCargoAngleShot, setCameraFocusOverride,
                startCinematicFocusSubject, startCinematicUiFrame
            });
            if (typeof window.addEventListener === 'function') window.addEventListener('resize', invalidateUiSafeNdcCache, { passive: true });
        }

        const _animateDepsObj = {
            get THREE() { return THREE; },
            get GFX() { return typeof GFX !== 'undefined' ? GFX : null; },
            get state() { return state; },
            get phy() { return phy; },
            get replay() { return replay; },
            get simClock() { return simClock; },
            get camRt() { return camRt; },
            get scene() { return scene; },
            get camera() { return camera; },
            get controls() { return controls; },
            get renderer() { return renderer; },
            get sceneRenderer() { return sceneRenderer; },
            get envManager() { return envManager; },
            get simAudio() { return typeof simAudio !== 'undefined' ? simAudio : null; },
            get studioRenderer() { return studioRenderer; },
            get studioControls() { return studioControls; },
            get studioPreviewGroup() { return studioPreviewGroup; },
            get studioScene() { return studioScene; },
            get studioCamera() { return studioCamera; },
            get cargoRootGroup() { return cargoRootGroup; },
            get spreaderRootGroup() { return spreaderRootGroup; },
            get craneVehicleGroup() { return craneVehicleGroup; },
            get dunnageGroup() { return dunnageGroup; },
            get hookAssemblyGroup() { return hookAssemblyGroup; },
            get padEyeMeshes() { return padEyeMeshes; },
            get hwMeshes() { return hwMeshes; },
            get sling3DPool() { return sling3DPool; },
            get attachWorld() { return typeof attachWorld === 'function' ? attachWorld : null; },
            get stepReplay() { return stepReplay; },
            get stepPhysicsEngine() { return stepPhysicsEngine; },
            get pushReplaySample() { return pushReplaySample; },
            get updateSceneAndTelemetry() { return updateSceneAndTelemetry; },
            get updateWeatherFx() { return typeof updateWeatherFx === 'function' ? updateWeatherFx : null; },
            get updateCameraCinema() { return updateCameraCinema; },
            get updateCameraFollowSystem() { return updateCameraFollowSystem; },
            get updateCableForceFlows() { return typeof updateCableForceFlows === 'function' ? updateCableForceFlows : null; }
        };

        function animate() {
            requestAnimationFrame(animate);
            GFX.LibraryModules.runAnimateFrame(_animateDepsObj);
        }
