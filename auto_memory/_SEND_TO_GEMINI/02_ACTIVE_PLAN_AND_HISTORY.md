# 02 — KẾ HOẠCH HIỆN TẠI & 20 MỤC NHẬT KÝ MỚI NHẤT
> **Xuất tự động:** 2026-12-16 18:46 | **Nhánh:** `feat/safelift3d-v9-1-iso-datum-physics` | **HEAD:** `34cd078`

## PHẦN A — KẾ HOẠCH HIỆN HÀNH (`auto_memory/PLAN.md`)
# SafeLift3D v9.1 — Khóa Sổ Toàn Diện Nền Vật Lý ISO-Datum SSOT & Cinema Demo 8 Hồi Ổn Định Tuyệt Đối

- **STATUS:** `DONE (AWAITING FOUNDER APPROVAL)` — Nhánh `feat/safelift3d-v9-1-iso-datum-physics` (tách sạch từ `v9.0`), **`[LOCK-01..06]` KHÓA CỨNG (`LOCK_DIFF_FILES = 0`)**:

## 1. Hạng mục Đã Hoàn Tất ở Bước 4 (`v9.1` — Ổn Định Cinema Demo Cáp Mềm + Dầm Ngáng + Flat Rack OOG + 2 Xe & Chốt Báo Cáo FPS Trình Duyệt)
- [x] **Pha 4.1 — Test E2E Tái Hiện Đỏ → Xanh (`e2e/v91_flexible_oog_demo_stability.spec.js`, `< 220L`):** Tái hiện chính xác hiện tượng nổ xung lực ở Hồi 4 (`f = 3283, 3303, 4017`) trên tổ hợp `42P3` + `OOG Payload` + `Modular_Spreader` & `H_Beam` + `trailer_to_trailer`, khóa cứng 5 bất biến mọi khung hình Hồi 1..5 (`0` đứt cáp sớm, `0` bắn văng `|v| <= 6.5 m/s` & lệch ngang `<= 2.5 m`, trần móc `hookY <= 22.0 m`, mở `4/4` gù Moóc A trước khi nâng, thoát `Esc` sạch 100%) + kịch bản bấm tua nhanh HUD `Act 1 -> Act 4 -> Act 5 -> Act 2 -> Act 6 -> Esc`.
- [x] **Pha 4.2 — Sửa gốc cơ học điều khiển Demo nhánh Cáp mềm / Dầm / OOG (`<= 250L` toàn bộ file):**
  1. Xây dựng `src/core/demo/FlexibleDemoMotionGuard.js` (`197L`, thuần SI: khóa trần móc `<= 21.2 m`, nội suy mượt `CoG <= 0.28 m/s`, kẹp biên lệch tâm 40ft OOG `< 18°` chống đứt đai chằng sớm, định cỡ `WLL/MBL` đủ tổng tải động `Tare + OOG + Beam + DAF` theo đúng số nhánh cáp trên 2 vs 4) + bài test đơn vị `test/v91_flexible_demo_motion_guard.test.js`.
  2. Xây dựng `src/ui/demo/choreography/FlexibleRigDemoStabilizer.js` (`219L`): xóa bỏ ghi đè trực tiếp `phy.cargoQuat.set(...)` trong `DemoTransportActions.js`, mở khóa tức thời `4/4` gù rơ-moóc trước khi nâng, giữ liên tục Rapier3D không reset giữa không trung khi trượt `CoG` mượt, và settle tại chỗ `0.000 m` khi tua nhanh nút HUD `Act 1..8` (bảo toàn góc nghiêng liên kết `cargo ↔ dầm` và đạt `AAA-U3 = 0`).
  3. Sửa bán kính đường chéo 4 cáp trên `container_spreader` trong `computeAdaptiveTautHookY` & lọc mượt gia tốc đứng `STS_Cable` (`DEMO-P1..P6 = 0`).
- [x] **Pha 4.3 — Đo mới FPS trình duyệt & Tổng kiểm chứng khóa bản `v9.1`:** `6/6` E2E Cinema Demo 1080p PASS (`v91_flexible_oog_demo_stability` + `v871_sts_demo_physics_matrix` + `v86_demo_fps_and_framing_audit`), `npm run test:perf:browser` cập nhật `auto_memory/perf_browser_report.md` trên `HEAD` mới nhất, `npm run test:physics` (`106/106` Contracts, `46/46` L0–L4, `55/55` Pairwise L3.2, `97/97` Fleet-Pair, `p95 <= 4.0 ms`), `npm run test:aaa` (`4/4` PASS, `0` vi phạm), `24/24` Chaos Fuzzer PASS, `auto_verify.ps1` (`121/121` file Vitest + Build + `check:dist`) PASS, xuất gói 5 file cuối cùng `auto_memory/_SEND_TO_GEMINI/01..05_*.md`.

---

## 2. Tóm tắt 2 Mốc Liền Trước (`v9.1 Bước 3` & `v9.1 Bước 2`)
- **SafeLift3D v9.1 Bước 3 — `55/55` Pairwise L3.2 Rapier3D Thật & `24/24` Chaos Fuzzer PASS (`c4daa64`):**
  - `ProjectCargoContractRigBuilder.js` nâng Pairwise L3.2 từ `30/55` lên `55/55` ca Rapier3D thật cho đủ 11 nhóm hàng; `PlatformOogSkidColliderHelper.js` + `updateSceneAndTelemetry` diệt sạch 3 ca xuyên khối cuối (`#5`, `#3/#22`, `#204`), đưa Chaos Fuzzer đạt tuyệt đối `24/24` PASS (`0/24` lệch tất định).
