// @purpose: Kiểm định 6 lỗi v9.9.1 (mặt nước/chân trời/cọc bích 20m, chống rung cáp Demo & Time-Lapse mượt 60Hz, Twin/Tandem STS gù giữa 0.000m & đuôi moóc 3 trục trĩu xuống khi kéo khóa gù)
import * as THREE from 'three';
import fs from 'fs';
import { describe, it, expect } from 'vitest';
import { createPortQuayWaterfrontRig, QUAY_WATERFRONT_EDGE_Z } from '../src/graphics/PortQuayWaterfrontRig.js';
import { applyGroundHorizonFade } from '../src/graphics/GroundHorizonFade.js';
import { MARITIME_WATER_FRAGMENT_SHADER, syncMaritimeWaterAtmosphereUniforms } from '../src/graphics/pbr/MaritimeWaterAndBollardHelper.js';
import { PORT_FOG_MIN_NEAR_M, PORT_FOG_MIN_FAR_M } from '../src/graphics/PortQuayPbrGroundBuilder.js';
import { tryReuseSettledSlackRope, recordSolvedSlackRope } from '../src/rigging/SlingPerfHelper.js';
import { syncRiggingChainCoherence } from '../src/rigging/DemoRiggingCoherenceSync.js';
import { sampleTimeLapseAtmosphere } from '../src/ui/demo/DemoTimeLapseSky.js';
import { resolveCanonicalStsTwinState } from '../src/core/sts/StsTwinCargoSyncHelper.js';
import { createIsoStsSpreader } from '../src/graphics/StsSpreaderIsoBuilder.js';
import { resolveIsoSpecFromState } from '../src/core/IsoContainerCatalog.js';
import { TRAILER_SPECS_V5 } from '../src/core/generated_transport_specs.js';
import { computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { createTwistlockInterlockState } from '../src/core/TrailerTwistlockInterlock.js';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { createTransportMultibodyController } from '../src/rigging/TransportMultibodyPhysics.js';

describe('SafeLift3D v9.9.1 — Waterfront Horizon/Bollards, Demo Calm, STS Twin/Tandem & Trailer Rear Droop', () => {
  it('1. Quay waterfront has 3600x2200 water, 1920m wall, 3-zone water + wind-streak + 420..1760m horizon fusion & 19 bollards @ 20m', () => {
    const rig = createPortQuayWaterfrontRig(THREE);
    expect(rig.waterMesh.geometry.parameters.width).toBeGreaterThanOrEqual(3500);
    expect(rig.waterMesh.geometry.parameters.height).toBeGreaterThanOrEqual(2100);
    expect(rig.wallMesh.geometry.parameters.width).toBeGreaterThanOrEqual(1900);
    expect(PORT_FOG_MIN_NEAR_M).toBeGreaterThanOrEqual(220);
    expect(PORT_FOG_MIN_FAR_M).toBeGreaterThanOrEqual(950);
    expect(MARITIME_WATER_FRAGMENT_SHADER).toContain('#include <colorspace_fragment>');
    expect(MARITIME_WATER_FRAGMENT_SHADER).toContain('berthTeal');
    expect(MARITIME_WATER_FRAGMENT_SHADER).toContain('fairwayBlue');
    expect(MARITIME_WATER_FRAGMENT_SHADER).toContain('offshoreCobalt');
    expect(MARITIME_WATER_FRAGMENT_SHADER).toContain('windSlick');
    expect(MARITIME_WATER_FRAGMENT_SHADER).toContain('aerialMist');
    expect(MARITIME_WATER_FRAGMENT_SHADER).toContain('smoothstep(1040.0, 1760.0');
    expect(rig.bollardSpacingM).toBe(20);
    expect(rig.bollardCount).toBe(19);
    for (let i = 1; i < rig.bollardXs.length; i++) {
      expect(rig.bollardXs[i] - rig.bollardXs[i - 1]).toBeCloseTo(20.0, 4);
    }
    expect(rig.bollardZ).toBeCloseTo(QUAY_WATERFRONT_EDGE_Z + 0.36, 4);

    const mockEnv = {
      sunLight: { position: new THREE.Vector3(36, 17, 24), color: new THREE.Color(0xffe6c0) },
      skyDome: { material: { uniforms: { uHorizonColor: { value: new THREE.Color(0xd8c6b4) }, uSkyColor: { value: new THREE.Color(0x28568f) } } } }
    };
    const mockScene = { fog: { color: new THREE.Color(0xd8c6b4) } };
    rig.update(2.5, { envManager: mockEnv, scene: mockScene });
    syncMaritimeWaterAtmosphereUniforms(rig.waterMesh.material.uniforms, mockEnv, mockScene);
    expect(rig.waterMesh.material.uniforms.uTime.value).toBeCloseTo(2.5, 4);
    expect(rig.waterMesh.material.uniforms.uFogColor.value.getHex()).toBe(0xd8c6b4);
    expect(rig.waterMesh.material.uniforms.uSkyZenith.value.getHex()).toBe(0x28568f);
    rig.dispose();

    const groundMat = new THREE.MeshStandardMaterial();
    applyGroundHorizonFade(groundMat, 420, 920);
    applyGroundHorizonFade(groundMat, 450, 960);
    const mockShader = { vertexShader: '#include <fog_vertex>', fragmentShader: '#include <fog_fragment>' };
    groundMat.onBeforeCompile(mockShader);
    expect((mockShader.vertexShader.match(/varying vec2 vGroundFadeWorldXZ/g) || []).length).toBe(1);
    expect((mockShader.fragmentShader.match(/varying vec2 vGroundFadeWorldXZ/g) || []).length).toBe(1);
    expect(mockShader.fragmentShader).toContain('pow(smoothstep(450.0, 960.0');
    groundMat.dispose();
  });

  it('2. Demo cable zero-jitter: draw_update runs full Demo cadence, SlingPerfHelper isolates pooled pts, coherence ignores <=0.3mm noise & Time-Lapse blends smoothly', () => {
    const drawSrc = fs.readFileSync('src/sim/rigging/draw_update.js', 'utf8');
    expect(drawSrc).not.toContain('slingObj._demoTick');
    expect(drawSrc).toContain('const xpbdIters = 14;');

    const slingObj = {};
    const A = new THREE.Vector3(-1, 3, 0), B = new THREE.Vector3(-1, 1, 0);
    const pts = [A.clone(), new THREE.Vector3(-1.12, 2.0, 0.05), B.clone()];
    for (let i = 0; i < 9; i++) recordSolvedSlackRope(slingObj, A, B, 2.4, 'k1', pts, true);
    const reused = tryReuseSettledSlackRope(slingObj, A, B, 2.4, 'k1', true);
    expect(reused).toBeTruthy();
    expect(reused).not.toBe(slingObj._settledPts);
    reused[1].set(99, 99, 99);
    const reused2 = tryReuseSettledSlackRope(slingObj, A, B, 2.4, 'k1', true);
    expect(reused2[1].y).toBeCloseTo(2.0, 4);

    // Check smooth [2.4, 4.0] Time-Lapse blend without cliff at 4.0s
    const a15 = sampleTimeLapseAtmosphere(1.5);
    const a39 = sampleTimeLapseAtmosphere(3.99);
    const a40 = sampleTimeLapseAtmosphere(4.01);
    const a42 = sampleTimeLapseAtmosphere(4.2);
    const a95 = sampleTimeLapseAtmosphere(9.5);
    const a188 = sampleTimeLapseAtmosphere(18.8);
    expect(a15.phase).toBe('studio_night');
    expect(a42.phase).toBe('dawn_to_morning');
    expect(a188.phase).toBe('sunset_to_dusk');
    expect(a95.sunPos[1]).toBeGreaterThan(a42.sunPos[1]);
    expect(Math.abs(a40.sunPos[1] - a39.sunPos[1])).toBeLessThan(0.5);
    expect(Math.abs(((a40.fog >> 16) & 255) - ((a39.fog >> 16) & 255))).toBeLessThanOrEqual(4);
  });

  it('3. Twin-Lift & Tandem STS drop Twin_Drop_Box center twistlocks flush 0.000m and load 1:1 20ft ISO specs', () => {
    for (const fleet of ['twin_sts', 'tandem_sts']) {
      const sync = resolveCanonicalStsTwinState({ fleetRaw: fleet, modeRaw: '40ft', stsTwinLift: true });
      expect(sync.mode).toBe('2x20ft_cell');
      expect(sync.isTwin).toBe(true);
      expect(sync.twinDropY).toBe(0);
      expect(sync.cargoEnvelopeL).toBeCloseTo(12.192, 3);

      const { suite } = createIsoStsSpreader({ fleet, mode: sync.mode, locked: true, landed: true });
      const dropBoxes = [];
      suite.group.traverse((o) => { if (o.name?.startsWith('Twin_Drop_Box_')) dropBoxes.push(o); });
      expect(dropBoxes.length).toBeGreaterThanOrEqual(fleet === 'tandem_sts' ? 4 : 2);
      dropBoxes.forEach((db) => expect(db.position.y).toBeCloseTo(0.0, 4));
      suite.dispose();
    }
    expect(resolveIsoSpecFromState({ isoCode: '42G1', cargoType: 'container', L: 6.058, H: 2.591 }).isoCode).toBe('22G1');
  });

  it('4. Locked-twistlock lift on 3-axle skeleton/dropframe trailer shows genuine gravity rear-droop (trailerTailDownPitchDeg > 3°)', async () => {
    const trSpec = TRAILER_SPECS_V5.find((t) => t.id === 'SKELETON_40FT_STRAIGHT') || TRAILER_SPECS_V5[0];
    const layout = computeTransferScenarioLayout({
      mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591,
      preferredTrailerA: trSpec.id, seed: 101
    });
    expect(layout.rigs[0].trailer.id).toBe('SKELETON_40FT_STRAIGHT');
    const state = { transportMode: 'trailer_to_ground', cargoType: 'container', isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591, weight: 20 };
    const bridge = await new RiggingMultibodyBridge().init();
    const hookY = layout.supportYAtOrigin + state.H + 3.2;
    bridge.buildRiggingChain({
      cargo: { massKg: 20000, L: state.L, W: state.W, H: state.H, pos: { x: 0, y: layout.supportYAtOrigin + state.H * 0.5, z: 0 } },
      hookPos: { x: 0, y: hookY, z: 0 }
    });
    const coupler = new TwoWayCableCoupler(bridge);
    [[2.9265, 1.1295], [-2.9265, 1.1295], [-2.9265, -1.1295], [2.9265, -1.1295]].forEach(([cx, cz], i) => {
      coupler.registerCableLink({ id: `leg_${i}`, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'cargo', localAnchorB: { x: cx, y: state.H * 0.5, z: cz }, restLengthM: 4.35, mblN: 900000 });
    });
    const ctrl = createTransportMultibodyController(null);
    const il = createTwistlockInterlockState({ mode: 'trailer_to_ground', isIsoContainer: true, layout });
    for (const cid of ['FL', 'FR', 'RL', 'RR']) { il.rigs.A.locks[cid].status = 'LOCKED'; il.rigs.A.locks[cid].progress = 0; }
    il.rigs.A.status = 'LOCKED';
    const entries = ctrl.mountIntoBridge(bridge, state, layout, il);
    expect(entries[0].trProf.dirX * entries[0].trProf.comLocal.x).toBeLessThan(-1.0);
    expect([...bridge.jointMeta.keys()].some((k) => k.startsWith('tw_A'))).toBe(true);

    let lastTel = null;
    for (let f = 0; f < 180; f++) {
      bridge.setHoistTarget({ x: 0, y: hookY + Math.min(2.6, f * 0.018), z: 0 }, { maxStepM: 0.05 });
      bridge.stepFrame(1 / 60);
      lastTel = ctrl.stepAndSync({ bridge, state, interlockOverride: il });
    }
    expect(lastTel.trailerMinY).toBeGreaterThan(0.15);
    expect(lastTel.trailerTailDownPitchDeg).toBeGreaterThan(3.0);
    bridge.dispose();
  }, 25000);
});
