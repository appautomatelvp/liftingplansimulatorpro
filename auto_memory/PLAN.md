# SafeLift3D v5.7 — Tích Hợp Kép `STS.html` (Tab 3 `/academy/` + Thay Thế 100% STS `/app/`), Tổng Diệt Xuyên Khối 3D (Ti Ben + Khoang Sàn Thật) & Đại Tu Demo Full-Track Khớp Beat

- **STATUS:** `ACTIVE`
- **Nhánh thực thi:** `draft/safelift3d-v5-7-sts-dual-integration-zero-clip-full-demo` (tách sạch từ `v5.6` `d98891a`, đã nén backup checkpoint `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-201514122026 (test - safelift3d-v5-7-sts-dual-integration-zero-clip-full-demo).zip`).
- **Ràng buộc bất biến:** **0 chạm tuyệt đối `[LOCK-01..06]`** (`src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`, `src/utils/*`, `src/seo/mini_tools_engine.js`); `src/core/` thuần SI (`m, kg, s, N, rad`, 0 DOM/Three.js); mọi file mới/sửa **`< 250` dòng**; **0% thương hiệu hãng thứ 3** (lọc sạch `'Crosby'` & `'Evergreen'` từ `STS.html`); `shadowCasters < 1200`; `disposeObject3D` sạch VRAM.

## Kiểm toán Xung đột & Phân rã `_INBOX_HTML/01_NEW_FEATURES/STS.html` (`6,811` dòng)
- **Thương hiệu cần lọc sạch:** 2 chuỗi phát hiện trong `STS.html` (`Crosby`, `Evergreen`) → thay bằng nhãn kỹ thuật trung tính SafeLift3D.
- **Tách rạch ròi Logic SI vs Đồ họa vs UI (`< 250` dòng/file):**
  - `src/core/StsSpreaderIsoSpecs.js` (thuần SI, 0 DOM/Three.js): hằng số ISO 668/1161, 6 chế độ (`20ft / 30ft / 40ft / 45ft / 2x20ft_cell / 2x20ft_sep`), tự trọng/SWL, công thức tọa độ tức thì `computeStsTwistlockLocals()` & `computeStsLiftingPointsLocal()` (`X = ±(xOuter - 0.035)`, `Z = ±0.875`).
  - `src/graphics/StsSpreaderPartsHelper.js`, `src/graphics/StsSpreaderArticulation.js`, `src/graphics/StsSpreaderIsoBuilder.js`: dựng đầy đủ Main Frame, Staggered Telescopic I-Beams, End Beams, HPU Cabinet, LED Signal Bank, Twin-Lift Separating Carriages + Drop Boxes, 4/8 Forged Stadium Twistlocks (`0°↔90°` + landing pins + flags), Monolithic V-Scoop Corner Flippers (`0°↔180°`), Headblock Interface & 4 Welded 40T OOG Lifting Pad-Eyes; export `createIsoStsSpreader(config)` có `dispose()` sạch VRAM.
  - `src/academy/academy_sts_lab.js` + `src/academy/academy_sts_lab.css` (scoped `.sts-lab-*`, Lazy-Load 0 KB khi chưa mở Tab 3, `destroy()` khi rời tab).

## Các bước thực thi (5 Pha MVP — mỗi file `< 250` dòng)

- [x] **Pha 1 — Bóc Tách Lõi Chuẩn ISO Từ `STS.html` & Dựng Tab 3 Độc Lập Trên `/academy/` + `/vi/cam-nang/`:**
  - Tạo `src/core/StsSpreaderIsoSpecs.js`, `src/graphics/StsSpreaderPartsHelper.js`, `src/graphics/StsSpreaderArticulation.js`, `src/graphics/StsSpreaderIsoBuilder.js` (đủ `createIsoStsSpreader(config)` với `updateConfig`, `stepAnimation`, `getTwistlockWorldPoints`, `getLiftingPointsLocal`, `getLiftingPointsWorld`, `getBoundsMetrics`, `dispose`).
  - Tạo `src/academy/academy_sts_lab.js` + `src/academy/academy_sts_lab.css` (scoped `.sts-lab-*`, Lazy-Load Three.js chỉ khi bấm Tab 3, dọn sạch WebGLRenderer & VRAM khi rời Tab 3; đủ điều khiển đổi cỡ ống lồng mượt, Flippers độc lập/tất cả, khóa/mở Twistlock `0°↔90°`, bật/tắt Container mẫu chụp khít `0 mm`, highlight Lifting Points, đổi góc máy nhanh + nút **"Đưa cấu hình STS này vào Xưởng 3D (/app/)"**).
  - Cập nhật thanh điều hướng 4 Tab song ngữ VI/EN trong `src/academy/academy_renderer.js`, `academy/index.html`, `vi/cam-nang/index.html` & `src/seo/url_launch_apply.js` (Tab 3 `3. STS / QC Spreader 3D` / `3. Mô phỏng Ngáng QC / STS (3D)` ngay cạnh `2. Container & Project Cargo`).

