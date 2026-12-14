# SafeLift3D v5.5 — Vá Triệt Để 8 Ảnh Lỗi Hình Học/Tem/Gù, Đồng Bộ Tồn Đọng v5.4 & Đại Tu Chế Độ Demo Thực Tế (Bỏ Nền Dốc + Tương Thích Xe/Moóc)

- **STATUS:** `ACTIVE`
- **Nhánh thực thi:** `draft/safelift3d-v5-5-visual-polish-and-demo-overhaul` (đã tạo từ `v5.4` xanh 6/6 cổng + backup checkpoint `_BACKUPS_LOCAL/... (test - safelift3d-v5-5-visual-polish-and-demo-overhaul).zip`)
- **Khóa `[LOCK-01..06]` & Physics Quarantine:** **0 chạm tuyệt đối `[LOCK-01..06]`**; `src/core/` thuần SI (`m, kg, s, N, rad`, 0 DOM, 0 Three.js); mọi file mới/sửa **`< 250` dòng** (kể cả rút gọn `TransportPhysicsProfile.js` từ `251` & `DemoSceneActions.js` từ `259` xuống `<= 240` dòng); **0% thương hiệu hãng thứ 3**; `shadowCasters < 1200`.

## Các bước thực thi (6 Pha MVP — mỗi file `< 250` dòng)

- [x] **Pha 1 — Vá Triệt Để Gù Twistlock Nhân Đôi / Bay Trên Chắn Bùn & Đà Kê Gỗ Lọt Bánh Xe (Ảnh 1 & 2):**
  - Cập nhật `src/graphics/TrailerTwistlockVisuals.js` & `src/graphics/TransportRigBuilder.js`:
    - Quét ẩn (`visible = false`) toàn bộ sub-mesh gù tĩnh vàng gốc (`twistlock`, `lock_head`, `corner_lock` hoặc hộp vàng nhỏ nhô trên mặt bolster tại 4 góc) khi nạp `.glb` moóc; đồng bộ gắn lại cụm gù sau khi `.glb` moóc nạp xong.
    - Bắn tia **Raycast thẳng đứng (`-Y`)** từ `(x_tw, deckY + 0.50, z_tw)` CHỈ vào mesh của **Rơ-moóc (`TrailerMesh`)** (loại trừ 100% đầu kéo/chắn bùn). Nếu lệch mép, dò tìm mặt thép dầm bolster gần nhất trong bán kính `<= 0.35 m` dọc trục X của moóc; không có bolster hợp lệ thì không dựng gù bay; đảm bảo mỗi moóc có `<= 4` cụm gù đang hoạt động, `0` gù chồng đôi và khoảng cách đế gù tới mặt bolster `<= 0.005 m`.
  - Cập nhật `src/graphics/JobsiteSiteVisuals.js` & `src/ui/TransportScenarioPanel.js`: tự động ẩn đà kê gỗ (`dunnageGroup.visible = false`) khi `transportActive === true` (`trailer_to_ground` / `trailer_to_trailer`), hiện lại sạch khi tắt xe.

