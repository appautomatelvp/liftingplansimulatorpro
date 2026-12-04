# KẾ HOẠCH TỔNG THỂ SAFELIFT3D 3.0 (MASTER ROADMAP — 5 GIAI ĐOẠN)
> **Trạng thái:** `ACTIVE` *(Đang chờ Founder duyệt Kế hoạch Tổng thể & duyệt danh sách mở khóa có kiểm soát `[LOCKED]` trước khi viết code Giai đoạn 1)*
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

## 4. MVP LÀM NGAY — GIAI ĐOẠN 1: PHÁP LÝ/BẢN QUYỀN, TINH GỌN BELOW-THE-HOOK & MỞ MIỄN PHÍ CỘNG ĐỒNG (8 BƯỚC TUẦN TỰ)

### Bước 1.1: Tạo Bộ Ánh Xạ Thương Hiệu Trung Tính & Khung Pháp Lý Miễn Trừ (`EngineeringDisclaimer`)
- **Tạo mới (`<= 200` dòng/file):**
  - `src/core/EngineeringDisclaimer.js`: Văn bản chuẩn song ngữ VI/EN cho Nhãn Tham Chiếu Cơ Học (*"Reference Calculation — Engineering Mechanics Principles"*) và Tuyên bố Miễn trừ Trách nhiệm Kỹ thuật cho UI, Công cụ 2D & Header/Footer PDF.
  - `src/core/NeutralBrandAliases.js`: Bảng ánh xạ tương thích ngược 1 chiều từ mọi ID cũ dính tên hãng (`liebherr_*`, `modulift_*`, `crosby_*`, `bromma_*`, `stinis_*`) về ID kỹ thuật trung tính (`industrial_daylight`, `modular_spreader`, `safety_bow_shackle`, `iso_container_spreader`).
- **Sửa:** `src/core/index.js` (export 2 module mới).
- **CẤM đụng:** `src/core/physics-world/*`, `firestore.rules`, `src/sim/manifest.js`.
- **Kiểm tra xong:** `npm run architecture:gate` + viết unit test kiểm tra ánh xạ ngược.

### Bước 1.2: Trung Tính Hóa Chuỗi Văn Bản Trong Lõi Kỹ Thuật & Tài Sản 3D
- **Sửa *(sau khi Founder duyệt mở `[LOCK-02]` & `[LOCK-03]`)*:**
  - `src/core/standards/hardware.js`, `src/core/standards/RiggingRuleEngine.js`, `src/core/standards/belowTheHook.js` (+ 4 file `slingAngle/wireRope/chain/syntheticSling.js` chỉ sửa trường chuỗi `standard`/`description`, giữ nguyên 100% toán học).
  - `src/core/AssetManager.js`, `src/core/AssetSpecs.js`, `src/content/catalog/equipment.json` (đổi tên hiển thị `Modulift`, `Crosby`, `Bromma`, `Stinis`, `ZPMC`, `Liebherr` sang tên kỹ thuật trung tính).
  - `src/core/CraneLoadChartEngine.js` (trung tính hóa chuỗi tên hãng bên trong để sạch mã nguồn).
- **CẤM đụng:** Mọi hằng số vật lý và công thức tính WLL/góc/độ võng trong `standards/*`.
- **Kiểm tra xong:** `npx vitest run test/standards` & `npx vitest run test/rigging_alarms_and_tolerances.test.js`.

### Bước 1.3: Xây Dựng Lõi `HookEnvelopeEngine.js` & Gỡ Xe Cẩu 3D / Bảng Tải Khỏi Runtime Mô Phỏng
- **Tạo mới:** `src/core/HookEnvelopeEngine.js` (`<= 170` dòng, thuần SI): nhận cấu hình do người dùng nhập (`hookSwlT`, `maxHeadroomM`, `daf`, `hookTareT`), tính **Tổng tải treo dưới móc có xét hệ số động (`Gross Rigged Load × DAF`)**, **% Sử dụng Sức nâng Móc (`Hook Utilization %`)**, và **Kiểm tra Chiều cao Chiếm dụng Dưới Móc (`Required Rigging + Cargo Height vs Max Headroom`)** kèm cảnh báo rõ ràng khi vượt trần.
- **Sửa:**
  - `src/sim/state.js`: khóa mặc định `craneType: 'hook_only'`, bổ sung `hookEnvelope: { hookSwlT: 50.0, maxHeadroomM: 18.0, daf: 1.05, hookTareT: 0.50 }`, trung tính hóa toàn bộ tên danh mục thiết bị trong `state.js`.
  - `src/sim/telemetry.js` & `src/sim/session/presets/SiteEngineeringCalculator.js`: ngắt gọi `CraneLoadChartEngine` & `Outrigger Reactions`, nối sang `HookEnvelopeEngine` nhẹ và chính xác.