- [x] **Pha 2 — Thay Thế 100% Ngáng STS Spreader Bên Trong `/app/` Bằng Lõi `STS.html` Mới:**
  - Cập nhật `src/sim/cargo/meshes/StsSpreaderMeshBuilder.js` & `src/sim/cargo/meshes/StsFeetAndHeadblock.js`: thay thế 100% đường dựng STS cũ (bỏ cả GLB cũ sai tỷ lệ lẫn procedural cũ) bằng `createIsoStsSpreader()`; bảo toàn 100% Khung OHF (`20/40/45ft`, `+2.0 m` khớp `0.000 m`), chốt gù ngồi khít nóc container `<= 3 mm`, Flippers ôm ngoài `2.438 m` không xuyên vỏ.
  - Cập nhật `src/sim/physics/cables/LiftPointAnchorsAndSpecs.js`, `src/rigging/UnifiedShackleSync.js`, `src/rigging/StsUnifiedPhysicsAdapter.js`: đọc trực tiếp `getLiftingPointsLocal()` từ `StsSpreaderIsoBuilder` để tâm chốt Ma ní khóa khít **`<= 0.004 m`** vào đúng lỗ tai cẩu Lifting Point ở mọi cỡ (`20/30/40/45ft/Twin`) khi chạy chế độ Đấu cáp 4 nhánh (`cable`).
  - Cập nhật `src/sim/session/modules/StsAndBeamModeUi.js` & `src/sim/session/modules/StsAttachAndSizeActions.js`: đồng bộ đủ nút chức năng STS mới (cỡ `20/30/40/45ft/Twin`, `Gắp trực tiếp / OHF +2.0m / Đấu cáp qua Lifting Points`, Đóng/Mở Flippers, Khóa/Mở Twistlock STS) cùng tự trọng & SWL thật vào Telemetry.

- [x] **Pha 3 — Tổng Kiểm Toán & Diệt Tận Gốc 0 mm Xuyên Khối 3D Toàn Hệ Thống (Ti Ben + Khoang Sàn Thật + Va Chạm Lưới Thực):**
  - Tạo `src/graphics/TrailerTipperRig.js`: ẩn/cắt sạch khung ben vàng & ti ben đóng băng cao `4.70 m` trong `07_container_tipper_40ft.glb`, dựng **Cụm Khung Ben + Ti Ben Thủy Lực 4 Đốt Khớp Nối Thật** quay quanh bản lề đuôi (`0°` mặc định nằm phẳng hoàn toàn → 0 mm xuyên container; kéo thanh trượt **"Góc nâng Ti Ben `0°–45°`"** trong `TransportScenarioPanel.js` làm khung ben, 4 đốt ti ben, container khóa gù & collider mặt nghiêng Rapier3D nghiêng đồng bộ `0° ↔ 45°`).
  - Tạo `src/graphics/MeshPenetrationGuard.js` & cập nhật `src/core/TransportCompatibilityMatrix.js`, `src/core/TractorTrailerCoupler.js`, `src/graphics/TransportRigBuilder.js`, `src/graphics/TrailerTwistlockVisuals.js`, `src/rigging/TransportMultibodyPhysics.js`, `src/sim/scene/CompassAndHomePadMarks.js`:
    - Đo **Khoang Sàn Trống Thực (`Clear Deck Envelope`)** cho đủ 17 moóc cẩu hàng (phát hiện vách chắn đầu `Headboard`, bậc cổ ngỗng `Gooseneck Step`, cầu dẫn `Rear Ramps`, phễu `Bomb Cart`) → cấm ghép hàng vượt khoang sàn trống và kẹp `cargoAlignOffsetX` cách mọi vách/bậc `>= 40 mm`.
    - Kiểm toán giao cắt Real Sub-Mesh AABB Đầu kéo ↔ Rơ-moóc (`<= 5 mm`, trượt Sliding Fifth-Wheel nếu cần) và khóa `cargoBottomY === measuredSupportTopY` (`<= 2 mm`).
    - Dịch chuyển 4 dấu góc chữ L (`CompassAndHomePadMarks.js`) sang bãi hạ đích khi `trailer_to_ground` và ẩn sạch dưới gầm bánh xe khi `trailer_to_trailer`.