- [x] **Pha 2 — Vá 4 Lỗi Hiển Thị Trên Container Khô / Lạnh (`45G1`, `22R1` & Cửa Sau `Bay L2/R2` — Ảnh 3, 4, 5):**
  - Cập nhật `src/graphics/ContainerMaritimeTagsHook.js` & `src/graphics/SurfaceConformalDecal.js`:
    - Quét mesh/material có sẵn trong `.glb` (`hc_tri`, `hc_albedo`, `retro_hc_tape`, `hc_triangle`): nếu container HC đã có tam giác `2.9m / 9'6"` & băng phản quang sẵn trên 2 vách hông → **không spawn trùng** `decal_high_cube_29m` / `decal_high_cube_tape` (tổng số tam giác HC mỗi vách hông `=== 1`).
    - Đẩy chữ dọc vách hông (`vert_id_valley`, `vert_iso_valley`) nổi thêm `+0.004 m` theo pháp tuyến `±Z` + `polygonOffset (-2, -2)` + `depthWrite: false` chống cắt đứt bởi sóng tôn.
    - Đặt `device_3d_iot_smart_tracker` gọn giữa `Bay L1` (cách `Rod #1 >= 30 mm`) hoặc đầu trước — cấm đè `Rod #1..#4`.
    - Ẩn khung vuông phụ thừa sau biển IMDG tại `Bay L2`, nâng offset lên `+0.0045 m` + `polygonOffset (-2, -2)` diệt 100% sọc trắng Z-fighting.
  - Cập nhật `src/graphics/DynamicDataPlateRenderer.js` & `src/core/MaritimeTagRandomizer.js`: thêm hàm sinh động **Bảng UN Cam 4 chữ số** (`512×205`, `2.1→1978`, `2.2→1066`, `2.3→1005`, `3→1203/1993`, `4.1→1325`, `4.2→1361`, `4.3→1402`, `5.1→1942`, `5.2→3105`, `6.1→2810`, `8→1824/1830`, `9/Marine→3082`) — 0 bảng UN cam trống trơn!
  - Cập nhật `src/graphics/IsoDoorStencilRenderer.js` & `src/ui/ContainerAnatomyInspectorUi.js`:
    - Đo bề rộng sạch `Bay R2`, giữ lề phải bắt buộc **`>= 55 mm`** trước mép ron phải + auto-fit font chuỗi `6 số seri + [Check Digit]` để khung vuông `[7]` không bao giờ cấn mép.
    - Nâng cấp định vị Thẻ Hover trong `ContainerAnatomyInspectorUi.js` né hoàn toàn Bounding Box 2D vùng đang highlight (nửa phải → đẩy trái/xuống dưới cách `>= 36 px` & kẹp trong viewport).

- [x] **Pha 3 — Vá Triệt Để ISO Tank `22T6 / 22T8 / 42T6` & Platform `29P0` (Ảnh 6, 7, 8):**
  - Cập nhật `src/graphics/SurfaceConformalDecal.js` & `src/graphics/ContainerMaritimeTagsHook.js`:
    - Bỏ hoàn toàn tấm vuông đen đặc sau biển hình thoi ISO Tank; dùng khay nhôm hình thoi 45° sáng `#BCC4CE` (`metalness: 0.78`, `roughness: 0.34`) và ẩn khung chữ thập/hình thoi cũ lệch của `.glb`.
    - Dựng cụm **Giá Đỡ Thép Trắng (`TankPlacardRack`)** gồm 2 thanh đứng `30×30 mm` đồng màu `Tank_Frame` hàn nối liền từ dầm ngang trên xuống dầm ngang đáy khung (nằm gọn trong phủ bì `2.438 m`, đầu sau né thang `>= 140 mm`) → gắn khay nhôm IMDG + Bảng UN Cam 4 số + Biển áp suất `plate_iso_tank_data` tựa lưng `<= 3 mm` lên 2 thanh đứng này (**0 mm bay!**).
    - Thu gọn Tam giác Điện cao thế về **`115 mm`** gắn sát mặt trong trụ cạnh chân thang sao cho `|Z| <= 1.219 m` (0 mm chòi mép).
  - Cập nhật `src/graphics/DynamicDataPlateRenderer.js`, `src/sim/cargo/meshes/IsoContainerCargoBuilder.js` & `src/rigging/UnifiedOogAndBeamSync.js`:
    - Xuất biến thể **Biển CSC Compact Ngang (`200×100 mm`)** khi bụng dầm `< 0.30 m` (`29P0` cao `370 mm` hoặc Flat Rack gập), căn giữa lòng bụng dầm (`topY <= beamTopY - 0.035 m`).
    - Khóa đáy hàng OOG trên `29P0/42P0/22P3/42P3` bám khít `measuredDeckTopY` của `wood_deck` (`<= 0.002 m`, 0 mm khe hở không khí & 0 mm xuyên sàn gỗ).