- **SafeLift3D v9.1 Bước 2 — ISO-Datum SSOT, Khôi phục `car` (`bus.obj`) & `97/97` Fleet-Pair Static Audit (`90d4f73`):**
  - Chuẩn hóa Container ISO 668/1161 làm SSOT 1:1 kèm `calibrationHash` `106/106` Contracts; khôi phục `bus.obj` sạch thương hiệu; Fleet-Pair Audit đạt `97/97` cặp hợp lệ PASS (`0.0 mm` xuyên, `0.7 mm` trôi).

*(Lịch sử kế hoạch chi tiết các mốc `v8.0 → v8.6` được lưu trữ tại `auto_memory/archive/PLAN_ARCHIVE_V8.md`).*

---
## PHẦN B — 20 MỤC NHẬT KÝ THAY ĐỔI MỚI NHẤT (`auto_memory/HISTORY.md`)
## 2026-12-16 18:46 [fix] SafeLift3D v9.1 Bước 4: Diệt nổ xung lực/đứt cáp sớm Cinema Demo cáp mềm + dầm ngáng + Flat Rack OOG + 2 xe, khóa 5 bất biến E2E & chốt báo cáo FPS trình duyệt
- Nhánh: feat/safelift3d-v9-1-iso-datum-physics | Commit trước đó: 771a343
- File: src/core/demo/FlexibleDemoMotionGuard.js, src/ui/demo/choreography/FlexibleRigDemoStabilizer.js, src/ui/demo/choreography/PhysicsDrivenDemoAdapter.js, src/ui/demo/DemoSmoothTransitions.js, src/ui/demo/DemoStsAndParabolicRunner.js, src/ui/demo/DemoTransportActions.js, src/ui/demo/DemoDirector.js, src/ui/demo/DemoSceneActions.js, src/rigging/StsUnifiedPhysicsAdapter.js, src/rigging/UnifiedPhysicsRuntime.js, src/rigging/UnifiedCableSync.js, e2e/v91_flexible_oog_demo_stability.spec.js, test/v91_flexible_demo_motion_guard.test.js

## 2026-12-16 17:37 [feat] Khóa sổ nền vật lý SafeLift3D v9.1: nâng Pairwise L3.2 lên 55/55 ca Rapier3D thật, diệt dứt điểm 3 ca xuyên khối cuối (#3/#22, #5 42P0xOOG, #204 CONTAINER_TIPPER_40FT), đạt 24/24 Chaos Fuzzer PASS (0/24 lệch tất định) & 97/97 Fleet-Pair PASS
- Nhánh: feat/safelift3d-v9-1-iso-datum-physics | Commit trước đó: a0ff517
- File: src/core/ProjectCargoContractRigBuilder.js, src/core/PlatformOogSkidColliderHelper.js, src/core/ProductionColliderBuilder.js, src/rigging/UnifiedOogAndBeamSync.js, src/rigging/UnifiedPhysicsRuntime.js, src/rigging/CargoPhysicsProfileRegistry.js, src/graphics/TrailerTipperRig.js, src/graphics/TransportRigBuilder.js, src/sim/session/prelift_reset.js, src/sim/telemetry.js, vite.config.js, STATE.md, auto_memory/SYSTEM_3D_SPECS_AND_LINKING_SPEC.md, test/physics_truth/l1_platform_42p0_oog_tilt.test.js, test/physics_truth/l3_covering_array_fuzz.test.js

## 2026-12-16 16:16 [feat] v9.1 ISO-Datum SSOT xuyen suot Baker-Contract-Runtime (calibrationHash 106/106), khoi phuc car (bus.obj), 100% PASS Fleet-Pair Static Audit (97/97 cap, 135/135 kich ban, 0mm xuyen, 0.7mm troi) & Chaos Fuzzer 21/24 (0/24 lech tat dinh)
- Nhánh: feat/safelift3d-v9-1-iso-datum-physics | Commit trước đó: 8d56a09
- File: src/core/IsoFleetScaleNormalizer.js, src/core/TransportCompatibilityMatrix.js, src/core/TransportPhysicsProfile.js, src/core/TransportColliderDimensionsHelper.js, src/graphics/TransportRigBuilder.js, src/graphics/ConcaveGlbSubMeshSplitter.js, src/graphics/VehicleCargoAssetLoader.js, src/sim/session/modules/CargoSwitchStateGuard.js, scripts/decode_glb_vertices_helper.mjs, scripts/bake_physics_colliders.mjs, scripts/physics-contract-gate.mjs

## 2026-12-16 14:25 [chore] Buoc 1: don 14.7GB backup/artifact cu, quy hoach auto_memory/archive & nang cap sync:gemini xuat goi 5 file _SEND_TO_GEMINI (0 cham src/)
- Nhánh: feat/safelift3d-v9-0-tactical-ui | Commit trước đó: 7ad81d8
- File: scripts/sync_claude_gemini_pack.ps1,package.json,STATE.md,auto_memory/CONTEXT.md,auto_memory/PLAN.md,auto_memory/SYSTEM_3D_SPECS_AND_LINKING_SPEC.md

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
