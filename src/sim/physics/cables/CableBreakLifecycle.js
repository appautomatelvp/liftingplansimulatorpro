// @purpose: Tính vận tốc bật giật đàn hồi khi đứt cáp, khởi tạo hai đoạn dây đứt và nối lại cáp

import { effectiveSlingType } from './GearAutoSizingAndOverstretch.js';
import {
    gearCableRecord,
    estimateCableMassKg
} from './CableSwlAndStaticShares.js';

export function estimateCableSnapRecoil(cable, tensionT, massKg, deps) {
    const { THREE, state, G_EARTH } = deps;
    const rec = gearCableRecord(cable, state);
    const type = effectiveSlingType(rec, state);
    const diameterM = Math.max(0.008, ((rec && rec.diaMm) || (type === 'web' || type === 'round_sling' ? 60 : 20)) / 1000);
    const circularArea = Math.PI * diameterM * diameterM / 4;
    const youngsModulusPa = type === 'web' || type === 'round_sling' ? 5e9 : type === 'chain' ? 200e9 : 100e9;
    const effectiveArea = type === 'web' || type === 'round_sling'
        ? Math.max(1e-6, diameterM * diameterM * 0.04)
        : circularArea * (type === 'chain' ? 0.72 : 0.22);
    const forceN = Math.max(0, tensionT) * 1000 * G_EARTH;
    const extensionM = forceN * Math.max(0.35, cable.L0 || 2) / (youngsModulusPa * effectiveArea);
    const elasticEnergyJ = 0.5 * forceN * extensionM;
    const recoilSpeedMps = Math.sqrt((2 * elasticEnergyJ) / Math.max(0.4, massKg));
    return {
        elasticEnergyJ,
        recoilSpeedMps: THREE.MathUtils.clamp(recoilSpeedMps, 0, 28)
    };
}

