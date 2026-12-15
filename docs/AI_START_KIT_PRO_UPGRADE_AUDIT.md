# ĐỐI CHIẾU & NÂNG CẤP HỆ THỐNG AI START KIT PRO (V7 GỐC → THỰC CHIẾN V7.5)

**Ngày kiểm toán:** 2026-12-07 | **Dự án đối chiếu:** `LIFTING PLAN SIMULATOR PRO` (`SafeLift3D v4.6.1`)  
**Mục đích:** Tách bạch rõ những cải tiến tổng quát để bê về repo **AI Start Kit Pro** dùng chung cho mọi dự án tương lai, tách riêng khỏi các luật/mô-đun đặc thù của ngành nâng hạ 3D.

---

## 1. TỔNG QUAN TIẾN HÓA: AI START KIT PRO V7 GỐC VS. THỰC CHIẾN HIỆN TẠI

| Tiêu chí | Bản V7 gốc (Commit `68928c3`, 15/11/2026) | Hệ thống thực chiến hiện tại (`v4.6.1` + `V7.5`) | Giá trị mang lại |
| :--- | :--- | :--- | :--- |
| **Luật lõi & Chống cắt xén** | `AGENTS.md` + `GEMINI.md` + `.cursorrules` + `.cursor/rules/auto_kit.mdc` trùng lặp 4 bản (~212 dòng mỗi file); dễ vượt ngưỡng `24 KB` khi mở rộng. | `AGENTS.md` giữ **`16.4 KB` (`<= 18 KB`)**, `GEMINI.md` còn **7 dòng (`1.1 KB`) trỏ pointer**, xóa `.cursorrules` trùng, đồng bộ `.cursor/rules/auto_kit.mdc` (`16.4 KB`), tách luật riêng vào `.agents/rules/*.md` (`always_on`). | AI không bị cắt mất phần cuối luật (nhất là Mục 9 quy trình & bộ nhớ). |
| **Bản đồ dự án (`MAP.md`)** | `auto_map.ps1` cắt trần ở **500 file** và chỉ nhận diện `[LOCKED]` qua comment 5 dòng đầu của từng file code. | `auto_map.ps1` **bỏ trần 500 file** (lập đủ **670 file** hiện tại) + đọc bảng `## 3.` trong `STATE.md` (tự mở rộng `{a,b}` và wildcard `*`) để đánh dấu `🔒` chính xác toàn bộ `[LOCK-01..06]`. | Không sót `src/ui/*`, `test/*`, `vi/*`; AI thấy ngay file khóa trên bản đồ. |
| **Kiểm tra sức khỏe (`auto_check.ps1`)** | 8 mục cơ bản (file `>300`, script vá tạm, key front-end, `.env`, `firestore.rules`, thiếu bộ nhớ, lệch MAP). Từng báo nhầm `AIza...` của Firebase client. | Giữ 8 mục + allowlist `src/saas/firebase.js` (chỉ ngoại lệ `AIza...` công khai) + thêm **3 cổng mới**: Mục 9 (Rule `<= 24 KB`), Mục 10 (`CONTEXT.md <= 80 dòng & <= 12 KB`), Mục 11 (khóa `[LOCKED]` trên `git diff`). | Chặn AI vô tình sửa nhầm module lõi đã khóa hoặc làm phình file ngữ cảnh/luật. |
| **Tự kiểm thử & Tự sửa lỗi** | Chưa có script chạy chuỗi test + build thống nhất; chỉ nhắc chạy `npm run build` và sửa tối đa 2 lần. | Có **`scripts/auto_verify.ps1` (6 Cổng tự động)** + quy trình **Max-3-Retry** + **Anti-Cheat Test Guard** (cấm nới ngưỡng, cấm `.skip`, cấm mock giả) + xuất nhãn trung thực tự động. | Sau mỗi lệnh/bước, hệ thống tự chạy test, tự phát hiện lỗi & tự sửa có kiểm soát. |
| **Cửa sổ ngữ cảnh (`CONTEXT.md`)** | Dễ bị nhồi nhật ký dài khiến `CONTEXT.md` phình lên `33.8 KB` dù chỉ 63 dòng. | Chuẩn hóa `CONTEXT.md` còn **44 dòng / `6.8 KB`** (`<= 80 dòng & <= 12 KB`); nhật ký chi tiết đẩy sang `HISTORY.md` qua `auto_log.ps1`. | Tiết kiệm token đầu phiên, AI đọc nhanh và không mất chi tiết quan trọng. |
| **Quy trình HTML Draft → Dự án** | `auto_kit/upgrade.md` chỉ có Giai đoạn 1 (lập Plan) & Giai đoạn 2 (`làm tiếp`). | Bổ sung **Phần 0 (`HTML-to-Project Pipeline`)**: `_DRAFT/` + `auto_backup.ps1` → `docs/ui-id-registry.md` + Golden/Characterization Tests → Strangler Fig (`ADR-001/002`) + `architecture-gate.mjs` → tách từng bước qua `auto_verify.ps1` → khóa `[LOCKED]`. | Khớp đúng thói quen tạo HTML nháp trên Gemini Chat rồi đưa vào tách chuẩn. |
| **Cloud, Bàn giao & CI/CD** | Mới có script cơ bản (`auto_backup`, `auto_check`, `auto_log`, `auto_map`, `manual_chot_ban`). | Thêm `auto_cloud.ps1` + `STATE.md` Mục 1B (chống đẩy nhầm nick GitHub/Vercel/CF/Firebase), `manual_ban_giao.ps1` (Leak Scanner), `.github/workflows/ci.yml` + `.gitleaks.toml` + `test/firestore-rules-emulator.mjs`. | An toàn đa tài khoản Cloud, chống lộ khóa bí mật & bàn giao sạch cho khách. |

