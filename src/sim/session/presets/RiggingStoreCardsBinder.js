// @purpose: Gắn sự kiện chọn thẻ Dầm ngáng (Spreader/H-Beam/STS), chủng loại Cáp treo và Phụ kiện Ma ní/Móc
export function bindRiggingStoreCards(deps) {
    const {
        CAE, state, clearSlingLengthOverridesForBeamChange, applyStsSpreaderSize,
        autoSizeGearForLoad, updateStsBeamDimUI, applyPullAnglePreset, getRigSpec,
        rebuildSpreaderVisuals, resetToInitialPreLiftState, syncHookToRigTaut,
        syncSlingSlidersFromState, updateRiggingBOMUI, evenMm,
        computeRiggingMassBreakdown, rebuildCargoAndRig
    } = deps;

    const beamCards = document.querySelectorAll('#beam-store .card-btn');
    beamCards.forEach(card => {
        card.addEventListener('click', () => {
            const nextType = card.dataset.beam;
            if (!nextType || nextType === state.beamType) {
                beamCards.forEach(c => c.classList.toggle('active', c.dataset.beam === nextType));
                return;
            }
            beamCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');

            if (typeof clearSlingLengthOverridesForBeamChange === 'function') {
                clearSlingLengthOverridesForBeamChange();
            } else {
                state.slingUserSet = false;
                state.upperSlingLength = null;
                state.lowerSlingLength = null;
                state.holdCableLength = false;
                state.heldCableL0 = null;
                state.legDeltaL = [0, 0, 0, 0, 0, 0, 0, 0];
            }

            if (state.beamType === 'container_spreader' && nextType !== 'container_spreader') {
                state.hookSwivelEnabled = true;
                state.customBeamLengthMode = false;
            }

            state.beamType = nextType;

            if (state.beamType === 'container_spreader') {
                state.slingType = 'wire';
                applyStsSpreaderSize(state.stsTwinLift ? 'twin' : (state.stsSizeFt || 40));
                document.querySelectorAll('#beam-store .card-btn').forEach(c => {
                    c.classList.toggle('active', c.dataset.beam === 'container_spreader');
                });
                if (typeof autoSizeGearForLoad === 'function') {
                    autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
                }
                return;
            }

            if (typeof updateStsBeamDimUI === 'function') updateStsBeamDimUI();
            if (typeof autoSizeGearForLoad === 'function') {
                autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
            }
            if (typeof applyPullAnglePreset === 'function') applyPullAnglePreset(50);
            if (state.beamType !== 'none' && state.lowerSlingLength == null) {
                const specNew = (typeof getRigSpec === 'function') ? getRigSpec() : null;
                const recL = (specNew && specNew.recLower) || 2.0;
                state.lowerSlingLength = recL;
                if (state.gear && state.gear.legs) {
                    state.gear.legs.forEach(l => {
                        if (l) { l.lengthM = recL; l.userSet = true; }
                    });
                }
            }

            rebuildSpreaderVisuals();
            if (typeof resetToInitialPreLiftState === 'function') {
                resetToInitialPreLiftState();
            } else if (typeof syncHookToRigTaut === 'function') {
                syncHookToRigTaut();
            }
            syncSlingSlidersFromState();
            if (typeof updateRiggingBOMUI === 'function') updateRiggingBOMUI();
            document.querySelectorAll('#beam-store .card-btn').forEach(c => {
                c.classList.toggle('active', c.dataset.beam === state.beamType);
            });
        });
    });

    const slingCards = document.querySelectorAll('#sling-store .card-btn');
    slingCards.forEach(card => {
        card.addEventListener('click', () => {
            slingCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            const selectedType = card.dataset.sling;
            state.slingType = selectedType;

            if (selectedType === 'wire' || selectedType === 'grommet') {
                state.slingMaterialType = 'wire';
            } else if (selectedType === 'chain') {
                state.slingMaterialType = 'chain';
            } else if (selectedType === 'web' || selectedType === 'round_sling') {
                state.slingMaterialType = 'poly';
            }
            const selMat = document.getElementById('sel-sling-material');
            if (selMat) selMat.value = state.slingMaterialType;

            if (typeof autoSizeGearForLoad === 'function') {
                autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
            }
            const getSpec = (CAE && CAE.getSlingPhysicalSpec)
                || (typeof window !== 'undefined' && window.CAE && window.CAE.getSlingPhysicalSpec);
            const spec = getSpec ? getSpec(selectedType, state.wllPerLeg || 16) : null;
            if (spec) {
                state.slingDiaMm = (typeof evenMm === 'function') ? evenMm(spec.diaMm) : spec.diaMm;
            }

            if (state.gear) {
                (state.gear.uppers || []).forEach(u => {
                    u.slingType = selectedType;
                    if (spec) u.diaMm = state.slingDiaMm || spec.diaMm;
                    u.grade = (selectedType === 'chain') ? 'g80' : ((selectedType === 'web' || selectedType === 'round_sling') ? 'poly' : 'iwrc');
                });
                (state.gear.legs || []).forEach(l => {
                    l.slingType = selectedType;
                    if (spec) l.diaMm = state.slingDiaMm || spec.diaMm;
                    l.grade = (selectedType === 'chain') ? 'g80' : ((selectedType === 'web' || selectedType === 'round_sling') ? 'poly' : 'iwrc');
                });
            }

            computeRiggingMassBreakdown();
            syncSlingSlidersFromState();
            updateRiggingBOMUI();
            rebuildCargoAndRig(false);
            rebuildSpreaderVisuals();
        });
    });

    const hwCards = document.querySelectorAll('#hw-store .card-btn');
    hwCards.forEach(card => {
        card.addEventListener('click', () => {
            hwCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            state.hwType = card.dataset.hw;
            rebuildCargoAndRig(false);
        });
    });
}
