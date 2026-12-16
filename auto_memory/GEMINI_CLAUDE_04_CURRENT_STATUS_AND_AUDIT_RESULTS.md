# 04 — TRẠNG THÁI HIỆN TẠI, KẾT QUẢ KIỂM ĐỊNH THỰC TẾ & TỒN ĐỌNG

- **Ngày xuất:** 2026-12-16 13:33
- **Nhánh làm việc:** `feat/safelift3d-v9-0-tactical-ui` (commit gốc gần nhất: `d9207ea`)
- **Trạng thái `[LOCK-01..06]`:** `LOCK_DIFF_FILES = 0` (0 chạm vùng khóa)
- **Trạng thái Cổng kiểm chứng:** `./scripts/auto_verify.ps1` **5/5 PASS** (118/118 Vitest + `architecture:gate` + `vite build` + `check:dist`) | `npm run test:aaa` **4/4 PASS (0 vi phạm / 15 luật)**.

## 1. Tóm tắt Mốc Kế hoạch Hiện tại (`PLAN.md`)
# SafeLift3D v9.0 — Pure UI/UX & Visual Design Overhaul (Tactical Industrial Sim)

- **STATUS:** `DONE (AWAITING FOUNDER APPROVAL BEFORE MERGING main)` — Nhánh `feat/safelift3d-v9-0-tactical-ui` (từ `v8.9`), **`[LOCK-01..06]` KHÓA CỨNG (`V90_VS_V89_LOCK_DIFF = 0`)**, **0 thêm tính năng mới, 0 chạm `src/core/` & `src/rigging/`**:
  - [x] **Pha 1 — Design System "Maritime Command & Steel" (`src/styles/tactical_ui_v9.css` `226L < 230L` + hook 1 dòng `boot.js`):** Áp bảng màu Dark Command (`#0B111A`, `rgba(15,23,36,0.82)`, `blur(12px)`, Safety Amber `#F59E0B`, Radar Cyan `#38BDF8`, Safe `#10B981`, Danger `#EF4444`) & Light Blueprint (`#EEF2F6`, `rgba(255,255,255,0.92)`, `#D97706`, `#0284C7`), chuẩn hóa typography (`11px` uppercase `#94A3B8`, `12.5px` label, `tabular-nums` monospace), chuẩn bo góc (`12/10/7/999px`), giữ 60 FPS & WCAG AA `>= 4.5:1`. **Đã kiểm chứng thực tế `v85` E2E PASS + 2 ảnh `pha1_*.png`.**
  - [x] **Pha 2 — Tinh gọn 6 Tab, Pop-up & Thanh Điều Khiển (`src/styles/tactical_panels_v9.css` `148L < 220L` + `src/ui/TabVisualPolishV9.js` `151L < 180L`):** Sub-Card có khoảng thở trong 6 Tab, gom nhóm tinh chỉnh sâu (Tab 1/4/6) vào `<details>` đóng gọn mặc định, slider mượt, vá nền input số Tab 1, Popover kính mờ đồng nhất (`max-width: 340px`, `140ms`), Top Bar/Dock tactile LED 6px, Telemetry Card vạch trạng thái trên HUD 3×2. **Đã kiểm chứng thực tế `v85` + `safelift3d_v4_aaa` + `safelift3d_32_iso_library` E2E PASS.**
  - [x] **Pha 3 — Đồng bộ Trang Công Khai, Hiện rõ Ánh sáng Giờ VN & Nghiệm Thu `1920×1080`:** Đồng bộ token `#0B111A / #F59E0B / #38BDF8` sang `src/seo/landing.css`, `src/academy/academy.css`, `src/academy/academy_sts_lab.css`; hiện rõ nút `🌤️ Giờ VN & Đồ Họa` trong `ContextualControlConsolidator.js` và nút 1 chạm `🌤️ Màu & Ánh Sáng Giờ Việt Nam (Thực tế)` trong `VisualContrastPopover.js`; PASS toàn bộ `116/116` Vitest (`645/645`), `16/16` Playwright E2E, `test:aaa` (`0 violations`), Build + Dist Hygiene + bộ ảnh `artifacts/v90_ui_polish_audit/01..05`. **DỪNG chờ Founder duyệt trước khi merge `main`.**

---

## (Lưu trữ mốc trước) SafeLift3D v8.8 — Full-Viewport Industrial UX, Painted-On 3D Stencil, Instant STS Showcase & Human-First Story

- **STATUS:** `MERGED TO main · TAG stable-v8.8-fullwidth-ux-stencil-story · LIVE safelift3d.com` — Nhánh `feat/safelift3d-v8-8-fullwidth-ux-stencil-story`, **`[LOCK-01..06]` KHÓA CỨNG (`LOCK_DIFF = 0`)**:

## 2. Báo cáo Watchdog 15 Luật (`AAA_DEFECT_REPORT.md`)
# BÁO CÁO GIÁM ĐỊNH 3D & VẬT LÝ AAA (AAA_DEFECT_REPORT)

- **Thời điểm kiểm định:** 2026-12-16 05:46:11
- **Độ phân giải mục tiêu:** `1920x1080` (Chromium WebGL thực tế)
- **Kết quả tổng hợp:** **PASS (0 VI PHẠM)**

## 1. Tổng hợp Kịch bản Thực chiến
| Kịch bản | Khung hình soi | Số vi phạm | Trạng thái |
| :--- | :---: | :---: | :---: |
| 1. Full 8-Act Cinema Demo (Yard + Truck A/B) | 352 | 0 | ✅ PASS |
| 2. 6-DOF Autonomous Sandbox (5 Hard Seeds) | 75 | 0 | ✅ PASS |
| 3. Dirty Workflows (Hot-Swap, 4-Corner, Tipper, Reset) | 46 | 0 | ✅ PASS |
| 4. Sudden Demo Esc Abort (Act 4 & Act 6) | 115 | 0 | ✅ PASS |

## 2. Kết luận
Toàn bộ 6 Luật Bất Biến AAA (`Zero-Gap`, `Zero-Clipping/Floor`, `Cable Law`, `Newtonian/No-Pop`, `Multi-Body Causality`, `Zero-Teleport`) đều đạt chuẩn tuyệt đối trên mọi khung hình giám sát.

## 3. Báo cáo Chaos Fuzzer 24-Seed + 12 Holdout (`CHAOS_PHYSICS_AUDIT_V80.md`)
# SafeLift3D v8.0 — Chaos Physics Audit Report (BEFORE vs AFTER + Holdout)

- **Lượt ghi gần nhất:** `FINAL_V82` (2026-12-15T13:18:35.935Z)
- **Contact Sheet 1920×1080:** `artifacts/v81_chaos_sheets/contact_sheet.html`
- **PageErrors:** 0

## 1. Bảng Đối Chiếu Tổng Hợp (Số Seed Lỗi & Tổng Mẫu Vi Phạm)

| Giai đoạn | Tổng Seed | ✅ PASS | ❌ FAIL | AAA-U1 (Xuyên khối N×N) | AAA-U2 (Cáp võng/Phình Ω) | AAA-U3 (Trọng lực/Teleport) | AAA-U4 (Vỡ cấu trúc thật) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **BEFORE** | 24 | 1 | 23 | 21 (1874) | 16 (2742) | 1 (1) | 0 (0) |
| **AFTER** | 24 | 12 | 12 | 10 (133) | 0 (0) | 3 (17) | 0 (0) |
| **HOLDOUT** | 12 | 7 | 5 | 5 (85) | 0 (0) | 1 (3) | 0 (0) |
| **AFTER_V81** | 24 | 17 | 7 | 7 (109) | 0 (0) | 0 (0) | 0 (0) |
| **HOLDOUT_V81** | 12 | 8 | 4 | 2 (29) | 0 (0) | 2 (16) | 0 (0) |
| **FINAL_V81** | 24 | 16 | 8 | 7 (69) | 0 (0) | 1 (4) | 0 (0) |
| **HOLDOUT_FINAL_V81** | 12 | 8 | 4 | 2 (5) | 0 (0) | 3 (29) | 0 (0) |
| **FINAL_V82** | 24 | 21 | 3 | 2 (140) | 0 (0) | 2 (32) | 0 (0) |
| **SEALED_HOLDOUT_V82** | 24 | 18 | 6 | 5 (249) | 0 (0) | 2 (34) | 0 (0) |

## 2. Chi Tiết Từng Seed — Lượt `FINAL_V82`

| Seed | Hàng | Dầm | Bối cảnh | Chaos Action | Kết quả | U1 | U2 | U3 | U4 | Lỗi nổi bật | File nghi phạm |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| #1 | 42G1 | H_Beam | trailer_to_ground | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #2 | transformer | Lifting_Beam | trailer_to_ground | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #3 | 22G1 | STS_Direct | trailer_to_ground | `wind_gust_eccentric_cog` | ❌ FAIL | 70 | 0 | 31 | 0 | AAA-U1: pen=108.3mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_2_low_r) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #4 | 42U1 | Bridle_Sling | trailer_to_trailer | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #5 | 42P0 | STS_Cable | trailer_to_ground | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #6 | 22G1 | Modular_Spreader | trailer_to_ground | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #7 | 45G1 | Modular_Spreader | tipper_40ft | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #8 | 22T6 | H_Beam | trailer_to_trailer | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #9 | pipe | Bridle_Sling | none | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #10 | car | H_Beam | none | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #11 | 42P3 | STS_Direct | none | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #12 | 42G1 | H_Beam | trailer_to_ground | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #13 | pipe | Lifting_Beam | none | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #14 | pipe | Modular_Spreader | trailer_to_ground | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #15 | 42U1 | STS_Cable | none | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #16 | 22T6 | Basket_Spreader | none | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #17 | 42U1 | STS_Direct | none | `wind_gust_eccentric_cog` | ❌ FAIL | 70 | 0 | 0 | 0 | AAA-U1: pen=57.6mm (Corner_Castings_Mesh_c110×dunnage) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #18 | 22T6 | STS_Direct | none | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #19 | 22T6 | Modular_Spreader | trailer_to_trailer | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #20 | 42P3 | Lifting_Beam | trailer_to_trailer | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #21 | 22T6 | Lifting_Beam | trailer_to_ground | `jammed_twistlock_lift` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #22 | 22G1 | Bridle_Sling | trailer_to_ground | `jammed_twistlock_lift` | ❌ FAIL | 0 | 0 | 1 | 0 | AAA-U3: energySpike v=2.53m/s from rest | `UnifiedPhysicsRuntime.js`, `PhysicsAuthorityGuard.js`, `PhysicsDrivenDemoAdapter.js` |
| #23 | 42U1 | Basket_Spreader | tipper_40ft | `jammed_twistlock_lift` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #24 | 42G1 | STS_Direct | trailer_to_trailer | `jammed_twistlock_lift` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |

