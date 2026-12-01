/**
 * session/ui_units_bom — LP UI, units, topology, BOM, sling controls
 * Split from legacy god-file (strangler Phase 2). Shared scope via assemble.
 */
        // --- 12. UI EVENT BINDINGS & COLLAPSIBLE PANELS ---
        function _sessionDeps() {
            return {
                THREE, state, phy, L,
                CAE: typeof CAE !== 'undefined' ? CAE : null,
                RIG: typeof RIG !== 'undefined' ? RIG : null,
                rebuildCargoAndRig,
                clampDeckOogDeltas: typeof clampDeckOogDeltas === 'function' ? clampDeckOogDeltas : null,
                resolveDeckOogGeometry: typeof resolveDeckOogGeometry === 'function' ? resolveDeckOogGeometry : null,
                applyCombinedOogCoGDefault: typeof applyCombinedOogCoGDefault === 'function' ? applyCombinedOogCoGDefault : null,
                getRigSpec: typeof getRigSpec === 'function' ? getRigSpec : null,
                isStsDirectAttach: typeof isStsDirectAttach === 'function' ? isStsDirectAttach : null,
                updateGearSelectionRings: typeof updateGearSelectionRings === 'function' ? updateGearSelectionRings : null,
                renderGearFields: typeof renderGearFields === 'function' ? renderGearFields : null,
                gearRecord: typeof gearRecord === 'function' ? gearRecord : null,
                isoTwistlockSpan: typeof isoTwistlockSpan === 'function' ? isoTwistlockSpan : null,
                memberSpec: typeof memberSpec === 'function' ? memberSpec : null,
                updateStsBeamDimUI: typeof updateStsBeamDimUI === 'function' ? updateStsBeamDimUI : null,
                hasCascadedHangerTier, syncCableAutoBalanceVisibility,
                updateCableQuickSelector, syncCableControlsSelection, syncSlingSlidersFromState, updateRiggingBOMUI,
                clearStsTwinCableFlareState: typeof clearStsTwinCableFlareState === 'function' ? clearStsTwinCableFlareState : null,
                setSymmetricLugsFromDimensions: typeof setSymmetricLugsFromDimensions === 'function' ? setSymmetricLugsFromDimensions : null,
                rebuildSpreaderVisuals: typeof rebuildSpreaderVisuals === 'function' ? rebuildSpreaderVisuals : null,
                seatStsSpreaderToCargo: typeof seatStsSpreaderToCargo === 'function' ? seatStsSpreaderToCargo : null,
                syncHookToRigTaut: typeof syncHookToRigTaut === 'function' ? syncHookToRigTaut : null,
                resetToInitialPreLiftState: typeof resetToInitialPreLiftState === 'function' ? resetToInitialPreLiftState : null,
                seedBeamsFromKinematic: typeof seedBeamsFromKinematic === 'function' ? seedBeamsFromKinematic : null,
                markCableAdjustMode, applyStsSpreaderSize, applyStsAttachMode, applyLiftingBeamModes,
                syncCoGSlidersFromState,
                syncCableRest: typeof syncCableRest === 'function' ? syncCableRest : null,
                autoLevelTurnbuckles: typeof autoLevelTurnbuckles === 'function' ? autoLevelTurnbuckles : null,
                computeRiggingMassBreakdown: typeof computeRiggingMassBreakdown === 'function' ? computeRiggingMassBreakdown : null,
                applyMinSafeRiggingPreset: typeof applyMinSafeRiggingPreset === 'function' ? applyMinSafeRiggingPreset : null,
                applyAbsoluteSafeRiggingPreset: typeof applyAbsoluteSafeRiggingPreset === 'function' ? applyAbsoluteSafeRiggingPreset : null
            };
        }

        function selectLPTab(lpKey) { return GFX.SessionModules.selectLPTab(lpKey, _sessionDeps()); }
        function syncLPSlidersFromState() { return GFX.SessionModules.syncLPSlidersFromState(_sessionDeps()); }
        function syncOogCargoUI(initDefaults = false) { return GFX.SessionModules.syncOogCargoUI(initDefaults, _sessionDeps()); }
        function syncCoGSlidersFromState() { return GFX.SessionModules.syncCoGSlidersFromState(_sessionDeps()); }

        const M_TO_FT = GFX.SessionModules.M_TO_FT;
        const FT_TO_M = GFX.SessionModules.FT_TO_M;
        function isImperial() { return GFX.SessionModules.isImperial(state); }
        function toDisplayLen(m) { return GFX.SessionModules.toDisplayLen(m, state); }
        function fromInputLen(v) { return GFX.SessionModules.fromInputLen(v, state); }
        function getLenUnit() { return GFX.SessionModules.getLenUnit(state); }
        function updateUnitDisplayElements() { return GFX.SessionModules.updateUnitDisplayElements(_sessionDeps()); }
        function getRiggingTopology() { return GFX.SessionModules.getRiggingTopology(state); }
        function getRiggingBOM() { return GFX.SessionModules.getRiggingBOM(state); }
        function updateRiggingBOMUI() { return GFX.SessionModules.updateRiggingBOMUI(_sessionDeps()); }
        function updateCableQuickSelector() { return GFX.SessionModules.updateCableQuickSelector(_sessionDeps()); }
        function syncCableControlsSelection() { return GFX.SessionModules.syncCableControlsSelection(_sessionDeps()); }
        function syncSlingSlidersFromState() { return GFX.SessionModules.syncSlingSlidersFromState(_sessionDeps()); }
        function updateLiftingBeamModeUI() { return GFX.SessionModules.updateLiftingBeamModeUI(state); }
        function updateStsBeamDimUI() { return GFX.SessionModules.updateStsBeamDimUI(_sessionDeps()); }
        function applyStsAttachMode(mode) { return GFX.SessionModules.applyStsAttachMode(mode, _sessionDeps()); }
        function applyLiftingBeamModes(opts) { return GFX.SessionModules.applyLiftingBeamModes(opts, _sessionDeps()); }
        function applyStsSpreaderSize(size, opts) { return GFX.SessionModules.applyStsSpreaderSize(size, opts, _sessionDeps()); }

        window.getRiggingTopology = getRiggingTopology;
        window.getRiggingBOM = getRiggingBOM;
        window.updateRiggingBOMUI = updateRiggingBOMUI;
        window.syncCableControlsSelection = syncCableControlsSelection;
        window.syncSlingSlidersFromState = syncSlingSlidersFromState;
        window.updateCableQuickSelector = updateCableQuickSelector;
        window.updateStsBeamDimUI = updateStsBeamDimUI;
        window.applyStsAttachMode = applyStsAttachMode;
        window.applyLiftingBeamModes = applyLiftingBeamModes;
        window.applyStsSpreaderSize = applyStsSpreaderSize;

        function initSlingControls() {
            const sDeps = _sessionDeps();
            GFX.SessionModules.bindSlingBeamAndStsControls(sDeps);
            const tierApi = GFX.SessionModules.bindSlingTierLengthControls(sDeps);
            GFX.SessionModules.bindSlingSelectionAndHangerControls(sDeps, tierApi);
            GFX.SessionModules.bindSlingWllUnitSafetyControls(sDeps);
        }

