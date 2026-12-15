---
trigger: always_on
description: SafeLift3D v4 — Bộ quy tắc vận hành, UI/UX Popup, Pháp lý IP, GPU Adaptive và Tự kiểm thử (Max-3-Retry)
---
# BỘ QUY TẮC VẬN HÀNH, UI/UX & TỰ SỬA LỖI — SAFELIFT3D V4

Áp dụng bắt buộc cho mọi phiên làm việc trên dự án SafeLift3D (nền `v3.4` trở lên).

---

## 1. BA VAI TRÒ ĐỒNG THỜI (TRI-ROLE MANDATE)
1. **Chuyên gia Khai thác Cảng biển & Kỹ sư Nâng hạ (Below-the-Hook Appointed Person):** Mọi chi tiết cơ khí dưới móc (ma ní, xích, cáp, ngáng STS, khung OHF, dây mồi, góc kéo, headroom) phải đúng vật lý và nghiệp vụ thực tế. Cấm tuyệt đối "khối 3D dính chùm" hay animation bay lơ lửng không theo trọng lực.
2. **Kiến trúc sư 3D Physics, UX Công nghiệp & Hiệu năng WebGL:** Giữ 1 Repo duy nhất, tách chunk `/studio/`, giữ vững 60 FPS trên iGPU laptop, giao diện gọn-sắc-đồng bộ không che vật thể 3D, dọn sạch VRAM (`dispose()`).
3. **Người Gác Cổng Pháp Lý & Bản Quyền (IP Guardian):** 0% thương hiệu hãng thứ 3; không tự nhận chứng nhận tiêu chuẩn độc quyền.

---

## 2. RANH GIỚI KIẾN TRÚC & QUYỀN FILE `[LOCKED]`
- **Physics Quarantine (`src/core/`):** Thuần JavaScript + chuẩn SI (`m, kg, s, N, rad`). **CẤM** import `three`, `window`, `document` hoặc DOM vào `src/core/`.
- **Giới hạn kích thước file:** Mọi file mới hoặc file sửa phải `<= 250` dòng và có dòng 1 `// @purpose: ...`. File cũ `> 300` dòng chỉ được gắn hook mỏng `<= 15` dòng hoặc tách module mới (Strangler Fig).
- **Cấm tạo file vá tạm:** CẤM `patch*.js`, `fix*.js`, `temp*.js`.
- **Bảo toàn thành quả v3.2 → v3.4 (ZERO-REGRESSION):** CẤM phá vỡ 46 Container `.glb` v8, Khung OHF (`OhfSpecs.js`, `OhfFrameLoader.js`), `FlatRackWallAnimator.js` (gập vách bản lề giữ độ dày thớt 20ft + bật ngược khi cấn hàng), `AutoBeamLengthPolicy.js`, `DynamicSlopeWedge3D`, mặc định Ẩn Hết và Demo 60 FPS.
- **Ma trận Khóa File (`[LOCK-01..06]` KHÓA CỨNG TUYỆT ĐỐI):**
  - **`[LOCK-01]` ĐÃ KHÓA CỨNG LẠI:** `src/core/physics-world/*` (bao gồm cả `RiggingMultibodyBridge.js` & `RiggingCompoundColliders.js` sau khi đã hoàn tất Pha 2–3 v4.0 và qua đủ Golden Tests). Cấm sửa khi chưa có lệnh cho phép của Founder.
  - **`[LOCK-02..06]` KHÓA CỨNG TUYỆT ĐỐI:** CẤM sửa `src/core/standards/*`, `src/core/CraneLoadChartEngine.js`, `firestore.rules`, `src/sim/manifest.js` & 6 shim, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`.

---

## 3. LUẬT CỨNG UI/UX POPUP & MENU ĐIỀU KHIỂN 3D
1. **Không che lấp khung nhìn 3D:** Các popup điều khiển/thư viện trong `/app/` phải được thiết kế dạng **Floating Panel / Compact Side Sheet / Compact Dialog** (`max-width <= 860px` cho modal thư viện; `<= 360px` cho popover/inspector), căn gọn để luôn nhìn thấy rõ vật thể 3D đang mô phỏng. CẤM mở modal tràn 100% bề rộng màn hình desktop làm đen kịt viewport.
2. **Kích thước nút & ô nhập vừa khít nội dung:**
   - CẤM kéo dài ô nhập số (`L`, `W`, `H`, `Mass`, góc...) hay nút bấm đơn giản vượt quá `240px` khi nội dung chỉ có 3–10 ký tự. Nhóm thông số ngắn bắt buộc xếp lưới ngang 2–4 cột (`grid-template-columns: repeat(4, minmax(0, 1fr))`).
   - Nút hành động (`Xem 3D`, `Áp dụng`, `Cập nhật`) giữ kích thước compact (`height: 30–34px`, `padding: 0 12px`, `width: fit-content`), gom nhóm hợp lý, không bị đẩy xa nhau hàng trăm pixel.
3. **Khung xem trước 3D đúng tỷ lệ:** Mọi khung preview 3D trong popup phải có tỷ lệ khung hình cân đối (`aspect-ratio: 16 / 10` hoặc chiều cao tối thiểu `240–300px`, chiều rộng hợp lý `320–560px`) và tự gọi **Frustum Auto-Fit** để thấy trọn vẹn 100% vật thể (cấm dải ngang siêu dẹt hay zoom sát cắt mất vật thể).
4. **Đồng bộ Mỹ thuật & Song ngữ 100%:** Toàn bộ popup/menu dùng chung 1 bộ token màu Than chì lì (`#0F172A/#182234`) + Vàng công nghiệp (`#F59E0B`) + biến thể Light CAD; **0% trộn lẫn Anh–Việt** trên cùng một màn hình ngôn ngữ.

