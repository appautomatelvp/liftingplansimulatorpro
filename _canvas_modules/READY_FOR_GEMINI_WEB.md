# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-14 22:40 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-14 22:40)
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
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v6.0`)**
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
- [2026-12-14] **V6.0 PARABOL 4–5M, HỆ THỐNG TREO NHÚN RƠ-MOÓC, WORKSPACE 16:9 + SMART TOGGLE, TƯƠNG PHẢN 4 NHÓM & SEO/GEO:** Khống chế đỉnh Parabol đồng nhất `[4.0, 5.0] m` (`computeParabolicPeakBottomY`) + Homing/Jiggle `0.30–0.50 m` + tiết lưu DOM Demo `<= 10 Hz` (`DEMO_HUD_THROTTLE_MS=100`); xây dựng hệ thống treo khí nén/nhíp bậc 2 (`TrailerSuspensionPhysics.js` + `TrailerSuspensionVisualRig.js`: nhấc nảy `+5..10 cm`, đặt lún `-5..10 cm`, giữ trục bánh `Y=0`); bố cục Workspace 16:9 (`>= 72%` viewport) + Floating Dock & 3 nút Smart Toggle (Flipper, Twistlock, Cycle Khổ Ngáng) đồng bộ `/app/` & Tab 3 `/academy/`; bộ đổi màu tương phản `0 ms` 4 nhóm (`FleetContrastThemeController.js` + `VisualContrastPopover.js`) + `Subtle Edges 28°` (`0 shadowCaster`) + `Neutral High-Contrast Studio`; hoàn thiện chiến lược SEO/GEO (`public/llms.txt`, `geo_structured_data.js`, JSON-LD `@graph` `SoftwareApplication + Person Lê Việt Phương 14 năm CMIT + FAQPage` & E-E-A-T trên 4 trang tĩnh, 0 PII). `0` chạm `[LOCK-01..06]`, xanh 6/6 cổng (`120/120` Vitest `670` tests + Build + 1080p E2E `4/4`).
- [2026-12-14] **V5.9 TỐI ƯU 60 FPS DIỆT ĐƠ/LAG HỆ STS, GẮN 100% CONTAINER ISO `.glb` v8.0 VÀO TAB 3 & ĐẠI TU DEMO PARABOL + CĂN GÙ THỰC TẾ:** Xóa 3 file thừa v5.7; PBR `256×256/3-oct` Singleton Cache (`<0.01 ms`), Lazy Per-Family Build (`shadowCasters<=69`), Zero-Rebuild `/app/`, Idle Sleep Tab 3; nối Tab 3 vào 35 mã ISO `.glb` v8.0 thật + tem/sơn WCAG 2.1; lõi `DemoCraneMotionProfile.js` 5 pha + Chụp/Nhả Ngáng STS. `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V5.8 XÓA SẠCH 100% STS CŨ & BỘ 6 DÒNG THIẾT BỊ QC/STS 1:1 TỪ `STS.html`:** Xóa 3 file STS cũ (`StsBromma*`, `StsStinis*`, `StsFleetCadLoader`), gom về `StsSuiteSpecs.js` + `StsForceChainEngine.js` & 12 module `src/graphics/sts/*` đủ 6 dòng (`SL-TL65/SL41/TD100/OHF50/CHB65/HB65`), đồng bộ Tab 3 `/academy/` & `/app/`. `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V5.7 TÍCH HỢP KÉP `STS.html`, TI BEN 4 ĐỐT 0°↔45°, CLEAR DECK 17 MOÓC & DEMO FULL-TRACK 8 HỒI:** Port lõi `STS.html` vào Tab 3 `/academy/` & `/app/`; Ti Ben thủy lực 4 đốt `0°↔45°` cho `CONTAINER_TIPPER_40FT`; Clear Deck 17 moóc (`MeshPenetrationGuard.js`) & Demo Full-Track 8 Hồi khớp 100% nhạc (`tNorm∈[0,1]`, `slopeDeg===0`). `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V5.6 KHÓA KHÍT 0 MM GÙ XE–CONT, DÁN THÂN TRỤ ISO TANK, 100% NGÁNG STS CAD MỚI & DEMO ĐIỆN ẢNH:** Đo `bolsterCenterLocalX` & dịch tổ hợp theo `cargoAlignOffsetX` khóa 4 gù khít Corner Casting `<=3mm`; diệt trùng `EMPTY LIFT ONLY` (`===1`/bên); xóa `TankPlacardRack` giả, dán tem hông ISO Tank uốn cong `24×8` & chỏm cầu `12×12` lên `Tank_Vessel`; xóa 2 shim chết `OpenTopIsoMesh.js`/`ReeferMachineryMesh.js`.
- [2026-12-14] **V5.5 VÁ 8 ẢNH LỖI HÌNH HỌC/TEM/GÙ & ĐẠI TU DEMO v5.5 (BỎ NỀN DỐC + XE/MOÓC):** Raycast `-Y` khóa gù Twistlock lên mặt thép bolster rơ-moóc (0 gù bay chắn bùn, ẩn gù vàng trùng gốc) + tự ẩn đà kê gỗ khi có moóc; diệt trùng HC `45G1` (`===1`/vách) + đẩy chữ dọc sóng tôn `+4mm`, lề phải Check Digit `Bay R2 >= 56mm`, hộp `IoT` giữa `Bay L1`, Hover né box `>=36px`, vẽ động đủ **4 chữ số UN** trên mọi Bảng UN Cam; ISO Tank `22T6/22T8/42T6` bỏ mảng vuông đen, Tam giác điện `115mm` (`|Z|<=1.219m`); `29P0` xuất CSC Compact `200×100mm` & đáy hàng OOG khít `wood_deck` (`<=2mm`); rút `TransportPhysicsProfile.js` (`239L`) & `DemoSceneActions.js` (`240L`). `0` chạm `[LOCK-01..06]`, xanh 6/6 cổng (`115/115` Vitest `644` tests).
- [2026-12-14] **V5.4 MA TRẬN KHỚP NỐI 4/4 CỔNG, RO-RO 3 MẢNH, 35/35 MÃ ISO & BIỂN CSC ĐỘNG:** Phân vai 18 đầu kéo/adapter/PPU (`17`=`adapter`, `18`=`ppu_module`) & 32 moóc (loại 15 moóc `NON_LIFT_REFERENCE`), kiểm toán 4 cổng chống xuyên lốp-gầm `>=40mm` (`142` cặp chuẩn, Ro-Ro 3 mảnh, SPMT 1-1, vá shared-GPU dispose `TransportRigLoader.js`); phủ đủ 35/35 mã ISO (`imdg_rear_door_left_bay2`, `28U1` `topY<=1.24m`), CSC/Tank động (`DynamicDataPlateRenderer.js`) & Bolt Seal `Rod #3` (`<=6mm`). Xanh 6/6 cổng (`114/114` Vitest `639` tests).
- [2026-12-14] **V5.1–V5.3 ĐẠI TU VẬT LÝ XE–MOÓC 6-DOF, GÙ ISO 1161, TEM CONG, ISO 6346 ANATOMY INSPECTOR & KINGPIN BỨT GÃY:** Forged Twistlock `0°↔90°` 4 góc độc lập `FL/FR/RL/RR`; Raycast 5 điểm sóng tôn & uốn cong ISO Tank; `Iso6346Decoder.js` Mod-11 + 16 vùng Giải phẫu tương tác Hover/Callout (`/app/` & `/academy/`) + cửa sau 4 khoang `Bay L1/L2/R1/R2` + 2 vị trí Seal `Rod #3`; Single-World Rapier3D CCD (`substeps=8`, mở tối thiểu `[LOCK-01]` rồi khóa cứng lại) với 5+4 Compound Colliders, Hard Floor Guard (`minY>=-8mm`), Kingpin 0 mm tách khớp, bứt gãy `125 kN` & móp vỏ (`TransportImpactDestruction.js`) + Reset phục hồi 100%.
- [2026-12-14] **V5.0 4 THƯ VIỆN 3D (TEM HÀNG HẢI, 13 STS CAD, 18 ĐẦU KÉO × 32 MOÓC SI):** Nén Meshopt+WebP 63 GLB (`454.4 → 74.2 MB`, `MeshoptDecoder` + LRU cache); gắn Tem/Nhãn chuẩn ISO/IMDG (`/app/` & `/academy/`); ghép Đầu kéo × Rơ-moóc hỗ trợ 3 phương án `Moóc ↔ Đất / Moóc A ↔ B`.
- [2026-12-14] **V4.7 ĐỒNG BỘ VẬT LÝ & TỐI ƯU 60 FPS:** Hoàn tất dầm nhiều tầng `spatial8`/`inline8` (8 nhánh cân bằng), nối

_(Đã tự rút gọn để giữ < 15 KB cho Gemini Web Canvas)_
