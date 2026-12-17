// @purpose: Đặt dấu ấn diegetic SAFELIFT3D.COM thẩm mỹ, tương phản cao, 0 chồng chéo trên 100% 35 Container ISO, Ngáng STS/OHF/Frame/Basket & Đội xe Truck/Rơ-moóc
import {
  clearBrandDecals,
  getOrCreateBrandDecalMaterial,
  getSharedBrandPlaneGeometry
} from './BrandDecalHelper.js';
import { resolveContrastInkHex } from './ContainerPaintAndContrast.js';

function createBrandStencilMesh(THREE, { width, height, pos, rotY = 0, rotX = 0, name = 'brand_stencil', tone = 'light', mini = true }) {
  const mesh = new THREE.Mesh(
    getSharedBrandPlaneGeometry(THREE),
    getOrCreateBrandDecalMaterial(THREE, { tone, mini })
  );
  mesh.name = name;
  mesh.scale.set(width, height, 1);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rotX, rotY, 0);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 3;
  mesh.userData = {
    isBrandDecal: true,
    isDecal: true,
    isMaritimeTag: true,
    ignorePhysicsCollision: true,
    excludeFromGtao: true,
    noCADEdge: true
  };
  return mesh;
}

function measureLocalBounds(THREE, rootObj) {
  if (!THREE?.Box3 || !THREE?.Matrix4 || !rootObj) return null;
  rootObj.updateMatrixWorld?.(true);
  const invRoot = new THREE.Matrix4().copy(rootObj.matrixWorld).invert();
  const toLocal = new THREE.Matrix4();
  const out = new THREE.Box3();
  let hit = false;
  rootObj.traverse?.((m) => {
    if (!m?.isMesh || !m.geometry || m.userData?.isBrandDecal) return;
    m.geometry.computeBoundingBox?.();
    if (!m.geometry.boundingBox) return;
    toLocal.copy(invRoot).multiply(m.matrixWorld);
    out.union(m.geometry.boundingBox.clone().applyMatrix4(toLocal));
    hit = true;
  });
  return hit && !out.isEmpty() ? out : null;
}

function resolveTone(paintHex, fallback = 'light') {
  if (!paintHex) return fallback;
  return resolveContrastInkHex(paintHex) === '#0f172a' ? 'dark' : 'light';
}

export function stampIsoContainerBrandStencils(THREE, containerGroup, {
  spec, L, W, H, paintHex, verticalOrigin = 'center', collapsed = false
} = {}) {
  if (!THREE || !containerGroup) return [];
  clearBrandDecals(containerGroup);
  const len = Math.max(2.4, Number(L) || spec?.ext?.L || 6.058);
  const wid = Math.max(2.0, Number(W) || spec?.ext?.W || 2.438);
  const hgt = Math.max(0.35, Number(H) || spec?.ext?.H || 2.591);
  const midY = verticalOrigin === 'bottom' ? hgt * 0.5 : 0;
  const bottomY = verticalOrigin === 'bottom' ? 0 : -hgt * 0.5;
  const topY = bottomY + hgt;
  const cat = spec?.category || 'dry';
  const tone = resolveTone(paintHex, cat === 'reefer' ? 'dark' : 'light');
  const decals = [];

  if (cat === 'flatrack' || cat === 'platform' || collapsed) {
    const deckH = Math.max(0.28, Number(spec?.deckTopY) || 0.36);
    const yRail = bottomY + Math.min(0.20, deckH * 0.50);
    const w = Math.min(1.45, Math.max(0.75, len * 0.16));
    const h = w * 0.16;
    const xPos = -len * 0.18;
    const zRail = wid * 0.5 + 0.005;
    decals.push(
      createBrandStencilMesh(THREE, { width: w, height: h, pos: [xPos, yRail, zRail], rotY: 0, name: 'iso_brand_rail_pos', tone: 'light' }),
      createBrandStencilMesh(THREE, { width: w, height: h, pos: [xPos, yRail, -zRail], rotY: Math.PI, name: 'iso_brand_rail_neg', tone: 'light' })
    );
  } else if (cat === 'tank') {
    const R = Math.min(1.10, wid * 0.43);
    const yBarrel = midY + R * 0.40;
    const zBarrel = R * 0.90 + 0.012;
    const w = Math.min(1.50, Math.max(0.95, len * 0.18));
    const h = w * 0.15;
    const xPos = -len * 0.22;
    decals.push(
      createBrandStencilMesh(THREE, { width: w, height: h, pos: [xPos, yBarrel, zBarrel], rotX: -0.40, rotY: 0, name: 'iso_brand_tank_pos', tone: 'dark' }),
      createBrandStencilMesh(THREE, { width: w, height: h, pos: [xPos, yBarrel, -zBarrel], rotX: 0.40, rotY: Math.PI, name: 'iso_brand_tank_neg', tone: 'dark' })
    );
  } else {
    const w = Math.min(1.75, Math.max(0.78, len * 0.19));
    const h = w * 0.145;
    const xPos = len < 4.5 ? -len * 0.14 : (cat === 'reefer' ? -len * 0.16 : -len * 0.22);
    const yPos = topY - Math.min(0.36, Math.max(0.22, hgt * 0.14));
    const zWall = wid * 0.5 + 0.006;
    decals.push(
      createBrandStencilMesh(THREE, { width: w, height: h, pos: [xPos, yPos, zWall], rotY: 0, name: 'iso_brand_side_pos', tone }),
      createBrandStencilMesh(THREE, { width: w, height: h, pos: [xPos, yPos, -zWall], rotY: Math.PI, name: 'iso_brand_side_neg', tone })
    );
  }

  decals.forEach((d) => containerGroup.add(d));
  return decals;
}

