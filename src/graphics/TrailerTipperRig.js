// @purpose: Dỡ bỏ khung ben & ti ben đóng băng trên 07_container_tipper_40ft.glb, dựng Cụm Khung Ben + Ti Ben Thủy Lực 4 Đốt xoay thật 0°↔45° (0 mm xuyên container)

const TIPPER_HINGE_Z = -6.02;
const RAM_BASE_Z = 4.35;
const RAM_TOP_LOCAL_Z = 10.95; // distance from rear hinge (-6.02) to front lifting clevis (+4.93)

/** Removes or hides frozen elevated tipping frame & ram geometry above deckY + 0.05m while preserving wheels, axles & lower chassis 100%. */
export function stripFrozenTipperGeometry(THREE, trailerObj, deckY = 1.44) {
  if (!THREE || !trailerObj) return { hiddenMeshes: 0, clippedTriangles: 0 };
  trailerObj.updateMatrixWorld?.(true);
  const invRoot = new THREE.Matrix4().copy(trailerObj.matrixWorld).invert();
  const toRoot = new THREE.Matrix4(), box = new THREE.Box3();
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
  const cutoffY = deckY + 0.05;
  let hiddenMeshes = 0, clippedTriangles = 0;

  trailerObj.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.userData?.isTipperRig) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const matName = String(mat?.name || '');
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!o.geometry.boundingBox) return;
    toRoot.multiplyMatrices(invRoot, o.matrixWorld);
    box.copy(o.geometry.boundingBox).applyMatrix4(toRoot);
    if (box.max.y <= cutoffY) return;

    if (/Paint_HeavyYellow|ISO_TwistLock_Yel|PaletteMaterial00[34]/i.test(matName) && box.min.y >= 0.35) {
      o.visible = false;
      hiddenMeshes += 1;
      return;
    }

    const pos = o.geometry.attributes?.position;
    if (!pos) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const gPos = geo.attributes.position;
    const keepPos = [];
    const normAttr = geo.attributes.normal;
    const uvAttr = geo.attributes.uv;
    const keepNorm = normAttr ? [] : null;
    const keepUv = uvAttr ? [] : null;

    for (let i = 0; i < gPos.count; i += 3) {
      vA.fromBufferAttribute(gPos, i).applyMatrix4(toRoot);
      vB.fromBufferAttribute(gPos, i + 1).applyMatrix4(toRoot);
      vC.fromBufferAttribute(gPos, i + 2).applyMatrix4(toRoot);
      if (vA.y > cutoffY || vB.y > cutoffY || vC.y > cutoffY) {
        clippedTriangles += 1;
        continue;
      }
      for (let k = 0; k < 3; k++) {
        const idx = i + k;
        keepPos.push(gPos.getX(idx), gPos.getY(idx), gPos.getZ(idx));
        if (keepNorm) keepNorm.push(normAttr.getX(idx), normAttr.getY(idx), normAttr.getZ(idx));
        if (keepUv) keepUv.push(uvAttr.getX(idx), uvAttr.getY(idx));
      }
    }
    if (keepPos.length === 0) {
      o.visible = false;
      hiddenMeshes += 1;
      geo.dispose?.();
      return;
    }
    const cleanGeo = new THREE.BufferGeometry();
    cleanGeo.setAttribute('position', new THREE.Float32BufferAttribute(keepPos, 3));
    if (keepNorm) cleanGeo.setAttribute('normal', new THREE.Float32BufferAttribute(keepNorm, 3));
    if (keepUv) cleanGeo.setAttribute('uv', new THREE.Float32BufferAttribute(keepUv, 2));
    if (!keepNorm) cleanGeo.computeVertexNormals();
    cleanGeo.computeBoundingBox();
    cleanGeo.computeBoundingSphere();
    if (o.userData) o.userData.isSharedTransportCache = false;
    o.geometry = cleanGeo;
    geo.dispose?.();
  });

  return { hiddenMeshes, clippedTriangles };
}

