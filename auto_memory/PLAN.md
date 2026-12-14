# SafeLift3D v5.6 — Khóa Khít 0 mm Gù Xe–Container, Diệt Trùng Tem & Dán Thân Trụ ISO Tank, Kích Hoạt 100% Ngáng STS 3D Mới & Đại Tu Demo Điện Ảnh Kịch Tính

- **STATUS:** `ACTIVE`
- **Nhánh thực thi:** `draft/safelift3d-v5-6-sts-cad-zero-offset-cinematic-demo` (tách sạch từ `v5.5` `013a528`, đã tạo backup checkpoint `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-191714122026 (test - safelift3d-v5-6-sts-cad-zero-offset-cinematic-demo).zip`).
- **Ràng buộc bất biến:** **0 chạm tuyệt đối `[LOCK-01..06]`** (`src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`, `src/utils/*`, `src/seo/mini_tools_engine.js`); `src/core/` thuần SI (`m, kg, s, N, rad`, 0 DOM/Three.js); mọi file mới/sửa **`< 250` dòng**; **0% thương hiệu hãng thứ 3**; `shadowCasters < 1200`; `disposeObject3D` sạch VRAM.

## Các bước thực thi (6 Pha MVP — mỗi file `< 250` dòng)

- [x] **Pha 1 — Khóa Khít Tuyệt Đối 0 mm Gù Rơ-moóc ↔ Corner Casting Container (`<= 3 mm`):**
  - Cập nhật `src/core/TractorTrailerCoupler.js`, `src/core/TransportPhysicsProfile.js`, `src/graphics/TransportRigBuilder.js`, `src/graphics/TrailerTwistlockVisuals.js`, `src/rigging/TransportMultibodyPhysics.js`:
    - Quét trực tiếp vị trí thực tế các dầm ngang đỡ gù (`bolster`) trên `.glb` rơ-moóc (và bảng `bolsterCentersByFt` đã đo) ứng với cỡ container đang chọn (`20ft: spanX = 5.853 m`, `40ft: 11.985 m`, `45ft: 13.509 m`, `Z = ±1.1295 m`) để tính chính xác `bolsterCenterLocalX = (xFrontBolster + xRearBolster) / 2`.
    - Dịch chuyển toàn bộ tổ hợp (Rơ-moóc + Đầu kéo + Adapter) theo `cargoAlignOffsetX = -bolsterCenterLocalX` sao cho **tâm 4 gù hoạt động trên moóc trùng khít tâm Container (`X = 0, Z = laneZ`) sai số `<= 0.003 m` (`3 mm`)** ở mọi kịch bản (`trailer_to_ground`, `ground_to_trailer`, `trailer_to_trailer`).
    - Trên rơ-moóc đa năng 12–16 gù (`SKELETON_40FT_STRAIGHT`, `EXTENDABLE_COMBI_EU`, `FLATBED_STD_40FT`, `LOWBED_5AXLE_RAMPS`): chỉ dựng & kích hoạt **đúng 4 cụm gù ứng với cỡ container hiện tại**, ẩn/gập phẳng toàn bộ vị trí gù thừa.
    - Đồng bộ ngược `cargoAlignOffsetX` vào khớp Kingpin và 4 khớp Twistlock trong Rapier3D (`TransportMultibodyPhysics.js`) để không sinh lực giật ngang khi bắt đầu kéo.

- [x] **Pha 2 — Diệt Tận Gốc Trùng Tem (`EMPTY LIFT ONLY` === 1/bên) & Dán Trực Tiếp Lên Thân Trụ Tròn ISO Tank (`Tank_Vessel`):**
  - Cập nhật `src/graphics/ContainerMaritimeTagsHook.js`, `src/graphics/SurfaceConformalDecal.js`, `src/graphics/CurvedSurfaceDecalHelper.js`, `src/core/MaritimeTagRandomizer.js`:
    - Xây dựng `inspectBakedContainerMarkings(containerRoot)` tuân thủ **Single Source of Truth**: nếu `.glb` đã có vật liệu/mesh nâng rỗng (`empty_lift_rail`, `beam_marking`, `beam_swl`, `beam_id`, `beam_wt`) → **CẤM TUYỆT ĐỐI** spawn `decal_forklift_empty_only` (xóa 100% chữ đôi bóng ma trên Flat Rack/Dry/Platform); không spawn trùng tam giác/băng HC đã có trong `.glb`; ẩn CSC gốc cũ và chỉ hiện CSC động `DynamicDataPlateRenderer.js`; bổ sung `clearExistingMaritimeTags` + `disposeObject3D` + `requestToken` chống race condition sinh 2 bộ tem đè nhau.
    - **ISO Tank (`22T6 / 22T8 / 42T6`) — XÓA SẠCH thanh giá đỡ tự sinh `TankPlacardRack` (0 mesh tự đẻ thêm!):**
      - Đo chính xác `(vesselCenterY, vesselCenterZ, R_vessel, L_cyl)` của `Tank_Vessel`.
      - **2 mặt hông:** Dán trực tiếp IMDG (`250×250 mm`), Bảng UN Cam 4 số (`300×120 mm`, cạnh `+0.36 m`), Ô nhiễm biển / Nhiệt độ cao, `FOODSTUFFS ONLY` (`450×100 mm`) ôm cong đồng tâm lên thân trụ `Tank_Vessel` bằng lưới **`24 × 8` segments** tại bán kính `R_vessel + 0.0025 m`, pháp tuyến hướng tâm + `polygonOffset (-2, -2)`.
      - **2 đầu trước/sau:** Chiếu lưới phân đoạn **`12 × 12` segments** bằng Raycast trực tiếp bám sát mặt chỏm cầu cong `Tank_Vessel` tại vùng thoáng đối diện thang leo (`>= 140 mm` cách `ladderBBox`, trên hộp van xả đáy) ở `+0.0025 m`.
      - **`plate_iso_tank_data` (`300×200 mm`) & Tam giác Điện cao thế (`115 mm`):** Ốp trực tiếp lên dầm thép có sẵn của `Tank_Frame` (`<= 3 mm` Raycast, 0 thanh phụ).