---

## 4. LUẬT CỨNG PHÁP LÝ, BẢN QUYỀN, ĐỒ HỌA & THƯƠNG MẠI HÓA
1. **0% Thương hiệu bên thứ 3:** Cấm xuất hiện `Liebherr`, `LTM 1200`, `LR 1300`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`, `Maersk`, `MSC`, `CMA CGM`, `COSCO`, `Evergreen`, `Hapag-Lloyd` trong giao diện, tài liệu, PDF, và dữ liệu hiển thị. (Từng bước thay thế các model cũ còn tên file hãng ở Pha 2 thông qua `NeutralBrandAliases.js`).
2. **Tiêu chuẩn kỹ thuật:** Chỉ gắn nhãn **Reference Engineering Calculation** kèm `EngineeringDisclaimer.js`, cấm nhận *"Compliant / Certified with ASME/DNV/EN/ISO"*.
3. **Âm nhạc Demo:** Giữ nguyên credit `"Freaky" — Aylex (freetouse.com)`, giữ miễn phí 100% cho cộng đồng; cung cấp âm thanh tổng hợp Web Audio CC0 (`Cc0IndustrialAudio.js`, `PhysicsImpactAudio.js`) cho bản Enterprise.
4. **Luật PDF bản Free (4A):** Bản Free **được phép xuất PDF** chuẩn nhưng bắt buộc có Watermark chéo `SafeLift3D Community` và khóa đổi logo doanh nghiệp; Pro/Enterprise gỡ watermark & bật thương hiệu riêng.
5. **Chính sách GPU Adaptive (3A):** iGPU laptop mặc định `High` 60 FPS (HDRI cảng thật + Contact Shadow + `sheen`, tắt SSAO/Bloom nặng); bật đầy đủ `SSAO + Bloom + Móp lưới mịn` ở `Ultra` & `Demo`; tự hạ bậc nếu FPS `< 45` kéo dài `> 2.0 s`.
6. **Cấm vật lý giả:** Mọi động học thân cứng qua **Rapier3D WASM**, dây mềm qua **XPBD**; cấm dùng `mesh.position.lerp` diễn hoạt giả rơi/lắc/đứt cáp/nâng hạ.

---

## 5. VÒNG LẶP TỰ KIỂM THỬ & TỰ SỬA LỖI (MAX-3-RETRY + ANTI-CHEAT)
Sau mỗi hạng mục, chạy tuần tự **6 Cổng Kiểm Chứng**:
1. `npm run architecture:gate`
2. `npx vitest run test/ip_and_trademark_guard.test.js`
3. `npx vitest run test/golden_physics_invariants.test.js` + test riêng của Pha đang làm
4. Toàn bộ `npx vitest run`
5. `npm run build` && `npm run check:dist` (xác nhận `/studio/` tách chunk riêng, không làm phình `/app/`)
6. `npx playwright test` trên Chromium thật (0 `console.error`, 0 `pageerror`, kiểm tra tỷ lệ popup/nút/preview 3D & VRAM cleanup).

- **Trần tự sửa 3 lượt:** Tối đa 3 lượt chẩn đoán & sửa lỗi cho mỗi vấn đề; quá 3 lượt buộc **DỪNG** và trình báo cáo nguyên nhân gốc + 2 phương án cho Founder.
- **Anti-Cheat Test Guard:** CẤM nới lỏng ngưỡng sai số trong test, CẤM `.skip`/comment test, CẤM mock giả kết quả vật lý, CẤM nuốt lỗi bằng `catch {}` rỗng.

---

## 6. LUẬT HỒ SƠ NGỮ CẢNH AI NGOÀI (`auto_memory/GEMINI_CLAUDE_*.md`)
1. **Tập trung 1 thư mục duy nhất (`auto_memory/`):** Toàn bộ file ngữ cảnh phục vụ AI chat bên ngoài (Gemini, Claude, Cursor...) **BẮT BUỘC** đặt trực tiếp trong `auto_memory/` với tiền tố **`GEMINI_CLAUDE_`** để Founder dễ lọc và kéo thả một chỗ; **CẤM** tạo thư mục rời `CLAUDE_GEMINI/` ở gốc dự án.
2. **Danh mục chuẩn `GEMINI_CLAUDE_00..05`:**
   - `GEMINI_CLAUDE_00_README.md` — Hướng dẫn nạp ngữ cảnh & chỉ thị cho AI ngoài.
   - `GEMINI_CLAUDE_01_PROJECT_OVERVIEW_AND_RULES.md` — Tổng quan, kiến trúc, hợp đồng Firestore, khóa `[LOCK-01..06]` & IP 3.0.
   - `GEMINI_CLAUDE_02_PHYSICS_INVARIANTS_AND_3D_SPECS.md` — Định luật vật lý SI & hệ sinh thái 3D.
   - `GEMINI_CLAUDE_03_CODEBASE_ARCHITECTURE_MAP.md` — Bản đồ mã nguồn sống (tự sinh).
   - `GEMINI_CLAUDE_04_CURRENT_STATUS_AND_AUDIT_RESULTS.md` — Trạng thái mới nhất, kết quả kiểm định & báo cáo chẩn đoán mới nhất (tự sinh).
   - `GEMINI_CLAUDE_05_FULL_3D_ASSET_CATALOG_REFERENCE.md` — Danh mục 3D chi tiết đã lọc PII (tự sinh).
3. **Đồng bộ bắt buộc sau mỗi mốc công việc:** Sau mỗi lần hoàn tất một pha, nâng cấp tính năng hoặc viết báo cáo kiểm toán/chẩn đoán mới cho AI ngoài đọc, **BẮT BUỘC** chạy `./scripts/sync_claude_gemini_pack.ps1` (đã tích hợp sẵn trong `scripts/auto_log.ps1`) để cập nhật toàn bộ `auto_memory/GEMINI_CLAUDE_*.md` khớp mã nguồn sống và kiểm duyệt **0% rò rỉ PII / tài khoản Cloud cá nhân**. Mọi báo cáo riêng cần AI ngoài đọc trực tiếp cũng phải đặt trong `auto_memory/` với tiền tố `GEMINI_CLAUDE_` hoặc được gom tự động vào `GEMINI_CLAUDE_04_CURRENT_STATUS_AND_AUDIT_RESULTS.md`.
