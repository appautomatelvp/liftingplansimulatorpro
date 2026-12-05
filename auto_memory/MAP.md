# BẢN ĐỒ DỰ ÁN (TỰ SINH — KHÔNG SỬA TAY)
Cập nhật: 2026-12-05 18:57 | Nhánh: feat/safelift3d-v4-aaa-upgrade | Commit cuối: 7c03087 feat(v4-phase3): adaptive GPU 3A, dry/wet friction & D/d, mesh denting, CC0 audio, dual-hook & Free PDF 4A (36 minutes ago)
Tổng: 500 file, 89733 dòng. 🔒 = file [LOCKED]. ⚠️ = file sắp/đã quá 300 dòng.

## ⚠️ Cần tách (quá 300 dòng)
- app/index.html (3060 dòng)
- e2e/layout.spec.js (319 dòng)
- scripts/generate_port_assets.js (477 dòng)
- src/core/AssemblyEngine.js (433 dòng)
- src/core/AssetManager.js (325 dòng)
- src/core/AssetPipeline.js (333 dòng)
- src/core/AssetSpecs.js (446 dòng)
- src/core/ElasticSlingEngine.js (450 dòng)
- src/core/EngineeringEngine.js (661 dòng)
- src/core/HullOptimizer.js (322 dòng)
- src/core/LiftPlanModel.js (1089 dòng)
- src/core/RiggingDictionary.js (434 dòng)
- src/core/SimulationEngine.js (560 dòng)
- src/graphics/ElevationRulerTool.js (304 dòng)
- src/graphics/JobsiteSiteVisuals.js (313 dòng)
- src/graphics/SceneRenderer.js (356 dòng)
- src/i18n/keys.js (598 dòng)
- src/rigging/ReplayRecorder.js (302 dòng)
- src/rigging/RiggingPhysicsSolver.js (700 dòng)
- src/sim/audio.js (725 dòng)
- src/sim/cargo/containers_iso.js (1456 dòng)
- src/sim/cargo/shell_rebuild.js (611 dòng)
- src/sim/compliance.js (633 dòng)
- src/sim/dynamics.js (848 dòng)
- src/sim/library/core.js (662 dòng)
- src/sim/library/parsers.js (646 dòng)
- src/sim/physics/flatrack_payload.js (657 dòng)
- src/sim/physics/footprint_rig.js (849 dòng)
- src/sim/physics/hoist_contacts.js (1118 dòng)
- src/sim/physics/step_engine.js (912 dòng)
- src/sim/plan_wizard.js (650 dòng)
- src/sim/rigging/draw_update.js (916 dòng)
- src/sim/session/prelift_reset.js (1165 dòng)

## 🔒 File đã khóa [LOCKED]
- src/seo/mini_tools_engine.js

