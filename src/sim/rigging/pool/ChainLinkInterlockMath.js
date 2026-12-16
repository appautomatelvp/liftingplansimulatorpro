// @purpose: Toán học lồng móc vòng-qua-lỗ 0mm xuyên thép (P_B = P_barA + (a_B - r_A)*u), xòe cung đáy Master Link, xích mắt ngắn 3d/1.35d, làm mượt đường xích chùng 2 lượt & Parallel Transport 0°/90°

/**
 * Short-link lifting chain geometry normalized to stock bar diameter `d` (meters).
 * - innerLen   = 3.0 * d  (exact recursive ring-to-ring pitch: (a+r) + (a-r) = 2a = innerLen)
 * - innerWidth = 1.35 * d
 * - outerLen   = 5.0 * d
 */
export function getShortLinkChainSpec(d = 0.016) {
  const barDia = Math.max(0.006, Number(d) || 0.016);
  const tubeRadius = barDia * 0.5;
  const innerLen = 3.0 * barDia;
  const innerWidth = 1.35 * barDia;
  const outerLen = 5.0 * barDia;
  const majorRadius = innerWidth * 0.5 + tubeRadius; // 1.175 * d
  const straightHalf = Math.max(0.001, 0.5 * (innerLen - innerWidth)); // 0.825 * d
  const pitch = innerLen;
  return { barDia, tubeRadius, innerLen, innerWidth, outerLen, majorRadius, straightHalf, pitch };
}

function vNorm(x, y, z, fbX = 0, fbY = -1, fbZ = 0) {
  const len = Math.hypot(x, y, z);
  return len > 1e-8 ? [x / len, y / len, z / len] : [fbX, fbY, fbZ];
}
function vCross(ax, ay, az, bx, by, bz) {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}
function vDot(ax, ay, az, bx, by, bz) { return ax * bx + ay * by + az * bz; }

/**
 * True Ring-Through-Ring Interlock (0mm steel penetration):
 * - Parent bar A at `parentBarPos` (bar radius `r_A`, bar tangent `parentBarTangent`).
 * - Child ring B (bar radius `r_B`, inner hollow half-length `a_B > r_A`) pulled along unit vector `u`:
 *     center  P_B       = P_barA + (a_B - r_A) * u
 *     topBar  P_topB    = P_barA - (r_A + r_B) * u  (exact external contact, 0mm overlap)
 *     origin  P_crownB  = P_barA - r_A * u          (inner top crown, local y=0 of ChainEndHardware)
 *     botBar  P_barB    = P_B + (a_B + r_B) * u     (parent bar for next ring in recursive chain)
 * - Child plane normal is strictly aligned with `parentBarTangent` ⊥ `u` so bar A passes through B's hollow eye at 90°.
 */
export function computeRingInterlockPose({
  parentBarPos, parentBarTangent, parentTubeR, childTubeR, childInnerHalf, pullDir
}) {
  const [ux, uy, uz] = vNorm(pullDir.x, pullDir.y, pullDir.z, 0, -1, 0);
  const rA = Math.max(0.004, Number(parentTubeR) || 0.022);
  const rB = Math.max(0.004, Number(childTubeR) || 0.014);
  const aB = Math.max(rA + 0.004, Number(childInnerHalf) || 0.0435);

  const centerOff = aB - rA;
  const center = {
    x: parentBarPos.x + ux * centerOff,
    y: parentBarPos.y + uy * centerOff,
    z: parentBarPos.z + uz * centerOff
  };
  const crownOrigin = {
    x: parentBarPos.x - ux * rA,
    y: parentBarPos.y - uy * rA,
    z: parentBarPos.z - uz * rA
  };
  const topBarCenter = {
    x: parentBarPos.x - ux * (rA + rB),
    y: parentBarPos.y - uy * (rA + rB),
    z: parentBarPos.z - uz * (rA + rB)
  };
  const bottomBarCenter = {
    x: center.x + ux * (aB + rB),
    y: center.y + uy * (aB + rB),
    z: center.z + uz * (aB + rB)
  };

  // Plane normal of child B = projection of parent bar tangent perpendicular to pullDir (so bar A goes 90° through B's hole)
  const [tx, ty, tz] = vNorm(parentBarTangent.x, parentBarTangent.y, parentBarTangent.z, 0, 0, 1);
  const projU = vDot(tx, ty, tz, ux, uy, uz);
  let [nx, ny, nz] = [tx - ux * projU, ty - uy * projU, tz - uz * projU];
  if (Math.hypot(nx, ny, nz) < 1e-6) {
    const [fx, fy, fz] = Math.abs(uy) < 0.9 ? vCross(0, 1, 0, ux, uy, uz) : vCross(1, 0, 0, ux, uy, uz);
    [nx, ny, nz] = [fx, fy, fz];
  }
  const [nnx, nny, nnz] = vNorm(nx, ny, nz, 0, 0, 1);

  return {
    center, crownOrigin, topBarCenter, bottomBarCenter,
    planeNormal: { x: nnx, y: nny, z: nnz },
    pullDir: { x: ux, y: uy, z: uz },
    barToBarDist: rA + rB,
    centerOffset: centerOff
  };
}

