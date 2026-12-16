# SafeLift3D v9.3 Studio Cinema Demo Overhaul — Đạo Diễn Đa Góc Quay Có Động Cơ, 100% DNA Hiện Trường, Chống Che Khuất 360° & 6 Phong Cách Random Khớp Beat

- **STATUS:** `COMPLETED` — Nhánh `feat/safelift3d-v9-3-studio-cinema-demo-overhaul` (tách từ `19b2736`).
- **RÀNG BUỘC CỨNG:** `LOCK_DIFF_FILES = 0` (35 file `[LOCK-01..06]`), `src/core/` thuần SI (`0 DOM, 0 Three.js`), mọi file mới/sửa `<= 245L` có `// @purpose:`, 0 tên hãng thứ 3 / chuẩn trả phí, giữ nguyên 100% vật lý `1/60s` (`DEMO-P1..P6`, `AAA-U1..U4`, `FPS >= 50`, `DPR >= 1.0`). Bãi bỏ khóa `80% Master Wide / 26° Telephoto`.

## Lộ Trình Cuốn Chiếu 4 Chặng (Checkpointed Execution)

- [x] **Chặng 1 — Bộ Quét "DNA Hiện Trường" & Định Vị Điểm Neo Cơ Khí Thật (`WHAT & WHY`):**
  - Tạo `src/core/demo/DemoSceneDnaScanner.js` (`<= 215L`, thuần SI): quét 4 trục (`cargoDna`, `riggingDna`, `supportDna`, `physicsDramaDna`) và sinh `MotivatedShotOpportunities` lọc chặt (0 shot xe khi `yard_ground_only`, 0 shot Flipper khi không dùng STS).
  - Tạo `src/ui/demo/studio/LiveMechanicalAnchorResolver.js` (`<= 215L`, Three.js Zero-Alloc): lập chỉ mục scene 1 lần khi start/dirty, đọc tọa độ thế giới `getWorldPosition()` của gù Twistlock gần nhất, bầu hơi/mâm kéo, ma ní 1-DOF + bẹn cáp, Flipper, HookBlock, mặt bích Modular, đai chữ V tàu, cửa ISO/CSC/Reefer & khe đà kê gỗ.

- [x] **Chặng 2 — Bộ Giải Góc Máy Studio 360°, Chống Che Khuất Raycast & 7 Chuyển Động Máy (`HOW & DISTANCE`):**
  - Tạo `src/ui/demo/studio/StudioSightlineAndOcclusionSolver.js` (`<= 225L`): tính cự ly theo kích thước chi tiết ($R_{\text{anchor}}, \text{FOV}$), quét 12 cung phương vị × 2 cao độ với chùm 5 tia `Raycaster` lọc tự che khuất (`Zero Self-Occlusion`), ưu tiên góc lệch `>= 40°` & ánh sáng ven.
  - Tạo `src/ui/demo/studio/StudioCameraRigMovements.js` (`<= 225L`, Zero-Alloc): 7 chuyển động máy Studio (`LOW_SLIDER_PARALLAX`, `ORBITAL_ARC_SWEEP`, `PEDESTAL_CRANE_UP`, `MECHANICAL_PUSH_IN`, `OVERHEAD_TROLLEY_POV`, `BOLSTER_GUTTER_TRACK`, `HERO_WIDE_ESTABLISHING` `15–25%`).

- [x] **Chặng 3 — 6 Phong Cách Đạo Diễn Random (`6 Studio Archetypes`) & Biên Tập Khớp Nhạc Beat-Sync:**
  - Tạo `src/core/demo/StudioDirectorArchetypes.js` (`<= 230L`, thuần SI): 6 phong cách (`MACRO_ENGINEERING_REVIEW`, `MONUMENTAL_HEAVY_CINEMA`, `TACTICAL_OPERATIONS_CUT`, `CONTINUOUS_DRONE_ONESHOT`, `FORCE_CHAIN_ANATOMY`, `DRAMATIC_WEATHER_CHALLENGE`) chống lặp liên tiếp, phủ `>= 4` góc phần tư, cắt đầu phách `<= 25 ms`.
  - Tạo `src/ui/demo/studio/BeatSyncedShotSequencer.js` (`<= 230L`) và nối gọn vào `DemoBeatCinemaDirector.js` (`<= 185L`), `DemoDirector.js` (`<= 242L`), `DemoHudOverlay.js` (`<= 235L`) + `demo_cinematic.css` (thêm nhãn phong cách & nút `🎲 Đổi Góc Đạo Diễn`).

- [x] **Chặng 4 — Kiểm Định Đa Tổ Hợp (8 Cấu Hình Unit + 4 Tổ Hợp E2E `1920x1080`) & Chốt Cổng:**
  - Cập nhật `test/v87_beat_grid_and_master_envelope.test.js`, `test/v86_beat_cinema_demo_and_anticull.test.js`, `e2e/v86_demo_fps_and_framing_audit.spec.js` sang Chuẩn Điện Ảnh Studio Mới.
  - Tạo `test/v93_studio_demo_dna_and_6archetypes.test.js` (`101L`) và `e2e/v93_studio_demo_cinematography_audit.spec.js` (`189L`).
  - Đã kiểm chứng PASS 100%: `v93_studio_demo_cinematography_audit` (`c1Mid: 60 FPS`, `c2Yard: 52.7 FPS`, `c3Boat: 59.3 FPS`, `c4Mod: 60 FPS`, `6/6` Archetypes, Beat `<= 8ms`), `v86_demo_fps_and_framing_audit` (`4/4`), `v91_flexible_oog_demo_stability` (`3/3`), `npm run test:aaa` (`8/8` + `4/4`), `auto_check.ps1`, `architecture:gate`, `129/129` Vitest (`691/691`), `npm run build` + `check:dist`.

## Tóm Tắt Mốc Liền Trước (`v9.3` Vật Lý `19b2736`)
- **SafeLift3D v9.3 Vật Lý (`19b2736`):** Hoàn tất 4 Chặng chuỗi khối lượng SI, khí động học/quán tính tời, va chạm dẻo/móp lưới có hướng & xung chấn khung gầm (`128/128` Vitest, `46/46` L0–L4 `p95=3.188ms`, `4/4` AAA Watchdog `0` vi phạm, `avg 46.5 FPS`, `LOCK_DIFF_FILES = 0`).
