// @purpose: Tách sạch hình học Khung nhún (chassisSprungGroup) vs Trục bánh (wheelsAxlesGroup Y=0), dựng Bầu hơi cao su nén/phồng thực tế + Giảm chấn + Nhíp lá (SKELETON_20FT) & nhún phối hợp cầu sau Đầu kéo (-1.5..-3.0 cm)
import { detectVehicleWheelAxles, standardizeVehicleWheelsAndAxles, STANDARD_FLEET_TIRE_DIA_M } from './FleetWheelAndAxleStandardizer.js';
import { batchStaticSiblingMeshes, batchWheelAndSuspensionGroups, collectDynamicExcludeSet } from './RigidGroupStaticBatcher.js';

import { computeCoupledTractorSquatSI } from '../core/CoupledFleetSuspensionCalibrator.js';
import { conformVehicleFendersToTireEnvelope } from './TrailerFenderAndFlushBolsterAligner.js';
import { calibrateFleetFenderAndSteelMaterials } from './FleetFenderAndSteelMaterialCalibrator.js';

const EXPLICIT_WHEEL_RE = /wheel|tire|tyre|rim|hub|axle|bogie|spindle|drum_brake/i;
const CHASSIS_PRIORITY_RE = /_(?:deck|head|cab_up|fw_mid)(?:_|\b)|chassis|frame|bolster|platform|bed|floor|gooseneck|bumper|fender|mudguard|mudflap|taillight|landing/i;

let _suspPool = null;
function getSuspPool(THREE) {
  if (_suspPool) return _suspPool;
  const pts = [
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.115, 0.00), new THREE.Vector2(0.118, 0.05),
    new THREE.Vector2(0.148, 0.19), new THREE.Vector2(0.156, 0.32), new THREE.Vector2(0.122, 0.48),
    new THREE.Vector2(0.156, 0.66), new THREE.Vector2(0.148, 0.81), new THREE.Vector2(0.120, 0.94),
    new THREE.Vector2(0.124, 1.00), new THREE.Vector2(0.00, 1.00)
  ];
  const damperRodGeo = new THREE.CylinderGeometry(0.020, 0.020, 1.0, 10); damperRodGeo.translate(0, 0.5, 0);
  const damperTubeGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.0, 12); damperTubeGeo.translate(0, -0.5, 0);
  const leafPackTemplate = new THREE.Group();
  for (let l = 0; l < 5; l++) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.016, 0.92 - l * 0.13));
    plate.position.set(0, 0.075 - l * 0.017, 0); leafPackTemplate.add(plate);
  }
  _suspPool = {
    bellowsGeo: new THREE.LatheGeometry(pts, 18),
    pistonPedGeo: new THREE.CylinderGeometry(0.102, 0.112, 0.10, 14),
    trailingArmGeo: new THREE.BoxGeometry(0.068, 0.058, 0.56),
    damperRodGeo, damperTubeGeo, leafPackTemplate,
    rubberMat: new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.84, metalness: 0.05 }),
    steelMat: new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.44, metalness: 0.76 }),
    damperUpperMat: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.36, metalness: 0.52 }),
    chromeRodMat: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.18, metalness: 0.92 })
  };
  return _suspPool;
}