---

## 2. BẢNG 1 — TOP NÂNG CẤP GIÁ TRỊ NHẤT & TÁI SỬ DỤNG 100% CHO MỌI DỰ ÁN (ĐƯA VÀO AI START KIT PRO V8)

| Nhóm nâng cấp | Thành phần cụ thể trong dự án | Cơ chế hoạt động & Lý do nên gộp vào AI Start Kit Pro |
| :--- | :--- | :--- |
| **1. Chống cắt xén Rule 24 KB** | `AGENTS.md` (`16.4 KB`), `GEMINI.md` (`1.1 KB` pointer), `.cursor/rules/auto_kit.mdc` (`16.4 KB`), `.agents/rules/*.md` (`always_on`), bỏ `.cursorrules` trùng | Giữ luật lõi dưới ngưỡng `18 KB` (khóa kiểm tra tự động ở `20 KB` cảnh báo / `24 KB` chặn đỏ); tách luật chuyên ngành sang `.agents/rules/` + `.cursor/rules/` để không làm phình bộ luật chung. |
| **2. Vòng lặp Tự kiểm chứng & Tự sửa 6 Cổng** | `scripts/auto_verify.ps1`, `AGENTS.md` Mục 6 + 9.C + 9.D + 9.E, mẫu `e2e/` (`0 console.error` & đo kích thước UI) | Tự phát hiện script trong `package.json` để chạy tuần tự: `auto_check.ps1` → `architecture:gate` → `npm test` (hoặc `-TestFilter`) → `npm run build` → `check:dist` → Playwright `-WithE2E`; tự sửa tối đa 3 lượt theo log gốc; cấm nới test (`Anti-Cheat`); tự đề xuất nhãn trung thực (`[MỚI VIẾT CODE - CHƯA BUILD]` / `[ĐÃ BUILD QUA - CHƯA BẤM THỬ]` / `[ĐÃ KIỂM THỬ THỰC TẾ]`). |
| **3. Bộ nhớ & Hàng rào bảo vệ nâng cấp** | `scripts/auto_map.ps1`, `scripts/auto_check.ps1`, `scripts/auto_backup.ps1`, `scripts/auto_log.ps1`, `auto_memory/CONTEXT.md` (`<= 80 dòng & <= 12 KB`) | `auto_map.ps1` không bị cắt 500 file & tự đọc danh sách `[LOCKED]` từ `STATE.md`; `auto_check.ps1` kiểm tra ngân sách `24 KB` + `CONTEXT.md` + `git diff` chạm file `[LOCKED]`; `auto_backup.ps1` nén ZIP `.NET` an toàn + tạo nhánh `draft/*` bảo vệ cả `main`/`master`; `auto_cloud.ps1` + `STATE.md` Mục 1B khóa nick Cloud đúng dự án; `manual_ban_giao.ps1` quét rò rỉ trước khi xuất ZIP khách hàng. |
| **4. Pipeline HTML Draft (Gemini Chat) → Dự án Chuẩn** | `auto_kit/upgrade.md` (Phần 0), `docs/architecture/adr/ADR-001-strangler-fig.md`, `ADR-002-no-new-monolith.md`, `scripts/architecture-gate.mjs`, `scripts/check-dist.mjs`, `docs/ui-id-registry.md` | Khóa DOM ID trước khi tách HTML lớn (`docs/ui-id-registry.md`), khóa công thức/hành vi bằng test trước khi đụng code, tách tầng logic thuần (`src/core/`, 0 DOM) khỏi `src/ui/`, chặn phình file shim/god-file bằng `architecture:gate` và chặn lộ `.map` trong `dist/` bằng `check:dist`. |
| **5. CI/CD, Bảo mật & Tuân thủ dữ liệu cá nhân** | `.github/workflows/ci.yml`, `.gitleaks.toml`, `test/firestore-rules-emulator.mjs`, `AGENTS.md` Mục 4.5 | Quét lịch sử Git bằng Gitleaks, test Firestore Security Rules trên Emulator thật (`@firebase/rules-unit-testing`), chạy build + Playwright trên CI; bắt buộc bộ 3 quyền dữ liệu cá nhân VN khi lên `PRODUCTION` (checkbox điều khoản mặc định `false`, tự xóa tài khoản, lọc PII trước khi gửi AI ngoài). |
| **6. Cổng kiểm thử Bản quyền & Pháp lý tự động** | Mẫu ý tưởng từ `test/ip_and_trademark_guard.test.js` | Dùng Vitest quét toàn bộ HTML/UI để đảm bảo 0% tên thương hiệu hãng thứ 3, có trang/chuỗi miễn trừ trách nhiệm & ghi nguồn tài nguyên CC0/miễn phí khi thương mại hóa. |

