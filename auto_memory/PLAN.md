# KẾ HOẠCH TỔNG THỂ SAFELIFT3D 3.0 (MASTER ROADMAP — 5 GIAI ĐOẠN)
> **Trạng thái:** `DONE (HOÀN TẤT 5/5 GIAI ĐOẠN — 100% MASTER CHARTER)` *(Giai đoạn 5 đã xong trên nhánh nháp `draft/safelift3d-3-0-phase5-dual-hook-143004122026`, sẵn sàng chốt về `main` khi Founder đồng ý)*
> **Nhánh làm việc:** `draft/safelift3d-3-0-master-plan-094404122026` *(Đã backup tại `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-094404122026 (test - safelift3d-3-0-master-plan).zip`)*
> **Tài liệu gốc:** Chỉ đạo Chiến lược `SAFELIFT3D 3.0 MASTER CHARTER` của Founder (04/12/2026).
> **Nguyên tắc kiến trúc cứng:** Giữ nguyên `Physics Quarantine` (`src/core/` thuần SI, 0 DOM/Three.js); mọi file mới/sửa `<= 250` dòng (dòng 1 có `// @purpose:`); với file cũ `> 300` dòng chỉ rút gọn bớt code thừa hoặc gắn hook mỏng `<= 15` dòng; giữ 100% Zero-Rebuild 60 FPS.

---

## 1. MỤC TIÊU CHIẾN LƯỢC & 3 GÓC NHÌN ĐỊNH HƯỚNG
Chuyển đổi toàn diện **SafeLift3D** sang phiên bản **3.0** đứng vững trên 3 góc nhìn:
1. **Chuyên gia Làm hàng Cảng biển & Kỹ sư Nâng hạ (Below-the-Hook Appointed Person):** Tập trung 100% từ **móc cẩu trở xuống** (nơi kỹ sư thực sự thiết kế mỗi ngày), gỡ bỏ xe cẩu 3D & bảng tải hãng cẩu để thay bằng **Biên Móc Cẩu Tham Khảo (`Hook Reference Envelope`: `Hook SWL`, `Max Headroom`, `DAF`, `Hook Tare`)**, chuẩn hóa cơ khí kho dụng cụ, kiểu buộc *Bridle / Choker / Basket*, hành trình **A → B**, xoay hướng và dây mồi **Tagline**.
2. **Kiến trúc sư 3D Physics & SaaS:** Cô lập lõi tính toán SI, không làm gãy dữ liệu phương án cũ (Backward-Compatible 100%), gỡ bỏ rào cản Trial 24h để mở miễn phí cho cộng đồng và chuyển trọng tâm doanh thu sang **B2B Enterprise Custom** (Kho dụng cụ & Hạn kiểm định doanh nghiệp, Custom 3D Asset, Method Statement PDF thương hiệu riêng).
3. **Người Gác Cổng Pháp Lý & Bản Quyền (IP & Legal Guardian):**
   - **0% Thương hiệu bên thứ 3:** Xóa sạch tên hãng (`Liebherr`, `LTM 1200`, `LR 1300`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...) trên toàn bộ giao diện, mô hình, danh mục và báo cáo.
   - **0% Sao chép Tiêu chuẩn Độc quyền:** Gỡ bỏ mọi tuyên bố *"Compliant with ASME / DNV / EN / ISO..."*; chỉ dùng công thức cơ học vật lý phổ quát kèm nhãn **"Tính toán tham chiếu nguyên lý cơ học kỹ thuật (Engineering Mechanics Reference Calculation)"** và **Tuyên bố Miễn trừ Trách nhiệm Kỹ thuật (Engineering Disclaimer)** trên UI & mọi bản PDF.
   - **100% Tuân thủ Âm nhạc Demo:** Ghi rõ nguồn **`"Freaky" — Aylex (freetouse.com)`** trên thanh Demo HUD & Credits; giữ Demo miễn phí 100% cho cộng đồng; bổ sung chế độ **Tắt nhạc / Âm thanh Công nghiệp Tổng hợp Web Audio (CC0)** cho gói Enterprise.

---

## 2. KIỂM TOÁN FILE `[LOCKED]` CẦN XIN PHÉP FOUNDER MỞ KHÓA CÓ KIỂM SOÁT

