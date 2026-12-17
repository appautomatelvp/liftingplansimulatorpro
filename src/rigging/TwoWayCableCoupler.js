// @purpose: Khớp nối dây không giãn (Hard Unilateral RopeJoint Rapier3D) có vùng trễ Hysteresis chống nhấp nháy căng/chùng, lọc thông thấp EMA xóa quá tải ảo khi nâng/hạ đều và bảo toàn cung dây 100% khi chùng
import * as THREE from 'three';
import { CableDynamicsXPBD } from './CableDynamicsXPBD.js';
import { computePolylineLength, solveArcConservedSlackCurve } from './SlackCatenaryArc.js';
import { computeAxialOverstretchTensionN, applyOverstretchRestoringImpulse } from './InextensibleCableGuard.js';
import { solveAndApplySlingEdgeDeflection, collectActiveSolidObstaclesSI } from './CableAndGearBearingCrushSync.js';
import { detectAntiGravitySlackArchSI } from '../core/SlackGravityDrapeSolver.js';

const _vA = new THREE.Vector3(), _vB = new THREE.Vector3(), _qInv = new THREE.Quaternion(), _qBody = new THREE.Quaternion(), _locP = new THREE.Vector3();

function cross(a, b) { return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }; }
function anchorWorldVelocity(tf, worldAnchor) {
  const r = { x: worldAnchor.x - tf.position.x, y: worldAnchor.y - tf.position.y, z: worldAnchor.z - tf.position.z };
  const wxr = cross(tf.angvel, r);
  return { x: tf.linvel.x + wxr.x, y: tf.linvel.y + wxr.y, z: tf.linvel.z + wxr.z };
}
export class TwoWayCableCoupler {
  constructor(bridge, { slackHysteresisSubsteps = 18 } = {}) {
    this.bridge = bridge; this.slackHysteresisSubsteps = slackHysteresisSubsteps;
    this.links = new Map(); this._prevVy = new Map(); this._smoothAy = new Map();
    this._boundSubstep = (h) => this.solveSubstep(h);
    bridge.addSubstepListener(this._boundSubstep);
  }
  registerCableLink({ id, bodyA, localAnchorA = { x: 0, y: 0, z: 0 }, bodyB, localAnchorB = { x: 0, y: 0, z: 0 }, restLengthM = 5.0, jointMaxLength = null, initialTensionN = 0, existingTipU = null, existingTipL = null, diameterMm = 24, material = 'wire', mblN = 350000, segments = 16, createXpbd = true }) {
    const safeLen = Math.max(0.08, Number(restLengthM) || 5.0);
    const cableXpbd = createXpbd ? new CableDynamicsXPBD({ lengthM: safeLen, diameterMm, material, segments }) : null;
    const jointId = this.bridge.createRopeJoint({ id: `rope_${id}`, bodyA, bodyB, anchorA: localAnchorA, anchorB: localAnchorB, maxLength: Math.max(safeLen, Number(jointMaxLength) || safeLen) });
    const worldA = this.bridge.localToWorld(bodyA, localAnchorA); const worldB = this.bridge.localToWorld(bodyB, localAnchorB);
    if (cableXpbd) cableXpbd.reset(_vA.set(worldA.x, worldA.y, worldA.z), _vB.set(worldB.x, worldB.y, worldB.z));
    const initN = Math.max(0, Number(initialTensionN) || 0);
    const link = {
      id, jointId, bodyA, localAnchorA: { ...localAnchorA }, bodyB, localAnchorB: { ...localAnchorB }, diameterMm, material, mblN: Math.max(1000, mblN), cableXpbd, existingTipU, existingTipL,
      active: true, broken: false, slack: initN <= 0, _slackSubsteps: 0, tensionN: initN, peakTensionN: initN, tensionT: +(initN / 9810).toFixed(4), extensionM: 0, currentDistM: 0, maxStretchRatio: 0, worldA, worldB, dirAB: { x: 0, y: -1, z: 0 },
      worldPts: [new THREE.Vector3(worldA.x, worldA.y, worldA.z), new THREE.Vector3(worldB.x, worldB.y, worldB.z)]
    };
    Object.defineProperty(link, 'restLengthM', { value: safeLen, writable: false, enumerable: true, configurable: false });
    this.links.set(id, link);
    return link;
  }