---

## 3. BẢNG 2 — PHẦN CHỈ DÙNG RIÊNG CHO DỰ ÁN NÀY (`SafeLift3D`, KHÔNG GỘP VÀO LÕI KIT CHUNG)

| Thành phần đặc thù dự án | Đường dẫn cụ thể | Vì sao giữ riêng ở SafeLift3D (không đưa vào Kit chung) |
| :--- | :--- | :--- |
| **Luật vận hành & bất biến vật lý nâng hạ v4** | `.agents/rules/safelift3d_v4_autonomous_rules.md`, `.agents/rules/safelift3d_v4_physics_invariants.md`, `.cursor/rules/safelift3d_v4_*.mdc` | Quy định đặc thù ngành cảng biển/rigging: ma sát khô/ướt, giảm bền $D/d$ cạnh sắc, Port Protocol Lego, luật PDF Watermark `SafeLift3D Community`, GPU Adaptive 3A, miễn trừ ASME/DNV. |
| **Vùng Physics Quarantine & Tiêu chuẩn Cẩu/Cáp** | `src/core/physics-world/*`, `src/core/standards/*`, `src/core/CraneLoadChartEngine.js`, `src/core/GroundPressureEngine.js`, `src/core/PhysicalCableSolver.js`, `src/core/DeformableSteelStructure.js` | Thuật toán cơ học vật rắn/XPBD/Rapier3D và tiêu chuẩn tải trọng nâng hạ của riêng bài toán Lifting Plan. |
| **Xưởng chuẩn hóa 3D & Tài sản `.glb`** | `src/studio/*`, `studio/index.html`, `public/models/*`, `scripts/audit-container-glbs.mjs`, `scripts/capture-cargo-thumbs.mjs`, `scripts/generate-sitemap.mjs` | Quy trình biên tập phôi `.glb` container ISO 668, OHF, pad-eye 3D và SEO cẩm nang `safelift3d.com`. |
| **Bộ test nghiệp vụ & danh sách khóa riêng** | `test/golden_physics_invariants.test.js`, `e2e/safelift3d_*.spec.js`, từ khóa hãng cẩu/container trong `test/ip_and_trademark_guard.test.js`, bảng `[LOCK-01..06]` trong `STATE.md`, allowlist `src/saas/firebase.js` & `backsweep.com` | Ràng buộc tên file, từ khóa thương hiệu và ngưỡng vật lý riêng của SafeLift3D (dự án khác sẽ có bảng `[LOCK-*]` và từ khóa riêng theo mẫu chung). |

