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
