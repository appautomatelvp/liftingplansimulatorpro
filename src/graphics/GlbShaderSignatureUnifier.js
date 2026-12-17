// @purpose: Hợp nhất chữ ký Shader GLB (MeshPhysical -> Standard, xóa tangent/aoMap thừa, lấp 4 map trung tính dùng chung) giúp D3D11 chỉ biên dịch 1 shader và khử trùng lặp Material để gộp lưới
let _whiteSrgb = null;
let _flatNormal = null;
let _whiteLinear = null;

function getNeutralTextures(THREE) {
  if (!_whiteSrgb) {
    _whiteSrgb = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
    _whiteSrgb.colorSpace = THREE.SRGBColorSpace; _whiteSrgb.userData = { isSharedNeutralTex: true }; _whiteSrgb.needsUpdate = true;
  }
  if (!_flatNormal) {
    _flatNormal = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, THREE.RGBAFormat);
    _flatNormal.colorSpace = THREE.NoColorSpace; _flatNormal.userData = { isSharedNeutralTex: true }; _flatNormal.needsUpdate = true;
  }
  if (!_whiteLinear) {
    _whiteLinear = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
    _whiteLinear.colorSpace = THREE.NoColorSpace; _whiteLinear.userData = { isSharedNeutralTex: true }; _whiteLinear.needsUpdate = true;
  }
  return { whiteSrgb: _whiteSrgb, flatNormal: _flatNormal, whiteLinear: _whiteLinear };
}

function toStandardMaterial(THREE, m) {
  if (!m || !m.isMeshPhysicalMaterial || Number(m.transmission) > 0) return m;
  const std = new THREE.MeshStandardMaterial({
    name: m.name || '',
    color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
    map: m.map || null,
    normalMap: m.normalMap || null,
    normalScale: m.normalScale ? m.normalScale.clone() : new THREE.Vector2(1, 1),
    roughness: m.roughness ?? 0.5,
    roughnessMap: m.roughnessMap || null,
    metalness: m.metalness ?? 0.0,
    metalnessMap: m.metalnessMap || null,
    emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
    emissiveIntensity: m.emissiveIntensity ?? 1,
    emissiveMap: m.emissiveMap || null,
    transparent: Boolean(m.transparent),
    opacity: m.opacity ?? 1,
    alphaTest: m.alphaTest ?? 0,
    side: m.side,
    shadowSide: m.shadowSide,
    depthWrite: m.depthWrite ?? true,
    depthTest: m.depthTest ?? true,
    polygonOffset: Boolean(m.polygonOffset),
    polygonOffsetFactor: m.polygonOffsetFactor || 0,
    polygonOffsetUnits: m.polygonOffsetUnits || 0
  });
  Object.assign(std.userData, m.userData || {});
  m.dispose?.();
  return std;
}

function canonicalizeMaterial(THREE, m, hasUv, neutral) {
  if (!m) return m;
  const std = toStandardMaterial(THREE, m);
  if (std.flatShading) { std.flatShading = false; std.needsUpdate = true; }
  if (std.aoMap) {
    std.aoMap = null;
    std.needsUpdate = true;
  }
  if (std.emissiveMap && (!std.emissive || (std.emissive.r + std.emissive.g + std.emissive.b) < 0.01)) {
    std.emissiveMap = null;
    std.needsUpdate = true;
  }
  const isOverlayOrStencil = Boolean(std.transparent || (std.alphaTest || 0) > 0 || /stencil|decal|placard|valley|mark|gasket/i.test(std.name || ''));
  if ((std.metalness ?? 0) >= 0.70 || /chrome|bright|exhaust|alum/i.test(std.name || '')) {
    std.envMapIntensity = Math.max(1.30, std.envMapIntensity ?? 1.0);
    if ((std.roughness ?? 1) > 0.28) std.roughness = 0.22;
    std.needsUpdate = true;
  }
  if (hasUv && std.isMeshStandardMaterial && !std.emissiveMap && !std.bumpMap && !isOverlayOrStencil) {
    if (!std.map) { std.map = neutral.whiteSrgb; std.needsUpdate = true; }
    if (!std.roughnessMap) { std.roughnessMap = neutral.whiteLinear; std.needsUpdate = true; }
    if (!std.metalnessMap) { std.metalnessMap = neutral.whiteLinear; std.needsUpdate = true; }
  }
  return std;
}

