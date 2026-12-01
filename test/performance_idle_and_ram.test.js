// @purpose: Bộ test hồi quy chống nặng máy/hú quạt: 60 FPS cap + Smart Idle Sleep, Shadow Freeze + nhận diện iGPU Intel Arc, cache góc mặt đất, cache cáp chùng, Lazy PBR & hoãn Rapier3D WASM khi rảnh
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createIdleFrameGovernor } from '../src/graphics/IdleFrameGovernor.js';
import { detectGpuHardwareProfile, createShadowFreezeController } from '../src/graphics/ShadowFreezeAndGpuProfile.js';
import { defineLazyMaterials, isMaterialInstantiated, disposeGeometriesOnly } from '../src/graphics/pbr/LazyPBRRegistry.js';
import { canReuseSettledSlingDraw, recordStaticSlingDraw } from '../src/rigging/SlingStaticDrawCache.js';
import { shouldWarmUpRapierNow } from '../src/rigging/UnifiedPhysicsRuntime.js';
import { getGroundAngleBadgeTexture } from '../src/sim/scene/GroundAngleIndicatorUpdater.js';

describe('SafeLift3D Turbo & Quiet Laptop Performance Guards', () => {
  it('1. IdleFrameGovernor caps 120Hz+ to ~60 FPS, enters Smart Idle Sleep after 1.2s, and wakes in 0ms', () => {
    let t = 0;
    const gov = createIdleFrameGovernor({ minFrameMs: 13.5, idleDelayMs: 1200, now: () => t });
    const ctx = {
      state: { poseLock: true, cargoYawDeg: 0, weather: { rainMmH: 0 }, wind: { speedMs: 3.5, vary: true } },
      phy: { hoistSpeed: 0, slewRate: 0, hookPos: { y: 12 }, cargoPos: { y: 1.2 } },
      camera: { position: { x: 10, y: 8, z: 12 } },
      controls: { target: { x: 0, y: 2, z: 0 } }
    };

    // First render allowed; 8ms later (120Hz) MUST be skipped by fps_cap
    expect(gov.shouldRenderFrame(ctx).shouldRun).toBe(true);
    gov.recordPose(ctx);
    t = 8;
    const capped = gov.shouldRenderFrame(ctx);
    expect(capped.shouldRun).toBe(false);
    expect(capped.reason).toBe('fps_cap');

    // Run 2 more frames at 60 FPS so forcedFrames drains, then jump past idleDelayMs
    t = 24; expect(gov.shouldRenderFrame(ctx).shouldRun).toBe(true); gov.recordPose(ctx);
    t = 40; expect(gov.shouldRenderFrame(ctx).shouldRun).toBe(true); gov.recordPose(ctx);
    t = 1400;
    const asleep = gov.shouldRenderFrame(ctx);
    expect(asleep.shouldRun).toBe(false);
    expect(asleep.sleeping).toBe(true);
    expect(asleep.reason).toBe('idle_sleep');

    // Interaction wakes immediately on the very next tick (0 ms lag)
    gov.wake();
    t = 1416;
    const woke = gov.shouldRenderFrame(ctx);
    expect(woke.shouldRun).toBe(true);
    expect(woke.sleeping).toBe(false);
  });

  it('2. Detects Intel Arc iGPU / SwiftShader vs RTX discrete GPU and freezes shadow map while stationary', () => {
    const mkRenderer = (rendererStr) => ({
      shadowMap: { enabled: true, autoUpdate: true, needsUpdate: false },
      getContext: () => ({
        RENDERER: 0x1F01,
        getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 0x9246 }),
        getParameter: () => rendererStr
      })
    });

    const intelArc = detectGpuHardwareProfile(mkRenderer('ANGLE (Intel, Intel(R) Arc(TM) 140V GPU Direct3D11)'));
    expect(intelArc.isIntegrated).toBe(true);
    expect(intelArc.recommendedShadowSize).toBe(2048);
    expect(intelArc.recommendedMaxDpr).toBe(1.25);

    const swift = detectGpuHardwareProfile(mkRenderer('Google SwiftShader'));
    expect(swift.isSoftware).toBe(true);
    expect(swift.recommendedShadowSize).toBe(1024);
    expect(swift.recommendedMaxDpr).toBe(1.0);

    const rtx = detectGpuHardwareProfile(mkRenderer('NVIDIA GeForce RTX 4070'));
    expect(rtx.isIntegrated).toBe(false);
    expect(rtx.recommendedShadowSize).toBe(4096);
    expect(rtx.recommendedMaxDpr).toBe(1.5);

    // Shadow Freeze skips passes once pose stabilizes, then unfreezes immediately when cargo lifts
    const mockR = mkRenderer('Intel(R) Arc(TM) 140V');
    const freezer = createShadowFreezeController({
      renderer: mockR,
      envManager: { sunLight: { position: { x: 10, y: 20, z: 10 } } }
    });
    const simCtx = {
      state: { cargoType: 'box', beamType: 'none', craneType: 'hook_only', poseLock: true, L: 6, W: 2.4, H: 2.4, cargoYawDeg: 0 },
      phy: { cargoPos: { x: 0, y: 1.2, z: 0 }, cargoQuat: { x: 0, y: 0, z: 0, w: 1 }, hookPos: { x: 0, y: 10, z: 0 }, beams: [], cables: [] }
    };

    for (let i = 0; i < 4; i++) expect(freezer.onBeforeRender(simCtx)).toBe(true);
    expect(freezer.onBeforeRender(simCtx)).toBe(false);
    expect(mockR.shadowMap.autoUpdate).toBe(false);
    expect(mockR.shadowMap.needsUpdate).toBe(false);
    expect(freezer.getState().frozen).toBe(true);

    // Move hook -> shadow map wakes on the very same frame
    simCtx.phy.hookPos.y = 11.5;
    expect(freezer.onBeforeRender(simCtx)).toBe(true);
    expect(mockR.shadowMap.needsUpdate).toBe(true);
  });

  it('3. GroundAngleBadgeTexture skips canvas redraw & GPU upload when angle string is unchanged', () => {
    const clearRect = vi.fn();
    const fakeCtx = {
      clearRect, beginPath: vi.fn(), roundRect: vi.fn(), rect: vi.fn(), closePath: vi.fn(),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      fill: vi.fn(), stroke: vi.fn(), fillText: vi.fn()
    };
    const fakeCanvas = { width: 380, height: 190, getContext: () => fakeCtx };
    const deps = { THREE, groundAngleBadgeCanvas: fakeCanvas, groundAngleBadgeTexture: null };

    const t1 = getGroundAngleBadgeTexture(12.34, deps);
    expect(clearRect).toHaveBeenCalledTimes(1);
    const t2 = getGroundAngleBadgeTexture(12.32, deps); // still "+12.3°"
    expect(t2).toBe(t1);
    expect(clearRect).toHaveBeenCalledTimes(1);
    getGroundAngleBadgeTexture(18.0, deps); // changed to "+18.0°"
    expect(clearRect).toHaveBeenCalledTimes(2);
  });

  it('4. SlingStaticDrawCache reuses settled slack slings when grounded and invalidates on motion', () => {
    const slingObj = { ropeSim: {}, _settledFrames: 8 };
    const pA = new THREE.Vector3(0, 6, 0);
    const pB = new THREE.Vector3(1.5, 2.4, 0);
    const state = { poseLock: true, cargoType: 'box', beamType: 'none', L: 6, W: 2.4, H: 2.4 };
    const phy = { cargoVel: new THREE.Vector3(0, 0, 0) };
    const params = {
      slingObj, meta: {}, cable: {}, pointA: pA, end: pB, renderLen: 5.0,
      look: 'wire', diaMm: 28, physicallyTaut: false, beamResting: false, isOverloaded: false, state, phy
    };

    expect(canReuseSettledSlingDraw(params)).toBe(false);
    recordStaticSlingDraw(params);
    expect(canReuseSettledSlingDraw(params)).toBe(true);

    // Endpoint shifts -> cache invalidates immediately
    params.pointA = new THREE.Vector3(0, 6.2, 0);
    expect(canReuseSettledSlingDraw(params)).toBe(false);
  });

  it('5. LazyPBRRegistry defers material creation until read and disposes only geometries on crane eviction', () => {
    const mats = {};
    const waterFactory = vi.fn(() => new THREE.MeshStandardMaterial({ color: 0x03445e }));
    const steelFactory = vi.fn(() => new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
    defineLazyMaterials(mats, { waterDeepSea: waterFactory, vesselSteel: steelFactory });

    expect(waterFactory).not.toHaveBeenCalled();
    expect(isMaterialInstantiated(mats, 'waterDeepSea')).toBe(false);

    const first = mats.waterDeepSea;
    const second = mats.waterDeepSea;
    expect(first).toBe(second);
    expect(waterFactory).toHaveBeenCalledTimes(1);
    expect(steelFactory).not.toHaveBeenCalled();
    expect(isMaterialInstantiated(mats, 'waterDeepSea')).toBe(true);
    expect(isMaterialInstantiated(mats, 'vesselSteel')).toBe(false);

    // disposeGeometriesOnly disposes mesh geometry without touching shared material
    const sharedMat = first;
    const matDisposeSpy = vi.spyOn(sharedMat, 'dispose');
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const geoDisposeSpy = vi.spyOn(geo, 'dispose');
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, sharedMat));
    expect(disposeGeometriesOnly(g)).toBe(1);
    expect(geoDisposeSpy).toHaveBeenCalledTimes(1);
    expect(matDisposeSpy).not.toHaveBeenCalled();
  });

  it('6. UnifiedPhysicsRuntime defers Rapier3D WASM warm-up while grounded & idle, and triggers on hoist/cut', () => {
    const idleState = { poseLock: true, cutMode: false };
    const idlePhy = { hoistSpeed: 0, autoHoistActive: false, _trialLiftActive: false, _setDownActive: false, rigLive: false, groundClearance: 0, cables: [{ broken: false }] };
    expect(shouldWarmUpRapierNow(idleState, idlePhy)).toBe(false);

    expect(shouldWarmUpRapierNow({ ...idleState, poseLock: false }, idlePhy)).toBe(true);
    expect(shouldWarmUpRapierNow(idleState, { ...idlePhy, hoistSpeed: 0.5 })).toBe(true);
    expect(shouldWarmUpRapierNow({ ...idleState, cutMode: true }, idlePhy)).toBe(true);
    expect(shouldWarmUpRapierNow(idleState, { ...idlePhy, _trialLiftActive: true })).toBe(true);
  });
});
