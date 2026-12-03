// @purpose: Toán học cơ khí lồng móc Master Link–Coupling Link (tiếp xúc thép-thép r_M+r_C, xòe cung đáy >=2.4*r_C), kích thước xích EN 818-2 và khung Parallel Transport (Bishop) xoay 0°/90°

/**
 * EN 818-2 short-link lifting chain geometry normalized to stock bar diameter `d` (meters).
 * - innerLen   = 3.0 * d
 * - innerWidth = 1.35 * d
 * - outerLen   = 5.0 * d
 * - pitch      = innerLen - 0.06 * d (deep metal-on-metal crown nesting, zero air gap, zero clumping)
 */
export function getEn818ChainSpec(d = 0.016) {
  const barDia = Math.max(0.006, Number(d) || 0.016);
  const tubeRadius = barDia * 0.5;
  const innerLen = 3.0 * barDia;
  const innerWidth = 1.35 * barDia;
  const outerLen = 5.0 * barDia;
  const majorRadius = innerWidth * 0.5 + tubeRadius; // 1.175 * d
  const straightHalf = Math.max(0.001, 0.5 * (innerLen - innerWidth)); // 0.825 * d
  const pitch = innerLen - 0.06 * barDia; // 2.94 * d
  return { barDia, tubeRadius, innerLen, innerWidth, outerLen, majorRadius, straightHalf, pitch };
}

function vNorm(x, y, z, fbX = 0, fbY = -1, fbZ = 0) {
  const len = Math.hypot(x, y, z);
  return len > 1e-8 ? [x / len, y / len, z / len] : [fbX, fbY, fbZ];
}

function vCross(ax, ay, az, bx, by, bz) {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

function vDot(ax, ay, az, bx, by, bz) {
  return ax * bx + ay * by + az * bz;
}

/**
 * Computes steel-on-steel bearing contact seats along the Master Link bottom inner arc
 * for 1..N branches (2-leg / 4-leg), guaranteeing center-to-center spacing >= 2.4 * r_C
 * and exact outward bearing offset (r_M + r_C) along each branch tangent so links never overlap.
 */
export function computeMasterLinkSaddleSeats(branches = [], {
  center = { x: 0, y: 0, z: 0 },
  planeNormal = { x: 1, y: 0, z: 0 },
  upAxis = { x: 0, y: 1, z: 0 },
  innerRadius = 0.068,
  masterTubeR = 0.022,
  couplingTubeR = 0.014,
  minSpacingFactor = 2.4
} = {}) {
  if (!Array.isArray(branches) || !branches.length) return [];

  const [nx, ny, nz] = vNorm(planeNormal.x, planeNormal.y, planeNormal.z, 1, 0, 0);
  const [ux, uy, uz] = vNorm(upAxis.x, upAxis.y, upAxis.z, 0, 1, 0);
  const [axRaw, ayRaw, azRaw] = vCross(ux, uy, uz, nx, ny, nz);
  const [arcX, arcY, arcZ] = vNorm(axRaw, ayRaw, azRaw, 0, 0, 1);
  const downX = -ux, downY = -uy, downZ = -uz;

  const rIn = Math.max(0.035, Number(innerRadius) || 0.068);
  const rM = Math.max(0.010, Number(masterTubeR) || 0.022);
  const rC = Math.max(0.008, Number(couplingTubeR) || 0.014);
  const contactDist = rM + rC;
  const minGap = Math.max(minSpacingFactor, 2.4) * rC;

  // Compute natural branch azimuth along the saddle plane & sort left-to-right so legs never cross
  const enriched = branches.map((b, slotOrder) => {
    const d = b.dir || { x: 0, y: -1, z: 0 };
    const [dx, dy, dz] = vNorm(d.x, d.y, d.z, 0, -1, 0);
    const projArc = vDot(dx, dy, dz, arcX, arcY, arcZ);
    const projN = vDot(dx, dy, dz, nx, ny, nz);
    return { branch: b, slotOrder, dx, dy, dz, projArc, projN };
  });
  enriched.sort((a, b) => (a.projArc - b.projArc) || (a.projN - b.projN) || (a.slotOrder - b.slotOrder));

  const n = enriched.length;
  // Minimum angular step on bottom saddle arc to guarantee chord spacing >= minGap
  const arcStepRad = Math.max(0.32, 2 * Math.asin(Math.min(0.95, minGap / (2 * rIn))));
  const maxArcHalf = Math.min(Math.PI * 0.44, 0.5 * (n - 1) * arcStepRad);

  const rawSeats = enriched.map((item, rank) => {
    const uSlot = n === 1 ? 0 : (rank / (n - 1)) * 2 - 1; // -1 .. +1
    const theta = uSlot * maxArcHalf;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    // Point on bottom inner semicircle of Master Link (relative to saddle bottom center)
    const arcOffX = arcX * (sinT * rIn) + downX * ((cosT - 1) * rIn);
    const arcOffY = arcY * (sinT * rIn) + downY * ((cosT - 1) * rIn);
    const arcOffZ = arcZ * (sinT * rIn) + downZ * ((cosT - 1) * rIn);

    // Subtle lateral stagger along Master Link normal for 3-4 leg clusters (follows branch side!)
    const latSign = item.projN >= 0 ? 1 : -1;
    const latAmp = n > 2 ? Math.max(minGap * 0.36, 0.015) * latSign : 0;

    const saddleX = center.x + arcOffX + nx * latAmp;
    const saddleY = center.y + arcOffY + ny * latAmp;
    const saddleZ = center.z + arcOffZ + nz * latAmp;

    // Bearing-surface steel-on-steel contact: push outward along branch departure tangent by (r_M + r_C)
    const seatX = saddleX + item.dx * contactDist;
    const seatY = saddleY + item.dy * contactDist;
    const seatZ = saddleZ + item.dz * contactDist;

    return {
      index: item.branch.index,
      rank,
      theta,
      contactDist,
      saddlePoint: { x: saddleX, y: saddleY, z: saddleZ },
      seatPoint: { x: seatX, y: seatY, z: seatZ },
      offsetFromCenter: { x: seatX - center.x, y: seatY - center.y, z: seatZ - center.z }
    };
  });

  // Final pairwise separation guard: guarantee exact >= 2.4 * r_C even when branches point nearly parallel
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < rawSeats.length; i++) {
      for (let j = i + 1; j < rawSeats.length; j++) {
        const a = rawSeats[i].seatPoint;
        const b = rawSeats[j].seatPoint;
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < minGap) {
          const push = (minGap - dist) * 0.52;
          const [px, py, pz] = dist > 1e-6 ? [dx / dist, dy / dist, dz / dist] : [arcX, arcY, arcZ];
          a.x -= px * push; a.y -= py * push; a.z -= pz * push;
          b.x += px * push; b.y += py * push; b.z += pz * push;
          rawSeats[i].offsetFromCenter = { x: a.x - center.x, y: a.y - center.y, z: a.z - center.z };
          rawSeats[j].offsetFromCenter = { x: b.x - center.x, y: b.y - center.y, z: b.z - center.z };
        }
      }
    }
  }

  return rawSeats;
}

