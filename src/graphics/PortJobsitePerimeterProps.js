// @purpose: Dựng hoạt cảnh công trường cảng & vành đai côn cảnh báo an toàn ~30 m (<= 4 InstancedMesh draw calls), tự ẩn ở Dark Studio / 2D CAD
import { applyGroundHorizonFade } from './GroundHorizonFade.js';

function buildColoredMergedGeometry(THREE, parts) {
  let totalVerts = 0;
  const prepared = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    if (p.tx || p.ty || p.tz) g.translate(p.tx || 0, p.ty || 0, p.tz || 0);
    if (p.ry) g.rotateY(p.ry);
    totalVerts += g.attributes.position.count;
    return { g, color: new THREE.Color(p.color) };
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (const { g, color } of prepared) {
    g.computeVertexNormals();
    const pos = g.attributes.position, nrm = g.attributes.normal;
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
    { geo: new THREE.DodecahedronGeometry(0.07, 0), tx: 0.85, ty: 0.03, tz: -0.36, color: 0x64748b }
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
    { geo: new THREE.CylinderGeometry(0.24, 0.26, 0.055, 8), ty: 0.0275, color: 0x181b20 },
    { geo: new THREE.CylinderGeometry(0.052, 0.175, 0.785, 12), ty: 0.445, color: 0xf97316 },
    { geo: new THREE.CylinderGeometry(0.088, 0.115, 0.13, 12), ty: 0.565, color: 0xf8fafc },
    { geo: new THREE.CylinderGeometry(0.118, 0.145, 0.11, 12), ty: 0.345, color: 0xf8fafc }
  ]);
}

function makeCordonBarGeo(THREE) {
  const seg = (tx, color) => {
    const geo = new THREE.CylinderGeometry(0.024, 0.024, 0.54, 8);
    geo.rotateZ(Math.PI / 2);
    return { geo, ty: 0.72, tx, color };
  };
  return buildColoredMergedGeometry(THREE, [
    seg(-1.35, 0xef4444),
    seg(-0.81, 0xf8fafc),
    seg(-0.27, 0xef4444),
    seg(0.27, 0xf8fafc),
    seg(0.81, 0xef4444),
    seg(1.35, 0xf8fafc),
    { geo: new THREE.CylinderGeometry(0.082, 0.088, 0.048, 10), tx: -1.614, ty: 0.72, color: 0x181b20 },
    { geo: new THREE.CylinderGeometry(0.082, 0.088, 0.048, 10), tx: 1.614, ty: 0.72, color: 0x181b20 }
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
  mesh.name = name; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.matrixAutoUpdate = false; mesh.updateMatrix();
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere?.();
  mesh.userData = { noCADEdge: true, noShadow: true, isPerimeterProp: true };
}

/** Creates 4-draw-call Port Jobsite Perimeter Props with continuous ~30 m Safety Cone Cordon & truck gates. */
export function createPortJobsitePerimeterProps(THREE) {
  const group = new THREE.Group();
  group.name = 'PortJobsitePerimeterProps';
  group.userData = { excludeFromGtao: true, noCADEdge: true, noShadow: true };
  const matProps = applyGroundHorizonFade(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0.06, envMapIntensity: 0.32 }),
    420, 920
  );

  const barrierCoords = [];
  for (let i = 0; i < 14; i++) {
    const side = i < 7 ? 1 : -1;
    const localIdx = i % 7;
    const ang = (localIdx - 3.0) * 0.25 + (side < 0 ? Math.PI : 0);
    const rad = 32.8 + (localIdx % 3) * 3.4;
    const x = Math.sin(ang) * rad, z = Math.cos(ang) * rad;
    if (Math.abs(z) >= 12.0 && z >= -32.2 && Math.hypot(x, z) >= 31.0) barrierCoords.push([x, z, ang + Math.PI * 0.5]);
  }
  const instBarriers = new THREE.InstancedMesh(makeBarrierGeo(THREE), matProps, Math.max(1, barrierCoords.length));
  barrierCoords.forEach(([x, z, yaw], i) => stampInstance(THREE, instBarriers, i, x, 0, z, yaw, i % 2 ? 0xf3f4f6 : 0xe5e7eb));
  configureInstancedProp(instBarriers, 'QuayJerseyBarriersAndGravel');

  const dunnageSpots = [
    [-33.5, 22.0, 0.22], [-29.0, -25.0, -0.35], [30.5, -24.0, 0.48],
    [34.5, 22.5, -0.18], [-13.5, 34.0, 0.08], [16.5, 34.5, -0.12]
  ];
  const instDunnage = new THREE.InstancedMesh(makeDunnageStackGeo(THREE), matProps, dunnageSpots.length);
  dunnageSpots.forEach(([x, z, yaw], i) => stampInstance(THREE, instDunnage, i, x, 0, z, yaw, 0xf5f5f4));
  configureInstancedProp(instDunnage, 'QuayTimberDunnageStacks');

  // ~30 m Lifting Safety Exclusion Cordon: R = 29.8 m with wide truck entry/exit gates at |X| > 25, Z in [-6.8, +7.8]
  const cordonSpots = [];
  const totalSlots = 58;
  for (let i = 0; i < totalSlots; i++) {
    const a = (i / totalSlots) * Math.PI * 2;
    const r = 29.8;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const inTruckGate = Math.abs(x) > 25.0 && z > -6.8 && z < 7.8;
    if (!inTruckGate && z >= -32.2) cordonSpots.push([x, z, a]);
  }
  const instCones = new THREE.InstancedMesh(makeSafetyConeGeo(THREE), matProps, Math.max(1, cordonSpots.length));
  cordonSpots.forEach(([x, z, yaw], i) => stampInstance(THREE, instCones, i, x, 0, z, yaw, 0xffffff));
  configureInstancedProp(instCones, 'QuaySafetyConesAndMarkers');

  const barSpots = [];
  for (let i = 0; i < cordonSpots.length; i += 2) {
    const p0 = cordonSpots[i], p1 = cordonSpots[(i + 1) % cordonSpots.length];
    const sep = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    if (sep >= 2.2 && sep <= 4.2) {
      barSpots.push([(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, Math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0])]);
    }
  }
  const instBars = new THREE.InstancedMesh(makeCordonBarGeo(THREE), matProps, Math.max(1, barSpots.length));
  barSpots.forEach(([x, z, yaw], i) => stampInstance(THREE, instBars, i, x, 0, z, yaw, 0xffffff));
  configureInstancedProp(instBars, 'QuaySafetyCordonBars');

  const instancedMeshes = [instBarriers, instDunnage, instCones, instBars];
  group.add(...instancedMeshes);

  const syncVisibility = ({ presetId = 'industrial_daylight', sceneId = 'studio', is2dCad = false, groundId = 'flat' } = {}) => {
    const hide = presetId === 'dark_studio' || presetId === 'print_plan' || sceneId === 'sheet' || Boolean(is2dCad) || groundId === 'rough';
    group.visible = !hide;
    return group.visible;
  };

  return {
    group, instancedMeshes, drawCallCount: instancedMeshes.length,
    safetyConeCount: cordonSpots.length, cordonRadiusM: 29.8, minRadiusM: 29.0, maxRadiusM: 42.0,
    syncVisibility,
    dispose() { instancedMeshes.forEach((m) => m.geometry?.dispose?.()); matProps.dispose(); }
  };
}