export function stampExtendedSpreaderBrandStencils(THREE, spreaderRootGroup, beamType, spanX = 4) {
  if (!THREE || !spreaderRootGroup || !beamType || beamType === 'none') return [];
  clearBrandDecals(spreaderRootGroup);
  const cleanSpan = Math.max(1.8, Number(spanX) || 4);
  const decals = [];

  if (beamType === 'container_spreader' || beamType === 'sts_spreader') {
    const suite = spreaderRootGroup.userData?.stsSuiteHandle;
    const parts = suite?.parts;
    const candidates = [parts?.twinSpreader?.root, parts?.singleSpreader?.root, parts?.tandemLeft?.root, parts?.tandemRight?.root]
      .filter((n) => n && n.visible);
    candidates.forEach((spRoot, idx) => {
      const f = createBrandStencilMesh(THREE, { width: 1.32, height: 0.19, pos: [0.44, 0.50, 0.746], rotY: 0, name: `sts_brand_f_${idx}`, tone: 'dark' });
      const r = createBrandStencilMesh(THREE, { width: 1.32, height: 0.19, pos: [-0.44, 0.50, -0.746], rotY: Math.PI, name: `sts_brand_r_${idx}`, tone: 'dark' });
      spRoot.add(f, r);
      decals.push(f, r);
    });
    if (parts?.ohfManager?.group?.visible) {
      const ohfBox = measureLocalBounds(THREE, parts.ohfManager.group);
      if (ohfBox) {
        const sz = ohfBox.getSize(new THREE.Vector3());
        const yGirder = Math.max(0.25, ohfBox.max.y - 0.22);
        const xClear = Math.min(ohfBox.max.x - 0.75, Math.max(2.25, sz.x * 0.34));
        const zFace = Math.max(Math.abs(ohfBox.min.z), Math.abs(ohfBox.max.z), sz.z * 0.5) + 0.005;
        const wOhf = sz.x < 7.0 ? 0.95 : 1.35;
        const ohfF = createBrandStencilMesh(THREE, { width: wOhf, height: wOhf * 0.135, pos: [-xClear, yGirder, zFace], rotY: 0, name: 'ohf_brand_f', tone: 'light' });
        const ohfR = createBrandStencilMesh(THREE, { width: wOhf, height: wOhf * 0.135, pos: [xClear, yGirder, -zFace], rotY: Math.PI, name: 'ohf_brand_r', tone: 'light' });
        parts.ohfManager.group.add(ohfF, ohfR);
        decals.push(ohfF, ohfR);
      }
    }
    return decals;
  }

  const box = measureLocalBounds(THREE, spreaderRootGroup);
  if (box) {
    const sz = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const zOut = Math.max(0.14, sz.z * 0.5) + 0.004;
    const w = Math.min(1.35, Math.max(0.75, cleanSpan * 0.22));
    const h = w * 0.14;
    const yPos = beamType === 'frame' ? c.y : 0.02;
    const f = createBrandStencilMesh(THREE, { width: w, height: h, pos: [c.x, yPos, c.z + zOut], rotY: 0, name: `${beamType}_brand_f`, tone: 'dark' });
    const r = createBrandStencilMesh(THREE, { width: w, height: h, pos: [c.x, yPos, c.z - zOut], rotY: Math.PI, name: `${beamType}_brand_r`, tone: 'dark' });
    spreaderRootGroup.add(f, r);
    decals.push(f, r);
  }
  return decals;
}

function addVehicleSideDecals(THREE, vehicleObj, { prefix, id, widthWorld, heightWorld, yRatio, maxYCap }) {
  if (!vehicleObj) return [];
  clearBrandDecals(vehicleObj);
  const box = measureLocalBounds(THREE, vehicleObj);
  if (!box) return [];
  const sz = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  const invS = 1 / Math.max(0.05, Number(vehicleObj.scale?.x) || 1);
  const w = widthWorld * invS, h = heightWorld * invS, pad = 0.012 * invS;
  const y = box.min.y + Math.min(maxYCap * invS, sz.y * yRatio);
  const sideAlongX = sz.x <= sz.z;
  const decals = sideAlongX
    ? [
        createBrandStencilMesh(THREE, { width: w, height: h, pos: [box.max.x + pad, y, c.z], rotY: Math.PI / 2, name: `${prefix}_brand_r_${id}`, tone: 'light' }),
        createBrandStencilMesh(THREE, { width: w, height: h, pos: [box.min.x - pad, y, c.z], rotY: -Math.PI / 2, name: `${prefix}_brand_l_${id}`, tone: 'light' })
      ]
    : [
        createBrandStencilMesh(THREE, { width: w, height: h, pos: [c.x, y, box.max.z + pad], rotY: 0, name: `${prefix}_brand_r_${id}`, tone: 'light' }),
        createBrandStencilMesh(THREE, { width: w, height: h, pos: [c.x, y, box.min.z - pad], rotY: Math.PI, name: `${prefix}_brand_l_${id}`, tone: 'light' })
      ];
  decals.forEach((d) => vehicleObj.add(d));
  return decals;
}

export function stampFleetRigBrandStencils(THREE, { tractorObj, trailerObj, rig } = {}) {
  if (!THREE || typeof THREE.Box3 !== 'function') return [];
  const id = rig?.rigId || 'A';
  return [
    ...addVehicleSideDecals(THREE, tractorObj, { prefix: 'tractor', id, widthWorld: 0.62, heightWorld: 0.10, yRatio: 0.44, maxYCap: 2.4 }),
    ...addVehicleSideDecals(THREE, trailerObj, { prefix: 'trailer', id, widthWorld: 0.96, heightWorld: 0.13, yRatio: 0.62, maxYCap: 1.12 })
  ];
}
