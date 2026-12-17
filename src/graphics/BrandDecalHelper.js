// @purpose: Tạo chữ sơn phun công nghiệp nền trong suốt (Painted-on Industrial Stencil, 0% PII) bám sát bề mặt thép 3D không cấn khối & không va chạm AAA-U1
import { stampExtendedSpreaderBrandStencils } from './DiegeticBrandPlacementHelper.js';

const textureCache = new Map();
const materialCache = new Map();
let cachedGeometry = null;

export function resolveBrandStencilText({ mini = false } = {}) {
  return mini ? 'SAFELIFT3D.COM' : 'SAFELIFT3D.COM · LE VIET PHUONG';
}

function getCacheKey(tone, mini) {
  return `${tone === 'dark' ? 'dark' : 'light'}:${mini ? 'mini' : 'full'}`;
}

export function getOrCreateBrandDecalTexture(THREE, { tone = 'light', mini = false } = {}) {
  const key = getCacheKey(tone, mini);
  if (textureCache.has(key)) return textureCache.get(key);

  const text = resolveBrandStencilText({ mini });
  const width = mini ? 512 : 1024;
  const height = 128;
  let canvas = null;
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = tone === 'dark' ? '#1E293B' : '#F1F5F9';
      ctx.font = mini
        ? '800 42px "JetBrains Mono", "Segoe UI", Arial, sans-serif'
        : '800 40px "JetBrains Mono", "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, width / 2, height / 2 + 2);
      // Subtle industrial stencil bridge hairlines
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(0, height / 2 - 1, width, 2);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  const tex = canvas && typeof THREE.CanvasTexture === 'function'
    ? new THREE.CanvasTexture(canvas)
    : new THREE.Texture();
  if ('SRGBColorSpace' in THREE && 'colorSpace' in tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  tex.userData = { ...(tex.userData || {}), brandStencil: text, transparentBg: true, tone, mini };
  textureCache.set(key, tex);
  return tex;
}

export function getOrCreateBrandDecalMaterial(THREE, { tone = 'light', mini = false } = {}) {
  const key = getCacheKey(tone, mini);
  if (materialCache.has(key)) return materialCache.get(key);
  const map = getOrCreateBrandDecalTexture(THREE, { tone, mini });
  const mat = new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    opacity: 0.68,
    alphaTest: 0.04,
    roughness: 0.82,
    metalness: 0.08,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  mat.userData = { ...(mat.userData || {}), isSharedBrandMat: true };
  materialCache.set(key, mat);
  return mat;
}

export function getSharedBrandPlaneGeometry(THREE) {
  if (!cachedGeometry) {
    cachedGeometry = new THREE.PlaneGeometry(1, 1);
    cachedGeometry.userData = { ...(cachedGeometry.userData || {}), isSharedBrandGeo: true };
  }
  return cachedGeometry;
}

function makeStencilDecal(THREE, { width, height, pos, rotY = 0, name = 'brand_stencil', tone = 'light', mini = false }) {
  const mesh = new THREE.Mesh(
    getSharedBrandPlaneGeometry(THREE),
    getOrCreateBrandDecalMaterial(THREE, { tone, mini })
  );
  mesh.name = name;
  mesh.scale.set(width, height, 1);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (rotY !== 0) mesh.rotation.y = rotY;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.isBrandDecal = true;
  mesh.userData.isDecal = true;
  mesh.userData.ignorePhysicsCollision = true;
  mesh.userData.noCADEdge = true;
  return mesh;
}

export function clearBrandDecals(group) {
  if (!group || !Array.isArray(group.children)) return;
  for (let i = group.children.length - 1; i >= 0; i--) {
    const child = group.children[i];
    if (child?.userData?.isBrandDecal) {
      group.remove(child);
    } else if (child?.children?.length) {
      clearBrandDecals(child);
    }
  }
}

export function stampHookBrandDecals(THREE, hookAssemblyGroup) {
  if (!THREE || !hookAssemblyGroup) return [];
  clearBrandDecals(hookAssemblyGroup);
  const decals = [
    makeStencilDecal(THREE, { width: 0.24, height: 0.045, pos: [0, 0.36, 0.0685], rotY: 0, name: 'hook_brand_decal_front', tone: 'dark', mini: true }),
    makeStencilDecal(THREE, { width: 0.24, height: 0.045, pos: [0, 0.36, -0.0685], rotY: Math.PI, name: 'hook_brand_decal_back', tone: 'dark', mini: true })
  ];
  decals.forEach((d) => hookAssemblyGroup.add(d));
  return decals;
}

export function stampCraneBrandDecals(THREE, craneVehicleGroup, dynamicParts, type) {
  if (!THREE || !craneVehicleGroup) return [];
  clearBrandDecals(craneVehicleGroup);
  if (dynamicParts?.boomPivot) clearBrandDecals(dynamicParts.boomPivot);
  if (dynamicParts?.bridgeGroup) clearBrandDecals(dynamicParts.bridgeGroup);
  if (!type || type === 'hook_only') return [];

  const decals = [];
  let targetParent = craneVehicleGroup;
  if (type === 'mobile_telescopic' || type === 'crawler') {
    targetParent = dynamicParts?.boomPivot || craneVehicleGroup;
    const zOffset = (type === 'crawler' ? 0.6 : 0.44) + 0.0015;
    decals.push(
      makeStencilDecal(THREE, { width: 3.1, height: 0.38, pos: [4.6, 0.04, zOffset], rotY: 0, name: 'crane_boom_brand_right', tone: 'dark' }),
      makeStencilDecal(THREE, { width: 3.1, height: 0.38, pos: [4.6, 0.04, -zOffset], rotY: Math.PI, name: 'crane_boom_brand_left', tone: 'dark' })
    );
  } else if (type === 'gantry' || type === 'rtg' || type === 'sts_crane_glb') {
    targetParent = dynamicParts?.bridgeGroup || craneVehicleGroup;
    const yPos = dynamicParts?.bridgeGroup ? 0 : 19.05;
    decals.push(
      makeStencilDecal(THREE, { width: 3.8, height: 0.46, pos: [0, yPos, 1.2815], rotY: 0, name: 'gantry_girder_brand_front', tone: 'light' }),
      makeStencilDecal(THREE, { width: 3.8, height: 0.46, pos: [0, yPos, -1.2815], rotY: Math.PI, name: 'gantry_girder_brand_back', tone: 'light' })
    );
  } else {
    return [];
  }
  decals.forEach((d) => targetParent.add(d));
  return decals;
}

function resolveSpreaderSurfaceZ(THREE, spreaderRootGroup, beamType) {
  const isSts = beamType === 'container_spreader' || beamType === 'sts_spreader';
  const fallback = isSts ? 1.22 : (beamType === 'h_beam' ? 0.215 : 0.145);
  if (isSts || typeof THREE.Box3 !== 'function') return fallback;
  let bestZ = 0;
  spreaderRootGroup.children?.forEach?.((ch) => {
    if (!ch?.isMesh || ch.userData?.isBrandDecal) return;
    if (Math.abs(ch.position?.x || 0) > 0.4) return;
    ch.geometry?.computeBoundingBox?.();
    const bb = ch.geometry?.boundingBox;
    if (!bb) return;
    const halfZ = Math.max(Math.abs(bb.max.z), Math.abs(bb.min.z)) * Math.abs(ch.scale?.z || 1) + Math.abs(ch.position?.z || 0);
    if (halfZ >= 0.06 && halfZ <= 0.45 && halfZ > bestZ) bestZ = halfZ;
  });
  return bestZ > 0 ? bestZ : fallback;
}

export function stampSpreaderBrandDecals(THREE, spreaderRootGroup, beamType, spanX = 4) {
  if (!THREE || !spreaderRootGroup || !beamType || beamType === 'none') {
    if (spreaderRootGroup) clearBrandDecals(spreaderRootGroup);
    return [];
  }
  if (beamType === 'frame' || beamType === 'basket' || beamType === 'container_spreader' || beamType === 'sts_spreader') {
    return stampExtendedSpreaderBrandStencils(THREE, spreaderRootGroup, beamType, spanX);
  }
  clearBrandDecals(spreaderRootGroup);
  const cleanSpan = Math.max(1.6, Number(spanX) || 4);
  const isSts = beamType === 'container_spreader' || beamType === 'sts_spreader';
  const decalW = isSts
    ? Math.min(2.6, Math.max(1.2, cleanSpan * 0.26))
    : Math.min(1.5, Math.max(0.85, cleanSpan * 0.22));
  const decalH = isSts ? Math.min(0.28, decalW * 0.13) : Math.min(0.14, decalW * 0.12);
  const zOffset = resolveSpreaderSurfaceZ(THREE, spreaderRootGroup, beamType) + 0.0015;
  const decals = [
    makeStencilDecal(THREE, { width: decalW, height: decalH, pos: [0, 0.02, zOffset], rotY: 0, name: 'spreader_brand_front', tone: 'dark' }),
    makeStencilDecal(THREE, { width: decalW, height: decalH, pos: [0, 0.02, -zOffset], rotY: Math.PI, name: 'spreader_brand_back', tone: 'dark' })
  ];
  decals.forEach((d) => spreaderRootGroup.add(d));
  return decals;
}

export function stampCargoBrandPlate(THREE, cargoRootGroup, dims = {}) {
  if (!THREE || !cargoRootGroup) return null;
  clearBrandDecals(cargoRootGroup);
  if (dims.isIsoContainer || dims.isoCode) return null;
  const L = Math.max(1, Number(dims.L) || 4);
  const W = Math.max(1, Number(dims.W) || 2);
  const H = Math.max(0.8, Number(dims.H) || 2);
  const plateW = Math.min(1.9, Math.max(0.8, L * 0.28));
  const plateH = plateW * 0.13;
  const decal = makeStencilDecal(THREE, {
    width: plateW,
    height: plateH,
    pos: [-L * 0.22, -H * 0.36, W * 0.5 + 0.0015],
    rotY: 0,
    name: 'cargo_brand_inspection_plate',
    tone: 'light'
  });
  decal.userData.isMaritimeTag = true;
  cargoRootGroup.add(decal);
  return decal;
}

export function __resetBrandDecalCacheForTests() {
  textureCache.clear();
  materialCache.clear();
  cachedGeometry = null;
}
