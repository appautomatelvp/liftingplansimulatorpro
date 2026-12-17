// @purpose: Tách Hierarchy 3D rơ-moóc (wheelsAxlesGroup bám cứng Y=0 vs chassisSprungGroup nhún 3-DOF), chuẩn hóa lốp đôi, bầu hơi/nhíp thật, khóa gù 0.0mm & truyền tải cầu sau đầu kéo
import {
  createTrailerSuspensionState,
  setTrailerSuspensionLoad,
  setTrailerCombinedLoad,
  stepTrailerSuspension,
  resolveCoupledSuspensionPose
} from '../core/TrailerSuspensionPhysics.js';
import { standardizeVehicleWheelsAndAxles, STANDARD_FLEET_TIRE_DIA_M } from './FleetWheelAndAxleStandardizer.js';
import { partitionVehicleWheelsAndChassis, mountVisibleSuspensionHardware } from './SuspensionBellowsAndLeafRig.js';
import { batchStaticSiblingMeshes, batchWheelAndSuspensionGroups, collectDynamicExcludeSet } from './RigidGroupStaticBatcher.js';
import { conformVehicleFendersToTireEnvelope, alignTrailerBolsterTopFlushToCargoSeat, mountFlushSteelBolsterCrossbeams } from './TrailerFenderAndFlushBolsterAligner.js';
import { calibrateFleetFenderAndSteelMaterials } from './FleetFenderAndSteelMaterialCalibrator.js';

const WHEEL_NAME_RE = /wheel|tire|tyre|rim|hub|axle|bogie|spindle|drum_brake/i;

export function isWheelOrAxleMesh(mesh, localBox, localSize) {
  const nm = String(mesh?.name || '').replace(/\d+_?axle|wheelchock|tiretorque/gi, '');
  const mat = Array.isArray(mesh?.material) ? mesh.material[0] : mesh?.material;
  const matNm = String(mat?.name || '').replace(/\d+_?axle|wheelchock|tiretorque/gi, '');
  if (WHEEL_NAME_RE.test(nm) || WHEEL_NAME_RE.test(matNm)) return true;
  if (!localBox || !localSize) return false;
  const isLowGround = localBox.min.y <= 0.18 && localBox.max.y <= 1.28 && localSize.y <= 1.24;
  const touchesRoad = localBox.min.y <= 0.08 && localBox.max.y <= 1.32;
  const isCompactAxleOrTire = localSize.z <= 1.35 || (localSize.x <= 2.65 && localSize.y <= 0.42);
  return touchesRoad || (isLowGround && isCompactAxleOrTire);
}

