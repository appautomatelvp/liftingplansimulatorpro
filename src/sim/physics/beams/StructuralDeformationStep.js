// @purpose: Tính độ võng uốn Euler-Bernoulli và góc xoắn Saint-Venant cho dầm ngáng và sàn thép kiện hàng

import { cableIsBroken } from './HookTautSyncAndStateHelpers.js';

export function stepStructuralDeformation(frameDt, deps) {
    const { state, phy, CAE, cargoRootGroup } = deps;
    if (!phy.structuralDeformation) {
        phy.structuralDeformation = {
            cargoDeflectionMm: 0,
            cargoTwistDeg: 0,
            beamDeflectionMm: 0,
            beamTwistDeg: 0,
            spreaderAmplification: 1.0,
            eccentricTorqueNm: 0
        };
    }
    const StructClass = (CAE && CAE.DeformableSteelStructure)
        || (typeof globalThis !== 'undefined' && globalThis.CAE && globalThis.CAE.DeformableSteelStructure)
        || (typeof window !== 'undefined' && window.CAE && window.CAE.DeformableSteelStructure);

    const visScale = (state && typeof state.visualExaggerationScale === 'number')
        ? state.visualExaggerationScale
        : 5.0;

    let targetCargoDeflectionMm = 0;
    let targetCargoTwistDeg = 0;
    let targetBeamDeflectionMm = 0;
    let targetBeamTwistDeg = 0;
    let targetSpreaderAmp = 1.0;
    let targetTorqueNm = 0;

    const airborne = !state.poseLock && (phy.groundClearance || 0) > 0.05;
    const cargoMassKg = Math.max(80, (phy.effectiveCargoWeightT != null ? phy.effectiveCargoWeightT : state.weight) * 1000);
    const totalCargoWeightN = cargoMassKg * 9.81;

    // 1. BEAM DEFORMATION
    if (phy.beams && phy.beams.length && state.beamType !== 'none') {
        const topBeam = phy.beams[0];
        const beamL = Math.max(1.0, topBeam.len || (state.beamLength || 6.0));
        const swlRef = Math.max(10, (state.gear?.beam?.swlT) || topBeam.swl || 30);
        const I_beam = Math.max(8.5e-4, beamL * beamL * swlRef * 4.5e-7);
        const J_beam = I_beam * 0.45;
        const P_compressionN = Math.max(0, (phy.beamCompression || 0) * 1000 * 9.81);

        let beamVerticalLoadN = 0;
        let beamLeftTensionN = 0;
        let beamRightTensionN = 0;
        (phy.cables || []).forEach(c => {
            if (c.role === 'leg' && c.tensionT > 0.01 && !cableIsBroken(c, state)) {
                const tN = c.tensionT * 1000 * 9.81;
                beamVerticalLoadN += tN;
                if (c.index % 2 === 0) beamLeftTensionN += tN;
                else beamRightTensionN += tN;
            }
        });

        if (airborne && beamVerticalLoadN < 100) {
            beamVerticalLoadN = totalCargoWeightN;
        }

        const beamTorqueNm = Math.abs(beamLeftTensionN - beamRightTensionN) * (beamL * 0.25);

        if (StructClass) {
            const beamStruct = new StructClass(beamL, I_beam, J_beam, 200, 79.3);
            const beamState = beamStruct.computeDeformationState(beamVerticalLoadN, P_compressionN, beamTorqueNm);
            targetBeamDeflectionMm = beamState.maxBendingDeflectionMm;
            targetBeamTwistDeg = beamState.maxTorsionalTwistDeg;
            targetSpreaderAmp = beamState.amplificationFactor;

            const isFrameCad = state.beamType === 'spreader' || state.beamType === 'container_spreader' || state.beamType === 'hbeam';
            const canWarpBeam = state.beamType !== 'none' && state.beamType !== 'basket' && Boolean(topBeam.group);
            if (topBeam.group && typeof beamStruct.applyMeshDeformation === 'function') {
                if (canWarpBeam && airborne) {
                    beamStruct.applyMeshDeformation(
                        topBeam.group,
                        beamVerticalLoadN,
                        P_compressionN,
                        beamTorqueNm,
                        isFrameCad ? Math.min(1.0, visScale * 0.25) : Math.min(3.0, visScale),
                        topBeam.axis === 'z' ? 'z' : 'x'
                    );
                } else {
                    beamStruct.applyMeshDeformation(
                        topBeam.group, 0, 0, 0, 1.0,
                        topBeam.axis === 'z' ? 'z' : 'x'
                    );
                }
            }
        }
    }

    // 2. CARGO DEFORMATION — only long steel decks (flat rack / platform).
    const cargoL = Math.max(1.0, state.L || 12.0);
    const I_cargo = 2.5e-4;
    const J_cargo = 1.0e-4;
    const cargoFlexTypes = { flatrack: 1, platform: 1 };
    const cargoCanFlex = !!cargoFlexTypes[state.cargoType];

    if (airborne && cargoCanFlex) {
        const F_cargoN = totalCargoWeightN;
        const cogEccentricityM = Math.hypot(state.cogZ || 0, (state.cogX || 0) * 0.5);
        targetTorqueNm = totalCargoWeightN * cogEccentricityM;

        if (StructClass) {
            const cargoStruct = new StructClass(cargoL, I_cargo, J_cargo, 200, 79.3);
            const cargoState = cargoStruct.computeDeformationState(F_cargoN, 0, targetTorqueNm);
            targetCargoDeflectionMm = cargoState.maxBendingDeflectionMm;
            targetCargoTwistDeg = cargoState.maxTorsionalTwistDeg;
            const deck = cargoRootGroup
                ? (cargoRootGroup.getObjectByName('flatRackDeck')
                    || cargoRootGroup.getObjectByName('FlatRack_Deck')
                    || cargoRootGroup.getObjectByName('platformDeck'))
                : null;
            if (deck && typeof cargoStruct.applyMeshDeformation === 'function') {
                cargoStruct.applyMeshDeformation(
                    deck, F_cargoN, 0, targetTorqueNm, Math.min(6, visScale), 'x'
                );
            }
        }
    } else if (StructClass && cargoRootGroup) {
        const deck = cargoRootGroup.getObjectByName('flatRackDeck')
            || cargoRootGroup.getObjectByName('FlatRack_Deck')
            || cargoRootGroup.getObjectByName('platformDeck');
        if (deck) {
            const cargoStruct = new StructClass(cargoL, I_cargo, J_cargo, 200, 79.3);
            cargoStruct.applyMeshDeformation(deck, 0, 0, 0, 1.0, 'x');
        }
    }

    const smoothFactor = Math.min(1.0, 12 * (frameDt || 0.016));
    const sd = phy.structuralDeformation;
    sd.cargoDeflectionMm += (targetCargoDeflectionMm - sd.cargoDeflectionMm) * smoothFactor;
    sd.cargoTwistDeg += (targetCargoTwistDeg - sd.cargoTwistDeg) * smoothFactor;
    sd.beamDeflectionMm += (targetBeamDeflectionMm - sd.beamDeflectionMm) * smoothFactor;
    sd.beamTwistDeg += (targetBeamTwistDeg - sd.beamTwistDeg) * smoothFactor;
    sd.spreaderAmplification = targetSpreaderAmp;
    sd.eccentricTorqueNm += (targetTorqueNm - sd.eccentricTorqueNm) * smoothFactor;
}
