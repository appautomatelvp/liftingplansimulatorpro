# SafeLift3D v8.0 — Chaos Physics Audit Report (BEFORE vs AFTER + Holdout)

- **Lượt ghi gần nhất:** `AFTER` (2026-12-15T09:37:28.653Z)
- **Contact Sheet 1920×1080:** `test-results/v80_chaos_sheets/contact_sheet.html`
- **PageErrors:** 0

## 1. Bảng Đối Chiếu Tổng Hợp (Số Seed Lỗi & Tổng Mẫu Vi Phạm)

| Giai đoạn | Tổng Seed | ✅ PASS | ❌ FAIL | AAA-U1 (Xuyên khối N×N) | AAA-U2 (Cáp võng/Phình Ω) | AAA-U3 (Trọng lực/Teleport) | AAA-U4 (Vỡ cấu trúc thật) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **BEFORE** | 24 | 1 | 23 | 21 (1874) | 16 (2742) | 1 (1) | 0 (0) |
| **AFTER** | 24 | 12 | 12 | 10 (133) | 0 (0) | 3 (17) | 0 (0) |
| **HOLDOUT** | 12 | 7 | 5 | 5 (85) | 0 (0) | 1 (3) | 0 (0) |

## 2. Chi Tiết Từng Seed — Lượt `AFTER`

| Seed | Hàng | Dầm | Bối cảnh | Chaos Action | Kết quả | U1 | U2 | U3 | U4 | Lỗi nổi bật | File nghi phạm |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| #1 | 42G1 | H_Beam | trailer_to_ground | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #2 | transformer | Lifting_Beam | trailer_to_ground | `cut_2_legs` | ❌ FAIL | 1 | 0 | 0 | 0 | AAA-U1: pen=83.5mm (cargo_shell×14_flatbed_standard_40ft_3axle_23) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #3 | 22G1 | STS_Direct | trailer_to_ground | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #4 | 42U1 | Bridle_Sling | trailer_to_trailer | `cut_2_legs` | ❌ FAIL | 7 | 0 | 0 | 0 | AAA-U1: pen=15.3mm (03_skeleton_40ft_3axle_straight_2_deck_f×06_us_conventional_6x4_sleeper_16) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #5 | 42P0 | STS_Cable | trailer_to_ground | `wind_gust_eccentric_cog` | ❌ FAIL | 2 | 0 | 0 | 0 | AAA-U1: pen=13.0mm (Base_Frame_Mesh×cargo_oog) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #6 | 22G1 | Modular_Spreader | trailer_to_ground | `wind_gust_eccentric_cog` | ❌ FAIL | 24 | 0 | 0 | 0 | AAA-U1: pen=43.7mm (Base_Frame_Mesh×01_skeleton_20ft_2axle_23) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #7 | 45G1 | Modular_Spreader | tipper_40ft | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #8 | 22T6 | H_Beam | trailer_to_trailer | `cut_1_leg` | ❌ FAIL | 1 | 0 | 11 | 0 | AAA-U3: hoverAirborne minY=6.33m vy=1.500 | `UnifiedPhysicsRuntime.js`, `PhysicsAuthorityGuard.js`, `PhysicsDrivenDemoAdapter.js` |
| #9 | pipe | Bridle_Sling | none | `cut_2_legs` | ❌ FAIL | 0 | 0 | 5 | 0 | AAA-U3: hoverAirborne minY=0.76m vy=0.000 | `UnifiedPhysicsRuntime.js`, `PhysicsAuthorityGuard.js`, `PhysicsDrivenDemoAdapter.js` |
| #10 | car | H_Beam | none | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #11 | 42P3 | STS_Direct | none | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #12 | 42G1 | H_Beam | trailer_to_ground | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #13 | pipe | Lifting_Beam | none | `cut_2_legs` | ❌ FAIL | 0 | 0 | 1 | 0 | AAA-U3: jumpPerFrame=0.471m | `UnifiedPhysicsRuntime.js`, `PhysicsAuthorityGuard.js`, `PhysicsDrivenDemoAdapter.js` |
| #14 | pipe | Modular_Spreader | trailer_to_ground | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #15 | 42U1 | STS_Cable | none | `wind_gust_eccentric_cog` | ❌ FAIL | 27 | 0 | 0 | 0 | AAA-U1: pen=12.3mm (Base_Frame_Mesh×dunnage) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #16 | 22T6 | Basket_Spreader | none | `cut_1_leg` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #17 | 42U1 | STS_Direct | none | `wind_gust_eccentric_cog` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #18 | 22T6 | STS_Direct | none | `slam_beam_down` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #19 | 22T6 | Modular_Spreader | trailer_to_trailer | `cut_2_legs` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
| #20 | 42P3 | Lifting_Beam | trailer_to_trailer | `cut_2_legs` | ❌ FAIL | 4 | 0 | 0 | 0 | AAA-U1: pen=85.3mm (FlatRack_Deck×cargo_oog) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #21 | 22T6 | Lifting_Beam | trailer_to_ground | `jammed_twistlock_lift` | ❌ FAIL | 9 | 0 | 0 | 0 | AAA-U1: pen=24.3mm (Corner_Castings_Mesh_c100×01_skeleton_20ft_2axle_2_deck_r) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #22 | 22G1 | Bridle_Sling | trailer_to_ground | `jammed_twistlock_lift` | ❌ FAIL | 8 | 0 | 0 | 0 | AAA-U1: pen=21.3mm (Corner_Castings_Mesh_c100×01_skeleton_20ft_2axle_2_deck_r) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #23 | 42U1 | Basket_Spreader | tipper_40ft | `jammed_twistlock_lift` | ❌ FAIL | 50 | 0 | 0 | 0 | AAA-U1: pen=39.3mm (Corner_Castings_Mesh_c101×08_container_tipper_40ft_3_deck_r) | `UniversalSolidColliderSync.js`, `UnifiedPhysicsRuntime.js`, `BeamSolidDepenetration.js` |
| #24 | 42G1 | STS_Direct | trailer_to_trailer | `jammed_twistlock_lift` | ✅ PASS | 0 | 0 | 0 | 0 | — | — |
