// @purpose: Đồng bộ môi trường thực tế (đà gỗ kê, nền dốc, gió bão/mưa và va chạm gãy chi tiết) vào Rapier3D để hệ thống vận hành như 1 bộ máy vật lý duy nhất
import * as THREE from 'three';
import { getContactFriction } from '../core/MaterialFrictionMatrix.js';
import { computeAerodynamicDragAndFlutter } from '../core/AerodynamicDragAndHoistInertiaSolver.js';
import { computeElastoplasticRestitution } from '../core/PlasticImpactRestitutionModel.js';

const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _vec = new THREE.Vector3();

/**
 * Converts live 3D jobsite dunnage & slope profile (`dunnageGroup.userData.siteProfile`)
 * into static Rapier3D collider specs so falling/tilting cargo collides solidly with timber sleepers & ramps.
 */
export function extractDunnageCollidersForRapier(dunnageGroup, state = {}) {
  const profile = dunnageGroup?.userData?.siteProfile;
  if (!profile || !dunnageGroup?.visible) return [];

  const yaw = Number(dunnageGroup.rotation?.y) || 0;
  const slopeRad = Number(profile.slopeRad) || 0;
  const ox = Number(dunnageGroup.position?.x) || 0;
  const oy = Number(dunnageGroup.position?.y) || 0;
  const oz = Number(dunnageGroup.position?.z) || 0;

  _euler.set(0, yaw, -slopeRad, 'YXZ');
  _quat.setFromEuler(_euler);
  const rot = { x: _quat.x, y: _quat.y, z: _quat.z, w: _quat.w };

  const out = [];
  const baseLiftY = Number(profile.slopeLiftY) || 0;

  // Include thick sloped pad deck collider (0.45m) so heavy 30-66t falling loads never tunnel through the ramp
  if (slopeRad > 1e-4 && profile.padHalfL > 0.2 && profile.padHalfW > 0.2) {
    const padH = 0.45;
    _vec.set(0, (profile.baseTopY || 0.004) - padH * 0.5, 0).applyQuaternion(_quat);
    out.push({
      pos: { x: ox + _vec.x, y: oy + baseLiftY + _vec.y, z: oz + _vec.z },
      L: profile.padHalfL * 2,
      W: profile.padHalfW * 2,
      H: padH,
      rotation: rot
    });
  }

  const beams = Array.isArray(profile.beams) ? profile.beams : [];
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    if (!b) continue;
    const h = Math.max(0.08, Number(b.secH) || Math.max(0.12, (b.topY || 0.2) - (profile.baseTopY || 0)));
    const localCenterY = (b.topY || h) - h * 0.5;
    _vec.set(Number(b.cx) || 0, localCenterY, Number(b.cz) || 0).applyQuaternion(_quat);
    out.push({
      pos: { x: ox + _vec.x, y: Math.max(h * 0.5, oy + baseLiftY + _vec.y), z: oz + _vec.z },
      L: Math.max(0.12, (b.halfW || 0.12) * 2),
      W: Math.max(0.4, (b.halfL || 1.2) * 2),
      H: h,
      rotation: rot
    });
  }
  return out;
}

/**
 * Applies live lateral wind & rain aerodynamic force onto the Rapier3D cargo body during dynamic events
 * so storm sway never freezes or vanishes when a cable ruptures.
 */
