# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-14 15:32 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-14 15:32)
- **Ngăn xếp chính:** Three.js 3D + Tailwind CSS + Vite + Firebase
- **Thư viện runtime:** @dimforge/rapier3d-compat@^0.21.0, cannon-es@^0.20.0, firebase@^13.3.0, three@^0.170.0
- **Công cụ build/style:** postcss@^8.4.49, tailwindcss@^3.4.17, vite@^6.4.6, vitest@^4.1.12
- **CDN khi preview trên Canvas:** Nhúng đúng phiên bản khớp danh sách trên qua `esm.sh` / `unpkg` / `jsdelivr` để không lệch API khi ghép.
<!-- AUTO_TECH_END -->

## 3. Hệ thống thiết kế (Design Tokens)
- **Chế độ màu:** `[Light / Dark — cập nhật theo CSS thực tế]`
- **Bảng màu chính:** Primary `#2563EB` · Secondary `#0F172A` · Accent `#10B981` · Surface `#F8FAFC` · Border `#E2E8F0` · Danger `#EF4444`
- **Font chữ:** `'Inter', system-ui, sans-serif` (số liệu dùng `tabular-nums`)
- **Bo góc & Phong cách:** Card `rounded-xl` (`12px`), Button `rounded-lg` (`8px`, cao tối thiểu `44px` thân thiện mobile), bóng đổ nhẹ tinh gọn.

## 4. Hợp đồng dữ liệu (Data & Event Contracts)
- **Thực thể cốt lõi (JSON):**
  - `AppItem`: `{ id: string, name: string, amountVnd: number, status: 'active' | 'archived', updatedAt: string }`
- **Quy ước đặt tên:** Biến/hàm `camelCase`, tiền VND dùng số nguyên đồng, ngày hiển thị `DD/MM/YYYY`, sự kiện đầu ra trả object chuẩn qua callback `onChange(payload)` / `onSubmit(payload)` / `onClose()`.

## 5. Chuẩn cấu trúc file HTML bắt buộc (HTML Module Contract)
Mọi file `.html` sinh ra trên Gemini Canvas **BẮT BUỘC** tuân thủ đúng 4 quy tắc sau:
1. **Khai báo đầu file (`MODULE_META`):** Đặt ngay dòng đầu tiên:
   ```html
   <!-- MODULE_META
   name: ten-module-khong-dau
   targetSlot: vi-tri-du-kien-nhung (VD: tab-bao-cao | modal-them-moi | viewport-3d)
   externalLibs: ["ten-thu-vien@phien-ban"]
   inputs: { data: "Array", theme: "light|dark", readOnly: "boolean" }
   outputs: ["onSave(payload)", "onSelect(id)", "onClose()"]
   -->
   ```
2. **Ngăn cách rạch ròi 2 vùng bằng comment cố định:**
   - Vùng lõi (AI sẽ port sang dự án): từ `// === [START CORE MODULE] ===` đến `// === [END CORE MODULE] ===`. Chứa toàn bộ logic, render, state, 3D; nhận mọi tùy chỉnh qua **1 object `config` duy nhất** (`mountModule(containerEl, config)`), **KHÔNG hardcode ID thẻ HTML bên ngoài**.
   - Vùng xem thử (AI sẽ bóc bỏ hoàn toàn khi ghép): từ `// === [START CANVAS PREVIEW SHELL] ===` đến `// === [END CANVAS PREVIEW SHELL] ===`. Chỉ chứa mock data, thanh test nhỏ và lệnh gọi `mountModule(...)` để chạy thử trên Canvas.
3. **Cô lập CSS (Scoped CSS):** Mọi rule CSS phải bọc dưới 1 class gốc riêng (VD: `.cm-ten-module ...`). **TUYỆT ĐỐI KHÔNG** ghi đè style toàn cục (`body`, `html`, `*`, `:root`).
4. **Dọn tài nguyên:** Nếu có `setInterval`, `requestAnimationFrame`, listener hoặc Three.js renderer, `mountModule` phải trả về hàm `destroy()` để dọn sạch khi đóng module.

---
## PHỤ LỤC A — BỐI CẢNH DỰ ÁN HIỆN TẠI (`auto_memory/CONTEXT.md`)
# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v5.0`)**
- Định vị chiến lược 3.0: Nền tảng mô phỏng vật lý 3D **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật 2D công khai (Miễn phí 100% cho cộng đồng kỹ sư; thương mại hóa ở tầng **B2B Enterprise Custom**: Quản lý kho & kế hoạch kiểm định dụng cụ, Custom 3D Asset, Hồ sơ Method Statement PDF thương hiệu doanh nghiệp).
- Người dùng: Kỹ sư lập phương án làm hàng (Appointed Person / Rigging Engineer), cảng biển, công ty vận tải siêu trường siêu trọng & nhà thầu EPC.

## 2. Công nghệ
- Khung: `3d` + `saas` (Khung 8B + 8A: Three.js r170 + Rapier3D / Cannon Physics + Vite + Firebase Auth/Firestore/AppCheck)
- Hosting: Cloudflare Pages / Vercel | Dữ liệu & Auth: Firebase (`[REDACTED_ACCOUNT]`, Staging: `[REDACTED_ACCOUNT]-staging`) + App Check (`ReCaptchaEnterpriseProvider`)
- Giai đoạn: `PRODUCTION` (chi tiết ở `STATE.md`)

