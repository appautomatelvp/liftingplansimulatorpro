// @purpose: Vật lý phá hủy thùng gỗ v8.0 theo xung lực Rapier3D thật (v_impact >= 2.2 m/s hoặc lực đè >= 35 kN tại contactPoint/contactNormal): tách đôi left_hull_half & right_hull_half, 16–24 thanh ván dài (aspect >= 4.0), đai thép bung + bụi mùn cưa 1.4s & Reset 100%
import * as THREE from 'three';
import { playPhysicsImpactSound } from '../../sim/PhysicsImpactAudio.js';
import { createSoftDustTexture } from './CrateShatterGeometryHelper.js';
import { assembleDestructibleCrateParts, buildElongatedTimberPlanks } from './DestructibleCrateAssembler.js';
import { stepRigidDebrisBody, separateDynamicPairs, computeRotatedBoxExtY, measureMaxPairwiseOverlapMm } from './RigidDebrisCollisionAndSleep.js';
import { buildHollowContainerShell, enforceHollowShellContainment, measureHollowWallPenetrationMm } from './HollowShellCollisionGuard.js';
import { evaluateImpactEnergyTier } from '../../core/ImpactEnergyDamageModel.js';

const WOOD_RESTITUTION = 0.20, WOOD_FRICTION = 0.65;
const _wPos = new THREE.Vector3(), _wQuat = new THREE.Quaternion();

