// @purpose: Đo thực tế 4 thanh khóa (Rod #1..#4) & chia 4 khoang cửa sau chuẩn ISO 6346 (Bay L1/L2/R1/R2) không chồng đè 0mm
export function measureDoorPivotHardware(THREE, doorNode, isLeft) {
  const fallback = isLeft
    ? { outerX: 0.012, minY: 0.02, maxY: 2.27, outerRodZ: -0.47, innerRodZ: -0.93, rodHalfW: 0.028, handleY: 0.88, haspZ: -0.75, camBottomY: 0.14 }
    : { outerX: 0.012, minY: 0.02, maxY: 2.27, outerRodZ: 0.47, innerRodZ: 0.93, rodHalfW: 0.028, handleY: 0.88, haspZ: 0.75, camBottomY: 0.14 };
  if (!doorNode) return fallback;

  let panelMaxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const rodZBuckets = new Map();

  doorNode.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    const matName = String(Array.isArray(m.material) ? m.material[0]?.name : m.material?.name || '');
    if (/left_door_stencil|right_door_stencil/i.test(matName)) {
      m.visible = false; // Hide legacy corrupted/clipped GLB stencil primitive (0 black dots!)
      return;
    }
    const pos = m.geometry.attributes?.position;
    if (!pos) return;
    if (/corten_paint|reefer_cladding/i.test(matName)) {
      m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox;
      if (bb) {
        if (bb.max.x > panelMaxX) panelMaxX = bb.max.x;
        if (bb.min.y < minY) minY = bb.min.y;
        if (bb.max.y > maxY) maxY = bb.max.y;
      }
    } else if (/dark_steel|galv_steel/i.test(matName)) {
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const z = pos.getZ(i);
        if (y > 0.35 && y < 2.05 && Math.abs(z) > 0.25 && Math.abs(z) < 1.02) {
          const b = Math.round(z * 50) / 50;
          rodZBuckets.set(b, (rodZBuckets.get(b) || 0) + 1);
        }
      }
    }
  });

  let outerRodZ = fallback.outerRodZ;
  let innerRodZ = fallback.innerRodZ;
  if (rodZBuckets.size >= 2) {
    const sign = isLeft ? -1 : 1;
    const nearOuter = [...rodZBuckets.entries()].filter(([z]) => sign * z > 0.35 && sign * z < 0.60).sort((a, b) => b[1] - a[1]);
    const nearInner = [...rodZBuckets.entries()].filter(([z]) => sign * z > 0.82 && sign * z < 1.02).sort((a, b) => b[1] - a[1]);
    if (nearOuter.length) outerRodZ = nearOuter[0][0];
    if (nearInner.length) innerRodZ = nearInner[0][0];
  }

  return {
    outerX: Number.isFinite(panelMaxX) ? panelMaxX : fallback.outerX,
    minY: Number.isFinite(minY) ? minY : fallback.minY,
    maxY: Number.isFinite(maxY) ? maxY : fallback.maxY,
    outerRodZ, innerRodZ, rodHalfW: 0.028,
    handleY: Number.isFinite(minY) ? minY + 0.84 : 0.88,
    haspZ: isLeft ? outerRodZ - 0.28 : outerRodZ + 0.28,
    camBottomY: Number.isFinite(minY) ? minY + 0.12 : 0.14
  };
}

export function computeIsoDoorBayLayout({ leftHw, rightHw, isHighCube = false } = {}) {
  const lh = leftHw || { outerX: 0.012, minY: 0.02, maxY: 2.27, outerRodZ: -0.47, innerRodZ: -0.93, rodHalfW: 0.028 };
  const rh = rightHw || { outerX: 0.012, minY: 0.02, maxY: 2.27, outerRodZ: 0.47, innerRodZ: 0.93, rodHalfW: 0.028 };
  const margin = 0.026; // >= 25mm guaranteed clearance to locking rods
  const doorTop = lh.maxY;

  const bayL1 = { zMin: lh.outerRodZ + lh.rodHalfW + margin, zMax: -0.04, yMin: lh.minY + 0.06, yMax: doorTop - 0.08 };
  const bayL2 = { zMin: lh.innerRodZ + lh.rodHalfW + margin, zMax: lh.outerRodZ - lh.rodHalfW - margin, yMin: lh.minY + 0.06, yMax: doorTop - 0.08 };
  const bayR2 = { zMin: 0.045, zMax: rh.outerRodZ - rh.rodHalfW - margin, yMin: rh.minY + 0.06, yMax: doorTop - 0.08 };
  const bayR1 = { zMin: rh.outerRodZ + rh.rodHalfW + margin, zMax: rh.innerRodZ - rh.rodHalfW - margin, yMin: rh.minY + 0.06, yMax: doorTop - 0.08 };

  const l1CenterZ = (bayL1.zMin + bayL1.zMax) * 0.5;
  const l2CenterZ = (bayL2.zMin + bayL2.zMax) * 0.5;
  const cscRect = { zMin: l1CenterZ - 0.118, zMax: l1CenterZ + 0.118, yMin: lh.minY + 0.18, yMax: lh.minY + 0.45 };
  const imdgRect = { zMin: l2CenterZ - 0.162, zMax: l2CenterZ + 0.162, yMin: lh.minY + 0.94, yMax: lh.minY + 1.264 };
  const idRect = { zMin: bayR2.zMin, zMax: bayR1.zMax, yMin: doorTop - 0.48, yMax: doorTop - 0.14 };
  const weightRect = { zMin: bayR2.zMin, zMax: bayR1.zMax, yMin: doorTop - 1.32, yMax: doorTop - 0.62 };

  return {
    leftHw: lh, rightHw: rh, isHighCube,
    bayL1, bayL2, bayR1, bayR2,
    cscRect, imdgRect, idRect, weightRect,
    leftRods: [
      { id: 'Rod1', zMin: lh.outerRodZ - lh.rodHalfW, zMax: lh.outerRodZ + lh.rodHalfW },
      { id: 'Rod2', zMin: lh.innerRodZ - lh.rodHalfW, zMax: lh.innerRodZ + lh.rodHalfW }
    ],
    rightRods: [
      { id: 'Rod4', zMin: rh.outerRodZ - rh.rodHalfW, zMax: rh.outerRodZ + rh.rodHalfW },
      { id: 'Rod3', zMin: rh.innerRodZ - rh.rodHalfW, zMax: rh.innerRodZ + rh.rodHalfW }
    ]
  };
}
