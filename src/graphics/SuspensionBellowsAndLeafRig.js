// @purpose: Tách sạch hình học Khung nhún (chassisSprungGroup) vs Trục bánh (wheelsAxlesGroup Y=0), dựng Bầu hơi cao su nén/phồng thực tế + Giảm chấn + Nhíp lá (SKELETON_20FT) & nhún phối hợp cầu sau Đầu kéo (-1.5..-3.0 cm)
import { detectVehicleWheelAxles, standardizeVehicleWheelsAndAxles, STANDARD_FLEET_TIRE_DIA_M } from './FleetWheelAndAxleStandardizer.js';

const EXPLICIT_WHEEL_RE = /wheel|tire|tyre|rim|hub|axle|bogie|spindle|drum_brake/i;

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

function splitSingleMeshByWheelCylinders(THREE, rootObj, mesh, axles, invScale) {
  const geo = mesh?.geometry, pos = geo?.attributes?.position;
  if (!pos || !axles.length) return null;
  const idx = geo.index, triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  if (triCount < 2 || triCount > 150000) return null;

  const invRoot = new THREE.Matrix4().copy(rootObj.matrixWorld).invert();
  const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const wheelTris = [], chassisTris = [];

  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    v0.fromBufferAttribute(pos, i0).applyMatrix4(toRoot);
    v1.fromBufferAttribute(pos, i1).applyMatrix4(toRoot);
    v2.fromBufferAttribute(pos, i2).applyMatrix4(toRoot);
    const cx = (v0.x + v1.x + v2.x) / 3, cy = (v0.y + v1.y + v2.y) / 3, cz = (v0.z + v1.z + v2.z) / 3;
    let inWheel = false;
    for (let k = 0; k < axles.length; k++) {
      const ax = axles[k], rad = Math.hypot(cy - ax.rawRadius, cz - ax.centerZ);
      const outerTire = Math.abs(cx) >= 0.46 * invScale && rad <= ax.rawRadius * 1.11 && cy <= ax.rawYDia * 1.07;
      const innerAxle = Math.abs(cx) < 0.46 * invScale && rad <= ax.rawRadius * 0.44;
      if (outerTire || innerAxle) { inWheel = true; break; }
    }
    (inWheel ? wheelTris : chassisTris).push(i0, i1, i2);
  }
  if (!wheelTris.length || !chassisTris.length) return wheelTris.length ? 'all_wheel' : 'all_chassis';

  const buildSub = (tris, suffix) => {
    const subGeo = new THREE.BufferGeometry();
    for (const aName of Object.keys(geo.attributes)) {
      const src = geo.attributes[aName], isz = src.itemSize, arr = new Float32Array(tris.length * isz);
      for (let k = 0; k < tris.length; k++) {
        const vi = tris[k], b = k * isz;
        arr[b] = src.getX(vi);
        if (isz > 1) arr[b + 1] = src.getY(vi);
        if (isz > 2) arr[b + 2] = src.getZ(vi);
        if (isz > 3) arr[b + 3] = src.getW(vi);
      }
      subGeo.setAttribute(aName, new THREE.BufferAttribute(arr, isz));
    }
    subGeo.computeBoundingBox(); subGeo.computeBoundingSphere();
    const m = new THREE.Mesh(subGeo, mesh.material);
    m.name = `${mesh.name || 'part'}_${suffix}`;
    m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.scale.copy(mesh.scale);
    m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow;
    m.userData = { ...mesh.userData, isSharedTransportCache: false };
    return m;
  };
  return { wheelMesh: buildSub(wheelTris, 'wheel_cyl'), chassisMesh: buildSub(chassisTris, 'chassis_body') };
}

