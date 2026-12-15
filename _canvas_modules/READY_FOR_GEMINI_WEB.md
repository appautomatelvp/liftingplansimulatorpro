# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-15 23:39 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-15 23:39)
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
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v8.6`)**
- Định vị 3.0: Nền tảng mô phỏng vật lý 3D **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật `/academy/` miễn phí 100% cho cộng đồng; thương mại hóa ở tầng **B2B Enterprise Custom** (quản lý kho/kiểm định, Custom 3D Asset, PDF Method Statement thương hiệu doanh nghiệp).
- Người dùng: Kỹ sư lập phương án nâng hạ (Appointed Person / Rigging Engineer), cảng biển, vận tải siêu trường siêu trọng & nhà thầu EPC.

## 2. Công nghệ
- Khung: `3d` + `saas` (Three.js r170 + Rapier3D WASM / XPBD + Vite + Firebase Auth/Firestore/AppCheck)
- Hosting: Cloudflare Pages / Vercel | Firebase (`[REDACTED_ACCOUNT]`, Staging: `[REDACTED_ACCOUNT]-staging`) + App Check (`ReCaptchaEnterpriseProvider`)
- Giai đoạn: `PRODUCTION` (chi tiết ở `STATE.md`)

## 3. Cấu trúc tóm tắt (chi tiết ở `auto_memory/MAP.md`)
- `src/core/` : **VÙNG CÁCH LY KỸ THUẬT (`Physics Quarantine`)** — `physics-world/` (Rapier, Cannon, FixedStepLoop), `standards/`, `EngineeringEngine.js`, `CraneLoadChartEngine.js`. **CẤM import DOM, React hoặc Three.js.**
- `src/graphics/` : Chỉ VẼ 3D (`SceneRenderer.js`, `PBRMaterialFactory.js`, `TransportRigBuilder.js`, `ConcaveGlbSubMeshSplitter.js`).
- `src/rigging/`, `src/sim/`, `src/simulation/` : Vật lý đa vật thể Rapier3D, cáp XPBD, phá hủy xung lực & vòng lặp mô phỏng.
- `src/saas/`, `src/ui/`, `src/app/`, `src/studio/`, `test/`, `e2e/` : Auth/Firestore, UI `/app/`, Xưởng `/studio/` (chunk riêng), kiểm thử Vitest & Playwright.

## 4. Hợp đồng dữ liệu Firestore & LocalStorage (Bất khả xâm phạm)
- **Firestore (`firestore.rules`):** `users/{uid}` (`role`, `tier`, `trialStartedAt`, `trialEndsAt`, `deviceFingerprint`, `status`), `trial_devices/{fpHash}`, `system_config/feature_locks`, `users/{uid}/equipment/{itemId}`, `users/{uid}/liftPlans/{itemId}` (`snapshot` ≤ 48 KB), `users/{uid}/meta/usage` (`DAILY_WRITE_LIMIT = 200`), `config/featureFlags`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **LocalStorage:** `safelift_lang`, `safelift_auth_attempts_v1`, `safelift_device_fp_v1`, `safelift_trial_claimed_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.

