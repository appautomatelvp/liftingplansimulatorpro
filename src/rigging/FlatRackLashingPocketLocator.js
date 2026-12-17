// @purpose: Định vị lỗ móc chằng buộc (lashing pockets) vật lý màu đen trên dầm biên Base_Frame Flat Rack để neo dây lashing khớp thực tế theo chiều dài kiện OOG
import * as THREE from 'three';

const _invGroup = new THREE.Matrix4();
const _toGroup = new THREE.Matrix4();
const _v = new THREE.Vector3();

function buildFallbackPockets(L, W, H, deckTopY) {
  const maxY = deckTopY - 0.025;
  const z = +(Math.max(0.4, W * 0.5 - 0.014)).toFixed(4);
  if (L < 8.0) {
    const xs = [-2.194, -1.282, -0.439, 0.439, 1.282, 2.194];
    return xs.map((x) => ({
      x,
      y: +Math.min(maxY, -H * 0.5 + (Math.abs(Math.abs(x) - 1.282) < 0.1 ? 0.215 : 0.328)).toFixed(4),
      z
    }));
  }
  const xs = L >= 13.0
    ? [-6.020, -5.261, -4.092, -2.923, -1.754, -0.585, 0.585, 1.754, 2.923, 4.092, 5.261, 6.020]
    : [-5.261, -4.092, -2.923, -1.754, -0.585, 0.585, 1.754, 2.923, 4.092, 5.261];
  const y = +Math.min(maxY, -H * 0.5 + 0.586).toFixed(4);
  return xs.map((x) => ({ x, y, z }));
}

function clusterSortedPocketPoints(pts, halfW) {
  if (!pts.length) return [];
  pts.sort((a, b) => a.x - b.x);
  const pockets = [];
  let grp = [pts[0]];
  const flushGroup = (arr) => {
    const minX = arr[0].x;
    const maxX = arr[arr.length - 1].x;
    const widthX = maxX - minX;
    if (widthX < 0.045 || widthX > 0.24) return;
    let sumY = 0;
    let maxAbsZ = 0;
    for (const p of arr) {
      sumY += p.y;
      if (p.absZ > maxAbsZ) maxAbsZ = p.absZ;
    }
    pockets.push({
      x: +((minX + maxX) * 0.5).toFixed(4),
      y: +(sumY / arr.length).toFixed(4),
      z: +Math.min(halfW - 0.010, Math.max(halfW - 0.045, maxAbsZ - 0.004)).toFixed(4)
    });
  };
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].x - pts[i - 1].x > 0.12) {
      flushGroup(grp);
      grp = [pts[i]];
    } else {
      grp.push(pts[i]);
    }
  }
  flushGroup(grp);
  return pockets;
}

/** Extracts physical recessed dark_steel lashing pockets along the Flat Rack Base_Frame side girders (or accurate SI fallback). */
export function extractPhysicalFlatRackLashingPockets(group, { L = 12.192, W = 2.438, H = 2.591, deckTopY = 0 } = {}) {
  if (!group) return buildFallbackPockets(L, W, H, deckTopY);
  group.updateMatrixWorld(true);
  _invGroup.copy(group.matrixWorld).invert();
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const posPts = [];
  const negPts = [];

  group.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
    let cur = obj;
    let skip = false;
    while (cur && cur !== group) {
      const nm = cur.name || '';
      if (/flatRackOogCargo|flatRackBrokenStraps|EndWall|MaritimeTagsGroup|isoGlbPlaceholder/i.test(nm)) {
        skip = true;
        break;
      }
      cur = cur.parent;
    }
    if (skip) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const hasDarkSteel = mats.some((m) => /dark_steel/i.test(m?.name || ''));
    if (!hasDarkSteel) return;

    const pos = obj.geometry.attributes.position;
    _toGroup.copy(_invGroup).multiply(obj.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(_toGroup);
      const absZ = Math.abs(_v.z);
      if (absZ < halfW - 0.045 || absZ > halfW + 0.025) continue;
      if (Math.abs(_v.x) > halfL - 0.22) continue;
      if (_v.y > deckTopY + 0.035 || _v.y < -H * 0.5 + 0.08) continue;
      const rec = { x: _v.x, y: _v.y, absZ };
      if (_v.z >= 0) posPts.push(rec);
      else negPts.push(rec);
    }
  });

  const posPockets = clusterSortedPocketPoints(posPts, halfW);
  const negPockets = clusterSortedPocketPoints(negPts, halfW);
  const chosen = posPockets.length >= negPockets.length ? posPockets : negPockets;
  if (chosen.length >= 4) return chosen;
  return buildFallbackPockets(L, W, H, deckTopY);
}

/** Selects active physical pockets matching the OOG cargo span [minX, maxX] and maps strap cargo X to crate bounds. */
export function selectActiveLashingPocketsForCargo(pockets, { cL = 4.0, offsetX = 0 } = {}) {
  const list = Array.isArray(pockets) && pockets.length ? [...pockets].sort((a, b) => a.x - b.x) : [];
  if (!list.length) return [];

  const halfCargoL = Math.max(0.25, cL * 0.5);
  const minX = offsetX - halfCargoL;
  const maxX = offsetX + halfCargoL;
  const safePad = Math.min(0.14, halfCargoL * 0.35);

  const selected = [];
  const usedIdx = new Set();
  for (let i = 0; i < list.length; i++) {
    if (list[i].x >= minX - 0.12 && list[i].x <= maxX + 0.12) {
      selected.push(i);
      usedIdx.add(i);
    }
  }

  // Ensure flanking pockets anchor cargo ends cleanly when cargo extends far past innermost pocket
  if (selected.length === 0) {
    let leftIdx = -1;
    let rightIdx = -1;
    for (let i = 0; i < list.length; i++) {
      if (list[i].x <= offsetX) leftIdx = i;
      if (rightIdx === -1 && list[i].x >= offsetX) rightIdx = i;
    }
    if (leftIdx >= 0) { selected.push(leftIdx); usedIdx.add(leftIdx); }
    if (rightIdx >= 0 && !usedIdx.has(rightIdx)) { selected.push(rightIdx); usedIdx.add(rightIdx); }
    if (selected.length < 2 && list.length >= 2) {
      const nearest = list.map((p, i) => ({ i, d: Math.abs(p.x - offsetX) })).sort((a, b) => a.d - b.d);
      for (const item of nearest) {
        if (!usedIdx.has(item.i)) { selected.push(item.i); usedIdx.add(item.i); }
        if (selected.length >= 2) break;
      }
    }
  } else {
    selected.sort((a, b) => a - b);
    const firstIdx = selected[0];
    if (firstIdx > 0 && (list[firstIdx].x - minX > 0.45 || selected.length < 2) && minX - list[firstIdx - 1].x <= 1.30) {
      selected.unshift(firstIdx - 1);
      usedIdx.add(firstIdx - 1);
    }
    const lastIdx = selected[selected.length - 1];
    if (lastIdx < list.length - 1 && (maxX - list[lastIdx].x > 0.45 || selected.length < 2) && list[lastIdx + 1].x - maxX <= 1.30) {
      selected.push(lastIdx + 1);
      usedIdx.add(lastIdx + 1);
    }
  }

  selected.sort((a, b) => a - b);
  return selected.map((idx, k) => {
    const p = list[idx];
    const strapCargoX = Math.max(minX + safePad, Math.min(maxX - safePad, p.x));
    return {
      index: k,
      strapCargoX: +strapCargoX.toFixed(4),
      pocketX: p.x,
      pocketY: p.y,
      pocketZ: p.z
    };
  });
}
