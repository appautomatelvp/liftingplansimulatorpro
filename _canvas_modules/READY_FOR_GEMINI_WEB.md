# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-16 16:16 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-16 16:16)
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
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v9.1` — ISO-Datum Physics SSOT trên nền `v9.0`)**
- Định vị 3.0: Nền tảng mô phỏng vật lý 3D giáo dục & tham khảo kỹ thuật **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật `/academy/` miễn phí 100% cho cộng đồng; thương mại hóa ở tầng **B2B Enterprise Custom** (quản lý kho/kiểm định, Custom 3D Asset `/studio/`, PDF Method Statement thương hiệu doanh nghiệp).
- Người dùng: Kỹ sư lập phương án nâng hạ (Appointed Person / Rigging Engineer), cảng biển, vận tải siêu trường siêu trọng & nhà thầu EPC.

## 2. Công nghệ
- Khung: `3d` + `saas` (Three.js r170 + Rapier3D WASM / XPBD + Vite + Firebase Auth/Firestore/AppCheck)
- Hosting: Cloudflare Pages / Vercel | Firebase (`[REDACTED_ACCOUNT]`, Staging: `[REDACTED_ACCOUNT]-staging`) + App Check (`ReCaptchaEnterpriseProvider`)
- Giai đoạn: `PRODUCTION` (chi tiết ở `STATE.md`)

## 3. Cấu trúc tóm tắt (chi tiết ở `auto_memory/MAP.md` & `_SEND_TO_GEMINI/03_CODEBASE_MAP.md`)
- `src/core/` : **VÙNG CÁCH LY KỸ THUẬT (`Physics Quarantine`)** — `physics-world/` (Rapier, Cannon, FixedStepLoop), `standards/`, `EngineeringEngine.js`, `CraneLoadChartEngine.js`. **CẤM import DOM, React hoặc Three.js.**
- `src/graphics/` : Chỉ VẼ 3D (`SceneRenderer.js`, `PBRMaterialFactory.js`, `TransportRigBuilder.js`, `ConcaveGlbSubMeshSplitter.js`).
- `src/rigging/`, `src/sim/`, `src/simulation/` : Vật lý đa vật thể Rapier3D, cáp XPBD, phá hủy xung lực & vòng lặp mô phỏng.
- `src/saas/`, `src/ui/`, `src/app/`, `src/studio/`, `test/`, `e2e/` : Auth/Firestore, UI `/app/`, Xưởng `/studio/` (chunk riêng), kiểm thử Vitest & Playwright.

## 4. Hợp đồng dữ liệu Firestore & LocalStorage (Bất khả xâm phạm)
- **Firestore (`firestore.rules`):** `users/{uid}` (`role`, `tier`, `trialStartedAt`, `trialEndsAt`, `deviceFingerprint`, `status`), `trial_devices/{fpHash}`, `system_config/feature_locks`, `users/{uid}/equipment/{itemId}`, `users/{uid}/liftPlans/{itemId}` (`snapshot` ≤ 48 KB), `users/{uid}/customCargos/{itemId}` (`≤ 48 KB`), `sharedPlans/{shareId}` (`≤ 48 KB`), `users/{uid}/meta/usage` (`DAILY_WRITE_LIMIT = 200`), `system_config/tier_entitlements`, `config/featureFlags`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **LocalStorage:** `safelift_lang`, `safelift_auth_attempts_v1`, `safelift_device_fp_v1`, `safelift_trial_claimed_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.

