// @purpose: Đổ bóng Mặt trời 2048x2048 bám sát cụm thực thể hoạt động (26-32m) kèm khóa bước Texel-Snapping chống rung răng cưa cáp Ø24mm/ma ní/gân sóng công & tinh chỉnh hốc tối tiếp xúc GTAO/SSAO gầm xe/lốp đôi

const DEFAULT_SUN_OFFSET = [22, 36, -16];

function clampNum(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Computes tight active shadow bounding sphere (center + radius clamped to [26, 32] m)
 * tightly enveloping Active Cargo + Transport Rig A/B + Spreader/Hook so 2048x2048
 * texels concentrate at ~25-31 mm/texel across the active lifting stage.
 */
export function computeTightFocusActiveBounds(THREE, {
  scene = null,
  phy = null,
  state = null,
  minRadiusM = 26,
  maxRadiusM = 32
} = {}) {
  let minX = Infinity, maxX = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  let centerY = 1.6;

  const includePt = (x, z, padM = 0) => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    if (x - padM < minX) minX = x - padM;
    if (x + padM > maxX) maxX = x + padM;
    if (z - padM < minZ) minZ = z - padM;
    if (z + padM > maxZ) maxZ = z + padM;
  };

  const cargoSpan = Math.max(3.5, Math.hypot(Number(state?.L) || 6, Number(state?.W) || 2.5) * 0.55);
  if (phy?.cargoPos) {
    includePt(phy.cargoPos.x, phy.cargoPos.z, cargoSpan);
    if (Number.isFinite(phy.cargoPos.y)) centerY = clampNum(phy.cargoPos.y * 0.45, 0.8, 7.5);
  } else {
    includePt(0, 0, cargoSpan);
  }

  if (phy?.hookPos) {
    includePt(phy.hookPos.x, phy.hookPos.z, 3.0);
  }

  const fleet = scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
  if (fleet?.visible && Array.isArray(fleet.children) && fleet.children.length > 0) {
    for (let i = 0; i < fleet.children.length; i++) {
      const rig = fleet.children[i];
      if (!rig?.visible || !rig.position) continue;
      includePt(rig.position.x, rig.position.z, 9.5);
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
    minX = -14; maxX = 14; minZ = -14; maxZ = 14;
  }

  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const rawSpan = Math.max((maxX - minX) * 0.5, (maxZ - minZ) * 0.5);
  const radiusM = Math.round(clampNum(rawSpan + 3.5, minRadiusM, maxRadiusM) * 2) * 0.5;

  return {
    center: THREE ? new THREE.Vector3(cx, centerY, cz) : { x: cx, y: centerY, z: cz },
    radiusM
  };
}

/**
 * Builds an orthonormal light-space basis (right, up, forward) for a directional sun vector
 * and snaps the focus center in light-view XY to exact integer multiples of worldUnitsPerTexel.
 * Eliminates 100% of sub-texel shadow edge shimmering when orbiting/panning the camera!
 */
export function snapSunShadowFrustumToTexels(THREE, sunLight, focusCenter, {
  radiusM = 28,
  shadowMapSize = 2048
} = {}) {
  if (!THREE || !sunLight?.shadow?.camera || !focusCenter) return null;

  const isSw = Boolean(sunLight.userData?.isSoftwareShadow);
  const effMapSize = isSw ? (sunLight.shadow.mapSize?.x || 512) : Math.max(1024, Number(shadowMapSize) || 2048);
  if (sunLight.shadow.mapSize.x !== effMapSize || sunLight.shadow.mapSize.y !== effMapSize) {
    sunLight.shadow.mapSize.set(effMapSize, effMapSize);
    if (sunLight.shadow.map) {
      sunLight.shadow.map.dispose();
      sunLight.shadow.map = null;
    }
  }

  // Preserve sunLight's current directional offset vector (from target -> sunLight)
  if (!sunLight.userData._sunDirOffset) {
    sunLight.userData._sunDirOffset = new THREE.Vector3().subVectors(
      sunLight.position,
      sunLight.target?.position || new THREE.Vector3()
    );
    if (sunLight.userData._sunDirOffset.lengthSq() < 1) {
      sunLight.userData._sunDirOffset.set(...DEFAULT_SUN_OFFSET);
    }
  }
  const curOffset = new THREE.Vector3().subVectors(sunLight.position, sunLight.target.position);
  if (curOffset.lengthSq() > 4) sunLight.userData._sunDirOffset.copy(curOffset);
  const sunOffset = sunLight.userData._sunDirOffset;

  // Orthonormal light-view axes: forward = normalize(target - sun)
  const forward = sunOffset.clone().negate().normalize();
  const worldUp = Math.abs(forward.y) > 0.96 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(forward, worldUp).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();

  const effRadius = clampNum(Number(radiusM) || 28, 18, 42);
  const worldUnitsPerTexel = (2 * effRadius) / effMapSize;

  const focusVec = focusCenter.isVector3
    ? focusCenter
    : new THREE.Vector3(Number(focusCenter.x) || 0, Number(focusCenter.y) || 0, Number(focusCenter.z) || 0);

  const lx = focusVec.dot(right);
  const ly = focusVec.dot(up);
  const lz = focusVec.dot(forward);

  const lxSnapped = Math.round(lx / worldUnitsPerTexel) * worldUnitsPerTexel;
  const lySnapped = Math.round(ly / worldUnitsPerTexel) * worldUnitsPerTexel;
  const lzSnapped = Math.round(lz / worldUnitsPerTexel) * worldUnitsPerTexel;

  const snappedTarget = new THREE.Vector3()
    .addScaledVector(right, lxSnapped)
    .addScaledVector(up, lySnapped)
    .addScaledVector(forward, lzSnapped);

  sunLight.target.position.copy(snappedTarget);
  sunLight.position.copy(snappedTarget).add(sunOffset);

  const cam = sunLight.shadow.camera;
  const sizeChanged = Math.abs((cam.right || 0) - effRadius) > 0.01;
  cam.left = -effRadius;
  cam.right = effRadius;
  cam.top = effRadius;
  cam.bottom = -effRadius;
  cam.near = 1.0;
  cam.far = Math.max(135, sunOffset.length() + effRadius * 2.2);

  // Tight bias tuning prevents Peter-Panning gap under dual tires, shackles & dunnage without surface acne
  sunLight.shadow.bias = -0.00018;
  sunLight.shadow.normalBias = 0.016;
  sunLight.shadow.radius = 1.55;

  sunLight.target.updateMatrixWorld(true);
  sunLight.updateMatrixWorld(true);
  if (sizeChanged || !sunLight.userData._projInit) {
    cam.updateProjectionMatrix();
    sunLight.userData._projInit = true;
  }

  return {
    snappedTarget,
    radiusM: effRadius,
    shadowMapSize: effMapSize,
    worldUnitsPerTexel,
    lightSpaceSnapResidualM: Math.hypot(
      (lxSnapped % worldUnitsPerTexel + worldUnitsPerTexel) % worldUnitsPerTexel,
      (lySnapped % worldUnitsPerTexel + worldUnitsPerTexel) % worldUnitsPerTexel
    )
  };
}

/**
 * Updates tight-focus texel-snapped directional shadows around the active lifting entities.
 */
export function updateTightFocusSunShadows(THREE, { envManager, scene, phy, state, shadowMapSize = 2048 } = {}) {
  const sunLight = envManager?.sunLight;
  if (!THREE || !sunLight) return null;
  const bounds = computeTightFocusActiveBounds(THREE, { scene, phy, state, minRadiusM: 26, maxRadiusM: 32 });
  return snapSunShadowFrustumToTexels(THREE, sunLight, bounds.center, {
    radiusM: bounds.radiusM,
    shadowMapSize
  });
}

/**
 * Calibrates GTAOPass / SSAOPass for deep realistic contact pockets beneath trailer bogies,
 * twin-tire gaps (~45mm), shackle-in-padeye joints, and timber dunnage blocks.
 */
export function configureIndustrialGtaoPass(aoPass, {
  width = 1920,
  height = 1080,
  aoScale = 0.65,
  temporalHalfRate = false
} = {}) {
  if (!aoPass) return null;
  const scale = clampNum(Number(aoScale) || 0.65, 0.45, 1.0);
  const aoW = Math.max(64, Math.round((Number(width) || 1920) * scale));
  const aoH = Math.max(64, Math.round((Number(height) || 1080) * scale));
  const fastSamples = scale <= 0.52 ? 7 : 10;

  if ('blendIntensity' in aoPass) aoPass.blendIntensity = 0.58;
  if (typeof aoPass.updateGtaoMaterial === 'function') {
    aoPass.updateGtaoMaterial({ radius: 1.35, distanceExponent: 1.45, thickness: 0.92, scale: 1.12, samples: fastSamples, distanceFallOff: 0.88 });
  }
  if (typeof aoPass.updatePdMaterial === 'function') {
    aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2.0, normalPhi: 3.0, radius: 5, rings: scale <= 0.52 ? 1 : 2, samples: scale <= 0.52 ? 6 : 8 });
  }
  if ('kernelRadius' in aoPass) { aoPass.kernelRadius = 1.25; aoPass.minDistance = 0.004; aoPass.maxDistance = 0.16; }
  if (typeof aoPass.setSize === 'function') aoPass.setSize(aoW, aoH);

  // Console-grade 30Hz G-Buffer/AO refresh + 60Hz full-rate blend on iGPU: cuts 250k-tri 2nd geometry pass in half!
  if (temporalHalfRate && !aoPass._temporalWrapped && typeof aoPass.render === 'function' && aoPass.copyMaterial && aoPass.blendMaterial && aoPass.pdRenderTarget) {
    const origRender = aoPass.render.bind(aoPass);
    let aoTick = 0;
    aoPass._temporalWrapped = true;
    aoPass.render = function temporalGtaoRender(renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
      aoTick += 1;
      if (aoTick <= 3 || (aoTick & 1) === 0 || aoPass._forceFullBake) {
        aoPass._forceFullBake = false;
        return origRender(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
      }
      this.copyMaterial.uniforms.tDiffuse.value = readBuffer.texture;
      this.copyMaterial.blending = 0; // THREE.NoBlending
      this.renderPass(renderer, this.copyMaterial, this.renderToScreen ? null : writeBuffer);
      this.blendMaterial.uniforms.intensity.value = this.blendIntensity;
      this.blendMaterial.uniforms.tDiffuse.value = this.pdRenderTarget.texture;
      this.renderPass(renderer, this.blendMaterial, this.renderToScreen ? null : writeBuffer);
    };
  }
  return { aoWidth: aoW, aoHeight: aoH, aoScale: scale, blendIntensity: aoPass.blendIntensity ?? 0.58 };
}
