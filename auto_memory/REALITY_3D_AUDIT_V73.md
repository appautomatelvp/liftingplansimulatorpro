# BÁO CÁO KIỂM TOÁN HÌNH HỌC 3D THỰC TẾ — SAFELIFT3D v7.3A (ĐỦ 3 NHÓM A + B + C)

- **Thời điểm gom báo cáo:** 2026-12-15 03:49:37
- **Độ phân giải & GPU:** `1920×1080` Intel Arc 130T Direct3D11 (3 shard độc lập `group_A/B/C`, 0 chạm `[LOCK-01..06]`, 0 nới lỏng ngưỡng đo)
- **Nhóm A (17 Moóc × Container):** 45 cặp đã soi → **0 cặp vi phạm** (xuyên > 2 mm hoặc lệch gù > 5 mm) | 45 cặp sạch
- **Nhóm B (6 Loại Dầm × Khớp nối):** 14 pha đo → **0 điểm lỗi thép thật** (`pinToHole > 3mm`, `cheekPen > 4mm`, `gap > 5mm`, `selfCollision > 2mm`, `sidePull > 12°`) | 0 cáp xuyên vỏ
- **Nhóm C (Demo 6 Dầm × 4 Bối cảnh):** 10 tổ hợp đã soi → **0 tổ hợp có lỗi** | 10 tổ hợp PASS

---
## NHÓM A — MA TRẬN 17 MOÓC × CONTAINER / HÀNG (ĐÂM XUYÊN SUB-MESH & LỆCH GÙ ISO 1161)
| # | Moóc (`trailerId`) | Nhóm | ISO | Đỉnh xuyên | Sâu Y (mm) | Sâu ngang (mm) | Vùng bị xuyên | Lệch gù (mm) | Đề xuất | Ảnh Macro |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :--- | :---: | :--- | :--- |

