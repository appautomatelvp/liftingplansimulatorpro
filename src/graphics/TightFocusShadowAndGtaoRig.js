// @purpose: Đổ bóng Mặt trời 2048x2048 bám sát cụm thực thể hoạt động (26-32m) kèm Texel-Snapping & GTAO chống rỗ/chống vòng banding/chống bóng ma 30Hz
import { getActiveTransportFleetRoot } from './TransportRigBuilder.js';

const DEFAULT_SUN_OFFSET = [22, 36, -16];

function clampNum(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function computeTightFocusActiveBounds(THREE, { scene = null, phy = null, state = null, minRadiusM = 26, maxRadiusM = 32 } = {}) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, centerY = 1.6;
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
  } else includePt(0, 0, cargoSpan);
  if (phy?.hookPos) includePt(phy.hookPos.x, phy.hookPos.z, 3.0);
  const fleet = getActiveTransportFleetRoot(scene);
  if (fleet?.visible && Array.isArray(fleet.children) && fleet.children.length > 0) {
    for (let i = 0; i < fleet.children.length; i++) {
      const rig = fleet.children[i];
      if (rig?.visible && rig.position) includePt(rig.position.x, rig.position.z, 9.5);
    }
  }
  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) { minX = -14; maxX = 14; minZ = -14; maxZ = 14; }
  const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
  const rawSpan = Math.max((maxX - minX) * 0.5, (maxZ - minZ) * 0.5);
  const radiusM = Math.round(clampNum(rawSpan + 3.5, minRadiusM, maxRadiusM) * 2) * 0.5;
  return { center: THREE ? new THREE.Vector3(cx, centerY, cz) : { x: cx, y: centerY, z: cz }, radiusM };
}

/** Snaps directional shadow frustum to integer texel increments to prevent edge shimmering. */
export function snapSunShadowFrustumToTexels(THREE, sunLight, focusCenter, { radiusM = 28, shadowMapSize = 2048 } = {}) {
  if (!THREE || !sunLight?.shadow?.camera || !focusCenter) return null;
  const isSw = Boolean(sunLight.userData?.isSoftwareShadow);
  const effMapSize = isSw ? (sunLight.shadow.mapSize?.x || 512) : Math.max(1024, Number(shadowMapSize) || 2048);
  if (sunLight.shadow.mapSize.x !== effMapSize || sunLight.shadow.mapSize.y !== effMapSize) {
    sunLight.shadow.mapSize.set(effMapSize, effMapSize);
    if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
  }
  if (!sunLight.userData._sunDirOffset) {
    sunLight.userData._sunDirOffset = new THREE.Vector3().subVectors(sunLight.position, sunLight.target?.position || new THREE.Vector3());
    if (sunLight.userData._sunDirOffset.lengthSq() < 1) sunLight.userData._sunDirOffset.set(...DEFAULT_SUN_OFFSET);
  }
  const curOffset = new THREE.Vector3().subVectors(sunLight.position, sunLight.target.position);
  if (curOffset.lengthSq() > 4) sunLight.userData._sunDirOffset.copy(curOffset);
  const sunOffset = sunLight.userData._sunDirOffset;
  const forward = sunOffset.clone().negate().normalize();
  const worldUp = Math.abs(forward.y) > 0.96 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(forward, worldUp).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  const effRadius = clampNum(Number(radiusM) || 28, 18, 42);
  const worldUnitsPerTexel = (2 * effRadius) / effMapSize;
  const focusVec = focusCenter.isVector3 ? focusCenter : new THREE.Vector3(Number(focusCenter.x) || 0, Number(focusCenter.y) || 0, Number(focusCenter.z) || 0);
  const lxSnapped = Math.round(focusVec.dot(right) / worldUnitsPerTexel) * worldUnitsPerTexel;
  const lySnapped = Math.round(focusVec.dot(up) / worldUnitsPerTexel) * worldUnitsPerTexel;
  const lzSnapped = Math.round(focusVec.dot(forward) / worldUnitsPerTexel) * worldUnitsPerTexel;
  const snappedTarget = new THREE.Vector3().addScaledVector(right, lxSnapped).addScaledVector(up, lySnapped).addScaledVector(forward, lzSnapped);
  sunLight.target.position.copy(snappedTarget);
  sunLight.position.copy(snappedTarget).add(sunOffset);
  const cam = sunLight.shadow.camera;
  const sizeChanged = Math.abs((cam.right || 0) - effRadius) > 0.01;
  cam.left = -effRadius; cam.right = effRadius; cam.top = effRadius; cam.bottom = -effRadius;
  cam.near = 1.0; cam.far = Math.max(135, sunOffset.length() + effRadius * 2.2);
  sunLight.shadow.bias = -0.00018; sunLight.shadow.normalBias = 0.016; sunLight.shadow.radius = 1.55;
  sunLight.target.updateMatrixWorld(true); sunLight.updateMatrixWorld(true);
  if (sizeChanged || !sunLight.userData._projInit) { cam.updateProjectionMatrix(); sunLight.userData._projInit = true; }
  return {
    snappedTarget, radiusM: effRadius, shadowMapSize: effMapSize, worldUnitsPerTexel,
    lightSpaceSnapResidualM: Math.hypot((lxSnapped % worldUnitsPerTexel + worldUnitsPerTexel) % worldUnitsPerTexel, (lySnapped % worldUnitsPerTexel + worldUnitsPerTexel) % worldUnitsPerTexel)
  };
}

