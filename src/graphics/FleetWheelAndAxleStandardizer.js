// @purpose: Chuẩn hóa bánh xe công nghiệp 22.5" (~1.050m) & sàn thấp (0.76-0.85m) cho đủ 18 Đầu kéo + 32 Rơ-moóc (giữ nguyên cụm vành-lốp, bù uniformScale, không lồng vành giả)
import { dequantizeGeometryToFloat32 } from './WheelAssemblyIslandExtractor.js';

export const STANDARD_FLEET_TIRE_DIA_M = 1.050;
export const SPECIALIZED_TRAILER_TIRE_DIA_M = Object.freeze({
  PORT_ROLL_TRAILER_RORO: 0.760, SPMT_6AXLE_PPU: 0.780, LOWBED_5AXLE_RAMPS: 0.820,
  RGN_LOWBOY_4AXLE: 0.820, AUTO_TRANSPORTER_OPEN: 0.820, STEP_DECK_53FT: 0.900, ISO_TANK_20FT_DROPFRAME: 0.960
});
const WHEELLESS_TRACTOR_IDS = new Set(['17_RORO_GOOSENECK_40T', '18_SPMT_DETACHABLE_PPU_360KW']);

let _wheelPool = null;
function getWheelPool(THREE) {
  if (_wheelPool) return _wheelPool;
  const rotZ = (g) => { g.rotateZ(Math.PI * 0.5); return g; };
  const rotY = (g) => { g.rotateY(Math.PI * 0.5); return g; };
  const rotX = (g) => { g.rotateX(Math.PI * 0.5); return g; };
  _wheelPool = {
    tireGapGeo: rotZ(new THREE.CylinderGeometry(0.495, 0.495, 0.036, 24, 1, true)),
    deepRimGeo: rotZ(new THREE.CylinderGeometry(0.285, 0.245, 0.22, 20, 1, true)),
    steerDishGeo: rotZ(new THREE.CylinderGeometry(0.255, 0.285, 0.14, 20)),
    hubCapGeo: rotZ(new THREE.CylinderGeometry(0.115, 0.125, 0.16, 16)),
    lugRingGeo: rotY(new THREE.TorusGeometry(0.175, 0.014, 8, 16)),
    brakeCanGeo: rotX(new THREE.CylinderGeometry(0.088, 0.088, 0.17, 14)),
    axleTubeGeo: rotZ(new THREE.CylinderGeometry(0.064, 0.064, 1.0, 12)),
    gapMat: new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.94, metalness: 0.04, side: THREE.DoubleSide }),
    rimMat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.78, side: THREE.DoubleSide }),
    hubMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.84 }),
    lugMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.88 }),
    brakeMat: new THREE.MeshStandardMaterial({ color: 0x182232, roughness: 0.52, metalness: 0.62 })
  };
  return _wheelPool;
}

export function resolveTargetFleetTireDiameterM(kind = 'trailer', spec = null) {
  const id = String(spec?.id || '').toUpperCase();
  if (kind === 'tractor') {
    if (WHEELLESS_TRACTOR_IDS.has(id) || spec?.vehicleRole === 'adapter' || spec?.vehicleRole === 'ppu_module') return 0;
    return id === '02_EU_CABOVER_4X2_LOWDECK_MEGA' ? 0.950 : STANDARD_FLEET_TIRE_DIA_M;
  }
  return Object.prototype.hasOwnProperty.call(SPECIALIZED_TRAILER_TIRE_DIA_M, id)
    ? SPECIALIZED_TRAILER_TIRE_DIA_M[id] : STANDARD_FLEET_TIRE_DIA_M;
}