### A.2 Các cặp ĐẠT SẠCH (xuyên <= 2 mm & lệch gù <= 5 mm)
- `SKELETON_20FT_2AXLE` × `22G1` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_20FT_2AXLE` × `22T6` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_20FT_2AXLE` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_20FT_US_SLIDER` × `22G1` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_20FT_US_SLIDER` × `22T6` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_20FT_US_SLIDER` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `ISO_TANK_20FT_DROPFRAME` × `22T6` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_40FT_STRAIGHT` × `22G1` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_40FT_STRAIGHT` × `42G1` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_40FT_STRAIGHT` × `22T6` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_40FT_STRAIGHT` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `SKELETON_40FT_STRAIGHT` × `42P3` (penY=0mm, penH=0mm, twErr=0mm)
- `GOOSENECK_40FT_HC` × `42G1` (penY=0mm, penH=0mm, twErr=0mm)
- `EXTENDABLE_COMBI_EU` × `22G1` (penY=0mm, penH=0mm, twErr=0mm)
- `EXTENDABLE_COMBI_EU` × `42G1` (penY=0mm, penH=0mm, twErr=0mm)
- `EXTENDABLE_COMBI_EU` × `45G1` (penY=0mm, penH=0mm, twErr=0mm)
- `EXTENDABLE_COMBI_EU` × `22T6` (penY=0mm, penH=0mm, twErr=0mm)
- `EXTENDABLE_COMBI_EU` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `EXTENDABLE_COMBI_EU` × `42P3` (penY=0mm, penH=0mm, twErr=0mm)
- `CONTAINER_TIPPER_40FT` × `22G1` (penY=0mm, penH=0mm, twErr=0mm)
- `CONTAINER_TIPPER_40FT` × `42G1` (penY=0mm, penH=0mm, twErr=0mm)
- `CONTAINER_TIPPER_40FT` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `CONTAINER_TIPPER_40FT` × `42P3` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_BOMB_CART_45FT` × `22G1` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_BOMB_CART_45FT` × `42G1` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_BOMB_CART_45FT` × `45G1` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_BOMB_CART_45FT` × `22T6` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_BOMB_CART_45FT` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_BOMB_CART_45FT` × `42P3` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_ROLL_TRAILER_RORO` × `22G1` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_ROLL_TRAILER_RORO` × `42G1` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_ROLL_TRAILER_RORO` × `22T6` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_ROLL_TRAILER_RORO` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `PORT_ROLL_TRAILER_RORO` × `42P3` (penY=0mm, penH=0mm, twErr=0mm)
- `FLATBED_STD_40FT` × `22G1` (penY=0mm, penH=0mm, twErr=0mm)
- `FLATBED_STD_40FT` × `42G1` (penY=0mm, penH=0mm, twErr=0mm)
- `FLATBED_STD_40FT` × `22P3` (penY=0mm, penH=0mm, twErr=0mm)
- `FLATBED_STD_40FT` × `42P3` (penY=0mm, penH=0mm, twErr=0mm)
- `DROPSIDE_40FT` × `crate` (penY=0mm, penH=0mm, twErr=0mm)
- `STEEL_COIL_WELL` × `crate` (penY=0mm, penH=0mm, twErr=0mm)
- `LOWBED_5AXLE_RAMPS` × `crate` (penY=0mm, penH=0mm, twErr=0mm)
- `RGN_LOWBOY_4AXLE` × `crate` (penY=0mm, penH=0mm, twErr=0mm)
- `STEP_DECK_53FT` × `crate` (penY=0mm, penH=0mm, twErr=0mm)
- `SPMT_6AXLE_PPU` × `crate` (penY=0mm, penH=0mm, twErr=0mm)
- `LOGGING_POLE_BOLSTER` × `crate` (penY=0mm, penH=0mm, twErr=0mm)

---
## NHÓM B — KHỚP NỐI PHẦN CỨNG CHUẨN HÓA (HẾT BÁO GIẢ BOX3 — CHỈ BẮT LỖI THÉP XUYÊN THÉP / HỞ THẬT)
| # | Loại Dầm | Pha | Cặp khớp nối | `pinToHole` (>3mm) | `cheekPen` (>4mm) | `gap` (>5mm) | Ghi chú |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| — | *(0 lỗi thép thật)* | — | — | 0 | 0 | 0 | — |

### B.2 Tổng hợp 6 Loại Dầm
- **`modular_spreader` (check_lift)**: 23 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`modular_spreader` (lift_2m)**: 23 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`lifting_beam` (check_lift)**: 23 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`lifting_beam` (lift_2m)**: 23 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`h_beam` (check_lift)**: 29 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`h_beam` (lift_2m)**: 29 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`sts_spreader_direct` (check_lift)**: 1 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=0mm | maxGap=0mm | cáp xuyên vỏ=0
- **`sts_spreader_direct` (lift_2m)**: 1 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=0mm | maxGap=0mm | cáp xuyên vỏ=0
- **`sts_spreader_cable` (check_lift)**: 16 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=0mm | maxGap=0mm | cáp xuyên vỏ=0
- **`sts_spreader_cable` (lift_2m)**: 16 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=0mm | maxGap=0mm | cáp xuyên vỏ=0
- **`bridle_sling` (check_lift)**: 13 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`bridle_sling` (lift_2m)**: 13 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`basket_spreader` (check_lift)**: 29 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0
- **`basket_spreader` (lift_2m)**: 29 cặp | **0 vi phạm** | maxPinErr=0mm | maxCheekPen=1mm | maxGap=0mm | cáp xuyên vỏ=0

---
## NHÓM C — MA TRẬN DEMO 6 DẦM × 4 BỐI CẢNH (`yard`, `trailer_to_ground`, `ground_to_trailer`, `trailer_to_trailer`)
| # | Loại Dầm | Bối cảnh | Khung hình | Vi phạm Watchdog | Cáp xuyên vỏ | Nghiêng max | Trạng thái | Chi tiết lỗi | Ảnh |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| 1 | `modular_spreader` | `none` | 78 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_modular_spreader_none.png) |
| 2 | `modular_spreader` | `trailer_to_ground` | 97 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_modular_spreader_trailer_to_ground.png) |
| 3 | `lifting_beam` | `ground_to_trailer` | 178 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_lifting_beam_ground_to_trailer.png) |
| 4 | `lifting_beam` | `trailer_to_trailer` | 250 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_lifting_beam_trailer_to_trailer.png) |
| 5 | `h_beam` | `trailer_to_trailer` | 278 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_h_beam_trailer_to_trailer.png) |
| 6 | `h_beam` | `none` | 312 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_h_beam_none.png) |
| 7 | `sts_spreader` | `trailer_to_trailer` | 409 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_sts_spreader_trailer_to_trailer.png) |
| 8 | `sts_spreader` | `none` | 549 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_sts_spreader_none.png) |
| 9 | `bridle_sling` | `trailer_to_ground` | 629 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_bridle_sling_trailer_to_ground.png) |
| 10 | `basket_spreader` | `ground_to_trailer` | 680 | 0 | 0 | 0° | ✅ PASS | — | [PNG](../test-results/v73_macro_audit/C_basket_spreader_ground_to_trailer.png) |

---
## NHÓM D — ẢNH CẬN CẢNH MACRO 1920×1080 (34 ảnh tại `test-results/v73_macro_audit/`)
- `test-results/v73_macro_audit/A_GOOSENECK_40FT_HC_42G1.png`
- `test-results/v73_macro_audit/A_ISO_TANK_20FT_DROPFRAME_22T6.png`
- `test-results/v73_macro_audit/A_PORT_BOMB_CART_45FT_42G1.png`
- `test-results/v73_macro_audit/A_PORT_ROLL_TRAILER_RORO_42G1.png`
- `test-results/v73_macro_audit/A_SKELETON_40FT_STRAIGHT_42G1.png`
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
