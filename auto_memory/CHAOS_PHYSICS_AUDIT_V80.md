# SafeLift3D v8.0 — Chaos Physics Audit Report (BEFORE vs AFTER + Holdout)

- **Lượt ghi gần nhất:** `FINAL_V81` (2026-12-15T11:34:49.625Z)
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

## 2. Chi Tiết Từng Seed — Lượt `FINAL_V81`

| Seed | Hàng | Dầm | Bối cảnh | Chaos Action | Kết quả | U1 | U2 | U3 | U4 | Lỗi nổi bật | File nghi phạm |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| #1 | 42G1 | H_Beam | trailer_to_ground | `cut_1_leg` | ❌ FAIL | 7 | 0 | 0 | 0 | AAA-U1: pen=75.3mm (Corner_Castings_Mesh_c100×03_skeleton_40ft_3axle_straight_2_deck_r) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #2 | transformer | Lifting_Beam | trailer_to_ground | `cut_2_legs` | ❌ FAIL | 32 | 0 | 0 | 0 | AAA-U1: pen=26.1mm (cargo_shell×14_flatbed_standard_40ft_3axle_23) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #3 | 22G1 | STS_Direct | trailer_to_ground | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #4 | 42U1 | Bridle_Sling | trailer_to_trailer | `cut_2_legs` | ❌ FAIL | 0 | 0 | 4 | 0 | AAA-U3: hoverAirborne minY=4.36m vy=2.778 | `UnifiedPhysicsRuntime.js`, `PhysicsAuthorityGuard.js`, `PhysicsDrivenDemoAdapter.js` |
| #5 | 42P0 | STS_Cable | trailer_to_ground | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #6 | 22G1 | Modular_Spreader | trailer_to_ground | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #7 | 45G1 | Modular_Spreader | tipper_40ft | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #8 | 22T6 | H_Beam | trailer_to_trailer | `cut_1_leg` | ❌ FAIL | 3 | 0 | 0 | 0 | AAA-U1: pen=133.1mm (Corner_Castings_Mesh_c100×01_skeleton_20ft_2axle_2_deck_r) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #9 | pipe | Bridle_Sling | none | `cut_2_legs` | ❌ FAIL | 2 | 0 | 0 | 0 | AAA-U1: pen=104.0mm (cargo_shell×dunnage) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #10 | car | H_Beam | none | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #11 | 42P3 | STS_Direct | none | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #12 | 42G1 | H_Beam | trailer_to_ground | `cut_1_leg` | ❌ FAIL | 7 | 0 | 0 | 0 | AAA-U1: pen=81.5mm (Corner_Castings_Mesh_c100×03_skeleton_40ft_3axle_straight_2_deck_r) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #13 | pipe | Lifting_Beam | none | `cut_2_legs` | ❌ FAIL | 10 | 0 | 0 | 0 | AAA-U1: pen=97.4mm (cargo_shell×dunnage) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #14 | pipe | Modular_Spreader | trailer_to_ground | `cut_2_legs` | ❌ FAIL | 8 | 0 | 0 | 0 | AAA-U1: pen=114.1mm (cargo_shell×14_flatbed_standard_40ft_3axle_2_deck_m) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #15 | 42U1 | STS_Cable | none | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #16 | 22T6 | Basket_Spreader | none | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #17 | 42U1 | STS_Direct | none | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #18 | 22T6 | STS_Direct | none | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #19 | 22T6 | Modular_Spreader | trailer_to_trailer | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #20 | 42P3 | Lifting_Beam | trailer_to_trailer | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #21 | 22T6 | Lifting_Beam | trailer_to_ground | `jammed_twistlock_lift` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #22 | 22G1 | Bridle_Sling | trailer_to_ground | `jammed_twistlock_lift` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #23 | 42U1 | Basket_Spreader | tipper_40ft | `jammed_twistlock_lift` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #24 | 42G1 | STS_Direct | trailer_to_trailer | `jammed_twistlock_lift` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