export function detectVehicleWheelAxles(THREE, vehicleRoot, uniformScale = 1.0) {
  if (!THREE || !vehicleRoot) return [];
  if (Array.isArray(vehicleRoot.userData?._extractedWheelAxles) && vehicleRoot.userData._extractedWheelAxles.length > 0) {
    return vehicleRoot.userData._extractedWheelAxles.map((a, idx) => ({
      axleIndex: a.axleIndex ?? idx,
      centerZ: a.centerZ,
      centerY: Number.isFinite(a.centerY) ? a.centerY : (a.minY + a.rawYDia * 0.5),
      minY: a.minY,
      maxY: a.maxY ?? (a.minY + a.rawYDia),
      rawZDia: a.rawZDia,
      rawYDia: a.rawYDia,
      rawRadius: a.rawRadius,
      outerAbsX: a.maxAbsX ?? a.outerAbsX ?? 1.15,
      innerAbsX: a.minAbsX ?? a.innerAbsX ?? 0.65,
      hasAuthoredRimHub: Boolean(a.hasAuthoredRimHub)
    }));
  }
  vehicleRoot.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(vehicleRoot.matrixWorld).invert(), toRoot = new THREE.Matrix4(), v = new THREE.Vector3();
  const invS = 1 / Math.max(0.25, Number(uniformScale) || 1.0), lowBandMaxY = 0.46 * invS, minLatX = 0.56 * invS;
  const lowPts = [], meshes = [];

  vehicleRoot.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position || o.userData?.isFleetWheelDetail || o.userData?.isSuspensionDetail) return;
    meshes.push(o);
    toRoot.multiplyMatrices(invRoot, o.matrixWorld);
    const pos = o.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 2200));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
      if (v.y >= -0.025 * invS && v.y <= lowBandMaxY && Math.abs(v.x) >= minLatX) lowPts.push([v.y, v.z, Math.abs(v.x)]);
    }
  });
  if (lowPts.length < 10) return [];
  lowPts.sort((a, b) => a[1] - b[1]);

  const gapLim = 0.20 * invS, clusters = [];
  let cur = null;
  for (const [y, z, ax] of lowPts) {
    if (!cur || z - cur.maxZ > gapLim) {
      if (cur) clusters.push(cur);
      cur = { minZ: z, maxZ: z, minY: y, maxX: ax, minX: ax, count: 1 };
    } else {
      if (z > cur.maxZ) cur.maxZ = z; if (y < cur.minY) cur.minY = y;
      if (ax > cur.maxX) cur.maxX = ax; if (ax < cur.minX) cur.minX = ax;
      cur.count++;
    }
  }
  if (cur) clusters.push(cur);

  const axles = [];
  for (const c of clusters) {
    if (c.count < 4 || c.minY > 0.08 * invS) continue;
    const centerZ = (c.minZ + c.maxZ) * 0.5;
    let eqMinZ = c.minZ, eqMaxZ = c.maxZ;
    for (const m of meshes) {
      toRoot.multiplyMatrices(invRoot, m.matrixWorld);
      const pos = m.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 1800));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
        if (Math.abs(v.x) >= minLatX && Math.abs(v.z - centerZ) <= 0.68 * invS && v.y >= 0 && v.y <= 0.64 * invS) {
          if (v.z < eqMinZ) eqMinZ = v.z; if (v.z > eqMaxZ) eqMaxZ = v.z;
        }
      }
    }
    const rawZDia = eqMaxZ - eqMinZ, worldZDia = rawZDia * uniformScale;
    if (worldZDia < 0.44 || worldZDia > 1.38) continue;
    let foundTop = rawZDia;
    for (const m of meshes) {
      toRoot.multiplyMatrices(invRoot, m.matrixWorld);
      const pos = m.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 1500));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
        if (Math.abs(v.x) >= minLatX && Math.abs(v.z - centerZ) <= rawZDia * 0.34 && v.y <= rawZDia * 1.10 && v.y > foundTop) foundTop = v.y;
      }
    }
    const rawYDia = Math.max(0.42 * invS, foundTop - Math.max(0, c.minY));
    const minY = Math.max(0, c.minY);
    axles.push({
      axleIndex: axles.length, centerZ, minY, maxY: minY + rawYDia, centerY: minY + rawYDia * 0.5,
      rawZDia, rawYDia, rawRadius: 0.25 * (rawZDia + rawYDia),
      outerAbsX: Math.max(0.85 * invS, Math.min(1.32 * invS, c.maxX)),
      innerAbsX: Math.max(0.54 * invS, Math.min(0.84 * invS, c.minX)),
      hasAuthoredRimHub: false
    });
  }
  axles.sort((a, b) => a.centerZ - b.centerZ);
  return axles;
}

