// @purpose: Vật lý vỡ "Cái Bát Vỡ" v7.6 theo động năng Ek: giữ nguyên vật liệu gỗ + chụp trắng + dây đai cam gốc, khuyết đúng góc chạm, 0 mô-tơ xanh giả, 0mm xuyên khung thép Flat Rack & Hard Sleep Zero-Jitter
import * as THREE from 'three';
import { playPhysicsImpactSound } from '../../sim/PhysicsImpactAudio.js';
import { createSoftDustTexture, createJaggedPlankGeo, createCrateWoodPlankMaterial, buildBowlFracturedCrateShell } from './CrateShatterGeometryHelper.js';
import { stepRigidDebrisBody, separateDynamicPairs, computeRotatedBoxExtY, measureMaxPairwiseOverlapMm } from './RigidDebrisCollisionAndSleep.js';
import { buildHollowContainerShell, enforceHollowShellContainment, measureHollowWallPenetrationMm } from './HollowShellCollisionGuard.js';
import { evaluateImpactEnergyTier } from '../../core/ImpactEnergyDamageModel.js';

const WOOD_RESTITUTION = 0.22, WOOD_FRICTION = 0.62;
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
  const shards = [], droppedShackles = [], hiddenMeshes = [];
  let dustSys = null, breachedShell = null, flatRackShell = null, shattered = false, lastEnergyTier = 'none';

  const hideIntactCrateAndReleaseShackles = (cargoRootGroup, activeCargoVisual, blastScale) => {
    const target = activeCargoVisual || cargoRootGroup;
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

  const spawnSoftDustParticles = (center, L, W, floorY, rand) => {
    const count = 36, positions = new Float32Array(count * 3), vels = [];
    for (let i = 0; i < count; i++) {
      const az = rand() * Math.PI * 2, rad = (0.25 + rand() * 0.40) * Math.max(L, W);
      positions[i * 3] = center.x + Math.cos(az) * rad; positions[i * 3 + 1] = floorY + 0.08 + rand() * 0.34; positions[i * 3 + 2] = center.z + Math.sin(az) * rad;
      vels.push(new THREE.Vector3(Math.cos(az) * (0.8 + rand() * 1.2), 0.22 + rand() * 0.36, Math.sin(az) * (0.8 + rand() * 1.2)));
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ map: createSoftDustTexture(), color: 0xd8be94, size: 0.44, transparent: true, opacity: 0.32, depthWrite: false, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat); pts.name = 'CrateSoftWoodDust';
    root.add(pts); dustSys = { pts, vels, age: 0, maxLife: 1.1 };
  };

  const spawnBowlFractureAt = ({
    center, vel, L, W, H, energy, floorY, targetScene, frShell = null,
    impactSignX = 1, impactSignZ = 1, sourceWoodMat = null, hasPolyHood = true, isFlatRackOog = false
  }) => {
    if (!root.parent && (targetScene || scene)) (targetScene || scene).add(root);
    flatRackShell = frShell; lastEnergyTier = energy.tier;
    const rand = seededRand(Math.round((L * 100 + W * 50 + energy.energyKj) * 13));
    const sx = impactSignX >= 0 ? 1 : -1, sz = impactSignZ >= 0 ? 1 : -1;

    // 1. Original-geometry preserving "broken bowl" shell (1:1 L×W×H, wood planks + polyHood, missing ONLY impacted corner!)
    const shell = buildBowlFracturedCrateShell(L, W, H, { impactSignX: sx, impactSignZ: sz, sourceWoodMat, hasPolyHood, severity: energy.tier });
    const shHx = shell.userData.halfX, shHy = shell.userData.halfY, shHz = shell.userData.halfZ;
    shell.rotation.set(sz * 0.03, (rand() - 0.5) * 0.07, -sx * 0.025);
    shell.quaternion.setFromEuler(shell.rotation);
    const shellExtY = computeRotatedBoxExtY(shell, shHx, shHy, shHz);
    shell.position.set(center.x, Math.max(floorY + shellExtY + 0.002, center.y), center.z);
    root.add(shell);
    breachedShell = {
      mesh: shell, hx: shHx, hy: shHy, hz: shHz, halfY: shHy, sleeping: false, resting: false,
      vel: new THREE.Vector3((vel?.x || 0) * 0.14, 0, sz * Math.max(0.35, Math.abs(vel?.z || 0) * 0.20)),
      omega: new THREE.Vector3(sz * 0.08, 0.04, -sx * 0.08)
    };
    if (flatRackShell) enforceHollowShellContainment(breachedShell, flatRackShell, { floorY, gapM: 0.05 });

    // 2. Fragments strictly sourced from the missing impacted corner: wood planks + ripped white polyHood + snapped orange straps
    const plankMat = createCrateWoodPlankMaterial(sourceWoodMat);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x8f6234, roughness: 0.90, metalness: 0.04 });
    const polyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.46, metalness: 0.02, side: THREE.DoubleSide });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xff5500, roughness: 0.55, metalness: 0.08 });
    const cornerX = breachedShell.mesh.position.x + sx * (L * 0.34);
    const cornerZ = breachedShell.mesh.position.z + sz * (W * 0.54);

    const plankCount = Math.max(3, energy.plankCount || 6);
    const spawnShard = (mesh, hx, hy, hz, idx, total) => {
      mesh.castShadow = true; mesh.receiveShadow = true;
      const spreadAng = (idx / Math.max(1, total) - 0.5) * Math.PI * 0.95;
      mesh.rotation.set((rand() - 0.5) * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.35);
      mesh.quaternion.setFromEuler(mesh.rotation);
      const extY = computeRotatedBoxExtY(mesh, hx, hy, hz);
      mesh.position.set(cornerX + sx * (0.15 + Math.cos(spreadAng) * 0.45 + rand() * 0.3), floorY + extY + 0.18 + rand() * 0.42, cornerZ + sz * (0.20 + Math.abs(Math.sin(spreadAng)) * 0.45 + rand() * 0.3));
      root.add(mesh);
      const spd = (1.1 + rand() * 1.6) * energy.speedScale;
      const body = {
        mesh, hx, hy, hz, halfY: hy, sleeping: false, resting: false,
        vel: new THREE.Vector3(sx * (0.4 + Math.abs(Math.cos(spreadAng))) * spd, (0.65 + rand() * 0.95) * energy.speedScale, sz * (0.65 + Math.abs(Math.sin(spreadAng))) * spd),
        omega: new THREE.Vector3((rand() - 0.5) * 7.5, (rand() - 0.5) * 5.0, (rand() - 0.5) * 7.5)
      };
      if (flatRackShell) enforceHollowShellContainment(body, flatRackShell, { floorY, gapM: 0.02 });
      shards.push(body);
    };

    for (let i = 0; i < plankCount; i++) {
      const isRail = i >= plankCount - 2;
      const pL = isRail ? (0.75 + rand() * 0.55) : (0.55 + rand() * 0.72);
      const pT = isRail ? 0.08 : 0.042, pW = isRail ? 0.095 : (0.16 + rand() * 0.16);
      const m = new THREE.Mesh(createJaggedPlankGeo(pL, pT, pW, rand() * pL * 0.18, rand() * pL * 0.14), isRail ? railMat : plankMat);
      m.name = isRail ? `BrokenWoodRail_${i}` : `BrokenWoodPlank_${i}`;
      spawnShard(m, pL * 0.5, pT * 0.5, pW * 0.5, i, plankCount);
    }
    if (hasPolyHood) {
      for (let h = 0; h < 2; h++) {
        const fL = 0.65 + rand() * 0.45, fW = 0.45 + rand() * 0.35;
        const m = new THREE.Mesh(createJaggedPlankGeo(fL, 0.02, fW, 0.14, 0.10), polyMat);
        m.name = `RippedPolyHoodShard_${h}`;
        spawnShard(m, fL * 0.5, 0.015, fW * 0.5, h, 2);
      }
    }
    if (isFlatRackOog) {
      for (let s = 0; s < 2; s++) {
        const sL = 0.85 + rand() * 0.45;
        const m = new THREE.Mesh(new THREE.BoxGeometry(sL, 0.015, 0.075), strapMat);
        m.name = `SnappedOrangeStrapShard_${s}`;
        spawnShard(m, sL * 0.5, 0.012, 0.04, s, 2);
      }
    }

    spawnSoftDustParticles(breachedShell.mesh.position, L, W, floorY, rand);
    playPhysicsImpactSound({ materialClass: 'wood', velocityMps: energy.effSpeedMps, kineticEnergyJ: energy.energyJ });
    shattered = true;
    return true;
  };

  /** Case A: Standalone wooden crate experiences energy-scaled "broken bowl" fracture. */
  const evaluateImpact = ({ cargoRootGroup = null, activeCargoVisual = null, state = {}, cargoPos = { x: 0, y: 1.2, z: 0 }, cargoVel = null, impactSpeedMps = 0, dropHeightM = 0, massKg = null, floorY = 0, targetScene = null, energyInfo = null } = {}) => {
    if (shattered || !isStandaloneWoodenCrate(state)) return false;
    const mKg = Number(massKg) || Math.max(500, (Number(state?.weight) || 4.5) * 1000);
    const energy = energyInfo || evaluateImpactEnergyTier({ massKg: mKg, impactSpeedMps, dropHeightM });
    if (!energy.crateBreach) return false;
    let sourceWoodMat = null;
    (activeCargoVisual || cargoRootGroup)?.traverse((o) => { if (!sourceWoodMat && o.isMesh && o.material?.map) sourceWoodMat = o.material; });
    hideIntactCrateAndReleaseShackles(cargoRootGroup, activeCargoVisual, energy.speedScale);
    return spawnBowlFractureAt({
      center: cargoPos, vel: cargoVel, L: Number(state?.L) || 4.0, W: Number(state?.W) || 2.2, H: Number(state?.H) || 2.0,
      energy, floorY, targetScene, frShell: null, impactSignX: 1, impactSignZ: 1, sourceWoodMat, hasPolyHood: false, isFlatRackOog: false
    });
  };

  /** Case B: Detached wooden OOG crate on Flat Rack fractures 1:1 with original wood + polyHood + straps (0mm steel clip). */
  const shatterDetachedOogCrate = ({ oogGroup = null, worldPos = null, worldVel = null, half = null, state = {}, cargoPos = null, cargoQuat = null, impactSpeedMps = 3.2, dropHeightM = 0, floorY = 0, targetScene = null, energyInfo = null } = {}) => {
    if (shattered || !oogGroup || !worldPos || !isOogCargoWoodenCrate(state)) return false;
    const oogMassKg = Math.max(1500, ((Number(state?.weight) || 18) - (Number(state?.tareT) || 4.8)) * 1000);
    const energy = energyInfo || evaluateImpactEnergyTier({ massKg: oogMassKg, impactSpeedMps, dropHeightM: dropHeightM || ((impactSpeedMps * impactSpeedMps) / 19.62) });
    if (!energy.crateBreach) return false;
    let sourceWoodMat = null, hasPolyHood = false;
    oogGroup.traverse((o) => {
      if (!o.isMesh) return;
      if (!sourceWoodMat && o.material?.map) sourceWoodMat = o.material;
      if (o.material?.color && o.material.color.getHex() === 0xf1f5f9) hasPolyHood = true;
    });
    hiddenMeshes.push({ mesh: oogGroup, prevVisible: oogGroup.visible }); oogGroup.visible = false;
    const meta = oogGroup.userData?.oogMeta || {};
    const L = Math.max(0.8, Number(state?.oogL) || Number(meta.cL) || Number(state?.oogCargoL) || ((half?.hx || 2.4) * 2));
    const W = Math.max(0.8, Number(state?.oogW) || Number(meta.cW) || Number(state?.oogCargoW) || ((half?.hz || 1.0) * 2));
    const H = Math.max(0.6, Number(state?.oogH) || Number(meta.cH) || Number(state?.oogCargoH) || ((half?.hy || 0.9) * 2));
    const frPos = cargoPos || { x: 0, y: (Number(state?.H) || 2.591) * 0.5, z: 0 };
    const frShell = buildHollowContainerShell(frPos, cargoQuat, state, 'flatrack');
    const sideZ = (worldPos.z - (frPos.z || 0)) >= 0 ? 1 : -1;
    const minClearZ = ((Number(state?.W) || 2.438) * 0.5) + W * 0.5 + 0.48;
    const curOffZ = worldPos.z - (frPos.z || 0);
    const safeZ = Math.abs(curOffZ) < minClearZ ? (frPos.z || 0) + sideZ * minClearZ : worldPos.z;
    return spawnBowlFractureAt({
      center: new THREE.Vector3(worldPos.x, worldPos.y, safeZ), vel: worldVel, L, W, H, energy, floorY, targetScene,
      frShell, impactSignX: (worldVel?.x || 0) < -0.1 ? -1 : 1, impactSignZ: sideZ, sourceWoodMat, hasPolyHood, isFlatRackOog: true
    });
  };

  const step = (dt = 1 / 60, { floorY = 0, cargoPos = null, cargoQuat = null, state = null } = {}) => {
    const h = Math.max(0.001, Math.min(0.05, dt));
    if (state?.cargoType === 'flatrack' && cargoPos && shattered) flatRackShell = buildHollowContainerShell(cargoPos, cargoQuat, state, 'flatrack');
    if (breachedShell) { stepRigidDebrisBody(breachedShell, h, { floorY, restitution: 0.12, friction: 0.78, flattenTilt: true }); if (flatRackShell) enforceHollowShellContainment(breachedShell, flatRackShell, { floorY, gapM: 0.02 }); }
    for (let i = 0; i < shards.length; i++) { stepRigidDebrisBody(shards[i], h, { floorY, restitution: WOOD_RESTITUTION, friction: WOOD_FRICTION, flattenTilt: true }); if (flatRackShell) enforceHollowShellContainment(shards[i], flatRackShell, { floorY, gapM: 0.015 }); }
    if (shards.length > 1) separateDynamicPairs(shards, { passes: 3, gapM: 0.004, floorY });
    for (let i = 0; i < droppedShackles.length; i++) stepRigidDebrisBody(droppedShackles[i], h, { floorY, restitution: 0.28, friction: 0.58, isWorldNode: true });
    if (dustSys) {
      dustSys.age += h;
      const arr = dustSys.pts.geometry.attributes.position.array;
      for (let i = 0; i < dustSys.vels.length; i++) { const v = dustSys.vels[i]; arr[i * 3] += v.x * h; arr[i * 3 + 1] = Math.max(floorY + 0.05, arr[i * 3 + 1] + v.y * h); arr[i * 3 + 2] += v.z * h; v.multiplyScalar(Math.max(0, 1 - 2.6 * h)); }
      dustSys.pts.geometry.attributes.position.needsUpdate = true; dustSys.pts.material.opacity = Math.max(0, 0.32 * (1 - dustSys.age / dustSys.maxLife));
      if (dustSys.age >= dustSys.maxLife) { root.remove(dustSys.pts); disposeTree(dustSys.pts); dustSys = null; }
    }
  };

  const reset = () => {
    hiddenMeshes.forEach((h) => { if (h.mesh) h.mesh.visible = h.prevVisible; }); hiddenMeshes.length = 0;
    droppedShackles.forEach((ds) => { if (ds.node) { ds.node.position.copy(ds.origPos); ds.node.quaternion.copy(ds.origQuat); ds.node.visible = true; } }); droppedShackles.length = 0;
    while (root.children.length) { const ch = root.children[root.children.length - 1]; root.remove(ch); disposeTree(ch); }
    shards.length = 0; flatRackShell = null; dustSys = null; breachedShell = null; shattered = false; lastEnergyTier = 'none';
  };

  const getDiagnostics = () => {
    const pYs = shards.map((p) => +(p.mesh.position.y - computeRotatedBoxExtY(p.mesh, p.hx, p.hy, p.hz)).toFixed(4));
    const allBodies = [...shards, ...(breachedShell ? [breachedShell] : [])];
    return {
      shattered, energyTier: lastEnergyTier, plankCount: shards.length,
      breachedShellVisible: Boolean(breachedShell?.mesh?.visible),
      breachedCrateDims: breachedShell?.mesh?.userData?.exactDims || null,
      hasFakeBlueMotor: Boolean(breachedShell?.mesh?.userData?.hasFakeBlueMotor),
      flatRackOverlapMm: flatRackShell ? measureHollowWallPenetrationMm(allBodies, flatRackShell) : 0,
      breachSideZ: breachedShell?.mesh?.userData?.breachSideZ ?? 1,
      shellPos: breachedShell?.mesh ? [+breachedShell.mesh.position.x.toFixed(3), +breachedShell.mesh.position.y.toFixed(3), +breachedShell.mesh.position.z.toFixed(3)] : null,
      allSleeping: allBodies.length > 0 && allBodies.every((b) => Boolean(b.sleeping)),
      maxPairOverlapMm: measureMaxPairwiseOverlapMm(shards),
      minPlankY: pYs.length ? Math.min(...pYs) : null,
      maxSettledPlankMinY: pYs.length ? Math.max(...pYs) : null
    };
  };

  return { root, evaluateImpact, shatterDetachedOogCrate, step, reset, getDiagnostics };
}
