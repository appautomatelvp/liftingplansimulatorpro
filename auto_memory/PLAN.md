# PLAN — SafeLift3D v9.9 (Khắc phục 10 lỗi Cơ khí, Vật lý, Tem bồn, Xe đầu kéo/Moóc & Cầu cảng)

STATUS: COMPLETED
BRANCH: feat/safelift3d-natural-quay-cable-bearing-zero-jitter

## Tổng quan 5 Pha (Checkpointed Execution)
- [x] **Pha 1:** Sửa hướng Ma ní dầm Modular/Spreader (1A), dầm ngồi khít mặt hàng khi chùng (1B), và chống xuyên dây xích chùng qua bạt Open-Top / Flat Rack / Platform deck (1C).
- [x] **Pha 2:** Sửa tem bồn ISO Tank né vòng inox & gỡ tấm kim cương đen thừa (2A); sửa đổ hạt/hộp hàng container vỡ tuân thủ trọng lực thế giới hướng xuống (2B).
- [x] **Pha 3:** Sửa container đặt khít 0.0mm lên mặt sàn/dầm rơ-moóc xương (3A), giữ nguyên chắn bùn không nứt gãy (3B), khôi phục kênh UV1 trả lại kim loại chrome bóng cho đầu kéo (3C).
- [x] **Pha 4:** Gỡ bỏ hoàn toàn cọc bích, cắt mặt bãi tại ranh mép cầu cảng `Z = -34.0 m`, dựng vách cầu cảng giật cấp + mặt nước biển chuyển động ở `Y = -2.35 m`.
- [x] **Pha 5:** Viết test đơn vị `v99`, chạy E2E chụp 10 ảnh chứng minh 1920x1080, mở kiểm tra trực tiếp 10 ảnh, chạy đủ 6 Cổng kiểm định + `auto_check` / `auto_done`.