- **CẤM đụng:** `src/core/physics-world/*`, `src/sim/manifest.js`.
- **Kiểm tra xong:** `npm run build` + unit test mới `test/hook_envelope_engine.test.js`.

### Bước 1.4: Tinh Gọn Giao Diện Tab 5 ("Biên Móc Cẩu"), Tab 6 & Thư Viện 3D
- **Sửa:**
  - `app/index.html` & `src/sim/session/presets/DrawerAndPanelController.js`:
    - Đổi Tab 5 từ *"5. Cẩu 3D & Bảng Tải Liebherr"* thành **"5. Biên Móc Cẩu (Hook Envelope)"** (nhập nhanh `Hook SWL (t)`, `Max Headroom (m)`, `DAF`, `Hook Tare (t)` + thanh trạng thái Tải Dưới Móc & Khoảng Hở Trần).
    - Ẩn/gỡ thẻ chọn xe cẩu 3D trong Tab 5 & Modal Thư viện 3D (`#lib-category-tabs`), gỡ khối *"Áp lực chân chống cẩu Outrigger"* ở Tab 6 (giữ nguyên khối **Áp lực Đè Nền & Đà Gỗ Dưới Kiện Hàng** rất thiết thực ngoài cảng!).
  - `src/sim/cargo/meshes/ReeferMachineryMesh.js`, `src/sim/cargo/meshes/BeamHardwareDressing.js`, `src/rigging/StsBrommaVisualBuilder.js`, `src/rigging/StsStinisDetailsBuilder.js`: xóa/thay mọi chữ/comment nhãn thương hiệu (`Carrier`, `Thermo King`, `Bromma`, `Stinis`, `Modulift`) trên decal/mesh sang nhãn kỹ thuật trung tính.
- **CẤM đụng:** Vật lý cáp/xích/hàng 16 loại đã ổn định.
- **Kiểm tra xong:** `npm run build` + kiểm tra không vỡ layout.

### Bước 1.5: Chuẩn Hóa Pháp Lý Báo Cáo PDF, Preset Ánh Sáng & Từ Điển Song Ngữ VI/EN
- **Sửa:**
  - `src/core/RiskAssessmentReport.js` & `src/sim/compliance.js` & `src/core/LiftPlanModel.js`: gỡ mọi chữ *"Compliant with ASME P30.1 / B30.9 / DNV..."*, gắn khung **Engineering Reference Disclaimer** ở đầu/cuối bản in PDF, đổi mục thông số cẩu sang **Bảng Tham Chiếu Biên Móc Cẩu (Hook Reference Envelope)**, và đổi dòng chữ watermark thành bản cộng đồng tinh tế (*"SafeLift3D Community Reference — Non-Certified Engineering Aid"* khi xuất miễn phí, không còn chữ đỏ `TRIAL VERSION` gây phản cảm).
  - `src/graphics/EnvironmentManager.js`, `src/sim/scene/WorldEnvironmentBuilder.js`, `src/ui/demo/DemoSceneActions.js`: đổi mã preset chính sang `'industrial_daylight'` (vẫn nhận `'liebherr_studio'` làm alias tương thích ngược).
  - `src/sim/session/presets/AsmeSafetyPresets.js`, `UiDictCoreNav.js`, `UiDictCargoRigging.js`, `UiDictPhysicsControls.js`, `UiDictToolsAndMisc.js`, `src/i18n/keys.js`: cập nhật đầy đủ từ điển VI/EN trung tính (0 rò rỉ tiếng Việt khi chuyển sang English).
