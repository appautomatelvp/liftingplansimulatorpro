# SafeLift3D v5.4 — Tái Kiến Trúc Ma Trận Liên Kết Thực Tế (Strict Typed-Socket Coupling, 0 mm Xuyên Gầm/Bánh Xe & Chuẩn Hóa Tem/Seal/CSC Động Cho Đủ 35 Mã ISO)

- **STATUS:** `ACTIVE`
- **Nhánh thực thi:** `draft/safelift3d-v5-4-strict-linking-and-iso-profiles` (tách từ mốc `v5.3` xanh 6/6 cổng, có backup checkpoint)
- **Khóa `[LOCK-01..06]` & Physics Quarantine:** **0 chạm tuyệt đối `[LOCK-01..06]`**; `src/core/` thuần SI (`m, kg, s, N, rad`, 0 DOM, 0 Three.js); mọi file mới/sửa `< 250` dòng; **0% thương hiệu hãng thứ 3**; `shadowCasters < 1200`.
- **Phát hiện thực địa từ đo `.glb` thật (`22G1` `Door_Right_Pivot` `Rod #3`):**
  - Cụm tai khóa & tay gạt ngang của cột khóa trong cửa phải (`Rod #3`) nằm thực tế tại **`Y ≈ 0.657 m`**, **`Z ≈ 0.748 m`**, **`X ≈ 0.031–0.049 m`** (v5.2 trước đó dùng công thức ước lượng `Y = 0.86 m`, cao hơn lẫy thật `~20 cm`!). Pha 3 sẽ quét chính xác trực tiếp cụm lẫy & tay gạt ngang `Rod #3` từ đỉnh geometry để khóa Bolt Seal `<= 3 mm` và móc Hanging Tag ôm khít thanh ngang tay cầm!

## Các bước thực thi (4 Pha MVP — mọi file < 250 dòng)

- [x] **Pha 1 — Ma Trận Khớp Nối Nghiêm Ngặt Đầu Kéo ↔ Rơ-Moóc ↔ Hàng Hóa (`src/core/`):**
  - Tạo mới `src/core/TransportCompatibilityMatrix.js` (`< 230` dòng, thuần SI):
    - Phân vai tường minh 18 tài sản Đầu kéo (`vehicleRole`: `tractor` vs `adapter` `17_RORO_GOOSENECK_40T` vs `ppu_module` `18_SPMT_DETACHABLE_PPU_360KW` vs `specialized_non_container` `10/15/16`) và `couplingClass` (`FW_STD_HIGHWAY`, `FW_LOWDECK_MEGA`, `FW_PORT_TERMINAL`, `FW_HEAVY_3_5IN`, `RORO_GOOSENECK_CHAIN`, `SPMT_PPU_FLANGE`, `STINGER_AUTO`).
    - Phân vai 32 Rơ-moóc theo `liftCapability` (`ISO_CONTAINER_FLEET` 9 moóc chuyên container, `PROJECT_OOG_FLEET` 8 moóc dự án/OOG, `NON_LIFT_REFERENCE` 15 moóc thùng kín/bồn/ben loại sạch khỏi kịch bản cẩu container).
    - Cổng kiểm toán 4 chiều `validateCouplingPair3D(tractor, trailer)`: (1) Cùng `couplingClass`, (2) Chiều cao mâm kéo `|anchorY - kpY| <= 0.14 m` (hoặc hành trình thủy lực `FW_PORT_TERMINAL [0.94..1.40] m`), (3) Khe quay cua SAE J701 (`gapStraight >= 0.65 m` & `swing45 >= 0.15 m`), (4) **Chống xuyên 3D Gầm & Bánh xe** (`trailerFrontUndersideY >= tractorRearWheelTopY + 0.04 m` & `landingGearX` lùi sau đuôi chassis đầu kéo `>= 0.25 m`). Loại bỏ ngay mọi cặp rớt 1 trong 4 cổng — tuyệt đối không ép ghép bằng fallback!
  - Cập nhật `src/core/TransportFleetCatalog.js` & `src/core/TractorTrailerCoupler.js` sử dụng nguồn chân lý từ `TransportCompatibilityMatrix.js`, hỗ trợ `adapter` cho tổ hợp 3 mảnh Ro-Ro và `ppu_module` 1-1 cho SPMT.

- [x] **Pha 2 — Dựng Tổ Hợp 3 Mảnh Ro-Ro, 1-1 SPMT & Bộ Lọc UI 2 Chiều (`src/graphics/`, `src/ui/`):**
  - Cập nhật `src/graphics/TransportRigBuilder.js` & `src/rigging/TransportMultibodyPhysics.js`: khi chọn `PORT_ROLL_TRAILER_RORO` tự nạp `08_RORO_HEAVY_4X4` + chèn `17_RORO_GOOSENECK_40T` đúng khớp nối (0 mm xuyên bánh sau); khi chọn `SPMT_6AXLE_PPU` tự gắn `18_SPMT_DETACHABLE_PPU_360KW` vào đúng mặt bích mũi.
  - Cập nhật `src/ui/TransportScenarioPanel.js`: dropdown Rơ-moóc chỉ liệt kê moóc chở được kiện hàng đang chọn; dropdown Đầu kéo tự lọc chỉ giữ các đầu kéo vượt qua **4/4 cổng `validateCouplingPair3D`** (kèm badge `Chuẩn khớp · Khe cua · Lốp-Gầm · 0mm xuyên`); nút **Đổi cặp ngẫu nhiên** chỉ chọn trong tập `VALID 4/4`.

