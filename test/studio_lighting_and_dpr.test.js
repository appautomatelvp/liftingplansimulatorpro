// @purpose: Kiểm thử phòng đèn Studio Softbox (RoomEnvironment), preset Dark Studio và bộ điều chỉnh Dynamic DPR
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import {
  STUDIO_DARK_PRESET,
  buildStudioSoftboxScene,
  createStudioSoftboxEnvMap,
  createAdaptiveDprController
} from '../src/graphics/StudioLightingRig.js';
import { LIGHTING_PRESETS } from '../src/graphics/HorizonSkyDome.js';
import { QUALITY_TIERS } from '../src/graphics/SceneRenderer.js';

describe('StudioLightingRig — Softbox IBL, Dark Studio & Dynamic DPR', () => {
  it('registers dark_studio alongside existing real-time Vietnam & port presets', () => {
    expect(LIGHTING_PRESETS.dark_studio).toEqual(STUDIO_DARK_PRESET);
    expect(LIGHTING_PRESETS.dark_studio.useSoftboxIBL).toBe(true);
    expect(LIGHTING_PRESETS.liebherr_studio).toBeDefined();
    expect(LIGHTING_PRESETS.print_plan).toBeDefined();
    expect(QUALITY_TIERS.high.maxDPR).toBeGreaterThanOrEqual(1.5);
  });

  it('builds a studio softbox room scene with emissive lightformer panels and disposes cleanly', () => {
    const { envScene, dispose } = buildStudioSoftboxScene(THREE, 'dark');
    expect(envScene).toBeInstanceOf(THREE.Scene);
    const meshes = [];
    envScene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    expect(meshes.length).toBeGreaterThanOrEqual(6);
    expect(() => dispose()).not.toThrow();
  });

  it('caches PMREM studio softbox envMap per renderer and variant', () => {
    const fakeRenderer = {};
    const fakeTexDark = { id: 'dark-env' };
    const fakeTexLight = { id: 'light-env' };
    let calls = 0;
    const fakePmrem = {
      fromScene: vi.fn((scene) => {
        calls += 1;
        return { texture: scene.name.includes('light') ? fakeTexLight : fakeTexDark };
      })
    };

    const t1 = createStudioSoftboxEnvMap(THREE, fakeRenderer, fakePmrem, 'dark');
    const t2 = createStudioSoftboxEnvMap(THREE, fakeRenderer, fakePmrem, 'dark');
    const t3 = createStudioSoftboxEnvMap(THREE, fakeRenderer, fakePmrem, 'light');

    expect(t1).toBe(fakeTexDark);
    expect(t2).toBe(fakeTexDark);
    expect(t3).toBe(fakeTexLight);
    expect(calls).toBe(2);
  });

  it('caps DPR cleanly on PC vs Tablet and steps down under low FPS then recovers', () => {
    const tabletCtl = createAdaptiveDprController({
      minDpr: 1.0, maxDpr: 2.0, devicePixelRatio: 2.0, isTablet: true, windowFrames: 10
    });
    expect(tabletCtl.getCurrentDpr()).toBe(1.5);

    const pcCtl = createAdaptiveDprController({
      minDpr: 1.0, maxDpr: 2.0, devicePixelRatio: 2.0, isTablet: false,
      targetFps: 45, recoverFps: 56, windowFrames: 10
    });
    expect(pcCtl.getCurrentDpr()).toBe(2.0);

    // Simulate 10 slow frames (~30 FPS) -> step down by 0.25 to 1.75
    let last;
    for (let i = 0; i < 10; i++) last = pcCtl.sampleFrame(1 / 30);
    expect(last.changed).toBe(true);
    expect(last.dpr).toBe(1.75);

    // Simulate 20 fast frames (~60 FPS = 2 windows) -> recover back to 2.0
    for (let i = 0; i < 20; i++) last = pcCtl.sampleFrame(1 / 60);
    expect(last.changed).toBe(true);
    expect(last.dpr).toBe(2.0);
  });
});
