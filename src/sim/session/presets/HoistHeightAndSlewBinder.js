// @purpose: Gắn sự kiện điều khiển cao độ móc cẩu & điểm nâng Cargo-Centric thống nhất (input/slider/stepper/preset) và nút quay cần Slew
import { resolveLiftDatumMode, solveLiftDatumFromCargoBottom } from '../../../core/UnifiedLiftDatumSolver.js';

export function bindHoistHeightAndSlew(deps) {
    const { THREE, state, phy, syncPoseLockUI } = deps;

    const numHookY = document.getElementById('num-hook-y');
    const inpHookY = document.getElementById('inp-hook-y');
    const valHookY = document.getElementById('val-hook-y');

    const centerHookOverCoG = () => {
        const rotatedCoG = new THREE.Vector3(state.cogX, 0, state.cogZ)
            .applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(state.cargoYawDeg));
        const azRad = THREE.MathUtils.degToRad(state.pullAzimuthDeg || 0);
        phy.hookTarget.x = rotatedCoG.x + (state.pullRadius || 0) * Math.cos(azRad);
        phy.hookTarget.z = rotatedCoG.z + (state.pullRadius || 0) * Math.sin(azRad);
    };

    const clearSetDownLatch = () => {
        phy._setDownActive = false;
        phy._setDownFullSlack = false;
        phy._trialLiftActive = false;
        phy.hoistSpeed = 0;
        const btn = document.getElementById('btn-reset-initial');
        if (btn) btn.classList.remove('active');
    };

    const setHookHeight = (targetY) => {
        clearSetDownLatch();
        const clampedY = THREE.MathUtils.clamp(targetY, 0.5, 56.0);
        if (state.poseLock && clampedY > (phy.hookPos ? phy.hookPos.y : 0) + 0.04) {
            state.poseLock = false;
            syncPoseLockUI();
        }
        if (phy.groundClearance < 0.08 && clampedY > (phy.hookPos ? phy.hookPos.y : 0) + 0.05) {
            centerHookOverCoG();
        }
        phy.hookTarget.y = clampedY;
        phy.autoHoistActive = true;
        if (numHookY && document.activeElement !== numHookY) numHookY.value = clampedY.toFixed(1);
        if (inpHookY) inpHookY.value = clampedY.toFixed(2);
        if (valHookY) valHookY.textContent = clampedY.toFixed(1) + 'm';
    };

    // Unified Cargo-Centric Lift API (v6.1): guarantees identical cargoBottomY for Hook & STS Spreader
    const setUniformCargoLiftClearance = (liftClearanceM) => {
        const mode = resolveLiftDatumMode(state);
        const H = Number(state.H) || 2.591;
        const supY = (typeof deps.supportY === 'function')
            ? deps.supportY(phy.cargoPos?.x || 0, phy.cargoPos?.z || 0)
            : Math.max(0, (phy.cargoPos ? (phy.cargoPos.y - H * 0.5) : 0) - (phy.groundClearance || 0));
        const curCargoBottomY = phy.cargoPos ? (phy.cargoPos.y - H * 0.5) : supY;
        const liveStackH = Math.max(0.6, (phy.hookPos?.y || (supY + H + 3.2)) - (curCargoBottomY + H));
        const datum = solveLiftDatumFromCargoBottom({
            mode, baseSupportY: supY, targetLiftY: Math.max(0, Number(liftClearanceM) || 0),
            cargoH: H, riggingStackH: liveStackH, cableDropH: Math.max(0.8, state.lowerSlingLength || 2.0),
            stsTwistlocksLocked: state.stsTwistlocksLocked !== false
        });
        setHookHeight(datum.hookY);
        return datum;
    };
    if (typeof window !== 'undefined') window.setUniformCargoLiftClearance = setUniformCargoLiftClearance;

    if (numHookY) {
        numHookY.addEventListener('change', e => {
            const y = parseFloat(e.target.value);
            if (!isNaN(y)) setHookHeight(y);
        });
    }

    document.querySelectorAll('.btn-step-hoist').forEach(btn => {
        btn.addEventListener('click', () => {
            const delta = parseFloat(btn.dataset.delta || 0);
            const curY = phy.hookTarget ? phy.hookTarget.y : (phy.hookPos ? phy.hookPos.y : 10.1);
            setHookHeight(+(curY + delta).toFixed(2));
        });
    });

    document.querySelectorAll('.btn-hoist-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            const h = parseFloat(btn.dataset.height || 10.1);
            if (!isNaN(h)) setHookHeight(h);
        });
    });

    document.querySelectorAll('.btn-slew-step').forEach(btn => {
        btn.addEventListener('click', () => {
            const prevSlew = state.slewDeg || 0;
            const slewVal = parseFloat(btn.dataset.slew || 0);
            state.slewDeg = (prevSlew + slewVal) % 360;
            if (state.slewDeg > 180) state.slewDeg -= 360;
            if (state.slewDeg < -180) state.slewDeg += 360;
            const valSlew = document.getElementById('val-slew');
            if (valSlew) valSlew.textContent = Math.round(state.slewDeg) + '°';
            // Inject real centrifugal/pendulum swing kick when slewing suspended cargo
            if ((phy.groundClearance || 0) > 0.05 && phy.cargoVel && typeof window !== 'undefined' && window.RIG?.computeSlewPendulumKick) {
                const kick = window.RIG.computeSlewPendulumKick({ prevSlewDeg: prevSlew, curSlewDeg: state.slewDeg, radiusM: Math.max(4, Math.hypot(phy.hookPos?.x || 0, phy.hookPos?.z || 0)), dt: 0.25 });
                phy.cargoVel.x += kick.vx;
                phy.cargoVel.z += kick.vz;
            }
        });
    });

    if (inpHookY) {
        inpHookY.addEventListener('input', e => {
            if (phy.suppressHookInput) return;
            clearSetDownLatch();
            const nextY = parseFloat(e.target.value);
            if (phy.autoHoistActive && Math.abs(nextY - phy.hookPos.y) < 0.08) return;
            if (state.poseLock && nextY > phy.hookPos.y + 0.04) {
                state.poseLock = false;
                syncPoseLockUI();
            }
            if (phy.groundClearance < 0.05 && nextY > (phy.hookPos ? phy.hookPos.y : 0) + 0.05) {
                centerHookOverCoG();
            }
            phy.hookTarget.y = nextY;
            phy.autoHoistActive = true;
            if (valHookY) valHookY.textContent = phy.hookTarget.y.toFixed(1) + 'm';
            if (numHookY && document.activeElement !== numHookY) numHookY.value = phy.hookTarget.y.toFixed(1);
        });
    }
}