## 5. Quyết định quan trọng (mới nhất ở trên — lịch sử cũ ở `auto_memory/HISTORY.md`)
- [2026-12-15] **V8.7 BEAT-GRID MASTER COVERAGE & ZERO-CLIP CINEMATOGRAPHY (`feat/[REDACTED_ACCOUNT]-v8-6-beat-synced-cinema-demo`, CHỜ FOUNDER DUYỆT 12 ẢNH `artifacts/v86_demo_audit/`):** Đo trực tiếp waveform 5ms của `safelift-demo-theme.mp3` (`144.005s`, `100.0 BPM`, `beatOffset=0.045s`, `60` bar 4/4, 8 Hồi chuẩn `INTRO→OUTRO`) → dựng 2 lõi thuần SI `DemoBeatGridSpec.js` (`156L`, Pre-Roll đón đầu quán tính cơ học `0.20–1.20s`) & `DemoMasterEnvelopeSolver.js` (`168L`, Master Wide 1.32× bao trọn 100% 8 đỉnh sàn→móc/xe + Telephoto Insert `FOV 24–30°` luôn cách vỏ sắt `>=1.8m`); nâng `DemoBeatCinemaDirector.js` (`218L`) thành **Single Camera Authority** (80/20 Wide/Insert, Hard Cut đúng phách `<=45ms`, Section-Scoped Mouse Override), `DemoSmartOverlayScheduler.js` (`152L`, Show-One Clear-One TTL `2.2–3.5s`, 0% Overlay Hồi 7–8) & Pre-Roll `PortSopChoreographyCompiler.js` (`227L`). Kiểm định 4 tổ hợp thực chiến `1920×1080` `--workers=1`: `60.3–61.4 FPS`, `DPR=1.0`, `culled=0`, 8 đỉnh NDC thật `maxX<=0.57 / maxY<=0.75 <= 0.92`, Telephoto `FOV=26°` cách vỏ `1.80m`, Beat error `<=45ms`, `test:physics` `44/44` (`p95=3.24ms`), `test:aaa` `4/4` (`0` vi phạm), `auto_verify.ps1` `6/6` (`114/114` Vitest), `LOCK_DIFF=0`.
- [2026-12-15] **V8.6B ĐỒNG BỘ ISO 1161, BẢO VỆ KHỐI ĐẦU KÉO/STS & GIẢM XÓC MOÓC 3-DOF LIVE (`feat/[REDACTED_ACCOUNT]-v8-6-beat-synced-cinema-demo`, CHỜ FOUNDER DUYỆT):** (1) Sửa `ConcaveGlbSubMeshSplitter.enforceTractorRearUnderClearance` không đè bẹp lốp/cầu sau `low_r` (`tractorRearMaxY=1.33m`); (2) Sửa `hoist_contacts.disposeBeamGroups` giữ nguyên GPU VBO `stsSuiteHandle.group` qua nhiều lượt rebuild (`417` mesh STS nguyên khối, `0` rỗng); (3) Chuẩn hóa tâm hốc gù đo từ GLB (`MEASURED_GLB_BOLSTER_CENTER_Z` cho `FLATBED_STD_40FT=-0.0513`, `SKELETON_40FT=-0.0416`, `GOOSENECK_40FT=-0.0416`, `EXTENDABLE_COMBI=-0.0516`, `SKELETON_20FT=-0.5944`), sửa `FLATBED_STD_40FT clearDeckMaxZ=6.16` (0mm thò đuôi) & mở đủ **8 gù ISO 1161** cho Twin-Lift `2×20ft` (khóa `2x20ft_cell` 76mm trên moóc, khớp 0mm với STS + container); (4) Kích hoạt giảm xóc 3-DOF sống (`stepFleetSuspensions` chạy 60 Hz ở cả `normal_hoist` & `dynamic_event` với `deckGapY` thực + khóa chống cấn lốp đầu kéo tại mâm kéo Fifth-Wheel: nhún `-4.8 cm`, hồi `+4.8 cm`, chúi mũi `-0.0137 rad`, bánh `Y=0.000m`). Xanh `113/113` Vitest (`630/630`), `test:physics` (`44/44`, `p95=3.407ms`), `test:aaa` (`4/4`, `0` vi phạm), `v84/v85/v86/v86b` E2E, `auto_verify.ps1` (`6/6`), `LOCK_DIFF=0`.
- [2026-12-15] **V8.6 ZERO-LAG BEAT-SYNCED ADAPTIVE CINEMA DEMO (`feat/[REDACTED_ACCOUNT]-v8-6-beat-synced-cinema-demo`, CHỜ FOUNDER DUYỆT TRƯỚC KHI MERGE `main`):** Xây 3 module `<200L`: `DemoPrewarmAndAntiCull.js` (`193L`, pre-compile shader 1 lần, `frustumCulled=false` toàn bộ STS/Xe/Cáp, khóa nét DPR `[1.0..1.25]` + `bloom>=0.92` + `near=0.25/far=650` + O(1) BoundingSphere 0 `setFromObject` 60 Hz), `DemoSmartOverlayScheduler.js` (`128L`, đóng mọi popover v8.5, Show-Then-Hide 1 lớp TTL `2.5–4.0s`, sạch 100% lúc hạ 7 pha, phục hồi đúng ngữ cảnh `v8.5` khi `Esc`), `DemoBeatCinemaDirector.js` (`173L`, thích ứng mọi tổ hợp random, cắt cảnh khớp phách Beat giữ `>=2.8s`, Frustum-Fit `1.28×` chống cắt cụt). Đồng thời triệt tiêu nút thắt CPU `CableDynamicsXPBD._projectSelfCollision` (zero-alloc) & xen kẽ cập nhật `>=6` sợi xích trong Demo → nâng H-Beam+Pipe từ `11→60.4 FPS` & Truck+STS `60.3 FPS` (`maxFrameMs=16.8ms`, `DPR=1.0`, `culled=0`), xanh `test:physics` (`44/44`, `p95=2.956ms`), `test:aaa` (`4/4`, `0` vi phạm), `v84/v85/v86` E2E, `auto_verify.ps1` (`6/6`, `112/112` Vitest), `LOCK_DIFF=0`.
- [2026-12-15] **V8.5 SMART UI CONSOLIDATION & WCAG AA CONTRAST (ĐÃ MERGE `main`, TAG `stable-v8.5-smart-ui`):** Quy hoạch 3 vùng UI (`ContextualControlConsolidator.js`, `ui_design_tokens_v85.css`, `UI_CONTROL_INVENTORY_V85.md`), giảm `39–48%` số nút hiển thị đồng thời (`0px` chênh chiều cao 32/28px, `0px` chồng lấn dock, `0` lỗi tương phản WCAG AA `>=4.5:1` trên cả Dark Studio & Light CAD, tự ẩn dock khi không có STS/Moóc/FlatRack).
- [2026-12-15] **V8.4 ZERO-OFFSET TRAILER TWISTLOCK & CORNER CASTING ALIGNMENT (ĐÃ MERGE `main` @ `cda1ec3`, TAG `stable-v8.4-twistlock-zero-offset`, LIVE `[REDACTED_ACCOUNT].com`):** SSOT `TwistlockAlignmentSolver.js` (`0.00 mm` ngang/dọc), ẩn 100% gù tĩnh trên 17 `.glb` rơ-moóc.
- [2026-12-15] **V8.3 REALISTIC CHASSIS LANDING & SPREADER INTERACTION (ĐÃ MERGE `main` @ `21060ad`, TAG `stable-v8.3-chassis-landing`, LIVE `[REDACTED_ACCOUNT].com`):** Phân tách 4 pha hạ bãi đất vs 7 pha hạ rơ-moóc xương (`ChassisLandingProfile.js` `208L`, trễ 2-DOF `0.10–0.14 s`, Over-Travel Slack-Off `-4.6 cm`, 4 Landing Pins LED Vàng `9.5–12.2 t`, ăn rơ `+2.5 cm`, nhún 2 giai đoạn + hồi dương `+1.0–1.5 cm` bánh `Y=0`), chạy cả thao tác tay `/app/` (`StsLandingPinAndSlackController.js`), góc máy `CHASSIS_BOLSTER_SIGHTLINE` + 2 âm thanh CC0 (`steel_bolster_graze`, `landing_pin_seat`).
- [2026-12-15] **V8.2 PRODUCTION-TRUTH BRIDGE (ĐÃ MERGE `main` @ `86e7f00`, TAG `stable-v8.2-production-truth`, LIVE `[REDACTED_ACCOUNT].com`):** Kiểm toán trung thực (`0%` sửa ngưỡng, `LOCK_DIFF_FILES = 0`), Determinism trình duyệt `0/24` lệch, SSOT `ProductionColliderBuilder.js` (`106/106` asset), Đo kép `14/14` U1=`0.0mm`, Oracle U3 Loại B + Mutation Test (`3/3`), Heavy Benchmark (`p95=3.35ms`, `52.2 FPS`), Ablation `-87L`, Sealed Holdout `18/24 PASS`, Regression `21/24 PASS`.
- [2026-12-15] **V8.1 PHYSICS TRUTH & SELF-VERIFYING PIPELINE (`feat/[REDACTED_ACCOUNT]-v8-1-physics-truth`):** Chẩn đoán gốc (`PHYSICS_ROOT_CAUSE_V81.md`) → Kim tự tháp Headless Node `test/physics_truth/` (`L0–L4`, `39/39 PASS`) → Mở khóa có kiểm soát `[LOCK-01]` (Contact Manifold th

_(Đã tự rút gọn để giữ < 15 KB cho Gemini Web Canvas)_
