// @purpose: Chặn 0.0mm xích/cáp chùng xuyên cửa container 22U6, vách đầu Flat Rack 22P1/42P1, sàn + OOG Platform 42P0/29P0 & góc OOG 42P3 bằng bao đa khối + đoạn giữa
const CLOSED_ISO_BOX_RE = /^(container|container_20ft_glb|iso20hc|iso40|container_40ft_glb|iso40hc|iso45hc|container10|iso53hc|reefer|reefer20|reefer40|reefer45hc|halfheight|drybulk|palletwide40|palletwide45|sideopen20|sideopen45hc|doubleend20|curtainside40|ventilated20|crate)$/i;
const HARDTOP_BOX_RE = /^(hardtop20|hardtop40|hardtop40hc)$/i;
const FLATRACK_RE = /^(flatrack|flatrack20|flatrack40hc|flatrack45hc|flatrack20fixed|flatrack40fixed)$/i;
const PLATFORM_RE = /^(platform|platform20)$/i;

export function isClosedBoxIsoCargo(state = {}) {
  const ct = String(state?.cargoType || '');
  if (CLOSED_ISO_BOX_RE.test(ct)) return true;
  if (HARDTOP_BOX_RE.test(ct) && state?.isoVariant !== 'openRoof') return true;
  return false;
}

export function isDeckOogCargoType(state = {}) {
  const ct = String(state?.cargoType || '');
  return FLATRACK_RE.test(ct) || PLATFORM_RE.test(ct);
}

/**
 * Collects exact cargo-local compound OBB solids (including Platform full deck,
 * Flat Rack end-wall headboards, OOG crate, and all closed ISO container shells).
 */
export function collectCargoCompoundLocalObbs(state = {}, phy = {}, padM = 0.032, resolveDeckOogGeometry = null) {
  const p = Math.max(0.015, Number(padM) || 0.032);
  const L = Math.max(0.5, Number(state.L) || 6.0);
  const W = Math.max(0.4, Number(state.W) || 2.4);
  const H = Math.max(0.4, Number(state.H) || 2.5);
  const ct = String(state.cargoType || '');
  const obbs = [];

  if (isClosedBoxIsoCargo(state)) {
    obbs.push({ cx: 0, cy: 0, cz: 0, hx: L * 0.5 + p, hy: H * 0.5 + p, hz: W * 0.5 + p, noBottomPush: false });
    return obbs;
  }

  const isFr = FLATRACK_RE.test(ct);
  const isPlat = PLATFORM_RE.test(ct);
  if (isFr || isPlat) {
    const deckH = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : (isPlat ? 0.646 : 0.620);
    const effDeckH = Math.min(H, Math.max(0.28, deckH));
    const deckTopY = -H * 0.5 + effDeckH;
    // Full length/width steel base deck (prevents slack chains dipping under Platform or FlatRack deck!)
    obbs.push({
      cx: 0, cy: -H * 0.5 + effDeckH * 0.5, cz: 0,
      hx: L * 0.5 + p, hy: effDeckH * 0.5 + p, hz: W * 0.5 + p,
      noBottomPush: true
    });
    const isFixedEnd = ct === 'flatrack20fixed' || ct === 'flatrack40fixed';
    const isCollapsed = isPlat || (!isFixedEnd && state.isoVariant === 'collapsed');
    if (isFr && !isCollapsed) {
      const wallHx = 0.145 + p;
      [-1, 1].forEach((sx) => {
        obbs.push({
          cx: sx * (L * 0.5 - 0.145), cy: 0, cz: 0,
          hx: wallHx, hy: H * 0.5 + p, hz: W * 0.5 + p,
          noBottomPush: false
        });
      });
    }
    const st = phy?.oogState?.status || 'secured';
    if (state.oogHasCargo !== false && st !== 'falling' && st !== 'grounded') {
      const geom = typeof resolveDeckOogGeometry === 'function' ? resolveDeckOogGeometry(L, W, H, deckTopY) : null;
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const cL = geom ? geom.cL : clamp(Number(state.oogCargoL) || L * 0.72, 1.2, 14.5);
      const cW = geom ? geom.cW : clamp(Number(state.oogCargoW) || W * 1.28, 0.9, 5.2);
      const cH = (geom ? geom.cH : clamp(Number(state.oogCargoH) || H * 1.08, 0.6, 4.8)) + 0.09;
      const dunnageTopY = deckTopY + (geom ? geom.dunnageH : 0.12) + 0.01;
      const ox = (geom ? geom.offsetX : (Number(state.oogCargoOffsetX) || 0)) + (st === 'sliding' && phy.oogState ? phy.oogState.localPos.x : 0);
      const oz = (geom ? geom.offsetZ : (Number(state.oogCargoOffsetZ) || 0)) + (st === 'sliding' && phy.oogState ? phy.oogState.localPos.z : 0);
      obbs.push({
        cx: ox, cy: dunnageTopY + cH * 0.5, cz: oz,
        hx: cL * 0.5 + p, hy: cH * 0.5 + p, hz: cW * 0.5 + p,
        noBottomPush: true
      });
    }
  }
  return obbs;
}

