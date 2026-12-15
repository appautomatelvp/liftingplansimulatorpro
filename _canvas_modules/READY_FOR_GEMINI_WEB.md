# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-15 09:57 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-15 09:57)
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
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v7.3A`)**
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
- [2026-12-15] **V7.3A KIỂM TOÁN 3D SUB-MESH, KHỚP MA NÍ & TRIỆT TIÊU 100% LỖI THỰC TẾ A/B/C (`0 / 0 / 0`):** Dựng `AaaSubMeshAndJointAuditor.js` (lazy `?aaa_probe=1`, `13.4 kB`) + 3 shard `aaa_reality_matrix_audit.spec.js` (`~40s` Intel Arc `1920×1080`); triệt tiêu `60 → 0` lỗi Nhóm A (`45/45` cặp moóc×container `0mm` xuyên & `0mm` lệch gù, khóa công năng 7 moóc dự án, `laneOffsetZ=5.8m`), `85 → 0` lỗi thép thật Nhóm B (đồng phẳng ma ní `0°` đủ 6 loại dầm, `STS 0mm` nóc, `MasterLink 0mm` Basket), và `10/10` PASS Nhóm C (`park_apply.js` + `persistToState`). Xanh `npm run test:aaa` `4/4` (`25.79s`, `0` vi phạm) & `auto_verify.ps1` `5/5` (`97/97` Vitest `560/560`), `0` chạm `[LOCK-01..06]`.
- [2026-12-15] **V7.2.1 HẠ TẦNG TEST SIÊU TỐC (INTEL ARC GPU + 4 WORKERS + LIVE PROGRESS/ETA @ `1920×1080`):** Mở khóa ANGLE D3D11 bắt thật **`Intel(R) Arc(TM) 130T GPU (16GB)`** trên 4 workers song song (`playwright.config.js`), tách shard AAA (`aaa_watchdog_helpers.js` + `playwright_progress_reporter.mjs` gom 4/4 shard 0 xung đột), thêm Live Progress/ETA non-TTY cho Vitest/Playwright/`auto_verify.ps1`, tinh gọn 13→10 file E2E & vá 2 lỗi UI thật (`FiveTabFlowEnhancer.js`, tooltip EN/VI). Kết quả thực: `test:aaa` **25.62s** (`4/4 PASS`, `0` vi phạm), full 10 file E2E **59.18s** (`30 PASS, 0 FAIL, 5 SKIP`), 97 Vitest **83.32s** (`560/560`), `0` chạm `[LOCK-01..06]`.
- [2026-12-15] **V7.2 HỆ THỐNG DEMO HƯỚNG TẬP TÍNH CẢNG SOP, VẬT LÝ GAME AAA & ĐẠO DIỄN ĐIỆN ẢNH:** Tạo `src/core/demo/EntityTraitRegistry.js` (`207L`) & `PortSopChoreographyCompiler.js` (`203L`, thuần SI 4 nhánh A/B/C/D, giảm `40%` gia tốc chống slosh ISO Tank, bỏ gù moóc cho Bomb Cart/SPMT, pha sự cố `JAMMED_CORNER_RR_RECOVERY` vs `WIND_AND_CABLE_EVENT`); tạo `DemoActuatorInterpolator.js` (`202L`), `DemoMechanicalAudioCues.js` (`156L`, 5 âm CC0), `DemoShotGrammar.js` (`127L`, 6 cỡ cảnh `<=0.22 rad/s`), `TraitDrivenDemoRunner.js` (`225L`) & nối hook mỏng vào `DemoDirector/CameraRig/HudOverlay`; xanh 10 tổ hợp SOP (`v72_*.test.js` `8/8`) + `npm run test:aaa` `4/4 PASS` (`0` vi phạm), `0` chạm `[LOCK-01..06]`.
- [2026-12-15] **V7.1 & V7.1.1 AAA WATCHDOG (1920×1080), TINH GỌN TEST & TRIỆT TIÊU 5 LỖI 3D/VẬT LÝ THẬT:** Dựng `AaaSceneRealityWatchdog.js` + `AaaWatchdogRules.js` (6 Luật AAA, `?aaa_probe=1`, 0% overhead thường), `aaa_mechanics_ground_truth.test.js`, `e2e/aaa_visual_physics_watchdog.spec.js` (`1920×1080`), `npm run test:aaa` và dọn 28 file test cũ (`123 → 96` Vitest, `552/552` PASS); sửa triệt để 5 lỗi thật (`CoGGizmoHelper.js`, `TrailerSuspensionVisualRig.js`, `FullResetHealHelper.js`, `CableArcLengthGuard.js`, `draw_update.js`, `TransportRigBuilder.js`, `TrailerTwistlockVisuals.js`, `SceneRenderer.js`) không nới lỏng ngưỡng → **`npm run test:aaa` 4/4 PASS (0 vi phạm)**, `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V7.0 UNREAL AAA AUTONOMOUS MULTIBODY SANDBOX, ĐỒ THỊ SOCKET ISO 1161 & 50-SEED CHAOS MONTE-CARLO:** Tạo `UniversalSocketAndLockGraph.js` tự bắt/khóa/nhả/đứt `250 kN` ISO 1161 (`<=35mm`, `<=4°`) & Padeye/Shackle cho N vật thể; nâng `PerTrailerContactForceSolver.js` đọc trực tiếp Rapier3D Contact Pairs; mở tối thiểu `[LOCK-01]` (`RiggingMultibodyBridge.js`: Active Anti-Sway, gia tốc tời hữu hạn, `registerDynamicEntity`, `collectBodyContactPairs` rồi khóa cứng lại); tạo `StochasticScenarioEngine.js` (Mulberry32 PRNG 35 ISO + 8 Project + 142 cặp Xe–Moóc + CoG ẩn + kẹt gù + gió/mưa + Black-Box Scorer) & `RandomScenarioSandboxPanel.js`; xanh 50-Seed Chaos Monte-Carlo (`0` xuyên sàn, `0` NaN), `123/123` Vitest (`683` tests), `0` chạm `[LOCK-02..06]`.
- [2026-12-14] **V6.2 GÙ MOÓC XE A/B + 4 GÓC TRÊN MENU & FLOATING DOCK, KHÓA MOÓC 40/45FT, STS HỒI 4 & DEMO HUD:** `TrailerTwistlockQuickBar.js` tách rõ `Gù STS` vs `Gù Moóc Xe A/B` + 4 góc `FL/FR/RL/RR` (`0 px` chồng đè); `isTrailerCompatibleWithCargo` chặn moóc 20ft cho 40/45ft; Demo Hồi 4 tự đấu 4 cáp STS & `HỒI 1..8` trọn khung. `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V6.1 CARGO-CENTRIC STS↔HOOK, NHÚN 3-DOF XE A/B, AUTO-CONTRAST & FULL-WIDTH 16:9:** `UnifiedLiftDatumSolver.js` đồng nhất `targetCargoBottomY` + khóa mở gù STS `0°`; `PerTrailerContactForceSolver.js` 3-DOF cô lập Xe A ≠ Xe B; Auto-Contrast WCAG mặc định Tab 3 & `/app/`; Full-Width 16:9 (`1760px/95vw`) & `0 px` chồng đè dock đáy. `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V6.0 PARABOL 4–5M, HỆ THỐNG TREO NHÚN RƠ-MOÓC, WORKSPACE 16:9 + SMART TOGGLE, TƯƠNG PHẢN 4 NHÓM & SEO/GEO:** Khống chế đỉnh Parabol `[4.0, 5.0] m` + Demo HUD `<= 10 Hz`; hệ treo rơ-moóc bậc 2; Workspace 16:9 + Floating Dock 3 nút Smart Toggle; bảng tương phản 4 nhóm + `Subtle Edges 28°` + `Neutral Studio`; SEO/GEO (`llms.txt`, JSON-LD `@graph` + E-E-A-T Lê Việt Phương CMIT, 0 PII). `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V5.9 TỐI ƯU 60 FPS DIỆT ĐƠ/LAG HỆ STS, GẮN 100% CONTAINER ISO `.glb` v8.0 VÀO TAB 3 & ĐẠI TU DEMO PARABOL + CĂN GÙ THỰC TẾ:** Xóa 3 file thừa v5.7; PBR `256×256/3-oct` Singleton Cache (`<0.01 ms`), Lazy Per-Family Build (`shadowCasters<=69`), Zero-Rebuild `/app/`, Idle Sleep Tab 

_(Đã tự rút gọn để giữ < 15 KB cho Gemini Web Canvas)_
