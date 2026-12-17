# KHO LƯU TRỮ LỊCH SỬ ĐẦY ĐỦ (CUỐN CHIẾU TỰ ĐỘNG TỪ HISTORY.MD — 0 MẤT DỮ LIỆU)
<!-- ARCHIVE_START -->

## 2026-12-15 23:39 [feat] v8.7: Beat-Grid 100BPM MP3 sync, Master Envelope NDC<=0.75 & Telephoto 26deg Single Camera Authority, Exclusive Show-One Overlay & 4-combo 12-shot 1080p audit
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: 17a54fb
- File: DemoBeatGridSpec.js,DemoMasterEnvelopeSolver.js,DemoBeatCinemaDirector.js,DemoSmartOverlayScheduler.js,PortSopChoreographyCompiler.js,TraitDrivenDemoRunner.js,DemoDirector.js,DemoPrewarmAndAntiCull.js

## 2026-12-15 23:22 [fix] v8.6B: restore solid tractor rear & STS geometry, sync ISO 1161 8-lock Twin-Lift & GLB trailer pockets, activate live 3-DOF trailer suspension
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: e79b170
- File: ConcaveGlbSubMeshSplitter.js,hoist_contacts.js,StsSpreaderMeshBuilder.js,TwistlockAlignmentSolver.js,TransportCompatibilityMatrix.js,TrailerTwistlockVisuals.js,TrailerSuspensionVisualRig.js,TransportMultibodyPhysics.js,UnifiedPhysicsRuntime.js

## 2026-12-15 22:33 [feat] SafeLift3D v8.6 Zero-Lag Beat-Synced Adaptive Cinema Demo (60.3/60.4 FPS, DPR>=1.0, Anti-Cull, Show-Then-Hide TTL, Beat Frustum-Fit)
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: 9b486cf
- File: DemoPrewarmAndAntiCull.js, DemoSmartOverlayScheduler.js, DemoBeatCinemaDirector.js, DemoDirector.js, DemoCameraRig.js, DemoStsAndParabolicRunner.js, CableDynamicsXPBD.js, SlingStaticDrawCache.js, draw_update.js

## 2026-12-15 21:29 [fix] SafeLift3D v8.4: Zero-Offset Trailer Twistlock & Corner Casting Alignment (SSOT TwistlockAlignmentSolver, 100% static twistlock hide across 17 trailer GLBs, bolsterCenterWorld suspension fix & 6-combo 0.00mm 3D visual audit)
- Nhánh: feat/safelift3d-v8-4-twistlock-zero-offset | Commit trước đó: 21060ad
- File: TwistlockAlignmentSolver.js,TrailerTwistlockPlacementHelper.js,TractorTrailerCoupler.js,TrailerTwistlockVisuals.js,TransportRigBuilder.js,TrailerSuspensionVisualRig.js,TransportPhysicsProfile.js,TwistlockJointConstraintBuilder.js,TransportMultibodyPhysics.js,TransportScenarioPanel.js,v84_twistlock_17trailers_alignment.test.js,v84_twistlock_visual_audit.spec.js

## 2026-12-15 20:56 [feat] SafeLift3D v8.3: Realistic Chassis Landing (4-phase ground vs 7-phase skeleton trailer, 2-DOF inertia lag, Over-Travel Slack-Off, Landing Pin interlock, 2-stage suspension rebound, CHASSIS_BOLSTER_SIGHTLINE & 2 CC0 audio cues)
- Nhánh: feat/safelift3d-v8-3-realistic-chassis-landing | Commit trước đó: 86e7f00
- File: ChassisLandingProfile.js,TrailerSuspensionPhysics.js,TrailerSuspensionVisualRig.js,StsLandingPinAndSlackController.js,StsSpreaderSeating.js,StsHeadblockAndTwistlock.js,DemoShotGrammar.js,DemoMechanicalAudioCues.js,ChassisLandingDemoBridge.js,DemoStsAndParabolicRunner.js,DemoSmoothTransitions.js,TraitDrivenDemoRunner.js,DemoTransportActions.js,PortSopChoreographyCompiler.js,l2_chassis_landing_interaction.test.js

