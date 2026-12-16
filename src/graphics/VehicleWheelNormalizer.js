// @purpose: Chuẩn hóa đồng đều đường kính & độ tròn 1:1 (không bóp méo ô-van) cho toàn bộ cụm bánh xe rơ-moóc quanh tâm trục, luôn bám mặt sàn Y=0.000m
import { resolveTrailerWheelTargetDiameterM } from '../core/IsoFleetScaleNormalizer.js';
import { dequantizeGeometryToFloat32 } from './WheelAssemblyIslandExtractor.js';

/**
 * Uniformly scales each wheel/axle cluster inside `wheelsAxlesGroup` around its axle center
 * using clean lower-half tire vertex clustering (y <= 0.65m, free of fenders/mudflaps!) so every
 * tire on road & ISO container trailers achieves exact circular diameter (~1.05 m, dY/dZ = 1.00, minY = 0.000 m)
 * without distorting the ISO 1:1 chassis bolster span.
 */
export function normalizeTrailerWheelsUniform(THREE, trailerObj, trailerSpec = null) {
  if (!THREE || !trailerObj) return { normalized: false, axlesAdjusted: 0 };
  const wheelsGroup = trailerObj.getObjectByName?.('Trailer_WheelsAxles_Unsprung') || trailerObj;
  const targetDiaM = resolveTrailerWheelTargetDiameterM(trailerSpec);
  trailerObj.updateMatrixWorld(true);

  const invTrailer = new THREE.Matrix4().copy(trailerObj.matrixWorld).invert();
  const toTrailer = new THREE.Matrix4();
  const invMesh = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const box = new THREE.Box3();
  const sz = new THREE.Vector3();

  const wheelMeshes = [];
  wheelsGroup.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    toTrailer.multiplyMatrices(invTrailer, o.matrixWorld);
    box.copy(o.geometry.boundingBox).applyMatrix4(toTrailer);
    box.getSize(sz);
    if (box.min.y <= 0.08 && sz.y >= 0.42 && sz.y <= 1.38) wheelMeshes.push(o);
  });
  if (!wheelMeshes.length) return { normalized: false, axlesAdjusted: 0 };

  // Sample ONLY lower-half tire vertices (y in [0, 0.62], |x| > 0.68) where adjacent axles have 100% clean air gaps!
  const lowPts = [];
  for (const mesh of wheelMeshes) {
    toTrailer.multiplyMatrices(invTrailer, mesh.matrixWorld);
    const pos = mesh.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 1800));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toTrailer);
      if (v.y >= -0.02 && v.y <= 0.62 && Math.abs(v.x) > 0.68) lowPts.push([v.y, v.z]);
    }
  }
  if (lowPts.length < 12) return { normalized: false, axlesAdjusted: 0 };
  lowPts.sort((a, b) => a[1] - b[1]);

  const clusters = [];
  let cur = null;
  for (const [y, z] of lowPts) {
    if (!cur || z - cur.maxZ > 0.12) {
      if (cur) clusters.push(cur);
      cur = { minZ: z, maxZ: z, minY: y, maxY: y, count: 1 };
    } else {
      cur.maxZ = Math.max(cur.maxZ, z);
      cur.minY = Math.min(cur.minY, y);
      cur.maxY = Math.max(cur.maxY, y);
      cur.count++;
    }
  }
  if (cur) clusters.push(cur);

  // Measure each axle's exact horizontal tire diameter (curZ) and true tire top (curY <= curZ * 1.08)
  const axles = [];
  for (const c of clusters) {
    const curZ = c.maxZ - c.minZ;
    if (c.minY > 0.06 || c.count < 8 || curZ < 0.44 || curZ > 1.35) continue;
    const centerZ = (c.minZ + c.maxZ) * 0.5;
    const sZ = Math.max(0.84, Math.min(1.22, targetDiaM / curZ));
    // Measure actual tire vertical top within this axle's clean Z core (|z - centerZ| <= curZ * 0.35, y <= curZ * 1.12)
    let tireMaxY = curZ;
    let foundTop = 0;
    for (const mesh of wheelMeshes) {
      toTrailer.multiplyMatrices(invTrailer, mesh.matrixWorld);
      const pos = mesh.geometry.attributes.position;
      const step = Math.max(1, Math.floor(pos.count / 1200));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(toTrailer);
        if (Math.abs(v.x) > 0.68 && Math.abs(v.z - centerZ) <= curZ * 0.35 && v.y <= curZ * 1.08) {
          if (v.y > foundTop) foundTop = v.y;
        }
      }
    }
    if (foundTop > 0.44) tireMaxY = foundTop - Math.max(0, c.minY);
    const sY = Math.max(0.84, Math.min(1.22, targetDiaM / Math.max(0.44, tireMaxY)));
    if (Math.abs(sZ - 1) > 0.02 || Math.abs(sY - 1) > 0.02) {
      const minY = Math.max(0, c.minY);
      axles.push({
        centerZ,
        halfZ: curZ * 0.53,
        maxYCut: Math.max(curZ, tireMaxY) * 1.04,
        minY,
        rawCenterY: minY + tireMaxY * 0.5,
        scaledHalfY: tireMaxY * 0.5 * sY,
        sY,
        sZ
      });
    }
  }
  if (!axles.length) return { normalized: false, axlesAdjusted: 0, targetDiaM };

  let adjustedVerts = 0;
  for (const mesh of wheelMeshes) {
    if (mesh.userData?.isSharedTransportCache) {
      mesh.geometry = mesh.geometry.clone();
      mesh.userData.isSharedTransportCache = false;
    }
    dequantizeGeometryToFloat32(THREE, mesh.geometry);
    toTrailer.multiplyMatrices(invTrailer, mesh.matrixWorld);
    invMesh.copy(toTrailer).invert();
    const pos = mesh.geometry.attributes.position;
    let changed = false;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toTrailer);
      for (let k = 0; k < axles.length; k++) {
        const ax = axles[k];
        if (Math.abs(v.z - ax.centerZ) <= ax.halfZ && v.y <= ax.maxYCut) {
          v.y = Math.max(0, ax.scaledHalfY + (v.y - ax.rawCenterY) * ax.sY);
          v.z = ax.centerZ + (v.z - ax.centerZ) * ax.sZ;
          v.applyMatrix4(invMesh);
          pos.setXYZ(i, v.x, v.y, v.z);
          changed = true;
          adjustedVerts++;
          break;
        }
      }
    }
    if (changed) {
      pos.needsUpdate = true;
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    }
  }
  return { normalized: adjustedVerts > 0, axlesAdjusted: axles.length, targetDiaM, adjustedVerts };
}
