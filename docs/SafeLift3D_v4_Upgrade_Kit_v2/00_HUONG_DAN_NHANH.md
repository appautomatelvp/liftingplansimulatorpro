# HƯỚNG DẪN NHANH — BỘ KIT ĐẠI TU SAFELIFT3D V4.0 (CẬP NHẬT THEO NỀN V3.4 `main`)

Bộ kit này đã được **đồng bộ hoàn toàn với mốc `SafeLift3D 3.4` trên nhánh `main` (`2f9412f`)**:
- Đã loại bỏ phần làm trùng 46 Container `.glb` v8 (vì v3.2–v3.4 đã hoàn tất và gộp về `main`).
- Khóa bảo vệ toàn bộ thành quả mới nhất của v3.3–v3.4: **Khung quá khổ OHF (`20/40/45ft`)**, **gập vách bản lề giữ đúng độ dày thớt 20ft + bật ngược khi cấn hàng (`FlatRackWallAnimator`)**, **tự động khớp dầm (`AutoBeamLengthPolicy`)**, **nền dốc 3D động (`DynamicSlopeWedge3D`)**, **Demo 60 FPS** và **Cẩm nang lọc 10 họ**.
- **Bổ sung mới Pha 1 — Đại tu Toàn Diện UI/UX Popup & Menu Điều Khiển 3D** (xử lý triệt để các lỗi bố cục rối rắm, ô nhập/nút kéo dài thừa thãi, khung preview 3D dẹt bị cắt vật thể và popup che kín khung nhìn 3D).

## Cấu trúc gói tin (12 file)
- `00_HUONG_DAN_NHANH.md` — Hướng dẫn giải nén và chạy 3 bước.
- `01_MASTER_BOOTSTRAP_PROMPT.md` — Lệnh khởi động chính dán thẳng vào Antigravity.
- `rules/safelift3d_v4_autonomous_rules.md` — Luật cứng vận hành, mở có kiểm soát `[LOCK-01]` (`2A`), khóa `[LOCK-02..06]`, luật bản quyền IP 3.0, luật PDF bản Free có Watermark (`4A`), luật chuẩn UI/UX gọn đẹp và vòng lặp tự sửa tối đa 3 lượt (`5`).
- `rules/safelift3d_v4_physics_invariants.md` — Bảng định luật vật lý bất biến chuẩn SI & bảo toàn bất biến v3.3–v3.4.
- `specs/ui_ux_popup_overhaul_spec.md` — **Đặc tả chi tiết Đại tu UI/UX toàn bộ Popup & Menu điều khiển 3D** (sửa trực diện mọi lỗi trong Thư viện 3D, Gear Editor, Popover thanh trên/đáy, Drawer Tab 1–6).
- `specs/asset-manifest.schema.json` — JSON Schema chuẩn cho cặp `model.glb + manifest.json` (Port Protocol).
- `specs/example_shackle_25t.manifest.json` — Mẫu manifest cho phụ kiện treo (ma ní 25T).
- `specs/example_transformer_66t.manifest.json` — Mẫu manifest cho kiện hàng dự án (máy biến áp 66T).
- `plans/MASTER_PLAN_V4_3_PHASES.md` — Lộ trình 3 Pha mới trên nền v3.4: **Pha 1 (Đại tu UI/UX Popup & Menu 3D)** → **Pha 2 (Xưởng `/studio/` 5 trạm & Port Protocol)** → **Pha 3 (Đồ họa thích ứng GPU `3A` & Vật lý thật AAA 100%)**.
- `plans/CONTEXT_ADDENDUM_V4.md` — Đoạn tóm tắt cập nhật đồng thời cả mốc v3.2–v3.4 lẫn định hướng v4.0 vào `auto_memory/CONTEXT.md`.
- `tests_templates/golden_physics_invariants.spec.js` — Bộ khung Golden Test (Vitest) khóa chặt bất biến vật lý v3.4 + v4.0.
- `tests_templates/e2e_aaa_visual_self_check.spec.js` — Bộ khung kiểm thử Chromium thật (Playwright) tự động đo lỗi UI/UX popup (cấm nút/input dài bất thường, cấm che lấp viewport, 0 trộn ngôn ngữ VI/EN, 0 lỗi console).

## 3 bước chạy ngay
1. **Giải nén gói này** vào thư mục `docs/v4_upgrade_kit/` trong dự án đang ở nhánh `main` (v3.4).
2. **Mở Antigravity**, copy toàn bộ nội dung `docs/v4_upgrade_kit/01_MASTER_BOOTSTRAP_PROMPT.md` dán vào khung chat.
3. Antigravity sẽ tự dò thư mục luật của bộ Auto Start Kit, cài đặt bộ quy tắc v4, đồng bộ lại `CONTEXT.md` lên mốc v3.4, tạo backup và trình bạn kế hoạch chi tiết trước khi chạy lần lượt **Pha 1 → Pha 2 → Pha 3**.
