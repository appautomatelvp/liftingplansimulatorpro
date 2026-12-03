// @purpose: Vẽ mặt sàn lưới kỹ thuật siêu sắc nét bằng shader fwidth (mờ dần về chân trời, tự đổi màu theo Dark Studio / Light CAD) kèm lớp bóng tiếp xúc mềm dưới đáy kiện hàng

export const TECH_GRID_THEMES = {
  dark: {
    cellColor: 0x353b45,
    sectionColor: 0x626b7a,
    axisColor: 0xe5b822,
    opacity: 0.72,
    floorColor: 0x1a1e25,
    shadowOpacity: 0.58
  },
  light: {
    cellColor: 0xcbd5e1,
    sectionColor: 0x64748b,
    axisColor: 0x334155,
    opacity: 0.66,
    floorColor: 0xe8edf3,
    shadowOpacity: 0.24
  },
  quay: {
    cellColor: 0x334155,
    sectionColor: 0x64748b,
    axisColor: 0x38bdf8,
    opacity: 0.44,
    floorColor: null,
    shadowOpacity: 0.20
  }
};

const GRID_VERTEX_SHADER = `
  varying vec2 vWorldXZ;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldXZ = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const GRID_FRAGMENT_SHADER = `
  uniform float uCellSize;
  uniform float uSectionSize;
  uniform float uFadeStart;
  uniform float uFadeEnd;
  uniform float uOpacity;
  uniform vec3 uCellColor;
  uniform vec3 uSectionColor;
  uniform vec3 uAxisColor;
  varying vec2 vWorldXZ;

  float gridLine(vec2 coord, float stepSize, float thickness) {
    vec2 r = coord / stepSize;
    vec2 fw = max(fwidth(r), vec2(0.0001));
    vec2 g = abs(fract(r - 0.5) - 0.5) / fw;
    float d = min(g.x, g.y) + 1.0 - thickness;
    return 1.0 - clamp(d, 0.0, 1.0);
  }

  float axisLine(vec2 coord, float thickness) {
    vec2 fw = max(fwidth(coord), vec2(0.0001));
    vec2 a = abs(coord) / fw + 1.0 - thickness;
    return 1.0 - clamp(min(a.x, a.y), 0.0, 1.0);
  }

  void main() {
    float gMinor = gridLine(vWorldXZ, uCellSize, 0.75);
    float gMajor = gridLine(vWorldXZ, uSectionSize, 1.15);
    float gAxis  = axisLine(vWorldXZ, 1.35);

    float dist = length(vWorldXZ);
    float fade = 1.0 - smoothstep(uFadeStart, uFadeEnd, dist);
    if (fade <= 0.001) discard;

    vec3 col = mix(uCellColor, uSectionColor, gMajor);
    col = mix(col, uAxisColor, gAxis * 0.85);
    float lineAlpha = max(max(gMinor * 0.45, gMajor * 0.88), gAxis * 0.95);
    float finalAlpha = lineAlpha * fade * uOpacity;
    if (finalAlpha <= 0.004) discard;
    gl_FragColor = vec4(col, finalAlpha);
  }
