// @purpose: Node GLTFLoader + MeshoptDecoder helper for loading real transport fleet GLBs & measuring wheel/rim concentricity
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { normalizeTransportVehicleScene } from '../../src/graphics/TransportRigLoader.js';

function installNodeGltfPolyfills() {
  if (typeof globalThis.self === 'undefined') globalThis.self = globalThis;
  if (typeof globalThis.Image === 'undefined') {
    globalThis.Image = class FakeImage {
      constructor() { this.width = 1; this.height = 1; }
      set src(_v) { queueMicrotask(() => this.onload?.()); }
    };
  }
  if (globalThis.URL && !globalThis.URL.createObjectURL) {
    globalThis.URL.createObjectURL = () => 'blob:node-test';
    globalThis.URL.revokeObjectURL = () => {};
  }
}

export async function loadRealFleetGlbForTest(relAssetUrl, roleTag = 'tractor', deckY = 1.48) {
  installNodeGltfPolyfills();
  await MeshoptDecoder.ready;
  const absPath = path.resolve(process.cwd(), 'public', String(relAssetUrl || '').replace(/^\/+/, ''));
  const buf = fs.readFileSync(absPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await new Promise((resolve, reject) => loader.parse(ab, '', resolve, reject));
  return normalizeTransportVehicleScene(gltf.scene, roleTag, deckY);
}

export function captureWheelRimOffsets(vehicleObj) {
  vehicleObj.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(vehicleObj.matrixWorld).invert(), toRoot = new THREE.Matrix4(), v = new THREE.Vector3();
  const buckets = new Map();
  vehicleObj.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position || !m.userData?.isIntactWheelAssembly || !Number.isInteger(m.userData.axleIndex)) return;
    toRoot.multiplyMatrices(invRoot, m.matrixWorld);
    const key = `${m.userData.axleIndex}_${m.userData.wheelSide || 'L'}`;
    let b = buckets.get(key);
    if (!b) { b = { tires: [], rims: [] }; buckets.set(key, b); }
    const box = new THREE.Box3(), pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(toRoot));
    (m.userData.wheelPartRole === 'tire' ? b.tires : b.rims).push({ name: m.name, box, isCoaxialRim: m.userData.isCoaxialRim });
  });
  return buckets;
}

export function auditRealVehicleWheelIntegrity(vehicleObj, kind = 'trailer', beforeBuckets = null) {
  vehicleObj.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(vehicleObj.matrixWorld).invert(), toRoot = new THREE.Matrix4(), v = new THREE.Vector3();
  let quantizedAttrCount = 0, nonFiniteVerts = 0, collapsedTris = 0, fakeDuplicateRims = 0;
  vehicleObj.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position) return;
    if (m.userData?.isFleetWheelDetail && m.parent?.name === `FleetWheelHardware_${kind}`) { fakeDuplicateRims++; return; }
    const pos = m.geometry.attributes.position, idx = m.geometry.index;
    if (pos.normalized || !(pos.array instanceof Float32Array)) quantizedAttrCount++;
    const tc = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
    for (let t = 0; t < tc; t++) {
      let zc = 0;
      for (let c = 0; c < 3; c++) {
        v.fromBufferAttribute(pos, idx ? idx.getX(t * 3 + c) : t * 3 + c);
        if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) nonFiniteVerts++;
        if (Math.abs(v.x) < 1e-8 && Math.abs(v.y) < 1e-8 && Math.abs(v.z) < 1e-8) zc++;
      }
      if (zc === 3) collapsedTris++;
    }
  });
  const buckets = captureWheelRimOffsets(vehicleObj);
  let maxConcentricityErrorMm = 0, maxRimOutsideTireMm = 0;
  for (const [key, b] of buckets.entries()) {
    if (!b.tires.length || !b.rims.length) continue;
    const tBox = b.tires[0].box.clone(); b.tires.slice(1).forEach((t) => tBox.union(t.box));
    const tCy = (tBox.min.y + tBox.max.y) * 0.5, tCz = (tBox.min.z + tBox.max.z) * 0.5;
    const tRad = Math.max(tBox.max.y - tBox.min.y, tBox.max.z - tBox.min.z) * 0.5;
    const mainRims = b.rims.filter((r) => {
      if (r.isCoaxialRim === false) return false;
      const dy = r.box.max.y - r.box.min.y, dz = r.box.max.z - r.box.min.z;
      const rCy = (r.box.min.y + r.box.max.y) * 0.5, rCz = (r.box.min.z + r.box.max.z) * 0.5;
      return dy >= 0.14 && dz >= 0.14 && Math.abs(dy - dz) / Math.max(dy, dz) <= 0.18 && Math.hypot(rCy - tCy, rCz - tCz) <= 0.04;
    });
    for (const r of mainRims) {
      const rCy = (r.box.min.y + r.box.max.y) * 0.5, rCz = (r.box.min.z + r.box.max.z) * 0.5;
      maxConcentricityErrorMm = Math.max(maxConcentricityErrorMm, Math.hypot(rCy - tCy, rCz - tCz) * 1000);
      const rRad = Math.max(r.box.max.y - rCy, tCy - r.box.min.y, r.box.max.z - tCz, tCz - r.box.min.z);
      maxRimOutsideTireMm = Math.max(maxRimOutsideTireMm, (rRad - tRad) * 1000);
    }
    if (beforeBuckets?.has(key)) {
      const bb = beforeBuckets.get(key), bt = bb.tires[0].box, br = bb.rims[0].box;
      if (bt && br) {
        const bTcy = (bt.min.y + bt.max.y) * 0.5, bRcy = (br.min.y + br.max.y) * 0.5;
        const rBox = b.rims[0].box;
        const nRcy = (rBox.min.y + rBox.max.y) * 0.5;
        maxConcentricityErrorMm = Math.max(maxConcentricityErrorMm, Math.abs((nRcy - tCy) - (bRcy - bTcy)) * 1000);
      }
    }
  }
  return {
    axleCount: new Set([...buckets.keys()].map((k) => k.split('_')[0])).size,
    wheelAssemblyCount: buckets.size, quantizedAttrCount, nonFiniteVerts, collapsedTris, fakeDuplicateRims,
    maxConcentricityErrorMm: +maxConcentricityErrorMm.toFixed(3),
    maxRimOutsideTireMm: +maxRimOutsideTireMm.toFixed(3),
  };
}
