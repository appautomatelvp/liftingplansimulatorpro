/**
 * @purpose: Cầu nối mỏng Gear Editor / tương tác chuột 3D sang GFX.GearModules (Strangler Fig Wave 5)
 * gear/editor — gear editor / selection UI (shared scope via assemble).
 */
        const _gearRt = GFX.GearModules.createGearRuntimeState();
        function _gearDeps() {
            return {
                THREE, state, phy, L,
                bi: typeof bi === 'function' ? bi : (k => k),
                RIG: typeof RIG !== 'undefined' ? RIG : null,
                CAE: typeof CAE !== 'undefined' ? CAE : null,
                GFX: typeof GFX !== 'undefined' ? GFX : null,
                memberStore: typeof memberStore === 'function' ? memberStore : null,
                memberSpec: typeof memberSpec === 'function' ? memberSpec : null,
                memberCatalog: typeof memberCatalog === 'function' ? memberCatalog : null,
                memberDiameter: typeof memberDiameter === 'function' ? memberDiameter : null,
                syncCableAutoBalanceVisibility: typeof syncCableAutoBalanceVisibility === 'function' ? syncCableAutoBalanceVisibility : null,
                createSliderRow: typeof createSliderRow === 'function' ? createSliderRow : null,
                preserveOtherCables: typeof preserveOtherCables === 'function' ? preserveOtherCables : null,
                scheduleRebuildSpreaderVisuals: typeof scheduleRebuildSpreaderVisuals === 'function' ? scheduleRebuildSpreaderVisuals : null,
                seedBeamsFromKinematic: typeof seedBeamsFromKinematic === 'function' ? seedBeamsFromKinematic : null,
                renderGearFields: typeof renderGearFields === 'function' ? renderGearFields : null,
                scene: typeof scene !== 'undefined' ? scene : null,
                mouse: typeof mouse !== 'undefined' ? mouse : null,
                getCamera: () => camera,
                sling3DPool: typeof sling3DPool !== 'undefined' ? sling3DPool : null,
                cableIsBroken: typeof cableIsBroken === 'function' ? cableIsBroken : null,
                noteCableSnap: typeof noteCableSnap === 'function' ? noteCableSnap : null,
                setCtrlPickMode: typeof setCtrlPickMode === 'function' ? setCtrlPickMode : null,
                closeGearEditor: typeof closeGearEditor === 'function' ? closeGearEditor : null,
                updateGearSelectionRings: typeof updateGearSelectionRings === 'function' ? updateGearSelectionRings : null,
                closeRightDrawer: typeof closeRightDrawer === 'function' ? closeRightDrawer : null,
                syncSheetButtons: typeof syncSheetButtons === 'function' ? syncSheetButtons : null,
                attachWorld: typeof attachWorld === 'function' ? attachWorld : null,
                gearCableRecord: typeof gearCableRecord === 'function' ? gearCableRecord : null,
                clearCableBreak: typeof clearCableBreak === 'function' ? clearCableBreak : null,
                autoSlingWll: typeof autoSlingWll === 'function' ? autoSlingWll : null,
                libraryCatalog: typeof libraryCatalog !== 'undefined' ? libraryCatalog : null,
                calibratedWeight: typeof calibratedWeight === 'function' ? calibratedWeight : null,
                setDimAndCoG: typeof setDimAndCoG === 'function' ? setDimAndCoG : null,
                syncOogCargoUI: typeof syncOogCargoUI === 'function' ? syncOogCargoUI : null,
                stsSpreaderSizeIndependent: typeof stsSpreaderSizeIndependent === 'function' ? stsSpreaderSizeIndependent : null,
                resolveStsFitToCargo: typeof resolveStsFitToCargo === 'function' ? resolveStsFitToCargo : null,
                applyStsSpreaderSize: typeof applyStsSpreaderSize === 'function' ? applyStsSpreaderSize : null,
                updateStsBeamDimUI: typeof updateStsBeamDimUI === 'function' ? updateStsBeamDimUI : null,
                autoSizeGearForLoad: typeof autoSizeGearForLoad === 'function' ? autoSizeGearForLoad : null,
                rebuildCargoAndRig: typeof rebuildCargoAndRig === 'function' ? rebuildCargoAndRig : null,
                draw2DFootprintMap: typeof draw2DFootprintMap === 'function' ? draw2DFootprintMap : null,
                refreshGearLive: typeof refreshGearLive === 'function' ? refreshGearLive : null,
                resolveDeckOogGeometry: typeof resolveDeckOogGeometry === 'function' ? resolveDeckOogGeometry : null,
                applyCombinedOogCoGDefault: typeof applyCombinedOogCoGDefault === 'function' ? applyCombinedOogCoGDefault : null,
                syncCoGSlidersFromState: typeof syncCoGSlidersFromState === 'function' ? syncCoGSlidersFromState : null,
                draw2DFootprintMapOn: typeof draw2DFootprintMapOn === 'function' ? draw2DFootprintMapOn : null,
                computeRiggingMassBreakdown: typeof computeRiggingMassBreakdown === 'function' ? computeRiggingMassBreakdown : null,
                syncCableRest: typeof syncCableRest === 'function' ? syncCableRest : null,
                syncHookToRigTaut: typeof syncHookToRigTaut === 'function' ? syncHookToRigTaut : null,
                applyBeamVisuals: typeof applyBeamVisuals === 'function' ? applyBeamVisuals : null,
                syncCableControlsSelection: typeof syncCableControlsSelection === 'function' ? syncCableControlsSelection : null,
                syncSlingSlidersFromState: typeof syncSlingSlidersFromState === 'function' ? syncSlingSlidersFromState : null,
                GEAR_FORMS: typeof GEAR_FORMS !== 'undefined' ? GEAR_FORMS : null,
                G_EARTH: typeof G_EARTH !== 'undefined' ? G_EARTH : 9.81,
                hwMeshes: typeof hwMeshes !== 'undefined' ? hwMeshes : null,
                clearCtrlHoverHighlight: typeof clearCtrlHoverHighlight === 'function' ? clearCtrlHoverHighlight : null,
                openGearEditor: typeof openGearEditor === 'function' ? openGearEditor : null,
                commitGearField: typeof commitGearField === 'function' ? commitGearField : null,
                MATS: typeof MATS !== 'undefined' ? MATS : null,
                hookAssemblyGroup: typeof hookAssemblyGroup !== 'undefined' ? hookAssemblyGroup : null,
                cargoRootGroup: typeof cargoRootGroup !== 'undefined' ? cargoRootGroup : null,
                spreaderRootGroup: typeof spreaderRootGroup !== 'undefined' ? spreaderRootGroup : null,
                renderer: typeof renderer !== 'undefined' ? renderer : null,
                raycaster: typeof raycaster !== 'undefined' ? raycaster : null,
                controls: typeof controls !== 'undefined' ? controls : null,
                getDragTarget: () => dragTarget,
                setDragTarget: (v) => { dragTarget = v; },
                getInteractiveGizmos: typeof getInteractiveGizmos === 'function' ? getInteractiveGizmos : null,
                pickSlingCutHit: typeof pickSlingCutHit === 'function' ? pickSlingCutHit : null,
                pickGearNearPointer: typeof pickGearNearPointer === 'function' ? pickGearNearPointer : null,
                setGearSelection: typeof setGearSelection === 'function' ? setGearSelection : null,
                cogIndicatorGroup: typeof cogIndicatorGroup !== 'undefined' ? cogIndicatorGroup : null,
                padEyeMeshes: typeof padEyeMeshes !== 'undefined' ? padEyeMeshes : null,
                getCargoGroundAngleGroup: () => (typeof cargoGroundAngleGroup !== 'undefined' ? cargoGroundAngleGroup : null),
                dragPlane: typeof dragPlane !== 'undefined' ? dragPlane : null,
                getActiveCargoVisual: () => (typeof activeCargoVisual !== 'undefined' ? activeCargoVisual : null),
                syncPoseLockUI: typeof syncPoseLockUI === 'function' ? syncPoseLockUI : null,
                applyXRayToCargo: typeof applyXRayToCargo === 'function' ? applyXRayToCargo : null,
                syncDisplayOptionsUI: typeof syncDisplayOptionsUI === 'function' ? syncDisplayOptionsUI : null,
                selectLPTab: typeof selectLPTab === 'function' ? selectLPTab : null,
                groundSurfaceY: typeof groundSurfaceY === 'function' ? groundSurfaceY : null
            };
        }

        function freshGear() { return GFX.GearModules.freshGear(); }
        function gearIsSelected(kind, role, index) { return GFX.GearModules.gearIsSelected(kind, role, index, state); }
        function gearIsCtrlHover(kind, role, index) { return GFX.GearModules.gearIsCtrlHover(kind, role, index, state); }
        if (typeof window !== 'undefined') window.gearIsCtrlHover = gearIsCtrlHover;

        function gearRecord(sel) { return GFX.GearModules.gearRecord(sel, _gearDeps()); }
        function gearItemLabel(s) { return GFX.GearModules.gearItemLabel(s, _gearDeps()); }
        function gearTitle() { return GFX.GearModules.gearTitle(_gearDeps()); }
        function gearItemKey(s) { return GFX.GearModules.gearItemKey(s); }
        function mainMemberId() { return GFX.GearModules.mainMemberId(_gearDeps()); }
        function subMemberIds() { return GFX.GearModules.subMemberIds(_gearDeps()); }
        function releaseBeamLengthOverrides() { return GFX.GearModules.releaseBeamLengthOverrides(state); }
        function clearSlingLengthOverridesForBeamChange() { return GFX.GearModules.clearSlingLengthOverridesForBeamChange(_gearDeps()); }
        if (typeof window !== 'undefined') window.clearSlingLengthOverridesForBeamChange = clearSlingLengthOverridesForBeamChange;

        function appendSpreaderInspector(box) { return GFX.GearModules.appendSpreaderInspector(box, _gearDeps()); }
        function addMemberPick(id) { return GFX.GearModules.addMemberPick(id, _gearDeps()); }
        function addMemberCable(id) { return GFX.GearModules.addMemberCable(id, _gearDeps()); }
        function saveCurrentRigToLibrary() { return GFX.GearModules.saveCurrentRigToLibrary(_gearDeps()); }
        function applyUserRig(snap) { return GFX.GearModules.applyUserRig(snap, _gearDeps()); }
        function mountUserRigCard(snap) { return GFX.GearModules.mountUserRigCard(snap, _gearDeps()); }
        function restoreUserRigs() { return GFX.GearModules.restoreUserRigs(_gearDeps()); }
        function syncRigFitButton() { return GFX.GearModules.syncRigFitButton(state); }

        function selectedCargoSupportCables() { return GFX.GearModules.selectedCargoSupportCables(phy); }
        function selectedRiggingCables() { return GFX.GearModules.selectedRiggingCables(_gearDeps()); }
        function selectedRiggingActionText() { return GFX.GearModules.selectedRiggingActionText(_gearDeps()); }
        function cutSelectedRiggingCables(frac) { return GFX.GearModules.cutSelectedRiggingCables(frac, _gearDeps()); }
        function ensureCutHoverMarker() { return GFX.GearModules.ensureCutHoverMarker(_gearRt, _gearDeps()); }
        function clearCutHoverVisual() { return GFX.GearModules.clearCutHoverVisual(_gearRt, _gearDeps()); }
        function pickSlingCutHit(maxPx) { return GFX.GearModules.pickSlingCutHit(maxPx, _gearDeps()); }
        function updateCutToolHover() { return GFX.GearModules.updateCutToolHover(_gearRt, _gearDeps()); }
        function syncCutToolButton() { return GFX.GearModules.syncCutToolButton(_gearRt, _gearDeps()); }
        function setCutToolActive(on, ev) { return GFX.GearModules.setCutToolActive(on, ev, _gearRt, _gearDeps()); }
        function collapsePanelsForCanvasClick() { return GFX.GearModules.collapsePanelsForCanvasClick(_gearDeps()); }
        function cutFractionAlongCable(cable, hitPoint) { return GFX.GearModules.cutFractionAlongCable(cable, hitPoint, _gearDeps()); }
        function cutCableAtHit(gearData, hitPoint) { return GFX.GearModules.cutCableAtHit(gearData, hitPoint, _gearDeps()); }
        function repairSelectedRiggingCables() { return GFX.GearModules.repairSelectedRiggingCables(_gearDeps()); }
        function syncGearEditorActionLabels() { return GFX.GearModules.syncGearEditorActionLabels(_gearDeps()); }

        function calculateAutoSlingSWL(rec) { return GFX.GearModules.calculateAutoSlingSWL(rec, _gearDeps()); }
        function calculateAutoSlingMass(rec, lengthM) { return GFX.GearModules.calculateAutoSlingMass(rec, lengthM, _gearDeps()); }
        function createStepperControl(opts) { return GFX.GearModules.createStepperControl(opts); }
        function createSliderRow(opts) { return GFX.GearModules.createSliderRow(opts); }

        function cargoIsoFamily(type) { return GFX.GearModules.cargoIsoFamily(type, state); }
        function isOogCapableCargo(type) { return GFX.GearModules.isOogCapableCargo(type, state); }
        function isDeckOogCargo(type) { return GFX.GearModules.isDeckOogCargo(type, state); }
        function isoSiblingPresets(type) { return GFX.GearModules.isoSiblingPresets(type, _gearDeps()); }
        function shortIsoChipLabel(preset) { return GFX.GearModules.shortIsoChipLabel(preset); }
        function applyIsoCargoPresetFromEditor(presetId) { return GFX.GearModules.applyIsoCargoPresetFromEditor(presetId, _gearDeps()); }
        function toggleOogHasCargoFromEditor() { return GFX.GearModules.toggleOogHasCargoFromEditor(_gearDeps()); }
        function applyOogFieldFromEditor(key, value) { return GFX.GearModules.applyOogFieldFromEditor(key, value, _gearDeps()); }
        function applyCargoDimFromEditor(partial) { return GFX.GearModules.applyCargoDimFromEditor(partial, _gearDeps()); }
        function bindGearCogMapCanvas(canvas) { return GFX.GearModules.bindGearCogMapCanvas(canvas, _gearDeps()); }

        function renderCargoInspector(box) { return GFX.GearModules.renderCargoInspector(box, _gearDeps()); }
        function renderCargoInspectorBody(box) { return GFX.GearModules.renderCargoInspectorBody(box, _gearDeps()); }
        function createAutoField(opts) { return GFX.GearModules.createAutoField(opts); }
        function renderSlingInspector(box, sel) { return GFX.GearModules.renderSlingInspector(box, sel, _gearDeps()); }
        function renderGenericGearFields(box, sel) { return GFX.GearModules.renderGenericGearFields(box, sel, _gearDeps()); }
        function renderGearFields() { return GFX.GearModules.renderGearFields(_gearDeps()); }
        function commitTargetsFromInput(input) { return GFX.GearModules.commitTargetsFromInput(input, state); }
        function commitGearField(input, refreshForm) { return GFX.GearModules.commitGearField(input, refreshForm, _gearDeps()); }
        function openGearEditor() { return GFX.GearModules.openGearEditor(_gearDeps()); }
        function closeGearEditor() { return GFX.GearModules.closeGearEditor(_gearDeps()); }

        const CTRL_MARQUEE_THRESH_PX = GFX.GearModules.CTRL_MARQUEE_THRESH_PX;
        function ensureCtrlPickCircle() { return GFX.GearModules.ensureCtrlPickCircle(); }
        function isTypingFocusTarget(el) { return GFX.GearModules.isTypingFocusTarget(el); }
        function setCtrlPickMode(on) { return GFX.GearModules.setCtrlPickMode(on, _gearRt, _gearDeps()); }
        function clearCtrlHoverHighlight() { return GFX.GearModules.clearCtrlHoverHighlight(_gearRt, _gearDeps()); }
        function ensureCtrlHoverRing() { return GFX.GearModules.ensureCtrlHoverRing(_gearRt, _gearDeps()); }
        function collectMeshesForGearItem(item) { return GFX.GearModules.collectMeshesForGearItem(item, _gearDeps()); }
        function worldPosForGearItem(item) { return GFX.GearModules.worldPosForGearItem(item, _gearDeps()); }
        function applyCtrlHoverHighlight(item) { return GFX.GearModules.applyCtrlHoverHighlight(item, _gearRt, _gearDeps()); }
        function updateCtrlPickHover(e) { return GFX.GearModules.updateCtrlPickHover(e, _gearRt, _gearDeps()); }

        if (typeof window !== 'undefined') {
            window.openGearEditor = openGearEditor;
            window.closeGearEditor = closeGearEditor;
            window.applyIsoCargoPresetFromEditor = applyIsoCargoPresetFromEditor;
            window.cargoIsoFamily = cargoIsoFamily;
            window.isoSiblingPresets = isoSiblingPresets;
            window.isOogCapableCargo = isOogCapableCargo;
            window.simState = state;
            if (!window.state) window.state = state;
        }

        function refreshGearLive() { return GFX.GearModules.refreshGearLive(_gearDeps()); }
        function updateGearSelectionRings() { return GFX.GearModules.updateGearSelectionRings(_gearRt, _gearDeps()); }
        function normalizeGearItem(gear) { return GFX.GearModules.normalizeGearItem(gear); }
        function setGearSelection(items) { return GFX.GearModules.setGearSelection(items, _gearDeps()); }
        function applyGearSelection(gear, e) { return GFX.GearModules.applyGearSelection(gear, e, _gearDeps()); }

        function ensureMarqueeEl() { return GFX.GearModules.ensureMarqueeEl(_gearRt); }
        function updateMarqueeEl() { return GFX.GearModules.updateMarqueeEl(_gearRt); }
        function worldToScreenPx(world) { return GFX.GearModules.worldToScreenPx(world, camera); }
        function collectGearItemsInScreenRect(x0, y0, x1, y1) { return GFX.GearModules.collectGearItemsInScreenRect(x0, y0, x1, y1, _gearDeps()); }
        function finishMarqueeSelect(additive) { return GFX.GearModules.finishMarqueeSelect(additive, _gearRt, _gearDeps()); }

        function pickGearHit(opts) { return GFX.GearModules.pickGearHit(opts, _gearDeps()); }
        function screenDistToWorld(world, sx, sy) { return GFX.GearModules.screenDistToWorld(world, sx, sy, camera); }
        function screenDistToBox3(box, sx, sy) { return GFX.GearModules.screenDistToBox3(box, sx, sy, camera, THREE); }
        function pickGearNearPointer(clientX, clientY, radiusPx) { return GFX.GearModules.pickGearNearPointer(clientX, clientY, radiusPx, _gearRt, _gearDeps()); }
        if (typeof window !== 'undefined') window.pickGearNearPointer = pickGearNearPointer;

        function bindGearEditor() { return GFX.GearModules.bindGearEditor(_gearRt, _gearDeps()); }
        function getInteractiveGizmos() { return GFX.GearModules.getInteractiveGizmos(_gearDeps()); }
        function hookDragNowMs() { return GFX.GearModules.hookDragNowMs(); }
        function setHookDragCommand(worldPoint, nowMs) { return GFX.GearModules.setHookDragCommand(worldPoint, nowMs, _gearDeps()); }
        function onPointerDown(e) { return GFX.GearModules.onPointerDown(e, _gearRt, _gearDeps()); }
        function onPointerMove(e) { return GFX.GearModules.onPointerMove(e, _gearRt, _gearDeps()); }
        function finishPendingCtrlClick(e) { return GFX.GearModules.finishPendingCtrlClick(e, _gearRt, _gearDeps()); }
        function onPointerUp(e) { return GFX.GearModules.onPointerUp(e, _gearRt, _gearDeps()); }
