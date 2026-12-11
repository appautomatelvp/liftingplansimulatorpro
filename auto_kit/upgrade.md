# @upgrade — NÂNG CẤP & TÁI CẤU TRÚC HTML NHÁP / DỰ ÁN CŨ VỀ CHUẨN MỚI

**Mục tiêu:** Biến bản HTML nháp từ Gemini Chat hoặc dự án cũ đang chạy thành dự án chuẩn mô-đun, có đủ bộ nhớ ngữ cảnh & tự kiểm thử **MÀ KHÔNG LÀM HỎNG TÍNH NĂNG CŨ**, theo thói quen: **Model cao nhất khám & lên Plan → Model thực thi gõ `làm tiếp` 1 LẦN chạy tuần tự từ Bước 1 đến hết!**

---

## PHẦN 0 — QUY TRÌNH CHUẨN: HTML DRAFT TỪ GEMINI CHAT → DỰ ÁN CHUẨN MÔ-ĐUN (`HTML-to-Project Pipeline`)

Khi Founder đưa vào 1 file HTML nháp duy nhất sinh từ Gemini Chat (thường `1.000–3.000+` dòng gộp chung HTML/CSS/JS):
1. **Lưu bản gốc & Backup kép:** Lưu nguyên bản HTML nháp vào `_canvas_modules/inbox/` (tương thích ngược `_INBOX_HTML/01_NEW_FEATURES/` hoặc `_DRAFT/` với dự án cũ) và chạy `./scripts/auto_backup.ps1 -FeatureName "html-to-project"` trước khi đụng code.
2. **Khóa hành vi & Dựng bộ nhớ trước khi tách:** Khởi tạo `auto_memory/CONTEXT.md`, `STATE.md`, `MAP.md`, `HISTORY.md`; lập **Sổ đăng ký ID giao diện (`docs/ui-id-registry.md`)** để không gãy selector DOM khi tách; và viết **Characterization / Golden Tests** (`test/`) khóa mọi công thức & hành vi gốc **TRƯỚC KHI** tách file.
3. **Dựng khung kiến trúc chuẩn (Physics/Logic Quarantine):** Áp dụng Strangler Fig (`ADR-001`/`ADR-002` — không viết lại từ đầu một cục), cài cổng kiểm tra ranh giới `scripts/architecture-gate.mjs` + `scripts/check-dist.mjs`, và tách vùng logic/công thức thuần (`src/core/` — **0 DOM, 0 framework**) khỏi tầng hiển thị (`src/ui/`).
4. **Tách dần một mạch qua `PLAN.md`:** Chia từng bước tách 1 cụm hoặc 1 file lớn (`> 300` dòng → module `< 250` dòng); sau **MỖI BƯỚC** tự chạy `./scripts/auto_verify.ps1` (dừng sau tối đa 2 lần sửa cùng 1 lỗi phức tạp) rồi mới tick `[x]` và commit mốc.
5. **Khóa lõi `[LOCKED]` & chốt ngữ cảnh:** Các module công thức/chuẩn/lõi đã qua Golden Test được ghi vào `STATE.md` Mục 3 (`[LOCKED]`), cập nhật `CONTEXT.md` (`<= 80 dòng, <= 12 KB`) và chạy `./scripts/auto_log.ps1`.

---

## PHẦN 0B — QUY TRÌNH NẠP & GHÉP FILE HTML TÍNH NĂNG MỚI VÀO DỰ ÁN ĐANG CHẠY (`HTML Feature Combine Pipeline`)

Khi Founder bổ sung tính năng mới dưới dạng file `.html` lẻ từ Gemini Web Canvas → ưu tiên làm theo **`auto_kit/CANVAS_MODULE_INTEGRATION.md`** (`_canvas_modules/inbox/` → `_canvas_modules/integrated/<ten>_YYYYMMDD.html`, tương thích ngược `_INBOX_HTML/01_NEW_FEATURES/`):
1. **Cách ly bản nháp:** Đọc file HTML từ **`_canvas_modules/inbox/`** (tương thích ngược `_INBOX_HTML/01_NEW_FEATURES/`; tuyệt đối **không nhúng nguyên cục** vào `index.html`).
2. **Kiểm toán xung đột (`Conflict & Contract Audit`):** Đối chiếu file HTML mới với `CONTEXT.md`, `STATE.md` (`[LOCKED]`), `docs/ui-id-registry.md`, Design System/CSS hiện hành và schema Firestore/LocalStorage — lập rõ bảng phân rã trước khi viết code:
   - Logic/công thức thuần nào đưa vào `src/core/` hoặc `src/utils/` (0 DOM, dùng lại helper sẵn có của dự án nếu đã có).
   - CSS nào phải scope theo container/lớp riêng và chuyển sang token màu hiện tại (xóa bỏ mọi rule đè toàn cục `body`, `*`, reset phá bố cục sẵn có).
   - Toàn bộ DOM ID & key state mới phải kiểm tra không trùng `docs/ui-id-registry.md`; cam kết **0 chạm `[LOCKED]`**.