## 5. Quyết định quan trọng (mới nhất ở trên — lịch sử cũ ở `auto_memory/HISTORY.md`)
- [2026-12-16] **V9.1 ISO-DATUM SSOT XUYÊN SUỐT BAKER ↔ CONTRACT ↔ RUNTIME, KHÔI PHỤC `car` (`bus.obj`) & 100% FLEET-PAIR STATIC AUDIT (`feat/[REDACTED_ACCOUNT]-v9-1-iso-datum-physics`, `LOCK_DIFF = 0`):** (1) Khôi phục `public/assets/models/bus.obj` + `bus.mtl` (đã quét sạch 100% metadata hãng thứ 3), khớp 1:1 `Collider === Mesh` qua `VehicleCargoAssetLoader.js` & `CargoSwitchStateGuard.js` (diệt rò rỉ trạng thái nối tiếp `measuredDeckTopY`, `transportSupportY`, `lowerSlingLength = 0.22m`); (2) Cây thước gốc Container ISO 668/1161 (`scale = 1.000`, sai số tâm gù 6 dòng STS / 3 khung OHF / dầm `<= 2 mm`) làm SSOT thuần SI (`IsoFleetScaleNormalizer.js`, `TransportColliderDimensionsHelper.js`), giải mã tam giác Meshopt `.glb` thật (`decode_glb_vertices_helper.mjs`), gỡ bỏ 100% biến hình/trượt/cắt đỉnh lén lút sau khi nướng trên Mesh (`TransportRigBuilder.js`, `ConcaveGlbSubMeshSplitter.js`), khóa `calibrationHash` ở `physics-contract-gate.mjs` (`106/106` PASS, `0` fallback 1-box); (3) Fleet-Pair Static Audit chuyển từ `117/142` cặp ĐỎ sang **`97/97` cặp hợp lệ (`135/135` kịch bản, đủ `32/32` rơ-moóc) PASS 100%** (`maxCol = 0 mm`, `maxMesh = 0 mm`, `maxSusp = 0 mm`, `maxDrift = 0.7 mm`); (4) Chaos Fuzzer 2 lượt liên tiếp tăng từ `13/24` lên **`21/24` PASS** (`0/24` lệch tất định, toàn bộ `#1, #8, #9, #10, #12, #17, #19, #21` xanh `0` lỗi).
- [2026-12-16] **V9.0 TACTICAL INDUSTRIAL UI & PHA 0.1B/0.2 PHYSICS/PERF GATE (`feat/[REDACTED_ACCOUNT]-v9-0-tactical-ui`, `LOCK_DIFF = 0`):** (1) Design System *Maritime Command & Steel* (`tactical_ui_v9.css`, `tactical_panels_v9.css`, `TabVisualPolishV9.js`), gom `<details>` tinh chỉnh sâu, đồng bộ trang công khai, hiện rõ Ánh sáng Giờ VN 1 chạm (`116/116` Vitest, `16/16` E2E, `test:aaa` 4/4 `0` lỗi); (2) Pha 0.1b nâng cấp `npm run test:physics` (warm-up + trung vị `N=5` + calib `<=1.3`, `p95=2.58ms <= 4.0ms`, tách `test:perf:browser`, guard chặn commit báo cáo FAIL/cũ); (3) Pha 0.2 đối chiếu Chaos Fuzzer HEAD (`13/24` vs `FINAL_V82` `21/24`, tất định `0/24` lệch), bisect xác định 3 mốc gây hồi quy (`17a54fb` v8.6B, `d4ab01f` v8.7.2, `5cb0a15` v8.9 xóa `bus.obj`), đo kép collider↔mesh & dựng Fleet-Pair Static Audit `142` cặp (`117/142` ĐỎ trước khi sửa `src/`); (4) Quy hoạch `auto_memory/_SEND_TO_GEMINI/` xuất gói 5 file chuẩn (`npm run sync:gemini`).
- [2026-12-16] **V8.9 IP & COPYRIGHTED STANDARDS CLEANUP:** Trung tính hóa 100% tiêu chuẩn trả phí (`ASME`, `BTH-1`, `ISO 3874`, `DNV`, `EN`, `OSHA`, `LEEA`, `FEM`, `BS`, `CIRIA`...) qua `NeutralStandardsLabels.js` & `EngineeringDisclaimer.js` (mô phỏng giáo dục & tham khảo cơ học phổ quát, khóa cứng bằng `test/ip_and_trademark_guard.test.js`); giữ nguyên các chuẩn kích thước/ký hiệu container hàng hải (`ISO 668 / 6346 / 1161 / 1496 / CSC / IMDG`).
- [2026-12-16] **V8.8 FULL-VIEWPORT UX, 6-FAMILY STS SHOWCASE, CAI MEP STORY & PAINTED-ON STENCIL (MERGED `main`, TAG `stable-v8.8-fullwidth-ux-stencil-story`, LIVE):** Edge-to-Edge `max-width: none`, Phòng Lab 3D STS `calc(100vh - 110px)` (`>=78%`), 6 ảnh `public/images/sts-thumbs/` mở nhanh ngay màn đầu `/academy/`, câu chuyện 14 năm khu vực cảng nước sâu Cái Mép (0% `CMIT`/`E-E-A-T`/PII), chữ sơn phun 3D trong suốt `BrandDecalHelper.js`.
- [2026-12-15..16] **V8.6 → V8.7.2 BEAT-SYNCED CINEMA DEMO 60 FPS, ISO 1:1 SCALE & GUARD-DRIVEN STS FSM:** Prewarm & Anti-Cull (`60.3–61.4 FPS`), Beat-Grid `100 BPM` (`144s`), Single Transform Authority `StsTransformAuthority.js` + `StsDemoStateMachine.js` (`DEMO-P1..P6=0`), chuẩn hóa bánh tròn `1.05m` (`VehicleWheelNormalizer.js`), trình tự Flippers SOP & khóa liên động chống nhả ngáng trên không.
- [2026-12-15] **V8.3 → V8.5 CHASSIS LANDING 7 PHA, ZERO-OFFSET TWISTLOCK & SMART UI WCAG AA (MERGED `main`):** `ChassisLandingProfile.js` + `StsLandingPinAndSlackController.js`, SSOT `TwistlockAlignmentSolver.js` (`0.00 mm` trên 17 moóc), `ContextualControlConsolidator.js` giảm `39–48%` nút & đạt WCAG AA `>=4.5:1`.
- [2026-12-15] **V8.0 → V8.2 SINGLE-TRUTH RAPIER3D, PHYSICS CONTRACTS SI & CHAOS FUZZER (MERGED `main`, TAG `stable-v8.2-production-truth`):** Kim tự tháp `test/physics_truth/` (`L0–L4` `44/44`), `106/106` Physics Contracts SI, `ProductionColliderBuilder.js`, `AaaUniversalPhysicsOracle.js` (`AAA-U1..U4`), `ConcaveGlbSubMeshSplitter.js`, `DestructibleCrateAssembler.js`, khóa cứng lại `[LOCK-01..06]`.
- [2026-12-03..15] **V3.0 → V7.7 NỀN TẢNG VẬT LÝ, FLEET/ISO/STS 6 DÒNG, SANDBOX 6-DOF & KIT V8.2:** Rapier3D+XPBD (`1/60s`), 35 mã ISO (46 `.glb` v8), 63 `.glb` Meshopt (18 Đầu kéo × 32 Moóc = 142 cặp), 6 dòng STS, 70 Tem hàng hải, `UniversalSocketAndLockGraph.js` (`250 kN`), `AaaSceneRealityWatchdog.js` (`1920×1080`), `/studio/` chunk riêng.

