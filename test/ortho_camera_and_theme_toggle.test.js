// @purpose: Kiểm thử chuyển đổi 3D Perspective <-> 2D Orthographic, resize chuẩn và đổi nhanh 1 chạm Dark Studio <-> Light CAD Sheet
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import {
  syncCameraProjectionSize,
  createDualProjectionController,
  createSmoothCameraAnimator,
  createQuickStudioThemeController
} from '../src/graphics/OrthoCameraBridge.js';

describe('OrthoCameraBridge — 3D/2D Projection, Smooth Camera & Quick Studio Theme', () => {
  it('switches between Perspective (3D) and Orthographic (2D) while preserving framing and supporting resize', () => {
    const persp = new THREE.PerspectiveCamera(40, 16 / 9, 0.15, 1200);
    persp.position.set(0, 5, 20);
    const controls = {
      object: persp,
      target: new THREE.Vector3(0, 5, 0),
      update: vi.fn()
    };
    const fakeRenderer = { camera: persp, setCamera: vi.fn((c) => { fakeRenderer.camera = c; }) };
    let swapped = null;

    const ctl = createDualProjectionController({
      THREE,
      perspectiveCamera: persp,
      controls,
      sceneRenderer: fakeRenderer,
      getViewportSize: () => ({ width: 1600, height: 900 }),
      onCameraSwap: (cam, mode) => { swapped = { cam, mode }; }
    });

    const ortho = ctl.setMode('2d');
    expect(ctl.getMode()).toBe('2d');
    expect(ortho.isOrthographicCamera).toBe(true);
    expect(controls.object).toBe(ortho);
    expect(fakeRenderer.camera).toBe(ortho);
    expect(swapped.mode).toBe('2d');
    const expectedHalfH = 20 * Math.tan(THREE.MathUtils.degToRad(20));
    expect(ortho.top).toBeCloseTo(expectedHalfH, 2);
    expect(ortho.right / ortho.top).toBeCloseTo(1600 / 900, 3);

    // Resize in 2D updates frustum aspect cleanly
    syncCameraProjectionSize(ortho, 1000, 1000);
    expect(ortho.right).toBeCloseTo(ortho.top, 3);

    // Switch back to 3D preserves viewing ray & equivalent distance
    const backPersp = ctl.setMode('3d');
    expect(backPersp).toBe(persp);
    expect(ctl.getMode()).toBe('3d');
    expect(backPersp.position.distanceTo(controls.target)).toBeCloseTo(20, 1);
  });

  it('animates camera pose immediately in headless environments without requestAnimationFrame', () => {
    const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    cam.position.set(0, 0, 10);
    const controls = { target: new THREE.Vector3(0, 0, 0), update: vi.fn() };
    const anim = createSmoothCameraAnimator();
    const onDone = vi.fn();

    anim.animateTo({
      getCamera: () => cam,
      controls,
      targetPos: new THREE.Vector3(12, 4, 0),
      targetLookAt: new THREE.Vector3(0, 2, 0),
      durationMs: 0,
      onDone
    });

    expect(cam.position.x).toBeCloseTo(12, 3);
    expect(controls.target.y).toBeCloseTo(2, 3);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('toggles one-tap between dark_studio and print_plan (Light CAD Sheet) and syncs grid', () => {
    const applyPreset = vi.fn();
    const syncWithPreset = vi.fn();
    const onModeChange = vi.fn();
    const themeCtl = createQuickStudioThemeController({
      getEnvManager: () => ({ applyPreset }),
      getTechGrid: () => ({ syncWithPreset }),
      getFloorMesh: () => ({ id: 'floor' }),
      getQuayMaterial: () => ({ id: 'quay' }),
      onModeChange
    });

    const first = themeCtl.toggleDarkLight();
    expect(first.presetId).toBe('print_plan');
    expect(first.isLight).toBe(true);
    expect(applyPreset).toHaveBeenCalledWith('print_plan');
    expect(syncWithPreset).toHaveBeenCalledWith('print_plan', { id: 'floor' }, { id: 'quay' }, null);

    const second = themeCtl.toggleDarkLight();
    expect(second.presetId).toBe('dark_studio');
    expect(second.isDarkStudio).toBe(true);
    expect(applyPreset).toHaveBeenCalledWith('dark_studio');
    expect(onModeChange).toHaveBeenCalledTimes(2);
  });
});