Qua quét thực tế toàn bộ `500` file trong dự án, có các file đang thuộc danh sách `[LOCKED]` (`STATE.md` mục 3) liên quan trực tiếp đến rủi ro thương hiệu / nhãn tiêu chuẩn:

| Giai đoạn cần mở | Mã khóa & File cụ thể | Lý do bắt buộc cần chạm | Phạm vi sửa cam kết (An toàn 100%) |
| :--- | :--- | :--- | :--- |
| **Giai đoạn 1** *(Cần duyệt ngay)* | **`[LOCK-02]`** `src/core/standards/hardware.js`, `RiggingRuleEngine.js`, `belowTheHook.js`, `slingAngle.js`, `wireRope.js`, `chain.js`, `syntheticSling.js` | Đang chứa chuỗi văn bản thương hiệu (`Crosby`) và mã tên tổ chức tiêu chuẩn (`ASME B30.9`, `ASME B30.26`, `EN 1492-1`, `EN 818-4`) xuất ra UI & PDF. | **CHỈ đổi chuỗi tên/nhãn mô tả** sang thuật ngữ cơ học trung tính (*"Forged Alloy Bow Shackle"*, *"Trigonometric Load Factor Reference"*). **GIỮ NGUYÊN 100% công thức toán học & số liệu kiểm thử Golden Test.** |
| **Giai đoạn 1** *(Cần duyệt ngay)* | **`[LOCK-03]`** `src/core/CraneLoadChartEngine.js` | Đang chứa trực tiếp tên & bảng tải của `Liebherr LTM 1200-5.1`, `Liebherr LR 1300`, `Kato KR-500`. | Ngắt hoàn toàn khỏi runtime chính (thay bằng file mới `src/core/HookEnvelopeEngine.js`) **VÀ** trung tính hóa toàn bộ tên hãng/chuỗi mô tả bên trong `CraneLoadChartEngine.js` để mã nguồn không còn tên thương hiệu độc quyền. |
| **Giai đoạn 1 & 2** *(Cần duyệt ngay)* | **`[LOCK-06]`** `src/seo/mini_tools_engine.js` *(đánh dấu 🔒 trong `MAP.md`)* | Đang gắn nhãn `ASME B30.9` và tính `Crane Outrigger Ground Pressure`. | Trung tính hóa nhãn thành *"Reference Calculation"* + chuyển công cụ tính chân chống cẩu sang **Áp lực Đè Sàn/Đà Kê Dưới Kiện Hàng & Chiều Cao Dưới Móc (Headroom)**. *(Hai file bảo mật `firestoreSanitize.js` & `localDataStore.js` **TUYỆT ĐỐI KHÔNG ĐỤNG**).* |
| **Giai đoạn 3** *(Xin phép sau khi xong GĐ 1-2)* | **`[LOCK-04]`** `firestore.rules` | Mở thêm quyền cho Kho dụng cụ & Lịch kiểm định cấp Doanh nghiệp (`orgs/{orgId}/equipment/*`). | Chưa đụng ở Giai đoạn 1 & 2. |
| **Giai đoạn 5** *(Xin phép sau khi xong GĐ 1-4)* | **`[LOCK-01]`** `src/core/physics-world/RiggingMultibodyBridge.js` | Thêm thân móc thứ 2 (`hook_block_2`) cho chế độ nâng phối hợp 2 móc (Tandem / Upending). | Chưa đụng ở Giai đoạn 1 → 4. **`[LOCK-05]` (`manifest.js` & 6 shims) KHÔNG ĐỤNG xuyên suốt cả 5 giai đoạn.** |

---

## 3. GIẢ ĐỊNH KỸ THUẬT & BIỆN PHÁP CHỐNG RỦI RO
- **Tương thích ngược dữ liệu cũ (Backward-Compatible Migration):**
  - Các phương án đã lưu trước đây có `preset: "liebherr_studio"`, `beamType: "modulift_spreader"`, `hwType: "crosby_shackle_17t"` hoặc `craneType: "mobile_telescopic"` sẽ được tự động ánh xạ êm sang mã trung tính mới (`industrial_daylight`, `spreader`, `bow_shackle`, `hook_only`) thông qua hàm chuẩn hóa `normalizeLegacyNeutralIds(snapshot)` — **0 lỗi crash phương án cũ của khách**.
