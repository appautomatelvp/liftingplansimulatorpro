# BÁO CÁO KIỂM TOÁN HÌNH HỌC 3D THỰC TẾ — SAFELIFT3D v7.3 (CHẶNG 1: ĐỦ 3 NHÓM A + B + C)

- **Thời điểm gom báo cáo:** 2026-12-15 02:19:15
- **Độ phân giải & GPU:** `1920×1080` Intel Arc 130T Direct3D11 (3 shard độc lập `group_A/B/C`, 0 chạm `[LOCK-01..06]`, 0 sửa code app)
- **Nhóm A (17 Moóc × Container):** 70 cặp đã soi → **60 cặp vi phạm** (xuyên > 2 mm hoặc lệch gù > 5 mm) | 10 cặp sạch
- **Nhóm B (6 Loại Dầm × Khớp nối):** 14 pha đo → **85 điểm lỗi thép thật** (`pinToHole > 3mm`, `cheekPen > 4mm` hoặc `gap > 5mm`) | 0 cáp xuyên vỏ
- **Nhóm C (Demo 6 Dầm × 4 Bối cảnh):** 10 tổ hợp đã soi → **2 tổ hợp có lỗi** | 8 tổ hợp PASS

---
## NHÓM A — MA TRẬN 17 MOÓC × CONTAINER / HÀNG (ĐÂM XUYÊN SUB-MESH & LỆCH GÙ ISO 1161)
| # | Moóc (`trailerId`) | Nhóm | ISO | Đỉnh xuyên | Sâu Y (mm) | Sâu ngang (mm) | Vùng bị xuyên | Lệch gù (mm) | Đề xuất | Ảnh Macro |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :--- | :---: | :--- | :--- |
| 1 | `SKELETON_20FT_2AXLE` | ISO_CONTAINER_FLEET | `22G1` | 12 | **47.7** | **62.5** | fender_wheel(47.7mm/12v) | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SKELETON_20FT_2AXLE_22G1.png) |
| 2 | `SKELETON_20FT_2AXLE` | ISO_CONTAINER_FLEET | `22T6` | 12 | **47.7** | **62.5** | fender_wheel(47.7mm/12v) | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SKELETON_20FT_2AXLE_22T6.png) |
| 3 | `SKELETON_20FT_2AXLE` | ISO_CONTAINER_FLEET | `22P3` | 12 | **47.7** | **62.5** | fender_wheel(47.7mm/12v) | 0 | CHỈNH CHIỀU CAO VÈ/BOLSTER MOÓC | [PNG](../test-results/v73_macro_audit/A_SKELETON_20FT_2AXLE_22P3.png) |
| 4 | `SKELETON_20FT_US_SLIDER` | ISO_CONTAINER_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SKELETON_20FT_US_SLIDER_22G1.png) |
| 5 | `SKELETON_20FT_US_SLIDER` | ISO_CONTAINER_FLEET | `22T6` | 0 | **0** | **0** | — | 12.7 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SKELETON_20FT_US_SLIDER_22T6.png) |
| 6 | `ISO_TANK_20FT_DROPFRAME` | ISO_CONTAINER_FLEET | `22T6` | 15 | **205.2** | **172** | fender_wheel(153.4mm/6v), side_rail_or_gate(205.2mm/9v) | 12.7 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_ISO_TANK_20FT_DROPFRAME_22T6.png) |
| 7 | `SKELETON_40FT_STRAIGHT` | ISO_CONTAINER_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SKELETON_40FT_STRAIGHT_22G1.png) |
| 8 | `SKELETON_40FT_STRAIGHT` | ISO_CONTAINER_FLEET | `42G1` | 12 | **48.7** | **63.8** | fender_wheel(48.7mm/12v) | 11.8 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SKELETON_40FT_STRAIGHT_42G1.png) |
| 9 | `SKELETON_40FT_STRAIGHT` | ISO_CONTAINER_FLEET | `22T6` | 0 | **0** | **0** | — | 12.7 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SKELETON_40FT_STRAIGHT_22T6.png) |
| 10 | `SKELETON_40FT_STRAIGHT` | ISO_CONTAINER_FLEET | `42P3` | 12 | **48.7** | **63.8** | fender_wheel(48.7mm/12v) | 0 | CHỈNH CHIỀU CAO VÈ/BOLSTER MOÓC | [PNG](../test-results/v73_macro_audit/A_SKELETON_40FT_STRAIGHT_42P3.png) |
| 11 | `GOOSENECK_40FT_HC` | ISO_CONTAINER_FLEET | `42G1` | 186 | **93.6** | **813.9** | gooseneck(93.6mm/186v) | 11.8 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_GOOSENECK_40FT_HC_42G1.png) |
| 12 | `GOOSENECK_40FT_HC` | ISO_CONTAINER_FLEET | `42P3` | 186 | **93.6** | **1198.9** | gooseneck(93.6mm/186v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_GOOSENECK_40FT_HC_42P3.png) |
| 13 | `EXTENDABLE_COMBI_EU` | ISO_CONTAINER_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_22G1.png) |
| 14 | `EXTENDABLE_COMBI_EU` | ISO_CONTAINER_FLEET | `42G1` | 6 | **58.3** | **1003.9** | fender_wheel(58.3mm/6v) | 11.8 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_42G1.png) |
| 15 | `EXTENDABLE_COMBI_EU` | ISO_CONTAINER_FLEET | `45G1` | 6 | **58.3** | **1003.9** | fender_wheel(58.3mm/6v) | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_45G1.png) |
| 16 | `EXTENDABLE_COMBI_EU` | ISO_CONTAINER_FLEET | `22T6` | 0 | **0** | **0** | — | 12.7 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_22T6.png) |
| 17 | `EXTENDABLE_COMBI_EU` | ISO_CONTAINER_FLEET | `42P3` | 6 | **58.3** | **1388.9** | fender_wheel(58.3mm/6v) | 0 | CHỈNH CHIỀU CAO VÈ/BOLSTER MOÓC | [PNG](../test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_42P3.png) |
| 18 | `CONTAINER_TIPPER_40FT` | ISO_CONTAINER_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_CONTAINER_TIPPER_40FT_22G1.png) |
| 19 | `CONTAINER_TIPPER_40FT` | ISO_CONTAINER_FLEET | `42G1` | 0 | **0** | **0** | — | 11.8 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_CONTAINER_TIPPER_40FT_42G1.png) |
| 20 | `CONTAINER_TIPPER_40FT` | ISO_CONTAINER_FLEET | `22T6` | 24 | **89.1** | **56.9** | side_rail_or_gate(89.1mm/24v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_CONTAINER_TIPPER_40FT_22T6.png) |
| 21 | `PORT_BOMB_CART_45FT` | ISO_CONTAINER_FLEET | `22G1` | 24 | **87.3** | **38.9** | side_rail_or_gate(87.3mm/24v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_22G1.png) |
| 22 | `PORT_BOMB_CART_45FT` | ISO_CONTAINER_FLEET | `42G1` | 72 | **88.4** | **343.9** | side_rail_or_gate(88.4mm/72v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_42G1.png) |
| 23 | `PORT_BOMB_CART_45FT` | ISO_CONTAINER_FLEET | `45G1` | 72 | **88.8** | **343.9** | side_rail_or_gate(88.8mm/72v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_45G1.png) |
| 24 | `PORT_BOMB_CART_45FT` | ISO_CONTAINER_FLEET | `22T6` | 24 | **88.8** | **56.9** | side_rail_or_gate(88.8mm/24v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_22T6.png) |
| 25 | `PORT_BOMB_CART_45FT` | ISO_CONTAINER_FLEET | `22P3` | 180 | **379** | **389** | side_rail_or_gate(379mm/180v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_22P3.png) |
| 26 | `PORT_BOMB_CART_45FT` | ISO_CONTAINER_FLEET | `42P3` | 396 | **379** | **728.9** | side_rail_or_gate(379mm/396v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_42P3.png) |
| 27 | `PORT_ROLL_TRAILER_RORO` | ISO_CONTAINER_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_ROLL_TRAILER_RORO_22G1.png) |
| 28 | `PORT_ROLL_TRAILER_RORO` | ISO_CONTAINER_FLEET | `42G1` | 243 | **273.2** | **357.3** | side_rail_or_gate(254.4mm/160v), gooseneck(273.2mm/83v) | 11.8 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_ROLL_TRAILER_RORO_42G1.png) |
| 29 | `PORT_ROLL_TRAILER_RORO` | ISO_CONTAINER_FLEET | `22T6` | 0 | **0** | **0** | — | 12.7 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_ROLL_TRAILER_RORO_22T6.png) |
| 30 | `PORT_ROLL_TRAILER_RORO` | ISO_CONTAINER_FLEET | `42P3` | 247 | **273.2** | **357.3** | side_rail_or_gate(254.4mm/164v), gooseneck(273.2mm/83v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_PORT_ROLL_TRAILER_RORO_42P3.png) |
| 31 | `FLATBED_STD_40FT` | PROJECT_OOG_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_FLATBED_STD_40FT_22G1.png) |
| 32 | `FLATBED_STD_40FT` | PROJECT_OOG_FLEET | `42G1` | 0 | **0** | **0** | — | 11.8 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_FLATBED_STD_40FT_42G1.png) |
| 33 | `FLATBED_STD_40FT` | PROJECT_OOG_FLEET | `22T6` | 24 | **88.4** | **56.9** | side_rail_or_gate(88.4mm/24v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_FLATBED_STD_40FT_22T6.png) |
| 34 | `FLATBED_STD_40FT` | PROJECT_OOG_FLEET | `42P3` | 12 | **283.4** | **101.1** | fender_wheel(283.4mm/12v) | 0 | CHỈNH CHIỀU CAO VÈ/BOLSTER MOÓC | [PNG](../test-results/v73_macro_audit/A_FLATBED_STD_40FT_42P3.png) |
| 35 | `DROPSIDE_40FT` | PROJECT_OOG_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_DROPSIDE_40FT_22G1.png) |
| 36 | `DROPSIDE_40FT` | PROJECT_OOG_FLEET | `42G1` | 0 | **0** | **0** | — | 11.8 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_DROPSIDE_40FT_42G1.png) |
| 37 | `DROPSIDE_40FT` | PROJECT_OOG_FLEET | `22T6` | 24 | **88.4** | **56.9** | side_rail_or_gate(88.4mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_DROPSIDE_40FT_22T6.png) |
| 38 | `DROPSIDE_40FT` | PROJECT_OOG_FLEET | `22P3` | 24 | **52.3** | **123.6** | gooseneck(52.3mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_DROPSIDE_40FT_22P3.png) |
| 39 | `DROPSIDE_40FT` | PROJECT_OOG_FLEET | `42P3` | 247 | **273.2** | **357.3** | side_rail_or_gate(251.5mm/164v), gooseneck(273.2mm/83v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_DROPSIDE_40FT_42P3.png) |
| 40 | `STEEL_COIL_WELL` | PROJECT_OOG_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_STEEL_COIL_WELL_22G1.png) |
| 41 | `STEEL_COIL_WELL` | PROJECT_OOG_FLEET | `42G1` | 0 | **0** | **0** | — | 11.8 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_STEEL_COIL_WELL_42G1.png) |
| 42 | `STEEL_COIL_WELL` | PROJECT_OOG_FLEET | `22T6` | 24 | **87.3** | **56.9** | side_rail_or_gate(87.3mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_STEEL_COIL_WELL_22T6.png) |
| 43 | `STEEL_COIL_WELL` | PROJECT_OOG_FLEET | `22P3` | 24 | **52.3** | **123.6** | gooseneck(52.3mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_STEEL_COIL_WELL_22P3.png) |
| 44 | `STEEL_COIL_WELL` | PROJECT_OOG_FLEET | `42P3` | 247 | **273.2** | **357.3** | side_rail_or_gate(251.5mm/164v), gooseneck(273.2mm/83v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_STEEL_COIL_WELL_42P3.png) |
| 45 | `LOWBED_5AXLE_RAMPS` | PROJECT_OOG_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_LOWBED_5AXLE_RAMPS_22G1.png) |
| 46 | `LOWBED_5AXLE_RAMPS` | PROJECT_OOG_FLEET | `22T6` | 24 | **87** | **56.9** | side_rail_or_gate(87mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_LOWBED_5AXLE_RAMPS_22T6.png) |
| 47 | `LOWBED_5AXLE_RAMPS` | PROJECT_OOG_FLEET | `22P3` | 24 | **52.3** | **123.6** | gooseneck(52.3mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_LOWBED_5AXLE_RAMPS_22P3.png) |
| 48 | `RGN_LOWBOY_4AXLE` | PROJECT_OOG_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_RGN_LOWBOY_4AXLE_22G1.png) |
| 49 | `RGN_LOWBOY_4AXLE` | PROJECT_OOG_FLEET | `22T6` | 24 | **89.1** | **56.9** | side_rail_or_gate(89.1mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_RGN_LOWBOY_4AXLE_22T6.png) |
| 50 | `STEP_DECK_53FT` | PROJECT_OOG_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_STEP_DECK_53FT_22G1.png) |
| 51 | `STEP_DECK_53FT` | PROJECT_OOG_FLEET | `42G1` | 0 | **0** | **0** | — | 11.8 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_STEP_DECK_53FT_42G1.png) |
| 52 | `STEP_DECK_53FT` | PROJECT_OOG_FLEET | `22T6` | 24 | **88.8** | **56.9** | side_rail_or_gate(88.8mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_STEP_DECK_53FT_22T6.png) |
| 53 | `SPMT_6AXLE_PPU` | PROJECT_OOG_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CHỈNH TÂM GÙ / cargoAlignOffsetX — GIỮ NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SPMT_6AXLE_PPU_22G1.png) |
| 54 | `SPMT_6AXLE_PPU` | PROJECT_OOG_FLEET | `22T6` | 24 | **86.7** | **56.9** | side_rail_or_gate(86.7mm/24v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SPMT_6AXLE_PPU_22T6.png) |
| 55 | `SPMT_6AXLE_PPU` | PROJECT_OOG_FLEET | `22P3` | 24 | **52.3** | **123.6** | gooseneck(52.3mm/24v) | 0 | CHỈNH HÌNH HỌC MOÓC / vị trí cổ ngỗng-phễu, GIỮ NGUYÊN NHỊP GÙ ISO 1161 | [PNG](../test-results/v73_macro_audit/A_SPMT_6AXLE_PPU_22P3.png) |
| 56 | `LOGGING_POLE_BOLSTER` | PROJECT_OOG_FLEET | `22G1` | 0 | **0** | **0** | — | 7.5 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_22G1.png) |
| 57 | `LOGGING_POLE_BOLSTER` | PROJECT_OOG_FLEET | `42G1` | 0 | **0** | **0** | — | 11.8 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_42G1.png) |
| 58 | `LOGGING_POLE_BOLSTER` | PROJECT_OOG_FLEET | `22T6` | 24 | **88.4** | **56.9** | side_rail_or_gate(88.4mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_22T6.png) |
| 59 | `LOGGING_POLE_BOLSTER` | PROJECT_OOG_FLEET | `22P3` | 24 | **52.3** | **123.6** | gooseneck(52.3mm/24v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_22P3.png) |
| 60 | `LOGGING_POLE_BOLSTER` | PROJECT_OOG_FLEET | `42P3` | 247 | **273.2** | **357.3** | side_rail_or_gate(239.7mm/164v), gooseneck(273.2mm/83v) | 0 | CẤM GHÉP container ISO (lệch công năng moóc hàng dự án) | [PNG](../test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_42P3.png) |

