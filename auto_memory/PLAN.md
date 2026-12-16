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
