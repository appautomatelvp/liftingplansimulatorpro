// @purpose: Mô phỏng XPBD sóng quật, thu hồi năng lượng đàn hồi và va chạm Node+Segment CCD kèm nảy đàn hồi (e=0.28), ma sát trượt (mu=0.45) & ngủ chống rung cho cáp đứt
import * as THREE from 'three';
import {
  resolveSweptCableNodeCCD, applyBrokenCableBounceAndFriction,
  resolveBranchSegmentMidpointsCCD, enforcePostSolveSurfaceGuard, settleBranchSleepIfCalm
} from './BrokenCableSegmentCCD.js';

const GRAVITY = 9.81;
const MAX_RECOIL_SPEED = 35;
const _whipVel = new THREE.Vector3();
const _whipCand = new THREE.Vector3();
const _whipRel = new THREE.Vector3();
const _whipDir = new THREE.Vector3();
const _whipBias = new THREE.Vector3();
const _distDelta = new THREE.Vector3();

export const CABLE_MATERIAL_PROFILES = Object.freeze({
  wire: Object.freeze({ youngsModulusPa: 100e9, densityFactor: 0.62, bendRadiusDiameters: 30, bendCompliance: 0.001, airDamping: 0.45 }),
  chain: Object.freeze({ youngsModulusPa: 200e9, densityFactor: 0.9, bendRadiusDiameters: 0, bendCompliance: 0.14, airDamping: 0.25 }),
  web: Object.freeze({ youngsModulusPa: 5e9, densityFactor: 0.08, bendRadiusDiameters: 1.5, bendCompliance: 0.08, airDamping: 1.4 })
});

export function normalizeCableMaterial(material = 'wire') {
  const key = material === 'round_sling' || material === 'synthetic' || material === 'poly' ? 'web' : material;
  return CABLE_MATERIAL_PROFILES[key] ? key : 'wire';
}

export function computeElasticSnapRecoil({ tensionN, lengthM, youngsModulusPa, areaM2, linearMassKgM, maxRecoilSpeedMps = MAX_RECOIL_SPEED }) {
  const safeT = Math.max(0, tensionN || 0);
  const safeL = Math.max(0.05, lengthM || 1);
  const safeEA = Math.max(1, (youngsModulusPa || 100e9) * (areaM2 || 1e-4));
  const extensionM = (safeT * safeL) / safeEA;
  const storedElasticEnergyJ = 0.5 * safeT * extensionM;
  const cableMassKg = Math.max(0.05, (linearMassKgM || 1) * safeL);
  const rawSpeed = Math.sqrt((2 * storedElasticEnergyJ) / cableMassKg);
  return { extensionM, storedElasticEnergyJ, recoilSpeedMps: Math.min(maxRecoilSpeedMps, rawSpeed) };
}

function buildBranchNodes(start, end, restLen, segs, pinStart, pinEnd, massPerNode) {
  const positions = [], previous = [], invMasses = [];
  const invM = 1 / Math.max(0.02, massPerNode);
  for (let i = 0; i <= segs; i++) {
    const p = start.clone().lerp(end, i / segs);
    positions.push(p); previous.push(p.clone());
    invMasses.push(((i === 0 && pinStart) || (i === segs && pinEnd)) ? 0 : invM);
  }
  return { positions, previous, invMasses, segLen: restLen / segs, pinStart, pinEnd, massPerNode, _calmFrames: 0 };
}

function solveDistancePass(branch) {
  const { positions, invMasses, segLen } = branch;
  for (let i = 0; i < positions.length - 1; i++) {
    const a = positions[i], b = positions[i + 1];
    const wa = invMasses[i], wb = invMasses[i + 1];
    const wSum = wa + wb;
    if (wSum <= 0) continue;
    _distDelta.subVectors(b, a);
    const d = _distDelta.length();
    if (d < 1e-9) continue;
    const corr = (d - segLen) / d;
    a.addScaledVector(_distDelta, (wa / wSum) * corr);
    b.addScaledVector(_distDelta, -(wb / wSum) * corr);
  }
}

/**
 * Multi-node XPBD whip simulator for snapped lifting slings (upper and lower stubs).
 */