- [x] **Pha 3 — Kích Hoạt 100% Ngáng STS Spreader 3D CAD Mới (QC Spreader Fleet) & Bộ Chọn Nhanh UI:**
  - Kiểm tra đồng bộ 13 file `.glb` mới nhất từ `3Dmodels/SafeLift3D_STS_Fleet_CAD.zip` → `public/models/sts-fleet/` (cache-bust `?v=v56`).
  - Cập nhật `src/core/StsFleetCatalog.js`, `src/graphics/StsFleetCadLoader.js`, `src/sim/cargo/meshes/StsSpreaderMeshBuilder.js`, `src/sim/session/modules/StsAndBeamModeUi.js`, `src/sim/session/modules/StsAttachAndSizeActions.js`:
    - **Sửa tận gốc lỗi ngáng cũ đè ngáng mới:** Trong `StsSpreaderMeshBuilder.js`, ưu tiên 100% đường nạp `StsFleetCadLoader` (13 mẫu `.glb` CAD thật) thay vì bị `customBeamMeshes['sts_spreader_*']` (`.obj` cũ) chặn; bỏ lớp `STS_OuterCornerPads` & `applyBrommaStsChassisFinish` vẽ đè lên CAD thật; ẩn/gỡ sạch placeholder procedural ngay khi `.glb` tải xong; gắn `userData.isStsCadModel = true` và đánh dấu `isSharedStsCache` chống dispose nhầm buffer dùng chung.
    - Đo thực tế `twistlockBottomY` & `headblockAttachY` từ `Box3` của `.glb` STS CAD để 4 chốt gù ngáng ngồi khít `<= 0.005 m` lên nóc container và nối chuẩn cáp tời / móc.
    - Bổ sung bộ chọn nhanh mẫu **Ngáng STS CAD 3D** (`Twin 20/30/40/45ft`, `Single 40ft`, `Twin 2×20ft`, `Tandem 2×40ft`, `Quad 4×20ft`, `OHF 20/40ft`, `Hook Beam 65T`) trên UI `StsAndBeamModeUi.js`, tự cập nhật tự trọng (`8.5–23.5 t`) & SWL (`45–100 t`) vào telemetry.