- **Rủi ro vọt quá 250 dòng/file:**
  - Mọi logic mới đều viết thành module độc lập `<= 220` dòng (`HookEnvelopeEngine.js`, `EngineeringDisclaimer.js`, `NeutralBrandAliases.js`, `Cc0IndustrialAudio.js`...), các file lớn cũ (`app/index.html`, `telemetry.js`, `compliance.js`) sẽ **giảm số dòng** nhờ dọn bỏ khối giao diện Cần cẩu 3D & Bảng tải LMI.

---

## 4. MVP LÀM NGAY — GIAI ĐOẠN 1: PHÁP LÝ/BẢN QUYỀN, TINH GỌN BELOW-THE-HOOK & MỞ MIỄN PHÍ CỘNG ĐỒNG (8/8 BƯỚC HOÀN TẤT ✅)

- [x] **Bước 1.1:** Tạo `src/core/EngineeringDisclaimer.js`, `src/core/NeutralBrandAliases.js`, `src/core/HookEnvelopeEngine.js` & export qua `src/core/index.js`.
- [x] **Bước 1.2:** Trung tính hóa chuỗi tên hãng & tiêu chuẩn trong `[LOCK-02]` `src/core/standards/*`, `[LOCK-03]` `CraneLoadChartEngine.js`, `AssetManager.js`, `AssetSpecs.js`, `RiggingDictionary.js`, `equipment.json` (100% giữ nguyên công thức toán học).
- [x] **Bước 1.3:** Tạo `src/ui/HookEnvelopeUiController.js`, gắn `initHookEnvelopeBridge()` ở `src/app/boot.js`, cập nhật `state.js` & rút gọn `telemetry.js` (-153 dòng) ngắt bảng tải cẩu/chân chống khỏi runtime chính.
- [x] **Bước 1.4:** Đổi Tab 5 sang **`🪝 5. Biên móc`** (`Hook Reference Envelope`), gỡ khối Outrigger ở Tab 6, ẩn mục xe cẩu trong Thư viện 3D, trung tính hóa nhãn mesh/BOM (`app/index.html`, `DrawerAndPanelController.js`, `RiggingBomUiRenderer.js`, `ReeferMachineryMesh.js`).
- [x] **Bước 1.5:** Đổi preset ánh sáng chính sang `'industrial_daylight'` (giữ alias ngược `'liebherr_studio'`), gắn Engineering Disclaimer + xóa nhãn ASME/DNV & watermark đỏ trong `RiskAssessmentReport.js`, `LiftPlanModel.js`, `compliance.js`, `branding.js`, `UiDictPhysicsControls.js`, `HoistTrialAndResetBinder.js`.
- [x] **Bước 1.6:** Tạo `src/ui/demo/Cc0IndustrialAudio.js` (âm thanh công nghiệp 100% CC0 cho Enterprise), hiển thị trang trọng `🎵 "Freaky" — Aylex (freetouse.com)` + nút đổi chế độ `Nhạc Aylex / CC0 / Tắt` trên `DemoHudOverlay.js` & `DemoDirector.js`.
- [x] **Bước 1.7:** Mở miễn phí toàn bộ lõi 3D cộng đồng trong `tier_entitlements.js` + định nghĩa 3 khóa B2B Enterprise (`b2bWarehouseInspection`, `b2bCustom3dAssets`, `b2bBrandedMethodStatementPdf`), tắt banner đếm ngược Trial 24h & watermark đỏ màn hình 3D trong `session.js`.
- [x] **Bước 1.8:** Cập nhật `[LOCK-06]` `mini_tools_engine.js`, `sample_gallery_data.js` và toàn bộ 12 trang SEO tĩnh (`index.html`, `vi/index.html`, `gallery/`, `tools/`, `vi/cong-cu/`), tạo `test/hook_envelope_engine.test.js` & `test/ip_and_trademark_guard.test.js` — 99/99 Vitest (`571/571`), `architecture:gate`, `vite build`, `check:dist` & kiểm thử trực quan 3D 5/5 xanh 100%.

