# SafeLift3D v6.0 — Quỹ Đạo Parabol 4–5m & Hệ Thống Treo Nhún Rơ-Moóc, Workspace 16:9 + Smart Toggle Buttons, Tương Phản 3D 4 Nhóm & Chiến Lược SEO/GEO (`JSON-LD @graph` + E-E-A-T + `llms.txt`)

- **STATUS:** `DONE` (Hoàn tất 5/5 Pha trên nhánh `draft/safelift3d-v6-0-suspension-16x9-contrast-geo`, xanh 6/6 cổng `auto_verify.ps1` + `120/120` Vitest `670/670` tests + Playwright Chromium 1920×1080 `4/4` `0` lỗi console + `LOCK_DIFF_LINES=0`).
- **Nhánh thực thi:** `draft/safelift3d-v6-0-suspension-16x9-contrast-geo` (tách sạch từ `v5.9` `2a48ccd`, đã nén backup checkpoint `_BACKUPS_LOCAL/*safelift3d-v6-0-suspension-16x9-contrast-geo*.zip`).
- **Ràng buộc bất biến:** **0 chạm tuyệt đối `[LOCK-01..06]`** (`src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`, `src/utils/*`, `src/seo/mini_tools_engine.js`); `src/core/` thuần SI (`m, kg, s, N, rad`, 0 DOM/Three.js); mọi file mới/sửa **`< 250` dòng**; không tạo script vá tạm; **0% thương hiệu hãng thứ 3** & **0 SĐT / 0 email cá nhân**; `shadowCasters < 900`, Zero-Alloc rAF & tiết lưu DOM Demo `<= 10 Hz`; xanh **6/6 cổng** `auto_verify.ps1`.

## Các bước thực thi (5 Pha MVP — mỗi file `< 240` dòng)

- [x] **Pha 1 — Quỹ Đạo Parabol Đồng Nhất 4–5m, Diệt Lag Demo 10 Hz & Hệ Thống Treo Nhún Rơ-Moóc (Chassis Suspension Physics):**
  - Tạo **`src/core/TrailerSuspensionPhysics.js` (`< 210L`, thuần SI, 0 DOM/Three.js):** Bộ giải lò xo–giảm chấn bậc 2 ($m_{\text{eff}}\ddot{y} + c\dot{y} + k(y - y_{\text{eq}}(W)) = 0$, $f_n \approx 1.45\text{ Hz}$, $\zeta \approx 0.28$, 2–3 nhịp nhún tự nhiên): giảm tải đột ngột (nhấc container `30t → 0t`) sàn moóc nảy lên **`+0.05..+0.10 m`**; tăng tải đột ngột (hạ container chạm gù `0t → 30t`) khung sàn lún xuống **`-0.05..-0.10 m`** kèm overshoot nhẹ + pitch theo độ lệch CoG rồi hồi về cân bằng.
  - Tạo **`src/graphics/TrailerSuspensionVisualRig.js` (`< 210L`):** Tự tách mesh bánh/lốp/trục (`wheelsAxlesGroup` giữ bám cứng mặt đường `Y = 0.000 m`) khỏi cụm khung gầm/bolster/gù (`chassisSprungGroup`) trong `.glb` rơ-moóc để khung nhún thật theo `offsetY` + `pitchRad` (đồng bộ cao độ container nằm trên moóc, 0 mm hở gù/xuyên lốp) ở cả thao tác thủ công lẫn Demo 3D.
  - Cập nhật **`DemoCraneMotionProfile.js`**, **`DemoStsAndParabolicRunner.js`**, **`DemoSmoothTransitions.js`**, **`DemoTransportActions.js`**, **`DemoDirector.js`**, **`TransportRigBuilder.js`**, **`TransportMultibodyPhysics.js`** (mọi file `< 245L`):
    - Khống chế cao độ đỉnh tuyệt đối Parabol đồng nhất mọi phương án (STS, Cáp mềm, Dầm): `peakCargoBottomY = clamp(max(yA, yB, obstacleTopY) + 4.3, 4.0, 5.0)` — sửa dứt điểm lỗi STS nâng vống quá cao; Homing & Jiggle `0.30–0.50 m` trước khi sập khít `<= 2 mm`.
    - Zero-Alloc rAF (cache biến nháp module-level) + tiết lưu cập nhật DOM/HUD Demo xuống **`<= 10 Hz`** (`>= 100 ms`).

- [x] **Pha 2 — Tối Ưu Giao Diện Workspace 16:9 & Smart Toggle Buttons (1 Nút 2 Trạng Thái):**
  - Tạo **`src/ui/SmartRiggingDockController.js` (`< 220L`)** & **`src/styles/workspace_16x9_dock.css` (`< 180L`)**; cập nhật `src/sim/ui-layout.js`, `src/sim/session/presets/DrawerAndPanelController.js`, `src/sim/session/modules/StsSuiteControlsUi.js`, `src/sim/session/modules/StsAndBeamModeUi.js`, `src/academy/academy_sts_lab_ui.js`, `src/academy/academy_sts_lab.js`, `src/app/boot.js`:
    - Bố cục Workspace 16:9 gọn thoáng (viewport 3D **`>= 72%`** bề rộng ở `1920×1080` & `1366×768`, `100%` khi thu gọn panel 1 chạm).
    - **Floating Dock cạnh dưới** gọn không che vật thể 3D: Kéo/Hạ, **Smart Toggle Flippers** (`180°` Xanh dương/Xám thép thu gọn ↔ `0°` Vàng/Cam mở dẫn hướng), **Smart Toggle Twistlock** (`0°` Xanh lá mở khóa ↔ `90°` Đỏ đã khóa), **Cycle Khổ Ngáng** (`20ft → 30ft → 40ft → 45ft → 2×20ft`), Demo & nút mở Bảng Màu Tương Phản — đồng bộ cả `/app/` lẫn Tab 3 `/academy/`, giữ nguyên ID cũ không vỡ test hồi quy.