3. **Tái cấu trúc mô-đun & Cắm hook mỏng:** Tách HTML tính năng mới thành các module sạch (`< 250` dòng, mở đầu `@purpose`), chỉ gắn điểm nối mỏng (`<= 25` dòng) vào shell/tab/router hiện có; viết test cho tính năng mới (`test/`).
4. **Kiểm chứng hồi quy toàn hệ thống & lưu trữ:** Chạy `./scripts/auto_verify.ps1` (thêm `-WithE2E` khi đụng UI) để bảo đảm **tính năng mới chạy đúng + 0% hỏng tính năng cũ** (dừng sau 2 lần sửa cùng 1 lỗi phức tạp), chuyển file nháp sang **`_canvas_modules/integrated/<ten>_YYYYMMDD.html`**, rồi cập nhật `auto_memory/CANVAS_BRIDGE_BLUEPRINT.md`, `CONTEXT.md`, `HANDOFF.md` và `./scripts/auto_log.ps1`.

---

## GIAI ĐOẠN 1 — Ở MODEL CAO NHẤT (Khi `auto_memory/PLAN.md` chưa `ACTIVE`): KHÁM BỆNH & LẬP PLAN RỒI DỪNG

1. Chạy `./scripts/auto_map.ps1` và `./scripts/auto_check.ps1`.
2. Đọc `auto_memory/MAP.md` (danh sách file `⚠️>300`), `package.json`, cập nhật `auto_memory/CONTEXT.md` và `STATE.md` (khóa `[LOCKED]` các công thức tính toán cốt lõi).
3. Chạy `./scripts/auto_backup.ps1 -FeatureName "upgrade-v7"` (tự nén `.zip` bản gốc vào `_BACKUPS_LOCAL/` và tách nhánh Git nháp).
4. Lập kế hoạch chi tiết vào `auto_memory/PLAN.md` (`Trạng thái: ACTIVE`):
   - **Bước 1:** Dọn file rác (`patch*.js`, `fix*.js`) & lắp bộ giáp dữ liệu từ `auto_kit/templates_src/` (`firestoreSanitize.js`, `localDataStore.js`, `telemetryAndFeedback.js`) giữ nguyên 100% đường dẫn Firestore/LocalStorage cũ.
   - **Bước 2..N:** Mỗi bước tách **đúng 1 file lớn (`>300 dòng`)** thành các module/components nhỏ `<250 dòng` (ưu tiên tách hàm tính toán/utils trước → tách modal/tab con → tách màn hình chính).
5. **DỪNG LẠI** và báo Founder: **"Đã khám xong, backup bản gốc và lập kế hoạch nâng cấp trong `auto_memory/PLAN.md`. Mày đổi sang model thực thi (Auto/Flash/Hydro) và gõ `làm tiếp` 1 lần — nó sẽ tự chạy một mạch từ Bước 1 đến hết kế hoạch!"**

---

## GIAI ĐOẠN 2 — Ở MODEL THỰC THI (Khi Founder đổi model và gõ `làm tiếp` 1 LẦN DUY NHẤT): CHẠY MỘT MẠCH TỪ BƯỚC 1 ĐẾN KẾT THÚC

1. **Không bao giờ dừng lại bắt Founder gõ `làm tiếp` ở từng bước:** Model thực thi phải chạy liên tục từ bước chưa tick đầu tiên cho đến khi hoàn tất bước cuối cùng trong `PLAN.md`.
2. **Kỷ luật bên trong (Tuần tự từng bước + Chốt an toàn ngầm + Cầu chì tự ngắt):**
   - CẤM sửa gộp tất cả các bước thành 1 cục. Phải làm tuần tự **Bước 1 → Bước 2 → Bước 3...**:
   - **Kết thúc mỗi Bước `N`:**
     - Tự chạy kiểm chứng chuẩn qua `./scripts/auto_verify.ps1` (đã bao gồm `auto_check.ps1`, `architecture:gate`, `npm test`, `npm run build` & `check:dist`; thêm `-WithE2E` ở bước sửa UI).
     - **Nếu XANH:** Tự đánh dấu `[x]` Bước `N` trong `PLAN.md`, tự chạy `git commit -m "refactor(step-N): ..."` để khóa mốc an toàn của bước đó, rồi **TỰ ĐỘNG CHUYỂN SANG LÀM LUÔN BƯỚC `N+1` NGAY LẬP TỨC**!
     - **Nếu ĐỎ (Cầu chì tự ngắt):** Tự đọc log gốc và sửa tối đa **2 lần** cho cùng 1 lỗi phức tạp (giữ nguyên chuẩn **Anti-Cheat**, cấm nới test). Nếu quá 2 lần vẫn lỗi → chạy `git checkout -- .` để **hoàn tác riêng Bước `N` bị lỗi** (giữ nguyên toàn bộ các Bước `1..N-1` đã commit sạch sẽ trước đó!), ghi phân tích nguyên nhân gốc + `BLOCKED` vào `PLAN.md` và dừng lại báo Founder.
3. **Khi chạy xong bước cuối cùng:** Đặt `Trạng thái: DONE` trong `PLAN.md`, chạy `./scripts/auto_verify.ps1` + `./scripts/auto_log.ps1` + `./scripts/auto_handoff.ps1` và báo cáo tổng kết toàn bộ kế hoạch cho Founder!