export function partitionVehicleWheelsAndChassis(THREE, vehicleObj, { uniformScale = 1.0, axles = null } = {}) {
  const uScale = Math.max(0.25, Number(uniformScale) || 1.0), invS = 1 / uScale;
  const detectedAxles = axles || detectVehicleWheelAxles(THREE, vehicleObj, uScale);
  vehicleObj.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(vehicleObj.matrixWorld).invert(), toRoot = new THREE.Matrix4(), box = new THREE.Box3(), sz = new THREE.Vector3();
  const rawMeshes = [];
  vehicleObj.traverse((o) => { if (o.isMesh && !o.userData?.isTipperRig && !o.userData?.isFleetWheelDetail && !o.userData?.isSuspensionDetail) rawMeshes.push(o); });

  const wheelMeshes = [], chassisMeshes = [];
  for (const m of rawMeshes) {
    if (!m.geometry) continue;
    const nm = `${m.name || ''} ${(Array.isArray(m.material) ? m.material[0]?.name : m.material?.name) || ''}`;
    if (EXPLICIT_WHEEL_RE.test(nm)) { wheelMeshes.push(m); continue; }
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    toRoot.multiplyMatrices(invRoot, m.matrixWorld); box.copy(m.geometry.boundingBox).applyMatrix4(toRoot); box.getSize(sz);
    if (!detectedAxles.length) {
      (box.min.y <= 0.08 * invS && box.max.y <= 1.28 * invS && sz.z <= 1.38 * invS ? wheelMeshes : chassisMeshes).push(m);
      continue;
    }
    if (box.min.y > 1.12 * invS) { chassisMeshes.push(m); continue; }
    const split = splitSingleMeshByWheelCylinders(THREE, vehicleObj, m, detectedAxles, invS);
    if (split === 'all_wheel') wheelMeshes.push(m);
    else if (!split || split === 'all_chassis') chassisMeshes.push(m);
    else {
      (m.parent || vehicleObj).add(split.wheelMesh, split.chassisMesh); (m.parent || vehicleObj).remove(m);
      if (!m.userData?.isSharedTransportCache) m.geometry?.dispose?.();
      wheelMeshes.push(split.wheelMesh); chassisMeshes.push(split.chassisMesh);
    }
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
  const hw = mountVisibleSuspensionHardware(THREE, { wheelsAxlesGroup: wheelsGroup, chassisSprungGroup: sprungGroup, axles: enrichedAxles, uniformScale: uScale, kind: 'tractor' });

  const frontZ = axles.length >= 2 ? axles[axles.length - 1].centerZ : (1.8 / uScale);
  const rearZ = axles.length >= 1 ? axles[0].centerZ : (-1.6 / uScale);
  const wheelbaseWorldM = Math.max(2.2, (frontZ - rearZ) * uScale);
  let rearSquatWorldM = 0, fifthWheelReactionT = 0;

  const syncFromTrailerState = (trState) => {
    const mmPerT = Math.max(1.0, Number(trState?.mmPerTonne) || 1.88), liveHeaveM = Number(trState?.heaveY);
    const loadT = Number.isFinite(liveHeaveM) ? Math.max(0, (-liveHeaveM * 1000) / mmPerT)
      : (Math.max(0, Number(trState?.targetLoadT) || 0) + Math.max(0, (Number(trState?.spreaderSeatedMassKg) || 0) / 1000) * 0.6);
    const cogShift = Math.max(-0.25, Math.min(0.25, (Number(trState?.cogOffsetXM) || 0) / Math.max(6.0, Number(trState?.trailerLengthM) || 12.2)));
    fifthWheelReactionT = loadT * (0.42 + cogShift * 0.35);
    rearSquatWorldM = loadT <= 0.1 ? 0 : -Math.min(0.030, Math.max(0.004, fifthWheelReactionT * 0.00175));
    const pitchRad = Math.asin(Math.max(-0.04, Math.min(0.01, rearSquatWorldM / wheelbaseWorldM)));
    wheelsGroup.position.set(0, 0, 0); sprungGroup.rotation.x = pitchRad;
    sprungGroup.position.y = frontZ * Math.sin(pitchRad); sprungGroup.position.z = frontZ * (1 - Math.cos(pitchRad));
    hw?.updateDeformation?.(rearSquatWorldM, pitchRad, 0);
    return { rearSquatWorldM, fifthWheelReactionT, pitchRad };
  };
  const rig = { wheelsGroup, sprungGroup, wheelMeta, hardware: hw, syncFromTrailerState, getRearSquatWorldM: () => rearSquatWorldM, getFifthWheelReactionT: () => fifthWheelReactionT };
  tractorObj.userData.tractorSuspensionRig = rig;
  return rig;
}