---

## 4. BẢNG 3 — BẢN ĐỒ FILE CỤ THỂ ĐỂ COPY SANG REPO AI START KIT PRO

| File vừa cập nhật / tạo mới (hoặc nâng cấp từ V7) | Trạng thái đưa sang Kit Pro | Việc cần chỉnh nhẹ khi copy sang AI Start Kit Pro |
| :--- | :--- | :--- |
| `scripts/auto_verify.ps1` | **Copy thẳng 100%** | Không phụ thuộc SafeLift3D; tự đọc `package.json` của từng dự án để bật/bỏ qua cổng tương ứng. |
| `scripts/auto_handoff.ps1` | **Copy thẳng 100%** | Tự sinh `auto_memory/HANDOFF.md` (`<= 45` dòng) để đổi nhiều nick Gmail Antigravity không đứt mạch. |
| `scripts/auto_export_context.ps1` | **Copy thẳng 100%** | Tự gom gói 1 file `_EXTERNAL_REVIEW/PROJECT_BRIEF_FOR_AI.md` (che email/Cloud Mục 1B) để hỏi/kiểm thử độc lập bên ngoài. |
| `scripts/auto_export_kit_sync.ps1` | **Copy thẳng 100%** | Gom đủ lõi Kit + **18 `.agents/skills/*` + 19 `.cursor/rules/*.mdc`**, tự động khử sạch 100% tên/chuỗi `SafeLift3D` trên bản xuất `_KIT_UPGRADE_SYNC/` (`Zero-Edit Drop-In`). |
| `_INBOX_HTML/` (`README.md`, `01_NEW_FEATURES/`, `02_DONE_ARCHIVE/`) | **Copy thẳng 100%** | Hộp nhận file HTML tính năng mới trước khi kiểm toán xung đột & ghép vào hệ thống. |
| `scripts/auto_map.ps1`, `scripts/manual_ban_giao.ps1` | **Đã tự khử sạch khi sync** | Trong `_KIT_UPGRADE_SYNC/`, đã tự động gỡ `backsweep.com` và `vatly.txt` — sẵn sàng copy đè vào Kit Pro. |
| `scripts/auto_check.ps1` | **Copy thẳng 100%** | Đã hỗ trợ tổng quát `src/(lib\|saas\|config)/firebase*.js\|ts`, khóa `[LOCKED]` trên `git diff`, chống lệch `AGENTS ↔ Cursor`, nhắc `_INBOX_HTML` và ngưỡng `24 KB`. |
| `scripts/auto_backup.ps1`, `scripts/auto_cloud.ps1`, `scripts/auto_log.ps1`, `scripts/manual_chot_ban.ps1` | **Copy thẳng (đã tổng quát)** | Chỉ kiểm tra lại danh sách `$BlockedRoots` ở đầu `auto_backup.ps1` nếu đổi thư mục gốc. |
| `auto_kit/*` (`upgrade.md`, `debug.md`, `cloud.md`, `handover.md`, `ship.md`, `secure.md`), `LENH_AT.md` | **Copy thẳng 100%** | Đồng bộ 100% sang `auto_verify.ps1` (trần 3 lượt), `HTML-to-Project` (Phần 0), `HTML Feature Combine` (Phần 0B), Ghim Cloud mặc định & Chế độ CLEAR 5 nhóm. |
| `AGENTS.md`, `.cursor/rules/*`, `.agents/skills/*` | **Đã tự khử sạch khi sync** | `_KIT_UPGRADE_SYNC/` chứa sẵn bản đã gỡ chuỗi `SafeLift3D` + đủ **18 cặp Skill/Cursor Rule** (`handoff`, `pack`, `sync-kit`...) — copy thẳng vào Kit Pro. |
| `GEMINI.md` (`GEMINI.template.md`) | **Copy thẳng 100%** | Dùng `GEMINI.template.md` trong `_KIT_UPGRADE_SYNC/` làm bản mẫu chuẩn khi khởi tạo dự án mới. |
| `test/kit_governance_and_scripts.test.js` | **Chuyển thành template tham khảo** | Mẫu test Vitest tự bảo vệ chính hệ thống Kit (kiểm tra 24 KB, parity `AGENTS ↔ Cursor`, đủ 18 Skills/Rules, `CONTEXT/MAP`, chống rò rỉ gói xuất). |
| `scripts/check-dist.mjs`, `scripts/architecture-gate.mjs` (mẫu), `docs/architecture/adr/ADR-001..002.md` | **Chuyển thành template trong `auto_kit/`** | `check-dist.mjs` copy thẳng; `architecture-gate.mjs` tùy biến mảng `shims` & `manifest` theo từng dự án có god-file cũ. |
| `.github/workflows/ci.yml`, `.gitleaks.toml`, `test/firestore-rules-emulator.mjs` | **Chuyển thành template tham khảo** | Thay tên `SafeLift3D` / `safelift3d-rules-test` và danh sách file Playwright spec theo từng dự án. |

