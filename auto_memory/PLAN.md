# SafeLift3D v4.7 — Kế hoạch Nâng cấp Đồng bộ Vật lý Nâng hạ & 60 FPS

- **STATUS:** `ACTIVE`
- **Nhánh thực thi:** `draft/safelift3d-v4-7-physics-perf-133007122026` (backup: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-133007122026 (test - safelift3d-v4-7-physics-perf).zip`)
- **Khóa `[LOCK-01..06]`:** 0 chạm tuyệt đối (`src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`).

## Các bước thực thi
- [ ] **Bước 1 — Sửa triệt để cơ học Hệ Dầm Nhiều Tầng (`spatial8`/`inline8`/`inline4`/`cascaded`) & Móc tời:** Tạo `src/sim/physics/beams/MultiTierRiggingLayout.js` (`<= 180` dòng); gắn hook mỏng vào `BeamSeedingAndAttach.js`, `hoist_contacts.js`, `BeamRestAndVisuals.js`, `footprint_rig.js` + kiểm chứng `architecture:gate` + `cog_tilt_stability` + `custom_slings` + `golden_physics_invariants` + `auto_check.ps1`.
- [ ] **Bước 2 — Đồng bộ Vật lý v4 vào `normal_hoist` (Ma sát mưa & Tagline đơn phương):** Tạo `src/rigging/NormalHoistPhysicsSync.js` (`<= 160` dòng); gắn hook mỏng vào `XpbdFrameOrchestrator.js` + `XpbdGroundAndDamping.js` + kiểm chứng `golden_physics_invariants` + `v4_real_wiring_integration` + `cog_tilt_stability` + `auto_check.ps1`.
- [ ] **Bước 3 — Tối ưu hiệu năng 60 FPS (Shadow, Pool, Cache Bishop Frame, Zero-Alloc `contactLocals`, Throttle DOM):** Sửa `ArticulatedSlingPoolFactory.js`, `HookBlockAndPoolBuilder.js`, `draw_update.js`, `XpbdFrameOrchestrator.js`, `XpbdGroundAndDamping.js`, `step_engine.js` + kiểm chứng `architecture:gate`, `npm run build`, `check:dist`, full `vitest`, `auto_check.ps1`.
- [ ] **Bước 4 — Test hồi quy, đo lại Chromium thực tế (`spatial8` nâng 3.0m & 8 nhánh căng tải + `shadowCasters < 1200`), cập nhật `STATE.md`/`CONTEXT.md` & `auto_log.ps1`.**