- [x] **Pha 4 — Đại Tu Chế Độ Demo Điện Ảnh Kịch Tính v5.6 (`slopeDeg === 0` Khóa Cứng + 6 Góc Quay + 4 Kịch Bản Trọn Vẹn):**
  - Cập nhật `src/ui/demo/DemoCameraRig.js`, `src/ui/demo/DemoTimelineScript.js`, `src/ui/demo/DemoTransportActions.js`, `src/ui/demo/DemoSceneActions.js`, `src/ui/demo/DemoSmoothTransitions.js`, `src/ui/demo/DemoDirector.js`, `src/ui/demo/DemoHudOverlay.js`:
    - **Khóa cứng `slopeDeg === 0`** xuyên suốt 100% mọi nhánh Demo.
    - **6 Góc Quay Điện Ảnh thật trong `DemoCameraRig.js`** (Critically-Damped Spring / Hermite mượt, tôn trọng Mouse Override từng hồi): `HERO_LOW_SWEEP`, `TWISTLOCK_MACRO`, `TECH_INSPECT_ORBIT`, `TRANSFER_CHASE_TRACK`, `TOUCHDOWN_PRECISION`, `STORM_IMPACT_DRAMATIC`.
    - **4 Kịch Bản Showreel Trọn Vẹn (~35–42 giây/lượt, phụ đề VI/EN, Snapshot & Restore 100%):**
      1. `trailer_to_trailer`: Toàn cảnh 2 đoàn xe → Cận cảnh mở 4/4 gù Xe A (xác nhận Xe B mở `0°`) → Nhấc tách + Tech Overlays → Bay bám ngang sang Xe B → **Hạ đặt chạm khít `<= 10 mm` lên Xe B** → **Khóa 4/4 gù Xe B (`0°→90°`)** → Chào kết & Restore 100%.
      2. `trailer_to_ground`: Toàn cảnh → Mở 4/4 gù Xe A → Nhấc tách + Tech Overlays → Sang làn bãi → **Hạ đặt chạm khít `Y = 0.000 m` (`<= 10 mm`)** → Chào kết & Restore 100%.
      3. `ground_to_trailer`: Toàn cảnh bãi + Xe A chờ sẵn mở gù `0°` → Nhấc khỏi mặt sàn + Tech Overlays → Sang làn căn thẳng tâm 4 gù Xe A → **Hạ đặt chạm khít `<= 10 mm` lên Xe A** → **Khóa 4/4 gù Xe A (`0°→90°`)** → Chào kết & Restore 100%.
      4. **Bãi trống (không xe):** Bình minh → nắng sáng + CAD/X-Ray → Nhấc cao + Tech Overlays + Yaw → **Cơn bão kịch tính (Gió cấp 8–9 + Mưa lớn + Ma sát ướt, nền phẳng `0°`)** → **Cắt 1 nhánh cáp + Cận cảnh 3.2 s đứt cáp XPBD & va chạm sàn bê tông** → Hồi phục hoàng hôn 100% & Restore.

- [ ] **Pha 5 — Dọn Sạch Tồn Đọng v5.5 (Xóa 2 File Shim Chết) & Đồng Bộ Toàn Diện `SYSTEM_3D_SPECS_AND_LINKING_SPEC.md`:**
  - Gỡ bỏ sạch tham chiếu tới `OpenTopIsoMesh.js` & `ReeferMachineryMesh.js` trong `src/sim/cargo/meshes/index.js`, `src/sim/cargo/specialty_meshes.js`, `src/sim/cargo/containers_iso.js`, `src/sim/cargo/meshes/IndustrialCargoBuilder.js` (giữ nguyên fallback siêu gọn cho test headless); kiểm tra grep đệ quy `0` tham chiếu toàn repo rồi xóa hẳn 2 file khỏi ổ cứng và Git index.
  - Rà soát & sửa sạch toàn bộ số liệu v5.3 lỗi thời ở các mục 2, 3, 4, 6, 7 trong `auto_memory/SYSTEM_3D_SPECS_AND_LINKING_SPEC.md` lên chuẩn v5.6 (`142` cặp `4/4` cổng, tách vai trò `17/18/15 moóc NON_LIFT`, `imdg_rear_door_left_bay2`, dán thân trụ ISO Tank `24×8`, 13 mẫu STS CAD mặc định, 4 kịch bản Demo điện ảnh).

- [ ] **Pha 6 — Kiểm Chứng Định Lượng 6/6 Cổng (Golden Tests + 4 Ảnh E2E 1920×1080 + Đồng Bộ Bộ Nhớ):**
  - Tạo `test/v56_twistlock_align_tank_sts_and_cinematic_demo.test.js` (`< 240` dòng), cập nhật `test/demo_mode_beat_sync.test.js`, `test/v55_visual_polish_and_demo_overhaul.test.js` & `e2e/v50_fleet_decals_twistlock.spec.js` (chụp đủ 4 ảnh 1920×1080: gù khóa khít 0 mm + `EMPTY LIFT ONLY` 1 dòng, ISO Tank `22T6` 0 thanh đỡ tự chế + tem uốn cong thân trụ, Ngáng STS 3D CAD mới ngồi khít nóc container, Demo `trailer_to_trailer` hạ đặt + khóa 4/4 gù trên Xe B).
  - Chạy `./scripts/auto_verify.ps1 -WithE2E` xanh **6/6 cổng**, kiểm chứng 0 diff `[LOCK-01..06]`, đồng bộ `CANVAS_BRIDGE_BLUEPRINT.md`, `STATE.md`, `CONTEXT.md`, `MAP.md`, `HISTORY.md`, `HANDOFF.md` và chốt commit sạch.

## Bổ sung sau (nếu Founder cần)
- Tinh chỉnh preset góc máy riêng cho chế độ Dual-Hook 2 cẩu trong Demo điện ảnh.
- Tùy chọn chuyển đổi màu sơn / độ bám bụi thời tiết cho bộ 13 Ngáng STS CAD 3D.
