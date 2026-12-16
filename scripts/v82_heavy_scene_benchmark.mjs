// @purpose: Benchmark hiệu năng cảnh nặng nhất Pha 5F (2 rơ-moóc + 2 đầu kéo + dầm H-Beam + cáp XPBD + 20 mảnh ván gỗ vỡ + 2 container chồng tầng, 180 frames @ 1/60s, substeps=8, ngân sách p95 <= 4.0ms/frame)
import { performance } from 'node:perf_hooks';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { createTransportMultibodyController } from '../src/rigging/TransportMultibodyPhysics.js';
import { computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { createTwistlockInterlockState } from '../src/core/TrailerTwistlockInterlock.js';
import { configureIndustrialRigidContactSolver, buildHBeamCrossColliders } from '../src/core/ProductionColliderBuilder.js';
import { summarizeFrameSamples, spinWallClockMs } from './perf/perf_measure_harness.mjs';

export const HEAVY_BENCH_BUDGET_P95_MS = 4.0;

// injectFrameCostMs: CHỈ dùng cho bài đột biến (chèn chi phí giả mỗi khung để chứng minh cổng bắt được hồi quy); mặc định 0.
export async function runHeavyScenePerformanceBenchmark({ frames = 180, substeps = 8, injectFrameCostMs = 0 } = {}) {
  const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps }).init();
  try {
    configureIndustrialRigidContactSolver(bridge);
    const coupler = new TwoWayCableCoupler(bridge);
    const layout = computeTransferScenarioLayout({
      mode: 'trailer_to_trailer', isIsoContainer: true, isoCode: '42G1',
      L: 12.192, W: 2.438, H: 2.591,
      trailerAId: 'SKELETON_40FT_STRAIGHT', trailerBId: 'SKELETON_40FT_STRAIGHT', seed: 501
    });
    const supportY = (layout.supportYAtOrigin || 1.45) + 0.038;
    const cargoPos = { x: 0, y: supportY + 2.591 * 0.5 + 1.4, z: 0 };
    const hookPos = { x: 0, y: cargoPos.y + 6.2, z: 0 };
    bridge.buildRiggingChain({
      hookPos,
      cargo: { L: 12.192, W: 2.438, H: 2.591, massKg: 26000, pos: cargoPos },
      beam: { id: 'spreader_beam', type: 'h_beam', L: 12.0, W: 2.438, H: 0.44, massKg: 1800, pos: { x: 0, y: cargoPos.y + 3.0, z: 0 } },
      floorY: 0
    });
    for (const c of buildHBeamCrossColliders({ L: 12.0, W: 2.438 })) {
      bridge.backend.addCollider('spreader_beam', c);
      bridge.bodyMeta.get('spreader_beam')?.colliders?.push(c);
    }

    const hx = 5.6, hz = 1.1, hy = 1.295;
    for (let i = 0; i < 2; i++) {
      const bx = i === 0 ? hx : -hx;
      const wA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
      const wB = bridge.localToWorld('spreader_beam', { x: bx, y: 0.22, z: 0 });
      coupler.registerCableLink({
        id: `upper_${i}`, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 },
        bodyB: 'spreader_beam', localAnchorB: { x: bx, y: 0.22, z: 0 },
        restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z)
      });
    }
    [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]].forEach(([cx, cz], i) => {
      const wA = bridge.localToWorld('spreader_beam', { x: cx, y: -0.22, z: cz });
      const wB = bridge.localToWorld('cargo', { x: cx, y: hy, z: cz });
      coupler.registerCableLink({
        id: `leg_${i}`, bodyA: 'spreader_beam', localAnchorA: { x: cx, y: -0.22, z: cz },
        bodyB: 'cargo', localAnchorB: { x: cx, y: hy, z: cz },
        restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z)
      });
    });

    // 2 stacked ISO 20ft containers on yard floor beside transfer lanes
    for (let k = 0; k < 2; k++) {
      const cid = `yard_stack_iso_${k}`;
      bridge.registerDynamicEntity(
        { id: cid, type: 'dynamic', massKg: 18000, position: { x: -11.5, y: 1.2955 + k * 2.592, z: -5.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        [{ name: `${cid}_box`, type: 'box', hx: 3.029, hy: 1.2955, hz: 1.219, friction: 0.55, restitution: 0.05 }],
        { x: 0, y: 0, z: 0 }, { l: 6.058, h: 2.591, w: 2.438 }
      );
    }

    // 20 dynamic shattered wooden crate planks settling on yard floor
    for (let p = 0; p < 20; p++) {
      const pid = `crate_plank_${p}`;
      const row = Math.floor(p / 5), col = p % 5;
      bridge.registerDynamicEntity(
        { id: pid, type: 'dynamic', massKg: 14, position: { x: 10.5 + col * 0.45, y: 0.25 + row * 0.14, z: -4.5 + row * 0.35 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        [{ name: pid, type: 'box', hx: 0.55, hy: 0.025, hz: 0.11, friction: 0.62, restitution: 0.08 }],
        { x: 0, y: 0, z: 0 }, { l: 1.1, h: 0.05, w: 0.22 }
      );
    }

    const state = { L: 12.192, W: 2.438, H: 2.591, weight: 26, cargoType: 'iso40', isoCode: '42G1', transportMode: 'trailer_to_trailer' };
    const il = createTwistlockInterlockState({ mode: 'trailer_to_trailer', isIsoContainer: true, layout });
    const transport = createTransportMultibodyController(null);
    transport.mountIntoBridge(bridge, state, layout, il);
    const drapeCollider = coupler.buildGravityDrapeCollider(state);

    for (let w = 0; w < 45; w++) {
      bridge.stepFrame(1 / 60);
      transport.stepAndSync({ bridge, state, phy: {}, dt: 1 / 60, interlockOverride: il });
      coupler.syncXpbdVisuals(1 / 60, { collide: drapeCollider, iterations: 6 });
    }

    const samples = [];
    for (let f = 0; f < frames; f++) {
      const t0 = performance.now();
      bridge.stepFrame(1 / 60);
      transport.stepAndSync({ bridge, state, phy: {}, dt: 1 / 60, interlockOverride: il });
      coupler.syncXpbdVisuals(1 / 60, { collide: drapeCollider, iterations: 6 });
      if (injectFrameCostMs > 0) spinWallClockMs(injectFrameCostMs);
      samples.push(performance.now() - t0);
    }
    const { p50, p95, maxMs } = summarizeFrameSamples(samples);
    return {
      pass: p95 <= HEAVY_BENCH_BUDGET_P95_MS,
      p50, p95, maxMs,
      frames, substeps, injectFrameCostMs,
      bodies: bridge.bodyIds.size,
      joints: bridge.backend.joints.size,
      description: '2 trailers + 2 tractors + H-Beam + 6 XPBD cables + 20 shattered crate planks + 2 stacked containers'
    };
  } finally { bridge.dispose(); }
}