/**
 * Computes exact 0mm-penetration Ring-Through-Ring seats along the Master Link bottom semicircle arc
 * for 1..N branches (2-leg / 4-leg), staying strictly on the curved bottom arc (never hitting side legs)
 * and guaranteeing >= 2.4 * r_C spacing between adjacent red coupling links.
 */
export function computeMasterLinkSaddleSeats(branches = [], {
  arcCenter = null,
  center = { x: 0, y: 0, z: 0 },
  planeNormal = { x: 1, y: 0, z: 0 },
  upAxis = { x: 0, y: 1, z: 0 },
  arcRadius = 0.090,
  masterTubeR = 0.022,
  couplingTubeR = 0.014,
  couplingInnerHalf = 0.0435,
  minSpacingFactor = 2.4
} = {}) {
  if (!Array.isArray(branches) || !branches.length) return [];

  const [nx, ny, nz] = vNorm(planeNormal.x, planeNormal.y, planeNormal.z, 1, 0, 0);
  const [ux, uy, uz] = vNorm(upAxis.x, upAxis.y, upAxis.z, 0, 1, 0);
  const [axRaw, ayRaw, azRaw] = vCross(ux, uy, uz, nx, ny, nz);
  const [arcX, arcY, arcZ] = vNorm(axRaw, ayRaw, azRaw, 0, 0, 1);

  const R = Math.max(0.055, Number(arcRadius) || 0.090);
  const rM = Math.max(0.010, Number(masterTubeR) || 0.022);
  const rC = Math.max(0.008, Number(couplingTubeR) || 0.014);
  const aC = Math.max(rM + 0.008, Number(couplingInnerHalf) || 0.0435);
  const minGap = Math.max(minSpacingFactor, 2.4) * rC;

  // If caller provided bottom bar center `center` instead of `arcCenter`, lift by +R along upAxis
  const aCtr = arcCenter || { x: center.x + ux * R, y: center.y + uy * R, z: center.z + uz * R };

  const enriched = branches.map((b, slotOrder) => {
    const d = b.dir || { x: 0, y: -1, z: 0 };
    const [dx, dy, dz] = vNorm(d.x, d.y, d.z, 0, -1, 0);
    const projArc = vDot(dx, dy, dz, arcX, arcY, arcZ);
    const projN = vDot(dx, dy, dz, nx, ny, nz);
    return { branch: b, slotOrder, dx, dy, dz, projArc, projN };
  });
  enriched.sort((a, b) => (a.projArc - b.projArc) || (a.projN - b.projN) || (a.slotOrder - b.slotOrder));

  const n = enriched.length;
  // Widen bottom semicircle fan cleanly for 4-leg baskets/frames so red coupling links never stack/overlap
  const neededStep = 2 * Math.asin(Math.min(0.85, minGap / (2 * R)));
  const thetaCap = n >= 4 ? 0.58 : 0.46;
  const maxTheta = Math.min(thetaCap, Math.max(0.24, 0.5 * (n - 1) * Math.max(0.30, neededStep)));

  const seats = enriched.map((item, rank) => {
    const uSlot = n === 1 ? 0 : (rank / (n - 1)) * 2 - 1;
    const theta = uSlot * maxTheta;
    const sinT = Math.sin(theta), cosT = Math.cos(theta);
    // Exact Master Link bottom-arc bar centerline P_barA(theta) and tangent t_A(theta)
    const barPoint = {
      x: aCtr.x + (arcX * sinT - ux * cosT) * R,
      y: aCtr.y + (arcY * sinT - uy * cosT) * R,
      z: aCtr.z + (arcZ * sinT - uz * cosT) * R
    };
    const barTangent = {
      x: arcX * cosT + ux * sinT,
      y: arcY * cosT + uy * sinT,
      z: arcZ * cosT + uz * sinT
    };
    const lock = computeRingInterlockPose({
      parentBarPos: barPoint,
      parentBarTangent: barTangent,
      parentTubeR: rM,
      childTubeR: rC,
      childInnerHalf: aC,
      pullDir: { x: item.dx, y: item.dy, z: item.dz }
    });
    // Seat chain link #0 snug inside coupling link saddle (keeps MasterLink <-> UpperEye <= 3mm on 4-leg baskets)
    const snugInset = Math.min(aC * 0.16, rM * 0.24);
    const chainStart = {
      x: barPoint.x + item.dx * snugInset,
      y: barPoint.y + item.dy * snugInset,
      z: barPoint.z + item.dz * snugInset
    };
    return {
      index: item.branch.index, rank, theta, contactDist: lock.barToBarDist,
      barPoint, barTangent, seatPoint: lock.center, crownOrigin: lock.crownOrigin,
      topBarCenter: lock.topBarCenter, bottomBarCenter: lock.bottomBarCenter,
      planeNormal: lock.planeNormal, chainStart,
      offsetFromCenter: { x: lock.center.x - center.x, y: lock.center.y - center.y, z: lock.center.z - center.z }
    };
  });
  return seats;
}

