# BẢN ĐỒ DỰ ÁN 2 TẦNG (TỰ SINH — KHÔNG SỬA TAY)
Cập nhật: 2026-12-17 23:40 | Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit cuối: 0f370ad feat(v9.9.7): per-item 3d pick & edit isolation, market swl sizing, ramshorn 360 swivel & sub-rigs, integer 45-60deg slings & pdf audit ssot (8 minutes ago)
Tổng: 990 file, 211050 dòng. 🔒 = file [LOCKED]. ⚠️ = file sắp/đã quá 300 dòng.

## 🗂️ Tầng 1 — Tóm tắt cụm thư mục (AI đọc nhanh đầu phiên, tìm đúng nhánh rồi tra Tầng 2)
| Cụm thư mục | Số file | Tổng dòng | Cờ chú ý |
|---|---|---|---|
| `(gốc dự án)` | 14 | 1020 | 1 🔒 |
| `academy/` | 1 | 90 |  |
| `app/` | 1 | 2892 | 1 ⚠️>300 |
| `docs/` | 22 | 2424 |  |
| `e2e/` | 39 | 7227 | 1 ⚠️>300 |
| `functions/` | 1 | 92 |  |
| `gallery/` | 1 | 38 |  |
| `public/` | 4 | 5574 |  |
| `scripts/` | 36 | 4270 | 1 ⚠️>300 |
| `src/` | 1 | 84 |  |
| `src/academy` | 27 | 4164 |  |
| `src/app` | 5 | 323 |  |
| `src/content` | 11 | 33471 |  |
| `src/core` | 118 | 21484 | 24 🔒, 10 ⚠️>300 |
| `src/debug` | 8 | 1652 |  |
| `src/domain` | 6 | 108 |  |
| `src/graphics` | 109 | 20111 | 3 ⚠️>300 |
| `src/i18n` | 7 | 1327 | 1 ⚠️>300 |
| `src/rigging` | 88 | 15817 | 2 ⚠️>300 |
| `src/saas` | 44 | 6387 |  |
| `src/seo` | 7 | 1046 | 1 🔒 |
| `src/shared` | 2 | 32 |  |
| `src/sim` | 188 | 41504 | 7 🔒, 17 ⚠️>300 |
| `src/simulation` | 1 | 147 |  |
| `src/studio` | 8 | 1431 |  |
| `src/styles` | 14 | 3443 | 1 ⚠️>300 |
| `src/telemetry` | 1 | 185 |  |
| `src/ui` | 61 | 11169 |  |
| `src/utils` | 2 | 85 | 2 🔒 |
| `studio/` | 1 | 80 |  |
| `test/` | 151 | 22726 | 1 🔒, 7 ⚠️>300 |
| `tools/` | 4 | 162 |  |
| `vi/` | 7 | 485 |  |

## ⚠️ Cần tách (quá 300 dòng)
- app/index.html (2892 dòng)
- e2e/layout.spec.js (323 dòng)
- scripts/generate_port_assets.js (477 dòng)
- src/core/AssemblyEngine.js (433 dòng)
- src/core/AssetManager.js (325 dòng)
- src/core/AssetPipeline.js (333 dòng)
- src/core/AssetSpecs.js (446 dòng)
- src/core/ElasticSlingEngine.js (449 dòng)
- src/core/EngineeringEngine.js (665 dòng)
- src/core/HullOptimizer.js (322 dòng)
- src/core/LiftPlanModel.js (665 dòng)
- src/core/RiggingDictionary.js (434 dòng)
- src/core/SimulationEngine.js (560 dòng)
- src/graphics/ElevationRulerTool.js (304 dòng)
- src/graphics/JobsiteSiteVisuals.js (319 dòng)
- src/graphics/SceneRenderer.js (379 dòng)
- src/i18n/keys.js (624 dòng)
- src/rigging/ReplayRecorder.js (302 dòng)
- src/rigging/RiggingPhysicsSolver.js (700 dòng)
- src/sim/audio.js (663 dòng)
- src/sim/cargo/containers_iso.js (1456 dòng)
- src/sim/cargo/shell_rebuild.js (632 dòng)
- src/sim/compliance.js (570 dòng)
- src/sim/dynamics.js (848 dòng)
- src/sim/library/core.js (538 dòng)
- src/sim/library/parsers.js (605 dòng)
- src/sim/physics/flatrack_payload.js (694 dòng)
- src/sim/physics/footprint_rig.js (858 dòng)
- src/sim/physics/hoist_contacts.js (1171 dòng)
- src/sim/physics/step_engine.js (1048 dòng)
- src/sim/plan_wizard.js (650 dòng)
- src/sim/rigging/draw_update.js (1011 dòng)
- src/sim/session/prelift_reset.js (1175 dòng)
- src/sim/state.js (620 dòng)
- src/sim/telemetry.js (1079 dòng)
- src/sim/weather_fx.js (603 dòng)
- src/styles/app.css (1023 dòng)
- test/custom_slings.test.js (712 dòng)
- test/engineering.test.js (410 dòng)
- test/firestore-rules-emulator.mjs (351 dòng)
- test/physics_master_blueprint.test.js (524 dòng)
- test/rigging.test.js (1375 dòng)
- test/rigging_physics_and_alarms.test.js (305 dòng)
- test/v3_ruler_drag_hoist_sts_gear_regression.test.js (449 dòng)

## 🔒 File đã khóa [LOCKED]
- firestore.rules
- src/core/CraneLoadChartEngine.js
- src/core/DeformableSteelStructure.js
- src/core/GroundPressureEngine.js
- src/core/PhysicalCableSolver.js
- src/core/physics-world/CannonBackend.js
- src/core/physics-world/ConstraintGraph.js
- src/core/physics-world/FixedStepLoop.js
- src/core/physics-world/index.js
- src/core/physics-world/IPhysicsBackend.js
- src/core/physics-world/PhysicsWorldManager.js
- src/core/physics-world/QUARANTINE.md
- src/core/physics-world/RapierBackend.js
- src/core/physics-world/RiggingCompoundColliders.js
- src/core/physics-world/RiggingMultibodyBridge.js
- src/core/physics-world/Units.js
- src/core/standards/belowTheHook.js
- src/core/standards/chain.js
- src/core/standards/hardware.js
- src/core/standards/index.js
- src/core/standards/RiggingRuleEngine.js
- src/core/standards/slingAngle.js
- src/core/standards/steelGrades.js
- src/core/standards/syntheticSling.js
- src/core/standards/wireRope.js
- src/seo/mini_tools_engine.js
- src/sim/cargo.js
- src/sim/gear.js
- src/sim/library.js
- src/sim/manifest.js
- src/sim/physics.js
- src/sim/rigging.js
- src/sim/session.js
- src/utils/firestoreSanitize.js
- src/utils/localDataStore.js
- test/seo_mini_tools.test.js

