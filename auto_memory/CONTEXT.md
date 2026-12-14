# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v5.8`)**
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
- [2026-12-14] **V5.8 XÓA SẠCH 100% STS CŨ & BỘ 6 DÒNG THIẾT BỊ QC/STS 1:1 TỪ `STS.html`:** Xóa vĩnh viễn 3 file dựng STS cũ (`StsBrommaVisualBuilder.js`, `StsStinisDetailsBuilder.js`, `StsFleetCadLoader.js`), gỡ sạch Headblock/chân gù cũ trong `StsFeetAndHeadblock.js`, gom `StsFleetCatalog.js` & `RiggingMassBreakdown.js` về nguồn chân lý duy nhất `src/core/sts/StsSuiteSpecs.js` (`+ StsForceChainEngine.js`). Tách trọn bộ 12 module đồ họa PBR 4-octave fBm & CAD (`src/graphics/sts/*`, `<240L`/file, 0% thương hiệu hãng, 0 tự nhận `EN 13155`/`ASME B30.20`) cho đủ 6 dòng thiết bị (`Twin SL-TL65 12.2t`, `Single SL-SL41 9.5t`, `Tandem SL-TD100 26.0t+12.5t`, `OHF SL-OHF50 #E66E00`, `Cargo Hook Beam SL-CHB65 4.5t` 2 lỗ càng xuyên thấu + móc đôi Ramshorn, `Headblock SL-HB65 5.5t`). Đồng bộ 100% cả Tab 3 `/academy/` (đủ Force Chain sống, Tandem/Twin Gap, Ramshorn Swivel, Weathering, 7 góc camera, Lazy-Load `0 KB`, sửa grid `0 px` chồng lấn) lẫn `/app/` (gồm Tandem 2 làn container & khóa Ma ní `<=4mm`). `0` chạm `[LOCK-01..06]`, xanh 6/6 cổng (`118/118` Vitest + Build + 1080p E2E).
- [2026-12-14] **V5.7 TÍCH HỢP KÉP `STS.html`, TI BEN 4 ĐỐT 0°↔45°, CLEAR DECK 17 MOÓC & DEMO FULL-TRACK 8 HỒI:** Port lõi `STS.html` vào Tab 3 `/academy/` & `/app/`; Ti Ben thủy lực 4 đốt `0°↔45°` cho `CONTAINER_TIPPER_40FT`; Clear Deck 17 moóc (`MeshPenetrationGuard.js`) & Demo Full-Track 8 Hồi khớp 100% nhạc (`tNorm∈[0,1]`, `slopeDeg===0`). `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V5.6 KHÓA KHÍT 0 MM GÙ XE–CONT, DÁN THÂN TRỤ ISO TANK, 100% NGÁNG STS CAD MỚI & DEMO ĐIỆN ẢNH:** Đo `bolsterCenterLocalX` & dịch tổ hợp theo `cargoAlignOffsetX` khóa 4 gù khít Corner Casting `<=3mm`; diệt trùng `EMPTY LIFT ONLY` (`===1`/bên); xóa `TankPlacardRack` giả, dán tem hông ISO Tank uốn cong `24×8` & chỏm cầu `12×12` lên `Tank_Vessel`; xóa 2 shim chết `OpenTopIsoMesh.js`/`ReeferMachineryMesh.js`.
- [2026-12-14] **V5.5 VÁ 8 ẢNH LỖI HÌNH HỌC/TEM/GÙ & ĐẠI TU DEMO v5.5 (BỎ NỀN DỐC + XE/MOÓC):** Raycast `-Y` khóa gù Twistlock lên mặt thép bolster rơ-moóc (0 gù bay chắn bùn, ẩn gù vàng trùng gốc) + tự ẩn đà kê gỗ khi có moóc; diệt trùng HC `45G1` (`===1`/vách) + đẩy chữ dọc sóng tôn `+4mm`, lề phải Check Digit `Bay R2 >= 56mm`, hộp `IoT` giữa `Bay L1`, Hover né box `>=36px`, vẽ động đủ **4 chữ số UN** trên mọi Bảng UN Cam; ISO Tank `22T6/22T8/42T6` bỏ mảng vuông đen, Tam giác điện `115mm` (`|Z|<=1.219m`); `29P0` xuất CSC Compact `200×100mm` & đáy hàng OOG khít `wood_deck` (`<=2mm`); rút `TransportPhysicsProfile.js` (`239L`) & `DemoSceneActions.js` (`240L`). `0` chạm `[LOCK-01..06]`, xanh 6/6 cổng (`115/115` Vitest `644` tests).
- [2026-12-14] **V5.4 MA TRẬN KHỚP NỐI 4/4 CỔNG, RO-RO 3 MẢNH, 35/35 MÃ ISO & BIỂN CSC ĐỘNG:** Phân vai 18 đầu kéo/adapter/PPU (`17`=`adapter`, `18`=`ppu_module`) & 32 moóc (loại 15 moóc `NON_LIFT_REFERENCE`), kiểm toán 4 cổng chống xuyên lốp-gầm `>=40mm` (`142` cặp chuẩn, Ro-Ro 3 mảnh, SPMT 1-1, vá shared-GPU dispose `TransportRigLoader.js`); phủ đủ 35/35 mã ISO (`imdg_rear_door_left_bay2`, `28U1` `topY<=1.24m`), CSC/Tank động (`DynamicDataPlateRenderer.js`) & Bolt Seal `Rod #3` (`<=6mm`). Xanh 6/6 cổng (`114/114` Vitest `639` tests).
- [2026-12-14] **V5.1–V5.3 ĐẠI TU VẬT LÝ XE–MOÓC 6-DOF, GÙ ISO 1161, TEM CONG, ISO 6346 ANATOMY INSPECTOR & KINGPIN BỨT GÃY:** Forged Twistlock `0°↔90°` 4 góc độc lập `FL/FR/RL/RR`; Raycast 5 điểm sóng tôn & uốn cong ISO Tank; `Iso6346Decoder.js` Mod-11 + 16 vùng Giải phẫu tương tác Hover/Callout (`/app/` & `/academy/`) + cửa sau 4 khoang `Bay L1/L2/R1/R2` + 2 vị trí Seal `Rod #3`; Single-World Rapier3D CCD (`substeps=8`, mở tối thiểu `[LOCK-01]` rồi khóa cứng lại) với 5+4 Compound Colliders, Hard Floor Guard (`minY>=-8mm`), Kingpin 0 mm tách khớp, bứt gãy `125 kN` & móp vỏ (`TransportImpactDestruction.js`) + Reset phục hồi 100%.
- [2026-12-14] **V5.0 4 THƯ VIỆN 3D (TEM HÀNG HẢI, 13 STS CAD, 18 ĐẦU KÉO × 32 MOÓC SI):** Nén Meshopt+WebP 63 GLB (`454.4 → 74.2 MB`, `MeshoptDecoder` + LRU cache); gắn Tem/Nhãn chuẩn ISO/IMDG (`/app/` & `/academy/`); ghép Đầu kéo × Rơ-moóc hỗ trợ 3 phương án `Moóc ↔ Đất / Moóc A ↔ B`.
- [2026-12-14] **V4.7 ĐỒNG BỘ VẬT LÝ & TỐI ƯU 60 FPS:** Hoàn tất dầm nhiều tầng `spatial8`/`inline8` (8 nhánh cân bằng), nối ma sát mưa & Tagline đơn phương vào `normal_hoist` (`NormalHoistPhysicsSync.js`), giảm còn `468` `shadowCasters` (`< 1200`) + Zero-Alloc `contactLocals`, lọc `.gitignore` khỏi `MAP.md` & xanh 6/6 cổng (`109/109` Vitest `616` tests + E2E).
- [2026-12-07] **NÂNG CẤP BỘ KIT TỰ KIỂM CHỨNG & TRÍ NHỚ (`V7.3`):** `auto_map.ps1` bỏ trần 500 file & đọc `[LOCKED]` từ `STATE.md`; `auto_check.ps1` thêm 3 cổng (rule `<= 24 KB`, `CONTEXT <= 80 dòng & 12 KB`, khóa `[LOCKED]` trên `git diff`); thêm `auto_verify.ps1` chạy chuỗi 6 cổng tự kiểm chứng & sửa lỗi (tối đa 3 lượt); xuất đối chiếu tại `docs/AI_START_KIT_PRO_UPGRADE_AUDIT.md`.
- [2026-12-05] **V4.6.1 PRODUCTION & ĐỒNG BỘ RULE:** Bổ sung tick điều khoản `false`, tự xóa tài khoản/dữ liệu, `VITE_APP_ENV=production`; chống cắt 24 KB (`AGENTS.md <= 18 KB` + `GEMINI.md` pointer + `always_on` cho `.agents/rules/safelift3d_v4_*.md`), đồng bộ `.cursor/rules/auto_kit.mdc`, khóa cứng lại `[LOCK-01..06]`, xóa code/tài liệu chết.
- [2026-12-05] **V4.6 GIAO DIỆN 6 TAB & `/studio/` KÉO THẢ:** Khôi phục 6 Tab (3×2) đúng trình tự truyền lực (`1..6`), Tab 3 có 13 SVG kỹ thuật 2 cột (`RiggingEquipmentSvg.js`), `/studio/` 3 bước kéo thả điểm nâng 3D 0mm + ánh sáng `RoomEnvironment` CAD sáng `#E5E9EF`.
- [2026-12-05] **V4.0–V4.5 ĐẠI TU 3 PHA (1 REPO):** Pha 1 đồng bộ popup Split-Pane `<= 840px` không che 3D; Pha 2 tách chunk `/studio/` + chuẩn Lego `model.glb + manifest.json` (Port Protocol); Pha 3 GPU Adaptive 3A (`High` 60 FPS iGPU / `Ultra` `EffectComposer`), ma sát khô/ướt, giảm bền $D/d$, móp/gãy thật qua Rapier3D+XPBD, âm thanh CC0, giữ luật PDF Free có watermark `SafeLift3D Community` (4A).
- [2026-12-03..04] **V3.0–V3.4 & LÕI VẬT LÝ (WAVE 1–9):** Hợp nhất Rapier3D + XPBD (`1/60`), 10 Họ · 35 Mã ISO · 46 `.glb`, Khung OHF (`+2.0m`), Cẩm nang `/academy/`, Below-the-Hook Mastery, 0% thương hiệu thứ 3, tách Strangler Fig `<250` dòng.

## 6. Quy ước riêng & Điều CẤM của app này
- Đơn vị tính toán trong `/src/core/`: chuẩn SI (mét, kg, giây, Newton); chỉ đổi đơn vị ở tầng hiển thị UI.
- Three.js: `SRGBColorSpace`, `ACESFilmicToneMapping`, hỗ trợ `QUALITY_TIERS` (`ultra`, `high`, `studio`, `performance`).
- **CẤM vi phạm Pháp lý/IP 3.0:** CẤM dùng tên thương hiệu bên thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...); CẤM tuyên bố *"Compliant with ASME/DNV/EN"* (phải gắn *Reference Calculation + Disclaimer*); CẤM khóa tính năng dùng nhạc miễn phí Aylex sau gói trả phí.
- CẤM gọi thẳng thư viện vật lý bên ngoài `/src/core/physics-world/`; CẤM tạo script vá tạm `patch*.js`, `fix*.js`.