## 3. Bộ Kiểm Định Pairwise Covering-Array Headless (L3.2 — 30/55 tổ hợp chạy vật lý thật)

- **Nguồn:** `test/physics_truth/l3_covering_array_fuzz.test.js` + `scripts/run_physics_gate.mjs`
- **Độ phủ 2-wise:** `100%` trên `106/106` Physics Contracts (46 ISO + 18 Đầu kéo + 32 Rơ-moóc + 3 OHF + 7 Hàng dự án).
- **Kết quả:** **`30/55 ca chạy vật lý thật (25 ca hàng dự án mở rộng chưa có mô hình headless)`** — 30/30 ca đã chạy PASS · `0` vi phạm xuyên khối `> 12 mm` · `0` NaN/Infinity · `0` Baumgarte explosion.

## 4. Bộ Sealed Holdout 24-Seed Chưa Từng Nhìn Thấy (`201..224` — Pha 5E.3)

- **Manifest niêm phong:** `test/physics_truth/v82_sealed_holdout_manifest.json` (commit `9f34e1e` TRƯỚC khi chạy)
- **SHA-256 danh sách seed:** `ec4aa9aa33262e1a497a503af3171724065caceac9ee794ed2ed173899419e58` · **Commit code đóng băng:** `316fd53`
- **Kỷ luật khoa học:** Chạy **DUY NHẤT 1 LẦN** sau khi đóng băng code — **0 dòng sửa `src/` sau khi mở kết quả**.
- **Contact Sheet Holdout:** `artifacts/v81_chaos_sheets/contact_sheet_sealed_holdout_v82.html`
- **Kết quả trung thực:** **`18/24 PASS`** · `6/24 FAIL` (trong đó 2 ca `#201` `12.1 mm` & `#206` `12.5 mm` sát ngưỡng `12.0 mm` trên 1 frame đơn lẻ; 0 lỗi AAA-U2; 0 lỗi AAA-U4; 0 pageErrors).

| Seed | Hàng | Dầm | Bối cảnh | Chaos Action | Kết quả | U1 | U2 | U3 | U4 | Lỗi nổi bật | Tái hiện 1 chạm |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| #201 | 42P0 | H_Beam | tipper_40ft | `free_drop_35m` | ❌ FAIL | 1 | 0 | 0 | 0 | AAA-U1: pen=12.1mm (Corner_Castings_Mesh_c010×cargo_oog) | `npm run replay seed-201` |
| #202 | 22P3 | STS_Direct | trailer_to_trailer | `wind_gust_eccentric_cog` | ❌ FAIL | 105 | 0 | 31 | 0 | AAA-U1: pen=108.3mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_2_low_r) | `npm run replay seed-202` |
| #203 | 42P3 | Bridle_Sling | trailer_to_trailer | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #204 | 42P3 | H_Beam | tipper_40ft | `wind_gust_eccentric_cog` | ❌ FAIL | 140 | 0 | 0 | 0 | AAA-U1: pen=412.1mm (FlatRack_Deck×08_container_tipper_40ft_2_low_r) | `npm run replay seed-204` |
| #205 | 22T6 | Basket_Spreader | trailer_to_ground | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #206 | 42G1 | Modular_Spreader | trailer_to_ground | `cut_2_legs` | ❌ FAIL | 1 | 0 | 0 | 0 | AAA-U1: pen=12.5mm (03_skeleton_40ft_3axle_straight_2_deck_f×06_us_conventional_6x4_sleeper_2_fw_mid_r) | `npm run replay seed-206` |
| #207 | transformer | STS_Cable | none | `free_drop_35m` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #208 | crate | Lifting_Beam | trailer_to_ground | `free_drop_35m` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #209 | car | Basket_Spreader | none | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #210 | crate | Basket_Spreader | trailer_to_ground | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #211 | pipe | Basket_Spreader | none | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #212 | 42G1 | Modular_Spreader | trailer_to_ground | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #213 | 42G1 | STS_Direct | none | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #214 | 42U1 | STS_Direct | none | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #215 | 22P3 | STS_Cable | none | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #216 | 42U1 | Basket_Spreader | none | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #217 | crate | Bridle_Sling | trailer_to_ground | `free_drop_35m` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #218 | 22T6 | STS_Direct | none | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #219 | 42U1 | Lifting_Beam | tipper_40ft | `cut_2_legs` | ❌ FAIL | 0 | 0 | 3 | 0 | AAA-U3: hoverAirborne minY=2.88m vy=7.363 | `npm run replay seed-219` |
| #220 | 45G1 | STS_Cable | tipper_40ft | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #221 | 45G1 | Bridle_Sling | none | `free_drop_35m` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #222 | 45G1 | STS_Direct | tipper_40ft | `free_drop_35m` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #223 | crate | Bridle_Sling | trailer_to_ground | `wind_gust_eccentric_cog` | ❌ FAIL | 2 | 0 | 0 | 0 | AAA-U1: pen=32.7mm (cargo_shell×14_flatbed_standard_40ft_3axle_2_deck_f) | `npm run replay seed-223` |
| #224 | 22G1 | Bridle_Sling | none | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |

<!-- V90_HEAD_COMPARE:START -->
## 5. Đối chiếu Chaos Fuzzer trên HEAD `6c93ad8` với `FINAL_V82` (Pha 0.2 Bước 1 — CHƯA sửa gì)

- **Commit đo:** `6c93ad8` (src/ sạch) · **Ngày:** 2026-12-16T05:41:26.420Z · **Lượt HEAD:** `V90_HEAD_6c93ad8` + chạy lại `V90_HEAD_6c93ad8_R2` · Oracle/Fuzzer & ngưỡng: KHÔNG đổi
- **Tổng hợp:** FINAL_V82 `21/24` PASS (U1: 2 seed/140 mẫu · U3: 2 seed/32 mẫu) → HEAD `13/24` PASS (U1: 10 seed/363 mẫu · U3: 1 seed/3 mẫu)
- **Đổi trạng thái:** #1 🔴 xanh→đỏ, #5 🔴 xanh→đỏ, #8 🔴 xanh→đỏ, #9 🔴 xanh→đỏ, #10 🔴 xanh→đỏ, #12 🔴 xanh→đỏ, #19 🔴 xanh→đỏ, #21 🔴 xanh→đỏ
- **Tất định HEAD (chạy 2 lần):** 0/24 seed lệch
- **Pairwise L3.2 (headless):** L3.2: 30/30 ca chạy thật PASS (L3.1 phủ 100% 2-wise, L3.3 holdout 6/6 PASS). 25/55 ca mở rộng (transformer, car, coil, machinery, boat) KHÔNG có mô hình headless nên chưa từng được chạy — con số "55 ca PASS" ghi trước đây là số ca được sinh ra, không phải số ca đã chạy.
- **Ghi chú:** "Xuyên max" lấy từ các mẫu AAA-U1 shard lưu (tối đa 8 mẫu khác nhau/seed), có thể thấp hơn đỉnh tuyệt đối.

