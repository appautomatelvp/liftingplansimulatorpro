// @purpose: La bàn 3D chỉ hướng kéo trên sàn và 4 dấu góc chữ L màu vàng sơn phun phong hóa bám khít bê tông +1.5 mm (0 tấm nền chữ nhật tách biệt)

let _cachedPaintedStencilTex = null;

function createWeatheredPaintedStencilTexture(THREE) {
  if (_cachedPaintedStencilTex) return _cachedPaintedStencilTex;
  if (typeof document === 'undefined' || !document.createElement) return null;
  const s = 128;
  const cvs = document.createElement('canvas');
  cvs.width = s; cvs.height = s;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, s, s);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(2, 2, s - 4, s - 4);

  // Subtle concrete grain bleed-through & weathered paint chips along edges + faint tire scuff marks
  let rngState = 95104;
  const rng = () => ((rngState = (rngState * 1664525 + 1013904223) >>> 0) / 4294967296);
  const img = ctx.getImageData?.(0, 0, s, s);
  if (img?.data?.length === s * s * 4) {
    const d = img.data;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const idx = (y * s + x) * 4;
        const edgeDist = Math.min(x, s - 1 - x, y, s - 1 - y);
        const edgeWear = edgeDist < 6 ? (1 - edgeDist / 6) * 0.48 : 0;
        const scuff = Math.sin((x + y * 0.65) * 0.22) * 0.5 + 0.5;
        const chip = rng() < (0.06 + edgeWear) ? 0.18 + rng() * 0.35 : (1.0 - scuff * 0.14 - rng() * 0.12);
        d[idx] = Math.round(d[idx] * (0.90 + rng() * 0.10));
        d[idx + 1] = Math.round(d[idx + 1] * (0.86 + rng() * 0.12));
        d[idx + 2] = Math.round(d[idx + 2] * (0.80 + rng() * 0.15));
        d[idx + 3] = Math.max(0, Math.min(255, Math.round(d[idx + 3] * chip)));
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  _cachedPaintedStencilTex = tex;
  return tex;
}

/** Builds a 3D Compass Rose & Pulling Vector Arrow around the Cargo. */
export function buildPullDirectionCompass3D(deps) {
  const { THREE, scene } = deps;
  const pullCompassGroup = new THREE.Group();
  pullCompassGroup.position.set(0, 0.02, 0);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.30, 64),
    new THREE.MeshBasicMaterial({ color: 0x64748b, side: THREE.DoubleSide, transparent: true, opacity: 0.22 })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.userData.noCADEdge = true;
  pullCompassGroup.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 2.85, 48),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.20 })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.userData.noCADEdge = true;
  pullCompassGroup.add(innerRing);

  const pullDirectionArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 0.12, 0),
    3.5,
    0x10b981,
    0.55,
    0.32
  );
  pullDirectionArrow.visible = false;
  pullCompassGroup.add(pullDirectionArrow);

  scene.add(pullCompassGroup);
  deps.pullCompassGroup = pullCompassGroup;
  deps.pullDirectionArrow = pullDirectionArrow;
}

/** ISO / container-family cargo — yellow painted L-stencil marks apply. */
export function isContainerFamilyCargo(type, state) {
  const t = String(type || state.cargoType || '').toLowerCase();
  if (!t || t === 'excavator') return false;
  return /container|iso|opentop|flatrack|platform|reefer|isotank|halfheight|drybulk/.test(t);
}

/** Clear frozen home pad so the next grounded pose becomes the new reference. */
export function invalidateContainerHomePad(deps) {
  const { phy, containerHomePadGroup } = deps;
  if (phy) phy.containerHomePad = null;
  if (containerHomePadGroup) containerHomePadGroup.visible = false;
}

