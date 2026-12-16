# SafeLift3D v9.0 — Tactical Industrial UI, Physics/Perf Gate & Memory Hygiene

- **STATUS:** `DONE (AWAITING FOUNDER APPROVAL)` — Nhánh `feat/safelift3d-v9-0-tactical-ui` (trên nền `v8.8 / v8.9`), **`[LOCK-01..06]` KHÓA CỨNG (`V90_VS_V89_LOCK_DIFF = 0`)**:

## 1. Hạng mục Đã Hoàn Tất trên Nhánh `v9.0`
- [x] **UI/UX Pha 1 — Design System "Maritime Command & Steel" (`src/styles/tactical_ui_v9.css` `226L`):** Bảng màu Dark Command (`#0B111A`, `rgba(15,23,36,0.82)`, `blur(12px)`, Safety Amber `#F59E0B`, Radar Cyan `#38BDF8`) & Light Blueprint (`#EEF2F6`, `#D97706`, `#0284C7`), typography `tabular-nums`, WCAG AA `>= 4.5:1`.
- [x] **UI/UX Pha 2 — Tinh gọn 6 Tab, Popover & Dock (`src/styles/tactical_panels_v9.css` `148L`, `src/ui/TabVisualPolishV9.js` `151L`):** Sub-Card có khoảng thở, gom tinh chỉnh sâu (Tab 1/4/6) vào `<details>`, Popover kính mờ `max-width: 340px`, Top Bar/Dock LED `6px`, Telemetry HUD 3×2.
- [x] **UI/UX Pha 3 — Đồng bộ Trang Công Khai & Ánh sáng Giờ VN 1 chạm:** Đồng bộ token sang `landing.css`, `academy.css`, `academy_sts_lab.css`; hiện rõ nút `🌤️ Giờ VN & Đồ Họa` trên Top Bar / `VisualContrastPopover.js`; PASS `116/116` Vitest, `16/16` E2E, `test:aaa` (`0` vi phạm), 5 ảnh `artifacts/v90_ui_polish_audit/`.
- [x] **Physics/Perf Pha 0.1b — Cổng đo Hiệu năng & Guard báo cáo (`scripts/perf/*`, `scripts/run_physics_gate.mjs`, `scripts/run_perf_browser.mjs`):** Warm-up + trung vị `N=5` + `calib <= 1.3`, phân định `PASS / FAIL / INCONCLUSIVE`, giữ cứng ngưỡng `p95 <= 4.0 ms/frame` (đo thực `2.58 ms`), tách `npm run test:perf:browser`, chặn commit báo cáo `physics_report.md` cũ/FAIL.
- [x] **Physics/Perf Pha 0.2 — Đối chiếu Chaos Fuzzer HEAD, Bisect & Fleet-Pair Audit (`CHAOS_PHYSICS_AUDIT_V80.md` Mục 5–6, `0` chạm `src/`):** Đối chiếu HEAD `13/24` vs `FINAL_V82` `21/24` (`0/24` lệch tất định); bisect xác định 3 commit gây hồi quy (`17a54fb` v8.6B, `d4ab01f` v8.7.2, `5cb0a15` v8.9 xóa nhầm `bus.obj`); dựng Fleet-Pair Static Audit `142` cặp (`117/142` ĐỎ làm baseline trước khi sửa `src/`).
- [x] **Quy hoạch Dung lượng & Bộ nhớ `auto_memory/_SEND_TO_GEMINI/`:** Dọn `>14.7 GB` backup/artifact cũ (chỉ giữ 2 `.zip` mới nhất & artifact `v9.0` + JSON), gom báo cáo 1 lần vào `auto_memory/archive/`, nâng cấp `npm run sync:gemini` xuất đúng **5 file chuẩn không trùng lặp** cho Gemini Web (`0` chạm `src/`).

---

## 2. Tóm tắt 2 Mốc Liền Trước (`v8.9` & `v8.8`)
- **SafeLift3D v8.9 — Gỡ Tiêu chuẩn Trả phí & Chuẩn hóa Miễn trừ Giáo dục (`d42287b..3503d21`):**
  - Tạo từ điển nhãn tham khảo trung tính `src/core/NeutralStandardsLabels.js`, đổi tên `DnvFourPointLift.js → FourPointLiftReference.js`, gỡ 100% tham chiếu tiêu chuẩn trả phí (`ASME`, `BTH-1`, `ISO 3874`, `DNV`, `EN`, `OSHA`, `LEEA`, `FEM`, `BS`, `CIRIA`...) khỏi UI/code/PDF/SEO (khóa tự động bằng `test/ip_and_trademark_guard.test.js`), giữ nguyên tiêu chuẩn container hàng hải (`ISO 668 / 6346 / 1161 / 1496 / CSC / IMDG`) và thống nhất `EngineeringDisclaimer.js`.
- **SafeLift3D v8.8 — Full-Viewport Industrial UX, 6-Family STS Showcase & Painted-On 3D Stencil (`MERGED main`, tag `stable-v8.8-fullwidth-ux-stencil-story`, LIVE `safelift3d.com`):**
  - Giao diện tràn màn hình `max-width: none`, Phòng Lab 3D STS `calc(100vh - 110px)` (`>= 78%`), 6 ảnh `public/images/sts-thumbs/` mở nhanh ngay màn đầu `/academy/`, câu chuyện 14 năm khu vực cảng nước sâu Cái Mép (0% `CMIT`/`E-E-A-T`/PII), chữ sơn phun 3D trong suốt `BrandDecalHelper.js`.

*(Lịch sử kế hoạch chi tiết các mốc `v8.0 → v8.6` được lưu trữ tại `auto_memory/archive/PLAN_ARCHIVE_V8.md`).*
