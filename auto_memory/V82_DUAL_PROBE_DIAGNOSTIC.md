# SAFELIFT3D v8.2 — BẢNG ĐO KÉP COLLIDER↔MESH (AAA-U1) & DUMP TRẠNG THÁI (AAA-U3) — PHA 5B.3

- **Thời điểm đo:** 2026-12-15T12:23:46.433Z · **Chế độ:** `deterministicStepMode = true` (Intel Arc 1920×1080)

## 1. Bảng Đo Kép AAA-U1: (i) Collider×Collider vs (ii) Mesh×Mesh vs (iii) Lệch Collider↔Mesh

| Seed | Tổ hợp | Mẫu U1 | Cặp vật thể | (i) Collider×Collider (mm) | (ii) Mesh×Mesh Oracle (mm) | (iii) Lệch Collider↔Mesh A/B (mm) | Phân loại nguyên nhân |
| :---: | :--- | :---: | :--- | :---: | :---: | :---: | :--- |
| #1 | 42G1 / H_Beam / trailer_to_ground / `cut_1_leg` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #2 | transformer / Lifting_Beam / trailer_to_ground / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #3 | 22G1 / STS_Direct / trailer_to_ground / `wind_gust_eccentric_cog` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #4 | 42U1 / Bridle_Sling / trailer_to_trailer / `cut_2_legs` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #5 | 42P0 / STS_Cable / trailer_to_ground / `wind_gust_eccentric_cog` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |
| #8 | 22T6 / H_Beam / trailer_to_trailer / `cut_1_leg` | 18 | `trailer_A × tractor_A` | 0 (man=0) | **65.8** | A:184 [dX(-136.6/75.7) dY(-94.7/126.6) dZ(-101.5/184)] / B:290.5 [dX(30.2/-127.8) dY(-4.1/-41.1) dZ(290.5/-203.3)] | **`COLLIDER_MESH_MISMATCH`** |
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
| #5 | 42P0 / STS_Cable / `wind_gust_eccentric_cog` | 14 | `hoverAirborne minY=3.26m vy=-0.000` | `legacy` / `normal_hoist` / `null` (poseLock=false, ff=false, stsLock=undefined) | NO_RAPIER_BODY (phyVy=0) | 0 () | brk=0 / live=6 |
| #9 | pipe / Bridle_Sling / `cut_2_legs` | 5 | `hoverAirborne minY=4.85m vy=3.336` | `rapier` / `dynamic_event` / `cable_rupture` (poseLock=false, ff=false, stsLock=undefined) | t=0, sleep=false, m=14000kg, vy=3.34 | 2 (rope_leg_2,rope_leg_3) | brk=2 / live=2 |
| #101 | crate / H_Beam / `free_drop_35m` | 3 | `hoverAirborne minY=2.30m vy=-0.000` | `rapier` / `dynamic_event` / `cable_rupture` (poseLock=false, ff=true, stsLock=undefined) | t=0, sleep=false, m=14000kg, vy=-0.00 | 4 (rope_upper_0,rope_upper_1,rope_upper_2,rope_upper_3) | brk=4 / live=4 |
| #102 | transformer / Lifting_Beam / `free_drop_35m` | 0 | — | — | — | — | ✅ PASS (0 U3) |
| #107 | 22P3 / STS_Direct / `free_drop_35m` | 21 | `hoverAirborne minY=3.44m vy=8.926` | `rapier` / `dynamic_event` / `free_fall` (poseLock=false, ff=true, stsLock=false) | t=0, sleep=false, m=2950kg, vy=8.93 | 7 (joint_oog_lashing,rope_upper_0,rope_upper_1,rope_upper_2) | brk=0 / live=8 |