export function partitionVehicleWheelsAndChassis(THREE, vehicleObj, { uniformScale = 1.0, axles = null } = {}) {
  const uScale = Math.max(0.25, Number(uniformScale) || 1.0), invS = 1 / uScale;
  const detectedAxles = axles || detectVehicleWheelAxles(THREE, vehicleObj, uScale);
  vehicleObj.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(vehicleObj.matrixWorld).invert(), toRoot = new THREE.Matrix4(), box = new THREE.Box3(), sz = new THREE.Vector3();
  const rawMeshes = [];
  vehicleObj.traverse((o) => { if (o.isMesh && !o.userData?.isTipperRig && !o.userData?.isFleetWheelDetail && !o.userData?.isSuspensionDetail) rawMeshes.push(o); });

  const hasExtracted = Boolean(vehicleObj.userData?._extractedWheelAxles?.length);
  const wheelMeshes = [], chassisMeshes = [];
  for (const m of rawMeshes) {
    if (!m.geometry) continue;
    const nm = `${m.name || ''} ${(Array.isArray(m.material) ? m.material[0]?.name : m.material?.name) || ''}`
      .replace(/\d+_?axle|wheelchock|tiretorque/gi, '');
    if (m.userData?.isIntactWheelAssembly || m.parent?.userData?.isIntactWheelAssembly) {
      wheelMeshes.push(m);
      continue;
    }
    if (CHASSIS_PRIORITY_RE.test(nm)) {
      chassisMeshes.push(m);
      continue;
    }
    if (!hasExtracted && EXPLICIT_WHEEL_RE.test(nm)) {
      wheelMeshes.push(m);
      continue;
    }
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    toRoot.multiplyMatrices(invRoot, m.matrixWorld); box.copy(m.geometry.boundingBox).applyMatrix4(toRoot); box.getSize(sz);
    if (!detectedAxles.length) {
      (box.min.y <= 0.08 * invS && box.max.y <= 1.28 * invS && sz.z <= 1.38 * invS ? wheelMeshes : chassisMeshes).push(m);
      continue;
    }
    if (/rubber_weathered/i.test(nm) && box.min.y <= 0.08 * invS && box.max.y <= 1.08 * invS && !/_low_|fender|mudguard|mudflap/i.test(nm)) { wheelMeshes.push(m); continue; }
    if (hasExtracted || box.min.y > 1.06 * invS) { chassisMeshes.push(m); continue; }
    const mCy = (box.min.y + box.max.y) * 0.5, mCz = (box.min.z + box.max.z) * 0.5;
    const isAxlePart = sz.y <= 1.35 * invS && sz.z <= 1.35 * invS && detectedAxles.some((ax) => (
      Math.abs(mCy - ax.centerY) <= ax.rawRadius * 0.45
      && Math.abs(mCz - ax.centerZ) <= ax.rawRadius * 0.58
      && box.max.y <= ax.centerY + ax.rawRadius * 1.08
    ));
    (isAxlePart ? wheelMeshes : chassisMeshes).push(m);
  }
  return { axles: detectedAxles, wheelMeshes, chassisMeshes };
}