- [ ] **Pha 4 — Đại Tu Chế Độ Demo 3D (`SafeLiftDemo` v5.5 — Bỏ Nền Dốc & Tương Thích Xe/Moóc):**
  - Cập nhật `src/ui/demo/DemoTimelineScript.js`, `src/ui/demo/DemoSmoothTransitions.js`, `src/ui/demo/DemoSceneActions.js` (`<= 240` dòng), `src/ui/demo/DemoCameraRig.js`, `src/ui/demo/DemoDirector.js` & tạo mới `src/ui/demo/DemoTransportActions.js` (`< 150` dòng):
    - **Bỏ hoàn toàn nền đất chéo:** Gỡ 100% `slopeDeg` / `SmoothGroundSlope` khỏi Demo timeline & actions → `slopeDeg === 0` xuyên suốt 100% thời lượng Demo.
    - **Demo 2 nhánh theo ngữ cảnh (`!isTransportActive` vs `isTransportActive`):**
      - Bãi trống (`!isTransportActive`): Time-lapse → Nhớm S-Curve + góc/vector → Nâng & xoay Yaw nhẹ → Gió/mưa ngắn nền phẳng `0°` → Cắt 1 nhánh cáp cận cảnh `3.0 s` → Hồi phục 100%.
      - Có Xe/Moóc (`isTransportActive === true`): Mở rộng **Frustum-Fit `Box3`** bao trọn Đầu kéo + Rơ-moóc (A & B) + Hàng + Ngáng + Móc; lướt cận cảnh **tự động mở 4/4 gù Twistlock (`90°→0°`)** kèm phụ đề VI/EN; nhấc tách êm khỏi moóc (0 mm xuyên xe); trình diễn chuyển làn/hạ đặt chuẩn xác; **tuyệt đối KHÔNG cắt cáp thả rơi lên nóc xe/moóc**; Snapshot & Restore 100% vị trí xe, trạng thái từng gù `FL/FR/RL/RR`, thời tiết, móc & camera khi thoát.

- [ ] **Pha 5 — Dọn Sạch Tồn Đọng v5.4 & Đồng Bộ Tài Liệu Hệ Thống:**
  - Rút gọn `src/core/TransportPhysicsProfile.js` (`251 → <= 242` dòng) hết cảnh báo `⚠️>250`.
  - Xóa sạch 2 file shim chết đã kiểm chứng 0 tham chiếu: `src/sim/cargo/meshes/OpenTopIsoMesh.js` & `src/sim/cargo/meshes/ReeferMachineryMesh.js`.
  - Cập nhật `auto_memory/SYSTEM_3D_SPECS_AND_LINKING_SPEC.md` lên chuẩn v5.5 và làm mới `auto_memory/HANDOFF.md` bằng `./scripts/auto_handoff.ps1`.

- [ ] **Pha 6 — Kiểm Chứng Định Lượng 6/6 Cổng (Golden Tests + E2E Chromium 1920×1080):**
  - Tạo `test/v55_visual_polish_and_demo_overhaul.test.js` (`< 230` dòng), cập nhật `test/demo_mode_beat_sync.test.js` & `e2e/v50_fleet_decals_twistlock.spec.js` chụp ảnh 1920×1080 nghiệm thu trực quan 8 góc lỗi + 2 nhánh Demo (có xe & không xe).
  - Chạy `./scripts/auto_verify.ps1 -WithE2E` xanh **6/6 cổng**, chạy `./scripts/auto_log.ps1` đồng bộ `STATE.md`, `CONTEXT.md`, `MAP.md`, `HISTORY.md`, `CANVAS_BRIDGE_BLUEPRINT.md` và chốt commit sạch.
