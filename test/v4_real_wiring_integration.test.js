// @purpose: Integration Tests kiểm chứng đấu nối thật toàn bộ SafeLift3D v4.0 (ma sát mưa Rapier3D, biến dạng móp đỉnh lưới dent_* + decal sàn + khôi phục Reset, EffectComposer Ultra/High & 3D Hitch Gear)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { syncDynamicFrictionForRapier } from '../src/rigging/UnifiedEnvironmentSync.js';
import { handleCargoImpactV4, restoreAllDentedMeshes, clearFloorImpactDecals } from '../src/rigging/DynamicMeshDentingEngine.js';
import { createAdaptiveGraphicsRig } from '../src/graphics/AaaPostAndHdriRig.js';
import { syncHitchGearVisuals3D } from '../src/rigging/RealHitchAndGear3D.js';

describe('SafeLift3D v4.0 — Real Runtime Wiring Integration Tests', () => {
  it('1. Rain > 5 mm/h dynamically lowers Rapier3D contact friction on live cargo collider', () => {
    let appliedFriction = null;
    const mockBridge = {
      ready: true,
      backend: {
        bodies: new Map([['cargo', {
          numColliders: () => 1,
          collider: () => ({ setFriction: (f) => { appliedFriction = f; }, setRestitution: () => {} })
        }]])
      }
    };
    const phy = {};
    const dryRes = syncDynamicFrictionForRapier({ bridge: mockBridge, phy, state: { cargoMaterialClass: 'forged_steel', siteSurface: 'concrete', weather: { rainMmH: 0 } } });
    expect(dryRes.mu).toBeCloseTo(0.40, 2);
    expect(appliedFriction).toBeCloseTo(0.40, 2);

    const wetRes = syncDynamicFrictionForRapier({ bridge: mockBridge, phy, state: { cargoMaterialClass: 'forged_steel', siteSurface: 'concrete', weather: { rainMmH: 25 } } });
    expect(wetRes.mu).toBeCloseTo(0.25, 2);
    expect(appliedFriction).toBeCloseTo(0.25, 2);
    expect(wetRes.mu).toBeLessThan(dryRes.mu);
  });

  it('2. Impact >= 0.45 m/s truly deforms dent_* mesh vertices, spawns 3D floor decal & Reset restores 100%', () => {
    const scene = new THREE.Scene();
    const cargoGroup = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 1, 6, 4, 4), new THREE.MeshStandardMaterial());
    mesh.name = 'dent_side_wall';
    cargoGroup.add(mesh);
    scene.add(cargoGroup);

    const origCopy = new Float32Array(mesh.geometry.attributes.position.array);
    const res = handleCargoImpactV4({
      scene,
      cargoRootGroup: cargoGroup,
      impactPos: { x: 0, y: 0, z: 0 },
      closingSpeedMps: 4.2,
      massKg: 25000,
      materialClass: 'sheet_steel'
    });
    expect(res.triggered).toBe(true);
    expect(res.dentedCount).toBe(1);
    expect(res.decal).toBeTruthy();

    // Verify vertices ACTUALLY moved from original positions
    let maxDelta = 0;
    const curArr = mesh.geometry.attributes.position.array;
    for (let i = 0; i < curArr.length; i++) maxDelta = Math.max(maxDelta, Math.abs(curArr[i] - origCopy[i]));
    expect(maxDelta).toBeGreaterThan(0.01);
    expect(scene.getObjectByName('SafeLiftImpactDecals')?.children?.length).toBe(1);

    // Reset must restore 100% original vertices and remove all floor decals
    expect(restoreAllDentedMeshes(cargoGroup)).toBe(1);
    expect(clearFloorImpactDecals(scene)).toBe(1);
    let afterDelta = 0;
    for (let i = 0; i < curArr.length; i++) afterDelta = Math.max(afterDelta, Math.abs(curArr[i] - origCopy[i]));
    expect(afterDelta).toBe(0);
    expect(scene.getObjectByName('SafeLiftImpactDecals')?.children?.length).toBe(0);
  });

  it('3. Adaptive GPU 3A activates EffectComposer in Ultra, bypasses in High & auto-downgrades on < 45 FPS', () => {
    const mockRenderer = {
      currentQuality: 'high',
      composer: null,
      aoPass: null,
      bloomPass: null,
      setQuality(q) {
        this.currentQuality = q;
        this.composer = q === 'ultra' ? { render: () => {} } : null;
        this.aoPass = q === 'ultra' ? {} : null;
        this.bloomPass = q === 'ultra' ? {} : null;
      }
    };
    const rig = createAdaptiveGraphicsRig({ gpuRenderer: 'Intel(R) Arc(TM) Graphics', getSceneRenderer: () => mockRenderer });
    expect(rig.getQualityProfile().composerActive).toBe(false);

    rig.setQualityTier('ultra');
    expect(mockRenderer.currentQuality).toBe('ultra');
    expect(rig.getQualityProfile().composerActive).toBe(true);
    expect(rig.getQualityProfile().aoActive).toBe(true);
    expect(rig.getQualityProfile().bloomActive).toBe(true);

    // Sustained 35 FPS for 2.1s downgrades ultra -> high and disables composer
    rig.reportFrameFps(35, 1.1);
    const dg = rig.reportFrameFps(35, 1.1);
    expect(dg.downgraded).toBe(true);
    expect(mockRenderer.currentQuality).toBe('high');
    expect(rig.getQualityProfile().composerActive).toBe(false);
  });

  it('4. Tab 4 syncHitchGearVisuals3D renders real 3D Corner Protectors, Choker bands & Chain Hoists in scene', () => {
    const scene = new THREE.Scene();
    const root = syncHitchGearVisuals3D({
      scene,
      state: { L: 6, W: 2.4, H: 2.5, hitchMode: 'choker', cornerProtectors: true, legDeltaL: [0.15, 0, 0, 0] },
      phy: { cargoPos: { x: 0, y: 1.25, z: 0 } }
    });
    expect(root).toBeTruthy();
    // 4 corner protectors + 8 choker band segments + 1 chain hoist = 13 children
    expect(root.children.length).toBe(13);
  });
});