function buildAxleWheelDetailNode(THREE, { axles, baseTargetWorldDia, rearMaxWorldDiaCapM = Infinity, kind = 'trailer', uniformScale = 1.0 }) {
  const pool = getWheelPool(THREE), grp = new THREE.Group();
  grp.name = `FleetWheelHardware_${kind}`; grp.userData = { noCADEdge: true, isFleetWheelDetail: true };
  const uScale = Math.max(0.25, uniformScale), invS = 1 / uScale;
  const mk = (geo, mat, sx, sy, sz, px, py, pz, batchZone = 'wheel_trim') => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(px, py, pz); m.userData = { batchZone }; return m; };

  axles.forEach((ax, idx) => {
    if (ax.hasAuthoredRimHub) return;
    const isFrontSteer = kind === 'tractor' && idx === axles.length - 1 && axles.length >= 2;
    const effWorldDia = (!isFrontSteer && Number.isFinite(rearMaxWorldDiaCapM)) ? Math.min(baseTargetWorldDia, rearMaxWorldDiaCapM) : baseTargetWorldDia;
    const targetLocalDia = effWorldDia / uScale, radius = targetLocalDia * 0.5, rScale = targetLocalDia / STANDARD_FLEET_TIRE_DIA_M;
    const outerX = ax.outerAbsX, midTrackX = isFrontSteer ? (outerX - 0.08 * invS) : (outerX - 0.27 * invS);
    grp.add(mk(pool.axleTubeGeo, pool.brakeMat, Math.max(0.8, midTrackX * 1.85), rScale, rScale, 0, radius, ax.centerZ, 'axle_tube'));
    for (const signX of [-1, 1]) {
      const bz = signX < 0 ? 'wheel_trim_L' : 'wheel_trim_R';
      if (isFrontSteer) {
        grp.add(
          mk(pool.steerDishGeo, pool.rimMat, invS, rScale, rScale, signX * (outerX - 0.055 * invS), radius, ax.centerZ, bz),
          mk(pool.hubCapGeo, pool.hubMat, invS, rScale, rScale, signX * (outerX - 0.025 * invS), radius, ax.centerZ, bz),
          mk(pool.lugRingGeo, pool.lugMat, rScale, rScale, rScale, signX * (outerX + 0.004 * invS), radius, ax.centerZ, bz)
        );
      } else {
        const dualMidX = outerX - 0.165 * invS;
        grp.add(
          mk(pool.tireGapGeo, pool.gapMat, invS, rScale, rScale, signX * dualMidX, radius, ax.centerZ, bz),
          mk(pool.deepRimGeo, pool.rimMat, invS, rScale, rScale, signX * (outerX - 0.095 * invS), radius, ax.centerZ, bz),
          mk(pool.hubCapGeo, pool.hubMat, invS * 1.15, rScale * 1.08, rScale * 1.08, signX * (outerX - 0.045 * invS), radius, ax.centerZ, bz),
          mk(pool.lugRingGeo, pool.lugMat, rScale, rScale, rScale, signX * (outerX - 0.012 * invS), radius, ax.centerZ, bz),
          mk(pool.brakeCanGeo, pool.brakeMat, rScale, rScale, rScale, signX * Math.max(0.38 * invS, dualMidX - 0.28 * invS), radius + 0.08 * rScale, ax.centerZ + 0.14 * rScale, bz)
        );
      }
    }
  });
  grp.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.userData = { ...o.userData, noCADEdge: true, isFleetWheelDetail: true, isSharedTransportCache: true }; } });
  return grp;
}

