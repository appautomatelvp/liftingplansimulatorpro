/**
 * gear/editor — gear editor / selection UI
 * Split from legacy god-file (strangler Phase 2). Shared scope via assemble.
 */
/**
 * gear — part of the lifting simulator.
 * These files are assembled into one module so they share state, physics and the scene.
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
                setGearSelection: typeof setGearSelection === 'function' ? setGearSelection : null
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

        function bindGearEditor() {
            document.getElementById('gear-editor-close').addEventListener('click', closeGearEditor);
            document.getElementById('gear-editor-clear').addEventListener('click', closeGearEditor);
            const cutToolBtn = document.getElementById('btn-cut-tool');
            if (cutToolBtn) {
                cutToolBtn.addEventListener('click', (ev) => {
                    setCutToolActive(!state.cutToolActive, ev);
                });
            }
            window.addEventListener('keydown', (ev) => {
                if (ev.key === 'Escape' && state.cutToolActive) {
                    setCutToolActive(false);
                    ev.preventDefault();
                }
                if (ev.key === 'Control' || ev.key === 'Meta' || ev.ctrlKey || ev.metaKey) {
                    if (!isTypingFocusTarget(ev.target) && !state.cutToolActive) {
                        setCtrlPickMode(true);
                    }
                }
                if (ev.key === 'Escape' && document.body.classList.contains('gear-editor-open')) {
                    closeGearEditor();
                    clearCtrlHoverHighlight();
                }
            });
            window.addEventListener('keyup', (ev) => {
                if (ev.key === 'Control' || ev.key === 'Meta') {
                    // Only leave pick mode when neither Ctrl nor Meta remains held
                    if (!ev.ctrlKey && !ev.metaKey) setCtrlPickMode(false);
                }
            });
            window.addEventListener('blur', () => setCtrlPickMode(false));
            // Click outside the gear panel → clear selection.
            // Plain canvas clicks also clear here (in addition to onPointerDown) so deselect
            // still works if the canvas target check flakes. Shift is left free for camera.
            document.addEventListener('pointerdown', (ev) => {
                const hasSel = !!(document.body.classList.contains('gear-editor-open')
                    || (state.gear.selection && state.gear.selection.length));
                if (!hasSel) return;
                const panel = document.getElementById('gear-editor');
                if (panel && panel.contains(ev.target)) return;
                if (ev.button != null && ev.button !== 0) return;
                if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.detail === 2) return;
                if (state.cutToolActive || ev.shiftKey) return;
                closeGearEditor();
            }, true);
            syncCutToolButton();
            const cutBtn = document.getElementById('gear-editor-cut');
            if (cutBtn) {
                cutBtn.addEventListener('click', () => {
                    const target = selectedRiggingActionText() || gearTitle();
                    const snapped = cutSelectedRiggingCables();
                    if (snapped === 0) {
                        const status = document.getElementById('sim-status-text');
                        if (status) status.textContent = `Không còn cáp nguyên vẹn để cắt trên ${target}.`;
                        refreshGearLive();
                        renderGearFields();
                        return;
                    }
                    const status = document.getElementById('sim-status-text');
                    if (status) status.textContent = `Đã chủ động cắt ${target}.`;
                    refreshGearLive();
                    renderGearFields();
                });
            }
            document.getElementById('gear-editor-repair').addEventListener('click', () => {
                const target = selectedRiggingActionText() || gearTitle();
                const repaired = repairSelectedRiggingCables();
                // Non-cable hardware still keeps its former repair behaviour.
                if (repaired === 0) {
                    state.gear.selection.forEach(sel => {
                        const rec = gearRecord(sel);
                        if (rec && rec.broken) rec.broken = false;
                    });
                }
                const status = document.getElementById('sim-status-text');
                if (status) status.textContent = repaired > 0
                    ? `Đã nối lại ${target}.`
                    : 'Không có cáp đứt để nối lại.';
                refreshGearLive();
                renderGearFields();
            });
            document.getElementById('gear-editor-auto').addEventListener('click', () => {
                state.gear.selection.forEach(sel => {
                    const rec = gearRecord(sel);
                    if (!rec) return;
                    if (sel.kind === 'sling') { rec.lengthM = null; rec.swlT = null; rec.massKg = null; }
                    if (sel.kind === 'shackle') { rec.swlT = null; rec.massKg = null; }
                    if (sel.kind === 'beam') { rec.lengthM = null; rec.widthM = null; rec.massT = null; }
                    if (sel.kind === 'member') { rec.lengthM = null; rec.aM = null; rec.bM = null; rec.swlT = null; rec.massT = null; }
                });
                scheduleRebuildSpreaderVisuals();
                renderGearFields();
            });
        }

        function getInteractiveGizmos() {
            const list = [];
            hookAssemblyGroup.traverse(o => { if (o.userData?.dragType) list.push(o); });
            cogIndicatorGroup.traverse(o => { if (o.userData?.dragType) list.push(o); });
            padEyeMeshes.forEach(p => p.traverse(o => { if (o.userData?.dragType) list.push(o); }));
            if (cargoGroundAngleGroup && (phy.groundClearance || 0) <= 0.08) {
                cargoGroundAngleGroup.traverse(o => { if (o.userData?.dragType) list.push(o); });
            }
            if (phy._elevationRuler && phy._elevationRuler.dragHandle && phy._elevationRuler.group?.visible) {
                list.push(phy._elevationRuler.dragHandle);
            }
            return list;
        }

        function hookDragNowMs() {
            return (typeof performance !== 'undefined' && performance.now)
                ? performance.now()
                : Date.now();
        }

        function setHookDragCommand(worldPoint, nowMs = hookDragNowMs()) {
            if (!dragTarget || dragTarget.type !== 'hook') return;
            const next = new THREE.Vector3(
                THREE.MathUtils.clamp(worldPoint.x, -7, 7),
                THREE.MathUtils.clamp(worldPoint.y, 2.0, 28.0),
                THREE.MathUtils.clamp(worldPoint.z, -6, 6)
            );
            const prev = dragTarget.lastWorld || phy.hookTarget.clone();
            const elapsed = Math.max(0.012, Math.min(0.22, (nowMs - (dragTarget.lastMoveMs || nowMs)) / 1000));
            const sampleSpeed = THREE.MathUtils.clamp(next.distanceTo(prev) / elapsed, 0, 8.0);
            // A short low-pass filter preserves deliberate slow motion, while
            // avoiding a one-frame mouse spike turning into a crane impulse.
            dragTarget.pointerSpeed = THREE.MathUtils.lerp(
                dragTarget.pointerSpeed == null ? sampleSpeed : dragTarget.pointerSpeed,
                sampleSpeed,
                0.58
            );
            dragTarget.lastWorld = next.clone();
            dragTarget.lastMoveMs = nowMs;
            phy.hookTarget.copy(next);

            const inp = document.getElementById('inp-hook-y');
            const val = document.getElementById('val-hook-y');
            if (inp) inp.value = phy.hookTarget.y.toFixed(2);
            if (val) val.textContent = phy.hookTarget.y.toFixed(1) + 'm';
            const status = document.getElementById('sim-status-text');
            if (status) {
                const coupled = (phy.dragHookLoadCoupling || 0) > 0.18;
                status.textContent = coupled
                    ? 'Đang kéo móc: cáp đang căng — mô phỏng giảm tốc theo tải và lực căng.'
                    : 'Đang kéo móc: cáp còn chùng — phản hồi nhanh theo vận tốc kéo chuột.';
            }
        }

        function onPointerDown(e) {
            if (e.button != null && e.button !== 0) return;
            mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
            raycaster.setFromCamera(mouse, camera);

            // Plain click on the 3D view collapses panels + clears selection.
            // Shift+drag = OrbitControls pan (left/right, up/down) — do not clear or steal.
            const onCanvas = e.target === renderer?.domElement;
            if (onCanvas && !e.shiftKey && !state.cutToolActive && e.detail !== 2 && !e.altKey && !e.ctrlKey && !e.metaKey) {
                collapsePanelsForCanvasClick();
            }

            // Shift: leave the event to OrbitControls (pan). Do not start gizmo/select.
            if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !state.cutToolActive) {
                return;
            }

            // Scissors tool: fat pick along sling path → cut at nearest point
            if (state.cutToolActive) {
                const cutHit = pickSlingCutHit(44) || pickGearHit({ withPoint: true });
                if (cutHit && cutHit.kind === 'sling' && cutHit.point) {
                    const ok = cutCableAtHit(cutHit, cutHit.point);
                    clearCutHoverVisual();
                    const status = document.getElementById('sim-status-text');
                    if (status && !ok) {
                        status.textContent = L('That sling is already cut.', 'Sợi cáp này đã bị cắt.');
                    }
                    if (typeof refreshGearLive === 'function') refreshGearLive();
                    if (typeof renderGearFields === 'function') renderGearFields();
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                const status = document.getElementById('sim-status-text');
                if (status) {
                    status.textContent = L(
                        'Scissors: move closer to a rope or chain until it flashes red, then click.',
                        'Kéo cắt: đưa gần cáp/xích đến khi nháy đỏ, rồi bấm.'
                    );
                }
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            // Ctrl/Meta: defer pick vs marquee until move/up (click = pick, drag = box select).
            // Shift is NOT marquee — OrbitControls uses Shift+LMB for pan.
            if ((e.ctrlKey || e.metaKey) && !e.altKey && e.detail !== 2) {
                _gearRt.pendingCtrlSelect = {
                    x0: e.clientX,
                    y0: e.clientY,
                    x1: e.clientX,
                    y1: e.clientY,
                    additive: true
                };
                _gearRt.marqueeSelect = null;
                dragTarget = null;
                controls.enabled = false;
                if (state.cameraFollow) state.cameraFollow.orbiting = true;
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            // Selection via double-click / Alt — plain click keeps camera free; Ctrl handled above
            const forceSelect = e.detail === 2 || e.altKey;
            const gizmoHits = raycaster.intersectObjects(getInteractiveGizmos(), false);
            const wantGizmoDrag = !forceSelect && gizmoHits.length > 0;

            if (forceSelect) {
                // Alt / double-click: fat pick under pointer (circle / near miss OK)
                let gear = pickGearNearPointer(e.clientX, e.clientY, 48);
                if (!gear && gizmoHits.length) {
                    if (gizmoHits[0].object.userData.dragType === 'lp') {
                        gear = { kind: 'shackle', role: null, index: gizmoHits[0].object.userData.lpIndex };
                    } else if (gizmoHits[0].object.userData.dragType === 'hook') {
                        gear = { kind: 'hook', role: null, index: 0 };
                    } else if (gizmoHits[0].object.userData.dragType === 'cog') {
                        gear = { kind: 'cargo', role: null, index: 0 };
                    }
                }
                if (gear) {
                    applyGearSelection(gear, e);
                    dragTarget = null;
                    controls.enabled = true;
                    document.body.style.cursor = 'default';
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                // Miss on Alt/double-click → clear selection
                closeGearEditor();
            }

            const hits = gizmoHits;
            if (hits.length > 0 && wantGizmoDrag) {
                const hitObj = hits[0].object;
                const { dragType, lpIndex } = hitObj.userData;
                controls.enabled = false;
                document.body.style.cursor = 'grabbing';

                if (dragType === 'hook') {
                    dragTarget = {
                        type: 'hook',
                        pointerSpeed: 0.25,
                        lastWorld: phy.hookTarget.clone(),
                        lastMoveMs: hookDragNowMs()
                    };
                    phy.dragHookSpeed = 0;
                    phy.dragHookLoadCoupling = 0;
                    if (state.poseLock) {
                        state.poseLock = false;
                        syncPoseLockUI();
                    }
                    if (typeof window.setCameraFocusOverride === 'function') {
                        window.setCameraFocusOverride('hook', 0, 3500);
                    }
                    const camDir = new THREE.Vector3();
                    camera.getWorldDirection(camDir);
                    camDir.y = 0; camDir.normalize();
                    dragPlane.setFromNormalAndCoplanarPoint(camDir, phy.hookPos);
                    document.getElementById('sim-status-text').textContent = 'Đang kéo móc. Cáp giữ đúng chiều dài đã đặt: chùng thì nằm trên nóc, căng tới đâu thì nhấc điểm đó lên trước.';

                } else if (dragType === 'cog') {
                    controls.enabled = false;
                    const worldCoG = new THREE.Vector3();
                    cogIndicatorGroup.getWorldPosition(worldCoG);
                    const camDir = new THREE.Vector3();
                    camera.getWorldDirection(camDir);
                    const cogAxis = hitObj.userData.cogAxis || 'free';
                    const startHit = hits[0].point ? hits[0].point.clone() : worldCoG.clone();
                    if (typeof GFX !== 'undefined' && GFX.buildCogDragPlane) {
                        dragPlane.copy(GFX.buildCogDragPlane({ THREE, axis: cogAxis, worldCoG, cameraDir: camDir, cargoQuat: phy.cargoQuat, shiftDepth: false }));
                    } else {
                        dragPlane.setFromNormalAndCoplanarPoint(camDir, startHit);
                    }
                    const startWorld = new THREE.Vector3();
                    if (!raycaster.ray.intersectPlane(dragPlane, startWorld)) startWorld.copy(startHit);
                    const prevXRay = Boolean(state.xrayCargo);
                    state.xrayCargo = true;
                    state._cogDragMode = 'screen';
                    if (typeof applyXRayToCargo === 'function') applyXRayToCargo(activeCargoVisual || cargoRootGroup, true);
                    if (typeof syncDisplayOptionsUI === 'function') syncDisplayOptionsUI();
                    if (typeof GFX !== 'undefined' && GFX.updateCogFaceProjections) {
                        GFX.updateCogFaceProjections(cogIndicatorGroup, { L: state.L, W: state.W, H: state.H, cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ, activeDrag: true });
                    }
                    dragTarget = { type: 'cog', axis: cogAxis, shiftDepth: false, prevXRay, startWorld, startCog: { x: state.cogX || 0, y: state.cogY || 0, z: state.cogZ || 0 }, pointerId: e.pointerId };
                    if (typeof window.setCameraFocusOverride === 'function') window.setCameraFocusOverride('cog', 0, 4000);
                    e.preventDefault();
                    e.stopPropagation();
                    try { renderer?.domElement?.setPointerCapture?.(e.pointerId); } catch (_) { /* ignore */ }
                    document.getElementById('sim-status-text').textContent = '🎯 Kéo CoG (Lên/Xuống & Ngang theo màn hình) — Giữ thêm SHIFT để chỉnh ĐỘ SÂU (tiến/lùi)';

                } else if (dragType === 'lp') {
                    dragTarget = { type: 'lp', index: lpIndex };
                    selectLPTab(String(lpIndex));
                    if (typeof window.setCameraFocusOverride === 'function') {
                        window.setCameraFocusOverride('lp', lpIndex, 4000);
                    }
                    const worldLP = new THREE.Vector3();
                    padEyeMeshes[lpIndex].getWorldPosition(worldLP);
                    // Drag along horizontal plane at the pad-eye's current world height
                    dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), worldLP);
                    document.getElementById('sim-status-text').textContent = `📍 Đang kéo trực tiếp Điểm Neo LP${lpIndex + 1} trên mặt kiện hàng...`;

                } else if (dragType === 'cargoYaw') {
                    dragTarget = { type: 'cargoYaw' };
                    if (typeof window.setCameraFocusOverride === 'function') {
                        window.setCameraFocusOverride('cargoYaw', 0, 3500);
                    }
                    const gy = (typeof groundSurfaceY === 'function') ? groundSurfaceY(phy.cargoPos.x, phy.cargoPos.z) : 0;
                    dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(phy.cargoPos.x, gy, phy.cargoPos.z));
                    document.getElementById('sim-status-text').textContent = (state.lang === 'en')
                        ? '🧭 Rotating cargo ground orientation (yaw)...'
                        : '🧭 Đang kéo xoay hướng kiện hàng trên nền đất...';

                } else if (dragType === 'ruler') {
                    dragTarget = { type: 'ruler', offsetX: 0, offsetZ: 0 };
                    const gy = (typeof groundSurfaceY === 'function') ? groundSurfaceY(0, 0) : 0;
                    dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, gy, 0));
                    const hitPt = new THREE.Vector3();
                    if (raycaster.ray.intersectPlane(dragPlane, hitPt) && phy._elevationRuler?.group) {
                        dragTarget.offsetX = phy._elevationRuler.group.position.x - hitPt.x;
                        dragTarget.offsetZ = phy._elevationRuler.group.position.z - hitPt.z;
                    }
                    e.preventDefault();
                    document.getElementById('sim-status-text').textContent = (state.lang === 'en')
                        ? '📏 Dragging 3D Elevation Ruler position on deck...'
                        : '📏 Đang kéo đặt vị trí Cây thước đo độ cao 3D...';
                }
            }
        }

        function onPointerMove(e) {
            mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
            raycaster.setFromCamera(mouse, camera);

            _gearRt.ctrlPickPointer.x = e.clientX;
            _gearRt.ctrlPickPointer.y = e.clientY;
            // Keep Ctrl-pick mode in sync even if keydown was missed (focus/OS quirks)
            if ((e.ctrlKey || e.metaKey) && !state.cutToolActive && !isTypingFocusTarget(document.activeElement)) {
                if (!_gearRt.ctrlPickActive) setCtrlPickMode(true);
                updateCtrlPickHover(e);
            } else if (_gearRt.ctrlPickActive && !(e.ctrlKey || e.metaKey)) {
                setCtrlPickMode(false);
            }

            if (state.cutToolActive) {
                updateCutToolHover();
                return;
            }

            // Promote Ctrl click → marquee once the pointer travels past threshold
            if (_gearRt.pendingCtrlSelect && !_gearRt.marqueeSelect) {
                _gearRt.pendingCtrlSelect.x1 = e.clientX;
                _gearRt.pendingCtrlSelect.y1 = e.clientY;
                const dx = _gearRt.pendingCtrlSelect.x1 - _gearRt.pendingCtrlSelect.x0;
                const dy = _gearRt.pendingCtrlSelect.y1 - _gearRt.pendingCtrlSelect.y0;
                if ((dx * dx + dy * dy) >= CTRL_MARQUEE_THRESH_PX * CTRL_MARQUEE_THRESH_PX) {
                    _gearRt.marqueeSelect = {
                        x0: _gearRt.pendingCtrlSelect.x0,
                        y0: _gearRt.pendingCtrlSelect.y0,
                        x1: _gearRt.pendingCtrlSelect.x1,
                        y1: _gearRt.pendingCtrlSelect.y1,
                        additive: !!_gearRt.pendingCtrlSelect.additive
                    };
                    _gearRt.pendingCtrlSelect = null;
                    document.body.style.cursor = 'crosshair';
                    updateMarqueeEl();
                }
                return;
            }

            if (_gearRt.marqueeSelect) {
                _gearRt.marqueeSelect.x1 = e.clientX;
                _gearRt.marqueeSelect.y1 = e.clientY;
                updateMarqueeEl();
                document.body.style.cursor = 'crosshair';
                return;
            }

            if (!dragTarget) {
                if (_gearRt.ctrlPickActive) return; // reticle owns the cursor
                const hits = raycaster.intersectObjects(getInteractiveGizmos(), false);
                document.body.style.cursor = hits.length > 0 ? 'grab' : 'default';
                return;
            }

            if (dragTarget.type === 'cog') {
                if (typeof GFX !== 'undefined' && GFX.syncCogDragShiftMode && GFX.syncCogDragShiftMode({
                    THREE, dragTarget, dragPlane, ray: raycaster.ray, camera, cargoRootGroup,
                    cargoQuat: phy.cargoQuat, state, shiftPressed: e.shiftKey
                })) {
                    document.getElementById('sim-status-text').textContent = dragTarget.shiftDepth
                        ? '🎯 Kéo ĐỘ SÂU CoG (Shift: Tiến/Lùi & Trái/Phải theo hướng camera, khóa độ cao)'
                        : '🎯 Kéo CoG (Lên/Xuống & Ngang theo màn hình) — Giữ thêm SHIFT để chỉnh ĐỘ SÂU (tiến/lùi)';
                }
                if (typeof GFX !== 'undefined' && GFX.applyCogDragDelta) {
                    GFX.applyCogDragDelta({
                        THREE, ray: raycaster.ray, dragPlane, axis: dragTarget.axis || 'free',
                        startWorld: dragTarget.startWorld, startCog: dragTarget.startCog,
                        cargoRootGroup, state, shiftDepth: Boolean(dragTarget.shiftDepth)
                    });
                }
                if (cogIndicatorGroup) {
                    cogIndicatorGroup.position.set(state.cogX, state.cogY, state.cogZ);
                    if (typeof GFX !== 'undefined' && GFX.updateCogFaceProjections) {
                        GFX.updateCogFaceProjections(cogIndicatorGroup, { L: state.L, W: state.W, H: state.H, cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ, activeDrag: true });
                    }
                }
                syncCoGSlidersFromState();
                window.dispatchEvent(new CustomEvent('safelift:cog-change', { detail: { cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ } }));
                return;
            }

            const intersectPt = new THREE.Vector3();
            if (!raycaster.ray.intersectPlane(dragPlane, intersectPt)) return;

            if (dragTarget.type === 'ruler') {
                const rx = THREE.MathUtils.clamp(intersectPt.x + (dragTarget.offsetX || 0), -25, 25);
                const rz = THREE.MathUtils.clamp(intersectPt.z + (dragTarget.offsetZ || 0), -25, 25);
                if (phy._elevationRuler && phy._elevationRuler.setCustomPosition) {
                    phy._elevationRuler.setCustomPosition(rx, rz);
                }
                return;
            }

            if (dragTarget.type === 'cargoYaw') {
                const dx = intersectPt.x - phy.cargoPos.x;
                const dz = intersectPt.z - phy.cargoPos.z;
                let angleDeg = -Math.atan2(dz, dx) * 180 / Math.PI;
                if (!e.shiftKey) {
                    angleDeg = Math.round(angleDeg / 5) * 5;
                } else {
                    angleDeg = Math.round(angleDeg);
                }
                if (typeof window.applyYawChange === 'function') {
                    window.applyYawChange(angleDeg);
                }
                return;
            }

            if (dragTarget.type === 'hook') {
                setHookDragCommand(intersectPt);

            } else if (dragTarget.type === 'lp') {
                const idx = dragTarget.index;
                const shellHits = raycaster.intersectObject(activeCargoVisual, true);
                let welded = false;
                for (let hi = 0; hi < shellHits.length; hi++) {
                    const meshHit = shellHits[hi];
                    if (!meshHit.face || !meshHit.object) continue;
                    const nWorld = meshHit.face.normal.clone().transformDirection(meshHit.object.matrixWorld).normalize();
                    if (nWorld.dot(raycaster.ray.direction) > -0.04) continue;
                    const localPt = cargoRootGroup.worldToLocal(meshHit.point.clone());
                    const nLocal = nWorld.clone().transformDirection(new THREE.Matrix4().copy(cargoRootGroup.matrixWorld).invert()).normalize();
                    state.lugs[idx].copy(localPt);
                    state.lugNormals[idx].copy(nLocal);
                    state.pendingConform = 'skip';
                    rebuildCargoAndRig(false);
                    welded = true;
                    break;
                }
                if (!welded) {
                    const localPt = cargoRootGroup.worldToLocal(intersectPt.clone());
                    const { L, W } = state;
                    state.lugs[idx].x = THREE.MathUtils.clamp(localPt.x, -L / 2 + 0.05, L / 2 - 0.05);
                    state.lugs[idx].z = THREE.MathUtils.clamp(localPt.z, -W / 2 + 0.05, W / 2 - 0.05);
                    state.pendingConform = 'nearest';
                    rebuildCargoAndRig(false);
                }
            }
        }

        function finishPendingCtrlClick(e) {
            const gesture = _gearRt.pendingCtrlSelect;
            _gearRt.pendingCtrlSelect = null;
            controls.enabled = true;
            if (state.cameraFollow) state.cameraFollow.orbiting = false;
            if (!gesture) return;
            const gizmoHits = raycaster.intersectObjects(getInteractiveGizmos(), false);
            let gear = pickGearNearPointer(gesture.x1, gesture.y1, 48);
            if (!gear && gizmoHits.length) {
                if (gizmoHits[0].object.userData.dragType === 'lp') {
                    gear = { kind: 'shackle', role: null, index: gizmoHits[0].object.userData.lpIndex };
                } else if (gizmoHits[0].object.userData.dragType === 'hook') {
                    gear = { kind: 'hook', role: null, index: 0 };
                } else if (gizmoHits[0].object.userData.dragType === 'cog') {
                    gear = { kind: 'cargo', role: null, index: 0 };
                }
            }
            if (gear) {
                applyGearSelection(gear, e || { ctrlKey: true });
                document.body.style.cursor = 'default';
                return;
            }
            // Ctrl-click empty space → clear selection
            closeGearEditor();
            document.body.style.cursor = 'default';
            const status = document.getElementById('sim-status-text');
            if (status) {
                status.textContent = L(
                    'Selection cleared. Hold Ctrl to pick or drag a box; Shift+drag orbits the camera.',
                    'Đã bỏ chọn. Giữ Ctrl để chọn hoặc kéo khung; Shift+kéo xoay góc camera.'
                );
            }
        }

        function onPointerUp(e) {
            if (_gearRt.marqueeSelect) {
                // Ctrl+drag box replaces selection; empty box clears
                finishMarqueeSelect(false);
                if (state.cameraFollow) state.cameraFollow.orbiting = false;
                return;
            }
            if (_gearRt.pendingCtrlSelect) {
                // Sync ray to release point before single pick
                mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
                mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
                raycaster.setFromCamera(mouse, camera);
                _gearRt.pendingCtrlSelect.x1 = e.clientX;
                _gearRt.pendingCtrlSelect.y1 = e.clientY;
                finishPendingCtrlClick(e);
                return;
            }
            controls.enabled = true;
            if (dragTarget) {
                if (dragTarget.type === 'cog') {
                    state.xrayCargo = Boolean(dragTarget.prevXRay);
                    state._cogDragMode = null;
                    if (typeof applyXRayToCargo === 'function') applyXRayToCargo(activeCargoVisual || cargoRootGroup, state.xrayCargo);
                    if (typeof syncDisplayOptionsUI === 'function') syncDisplayOptionsUI();
                    if (typeof GFX !== 'undefined' && GFX.updateCogFaceProjections) {
                        GFX.updateCogFaceProjections(cogIndicatorGroup, { L: state.L, W: state.W, H: state.H, cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ, activeDrag: false });
                    }
                    rebuildCargoAndRig(false);
                    try { if (dragTarget.pointerId != null) renderer?.domElement?.releasePointerCapture?.(dragTarget.pointerId); } catch (_) { /* ignore */ }
                } else if (dragTarget.type === 'hook') {
                    // Releasing the mouse is a controlled hoist stop.  Do not
                    // let a target accumulated during a quick drag keep pulling
                    // the hook after the user has let go.
                    phy.hookTarget.copy(phy.hookPos);
                    phy.dragHookSpeed = 0;
                    phy.dragHookLoadCoupling = 0;
                }
                dragTarget = null;
                document.body.style.cursor = 'default';
                document.getElementById('sim-status-text').textContent = L(
                    'Hold Ctrl — circle picks a part, click or drag a box to select. Click empty space to clear. Shift+drag adjusts camera angle.',
                    'Giữ Ctrl — vòng tròn quét chi tiết, click hoặc kéo khung để chọn. Click chỗ trống để bỏ chọn. Shift+kéo chỉnh góc camera.'
                );
            }
        }

