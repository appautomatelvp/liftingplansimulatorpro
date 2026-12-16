# SAFELIFT3D v8.2 — BẢNG ĐO KÉP COLLIDER↔MESH (AAA-U1) & DUMP TRẠNG THÁI (AAA-U3) — PHA 5B.3

- **Thời điểm đo:** 2026-12-15T12:51:51.567Z · **Chế độ:** `deterministicStepMode = true` (Intel Arc 1920×1080)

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
| #101 | crate / H_Beam / none / `free_drop_35m` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #102 | transformer / Lifting_Beam / trailer_to_ground / `free_drop_35m` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #107 | 22P3 / STS_Direct / trailer_to_ground / `free_drop_35m` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |

## 2. Dump Trạng Thái Body / Joint / Authority tại Frame Cảnh Báo AAA-U3

| Seed | Tổ hợp | Mẫu U3 | Cảnh báo Oracle | Authority / Mode / Reason | Body (type / sleep / mass) | Joints sống | Broken / Live Legs |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| #4 | 42U1 / Bridle_Sling / `cut_2_legs` | 0 | — | — | — | — | ✅ PASS (0 U3) |
| #9 | pipe / Bridle_Sling / `cut_2_legs` | 2 | `hoverAirborne minY=2.96m vy=6.052` | `rapier` / `dynamic_event` / `cable_rupture` (poseLock=false, ff=false, stsLock=true) | t=0, sleep=false, m=14000kg, vy=6.05 | 2 (rope_leg_2,rope_leg_3) | brk=2 / live=2 |
| #10 | car / H_Beam / `cut_2_legs` | 11 | `hoverAirborne minY=1.89m vy=7.042` | `rapier` / `dynamic_event` / `cable_rupture` (poseLock=false, ff=false, stsLock=true) | t=0, sleep=false, m=2400kg, vy=7.04 | 6 (rope_upper_0,rope_upper_1,rope_upper_2,rope_leg_2) | brk=2 / live=6 |
| #101 | crate / H_Beam / `free_drop_35m` | 0 | — | — | — | — | ✅ PASS (0 U3) |
| #102 | transformer / Lifting_Beam / `free_drop_35m` | 0 | — | — | — | — | ✅ PASS (0 U3) |
| #107 | 22P3 / STS_Direct / `free_drop_35m` | 0 | — | — | — | — | ✅ PASS (0 U3) |
