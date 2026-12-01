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
                syncCoGSlidersFromState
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
            // 0. Spreader Beam Length Controls (Thanh kéo ngang Chiều dài Dầm)
            const inpBeamL = document.getElementById('inp-beamL');
            const numBeamL = document.getElementById('num-beamL');
            const onBeamLengthChange = (valRaw, source) => {
                if (state.beamType === 'container_spreader') return; // STS: ISO pitches only
                const val = parseFloat(valRaw);
                if (isNaN(val) || val <= 0) return;
                const minL = 1.0;
                const maxL = 30.0;
                const clampedVal = Math.min(maxL, Math.max(minL, val));

                if (source === 'slider' && numBeamL) numBeamL.value = clampedVal.toFixed(2);
                if (source === 'number' && inpBeamL) inpBeamL.value = clampedVal.toFixed(2);
                const vBeamL = document.getElementById('v-beamL');
                if (vBeamL) vBeamL.textContent = clampedVal.toFixed(2);

                const vBeamMass = document.getElementById('v-beam-mass');
                if (vBeamMass) {
                    const massKg = Math.round(400 + clampedVal * 55);
                    vBeamMass.textContent = `Tự trọng: ~${massKg} kg`;
                }

                if (!state.gear.members) state.gear.members = {};
                if (!state.gear.members.main) state.gear.members.main = { lengthM: null, aM: null, bM: null, swlT: null, massT: null };
                state.gear.members.main.lengthM = clampedVal;
                state.customBeamLengthMode = true;

                rebuildCargoAndRig(false);
                if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
                if (state.poseLock && typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
                syncSlingSlidersFromState();
                updateRiggingBOMUI();
            };

            if (inpBeamL) inpBeamL.addEventListener('input', e => onBeamLengthChange(e.target.value, 'slider'));
            if (numBeamL) numBeamL.addEventListener('input', e => onBeamLengthChange(e.target.value, 'number'));

            document.querySelectorAll('.btn-step-beam').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (state.beamType === 'container_spreader') return;
                    const delta = parseFloat(btn.dataset.delta || 0);
                    const cur = parseFloat(numBeamL ? numBeamL.value : (inpBeamL ? inpBeamL.value : 12.2));
                    const next = Math.max(1.0, +(cur + delta).toFixed(2));
                    onBeamLengthChange(next, 'number');
                });
            });

            document.querySelectorAll('.btn-preset-beam').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (state.beamType === 'container_spreader') return;
                    const val = parseFloat(btn.dataset.val);
                    if (!isNaN(val)) onBeamLengthChange(val, 'number');
                });
            });

            document.querySelectorAll('.btn-sts-size').forEach(btn => {
                btn.addEventListener('click', () => {
                    const ft = parseInt(btn.dataset.stsFt, 10);
                    if (!ft) return;
                    // Cable / unlinked → spreader only. Linked direct → also match container ISO.
                    const skipCargo = state.stsSizeLinked === false
                        || (state.stsAttachMode || 'direct') === 'cable';
                    applyStsSpreaderSize(ft, { skipCargo });
                });
            });
            document.querySelectorAll('.btn-sts-attach').forEach(btn => {
                btn.addEventListener('click', () => {
                    applyStsAttachMode(btn.dataset.stsAttach || 'direct');
                });
            });
            document.querySelectorAll('.btn-lb-top').forEach(btn => {
                btn.addEventListener('click', () => applyLiftingBeamModes({ topMode: btn.dataset.lbTop }));
            });
            document.querySelectorAll('.btn-lb-bot').forEach(btn => {
                btn.addEventListener('click', () => applyLiftingBeamModes({ bottomMode: btn.dataset.lbBot }));
            });
            const chkTwin = document.getElementById('chk-sts-twin');
            if (chkTwin) {
                chkTwin.addEventListener('change', () => {
                    applyStsSpreaderSize(chkTwin.checked ? 'twin' : (state.stsSizeFt || 40));
                });
            }
            const chkLink = document.getElementById('chk-sts-size-linked');
            if (chkLink) {
                chkLink.addEventListener('change', () => {
                    state.stsSizeLinked = !!chkLink.checked;
                    updateStsBeamDimUI();
                    const status = document.getElementById('sim-status-text');
                    if (status) {
                        status.textContent = state.stsSizeLinked
                            ? 'Đồng bộ: đổi ngáng ↔ container cùng cỡ ISO.'
                            : 'Tách độc lập: chỉnh ngáng hoặc container riêng, cái kia giữ nguyên.';
                    }
                });
            }

            const btnBeamAutoFit = document.getElementById('btn-beam-auto-fit');
            if (btnBeamAutoFit) {
                btnBeamAutoFit.addEventListener('click', () => {
                    if (state.beamType === 'container_spreader') return;
                    if (state.gear && state.gear.members && state.gear.members.main) {
                        state.gear.members.main.lengthM = null; // restore auto-fit to cargo width/span
                    }
                    state.customBeamLengthMode = false;
                    if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
                    rebuildCargoAndRig(false);
                    syncSlingSlidersFromState();
                    updateRiggingBOMUI();
                });
            }

            // 1. Upper Bridle Controls (Móc ➔ Dầm)
            const inpUpper = document.getElementById('inp-upperL');
            const numUpper = document.getElementById('num-upperL');
            const inpUpperAngle = document.getElementById('inp-upper-angle');
            const lblUpperAngleVal = document.getElementById('lbl-upper-angle-val');

            const onUpperChange = (valDisplay, source) => {
                const val = parseFloat(valDisplay);
                if (isNaN(val) || val <= 0) return;
                const minUpperDisp = toDisplayLen(0.35);
                const maxUpperDisp = toDisplayLen(50.0);
                const clampedVal = Math.min(maxUpperDisp, Math.max(minUpperDisp, val));

                if (source === 'slider' && numUpper) numUpper.value = clampedVal.toFixed(2);
                if (source === 'number' && inpUpper) inpUpper.value = clampedVal.toFixed(2);
                if (source === 'angle') {
                    if (numUpper) numUpper.value = clampedVal.toFixed(2);
                    if (inpUpper) inpUpper.value = clampedVal.toFixed(2);
                }
                const vUpper = document.getElementById('v-upperL');
                if (vUpper) vUpper.textContent = clampedVal.toFixed(2);

                const mVal = fromInputLen(clampedVal);
                state.upperSlingLength = mVal;
                state.slingLength = mVal;
                state.slingUserSet = true;
                markCableAdjustMode();
                if (state.heldCableL0) state.heldCableL0.upper = [];

                // Cập nhật đồng bộ tức thì cho TẤT CẢ các sợi cáp Tầng 1 (L1-1, L1-2, L1-3, L1-4)
                if (state.gear && state.gear.uppers) {
                    state.gear.uppers.forEach(u => {
                        if (u) {
                            u.lengthM = mVal;
                            u.userSet = true;
                        }
                    });
                }

                // Cập nhật góc tính toán β, α, LAF
                const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
                const horizU = spec ? spec.horizU : Math.max(0.5, (state.L || 6.0) / 4);
                const cosBeta = THREE.MathUtils.clamp(horizU / mVal, 0.01, 0.999);
                const betaDeg = Math.acos(cosBeta) * 180 / Math.PI;
                const alphaDeg = 90 - betaDeg;
                const sinBeta = Math.sin(betaDeg * Math.PI / 180);
                const laf = sinBeta > 0.01 ? (1 / sinBeta) : 1.0;

                if (source !== 'angle' && inpUpperAngle) {
                    inpUpperAngle.value = betaDeg.toFixed(1);
                }
                if (lblUpperAngleVal) lblUpperAngleVal.textContent = betaDeg.toFixed(1);
                const vBetaTxt = document.getElementById('v-upper-beta-txt');
                if (vBetaTxt) vBetaTxt.textContent = `${betaDeg.toFixed(1)}°`;
                const vAlphaTxt = document.getElementById('v-upper-alpha-txt');
                if (vAlphaTxt) vAlphaTxt.textContent = `${alphaDeg.toFixed(1)}°`;
                const vLafTxt = document.getElementById('v-upper-laf-txt');
                if (vLafTxt) vLafTxt.textContent = laf.toFixed(3);
                const lblUpperLenIndicator = document.getElementById('lbl-upper-len-indicator');
                if (lblUpperLenIndicator) lblUpperLenIndicator.textContent = `${clampedVal.toFixed(2)} m`;

                const inpSlingL = document.getElementById('inp-slingL');
                const vSlingL = document.getElementById('v-slingL');
                if (inpSlingL) inpSlingL.value = mVal;
                if (vSlingL) vSlingL.textContent = mVal.toFixed(1);

                const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling' && s.role === 'upper') : null;
                if (sel) {
                    const inpSel = document.getElementById('inp-selectedL');
                    const numSel = document.getElementById('num-selectedL');
                    if (inpSel) inpSel.value = clampedVal.toFixed(2);
                    if (numSel) numSel.value = clampedVal.toFixed(2);
                }
                if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
                rebuildCargoAndRig(false);
                syncCableControlsSelection();
                updateRiggingBOMUI();
            };
            if (inpUpper) inpUpper.addEventListener('input', e => onUpperChange(e.target.value, 'slider'));
            if (numUpper) numUpper.addEventListener('input', e => onUpperChange(e.target.value, 'number'));

            // Tier 1 Angle Slider: kéo góc tự động cập nhật độ dài L1
            const onUpperAngleChange = (betaDegVal) => {
                let beta = parseFloat(betaDegVal);
                if (isNaN(beta)) return;
                // Working pull band: even-friendly integers 40–55° from horizontal
                beta = Math.round(THREE.MathUtils.clamp(beta, 40, 55));
                const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
                const horizU = spec ? spec.horizU : Math.max(0.5, (state.L || 6.0) / 4);
                const rad = beta * Math.PI / 180;
                const cosBeta = Math.cos(rad);
                if (cosBeta <= 0.01) return;
                const newLengthM = horizU / cosBeta;
                if (inpUpperAngle) inpUpperAngle.value = beta;
                if (lblUpperAngleVal) lblUpperAngleVal.textContent = String(beta);
                onUpperChange(toDisplayLen(newLengthM), 'angle');
            };
            if (inpUpperAngle) inpUpperAngle.addEventListener('input', e => onUpperAngleChange(e.target.value));

            document.querySelectorAll('.btn-preset-upper-angle').forEach(btn => {
                btn.addEventListener('click', () => {
                    const ang = parseFloat(btn.dataset.angle);
                    if (!isNaN(ang)) onUpperAngleChange(ang);
                });
            });

            // 2. Lower Legs Controls (Dầm ➔ Hàng)
            const inpLower = document.getElementById('inp-lowerL');
            const numLower = document.getElementById('num-lowerL');
            const onLowerChange = (valDisplay, source) => {
                const val = parseFloat(valDisplay);
                if (isNaN(val) || val <= 0) return;
                const minLowerDisp = toDisplayLen(0.35);
                const maxLowerDisp = toDisplayLen(50.0);
                const clampedVal = Math.min(maxLowerDisp, Math.max(minLowerDisp, val));

                if (source === 'slider' && numLower) numLower.value = clampedVal.toFixed(2);
                if (source === 'number' && inpLower) inpLower.value = clampedVal.toFixed(2);
                const vLower = document.getElementById('v-lowerL');
                if (vLower) vLower.textContent = clampedVal.toFixed(2);
                const lblLowerLenIndicator = document.getElementById('lbl-lower-len-indicator');
                if (lblLowerLenIndicator) lblLowerLenIndicator.textContent = `${clampedVal.toFixed(2)} m`;

                const mVal = fromInputLen(clampedVal);
                state.lowerSlingLength = mVal;
                state.slingUserSet = true;
                markCableAdjustMode();
                if (state.heldCableL0) state.heldCableL0.leg = [];

                // Cập nhật đồng bộ tức thì cho TẤT CẢ các sợi cáp Tầng 2 (L2-1, L2-2, L2-3, L2-4)
                if (state.gear && state.gear.legs) {
                    state.gear.legs.forEach(l => {
                        if (l) {
                            l.lengthM = mVal;
                            l.userSet = true;
                        }
                    });
                }

                const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling' && s.role === 'leg') : null;
                if (sel) {
                    const inpSel = document.getElementById('inp-selectedL');
                    const numSel = document.getElementById('num-selectedL');
                    if (inpSel) inpSel.value = clampedVal.toFixed(2);
                    if (numSel) numSel.value = clampedVal.toFixed(2);
                }
                if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
                rebuildCargoAndRig(false);
                syncCableControlsSelection();
                updateRiggingBOMUI();
            };
            if (inpLower) inpLower.addEventListener('input', e => onLowerChange(e.target.value, 'slider'));
            if (numLower) numLower.addEventListener('input', e => onLowerChange(e.target.value, 'number'));

            // 3. Selected Single Cable Controls
            const inpSel = document.getElementById('inp-selectedL');
            const numSel = document.getElementById('num-selectedL');
            const onSelectedChange = (valDisplay, source) => {
                const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling') : null;
                if (!sel) return;
                const rec = (typeof gearRecord === 'function') ? gearRecord(sel) : null;
                if (!rec) return;

                const val = parseFloat(valDisplay);
                if (isNaN(val) || val <= 0) return;

                const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
                let minDisp = 0.3;
                let maxDisp = 35.0;
                if (spec) {
                    if (sel.role === 'upper') {
                        minDisp = toDisplayLen(spec.minUpper);
                        maxDisp = toDisplayLen(spec.maxUpper);
                    } else if (sel.role === 'leg') {
                        minDisp = toDisplayLen(spec.minLower);
                        maxDisp = toDisplayLen(spec.maxLower);
                    } else if (sel.role === 'hanger') {
                        minDisp = toDisplayLen(spec.minHanger || 0.5);
                        maxDisp = toDisplayLen(spec.maxHanger || 12);
                    }
                }
                const clampedVal = Math.min(maxDisp, Math.max(minDisp, val));

                if (source === 'slider' && numSel) numSel.value = clampedVal.toFixed(2);
                if (source === 'number' && inpSel) inpSel.value = clampedVal.toFixed(2);

                const lenM = fromInputLen(clampedVal);
                const matchingSlings = (state.gear && state.gear.selection)
                    ? state.gear.selection.filter(s => s.kind === 'sling' && s.role === sel.role)
                    : [sel];
                (matchingSlings.length ? matchingSlings : [sel]).forEach(s => {
                    const r = (typeof gearRecord === 'function') ? gearRecord(s) : null;
                    if (r) {
                        r.lengthM = lenM;
                        r.userSet = true;
                        r._nhomAutoLen = false;
                        r._manualLengthOverride = true;
                    }
                    if (state.heldCableL0 && s.role && state.heldCableL0[s.role]) {
                        state.heldCableL0[s.role][s.index] = null;
                    }
                });
                state.slingUserSet = true;

                if (sel.role === 'upper') {
                    state.upperSlingLength = lenM;
                } else if (sel.role === 'leg') {
                    state.lowerSlingLength = lenM;
                } else if (sel.role === 'hanger') {
                    state.hangerSlingLength = lenM;
                    if (state.gear && state.gear.hangers) {
                        state.gear.hangers.forEach(h => {
                            if (h) { h.lengthM = lenM; h.userSet = true; h._manualLengthOverride = true; }
                        });
                    }
                }
                markCableAdjustMode();

                if (typeof syncCableRest === 'function') syncCableRest(false);
                if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
                rebuildCargoAndRig(false);
                if (typeof renderGearFields === 'function') renderGearFields();
                syncSlingSlidersFromState();
            };
            if (inpSel) inpSel.addEventListener('input', e => onSelectedChange(e.target.value, 'slider'));
            if (numSel) numSel.addEventListener('input', e => onSelectedChange(e.target.value, 'number'));

            // Mid-tier hanger controls (cascaded / truss 3-level)
            const inpHanger = document.getElementById('inp-hangerL');
            const numHanger = document.getElementById('num-hangerL');
            const onHangerChange = (valDisplay, source) => {
                const val = parseFloat(valDisplay);
                if (isNaN(val) || val <= 0) return;
                const minH = toDisplayLen(0.5);
                const maxH = toDisplayLen(20.0);
                const clampedVal = Math.min(maxH, Math.max(minH, val));
                if (source === 'slider' && numHanger) numHanger.value = clampedVal.toFixed(2);
                if (source === 'number' && inpHanger) inpHanger.value = clampedVal.toFixed(2);
                const vHanger = document.getElementById('v-hangerL');
                if (vHanger) vHanger.textContent = clampedVal.toFixed(2);
                const lblH = document.getElementById('lbl-hanger-len-indicator');
                if (lblH) lblH.textContent = `${clampedVal.toFixed(2)} m`;

                const mVal = fromInputLen(clampedVal);
                state.hangerSlingLength = mVal;
                state.slingUserSet = true;
                markCableAdjustMode();
                if (state.heldCableL0) state.heldCableL0.hanger = [];
                if (state.gear && state.gear.hangers) {
                    state.gear.hangers.forEach(h => {
                        if (h) { h.lengthM = mVal; h.userSet = true; }
                    });
                }
                if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
                rebuildCargoAndRig(false);
                syncCableControlsSelection();
                updateRiggingBOMUI();
            };
            if (inpHanger) inpHanger.addEventListener('input', e => onHangerChange(e.target.value, 'slider'));
            if (numHanger) numHanger.addEventListener('input', e => onHangerChange(e.target.value, 'number'));
            document.querySelectorAll('.btn-step-hanger').forEach(btn => {
                btn.addEventListener('click', () => {
                    const delta = parseFloat(btn.dataset.delta || 0);
                    const cur = parseFloat(numHanger ? numHanger.value : (inpHanger ? inpHanger.value : state.hangerSlingLength));
                    onHangerChange(Math.max(0.5, +(cur + delta).toFixed(2)), 'number');
                });
            });
            document.querySelectorAll('.btn-preset-hanger').forEach(btn => {
                btn.addEventListener('click', () => {
                    const val = parseFloat(btn.dataset.val);
                    if (!isNaN(val)) onHangerChange(val, 'number');
                });
            });

            const btnCableAutoBal = document.getElementById('btn-cable-auto-balance');
            if (btnCableAutoBal) {
                btnCableAutoBal.addEventListener('click', () => {
                    autoLevelTurnbuckles();
                });
            }

            // Step & Preset Buttons for Tier 1
            document.querySelectorAll('.btn-step-tier1').forEach(btn => {
                btn.addEventListener('click', () => {
                    const delta = parseFloat(btn.dataset.delta || 0);
                    const cur = parseFloat(numUpper ? numUpper.value : (inpUpper ? inpUpper.value : state.upperSlingLength));
                    const next = Math.max(0.5, +(cur + delta).toFixed(2));
                    onUpperChange(next, 'number');
                });
            });
            document.querySelectorAll('.btn-preset-tier1').forEach(btn => {
                btn.addEventListener('click', () => {
                    const val = parseFloat(btn.dataset.val);
                    if (!isNaN(val)) onUpperChange(val, 'number');
                });
            });

            // Step & Preset Buttons for Tier 2
            document.querySelectorAll('.btn-step-tier2').forEach(btn => {
                btn.addEventListener('click', () => {
                    const delta = parseFloat(btn.dataset.delta || 0);
                    const cur = parseFloat(numLower ? numLower.value : (inpLower ? inpLower.value : state.lowerSlingLength));
                    const next = Math.max(0.3, +(cur + delta).toFixed(2));
                    onLowerChange(next, 'number');
                });
            });
            document.querySelectorAll('.btn-preset-tier2').forEach(btn => {
                btn.addEventListener('click', () => {
                    const val = parseFloat(btn.dataset.val);
                    if (!isNaN(val)) onLowerChange(val, 'number');
                });
            });

            // Step Buttons for Selected Cable
            document.querySelectorAll('.btn-step-selected').forEach(btn => {
                btn.addEventListener('click', () => {
                    const delta = parseFloat(btn.dataset.delta || 0);
                    const cur = parseFloat(numSel ? numSel.value : (inpSel ? inpSel.value : 3.8));
                    const next = Math.max(0.3, +(cur + delta).toFixed(2));
                    onSelectedChange(next, 'number');
                });
            });

            // 4. Quick Actions for Selected Cable
            const btnSyncTier = document.getElementById('btn-sync-to-tier');
            if (btnSyncTier) {
                btnSyncTier.addEventListener('click', () => {
                    const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling') : null;
                    if (!sel) return;
                    const rec = (typeof gearRecord === 'function') ? gearRecord(sel) : null;
                    if (!rec || rec.lengthM == null) return;

                    const targetLenM = rec.lengthM;
                    if (sel.role === 'upper') {
                        state.upperSlingLength = targetLenM;
                        state.slingLength = targetLenM;
                        (state.gear.uppers || []).forEach(u => { u.lengthM = null; u.userSet = false; });
                    } else if (sel.role === 'leg') {
                        state.lowerSlingLength = targetLenM;
                        (state.gear.legs || []).forEach(l => { l.lengthM = null; l.userSet = false; });
                    } else if (sel.role === 'hanger') {
                        state.hangerSlingLength = targetLenM;
                        (state.gear.hangers || []).forEach(h => { h.lengthM = null; h.userSet = false; });
                    }
                    state.slingUserSet = true;
                    markCableAdjustMode();
                    if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
                    syncSlingSlidersFromState();
                    rebuildCargoAndRig(false);
                });
            }

            const btnResetAuto = document.getElementById('btn-reset-to-auto');
            if (btnResetAuto) {
                btnResetAuto.addEventListener('click', () => {
                    const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling') : null;
                    if (!sel) return;
                    const rec = (typeof gearRecord === 'function') ? gearRecord(sel) : null;
                    if (rec) {
                        rec.lengthM = null;
                        rec.userSet = false;
                    }
                    if (sel.role === 'upper') {
                        state.upperSlingLength = null;
                    } else if (sel.role === 'leg') {
                        state.lowerSlingLength = null;
                    } else if (sel.role === 'hanger') {
                        state.hangerSlingLength = null;
                    }
                    state.slingUserSet = false;
                    if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
                    if (typeof syncCableRest === 'function') syncCableRest(false);
                    syncSlingSlidersFromState();
                    rebuildCargoAndRig(false);
                    if (typeof renderGearFields === 'function') renderGearFields();
                });
            }

            const btnClearSel = document.getElementById('btn-clear-cable-selection');
            if (btnClearSel) {
                btnClearSel.addEventListener('click', () => {
                    if (state.gear && state.gear.selection) {
                        state.gear.selection = state.gear.selection.filter(s => s.kind !== 'sling');
                    }
                    syncCableControlsSelection();
                    if (typeof updateGearSelectionRings === 'function') updateGearSelectionRings();
                    if (typeof renderGearFields === 'function') renderGearFields();
                });
            }

            // 5. WLL / SWL Controls
            const inpWll = document.getElementById('inp-wll');
            const numWll = document.getElementById('num-wll');
            const onWllChange = (valRaw, source) => {
                const val = parseFloat(valRaw);
                if (isNaN(val) || val <= 0) return;

                if (source === 'slider' && numWll) numWll.value = val.toFixed(1);
                if (source === 'number' && inpWll) inpWll.value = val.toFixed(1);
                const vWll = document.getElementById('v-wll');
                if (vWll) vWll.textContent = val.toFixed(1);

                state.wllPerLeg = val;
                if (!state._manualSlingDia) {
                    const getSpec = (typeof CAE !== 'undefined' && CAE.getSlingPhysicalSpec)
                        || (typeof window !== 'undefined' && window.CAE && window.CAE.getSlingPhysicalSpec);
                    if (getSpec) {
                        const spec = getSpec(state.slingType || 'wire', val);
                        state.slingDiaMm = spec.diaMm;
                        if (state.gear) {
                            (state.gear.uppers || []).forEach(u => { u.diaMm = spec.diaMm; });
                            (state.gear.legs || []).forEach(l => { l.diaMm = spec.diaMm; });
                        }
                    }
                }
                computeRiggingMassBreakdown();
                syncSlingSlidersFromState();
                updateRiggingBOMUI();
            };
            if (inpWll) inpWll.addEventListener('input', e => onWllChange(e.target.value, 'slider'));
            if (numWll) numWll.addEventListener('input', e => onWllChange(e.target.value, 'number'));

            // 5.1. Sling Diameter / Width Controls
            const inpSlingDia = document.getElementById('inp-sling-dia');
            const numSlingDia = document.getElementById('num-sling-dia');
            const btnAutoSlingDia = document.getElementById('btn-auto-sling-dia');
            const onSlingDiaChange = (valRaw, source) => {
                const val = parseFloat(valRaw);
                if (isNaN(val) || val <= 0) return;
                state._manualSlingDia = true;
                state.slingDiaMm = val;
                if (source === 'slider' && numSlingDia) numSlingDia.value = val;
                if (source === 'number' && inpSlingDia) inpSlingDia.value = val;
                if (state.gear) {
                    (state.gear.uppers || []).forEach(u => { u.diaMm = val; });
                    (state.gear.legs || []).forEach(l => { l.diaMm = val; });
                }
                computeRiggingMassBreakdown();
                syncSlingSlidersFromState();
                updateRiggingBOMUI();
            };
            if (inpSlingDia) inpSlingDia.addEventListener('input', e => onSlingDiaChange(e.target.value, 'slider'));
            if (numSlingDia) numSlingDia.addEventListener('input', e => onSlingDiaChange(e.target.value, 'number'));
            if (btnAutoSlingDia) {
                btnAutoSlingDia.addEventListener('click', () => {
                    state._manualSlingDia = false;
                    state.slingDiaMm = null;
                    const getSpec = (typeof CAE !== 'undefined' && CAE.getSlingPhysicalSpec)
                        || (typeof window !== 'undefined' && window.CAE && window.CAE.getSlingPhysicalSpec);
                    if (getSpec) {
                        const spec = getSpec(state.slingType || 'wire', state.wllPerLeg || 15.0);
                        state.slingDiaMm = spec.diaMm;
                        if (state.gear) {
                            (state.gear.uppers || []).forEach(u => { u.diaMm = spec.diaMm; });
                            (state.gear.legs || []).forEach(l => { l.diaMm = spec.diaMm; });
                        }
                    }
                    computeRiggingMassBreakdown();
                    syncSlingSlidersFromState();
                    updateRiggingBOMUI();
                });
            }

            // 6. Metric ⇄ Imperial Unit System Switcher
            const toggleUnitSystem = () => {
                state.unitSystem = state.unitSystem === 'imperial' ? 'metric' : 'imperial';
                syncSlingSlidersFromState();
                if (typeof renderGearFields === 'function') renderGearFields();

                const status = document.getElementById('sim-status-text');
                if (status) {
                    status.textContent = state.unitSystem === 'imperial'
                        ? (state.lang === 'en' ? '📐 Unit switched to Imperial (feet / inches).' : '📐 Đã chuyển sang Hệ đo Feet (ft) & Inch.')
                        : (state.lang === 'en' ? '📏 Unit switched to Metric (meters / mm).' : '📏 Đã chuyển sang Hệ đo Mét (m) & Milimét.');
                }
            };
            const btnUnitHeader = document.getElementById('btn-unit-toggle');
            if (btnUnitHeader) btnUnitHeader.addEventListener('click', toggleUnitSystem);
            const btnUnitPanel = document.getElementById('btn-unit-toggle-panel');
            if (btnUnitPanel) btnUnitPanel.addEventListener('click', toggleUnitSystem);

            // 7. Safety Presets (ASME B30.9 Minimum Safe vs Absolute Safe)
            const btnRigMinSafe = document.getElementById('btn-rig-min-safe');
            if (btnRigMinSafe) btnRigMinSafe.addEventListener('click', applyMinSafeRiggingPreset);
            const btnRigIdealSafe = document.getElementById('btn-rig-ideal-safe');
            if (btnRigIdealSafe) btnRigIdealSafe.addEventListener('click', applyAbsoluteSafeRiggingPreset);
        }

