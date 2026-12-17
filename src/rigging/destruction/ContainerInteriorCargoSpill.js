// @purpose: Điều phối hàng hóa ruột Container 3D v7.5.2 (Khô/Lạnh: 40% thùng carton lật nghiêng 90° tự nhiên + OBB chống lún + Hard Sleep; Reefer chừa 0.80m đầu máy lạnh; Bulk: 1 lưới hữu cơ 36×28 liền khối; OpenTop/Tank: không đổ carton giả)
import * as THREE from 'three';
import {
  createCartonBoxMaterial, createWoodCrateMaterial, isReeferContainer,
  buildInteriorCargoGroup, resolveDoorFrameWorld, disposeSpillTree
} from './ContainerInteriorSpillGeo.js';
import { createOrganicBulkFlowSystem } from './BulkOrganicFlowMesh.js';
import {
  stepRigidDebrisBody, separateDynamicPairs, pushBodyOutOfStaticBoxes,
  computeRotatedBoxExtY, measureMaxPairwiseOverlapMm
} from './RigidDebrisCollisionAndSleep.js';
import { measureDoorwayGroundClearance, crushInteriorBoxesInPlace } from './DoorClearanceAndCrushedSpillHelper.js';

const CARTON_RESTITUTION = 0.24, CARTON_FRICTION = 0.58;
const _vCenter = new THREE.Vector3(), _upVec = new THREE.Vector3();