*(Toàn bộ 3 cụm `[LOCK-02]`, `[LOCK-03]`, `[LOCK-06]` đã được KHÓA LẠI nguyên trạng trong `STATE.md`.)*

---

## 5. BỔ SUNG SAU — LỘ TRÌNH GIAI ĐOẠN 2 → GIAI ĐOẠN 5 (THỰC HIỆN LẦN LƯỢT SAU KHI CHỐT GIAI ĐOẠN 1)

### GIAI ĐOẠN 2: CẨM NANG HỌC THUẬT 2D CÔNG KHAI SONG NGỮ (`Public 2D Knowledge Hub` — HOÀN TẤT ✅)
- [x] **Kho dữ liệu học thuật 2D song ngữ VI/EN (`<= 210` dòng/file):** `src/academy/gear_anatomy_data.js` (10 dụng cụ Dưới Móc Cẩu + kiểm định loại bỏ), `src/academy/cargo_standards_data.js` (8 nhóm Container & Hàng Dự Án + đà kê), `src/academy/glossary_data.js` (12 thuật ngữ trực quan + công thức cơ học phổ quát).
- [x] **Bộ sơ đồ vector SVG tự vẽ 100% sạch bản quyền:** `src/academy/academy_svg_diagrams.js` (16 sơ đồ kỹ thuật chuẩn bản vẽ).
- [x] **Giao diện tương tác, tìm kiếm tức thì & cầu nối 1 chạm vào Xưởng 3D:** `src/academy/academy_renderer.js`, `src/academy/academy.css`, `academy/index.html` (EN), `vi/cam-nang/index.html` (VI), đăng ký `vite.config.js` & `public/sitemap.xml` (14 URL), gắn điều hướng nổi bật ở trang chủ & thư viện mẫu.
- [x] **Kiểm thử tự động & thực tế:** `test/academy_2d_hub.test.js` + `seo_assets.test.js` + `ip_and_trademark_guard.test.js` (19/19 xanh), `vite build` (15 trang), `check:dist` & kiểm thử trình duyệt 5/5 (0 lỗi console).

### GIAI ĐOẠN 3: KHO DỤNG CỤ 3D CƠ KHÍ THỰC CHIẾN, KIỂU BUỘC CHUYÊN GIA & TẦNG B2B ENTERPRISE (HOÀN TẤT ✅ — 0 chạm `[LOCKED]`)
- [x] **Lõi cơ học Kiểu buộc, Pa-lăng chỉnh CoG & 6 Bài mẫu Chuyên gia:** `src/core/HitchAndPlaybookEngine.js` (Direct/Choker với giảm tải góc thắt `<120°`/Basket + cảnh báo đệm góc cáp vải, tính rút chỉnh nhánh cáp bằng Pa-lăng xích/Tăng đơ cho kiện lệch CoG, và 6 Expert Playbooks chuẩn cảng biển).
- [x] **Giao diện thực chiến trong Xưởng 3D (Tab 4):** `src/ui/HitchAndPlaybookUiController.js` gắn qua 1 dòng `#hitch-playbook-mount` ở `app/index.html` & `src/app/boot.js` (chuyển Direct/Choker/Basket, bật/tắt Miếng lót góc, bấm Pa-lăng cân CoG 1 chạm & 6 Bài mẫu Chuyên gia).
- [x] **Lõi & Giao diện Kế hoạch Kiểm định Kho Dụng cụ B2B:** `src/core/EnterpriseInspectionPlanner.js` + `src/saas/enterprise_inspection_ui.js` gắn vào `workspace_views.js`, `workspace_dashboard.js` & `equipment_3d_bridge.js` — tự động phân loại Hạn kiểm định, **khóa tự động không cho lắp thiết bị quá hạn lên 3D**, hiển thị tỷ lệ tuân thủ kho và xuất **Báo cáo Kế hoạch Kiểm định PDF A4 (kèm Disclaimer) & Excel/CSV**.
- [x] **Kiểm thử tự động & thực tế:** `test/hitch_playbooks_and_b2b_inspection.test.js` (`5/5`), tổng `24/24` test mới xanh 100%, `architecture:gate`, `vite build`, `check:dist` & kiểm thử thực tế trên trình duyệt 6/6 (`0` lỗi console). *(Ghi chú: chưa cần mở `[LOCK-04]` `firestore.rules` vì đã dùng an toàn trên collection `users/{uid}/equipment` sẵn có.)*