### A.2 Các cặp ĐẠT SẠCH (xuyên <= 2 mm & lệch gù <= 5 mm)
- `SKELETON_20FT_US_SLIDER` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_40FT_STRAIGHT` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `EXTENDABLE_COMBI_EU` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `CONTAINER_TIPPER_40FT` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `CONTAINER_TIPPER_40FT` × `42P3` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_ROLL_TRAILER_RORO` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `FLATBED_STD_40FT` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `RGN_LOWBOY_4AXLE` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `STEP_DECK_53FT` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `STEP_DECK_53FT` × `42P3` (penY=0mm, penH=0mm, twErr=0mm)

---
## NHÓM B — KHỚP NỐI PHẦN CỨNG CHUẨN HÓA (HẾT BÁO GIẢ BOX3 — CHỈ BẮT LỖI THÉP XUYÊN THÉP / HỞ THẬT)
| # | Loại Dầm | Pha | Cặp khớp nối | `pinToHole` (>3mm) | `cheekPen` (>4mm) | `gap` (>5mm) | Ghi chú |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| 1 | `modular_spreader` | check_lift | `BeamLug <-> JointShackle[upper:1]` | **0** | **39** | **0** | skew=90deg |
| 2 | `modular_spreader` | check_lift | `BeamLug <-> JointShackle[leg:0]` | **0** | **20.8** | **0** | skew=32.2deg |
| 3 | `modular_spreader` | check_lift | `BeamLug <-> JointShackle[leg:3]` | **0** | **20.8** | **0** | skew=32.2deg |
| 4 | `modular_spreader` | check_lift | `BeamLug <-> JointShackle[upper:0]` | **0** | **39** | **0** | skew=90deg |
| 5 | `modular_spreader` | check_lift | `BeamLug <-> JointShackle[leg:1]` | **0** | **20.8** | **0** | skew=32.2deg |
| 6 | `modular_spreader` | check_lift | `BeamLug <-> JointShackle[leg:2]` | **0** | **20.8** | **0** | skew=32.2deg |
| 7 | `modular_spreader` | check_lift | `PadEye_LP1 <-> Shackle_LP1` | **0** | **20.8** | **0** | skew=32.2deg |
| 8 | `modular_spreader` | check_lift | `PadEye_LP2 <-> Shackle_LP2` | **0** | **20.8** | **0** | skew=32.2deg |
| 9 | `modular_spreader` | check_lift | `PadEye_LP3 <-> Shackle_LP3` | **0** | **20.8** | **0** | skew=32.2deg |
| 10 | `modular_spreader` | check_lift | `PadEye_LP4 <-> Shackle_LP4` | **0** | **20.8** | **0** | skew=32.2deg |
| 11 | `modular_spreader` | lift_2m | `BeamLug <-> JointShackle[upper:1]` | **0** | **39** | **0** | skew=90deg |
| 12 | `modular_spreader` | lift_2m | `BeamLug <-> JointShackle[leg:0]` | **0** | **20.8** | **0** | skew=32.2deg |
| 13 | `modular_spreader` | lift_2m | `BeamLug <-> JointShackle[leg:3]` | **0** | **20.8** | **0** | skew=32.2deg |
| 14 | `modular_spreader` | lift_2m | `BeamLug <-> JointShackle[upper:0]` | **0** | **39** | **0** | skew=90deg |
| 15 | `modular_spreader` | lift_2m | `BeamLug <-> JointShackle[leg:1]` | **0** | **20.8** | **0** | skew=32.3deg |
| 16 | `modular_spreader` | lift_2m | `BeamLug <-> JointShackle[leg:2]` | **0** | **20.8** | **0** | skew=32.2deg |
| 17 | `modular_spreader` | lift_2m | `PadEye_LP1 <-> Shackle_LP1` | **0** | **20.8** | **0** | skew=32.2deg |
| 18 | `modular_spreader` | lift_2m | `PadEye_LP2 <-> Shackle_LP2` | **0** | **20.8** | **0** | skew=32.2deg |
| 19 | `modular_spreader` | lift_2m | `PadEye_LP3 <-> Shackle_LP3` | **0** | **20.8** | **0** | skew=32.2deg |
| 20 | `modular_spreader` | lift_2m | `PadEye_LP4 <-> Shackle_LP4` | **0** | **20.8** | **0** | skew=32.2deg |
| 21 | `lifting_beam` | check_lift | `BeamLug <-> JointShackle[upper:1]` | **0** | **39** | **0** | skew=90deg |
| 22 | `lifting_beam` | check_lift | `BeamLug <-> JointShackle[upper:0]` | **0** | **39** | **0** | skew=90deg |
| 23 | `lifting_beam` | lift_2m | `BeamLug <-> JointShackle[upper:1]` | **0** | **39** | **0** | skew=89.8deg |
| 24 | `lifting_beam` | lift_2m | `BeamLug <-> JointShackle[upper:0]` | **0** | **39** | **0** | skew=89.9deg |
| 25 | `h_beam` | check_lift | `BeamLug <-> JointShackle[upper:0]` | **0** | **38.6** | **0** | skew=81.8deg |
| 26 | `h_beam` | check_lift | `BeamLug <-> JointShackle[leg:0]` | **0** | **27.6** | **0** | skew=45deg |
| 27 | `h_beam` | check_lift | `BeamLug <-> JointShackle[upper:1]` | **0** | **38.6** | **0** | skew=81.8deg |
| 28 | `h_beam` | check_lift | `BeamLug <-> JointShackle[leg:1]` | **0** | **27.6** | **0** | skew=45deg |
| 29 | `h_beam` | check_lift | `BeamLug <-> JointShackle[upper:2]` | **0** | **38.6** | **0** | skew=81.8deg |
| 30 | `h_beam` | check_lift | `BeamLug <-> JointShackle[leg:2]` | **0** | **27.6** | **0** | skew=45deg |
| 31 | `h_beam` | check_lift | `BeamLug <-> JointShackle[upper:3]` | **0** | **38.6** | **0** | skew=81.8deg |
| 32 | `h_beam` | check_lift | `BeamLug <-> JointShackle[leg:3]` | **0** | **27.6** | **0** | skew=45deg |
| 33 | `h_beam` | lift_2m | `BeamLug <-> JointShackle[upper:0]` | **0** | **38.6** | **0** | skew=81.8deg |
| 34 | `h_beam` | lift_2m | `BeamLug <-> JointShackle[leg:0]` | **0** | **27.5** | **0** | skew=44.8deg |
| 35 | `h_beam` | lift_2m | `BeamLug <-> JointShackle[upper:1]` | **0** | **38.6** | **0** | skew=81.8deg |
| 36 | `h_beam` | lift_2m | `BeamLug <-> JointShackle[leg:1]` | **0** | **27.6** | **0** | skew=45.1deg |
| 37 | `h_beam` | lift_2m | `BeamLug <-> JointShackle[upper:2]` | **0** | **38.6** | **0** | skew=81.7deg |
| 38 | `h_beam` | lift_2m | `BeamLug <-> JointShackle[leg:2]` | **0** | **26.7** | **0** | skew=43.3deg |
| 39 | `h_beam` | lift_2m | `BeamLug <-> JointShackle[upper:3]` | **0** | **38.6** | **0** | skew=81.8deg |
| 40 | `h_beam` | lift_2m | `BeamLug <-> JointShackle[leg:3]` | **0** | **28.5** | **0** | skew=46.9deg |
| 41 | `sts_spreader_direct` | check_lift | `STS_SeatingPad <-> ContainerRoof` | **0** | **0** | **10** | seatingPadY=2.805 roofY=2.795 |
| 42 | `sts_spreader_cable` | check_lift | `BeamLug <-> JointShackle[leg:0]` | **0** | **38.6** | **0** | skew=82.2deg |
| 43 | `sts_spreader_cable` | check_lift | `BeamLug <-> JointShackle[leg:1]` | **0** | **38.6** | **0** | skew=82.2deg |
| 44 | `sts_spreader_cable` | check_lift | `BeamLug <-> JointShackle[leg:2]` | **0** | **38.6** | **0** | skew=82.2deg |
| 45 | `sts_spreader_cable` | check_lift | `BeamLug <-> JointShackle[leg:3]` | **0** | **38.6** | **0** | skew=82.2deg |
| 46 | `sts_spreader_cable` | check_lift | `PadEye_LP1 <-> Shackle_LP1` | **0** | **116.1** | **0** | skew=7.7deg |
| 47 | `sts_spreader_cable` | check_lift | `PadEye_LP2 <-> Shackle_LP2` | **0** | **116.1** | **0** | skew=7.7deg |
| 48 | `sts_spreader_cable` | check_lift | `PadEye_LP3 <-> Shackle_LP3` | **0** | **116.1** | **0** | skew=7.7deg |
| 49 | `sts_spreader_cable` | check_lift | `PadEye_LP4 <-> Shackle_LP4` | **0** | **116.1** | **0** | skew=7.7deg |
| 50 | `sts_spreader_cable` | lift_2m | `BeamLug <-> JointShackle[leg:0]` | **0** | **38.6** | **0** | skew=82.3deg |
| 51 | `sts_spreader_cable` | lift_2m | `BeamLug <-> JointShackle[leg:1]` | **0** | **38.6** | **0** | skew=82.2deg |
| 52 | `sts_spreader_cable` | lift_2m | `BeamLug <-> JointShackle[leg:2]` | **0** | **38.6** | **0** | skew=82.2deg |
| 53 | `sts_spreader_cable` | lift_2m | `BeamLug <-> JointShackle[leg:3]` | **0** | **38.6** | **0** | skew=82.2deg |
| 54 | `sts_spreader_cable` | lift_2m | `PadEye_LP1 <-> Shackle_LP1` | **0** | **116.1** | **0** | skew=7.9deg |
| 55 | `sts_spreader_cable` | lift_2m | `PadEye_LP2 <-> Shackle_LP2` | **0** | **116.1** | **0** | skew=7.9deg |
| 56 | `sts_spreader_cable` | lift_2m | `PadEye_LP3 <-> Shackle_LP3` | **0** | **116.1** | **0** | skew=7.9deg |
| 57 | `sts_spreader_cable` | lift_2m | `PadEye_LP4 <-> Shackle_LP4` | **0** | **116.1** | **0** | skew=7.9deg |
| 58 | `bridle_sling` | check_lift | `PadEye_LP1 <-> Shackle_LP1` | **0** | **15.3** | **0** | skew=23.1deg |
| 59 | `bridle_sling` | check_lift | `PadEye_LP2 <-> Shackle_LP2` | **0** | **15.3** | **0** | skew=23.1deg |
| 60 | `bridle_sling` | check_lift | `PadEye_LP3 <-> Shackle_LP3` | **0** | **15.3** | **0** | skew=23.1deg |
| 61 | `bridle_sling` | check_lift | `PadEye_LP4 <-> Shackle_LP4` | **0** | **15.3** | **0** | skew=23.1deg |
| 62 | `bridle_sling` | lift_2m | `PadEye_LP1 <-> Shackle_LP1` | **0** | **15.3** | **0** | skew=23.1deg |
| 63 | `bridle_sling` | lift_2m | `PadEye_LP2 <-> Shackle_LP2` | **0** | **15.3** | **0** | skew=23.1deg |
| 64 | `bridle_sling` | lift_2m | `PadEye_LP3 <-> Shackle_LP3` | **0** | **15.3** | **0** | skew=23.1deg |
| 65 | `bridle_sling` | lift_2m | `PadEye_LP4 <-> Shackle_LP4` | **0** | **15.3** | **0** | skew=23.1deg |
| 66 | `basket_spreader` | check_lift | `MasterLink <-> UpperEye[0]` | **0** | **0** | **11.1** | distToMlBox=11.1mm |
| 67 | `basket_spreader` | check_lift | `MasterLink <-> UpperEye[3]` | **0** | **0** | **11.1** | distToMlBox=11.1mm |
| 68 | `basket_spreader` | check_lift | `BeamLug <-> JointShackle[upper:0]` | **0** | **36.2** | **0** | skew=68deg |
| 69 | `basket_spreader` | check_lift | `BeamLug <-> JointShackle[leg:0]` | **0** | **14.4** | **0** | skew=21.7deg |
| 70 | `basket_spreader` | check_lift | `BeamLug <-> JointShackle[upper:3]` | **0** | **36.2** | **0** | skew=68deg |
| 71 | `basket_spreader` | check_lift | `BeamLug <-> JointShackle[leg:3]` | **0** | **14.4** | **0** | skew=21.7deg |
| 72 | `basket_spreader` | check_lift | `BeamLug <-> JointShackle[upper:1]` | **0** | **36.2** | **0** | skew=68deg |
| 73 | `basket_spreader` | check_lift | `BeamLug <-> JointShackle[leg:1]` | **0** | **14.4** | **0** | skew=21.7deg |
| 74 | `basket_spreader` | check_lift | `BeamLug <-> JointShackle[upper:2]` | **0** | **36.2** | **0** | skew=68deg |
| 75 | `basket_spreader` | check_lift | `BeamLug <-> JointShackle[leg:2]` | **0** | **14.4** | **0** | skew=21.7deg |
| 76 | `basket_spreader` | lift_2m | `MasterLink <-> UpperEye[1]` | **0** | **0** | **10.7** | distToMlBox=10.7mm |
| 77 | `basket_spreader` | lift_2m | `MasterLink <-> UpperEye[2]` | **0** | **0** | **10.7** | distToMlBox=10.7mm |
| 78 | `basket_spreader` | lift_2m | `BeamLug <-> JointShackle[upper:0]` | **0** | **36.5** | **0** | skew=69.4deg |
| 79 | `basket_spreader` | lift_2m | `BeamLug <-> JointShackle[leg:0]` | **0** | **17.1** | **0** | skew=26deg |
| 80 | `basket_spreader` | lift_2m | `BeamLug <-> JointShackle[upper:3]` | **0** | **36.5** | **0** | skew=69.4deg |
| 81 | `basket_spreader` | lift_2m | `BeamLug <-> JointShackle[leg:3]` | **0** | **17.1** | **0** | skew=26deg |
| 82 | `basket_spreader` | lift_2m | `BeamLug <-> JointShackle[upper:1]` | **0** | **36.5** | **0** | skew=69.4deg |
| 83 | `basket_spreader` | lift_2m | `BeamLug <-> JointShackle[leg:1]` | **0** | **17** | **0** | skew=25.9deg |
| 84 | `basket_spreader` | lift_2m | `BeamLug <-> JointShackle[upper:2]` | **0** | **36.5** | **0** | skew=69.4deg |
| 85 | `basket_spreader` | lift_2m | `BeamLug <-> JointShackle[leg:2]` | **0** | **17** | **0** | skew=25.9deg |