export function syncGtaoActiveClipBox(THREE, aoPass, center, radiusM = 34) {
  if (!aoPass || typeof aoPass.setSceneClipBox !== 'function' || !center) return null;
  const cx = Number(center.x) || 0;
  const cz = Number(center.z) || 0;
  const r = Math.max(34, (Number(radiusM) || 30) + 6);
  const prev = aoPass._lastClipBoxState;
  if (prev && Math.abs(prev.cx - cx) < 0.35 && Math.abs(prev.cz - cz) < 0.35 && Math.abs(prev.r - r) < 0.5) {
    return null;
  }
  aoPass._lastClipBoxState = { cx, cz, r };
  const box = THREE?.Box3 && THREE?.Vector3
    ? new THREE.Box3(new THREE.Vector3(cx - r, -0.45, cz - r), new THREE.Vector3(cx + r, 26.0, cz + r))
    : { min: { x: cx - r, y: -0.45, z: cz - r }, max: { x: cx + r, y: 26.0, z: cz + r } };
  aoPass.setSceneClipBox(box);
  return box;
}

/**
 * Updates tight-focus texel-snapped directional shadows around the active lifting entities.
 */
export function updateTightFocusSunShadows(THREE, { envManager, scene, phy, state, shadowMapSize = 2048, aoPass = null } = {}) {
  const sunLight = envManager?.sunLight;
  if (!THREE || !sunLight) return null;
  const bounds = computeTightFocusActiveBounds(THREE, { scene, phy, state, minRadiusM: 26, maxRadiusM: 32 });
  if (aoPass) syncGtaoActiveClipBox(THREE, aoPass, bounds.center, bounds.radiusM);
  return snapSunShadowFrustumToTexels(THREE, sunLight, bounds.center, {
    radiusM: bounds.radiusM,
    shadowMapSize
  });
}

function snapshotCameraPose(cam) {
  const mw = cam?.matrixWorld?.elements, pm = cam?.projectionMatrix?.elements;
  if (!mw || !pm) return null;
  return { px: mw[12], py: mw[13], pz: mw[14], fx: mw[8], fy: mw[9], fz: mw[10], p5: pm[5] };
}

function didCameraJumpForGtao(cam, prevPose) {
  const pose = snapshotCameraPose(cam);
  if (!pose) return { jumped: false, pose: prevPose };
  if (!prevPose) return { jumped: true, pose };
  const dpSq = (pose.px - prevPose.px) ** 2 + (pose.py - prevPose.py) ** 2 + (pose.pz - prevPose.pz) ** 2;
  const dfSq = (pose.fx - prevPose.fx) ** 2 + (pose.fy - prevPose.fy) ** 2 + (pose.fz - prevPose.fz) ** 2;
  const jumped = dpSq >= 0.0324 || dfSq >= 0.000225 || Math.abs(pose.p5 - prevPose.p5) > 1e-3;
  return { jumped, pose };
}

const GTAO_CLUTTER_GROUP_NAMES = new Set([
  'Chain_Sling',
  'Crane_Hook_Block',
  'SafeLiftSlingRuptureDebrisGroup',
  'WeatherFX'
]);

/** Collects sky dome, decals & micro-hardware groups to skip ONLY inside GTAOPass G-Buffer (RenderPass keeps 100%). */
export function collectGtaoClutterNodes(scene) {
  const nodes = [];
  if (!scene || typeof scene.traverse !== 'function') return nodes;
  const skipPrefixes = ['Modular_Bolted_Flange_Joint_', 'Modular_End_Flange_'];
  const visit = (node) => {
    if (!node) return;
    const nm = String(node.name || '');
    const ud = node.userData || {};
    if (
      ud.excludeFromGtao || ud.isMaritimeTag || ud.isIsoDoorStencil
      || ud.isFleetWheelDetail || ud.isSuspensionDetail || ud.isMicroHardware
      || GTAO_CLUTTER_GROUP_NAMES.has(nm)
      || skipPrefixes.some((p) => nm.startsWith(p))
    ) {
      nodes.push(node);
      return;
    }
    const ch = node.children;
    if (ch?.length) {
      for (let i = 0; i < ch.length; i++) visit(ch[i]);
    }
  };
  visit(scene);
  return nodes;
}