export class BrokenCableWhipSimulator {
  constructor({ totalLengthM = 4, breakFraction = 0.5, diameterMm = 16, material = 'wire', segmentsPerHalf = 20 } = {}) {
    const matKey = normalizeCableMaterial(material);
    this.profile = CABLE_MATERIAL_PROFILES[matKey];
    this.material = matKey;
    this.totalLengthM = Math.max(0.3, totalLengthM);
    this.breakFraction = THREE.MathUtils.clamp(breakFraction, 0.15, 0.85);
    this.diameterM = Math.max(0.006, diameterMm / 1000);
    this.areaM2 = Math.PI * (this.diameterM * 0.5) ** 2;
    this.linearMassKgM = matKey === 'web'
      ? Math.max(0.12, this.profile.densityFactor * diameterMm / 50)
      : Math.max(0.25, 7850 * this.areaM2 * this.profile.densityFactor);
    this.radiusM = matKey === 'chain' ? this.diameterM * 1.1 : Math.max(0.014, this.diameterM * 0.55);
    this.segmentsPerHalf = Math.max(6, Math.min(24, segmentsPerHalf | 0));
    this.upper = null;
    this.lower = null;
    this.singleStub = null;
    this.recoilSpeedMps = 0;
    this.storedElasticEnergyJ = 0;
    this.age = 0;
  }

