// @purpose: Chuẩn hóa bánh xe công nghiệp 22.5" (~1.050m) & sàn thấp (0.76-0.85m) cho đủ 18 Đầu kéo + 32 Rơ-moóc (bù uniformScale đầu kéo, độ tròn 1.000, tiếp đất Y=0, lốp đơn cầu lái & lốp đôi khe kép + bầu phanh)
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
    axles.push({
      centerZ, minY: Math.max(0, c.minY), rawZDia, rawYDia, rawRadius: 0.25 * (rawZDia + rawYDia),
      outerAbsX: Math.max(0.85 * invS, Math.min(1.32 * invS, c.maxX)),
      innerAbsX: Math.max(0.54 * invS, Math.min(0.84 * invS, c.minX))
    });
  }
  axles.sort((a, b) => a.centerZ - b.centerZ);
  return axles;
}

function buildAxleWheelDetailNode(THREE, { axles, targetLocalDia, kind = 'trailer', uniformScale = 1.0 }) {
  const pool = getWheelPool(THREE), grp = new THREE.Group();
  grp.name = `FleetWheelHardware_${kind}`; grp.userData = { noCADEdge: true, isFleetWheelDetail: true };
  const radius = targetLocalDia * 0.5, rScale = targetLocalDia / STANDARD_FLEET_TIRE_DIA_M, invS = 1 / Math.max(0.25, uniformScale);
  const mk = (geo, mat, sx, sy, sz, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(px, py, pz); return m; };

  axles.forEach((ax, idx) => {
    const isFrontSteer = kind === 'tractor' && idx === axles.length - 1 && axles.length >= 2;
    const outerX = ax.outerAbsX, midTrackX = isFrontSteer ? (outerX - 0.08 * invS) : (outerX - 0.27 * invS);
    grp.add(mk(pool.axleTubeGeo, pool.brakeMat, Math.max(0.8, midTrackX * 1.85), rScale, rScale, 0, radius, ax.centerZ));
    for (const signX of [-1, 1]) {
      if (isFrontSteer) {
        grp.add(
          mk(pool.steerDishGeo, pool.rimMat, invS, rScale, rScale, signX * (outerX - 0.055 * invS), radius, ax.centerZ),
          mk(pool.hubCapGeo, pool.hubMat, invS, rScale, rScale, signX * (outerX - 0.025 * invS), radius, ax.centerZ),
          mk(pool.lugRingGeo, pool.lugMat, rScale, rScale, rScale, signX * (outerX + 0.004 * invS), radius, ax.centerZ)
        );
      } else {
        const dualMidX = outerX - 0.165 * invS;
        grp.add(
          mk(pool.tireGapGeo, pool.gapMat, invS, rScale, rScale, signX * dualMidX, radius, ax.centerZ),
          mk(pool.deepRimGeo, pool.rimMat, invS, rScale, rScale, signX * (outerX - 0.095 * invS), radius, ax.centerZ),
          mk(pool.hubCapGeo, pool.hubMat, invS * 1.15, rScale * 1.08, rScale * 1.08, signX * (outerX - 0.045 * invS), radius, ax.centerZ),
          mk(pool.lugRingGeo, pool.lugMat, rScale, rScale, rScale, signX * (outerX - 0.012 * invS), radius, ax.centerZ),
          mk(pool.brakeCanGeo, pool.brakeMat, rScale, rScale, rScale, signX * Math.max(0.38 * invS, dualMidX - 0.28 * invS), radius + 0.08 * rScale, ax.centerZ + 0.14 * rScale)
        );
      }
    }
  });
  grp.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.userData = { noCADEdge: true, isFleetWheelDetail: true, isSharedTransportCache: true }; } });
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
  const invVeh = new THREE.Matrix4().copy(vehicleObj.matrixWorld).invert(), toVeh = new THREE.Matrix4(), invMesh = new THREE.Matrix4(), v = new THREE.Vector3();

  let adjustedVerts = 0;
  targetRoot.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position || mesh.userData?.isFleetWheelDetail || mesh.userData?.isSuspensionDetail) return;
    toVeh.multiplyMatrices(invVeh, mesh.matrixWorld); invMesh.copy(toVeh).invert();
    const pos = mesh.geometry.attributes.position;
    let touched = false;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toVeh);
      for (let k = 0; k < axles.length; k++) {
        const ax = axles[k], isFrontSteer = kind === 'tractor' && k === axles.length - 1 && axles.length >= 2;
        const effWorldDia = (!isFrontSteer && Number.isFinite(rearMaxWorldDiaCapM)) ? Math.min(baseTargetWorldDia, rearMaxWorldDiaCapM) : baseTargetWorldDia;
        const tgtLocal = effWorldDia / uScale, radDist = Math.hypot(v.y - ax.rawRadius, v.z - ax.centerZ);
        if (radDist <= ax.rawRadius * 1.12 && v.y <= ax.rawYDia * 1.08 && Math.abs(v.x) >= 0.48 / uScale) {
          if (!touched && mesh.userData?.isSharedTransportCache) { mesh.geometry = mesh.geometry.clone(); mesh.userData.isSharedTransportCache = false; }
          const sY = Math.max(0.78, Math.min(1.36, tgtLocal / ax.rawYDia)), sZ = Math.max(0.78, Math.min(1.36, tgtLocal / ax.rawZDia));
          v.set(v.x, Math.max(0, (v.y - ax.minY) * sY), ax.centerZ + (v.z - ax.centerZ) * sZ).applyMatrix4(invMesh);
          mesh.geometry.attributes.position.setXYZ(i, v.x, v.y, v.z);
          touched = true; adjustedVerts++; break;
        }
      }
    }
    if (touched) {
      mesh.geometry.attributes.position.needsUpdate = true;
      mesh.geometry.computeBoundingBox(); mesh.geometry.computeBoundingSphere();
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => {
        if (m?.color && (m.color.r + m.color.g + m.color.b) < 0.45) { m.roughness = 0.82; m.metalness = 0.06; }
      });
    }
  });

  const host = wheelsHostGroup || vehicleObj;
  const oldDetail = host.getObjectByName?.(`FleetWheelHardware_${kind}`);
  if (oldDetail) host.remove(oldDetail);
  const effRearWorldDia = Number.isFinite(rearMaxWorldDiaCapM) ? Math.min(baseTargetWorldDia, rearMaxWorldDiaCapM) : baseTargetWorldDia;
  host.add(buildAxleWheelDetailNode(THREE, { axles, targetLocalDia: effRearWorldDia / uScale, kind, uniformScale: uScale }));

  const measuredAxles = axles.map((ax, idx) => {
    const isFrontSteer = kind === 'tractor' && idx === axles.length - 1 && axles.length >= 2;
    return { index: idx, centerZLocal: +ax.centerZ.toFixed(4), worldDiameterM: +(isFrontSteer ? baseTargetWorldDia : effRearWorldDia).toFixed(4), wheelConfiguration: isFrontSteer ? 'single_steer' : 'dual_twin', groundedMinYM: 0 };
  });
  const meta = { standardized: true, wheelless: false, kind, targetWorldDiaM: +effRearWorldDia.toFixed(4), frontSteerWorldDiaM: +baseTargetWorldDia.toFixed(4), axles: measuredAxles, adjustedVerts };
  vehicleObj.userData.standardizedWheelMeta = meta;
  return meta;
}
