# SAFELIFT3D v8.2 — BẢNG ĐO KÉP COLLIDER↔MESH (AAA-U1) & DUMP TRẠNG THÁI (AAA-U3) — PHA 5B.3

- **Thời điểm đo:** 2026-12-15T11:59:18.260Z · **Chế độ:** `deterministicStepMode = true` (Intel Arc 1920×1080)

## 1. Bảng Đo Kép AAA-U1: (i) Collider×Collider vs (ii) Mesh×Mesh vs (iii) Lệch Collider↔Mesh

| Seed | Tổ hợp | Mẫu U1 | Cặp vật thể | (i) Collider×Collider (mm) | (ii) Mesh×Mesh Oracle (mm) | (iii) Lệch Collider↔Mesh A/B (mm) | Phân loại nguyên nhân |
| :---: | :--- | :---: | :--- | :---: | :---: | :---: | :--- |
| #1 | 42G1 / H_Beam / trailer_to_ground / `cut_1_leg` | 6 | `cargo_shell × trailer_A` | 14.2 (man=16) | **245.3** | A:617.8 / B:529.1 | **`SOLVER_CONTACT_PENETRATION`** |
| #2 | transformer / Lifting_Beam / trailer_to_ground / `cut_2_legs` | 2 | `cargo_shell × trailer_A` | 0.8 (man=1.2) | **35.4** | A:362.5 / B:1197.6 | **`COLLIDER_MESH_MISMATCH`** |
| #3 | 22G1 / STS_Direct / trailer_to_ground / `wind_gust_eccentric_cog` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #4 | 42U1 / Bridle_Sling / trailer_to_trailer / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #5 | 42P0 / STS_Cable / trailer_to_ground / `wind_gust_eccentric_cog` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #8 | 22T6 / H_Beam / trailer_to_trailer / `cut_1_leg` | 18 | `cargo_shell × trailer_A` | 1.5 (man=0.2) | **124.3** | A:571.3 / B:408.7 | **`COLLIDER_MESH_MISMATCH`** |
| #9 | pipe / Bridle_Sling / none / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #10 | car / H_Beam / none / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #12 | 42G1 / H_Beam / trailer_to_ground / `cut_1_leg` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #13 | pipe / Lifting_Beam / none / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #14 | pipe / Modular_Spreader / trailer_to_ground / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #101 | crate / H_Beam / none / `free_drop_35m` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #102 | transformer / Lifting_Beam / trailer_to_ground / `free_drop_35m` | 1 | `cargo_shell × trailer_A` | 0.2 (man=3.1) | **13** | A:705.2 / B:1319.6 | **`COLLIDER_MESH_MISMATCH`** |
| #107 | 22P3 / STS_Direct / trailer_to_ground / `free_drop_35m` | 4 | `cargo_shell × cargo_oog` | 300.5 (man=259.6) | **300** | A:1332 / B:36.9 | **`SOLVER_CONTACT_PENETRATION`** |

## 2. Dump Trạng Thái Body / Joint / Authority tại Frame Cảnh Báo AAA-U3

| Seed | Tổ hợp | Mẫu U3 | Cảnh báo Oracle | Authority / Mode / Reason | Body (type / sleep / mass) | Joints sống | Broken / Live Legs |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| #4 | 42U1 / Bridle_Sling / `cut_2_legs` | 0 | — | — | — | — | ✅ PASS (0 U3) |
| #5 | 42P0 / STS_Cable / `wind_gust_eccentric_cog` | 14 | `hoverAirborne minY=3.22m vy=-0.000` | `legacy` / `normal_hoist` / `null` (poseLock=false, ff=false, stsLock=undefined) | NO_RAPIER_BODY (phyVy=0) | 0 () | brk=0 / live=6 |
| #9 | pipe / Bridle_Sling / `cut_2_legs` | 6 | `hoverAirborne minY=0.51m vy=0.344` | `rapier` / `dynamic_event` / `cable_rupture` (poseLock=false, ff=false, stsLock=undefined) | t=0, sleep=false, m=14000kg, vy=0.34 | 2 (rope_leg_0,rope_leg_3) | brk=2 / live=2 |
| #10 | car / H_Beam / `cut_2_legs` | 16 | `jumpPerFrame=0.530m` | `rapier` / `dynamic_event` / `cable_rupture` (poseLock=false, ff=false, stsLock=undefined) | t=0, sleep=false, m=2400kg, vy=0.00 | 6 (rope_upper_0,rope_upper_1,rope_upper_2,rope_leg_2) | brk=2 / live=6 |
| #14 | pipe / Modular_Spreader / `cut_2_legs` | 1 | `jumpPerFrame=0.546m` | `rapier` / `dynamic_event` / `cable_rupture` (poseLock=false, ff=false, stsLock=undefined) | t=0, sleep=false, m=14000kg, vy=0.00 | 5 (rope_upper_1,rope_upper_0,rope_leg_0,rope_leg_2) | brk=2 / live=4 |
| #101 | crate / H_Beam / `free_drop_35m` | 3 | `hoverAirborne minY=2.30m vy=-0.000` | `rapier` / `dynamic_event` / `cable_rupture` (poseLock=false, ff=true, stsLock=undefined) | t=0, sleep=false, m=14000kg, vy=-0.00 | 4 (rope_upper_0,rope_upper_1,rope_upper_2,rope_upper_3) | brk=4 / live=4 |
| #102 | transformer / Lifting_Beam / `free_drop_35m` | 0 | — | — | — | — | ✅ PASS (0 U3) |
| #107 | 22P3 / STS_Direct / `free_drop_35m` | 19 | `jumpPerFrame=1.304m` | `rapier` / `dynamic_event` / `free_fall` (poseLock=false, ff=true, stsLock=false) | t=0, sleep=false, m=2950kg, vy=0.03 | 7 (joint_oog_lashing,rope_upper_0,rope_upper_1,rope_upper_2) | brk=0 / live=8 |