### B.2 Tổng hợp 6 Loại Dầm
- **`modular_spreader` (check_lift)**: 17 cặp | **10 vi phạm** | maxPinErr=0mm | maxCheekPen=39mm | maxGap=3.6mm | cáp xuyên vỏ=0
- **`modular_spreader` (lift_2m)**: 17 cặp | **10 vi phạm** | maxPinErr=0mm | maxCheekPen=39mm | maxGap=3.7mm | cáp xuyên vỏ=0
- **`lifting_beam` (check_lift)**: 17 cặp | **2 vi phạm** | maxPinErr=0mm | maxCheekPen=39mm | maxGap=3.5mm | cáp xuyên vỏ=0
- **`lifting_beam` (lift_2m)**: 17 cặp | **2 vi phạm** | maxPinErr=0mm | maxCheekPen=39mm | maxGap=3.6mm | cáp xuyên vỏ=0
- **`h_beam` (check_lift)**: 21 cặp | **8 vi phạm** | maxPinErr=0mm | maxCheekPen=38.6mm | maxGap=4.9mm | cáp xuyên vỏ=0
- **`h_beam` (lift_2m)**: 21 cặp | **8 vi phạm** | maxPinErr=0mm | maxCheekPen=38.6mm | maxGap=4.9mm | cáp xuyên vỏ=0
- **`sts_spreader_direct` (check_lift)**: 1 cặp | **1 vi phạm** | maxPinErr=0mm | maxCheekPen=0mm | maxGap=10mm | cáp xuyên vỏ=0
- **`sts_spreader_direct` (lift_2m)**: 1 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=0mm | maxGap=0mm | cáp xuyên vỏ=0
- **`sts_spreader_cable` (check_lift)**: 12 cặp | **8 vi phạm** | maxPinErr=0mm | maxCheekPen=116.1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`sts_spreader_cable` (lift_2m)**: 12 cặp | **8 vi phạm** | maxPinErr=0mm | maxCheekPen=116.1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`bridle_sling` (check_lift)**: 13 cặp | **4 vi phạm** | maxPinErr=0mm | maxCheekPen=15.3mm | maxGap=0mm | cáp xuyên vỏ=0
- **`bridle_sling` (lift_2m)**: 13 cặp | **4 vi phạm** | maxPinErr=0mm | maxCheekPen=15.3mm | maxGap=0mm | cáp xuyên vỏ=0
- **`basket_spreader` (check_lift)**: 21 cặp | **10 vi phạm** | maxPinErr=0mm | maxCheekPen=36.2mm | maxGap=11.1mm | cáp xuyên vỏ=0
- **`basket_spreader` (lift_2m)**: 21 cặp | **10 vi phạm** | maxPinErr=0mm | maxCheekPen=36.5mm | maxGap=10.7mm | cáp xuyên vỏ=0