- **Kiểm tra xong:** `npx playwright test e2e/saas-accessibility.spec.js --project=fhd-1080p`.

### Bước 1.6: Bản Quyền Âm Nhạc Demo (`Freaky — Aylex`) & Âm Thanh Tổng Hợp CC0 Cho Enterprise
- **Tạo mới:** `src/ui/demo/Cc0IndustrialAudio.js` (`<= 140` dòng): bộ tạo nhịp & âm cảnh cơ khí công nghiệp thuần Web Audio API (`0` file nhạc ngoài, 100% CC0 sạch thương mại cho tài khoản Enterprise hoặc khi người dùng chọn chế độ *"Âm thanh Kỹ thuật CC0 / Tắt nhạc"*).
- **Sửa:**
  - `src/ui/demo/DemoHudOverlay.js` & `src/styles/demo_cinematic.css`: hiển thị trang trọng dòng ghi công bản quyền **`🎵 Music: "Freaky" — Aylex (freetouse.com)`** ngay trên thanh Cinema Demo HUD + nút chuyển nhanh `🔊 Nhạc Aylex / ⚙️ Âm CC0 / 🔇 Tắt tiếng`; đồng thời ghi nguồn vào hộp thoại Giới thiệu/Credits.
  - `src/ui/demo/DemoAudioBeatEngine.js`: tự động dùng chế độ `Cc0IndustrialAudio` hoặc `Mute` nếu tài khoản đang ở chế độ `enterprise` (không dùng nhạc miễn phí phi thương mại cho gói thương mại).
- **Kiểm tra xong:** `npx vitest run test/demo_mode_beat_sync.test.js`.

### Bước 1.7: Mở Miễn Phí Cộng Đồng (Gỡ Trial 24h & Watermark Màn Hình) + Định Hình Gói B2B Enterprise
- **Sửa:**
  - `src/saas/tier_entitlements.js`: mở `active` toàn bộ tính năng cốt lõi cho gói Cộng đồng (`free`): `windSimulation`, `darkStudioAnd2dOrtho`, `replay60s`, `customCargoComposer`, `readOnlyShareLink`, `riskAssessmentPdf`, `hideWatermark: 'active'` (màn hình 3D trong trẻo 100%!), nâng hạn mức lưu phương án cộng đồng rộng rãi; đồng thời định nghĩa rõ các khóa quyền riêng cho **B2B Enterprise** (`b2bWarehouseInspection`, `b2bCustom3dAssets`, `b2bBrandedMethodStatementPdf`).
  - `src/saas/session.js`, `src/saas/trial_banner.js`, `src/saas/viewport_watermark.js`: tắt hiển thị thanh đếm ngược 24h Trial & modal ép nâng cấp hết hạn, tắt lớp phủ SVG watermark đỏ trên màn hình 3D cho người dùng phổ thông (giữ hàm rỗng an toàn để không gãy import).