export function ensureContainerHomePadGroup(deps) {
  const { THREE, scene } = deps;
  let containerHomePadGroup = deps.containerHomePadGroup;
  if (containerHomePadGroup && containerHomePadGroup.parent && containerHomePadGroup.userData.isPaintedStencil) {
    return containerHomePadGroup;
  }
  if (containerHomePadGroup && containerHomePadGroup.parent) {
    scene.remove(containerHomePadGroup);
  }
  containerHomePadGroup = new THREE.Group();
  containerHomePadGroup.name = 'ContainerHomePadMarks';
  const stencilTex = createWeatheredPaintedStencilTexture(THREE);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    map: stencilTex,
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.25,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  const legs = [];
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  planeGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 14;
    mesh.receiveShadow = true;
    mesh.userData.noCADEdge = true;
    mesh.userData.noShadow = true;
    mesh.userData.excludeFromGtao = true;
    containerHomePadGroup.add(mesh);
    legs.push(mesh);
  }
  containerHomePadGroup.userData.thickLegs = legs;
  containerHomePadGroup.userData.isPaintedStencil = true;
  containerHomePadGroup.userData.stencilElevationM = 0.0015;
  scene.add(containerHomePadGroup);
  deps.containerHomePadGroup = containerHomePadGroup;
  return containerHomePadGroup;
}

/**
 * Flush painted-on weathered yellow L corner stencils (+1.5 mm off concrete, zero raised solid pad).
 */
export function updateContainerHomePadMarks(deps) {
  const { THREE, scene, phy, state } = deps;
  if (!scene || !phy) return;
  const tMode = state?.transportMode || 'none';
  if (!isContainerFamilyCargo(state.cargoType, state) || tMode === 'trailer_to_trailer') {
    if (deps.containerHomePadGroup) deps.containerHomePadGroup.visible = false;
    return;
  }
  const g = ensureContainerHomePadGroup(deps);
  const grounded = !!(state.poseLock || (phy.groundClearance || 0) < 0.08);
  let pad = phy.containerHomePad;

  if (tMode === 'trailer_to_ground') {
    const laneZ = Math.max(5.2, (Number(state.W) || 2.438) + 2.8);
    pad = { frozen: true, x: 0, z: laneZ, yaw: 0, L: Math.max(0.5, state.L || 6), W: Math.max(0.5, state.W || 2.4) };
  } else {
    if ((!pad || !pad.frozen) && grounded && phy.cargoPos) {
      const yaw = THREE.MathUtils.degToRad(state.cargoYawDeg || 0);
      pad = phy.containerHomePad = {
        frozen: false,
        x: phy.cargoPos.x,
        z: phy.cargoPos.z,
        yaw,
        L: Math.max(0.5, state.L || 6),
        W: Math.max(0.5, state.W || 2.4)
      };
    }
    if (pad && !pad.frozen && !grounded) pad.frozen = true;
  }
  if (!pad) { g.visible = false; return; }

  const OFF = 0.28, THICK = 0.16, ARM = 0.80, Y_FLUSH = 0.0015;
  const halfL = pad.L * 0.5, halfW = pad.W * 0.5;
  const cy = Math.cos(pad.yaw), sy = Math.sin(pad.yaw);
  const toWorld = (lx, lz) => ({ x: pad.x + lx * cy + lz * sy, z: pad.z - lx * sy + lz * cy });

  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const legs = g.userData.thickLegs;
  for (let c = 0; c < 4; c++) {
    const sx = corners[c][0], sz = corners[c][1];
    const alongL = legs[c * 2];
    const w0 = toWorld(sx * (halfL + OFF + (THICK - ARM) * 0.5), sz * (halfW + OFF + THICK * 0.5));
    alongL.position.set(w0.x, Y_FLUSH, w0.z);
    alongL.rotation.set(0, pad.yaw, 0);
    alongL.scale.set(ARM + THICK, 1, THICK);

    const alongW = legs[c * 2 + 1];
    const w1 = toWorld(sx * (halfL + OFF + THICK * 0.5), sz * (halfW + OFF + (THICK - ARM) * 0.5));
    alongW.position.set(w1.x, Y_FLUSH, w1.z);
    alongW.rotation.set(0, pad.yaw, 0);
    alongW.scale.set(THICK, 1, ARM + THICK);
  }
  g.visible = true;
}
