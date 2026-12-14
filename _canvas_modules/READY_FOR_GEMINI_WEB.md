# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-14 18:10 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-14 18:10)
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
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v5.4`)**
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
- [2026-12-14] **V5.4 MA TRẬN KHỚP NỐI 4/4 CỔNG, RO-RO 3 MẢNH, 35/35 MÃ ISO & BIỂN CSC ĐỘNG:** Tạo `TransportCompatibilityMatrix.js` tách rạch ròi vai trò 18 đầu kéo/adapter/PPU (`17`=`adapter`, `18`=`ppu_module`) & 32 moóc (loại sạch 15 moóc `NON_LIFT_REFERENCE` khỏi cẩu container), kiểm toán 4 cổng chống xuyên lốp-gầm `>= 40mm` & chân chống `>= 250mm` (`142` cặp chuẩn 4/4, tổ hợp 3 mảnh Ro-Ro `08+17+RollTrailer`, 1-1 SPMT `18+SPMT`, bộ lọc dropdown 2 chiều & vá bug shared-GPU dispose khi đổi xe trong `TransportRigLoader.js`); phủ đủ **35/35 mã ISO** trong `placement_matrix.json` & `catalog.json` (`imdg_rear_door_left_bay2`, `28U1` Half-Height `topY <= 1.24m`, Flat Rack/Platform 0 seal/tag), sinh CanvasTexture CSC/ISO Tank động (`DynamicDataPlateRenderer.js`, 0 in cứng `22G1`), khóa Bolt Seal đúng tai gạt ngang `Rod #3` (`<= 6mm`). `0` chạm `[LOCK-01..06]`, xanh 6/6 cổng (`114/114` Vitest `639` tests, Playwright 1080p `5/5`, 3 ảnh nghiệm thu `v54_*.png`).
- [2026-12-14] **V5.3 ĐẠI TU VẬT LÝ AAA ĐA VẬT THỂ XE–MOÓC (SINGLE-WORLD RAPIER3D CCD, TRỌNG LƯỢNG THỰC, KHỚP KINGPIN 0 MM & BỨT GÃY + MÓP HƯ HỎNG):** Trọng lượng thực & CoG chuẩn cho đủ 18 Đầu kéo (`6.5–13.2t`) & 32 Rơ-moóc (`3.8–15.8t`) với 5+4 Compound Colliders chạm bánh `Y=0`; mở khóa tối thiểu `[LOCK-01]` (`substeps=8`, `generic` joint + `setBodyTranslation`) rồi khóa cứng lại; đồng bộ tâm CoG Three.js (`0.000 m` tách khớp, chúi mũi tự nhiên `19–22°`) + Hard Floor Guard (`minY >= -8 mm`, 0 mm chìm sàn); bứt gãy Kingpin quá tải `125 kN`/mỏi treo ngược thả đầu kéo rơi đập sàn có móp lưới thật (`TransportImpactDestruction.js`), tia lửa/bụi/decal nứt/âm thanh CC0 & Reset phục hồi 100% (`< 0.1 mm`); đồng bộ 2 xe `Moóc A↔B` + Panel Ứng suất Kingpin. Xanh 6/6 cổng (`113/113` Vitest `634` tests, Playwright 1080p `5/5`, 4 ảnh nghiệm thu).
- [2026-12-14] **V5.2 CHUẨN HÓA ISO 6346 / IMDG 1:1, KHÓA BỀ MẶT 0 MM BAY & INTERACTIVE ANATOMY INSPECTOR:** Xây dựng `Iso6346Decoder.js` (Mod-11 từng bước trên 35 mã + dư `10→0`, Size/Type, `MGW=Tare+Payload`) & `ContainerAnatomyCatalog.js` (16 vùng chuẩn VI/EN, 0% thương hiệu thứ 3); đại tu cửa sau 4 khoang `Bay L1/L2/R1/R2` đo thực 4 thanh khóa `Rod #1..#4` (`IsoDoorStencilRenderer.js`, ẩn stencil đen cũ); khóa bề mặt 0 mm bay, 2 vị trí Seal `Rod #3` (`#1 Tai cầm`, `#2 Lỗ cam TIR`), ISO Tank né thang `>= 120 mm` có chân giá thép hàn khung & uốn cong trụ `16×4` (`<= 4 mm`), đổi tem IMDG động 4 mặt; tích hợp **Interactive Anatomy Inspector** (Hover 30Hz + Leader Line SVG + ISO Callout chống tràn khung) trên cả `/academy/` & `/app/`. Xanh 6/6 cổng (`test/v52_iso6346_inspector_and_surface_lock.test.js` 4/4, `112/112` Vitest `630` tests, Playwright 1080p `5/5`).
- [2026-12-14] **V5.1 ĐẠI TU VẬT LÝ XE–MOÓC 6-DOF, GÙ TWISTLOCK ISO 1161, TEM ÔM BỀ MẶT CONG & TINH GỌN REPO:** Dựng cụm Forged Twistlock ISO 1161 `0°↔90°` + 4 góc `FL/FR/RL/RR` (0 z-fighting, 0 quả cầu lơ lửng); Raycast 5 điểm bám sóng tôn (`<= 4mm`), uốn cong `16×4` ôm ISO Tank (`<= 5mm`), Bolt Seal/Tag gắn con `Door_Right_Pivot` + Popover VI/EN; Sliding Fifth-Wheel Offset đảm bảo 100% cặp trong ma trận `18×32=576` đạt SAE J701 (`>= 0.65m` thẳng & `>= 0.15m` cua `±45°`); Rapier3D 6-DOF Compound Colliders (`0` chạm `[LOCK-01]`) + khớp Kingpin `SphericalJoint` nhấc bênh moóc & đầu kéo khi quên mở gù (`TWISTLOCK_LOCKED_LIFT_HAZARD`); dọn 69 PNG trùng lặp & siết `.gitignore`. Xanh 6/6 cổng (`test/v51_twistlock_conformal_tractor_physics.test.js` 5/5, `111/111` Vitest, Playwright 1080p `5/5`).
- [2026-12-14] **V5.0 4 THƯ VIỆN 3D (TEM HÀNG HẢI, 13 STS CAD, 18 ĐẦU KÉO × 32 MOÓC SI & KHÓA GÙ AN TOÀN):** Nén Meshopt+WebP 63 GLB (`454.4 MB → 74.2 MB`, `MeshoptDecoder` + LRU cache); gắn Tem/Nhãn chuẩn ISO/IMDG tự động trên cả `/app/` (`-H/2`) & `/academy/` (`0`); ghép ngẫu nhiên 18 Tractor × 32 Trailer khớp Fifth-Wheel↔Kingpin `<1mm` hỗ trợ 3 phương án `Moóc ↔ Đất / Moóc A ↔ B`; Khóa gù Twistlock mặc định `LOCKED` chặn nâng & hiệu ứng mở gù 90° (`test/v50_fleet_decals_twistlock.test.js`, `e2e/v50_fleet_decals_twistlock.spec.js`, xanh 6/6 cổng `110/110` Vitest `621` tests + Playwright `5/5`).
- [2026-12-14] **V4.7 ĐỒNG BỘ VẬT LÝ & TỐI ƯU 60 FPS:** Hoàn tất dầm nhiều tầng `spatial8`/`inline8` (8 nhánh cân bằng), nối ma sát mưa & Tagline đơn phương vào `normal_hoist` (`NormalHoistPhysicsSync.js`), giảm còn `468` `shadowCasters` (`< 1200`) + Zero-Alloc `contactLocals`, lọc `.gitignore` khỏi `MAP.md` & xanh 6/6 cổng (`109/109` Vitest `616` tests + E2E).
- [2026-12-07] **NÂNG CẤP BỘ KIT TỰ KIỂM CHỨNG & TRÍ NHỚ (`V7.3`):** `auto_map.ps1` bỏ trần 500 file & đọc `[LOCKED]` từ `STATE.md`; `auto_check.ps1` thêm 3 cổng (rule `<= 24 KB`, `CONTEXT <= 80 dòng & 12 KB`, khóa `[LOCKED]` trên `git diff`); thêm `auto_verify.ps1` chạy chuỗi 6 cổng tự kiểm chứng & sửa lỗi (tối đa 3 lượt); xuất đối chiếu tại `docs/AI_START_KIT_PRO_UPGRADE_AUDIT.md`.
- [2026-12-05] **V4.6.1 PRODUCTION & ĐỒNG BỘ RULE:** Bổ sung tick điều khoản `false`, tự xóa tài khoản/dữ liệu, `VITE_APP_ENV=production`; chống cắt 24 KB (`AGENTS.md <= 18 KB` + `GEMI

_(Đã tự rút gọn để giữ < 15 KB cho Gemini Web Canvas)_
