// @purpose: Vẽ mặt sàn lưới kỹ thuật fwidth (hạ <= 0.10 ở 3D thực tế tôn vinh bê tông cảng PBR, hiện rõ 0.64 ở Light Blueprint / 2D CAD / Thước đo) kèm lớp bóng tiếp xúc mềm dưới đáy kiện hàng
import { resolveTechGrid3DOpacity, TECH_GRID_3D_REALISTIC_OPACITY } from './PortQuayPbrGroundBuilder.js';

export const TECH_GRID_THEMES = {
  dark: { cellColor: 0x353b45, sectionColor: 0x626b7a, axisColor: 0xe5b822, opacity: 0.10, floorColor: 0x1a1e25, shadowOpacity: 0.58 },
  light: { cellColor: 0xcbd5e1, sectionColor: 0x64748b, axisColor: 0x334155, opacity: 0.64, floorColor: 0xe8edf3, shadowOpacity: 0.38 },
  quay: { cellColor: 0x475569, sectionColor: 0x64748b, axisColor: 0x64748b, opacity: TECH_GRID_3D_REALISTIC_OPACITY, floorColor: null, shadowOpacity: 0.42 }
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
  uniform float uWaterfrontEdgeZ;
  uniform vec3 uCellColor;
  uniform vec3 uSectionColor;
  uniform vec3 uAxisColor;
  varying vec2 vWorldXZ;

  float gridLine(vec2 coord, float stepSize, float thickness) {
    vec2 r = coord / stepSize;
    vec2 fw = max(fwidth(r), vec2(0.0001));
    vec2 g = abs(fract(r - 0.5) - 0.5) / fw;
    return 1.0 - clamp(min(g.x, g.y) + 1.0 - thickness, 0.0, 1.0);
  }

  float axisLine(vec2 coord, float thickness) {
    vec2 fw = max(fwidth(coord), vec2(0.0001));
    vec2 a = abs(coord) / fw + 1.0 - thickness;
    return 1.0 - clamp(min(a.x, a.y), 0.0, 1.0);
  }

  void main() {
    if (vWorldXZ.y < uWaterfrontEdgeZ) discard;
    float gMinor = gridLine(vWorldXZ, uCellSize, 0.60);
    float gMajor = gridLine(vWorldXZ, uSectionSize, 0.92);
    float gAxis  = axisLine(vWorldXZ, 1.05);
    float fade = 1.0 - smoothstep(uFadeStart, uFadeEnd, length(vWorldXZ));
    if (fade <= 0.001) discard;
    vec3 col = mix(mix(uCellColor, uSectionColor, gMajor), uAxisColor, gAxis * 0.72);
    float finalAlpha = max(max(gMinor * 0.40, gMajor * 0.82), gAxis * 0.85) * fade * uOpacity;
    if (finalAlpha <= 0.003) discard;
    gl_FragColor = vec4(col, finalAlpha);
  }
`;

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
      uFadeStart: { value: Number(options.fadeStart) || 22.0 },
      uFadeEnd: { value: Number(options.fadeEnd) || 62.0 },
      uOpacity: { value: initTheme.opacity },
      uWaterfrontEdgeZ: { value: (options.theme || 'quay') === 'quay' ? -34.0 : -99999.0 },
      uCellColor: { value: new THREE.Color(initTheme.cellColor) },
      uSectionColor: { value: new THREE.Color(initTheme.sectionColor) },
      uAxisColor: { value: new THREE.Color(initTheme.axisColor) }
    },
    transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'TechGridFloorMesh';
  mesh.renderOrder = 2;
  mesh.userData.noShadow = true;

  const shadowCatcherMat = new THREE.ShadowMaterial({ color: 0x000000, opacity: initTheme.shadowOpacity ?? 0.22, depthWrite: false });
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

  let studioDarkMat = null, studioLightMat = null;
  let currentTheme = options.theme || 'quay';
  let overlayState = { is2dCad: false, showRuler: false };

  const applyOverlayOpacity = () => {
    mat.uniforms.uWaterfrontEdgeZ.value = (currentTheme === 'quay' && !overlayState.is2dCad) ? -34.0 : -99999.0;
    mat.uniforms.uOpacity.value = resolveTechGrid3DOpacity({
      themeKey: currentTheme, is2dCad: overlayState.is2dCad, showRuler: overlayState.showRuler
    });
    return mat.uniforms.uOpacity.value;
  };

  const setTheme = (themeKey) => {
    const key = TECH_GRID_THEMES[themeKey] ? themeKey : 'quay';
    const t = TECH_GRID_THEMES[key];
    currentTheme = key;
    mat.uniforms.uCellColor.value.setHex(t.cellColor);
    mat.uniforms.uSectionColor.value.setHex(t.sectionColor);
    mat.uniforms.uAxisColor.value.setHex(t.axisColor);
    applyOverlayOpacity();
    shadowCatcherMat.opacity = t.shadowOpacity ?? 0.22;
    return key;
  };

  const syncOverlayVisibility = ({ is2dCad = false, showRuler = false } = {}) => {
    const bCad = Boolean(is2dCad), bRuler = Boolean(showRuler);
    if (overlayState.is2dCad === bCad && overlayState.showRuler === bRuler) return mat.uniforms.uOpacity.value;
    overlayState = { is2dCad: bCad, showRuler: bRuler };
    return applyOverlayOpacity();
  };

  const syncWithPreset = (presetId, floorMesh, quayMaterial, applyFadeFn) => {
    const themeKey = presetId === 'dark_studio' ? 'dark' : (presetId === 'print_plan' ? 'light' : 'quay');
    setTheme(themeKey);
    if (!floorMesh) return themeKey;
    if (themeKey === 'dark') {
      if (!studioDarkMat) studioDarkMat = new THREE.MeshStandardMaterial({ color: TECH_GRID_THEMES.dark.floorColor, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.22 });
      floorMesh.material = studioDarkMat;
      shadowCatcher.visible = true;
    } else if (themeKey === 'light') {
      if (!studioLightMat) studioLightMat = new THREE.MeshStandardMaterial({ color: TECH_GRID_THEMES.light.floorColor, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.28 });
      floorMesh.material = studioLightMat;
      shadowCatcher.visible = true;
    } else if (quayMaterial) {
      floorMesh.material = quayMaterial;
      // On PBR Concrete Port Quay, let floorMesh receive real directional + wet specular shadows directly
      shadowCatcher.visible = false;
    }
    if (typeof applyFadeFn === 'function' && floorMesh.material) applyFadeFn(floorMesh.material, 110, 240);
    floorMesh.receiveShadow = !shadowCatcher.visible;
    return themeKey;
  };

  return {
    group, mesh, shadowCatcher, material: mat,
    getTheme: () => currentTheme, setTheme, syncOverlayVisibility, syncWithPreset,
    dispose() {
      geo.dispose(); mat.dispose(); shadowCatcherMat.dispose();
      if (studioDarkMat) studioDarkMat.dispose();
      if (studioLightMat) studioLightMat.dispose();
    }
  };
}

function buildSoftShadowTexture(THREE) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const cvs = document.createElement('canvas');
  cvs.width = 256; cvs.height = 256;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 256, 256);
  const steps = 18;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1), pad = 8 + t * 28, w = 256 - pad * 2, r = 18 * (1 - t * 0.55);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.062 + t * 0.044).toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(pad, pad, w, w, r) : ctx.rect(pad, pad, w, w);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftContactShadowPlane(THREE) {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const tex = buildSoftShadowTexture(THREE);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x000000, map: tex, transparent: true, opacity: 0.24, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'CargoSoftContactShadow';
  mesh.position.y = 0.011;
  mesh.renderOrder = 2;
  mesh.userData.noShadow = true;

  const update = ({ x = 0, z = 0, bottomY = 0, lengthM = 6, widthM = 2.5, yawRad = 0, theme = 'quay' } = {}) => {
    const h = Math.max(0, Number(bottomY) || 0);
    const spread = 1.0 + Math.min(0.22, h * 0.045);
    const baseOp = theme === 'dark' ? 0.44 : (theme === 'light' ? 0.28 : 0.36);
    const opacity = baseOp * Math.exp(-h * 0.95);
    mesh.position.set(Number(x) || 0, 0.011, Number(z) || 0);
    mesh.rotation.y = Number(yawRad) || 0;
    mesh.scale.set(Math.max(1.0, (Number(lengthM) || 4) * 1.06 * spread), 1, Math.max(1.0, (Number(widthM) || 2.4) * 1.08 * spread));
    mat.opacity = opacity;
    mesh.visible = opacity > 0.015;
    return opacity;
  };

  return {
    mesh, material: mat, update,
    dispose() { geo.dispose(); if (tex) tex.dispose(); mat.dispose(); }
  };
}