## 3. Cấu trúc tóm tắt (chi tiết từng file ở `auto_memory/MAP.md` — 670+ file)
- `src/core/` : **VÙNG CÁCH LY KỸ THUẬT (`Physics Quarantine`)** — `physics-world/` (Rapier, Cannon, FixedStepLoop), `standards/` (RiggingRuleEngine, wireRope, chain, slingAngle), `EngineeringEngine.js`, `CraneLoadChartEngine.js`. **CẤM import DOM, React hoặc Three.js vào đây.**
- `src/graphics/` : Chỉ VẼ 3D (`SceneRenderer.js`, `PBRMaterialFactory.js`, `EnvironmentManager.js`).
- `src/rigging/`, `src/sim/`, `src/simulation/` : Mô hình cáp XPBD, trạng thái & vòng lặp mô phỏng.
- `src/saas/` : Tầng đăng nhập, workspace, admin dashboard, môi trường triển khai.
- `src/ui/`, `src/app/`, `src/studio/` : Giao diện điều khiển `/app/` & Xưởng chuẩn hóa `/studio/` (tách chunk riêng).
- `test/`, `e2e/` : Kiểm thử tự động Vitest & Playwright Chromium thật.

## 4. Hợp đồng dữ liệu Firestore & LocalStorage (Bất khả xâm phạm khi nâng cấp)
- **Firestore Collections (`firestore.rules`):**
  - `users/{uid}`: Hồ sơ người dùng (`role`: `user|admin|support|catalog-editor`, `tier`: `free|premium|pro|enterprise`, `trialStartedAt`, `trialEndsAt`, `deviceFingerprint`, `status`: `active|locked|banned`).
  - `trial_devices/{fpHash}`: Chống nhận lại Trial 24h trên cùng thiết bị; `system_config/feature_locks`: ma trận khóa 3 trạng thái realtime (`active|tier_locked|upgrading`).
  - `users/{uid}/equipment/{itemId}`: Thiết bị cá nhân (slot `1..20` free, `1..200` pro/trial).
  - `users/{uid}/liftPlans/{itemId}`: Phương án nâng hạ (`snapshot` JSON ≤ 48 KB, tăng `revision` mỗi lần lưu).
  - `users/{uid}/meta/usage`: Bộ đếm quota ghi mỗi ngày (`DAILY_WRITE_LIMIT = 200`).
  - `config/featureFlags`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **LocalStorage Keys:** `safelift_lang`, `safelift_auth_attempts_v1`, `safelift_device_fp_v1`, `safelift_trial_claimed_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.

## 5. Quyết định quan trọng (mới nhất ở trên) — chi tiết đầy đủ xem `auto_memory/HISTORY.md`
- [2026-12-14] **V5.0 4 THƯ VIỆN 3D (TEM HÀNG HẢI, 13 STS CAD, 18 ĐẦU KÉO × 32 MOÓC SI & KHÓA GÙ AN TOÀN):** Nén Meshopt+WebP 63 GLB (`454.4 MB → 74.2 MB`, `MeshoptDecoder` + LRU cache); gắn Tem/Nhãn chuẩn ISO/IMDG tự động trên cả `/app/` (`-H/2`) & `/academy/` (`0`); ghép ngẫu nhiên 18 Tractor × 32 Trailer khớp Fifth-Wheel↔Kingpin `<1mm` hỗ trợ 3 phương án `Moóc ↔ Đất / Moóc A ↔ B`; Khóa gù Twistlock mặc định `LOCKED` chặn nâng & hiệu ứng mở gù 90° (`test/v50_fleet_decals_twistlock.test.js`, `e2e/v50_fleet_decals_twistlock.spec.js`, xanh 6/6 cổng `110/110` Vitest `621` tests + Playwright `5/5`).
- [2026-12-14] **V4.7 ĐỒNG BỘ VẬT LÝ & TỐI ƯU 60 FPS:** Hoàn tất dầm nhiều tầng `spatial8`/`inline8` (8 nhánh cân bằng), nối ma sát mưa & Tagline đơn phương vào `normal_hoist` (`NormalHoistPhysicsSync.js`), giảm còn `468` `shadowCasters` (`< 1200`) + Zero-Alloc `contactLocals`, lọc `.gitignore` khỏi `MAP.md` & xanh 6/6 cổng (`109/109` Vitest `616` tests + E2E).
- [2026-12-07] **NÂNG CẤP BỘ KIT TỰ KIỂM CHỨNG & TRÍ NHỚ (`V7.3`):** `auto_map.ps1` bỏ trần 500 file & đọc `[LOCKED]` từ `STATE.md`; `auto_check.ps1` thêm 3 cổng (rule `<= 24 KB`, `CONTEXT <= 80 dòng & 12 KB`, khóa `[LOCKED]` trên `git diff`); thêm `auto_verify.ps1` chạy chuỗi 6 cổng tự kiểm chứng & sửa lỗi (tối đa 3 lượt); xuất đối chiếu tại `docs/AI_START_KIT_PRO_UPGRADE_AUDIT.md`.
- [2026-12-05] **V4.6.1 PRODUCTION & ĐỒNG BỘ RULE:** Bổ sung tick điều khoản `false`, tự xóa tài khoản/dữ liệu, `VITE_APP_ENV=production`; chống cắt 24 KB (`AGENTS.md <= 18 KB` + `GEMINI.md` pointer + `always_on` cho `.agents/rules/safelift3d_v4_*.md`), đồng bộ `.cursor/rules/auto_kit.mdc`, khóa cứng lại `[LOCK-01..06]`, xóa code/tài liệu chết.
- [2026-12-05] **V4.6 GIAO DIỆN 6 TAB & `/studio/` KÉO THẢ:** Khôi phục 6 Tab (3×2) đúng trình tự truyền lực (`1..6`), Tab 3 có 13 SVG kỹ thuật 2 cột (`RiggingEquipmentSvg.js`), `/studio/` 3 bước kéo thả điểm nâng 3D 0mm + ánh sáng `RoomEnvironment` CAD sáng `#E5E9EF`.
- [2026-12-05] **V4.0–V4.5 ĐẠI TU 3 PHA (1 REPO):** Pha 1 đồng bộ popup Split-Pane `<= 840px` không che 3D; Pha 2 tách chunk `/studio/` + chuẩn Lego `model.glb + manifest.json` (Port Protocol); Pha 3 GPU Adaptive 3A (`High` 60 FPS iGPU / `Ultra` `EffectComposer`), ma sát khô/ướt, giảm bền $D/d$, móp/gãy thật qua Rapier3D+XPBD, âm thanh CC0, giữ luật PDF Free có watermark `SafeLift3D Community` (4A).
- [2026-12-04] **V3.1–V3.4 CONTAINER ISO & OHF:** Bộ 10 Họ · 35 Mã ISO · 46 `.glb` v8.0 (khóa kích thước ISO 668), Khung OHF (`20/40/45ft`, `+2.0m`, `50t`), `FlatRackWallAnimator.js` (giữ thớt `~0.362m` & bật ngược khi cấn), Cẩm nang 2D (`/academy/`, `/vi/cam-nang/`) + trình xem 3D Lazy-Load.
- [2026-12-04] **V3.0 MASTER CHARTER (5 GIAI ĐOẠN):** Chuyên sâu **Below-the-Hook** (Biên Móc Tham Khảo, kiểu buộc Direct/Choker/Basket, hành trình A→B + Tagline, Dual-Hook 2 móc); **0% thương hiệu hãng thứ 3**, **Reference Calculation + Disclaimer**, ghi nguồn nhạc Demo `"Freaky" — Aylex`, mở miễn phí lõi 3D cộng đồng.
- [2026-12-03] **LÕI VẬT LÝ & STRANGLER FIG (WAVE 1–9):** Hợp nhất 1 bộ máy vật lý Rapier3D + XPBD (`FixedStepLoop` `1/60`), chống giãn cáp dây thun, Node+Segment CCD cáp đứt, khớp lồng xích EN 818-2, Turbo Idle Sleep 60 FPS iGPU; tách nhỏ các god-file `>1.500` dòng về module `<250` dòng giữ `src/sim/*.js` làm shim mỏng.