## 2026-12-15 20:26 [feat] Hoan tat SafeLift3D v8.2 Chang 3 (Production-Truth Bridge): diet #8/#19/#101/#107 (14/14 Dual Probe 0.0mm U1), sua Oracle U3 Loai B + Mutation Test 3/3, Benchmark canh nang Pha 5F (p95=3.29ms, 52.2 FPS Chromium), Ablation Pha 5G (-87L lop va chet), 2x24 Regression 21/24 (0/24 diff), Pairwise 30/55 ca chạy vật lý thật (25 ca hàng dự án mở rộng chưa có mô hình headless), Sealed Holdout 201..224 18/24 (0 sua code sau mo), test:physics 39/39, test:aaa 4/4, auto_verify 6/6 (109/109 Vitest), LOCK_DIFF=0
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: 9f34e1e
- File: ProductionColliderBuilder.js,AaaUniversalPhysicsOracle.js,l4_oracle_u3_mutation.test.js,v82_heavy_scene_benchmark.mjs,v82_heavy_scene_fps.spec.js,v82_sealed_holdout_manifest.json,V82_ABLATION_REPORT.md,CHAOS_PHYSICS_AUDIT_V80.md,V82_INTEGRITY_AUDIT.md,physics_report.md

## 2026-12-15 19:24 [feat] v8.2 Stage 2 (Pha 5C+5D): 19/24 Chaos Fuzzer PASS (up from 16/24), 13/14 Dual Probe U1=0mm, 36/36 test:physics PASS (6/6 L1 bridge, 0 coarse contracts), 4/4 test:aaa PASS, 0 LOCK & 0 Oracle diff
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: 872d976
- File: TransportPhysicsProfile.js,TransportMultibodyPhysics.js,ProductionColliderBuilder.js,UnifiedOogAndBeamSync.js,UnifiedHandoverController.js,AaaSceneRealityWatchdog.js,FailureLabQuickPopover.js,bake_fleet_parts_helper.mjs,V82_DUAL_PROBE_DIAGNOSTIC.md

## 2026-12-15 18:59 [feat] v8.2 Stage 1 (Pha 5A+5B): 24/24 bit-exact browser determinism, ProductionColliderBuilder SSOT, 6 L1 production-bridge tests (4 PASS/2 RED), dual Collider-Mesh probe & tightened contract-gate (0 LOCK diff)
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: 6012b7c
- File: ProductionColliderBuilder.js,V82DualMeasurementProbe.js,l1_production_bridge.test.js,v82_dual_probe_diagnostic.spec.js,V82_INTEGRITY_AUDIT.md,V82_DUAL_PROBE_DIAGNOSTIC.md

## 2026-12-15 18:37 [fix] v8.1 FINAL_V81 polish: sync pipe flange+cradle & baked ISO bottom colliders, align FlatRack deckTopLocalY, add deterministicStepMode & STS_Direct free-fall release (0 LOCK diff, 6/6 auto_verify, 4/4 test:aaa)
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: fab2141
- File: UniversalSolidColliderSync.js,UnifiedOogAndBeamSync.js,UnifiedPhysicsRuntime.js,CargoPhysicsProfileRegistry.js,MainAnimationLoop.js,FailureLabQuickPopover.js,v80_chaos_physics_fuzzer.spec.js

## 2026-12-15 18:19 [feat] SafeLift3D v8.1 Physics Truth & Self-Verifying Pipeline (Pha 0-4): 30/30 L0-L4, 106/106 SI Contracts, test:physics p95=2.91ms, replay CLI, new:physics-feature scaffold, 6/6 auto_verify PASS
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: 15e5a21
- File: scripts/run_physics_gate.mjs,scripts/replay_physics_case.mjs,scripts/new_physics_feature.mjs,scripts/auto_verify.ps1,src/rigging/UniversalSolidColliderSync.js,STATE.md,package.json

