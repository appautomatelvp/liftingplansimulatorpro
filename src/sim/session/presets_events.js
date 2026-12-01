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
                applyCADFeatureEdges: typeof applyCADFeatureEdges === 'function' ? applyCADFeatureEdges : null,
                controls: typeof controls !== 'undefined' ? controls : null,
                getDunnageGroup: () => (typeof dunnageGroup !== 'undefined' ? dunnageGroup : null),
                getCamera: () => camera,
                setCamera: (nextCam) => { camera = nextCam; },
                clearPrevFollowWorldPos: () => { if (typeof prevFollowWorldPos !== 'undefined') prevFollowWorldPos = null; },
                seedBeamsFromKinematic: typeof seedBeamsFromKinematic === 'function' ? seedBeamsFromKinematic : null,
                applyBeamVisuals: typeof applyBeamVisuals === 'function' ? applyBeamVisuals : null,
                setCameraBehavior: typeof setCameraBehavior === 'function' ? setCameraBehavior : null,
                rebuildDunnageBlocks: typeof rebuildDunnageBlocks === 'function' ? rebuildDunnageBlocks : null,
                bindPhase1Controls: typeof bindPhase1Controls === 'function' ? bindPhase1Controls : null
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
            GFX.PresetModules.bindOrientationAndDualProj(uDeps);
            GFX.PresetModules.bindCameraModesControls(uDeps);
            GFX.PresetModules.bindSiteAndBoomControls(uDeps);
        }

        // ============================================================================
        // 13. 3D ASSET LIBRARY STUDIO, STL/OBJ/GLB PARSER & AI IMAGE-TO-3D ENGINE
