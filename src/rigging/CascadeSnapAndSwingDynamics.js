// @purpose: Động lực học đứt cáp lệch tâm (mô-men chúi τ = r × mg quanh CoG thực), năng lượng đàn hồi U = T²L₀/(2EA) & đứt cáp dây chuyền
function getClamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function rotateLocalVec(v, q = {}) {
  const x = v.x || 0, y = v.y || 0, z = v.z || 0;
  const qx = q.x || 0, qy = q.y || 0, qz = q.z || 0, qw = q.w !== undefined ? q.w : 1;
  const ix = qw * x + qy * z - qz * y;
  const iy = qw * y + qz * x - qx * z;
  const iz = qw * z + qx * y - qy * x;
  const iw = -qx * x - qy * y - qz * z;
  return {
    x: ix * qw + iw * -qx + iy * -qz - iz * -qy,
    y: iy * qw + iw * -qy + iz * -qx - ix * -qz,
    z: iz * qw + iw * -qz + ix * -qy - iy * -qx
  };
}

export function computeSnappedCableElasticEnergy({
  tensionN = 10000,
  restLengthM = 3.0,
  diameterMm = 22,
  material = 'wire'
} = {}) {
  const T = Math.max(0, Number(tensionN) || 0);
  const L0 = Math.max(0.2, Number(restLengthM) || 3.0);
  const d = Math.max(6, Number(diameterMm) || 22);
  const mat = String(material || 'wire').toLowerCase();
  const kMod = mat === 'chain' ? 6.2e4 : (mat === 'web' || mat === 'round_sling' ? 0.9e4 : 4.2e4);
  const eaN = Math.max(1.5e6, d * d * kMod);
  const storedEnergyJ = (T * T * L0) / (2 * eaN);
  const ropeMassKg = Math.max(0.4, (mat === 'chain' ? 0.022 : 0.0042) * d * d * L0);
  const whipRecoilMps = getClamp(Math.sqrt((2 * storedEnergyJ) / ropeMassKg), 2.5, 36.0);
  return { storedEnergyJ, eaN, ropeMassKg, whipRecoilMps };
}

export function evaluateAsymmetricSnapAndCascade({
  bridge,
  coupler,
  snappedLink,
  massKg = 20000,
  cogLocalM = { x: 0, y: 0, z: 0 },
  snapTensionN = 50000
} = {}) {
  if (!bridge || !coupler || !snappedLink) {
    return { elasticEnergyJ: 0, whipRecoilMps: 0, asymmetricTorqueNm: 0, cascadeCandidates: [] };
  }

  const { storedEnergyJ, whipRecoilMps } = computeSnappedCableElasticEnergy({
    tensionN: snapTensionN,
    restLengthM: snappedLink.restLengthM || 3.0,
    diameterMm: snappedLink.diameterMm || 22,
    material: snappedLink.material || 'wire'
  });

  const cargoMassKg = Math.max(200, Number(massKg) || bridge.bodyMeta?.get('cargo')?.massKg || 20000);
  let asymmetricTorqueNm = 0;

  if (snappedLink.bodyB === 'cargo' && bridge.bodyIds?.has('cargo')) {
    const cTf = bridge.getTransform('cargo');
    const cogOffW = rotateLocalVec(cogLocalM, cTf.quaternion);
    const cogW = { x: cTf.position.x + cogOffW.x, y: cTf.position.y + cogOffW.y, z: cTf.position.z + cogOffW.z };
    const rx = (snappedLink.worldB?.x ?? cTf.position.x) - cogW.x;
    const ry = (snappedLink.worldB?.y ?? cTf.position.y) - cogW.y;
    const rz = (snappedLink.worldB?.z ?? cTf.position.z) - cogW.z;

    // Lost upward tension T_lost creates downward gravitational moment tau = r x (0, -T_lost, 0) about true CoG
    const effLostN = Math.max(snapTensionN, cargoMassKg * 9.81 * 0.22);
    const tx = -rz * (-effLostN), tz = rx * (-effLostN);
    asymmetricTorqueNm = Math.hypot(tx, tz);

    // Apply eccentric pitch/roll corner plunge impulse proportionate to real cargo mass
    const plungeImp = getClamp((effLostN * 0.085) * Math.min(1.6, Math.max(0.45, cargoMassKg / 18000)), 80, cargoMassKg * 1.45);
    bridge.backend?.applyImpulseAtPoint?.('cargo', { x: 0, y: -plungeImp, z: 0 }, snappedLink.worldB || cogW);

    // Tilt spreader/beam opposite to snapped lower leg
    if (snappedLink.bodyA?.startsWith('spreader_beam') && bridge.bodyIds.has(snappedLink.bodyA)) {
      const bTf = bridge.getTransform(snappedLink.bodyA);
      const bMass = bridge.bodyMeta?.get(snappedLink.bodyA)?.massKg || 1400;
      const bKick = getClamp(effLostN * 0.015, 25, bMass * 0.55);
      bridge.backend?.applyImpulseAtPoint?.(snappedLink.bodyA, { x: 0, y: bKick, z: 0 }, snappedLink.worldA || bTf.position);
    }
  }

  // Redistribute snapped tension onto surviving intact legs in the same layer & detect cascade overloads
  const surviving = coupler.getActiveLinks().filter(
    (l) => l && !l.broken && l.id !== snappedLink.id && l.bodyB === snappedLink.bodyB
  );
  const cascadeCandidates = [];
  if (surviving.length > 0) {
    const dynAmp = getClamp(1.38 + (cargoMassKg >= 22000 ? 0.36 : 0.14), 1.35, 1.92);
    const extraPerLegN = (Math.max(snapTensionN, cargoMassKg * 9.81 * 0.22) * dynAmp) / surviving.length;
    for (const sLink of surviving) {
      const prevN = Math.max(0, Number(sLink.tensionN) || 0);
      const projectedPeakN = prevN + extraPerLegN;
      if (sLink.mblN > 0 && projectedPeakN >= sLink.mblN) {
        cascadeCandidates.push({
          link: sLink,
          overloadRatio: +(projectedPeakN / sLink.mblN).toFixed(3),
          projectedPeakN: +projectedPeakN.toFixed(1)
        });
      }
    }
    cascadeCandidates.sort((a, b) => b.overloadRatio - a.overloadRatio);
  }

  return {
    elasticEnergyJ: +storedEnergyJ.toFixed(1),
    whipRecoilMps: +whipRecoilMps.toFixed(2),
    asymmetricTorqueNm: +asymmetricTorqueNm.toFixed(1),
    cascadeCandidates
  };
}