- [x] **Pha 4 — Đại Tu Chế Độ Demo 3D Full-Track (~2:30–3:00 Khớp 100% Độ Dài Bài Nhạc & Nhịp Beat 8 Hồi):**
  - Cập nhật `src/ui/demo/DemoTimelineScript.js`, `src/ui/demo/DemoTransportTimeline.js`, `src/ui/demo/DemoDirector.js`, `src/ui/demo/DemoCameraRig.js`, `src/ui/demo/DemoSceneActions.js`, `src/ui/demo/DemoTransportActions.js`, `src/ui/demo/DemoSmoothTransitions.js`, `src/ui/demo/DemoHudOverlay.js`:
    - Xóa hẳn trần `38–40 s` — đọc `totalDuration = audioEngine.getDuration()` (fallback `165.0 s`), mọi mốc 8 Hồi chuẩn hóa theo `tNorm ∈ [0.00, 1.00]`, nối trực tiếp `DemoAudioBeatEngine` (Bass + Beat Peak) đồng bộ nhịp chuyển góc/hiệu ứng, khóa cứng `slopeDeg === 0`.
    - Xây đủ **8 Hồi kịch tính** (`Hồi 1` Hero + Time-Lapse + CAD/X-Ray; `Hồi 2` Twistlock Macro STS/Moóc + Nhớm cáp + Overlays 3D; `Hồi 3` Trọn chu trình Gắp–Chuyển–Hạ `<= 5 mm`–Khóa 4/4 gù; `Hồi 4` Kéo lệch CoG nghiêng một bên `|tilt| >= 6°` + cảnh báo + cân bằng lại; `Hồi 5` Bão cấp 8–9 `>= 18 m/s` + mưa lớn + đèn pha; `Hồi 6` Dịch bãi trống an toàn + Cắt 1 nhánh cáp đúng cú drop nhạc + Zoom va chạm XPBD/tia lửa/bụi/móp; `Hồi 7` Hoàng hôn hồi phục 100% + hạ đặt & khóa gù; `Hồi 8` Outro cuối bài + Snapshot/Restore 100% kể cả góc Ti Ben & CoG).
    - Nâng cấp `DemoHudOverlay.js` hiển thị `MM:SS / MM:SS`, thanh tiến độ và **8 nút nhảy nhanh `Hồi 1..8`**.

- [ ] **Pha 5 — Dọn Inbox `STS.html`, Kiểm Chứng 6/6 Cổng & Chụp Ảnh E2E 1920×1080:**
  - Di chuyển `_INBOX_HTML/01_NEW_FEATURES/STS.html` → `_INBOX_HTML/02_DONE/STS.html` (sạch cảnh báo inbox `auto_check.ps1`).
  - Tạo Golden Test `test/v57_sts_dual_zero_clip_and_fulltrack_demo.test.js` (`< 240` dòng), cập nhật `test/academy_2d_hub.test.js`, `test/demo_mode_beat_sync.test.js` & `e2e/v50_fleet_decals_twistlock.spec.js` chụp đủ bộ ảnh 1920×1080 (Tab 3 `/academy/`, STS mới trong `/app/` direct & cable pad-eyes, `CONTAINER_TIPPER_40FT` `0°` & `25°`, kiểm chứng 0 xuyên `FLATBED/LOWBED/STEP_DECK`, Demo Full-Track Hồi 2/4/5/6).
  - Chạy `./scripts/auto_verify.ps1 -WithE2E` xanh **6/6 cổng**, xác minh `0 diff` trên `[LOCK-01..06]`, đồng bộ `SYSTEM_3D_SPECS_AND_LINKING_SPEC.md`, `STATE.md`, `CONTEXT.md`, `MAP.md`, `HISTORY.md`, `HANDOFF.md`, `CANVAS_BRIDGE_BLUEPRINT.md` và chốt commit sạch.

## Bổ sung sau (nếu Founder cần)
- Bổ sung chế độ Dual Tandem `2×40ft` / Quad `4×20ft` dùng 2 cụm `createIsoStsSpreader()` song song nối qua `TandemSeparatorBridge` ngay trên Tab 3 `/academy/`.
- Bổ sung preset góc nghiêng Ti Ben tự động trong kịch bản Demo riêng cho `CONTAINER_TIPPER_40FT`.
