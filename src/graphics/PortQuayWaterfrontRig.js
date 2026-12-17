// @purpose: Dựng mép cầu cảng giật cấp Z=-34.0m (tường chắn bê tông + đệm cao su tàu, 0 cọc bích) & mặt nước sông/biển gợn sóng thật tại Y=-2.35m
export const QUAY_WATERFRONT_EDGE_Z = -34.0;
export const WATER_LEVEL_Y = -2.35;

const WATER_VERTEX_SHADER = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uWallZ;
  uniform vec3 uSunDir;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uFogColor;
  varying vec3 vWorldPos;

  float wHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float wNoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float waveH(vec2 xz, float t) {
    float h = 0.0;
    h += sin(xz.x * 0.34 + xz.y * 0.21 + t * 1.15) * 0.045;
    h += sin(xz.x * -0.19 + xz.y * 0.52 + t * 1.48) * 0.032;
    h += (wNoise(xz * 0.42 + vec2(t * 0.22, -t * 0.14)) - 0.5) * 0.075;
    h += (wNoise(xz * 1.35 + vec2(-t * 0.35, t * 0.28)) - 0.5) * 0.028;
    return h;
  }
  void main() {
    float eps = 0.18;
    float hC = waveH(vWorldPos.xz, uTime);
    float hX = waveH(vWorldPos.xz + vec2(eps, 0.0), uTime);
    float hZ = waveH(vWorldPos.xz + vec2(0.0, eps), uTime);
    vec3 N = normalize(vec3(hC - hX, eps * 1.35, hC - hZ));
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = 0.04 + 0.96 * pow(1.0 - ndv, 4.2);

    float distShore = max(0.0, uWallZ - vWorldPos.z);
    float deepT = smoothstep(0.0, 38.0, distShore);
    vec3 shallowCol = vec3(0.075, 0.215, 0.255);
    vec3 deepCol = vec3(0.032, 0.105, 0.165);
    vec3 waterBody = mix(shallowCol, deepCol, deepT);

    vec3 R = reflect(-V, N);
    vec3 skyRef = mix(uSkyHorizon, uSkyZenith, clamp(R.y * 1.25, 0.0, 1.0));
    vec3 col = mix(waterBody, skyRef, clamp(fresnel * 0.88, 0.0, 0.92));

    vec3 H = normalize(uSunDir + V);
    float spec = pow(max(dot(N, H), 0.0), 140.0) * 0.95;
    col += vec3(1.0, 0.96, 0.88) * spec;

    // Gentle foam lapping along the concrete seawall face
    float foamNoise = wNoise(vWorldPos.xz * vec2(0.65, 1.8) + vec2(uTime * 0.24, sin(uTime * 0.7) * 0.3));
    float foamBand = (1.0 - smoothstep(0.15, 1.45, distShore)) * smoothstep(0.32, 0.78, foamNoise + 0.28 * (1.0 - smoothstep(0.0, 0.55, distShore)));
    col = mix(col, vec3(0.76, 0.82, 0.85), clamp(foamBand * 0.65, 0.0, 0.75));

    float distCam = length(cameraPosition - vWorldPos);
    float fogT = smoothstep(140.0, 480.0, distCam);
    col = mix(col, uFogColor, fogT * 0.85);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createPortQuayWaterfrontRig(THREE) {
  const group = new THREE.Group();
  group.name = 'PortQuayWaterfrontRig';
  group.userData = { excludeFromGtao: true, noCADEdge: true };

  // 1. Concrete quay edge curb + safety yellow edge fascia (Z = -34.0, NO bollards)
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x6f7782, roughness: 0.88, metalness: 0.02 });
  const curbMesh = new THREE.Mesh(new THREE.BoxGeometry(560, 0.14, 0.54), curbMat);
  curbMesh.name = 'QuayCopingCurb';
  curbMesh.position.set(0, 0.05, QUAY_WATERFRONT_EDGE_Z - 0.10);
  curbMesh.receiveShadow = true;

  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xd49a2a, roughness: 0.78, metalness: 0.04 });
  const fasciaMesh = new THREE.Mesh(new THREE.BoxGeometry(560, 0.09, 0.12), fasciaMat);
  fasciaMesh.name = 'QuayHazardFascia';
  fasciaMesh.position.set(0, 0.075, QUAY_WATERFRONT_EDGE_Z - 0.34);

  // 2. Stepped vertical concrete seawall dropping below water level (-3.80m) + wet tidal apron
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x525a64, roughness: 0.92, metalness: 0.02 });
  const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(560, 3.88, 0.68), wallMat);
  wallMesh.name = 'QuaySeawallFace';
  wallMesh.position.set(0, -1.94, QUAY_WATERFRONT_EDGE_Z - 0.04);
  wallMesh.receiveShadow = true;

  const tidalMat = new THREE.MeshStandardMaterial({ color: 0x2f3b3b, roughness: 0.68, metalness: 0.05 });
  const tidalMesh = new THREE.Mesh(new THREE.BoxGeometry(560, 0.78, 0.72), tidalMat);
  tidalMesh.name = 'QuaySeawallTidalBand';
  tidalMesh.position.set(0, WATER_LEVEL_Y + 0.10, QUAY_WATERFRONT_EDGE_Z - 0.05);

  // 3. Cylindrical rubber quay fenders bolted along the vertical seawall face (1 InstancedMesh draw call)
  const fenderGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.45, 12);
  const fenderMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.86, metalness: 0.04 });
  const fenderXs = [];
  for (let x = -150; x <= 150; x += 15) fenderXs.push(x);
  const instFenders = new THREE.InstancedMesh(fenderGeo, fenderMat, fenderXs.length);
  instFenders.name = 'QuaySeawallRubberFenders';
  const dummy = new THREE.Object3D();
  fenderXs.forEach((x, idx) => {
    dummy.position.set(x, -1.05, QUAY_WATERFRONT_EDGE_Z - 0.50);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    instFenders.setMatrixAt(idx, dummy.matrix);
  });
  instFenders.instanceMatrix.needsUpdate = true;

  // 4. Recessed animated maritime water surface (Y = -2.35 m, clearly lower than quay Y = 0)
  const waterGeo = new THREE.PlaneGeometry(1120, 540, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  const waterUniforms = {
    uTime: { value: 0 },
    uWallZ: { value: QUAY_WATERFRONT_EDGE_Z },
    uSunDir: { value: new THREE.Vector3(0.45, 0.58, 0.68).normalize() },
    uSkyHorizon: { value: new THREE.Color(0xc4d4e4) },
    uSkyZenith: { value: new THREE.Color(0x5b82ab) },
    uFogColor: { value: new THREE.Color(0xc9d7e3) }
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.name = 'PortSeaWaterSurface';
  waterMesh.position.set(0, WATER_LEVEL_Y, QUAY_WATERFRONT_EDGE_Z - 269.9);
  waterMesh.renderOrder = 0;

  group.add(curbMesh, fasciaMesh, wallMesh, tidalMesh, instFenders, waterMesh);

  const syncVisibility = ({ presetId = 'industrial_daylight', sceneId = 'studio', is2dCad = false, groundId = 'flat', floorMaterial = null } = {}) => {
    const hide = presetId === 'dark_studio' || presetId === 'print_plan' || sceneId === 'sheet' || Boolean(is2dCad) || groundId === 'rough';
    group.visible = !hide;
    if (floorMaterial?.userData?.quayUniforms?.uWaterfrontEdgeZ) {
      floorMaterial.userData.quayUniforms.uWaterfrontEdgeZ.value = hide ? -99999.0 : QUAY_WATERFRONT_EDGE_Z;
    }
    return group.visible;
  };

  const update = (elapsedSec = 0) => {
    if (group.visible) waterUniforms.uTime.value = Number(elapsedSec) || 0;
  };

  return {
    group,
    waterMesh,
    wallMesh,
    waterLevelY: WATER_LEVEL_Y,
    waterfrontEdgeZ: QUAY_WATERFRONT_EDGE_Z,
    syncVisibility,
    update,
    dispose() {
      [curbMesh, fasciaMesh, wallMesh, tidalMesh, instFenders, waterMesh].forEach((m) => {
        m.geometry?.dispose?.();
        m.material?.dispose?.();
      });
    }
  };
}
