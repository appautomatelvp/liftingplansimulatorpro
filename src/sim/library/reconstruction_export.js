/**
 * library/reconstruction_export — 2D→3D, OBJ export, render loop
 * Split from legacy god-file (strangler Phase 2). Shared scope via assemble.
 */
        // --- 2D IMAGE TO 3D CONTOUR & RELIEF RECONSTRUCTION ENGINE ---
        function drawDefaultSampleSilhouetteAndExtrude() {
            return GFX.LibraryModules.drawDefaultSampleSilhouetteAndExtrude({
                setLastUploadedImage: (v) => { lastUploadedImage = v; },
                rebuild3DFromUploadedImage
            });
        }

        function handle2DImageUploadFor3D(e) {
            return GFX.LibraryModules.handle2DImageUploadFor3D(e, {
                setLastUploadedImage: (v) => { lastUploadedImage = v; },
                rebuild3DFromUploadedImage
            });
        }

        function rebuild3DFromUploadedImage(img) {
            return GFX.LibraryModules.rebuild3DFromUploadedImage(img, {
                THREE, applyCADFeatureEdges,
                setPendingCustomGroup: (v) => { pendingCustomGroup = v; },
                showPendingGroupInPreview
            });
        }

        async function runAIVision3DReconstruction() {
            return GFX.LibraryModules.runAIVision3DReconstruction();
        }

        function showPendingGroupInPreview(group, statsText) {
            return GFX.LibraryModules.showPendingGroupInPreview(group, statsText, {
                studioPreviewGroup, addScaleReferenceVisuals, autoFrameStudioCamera
            });
        }

        function savePendingCustom3DToLibrary() {
            return GFX.LibraryModules.savePendingCustom3DToLibrary({
                THREE, state, libraryCatalog, customCargoMeshes, customBeamMeshes, customCraneMeshes, customHwMeshes,
                getPendingCustomGroup: () => pendingCustomGroup,
                getCurrentUploaded3DResult: () => currentUploaded3DResult,
                generateDemoSTLMechanicalPart,
                setActiveLibraryCategory: (v) => { activeLibraryCategory = v; },
                setSelectedLibraryItem: (v) => { selectedLibraryItem = v; },
                saveCustomAssetsToLocalStorage, render3DLibraryGrid, previewLibraryItemIn3D, applyLibraryAssetToSimulation
            });
        }

        function downloadTextFile(filename, text) {
            return GFX.LibraryModules.downloadTextFile(filename, text);
        }

        function exportCurrentActive3DToOBJ() {
            return GFX.LibraryModules.exportCurrentActive3DToOBJ({
                AssemblyEngine: typeof AssemblyEngine !== 'undefined' ? AssemblyEngine : null,
                getAssemblyEngine: () => assemblyEngine,
                setAssemblyEngine: (v) => { assemblyEngine = v; },
                getCurrentStudioMode: () => currentStudioMode,
                getPendingCustomGroup: () => pendingCustomGroup,
                getSelectedLibraryItem: () => selectedLibraryItem,
                studioPreviewGroup, buildAssemblyPartMesh
            });
        }

        function buildAssemblyPartMesh(type, L, W, H, color) {
            return GFX.LibraryModules.buildAssemblyPartMesh(type, L, W, H, color, {
                THREE, customCargoMeshes, buildCargoMesh
            });
        }

        function updateAssembly3DPreview() {
            return GFX.LibraryModules.updateAssembly3DPreview({
                getAssemblyEngine: () => assemblyEngine,
                HullOptimizer: typeof HullOptimizer !== 'undefined' ? HullOptimizer : null,
                studioPreviewGroup, buildAssemblyPartMesh,
                setPendingCustomGroup: (v) => { pendingCustomGroup = v; },
                addScaleReferenceVisuals, autoFrameStudioCamera
            });
        }

        function renderAssemblyPartsUI() {
            return GFX.LibraryModules.renderAssemblyPartsUI({
                getAssemblyEngine: () => assemblyEngine,
                updateAssembly3DPreview
            });
        }

        function saveAssemblyToLibraryAndSim() {
            return GFX.LibraryModules.saveAssemblyToLibraryAndSim({
                THREE, getAssemblyEngine: () => assemblyEngine,
                buildAssemblyPartMesh, customCargoMeshes, libraryCatalog,
                setActiveLibraryCategory: (v) => { activeLibraryCategory = v; },
                setSelectedLibraryItem: (v) => { selectedLibraryItem = v; },
                saveCustomAssetsToLocalStorage, render3DLibraryGrid, applyLibraryAssetToSimulation
            });
        }

        function saveCustomAssetsToLocalStorage() {
            return GFX.LibraryModules.saveCustomAssetsToLocalStorage({ libraryCatalog, LOCAL_STORAGE_CUSTOM_3D_KEY });
        }

        function restoreCustomAssetsFromLocalStorage() {
            return GFX.LibraryModules.restoreCustomAssetsFromLocalStorage({
                LOCAL_STORAGE_CUSTOM_3D_KEY,
                AssemblyEngine: typeof AssemblyEngine !== 'undefined' ? AssemblyEngine : null,
                buildAssemblyPartMesh, customCargoMeshes, libraryCatalog
            });
        }

        function switchStudioMode(mode) {
            return GFX.LibraryModules.switchStudioMode(mode, {
                setCurrentStudioMode: (v) => { currentStudioMode = v; },
                getCurrentUploaded3DResult: () => currentUploaded3DResult,
                getSelectedLibraryItem: () => selectedLibraryItem,
                getActiveLibraryCategory: () => activeLibraryCategory,
                getLastUploadedImage: () => lastUploadedImage,
                showPendingGroupInPreview, previewLibraryItemIn3D,
                drawDefaultSampleSilhouetteAndExtrude, renderAssemblyPartsUI, updateAssembly3DPreview
            });
        }

        function calibratedWeight(type, L, W, H) {
            return GFX.LibraryModules.calibratedWeight(type, L, W, H, { THREE });
        }

        function setDimAndCoG(vals) {
            return GFX.LibraryModules.setDimAndCoG(vals, { state, syncCoGSlidersFromState });
        }

        function onWindowResize() {
            return GFX.LibraryModules.onWindowResize({
                GFX: typeof GFX !== 'undefined' ? GFX : null,
                camera, sceneRenderer, renderer
            });
        }

        function pushReplaySample() {
            return GFX.LibraryModules.pushReplaySample({
                RIG: typeof RIG !== 'undefined' ? RIG : null,
                replay, state, phy, activeCargoVisual
            });
        }

        function stepReplay(dt) {
            return GFX.LibraryModules.stepReplay(dt, {
                THREE, RIG: typeof RIG !== 'undefined' ? RIG : null,
                replay, state, phy, activeCargoVisual
            });
        }

        const camRt = GFX.LibraryModules.createCameraRuntimeState(THREE);
        let prevFollowWorldPos = null;
        let camCinema = null;

        // —— Camera hot-path scratch (zero per-frame alloc) ——
        const _camV1 = camRt.v1;
        const _camV2 = camRt.v2;
        const _camV3 = camRt.v3;
        const _camV4 = camRt.v4;
        const _camRight = camRt.right;
        const _camUp = camRt.up;
        const _camNdc = camRt.ndc;
        const _camFocus = camRt.focus;
        const _camOffset = camRt.offset;
        const _camDesPos = camRt.desPos;
        const _camPan = camRt.pan;
        const _uiNdc = camRt.uiNdc;
        let _uiNdcStamp = -1e9;
        let _uiNdcDirty = true;
        let _uiNdcLayoutKey = '';
        let _camFollowFrame = 0;
        const UI_NDC_TTL_MS = 220;

        function easeInOutCubic(t) {
            return GFX.LibraryModules.easeInOutCubic(t);
        }

        function _camDeps() {
            return {
                THREE, state, phy, camera, controls, camRt,
                cargoComNow: typeof cargoComNow === 'function' ? cargoComNow : null,
                groundSurfaceY: typeof groundSurfaceY === 'function' ? groundSurfaceY : null,
                getDragTarget: () => (typeof dragTarget !== 'undefined' ? dragTarget : null),
                getCameraFollowMarker: () => (typeof cameraFollowMarker !== 'undefined' ? cameraFollowMarker : null),
                getPrevFollowWorldPos: () => prevFollowWorldPos,
                setPrevFollowWorldPos: (v) => { prevFollowWorldPos = v; camRt.prevFollowWorldPos = v; },
                getCamCinema: () => camCinema,
                setCamCinema: (v) => { camCinema = v; camRt.camCinema = v; },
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
            if (typeof window.addEventListener === 'function') {
                window.addEventListener('resize', invalidateUiSafeNdcCache, { passive: true });
            }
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

        /** Call once after scene/controls exist — prevents boot orbit snap. */
        function bootstrapCameraFollow() {
            const cf = ensureCameraFollowState();
            if (!camera || !controls) return cf;
            bakeCameraLockedOffset();
            seedFlycamFromView();
            ensureUiPanBias(cf).set(0, 0, 0);
            cf.orbiting = false;
            cf.paused = false;
            cf.userManual = false;
            cf.behavior = 'cinema';
            cf.enabled = true;
            cf.smart = true;
            cf.stableView = true;
            cf.suppressUiReframe = true;
            cf.bootThirdsPending = true;
            invalidateUiSafeNdcCache();
            if (typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
            return cf;
        }
        if (typeof window !== 'undefined') window.bootstrapCameraFollow = bootstrapCameraFollow;

        /**
         * User dragged the 3D view — kill ALL auto camera modes and obey the mouse.
         * Resume only via bottom cam buttons (Auto / Góc / Fly / Giữ).
         */
        function takeManualCameraControl(opts) {
            const cf = ensureCameraFollowState();
            cf.userManual = true;
            cf.orbiting = !(opts && opts.orbiting === false);
            cf.paused = false;
            cf.focusOverride = null;
            cf.suppressUiReframe = true;
            cf.stableView = true;
            cf.behavior = 'lock';
            cf.enabled = false;
            cf.smart = false;
            if (typeof camCinema !== 'undefined') camCinema = null;
            ensureUiPanBias(cf).set(0, 0, 0);
            if (camera && controls) {
                if (!cf.lockedOffset) cf.lockedOffset = new THREE.Vector3();
                cf.lockedOffset.copy(camera.position).sub(controls.target);
            }
            if (typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
            return cf;
        }
        if (typeof window !== 'undefined') window.takeManualCameraControl = takeManualCameraControl;

        /**
         * Menu / UI settle: pause continuous Fly orbit → stable Auto track at current angle.
         * Does NOT steal control like mouse-drag (buttons still resume Fly/Góc).
         */
        function markCameraViewSettled(opts) {
            const cf = ensureCameraFollowState();
            // User already owns the view with the mouse — do not revive Auto
            if (cf.userManual || cf.behavior === 'lock') {
                cf.orbiting = !!(opts && opts.orbiting);
                if (camera && controls) {
                    cf.lockedOffset = camera.position.clone().sub(controls.target);
                }
                if (typeof camCinema !== 'undefined' && camCinema && !(opts && opts.keepTween)) {
                    camCinema = null;
                }
                return cf;
            }
            cf.suppressUiReframe = true;
            cf.stableView = true;
            cf.orbiting = !!(opts && opts.orbiting);
            cf.paused = false;
            if (camera && controls) {
                cf.lockedOffset = camera.position.clone().sub(controls.target);
                if (cf.behavior === 'flycam') seedFlycamFromView();
            }
            if (cf.behavior === 'flycam') {
                cf.behavior = 'cinema';
                cf.enabled = true;
                cf.smart = true;
            }
            if (typeof camCinema !== 'undefined' && camCinema && !(opts && opts.keepTween)) {
                camCinema = null;
            }
            if (typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
            return cf;
        }
        if (typeof window !== 'undefined') window.markCameraViewSettled = markCameraViewSettled;

        /**
         * 12 cinematic angles around the cargo (4 faces × 3 elevations), clockwise from above.
         * Each call advances to the next shot.
         */
        function cycleCargoAngleShot(opts) {
            const cf = ensureCameraFollowState();
            const steps = 12;
            const advance = !(opts && opts.advance === false);
            if (advance) {
                cf.angleIndex = ((cf.angleIndex == null ? -1 : cf.angleIndex) + 1 + steps) % steps;
            } else {
                cf.angleIndex = ((cf.angleIndex % steps) + steps) % steps;
            }

            const focus = getActivityCameraFocusWorld();
            let cog = null;
            if (typeof cargoComNow === 'function') cog = cargoComNow();
            else if (phy && phy.cargoPos) cog = phy.cargoPos.clone();
            const hook = (phy && phy.hookPos) ? phy.hookPos.clone() : null;
            const span = (cog && hook) ? cog.distanceTo(hook) : Math.max(6, (state.H || 2.6) + 4);
            const footprint = Math.max(state.L || 6, state.W || 2.4);
            const dist = THREE.MathUtils.clamp(Math.max(span * 1.35, footprint * 1.55) + 6.5, 11, 44);

            // Clockwise from above: decreasing yaw in atan2(x,z) convention
            const yaw = -cf.angleIndex * (Math.PI * 2 / steps);
            // 3 elevation bands cycling every face (4 yaw steps per band)
            const elevBand = Math.floor(cf.angleIndex / 4) % 3;
            const pitch = elevBand === 0 ? 0.34 : (elevBand === 1 ? 0.46 : 0.28);

            const offset = new THREE.Vector3(
                Math.sin(yaw) * Math.cos(pitch),
                Math.sin(pitch),
                Math.cos(yaw) * Math.cos(pitch)
            ).multiplyScalar(dist);
            cf.lockedOffset = offset.clone();

            if (opts && opts.apply === false) return offset;
            if (!camera || !controls) return offset;

            const curOff = camera.position.clone().sub(controls.target);
            if (curOff.lengthSq() < 1e-6) curOff.copy(offset);
            cf.angleBlend = {
                fromOffset: curOff,
                toOffset: offset.clone(),
                t: 0,
                dur: Math.max(0.25, (opts && opts.duration != null) ? opts.duration : 0.55)
            };
            cf.paused = false;
            return offset;
        }

        /** @deprecated alias — kept for older callers */
        function bakeCinematicHoldAngle(opts) {
            return cycleCargoAngleShot({ ...opts, advance: false });
        }

        /** Seed flycam yaw/pitch/dist from the current camera so orbit never snaps. */
        function seedFlycamFromView() {
            const cf = ensureCameraFollowState();
            if (!camera || !controls) return;
            _camOffset.copy(camera.position).sub(controls.target);
            const len = _camOffset.length();
            if (len < 1e-6) {
                cf.flycamPhase = 0;
                cf.flycamPitch = 0.34;
                cf.flycamDist = 22;
                cf.flycamSeeded = true;
                return;
            }
            // Match cycleCargoAngleShot convention: yaw decreases clockwise
            cf.flycamPhase = Math.atan2(_camOffset.x, _camOffset.z);
            cf.flycamPitch = Math.asin(THREE.MathUtils.clamp(_camOffset.y / len, -0.95, 0.95));
            cf.flycamDist = len;
            cf.flycamSeeded = true;
        }

        function setCameraBehavior(behavior, opts) {
            const cf = ensureCameraFollowState();
            let next = behavior;
            if (next === 'holdAngle') next = 'angleCycle';
            if (next !== 'lock' && next !== 'angleCycle' && next !== 'flycam') next = 'cinema';

            // Bottom-bar buttons always clear manual override and resume chosen mode
            cf.userManual = false;
            cf.orbiting = false;
            cf.paused = false;
            cf.focusOverride = null;
            if (typeof camCinema !== 'undefined' && camCinema) camCinema = null;
            invalidateUiSafeNdcCache();
            ensureUiPanBias(cf).set(0, 0, 0);

            if (next === 'lock') {
                cf.behavior = 'lock';
                cf.enabled = false;
                cf.smart = false;
                cf.suppressUiReframe = true;
                cf.stableView = true;
                if (camera && controls) {
                    cf.lockedOffset = camera.position.clone().sub(controls.target);
                }
            } else if (next === 'angleCycle') {
                const alreadyCycling = cf.behavior === 'angleCycle';
                cf.behavior = 'angleCycle';
                cf.enabled = true;
                cf.smart = true;
                cf.mode = cf.mode || 'auto';
                cf.suppressUiReframe = false;
                cf.stableView = false;
                if (!alreadyCycling) cf.angleIndex = -1;
                cycleCargoAngleShot({ duration: (opts && opts.duration) || 0.7, advance: true });
            } else if (next === 'flycam') {
                cf.behavior = 'flycam';
                cf.enabled = true;
                cf.smart = true;
                cf.mode = cf.mode || 'auto';
                cf.lockedOffset = null;
                cf.suppressUiReframe = false;
                cf.stableView = false;
                if (opts && opts.yawRate != null) cf.flycamYawRate = opts.yawRate;
                if (cf.flycamYawRate == null) cf.flycamYawRate = 0.12;
                seedFlycamFromView();
                // Gentle settle only — do not yank distance/angle on Fly start
                if (typeof startCinematicUiFrame === 'function') {
                    startCinematicUiFrame({ duration: (opts && opts.duration) || 0.45, force: true });
                }
            } else {
                // Follow: track cargo translation seamlessly, preserving current zoom & angle (never force zoom-in)
                cf.behavior = 'cinema';
                cf.enabled = true;
                cf.smart = false;
                cf.suppressUiReframe = true;
                cf.stableView = true;
                centerCameraOnFollowTarget();
                if (camera && controls) {
                    cf.lockedOffset = camera.position.clone().sub(controls.target);
                }
            }
            if (typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
            return cf.behavior;
        }

        if (typeof window !== 'undefined') {
            window.setCameraBehavior = setCameraBehavior;
            window.bakeCinematicHoldAngle = bakeCinematicHoldAngle;
            window.cycleCargoAngleShot = cycleCargoAngleShot;
        }

        function resolveCameraFocusKind(kind, index) {
            const i = index || 0;
            if (kind === 'hook' && phy && phy.hookPos) return phy.hookPos.clone();
            if (kind === 'cog') {
                if (typeof cargoComNow === 'function') return cargoComNow();
                if (phy && phy.cargoPos) return phy.cargoPos.clone();
            }
            if (kind === 'cargo' && phy && phy.cargoPos) return phy.cargoPos.clone();
            if (kind === 'lp' && state.lugs && state.lugs[i] && phy && phy.cargoPos && phy.cargoQuat) {
                return state.lugs[i].clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
            }
            if (kind === 'yaw' || kind === 'cargoYaw') {
                const base = (phy && phy.cargoPos) ? phy.cargoPos.clone() : new THREE.Vector3();
                base.y = (typeof groundSurfaceY === 'function') ? groundSurfaceY(base.x, base.z) + 0.15 : 0.15;
                return base;
            }
            return getCinematicFocusWorld();
        }

        function getActivityCameraFocusWorld() {
            const cf = ensureCameraFollowState();
            const now = (typeof performance !== 'undefined') ? performance.now() : Date.now();
            if (cf.focusOverride && cf.focusOverride.until > now) {
                const ov = resolveCameraFocusKind(cf.focusOverride.kind, cf.focusOverride.index);
                return ov ? _camFocus.copy(ov) : getCinematicFocusWorld(_camFocus);
            }
            if (cf.focusOverride) cf.focusOverride = null;

            // Live gizmo edits take priority
            if (typeof dragTarget !== 'undefined' && dragTarget) {
                let ov = null;
                if (dragTarget.type === 'hook') ov = resolveCameraFocusKind('hook');
                else if (dragTarget.type === 'cog') ov = resolveCameraFocusKind('cog');
                else if (dragTarget.type === 'lp') ov = resolveCameraFocusKind('lp', dragTarget.index);
                else if (dragTarget.type === 'cargoYaw') ov = resolveCameraFocusKind('cargoYaw');
                if (ov) return _camFocus.copy(ov);
            }

            const hoistActive = Math.abs(phy.hoistSpeed || 0) > 0.025 || !!phy.autoHoistActive;
            const airborne = (phy.groundClearance || 0) > 0.06;
            if (hoistActive || airborne || cf.mode === 'auto') {
                return getCinematicFocusWorld(_camFocus);
            }
            const tgt = getCameraFollowTargetWorld();
            return tgt ? _camFocus.copy(tgt) : getCinematicFocusWorld(_camFocus);
        }

        /** Soft cinematic look-at a subject (LP / CoG / hook) while editing. */
        function startCinematicFocusSubject(kind, index, opts) {
            if (!camera || !controls) return;
            const cf = ensureCameraFollowState();
            if (cf.orbiting || cf.userManual || cf.behavior === 'lock') return;
            const focus = resolveCameraFocusKind(kind, index);
            const duration = (opts && opts.duration != null) ? opts.duration : 0.7;
            const tight = (kind === 'lp' || kind === 'cog') ? 0.52 : (kind === 'hook' ? 0.68 : 0.88);
            const fromPos = camera.position.clone();
            const fromTarget = controls.target.clone();
            const offset = fromPos.clone().sub(fromTarget);
            if (offset.lengthSq() < 1e-6) offset.set(10, 7, 12);
            const midTarget = focus.clone();
            let midPos = midTarget.clone().add(offset.clone().setLength(Math.max(4.5, offset.length() * tight)));

            const savePos = camera.position.clone();
            const saveTarget = controls.target.clone();
            camera.position.copy(midPos);
            controls.target.copy(midTarget);
            camera.lookAt(midTarget);
            camera.updateMatrixWorld(true);
            const pan = panVectorToPlaceWorldAtNdc(focus, getUiSafeNdcCenter());
            const toTarget = midTarget.clone().add(pan);
            const toPos = midPos.clone().add(pan);
            camera.position.copy(savePos);
            controls.target.copy(saveTarget);
            camera.updateMatrixWorld(true);

            camCinema = { t: 0, dur: Math.max(0.28, duration), fromPos, fromTarget, toPos, toTarget };
            cf.paused = true;
            prevFollowWorldPos = null;
        }

        function setCameraFocusOverride(kind, index, holdMs) {
            const cf = ensureCameraFollowState();
            // Don't steal the lens while the user is manually framing
            if (cf.userManual || cf.behavior === 'lock') return;
            cf.enabled = true;
            cf.paused = false;
            cf.orbiting = false;
            cf.focusOverride = {
                kind: kind || 'lift',
                index: index || 0,
                until: ((typeof performance !== 'undefined') ? performance.now() : Date.now()) + (holdMs != null ? holdMs : 2800)
            };
            startCinematicFocusSubject(kind, index, { duration: 0.65 });
            if (typeof syncCameraFollowUI === 'function') syncCameraFollowUI();
        }

        if (typeof window !== 'undefined') {
            window.setCameraFocusOverride = setCameraFocusOverride;
            window.startCinematicFocusSubject = startCinematicFocusSubject;
        }

        function panVectorToPlaceWorldAtNdc(worldPoint, desiredNdc, out) {
            return GFX.LibraryModules.panVectorToPlaceWorldAtNdc(worldPoint, desiredNdc, out, _camDeps());
        }

        /**
         * Cinematic reframe: keep the current orbit “feel”, but slide so the lift
         * sits on the rule-of-thirds mark of the free viewport (left third when
         * the right drawer is open — same composition as the boot reference).
         */
        function startCinematicUiFrame(opts) {
            if (!camera || !controls) return;
            if (state.cameraFollow && (state.cameraFollow.orbiting || state.cameraFollow.userManual)) return;
            // Manual / Giữ: never yank the angle (force only for explicit Auto/Fly/Góc buttons)
            if (state.cameraFollow && state.cameraFollow.behavior === 'lock' && !(opts && opts.force)) return;
            // After user has a settled view, ignore drawer/tab auto-reframes (prevents dizzy spin)
            if (state.cameraFollow && state.cameraFollow.suppressUiReframe && !(opts && opts.force)) return;
            const duration = (opts && opts.duration != null) ? opts.duration : 0.95;
            invalidateUiSafeNdcCache();
            const focus = getCinematicFocusWorld(_camFocus);
            const fromPos = camera.position.clone();
            const fromTarget = controls.target.clone();
            _camOffset.copy(fromPos).sub(fromTarget);
            if (_camOffset.lengthSq() < 1e-6) _camOffset.set(8, 6, 10);
            const midTarget = focus.clone();
            const midPos = midTarget.clone().add(_camOffset);

            const savePos = _camV3.copy(camera.position);
            const saveTarget = _camV4.copy(controls.target);
            camera.position.copy(midPos);
            controls.target.copy(midTarget);
            camera.lookAt(midTarget);
            camera.updateMatrixWorld(true);

            const desired = getUiSafeNdcCenter(true);
            const pan = panVectorToPlaceWorldAtNdc(focus, desired, _camPan);
            let toTarget = midTarget.clone().add(pan);
            let toPos = midPos.clone().add(pan);

            const drawerOpen = document.body.classList.contains('drawer-open');
            const gearOpen = document.body.classList.contains('gear-editor-open');
            const dolly = (drawerOpen || gearOpen) ? 1.05 : 0.96;
            _camV1.copy(toPos).sub(toTarget);
            toPos = toTarget.clone().addScaledVector(_camV1, dolly);

            camera.position.copy(savePos);
            controls.target.copy(saveTarget);
            camera.updateMatrixWorld(true);

            camCinema = {
                t: 0,
                dur: Math.max(0.35, duration),
                fromPos,
                fromTarget,
                toPos,
                toTarget
            };
            if (state.cameraFollow) {
                state.cameraFollow.paused = true;
            }
            if (typeof prevFollowWorldPos !== 'undefined') prevFollowWorldPos = null;
        }

        function updateCameraCinema(dt) {
            if (!camCinema || !camera || !controls) return;
            // User grabbed the view — abort the tween cleanly
            if (state.cameraFollow && (state.cameraFollow.orbiting || state.cameraFollow.userManual)) {
                camCinema = null;
                if (state.cameraFollow) state.cameraFollow.paused = false;
                return;
            }
            camCinema.t += Math.max(0, dt || 0);
            const u = Math.min(1, camCinema.t / camCinema.dur);
            // Smootherstep for filmic ease-in/out (less mechanical than cubic)
            const e = u * u * u * (u * (u * 6 - 15) + 10);
            camera.position.lerpVectors(camCinema.fromPos, camCinema.toPos, e);
            controls.target.lerpVectors(camCinema.fromTarget, camCinema.toTarget, e);
            if (u >= 1) {
                camCinema = null;
                if (state.cameraFollow) {
                    state.cameraFollow.paused = false;
                    // Bake final pose so stableView tracking does not yank back
                    state.cameraFollow.lockedOffset = camera.position.clone().sub(controls.target);
                }
                prevFollowWorldPos = null;
                // Soft final NDC polish only if still clearly off the thirds mark
                if (!(state.cameraFollow && (state.cameraFollow.userManual || state.cameraFollow.behavior === 'lock'))) {
                    const focus = getCinematicFocusWorld(_camFocus);
                    camera.updateMatrixWorld(true);
                    _camNdc.copy(focus).project(camera);
                    const desired = getUiSafeNdcCenter(true);
                    const dx = desired.x - _camNdc.x;
                    const dy = desired.y - _camNdc.y;
                    if ((dx * dx + dy * dy) > 0.0025) {
                        applyUiSafePanNow(focus);
                    } else if (state.cameraFollow) {
                        ensureUiPanBias(state.cameraFollow).copy(controls.target).sub(focus);
                    }
                }
            }
        }

        if (typeof window !== 'undefined') {
            window.startCinematicUiFrame = startCinematicUiFrame;
        }

        function getCameraFollowTargetWorld() {
            const cf = ensureCameraFollowState();
            const mode = cf.mode || 'cog';
            if (mode === 'auto') return getActivityCameraFocusWorld();
            if (mode === 'hook') {
                return (phy && phy.hookPos) ? phy.hookPos.clone() : new THREE.Vector3(0, 5, 0);
            }
            if (mode === 'center') {
                return (phy && phy.cargoPos) ? phy.cargoPos.clone() : new THREE.Vector3(0, 1.3, 0);
            }
            if (mode === 'top') {
                const topLocal = new THREE.Vector3(0, (state.H || 2.59) * 0.5, 0);
                return (phy && phy.cargoPos && phy.cargoQuat)
                    ? topLocal.applyQuaternion(phy.cargoQuat).add(phy.cargoPos)
                    : new THREE.Vector3(0, 2.5, 0);
            }
            if (typeof mode === 'string' && mode.startsWith('lp')) {
                const idx = parseInt(mode.replace('lp', ''), 10) - 1;
                if (state.lugs && state.lugs[idx] && phy && phy.cargoPos && phy.cargoQuat) {
                    return state.lugs[idx].clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
                }
            }
            if (mode === 'custom') {
                const off = cf.customOffset || new THREE.Vector3();
                return (phy && phy.cargoPos && phy.cargoQuat)
                    ? off.clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos)
                    : new THREE.Vector3(0, 1.3, 0);
            }
            // Default: 'cog' (Trọng tâm CoG)
            if (typeof cargoComNow === 'function') {
                return cargoComNow();
            }
            if (phy && phy.cargoPos && phy.cargoQuat) {
                const cogLocal = new THREE.Vector3(state.cogX || 0, state.cogY || 0, state.cogZ || 0);
                return cogLocal.applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
            }
            return new THREE.Vector3(0, 1.3, 0);
        }

        function centerCameraOnFollowTarget() {
            const worldTarget = (ensureCameraFollowState().mode === 'auto' || ensureCameraFollowState().smart)
                ? getActivityCameraFocusWorld()
                : getCameraFollowTargetWorld();
            if (!worldTarget || !controls || !camera) return;
            const shift = worldTarget.clone().sub(controls.target);
            controls.target.copy(worldTarget);
            camera.position.add(shift);
            prevFollowWorldPos = worldTarget.clone();
        }

        /**
         * Persistent UI-stage bias: cargo stays in free viewport without fighting
         * subject-track every frame (that fight caused hitching).
         * Updated only on reframe / occasionally while menus are open.
         */
        function ensureUiPanBias(cf) {
            if (!cf.uiPanBias) cf.uiPanBias = new THREE.Vector3();
            return cf.uiPanBias;
        }

        function refreshUiPanBias(worldTarget, force) {
            // Continuous chase while drawer slides caused boot chaos — only explicit reframes
            if (!force) return;
            const cf = ensureCameraFollowState();
            const bias = ensureUiPanBias(cf);
            if (!camera || !controls || !worldTarget) return;
            camera.updateMatrixWorld(true);
            _camV2.copy(worldTarget).add(bias);
            const pan = panVectorToPlaceWorldAtNdc(_camV2, getUiSafeNdcCenter(true), _camPan);
            if (pan.lengthSq() < 1e-10) return;
            bias.add(pan);
            const maxBias = 14;
            if (bias.lengthSq() > maxBias * maxBias) bias.setLength(maxBias);
        }

        function updateCameraFollowSystem(dt) {
            const cf = ensureCameraFollowState();
            if (!controls || !camera) return;

            // Manual drag / Giữ: user owns the lens — zero auto motion
            if (cf.userManual || cf.behavior === 'lock' || !cf.enabled) {
                prevFollowWorldPos = null;
                if (cameraFollowMarker) cameraFollowMarker.visible = false;
                return;
            }

            // Don't fight an active cinematic tween
            if (camCinema) {
                if (cameraFollowMarker) cameraFollowMarker.visible = false;
                return;
            }

            const smart = cf.smart || cf.mode === 'auto'
                || cf.behavior === 'cinema'
                || cf.behavior === 'angleCycle'
                || cf.behavior === 'flycam'
                || cf.behavior === 'holdAngle';
            const worldTarget = smart
                ? (getActivityCameraFocusWorld() || getCinematicFocusWorld(_camFocus))
                : (getCameraFollowTargetWorld() || getCinematicFocusWorld(_camFocus));
            if (!worldTarget) return;

            _camFollowFrame++;
            if (cameraFollowMarker) {
                cameraFollowMarker.visible = true;
                cameraFollowMarker.position.copy(worldTarget);
                if ((_camFollowFrame & 3) === 0) {
                    cameraFollowMarker.scale.setScalar(1.0 + Math.sin(performance.now() * 0.007) * 0.12);
                }
            }

            if (cf.orbiting || cf.paused) {
                if (!prevFollowWorldPos) prevFollowWorldPos = new THREE.Vector3();
                prevFollowWorldPos.copy(worldTarget);
                return;
            }

            const dtClamped = Math.min(0.05, Math.max(0, dt || 0.016));
            const hoistActive = Math.abs(phy.hoistSpeed || 0) > 0.025 || !!phy.autoHoistActive;
            const editing = !!(typeof dragTarget !== 'undefined' && dragTarget);
            const bias = ensureUiPanBias(cf);
            // Framed look-at = subject + stable UI bias (bias only changes on explicit reframe)
            _camV2.copy(worldTarget).add(bias);

            // --- Góc: smoothly rotate around LIVE moving subject without freezing/jerking during hoist ---
            if (cf.behavior === 'angleCycle' || cf.behavior === 'holdAngle') {
                if (!cf.lockedOffset || cf.lockedOffset.lengthSq() < 1e-6) {
                    cycleCargoAngleShot({ apply: false, advance: false });
                }
                if (cf.angleBlend) {
                    cf.angleBlend.t += dtClamped;
                    const u = Math.min(1, cf.angleBlend.t / cf.angleBlend.dur);
                    const e = u * u * u * (u * (u * 6 - 15) + 10);
                    const lenA = Math.max(1e-4, cf.angleBlend.fromOffset.length());
                    const lenB = Math.max(1e-4, cf.angleBlend.toOffset.length());
                    _camOffset.copy(cf.angleBlend.fromOffset).normalize().lerp(
                        _camV1.copy(cf.angleBlend.toOffset).normalize(), e
                    ).normalize().multiplyScalar(THREE.MathUtils.lerp(lenA, lenB, e));
                    cf.lockedOffset.copy(_camOffset);
                    if (u >= 1) cf.angleBlend = null;
                }
                if (!prevFollowWorldPos) prevFollowWorldPos = worldTarget.clone();
                // Track live moving worldTarget delta + smooth settle onto target
                const kT = 1 - Math.exp(-8.5 * dtClamped);
                controls.target.lerp(_camV2, kT);
                camera.position.copy(controls.target).add(cf.lockedOffset);
                prevFollowWorldPos.copy(worldTarget);
                return;
            }

            // --- Flycam: calm continuous orbit (always seeded from current view) ---
            if (cf.behavior === 'flycam') {
                if (!cf.flycamSeeded) seedFlycamFromView();

                let span = Math.max(6, (state.H || 2.6) + 4);
                if (phy && phy.cargoPos && phy.hookPos) {
                    span = phy.cargoPos.distanceTo(phy.hookPos);
                }
                const footprint = Math.max(state.L || 6, state.W || 2.4);
                const wantDist = THREE.MathUtils.clamp(Math.max(span * 1.35, footprint * 1.55) + 6.5, 11, 44);
                // Softly approach framing distance — never snap from boot pose
                const distBase = (cf.flycamDist != null) ? cf.flycamDist : wantDist;
                cf.flycamDist = THREE.MathUtils.lerp(distBase, wantDist, 1 - Math.exp(-0.35 * dtClamped));

                const yawRate = (cf.flycamYawRate != null ? cf.flycamYawRate : 0.12);
                cf.flycamPhase = (cf.flycamPhase || 0) - yawRate * dtClamped;
                if (cf.flycamPhase < -Math.PI * 2 || cf.flycamPhase > Math.PI * 2) {
                    cf.flycamPhase = ((cf.flycamPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
                    if (cf.flycamPhase > Math.PI) cf.flycamPhase -= Math.PI * 2;
                }

                const t = performance.now() * 0.001;
                const pitchBase = (cf.flycamPitch != null) ? cf.flycamPitch : 0.34;
                const pitch = pitchBase + Math.sin(t * 0.19) * 0.028 + Math.sin(t * 0.07) * 0.012;
                const dist = cf.flycamDist * (1 + Math.sin(t * 0.14) * 0.02);
                const yaw = cf.flycamPhase;
                const cosP = Math.cos(pitch);
                _camOffset.set(
                    Math.sin(yaw) * cosP,
                    Math.sin(pitch),
                    Math.cos(yaw) * cosP
                ).multiplyScalar(dist);

                // Slower follow blend = no boot whip
                const kT = 1 - Math.exp(-(editing ? 3.2 : 1.8) * dtClamped);
                const kP = 1 - Math.exp(-(editing ? 2.4 : 1.4) * dtClamped);
                controls.target.lerp(_camV2, kT);
                _camDesPos.copy(controls.target).add(_camOffset);
                camera.position.lerp(_camDesPos, kP);

                if (!prevFollowWorldPos) prevFollowWorldPos = new THREE.Vector3();
                prevFollowWorldPos.copy(worldTarget);
                return;
            }

            if (!smart) {
                if (!prevFollowWorldPos) {
                    prevFollowWorldPos = worldTarget.clone();
                    return;
                }
                _camV1.copy(worldTarget).sub(prevFollowWorldPos);
                if (_camV1.lengthSq() > 1e-9) {
                    camera.position.add(_camV1);
                    controls.target.add(_camV1);
                    prevFollowWorldPos.copy(worldTarget);
                }
                return;
            }

            // --- Follow: track cargo world displacement cleanly without changing user zoom or angle ---
            if (!prevFollowWorldPos) {
                prevFollowWorldPos = worldTarget.clone();
                return;
            }
            _camV1.copy(worldTarget).sub(prevFollowWorldPos);
            if (_camV1.lengthSq() > 1e-9) {
                controls.target.add(_camV1);
                camera.position.add(_camV1);
                prevFollowWorldPos.copy(worldTarget);
            }
        }

        const SIM_STEP = 1 / 60;
        let simAccumulator = 0;

        function animate() {
            requestAnimationFrame(animate);
            const dt = Math.min(0.05, simClock.getDelta());
            // Adaptive 1080p budget: keep ~60 FPS after beam/cable edits
            if (!state.renderPerf) state.renderPerf = { level: 2, emaMs: 16.7, burstUntil: 0 };
            const rp = state.renderPerf;
            const frameMs = dt * 1000;
            rp.emaMs = rp.emaMs * 0.88 + frameMs * 0.12;
            const nowPerf = (typeof performance !== 'undefined') ? performance.now() : Date.now();
            if (nowPerf < (rp.burstUntil || 0)) {
                rp.level = 0;
            } else if (rp.emaMs > 22) {
                rp.level = 0;
            } else if (rp.emaMs > 17.8) {
                rp.level = 1;
            } else {
                rp.level = 2;
            }

            if (replay.playing) stepReplay(dt);
            else {
                // Fixed 60 Hz physics step driven by real elapsed time (accumulator):
                // sim speed is identical on 30/60/144 Hz displays instead of scaling with FPS.
                // Under FPS pressure, drop to one physics tick per frame to recover smoothness.
                const maxCatchUp = rp.level < 1 ? SIM_STEP : SIM_STEP * 2;
                simAccumulator = Math.min(simAccumulator + dt, maxCatchUp);
                while (simAccumulator >= SIM_STEP) {
                    stepPhysicsEngine();
                    simAccumulator -= SIM_STEP;
                }
                pushReplaySample();
            }
            updateSceneAndTelemetry();
            if (typeof updateWeatherFx === 'function') updateWeatherFx(dt);
            updateCameraCinema(dt);
            // OrbitControls first; cinematic follow overwrites after — avoids fight/jitter
            const cfNow = state.cameraFollow;
            const userDriving = !cfNow || cfNow.userManual || cfNow.behavior === 'lock'
                || !cfNow.enabled || cfNow.orbiting;
            if (controls) {
                controls.enableDamping = !!userDriving;
                controls.update();
            }
            updateCameraFollowSystem(dt);

            // Procedural Audio Engine Update (Winch drive & Falling air whoosh)
            if (typeof simAudio !== 'undefined') {
                const winchSpeed = phy.hoistSpeed || 0;
                const isAuto = !!phy.autoHoistActive;
                const grossT = (phy.massBreakdown && phy.massBreakdown.grossCraneLoadT) ? phy.massBreakdown.grossCraneLoadT : (state.weight + (phy.gearWeight || 0));
                const loadRatio = Math.min(1.0, (grossT * 1000 * 9.81) / 650000);
                simAudio.updateWinch(winchSpeed, isAuto, loadRatio);

                let maxFallSpeed = 0;
                if (phy.groundClearance > 0.08 && phy.cargoVel && phy.cargoVel.y < -0.8) {
                    maxFallSpeed = Math.max(maxFallSpeed, -phy.cargoVel.y);
                }
                if (phy.oogState && (phy.oogState.status === 'falling' || phy.oogState.status === 'sliding') && phy.oogState.worldVel && phy.oogState.worldVel.y < -0.8) {
                    maxFallSpeed = Math.max(maxFallSpeed, -phy.oogState.worldVel.y);
                }
                simAudio.updateFallWind(maxFallSpeed);
            }
            if (phy.shakeOff) camera.position.sub(phy.shakeOff);
            if (!phy.shakeOff) phy.shakeOff = new THREE.Vector3();
            else phy.shakeOff.set(0, 0, 0);
            if ((phy.shakeAmp || 0) > 0.004) {
                phy.shakeOff.set((Math.random() - 0.5) * phy.shakeAmp, (Math.random() - 0.5) * phy.shakeAmp * 0.6, (Math.random() - 0.5) * phy.shakeAmp);
                camera.position.add(phy.shakeOff);
                phy.shakeAmp *= 0.86;
            }
            [phy.sparkGroup, phy.dustGroup].forEach(group => {
                if (!group) return;
                for (let i = group.children.length - 1; i >= 0; i--) {
                    const p = group.children[i];
                    p.userData.life -= 1;
                    p.userData.vel.y -= 9.8 * dt;
                    p.position.addScaledVector(p.userData.vel, dt);
                    if (p.material) p.material.opacity = Math.max(0, p.userData.life / 40);
                    if (p.userData.life <= 0) group.remove(p);
                }
            });
            // Red force-flow pulses along cables that just went taut under hoist
            if (typeof updateCableForceFlows === 'function') updateCableForceFlows(dt);

            if (!phy._elevationRuler && typeof GFX !== 'undefined' && GFX.createElevationRulerTool && scene && renderer?.domElement) {
                phy._elevationRuler = GFX.createElevationRulerTool({ THREE, scene });
                const onRulerMove = (ev) => {
                    if (!phy._elevationRuler || !state.displayOptions?.showRuler) return;
                    const hoverData = GFX.buildRulerHoverInputs
                        ? GFX.buildRulerHoverInputs({
                            THREE, phy, cargoRootGroup, spreaderRootGroup, craneVehicleGroup,
                            dunnageGroup, hookAssemblyGroup, padEyeMeshes, hwMeshes, sling3DPool, attachWorld
                        })
                        : { targets: [cargoRootGroup, spreaderRootGroup, craneVehicleGroup, dunnageGroup], segments: [] };
                    phy._elevationRuler.updateHover({
                        clientX: ev.clientX, clientY: ev.clientY, domElement: renderer.domElement, camera,
                        targets: hoverData.targets, segments: hoverData.segments
                    });
                };
                renderer.domElement.addEventListener('pointermove', onRulerMove);
                renderer.domElement.addEventListener('pointerleave', () => phy._elevationRuler?.clearHover());
            }
            if (phy._elevationRuler) {
                phy._elevationRuler.update({ visible: Boolean(state.displayOptions?.showRuler), state, phy });
            }
            if (!phy._slingAngleGizmo && typeof GFX !== 'undefined' && GFX.createSlingAngleGizmo && scene && renderer?.domElement) {
                phy._slingAngleGizmo = GFX.createSlingAngleGizmo({ THREE, scene });
                renderer.domElement.addEventListener('pointermove', (ev) => {
                    const rect = renderer.domElement.getBoundingClientRect();
                    const mx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
                    const my = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
                    let best = -1, bestD = 0.08;
                    (phy.cables || []).forEach((c, idx) => {
                        if (!c || c.broken || typeof attachWorld !== 'function') return;
                        const mid = attachWorld(c.a).clone().add(attachWorld(c.b)).multiplyScalar(0.5).project(camera);
                        const d = Math.hypot(mid.x - mx, mid.y - my);
                        if (mid.z <= 1 && d < bestD) { bestD = d; best = idx; }
                    });
                    phy._hoverSlingCableIdx = best;
                });
            }
            if (phy._slingAngleGizmo) {
                const dOpt = state.displayOptions || {};
                const mode = dOpt.showSlingAngleGizmo || 'always';
                const gizmoOn = mode !== 'off';
                let idx = phy._hoverSlingCableIdx >= 0 ? phy._hoverSlingCableIdx : (phy._selectedSlingCableIdx ?? -1);
                if (idx < 0 && mode === 'always' && Array.isArray(phy.cables)) {
                    idx = phy.cables.findIndex(cb => cb && !cb.broken && !cb.slack);
                    if (idx < 0) idx = phy.cables.findIndex(cb => cb && !cb.broken);
                }
                const c = (idx >= 0 && phy.cables) ? phy.cables[idx] : null;
                phy._angleGizmoData = (c && !c.broken && gizmoOn && typeof attachWorld === 'function')
                    ? phy._slingAngleGizmo.update({ visible: true, qualityTier: state.qualityTier || 'high', pointA: attachWorld(c.a), pointB: attachWorld(c.b) })
                    : phy._slingAngleGizmo.update({ visible: false });
            }

            // Shadow frustum: every ~4 frames is enough at 1080p
            if (!animate._shadowTick) animate._shadowTick = 0;
            animate._shadowTick++;
            if (envManager && phy.cargoPos && (animate._shadowTick % 4 === 0)) {
                envManager.updateShadowFrustum(phy.cargoPos);
            }

            // Photorealistic Post-Processing EffectComposer or Direct Render
            if (sceneRenderer) {
                sceneRenderer.render(dt);
            } else {
                renderer.render(scene, camera);
            }

            const modal = document.getElementById('library-studio-modal');
            if (modal && modal.classList.contains('open') && studioRenderer) {
                studioControls.update();
                studioPreviewGroup.rotation.y += 0.0045;
                studioRenderer.render(studioScene, studioCamera);
            }
        }