## 6. Quy ước riêng & Điều CẤM của app này
- Đơn vị tính toán trong `/src/core/`: chuẩn SI (mét, kg, giây, Newton); chỉ đổi đơn vị ở tầng hiển thị UI.
- Three.js: `SRGBColorSpace`, `ACESFilmicToneMapping`, hỗ trợ `QUALITY_TIERS` (`ultra`, `high`, `studio`, `performance`).
- **CẤM vi phạm Pháp lý/IP 3.0:** CẤM dùng tên thương hiệu bên thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...); CẤM tuyên bố *"Compliant with ASME/DNV/EN"* (phải gắn *Reference Calculation + Disclaimer*); CẤM khóa tính năng dùng nhạc miễn phí Aylex sau gói trả phí.
- CẤM gọi thẳng thư viện vật lý bên ngoài `/src/core/physics-world/`; CẤM tạo script vá tạm `patch*.js`, `fix*.js`.

---
## PHỤ LỤC B — GU GIAO TIẾP & THIẾT KẾ CỦA FOUNDER
## 1. Vai trò & Cách giao tiếp
- Founder không chuyên lập trình; trả lời tiếng Việt ngắn gọn, trực diện.
- Khi gặp thuật ngữ kỹ thuật, kèm 1 câu ví von đời thường dễ hiểu.

## 2. Gu thiết kế UI/UX mặc định
- Giao diện gọn, hiện đại, mobile-first (nút bấm >= 44px), số liệu thẳng hàng `tabular-nums`.
- Ưa thích 3 phong cách chính: (a) Dashboard thẻ sạch rõ số liệu, (b) Bảng quản lý dễ lọc/tìm nhanh, (c) Không gian 3D/mô phỏng trực quan ít rối chữ.