- [ ] **Pha 3 — Chuẩn Hóa Đủ 35/35 Mã ISO Trong Ma Trận Tem, Biển CSC/Tank Động & Seal Đúng Tay Gạt Ngang `Rod #3`:**
  - Tạo mới `src/graphics/DynamicDataPlateRenderer.js` (`< 190` dòng): sinh **CanvasTexture động 512×588** cho `plate_csc_combined` (in đúng `ISOU...`, đúng mã ISO hiện tại `45G1/22U6/42P3/28U1/22T8/LEG1`, đúng `maxGrossKg/tareKg/payloadKg` — **0 lần in nhầm `22G1`**) và cho `plate_iso_tank_data` (`22T6: T11 · 24,000 L · 4.0 BAR`, `22T8: T50 · 24,500 L · 22.0 BAR`, `42T6: T11 · 44,000 L · 4.0 BAR`).
  - Cập nhật `public/models/maritime-tags/placement_matrix.json`, `src/core/SafeLiftTagCatalog.js` & `src/core/MaritimeTagRandomizer.js`:
    - Ánh xạ tường minh đủ **35/35 mã ISO** sang đúng Target Profile (`Dry_10ft_Offshore`, `Dry_Std`, `Dry_HC`, `Dry_DoubleDoor`, `Dry_OpenSide`, `Dry_PalletWide_HC`, `Bulk_Vent_Std`, `Reefer_Std/HC`, `OpenTop_Std/HC`, `HalfHeight_OpenTop` `28U1` dùng `y_rel = 0.52` + clamp `y <= H - tagH/2 - 0.12` không bay nóc, `HardTop_Std/HC`, `FlatRack_Std/HC` cấm seal/door tag/IMDG hông, `Platform_Std` cấm mọi tem cửa/vách/HC, `ISO_Tank_Liquid/Gas`).
    - Đổi `imdg_rear_door_right` → `imdg_rear_door_left_bay2` đồng bộ 100% luật 4 khoang cửa sau (`Bay L1/L2/R1/R2`).
  - Cập nhật `src/graphics/IsoDoorGeometryLayout.js` & `src/graphics/ContainerMaritimeTagsHook.js`: quét chính xác tọa độ thực `(haspX, haspY, haspZ)` của **tay gạt ngang + tai khóa trên cột `Rod #3`** (`Door_Right_Pivot`), khóa `Bolt Seal` xuyên đúng lỗ tai khóa (`<= 6 mm`, 0 mm xuyên tôn cửa), móc `Hanging Tag` ôm khít thanh ngang tay cầm cách lẫy `70 mm` nghiêng `12°`, và áp `DynamicDataPlateRenderer` lên mọi biển CSC / ISO Tank Data.

- [ ] **Pha 4 — Kiểm Chứng Định Lượng 6/6 Cổng (Golden Matrix Audit + 3 Ảnh E2E 1080p + Đồng Bộ Bộ Nhớ):**
  - Tạo `test/v54_strict_coupling_and_35iso_tags.test.js` (`< 240` dòng): kiểm toán đủ 100% ma trận ghép (0 adapter/PPU trong danh sách đầu kéo, Ro-Ro chỉ tổ hợp 3 mảnh, SPMT chỉ 1-1 PPU, 15 moóc `NON_LIFT` = 0 xuất hiện trong cẩu container, 100% cặp `VALID` qua đủ 4/4 cổng 0 mm xuyên lốp-gầm), kiểm toán 35/35 mã ISO (0 `null`, CSC động khớp `isoCode` & `maxGrossKg`, `28U1` `topY <= 1.24 m`, Flat Rack/Platform `0` seal/door tag, Bolt Seal `<= 6 mm` tới tai khóa tay gạt ngang `Rod #3`).
  - Cập nhật `e2e/v50_fleet_decals_twistlock.spec.js` chụp ảnh 1920×1080 kiểm chứng mắt thường (Tổ hợp 3 mảnh Ro-Ro 0 mm xuyên bánh, Cặp Highway `04 + SKELETON_40FT + 45G1`, cận cảnh `Rod #3` Seal/CSC động & `28U1` Half-Height).
  - Chạy `./scripts/auto_verify.ps1 -WithE2E` xanh **6/6 cổng**, chạy `./scripts/auto_log.ps1` đồng bộ `STATE.md`, `CONTEXT.md`, `MAP.md`, `HISTORY.md` và `CANVAS_BRIDGE_BLUEPRINT.md`.