function ejectLocalPtFromObb(loc, obb, skin = 0.008) {
  const dx = obb.hx - Math.abs(loc.x - obb.cx);
  const dyTop = (obb.cy + obb.hy) - loc.y;
  const dyBot = loc.y - (obb.cy - obb.hy);
  const dz = obb.hz - Math.abs(loc.z - obb.cz);
  if (dx <= 0 || dyTop <= 0 || dyBot <= 0 || dz <= 0) return false;

  // Never eject downward out the bottom of a cargo deck or OOG box sitting on deck!
  const allowBot = !obb.noBottomPush;
  let best = dyTop;
  let axis = 'top';
  if (allowBot && dyBot < best) { best = dyBot; axis = 'bot'; }
  if (dx < best) { best = dx; axis = 'x'; }
  if (dz < best) { best = dz; axis = 'z'; }

  if (axis === 'top') loc.y = obb.cy + obb.hy + skin;
  else if (axis === 'bot') loc.y = obb.cy - obb.hy - skin;
  else if (axis === 'x') loc.x = obb.cx + (Math.sign(loc.x - obb.cx) || 1) * (obb.hx + skin);
  else loc.z = obb.cz + (Math.sign(loc.z - obb.cz) || 1) * (obb.hz + skin);
  return true;
}

/**
 * Resolves both node and segment-midpoint penetrations against compound cargo OBBs
 * (blocks diagonal edge cutting across Flat Rack headboards, 22U6 doors, and OOG corners).
 */
export function projectPolylineOutsideCargoObbs(THREE, pts, {
  state, phy, padM = 0.032, resolveDeckOogGeometry = null, endLockA = null, endLockB = null, floorYSampler = null
} = {}) {
  if (!THREE || !Array.isArray(pts) || pts.length < 3 || !phy?.cargoPos || !phy?.cargoQuat) return pts;
  const obbs = collectCargoCompoundLocalObbs(state, phy, padM, resolveDeckOogGeometry);
  if (!obbs.length) return pts;

  const invQ = phy.cargoQuat.clone().invert();
  const q = phy.cargoQuat;
  const cPos = phy.cargoPos;
  const loc = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const N = pts.length - 1;

  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < N; i++) {
      loc.copy(pts[i]).sub(cPos).applyQuaternion(invQ);
      let pushed = false;
      for (let o = 0; o < obbs.length; o++) {
        if (ejectLocalPtFromObb(loc, obbs[o], 0.008)) pushed = true;
      }
      if (pushed) pts[i].copy(loc).applyQuaternion(q).add(cPos);
      if (typeof floorYSampler === 'function') {
        const minY = floorYSampler(pts[i].x, pts[i].z) + Math.max(0.02, padM);
        if (pts[i].y < minY) pts[i].y = minY;
      }
    }
    // Segment midpoint anti-chord-cut check (pushes adjacent interior nodes outward off 3D corners!)
    for (let i = 0; i < N; i++) {
      mid.lerpVectors(pts[i], pts[i + 1], 0.5);
      loc.copy(mid).sub(cPos).applyQuaternion(invQ);
      const before = loc.clone();
      let segHit = false;
      for (let o = 0; o < obbs.length; o++) {
        if (ejectLocalPtFromObb(loc, obbs[o], 0.010)) segHit = true;
      }
      if (!segHit) continue;
      const deltaW = loc.sub(before).applyQuaternion(q);
      if (i > 0) pts[i].addScaledVector(deltaW, 0.72);
      if (i + 1 < N) pts[i + 1].addScaledVector(deltaW, 0.72);
    }
    if (endLockA) pts[0].copy(endLockA);
    if (endLockB) pts[N].copy(endLockB);
  }
  return pts;
}
