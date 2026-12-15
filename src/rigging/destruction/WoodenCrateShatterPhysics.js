// @purpose: Vật lý vỡ thùng gỗ AAA: 14 mảnh ván gãy chéo 6-DOF (e=0.22, mu=0.60), bụi hạt mềm Points mờ 1.1s, rơi tự do ma ní LP1..4 xuống sàn & lộ máy bơm công nghiệp PBR (SafeLift3D v7.3B)
import * as THREE from 'three';
import { playPhysicsImpactSound } from '../../sim/PhysicsImpactAudio.js';
import { createSoftDustTexture, createJaggedPlankGeo, buildInternalPumpMotorSkid } from './CrateShatterGeometryHelper.js';

const MIN_SHATTER_IMPACT_MPS = 2.0, MIN_SHATTER_DROP_M = 1.2, GRAVITY = -9.81, WOOD_RESTITUTION = 0.22, WOOD_FRICTION = 0.60;
const _wPos = new THREE.Vector3(), _wQuat = new THREE.Quaternion();

function seededRand(seed) {
  let s = (seed | 0) || 1337;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

function disposeTree(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    o.geometry?.dispose?.();
    if (Array.isArray(o.material)) o.material.forEach((m) => { m?.map?.dispose?.(); m?.dispose?.(); });
    else { o.material?.map?.dispose?.(); o.material?.dispose?.(); }
  });
}

function isWoodenCrateCargo(state = {}) {
  const ct = String(state?.cargoType || '').toLowerCase();
  if (ct === 'crate' || ct.includes('crate') || ct.includes('wood')) return true;
  return (ct === 'flatrack' || ct === 'opentop') && state?.oogHasCargo !== false;
}

