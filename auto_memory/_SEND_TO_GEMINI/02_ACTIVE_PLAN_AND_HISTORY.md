# 02 — KẾ HOẠCH HIỆN TẠI & 20 MỤC NHẬT KÝ MỚI NHẤT
> **Xuất tự động:** 2026-12-16 16:19 | **Nhánh:** `feat/safelift3d-v9-1-iso-datum-physics` | **HEAD:** `90d4f73`

## PHẦN A — KẾ HOẠCH HIỆN HÀNH (`auto_memory/PLAN.md`)
# SafeLift3D v9.1 — ISO-Datum SSOT (Baker ↔ Contract ↔ Runtime), Restore `car` & 100% Fleet-Pair Audit

- **STATUS:** `DONE (AWAITING FOUNDER APPROVAL)` — Nhánh `feat/safelift3d-v9-1-iso-datum-physics` (tách sạch từ `v9.0`), **`[LOCK-01..06]` KHÓA CỨNG (`LOCK_DIFF_FILES = 0`)**:

## 1. Hạng mục Đã Hoàn Tất ở Bước 2 (`v9.1`)
- [x] **Pha 2.1 — Khôi phục `car` (`bus.obj`) & Diệt rò rỉ trạng thái nối tiếp:** Khôi phục `public/assets/models/bus.obj` + `bus.mtl` từ `88932a6` (quét sạch 0% thương hiệu hãng thứ 3), căn khít hộp bao 1:1 `Collider === Mesh` qua `VehicleCargoAssetLoader.js` & `CargoPhysicsProfileRegistry.js`, thêm `CargoSwitchStateGuard.js` dọn sạch rò rỉ `measuredDeckTopY`, `transportSupportY`, `lowerSlingLength = 0.22 m` và hồi phục mesh trong `cargoMeshCache`.
- [x] **Pha 2.2 — Đồng bộ SSOT Tỷ lệ ISO-Datum từ Offline Baker → Physics Contract → Three.js Mesh:** Chuẩn hóa `IsoFleetScaleNormalizer.js` + `TransportColliderDimensionsHelper.js` lấy Container ISO 668/1161 (`W = 2.438 m`, lỗ gù `Z = ±1.1295 m`, `X = ±2.9265 / ±5.9925 / ±6.7545 m`) làm thước gốc `1.000`; kiểm chứng định lượng 6 dòng STS, 3 khung OHF & `AutoBeamLengthPolicy` khớp `<= 2 mm` (`test/v91_iso_datum_ssot_and_sts_ohf_alignment.test.js`); giải mã đỉnh tam giác Meshopt `.glb` thật (`scripts/decode_glb_vertices_helper.mjs`), gỡ bỏ 100% phép trượt/cắt đỉnh lén lút trên Mesh sau khi nướng (`TransportRigBuilder.js`, `ConcaveGlbSubMeshSplitter.js`), khóa cứng `calibrationHash` trong `scripts/physics-contract-gate.mjs` (`106/106` PASS, `0` coarse 1-box fallback).
- [x] **Pha 2.3 — Xử lý dứt điểm Fleet-Pair Static Audit (0 Chồng lấn, 0 Tự trôi, Giảm xóc 3-DOF chuẩn):** Nâng cấp 4 cổng `TransportCompatibilityMatrix.js` theo thông số 3D thật từ `.glb` (`97` cặp hợp lệ phủ đủ `32/32` rơ-moóc, loại bỏ trung thực các cặp đầu kéo dài đụng chân chống), tự đăng ký sàn `floor` khi moóc không tải/hàng rời (`maxDrift`: `27.2 mm → 0.7 mm`), đồng bộ hành trình đệm mâm kéo Fifth-Wheel `<= 12 mm` (`TrailerSuspensionPhysics.js`); đạt **100% PASS (`97/97` cặp, `135/135` kịch bản, `0` lỗi, `0.0 mm` xuyên)**.
- [x] **Pha 2.4 — Kiểm chứng Đỏ → Xanh toàn diện & Xuất gói 5 File:** `physics:contract-gate` `106/106` PASS, `l2_fleet_pair_static_audit_quick` & `test:chaos` `100%` PASS, `v82_dual_probe_diagnostic` `16/16` seed `0` mẫu AAA-U1 (`0.0 mm`), Chaos Fuzzer 2 lượt liên tiếp đạt **`21/24` PASS** (từ `13/24`, `0/24` lệch tất định, toàn bộ `#1, #8, #9, #10, #12, #17, #19, #21` xanh), `test:physics` (`45/45` L0–L4, `p95 <= 4.0 ms`), `test:aaa` (`0` vi phạm), `v84` & `v86b` E2E PASS, cập nhật `auto_memory/_SEND_TO_GEMINI/01..05_*.md`.

