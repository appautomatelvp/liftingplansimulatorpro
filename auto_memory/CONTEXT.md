# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v5.3`)**
- Định vị chiến lược 3.0: Nền tảng mô phỏng vật lý 3D **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật 2D công khai (Miễn phí 100% cho cộng đồng kỹ sư; thương mại hóa ở tầng **B2B Enterprise Custom**: Quản lý kho & kế hoạch kiểm định dụng cụ, Custom 3D Asset, Hồ sơ Method Statement PDF thương hiệu doanh nghiệp).
- Người dùng: Kỹ sư lập phương án làm hàng (Appointed Person / Rigging Engineer), cảng biển, công ty vận tải siêu trường siêu trọng & nhà thầu EPC.

## 2. Công nghệ
- Khung: `3d` + `saas` (Khung 8B + 8A: Three.js r170 + Rapier3D / Cannon Physics + Vite + Firebase Auth/Firestore/AppCheck)
- Hosting: Cloudflare Pages / Vercel | Dữ liệu & Auth: Firebase (`safelift3d`, Staging: `safelift3d-staging`) + App Check (`ReCaptchaEnterpriseProvider`)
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
- [2026-12-14] **V5.3 ĐẠI TU VẬT LÝ AAA ĐA VẬT THỂ XE–MOÓC (SINGLE-WORLD RAPIER3D CCD, TRỌNG LƯỢNG THỰC, KHỚP KINGPIN 0 MM & BỨT GÃY + MÓP HƯ HỎNG):** Trọng lượng thực & CoG chuẩn cho đủ 18 Đầu kéo (`6.5–13.2t`) & 32 Rơ-moóc (`3.8–15.8t`) với 5+4 Compound Colliders chạm bánh `Y=0`; mở khóa tối thiểu `[LOCK-01]` (`substeps=8`, `generic` joint + `setBodyTranslation`) rồi khóa cứng lại; đồng bộ tâm CoG Three.js (`0.000 m` tách khớp, chúi mũi tự nhiên `19–22°`) + Hard Floor Guard (`minY >= -8 mm`, 0 mm chìm sàn); bứt gãy Kingpin quá tải `125 kN`/mỏi treo ngược thả đầu kéo rơi đập sàn có móp lưới thật (`TransportImpactDestruction.js`), tia lửa/bụi/decal nứt/âm thanh CC0 & Reset phục hồi 100% (`< 0.1 mm`); đồng bộ 2 xe `Moóc A↔B` + Panel Ứng suất Kingpin. Xanh 6/6 cổng (`113/113` Vitest `634` tests, Playwright 1080p `5/5`, 4 ảnh nghiệm thu).
- [2026-12-14] **V5.2 CHUẨN HÓA ISO 6346 / IMDG 1:1, KHÓA BỀ MẶT 0 MM BAY & INTERACTIVE ANATOMY INSPECTOR:** Xây dựng `Iso6346Decoder.js` (Mod-11 từng bước trên 35 mã + dư `10→0`, Size/Type, `MGW=Tare+Payload`) & `ContainerAnatomyCatalog.js` (16 vùng chuẩn VI/EN, 0% thương hiệu thứ 3); đại tu cửa sau 4 khoang `Bay L1/L2/R1/R2` đo thực 4 thanh khóa `Rod #1..#4` (`IsoDoorStencilRenderer.js`, ẩn stencil đen cũ); khóa bề mặt 0 mm bay, 2 vị trí Seal `Rod #3` (`#1 Tai cầm`, `#2 Lỗ cam TIR`), ISO Tank né thang `>= 120 mm` có chân giá thép hàn khung & uốn cong trụ `16×4` (`<= 4 mm`), đổi tem IMDG động 4 mặt; tích hợp **Interactive Anatomy Inspector** (Hover 30Hz + Leader Line SVG + ISO Callout chống tràn khung) trên cả `/academy/` & `/app/`. Xanh 6/6 cổng (`test/v52_iso6346_inspector_and_surface_lock.test.js` 4/4, `112/112` Vitest `630` tests, Playwright 1080p `5/5`).
- [2026-12-14] **V5.1 ĐẠI TU VẬT LÝ XE–MOÓC 6-DOF, GÙ TWISTLOCK ISO 1161, TEM ÔM BỀ MẶT CONG & TINH GỌN REPO:** Dựng cụm Forged Twistlock ISO 1161 `0°↔90°` + 4 góc `FL/FR/RL/RR` (0 z-fighting, 0 quả cầu lơ lửng); Raycast 5 điểm bám sóng tôn (`<= 4mm`), uốn cong `16×4` ôm ISO Tank (`<= 5mm`), Bolt Seal/Tag gắn con `Door_Right_Pivot` + Popover VI/EN; Sliding Fifth-Wheel Offset đảm bảo 100% cặp trong ma trận `18×32=576` đạt SAE J701 (`>= 0.65m` thẳng & `>= 0.15m` cua `±45°`); Rapier3D 6-DOF Compound Colliders (`0` chạm `[LOCK-01]`) + khớp Kingpin `SphericalJoint` nhấc bênh moóc & đầu kéo khi quên mở gù (`TWISTLOCK_LOCKED_LIFT_HAZARD`); dọn 69 PNG trùng lặp & siết `.gitignore`. Xanh 6/6 cổng (`test/v51_twistlock_conformal_tractor_physics.test.js` 5/5, `111/111` Vitest, Playwright 1080p `5/5`).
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
