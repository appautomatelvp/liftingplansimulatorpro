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
            const mktSolve = (CAE && CAE.solveMarketRiggingDimensions) || (typeof window !== 'undefined' && window.CAE && window.CAE.solveMarketRiggingDimensions);
            const getSpec = (CAE && CAE.getSlingPhysicalSpec) || (typeof window !== 'undefined' && window.CAE && window.CAE.getSlingPhysicalSpec);
            const gradeFor = (sel) => (sel === 'chain') ? 'g80' : ((sel === 'web' || sel === 'round_sling') ? 'poly' : 'iwrc_1960');
            const applyTypeDia = (rec, defSwl) => {
                rec.slingType = selectedType;
                rec.grade = gradeFor(selectedType);
                rec._manualDiaOverride = false;
                const swl = Number(rec.swlT) || defSwl;
                const mkt = mktSolve ? mktSolve({ slingType: selectedType, swlT: swl, grade: rec.grade, parts: rec.parts || 1 }) : null;
                if (mkt) { rec.diaMm = mkt.diaMm; rec.sf = mkt.sf; rec.mblT = mkt.mblT; }
                else if (getSpec) { const sp = getSpec(selectedType, swl); if (sp?.diaMm) rec.diaMm = (typeof evenMm === 'function') ? evenMm(sp.diaMm) : sp.diaMm; }
            };
            const legMkt = mktSolve ? mktSolve({ slingType: selectedType, swlT: state.wllPerLeg || 12, grade: gradeFor(selectedType) }) : null;
            const fbSpec = getSpec ? getSpec(selectedType, state.wllPerLeg || 12) : null;
            state.slingDiaMm = legMkt ? legMkt.diaMm : (fbSpec ? ((typeof evenMm === 'function') ? evenMm(fbSpec.diaMm) : fbSpec.diaMm) : state.slingDiaMm);

            if (state.gear) {
                (state.gear.uppers || []).forEach(u => applyTypeDia(u, Math.max(25, (state.wllPerLeg || 12) * 2)));
                (state.gear.legs || []).forEach(l => applyTypeDia(l, state.wllPerLeg || 12));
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