  /** Immediately removes the Rapier3D RopeJoint so the severed load path releases on the exact same substep. */
  detachCableLink(id) {
    const link = this.links.get(id);
    if (!link) return null;
    if (link.jointId) this.bridge.removeJoint(link.jointId);
    const snapTensionN = link.tensionN;
    link.active = false; link.broken = true; link.tensionN = 0; link.tensionT = 0; link.slack = true; link._slackSubsteps = 0;
    return { link, snapTensionN };
  }
  _bodyVerticalAccel(bodyId, h) {
    const vy = this.bridge.getTransform(bodyId).linvel.y;
    const prev = this._prevVy.has(bodyId) ? this._prevVy.get(bodyId) : vy;
    this._prevVy.set(bodyId, vy);
    const rawAy = Math.max(-4, Math.min(12, (vy - prev) / Math.max(1e-5, h)));
    const smooth = (this._smoothAy.get(bodyId) || 0) * 0.92 + rawAy * 0.08;
    this._smoothAy.set(bodyId, smooth);
    return smooth;
  }
  /** Measures live RopeJoint geometry with taut/slack Hysteresis and EMA-filtered tensions. */
  solveSubstep(h) {
    const tautByLower = new Map();
    const cargoOnFloor = this.bridge.backend.hasContactBetween('cargo', 'floor');
    let anyRupture = false;
    for (const l of this.links.values()) { if (l.broken) { anyRupture = true; break; } }

    for (const link of this.links.values()) {
      if (!link.active || link.broken) continue;
      const worldA = this.bridge.localToWorld(link.bodyA, link.localAnchorA);
      const worldB = this.bridge.localToWorld(link.bodyB, link.localAnchorB);
      link.worldA = worldA; link.worldB = worldB;

      const dx = worldB.x - worldA.x, dy = worldB.y - worldA.y, dz = worldB.z - worldA.z;
      const dist = Math.hypot(dx, dy, dz);
      link.currentDistM = dist;
      if (dist < 1e-6) continue;

      const dir = { x: dx / dist, y: dy / dist, z: dz / dist };
      link.dirAB = dir;
      const ext = Math.max(0, dist - link.restLengthM);
      link.extensionM = ext;
      const strain = ext / link.restLengthM;
      if (strain > link.maxStretchRatio) link.maxStretchRatio = strain;
      link._overstretchSubsteps = strain > 0.035 ? ((link._overstretchSubsteps || 0) + 1) : (strain < 0.015 ? 0 : (link._overstretchSubsteps || 0));

      const isBeamB = link.bodyB === 'spreader_beam' || link.bodyB.startsWith('spreader_beam_');
      const lowerSeated = this.bridge.backend.hasContactBetween(link.bodyB, 'floor')
        || (isBeamB && cargoOnFloor && (this.bridge.backend.hasContactBetween(link.bodyB, 'cargo') || dist < link.restLengthM * 0.99));
      let isTaut;
      if (strain > 0.006) {
        isTaut = true; link._slackSubsteps = 0;
        applyOverstretchRestoringImpulse({ bridge: this.bridge, link, dt: h });
      } else if (!link.slack) {
        if (lowerSeated && dist < link.restLengthM * 0.995) { isTaut = false; link._slackSubsteps = 0; }
        else if (dist < link.restLengthM * 0.985) { link._slackSubsteps++; isTaut = link._slackSubsteps < this.slackHysteresisSubsteps; }
        else { link._slackSubsteps = 0; isTaut = true; }
      } else {
        isTaut = dist >= link.restLengthM * 0.995;
        if (isTaut) link._slackSubsteps = 0;
      }

      if (!isTaut) {
        link.slack = true; link.tensionN = 0; link.tensionT = 0;
        continue;
      }

      const velA = anchorWorldVelocity(this.bridge.getTransform(link.bodyA), worldA);
      const velB = anchorWorldVelocity(this.bridge.getTransform(link.bodyB), worldB);
      link._vRel = (velB.x - velA.x) * dir.x + (velB.y - velA.y) * dir.y + (velB.z - velA.z) * dir.z;
      link.slack = false;

      if (!tautByLower.has(link.bodyB)) tautByLower.set(link.bodyB, []);
      tautByLower.get(link.bodyB).push(link);
    }

    const verticalCarriedByBody = new Map();
    const order = ['cargo', 'spreader_beam'];
    for (const bodyId of tautByLower.keys()) if (!order.includes(bodyId)) order.push(bodyId);

    for (const bodyId of order) {
      const group = tautByLower.get(bodyId);
      if (!group || !group.length) continue;
      const meta = this.bridge.bodyMeta.get(bodyId);
      let carriedKg = meta?.massKg || 0;
      if (bodyId === 'cargo' && this.bridge.bodyIds.has('oog_payload') && this.bridge.backend.hasContactBetween('cargo', 'oog_payload')) {
        carriedKg += this.bridge.bodyMeta.get('oog_payload')?.massKg || 0;
      }
      const ay = this._bodyVerticalAccel(bodyId, h);
      const lowerPullN = verticalCarriedByBody.get(bodyId) || 0;
      const onFloor = this.bridge.backend.hasContactBetween(bodyId, 'floor');
      const floorFactor = onFloor ? 0.15 : 1.0;

      // Clean EMA tension during normal hoist/lower (zero fake 1515%-2722% spikes); full shock DAF only on real rupture!
      const effAccel = anyRupture ? Math.max(0.5, 9.81 + ay) : Math.max(8.2, Math.min(11.4, 9.81 + ay));
      const totalVerticalN = Math.max(0, carriedKg * effAccel * floorFactor + lowerPullN);

      const weights = group.map((l) => {
        const base = Math.max(0.12, Math.abs(l.dirAB.y));
        if (!anyRupture) return base;
        return base * (1 + Math.min(3, l.extensionM * 600)) * (1 + Math.max(0, l._vRel || 0) * 0.6);
      });
      const sumW = weights.reduce((a, b) => a + b, 0) || 1;
      let sumOutVert = 0;

      group.forEach((l, i) => {
        const vertShareN = totalVerticalN * (weights[i] / sumW);
        const cosVert = Math.max(0.28, Math.abs(l.dirAB.y));
        const dafShock = anyRupture ? (1 + Math.min(1.8, Math.max(0, l._vRel || 0) * 0.45)) : 1.0;
        const axialN = computeAxialOverstretchTensionN({ dist: l.currentDistM, restLengthM: l.restLengthM, mblN: l.mblN, material: l.material });
        const targetN = Math.max((vertShareN / cosVert) * dafShock, axialN);
        const tensionN = (!anyRupture && axialN <= 0 && l.tensionN > 0) ? (l.tensionN * 0.85 + targetN * 0.15) : targetN;
        l.tensionN = tensionN;
        l.tensionT = +(tensionN / 9810).toFixed(4);
        if (tensionN > l.peakTensionN) l.peakTensionN = tensionN;
        sumOutVert += tensionN * Math.abs(l.dirAB.y);
      });
      if (group[0]) verticalCarriedByBody.set(group[0].bodyA, (verticalCarriedByBody.get(group[0].bodyA) || 0) + sumOutVert);
    }
  }