- **CẤM đụng:** `firestore.rules`, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`.
- **Kiểm tra xong:** `npx vitest run test/tier_entitlements_cms.test.js test/brand_decal_and_watermark.test.js`.

### Bước 1.8: Làm Sạch Trang Chủ SEO, 4 Công Cụ Công Khai & Kiểm Thử Tổng Thể Giai Đoạn 1
- **Sửa *(sau khi Founder duyệt mở `[LOCK-06]` `mini_tools_engine.js`)*:**
  - `index.html`, `vi/index.html`, `gallery/index.html`, `vi/thu-vien-mau/index.html`, `src/seo/sample_gallery_data.js`, `src/seo/mini_tools_engine.js`, `src/seo/mini_tools_ui.js`, và 4 trang `tools/*` + `vi/cong-cu/*`:
    - Cập nhật thông điệp định vị mới **SafeLift3D 3.0 — Below-the-Hook 3D Rigging & Heavy-Lift Simulator (Miễn phí cho Cộng đồng Kỹ sư · Giải pháp B2B Cảng biển & Dự án)**.
    - Gỡ các tuyên bố *"Compliant with ASME / DNV"*, thay bằng *"Engineering Mechanics Reference"* + dòng Disclaimer rõ ràng; chuyển công cụ tính chân chống cẩu sang **Công cụ Tính Áp Lực Đè Sàn/Đà Kê & Chiều Cao Dưới Móc (Cargo Bearing & Headroom Calculator)**.
  - Cập nhật các file test cũ đang assert chữ `Liebherr` / `Trial 24h` / `ASME` và thêm bộ kiểm thử cổng pháp lý tự động **`test/ip_and_trademark_guard.test.js`** (`<= 140` dòng — tự động quét mã nguồn giao diện đảm bảo **0 tên hãng cấm** xuất hiện trở lại trong tương lai!).
- **Kiểm tra xong:** Chạy đủ 100% cổng chất lượng: `npm run architecture:gate`, `npx vitest run`, `npm run build`, `npm run check:dist`, Playwright E2E, `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1`.

---

## 5. BỔ SUNG SAU — LỘ TRÌNH GIAI ĐOẠN 2 → GIAI ĐOẠN 5 (THỰC HIỆN LẦN LƯỢT SAU KHI CHỐT GIAI ĐOẠN 1)

### GIAI ĐOẠN 2: CẨM NANG HỌC THUẬT 2D CÔNG KHAI SONG NGỮ (`Public 2D Knowledge Hub`)
1. **Kiến trúc Trang Tĩnh Siêu Nhanh (`/academy/` & `/vi/cam-nang/`):** Không cần đăng nhập, chuẩn SEO học thuật song ngữ VI/EN, hình minh họa bằng **Sơ đồ Kỹ thuật Vector SVG tự vẽ 100% của SafeLift3D** (sạch tuyệt đối bản quyền hình ảnh sách/tiêu chuẩn).
2. **3 Chuyên mục Cốt lõi:**
   - **Giải phẫu Dụng cụ Dưới Móc (Gear Anatomy & Inspection):** Cáp thép, Xích hợp kim, Cáp vải bẹ/tròn, Ma ní Bow vs Dee, Master Link, Tăng đơ, Pa-lăng xích, Kẹp tôn/dầm, Dầm Spreader (nén) vs Lifting Beam (uốn), Ngáng chụp Container — nguyên lý chịu lực, cách lắp đúng chiều chốt & dấu hiệu loại bỏ khi kiểm định.
   - **Quy chuẩn Container & Hàng Dự Án (Cargo Encyclopedia):** Kích thước lọt lòng/phủ bì, cấu tạo gù góc (Corner Casting), vị trí sườn chịu lực đặt đà kê của Container 20'/40'/HC/Flat Rack/Open Top/Platform/ISO Tank/Reefer & đặc tính trọng tâm của Hàng Siêu Trường Siêu Trọng.
   - **Từ điển Trực quan Kỹ thuật Làm hàng (Visual Rigging Glossary):** Giải thích kèm hình vẽ dễ hiểu cho *Lifting Point, Hook Block, Available Headroom, Center of Gravity (CoG), WLL vs MBL & Safety Factor, Sling Angle $\beta$ & Tension Multiplier, Straight / Choker / Basket Hitch, Tagline & Line of Fire*.
3. **Cầu nối Thực hành 1 Chạm:** Mỗi bài học 2D có nút **"Mở mô hình này trong Xưởng 3D →"** nạp sẵn đúng loại hàng + bộ cáp minh họa vào `/app/` để người học thao tác ngay.

### GIAI ĐOẠN 3: KHO DỤNG CỤ 3D CƠ KHÍ THỰC CHIẾN, KIỂU BUỘC CHUYÊN GIA & TẦNG B2B ENTERPRISE
1. **Nâng cấp Cơ khí Kho Dụng cụ Dưới Móc:**
   - Thêm mô hình 3D & ràng buộc vật lý cho **Pa-lăng xích kéo tay (`Chain Hoist / Lever Block`)** nối trên nhánh cáp để rút chỉnh cân bằng kiện lệch tâm CoG nặng; **Đệm lót góc bảo vệ cáp (`3D Corner / Edge Protector`)** tại mép gập cáp; nâng độ chi tiết cơ khí cho Kẹp tôn đứng/ngang, Kẹp dầm I và Tăng đơ.
2. **Đấu Nối Tự Do Theo "Bài" Chuyên Gia (`Hitch Modes & Expert Playbooks`):**
   - Hỗ trợ đủ 3 kiểu buộc thực tế: **Direct/Bridle**, **Choker Hitch** (vòng thắt cổ chó ôm khít thân ống/kiện + hệ số giảm tải góc thắt), **Basket Hitch** (luồn đôi chữ U đỡ bụng bồn/ống/thuyền + kiểm tra ma sát trượt).
   - Tích hợp **Expert Rigging Playbooks**: gợi ý 1 chạm các cấu hình chuẩn cảng biển theo từng nhóm hàng đặc thù.
3. **Hệ thống Thương mại B2B Enterprise Custom *(xin mở `[LOCK-04]` `firestore.rules` ở giai đoạn này)*:**
   - **Quản lý Kho Dụng cụ Doanh nghiệp & Kế hoạch Kiểm định (`Enterprise Gear Registry & Inspection Planner`):** Theo dõi mã tài sản/Serial, chứng chỉ thử tải, chu kỳ kiểm định 6/12 tháng, cảnh báo sắp hết hạn / tự khóa dụng cụ quá hạn và xuất **Báo cáo Kế hoạch Kiểm định Dụng cụ (PDF/CSV)**.
   - **Custom 3D Asset & Hồ sơ Method Statement B2B:** Nạp thiết bị/siêu kiện hàng 3D thiết kế riêng cho doanh nghiệp và xuất **Biện pháp Thi công PDF** gắn Logo công ty + khung ký duyệt 3 cấp + danh mục Serial dụng cụ thực tế trong kho.

### GIAI ĐOẠN 4: MÔ PHỎNG HÀNH TRÌNH A → B, XOAY HƯỚNG, DÂY MỒI (`TAGLINE`) & VẬT CẢN HÀNG HẢI
1. **Lift Mission Planner (`A → Waypoints → B` + Xoay hướng `Target Yaw`):**
   - Đặt tọa độ **Điểm nhấc A** (VD: trên rơ-moóc cầu cảng) → các **Điểm trung gian** (độ cao vượt thành tàu + góc xoay hướng kiện hàng `Yaw °` tại điểm chỉ định) → **Điểm hạ B** (lòng hầm tàu / bệ móng), vẽ đường bay 3D trên mặt bằng và chạy trình diễn tự động mượt 60 FPS.
2. **Vật lý Dây mồi (`Tagline Physics`) & Vùng nguy hiểm (`Line of Fire / Drop Zone`):**
   - Mô phỏng 1–2 sợi dây mồi điều hướng từ góc kiện hàng tới người cầm dây trên mặt bãi: ghìm tắt dao động con lắc do gió/quán tính và kéo xoay kiện hàng thực tế; hiển thị vùng cấm đứng dưới tải treo (*Drop Zone*) & cảnh báo đỏ **LINE OF FIRE** khi góc dây mồi quá dốc (`> 45°`) hoặc có nguy cơ kẹp (*Pinch Point*).
3. **Vật cản Hiện trường Hàng hải (`Marine & Port Obstacles`):**
   - Đặt nhanh khối vật cản chuẩn cảng (**Thành miệng hầm tàu Hatch Coaming**, **Rơ-moóc lùn / SPMT**, **Dãy Container xếp tầng**, **Mép cầu cảng**) và đo khoảng hở 3D tối thiểu (`Min Clearance`) suốt quỹ đạo di chuyển A → B.

### GIAI ĐOẠN 5: NÂNG PHỐI HỢP 2 MÓC CẨU (`DUAL-HOOK / TANDEM LIFT & UPENDING`)
- *(Xin mở `[LOCK-01]` `RiggingMultibodyBridge.js` ở giai đoạn này)* Hỗ trợ **2 Móc Cẩu Độc Lập (`Main Hook #1` + `Aux/Tail Hook #2`)** với 2 biên `Hook Reference Envelope` riêng, giải chính xác bài toán **chia tải động giữa 2 móc** khi cẩu song song kiện siêu trường (*Tandem Lift*) hoặc **xoay dựng đứng thiết bị từ nằm ngang sang thẳng đứng (*Upending* bồn áp lực / trụ điện gió)**.