function seededRand(seed) {
  let s = (seed | 0) || 1337;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

function disposeTree(obj) {
  if (!obj) return;
  const g = new Set(), m = new Set();
  obj.traverse((o) => {
    if (o.geometry && !g.has(o.geometry)) { g.add(o.geometry); o.geometry.dispose?.(); }
    (Array.isArray(o.material) ? o.material : (o.material ? [o.material] : [])).forEach((mt) => { if (mt && !m.has(mt)) { m.add(mt); mt.map?.dispose?.(); mt.dispose?.(); } });
  });
}

export function isStandaloneWoodenCrate(state = {}) { const ct = String(state?.cargoType || '').toLowerCase(); return ct === 'crate' || ct.includes('crate') || ct.includes('wood'); }
export function isOogCargoWoodenCrate(state = {}) { return state?.oogHasCargo !== false && !/machinery|bare|pipe|coil|steel|turbine|generator|transformer|vehicle|boat/i.test(String(state?.oogCargoStyle || state?.oogType || 'crate')); }

export function createWoodenCrateShatterController({ scene } = {}) {
  const root = new THREE.Group(); root.name = 'SafeLiftWoodenCrateShatterGroup';
  if (scene) scene.add(root);
  const shards = [], hullBodies = [], droppedShackles = [], hiddenMeshes = [];
  let dustSys = null, flatRackShell = null, shattered = false, lastEnergyTier = 'none', lastExactDims = null;

  const hideIntactCrateAndReleaseShackles = (cargoRootGroup, activeCargoVisual, blastScale) => {
    const target = cargoRootGroup || activeCargoVisual;
    if (!target) return;
    target.updateMatrixWorld(true);
    target.traverse((o) => {
      const nm = String(o.name || '');
      if (/^Pad_Eye_Lug_Plate_LP\d+/i.test(nm)) { hiddenMeshes.push({ mesh: o, prevVisible: o.visible }); o.visible = false; return; }
      if (/^Shackle_Hardware_LP\d+/i.test(nm) && o.visible) {
        o.getWorldPosition(_wPos); o.getWorldQuaternion(_wQuat);
        droppedShackles.push({
          node: o, parent: o.parent, origPos: o.position.clone(), origQuat: o.quaternion.clone(),
          worldPos: _wPos.clone(), hx: 0.065, hy: 0.065, hz: 0.065, halfY: 0.065, sleeping: false, resting: false,
          vel: new THREE.Vector3((_wPos.x >= 0 ? 1 : -1) * 1.05 * blastScale, 0.32, (_wPos.z >= 0 ? 1 : -1) * 1.05 * blastScale),
          omega: new THREE.Vector3(6.0, 4.0, -5.2)
        });
        return;
      }
      if (!o.isMesh || !o.visible || /cog|force_vector|decal|twistlock/i.test(nm)) return;
      if (o.parent && /^Shackle_Hardware_LP\d+|^Pad_Eye_Lug_Plate_LP\d+/i.test(String(o.parent.name || ''))) return;
      hiddenMeshes.push({ mesh: o, prevVisible: o.visible }); o.visible = false;
    });
  };

  const spawnSawdustCloud = (origin, L, W, floorY, rand) => {
    const count = 42, positions = new Float32Array(count * 3), vels = [];
    for (let i = 0; i < count; i++) {
      const az = rand() * Math.PI * 2, rad = (0.18 + rand() * 0.42) * Math.max(L, W);
      positions[i * 3] = origin.x + Math.cos(az) * rad; positions[i * 3 + 1] = floorY + 0.08 + rand() * 0.40; positions[i * 3 + 2] = origin.z + Math.sin(az) * rad;
      vels.push(new THREE.Vector3(Math.cos(az) * (0.75 + rand() * 1.25), 0.28 + rand() * 0.42, Math.sin(az) * (0.75 + rand() * 1.25)));
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ map: createSoftDustTexture(), color: 0xd8be94, size: 0.42, transparent: true, opacity: 0.34, depthWrite: false, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat); pts.name = 'CrateSoftWoodDust';
    root.add(pts); dustSys = { pts, vels, age: 0, maxLife: 1.4 };
  };

  const spawnMultiPartFracture = ({ center, vel, L, W, H, energy, floorY, targetScene, frShell = null, sourceWoodMat = null, hasPolyHood = false, contactNormal = null }) => {
    if (!root.parent && (targetScene || scene)) (targetScene || scene).add(root);
    flatRackShell = frShell; lastEnergyTier = energy.tier;
    const rand = seededRand(Math.round((L * 100 + W * 50 + (energy.energyKj || 20)) * 17));
    const parts = assembleDestructibleCrateParts(L, W, H, { sourceWoodMat, hasPolyHood });
    lastExactDims = parts.exactDims;
    const baseCenterY = Math.max(floorY + H * 0.5 + 0.004, center.y);

    // 1. Bottom skid + recessed industrial machinery core stays grounded at impact zone
    parts.bottomSkid.position.set(center.x, baseCenterY, center.z);
    root.add(parts.bottomSkid);
    const skidBody = { mesh: parts.bottomSkid, hx: L * 0.5, hy: H * 0.5, hz: W * 0.5, halfY: H * 0.5, sleeping: false, resting: false, vel: new THREE.Vector3((vel?.x || 0) * 0.10, 0, (vel?.z || 0) * 0.10), omega: new THREE.Vector3(0, 0, 0) };
    if (flatRackShell) enforceHollowShellContainment(skidBody, flatRackShell, { floorY, gapM: 0.03 });
    hullBodies.push(skidBody);

    // 2. Left & right split hull halves burst outward away from fracture seam revealing inner machinery core
    [[-1, parts.leftHalf], [1, parts.rightHalf]].forEach(([sgn, mesh]) => {
      mesh.position.set(center.x + sgn * 0.14, baseCenterY + 0.04, center.z);
      mesh.rotation.set((rand() - 0.5) * 0.08, sgn * 0.12, -sgn * 0.24);
      mesh.quaternion.setFromEuler(mesh.rotation);
      const extY = computeRotatedBoxExtY(mesh, L * 0.25, H * 0.5, W * 0.5);
      mesh.position.y = Math.max(floorY + extY + 0.002, mesh.position.y);
      root.add(mesh);
      const hb = { mesh, hx: L * 0.25, hy: H * 0.5, hz: W * 0.5, halfY: H * 0.5, sleeping: false, resting: false, vel: new THREE.Vector3(sgn * (0.85 + rand() * 0.45) * energy.speedScale, 0.35, (rand() - 0.5) * 0.6), omega: new THREE.Vector3(0, sgn * 0.3, -sgn * 0.9) };
      if (flatRackShell) enforceHollowShellContainment(hb, flatRackShell, { floorY, gapM: 0.03 });
      hullBodies.push(hb);
    });

    // 3. 16-24 elongated splintered timber planks (aspect >= 4.0) spawned inside original crate Box3
    const plankCount = Math.max(16, Math.min(24, Math.round(16 + (energy.plankCount || 6) * 0.8)));
    const planks = buildElongatedTimberPlanks({ count: plankCount, center: new THREE.Vector3(center.x, baseCenterY, center.z), L, W, H, floorY, contactNormal, energyScale: energy.speedScale || 1.0, plankMat: parts.plankMat, frameMat: parts.frameMat, rand });
    for (const p of planks) {
      root.add(p.mesh);
      if (flatRackShell) enforceHollowShellContainment(p, flatRackShell, { floorY, gapM: 0.015 });
      shards.push(p);
    }

    // 4. Sprung steel straps curling outward
    parts.straps.forEach((st, idx) => {
      const sgn = idx % 2 === 0 ? 1 : -1;
      st.mesh.position.set(center.x + sgn * L * 0.22, Math.max(floorY + 0.08, baseCenterY + H * 0.25), center.z + sgn * W * 0.25);
      st.mesh.rotation.set(0.2, idx * 1.4, sgn * 0.35); st.mesh.quaternion.setFromEuler(st.mesh.rotation);
      root.add(st.mesh);
      shards.push({ mesh: st.mesh, hx: st.hx, hy: st.hy, hz: st.hz, halfY: st.hy, sleeping: false, resting: false, vel: new THREE.Vector3(sgn * 1.4, 0.9, sgn * 1.1), omega: new THREE.Vector3(4.5, -3.5, 5.2) });
    });

    spawnSawdustCloud(skidBody.mesh.position, L, W, floorY, rand);
    playPhysicsImpactSound({ materialClass: 'wood', velocityMps: Math.max(2.2, energy.effSpeedMps || 3.0), kineticEnergyJ: energy.energyJ || 25000 });
    shattered = true;
    return true;
  };

  const evaluateImpact = ({ cargoRootGroup = null, activeCargoVisual = null, state = {}, cargoPos = { x: 0, y: 1.2, z: 0 }, cargoVel = null, impactSpeedMps = 0, dropHeightM = 0, massKg = null, floorY = 0, targetScene = null, energyInfo = null, maxCrushForceN = 0, contactImpacts = [] } = {}) => {
    if (shattered || !isStandaloneWoodenCrate(state)) return false;
    const mKg = Number(massKg) || Math.max(500, (Number(state?.weight) || 4.5) * 1000);
    const crushTriggered = Number(maxCrushForceN) >= 35000;
    const effSpeed = Math.max(Number(impactSpeedMps) || 0, crushTriggered ? 3.2 : 0);
    const energy = energyInfo || evaluateImpactEnergyTier({ massKg: mKg, impactSpeedMps: effSpeed, dropHeightM });
    if (!crushTriggered && effSpeed < 2.2 && !energy.crateBreach) return false;
    let sourceWoodMat = null;
    (activeCargoVisual || cargoRootGroup)?.traverse((o) => { if (!sourceWoodMat && o.isMesh && o.material?.map) sourceWoodMat = o.material; });
    const hitNormal = contactImpacts?.[0]?.contactNormal || { x: 0, y: 1, z: 0 };
    hideIntactCrateAndReleaseShackles(cargoRootGroup, activeCargoVisual, energy.speedScale || 1.0);
    return spawnMultiPartFracture({ center: cargoPos, vel: cargoVel, L: Number(state?.L) || 4.0, W: Number(state?.W) || 2.2, H: Number(state?.H) || 2.0, energy, floorY, targetScene, frShell: null, sourceWoodMat, hasPolyHood: false, contactNormal: hitNormal });
  };

  const shatterDetachedOogCrate = ({ oogGroup = null, worldPos = null, worldVel = null, half = null, state = {}, cargoPos = null, cargoQuat = null, impactSpeedMps = 3.2, dropHeightM = 0, floorY = 0, targetScene = null, energyInfo = null, contactNormal = null } = {}) => {
    if (shattered || !oogGroup || !worldPos || !isOogCargoWoodenCrate(state)) return false;
    const oogMassKg = Math.max(1500, ((Number(state?.weight) || 18) - (Number(state?.tareT) || 4.8)) * 1000);
    const energy = energyInfo || evaluateImpactEnergyTier({ massKg: oogMassKg, impactSpeedMps, dropHeightM: dropHeightM || ((impactSpeedMps * impactSpeedMps) / 19.62) });
    if (impactSpeedMps < 2.2 && !energy.crateBreach) return false;
    let sourceWoodMat = null, hasPolyHood = false;
    oogGroup.traverse((o) => { if (!o.isMesh) return; if (!sourceWoodMat && o.material?.map) sourceWoodMat = o.material; if (o.material?.color?.getHex?.() === 0xf1f5f9) hasPolyHood = true; });
    hiddenMeshes.push({ mesh: oogGroup, prevVisible: oogGroup.visible }); oogGroup.visible = false;
    const meta = oogGroup.userData?.oogMeta || {};
    const L = Math.max(0.8, Number(state?.oogL) || Number(meta.cL) || Number(state?.oogCargoL) || ((half?.hx || 2.4) * 2));
    const W = Math.max(0.8, Number(state?.oogW) || Number(meta.cW) || Number(state?.oogCargoW) || ((half?.hz || 1.0) * 2));
    const H = Math.max(0.6, Number(state?.oogH) || Number(meta.cH) || Number(state?.oogCargoH) || ((half?.hy || 0.9) * 2));
    const frPos = cargoPos || { x: 0, y: (Number(state?.H) || 2.591) * 0.5, z: 0 };
    const frShell = buildHollowContainerShell(frPos, cargoQuat, state, 'flatrack');
    const sideZ = (worldPos.z - (frPos.z || 0)) >= 0 ? 1 : -1;
    const minClearZ = ((Number(state?.W) || 2.438) * 0.5) + W * 0.5 + 0.48;
    const safeZ = Math.abs(worldPos.z - (frPos.z || 0)) < minClearZ ? (frPos.z || 0) + sideZ * minClearZ : worldPos.z;
    return spawnMultiPartFracture({ center: new THREE.Vector3(worldPos.x, worldPos.y, safeZ), vel: worldVel, L, W, H, energy, floorY, targetScene, frShell, sourceWoodMat, hasPolyHood, contactNormal: contactNormal || { x: 0, y: 0.7, z: sideZ * 0.7 } });
  };

  const step = (dt = 1 / 60, { floorY = 0, cargoPos = null, cargoQuat = null, state = null } = {}) => {
    const h = Math.max(0.001, Math.min(0.05, dt));
    if (state?.cargoType === 'flatrack' && cargoPos && shattered) flatRackShell = buildHollowContainerShell(cargoPos, cargoQuat, state, 'flatrack');
    for (let i = 0; i < hullBodies.length; i++) { stepRigidDebrisBody(hullBodies[i], h, { floorY, restitution: 0.14, friction: 0.78, flattenTilt: true }); if (flatRackShell) enforceHollowShellContainment(hullBodies[i], flatRackShell, { floorY, gapM: 0.02 }); }
    for (let i = 0; i < shards.length; i++) { stepRigidDebrisBody(shards[i], h, { floorY, restitution: WOOD_RESTITUTION, friction: WOOD_FRICTION, flattenTilt: true }); if (flatRackShell) enforceHollowShellContainment(shards[i], flatRackShell, { floorY, gapM: 0.015 }); }
    if (shards.length > 1) separateDynamicPairs(shards, { passes: 3, gapM: 0.004, floorY });
    for (let i = 0; i < droppedShackles.length; i++) stepRigidDebrisBody(droppedShackles[i], h, { floorY, restitution: 0.28, friction: 0.58, isWorldNode: true });
    if (dustSys) {
      dustSys.age += h;
      const arr = dustSys.pts.geometry.attributes.position.array;
      for (let i = 0; i < dustSys.vels.length; i++) { const v = dustSys.vels[i]; arr[i * 3] += v.x * h; arr[i * 3 + 1] = Math.max(floorY + 0.05, arr[i * 3 + 1] + v.y * h); arr[i * 3 + 2] += v.z * h; v.multiplyScalar(Math.max(0, 1 - 2.2 * h)); }
      dustSys.pts.geometry.attributes.position.needsUpdate = true; dustSys.pts.material.opacity = Math.max(0, 0.34 * (1 - dustSys.age / dustSys.maxLife));
      if (dustSys.age >= dustSys.maxLife) { root.remove(dustSys.pts); disposeTree(dustSys.pts); dustSys = null; }
    }
  };

  const reset = () => {
    hiddenMeshes.forEach((h) => { if (h.mesh) h.mesh.visible = h.prevVisible; }); hiddenMeshes.length = 0;
    droppedShackles.forEach((ds) => { if (ds.node) { ds.node.position.copy(ds.origPos); ds.node.quaternion.copy(ds.origQuat); ds.node.visible = true; } }); droppedShackles.length = 0;
    while (root.children.length) { const ch = root.children[root.children.length - 1]; root.remove(ch); disposeTree(ch); }
    shards.length = 0; hullBodies.length = 0; flatRackShell = null; dustSys = null; shattered = false; lastEnergyTier = 'none'; lastExactDims = null;
  };

  const getDiagnostics = () => {
    const pYs = shards.map((p) => +(p.mesh.position.y - computeRotatedBoxExtY(p.mesh, p.hx, p.hy, p.hz)).toFixed(4));
    const allBodies = [...shards, ...hullBodies];
    return {
      shattered, energyTier: lastEnergyTier, plankCount: shards.length,
      breachedShellVisible: hullBodies.some((b) => b.mesh?.visible),
      breachedCrateDims: lastExactDims, hasFakeBlueMotor: false,
      flatRackOverlapMm: flatRackShell ? measureHollowWallPenetrationMm(allBodies, flatRackShell) : 0,
      shellPos: hullBodies[0]?.mesh ? [+hullBodies[0].mesh.position.x.toFixed(3), +hullBodies[0].mesh.position.y.toFixed(3), +hullBodies[0].mesh.position.z.toFixed(3)] : null,
      allSleeping: allBodies.length > 0 && allBodies.every((b) => Boolean(b.sleeping)),
      maxPairOverlapMm: measureMaxPairwiseOverlapMm(shards),
      minPlankY: pYs.length ? Math.min(...pYs) : null,
      maxSettledPlankMinY: pYs.length ? Math.max(...pYs) : null
    };
  };

  return { root, evaluateImpact, shatterDetachedOogCrate, step, reset, getDiagnostics };
}
