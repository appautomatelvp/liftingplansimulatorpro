// @purpose: Chặn 0.0mm xích/cáp chùng xuyên cửa 22U6, bạt vồng Open-Top 22U1/28U1, vách Flat Rack & sàn/OOG Platform 42P0
import { computeExactOpenTopTarpLocalY } from '../../../core/CargoTarpAndBeamObstacleHelper.js';

const CLOSED_ISO_BOX_RE = /^(container|container_20ft_glb|iso20hc|iso40|container_40ft_glb|iso40hc|iso45hc|container10|iso53hc|reefer|reefer20|reefer40|reefer45hc|drybulk|palletwide40|palletwide45|sideopen20|sideopen45hc|doubleend20|curtainside40|ventilated20|crate)$/i;
const HARDTOP_BOX_RE = /^(hardtop20|hardtop40|hardtop40hc)$/i;
const OPENTOP_RE = /^(opentop20|opentop40|opentop40hc|halfheight)$/i;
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

  const isOpenTop = OPENTOP_RE.test(ct) || (HARDTOP_BOX_RE.test(ct) && state?.isoVariant === 'openRoof') || /^(22u1|28u1|42u1|45u1)$/i.test(String(state.isoCode || ''));
  if (isOpenTop) {
    obbs.push({ cx: 0, cy: 0, cz: 0, hx: L * 0.5 + p, hy: H * 0.5 + p, hz: W * 0.5 + p, noBottomPush: true, isOpenTop: true });
    return obbs;
  }

  const isFr = FLATRACK_RE.test(ct);
  const isPlat = PLATFORM_RE.test(ct);
  if (isFr || isPlat) {
    const minDeck = isPlat ? 0.646 : (L < 8 ? 0.365 : 0.650);
    const deckH = Math.max(minDeck, Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : minDeck);
    const effDeckH = Math.min(H, Math.max(0.28, deckH));
    const deckTopY = -H * 0.5 + effDeckH;
    // Full length/width steel base deck (prevents slack chains dipping under Platform or FlatRack deck!)
    obbs.push({
      cx: 0, cy: -H * 0.5 + effDeckH * 0.5, cz: 0,
      hx: L * 0.5 + p, hy: effDeckH * 0.5 + p, hz: W * 0.5 + p,
      noBottomPush: true, underDeckClamp: true
    });
    const isFixedEnd = ct === 'flatrack20fixed' || ct === 'flatrack40fixed';
    const isCollapsed = isPlat || (!isFixedEnd && state.isoVariant === 'collapsed');
    if (isFr && !isCollapsed) {
      const wallHx = 0.155 + p;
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
      const cH = (geom ? geom.cH : clamp(Number(state.oogCargoH) || H * 1.08, 0.6, 4.8));
      const dunnageTopY = deckTopY + (geom ? geom.dunnageH : 0.12) + 0.01;
      const ox = (geom ? geom.offsetX : (Number(state.oogCargoOffsetX) || 0)) + (st === 'sliding' && phy.oogState ? phy.oogState.localPos.x : 0);
      const oz = (geom ? geom.offsetZ : (Number(state.oogCargoOffsetZ) || 0)) + (st === 'sliding' && phy.oogState ? phy.oogState.localPos.z : 0);
      obbs.push({
        cx: ox, cy: dunnageTopY + cH * 0.5, cz: oz,
        hx: cL * 0.5 + p, hy: cH * 0.5 + p, hz: cW * 0.5 + p,
        noBottomPush: true, isOogCrate: true
      });
    }
  }
  return obbs;
}

