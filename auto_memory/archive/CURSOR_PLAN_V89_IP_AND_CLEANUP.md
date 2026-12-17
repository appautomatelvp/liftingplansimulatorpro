# KẾ HOẠCH V8.9 — GỠ TIÊU CHUẨN CÓ BẢN QUYỀN & DỌN FILE DƯ (GIAO CHO CURSOR)

> **Mục tiêu của Founder:** SafeLift3D chỉ là **game mô phỏng giáo dục**. Không nhắc/không "tuân thủ" các bộ tiêu chuẩn trả phí (ASME, BTH-1, ISO 3874, DNV, EN, OSHA...). Giữ nguyên tiêu chuẩn container (ISO 668 / 6346 / 1161 / IMDG / CSC).
> **Trạng thái:** CHỈ LÀ KẾ HOẠCH — chưa xóa/sửa gì. Mọi bước xóa/sửa file `[LOCKED]` cần Founder gõ `"ĐỒNG Ý"` (AGENTS.md Mục 1.3 & 9.H).

## 0. Hiểu đúng rủi ro (để khỏi sửa thừa)
- **Công thức vật lý** (lực căng = tải / (n·sin α), hệ số góc, áp lực nền, trọng tâm…) là kiến thức phổ quát — **KHÔNG có bản quyền, GIỮ NGUYÊN**.
- **Rủi ro thật** nằm ở 4 chỗ: (a) chữ **"tuân thủ / đạt chuẩn / compliant"** với tiêu chuẩn trả phí; (b) **số điều khoản/bảng số liệu chép lại** (vd `ISO 3874 §6.2`, bảng hệ số của ASME/BTH-1); (c) **tên module mang thương hiệu** (`DnvFourPointLift`, `standards_compliance_engine`); (d) hiển thị tên tiêu chuẩn trên UI/PDF/SEO như thể có giấy phép.
- Chỉ **nhắc tên để tham khảo** thường ít rủi ro hơn, nhưng Founder muốn sạch → gỡ hết, thay bằng cách nói trung tính: **"Quy tắc an toàn tham khảo phổ quát / General Reference Safety Rules"**.
- Đây là đánh giá kỹ thuật, **không phải tư vấn pháp lý**. Nếu bán thương mại nên hỏi luật sư sở hữu trí tuệ 1 lần.

## 1. KẾT QUẢ KIỂM TRA (đã quét thật, loại trừ backup/node_modules/dist)
| Nhóm | Số lần xuất hiện | Số file | Ví dụ nặng nhất |
|---|---|---|---|
| ASME B30.x (B30.9/20/26…) | 133 | 45 | `EngineeringEngine.js`, `RiggingPhysicsSolver.js`, `ElasticSlingEngine.js`, `core/standards/*` |
| ASME P30.1 | 29 | 14 | `compliance.js`, `RiggingDictionary.js` |
| BTH-1 | 12 | 6 | `core/standards/belowTheHook.js` |
| ISO 3874 | 14 | 6 | `AssetSpecs.js`, `EngineeringEngine.js:642-647 ("ISO 3874 §6.2")`, `RiggingDictionary.js`, `RiggingPlanner.js` |
| DNV (DNV-ST-N001, DNV four-point) | 143 | 35 | `rigging/DnvFourPointLift.js`, `test/dnv_four_point_lift.test.js` |
| EN 13155/1492/12195 | 79 | 20 | `_INBOX_HTML/02_DONE/STS.html`, `core/standards/syntheticSling.js` |
| OSHA | 70 | 33 | `app/index.html`, `sim/telemetry.js` |
| LEEA/FEM/CMAA/ANSI/BS | 594 | 88 | (cần lọc: nhiều khớp nhầm chữ "FEM"=phần tử hữu hạn, "ANSI") |
| **Tổng** | **~1046 lượt / 172 file** | | |

**Nơi người dùng THẤY được (ưu tiên cao nhất):** `app/index.html` (114 lượt gộp các nhóm), `src/i18n/keys.js`, `src/i18n/contact_keys.js`, `src/seo/mini_tools_ui.js`, `src/academy/cargo_standards_iso_a.js`, `src/ui/demo/*` (chữ trên màn Demo), PDF/báo cáo xuất ra, câu "Phiên bản V5.0 + ASME P30.1…" (nằm ở comment đầu `src/sim/compliance.js` và phần mô tả UI).

**File `[LOCKED]` đang chứa tên tiêu chuẩn** (cần ĐỒNG Ý riêng): `src/core/standards/{belowTheHook,chain,slingAngle,steelGrades,syntheticSling,wireRope}.js`, `src/core/CraneLoadChartEngine.js`, `src/seo/mini_tools_engine.js` (+ `test/seo_mini_tools.test.js`).

**Test đang "ghim" các chuỗi này** (sửa kỳ vọng chữ, KHÔNG nới ngưỡng số): `standards_compliance_engine`, `dnv_four_point_lift`, `rigging_physics_and_alarms` (19), `engineering`, `phase1_core_safety`, `liftplan`, `ip_and_trademark_guard`, `localized_hardware_stress`, `v3_ruler_drag…`.