export function buildTrailerSuspensionVisualRig(THREE, trailerObj, opts = {}) {
  if (!THREE || !trailerObj) return null;
  trailerObj.updateMatrixWorld(true);

  const wheelsAxlesGroup = new THREE.Group();
  wheelsAxlesGroup.name = 'Trailer_WheelsAxles_Unsprung';
  const chassisSprungGroup = new THREE.Group();
  chassisSprungGroup.name = 'Trailer_Chassis_Sprung';

  const tipperRigGroup = trailerObj.getObjectByName?.('ArticulatedTipperRig') || null;
  const { axles, wheelMeshes, chassisMeshes } = partitionVehicleWheelsAndChassis(THREE, trailerObj, { uniformScale: 1.0 });

  trailerObj.add(wheelsAxlesGroup, chassisSprungGroup);
  trailerObj.updateMatrixWorld(true);

  const invRoot = new THREE.Matrix4().copy(trailerObj.matrixWorld).invert();
  const toRoot = new THREE.Matrix4(), box = new THREE.Box3();
  for (let i = 0; i < wheelMeshes.length; i++) {
    if (typeof wheelsAxlesGroup.attach === 'function') wheelsAxlesGroup.attach(wheelMeshes[i]);
    else wheelsAxlesGroup.add(wheelMeshes[i]);
  }
  let minSprungLocalY = Infinity, maxSprungExtentZ = 4.0, maxSprungExtentX = 1.25;
  for (let i = 0; i < chassisMeshes.length; i++) {
    const m = chassisMeshes[i];
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    toRoot.multiplyMatrices(invRoot, m.matrixWorld);
    box.copy(m.geometry.boundingBox).applyMatrix4(toRoot);
    const matNm = String(Array.isArray(m.material) ? m.material[0]?.name : m.material?.name || '');
    if (Number.isFinite(box.min.y) && !/decal|mudflap|chock|rubber_weathered|landing/i.test(`${m.name || ''} ${matNm}`)) minSprungLocalY = Math.min(minSprungLocalY, box.min.y);
    if (Number.isFinite(box.min.z)) maxSprungExtentZ = Math.max(maxSprungExtentZ, Math.abs(box.min.z), Math.abs(box.max.z));
    if (Number.isFinite(box.min.x)) maxSprungExtentX = Math.max(maxSprungExtentX, Math.abs(box.min.x), Math.abs(box.max.x));
    if (typeof chassisSprungGroup.attach === 'function') chassisSprungGroup.attach(m);
    else chassisSprungGroup.add(m);
  }
  if (tipperRigGroup) {
    if (typeof chassisSprungGroup.attach === 'function') chassisSprungGroup.attach(tipperRigGroup);
    else chassisSprungGroup.add(tipperRigGroup);
  }
  const safeMinSprungY = Number.isFinite(minSprungLocalY) ? minSprungLocalY : 0.35;

  const wheelMeta = standardizeVehicleWheelsAndAxles(THREE, trailerObj, {
    kind: 'trailer',
    spec: opts.trailerSpec || null,
    uniformScale: 1.0,
    wheelsHostGroup: wheelsAxlesGroup
  });
  const enrichedAxles = axles.map((a, i) => ({
    ...a,
    worldDiameterM: wheelMeta.axles?.[i]?.worldDiameterM || STANDARD_FLEET_TIRE_DIA_M
  }));
  const effDeckY = Number(opts.deckY) || Number(opts.trailerSpec?.deckY) || 1.45;
  conformVehicleFendersToTireEnvelope(THREE, {
    vehicleRoot: trailerObj, chassisSprungGroup, axles: enrichedAxles, uniformScale: 1.0, deckY: effDeckY, kind: 'trailer'
  });
  alignTrailerBolsterTopFlushToCargoSeat(THREE, {
    trailerObj, chassisSprungGroup, trailerSpec: opts.trailerSpec || null, targetSeatY: opts.baseSupportY, axles: enrichedAxles
  });
  calibrateFleetFenderAndSteelMaterials(THREE, {
    vehicleRoot: trailerObj, chassisSprungGroup, wheelsGroup: wheelsAxlesGroup, axles: enrichedAxles, uniformScale: 1.0, deckY: effDeckY, kind: 'trailer'
  });
  const suspensionHardware = mountVisibleSuspensionHardware(THREE, {
    wheelsAxlesGroup,
    chassisSprungGroup,
    axles: enrichedAxles,
    trailerId: opts.trailerSpec?.id || opts.trailerId || '',
    deckY: Number(opts.deckY) || Number(opts.trailerSpec?.deckY) || 1.45,
    uniformScale: 1.0,
    kind: 'trailer'
  });
  const dynExclude = collectDynamicExcludeSet([tipperRigGroup, suspensionHardware?.items?.map((x) => x.node)]);
  const cacheScope = opts.trailerSpec?.id || '';
  batchStaticSiblingMeshes(chassisSprungGroup, { THREE, excludeSet: dynExclude, maxVolumeRatio: 1.24, additiveSlack: 0.012, allowStaticVehicleParts: true, preserveSubMeshBoxes: true, cacheScope });
  batchWheelAndSuspensionGroups(THREE, { wheelsGroup: wheelsAxlesGroup, chassisSprungGroup, excludeSet: dynExclude, cacheScope });
  const trWheelDet = wheelsAxlesGroup.getObjectByName?.('FleetWheelHardware_trailer');
  if (trWheelDet) batchStaticSiblingMeshes(trWheelDet, { THREE, allowWheelTrim: true, maxVolumeRatio: 4.5, additiveSlack: 0.25 });
  wheelsAxlesGroup.traverse((o) => { if (o.isMesh && !o.userData?.isSuspensionDetail) { o.updateMatrix(); o.matrixAutoUpdate = false; } });

  const suspState = createTrailerSuspensionState({
    initialLoadT: Number(opts.initialLoadT) || 0,
    referenceLoadT: opts.referenceLoadT ?? null,
    naturalFreqHz: opts.naturalFreqHz,
    dampingRatio: opts.dampingRatio,
    reboundDampingRatio: opts.reboundDampingRatio,
    mmPerTonne: opts.mmPerTonne,
    trailerLengthM: Number(opts.trailerLengthM) || 12.2,
    trailerWidthM: Number(opts.trailerWidthM) || 2.438,
    datum: opts.datum || 'relative'
  });

  let coupledTractorRig = null;
  let liveClampedY = 0;
  let maxFrontDropM = Infinity;
  let frontLeverZM = Math.max(2.5, Math.min(5.6, maxSprungExtentZ * 0.78));

  const isDescendantOfSprung = (node) => {
    for (let cur = node?.parent; cur; cur = cur.parent) {
      if (cur === chassisSprungGroup) return true;
    }
    return false;
  };

  const bindTwistlockNodes = (nodes = []) => {
    const list = Array.isArray(nodes) ? nodes : [];
    for (const n of list) {
      if (!n || isDescendantOfSprung(n)) continue;
      if (typeof chassisSprungGroup.attach === 'function') chassisSprungGroup.attach(n);
      else chassisSprungGroup.add(n);
    }
    if ((Number(opts.trailerSpec?.twCount) || 0) >= 4 && opts.trailerSpec?.id !== 'CONTAINER_TIPPER_40FT') {
      mountFlushSteelBolsterCrossbeams(THREE, { chassisSprungGroup, targetSeatY: opts.baseSupportY, twistlockNodes: list });
    }
  };

  const applyPose = (offsetY = suspState.offsetY, pitchRad = suspState.pitchRad, rollRad = suspState.rollRad) => {
    coupledTractorRig?.syncFromTrailerState?.(suspState);
    const tcSquatAllowance = Math.abs(coupledTractorRig?.getRearSquatWorldM?.() || 0);
    const effFrontCap = Number.isFinite(maxFrontDropM) ? (maxFrontDropM + tcSquatAllowance) : Infinity;
    const { clampedY, effPitch, effRoll } = resolveCoupledSuspensionPose(
      { offsetY, pitchRad, rollRad },
      { maxFrontDropM: effFrontCap, frontLeverZM, safeMinSprungY, maxSprungExtentZ, maxSprungExtentX }
    );
    liveClampedY = clampedY;
    wheelsAxlesGroup.position.y = 0;
    wheelsAxlesGroup.rotation.set(0, 0, 0);
    chassisSprungGroup.position.y = clampedY;
    chassisSprungGroup.rotation.x = effPitch;
    chassisSprungGroup.rotation.z = effRoll;
    suspensionHardware?.updateDeformation?.(suspState.heaveY, effPitch, effRoll);
  };

  const bindCoupledTractorRig = (tractorRig) => {
    coupledTractorRig = tractorRig || null;
    coupledTractorRig?.syncFromTrailerState?.(suspState);
  };

  const setFrontClearanceCap = (dropLimitM = Infinity, leverZ = null) => {
    maxFrontDropM = Number.isFinite(dropLimitM) ? Math.max(0, dropLimitM) : Infinity;
    if (Number.isFinite(leverZ) && leverZ > 1.0) frontLeverZM = leverZ;
    applyPose(suspState.offsetY, suspState.pitchRad, suspState.rollRad);
  };

  const hasExplicitYaw = Number.isFinite(opts.rigYawRad);
  const sinYaw = hasExplicitYaw ? Math.sin(Number(opts.rigYawRad)) : 1;
  const cosYaw = hasExplicitYaw ? Math.cos(Number(opts.rigYawRad)) : 0;
  const toLocalLevers = (o = {}) => {
    if (!hasExplicitYaw || (o.leverX === undefined && o.cogOffsetXM === undefined)) return o;
    const wx = Number(o.leverX ?? o.cogOffsetXM) || 0;
    const wz = Number(o.leverZ ?? o.cogOffsetZM) || 0;
    return { ...o, leverX: wx * sinYaw + wz * cosYaw, leverZ: wx * cosYaw - wz * sinYaw };
  };

  const setLoadT = (loadT, loadOpts = {}) => {
    setTrailerSuspensionLoad(suspState, loadT, toLocalLevers(loadOpts));
    return suspState;
  };

  const setCombinedLoad = (combinedOpts = {}) => {
    setTrailerCombinedLoad(suspState, toLocalLevers(combinedOpts));
    return suspState;
  };

  const step = (dt = 1 / 60) => {
    const out = stepTrailerSuspension(suspState, dt);
    applyPose(out.offsetY, out.pitchRad, out.rollRad);
    return out;
  };

  const reset = (initialLoadT = suspState.referenceLoadT) => {
    const fresh = createTrailerSuspensionState({
      initialLoadT,
      referenceLoadT: opts.referenceLoadT ?? null,
      naturalFreqHz: opts.naturalFreqHz,
      dampingRatio: opts.dampingRatio,
      reboundDampingRatio: opts.reboundDampingRatio,
      mmPerTonne: opts.mmPerTonne,
      trailerLengthM: suspState.trailerLengthM,
      trailerWidthM: suspState.trailerWidthM,
      datum: suspState.datum
    });
    Object.assign(suspState, fresh);
    applyPose(suspState.offsetY, 0, 0);
  };
  applyPose(suspState.offsetY, 0, 0);

  const baseSeatY = Number(opts.baseSupportY) || 1.45;
  const rig = {
    slotId: opts.slotId || 'A',
    baseSupportY: baseSeatY,
    deckFootprintWorld: opts.deckFootprintWorld || null,
    bolsterCenterWorld: Array.isArray(opts.bolsterCenterWorld) ? opts.bolsterCenterWorld : null,
    wheelsAxlesGroup,
    chassisSprungGroup,
    wheelMeta,
    suspensionHardware,
    wheelMeshCount: wheelMeshes.length,
    chassisMeshCount: chassisMeshes.length,
    state: suspState,
    getSupportTopY: () => baseSeatY + liveClampedY,
    getLiveSeatY: (datumSeatY = baseSeatY) => datumSeatY + liveClampedY,
    getLiveSprungOffsetY: () => liveClampedY,
    getCoupledTractorRig: () => coupledTractorRig,
    bindCoupledTractorRig,
    bindTwistlockNodes,
    setFrontClearanceCap,
    setLoadT,
    setCombinedLoad,
    step,
    applyPose,
    reset
  };
  trailerObj.userData.suspensionRig = rig;
  return rig;
}
