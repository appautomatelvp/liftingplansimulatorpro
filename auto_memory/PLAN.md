# PLAN — SafeLift3D v9.9.2 (Hiệu chỉnh Độ Xa Chân Trời 420–1760 m, Nước Cảng 3 Tầng Màu & Tương Phản Cầu Cảng–Bầu Trời Chuẩn Ảnh Thật)

STATUS: COMPLETED
BRANCH: feat/safelift3d-natural-quay-cable-bearing-zero-jitter

## Tổng quan 4 Chặng (Checkpointed Execution)
- [x] **Bước 1 (Frustum, Đĩa nền & Biên Sương mù):** Mở rộng `PerspectiveCamera` far `1200 -> 2600`, đĩa nền `460/560 -> 960 m`, `GroundHorizonFade(420, 920)` lũy thừa `1.35`, `PORT_FOG_MIN_NEAR_M = 240` & `PORT_FOG_MIN_FAR_M = 1020` (`SceneBootstrap.js`, `WorldEnvironmentBuilder.js`, `GroundHorizonFade.js`, `TechGridFloor.js`, `PortQuayPbrGroundBuilder.js`).
- [x] **Bước 2 (Vòm trời, Đường cong Sương chân trời & Preset Ánh sáng Cảng):** Mở rộng `HorizonSkyDome` `900 -> 2000 m`, tinh chỉnh preset `industrial_daylight` / `overcast` / `sunset` / `night` + dải `GTA_ATMOSPHERE_BANDS`, nén dải mù chân trời (`hazeCurve` / `upperCurve`) trong `GtaAtmosphericSky.js`, và nâng fog `DemoTimeLapseSky.js` & `EnvironmentManager.js` (`260/1080` & `240/1020`).
- [x] **Bước 3 (Bê tông Cầu cảng, Tường kè & Mặt nước 3 Tầng màu + Vệt Gió):** Sửa `NaturalQuaySurfaceMaps.js` sang bê tông cảng ấm tự nhiên (`#767878`), mở rộng `PortQuayWaterfrontRig.js` (`1920 m`, nước `3600x2200 m`, tương phản gờ/tường kè/mực triều), nâng `MARITIME_WATER_FRAGMENT_SHADER` với bóng đổ kè, 3 tầng màu ngọc lam -> xanh biển -> cô-ban, vệt gió, Fresnel `<= 0.74`, sương 2 tầng `340..1760 m` (`MaritimeWaterAndBollardHelper.js`).
- [x] **Bước 4 (Kiểm chứng 3 Preset Ảnh 1080p, Vitest, Build & E2E):** Cập nhật `test/v991_waterfront_bollards_twin_sts_demo_and_trailer_pitch.test.js` & `e2e/v991_founder_6defects_visual_proof.spec.js`, soi ảnh `01a`, `01b`, `01c`, `04` bằng `read_file`, chạy đủ `architecture:gate`, `ip_and_trademark_guard`, `npx vitest run` (`136/136` files, `723/723` tests), `npm run build`, `npm run check:dist`, Playwright E2E (`1/1`), hoàn tất `auto_done.ps1` + `npm run sync:gemini`.