## 6. Quy ước riêng & Điều CẤM
- Đơn vị trong `/src/core/`: chuẩn SI (`m, kg, s, N, rad`); chỉ đổi đơn vị ở UI.
- Three.js: `SRGBColorSpace`, `ACESFilmicToneMapping`, hỗ trợ `QUALITY_TIERS` (`ultra`, `high`, `studio`, `performance`).
- **Pháp lý/IP 3.0 & v8.9:** 0% tên hãng thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...); 0% trích dẫn/tuyên bố tuân thủ tiêu chuẩn trả phí (`ASME`, `BTH-1`, `ISO 3874`, `DNV`, `EN`, `OSHA`, `LEEA`...); giữ disclaimer mô phỏng giáo dục & credit nhạc Aylex miễn phí 100%.
- CẤM gọi thẳng vật lý ngoài `/src/core/physics-world/`; CẤM sửa `[LOCK-01..06]`; CẤM tạo script vá tạm `patch*.js`, `fix*.js`.

---
## PHỤ LỤC B — GU GIAO TIẾP & THIẾT KẾ CỦA FOUNDER
## 1. Vai trò & Cách giao tiếp
- Founder không chuyên lập trình; trả lời tiếng Việt ngắn gọn, trực diện.
- Khi gặp thuật ngữ kỹ thuật, kèm 1 câu ví von đời thường dễ hiểu.

## 2. Gu thiết kế UI/UX mặc định
- Giao diện gọn, hiện đại, mobile-first (nút bấm >= 44px), số liệu thẳng hàng `tabular-nums`.
- Ưa thích 3 phong cách chính: (a) Dashboard thẻ sạch rõ số liệu, (b) Bảng quản lý dễ lọc/tìm nhanh, (c) Không gian 3D/mô phỏng trực quan ít rối chữ.