  triggerSnap(pointA, pointB, tensionN = 0, { detachA = false, detachB = false, lateralHint = null, existingTipU = null, existingTipL = null } = {}) {
    const segU = this.segmentsPerHalf, segL = this.segmentsPerHalf;
    const upperLen = Math.max(0.15, this.totalLengthM * this.breakFraction);
    const lowerLen = Math.max(0.15, this.totalLengthM * (1 - this.breakFraction));
    const snapPt = pointA.clone().lerp(pointB, this.breakFraction);
    const axis = pointB.clone().sub(pointA);
    if (axis.lengthSq() < 1e-8) axis.set(0, -1, 0);
    axis.normalize();
    const perp = lateralHint ? lateralHint.clone() : new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 1, 0));
    if (perp.lengthSq() < 1e-6) perp.set(1, 0, 0);
    perp.normalize();
    const recoil = computeElasticSnapRecoil({ tensionN, lengthM: this.totalLengthM, youngsModulusPa: this.profile.youngsModulusPa, areaM2: this.areaM2, linearMassKgM: this.linearMassKgM });
    this.recoilSpeedMps = recoil.recoilSpeedMps; this.storedElasticEnergyJ = recoil.storedElasticEnergyJ; this.age = 0;
    const uMass = (this.linearMassKgM * upperLen) / segU, lMass = (this.linearMassKgM * lowerLen) / segL;
    this.upper = buildBranchNodes(pointA, existingTipU || snapPt, upperLen, segU, !detachA, false, uMass);
    this.lower = buildBranchNodes(pointB, existingTipL || snapPt, lowerLen, segL, !detachB, false, lMass);
    if (existingTipU && existingTipL) {
      return { recoilSpeedMps: 0, storedElasticEnergyJ: 0, upperTip: this.upper.positions[segU], lowerTip: this.lower.positions[segL] };
    }

    const seedDt = 1 / 60;
    const whipAmp = Math.min(3.5, recoil.recoilSpeedMps * 0.22);
    const injectWhip = (branch, signAlong, isLower = false) => {
      const n = branch.positions.length - 1;
      const outDir = new THREE.Vector3(pointB.x, 0, pointB.z);
      if (outDir.lengthSq() < 1e-4) outDir.copy(perp); else outDir.normalize();
      for (let i = 0; i <= n; i++) {
        if (branch.invMasses[i] === 0) continue;
        const t = i / n;
        const whipVel = axis.clone().multiplyScalar(signAlong * Math.min(4.5, recoil.recoilSpeedMps * 0.35) * t)
          .addScaledVector(perp, signAlong * whipAmp * Math.sin(Math.PI * t));
        if (isLower) {
          // Break vertical inverted-pendulum symmetry so lower severed chains ALWAYS topple & coil down under gravity
          branch.positions[i].addScaledVector(outDir, 0.06 * t);
          whipVel.addScaledVector(outDir, (1.8 + 1.4 * t));
          whipVel.y = Math.min(-0.6, whipVel.y) - 2.2 * t;
        } else {
          whipVel.y = Math.min(0.6, whipVel.y) - 1.2 * t;
        }
        branch.previous[i].copy(branch.positions[i]).addScaledVector(whipVel, -seedDt);
      }
    };
    injectWhip(this.upper, -1, false);
    injectWhip(this.lower, 1, true);
    return { recoilSpeedMps: this.recoilSpeedMps, storedElasticEnergyJ: this.storedElasticEnergyJ, upperTip: this.upper.positions[segU], lowerTip: this.lower.positions[segL] };
  }

  _stepBranch(branch, anchorWorld, subDt, obbBoxes, groundY, isLower = false) {
    if (!branch) return;
    if (branch.pinStart && anchorWorld) {
      if (anchorWorld.distanceToSquared(branch.positions[0]) >= 1e-6) branch._calmFrames = 0;
      else if ((branch._calmFrames || 0) >= 10) return;
      branch.positions[0].copy(anchorWorld);
      branch.previous[0].copy(anchorWorld);
    } else if ((branch._calmFrames || 0) >= 10) return;
    const drag = Math.exp(-this.profile.airDamping * subDt);
    let contactCount = 0;
    const outX = anchorWorld && Math.abs(anchorWorld.x) > 0.05 ? Math.sign(anchorWorld.x) : 1;
    const outZ = anchorWorld && Math.abs(anchorWorld.z) > 0.05 ? Math.sign(anchorWorld.z) : 0.6;
    const outNorm = Math.hypot(outX, outZ) || 1;
    for (let i = 0; i < branch.positions.length; i++) {
      if (branch.invMasses[i] === 0) continue;
      const pos = branch.positions[i];
      const prev = branch.previous[i];
      _whipVel.subVectors(pos, prev).multiplyScalar(drag / subDt);
      _whipVel.y -= GRAVITY * subDt;
      if (isLower && anchorWorld && pos.y > anchorWorld.y + 0.04) {
        // Unstable inverted chain topples laterally outward under gravity instead of balancing upright
        _whipVel.x += (outX / outNorm) * 6.5 * subDt;
        _whipVel.z += (outZ / outNorm) * 6.5 * subDt;
        _whipVel.y -= 4.5 * subDt;
      }
      _whipCand.copy(pos).addScaledVector(_whipVel, subDt);
      const hit = resolveSweptCableNodeCCD(pos, _whipCand, this.radiusM, obbBoxes, groundY);
      if (hit.collided) {
        contactCount++;
        const res = applyBrokenCableBounceAndFriction(_whipVel, hit.normal);
        prev.copy(hit.position).addScaledVector(res.velocity, -subDt);
        pos.copy(hit.position);
      } else {
        prev.copy(pos);
        pos.copy(_whipCand);
      }
    }
    for (let iter = 0; iter < 8; iter++) {
      solveDistancePass(branch);
      if (branch.pinStart && anchorWorld) branch.positions[0].copy(anchorWorld);
    }
    // Post-constraint Segment-Midpoint CCD + Post-Solve Hard Surface Guard
    contactCount += resolveBranchSegmentMidpointsCCD(branch, this.radiusM, obbBoxes, groundY);
    contactCount += enforcePostSolveSurfaceGuard(branch.positions, this.radiusM, obbBoxes, groundY, branch.pinStart);
    const calm = settleBranchSleepIfCalm(branch, subDt, contactCount);
    branch._calmFrames = calm ? ((branch._calmFrames || 0) + 1) : 0;
  }

  stepSingleStub(anchorPos, tipHint, stubLen, dt, { obbBoxes = [], groundY = 0, pairId = 'steel_on_steel', tensionN = 0 } = {}) {
    if (!anchorPos || !(dt > 0)) return null;
    const len = Math.max(0.15, stubLen || 0.5);
    if (!this.singleStub) {
      const dir = (tipHint || anchorPos).clone().sub(anchorPos);
      if (dir.lengthSq() < 1e-8) dir.set(0, -1, 0);
      const d = dir.length();
      const clampedTip = anchorPos.clone().addScaledVector(dir.normalize(), Math.min(d, len));
      const nMass = (this.linearMassKgM * len) / this.segmentsPerHalf;
      this.singleStub = buildBranchNodes(anchorPos, clampedTip, len, this.segmentsPerHalf, true, false, nMass);
      const recoil = computeElasticSnapRecoil({
        tensionN, lengthM: this.totalLengthM, youngsModulusPa: this.profile.youngsModulusPa,
        areaM2: this.areaM2, linearMassKgM: this.linearMassKgM,
        maxRecoilSpeedMps: this.material === 'chain' ? 1.2 : 3.6
      });
      const pull = Math.min(this.material === 'chain' ? 1.2 : 3.6, recoil.recoilSpeedMps * 0.25);
      if (dir.y > 0.35) _whipBias.set(anchorPos.x >= 0 ? 0.9 : -0.9, 0, anchorPos.z >= 0 ? 0.5 : -0.5);
      else _whipBias.set(0, 0, 0);
      for (let i = 1; i <= this.segmentsPerHalf; i++) {
        const frac = i / this.segmentsPerHalf;
        _whipDir.copy(dir).multiplyScalar(-pull * frac).addScaledVector(_whipBias, Math.sin(Math.PI * 0.5 * frac));
        this.singleStub.previous[i].copy(this.singleStub.positions[i]).addScaledVector(_whipDir, -1 / 60);
      }
      this.age = 0;
    }
    const steps = Math.max(1, Math.min(4, Math.ceil(dt / (1 / 120))));
    const subDt = Math.min(1 / 60, dt / steps);
    for (let s = 0; s < steps; s++) {
      this._stepBranch(this.singleStub, anchorPos, subDt, obbBoxes, groundY, pairId);
      for (let i = 1; i < this.singleStub.positions.length; i++) {
        const p = this.singleStub.positions[i], prev = this.singleStub.previous[i];
        _whipRel.copy(p).sub(anchorPos);
        if (_whipRel.length() > len) p.copy(anchorPos).addScaledVector(_whipRel.normalize(), len);
        prev.lerp(p, 0.14);
      }
    }
    this.age += dt;
    return this.singleStub.positions.map((p) => p.clone());
  }

  step(dt, anchorA, anchorB, { obbBoxes = [], groundY = 0, pairId = 'steel_on_steel' } = {}) {
    if (!this.upper || !this.lower || !(dt > 0)) return null;
    if (this.upper._calmFrames >= 10 && anchorA && anchorA.distanceToSquared(this.upper.positions[0]) >= 1e-6) this.upper._calmFrames = 0;
    if (this.lower._calmFrames >= 10 && anchorB && anchorB.distanceToSquared(this.lower.positions[0]) >= 1e-6) this.lower._calmFrames = 0;
    if (!(this.upper._calmFrames >= 10 && this.lower._calmFrames >= 10)) {
      const steps = Math.max(1, Math.min(6, Math.ceil(dt / (1 / 120))));
      const subDt = Math.min(1 / 60, dt / steps);
      for (let s = 0; s < steps; s++) {
        this._stepBranch(this.upper, anchorA, subDt, obbBoxes, groundY, false);
        this._stepBranch(this.lower, anchorB, subDt, obbBoxes, groundY, true);
      }
    }
    this.age += dt;
    const syncOut = (src, arr) => { for (let i = 0; i < src.length; i++) (arr[i] || (arr[i] = new THREE.Vector3())).copy(src[i]); arr.length = src.length; return arr; };
    const uOut = syncOut(this.upper.positions, this._outU || (this._outU = [])), lOut = syncOut(this.lower.positions, this._outL || (this._outL = []));
    const tU = (this._outTipU || (this._outTipU = new THREE.Vector3())).copy(uOut[uOut.length - 1]);
    const tL = (this._outTipL || (this._outTipL = new THREE.Vector3())).copy(lOut[lOut.length - 1]);
    return { upperPoints: uOut, lowerPoints: lOut, upperTip: tU, lowerTip: tL };
  }
}
