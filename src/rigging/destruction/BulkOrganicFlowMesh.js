// @purpose: Hệ hàng rời Bulk/Vent v9.9 6-DOF chuẩn trọng lực: (1) InteriorBulkGrainMesh luôn trượt về đáy trọng lực thật uDown (0 dính trần khi lật 90°) + (2) ExteriorBulkMoundMesh chạm sàn Y=0
import * as THREE from 'three';
import { computeGravitySlumpBasisLocal, sampleGravityClippedGrainPoint } from './DoorClearanceAndCrushedSpillHelper.js';

const IN_U = 20, IN_V = 14, OUT_R = 16, OUT_T = 28;
export const BULK_FINE_GRAIN_RADIUS_M = 0.010;
const FINE_GRAIN_COUNT = 220;
const _invQ = new THREE.Quaternion(), _locDown = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _qId = new THREE.Quaternion(), _sc = new THREE.Vector3();

function smoothNoise2D(x, y) {
  return (Math.sin(x * 1.9 + y * 1.3) * Math.cos(x * 1.1 - y * 2.1) + Math.sin(x * 4.3 - y * 3.7 + 1.2) * 0.5) / 1.5;
}

export function createFineBulkGrainMaterial() {
  let map = null, bumpMap = null;
  if (typeof document !== 'undefined') {
    const cvs = document.createElement('canvas'); cvs.width = 512; cvs.height = 512;
    const ctx = cvs.getContext('2d'); ctx.fillStyle = '#cfa968'; ctx.fillRect(0, 0, 512, 512);
    const bCvs = document.createElement('canvas'); bCvs.width = 512; bCvs.height = 512;
    const bCtx = bCvs.getContext('2d'); bCtx.fillStyle = '#808080'; bCtx.fillRect(0, 0, 512, 512);
    let s = 918273;
    const palette = ['#f0dda8', '#9c7838', '#deb974', '#7d5d28', '#f5e7be', '#b5904c'];
    for (let i = 0; i < 28000; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const x = s & 511, y = (s >>> 9) & 511, r = 1 + ((s >>> 18) & 1);
      ctx.fillStyle = palette[(s >>> 20) % palette.length]; ctx.fillRect(x, y, r + 1, r);
      const bVal = 40 + ((s >>> 23) % 210); bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`; bCtx.fillRect(x, y, r + 1, r);
    }
    map = new THREE.CanvasTexture(cvs); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(7, 6); map.colorSpace = THREE.SRGBColorSpace;
    bumpMap = new THREE.CanvasTexture(bCvs); bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping; bumpMap.repeat.set(7, 6);
  }
  return new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.085, color: 0xffffff, vertexColors: true, roughness: 0.95, metalness: 0.01, envMapIntensity: 0.24, side: THREE.DoubleSide });
}

/** Pure SI height helper kept exported for unit tests & smooth exterior 32-deg organic mound verification. */
export function evaluateOrganicBulkVertex(u, v, { L = 6.058, W = 2.438, H = 2.591, sillY = 0.18, floorY = 0, ease = 1.0, reachScale = 1.0 } = {}) {
  const innerL = Math.max(2.0, L - 0.36), innerHalfW = Math.max(0.85, (W - 0.36) * 0.5);
  const rad = Math.max(0.4, (0.45 + 1.55 * ease) * Math.max(0.45, Math.min(1.2, reachScale)));
  const r = Math.max(0, Math.min(1, u));
  const ang = v * Math.PI;
  const lobe = 1.0 + 0.09 * Math.sin(ang * 3 + 0.5) + 0.05 * Math.cos(ang * 5 - 0.4);
  const peakH = Math.min(1.05, rad * Math.tan((32 * Math.PI) / 180) * 0.85);
  const dome = Math.max(0, 1.0 - Math.pow(r, 1.55));
  const y = Math.max(floorY + 0.008, floorY + 0.008 + (peakH * dome + smoothNoise2D(r * 3.2, ang) * 0.025 * dome) * (1 - Math.pow(r, 6)));
  return { xAlong: innerL + r * rad * lobe * Math.cos(ang), zLat: r * Math.min(innerHalfW * 1.45, rad * lobe) * Math.sin(ang), y, ao: Math.min(0.96, 0.72 + 0.24 * (1 - r * 0.4)) };
}

/** Builds Mesh 1 (6-DOF InteriorBulkGrainMesh, direct child of cargoRootGroup, strictly clamped inside OBB). */
function buildInteriorGrainMesh({ L, W, H, doorSignX, mat, initGLoc = { x: 0, y: -1, z: 0 } }) {
  const minX = -L * 0.5 + 0.16, maxX = L * 0.5 - 0.10, halfW = Math.max(0.75, W * 0.5 - 0.16);
  const floorY = -H * 0.5 + 0.16, ceilY = H * 0.5 - 0.24;
  const cols = IN_U + 1, rows = IN_V + 1, count = cols * rows;
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), uv = new Float32Array(count * 2), idx = [];
  for (let iu = 0; iu < IN_U; iu++) for (let iv = 0; iv < IN_V; iv++) {
    const a = iu * rows + iv, b = (iu + 1) * rows + iv, c = (iu + 1) * rows + (iv + 1), d = iu * rows + (iv + 1);
    idx.push(a, d, b, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'InteriorBulkGrainMesh'; mesh.receiveShadow = true; mesh.castShadow = false;

  const bounds = { minX, maxX, floorY, ceilY, halfW };
  const update = (ease = 1.0, gLoc = { x: 0, y: -1, z: 0 }) => {
    const basis = computeGravitySlumpBasisLocal({ gLoc, ...bounds, doorSignX });
    const spanDown = Math.max(0.4, basis.sDownMax - basis.sDownMin);
    const bedH = Math.max(0.44, Math.min(spanDown * 0.52, 1.15));
    let p = 0, u = 0;
    for (let iu = 0; iu <= IN_U; iu++) {
      const t = iu / IN_U;
      const tDoor = basis.doorAtMaxU ? t : (1 - t);
      for (let iv = 0; iv <= IN_V; iv++) {
        const snLat = iv / IN_V, vn = snLat * 2 - 1;
        const tDoor = basis.doorAtMaxU ? t : (1 - t);
        const taper = Math.max(0.04, 1 - (0.35 + 0.58 * ease) * Math.pow(tDoor, 1.15));
        const hLoc = Math.max(0.02, bedH * taper + vn * vn * 0.04 * (1 - tDoor * 0.7) + smoothNoise2D(t * 3.5, vn * 2.5) * 0.02);
        const pt = sampleGravityClippedGrainPoint(basis, t, snLat, hLoc, bounds);
        pos[p] = pt[0]; pos[p + 1] = pt[1]; pos[p + 2] = pt[2];
        const ao = 0.24 + 0.50 * Math.pow(tDoor, 1.3);
        col[p] = ao; col[p + 1] = ao * 0.98; col[p + 2] = ao * 0.93;
        uv[u] = t * 2.4; uv[u + 1] = snLat * 2.2;
        p += 3; u += 2;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
    geo.computeVertexNormals(); geo.computeBoundingSphere();
  };
  update(0.2, initGLoc);
  return { mesh, update };
}

/** Builds Mesh 2 (World-space ExteriorBulkMoundMesh seated strictly on floorY=0) + vertical falling stream. */
function buildExteriorMoundMesh(mat, { floorY = 0, reachScale = 1.0 } = {}) {
  const cols = OUT_R + 1, rows = OUT_T + 1, count = cols * rows;
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), uv = new Float32Array(count * 2), idx = [];
  for (let ir = 0; ir < OUT_R; ir++) for (let it = 0; it < OUT_T; it++) {
    const a = ir * rows + it, b = (ir + 1) * rows + it, c = (ir + 1) * rows + (it + 1), d = ir * rows + (it + 1);
    idx.push(a, d, b, b, d, c); // outward-facing normals (+Y)
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ExteriorBulkMoundMesh'; mesh.castShadow = true; mesh.receiveShadow = true;

  let minY = floorY + 0.008, peakH = 0.25;
  const update = (ease = 1.0) => {
    const rad = (0.45 + 1.35 * ease) * Math.max(0.45, Math.min(1.2, reachScale));
    peakH = Math.min(0.95, rad * Math.tan((32 * Math.PI) / 180) * 0.85);
    minY = Infinity;
    let p = 0, u = 0;
    for (let ir = 0; ir <= OUT_R; ir++) {
      const r = ir / OUT_R;
      for (let it = 0; it <= OUT_T; it++) {
        const ang = (it / OUT_T) * Math.PI * 2;
        const lobe = 1.0 + 0.09 * Math.sin(ang * 3 + 0.4) + 0.05 * Math.cos(ang * 5 - 0.5);
        const rr = r * rad * lobe;
        const dome = Math.max(0, 1.0 - Math.pow(r, 1.55));
        const y = Math.max(floorY + 0.008, floorY + 0.008 + (peakH * dome + smoothNoise2D(r * 3.0, ang) * 0.022 * dome) * (1 - Math.pow(r, 6)));
        if (y < minY) minY = y;
        pos[p] = Math.cos(ang) * rr; pos[p + 1] = y; pos[p + 2] = Math.sin(ang) * rr;
        const ao = Math.min(0.96, 0.80 + 0.16 * dome);
        col[p] = ao; col[p + 1] = ao * 0.98; col[p + 2] = ao * 0.94;
        uv[u] = 0.5 + Math.cos(ang) * r * 1.4; uv[u + 1] = 0.5 + Math.sin(ang) * r * 1.4;
        p += 3; u += 2;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
    geo.computeVertexNormals(); geo.computeBoundingSphere();
  };
  update(0.2);
  return { mesh, update, getStats: () => ({ minY, peakH }) };
}

/** Creates the 2-mesh 6-DOF bulk grain system (interior child mesh + world grounded mound + vertical stream). */
export function createOrganicBulkFlowSystem({ cargoRootGroup, frame, state = {}, floorY = 0, reachScale = 1.0 } = {}) {
  const L = Number(state?.L) || 6.058, W = Number(state?.W) || 2.438, H = Number(state?.H) || 2.591;
  const mat = createFineBulkGrainMaterial();
  const group = new THREE.Group(); group.name = 'BulkOrganicFlowSystem';

  // Mesh 1: 6-DOF interior grain bed attached directly to cargoRootGroup (strictly inside OBB!)
  const initQ = cargoRootGroup?.quaternion;
  if (initQ) { _invQ.copy(initQ).invert(); _locDown.set(0, -1, 0).applyQuaternion(_invQ); } else _locDown.set(0, -1, 0);
  const interior = buildInteriorGrainMesh({ L, W, H, doorSignX: frame.doorSignX, mat, initGLoc: { x: _locDown.x, y: _locDown.y, z: _locDown.z } });
  if (cargoRootGroup) cargoRootGroup.add(interior.mesh);
  else group.add(interior.mesh);

  // Mesh 2: World-space organic 32-deg mound seated strictly on floorY = 0 directly below open door sill
  const exterior = buildExteriorMoundMesh(mat, { floorY, reachScale });
  exterior.mesh.position.set(frame.doorCenter.x + frame.outDir.x * 0.78, 0, frame.doorCenter.z + frame.outDir.z * 0.78);
  group.add(exterior.mesh);

  // Subtle vertical pouring stream (r = 1.0 cm <= 1.2 cm) connecting door sill down to mound peak
  const grainMat = new THREE.MeshStandardMaterial({ color: 0xe6d2a2, roughness: 0.94, metalness: 0.01 });
  const grainInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(BULK_FINE_GRAIN_RADIUS_M, 0), grainMat, FINE_GRAIN_COUNT);
  grainInst.name = 'BulkFineGrainStream'; grainInst.castShadow = false; grainInst.receiveShadow = true;
  group.add(grainInst);

  let s = 314159;
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const grains = Array.from({ length: FINE_GRAIN_COUNT }, () => ({
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), age: -rand() * 1.4,
    lat: (rand() - 0.5) * Math.min(1.4, W - 0.7), hOff: 0.02 + rand() * 0.16, spd: 0.65 + rand() * 0.85
  }));

  let elapsed = 0, lastEase = 0.2;
  const prevG = new THREE.Vector3(0, -1, 0);
  const step = (h, { cargoQuat = null, liveFrame = null } = {}) => {
    elapsed += h;
    const ease = 1 - Math.pow(1 - Math.min(1.0, elapsed / 2.0), 2.0);
    const f = liveFrame || frame;
    const qUse = cargoQuat || cargoRootGroup?.quaternion;
    if (qUse) { _invQ.set(qUse.x, qUse.y, qUse.z, qUse.w).invert(); _locDown.set(0, -1, 0).applyQuaternion(_invQ); }
    else _locDown.set(0, -1, 0);
    if (Math.abs(ease - lastEase) > 0.008 || elapsed < 2.2 || prevG.distanceToSquared(_locDown) > 1e-4) {
      lastEase = ease; prevG.copy(_locDown);
      interior.update(ease, _locDown);
      exterior.update(ease);
      exterior.mesh.position.set(f.doorCenter.x + f.outDir.x * 0.78, 0, f.doorCenter.z + f.outDir.z * 0.78);
    }
    const active = elapsed < 2.2;
    grainInst.visible = active;
    if (!active) return;
    for (let i = 0; i < grains.length; i++) {
      const g = grains[i]; g.age += h;
      if (g.age < 0) { _sc.set(0.001, 0.001, 0.001); _m4.compose(f.doorCenter, _qId, _sc); grainInst.setMatrixAt(i, _m4); continue; }
      if (g.age <= h * 1.5 || g.age > 0.9) {
        g.age = 0.01;
        g.pos.copy(f.doorCenter).addScaledVector(f.outDir, 0.04).addScaledVector(f.rightAxis, g.lat);
        g.pos.y = Math.max(floorY + 0.05, f.sillY + g.hOff * (1 - 0.5 * ease));
        g.vel.copy(f.outDir).multiplyScalar(g.spd * (1 - 0.3 * ease)).addScaledVector(f.rightAxis, g.lat * 0.2); g.vel.y = -0.45;
      } else {
        g.vel.y += -9.81 * h; g.pos.addScaledVector(g.vel, h);
        if (g.pos.y < floorY + BULK_FINE_GRAIN_RADIUS_M) { g.pos.y = floorY + BULK_FINE_GRAIN_RADIUS_M; g.vel.set(0, 0, 0); }
      }
      _sc.set(1, 1, 1); _m4.compose(g.pos, _qId, _sc); grainInst.setMatrixAt(i, _m4);
    }
    grainInst.instanceMatrix.needsUpdate = true;
  };

  const cleanup = () => { if (interior.mesh.parent) interior.mesh.parent.remove(interior.mesh); };
  const getDiagnostics = () => {
    const st = exterior.getStats();
    return {
      bulkOrganicMesh: true, bulkTwoMeshSeparated: true, bulkGrainRadiusM: BULK_FINE_GRAIN_RADIUS_M,
      bulkGrainCount: FINE_GRAIN_COUNT, bulkConeScale: +lastEase.toFixed(3),
      bulkFlowMinY: +st.minY.toFixed(4), bulkConeMinY: +st.minY.toFixed(4)
    };
  };
  return { group, interiorMesh: interior.mesh, step, cleanup, getDiagnostics };
}