---
## NHÓM C — MA TRẬN DEMO 6 DẦM × 4 BỐI CẢNH (`yard`, `trailer_to_ground`, `ground_to_trailer`, `trailer_to_trailer`)
| # | Loại Dầm | Bối cảnh | Khung hình | Vi phạm Watchdog | Cáp xuyên vỏ | Nghiêng max | Trạng thái | Chi tiết lỗi | Ảnh |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| 1 | `modular_spreader` | `none` | 159 | 36 | 0 | 0° | ❌ LỖI | WD:AAA_03_CABLE_LAW(tautRatio=1.0948 (L=10.663/L0=9.740)) | HW_flag:10 | [PNG](../test-results/v73_macro_audit/C_modular_spreader_none.png) |
| 2 | `modular_spreader` | `trailer_to_ground` | 205 | 14 | 0 | 0° | ❌ LỖI | WD:AAA_03_CABLE_LAW(tautRatio=1.0948 (L=10.663/L0=9.740)) | HW_flag:10 | [PNG](../test-results/v73_macro_audit/C_modular_spreader_trailer_to_ground.png) |
| 3 | `lifting_beam` | `ground_to_trailer` | 320 | 0 | 0 | 0° | ✅ PASS | HW_flag:10 | [PNG](../test-results/v73_macro_audit/C_lifting_beam_ground_to_trailer.png) |
| 4 | `lifting_beam` | `trailer_to_trailer` | 423 | 0 | 0 | 0° | ✅ PASS | HW_flag:10 | [PNG](../test-results/v73_macro_audit/C_lifting_beam_trailer_to_trailer.png) |
| 5 | `h_beam` | `trailer_to_trailer` | 484 | 0 | 0 | 0° | ✅ PASS | HW_flag:12 | [PNG](../test-results/v73_macro_audit/C_h_beam_trailer_to_trailer.png) |
| 6 | `h_beam` | `none` | 517 | 0 | 0 | 0° | ✅ PASS | HW_flag:12 | [PNG](../test-results/v73_macro_audit/C_h_beam_none.png) |
| 7 | `sts_spreader` | `trailer_to_trailer` | 635 | 0 | 0 | 0° | ✅ PASS | HW_flag:1 | [PNG](../test-results/v73_macro_audit/C_sts_spreader_trailer_to_trailer.png) |
| 8 | `sts_spreader` | `none` | 774 | 0 | 0 | 0° | ✅ PASS | HW_flag:1 | [PNG](../test-results/v73_macro_audit/C_sts_spreader_none.png) |
| 9 | `bridle_sling` | `trailer_to_ground` | 864 | 0 | 0 | 0° | ✅ PASS | HW_flag:4 | [PNG](../test-results/v73_macro_audit/C_bridle_sling_trailer_to_ground.png) |
| 10 | `basket_spreader` | `ground_to_trailer` | 945 | 0 | 0 | 0° | ✅ PASS | HW_flag:14 | [PNG](../test-results/v73_macro_audit/C_basket_spreader_ground_to_trailer.png) |

