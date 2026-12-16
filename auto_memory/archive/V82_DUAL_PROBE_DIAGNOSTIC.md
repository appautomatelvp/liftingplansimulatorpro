# SAFELIFT3D v8.2 — BẢNG ĐO KÉP COLLIDER↔MESH (AAA-U1) & DUMP TRẠNG THÁI (AAA-U3) — PHA 5B.3

- **Thời điểm đo:** 2026-12-16T10:27:40.688Z · **Chế độ:** `deterministicStepMode = true` (Intel Arc 1920×1080)

## 1. Bảng Đo Kép AAA-U1: (i) Collider×Collider vs (ii) Mesh×Mesh vs (iii) Lệch Collider↔Mesh

| Seed | Tổ hợp | Mẫu U1 | Cặp vật thể | (i) Collider×Collider (mm) | (ii) Mesh×Mesh Oracle (mm) | (iii) Lệch Collider↔Mesh A/B (mm) | Phân loại nguyên nhân |
| :---: | :--- | :---: | :--- | :---: | :---: | :---: | :--- |
| #1 | 42G1 / H_Beam / trailer_to_ground / `cut_1_leg` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #2 | transformer / Lifting_Beam / trailer_to_ground / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #3 | 22G1 / STS_Direct / trailer_to_ground / `wind_gust_eccentric_cog` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #4 | 42U1 / Bridle_Sling / trailer_to_trailer / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #5 | 42P0 / STS_Cable / trailer_to_ground / `wind_gust_eccentric_cog` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #8 | 22T6 / H_Beam / trailer_to_trailer / `cut_1_leg` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #9 | pipe / Bridle_Sling / none / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #10 | car / H_Beam / none / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #12 | 42G1 / H_Beam / trailer_to_ground / `cut_1_leg` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #13 | pipe / Lifting_Beam / none / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #14 | pipe / Modular_Spreader / trailer_to_ground / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #19 | 22T6 / Modular_Spreader / trailer_to_trailer / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #21 | 22T6 / Lifting_Beam / trailer_to_ground / `jammed_twistlock_lift` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #101 | crate / H_Beam / none / `free_drop_35m` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #102 | transformer / Lifting_Beam / trailer_to_ground / `free_drop_35m` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #107 | 22P3 / STS_Direct / trailer_to_ground / `free_drop_35m` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |

## 2. Dump Trạng Thái Body / Joint / Authority tại Frame Cảnh Báo AAA-U3

| Seed | Tổ hợp | Mẫu U3 | Cảnh báo Oracle | Authority / Mode / Reason | Body (type / sleep / mass) | Joints sống | Broken / Live Legs |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| #4 | 42U1 / Bridle_Sling / `cut_2_legs` | 0 | — | — | — | — | ✅ PASS (0 U3) |
| #13 | pipe / Lifting_Beam / `cut_2_legs` | 3 | `hoverAirborne minY=2.33m vy=6.008` | `rapier` / `dynamic_event` / `cable_rupture` (poseLock=false, ff=false, stsLock=true) | t=0, sleep=false, m=14000kg, vy=6.01 | 4 (rope_upper_1,rope_upper_0,rope_leg_0,rope_leg_1) | brk=2 / live=4 |
| #101 | crate / H_Beam / `free_drop_35m` | 0 | — | — | — | — | ✅ PASS (0 U3) |
| #102 | transformer / Lifting_Beam / `free_drop_35m` | 0 | — | — | — | — | ✅ PASS (0 U3) |
| #107 | 22P3 / STS_Direct / `free_drop_35m` | 1 | `hoverAirborne minY=1.45m vy=-0.017` | `rapier` / `dynamic_event` / `free_fall` (poseLock=false, ff=true, stsLock=false) | t=0, sleep=false, m=2950kg, vy=-0.02 | 5 (rope_upper_0,rope_upper_1,rope_upper_2,rope_upper_3) | brk=0 / live=8 |
