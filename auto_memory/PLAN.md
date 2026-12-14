# SafeLift3D v6.2 — Điều Khiển Mở/Khóa Gù Rơ-Moóc (Xe A/B + 4 Góc FL/FR/RL/RR) Trên Menu & Floating Dock, Khóa Tương Thích Moóc Theo Cỡ Container, Sửa Lỗi Ngáng STS Hồi 4 & Căn Gọn Demo HUD

- **STATUS:** `DONE` (Hoàn tất 4/4 Pha trên nhánh `draft/safelift3d-v6-2-trailer-twistlock-dock-sts-sync-demo-hud`, xanh 6/6 cổng `auto_verify.ps1` + `122/122` Vitest `679/679` tests + Playwright Chromium 1920×1080 `4/4` `0` lỗi console + `LOCK_DIFF_LINES=0`).
- **Nhánh thực thi:** `draft/safelift3d-v6-2-trailer-twistlock-dock-sts-sync-demo-hud` (tách sạch từ `v6.1` `137dc7d`, đã chạy `./scripts/auto_backup.ps1`).
- **Ràng buộc bất biến:** **0 chạm tuyệt đối `[LOCK-01..06]`** (`src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`, `src/utils/*`, `src/seo/mini_tools_engine.js`); `src/core/` thuần SI (`m, kg, s, N, rad`, 0 DOM/Three.js); mọi file mới/sửa **`< 250` dòng** (KHÔNG nhồi `DemoSceneActions.js` đang `239L`; không nhồi `e2e/v50_*` đang `300L`, cập nhật `e2e/v61_*` giữ `< 210L`); không tạo script vá tạm; **0% thương hiệu hãng thứ 3** & **0 SĐT / 0 email cá nhân**; `shadowCasters < 900`; Zero-Alloc rAF; xanh **6/6 cổng** `auto_verify.ps1`.

## Các bước thực thi (4 Pha MVP — mỗi file mới/sửa `< 245` dòng)

- [x] **Pha 1 — Đưa Điều Khiển Mở/Khóa Gù Rơ-Moóc (Xe A/B + 4 Góc FL/FR/RL/RR) Lên Menu Chính & Floating Dock:**
  - Tạo mới **`src/ui/TrailerTwistlockQuickBar.js` (`< 210L`)**:
    - Tách bạch rõ 2 nhóm gù: **`Gù Ngáng STS`** (`0° MỞ` ↔ `90° KHÓA`) vs **`Gù Moóc Xe A`** (`Moóc A: MỞ GÙ 0°` `#16A34A` ↔ `KHÓA GÙ 90°` `#DC2626`) & **`Gù Moóc Xe B`** (hiện khi `trailer_to_trailer`), tự ẩn khi `transportMode === 'none'`.
    - Kèm popover/cụm **4 nút chốt góc độc lập `FL | FR | RL | RR`** cho từng xe hiển thị số góc khóa (`0/4..4/4`), đồng bộ 2 chiều tức thì với `TrailerTwistlockInterlock.js` (`0.85 s` xoay `0° ↔ 90°`), `TrailerTwistlockVisuals.js` + âm thanh chốt thép CC0.
    - Giữ nguyên liên động an toàn: chặn mở gù khi moóc đang treo (`trailerMinY > 0.08 m`) và bật `TWISTLOCK_LOCKED_LIFT_HAZARD` khi kéo lúc còn `>= 1` góc khóa.
  - Cập nhật **`SmartRiggingDockController.js`**, **`workspace_16x9_dock.css`**, **`TransportScenarioPanel.js`** (đưa cụm Khóa Gù Rơ-moóc lên đầu panel ngay sau 4 nút chế độ, không giấu dưới đáy), **`TopDropdownsAndTogglesBinder.js`**, **`boot.js`**: delegate gọn sang `TrailerTwistlockQuickBar.js`, giữ `0 px` chồng đè với `#bottom-dock-bar`.

