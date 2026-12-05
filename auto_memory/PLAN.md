# KẾ HOẠCH ỔN ĐỊNH HÓA, ĐỒNG BỘ RULE (ANTIGRAVITY + CURSOR) & DỌN CODE CHẾT — SAFELIFT3D V4.6.1

- **STATUS:** `COMPLETED` (Hoàn tất v4.6.1 · Đồng bộ Rule Antigravity + Cursor `<= 15.4 KB`, khóa lại `[LOCK-01..06]`, xóa CSS/HTML/JS chết, giữ 2 JSON fixture spec cho Golden Test, xanh 6/6 Cổng: `107/107` Vitest `606` tests, Build + `check:dist`, Playwright `2/2` `0` console error)
- **Nhánh làm việc:** `feat/safelift3d-v4-aaa-upgrade` (HEAD `bc61ca9` · `main` giữ nguyên v3.4 `2f9412f`)
- **Kết quả kiểm toán thực tế trước kế hoạch (HEAD `bc61ca9`):**
  - `auto_check.ps1`: ✅ `0` lỗi nghiêm trọng
  - `npm run architecture:gate`: ✅ PASS (6 shims + 28 parts manifest nguyên vẹn)
  - `npx vitest run` (full): ✅ **`107/107` file test (`607/607` tests PASS, `0` lỗi)**
  - `npm run build` + `npm run check:dist`: ✅ PASS (`505` modules, `0` file `.map`)
  - `npx playwright test e2e/safelift3d_v4_aaa.spec.js`: ✅ **`2/2` PASS (`0` console errors, `0` pageerrors)**
- **Khóa `[LOCK-01..06]`:** **0 chạm tuyệt đối** (riêng đợt này sẽ **khóa lại `[LOCK-01]`** trong rule & `STATE.md` vì Pha 2–3 v4.0 đã hoàn tất).

---

## BƯỚC 1 — ĐỒNG BỘ & VÁ LỖI QUY TẮC (RULES) CHO CẢ ANTIGRAVITY LẪN CURSOR
*(Lý do: Hiện rule cho Antigravity đang bị cắt mất 9,5 KB cuối + chưa tự nạp 2 file luật v4; rule cho Cursor bị nạp trùng 2 bản; và `[LOCK-01]` vẫn đang để mở quyền sửa từ thời Pha 2–3.)*

1. **Khóa lại `[LOCK-01]` ở cả 3 nơi (an toàn tuyệt đối cho lõi vật lý):**
   - Cập nhật `.agents/rules/safelift3d_v4_autonomous_rules.md`, `.cursor/rules/safelift3d_v4_autonomous_rules.mdc` và `STATE.md` (Mục 3): đưa `RiggingMultibodyBridge.js` & `RiggingCompoundColliders.js` trở về trạng thái `[LOCKED]` chuẩn cùng toàn bộ `[LOCK-01..06]` (cấm AI tự ý mở sửa khi chưa có lệnh mới của Founder).
2. **Bật tự động nạp luật v4 cho Antigravity:**
   - Thêm YAML frontmatter `trigger: always_on` vào đầu 2 file `.agents/rules/safelift3d_v4_autonomous_rules.md` và `.agents/rules/safelift3d_v4_physics_invariants.md` (giữ nội dung đồng bộ 1:1 với 2 file `.cursor/rules/safelift3d_v4_*.mdc`).
3. **Sửa lỗi cắt xén 24 KB (`AGENTS.md` / `GEMINI.md`) & bỏ nạp lặp ở Cursor (`.cursorrules`):**
   - **Antigravity:** Mỗi file rule bị giới hạn trần **24.000 bytes**; hiện `AGENTS.md` và `GEMINI.md` giống hệt nhau và đều nặng **33.368 bytes** nên bị cắt cụt ~9,5 KB cuối (mất Mục 9.D–9.I) và tốn gấp đôi bộ nhớ ngữ cảnh.
     - Giải pháp: Tinh gọn `AGENTS.md` xuống **`<= 22 KB`** (giữ đủ 100% ý luật V7.2 từ Mục 0 đến Mục 9.I, không cắt bỏ quy định nào — chỉ lược câu ví dụ lặp dài dòng) và rút `GEMINI.md` thành bản điều hướng ngắn (`< 1 KB`) trỏ về `AGENTS.md` + `.agents/rules/` (hoặc đồng bộ nếu Founder muốn giữ tên `GEMINI.md`).
   - **Cursor:** Xóa file legacy `.cursorrules` (`33,4 KB`) vì đã có `.cursor/rules/auto_kit.mdc` (`alwaysApply: true`, nội dung trùng 100%) — đồng bộ nội dung tinh gọn `<= 22 KB` với `AGENTS.md` để Cursor và Antigravity đọc **cùng 1 bản luật thống nhất**.

---

## BƯỚC 2 — XÓA SẠCH CODE CHẾT, CSS CHẾT & HTML ẨN ĐÃ BỎ TỪ V4.5
*(An toàn 100%, không đụng dữ liệu cũ của người dùng và không làm gãy tính năng nào.)*