---

## 5. BỐN THÓI QUEN VẬN HÀNH CÁ NHÂN ĐÃ ĐÓNG GÓI VÀO KIT (`V7.5`)

1. **Xoay vòng nhiều tài khoản Gmail trên Antigravity không đứt mạch (`@handoff` / `đổi nick`):**
   - Dùng `scripts/auto_handoff.ps1` ghi `auto_memory/HANDOFF.md` (`<= 45 dòng & <= 6 KB`): lưu ngay việc đang làm, mạch suy nghĩ/quyết định vừa chốt, hướng đã loại trừ, danh sách file đang sửa dở và **lệnh tiếp theo ngay lập tức**.
   - `AGENTS.md` Mục 9.B bắt buộc AI mới đọc `HANDOFF.md` **đầu tiên**; Mục 9.C tự động cập nhật lại trước khi kết thúc phiên/đổi nick.
2. **Ghim mặc định tài khoản Cloud theo thiết lập đầu tiên (`@cloud` + Mục 7B):**
   - `auto_kit/cloud.md` & `AGENTS.md` Mục 7 khóa nguyên tắc **Pinned Cloud Profile**: giữ nguyên tài khoản GitHub/Cloudflare/Vercel/Firebase ở `STATE.md` Mục 1B suốt vòng đời dự án trừ khi Founder ra lệnh đổi.
   - Hễ đẩy lên `main` hoặc deploy mà thiếu thông tin/chưa chắc đích → AI chạy `./scripts/auto_cloud.ps1` và hỏi xác nhận rõ tài khoản/project/nhánh trước khi thực hiện.
3. **Chế độ CLEAR — Bàn giao Doanh nghiệp Chuẩn Quốc tế (`@bangiao` / `chế độ clear`):**
   - `scripts/manual_ban_giao.ps1` + `auto_kit/handover.md` chỉ đóng gói sản phẩm hoàn thiện (tự động nhận diện các thư mục có `index.html`), xóa sạch 100% cỗ máy dev (`auto_kit`, `auto_memory`, `HANDOFF.md`, `.git`, `.agents`, `.cursor`, `scripts/auto_*`), hướng dẫn tạo repo bàn giao đúng 1 commit sạch `"Initial production release"`.
   - Nâng cấp Leak Scanner lên **5 nhóm**, trong đó **Nhóm 5 tự đọc email/tài khoản cá nhân từ `STATE.md` 1B & `git config`** để quét chống lọt thông tin cá nhân của Founder.
4. **Nạp & Ghép file HTML tính năng mới vào dự án đang chạy (`auto_kit/upgrade.md` Phần 0B):**
   - File HTML mới thả vào `_INBOX_HTML/01_NEW_FEATURES/` → kiểm toán xung đột ID (`docs/ui-id-registry.md`), CSS reset toàn cục, schema dữ liệu và vùng `[LOCKED]` → tách thành module `< 250` dòng + gắn hook mỏng (`<= 25` dòng) → chạy `./scripts/auto_verify.ps1` kiểm chứng tính năng mới chạy đúng & 0% hỏng tính năng cũ → chuyển bản nháp sang `02_DONE_ARCHIVE/`.
