// @purpose: Thực thi đổi chế độ gắp STS (Gắp trực tiếp Twistlock vs OHF vs Đấu cáp 4 nhánh), đổi cỡ ống lồng 20/30/40/45/Twin & giữ nguyên cao độ hàng 0 mm khi đổi Hook↔STS
import { resolveLiftDatumMode, recalibrateControlYOnModeSwitch } from '../../../core/UnifiedLiftDatumSolver.js';

export function applyStsAttachMode(mode, deps) {
    const {
        THREE, state, phy, L, clearStsTwinCableFlareState, getRigSpec,
        setSymmetricLugsFromDimensions, updateStsBeamDimUI, rebuildCargoAndRig,
        rebuildSpreaderVisuals, seatStsSpreaderToCargo, syncHookToRigTaut,
        syncSlingSlidersFromState, updateRiggingBOMUI
    } = deps;

    let next = mode === 'cable' ? 'cable' : (mode === 'ohf' ? 'ohf' : 'direct');
    if (state.stsTwinLift && next !== 'direct') {
        next = 'direct';
        const status = document.getElementById('sim-status-text');
        if (status) {
            status.textContent = (typeof L === 'function')
                ? L(
                    'Twin-lift uses direct twistlocks only (8 pins). Cable hang / OHF is disabled.',
                    'Twin-lift chỉ gắp twistlock (8 chốt). Không dùng cáp treo hay khung OHF cho Twin-lift.'
                )
                : 'Twin-lift chỉ gắp twistlock — không dùng cáp hay OHF.';
        }
    }
    state.stsAttachMode = next;
    if (next === 'ohf') state.stsFleetFamily = 'ohf';
    else if (state.stsFleetFamily === 'ohf') state.stsFleetFamily = 'twin_sts';
    state.beamType = 'container_spreader';
    state.hookCount = 1;
    state.hookSwivelEnabled = false;
    if (next === 'cable') state.stsSizeLinked = false;
    if (phy) {
        phy._stsYawLockRad = THREE.MathUtils.degToRad(
            state.spreaderAlignWithCargo ? (state.cargoYawDeg || 0) : (state.spreaderYawDeg || 0)
        );
        if (typeof clearStsTwinCableFlareState === 'function') {
            clearStsTwinCableFlareState();
        } else if (phy.twinCableFlare) {
            phy.twinCableFlare.pitchA = 0;
            phy.twinCableFlare.pitchB = 0;
            phy.twinCableFlare.sepExtra = 0;
            phy.twinCableFlare.peakSep = 0;
            phy.twinCableFlare.peakPitch = 0;
            phy.twinCableFlare.warned = false;
            phy.twinCableFlare.gapWarned = false;
            phy.twinCableFlare.active = false;
        }
    }
    if (next === 'direct' || next === 'ohf') {
        state.lowerSlingLength = 0.06;
        state.upperSlingLength = 0.34;
        state.slingLength = state.upperSlingLength;
        state.slingUserSet = true;
        state.lugElevPreset = 'top';
        state.pendingConform = 'structural';
        if (state.gear && state.gear.legs) {
            state.gear.legs.forEach(leg => {
                if (!leg) return;
                leg.lengthM = null;
                leg.userSet = false;
            });
        }
        if (state.heldCableL0 && state.heldCableL0.leg) state.heldCableL0.leg = [];
        state.legDeltaL = [0, 0, 0, 0];
    } else {
        const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
        const upperL = Math.max(2.0, (spec && spec.recUpper) || (spec && spec.topLeg) || 4.0);
        const lowerL = Math.max(1.5, (spec && spec.recLower) || (spec && spec.lower) || 2.0);
        state.upperSlingLength = upperL;
        state.lowerSlingLength = lowerL;
        state.slingLength = state.upperSlingLength;
        state.slingUserSet = true;
        state.holdCableLength = false;
        state.heldCableL0 = null;
        state.pendingConform = 'structural';
        phy._stsCableTakeUp = false;
        if (state.gear && state.gear.legs) {
            state.gear.legs.forEach(leg => {
                if (!leg) return;
                leg.lengthM = lowerL;
                leg.userSet = true;
                leg.broken = false;
            });
        }
        if (state.gear && state.gear.uppers) {
            state.gear.uppers.forEach(u => {
                if (!u) return;
                u.lengthM = upperL;
                u.userSet = true;
            });
        }
    }
    const prevCargoH = Number(state.H) || 2.591;
    const prevCargoBottomY = phy?.cargoPos ? (phy.cargoPos.y - prevCargoH * 0.5) : null;
    if (typeof setSymmetricLugsFromDimensions === 'function') setSymmetricLugsFromDimensions();
    updateStsBeamDimUI();
    if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(false);
    else if (typeof rebuildSpreaderVisuals === 'function') rebuildSpreaderVisuals();
    if (phy) {
        // v8.7.1: always cancel stale hoist motion & poseLock on mode switch so hook stays consistent with spreader
        phy.autoHoistActive = false; phy.hoistSpeed = 0; phy._setDownActive = false;
    }
    if ((next === 'direct' || next === 'ohf') && typeof seatStsSpreaderToCargo === 'function') seatStsSpreaderToCargo();
    else if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
    if (phy?.cargoPos && prevCargoBottomY !== null && Number.isFinite(prevCargoBottomY)) {
        const nextH = Number(state.H) || prevCargoH;
        const baseSupY = Math.max(0, prevCargoBottomY - Math.max(0, Number(phy.groundClearance) || 0));
        phy.cargoPos.y = prevCargoBottomY + nextH * 0.5;
        if (next === 'direct' || next === 'ohf') {
            const datum = recalibrateControlYOnModeSwitch({
                toMode: resolveLiftDatumMode(state), currentCargoBottomY: prevCargoBottomY,
                baseSupportY: baseSupY, cargoH: nextH, cableDropH: Math.max(0.8, state.lowerSlingLength || 2.0),
                stsTwistlocksLocked: state.stsTwistlocksLocked !== false
            });
            if (phy.hookPos) phy.hookPos.y = datum.hookY;
            if (phy.hookTarget) phy.hookTarget.y = datum.hookY;
        }
    }
    syncSlingSlidersFromState();
    if (typeof updateRiggingBOMUI === 'function') updateRiggingBOMUI();
}

