# CANVAS MODULE INTEGRATION — LUẬT GHÉP MODULE TỪ GEMINI WEB CANVAS

**Mục tiêu:** Ghép file `.html` do Founder tạo từ Gemini Web Canvas (thả trong `_canvas_modules/inbox/`, tương thích ngược `_INBOX_HTML/01_NEW_FEATURES/`) vào dự án chính **siêu tiết kiệm quota, đúng kiến trúc, không gãy tính năng cũ**.
> **Chiều đi (làm module trên Gemini Web):** Founder chỉ cần kéo thả **ĐÚNG 1 FILE** `_canvas_modules/READY_FOR_GEMINI_WEB.md` (tự sinh bởi `./scripts/auto_canvas_blueprint.ps1`, đã gom `CANVAS_BRIDGE_BLUEPRINT.md` + `CONTEXT.md` + gu UI từ `00_MY_PROFILE.md` và che sạch email/tài khoản) lên Gemini Web Chat/Canvas rồi gõ ý tưởng.

---

## BƯỚC 1: LUẬT BẢO VỆ QUOTA (QUOTA-SAFE READ — BẮT BUỘC)
Khi nhận lệnh ghép file từ `_canvas_modules/inbox/`, **TUYỆT ĐỐI KHÔNG quét toàn bộ mã nguồn dự án**. Chỉ được phép đọc đúng 4 nhóm sau:
1. **Bộ nhớ dự án:** `auto_memory/CONTEXT.md`, `auto_memory/CANVAS_BRIDGE_BLUEPRINT.md`, `STATE.md` (kiểm tra danh sách `[LOCKED]`), `auto_memory/MAP.md`.
2. **Cấu hình công nghệ gốc:** `package.json` (và `vite.config.*` / `tailwind.config.*` / `tsconfig.json` nếu có).
3. **File `.html` mục tiêu** trong `_canvas_modules/inbox/<ten-file>.html`.
4. **Đúng 1–2 file đích** nơi sẽ nhúng module (xác định qua `MAP.md` và `targetSlot` trong `MODULE_META`).

---

## BƯỚC 2: TỰ NHẬN DIỆN & CHUYỂN NGỮ (AUTO-DETECT & PORT)
1. **Không hỏi Founder về ngôn ngữ/framework:** Tự xác định React/Vue/Svelte/Vanilla, JS/TS, Tailwind/CSS Modules, Three.js... từ `package.json` và `CONTEXT.md`.
2. **Bóc tách đúng 2 vùng hợp đồng:**
   - Đọc `<!-- MODULE_META ... -->` để nắm `targetSlot`, `externalLibs`, `inputs`, `outputs`.
   - **Bóc bỏ 100%** vùng `// === [START CANVAS PREVIEW SHELL] ===` .. `// === [END CANVAS PREVIEW SHELL] ===` và toàn bộ mock data / CDN tag thử nghiệm.
   - **Giữ nguyên 100%** logic, thuật toán, đồ họa 3D và trải nghiệm tương tác trong vùng `// === [START CORE MODULE] ===` .. `// === [END CORE MODULE] ===`.
   - *(Nếu file HTML cũ chưa có marker ranh giới: tự tách logic thuần, UI và mock data theo đúng tinh thần trên.)*
3. **Chuyển đổi về chuẩn mô-đun sạch:**
   - Tách logic tính toán/vật lý thuần sang `src/core/` hoặc `src/utils/` (**0 DOM, 0 React**); tách phần giao diện sang `src/components/` hoặc `src/ui/` — mọi file mới `< 250 dòng`, mở đầu bằng `@purpose:`.
   - Khử toàn bộ CSS đè toàn cục (`body`, `html`, `*`), dùng lại Design Tokens/CSS variables sẵn có của dự án.
   - Kiểm tra xung đột DOM ID (đối chiếu `docs/ui-id-registry.md` nếu có) và **0% chạm file `[LOCKED]`**.
   - **Thư viện thiếu:** Nếu `externalLibs` có thư viện chưa cài trong `package.json`: thư viện miễn phí/nhỏ/phổ biến → tự cài + báo 1 dòng lý do; thư viện có phí/nặng → dừng hỏi Founder.

---

## BƯỚC 3: CHECKPOINT, NỐI DÂY, KIỂM CHỨNG & ĐỒNG BỘ NGƯỢC
1. **Mốc an toàn TRƯỚC khi ghép:** Kiểm tra `git status` — tạo mốc `git commit` checkpoint sạch (hoặc chạy `./scripts/auto_backup.ps1 -FeatureName "canvas-<ten>"` nếu thay đổi lớn/≥ 3 file) **trước khi sửa code chính**.
2. **Nối dây mỏng:** Chèn điểm gọi mỏng (`<= 25 dòng` nếu file đích `> 300 dòng`) vào đúng màn hình/tab/modal đích, truyền đúng `inputs`/`outputs` thật của dự án và nối hàm `destroy()` khi unmount.
3. **Kiểm chứng nhanh & Bảo mật:** Chạy `./scripts/auto_verify.ps1` (thêm `-WithE2E` nếu dự án có Playwright). Kiểm tra: (a) build/test xanh, không gãy luồng cũ liên quan; (b) không lộ key/secret hay mở hở quyền. Nếu cùng 1 lỗi phức tạp sửa quá **2 lần** chưa dứt → **DỪNG** sửa code, viết phân tích vào `auto_memory/PLAN.md` hoặc đề xuất quay về mốc checkpoint.
4. **Lưu vết & Đồng bộ ngược:**
   - Di chuyển file `.html` gốc từ `_canvas_modules/inbox/<ten>.html` sang `_canvas_modules/integrated/<ten>_YYYYMMDD.html`.
   - Cập nhật lại `auto_memory/CANVAS_BRIDGE_BLUEPRINT.md` (chạy `./scripts/auto_canvas_blueprint.ps1` + cập nhật token/contract mới nếu có), `auto_memory/CONTEXT.md` (nếu có quyết định mới), và chạy `./scripts/auto_log.ps1`.
