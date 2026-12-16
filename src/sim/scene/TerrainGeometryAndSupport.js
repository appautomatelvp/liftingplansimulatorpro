// @purpose: Dựng hình học mặt sàn tròn, địa hình gồ ghề/đất đầm, cao độ & pháp tuyến bề mặt đỡ tách từ scene.js

export function groundSurfaceY(x, z, state) {
  if (state.groundId === 'soil') {
    return 0.05 * Math.sin(x * 0.42) * Math.cos(z * 0.36) + 0.02 * Math.sin((x + z) * 0.9);
  }
  if (state.groundId === 'rough') {
    return 0.22 * Math.sin(x * 0.72 + 0.4) * Math.cos(z * 0.64)
      + 0.11 * Math.sin(x * 1.55 + z * 1.2)
      + 0.05 * Math.cos(z * 2.1);
  }
  return 0;
}

export function createCircularGroundGeometry(radius = 460, groundId = 'flat', deps) {
  const { THREE, state } = deps;
  if (groundId === 'flat') {
    const geo = new THREE.CircleGeometry(radius, 128);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    if (uv) {
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, pos.getX(i) / 180 + 0.5, pos.getZ(i) / 180 + 0.5);
      }
      uv.needsUpdate = true;
      geo.setAttribute('uv2', uv);
    }
    return geo;
  }

  // Circular polar-ring heightfield so soil/rough terrain has zero square corners
  const angularSegs = 72;
  const ringRadii = [0];
  const innerRings = 28;
  const innerRadius = 70;
  for (let i = 1; i <= innerRings; i++) {
    ringRadii.push((i / innerRings) * innerRadius);
  }
  const outerRings = 14;
  for (let j = 1; j <= outerRings; j++) {
    const f = j / outerRings;
    ringRadii.push(innerRadius + Math.pow(f, 1.55) * (radius - innerRadius));
  }

  const positions = [0, groundSurfaceY(0, 0, state), 0];
  const uvs = [0.5, 0.5];
  const indices = [];

  for (let rIdx = 1; rIdx < ringRadii.length; rIdx++) {
    const r = ringRadii[rIdx];
    const horizonAtten = r <= 95 ? 1 : Math.max(0, 1 - (r - 95) / 110);
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const theta = (aIdx / angularSegs) * Math.PI * 2;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = groundSurfaceY(x, z, state) * horizonAtten;
      positions.push(x, y, z);
      uvs.push(x / 180 + 0.5, z / 180 + 0.5);
    }
  }

  for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
    const next = (aIdx + 1) % angularSegs;
    indices.push(0, 1 + next, 1 + aIdx);
  }
  for (let rIdx = 1; rIdx < ringRadii.length - 1; rIdx++) {
    const ringStart = 1 + (rIdx - 1) * angularSegs;
    const nextRingStart = ringStart + angularSegs;
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const next = (aIdx + 1) % angularSegs;
      const a = ringStart + aIdx;
      const b = ringStart + next;
      const c = nextRingStart + aIdx;
      const d = nextRingStart + next;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function supportY(x, z, deps) {
  const { state, dunnageGroup, GFX } = deps;
  const base = groundSurfaceY(x, z, state);
  const deckY = GFX?.getTransportDeckSupportY?.(x, z, state) || 0;
  if (deckY > base) return deckY;
  if (dunnageGroup && GFX && GFX.evaluateDunnageSupportSurface) {
    return GFX.evaluateDunnageSupportSurface(x, z, dunnageGroup, base).y;
  }
  return base;
}

// Unit normal for the height-field used by the contact solver. Using the
// terrain/dunnage normal lets a load settle and slide on a slope realistically.
export function supportNormal(x, z, deps) {
  const { THREE, state, dunnageGroup, GFX } = deps;
  const deckY = GFX?.getTransportDeckSupportY?.(x, z, state) || 0;
  if (deckY > groundSurfaceY(x, z, state)) {
    return new THREE.Vector3(0, 1, 0);
  }
  if (dunnageGroup && GFX && GFX.evaluateDunnageSupportSurface) {
    const surf = GFX.evaluateDunnageSupportSurface(x, z, dunnageGroup, groundSurfaceY(x, z, state));
    if (surf && surf.normal) return new THREE.Vector3(surf.normal.x, surf.normal.y, surf.normal.z).normalize();
  }
  let dx = 0;
  let dz = 0;
  if (state.groundId === 'soil') {
    dx = 0.05 * 0.42 * Math.cos(x * 0.42) * Math.cos(z * 0.36)
      + 0.02 * 0.9 * Math.cos((x + z) * 0.9);
    dz = -0.05 * 0.36 * Math.sin(x * 0.42) * Math.sin(z * 0.36)
      + 0.02 * 0.9 * Math.cos((x + z) * 0.9);
  } else if (state.groundId === 'rough') {
    dx = 0.22 * 0.72 * Math.cos(x * 0.72 + 0.4) * Math.cos(z * 0.64)
      + 0.11 * 1.55 * Math.cos(x * 1.55 + z * 1.2);
    dz = -0.22 * 0.64 * Math.sin(x * 0.72 + 0.4) * Math.sin(z * 0.64)
      + 0.11 * 1.2 * Math.cos(x * 1.55 + z * 1.2)
      - 0.05 * 2.1 * Math.sin(z * 2.1);
  }
  return new THREE.Vector3(-dx, 1, -dz).normalize();
}

export function boxCorners(L, W, H, THREE) {
  const pts = [];
  [-1, 1].forEach(sx => [-1, 1].forEach(sy => [-1, 1].forEach(sz => {
    pts.push(new THREE.Vector3(sx * L / 2, sy * H / 2, sz * W / 2));
  })));
  return pts;
}