---

## 2. Tóm tắt 2 Mốc Liền Trước (`v9.0` & `v8.9`)
- **SafeLift3D v9.0 — Tactical Industrial UI, Physics/Perf Gate & Memory Hygiene (`feat/safelift3d-v9-0-tactical-ui`):**
  - Design System *Maritime Command & Steel* (`tactical_ui_v9.css`, `tactical_panels_v9.css`, `TabVisualPolishV9.js`), đồng bộ trang công khai & nút `🌤️ Giờ VN & Đồ Họa`; cổng `test:physics` warm-up + trung vị `N=5` (`p95 <= 4.0 ms`) + commit guard; bisect & baseline Fleet-Pair Audit; dọn `>14.7 GB` ổ cứng và quy hoạch gói 5 file chuẩn `auto_memory/_SEND_TO_GEMINI/`.
- **SafeLift3D v8.9 — Gỡ Tiêu chuẩn Trả phí & Chuẩn hóa Miễn trừ Giáo dục (`d42287b..3503d21`):**
  - Trung tính hóa 100% tiêu chuẩn trả phí qua `NeutralStandardsLabels.js` & `EngineeringDisclaimer.js` (khóa bởi `test/ip_and_trademark_guard.test.js`), giữ nguyên tiêu chuẩn container hàng hải (`ISO 668 / 6346 / 1161 / 1496 / CSC / IMDG`).

*(Lịch sử kế hoạch chi tiết các mốc `v8.0 → v8.6` được lưu trữ tại `auto_memory/archive/PLAN_ARCHIVE_V8.md`).*

---
## PHẦN B — 20 MỤC NHẬT KÝ THAY ĐỔI MỚI NHẤT (`auto_memory/HISTORY.md`)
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

## 2026-12-15 11:38 [feat] v7.3B Structured AAA Destruction: 1:1 chain C-half-links, container door burst + gravity-draped broken stubs, wooden crate shatter revealing PBR pump/motor + floor shackles, 100% Reset
- Nhánh: feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography | Commit trước đó: 7ab746f
- File: src/rigging/destruction/*, src/rigging/BrokenCableWhipXPBD.js, src/rigging/DynamicRuptureHandler.js, src/rigging/UnifiedPhysicsRuntime.js, src/rigging/TwoWayCableCoupler.js, src/rigging/UnifiedCableSync.js, src/core/TractorTrailerCoupler.js, src/sim/physics/footprint_rig.js, e2e/v73b_structured_destruction.spec.js

## 2026-12-15 09:57 [fix] v7.3A: Hoan tat kiem toan 3D sub-mesh & triet tieu 100% loi nhom A/B/C (0/0/0), xanh test:aaa 4/4 & auto_verify 5/5 (0 cham LOCK)
- Nhánh: feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography | Commit trước đó: 9ae44d0
- File: TransportCompatibilityMatrix.js,TractorTrailerCoupler.js,TransportRigBuilder.js,BrandDecalHelper.js,UnifiedShackleSync.js,UnifiedCableSync.js,BeamSeedingAndAttach.js,StsHeadblockAndTwistlock.js,ChainLinkInterlockMath.js,park_apply.js,GearAutoSizingAndOverstretch.js,TraitDrivenDemoRunner.js,TransportImpactDestruction.js,AaaSubMeshAndJointAuditor.js,aaa_reality_matrix_audit.spec.js