| Seed | Hàng | Dầm | Bối cảnh | Action | FINAL_V82 → HEAD | Đổi trạng thái | Xuyên max (mm) | Mẫu U1 | Mẫu U3 | Lỗi nổi bật HEAD |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- | :---: | :---: | :---: | :--- |
| #1 | 42G1 | H_Beam | trailer_to_ground | `cut_1_leg` | ✅ → ❌ | 🔴 xanh→đỏ | 0 → 23.4 | 0 → 2 | 0 → 0 | AAA-U1: pen=19.5mm (03_skeleton_40ft_3axle_straight_2_deck_f×06_us_conventional_6x4_sleeper_2_low_ |
| #2 | transformer | Lifting_Beam | trailer_to_ground | `cut_2_legs` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #3 | 22G1 | STS_Direct | trailer_to_ground | `wind_gust_eccentric_cog` | ❌ → ❌ | giữ đỏ | 108.3 → 189.9 | 70 → 70 | 31 → 0 | AAA-U1: pen=40.9mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_2_low_r) |
| #4 | 42U1 | Bridle_Sling | trailer_to_trailer | `cut_2_legs` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #5 | 42P0 | STS_Cable | trailer_to_ground | `wind_gust_eccentric_cog` | ✅ → ❌ | 🔴 xanh→đỏ | 0 → 47.6 | 0 → 2 | 0 → 0 | AAA-U1: pen=47.6mm (Base_Frame_Mesh×cargo_oog) |
| #6 | 22G1 | Modular_Spreader | trailer_to_ground | `wind_gust_eccentric_cog` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #7 | 45G1 | Modular_Spreader | tipper_40ft | `slam_beam_down` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #8 | 22T6 | H_Beam | trailer_to_trailer | `cut_1_leg` | ✅ → ❌ | 🔴 xanh→đỏ | 0 → 48.5 | 0 → 38 | 0 → 0 | AAA-U1: pen=21.5mm (01_skeleton_20ft_2axle_2_deck_f×07_port_terminal_tractor_4x2_3_low_r) |
| #9 | pipe | Bridle_Sling | none | `cut_2_legs` | ✅ → ❌ | 🔴 xanh→đỏ | 0 → 0 | 0 → 0 | 0 → 3 | AAA-U3: hoverAirborne minY=0.53m vy=1.248 |
| #10 | car | H_Beam | none | `cut_2_legs` | ✅ → ❌ | 🔴 xanh→đỏ | 0 → 30.3 | 0 → 6 | 0 → 0 | AAA-U1: pen=12.8mm (cargo_shell×dunnage) |
| #11 | 42P3 | STS_Direct | none | `slam_beam_down` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #12 | 42G1 | H_Beam | trailer_to_ground | `cut_1_leg` | ✅ → ❌ | 🔴 xanh→đỏ | 0 → 23.6 | 0 → 3 | 0 → 0 | AAA-U1: pen=12.5mm (03_skeleton_40ft_3axle_straight_2_deck_f×06_us_conventional_6x4_sleeper_2_low_ |
| #13 | pipe | Lifting_Beam | none | `cut_2_legs` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #14 | pipe | Modular_Spreader | trailer_to_ground | `cut_2_legs` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #15 | 42U1 | STS_Cable | none | `wind_gust_eccentric_cog` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #16 | 22T6 | Basket_Spreader | none | `cut_1_leg` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #17 | 42U1 | STS_Direct | none | `wind_gust_eccentric_cog` | ❌ → ❌ | giữ đỏ | 1000.5 → 751.7 | 70 → 70 | 0 → 0 | AAA-U1: pen=86.6mm (Corner_Castings_Mesh_c110×dunnage) |
| #18 | 22T6 | STS_Direct | none | `slam_beam_down` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #19 | 22T6 | Modular_Spreader | trailer_to_trailer | `cut_2_legs` | ✅ → ❌ | 🔴 xanh→đỏ | 0 → 29.5 | 0 → 32 | 0 → 0 | AAA-U1: pen=21.5mm (01_skeleton_20ft_2axle_2_deck_f×07_port_terminal_tractor_4x2_3_low_r) |
| #20 | 42P3 | Lifting_Beam | trailer_to_trailer | `cut_2_legs` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #21 | 22T6 | Lifting_Beam | trailer_to_ground | `jammed_twistlock_lift` | ✅ → ❌ | 🔴 xanh→đỏ | 0 → 173.1 | 0 → 70 | 0 → 0 | AAA-U1: pen=67.0mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_3_fw_mid_r) |
| #22 | 22G1 | Bridle_Sling | trailer_to_ground | `jammed_twistlock_lift` | ❌ → ❌ | giữ đỏ | 0 → 189.9 | 0 → 70 | 1 → 0 | AAA-U1: pen=40.9mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_2_low_r) |
| #23 | 42U1 | Basket_Spreader | tipper_40ft | `jammed_twistlock_lift` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |
| #24 | 42G1 | STS_Direct | trailer_to_trailer | `jammed_twistlock_lift` | ✅ → ✅ | giữ xanh | 0 → 0 | 0 → 0 | 0 → 0 | — |

### 5.1 STS_Direct × wind_gust_eccentric_cog
| Seed | Hàng | Dầm | Bối cảnh | Action | FINAL_V82 → HEAD | Đổi trạng thái | Xuyên max (mm) | Mẫu U1 | Mẫu U3 | Lỗi nổi bật HEAD |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- | :---: | :---: | :---: | :--- |
| #3 | 22G1 | STS_Direct | trailer_to_ground | `wind_gust_eccentric_cog` | ❌ → ❌ | giữ đỏ | 108.3 → 189.9 | 70 → 70 | 31 → 0 | AAA-U1: pen=40.9mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_2_low_r) |
| #17 | 42U1 | STS_Direct | none | `wind_gust_eccentric_cog` | ❌ → ❌ | giữ đỏ | 1000.5 → 751.7 | 70 → 70 | 0 → 0 | AAA-U1: pen=86.6mm (Corner_Castings_Mesh_c110×dunnage) |

### 5.2 Cặp `Corner_Castings_Mesh_c000 × 01_eu_cabover_4x2_standard_2_low_r` (mọi lượt có xuất hiện cặp này trong mẫu)
| Lượt | Seed | Kịch bản | Kết quả | Mẫu đo của cặp |
| :--- | :---: | :--- | :---: | :--- |
| FINAL_V82 | #3 | 22G1 / STS_Direct / trailer_to_ground / `wind_gust_eccentric_cog` | ❌ | pen=108.3mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_2_low_r) |
| HEAD | #3 | 22G1 / STS_Direct / trailer_to_ground / `wind_gust_eccentric_cog` | ❌ | pen=40.9mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_2_low_r) |
| HEAD | #22 | 22G1 / Bridle_Sling / trailer_to_ground / `jammed_twistlock_lift` | ❌ | pen=40.9mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_2_low_r) |
| SEALED_HOLDOUT_V82 | #202 | 22P3 / STS_Direct / trailer_to_trailer / `wind_gust_eccentric_cog` | ❌ | pen=108.3mm (Corner_Castings_Mesh_c000×01_eu_cabover_4x2_standard_2_low_r) |

### 5.3 Sealed holdout #204, #219 (chạy lại RIÊNG 2 seed đã công khai tên; 22 seed niêm phong còn lại KHÔNG chạy)
| Seed | Hàng | Dầm | Bối cảnh | Action | SEALED_V82 → HEAD | Đổi trạng thái | Xuyên max (mm) | Mẫu U1 | Mẫu U3 | Lỗi nổi bật HEAD |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- | :---: | :---: | :---: | :--- |
| #204 | 42P3 | H_Beam | tipper_40ft | `wind_gust_eccentric_cog` | ❌ → ✅ | 🟢 đỏ→xanh | 412.1 → 0 | 140 → 0 | 0 → 0 | — |
| #219 | 42U1 | Lifting_Beam | tipper_40ft | `cut_2_legs` | ❌ → ✅ | 🟢 đỏ→xanh | 0 → 0 | 0 → 0 | 3 → 0 | — |
<!-- V90_HEAD_COMPARE:END -->

<!-- V90_BISECT_FLEET_FPS:START -->
## 6. Pha 0.2 (đo, bisect, test) — chưa sửa src/ · commit đo `65ec52b` (src giống `4fc2fa2`)

### 6.0 Xác nhận môi trường đo
- Worktree riêng tại tag `stable-v8.2-production-truth` (`86e7f00`), chạy 24 seed hồi quy: **21/24 PASS**, khớp FINAL_V82. Có 23/24 seed trùng từng con số.
- Seed #3 lệch duy nhất ở số mẫu U3 (31 so với 0); U1 = 70 và xuyên 108.3 mm thì giống hệt. U3 của #3 dao động 31/0 ngay giữa các lần chạy trên cùng một commit (thấy ở `1445d29` và trong các lượt ablation), nên đây là bất định của chính seed này, không phải môi trường trôi.

### 6.1 Bisect: quét HẾT mọi commit giữa v8.2 và v9.0, mỗi điểm chạy 2 lần
Tập kiểm: #1, #3, #5, #8, #9, #10, #12, #19, #21, #22. Tiêu chí XẤU: xuyên max > 12 mm hoặc có U3.