### GIAI ĐOẠN 4: MÔ PHỎNG HÀNH TRÌNH A → B, XOAY HƯỚNG, DÂY MỒI (`TAGLINE`) & VẬT CẢN HÀNG HẢI (HOÀN TẤT ✅ — 0 chạm `[LOCKED]`)
- [x] **Lõi Lộ trình A → Waypoints → B & Target Yaw:** `src/core/LiftMissionEngine.js` (3 kịch bản cảng mẫu, nội suy S-Curve mượt, xoay hướng kiện hàng tại đích).
- [x] **Lõi Dây mồi Tagline, Line of Fire & Khoảng hở Vật cản Hàng hải:** `src/core/TaglineAndObstacleEngine.js` (bán kính Drop Zone, cảnh báo đỏ `LINE_OF_FIRE` khi đứng trong vùng rơi hoặc góc `> 45°`, giảm chấn lắc 1/2 dây mồi, 4 vật cản cảng mẫu & đo khoảng hở 3D AABB `SAFE / TIGHT / COLLISION`).
- [x] **Lớp vẽ 3D & Điều khiển Tab 6:** `src/ui/LiftMission3DVisualizer.js` (vẽ quỹ đạo 3D, điểm mốc, vòng Drop Zone, 1–2 sợi dây mồi + hình người cầm dây, khối vật cản bán trong suốt & chạy trình diễn mượt 60 FPS) + `src/ui/LiftMissionUiController.js` gắn vào `#drawer-page-site` (`app/index.html` + `src/app/boot.js`).
- [x] **Kiểm thử tự động & trực quan 3D:** `test/mission_tagline_obstacles.test.js` (`3/3`), `27/27` test 3.0 xanh, `architecture:gate`, `vite build`, `check:dist` & kiểm thử 3D thực tế 4/4 (`0` lỗi console).

### GIAI ĐOẠN 5: NÂNG PHỐI HỢP 2 MÓC CẨU (`DUAL-HOOK / TANDEM LIFT & UPENDING 0°→90°` — HOÀN TẤT ✅ — 0 chạm `[LOCKED]`)
- [x] **Lõi cân bằng tĩnh học 2 Móc Cẩu thuần SI:** `src/core/DualHookTandemEngine.js` (giải chính xác chia tải 2 móc $\sum F = W$ ở mọi góc nghiêng $\theta \in [0^\circ, 90^\circ]$ cho cả *Tandem Lift* lẫn *Upending* dựng đứng từ ngang sang dọc, kiểm tra độc lập 2 Biên Móc Tham Khảo `#1` & `#2`, cảnh báo ngưỡng giám sát 75% Tandem, cảnh báo chạm đất đuôi kiện `TAIL_GROUND_STRIKE` & trần nâng).
- [x] **Lớp vẽ 3D 2 Móc Cẩu & Hoạt ảnh Dựng đứng 60 FPS:** `src/ui/DualHook3DVisualizer.js` (vẽ Móc Chính #1 màu Vàng + Móc Phụ #2 màu Xanh ngọc + 2 bộ cáp treo + mô hình trụ dựng đứng mượt `0°→90°` vào `window.sceneRenderer.scene`, 0 chạm `[LOCK-01]`).
- [x] **Bảng điều khiển Tab 5 (`🪝 5. Biên móc`):** `src/ui/DualHookUiController.js` gắn qua 1 dòng `#dual-hook-mount` ở `app/index.html` & `src/app/boot.js` (bật/tắt 1↔2 Móc, nhập độc lập SWL Móc #1 & Móc #2, thanh tải trực tiếp, thanh kéo & nút chạy `▶ 0°→90° / ⏸ Dừng / ↺ 0°`).
- [x] **Kiểm thử tự động & trực quan 3D:** `test/dual_hook_tandem_upending.test.js` (`3/3`), `30/30` test 3.0 xanh 100%, `architecture:gate`, `vite build`, `check:dist` & kiểm thử trình duyệt 5/5 (`0` lỗi console).
