// @purpose: Bộ 3 Golden Tests khóa chặt Bản Nâng Cấp Lớn: (1) STS Hoist Limit <= maxHoistY (không vút 60m) + Anti-Twist yaw < 1.0° sau 600 khung Kéo, (2) Giờ VN 17:00 đỉnh trời xanh lam không bệt cam + Đêm/Dark Studio có workZoneLightIntensity >= 1.2, (3) DOM throttle <= 25 lần/giây + disposeObject3D giải phóng sạch GPU & adaptive shadow governor
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import {
  computeHoistCeilingLimits,
  stepClampedHoistTarget
} from '../src/rigging/UnifiedHoistProfile.js';
import {
  computeStsCableTautBeamY,
  adjustStsNonPenetratingPose,
  registerStsLinksAndTwistlocks
} from '../src/rigging/StsUnifiedPhysicsAdapter.js';
import {
  classifyVietnamGtaBand,
  resolveGtaVietnamAtmosphere,
  ensureWorkZoneLightingRig
} from '../src/graphics/GtaAtmosphericSky.js';
import { LIGHTING_PRESETS } from '../src/graphics/HorizonSkyDome.js';
import {
  disposeObject3D,
  createDomThrottle,
  createAdaptivePerfGovernor
} from '../src/graphics/PerformanceOptimizer.js';

function bodyYawDeg(q) {
  const rad = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z));
  return Math.abs(THREE.MathUtils.radToDeg(rad));
}