export function applyStsSpreaderSize(size, opts, deps) {
    const {
        THREE, state, phy, isoTwistlockSpan, getRigSpec, setSymmetricLugsFromDimensions,
        updateStsBeamDimUI, rebuildCargoAndRig, rebuildSpreaderVisuals,
        seatStsSpreaderToCargo, syncHookToRigTaut, syncSlingSlidersFromState, updateRiggingBOMUI
    } = deps;

    if ((state.stsAttachMode || 'direct') === 'cable' && !state.stsTwinLift) {
        state.stsSizeLinked = false;
    }
    const linked = state.stsSizeLinked !== false && (state.stsAttachMode || 'direct') !== 'cable';
    const syncCargo = !(opts && opts.skipCargo === true) && (linked || !!(opts && opts.forceCargo));
    let ft = 40;
    const isTwin = (size === 'twin' || size === 'Twin');
    if (opts && opts.fleetModelId) state.stsFleetModelId = opts.fleetModelId;
    else state.stsFleetModelId = null;
    if (isTwin) {
        state.stsTwinLift = true;
        state.stsSizeFt = 40;
        state.stsIsoMode = '2x20ft_cell';
        ft = 40;
        if (state.stsAttachMode !== 'direct') state.stsAttachMode = 'direct';
    } else {
        state.stsTwinLift = false;
        ft = Number(size) || 40;
        if (ft <= 20) ft = 20;
        else if (ft >= 45) ft = 45;
        else if (ft >= 28 && ft <= 32) ft = 30;
        else ft = 40;
        state.stsSizeFt = ft;
        state.stsIsoMode = `${ft}ft`;
    }

    const iso = (typeof isoTwistlockSpan === 'function')
        ? isoTwistlockSpan(ft)
        : { spanX: ft <= 20 ? 5.853 : (ft >= 45 ? 13.557 : 11.985), spanZ: 2.259, outerL: ft <= 20 ? 6.058 : (ft >= 45 ? 13.716 : 12.192), outerW: 2.438, outerH: ft >= 45 ? 2.896 : 2.591, cargoId: ft <= 20 ? 'container' : (ft >= 45 ? 'iso40hc' : 'iso40') };

    if (!state.gear) state.gear = {};
    if (!state.gear.beam) state.gear.beam = {};
    state.gear.beam.lengthM = iso.spanX;
    state.gear.beam.widthM = iso.spanZ;
    state.customBeamLengthMode = true;

    if (!state.gear.members) state.gear.members = {};
    if (!state.gear.members.spreader_main) state.gear.members.spreader_main = {};
    state.gear.members.spreader_main.lengthM = iso.spanX;
    if (!state.gear.members.main) state.gear.members.main = {};
    state.gear.members.main.lengthM = iso.spanX;

    state.beamType = 'container_spreader';
    state.hookCount = 1;
    state.hookSwivelEnabled = false;
    if (phy) phy._stsYawLockRad = THREE.MathUtils.degToRad(
        state.spreaderAlignWithCargo ? (state.cargoYawDeg || 0) : (state.spreaderYawDeg || 0)
    );
    if (!state.stsAttachMode) state.stsAttachMode = 'direct';
    if (state.stsAttachMode === 'cable') {
        const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
        state.upperSlingLength = Math.max(2.0, (spec && spec.recUpper) || (spec && spec.topLeg) || state.upperSlingLength || 4.0);
        if (state.lowerSlingLength == null || state.lowerSlingLength < 0.8) {
            state.lowerSlingLength = Math.max(1.5, (spec && spec.recLower) || 2.0);
        }
    } else {
        state.upperSlingLength = 0.28;
        state.lowerSlingLength = 0.06;
        state.lugElevPreset = 'top';
    }
    state.slingLength = state.upperSlingLength;
    state.slingUserSet = true;
    state.pendingConform = 'structural';

    if (syncCargo) {
        if (isTwin) {
            state.L = 12.192;
            state.W = 2.438;
            state.H = 2.591;
            state.cargoType = 'container';
            state.weight = Math.max(36, state.weight || 40);
            state.weightUserSet = true;
            document.querySelectorAll('#cargo-library .card-btn').forEach(c => {
                c.classList.toggle('active', c.dataset.cargo === 'container');
            });
        } else if (iso.outerL) {
            state.L = iso.outerL;
            state.W = iso.outerW || 2.438;
            state.H = iso.outerH || 2.591;
            if (iso.cargoId) {
                state.cargoType = iso.cargoId;
                document.querySelectorAll('#cargo-library .card-btn').forEach(c => {
                    c.classList.toggle('active', c.dataset.cargo === iso.cargoId);
                });
            }
        }
    }

    if (typeof setSymmetricLugsFromDimensions === 'function') setSymmetricLugsFromDimensions();
    updateStsBeamDimUI();

    document.querySelectorAll('#beam-store .card-btn').forEach(c => {
        c.classList.toggle('active', c.dataset.beam === 'container_spreader');
    });

    if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(true);
    else if (typeof rebuildSpreaderVisuals === 'function') rebuildSpreaderVisuals();
    if ((state.stsAttachMode || 'direct') !== 'cable' && typeof seatStsSpreaderToCargo === 'function') {
        seatStsSpreaderToCargo();
    } else if (typeof syncHookToRigTaut === 'function') {
        syncHookToRigTaut();
    }
    syncSlingSlidersFromState();
    if (typeof updateRiggingBOMUI === 'function') updateRiggingBOMUI();
    if (syncCargo && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('safelift:cargo-changed', { detail: { cargoType: state.cargoType, L: state.L } }));
    }
}