`;

/**
 * Creates a crisp fwidth anti-aliased engineering grid plane with circular radial fade.
 */
export function createTechGridFloor(THREE, options = {}) {
  const size = Number(options.size) || 180;
  const geo = new THREE.PlaneGeometry(size, size);
  geo.rotateX(-Math.PI / 2);

  const initTheme = TECH_GRID_THEMES[options.theme] || TECH_GRID_THEMES.quay;
  const mat = new THREE.ShaderMaterial({
    vertexShader: GRID_VERTEX_SHADER,
    fragmentShader: GRID_FRAGMENT_SHADER,
    uniforms: {
      uCellSize: { value: Number(options.cellSize) || 1.0 },
      uSectionSize: { value: Number(options.sectionSize) || 5.0 },
      uFadeStart: { value: Number(options.fadeStart) || 28.0 },
      uFadeEnd: { value: Number(options.fadeEnd) || 74.0 },
      uOpacity: { value: initTheme.opacity },
      uCellColor: { value: new THREE.Color(initTheme.cellColor) },
      uSectionColor: { value: new THREE.Color(initTheme.sectionColor) },
      uAxisColor: { value: new THREE.Color(initTheme.axisColor) }
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'TechGridFloorMesh';
  mesh.renderOrder = 2;
  mesh.userData.noShadow = true;

  // Real GPU directional shadow catcher plane so every 3D object casts geometrically exact shadows on all themes
  const shadowCatcherMat = new THREE.ShadowMaterial({
    color: 0x000000,
    opacity: initTheme.shadowOpacity ?? 0.22,
    depthWrite: false
  });
  const shadowCatcher = new THREE.Mesh(geo, shadowCatcherMat);
  shadowCatcher.name = 'TechGridShadowCatcher';
  shadowCatcher.position.y = -0.003;
  shadowCatcher.receiveShadow = true;
  shadowCatcher.renderOrder = 1;
  shadowCatcher.userData.noShadow = true;

  const group = new THREE.Group();
  group.name = 'TechGridFloorGroup';
  group.position.y = 0.008;
  group.add(shadowCatcher, mesh);

  let studioDarkMat = null;
  let studioLightMat = null;
  let currentTheme = options.theme || 'quay';

  const setTheme = (themeKey) => {
    const key = TECH_GRID_THEMES[themeKey] ? themeKey : 'quay';
    const t = TECH_GRID_THEMES[key];
    currentTheme = key;
    mat.uniforms.uCellColor.value.setHex(t.cellColor);
    mat.uniforms.uSectionColor.value.setHex(t.sectionColor);
    mat.uniforms.uAxisColor.value.setHex(t.axisColor);
    mat.uniforms.uOpacity.value = t.opacity;
    shadowCatcherMat.opacity = t.shadowOpacity ?? 0.22;
    return key;
  };

  const syncWithPreset = (presetId, floorMesh, quayMaterial, applyFadeFn) => {
    const themeKey = presetId === 'dark_studio' ? 'dark' : (presetId === 'print_plan' ? 'light' : 'quay');
    setTheme(themeKey);
    if (!floorMesh) return themeKey;
    if (themeKey === 'dark') {
      if (!studioDarkMat) {
        studioDarkMat = new THREE.MeshStandardMaterial({
          color: TECH_GRID_THEMES.dark.floorColor, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.22
        });
      }
      floorMesh.material = studioDarkMat;
    } else if (themeKey === 'light') {
      if (!studioLightMat) {
        studioLightMat = new THREE.MeshStandardMaterial({
          color: TECH_GRID_THEMES.light.floorColor, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.28
        });
      }
      floorMesh.material = studioLightMat;
    } else if (quayMaterial) {
      floorMesh.material = quayMaterial;
    }
    if (typeof applyFadeFn === 'function' && floorMesh.material) {
      applyFadeFn(floorMesh.material, 130, 490);
    }
    // Single shadow receiver on flat tech grid prevents double-darkened shadow frustum square
    floorMesh.receiveShadow = !shadowCatcher.visible;
    return themeKey;
  };

  return {
    group,
    mesh,
    shadowCatcher,
    material: mat,
    getTheme: () => currentTheme,
    setTheme,
    syncWithPreset,
    dispose() {
      geo.dispose();
      mat.dispose();
      shadowCatcherMat.dispose();
      if (studioDarkMat) studioDarkMat.dispose();
      if (studioLightMat) studioLightMat.dispose();
    }
  };
}

function buildSoftShadowTexture(THREE) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const cvs = document.createElement('canvas');
  cvs.width = 256;
  cvs.height = 256;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;
  // Soft rectangular contact AO footprint (matches cargo base without oval bulge on sides)
  ctx.clearRect(0, 0, 256, 256);
  const steps = 18;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const pad = 8 + t * 28;
    const w = 256 - pad * 2;
    const h = 256 - pad * 2;
    const r = 18 * (1 - t * 0.55);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.045 + t * 0.032).toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(pad, pad, w, h, r) : ctx.rect(pad, pad, w, h);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Subtle ground-contact ambient occlusion directly beneath cargo base; fades rapidly on lift
 * so the real directional GPU shadow carries full geometric fidelity in the air.
 */
export function createSoftContactShadowPlane(THREE) {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const tex = buildSoftShadowTexture(THREE);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    map: tex,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'CargoSoftContactShadow';
  mesh.position.y = 0.011;
  mesh.renderOrder = 2;
  mesh.userData.noShadow = true;

  const update = ({ x = 0, z = 0, bottomY = 0, lengthM = 6, widthM = 2.5, yawRad = 0, theme = 'quay' } = {}) => {
    const h = Math.max(0, Number(bottomY) || 0);
    const spread = 1.0 + Math.min(0.22, h * 0.045);
    const baseOp = theme === 'dark' ? 0.34 : (theme === 'light' ? 0.16 : 0.20);
    const opacity = baseOp * Math.exp(-h * 0.95);

    mesh.position.set(Number(x) || 0, 0.011, Number(z) || 0);
    mesh.rotation.y = Number(yawRad) || 0;
    mesh.scale.set(
      Math.max(1.0, (Number(lengthM) || 4) * 1.06 * spread),
      1,
      Math.max(1.0, (Number(widthM) || 2.4) * 1.08 * spread)
    );
    mat.opacity = opacity;
    mesh.visible = opacity > 0.015;
    return opacity;
  };

  return {
    mesh,
    material: mat,
    update,
    dispose() {
      geo.dispose();
      if (tex) tex.dispose();
      mat.dispose();
    }
  };
}