---
## NHÓM D — ẢNH CẬN CẢNH MACRO 1920×1080 (89 ảnh tại `test-results/v73_macro_audit/`)
- `test-results/v73_macro_audit/A_CONTAINER_TIPPER_40FT_22G1.png`
- `test-results/v73_macro_audit/A_CONTAINER_TIPPER_40FT_22T6.png`
- `test-results/v73_macro_audit/A_CONTAINER_TIPPER_40FT_42G1.png`
- `test-results/v73_macro_audit/A_DROPSIDE_40FT_22G1.png`
- `test-results/v73_macro_audit/A_DROPSIDE_40FT_22P3.png`
- `test-results/v73_macro_audit/A_DROPSIDE_40FT_22T6.png`
- `test-results/v73_macro_audit/A_DROPSIDE_40FT_42G1.png`
- `test-results/v73_macro_audit/A_DROPSIDE_40FT_42P3.png`
- `test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_22G1.png`
- `test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_22T6.png`
- `test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_42G1.png`
- `test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_42P3.png`
- `test-results/v73_macro_audit/A_EXTENDABLE_COMBI_EU_45G1.png`
- `test-results/v73_macro_audit/A_FLATBED_STD_40FT_22G1.png`
- `test-results/v73_macro_audit/A_FLATBED_STD_40FT_22T6.png`
- `test-results/v73_macro_audit/A_FLATBED_STD_40FT_42G1.png`
- `test-results/v73_macro_audit/A_FLATBED_STD_40FT_42P3.png`
- `test-results/v73_macro_audit/A_GOOSENECK_40FT_HC_42G1.png`
- `test-results/v73_macro_audit/A_GOOSENECK_40FT_HC_42P3.png`
- `test-results/v73_macro_audit/A_ISO_TANK_20FT_DROPFRAME_22T6.png`
- `test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_22G1.png`
- `test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_22P3.png`
- `test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_22T6.png`
- `test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_42G1.png`
- `test-results/v73_macro_audit/A_LOGGING_POLE_BOLSTER_42P3.png`
- `test-results/v73_macro_audit/A_LOWBED_5AXLE_RAMPS_22G1.png`
- `test-results/v73_macro_audit/A_LOWBED_5AXLE_RAMPS_22P3.png`
- `test-results/v73_macro_audit/A_LOWBED_5AXLE_RAMPS_22T6.png`
- `test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_22G1.png`
- `test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_22P3.png`
- `test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_22T6.png`
- `test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_42G1.png`
- `test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_42P3.png`
- `test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_45G1.png`
- `test-results/v73_macro_audit/A_PORT_ROLL_TRAILER_RORO_22G1.png`
- `test-results/v73_macro_audit/A_PORT_ROLL_TRAILER_RORO_22T6.png`
- `test-results/v73_macro_audit/A_PORT_ROLL_TRAILER_RORO_42G1.png`
- `test-results/v73_macro_audit/A_PORT_ROLL_TRAILER_RORO_42P3.png`
- `test-results/v73_macro_audit/A_RGN_LOWBOY_4AXLE_22G1.png`
- `test-results/v73_macro_audit/A_RGN_LOWBOY_4AXLE_22T6.png`
- `test-results/v73_macro_audit/A_SKELETON_20FT_2AXLE_22G1.png`
- `test-results/v73_macro_audit/A_SKELETON_20FT_2AXLE_22P3.png`
- `test-results/v73_macro_audit/A_SKELETON_20FT_2AXLE_22T6.png`
- `test-results/v73_macro_audit/A_SKELETON_20FT_US_SLIDER_22G1.png`
- `test-results/v73_macro_audit/A_SKELETON_20FT_US_SLIDER_22T6.png`
- `test-results/v73_macro_audit/A_SKELETON_40FT_STRAIGHT_22G1.png`
- `test-results/v73_macro_audit/A_SKELETON_40FT_STRAIGHT_22T6.png`
- `test-results/v73_macro_audit/A_SKELETON_40FT_STRAIGHT_42G1.png`
- `test-results/v73_macro_audit/A_SKELETON_40FT_STRAIGHT_42P3.png`
- `test-results/v73_macro_audit/A_SPMT_6AXLE_PPU_22G1.png`
- `test-results/v73_macro_audit/A_SPMT_6AXLE_PPU_22P3.png`
- `test-results/v73_macro_audit/A_SPMT_6AXLE_PPU_22T6.png`
- `test-results/v73_macro_audit/A_STEEL_COIL_WELL_22G1.png`
- `test-results/v73_macro_audit/A_STEEL_COIL_WELL_22P3.png`
- `test-results/v73_macro_audit/A_STEEL_COIL_WELL_22T6.png`
- `test-results/v73_macro_audit/A_STEEL_COIL_WELL_42G1.png`
- `test-results/v73_macro_audit/A_STEEL_COIL_WELL_42P3.png`
- `test-results/v73_macro_audit/A_STEP_DECK_53FT_22G1.png`
- `test-results/v73_macro_audit/A_STEP_DECK_53FT_22T6.png`
- `test-results/v73_macro_audit/A_STEP_DECK_53FT_42G1.png`
- `test-results/v73_macro_audit/B_basket_spreader_beam_shackle.png`
- `test-results/v73_macro_audit/B_basket_spreader_cargo_padeye_shackle.png`
- `test-results/v73_macro_audit/B_basket_spreader_hook_masterlink.png`
- `test-results/v73_macro_audit/B_bridle_sling_cargo_padeye_shackle.png`
- `test-results/v73_macro_audit/B_bridle_sling_hook_masterlink.png`
- `test-results/v73_macro_audit/B_h_beam_beam_shackle.png`
- `test-results/v73_macro_audit/B_h_beam_cargo_padeye_shackle.png`
- `test-results/v73_macro_audit/B_h_beam_hook_masterlink.png`
- `test-results/v73_macro_audit/B_lifting_beam_beam_shackle.png`
- `test-results/v73_macro_audit/B_lifting_beam_cargo_padeye_shackle.png`
- `test-results/v73_macro_audit/B_lifting_beam_hook_masterlink.png`
- `test-results/v73_macro_audit/B_modular_spreader_beam_shackle.png`
- `test-results/v73_macro_audit/B_modular_spreader_cargo_padeye_shackle.png`
- `test-results/v73_macro_audit/B_modular_spreader_hook_masterlink.png`
- `test-results/v73_macro_audit/B_sts_spreader_cable_beam_shackle.png`
- `test-results/v73_macro_audit/B_sts_spreader_cable_cargo_padeye_shackle.png`
- `test-results/v73_macro_audit/B_sts_spreader_cable_hook_masterlink.png`
- `test-results/v73_macro_audit/B_sts_spreader_direct_beam_shackle.png`
- `test-results/v73_macro_audit/B_sts_spreader_direct_hook_masterlink.png`
- `test-results/v73_macro_audit/C_basket_spreader_ground_to_trailer.png`
- `test-results/v73_macro_audit/C_bridle_sling_trailer_to_ground.png`
- `test-results/v73_macro_audit/C_h_beam_none.png`
- `test-results/v73_macro_audit/C_h_beam_trailer_to_trailer.png`
- `test-results/v73_macro_audit/C_lifting_beam_ground_to_trailer.png`
- `test-results/v73_macro_audit/C_lifting_beam_trailer_to_trailer.png`
- `test-results/v73_macro_audit/C_modular_spreader_none.png`
- `test-results/v73_macro_audit/C_modular_spreader_trailer_to_ground.png`
- `test-results/v73_macro_audit/C_sts_spreader_none.png`
- `test-results/v73_macro_audit/C_sts_spreader_trailer_to_trailer.png`