export function standardizeVehicleWheelsAndAxles(THREE, vehicleObj, {
  kind = 'trailer', spec = null, uniformScale = 1.0, rearMaxWorldDiaCapM = Infinity, wheelsHostGroup = null
} = {}) {
  const baseTargetWorldDia = resolveTargetFleetTireDiameterM(kind, spec);
  if (!THREE || !vehicleObj || baseTargetWorldDia <= 0) return { standardized: false, wheelless: true, axles: [], targetWorldDiaM: 0 };
  const uScale = Math.max(0.25, Number(uniformScale) || 1.0);
  const axles = detectVehicleWheelAxles(THREE, vehicleObj, uScale);
  if (!axles.length) return { standardized: false, wheelless: true, axles: [], targetWorldDiaM: baseTargetWorldDia };

  const targetRoot = wheelsHostGroup || vehicleObj;
  vehicleObj.updateMatrixWorld(true);
  const invVeh = new THREE.Matrix4().copy(vehicleObj.matrixWorld).invert(), toVeh = new THREE.Matrix4(), invMesh = new THREE.Matrix4(), v = new THREE.Vector3(), tmpB = new THREE.Box3();
  const maxAxleTopY = axles.reduce((m, a) => Math.max(m, a.rawYDia * 1.12), 1.5);

  const hasExtracted = Boolean(vehicleObj.userData?._extractedWheelAxles?.length);
  let adjustedVerts = 0;
  targetRoot.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position || mesh.userData?.isFleetWheelDetail || mesh.userData?.isSuspensionDetail) return;
    const isIntact = Boolean(mesh.userData?.isIntactWheelAssembly && Number.isInteger(mesh.userData.axleIndex));
    if (hasExtracted && !isIntact) return;
    toVeh.multiplyMatrices(invVeh, mesh.matrixWorld);
    if (!isIntact && mesh.geometry.boundingBox && tmpB.copy(mesh.geometry.boundingBox).applyMatrix4(toVeh).min.y > maxAxleTopY) return;
    invMesh.copy(toVeh).invert();
    const fixedAxIdx = isIntact ? mesh.userData.axleIndex : -1, e = toVeh.elements;
    const isId = e[0] === 1 && e[5] === 1 && e[10] === 1 && e[12] === 0 && e[13] === 0 && e[14] === 0 && e[1] === 0 && e[2] === 0 && e[4] === 0 && e[6] === 0 && e[8] === 0 && e[9] === 0;
    let touched = false;
    const ensureEditablePos = () => {
      if (touched) return mesh.geometry.attributes.position;
      if (mesh.userData?.isSharedTransportCache) { mesh.geometry = mesh.geometry.clone(); mesh.userData.isSharedTransportCache = false; }
      dequantizeGeometryToFloat32(THREE, mesh.geometry);
      touched = true;
      return mesh.geometry.attributes.position;
    };
    const pos = mesh.geometry.attributes.position, rawF = isId && pos.array instanceof Float32Array ? pos.array : null;
    for (let i = 0; i < pos.count; i++) {
      if (rawF) v.set(rawF[i * 3], rawF[i * 3 + 1], rawF[i * 3 + 2]); else v.fromBufferAttribute(pos, i).applyMatrix4(toVeh);
      const startK = fixedAxIdx >= 0 ? fixedAxIdx : 0, endK = fixedAxIdx >= 0 ? Math.min(axles.length, fixedAxIdx + 1) : axles.length;
      for (let k = startK; k < endK; k++) {
        const ax = axles[k], isFrontSteer = kind === 'tractor' && k === axles.length - 1 && axles.length >= 2;
        const effWorldDia = (!isFrontSteer && Number.isFinite(rearMaxWorldDiaCapM)) ? Math.min(baseTargetWorldDia, rearMaxWorldDiaCapM) : baseTargetWorldDia;
        const tgtLocal = effWorldDia / uScale, cY = Number.isFinite(ax.centerY) ? ax.centerY : (ax.minY + ax.rawYDia * 0.5);
        const radDist = Math.hypot(v.y - cY, v.z - ax.centerZ);
        if (fixedAxIdx >= 0 || (radDist <= ax.rawRadius * 1.12 && v.y <= ax.rawYDia * 1.08 && Math.abs(v.x) >= 0.48 / uScale)) {
          const outPos = ensureEditablePos();
          const sY = Math.max(0.78, Math.min(1.36, tgtLocal / ax.rawYDia)), sZ = Math.max(0.78, Math.min(1.36, tgtLocal / ax.rawZDia));
          const scaledHalfY = ax.rawYDia * 0.5 * sY;
          if (isId) outPos.setXYZ(i, v.x, Math.max(0, scaledHalfY + (v.y - cY) * sY), ax.centerZ + (v.z - ax.centerZ) * sZ);
          else { v.set(v.x, Math.max(0, scaledHalfY + (v.y - cY) * sY), ax.centerZ + (v.z - ax.centerZ) * sZ).applyMatrix4(invMesh); outPos.setXYZ(i, v.x, v.y, v.z); }
          adjustedVerts++; break;
        }
      }
    }
    if (touched) {
      mesh.geometry.attributes.position.needsUpdate = true;
      mesh.geometry.computeBoundingBox(); mesh.geometry.computeBoundingSphere();
      if (mesh.userData?.wheelPartRole !== 'rim_hub') {
        (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => {
          if (m?.color && (m.color.r + m.color.g + m.color.b) < 0.45) { m.roughness = 0.82; m.metalness = 0.06; }
        });
      }
    }
  });

  const host = wheelsHostGroup || vehicleObj;
  const oldDetail = host.getObjectByName?.(`FleetWheelHardware_${kind}`);
  if (oldDetail) host.remove(oldDetail);
  const effRearWorldDia = Number.isFinite(rearMaxWorldDiaCapM) ? Math.min(baseTargetWorldDia, rearMaxWorldDiaCapM) : baseTargetWorldDia;
  const detailNode = buildAxleWheelDetailNode(THREE, { axles, baseTargetWorldDia, rearMaxWorldDiaCapM, kind, uniformScale: uScale });
  if (detailNode.children.length > 0) host.add(detailNode);

  const measuredAxles = axles.map((ax, idx) => {
    const isFrontSteer = kind === 'tractor' && idx === axles.length - 1 && axles.length >= 2;
    return { index: idx, centerZLocal: +ax.centerZ.toFixed(4), worldDiameterM: +(isFrontSteer ? baseTargetWorldDia : effRearWorldDia).toFixed(4), wheelConfiguration: isFrontSteer ? 'single_steer' : 'dual_twin', groundedMinYM: 0 };
  });
  const meta = { standardized: true, wheelless: false, kind, targetWorldDiaM: +effRearWorldDia.toFixed(4), frontSteerWorldDiaM: +baseTargetWorldDia.toFixed(4), axles: measuredAxles, adjustedVerts };
  vehicleObj.userData.standardizedWheelMeta = meta;
  return meta;
}
