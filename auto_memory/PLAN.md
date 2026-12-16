# SafeLift3D v9.1 — Khóa Sổ Nền Vật Lý ISO-Datum SSOT (`55/55` Pairwise L3.2, `97/97` Fleet-Pair, `24/24` Chaos Fuzzer PASS)

- **STATUS:** `DONE (AWAITING FOUNDER APPROVAL)` — Nhánh `feat/safelift3d-v9-1-iso-datum-physics` (tách sạch từ `v9.0`), **`[LOCK-01..06]` KHÓA CỨNG (`LOCK_DIFF_FILES = 0`)**:

## 1. Hạng mục Đã Hoàn Tất ở Bước 3 (`v9.1` — Khóa Sổ Nền Vật Lý)
- [x] **Pha 3.1 — Nâng Pairwise Covering-Array L3.2 từ `30/55` lên `55/55` ca chạy Rapier3D thật:** Xây dựng `src/core/ProjectCargoContractRigBuilder.js` (thuần SI) nối compound colliders + 4 điểm neo `LP1..LP4` của toàn bộ 7 kiện hàng dự án (`crate`, `pipe`, `transformer`, `car`, `coil`, `machinery`, `boat`) từ `project_cargo_contracts.json` vào `ProductionColliderBuilder.js` & `truth_harness.js`; đạt **`55/55` ca Pairwise L3.2 mô phỏng Rapier3D thật PASS** (`0` NaN/Infinity, xuyên khối `<= 12.0 mm`).
- [x] **Pha 3.2 — Triệt tiêu dứt điểm 3 ca xuyên khối `AAA-U1` còn lại (`#5`, `#3/#22`, `#204`):**
  1. `42P0 × cargo_oog` (`Seed #5`): Xây dựng `src/core/PlatformOogSkidColliderHelper.js` (`buildOogBaseSkidCollider` + `enforceIntactOogDeckConstraint` bảo toàn khối tâm & động lượng tuyệt đối khi đai chằng `joint_oog_lashing` nguyên vẹn, nhả tự do ngay khi đứt đai) + bài test L1 `test/physics_truth/l1_platform_42p0_oog_tilt.test.js` → độ xuyên từ `49.8 mm` về **`0.0 mm`**.
  2. `SKELETON_20FT_2AXLE` (`Seed #3` & `#22`) & `CONTAINER_TIPPER_40FT` (`Seed #204`): Phơi bày `runtime.api.updateSceneAndTelemetry` (`vite.config.js`, `telemetry.js`, `prelift_reset.js`, `UnifiedPhysicsRuntime.js`), tính lại `boundingBox`/`boundingSphere` cho lưới ben đã cắt trong `TrailerTipperRig.js` & khóa 1:1 `PipeGroundCradles` với `pipe_cradle_base` → toàn bộ `#3, #5, #22, #204, #219` về **`0.0 mm` (`0` vi phạm)**.
- [x] **Pha 3.3 — Đồng bộ tài liệu sống:** Cập nhật `STATE.md` Mục 4, `auto_memory/SYSTEM_3D_SPECS_AND_LINKING_SPEC.md`, `auto_memory/CONTEXT.md` khớp chuẩn `SafeLift3D v9.1` (`97` cặp Đầu kéo × Rơ-moóc hợp lệ phủ đủ `32/32` rơ-moóc) & tương thích `AI Starter Kit Pro V9.9.0` Thuần-Plugin (`test/kit_governance_and_scripts.test.js`).
- [x] **Pha 3.4 — Tổng kiểm chứng Đỏ → Xanh 100% & Xuất gói 5 File:** `npm run test:physics` (`106/106` Contracts, `46/46` L0–L4, `55/55` Pairwise L3.2 Rapier3D thật, `97/97` Fleet-Pair, `p95 <= 4.0 ms`), Chaos Fuzzer 2 lượt liên tiếp **`24/24` PASS (`100%`, `0/24` lệch tất định, `AAA-U1..U4 = 0`, `#204/#219` xanh)**, `16/16` Dual-Probe `0.0 mm`, `test:aaa` (`0` vi phạm), `v84` & `v86b` E2E PASS, `auto_verify.ps1` (`120/120` file / `659/659` test + Build + `check:dist`) PASS, xuất gói 5 file `auto_memory/_SEND_TO_GEMINI/01..05_*.md`.

---

## 2. Tóm tắt 2 Mốc Liền Trước (`v9.1 Bước 2` & `v9.0`)
- **SafeLift3D v9.1 Bước 2 — ISO-Datum SSOT, Khôi phục `car` (`bus.obj`) & `97/97` Fleet-Pair Static Audit (`90d4f73`):**
  - Đồng bộ 1:1 tỷ lệ Container ISO 668/1161 từ Offline Baker (`decode_glb_vertices_helper.mjs`, `calibrationHash`) → Physics Contract (`106/106`) → Three.js/Rapier Runtime; khôi phục `bus.obj` sạch thương hiệu; Fleet-Pair Audit từ `117/142` ĐỎ → `97/97` hợp lệ PASS 100% (`0.0 mm` xuyên, `0.7 mm` trôi).
- **SafeLift3D v9.0 — Tactical Industrial UI, Physics/Perf Gate & Memory Hygiene (`7ad81d8`):**
  - Design System *Maritime Command & Steel*, cổng `test:physics` warm-up + trung vị `N=5` (`p95 <= 4.0 ms`), bisect & baseline Fleet-Pair Audit, quy hoạch gói 5 file chuẩn `auto_memory/_SEND_TO_GEMINI/`.

*(Lịch sử kế hoạch chi tiết các mốc `v8.0 → v8.6` được lưu trữ tại `auto_memory/archive/PLAN_ARCHIVE_V8.md`).*
