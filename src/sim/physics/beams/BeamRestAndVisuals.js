// @purpose: Đồng bộ chiều dài nghỉ L0 của toàn bộ cáp và cập nhật ma trận hiển thị 3D cho dầm ngáng

import { seedBeamsFromKinematic, attachWorld } from './BeamSeedingAndAttach.js';
import { isThreeTier } from './MultiTierRiggingLayout.js';

export function syncCableRest(captureDesign, deps) {
    const { state, phy, RIG, getRigSpec, hasExplicitCableLength, isStsDirectAttach } = deps;
    const spec = getRigSpec();
    if (captureDesign) phy._stsPinsSnug = false;
    if (RIG && RIG.assignHierarchicalNames && phy.cables) {
        RIG.assignHierarchicalNames(phy.cables, { bodies: phy.beams });
        RIG.syncHierarchicalNamesToGear(phy.cables, state);
    }
    (phy.cables || []).forEach(c => {
        if (c.role === 'extra') {
            const ex = (state.gear.extraCables || [])[c.index];
            const spanNow = Math.max(0.2, attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps)));
            const style = (ex && ex.slingType) || state.slingType || 'wire';
            const slackRatio = style === 'chain' ? 0.030
                : ((style === 'web' || style === 'round_sling' || style === 'grommet') ? 0.018 : 0.015);
            const installSlack = Math.min(0.22, Math.max(0.035, spanNow * slackRatio));
            if (ex && (ex.lengthM == null || (captureDesign && !ex.userSet))) {
                ex.lengthM = spanNow + installSlack;
            }
            c.L0 = Math.max(0.2, ex && ex.lengthM != null ? ex.lengthM : 1);
            c.designL0 = c.L0;
            return;
        }
        const item = c.role === 'leg' ? (state.gear.legs && state.gear.legs[c.index])
            : (c.role === 'upper' ? (state.gear.uppers && state.gear.uppers[c.index])
            : (c.role === 'hanger' ? (state.gear.hangers && state.gear.hangers[c.index])
            : null));
        const turn = c.role === 'leg' ? (state.legDeltaL[c.index] || 0) : 0;
        const held = state.holdCableLength && state.heldCableL0 && state.heldCableL0[c.role] ? state.heldCableL0[c.role][c.index] : null;
        const customLength = hasExplicitCableLength(item, c.role);
        const userEditedAfterHold = !!(customLength && item && item.userSet && !item._nhomAutoLen && item._manualLengthOverride);
        if (captureDesign && c.role === 'hanger' && held == null && !customLength) {
            c.designL0 = Math.max(0.15, attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps)));
        }
        const isQcSpecial = state.beamType === 'container_spreader'
            && (state.stsFleetFamily === 'hook_beam' || state.stsFleetFamily === 'headblock');
        if (isQcSpecial && c.role === 'upper') {
            c.L0 = c.designL0 = phy._qcHoistFallL0 || 0.88;
            return;
        }
        const isLbDirectTopPin = c.role === 'upper' && state.beamType === 'lifting_beam' && state.liftingBeamTopMode === 'direct_hook';
        const isLbDirectBotPin = c.role === 'leg' && state.beamType === 'lifting_beam' && state.liftingBeamBottomMode === 'direct';
        let nominal;
        // User-edited manual length overrides temporary held snapshot; Nhớm hold still wins for unedited cables.
        if (isLbDirectTopPin) nominal = 0.04;
        else if (isLbDirectBotPin) nominal = 0.12;
        else if (userEditedAfterHold) nominal = item.lengthM;
        else if (held != null) nominal = held;
        else if (customLength) nominal = item.lengthM;
        else if (isQcSpecial && c.role === 'hanger' && phy._qcLayout?.tier1?.lengthM) nominal = phy._qcLayout.tier1.lengthM;
        else if (isQcSpecial && c.role === 'leg' && (phy._qcLayout?.tier2?.lengthM || phy._qcLayout?.tier1?.lengthM)) {
            nominal = phy._qcLayout.tier2 ? phy._qcLayout.tier2.lengthM : phy._qcLayout.tier1.lengthM;
        }
        else if (c.role === 'upper') nominal = spec.topLeg;
        else if (c.role === 'hanger') {
            const mastFallback = isThreeTier(state.beamType)
                ? Math.max(0.6, (spec.mast || 4.0) * 0.5)
                : Math.max(0.3, spec.mast || 2.0);
            nominal = (state.hangerSlingLength != null)
                ? state.hangerSlingLength
                : (spec.hanger || c.designL0 || mastFallback);
        }
        else nominal = spec.lower;
        const directLink = isLbDirectTopPin || isLbDirectBotPin
            || (c.role === 'leg' && typeof isStsDirectAttach === 'function' && isStsDirectAttach());
        const minL0 = directLink ? 0.04 : 0.2;
        c.L0 = Math.max(minL0, nominal + turn);
        if (c.role !== 'hanger' || customLength) c.designL0 = c.L0;
    });
}

export function applyBeamVisuals(deps) {
    const { phy, spreaderRootGroup, updateStsHeadblockVisual } = deps;
    if (!phy.rigLive) seedBeamsFromKinematic(deps);
    syncCableRest(false, deps);
    (phy.beams || []).forEach(b => {
        if (!b.group) return;
        b.group.position.copy(b.x);
        b.group.quaternion.copy(b.q);
        b.group.scale.set(1, 1, 1);
    });
    if (spreaderRootGroup && phy.beams && phy.beams.length) {
        spreaderRootGroup.position.set(0, 0, 0);
        spreaderRootGroup.quaternion.identity();
        spreaderRootGroup.scale.set(1, 1, 1);
    }
    if (typeof updateStsHeadblockVisual === 'function') updateStsHeadblockVisual();
}