/**
 * Calibrates GTAOPass / SSAOPass for clean, noise-free contact pockets (2-ring Poisson denoise + clip box + zero 30Hz camera ghosting).
 */
export function configureIndustrialGtaoPass(aoPass, {
  THREE = null,
  width = 1920,
  height = 1080,
  aoScale = 0.54,
  temporalHalfRate = false,
  focusCenter = null,
  radiusM = 34
} = {}) {
  if (!aoPass) return null;
  const scale = clampNum(Number(aoScale) || 0.54, 0.45, 1.0);
  const aoW = Math.max(64, Math.round((Number(width) || 1920) * scale));
  const aoH = Math.max(64, Math.round((Number(height) || 1080) * scale));
  const fastSamples = scale <= 0.60 ? 8 : 11;

  if ('blendIntensity' in aoPass) aoPass.blendIntensity = 0.58;
  if (typeof aoPass.updateGtaoMaterial === 'function') {
    aoPass.updateGtaoMaterial({ radius: 0.62, distanceExponent: 1.62, thickness: 0.58, scale: 0.94, samples: fastSamples, distanceFallOff: 0.96 });
  }
  if (typeof aoPass.updatePdMaterial === 'function') {
    aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 1.55, normalPhi: 3.4, radius: 4, rings: 2, samples: scale <= 0.60 ? 8 : 12 });
  }
  if ('kernelRadius' in aoPass) { aoPass.kernelRadius = 0.72; aoPass.minDistance = 0.004; aoPass.maxDistance = 0.14; }
  if (typeof aoPass.setSize === 'function') aoPass.setSize(aoW, aoH);
  syncGtaoActiveClipBox(THREE, aoPass, focusCenter || { x: 0, y: 1.6, z: 0 }, radiusM);

  // Wrap aoPass.render to strip sky/decals/micro-hardware from G-Buffer only & interleave against ShadowMap ticks cleanly.
  if (!aoPass._temporalWrapped && typeof aoPass.render === 'function') {
    const origRender = aoPass.render.bind(aoPass);
    let aoTick = 0;
    let prevCamPose = null;
    aoPass._temporalWrapped = true;
    aoPass._clutterBakeCount = 0;
    aoPass._clutterNodes = null;
    aoPass.render = function temporalGtaoRender(renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
      aoTick += 1;
      const canTemporal = temporalHalfRate && this.copyMaterial && this.blendMaterial && this.pdRenderTarget;
      const { jumped: camMoved, pose } = didCameraJumpForGtao(this.camera, prevCamPose);
      const temporalDue = typeof renderer?._shadowBakedThisFrame === 'boolean' ? !renderer._shadowBakedThisFrame : ((aoTick & 1) === 0);
      const shouldFullBake = !canTemporal || camMoved || this._forceFullBake || aoTick <= 3 || temporalDue;
      if (shouldFullBake) {
        if (pose) prevCamPose = pose;
        if (this.scene) {
          this._clutterBakeCount = (this._clutterBakeCount || 0) + 1;
          if (!this._clutterNodes || this._forceFullBake || (this._clutterBakeCount % 30) === 0) {
            this._clutterNodes = collectGtaoClutterNodes(this.scene);
          }
          const nodes = this._clutterNodes;
          const saved = new Array(nodes.length);
          for (let i = 0; i < nodes.length; i++) {
            saved[i] = nodes[i].visible;
            nodes[i].visible = false;
          }
          try {
            this._forceFullBake = false;
            return origRender(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
          } finally {
            for (let i = 0; i < nodes.length; i++) nodes[i].visible = saved[i];
          }
        }
        this._forceFullBake = false;
        return origRender(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
      }
      this.copyMaterial.uniforms.tDiffuse.value = readBuffer.texture;
      this.copyMaterial.blending = 0;
      this.renderPass(renderer, this.copyMaterial, this.renderToScreen ? null : writeBuffer);
      this.blendMaterial.uniforms.intensity.value = this.blendIntensity;
      this.blendMaterial.uniforms.tDiffuse.value = this.pdRenderTarget.texture;
      this.renderPass(renderer, this.blendMaterial, this.renderToScreen ? null : writeBuffer);
    };
  }
  return { aoWidth: aoW, aoHeight: aoH, aoScale: scale, blendIntensity: aoPass.blendIntensity ?? 0.58 };
}
