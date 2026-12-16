// @purpose: Gắn sự kiện tay bấm nhấn giữ Kéo/Hạ (Pendant), double-click nâng 10m/hạ chùng, phanh rùng quán tính & thanh tốc độ tời
import { computePendantBrakeArrestShock } from '../../../core/AerodynamicDragAndHoistInertiaSolver.js';
export function bindHoistPendantHold(deps) {
    const {
        THREE, state, phy, L, sling3DPool,
        hoistHoldSpeed, hoistSpeedScaleFactor, freezeSuspendedHoist,
        beginAutoHoistToClearance, beginSmoothSetDown, relieveCableOverstretch,
        attachWorld, cableIsBroken, syncPoseLockUI, isStsDirectAttach,
        seatStsSpreaderToCargo, cargoAabbClearance
    } = deps;

    const btnUp = document.getElementById('btn-hoist-up');
    const btnDown = document.getElementById('btn-hoist-down');
    let hoistHoldArmed = false;

    const stopHoistHold = (e) => {
        if (!hoistHoldArmed) return;
        hoistHoldArmed = false;
        const downSpd = Math.max(0, -(Number(phy.hoistSpeed) || 0), -(Number(phy._rampedHoistSpeed) || 0));
        if (e && e.pointerId != null) {
            try {
                if (btnUp && btnUp.hasPointerCapture?.(e.pointerId)) btnUp.releasePointerCapture(e.pointerId);
                if (btnDown && btnDown.hasPointerCapture?.(e.pointerId)) btnDown.releasePointerCapture(e.pointerId);
            } catch (_) { /* ignore */ }
        }
        if (phy._setDownActive) {
            phy.hoistSpeed = (typeof hoistHoldSpeed === 'function') ? hoistHoldSpeed(-1) : phy.hoistSpeed;
            return;
        }
        if (!state.demoActive && downSpd > 0.08 && (phy.groundClearance || 0) > 0.15) {
            const totalKg = ((Number(state.weight) || 22) + (Number(phy.gearWeight) || 0)) * 1000;
            const shock = computePendantBrakeArrestShock({
                suspendedMassKg: totalKg, downwardSpeedMps: downSpd,
                activeLegCount: Math.max(1, (state.gear?.legs || []).filter((l) => l && !l.broken).length || 4),
                legMblT: (Number(state.wllPerLeg) || 15) * 5
            });
            phy._brakeDynamicFactor = shock.dynamicFactor;
            phy._brakeArrestPeakT = shock.peakTotalForceT;
            phy._brakeArrestOvershootM = shock.overshootM;
            phy._brakeArrestTicks = 18;
        }
        if (phy._trialLiftActive || phy._autoTargetClearanceM > 0) {
            phy.hoistSpeed = 0;
            return;
        }
        freezeSuspendedHoist();
    };

    const resolveHoistSpeed = (dir) => (typeof hoistHoldSpeed === 'function')
        ? hoistHoldSpeed(dir)
        : dir * 0.22 * (typeof hoistSpeedScaleFactor === 'function' ? hoistSpeedScaleFactor() : (state.hoistSpeedScale || 1));

    btnUp.addEventListener('dblclick', e => {
        e.preventDefault();
        hoistHoldArmed = false;
        if (typeof beginAutoHoistToClearance === 'function') beginAutoHoistToClearance(10.0);
    });
    btnUp.addEventListener('pointerdown', e => {
        e.preventDefault();
        try { btnUp.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        hoistHoldArmed = true;
        phy._setDownActive = false;
        phy._setDownFullSlack = false;
        phy._trialLiftActive = false;
        phy._autoTargetClearanceM = 0;
        phy._nhomFreezeSpreader = false;
        if (typeof relieveCableOverstretch === 'function') {
            relieveCableOverstretch({ rising: true, margin: 0.02 });
        }
        if (state.holdCableLength && state.heldCableL0 && typeof attachWorld === 'function') {
            let payoutOnly = true;
            (phy.cables || []).forEach(c => {
                if (typeof cableIsBroken === 'function' && cableIsBroken(c)) return;
                const held = state.heldCableL0[c.role] && state.heldCableL0[c.role][c.index];
                if (held == null) return;
                const span = attachWorld(c.a).distanceTo(attachWorld(c.b));
                if (held <= span + 0.06) payoutOnly = false;
            });
            if (payoutOnly) {
                state.holdCableLength = false;
                state.heldCableL0 = null;
            }
        }
        if (Array.isArray(sling3DPool)) {
            sling3DPool.forEach(s => { if (s) s.ropeSim = null; });
        }
        if (state.poseLock) {
            state.poseLock = false;
            syncPoseLockUI();
        }
        if (typeof isStsDirectAttach === 'function' && isStsDirectAttach()) {
            state.lowerSlingLength = 0.06;
            if (typeof seatStsSpreaderToCargo === 'function') seatStsSpreaderToCargo();
            if (typeof attachWorld === 'function') {
                (phy.cables || []).forEach(c => {
                    if (c.role !== 'leg') return;
                    const span = attachWorld(c.a).distanceTo(attachWorld(c.b));
                    c.L0 = Math.max(0.04, Math.min(0.12, span + 0.002));
                    c.designL0 = c.L0;
                    c.slack = false;
                });
            }
            if (state.gear && state.gear.legs) {
                state.gear.legs.forEach(leg => {
                    if (!leg) return;
                    leg.lengthM = null;
                    leg.userSet = false;
                });
            }
            phy._stsPinsSnug = true;
        } else if (state.beamType === 'container_spreader'
            && (state.stsAttachMode || 'direct') === 'cable'
            && (phy.groundClearance || 0) < 0.12
            && typeof seatStsSpreaderToCargo === 'function') {
            seatStsSpreaderToCargo();
        }
        if (phy.groundClearance < 0.08) {
            const rotatedCoG = new THREE.Vector3(state.cogX, 0, state.cogZ)
                .applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(state.cargoYawDeg));
            const azRad = THREE.MathUtils.degToRad(state.pullAzimuthDeg || 0);
            phy.hookTarget.x = rotatedCoG.x + (state.pullRadius || 0) * Math.cos(azRad);
            phy.hookTarget.z = rotatedCoG.z + (state.pullRadius || 0) * Math.sin(azRad);
        } else {
            phy.hookTarget.x = phy.hookPos.x;
            phy.hookTarget.z = phy.hookPos.z;
        }
        phy.hookTarget.y = phy.hookPos.y;
        phy.autoHoistActive = false;
        phy.hoistSpeed = resolveHoistSpeed(1);
    });
    btnUp.addEventListener('pointerup', stopHoistHold);
    btnUp.addEventListener('pointercancel', stopHoistHold);
    btnUp.addEventListener('pointerleave', (e) => {
        if (hoistHoldArmed && !(btnUp.hasPointerCapture && btnUp.hasPointerCapture(e.pointerId))) {
            stopHoistHold(e);
        }
    });

    btnDown.addEventListener('pointerdown', e => {
        e.preventDefault();
        try { btnDown.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        hoistHoldArmed = true;
        phy._trialLiftActive = false;
        phy._autoTargetClearanceM = 0;
        phy._nhomFreezeSpreader = false;
        phy._setDownActive = false;
        phy._setDownFullSlack = false;
        const clearance = Math.max(
            phy.groundClearance || 0,
            (typeof cargoAabbClearance === 'function') ? cargoAabbClearance() : 0
        );
        const zeroBodyVels = (includeHook) => {
            if (phy.cargoVel) phy.cargoVel.set(0, 0, 0);
            if (phy.cargoOmega) phy.cargoOmega.set(0, 0, 0);
            if (includeHook && phy.hookVel) phy.hookVel.set(0, 0, 0);
            if (Array.isArray(phy.beams)) {
                phy.beams.forEach(b => {
                    if (b.v) b.v.set(0, 0, 0);
                    if (b.w) b.w.set(0, 0, 0);
                });
            }
        };
        if (clearance < 0.05) {
            zeroBodyVels(false);
            phy._nhomFreezeSpreader = false;
            state.holdCableLength = false;
            state.heldCableL0 = null;
            phy.groundClearance = 0;
            phy.autoHoistActive = false;
            phy.hookTarget.set(phy.hookPos.x, phy.hookPos.y, phy.hookPos.z);
            phy.hoistSpeed = resolveHoistSpeed(-1);
            const st = document.getElementById('sim-status-text');
            if (st) {
                st.textContent = (typeof L === 'function')
                    ? L('Lowering hook/spreader onto the cargo roof — load stays on the quay.',
                        'Hạ móc/ngáng xuống nóc kiện — kiện vẫn sát đất.')
                    : 'Hạ móc/ngáng xuống nóc kiện — kiện vẫn sát đất.';
            }
            return;
        }
        zeroBodyVels(true);
        if (state.poseLock) {
            state.poseLock = false;
            syncPoseLockUI();
        }
        state.holdCableLength = false;
        state.heldCableL0 = null;
        phy._stsPinsSnug = true;
        phy.autoHoistActive = false;
        phy.hookTarget.set(phy.hookPos.x, phy.hookPos.y, phy.hookPos.z);
        phy.hoistSpeed = resolveHoistSpeed(-1);
    });
    btnDown.addEventListener('dblclick', e => {
        e.preventDefault();
        hoistHoldArmed = false;
        phy._setDownFullSlack = true;
        phy._setDownSlackSteps = 0;
        if (typeof beginSmoothSetDown === 'function') beginSmoothSetDown();
    });
    btnDown.addEventListener('pointerup', stopHoistHold);
    btnDown.addEventListener('pointercancel', stopHoistHold);
    btnDown.addEventListener('pointerleave', (e) => {
        if (hoistHoldArmed && !(btnDown.hasPointerCapture && btnDown.hasPointerCapture(e.pointerId))) {
            stopHoistHold(e);
        }
    });

    const rngHoistSpeed = document.getElementById('rng-hoist-speed');
    const valHoistSpeed = document.getElementById('val-hoist-speed');
    const syncHoistSpeedUI = () => {
        const v = THREE.MathUtils.clamp(state.hoistSpeedScale != null ? state.hoistSpeedScale : 1, 0.25, 2);
        state.hoistSpeedScale = v;
        if (rngHoistSpeed && document.activeElement !== rngHoistSpeed) rngHoistSpeed.value = String(v);
        if (valHoistSpeed) valHoistSpeed.textContent = `${v.toFixed(2)}×`;
    };
    const applyHoistSpeedFromSlider = () => {
        if (!rngHoistSpeed) return;
        const v = THREE.MathUtils.clamp(parseFloat(rngHoistSpeed.value) || 1, 0.25, 2);
        state.hoistSpeedScale = v;
        if (valHoistSpeed) valHoistSpeed.textContent = `${v.toFixed(2)}×`;
        if (Math.abs(phy.hoistSpeed || 0) > 0.01 && typeof hoistHoldSpeed === 'function') {
            phy.hoistSpeed = hoistHoldSpeed(phy.hoistSpeed > 0 ? 1 : -1);
        }
    };
    if (rngHoistSpeed) {
        rngHoistSpeed.style.pointerEvents = 'auto';
        rngHoistSpeed.addEventListener('pointerdown', e => e.stopPropagation());
        rngHoistSpeed.addEventListener('click', e => e.stopPropagation());
        rngHoistSpeed.addEventListener('input', applyHoistSpeedFromSlider);
        rngHoistSpeed.addEventListener('change', applyHoistSpeedFromSlider);
        syncHoistSpeedUI();
    }
    window.syncHoistSpeedUI = syncHoistSpeedUI;
}