/** 2-pass Laplacian smoothing (pinning endpoints) + Uniform Arc-Length Resampling for silky slack/broken chains. */
export function smoothAndResampleChainPolyline(THREE, pts, targetStepM = 0.048) {
  if (!Array.isArray(pts) || pts.length < 2) return pts || [];
  let work = pts.map((p) => p.clone());
  if (work.length >= 4) {
    for (let pass = 0; pass < 2; pass++) {
      const next = work.map((p) => p.clone());
      for (let i = 1; i < work.length - 1; i++) {
        next[i].set(
          work[i].x * 0.5 + (work[i - 1].x + work[i + 1].x) * 0.25,
          work[i].y * 0.5 + (work[i - 1].y + work[i + 1].y) * 0.25,
          work[i].z * 0.5 + (work[i - 1].z + work[i + 1].z) * 0.25
        );
      }
      work = next;
    }
  }
  const acc = [0];
  for (let i = 1; i < work.length; i++) acc.push(acc[i - 1] + work[i].distanceTo(work[i - 1]));
  const total = acc[acc.length - 1];
  if (total < 1e-5) return work;
  const segs = Math.max(3, Math.round(total / Math.max(0.015, Number(targetStepM) || 0.048)));
  const out = new Array(segs + 1);
  out[0] = work[0].clone(); out[segs] = work[work.length - 1].clone();
  for (let i = 1, k = 1; i < segs; i++) {
    const d = (i / segs) * total;
    while (k < acc.length - 1 && acc[k] < d) k++;
    const span = Math.max(1e-6, acc[k] - acc[k - 1]);
    out[i] = work[k - 1].clone().lerp(work[k], Math.max(0, Math.min(1, (d - acc[k - 1]) / span)));
  }
  return out;
}

/** Parallel Transport (Bishop) Frame generator: link 0 strictly 90° to red Coupling Link, alternating 0°/90°. */
export function computeParallelTransportChainFrames(THREE, pts, acc, total, linkCount, endLinkPlaneNormal, upY) {
  const frames = new Array(linkCount);
  if (!pts || pts.length < 2 || linkCount <= 0) return frames;
  const step = total / linkCount;
  const fallbackUp = upY || new THREE.Vector3(0, 1, 0);
  const nEnd = endLinkPlaneNormal?.lengthSq() > 1e-8 ? endLinkPlaneNormal.clone().normalize() : new THREE.Vector3(0, 0, 1);
  const prevT = new THREE.Vector3(), currT = new THREE.Vector3();
  const bishopN = new THREE.Vector3(), bishopB = new THREE.Vector3(), rotQ = new THREE.Quaternion();
  for (let i = 0, kCursor = 1; i < linkCount; i++) {
    const d = Math.min(total - 1e-4, Math.max(0, step * (i + 0.5)));
    while (kCursor < acc.length - 1 && acc[kCursor] < d) kCursor++;
    const frac = Math.max(0, Math.min(1, (d - acc[kCursor - 1]) / Math.max(1e-6, acc[kCursor] - acc[kCursor - 1])));
    const p0 = pts[kCursor - 1], p1 = pts[kCursor];
    currT.subVectors(p1, p0);
    if (currT.lengthSq() < 1e-10) currT.copy(i > 0 ? prevT : fallbackUp); else currT.normalize();
    if (i === 0) {
      bishopN.crossVectors(nEnd, currT);
      if (bishopN.lengthSq() < 1e-8) bishopN.crossVectors(Math.abs(currT.y) < 0.92 ? fallbackUp : new THREE.Vector3(1, 0, 0), currT);
      bishopN.normalize(); prevT.copy(currT);
    } else {
      const dot = Math.max(-1, Math.min(1, prevT.dot(currT)));
      if (dot < 0.999999) {
        if (dot > -0.9999) { rotQ.setFromUnitVectors(prevT, currT); bishopN.applyQuaternion(rotQ); }
        else bishopN.negate();
      }
      bishopN.addScaledVector(currT, -bishopN.dot(currT));
      if (bishopN.lengthSq() < 1e-8) bishopN.crossVectors(fallbackUp, currT);
      bishopN.normalize(); prevT.copy(currT);
    }
    bishopB.crossVectors(currT, bishopN).normalize();
    frames[i] = { p0, p1, t: frac, normal: (i % 2 === 0) ? bishopN.clone() : bishopB.clone(), tangent: currT.clone() };
  }
  return frames;
}