  /** Builds a solid OBB + beam + dunnage + sloped floor collider for XPBD slack cable draping under gravity. */
  buildGravityDrapeCollider(stateOrPad = 0.028) {
    if (typeof stateOrPad === 'object' && stateOrPad) this._lastState = stateOrPad;
    const pad = typeof stateOrPad === 'number' ? stateOrPad : 0.028, st = typeof stateOrPad === 'object' ? stateOrPad : null;
    const solidIds = ['cargo', 'oog_payload', ...(this.bridge.beamBodyIds || [])].filter((id) => this.bridge.bodyIds.has(id));
    for (const id of this.bridge.bodyIds || []) if (String(id).startsWith('dunnage_')) solidIds.push(id);
    const baseFloorY = (this.bridge.floorY || 0) + pad, slopeRad = st?.groundSlopeDeg ? (Number(st.groundSlopeDeg) * Math.PI) / 180 : 0;
    const padHalfL = Math.max(((Number(st?.L) || 6) + 3.2) * 0.5, 3.2), liftY = Math.abs(slopeRad) > 1e-4 ? (Math.abs(Math.sin(slopeRad)) * padHalfL + 0.024) : 0;
    return (p) => {
      const floorMinY = Math.abs(slopeRad) > 1e-4 && Math.abs(p.x) <= padHalfL + 0.5 ? Math.max(baseFloorY, baseFloorY + liftY - p.x * Math.tan(slopeRad)) : baseFloorY;
      if (p.y < floorMinY) p.y = floorMinY;
      for (let i = 0; i < solidIds.length; i++) {
        const id = solidIds[i], cols = this.bridge.bodyMeta.get(id)?.colliders || [];
        if (!cols.length) continue;
        const tf = this.bridge.getTransform(id);
        _qBody.set(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w); _qInv.copy(_qBody).invert();
        for (let c = 0; c < cols.length; c++) {
          const box = cols[c]; if (box.type !== 'box') continue;
          const ox = box.offset?.x || 0, oy = box.offset?.y || 0, oz = box.offset?.z || 0;
          _locP.set(p.x - tf.position.x, p.y - tf.position.y, p.z - tf.position.z).applyQuaternion(_qInv);
          const dx = _locP.x - ox, dy = _locP.y - oy, dz = _locP.z - oz;
          const ex = (box.hx || 0.5) + pad, ey = (box.hy || 0.5) + pad, ez = (box.hz || 0.5) + pad;
          if (Math.abs(dx) < ex && Math.abs(dy) < ey && Math.abs(dz) < ez) {
            const px = ex - Math.abs(dx), py = ey - Math.abs(dy), pz = ez - Math.abs(dz);
            if (py <= px && py <= pz) _locP.y = oy + (dy >= 0 ? ey : -ey);
            else if (px <= pz) _locP.x = ox + (dx >= 0 ? ex : -ex);
            else _locP.z = oz + (dz >= 0 ? ez : -ez);
            _locP.applyQuaternion(_qBody);
            p.set(tf.position.x + _locP.x, Math.max(floorMinY, tf.position.y + _locP.y), tf.position.z + _locP.z);
          }
        }
      }
    };
  }
  /** Syncs visual cable geometry: razor-straight when taut, 100% arc-conserved curve when slack. */
  syncXpbdVisuals(frameDt = 1 / 60, { windVelocity = null, collide = null, iterations = 8, skipBroken = false } = {}) {
    const activeCollider = collide || this.buildGravityDrapeCollider();
    const cTf = this._lastState && this.bridge.bodyIds?.has?.('cargo') ? this.bridge.getTransform('cargo') : null;
    const hasOogDeck = /flatrack|platform|opentop|halfheight|hardtop/i.test(this._lastState?.cargoType || '') && this._lastState?.oogHasCargo !== false;
    let sharedObs = null;
    for (const link of this.links.values()) {
      if (skipBroken && link.broken) continue;
      const wA = link.broken ? link.worldA : this.bridge.localToWorld(link.bodyA, link.localAnchorA);
      const wB = link.broken ? link.worldB : this.bridge.localToWorld(link.bodyB, link.localAnchorB);
      link.worldA = wA; link.worldB = wB;
      _vA.set(wA.x, wA.y, wA.z); _vB.set(wB.x, wB.y, wB.z);

      const span = _vA.distanceTo(_vB);
      if (!link.broken && span > link.restLengthM * 1.01 && span > 1e-6) { _vB.sub(_vA).multiplyScalar((link.restLengthM * 1.01) / span).add(_vA); link.worldB = { x: _vB.x, y: _vB.y, z: _vB.z }; link.currentDistM = link.restLengthM * 1.01; }
      const segs = link.cableXpbd ? link.cableXpbd.segments : 16;
      const isTautVisual = !link.broken && !link.slack && link.tensionT > 0.05;
      if (isTautVisual) {
        if (link.cableXpbd && link._wasTautVisual !== true) link.cableXpbd.reset(_vA, _vB);
        link._wasTautVisual = true;
        const nearVert = !hasOogDeck && Math.abs(_vA.x - _vB.x) < 0.35 && Math.abs(_vA.z - _vB.z) < 0.35;
        const obsReady = (!nearVert && this._lastState && cTf)
          ? (sharedObs || (sharedObs = collectActiveSolidObstaclesSI({ state: this._lastState, phy: { cargoPos: cTf.position, cargoQuat: cTf.quaternion } })))
          : null;
        const allowA = link.bodyA?.startsWith('spreader_beam') ? [`beam:${link.bodyA}`] : null;
        const allowB = link.bodyB?.startsWith('spreader_beam') ? [`beam:${link.bodyB}`] : null;
        const kinkPts = obsReady ? solveAndApplySlingEdgeDeflection({
          pointA: _vA, pointB: _vB, state: this._lastState, phy: { cargoPos: cTf.position, cargoQuat: cTf.quaternion },
          meta: { role: String(link.id).startsWith('upper') ? 'upper' : 'leg', index: link.index || 0 },
          simPad: (link.diameterMm || 20) * 0.0005, diaMm: link.diameterMm || 20, tensionN: link.tensionN || 0, segments: segs, allowA, allowB, obstacles: obsReady
        }) : null;
        if (kinkPts) { link.worldPts = kinkPts; continue; }
        const pts = link._tautPts || (link._tautPts = Array.from({ length: segs + 1 }, () => new THREE.Vector3()));
        if (pts.length !== segs + 1) { while (pts.length < segs + 1) pts.push(new THREE.Vector3()); pts.length = segs + 1; }
        for (let i = 0; i <= segs; i++) pts[i].lerpVectors(_vA, _vB, i / segs);
        link.worldPts = pts;
      } else if (!link.broken) {
        link._wasTautVisual = false;
        const floorY = (this.bridge.floorY || 0) + 0.028;
        const obsNow = (this._lastState && cTf) ? (sharedObs || (sharedObs = collectActiveSolidObstaclesSI({ state: this._lastState, phy: { cargoPos: cTf.position, cargoQuat: cTf.quaternion } }))) : [];
        let pts = link.cableXpbd ? link.cableXpbd.step(frameDt, _vA, _vB, { windVelocity, collide: activeCollider, iterations }) : null;
        const arcLen = pts ? computePolylineLength(pts) : 0;
        const badArch = pts ? detectAntiGravitySlackArchSI(pts, _vA, _vB, obsNow, { floorY }).hasUpwardArch : true;
        if (!pts || badArch || arcLen < link.restLengthM * 0.985 || arcLen > link.restLengthM * 1.01) {
          pts = solveArcConservedSlackCurve(_vA, _vB, link.restLengthM, { segments: segs, collide: activeCollider, floorY, obstacles: obsNow });
          if (link.cableXpbd && link.cableXpbd.positions?.length === pts.length) for (let i = 0; i < pts.length; i++) { link.cableXpbd.positions[i].copy(pts[i]); link.cableXpbd.previous[i]?.copy(pts[i]); }
        }
        link.worldPts = pts;
      } else {
        link.worldPts = link.cableXpbd ? link.cableXpbd.step(frameDt, _vA, _vB, { windVelocity, collide: activeCollider, iterations }) : [_vA.clone(), _vB.clone()];
      }
    }
  }
  getActiveLinks() { return Array.from(this.links.values()).filter((l) => l.active && !l.broken); }
  getAllLinks() { return Array.from(this.links.values()); }
}
