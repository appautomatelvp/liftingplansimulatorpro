/**
 * session/presets_events — ASME presets, drawers, i18n, setupUIEvents
 * Split from legacy god-file (strangler Phase 2). Shared scope via assemble.
 */
        // --- ASME B30.9 RIGGING SAFETY PRESET ENGINES & DRAWER CONTROLLERS ---
        function _presetDeps() {
            return {
                THREE, state, phy, L,
                CAE: typeof CAE !== 'undefined' ? CAE : null,
                RIG: typeof RIG !== 'undefined' ? RIG : null,
                getRigSpec: typeof getRigSpec === 'function' ? getRigSpec : null,
                evenTon: typeof evenTon === 'function' ? evenTon : null,
                markCableAdjustMode, hasCascadedHangerTier,
                autoSizeGearForLoad: typeof autoSizeGearForLoad === 'function' ? autoSizeGearForLoad : null,
                syncHookToRigTaut: typeof syncHookToRigTaut === 'function' ? syncHookToRigTaut : null,
                rebuildCargoAndRig, syncSlingSlidersFromState, syncCableControlsSelection, updateRiggingBOMUI,
                simAudio: typeof simAudio !== 'undefined' ? simAudio : null,
                bi: typeof bi === 'function' ? bi : null,
                syncResetButtonState: typeof syncResetButtonState === 'function' ? syncResetButtonState : null,
                toggleLeftPanel, toggleRightPanel, syncDrawerHeaderLanguage,
                syncOogCargoUI: typeof syncOogCargoUI === 'function' ? syncOogCargoUI : null,
                openGearEditor: typeof openGearEditor === 'function' ? openGearEditor : null,
                updateUnitDisplayElements: typeof updateUnitDisplayElements === 'function' ? updateUnitDisplayElements : null,
                computeRiggingMassBreakdown: typeof computeRiggingMassBreakdown === 'function' ? computeRiggingMassBreakdown : null
            };
        }

        function applyPullAnglePreset(betaDeg) { return GFX.PresetModules.applyPullAnglePreset(betaDeg, _presetDeps()); }
        function applyMinSafeRiggingPreset() { return GFX.PresetModules.applyMinSafeRiggingPreset(_presetDeps()); }
        function applyAbsoluteSafeRiggingPreset() { return GFX.PresetModules.applyAbsoluteSafeRiggingPreset(_presetDeps()); }

        window.applyMinSafeRiggingPreset = applyMinSafeRiggingPreset;
        window.applyAbsoluteSafeRiggingPreset = applyAbsoluteSafeRiggingPreset;
        window.initSlingControls = initSlingControls;

        const _drawerState = GFX.PresetModules.createDrawerState();
        GFX.PresetModules.bindDrawerResizeListener(_drawerState);

        function syncDrawerHeaderLanguage() { return GFX.PresetModules.syncDrawerHeaderLanguage(_drawerState, _presetDeps()); }
        function openRightDrawer(tabName) { return GFX.PresetModules.openRightDrawer(tabName, _drawerState, _presetDeps()); }
        function closeRightDrawer() { return GFX.PresetModules.closeRightDrawer(_drawerState, _presetDeps()); }
        function toggleRightDrawer(tabName) { return GFX.PresetModules.toggleRightDrawer(tabName, _drawerState, _presetDeps()); }
        function syncSheetButtons() { return GFX.PresetModules.syncSheetButtons(_presetDeps()); }
        function toggleLeftPanel(forceState) { return GFX.PresetModules.toggleLeftPanel(forceState, _drawerState, _presetDeps()); }
        function toggleRightPanel(forceState) { return GFX.PresetModules.toggleRightPanel(forceState, _drawerState, _presetDeps()); }

        const _i18nCtx = GFX.PresetModules.buildUiDictionaries();
        const UI_EN = _i18nCtx.UI_EN;
        const UI_VI = _i18nCtx.UI_VI;
        const I18N_ATTRIBUTES = GFX.PresetModules.I18N_ATTRIBUTES;
        function libText(s) { return GFX.PresetModules.libText(s, _i18nCtx, state); }
        function applyTextTranslation(node) { return GFX.PresetModules.applyTextTranslation(node, _i18nCtx, state); }
        function applyAttributeTranslations(el) { return GFX.PresetModules.applyAttributeTranslations(el, _i18nCtx, state); }
        function applyPhrases(root) { return GFX.PresetModules.applyPhrases(root, _i18nCtx, state); }
        function observeLiveTranslations() { return GFX.PresetModules.observeLiveTranslations(_i18nCtx, state); }
        function applyLang() { return GFX.PresetModules.applyLang(_i18nCtx, _presetDeps()); }
        function syncSoundButton() { return GFX.PresetModules.syncSoundButton(_presetDeps()); }

        function setupUIEvents() {
            const uDeps = {
                ..._presetDeps(),
                GFX: typeof GFX !== 'undefined' ? GFX : null,
                MATS: typeof MATS !== 'undefined' ? MATS : {},
                getEnvManager: () => (typeof envManager !== 'undefined' ? envManager : null),
                getSceneRenderer: () => (typeof sceneRenderer !== 'undefined' ? sceneRenderer : null),
                getFloorMesh: () => (typeof floorMesh !== 'undefined' ? floorMesh : null),
                bindGearEditor, syncSoundButton, applyLang,
                toggleRightDrawer, openRightDrawer, closeRightDrawer, syncSheetButtons,
                syncCableRest: typeof syncCableRest === 'function' ? syncCableRest : null,
                holdCableLengths: typeof holdCableLengths === 'function' ? holdCableLengths : null,
                syncRigFitButton: typeof syncRigFitButton === 'function' ? syncRigFitButton : null,
                restoreUserRigs: typeof restoreUserRigs === 'function' ? restoreUserRigs : null,
                cargoRootGroup: typeof cargoRootGroup !== 'undefined' ? cargoRootGroup : null,
                applyXRayToCargo: typeof applyXRayToCargo === 'function' ? applyXRayToCargo : null,
                buildCraneVehicle: typeof buildCraneVehicle === 'function' ? buildCraneVehicle : null,
                releaseBeamLengthOverrides: typeof releaseBeamLengthOverrides === 'function' ? releaseBeamLengthOverrides : null,
                libraryCatalog: typeof libraryCatalog !== 'undefined' ? libraryCatalog : null,
                setDimAndCoG: typeof setDimAndCoG === 'function' ? setDimAndCoG : null,
                calibratedWeight: typeof calibratedWeight === 'function' ? calibratedWeight : null,
                syncOrientationAndPullUI: typeof syncOrientationAndPullUI === 'function' ? syncOrientationAndPullUI : null,
                stsSpreaderSizeIndependent: typeof stsSpreaderSizeIndependent === 'function' ? stsSpreaderSizeIndependent : null,
                resolveStsFitToCargo: typeof resolveStsFitToCargo === 'function' ? resolveStsFitToCargo : null,
                applyStsSpreaderSize: typeof applyStsSpreaderSize === 'function' ? applyStsSpreaderSize : null,
                updateStsBeamDimUI: typeof updateStsBeamDimUI === 'function' ? updateStsBeamDimUI : null,
                resetToInitialPreLiftState: typeof resetToInitialPreLiftState === 'function' ? resetToInitialPreLiftState : null,
                seatStsSpreaderToCargo: typeof seatStsSpreaderToCargo === 'function' ? seatStsSpreaderToCargo : null,
                resolveDeckOogGeometry: typeof resolveDeckOogGeometry === 'function' ? resolveDeckOogGeometry : null,
                applyCombinedOogCoGDefault: typeof applyCombinedOogCoGDefault === 'function' ? applyCombinedOogCoGDefault : null,
                syncCoGSlidersFromState: typeof syncCoGSlidersFromState === 'function' ? syncCoGSlidersFromState : null,
                selectLPTab: typeof selectLPTab === 'function' ? selectLPTab : null,
                cargoIsoFamily: typeof cargoIsoFamily === 'function' ? cargoIsoFamily : null,
                isoSiblingPresets: typeof isoSiblingPresets === 'function' ? isoSiblingPresets : null,
                applyIsoCargoPresetFromEditor: typeof applyIsoCargoPresetFromEditor === 'function' ? applyIsoCargoPresetFromEditor : null,
                initSlingControls: typeof initSlingControls === 'function' ? initSlingControls : null,
                clearSlingLengthOverridesForBeamChange: typeof clearSlingLengthOverridesForBeamChange === 'function' ? clearSlingLengthOverridesForBeamChange : null,
                applyPullAnglePreset,
                rebuildSpreaderVisuals: typeof rebuildSpreaderVisuals === 'function' ? rebuildSpreaderVisuals : null,
                evenMm: typeof evenMm === 'function' ? evenMm : null,
                syncPoseLockUI: typeof syncPoseLockUI === 'function' ? syncPoseLockUI : null,
                sling3DPool: typeof sling3DPool !== 'undefined' ? sling3DPool : null,
                hoistHoldSpeed: typeof hoistHoldSpeed === 'function' ? hoistHoldSpeed : null,
                hoistSpeedScaleFactor: typeof hoistSpeedScaleFactor === 'function' ? hoistSpeedScaleFactor : null,
                freezeSuspendedHoist: typeof freezeSuspendedHoist === 'function' ? freezeSuspendedHoist : null,
                beginAutoHoistToClearance: typeof beginAutoHoistToClearance === 'function' ? beginAutoHoistToClearance : null,
                beginSmoothSetDown: typeof beginSmoothSetDown === 'function' ? beginSmoothSetDown : null,
                relieveCableOverstretch: typeof relieveCableOverstretch === 'function' ? relieveCableOverstretch : null,
                attachWorld: typeof attachWorld === 'function' ? attachWorld : null,
                cableIsBroken: typeof cableIsBroken === 'function' ? cableIsBroken : null,
                isStsDirectAttach: typeof isStsDirectAttach === 'function' ? isStsDirectAttach : null,
                cargoAabbClearance: typeof cargoAabbClearance === 'function' ? cargoAabbClearance : null,
                replay: typeof replay !== 'undefined' ? replay : null,
                getActiveCargoVisual: () => (typeof activeCargoVisual !== 'undefined' ? activeCargoVisual : null),
                pretensionRig: typeof pretensionRig === 'function' ? pretensionRig : null,
                autoPositionHookForLift: typeof autoPositionHookForLift === 'function' ? autoPositionHookForLift : null,
                autoLevelTurnbuckles: typeof autoLevelTurnbuckles === 'function' ? autoLevelTurnbuckles : null,
                resetToUserInitialBaselineState: typeof resetToUserInitialBaselineState === 'function' ? resetToUserInitialBaselineState : null,
                saveUserInitialBaselineState: typeof saveUserInitialBaselineState === 'function' ? saveUserInitialBaselineState : null,
                buildWorld: typeof buildWorld === 'function' ? buildWorld : null,
                applyLockedPose: typeof applyLockedPose === 'function' ? applyLockedPose : null,
                parkHookSlack: typeof parkHookSlack === 'function' ? parkHookSlack : null,
                scene: typeof scene !== 'undefined' ? scene : null,
                getCargoGroundAngleGroup: () => (typeof cargoGroundAngleGroup !== 'undefined' ? cargoGroundAngleGroup : null),
                updateCargoGroundAngleIndicator3D: typeof updateCargoGroundAngleIndicator3D === 'function' ? updateCargoGroundAngleIndicator3D : null,
                getCogIndicatorGroup: () => (typeof cogIndicatorGroup !== 'undefined' ? cogIndicatorGroup : null),
                getPlumbLineMesh: () => (typeof plumbLineMesh !== 'undefined' ? plumbLineMesh : null),
                spreaderRootGroup: typeof spreaderRootGroup !== 'undefined' ? spreaderRootGroup : null,
                applyCADFeatureEdges: typeof applyCADFeatureEdges === 'function' ? applyCADFeatureEdges : null
            };
            GFX.PresetModules.bindThemeGraphicsAndPanels(_drawerState, uDeps);
            GFX.PresetModules.bindCargoAndOogCards(uDeps);
            GFX.PresetModules.bindLpAndCogMap(uDeps);
            GFX.PresetModules.bindDimensionsAndOogSteppers(uDeps);
            GFX.PresetModules.bindRiggingStoreCards(uDeps);
            GFX.PresetModules.bindHoistHeightAndSlew(uDeps);
            GFX.PresetModules.bindHoistPendantHold(uDeps);
            GFX.PresetModules.bindHoistTrialAndReset(uDeps);
            const syncDisplayOptionsUI = GFX.PresetModules.createSyncDisplayOptionsUI(uDeps);
            GFX.PresetModules.bindTopDropdownsAndToggles(syncDisplayOptionsUI, uDeps);

            // 12. Detailed Orientation, Rotation & Pulling Vector UI Events
            const applyYawChange = newYaw => {
                state.cargoYawDeg = THREE.MathUtils.clamp(newYaw, -180, 180);
                if (dunnageGroup && phy.cargoPos) {
                    dunnageGroup.position.set(phy.cargoPos.x, 0, phy.cargoPos.z);
                    dunnageGroup.rotation.y = THREE.MathUtils.degToRad(state.cargoYawDeg);
                }
                syncOrientationAndPullUI();
                if (phy.groundClearance < 0.1 || state.poseLock) {
                    state.poseLock = true;
                    applyLockedPose();
                    parkHookSlack();
                    syncPoseLockUI();
                }
                // Instant upper-gear lean with cargo skew (before next physics frame)
                if (typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
                if (typeof applyBeamVisuals === 'function') applyBeamVisuals();
                if (typeof updateCargoGroundAngleIndicator3D === 'function') {
                    updateCargoGroundAngleIndicator3D();
                }
            };
            window.applyYawChange = applyYawChange;

            // Events for Header Yaw Controls
            const hdrInpYaw = document.getElementById('hdr-inp-cargo-yaw');
            if (hdrInpYaw) {
                hdrInpYaw.addEventListener('input', e => applyYawChange(parseFloat(e.target.value) || 0));
                hdrInpYaw.addEventListener('change', e => applyYawChange(parseFloat(e.target.value) || 0));
            }
            document.getElementById('hdr-btn-yaw-m5')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg - 5));
            document.getElementById('hdr-btn-yaw-p5')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg + 5));
            document.getElementById('hdr-btn-yaw-0')?.addEventListener('click', () => applyYawChange(0));
            document.getElementById('hdr-btn-yaw-45')?.addEventListener('click', () => applyYawChange(45));
            document.getElementById('hdr-btn-yaw-90')?.addEventListener('click', () => applyYawChange(90));


            // Events for Tab 3 (Sự cố) Yaw Controls
            const inpCargoYaw = document.getElementById('inp-cargoYaw');
            if (inpCargoYaw) inpCargoYaw.addEventListener('input', e => applyYawChange(parseFloat(e.target.value)));
            const btnYawMinus = document.getElementById('btn-yaw-minus');
            if (btnYawMinus) btnYawMinus.addEventListener('click', () => applyYawChange(state.cargoYawDeg - 5));
            const btnYawPlus = document.getElementById('btn-yaw-plus');
            if (btnYawPlus) btnYawPlus.addEventListener('click', () => applyYawChange(state.cargoYawDeg + 5));
            document.querySelectorAll('.yaw-preset').forEach(btn => {
                btn.addEventListener('click', () => applyYawChange(parseFloat(btn.dataset.yaw)));
            });

            // Events for Tab 1 (Kiện) Ground Cargo Yaw Controls
            const inpGroundYaw = document.getElementById('inp-groundCargoYaw');
            if (inpGroundYaw) inpGroundYaw.addEventListener('input', e => applyYawChange(parseFloat(e.target.value)));
            const btnGroundM15 = document.getElementById('btn-ground-yaw-m15');
            if (btnGroundM15) btnGroundM15.addEventListener('click', () => applyYawChange(state.cargoYawDeg - 15));
            const btnGroundM5 = document.getElementById('btn-ground-yaw-m5');
            if (btnGroundM5) btnGroundM5.addEventListener('click', () => applyYawChange(state.cargoYawDeg - 5));
            const btnGroundP5 = document.getElementById('btn-ground-yaw-p5');
            if (btnGroundP5) btnGroundP5.addEventListener('click', () => applyYawChange(state.cargoYawDeg + 5));
            const btnGroundP15 = document.getElementById('btn-ground-yaw-p15');
            if (btnGroundP15) btnGroundP15.addEventListener('click', () => applyYawChange(state.cargoYawDeg + 15));
            document.querySelectorAll('.ground-yaw-quick').forEach(btn => {
                btn.addEventListener('click', () => applyYawChange(parseFloat(btn.dataset.yaw)));
            });
            const btnResetGroundYaw = document.getElementById('btn-reset-ground-yaw');
            if (btnResetGroundYaw) btnResetGroundYaw.addEventListener('click', () => applyYawChange(0));

            // Spreader Alignment vs Skew Toggles
            const btnAlignFixed = document.getElementById('btn-spreader-align-fixed');
            if (btnAlignFixed) {
                btnAlignFixed.addEventListener('click', () => {
                    state.spreaderAlignWithCargo = false;
                    syncOrientationAndPullUI();
                    if (typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
                    if (typeof rebuildSpreaderVisuals === 'function') rebuildSpreaderVisuals();
                });
            }
            const btnAlignFollow = document.getElementById('btn-spreader-align-follow');
            if (btnAlignFollow) {
                btnAlignFollow.addEventListener('click', () => {
                    state.spreaderAlignWithCargo = true;
                    syncOrientationAndPullUI();
                    if (typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
                    if (typeof rebuildSpreaderVisuals === 'function') rebuildSpreaderVisuals();
                });
            }

            const btnHookSwivelOn = document.getElementById('btn-hook-swivel-on');
            if (btnHookSwivelOn) {
                btnHookSwivelOn.addEventListener('click', () => {
                    state.hookSwivelEnabled = true;
                    syncOrientationAndPullUI();
                    if (typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
                });
            }
            const btnHookSwivelOff = document.getElementById('btn-hook-swivel-off');
            if (btnHookSwivelOff) {
                btnHookSwivelOff.addEventListener('click', () => {
                    state.hookSwivelEnabled = false;
                    syncOrientationAndPullUI();
                    if (typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
                });
            }

            document.getElementById('inp-cargoPitch').addEventListener('input', e => {
                state.cargoPitchTrimDeg = parseFloat(e.target.value);
                syncOrientationAndPullUI();
                if (phy.groundClearance < 0.12) {
                    state.poseLock = true;
                    applyLockedPose();
                    parkHookSlack();
                    syncPoseLockUI();
                }
            });
            document.getElementById('inp-cargoRoll').addEventListener('input', e => {
                state.cargoRollTrimDeg = parseFloat(e.target.value);
                syncOrientationAndPullUI();
                if (phy.groundClearance < 0.12) {
                    state.poseLock = true;
                    applyLockedPose();
                    parkHookSlack();
                    syncPoseLockUI();
                }
            });

            const updateHookFromPullVector = () => {
                const azRad = THREE.MathUtils.degToRad(state.pullAzimuthDeg);
                const rotCoG = new THREE.Vector3(state.cogX, 0, state.cogZ).applyAxisAngle(
                    new THREE.Vector3(0, 1, 0),
                    THREE.MathUtils.degToRad(state.cargoYawDeg)
                );
                phy.autoHoistActive = false;
                phy.hookTarget.x = THREE.MathUtils.clamp(rotCoG.x + state.pullRadius * Math.cos(azRad), -6.5, 6.5);
                phy.hookTarget.z = THREE.MathUtils.clamp(rotCoG.z + state.pullRadius * Math.sin(azRad), -5.5, 5.5);
                syncOrientationAndPullUI();
            };

            document.getElementById('inp-pullAzimuth').addEventListener('input', e => {
                phy.autoHoistActive = false;
                state.pullAzimuthDeg = parseFloat(e.target.value);
                updateHookFromPullVector();
            });
            document.getElementById('inp-pullRadius').addEventListener('input', e => {
                phy.autoHoistActive = false;
                state.pullRadius = parseFloat(e.target.value);
                updateHookFromPullVector();
            });

            document.getElementById('inp-hookX').addEventListener('input', e => {
                phy.autoHoistActive = false;
                phy.hookTarget.x = parseFloat(e.target.value);
                state.pullRadius = Math.hypot(phy.hookTarget.x, phy.hookTarget.z);
                state.pullAzimuthDeg = (Math.atan2(phy.hookTarget.z, phy.hookTarget.x) * 180 / Math.PI + 360) % 360;
                syncOrientationAndPullUI();
            });
            document.getElementById('inp-hookZ').addEventListener('input', e => {
                phy.autoHoistActive = false;
                phy.hookTarget.z = parseFloat(e.target.value);
                state.pullRadius = Math.hypot(phy.hookTarget.x, phy.hookTarget.z);
                state.pullAzimuthDeg = (Math.atan2(phy.hookTarget.z, phy.hookTarget.x) * 180 / Math.PI + 360) % 360;
                syncOrientationAndPullUI();
            });

            document.getElementById('btn-reset-orient').addEventListener('click', () => {
                state.cargoYawDeg = 0;
                state.cargoPitchTrimDeg = 0;
                state.cargoRollTrimDeg = 0;
                state.pullAzimuthDeg = 0;
                state.pullRadius = 0;
                phy.hookTarget.x = 0;
                phy.hookTarget.z = 0;
                applyYawChange(0);
            });

            const dualProj = (typeof GFX !== 'undefined' && GFX.createDualProjectionController)
                ? GFX.createDualProjectionController({
                    THREE, perspectiveCamera: camera, controls, sceneRenderer: window.sceneRenderer || sceneRenderer,
                    onCameraSwap: (nextCam, projMode) => {
                        camera = nextCam;
                        document.getElementById('btn-proj-3d')?.classList.toggle('active', projMode === '3d');
                        document.getElementById('btn-proj-2d')?.classList.toggle('active', projMode === '2d');
                    }
                }) : null;
            const camAnim = (typeof GFX !== 'undefined' && GFX.createSmoothCameraAnimator) ? GFX.createSmoothCameraAnimator() : null;
            window._dualProj = dualProj;
            if (controls && camAnim) controls.addEventListener('start', () => camAnim.cancel());
            document.getElementById('btn-proj-3d')?.addEventListener('click', () => dualProj?.setMode('3d'));
            document.getElementById('btn-proj-2d')?.addEventListener('click', () => dualProj?.setMode('2d'));

            document.querySelectorAll('.cam-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.cam-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    const mode = btn.dataset.cam;
                    const tPos = camera.position.clone();
                    const tLook = controls.target.clone();
                    if (mode === 'iso') { tPos.set(-13.5, 9.2, 19.5); tLook.set(3.2, 3.2, -0.6); }
                    if (mode === 'hook') { tPos.set(phy.hookPos.x + 2.6, phy.hookPos.y - 0.5, phy.hookPos.z + 3.0); tLook.set(phy.hookPos.x, phy.hookPos.y - 1.0, phy.hookPos.z); }
                    if (mode === 'front') { tPos.set(0, 3.4, 12.5); tLook.set(0, 2.6, 0); }
                    if (mode === 'side') { tPos.set(12.5, 3.4, 0); tLook.set(0, 2.6, 0); }
                    if (mode === 'top') { tPos.set(0, 18.5, 0.01); tLook.set(0, 1.0, 0); }
                    if (mode === 'crane') { tPos.set(15.5, 9.5, 17.5); tLook.set(-2.0, 4.5, -2.0); }
                    const finalizeCam = () => {
                        if (state.cameraFollow) state.cameraFollow.lockedOffset = camera.position.clone().sub(controls.target);
                    };
                    if (camAnim) camAnim.animateTo({ getCamera: () => camera, controls, targetPos: tPos, targetLookAt: tLook, durationMs: 360, onDone: finalizeCam });
                    else { camera.position.copy(tPos); controls.target.copy(tLook); controls.update(); }
                    if (typeof prevFollowWorldPos !== 'undefined') prevFollowWorldPos = null;
                    // Preset angles freeze into manual hold so auto cinema won't override
                    if (state.cameraFollow) {
                        state.cameraFollow.userManual = true;
                        state.cameraFollow.behavior = 'lock';
                        state.cameraFollow.enabled = false;
                        state.cameraFollow.smart = false;
                        state.cameraFollow.suppressUiReframe = true;
                        state.cameraFollow.stableView = true;
                        state.cameraFollow.lockedOffset = tPos.clone().sub(tLook);
                        state.cameraFollow.orbiting = false;
                        state.cameraFollow.paused = false;
                    }
                    if (typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
                });
            });

            // Camera behavior: Auto | Giữ | Góc | Fly
            const btnCamCinema = document.getElementById('btn-cam-cinema');
            const btnCamLock = document.getElementById('btn-cam-lock');
            const btnCamHoldAngle = document.getElementById('btn-cam-hold-angle');
            const btnCamFlycam = document.getElementById('btn-cam-flycam');
            const btnCamFollow = document.getElementById('btn-cam-follow');
            const lblCamFollow = document.getElementById('cam-follow-label');
            const selCamFollowMode = document.getElementById('sel-cam-follow-mode');

            const styleCamBehaviorBtn = (btn, on) => {
                if (!btn) return;
                btn.classList.toggle('!bg-sky-700', on);
                btn.classList.toggle('!border-sky-400', on);
                btn.classList.toggle('!text-white', on);
                btn.classList.toggle('active', on);
                if (!on) {
                    btn.classList.add('text-slate-300');
                } else {
                    btn.classList.remove('text-slate-300');
                }
            };

            const syncCameraFollowUI = () => {
                if (!state.cameraFollow) {
                    state.cameraFollow = {
                        enabled: true, behavior: 'cinema', mode: 'auto', smart: true,
                        customOffset: new THREE.Vector3(), lockedOffset: null, angleIndex: 0,
                        flycamPhase: 0, flycamPitch: 0.34, flycamDist: 22, flycamSeeded: false,
                        flycamYawRate: 0.12,
                        orbiting: false, paused: false, userManual: false,
                        suppressUiReframe: true, stableView: true, focusOverride: null
                    };
                }
                if (state.cameraFollow.behavior === 'holdAngle') state.cameraFollow.behavior = 'angleCycle';
                if (!state.cameraFollow.behavior) {
                    state.cameraFollow.behavior = state.cameraFollow.enabled ? 'cinema' : 'lock';
                }
                if (state.cameraFollow.userManual == null) state.cameraFollow.userManual = false;
                if (state.cameraFollow.angleIndex == null) state.cameraFollow.angleIndex = 0;
                const behavior = state.cameraFollow.behavior;
                const mode = state.cameraFollow.mode || 'auto';
                const userManual = !!state.cameraFollow.userManual;
                const angleN = ((state.cameraFollow.angleIndex % 12) + 12) % 12 + 1;

                styleCamBehaviorBtn(btnCamCinema, !userManual && behavior === 'cinema');
                styleCamBehaviorBtn(btnCamLock, userManual || behavior === 'lock');
                styleCamBehaviorBtn(btnCamHoldAngle, !userManual && behavior === 'angleCycle');
                styleCamBehaviorBtn(btnCamFlycam, !userManual && behavior === 'flycam');

                if (lblCamFollow) {
                    if (userManual) {
                        lblCamFollow.textContent = state.lang === 'en' ? 'Mode: Manual' : 'Chế độ: Thủ công';
                    } else if (behavior === 'cinema') {
                        lblCamFollow.textContent = state.lang === 'en' ? 'Mode: Follow' : 'Chế độ: Follow';
                    } else if (behavior === 'angleCycle') {
                        lblCamFollow.textContent = state.lang === 'en'
                            ? `Mode: Angle ${angleN}/12`
                            : `Chế độ: Góc ${angleN}/12`;
                    } else if (behavior === 'flycam') {
                        lblCamFollow.textContent = state.lang === 'en' ? 'Mode: Flycam' : 'Chế độ: Flycam';
                    } else {
                        lblCamFollow.textContent = state.lang === 'en' ? 'Mode: Hold' : 'Chế độ: Giữ';
                    }
                }
                if (selCamFollowMode) {
                    const locked = userManual || behavior === 'lock';
                    selCamFollowMode.classList.toggle('opacity-40', locked);
                    selCamFollowMode.disabled = locked;
                    selCamFollowMode.value = mode;
                }
            };

            if (typeof window !== 'undefined') window.syncCameraFollowUI = syncCameraFollowUI;

            const applyCamBehavior = (behavior) => {
                if (typeof window.setCameraBehavior === 'function') {
                    window.setCameraBehavior(behavior);
                } else if (typeof setCameraBehavior === 'function') {
                    setCameraBehavior(behavior);
                } else {
                    state.cameraFollow = state.cameraFollow || {};
                    state.cameraFollow.behavior = behavior;
                    state.cameraFollow.enabled = behavior !== 'lock';
                    syncCameraFollowUI();
                }
            };

            if (btnCamCinema) {
                btnCamCinema.addEventListener('click', () => {
                    applyCamBehavior('cinema');
                });
            }
            if (btnCamLock) btnCamLock.addEventListener('click', () => applyCamBehavior('lock'));
            if (btnCamHoldAngle) btnCamHoldAngle.addEventListener('click', () => applyCamBehavior('angleCycle'));
            if (btnCamFlycam) btnCamFlycam.addEventListener('click', () => applyCamBehavior('flycam'));

            // Legacy hidden toggle still maps to cinema ↔ lock
            if (btnCamFollow) {
                btnCamFollow.addEventListener('click', () => {
                    const cur = (state.cameraFollow && state.cameraFollow.behavior) || 'cinema';
                    applyCamBehavior(cur === 'lock' ? 'cinema' : 'lock');
                });
            }

            if (selCamFollowMode) {
                selCamFollowMode.addEventListener('change', e => {
                    if (!state.cameraFollow) {
                        state.cameraFollow = {
                            enabled: true, behavior: 'flycam', mode: 'auto', smart: true,
                            customOffset: new THREE.Vector3(), lockedOffset: null, angleIndex: 0,
                            flycamPhase: 0, flycamYawRate: 0.18,
                            orbiting: false, paused: false, userManual: false,
                            suppressUiReframe: false, stableView: false, focusOverride: null
                        };
                    }
                    // Focus-mode select is an explicit control — clear manual override
                    if (state.cameraFollow.userManual || state.cameraFollow.behavior === 'lock') {
                        applyCamBehavior('angleCycle');
                    }
                    state.cameraFollow.userManual = false;
                    state.cameraFollow.mode = e.target.value;
                    state.cameraFollow.smart = state.cameraFollow.mode === 'auto'
                        || state.cameraFollow.behavior === 'cinema'
                        || state.cameraFollow.behavior === 'angleCycle'
                        || state.cameraFollow.behavior === 'flycam';
                    state.cameraFollow.paused = false;
                    state.cameraFollow.orbiting = false;
                    if (state.cameraFollow.mode === 'custom') {
                        const px = prompt('Nhập tọa độ Offset X (m) trên kiện:', state.cameraFollow.customOffset?.x || 0);
                        const py = prompt('Nhập tọa độ Offset Y (m) trên kiện:', state.cameraFollow.customOffset?.y || 0);
                        const pz = prompt('Nhập tọa độ Offset Z (m) trên kiện:', state.cameraFollow.customOffset?.z || 0);
                        if (px !== null && py !== null && pz !== null) {
                            state.cameraFollow.customOffset = new THREE.Vector3(parseFloat(px) || 0, parseFloat(py) || 0, parseFloat(pz) || 0);
                        }
                    }
                    if (state.cameraFollow.behavior === 'angleCycle' && typeof window.cycleCargoAngleShot === 'function') {
                        window.cycleCargoAngleShot({ duration: 0.65, advance: false });
                    } else if (typeof window.startCinematicUiFrame === 'function') {
                        // Focus-mode select is an explicit camera control — always allow
                        window.startCinematicUiFrame({ duration: 0.75, force: true });
                    }
                    syncCameraFollowUI();
                });
            }

            syncCameraFollowUI();

            // -------------------------------------------------------------
            // ENGINEERING CONTROLS: TIMBER DUNNAGE, CARGO SOIL, WIND & BOOM
            // -------------------------------------------------------------
            function updateSiteEngineeringCalculations() {
                if (typeof rebuildDunnageBlocks === 'function') rebuildDunnageBlocks();
                const grossTon = (state.W_cargo || 22.0) + (state.W_rig || 1.23);
                const dunnageQty = parseInt(document.getElementById('sel-dunnage-qty')?.value || '2', 10) || 2;
                const sectionStr = document.getElementById('sel-dunnage-section')?.value || '200x200';
                const sectionParts = sectionStr.split('x').map(Number);
                const widthM = (sectionParts[0] || 200) / 1000;
                const dunnageLenM = parseFloat(document.getElementById('inp-dunnage-length')?.value || '3.0') || 3.0;
                const woodType = document.getElementById('sel-dunnage-wood')?.value || 'hardwood';
                
                // Allowable compression perp to grain: Hardwood ~14 MPa, Softwood ~8 MPa, Steel ~240 MPa
                const allowableMPa = woodType === 'hardwood' ? 14.0 : (woodType === 'softwood' ? 8.0 : 240.0);
                const allowableEl = document.getElementById('val-dunnage-allowable');
                if (allowableEl) allowableEl.textContent = `≤ ${allowableMPa.toFixed(1)} MPa`;

                // Total contact area between cargo and dunnage
                const cargoWidthM = Math.min(state.W || 2.4, dunnageLenM);
                const totalContactAreaM2 = Math.max(0.1, dunnageQty * widthM * cargoWidthM * 0.5);
                const totalForceN = grossTon * 9810;
                const contactPressureMPa = (totalForceN / (totalContactAreaM2 * 1e6));
                
                const pressEl = document.getElementById('val-dunnage-pressure');
                const badgeEl = document.getElementById('dunnage-status-badge');
                if (pressEl) pressEl.textContent = `${contactPressureMPa.toFixed(2)} MPa`;
                if (badgeEl) {
                    if (contactPressureMPa <= allowableMPa) {
                        badgeEl.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
                        badgeEl.textContent = '🟢 ĐẠT CHUẨN NÉN';
                    } else {
                        badgeEl.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40';
                        badgeEl.textContent = '🔴 VƯỢT GIỚI HẠN NÉN';
                    }
                }

                // Ground bearing pressure under dunnage
                const groundSoilType = document.getElementById('sel-cargo-soil')?.value || 'concrete';
                const soilCapMap = { concrete: 350.0, gravel: 30.0, stiff_clay: 15.0, soft_ground: 5.1 };
                const soilCap = soilCapMap[groundSoilType] || 350.0;
                const dunnageGroundArea = Math.max(0.2, dunnageQty * widthM * dunnageLenM);
                const cargoGbpTpm2 = grossTon / dunnageGroundArea;
                const cargoGbpKpa = cargoGbpTpm2 * 9.81;
                const soilSf = soilCap / Math.max(0.1, cargoGbpTpm2);

                const gbpValEl = document.getElementById('val-cargo-ground-press');
                const soilSfEl = document.getElementById('val-cargo-soil-sf');
                const soilBadge = document.getElementById('cargo-soil-badge');
                if (gbpValEl) gbpValEl.textContent = `${cargoGbpTpm2.toFixed(1)} T/m² (${cargoGbpKpa.toFixed(0)} kPa)`;
                if (soilSfEl) soilSfEl.textContent = `SF = ${soilSf.toFixed(1)} (${soilSf >= 1.5 ? 'Đạt' : 'Yếu'})`;
                if (soilBadge) {
                    if (soilSf >= 1.5) {
                        soilBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
                        soilBadge.textContent = '🟢 AN TOÀN NỀN';
                    } else {
                        soilBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40';
                        soilBadge.textContent = '🔴 NGUY CƠ LÚN NỀN';
                    }
                }

                // Wind Force & Deflection + rain
                const windSpeed = parseFloat(document.getElementById('rng-wind-speed')?.value || '3.5') || 3.5;
                const isGust = Boolean(document.getElementById('chk-wind-gust')?.checked);
                const weatherVary = document.getElementById('chk-weather-vary')
                    ? Boolean(document.getElementById('chk-weather-vary').checked)
                    : true;
                const windDirDeg = parseFloat(document.getElementById('sel-wind-dir')?.value || '0') || 0;
                const rainMmH = parseFloat(document.getElementById('rng-rain-mmh')?.value || '0') || 0;
                // Feed the live physics: setpoints (base*) + flags; live speed/rain may wander when vary=on.
                if (!state.wind) state.wind = {};
                state.wind.baseSpeedMps = windSpeed;
                state.wind.dirDeg = windDirDeg;
                state.wind.gust = isGust;
                state.wind.vary = weatherVary;
                state.wind.enabled = windSpeed > 0.01;
                // Always apply slider setpoints immediately so FX/HUD don't stay dry/calm
                // until the next weather-modulation tick (esp. when "biến thiên" is on).
                state.wind.speedMps = windSpeed;
                if (!state.weather) state.weather = { rainMmH: 0, rainBaseMmH: 0, wetFactor: 0 };
                state.weather.rainBaseMmH = rainMmH;
                state.weather.rainMmH = rainMmH;

                const liveWind = (typeof weatherVary === 'boolean' && weatherVary && state.wind.speedMps != null)
                    ? state.wind.speedMps
                    : windSpeed;
                const effectiveWindSpeed = isGust ? liveWind * 1.3 : liveWind;
                const windSpeedKmH = effectiveWindSpeed * 3.6;
                const liveRain = state.weather.rainMmH != null ? state.weather.rainMmH : rainMmH;

                let beaufort = 0;
                if (effectiveWindSpeed >= 24.5) beaufort = 10;
                else if (effectiveWindSpeed >= 20.8) beaufort = 9;
                else if (effectiveWindSpeed >= 17.2) beaufort = 8;
                else if (effectiveWindSpeed >= 13.9) beaufort = 7;
                else if (effectiveWindSpeed >= 10.8) beaufort = 6;
                else if (effectiveWindSpeed >= 8.0) beaufort = 5;
                else if (effectiveWindSpeed >= 5.5) beaufort = 4;
                else if (effectiveWindSpeed >= 3.4) beaufort = 3;
                else if (effectiveWindSpeed >= 1.6) beaufort = 2;
                else if (effectiveWindSpeed >= 0.3) beaufort = 1;

                const windValEl = document.getElementById('val-wind-speed');
                if (windValEl) {
                    windValEl.textContent = `${effectiveWindSpeed.toFixed(1)} m/s (${windSpeedKmH.toFixed(1)} km/h) · Beaufort ${beaufort}${isGust ? ' (Giật)' : ''}${weatherVary ? ' · biến thiên' : ''}`;
                }
                const rainValEl = document.getElementById('val-rain-mmh');
                if (rainValEl) {
                    let rainLabel = 'Khô';
                    if (liveRain >= 80) rainLabel = 'Rất lớn';
                    else if (liveRain >= 40) rainLabel = 'Mưa lớn';
                    else if (liveRain >= 15) rainLabel = 'Mưa vừa';
                    else if (liveRain >= 2) rainLabel = 'Mưa nhỏ';
                    rainValEl.textContent = `${liveRain.toFixed(0)} mm/h · ${rainLabel}`;
                }

                const projectedArea = (state.L || 6.0) * (state.H || 2.5);
                const airDensity = 1.225;
                const cd = 1.2;
                const windForceN = 0.5 * airDensity * Math.pow(effectiveWindSpeed, 2) * cd * projectedArea;
                const windForceKN = windForceN / 1000;
                const windForceKgf = windForceN / 9.81;

                const forceValEl = document.getElementById('val-wind-force');
                if (forceValEl) forceValEl.textContent = `${windForceKN.toFixed(2)} kN (${windForceKgf.toFixed(0)} kgf)`;

                const totalWeightN = grossTon * 9810;
                const driftDeg = (Math.atan2(windForceN, Math.max(1000, totalWeightN)) * 180 / Math.PI);
                const driftEl = document.getElementById('val-wind-drift');
                if (driftEl) driftEl.textContent = `${driftDeg.toFixed(2)}° (${effectiveWindSpeed <= 9.8 ? 'Đạt chuẩn' : 'Cần giám sát'})`;
                // Design (static) values above; the live solver values are published per frame
                // by refreshLiveWindReadout() once the airborne cargo actually feels the gusts.
                phy.windDesign = { forceKN: windForceKN, driftDeg };

                const rainForceN = (liveRain / 1000 / 3600) * 1000 * Math.max(0.2, (state.L || 6) * (state.W || 2.4)) * 8.5;
                const rainForceEl = document.getElementById('val-rain-force');
                if (rainForceEl) rainForceEl.textContent = `${(rainForceN / 1000).toFixed(2)} kN`;

                const windBadge = document.getElementById('wind-status-badge');
                if (windBadge) {
                    const rainTag = liveRain >= 40 ? ' · MƯA LỚN' : (liveRain >= 15 ? ' · MƯA' : '');
                    if (effectiveWindSpeed <= 9.8 && liveRain < 60) {
                        windBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
                        windBadge.textContent = `🟢 GIÓ AN TOÀN (CẤP ${beaufort})${rainTag}`;
                    } else if (effectiveWindSpeed <= 13.8 && liveRain < 80) {
                        windBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40';
                        windBadge.textContent = `🟡 CẢNH BÁO GIÓ (CẤP ${beaufort})${rainTag}`;
                    } else {
                        windBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40';
                        windBadge.textContent = `🔴 DỪNG CẨU KHẨN CẤP (CẤP ${beaufort})${rainTag}`;
                    }
                }
            }

            // Bind Site inputs
            ['sel-dunnage-qty', 'sel-dunnage-section', 'sel-dunnage-wood', 'inp-dunnage-length', 'sel-cargo-soil', 'rng-wind-speed', 'chk-wind-gust', 'chk-weather-vary', 'sel-wind-dir', 'rng-rain-mmh'].forEach(id => {
                document.getElementById(id)?.addEventListener('input', updateSiteEngineeringCalculations);
                document.getElementById(id)?.addEventListener('change', updateSiteEngineeringCalculations);
            });

            const rngSlope = document.getElementById('rng-ground-slope');
            const valSlope = document.getElementById('val-ground-slope');
            if (rngSlope && valSlope) {
                rngSlope.addEventListener('input', () => {
                    valSlope.textContent = `${parseFloat(rngSlope.value).toFixed(1)}°`;
                    updateSiteEngineeringCalculations();
                });
            }

            // Bind Crane Boom & Reeving controls
            const rngBoomLen = document.getElementById('rng-boom-len');
            const valBoomLenSlider = document.getElementById('val-boom-len-slider');
            if (rngBoomLen && valBoomLenSlider) {
                rngBoomLen.addEventListener('input', () => {
                    valBoomLenSlider.textContent = `${parseFloat(rngBoomLen.value).toFixed(1)} m`;
                    const lmiBoomLen = document.getElementById('lmi-boom-len');
                    if (lmiBoomLen) lmiBoomLen.textContent = `${parseFloat(rngBoomLen.value).toFixed(1)} m`;
                });
            }

            const rngBoomAng = document.getElementById('rng-boom-ang');
            const valBoomAngSlider = document.getElementById('val-boom-ang-slider');
            if (rngBoomAng && valBoomAngSlider) {
                rngBoomAng.addEventListener('input', () => {
                    valBoomAngSlider.textContent = `${parseFloat(rngBoomAng.value).toFixed(1)}°`;
                    const lmiBoomAng = document.getElementById('lmi-boom-ang');
                    if (lmiBoomAng) lmiBoomAng.textContent = `${parseFloat(rngBoomAng.value).toFixed(1)}°`;
                });
            }

            const selReeving = document.getElementById('sel-crane-reeving');
            const valReevingCap = document.getElementById('val-reeving-capacity');
            if (selReeving && valReevingCap) {
                selReeving.addEventListener('change', () => {
                    const parts = parseInt(selReeving.value, 10) || 4;
                    const cap = parts * 10.5;
                    valReevingCap.textContent = `${cap.toFixed(1)} T`;
                });
            }

            updateSiteEngineeringCalculations();

            if (typeof bindPhase1Controls === 'function') {
                bindPhase1Controls();
            }
        }

        // ============================================================================
        // 13. 3D ASSET LIBRARY STUDIO, STL/OBJ/GLB PARSER & AI IMAGE-TO-3D ENGINE