/**
 * Parallel Transport (Bishop) Frame generator for EN 818-2 instanced chain links.
 * - Link 0 plane normal is strictly 90° perpendicular to `endLinkPlaneNormal` (mechanical hook interlock).
 * - Transports the frame smoothly via minimum rotation between consecutive tangents (zero twist flip).
 * - Alternates exact 0° / 90° (`i % 2 === 0 ? N : B`) along every link.
 */
export function computeParallelTransportChainFrames(THREE, pts, acc, total, linkCount, endLinkPlaneNormal, upY) {
  const frames = new Array(linkCount);
  if (!pts || pts.length < 2 || linkCount <= 0) return frames;

  const step = total / linkCount;
  const fallbackUp = upY || new THREE.Vector3(0, 1, 0);
  const nEnd = (endLinkPlaneNormal && endLinkPlaneNormal.lengthSq() > 1e-8)
    ? endLinkPlaneNormal.clone().normalize()
    : new THREE.Vector3(0, 0, 1);

  const prevT = new THREE.Vector3();
  const currT = new THREE.Vector3();
  const bishopN = new THREE.Vector3();
  const bishopB = new THREE.Vector3();
  const rotQ = new THREE.Quaternion();
  let kCursor = 1;

  for (let i = 0; i < linkCount; i++) {
    const d = Math.min(total - 1e-4, Math.max(0, step * (i + 0.5)));
    while (kCursor < acc.length - 1 && acc[kCursor] < d) kCursor++;
    const span = Math.max(1e-6, acc[kCursor] - acc[kCursor - 1]);
    const frac = Math.max(0, Math.min(1, (d - acc[kCursor - 1]) / span));

    const p0 = pts[kCursor - 1];
    const p1 = pts[kCursor];
    currT.subVectors(p1, p0);
    if (currT.lengthSq() < 1e-10) currT.copy(i > 0 ? prevT : fallbackUp);
    else currT.normalize();

    if (i === 0) {
      // Link 0 plane MUST be perpendicular (90°) to red Coupling Link plane normal `nEnd`:
      // n0 = normalize(nEnd × currT) => dot(n0, nEnd) === 0!
      bishopN.crossVectors(nEnd, currT);
      if (bishopN.lengthSq() < 1e-8) {
        const ref = Math.abs(currT.y) < 0.92 ? fallbackUp : new THREE.Vector3(1, 0, 0);
        bishopN.crossVectors(ref, currT);
      }
      bishopN.normalize();
      prevT.copy(currT);
    } else {
      const dot = Math.max(-1, Math.min(1, prevT.dot(currT)));
      if (dot < 0.999999) {
        if (dot > -0.9999) {
          rotQ.setFromUnitVectors(prevT, currT);
          bishopN.applyQuaternion(rotQ);
        } else {
          bishopN.negate();
        }
      }
      // Re-orthogonalize against currT to prevent floating-point drift
      bishopN.addScaledVector(currT, -bishopN.dot(currT));
      if (bishopN.lengthSq() < 1e-8) bishopN.crossVectors(fallbackUp, currT);
      bishopN.normalize();
      prevT.copy(currT);
    }

    bishopB.crossVectors(currT, bishopN).normalize();
    // Exact alternating 0° / 90° mechanical chain twist: even links use bishopN, odd links use bishopB
    const linkNormal = (i % 2 === 0) ? bishopN.clone() : bishopB.clone();
    frames[i] = { p0, p1, t: frac, normal: linkNormal, tangent: currT.clone() };
  }
  return frames;
}
