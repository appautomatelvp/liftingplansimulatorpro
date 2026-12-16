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

## 3. Bộ Kiểm Định Pairwise Covering-Array Headless (L3.2 — 55 Tổ Hợp)

- **Nguồn:** `test/physics_truth/l3_covering_array_fuzz.test.js` + `scripts/run_physics_gate.mjs`
- **Độ phủ 2-wise:** `100%` trên `106/106` Physics Contracts (46 ISO + 18 Đầu kéo + 32 Rơ-moóc + 3 OHF + 7 Hàng dự án).
- **Kết quả:** **`55/55 PASS (100%)`** · `0` vi phạm xuyên khối `> 12 mm` · `0` NaN/Infinity · `0` Baumgarte explosion.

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
- **Pairwise L3.2 (headless):** L3.2: 30/30 ca chạy thật PASS (L3.1 phủ 100% 2-wise, L3.3 holdout 6/6 PASS). 25/55 ca mở rộng (transformer, car, coil, machinery, boat) KHÔNG có mô hình headless nên chưa từng được chạy — con số 55/55 PASS trong báo cáo cũ là số ca được sinh ra, không phải số ca đã chạy.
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
