# KẾ HOẠCH TRIỂN KHAI CHỨC NĂNG CINEMATIC 3D DEMO KHỚP NHỊP BEAT (BEAT-SYNCED SHOWREEL MODE)
> **Mục đích:** Bổ sung nút **`🎬 Demo`** chuyên nghiệp ngay trên Thanh Đỉnh (`#top-bar`). Khi bấm, toàn bộ tinh hoa 3D của SafeLift3D tự động trình diễn trực tiếp trong không gian 3D với góc quay **Flycam Cinematic** kết hợp phát nhạc nền của Founder (`public/audio/safelift-demo-theme.mp3`, `02:23`), đồng bộ chính xác từng hành động hoán đổi kiện hàng/dầm ngáng/cáp xích, tinh chỉnh thông số trực tiếp, nâng thử, cắt cáp phá hủy vật lý trọng trường 6-DOF và lật cẩu quá tải theo đúng từng nhịp beat & cú Drop của bản nhạc.
> **Trạng thái:** `DONE` (Đã hoàn tất 6/6 bước — giữ `hook_only` không dùng cẩu 3D theo chỉ đạo Founder, bổ sung ánh sáng ngày/đêm/hoàng hôn & bão mưa, tốc độ Flycam theo nhịp nhạc; `demo_mode_beat_sync.test.js` 4/4, `13/13` Playwright E2E `layout` + `saas-accessibility`, `architecture:gate`, `vite build`, `check:dist` & kiểm chứng trực tiếp 3D xanh 100%).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-113003122026 (test - cinematic-beat-demo-mode).zip`).

---

## 1. PHÂN TÍCH BẢN NHẠC & KỊCH BẢN TRÌNH DIỄN 7 HỒI KHỚP BEAT (`00:00 → 02:23`)

| Hồi | Khung giây nhạc | Cấu trúc nhạc | Kịch bản 3D & Camera Flycam Cinematic |
|---|---|---|---|
| **Hồi 1 — Intro** | `00:00 – 00:19` | Synth Arpeggio tăng dần cao trào → snare riser `00:18` | Tự đóng tủ thông số phải, mở thanh Cinema Demo HUD (sóng EQ + phụ đề + nút Dừng `Esc`), khởi động Flycam góc thấp bay mượt quanh **Flat Rack (OOG) + Modular Spreader Beam** dưới ánh sáng **Dark Studio / Theo Giờ VN**. |
| **Hồi 2 — Drop 1 (Showcase Hoán Đổi)** | `00:19 – 00:38` | Drop 1 bùng nổ, nhịp 4/4 mạnh mỗi ~`0.48s` (cụm 4–8 phách ~`1.9s–3.8s`) | **Khớp từng cụm nhịp phách:** hoán đổi liên tục các tổ hợp đắt giá nhất như kỹ sư chọn phương án: `00:19` **ISO 40ft + Spreader + Xích thép** → `00:22.8` **H-Beam Spreader + Cáp thép + bật Véc-tơ Lực & Cung Góc β** → `00:26.6` **STS Spreader (Bromma/Stinis) + ISO 40ft HC** → `00:30.4` **Basket Spreader + Cáp Vải Xanh + Flat Rack OOG** → `00:34.2` **Máy Biến Áp 66T + 4-Leg Bridle + Cẩu Lốp LTM 1200 + nháy CAD Edges / X-Ray**. |
| **Hồi 3 — Groove (Chỉnh Thông Số Sống)** | `00:38 – 00:57` | Nhịp groove + vocal chop dẫn tới Breakdown `00:57` | Chốt tổ hợp **Flat Rack (OOG) 25T + Modular Spreader + Cẩu Xích LR 1300**. Thay đổi mượt thông số ngay trên màn hình 3D theo beat: co giãn chiều dài Spreader, đổi loại cáp (`wire → chain → web → wire`), chỉnh chiều dài cáp & `CoG`, nháy 1 nhịp chuyển **3D ↔ Bản Vẽ 2D Orthographic ↔ Light CAD Sheet ↔ Dark Studio**. Từ `00:48` tự bấm **`⚡ Nhớm Cáp`** rồi **`▶ Nhấc Thử`** nâng kiện 25T lên lơ lửng `3,5 m` khi Flycam lượn góc ngước oai vệ. |
| **Hồi 4 — Breakdown (Khoảng Lặng Kịch Tính)** | `00:57 – 01:17` | Nhạc lắng xuống mơ màng → build-up dồn dập `01:12–01:16` | Flycam giảm tốc bay áp sát cận cảnh **Móc cẩu, Ma ní, Thước đo cao độ 3D, Trọng tâm CoG** đang treo lơ lửng trên cao kèm gió nhẹ đong đưa và bật **`💥 Va chạm`**. Đến `01:12` mở rộng góc máy + hiện cảnh báo chuẩn bị phá hủy 6-DOF! |
| **Hồi 5 — Drop 2 (Cắt Cáp & Trọng Trường 6-DOF)** | `01:17 – 01:38` | Drop 2 mạnh mẽ (`01:17.2`, phách nhấn `01:24.8`) | **Đúng nhịp `01:17.2`:** Tự động **CẮT NHÁNH CÁP DƯỚI `leg_0`** bằng Rapier3D 6-DOF thật (tia lửa, sóng quật cáp đứt rơi trọng lực, rung camera nhẹ theo bass, kiện hàng chúi nghiêng, HUD đỏ `NGUY HIỂM`)! **Đúng nhịp `01:24.8`:** Cắt tiếp nhánh **`leg_3`** → dây chằng cam OOG bật đứt tung, khối gỗ trượt văng thật xuống sàn kèm bụi bê tông & `Hư Hại %` nhảy thực tế! `01:31.5`: Reset gọn sang **ISO 40ft + H-Beam Spreader** nâng cao. |
| **Hồi 6 — Drop 3 Climax (Rơi Tự Do & Lật Cẩu Quá Tải)** | `01:38 – 02:16` | Cao trào cuối dài & cực sung | **`01:38.5`:** Cắt cả 2 cáp trên **`upper_0` & `upper_1`** trên H-Beam → rơi tự do chân thực xuống sàn (`Tải Móc → 0,00 t`, 0 giãn dây thun, bụi bê tông + nảy đàn hồi). **`01:52`:** Dựng cảnh **Cẩu Xích LR 1300 nâng quá tải `165%` + bão mưa rơi** → quay cận cảnh **đuôi xích nhấc bổng lật thật + HUD `NGUY HIỂM`**! **`02:04`:** Reset về cảnh **Hero Showcase An Toàn** (`Flat Rack OOG` nâng êm `0.0°` dưới ánh nắng Studio). |
| **Hồi 7 — Outro & Khôi Phục Sạch** | `02:16 – 02:23` | Nhạc nhỏ dần (fade-out) | Camera bay vút lên cao toàn cảnh SafeLift3D, hiện dòng kết thương hiệu, rồi tự động dừng nhạc & **khôi phục 100% trạng thái sạch ban đầu** (trả quyền điều khiển hoàn toàn cho người dùng). |

---

## 2. KIẾN TRÚC KỸ THUẬT & RÀNG BUỘC AN TOÀN (ZERO-REGRESSION)
- **Tài nguyên nhạc:** Sao chép file nhạc Founder tải lên vào `public/audio/safelift-demo-theme.mp3` (tải lười khi bấm nút Demo, **0 KB ảnh hưởng tốc độ mở app lúc đầu**).
- **Đồng bộ 2 tầng chống lệch beat (`DemoAudioBeatEngine.js`):**
  1. **Master Clock = `audio.currentTime`:** Mọi cue sự kiện bắn chính xác theo giây của file nhạc (không dùng `setTimeout`, chống trôi nhịp khi FPS dao động hoặc khi Pause/Resume).
  2. **Web Audio `AnalyserNode` (`20–150 Hz` Bass Energy):** Đo biên độ trống Bass ở 60 FPS → điều biến tốc độ lượn Flycam Cinematic mượt theo nhịp trống, bật sóng EQ 8 cột và xung nhịp viền sáng trên thanh Demo HUD.
- **KHÔNG sửa các file `[LOCK-01..06]`** (`src/core/*`, `firestore.rules`, `src/sim/manifest.js` & 6 shim, `firestoreSanitize.js`, `localDataStore.js`, `mini_tools_engine.js`).
- **Mọi file mới `< 250` dòng**, mở đầu bằng `// @purpose: ...`; giữ nguyên Smart Idle Sleep (`0% GPU` khi không chạy Demo, giữ 60 FPS mượt khi `state.demoActive === true`); đầy đủ song ngữ VI/EN cho `e2e/saas-accessibility.spec.js`.

---

## 3. LỘ TRÌNH 6 BƯỚC TRIỂN KHAI

### Bước 1: Chép File Nhạc & Xây Bộ Động Cơ Đồng Bộ Beat Web Audio (`src/ui/demo/DemoAudioBeatEngine.js`)
- [x] Chép `uploaded_media_1796272103974.mp3` → `public/audio/safelift-demo-theme.mp3`.
- [x] Tạo `src/ui/demo/DemoAudioBeatEngine.js` (`243` dòng `< 250`):
  - Quản lý `<audio>` + `AudioContext` + `AnalyserNode` (FFT 256), `play()`, `pause()`, `resume()`, `stop(fadeMs=250)`, `setMuted()`, `getCurrentTime()`, `getDuration()`.
  - Hàm `sampleBeatEnergy()` trả về `{ bass: 0..1, mid: 0..1, high: 0..1, energy: 0..1, isBeatHit: boolean, bars: Float32Array(8) }` (zero-GC mỗi khung hình 60 FPS).
  - Fallback đồng hồ nội bộ (`performance.now()`, 125 BPM) nếu môi trường headless/test không có audio device để kiểm thử tự động & E2E vẫn chạy mượt 100%.

### Bước 2: Viết Kịch Bản 7 Hồi Khớp Nhịp & Điều Khiển 3D (`src/ui/demo/DemoTimelineScript.js` + `src/ui/demo/DemoSceneActions.js`)
- [x] Tạo `src/ui/demo/DemoTimelineScript.js` (`192` dòng `< 250`): khai báo `DEMO_CHAPTERS` (7 hồi) và mảng `DEMO_CUES` (20 mốc giây `tSec` từ `00:00 → 02:23`), giữ `hook_only` (KHÔNG dùng cẩu 3D theo chỉ đạo Founder), bổ sung ánh sáng ngày/đêm/hoàng hôn & thời tiết bão mưa, đầy đủ phụ đề song ngữ VI/EN và biên độ tốc độ Flycam nhanh/chậm theo nhịp nhạc.
- [x] Tạo `src/ui/demo/DemoSceneActions.js` (`206` dòng `< 250`): ánh xạ an toàn các lệnh điều khiển thẳng vào DOM/runtime hiện có (không đụng `[LOCKED]`, dùng danh mục hàng không khóa paywall để user Free/Trial xem trọn vẹn):
  - Chọn loại hàng (`flatrack`, `iso40`, `iso40hc`, `isotank`, `car`), chọn dầm ngáng (`spreader`, `frame`, `container_spreader`, `basket`, `lifting_beam`, `none`), chọn loại cáp (`wire`, `chain`, `web`, `round_sling`), luôn giữ `hook_only`.
  - Biến đổi mượt thông số sống (chiều dài dầm, chiều dài cáp, lệch CoG, chuyển `2D Ortho ↔ 3D`, đổi ánh sáng `Dark Studio / Ngày VN / Hoàng Hôn / Xưởng Đêm / U Ám / Light CAD`, bão gió `20–24 m/s` + mưa `85–95 mm/h`, bật/tắt `Véc-tơ lực / Góc / Thước / CAD / X-Ray`).
  - Kích hoạt **`Nhớm Cáp`**, **`Nhấc Thử`**, **`Cắt cáp vật lý 6-DOF`** (`SafeLiftUnifiedPhysics.cutCable` + đồng bộ `state.gear.*.broken` + tia lửa & rung camera nhẹ), H-Beam rơi tự do, Xe buýt 4 nhánh bão đêm gãy chi tiết, và **`Reset` sạch tức thì** khi chuyển hồi hoặc kết thúc Demo.

### Bước 3: Đạo Diễn Flycam Cinematic Theo Beat (`src/ui/demo/DemoDirector.js` + hook mỏng trong `MainAnimationLoop.js` & `IdleFrameGovernor.js`)
- [x] Tạo `src/ui/demo/DemoDirector.js` (`242` dòng `< 250`):
  - Phối hợp `DemoAudioBeatEngine` + `DEMO_CUES` + `DemoSceneActions` theo `audio.currentTime` ở mỗi khung hình `requestAnimationFrame` (`onFrame(dt)`).
  - Điều khiển Flycam Cinematic mềm mượt bằng sóng sin độ cao + tốc độ xoay phản hồi theo năng lượng trống `bass` & cao trào từng hồi (chậm mơ màng ở Intro/Breakdown/Outro, nhanh mạnh ở Drop 1/2/3).
  - Hỗ trợ `start()`, `togglePause()`, `stop()`, `jumpToChapter(index)` (nhảy nhanh tới Hồi 1..7), `toggleMute()`, và tự khôi phục sạch toàn bộ trạng thái (`state`, `camera`, `theme`, `2D/3D`, `drawer`) khi dừng hoặc hết bài.
- [x] Nối hook mỏng (`<= 3` dòng) trong `src/graphics/IdleFrameGovernor.js` (không ngủ đông khi `state.demoActive === true`) và `src/sim/library/modules/MainAnimationLoop.js` (`window.SafeLiftDemo?.onFrame?.(dt)`).

### Bước 4: Nút `🎬 Demo` Chuẩn Công Nghiệp & Thanh Cinematic Demo HUD (`src/ui/demo/DemoHudOverlay.js` + `src/styles/demo_cinematic.css`)
- [x] Thêm nút **`🎬 Demo`** (`#btn-start-demo`) ngay trên `#top-bar` trong `app/index.html` (cạnh `#btn-open-plan-wizard-header`).
- [x] Tạo `src/styles/demo_cinematic.css` (`210` dòng `< 250`) + `src/ui/demo/DemoHudOverlay.js` (`170` dòng `< 250`):
  - Viền letterbox điện ảnh tinh tế (không che HUD an toàn 3×2 để khách vẫn thấy số liệu lực căng, góc β, `Hư Hại %`, `NGUY HIỂM` chạy thật!).
  - Thanh điều khiển kính mờ gọn (`880px`, 7 nút chương giãn đều `flex: 1 1 0` không cắt mép) ở góc dưới-giữa: tên Hồi đang phát (song ngữ VI/EN), 8 thanh sóng EQ nhảy theo nhịp Bass thật, thanh tiến độ tua nhanh giữa 7 Hồi, và 3 nút `⏸ Tạm dừng` / `🔊 Nhạc` / `⏹ Thoát (Esc)`.
  - Phím `Esc` hoặc bấm lại `🎬 Demo` thoát sạch tức thì trong `0 ms`.
- [x] Cập nhật đầy đủ từ điển EN trong `src/sim/session/presets/UiDictToolsAndMisc.js` (`244` dòng `< 250`, xanh 100% `e2e/saas-accessibility.spec.js`).

### Bước 5: Nối Khởi Động Ứng Dụng (`src/app/boot.js`) & Tương Thích Toàn Diện
- [x] Khởi tạo `window.SafeLiftDemo = installDemoModeController({ runtime })` qua `src/ui/demo/index.js` (`30` dòng) trong `src/app/boot.js` (+2 dòng).
- [x] Đảm bảo mở Demo tự đóng tủ phải (`#right-side-drawer`), ẩn thanh dưới (`#bottom-dock-bar`), giữ HUD an toàn 3×2, và thoát Demo trả lại nguyên vẹn cấu hình & cảnh làm việc sạch.

### Bước 6: Viết Unit Test + Kiểm Thử Trình Duyệt Thực Tế & Nghiệm Thu Toàn Hệ Thống
- [x] Tạo `test/demo_mode_beat_sync.test.js` (`110` dòng `< 250`, `4/4` xanh) kiểm chứng:
  1. Timeline 7 hồi sắp xếp đúng thứ tự tăng dần trong `[0..143s]`, đủ bản dịch VI/EN, không có cẩu 3D (`hook_only`), không có cue trùng/lỗi.
  2. `DemoAudioBeatEngine` tính đúng năng lượng Bass/EQ & kích hoạt `isBeatHit` khi biên độ trầm tăng đột biến, dừng & dọn sạch tài nguyên.
  3. `DemoDirector` bắn đúng cue theo `currentTime` (không trôi nhịp), hỗ trợ `pause`/`resume`/`jumpToChapter`/`stop` khôi phục sạch `state.demoActive = false`.
  4. `DemoHudOverlay` bật/tắt sạch & thoát ngay khi nhấn `Esc`.
- [x] Nghiệm thu cuối đợt:
  1. Kiểm tra 100% 11 file mới/sửa `<= 250` dòng (`30–244` dòng), `0` file `[LOCK-01..06]` bị đụng, `npm run architecture:gate` xanh.
  2. Chạy `npx vitest run test/demo_mode_beat_sync.test.js test/performance_idle_and_ram.test.js test/i18n_keys.test.js` (`3/3` file, `14/14` test xanh).
  3. `npm run build` (xác nhận `dist/audio/safelift-demo-theme.mp3` có mặt) + `npm run check:dist` xanh.
  4. `npx playwright test e2e/layout.spec.js e2e/saas-accessibility.spec.js --project=fhd-1080p` (`13/13` xanh, thanh đỉnh không tràn, 100% EN i18n).
  5. Mở trực tiếp `http://localhost:5173/app/` trên trình duyệt bấm nút **`🎬 Demo`**: xác thực thanh Demo HUD + 8 sóng EQ, Hồi 1 Dark Studio, Hồi 2 hoán đổi ISO 40ft + Spreader + Xích (0 cẩu 3D), Hồi 4 Bão Đêm + Mưa, Hồi 5 Cắt cáp 6-DOF (`DANGER`, nghiêng thật `25.8°`), Tạm dừng/Tắt tiếng, phím `Esc` khôi phục sạch `SAFE / 0.0° / 1.48 t`, và đã nới rộng HUD `880px` hết cắt mép nút Hồi 7!
