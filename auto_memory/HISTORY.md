# Nhật ký thay đổi (mới nhất Ở TRÊN CÙNG). Ghi bằng scripts/auto_log.ps1, không sửa tay.
<!-- LOG_START -->

## 2026-12-16 13:33 [docs] Pha 0.2: bisect (17a54fb v8.6B dau tien xau, d4ab01f v8.7.2 + 5cb0a15 v8.9 gop them), do kep collider/mesh, Fleet-Pair audit DO 117/142, FPS A/B khong thay hoi quy v9.0, sua 55/55
- Nhánh: feat/safelift3d-v9-0-tactical-ui | Commit trước đó: d9207ea
- File: test/physics_truth/helpers/fleet_pair_audit.js, test/physics_truth/l2_fleet_pair_static_audit_quick.test.js, test/chaos/*, auto_memory/CHAOS_PHYSICS_AUDIT_V80.md

## 2026-12-16 12:47 [feat] Pha 0.1b cong do hieu nang moi (warm-up, trung vi N=5, calib, PASS/FAIL/INCONCLUSIVE, test:perf:browser, guard bao cao) + Pha 0.2 buoc 1 fuzzer HEAD 13/24 vs FINAL_V82 21/24
- Nhánh: feat/safelift3d-v9-0-tactical-ui | Commit trước đó: cf62db8
- File: scripts/perf/*, scripts/run_physics_gate.mjs, scripts/run_perf_browser.mjs, scripts/lib/physics_report_commit_guard.ps1, test/perf_verdict.test.js, scripts/v90_fuzzer_compare.mjs

## 2026-12-16 09:12 [feat] SafeLift3D v8.8: Full-Viewport Edge-to-Edge UX, Instant 6-Family STS 3D Showcase, Human-First Cai Mep Story (0% CMIT/E-E-A-T/PII), Painted-On 3D Stencil & 5x 1920x1080 Audit
- Nhánh: feat/safelift3d-v8-8-fullwidth-ux-stencil-story | Commit trước đó: d4ab01f
- File: index.html, vi/index.html, academy/index.html, vi/cam-nang/index.html, gallery/index.html, vi/thu-vien-mau/index.html, src/seo/landing.css, src/academy/academy.css, src/academy/academy_sts_lab.css, src/academy/academy_sts_overview_cards.js, src/academy/academy_renderer.js, src/academy/academy_sts_lab.js, src/academy/academy_sts_lab_ui.js, src/seo/geo_structured_data.js, public/llms.txt, src/graphics/BrandDecalHelper.js, src/saas/viewport_watermark.js

## 2026-12-16 08:48 [fix] v8.7.2: ISO 1:1 fixed scale & uniform 1.05m circular wheels, live STS Flippers SOP (down->lock->up), visible Trailer A unlock before lift & 0 mid-air release on Trailer B
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: 2fa587c
- File: IsoFleetScaleNormalizer.js, VehicleWheelNormalizer.js, ConcaveGlbSubMeshSplitter.js, StsDemoStateRunner.js, DemoCraneMotionProfile.js, StsTransformAuthority.js, hoist_contacts.js, step_engine.js, PerTrailerContactForceSolver.js, TrailerSuspensionVisualRig.js, v872_iso_scale_wheels_flippers_and_seat.test.js

## 2026-12-16 00:55 [feat] SafeLift3D v8.7.1 STS-Correct Demo Physics: Single Transform Authority (<=2 writers), Load-Centric Datum Driver, 17-state Guard-Driven STS FSM, fixed-step DEMO-P1..P6 & 8-combo pairwise E2E matrix (0 violations)
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: 2029265
- File: src/rigging/StsTransformAuthority.js,src/core/demo/LoadCentricDatumDriver.js,src/core/demo/StsDemoStateMachine.js,src/ui/demo/choreography/StsDemoStateRunner.js,src/debug/AaaDemoPhysicsRules.js,test/v871_demo_physics_rules_and_fsm.test.js,e2e/v871_sts_demo_physics_matrix.spec.js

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

## 2026-12-14 23:45 [feat] v6.2: TrailerTwistlockQuickBar (Rig A/B + 4 corners FL/FR/RL/RR) on Floating Dock & Top Menu, strict isTrailerCompatibleWithCargo (block 20ft on 40/45ft), Demo Act 4 STS 4-leg Pad-Eye sync & Cinema Demo HUD 100% HỒI 1..8 viewport fit
- Nhánh: draft/safelift3d-v6-2-trailer-twistlock-dock-sts-sync-demo-hud | Commit trước đó: 0977852
- File: TrailerTwistlockQuickBar,SmartRiggingDockController,workspace_16x9_dock.css,TransportScenarioPanel,TransportCompatibilityMatrix,TractorTrailerCoupler,TrailerTwistlockInterlock,DemoStsAndParabolicRunner,DemoTransportActions,StsUnifiedPhysicsAdapter,demo_cinematic.css,v62_*.test.js,v61_*.spec.js

## 2026-12-14 23:14 [feat] v6.1: Cargo-Centric UnifiedLiftDatumSolver (Hook<->STS parity + Twistlock unlock interlock), PerTrailerContactForceSolver & 3-DOF isolated Truck A/B suspension, WCAG Auto-Contrast Container Engine (Tab 3 & /app/) & Full-Width 16:9 with 0px bottom dock overlap
- Nhánh: draft/safelift3d-v6-1-cargo-datum-parity-truck-physics-autocontrast-16x9 | Commit trước đó: ed779e6
- File: UnifiedLiftDatumSolver,PerTrailerContactForceSolver,TrailerSuspensionPhysics,TrailerSuspensionVisualRig,TransportMultibodyPhysics,SmartContainerColorPolicy,FleetContrastThemeController,academy_sts_lab*,landing.css,academy.css,SmartRiggingDockController,v61_*.test.js,v61_*.spec.js

## 2026-12-14 22:40 [feat] v6.0: Uniform 4-5m Parabolic + 10Hz Demo, 2nd-order TrailerSuspensionPhysics/VisualRig, 16:9 Workspace + Smart Toggle Dock, 4-Group 3D Contrast + Subtle Edges 28deg + Neutral Studio & GEO/SEO JSON-LD @graph + E-E-A-T + llms.txt
- Nhánh: draft/safelift3d-v6-0-suspension-16x9-contrast-geo | Commit trước đó: 6a7d4c9
- File: TrailerSuspension*,DemoCraneMotionProfile,DemoStsAndParabolicRunner,DemoDirector,SmartRiggingDockController,workspace_16x9_dock.css,FleetContrastThemeController,VisualContrastPopover,CadEdgesAndStudioEnv,HorizonSkyDome,llms.txt,geo_structured_data.js,index.html,vi/index.html,v60_*.test.js

## 2026-12-14 22:04 [feat] v5.9: 60 FPS STS Perf (Singleton PBR <0.01ms, Lazy Build, shadowCasters<=69, Idle Sleep, purge 3 v5.7 files), 35-code Real ISO GLB Tab 3 & 5-Phase Parabolic + STS Dock/Release Demo
- Nhánh: draft/safelift3d-v5-9-perf-iso-glb-sts-lab-realistic-parabolic-demo | Commit trước đó: c791d2e
- File: StsPbrTextures,StsPbrMaterials,StsGeometryPrimitives,StsSuiteLazyFactory,StsSuiteAssembler,StsSpreaderMeshBuilder,StsIsoCargoCatalogHelper,academy_sts_lab*,DemoCraneMotionProfile,DemoStsAndParabolicRunner,Demo*,v59_*.test.js

## 2026-12-14 21:26 [feat] SafeLift3D v5.8: xoa sach 100% STS cu va tai cau truc tron ven 1:1 6 dong thiet bi QC/STS tu STS.html cho ca Tab 3 /academy/ va /app/
- Nhánh: draft/safelift3d-v5-8-full-sts-suite-6families-purge-legacy | Commit trước đó: 02ca283
- File: src/core/sts/*,src/graphics/sts/*,src/academy/academy_sts_lab*,src/sim/cargo/meshes/StsSpreaderMeshBuilder.js,src/sim/cargo/meshes/RiggingMassBreakdown.js,src/sim/session/modules/StsSuiteControlsUi.js,test/v58_sts_complete_6family_suite.test.js

## 2026-12-14 20:46 [feat] SafeLift3D v5.7: Dual STS.html integration (Academy Tab 3 Lazy-Load + 100% /app/ STS & 40T Pad-Eyes), 4-stage Tipper rig 0-45deg, 17-trailer Clear Deck Envelope + real sub-mesh AABB, Full-Track 8-Act Beat Demo (165s) & archive STS.html
- Nhánh: draft/safelift3d-v5-7-sts-dual-integration-zero-clip-full-demo | Commit trước đó: 96fdd3a
- File: StsSpreaderIsoSpecs.js,StsSpreaderIsoBuilder.js,academy_sts_lab.js,StsSpreaderMeshBuilder.js,TrailerTipperRig.js,MeshPenetrationGuard.js,DemoTimelineScript.js,DemoTransportTimeline.js,DemoDirector.js

## 2026-12-14 20:03 [feat] Hoan tat SafeLift3D v5.6: khoa khit gu <=3mm, diet trung EMPTY LIFT ONLY, dan than tru 24x8 & chom cau 12x12 ISO Tank, bat 100% Ngang STS 3D CAD moi (?v=v56), dai tu Demo dien anh 6 goc quay/4 kich ban, xoa 2 shim chet & xanh 6/6 cong (116/116 Vitest 649 tests + Playwright 1080p 3/3)
- Nhánh: draft/safelift3d-v5-6-sts-cad-zero-offset-cinematic-demo | Commit trước đó: 544f333
- File: TractorTrailerCoupler.js,TransportRigBuilder.js,TrailerTwistlockVisuals.js,CurvedSurfaceDecalHelper.js,SurfaceConformalDecal.js,ContainerMaritimeTagsHook.js,SafeLiftTagCatalog.js,MaritimeTagRandomizer.js,StsFleetCatalog.js,StsFleetCadLoader.js,StsSpreaderMeshBuilder.js,StsAndBeamModeUi.js,DemoTransportTimeline.js,DemoTimelineScript.js,DemoCameraRig.js,DemoSmoothTransitions.js,DemoTransportActions.js,DemoDirector.js,DemoHudOverlay.js,SYSTEM_3D_SPECS_AND_LINKING_SPEC.md,v56_twistlock_align_tank_sts_and_cinematic_demo.test.js

## 2026-12-14 19:04 [feat] SafeLift3D v5.5: Va 8 anh loi (Gu Twistlock Raycast bolster + an da ke, 45G1 diet trung HC, Bay R2 >=56mm, UN 4 chu so, ISO Tank khung gia do trang, 29P0 CSC Compact + OOG khit san go) & Dai tu Demo v5.5 (bo nen doc 0 deg + nhanh Xe/Mooc, 6/6 cong PASS)
- Nhánh: draft/safelift3d-v5-5-visual-polish-and-demo-overhaul | Commit trước đó: cb7f918
- File: TrailerTwistlockVisuals.js, TransportRigBuilder.js, JobsiteSiteVisuals.js, IsoDoorStencilRenderer.js, DynamicDataPlateRenderer.js, SurfaceConformalDecal.js, ContainerMaritimeTagsHook.js, ContainerAnatomyInspectorUi.js, DemoTransportActions.js, DemoTimelineScript.js, DemoSmoothTransitions.js, DemoCameraRig.js, DemoSceneActions.js, DemoDirector.js, v55_visual_polish_and_demo_overhaul.test.js

## 2026-12-14 18:10 [feat] SafeLift3D v5.4: Ma tran khop noi 4/4 cong (Ro-Ro 3 manh, SPMT 1-1, 0mm xuyen lop/gam), bo loc UI 2 chieu, va shared-GPU dispose, du 35/35 ma ISO, bien CSC/Tank dong & Bolt Seal tay gat Rod #3 (6/6 cong PASS)
- Nhánh: draft/safelift3d-v5-4-strict-linking-and-iso-profiles | Commit trước đó: 78390bc
- File: TransportCompatibilityMatrix.js, TransportRigLoader.js, TransportRigBuilder.js, TransportScenarioPanel.js, DynamicDataPlateRenderer.js, IsoDoorGeometryLayout.js, SafeLiftTagCatalog.js, MaritimeTagRandomizer.js, ContainerMaritimeTagsHook.js, v54_strict_coupling_and_35iso_tags.test.js

## 2026-12-14 17:23 [feat] Hoan tat SafeLift3D v5.3: Dai tu vat ly AAA da vat the Dau keo-Ro-mooc (Single-World Rapier3D CCD substeps=8, trong luong thuc 18+32, khop Kingpin 0mm, Hard Floor Guard, but gay 125kN, mop luoi & Reset 100%, 2 xe A/B, khoa lai LOCK-01, 6/6 cong xanh)
- Nhánh: draft/safelift3d-v5-3-aaa-transport-physics | Commit trước đó: de27a78
- File: src/core/physics-world/RapierBackend.js, src/core/physics-world/RiggingMultibodyBridge.js, src/core/TransportPhysicsProfile.js, src/rigging/TransportMultibodyPhysics.js, src/rigging/TransportImpactDestruction.js, src/ui/TransportHazardHud.js, src/ui/TransportScenarioPanel.js, src/sim/session/modules/FullResetHealHelper.js, test/v53_aaa_transport_multibody_physics.test.js, e2e/v50_fleet_decals_twistlock.spec.js

## 2026-12-14 16:58 [feat] Hoan tat SafeLift3D v5.2: Giai ma ISO 6346 Mod-11 35 ma, cua sau 4 khoang Bay L1/L2/R1/R2, khoa be mat 0mm bay & ISO Tank ne thang, 2 vi tri Seal Rod #3 va Interactive Anatomy Inspector /academy/ & /app/ (6/6 cong xanh)
- Nhánh: draft/safelift3d-v5-2-iso6346-anatomy-surface-lock | Commit trước đó: e7f2e1f
- File: src/core/Iso6346Decoder.js, src/core/ContainerAnatomyCatalog.js, src/graphics/IsoDoorGeometryLayout.js, src/graphics/IsoDoorStencilRenderer.js, src/graphics/SurfaceConformalDecal.js, src/graphics/ContainerMaritimeTagsHook.js, src/graphics/ContainerAnatomyHotspots.js, src/ui/ContainerAnatomyInspectorUi.js, src/ui/ContainerAnatomyAppBridge.js, test/v52_iso6346_inspector_and_surface_lock.test.js, e2e/v50_fleet_decals_twistlock.spec.js

## 2026-12-14 16:22 [feat] Hoan tat SafeLift3D v5.1: Gu Twistlock ISO 1161 4 goc, Tem bam mat & uon cong ISO Tank, khe ho quay cua 576 cap SAE J701, Vat ly 6-DOF Rapier3D xe-mooc & tinh gon repo (6/6 cong xanh)
- Nhánh: draft/safelift3d-v5-1-physics-twistlock-decals | Commit trước đó: 84a0489
- File: test/v51_twistlock_conformal_tractor_physics.test.js, e2e/v50_fleet_decals_twistlock.spec.js, src/core/TransportPhysicsProfile.js, src/rigging/TransportMultibodyPhysics.js, src/graphics/CurvedSurfaceDecalHelper.js, src/graphics/TrailerTwistlockVisuals.js

## 2026-12-14 15:32 [feat] SafeLift3D v5.0: Maritime Decals, 13 STS Fleet CAD, 18x32 Coupled Tractor-Trailer Fleet & Mandatory Twistlock Interlock
- Nhánh: draft/safelift3d-v4-7-physics-perf-133007122026 | Commit trước đó: 63660c9
- File: public/models/*, src/core/*, src/graphics/*, src/ui/TransportScenarioPanel.js, test/v50_fleet_decals_twistlock.test.js, e2e/v50_fleet_decals_twistlock.spec.js

## 2026-12-14 14:42 [feat] SafeLift3D v4.7: hoan tat dam nhieu tang 4/8 nhanh, dong bo ma sat mua/Tagline vao normal_hoist, toi uu 468 shadow casters (<1200) & Zero-Alloc contactLocals, dong bo test Kit V8.2, sach 100% VI Tab 6 & xanh 6/6 cong
- Nhánh: draft/safelift3d-v4-7-physics-perf-133007122026 | Commit trước đó: 67b73a7
- File: test/kit_governance_and_scripts.test.js,scripts/auto_map.ps1,scripts/auto_check.ps1,src/sim/physics/beams/MultiTierRiggingLayout.js,src/sim/physics/beams/BeamRestAndVisuals.js,src/sim/physics/beams/BeamSolidDepenetration.js,src/sim/physics/beams/HookTautSyncAndStateHelpers.js,src/sim/physics/footprint_rig.js,src/sim/physics/hoist_contacts.js,src/sim/session/prelift_reset.js,src/rigging/NormalHoistPhysicsSync.js,src/sim/physics/beams/XpbdFrameOrchestrator.js,src/sim/physics/beams/XpbdGroundAndDamping.js,src/sim/rigging/pool/ArticulatedSlingPoolFactory.js,src/sim/rigging/pool/HookBlockAndPoolBuilder.js,src/sim/physics/beams/CargoContactsAndBridleBalance.js,src/core/TaglineAndObstacleEngine.js,e2e/safelift3d_v4_aaa.spec.js,test/v47_multitier_and_perf.test.js

## 2026-12-07 14:11 [feat] Kiem toan Red-Team & gia co toan dien AI Start Kit Pro V7.5: dong bo 4 file auto_kit, du 18 cap Skills/Rules, them cong anti-drift + _INBOX_HTML + Firebase tong quat trong auto_check, chong treo Playwright --reporter=list + sua nhan trung thuc PowerShell 5.1 trong auto_verify, Zero-Edit _KIT_UPGRADE_SYNC (82 file) & bo test kit_governance_and_scripts.test.js (108/108 Vitest 612 tests + Playwright xanh)
- Nhánh: draft/safelift3d-v4-7-physics-perf-133007122026 | Commit trước đó: afaf7a1
- File: auto_kit/debug.md,auto_kit/upgrade.md,auto_kit/ship.md,auto_kit/secure.md,.agents/skills/*,.cursor/rules/*,scripts/auto_check.ps1,scripts/auto_handoff.ps1,scripts/auto_verify.ps1,scripts/auto_export_kit_sync.ps1,test/kit_governance_and_scripts.test.js,docs/AI_START_KIT_PRO_UPGRADE_AUDIT.md

## 2026-12-07 14:00 [feat] Bo sung _INBOX_HTML/ cho file HTML tinh nang moi, scripts/auto_export_context.ps1 xuat goi 1 file hoi AI ngoai (che PII 1B), va scripts/auto_export_kit_sync.ps1 dong goi nguoc ve repo AI START KIT PRO (V7.5)
- Nhánh: draft/safelift3d-v4-7-physics-perf-133007122026 | Commit trước đó: afaf7a1
- File: _INBOX_HTML/README.md,.gitignore,scripts/auto_export_context.ps1,scripts/auto_export_kit_sync.ps1,scripts/auto_map.ps1,scripts/auto_check.ps1,scripts/auto_backup.ps1,scripts/manual_ban_giao.ps1,auto_kit/upgrade.md,AGENTS.md,.cursor/rules/auto_kit.mdc,LENH_AT.md,docs/AI_START_KIT_PRO_UPGRADE_AUDIT.md

## 2026-12-07 13:53 [feat] Bo sung 4 thoi quen van hanh vao AI Start Kit Pro V7.4: tram tiep suc doi Gmail (auto_handoff.ps1 + HANDOFF.md), ghim mac dinh Cloud + xac nhan main, Che do CLEAR ban giao 5 nhom Leak Scanner, va quy trinh ghep file HTML tinh nang moi (upgrade.md Phan 0B)
- Nhánh: draft/safelift3d-v4-7-physics-perf-133007122026 | Commit trước đó: afaf7a1
- File: scripts/auto_handoff.ps1,auto_memory/HANDOFF.md,scripts/auto_check.ps1,scripts/manual_ban_giao.ps1,auto_kit/cloud.md,auto_kit/handover.md,auto_kit/upgrade.md,AGENTS.md,.cursor/rules/auto_kit.mdc,LENH_AT.md,docs/AI_START_KIT_PRO_UPGRADE_AUDIT.md

## 2026-12-07 13:45 [docs] Kiem toan & nang cap he thong bo nho + tu kiem chung AI Start Kit Pro (auto_map bo tran 500 file + doc LOCKED tu STATE, auto_check them cong 24KB/CONTEXT/LOCKED, them auto_verify.ps1 6 cong, cap nhat AGENTS/upgrade.md va tai lieu doi chieu)
- Nhánh: draft/safelift3d-v4-7-physics-perf-133007122026 | Commit trước đó: afaf7a1
- File: scripts/auto_map.ps1,scripts/auto_check.ps1,scripts/auto_verify.ps1,auto_kit/upgrade.md,AGENTS.md,.cursor/rules/auto_kit.mdc,auto_memory/CONTEXT.md,STATE.md,docs/AI_START_KIT_PRO_UPGRADE_AUDIT.md

## 2026-12-05 21:01 [feat] v4.6.1 PRODUCTION: Them o tick dieu khoan, tu xoa tai khoan, va 12 chuoi EN i18n, bat VITE_APP_ENV=production tren Cloudflare Pages
- Nhánh: main | Commit trước đó: 05a78f7
- File: STATE.md,auto_memory/CONTEXT.md,src/saas/account_privacy_delete.js,src/saas/auth_screen.js,src/saas/auth_rate_limit.js,src/saas/workspace_views.js,src/saas/workspace_dashboard.js,src/sim/session/presets/UiDictV4Release.js,src/sim/session/presets/UiI18nEngine.js,src/ui/FiveTabFlowEnhancer.js,test/auth_screen.test.js,e2e/emulator_helpers.js

## 2026-12-05 20:38 [refactor] v4.6.1: Dong bo rule Antigravity+Cursor chong cat 24KB, bat always_on, khoa lai [LOCK-01..06] va xoa code/CSS/HTML/anh chet
- Nhánh: feat/safelift3d-v4-aaa-upgrade | Commit trước đó: e9ebe02
- File: AGENTS.md,GEMINI.md,.agents/rules/*,.cursor/rules/*,STATE.md,app/index.html,src/sim/library/core.js,src/ui/UnifiedPopupOverhaulController.js,test/equipment_bridge_and_cad_vault.test.js

## 2026-12-05 20:09 [feat] Hoan tat SafeLift3D v4.6 (4/4 Buoc, 0 cham LOCK-01..06): khoi phuc luoi 6 Tab 3x2 dung trinh tu truyen luc + phim 1..6 + VI/EN sach 100%, dai tu Tab 3 voi 13 icon SVG 4 tieu muc luoi 2 cot (RiggingEquipmentSvg.js, rigging_cards_6tab.css), nang cap /studio/ keo tha/cham gan tai cau 3D 0mm + nhan 4 goc doi xung (StudioPortDragAttach.js) + anh sang RoomEnvironment CAD sang, xanh 6/6 Cong (107/107 Vitest 607 tests, Playwright 2/2, 4 anh 1080p)
- Nhánh: feat/safelift3d-v4-aaa-upgrade | Commit trước đó: 5863618
- File: app/index.html,src/ui/FiveTabFlowEnhancer.js,src/ui/RiggingEquipmentSvg.js,src/ui/LiftMissionUiController.js,src/styles/rigging_cards_6tab.css,src/sim/session/presets/DrawerAndPanelController.js,src/sim/session/presets/ThemeGraphicsAndPanelsBinder.js,src/sim/session/presets/UiDictCargoRigging.js,src/sim/session/presets/UiI18nEngine.js,src/app/boot.js,studio/index.html,src/studio/studio.css,src/studio/studio_main.js,src/studio/StudioPortDragAttach.js,src/studio/StudioPortProtocolStation.js,src/studio/StudioColliderCogStation.js,e2e/safelift3d_v4_aaa.spec.js

## 2026-12-05 19:17 [feat] Hoan tat SafeLift3D v4.5 (4/4 Pha, 0 cham LOCK-01..06): chuan the 3.1 + Compact Menu List thanh dinh, tai cau truc 5 Tab chuan ky su + gom cum nut Flat Rack/Container + Accordion Tab 5 (FiveTabFlowEnhancer.js), gan so do SVG sach ban quyen vao Xep Khoi Phuong An (VisualPlanStackSvg.js), thiet ke lai /studio/ kieu Meshy AI nen Xam sang AutoCAD (#E5E9EF) 3 Buoc + sua dut diem lech Collider/CoG/Port khi doi originRule/xoay/scale, xoa sach 9 file thua (-51.5 KB bundle /app/), rut UnifiedPhysicsRuntime.js con 244 dong; xanh 6/6 Cong + 4 anh nghiem thu Playwright 1920x1080
- Nhánh: feat/safelift3d-v4-aaa-upgrade | Commit trước đó: 5abeda3
- File: src/styles/unified_popup_system.css,src/ui/FiveTabFlowEnhancer.js,src/ui/VisualPlanStackSvg.js,src/ui/UnifiedPopupOverhaulController.js,studio/index.html,src/studio/studio.css,src/studio/studio_main.js,src/studio/StudioDatumAndMeshStation.js,src/rigging/UnifiedPhysicsRuntime.js,src/main.js,src/saas/workspace_platform_ext.js,src/sim/library/modules/index.js,src/sim/library/reconstruction_export.js,app/index.html,e2e/safelift3d_v4_aaa.spec.js

## 2026-12-05 18:57 [feat] Hoan tat Kiem toan & Dau noi thuc te 100% (Wiring Audit) SafeLift3D v4.0: noi that EffectComposer SSAO/Bloom + FPS auto-downgrade (AaaPostAndHdriRig <-> SceneRenderer), noi that 3D Pa-lang/Lot goc/Choker + giam ben D/d vao XpbdLoadPublisher, them Waypoint Editor (X/Y/Z/Yaw) + luc Tagline don phuong that (Tab 6) & Dual-Hook len hang that + hook_block_2 (Tab 5), noi ma sat mua (UnifiedEnvironmentSync), mop dinh luoi dent_* + decal san + am thanh CC0 + khoi phuc 100% Reset (UnifiedPhysicsRuntime/FullResetHealHelper), noi TransformControls + Raycast PORT + Rapier3D o /studio/ va nut nap Kho /studio/ ben /app/; xanh 6/6 Cong Kiem Chung + Integration Tests + chup 4 anh 1080p Playwright
- Nhánh: feat/safelift3d-v4-aaa-upgrade | Commit trước đó: 7c03087
- File: src/graphics/AaaPostAndHdriRig.js,src/graphics/SceneRenderer.js,src/rigging/RealHitchAndGear3D.js,src/ui/HitchAndPlaybookUiController.js,src/sim/physics/cables/XpbdLoadPublisher.js,src/ui/LiftMissionUiController.js,src/ui/LiftMission3DVisualizer.js,src/ui/DualHook3DVisualizer.js,src/rigging/UnifiedEnvironmentSync.js,src/rigging/DynamicMeshDentingEngine.js,src/rigging/UnifiedPhysicsRuntime.js,src/sim/session/modules/FullResetHealHelper.js,src/studio/studio_main.js,src/studio/StudioColliderCogStation.js,src/studio/StudioPortProtocolStation.js,src/studio/StudioLiveTestAndPublish.js,src/ui/UnifiedPopupOverhaulController.js,test/v4_real_wiring_integration.test.js,e2e/safelift3d_v4_aaa.spec.js

## 2026-12-05 18:21 [feat] Hoan tat Pha 3 & tron bo 3/3 Pha SafeLift3D v4.0-v4.2 (Do hoa thich ung GPU 3A & Vat ly that AAA 100%): AaaPostAndHdriRig.js + sheen soi vai, MaterialFrictionMatrix.js (kho/mua uot & D/d), RealHitchAndGear3D.js (Pa-lang/Lot goc/Tagline/Waypoint), hook_block_2 [LOCK-01] RiggingMultibodyBridge.js (249 dong), DynamicMeshDentingEngine.js, PhysicsImpactAudio.js CC0 & khoa luat PDF Free 4A; xanh 6/6 Cong Kiem Chung (106/106 Vitest 603/603 tests, Playwright 3/3)
- Nhánh: feat/safelift3d-v4-aaa-upgrade | Commit trước đó: d0c9c0d
- File: src/graphics/AaaPostAndHdriRig.js,src/graphics/PBRMaterialFactory.js,src/core/MaterialFrictionMatrix.js,src/core/RiskAssessmentReport.js,src/core/physics-world/RiggingMultibodyBridge.js,src/core/index.js,src/rigging/DynamicMeshDentingEngine.js,src/rigging/RealHitchAndGear3D.js,src/sim/PhysicsImpactAudio.js,src/app/boot.js,test/golden_physics_invariants.test.js,e2e/safelift3d_v4_aaa.spec.js

## 2026-12-05 18:10 [feat] Hoan tat Pha 2 SafeLift3D v4.1 (Xuong Hieu Chinh /studio/ 5 Tram & Chuan Lego model.glb + manifest.json): tao AssetManifestSchema.js, PortCompatibilityEngine.js, mo co kiem soat [LOCK-01] RiggingCompoundColliders.js (248 dong <=250), tao ManifestAssetRuntimeLoader.js va route doc lap /studio/ tach chunk rieng (27.68 kB, 0 KB phinh vao /app/); xanh 6/6 Cong Kiem Chung + Playwright 2/2
- Nhánh: feat/safelift3d-v4-aaa-upgrade | Commit trước đó: f35c21b
- File: src/core/AssetManifestSchema.js,src/core/PortCompatibilityEngine.js,src/core/index.js,src/core/physics-world/RiggingCompoundColliders.js,src/graphics/ManifestAssetRuntimeLoader.js,studio/index.html,src/studio/studio.css,src/studio/studio_main.js,src/studio/StudioDatumAndMeshStation.js,src/studio/StudioMaterialStrengthStation.js,src/studio/StudioColliderCogStation.js,src/studio/StudioPortProtocolStation.js,src/studio/StudioLiveTestAndPublish.js,vite.config.js,test/golden_physics_invariants.test.js,e2e/safelift3d_v4_aaa.spec.js

## 2026-12-05 18:03 [feat] Hoan tat Pha 1 SafeLift3D v4.0 (Dai tu UI/UX Toan Bo Popup & Menu 3D, 0 cham LOCKED): tao unified_popup_system.css (177 dong, Dark Studio + Light CAD) va UnifiedPopupOverhaulController.js (Split-Pane <=840px, Preview 4:3 Frustum Auto-Fit + 4 goc xoay nhanh, an the (alias), goi y phan loai Kien hang vs Phu kien treo, sach 100% VI/EN); xanh 6/6 Cong Kiem Chung + Playwright Chromium fhd-1080p
- Nhánh: feat/safelift3d-v4-aaa-upgrade | Commit trước đó: c27e5db
- File: src/styles/unified_popup_system.css,src/ui/UnifiedPopupOverhaulController.js,src/app/boot.js,app/index.html,src/sim/library/core.js,src/sim/library/parsers.js,src/sim/session/presets/UiDictPhysicsControls.js,vite.config.js,test/golden_physics_invariants.test.js,e2e/safelift3d_v4_aaa.spec.js

## 2026-12-05 17:51 [docs] Hoan tat Buoc 0 Bootstrap SafeLift3D v4.0 tren nen v3.4: cai 2 bo quy tac v4 vao .agents/rules/ va .cursor/rules/, dong bo CONTEXT.md len moc v3.4 + v4.0 (61 dong), tao backup ZIP + nhanh feat/safelift3d-v4-aaa-upgrade, kiem toan toan bo popup/menu Pha 1 va chot ke hoach 3 Pha vao auto_memory/PLAN.md
- Nhánh: feat/safelift3d-v4-aaa-upgrade | Commit trước đó: c27e5db
- File: .agents/rules/safelift3d_v4_autonomous_rules.md,.agents/rules/safelift3d_v4_physics_invariants.md,.cursor/rules/safelift3d_v4_autonomous_rules.mdc,.cursor/rules/safelift3d_v4_physics_invariants.mdc,auto_memory/CONTEXT.md,auto_memory/PLAN.md,STATE.md

## 2026-12-04 21:38 [feat] SafeLift3D 3.4: Flat Rack 20ft giu dung do day thot, vach can hang bat nguoc, Demo 60FPS (X-Ray/nen doc/camera), Cam nang Tab 2 loc 10 ho, xoa 27 file chet
- Nhánh: draft/safelift3d-3-0-phase5-dual-hook-143004122026 | Commit trước đó: 2343268
- File: src/graphics/FlatRackWallAnimator.js,src/ui/demo/DemoCameraRig.js,src/academy/academy_renderer.js

## 2026-12-04 21:03 [feat] SafeLift3D 3.3: Flat Rack giữ kích thước ISO phủ bì khi gập vách + chỉnh OOG 5 chiều độc lập & Open Top OOG trong Cẩm nang 3D; gom cụm thao tác Container/OOG lên ngay dưới 1.1A ở Tab 1 & thu gọn phím xoay góc §2C thành 2 hàng; tự động khớp chiều dài dầm ngáng (AutoBeamLengthPolicy) theo bước gù ISO/kiện hàng; tích hợp đầy đủ Khung Nâng Quá Khổ OHF (20/40/45ft, +2.0m OOG, SWL 50t) vào Ngáng STS 3D + Vật lý + Cẩm nang
- Nhánh: draft/safelift3d-3-0-phase5-dual-hook-143004122026 | Commit trước đó: 88e67d8
- File: src/core/AutoBeamLengthPolicy.js,src/core/OhfSpecs.js,src/graphics/OhfFrameLoader.js,src/academy/academy_project_3d.js,src/academy/academy_3d_param_ui.js,src/academy/academy_3d_scene.js,src/academy/academy_3d_viewer_ui.js,src/academy/academy_3d_viewer.js,src/academy/gear_anatomy_data.js,src/seo/url_launch_apply.js,src/ui/IsoFamilyTabsUi.js,src/ui/IsoContainerSelectorUi.js,src/sim/cargo/meshes/BeamCatalogAndMass.js,src/sim/cargo/meshes/IsoContainerCargoBuilder.js,src/sim/cargo/meshes/StsSpreaderMeshBuilder.js,src/sim/cargo/meshes/RiggingMassBreakdown.js,src/sim/physics/beams/StsSpreaderSeating.js,src/rigging/StsUnifiedPhysicsAdapter.js,src/rigging/UnifiedPhysicsRuntime.js,src/sim/session/modules/OogCargoUiSync.js,src/sim/session/modules/StsAndBeamModeUi.js,src/sim/session/modules/StsAttachAndSizeActions.js,app/index.html,public/models/OHF/,test/safelift3d_33_ux_beam_ohf.test.js,test/academy_2d_hub.test.js,e2e/safelift3d_32_iso_library.spec.js

## 2026-12-04 20:26 [feat] SafeLift3D 3.2C: thêm chuyển động gập/dựng vách Flat Rack mượt theo khớp bản lề GLB (FlatRackWallAnimator), bật/tắt Thanh ngang nóc Open Top (tự động tháo khi hàng cao quá nóc), sửa dứt điểm lỗi mặt máy lạnh đen trên 22R1/45R1 trong Xưởng 3D (SolidShellSealer bỏ qua ISO GLB) và bỏ ô dropdown #sel-iso-code-31 thừa ở Tab 1
- Nhánh: draft/safelift3d-3-0-phase5-dual-hook-143004122026 | Commit trước đó: 407ac96
- File: src/graphics/FlatRackWallAnimator.js,src/graphics/SolidShellSealer.js,src/sim/state.js,src/sim/cargo/meshes/IsoContainerCargoBuilder.js,src/ui/IsoFamilyTabsUi.js,src/ui/IsoContainerSelectorUi.js,src/academy/academy_3d_scene.js,src/academy/academy_3d_viewer_ui.js,src/academy/academy_3d_viewer.js,scripts/capture-cargo-thumbs.mjs,test/iso_containers_glb_upgrade.test.js,e2e/safelift3d_32_iso_library.spec.js

## 2026-12-04 20:01 [feat] Hoàn thiện SafeLift3D 3.2B: phá cache ?v=v8 đồng bộ 4 mã Reefer, chụp lại 24 ảnh 3/4 sạch không ma ní, tắt viền vàng mặc định, mở Trình xem 3D cho đủ 23 kiện (gồm 8 Hàng Dự Án & OOG trên Flat Rack), thêm phân loại 10 họ + nút đổi cỡ trực tiếp + mô tả chi tiết & bảng ISO đầy đủ + chỉnh thông số truyền sang /app/
- Nhánh: draft/safelift3d-3-0-phase5-dual-hook-143004122026 | Commit trước đó: 8ef2318
- File: src/graphics/IsoContainerGlbLoader.js,scripts/capture-cargo-thumbs.mjs,src/academy/academy_iso_profiles.js,src/academy/academy_project_profiles.js,src/academy/academy_project_3d.js,src/academy/academy_3d_param_ui.js,src/academy/academy_3d_viewer_ui.js,src/academy/academy_3d_viewer.js,src/academy/academy_renderer.js,src/seo/url_launch_apply.js

## 2026-12-04 19:30 [feat] Nâng cấp SafeLift3D 3.2: thư viện 10 Họ / 35 Mã ISO / 46 file .glb nguyên bản v8.0, khóa cứng kích thước nguyên bản ISO 668, bảo vệ thân bồn trắng/inox ISO Tank (22T8/42T6), tái cấu trúc Tab 1 (1.1A + 1.1B) và đồng bộ Cẩm nang 23 thẻ + ảnh 3/4 + trình xem 3D đủ 3 biến thể
- Nhánh: draft/safelift3d-3-0-phase5-dual-hook-143004122026 | Commit trước đó: 02111fb
- File: src/core/IsoContainerCatalog.js,src/core/iso/IsoSpecsStandard.js,src/core/iso/IsoSpecsSpecial.js,src/sim/session/presets/IsoDimensionLockHelper.js,src/ui/IsoFamilyTabsUi.js,src/ui/IsoContainerSelectorUi.js,src/graphics/ContainerPaintAndContrast.js,src/academy/academy_3d_viewer.js,app/index.html

## 2026-12-04 18:08 [fix] Hoàn tất SafeLift3D 3.1C: mặc định khởi động Ẩn Hết toàn bộ lớp hiển thị phụ, sửa đồng nhất chế độ nét viền CAD trên mọi .glb và phụ kiện, chặn 0mm cáp/dầm xuyên qua hàng OOG trên Flat Rack gập vách, và bổ sung đủ 17 khối kiện hàng 3D kèm 17 ảnh tĩnh 2D góc chéo 3/4 (bấm vào xoay 3D) cho Cẩm nang 2D.
- Nhánh: draft/safelift3d-3-0-phase5-dual-hook-143004122026 | Commit trước đó: d1928aa
- File: src/sim/state.js,app/index.html,src/sim/scene/CadEdgesAndStudioEnv.js,src/sim/session/presets/DisplayOptionsSyncBinder.js,src/sim/cargo/meshes/IsoContainerCargoBuilder.js,src/sim/rigging/pool/CargoShellLocalPushSpecials.js,src/sim/rigging/pool/CargoWrapSolidAndRoof.js,src/sim/rigging/pool/CargoShellPushAndTopY.js,src/sim/rigging/draw_update.js,src/rigging/UnifiedOogAndBeamSync.js,src/ui/IsoContainerSelectorUi.js,src/academy/cargo_standards_iso.js,src/academy/cargo_standards_project.js,src/academy/cargo_standards_data.js,src/academy/academy_renderer.js,public/images/cargo-thumbs/*.png,scripts/capture-cargo-thumbs.mjs

## 2026-12-04 17:37 [feat] Hoàn tất SafeLift3D 3.1B (4/4 bước): gỡ lớp rỉ sét/bụi bặm trên 23 container .glb cho mượt GPU, lưu đệm PMREM + chuyển tiếp ánh sáng/camera êm dần khử giật cục Demo, bổ sung đủ mã Container Lạnh 40ft 42R1/45R1 đồng bộ 2 chiều UI, và áp dụng cơ chế chọn màu container sát thực tế + tương phản chủ động theo nền Tối/Sáng.
- Nhánh: draft/safelift3d-3-0-phase5-dual-hook-143004122026 | Commit trước đó: e48be25
- File: src/graphics/IsoContainerGlbLoader.js,src/graphics/EnvironmentManager.js,src/graphics/SmartContainerColorPolicy.js,src/ui/demo/DemoTimeLapseSky.js,src/ui/demo/DemoSmoothTransitions.js,src/ui/demo/DemoSceneActions.js,src/ui/demo/DemoCameraRig.js,src/core/IsoContainerCatalog.js,src/ui/IsoContainerSelectorUi.js,test/iso_containers_glb_upgrade.test.js,e2e/safelift3d_31b.spec.js

## 2026-12-04 17:07 [feat] Hoàn tất SafeLift3D 3.1 (6/6 Pha): thay 100% container procedural cũ bằng 23 file .glb chuẩn ISO 668/6346, đồng bộ vật lý OOG/Flat Rack theo measuredDeckTopY, bạt phủ động Open Top 40x18 0mm xuyên, đổi màu sơn thép + tự đổi màu chữ tương phản WCAG 2.1 và Trình xem 3D On-Demand Lazy-Load cho Cẩm nang 2D (/academy/ & /vi/cam-nang/).
- Nhánh: draft/safelift3d-3-0-phase5-dual-hook-143004122026 | Commit trước đó: 2273e4a
- File: public/models/containers/*.glb,scripts/audit-container-glbs.mjs,src/core/IsoContainerCatalog.js,src/graphics/IsoContainerGlbLoader.js,src/graphics/ContainerPaintAndContrast.js,src/sim/cargo/meshes/OpenTopDynamicTarpMesh.js,src/sim/cargo/meshes/IsoContainerCargoBuilder.js,src/ui/IsoContainerSelectorUi.js,src/academy/academy_3d_viewer.js,src/academy/academy_3d_viewer_ui.js,test/iso_containers_glb_upgrade.test.js

## 2026-12-04 14:35 [feat] Hoan tat Giai doan 5 SafeLift3D 3.0 (5/5 giai doan DONE, 0 cham LOCKED): them che do 2 Moc Cau Doc Lap (Dual-Hook Tandem & Upending 0->90 do) voi 2 Bien Moc Tham Khao, lop ve 3D va hoat anh dung dung 60 FPS trong Tab 5.
- Nhánh: draft/safelift3d-3-0-phase5-dual-hook-143004122026 | Commit trước đó: 171028b
- File: src/core/DualHookTandemEngine.js,src/ui/DualHook3DVisualizer.js,src/ui/DualHookUiController.js,src/core/index.js,app/index.html,src/app/boot.js,test/dual_hook_tandem_upending.test.js

## 2026-12-04 11:19 [feat] Hoan tat Giai doan 4 SafeLift3D 3.0 (0 cham LOCKED): them Lo trinh nang ha A->B & xoay huong Yaw, Day moi Tagline + canh bao LINE_OF_FIRE, 4 Vat can Hang hai & lop ve 3D truc quan trong Tab 6.
- Nhánh: draft/safelift3d-3-0-master-plan-094404122026 | Commit trước đó: 26e610e
- File: src/core/LiftMissionEngine.js,src/core/TaglineAndObstacleEngine.js,src/ui/LiftMission3DVisualizer.js,src/ui/LiftMissionUiController.js,src/graphics/SceneRenderer.js,app/index.html,src/app/boot.js,test/mission_tagline_obstacles.test.js

## 2026-12-04 11:01 [feat] Hoan tat Giai doan 3 SafeLift3D 3.0 (0 cham LOCKED): them Kieu buoc Direct/Choker/Basket, Mieng lot goc, Pa-lang xich can CoG & 6 Bai mau Chuyen gia trong Tab 4; them Ke hoach Kiem dinh Kho B2B tu dong khoa thiet bi qua han va xuat bao cao PDF A4/CSV.
- Nhánh: draft/safelift3d-3-0-master-plan-094404122026 | Commit trước đó: 384ab02
- File: src/core/HitchAndPlaybookEngine.js,src/core/EnterpriseInspectionPlanner.js,src/ui/HitchAndPlaybookUiController.js,src/saas/enterprise_inspection_ui.js,src/saas/equipment_3d_bridge.js,src/saas/workspace_views.js,src/saas/workspace_dashboard.js,app/index.html,src/app/boot.js,test/hitch_playbooks_and_b2b_inspection.test.js

## 2026-12-04 10:48 [feat] Hoan tat Giai doan 2 SafeLift3D 3.0: xay dung Cam nang Hoc thuat 2D Cong khai song ngu VI/EN (/academy/ & /vi/cam-nang/) gom 30 bai hoc, 16 so do ky thuat SVG tu ve sach ban quyen, tim kiem tuc thi va cau noi 1 cham vao Xuong 3D.
- Nhánh: draft/safelift3d-3-0-master-plan-094404122026 | Commit trước đó: 7097c20
- File: academy/index.html,vi/cam-nang/index.html,src/academy/gear_anatomy_data.js,src/academy/cargo_standards_data.js,src/academy/glossary_data.js,src/academy/academy_svg_diagrams.js,src/academy/academy_renderer.js,src/academy/academy.css,vite.config.js,scripts/generate-sitemap.mjs,public/sitemap.xml,test/academy_2d_hub.test.js

## 2026-12-04 10:36 [feat] Hoan tat Giai doan 1 SafeLift3D 3.0 (8/8 buoc): xoa sach thuong hieu hang thu 3 va nhan ASME/DNV, gan Engineering Disclaimer & Reference Calculation, go xe cau/bang tai thay bang Bien Moc Tham Khao (HookEnvelopeEngine), ghi nguon nhac Demo Freaky - Aylex + am CC0 Enterprise, mo mien phi loi 3D cong dong (go Trial 24h & watermark do) va dat 99/99 Vitest + kiem thu trinh duyet 5/5.
- Nhánh: draft/safelift3d-3-0-master-plan-094404122026 | Commit trước đó: d004ce5
- File: src/core/EngineeringDisclaimer.js,src/core/NeutralBrandAliases.js,src/core/HookEnvelopeEngine.js,src/ui/HookEnvelopeUiController.js,src/ui/demo/Cc0IndustrialAudio.js,src/ui/demo/DemoHudOverlay.js,src/ui/demo/DemoDirector.js,src/saas/tier_entitlements.js,src/saas/session.js,app/index.html,index.html,vi/index.html,test/hook_envelope_engine.test.js,test/ip_and_trademark_guard.test.js

## 2026-12-04 09:47 [docs] Lập Kế hoạch Tổng thể 5 Giai đoạn cho SafeLift3D 3.0 (Master Charter): kiểm toán rủi ro thương hiệu/tiêu chuẩn/nhạc Demo trên 500 file, thiết kế 8 bước MVP Giai đoạn 1 (Below-the-Hook HookEnvelopeEngine, xóa tên hãng, Disclaimer, mở miễn phí cộng đồng) và lộ trình Cẩm nang 2D, B2B Enterprise, Hành trình A->B & Tagline
- Nhánh: draft/safelift3d-3-0-master-plan-094404122026 | Commit trước đó: 76a5829
- File: auto_memory/PLAN.md,auto_memory/CONTEXT.md,STATE.md

## 2026-12-03 21:01 [fix] Triển khai chính thức main+master lên appautomatelvp/Cloudflare safelift3d; vá cảnh báo websocket-driver, tối ưu lọc va chạm cáp AABB, sửa đường dẫn /app/ cho E2E; 97/97 test đậu
- Nhánh: main | Commit trước đó: d8cd4ec
- File: RigidInertialDynamics.js,emulator_helpers.js,ci.yml,STATE.md

## 2026-12-03 20:09 [feat] Nâng cấp vật lý siêu thực 6 Pha toàn bộ 16 loại hàng + Resize + Lồng móc xích 0mm xuyên + Demo 60 FPS: hồ sơ biên thật 16 hàng & đà kê đúng trục, collider ghép & nền dốc khớp Rapier3D, diệt báo gãy giả, quấn cáp & CCD toàn cảnh, tời S-Curve thích nghi & khôi phục sạch Esc
- Nhánh: feat/horizon-clouds | Commit trước đó: d8f327c
- File: CargoPhysicsProfileRegistry.js,SmoothGroundSlope.js,RiggingMultibodyBridge.js,RiggingCompoundColliders.js,SolidCollisionGuard.js,CargoShapeColliderFactory.js,PartContactDetector.js,DynamicRuptureHandler.js,TwoWayCableCoupler.js,BrokenCableSegmentCCD.js,ChainLinkInterlockMath.js,DemoSmoothTransitions.js,DemoSceneActions.js,all_16_cargos_hyper_realism.test.js

## 2026-12-03 13:26 [feat] Nang cap chuan mo phong vat ly AAA: khop noi Master Link-xich EN 818-2 (xoe >=2.4*r_C, Parallel Transport 0/90), cap dut Node+Segment CCD nay dan hoi e=0.28, Demo khoa cung kien hang goc, Frustum-Fit 14%, S-Curve nang ha va dong bo thu tu khung hinh translate3d
- Nhánh: feat/horizon-clouds | Commit trước đó: aa2c8d4
- File: src/sim/rigging/pool/ChainLinkInterlockMath.js,src/sim/rigging/pool/SharedSlingGeometries.js,src/sim/rigging/pool/index.js,src/sim/rigging/draw_update.js,src/sim/physics/step_engine.js,src/rigging/BrokenCableSegmentCCD.js,src/rigging/BrokenCableWhipXPBD.js,src/rigging/index.js,src/sim/physics/cables/BrokenCableStubDynamics.js,src/sim/session/prelift_reset.js,src/sim/library/modules/MainAnimationLoop.js,src/sim/telemetry.js,src/ui/demo/DemoSmoothTransitions.js,src/ui/demo/DemoCameraRig.js,src/ui/demo/DemoSceneActions.js,src/ui/demo/DemoDirector.js,src/ui/demo/DemoTimelineScript.js,test/chain_interlock_and_whip_ccd.test.js,test/demo_mode_beat_sync.test.js

## 2026-12-03 12:51 [feat] Tinh chinh Demo 3D Zero-Rebuild 60 FPS: Time-Lapse bau troi 19s dau (DemoTimeLapseSky), 4 che do camera em ai <=0.22 rad/s chong chong mat, Section-Scoped Mouse Override theo Hoi va don sach overlay Show-Then-Hide
- Nhánh: feat/horizon-clouds | Commit trước đó: c14f098
- File: src/ui/demo/DemoTimeLapseSky.js,src/ui/demo/DemoCameraRig.js,src/ui/demo/DemoDirector.js,src/ui/demo/DemoTimelineScript.js,src/ui/demo/DemoSceneActions.js,test/demo_mode_beat_sync.test.js

## 2026-12-03 12:24 [feat] Nang cap Che Do 3D Cinematic Demo sang kien truc Zero-Rebuild 60 FPS (giu nguyen 100% phuong an nguoi dung, Pure Cinema Mode an toan bo UI, DemoCameraRig Dolly Zoom-In 2.4x->1.15x giam chan theo Bass, cat cap dong moi cau hinh & Snapshot/Restore 100%)
- Nhánh: feat/horizon-clouds | Commit trước đó: 89958a7
- File: src/ui/demo/DemoTimelineScript.js,src/ui/demo/DemoSceneActions.js,src/ui/demo/DemoCameraRig.js,src/ui/demo/DemoDirector.js,src/styles/demo_cinematic.css,src/sim/library/modules/MainAnimationLoop.js,src/sim/session/presets/UiDictToolsAndMisc.js,app/index.html,test/demo_mode_beat_sync.test.js

## 2026-12-03 12:00 [feat] Hoan tat 6/6 buoc Che Do 3D Cinematic Demo khop nhip nhac (nut Demo tren thanh dinh, Web Audio Bass EQ, 7 Hoi khong cau 3D, thoi tiet bao mua, Flycam nhanh/cham theo nhac, thoat Esc sach)
- Nhánh: feat/horizon-clouds | Commit trước đó: b60c149
- File: public/audio/safelift-demo-theme.mp3,src/ui/demo/DemoAudioBeatEngine.js,src/ui/demo/DemoTimelineScript.js,src/ui/demo/DemoSceneActions.js,src/ui/demo/DemoDirector.js,src/ui/demo/DemoHudOverlay.js,src/ui/demo/index.js,src/styles/demo_cinematic.css,src/graphics/IdleFrameGovernor.js,src/sim/library/modules/MainAnimationLoop.js,src/sim/session/presets/UiDictToolsAndMisc.js,src/app/boot.js,app/index.html,test/demo_mode_beat_sync.test.js

## 2026-12-03 11:21 [feat] Hoan tat 7/7 buoc nang cap vat ly trong truong & tuong tac 3D chuan Unreal/BeamNG: diet cap gian ma 10m & o vuong bong do nen, chong xuyen san/dam, CoG that & HUD 0 so ma, lan ong tron doc 5 do, pha huy dong nang & tia lua/bui, lat cau qua tai & chan xuyen cabin (94/94 Vitest 544/544, 20/20 E2E, live 3D visual PASS)
- Nhánh: feat/horizon-clouds | Commit trước đó: 4518ad1
- File: src/rigging/UnifiedCableSync.js,src/rigging/TwoWayCableCoupler.js,src/rigging/SolidCollisionGuard.js,src/rigging/BrokenCableWhipXPBD.js,src/rigging/CableSurfaceWrapSolver.js,src/rigging/RuptureTelemetryCalculator.js,src/rigging/UnifiedHandoverController.js,src/rigging/CargoShapeColliderFactory.js,src/rigging/UnifiedEnvironmentSync.js,src/rigging/ImpactDestructionFX.js,src/rigging/CraneTippingAndCollision.js,src/rigging/UnifiedPhysicsRuntime.js,src/graphics/ShadowFreezeAndGpuProfile.js,src/graphics/SceneRenderer.js,src/graphics/EnvironmentManager.js,src/graphics/TechGridFloor.js,src/sim/scene/CraneKinematicsUpdater.js,src/sim/session/presets/HoistHeightAndSlewBinder.js,src/sim/session/presets/SiteEngineeringCalculator.js,src/sim/telemetry.js,src/sim/rigging/draw_update.js,test/unreal_physics_chaos_suite.test.js

## 2026-12-03 09:54 [feat] Hoan tat 6/6 buoc chong gian cap day thun (dut MBL), cuon cap san, Reset chua lanh 100% cap da cat, thu gon HUD 3x2 cong nghiep va tinh gon thanh dock day (93/93 Vitest, 20/20 E2E, live 3D visual PASS)
- Nhánh: feat/horizon-clouds | Commit trước đó: cdcc374
- File: src/rigging/InextensibleCableGuard.js,src/rigging/TwoWayCableCoupler.js,src/rigging/DynamicRuptureHandler.js,src/rigging/SlackCatenaryArc.js,src/sim/session/modules/FullResetHealHelper.js,src/sim/session/prelift_reset.js,src/ui/CompactHudController.js,src/styles/compact_hud_dock.css,src/ui/structural_damage_hud.js,app/index.html,src/app/boot.js,src/sim/session/presets/UiDictToolsAndMisc.js,test/inextensible_cable_and_reset.test.js

## 2026-12-03 09:01 [feat] Hoan tat 7/7 buoc hop nhat 1 bo may vat ly duy nhat & chuan hoa mo phong 3D (go nut Bat/Tat 3D, dong bo da ke/nen doc 5 do/gio/va cham, khoa NGUY HIEM khi dut cap, Basket khong xuyen goc, xoa decal bay lo lung, chuan hoa goc bat loi H-Beam & STS 90 do, 92/92 Vitest 530/530 & 20/20 Playwright E2E)
- Nhánh: feat/horizon-clouds | Commit trước đó: c598370
- File: src/rigging/UnifiedEnvironmentSync.js,src/rigging/RuptureTelemetryCalculator.js,src/rigging/UnifiedPhysicsRuntime.js,src/rigging/UnifiedOogAndBeamSync.js,src/graphics/JobsiteSiteVisuals.js,src/graphics/BrandDecalHelper.js,src/sim/telemetry.js,test/unified_physics_realism_audit.test.js

## 2026-12-02 00:22 [feat] Hoan tat 6/6 buoc nang cap hieu nang & em quat laptop (IdleFrameGovernor 60FPS/Smart Idle Sleep 0% GPU, Shadow Freeze + iGPU Intel Arc, diet upload Canvas goc moi frame, cache cap chung, Lazy PBR + 512px + LRU 2 cau, hoan Rapier3D WASM khi ranh + tach 4 chunk Vite) va dong bo 20/20 Playwright E2E + 91/91 Vitest (524/524)
- Nhánh: feat/horizon-clouds | Commit trước đó: e30da8d
- File: src/graphics/IdleFrameGovernor.js,src/graphics/ShadowFreezeAndGpuProfile.js,src/graphics/pbr/LazyPBRRegistry.js,src/rigging/SlingStaticDrawCache.js,src/rigging/UnifiedPhysicsRuntime.js,vite.config.js,e2e/layout.spec.js,test/performance_idle_and_ram.test.js

## 2026-12-01 23:32 [docs] Kiem tra toan dien dong bo he thong sau 9 dot tai cau truc (144 module, 480 ham bridge 0 loi, 90/90 Vitest xanh, 11/11 E2E tinh nang xanh, phat hien e2e/layout.spec.js tro nham /) va lap ke hoach 6 buoc toi uu hieu nang toan dien (giam GPU Idle 73% -> 0-3%, giam RAM tab 764MB -> ~320MB, diet upload texture goc moi frame va Shadow Freeze).
- Nhánh: feat/horizon-clouds | Commit trước đó: 7e45e7e
- File: auto_memory/PLAN.md

## 2026-12-01 23:06 [refactor] Hoan tat Tai cau truc an toan Dot 9 (Strangler Fig Wave 9): tach mong file khung long cuoi cung tren 1500 dong src/sim/scene.js tu 1991 xuong 106 dong (-94.7%) thanh 12 module chuyen trach + index.js tai src/sim/scene/ (50-227 dong/file < 250) noi qua GFX.SceneModules, giu 100% khoi tao canh 3D/anh sang/4 loai cau 3D/vat lieu PBR, khong dung LOCK-01..06; 90/90 Vitest (518/518), architecture:gate, vite build, check:dist va Playwright xanh 100%.
- Nhánh: feat/horizon-clouds | Commit trước đó: 0f09ad6
- File: src/sim/scene.js,src/sim/scene/index.js,src/graphics/index.js,test/optimize_horizon_cargo_perf.test.js,src/sim/scene/*

## 2026-12-01 22:37 [docs] Lap ke hoach Tai cau truc an toan Dot 9 (6 buoc Strangler Fig Wave 9): tach mong file khung long cuoi cung tren 1500 dong src/sim/scene.js (1991 -> ~135 dong) thanh 12 module chuyen trach + index.js duoi src/sim/scene/ (<250 dong/file) noi qua GFX.SceneModules, giu 100% khoi tao canh 3D/anh sang/cau 3D/vat lieu PBR, khong sua LOCK-01..06.
- Nhánh: feat/horizon-clouds | Commit trước đó: 111f2b8
- File: auto_memory/PLAN.md

## 2026-12-01 22:32 [refactor] Hoan tat Tai cau truc an toan Dot 8 (Strangler Fig Wave 8): tach mong src/sim/physics/cables_break.js tu 1594 xuong 128 dong (-92.0%) thanh 9 module chuyen trach + index.js tai src/sim/physics/cables/ noi qua GFX.CableBreakModules, giu 100% hanh vi vat ly dut cap XPBD/Rapier3D va 16 window.*, khong dung LOCK-01..06; 90/90 Vitest (518/518), architecture:gate, vite build, check:dist va Playwright xanh 100%.
- Nhánh: feat/horizon-clouds | Commit trước đó: 9827372
- File: src/sim/physics/cables_break.js,src/sim/physics/cables/index.js,src/graphics/index.js,src/sim/physics/cables/LiftPointAnchorsAndSpecs.js,src/sim/physics/cables/GearAutoSizingAndOverstretch.js,src/sim/physics/cables/CableSwlAndStaticShares.js,src/sim/physics/cables/CableBreakLifecycle.js,src/sim/physics/cables/BrokenCableStubDynamics.js,src/sim/physics/cables/CableSnapImpulseAndNotice.js,src/sim/physics/cables/SnapSparksAndForceFlow.js,src/sim/physics/cables/XpbdLoadPublisher.js,src/sim/physics/cables/CableLoadAndInertiaHoist.js

## 2026-12-01 22:07 [docs] Lap ke hoach Tai cau truc an toan Dot 8 (5 buoc Strangler Fig Wave 8): tach mong file vat ly dut cap src/sim/physics/cables_break.js (1594 -> ~140 dong) thanh 9 module + index.js duoi src/sim/physics/cables/ (<250 dong/file) noi qua GFX.CableBreakModules, giu 100% hanh vi XPBD/Rapier3D va 16 window.*, khong sua LOCK-01..06.
- Nhánh: feat/horizon-clouds | Commit trước đó: 7e58a40
- File: auto_memory/PLAN.md

## 2026-12-01 21:52 [refactor] Hoan tat Dot 7 Strangler Fig (8/8 buoc): rut mong file vat ly cuoi cung >3000 dong src/sim/physics/beams_seed.js tu 3005 xuong 186 dong (-93.8%) thanh 17 module chuyen trach + index.js tai src/sim/physics/beams/ (73-237 dong/file < 250) noi qua GFX.BeamPhysicsModules; giu nguyen 100% hanh vi XPBD/STS/Rapier3D va 29 window.*, khong sua file [LOCKED], xanh 90/90 Vitest (518/518), architecture:gate, vite build, check:dist va Playwright
- Nhánh: feat/horizon-clouds | Commit trước đó: 2858077
- File: src/sim/physics/beams_seed.js,src/graphics/index.js,src/sim/physics/beams/*

## 2026-12-01 21:15 [docs] Lap ke hoach Tai cau truc an toan Dot 7 (8 buoc Strangler Fig Wave 7): tach mong file vat ly src/sim/physics/beams_seed.js (3005 -> ~195 dong) thanh 17 module + index.js duoi src/sim/physics/beams/ (<250 dong/file) noi qua GFX.BeamPhysicsModules, giu 100% hanh vi XPBD/STS/Rapier3D va khong sua LOCK-01..06.
- Nhánh: feat/horizon-clouds | Commit trước đó: 62eabc1
- File: auto_memory/PLAN.md

## 2026-12-01 21:10 [refactor] Hoan tat Dot 6 Strangler Fig (7/7 buoc): rut mong src/sim/rigging/hook_pool.js tu 3137 xuong 182 dong (-94.2%) thanh 17 module chuyen trach + index.js tai src/sim/rigging/pool/ (78-246 dong/file < 250) noi qua GFX.HookPoolModules; giu nguyen 100% hanh vi 3D, khong sua file [LOCKED], xanh 90/90 Vitest (518/518), architecture:gate, vite build, check:dist va Playwright
- Nhánh: feat/horizon-clouds | Commit trước đó: 99259bb
- File: src/sim/rigging/hook_pool.js,src/graphics/index.js,src/sim/rigging/pool/*

## 2026-12-01 20:38 [docs] Lap ke hoach Tai cau truc an toan Dot 6 (7 buoc Strangler Fig Wave 6): tach mong src/sim/rigging/hook_pool.js (3.137 -> ~145 dong) thanh 17 module + index.js duoi src/sim/rigging/pool/ (<250 dong/file) noi qua GFX.HookPoolModules, khong sua LOCK-01..06.
- Nhánh: feat/horizon-clouds | Commit trước đó: 6cc5fa8
- File: auto_memory/PLAN.md

## 2026-12-01 20:33 [refactor] Hoan tat 8/8 buoc Tai cau truc an toan Dot 5 (Strangler Fig Wave 5): rut mong src/sim/gear/editor.js tu 3.665 xuong 207 dong (-94.4%) thanh 21 module chuyen trach + index.js tai src/sim/gear/modules/ (moi file 90-230 dong < 250) noi qua GFX.GearModules; giu 100% hanh vi chon/multi-select, keo CoG/Thuoc/Moc, Inspector va cat/noi cap, KHONG sua [LOCK-01..06]; 90/90 Vitest (518/518), architecture:gate, vite build, check:dist va Playwright xanh 100%
- Nhánh: feat/horizon-clouds | Commit trước đó: bcae0a7
- File: src/sim/gear/editor.js,src/sim/gear/modules/index.js,src/graphics/index.js,test/v2_ux_dunnage_ruler_regression.test.js

## 2026-12-01 19:53 [docs] Lap ke hoach Tai cau truc an toan Dot 5 (8 buoc Strangler Fig Wave 5): tach mong file khung long src/sim/gear/editor.js (3.665 -> ~150 dong) thanh 21 module + index.js duoi src/sim/gear/modules/ (<250 dong/file) noi qua GFX.GearModules, khong sua LOCK-01..06.
- Nhánh: feat/horizon-clouds | Commit trước đó: ed61960
- File: auto_memory/PLAN.md

## 2026-12-01 19:47 [refactor] Hoan tat Tai cau truc an toan Dot 4 (Strangler Fig Wave 4): rut mong file khung long lon nhat src/sim/session/presets_events.js tu 3.681 xuong 156 dong (-95.8%) thanh 20 module chuyen trach + index.js tai src/sim/session/presets/ (moi file 42-230 dong <250), noi qua GFX.PresetModules, khong sua LOCK-01..06; 90/90 Vitest (518/518), architecture:gate, vite build, check:dist va Playwright xanh 100%.
- Nhánh: feat/horizon-clouds | Commit trước đó: f94032b
- File: src/sim/session/presets_events.js,src/sim/session/presets/index.js,src/graphics/index.js,test/v3_ruler_drag_hoist_sts_gear_regression.test.js,test/cog_gizmo_drag.test.js

## 2026-12-01 19:09 [docs] Lap ke hoach Tai cau truc an toan Dot 4 (8 buoc Strangler Fig Wave 4): tach mong file khung long lon nhat src/sim/session/presets_events.js (3.681 -> ~120 dong) thanh 19 module + index.js duoi src/sim/session/presets/ (<250 dong/file) noi qua GFX.PresetModules, khong sua LOCK-01..06.
- Nhánh: feat/horizon-clouds | Commit trước đó: fa15f5c
- File: auto_memory/PLAN.md

## 2026-12-01 19:01 [refactor] Hoan tat Tai cau truc an toan Dot 3 (Strangler Fig Wave 3): rut mong src/sim/session/ui_units_bom.js tu 1968 xuong 85 dong (-95.7%) thanh 13 module chuyen trach + index.js tai src/sim/session/modules/ (moi file 21-232 dong <250), noi qua GFX.SessionModules, khong sua LOCK-01..06; 90/90 Vitest (518/518), architecture:gate, vite build, check:dist va Playwright xanh 100%.
- Nhánh: feat/horizon-clouds | Commit trước đó: 5427256
- File: src/sim/session/ui_units_bom.js,src/sim/session/modules/index.js,src/graphics/index.js

## 2026-12-01 18:32 [refactor] Hoan tat Tai cau truc an toan Dot 2 (Strangler Fig Wave 2): tach mong reconstruction_export.js (2149 -> 158 dong) thanh 13 module 2D->3D/OBJ/Assembly/Replay/Camera/Animate + index.js duoi 250 dong qua GFX.LibraryModules, giu nguyen 100% hanh vi va 90/90 test + build + Playwright xanh
- Nhánh: feat/horizon-clouds | Commit trước đó: 077d9b2
- File: src/graphics/index.js,src/sim/library/reconstruction_export.js,src/sim/library/modules/index.js,src/sim/library/modules/*.js,test/jobsite_lashing_follow_regression.test.js,test/v2_ux_dunnage_ruler_regression.test.js

## 2026-12-01 18:01 [refactor] Hoan tat Tai cau truc an toan Dot 1 (Strangler Fig Wave 1): loai tru backsweep.com khoi auto_map.ps1 va tach mong specialty_meshes.js (2528 -> 228 dong) thanh 13 module 3D/dam + index.js duoi 250 dong qua GFX.SpecialtyMeshes, giu nguyen 100% hanh vi va 90/90 test + build + Playwright xanh
- Nhánh: feat/horizon-clouds | Commit trước đó: 79d8923
- File: scripts/auto_map.ps1,src/graphics/index.js,src/sim/cargo/specialty_meshes.js,src/sim/cargo/meshes/index.js,src/sim/cargo/meshes/*.js

## 2026-12-01 17:35 [docs] Lap ke hoach Tai Cau Truc An Toan Dot 1 (6 buoc Strangler Fig): tach mong specialty_meshes.js tu 2.528 dong xuong ~235 dong thanh 12 module <250 dong duoi src/sim/cargo/meshes/ noi qua GFX.SpecialtyMeshes (khong dung LOCK-05 manifest.js) va loai backsweep.com khoi auto_map.ps1
- Nhánh: feat/horizon-clouds | Commit trước đó: 5670565
- File: auto_memory/PLAN.md

## 2026-12-01 17:16 [feat] Hoan tat 4/4 buoc Ban Nang Cap Lon: khoa tran hanh trinh toi STS 18m (ham em, khong vut 60m) & chong xoan truc Y (<1 do), nang cap Bau troi/Anh sang chuan AAA GTA 6 theo 4 khung Gio VN (17:00 dinh troi xanh lam khong bet cam) + Den Pha Cao Ap Bai Cang 3 diem cho Dem & Dark Studio (workZoneLightIntensity >= 1.65), them PerformanceOptimizer (disposeObject3D, DOM throttle 18Hz, adaptive shadow governor); 90/90 Vitest (518/518 tests), Playwright, architecture:gate, vite build & check:dist xanh 100%
- Nhánh: feat/horizon-clouds | Commit trước đó: d33fc55
- File: src/rigging/UnifiedHoistProfile.js,src/rigging/StsUnifiedPhysicsAdapter.js,src/graphics/GtaAtmosphericSky.js,src/graphics/HorizonSkyDome.js,src/graphics/EnvironmentManager.js,src/graphics/PerformanceOptimizer.js,src/graphics/SceneRenderer.js,src/sim/physics/step_engine.js,test/sts_limits_atmosphere_perf.test.js

## 2026-12-01 17:02 [docs] Lap ke hoach Ban Nang Cap Lon 4 buoc: Khoa tran hanh trinh toi STS (18m) & chong xoan truc Y (<1 do), nang cap Bau troi/Anh sang chuan AAA GTA 6 + Den Pha Khu Vuc Lam Viec (sua hoang hon bet cam & che do toi), toi uu 60 FPS & don GPU/DOM throttle vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 7c986ed
- File: auto_memory/PLAN.md

## 2026-12-01 16:49 [feat] Hoan tat 4/4 buoc STS Stinis Long-Twin & Zero Floating Shackles: khoa chat ma ni theo tai cau that khi doi co 40ft->20ft va cat cap (0 ma ni bay lo lung), khoi phuc dang 3D ham ho + nang cap Stinis Long-Twin (cum Twin-Lift giua, 4 Flipper chu V do #B91C1C, tu dien/thuy luc, thang bao tri, Headblock gan lien tren dinh, phu bi ISO 2.438m), chong be nghieng ngua 45 do khi cat 2 cap duoi ben phai (<15 do); 89/89 Vitest (515/515 tests), Playwright, architecture:gate, vite build & check:dist xanh 100%
- Nhánh: feat/horizon-clouds | Commit trước đó: 53bb496
- File: src/rigging/UnifiedShackleSync.js,src/rigging/UnifiedCableSync.js,src/rigging/UnifiedPhysicsRuntime.js,src/rigging/StsStinisDetailsBuilder.js,src/rigging/StsBrommaVisualBuilder.js,src/rigging/StsSpreaderRealism.js,src/rigging/StsUnifiedPhysicsAdapter.js,src/rigging/DynamicRuptureHandler.js,src/sim/physics/step_engine.js,src/sim/cargo/specialty_meshes.js,test/sts_stinis_and_shackle_sync.test.js

## 2026-12-01 16:39 [docs] Lap ke hoach 4 buoc STS Stinis Long-Twin & Shackle Sync (chong ma ni bay lo lung khi doi co 40ft->20ft/cat cap, khoi phuc khoi 3D ham ho + nang cap Stinis Long-Twin Twin-Lift/Flipper chu V/tu thuy luc/thang bao tri, chong be nghieng ngua 45 do khi cat 2 cap duoi ben phai) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 309694e
- File: auto_memory/PLAN.md

## 2026-12-01 16:28 [feat] Hoan tat 4/4 buoc STS RAM/Bromma Precision: khoa Gap truc tiep dinh khit 0.000m (<=0.005m) suot 0->5->0m, Dau cap 4 nhanh em theo L0 khong giat ngang (<0.5m/s) & khong troi ngang (<1.5m sau cat cap), gan Headblock (4 cum puly doi lon + lan can vang + 4 chot khoa) ngoi truc tiep len dinh Spreader (gap<=0.15m) voi 8 cap toi dung len Trolley, chuan hoa phu bi End-Beam ISO <=2.438m (0mm loi canh) & mau RAM/Bromma; 88/88 Vitest (512/512 tests), Playwright 4/4, architecture:gate, vite build & check:dist xanh 100%
- Nhánh: feat/horizon-clouds | Commit trước đó: 5db3dc2
- File: src/rigging/StsUnifiedPhysicsAdapter.js,src/rigging/UnifiedPhysicsRuntime.js,src/rigging/StsBrommaVisualBuilder.js,src/rigging/StsSpreaderRealism.js,src/sim/cargo/specialty_meshes.js,test/sts_ram_bromma_precision.test.js,test/sts_zero_clipping_and_realism.test.js,test/rigging_realism_sts_contact.test.js

## 2026-12-01 16:14 [docs] Lap ke hoach 4 buoc STS RAM/Bromma Precision (Gap truc tiep dinh khit 0.000m, Dau cap 4 nhanh em theo L0 khong troi ngang, Headblock gan lien truc tiep len dinh Spreader 8 cap dung len Trolley, kich thuoc End-Beam chuan ISO 2.438m khong loi canh) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 5b68bde
- File: auto_memory/PLAN.md

## 2026-12-01 16:04 [feat] Hoan tat 4/4 buoc STS Zero-Clipping Containment, Zero-Wobble Hoisting & Bromma/ZPMC Industrial Realism: khoa cung chong xuyen noc container o moi che do (spreaderBottomY >= cargoRoofY - 0.005 ke ca khi ha y=0.5m), giu thang < 0.3 do khi Keo/Ha, day 4 cap duoi chung ra ngoai vo container (0 diem xuyen), nang cap 3D chuan Bromma/ZPMC (4 cum puly doi Headblock 8 cap dung + vang nham + ong long xam + 4 flipper cam); 87/87 Vitest (509/509 tests) + Playwright + build xanh 100%
- Nhánh: feat/horizon-clouds | Commit trước đó: 30b4802
- File: src/rigging/StsUnifiedPhysicsAdapter.js,src/rigging/StsBrommaVisualBuilder.js,src/rigging/StsSpreaderRealism.js,src/rigging/SlackCatenaryArc.js,src/core/physics-world/RiggingMultibodyBridge.js,src/rigging/UnifiedPhysicsRuntime.js,src/sim/physics/step_engine.js,src/sim/rigging/draw_update.js,src/sim/cargo/specialty_meshes.js,test/sts_zero_clipping_and_realism.test.js

## 2026-12-01 15:51 [docs] Lap ke hoach 4 buoc STS Zero-Clipping Containment, Zero-Wobble Hoisting & Bromma/ZPMC Industrial Realism (chan xuyen noc container o moi che do, giu thang < 0.2 do khi Keo/Ha, chong 4 cap chung xuyen vo, nang cap 4 cum puly Headblock 8 cap dung + mau sac Bromma/ZPMC) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 6217255
- File: auto_memory/PLAN.md

## 2026-12-01 15:45 [feat] Hoan tat 4/4 buoc True STS Twistlock Physics, Locked Basket Anchors & Zero-Clipping Beams: StsUnifiedPhysicsAdapter 4 day song song + FixedJoint Twistlock + gioi han van toc 15m/s + auto-reset khi doi kich ban, khoa neo Basket 2 thanh theo end.local va bo OBB dam khoi day dut, mo rong bao H-Beam +4% va sua phan ung cat 1 day H-Beam/Bridle 4-Leg; 86/86 Vitest (506/506 tests) + Playwright + build xanh 100%
- Nhánh: feat/horizon-clouds | Commit trước đó: 0b1c25f
- File: src/rigging/StsUnifiedPhysicsAdapter.js,src/core/physics-world/RiggingMultibodyBridge.js,src/core/physics-world/RiggingCompoundColliders.js,src/rigging/UnifiedPhysicsRuntime.js,src/rigging/UnifiedCableSync.js,src/rigging/UnifiedOogAndBeamSync.js,src/rigging/DynamicRuptureHandler.js,test/sts_basket_bridle_realism.test.js

## 2026-12-01 15:36 [docs] Lap ke hoach 4 buoc True STS Twistlock Physics, Locked Basket Anchors & Zero-Clipping Beams (STS 4 day song song + FixedJoint Twistlock + gioi han van toc 15m/s, khoa neo Basket 2 thanh va chong day dut dong chum, mo rong bao H-Beam va sua phan ung cat 1 day H-Beam/Bridle 4-Leg) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 333ade8
- File: auto_memory/PLAN.md

## 2026-12-01 15:20 [feat] Hoan tat 4/4 buoc Solid Containment, Dual-Bar Basket & Gravity-Falling Stubs: chong xuyen day va dam cheo Flat Rack-OOG, ho tro du 2 thanh Basket Spreader (spreader_beam_0/1) va Lifting Beam direct_hook, chong quay chong chong H-Beam, ep day dut mau do roi that theo trong luc; 85/85 Vitest (503/503 tests) + build + Playwright xanh 100%
- Nhánh: feat/horizon-clouds | Commit trước đó: a1a1a7e
- File: src/core/physics-world/RiggingCompoundColliders.js,src/core/physics-world/RiggingMultibodyBridge.js,src/rigging/UnifiedOogAndBeamSync.js,src/rigging/UnifiedCableSync.js,src/rigging/DynamicRuptureHandler.js,src/rigging/UnifiedPhysicsRuntime.js,src/sim/rigging/draw_update.js,test/flatrack_oog_beam_containment.test.js

## 2026-12-01 15:08 [docs] Lap ke hoach 4 buoc Solid Containment, Dual-Bar Basket & Gravity-Falling Stubs (chong xuyen Flat Rack-OOG, chong dam xuyen noc & quay chong chong H-Beam, ho tro 2 thanh Basket + Lifting Beam, ep day dut roi theo trong luc) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: d5edc70
- File: auto_memory/PLAN.md

## 2026-12-01 15:00 [feat] Hoan tat 3/3 buoc Zero-Pop Rupture Handover & True 3D Beam Twist: xoa 100% nay pung khi cat cap (jointMaxLength >= span+2mm, khe ho OOG 12mm, step(0) chot khoi luong Rapier3D, armUpwardClamp), nha damping 0.04/0.08 & giu canh tay don Z cho H-Beam van xoan 8.1 do va kien 25t chui 5.6 do, 84/84 Vitest (500/500 tests) + Playwright + build xanh 100%
- Nhánh: feat/horizon-clouds | Commit trước đó: 0636065
- File: src/rigging/TwoWayCableCoupler.js,src/rigging/UnifiedCableSync.js,src/core/physics-world/RiggingCompoundColliders.js,src/core/physics-world/RiggingMultibodyBridge.js,src/rigging/DynamicRuptureHandler.js,src/rigging/UnifiedPhysicsRuntime.js,test/rupture_no_pop_and_beam_twist.test.js

## 2026-12-01 14:40 [docs] Lap ke hoach 3 buoc Zero-Pop Rupture Handover & True 3D Beam Twist (chong nay pung khi cat cap, nha damping 0.04/0.08 va giu canh tay don Z cho H-Beam van xoan, xung giai phong luc cang tai goc cat) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: b48b7bc
- File: auto_memory/PLAN.md

## 2026-12-01 14:31 [feat] Hoan tat 3/3 buoc Seamless Hybrid Handover (giu nguyen Keo/Ha chuan 0.0 do & 42 do trong normal_hoist, warm-sync Rapier3D ban giao 1:1 <1mm tuc thi sang dynamic_event khi dut cap/gay chi tiet/roi tu do + Reset hook)
- Nhánh: feat/horizon-clouds | Commit trước đó: 9ebd4c1
- File: src/rigging/UnifiedHandoverController.js,src/rigging/UnifiedPhysicsRuntime.js,src/rigging/UnifiedCableSync.js,src/sim/session/prelift_reset.js,test/hybrid_handover_hoist.test.js

## 2026-12-01 14:22 [docs] Lap ke hoach 3 buoc Seamless Hybrid Handover (Keo/Ha binh thuong giu nguyen bo giai chuan 0.0 do & 42 do, warm-sync Rapier3D ban giao tuc thi 0 khung tre khi dut cap/gay chi tiet/roi tu do) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 87895dd
- File: auto_memory/PLAN.md

## 2026-12-01 14:15 [feat] Hoan tat 3/3 buoc Stable Crane Hoisting & Zero False Slack (Hook kinematic 2 tang, linearDamping<=0.05 + giam chan ngang X/Z, Hysteresis 3 khung, loc EMA xoa qua tai ao 2722% & can bang doi xung Spreader)
- Nhánh: feat/horizon-clouds | Commit trước đó: 6f17ffc
- File: src/core/physics-world/RiggingMultibodyBridge.js,src/rigging/UnifiedPhysicsRuntime.js,src/rigging/TwoWayCableCoupler.js,src/rigging/UnifiedCableSync.js,test/smooth_hoist_lower_realism.test.js

## 2026-12-01 14:03 [docs] Lap ke hoach 3 buoc Stable Crane Hoisting & Zero False Slack (Hook kinematic 2 tang, linearDamping<=0.05 khong ghi truc Y, Hysteresis chong nhap nhay cang/chung, loc EMA xoa qua tai ao 2722% & can bang Spreader) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 476d080
- File: auto_memory/PLAN.md

## 2026-12-01 13:53 [feat] Hoan tat 3/3 buoc Strict Arc-Length Conservation & Smooth Touchdown (bao toan 100% tong chieu dai cung day L0, khoa bat bien restLengthM, dat phy.rigLive=true chong bat dung Spreader khi cham san)
- Nhánh: feat/horizon-clouds | Commit trước đó: c3d433d
- File: src/rigging/SlackCatenaryArc.js,src/rigging/TwoWayCableCoupler.js,src/rigging/UnifiedPhysicsRuntime.js,src/rigging/UnifiedCableSync.js,src/core/physics-world/RiggingMultibodyBridge.js,src/core/physics-world/RiggingCompoundColliders.js,src/sim/rigging/draw_update.js,test/arc_length_invariance.test.js

## 2026-12-01 13:41 [docs] Lap ke hoach 3 buoc Strict Arc-Length Conservation & Smooth Touchdown (bao toan 100% tong chieu dai cung day L0, sua phy.rigLive chong bat dung Spreader 45 do khi ha cham san) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 30dc5d0
- File: auto_memory/PLAN.md

## 2026-12-01 13:32 [feat] Hoan tat 4/4 buoc Zero-Jitter Taut Cables & True Pendulum Gravity (khoa thang cap cang <1mm, sua nguoc upper_0/upper_1 + damping 0.05/0.05 cho Spreader roi con lac + day do dut roi that + dong bo 1:1 L0)
- Nhánh: feat/horizon-clouds | Commit trước đó: c136927
- File: src/rigging/UnifiedCableSync.js,src/rigging/UnifiedPhysicsRuntime.js,src/rigging/TwoWayCableCoupler.js,src/rigging/DynamicRuptureHandler.js,src/sim/rigging/draw_update.js,src/sim/physics/step_engine.js,test/taut_cable_and_pendulum_drop.test.js

## 2026-12-01 13:24 [docs] Lap ke hoach 4 buoc Zero-Jitter Taut Cables & True Pendulum Gravity (khoa thang tuyet doi cap cang, sua nguoc upper_0/upper_1 & day dut roi that, dong bo 1:1 L0 tu phy.cables) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: a9b673f
- File: auto_memory/PLAN.md

## 2026-12-01 13:16 [feat] Hoan tat 4/4 buoc Inextensible Rope Constraints (Rapier3D Hard RopeJoint khoa cung gian cap < 1%, noi suy toi theo substep chong ban ngang Spreader + Golden Test 25t)
- Nhánh: feat/horizon-clouds | Commit trước đó: e3fb587
- File: src/core/physics-world/RapierBackend.js,src/core/physics-world/RiggingMultibodyBridge.js,src/rigging/TwoWayCableCoupler.js,src/rigging/DynamicRuptureHandler.js,src/rigging/UnifiedPhysicsRuntime.js,test/inextensible_cable_lift.test.js

## 2026-12-01 13:04 [docs] Lap ke hoach 4 buoc Inextensible Rope Constraints (Rapier3D Hard RopeJoint khoa cung do gian cap < 1%, chong ban ngang Spreader) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 61c5095
- File: auto_memory/PLAN.md

## 2026-12-01 12:55 [feat] Hoan tat 4/4 buoc Full Solid-Body Collision & Strict Gravity (chong xuyen Flat Rack U-frame/OOG/Spreader, chong bay lo lung, bat mac dinh nut Unified 3D + 3 Golden Tests + E2E Chromium)
- Nhánh: feat/horizon-clouds | Commit trước đó: 9f4168a
- File: src/core/physics-world/RiggingCompoundColliders.js,src/core/physics-world/RiggingMultibodyBridge.js,src/rigging/TwoWayCableCoupler.js,src/rigging/DynamicRuptureHandler.js,src/rigging/UnifiedPhysicsRuntime.js,test/solid_stacking_and_gravity.test.js,e2e/unified-physics.spec.js

## 2026-12-01 12:37 [docs] Lap ke hoach 4 buoc Full Solid-Body Collision & Strict Gravity (chong xuyen Flat Rack/OOG/Spreader, chong bay lo lung, sua nut Unified 3D) vao auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 2aa2be2
- File: auto_memory/PLAN.md

## 2026-12-01 12:27 [feat] Hoan tat 5/5 buoc Hyper-Realistic Unified Physics Engine (Rapier3D WASM + Two-Way XPBD + Breakable Joints + nut bat/tat Unified 3D + 3 Golden Tests)
- Nhánh: feat/horizon-clouds | Commit trước đó: b193dd7
- File: src/core/physics-world/RapierBackend.js,src/core/physics-world/RiggingMultibodyBridge.js,src/rigging/TwoWayCableCoupler.js,src/rigging/DynamicRuptureHandler.js,src/rigging/BreakableJointFracture.js,src/rigging/UnifiedPhysicsRuntime.js,test/unified_multibody_physics.test.js

## 2026-12-01 12:11 [docs] Lap ke hoach 5 buoc nang cap Hyper-Realistic Unified Physics Engine (Rapier3D WASM + Two-Way Coupled XPBD + Breakable Joints) vao auto_memory/PLAN.md (chua viet code, cho Founder duyet mo khoa [LOCK-01] RapierBackend.js).
- Nhánh: feat/horizon-clouds | Commit trước đó: 0563c85
- File: auto_memory/PLAN.md

## 2026-12-01 11:53 [feat] Hoan tat 6/6 buoc Vat ly Va cham & Pha huy Chi tiet 3D Thuc te (1A, 2A, 3A): tinh luc ep cap 2*T*sin(theta/2) va luc va dap dam/san len guong o to (0.08t), su may bien ap (0.25t), co ong va khoi de gay tu ve trong CAD Studio; gay roi 6-DOF roi nay xuong san y=0, giai phong vo va cham, hien HUD ton hai + goi y khac phuc + ghi Bao cao PDF JSA/HSE (Chromium E2E va Vitest xanh 100%).
- Nhánh: feat/horizon-clouds | Commit trước đó: 7b52f3d
- File: src/core/StructuralContactEngine.js,src/graphics/CargoPartStrengthRegistry.js,src/rigging/PartContactDetector.js,src/rigging/FractureDebrisPhysics.js,src/ui/structural_damage_hud.js,src/core/RiskAssessmentReport.js,e2e/structural-fracture.spec.js

## 2026-12-01 11:22 [feat] Hoan tat 6/6 buoc Visual 3D CAD Studio kieu Paint 3D & SolidCraft.io (10+ khoi + ve phac 2D dun khoi 3D, tay nam TransformControls Move/Rotate/Scale, bam gan mat khoi & han Tai cau, 1 tong tai trong chung 3B, nut Boolean Cut PRO trong CMS, xuat .GLB/.OBJ/.STL + Luu Cloud + Dua thang len Cau 3D, hop nhat 3 cua vao; E2E Chromium xanh 100%).
- Nhánh: feat/horizon-clouds | Commit trước đó: 27b975c
- File: src/styles/cad_studio.css,src/ui/cad_studio_panels.js,src/ui/cad_studio_modal.js,src/ui/cad_studio_viewport.js,src/saas/custom_cargo_data.js,src/saas/workspace_platform_ext.js,src/main.js,app/index.html,src/i18n/sim_ui_phrases.js,e2e/cad-studio.spec.js

## 2026-12-01 10:58 [feat] Gan lien ket bam vao Logo SAFELIFT3D tren thanh tren cung Xưởng 3D (/app/), man hinh Dang nhap va /admin de quay ve ngay trang chu chinh (/ hoac /vi/ theo ngon ngu dang dung).
- Nhánh: feat/horizon-clouds | Commit trước đó: 3789751
- File: app/index.html,src/main.js,src/saas/auth_screen.js,src/saas/admin_panels.js

## 2026-12-01 10:48 [fix] Dong bo thanh truot tai trong chinh xac (#inp-Weight/#v-Weight) khi mo mau tu URL va bo sung E2E kiem thu tron bo 8/8 the mau 3D tren Chromium that (giu nguyen bat buoc dang nhap truoc khi vao 3D).
- Nhánh: feat/horizon-clouds | Commit trước đó: 545fabf
- File: src/seo/url_launch_apply.js,e2e/seo-and-platform.spec.js

## 2026-12-01 10:43 [fix] Sua loi bam 'Mo chay thu 3D' tu Thu vien 8 mau (/gallery/, /vi/thu-vien-mau/) va 4 cong cu tinh mien phi khong nap dung mau 3D: chuyen doc tham so URL (cargo, beam, crane, slingType, load, L/W/H, cogX/Z) sang module url_launch_apply.js va goi ngay trong bootSimulator().
- Nhánh: feat/horizon-clouds | Commit trước đó: 7d158cb
- File: src/seo/url_launch_apply.js,src/main.js,src/sim/state.js,src/sim/session/prelift_reset.js,e2e/seo-and-platform.spec.js

## 2026-12-01 10:33 [feat] Hoan tat 12/12 buoc SafeLift3D Platform 2.0: SEO song ngu Google/Bing (/ va /vi/) + 4 cong cu tinh mien phi + thu vien 8 mau /gallery/ + sitemap; Nen tang soan thao 3D Cargo Composer + Kho Dung Cu 1 cham + Kho CAD IndexedDB + link chia se /share/:id; CMS Ma tran goi 4 tang va ngoai le tung user trong /admin (74/74 file Vitest 470 tests, 8/8 Chromium Playwright E2E, vite build 13 trang va check:dist xanh 100%).
- Nhánh: feat/horizon-clouds | Commit trước đó: 699f892
- File: index.html,vi/index.html,app/index.html,src/seo/*,src/core/CustomCargoSchema.js,src/graphics/CustomCargoMeshBuilder.js,src/ui/custom_cargo_composer.js,src/saas/tier_entitlements.js,src/saas/admin_tier_matrix_panel.js,src/saas/session_entitlements_bridge.js,src/saas/shared_plan_service.js,src/saas/equipment_3d_bridge.js,src/utils/localCadVault.js,firestore.rules,e2e/seo-and-platform.spec.js

## 2026-12-01 10:00 [docs] Lap ke hoach 12 buoc (3 giai doan) nang cap SafeLift3D Platform 2.0: SEO da ngon ngu + 4 cong cu mien phi + Thu vien mau; 3D Cargo Composer + Kho dung cu 1 cham + IndexedDB CAD + Link chia se 3D; va CMS Enterprise Plan & Entitlement Matrix (Founder da duyet mo khoa firestore.rules LOCK-04)
- Nhánh: feat/horizon-clouds | Commit trước đó: 05ec0a1
- File: auto_memory/PLAN.md

## 2026-12-01 09:33 [fix] Sua triet de do bong 3D thuc: them GPU ShadowMaterial catcher tren san TechGridFloor, gan sunLight.target vao scene, hieu chinh goc den & cuong do Softbox chong chay trang, sua loi doc kich thuoc/goc xoay bong tiep xuc (state.L/W/H + quaternion yaw) va bat castShadow lien tuc cho day cap/xich/dai vai
- Nhánh: feat/horizon-clouds | Commit trước đó: 8436549
- File: src/graphics/StudioLightingRig.js,src/graphics/EnvironmentManager.js,src/graphics/HorizonSkyDome.js,src/graphics/TechGridFloor.js,src/graphics/JobsiteSiteVisuals.js,src/sim/telemetry.js,src/sim/rigging/hook_pool.js,src/styles/industrial_theme.css,test/tech_grid_floor.test.js

## 2026-12-01 09:15 [feat] Hoan tat 6/6 buoc nang cap my thuat 3D Studio (Softbox IBL, Dark Studio, Dynamic DPR, PBR underside shading & chong moire, luoi fwidth & bong mem, che do 3D/2D Orthographic, doi nhanh 1 cham Dark/Light) va phong cach nut bam cong nghiep (industrial_theme.css, giu nguyen 100% vi tri bo cuc cu)
- Nhánh: feat/horizon-clouds | Commit trước đó: 644a1f4
- File: src/graphics/StudioLightingRig.js,src/graphics/pbr/StudioFinishUpgrader.js,src/graphics/TechGridFloor.js,src/graphics/OrthoCameraBridge.js,src/styles/industrial_theme.css,src/i18n/sim_ui_phrases.js

## 2026-12-01 08:52 [docs] Lap ke hoach 6 buoc nang cap my thuat 3D Studio (IBL Softbox, Dynamic DPR, PBR can bang cong nghiep, luoi ky thuat fwidth, che do 3D/2D Orthographic, doi nhanh Dark/Light) va phong cach nut bam cong nghiep lay cam hung tu backsweep.com (chua viet code, cho Founder duyet)
- Nhánh: feat/horizon-clouds | Commit trước đó: 639321b
- File: auto_memory/PLAN.md

## 2026-11-17 11:56 [feat] Hoan tat 6/6 buoc: Dung thu 24h Pro Trial + chong lap Gmail (trial_devices), Ma tran khoa CMS realtime (system_config/feature_locks), Tem ban quyen 3D (BrandDecalHelper), Watermark man hinh Free/Trial va Trang Risk Assessment JSA/HSE dong khi xuat PDF.
- Nhánh: feat/horizon-clouds | Commit trước đó: 0d1a7ad
- File: src/saas/trial_access.js,src/saas/trial_banner.js,src/saas/feature_locks_cms.js,src/saas/admin_feature_locks_panel.js,src/graphics/BrandDecalHelper.js,src/saas/viewport_watermark.js,src/core/RiskAssessmentReport.js,firestore.rules

## 2026-11-17 10:33 [fix] Hoan tat Hotfix: dong bo UI theo cay phan cap (CableTelemetryMapper.js), parity day du thong so cho cap tang tren, sua goc ngang [0..90] xoa loi 96 do va chia tai dan hoi 4 diem theo EA + GJ XPBD (ElasticFourPointSolver.js)
- Nhánh: feat/horizon-clouds | Commit trước đó: 0b2c234
- File: src/rigging/CableTelemetryMapper.js,src/rigging/ElasticFourPointSolver.js,src/rigging/DnvFourPointLift.js,src/rigging/RiggingPhysicsSolver.js,src/graphics/SlingAngleGizmo.js,src/sim/physics/cables_break.js,src/sim/physics/beams_seed.js,src/sim/telemetry.js,test/elastic_four_point_torsion.test.js

## 2026-11-17 10:06 [fix] Bo sung 6 dau chu thap & tia laser chieu CoG len 6 mat kien hang; lam mem hoa loang lo PBR bang radial gradient tu nhien thay vi khoi vuong
- Nhánh: feat/horizon-clouds | Commit trước đó: 1f1a4ee
- File: src/graphics/CoGFaceProjection.js,src/graphics/index.js,src/sim/rigging/hook_pool.js,src/sim/cargo/shell_rebuild.js,src/sim/gear/editor.js,src/graphics/pbr/IndustrialWearPBR.js,src/graphics/pbr/StressPBRMaterials.js,src/graphics/pbr/ProceduralTextures.js,src/graphics/pbr/SurfacePBRUpgrader.js,test/cog_gizmo_drag.test.js

## 2026-11-17 09:53 [fix] Tu dong bat X-Ray + thanh truc X/Y/Z khi giu keo CoG va giu Shift keo do sau logic theo camera; giu nguyen ban do PBR khi model OBJ/CAD tai xong va nang cap vat lieu go/thep/nen be tong tu nhien hon
- Nhánh: feat/horizon-clouds | Commit trước đó: 8a9d856
- File: src/graphics/CoGGizmoHelper.js,src/sim/gear/editor.js,src/sim/telemetry.js,src/graphics/pbr/SurfacePBRUpgrader.js,src/graphics/pbr/IndustrialWearPBR.js,src/graphics/pbr/StressPBRMaterials.js,src/graphics/PBRMaterialFactory.js,src/sim/library/parsers.js,src/sim/cargo/shell_rebuild.js,src/sim/scene.js,src/graphics/JobsiteSiteVisuals.js

## 2026-11-17 09:22 [feat] Hoan tat toi uu UI/UX Viewport sach, keo tha CoG 3 truc, 4 Quick Toggles taskbar va nang cap PBR hao mon cong nghiep (CoGGizmoHelper, IndustrialWearPBR, ElevationRulerTool, Angle Gizmo always-on, IBL bai cang).
- Nhánh: feat/horizon-clouds | Commit trước đó: 0c51cd1
- File: CoGGizmoHelper.js,IndustrialWearPBR.js,PBRMaterialFactory.js,EnvironmentManager.js,ElevationRulerTool.js,hook_pool.js,editor.js,state.js,presets_events.js,reconstruction_export.js,scene.js,index.html

## 2026-11-17 09:01 [feat] Hoan tat Cay Dinh Danh Phan Cap (HierarchicalNaming.js): gan ten de quy tu Moc Cau (LP1, LP2 -> LP11, LP12 / LP21, LP22 -> LP111...), dong bo nhan 3D, Inspector, canh bao goc, dut cap, Compliance va ReplayRecorder 60s.
- Nhánh: feat/horizon-clouds | Commit trước đó: b8fde5b
- File: src/rigging/HierarchicalNaming.js,src/rigging/index.js,src/sim/physics/hoist_contacts.js,src/sim/physics/beams_seed.js,src/sim/telemetry.js,src/sim/gear/editor.js,src/sim/physics/step_engine.js,src/sim/physics/cables_break.js,src/sim/compliance.js,src/rigging/ReplayRecorder.js,test/hierarchical_naming.test.js

## 2026-11-17 08:30 [feat] Hoan tat ke hoach 11 buoc 5 Tru cot Vat ly & Ky thuat Nang ha (DNV-ST-N001 / ASME B30): DNV 4 diem thong nhat, Pin vs Bow stress, Gizmo goc 3D + mui ten luc, Compound/CCD <1mm, XPBD gio & whip, roi tu do & uon dam Euler-Bernoulli, ReplayRecorder 60s.
- Nhánh: feat/horizon-clouds | Commit trước đó: 3469696
- File: DnvFourPointLift.js,LocalizedHardwareStress.js,HardwareBearingTracker.js,SlingAngleGizmo.js,ForceVectorField.js,CompoundColliders.js,CableMaterialBehavior.js,LoadPathGravity.js,ReplayRecorder.js

## 2026-11-17 07:56 [feat] Hoan thien bang mau va so soc den chuan EN 1492-1 (1T Tim 1 soc -> 2T Xanh 2 soc -> 3T Vang 3 soc -> 4T Xam 4 soc -> 5T Do 5 soc -> 6T Nau 6 soc -> 8T Xanh duong 8 soc -> 10T Cam 10 soc -> >=12T Cam khong soc), truyen dung swlT/parts vao drawMeta va sua drawWebSlingMaps khong ep so soc toi thieu 2.
- Nhánh: feat/horizon-clouds | Commit trước đó: b97bbea
- File: src/core/ElasticSlingEngine.js,src/graphics/pbr/ProceduralTextures.js,src/sim/physics/step_engine.js,src/sim/scene.js,src/sim/rigging/draw_update.js,test/v3_ruler_drag_hoist_sts_gear_regression.test.js

## 2026-11-17 07:47 [fix] Sua khoang ho giua dai vai Webbing va co khuyen do gioi han 48 vong cat mat diem cuoi #49 (nang len 64 vong & long khit 13cm vao trong co khuyen), dong thoi sua Lifting Beam khi keo doi chieu dai thi cac chot cap tren/duoi trong hoist_contacts.js co gian dong bo theo memberSpec('main').length.
- Nhánh: feat/horizon-clouds | Commit trước đó: 5576b52
- File: src/rigging/WebbingSlingMeshBuilder.js,src/sim/rigging/hook_pool.js,src/sim/rigging/draw_update.js,src/sim/physics/hoist_contacts.js,src/sim/session/ui_units_bom.js,test/v3_ruler_drag_hoist_sts_gear_regression.test.js

## 2026-11-17 07:17 [feat] Sua loi ma tran doi xung khien Web Sling bi tach dot nam ngang va nang cap Webbing Sling chuan EN 1492-1 voi dai 2 lop lien mach bo mep, khuyen thuon boc bat den chong mai mon, chi may chu X/zig-zag, tem xanh/trang va van vai polyester PBR 1024px.
- Nhánh: feat/horizon-clouds | Commit trước đó: 34c587d
- File: src/rigging/WebbingSlingMeshBuilder.js,src/rigging/SlingPerfHelper.js,src/rigging/index.js,src/graphics/pbr/ProceduralTextures.js,src/graphics/PBRMaterialFactory.js,src/sim/rigging/hook_pool.js,src/sim/rigging/draw_update.js,test/v3_ruler_drag_hoist_sts_gear_regression.test.js

## 2026-11-17 07:12 [fix] Thu gon be ngang Web Sling tai nang ve ty le thuc te (~11.3 cm thay vi 30 cm), bo sung tu dien sim_ui_phrases.js va dong bo song ngu Viet-Anh cho thuoc do 3D, telemetry HUD/3D, gear editor va badge cẩu/nen.
- Nhánh: feat/horizon-clouds | Commit trước đó: 6c552c4
- File: src/rigging/SlingPerfHelper.js,src/sim/rigging/draw_update.js,src/graphics/ElevationRulerTool.js,src/i18n/sim_ui_phrases.js,src/i18n/index.js,src/sim/session/presets_events.js,src/sim/telemetry.js,test/v3_ruler_drag_hoist_sts_gear_regression.test.js

## 2026-11-16 22:49 [fix] Bo sung 4 chuoi dich tieng Anh con thieu cho moc lo lung va chu thich Follow, toi uu ham hash bau troi khong dung sin() de pass CI GitHub.
- Nhánh: feat/horizon-clouds | Commit trước đó: 913a7f0
- File: src/sim/session/presets_events.js,src/graphics/HorizonSkyDome.js,e2e/saas-accessibility.spec.js

## 2026-11-16 22:23 [feat] Hoan tat V4: chong xuyen da go khi keo lech/xoay kien, ReplayRecorder 60s day du OOG/Lashing/cat cap, thuoc do ben phai so 2x, toi uu Tablet & STS Ha em
- Nhánh: feat/horizon-clouds | Commit trước đó: cabbd24
- File: src/graphics/JobsiteSiteVisuals.js,src/sim/physics/beams_seed.js,src/sim/physics/step_engine.js,src/rigging/ReplayRecorder.js,src/sim/library/reconstruction_export.js,src/sim/session/presets_events.js,src/graphics/ElevationRulerTool.js,src/styles/tablet.css,src/main.js,src/graphics/SceneRenderer.js

## 2026-11-16 21:52 [feat] Hoan tat 6 buoc UX/Vat ly 3D & Ghi/Xem lai: bo cuc toi khi tat cau, keo dat thuoc & bat Diem Do cap/ma ni, dblclick Ha/Keo, mo khoa chinh thong so cap, het giat STS Direct, va ReplayRecorder ghi toan bo trang thai
- Nhánh: feat/horizon-clouds | Commit trước đó: cde2199
- File: src/sim/scene.js,src/sim/physics/beams_seed.js,src/sim/physics/hoist_contacts.js,src/sim/physics/step_engine.js,src/sim/gear/editor.js,src/sim/session/ui_units_bom.js,src/sim/session/prelift_reset.js,src/sim/session/presets_events.js,src/graphics/ElevationRulerMath.js,src/graphics/ElevationRulerTool.js,src/rigging/ReplayRecorder.js,src/sim/library/reconstruction_export.js

## 2026-11-16 21:03 [feat] Nang cap 7 diem UX & Vat ly 3D: Ha/Ha dat em tai cho, Camera Goc xoay muot khi dang nang ha, day Lashing om khit khong toe vay, multi-select chinh dong thoi thiet bi cung loai, kien dung/nghieng that tren go ke 3D, mac dinh SWL >= 12 MT giu nguyen duong kinh, va bo sung Cay thuoc do cao do 3D (Hook/Ngang/Dinh/Day) + Diem do di chuot (ElevationRulerTool.js)
- Nhánh: feat/horizon-clouds | Commit trước đó: b6fa36d
- File: src/graphics/ElevationRulerTool.js,src/graphics/JobsiteSiteVisuals.js,src/rigging/FlatRackLashingPhysics.js,src/rigging/PretensionSolver.js,src/sim/gear/editor.js,src/sim/library/reconstruction_export.js,src/sim/physics/beams_seed.js,src/sim/physics/cables_break.js,src/sim/physics/hoist_contacts.js,src/sim/scene.js,src/sim/session/prelift_reset.js,src/sim/session/presets_events.js,src/sim/state.js,src/sim/telemetry.js,index.html,test/pretension_nhom_cap.test.js,test/optimize_horizon_cargo_perf.test.js,test/v2_ux_dunnage_ruler_regression.test.js

## 2026-11-16 20:24 [feat] Dong bo 3D that cho Tab 6 Cong truong (JobsiteSiteVisuals.js: da ke go 2/3/4/Grid Mat, tiet dien, loai go/thep I, do doc va tam lot chan chong cau), sua day chang Flat Rack om khit & dut tuan tu tu nhien (FlatRackLashingPhysics.js) va doi nut Camera Auto thanh Follow bam tinh tien khong tu zoom-in
- Nhánh: feat/horizon-clouds | Commit trước đó: c6cee28
- File: src/graphics/JobsiteSiteVisuals.js,src/rigging/FlatRackLashingPhysics.js,src/sim/cargo/containers_iso.js,src/sim/scene.js,src/sim/physics/flatrack_payload.js,src/sim/library/reconstruction_export.js,src/sim/session/presets_events.js,src/sim/telemetry.js,index.html,test/jobsite_lashing_follow_regression.test.js

## 2026-11-16 19:57 [feat] Chuan hoa toc do nang/ha dong nhat 0.85 m/s*scale cho moi phuong an (khong phu thuoc tai/ngang) va sua triet de loi STS Container Spreader ban tung kien hang len (UnifiedHoistProfile.js, tach xung XPBD cap STS Direct, khoa gioi han van toc buoc)
- Nhánh: feat/horizon-clouds | Commit trước đó: cf04c60
- File: src/rigging/UnifiedHoistProfile.js,src/rigging/index.js,src/sim/physics/step_engine.js,src/sim/physics/cables_break.js,src/sim/physics/hoist_contacts.js,src/sim/physics/beams_seed.js,test/optimize_horizon_cargo_perf.test.js,STATE.md

## 2026-11-16 19:31 [feat] Thay cac thanh ke gio bang may troi bồng bềnh đa múi (multi-lobed cumulus mask destination-in khong vo hinh, doi mau theo bau troi) va nang cap texture nen be tong cang co khe co gian, van xoa, hat soi da cap
- Nhánh: feat/horizon-clouds | Commit trước đó: c42dd89
- File: src/sim/weather_fx.js,src/graphics/pbr/ProceduralTextures.js,src/graphics/PBRMaterialFactory.js,test/optimize_horizon_cargo_perf.test.js

## 2026-11-16 19:00 [feat] Sua vo hinh may gio bay (loai bo gradient cham canh o vuong, thu gon hat suong va them luong gio windStreaks + khu bac mau troi dem bang dither) va bo sung thanh chinh Do sang (Brightness) / Tuong phan (Contrast) kieu game trong Graphics
- Nhánh: feat/horizon-clouds | Commit trước đó: 365ac3b
- File: src/graphics/GraphicsToneHelper.js,src/graphics/HorizonSkyDome.js,src/graphics/SceneRenderer.js,src/graphics/index.js,src/sim/weather_fx.js,index.html,src/sim/session/presets_events.js,test/optimize_horizon_cargo_perf.test.js

## 2026-11-16 18:48 [fix] Bit kin loi/day rong va bat DoubleSide + kinh toi dac cho xe buyt 3D/container (SolidShellSealer.js) va dong bo he mau HorizonSkyDome khop tuyet doi voi suong mu fog_fragment de chan troi chuyen mau muot khong chia 2 mang
- Nhánh: feat/horizon-clouds | Commit trước đó: e588b0f
- File: src/graphics/SolidShellSealer.js,src/graphics/HorizonSkyDome.js,src/graphics/index.js,src/sim/scene.js,src/sim/library/parsers.js,src/sim/cargo/specialty_meshes.js,test/optimize_horizon_cargo_perf.test.js

## 2026-11-16 18:30 [feat] Hoan tat 6 buoc toi uu tong the va sua loi: hoa muot chan troi, bo sung 3D Steel Pipe (OOG), dong nhat Vehicle xe buyt, toi uu tai CAD va vong lap 60Hz
- Nhánh: feat/horizon-clouds | Commit trước đó: 0203cc3
- File: src/graphics/GroundHorizonFade.js,src/graphics/HorizonSkyDome.js,src/graphics/SpecialtyCargoMeshes.js,src/graphics/index.js,src/rigging/SlingPerfHelper.js,src/rigging/index.js,src/core/AssetLoaders.js,src/sim/scene.js,src/sim/state.js,src/sim/cargo/specialty_meshes.js,src/sim/cargo/shell_rebuild.js,src/sim/library/parsers.js,src/sim/rigging/draw_update.js,src/sim/telemetry.js,test/optimize_horizon_cargo_perf.test.js

## 2026-11-16 17:37 [fix] Sửa trạng thái khởi tạo/Reset cho Basket Spreader (footprint_rig.js, park_apply.js, prelift_reset.js, presets_events.js): giữ cáp dưới ngắn 2 m và 2 ngáng vàng gần hai đầu kiện, bỏ chia 58/42 và bỏ ghi đè giãn L0 khi Reset
- Nhánh: feat/horizon-clouds | Commit trước đó: cb1e232
- File: src/sim/physics/footprint_rig.js,src/sim/gear/park_apply.js,src/sim/session/prelift_reset.js,src/sim/session/presets_events.js,test/pretension_nhom_cap.test.js,test/rigging.test.js,auto_memory/CONTEXT.md

## 2026-11-16 17:03 [fix] Mở khóa lực kéo nhấc kiện hàng thật cho Basket Spreader (beams_seed.js, hoist_contacts.js, RiggingPhysicsSolver.js), ngăn giãn cáp dưới và thêm test kiểm chứng nhấc tải Basket (pretension_nhom_cap.test.js)
- Nhánh: feat/horizon-clouds | Commit trước đó: 8bf431e
- File: src/sim/physics/beams_seed.js,src/sim/physics/hoist_contacts.js,src/rigging/RiggingPhysicsSolver.js,test/pretension_nhom_cap.test.js,test/rigging.test.js,auto_memory/CONTEXT.md

## 2026-11-16 16:35 [fix] Sửa lỗi dLowAx trừ nhầm halfZ^2 khiến ngáng vàng Basket lơ lửng trên xích dưới chùng (hoist_contacts.js) và khóa test không cho xích dưới chùng giữa không trung (pretension_nhom_cap.test.js)
- Nhánh: feat/horizon-clouds | Commit trước đó: 5c2f0fb
- File: src/sim/physics/hoist_contacts.js,test/pretension_nhom_cap.test.js,auto_memory/CONTEXT.md

## 2026-11-16 16:19 [fix] Giữ cố định chiều dài cáp dưới r2 cho 2 thanh ngáng Basket khi hạ móc (alignBasketBars), bỏ cơ chế trượt vào tâm làm giãn cáp và bổ sung test bảo toàn chiều dài cáp (test/pretension_nhom_cap.test.js)
- Nhánh: feat/horizon-clouds | Commit trước đó: d4193a6
- File: src/sim/physics/hoist_contacts.js,test/pretension_nhom_cap.test.js,auto_memory/CONTEXT.md

## 2026-11-16 16:07 [fix] Sửa 2 thanh ngáng Basket tự rũ vào trong kéo trĩu cáp trên khi hạ móc (alignBasketBars) và tăng độ mềm mại tự nhiên cho xích/cáp chùng (draw_update.js, BrokenCableWhipXPBD.js)
- Nhánh: feat/horizon-clouds | Commit trước đó: d7a91f7
- File: src/sim/physics/hoist_contacts.js,src/sim/rigging/draw_update.js,src/rigging/BrokenCableWhipXPBD.js,test/pretension_nhom_cap.test.js,auto_memory/CONTEXT.md

## 2026-11-16 15:53 [fix] Sửa vật lý trọng trường cho 2 thanh ngáng Basket (alignBasketBars): thanh thép nặng kéo căng thẳng cáp trên hoặc ngồi lên nóc hàng thay vì bay lơ lửng ra ngoài khi cáp chùng
- Nhánh: feat/horizon-clouds | Commit trước đó: 41026f4
- File: src/sim/physics/hoist_contacts.js,test/pretension_nhom_cap.test.js

## 2026-11-16 15:44 [fix] Sửa nút Nhớm Cáp (pretensionRig -> PretensionSolver.js) để kéo móc cẩu & ngáng lên đúng cao độ căng toàn bộ cáp thực tế trong khi kiện hàng vẫn chạm đất 0.00 m trên đủ 11 cấu hình ngáng
- Nhánh: feat/horizon-clouds | Commit trước đó: b1648c1
- File: src/rigging/PretensionSolver.js,src/rigging/index.js,src/sim/session/prelift_reset.js,src/sim/physics/step_engine.js,src/sim/physics/beams_seed.js,src/sim/physics/hoist_contacts.js,src/sim/rigging/draw_update.js,test/pretension_nhom_cap.test.js

## 2026-11-16 15:19 [feat] Hoàn tất 5/5 bước nâng cấp H-Style Lifting Beam (2 thanh ngang 4 góc) với tùy chọn liên kết Trên (Direct Hook Link / 2 cáp-xích) và Dưới (4 cáp-xích 4 góc / Gắp Container Twistlock)
- Nhánh: feat/horizon-clouds | Commit trước đó: d55a201
- File: src/rigging/HStyleLiftingBeam.js,src/sim/state.js,src/sim/cargo/specialty_meshes.js,src/sim/cargo/shell_rebuild.js,src/sim/physics/hoist_contacts.js,src/sim/physics/cables_break.js,src/sim/physics/footprint_rig.js,src/sim/physics/beams_seed.js,src/sim/telemetry.js,src/sim/session/prelift_reset.js,src/sim/session/ui_units_bom.js,src/sim/plan_wizard.js,index.html,test/h_style_lifting_beam.test.js,test/rigging.test.js

## 2026-11-16 14:40 [docs] Lập kế hoạch 5 bước nâng cấp Lifting Beam sang cấu tạo H-Style Lifting Beam (2 thanh ngang 4 góc) với tùy chọn liên kết Trên (Direct Hook Link / 2 cáp-xích) và Dưới (Gắp trực tiếp Container / 4 cáp-xích 4 góc)
- Nhánh: feat/horizon-clouds | Commit trước đó: 9a94f2a
- File: auto_memory/PLAN.md,STATE.md,auto_memory/CONTEXT.md

## 2026-11-16 14:27 [refactor] Loại bỏ 3 loại ngáng thừa khỏi giao diện chọn ngáng, Wizard và danh mục mặc định (Cascaded Spreader System, Spreader Beam Truss, Equalizer Beam) mà vẫn giữ tương thích nếu phương án cũ có lưu
- Nhánh: feat/horizon-clouds | Commit trước đó: 7965757
- File: index.html,src/sim/plan_wizard.js,src/sim/state.js,src/saas/feature_access_ui.js

## 2026-11-16 14:01 [fix] Sửa lỗi hàm chiếu bề mặt 3D thật đẩy ngang các đoạn cáp ở trên cao (làm gãy khúc dây dưới ma-ní ngáng basket) và căn chiều dài đoạn cáp căng trong PhysicalCableSolver
- Nhánh: feat/horizon-clouds | Commit trước đó: a937ce5
- File: src/rigging/TrueMeshSurfaceContact.js,src/sim/rigging/draw_update.js,test/rigging_realism_sts_contact.test.js

## 2026-11-16 13:42 [feat] Hoàn tất 6/6 bước nâng cấp tiếp xúc bề mặt 3D thực (0mm khe hở), dầm chữ H uốn đồng bộ không lòi gân đen, chuẩn hóa ngáng STS ISO 668/1161 và sửa vật lý đứt cáp không bắn tia đỏ
- Nhánh: feat/horizon-clouds | Commit trước đó: 942f433
- File: src/rigging/TrueMeshSurfaceContact.js,src/rigging/StsSpreaderRealism.js,src/rigging/BrokenCableWhipXPBD.js,src/rigging/RigidInertialDynamics.js,src/sim/cargo/shell_rebuild.js,src/sim/cargo/specialty_meshes.js,src/sim/rigging/hook_pool.js,src/sim/rigging/draw_update.js,src/sim/physics/beams_seed.js,test/rigging_realism_sts_contact.test.js

## 2026-11-16 13:24 [docs] Lập kế hoạch 6 bước nâng cấp chuyên sâu tiếp xúc bề mặt 3D thực (0mm khe hở), sửa dầm chữ H lòi thanh đen, chuẩn hóa ngáng STS ISO 668/1161 và sửa lỗi cắt cáp bắn tia đỏ lên trời
- Nhánh: feat/horizon-clouds | Commit trước đó: aa8244a
- File: auto_memory/PLAN.md,STATE.md,auto_memory/CONTEXT.md

## 2026-11-16 12:20 [feat] Hoàn tất 6/6 bước nâng cấp Hyper-Realistic Rigging Simulator: Va chạm CCD & ma sát/độ nảy vật liệu, chống xuyên cáp đa sợi, quật cáp XPBD khi đứt, quán tính lệch tâm Steiner & vật liệu PBR hiển thị ứng suất SWL (43/43 file, 326/326 test xanh)
- Nhánh: feat/horizon-clouds | Commit trước đó: d5bce77
- File: src/rigging/CollisionMaterialSolver.js,src/rigging/BrokenCableWhipXPBD.js,src/rigging/CableDynamicsXPBD.js,src/rigging/RigidInertialDynamics.js,src/graphics/pbr/StressPBRMaterials.js,src/graphics/PBRMaterialFactory.js,src/sim/physics/cables_break.js,src/sim/rigging/draw_update.js,test/hyper_realistic_physics_pbr.test.js

## 2026-11-16 12:05 [docs] Lập kế hoạch 6 bước nâng cấp Hyper-Realistic Rigging Simulator (CCD, ma sát/độ nảy vật liệu, quật cáp XPBD, quán tính lệch tâm và PBR ứng suất căng) trong auto_memory/PLAN.md
- Nhánh: feat/horizon-clouds | Commit trước đó: 00a0f18
- File: auto_memory/PLAN.md,STATE.md,auto_memory/CONTEXT.md

## 2026-11-16 11:56 [fix] Nâng cấp bộ tạo mây vòm trời sang 3D Quintic Gradient Noise trên mặt cầu liền mạch để xóa hoàn toàn hiện tượng mây vỡ thành khối chắp vá và tia kéo giãn ở góc trên
- Nhánh: feat/horizon-clouds | Commit trước đó: db93241
- File: src/graphics/HorizonSkyDome.js

## 2026-11-16 11:47 [feat] Nang cap mau sac chan troi theo 5 anh tham khao (xanh bien ban ngay & cam vang hoang hon), bo sung shader may xa da tang (Cumulus + Cirrus) troi nhe va khoa chong weather_fx ghi de mau xam suong mu.
- Nhánh: feat/horizon-clouds | Commit trước đó: bcde67b
- File: src/graphics/HorizonSkyDome.js,src/graphics/EnvironmentManager.js,src/graphics/SceneRenderer.js,test/graphics.test.js

## 2026-11-16 11:10 [feat] Chuyen ngon ngu khoi dong mac dinh sang Tieng Anh (en), tu dong migrate safelift3d.lang cu va dong bo song ngu 2 chieu EN-VI giua Splash, Auth, CMS, Workspace, Contact Dialog va 3D Simulator.
- Nhánh: feat/hide-dev-contact-antispam | Commit trước đó: de6e794
- File: public/loading-screen-init.js,src/i18n/index.js,src/i18n/cargo_labels.js,src/saas/i18n.js,src/saas/feature_access_ui.js,src/saas/admin_panels.js,src/saas/workspace_dashboard.js,src/saas/contact_dialog.js,src/main.js,test/i18n_keys.test.js

## 2026-11-16 10:54 [fix] Sua triet de loi nhay man hinh 3D truoc UI (hien -> an den -> hien lai): giu #app-loading-screen cho toi khi onAuthStateChanged va bootSimulator hoan tat, khoa #canvas-container opacity 0 cho toi khi body.app-ready san sang, va dong bo man trap den chi mo ra 1 lan duy nhat.
- Nhánh: feat/hide-dev-contact-antispam | Commit trước đó: 24cf4e4
- File: src/styles/brand_splash.css,src/saas/session_ui_bindings.js,src/saas/session.js

## 2026-11-16 10:48 [feat] Nang cap do phan giai hinh nen len 2K (2048x1142) voi bo loc khu nhieu JPEG Bilateral + lam sac canh Vector Clamp-Guided, bo pre-stretch inset -4% va tinh chinh duong cong Cinematic Dolly Zoom-In 28s muot ma.
- Nhánh: feat/hide-dev-contact-antispam | Commit trước đó: 5cf993e
- File: public/brand/industrial-lifting-bg.png,src/styles/brand_splash.css,src/saas/saas.css

## 2026-11-16 10:42 [feat] Cap nhat hinh nen cau cang Digital Twin moi da xoa sach logo Gemini o goc duoi phai, giu hieu ung Cinematic Zoom-In va bo sung man trap Fade-in Den -> Mo dan he thong 3D (playCinemaWorkspaceReveal) khi dang nhap.
- Nhánh: feat/hide-dev-contact-antispam | Commit trước đó: fc87f34
- File: public/brand/industrial-lifting-bg.png,src/styles/brand_splash.css,src/saas/saas.css,src/saas/session_ui_bindings.js,src/saas/session.js,test/auth_screen.test.js

## 2026-11-16 09:58 [feat] Nang cap hop thoai Gop y ky thuat len chuan Enterprise: bo huy hieu va cau chu tu quang cao chong spam/an email, thay phep tinh cong don gian bang Thanh truot Khoa Xac Nhan Thao Tac (Slide-to-Unlock Interlock) co kiem tra quy dao keo thuc te va chu ky FNV-1a.
- Nhánh: feat/hide-dev-contact-antispam | Commit trước đó: e8d00ef
- File: src/saas/feedback.js,src/saas/contact_dialog.js,src/i18n/contact_keys.js,src/saas/saas.css,test/feedback_mailto.test.js

## 2026-11-16 09:46 [feat] An hoan toan SDT va email ca nhan khoi man hinh cong khai, HTML tinh va goi dist/, thay bang hop thoai Gui gop y chong bot/spam 5 lop va chi giai ma ban giao email khi khach xac minh gui thanh cong.
- Nhánh: feat/hide-dev-contact-antispam | Commit trước đó: fe8bb18
- File: src/saas/feedback.js,src/saas/contact_dialog.js,src/i18n/contact_keys.js,src/saas/i18n.js,src/saas/saas.css,src/saas/branding.js,src/saas/auth_rate_limit.js,src/saas/auth_screen.js,src/saas/feature_access_ui.js,src/saas/session_ui_bindings.js,index.html,test/feedback_mailto.test.js,test/auth_screen.test.js

## 2026-11-15 17:08 [fix] Ngắt render WebGL khi màn hình đang khóa hoặc mở modal Workspace để giải phóng CPU SwiftShader, cho phép khóa tài khoản tức thì khi Firebase Auth gặp DB_TIMEOUT, sửa pattern regex /v ở Catalog CMS và đồng bộ timeout Playwright Auth CI.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 4864b45
- File: src/graphics/SceneRenderer.js,src/saas/session.js,src/saas/admin_catalog_audit_panels.js,playwright.auth.config.js

## 2026-11-15 16:31 [fix] Tang timeout Playwright tren GitHub CI (180s) de khong bi cat ngang khi SwiftShader render khung hinh 1080p/1440p
- Nhánh: codex/safelift-g0-ci | Commit trước đó: e002cdf
- File: playwright.config.js

## 2026-11-15 16:06 [feat] Buoc 4/4: Dong bo Logo-Icon app-icon.png tai CMS admin, sua main-logo.svg tu chua va nghiem thu DONE qua 309 test, build, anh trinh duyet
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 0264c2a
- File: src/saas/admin_panels.js,src/saas/admin_cms.css,public/safelift3d-icons/branding/main-logo.svg,auto_memory/PLAN.md,STATE.md,auto_memory/CONTEXT.md

## 2026-11-15 15:56 [feat] Buoc 3/4: Hien thi lai Logo-Icon dong bo app-icon.png va cap nhat nen industrial-lifting-bg.png Zoom Out cho man hinh Dang nhap/Xac thuc trong auth_screen.js va saas.css
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 8ffb75a
- File: src/saas/auth_screen.js,src/saas/saas.css,auto_memory/PLAN.md,STATE.md

## 2026-11-15 15:55 [feat] Buoc 2/4: Tach brand_splash.css (<40 dong), cap nhat nen industrial-lifting-bg.png co hieu ung Zoom Out va dong bo Logo-Icon app-icon.png cho man hinh khoi dong index.html
- Nhánh: codex/safelift-g0-ci | Commit trước đó: b788b33
- File: index.html,src/styles/brand_splash.css,auto_memory/PLAN.md,STATE.md

## 2026-11-15 15:52 [feat] Buoc 1/4: Tao hinh nen nha xuong cau truc cong nghiep ban quyen sach chuan mau SafeLift3D tai public/brand/industrial-lifting-bg.png
- Nhánh: codex/safelift-g0-ci | Commit trước đó: e62123e
- File: public/brand/industrial-lifting-bg.png,auto_memory/PLAN.md,STATE.md

## 2026-11-15 15:46 [docs] Lap ke hoach 4 buoc dong bo Logo-Icon va tao background cong nghiep an toan ban quyen co hieu ung Zoom Out khi khoi dong
- Nhánh: codex/safelift-g0-ci | Commit trước đó: e62123e
- File: auto_memory/PLAN.md,STATE.md,auto_memory/CONTEXT.md

## 2026-11-15 15:37 [feat] Buoc 6/6 CMS Enterprise: Ket noi day du tuong tac loc da chieu, chip ly do nhanh, cong tac 7 module, modal chi tiet tai khoan, mau Catalog nhanh va xuat CSV trong admin_dashboard.js; nghiem thu DONE
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 43ed0b7
- File: src/saas/admin_dashboard.js,auto_memory/PLAN.md,STATE.md,auto_memory/CONTEXT.md

## 2026-11-15 15:33 [feat] Buoc 5/6 CMS Enterprise: Tach phan he Catalog 3 cot + 4 mau nhanh, Nhat ky Audit Diff + xuat CSV va Modal Chi tiet User sang admin_catalog_audit_panels.js (89 dong) giup admin_panels.js gon con 159 dong
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 1ed191d
- File: src/saas/admin_catalog_audit_panels.js,src/saas/admin_panels.js,auto_memory/PLAN.md,STATE.md

## 2026-11-15 15:28 [feat] Buoc 4/6 CMS Enterprise: Nang cap admin_panels.js (194 dong) voi Header Command Bar dung logo chuan, thanh dieu huong phan he, dai 6 KPI, bang nguoi dung loc da chieu + chip ly do nhanh va cong tac 7 module + bang loi phien
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 4732204
- File: src/saas/admin_panels.js,auto_memory/PLAN.md,STATE.md

## 2026-11-15 15:26 [feat] Buoc 3/6 CMS Enterprise: Tao admin_helpers.js (194 dong) tinh 6 chi so KPI, loc da chieu user/catalog/audit, cong tac 7 module, 4 mau Catalog, xuat CSV an toan va bo sung Unit Test trong test/cms_data.test.js
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 100fd5f
- File: src/saas/admin_helpers.js,test/cms_data.test.js,auto_memory/PLAN.md,STATE.md

## 2026-11-15 15:23 [feat] Buoc 2/6 CMS Enterprise: Tao stylesheet admin_cms.css (170 dong) va tach CSS admin khoi saas.css (246 dong), sua triet de loi hop den che man hinh, dropdown trang xoa va nut keo gian 100%
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 94d46ed
- File: src/saas/admin_cms.css,src/saas/saas.css,auto_memory/PLAN.md,STATE.md

## 2026-11-15 15:16 [feat] Buoc 1/6 CMS Enterprise: Tao tu dien song ngu src/i18n/cms_keys.js (137 dong) cho Command Center, 6 KPI, bo loc da chieu, cong tac module, mau Catalog va xuat CSV
- Nhánh: codex/safelift-g0-ci | Commit trước đó: a16dfc1
- File: src/i18n/cms_keys.js,src/i18n/keys.js,auto_memory/PLAN.md,STATE.md

## 2026-11-15 15:13 [docs] Lap ke hoach 6 buoc nang cap he thong CMS Quan tri (/admin) len chuan Enterprise Command Center quoc te trong auto_memory/PLAN.md
- Nhánh: codex/safelift-g0-ci | Commit trước đó: a16dfc1
- File: auto_memory/PLAN.md,STATE.md,auto_memory/CONTEXT.md

## 2026-11-15 15:00 [docs] Buoc 10: Hoan tat kiem tra bao mat (@secure), chay Golden Test va bo 308 test (@test), khoa LOCK-06 trong STATE.md va nghiem thu ke hoach @upgrade sang DONE.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: cc9fdc2
- File: STATE.md,auto_memory/PLAN.md,auto_memory/CONTEXT.md

## 2026-11-15 14:58 [refactor] Buoc 9: Tach toan bo ham ve canvas texture be tong cang, cap thep, xich, sling, mat nuoc va vach canh bao sang src/graphics/pbr/ProceduralTextures.js (196 dong) va gom chung helper _buildRepeatTexture giup PBRMaterialFactory.js giam tu 659 xuong 199 dong.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 1893739
- File: src/graphics/pbr/ProceduralTextures.js,src/graphics/PBRMaterialFactory.js,auto_memory/PLAN.md

## 2026-11-15 14:56 [refactor] Buoc 8: Tach shader vom bau troi HorizonSkyDome, LIGHTING_PRESETS va bang khi quyen gio Viet Nam sang HorizonSkyDome.js (179 dong), thu gon EnvironmentManager.js tu 763 xuong 258 dong va SceneRenderer.js tu 321 xuong 288 dong.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: dfda219
- File: src/graphics/HorizonSkyDome.js,src/graphics/EnvironmentManager.js,src/graphics/SceneRenderer.js,auto_memory/PLAN.md

## 2026-11-15 14:53 [refactor] Buoc 7: Tach widget tai khoan, banner bao tri, hop thoai lien he nha phat trien va ham gan UI shell sang session_ui_bindings.js (165 dong) va gom chung mountAuthScreen giup session.js giam tu 454 xuong 260 dong.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 29e7c17
- File: src/saas/session_ui_bindings.js,src/saas/session.js,auto_memory/PLAN.md

## 2026-11-15 14:50 [refactor] Buoc 6: Tach cac ham dung giao dien the phuong an, danh sach thiet bi, hop thoai chon va di tru lp-user-rigs qua localDataStore.js sang workspace_views.js (184 dong) giup workspace_dashboard.js giam tu 430 xuong 257 dong.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 50cdf91
- File: src/saas/workspace_views.js,src/saas/workspace_dashboard.js,auto_memory/PLAN.md

## 2026-11-15 14:44 [refactor] Buoc 5: Tach phan dung HTML bang nguoi dung, feature flags, audit log va catalog sang admin_panels.js (148 dong) giup admin_dashboard.js giam tu 388 xuong 253 dong va giu nguyen 100% hanh vi CMS.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 12b6625
- File: src/saas/admin_panels.js,src/saas/admin_dashboard.js,auto_memory/PLAN.md

## 2026-11-15 14:39 [refactor] Upgrade Buoc 4: Tach plan_snapshot.js (170 dong) khoi workspace_data.js (giam con 228 dong), re-export giu tuong thich 100%.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 559b5c8
- File: src/saas/plan_snapshot.js,src/saas/workspace_data.js,auto_memory/PLAN.md

## 2026-11-15 14:38 [refactor] Upgrade Buoc 3: Tach auth_rate_limit.js (85 dong) khoi auth_screen.js (giam con 234 dong, duoi nguong 300).
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 32d2497
- File: src/saas/auth_rate_limit.js,src/saas/auth_screen.js,auto_memory/PLAN.md

## 2026-11-15 14:35 [refactor] Upgrade Buoc 2: Tich hop prepareFirestorePayload vao firebase_data.js va safeReadLocalStore/safeWriteLocalStore vao auth_screen.js, i18n/index.js.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 63b186c
- File: src/saas/firebase_data.js,src/saas/auth_screen.js,src/i18n/index.js,auto_memory/PLAN.md

## 2026-11-15 14:33 [feat] Upgrade Buoc 1: Lap bo giap du lieu V7 (firestoreSanitize.js, localDataStore.js) va sua canh bao gia trong auto_check.ps1.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 68928c3
- File: src/utils/firestoreSanitize.js,src/utils/localDataStore.js,scripts/auto_check.ps1,auto_memory/PLAN.md

## 2026-11-15 14:29 [docs] Kham tong quat du an va lap ke hoach nang cap @upgrade 10 buoc trong auto_memory/PLAN.md
- Nhánh: codex/safelift-g0-ci | Commit trước đó: 68928c3
- File: auto_memory/CONTEXT.md,STATE.md,auto_memory/PLAN.md

## 2026-11-15 14:01 [feat] Nang cap chan troi 3D tu nhien: thay san hinh vuong bang dia tron ban kinh 460m, lam mo luoi do theo hinh tron va them vom bau troi gradient khop 1:1 voi suong mu.
- Nhánh: codex/safelift-g0-ci | Commit trước đó: f0ccc83
- File: src/graphics/EnvironmentManager.js,src/sim/scene.js