## 📄 Tầng 2 — Danh sách đầy đủ 100% file
| File | Dòng | Mục đích |
|---|---|---|
| `.tmp_verify_timing.json` | 8 |  |
| `academy/index.html` | 90 |  |
| `app/index.html` | 2892 |  ⚠️>300 |
| `docs/AI_START_KIT_PRO_UPGRADE_AUDIT.md` | 79 |  |
| `docs/architecture/adr/ADR-001-strangler-fig.md` | 25 |  |
| `docs/architecture/adr/ADR-002-no-new-monolith.md` | 29 |  |
| `docs/architecture/adr/ADR-003-physics-quarantine.md` | 21 |  |
| `docs/architecture/adr/ADR-004-content-physics-port.md` | 25 |  |
| `docs/architecture/CONTRIBUTING_ARCHITECTURE.md` | 26 |  |
| `docs/architecture/INVENTORY.md` | 61 |  |
| `docs/architecture/MIGRATION_STATUS.md` | 20 |  |
| `docs/architecture/PERFORMANCE.md` | 31 |  |
| `docs/architecture/ROADMAP.md` | 43 |  |
| `docs/architecture/TARGET.md` | 58 |  |
| `docs/architecture/UI_LAYER.md` | 18 |  |
| `docs/PRODUCT_UPGRADE_PLAN.md` | 282 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/asset-manifest.schema.json` | 311 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/example_shackle_25t.manifest.json` | 106 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/example_transformer_66t.manifest.json` | 190 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/ui_ux_popup_overhaul_spec.md` | 53 |  |
| `docs/SECURITY_THREAT_MODEL.md` | 110 |  |
| `docs/SEO_SEARCH_CONSOLE_GUIDE.md` | 33 |  |
| `docs/ui-id-registry.md` | 453 |  |
| `docs/UPGRADE_PLAN_V2_FOR_FLASH.md` | 269 |  |
| `docs/UPGRADE_PLAN_V3_SUPPLEMENT.md` | 181 |  |
| `e2e/aaa_reality_matrix_audit.spec.js` | 196 | Kiểm toán 3D Thực Tế v7.3 Chặng 1 — Tách 3 bài độc lập (Nhóm A: 17 Moóc, Nhóm B: 6 Dầm, Nhóm C: Demo 6×4) ghi shard riêng chống ghi đè |
| `e2e/aaa_visual_physics_watchdog.spec.js` | 187 | E2E Watchdog Chromium 1920x1080 song song 4 workers giám sát 6 Luật AAA (cô lập 100%, mỗi worker ghi shard JSON riêng, gom báo cáo ở main process) |
| `e2e/aaa_watchdog_helpers.js` | 118 | Helper cô lập từng worker cho AAA Watchdog 1920x1080 (đọc GPU UNMASKED_RENDERER_WEBGL, log mốc con & ghi shard JSON chống xung đột song song) |
| `e2e/auth.spec.js` | 227 |  |
| `e2e/cms-roles.spec.js` | 106 |  |
| `e2e/emulator_helpers.js` | 67 |  |
| `e2e/layout.spec.js` | 323 | Check that an element is actually visible and not clipped or covered. ⚠️>300 |
| `e2e/saas-accessibility.spec.js` | 153 |  |
| `e2e/safelift3d_32_iso_library.spec.js` | 299 | Kiểm thử E2E thực tế trên Chromium cho SafeLift3D 3.2 (10 họ · 35 mã ISO · 46 .glb, khóa cứng kích thước ISO 668, 42R1/L5R1, 28U1 bạt động, 42U6 mở/đóng nắp,... ⚠️>250 |
| `e2e/safelift3d_v4_aaa.spec.js` | 164 | Full Playwright E2E Self-Check for SafeLift3D v4.6 (6-Tab 3x2 load-path + hotkeys 1..6 + VI/EN, Tab 3 13 SVG 2-col cards, Tab 6 VI clean, /studio/ drag-drop... |
| `e2e/seo-and-platform.spec.js` | 119 | Kiểm thử E2E trên Chromium thật cho SEO song ngữ (/ & /vi/), 4 công cụ tính miễn phí, Thư viện mẫu (/gallery/) và Nền tảng 3D Cargo Composer (/app/) |
| `e2e/structural-fracture.spec.js` | 88 | Kiểm thử E2E trên Chromium thật cho Vật lý Va chạm & Gãy rơi chi tiết 3D (ô tô bị cáp ép gãy gương rơi chạm sàn + HUD báo cáo tổn hại + CAD Studio gắn độ bền... |
| `e2e/v61_cargo_datum_trucks_autocontrast_16x9.spec.js` | 188 | Playwright E2E 1920x1080 cho SafeLift3D v6.1 (Full-Width 16:9 /vi/, Tab 3 >=72% + Auto-Contrast, /app/ 0px chồng đè dock đáy, STS +2.5m datum & độc lập Xe A/B) |
| `e2e/v73b_structured_destruction.spec.js` | 190 | Kiểm chứng thực chiến v7.3B (1920x1080 Intel Arc): Cửa container quay đuôi moóc, Xích văng 2 nửa mắt hàn, Bung cửa bản lề Container >25° & Vỡ thùng gỗ lộ máy... |
| `e2e/v74_physics_demo_and_failure_lab.spec.js` | 223 | Kiểm chứng thực chiến v7.4 Ma trận Demo thuần vật lý 6 dầm × 4 bối cảnh + 3 nút Failure Lab 1 chạm & Reset 100% ở 1920x1080 (Intel Arc GPU) |
| `e2e/v75_gravity_beam_and_cargo_spill.spec.js` | 237 | Nghiệm thu v7.5.2 @ 1920x1080 Intel Arc trên đủ 5 họ Container (FlatRack 42P3 1:1 kích thước OOG + 0mm xuyên khung xanh, Reefer 42R1 0mm lòi đầu máy lạnh, Op... |
| `e2e/v76_energy_physics_integrity.spec.js` | 213 | Kiểm chứng đối chứng v7.6 @ 1920x1080 Intel Arc (Rơi thấp 0.55m không bung cửa vs rơi cao 4.0m bung mạnh, OpenTop 0 biến mất & 0mm lốp xuyên thành, FlatRack... |
| `e2e/v77_adversarial_game_qa.spec.js` | 196 | Bộ kiểm định phản biện Adversarial Game QA v7.7 @ 1920x1080 Intel Arc chạy qua đủ 11 Luật Watchdog (cắt 2 cáp treo nghiêng 40° trên không không bung cửa, đập... |
| `e2e/v80_chaos_physics_fuzzer.spec.js` | 236 | Chaos Fuzzer 24-Seed (+ Holdout 12-Seed) chạy song song 4 worker Intel Arc @ 1920x1080 kiểm định 4 Luật Phổ Quát AAA-U1..U4 & chụp 3 mốc hình/Seed |
| `e2e/v82_dual_probe_diagnostic.spec.js` | 192 | Bộ đo kép chẩn đoán Pha 5B.3 trên Chromium thật (không sửa ngưỡng Oracle): đo (i) Collider×Collider, (ii) Mesh×Mesh, (iii) Lệch Collider↔Mesh cho toàn bộ cụm... |
| `e2e/v82_heavy_scene_fps.spec.js` | 90 | Đo FPS thực tế trên Chromium Intel Arc 1920x1080 (chạy đơn luồng --workers=1, Pha 5F) trên cảnh nặng (2 rơ-moóc + 2 đầu kéo + H-Beam + 42G1 + đứt cáp Rapier... |
| `e2e/v84_twistlock_visual_audit.spec.js` | 143 | Kiểm định trực quan 3D thực tế 1920x1080 cho v8.4 trên 6 tổ hợp Rơ-moóc × Container: đo lệch lỗ Corner Casting <=5mm, 0 gù tĩnh sót & chụp cận cảnh đuôi moóc... |
| `e2e/v85_ui_consolidation_and_contrast.spec.js` | 213 | Kiểm định E2E v8.5 @ 1920x1080 — độ tương phản WCAG AA (>=4.5:1) Dark Studio & Light CAD, đồng nhất chiều cao nút, 0px chồng lấn, giảm >=30% nút & ẩn/hiện ng... |
| `e2e/v86_demo_fps_and_framing_audit.spec.js` | 212 | Kiểm định E2E v9.6 Studio Cinema Demo @ 1920x1080 (--workers=1): 80-85% Wide Overview (NDC<=0.92), >=3.8m Medium-Close, FPS>=50, DPR>=1.0, Raycast clear & Be... |
| `e2e/v86b_iso_truck_sts_suspension_audit.spec.js` | 258 | Kiểm định 3D thực tế 1920x1080 cho 4 sửa lỗi v8.6B: đầu kéo nguyên khối, STS không mất nét sau rebuild, Twin-Lift & 12-lock Flatbed khớp 0mm, giảm xóc moóc 3... ⚠️>250 |
| `e2e/v871_sts_demo_physics_matrix.spec.js` | 265 | Kiểm định E2E ma trận pairwise v8.7.1 trên bước cố định 1/60s (mọi khung hình, 0 lấy mẫu thưa) cho 6 luật DEMO-P1..P6 trên 6 loại dầm × họ container × bối cả... ⚠️>250 |
| `e2e/v91_flexible_oog_demo_stability.spec.js` | 217 | Kiểm định E2E cố định 1/60s (1920x1080) khóa cứng 5 bất biến Cinema Demo 8 Hồi & tua nhanh HUD (Act 1->4->5->2->6->Esc) cho tổ hợp Cáp mềm + Dầm ngáng (Modul... |
| `e2e/v93_heavy_vs_light_impact_realism.spec.js` | 98 | Kiểm định Playwright 1920x1080 v9.3: Đối chứng rơi 2.25t Rỗng vs 30.48t Đầy, Đứt lệch tâm dây chuyền 32t, Sập 28t xuống moóc (kịch bầu hơi/đứt Kingpin/móp sà... |
| `e2e/v93_studio_demo_cinematography_audit.spec.js` | 219 | Kiểm định E2E Studio Cinema Demo v9.6 @ 1920x1080 (--workers=1): 80-85% Bao Quát Toàn Cảnh đảo hướng, tối đa 20% Trung Cận >=3.8m (cấm <3.5m), 6 Archetypes H... |
| `e2e/v95_quay_cable_kink_and_jitter_audit.spec.js` | 228 | Kiểm định Playwright E2E thực tế 1920x1080 cho SafeLift3D v9.5 (Bãi bê tông tự nhiên + props + 0 tấm nền xanh + vạch chữ L sơn + Zero-Jitter 180f + cáp cấn g... |
| `e2e/v97_founder_7defects_visual_proof.spec.js` | 172 | Kiểm định trực quan Chromium 1920x1080 cho 7 lỗi thực tế SafeLift3D v9.7 (chụp 7 ảnh PNG cận cảnh tại artifacts/v97_visual_proof/ & bấm kiểm 5 nút Lab & Faults) |
| `e2e/v98_founder_10defects_visual_proof.spec.js` | 239 | Kiểm định trực quan Chromium 1920x1080 cho toàn bộ 10 lỗi thực tế SafeLift3D v9.8 (chụp 8 ảnh PNG vào artifacts/v98_visual_proof/ & kiểm chứng 0 nháy trời) |
| `e2e/v99_founder_10defects_visual_proof.spec.js` | 184 | Kiểm định Playwright E2E 1920x1080 chụp trọn vẹn 10 ảnh chứng minh khắc phục 10 lỗi Founder SafeLift3D v9.9 |
| `e2e/v991_founder_6defects_visual_proof.spec.js` | 185 | Kiểm định Playwright E2E 1920x1080 chụp 4 ảnh chứng minh 6 lỗi v9.9.1 (mặt nước/chân trời + cọc bích 20m, Demo êm/tua sáng, Tandem Twin gù giữa khít, moóc kh... |
| `e2e/v993_demo_wrap_matte_fleet_and_living_port.spec.js` | 160 | Kiểm định Playwright E2E 1920x1080 cho v9.9.3 (cáp tầng trên Demo 42P3+OOG không xuyên hàng, chắn bùn cao su đen lì & thép khung lì, vành đai côn 30m + điều... |
| `e2e/v994_bilingual_guide_and_pdf_multiview.spec.js` | 106 | Kiểm định Playwright E2E 1920x1080 cho V9.9 (Version badge, font Tiếng Việt, User Guide song ngữ, Bộ đếm Zero-PII & PDF 4 góc nhìn 3D/2D) |
| `e2e/v995_slack_drape_40ft_warning_and_3d_preview.spec.js` | 167 | Kiểm định E2E 1920x1080 V9.9.5 (0 vồng ngược cáp chùng trên 42P3+OOG, cảnh báo cấm kéo công >=40ft bằng chùm cáp/basket, khung 3D Container cỡ lớn & 0 nhảy b... |
| `e2e/v996_founder_ux_gallery_and_pdf_ssot.spec.js` | 109 | Kiểm định E2E 1920x1080 V9.9.6 (đà kê + lashing khít sàn Flat Rack, ẩn STS ở tab Container, 8 hình Gallery + header cố định + đếm truy cập, auto-close menu &... |
| `e2e/v997_per_item_pick_ramshorn_swivel_and_pdf.spec.js` | 240 | E2E 1920x1080 V9.9.7 — quét/chọn bất kỳ điểm dọc cáp, sửa cô lập từng nhánh, xoay 360° đầu trâu SL-CHB65, tối ưu cáp số nguyên SL-HB65 & đồng bộ PDF SSOT |
| `eslint.config.js` | 23 | Flat ESLint config — architecture gates for app/domain layers (optional eslint install). |
| `firebase.json` | 29 |  |
| `firestore.rules` | 307 |  🔒 |
| `functions/api/visits.js` | 92 | Cloudflare Pages Function đếm lượt truy cập & vào Xưởng 3D ẩn danh 100% Zero-PII (KV + fallback bộ nhớ) |
| `gallery/index.html` | 38 |  |
| `index.html` | 197 |  |
| `jsconfig.json` | 19 |  |
| `package.json` | 52 |  |
| `playwright.auth.config.js` | 28 |  |
| `playwright.config.js` | 49 | Cấu hình Playwright tối ưu Intel Arc GPU (Local 4 workers song song @ 1920x1080) & fallback SwiftShader an toàn cho CI |
| `postcss.config.js` | 6 |  |
| `public/loading-screen-init.js` | 37 |  |
| `public/models/maritime-tags/catalog.json` | 3492 |  |
| `public/models/maritime-tags/placement_matrix.json` | 2016 |  |
| `public/safelift3d-icons/README.md` | 29 |  |
| `README.md` | 81 |  |
| `scripts/aaa_defect_reporter.mjs` | 95 | Tự sinh báo cáo lỗi 3D & vật lý AAA (auto_memory/AAA_DEFECT_REPORT.md) kèm ảnh 1920x1080, file nghi phạm & kế hoạch sửa lỗi từng bước |
| `scripts/architecture-gate.mjs` | 45 |  |
| `scripts/audit-container-glbs.mjs` | 138 | Script kiểm toán nhị phân trực tiếp 46 file .glb Container ISO v8.0 (Box3 thực tế, trục dài, minY, deckTopY, vật liệu & quét thương hiệu thứ 3) |
| `scripts/bake_fleet_parts_helper.mjs` | 62 | Nướng compound collider đa thành phần chuẩn SI (deck theo deckY, headboard, rear bogie, landing gear, cab/chassis/wheels) cho 18 Đầu kéo + 32 Rơ-moóc + 3 OHF... |
| `scripts/bake_physics_colliders.mjs` | 239 | Script nướng Compound-Box Colliders offline theo chuẩn ISO-Datum SSOT từ 99 file .glb thật (giải mã Meshopt + cập nhật generated_transport_specs.js + băm cal... |
| `scripts/capture-cargo-thumbs.mjs` | 205 | Chụp ảnh tĩnh 2D góc chéo 3/4 (640x400 PNG) chuẩn studio trực tiếp từ 23 khối kiện hàng 3D thật (15 nhóm Container ISO + 8 Hàng Dự Án) cho Cẩm nang 2D |
| `scripts/capture-screens.js` | 56 |  |
| `scripts/capture-sts-thumbs.mjs` | 70 | Chụp 6 ảnh studio 3/4 sắc nét (640x400 PNG) cho 6 dòng Ngáng Cẩu Bờ QC/STS dùng đúng StsSuiteAssembler.js qua Playwright |
| `scripts/capture-v88-audit.mjs` | 109 | Chụp bộ 5 ảnh nghiệm thu 1920x1080 cho SafeLift3D v8.8 vào artifacts/v88_brand_ux_audit/ |
| `scripts/capture-v92-aaa-realism-audit.mjs` | 158 | Chụp bộ 6 ảnh nghiệm thu trực quan 1920x1080 cho SafeLift3D v9.2 vào artifacts/v92_aaa_realism_audit/ chứng minh chất lượng cơ khí, hệ treo, tem ISO & đồ họa... |
| `scripts/capture-v94-60fps-vfx-audit.mjs` | 130 | Capture 3 1920x1080 visual proof screenshots into artifacts/v94_60fps_vfx_audit/ (STS Loader, Native 1080p Sharp Fleet & HDR Sparks/Dust VFX) |
| `scripts/check-dist.mjs` | 29 |  |
| `scripts/decode_glb_vertices_helper.mjs` | 241 | Giải mã đỉnh tam giác thật từ .glb nén EXT_meshopt_compression + KHR_mesh_quantization, đo mốc 3D Kingpin/Apron/CabRear và cắt lát Sutherland-Hodgman khớp 1:... |
| `scripts/generate_port_assets.js` | 477 |  ⚠️>300 |
| `scripts/generate-sitemap.mjs` | 55 | Tự sinh file public/sitemap.xml chuẩn Google/Bing kèm cặp đa ngôn ngữ hreflang (en/vi) cho toàn bộ trang SEO của safelift3d.com |
| `scripts/lib/physics_report_commit_guard.ps1` | 27 | Chặn commit auto_memory/physics_report.md khi báo cáo KHÔNG PASS hoặc không sinh trên đúng commit HEAD (chống commit báo cáo FAIL/cũ vào snapshot) — chỉ bỏ k... |
| `scripts/merge_v73_audit.mjs` | 114 | Gom 3 shard JSON (group_A/B/C) kiểm toán v7.3 thành 1 báo cáo duy nhất auto_memory/REALITY_3D_AUDIT_V73.md (báo lỗi đỏ nếu thiếu bất kỳ nhóm nào) |
| `scripts/new_physics_feature.mjs` | 128 | Generator khung chuẩn cho tính năng vật lý mới (npm run new:physics-feature <ten> [--dry-run]) tự sinh Physics Contract JSON + L1 Contact Test + L2 Replay Te... |
| `scripts/perf/heavy_perf_gate.mjs` | 74 | Điều phối cổng hiệu năng cảnh nặng: định danh máy + baseline calib + warm-up + trung vị N=5 lượt + phán quyết PASS/FAIL/INCONCLUSIVE + đếm INCONCLUSIVE liên... |
| `scripts/perf/perf_baseline.json` | 16 |  |
| `scripts/perf/perf_env_probe.mjs` | 134 | Thăm dò môi trường đo hiệu năng: định danh máy (CPU, power plan, sạc/pin), vòng tính chuẩn (calib) phát hiện máy chậm/bận, % CPU tiến trình khác, và baseline... |
| `scripts/perf/perf_gate_state.mjs` | 44 | Lưu trạng thái cổng hiệu năng giữa các lần chạy (đếm INCONCLUSIVE liên tiếp theo commit) và ghi nhật ký MỌI lần ghi đè thủ công vào auto_memory/PERF_GATE_OVE... |
| `scripts/perf/perf_measure_harness.mjs` | 57 | Khung đo lặp chuẩn cho cổng hiệu năng: warm-up cấp tiến trình (bỏ kết quả) + N lượt độc lập, đo calib trước/sau mỗi lượt, trả p95/calib từng lượt để phán quyết |
| `scripts/perf/perf_verdict.mjs` | 86 | Logic thuần (0 IO) phán quyết cổng hiệu năng PASS / FAIL / INCONCLUSIVE từ N lượt đo p95 + tỉ số calib môi trường; KHÔNG đổi ngưỡng 4.0 ms |
| `scripts/perf/physics_report_writer.mjs` | 71 | Dựng nội dung auto_memory/physics_report.md: đầu báo cáo ghi commit + trạng thái cổng (dòng máy đọc được cho guard chống commit báo cáo FAIL/cũ) + máy/power... |
| `scripts/physics-contract-gate.mjs` | 115 | Cổng kiểm định CI Physics Contract (P6 + v9.1 ISO-Datum SSOT): kiểm tra đủ 106/106 hợp đồng, khớp sha256 .glb sống, khớp calibrationHash (uniformScale + deck... |
| `scripts/playwright_progress_reporter.mjs` | 118 | Custom Playwright Progress Reporter non-TTY (in thanh % + ETA theo thời gian thực & gom shard AAA JSON thành 1 báo cáo AAA_DEFECT_REPORT.md tại main process) |
| `scripts/replay_physics_case.mjs` | 127 | Công cụ tái hiện tất định 1 chạm (npm run replay <id>) chạy lại đúng kịch bản/seed trên Headless Rapier3D (1/60s, substeps=8), in mốc khung hình & lưu trace... |
| `scripts/run_perf_browser.mjs` | 62 | npm run test:perf:browser — đo LẠI FPS Chromium 1920×1080 (workers=1) mỗi lần chạy, so với baseline 52.2 FPS avg / p5 29.9 FPS ở chế độ THEO DÕI (không chặn)... |
| `scripts/run_physics_gate.mjs` | 74 | Cổng kiểm định vật lý tự động duy nhất (npm run test:physics): Physics Contract Gate + L0-L4 Headless Truth + Covering-Array + Cổng hiệu năng p95 <= 4.0ms/fr... |
| `scripts/sync_claude_gemini_pack.ps1` | 242 | Xuất tự động gói "5 File Duy Nhất" sạch PII/Cloud cá nhân vào auto_memory/_SEND_TO_GEMINI/ (01..05) phục vụ kéo thả Gemini Web, Claude & Cursor ngoài |
| `scripts/sync_v50_3d_assets.mjs` | 224 | Giải nén, nén chuẩn Meshopt+WebP (bảo toàn 100% hình học SI) 63 file GLB (STS/Trailer/Tractor) & sinh catalog SI sạch thương hiệu |
| `scripts/v80_contact_sheet_builder.mjs` | 118 | Gom shard JSON từ 4 worker Chaos Fuzzer v8.0 -> xuất báo cáo auto_memory/CHAOS_PHYSICS_AUDIT_V80.md (BEFORE vs AFTER + Holdout) & lưới ảnh 1920x1080 contact_... |
| `scripts/v82_heavy_scene_benchmark.mjs` | 111 | Benchmark hiệu năng cảnh nặng nhất Pha 5F (2 rơ-moóc + 2 đầu kéo + dầm H-Beam + cáp XPBD + 20 mảnh ván gỗ vỡ + 2 container chồng tầng, 180 frames @ 1/60s, su... |
| `scripts/v90_fuzzer_compare.mjs` | 100 | Đối chiếu Chaos Fuzzer trên HEAD với mốc FINAL_V82 (từng seed: đổi trạng thái, độ xuyên max, số mẫu U1/U3) + bảng riêng các ca theo dõi; ghi mục có commit ha... |
| `scripts/vitest_progress_reporter.mjs` | 119 | Custom Vitest Progress Reporter tương thích non-TTY (in thanh % + ETA từng mốc 1.5s & Top 5 file test chậm nhất cuối phiên) |
| `src/academy/academy.css` | 201 | Giao diện tràn màn hình Edge-to-Edge cho Cẩm Nang Học Thuật 2D & 3D Công Khai SafeLift3D |
| `src/academy/academy_3d_param_ui.js` | 170 | Dựng và gắn sự kiện hộp điều khiển thống nhất trong Modal 3D Cẩm nang: Trọng lượng, Có hàng/Rỗng, Vách/Bạt/Thanh ngang, OOG 5 chiều độc lập (Flat Rack/Platfo... |
| `src/academy/academy_3d_scene.js` | 148 | Hàm phụ trợ quản lý cảnh Three.js, giải phóng VRAM triệt để & dựng khung đo L×W×H cho Trình xem 3D Cẩm nang |
| `src/academy/academy_3d_viewer.css` | 145 | Giao diện Khung xem 3D Container cỡ lớn ngang chuẩn Ngáng STS (cố định ổn định hoặc Modal, 0 nhảy bố cục, Loading GPU) |
| `src/academy/academy_3d_viewer.js` | 217 | Trình xem 3D cỡ lớn cho Container ISO (.glb ?v=8) & 8 Hàng Dự Án (gắn cố định đầu trang hoặc Modal), thu gọn bảng & chuyển /app/ |
| `src/academy/academy_3d_viewer_ui.js` | 235 | Giao diện Modal 3D Cẩm nang: phân loại 10 họ + nút đổi cỡ trực tiếp, bảng ISO 668/6346/1496 đầy đủ, mô tả thiết kế/mục đích/đặc điểm & chỉnh thông số (0 CoG) |
| `src/academy/academy_cargo_profiles.js` | 13 | Facade tra cứu hồ sơ kỹ thuật chi tiết cho 10 họ Container ISO & 8 khối Hàng Dự Án 3D trong Cẩm nang |
| `src/academy/academy_flatrack_dunnage_lashing.js` | 129 | Dựng đà gỗ kê + đai chằng cam lashing khít 0.0mm trên mặt sàn & rãnh sườn Flat Rack / Platform (0 lơ lửng) |
| `src/academy/academy_inline_stage_host.js` | 81 | Tiền nạp ngầm & giữ khung 3D cố định có màn hình Loading công nghiệp cho cả Container 3D lẫn Phòng Lab STS 3D (0 nhảy kết cấu web) |
| `src/academy/academy_iso_profiles.js` | 173 | Hồ sơ mô tả kỹ thuật song ngữ VI/EN (thiết kế, mục đích chuẩn, đặc điểm đặc biệt & tải sàn ISO 1496) cho 10 họ Container ISO |
| `src/academy/academy_project_3d.js` | 194 | Bộ dựng khối 3D PBR tương tác nhẹ (lazy-import 0 KB lúc tải trang) cho đủ 8 Hàng Dự Án, OOG 5 chiều Flat Rack/Platform & OOG + Bạt động Open Top trong Trình... |
| `src/academy/academy_project_profiles.js` | 171 | Hồ sơ mô tả kỹ thuật song ngữ VI/EN (thiết kế, mục đích chuẩn, đặc điểm đặc biệt & dải chỉnh L×W×H/Weight) cho 8 khối Hàng Dự Án 3D |
| `src/academy/academy_renderer.js` | 224 | Bộ dựng giao diện tương tác cho Cẩm Nang Học Thuật 2D/3D Công Khai (4 tab gồm Tab 3 Ngáng QC/STS 3D Lazy-Load, 10 Họ Container ISO + Hàng Dự Án, tìm kiếm tức... |
| `src/academy/academy_sts_lab.css` | 189 | Kiểu dáng tràn màn hình Edge-to-Edge (.sts-lab-* & .sts-overview-*) cho 6 Dòng Ngáng QC/STS 3D trên /academy/ và /vi/cam-nang/ |
| `src/academy/academy_sts_lab.js` | 249 | Phòng thí nghiệm 3D Tab 3 Ngáng QC/STS trên /academy/ & /vi/cam-nang/ đạt 100% tính năng STS.html (6 dòng, Force Chain sống, Lazy-Load 0 KB, dọn sạch VRAM) |
| `src/academy/academy_sts_lab_cargo.js` | 242 | Nạp 100% Container ISO .glb v8.0 thật (35 mã), tem ISO 6346/CSC/IMDG, sơn WCAG 2.1 đa màu, chia sẻ GPU BufferGeometry & cáp 4 nhánh cho Tab 3 /academy/ |
| `src/academy/academy_sts_lab_render.js` | 54 | Helper tạo URL mở Xưởng 3D (/app/) kèm mã ISO & màu sơn và render HTML Chuỗi Truyền Lực sống (Force Chain) cho Tab 3 /academy/ |
| `src/academy/academy_sts_lab_ui.js` | 227 | Giao diện HTML song ngữ VI/EN Tab 3 STS 3D (6 dòng thiết bị, bộ chọn 35 mã Container ISO .glb v8.0 & màu sơn WCAG 2.1, Force Chain sống) |
| `src/academy/academy_sts_overview_cards.js` | 81 | Hiển thị trực quan 6 dòng Ngáng Cẩu Bờ QC/STS 3D ngay màn hình đầu Cẩm nang + thanh chọn nhanh 6 ảnh trong Tab 3 STS Lab |
| `src/academy/academy_svg_diagrams.js` | 183 | Bộ sơ đồ kỹ thuật vector SVG 2D tự vẽ 100% của SafeLift3D (sạch bản quyền) minh họa dụng cụ, góc cáp, dầm, container, CoG và dây mồi |
| `src/academy/cargo_standards_data.js` | 9 | Tổng hợp đủ 17 nhóm Quy chuẩn Container ISO (đủ 17 mã / 23 .glb) & Hàng Dự Án 3D song ngữ VI/EN cho Cẩm nang 2D |
| `src/academy/cargo_standards_iso.js` | 8 | Facade gộp đủ 15 nhóm Container ISO chuẩn (10 Họ · 35 Mã ISO · 46 mẫu .glb) cho Cẩm nang 2D |
| `src/academy/cargo_standards_iso_a.js` | 143 | Dữ liệu học thuật song ngữ VI/EN (Phần A — 7 nhóm Container Khô, Offshore 10ft, Lạnh, Mở Nóc, Half-Height & Hard-Top: 17 mã ISO) |
| `src/academy/cargo_standards_iso_b.js` | 163 | Dữ liệu học thuật song ngữ VI/EN (Phần B — 8 nhóm Container Đặc biệt: Flat Rack Gập/Cố Định, Platform, ISO Tank, Bulk/Vent, OpenSide & Pallet-Wide: 18 mã ISO) |
| `src/academy/cargo_standards_project.js` | 155 | Dữ liệu học thuật song ngữ VI/EN cho 8 khối Hàng Dự Án & Cơ Giới 3D (đồng bộ 1:1 với thư viện thiết kế Tab 1) kèm ảnh tĩnh 3/4 |
| `src/academy/gear_anatomy_data.js` | 224 | Dữ liệu học thuật 2D song ngữ VI/EN cho 10 nhóm thiết bị nâng hạ Dưới Móc Cẩu (cấu tạo, nguyên lý chịu lực, kiểm định & mở thực hành 3D) |
| `src/academy/glossary_data.js` | 136 | Dữ liệu học thuật 2D song ngữ VI/EN cho Từ điển Trực quan 12 Thuật ngữ Kỹ thuật Nâng hạ Dưới Móc Cẩu |
| `src/app/boot.js` | 142 |  |
| `src/app/commands/index.js` | 75 |  |
| `src/app/createRuntime.js` | 39 |  |
| `src/app/index.js` | 5 |  |
| `src/app/scenarios/ScenarioRuntime.js` | 62 |  |
| `src/content/catalog/equipment.json` | 47 |  |
| `src/content/catalog/index.js` | 19 |  |
| `src/content/index.js` | 3 |  |
| `src/content/materials/index.js` | 30 |  |
| `src/content/materials/pbr_defs.json` | 40 |  |
| `src/content/physics_contracts/iso_containers_contracts.json` | 7179 |  |
| `src/content/physics_contracts/project_cargo_contracts.json` | 755 |  |
| `src/content/physics_contracts/transport_fleet_contracts.json` | 25311 |  |
| `src/content/scenarios/default_flatrack.json` | 35 |  |
| `src/content/scenarios/index.js` | 17 |  |
| `src/content/scenarios/sts_container_lift.json` | 35 |  |
| `src/core/AerodynamicDragAndHoistInertiaSolver.js` | 157 | Bộ giải thuần SI (0 DOM/Three.js) cho lực cản khí động học phụ thuộc tư thế 3D, quán tính tời nâng/hạ theo tải trọng & xung rùng phanh khi nhả tay bấm hạ hàn... |
| `src/core/AnalysisHUD.js` | 106 |  |
| `src/core/AssemblyEngine.js` | 433 |  ⚠️>300 |
| `src/core/AssetLoaders.js` | 195 |  |
| `src/core/AssetManager.js` | 325 |  ⚠️>300 |
| `src/core/AssetManifestSchema.js` | 133 | Chuẩn dữ liệu Lego thuần SI (0 DOM/Three.js) cho cặp tài sản model.glb + manifest.json (validate, serialize & khởi tạo mặc định theo schema v1.0.0) |
| `src/core/AssetPipeline.js` | 333 |  ⚠️>300 |
| `src/core/AssetSpecs.js` | 446 |  ⚠️>300 |
| `src/core/AsymmetricBeamRollEquilibrium.js` | 104 | Giải cân bằng mô-men vặn nghiêng ngang thuần SI khi cắt 1-2 nhánh cáp bên hông trên ngáng chữ H / Lifting Beam |
| `src/core/AutoBeamLengthPolicy.js` | 34 | Hàm thuần SI (0 DOM/Three.js) tự động tính chiều dài dầm ngáng (Spreader/Lifting Beam) khớp chuẩn bước gù ISO hoặc mô-đun theo chiều dài kiện hàng |
| `src/core/CadSolidSchema.js` | 257 | Lõi dữ liệu tham số chuẩn SI cho Visual 3D CAD Studio (10+ hình khối, khối đùn 2D Extrude, tổng tải trọng chung 3B, tính CoG theo thể tích, Undo/Redo 50 bước... ⚠️>250 |
| `src/core/CargoTarpAndBeamObstacleHelper.js` | 84 | Hàm toán học thuần SI (0 DOM/Three.js) đồng bộ 1:1 mặt bạt phồng Open-Top, tách OBB vòm bạt khỏi tai cẩu góc & cộng bù tĩnh không cụm ma ní dưới dầm |
| `src/core/ContainerAnatomyCatalog.js` | 108 | Danh mục thuần SI 16 vùng Giải phẫu Container chuẩn ISO 6346 / CSC / ISO 17712 / IMDG song ngữ VI/EN (0% thương hiệu hãng thứ 3, 0 DOM/Three.js) |
| `src/core/ContainerSpanRiggingSafetyRule.js` | 104 | Quy tắc an toàn khai thác cảng thuần SI (0 DOM/Three.js): cảnh báo nguy cơ gãy công khi kéo container >= 40ft có hàng bằng chùm cáp 4 nhánh hoặc basket ôm đáy |
| `src/core/ConvexEdgeCableDeflectionSolver.js` | 246 | Bộ giải thuần SI tính đường cáp gãy khúc tì đè mép ngoài mọi khối rắn OBB (gồm hàng OOG FlatRack & vòm bạt OpenTop), ma sát bám mép μs (0 DOM / 0 Three.js) |
| `src/core/CoupledFleetSuspensionCalibrator.js` | 54 | Bộ hiệu chỉnh thuần SI cho độ nhún đầm nguyên khối Rơ-moóc (12-28 mm, zeta=0.78) & phản lực mâm kéo Fifth-Wheel cầu sau Đầu kéo (10-20 mm) |
| `src/core/CraneLoadChartEngine.js` | 281 |  🔒 ⚠️>250 |
| `src/core/CustomCargoSchema.js` | 147 | Định nghĩa chuẩn JSON cho kiện hàng 3D ghép khối tham số (box, cylinder, ibeam, skid, frustum), bộ gắn tai cẩu padeye và hàm thuần tính tổng khối lượng, kích... |
| `src/core/DeformableSteelStructure.js` | 245 |  🔒 |
| `src/core/demo/ChassisLandingProfile.js` | 208 | Hồ sơ cơ học hạ đặt Container chuẩn SI (4 pha hạ bãi đất vs 7 pha hạ rơ-moóc xương, trễ quán tính 2-DOF Headblock↔Container, Over-Travel Slack-Off & Landing... |
| `src/core/demo/DemoBeatGridSpec.js` | 156 | Nguồn chân lý Beat-Grid thuần SI đo trực tiếp từ public/audio/safelift-demo-theme.mp3 (100.0 BPM, offset 45ms, 60 khuôn 4/4, 8 Hồi & Pre-Roll đón đầu quán tí... |
| `src/core/demo/DemoMasterEnvelopeSolver.js` | 169 | Bộ giải hình học Khung hình Bao Quát Toàn Cảnh (FOV 40-48°, bao trọn 100% 8 đỉnh tổ hợp từ sàn tới đỉnh móc) & Trung Cận Thoáng (FOV 32-40°, sàn cự ly >=4.2m... |
| `src/core/demo/DemoSceneDnaScanner.js` | 201 | Bộ quét DNA hiện trường 4 trục thuần SI (Cargo, Rigging, Support/Vehicle, PhysicsDrama) và bộ lọc Motivated Shot Opportunities không sinh shot giả (0 DOM/Thr... |
| `src/core/demo/EntityTraitRegistry.js` | 207 | Sổ đăng ký tập tính 4 trục thuần SI (Cargo, Rigging, Support/Vehicle A&B, Weight Feel Profile) làm nguồn chân lý cho biên dịch Demo SOP cảng biển (0 DOM, 0 T... |
| `src/core/demo/FlexibleDemoMotionGuard.js` | 196 | Bộ bảo vệ cơ học thuần SI cho Cinema Demo nhánh Cáp mềm + Dầm ngáng + Flat Rack OOG: khóa trần cao độ móc <=21.2m, giới hạn v/a/jerk hookTarget, nội suy mượt... |
| `src/core/demo/LoadCentricDatumDriver.js` | 173 | Bộ điều khiển quỹ đạo lấy kiện hàng làm chuẩn (Load-Centric Datum Driver) thuần SI cho mọi bộ treo Hook/STS/OHF, giới hạn v/a/jerk chống teleport (0 DOM, 0 T... |
| `src/core/demo/PortSopChoreographyCompiler.js` | 227 | Trình biên dịch Quy trình Nghiệp vụ Cảng SOP 8 Hồi thuần SI khớp Beat-Grid & Pre-Roll đón đầu quán tính cơ học (0 DOM, 0 Three.js) |
| `src/core/demo/StsDemoStateMachine.js` | 163 | Máy trạng thái có điều kiện (Guard-Driven FSM) thuần SI cho quy trình cẩu bờ STS Direct / OHF — không đạt guard thì giữ pha chờ nhịp kế, cấm nhảy cóc/telepor... |
| `src/core/demo/StudioDirectorArchetypes.js` | 196 | 6 Kịch bản Đạo diễn Studio (80-85% Bao Quát Toàn Cảnh đảo hướng 45-120° FOV 40-48°, tối đa 15-20% Trung Cận thoáng >=4.2m) thuần SI khớp Beat <=25ms |
| `src/core/DemoCraneMotionProfile.js` | 235 | Bộ giải quỹ đạo cẩu bờ chuẩn SI 5 pha (Check-Lift, Parabol + lắc con lắc, Hạ rùa lệch nhẹ, Nhớm lên + 2 nhịp micro-jog căn gù, Ngồi khít <=2mm) & chuỗi Chụp/... |
| `src/core/DualHookTandemEngine.js` | 155 | Lõi cân bằng tĩnh học thuần SI cho Chế độ 2 Móc Cẩu (Dual-Hook Tandem Lift & Upending 0°→90°) với 2 Biên Móc Tham Khảo độc lập |
| `src/core/ElasticSlingEngine.js` | 449 |  ⚠️>300 |
| `src/core/EngineeringDisclaimer.js` | 36 | Nguồn chân lý song ngữ cho nhãn Tham chiếu Nguyên lý Cơ học, Tuyên bố Miễn trừ Trách nhiệm Kỹ thuật & Ghi công Nhạc Demo (SafeLift3D 3.0) |
| `src/core/EngineeringEngine.js` | 665 |  ⚠️>300 |
| `src/core/EnterpriseInspectionPlanner.js` | 182 | Lõi quản trị Kho Dụng cụ Doanh nghiệp B2B (đánh giá hạn kiểm định, tự khóa thiết bị quá hạn, xuất Báo cáo Kế hoạch Kiểm định PDF/CSV & Header Method Statement) |
| `src/core/generated_transport_specs.js` | 3 | Thông số kỹ thuật 3D chuẩn SI đã hiệu chuẩn theo cây thước gốc Container ISO 1:1 cho 18 Đầu kéo & 32 Rơ-moóc (tự sinh từ bake_physics_colliders.mjs) |
| `src/core/GroundPressureEngine.js` | 237 |  🔒 |
| `src/core/HitchAndPlaybookEngine.js` | 185 | Lõi cơ học thuần SI cho 3 kiểu buộc dây (Direct/Choker/Basket), tính rút chỉnh Pa-lăng xích cân bằng CoG và 6 Bài mẫu Chuyên gia (Expert Playbooks) |
| `src/core/HookEnvelopeEngine.js` | 106 | Lõi tính toán thuần SI cho Biên Móc Cẩu Tham Khảo (User-Defined Hook Reference Envelope: Hook SWL, Max Headroom, DAF, Hook Tare — không phụ thuộc bảng tải hã... |
| `src/core/HullOptimizer.js` | 322 |  ⚠️>300 |
| `src/core/ImpactEnergyDamageModel.js` | 106 | Mô hình phá hủy theo động năng thực Ek = 0.5*m*v² (thuần SI, 0 DOM, 0 Three.js) phân 3 cấp va chạm Nhẹ / Trung bình / Nặng để xóa kịch bản đóng hộp (SafeLift... |
| `src/core/index.js` | 210 |  |
| `src/core/iso/IsoSpecsSpecial.js` | 145 | Danh mục thông số chuẩn ISO 668 thuần SI (0 DOM/Three.js) cho nhóm Container Đặc biệt: Flat Rack, ISO Tank, Platform, Double Door, Open Side & Pallet-Wide (1... |
| `src/core/iso/IsoSpecsStandard.js` | 186 | Danh mục thông số chuẩn ISO 668 thuần SI (0 DOM/Three.js) cho nhóm Container Tiêu chuẩn, Lạnh, Mở nóc, Half-Height, Hard-Top, Rời & Thông gió (19 mã ISO) |
| `src/core/Iso6346Decoder.js` | 183 | Bộ giải mã thuần SI chuẩn ISO 6346 (11 ký tự + bảng Mod-11 từng bước, 4 ký tự Size/Type cho đủ 35 mã ISO & đối chiếu tải trọng kg/lb, 0 DOM/Three.js) |
| `src/core/IsoContainerCatalog.js` | 176 | Nguồn chân lý thuần SI (0 DOM/Three.js) tổng hợp 10 Họ · 35 Mã ISO Container · 46 biến thể .glb chuẩn ISO 668 & ISO 6346 |
| `src/core/IsoFleetScaleNormalizer.js` | 138 | Hệ quy chiếu tỷ lệ thuần SI lấy Container ISO 668 / ISO 1161 làm gốc cố định 1:1, chuẩn hóa đồng đều 18 Đầu kéo & 32 Rơ-moóc và băm calibrationHash chống lệc... |
| `src/core/IsoMarkingEligibilityPolicy.js` | 191 | Nguồn chân lý thuần SI kiểm duyệt Tem/Nhãn/Ký hiệu cho 35 mã Container ISO theo hình học thật (Forklift Gate, High-Cube 2.89m, Tank IMDG vs Foodstuffs, Reefe... |
| `src/core/LiftMissionEngine.js` | 101 | Lõi tính toán thuần SI cho Lộ trình nâng hạ A → Waypoints → B, nội suy S-Curve mượt và xoay hướng kiện hàng (Target Yaw) |
| `src/core/LiftPlanAuditAndPresetBuilder.js` | 184 | Pure SI Section 7 Audit Matrix & Section 6 Safety Presets builder driven 100% by normalizedLiftPlanData |
| `src/core/LiftPlanDataNormalizer.js` | 240 | Nguồn chân lý duy nhất (SSOT thuần SI, 0 DOM/Three) chuẩn hóa toàn bộ payload Lift Plan PDF (cân bằng lực Tier 1/2, SF, BOM, JSA & SOP Mục 2-9) |
| `src/core/LiftPlanModel.js` | 665 |  ⚠️>300 |
| `src/core/LiftPlanReportRenderer.js` | 164 | Bộ dựng HTML báo cáo PDF kỹ thuật song ngữ khổ A4 đa góc nhìn (3D + 3 mặt cắt 2D + bảng chuyên biệt, 0 DOM/Three) |
| `src/core/LiftPlanSpecScheduleBuilder.js` | 132 | Tổng hợp bảng thông số chuyên biệt theo từng loại hàng hóa, OOG, cáp/xích, dầm/STS/OHF & đội xe (thuần SI, 0 DOM/Three) |
| `src/core/LocalizedHardwareStress.js` | 100 | Phân tích ứng suất cục bộ phụ kiện (Pin vs Bow) bọc ngoài standards/hardware.js theo quy tắc cơ học tham khảo |
| `src/core/MaritimeTagRandomizer.js` | 184 | Bộ sinh ngẫu nhiên có kiểm soát Tem/Nhãn/Biển 3D cho đủ 35/35 Container ISO + ánh xạ bắt buộc mã 4 số UN theo nhóm IMDG (0 bảng UN cam trống, 0 DOM/Three.js) |
| `src/core/MaterialFrictionMatrix.js` | 72 | Bảng ma sát cặp vật liệu Khô/Mưa ướt & công thức giảm bền uốn cáp qua cạnh sắc D/d thuần SI (0 DOM/Three.js, SafeLift3D v4.2 Pha 3) |
| `src/core/NeutralBrandAliases.js` | 77 | Bảng ánh xạ tương thích ngược từ ID cũ có tên thương hiệu sang mã kỹ thuật trung tính SafeLift3D 3.0 (không làm hỏng phương án lưu cũ) |
| `src/core/NeutralStandardsLabels.js` | 69 | Bảng ánh xạ nhãn quy tắc tham khảo trung tính (0% tên tiêu chuẩn thương mại có bản quyền, giữ chuẩn container ISO 668/6346/1161/IMDG) |
| `src/core/OhfSpecs.js` | 91 | Nguồn chân lý thuần SI (0 DOM/Three.js) cho 3 mẫu Khung Nâng Quá Khổ OHF (Over-Height Frame 20ft/40ft/45ft) gắn dưới Ngáng cẩu STS Spreader |
| `src/core/PerTrailerContactForceSolver.js` | 235 | Bộ giải lực tiếp xúc 4 góc gù & quản lý hệ treo 3-DOF độc lập tuyệt đối cho từng rơ-moóc Xe A / Xe B chuẩn SI (0 DOM/Three.js) |
| `src/core/PhysicalCableSolver.js` | 199 |  🔒 |
| `src/core/PhysicsContractSchema.js` | 167 | Schema & bộ kiểm định Hợp đồng Vật lý (Physics Contract) thuần SI (0 DOM, 0 Three.js) kèm hợp đồng chuẩn cho 7 loại Project Cargo (pipe, transformer, wooden_... |
| `src/core/physics-world/CannonBackend.js` | 185 |  🔒 |
| `src/core/physics-world/ConstraintGraph.js` | 158 |  🔒 |
| `src/core/physics-world/FixedStepLoop.js` | 73 |  🔒 |
| `src/core/physics-world/index.js` | 24 |  🔒 |
| `src/core/physics-world/IPhysicsBackend.js` | 106 |  🔒 |
| `src/core/physics-world/PhysicsWorldManager.js` | 210 |  🔒 |
| `src/core/physics-world/QUARANTINE.md` | 15 |  🔒 |
| `src/core/physics-world/RapierBackend.js` | 248 | Cầu nối Rapier3D WASM (CCD, 16 solver iterations, Compound Colliders, Generic/Spherical/Fixed/Rope Joints & Hard Floor Clamp) 🔒 |
| `src/core/physics-world/RiggingCompoundColliders.js` | 246 | Xây dựng Compound Colliders chuẩn hình học trong Rapier3D (thuần SI, không DOM/Three.js) cho Flat Rack chữ U (sàn + 2 vách đầu), kiện gỗ OOG độc lập và dầm S... 🔒 |
| `src/core/physics-world/RiggingMultibodyBridge.js` | 246 | Cầu nối đa vật thể Rapier3D WASM (CCD + FixedStepLoop substeps=6 + Compound Colliders + Hard RopeJoint) xây dựng chuỗi Dynamic Rigid Body (Hook, Shackles, Sp... 🔒 |
| `src/core/physics-world/Units.js` | 46 |  🔒 |
| `src/core/PlasticImpactRestitutionModel.js` | 96 | Mô hình hệ số nảy đàn-dẻo Thornton/Johnson theo ứng suất & động năng (thuần SI, 0 DOM, 0 Three.js) triệt tiêu nảy đồ chơi cho kiện nặng và tính vùng móp dẻo |
| `src/core/PlatformOogSkidColliderHelper.js` | 120 | Helper thuần SI (0 Three.js / 0 DOM) dựng hộp collider đà kê (oog_base_skid) và khóa bảo toàn động lượng 0mm lún sàn khi đai chằng joint_oog_lashing còn nguy... |
| `src/core/PortCompatibilityEngine.js` | 113 | Bộ giải Giao thức Khớp nối Lego thuần SI (0 DOM/Three.js) kiểm tra ghép cổng PORT_*, dung sai chốt-lỗ, WLL và khoảng cách tiếp xúc thép-thép rA + rB (0mm xuyên) |
| `src/core/PortSlingLengthOptimizer.js` | 193 | Tối ưu chiều dài cáp số nguyên chuẩn cảng biển (2/4/6/8/10/12m & ghép nối) đạt góc 45°-60° ngắn nhất, kèm quy đổi kích thước thị trường từ SWL/WLL (thuần SI,... |
| `src/core/ProductionColliderBuilder.js` | 239 | Nguồn chân lý duy nhất (thuần SI, 0 Three.js / 0 DOM) dựng Compound Colliders dùng chung giữa Runtime Production (UniversalSolidColliderSync) và Headless Nod... |
| `src/core/ProjectCargoContractRigBuilder.js` | 128 | Dựng Compound Colliders & điểm neo cáp chuẩn SI (PADEYE_LIFT_POINT LP1..LP4) cho toàn bộ 7 nhóm hàng dự án (pipe, transformer, wooden_crate, car, coil, machi... |
| `src/core/RealisticMassAndLoadChainPolicy.js` | 227 | Nguồn chân lý thuần SI (0 DOM/Three.js) cho chuỗi khối lượng thực tế (Container ISO, Hàng dự án theo thể tích×tỷ trọng, Ten-xơ rỗng/đặc, chuỗi thiết bị dưới... |
| `src/core/RiggingDictionary.js` | 434 |  ⚠️>300 |
| `src/core/RiggingEquipmentCatalog.js` | 55 |  |
| `src/core/RiggingPlanner.js` | 218 |  |
| `src/core/RiskAssessmentReport.js` | 230 | Danh gia ma tran rui ro JSA/HSE dong (Dat nen, Goc Sling, Lech CoG, Gio, Kiem dinh) & Header/Footer/Watermark xuat PDF |
| `src/core/RopeConstraint.js` | 115 |  |
| `src/core/SafeLiftTagCatalog.js` | 185 | Bộ giải mã thuần SI chuẩn hóa mục tiêu đủ 35/35 Container ISO 6346 & tính tọa độ gắn Tem/Nhãn hàng hải có kẹp trần chống bay nóc (0 DOM, 0 Three.js) |
| `src/core/SimulationEngine.js` | 560 |  ⚠️>300 |
| `src/core/SlackGravityDrapeSolver.js` | 235 | Bộ giải thuần SI chống vồng ngược cáp chùng (-Y catenary chuẩn trọng lực) & rủ ôm vật cản OBB không xuyên khối (0 DOM / 0 Three.js) |
| `src/core/standards/belowTheHook.js` | 141 |  🔒 |
| `src/core/standards/chain.js` | 160 |  🔒 |
| `src/core/standards/hardware.js` | 133 |  🔒 |
| `src/core/standards/index.js` | 15 |  🔒 |
| `src/core/standards/RiggingRuleEngine.js` | 250 |  🔒 |
| `src/core/standards/slingAngle.js` | 81 |  🔒 |
| `src/core/standards/steelGrades.js` | 99 |  🔒 |
| `src/core/standards/syntheticSling.js` | 112 |  🔒 |
| `src/core/standards/wireRope.js` | 101 |  🔒 |
| `src/core/StochasticScenarioEngine.js` | 220 | Bộ sinh hàng trăm tình huống nâng hạ ngẫu nhiên tái lập 100% theo hạt giống Seed (Mulberry32 PRNG) + Hộp đen Chấm điểm Kỹ thuật chuẩn SI (0 DOM/Three.js) |
| `src/core/StructuralContactEngine.js` | 208 | Lõi vật lý thuần SI tính lực ép tiếp xúc cáp/dầm/sàn lên từng chi tiết nhô ra (F = 2·T·sin(θ/2), F_impact = m·g + m·Δv/Δt), đánh giá 3 ngưỡng an toàn/cong-mó... |
| `src/core/sts/StsForceChainEngine.js` | 135 | Bộ tính Chuỗi Truyền Lực Kết Cấu Từ Đáy Lên Đỉnh (Live Top-Down Force Chain) thuần SI port 1:1 từ STS.html (0 DOM/Three.js) |
| `src/core/sts/StsHookBeamRigSolver.js` | 234 | Pure SI kinematics, 360-deg Ramshorn horn math & port-stock sub-rig layout solver for SL-HB65 & SL-CHB65 |
| `src/core/sts/StsIsoCargoCatalogHelper.js` | 74 | Bộ lọc & tự động đồng bộ mã Container ISO (.glb v8.0) theo cỡ Ngáng STS (20/30/40/45ft, Twin, Tandem, OHF) — thuần SI 0 DOM/Three.js |
| `src/core/sts/StsSuiteSpecs.js` | 214 | Nguồn chân lý thuần SI (0 DOM/Three.js) cho toàn bộ 6 dòng thiết bị QC/STS + Tandem Headblock port 1:1 từ STS.html (0% thương hiệu hãng thứ 3) |
| `src/core/sts/StsTwinCargoSyncHelper.js` | 73 | Nguồn chân lý thuần SI đồng bộ cặp stsTwinLift <-> stsIsoMode, độ hạ cụm gù giữa (twinDropY = 0.000m) & chiều dài 2x20ft cho Twin/Tandem STS |
| `src/core/StsFleetCatalog.js` | 57 | Facade danh mục 6 dòng thiết bị QC/STS đọc 100% từ nguồn chân lý duy nhất src/core/sts/StsSuiteSpecs.js (0 DOM/Three.js, 0 bản sao thông số cũ) |
| `src/core/StsSpreaderIsoSpecs.js` | 63 | Facade tương thích ngược cho hằng số & hàm tọa độ Ngáng STS (đọc 100% từ src/core/sts/StsSuiteSpecs.js — 0 trùng lặp) |
| `src/core/TaglineAndObstacleEngine.js` | 159 | Lõi vật lý & an toàn thuần SI cho Dây mồi (Tagline), Vùng nguy hiểm (Line of Fire / Drop Zone) và Khoảng hở Vật cản Hàng hải |
| `src/core/TractorTrailerCoupler.js` | 208 | Bộ ghép nối chuẩn SI Đầu kéo + Adapter (Ro-Ro 3 mảnh) + Rơ-moóc vượt đủ 4/4 cổng validateCouplingPair3D & bố trí 3 kịch bản (0 DOM/Three.js) |
| `src/core/TrailerSuspensionPhysics.js` | 246 | Lõi vật lý hệ thống treo khí nén & nhíp rơ-moóc 3-DOF (Heave + Pitch + Roll) chuẩn SI, cô lập từng xe A/B (0 DOM/Three.js) |
| `src/core/TrailerTwistlockInterlock.js` | 205 | Máy trạng thái thuần SI Khóa An Toàn Gù Twistlock ISO 1161 (độc lập 4 góc FL/FR/RL/RR, xoay 0° MỞ ↔ 90° KHÓA trong 0.85s, 0 DOM, 0 Three.js) |
| `src/core/TransportColliderDimensionsHelper.js` | 137 | Dựng Compound Colliders chuẩn SI cho Đầu kéo (đã nhân uniformScale 1:1 với Three.js) & Rơ-moóc (gầm cổ ngỗng bậc thang + chân chống thu gầm >= 0.22m, 0 xuyên... |
| `src/core/TransportCompatibilityMatrix.js` | 241 | Ma trận khớp nối cơ khí nghiêm ngặt 4 cổng theo chuẩn tỷ lệ ISO-Datum (Phân vai 18 Đầu kéo/Adapter/PPU & 32 Rơ-moóc, Cổng chiều cao mâm kéo, SAE J701 & Chống... |
| `src/core/TransportFleetCatalog.js` | 79 | Danh mục chuẩn SI cho 18 Đầu kéo (đã phân vai) & 32 Rơ-moóc sử dụng Ma trận Khớp nối Nghiêm ngặt 4 cổng (0 fallback ép ghép, 0 DOM/Three.js) |
| `src/core/TransportPhysicsProfile.js` | 216 | Hồ sơ vật lý SI thuần AAA (trọng lượng thực 18 Đầu kéo + 32 Rơ-moóc, CoG chuẩn uniformScale ISO-Datum, Compound Colliders khớp 1:1 Three.js, Hard Floor Guard... |
| `src/core/TwistlockAlignmentSolver.js` | 180 | Nguồn Chân Lý Duy Nhất (SSOT thuần SI — 0 DOM/Three.js) căn chỉnh 0mm 4 lỗ gù đáy Container ISO 1161 ↔ 4 cụm Twistlock rơ-moóc ↔ Bolster & Collider vật lý |
| `src/core/UnifiedLiftDatumSolver.js` | 218 | Bộ giải điểm nâng thống nhất Cargo-Centric chuẩn SI (đồng nhất chuyển động kiện hàng giữa Hook, STS Direct, STS+OHF & STS Cable, 0 DOM/Three.js) |
| `src/core/UniversalSocketAndLockGraph.js` | 242 | Đồ thị khớp nối cơ khí vạn năng N-body chuẩn SI (ISO 1161 Twistlock 250kN & Padeye/Shackle, tự nhận diện/khóa/nhả/đứt động trong Rapier3D, 0 DOM/Three.js) |
| `src/debug/AaaAuditGeoHelpers.js` | 181 | Hàm hình học 3D phụ trợ cho AaaSubMeshAndJointAuditor (Box3 sạch, phân loại vùng thịt moóc, chốt-lỗ ma ní & đâm má thép) |
| `src/debug/AaaDemoPhysicsRules.js` | 164 | Cổng luật kiểm định vật lý Demo v8.7.1 (DEMO-P1..P6) chạy mọi khung cố định 1/60s, theo dõi trực tiếp thân ngáng, không sửa ngưỡng Oracle/Fuzzer cũ |
| `src/debug/AaaDestructionQaProbe.js` | 120 | Đầu dò 5 luật kiểm định Game QA khắt khe v7.7 đọc trực tiếp từ mesh Three.js thật (cửa mở trên không, cửa xuyên sàn, sai vật liệu gỗ, mảnh vỡ/hàng rời lơ lửn... |
| `src/debug/AaaSceneRealityWatchdog.js` | 240 | Đầu dò 3D thời gian thực đọc trực tiếp Three.js Box3/Quaternion/WorldPos mỗi 5 frame (?aaa_probe=1, 0% overhead khi tắt) |
| `src/debug/AaaSubMeshAndJointAuditor.js` | 242 | Đầu dò kiểm toán hình học 3D sub-mesh v7.3 (xuyên thịt moóc, pinToHole/cheekPenetration khớp ma ní, mặt ngồi STS seatingPadY & Macro Lens) |
| `src/debug/AaaUniversalPhysicsOracle.js` | 280 | Tòa án Vật lý Phổ quát v8.0 (AAA-U1..U4) không phụ thuộc tên vật thể — OBB SAT N×N, cáp võng -Y chống phình bóng bay, trọng lực nổi sinh & vỡ cấu trúc thật (... ⚠️>250 |
| `src/debug/AaaWatchdogRules.js` | 228 | Đánh giá 6 Luật Bất Biến AAA trên hình học 3D thực (Box3, Quaternion, WorldPos, Cable Polyline & Telemetry) |
| `src/debug/V82DualMeasurementProbe.js` | 197 | Đầu dò đo kép Pha 5B.3 (không sửa AaaUniversalPhysicsOracle.js): đo song song (i) Collider×Collider trong Rapier3D, (ii) Mesh×Mesh của Oracle, (iii) độ lệch... |
| `src/domain/cargo/types.js` | 23 | Cargo domain vocabulary (pure). |
| `src/domain/crane/types.js` | 16 | Crane domain vocabulary (pure). |
| `src/domain/index.js` | 9 |  |
| `src/domain/rigging/types.js` | 25 | Rigging domain vocabulary (pure). |
| `src/domain/site/types.js` | 9 | Site / quay domain vocabulary (pure). |
| `src/domain/standards/index.js` | 26 |  |
| `src/graphics/AaaFrameBudgetAndSharpnessGovernor.js` | 223 | Bộ điều phối ngân sách >= 40 FPS (25ms/frame) & khóa độ nét Zero-Blur (DPR = clamp(devicePixelRatio, 1.0, 1.5), anisotropy = min(16, maxAnisotropy), mở AAA G... |
| `src/graphics/AaaPostAndHdriRig.js` | 126 | Điều phối Đồ họa Siêu thực Thích ứng GPU nối thật với SceneRenderer EffectComposer (hỗ trợ chuẩn AAA >= 40 FPS v9.2 mở GTAO/Shadow 2048/Bloom trên cả iGPU &... |
| `src/graphics/AssetSpawnPrewarmAndSpikeGuard.js` | 87 | Tiền biên dịch shader ngầm (compileAsync), khóa anisotropy riêng từng cây con vừa spawn & kẹp bước simAccumulator sau khi đổi khối 3D để triệt tiêu khựng frame |
| `src/graphics/AsyncTimeSlicedPrewarmer.js` | 93 | Time-sliced async prewarmer and shader compiler yielding safely across rAF frames to prevent UI freezes |
| `src/graphics/BrandDecalHelper.js` | 225 | Tạo chữ sơn phun công nghiệp nền trong suốt (Painted-on Industrial Stencil, 0% PII) bám sát bề mặt thép 3D không cấn khối & không va chạm AAA-U1 |
| `src/graphics/CadViewportBuilder.js` | 247 | Dựng lưới Three.js PBR cho 10+ loại khối CAD & khối đùn 2D Extrude, viền chọn CAD sắc nét, quả cầu CoG, tai cẩu định hướng theo pháp tuyến và xuất file .GLB/... |
| `src/graphics/CargoPartStrengthRegistry.js` | 229 | Tự động nhận diện & gắn thẻ độ bền kết cấu (gương ô tô, sứ máy biến áp, cổ ống bồn áp lực, lan can tàu, khối CAD tự vẽ) cho từng mesh con trên kiện hàng 3D |
| `src/graphics/CoGFaceProjection.js` | 126 | Tạo và cập nhật 6 dấu cắt chữ thập của Trọng Tâm (CoG) chiếu lên 6 mặt ngoài kiện hàng theo thời gian thực |
| `src/graphics/CoGGizmoHelper.js` | 239 | Tay cầm kéo thả 3 trục X/Y/Z cho Gizmo Trọng Tâm (CoG), auto X-Ray và logic kéo màn hình / giữ Shift chỉnh độ sâu theo camera |
| `src/graphics/ConcaveGlbSubMeshSplitter.js` | 201 | Chia nhóm mặt tam giác thuần túy (0 dịch đỉnh, 0 xóa/bóp méo biên bao) theo vùng kết cấu root-space chuẩn SI (+Y lên, +Z trước) cho Đầu kéo, Rơ-moóc & Contai... |
| `src/graphics/ContainerAnatomyHotspots.js` | 186 | Sinh 16 hitbox raycast vô hình (0 shadowCaster) & khung highlight bám khít từng vùng chuẩn ISO 6346 / IMDG / Seal trên cửa sau, hông & ISO Tank |
| `src/graphics/ContainerInteriorDarkener.js` | 37 | Làm tối tự nhiên vật liệu mặt trong lòng Container ISO trong .glb (hạ envMapIntensity=0.18 + receiveShadow=true) để tránh rọi sáng trắng xóa khi bung cửa (Sa... |
| `src/graphics/ContainerMaritimeTagsHook.js` | 248 | Gắn Stencil cửa sau 4 khoang, Single-Source-of-Truth diệt trùng tem/EMPTY LIFT ONLY, dán trụ 24×8 & chỏm cầu 12×12 ISO Tank & chống race condition (/app/ & /... |
| `src/graphics/ContainerPaintAndContrast.js` | 153 | Đổi màu sơn vỏ thép Container 3D (8 màu công nghiệp + màu tự do) & tự động đổi màu chữ Stencil tương phản cao chuẩn WCAG 2.1 trong 0ms |
| `src/graphics/CurvedSurfaceDecalHelper.js` | 243 | Raycast 5 điểm khóa tem sóng tôn (+2mm), uốn trụ 24×8 & chiếu chỏm cầu 12×12 Tank_Vessel ISO Tank, đo tai khóa Door_Right_Pivot |
| `src/graphics/CustomCargoMeshBuilder.js` | 122 | Dựng nhóm lưới Three.js sắc nét chuẩn PBR (có castShadow, underside shading, padeye 3D) từ bản vẽ JSON của CustomCargoSchema |
| `src/graphics/DiegeticBrandPlacementHelper.js` | 189 | Đặt dấu ấn diegetic SAFELIFT3D.COM thẩm mỹ, tương phản cao, 0 chồng chéo trên 100% 35 Container ISO, Ngáng STS/OHF/Frame/Basket & Đội xe Truck/Rơ-moóc |
| `src/graphics/DirectionalImpactDentHelper.js` | 206 | Biến dạng móp lưới 3D cục bộ đúng hướng pháp tuyến va chạm, vết cày trầy sơn lộ thép, nghiền dẹp đà gỗ kê & khôi phục 100% <0.0001m khi Reset |
| `src/graphics/DynamicDataPlateRenderer.js` | 193 | Sinh CanvasTexture động chuẩn ISO cho Biển CSC (Chuẩn & Compact Ngang 200×100mm cho 29P0), Biển Áp suất ISO Tank & Bảng UN Cam 4 chữ số (0 bảng trống, 0 in c... |
| `src/graphics/ElevationRulerMath.js` | 117 | Thuật toán bắt điểm 3D cho thước đo cao độ (lưới khối + dây cáp mảnh + ma ní) |
| `src/graphics/ElevationRulerTool.js` | 304 | Vẽ cây thước đo cao độ 3D so với mặt đất, cho phép kéo đặt vị trí và điểm đỏ rà chuột mọi chi tiết. ⚠️>300 |
| `src/graphics/EnvironmentManager.js` | 275 | Quản lý ánh sáng IBL, sương mù chân trời GTA 6, cụm Đèn Pha Cao Áp Khu Vực Làm Việc và đồng bộ Giờ Việt Nam cho cảnh 3D ⚠️>250 |
| `src/graphics/FlatRackWallAnimator.js` | 177 | Điều khiển chuyển động gập/dựng vách đầu Flat Rack mượt mà theo khớp bản lề GLB và bật/tắt thanh kèo nóc (Roof Bows) cho Open Top |
| `src/graphics/FleetContrastThemeController.js` | 221 | Bộ điều khiển đổi màu tương phản tức thì 0ms (0 rebuild) cho 4 nhóm độc lập (Container WCAG 2.1, Ngáng/Dầm, Đầu kéo/Moóc, Cáp/Ma ní) + Subtle Edges & Studio... |
| `src/graphics/FleetFenderAndSteelMaterialCalibrator.js` | 180 | Hiệu chỉnh vật liệu Chắn bùn nhựa/cao su đen lì & Thép khung xe/sàn xe/mâm lì chuẩn PBR trên toàn đội Đầu kéo & Rơ-moóc (xóa sọc kéo UV & bóng giả) |
| `src/graphics/FleetWheelAndAxleStandardizer.js` | 247 | Chuẩn hóa bánh xe công nghiệp 22.5" (~1.050m) & sàn thấp (0.76-0.85m) cho đủ 18 Đầu kéo + 32 Rơ-moóc (giữ nguyên cụm vành-lốp, bù uniformScale, không lồng và... |
| `src/graphics/FlushForgedTwistlockMesh.js` | 116 | Dựng cụm 3D Gù Twistlock âm phẳng hoàn toàn vào mặt dầm bolster (0.0mm trụ ống lơ lửng, chỉ đầu nấm ISO 1161 +42mm nhô lên khóa lỗ đáy Container) |
| `src/graphics/ForceVectorField.js` | 122 | Trường mũi tên véc-tơ lực 3D thời gian thực từ CoG & các điểm nối (tái sử dụng pool, không cấp phát mỗi khung hình) |
| `src/graphics/GlbShaderSignatureUnifier.js` | 168 | Hợp nhất chữ ký Shader GLB (MeshPhysical -> Standard, xóa tangent/aoMap thừa, lấp 4 map trung tính dùng chung) giúp D3D11 chỉ biên dịch 1 shader và khử trùng... |
| `src/graphics/GraphicsToneHelper.js` | 114 | Điều chỉnh và lưu độ sáng tối (Brightness) và tương phản (Contrast) cho khung hình 3D như game |
| `src/graphics/GroundHorizonFade.js` | 50 | Hòa mượt mép ngoài đĩa mặt đất vào màu sương mù chân trời ở cấp pixel (fragment shader) không làm sương mù nuốt mất texture PBR vùng 0..110m trên lưới tam gi... |
| `src/graphics/GtaAtmosphericSky.js` | 235 | Hệ thống Khí quyển tán xạ Rayleigh/Mie chuẩn AAA/GTA 6 theo Giờ Việt Nam thực tế (0..80m trong vắt, sương chân trời >= 86m, hết mù cam đục) kèm cụm Đèn Pha C... |
| `src/graphics/HorizonSkyDome.js` | 152 | Dựng vòm bầu trời HorizonSkyDome dùng khí quyển tán xạ Rayleigh/Mie chuẩn AAA/GTA 6 & đồng bộ Giờ Việt Nam |
| `src/graphics/IdleFrameGovernor.js` | 180 | Bộ điều phối tiết kiệm năng lượng cho laptop (khóa trần 60 FPS trên màn 120Hz/144Hz và tự ngủ 0% GPU sau 1.2s cảnh đứng yên, thức dậy tức thì 0ms khi tương tác) |
| `src/graphics/index.js` | 179 | Chỉ mục xuất tập trung các mô-đun đồ họa & dựng hình 3D PBR công nghiệp của SafeLift3D |
| `src/graphics/InteriorPolygonPrunerAndCuller.js` | 220 | Prune concealed interior vehicle triangles without shifting outer Box3, restore FrontSide on closed solids, cull micro shadows & <35mm LOD |
| `src/graphics/IsoBakedMarkingSanitizer.js` | 166 | Quét hình học dầm đáy .glb phát hiện lỗ càng xe nâng thật (hasPhysicalForkliftPockets) & ẩn sạch decal nướng sai thực tế (FORKLIFT trên 40ft/45ft/Platform/kh... |
| `src/graphics/IsoContainerGlbLoader.js` | 240 | Bộ nạp Lazy-Load & cache LRU (tối đa 6 mẫu) cho 46 file .glb Container ISO v8.0: tự chuẩn hóa trục X, căn tâm, bù bản lề cửa bên, đo wood_deck maxY & dọn sạc... |
| `src/graphics/IsoDoorGeometryLayout.js` | 135 | Đo thực tế 4 thanh khóa (Rod #1..#4), cụm tay gạt ngang + tai khóa Rod #3 & chia 4 khoang cửa sau chuẩn ISO 6346 (Bay L1/L2/R1/R2) 0mm chồng đè |
| `src/graphics/IsoDoorStencilRenderer.js` | 236 | Vẽ Canvas chuẩn ISO 6346 độ phân giải 1024×2048 cho 4 khoang Bay L1/L2/R1/R2 gắn con cánh cửa (lề phải >=55mm chống cắt Check Digit, WCAG 2.1) |
| `src/graphics/IsoTankDecalBayResolver.js` | 161 | Lọc sạch tấm kim cương đen nướng sẵn trong Tank_Fittings & chọn khoang thân bồn ISO Tank thoáng 0% đè vòng inox / trụ khung |
| `src/graphics/JobsiteSiteVisuals.js` | 319 | Dựng và đồng bộ hình khối 3D cho đà kê gỗ, đệm địa chất độ dốc và tấm lót chân chống cẩu ở Tab 6. ⚠️>300 |
| `src/graphics/LiftPlanMultiViewCapture.js` | 114 | Chụp tự động 4 góc kỹ thuật thật (1 Phối cảnh 3D + 3 Mặt cắt Trực giao 2D X-Y, Z-Y, X-Z) bám đúng tâm kiện hàng & bộ nâng cho Hồ sơ PDF Lift Plan |
| `src/graphics/ManifestAssetRuntimeLoader.js` | 131 | Bộ nạp tài sản chuẩn Lego (model.glb + manifest.json) vào /app/ từ URL hoặc kho IndexedDB của Xưởng /studio/, gắn thẻ vật liệu dent_*/fragile_* & cổng nối PO... |
| `src/graphics/MaritimeTagPlacer.js` | 160 | Bộ nạp Lazy-Load LRU (tối đa 32 tem) & gắn Tem/Nhãn/Biển 3D hàng hải bám mặt thực Raycast 5 điểm & uốn cong trụ ISO Tank (Three.js r170) |
| `src/graphics/MaritimeTagPopover.js` | 85 | Popover song ngữ VI/EN khi người dùng bấm chọn bất kỳ tem/biển/seal 3D nào trên container ở /app/ hoặc /academy/ |
| `src/graphics/MeshPenetrationGuard.js` | 170 | Kiểm toán hình học 3D thực (Clear Deck Envelope 17 moóc, Real Sub-Mesh AABB Đầu kéo ↔ Rơ-moóc <= 5mm & khóa sàn đỡ <= 2mm) chống xuyên khối 0 mm |
| `src/graphics/Native1080p60FpsBudgetHelper.js` | 88 | Native 1080p (<= 2.16 MP) pixel-budget DPR clamp, smart surface anisotropy, and 58 FPS pacing governor |
| `src/graphics/OhfFrameLoader.js` | 105 | Bộ nạp Lazy-Load + Cache 3 mô hình .glb Khung Nâng Quá Khổ OHF (20ft/40ft/45ft) và gắn khít 0.000m dưới Ngáng cẩu STS Spreader |
| `src/graphics/OrthoCameraBridge.js` | 218 | Cầu nối chuyển đổi mượt giữa PerspectiveCamera (3D) và OrthographicCamera (Bản vẽ 2D CAD), đồng bộ zoom/resize/raycast, nội suy camera êm và đổi nhanh Dark S... |
| `src/graphics/pbr/IndustrialWearPBR.js` | 249 | Sinh bản đồ PBR hao mòn công nghiệp mềm mại (radial gradient loang tự nhiên, không ô vuông thô) |
| `src/graphics/pbr/LazyPBRRegistry.js` | 79 | Bộ đăng ký vật liệu PBR nạp lười (Lazy Getter) trên MATS và hàm giải phóng geometry an toàn không phá vật liệu dùng chung |
| `src/graphics/pbr/MaritimeWaterAndBollardHelper.js` | 205 | Shader mặt nước biển 5 lớp sóng xoay góc hòa mượt đường chân trời 100% + dàn cọc bích thép đúc đôi ULCV cách 20m dọc mép cầu cảng |
| `src/graphics/pbr/NaturalQuaySurfaceMaps.js` | 235 | Sinh bản đồ bề mặt bê tông cầu cảng tự nhiên (không lặp ô, nứt thưa Voronoi/Perlin 15%, vệt lốp cong, cát đá, shader world-XZ 18m/47m & đồng bộ địa chất) |
| `src/graphics/pbr/ProceduralTextures.js` | 296 | Vẽ texture canvas thủ công (bê tông cảng, cáp thép, xích, sling, mặt nước, vạch cảnh báo) ⚠️>250 |
| `src/graphics/pbr/StressPBRMaterials.js` | 177 | Tạo bản đồ PBR thép sơn công nghiệp, thép rèn mạ kẽm và màu ứng suất căng cơ học thời gian thực |
| `src/graphics/pbr/StudioFinishUpgrader.js` | 141 | Bổ sung shader bóng mặt gầm (underside shading), độ sâu clearcoat cân bằng công nghiệp và giảm nhấp nháy moiré theo khoảng cách cho vật liệu PBR |
| `src/graphics/pbr/SurfacePBRUpgrader.js` | 169 | Phủ bản đồ PBR và tạo UV triplanar cho model tải bất đồng bộ và các bề mặt công nghiệp tránh bị trơn nhựa |
| `src/graphics/PBRMaterialFactory.js` | 298 | Nhà máy tạo vật liệu PBR chuẩn công nghiệp hàng hải và đồng bộ không gian màu Three.js r170+ ⚠️>250 |
| `src/graphics/PerformanceOptimizer.js` | 184 | Tối ưu hiệu năng 60 FPS & dọn dẹp bộ nhớ GPU/VRAM: disposeObject3D chống rò rỉ geometry/material/texture, createDomThrottle tiết lưu cập nhật DOM HUD (15-20... |
| `src/graphics/PortJobsitePerimeterProps.js` | 176 | Dựng hoạt cảnh công trường cảng & vành đai côn cảnh báo an toàn ~30 m (<= 4 InstancedMesh draw calls), tự ẩn ở Dark Studio / 2D CAD |
| `src/graphics/PortLivingEnvironmentAndBanksmenRig.js` | 209 | Dựng 2 Điều phối viên áo phản quang đứng ngoài vành đai an toàn >= 30m, đàn hải âu bay lượn trên vịnh, ống gió & phao luồng cảng sống động |
| `src/graphics/PortQuayPbrGroundBuilder.js` | 104 | Dựng mặt bãi cảng bê tông tự nhiên PBR không lặp ô (ủy quyền NaturalQuaySurfaceMaps), nhám lì khi khô, phản chiếu vũng nước khi mưa > 0, hạ lưới 3D <= 0.08 &... |
| `src/graphics/PortQuayWaterfrontRig.js` | 137 | Dựng mép cầu cảng 1920m giật cấp Z=-34.0m (tường chắn + đệm cao su + 19 cọc bích đôi ULCV cách 20m) & mặt nước hòa mượt chân trời (420..1760m) |
| `src/graphics/rigging/ForgedShackleAndPadeyeBuilder.js` | 231 | Dựng cơ khí thép rèn chuẩn công trường cho Ma ní Bow/Omega & Dee (tiết diện biến thiên, bu-lông lục giác + đai ốc + chốt chẻ, nhãn WLL) và Tai cẩu Padeye (má... |
| `src/graphics/rigging/HookBlockLatchAndMasterLinkRig.js` | 164 | Gia cố Cụm Móc Cẩu Thép Rèn (Lẫy khóa lò xo Spring Safety Latch khép kín miệng móc, Puly má vát quay theo ΔhookY, Cổ xoay Swivel Trunnion & cụm Master Link +... |
| `src/graphics/rigging/ModularBeamAndMarineCradleBuilder.js` | 244 | Dựng kết cấu Dầm Modular Spreader mặt bích bắt dàn 10 bu-lông + gân tam giác gusset + End-Unit côn + thanh thả Drop-Link lắc tự do, lỗ chốt gia công H-Beam &... |
| `src/graphics/rigging/SlingTerminationAndRopeDetailBuilder.js` | 211 | Dựng đầu cáp thép bấm chì + Bẹn lót cáp giọt nước có rãnh (Teardrop Thimble) + đuôi cáp 2d, khóa nối xích Hammerlock + cóc rút Shortening Clutch, khuyên đai... |
| `src/graphics/RigidGroupStaticBatcher.js` | 234 | Batch static sibling meshes sharing identical materials with strict OBB union-volume safety guard (<= 1.28x sum) |
| `src/graphics/SceneRenderer.js` | 379 | Bộ dựng cảnh 3D & EffectComposer HDR (GTAOPass, Selective UnrealBloomPass >= 0.92, SMAAPass, Tight-Focus Shadow 2048 & bộ khóa độ nét >= 40 FPS) ⚠️>300 |
| `src/graphics/ShadowFreezeAndGpuProfile.js` | 146 | Nhận diện iGPU laptop (Intel Arc/Iris/UHD, SwiftShader) để tối ưu shadow/DPR và đóng băng Shadow Map khi vật thể đứng yên (Shadow Freeze) |
| `src/graphics/SlingAngleGizmo.js` | 200 | Gizmo 3D cung góc dây cáp tương tác (hover/chọn): đường ngang đứt nét, vector dây, quạt cung xanh/vàng/đỏ, nhãn độ |
| `src/graphics/SmartContainerColorPolicy.js` | 182 | Chính sách chọn màu vỏ Container sát thực tế ngành hàng hải (Reefer chỉ trắng phản nhiệt) & tương phản chủ động theo màu nền Tối/Sáng |
| `src/graphics/SmoothGroundSlope.js` | 106 | Cập nhật góc nghiêng nền dốc mượt 60 FPS trực tiếp bằng transform kèm khối nêm nền 3D động (Zero-Rebuild, hiện khối 3D đầy đủ tức thì từ khung hình 1) |
| `src/graphics/SmoothSkyCloudGenerator.js` | 196 | Sinh & cache texture FBM mây bầu trời tuần hoàn không vệt nối (uCloudNoiseMap) & sprite mây gió biên alpha=0 cho HorizonSkyDome và weather_fx |
| `src/graphics/SolidShellSealer.js` | 118 | Bịt kín lõi/đáy rỗng và bật hai mặt vật liệu cho xe 3D và kiện hàng tránh nhìn xuyên |
| `src/graphics/SpecialtyCargoMeshes.js` | 165 | Dựng khối 3D ống thép siêu trường Steel Pipe (OOG) và xe buýt procedural đồng bộ CAD |
| `src/graphics/sts/StsFlipperPrimitives.js` | 178 | Dựng cụm Flipper dẫn hướng liền khối V-Scoop 45° (corner) & Flipper đầu dọc cho khe giữa Tandem (endface) chuẩn Cell-Guide ISO 668 |
| `src/graphics/sts/StsGeometryPrimitives.js` | 245 | Các khối hình học CAD vát cạnh chuẩn xác (BeveledBox, WorldUVBox, Padeye hàn lỗ xuyên, Đầu gù Twistlock ISO 1161 lofted stadium) port 1:1 từ STS.html |
| `src/graphics/sts/StsHeadblockBuilder.js` | 236 | Dựng cụm Headblock chuẩn STS.html 1:1 (dầm hộp chevron, 4 gù dưới, 4 tai cẩu console góc ngoài, 4 cụm puly rãnh V Lathe Ø0.71m, 8 cáp U-reeved, lan can + tha... |
| `src/graphics/sts/StsHookBeamBuilder.js` | 210 | Dựng Dầm Móc Cẩu Hạng Nặng SL-CHB65 (2 lỗ càng xe nâng xuyên thấu 360×115mm, 4 tai cẩu góc ngoài, chân chống A-frame Ø124mm, xoay 360°, Móc đôi Ramshorn DIN... |
| `src/graphics/sts/StsOhfBuilder.js` | 124 | Dựng Khung Nâng Quá Khổ OHF (20/40/45ft, cam #E66E00 linear, tĩnh không 2.00m, rộng <=2.426m, 4 chân chevron, chốt gù liên động) port 1:1 từ STS.html |
| `src/graphics/sts/StsPbrMaterials.js` | 220 | Bộ vật liệu PBR STS có Global Singleton Cache (<2ms lần 2, dọn sạch VRAM khi hết tham chiếu) + Stencil 1:1 & Bảng Spec trung tính 0% thương hiệu hãng |
| `src/graphics/sts/StsPbrTextures.js` | 234 | Sinh procedural texture PBR 3-octave fBm 256x256 siêu nhanh (<25ms, sơn phong hóa, dầu mỡ, chevron 45°, lưới sàn, cáp thép 6x36) an toàn headless Node |
| `src/graphics/sts/StsRiggingHardwareHelper.js` | 192 | Dựng phần cứng treo cáp chuẩn cảng biển (Ma ní Omega Ramshorn & Standard, Đầu bấm chì Thimble+Ferrule, Móc gù container ISO 1161, Dây cáp catenary bảo toàn đ... |
| `src/graphics/sts/StsSpreaderArmsHelper.js` | 215 | Dựng 2 cánh ống lồng dầm I sole 5.0m bám dầu mỡ, xích dẫn cáp polymer 180°, Endbeam chevron, 4 tai cẩu 40T OOG, Flippers & hệ Twin-Lift Drop Box bọc giáp |
| `src/graphics/sts/StsSpreaderRigBuilder.js` | 190 | Dựng Khung Trung Tâm Ngáng STS 5.400m (UHMWPE pads, cầu Headblock, Tủ HPU + motor/van/solenoid/lọc đỏ, dải 4 đèn LED mái che rỗng, xi-lanh trung tâm) port 1:... |
| `src/graphics/sts/StsSuiteAssembler.js` | 229 | Bộ lắp ráp hợp nhất 6 dòng QC/STS tối ưu 60 FPS (Lazy Per-Family Build, Dirty-Flag bounds, shadowCasters<=85, Singleton PBR an toàn VRAM) |
| `src/graphics/sts/StsSuiteLazyFactory.js` | 120 | Helper dựng lười từng dòng thiết bị QC/STS, đo hộp bao thật, đếm shadowCasters & dọn VRAM không phá hỏng Singleton PBR |
| `src/graphics/sts/StsTandemBridgeBuilder.js` | 119 | Dựng Cầu Thủy Lực Tách Ngang Tandem Headblock (2 xi-lanh đối xứng + 2 hộp trượt UHMWPE + clevis + ống dầu cho khoảng hở 120-1600mm) port 1:1 từ STS.html |
| `src/graphics/sts/TandemCompanionContainerHelper.js` | 176 | Dựng Container làn 2 cho ngáng Tandem STS đồng khớp đúng kích cỡ 20/40/45ft & model GLB ISO chuẩn hàng hải (0 hộp thô) |
| `src/graphics/StsSpreaderIsoBuilder.js` | 74 | Adapter tương thích ngược createIsoStsSpreader() gọi trực tiếp vào StsSuiteAssembler 1:1 (đủ 6 dòng thiết bị từ STS.html, dọn sạch VRAM) |
| `src/graphics/StudioLightingRig.js` | 248 | Tạo bản đồ phản chiếu IBL phòng đèn hộp Softbox (RoomEnvironment) và bộ điều chỉnh độ nét Dynamic DPR thích ứng giữ 60 FPS |
| `src/graphics/SurfaceConformalDecal.js` | 247 | Khóa bề mặt 0mm bay (cấm đè cửa sau & IoT Bay L1, dán trực tiếp thân trụ 24×8 & chỏm cầu 12×12 ISO Tank — né vòng inox & gỡ tấm đen!) |
| `src/graphics/SuspensionBellowsAndLeafRig.js` | 180 | Tách sạch hình học Khung nhún (chassisSprungGroup) vs Trục bánh (wheelsAxlesGroup Y=0), dựng Bầu hơi cao su nén/phồng thực tế + Giảm chấn + Nhíp lá (SKELETON... |
| `src/graphics/TechGridFloor.js` | 215 | Vẽ mặt sàn lưới kỹ thuật fwidth (hạ <= 0.10 ở 3D thực tế tôn vinh bê tông cảng PBR, hiện rõ 0.64 ở Light Blueprint / 2D CAD / Thước đo) kèm lớp bóng tiếp xúc... |
| `src/graphics/TightFocusShadowAndGtaoRig.js` | 237 | Đổ bóng Mặt trời 2048x2048 bám sát cụm thực thể hoạt động (26-32m) kèm Texel-Snapping & GTAO chống rỗ/chống vòng banding/chống bóng ma 30Hz |
| `src/graphics/TrailerFenderAndFlushBolsterAligner.js` | 234 | Nong vòm chắn bùn ôm ngoài lốp >= 32mm (0mm cấn lốp khi nhún 0..45t) & chỉnh mặt trên dầm bolster rơ-moóc khít phẳng 0.0mm dưới đáy Container |
| `src/graphics/TrailerSuspensionVisualRig.js` | 241 | Tách Hierarchy 3D rơ-moóc (wheelsAxlesGroup bám cứng Y=0 vs chassisSprungGroup nhún 3-DOF), chuẩn hóa lốp đôi, bầu hơi/nhíp thật, khóa gù 0.0mm & truyền tải... |
| `src/graphics/TrailerTipperRig.js` | 237 | Dỡ bỏ khung ben & ti ben đóng băng trên 07_container_tipper_40ft.glb, dựng Cụm Khung Ben + Ti Ben Thủy Lực 4 Đốt xoay thật 0°↔45° (0 mm xuyên container) |
| `src/graphics/TrailerTwistlockPlacementHelper.js` | 186 | Helper 3D ẩn triệt để 100% gù tĩnh đúc sẵn trên đủ 17 GLB rơ-moóc & đặt 4 cụm gù hoạt động khóa 0mm vào lỗ Corner Casting (cấm Raycast tụt xuống cản đèn hậu) |
| `src/graphics/TrailerTwistlockVisuals.js` | 201 | Bộ điều phối 3D Gù Twistlock ISO 1161 âm phẳng mặt sàn bolster (0mm hộp nhô, hàn chết vào Trailer_Chassis_Sprung, xoay 90° & âm thanh CC0) |
| `src/graphics/TransportRigBuilder.js` | 243 | Dựng tổ hợp Đầu kéo + Rơ-moóc 3D chuẩn SI (+Z→+X), ẩn gù tĩnh trùng lặp & Raycast khóa gù lên bolster, tự ẩn đà kê gỗ khi bật moóc |
| `src/graphics/TransportRigLoader.js` | 125 | Bộ nạp Lazy-Load Meshopt & cache LRU an toàn (không dispose nhầm GPU buffer dùng chung của prototype khi đổi xe) kèm dọn sạch VRAM triệt để |
| `src/graphics/VehicleCargoAssetLoader.js` | 88 | Nạp bất đồng bộ mô hình xe khách trung tính (/assets/models/bus.obj) và khớp khít 100% hộp bao SI (L×H×W, tâm [0,0,0]) khớp tuyệt đối Rapier Collider |
| `src/graphics/VehicleWheelNormalizer.js` | 136 | Chuẩn hóa đồng đều đường kính & độ tròn 1:1 (không bóp méo ô-van) cho toàn bộ cụm bánh xe rơ-moóc quanh tâm trục, luôn bám mặt sàn Y=0.000m |
| `src/graphics/vfx/InstancedImpactSmokeAndSparksPool.js` | 191 | Zero-GC 2-draw-call instanced VFX pool (volumetric FBM dust/smoke plumes + HDR bouncing Selective-Bloom sparks) |
| `src/graphics/vfx/VolumetricDustShaderMaterial.js` | 105 | Procedural 256x256 2x2 FBM volumetric dust/smoke sprite atlas and billboard shader material (Zero-GC shared cache) |
| `src/graphics/WheelAssemblyIslandExtractor.js` | 242 | Extract intact coaxial wheel assemblies (tire+rim+hub+lugs) from dequantized GLBs before mesh slicing |
| `src/i18n/cargo_labels.js` | 48 |  |
| `src/i18n/cms_keys.js` | 183 | Bộ từ điển song ngữ VI/EN chuyên biệt cho hệ thống CMS Enterprise Command Center |
| `src/i18n/contact_keys.js` | 73 | Bộ từ điển song ngữ VI/EN chuẩn công nghiệp cho hộp thoại Hỗ trợ kỹ thuật & Góp ý |
| `src/i18n/index.js` | 145 |  |
| `src/i18n/keys.js` | 624 |  ⚠️>300 |
| `src/i18n/sim_ui_phrases.js` | 205 | Bảng từ điển bổ sung & chuyển đổi badge động song ngữ Việt–Anh cho mô phỏng 3D và bảng thiết bị |
| `src/i18n/trial_cms_keys.js` | 49 | Từ điển song ngữ VI/EN cho 24h Trial Banner, Modal hết hạn Pro và Dynamic CMS Feature Locks |
| `src/main.js` | 84 |  |
| `src/rigging/AsymmetricBeamCutTorqueSync.js` | 121 | Truyền tải trọng dây xích treo thật & giảm chấn cuộn tự nhiên cho ngáng chữ H (Rapier3D & XPBD) khi cắt lệch bên hông |
| `src/rigging/BreakableJointFracture.js` | 186 | Gắn các chi tiết dễ gãy (fragile) vào kiện hàng bằng Breakable FixedJoint trong Rapier3D để tự ngắt văng nảy va chạm lẫn nhau khi vượt F_break, kèm móp lưới... |
| `src/rigging/BrokenCableSegmentCCD.js` | 224 | Bộ giải va chạm liên tục (Node + Segment Midpoint CCD) hỗ trợ cả OBB hộp lẫn Hình Trụ (Bồn áp lực/Ống thép) với biên radius+0.03m, Post-Solve Surface Guard,... |
| `src/rigging/BrokenCableWhipXPBD.js` | 245 | Mô phỏng XPBD sóng quật, thu hồi năng lượng đàn hồi và va chạm Node+Segment CCD kèm nảy đàn hồi (e=0.28), ma sát trượt (mu=0.45) & ngủ chống rung cho cáp đứt |
| `src/rigging/CableAndGearBearingCrushSync.js` | 211 | Tính áp suất ép mép cáp p_edge = /F_bearing//(d·L), xét tấm lót góc & σy để móp mép cục bộ lưới OOG/Container và neo khít P_kink (0.0mm xuyên) |
| `src/rigging/CableArcLengthGuard.js` | 190 | Khóa bất biến chiều dài cung dây cáp (cấm giãn >1.012*L0, cấm co rút <0.985*L0, giữ dây chùng trong mặt phẳng trọng lực (0,-1,0) với lateralBulge <= 4% L0 &... |
| `src/rigging/CableDynamicsXPBD.js` | 248 | Bộ giải động lực học cáp/xích XPBD chịu kéo, võng catenary mượt (không xoắn sóng wire), tự va chạm & đứt thu hồi đàn hồi |
| `src/rigging/CableMaterialBehavior.js` | 121 | Hành vi vật liệu XPBD (uốn cáp/xích/vải, lực cản gió ½ρCdAv²) và trạng thái bật giật hồi đàn hồi (whipPhase) khi đứt cáp |
| `src/rigging/CableSurfaceWrapSolver.js` | 152 | Quấn đường cáp 4 nhánh quanh vỏ kiện hàng đặc biệt (Biến áp, Bồn, Xe) chống đâm xuyên thân kim loại, tính lực ép hướng tâm 2T*sin(theta/2) và tác dụng mô-men... |
| `src/rigging/CableTelemetryMapper.js` | 166 | Chuẩn hóa dữ liệu telemetry từng nhánh cáp theo node.id/node.name cây phân cấp và công thức góc ngang [0°..90°] |
| `src/rigging/CargoPhysicsProfileRegistry.js` | 224 | Hồ sơ hình học & va chạm chuẩn cho toàn bộ 16+ loại hàng (chiều cao thực trueTopY gồm cổ bồn/sứ/radar/OOG, vị trí đà kê dunnage đúng trục chịu lực & danh sác... |
| `src/rigging/CargoShapeColliderFactory.js` | 135 | Vật lý lăn thật trên mặt dốc 0-5° cho kiện trụ tròn (ống thép, cuộn thép, bồn áp lực) và đỡ/nghiêng bập bênh/lún đà kê gỗ trên nền đất yếu |
| `src/rigging/CascadeSnapAndSwingDynamics.js` | 114 | Động lực học đứt cáp lệch tâm (mô-men chúi τ = r × mg quanh CoG thực), năng lượng đàn hồi U = T²L₀/(2EA) & đứt cáp dây chuyền |
| `src/rigging/ChainNormalStabilityAndInterlock.js` | 123 | Giữ chuẩn pháp tuyến đầu dây xích ổn định theo thời gian (0°/90° không lật chiều), cung cấp lực căng tự trọng tối thiểu giữ ma ní thẳng dây khi nguyên vẹn &... |
| `src/rigging/CollisionMaterialSolver.js` | 231 | Bộ giải va chạm liên tục (CCD), ma sát cặp vật liệu, độ nảy theo khối lượng và chống xuyên giữa các sợi cáp/xích |
| `src/rigging/CompoundColliders.js` | 219 | Bộ collider hợp chất (sub-OBB + Convex vertices), lọc thô AABB và va chạm tinh SAT/CCD chống xuyên tuyệt đối |
| `src/rigging/constraints/CornerProtectorModel.js` | 51 |  |
| `src/rigging/constraints/HardwareConstraint.js` | 236 |  |
| `src/rigging/constraints/UnilateralCableConstraint.js` | 151 |  |
| `src/rigging/CraneTippingAndCollision.js` | 169 | Vật lý cẩu 3D thực tế: tính góc nhấc chân chống/lật cẩu khi quá tải biểu đồ (>100%), chặn va chạm thân cẩu/cabin với kiện hàng (cấm cắt xuyên buồng lái) và q... |
| `src/rigging/DemoRiggingCoherenceAudit.js` | 75 | Bộ đo định lượng sai số tách khớp không gian thế giới (mm) của chuỗi Tai cẩu -> Ma ní -> Bẹn/Xích -> Cáp (tách giữ DemoRiggingCoherenceSync <= 210L) |
| `src/rigging/DemoRiggingCoherenceSync.js` | 245 | Đồng bộ khóa khít 0.0mm cuối khung hình chuỗi [Tai cẩu -> Ma ní 1-DOF -> Bẹn/Mắt cáp -> Thân Cáp -> Móc/Dầm] trước render ở cả Thường & Demo (0 cấp phát rác) |
| `src/rigging/destruction/BulkOrganicFlowMesh.js` | 216 | Hệ hàng rời Bulk/Vent v9.9 6-DOF chuẩn trọng lực: (1) InteriorBulkGrainMesh luôn trượt về đáy trọng lực thật uDown (0 dính trần khi lật 90°) + (2) ExteriorBu... |
| `src/rigging/destruction/ContainerDoorBurstPhysics.js` | 240 | Vật lý bung 2 cánh cửa Container ISO v7.7 khóa cứng điều kiện chạm sàn (cấm bung trên không >0.08m, ngưỡng Ek>=120kJ & rơi>=0.8m, khóa kẹt cánh dưới khi lật... |
| `src/rigging/destruction/ContainerInteriorCargoSpill.js` | 211 | Điều phối hàng hóa ruột Container 3D v7.5.2 (Khô/Lạnh: 40% thùng carton lật nghiêng 90° tự nhiên + OBB chống lún + Hard Sleep; Reefer chừa 0.80m đầu máy lạnh... |
| `src/rigging/destruction/ContainerInteriorSpillGeo.js` | 210 | Tạo hình học & vật liệu PBR siêu nhẹ cho hàng hóa ruột Container Khô/Lạnh (Thùng các-tông kraft băng keo + tem mũi tên, khoang lạnh Reefer chừa 0.80m đầu máy... |
| `src/rigging/destruction/CrateShatterGeometryHelper.js` | 138 | Hình học phá hủy theo luật "Cái Bát Vỡ" v7.6: giữ nguyên 100% vật liệu gỗ + chụp nóc trắng + đai cam gốc, chỉ khuyết đúng góc va chạm, để lộ lõi kết cấu công... |
| `src/rigging/destruction/DestructibleCrateAssembler.js` | 151 | Lắp ghép thùng gỗ đa mảnh khít 0mm (bottom_skid_pallet, left/right_hull_half, top_lid_panels, steel_straps, inner_machinery_core) & tách vỡ theo contactPoint... |
| `src/rigging/destruction/DoorClearanceAndCrushedSpillHelper.js` | 228 | Kiểm tra hướng cửa hướng xuống chịu trọng lực, đo kẹt cửa chạm sàn vs mở thông kéo lên để đổ hàng & làm móp hộp trong ruột công |
| `src/rigging/destruction/HollowShellCollisionGuard.js` | 138 | Bộ va chạm Vách Đặc 5 Mặt cho vỏ hộp rỗng (Open Top 4 thành thép + sàn đáy, Flat Rack sàn + 2 vách đầu) đảm bảo 0mm vật thể/mảnh vỡ cắt xuyên tường thép (Saf... |
| `src/rigging/destruction/index.js` | 5 | Export thống nhất 3 bộ vật lý phá hủy có cấu trúc SafeLift3D v7.3B |
| `src/rigging/destruction/OpenTopRoofBreachPhysics.js` | 228 | Vật lý phá hủy chuyên biệt Open Top (bảo toàn 100% vỏ thép xanh 0 biến mất + Vách Đặc 4 mặt 0mm lốp xuyên thành + bung bạt/kèo theo động năng) & ISO Tank (xì... |
| `src/rigging/destruction/RigidDebrisCollisionAndSleep.js` | 195 | Bộ giải va chạm OBB chống lún sàn (extY = /R10/hx+/R11/hy+/R12/hz), tách xuyên cặp đôi 3 lượt/frame, khóa va chạm khối tĩnh (Flat Rack/Container), lật mặt 90... |
| `src/rigging/destruction/SlingRuptureDebrisFx.js` | 162 | Vật lý văng 2 nửa mắt xích hàn gãy (6-DOF nảy sàn e=0.35, mu=0.50), chùm tia lửa, đầu cáp thép 6 tao tòe hoa & tưa sợi cáp vải khi đứt cáp (SafeLift3D v7.3B) |
| `src/rigging/destruction/StructuredDestructionCoordinator.js` | 166 | Điều phối phá hủy v7.6 theo động năng thực Ek = 0.5*m*v² (Xích văng mắt + Cửa/Hàng tỷ lệ động năng + Vỡ "Cái Bát Vỡ" + OpenTop 4 vách đặc + Bảo vệ sống còn 0... |
| `src/rigging/destruction/WoodenCrateShatterPhysics.js` | 198 | Vật lý phá hủy thùng gỗ v8.0 theo xung lực Rapier3D thật (v_impact >= 2.2 m/s hoặc lực đè >= 35 kN tại contactPoint/contactNormal): tách đôi left_hull_half &... |
| `src/rigging/DynamicMeshDentingEngine.js` | 141 | Động cơ biến dạng móp tôn cục bộ theo σy (dent_*), trầy sơn vertexColors, dán 3D Impact Decal nứt sàn, phát âm thanh CC0 & khôi phục 100% khi Reset (SafeLift... |
| `src/rigging/DynamicRuptureHandler.js` | 248 | Xử lý đứt cáp quá tải (T >= MBL) hoặc cắt cáp thủ công trong chế độ Unified Physics: ngắt ràng buộc lực khỏi TwoWayCableCoupler để Rigid Body rơi/lật 6-DOF t... |
| `src/rigging/ElasticFourPointSolver.js` | 133 | Giải phân bố lực đàn hồi 4 điểm dựa trên độ cứng kéo dọc trục cáp (EA) và độ cứng xoắn Saint-Venant của dầm (GJ) |
| `src/rigging/FlatRackLashingPhysics.js` | 247 | Dựng dây chằng Flat Rack ôm khít kiện hàng & neo đúng vào lỗ móc (lashing pocket) vật lý trên dầm biên Base_Frame, mô phỏng đứt tuần tự theo vật lý. |
| `src/rigging/FlatRackLashingPocketLocator.js` | 170 | Định vị lỗ móc chằng buộc (lashing pockets) vật lý màu đen trên dầm biên Base_Frame Flat Rack để neo dây lashing khớp thực tế theo chiều dài kiện OOG |
| `src/rigging/FourPointLiftReference.js` | 137 | Thuật toán chia tải 4 nhánh kết hợp độ mềm xoắn dầm Saint-Venant (GJ) + độ giãn trục cáp (EA) |
| `src/rigging/FractureDebrisPhysics.js` | 235 | Quản lý vật lý phá hủy chi tiết 3D thực tế: gãy rời rơi nảy trọng trường 6-DOF, móp biến dạng vỏ mỏng, điểm nóng ứng suất 3D, giải phóng vỏ va chạm & phục hồ... |
| `src/rigging/GearOnCargoSolidRestSolver.js` | 147 | Khóa chặn xuyên 0.0mm giữa Ngáng/Dầm (Modular/Spreader/H-Beam), Cụm Móc cẩu & Ma ní với nóc hàng OOG / Container / Thành xe khi hạ thấp hoặc va lắc |
| `src/rigging/HardwareBearingTracker.js` | 64 | Truy vết vị trí dây tựa thực tế trên ma ní (Pin vs Bow) và góc tải lệch bên (side-loading angle) theo quy tắc tham khảo |
| `src/rigging/HeavyDropChassisShockSolver.js` | 126 | Bộ giải xung chấn rơi nặng lên sàn rơ-moóc (chạm gối cao su bump-stop, rung đầu kéo, móp sàn & cắt chốt Kingpin 125 kN) và kéo bênh kẹt gù lệch góc theo khối... |
| `src/rigging/HierarchicalNaming.js` | 177 | Thuật toán đệ quy đặt tên cáp & phụ kiện theo Cây Phân Cấp (LP1 -> LP11, LP12 -> LP111...) truy xuất nguồn gốc lực |
| `src/rigging/HStyleLiftingBeam.js` | 190 | Cấu tạo 3D và thông số khớp nối H-Style Lifting Beam (tùy chọn trên Direct Hook/2-Cáp và dưới 4-Cáp/Twistlock) |
| `src/rigging/ImpactDestructionFX.js` | 74 | Hệ thống phá hủy & va đập chuẩn Unreal/BeamNG: tính Hư Hại % theo động năng rơi 0.5*m*v^2, tia lửa kim loại & bụi bê tông InstancedMesh zero-GC, đứt dây chằn... |
| `src/rigging/index.js` | 98 | Điểm xuất tập trung (barrel export) các module hình học, đồng bộ cơ khí và vật lý dây treo dưới móc |
| `src/rigging/InextensibleCableGuard.js` | 170 | Bộ bảo vệ chiều dài bất biến cho cáp/xích (cấm tuyệt đối giãn dây thun >1.015*L0: kẹp trần tọa độ móc/dầm khi bị ghìm gù moóc LOCKED 90° hoặc kích nổ đứt MBL... |
| `src/rigging/LoadPathGravity.js` | 163 | Kết nối đường tải trọng lực (rơi tự do g=-9.81 khi mất cáp), mô-men lật τ=r×mg trên mặt đỡ và võng uốn dầm Euler-Bernoulli |
| `src/rigging/MechanicalBearingAndJitterGuard.js` | 241 | Vòng trễ Hysteresis & giảm chấn tới hạn khớp bản lề ma ní 1-DOF, nội suy trơn Slack-Taut, Khung Bishop chống lật 180° & ngủ vi mô <0.8mm |
| `src/rigging/NormalHoistPhysicsSync.js` | 71 | Đồng bộ ma sát Khô/Mưa ướt (MaterialFrictionMatrix) và lực ghìm dây mồi Tagline đơn phương vào vòng lặp kéo/hạ thường normal_hoist |
| `src/rigging/PartContactDetector.js` | 194 | Phát hiện va chạm 3D thực thời giữa từng sợi dây cáp đang căng, dầm ngáng và mặt sàn lên từng bộ phận nhô ra dễ tổn thương của kiện hàng (tính lực ép tiếp xú... |
| `src/rigging/PhysicsContractLoader.js` | 46 | Nạp tĩnh Hợp đồng Vật lý đã nướng offline (src/content/physics_contracts/*.json) ở runtime & chuyển sang Compound Colliders Rapier3D kèm Collision Groups |
| `src/rigging/PretensionSolver.js` | 299 | Giải cao độ móc cẩu và dầm ngáng tại trạng thái Nhớm Cáp (kiện chạm đất, toàn bộ cáp căng đúng chiều dài thực) ⚠️>250 |
| `src/rigging/RealHitchAndGear3D.js` | 159 | Dựng khối 3D thật trong cảnh cho Pa-lăng xích, Miếng lót góc, vòng quấn Choker/Basket & tính lực ghìm Tagline đơn phương thật + Waypoint HookTarget (SafeLift... |
| `src/rigging/ReplayRecorder.js` | 302 | Ghi và phát lại toàn bộ trạng thái mô phỏng (Hook, Ngáng dầm, Kiện, Cáp đứt/chùng, Lashing/OOG rơi, Cẩu) tối đa 60 giây. ⚠️>300 |
| `src/rigging/riggingConstants.js` | 69 | src/rigging/riggingConstants.js |
| `src/rigging/RiggingPhysicsSolver.js` | 700 | src/rigging/RiggingPhysicsSolver.js ⚠️>300 |
| `src/rigging/riggingUIStore.js` | 100 | src/rigging/riggingUIStore.js |
| `src/rigging/RigidInertialDynamics.js` | 223 | Động lực học vật rắn lệch tâm (Steiner-Huygens Inertia Tensor), mô-men xoắn/nghiêng khi cẩu và rơi tự do 9.81 m/s² |
| `src/rigging/RuptureTelemetryCalculator.js` | 131 | Tính khoảng sáng gầm theo 8 góc xoay thật, tải móc thực khi hàng chạm sàn/đứt cáp và khóa cứng trạng thái NGUY HIỂM khi có bất kỳ sợi cáp nào đứt |
| `src/rigging/ShackleHingeKinematicsSolver.js` | 151 | Bộ giải động học bản lề 1-DOF Pin-in-Padeye cho Ma ní (khe hở chốt-lỗ <= 2mm, rũ gục theo trọng lực tỳ đế tai cẩu khi T=0, xoay thẳng tắp phương cáp khi T>0... |
| `src/rigging/SlackCatenaryArc.js` | 86 | Tính đường cong võng trọng lực (0,-1,0) bảo toàn 100% chiều dài cung [0.988..1.012]*L0, chống phình ngang quá 4% L0 (anti-balloon) & chống đâm vỏ hàng |
| `src/rigging/SlingPerfHelper.js` | 191 | Tái sử dụng biến toán học scratch và bộ đệm nghỉ XPBD để giảm giật lag vòng lặp cáp 3D |
| `src/rigging/SlingStaticDrawCache.js` | 134 | Bộ nhớ đệm hình học cho cả cáp căng lẫn cáp chùng đã nằm yên trên sàn (zero-alloc, tránh tính lại hàng trăm ma trận mắt xích mỗi khung hình) |
| `src/rigging/SolidCollisionGuard.js` | 142 | Bộ giáp chống xuyên vật rắn 6-DOF (chiếu từng đỉnh đáy lên mặt dốc đúng dấu -tan(slope) + yaw, chống dầm ngáng xuyên đỉnh thực/chi tiết nhô/OOG và tạo độ nảy... |
| `src/rigging/StsLandingPinAndSlackController.js` | 188 | Điều khiển Over-Travel Slack-Off (0..5cm), Backlash (+2.5cm), Khóa liên động Landing Pin (LED Vàng/Xanh/Đỏ) & truyền tải 9.5–12.2t ngáng STS xuống rơ-moóc ch... |
| `src/rigging/StsSpreaderRealism.js` | 190 | Chuẩn hóa kích thước ISO 668/1161, hệ cáp tời 8 nhánh và cơ học nâng hạ thực tế cho Ngáng cẩu Container STS |
| `src/rigging/StsTransformAuthority.js` | 189 | Một quyền ghi Transform duy nhất cho ngáng STS Direct/OHF (diệt xung đột đa bộ ghi & gắn nhãn ràng buộc ảo twistlock nội bộ) |
| `src/rigging/StsUnifiedPhysicsAdapter.js` | 224 | Bộ thích ứng vật lý STS (Gắp trực tiếp 0.000m, Khung quá khổ OHF +2.438m tĩnh không 2.00m, Đấu cáp 4 nhánh & khóa chống xuyên nóc) |
| `src/rigging/TrailerLiveSupportSync.js` | 106 | Đồng bộ 1-lần/frame lực tựa & độ nhún sống giữa Container ↔ Mặt tựa rơ-moóc (chốt chống pogo, không trễ frame) |
| `src/rigging/TransportImpactDestruction.js` | 166 | Hệ thống móp vỏ biến dạng lưới thật, trầy sơn, tia lửa/bụi bê tông, decal nứt sàn, rung camera & phục hồi 100% khi Reset cho Đầu kéo & Rơ-moóc (SafeLift3D v5.3) |
| `src/rigging/TransportMultibodyPhysics.js` | 231 | Cầu nối Vật lý Đa vật thể AAA 1 Thế giới Rapier3D CCD (Khớp Kingpin 0mm tách rời, Hard Floor Guard minY>=0, Bứt gãy Kingpin 125kN & Móp hư hỏng khi rơi) |
| `src/rigging/TrueMeshSurfaceContact.js` | 230 | Bộ giải tiếp xúc bề mặt 3D thực (0mm khe hở, không xuyên thủng) cho cáp và xích ôm sát kiện hàng 3D |
| `src/rigging/TwistlockJointConstraintBuilder.js` | 231 | Bộ dựng khớp nối Twistlock đúng bậc tự do (P4: 3-4 gù = 1 fixed, 2 gù cạnh = 1 revolute, 1 gù = 1 spherical, 0mm sai số neo, cấm chốt khi hở > 25mm) & phân t... |
| `src/rigging/TwoWayCableCoupler.js` | 249 | Khớp nối dây không giãn (Hard Unilateral RopeJoint Rapier3D) có vùng trễ Hysteresis chống nhấp nháy căng/chùng, lọc thông thấp EMA xóa quá tải ảo khi nâng/hạ... |
| `src/rigging/UnifiedCableSync.js` | 241 | Đồng bộ 1:1 chiều dài L0, tọa độ neo localAnchorA/B từ phy.cables sang Rapier3D RopeJoint (khắc phục ngược upper_0/upper_1) và đẩy ngược vị trí dây căng/chùn... |
| `src/rigging/UnifiedEnvironmentSync.js` | 144 | Đồng bộ môi trường thực tế (đà gỗ kê, nền dốc, gió bão/mưa và va chạm gãy chi tiết) vào Rapier3D để hệ thống vận hành như 1 bộ máy vật lý duy nhất |
| `src/rigging/UnifiedHandoverController.js` | 166 | Bộ điều phối Seamless Hybrid Handover phân tách trạng thái normal_hoist (Kéo/Hạ chuẩn xác, warm-sync Rapier3D) và dynamic_event (bàn giao 1:1 < 1mm sang Rapi... |
| `src/rigging/UnifiedHoistProfile.js` | 143 | Quy chuẩn tốc độ nâng/hạ theo tải trọng, khóa trần hành trình tời thực tế (maxCargoClearance = 18 m) và chống giật bắn cho mọi phương án cáp & STS Spreader |
| `src/rigging/UnifiedOogAndBeamSync.js` | 234 | Trích xuất cấu hình Flat Rack + OOG và đa dầm ngáng (kể cả Basket Spreader 2 thanh) từ Three.js, đồng bộ ngược chính xác world -> local cho flatRackOogCargo... |
| `src/rigging/UnifiedPhysicsRuntime.js` | 243 | Điều phối viên Seamless Hybrid Handover cho ⚡ Vật lý 3D: giữ Kéo/Hạ bình thường êm tuyệt đối (normal_hoist, warm-sync Rapier3D sẵn trong RAM) và bàn giao 1:1... |
| `src/rigging/UnifiedShackleSync.js` | 129 | Khóa chặt tọa độ mọi ma ní (jointLinks & hwMeshes) vào đúng lỗ tai cẩu Lifting Points (Pad-Eyes) chuẩn ISO của Ngáng STS mới & Cargo, triệt tiêu 100% ma ní bay |
| `src/rigging/UniversalSolidColliderSync.js` | 189 | Đồng bộ 1:1 Compound Collider đa vật thể trong CÙNG 1 thế giới Rapier3D (H-Beam 3 thanh, Flat Rack U-frame + OOG, STS/OHF/Modular/Basket, Trailer/Tractor A/B... |
| `src/rigging/WebbingSlingMeshBuilder.js` | 242 | Dựng lưới 3D liền mạch cho cáp bẹ dẹt 2 lớp (Webbing Sling), đầu khuyên thuôn bọc bạt chống mài mòn, chỉ may chữ X/zig-zag và tem xanh/trắng |
| `src/saas/access.js` | 64 |  |
| `src/saas/account_privacy_delete.js` | 75 | Cho phép người dùng tự xóa toàn bộ dữ liệu nâng hạ & tài khoản Firebase Auth (tuân thủ dữ liệu cá nhân PRODUCTION) |
| `src/saas/admin_catalog_audit_panels.js` | 90 | Dựng giao diện phân hệ Catalog thiết bị 3 cột, Nhật ký Kiểm toán Diff và Modal chi tiết người dùng |
| `src/saas/admin_cms.css` | 170 | Giao diện CSS chuẩn Enterprise Command Center cho CMS Quản trị (/admin) |
| `src/saas/admin_dashboard.js` | 298 |  ⚠️>250 |
| `src/saas/admin_feature_locks_panel.js` | 51 | Giao diện tab "Feature & 3D Asset Matrix" trong /admin để Admin bật/khóa/bảo trì 3 trạng thái tức thì |
| `src/saas/admin_helpers.js` | 197 | Các hằng số cấu hình và hàm thuần tính KPI, lọc đa chiều, công tắc module, mẫu Catalog và xuất CSV cho CMS |
| `src/saas/admin_panels.js` | 160 | Các hàm dựng HTML giao diện Enterprise Command Center và đọc dữ liệu form cho bảng quản trị CMS |
| `src/saas/admin_tier_matrix_panel.js` | 213 | Giao diện tab "Plan & Entitlement Matrix" chuẩn Enterprise trong /admin cho phép Admin chỉnh trực tiếp hạn mức số lượng, quyền tính năng của 4 gói (Free / Tr... |
| `src/saas/app_check_config.js` | 15 |  |
| `src/saas/auth_rate_limit.js` | 92 | Kiểm soát giới hạn tốc độ thử đăng nhập và chuẩn hóa thông báo lỗi xác thực (VI/EN) |
| `src/saas/auth_screen.js` | 238 |  |
| `src/saas/branding.js` | 50 |  |
| `src/saas/catalog_client.js` | 87 |  |
| `src/saas/cms_data.js` | 247 |  |
| `src/saas/contact_dialog.js` | 267 | Hộp thoại Liên hệ & Góp ý kỹ thuật chuẩn Enterprise với khóa trượt xác nhận hành vi chống bot ⚠️>250 |
| `src/saas/custom_cargo_data.js` | 104 | CRUD đọc/lưu/nhân bản/xóa kiện hàng 3D tự tạo trong Firestore users/{uid}/customCargos/{slot} qua bộ giáp prepareFirestorePayload |
| `src/saas/deployment_environment.js` | 22 |  |
| `src/saas/dialog_accessibility.js` | 45 |  |
| `src/saas/enterprise_inspection_ui.js` | 63 | Giao diện xuất Báo cáo Kế hoạch Kiểm định Kho Dụng cụ B2B (PDF A4 & CSV/Excel) và tóm tắt tỷ lệ tuân thủ thiết bị trong Workspace |
| `src/saas/equipment_3d_bridge.js` | 99 | Ánh xạ 1 chạm thiết bị trong Kho Dụng Cụ cá nhân (Cáp/Xích/Cáp vải, Ma ní/Tăng đơ, Dầm ngáng) lên thông số 3D hiện tại và đánh giá hạn kiểm định an toàn |
| `src/saas/feature_access_ui.js` | 266 |  ⚠️>250 |
| `src/saas/feature_locks_cms.js` | 114 | Danh mục Asset 3D & Tính năng CMS, đồng bộ realtime system_config/feature_locks với 3 trạng thái Active / Tier Locked / Under Upgrade |
| `src/saas/feedback.js` | 194 | Giải mã động địa chỉ nhận góp ý và xác thực hành vi thao tác chống bot/spam đa lớp |
| `src/saas/firebase.js` | 95 |  |
| `src/saas/firebase_data.js` | 118 |  |
| `src/saas/gmail_gate_and_visits.js` | 216 | Cổng kiểm tra tài khoản Gmail xác thực khi vào Xưởng 3D chính & Bộ đếm lượt truy cập ẩn danh Zero-PII |
| `src/saas/i18n.js` | 16 | Định dạng khóa ngôn ngữ SaaS và hộp thoại góp ý theo ngôn ngữ hiện tại |
| `src/saas/plan_snapshot.js` | 173 | Chuẩn hóa dữ liệu thiết bị và đóng gói/giải mã/di trú snapshot phương án nâng hạ |
| `src/saas/runtime_flags.js` | 63 |  |
| `src/saas/saas.css` | 297 | saas-root[hidden] { display: none !important; } ⚠️>250 |
| `src/saas/session.js` | 298 |  ⚠️>250 |
| `src/saas/session_entitlements_bridge.js` | 107 | Cầu nối đồng bộ Ma trận Gói Dịch vụ realtime (system_config/tier_entitlements) vào phiên làm việc 3D và xử lý tuyến xem trước chỉ đọc /share/:id không cần đă... |
| `src/saas/session_ui_bindings.js` | 168 | Gắn kết giao diện header, widget tài khoản, banner bảo trì và hộp thoại liên hệ SaaS |
| `src/saas/shared_plan_service.js` | 109 | Tạo, thu hồi và mở đường dẫn Chia Sẻ Xem Trước 3D Chỉ Đọc (/share/:id) trên Firestore sharedPlans/{shareId}, lọc sạch PII và hỗ trợ tạo bản sao chỉnh sửa |
| `src/saas/telemetry_usage.js` | 143 |  |
| `src/saas/tier_entitlements.js` | 212 | Nguồn chân lý duy nhất định nghĩa, chuẩn hóa, đồng bộ realtime (system_config/tier_entitlements) và đánh giá chi tiết hạn mức + quyền tính năng cho 4 gói (Fr... |
| `src/saas/trial_access.js` | 139 | Quản lý dùng thử Pro 24h, dấu vân tay thiết bị chống lạm dụng nhiều Gmail và hàm hasProAccess(user) |
| `src/saas/trial_banner.js` | 160 | Hiển thị thanh đếm ngược 24h Pro Trial (HH:MM:SS + progress bar) và modal thông báo khi hết hạn về Free |
| `src/saas/viewport_watermark.js` | 64 | Lớp phủ SVG pattern chéo bán trong suốt + dòng ký tên góc dưới-phải tinh tế (pointer-events: none) bảo vệ viewport 3D |
| `src/saas/workspace_dashboard.js` | 293 |  ⚠️>250 |
| `src/saas/workspace_data.js` | 228 |  |
| `src/saas/workspace_platform_ext.js` | 71 | Mở rộng Workspace SaaS cho Tab Kiện Hàng 3D Tự Tạo (3D Cargo Composer), Lắp Dụng Cụ 1 Chạm, Kho CAD IndexedDB và Chia Sẻ Link 3D |
| `src/saas/workspace_views.js` | 196 | Các hàm dựng HTML, hộp thoại chọn phụ trợ và di trú dữ liệu rig cũ cho Workspace SaaS |
| `src/seo/geo_structured_data.js` | 97 | Nguồn chân lý Schema.org JSON-LD @graph (SoftwareApplication + Person Lê Việt Phương 14 năm Cái Mép + FAQPage) & bộ kiểm định GEO/Zero-PII |
| `src/seo/landing.css` | 228 | Giao diện công nghiệp tràn màn hình Edge-to-Edge (<0.5s) cho Trang chủ, Công cụ miễn phí và Thư viện Mẫu |
| `src/seo/mini_tools_engine.js` | 228 | Cầu nối hàm thuần giữa 4 công cụ tính nhanh công khai và lõi tiêu chuẩn [LOCKED] (slingAngle, wireRope, chain, syntheticSling, GroundPressureEngine) + sinh đ... 🔒 |
| `src/seo/mini_tools_ui.js` | 134 | Gắn tương tác thời gian thực không cần đăng nhập cho 4 trang công cụ SEO song ngữ EN/VI và nút mở thẳng sang Xưởng 3D |
| `src/seo/public_visit_badge.js` | 60 | Hiển thị & cập nhật bộ đếm lượt truy cập ẩn danh Zero-PII (/api/visits + local fallback) trên toàn bộ 14 trang công khai |
| `src/seo/sample_gallery_data.js` | 90 | Danh mục 8 phương án nâng hạ 3D Dưới Móc Cẩu (Below-the-Hook) công khai song ngữ EN/VI + đường dẫn mở trực tiếp /app/ |
| `src/seo/url_launch_apply.js` | 209 | Áp dụng đầy đủ tham số mở chạy thử 3D từ Cẩm nang 2D/3D, Thư viện mẫu & Công cụ tính vào state khởi động Xưởng 3D (đủ 35 mã ISO + OOG + 8 Hàng Dự Án) |
| `src/shared/events.js` | 31 |  |
| `src/shared/index.js` | 1 |  |
| `src/sim/audio.js` | 663 |  ⚠️>300 |
| `src/sim/cargo.js` | 6 |  🔒 |
| `src/sim/cargo/containers_iso.js` | 1456 |  ⚠️>300 |
| `src/sim/cargo/meshes/BeamCatalogAndMass.js` | 193 | Danh mục thanh dầm, cấu hình nhịp LP, đường kính ống, tự động khớp chiều dài dầm ngáng và từ điển dự phòng cho bộ ngáng |
| `src/sim/cargo/meshes/BeamHardwareDressing.js` | 73 | Dựng phụ kiện lắp ghép trên thân ngáng dầm (tai cẩu, mặt bích bu-lông + gân gusset Modular Spreader, thanh thả Drop-Link, điểm chọn, ma ní khớp) |
| `src/sim/cargo/meshes/index.js` | 31 | Điểm gom xuất các module 3D tách từ specialty_meshes.js (Strangler Fig Wave 1) nối qua GFX.SpecialtyMeshes |
| `src/sim/cargo/meshes/IndustrialCargoBuilder.js` | 238 | Điều phối dựng mọi loại kiện hàng 3D (chế độ X-Ray, ISO procedural, thùng gỗ, bồn áp lực, máy biến áp, tuabin gió, máy xúc, giàn khoan & CAD tùy chỉnh) |
| `src/sim/cargo/meshes/IsoContainerCargoBuilder.js` | 239 | Bộ dựng 100% Container ISO bằng 46 file .glb v8.0 (Lazy-Load LRU + đo wood_deck + Bạt động Open Top/28U1 + Hard-Top OpenRoof/ClosedRoof + Sơn khung Tank/WCAG) |
| `src/sim/cargo/meshes/MultiBeamMeshBuilder.js` | 232 | Bảng tên chuẩn ngáng và dựng mô hình 3D cho các cấu hình ngáng đơn, chữ H, đa tầng, giàn, khung và basket |
| `src/sim/cargo/meshes/OpenTopDynamicTarpMesh.js` | 131 | Dựng lưới bạt PVC động (40×18 phân đoạn) cho Container Open Top (22U1/42U1/45U1) tự trùm mượt lên bề mặt hàng OOG nhô cao (0mm xuyên bạt) |
| `src/sim/cargo/meshes/RiggingMassBreakdown.js` | 164 | Ước tính tự trọng kết cấu dầm (đọc 100% từ StsSuiteSpecs.js cho 6 dòng STS/OHF/HookBeam/Headblock) và phân rã tổng khối lượng bộ treo |
| `src/sim/cargo/meshes/StsFeetAndHeadblock.js` | 61 | Điều phối mỏng giữa vật lý beam và Headblock 1:1 mới trong StsSuiteAssembler (đã xóa 100% Headblock/chân gù STS cũ) |
| `src/sim/cargo/meshes/StsFitAndCadMeasure.js` | 111 | Tính toán kích thước ISO 1161/668, độ vừa khung ngáng STS với container và đo khung/chốt gù từ mô hình CAD STS |
| `src/sim/cargo/meshes/StsHookBeamSubRigHelper.js` | 246 | SL-HB65/SL-CHB65 forged Ramshorn master links, modular/basket sub-rigs, seating & live 360-deg swivel sync |
| `src/sim/cargo/meshes/StsSpreaderMeshBuilder.js` | 158 | Thay thế 100% Ngáng STS trong /app/ bằng StsSuiteAssembler 6 dòng chuẩn STS.html (0 mesh cũ, tích hợp Headblock + 8 cáp + Tandem 2 làn container + OHF #E66E0... |
| `src/sim/cargo/meshes/VehicleCarMesh.js` | 154 | Dựng mô hình 3D xe SUV/Pickup công nghiệp trên khung giá đỡ bánh xe (Wheel-Grid Lifting Cradle) |
| `src/sim/cargo/meshes/VesselShipMesh.js` | 136 | Dựng mô hình 3D tàu tuần tra/cano du thuyền trên giá kê chữ V kèm Khung ngáng & 2 dải Đai bẹ bản rộng đỡ bụng chữ V (Marine Belly-Band Cradle) |
| `src/sim/cargo/shell_rebuild.js` | 632 | --- 6B. SHELL CONTACT — pad-eyes weld to the real mesh, not the bounding box --- ⚠️>300 |
| `src/sim/cargo/specialty_meshes.js` | 221 |  |
| `src/sim/compliance.js` | 570 |  ⚠️>300 |
| `src/sim/dynamics.js` | 848 |  ⚠️>300 |
| `src/sim/gear.js` | 6 |  🔒 |
| `src/sim/gear/editor.js` | 206 |  |
| `src/sim/gear/modules/CargoInspectorIsoAndCog.js` | 206 | Dựng Cargo Inspector phần khung container ISO/kích thước tự do, trọng lượng/tare và cụm chỉnh trọng tâm CoG trong Gear Editor |
| `src/sim/gear/modules/CargoInspectorOogSection.js` | 138 | Dựng phần chỉnh kiện hàng quá khổ OOG (Flat Rack / Open Top / Platform) trong Cargo Inspector của Gear Editor |
| `src/sim/gear/modules/CargoIsoAndOogActions.js` | 225 | Nhận diện đủ 10 họ / 35 mã Container ISO, khóa cứng L×W×H chuẩn ISO 668, xử lý hàng OOG & kéo tâm CoG trong Gear Editor |
| `src/sim/gear/modules/CtrlPickHighlightController.js` | 180 | Điều khiển vòng tròn Ctrl-pick, làm sáng (hover glow) thiết bị 3D và kiểm tra trạng thái gõ phím |
| `src/sim/gear/modules/CutToolActionsAndRepair.js` | 206 | Bật/tắt chế độ kéo cắt cáp, thu gọn panel khi click 3D, thực thi cắt tại điểm chạm, nối cáp và cập nhật nhãn nút |
| `src/sim/gear/modules/CutToolHoverAndPick.js` | 191 | Xác định cáp được chọn để cắt, đánh dấu điểm cắt 3D khi di chuột và ray-pick sợi cáp gần con trỏ |
| `src/sim/gear/modules/GearAutoMathAndWidgets.js` | 184 | Tính toán tự động SWL/khối lượng cáp cẩu và tạo widget Stepper/Slider chuẩn cho Gear Editor |
| `src/sim/gear/modules/GearCoreAndOverrides.js` | 158 | Khởi tạo trạng thái thiết bị nâng (freshGear), tra cứu bản ghi, nhãn phân cấp & reset khóa chiều dài dầm/cáp |
| `src/sim/gear/modules/GearEditorBinderAndGizmos.js` | 176 | Gắn sự kiện cho panel Gear Editor, phím tắt Ctrl/Escape, thu thập gizmo tương tác 3D và điều khiển kéo móc cẩu |
| `src/sim/gear/modules/GearFieldCommitAndModal.js` | 157 | Ghi giá trị thông số thiết bị vào state/vật lý (commitGearField) và đóng/mở panel Gear Editor kèm căn khung camera |
| `src/sim/gear/modules/GearFullSpanHitHelper.js` | 238 | Quét/chọn thiết bị 3D ở bất kỳ điểm nào dọc toàn thân (cáp, ma ní, dầm, móc) và cô lập thông số từng chi tiết tránh đồng bộ nhầm sang các nhánh khác |
| `src/sim/gear/modules/GearMarqueeSelector.js` | 76 | Vẽ khung kéo chọn nhiều thiết bị (Ctrl+drag Marquee) và gom danh sách thiết bị cắt ngang toàn thân trong khung hình chữ nhật |
| `src/sim/gear/modules/GearMeshAndPosResolver.js` | 89 | Chuẩn hóa item thiết bị, gom lưới mesh 3D, lấy tọa độ thế giới và chiếu tọa độ 3D ra pixel màn hình cho Gear Editor |
| `src/sim/gear/modules/GearRaycastPicker.js` | 116 | Raycast chọn thiết bị 3D (pickGearHit) và tìm thiết bị lân cận theo toàn chiều dài cáp/khối (pickGearNearPointer) |
| `src/sim/gear/modules/GearSelectionAndRings.js` | 155 | Cập nhật thông số live trên thanh Gear Editor, quản lý vòng sáng 3D quanh thiết bị đang chọn và thao tác chọn/bỏ chọn thiết bị |
| `src/sim/gear/modules/GenericGearAndFieldsRenderer.js` | 238 | Dựng form chỉnh thông số thiết bị chung (Hook/Shackle/Beam/Member) và bộ điều phối renderGearFields (hỗ trợ multi-select đồng bộ) |
| `src/sim/gear/modules/index.js` | 144 | Điểm gom xuất các module tách từ src/sim/gear/editor.js (Strangler Fig Wave 5) nối qua GFX.GearModules |
| `src/sim/gear/modules/SlingInspectorFieldSync.js` | 108 | Điều phối Sling Inspector đầy đủ (Sections 1–3), hiển thị đo đạc thực địa và nút đồng bộ toàn bộ cáp cùng tầng |
| `src/sim/gear/modules/SlingInspectorSpecsAndSwl.js` | 191 | Tạo ô nhập Auto/Manual và dựng Mục 2 của Sling Inspector (chiều dài, SWL, khối lượng, SF, tăng đơ & độ giãn Hooke) |
| `src/sim/gear/modules/SlingInspectorTypeAndDia.js` | 184 | Dựng Mục 1 của Sling Inspector (chủng loại dây cẩu, cấp bền, số sợi chập & đường kính/bản rộng) trong Gear Editor |
| `src/sim/gear/modules/SpreaderInspectorAndRigLib.js` | 210 | Bảng chỉnh sửa thanh dầm ngáng (Spreader Inspector), thêm điểm bắt/cáp phụ và lưu/nạp bộ treo vào Thư viện người dùng |
| `src/sim/gear/modules/ViewportPointerDownHandler.js` | 195 | Xử lý sự kiện nhấn chuột xuống trên khung nhìn 3D (cắt cáp, Ctrl-marquee, chọn thiết bị, bắt đầu kéo móc/CoG/LP/Yaw/Thước) |
| `src/sim/gear/modules/ViewportPointerMoveUpHandler.js` | 242 | Xử lý sự kiện di chuyển & thả chuột trên khung nhìn 3D (kéo CoG 3 trục, thước cao độ, góc yaw, móc cẩu, LP và hoàn tất Ctrl-click/marquee) |
| `src/sim/gear/park_apply.js` | 82 |  |
| `src/sim/library.js` | 6 |  🔒 |
| `src/sim/library/core.js` | 538 |  ⚠️>300 |
| `src/sim/library/modules/CameraBehaviorModes.js` | 86 | Chuyển đổi 4 chế độ hành vi camera (Follow, Giữ/Lock, Xoay Góc, Flycam) và đồng bộ góc quỹ đạo Flycam |
| `src/sim/library/modules/CameraFocusAndCinema.js` | 194 | Xác định đối tượng lấy nét camera (Hook/CoG/LP/Cargo), ghi đè tiêu điểm tạm và chuyển cảnh tween điện ảnh |
| `src/sim/library/modules/CameraFollowSystem.js` | 213 | Hệ thống bám camera theo mục tiêu (CoG/Hook/LP/Auto), căn lệch khung UI và cập nhật Follow/Góc/Flycam mỗi khung hình |
| `src/sim/library/modules/CameraHeroPoseController.js` | 169 | Quản lý trạng thái bám camera, điểm lấy nét điện ảnh và tư thế khung hình Hero chuẩn tỷ lệ 1/3 |
| `src/sim/library/modules/CameraManualAndAngles.js` | 132 | Khởi tạo bám camera, tiếp quản điều khiển chuột thủ công, ổn định góc nhìn và xoay 12 góc quay quanh kiện hàng |
| `src/sim/library/modules/CameraUiSafeFrame.js` | 198 | Tính toán vùng khung hình an toàn không bị UI che (Safe NDC) và pan camera mềm vào đúng tỷ lệ 1/3 |
| `src/sim/library/modules/Custom3DLibraryExport.js` | 216 | Xem trước mô hình 3D tùy chỉnh, lưu vào thư viện thiết bị và xuất file 3D định dạng OBJ chuẩn CAE |
| `src/sim/library/modules/CustomAssetsAndStudioState.js` | 176 | Lưu/nạp tài sản 3D tùy chỉnh vào localStorage, đổi chế độ Studio, hiệu chuẩn tự trọng kiện và cập nhật kích thước/CoG |
| `src/sim/library/modules/index.js` | 64 | Điểm gom xuất các module tách từ reconstruction_export.js (Strangler Fig Wave 2 + v4.5 cleanup) nối qua GFX.LibraryModules |
| `src/sim/library/modules/MainAnimationLoop.js` | 229 | Vòng lặp khung hình chính 60Hz (bước vật lý cố định, âm thanh, rung camera, thước đo cao độ, gizmo góc và render) |
| `src/sim/library/modules/ReplayAndResizeLoop.js` | 66 | Xử lý thay đổi kích thước khung nhìn, ghi/phát lại Replay 60s, nội suy cubic và túi biến nháp camera 0-alloc |
| `src/sim/library/parsers.js` | 605 | --- HIGH-SPEED BINARY & ASCII .STL / .OBJ / .GLB PARSERS --- ⚠️>300 |
| `src/sim/library/reconstruction_export.js` | 201 | Mặt tiền zero-alloc nối 13 module thư viện 3D, camera và vòng lặp khung hình chính (Strangler Fig Wave 2 + Perf Step 3) |
| `src/sim/manifest.js` | 39 |  🔒 |
| `src/sim/physics.js` | 6 |  🔒 |
| `src/sim/physics/beams/BeamRestAndVisuals.js` | 93 | Đồng bộ chiều dài nghỉ L0 của toàn bộ cáp và cập nhật ma trận hiển thị 3D cho dầm ngáng |
| `src/sim/physics/beams/BeamSeedingAndAttach.js` | 186 | Khởi tạo vị trí dầm ngáng từ tư thế động học, tọa độ gắn thế giới và cáp bổ sung |
| `src/sim/physics/beams/BeamSolidDepenetration.js` | 241 | Lấy mẫu tiếp xúc dầm ngáng và tách xuyên rắn giữa dầm, kiện hàng, móc cẩu và thân cẩu |
| `src/sim/physics/beams/CableEndComplianceAndBeamGeo.js` | 203 | Tính độ mềm/xung đầu dây XPBD, hình học đoạn dầm ngáng và hộp va chạm thân cẩu |
| `src/sim/physics/beams/CargoContactsAndBridleBalance.js` | 84 | Giải thoát hộp va chạm, xung triệt tiêu vận tốc đóng, tập điểm tiếp xúc kiện hàng và cân bằng dầm |
| `src/sim/physics/beams/HookTautSyncAndStateHelpers.js` | 210 | Đồng bộ cao độ móc cẩu căng cáp và các hàm trợ giúp trọng tâm, trạng thái đứt cáp, treo dầm |
| `src/sim/physics/beams/index.js` | 126 | Điểm gom xuất các module tách từ src/sim/physics/beams_seed.js (Strangler Fig Wave 7) nối qua GFX.BeamPhysicsModules |
| `src/sim/physics/beams/MultiTierRiggingLayout.js` | 80 | Tính toán khoảng cách phân tầng, sàn tựa theo tầng và chiều cao cấu trúc cho dầm nhiều tầng (4/8 điểm) |
| `src/sim/physics/beams/StructuralDeformationStep.js` | 138 | Tính độ võng uốn Euler-Bernoulli và góc xoắn Saint-Venant cho dầm ngáng và sàn thép kiện hàng |
| `src/sim/physics/beams/StsHeadblockAndTwistlock.js` | 218 | Điều khiển bám Trolley của Headblock STS và khóa chốt Twistlock trực tiếp vào container |
| `src/sim/physics/beams/StsSpreaderSeating.js` | 241 | Hạ đặt ngáng cẩu STS Spreader lên kiện hàng (chốt Twistlock trực tiếp, Khung quá khổ OHF +2.0m hoặc treo cáp) |
| `src/sim/physics/beams/StsTwinCableFlareStep.js` | 186 | Bước mô phỏng góc tách chữ V và độ mở khe giữa khi nâng đôi Twin-20ft bằng cáp ngoài |
| `src/sim/physics/beams/StsYawAndTwinLayout.js` | 206 | Khóa góc xoay Yaw ngáng STS, bố cục Twin-20ft và cụm hiển thị CoG đôi |
| `src/sim/physics/beams/TwinFlareVisualAndContacts.js` | 199 | Đồng bộ hình ảnh góc tách Twin-20ft, tọa độ tai cẩu ngoài và chống xuyên đất mép trong |
| `src/sim/physics/beams/TwinHalfDetachmentPhysics.js` | 199 | Cơ học tách rơi tự do nửa container Twin-20ft khi đứt hết cáp góc ngoài |
| `src/sim/physics/beams/TwinHalfKinematicsAndReset.js` | 133 | Tính toán động học góc tách Twin-20ft, ma trận xoay nửa container và đặt lại trạng thái flare |
| `src/sim/physics/beams/XpbdFrameOrchestrator.js` | 220 | Điều phối khung hình vật lý XPBD (substeps + khớp STS/H-Beam/Basket + OOG + RiggingPhysicsSolver) |
| `src/sim/physics/beams/XpbdGroundAndDamping.js` | 178 | Pha 2 substep XPBD: tiếp xúc mặt đất/đà kê, tách vật rắn, tích lũy lực căng và giảm chấn |
| `src/sim/physics/beams/XpbdSubstepIntegrator.js` | 203 | Pha 1 substep XPBD: tích phân động lực kiện hàng/dầm ngáng và giải cáp Split-Impulse 8 lượt |
| `src/sim/physics/beams_seed.js` | 185 |  |
| `src/sim/physics/cables/BrokenCableStubDynamics.js` | 215 | Động lực học đầu dây cáp bị đứt (rơi, va chạm vật rắn, kéo đuôi lơ lửng) tách từ cables_break.js |
| `src/sim/physics/cables/CableBreakLifecycle.js` | 187 | Tính vận tốc bật giật đàn hồi khi đứt cáp, khởi tạo hai đoạn dây đứt và nối lại cáp |
| `src/sim/physics/cables/CableLoadAndInertiaHoist.js` | 189 | Xuất tải cáp dự phòng, ten-xơ quán tính quanh trọng tâm và bộ tính tốc độ tời nâng/hạ tách từ cables_break.js |
| `src/sim/physics/cables/CableSnapImpulseAndNotice.js` | 161 | Xung giật khi đứt cáp, mở khóa pose động, mô-men mất nhánh khung và thông báo sự cố đứt cáp tách từ cables_break.js |
| `src/sim/physics/cables/CableSwlAndStaticShares.js` | 132 | Tính tải làm việc SWL, khối lượng nghịch đảo cáp, chia tải tĩnh 3x3 và khối lượng sợi cáp |
| `src/sim/physics/cables/GearAutoSizingAndOverstretch.js` | 205 | Tự động chọn cỡ WLL/đường kính cáp/dầm/ma ní theo tải trọng và xả kéo giãn dư khi khởi nâng |
| `src/sim/physics/cables/index.js` | 74 | Điểm gom xuất các module tách từ src/sim/physics/cables_break.js (Strangler Fig Wave 8) nối qua GFX.CableBreakModules |
| `src/sim/physics/cables/LiftPointAnchorsAndSpecs.js` | 234 | Đặt điểm nâng Lift Point, tính neo 3D trên dầm/ma ní/khuyên cáp và hình học dầm tầng (đồng bộ Pad-Eyes chuẩn ISO của STS.html) |
| `src/sim/physics/cables/SnapSparksAndForceFlow.js` | 198 | Hiệu ứng tia lửa khi đứt cáp và luồng lực màu đỏ chạy dọc dây cáp khi căng tách từ cables_break.js |
| `src/sim/physics/cables/XpbdLoadPublisher.js` | 156 | Xuất sức căng cáp XPBD, kiểm tra ứng suất ma ní và kích hoạt đứt cáp Zone-3 tách từ cables_break.js |
| `src/sim/physics/cables_break.js` | 127 | Mặt tiền mỏng nối 9 module vật lý đứt cáp, xuất tải XPBD và tốc độ tời (Strangler Fig Wave 8) |
| `src/sim/physics/flatrack_payload.js` | 694 | --- FLAT RACK LASHING RUPTURE, DECK SLIDING & FALLING PAYLOAD PHYSICS --- ⚠️>300 |
| `src/sim/physics/footprint_rig.js` | 858 |  ⚠️>300 |
| `src/sim/physics/hoist_contacts.js` | 1171 |  ⚠️>300 |
| `src/sim/physics/index.js` | 9 | Bounded context index — parts are assembled via src/sim/manifest.js (shared scope). |
| `src/sim/physics/port.js` | 59 |  |
| `src/sim/physics/step_engine.js` | 1048 |  ⚠️>300 |
| `src/sim/PhysicsImpactAudio.js` | 72 | Bộ tổng hợp âm thanh va đập vật lý 100% Web Audio CC0 theo chất liệu (thép, tôn, gỗ, bê tông, xích, đứt cáp) & động năng rơi (SafeLift3D v4.2 Pha 3) |
| `src/sim/plan_wizard.js` | 650 |  ⚠️>300 |
| `src/sim/rigging.js` | 6 |  🔒 |
| `src/sim/rigging/draw_update.js` | 1011 | Slack cable morphology is solved by a persistent material-aware XPBD chain. ⚠️>300 |
| `src/sim/rigging/hook_pool.js` | 181 |  |
| `src/sim/rigging/pool/ArticulatedSlingPoolFactory.js` | 82 | Khởi tạo một đơn vị dây cáp 3D khớp nối hoàn chỉnh trong sling3DPool (đoạn ống, mắt xích InstancedMesh, dải cáp bẹ và các đầu khóa) |
| `src/sim/rigging/pool/CargoShellLocalPushSpecials.js` | 214 | Đẩy điểm cáp ra ngoài vỏ kiện hàng đặc thù trong hệ tọa độ cục bộ (bồn áp lực/ống, Open Top, Flat Rack OOG, Platform, ISO Tank) |
| `src/sim/rigging/pool/CargoShellPushAndTopY.js` | 136 | Đẩy điểm cáp khỏi vỏ 3D kiện hàng (cả hệ tọa độ cục bộ & thế giới) và tìm cao độ đỉnh vỏ kiện tại (X, Z) |
| `src/sim/rigging/pool/CargoWrapSolidAndRoof.js` | 234 | Tính tọa độ cục bộ/thế giới, khối bao hàng và cao độ nóc hàng 3D cho dây cáp |
| `src/sim/rigging/pool/CatenaryAndPolylineUtils.js` | 220 | Đường cong võng catenary, đoạn dây đứt rũ xuống, quaternion lực căng và làm mượt polyline |
| `src/sim/rigging/pool/ChainLinkInterlockMath.js` | 244 | Toán học lồng móc vòng-qua-lỗ 0mm xuyên thép (P_B = P_barA + (a_B - r_A)*u), xòe cung đáy Master Link, xích mắt ngắn 3d/1.35d, làm mượt đường xích chùng 2 lư... |
| `src/sim/rigging/pool/DrapedRopePathSolver.js` | 197 | Bộ giải quỹ đạo dây cáp mềm không giãn rủ quanh kiện hàng và điểm dây sling |
| `src/sim/rigging/pool/ForgedHookAndCheeks.js` | 207 | Tạo hình học ống biến tiết diện, móc cẩu rèn J-Hook, má puly vát, vòng Master Link và tai cẩu thép rèn có má gia cường + vảy hàn |
| `src/sim/rigging/pool/HardwareHooksAndClamps.js` | 168 | Dựng mô hình 3D các loại phụ kiện nâng hạ (móc mắt, móc xoay, master link, tăng đơ, cóc kẹp, bu-lông mắt, khuyên cáp, load cell, kẹp tôn, móc clevis) |
| `src/sim/rigging/pool/HardwareOffsetsAndShackles.js` | 69 | Tính khoảng offset hình học các loại khóa nối/ma ní/mắt cáp và ủy quyền dựng 3D Ma ní thép rèn Bow/Omega & Dee sang ForgedShackleAndPadeyeBuilder |
| `src/sim/rigging/pool/HookBlockAndPoolBuilder.js` | 236 | Dựng cụm Móc cẩu đa puly, quả cầu CoG, 8 tai cẩu/ma ní, dầm ngáng và pool 48 sợi cáp 3D tái sử dụng |
| `src/sim/rigging/pool/index.js` | 123 | Điểm gom xuất các module tách từ src/sim/rigging/hook_pool.js (Strangler Fig Wave 6) nối qua GFX.HookPoolModules |
| `src/sim/rigging/pool/RopeCargoAndBeamRouting.js` | 172 | Điều hướng đoạn dây cáp vòng qua thân hàng, dầm ngáng và cắt giới hạn chiều dài |
| `src/sim/rigging/pool/RopeClearanceAndWrap.js` | 245 | Giải đẩy điểm dây cáp khỏi hộp, ống, cầu, móc, nóc hàng và tạo góc ôm căng |
| `src/sim/rigging/pool/RopeLengthAndBendSolver.js` | 218 | Bộ giải chiều dài cố định, bán kính uốn tối thiểu, độ căng và đẩy điểm khỏi khối hàng |
| `src/sim/rigging/pool/SharedSlingGeometries.js` | 121 | Tạo và chia sẻ bộ geometry tái sử dụng 60 FPS cho 5 loại dây cẩu (xích mắt ngắn innerLen=3d/innerWidth=1.35d/outerLen=5d, cáp thép, cáp vải tròn, cáp bẹ, gro... |
| `src/sim/rigging/pool/SlackSlingSolidDrapeGuard.js` | 248 | Chặn 0.0mm xích/cáp chùng xuyên cửa 22U6, bạt vồng Open-Top 22U1/28U1, vách Flat Rack & sàn/OOG Platform 42P0 |
| `src/sim/rigging/pool/SlingLibraryPreviewBuilder.js` | 137 | Dựng mô hình xem trước 3D độc lập cho thư viện dây cẩu (cáp thép, xích, cáp bẹ, cáp tròn, grommet, tagline, bridle) |
| `src/sim/rigging/pool/SlingStrandAndEndHardware.js` | 165 | Tạo hình học cáp thép xoắn 6 tao, cáp vải tròn nhăn, đầu mắt cáp bẹn lót Thimble + ống bấm chì, khóa xích Hammerlock + cóc rút, thẻ an toàn và tăng đơ trên dây |
| `src/sim/rigging/pool/SoftRopeSurfaceDrape.js` | 193 | Tạo đường dây rủ trên bề mặt nóc/cạnh hàng và lắng mềm theo trọng lực + bán kính uốn |
| `src/sim/scene.js` | 97 | Mặt tiền mỏng nối 12 module khởi tạo cảnh 3D, vật liệu PBR, cần cẩu 3D và động học cần (Strangler Fig Wave 9) |
| `src/sim/scene/CadEdgesAndStudioEnv.js` | 130 | Tạo viền nét CAD có cache chống tràn RAM và bản đồ phản chiếu Studio HDRI dự phòng tách từ scene.js |
| `src/sim/scene/CompassAndHomePadMarks.js` | 202 | La bàn 3D chỉ hướng kéo trên sàn và 4 dấu góc chữ L màu vàng sơn phun phong hóa bám khít bê tông +1.5 mm (0 tấm nền chữ nhật tách biệt) |
| `src/sim/scene/CraneBoomGeometryBuilders.js` | 121 | Dựng hình học cần ống lồng thủy lực 4 đốt và cần giàn không gian Lattice 3D tách từ scene.js |
| `src/sim/scene/CraneKinematicsUpdater.js` | 141 | Cập nhật động học quay toa, nâng cần, xi-lanh thủy lực, xe con cầu trục, puly móc cẩu quay theo ΔhookY và 4 nhánh cáp tời bám theo vị trí móc cẩu |
| `src/sim/scene/CraneVehicleFactory.js` | 177 | Nhà máy dựng cầu trục Gantry, móc treo đơn, cẩu tùy chỉnh, cache chuyển đổi 0ms và pre-warm tách từ scene.js |
| `src/sim/scene/GroundAngleIndicatorBuilder.js` | 205 | Dựng thước đo góc xoay 360° trên mặt sàn với trục song song/vuông góc ngáng và tay kéo xoay hàng tách từ scene.js |
| `src/sim/scene/GroundAngleIndicatorUpdater.js` | 227 | Tạo texture nhãn trục, bảng hiển thị góc độ lớn và cập nhật thước đo góc mặt đất theo thời gian thực tách từ scene.js |
| `src/sim/scene/index.js` | 49 | Điểm gom xuất các module tách từ src/sim/scene.js (Strangler Fig Wave 9) nối qua GFX.SceneModules |
| `src/sim/scene/MaterialsAndSlingFactory.js` | 199 | Khởi tạo thư viện vật liệu PBR công nghiệp (nạp lười Lazy Getter cho vật liệu ít dùng) và vật liệu dây cẩu mã màu động theo WLL |
| `src/sim/scene/MobileAndCrawlerCraneBuilder.js` | 226 | Dựng mô hình 3D cẩu lốp địa hình Liebherr LTM 1200-5.1 và cẩu xích cần giàn Liebherr LR 1300 tách từ scene.js |
| `src/sim/scene/SceneBootstrap.js` | 200 | Khởi tạo Scene, PerspectiveCamera, WebGLRenderer/SceneRenderer, OrbitControls, sàn bê tông, lưới kỹ thuật và sự kiện chuột tách từ scene.js |
| `src/sim/scene/TerrainGeometryAndSupport.js` | 135 | Dựng hình học mặt sàn tròn, địa hình gồ ghề/đất đầm, cao độ & pháp tuyến bề mặt đỡ tách từ scene.js |
| `src/sim/scene/WorldEnvironmentBuilder.js` | 220 | Dựng môi trường bãi thử, preset ánh sáng/bầu trời VN, mặt sàn và vòng bán kính kỹ thuật tách từ scene.js |
| `src/sim/session.js` | 6 |  🔒 |
| `src/sim/session/modules/CableSelectorAndSelection.js` | 134 | Hiển thị nút chọn nhanh từng sợi cáp theo tầng và đồng bộ thông số lực căng/góc/chiều dài của cáp đang chọn |
| `src/sim/session/modules/CargoSwitchStateGuard.js` | 93 | Khử 100% rò rỉ trạng thái giữa các kịch bản/Seed nối tiếp khi đổi kiện hàng hoặc dầm (dọn measuredDeckTopY, transportSupportY, lowerSlingLength 0.22m & chữa... |
| `src/sim/session/modules/FullResetHealHelper.js` | 159 | Nối lành 100% mọi sợi cáp/xích đã cắt, tắt chế độ Cắt, khôi phục 100% đỉnh lưới móp dent_* & đà gỗ kê <0.0001m khi Reset |
| `src/sim/session/modules/index.js` | 22 | Điểm gom xuất các module tách từ ui_units_bom.js (Strangler Fig Wave 3) nối qua GFX.SessionModules |
| `src/sim/session/modules/LpCogAndOogDefaults.js` | 139 | Đồng bộ thanh kéo LP/CoG, khởi tạo thông số mặc định hàng quá khổ OOG và cập nhật nhãn trạng thái OOG |
| `src/sim/session/modules/OogCargoUiSync.js` | 220 | Đồng bộ bảng điều khiển hàng quá khổ OOG (Open Top, Half-Height, Hard-Top OpenRoof, Flat Rack, Platform) và giới hạn thanh kéo |
| `src/sim/session/modules/RiggingBomUiRenderer.js` | 94 | Hiển thị bảng kê vật tư nâng hạ (BOM: móc cẩu, cáp, ma ní, dầm ngáng, tăng đơ) lên giao diện UI |
| `src/sim/session/modules/RiggingTopologyResolver.js` | 124 | Giải sơ đồ phân nhánh cáp nâng hạ (Topology) và tính bảng kê số lượng vật tư bộ treo (BOM) |
| `src/sim/session/modules/SlingBeamControlsBinder.js` | 115 | Gắn sự kiện điều khiển chiều dài dầm ngáng, nút cỡ/gắp STS, nút chế độ dầm chữ H và Auto-fit dầm |
| `src/sim/session/modules/SlingSelectionAndHangerBinder.js` | 231 | Gắn sự kiện chỉnh cáp đơn đã chọn, cáp tầng giữa Hanger, nút bước/preset và tác vụ nhanh chọn cáp |
| `src/sim/session/modules/SlingSlidersSync.js` | 191 | Đồng bộ toàn bộ thanh kéo chiều dài cáp (Upper/Lower/Hanger), chiều dài dầm, góc β/α/LAF, WLL và kích cỡ cáp lên UI |
| `src/sim/session/modules/SlingTierLengthBinder.js` | 156 | Gắn sự kiện thanh kéo chiều dài và góc cáp Tầng 1 (Upper Bridle) và Tầng 2 (Lower Legs) |
| `src/sim/session/modules/SlingWllUnitSafetyBinder.js` | 108 | Gắn sự kiện tải WLL, đường kính cáp, chuyển đổi hệ đo Metric/Imperial và bộ cấu hình an toàn tham khảo |
| `src/sim/session/modules/StsAndBeamModeUi.js` | 184 | Cập nhật giao diện chọn chế độ dầm chữ H và bảng điều khiển Ngáng STS 6 dòng chuẩn ISO (đọc trực tiếp từ StsSuiteSpecs.js) |
| `src/sim/session/modules/StsAttachAndSizeActions.js` | 237 | Thực thi đổi chế độ gắp STS (Gắp trực tiếp Twistlock vs OHF vs Đấu cáp 4 nhánh), đổi cỡ ống lồng 20/30/40/45/Twin & giữ nguyên cao độ hàng 0 mm khi đổi Hook↔STS |
| `src/sim/session/modules/StsSuiteControlsUi.js` | 221 | Giao diện mở rộng chọn đủ 6 dòng thiết bị QC/STS, thanh trượt Tandem Gap (120-1600mm), Xoay Móc Ramshorn 360°, Flippers & Twistlock trong /app/ |
| `src/sim/session/modules/UnitConversionUi.js` | 84 | Chuyển đổi đơn vị đo chiều dài Mét ⇄ Feet (SI/Imperial) và cập nhật giới hạn thanh kéo trên giao diện |
| `src/sim/session/prelift_reset.js` | 1175 |  ⚠️>300 |
| `src/sim/session/presets/CameraModesBinder.js` | 140 | Gắn sự kiện chế độ bám Camera (Follow / Giữ / Góc / Flycam) và chọn điểm focus Camera |
| `src/sim/session/presets/CargoAndOogCardsBinder.js` | 216 | Gắn sự kiện X-Ray, chọn Cẩu 3D, thẻ Thư viện Kiện hàng và bảng điều khiển OOG/Bạt phủ |
| `src/sim/session/presets/DimensionsAndOogSteppersBinder.js` | 219 | Gắn sự kiện thanh kéo, nút bước/preset kích thước L/W/H/Khối lượng/CoG, OOG steppers & KHÓA CỨNG kích thước nguyên bản ISO 668 cho 35 mã Container ISO |
| `src/sim/session/presets/DisplayOptionsSyncBinder.js` | 95 | Đồng bộ tùy chọn hiển thị kỹ thuật 3D (lực, góc, CAD edges, CoG, thước, HUD) và lưu localStorage |
| `src/sim/session/presets/DrawerAndPanelController.js` | 157 | Điều khiển ngăn kéo phải (Right-Side Drawer) 6 tab và nút thu gọn bảng trái/phải |
| `src/sim/session/presets/HoistHeightAndSlewBinder.js` | 123 | Gắn sự kiện điều khiển cao độ móc cẩu & điểm nâng Cargo-Centric thống nhất (input/slider/stepper/preset) và nút quay cần Slew |
| `src/sim/session/presets/HoistPendantHoldBinder.js` | 234 | Gắn sự kiện tay bấm nhấn giữ Kéo/Hạ (Pendant), double-click nâng 10m/hạ chùng, phanh rùng quán tính & thanh tốc độ tời |
| `src/sim/session/presets/HoistTrialAndResetBinder.js` | 224 | Gắn sự kiện nút Nhớm cáp, Nhấc thử, Đong đưa, Cân bằng, Hạ đất, Reset, Replay Ghi/Xem/Dừng và Bối cảnh/Góc sự cố |
| `src/sim/session/presets/index.js` | 41 | Điểm gom xuất các module tách từ presets_events.js (Strangler Fig Wave 4) nối qua GFX.PresetModules |
| `src/sim/session/presets/IsoDimensionLockHelper.js` | 73 | Khóa cứng kích thước nguyên bản L×W×H theo chuẩn ISO 668 cho toàn bộ 35 mã Container ISO trong Tab 1 §1.2 (mở khóa tự do cho 8 Hàng Dự Án) |
| `src/sim/session/presets/LpAndCogMapBinder.js` | 104 | Gắn sự kiện tab tai cẩu LP1-LP4, bản đồ kéo thả trọng tâm 2D CoG và nút đưa CoG về tâm |
| `src/sim/session/presets/OrientationAndDualProjBinder.js` | 203 | Gắn sự kiện xoay góc Yaw/Pitch/Roll, hướng kéo Pull Vector, chế độ 3D/2D Dual Projection và nút góc nhìn Camera Preset |
| `src/sim/session/presets/RiggingStoreCardsBinder.js` | 141 | Gắn sự kiện chọn thẻ Dầm ngáng (Spreader/H-Beam/STS), chủng loại Cáp treo và Phụ kiện Ma ní/Móc |
| `src/sim/session/presets/SafetyLiftPresets.js` | 150 | Các bộ cấu hình an toàn cáp treo theo nguyên lý cơ học nâng hạ (góc kéo, an toàn tối thiểu & an toàn tối ưu) |
| `src/sim/session/presets/SiteEngineeringCalculator.js` | 218 | Tính toán & gắn sự kiện Tab 6 Hiện trường (áp lực nén đà gỗ, áp lực nền đất GBP, lực gió/mưa & cần cẩu/palăng) |
| `src/sim/session/presets/ThemeGraphicsAndPanelsBinder.js` | 192 | Gắn sự kiện đồ họa HDRI/Dark Studio, âm thanh, ngôn ngữ, điều khiển Drawer/Panel và phím tắt 1-6/H/M/Esc |
| `src/sim/session/presets/TopDropdownsAndTogglesBinder.js` | 191 | Quản lý menu dropdown thanh trên, nút HUD mở rộng, checkbox hiển thị 3D và 4 nút bật/tắt nhanh (Quick Toggles) |
| `src/sim/session/presets/UiDictCargoRigging.js` | 228 | Từ điển song ngữ VI -> EN (phần 2/4: kiện hàng, OOG, dầm ngáng STS, cáp treo, BOM & khấu trừ tải) |
| `src/sim/session/presets/UiDictCoreNav.js` | 229 | Từ điển song ngữ VI -> EN (phần 1/4: điều hướng chính, kiện hàng cơ bản, CoG, LP, hiện trường & thông số cốt lõi) |
| `src/sim/session/presets/UiDictPhysicsControls.js` | 230 | Từ điển song ngữ VI -> EN (phần 3/4: Biên móc cẩu tham khảo 3.0, đà gỗ, nền đất, gió/mưa & thư viện CAD) |
| `src/sim/session/presets/UiDictToolsAndMisc.js` | 246 | Từ điển song ngữ VI -> EN (phần 4/4: xưởng tổ hợp 3D, camera, hiển thị 3D, đồ họa CAE, hồ sơ & chú giải tooltip) |
| `src/sim/session/presets/UiDictV4Release.js` | 26 | Từ điển bổ sung VI -> EN cho các nhãn/tooltip mới ở SafeLift3D v4.5–v4.6.1 |
| `src/sim/session/presets/UiI18nEngine.js` | 234 | Bộ máy dịch song ngữ VI/EN tự động theo DOM MutationObserver và đồng bộ nút âm thanh |
| `src/sim/session/presets_events.js` | 155 | --- RIGGING SAFETY PRESET ENGINES & DRAWER CONTROLLERS --- |
| `src/sim/session/ui_units_bom.js` | 84 | --- 12. UI EVENT BINDINGS & COLLAPSIBLE PANELS --- |
| `src/sim/state.js` | 620 | Floor cribbing removed: static cargo rests flush on the quay / ground plane. ⚠️>300 |
| `src/sim/telemetry.js` | 1079 | --- 9. UPDATE 3D SCENE, CRANES, CABLES & TELEMETRY --- ⚠️>300 |
| `src/sim/ui-layout.js` | 230 | Điều phối đóng/mở Modal, Drawer, Menu độc quyền, phím Esc phân tầng và thông báo Toast không chặn thao tác |
| `src/sim/weather_fx.js` | 603 |  ⚠️>300 |
| `src/simulation/destruction-manager/DestructionSolver.js` | 147 |  |
| `src/studio/studio.css` | 147 | Giao diện SafeLift3D Studio v4.5 kiểu Meshy AI + Nền Xám sáng AutoCAD (#E5E9EF), viewport >=70%, thanh trái <=280px, thanh phải <=260px có thể thu gọn |
| `src/studio/studio_main.js` | 241 | Bộ khởi chạy SafeLift3D Studio v4.6 (3 Bước Meshy-CAD, ánh sáng RoomEnvironment IBL CAD sáng, kéo thả điểm nâng 3D & đồng bộ tuyệt đối Collider/CoG/Port) |
| `src/studio/StudioColliderCogStation.js` | 161 | Trạm 3 Xưởng /studio/ — Tự động gợi ý khối va chạm ghép COLLIDER_* (Box/Cylinder/Capsule) bán trong suốt, chỉnh khối lượng SI & đặt quả cầu CoG 3 trục |
| `src/studio/StudioDatumAndMeshStation.js` | 203 | Bước 1 Xưởng /studio/ v4.5 — Nạp .GLB/.OBJ, thêm nhanh khối cơ bản (Hộp, Trụ/Bồn, Khung Skid), xoay ±90°, 1-Dim Scale SI & chọn originRule đồng bộ khớp khít... |
| `src/studio/StudioLiveTestAndPublish.js` | 135 | Trạm 5 Xưởng /studio/ — Treo thử & Thả rơi thử kiểm chứng bất biến SI, xuất cặp asset.glb + manifest.json và lưu thẳng vào kho IndexedDB cho /app/ |
| `src/studio/StudioMaterialStrengthStation.js` | 114 | Trạm 2 Xưởng /studio/ — Gán thẻ vật liệu cơ học PBR & độ bền (forged_steel, sheet_steel/dent_*, brittle_part/fragile_*, wood, rubber, webbing) |
| `src/studio/StudioPortDragAttach.js` | 236 | Khay kéo thả điểm nâng (Drag & Drop / Chấm gắn 3D Raycaster) tạo tai cẩu 3D hữu hình 0mm vuông góc bề mặt, kéo trượt TransformControls và nhân 4 góc đối xứng... |
| `src/studio/StudioPortProtocolStation.js` | 194 | Bước 2 Xưởng /studio/ — Khay kéo thả Điểm nâng PORT_* trực quan (SVG), tai cẩu 3D hữu hình, TransformControls trượt 3D, đối xứng 4 góc và kiểm tra khớp 0mm x... |
| `src/styles/app.css` | 1023 |  ⚠️>300 |
| `src/styles/brand_splash.css` | 81 | Hiệu ứng nền công nghiệp 2K Cinematic Zoom-In & màn trập Fade-in Đen mở dần hệ thống 3D |
| `src/styles/compact_hud_dock.css` | 217 | Giao diện gọn gàng chuẩn công nghiệp cho HUD 3x2 thu gọn, popover Thêm ở thanh dock đáy và biến thể Light CAD |
| `src/styles/demo_cinematic.css` | 222 | Giao diện nút Demo, chế độ Pure Cinema Mode ẩn toàn bộ UI khi trình diễn, viền letterbox điện ảnh và thanh Cinema Demo HUD tối giản với 8 cột sóng EQ |
| `src/styles/industrial_theme.css` | 259 | Lớp mỹ thuật chuẩn công nghiệp (Than chì lì, điểm nhấn vàng công nghiệp, nút bấm tactile có độ sâu, số đo tabular-nums & biến thể Light CAD) giữ nguyên 100%... ⚠️>250 |
| `src/styles/iso_anatomy_inspector.css` | 151 | Kiểu dáng gọn sắc đồng bộ Dark Studio / Light CAD cho Thẻ Giải mã Hover, Leader Line SVG & Chế độ Chú thích toàn bộ ISO Callout |
| `src/styles/rigging_cards_6tab.css` | 171 | Hệ thống Design System đồng bộ 6 Tab (3×2), thẻ lưới 2 cột bo tròn 10px có hình SVG Tab 3, Accordion Tab 6 (Dark Studio + Light CAD, v4.6) |
| `src/styles/tablet.css` | 90 | Tối ưu giao diện cảm ứng, chống mất nút/bảng điều khiển trên iPad & Tablet Android (>= 4GB RAM) |
| `src/styles/tactical_loading_overlay.css` | 229 | Maritime Command & Steel GPU-composited loading overlays (Full-Stage & Compact Bar) |
| `src/styles/tactical_panels_v9.css` | 154 | Tinh gọn 6 Tab (Sub-Card, Accordion, Slider), Popover đồng nhất & Tactile Dock/HUD v9.0 (< 220 dòng) |
| `src/styles/tactical_ui_v9.css` | 239 | Hệ thống Design System "Maritime Command & Steel" v9.0 cho /app/ (Dark Command & Light Blueprint, WCAG AA >= 4.5:1, 60 FPS) |
| `src/styles/ui_design_tokens_v85.css` | 220 | Bộ Design Tokens v8.5 đồng nhất kích thước nút (32px Top / 28px Dock) & tương phản WCAG AA (>=4.5:1) trên cả Dark Studio và Light CAD |
| `src/styles/unified_popup_system.css` | 227 | Hệ thống token và chuẩn kích thước thống nhất cho toàn bộ Popup, Modal, Popover, Inspector và Drawer 3D (Dark Studio + Light CAD, SafeLift3D v4.0 Pha 1) |
| `src/styles/workspace_16x9_dock.css` | 160 | Bố cục Workspace 16:9 rộng thoáng (>=72% viewport 3D) & Floating Dock Smart Toggle Buttons (Flipper, Twistlock, Cycle Size, Màu tương phản) |
| `src/telemetry/sensor-engine/SensorEngine.js` | 185 |  |
| `src/ui/CompactHudController.js` | 130 | Điều khiển đóng/mở chi tiết bảng HUD an toàn 3x2 và menu popover "Thêm" trên thanh dock đáy |
| `src/ui/ContainerAnatomyAppBridge.js` | 159 | Cầu nối mỏng kích hoạt Interactive Anatomy Inspector (Hover giải mã + Chú thích toàn bộ ISO Callout) cho cả /academy/ và /app/ |
| `src/ui/ContainerAnatomyInspectorUi.js` | 240 | Giao diện Interactive Anatomy Inspector (Hover 30Hz né Bounding Box >=36px + SVG Leader Line + Giải mã Mod-11 + Đổi tem/Seal động + ISO Callout) cho /academy... |
| `src/ui/ContainerSpanSafetyNoticeUi.js` | 92 | Hiển thị hộp cảnh báo đỏ nổi bật ngay Tab 2 Rigging & nút chuyển nhanh sang Dầm ngáng chuẩn khi kéo container >= 40ft có hàng bằng chùm cáp / basket |
| `src/ui/ContextualControlConsolidator.js` | 240 | Quy hoạch 3 vùng UI ngữ cảnh v8.5 — gom nút trùng lặp về 1 nhà duy nhất, ẩn nút sai ngữ cảnh, đồng bộ chiều cao 32/28px và gắn dấu ẩn Cinema Demo |
| `src/ui/controllers/index.js` | 35 |  |
| `src/ui/demo/Cc0IndustrialAudio.js` | 90 | Bộ tổng hợp âm thanh công nghiệp thuần Web Audio API (100% CC0 sạch thương mại) cho chế độ Demo Enterprise & hàm kiểm tra chế độ âm thanh theo gói tài khoản |
| `src/ui/demo/choreography/ChassisLandingDemoBridge.js` | 232 | Cầu nối Demo hạ đặt Container 4 pha (bãi đất) vs 7 pha (rơ-moóc xương), điều khiển Headblock/Spreader Over-Travel, Landing Pin LED, góc máy CHASSIS_BOLSTER_S... |
| `src/ui/demo/choreography/DemoActuatorInterpolator.js` | 205 | Bộ nội suy truyền động thủy lực & cơ khí 60 FPS Zero-Alloc cho Demo AAA (Flippers 1.2s giảm chấn, Gù STS 3 màu LED 0.85s, Gù Moóc lệch nhịp FL+FR→RL+RR, kẹt... |
| `src/ui/demo/choreography/DemoBeatCinemaDirector.js` | 119 | Đạo diễn Studio Cinema khớp Beat nhạc thực (80-85% Bao Quát Toàn Cảnh đảo hướng 45-120°, tối đa 20% Trung Cận thoáng >=4.2m, 6 phong cách × 360° Raycast) |
| `src/ui/demo/choreography/DemoMechanicalAudioCues.js` | 198 | 7 hiệu ứng âm thanh cơ khí cảng biển thuần Web Audio API CC0 (0 file ngoài, tự tắt khi mute: hydraulic_flipper, twistlock_clack, air_suspension_hiss, sling_t... |
| `src/ui/demo/choreography/DemoPrewarmAndAntiCull.js` | 244 | Tiền nạp đồng bộ GLB/Shader, chống cắt cụt Frustum Culling cho STS/Xe/Cáp, khóa độ nét DPR >=1.0 (chống out-net) và bộ đệm Box3/Sphere zero-alloc cho Demo 60... |
| `src/ui/demo/choreography/DemoShotGrammar.js` | 142 | Ngữ pháp quay phim điện ảnh 6 cỡ cảnh có mục đích cho Demo v7.2 (tự tính từ Box3 thật Container/STS/Moóc A&B, giới hạn xoay <=0.22 rad/s, Zero-Alloc & tôn tr... |
| `src/ui/demo/choreography/DemoSmartOverlayScheduler.js` | 152 | Kỷ luật Overlay "Show-One, Clear-One" (Exclusive Channel TTL 2.2-3.5s, 0% Overlay ở Hồi 7-8, tự đóng mọi popover v8.5 & phục hồi 100% ngữ cảnh khi Esc) |
| `src/ui/demo/choreography/FlexibleRigDemoStabilizer.js` | 219 | Bộ ổn định cơ học & tái định vị đa vật thể sạch 100% cho Cinema Demo nhánh Cáp mềm + Dầm ngáng + Flat Rack OOG (định cỡ WLL/MBL đủ tải động, mở 4/4 gù trước... |
| `src/ui/demo/choreography/PhysicsDrivenDemoAdapter.js` | 220 | Cầu nối Demo thuần vật lý 1 trục (Hook-Driven) cho đủ 6 loại dầm × 4 bối cảnh: chỉ dẫn hướng hookTarget, tự khóa cặp Moóc×Hàng hợp lệ & nối phá hủy v7.3B bãi... |
| `src/ui/demo/choreography/StsDemoStateRunner.js` | 241 | Bộ chạy Máy trạng thái STS Direct/OHF có Guard + Load-Centric Datum Driver chống teleport (chỉ điều khiển hookTarget, 0 ghi b0.x, 0 đổi mode cable) |
| `src/ui/demo/choreography/TraitDrivenDemoRunner.js` | 241 | Bộ chạy Demo tự phối hợp hướng tập tính SOP v7.2 (60 FPS Zero-Alloc, phụ đề VI/EN <=10Hz, âm thanh cơ khí CC0, phục hồi 100% khi dừng/Esc) |
| `src/ui/demo/DemoAudioBeatEngine.js` | 243 | Bộ phát nhạc Demo & phân tích nhịp beat thời gian thực bằng Web Audio API (đồng hồ gốc audio.currentTime, đo trống Bass 20-150Hz, 8 cột EQ zero-GC & fallback... |
| `src/ui/demo/DemoCameraRig.js` | 236 | Bộ điều khiển Camera Điện ảnh v5.6 (6 Góc Quay Điện Ảnh: HERO_LOW_SWEEP, TWISTLOCK_MACRO, TECH_INSPECT_ORBIT, TRANSFER_CHASE_TRACK, TOUCHDOWN_PRECISION, STOR... |
| `src/ui/demo/DemoDirector.js` | 243 | Đạo diễn Showreel 3D Zero-Rebuild 60 FPS (Time-Lapse 19s đầu, 4 chế độ camera mượt, Section-Scoped Mouse Override theo Hồi & Snapshot/Restore 100%) |
| `src/ui/demo/DemoHudOverlay.js` | 216 | Giao diện thanh Cinema Demo HUD Full-Track 8 Hồi (sóng EQ 8 cột, đồng hồ MM:SS / MM:SS, 8 nút nhảy nhanh Hồi 1..8, ghi công "Freaky" — Aylex & Esc) |
| `src/ui/demo/DemoSceneActions.js` | 244 | Thực thi lệnh Zero-Rebuild 60 FPS cho Demo v5.5 (nền phẳng 0°, tách nhánh Xe/Moóc không cắt cáp đè xe, S-Curve nâng/chuyển làn & Snapshot/Restore 100%) |
| `src/ui/demo/DemoSmoothTransitions.js` | 244 | Bộ điều khiển nâng hạ S-Curve, quỹ đạo Parabol 5 pha (lệch → nhớm → micro-jog → ngồi khít), Chụp/Nhả STS & nội suy mượt gió/mưa/ánh sáng 60 FPS |
| `src/ui/demo/DemoStsAndParabolicRunner.js` | 241 | Điều phối quỹ đạo Parabol 5 pha (lệch → nhớm → micro-jog → ngồi khít) & chu trình Chụp/Nhả Ngáng STS Spreader trong Demo 3D 60 FPS |
| `src/ui/demo/DemoTimeLapseSky.js` | 229 | Nội suy liên tục Time-Lapse bầu trời & chuyển cảnh ánh sáng mượt 60 FPS (zero PMREM stall) cho Showreel Demo |
| `src/ui/demo/DemoTimelineScript.js` | 155 | Kịch bản Showreel Demo Full-Track 8 Hồi v5.9 chuẩn hóa tNorm∈[0,1] (Parabol A→B + Hạ rùa/Lệch/Nhớm/Micro-Jog căn gù + Chụp/Nhả STS & 6 góc quay) |
| `src/ui/demo/DemoTransportActions.js` | 231 | Điều phối Demo 3D v5.9 nhánh Xe/Moóc & Ngáng STS (quỹ đạo Parabol 5 pha lệch→nhớm→micro-jog→ngồi khít, Chụp/Nhả STS, khóa 4/4 gù & Snapshot/Restore 100%) |
| `src/ui/demo/DemoTransportTimeline.js` | 133 | 3 Kịch bản Demo Full-Track 8 Hồi v5.9 nhánh Xe–Moóc (Parabol A→B + Hạ rùa/Lệch/Nhớm/Micro-Jog căn gù + Chụp/Nhả STS + Bão + Cắt cáp bãi trống) |
| `src/ui/demo/index.js` | 30 | Điểm khởi tạo chế độ trình diễn 3D Demo khớp nhịp nhạc và gắn API window.SafeLiftDemo |
| `src/ui/demo/studio/BeatSyncedShotSequencer.js` | 230 | Bộ điều phối cảnh quay Studio khớp Beat nhạc thực (80-85% Bao Quát Toàn Cảnh đảo hướng 45-120°, tối đa 20% Trung Cận >=4.2m, 360° Raycast & 6 phong cách) |
| `src/ui/demo/studio/LiveMechanicalAnchorResolver.js` | 219 | Định vị tọa độ thế giới 3D thời gian thực cho từng chi tiết cơ khí (gù Twistlock, bầu hơi, ma ní 1-DOF, Flipper, mặt bích Modular, đai tàu, đà kê gỗ) không t... |
| `src/ui/demo/studio/StudioCameraRigMovements.js` | 190 | 9 chuyển động máy chuẩn Studio Zero-Alloc 60 FPS (3 kiểu Bao Quát Toàn Cảnh FOV 40-48° + 6 kiểu Trung Cận thoáng >=4.05m) với lò xo giảm chấn |
| `src/ui/demo/studio/StudioSightlineAndOcclusionSolver.js` | 208 | Bộ giải cự ly lấy nét theo kích thước chi tiết & quét 360° Raycast (12 cung phương vị × 2 cao độ × chùm 5 tia) chống che khuất 100% và ép lệch >=40° (30-degr... |
| `src/ui/DualHook3DVisualizer.js` | 144 | Lớp vẽ 3D Chế độ 2 Móc Cẩu (Main Hook #1 Vàng + Tail Hook #2 Xanh ngọc), dây cáp phối hợp và hoạt ảnh Dựng đứng Upending 0°→90° mượt 60 FPS |
| `src/ui/DualHookUiController.js` | 186 | Bảng điều khiển Chế độ 2 Móc Cẩu (Dual-Hook / Tandem & Upending 0°→90°) với 2 Biên Móc độc lập trong Tab 5 |
| `src/ui/FailureLabContrastPresets.js` | 125 | Cụm 3 Preset Đối Chứng Trọng Lượng & Va Đập 1 chạm trong Failure Lab (2.25t Rỗng vs 30.48t Đầy, Đứt lệch tâm dây chuyền 32t, Sập hàng 28t xuống Rơ-moóc) |
| `src/ui/FailureLabQuickPopover.js` | 235 | Cụm nút Thử Sự Cố Nhanh 1 chạm (Failure Lab) & 5 lệnh Lab/Faults (đứt 1 nhánh tải lớn nhất, thả rơi 3.5m, kẹt 1 gù RR tự bật moóc, contrast presets) <= 245L |
| `src/ui/FiveTabFlowEnhancer.js` | 112 | Điều phối luồng 6 Tab (3×2) ngăn kéo phải: giữ cụm thao tác Container ở Tab 4 và gom Tab 6 thành 3 mục Accordion 6.1/6.2/6.3 sạch song ngữ |
| `src/ui/HitchAndPlaybookUiController.js` | 197 | Giao diện điều khiển Kiểu buộc dây (Direct/Choker/Basket), Miếng lót góc bảo vệ cáp, Pa-lăng xích chỉnh CoG & 6 Bài mẫu Chuyên gia (Expert Playbooks) trong T... |
| `src/ui/HookEnvelopeUiController.js` | 136 | Điều khiển giao diện Tab 5 "Biên Móc Cẩu Tham Khảo" (User-Defined Hook Reference Envelope: Hook SWL, Max Headroom, DAF, Hook Tare — thay thế hoàn toàn xe cẩu... |
| `src/ui/IsoContainerSelectorUi.js` | 237 | Điều khiển bộ chọn 10 Họ · 35 Mã Container ISO (46 mẫu .glb), 3 kiểu biến thể ngữ cảnh, khóa kích thước ISO 668 & Màu sơn thông minh WCAG 2.1 trong Tab 1 |
| `src/ui/IsoFamilyTabsUi.js` | 208 | Dựng HTML cho bộ chọn 1.1A Container ISO 3.2C (10 Họ · 35 Mã ISO, bỏ dropdown thừa, bật/tắt Thanh ngang nóc Open Top & Màu sơn WCAG 2.1) |
| `src/ui/LiftMission3DVisualizer.js` | 202 | Lớp vẽ 3D Quỹ đạo nâng A→B, Vòng cấm Drop Zone, Dây mồi Tagline, Vật cản Hàng hải và bộ chạy trình diễn A→B mượt 60 FPS |
| `src/ui/LiftMissionUiController.js` | 248 | Bảng điều khiển Lộ trình A→B & Xoay hướng (Lift Mission Planner), Dây mồi Tagline (Line of Fire) & Vật cản Hàng hải trong Tab 6 |
| `src/ui/LiftPlanExportOrchestrator.js` | 157 | Điều phối xuất PDF đa góc nhìn (3D + 3x 2D), đồng bộ modal Lift Plan và render HUD Kiểm Tra An Toàn song ngữ EN/VI |
| `src/ui/RandomScenarioSandboxPanel.js` | 196 | Bảng điều khiển Sandbox Vật lý 6-DOF & Bộ sinh Tình huống Ngẫu nhiên theo Seed (gắn Menu chính & Tab 6 + Hộp đen Chấm điểm) |
| `src/ui/RiggingEquipmentSvg.js` | 145 | Bộ 13 hình minh họa SVG kỹ thuật sạch bản quyền cho Tab 3 (5 loại dây cẩu + 8 phụ kiện) và bố cục 4 tiểu mục 3.1A–3.1D lưới 2 cột |
| `src/ui/services/index.js` | 48 |  |
| `src/ui/SmartRiggingDockController.js` | 248 | Điều khiển Floating Dock Workspace 16:9 & 3 nút Smart Toggle (Flipper, Twistlock 1 nút 2 trạng thái, Cycle Khổ Ngáng 20→30→40→45→2×20ft) |
| `src/ui/structural_damage_hud.js` | 189 | Cầu nối runtime vật lý phá hủy chi tiết 3D, nút công tắc bật/tắt 1 chạm (1A), âm thanh gãy nhẹ và thẻ báo cáo Tổn hại Kiện hàng + gợi ý khắc phục (3A) |
| `src/ui/TabVisualPolishV9.js` | 167 | Điều phối phân cấp Sub-Card 6 Tab, Accordion đóng gọn Tab 1/4/6, chấm LED 6px & vạch Telemetry HUD v9.0 (< 180 dòng) |
| `src/ui/TacticalLoadingController.js` | 199 | Industrial Maritime Command & Steel loading overlay controller (Full-Stage & Compact Bar, 0-freeze GPU compositor) |
| `src/ui/TrailerTwistlockQuickBar.js` | 233 | Cụm điều khiển Mở/Khóa Gù Rơ-moóc (Xe A/B + 4 góc FL/FR/RL/RR độc lập) đồng bộ 2 chiều giữa Floating Dock, Menu chính #top-bar & TransportScenarioPanel |
| `src/ui/TransportHazardHud.js` | 85 | Hiển thị Banner Cảnh báo ĐỎ HUD + Ứng suất Kingpin % + Báo cáo Hư hại rơi đập sàn + còi CC0 khi nhấc dính moóc / bứt gãy chốt Kingpin |
| `src/ui/TransportScenarioPanel.js` | 207 | Bảng điều khiển Phương án Xe Đầu Kéo + Rơ-Moóc với bộ lọc 2 chiều 4/4 cổng (Ro-Ro 3 mảnh, SPMT 1-1), Trọng lượng thực, Ứng suất Kingpin & Khóa gù Twistlock |
| `src/ui/UnifiedPopupOverhaulController.js` | 198 | Điều phối giao diện thống nhất cho Modal Thư viện 3D (Split-Pane <=840px, góc xoay nhanh Preview 4:3, ResizeObserver, gợi ý phân loại & cầu nối nạp tài sản t... |
| `src/ui/UserGuideContentData.js` | 200 | Nội dung Hướng Dẫn Sử Dụng Song Ngữ EN/VI chuẩn thuật ngữ nâng hạ V9.9 (6 mục thực chiến, 0% sai số kỹ thuật) |
| `src/ui/UserGuideModalController.js` | 157 | Popup Hướng Dẫn Sử Dụng Song Ngữ V9.9 dạng Compact Floating Dialog (<=840px), hỗ trợ Dark Command & Light CAD + tìm kiếm nhanh + phím tắt F1/? |
| `src/ui/VisualContrastPopover.js` | 143 | Popover chọn màu tương phản nhanh cho 4 nhóm vật thể 3D (Container, Ngáng/Dầm, Đầu kéo/Moóc, Cáp/Ma ní) + Subtle Edges & Studio Neutral |
| `src/ui/VisualPlanStackSvg.js` | 76 | Bộ sơ đồ minh họa kỹ thuật SVG sạch bản quyền cho Xếp Khối Phương Án (1/2 móc, Ngáng STS, Spreader, Lifting Beam, H-Beam, Cáp 4 nhánh, Choker/Basket, Contain... |
| `src/utils/firestoreSanitize.js` | 39 | Bộ lọc làm sạch dữ liệu Firestore, loại bỏ undefined và trường nhạy cảm, giữ nguyên Timestamp/Date 🔒 |
| `src/utils/localDataStore.js` | 46 | Đọc ghi LocalStorage an toàn chống tràn 5MB và tự gọt ảnh DataURL 🔒 |
| `studio/index.html` | 80 |  |
| `tailwind.config.js` | 12 |  |
| `test/aaa_mechanics_ground_truth.test.js` | 220 | Bộ đối chiếu cơ học giải tích AAA (Tam giác lực, Cân bằng mô-men CoG 3 trục, Chaos 6-DOF thực địa & Kiểm toán 46 .glb + 97 cặp Xe–Moóc chuẩn ISO-Datum) |
| `test/academy_2d_hub.test.js` | 78 | Kiểm thử tự động Cẩm nang Học thuật 2D Công khai (30 mục VI/EN, 16 sơ đồ SVG sạch bản quyền, tìm kiếm & link mở Xưởng 3D) |
| `test/admin_users.test.js` | 56 |  |
| `test/app_check_config.test.js` | 29 |  |
| `test/architecture/characterization_baseline.test.js` | 62 |  |
| `test/architecture/content_and_port.test.js` | 76 |  |
| `test/architecture/domain_facade.test.js` | 26 |  |
| `test/architecture/performance_budget.test.js` | 17 |  |
| `test/architecture/runtime_boot.test.js` | 24 |  |
| `test/assembly.test.js` | 172 |  |
| `test/audio.test.js` | 265 |  ⚠️>250 |
| `test/auth_screen.test.js` | 68 |  |
| `test/brand_decal_and_watermark.test.js` | 101 | Tests cho BrandDecalHelper (shared cached CanvasTexture + decal 3D) và Viewport Watermark cho Free/Trial vs Pro |
| `test/cable_dynamics_xpbd.test.js` | 107 |  |
| `test/cable_whip_recoil.test.js` | 92 |  |
| `test/cad_solid_studio.test.js` | 104 | Golden Test kiểm chứng lõi Visual 3D CAD Studio (10+ khối, khối đùn 2D Extrude, tính CoG theo thể tích với 1 tổng tải trọng chung 3B, Undo/Redo, Mirror, Snap... |
| `test/cargo_labels.test.js` | 63 |  |
| `test/catalog_client.test.js` | 94 |  |
| `test/chain_interlock_and_whip_ccd.test.js` | 158 | Kiểm chứng công thức lồng vòng xuyên lỗ rỗng 0mm xuyên (Hook→Master→Coupling→Xích), làm mượt xích chùng Laplacian+Resampling & CCD cáp đứt hình Hộp + Hình Tr... |
| `test/chaos/fleet_pair_static_audit_full.chaos.mjs` | 24 | Fleet-Pair Static Audit BẢN ĐẦY ĐỦ (npm run test:chaos): 97 cặp chuẩn ISO-Datum × MỌI hàng đại diện hợp lệ (20ft, 40ft, 45ft, tank, flat rack), đặt yên 10 s... |
| `test/chaos/vitest.chaos.config.mjs` | 14 | Cấu hình Vitest riêng cho bộ test:chaos (bộ kiểm dài, không chạy trong npm test/auto_verify mặc định): chỉ nhận file test/chaos/**/*.chaos.mjs |
| `test/cms_data.test.js` | 187 |  |
| `test/cog_gizmo_drag.test.js` | 131 |  |
| `test/cog_tilt_stability.test.js` | 231 |  |
| `test/custom_cargo_composer.test.js` | 66 | Golden Test cho CustomCargoSchema (tính CoG gia quyền theo khối con, hộp bao, tai cẩu) và CustomCargoMeshBuilder (dựng lưới Three.js + padeye) |
| `test/custom_slings.test.js` | 712 |  ⚠️>300 |
| `test/demo_mode_beat_sync.test.js` | 242 | Kiểm chứng Demo 3D Zero-Rebuild 60 FPS: Time-Lapse 19s, 4 chế độ camera Frustum-Fit <=0.22 rad/s, Mouse Override theo Hồi, Show-Then-Hide, S-Curve & giữ nguy... |
| `test/deployment_environment.test.js` | 21 |  |
| `test/dual_hook_tandem_upending.test.js` | 75 | Golden Test kiểm chứng cân bằng tĩnh học 2 Móc Cẩu (Dual-Hook Tandem & Upending 0°→90°), quá tải độc lập từng móc & va chạm đuôi sàn |
| `test/elastic_four_point_torsion.test.js` | 79 |  |
| `test/engineering.test.js` | 410 |  ⚠️>300 |
| `test/equipment_bridge_and_cad_vault.test.js` | 39 | Kiểm thử cầu nối lắp dụng cụ 1 chạm vào 3D & cảnh báo hạn kiểm định |
| `test/feature_locks_cms.test.js` | 63 | Tests cho Dynamic CMS Feature & 3D Asset Locks (system_config/feature_locks 3-state resolution & matrix HTML) |
| `test/feedback_mailto.test.js` | 144 |  |
| `test/firestore-rules-emulator.mjs` | 351 |  ⚠️>300 |
| `test/firestore-rules-trial-cms.mjs` | 55 | Emulator test bo sung cho rules 24h trial_devices anti-abuse va system_config/feature_locks |
| `test/flatrack_oog_beam_containment.test.js` | 223 | Bộ 3 Golden Tests khóa chặt 4 lỗi video thực tế: Flat Rack + OOG không xuyên đáy/đâm chéo chữ X, Spreader/H-Beam/Basket 2 thanh không rơi xuyên nóc hàng & kh... |
| `test/force_vector_field.test.js` | 54 |  |
| `test/four_point_lift_reference.test.js` | 93 |  |
| `test/golden_physics_invariants.test.js` | 147 | Complete Golden Physics, v3.4 Zero-Regression & v4.0 3-Phase Invariants Gate (UI/UX, Port Protocol, Dry/Wet Friction, D/d, Relative Deformation, GPU Adaptive... |
| `test/graphics.test.js` | 113 |  |
| `test/h_style_lifting_beam.test.js` | 191 | Kiểm thử vàng cấu tạo H-Style Lifting Beam 4 góc và 4 tổ hợp liên kết Trên/Dưới |
| `test/helpers/glb_fleet_test_loader.js` | 107 | Node GLTFLoader + MeshoptDecoder helper for loading real transport fleet GLBs & measuring wheel/rim concentricity |
| `test/hierarchical_naming.test.js` | 168 |  |
| `test/hitch_playbooks_and_b2b_inspection.test.js` | 89 | Golden Test kiểm chứng Kiểu buộc Hitch (Direct/Choker/Basket), Pa-lăng xích chỉnh CoG, 6 Bài mẫu Chuyên gia và Kế hoạch Kiểm định Kho B2B |
| `test/hook_envelope_engine.test.js` | 115 | Golden Test kiểm chứng lõi Biên Móc Tham Khảo (HookEnvelopeEngine), alias thương hiệu trung tính và bộ lọc âm thanh CC0 Enterprise |
| `test/hybrid_handover_hoist.test.js` | 152 | Bộ Golden Tests kiểm chứng Seamless Hybrid Handover: bật ⚡ Vật lý 3D + Kéo lên 3m không sụt góc (< 0.5°), L0 bất biến 100%, nghiêng < 0.5°; cắt 1 cáp chuyển... |
| `test/i18n_keys.test.js` | 56 |  |
| `test/inclined_lashing_slide.test.js` | 67 |  |
| `test/industrial_pbr_materials.test.js` | 96 |  |
| `test/ip_and_trademark_guard.test.js` | 100 | Chốt chặn kiểm thử tự động bản quyền thương hiệu, tuyên bố miễn trừ kỹ thuật và ghi nguồn nhạc Demo cho SafeLift3D 3.0 |
| `test/iso_containers_glb_upgrade.test.js` | 249 | Bộ kiểm thử tự động toàn diện SafeLift3D 3.2 (10 Họ · 35 mã ISO · 46 .glb v8.0, khóa cứng ISO 668, Pallet-Wide 2.5m/2.438m, bạt động 28U1, Hard-Top, bảo vệ t... |
| `test/jobsite_lashing_follow_regression.test.js` | 164 | Kiểm thử hồi quy 3D đà gỗ/độ dốc/tấm lót Tab 6, dây chằng Flat Rack ôm sát & đứt tự nhiên, và Camera Follow. |
| `test/kit_governance_and_scripts.test.js` | 124 | Kiểm thử tự động toàn diện hệ thống quản trị AI Starter Kit Pro V9.9 Thuần-Plugin (ngân sách Rule 24KB, pointer AGENTS/GEMINI/Cursor, đủ 21 Skills/Rules, bộ... |
| `test/liftplan.test.js` | 153 |  |
| `test/load_path_gravity.test.js` | 62 |  |
| `test/localized_hardware_stress.test.js` | 88 |  |
| `test/mission_tagline_obstacles.test.js` | 82 | Golden Test kiểm chứng Lộ trình A→B (S-Curve + Target Yaw), An toàn Dây mồi Tagline (Line of Fire) & Khoảng hở Vật cản Hàng hải |
| `test/ortho_camera_and_theme_toggle.test.js` | 98 | Kiểm thử chuyển đổi 3D Perspective <-> 2D Orthographic, resize chuẩn và đổi nhanh 1 chạm Dark Studio <-> Light CAD Sheet |
| `test/perf_verdict.test.js` | 146 | Kiểm chứng cổng hiệu năng PASS/FAIL/INCONCLUSIVE: bảng luật thuần + 2 bài ĐỘT BIẾN bắt buộc — (i) chèn chi phí giả ~3 ms/khung phải ra FAIL, (ii) ép CPU bận... |
| `test/performance_idle_and_ram.test.js` | 173 | Bộ test hồi quy chống nặng máy/hú quạt: 60 FPS cap + Smart Idle Sleep, Shadow Freeze + nhận diện iGPU Intel Arc, cache góc mặt đất, cache cáp chùng, Lazy PBR... |
| `test/phase1_core_safety.test.js` | 208 |  |
| `test/physics_destruction.test.js` | 69 |  |
| `test/physics_master_blueprint.test.js` | 524 |  ⚠️>300 |
| `test/physics_truth/helpers/covering_array_gen.js` | 122 | Bộ sinh Pairwise Covering-Array (2-wise IPO tham lam) tất định theo Mulberry32 và tập Holdout cố định cho tầng L3 Physics Truth |
| `test/physics_truth/helpers/fleet_pair_audit.js` | 146 | Lõi Fleet-Pair Static Audit (headless, bước cố định 1/60 s): liệt kê mọi cặp đầu kéo × rơ-moóc hợp lệ theo 4 cổng ISO-Datum SSOT, gắn hàng đại diện, dựng col... |
| `test/physics_truth/helpers/truth_harness.js` | 184 | Bộ khung chạy vật lý Headless Node tất định (KHÔNG WebGL) và hàm đo OBB/AABB xuyên khối chuẩn SI cho Kim tự tháp kiểm thử SafeLift3D v8.1 |
| `test/physics_truth/l0_analytical_benchmarks.test.js` | 208 | Tầng L0 Physics Truth — 9 benchmark giải tích thuần SI (rơi tự do, con lắc, mặt nghiêng khô/ướt, va chạm, bảo toàn năng lượng, cáp tĩnh/chùng/đứt/tách xích)... |
| `test/physics_truth/l1_component_contacts.test.js` | 203 | Tầng L1 Physics Truth — Ma trận tiếp xúc từng cặp tài sản thật (Container×Floor, Container×Trailer 4-gù/1-gù, FlatRack×OOG, Beam×Container, Crate×Floor, Pipe... |
| `test/physics_truth/l1_platform_42p0_oog_tilt.test.js` | 80 | Tầng L1 Physics Truth — Kiểm chứng Platform Container 42P0 × Kiện hàng OOG dưới tải nghiêng lệch tâm & gió giật 19.2 m/s (0 xuyên Base_Frame_Mesh <= 12.0 mm,... |
| `test/physics_truth/l1_production_bridge.test.js` | 213 | Tầng L1 Production-Path (Pha 5B.2) — 6 kịch bản 10s dùng chung ProductionColliderBuilder + RiggingMultibodyBridge phơi bày trung thực cụm lỗi AAA-U1 trên Hea... |
| `test/physics_truth/l2_chassis_landing_interaction.test.js` | 178 | Kiểm chứng định lượng L2 cho SafeLift3D v8.3 (Hạ bãi đất 4 pha vs Rơ-moóc xương 7 pha, trễ 2-DOF Headblock↔Container >0.05s, Over-Travel Slack-Off >=35mm, La... |
| `test/physics_truth/l2_fleet_pair_static_audit_quick.test.js` | 21 | Fleet-Pair Static Audit BẢN RÚT GỌN (chạy trong test:physics, < 60 s): 97 cặp đầu kéo × rơ-moóc tương thích chuẩn ISO-Datum × 1 hàng đại diện, đặt yên 10 s +... |
| `test/physics_truth/l2_scenario_replay.test.js` | 147 | Tầng L2 Physics Truth — Tái lập tất định 4 kịch bản sự cố thực tế từ Pha 0 (Seed #8 UFO gù khóa, Seed #9 pipe treo lơ lửng, Seed #20 FlatRack×OOG, Seed #21/2... |
| `test/physics_truth/l3_covering_array_fuzz.test.js` | 174 | Tầng L3 Physics Truth — Pairwise Covering-Array 55/55 ca chạy vật lý Rapier3D thật (phủ 100% cặp {11 cargo ISO+Project, beam, context, chaosAction, env}) + T... |
| `test/physics_truth/l4_metamorphic_determinism.test.js` | 125 | Tầng L4 Physics Truth — 4 tính chất Metamorphic & Determinism (đối xứng xoay X↔Z, bất biến khối lượng rơi tự do, lặp cùng seed trùng từng khung, hội tụ bước... |
| `test/physics_truth/l4_oracle_u3_mutation.test.js` | 61 | Mutation Test Pha 5D.3 xác minh sửa Oracle AAA-U3 Loại B (<= 8 dòng) KHÔNG làm lọt lỗi UFO đứng im hay nổ Baumgarte vy > 6 m/s |
| `test/physics_truth/l4_pipeline_gate.test.js` | 30 | Kiểm định tự động bộ công cụ Pha 4 (npm run new:physics-feature --dry-run & replay_physics_case.mjs) đảm bảo pipeline vật lý luôn sạch và không tạo file rác |
| `test/physics_truth/v82_sealed_holdout_manifest.json` | 35 |  |
| `test/pipeline.test.js` | 232 |  |
| `test/pretension_nhom_cap.test.js` | 238 | Kiểm thử vàng nút Nhớm Cáp (pretensionRig): kiện chạm đất 0.00m và toàn bộ hệ cáp căng đúng chiều dài thực |
| `test/reference_rules_engine.test.js` | 281 |  ⚠️>250 |
| `test/rigging.test.js` | 1375 |  ⚠️>300 |
| `test/rigging_groups_and_dynamics.test.js` | 84 |  |
| `test/rigging_physics_and_alarms.test.js` | 305 | test/rigging_physics_and_alarms.test.js ⚠️>300 |
| `test/risk_assessment_pdf.test.js` | 66 | Tests cho Dynamic JSA/HSE Risk Assessment Matrix & PDF Branding/Watermark (Trial do dam vs Pro thanh manh) |
| `test/runtime_flags.test.js` | 96 |  |
| `test/rupture_no_pop_and_beam_twist.test.js` | 186 | Bộ Golden Tests khóa chặt 3 lỗi cắt cáp thực tế: Zero Upward Pop (cắt 1-2 cáp lúc bàn giao span > L0 không bao giờ nảy lên y <= y0+0.01, vy <= 0.05 m/s) và T... |
| `test/saas_access.test.js` | 59 |  |
| `test/safelift3d_33_ux_beam_ohf.test.js` | 147 | Bộ kiểm thử Golden Test cho SafeLift3D 3.3 (AutoBeamLengthPolicy, Khung OHF 20/40/45ft & audit 3 .glb 0% thương hiệu, Flat Rack giữ kích thước ISO phủ bì & O... |
| `test/security_headers.test.js` | 48 |  |
| `test/seo_assets.test.js` | 89 | Kiểm thử kỹ thuật toàn bộ 12 trang SEO tĩnh, robots.txt, sitemap.xml, hreflang, JSON-LD và đảm bảo 0 rò rỉ SĐT/email cá nhân |
| `test/seo_mini_tools.test.js` | 69 | Golden Test kiểm chứng 4 công cụ tính nhanh SEO miễn phí khớp chuẩn lõi [LOCKED] và hàm tạo/đọc tham số mở Xưởng 3D 🔒 |
| `test/shared_plan_preview.test.js` | 40 | Kiểm thử tính năng Chia sẻ Link Xem Trước 3D Chỉ Đọc (lọc sạch PII, parse /share/:id, giới hạn 48KB) |
| `test/sim_test_harness.js` | 210 |  |
| `test/simulation.test.js` | 93 |  |
| `test/sling_angle_gizmo.test.js` | 57 |  |
| `test/structural_contact_fracture.test.js` | 157 | Golden Test kiểm chứng lõi vật lý tiếp xúc chịu lực & phá hủy chi tiết 3D (ví dụ gương ô tô 0.08t bị cáp ép gãy rơi chạm sàn y=0, lắp ngáng rộng F=0t an toàn) |
| `test/studio_lighting_and_dpr.test.js` | 76 | Kiểm thử phòng đèn Studio Softbox (RoomEnvironment), preset Dark Studio và bộ điều chỉnh Dynamic DPR |
| `test/tech_grid_floor.test.js` | 52 | Kiểm thử sàn lưới kỹ thuật fwidth (TechGridFloor) và bóng tiếp xúc mềm theo cao độ nâng (SoftContactShadowPlane) |
| `test/telemetry_usage.test.js` | 50 |  |
| `test/tier_entitlements_cms.test.js` | 110 | Kiểm thử Nguồn chân lý Ma trận Gói Dịch Vụ CMS (Free / Trial 24h / Pro / Enterprise), hết hạn Trial và Ngoại lệ riêng từng User |
| `test/trial_access.test.js` | 146 | Unit tests cho trial_access (24h Pro trial, device fingerprint anti-abuse, countdown & expiry) |
| `test/unified_multibody_physics.test.js` | 163 | Golden Tests kiểm chứng Hyper-Realistic Unified Physics Engine (Rapier3D WASM + Two-Way XPBD + Breakable Joints) trên 3 kịch bản: nâng kiện 20t lệch CoG, đứt... |
| `test/unreal_physics_chaos_suite.test.js` | 184 | Bộ kiểm thử Chaos chuẩn Unreal/BeamNG khóa chặt 10 bất biến vật lý mới (đứt quá tải đồng bộ, ShadowFreeze, chống xuyên sàn/dầm, CoG thật, HUD 0 số ma, lăn dố... |
| `test/v3_ruler_drag_hoist_sts_gear_regression.test.js` | 449 | Kiểm thử hồi quy 6 nâng cấp mới: bỏ cục tời khi tắt cẩu 3D, kéo đặt thước 3D & bắt Điểm Đỏ cáp/ma ní, dblclick Hạ/Kéo, mở khóa chỉnh cáp, hết giật STS Direct. ⚠️>300 |
| `test/v4_real_wiring_integration.test.js` | 110 | Integration Tests kiểm chứng đấu nối thật toàn bộ SafeLift3D v4.0 (ma sát mưa Rapier3D, biến dạng móp đỉnh lưới dent_* + decal sàn + khôi phục Reset, EffectC... |
| `test/v47_multitier_and_perf.test.js` | 150 | Kiểm chứng hồi quy v4.7: Cơ học Dầm Nhiều Tầng (spatial8/inline8), Đồng bộ Ma sát mưa & Tagline normal_hoist, và Tối ưu 60 FPS (Shadow Casters < 1200 & Zero-... |
| `test/v52_iso6346_inspector_and_surface_lock.test.js` | 153 | Bộ kiểm thử Golden định lượng SafeLift3D v5.2 (ISO 6346 Mod-11 trên 35 mã, 0mm đè cửa sau 4 khoang, 0mm bay & né thang ISO Tank, 16 Anatomy Hotspots 0 shadow... |
| `test/v53_aaa_transport_multibody_physics.test.js` | 182 | Bộ kiểm thử Golden định lượng AAA SafeLift3D v5.3 (Trọng lượng thực 18+32, Khớp Kingpin <=25mm, 0mm chìm sàn, 2 xe A/B không xuyên & Bứt gãy Kingpin + Móp +... |
| `test/v54_strict_coupling_and_35iso_tags.test.js` | 201 | Golden Tests định lượng SafeLift3D v5.4 — Kiểm toán 100% Ma trận Khớp Nối 4/4 Cổng (0mm xuyên lốp/gầm, Ro-Ro 3 mảnh, SPMT 1-1), Đủ 35/35 Mã ISO, Biển CSC/Tan... |
| `test/v58_sts_complete_6family_suite.test.js` | 184 | Golden Tests SafeLift3D v5.8 — Xóa sạch 100% STS cũ, kiểm chứng đủ 6 dòng QC/STS từ STS.html, Force Chain sống, Pad-Eyes <=4mm, 0% thương hiệu & <250L |
| `test/v59_perf_iso_sts_lab_and_parabolic_demo.test.js` | 205 | Golden Tests v5.9 kiểm chứng 60 FPS STS (Singleton PBR <2ms, Lazy Build, shadowCasters<=85, Idle Sleep, xóa 3 file v5.7), ISO .glb thật Tab 3 & Demo Parabol... |
| `test/v60_suspension_16x9_contrast_and_geo.test.js` | 183 | Golden Tests v6.0 kiểm chứng Quỹ đạo Parabol 4-5m & Demo 10 Hz, Hệ thống treo rơ-moóc (+5..10cm / -5..10cm, bánh Y=0), Smart Toggle, Tương phản 4 nhóm & SEO/... |
| `test/v61_cargo_datum_truck_physics_autocontrast_16x9.test.js` | 193 | Golden Tests v6.1 kiểm chứng Điểm nâng Cargo-Centric (STS ↔ Hook + Unlock Interlock), Nhún 3-DOF độc lập Xe A/B, Auto-Contrast WCAG & Bố cục Full-Width 16:9 |
| `test/v62_trailer_twistlock_dock_sts_demo_sync.test.js` | 145 | Golden Tests v6.2 kiểm chứng Mở/Khóa Gù Moóc Xe A/B + 4 góc + chặn mở khi treo, Khóa tương thích moóc 40/45ft, Demo Hồi 4 STS 4 cáp & Cinema Demo HUD |
| `test/v70_aaa_autonomous_multibody_and_random_seeds.test.js` | 197 | Chaos Monte-Carlo Golden Tests v7.0 (50 hạt giống ngẫu nhiên seed=1..50 trong Rapier3D WASM, UniversalSocketAndLockGraph ISO 1161 250kN, N-body Contact Pairs... |
| `test/v72_trait_driven_port_demo_choreography.test.js` | 188 | Kiểm chứng định lượng 10 tổ hợp nghiệp vụ cảng SOP v7.2, bộ nội suy AAA, âm thanh CC0, ngữ pháp 6 cỡ cảnh & phục hồi 100% khi Esc |
| `test/v74_physics_demo_and_failure_lab.test.js` | 70 | Kiểm thử đơn vị cho v7.4 PhysicsDrivenDemoAdapter (Hook-Driven 6 dầm, tự khóa cặp Moóc×Hàng, chọn nhánh tải cao nhất & phục hồi 100%) |
| `test/v75_gravity_beam_and_cargo_spill.test.js` | 79 | Kiểm chứng công thức & bất biến SafeLift3D v7.5.2 (vỡ cục bộ 1:1 kích thước OOG + 0mm xuyên Flat Rack, khoang lạnh Reefer chừa >=0.78m đầu máy lạnh, Open Top... |
| `test/v76_energy_physics_integrity.test.js` | 87 | Kiểm chứng công thức động năng Ek (v7.6), vách đặc 5 mặt 0mm xuyên, cấm cáp dây thun (<=1.012*L0 + CABLE_RUBBER_BAND Watchdog) & Physics Quarantine + giới hạ... |
| `test/v77_adversarial_game_qa.test.js` | 72 | Kiểm chứng 5 luật QA Game khắt khe v7.7 trong AaaWatchdogRules (cửa mở trên không, cửa xuyên sàn, sai vật liệu gỗ, mảnh vỡ/hàng rời lơ lửng, vách FrontSide)... |
| `test/v84_twistlock_17trailers_alignment.test.js` | 142 | Kiểm toán tự động 17 rơ-moóc cẩu hàng × cỡ Container ISO (20/40/45ft): sai số gù<=3mm X/Z/Y, 0 gù tụt cản đèn hậu, đúng 4 gù (0 gù trên BombCart/SPMT), ẩn 10... |
| `test/v86_beat_cinema_demo_and_anticull.test.js` | 162 | Unit tests v9.6 kiểm chứng Prewarm/Anti-Cull/DPR>=1.0, Smart Overlay TTL & Đạo diễn Studio 80-85% Bao Quát Toàn Cảnh đảo hướng mượt + Trung Cận >=4.0m |
| `test/v86b_iso_truck_sts_suspension.test.js` | 93 | Kiểm định khóa cứng 4 sửa lỗi v8.6B: bảo vệ khung/lốp sau đầu kéo, tâm hốc gù 10 moóc ISO & 8 gù Twin-Lift 2x20ft, và nhún giảm xóc 3-DOF |
| `test/v87_beat_grid_and_master_envelope.test.js` | 119 | Golden Unit Tests kiểm chứng Beat-Grid thật (100 BPM / 144.005s), Pre-Roll cơ học, Master Wide NDC <=0.92 & Cự ly lấy nét Studio theo bán kính chi tiết thuần SI |
| `test/v871_demo_physics_rules_and_fsm.test.js` | 145 | Kiểm định đơn vị & Mutation Test đỏ->xanh cho DEMO-P1..P6, LoadCentricDatumDriver và StsDemoStateMachine (v8.7.1 Pha B/C) |
| `test/v872_iso_scale_wheels_flippers_and_seat.test.js` | 92 | Kiểm chứng unit v8.7.2: hệ quy chiếu tỷ lệ ISO cố định, đồng đều bánh xe 1.05m (không cắt đôi lốp), thứ tự cụp/nhấc Flippers STS & khóa chống thả container l... |
| `test/v91_flexible_demo_motion_guard.test.js` | 95 | Kiểm thử đơn vị thuần SI cho FlexibleDemoMotionGuard v9.1 (khóa trần móc <=21.2m, giới hạn v/a/jerk hookTarget, mượt CoG <=0.28 m/s & định cỡ WLL/MBL tổng tả... |
| `test/v91_iso_datum_ssot_and_sts_ohf_alignment.test.js` | 100 | Golden Test định lượng v9.1 kiểm toán Cây thước gốc Container ISO 1:1 (ISO-Datum SSOT): 6 dòng Ngáng STS, 3 Khung OHF, AutoBeamLengthPolicy khớp lỗ gù ISO 11... |
| `test/v92_aaa_graphics_governor_shadows_and_quay.test.js` | 266 | Kiểm toán định lượng Chặng 4 SafeLift3D v9.2 (Governor >= 40 FPS khóa DPR >= 1.0 + Anisotropy 16x + trễ 38 FPS/2.5s chỉ hạ AO 0.5x, bóng Mặt trời 2048 Texel-... ⚠️>250 |
| `test/v92_fleet_wheels_and_true_suspension.test.js` | 256 | Kiểm toán định lượng Chặng 2 SafeLift3D v9.2 (Bánh xe đơn/đôi ~1.05m & sàn thấp 0.76-0.85m cho 18 Đầu kéo + 32 Rơ-moóc, 0.0mm lún gù Twistlock, Bầu hơi nén/p... ⚠️>250 |
| `test/v92_iso_markings_and_forklift_gate.test.js` | 213 | Kiểm toán định lượng Chặng 1 SafeLift3D v9.2 trên đủ 35 mã ISO & 46 file .glb (Forklift Pocket Gate hình học thật, High-Cube >=2.89m, Tank IMDG vs Foodstuffs... |
| `test/v92_mechanical_rigging_hardware_kinematics.test.js` | 211 | Kiểm toán định lượng Chặng 3 SafeLift3D v9.2 (Ma ní thép rèn + chốt 4 phần + Padeye vảy hàn, khớp bản lề 1-DOF <=2mm rũ trọng lực/thẳng phương lực, bẹn cáp T... |
| `test/v93_aero_drag_hoist_inertia_and_cascade_snap.test.js` | 105 | Kiểm chứng Chặng 2 v9.3 — Bảo toàn L0.1 rơi tự do -9.81 m/s², lực cản khí động học vật nhẹ/nặng, quán tính tời 2.25t vs 30.48t, xung phanh rùng & đứt cáp dây... |
| `test/v93_plastic_impact_denting_and_chassis_shock.test.js` | 149 | Kiểm chứng Chặng 3 & 4 v9.3 — Nảy đàn-dẻo Thornton (e <= 0.04 @ 30.48t vs >= 0.14 @ 12kg), móp hướng 3D & nghiền đà gỗ + phục hồi < 0.0001m khi Reset, nhún 2... |
| `test/v93_realistic_mass_chain_and_random_bounds.test.js` | 106 | Kiểm chứng Chặng 1 v9.3 — Chuỗi khối lượng thực tế 35 mã ISO & hàng dự án theo thể tích×tỷ trọng, Ten-xơ rỗng/đặc và kiểm toán 100 seed Random (0 phi thực tế) |
| `test/v93_studio_demo_dna_and_6archetypes.test.js` | 115 | Kiểm chứng DemoSceneDnaScanner trên 8 cấu hình đối lập (có xe/không xe/STS/OHF/Modular/Đai tàu/Bồn/Thùng gỗ), 6 Archetypes khớp Beat <=25ms & Raycast 360° ch... |
| `test/v94_loading_pruner_batcher_and_vfx_pool.test.js` | 199 | Quantitative verification for v9.4 Loading UX, Interior Polygon Pruner, Static Batcher, 1080p Pixel Budget, and 2-Draw-Call VFX Pool |
| `test/v95_natural_quay_zero_jitter_and_edge_kink.test.js` | 204 | Kiểm định định lượng SafeLift3D v9.5 (Bãi bê tông tự nhiên, 0 tấm nền chữ nhật dưới hàng, vạch chữ L sơn +1.5mm, props R>=25m <=4 draw calls, Zero-Jitter 180... |
| `test/v96_demo_rigging_chain_coherence.test.js` | 213 | Kiểm định định lượng Chặng 2/3 v9.6: SlingStaticDrawCache 0 đóng băng khi Demo chạy, chống lật bản lề ma ní 180f khi T=0 tức thời & chuỗi Cáp-Ma ní-Tai cẩu k... |
| `test/v97_founder_7defects_mechanical_visual_fixes.test.js` | 242 | Kiểm định định lượng 7 lỗi thực tế SafeLift3D v9.7 (Xích-Ma ní-Normal lock Normal+Demo, Chắn bùn-Bolster khít sàn, Lab&Faults, Bạt OpenTop 22U1, Tem ISO Tank... |
| `test/v98_founder_10defects_physics_sts_sky_branding.test.js` | 192 | Kiểm chứng định lượng 10 lỗi thực tế SafeLift3D v9.8 (vặn H-Beam, ma ní 0° & rũ, cáp chùng tỳ khối & wire U mượt, cửa công hướng xuống & móp tại chỗ, OHF/LED... |
| `test/v99_founder_10defects_rigging_fleet_waterfront.test.js` | 197 | Kiểm định định lượng 10 lỗi Founder SafeLift3D v9.9 (Ma ní Spreader, Dầm ngồi khít bạt/OOG, Xích chùng 0mm xuyên bạt/vách/sàn, Tem bồn né vòng inox, Đổ hạt t... |
| `test/v991_waterfront_bollards_twin_sts_demo_and_trailer_pitch.test.js` | 152 | Kiểm định 6 lỗi v9.9.1 (mặt nước/chân trời/cọc bích 20m, chống rung cáp Demo & Time-Lapse mượt 60Hz, Twin/Tandem STS gù giữa 0.000m & đuôi moóc 3 trục trĩu x... |
| `test/v993_demo_cable_wrap_matte_fleet_and_30m_safety_zone.test.js` | 180 | Kiểm định v9.9.3 (0mm xuyên cáp tầng trên/dưới qua OOG Demo, chắn bùn cao su đen lì & thép khung lì trên GLB thật, vành đai côn 30m + điều phối viên + hải âu) |
| `test/v994_version_bilingual_gmail_gate_and_pdf_report.test.js` | 244 | Kiểm định tổng hợp V9.9 (phiên bản, font Tiếng Việt chuẩn, Hướng dẫn sử dụng song ngữ, Gmail Gate, bộ đếm Zero-PII & PDF đa góc nhìn) |
| `test/v995_slack_drape_40ft_rule_preview_and_audio.test.js` | 144 | Kiểm định tổng hợp V9.9.5 (chống vồng ngược cáp chùng, luật cấm công >=40ft có hàng, khung 3D Academy cỡ lớn 0 nhảy trang & âm thanh tời ù ù / đứt cáp tách) |
| `test/v996_flatrack_gallery_header_swl_and_ux.test.js` | 118 | Kiểm định tổng hợp V9.9.6 (đà gỗ + lashing khít sàn Flat Rack 0mm, 8 hình Gallery, header cố định + đếm truy cập + Vào Không Gian Giả Lập & SWL mặc định 12t/... |
| `test/v997_per_item_gear_market_sizing_ramshorn_and_port_slings.test.js` | 162 | Unit tests V9.9.7 — per-item 3D pick/edit isolation, market SWL sizing, SL-CHB65/HB65 360 swivel & port stock integer slings |
| `test/workspace_data.test.js` | 155 |  |
| `tools/cog-asymmetric-lift/index.html` | 40 |  |
| `tools/ground-bearing-pressure/index.html` | 39 |  |
| `tools/rigging-wll-lookup/index.html` | 40 |  |
| `tools/sling-tension-calculator/index.html` | 43 |  |
| `vercel.json` | 10 |  |
| `vi/cam-nang/index.html` | 90 |  |
| `vi/cong-cu/kiem-tra-lech-trong-tam-cog/index.html` | 40 |  |
| `vi/cong-cu/tinh-ap-luc-nen-chan-chong-cau/index.html` | 39 |  |
| `vi/cong-cu/tinh-luc-cang-cap/index.html` | 40 |  |
| `vi/cong-cu/tra-tai-trong-cap-xich-ma-ni/index.html` | 40 |  |
| `vi/index.html` | 198 |  |
| `vi/thu-vien-mau/index.html` | 38 |  |
| `vite.config.js` | 199 | Cấu hình Vite đa trang (MPA), bundle virtual:lifting-sim và dev middleware SPA / /api/visits |
