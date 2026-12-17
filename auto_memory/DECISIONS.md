# SỔ QUYẾT ĐỊNH DỰ ÁN — SAFELIFT3D (DECISIONS LOG)

Ghi nhận các quyết định thiết kế đã được Founder chốt; không đề xuất lại các phương án đã bác bỏ.

- **[2026-12-17] CHỐT CHUẨN ĐẠO DIỄN STUDIO DEMO MỚI (V9.6 CHẶNG 3/3 — THAY THẾ QUY TẮC V9.3 CŨ):**
  - **Founder chốt:** Tỷ lệ thời lượng & số cảnh góc **Bao Quát Toàn Cảnh có đảo hướng mượt (`Dynamic Wide Overview`, FOV `40°–48°`) đạt `80%–85%`**, lấy trọn tổ hợp (Kiện hàng + Cáp/Ma ní + Dầm/STS + Móc cẩu + Xe đầu kéo/Rơ-moóc hoặc mặt bãi), camera liên tục đảo hướng phương vị mượt `45°–120°` kết hợp `HERO_WIDE_ESTABLISHING`, `WIDE_DIAGONAL_DOLLY` và `WIDE_HIGH_OVERVIEW`.
  - **Cảnh Trung Cận điểm xuyết:** Tối đa `15%–20%` (`1–2` cảnh mỗi bài Demo tại khoảnh khắc đắt giá nhất, cách nhau ít nhất `>= 4` cảnh bao quát). **BÁC BỎ vĩnh viễn** việc dí máy sát `< 3.5 m` (như `1.5–2.2 m` ở v9.3); khóa sàn khoảng cách Trung Cận thoáng tối thiểu `>= 4.0 m` (`4.2 m – 7.0 m`, chi tiết chiếm `25%–35%` khung hình).
- **[2026-12-17] CHỐT CHUẨN CƠ KHÍ MOÓC & CÁP-MA NÍ (V9.6 CHẶNG 1–2):**
  - **Founder chốt:** Xóa hoàn toàn 4 cục hộp đế gù đen nhô `+38 mm`; gù Twistlock nằm phẳng ngang mặt sàn bolster (`0.000 mm`), hàn cứng vào khung `Trailer_Chassis_Sprung` (0 tự nhún riêng), chỉ đầu nấm `+42 mm` nhô lên, nhún nguyên khối rơ-moóc + cầu sau đầu kéo; khóa chuỗi `Tai cẩu -> Ma ní 1-DOF -> Bẹn/Đốt cuối -> Dây` `<= 2.0 mm` khi chạy Demo.
