// @purpose: Dựng hoạt cảnh công trường cảng siêu nhẹ (<= 4 InstancedMesh draw calls) tại vành đai an toàn R = 26..58 m, tự ẩn ở Dark Studio / 2D CAD

function buildColoredMergedGeometry(THREE, parts) {
  let totalVerts = 0;
  let totalIndices = 0;
  const prepared = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    if (p.tx || p.ty || p.tz) g.translate(p.tx || 0, p.ty || 0, p.tz || 0);
    if (p.ry) g.rotateY(p.ry);
    const pos = g.attributes.position;
    totalVerts += pos.count;
    totalIndices += pos.count;
    return { g, color: new THREE.Color(p.color) };
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (const { g, color } of prepared) {
    g.computeVertexNormals();
    const pos = g.attributes.position;
    const nrm = g.attributes.normal;
    positions.set(pos.array, offset * 3);
    normals.set(nrm.array, offset * 3);
    for (let i = 0; i < pos.count; i++) {
      const ci = (offset + i) * 3;
      colors[ci] = color.r; colors[ci + 1] = color.g; colors[ci + 2] = color.b;
    }
    offset += pos.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return merged;
}

function makeBarrierGeo(THREE) {
  return buildColoredMergedGeometry(THREE, [
    { geo: new THREE.BoxGeometry(2.6, 0.28, 0.62), ty: 0.14, color: 0x6b7280 },
    { geo: new THREE.BoxGeometry(2.56, 0.56, 0.34), ty: 0.56, color: 0x7c8490 },
    { geo: new THREE.BoxGeometry(0.65, 0.10, 0.36), tx: -0.75, ty: 0.72, color: 0xd97706 },
    { geo: new THREE.BoxGeometry(0.45, 0.10, 0.36), tx: 0.0, ty: 0.72, color: 0x1f2937 },
    { geo: new THREE.BoxGeometry(0.65, 0.10, 0.36), tx: 0.75, ty: 0.72, color: 0xd97706 },
    { geo: new THREE.DodecahedronGeometry(0.09, 0), tx: -1.1, ty: 0.04, tz: 0.38, color: 0x57534e },
    { geo: new THREE.DodecahedronGeometry(0.07, 0), tx: 0.85, ty: 0.03, tz: -0.36, color: 0x64748b },
    { geo: new THREE.DodecahedronGeometry(0.08, 0), tx: 0.25, ty: 0.04, tz: 0.39, color: 0x52525b }
  ]);
}

function makeBollardAndCopingGeo(THREE) {
  return buildColoredMergedGeometry(THREE, [
    { geo: new THREE.BoxGeometry(12.0, 0.28, 1.1), ty: 0.14, color: 0x525b66 },
    { geo: new THREE.CylinderGeometry(0.28, 0.34, 0.10, 12), ty: 0.33, color: 0x2b313a },
    { geo: new THREE.CylinderGeometry(0.16, 0.20, 0.48, 12), ty: 0.62, color: 0x333a45 },
    { geo: new THREE.CylinderGeometry(0.24, 0.20, 0.24, 12), ty: 0.92, color: 0x3b424d }
  ]);
}

function makeDunnageStackGeo(THREE) {
  return buildColoredMergedGeometry(THREE, [
    { geo: new THREE.BoxGeometry(2.4, 0.18, 0.22), ty: 0.09, tz: -0.55, color: 0x6d4524 },
    { geo: new THREE.BoxGeometry(2.4, 0.18, 0.22), ty: 0.09, tz: 0.55, color: 0x734927 },
    { geo: new THREE.BoxGeometry(0.22, 0.18, 1.8), tx: -0.75, ty: 0.27, color: 0x7c502b },
    { geo: new THREE.BoxGeometry(0.22, 0.18, 1.8), tx: 0.75, ty: 0.27, color: 0x754b28 },
    { geo: new THREE.BoxGeometry(2.4, 0.18, 0.22), ty: 0.45, tz: -0.45, color: 0x6e4726 },
    { geo: new THREE.BoxGeometry(2.4, 0.18, 0.22), ty: 0.45, tz: 0.45, color: 0x80542f }
  ]);
}

function makeSafetyConeGeo(THREE) {
  return buildColoredMergedGeometry(THREE, [
    { geo: new THREE.BoxGeometry(0.42, 0.05, 0.42), ty: 0.025, color: 0x1e293b },
    { geo: new THREE.ConeGeometry(0.16, 0.72, 10), ty: 0.41, color: 0xea580c },
    { geo: new THREE.CylinderGeometry(0.088, 0.115, 0.16, 10), ty: 0.46, color: 0xe2e8f0 }
  ]);
}

function stampInstance(THREE, inst, idx, x, y, z, yaw, tintHex) {
  const mat4 = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  mat4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
  inst.setMatrixAt(idx, mat4);
  if (tintHex != null) inst.setColorAt(idx, new THREE.Color(tintHex));
}

function configureInstancedProp(mesh, name) {
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere?.();
  mesh.userData = { noCADEdge: true, noShadow: true, isPerimeterProp: true };
}

/** Creates 4-draw-call Port Jobsite Perimeter Props strictly inside safety ring R in [26.8, 56.5] m. */
export function createPortJobsitePerimeterProps(THREE) {
  const group = new THREE.Group();
  group.name = 'PortJobsitePerimeterProps';
  group.userData = { excludeFromGtao: true, noCADEdge: true, noShadow: true };
  const matProps = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.08,
    envMapIntensity: 0.28
  });

  const barrierCoords = [];
  for (let i = 0; i < 16; i++) {
    const side = i < 8 ? 1 : -1;
    const localIdx = i % 8;
    const ang = (localIdx - 3.5) * 0.24 + (side < 0 ? Math.PI : 0);
    const rad = 29.5 + (localIdx % 3) * 3.8;
    const x = Math.sin(ang) * rad;
    const z = Math.cos(ang) * rad;
    if (Math.abs(z) >= 11.2 && Math.hypot(x, z) >= 27.5) {
      barrierCoords.push([x, z, ang + Math.PI * 0.5]);
    }
  }
  const barrierGeo = makeBarrierGeo(THREE);
  const instBarriers = new THREE.InstancedMesh(barrierGeo, matProps, Math.max(1, barrierCoords.length));
  barrierCoords.forEach(([x, z, yaw], i) => stampInstance(THREE, instBarriers, i, x, 0, z, yaw, i % 2 ? 0xf3f4f6 : 0xe5e7eb));
  configureInstancedProp(instBarriers, 'QuayJerseyBarriersAndGravel');

  const bollardGeo = makeBollardAndCopingGeo(THREE);
  const bollardSpots = [-36, -24, -12, 0, 12, 24, 36].map((x) => [x, -39.0]);
  const instBollards = new THREE.InstancedMesh(bollardGeo, matProps, bollardSpots.length);
  bollardSpots.forEach(([x, z], i) => stampInstance(THREE, instBollards, i, x, 0, z, 0, 0xf8fafc));
  configureInstancedProp(instBollards, 'QuayCopingAndMooringBollards');

  const dunnageGeo = makeDunnageStackGeo(THREE);
  const dunnageSpots = [
    [-26.5, 19.5, 0.22], [-22.0, -24.5, -0.35], [24.0, -22.5, 0.48],
    [28.5, 21.0, -0.18], [-11.5, 31.5, 0.08], [14.5, 32.0, -0.12]
  ];
  const instDunnage = new THREE.InstancedMesh(dunnageGeo, matProps, dunnageSpots.length);
  dunnageSpots.forEach(([x, z, yaw], i) => stampInstance(THREE, instDunnage, i, x, 0, z, yaw, 0xf5f5f4));
  configureInstancedProp(instDunnage, 'QuayTimberDunnageStacks');

  const coneGeo = makeSafetyConeGeo(THREE);
  const coneSpots = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.19;
    const r = 27.6 + (i % 2) * 3.5;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(z) >= 10.5) coneSpots.push([x, z, a]);
  }
  const instCones = new THREE.InstancedMesh(coneGeo, matProps, Math.max(1, coneSpots.length));
  coneSpots.forEach(([x, z, yaw], i) => stampInstance(THREE, instCones, i, x, 0, z, yaw, 0xffffff));
  configureInstancedProp(instCones, 'QuaySafetyConesAndMarkers');

  const instancedMeshes = [instBarriers, instBollards, instDunnage, instCones];
  group.add(...instancedMeshes);

  const syncVisibility = ({ presetId = 'industrial_daylight', sceneId = 'studio', is2dCad = false, groundId = 'flat' } = {}) => {
    const hide = presetId === 'dark_studio' || presetId === 'print_plan' || sceneId === 'sheet' || Boolean(is2dCad) || groundId === 'rough';
    group.visible = !hide;
    return group.visible;
  };

  return {
    group,
    instancedMeshes,
    drawCallCount: instancedMeshes.length,
    minRadiusM: 26.8,
    maxRadiusM: 56.5,
    syncVisibility,
    dispose() {
      instancedMeshes.forEach((m) => m.geometry?.dispose?.());
      matProps.dispose();
    }
  };
}