/** Computes exact container pose and inclined deck normal when tipping subframe tilts by angleDeg (0..45°). */
export function computeTipperDeckPose(angleDeg = 0, { deckY = 1.44, cargoH = 2.591, cargoCenterLocalZ = 0, rigPos = [0, 0, 0], rigYawRad = -Math.PI * 0.5 } = {}) {
  const clamped = Math.max(0, Math.min(45, Number(angleDeg) || 0));
  const rad = (clamped * Math.PI) / 180;
  const dz = cargoCenterLocalZ - TIPPER_HINGE_Z;
  const dy = cargoH * 0.5 + 0.024;
  // Rotation around local +X by -rad lifts +Z (front of trailer) upward along +Y
  const rotZ = TIPPER_HINGE_Z + dz * Math.cos(rad) - dy * Math.sin(rad);
  const rotY = deckY + dz * Math.sin(rad) + dy * Math.cos(rad);
  const c = Math.cos(rigYawRad), s = Math.sin(rigYawRad);
  return {
    angleDeg: clamped,
    angleRad: rad,
    hingeZ: TIPPER_HINGE_Z,
    deckY,
    cargoWorldPos: {
      x: +(rigPos[0] + rotZ * s).toFixed(4),
      y: +(rigPos[1] + rotY).toFixed(4),
      z: +(rigPos[2] + rotZ * c).toFixed(4)
    },
    deckNormalWorld: {
      x: +(-Math.sin(rad) * s).toFixed(4),
      y: +(Math.cos(rad)).toFixed(4),
      z: +(-Math.sin(rad) * c).toFixed(4)
    }
  };
}

/** Builds articulated steel tipping subframe + 4-stage telescoping hydraulic cylinder mounted on CONTAINER_TIPPER_40FT. */
export function mountArticulatedTipperRig(THREE, trailerObj, { deckY = 1.44, angleDeg = 0 } = {}) {
  if (!THREE || !trailerObj) return null;
  const stale = trailerObj.getObjectByName?.('ArticulatedTipperRig');
  if (stale) trailerObj.remove(stale);

  const root = new THREE.Group();
  root.name = 'ArticulatedTipperRig';
  const matYellow = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.28, roughness: 0.42 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.36 });
  const matChrome = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, metalness: 0.92, roughness: 0.14 });

  // Rear pivot hinge assembly bolted onto chassis tail
  const hingeY = deckY - 0.055;
  const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.38, 16), matChrome);
  hingePin.rotation.z = Math.PI * 0.5;
  hingePin.position.set(0, hingeY, TIPPER_HINGE_Z);
  root.add(hingePin);

  // Tipping subframe pivoting around rear hinge (0° = 100% flat at deckY, 0mm container clip)
  const tipPivot = new THREE.Group();
  tipPivot.name = 'TipperSubframePivot';
  tipPivot.position.set(0, hingeY, TIPPER_HINGE_Z);
  root.add(tipPivot);

  const frameLen = 12.18;
  [-0.96, 0.96].forEach((bx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, frameLen), matYellow);
    rail.position.set(bx, 0.0, frameLen * 0.5);
    tipPivot.add(rail);
  });
  [0.06, 3.05, 6.02, 9.0, 12.02].forEach((bz) => {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.10, 0.22), matYellow);
    cross.position.set(0, 0.0, bz);
    tipPivot.add(cross);
  });

  // Front hydraulic lifting clevis under subframe
  const topClevis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.26), matSteel);
  topClevis.position.set(0, -0.07, RAM_TOP_LOCAL_Z);
  tipPivot.add(topClevis);

  // 4-Stage Telescoping Hydraulic Cylinder anchored at chassis front trunnion
  const ramBaseY = deckY - 0.42;
  const ramBase = new THREE.Group();
  ramBase.name = 'TipperHydraulicRam4Stage';
  ramBase.position.set(0, ramBaseY, RAM_BASE_Z);
  root.add(ramBase);

  const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 12), matSteel);
  trunnion.rotation.z = Math.PI * 0.5;
  ramBase.add(trunnion);

  const ramAxis = new THREE.Group();
  ramBase.add(ramAxis);
  const stageRadii = [0.105, 0.086, 0.070, 0.056];
  const stageMats = [matSteel, matChrome, matChrome, matChrome];
  const stages = stageRadii.map((r, idx) => {
    const geo = new THREE.CylinderGeometry(r, r, 1.0, 16);
    geo.translate(0, 0.5, 0); // grows along +Y from 0..1
    const mesh = new THREE.Mesh(geo, stageMats[idx]);
    mesh.name = `TipperRamStage_${idx + 1}`;
    ramAxis.add(mesh);
    return mesh;
  });

  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.userData.isTipperRig = true;
      o.userData.noCADEdge = true;
    }
  });
  trailerObj.add(root);

  const upVec = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();
  const stateRef = { angleDeg: 0 };

  const setAngleDeg = (deg) => {
    const clamped = Math.max(0, Math.min(45, Number(deg) || 0));
    stateRef.angleDeg = clamped;
    const rad = (clamped * Math.PI) / 180;
    tipPivot.rotation.x = -rad;

    // Exact world-in-trailer coordinates of top lifting clevis at angle rad
    const clevisZ = TIPPER_HINGE_Z + RAM_TOP_LOCAL_Z * Math.cos(rad) - (-0.07) * Math.sin(rad);
    const clevisY = hingeY + RAM_TOP_LOCAL_Z * Math.sin(rad) + (-0.07) * Math.cos(rad);
    dirVec.set(0, clevisY - ramBaseY, clevisZ - RAM_BASE_Z);
    const totalLen = Math.max(0.32, dirVec.length());
    ramAxis.quaternion.setFromUnitVectors(upVec, dirVec.clone().normalize());

    // Distribute stroke evenly across all 4 telescoping stages (retracted neatly at 0°)
    const stageLen = Math.max(0.28, Math.min(2.15, totalLen * 0.42));
    const stepStride = (totalLen - stageLen) / 3;
    stages.forEach((st, idx) => {
      st.scale.y = stageLen;
      st.position.y = Math.max(0, idx * stepStride);
    });
    return { angleDeg: clamped, ramLengthM: +totalLen.toFixed(4), stages: stages.length };
  };

  setAngleDeg(angleDeg);
  const handle = { root, tipPivot, ramBase, stages, deckY, hingeZ: TIPPER_HINGE_Z, setAngleDeg, getAngleDeg: () => stateRef.angleDeg };
  trailerObj.userData.tipperRig = handle;
  return handle;
}