## 2. KẾ HOẠCH GỠ BẢN QUYỀN (làm theo thứ tự, mỗi bước 1 commit)
**Bước 0 — Checkpoint:** nhánh `feat/safelift3d-v8-9-ip-clean-and-slim`, `./scripts/auto_backup.ps1 -FeatureName "v89-ip-clean"`, chạy `auto_verify.ps1` lấy mốc xanh BEFORE.

**Bước 1 — Từ điển thuật ngữ trung tính (1 file mới `src/core/NeutralStandardsLabels.js`, <120 dòng):** ánh xạ
`ASME B30.9/B30.20/B30.26/P30.1/BTH-1 → "Quy tắc tham khảo phổ quát (Slings / Below-the-Hook / Hardware)"`; `ISO 3874 → "Quy tắc khóa gù container tham khảo"`; `DNV-ST-N001 → "Quy tắc nâng 4 điểm tham khảo"`; `EN/OSHA/FEM/LEEA → xóa`. Giữ: ISO 668, 6346, 1161, 1496, CSC, IMDG.

**Bước 2 — UI/hiển thị trước (không đụng LOCKED):** `app/index.html`, `src/i18n/*`, `src/ui/**`, `src/academy/**`, `src/seo/mini_tools_ui.js`, `public/llms.txt`, PDF/báo cáo (`grep -ri "asme\|dnv\|bth-1\|3874\|osha" src/ui src/i18n app`). Thay bằng nhãn trung tính; đổi mọi chữ "Compliant/Certified/Tuân thủ chuẩn X" → "Tham chiếu / Reference". Đảm bảo song ngữ VI/EN không trộn.

**Bước 3 — Logic không khóa:** `EngineeringEngine.js` (bỏ `ISO 3874 §6.2` & dòng ASME ở header), `RiggingDictionary.js`, `RiggingPlanner.js`, `AssetSpecs.js` (`'ISO 3874 / RAM SingFlex style'` → `'Reference spreader'`, bỏ chữ "RAM SingFlex" là nhãn hiệu), `sim/compliance.js`, `sim/telemetry.js`, `rigging/RiggingPhysicsSolver.js`, `ElasticSlingEngine.js`, `riggingConstants.js`, `step_engine.js`. File cũ >300 dòng: chỉ sửa chuỗi/comment (≤25 dòng đổi/file), KHÔNG đổi công thức.

**Bước 4 — Đổi tên module mang thương hiệu:** `rigging/DnvFourPointLift.js → FourPointLiftReference.js` (+ test, + mọi `import` — tìm toàn dự án trước theo AGENTS 2.5); `test/standards_compliance_engine.test.js → reference_rules_engine.test.js`. Mọi tên hàm/biến chứa `asme|dnv|bth|osha` → trung tính.

**Bước 5 — File LOCKED (CHỈ KHI FOUNDER GÕ "ĐỒNG Ý MỞ KHÓA TẠM"):** sửa **chuỗi mô tả/comment/nhãn** trong `core/standards/*`, `CraneLoadChartEngine.js`, `mini_tools_engine.js` — **không đổi 1 số liệu/công thức nào**; chạy Golden Test để chứng minh số liệu y nguyên; xong khóa lại `LOCK_DIFF` chỉ gồm thay chuỗi.

**Bước 6 — Cập nhật test & guard:** thêm vào `test/ip_and_trademark_guard.test.js` một luật quét `ASME|BTH-?1|ISO\s*3874|DNV|EN\s*13155|OSHA` trên `src app academy vi tools public index.html` (cho phép ngoại lệ ghi rõ). Cấm nới ngưỡng, cấm `.skip` (AGENTS 6.3).

**Bước 7 — Kiểm chứng:** `auto_verify.ps1`, `npm run test:aaa` (0 vi phạm), `npm run test:physics`, E2E `seo-and-platform`, `grep` cuối = **0 kết quả** ngoài `_BACKUPS_LOCAL`; `git diff` vùng LOCKED chỉ là chuỗi.

**Bước 8 — Disclaimer thống nhất (1 câu, mọi trang/PDF):** *"SafeLift3D là ứng dụng mô phỏng phục vụ học tập, tham khảo cơ học nâng hạ; không phải công cụ chứng nhận và không thay thế tiêu chuẩn, bảng tải hay phê duyệt của kỹ sư có thẩm quyền."* (sửa `EngineeringDisclaimer.js`).

## 3. KẾ HOẠCH DỌN FILE DƯ (KHÔNG đụng `_BACKUPS_LOCAL/` 14.5 GB và `.git`)
> Quy tắc: liệt kê → Founder duyệt → xóa. Dùng `git rm` cho file đã track; file chưa track thì xóa thường. Sau khi xóa phải `npm run build` + `check:dist` + Playwright xanh.