// Split a snapped cable into two free-hanging stubs. Upper stub hangs from end A
// under its own mass only; lower stub hangs from end B. No A↔B tension remains.
export function initCableBreak(cable, frac, deps) {
    const { THREE, state, phy, attachWorld, pushPointClear, simRandom, endVelocity } = deps;
    if (!cable) return null;
    const pA = cable.a ? attachWorld(cable.a) : phy.hookPos.clone();
    const pB = cable.b ? attachWorld(cable.b) : phy.cargoPos.clone();
    const span = Math.max(0.25, pA.distanceTo(pB));
    const L0 = Math.max(0.35, cable.L0 || span);
    const f = THREE.MathUtils.clamp(frac != null ? frac : 0.48, 0.22, 0.78);
    const mid = pA.clone().lerp(pB, f);
    const along = pB.clone().sub(pA);
    if (along.lengthSq() < 1e-8) along.set(0, -1, 0);
    else along.normalize();
    const massKg = Math.max(0.4, estimateCableMassKg(cable, state));
    const matType = String((state?.gear?.[cable.role === 'upper' ? 'uppers' : 'legs']?.[cable.index]?.type) || state?.slingType || 'chain').toLowerCase();
    const diaMm = Number(state?.gear?.[cable.role === 'upper' ? 'uppers' : 'legs']?.[cable.index]?.diaMm) || (matType === 'chain' ? 16 : 20);
    const pitchDeduct = matType === 'chain' ? Math.max(0.04, (diaMm / 1000) * 3.0) : 0;
    const effBreakL0 = Math.max(0.32, L0 - pitchDeduct);
    const upperLen = Math.max(0.16, effBreakL0 * f);
    const lowerLen = Math.max(0.16, effBreakL0 * (1 - f));
    if (typeof window !== 'undefined') {
        const snapN = Math.max(8000, (cable.tensionT || 2.5) * 9810);
        window.SafeLiftDestructionFx?.onSlingRupture?.({
            linkId: `${cable.role || 'leg'}_${cable.index ?? 0}`, material: matType,
            breakPos: { x: mid.x, y: mid.y, z: mid.z }, tangentDir: { x: along.x, y: along.y, z: along.z },
            snapTensionN: snapN, diameterMm: diaMm
        });
    }

    const seenT = Math.max(
        cable.tensionT || 0,
        cable.role === 'leg' ? (phy.legTensions[cable.index] || 0) : 0,
        cable.role === 'upper' ? (phy.upperTensions[cable.index] || 0) : 0
    );
    const wasTaut = !cable.slack && (seenT > 0.12 || span >= L0 - 0.03);
    const snapEnergy = estimateCableSnapRecoil(cable, seenT, massKg, deps);

    const down = new THREE.Vector3(0, -1, 0);
    const lat = new THREE.Vector3(along.x, 0, along.z);
    if (lat.lengthSq() > 1e-6) lat.normalize();
    else lat.set(1, 0, 0);

    const hangTip = (pin, len, sideSign) => {
        const drop = Math.min(len * 0.96, Math.max(0.22, len * 0.90));
        const side = 0.08 + Math.min(0.18, len * 0.06);
        let tip = pin.clone()
            .addScaledVector(down, drop)
            .addScaledVector(lat, sideSign * side);
        if (typeof pushPointClear === 'function') {
            for (let attempt = 0; attempt < 4; attempt++) {
                const cleared = pushPointClear(tip, 0.032, new Set());
                tip.copy(cleared);
                if (tip.y <= pin.y + 0.02) break;
                tip.copy(pin)
                    .addScaledVector(down, drop * (0.5 + attempt * 0.15))
                    .addScaledVector(lat, sideSign * side * (1.4 + attempt * 0.5));
            }
        }
        if (tip.y > pin.y) tip.y = pin.y - 0.05;
        const rel = tip.clone().sub(pin);
        const d = rel.length();
        if (d > len && d > 1e-6) tip.copy(pin).addScaledVector(rel.multiplyScalar(1 / d), len * 0.95);
        if (d < 0.08) tip.copy(pin).addScaledVector(down, Math.min(len * 0.5, 0.3));
        return tip;
    };

    let tipU;
    let tipL;
    const jitter = () => (simRandom() - 0.5) * (wasTaut ? 0.20 : 0.05);
    const vA = endVelocity(cable.a, phy.cargoVel.clone(), phy.cargoOmega.clone());
    const vB = endVelocity(cable.b, phy.cargoVel.clone(), phy.cargoOmega.clone());
    const vMid = vA.clone().lerp(vB, f);
    let velU;
    let velL;

    if (wasTaut) {
        tipU = mid.clone().addScaledVector(along, -0.04).addScaledVector(down, 0.02);
        tipL = mid.clone().addScaledVector(along, 0.04).addScaledVector(down, 0.02);
        if (typeof pushPointClear === 'function') {
            tipU.copy(pushPointClear(tipU, 0.03, new Set()));
            tipL.copy(pushPointClear(tipL, 0.03, new Set()));
        }
        const clampToPin = (tip, pin, len) => {
            const r = tip.clone().sub(pin);
            const d = r.length();
            if (d > len && d > 1e-6) tip.copy(pin).addScaledVector(r.multiplyScalar(1 / d), len * 0.98);
            return tip;
        };
        tipU = clampToPin(tipU, pA, upperLen);
        tipL = clampToPin(tipL, pB, lowerLen);
        const whip = snapEnergy.recoilSpeedMps;
        velU = vMid.clone()
            .addScaledVector(along, -whip)
            .add(new THREE.Vector3(jitter(), -0.8 - simRandom() * 0.6, jitter()));
        velL = vMid.clone()
            .addScaledVector(along, whip)
            .add(new THREE.Vector3(jitter(), -1.0 - simRandom() * 0.7, jitter()));
        const velCap = 30;
        if (velU.length() > velCap) velU.setLength(velCap);
        if (velL.length() > velCap) velL.setLength(velCap);
    } else {
        tipU = hangTip(pA, upperLen, -1);
        tipL = hangTip(pB, lowerLen, 1);
        velU = vMid.clone().add(new THREE.Vector3(jitter(), -0.25 - simRandom() * 0.15, jitter()));
        velL = vMid.clone().add(new THREE.Vector3(jitter(), -0.30 - simRandom() * 0.15, jitter()));
        if (velU.length() > 0.32) velU.setLength(0.32);
        if (velL.length() > 0.32) velL.setLength(0.32);
    }

    cable.break = {
        frac: f,
        upperLen,
        lowerLen,
        tipU,
        tipL,
        velU,
        velL,
        massU: massKg * f,
        massL: massKg * (1 - f),
        wasTaut: !!wasTaut,
        snapTensionT: seenT,
        snapElasticEnergyJ: wasTaut ? snapEnergy.elasticEnergyJ : 0,
        recoilSpeedMps: wasTaut ? snapEnergy.recoilSpeedMps : 0,
        age: 0,
        settleU: 0,
        settleL: 0
    };
    cable.tensionT = 0;
    cable.slack = true;
    cable._j = 0;
    return cable.break;
}

export function ensureCableBreakState(cable, deps) {
    const { cableIsBroken, releaseSnapImpulse } = deps;
    if (!cable || !cableIsBroken(cable)) {
        if (cable && cable.break) cable.break = null;
        return null;
    }
    if (!cable.break) {
        releaseSnapImpulse(cable);
        initCableBreak(cable, undefined, deps);
    }
    return cable.break;
}

export function clearCableBreak(cable, deps) {
    const { state, simAudio } = deps;
    if (cable) cable.break = null;
    if (simAudio) {
        const rec = gearCableRecord(cable, state);
        const reeveType = (rec && (rec.slingType || (rec.grade === 'g80' || rec.grade === 'g100' ? 'chain' : (rec.grade === 'poly' ? 'web' : (rec.grade === 'hmpe' ? 'round_sling' : 'wire'))))) || state.slingType || 'wire';
        simAudio.playCableReeve({
            role: cable ? cable.role : 'leg',
            type: reeveType
        });
    }
}
