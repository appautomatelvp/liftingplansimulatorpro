# KẾ HOẠCH TỔNG THỂ SAFELIFT3D 3.0 (MASTER ROADMAP — 5 GIAI ĐOẠN)
> **Trạng thái:** `PHASE 1 DONE (8/8 BƯỚC HOÀN TẤT)` *(Giai đoạn 2 — Cẩm nang Học thuật 2D Công khai đang chờ lệnh triển khai từ Founder)*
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
