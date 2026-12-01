# KẾ HOẠCH NÂNG CẤP TƯƠNG TÁC VẬT LÝ VA CHẠM & PHÁ HỦY CHI TIẾT 3D THỰC TẾ
Trạng thái: ACTIVE (Founder chốt: 1A bật sẵn + công tắc, 2A tích hợp CAD Studio, 3A điểm nóng 3D + báo cáo tổn hại + gợi ý PDF)
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-113201122026 (test - real-world-3d-physics).zip`)
Mục tiêu cốt lõi (theo đúng ví dụ thực tế của Founder): Mô phỏng **tương tác vật lý trọng trường & va chạm chịu lực giữa các vật thể 3D thực tế** — khi dây cáp, xích, dầm ngáng, ma ní hoặc mặt sàn ép/va vào chi tiết nhô ra mỏng yếu (như gương chiếu hậu ô tô, sứ cách điện máy biến áp, ống phụ bồn áp lực, tủ điện tự vẽ trong CAD Studio...), hệ thống tính **lực ép tiếp xúc thật (`F_contact`)** so với **ngưỡng bền chi tiết (`F_break`)**: vượt ngưỡng thì chi tiết **móp bẹp hoặc gãy rời thật, rơi nảy xuống sàn theo trọng trường**, và sợi cáp lập tức **tụt bật vào bề mặt chịu lực kế tiếp** kèm báo cáo tổn hại & hướng dẫn khắc phục!
Kiến trúc: Giữ 100% Physics Quarantine (`src/core/` thuần SI), KHÔNG sửa file `[LOCKED]` (`LOCK-01..06`), mọi file mới `< 245` dòng, 0 thư viện trả phí.

---

## LỘ TRÌNH 6 BƯỚC THỰC HIỆN

#### [x] Bước 1: Lõi Tính Lực Ép Tiếp Xúc, Biến Dạng & Ngưỡng Phá Hủy (`src/core/StructuralContactEngine.js`)
- Định nghĩa 4 cấp độ bền vật liệu thực tế:
  - `fragile` (**Dễ gãy — 0.05..0.35 tấn**): Gương ô tô (`0.08t`), kính, sứ cách điện (`0.25t`), đồng hồ, lan can.
  - `thin_shell` (**Vỏ mỏng dễ móp — 0.5..2.5 tấn**): Cánh tản nhiệt, vỏ tôn, cửa/nóc xe, tủ điện mỏng, vách gỗ.
  - `medium_frame` (**Khung phụ — 3..12 tấn**): Cản xe, thanh giằng, mái che.
  - `structural` (**Kết cấu chịu lực chính — ≥ 25 tấn**): Khung gầm, sắt-xi, góc ISO, thân bồn dày, đế Skid thép I.
- Công thức vật lý chuẩn SI:
  - Lực ép cáp bẻ góc qua chi tiết: $F_{\text{contact}} = 2 \cdot T \cdot \sin(\theta / 2)$ (kN & tấn).
  - Lực đè/va đập từ Dầm ngáng, Ma ní hoặc chạm đất: $F_{\text{impact}} = m \cdot g + m \cdot \Delta v / \Delta t$.
  - 3 trạng thái: `safe` ($\eta < 0.6$), `bending_warning` ($0.6 \le \eta < 1.0$), `fractured` ($\eta \ge 1.0$).
- Golden Test: `test/structural_contact_fracture.test.js`.

#### [x] Bước 2: Gắn Thẻ Độ Bền Cho Từng Bộ Phận 3D & Tùy Chỉnh Trong Visual 3D CAD Studio (`src/graphics/CargoPartStrengthRegistry.js` + `CadSolidSchema.js`)
- Tự động nhận diện & gắn thẻ `userData.structuralPart` (tên tiếng Việt/Anh, cấp bền, ngưỡng gãy tấn, kiểu hỏng `detach` gãy rời hay `crush` móp bẹp) cho từng bộ phận nhô ra trên các mẫu có sẵn: **Ô tô (`car`: gương trái/phải, thanh nóc, nóc cabin, cản)**, **Máy biến áp (`transformer`: trụ sứ, cánh tản nhiệt, bình dầu phụ)**, **Bồn áp lực (`vessel`: cổ ống/van, lan can)**, **Tàu (`boat`)**, **Máy xúc (`excavator`)**, **Kiện gỗ (`crate`)**, **Container**.
- Mở rộng **Visual 3D CAD Studio** (`CadSolidSchema.js` + `cad_studio_panels.js`): cho phép người dùng chọn **Cấp độ bền** & **Ngưỡng chịu lực (tấn)** cho từng khối con khi tự vẽ kiện hàng 3D!

#### [x] Bước 3: Bộ Phát Hiện Va Chạm Trực Tiếp Cáp / Dầm Ngáng / Sàn Lên Từng Chi Tiết Nhô Ra (`src/rigging/PartContactDetector.js`)
- Kiểm tra va chạm 3D theo từng đoạn dây cáp/xích (có lực căng thật `cable.tensionT`), dầm ngáng (`phy.beams`) và tiếp xúc sàn với hộp bao OBB của từng bộ phận `structuralPart` còn nguyên vẹn.
- Xuất danh sách điểm ép thực tế (tọa độ va chạm 3D, hướng lực, lực ép `T`, tỷ số `%` ngưỡng gãy, tên dây/dầm gây ép).

#### [x] Bước 4: Vật Lý Gãy Rời Trọng Trường 6-DOF, Móp Biến Dạng & Giải Phóng Đường Cáp (`src/rigging/FractureDebrisPhysics.js`)
- Khi chi tiết kiểu `detach` (VD: Gương chiếu hậu ô tô, Sứ máy biến áp, Cổ ống) vượt ngưỡng `F_break`:
  - **Tách thật khỏi kiện hàng** thành vật thể cứng rơi tự do theo trọng trường ($g = 9.81\text{ m/s}^2$), văng xoay theo chiều lực ép, đập xuống sàn nảy lên và trượt dừng lại theo ma sát thật.
  - **Ẩn/loại khỏi lưới va chạm chủ động (`TrueMeshSurfaceContact`):** sợi cáp đang tỳ lên gương lập tức mất điểm đỡ và **tụt bật vào chạm bề mặt thân xe tiếp theo** kèm xung giật động (`DAF`) thật!
- Khi chi tiết kiểu `crush` (VD: Cánh tản nhiệt, Vỏ tôn, Nóc cabin) vượt ngưỡng: **móp lún biến dạng thật** theo chiều lực ép và đổi sắc thái hư hại.
- Bấm **`↺ Reset`** khôi phục 100% chi tiết nguyên vẹn để kỹ sư đổi dầm ngáng rộng hơn và chạy thử lại!

#### [ ] Bước 5: Hiển Thị Điểm Nóng Ứng Suất 3D, Cảnh Báo Tổn Hại & Gợi Ý Khắc Phục (`src/ui/structural_damage_hud.js`)
- Hiển thị vòng đỏ & mũi tên lực ép tại đúng vị trí dây/ngáng đang đè lên chi tiết dễ gãy (`⚠️ Gương trái: 1.4T / 0.08T → GÃY!`).
- Thẻ **An Toàn Kết Cấu Kiện Hàng (Cargo Integrity)** liệt kê danh sách bộ phận bị móp/gãy + nút gợi ý cách xử lý kỹ thuật (VD: *"Dùng dầm ngáng Spreader rộng hơn kiện hoặc lắp đệm góc"*).
- Âm thanh rạn/gãy nhẹ (tôn trọng nút Mute) + nút bật/tắt chế độ **Thử nghiệm phá hủy (Breakable Parts ON/OFF)**.

#### [ ] Bước 6: Golden Tests Thực Tế, Kiểm Thử E2E Chromium & Nghiệm Thu
- Golden Test + Playwright E2E kịch bản thật:
  1. Cẩu **Ô tô** không có dầm ngáng rộng → dây ép gãy **Gương chiếu hậu**, gương rơi nảy xuống sàn `y = 0`, báo cáo tổn hại ghi nhận rõ.
  2. Chuyển sang **Dầm ngáng Spreader rộng hơn thân xe** → lực ép lên gương = `0.00 T` → gương nguyên vẹn 100%!
  3. Tự vẽ 1 kiện hàng có chi tiết dễ gãy `0.1t` trong **Visual 3D CAD Studio** → đưa lên cẩu 3D → kiểm tra tương tác va chạm phá hủy hoạt động y hệt.
- Chạy `vitest run`, `architecture:gate`, `vite build`, `check:dist`, `auto_check.ps1`, `auto_log.ps1`.
