// @purpose: Khóa quyền ghi đơn nguồn physicsAuthority ('rapier' vs 'legacy') ngăn bộ giải cũ ghi đè position/quaternion trong dynamic_event/Sandbox & khóa đệm đỡ không lún trên moóc/đà kê
import * as THREE from 'three';
import { getTransportDeckSupportY, getCachedTransferLayout } from '../graphics/TransportRigBuilder.js';

const _b = new THREE.Box3();

export function isRapierAuthoritative(state = null, phy = null) {
  if (phy?.physicsAuthority === 'rapier') return true;
  if (state?.autonomousSandboxMode) return true;
  if (typeof window !== 'undefined' && window.SafeLiftUnifiedPhysics?.isControlling?.()) return true;
  return false;
}

export function setPhysicsAuthority(phy, authority = 'legacy') {
  if (phy) phy.physicsAuthority = authority === 'rapier' ? 'rapier' : 'legacy';
}

/**
 * Ensures non-ISO and ISO cargo seated in normal_hoist NEVER sink into FLATBED_STD_40FT or visible Timber_Dunnage.
 */
export function resolveActiveCargoSupportY({ state, phy, scene } = {}) {
  let maxY = 0;
  const cx = phy?.cargoPos?.x || 0, cz = phy?.cargoPos?.z || 0;
  const hL = Math.max(0.5, (Number(state?.L) || 6) * 0.5), hW = Math.max(0.4, (Number(state?.W) || 2.4) * 0.5);

  if (state?.transportMode && state.transportMode !== 'none') {
    const trY = getTransportDeckSupportY(cx, cz, state);
    if (trY > maxY) maxY = trY;
    const fleet = scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
    const trBody = fleet?.getObjectByName?.('TransportRig_A')?.getObjectByName?.('TransportTrailerBody_A');
    const env = trBody?.children?.[0]?.userData?.clearDeckEnvelope;
    const layout = getCachedTransferLayout(state);
    const fp = layout?.rigs?.[0]?.transform?.deckFootprintWorld;
    const inFoot = !fp || (cx >= fp.minX - 0.5 && cx <= fp.maxX + 0.5 && cz >= fp.minZ - 0.5 && cz <= fp.maxZ + 0.5);
    if (inFoot && Number.isFinite(env?.measuredDeckTopY) && env.measuredDeckTopY > maxY) maxY = env.measuredDeckTopY;
  }

  const dunnage = scene?.getObjectByName?.('Timber_Dunnage');
  if (dunnage?.visible) {
    dunnage.updateMatrixWorld(true);
    dunnage.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry) return;
      _b.setFromObject(o);
      if (_b.isEmpty() || _b.max.y >= 0.65) return;
      if (Math.min(cx + hL, _b.max.x) > Math.max(cx - hL, _b.min.x) + 0.05
        && Math.min(cz + hW, _b.max.z) > Math.max(cz - hW, _b.min.z) + 0.05) {
        if (_b.max.y > maxY) maxY = _b.max.y;
      }
    });
  }
  return maxY;
}
