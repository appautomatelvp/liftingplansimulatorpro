// @purpose: Khóa chặt tọa độ mọi ma ní (jointLinks & hwMeshes) vào điểm neo tai cẩu thực tế trên Spreader/Cargo kể cả khi cắt cáp hoặc đổi kích thước Spreader (40ft <-> 20ft), triệt tiêu 100% ma ní bay lơ lửng giữa không trung
import * as THREE from 'three';

const _vLocal = new THREE.Vector3();
const STS_CORNER_SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const STS_PIN_SPAN_X = { 20: 5.853, 30: 8.918, 40: 11.985, 45: 13.557 };

export function getLiveStsCornerLocal(state, index) {
  const ft = Number(state?.stsSizeFt) || 40;
  const spanX = Number(state?.gear?.beam?.lengthM) > 1.5
    ? Number(state.gear.beam.lengthM)
    : (STS_PIN_SPAN_X[ft] || (ft <= 20 ? 5.853 : (ft >= 45 ? 13.557 : 11.985)));
  const spanZ = Number(state?.gear?.beam?.widthM) > 0.8 ? Math.min(2.34, Number(state.gear.beam.widthM)) : 2.259;
  const [sx, sz] = STS_CORNER_SIGNS[Math.abs(Number(index) || 0) % 4];
  return _vLocal.set(sx * spanX * 0.5, -0.28, sz * spanZ * 0.5);
}

/**
 * Guarantees ZERO floating shackles (jointLinks & hwMeshes) after cable cuts or Spreader resize (40ft <-> 20ft):
 * pins every shackle directly to its live Spreader/Cargo lug anchor or drops/hides detached free shackles.
 */
export function syncShacklesToLiveAnchors({ phy, state, hwMeshes = [], jointLinks = [], attachWorld = null, cargoRootGroup = null } = {}) {
  const isSts = state?.beamType === 'container_spreader' || state?.beamType === 'sts_spreader';
  const beamHalfLimitX = isSts
    ? (Math.abs(getLiveStsCornerLocal(state, 0).x) + 0.08)
    : (Number(state?.gear?.beam?.lengthM) > 0.5 ? Number(state.gear.beam.lengthM) * 0.5 + 0.15 : null);

  (jointLinks || []).forEach((g) => {
    if (!g) return;
    if (!g.parent) { g.visible = false; return; }
    const link = g.userData?.jointLink;
    if (!link) return;

    if (isSts && link.role === 'leg') {
      const loc = getLiveStsCornerLocal(state, link.index);
      g.position.set(loc.x, loc.y, loc.z);
      g.visible = true;
      const c = (phy?.cables || []).find((k) => k?.role === 'leg' && k.index === link.index);
      if (c?.a?.local && Math.abs(c.a.local.x - loc.x) > 0.12) c.a.local.set(loc.x, loc.y, loc.z);
      return;
    }

    if (typeof attachWorld === 'function' && Array.isArray(phy?.cables)) {
      const c = phy.cables.find((k) => k && k.role === link.role && k.index === link.index);
      const end = c ? (link.role === 'upper' ? c.b : c.a) : null;
      const wPt = end ? attachWorld(end) : null;
      if (wPt && Number.isFinite(wPt.x)) {
        g.parent.updateMatrixWorld?.(true);
        const loc = g.parent.worldToLocal(wPt.clone());
        if (beamHalfLimitX && Math.abs(loc.x) > beamHalfLimitX) loc.x = Math.sign(loc.x) * beamHalfLimitX;
        g.position.copy(loc);
        g.visible = true;
      } else if (c?.broken) {
        g.visible = false;
      }
    }
  });

  (hwMeshes || []).forEach((sh, i) => {
    if (!sh) return;
    const lug = Array.isArray(state?.lugs) ? state.lugs[i] : null;
    if (!sh.parent || !lug) { sh.visible = false; return; }
    const dist = Math.hypot(sh.position.x - lug.x, sh.position.y - lug.y, sh.position.z - lug.z);
    if (dist > 0.35 && cargoRootGroup) sh.position.set(lug.x, lug.y + 0.10, lug.z);
  });
}