export function mountVisibleSuspensionHardware(THREE, {
  wheelsAxlesGroup, chassisSprungGroup, axles = [], trailerId = '', deckY = 1.45, uniformScale = 1.0, kind = 'trailer'
} = {}) {
  if (!THREE || !wheelsAxlesGroup || !chassisSprungGroup || !axles.length) return null;
  const pool = getSuspPool(THREE), uScale = Math.max(0.25, Number(uniformScale) || 1.0), invS = 1 / uScale;
  const isLeaf = String(trailerId || '').toUpperCase() === 'SKELETON_20FT_2AXLE';
  const activeAxles = kind === 'tractor' ? axles.slice(0, Math.max(1, axles.length - 1)) : axles;
  const unsprungNode = new THREE.Group(); unsprungNode.name = `SuspensionUnsprung_${kind}`;
  const sprungNode = new THREE.Group(); sprungNode.name = `SuspensionSprung_${kind}`;
  const deformItems = [], railX = 0.54 * invS;

  for (const ax of activeAxles) {
    const tireR = (ax.worldDiameterM || STANDARD_FLEET_TIRE_DIA_M) * 0.5 * invS;
    const yBase = Math.max(0.32 * invS, tireR + 0.02 * invS);
    const maxTop = kind === 'trailer' ? Math.max(yBase + 0.16 * invS, (deckY - 0.16) * invS) : (yBase + 0.25 * invS);
    const restH = Math.max(0.15 * invS, Math.min(0.28 * invS, maxTop - yBase)), yTop = yBase + restH;

    for (const signX of [-1, 1]) {
      const xPos = signX * railX;
      if (isLeaf) {
        const pack = new THREE.Group();
        pool.leafPackTemplate.children.forEach((pl) => { const c = new THREE.Mesh(pl.geometry, pool.steelMat); c.position.copy(pl.position); pack.add(c); });
        pack.scale.set(invS, restH / 0.14, invS); pack.position.set(xPos, yBase, ax.centerZ); unsprungNode.add(pack);
        deformItems.push({ type: 'leaf', node: pack, restH, baseScaleY: restH / 0.14, baseScaleR: invS, zLocal: ax.centerZ, xLocal: xPos });
      } else {
        const ped = new THREE.Mesh(pool.pistonPedGeo, pool.steelMat); ped.scale.setScalar(invS); ped.position.set(xPos, yBase + 0.04 * invS, ax.centerZ);
        const bag = new THREE.Mesh(pool.bellowsGeo, pool.rubberMat), bagRestH = Math.max(0.11 * invS, restH - 0.06 * invS);
        bag.scale.set(invS, bagRestH, invS); bag.position.set(xPos, yBase + 0.06 * invS, ax.centerZ);
        const arm = new THREE.Mesh(pool.trailingArmGeo, pool.steelMat); arm.scale.setScalar(invS); arm.position.set(xPos, yBase + 0.02 * invS, ax.centerZ + 0.24 * invS);
        unsprungNode.add(ped, bag, arm);
        deformItems.push({ type: 'air_bellows', node: bag, restH: bagRestH, baseScaleY: bagRestH, baseScaleR: invS, zLocal: ax.centerZ, xLocal: xPos });
      }
      const rod = new THREE.Mesh(pool.damperRodGeo, pool.chromeRodMat); rod.scale.set(invS, restH * 0.72, invS); rod.position.set(xPos * 0.86, yBase, ax.centerZ - 0.16 * invS);
      const tube = new THREE.Mesh(pool.damperTubeGeo, pool.damperUpperMat); tube.scale.set(invS, restH * 0.68, invS); tube.position.set(xPos * 0.86, yTop, ax.centerZ - 0.16 * invS);
      unsprungNode.add(rod); sprungNode.add(tube);
    }
  }
  [unsprungNode, sprungNode].forEach((g) => g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.userData = { noCADEdge: true, isSuspensionDetail: true, isSharedTransportCache: true }; } }));
  wheelsAxlesGroup.add(unsprungNode); chassisSprungGroup.add(sprungNode);

  const updateDeformation = (squatDeltaWorldM = 0, pitchRad = 0, rollRad = 0) => {
    const dyLocal = squatDeltaWorldM * invS;
    for (const it of deformItems) {
      const ratio = Math.max(0.56, Math.min(1.22, (it.restH + dyLocal - it.zLocal * Math.sin(pitchRad) + it.xLocal * Math.sin(rollRad)) / it.restH));
      const bulge = it.type === 'air_bellows' ? (1 / Math.sqrt(ratio)) : 1;
      it.node.scale.set(it.baseScaleR * bulge, it.baseScaleY * ratio, it.baseScaleR * bulge);
    }
  };
  return { isLeafSpring: isLeaf, unitCount: deformItems.length, items: deformItems, updateDeformation };
}

