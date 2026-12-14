# SafeLift3D v5.0 — Kế hoạch Nâng cấp Hệ 3D Fleet, Tem Hàng Hải & Khóa Gù Moóc

- **STATUS:** `ACTIVE`
- **Nhánh thực thi:** `draft/safelift3d-v4-7-physics-perf-133007122026` (backup: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-145714122026 (test - v5-0-fleet-sts-decals-twistlock).zip`)
- **Khóa `[LOCK-01..06]`:** 0 chạm tuyệt đối (`src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`, `src/utils/*`, `src/seo/mini_tools_engine.js`).

## Các bước thực thi (MVP 5 Pha)
- [x] **Pha 1 — Hệ Tem, Nhãn & Biển Hàng Hải Chuẩn Quốc Tế (`/app/` & `/academy/`):** Giải nén gói tem vào `public/models/maritime-tags/`, tách logic thuần `SafeLiftTagCatalog.js` + `MaritimeTagRandomizer.js` vào `src/core/`, dựng `MaritimeTagPlacer.js` + `ContainerMaritimeTagsHook.js` vào `src/graphics/`, gắn vào `IsoContainerCargoBuilder.js` (tâm `-H/2`) & `academy_3d_viewer.js` (đáy `0`), kèm nút Đổi tem ngẫu nhiên & Bật/Tắt tem.
- [x] **Pha 2 — Hệ Ngáng Chụp STS Fleet CAD (13 `.glb` nén Meshopt, SI 1:1):** Tạo `scripts/sync_v50_3d_assets.mjs` giải nén & nén Meshopt toàn bộ 63 file `.glb` (13 STS + 32 Trailer + 18 Tractor) + trích spec SI sạch 100% thương hiệu thứ 3; tạo `StsFleetCatalog.js` + `StsFleetCadLoader.js` (MeshoptDecoder + LRU cache); nối hook mỏng vào `StsSpreaderMeshBuilder.js`.
- [x] **Pha 3 — Hệ Đầu Kéo Tractor (18) + Rơ-Moóc Trailer (32) Ghép Ngẫu Nhiên & 3 Kịch Bản Nâng Hạ:** Tạo `TransportFleetCatalog.js` + `TractorTrailerCoupler.js` trong `src/core/` (chuẩn SI 1:1, xoay `+Z → +X`, khớp fifth-wheel ↔ kingpin), `TransportRigLoader.js` + `TransportRigBuilder.js` trong `src/graphics/`, `TransportScenarioPanel.js` trong `src/ui/` (Đất ↔ Moóc, Moóc ↔ Đất, Moóc A ↔ Moóc B), nối `transportSupportY` vào sàn moóc.
- [x] **Pha 4 — Khóa An Toàn Gù Twistlock Moóc Chở Container & Hiệu Ứng Tháo/Khóa Gù 3D:** Tạo `TrailerTwistlockInterlock.js` (`LOCKED` mặc định khi container đặt khớp gù moóc, chặn nâng cứng tại `step_engine.js` & `LiftMission3DVisualizer.js`), tạo `TrailerTwistlockVisuals.js` (xoay 90° + đèn + âm thanh Web Audio CC0), nối UI Mở/Khóa Gù Moóc.
- [ ] **Pha 5 — Kiểm chứng 6/6 Cổng & Bàn Giao:** Tạo Golden Test `test/v50_fleet_decals_twistlock.test.js` & E2E `e2e/v50_fleet_decals_twistlock.spec.js`, chạy `auto_verify.ps1` 6/6 cổng, đồng bộ `STATE.md`, `CONTEXT.md`, `CANVAS_BRIDGE_BLUEPRINT.md`, `MAP.md`, `HISTORY.md`.