**A. Rác sinh tự động, xóa an toàn (tái tạo được, chưa track git):**
| Mục | Dung lượng | Ghi chú |
|---|---|---|
| `dist/` | 180 MB | `npm run build` tạo lại |
| `.vercel/` | 55 MB | Đang deploy Cloudflare |
| `playwright-report/`, `test-results/` | ~1 MB | |
| `firestore-debug.log`, `.tmp_verify_timing.json` | nhỏ | |
| **`backsweep.com/`** | 4 MB, 32 file | **Bản sao website của người khác** (logo, css, js riêng) — xóa ngay, vừa thừa vừa rủi ro bản quyền |
| `node_modules/` (tùy chọn) | 317 MB | `npm ci` cài lại; chỉ xóa nếu cần nhẹ ổ đĩa |

**B. File đã track git nhưng là rác tạm (dùng `git rm`):** `v73_diff.txt`, `v73_diff_2.txt` (diff cũ), `vatly.txt` (ghi chú vật lý, mã hóa hỏng — nếu cần thì chuyển vào `auto_memory/` đã sạch), `_INBOX_HTML/02_DONE/STS.html` (bản nháp Canvas đã ghép xong, chứa 73 lượt tên tiêu chuẩn EN/FEM/ISO 3874 → **xóa**), `docs/ui-after/` (22 ảnh PNG ~1 MB/ảnh, đã gitignore nhưng vẫn track; ảnh nghiệm thu cũ → xóa).

**C. Ảnh nghiệm thu cũ:** `artifacts/` (180 MB, chưa track): giữ **chỉ** `v88_brand_ux_audit/`, xóa các thư mục `v81…v86` cũ (Founder đã duyệt).

**D. Thư mục ngoài dự án nên chuyển đi (KHÔNG xóa, để cùng nơi với backup):** `3Dmodels/*.zip` (317 MB raw assets, đã gitignore, không dùng runtime) → chuyển sang ổ backup; `_KIT_UPGRADE_SYNC/`, `_EXTERNAL_REVIEW/`, `_KIT_INBOX_DIFF/` (nếu không cần nữa). **`_second_brain/` = bộ não riêng của Founder → GIỮ.**

**E. Asset trong `public/` có vẻ không ai dùng (Cursor phải xác minh bằng grep + build + E2E trước khi xóa):** `assets/models/bus.obj` (8.9 MB; chỉ còn 1 comment nhắc, không nạp) + `bus_byjoao3DModels.mtl` (tên tác giả bên thứ ba — **nên xóa cả vì nguồn/bản quyền chưa rõ**), `STS_Spreader.mtl`, `brand/container-yard-reference.png` (1.4 MB), `brand/safelift3d-lockup.png`, `safelift3d-mark.png`, `safelift3d-icons/{equipment,operations-system,physics-calculation}/*.svg` (~20 icon nhỏ), `safelift3d-icons/branding/main-logo.svg` (679 KB), `images/cargo-thumbs/45G1.png`. ⚠️ Icon/logo có thể nạp động (chuỗi ghép) — nếu build/E2E đỏ thì khôi phục từ git.

**F. `auto_memory/`:** `HISTORY.md` 786 dòng → chạy "Dọn dẹp Auto Memory" (`@memory-hygiene`); các `GEMINI_CLAUDE_*` tự sinh lại bằng `sync_claude_gemini_pack.ps1` (làm sau cùng).

**Ước tính giải phóng:** ~0.8–1.0 GB (chưa tính node_modules) mà không đụng backup.

## 4. THỨ TỰ GIAO CURSOR & ĐIỀU KIỆN DỪNG
1. Bước 0 → 4 + Bước 6–8 (không cần mở khóa) → commit từng bước.
2. **Dừng, hỏi Founder "ĐỒNG Ý MỞ KHÓA TẠM"** trước Bước 5.
3. Phần dọn file (Mục 3): Cursor xuất danh sách đường dẫn đúng mẫu A–F → **Founder duyệt** → mới xóa.
4. Cùng 1 lỗi sửa 2 lần chưa xong → dừng, ghi `PLAN.md` (AGENTS 6.2). **Cấm** tự `git push`/deploy; chỉ push khi Founder cho phép riêng.
5. Báo cáo cuối: 3 dòng (đã đổi gì / file nào / cần tự kiểm tra gì + nhãn trung thực) + kết quả `grep` = 0 + dung lượng thư mục trước/sau.

## 5. QUYẾT ĐỊNH ĐÃ CHỐT CỦA FOUNDER (2026-12-16)
- ✅ **ĐƯỢC** đổi tên `DnvFourPointLift` → `FourPointLiftReference` & các test liên quan (Bước 4 chạy luôn, không cần hỏi lại).
- ✅ **ĐƯỢC** xóa `public/assets/models/bus.obj` & `bus_byjoao3DModels.mtl` (bên thứ ba). Chỉ cần xóa thêm comment nhắc `bus.obj` ở `src/graphics/SpecialtyCargoMeshes.js:89` và chạy build + E2E xác nhận không gãy.
- ❌ **KHÔNG** xóa `node_modules/`. Giữ nguyên.
- Vẫn còn hiệu lực: dừng hỏi **"ĐỒNG Ý MỞ KHÓA TẠM"** trước Bước 5 (file `[LOCKED]`); Founder duyệt danh sách trước khi xóa các mục khác trong Mục 3; cấm tự `git push`/deploy.