export function createWoodenCrateShatterController({ scene } = {}) {
  const root = new THREE.Group(); root.name = 'SafeLiftWoodenCrateShatterGroup';
  if (scene) scene.add(root);
  const planks = [], droppedShackles = [], hiddenMeshes = [];
  let dustSys = null, internalBody = null, shattered = false;

  const hideIntactCrateAndReleaseShackles = (cargoRootGroup, activeCargoVisual, state, blastScale) => {
    const target = activeCargoVisual || cargoRootGroup;
    if (!target) return;
    const isOog = (state?.cargoType === 'flatrack' || state?.cargoType === 'opentop');
    target.updateMatrixWorld(true);
    target.traverse((o) => {
      const nm = String(o.name || '');
      if (!isOog && /^Pad_Eye_Lug_Plate_LP\d+/i.test(nm)) {
        hiddenMeshes.push({ mesh: o, prevVisible: o.visible }); o.visible = false; return;
      }
      if (!isOog && /^Shackle_Hardware_LP\d+/i.test(nm) && o.visible) {
        o.getWorldPosition(_wPos); o.getWorldQuaternion(_wQuat);
        droppedShackles.push({
          node: o, parent: o.parent, origPos: o.position.clone(), origQuat: o.quaternion.clone(),
          worldPos: _wPos.clone(), halfY: 0.065, resting: false,
          vel: new THREE.Vector3((_wPos.x >= 0 ? 1 : -1) * 1.15 * blastScale, 0.35, (_wPos.z >= 0 ? 1 : -1) * 1.15 * blastScale),
          omega: new THREE.Vector3(6.5, 4.2, -5.8)
        });
        return;
      }
      if (!o.isMesh || !o.visible || /cog|force_vector|decal|twistlock/i.test(nm)) return;
      if (o.parent && /^Shackle_Hardware_LP\d+|^Pad_Eye_Lug_Plate_LP\d+/i.test(String(o.parent.name || ''))) return;
      if (isOog && !/oog|crate|wood|cargo_box|skid/i.test(nm)) return;
      hiddenMeshes.push({ mesh: o, prevVisible: o.visible }); o.visible = false;
    });
  };

  const spawnSoftDustParticles = (center, L, W, floorY, rand) => {
    const count = 42, positions = new Float32Array(count * 3), vels = [];
    for (let i = 0; i < count; i++) {
      const az = rand() * Math.PI * 2, rad = (0.28 + rand() * 0.42) * Math.max(L, W);
      positions[i * 3] = center.x + Math.cos(az) * rad;
      positions[i * 3 + 1] = floorY + 0.08 + rand() * 0.42;
      positions[i * 3 + 2] = center.z + Math.sin(az) * rad;
      vels.push(new THREE.Vector3(Math.cos(az) * (0.9 + rand() * 1.5), 0.25 + rand() * 0.45, Math.sin(az) * (0.9 + rand() * 1.5)));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ map: createSoftDustTexture(), color: 0xd8be94, size: 0.48, transparent: true, opacity: 0.35, depthWrite: false, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat); pts.name = 'CrateSoftWoodDust';
    root.add(pts);
    dustSys = { pts, vels, age: 0, maxLife: 1.1 };
  };

  const evaluateImpact = ({
    cargoRootGroup = null, activeCargoVisual = null, state = {}, cargoPos = { x: 0, y: 1.2, z: 0 },
    cargoQuat = null, cargoVel = null, impactSpeedMps = 0, dropHeightM = 0, floorY = 0, targetScene = null
  } = {}) => {
    if (shattered || !isWoodenCrateCargo(state)) return false;
    if (impactSpeedMps < MIN_SHATTER_IMPACT_MPS && dropHeightM < MIN_SHATTER_DROP_M) return false;
    if (!root.parent && (targetScene || scene)) (targetScene || scene).add(root);
    const L = Number(state?.L) || 4.0, W = Number(state?.W) || 2.2, H = Number(state?.H) || 2.0;
    const effSpeed = Math.max(impactSpeedMps, Math.sqrt(Math.max(0, 2 * 9.81 * dropHeightM)));
    const bScale = Math.min(2.0, Math.max(0.85, effSpeed / 3.8));
    const rand = seededRand(Math.round((L * 100 + W * 50 + (state?.weight || 4) * 17) * 13));

    hideIntactCrateAndReleaseShackles(cargoRootGroup, activeCargoVisual, state, bScale);
    const woodMats = [
      new THREE.MeshStandardMaterial({ color: 0xc99c68, roughness: 0.86, metalness: 0.03 }),
      new THREE.MeshStandardMaterial({ color: 0xa47443, roughness: 0.90, metalness: 0.04 }),
      new THREE.MeshStandardMaterial({ color: 0x7c532c, roughness: 0.92, metalness: 0.04 })
    ];

    for (let i = 0; i < 14; i++) {
      const isRail = i >= 11;
      const pL = isRail ? (0.85 + rand() * 0.75) : (0.60 + rand() * 0.95);
      const pT = isRail ? 0.085 : (0.035 + rand() * 0.025);
      const pW = isRail ? 0.105 : (0.16 + rand() * 0.20);
      const geo = createJaggedPlankGeo(pL, pT, pW, rand() * pL * 0.22, rand() * pL * 0.18);
      const mesh = new THREE.Mesh(geo, woodMats[i % woodMats.length]);
      mesh.name = isRail ? `BrokenWoodRail_${i}` : `BrokenWoodPlank_${i}`;
      mesh.castShadow = true; mesh.receiveShadow = true;
      const az = (i / 14) * Math.PI * 2 + (rand() - 0.5) * 0.42;
      const distOut = 0.52 + rand() * 0.24;
      mesh.position.set(cargoPos.x + Math.cos(az) * L * distOut, Math.max(floorY + 0.14, cargoPos.y * 0.55 + rand() * 0.45), cargoPos.z + Math.sin(az) * W * distOut);
      mesh.rotation.set((rand() - 0.5) * 0.7, rand() * Math.PI * 2, (rand() - 0.5) * 0.7);
      root.add(mesh);
      const spd = (2.1 + rand() * 2.4) * bScale;
      planks.push({
        mesh, halfY: Math.max(0.025, pT * 0.55), resting: false,
        vel: new THREE.Vector3(Math.cos(az) * spd + (cargoVel?.x || 0) * 0.3, (1.1 + rand() * 1.45) * bScale, Math.sin(az) * spd + (cargoVel?.z || 0) * 0.3),
        omega: new THREE.Vector3((rand() - 0.5) * 10, (rand() - 0.5) * 7, (rand() - 0.5) * 10)
      });
    }

    const mach = buildInternalPumpMotorSkid(L, W, H), machHalfY = mach.userData.halfY || H * 0.33;
    mach.position.set(cargoPos.x, Math.max(floorY + machHalfY, cargoPos.y - H * 0.14), cargoPos.z);
    if (cargoQuat) mach.quaternion.set(cargoQuat.x, cargoQuat.y, cargoQuat.z, cargoQuat.w);
    root.add(mach);
    internalBody = {
      mesh: mach, halfY: machHalfY, resting: false,
      vel: new THREE.Vector3((cargoVel?.x || 0) * 0.4 + 0.38 * bScale, Math.min(0.65, 0.25 * bScale), (cargoVel?.z || 0) * 0.4 + 0.18),
      omega: new THREE.Vector3(0.22, 0.12, -0.32)
    };
    spawnSoftDustParticles(cargoPos, L, W, floorY, rand);
    playPhysicsImpactSound({ materialClass: 'wood', velocityMps: effSpeed, kineticEnergyJ: Math.max(2500, 0.5 * ((state?.weight || 4) * 1000) * effSpeed * effSpeed) });
    shattered = true;
    return true;
  };

  const stepBody = (b, h, floorY, restit, fric, isWorldNode = false) => {
    if (!b || b.resting) return;
    const pos = isWorldNode ? b.worldPos : b.mesh.position;
    b.vel.y += GRAVITY * h; pos.addScaledVector(b.vel, h);
    const targetObj = isWorldNode ? b.node : b.mesh;
    targetObj.rotation.x += b.omega.x * h; targetObj.rotation.y += b.omega.y * h; targetObj.rotation.z += b.omega.z * h;
    const minY = floorY + b.halfY;
    if (pos.y <= minY) {
      pos.y = minY;
      if (b.vel.y < -0.35) { b.vel.y = -b.vel.y * restit; b.vel.x *= (1 - fric * 0.45); b.vel.z *= (1 - fric * 0.45); b.omega.multiplyScalar(0.55); }
      else {
        b.vel.y = 0; b.vel.x *= Math.max(0, 1 - fric * 5.5 * h); b.vel.z *= Math.max(0, 1 - fric * 5.5 * h); b.omega.multiplyScalar(Math.max(0, 1 - 8.0 * h));
        targetObj.rotation.x *= Math.max(0, 1 - 5.5 * h); targetObj.rotation.z *= Math.max(0, 1 - 5.5 * h);
        if (b.vel.lengthSq() < 0.002 && b.omega.lengthSq() < 0.03) b.resting = true;
      }
    }
    if (isWorldNode && b.parent) { b.parent.updateMatrixWorld(true); b.node.position.copy(b.parent.worldToLocal(pos.clone())); }
  };

  const step = (dt = 1 / 60, { floorY = 0 } = {}) => {
    const h = Math.max(0.001, Math.min(0.05, dt));
    for (let i = 0; i < planks.length; i++) stepBody(planks[i], h, floorY, WOOD_RESTITUTION, WOOD_FRICTION, false);
    for (let i = 0; i < droppedShackles.length; i++) stepBody(droppedShackles[i], h, floorY, 0.30, 0.55, true);
    if (internalBody) stepBody(internalBody, h, floorY, 0.14, 0.72, false);
    if (dustSys) {
      dustSys.age += h;
      const arr = dustSys.pts.geometry.attributes.position.array;
      for (let i = 0; i < dustSys.vels.length; i++) {
        const v = dustSys.vels[i];
        arr[i * 3] += v.x * h; arr[i * 3 + 1] = Math.max(floorY + 0.05, arr[i * 3 + 1] + v.y * h); arr[i * 3 + 2] += v.z * h;
        v.multiplyScalar(Math.max(0, 1 - 2.6 * h));
      }
      dustSys.pts.geometry.attributes.position.needsUpdate = true;
      dustSys.pts.material.opacity = Math.max(0, 0.35 * (1 - dustSys.age / dustSys.maxLife));
      if (dustSys.age >= dustSys.maxLife) { root.remove(dustSys.pts); disposeTree(dustSys.pts); dustSys = null; }
    }
  };

  const reset = () => {
    hiddenMeshes.forEach((h) => { if (h.mesh) h.mesh.visible = h.prevVisible; }); hiddenMeshes.length = 0;
    droppedShackles.forEach((ds) => { if (ds.node) { ds.node.position.copy(ds.origPos); ds.node.quaternion.copy(ds.origQuat); ds.node.visible = true; } });
    droppedShackles.length = 0;
    while (root.children.length) { const ch = root.children[root.children.length - 1]; root.remove(ch); disposeTree(ch); }
    planks.length = 0; dustSys = null; internalBody = null; shattered = false;
  };

  const getDiagnostics = () => {
    const pYs = planks.map((p) => +(p.mesh.position.y - p.halfY).toFixed(4));
    const shYs = droppedShackles.map((s) => +s.worldPos.y.toFixed(4));
    return {
      shattered, plankCount: planks.length, internalCargoRevealed: Boolean(internalBody?.mesh?.visible),
      minPlankY: pYs.length ? Math.min(...pYs) : null,
      internalMinY: internalBody ? +(internalBody.mesh.position.y - internalBody.halfY).toFixed(4) : null,
      maxDroppedShackleY: shYs.length ? Math.max(...shYs) : null
    };
  };

  return { root, evaluateImpact, step, reset, getDiagnostics };
}
