// @purpose: Đo thực tế 4 thanh khóa (Rod #1..#4), cụm tay gạt ngang + tai khóa Rod #3 & chia 4 khoang cửa sau chuẩn ISO 6346 (Bay L1/L2/R1/R2) 0mm chồng đè
export function measureDoorPivotHardware(THREE, doorNode, isLeft) {
  const sign = isLeft ? -1 : 1;
  const fallback = {
    outerX: 0.012, minY: 0.02, maxY: 2.27,
    outerRodZ: sign * 0.47, innerRodZ: sign * 0.93, rodHalfW: 0.028,
    handleBarY: 0.600, handleY: 0.640,
    haspX: 0.041, haspY: 0.640, haspZ: sign * 0.748,
    camX: 0.038, camY: 0.040, camZ: sign * 0.923,
    camBottomY: 0.040
  };
  if (!doorNode) return fallback;

  let panelMaxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const rodZBuckets = new Map();
  const handlePts = [];
  const haspPts = [];
  const camPts = [];

  doorNode.updateMatrixWorld?.(true);
  const invDoor = THREE ? new THREE.Matrix4().copy(doorNode.matrixWorld).invert() : null;
  const localMat = THREE ? new THREE.Matrix4() : null;
  const tmpV = THREE ? new THREE.Vector3() : null;

  doorNode.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    const matName = String(Array.isArray(m.material) ? m.material[0]?.name : m.material?.name || '');
    if (/left_door_stencil|right_door_stencil/i.test(matName)) {
      m.visible = false; // Hide legacy corrupted/clipped GLB stencil primitive (0 black dots!)
      return;
    }
    const pos = m.geometry.attributes?.position;
    if (!pos) return;
    if (localMat && invDoor) localMat.copy(invDoor).multiply(m.matrixWorld);
    if (/corten_paint|reefer_cladding/i.test(matName)) {
      m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox?.clone();
      if (bb) {
        if (localMat) bb.applyMatrix4(localMat);
        if (bb.max.x > panelMaxX) panelMaxX = bb.max.x;
        if (bb.min.y < minY) minY = bb.min.y;
        if (bb.max.y > maxY) maxY = bb.max.y;
      }
    } else if (/dark_steel|galv_steel/i.test(matName)) {
      const isDark = /dark_steel/i.test(matName);
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (tmpV && localMat) { tmpV.set(x, y, z).applyMatrix4(localMat); x = tmpV.x; y = tmpV.y; z = tmpV.z; }
        const sz = sign * z;
        if (y > 0.35 && y < 2.05 && sz > 0.25 && sz < 1.02) {
          const b = Math.round(z * 50) / 50;
          rodZBuckets.set(b, (rodZBuckets.get(b) || 0) + 1);
        }
        // Scan exact horizontal handle bar on inner locking rod (Rod #3 on right door)
        if (!isDark && x > 0.030 && y >= 0.50 && y <= 0.68 && sz >= 0.55 && sz <= 0.90) {
          handlePts.push([x, y, z]);
        }
        // Scan exact retainer hasp latch plate on horizontal handle bar
        if (isDark && x > 0.024 && y >= 0.58 && y <= 0.72 && sz >= 0.66 && sz <= 0.84) {
          haspPts.push([x, y, z]);
        }
        // Scan exact lower TIR cam-keeper eyelet at foot of inner locking rod
        if (!isDark && x > 0.024 && y >= -0.04 && y <= 0.14 && sz >= 0.86 && sz <= 0.99) {
          camPts.push([x, y, z]);
        }
      }
    }
  });

  let outerRodZ = fallback.outerRodZ;
  let innerRodZ = fallback.innerRodZ;
  if (rodZBuckets.size >= 2) {
    const nearOuter = [...rodZBuckets.entries()].filter(([z]) => sign * z > 0.35 && sign * z < 0.60).sort((a, b) => b[1] - a[1]);
    const nearInner = [...rodZBuckets.entries()].filter(([z]) => sign * z > 0.82 && sign * z < 1.02).sort((a, b) => b[1] - a[1]);
    if (nearOuter.length) outerRodZ = nearOuter[0][0];
    if (nearInner.length) innerRodZ = nearInner[0][0];
  }

  const outerX = Number.isFinite(panelMaxX) ? panelMaxX : fallback.outerX;
  const resolvedMinY = Number.isFinite(minY) ? minY : fallback.minY;
  const resolvedMaxY = Number.isFinite(maxY) ? maxY : fallback.maxY;

  const avgAxis = (pts, idx, def) => (pts.length ? pts.reduce((s, p) => s + p[idx], 0) / pts.length : def);
  const handleBarY = +avgAxis(handlePts, 1, Math.min(resolvedMinY + 0.58, 0.600)).toFixed(4);
  const haspX = +Math.max(outerX + 0.025, avgAxis(haspPts, 0, outerX + 0.029)).toFixed(4);
  const haspY = +avgAxis(haspPts, 1, handleBarY + 0.040).toFixed(4);
  const haspZ = +avgAxis(haspPts, 2, outerRodZ + sign * 0.28).toFixed(4);
  const camX = +Math.max(outerX + 0.024, avgAxis(camPts, 0, outerX + 0.026)).toFixed(4);
  const camY = +Math.max(resolvedMinY + 0.015, avgAxis(camPts, 1, resolvedMinY + 0.025)).toFixed(4);
  const camZ = +avgAxis(camPts, 2, innerRodZ).toFixed(4);

  return {
    outerX, minY: resolvedMinY, maxY: resolvedMaxY,
    outerRodZ, innerRodZ, rodHalfW: 0.028,
    handleBarY, handleY: haspY,
    haspX, haspY, haspZ,
    camX, camY, camZ,
    camBottomY: camY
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