function seededRand(seed) {
  let s = (seed | 0) || 7501;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** Resolves interior cargo spill mode strictly by ISO container family (Zero Generic Spill on OpenTop/Tank/FlatRack). */
export function resolveInteriorCargoMode(state = {}) {
  const ct = String(state?.cargoType || '').toLowerCase(), iso = String(state?.isoCode || '').toUpperCase();
  const fam = String(state?.isoFamily || state?.family || '').toLowerCase();
  if (
    fam === 'opentop' || fam === 'tank' || fam === 'flatrack' || fam === 'platform' ||
    /flatrack|platform|isotank|tank|opentop|crate|cylinder|machine|transformer|pipe|beam/.test(ct) ||
    /^(22P|42P|45P|L5P|29P|22T|42T|22U1|42U1|45U1|28U1)/.test(iso)
  ) return 'none';
  const override = String(state?.cargoInteriorMode || 'auto').toLowerCase();
  if (override === 'empty' || state?.isEmpty === true) return 'empty';
  const tareT = Number(state?.tareT) || ((Number(state?.L) || 6) > 9 ? 3.8 : 2.3);
  const weightT = Number(state?.weight);
  if (Number.isFinite(weightT) && Math.max(0, (weightT - tareT) * 1000) <= 100) return 'empty';
  if (override === 'cartons' || override === 'wood_crates' || override === 'bulk_grain') return override;
  return (/^22B0|^22V0/.test(iso) || /bulk|vent/.test(ct)) ? 'bulk_grain' : 'cartons';
}

function buildContainerStaticObstacleBox(cargoRootGroup, state) {
  if (!cargoRootGroup) return [];
  const p = new THREE.Vector3();
  cargoRootGroup.updateMatrixWorld(true); cargoRootGroup.getWorldPosition(p);
  const L = Number(state?.L) || 12.192, W = Number(state?.W) || 2.438, H = Number(state?.H) || 2.591;
  return [{ cx: p.x, cy: p.y, cz: p.z, hx: L * 0.5 - 0.04, hy: H * 0.5, hz: W * 0.5 + 0.06 }];
}

export function createContainerInteriorCargoSpillController({ scene } = {}) {
  const spillRoot = new THREE.Group(); spillRoot.name = 'SafeLiftContainerInteriorSpillGroup';
  if (scene) scene.add(spillRoot);

  let interiorGroup = null, attachedRoot = null, activeMode = 'none', spilled = false, isReeferActive = false;
  let containerStaticBoxes = [], organicBulk = null;
  const cartons = [];

  const ensureInteriorGroup = (cargoRootGroup, state) => {
    const mode = resolveInteriorCargoMode(state); activeMode = mode;
    if (mode === 'none' || mode === 'empty' || !cargoRootGroup) return null;
    const isReefer = isReeferContainer(state); isReeferActive = isReefer;
    if (interiorGroup && attachedRoot === cargoRootGroup && interiorGroup.userData.mode === mode && interiorGroup.userData.isReefer === isReefer) return interiorGroup;
    if (interiorGroup) { interiorGroup.parent?.remove(interiorGroup); disposeSpillTree(interiorGroup); interiorGroup = null; }
    const frame = resolveDoorFrameWorld(cargoRootGroup, state);
    const mat = mode === 'wood_crates' ? createWoodCrateMaterial() : createCartonBoxMaterial();
    interiorGroup = buildInteriorCargoGroup({
      mode, L: Number(state?.L) || 12.192, W: Number(state?.W) || 2.438, H: Number(state?.H) || 2.591,
      doorSignX: frame.doorSignX, isReefer, mat
    });
    interiorGroup.userData.mode = mode; interiorGroup.userData.isReefer = isReefer;
    cargoRootGroup.add(interiorGroup); attachedRoot = cargoRootGroup;
    return interiorGroup;
  };

  const triggerSpill = ({ cargoRootGroup, state = {}, impactSpeedMps = 4.0, floorY = 0, targetScene = null, energyInfo = null } = {}) => {
    if (spilled || !cargoRootGroup) return false;
    if (energyInfo && energyInfo.tier === 'light') return false;
    const mode = resolveInteriorCargoMode(state); activeMode = mode;
    if (mode === 'none' || mode === 'empty') return false;
    if (!spillRoot.parent && (targetScene || scene)) (targetScene || scene).add(spillRoot);
    const interior = ensureInteriorGroup(cargoRootGroup, state);
    if (interior) interior.visible = true;
    const frame = resolveDoorFrameWorld(cargoRootGroup, state);
    containerStaticBoxes = buildContainerStaticObstacleBox(cargoRootGroup, state);
    const rand = seededRand(Math.round(((Number(state?.L) || 12) * 100 + (Number(state?.weight) || 24) * 37)));
    const spdScale = energyInfo ? Math.max(0.45, energyInfo.speedScale) : Math.min(1.8, Math.max(0.9, impactSpeedMps / 4.2));

    // Bulk / Vent: 2-mesh 6-DOF system (interior mesh child of cargoRootGroup + world grounded mound)
    if (mode === 'bulk_grain') {
      organicBulk = createOrganicBulkFlowSystem({ cargoRootGroup, frame, state, floorY, reachScale: energyInfo?.bulkReachScale || 1.0 });
      spillRoot.add(organicBulk.group);
      spilled = true;
      return true;
    }

    // Dry / Reefer / Pallet-Wide: carton count & velocity scale strictly with kinetic energy Ek (4-10 moderate, 14-20 severe)
    const count = energyInfo?.cartonSpillCount ? Math.max(4, Math.min(20, energyInfo.cartonSpillCount)) : 20;
    const mat = mode === 'wood_crates' ? createWoodCrateMaterial() : createCartonBoxMaterial();
    for (let i = 0; i < count; i++) {
      const bw = 0.44 + rand() * 0.22, bh = 0.36 + rand() * 0.20, bd = 0.40 + rand() * 0.20;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      mesh.name = mode === 'wood_crates' ? `SpilledWoodCrate_${i}` : `SpilledCarton_${i}`;
      mesh.castShadow = i < 12; mesh.receiveShadow = true;
      const tier = Math.floor(i / 5), col = (i % 5) - 2.0;
      const spawn = frame.doorCenter.clone()
        .addScaledVector(frame.outDir, 0.36 + tier * 0.44 + rand() * 0.16)
        .addScaledVector(frame.rightAxis, col * 0.56 + (rand() - 0.5) * 0.14);
      const tumbleSide = (i % 5 === 1 || i % 5 === 3); // 8 of 20 = 40% tumbled 90-deg on side
      const targetFaceRot = tumbleSide
        ? ((i % 2 === 0) ? { rx: Math.PI * 0.5, rz: 0 } : { rx: 0, rz: (i % 4 === 1 ? Math.PI * 0.5 : -Math.PI * 0.5) })
        : { rx: 0, rz: 0 };
      mesh.rotation.set(targetFaceRot.rx + (rand() - 0.5) * 0.35, rand() * Math.PI * 2, targetFaceRot.rz + (rand() - 0.5) * 0.35);
      mesh.quaternion.setFromEuler(mesh.rotation);
      const extY = computeRotatedBoxExtY(mesh, bw * 0.5, bh * 0.5, bd * 0.5);
      spawn.y = Math.max(floorY + extY + 0.08, frame.sillY + (tier % 3) * 0.44 + extY);
      mesh.position.copy(spawn);
      spillRoot.add(mesh);
      const vel = frame.outDir.clone().multiplyScalar((1.60 + (i % 5) * 0.48 + rand() * 1.05) * spdScale)
        .addScaledVector(frame.rightAxis, (col * 0.44 + (rand() - 0.5) * 0.85) * spdScale);
      vel.y = Math.min(-0.08, -(0.12 + rand() * 0.35));
      cartons.push({
        mesh, hx: bw * 0.5, hy: bh * 0.5, hz: bd * 0.5, halfY: bh * 0.5, sleeping: false, resting: false, vel,
        targetFaceRot,
        omega: new THREE.Vector3((rand() - 0.5) * 6.0, (rand() - 0.5) * 4.0, (rand() - 0.5) * 6.0),
        doorOrigin: frame.doorCenter.clone(), outDir: frame.outDir.clone()
      });
    }
    spilled = true;
    return true;
  };

  const step = (dt = 1 / 60, { cargoRootGroup = null, cargoQuat = null, state = null, maxDoorAngleDeg = 0, latchesBreached = false, groundClearance = 0, floorY = 0, targetScene = null, energyInfo = null } = {}) => {
    const h = Math.max(0.001, Math.min(0.05, dt));
    const mode = resolveInteriorCargoMode(state || {});
    if (cargoRootGroup && mode !== 'none' && mode !== 'empty') {
      const showInterior = Boolean(latchesBreached || maxDoorAngleDeg >= 12 || state?.xrayCargo);
      const grp = showInterior ? ensureInteriorGroup(cargoRootGroup, state) : interiorGroup;
      if (grp) grp.visible = showInterior;
      if (!spilled && (latchesBreached || maxDoorAngleDeg >= 12)) {
        const frame = resolveDoorFrameWorld(cargoRootGroup, state, cargoQuat);
        const clrInfo = measureDoorwayGroundClearance({ maxDoorAngleDeg, frame, floorY });
        if (mode === 'bulk_grain') {
          if (clrInfo.canBulkTrickle && !clrInfo.upwardFacing) {
            triggerSpill({ cargoRootGroup, state, impactSpeedMps: energyInfo?.effSpeedMps || 3.8, floorY, targetScene, energyInfo });
          }
        } else if (clrInfo.canPourBoxes && (groundClearance <= 0.25 || clrInfo.downwardFacing || maxDoorAngleDeg >= 32)) {
          triggerSpill({ cargoRootGroup, state, impactSpeedMps: energyInfo?.effSpeedMps || 4.6, floorY, targetScene, energyInfo });
        } else if (latchesBreached && clrInfo.isBlockedByGround && grp) {
          // Ground blocks the door from opening -> boxes crush & crumple inside instead of ghost-spilling out!
          crushInteriorBoxesInPlace(grp, energyInfo?.speedScale || 1.0);
        }
      }
    }

    let anyAwake = false;
    for (let i = 0; i < cartons.length; i++) {
      const b = cartons[i];
      if (!b.sleeping) {
        anyAwake = true;
        stepRigidDebrisBody(b, h, { floorY, restitution: CARTON_RESTITUTION, friction: CARTON_FRICTION, snapToTargetFace: true });
        pushBodyOutOfStaticBoxes(b, containerStaticBoxes, { floorY, gapM: 0.008 });
      }
    }
    if (cartons.length > 1 && anyAwake) {
      separateDynamicPairs(cartons, { passes: 3, gapM: 0.006, floorY });
      for (let i = 0; i < cartons.length; i++) pushBodyOutOfStaticBoxes(cartons[i], containerStaticBoxes, { floorY, gapM: 0.008 });
    }
    if (organicBulk) {
      const liveFrame = cargoRootGroup ? resolveDoorFrameWorld(cargoRootGroup, state, cargoQuat) : null;
      const liveQuat = cargoQuat || cargoRootGroup?.quaternion || null;
      organicBulk.step(h, { cargoQuat: liveQuat, liveFrame });
    }
  };

  const reset = (cargoRootGroup = null) => {
    if (organicBulk) { organicBulk.cleanup?.(); organicBulk = null; }
    if (interiorGroup) { interiorGroup.parent?.remove(interiorGroup); disposeSpillTree(interiorGroup); interiorGroup = null; }
    const leftover = cargoRootGroup?.getObjectByName?.('SafeLiftContainerInteriorCargo');
    if (leftover) { cargoRootGroup.remove(leftover); disposeSpillTree(leftover); }
    const leftoverBulk = cargoRootGroup?.getObjectByName?.('InteriorBulkGrainMesh');
    if (leftoverBulk) { cargoRootGroup.remove(leftoverBulk); disposeSpillTree(leftoverBulk); }
    while (spillRoot.children.length) { const ch = spillRoot.children[spillRoot.children.length - 1]; spillRoot.remove(ch); disposeSpillTree(ch); }
    cartons.length = 0; containerStaticBoxes = [];
    attachedRoot = null; activeMode = 'none'; spilled = false; isReeferActive = false;
  };

  const getDiagnostics = () => {
    const cornerYs = cartons.map((b) => +(b.mesh.position.y - computeRotatedBoxExtY(b.mesh, b.hx, b.hy, b.hz)).toFixed(4));
    const tumbledCartonCount = cartons.filter((b) => {
      _upVec.set(0, 1, 0).applyQuaternion(b.mesh.quaternion);
      return Math.abs(_upVec.y) < 0.5; // tilted >= 60 deg (resting on side face)
    }).length;
    const bulkDiag = organicBulk ? organicBulk.getDiagnostics() : { bulkOrganicMesh: false, bulkGrainRadiusM: 0, bulkGrainCount: 0, bulkConeScale: 0, bulkFlowMinY: null, bulkConeMinY: null };
    return {
      mode: activeMode, spilled, isReefer: isReeferActive,
      interiorVisible: Boolean(interiorGroup?.visible),
      interiorCrushed: Boolean(interiorGroup?.userData?.crushedInside),
      minInteriorCartonLocalX: interiorGroup?.userData?.minInteriorCartonLocalX ?? null,
      reeferMotorLimitLocalX: interiorGroup?.userData?.cavityBounds?.minX ?? null,
      cartonCount: cartons.length,
      tumbledCartonCount,
      cartonsOutsideCount: cartons.filter((b) => _vCenter.copy(b.mesh.position).sub(b.doorOrigin).dot(b.outDir) > 0.12).length,
      minCartonY: cornerYs.length ? Math.min(...cornerYs) : null,
      minCornerY: cornerYs.length ? Math.min(...cornerYs) : null,
      maxPairOverlapMm: measureMaxPairwiseOverlapMm(cartons),
      allSleeping: cartons.length > 0 && cartons.every((b) => Boolean(b.sleeping)),
      bulkActive: Boolean(organicBulk),
      ...bulkDiag
    };
  };

  return { spillRoot, triggerSpill, step, reset, getDiagnostics };
}