export function applyWindForceToRapierCargo({ bridge, phy, state, frameDt = 1 / 60 } = {}) {
  if (!bridge?.ready || !bridge.bodyIds?.has('cargo') || !phy || !state) return false;
  const dt = Math.min(0.05, Math.max(1 / 240, Number(frameDt) || 1 / 60));
  const cTf = bridge.getTransform('cargo');
  if (!cTf?.position) return false;
  const massKg = bridge.bodyMeta?.get('cargo')?.massKg || (Number(state.weight) || 22) * 1000;
  const aero = computeAerodynamicDragAndFlutter({
    massKg, L: Number(state.L) || 6.058, W: Number(state.W) || 2.438, H: Number(state.H) || 2.591,
    quat: cTf.quaternion, linvel: cTf.linvel, angvel: cTf.angvel
  });
  if (aero.dragForceN > 1) {
    bridge.backend.applyImpulseAtPoint('cargo', { x: aero.force.x * dt, y: aero.force.y * dt, z: aero.force.z * dt }, cTf.position);
  }
  const windSpd = Number(phy.liveWindMs ?? state.wind?.speedMps ?? state.wind?.speedMs ?? 0);
  const rainMmH = Number(phy.liveRainMmH ?? state.weather?.rainMmH ?? 0);
  if (windSpd < 0.5 && rainMmH < 0.5) return aero.dragForceN > 1;
  const wForceN = Number(phy.windForceN) || (0.5 * 1.225 * windSpd * windSpd * Math.max(2, (state.L || 6) * (state.H || 2.4)) * 1.25);
  const totalN = Math.min(250000, Math.max(0, wForceN + (Number(phy.rainForceN) || 0)));
  if (totalN < 5) return aero.dragForceN > 1;
  const dirRad = ((Number(state.wind?.dirDeg) || 0) * Math.PI) / 180;
  bridge.backend.applyImpulseAtPoint('cargo', { x: Math.cos(dirRad) * totalN * dt, y: 0, z: Math.sin(dirRad) * totalN * dt }, cTf.position);
  return true;
}

/**
 * Builds intact cable polylines for SafeLiftStructuralDamage so fragile cargo parts
 * (mirrors, bushings, nozzles, railings) keep breaking realistically during dynamic events.
 */
export function buildLiveCablesForStructuralDamage({ phy, attachWorld } = {}) {
  if (!phy || !Array.isArray(phy.cables) || typeof attachWorld !== 'function') return [];
  const out = [];
  for (let i = 0; i < phy.cables.length; i++) {
    const c = phy.cables[i];
    if (!c || c.broken) continue;
    const A = attachWorld(c.a);
    const B = attachWorld(c.b);
    if (!A || !B) continue;
    const pts = Array.isArray(c.xpbdNodes) && c.xpbdNodes.length >= 2 ? c.xpbdNodes : [A, B];
    out.push({
      index: c.index ?? i,
      label: c.label || `LP${(c.index ?? i) + 1}`,
      tensionT: c.tensionT || 0,
      broken: false,
      slack: Boolean(c.slack),
      worldPts: pts
    });
  }
  return out;
}

/**
 * Dynamically updates Rapier3D contact friction based on material pair & live rain (rain > 5 mm/h).
 */
export function syncDynamicFrictionForRapier({ bridge, phy, state } = {}) {
  if (!state) return null;
  const rainMmH = Number(phy?.liveRainMmH ?? state?.weather?.rainMmH ?? (state?.weather?.rain ? 18 : 0));
  const surfaceMat = (state.dunnageQty || 0) > 0 ? 'wood' : (state.siteSurface || 'concrete');
  const cargoMat = state.cargoMaterialClass || 'forged_steel';
  const res = getContactFriction(cargoMat, surfaceMat, { rainMmH });
  const massKg = bridge?.bodyMeta?.get?.('cargo')?.massKg || (Number(state.weight) || 22) * 1000;
  const ep = computeElastoplasticRestitution({
    massAKg: massKg, normalSpeedMps: Math.max(1.5, Math.abs(phy?.cargoVel?.y || 2.5)),
    materialA: cargoMat === 'forged_steel' ? 'sheet_steel' : cargoMat,
    materialB: surfaceMat === 'wood' ? 'timber_dunnage' : 'concrete_quay',
    baseRestitution: res.restitution
  });
  const effRestitution = massKg >= 5000 ? Math.min(res.restitution, ep.restitution) : res.restitution;
  if (phy) phy._liveContactFriction = { ...res, restitution: effRestitution };
  if (bridge?.ready && bridge.backend?.bodies?.has?.('cargo')) {
    const body = bridge.backend.bodies.get('cargo');
    const colCount = typeof body?.numColliders === 'function' ? body.numColliders() : 0;
    for (let i = 0; i < colCount; i++) {
      body.collider(i)?.setFriction?.(res.mu * ep.slideFrictionBoost);
      body.collider(i)?.setRestitution?.(effRestitution);
    }
  }
  return { ...res, restitution: effRestitution };
}