## 2026-12-15 16:39 [feat] SafeLift3D v8.0 emergent single-truth physics, gravity-plane cables, multi-part crate destruction & anti-cheat Chaos Fuzzer
- Nhánh: feat/safelift3d-v8-0-emergent-physics-and-chaos-qa | Commit trước đó: 20f94a2
- File: AaaUniversalPhysicsOracle.js,UniversalSolidColliderSync.js,ConcaveGlbSubMeshSplitter.js,PhysicsAuthorityGuard.js,DestructibleCrateAssembler.js,SlackCatenaryArc.js,CableArcLengthGuard.js,v80_chaos_physics_fuzzer.spec.js

## 2026-12-15 11:38 [feat] v7.3B Structured AAA Destruction: 1:1 chain C-half-links, container door burst + gravity-draped broken stubs, wooden crate shatter revealing PBR pump/motor + floor shackles, 100% Reset
- Nhánh: feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography | Commit trước đó: 7ab746f
- File: src/rigging/destruction/*, src/rigging/BrokenCableWhipXPBD.js, src/rigging/DynamicRuptureHandler.js, src/rigging/UnifiedPhysicsRuntime.js, src/rigging/TwoWayCableCoupler.js, src/rigging/UnifiedCableSync.js, src/core/TractorTrailerCoupler.js, src/sim/physics/footprint_rig.js, e2e/v73b_structured_destruction.spec.js

## 2026-12-15 09:57 [fix] v7.3A: Hoan tat kiem toan 3D sub-mesh & triet tieu 100% loi nhom A/B/C (0/0/0), xanh test:aaa 4/4 & auto_verify 5/5 (0 cham LOCK)
- Nhánh: feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography | Commit trước đó: 9ae44d0
- File: TransportCompatibilityMatrix.js,TractorTrailerCoupler.js,TransportRigBuilder.js,BrandDecalHelper.js,UnifiedShackleSync.js,UnifiedCableSync.js,BeamSeedingAndAttach.js,StsHeadblockAndTwistlock.js,ChainLinkInterlockMath.js,park_apply.js,GearAutoSizingAndOverstretch.js,TraitDrivenDemoRunner.js,TransportImpactDestruction.js,AaaSubMeshAndJointAuditor.js,aaa_reality_matrix_audit.spec.js

## 2026-12-15 08:43 [feat] v7.2.1 Intel Arc GPU + 4-worker parallel Playwright + Live Progress/ETA reporters + E2E cleanup & UI cluster fix (test:aaa 25.62s 4/4 PASS, 10 E2E 59.18s 30/30 PASS, 97 Vitest 83.32s)
- Nhánh: feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography | Commit trước đó: aa0cf80
- File: playwright.config.js,e2e/aaa_watchdog_helpers.js,e2e/aaa_visual_physics_watchdog.spec.js,scripts/vitest_progress_reporter.mjs,scripts/playwright_progress_reporter.mjs,scripts/auto_verify.ps1,src/ui/FiveTabFlowEnhancer.js,src/ui/SmartRiggingDockController.js,src/ui/RandomScenarioSandboxPanel.js,e2e/layout.spec.js,e2e/seo-and-platform.spec.js,e2e/saas-accessibility.spec.js,e2e/safelift3d_32_iso_library.spec.js,package.json,.gitignore

## 2026-12-15 08:19 [feat] SafeLift3D v7.2: Trait-Driven Port SOP Choreography (EntityTraitRegistry, PortSopChoreographyCompiler, DemoActuatorInterpolator, 5 CC0 Mechanical Audio Cues, 6-Shot DemoShotGrammar, TraitDrivenDemoRunner, 10 SOP combos test 8/8 + npm run test:aaa 4/4 PASS 0 vi pham, 0 LOCK touch)
- Nhánh: feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography | Commit trước đó: 160339e
- File: src/core/demo/EntityTraitRegistry.js, src/core/demo/PortSopChoreographyCompiler.js, src/ui/demo/choreography/DemoActuatorInterpolator.js, src/ui/demo/choreography/DemoMechanicalAudioCues.js, src/ui/demo/choreography/DemoShotGrammar.js, src/ui/demo/choreography/TraitDrivenDemoRunner.js, src/ui/demo/DemoDirector.js, src/ui/demo/DemoCameraRig.js, src/ui/demo/DemoHudOverlay.js, test/v72_trait_driven_port_demo_choreography.test.js

## 2026-12-15 01:43 [fix] SafeLift3D v7.1.1: Triet tieu 5 loi 3D/vat ly that tu AAA Watchdog (CoG -Y, Trailer/Tipper floor clamp + pitch guard, CableArcLengthGuard 1-chieu, xoa double-render/PMREM Demo 2 xe) -> npm run test:aaa 4/4 PASS 0 vi pham, auto_verify 5/5 xanh, 0 cham LOCK
- Nhánh: feat/safelift3d-v7-1-aaa-watchdog-test-audit | Commit trước đó: b239cd4
- File: src/rigging/CableArcLengthGuard.js, src/graphics/CoGGizmoHelper.js, src/graphics/TrailerSuspensionVisualRig.js, src/graphics/MeshPenetrationGuard.js, src/rigging/TransportMultibodyPhysics.js, src/sim/rigging/draw_update.js, src/graphics/TransportRigBuilder.js, src/graphics/TrailerTwistlockVisuals.js, src/graphics/SceneRenderer.js, e2e/aaa_visual_physics_watchdog.spec.js

## 2026-12-15 00:30 [feat] v7.1 AAA Physics & 3D Visual Reality Watchdog (1920x1080): 6 AAA rules probe (?aaa_probe=1), analytical ground-truth + 46 GLB + 142 fleet audit, 1080p E2E watchdog + AAA_DEFECT_REPORT.md, pruned 28 redundant legacy tests (96/96 Vitest 552/552 PASS, 0 LOCK touch)
- Nhánh: feat/safelift3d-v7-1-aaa-watchdog-test-audit | Commit trước đó: fdc29cf
- File: AaaSceneRealityWatchdog,AaaWatchdogRules,boot.js,aaa_mechanics_ground_truth.test.js,v70_*.test.js,aaa_defect_reporter.mjs,aaa_visual_physics_watchdog.spec.js,package.json,AAA_DEFECT_REPORT.md

## 2026-12-14 23:59 [feat] v7.0 Unreal AAA Physics Sandbox: UniversalSocketAndLockGraph (ISO 1161 250kN + Padeye/Shackle), Rapier Contact-Pair trailer load solver, minimal [LOCK-01] Active Anti-Sway + finite hoist accel (re-locked), StochasticScenarioEngine (Mulberry32 50-Seed Chaos Monte-Carlo) + RandomScenarioSandboxPanel & Black-Box Scorer
- Nhánh: feat/safelift3d-v7-0-unreal-aaa-autonomous-multibody-sandbox | Commit trước đó: 4068390
- File: UniversalSocketAndLockGraph,PerTrailerContactForceSolver,RiggingMultibodyBridge,UnifiedHandoverController,UnifiedPhysicsRuntime,XpbdFrameOrchestrator,StochasticScenarioEngine,RandomScenarioSandboxPanel,boot.js,v70_*.test.js
---
## [Archive Summary] Lịch sử các mốc v3.0 → v6.2 (2026-11-15 → 2026-12-14)
- **v6.0 → v6.2:** Điểm nâng Cargo-Centric UnifiedLiftDatumSolver, nhún 3-DOF độc lập Xe A/B (PerTrailerContactForceSolver), TrailerTwistlockQuickBar 4 góc FL/FR/RL/RR, Auto-Contrast WCAG, Workspace 16:9 & SEO/GEO llms.txt.
- **v5.0 → v5.9:** 63 .glb Meshopt (18 Đầu kéo × 32 Rơ-moóc = 142 cặp 4/4 cổng), 6 dòng thiết bị QC/STS từ STS.html (60 FPS Singleton PBR), 35 mã Container ISO + 70 Tem/Seal 3D & 16 vùng Anatomy Inspector, Demo Parabol 8 Hồi.
- **v3.0 → v4.7:** Nền tảng Physics Quarantine Rapier3D WASM + XPBD (1/60s), 46 .glb Container v8, Khung OHF +2.0m, Xưởng /studio/ tách chunk riêng, Ngăn kéo 6 Tab, GPU Adaptive 3A, tích hợp AI Start Kit Pro V8.2.
- *Xem toàn văn từng commit cũ tại uto_memory/archive/HISTORY_ARCHIVE_PRE_V7.md.*