1. **Xóa CSS chết 100% (`57` dòng):**
   - Xóa `src/styles/composer_modal.css` và gỡ dòng `<link rel="stylesheet" href="/src/styles/composer_modal.css" />` tại `app/index.html:26` (0 selector được dùng trong toàn dự án).
2. **Dọn ~150 dòng HTML ẩn & ~95 dòng listener chết trong `#library-studio-modal`:**
   - Xóa 2 nút tab ẩn (`#tab-mode-img3d`, `#tab-mode-assembly`) và 2 panel ẩn (`#panel-upload-img3d`, `#panel-assembly-studio`) trong `app/index.html` (các module JS của chúng đã bị xóa từ v4.5).
   - Xóa các đoạn gắn sự kiện chết tương ứng (`sel-assembly-preset`, `btn-add-assembly-part`, `inp-file-img2d`, `btn-ai-analyze-img`, ...) trong `src/sim/library/core.js` (giúp thu gọn file monolith này thêm ~95 dòng).
3. **Xóa module lưu trữ CAD cục bộ đã bị thay thế (`109` dòng):**
   - Xóa `src/utils/localCadVault.js` (0 nơi gọi trong app thực tế, đã thay hoàn toàn bằng `ManifestAssetRuntimeLoader.js` dùng IndexedDB `SafeLift3D_StudioAssets`).
   - Cập nhật `test/equipment_bridge_and_cad_vault.test.js` bỏ phần test `localCadVault` cũ, giữ nguyên 100% phần test `equipment_3d_bridge`.
4. **GIỮ NGUYÊN (KHÔNG XÓA) để bảo vệ tương thích ngược dữ liệu Cloud:**
   - Giữ `CadSolidSchema.js`, `CadViewportBuilder.js`, `CustomCargoMeshBuilder.js`, `custom_cargo_data.js` vì người dùng cũ có thể còn bản ghi `users/{uid}/customCargos` trên Firestore.
   - Giữ `src/ui/FiveTabFlowEnhancer.js` (99 dòng — đang chạy ổn cho 6 Tab + Accordion Tab 6; chỉ chú thích rõ trong `@purpose:` nếu không cần đổi tên để tránh sửa nhiều import).

---

## BƯỚC 3 — DỌN GỌN KHO TÀI LIỆU & TÙY CHỌN BỔ SUNG (CHỜ FOUNDER CHỌN)
1. **Ảnh chụp nghiệm thu cũ trong `docs/ui-after/` (hiện 13 file = `9,33 MB`):**
   - Đề xuất: Xóa 9 ảnh PNG cũ từ v4.0/v4.5 (`gear-editor-inspector.png`, `v4_*`, `v45_*`), chỉ giữ 4 ảnh nghiệm thu mới nhất `v46_*.png` (tiết kiệm ~6,5 MB trong repo Git).
2. **Thư mục `docs/SafeLift3D_v4_Upgrade_Kit_v2/` (`61,4 KB`, 12 file prompt mẫu v4.0) & các file kế hoạch cũ (`PRODUCT_UPGRADE_PLAN.md`, `UPGRADE_PLAN_V2_FOR_FLASH.md`, `UPGRADE_PLAN_V3_SUPPLEMENT.md`):**
   - Đề xuất: Xóa `docs/SafeLift3D_v4_Upgrade_Kit_v2/` (vì bộ kit nâng cấp đã chạy xong 100% qua v4.0–v4.6), giữ lại `SECURITY_THREAT_MODEL.md`, `SEO_SEARCH_CONSOLE_GUIDE.md`, `ui-id-registry.md`, `docs/architecture/` (còn 3 file `UPGRADE_PLAN_*.md` cũ giữ hay xóa tùy Founder chọn).
3. **File `src/seo/sample_gallery_data.js` (`90` dòng — hiện chỉ có `test/seo_assets.test.js` import, 0 trang runtime gọi):**
   - Tùy chọn: Xóa (và dọn test tương ứng) hoặc giữ nếu sắp mở lại trang mẫu gallery.

---

## BƯỚC 4 — KIỂM CHỨNG TOÀN DIỆN 6 CỔNG, CẬP NHẬT BỘ NHỚ & COMMIT SẠCH
1. Chạy `./scripts/auto_backup.ps1 -FeatureName "safelift3d-v4-6-1-cleanup-rules"` trước khi sửa/xóa.
2. Thực thi Bước 1 → Bước 2 → các mục Founder chọn ở Bước 3.
3. Chạy lại toàn bộ 6 Cổng Kiểm Chứng (`auto_check.ps1`, `architecture:gate`, `npx vitest run` full, `npm run build` + `check:dist`, Playwright `e2e/safelift3d_v4_aaa.spec.js`).
4. Cập nhật `STATE.md`, `auto_memory/CONTEXT.md`, chạy `auto_log.ps1` (tự cập nhật `MAP.md` & `HISTORY.md`) và `git commit` sạch trên nhánh `feat/safelift3d-v4-aaa-upgrade` (KHÔNG tự `git push`).