- [x] **Pha 2 — Khóa Tương Thích Chiều Dài Rơ-Moóc Theo Container (Chặn Ghép Moóc 20ft Cho Công 40ft/45ft):**
  - Cập nhật **`src/core/TransportCompatibilityMatrix.js` (`< 230L`, thuần SI)**: bổ sung hàm thuần **`isTrailerCompatibleWithCargo(trailerSpec, cargoLengthM)`** — công `40ft` (`~12.192 m`) / `45ft` (`~13.716 m`) CHỈ cho phép moóc `40ft`/`45ft` (`SKELETON_40FT_STRAIGHT`, `GOOSENECK_40FT_HC`, `EXTENDABLE_COMBI_EU`, `CONTAINER_TIPPER_40FT`, `PORT_BOMB_CART_45FT`, `PORT_ROLL_TRAILER_RORO`, `FLATBED_STD_40FT`, `STEP_DECK_53FT`), **CẤM TUYỆT ĐỐI** moóc `20ft` (`SKELETON_20FT_*`, `ISO_TANK_20FT_DROPFRAME`, `RGN_LOWBOY_4AXLE`, `LOWBED_5AXLE_RAMPS`). Công `20ft` cho phép moóc `20ft` hoặc đa năng `20/40ft`.
  - Cập nhật **`src/core/TractorTrailerCoupler.js`**, **`src/ui/TransportScenarioPanel.js`**, **`src/ui/IsoContainerSelectorUi.js`**: lọc cả Xe A lẫn Xe B qua `isTrailerCompatibleWithCargo`, tự động đổi sang cặp `(Đầu kéo + Rơ-moóc)` hợp lệ khi đổi cỡ Container (`20ft ↔ 40ft ↔ 45ft`) cả trên UI lẫn Demo và căn 4 gù khít `<= 0.003 m`.

- [x] **Pha 3 — Sửa Triệt Để Lỗi Ngáng STS Bay Tách Khỏi Container Trong Demo Hồi 4 & Căn Gọn Cinema Demo HUD:**
  - Cập nhật **`src/ui/demo/DemoStsAndParabolicRunner.js`**, **`src/ui/demo/DemoSmoothTransitions.js`** (0 dòng nhồi vào `DemoSceneActions.js`!) & **`src/rigging/StsUnifiedPhysicsAdapter.js`**:
    - Khi Demo Hồi 4 (`demoEccentricCogTilt`, nghiêng CoG `>= 6°`) chạy với Ngáng STS Spreader: tự động chuyển sang **`attachMode = 'cable'`** đấu **4 sợi cáp thép + 4 ma ní hữu hình** từ 4 lỗ tai cẩu 40T OOG Pad-Eyes (`Y_pin = -0.1658 m`) xuống 4 góc nóc container (`0 mm` bay tách) và cân bằng CoG + phục hồi chế độ cũ cuối Hồi 4.
    - Chốt bất biến cho `sts_direct`: khi còn ở chế độ gắp trực tiếp, ngáng STS luôn ngồi khít `<= 0.003 m` trên nóc & nghiêng đồng bộ quaternion với container.
  - Cập nhật **`src/styles/demo_cinematic.css`** & **`src/ui/demo/DemoHudOverlay.js`**: đặt `#demo-cinema-hud` ở `bottom: calc(env(safe-area-inset-bottom, 0px) + 18px)`, `width: min(1280px, 94vw)`, tinh gọn padding 2 hàng & letterbox mỏng để **100% nút `HỒI 1..8` nằm gọn trong viewport `1920×1080` & `1366×768`** (`rect.bottom <= window.innerHeight - 12`, không cắt cụt).

- [x] **Pha 4 — Kiểm Chứng Định Lượng 6/6 Cổng, Golden Tests & E2E 1920×1080:**
  - Tạo **`test/v62_trailer_twistlock_dock_sts_demo_sync.test.js` (`< 220L`)** kiểm chứng đủ 3 trụ cột (mở/khóa độc lập Xe A/B + 4 góc + chặn mở khi treo + hazard; `isTrailerCompatibleWithCargo` chặn moóc 20ft cho 40/45ft & auto-swap; Demo Hồi 4 STS cable 4 nhánh / direct flush `<= 0.005 m`).
  - Mở rộng **`e2e/v61_cargo_datum_trucks_autocontrast_16x9.spec.js` (`< 210L`)** trên Chromium `1920×1080`: kiểm tra `trailer_to_trailer` thấy & bấm được nút `Gù Moóc Xe A` / `Xe B` + `FL/FR/RL/RR` (`0 px` chồng đè dock đáy), bật Cinema Demo nhảy `HỒI 4` đo `HỒI 1..8` `rect.bottom <= window.innerHeight - 8` và Ngáng STS không bay tách rời container.
  - Xanh **6/6 cổng** `./scripts/auto_verify.ps1`, `LOCK_DIFF_LINES=0`, cập nhật `SYSTEM_3D_SPECS_AND_LINKING_SPEC.md`, `STATE.md`, `CONTEXT.md` (`<= 12 KB`), `PLAN.md`, chạy `auto_canvas_blueprint.ps1`, `auto_log.ps1`, `auto_handoff.ps1`.

## Bổ sung sau (nếu Founder cần)
- Nút phím tắt nhanh (`Shift+A` / `Shift+B`) mở/khóa nhanh toàn bộ gù Xe A / Xe B trong Xưởng 3D.
