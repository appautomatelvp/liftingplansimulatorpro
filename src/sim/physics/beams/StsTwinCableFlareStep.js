// @purpose: Bước mô phỏng góc tách chữ V và độ mở khe giữa khi nâng đôi Twin-20ft bằng cáp ngoài

import { cargoHasIntactLoadLegs } from './HookTautSyncAndStateHelpers.js';
import {
    stsTwinCableMode,
    twinTwentyLayout,
    ensureTwinCableFlareState,
    twinCableFlareTargetPitch
} from './StsYawAndTwinLayout.js';
import {
    twinCableGeometricSep,
    twinCableFrictionParams,
    clearStsTwinCableFlareState
} from './TwinHalfKinematicsAndReset.js';
import {
    applyStsTwinCableFlareVisual,
    syncTwinCableLugsFromFlare,
    twinInnerBottomWorldMinY,
    twinPitchToPlantInner,
    stsLegsGeometricallyTaut,
    clampTwinInnerToesPenetration
} from './TwinFlareVisualAndContacts.js';

export function stepStsTwinCableFlare(frameDt, deps) {
    const { THREE, state, phy, isHoistRising, supportY, L } = deps;
    const st = ensureTwinCableFlareState(phy);
    if (!stsTwinCableMode()) {
        if (st.pitchA || st.pitchB || st.active || st.sepExtra || st.peakSep) {
            clearStsTwinCableFlareState(deps);
        }
        return;
    }
    const dt = Math.max(1e-4, frameDt || 0.016);
    const clearance = phy.groundClearance || 0;
    const grounded = !!state.poseLock || clearance <= 0.04;
    const lowering = (phy.hoistSpeed || 0) < -0.01
        || (phy.hookVel && phy.hookVel.y < -0.02);
    // No intact load path (all legs cut) → drop plant pitch; gravity owns the fall.
    if (!cargoHasIntactLoadLegs(deps)) {
        st.pitchA = 0;
        st.pitchB = 0;
        st.targetSmooth = 0;
        st.planted = false;
        st.active = (st.sepExtra || 0) > 0.02;
        applyStsTwinCableFlareVisual(deps);
        return;
    }

    const legsTaut = stsLegsGeometricallyTaut(0.02, deps);
    const hoistUp = (typeof isHoistRising === 'function')
        ? isHoistRising()
        : ((phy.hoistSpeed || 0) > 0.01
            || (phy.autoHoistActive && phy.hookTarget && phy.hookPos && phy.hookTarget.y > phy.hookPos.y + 0.02)
            || (phy.hookVel && phy.hookVel.y > 0.02));
    const lifting = legsTaut && (hoistUp || (clearance > 0.02 && !lowering));
    const layout = twinTwentyLayout(deps);
    const prevPitch = Math.max(st.pitchA || 0, st.pitchB || 0);
    const sY = (typeof supportY === 'function')
        ? supportY(phy.cargoPos.x, phy.cargoPos.z)
        : 0;

    let target;
    if (!legsTaut) {
        if (lowering && clearance < 0.14 && prevPitch > 0.02) {
            target = Math.max(0, prevPitch * (clearance < 0.05 ? 0.52 : 0.76));
        } else {
            target = 0;
        }
    } else if (grounded && !lifting) {
        target = 0;
    } else if (lowering && clearance < 0.14) {
        target = Math.max(0, prevPitch * (clearance < 0.05 ? 0.52 : 0.76));
    } else {
        const plantPitch = twinPitchToPlantInner(st.sepExtra || 0, layout, deps);
        const risePitch = twinCableFlareTargetPitch(Math.max(0.02, clearance), deps);
        target = THREE.MathUtils.clamp(Math.max(plantPitch, risePitch), 0, 1.05);
    }

    const trackRate = legsTaut ? 2.2 : 7.0;
    st.targetSmooth = (st.targetSmooth == null)
        ? target
        : THREE.MathUtils.lerp(st.targetSmooth, target, Math.min(1, trackRate * dt));
    const k = Math.min(1, (legsTaut ? 2.6 : 8.0) * dt);
    let dA = (st.targetSmooth - st.pitchA) * k;
    let dB = (st.targetSmooth - st.pitchB) * k;
    const maxPitchStep = (legsTaut ? 0.035 : 0.12) * (dt / (1 / 60));
    dA = THREE.MathUtils.clamp(dA, -maxPitchStep, maxPitchStep);
    dB = THREE.MathUtils.clamp(dB, -maxPitchStep, maxPitchStep);
    st.pitchA += dA;
    st.pitchB += dB;
    if (st.pitchA < 1e-4) st.pitchA = 0;
    if (st.pitchB < 1e-4) st.pitchB = 0;
    let pitch = Math.max(st.pitchA, st.pitchB);

    if (legsTaut && lifting && !(grounded && !lifting)) {
        const toeY = twinInnerBottomWorldMinY(pitch, st.sepExtra || 0, layout, deps);
        if (toeY > sY + 0.03) {
            const need = twinPitchToPlantInner(st.sepExtra || 0, layout, deps);
            const chase = Math.min(1, 2.4 * dt);
            st.pitchA = THREE.MathUtils.lerp(st.pitchA, Math.max(st.pitchA, need), chase);
            st.pitchB = THREE.MathUtils.lerp(st.pitchB, Math.max(st.pitchB, need), chase);
            pitch = Math.max(st.pitchA, st.pitchB);
        }
    }
    if (legsTaut) {
        clampTwinInnerToesPenetration(pitch, st.sepExtra || 0, layout, deps);
    }

    const toeY2 = twinInnerBottomWorldMinY(pitch, st.sepExtra || 0, layout, deps);
    st.planted = pitch > 0.04 && toeY2 <= sY + 0.06;
    st.peakPitch = Math.max(st.peakPitch || 0, pitch);

    const geomSep = twinCableGeometricSep(pitch, layout, deps);
    const heightOpen = clearance > 0.12
        ? THREE.MathUtils.clamp((clearance - 0.12) * 0.32, 0, 0.70)
        : 0;
    const wantSep = geomSep + heightOpen;
    const innerPlanted = st.planted || pitch > 0.04;
    const sepCap = 2.2;
    if (innerPlanted || pitch >= prevPitch) {
        st.peakSep = Math.min(sepCap, Math.max(st.peakSep || 0, wantSep));
    }
    const weightT = Math.max(1,
        phy.effectiveCargoWeightT != null ? phy.effectiveCargoWeightT : (state.weight || 40)
    );
    const fr = twinCableFrictionParams(THREE, st.peakPitch || pitch, weightT);
    const floorSep = (st.peakSep || 0) * fr.retain;

    if (legsTaut && lowering && st.planted && clearance < 0.14 && !st._slideLocked) {
        st.sepExtra = Math.max(st.sepExtra || 0, wantSep, floorSep);
        st.sepExtra += fr.creep * 0.55 * dt;
        st._slideBudget = (st._slideBudget || 0) + fr.creep * 0.55 * dt;
        if ((st._slideBudget || 0) > 0.045 || clearance < 0.03) {
            st._slideLocked = true;
            st.peakSep = Math.max(st.peakSep || 0, st.sepExtra || 0);
        }
    } else if (legsTaut && pitch >= prevPitch - 1e-4 && (lifting || pitch > 0.05)) {
        st.sepExtra = Math.max(st.sepExtra || 0, wantSep, floorSep);
        st._slideLocked = false;
        st._slideBudget = 0;
    } else {
        const desired = legsTaut
            ? Math.max(floorSep, wantSep * (lowering ? 0.15 : 1))
            : (st._slideLocked || grounded ? floorSep : 0);
        if ((st.sepExtra || 0) > desired) {
            const creepRate = st._slideLocked ? fr.creep * 0.15 : (legsTaut ? fr.creep : fr.creep * 2.5);
            st.sepExtra = Math.max(desired, st.sepExtra - creepRate * dt);
        } else if (legsTaut) {
            st.sepExtra = Math.max(st.sepExtra || 0, desired);
        }
    }
    st.sepExtra = THREE.MathUtils.clamp(st.sepExtra || 0, 0, sepCap);
    st.peakSep = Math.min(sepCap, Math.max(st.peakSep || 0, st.sepExtra));

    if (!st.warned && pitch > 0.12) {
        st.warned = true;
        const statusEl = document.getElementById('sim-status-text');
        if (statusEl) {
            statusEl.textContent = (typeof L === 'function')
                ? L(
                    'WARNING: STS twin-lift on cables — no mid pick. Each 20ft tips about its own CoG; outer corners rise; junction toes drag apart.',
                    'CẢNH BÁO: Twin-lift STS bắt cáp — không điểm kéo giữa. Mỗi cont nghiêng quanh CoG riêng; hai đầu ngoài nhấc; góc trong kê đất và lết ra (tõe là tất yếu).'
                )
                : 'CẢNH BÁO: Góc giữa không được kéo — kê đất và lết ra.';
        }
    }
    if (!st.gapWarned && grounded && pitch < 0.06 && (st.sepExtra || 0) > 0.12) {
        st.gapWarned = true;
        const gapMm = Math.round(((layout.gap || 0.076) + st.sepExtra) * 1000);
        const statusEl = document.getElementById('sim-status-text');
        if (statusEl) {
            statusEl.textContent = (typeof L === 'function')
                ? L(
                    `Set down after drag-open: residual junction gap ≈ ${gapMm} mm — no longer a flush twin-lift.`,
                    `Đã hạ sau khi lết bửa: khe giữa hai cont còn ≈ ${gapMm} mm — không còn khép sát twin-lift.`
                )
                : `Đã hạ sau khi lết bửa — khe còn ≈ ${gapMm} mm.`;
        }
    }
    applyStsTwinCableFlareVisual(deps);
    const lugKey = `${pitch.toFixed(3)}|${(st.sepExtra || 0).toFixed(3)}`;
    if (st._lugKey !== lugKey) {
        st._lugKey = lugKey;
        syncTwinCableLugsFromFlare(deps);
    }
}