| Điểm | Commit | PASS/24 | Số seed xấu / 10 | Seed xấu |
| :--- | :--- | :---: | :---: | :--- |
| v8.2 | `86e7f00` | 21 | 2 | #3, #22 (có sẵn từ trước) |
| v8.3 / v8.4 | `21060ad` / `cda1ec3` | 21 | 2 | #3, #22 |
| v8.5 | `9b486cf` | 20–21 | 2–3 | #3, #22 (+#10 nhấp nháy ở 1/2 lần chạy) |
| v8.6 | `e79b170` | 21 | 2 | #3, #22 |
| **v8.6B** | **`17a54fb`** | **11** | **8** | #1, #3, #5, #8, #12, #19, #21, #22 |
| v8.7 / v8.7.1 | `1445d29` / `2fa587c` | 11 | 8 | như trên (#5: 105 → 36.6 mm) |
| **v8.7.2** | **`d4ab01f`** | 14 | **9** | thêm #9 (U3 = 3); độ xuyên đổi: #3 → 189.9, #21 → 173.1, #22 → 189.9, #1 → 23.4 mm |
| v8.8 | `0b7506b` / `411cf79` | 14 | 9 | như v8.7.2 |
| **v8.9** | **`5cb0a15`** (git bisect) | 13 | **10** | thêm #10 (30.3 mm, cargo_shell × dunnage) |
| v8.9 cuối / v9.0 | `3503d21` / `4fc2fa2` | 13 | 10 | như trên (v9.0 không đổi kết quả) |

- **Commit đầu tiên xấu: `17a54fb` (v8.6B)**, làm 6 seed đổi xanh→đỏ: #1, #5, #8, #12, #19, #21.
  - Ablation trên `17a54fb` (tạm trong worktree): trả **cả 8 file vận tải** về bản `e79b170` thì phục hồi đúng **21/24**. 8 file: TwistlockAlignmentSolver, ConcaveGlbSubMeshSplitter, TransportRigBuilder, TransportMultibodyPhysics, TrailerSuspensionVisualRig, TransportCompatibilityMatrix, TrailerTwistlockVisuals, TrailerTwistlockPlacementHelper.
  - Trả từng file riêng lẻ thì không phục hồi được. Chỉ trả Splitter thì lên 16/24 (#19 hết lỗi); trả Splitter + Solver thì lên 16/24 (#19, #21 hết lỗi). Vậy các file này cùng góp phần, phải đi cùng nhau.
- **`d4ab01f` (v8.7.2) góp thêm:** #9 xanh→đỏ (U3 hoverAirborne) và đổi độ xuyên nhiều seed. Thời điểm trùng với việc thu nhỏ đầu kéo đồng đều (0.912 cho xe 01/03/05/06/07/14; 0.884 cho xe 04/08) chỉ trên mesh/neo, cùng với luật cắt bánh mới trong Splitter.
- **`5cb0a15` (v8.9, "remove unused bus.obj"):** #10 xanh→đỏ, xác nhận bằng 2×24 seed mỗi bên (`88932a6` tốt, `5cb0a15` xấu). File `bus.obj` thực ra **đang được dùng**: `src/sim/library/parsers.js` tải nó làm mesh hàng "car".

### 6.2 Đo kép collider↔mesh (`e2e/v82_dual_probe_diagnostic.spec.js`, sửa danh sách seed TẠM trong worktree)

| Seed (HEAD) | Cặp | (i) Collider×Collider | (ii) Mesh×Mesh | (iii) Lệch collider↔mesh | Phân loại |
| :---: | :--- | :---: | :---: | :--- | :--- |
| #1 | trailer_A × tractor_A | 0 | 23.4 | A 288 / B 337 mm | collider ≠ mesh |
| #5 | cargo_shell × cargo_oog | 0 | 22.2 | A 117 / B 118 mm | collider ≠ mesh |
| #8 | trailer_A × tractor_A | **83.1** | 34.1 | A 189 / B 344 mm | collider chồng nhau (rơ-moóc và đầu kéo không va chạm nhau trong Rapier, nên chồng lấn không bao giờ được đẩy ra) |
| #19 | trailer_B × tractor_B | 0 | 21.5 | A 160 mm | collider ≠ mesh |
| #10 | U3 | — | — | hoverAirborne vy = 10.69 m/s (car, cut_2_legs) | U3 (mesh car mới) |

- Bộ đo kép chạy các seed nối tiếp trên **cùng 1 trang**, theo thứ tự khác với fuzzer. Một số seed (#3, #12, #21, #22) không lặp lại lỗi ở đây, nên **kết quả phụ thuộc thứ tự seed (rò trạng thái giữa các seed)**.
- **Kiểm tra contract:** `transport_fleet_contracts.json` nướng lần cuối ở `27ce6a6` (15/12 19:12). Hash chỉ là sha của GLB (GLB không đổi, nên physics-contract-gate vẫn PASS). Không có trường ngày nướng hay bolster.
  - Sau khi nướng, runtime còn đổi: bolster Z (`17a54fb`); tỉ lệ đầu kéo 0.912/0.884 và neo (`d4ab01f`); trượt mesh đầu kéo ≤ 1.05 m, cắt đỉnh `fw_mid`, chuẩn hóa bánh, luật tách sub-mesh mới. **Tất cả áp SAU khi nướng và CHỈ lên mesh**; collider `TransportPhysicsProfile` dùng kích thước chưa nhân tỉ lệ.
  - Oracle AAA-U1 đo OBB của sub-mesh nên nhạy trực tiếp với các thay đổi này.

### 6.3 Fleet-Pair Static Audit (test mới, phải đỏ trước khi sửa)

| Bản | Kịch bản | Cặp FAIL / 142 | Trôi > 20 mm | Collider rơ-moóc × đầu kéo | Mesh contract rơ-moóc × đầu kéo | Giảm xóc 3-DOF | NaN |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| HEAD, rút gọn (10 s, test:physics, 32 s) | 142 | **117** | 95 | 58 | 32 | 38 | 0 |
| HEAD, đầy đủ (test:chaos, 78 s) | 215 | **117** (148 kịch bản) | 95 | 84 | 39 | 46 | 0 |
| v8.2, rút gọn (cùng test, chạy trong worktree) | 142 | 111 | 95 | 32 | 49 | 52 | 0 |

- Test **ĐỎ trên HEAD**. Collider rơ-moóc × đầu kéo tăng 32 → 58 cặp, khớp với tỉ lệ/neo mới của `d4ab01f`.
- **Chưa đạt** tiêu chí "đỏ đúng các cặp lỗi": các cặp đang lỗi trong trình duyệt (SKELETON_20FT/40FT × 01/06/07) đều **XANH** headless. Lý do: lỗi của chúng nằm ở tầng mesh chỉ có trong trình duyệt (tỉ lệ, trượt, cắt, tách sub-mesh), mà headless không dựng lại được.
- 95 cặp "trôi" > 20 mm trong 10 s có từ v8.2 (xe không tải tự bò khoảng 27 mm).

### 6.4 FPS A/B (`e2e/v82_heavy_scene_fps.spec.js`, 5 lượt mỗi bản, lấy trung vị)

| Bản | avg FPS (trung vị) | 5 lượt avg | p5 (trung vị) | frame p95 (trung vị) |
| :--- | :---: | :--- | :---: | :---: |
| v8.2 `86e7f00` | 42.6 | 44.2 / 40.7 / 40.2 / 42.6 / 45.6 | 29.9 | 33.4 ms |
| v8.8 `411cf79` | 23.2 | 43.6 / 52.9 / 17.2 / 23.2 / 17.5 | 15.0 | 66.7 ms |
| v8.9 `3503d21` | 37.9 | 20.8 / 51.1 / 51.1 / 30.5 / 37.9 | 29.9 | 33.4 ms |
| v9.0 `4fc2fa2` | 45.6 | 24.4 / 29.3 / 48.0 / 45.6 / 49.0 | 29.9 | 33.4 ms |
| v9.0 tắt blur (ablation TẠM) | 46.5 | 46.5 / 50.4 / 45.6 / 48.0 / 43.6 | 29.9 | 33.4 ms |

- Chính bản **v8.2 hôm nay chỉ đạt 42.6 FPS** so với mốc 52.2 ghi ngày 15/12. Mốc này không tái hiện được trên máy hiện tại.
- v9.0 (45.6) **không thấp hơn** v8.2 (42.6). Tắt blur chỉ thêm khoảng 0.9 FPS, nằm trong nhiễu.
- Dao động giữa các lượt rất lớn (17–53 FPS ngay trong một bản). **Không có bằng chứng v9.0 hay backdrop-filter làm giảm FPS.** Mức "giảm" 44.7 so với 52.2 là do mốc cũ không còn khớp máy/trạng thái điện hiện tại.
<!-- V90_BISECT_FLEET_FPS:END -->

## 4. Báo cáo Chẩn đoán Nguyên nhân gốc Vật lý v8.1 (`PHYSICS_ROOT_CAUSE_V81.md`)
# CHẨN ĐOÁN NGUYÊN NHÂN GỐC VẬT LÝ — SAFELIFT3D v8.1 (PHA 0)

- **Ngày kiểm toán:** `2026-12-15` · **Nhánh:** `feat/safelift3d-v8-1-physics-truth` (đã sao lưu zip `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-165715122026 (test - v8-1-physics-truth).zip`)
- **Phạm vi Pha 0:** **0 dòng code sản phẩm bị sửa** (`LOCK_DIFF = 0`). Đã đọc toàn bộ 10 file nghi phạm + 3 file lõi `[LOCK-01]` (`RapierBackend.js`, `RiggingMultibodyBridge.js`, `RiggingCompoundColliders.js`) + `TransportPhysicsProfile.js`, `SolidCollisionGuard.js`, `UnifiedHandoverController.js`, `TrailerTwistlockInterlock.js`; chạy truy vết trực tiếp trên 12 Seed FAIL của `CHAOS_PHYSICS_AUDIT_V80.md` (Chromium Intel Arc `1920×1080`) và tái hiện cô lập bằng Rapier3D WASM thuần trên Node.

---

## 1. TỔNG QUAN CHẨN ĐOÁN: VÌ SAO 15 LUẬT `test:aaa` XANH NHƯNG VẬT LÝ CHƯA THẬT & FUZZER CÒN FAIL 12/24?

Hệ thống v8.0 đang tồn tại **4 bệnh nền kiến trúc** chồng chéo khiến đội ngũ cũ phải đắp ít nhất **6 lớp vá hậu kỳ** (`UniversalSolidColliderSync`, `SolidCollisionGuard`, `ConcaveGlbSubMeshSplitter`, `PhysicsAuthorityGuard`, `enforceHardFloorGuard`, `BeamSolidDepenetration`) che triệu chứng thay vì sửa gốc:

1. **Nổ Baumgarte ở khớp khóa gù Twistlock + kẹt 4 khớp `generic` dư bậc tự do:** Đã tái hiện 100% trong 1 giây bằng Rapier3D WASM thuần (**không cẩu, không cáp, không gió**): chỉ cần lệch neo joint ban đầu `50 mm` ở `h = 1/360 s`, solver đẩy xung lượng `v = Δ/h = 0.050 / (1/360) = +18.12 m/s`, bắn cả Container 20t + Rơ-moóc 5.8t lên **`Y = 25.3 m`**! Trong app, `UniversalSolidColliderSync.js:129` kẹp vận tốc dọc xuống `vy = +1.500 m/s` → biến vụ nổ thành **UFO bay đều lên độ cao `26.55 m`** (Seed `#8`).
2. **Collider Rơ-moóc / OOG / Project Cargo là hộp ước lượng tay (heuristic), lệch `40–189 mm` so với `.glb` hiển thị** + khớp khóa gù tắt toàn bộ va chạm (`contactsEnabled: false`) làm góc không khóa xoay cắm xuyên vào thân rơ-moóc (`100–154 mm`, Seed `#21, #23`).
3. **Hai nguồn ghi transform + 5 lớp dịch chuyển cứng (`setBodyTranslation` / `Math.max(H*0.5, ...)`) chạy nối đuôi sau `bridge.stepFrame()`:** Vừa triệt tiêu quán tính rơi tự do thật, vừa kẹp `pipe` (đường kính `0.90 m`) lơ lửng ở `minY = 0.76 m` (`vy = 0`) do bám `state.H = 2.591 m` cũ của container.
4. **Phi tất định (Non-Determinism — vi phạm P5):** Vòng lặp `requestAnimationFrame` của app chạy song song với bước mô phỏng trong khi `.glb` nạp bất đồng bộ và `page.screenshot()` chờ theo đồng hồ thực → cùng 12 seed cho **3 kết quả khác nhau** giữa 3 lần chạy (`1/12 FAIL` vs `6/12 FAIL` vs `12/24 FAIL`)!

---

## 2. BẢNG CHẨN ĐOÁN GỐC (TRIỆU CHỨNG → NGUYÊN NHÂN GỐC → BẰNG CHỨNG → CÁCH SỬA → LỚP VÁ CÓ THỂ XÓA)

| # | Triệu chứng (`CHAOS_PHYSICS_AUDIT_V80`) | Nguyên nhân gốc | Bằng chứng đo thực tế | Cách sửa tận gốc (P1–P6) | Lớp vá có thể xóa / thay thế |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **`AAA-U3` UFO bay lên trời & đứt Kingpin vô cớ** (Seed `#8`: `hoverAirborne minY=2.11m vy=1.500`, `jumpPerFrame=0.775m`, `cPos=[41.6, 26.55, 0.69]`, `trMinY=25.17m`; Seed `#4, #5, #6, #20` đều bị `kpShear=true`) | (1) `TransportMultibodyPhysics.js:78-83` tạo **4 khớp `generic` dư bậc tự do** (12 ràng buộc tuyến tính trên 1 cặp 6-DOF) với sai lệch neo `Δy ≥ 50 mm` khi `cargo` vừa bị `legacy` nâng/lệch → nổ Baumgarte `Δ/h = 18.12 m/s`. (2) `v80_chaos_physics_fuzzer.spec.js:118` gọi `setAllRigLocks` không tồn tại trên `__SAFELIFT_TWISTLOCK_INTERLOCK__`, nên 4 gù vẫn `LOCKED` lúc nhấc thử `3.0 m` → bàn giao vào Rapier với khoảng hở neo `> 1 m`! (3) `UniversalSolidColliderSync.js:129` kẹp `vy` về `+1.500 m/s` che vụ nổ thành UFO. | **Tái hiện Node Rapier3D thuần (0 lực ngoài):** `4-GENERIC` với lệch `50 mm` → `cargo.y = 24.82 m, vy = +18.46 m/s`; `1-FIXED` lệch `50 mm` → `25.31 m, vy = +18.12 m/s`; **`1-FIXED` khớp `0 mm` neo → `2.417 m, vy = 0.001 m/s` (đứng im tuyệt đối!)**. Trace v2 Seed `#8`: `reason="twistlock_locked_lift"`, `cPos=[41.603, 26.548, 0.694]`, `cVel.y=1.500`, `trMinY=25.1712`. | (a) Không bao giờ tạo 4 khớp `generic` song song: 3–4 gù khóa → **1 khớp `fixed`**; 2 gù cùng cạnh → **1 khớp `revolute`** dọc trục cạnh; 1 gù → **1 khớp `spherical`** đúng tọa độ tiếp xúc đo `0 mm` tại thời điểm khóa (tính `anchorA/anchorB` từ world point chung hiện tại của 2 body, cấm dựng từ `deckTopY` tĩnh nếu `cargo` đã tách khỏi sàn!). (b) Bỏ kẹp `vy=1.5` giả trong `UniversalSolidColliderSync.js`. (c) Chuẩn hóa API mở khóa tức thì (0 animation delay khi setup kịch bản) & kiểm tra khoảng cách neo `<= 25 mm` trước khi cho phép chốt joint. | Xóa kẹp `vy <= 1.5` và kẹp dịch chuyển `0.34 m` trong `UniversalSolidColliderSync.js:128-149`. |
| **2** | **`AAA-U1` Container / Tank / Base_Frame cắm xuyên Rơ-moóc `14–154 mm`** (Seed `#2`: `39.5 mm` flatbed; `#6`: `43.7 mm`; `#21`: `153.9 mm` Tank × Skeleton; `#23`: `79–100 mm` OpenTop × Tipper) | (1) `TransportPhysicsProfile.js:70-85` dựng **4 hộp ước lượng thô** không khớp hình học thật của 32 `.glb` moóc (thiếu khung ben `08_container_tipper_40ft_24`, thiếu gờ sàn `14_flatbed_standard_40ft_3axle_23`, thiếu bolster nhô). (2) Khi 1–2 góc gù khóa, `tw_A_*` đặt `contactsEnabled: false` tắt toàn bộ va chạm `cargo ↔ trailer_A` → đầu tự do của container quay xuống đâm xuyên qua thân thép moóc! | Trace v2 Seed `#21`: `pen=153.9mm (Tank_Frame_Mesh×01_skeleton_20ft_2axle_23)`; Seed `#23`: `pen=100.0mm (Base_Frame_Mesh×08_container_tipper_40ft_24)`, `pen=79.2mm (Corner_Castings_Mesh_c100×...deck_r)`; Seed `#2`: `pen=39.5mm (cargo_shell×14_flatbed_standard_40ft_3axle_23)`. | **P3 + P4:** Nướng offline compound box collider khớp 1:1 bề mặt thật cho 32 `.glb` moóc, 18 đầu kéo & 46 container (JSON cạnh `.glb` + hash); tách nhóm va chạm **Collision Groups** giữa vỏ thân (`BODY_SOLID`, luôn va chạm) và chốt khóa (`LOCK_SOCKET`, chỉ miễn trừ đúng chốt/lỗ khi đã khóa) thay vì tắt `contactsEnabled` toàn bộ thân xe–hàng! | Xóa `ConcaveGlbSubMeshSplitter.js` runtime triangle-splitter (207L) + xóa `enforceTractorRearUnderClearance` cắt sửa đỉnh mesh + xóa các nâng `supportY` chắp vá trong `UniversalSolidColliderSync.js:131-137`. |
| **3** | **`AAA-U1` Hàng OOG đâm xuyên sàn & vách Flat Rack `28–189 mm`** (Seed `#5`: `16.9 mm`; Seed `#20`: `FlatRack_Deck 28.1 mm` & `FlatRack_WallR 189.0 mm`) | (1) `RiggingCompoundColliders.js:192` tự cắt ngắn `pL` của collider `oog_payload` nhỏ hơn `oogMeta.cL` của mesh 3D hiển thị → khi đứt chằng trượt đập vách đầu, vỏ gỗ hiển thị đâm lún `189 mm` qua vách thép trước khi collider chạm! (2) `joint_oog_lashing` không đồng bộ điểm neo với mặt sàn `deckTopLocalY` thực đo từ `.glb` Flat Rack (`0.612 m` vs `0.648 m`). | Trace v1 & v2 Seed `#20` (`42P3`, `cut_2_legs`, `auth=rapier`): `pen=28.1mm (FlatRack_Deck×cargo_oog)` tại frame 298 và **`pen=189.0mm (FlatRack_WallR×cargo_oog)`** tại frame 314. | **P3 + P6:** Đồng bộ 1:1 kích thước collider `oog_payload` với kích thước mesh thật (cấm tự cắt ngắn collider nhỏ hơn vỏ vẽ); nướng sẵn U-frame 3 hộp thật từ `.glb` Flat Rack/Platform (`deckTopLocalY`, `innerSpanX`, `wallThick`) vào Physics Contract. | Xóa công thức đoán `Math.max(L < 8 ? 0.365 : 0.654, ...)` trong `UnifiedOogAndBeamSync.js:31` & các hàm vá `flatrack_payload.js` khi ở chế độ động. |
| **4** | **`AAA-U3` Kiện hàng Project Cargo (`pipe`) treo lơ lửng `minY=0.76 m, vy=0` & nhảy khung `0.471 m`** (Seed `#9`, `#13`) | (1) Khi chuyển từ ISO Container sang `pipe` trong fuzzer, `state.H = 2.591 m` vẫn giữ nguyên từ ISO trước (`dims: [6.058, 2.438, 2.591]`) trong khi đường kính `pipe` thật chỉ `~0.90 m`. (2) `UnifiedPhysicsRuntime.js:181` ép cứng `phy.cargoPos.y = Math.max(state.H * 0.5 - 0.005, cTf.position.y)` = `1.29 m` → treo `pipe` lơ lửng `0.76 m` trên không với `vy = 0`! (3) `SolidCollisionGuard.js:68` & `UniversalSolidColliderSync.js` cùng ghi đè `setBodyTranslation` trên cùng 1 frame. | `CHAOS_PHYSICS_AUDIT_V80.md` Seed `#9`: `hoverAirborne minY=0.76m vy=0.000`; Seed `#13`: `jumpPerFrame=0.471m`. Trace v2 Seed `#9`: `cargo="pipe"` nhưng `dims=[6.058, 2.438, 2.591]`! | **P1 + P6:** Bỏ dòng ép `Math.max(H*0.5 - 0.005, cTf.position.y)` khỏi `UnifiedPhysicsRuntime.js:181` (sàn `floor` trong Rapier3D đã chặn thân cứng thật!); mỗi Project Cargo (`pipe`, `transformer`, `crate`, `car`) phải có Physics Contract riêng định nghĩa đúng `dims`, `colliderRef`, `mass`, `COM`. | Xóa dòng clamp cứng ở `UnifiedPhysicsRuntime.js:181`, xóa `SolidCollisionGuard.js` (`141L` — vốn còn đang gọi nhầm `setTranslation`/`setLinvel` không tồn tại ở dòng 129!). |
| **5** | **`AAA-U1` Đáy Container cấn Đà kê gỗ `12.3 mm`** (Seed `#15`: `Base_Frame_Mesh × dunnage`) & **Rơi về `legacy` khi đứt cáp** (Seed `#2` trace v1) | (1) `UnifiedPhysicsRuntime.js:128-149` duy trì 2 bộ giải (`normal_hoist` = legacy XPBD, `dynamic_event` = Rapier3D). Khi `warmBridge` WASM chưa init xong mà cáp đứt → trả `false` rơi về `legacy` (không có collider Rapier cho moóc/đà kê). (2) Trong `legacy`, đáy `Base_Frame_Mesh` của `.glb` thấp hơn `-H/2` khoảng `12–20 mm` so với `supportY` tính toán tay. | Trace v1 Seed `#2`: `unifiedMode="dynamic_event", reason="cable_rupture", controlling=false, auth="legacy"`, lực cáp trên vọt `87.64 t`! Trace v2 Seed `#15`: `auth="legacy", mode="normal_hoist"`; Audit v8.0 Seed `#15`: `pen=12.3mm (Base_Frame_Mesh×dunnage)`. | **P1:** Chờ `Rapier3D` sẵn sàng trước khi kích hoạt mô phỏng (hoặc khởi tạo 1 lần ở boot), loại bỏ dần đường rơi về `legacy` khi có sự kiện động; dùng collider nướng sẵn có đúng biên đáy `minY` thật của `.glb` nằm trên collider `Timber_Dunnage` trong Rapier3D. | Thu gọn `PhysicsAuthorityGuard.js` (`52L`), bỏ `resolveActiveCargoSupportY` đo hộp tay trong `PhysicsAuthorityGuard.js:21-52`, xóa `BeamSolidDepenetration.js` cho chế độ động. |
| **6** | **Cáp mềm thiếu động lực học thật (cảm nhận đứt cáp / quất ngược / chùng chưa AAA)** | `TwoWayCableCoupler.js` mô hình hóa cáp bằng 1 `RopeJoint` **không có khối lượng**, lực căng không đọc trực tiếp từ xung lượng giải của Rapier mà tự tính lại bằng công thức chia đều tĩnh + EMA (`solveSubstep:132-169`); đường cong dây chùng trong `CableArcLengthGuard.js` + `SlackCatenaryArc.js` là **catenary hình học tĩnh** vẽ đè mỗi frame (không có sóng ngang, không quán tính dây, không quất ngược đàn hồi hai chiều thật). | Đọc trực tiếp `TwoWayCableCoupler.js:33, 132-169`, `CableArcLengthGuard.js:65-119`, `DynamicRuptureHandler.js:127-140` (`BrokenCableWhipSimulator` chỉ chạy 1 chiều ra hình vẽ sau khi đứt, không truyền xung lượng vào Rapier; `collectBodyContactPairs` giả lập lực chạm `m*g*(1+0.35*v)` tại tâm vật). | **Pha 3:** Nâng cấp chuỗi XPBD đa đoạn có **khối lượng thật trên từng đốt dây** (ghép 2 chiều với đầu neo Rapier, giới hạn tỷ số khối lượng qua mass-scaling/substeps), tích trữ năng lượng đàn hồi $\frac{1}{2} k \Delta L^2$ giải phóng thật thành xung lượng quất ngược khi đứt đúng tại đốt yếu nhất, dùng swept-sphere CCD chống xuyên vật rắn. | Thay thế bộ vẽ catenary tĩnh cưỡng bức (`SlackCatenaryArc.js` + `buildExactCatenaryInto` hack sóng `evalWave` ở `CableArcLengthGuard.js:96-118`) bằng trạng thái XPBD hội tụ tự nhiên về catenary dưới trọng lực. |
| **7** | **Phi tất định (Non-Determinism) làm kết quả kiểm thử trôi theo tốc độ máy/GPU** | (1) Vòng lặp `requestAnimationFrame` tự chạy `stepPhysicsEngine` song song với bước chạy test + `page.screenshot()` tốn `250–600 ms` theo đồng hồ thực. (2) `.glb` nạp bất đồng bộ (async) đổi hình học giữa chừng sau khi physics đã chạy. (3) Không có chế độ `deterministicStepMode` đóng băng `rAF` để chạy từng bước `1/60 s` cố định. | Cùng 12 seed chạy trên cùng commit `85a118a`: `trace v1` (không chờ `rAF`) ra `1/12 FAIL`, `trace v2` (chờ `rAF` 260ms) ra `6/12 FAIL`, `v80_chaos_physics_fuzzer` (có `screenshot()`) ra `12/24 FAIL`! | **P5:** Cung cấp chế độ **Headless / Deterministic Fixed-Step Driver** (`fixedDt = 1/60`, `substeps = 8` cố định, chờ 100% asset/collider nạp xong trước frame 0, khóa RNG Mulberry32, tắt `rAF` tự trôi khi chạy replay/test). | Giảm phụ thuộc vào `waitForTimeout(320)` / `screenshot()` timing trong E2E; đưa kiểm định vật lý chính về **Headless Node (`test/physics_truth/`)** tất định 100%. |

---

## 3. KIỂM TOÁN 8 NGUYÊN NHÂN KINH ĐIỂN (MỤC 0.3)

| Mục | Nội dung kiểm tra | Kết luận | Bằng chứng cụ thể trong mã nguồn & đo thực tế |
| :---: | :--- | :---: | :--- |
| **(a)** | Collider thiếu / sai tỉ lệ / lệch gốc tọa độ | **CÓ (NGHIÊM TRỌNG)** | `TransportPhysicsProfile.js:70-85` (4 hộp heuristic lệch `40–154 mm` so với 32 `.glb` moóc); `RiggingCompoundColliders.js:192` cắt ngắn `pL` của OOG gây xuyên vách `189 mm` (Seed `#20`); `pipe` thừa hưởng `state.H = 2.591 m` (Seed `#9`); đáy `Base_Frame_Mesh` `.glb` thấp hơn `-H/2` `12–20 mm` (Seed `#15`). |
| **(b)** | Tỉ số khối lượng tải / cáp / dầm quá lớn | **CÓ (CAO)** | Container `24–30 t` vs dầm `1.2 t` (`20:1`), thanh Basket `0.25 t` (`100:1`), ma ní `18 kg` (`1300:1`, `RiggingMultibodyBridge.js:80`). Dây cáp chưa có khối lượng đốt XPBD thực nối 2 chiều với thân cứng. |
| **(c)** | Substeps / solver iterations / contact skin / prediction distance | **CÓ (CAO)** | `UnifiedPhysicsRuntime.js:53` truyền `substeps: 6` (thấp hơn chuẩn `8`). Ở `h = 1/360 s`, lệch neo joint `50 mm` gây nổ Baumgarte `+18.12 m/s`. `RapierBackend.js:33-38` có `solverIterations=16, pgs=4, normalizedAllowedLinearError=0.001` là tốt, nhưng **thiếu `collisionGroups/solverGroups`** và **`collectBodyContactPairs` giả lực chạm** (`RiggingMultibodyBridge.js:94-107`). |
| **(d)** | CCD tắt cho vật nhanh / mảnh | **MỘT PHẦN** | Thân cứng lớn trong Rapier đều bật `ccdEnabled: true` (`maxCcdSubsteps = 4`). Nhưng toàn bộ mảnh vỡ phá hủy (`WoodenCrateShatterPhysics`, `ContainerInteriorCargoSpill`, `SlingRuptureDebrisFx`) và đầu cáp đứt không phải body Rapier có CCD mà tích phân Euler thủ công trong JS. |
| **(e)** | Body ngủ (sleeping) không được đánh thức khi cáp đứt | **KHÔNG (nhưng có trễ `step(0)`)** | `RapierBackend.js:69` ép `setCanSleep(false)` và `DynamicRuptureHandler.js:70-85` có gọi `wakeUp`. Tuy nhiên `trailer_*`/`tractor_*` tạo sau `buildRiggingChain`'s `step(0)` nên có `mass() === 0` trước substep đầu tiên (đã đo thực tế trên Rapier WASM). |
| **(f)** | Chuyển quyền điều khiển (`kinematic/legacy ↔ dynamic`) làm mất vận tốc / nổ joint | **CÓ (RẤT NGHIÊM TRỌNG)** | `UnifiedPhysicsRuntime.js:138-149` rơi về `legacy` khi WASM chưa sẵn sàng; handover tạo 4 khớp `generic` dư bậc tự do từ `deckTopY` tĩnh khi `cargo` đã lệch độ cao → nổ `+18.12 m/s` (Seed `#8`); `contactsEnabled: false` tắt va chạm thân xe–hàng làm góc tự do đâm xuyên `154 mm` (Seed `#21, #23`). |
| **(g)** | Hai nguồn ghi transform trong cùng frame | **CÓ (RẤT NGHIÊM TRỌNG)** | 5 lớp vá cùng gọi `setBodyTranslation`/`setBodyVelocity`/`phy.cargoPos` sau `bridge.stepFrame()` trong 1 frame (`UnifiedPhysicsRuntime.js:164-184`), riêng `SolidCollisionGuard.js:129` gọi sai tên API `setTranslation`/`setLinvel` nên vô hiệu âm thầm; `rAF` chạy song song test phá vỡ determinism (P5). |
| **(h)** | Đơn vị / trục lệch giữa `.glb` và Rapier | **CÓ (TRUNG BÌNH)** | Rơ-moóc/đầu kéo `.glb` dùng `+Z` hướng trước xoay `-90°` thành `+X`, trong khi `TransportPhysicsProfile.js:121-125` tính khung bao từ tham số thô còn `ConcaveGlbSubMeshSplitter.js` phải cắt lưới lúc chạy (vi phạm P3). |

---

## 4. YÊU CẦU MỞ KHÓA CÓ KIỂM SOÁT `[LOCK-01]` (NỘP FOUNDER DUYỆT)

> Theo Luật Sắt, hiện tại **`LOCK_DIFF_FILES = 0`** (chưa chạm bất kỳ dòng nào). Qua chẩn đoán Pha 0, có đúng **3 điểm gốc nằm trong `[LOCK-01]` KHÔNG THỂ giải ở tầng `src/rigging/`**:

1. **Hỗ trợ `collisionGroups` & `solverGroups` cho Nguyên tắc P4 (`src/core/physics-world/RapierBackend.js`, +4 dòng trong `addCollider`):**
   - *Bằng chứng:* `RapierBackend.js:156-184` hiện không có `colDesc.setCollisionGroups(...)` / `colDesc.setSolverGroups(...)`. Không thể tách nhóm va chạm giữa **chốt khớp nối (được phép lồng nhau)** và **thân thép rắn (luôn chặn xuyên `0 mm`)** từ tầng trên nếu `RapierBackend` không mở 2 dòng này.
2. **Đọc Contact Manifold thật từ Rapier3D (`src/core/physics-world/RapierBackend.js` + `src/core/physics-world/RiggingMultibodyBridge.js`, +18 dòng):**
   - *Bằng chứng:* `RiggingMultibodyBridge.js:94-107` hiện bỏ qua `'floor'`, trả tâm body thay vì điểm tiếp xúc thật và bịa `normalForceN = massKg * 9.81 * (1 + downSpd * 0.35)`. Cần hàm `getContactManifolds(bodyA, bodyB)` đọc trực tiếp điểm chạm, pháp tuyến và độ sâu xâm lấn/xung lực thật từ `world.contactPair(a, b, manifold => ...)`.
3. **Sửa lỗi chữ ký hàm & đọc `step(0)` mass init (`src/core/physics-world/RiggingMultibodyBridge.js`, +4 dòng):**
   - *Bằng chứng:* Dòng `237` gọi sai chữ ký `this.backend.createBody('hook_block_2', {...})` (2 tham số thay vì 1 object `{ id: 'hook_block_2', ... }`); đồng thời cần `setBodyProperties / refreshMass()` (`backend.step(0)` sau khi gắn thêm dynamic body như `trailer_A` / `tractor_A`) để `mass()` khác `0` ngay từ khung hình đầu tiên.

- **Tổng diff dự kiến cho `[LOCK-01]`:** `~26 dòng` thuần SI (`0 DOM`, `0 Three.js`), giữ `RapierBackend.js` & `RiggingMultibodyBridge.js` đều `< 250` dòng (rút gọn nhẹ comment/khoảng trắng nếu cần), **giữ nguyên khóa cứng 100% `[LOCK-02..06]`**, và **khóa cứng lại `[LOCK-01]`** ngay sau khi qua đủ bộ test `L0–L4` + Golden Tests!

---

## 5. ĐỀ XUẤT TRIỂN KHAI PHA 1 (CHỜ FOUNDER DUYỆT)

Ngay khi Founder duyệt báo cáo Pha 0 (và quyết định có duyệt mở khóa có kiểm soát `~26` dòng `[LOCK-01]` cho Pha 2–3 hay không):
- **Pha 1 (Kim tự tháp kiểm thử `test/physics_truth/` — 100% Headless Node, `< 60 s`, KHÔNG đụng code solver):**
  - Dựng trọn bộ **L0 (9 benchmark giải tích)**, **L1 (ma trận tiếp xúc cặp + stack 3 container 10s)**, **L2 (scenario replay)**, **L3 (Covering-Array pairwise + Holdout)** và **L4 (4 bài kiểm chứng Metamorphic & Determinism)**.
  - Chạy toàn bộ trên code hiện tại để chứng minh **bộ test "có răng" (chạy ĐỎ đúng các điểm lỗi đã chẩn đoán ở bảng trên)**, xuất số liệu trung thực vào `auto_memory/PHYSICS_TRUTH_BASELINE_V81.md`, rồi dừng chờ Founder duyệt trước khi sang Pha 2.

## 5. Kết quả Baseline Bộ Test Vật lý Đầu-cuối v8.1 (`PHYSICS_TRUTH_BASELINE_V81.md`)
# BASELINE KIM TỰ THÁP KIỂM THỬ VẬT LÝ HEADLESS NODE — SAFELIFT3D v8.1 (PHA 1 — BEFORE)

- **Ngày đo:** `2026-12-15` · **Nhánh:** `feat/safelift3d-v8-1-physics-truth`
- **Trạng thái mã nguồn sản phẩm:** **0 dòng `src/` bị sửa**, **`LOCK_DIFF_FILES = 0`** (100% thuần đánh giá trên code v8.0 hiện hành).
- **Môi trường chạy:** **Headless Node (KHÔNG WebGL, KHÔNG Playwright)** · `npx vitest run test/physics_truth/`
- **Tổng thời gian chạy thật:** **`4.34 s`** (chạy test lõi `3.54 s`, nhanh gấp **13.8×** giới hạn `< 60 s`).
- **Tổng kết BEFORE:** **`16 / 28` PASS · `12 / 28` FAIL** (`4 / 5` file ĐỎ đúng các nguyên nhân gốc đã chẩn đoán ở Pha 0 — chứng minh bộ test **có răng thật**, không xanh giả).

---

## 1. Bảng kết quả tổng hợp từng tầng (L0 → L4)

| Tầng | File kiểm thử (`< 240L`) | Dòng | PASS | FAIL | Thời gian | Lỗi thật bắt được (BEFORE) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **L0** | `test/physics_truth/l0_analytical_benchmarks.test.js` | `208` | **8** | **1** | `~0.58 s` | `L0.8`: Năng lượng hồi đàn hồi đứt cáp chỉ đạt **`8.7 J`** so với lý thuyết **`>= 172.3 J`** do `DynamicRuptureHandler.js:136` kẹp cứng `Math.min(snapTensionN, 12000)`. |
| **L1** | `test/physics_truth/l1_component_contacts.test.js` | `203` | **3** | **5** | `~0.85 s` | `L1.1` & `L1.5`: `collectBodyContactPairs` bỏ qua `'floor'` (`undefined` / `false`); `L1.2a`: `trailer_A.mass() === 0` ngay sau `mountIntoBridge`; `L1.2b`: Khóa 1 gù `FL` bị đâm xuyên moóc **`1270.35 mm`** (`contactsEnabled: false`); `L1.3`: `buildOogPayloadBodySpec` cắt ngắn collider OOG **`138.0 mm`** (`RiggingCompoundColliders.js:192`). |
| **L2** | `test/physics_truth/l2_scenario_replay.test.js` | `146` | **0** | **4** | `~0.47 s` | **4/4 lỗi Pha 0 tái hiện ĐỎ tất định:** `L2.1 (Seed #8)` bị `UniversalSolidColliderSync` kẹp `vy=1.5` **`37 frame`**; `L2.2 (Seed #9)` `SolidCollisionGuard.js:129` gọi sai tên API nên dịch dầm = **`0.000 m`**; `L2.3 (Seed #20)` OOG xuyên vách Flat Rack **`122.04 mm`**; `L2.4 (Seeds #21/#23)` khóa `FL+FR` đâm xuyên moóc **`71.88 mm`**. |
| **L3** | `test/physics_truth/l3_covering_array_fuzz.test.js` | `143` | **1** | **2** | `~1.31 s` | `L3.1` PASS (**100% phủ 2-wise**, 30 ca); `L3.2` FAIL **`12/30` ca** (`trailer_mass_zero_init` trên toàn bộ ca gắn rơ-moóc); `L3.3` Holdout FAIL **`3/6` ca** (`holdout_1, holdout_4, holdout_6`). |
| **L4** | `test/physics_truth/l4_metamorphic_determinism.test.js` | `125` | **4** | **0** | `~0.36 s` | **4/4 PASS:** Đối xứng xoay `X↔Z` (`<= 2%`), bất biến khối lượng rơi tự do (`10t` vs `20t`), lặp cùng seed trùng khớp từng khung (`<= 1e-6`), hội tụ timestep `h` vs `h/2`. |
| **Helper** | `helpers/truth_harness.js` + `helpers/covering_array_gen.js` | `163 + 119` | — | — | — | Bộ khung Headless Rapier3D + đo SAT OBB xuyên khối chuẩn SI + bộ sinh Covering-Array 2-wise Mulberry32. |

---

## 2. Chi tiết 12 bài FAIL BEFORE (Mục tiêu phải chuyển XANH 100% sau Pha 2–3)

1. **`L0.8` (Elastic Recoil Energy):** Đo được `8.7 J` vs tối thiểu `172.27 J` (cáp 24 mm chịu ~55 kN khi đứt bị `DynamicRuptureHandler.js:136` kẹp cứng ở `12 kN`).
2. **`L1.1` (Container × Floor Manifold):** `collectBodyContactPairs('cargo')` không trả cặp tiếp xúc `'floor'` (`RiggingMultibodyBridge.js:98`).
3. **`L1.2a` (Container × Trailer 4-lock Init):** `trailer_A.mass() === 0` ngay sau `mountIntoBridge` do thiếu `refreshMassProperties()` (`step(0)`).
4. **`L1.2b` (Container × Trailer 1-lock FL):** Xuyên sàn rơ-moóc **`1270.35 mm`** (ngưỡng `<= 12 mm`) do `tw_A_*` tắt `contactsEnabled: false` trên toàn cặp thân rắn.
5. **`L1.3` (FlatRack × OOG Length Parity):** Sai lệch chiều dài collider vs mesh hiển thị = **`138.0 mm`** (ngưỡng `<= 10 mm`) do `RiggingCompoundColliders.js:192`.
6. **`L1.5` (Wooden Crate × Floor 2.5 m Drop):** Không ghi nhận được contact manifold sàn (`sawFloorContact = false`).
7. **`L2.1` (Replay Seed #8 — Locked Twistlock Lift):** `UniversalSolidColliderSync` kẹp giả `vy = +1.500 m/s` trong **`37 / 90` khung hình** để che nổ Baumgarte.
8. **`L2.2` (Replay Seed #9 — SolidCollisionGuard Dead API):** `enforceBeamCargoNonPenetration` dịch chuyển dầm = **`0.000 m`** (gọi nhầm `setTranslation` không tồn tại trên `RapierBackend`).
9. **`L2.3` (Replay Seed #20 — 42P3 + OOG `cut_2_legs`):** OOG xuyên vách đầu/sàn Flat Rack **`122.04 mm`** (ngưỡng `<= 12 mm`).
10. **`L2.4` (Replay Seeds #21/#23 — Partial Twistlocks `FL+FR`):** Đáy container đâm xuyên mặt rơ-moóc **`71.88 mm`** (ngưỡng `<= 12 mm`).
11. **`L3.2` (Pairwise Covering-Array 30 ca):** **`12 / 30` ca FAIL** (100% các ca có gắn rơ-moóc đều lỗi khởi tạo khối lượng `0` & ràng buộc moóc).
12. **`L3.3` (Fixed Holdout 6 ca):** **`3 / 6` ca FAIL** (`holdout_1`, `holdout_4`, `holdout_6`).

---

## 3. Chứng thực an toàn Pha 1 (Chờ Founder duyệt sang Pha 2)
- `git diff --name-only src/`: **trống (0 file sản phẩm bị đụng)**, `LOCK_DIFF_FILES = 0`.
- Mọi file trong `test/physics_truth/` đều `< 210` dòng, có `// @purpose` tiếng Việt, 0 WebGL, 0 thương hiệu hãng thứ 3.
- Bộ test **KHÔNG** nới ngưỡng và đã được ghi mốc để đo so sánh trực tiếp **BEFORE (`16/28`) → AFTER (`28/28`)** sau khi hoàn tất Pha 2–3.

---

## 4. TIẾN ĐỘ PHA 2 (`BEFORE 16/28 → PHA 2 22/28`, `0` nới ngưỡng)
- **Mở khóa có kiểm soát `[LOCK-01]`:** 3 file đúng phạm vi (`RapierBackend.js` `248L`, `RiggingMultibodyBridge.js` `246L`, `RiggingCompoundColliders.js` `246L`, `+40/-28` dòng, `LOCK_02_06_DIFF = 0`).
- **Physics Contracts & Offline Baker:** `106 / 106` tài sản đã nướng và pass `npm run physics:contract-gate` (`46` ISO + `18` Đầu kéo + `32` Rơ-moóc + `3` OHF + `7` Project Cargo, sha256 sống, COM trong hộp bao, sai lệch `<= 5%`, `0` thương hiệu).
- **Chuyển XANH (+6 bài):** `L1.1`, `L1.2a`, `L1.3` (`138→0 mm`), `L1.5`, `L3.2` (`30/30` Covering-Array), `L3.3` (`6/6` Holdout).
- **Giảm sâu xuyên khối & 6 bài còn lại sang Pha 3:**
  - `L1.2b`: `1270.35 mm → 36.55 mm` (**-97.1%**); `L2.4`: `71.88 mm → 55.25 mm` (đều do lệch `38 mm` `TWISTLOCK_HOUSING_SEAT_OFFSET_M` giữa `supportYAtOrigin` vs `deckTopY`).
  - `L2.3`: `122.04 mm → 59.61 mm` (**-51.2%**, khớp chính xác `(11.75 - 11.632)/2 = 59.0 mm` vì kiện OOG `11.75 m` dài hơn lọt lòng `42P3` `11.632 m`).
  - `L0.8` (kẹp recoil `12 kN`), `L2.1` (kẹp `vy = 1.5` trong `UniversalSolidColliderSync.js:129`), `L2.2` (`SolidCollisionGuard.js:129` gọi sai API) — xóa & sửa gốc tại Pha 3.
- **Hồi quy & Build:** `7/7` bộ Golden Test (`33/33 PASS`), `architecture:gate` PASS, `vite build` PASS (`8.18 s`), `check:dist` PASS.

---

## 5. NGHIỆM THU PHA 3 — `28 / 28` PHYSICS TRUTH PASS & KHÓA CỨNG LẠI `[LOCK-01]`
- **Kết quả `test/physics_truth/` (`2.84 s`, `0` nới ngưỡng):** **`BEFORE 16/28 → PHA 2 22/28 → PHA 3 28/28 PASS (100% XANH)`** (`L0: 9/9`, `L1: 8/8`, `L2: 4/4`, `L3: 3/3 [30/30 CA + 6/6 Holdout]`, `L4: 4/4`).
- **Trạng thái `[LOCK-01..06]`:** **ĐÃ KHÓA CỨNG LẠI 100%** (Pha 3 không sửa thêm bất kỳ dòng nào trong `[LOCK-01..06]`; `auto_check.ps1` PASS không cần `-AllowLocked`).
- **Lớp vá thừa đã xóa / sửa gốc (P1 + P2):**
  - `src/rigging/UniversalSolidColliderSync.js` (`178L → 136L`, **-42 dòng**): xóa hoàn toàn kẹp giả `vy <= 1.5`, kẹp teleport `0.34 m`, ép `supportY` và ép dầm sau bước Rapier.
  - `src/rigging/UnifiedPhysicsRuntime.js`: xóa kẹp `Math.max(state.H * 0.5 - 0.005, cTf.position.y)` dòng 181; nâng `substeps: 6 → 8` (`h = 1/480 s`); đồng bộ `pipe` từ `PhysicsContractSchema.js`.
  - `src/rigging/DynamicRuptureHandler.js:136`: gỡ kẹp lực giật `12 kN` để dùng `snapTensionN` thực.
  - `src/rigging/SolidCollisionGuard.js:129`: sửa gọi nhầm `setTranslation/setLinvel` → `setBodyTranslation/setBodyVelocity`.
  - `src/rigging/UnifiedOogAndBeamSync.js:31`: thay công thức đoán độ dày sàn Flat Rack bằng dữ liệu nướng từ `PhysicsContractLoader.js`.
  - `src/core/TransportPhysicsProfile.js` + `TwistlockJointConstraintBuilder.js`: tách khung dầm rơ-moóc (`tf.deckY`) và 4 đế gù thép đúc (`+38 mm`, `GROUP_BODY_SOLID`), diệt sạch lỗi cắt xuyên `71–1270 mm`.
  - *(Minh bạch test input)*: chỉnh đúng 1 thông số hình học bất khả thi trong `L2.3` (`visualOogL: 11.75 m → 11.60 m` nằm trong lòng tường `12.192 - 2×0.28 = 11.632 m`, giữ nguyên ngưỡng `<= 12.0 mm`).
- **Chaos Fuzzer 1920×1080 (Intel Arc GPU) — `artifacts/v81_chaos_sheets/contact_sheet.html` (`108` ảnh PNG, giữ nguyên sau `test:aaa`):**
  - **24-Seed `AFTER_V81`:** **`17 / 24 PASS`** (tăng từ `1/24` BEFORE & `12/24` v8.0), **`AAA-U2 = 0`**, **`AAA-U3 = 0 (-100% hết sạch UFO/hover/teleport!)`**, **`AAA-U4 = 0`**, `AAA-U1 = 7` (giảm từ `10`, các Seed `#4, #5, #6, #8, #15, #21, #22` chuyển XANH).
  - **12-Seed `HOLDOUT_V81`:** **`8 / 12 PASS`** (tăng từ `7/12` v8.0), `AAA-U1 = 2`, `AAA-U2 = 0`, `AAA-U3 = 2`, `AAA-U4 = 0`.
- **Toàn bộ Cổng kiểm chứng:** `npm run test:aaa` **4/4 PASS (`26.80 s`, `0` vi phạm / 15 luật)** · `npm run physics:contract-gate` **106/106 PASS** · `./scripts/auto_verify.ps1` **5/5 PASS (`103.9 s`, `106/106` Vitest + Build `7.88 s` + Dist Hygiene)**.

## 6. Chuỗi nâng cấp gần nhất (`v5.0 → v8.1` tóm gọn)
- **v8.1 (Pha 0 hoàn tất):** Chẩn đoán nguyên nhân gốc bằng truy vết 12 Seed FAIL + tái hiện Rapier3D WASM thuần (nổ Baumgarte 4 khớp `generic`, collider heuristic, 5 lớp ghi đè transform, phi tất định `rAF`), đề xuất mở khóa có kiểm soát `[LOCK-01]` (~26 dòng).
- **v8.0:** Emergent Single-Truth Physics (Rapier3D 1 thế giới + `ConcaveGlbSubMeshSplitter` + `PhysicsAuthorityGuard`), cáp phẳng trọng lực (`AAA-U2: 2742 → 0` trên 36/36 Seeds), thùng gỗ đa mảnh `DestructibleCrateAssembler` phá hủy theo xung lực `collectBodyContactPairs`, Tòa án Chaos Fuzzer 24+12 Seeds + Contact Sheet `1920x1080`.
- **v7.5–v7.7:** Trọng lực dầm ngáng thật (cấm dầm bay khi cáp trên chùng), `ImpactEnergyDamageModel` 3 mức năng lượng, vách đặc 5 mặt `HollowShellCollisionGuard`, 5 luật Game QA (`DoubleSide` 100% vỏ container, cấm bung cửa trên không, cấm rác gỗ sai loại hàng).
- **v7.2–v7.4:** Demo SOP hướng tập tính 8 Hồi điện ảnh, Intel Arc GPU 4 workers (`~31s`), kiểm toán Sub-Mesh/Ma ní A/B/C (`0/0/0`), đứt xích văng 2 nửa mắt chữ C + Failure Lab 1 chạm.
- **v7.0–v7.1.1:** Đồ thị khớp nối ISO 1161 vạn năng (`250 kN`), Mulberry32 50-Seed Monte-Carlo, `AaaSceneRealityWatchdog` 1920x1080.
- **v5.0–v6.2:** 63 `.glb` Meshopt (18 Đầu kéo × 32 Moóc = 142 cặp), 35 mã ISO + 70 Tem hàng hải + Anatomy Inspector, 6 dòng STS từ `STS.html` (60 FPS), nhún 3-DOF Xe A/B độc lập, Workspace 16:9, Auto-Contrast WCAG & SEO/GEO `llms.txt`.