describe('Major Upgrade: STS Hoist Limits/Anti-Twist + GTA Atmosphere + 60 FPS Optimizer', () => {
  it('1. Continuous 600-frame Hoist stops cleanly at <= maxHoistY (never 60 m) with STS yaw < 1.0 deg and uncrossed 4 lower cables', async () => {
    const L = 12.192, W = 2.438, H = 2.591, L0 = 2.5;
    const state = { beamType: 'container_spreader', stsAttachMode: 'cable', lowerSlingLength: L0, L, W, H, cogX: 0, cogZ: 0, cargoYawDeg: 0 };
    const limits = computeHoistCeilingLimits({ state, phy: {} });
    expect(limits.maxCargoClearance).toBeLessThanOrEqual(18.0);
    expect(limits.maxHookY).toBeLessThan(30.0);

    const cargoY0 = H * 0.5 + 0.01;
    const roofY0 = cargoY0 + H * 0.5;
    const startBeamY = computeStsCableTautBeamY({ cargoRoofY: roofY0, lowerSlingL0: L0 });
    const beamSpec = adjustStsNonPenetratingPose({
      beamSpec: { type: 'container_spreader', massKg: 9200, L, W, H: 0.68, pos: { x: 0, y: startBeamY, z: 0 } },
      cargoPos: { x: 0, y: cargoY0, z: 0 }, cargoH: H, L, W, directMode: false
    });
    const hookY0 = beamSpec.pos.y + 1.6;

    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: hookY0, z: 0 },
      beam: beamSpec,
      cargo: { massKg: 25000, L, W, H, pos: { x: 0, y: cargoY0, z: 0 } },
      skipHookCollider: true,
      floorY: 0
    });
    const coupler = new TwoWayCableCoupler(bridge);
    registerStsLinksAndTwistlocks({ bridge, coupler, state, phy: { cables: [] }, L, W, H });

    let hookTargetY = hookY0;
    let hoistSpeed = 3.5; // aggressive continuous hoist command
    let hitCeiling = false;
    let maxHookReached = 0;
    let maxYawDeg = 0;
    let maxSwayM = 0;

    for (let f = 0; f < 600; f++) {
      const cTfPrev = bridge.getTransform('cargo');
      const clearance = Math.max(0, cTfPrev.position.y - H * 0.5);
      const step = stepClampedHoistTarget({
        currentY: hookTargetY, hoistSpeed, groundClearance: clearance,
        maxCargoClearance: limits.maxCargoClearance, maxHookY: limits.maxHookY, dt: 1 / 60
      });
      hookTargetY = step.nextY;
      if (step.hitCeiling) { hoistSpeed = 0; hitCeiling = true; }
      maxHookReached = Math.max(maxHookReached, hookTargetY);

      bridge.setHoistTarget({ x: 0, y: hookTargetY, z: 0 }, { maxStepM: 0.08 });
      bridge.stepFrame(1 / 60);

      const bTf = bridge.getTransform('spreader_beam');
      maxYawDeg = Math.max(maxYawDeg, bodyYawDeg(bTf.quaternion));
      maxSwayM = Math.max(maxSwayM, Math.hypot(bTf.position.x, bTf.position.z));
    }

    expect(hitCeiling).toBe(true);
    expect(hoistSpeed).toBe(0);
    expect(maxHookReached).toBeLessThanOrEqual(limits.maxHookY + 0.01);
    expect(maxHookReached).toBeLessThan(30.0); // NEVER runs away to 60.89 m
    expect(maxYawDeg).toBeLessThan(1.0);
    expect(maxSwayM).toBeLessThan(0.15);

    // Confirm all 4 lower cables remain uncrossed (same quadrant X & Z on beam and cargo)
    for (let i = 0; i < 4; i++) {
      const leg = coupler.getAllLinks().find((l) => l.id === `leg_${i}`);
      const pA = bridge.localToWorld(leg.bodyA, leg.localAnchorA);
      const pB = bridge.localToWorld(leg.bodyB, leg.localAnchorB);
      expect(Math.sign(pA.x)).toBe(Math.sign(pB.x));
      expect(Math.sign(pA.z)).toBe(Math.sign(pB.z));
    }
    bridge.dispose();
  });

  it('2. Vietnam 17:00 Sunset keeps blue zenith (no flat orange wash) & Night / Dark Studio activate work-zone lighting >= 1.2', () => {
    // 17:00 Vietnam Golden Hour
    const band17 = classifyVietnamGtaBand(17.0);
    expect(band17).toBe('golden');
    const cfg17 = resolveGtaVietnamAtmosphere(LIGHTING_PRESETS.liebherr_studio, { band: band17, t: 17.0 });
    const zenith17 = new THREE.Color(cfg17.sky);
    const srgb17 = { r: 0, g: 0, b: 0 };
    zenith17.getRGB(srgb17, THREE.SRGBColorSpace);
    expect(srgb17.b).toBeGreaterThan(srgb17.r * 2); // cobalt blue zenith, NOT orange wash
    expect(srgb17.b).toBeGreaterThan(0.40);
    expect(cfg17.fog).not.toBe(0xf08c36);

    // Night (22:00 VN & Night preset) and Dark Studio MUST light the lifting work zone >= 1.2
    const scene = new THREE.Scene();
    const cfgNight = resolveGtaVietnamAtmosphere(LIGHTING_PRESETS.night, { band: 'night', t: 22.0 });
    expect(cfgNight.workZoneLightIntensity).toBeGreaterThanOrEqual(1.2);
    const wzNight = ensureWorkZoneLightingRig(THREE, scene, cfgNight);
    expect(wzNight.workZoneLightIntensity).toBeGreaterThanOrEqual(1.2);
    expect(scene.getObjectByName('PortWorkZoneLightingRig')).toBeTruthy();
    expect(wzNight.rig.userData.keyFlood.intensity).toBeGreaterThan(0.8);
    expect(wzNight.rig.userData.rimLight.intensity).toBeGreaterThan(0.5);

    const cfgDarkStudio = resolveGtaVietnamAtmosphere(LIGHTING_PRESETS.dark_studio, { band: 'day', t: 12.0 });
    expect(cfgDarkStudio.workZoneLightIntensity).toBeGreaterThanOrEqual(1.2);
    const wzDark = ensureWorkZoneLightingRig(THREE, scene, cfgDarkStudio);
    expect(wzDark.workZoneLightIntensity).toBeGreaterThanOrEqual(1.2);
  });

  it('3. PerformanceOptimizer: DOM throttle <= 25 calls/sec, disposeObject3D frees 100% GPU resources, adaptive governor downscales shadows under < 50 FPS', () => {
    // (a) DOM throttle over 60 frames (1.0 s) <= 25 calls/sec
    let fakeMs = 0;
    const domWrite = vi.fn();
    const throttled = createDomThrottle(domWrite, 55, { now: () => fakeMs });
    for (let f = 0; f < 60; f++) {
      fakeMs = f * (1000 / 60);
      throttled();
    }
    expect(domWrite.mock.calls.length).toBeGreaterThanOrEqual(12);
    expect(domWrite.mock.calls.length).toBeLessThanOrEqual(25);
    throttled.flush();
    expect(throttled.getCallCount()).toBe(domWrite.mock.calls.length);

    // (b) GPU Disposal Helper frees all geometries, materials (single + array), and textures cleanly
    const parent = new THREE.Group();
    const group = new THREE.Group();
    const geo1 = new THREE.BoxGeometry(1, 1, 1);
    const geo2 = new THREE.CylinderGeometry(0.2, 0.2, 1, 8);
    const tex1 = new THREE.Texture();
    const tex2 = new THREE.Texture();
    const mat1 = new THREE.MeshStandardMaterial({ map: tex1, normalMap: tex2 });
    const mat2 = new THREE.MeshStandardMaterial();
    const mat3 = new THREE.MeshStandardMaterial();

    const spies = [geo1, geo2, tex1, tex2, mat1, mat2, mat3].map((obj) => vi.spyOn(obj, 'dispose'));
    group.add(new THREE.Mesh(geo1, mat1), new THREE.Mesh(geo2, [mat2, mat3]));
    parent.add(group);

    const stats = disposeObject3D(group, { removeFromParent: true });
    expect(stats).toEqual({ geometries: 2, materials: 3, textures: 2 });
    expect(group.parent).toBeNull();
    spies.forEach((s) => expect(s).toHaveBeenCalledTimes(1));

    // (c) Adaptive governor steps down shadow stride & map size when FPS < 50, then recovers at 60 FPS
    const fakeMap = { dispose: vi.fn() };
    const fakeRenderer = { shadowMap: { enabled: true, autoUpdate: true, needsUpdate: false } };
    const fakeEnv = { sunLight: { shadow: { mapSize: new THREE.Vector2(4096, 4096), map: fakeMap } } };
    const gov = createAdaptivePerfGovernor({ renderer: fakeRenderer, envManager: fakeEnv, targetFps: 50, recoverFps: 57, windowFrames: 20 });

    for (let f = 0; f < 20; f++) gov.onBeforeRender(1 / 30); // 30 FPS
    expect(gov.getState().shadowStride).toBe(2);
    expect(fakeEnv.sunLight.shadow.mapSize.x).toBe(2048);
    expect(fakeMap.dispose).toHaveBeenCalledTimes(1);

    for (let f = 0; f < 40; f++) gov.onBeforeRender(1 / 60); // 2 healthy 60 FPS windows
    expect(gov.getState().shadowStride).toBe(1);
    expect(fakeRenderer.shadowMap.autoUpdate).toBe(true);
  });
});