function materialDedupKey(m) {
  const r = Math.round((m.roughness ?? 0.5) * 50);
  const mt = Math.round((m.metalness ?? 0) * 50);
  const hex = m.color?.getHexString?.() || 'ffffff';
  const em = m.emissive?.getHexString?.() || '000000';
  return `${m.side}|${m.alphaTest || 0}|${hex}|${r}|${mt}|${em}|${m.map?.uuid || ''}:${m.map?.channel || 0}|${m.normalMap?.uuid || ''}|${m.roughnessMap?.uuid || ''}:${m.roughnessMap?.channel || 0}|${m.metalnessMap?.uuid || ''}:${m.metalnessMap?.channel || 0}`;
}

export function unifyGlbShaderSignatures(THREE, root, { deduplicateMaterials = false } = {}) {
  if (!THREE || !root) return { unifiedMeshes: 0, deduplicatedMaterials: 0 };
  const neutral = getNeutralTextures(THREE);
  const matPool = new Map();
  let unifiedMeshes = 0;
  let deduplicatedMaterials = 0;

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const geo = obj.geometry;
    const matArr = Array.isArray(obj.material) ? obj.material : [obj.material];
    const usesUv1 = matArr.some((m) => /palettematerial/i.test(m?.name || '') || ['map', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'normalMap'].some((k) => m?.[k]?.channel === 1));
    if (geo?.attributes) {
      if (geo.attributes.tangent) geo.deleteAttribute('tangent');
      if (geo.attributes.uv1 && !usesUv1) geo.deleteAttribute('uv1');
      if (geo.attributes.uv2) geo.deleteAttribute('uv2');
      if (geo.attributes.position && !geo.attributes.uv) {
        geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      }
      if (geo.attributes.color && !obj.material?.vertexColors && !(Array.isArray(obj.material) && obj.material.some((x) => x?.vertexColors))) {
        geo.deleteAttribute('color');
      }
    }
    const hasUv = Boolean(geo?.attributes?.uv);
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map((m) => canonicalizeMaterial(THREE, m, hasUv, neutral));
      unifiedMeshes += 1;
      return;
    }
    let m = canonicalizeMaterial(THREE, obj.material, hasUv, neutral);
    if (deduplicateMaterials && m?.isMeshStandardMaterial && !m.transparent && !m.emissiveMap) {
      const k = materialDedupKey(m);
      const cached = matPool.get(k);
      if (cached) {
        if (cached !== m) {
          m.dispose?.();
          m = cached;
          deduplicatedMaterials += 1;
        }
      } else {
        matPool.set(k, m);
      }
    }
    obj.material = m;
    unifiedMeshes += 1;
  });

  return { unifiedMeshes, deduplicatedMaterials };
}

export function mountBootShaderPrewarmDummies(THREE, scene, camera = null) {
  if (!THREE || !scene) return () => {};
  const n = getNeutralTextures(THREE);
  const grp = new THREE.Group();
  grp.name = '_BootShaderPrewarmDummies';
  if (camera?.position) {
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion || new THREE.Quaternion());
    grp.position.copy(camera.position).addScaledVector(fwd, 3.0);
  } else grp.position.set(0, 1.5, 0);
  const geo = new THREE.PlaneGeometry(0.002, 0.002);
  const specs = [
    { side: THREE.FrontSide },
    { side: THREE.DoubleSide },
    { side: THREE.FrontSide, normalMap: n.flatNormal },
    { side: THREE.DoubleSide, normalMap: n.flatNormal },
    { side: THREE.DoubleSide, transparent: true, alphaTest: 0.05 }
  ];
  const mats = specs.map((sp) => new THREE.MeshStandardMaterial({
    map: n.whiteSrgb, roughnessMap: n.whiteLinear, metalnessMap: n.whiteLinear, ...sp
  }));
  mats.forEach((mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.scale.setScalar(0.001); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
    grp.add(m);
  });
  scene.add(grp);
  return () => {
    scene.remove(grp);
    geo.dispose();
    mats.forEach((m) => m.dispose());
  };
}