/** Applies live Tipper Angle (0°–45°) synchronously to 3D subframe, 4-stage ram & locked container pose. */
export function applyTipperAngleInScene({ scene, state, phy, layout = null, angleDeg = 0, rigId = 'A' } = {}) {
  const clamped = Math.max(0, Math.min(45, Number(angleDeg) || 0));
  if (state) state.transportTipperAngleDeg = clamped;
  const root = scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
  const tipRig = root?.userData?.tipperRigs?.[rigId] || null;
  const res = tipRig?.setAngleDeg?.(clamped) || { angleDeg: clamped, ramLengthM: 0.35, stages: 4 };
  const rig = layout?.rigs?.find((r) => r.rigId === rigId);
  if (rig && phy?.cargoPos && phy?.cargoQuat && state?.poseLock !== false && (phy.groundClearance || 0) <= 0.08) {
    const pose = computeTipperDeckPose(clamped, {
      deckY: rig.transform.deckY, cargoH: Number(state.H) || 2.591,
      rigPos: rig.transform.rigPos, rigYawRad: rig.transform.rigYawRad || Math.PI * 0.5
    });
    if (state) state._tipperCargoPose = clamped > 0.1 ? { ...pose.cargoWorldPos, rad: pose.angleRad } : null;
    phy.cargoPos.set?.(pose.cargoWorldPos.x, pose.cargoWorldPos.y, pose.cargoWorldPos.z);
    const half = pose.angleRad * 0.5;
    phy.cargoQuat.set?.(0, 0, Math.sin(half), Math.cos(half));
  } else if (state && clamped <= 0.1) {
    state._tipperCargoPose = null;
  }
  return res;
}
