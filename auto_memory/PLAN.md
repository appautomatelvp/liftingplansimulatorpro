# SafeLift3D v4.7 — Kế hoạch Nâng cấp & Tối ưu Toàn diện (5 Bước MVP)

- **STATUS:** `ACTIVE`
- **Nhánh thực thi:** `draft/safelift3d-v4-7-physics-perf-133007122026` (backup: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-133007122026 (test - safelift3d-v4-7-physics-perf).zip`)
- **Khóa `[LOCK-01..06]`:** 0 chạm tuyệt đối (`src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`).

## Các bước thực thi (MVP)
- [x] **Bước 1 — Khơi thông Cổng Quản trị V8.2 & Làm sạch Bản đồ dự án:** Sửa `scripts/auto_map.ps1`, `scripts/auto_check.ps1` (tự động loại trừ thư mục trong `.gitignore`) & cập nhật `test/kit_governance_and_scripts.test.js` theo chuẩn V8.2 + kiểm chứng `auto_check.ps1` & `vitest`.
- [x] **Bước 2 — Hoàn tất & Khóa hồi quy Cơ học Hệ Dầm Nhiều Tầng (`spatial8`/`inline8`/`inline4`/`cascaded`):** Nối fallback hanger trong `src/sim/physics/beams/BeamRestAndVisuals.js` + tạo `test/v47_multitier_and_perf.test.js` + kiểm chứng `architecture:gate`, `cog_tilt_stability`, `custom_slings`, `golden_physics_invariants`.
- [x] **Bước 3 — Đồng bộ Vật lý v4 vào `normal_hoist` (Ma sát mưa & Tagline đơn phương):** Tạo `src/rigging/NormalHoistPhysicsSync.js`, export qua `src/rigging/index.js`, gắn hook mỏng vào `XpbdFrameOrchestrator.js`, `XpbdGroundAndDamping.js`, `LiftMissionUiController.js` + kiểm chứng `v47_multitier_and_perf`, `golden_physics_invariants`, `v4_real_wiring_integration`, `cog_tilt_stability`.
- [ ] **Bước 4 — Tối ưu 60 FPS iGPU (`shadowCasters < 1200` & Zero-Alloc `contactLocals`):** Sửa `ArticulatedSlingPoolFactory.js`, `HookBlockAndPoolBuilder.js`, `CargoContactsAndBridleBalance.js` + kiểm chứng `v47_multitier_and_perf`, `performance_idle_and_ram`, `performance_budget`, `rigging`, `build`, `check:dist`.
- [ ] **Bước 5 — Vá sạch 100% Tiếng Việt Tab 6, Ổn định E2E Chromium & Nghiệm thu 6/6 Cổng:** Sửa `TaglineAndObstacleEngine.js`, `e2e/safelift3d_v4_aaa.spec.js`, chạy `./scripts/auto_verify.ps1 -WithE2E -E2ESpec "e2e/safelift3d_v4_aaa.spec.js e2e/unified-physics.spec.js" -E2EProject fhd-1080p`, đồng bộ `STATE.md`/`CONTEXT.md` & `auto_log.ps1`.

## Bổ sung sau (Chưa làm ở lượt này)
- Chạy `Dọn dẹp Auto Memory` nén gọn `auto_memory/HISTORY.md` (< 200 dòng).
- Lazy-split `vendor-cannon` & các hộp thoại ít dùng để giảm bundle `app.js`.
- Tiếp tục tách Strangler Fig cho 5 file cũ `> 800` dòng khi cần đụng sâu.