function ejectLocalPtFromObb(loc, obb, skin = 0.008, state = null, padM = 0.032, allowDeckCatch = true, overheadSling = false) {
  const dx = obb.hx - Math.abs(loc.x - obb.cx);
  const dyTop = (obb.cy + obb.hy) - loc.y;
  const dyBot = loc.y - (obb.cy - obb.hy);
  const dz = obb.hz - Math.abs(loc.z - obb.cz);
  if (obb.isOpenTop && state && dx > 0 && dz > 0 && loc.y >= -obb.hy + 0.10) {
    const tarpY = computeExactOpenTopTarpLocalY(loc.x, loc.z, state, padM);
    if (loc.y < tarpY + skin) {
      const dyTarp = tarpY - loc.y;
      if (dyTarp <= Math.min(dx, dz) + 0.35) { loc.y = tarpY + skin; return true; }
      if (dx < dz) loc.x = obb.cx + (Math.sign(loc.x - obb.cx) || 1) * (obb.hx + skin);
      else loc.z = obb.cz + (Math.sign(loc.z - obb.cz) || 1) * (obb.hz + skin);
      return true;
    }
  }
  if (obb.underDeckClamp && allowDeckCatch && dx > 0.02 && dz > 0.02 && dyTop > 0 && loc.y >= (obb.cy - obb.hy) - 1.25) {
    loc.y = obb.cy + obb.hy + skin;
    return true;
  }
  if (dx <= 0 || dyTop <= 0 || dyBot <= 0 || dz <= 0) return false;

  const allowBot = !obb.noBottomPush;
  let best = dyTop;
  let axis = 'top';
  if (overheadSling && (obb.isOogCrate || !obb.underDeckClamp) && (dyTop <= Math.max(dx, dz) + 0.85 || Math.min(dx, dz) > 0.18)) {
    loc.y = obb.cy + obb.hy + skin;
    return true;
  }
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
  state, phy, padM = 0.032, resolveDeckOogGeometry = null, endLockA = null, endLockB = null, floorYSampler = null, skipBeamId = null
} = {}) {
  if (!THREE || !Array.isArray(pts) || pts.length < 3 || !phy?.cargoPos || !phy?.cargoQuat) return pts;
  const obbs = collectCargoCompoundLocalObbs(state, phy, padM, resolveDeckOogGeometry);
  if (!obbs.length) return pts;

  const invQ = phy.cargoQuat.clone().invert();
  const q = phy.cargoQuat;
  const cPos = phy.cargoPos;
  const loc = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const axVec = new THREE.Vector3();
  const N = pts.length - 1;
  const locA = pts[0].clone().sub(cPos).applyQuaternion(invQ);
  const locB = pts[N].clone().sub(cPos).applyQuaternion(invQ);
  let topObbRoofY = -Infinity;
  for (let o = 0; o < obbs.length; o++) topObbRoofY = Math.max(topObbRoofY, obbs[o].cy + obbs[o].hy);
  const overheadSling = Math.max(locA.y, locB.y) >= topObbRoofY - 0.25;
  const deckObb = obbs.find(o => o.underDeckClamp);
  let allowDeckCatch = Boolean(deckObb);
  if (deckObb) {
    const minEndY = (deckObb.cy - deckObb.hy) - 0.12;
    allowDeckCatch = locA.y >= minEndY && locB.y >= minEndY;
  }
  const beams = Array.isArray(phy?.beams) ? phy.beams : [];
  const beamCaps = [];
  for (let bi = 0; bi < beams.length; bi++) {
    const bm = beams[bi];
    if (!bm?.x || !bm?.q) continue;
    const bid = `beam:${bm.id}`;
    const halfLen = Math.max(0.4, (bm.len || bm.length || state.beamLength || 4) * 0.5);
    axVec.set(bm.axis === 'z' ? 0 : 1, 0, bm.axis === 'z' ? 1 : 0).applyQuaternion(bm.q).normalize();
    beamCaps.push({
      bid, a: bm.x.clone().addScaledVector(axVec, -halfLen), b: bm.x.clone().addScaledVector(axVec, halfLen),
      rad: Math.max(0.13, bm.radius || 0.16) + padM
    });
  }
  const pushFromBeams = (wPt) => {
    let hitAny = false;
    for (let bi = 0; bi < beamCaps.length; bi++) {
      const c = beamCaps[bi];
      if (skipBeamId && c.bid === skipBeamId && (wPt.distanceToSquared(pts[0]) < 0.18 || wPt.distanceToSquared(pts[N]) < 0.18)) continue;
      mid.subVectors(c.b, c.a);
      const l2 = Math.max(1e-8, mid.lengthSq());
      const t = Math.max(0, Math.min(1, loc.subVectors(wPt, c.a).dot(mid) / l2));
      loc.copy(c.a).addScaledVector(mid, t);
      const dVec = wPt.clone().sub(loc), d = dVec.length();
      if (d < c.rad) {
        if (d > 1e-5) dVec.multiplyScalar(1 / d); else dVec.set(0, 1, 0);
        wPt.copy(loc).addScaledVector(dVec, c.rad + 0.006);
        hitAny = true;
      }
    }
    return hitAny;
  };
  let anyPushed = false;

  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < N; i++) {
      loc.copy(pts[i]).sub(cPos).applyQuaternion(invQ);
      let pushed = false;
      for (let o = 0; o < obbs.length; o++) {
        if (ejectLocalPtFromObb(loc, obbs[o], 0.008, state, padM, allowDeckCatch, overheadSling)) pushed = true;
      }
      if (pushed) { pts[i].copy(loc).applyQuaternion(q).add(cPos); anyPushed = true; }
      if (beamCaps.length && pushFromBeams(pts[i])) anyPushed = true;
      if (typeof floorYSampler === 'function') {
        const minY = floorYSampler(pts[i].x, pts[i].z) + Math.max(0.02, padM);
        if (pts[i].y < minY) pts[i].y = minY;
      }
    }
    // Segment sub-sample anti-chord-cut check: snap nearest interior node to the exterior corner edge (never pump y above roof!)
    for (let i = 0; i < N; i++) {
      for (const sFrac of [0.25, 0.5, 0.75]) {
        mid.lerpVectors(pts[i], pts[i + 1], sFrac);
        loc.copy(mid).sub(cPos).applyQuaternion(invQ);
        const before = loc.clone();
        let segHit = false;
        let hitRoofCapY = -Infinity;
        let hitObb = null;
        for (let o = 0; o < obbs.length; o++) {
          if (ejectLocalPtFromObb(loc, obbs[o], 0.010, state, padM, allowDeckCatch, overheadSling)) {
            segHit = true;
            hitObb = obbs[o];
            hitRoofCapY = Math.max(hitRoofCapY, obbs[o].cy + obbs[o].hy + 0.012);
          }
        }
        if (!segHit) continue;
        anyPushed = true;
        const deltaLocY = loc.y - before.y;
        // When segment exits an OBB roof downward toward an outside anchor, move the interior pivot to the OBB outer edge instead of floating upward!
        if (deltaLocY > 0.002 && hitObb && ((i === 0 && i + 1 < N) || (i + 1 === N && i > 0))) {
          const pivIdx = i === 0 ? 1 : N - 1;
          const pivLoc = pts[pivIdx].clone().sub(cPos).applyQuaternion(invQ);
          const dxE = (hitObb.hx + 0.012) - Math.abs(pivLoc.x - hitObb.cx);
          const dzE = (hitObb.hz + 0.012) - Math.abs(pivLoc.z - hitObb.cz);
          if (dxE > 0 && dzE > 0) {
            if (dxE <= dzE) pivLoc.x = hitObb.cx + (Math.sign(locB.x - hitObb.cx || locA.x - hitObb.cx || pivLoc.x) || 1) * (hitObb.hx + 0.012);
            else pivLoc.z = hitObb.cz + (Math.sign(locB.z - hitObb.cz || locA.z - hitObb.cz || pivLoc.z) || 1) * (hitObb.hz + 0.012);
          }
          pivLoc.y = Math.min(Math.max(pivLoc.y, hitObb.cy + hitObb.hy + 0.010), hitRoofCapY);
          pts[pivIdx].copy(pivLoc.applyQuaternion(q).add(cPos));
          break;
        }
        const deltaW = loc.sub(before).applyQuaternion(q);
        if (i > 0) pts[i].addScaledVector(deltaW, 0.55);
        if (i + 1 < N) pts[i + 1].addScaledVector(deltaW, 0.55);
      }
    }
    if (endLockA) pts[0].copy(endLockA);
    if (endLockB) pts[N].copy(endLockB);
  }
  pts._obstacleDraped = Boolean(anyPushed);
  return pts;
}