export function buildCoupledTractorSuspensionRig(THREE, tractorObj, { tractorSpec = null, uniformScale = 1.0, rearMaxWorldDiaCapM = Infinity } = {}) {
  if (!THREE || !tractorObj) return null;
  const uScale = Math.max(0.25, Number(uniformScale) || 1.0);
  const { axles, wheelMeshes, chassisMeshes } = partitionVehicleWheelsAndChassis(THREE, tractorObj, { uniformScale: uScale });
  const wheelsGroup = new THREE.Group(); wheelsGroup.name = 'Tractor_WheelsAxles_Unsprung';
  const sprungGroup = new THREE.Group(); sprungGroup.name = 'Tractor_Chassis_Sprung';
  tractorObj.add(wheelsGroup, sprungGroup); tractorObj.updateMatrixWorld(true);
  wheelMeshes.forEach((m) => (wheelsGroup.attach ? wheelsGroup.attach(m) : wheelsGroup.add(m)));
  chassisMeshes.forEach((m) => (sprungGroup.attach ? sprungGroup.attach(m) : sprungGroup.add(m)));

  const wheelMeta = standardizeVehicleWheelsAndAxles(THREE, tractorObj, { kind: 'tractor', spec: tractorSpec, uniformScale: uScale, rearMaxWorldDiaCapM, wheelsHostGroup: wheelsGroup });
  const enrichedAxles = axles.map((a, i) => ({ ...a, worldDiameterM: wheelMeta.axles?.[i]?.worldDiameterM || STANDARD_FLEET_TIRE_DIA_M }));
  conformVehicleFendersToTireEnvelope(THREE, { vehicleRoot: tractorObj, chassisSprungGroup: sprungGroup, axles: enrichedAxles, uniformScale: uScale, kind: 'tractor' });
  calibrateFleetFenderAndSteelMaterials(THREE, { vehicleRoot: tractorObj, chassisSprungGroup: sprungGroup, wheelsGroup, axles: enrichedAxles, uniformScale: uScale, kind: 'tractor' });
  const hw = mountVisibleSuspensionHardware(THREE, { wheelsAxlesGroup: wheelsGroup, chassisSprungGroup: sprungGroup, axles: enrichedAxles, uniformScale: uScale, kind: 'tractor' });
  const dynExclude = collectDynamicExcludeSet(hw?.items?.map((x) => x.node));
  const cacheScope = tractorSpec?.id || '';
  batchStaticSiblingMeshes(sprungGroup, { THREE, excludeSet: dynExclude, maxVolumeRatio: 1.24, additiveSlack: 0.012, allowStaticVehicleParts: true, preserveSubMeshBoxes: true, cacheScope });
  batchWheelAndSuspensionGroups(THREE, { wheelsGroup, chassisSprungGroup: sprungGroup, excludeSet: dynExclude, cacheScope });
  const tcWheelDet = wheelsGroup.getObjectByName?.('FleetWheelHardware_tractor');
  if (tcWheelDet) batchStaticSiblingMeshes(tcWheelDet, { THREE, allowWheelTrim: true, maxVolumeRatio: 4.5, additiveSlack: 0.25 });
  wheelsGroup.traverse((o) => { if (o.isMesh && !o.userData?.isSuspensionDetail) { o.updateMatrix(); o.matrixAutoUpdate = false; } });

  const frontZ = axles.length >= 2 ? axles[axles.length - 1].centerZ : (1.8 / uScale);
  const rearZ = axles.length >= 1 ? axles[0].centerZ : (-1.6 / uScale);
  const wheelbaseWorldM = Math.max(2.2, (frontZ - rearZ) * uScale);
  let rearSquatWorldM = 0, fifthWheelReactionT = 0;

  const syncFromTrailerState = (trState) => {
    const res = computeCoupledTractorSquatSI(trState, { wheelbaseWorldM });
    fifthWheelReactionT = res.fifthWheelReactionT;
    rearSquatWorldM = res.rearSquatWorldM;
    const pitchRad = res.pitchRad;
    const invScale = 1 / uScale;
    wheelsGroup.position.set(0, 0, 0); sprungGroup.rotation.x = pitchRad;
    sprungGroup.position.y = res.frontSquatWorldM * invScale + frontZ * Math.sin(pitchRad);
    sprungGroup.position.z = frontZ * (1 - Math.cos(pitchRad));
    hw?.updateDeformation?.(rearSquatWorldM, pitchRad, 0);
    return { rearSquatWorldM, frontSquatWorldM: res.frontSquatWorldM, fifthWheelReactionT, pitchRad };
  };
  const rig = { wheelsGroup, sprungGroup, wheelMeta, hardware: hw, syncFromTrailerState, getRearSquatWorldM: () => rearSquatWorldM, getFifthWheelReactionT: () => fifthWheelReactionT };
  tractorObj.userData.tractorSuspensionRig = rig;
  return rig;
}