- [x] **Pha 3 — Tối Ưu Thị Giác & Tương Phản Môi Trường 3D (4 Nhóm Màu Độc Lập + Subtle Edges + Neutral Studio):**
  - Tạo **`src/graphics/FleetContrastThemeController.js` (`< 210L`)** & **`src/ui/VisualContrastPopover.js` (`< 180L`)**; cập nhật `src/sim/scene/CadEdgesAndStudioEnv.js`, `src/graphics/EnvironmentManager.js`, `src/graphics/StudioLightingRig.js`, `src/app/boot.js`:
    - Đổi màu tức thì `0 ms` (không rebuild mesh, lưu `localStorage`, 0% tên thương hiệu hãng) cho **4 nhóm độc lập**: (1) Container (qua `ContainerPaintAndContrast.js` WCAG 2.1, bảo vệ Reefer trắng & ISO Tank), (2) Ngáng Spreader / Dầm nâng, (3) Đầu kéo / Rơ-moóc, (4) Cáp / Ma ní / Phụ kiện.
    - Bổ sung chế độ **`subtle_edges`** (`EdgesGeometry` góc `28°`, `opacity: 0.24`, có cache, `0 shadowCaster`) trong `CadEdgesAndStudioEnv.js` & preset **"Neutral High-Contrast Studio"** (`#CBD5E1/#94A3B8` ngày, `#1E293B` tối) giúp vật thể 3D tách khối sắc nét.

- [x] **Pha 4 — Chiến Lược SEO & Định Danh AI/Tìm Kiếm (GEO + JSON-LD `@graph` + E-E-A-T + `llms.txt`):**
  - Tạo **`public/llms.txt`** (chuẩn `llmstxt.org`, 0 SĐT / 0 email cá nhân) và **`src/seo/geo_structured_data.js` (`< 160L`)**.
  - Cập nhật `index.html`, `vi/index.html`, `academy/index.html`, `vi/cam-nang/index.html`, `scripts/generate-sitemap.mjs`, `public/sitemap.xml`:
    - Bổ sung lớp nội dung tĩnh chuẩn ngữ nghĩa (`<section>/<article>` EN/VI) định vị **SafeLift3D (`https://safelift3d.com`)** chuyên sâu Hàng hải & Cảng biển (Below-the-Hook Maritime Physics, Rapier3D+XPBD, 35 mã ISO 668/6346, 6 dòng Ngáng STS, 18×32 đội xe + Twistlock ISO 1161, *Engineering Reference Calculation + Disclaimer*).
    - Bổ sung khối **E-E-A-T "Về Tác giả / About the Author"**: **Lê Việt Phương** — 14 năm kinh nghiệm thực chiến điều hành khai thác cảng container nước sâu tại **CMIT (Cảng Quốc tế Cái Mép)** (**0 SĐT / 0 email cá nhân**).
    - Nhúng Schema.org JSON-LD `@graph` chuẩn gồm đủ 3 thực thể liên kết: **`SoftwareApplication`**, **`Person`** (`#author-le-viet-phuong` + `knowsAbout` cảng biển/STS/ISO) và **`FAQPage`** (4–5 Q&A chuẩn trích dẫn AI Overview).

- [x] **Pha 5 — Kiểm Chứng Định Lượng 6/6 Cổng, E2E 1920×1080 & Đồng Bộ Bộ Nhớ:**
  - Tạo **`test/v60_suspension_16x9_contrast_and_geo.test.js` (`< 240L`)**, cập nhật **`test/seo_assets.test.js`** & **`e2e/v50_fleet_decals_twistlock.spec.js`** (chụp & soi ảnh 1920×1080 cho: Workspace 16:9 `>= 70%` + Floating Dock Smart Toggle + Popover 4 Nhóm màu; Rơ-moóc nhún lên/lún xuống giữ bánh `Y = 0`; Demo Parabol đỉnh `<= 5.0 m`; Trang chủ E-E-A-T Lê Việt Phương + JSON-LD `@graph`).
  - Xanh **6/6 cổng** `./scripts/auto_verify.ps1` + 1080p Playwright (`0` lỗi console), `LOCK_DIFF_LINES=0`, cập nhật `SYSTEM_3D_SPECS_AND_LINKING_SPEC.md`, `STATE.md`, `CONTEXT.md` (`<= 80L`), `PLAN.md` (`DONE`), chạy `./scripts/auto_canvas_blueprint.ps1`, `./scripts/auto_log.ps1`, `./scripts/auto_handoff.ps1`, `./scripts/auto_check.ps1`.

## Bổ sung sau (nếu Founder cần)
- Bổ sung nút lưu/nhập bộ Preset Màu Doanh Nghiệp (Custom Fleet Palette JSON) trong tầng Enterprise.
- Mở rộng biểu đồ dao động giảm chấn thời gian thực (`Suspension Stroke mm` theo thời gian) trong panel Telemetry nâng cao.