## Danh sách file
| File | Dòng | Mục đích |
|---|---|---|
| `academy/index.html` | 79 |  |
| `app/index.html` | 3060 |  ⚠️>300 |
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
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/00_HUONG_DAN_NHANH.md` | 25 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/01_MASTER_BOOTSTRAP_PROMPT.md` | 37 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/plans/CONTEXT_ADDENDUM_V4.md` | 3 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/plans/MASTER_PLAN_V4_3_PHASES.md` | 77 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/rules/safelift3d_v4_autonomous_rules.md` | 55 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/rules/safelift3d_v4_physics_invariants.md` | 53 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/asset-manifest.schema.json` | 311 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/example_shackle_25t.manifest.json` | 106 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/example_transformer_66t.manifest.json` | 190 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/ui_ux_popup_overhaul_spec.md` | 53 |  |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/tests_templates/e2e_aaa_visual_self_check.spec.js` | 75 | Autonomous Playwright E2E Self-Check for SafeLift3D v4.0 (verifies compact non-obstructive popups, no stretched inputs/buttons, proper 3D preview aspect, 0 VI/EN leaks, /studio/ 5 stations & GPU Adaptive) |
| `docs/SafeLift3D_v4_Upgrade_Kit_v2/tests_templates/golden_physics_invariants.spec.js` | 83 | Golden Physics & Engineering Invariants Gate for SafeLift3D v4.0 (protects v3.4 OHF/46-GLB/FlatRack-20ft + locks Port Protocol, dry/wet friction, D/d derating, relative deformation & Free PDF Watermark) |
| `docs/SECURITY_THREAT_MODEL.md` | 110 |  |
| `docs/SEO_SEARCH_CONSOLE_GUIDE.md` | 33 |  |
| `docs/ui-id-registry.md` | 453 |  |
| `docs/UPGRADE_PLAN_V2_FOR_FLASH.md` | 269 |  |
| `docs/UPGRADE_PLAN_V3_SUPPLEMENT.md` | 181 |  |
| `e2e/auth.spec.js` | 227 |  |
| `e2e/cad-studio.spec.js` | 69 | Kiểm thử E2E trên Chromium thật cho Xưởng Thiết Kế Khối 3D Trực Quan (Visual 3D CAD Studio: Gizmo, 10+ khối, Sketch 2D Extrude, 1 tổng tải trọng 3B, Undo/Redo, Đưa thẳng lên Cẩu 3D) |
| `e2e/cms-roles.spec.js` | 106 |  |
| `e2e/emulator_helpers.js` | 65 |  |
| `e2e/layout.spec.js` | 319 | Check that an element is actually visible and not clipped or covered. ⚠️>300 |
| `e2e/saas-accessibility.spec.js` | 151 |  |
| `e2e/safelift3d_31b.spec.js` | 97 | Kiểm thử E2E trên Chromium thật cho SafeLift3D 3.1B+3.1C (mặc định Ẩn Hết, CAD Edges đồng nhất, Flat Rack gập vách 0mm xuyên OOG, Reefer 40ft, màu tương phản nền & Cẩm nang 17 khối ảnh 3/4 xoay 3D) |
| `e2e/safelift3d_32_iso_library.spec.js` | 294 | Kiểm thử E2E thực tế trên Chromium cho SafeLift3D 3.2 (10 họ · 35 mã ISO · 46 .glb, khóa cứng kích thước ISO 668, 42R1/L5R1, 28U1 bạt động, 42U6 mở/đóng nắp, 22P1, 4EG1, 22T8/42T6 bồn trắng, Cẩm nang 3D & 0 lỗi console) ⚠️>250 |
| `e2e/safelift3d_v4_aaa.spec.js` | 151 | Autonomous Playwright E2E Self-Check for SafeLift3D v4.0 Phase 1 (verifies compact non-obstructive popups <=900px, inputs <=240px, buttons <=260px, 4:3 preview aspect <=2.2, zero alias cards & zero VI/EN leaks) |
| `e2e/seo-and-platform.spec.js` | 114 | Kiểm thử E2E trên Chromium thật cho SEO song ngữ (/ & /vi/), 4 công cụ tính miễn phí, Thư viện mẫu (/gallery/) và Nền tảng 3D Cargo Composer (/app/) |
| `e2e/structural-fracture.spec.js` | 88 | Kiểm thử E2E trên Chromium thật cho Vật lý Va chạm & Gãy rơi chi tiết 3D (ô tô bị cáp ép gãy gương rơi chạm sàn + HUD báo cáo tổn hại + CAD Studio gắn độ bền chi tiết) |
| `e2e/unified-physics.spec.js` | 28 | Kiểm thử trình duyệt Chromium xác nhận chế độ Vật lý 3D hợp nhất duy nhất luôn bật mặc định (không chia nút Bật/Tắt gây nhiễu) và chạy sạch không lỗi console/WASM |
| `eslint.config.js` | 23 | Flat ESLint config — architecture gates for app/domain layers (optional eslint install). |
| `firebase.json` | 29 |  |
| `firestore.rules` | 307 |  |
| `gallery/index.html` | 37 |  |
| `index.html` | 197 |  |
| `jsconfig.json` | 19 |  |
| `package.json` | 42 |  |
| `playwright.auth.config.js` | 28 |  |
| `playwright.config.js` | 45 |  |
| `postcss.config.js` | 6 |  |
| `public/loading-screen-init.js` | 28 |  |
| `public/safelift3d-icons/README.md` | 29 |  |
| `README.md` | 81 |  |
| `scripts/architecture-gate.mjs` | 45 |  |
| `scripts/audit-container-glbs.mjs` | 138 | Script kiểm toán nhị phân trực tiếp 46 file .glb Container ISO v8.0 (Box3 thực tế, trục dài, minY, deckTopY, vật liệu & quét thương hiệu thứ 3) |
| `scripts/auto_backup.ps1` | 97 | BACKUP KÉP: ZIP (HHmmddMMyyyy) + NHÁNH GIT NHÁP — chạy TRƯỚC khi nhờ AI làm việc lớn |
| `scripts/auto_check.ps1` | 128 | KIỂM TRA SỨC KHỎE DỰ ÁN (AI chạy cuối mỗi việc). Chỉ ĐỌC, không sửa gì. |
| `scripts/auto_cloud.ps1` | 305 | KIỂM TRA & LIÊN KẾT TÀI KHOẢN CLOUD CỦA THƯ MỤC DỰ ÁN (CHỐNG PUSH / DEPLOY NHẦM NICK) |
| `scripts/auto_log.ps1` | 37 | GHI NHẬT KÝ THAY ĐỔI vào auto_memory/HISTORY.md (mới nhất ở trên) rồi cập nhật MAP. |
| `scripts/auto_map.ps1` | 101 | SINH BẢN ĐỒ DỰ ÁN: auto_memory/MAP.md  (cây file + số dòng + mục đích + file LOCKED) |
| `scripts/capture-cargo-thumbs.mjs` | 205 | Chụp ảnh tĩnh 2D góc chéo 3/4 (640x400 PNG) chuẩn studio trực tiếp từ 23 khối kiện hàng 3D thật (15 nhóm Container ISO + 8 Hàng Dự Án) cho Cẩm nang 2D |
| `scripts/capture-screens.js` | 56 |  |
| `scripts/check-dist.mjs` | 29 |  |
| `scripts/generate_port_assets.js` | 477 |  ⚠️>300 |
| `scripts/generate-sitemap.mjs` | 55 | Tự sinh file public/sitemap.xml chuẩn Google/Bing kèm cặp đa ngôn ngữ hreflang (en/vi) cho toàn bộ trang SEO của safelift3d.com |
| `scripts/manual_ban_giao.ps1` | 167 | ĐÓNG GÓI BÀN GIAO SẠCH CHO KHÁCH HÀNG (CHỐNG LỘ BỘ KIT, NICK CLOUD, ĐƯỜNG DẪN NỘI BỘ) |
| `scripts/manual_chot_ban.ps1` | 57 | CHỐT TÍNH NĂNG: commit nhánh nháp -> gộp về nhánh chính (main/master) -> gắn tag "stable-..." |
| `src/academy/academy.css` | 189 | Giao diện chuyên biệt cho Cẩm Nang Học Thuật 2D Công Khai SafeLift3D 3.0 (tab chuyên mục, ô tìm kiếm, sơ đồ SVG & nút vào 3D) |
| `src/academy/academy_3d_param_ui.js` | 170 | Dựng và gắn sự kiện hộp điều khiển thống nhất trong Modal 3D Cẩm nang: Trọng lượng, Có hàng/Rỗng, Vách/Bạt/Thanh ngang, OOG 5 chiều độc lập (Flat Rack/Platform) & Open Top OOG |
| `src/academy/academy_3d_scene.js` | 148 | Hàm phụ trợ quản lý cảnh Three.js, giải phóng VRAM triệt để & dựng khung đo L×W×H cho Trình xem 3D Cẩm nang |
| `src/academy/academy_3d_viewer.css` | 106 | Giao diện Modal Trình xem 3D On-Demand cho đủ 23 kiện Cẩm nang 2D (/academy/ & /vi/cam-nang/) |
| `src/academy/academy_3d_viewer.js` | 250 | Trình xem 3D On-Demand cho đủ 23 kiện Cẩm nang (35 mã ISO .glb ?v=8 + 8 Hàng Dự Án + OOG 5 chiều Flat Rack + OOG/Bạt động Open Top), gom cụm điều khiển & chuyển sang /app/ |
| `src/academy/academy_3d_viewer_ui.js` | 218 | Giao diện Modal 3D Cẩm nang: phân loại 10 họ + nút đổi cỡ trực tiếp, bảng ISO 668/6346/1496 đầy đủ, mô tả thiết kế/mục đích/đặc điểm & chỉnh thông số (0 CoG) |
| `src/academy/academy_cargo_profiles.js` | 13 | Facade tra cứu hồ sơ kỹ thuật chi tiết cho 10 họ Container ISO & 8 khối Hàng Dự Án 3D trong Cẩm nang |
| `src/academy/academy_iso_profiles.js` | 173 | Hồ sơ mô tả kỹ thuật song ngữ VI/EN (thiết kế, mục đích chuẩn, đặc điểm đặc biệt & tải sàn ISO 1496) cho 10 họ Container ISO |
| `src/academy/academy_project_3d.js` | 219 | Bộ dựng khối 3D PBR tương tác nhẹ (lazy-import 0 KB lúc tải trang) cho đủ 8 Hàng Dự Án, OOG 5 chiều Flat Rack/Platform & OOG + Bạt động Open Top trong Trình xem 3D Cẩm nang |
| `src/academy/academy_project_profiles.js` | 171 | Hồ sơ mô tả kỹ thuật song ngữ VI/EN (thiết kế, mục đích chuẩn, đặc điểm đặc biệt & dải chỉnh L×W×H/Weight) cho 8 khối Hàng Dự Án 3D |
| `src/academy/academy_renderer.js` | 220 | Bộ dựng giao diện tương tác cho Cẩm Nang Học Thuật 2D Công Khai (chuyển 3 tab, phân loại 10 Họ Container ISO + Hàng Dự Án đồng bộ Xưởng 3D, tìm kiếm tức thì & mở 3D) |
| `src/academy/academy_svg_diagrams.js` | 183 | Bộ sơ đồ kỹ thuật vector SVG 2D tự vẽ 100% của SafeLift3D (sạch bản quyền) minh họa dụng cụ, góc cáp, dầm, container, CoG và dây mồi |
| `src/academy/cargo_standards_data.js` | 9 | Tổng hợp đủ 17 nhóm Quy chuẩn Container ISO (đủ 17 mã / 23 .glb) & Hàng Dự Án 3D song ngữ VI/EN cho Cẩm nang 2D |
| `src/academy/cargo_standards_iso.js` | 8 | Facade gộp đủ 15 nhóm Container ISO chuẩn (10 Họ · 35 Mã ISO · 46 mẫu .glb) cho Cẩm nang 2D |
| `src/academy/cargo_standards_iso_a.js` | 143 | Dữ liệu học thuật song ngữ VI/EN (Phần A — 7 nhóm Container Khô, Offshore 10ft, Lạnh, Mở Nóc, Half-Height & Hard-Top: 17 mã ISO) |
| `src/academy/cargo_standards_iso_b.js` | 163 | Dữ liệu học thuật song ngữ VI/EN (Phần B — 8 nhóm Container Đặc biệt: Flat Rack Gập/Cố Định, Platform, ISO Tank, Bulk/Vent, OpenSide & Pallet-Wide: 18 mã ISO) |
| `src/academy/cargo_standards_project.js` | 155 | Dữ liệu học thuật song ngữ VI/EN cho 8 khối Hàng Dự Án & Cơ Giới 3D (đồng bộ 1:1 với thư viện thiết kế Tab 1) kèm ảnh tĩnh 3/4 |
| `src/academy/gear_anatomy_data.js` | 224 | Dữ liệu học thuật 2D song ngữ VI/EN cho 10 nhóm thiết bị nâng hạ Dưới Móc Cẩu (cấu tạo, nguyên lý chịu lực, kiểm định & mở thực hành 3D) |
| `src/academy/glossary_data.js` | 136 | Dữ liệu học thuật 2D song ngữ VI/EN cho Từ điển Trực quan 12 Thuật ngữ Kỹ thuật Nâng hạ Dưới Móc Cẩu |
| `src/app/boot.js` | 91 |  |
| `src/app/commands/index.js` | 75 |  |
| `src/app/createRuntime.js` | 39 |  |
| `src/app/index.js` | 5 |  |
| `src/app/scenarios/ScenarioRuntime.js` | 62 |  |
| `src/content/catalog/equipment.json` | 47 |  |
| `src/content/catalog/index.js` | 19 |  |
| `src/content/index.js` | 3 |  |
| `src/content/materials/index.js` | 30 |  |
| `src/content/materials/pbr_defs.json` | 40 |  |
| `src/content/scenarios/default_flatrack.json` | 35 |  |
| `src/content/scenarios/index.js` | 17 |  |
| `src/content/scenarios/sts_container_lift.json` | 35 |  |
| `src/core/AnalysisHUD.js` | 106 |  |
| `src/core/AssemblyEngine.js` | 433 |  ⚠️>300 |
| `src/core/AssetLoaders.js` | 195 |  |
| `src/core/AssetManager.js` | 325 |  ⚠️>300 |
| `src/core/AssetManifestSchema.js` | 133 | Chuẩn dữ liệu Lego thuần SI (0 DOM/Three.js) cho cặp tài sản model.glb + manifest.json (validate, serialize & khởi tạo mặc định theo schema v1.0.0) |
| `src/core/AssetPipeline.js` | 333 |  ⚠️>300 |
| `src/core/AssetSpecs.js` | 446 |  ⚠️>300 |
| `src/core/AutoBeamLengthPolicy.js` | 34 | Hàm thuần SI (0 DOM/Three.js) tự động tính chiều dài dầm ngáng (Spreader/Lifting Beam) khớp chuẩn bước gù ISO hoặc mô-đun theo chiều dài kiện hàng |
| `src/core/CadSolidSchema.js` | 257 | Lõi dữ liệu tham số chuẩn SI cho Visual 3D CAD Studio (10+ hình khối, khối đùn 2D Extrude, tổng tải trọng chung 3B, tính CoG theo thể tích, Undo/Redo 50 bước, nhân bản/gương đối xứng — cách ly tuyệt đối khỏi DOM/Three.js) ⚠️>250 |
| `src/core/CraneLoadChartEngine.js` | 281 |  ⚠️>250 |
| `src/core/CustomCargoSchema.js` | 147 | Định nghĩa chuẩn JSON cho kiện hàng 3D ghép khối tham số (box, cylinder, ibeam, skid, frustum), bộ gắn tai cẩu padeye và hàm thuần tính tổng khối lượng, kích thước bao & Trọng tâm CoG thực (Physics Quarantine — không import DOM/Three.js) |
| `src/core/DeformableSteelStructure.js` | 245 |  |
| `src/core/DualHookTandemEngine.js` | 155 | Lõi cân bằng tĩnh học thuần SI cho Chế độ 2 Móc Cẩu (Dual-Hook Tandem Lift & Upending 0°→90°) với 2 Biên Móc Tham Khảo độc lập |
| `src/core/ElasticSlingEngine.js` | 450 |  ⚠️>300 |
| `src/core/EngineeringDisclaimer.js` | 36 | Nguồn chân lý song ngữ cho nhãn Tham chiếu Nguyên lý Cơ học, Tuyên bố Miễn trừ Trách nhiệm Kỹ thuật & Ghi công Nhạc Demo (SafeLift3D 3.0) |
| `src/core/EngineeringEngine.js` | 661 |  ⚠️>300 |
| `src/core/EnterpriseInspectionPlanner.js` | 182 | Lõi quản trị Kho Dụng cụ Doanh nghiệp B2B (đánh giá hạn kiểm định, tự khóa thiết bị quá hạn, xuất Báo cáo Kế hoạch Kiểm định PDF/CSV & Header Method Statement) |
| `src/core/GroundPressureEngine.js` | 238 |  |
| `src/core/HitchAndPlaybookEngine.js` | 185 | Lõi cơ học thuần SI cho 3 kiểu buộc dây (Direct/Choker/Basket), tính rút chỉnh Pa-lăng xích cân bằng CoG và 6 Bài mẫu Chuyên gia (Expert Playbooks) |
| `src/core/HookEnvelopeEngine.js` | 106 | Lõi tính toán thuần SI cho Biên Móc Cẩu Tham Khảo (User-Defined Hook Reference Envelope: Hook SWL, Max Headroom, DAF, Hook Tare — không phụ thuộc bảng tải hãng cẩu) |
| `src/core/HullOptimizer.js` | 322 |  ⚠️>300 |
| `src/core/index.js` | 175 |  |
| `src/core/iso/IsoSpecsSpecial.js` | 145 | Danh mục thông số chuẩn ISO 668 thuần SI (0 DOM/Three.js) cho nhóm Container Đặc biệt: Flat Rack, ISO Tank, Platform, Double Door, Open Side & Pallet-Wide (16 mã ISO) |
| `src/core/iso/IsoSpecsStandard.js` | 186 | Danh mục thông số chuẩn ISO 668 thuần SI (0 DOM/Three.js) cho nhóm Container Tiêu chuẩn, Lạnh, Mở nóc, Half-Height, Hard-Top, Rời & Thông gió (19 mã ISO) |
| `src/core/IsoContainerCatalog.js` | 174 | Nguồn chân lý thuần SI (0 DOM/Three.js) tổng hợp 10 Họ · 35 Mã ISO Container · 46 biến thể .glb chuẩn ISO 668 & ISO 6346 |
| `src/core/LiftMissionEngine.js` | 101 | Lõi tính toán thuần SI cho Lộ trình nâng hạ A → Waypoints → B, nội suy S-Curve mượt và xoay hướng kiện hàng (Target Yaw) |
| `src/core/LiftPlanModel.js` | 1089 |  ⚠️>300 |
| `src/core/LocalizedHardwareStress.js` | 100 | Phân tích ứng suất cục bộ phụ kiện (Pin vs Bow) bọc ngoài standards/hardware.js theo ASME B30.26 |
| `src/core/MaterialFrictionMatrix.js` | 72 | Bảng ma sát cặp vật liệu Khô/Mưa ướt & công thức giảm bền uốn cáp qua cạnh sắc D/d thuần SI (0 DOM/Three.js, SafeLift3D v4.2 Pha 3) |
| `src/core/NeutralBrandAliases.js` | 77 | Bảng ánh xạ tương thích ngược từ ID cũ có tên thương hiệu sang mã kỹ thuật trung tính SafeLift3D 3.0 (không làm hỏng phương án lưu cũ) |
| `src/core/OhfSpecs.js` | 91 | Nguồn chân lý thuần SI (0 DOM/Three.js) cho 3 mẫu Khung Nâng Quá Khổ OHF (Over-Height Frame 20ft/40ft/45ft) gắn dưới Ngáng cẩu STS Spreader |
| `src/core/PhysicalCableSolver.js` | 199 |  |
| `src/core/physics-world/CannonBackend.js` | 185 |  |
| `src/core/physics-world/ConstraintGraph.js` | 158 |  |
| `src/core/physics-world/FixedStepLoop.js` | 73 |  |
| `src/core/physics-world/index.js` | 24 |  |
| `src/core/physics-world/IPhysicsBackend.js` | 106 |  |
| `src/core/physics-world/PhysicsWorldManager.js` | 210 |  |
| `src/core/physics-world/QUARANTINE.md` | 15 |  |
| `src/core/physics-world/RapierBackend.js` | 249 |  |
| `src/core/physics-world/RiggingCompoundColliders.js` | 250 | Xây dựng Compound Colliders chuẩn hình học trong Rapier3D (thuần SI, không DOM/Three.js) cho Flat Rack chữ U (sàn + 2 vách đầu), kiện gỗ OOG độc lập và dầm Spreader/H-Beam để va chạm rắn & chồng đè thật |
| `src/core/physics-world/RiggingMultibodyBridge.js` | 249 | Cầu nối đa vật thể Rapier3D WASM (CCD + FixedStepLoop substeps=6 + Compound Colliders + Hard RopeJoint) xây dựng chuỗi Dynamic Rigid Body (Hook, Shackles, Spreader, Flat Rack U-frame, OOG Payload, Cargo, Sàn/Đà kê) — thuần SI, không DOM/Three.js |
| `src/core/physics-world/Units.js` | 46 |  |
| `src/core/PortCompatibilityEngine.js` | 113 | Bộ giải Giao thức Khớp nối Lego thuần SI (0 DOM/Three.js) kiểm tra ghép cổng PORT_*, dung sai chốt-lỗ, WLL và khoảng cách tiếp xúc thép-thép rA + rB (0mm xuyên) |
| `src/core/RiggingDictionary.js` | 434 |  ⚠️>300 |
| `src/core/RiggingEquipmentCatalog.js` | 55 |  |
| `src/core/RiggingPlanner.js` | 218 |  |
| `src/core/RiskAssessmentReport.js` | 232 | Danh gia ma tran rui ro JSA/HSE dong (Dat nen, Goc Sling, Lech CoG, Gio, Kiem dinh) & Header/Footer/Watermark xuat PDF |
| `src/core/RopeConstraint.js` | 115 |  |
| `src/core/SimulationEngine.js` | 560 |  ⚠️>300 |
| `src/core/standards/belowTheHook.js` | 141 |  |
| `src/core/standards/chain.js` | 160 |  |
| `src/core/standards/hardware.js` | 133 |  |
| `src/core/standards/index.js` | 15 |  |
| `src/core/standards/RiggingRuleEngine.js` | 250 |  |
| `src/core/standards/slingAngle.js` | 81 |  |
| `src/core/standards/steelGrades.js` | 99 |  |
| `src/core/standards/syntheticSling.js` | 112 |  |
| `src/core/standards/wireRope.js` | 101 |  |
| `src/core/StructuralContactEngine.js` | 193 | Lõi vật lý thuần SI tính lực ép tiếp xúc cáp/dầm/sàn lên từng chi tiết nhô ra (F = 2·T·sin(θ/2), F_impact = m·g + m·Δv/Δt), đánh giá 3 ngưỡng an toàn/cong-móp/gãy-rời và sinh gợi ý khắc phục kỹ thuật (Vùng cách ly vật lý — không DOM/Three.js) |
| `src/core/TaglineAndObstacleEngine.js` | 159 | Lõi vật lý & an toàn thuần SI cho Dây mồi (Tagline), Vùng nguy hiểm (Line of Fire / Drop Zone) và Khoảng hở Vật cản Hàng hải |
| `src/domain/cargo/types.js` | 23 | Cargo domain vocabulary (pure). |
| `src/domain/crane/types.js` | 16 | Crane domain vocabulary (pure). |
| `src/domain/index.js` | 9 |  |
| `src/domain/rigging/types.js` | 25 | Rigging domain vocabulary (pure). |
| `src/domain/site/types.js` | 9 | Site / quay domain vocabulary (pure). |
| `src/domain/standards/index.js` | 26 |  |
| `src/graphics/AaaPostAndHdriRig.js` | 112 | Điều phối Đồ họa Siêu thực Thích ứng GPU nối thật với SceneRenderer EffectComposer (Chính sách 3A: iGPU mặc định High 60 FPS tắt SSAO/Bloom; bật EffectComposer GTAO/SSAO + Bloom ở Ultra & Demo; tự hạ bậc nếu FPS < 45 quá 2s) |
| `src/graphics/BrandDecalHelper.js` | 188 | Tạo CanvasTexture tem bản quyền công nghiệp cache 1 lần và gắn decal 3D lên Cần cẩu, Móc cẩu, Dầm/Spreader & Kiện hàng |
| `src/graphics/CadViewportBuilder.js` | 247 | Dựng lưới Three.js PBR cho 10+ loại khối CAD & khối đùn 2D Extrude, viền chọn CAD sắc nét, quả cầu CoG, tai cẩu định hướng theo pháp tuyến và xuất file .GLB/.OBJ/.STL |
| `src/graphics/CargoPartStrengthRegistry.js` | 229 | Tự động nhận diện & gắn thẻ độ bền kết cấu (gương ô tô, sứ máy biến áp, cổ ống bồn áp lực, lan can tàu, khối CAD tự vẽ) cho từng mesh con trên kiện hàng 3D |
| `src/graphics/CoGFaceProjection.js` | 126 | Tạo và cập nhật 6 dấu cắt chữ thập của Trọng Tâm (CoG) chiếu lên 6 mặt ngoài kiện hàng theo thời gian thực |
| `src/graphics/CoGGizmoHelper.js` | 238 | Tay cầm kéo thả 3 trục X/Y/Z cho Gizmo Trọng Tâm (CoG), auto X-Ray và logic kéo màn hình / giữ Shift chỉnh độ sâu theo camera |
| `src/graphics/ContainerPaintAndContrast.js` | 151 | Đổi màu sơn vỏ thép Container 3D (8 màu công nghiệp + màu tự do) & tự động đổi màu chữ Stencil tương phản cao chuẩn WCAG 2.1 trong 0ms |
| `src/graphics/CustomCargoMeshBuilder.js` | 122 | Dựng nhóm lưới Three.js sắc nét chuẩn PBR (có castShadow, underside shading, padeye 3D) từ bản vẽ JSON của CustomCargoSchema |
| `src/graphics/ElevationRulerMath.js` | 117 | Thuật toán bắt điểm 3D cho thước đo cao độ (lưới khối + dây cáp mảnh + ma ní) |
| `src/graphics/ElevationRulerTool.js` | 304 | Vẽ cây thước đo cao độ 3D so với mặt đất, cho phép kéo đặt vị trí và điểm đỏ rà chuột mọi chi tiết. ⚠️>300 |
| `src/graphics/EnvironmentManager.js` | 274 | Quản lý ánh sáng IBL, sương mù chân trời GTA 6, cụm Đèn Pha Cao Áp Khu Vực Làm Việc và đồng bộ Giờ Việt Nam cho cảnh 3D ⚠️>250 |
| `src/graphics/FlatRackWallAnimator.js` | 177 | Điều khiển chuyển động gập/dựng vách đầu Flat Rack mượt mà theo khớp bản lề GLB và bật/tắt thanh kèo nóc (Roof Bows) cho Open Top |
| `src/graphics/ForceVectorField.js` | 122 | Trường mũi tên véc-tơ lực 3D thời gian thực từ CoG & các điểm nối (tái sử dụng pool, không cấp phát mỗi khung hình) |
| `src/graphics/GraphicsToneHelper.js` | 114 | Điều chỉnh và lưu độ sáng tối (Brightness) và tương phản (Contrast) cho khung hình 3D như game |
| `src/graphics/GroundHorizonFade.js` | 46 | Hòa mượt mép ngoài đĩa mặt đất vào màu sương mù chân trời không lộ đường cắt |
| `src/graphics/GtaAtmosphericSky.js` | 234 | Hệ thống Khí quyển tán xạ Rayleigh/Mie chuẩn AAA/GTA 6 theo Giờ Việt Nam thực tế (hết hoàng hôn cam bệt) kèm cụm Đèn Pha Cao Áp Bãi Cảng + Rim Light 3 điểm giữ khu vực làm việc luôn sáng rõ ở chế độ Đêm & Dark Studio |
| `src/graphics/HorizonSkyDome.js` | 135 | Dựng vòm bầu trời HorizonSkyDome dùng khí quyển tán xạ Rayleigh/Mie chuẩn AAA/GTA 6 & đồng bộ Giờ Việt Nam |
| `src/graphics/IdleFrameGovernor.js` | 180 | Bộ điều phối tiết kiệm năng lượng cho laptop (khóa trần 60 FPS trên màn 120Hz/144Hz và tự ngủ 0% GPU sau 1.2s cảnh đứng yên, thức dậy tức thì 0ms khi tương tác) |
| `src/graphics/index.js` | 106 |  |
| `src/graphics/IsoContainerGlbLoader.js` | 225 | Bộ nạp Lazy-Load & cache LRU (tối đa 6 mẫu) cho 46 file .glb Container ISO v8.0: tự chuẩn hóa trục X, căn tâm, bù bản lề cửa bên, đo wood_deck maxY & dọn sạch VRAM |
| `src/graphics/JobsiteSiteVisuals.js` | 313 | Dựng và đồng bộ hình khối 3D cho đà kê gỗ, đệm địa chất độ dốc và tấm lót chân chống cẩu ở Tab 6. ⚠️>300 |
| `src/graphics/ManifestAssetRuntimeLoader.js` | 131 | Bộ nạp tài sản chuẩn Lego (model.glb + manifest.json) vào /app/ từ URL hoặc kho IndexedDB của Xưởng /studio/, gắn thẻ vật liệu dent_*/fragile_* & cổng nối PORT_* 0mm xuyên |
| `src/graphics/OhfFrameLoader.js` | 105 | Bộ nạp Lazy-Load + Cache 3 mô hình .glb Khung Nâng Quá Khổ OHF (20ft/40ft/45ft) và gắn khít 0.000m dưới Ngáng cẩu STS Spreader |
| `src/graphics/OrthoCameraBridge.js` | 218 | Cầu nối chuyển đổi mượt giữa PerspectiveCamera (3D) và OrthographicCamera (Bản vẽ 2D CAD), đồng bộ zoom/resize/raycast, nội suy camera êm và đổi nhanh Dark Studio / Light CAD |
| `src/graphics/pbr/IndustrialWearPBR.js` | 249 | Sinh bản đồ PBR hao mòn công nghiệp mềm mại (radial gradient loang tự nhiên, không ô vuông thô) |
| `src/graphics/pbr/LazyPBRRegistry.js` | 79 | Bộ đăng ký vật liệu PBR nạp lười (Lazy Getter) trên MATS và hàm giải phóng geometry an toàn không phá vật liệu dùng chung |
| `src/graphics/pbr/ProceduralTextures.js` | 296 | Vẽ texture canvas thủ công (bê tông cảng, cáp thép, xích, sling, mặt nước, vạch cảnh báo) ⚠️>250 |
| `src/graphics/pbr/StressPBRMaterials.js` | 177 | Tạo bản đồ PBR thép sơn công nghiệp, thép rèn mạ kẽm và màu ứng suất căng cơ học thời gian thực |
| `src/graphics/pbr/StudioFinishUpgrader.js` | 140 | Bổ sung shader bóng mặt gầm (underside shading), độ sâu clearcoat cân bằng công nghiệp và giảm nhấp nháy moiré theo khoảng cách cho vật liệu PBR |
| `src/graphics/pbr/SurfacePBRUpgrader.js` | 169 | Phủ bản đồ PBR và tạo UV triplanar cho model tải bất đồng bộ và các bề mặt công nghiệp tránh bị trơn nhựa |
| `src/graphics/PBRMaterialFactory.js` | 298 | Nhà máy tạo vật liệu PBR chuẩn công nghiệp hàng hải và đồng bộ không gian màu Three.js r170+ ⚠️>250 |
| `src/graphics/PerformanceOptimizer.js` | 184 | Tối ưu hiệu năng 60 FPS & dọn dẹp bộ nhớ GPU/VRAM: disposeObject3D chống rò rỉ geometry/material/texture, createDomThrottle tiết lưu cập nhật DOM HUD (15-20 Hz), và createAdaptivePerfGovernor giảm tải bóng đổ & DPR khi FPS < 50 |
| `src/graphics/SceneRenderer.js` | 356 |  ⚠️>300 |
| `src/graphics/ShadowFreezeAndGpuProfile.js` | 123 | Nhận diện iGPU laptop (Intel Arc/Iris/UHD, SwiftShader) để tối ưu shadow/DPR và đóng băng Shadow Map khi vật thể đứng yên (Shadow Freeze) |
| `src/graphics/SlingAngleGizmo.js` | 200 | Gizmo 3D cung góc dây cáp tương tác (hover/chọn): đường ngang đứt nét, vector dây, quạt cung xanh/vàng/đỏ, nhãn độ |
| `src/graphics/SmartContainerColorPolicy.js` | 142 | Chính sách chọn màu vỏ Container sát thực tế ngành hàng hải (Reefer chỉ trắng phản nhiệt) & tương phản chủ động theo màu nền Tối/Sáng |
| `src/graphics/SmoothGroundSlope.js` | 106 | Cập nhật góc nghiêng nền dốc mượt 60 FPS trực tiếp bằng transform kèm khối nêm nền 3D động (Zero-Rebuild, hiện khối 3D đầy đủ tức thì từ khung hình 1) |
| `src/graphics/SolidShellSealer.js` | 112 | Bịt kín lõi/đáy rỗng và bật hai mặt vật liệu cho xe 3D và kiện hàng tránh nhìn xuyên |
| `src/graphics/SpecialtyCargoMeshes.js` | 163 | Dựng khối 3D ống thép siêu trường Steel Pipe (OOG) và xe buýt procedural đồng bộ CAD |
| `src/graphics/StudioLightingRig.js` | 248 | Tạo bản đồ phản chiếu IBL phòng đèn hộp Softbox (RoomEnvironment) và bộ điều chỉnh độ nét Dynamic DPR thích ứng giữ 60 FPS |
| `src/graphics/TechGridFloor.js` | 275 | Vẽ mặt sàn lưới kỹ thuật siêu sắc nét bằng shader fwidth (mờ dần về chân trời, tự đổi màu theo Dark Studio / Light CAD) kèm lớp bóng tiếp xúc mềm dưới đáy kiện hàng ⚠️>250 |
| `src/i18n/cargo_labels.js` | 48 |  |
| `src/i18n/cms_keys.js` | 183 | Bộ từ điển song ngữ VI/EN chuyên biệt cho hệ thống CMS Enterprise Command Center |
| `src/i18n/contact_keys.js` | 73 | Bộ từ điển song ngữ VI/EN chuẩn công nghiệp cho hộp thoại Hỗ trợ kỹ thuật & Góp ý |
| `src/i18n/index.js` | 134 |  |
| `src/i18n/keys.js` | 598 |  ⚠️>300 |
| `src/i18n/sim_ui_phrases.js` | 198 | Bảng từ điển bổ sung & chuyển đổi badge động song ngữ Việt–Anh cho mô phỏng 3D và bảng thiết bị |
| `src/i18n/trial_cms_keys.js` | 47 | Từ điển song ngữ VI/EN cho 24h Trial Banner, Modal hết hạn Pro và Dynamic CMS Feature Locks |
| `src/main.js` | 106 |  |
| `src/rigging/BreakableJointFracture.js` | 176 | Gắn các chi tiết dễ gãy (fragile) vào kiện hàng bằng Breakable FixedJoint trong Rapier3D để tự ngắt văng nảy va chạm lẫn nhau khi vượt F_break, kèm móp lưới cục bộ (local vertex denting) cho bề mặt thin_shell |
| `src/rigging/BrokenCableSegmentCCD.js` | 224 | Bộ giải va chạm liên tục (Node + Segment Midpoint CCD) hỗ trợ cả OBB hộp lẫn Hình Trụ (Bồn áp lực/Ống thép) với biên radius+0.03m, Post-Solve Surface Guard, nảy e=0.30, ma sát mu=0.45 & ngủ |
| `src/rigging/BrokenCableWhipXPBD.js` | 243 | Mô phỏng XPBD sóng quật, thu hồi năng lượng đàn hồi và va chạm Node+Segment CCD kèm nảy đàn hồi (e=0.28), ma sát trượt (mu=0.45) & ngủ chống rung cho cáp đứt |
| `src/rigging/CableDynamicsXPBD.js` | 271 | Bộ giải động lực học cáp/xích XPBD chịu kéo, tự va chạm và đứt thu hồi đàn hồi ⚠️>250 |
| `src/rigging/CableMaterialBehavior.js` | 121 | Hành vi vật liệu XPBD (uốn cáp/xích/vải, lực cản gió ½ρCdAv²) và trạng thái bật giật hồi đàn hồi (whipPhase) khi đứt cáp |
| `src/rigging/CableSurfaceWrapSolver.js` | 152 | Quấn đường cáp 4 nhánh quanh vỏ kiện hàng đặc biệt (Biến áp, Bồn, Xe) chống đâm xuyên thân kim loại, tính lực ép hướng tâm 2T*sin(theta/2) và tác dụng mô-men lệch tâm CoG thật trong Rapier3D |
| `src/rigging/CableTelemetryMapper.js` | 166 | Chuẩn hóa dữ liệu telemetry từng nhánh cáp theo node.id/node.name cây phân cấp và công thức góc ngang [0°..90°] |
| `src/rigging/CargoPhysicsProfileRegistry.js` | 229 | Hồ sơ hình học & va chạm chuẩn cho toàn bộ 16+ loại hàng (chiều cao thực trueTopY gồm cổ bồn/sứ/radar/OOG, vị trí đà kê dunnage đúng trục chịu lực & danh sách khối collider ghép) |
| `src/rigging/CargoShapeColliderFactory.js` | 135 | Vật lý lăn thật trên mặt dốc 0-5° cho kiện trụ tròn (ống thép, cuộn thép, bồn áp lực) và đỡ/nghiêng bập bênh/lún đà kê gỗ trên nền đất yếu |
| `src/rigging/CollisionMaterialSolver.js` | 252 | Bộ giải va chạm liên tục (CCD), ma sát cặp vật liệu, độ nảy theo khối lượng và chống xuyên giữa các sợi cáp/xích ⚠️>250 |
| `src/rigging/CompoundColliders.js` | 219 | Bộ collider hợp chất (sub-OBB + Convex vertices), lọc thô AABB và va chạm tinh SAT/CCD chống xuyên tuyệt đối |
| `src/rigging/constraints/CornerProtectorModel.js` | 51 |  |
| `src/rigging/constraints/HardwareConstraint.js` | 236 |  |
| `src/rigging/constraints/UnilateralCableConstraint.js` | 151 |  |
| `src/rigging/CraneTippingAndCollision.js` | 169 | Vật lý cẩu 3D thực tế: tính góc nhấc chân chống/lật cẩu khi quá tải biểu đồ (>100%), chặn va chạm thân cẩu/cabin với kiện hàng (cấm cắt xuyên buồng lái) và quán tính đong đưa khi quay cần Slew |
| `src/rigging/DnvFourPointLift.js` | 137 | Thuật toán chia tải 4 nhánh kết hợp độ mềm xoắn dầm Saint-Venant (GJ) + độ giãn trục cáp (EA) |
| `src/rigging/DynamicMeshDentingEngine.js` | 147 | Động cơ biến dạng móp tôn cục bộ theo σy (dent_*), trầy sơn vertexColors, dán 3D Impact Decal nứt sàn, phát âm thanh CC0 & khôi phục 100% khi Reset (SafeLift3D v4.2 Pha 3) |
| `src/rigging/DynamicRuptureHandler.js` | 242 | Xử lý đứt cáp quá tải (T >= MBL) hoặc cắt cáp thủ công trong chế độ Unified Physics: ngắt ràng buộc lực khỏi TwoWayCableCoupler để Rigid Body rơi/lật 6-DOF thật và kích hoạt sóng quật BrokenCableWhipXPBD kèm va chạm CCD |
| `src/rigging/ElasticFourPointSolver.js` | 133 | Giải phân bố lực đàn hồi 4 điểm dựa trên độ cứng kéo dọc trục cáp (EA) và độ cứng xoắn Saint-Venant của dầm (GJ) |
| `src/rigging/FlatRackLashingPhysics.js` | 234 | Dựng dây chằng Flat Rack ôm khít kiện hàng (không lòi ngang) và mô phỏng đứt tuần tự tự nhiên theo vật lý. |
| `src/rigging/FractureDebrisPhysics.js` | 235 | Quản lý vật lý phá hủy chi tiết 3D thực tế: gãy rời rơi nảy trọng trường 6-DOF, móp biến dạng vỏ mỏng, điểm nóng ứng suất 3D, giải phóng vỏ va chạm & phục hồi khi Reset |
| `src/rigging/HardwareBearingTracker.js` | 64 | Truy vết vị trí dây tựa thực tế trên ma ní (Pin vs Bow) và góc tải lệch bên (side-loading angle) theo ASME B30.26 |
| `src/rigging/HierarchicalNaming.js` | 177 | Thuật toán đệ quy đặt tên cáp & phụ kiện theo Cây Phân Cấp (LP1 -> LP11, LP12 -> LP111...) truy xuất nguồn gốc lực |
| `src/rigging/HStyleLiftingBeam.js` | 188 | Cấu tạo 3D và thông số khớp nối H-Style Lifting Beam (tùy chọn trên Direct Hook/2-Cáp và dưới 4-Cáp/Twistlock) |
| `src/rigging/ImpactDestructionFX.js` | 190 | Hệ thống phá hủy & va đập chuẩn Unreal/BeamNG: tính Hư Hại % theo động năng rơi 0.5*m*v^2, tia lửa kim loại & bụi bê tông InstancedMesh zero-GC, đứt dây chằng OOG trực quan |
| `src/rigging/index.js` | 59 | src/rigging/index.js |
| `src/rigging/InextensibleCableGuard.js` | 93 | Bộ bảo vệ chiều dài bất biến cho cáp/xích (cấm giãn như dây thun: tính lực dọc trục thật theo độ giãn và kích hoạt đứt quá tải MBL khi bị kéo giằng vượt giới hạn đàn hồi) |
| `src/rigging/LoadPathGravity.js` | 163 | Kết nối đường tải trọng lực (rơi tự do g=-9.81 khi mất cáp), mô-men lật τ=r×mg trên mặt đỡ và võng uốn dầm Euler-Bernoulli |
| `src/rigging/PartContactDetector.js` | 194 | Phát hiện va chạm 3D thực thời giữa từng sợi dây cáp đang căng, dầm ngáng và mặt sàn lên từng bộ phận nhô ra dễ tổn thương của kiện hàng (tính lực ép tiếp xúc thật) |
| `src/rigging/PretensionSolver.js` | 297 | Giải cao độ móc cẩu và dầm ngáng tại trạng thái Nhớm Cáp (kiện chạm đất, toàn bộ cáp căng đúng chiều dài thực) ⚠️>250 |
| `src/rigging/RealHitchAndGear3D.js` | 159 | Dựng khối 3D thật trong cảnh cho Pa-lăng xích, Miếng lót góc, vòng quấn Choker/Basket & tính lực ghìm Tagline đơn phương thật + Waypoint HookTarget (SafeLift3D v4.2 Pha 3) |
| `src/rigging/ReplayRecorder.js` | 302 | Ghi và phát lại toàn bộ trạng thái mô phỏng (Hook, Ngáng dầm, Kiện, Cáp đứt/chùng, Lashing/OOG rơi, Cẩu) tối đa 60 giây. ⚠️>300 |
| `src/rigging/riggingConstants.js` | 69 | src/rigging/riggingConstants.js |
| `src/rigging/RiggingPhysicsSolver.js` | 700 | src/rigging/RiggingPhysicsSolver.js ⚠️>300 |
| `src/rigging/riggingUIStore.js` | 100 | src/rigging/riggingUIStore.js |
| `src/rigging/RigidInertialDynamics.js` | 242 | Động lực học vật rắn lệch tâm (Steiner-Huygens Inertia Tensor), mô-men xoắn/nghiêng khi cẩu và rơi tự do 9.81 m/s² |
| `src/rigging/RuptureTelemetryCalculator.js` | 131 | Tính khoảng sáng gầm theo 8 góc xoay thật, tải móc thực khi hàng chạm sàn/đứt cáp và khóa cứng trạng thái NGUY HIỂM khi có bất kỳ sợi cáp nào đứt |
| `src/rigging/SlackCatenaryArc.js` | 210 | Tính đường cong võng trọng lực bảo toàn 100% tổng chiều dài cung dây (0.98*L0 <= sum(|P[i+1]-P[i]|) <= 1.01*L0) có va chạm sàn/vật thể khi dist < 0.995*L0, chống cáp tự rút ngắn như thanh ăng-ten |
| `src/rigging/SlingPerfHelper.js` | 167 | Tái sử dụng biến toán học scratch và bộ đệm nghỉ XPBD để giảm giật lag vòng lặp cáp 3D |
| `src/rigging/SlingStaticDrawCache.js` | 63 | Bộ nhớ đệm hình học cho cả cáp căng lẫn cáp chùng đã nằm yên trên sàn (zero-alloc, tránh tính lại hàng trăm ma trận mắt xích mỗi khung hình) |
| `src/rigging/SolidCollisionGuard.js` | 140 | Bộ giáp chống xuyên vật rắn 6-DOF (chiếu từng đỉnh đáy lên mặt dốc đúng dấu -tan(slope) + yaw, chống dầm ngáng xuyên đỉnh thực/chi tiết nhô/OOG và tạo độ nảy bê tông thực tế) |
| `src/rigging/StsBrommaVisualBuilder.js` | 172 | Dựng cụm Headblock RAM/Bromma/Stinis gắn trực tiếp lên đỉnh Spreader (4 cụm puly đôi cỡ lớn + lan can vàng + 4 chốt khóa + 8 cáp tời thẳng đứng lên Trolley) và phối hợp StsStinisDetailsBuilder nâng cấp bao hình/màu sắc Stinis Long-Twin chuẩn ISO 2.438 m |
| `src/rigging/StsSpreaderRealism.js` | 190 | Chuẩn hóa kích thước ISO 668/1161, hệ cáp tời 8 nhánh và cơ học nâng hạ thực tế cho Ngáng cẩu Container STS |
| `src/rigging/StsStinisDetailsBuilder.js` | 151 | Dựng bộ chi tiết cơ khí 3D chuẩn Stinis Long-Twin cho Ngáng STS: khung chính & thanh ống lồng dày dặn, cụm mấu bắt Twin-Lift đôi ở chính giữa, 4 cánh Flipper hình phễu chữ V màu đỏ đậm #B91C1C, tủ điện/thủy lực xám trắng, thang trèo bảo trì & sọc cảnh báo đen-vàng đúng chuẩn phủ bì ISO 2.438 m |
| `src/rigging/StsUnifiedPhysicsAdapter.js` | 250 | Bộ thích ứng vật lý STS (Gắp trực tiếp 0.000m, Khung quá khổ OHF +2.438m tĩnh không 2.00m, Đấu cáp 4 nhánh & khóa chống xuyên nóc) |
| `src/rigging/TrueMeshSurfaceContact.js` | 230 | Bộ giải tiếp xúc bề mặt 3D thực (0mm khe hở, không xuyên thủng) cho cáp và xích ôm sát kiện hàng 3D |
| `src/rigging/TwoWayCableCoupler.js` | 251 | Khớp nối dây không giãn (Hard Unilateral RopeJoint Rapier3D) có vùng trễ Hysteresis chống nhấp nháy căng/chùng, lọc thông thấp EMA xóa quá tải ảo khi nâng/hạ đều và bảo toàn cung dây 100% khi chùng ⚠️>250 |
| `src/rigging/UnifiedCableSync.js` | 225 | Đồng bộ 1:1 chiều dài L0, tọa độ neo localAnchorA/B từ phy.cables sang Rapier3D RopeJoint (khắc phục ngược upper_0/upper_1) và đẩy ngược vị trí dây căng/chùng/đứt (tipU/tipL rơi theo trọng lực) ra Three.js |
| `src/rigging/UnifiedEnvironmentSync.js` | 136 | Đồng bộ môi trường thực tế (đà gỗ kê, nền dốc, gió bão/mưa và va chạm gãy chi tiết) vào Rapier3D để hệ thống vận hành như 1 bộ máy vật lý duy nhất |
| `src/rigging/UnifiedHandoverController.js` | 132 | Bộ điều phối Seamless Hybrid Handover phân tách trạng thái normal_hoist (Kéo/Hạ chuẩn xác, warm-sync Rapier3D) và dynamic_event (bàn giao 1:1 < 1mm sang Rapier3D 6-DOF khi đứt cáp/quá tải/gãy chi tiết/rơi tự do) |
| `src/rigging/UnifiedHoistProfile.js` | 121 | Quy chuẩn tốc độ nâng/hạ (0.85 m/s * scale), khóa trần hành trình tời thực tế (maxCargoClearance = 18 m, hãm êm không vút 60 m) và chống giật bắn cho mọi phương án cáp & STS Spreader |
| `src/rigging/UnifiedOogAndBeamSync.js` | 170 | Trích xuất cấu hình Flat Rack + OOG và đa dầm ngáng (kể cả Basket Spreader 2 thanh) từ Three.js, đồng bộ ngược chính xác world -> local cho flatRackOogCargo và mọi phy.beams[k] từ Rapier3D |
| `src/rigging/UnifiedPhysicsRuntime.js` | 253 | Điều phối viên Seamless Hybrid Handover cho ⚡ Vật lý 3D: giữ Kéo/Hạ bình thường êm tuyệt đối (normal_hoist, warm-sync Rapier3D sẵn trong RAM) và bàn giao 1:1 < 1mm tức thì sang Rapier3D 6-DOF (dynamic_event) khi đứt cáp/quá tải/gãy chi tiết/rơi tự do ⚠️>250 |
| `src/rigging/UnifiedShackleSync.js` | 66 | Khóa chặt tọa độ mọi ma ní (jointLinks & hwMeshes) vào điểm neo tai cẩu thực tế trên Spreader/Cargo kể cả khi cắt cáp hoặc đổi kích thước Spreader (40ft <-> 20ft), triệt tiêu 100% ma ní bay lơ lửng giữa không trung |
| `src/rigging/WebbingSlingMeshBuilder.js` | 242 | Dựng lưới 3D liền mạch chuẩn EN 1492-1 cho cáp bẹ dẹt 2 lớp (Webbing Sling), đầu khuyên thuôn bọc bạt chống mài mòn, chỉ may chữ X/zig-zag và tem xanh/trắng |
| `src/saas/access.js` | 64 |  |
| `src/saas/admin_catalog_audit_panels.js` | 90 | Dựng giao diện phân hệ Catalog thiết bị 3 cột, Nhật ký Kiểm toán Diff và Modal chi tiết người dùng |
| `src/saas/admin_cms.css` | 170 | Giao diện CSS chuẩn Enterprise Command Center cho CMS Quản trị (/admin) |
| `src/saas/admin_dashboard.js` | 296 |  ⚠️>250 |
| `src/saas/admin_feature_locks_panel.js` | 51 | Giao diện tab "Feature & 3D Asset Matrix" trong /admin để Admin bật/khóa/bảo trì 3 trạng thái tức thì |
| `src/saas/admin_helpers.js` | 194 | Các hằng số cấu hình và hàm thuần tính KPI, lọc đa chiều, công tắc module, mẫu Catalog và xuất CSV cho CMS |
| `src/saas/admin_panels.js` | 159 | Các hàm dựng HTML giao diện Enterprise Command Center và đọc dữ liệu form cho bảng quản trị CMS |
| `src/saas/admin_tier_matrix_panel.js` | 213 | Giao diện tab "Plan & Entitlement Matrix" chuẩn Enterprise trong /admin cho phép Admin chỉnh trực tiếp hạn mức số lượng, quyền tính năng của 4 gói (Free / Trial 24h / Pro / Enterprise) và ngoại lệ riêng từng user |
| `src/saas/app_check_config.js` | 15 |  |
| `src/saas/auth_rate_limit.js` | 85 | Kiểm soát giới hạn tốc độ thử đăng nhập và chuẩn hóa thông báo lỗi xác thực (VI/EN) |
| `src/saas/auth_screen.js` | 242 |  |
| `src/saas/branding.js` | 49 |  |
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
| `src/saas/i18n.js` | 16 | Định dạng khóa ngôn ngữ SaaS và hộp thoại góp ý theo ngôn ngữ hiện tại |
| `src/saas/plan_snapshot.js` | 173 | Chuẩn hóa dữ liệu thiết bị và đóng gói/giải mã/di trú snapshot phương án nâng hạ |
| `src/saas/runtime_flags.js` | 63 |  |
| `src/saas/saas.css` | 295 | saas-root[hidden] { display: none !important; } |
| `src/saas/session.js` | 286 |  ⚠️>250 |
| `src/saas/session_entitlements_bridge.js` | 107 | Cầu nối đồng bộ Ma trận Gói Dịch vụ realtime (system_config/tier_entitlements) vào phiên làm việc 3D và xử lý tuyến xem trước chỉ đọc /share/:id không cần đăng nhập |
| `src/saas/session_ui_bindings.js` | 157 | Gắn kết giao diện header, widget tài khoản, banner bảo trì và hộp thoại liên hệ SaaS |
| `src/saas/shared_plan_service.js` | 109 | Tạo, thu hồi và mở đường dẫn Chia Sẻ Xem Trước 3D Chỉ Đọc (/share/:id) trên Firestore sharedPlans/{shareId}, lọc sạch PII và hỗ trợ tạo bản sao chỉnh sửa |
| `src/saas/telemetry_usage.js` | 143 |  |
| `src/saas/tier_entitlements.js` | 212 | Nguồn chân lý duy nhất định nghĩa, chuẩn hóa, đồng bộ realtime (system_config/tier_entitlements) và đánh giá chi tiết hạn mức + quyền tính năng cho 4 gói (Free / Trial 24h / Pro / Enterprise) kèm ngoại lệ riêng từng user |
| `src/saas/trial_access.js` | 139 | Quản lý dùng thử Pro 24h, dấu vân tay thiết bị chống lạm dụng nhiều Gmail và hàm hasProAccess(user) |
| `src/saas/trial_banner.js` | 160 | Hiển thị thanh đếm ngược 24h Pro Trial (HH:MM:SS + progress bar) và modal thông báo khi hết hạn về Free |
| `src/saas/viewport_watermark.js` | 42 | Lớp phủ SVG pattern chéo bán trong suốt (pointer-events: none) bảo vệ viewport 3D cho tài khoản Free & 24h Trial |
| `src/saas/workspace_dashboard.js` | 299 |  ⚠️>250 |
| `src/saas/workspace_data.js` | 228 |  |
| `src/saas/workspace_platform_ext.js` | 88 | Mở rộng Workspace SaaS cho Tab Kiện Hàng 3D Tự Tạo (3D Cargo Composer), Lắp Dụng Cụ 1 Chạm, Kho CAD IndexedDB và Chia Sẻ Link 3D |
| `src/saas/workspace_views.js` | 187 | Các hàm dựng HTML, hộp thoại chọn phụ trợ và di trú dữ liệu rig cũ cho Workspace SaaS |
| `src/seo/landing.css` | 145 | Giao diện chuẩn công nghiệp tối giản, tải siêu nhanh (<0.5s) cho Trang chủ SEO, 4 Công cụ miễn phí và Thư viện Mẫu |
| `src/seo/mini_tools_engine.js` | 228 | Cầu nối hàm thuần giữa 4 công cụ tính nhanh công khai và lõi tiêu chuẩn [LOCKED] (slingAngle, wireRope, chain, syntheticSling, GroundPressureEngine) + sinh đường dẫn mở thẳng vào Xưởng 3D /app/ 🔒 |
| `src/seo/mini_tools_ui.js` | 134 | Gắn tương tác thời gian thực không cần đăng nhập cho 4 trang công cụ SEO song ngữ EN/VI và nút mở thẳng sang Xưởng 3D |
| `src/seo/sample_gallery_data.js` | 90 | Danh mục 8 phương án nâng hạ 3D Dưới Móc Cẩu (Below-the-Hook) công khai song ngữ EN/VI + đường dẫn mở trực tiếp /app/ |
| `src/seo/url_launch_apply.js` | 194 | Áp dụng đầy đủ tham số mở chạy thử 3D từ Cẩm nang 2D/3D, Thư viện mẫu & Công cụ tính vào state khởi động Xưởng 3D (đủ 35 mã ISO + OOG + 8 Hàng Dự Án) |
| `src/shared/events.js` | 31 |  |
| `src/shared/index.js` | 1 |  |
| `src/sim/audio.js` | 725 |  ⚠️>300 |
| `src/sim/cargo.js` | 6 |  |
| `src/sim/cargo/containers_iso.js` | 1456 |  ⚠️>300 |
| `src/sim/cargo/meshes/BeamCatalogAndMass.js` | 182 | Danh mục thanh dầm, cấu hình nhịp LP, đường kính ống, tự động khớp chiều dài dầm ngáng và từ điển dự phòng cho bộ ngáng |
| `src/sim/cargo/meshes/BeamHardwareDressing.js` | 116 | Dựng phụ kiện lắp ghép trên thân ngáng dầm (tai cẩu, mặt bích Modulift, vòng gân, điểm chọn, ma ní khớp) |
| `src/sim/cargo/meshes/index.js` | 26 | Điểm gom xuất các module 3D tách từ specialty_meshes.js (Strangler Fig Wave 1) nối qua GFX.SpecialtyMeshes |
| `src/sim/cargo/meshes/IndustrialCargoBuilder.js` | 224 | Điều phối dựng mọi loại kiện hàng 3D (chế độ X-Ray, ISO procedural, thùng gỗ, bồn áp lực, máy biến áp, tuabin gió, máy xúc, giàn khoan & CAD tùy chỉnh) |
| `src/sim/cargo/meshes/IsoContainerCargoBuilder.js` | 232 | Bộ dựng 100% Container ISO bằng 46 file .glb v8.0 (Lazy-Load LRU + đo wood_deck + Bạt động Open Top/28U1 + Hard-Top OpenRoof/ClosedRoof + Sơn khung Tank/WCAG) |
| `src/sim/cargo/meshes/MultiBeamMeshBuilder.js` | 223 | Bảng tên chuẩn ngáng và dựng mô hình 3D cho các cấu hình ngáng đơn, chữ H, đa tầng, giàn, khung và basket |
| `src/sim/cargo/meshes/OpenTopDynamicTarpMesh.js` | 131 | Dựng lưới bạt PVC động (40×18 phân đoạn) cho Container Open Top (22U1/42U1/45U1) tự trùm mượt lên bề mặt hàng OOG nhô cao (0mm xuyên bạt) |
| `src/sim/cargo/meshes/OpenTopIsoMesh.js` | 8 | Shim tương thích ngược cho OpenTopIsoMesh (đã thay 100% bằng 23 model .glb chuẩn ISO & OpenTopDynamicTarpMesh ở SafeLift3D 3.1) |
| `src/sim/cargo/meshes/ReeferMachineryMesh.js` | 4 | Shim tương thích ngược cho ReeferMachineryMesh (đã thay 100% bằng model 22R1 & 45R1 .glb chuẩn ISO ở SafeLift3D 3.1) |
| `src/sim/cargo/meshes/RiggingMassBreakdown.js` | 149 | Ước tính tự trọng kết cấu dầm (gồm cả Khung OHF khi bật) và phân rã tổng khối lượng bộ treo (cáp, ma ní, tăng đơ, móc cẩu) |
| `src/sim/cargo/meshes/StsFeetAndHeadblock.js` | 111 | Dựng 4/8 chốt gù Twistlock ISO và vòng đời cụm đồ họa Headblock + 8 sợi cáp tời cho Ngáng STS |
| `src/sim/cargo/meshes/StsFitAndCadMeasure.js` | 111 | Tính toán kích thước ISO 1161/668, độ vừa khung ngáng STS với container và đo khung/chốt gù từ mô hình CAD STS |
| `src/sim/cargo/meshes/StsSpreaderMeshBuilder.js` | 176 | Dựng mô hình 3D ngáng chụp container STS (CAD/Procedural, Twin-Lift, Khung quá khổ OHF 20/40/45ft, chân twistlock & ma ní) |
| `src/sim/cargo/meshes/VehicleCarMesh.js` | 154 | Dựng mô hình 3D xe SUV/Pickup công nghiệp trên khung giá đỡ bánh xe (Wheel-Grid Lifting Cradle) |
| `src/sim/cargo/meshes/VesselShipMesh.js` | 133 | Dựng mô hình 3D tàu tuần tra/cano du thuyền trên giá kê chữ V (Marine Cabin Cruiser & Contoured Cradle) |
| `src/sim/cargo/shell_rebuild.js` | 611 | --- 6B. SHELL CONTACT — pad-eyes weld to the real mesh, not the bounding box --- ⚠️>300 |
| `src/sim/cargo/specialty_meshes.js` | 227 |  |
| `src/sim/compliance.js` | 633 |  ⚠️>300 |
| `src/sim/dynamics.js` | 848 |  ⚠️>300 |
| `src/sim/gear.js` | 6 |  |
| `src/sim/gear/editor.js` | 206 |  |
| `src/sim/gear/modules/CargoInspectorIsoAndCog.js` | 206 | Dựng Cargo Inspector phần khung container ISO/kích thước tự do, trọng lượng/tare và cụm chỉnh trọng tâm CoG trong Gear Editor |
| `src/sim/gear/modules/CargoInspectorOogSection.js` | 138 | Dựng phần chỉnh kiện hàng quá khổ OOG (Flat Rack / Open Top / Platform) trong Cargo Inspector của Gear Editor |
| `src/sim/gear/modules/CargoIsoAndOogActions.js` | 225 | Nhận diện đủ 10 họ / 35 mã Container ISO, khóa cứng L×W×H chuẩn ISO 668, xử lý hàng OOG & kéo tâm CoG trong Gear Editor |
| `src/sim/gear/modules/CtrlPickHighlightController.js` | 180 | Điều khiển vòng tròn Ctrl-pick, làm sáng (hover glow) thiết bị 3D và kiểm tra trạng thái gõ phím |
| `src/sim/gear/modules/CutToolActionsAndRepair.js` | 206 | Bật/tắt chế độ kéo cắt cáp, thu gọn panel khi click 3D, thực thi cắt tại điểm chạm, nối cáp và cập nhật nhãn nút |
| `src/sim/gear/modules/CutToolHoverAndPick.js` | 191 | Xác định cáp được chọn để cắt, đánh dấu điểm cắt 3D khi di chuột và ray-pick sợi cáp gần con trỏ |
| `src/sim/gear/modules/GearAutoMathAndWidgets.js` | 184 | Tính toán tự động SWL/khối lượng cáp cẩu và tạo widget Stepper/Slider chuẩn cho Gear Editor |
| `src/sim/gear/modules/GearCoreAndOverrides.js` | 158 | Khởi tạo trạng thái thiết bị nâng (freshGear), tra cứu bản ghi, nhãn phân cấp & reset khóa chiều dài dầm/cáp |
| `src/sim/gear/modules/GearEditorBinderAndGizmos.js` | 164 | Gắn sự kiện cho panel Gear Editor, phím tắt Ctrl/Escape, thu thập gizmo tương tác 3D và điều khiển kéo móc cẩu |
| `src/sim/gear/modules/GearFieldCommitAndModal.js` | 150 | Ghi giá trị thông số thiết bị vào state/vật lý (commitGearField) và đóng/mở panel Gear Editor kèm căn khung camera |
| `src/sim/gear/modules/GearMarqueeSelector.js` | 142 | Vẽ khung kéo chọn nhiều thiết bị (Ctrl+drag Marquee) và gom danh sách thiết bị nằm trong hình chữ nhật màn hình |
| `src/sim/gear/modules/GearMeshAndPosResolver.js` | 89 | Chuẩn hóa item thiết bị, gom lưới mesh 3D, lấy tọa độ thế giới và chiếu tọa độ 3D ra pixel màn hình cho Gear Editor |
| `src/sim/gear/modules/GearRaycastPicker.js` | 194 | Raycast chọn thiết bị 3D (pickGearHit) và tìm thiết bị lân cận trong bán kính vòng tròn Ctrl (pickGearNearPointer) |
| `src/sim/gear/modules/GearSelectionAndRings.js` | 155 | Cập nhật thông số live trên thanh Gear Editor, quản lý vòng sáng 3D quanh thiết bị đang chọn và thao tác chọn/bỏ chọn thiết bị |
| `src/sim/gear/modules/GenericGearAndFieldsRenderer.js` | 216 | Dựng form chỉnh thông số thiết bị chung (Hook/Shackle/Beam/Member) và bộ điều phối renderGearFields (hỗ trợ multi-select đồng bộ) |
| `src/sim/gear/modules/index.js` | 138 | Điểm gom xuất các module tách từ src/sim/gear/editor.js (Strangler Fig Wave 5) nối qua GFX.GearModules |
| `src/sim/gear/modules/SlingInspectorFieldSync.js` | 103 | Điều phối Sling Inspector đầy đủ (Sections 1–3), hiển thị đo đạc thực địa và nút đồng bộ toàn bộ cáp cùng tầng |
| `src/sim/gear/modules/SlingInspectorSpecsAndSwl.js` | 190 | Tạo ô nhập Auto/Manual và dựng Mục 2 của Sling Inspector (chiều dài, SWL, khối lượng, SF, tăng đơ & độ giãn Hooke) |
| `src/sim/gear/modules/SlingInspectorTypeAndDia.js` | 209 | Dựng Mục 1 của Sling Inspector (chủng loại dây cẩu, cấp bền, số sợi chập & đường kính/bản rộng) trong Gear Editor |
| `src/sim/gear/modules/SpreaderInspectorAndRigLib.js` | 210 | Bảng chỉnh sửa thanh dầm ngáng (Spreader Inspector), thêm điểm bắt/cáp phụ và lưu/nạp bộ treo vào Thư viện người dùng |
| `src/sim/gear/modules/ViewportPointerDownHandler.js` | 192 | Xử lý sự kiện nhấn chuột xuống trên khung nhìn 3D (cắt cáp, Ctrl-marquee, chọn thiết bị, bắt đầu kéo móc/CoG/LP/Yaw/Thước) |
| `src/sim/gear/modules/ViewportPointerMoveUpHandler.js` | 227 | Xử lý sự kiện di chuyển & thả chuột trên khung nhìn 3D (kéo CoG 3 trục, thước cao độ, góc yaw, móc cẩu, LP và hoàn tất Ctrl-click/marquee) |
| `src/sim/gear/park_apply.js` | 81 |  |
| `src/sim/library.js` | 6 |  |
| `src/sim/library/core.js` | 662 |  ⚠️>300 |
| `src/sim/library/modules/AssemblyPartsPreview.js` | 146 | Dựng mesh từng phần tử tổ hợp 3D, cập nhật khung xem trước tổ hợp và lưu tổ hợp vào thư viện/mô phỏng |
| `src/sim/library/modules/AssemblyPartsUiRenderer.js` | 212 | Dựng giao diện danh sách phương tiện đỡ và các kiện hàng trong Studio Tổ hợp 3D |
| `src/sim/library/modules/CameraBehaviorModes.js` | 86 | Chuyển đổi 4 chế độ hành vi camera (Follow, Giữ/Lock, Xoay Góc, Flycam) và đồng bộ góc quỹ đạo Flycam |
| `src/sim/library/modules/CameraFocusAndCinema.js` | 194 | Xác định đối tượng lấy nét camera (Hook/CoG/LP/Cargo), ghi đè tiêu điểm tạm và chuyển cảnh tween điện ảnh |
| `src/sim/library/modules/CameraFollowSystem.js` | 213 | Hệ thống bám camera theo mục tiêu (CoG/Hook/LP/Auto), căn lệch khung UI và cập nhật Follow/Góc/Flycam mỗi khung hình |
| `src/sim/library/modules/CameraHeroPoseController.js` | 169 | Quản lý trạng thái bám camera, điểm lấy nét điện ảnh và tư thế khung hình Hero chuẩn tỷ lệ 1/3 |
| `src/sim/library/modules/CameraManualAndAngles.js` | 132 | Khởi tạo bám camera, tiếp quản điều khiển chuột thủ công, ổn định góc nhìn và xoay 12 góc quay quanh kiện hàng |
| `src/sim/library/modules/CameraUiSafeFrame.js` | 198 | Tính toán vùng khung hình an toàn không bị UI che (Safe NDC) và pan camera mềm vào đúng tỷ lệ 1/3 |
| `src/sim/library/modules/Custom3DLibraryExport.js` | 216 | Xem trước mô hình 3D tùy chỉnh, lưu vào thư viện thiết bị và xuất file 3D định dạng OBJ chuẩn CAE |
| `src/sim/library/modules/CustomAssetsAndStudioState.js` | 176 | Lưu/nạp tài sản 3D tùy chỉnh vào localStorage, đổi chế độ Studio, hiệu chuẩn tự trọng kiện và cập nhật kích thước/CoG |
| `src/sim/library/modules/Image2DTo3DReconstructor.js` | 172 | Dựng mô hình 3D dạng khối nổi (relief extrusion) từ ảnh 2D và gọi AI Vision nhận diện kích thước |
| `src/sim/library/modules/index.js` | 76 | Điểm gom xuất các module tách từ reconstruction_export.js (Strangler Fig Wave 2) nối qua GFX.LibraryModules |
| `src/sim/library/modules/MainAnimationLoop.js` | 195 | Vòng lặp khung hình chính 60Hz (bước vật lý cố định, âm thanh, rung camera, thước đo cao độ, gizmo góc và render) |
| `src/sim/library/modules/ReplayAndResizeLoop.js` | 66 | Xử lý thay đổi kích thước khung nhìn, ghi/phát lại Replay 60s, nội suy cubic và túi biến nháp camera 0-alloc |
| `src/sim/library/parsers.js` | 646 | --- HIGH-SPEED BINARY & ASCII .STL / .OBJ / .GLB PARSERS --- ⚠️>300 |
| `src/sim/library/reconstruction_export.js` | 199 | Mặt tiền zero-alloc nối 13 module thư viện 3D, camera và vòng lặp khung hình chính (Strangler Fig Wave 2 + Perf Step 3) |
| `src/sim/manifest.js` | 39 |  |
| `src/sim/physics.js` | 6 |  |
| `src/sim/physics/beams/BeamRestAndVisuals.js` | 79 | Đồng bộ chiều dài nghỉ L0 của toàn bộ cáp và cập nhật ma trận hiển thị 3D cho dầm ngáng |
| `src/sim/physics/beams/BeamSeedingAndAttach.js` | 182 | Khởi tạo vị trí dầm ngáng từ tư thế động học, tọa độ gắn thế giới và cáp bổ sung |
| `src/sim/physics/beams/BeamSolidDepenetration.js` | 242 | Lấy mẫu tiếp xúc dầm ngáng và tách xuyên rắn giữa dầm, kiện hàng, móc cẩu và thân cẩu |
| `src/sim/physics/beams/CableEndComplianceAndBeamGeo.js` | 201 | Tính độ mềm/xung đầu dây XPBD, hình học đoạn dầm ngáng và hộp va chạm thân cẩu |
| `src/sim/physics/beams/CargoContactsAndBridleBalance.js` | 72 | Giải thoát hộp va chạm, xung triệt tiêu vận tốc đóng, tập điểm tiếp xúc kiện hàng và cân bằng dầm |
| `src/sim/physics/beams/HookTautSyncAndStateHelpers.js` | 202 | Đồng bộ cao độ móc cẩu căng cáp và các hàm trợ giúp trọng tâm, trạng thái đứt cáp, treo dầm |
| `src/sim/physics/beams/index.js` | 118 | Điểm gom xuất các module tách từ src/sim/physics/beams_seed.js (Strangler Fig Wave 7) nối qua GFX.BeamPhysicsModules |
| `src/sim/physics/beams/StructuralDeformationStep.js` | 138 | Tính độ võng uốn Euler-Bernoulli và góc xoắn Saint-Venant cho dầm ngáng và sàn thép kiện hàng |
| `src/sim/physics/beams/StsHeadblockAndTwistlock.js` | 187 | Điều khiển bám Trolley của Headblock STS và khóa chốt Twistlock trực tiếp vào container |
| `src/sim/physics/beams/StsSpreaderSeating.js` | 225 | Hạ đặt ngáng cẩu STS Spreader lên kiện hàng (chốt Twistlock trực tiếp, Khung quá khổ OHF +2.0m hoặc treo cáp) |
| `src/sim/physics/beams/StsTwinCableFlareStep.js` | 186 | Bước mô phỏng góc tách chữ V và độ mở khe giữa khi nâng đôi Twin-20ft bằng cáp ngoài |
| `src/sim/physics/beams/StsYawAndTwinLayout.js` | 206 | Khóa góc xoay Yaw ngáng STS, bố cục Twin-20ft và cụm hiển thị CoG đôi |
| `src/sim/physics/beams/TwinFlareVisualAndContacts.js` | 199 | Đồng bộ hình ảnh góc tách Twin-20ft, tọa độ tai cẩu ngoài và chống xuyên đất mép trong |
| `src/sim/physics/beams/TwinHalfDetachmentPhysics.js` | 199 | Cơ học tách rơi tự do nửa container Twin-20ft khi đứt hết cáp góc ngoài |
| `src/sim/physics/beams/TwinHalfKinematicsAndReset.js` | 133 | Tính toán động học góc tách Twin-20ft, ma trận xoay nửa container và đặt lại trạng thái flare |
| `src/sim/physics/beams/XpbdFrameOrchestrator.js` | 209 | Điều phối khung hình vật lý XPBD (substeps + khớp STS/H-Beam/Basket + OOG + RiggingPhysicsSolver) |
| `src/sim/physics/beams/XpbdGroundAndDamping.js` | 175 | Pha 2 substep XPBD: tiếp xúc mặt đất/đà kê, tách vật rắn, tích lũy lực căng và giảm chấn |
| `src/sim/physics/beams/XpbdSubstepIntegrator.js` | 201 | Pha 1 substep XPBD: tích phân động lực kiện hàng/dầm ngáng và giải cáp Split-Impulse 8 lượt |
| `src/sim/physics/beams_seed.js` | 185 |  |
| `src/sim/physics/cables/BrokenCableStubDynamics.js` | 215 | Động lực học đầu dây cáp bị đứt (rơi, va chạm vật rắn, kéo đuôi lơ lửng) tách từ cables_break.js |
| `src/sim/physics/cables/CableBreakLifecycle.js` | 175 | Tính vận tốc bật giật đàn hồi khi đứt cáp, khởi tạo hai đoạn dây đứt và nối lại cáp |
| `src/sim/physics/cables/CableLoadAndInertiaHoist.js` | 186 | Xuất tải cáp dự phòng, ten-xơ quán tính quanh trọng tâm và bộ tính tốc độ tời nâng/hạ tách từ cables_break.js |
| `src/sim/physics/cables/CableSnapImpulseAndNotice.js` | 161 | Xung giật khi đứt cáp, mở khóa pose động, mô-men mất nhánh khung và thông báo sự cố đứt cáp tách từ cables_break.js |
| `src/sim/physics/cables/CableSwlAndStaticShares.js` | 132 | Tính tải làm việc SWL, khối lượng nghịch đảo cáp, chia tải tĩnh 3x3 và khối lượng sợi cáp |
| `src/sim/physics/cables/GearAutoSizingAndOverstretch.js` | 188 | Tự động chọn cỡ WLL/đường kính cáp/dầm/ma ní theo tải trọng và xả kéo giãn dư khi khởi nâng |
| `src/sim/physics/cables/index.js` | 74 | Điểm gom xuất các module tách từ src/sim/physics/cables_break.js (Strangler Fig Wave 8) nối qua GFX.CableBreakModules |
| `src/sim/physics/cables/LiftPointAnchorsAndSpecs.js` | 190 | Đặt điểm nâng Lift Point, tính neo 3D trên dầm/ma ní/khuyên cáp và hình học dầm tầng |
| `src/sim/physics/cables/SnapSparksAndForceFlow.js` | 208 | Hiệu ứng tia lửa khi đứt cáp và luồng lực màu đỏ chạy dọc dây cáp khi căng tách từ cables_break.js |
| `src/sim/physics/cables/XpbdLoadPublisher.js` | 156 | Xuất sức căng cáp XPBD, kiểm tra ứng suất ma ní và kích hoạt đứt cáp Zone-3 tách từ cables_break.js |
| `src/sim/physics/cables_break.js` | 127 | Mặt tiền mỏng nối 9 module vật lý đứt cáp, xuất tải XPBD và tốc độ tời (Strangler Fig Wave 8) |
| `src/sim/physics/flatrack_payload.js` | 657 | --- FLAT RACK LASHING RUPTURE, DECK SLIDING & FALLING PAYLOAD PHYSICS --- ⚠️>300 |
| `src/sim/physics/footprint_rig.js` | 849 |  ⚠️>300 |
| `src/sim/physics/hoist_contacts.js` | 1118 |  ⚠️>300 |
| `src/sim/physics/index.js` | 9 | Bounded context index — parts are assembled via src/sim/manifest.js (shared scope). |
| `src/sim/physics/port.js` | 59 |  |
| `src/sim/physics/step_engine.js` | 912 |  ⚠️>300 |
| `src/sim/PhysicsImpactAudio.js` | 72 | Bộ tổng hợp âm thanh va đập vật lý 100% Web Audio CC0 theo chất liệu (thép, tôn, gỗ, bê tông, xích, đứt cáp) & động năng rơi (SafeLift3D v4.2 Pha 3) |
| `src/sim/plan_wizard.js` | 650 |  ⚠️>300 |
| `src/sim/rigging.js` | 6 |  |
| `src/sim/rigging/draw_update.js` | 916 | Slack cable morphology is solved by a persistent material-aware XPBD chain. ⚠️>300 |
| `src/sim/rigging/hook_pool.js` | 181 |  |
| `src/sim/rigging/pool/ArticulatedSlingPoolFactory.js` | 77 | Khởi tạo một đơn vị dây cáp 3D khớp nối hoàn chỉnh trong sling3DPool (đoạn ống, mắt xích InstancedMesh, dải cáp bẹ và các đầu khóa) |
| `src/sim/rigging/pool/CargoShellLocalPushSpecials.js` | 220 | Đẩy điểm cáp ra ngoài vỏ kiện hàng đặc thù trong hệ tọa độ cục bộ (bồn áp lực/ống, Open Top, Flat Rack OOG, Platform, ISO Tank) |
| `src/sim/rigging/pool/CargoShellPushAndTopY.js` | 133 | Đẩy điểm cáp khỏi vỏ 3D kiện hàng (cả hệ tọa độ cục bộ & thế giới) và tìm cao độ đỉnh vỏ kiện tại (X, Z) |
| `src/sim/rigging/pool/CargoWrapSolidAndRoof.js` | 243 | Tính tọa độ cục bộ/thế giới, khối bao hàng và cao độ nóc hàng 3D cho dây cáp |
| `src/sim/rigging/pool/CatenaryAndPolylineUtils.js` | 220 | Đường cong võng catenary, đoạn dây đứt rũ xuống, quaternion lực căng và làm mượt polyline |
| `src/sim/rigging/pool/ChainLinkInterlockMath.js` | 242 | Toán học lồng móc vòng-qua-lỗ 0mm xuyên thép (P_B = P_barA + (a_B - r_A)*u), xòe cung đáy Master Link, chuẩn EN 818-2, làm mượt đường xích chùng 2 lượt & Parallel Transport 0°/90° |
| `src/sim/rigging/pool/DrapedRopePathSolver.js` | 197 | Bộ giải quỹ đạo dây cáp mềm không giãn rủ quanh kiện hàng và điểm dây sling |
| `src/sim/rigging/pool/ForgedHookAndCheeks.js` | 237 | Tạo hình học ống biến tiết diện, móc cẩu rèn J-Hook, má puly vát, vòng Master Link và tai cẩu ASME BTH-1 có lỗ chốt |
| `src/sim/rigging/pool/HardwareHooksAndClamps.js` | 168 | Dựng mô hình 3D các loại phụ kiện nâng hạ (móc mắt, móc xoay, master link, tăng đơ, cóc kẹp, bu-lông mắt, khuyên cáp, load cell, kẹp tôn, móc clevis) |
| `src/sim/rigging/pool/HardwareOffsetsAndShackles.js` | 159 | Tính khoảng offset hình học các loại khóa nối/ma ní/mắt cáp và dựng 3D ma ní móng ngựa (Bow) & ma ní chữ D (Dee) |
| `src/sim/rigging/pool/HookBlockAndPoolBuilder.js` | 237 | Dựng cụm Móc cẩu đa puly, quả cầu CoG, 8 tai cẩu/ma ní, dầm ngáng và pool 48 sợi cáp 3D tái sử dụng |
| `src/sim/rigging/pool/index.js` | 117 | Điểm gom xuất các module tách từ src/sim/rigging/hook_pool.js (Strangler Fig Wave 6) nối qua GFX.HookPoolModules |
| `src/sim/rigging/pool/RopeCargoAndBeamRouting.js` | 167 | Điều hướng đoạn dây cáp vòng qua thân hàng, dầm ngáng và cắt giới hạn chiều dài |
| `src/sim/rigging/pool/RopeClearanceAndWrap.js` | 245 | Giải đẩy điểm dây cáp khỏi hộp, ống, cầu, móc, nóc hàng và tạo góc ôm căng |
| `src/sim/rigging/pool/RopeLengthAndBendSolver.js` | 211 | Bộ giải chiều dài cố định, bán kính uốn tối thiểu, độ căng và đẩy điểm khỏi khối hàng |
| `src/sim/rigging/pool/SharedSlingGeometries.js` | 121 | Tạo và chia sẻ bộ geometry tái sử dụng 60 FPS cho 5 loại dây cẩu (xích EN 818-2 chuẩn innerLen=3d/innerWidth=1.35d/outerLen=5d, cáp thép, cáp vải tròn, cáp bẹ, grommet) |
| `src/sim/rigging/pool/SlingLibraryPreviewBuilder.js` | 137 | Dựng mô hình xem trước 3D độc lập cho thư viện dây cẩu (cáp thép, xích, cáp bẹ, cáp tròn, grommet, tagline, bridle) |
| `src/sim/rigging/pool/SlingStrandAndEndHardware.js` | 221 | Tạo hình học cáp thép xoắn 6 tao, cáp vải tròn nhăn, đầu mắt cáp, đốt cuối xích đỏ, thẻ an toàn và tăng đơ trên dây |
| `src/sim/rigging/pool/SoftRopeSurfaceDrape.js` | 193 | Tạo đường dây rủ trên bề mặt nóc/cạnh hàng và lắng mềm theo trọng lực + bán kính uốn |
| `src/sim/scene.js` | 97 | Mặt tiền mỏng nối 12 module khởi tạo cảnh 3D, vật liệu PBR, cần cẩu 3D và động học cần (Strangler Fig Wave 9) |
| `src/sim/scene/CadEdgesAndStudioEnv.js` | 88 | Tạo viền nét CAD có cache chống tràn RAM và bản đồ phản chiếu Studio HDRI dự phòng tách từ scene.js |
| `src/sim/scene/CompassAndHomePadMarks.js` | 164 | La bàn 3D chỉ hướng kéo trên sàn và 4 dấu góc chữ L màu vàng định vị chân container tách từ scene.js |
| `src/sim/scene/CraneBoomGeometryBuilders.js` | 121 | Dựng hình học cần ống lồng thủy lực 4 đốt và cần giàn không gian Lattice 3D tách từ scene.js |
| `src/sim/scene/CraneKinematicsUpdater.js` | 138 | Cập nhật động học quay toa, nâng cần, xi-lanh thủy lực, xe con cầu trục và 4 nhánh cáp tời bám theo vị trí móc cẩu tách từ scene.js |
| `src/sim/scene/CraneVehicleFactory.js` | 177 | Nhà máy dựng cầu trục Gantry, móc treo đơn, cẩu tùy chỉnh, cache chuyển đổi 0ms và pre-warm tách từ scene.js |
| `src/sim/scene/GroundAngleIndicatorBuilder.js` | 205 | Dựng thước đo góc xoay 360° trên mặt sàn với trục song song/vuông góc ngáng và tay kéo xoay hàng tách từ scene.js |
| `src/sim/scene/GroundAngleIndicatorUpdater.js` | 227 | Tạo texture nhãn trục, bảng hiển thị góc độ lớn và cập nhật thước đo góc mặt đất theo thời gian thực tách từ scene.js |
| `src/sim/scene/index.js` | 49 | Điểm gom xuất các module tách từ src/sim/scene.js (Strangler Fig Wave 9) nối qua GFX.SceneModules |
| `src/sim/scene/MaterialsAndSlingFactory.js` | 196 | Khởi tạo thư viện vật liệu PBR công nghiệp (nạp lười Lazy Getter cho vật liệu ít dùng) và vật liệu dây cẩu EN 1492 động theo WLL |
| `src/sim/scene/MobileAndCrawlerCraneBuilder.js` | 226 | Dựng mô hình 3D cẩu lốp địa hình Liebherr LTM 1200-5.1 và cẩu xích cần giàn Liebherr LR 1300 tách từ scene.js |
| `src/sim/scene/SceneBootstrap.js` | 200 | Khởi tạo Scene, PerspectiveCamera, WebGLRenderer/SceneRenderer, OrbitControls, sàn bê tông, lưới kỹ thuật và sự kiện chuột tách từ scene.js |
| `src/sim/scene/TerrainGeometryAndSupport.js` | 128 | Dựng hình học mặt sàn tròn, địa hình gồ ghề/đất đầm, cao độ & pháp tuyến bề mặt đỡ tách từ scene.js |
| `src/sim/scene/WorldEnvironmentBuilder.js` | 174 | Dựng môi trường bãi thử, preset ánh sáng/bầu trời VN, mặt sàn và vòng bán kính kỹ thuật tách từ scene.js |
| `src/sim/session.js` | 6 |  |
| `src/sim/session/modules/CableSelectorAndSelection.js` | 134 | Hiển thị nút chọn nhanh từng sợi cáp theo tầng và đồng bộ thông số lực căng/góc/chiều dài của cáp đang chọn |
| `src/sim/session/modules/FullResetHealHelper.js` | 140 | Nối lành 100% mọi sợi cáp/xích đã cắt, tắt chế độ Cắt, khôi phục 100% đỉnh lưới móp dent_* & xóa sạch decal nứt sàn khi bấm Reset |
| `src/sim/session/modules/index.js` | 21 | Điểm gom xuất các module tách từ ui_units_bom.js (Strangler Fig Wave 3) nối qua GFX.SessionModules |
| `src/sim/session/modules/LpCogAndOogDefaults.js` | 139 | Đồng bộ thanh kéo LP/CoG, khởi tạo thông số mặc định hàng quá khổ OOG và cập nhật nhãn trạng thái OOG |
| `src/sim/session/modules/OogCargoUiSync.js` | 220 | Đồng bộ bảng điều khiển hàng quá khổ OOG (Open Top, Half-Height, Hard-Top OpenRoof, Flat Rack, Platform) và giới hạn thanh kéo |
| `src/sim/session/modules/RiggingBomUiRenderer.js` | 94 | Hiển thị bảng kê vật tư nâng hạ (BOM: móc cẩu, cáp, ma ní, dầm ngáng, tăng đơ) lên giao diện UI |
| `src/sim/session/modules/RiggingTopologyResolver.js` | 124 | Giải sơ đồ phân nhánh cáp nâng hạ chuẩn ASME/DNV (Topology) và tính bảng kê số lượng vật tư bộ treo (BOM) |
| `src/sim/session/modules/SlingBeamControlsBinder.js` | 115 | Gắn sự kiện điều khiển chiều dài dầm ngáng, nút cỡ/gắp STS, nút chế độ dầm chữ H và Auto-fit dầm |
| `src/sim/session/modules/SlingSelectionAndHangerBinder.js` | 231 | Gắn sự kiện chỉnh cáp đơn đã chọn, cáp tầng giữa Hanger, nút bước/preset và tác vụ nhanh chọn cáp |
| `src/sim/session/modules/SlingSlidersSync.js` | 191 | Đồng bộ toàn bộ thanh kéo chiều dài cáp (Upper/Lower/Hanger), chiều dài dầm, góc β/α/LAF, WLL và kích cỡ cáp lên UI |
| `src/sim/session/modules/SlingTierLengthBinder.js` | 156 | Gắn sự kiện thanh kéo chiều dài và góc cáp Tầng 1 (Upper Bridle) và Tầng 2 (Lower Legs) |
| `src/sim/session/modules/SlingWllUnitSafetyBinder.js` | 105 | Gắn sự kiện tải WLL, đường kính cáp, chuyển đổi hệ đo Metric/Imperial và bộ chuẩn an toàn ASME |
| `src/sim/session/modules/StsAndBeamModeUi.js` | 171 | Cập nhật giao diện chọn chế độ dầm chữ H (Lifting Beam) và bảng kích thước/chế độ gắp ngáng STS ISO (Trực tiếp / OHF +2.0m / Cáp) |
| `src/sim/session/modules/StsAttachAndSizeActions.js` | 205 | Thực thi đổi chế độ gắp STS (Gắp trực tiếp Twistlock vs Đấu cáp 4 nhánh) và đổi cỡ ống lồng STS 20/40/45/Twin |
| `src/sim/session/modules/UnitConversionUi.js` | 84 | Chuyển đổi đơn vị đo chiều dài Mét ⇄ Feet (SI/Imperial) và cập nhật giới hạn thanh kéo trên giao diện |
| `src/sim/session/prelift_reset.js` | 1165 |  ⚠️>300 |
| `src/sim/session/presets/AsmeSafetyPresets.js` | 150 | Các bộ cấu hình an toàn cáp treo theo nguyên lý cơ học nâng hạ (góc kéo, an toàn tối thiểu & an toàn tối ưu) |
| `src/sim/session/presets/CameraModesBinder.js` | 140 | Gắn sự kiện chế độ bám Camera (Follow / Giữ / Góc / Flycam) và chọn điểm focus Camera |
| `src/sim/session/presets/CargoAndOogCardsBinder.js` | 216 | Gắn sự kiện X-Ray, chọn Cẩu 3D, thẻ Thư viện Kiện hàng và bảng điều khiển OOG/Bạt phủ |
| `src/sim/session/presets/DimensionsAndOogSteppersBinder.js` | 219 | Gắn sự kiện thanh kéo, nút bước/preset kích thước L/W/H/Khối lượng/CoG, OOG steppers & KHÓA CỨNG kích thước nguyên bản ISO 668 cho 35 mã Container ISO |
| `src/sim/session/presets/DisplayOptionsSyncBinder.js` | 95 | Đồng bộ tùy chọn hiển thị kỹ thuật 3D (lực, góc, CAD edges, CoG, thước, HUD) và lưu localStorage |
| `src/sim/session/presets/DrawerAndPanelController.js` | 157 | Điều khiển ngăn kéo phải (Right-Side Drawer) 6 tab và nút thu gọn bảng trái/phải |
| `src/sim/session/presets/HoistHeightAndSlewBinder.js` | 102 | Gắn sự kiện điều khiển cao độ móc cẩu (input/slider/stepper/preset) và nút quay cần Slew |
| `src/sim/session/presets/HoistPendantHoldBinder.js` | 220 | Gắn sự kiện tay bấm nhấn giữ Kéo/Hạ (Pendant), double-click nâng 10m/hạ chùng và thanh tốc độ tời |
| `src/sim/session/presets/HoistTrialAndResetBinder.js` | 224 | Gắn sự kiện nút Nhớm cáp, Nhấc thử, Đong đưa, Cân bằng, Hạ đất, Reset, Replay Ghi/Xem/Dừng và Bối cảnh/Góc sự cố |
| `src/sim/session/presets/index.js` | 41 | Điểm gom xuất các module tách từ presets_events.js (Strangler Fig Wave 4) nối qua GFX.PresetModules |
| `src/sim/session/presets/IsoDimensionLockHelper.js` | 73 | Khóa cứng kích thước nguyên bản L×W×H theo chuẩn ISO 668 cho toàn bộ 35 mã Container ISO trong Tab 1 §1.2 (mở khóa tự do cho 8 Hàng Dự Án) |
| `src/sim/session/presets/LpAndCogMapBinder.js` | 104 | Gắn sự kiện tab tai cẩu LP1-LP4, bản đồ kéo thả trọng tâm 2D CoG và nút đưa CoG về tâm |
| `src/sim/session/presets/OrientationAndDualProjBinder.js` | 203 | Gắn sự kiện xoay góc Yaw/Pitch/Roll, hướng kéo Pull Vector, chế độ 3D/2D Dual Projection và nút góc nhìn Camera Preset |
| `src/sim/session/presets/RiggingStoreCardsBinder.js` | 140 | Gắn sự kiện chọn thẻ Dầm ngáng (Spreader/H-Beam/STS), chủng loại Cáp treo và Phụ kiện Ma ní/Móc |
| `src/sim/session/presets/SiteEngineeringCalculator.js` | 218 | Tính toán & gắn sự kiện Tab 6 Hiện trường (áp lực nén đà gỗ, áp lực nền đất GBP, lực gió/mưa & cần cẩu/palăng) |
| `src/sim/session/presets/ThemeGraphicsAndPanelsBinder.js` | 190 | Gắn sự kiện đồ họa HDRI/Dark Studio, âm thanh, ngôn ngữ, điều khiển Drawer/Panel và phím tắt 1-6/H/M/Esc |
| `src/sim/session/presets/TopDropdownsAndTogglesBinder.js` | 184 | Quản lý menu dropdown thanh trên, nút HUD mở rộng, checkbox hiển thị 3D và 4 nút bật/tắt nhanh (Quick Toggles) |
| `src/sim/session/presets/UiDictCargoRigging.js` | 225 | Từ điển song ngữ VI -> EN (phần 2/4: kiện hàng, OOG, dầm ngáng STS, cáp treo, BOM & khấu trừ tải) |
| `src/sim/session/presets/UiDictCoreNav.js` | 229 | Từ điển song ngữ VI -> EN (phần 1/4: điều hướng chính, kiện hàng cơ bản, CoG, LP, hiện trường & thông số cốt lõi) |
| `src/sim/session/presets/UiDictPhysicsControls.js` | 230 | Từ điển song ngữ VI -> EN (phần 3/4: Biên móc cẩu tham khảo 3.0, đà gỗ, nền đất, gió/mưa & thư viện CAD) |
