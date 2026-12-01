# KẾ HOẠCH TRIỂN KHAI (PLAN)
> **Mục đích:** Bàn giao kế hoạch từng bước giữa phiên lập kế hoạch và phiên thực thi.
> **Trạng thái:** `DONE` (Đã hoàn tất trọn gói 4/4 bước & kiểm thử thực tế xanh 100%).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-163701122026 (test - sts-stinis-shackle-sync).zip`).

---

## TÓM TẮT VẤN ĐỀ & NGUYÊN NHÂN GỐC (ĐÃ SOI TRỰC TIẾP TRONG CODE)
1. **Ma ní (Shackles) bay lơ lửng giữa không trung khi đổi kích thước Spreader `40ft → 20ft` sau khi cắt cáp:**
   - Trong `specialty_meshes.js:2279-2298`, ở chế độ STS `cable`, `addJointShackle` đang dùng `hangX = fit.cargoHalfX` (`±5.99 m` của cont 40ft) ngay cả khi người dùng thu ngáng về 20ft (`±2.926 m`), làm ma ní nằm ngoài trời.
   - Trong `step_engine.js:668-672` (`alignLinkedHardware`), khi cáp đã cắt (`item.broken && cable.break`), ma ní `jointLinks` bị đẩy về `attachWorld(cable.a)` vốn còn lưu tọa độ neo 40ft cũ; đồng thời `UnifiedPhysicsRuntime.js:21` (`getScenarioKey`) chưa đưa `state.stsSizeFt` / `state.stsTwinLift` / `state.gear?.beam?.lengthM` vào khóa nhận diện nên Rapier3D không tự đồng bộ lại collider/anchor khi đổi kích thước Spreader.
   - `UnifiedCableSync.js:173-177` chỉ xoay hướng `hwMeshes` khi cáp còn nguyên, chưa khóa lại vị trí world trực tiếp cho cả `jointLinks` và `hwMeshes` sau khi cắt cáp hoặc đổi cỡ Spreader.
2. **STS Spreader 3D bị ép dẹt/thu bé & thiếu bộ nhận diện Stinis Long-Twin:**
   - Tại `StsSpreaderRealism.js:87`, phép ép `sy = clamp(0.68 / sz0.y)` đã bóp dẹt chiều cao mô hình 3D CAD gốc (`~1.2 m`) xuống chỉ còn `0.68 m` khiến khung chính & thanh ống lồng trông mỏng dẹt, mất dáng hầm hố.
   - Thiếu cụm mấu bắt **Twin-Lift** ở chính giữa khung chính, 4 cánh **Flipper hình phễu chữ V** màu đỏ đậm chuẩn Stinis (`#B91C1C`), hộp tủ thủy lực/điện xám trắng và thang trèo bảo trì trên thân chính.
3. **Ngáng STS bị bẻ nghiêng ngửa ~45° khi cắt 2 cáp dưới bên phải dù 8 cáp tời trên còn nguyên:**
   - Tại `StsUnifiedPhysicsAdapter.js:179`, hàm giữ thăng bằng tắt sạch ngay khi bất kỳ cáp nào đứt (`anyBroken`), không phân biệt đứt cáp dưới với đứt 8 cáp tời trên; kết hợp với `DynamicRuptureHandler.js:76,98-112` hạ `angularDamping` xuống `0.45` và bắn 2 lần xung `beamCouple` hất đầu bị cắt lên trời khiến ngáng STS bị bẻ ngửa ~45° phi thực tế.

---

## RÀNG BUỘC KIẾN TRÚC BẮT BUỘC
- Giữ nguyên **Physics Quarantine** (`/src/core/physics-world/` thuần SI: `m, kg, s, N`; không import DOM, React, Three.js).
- **KHÔNG sửa** bất kỳ file `[LOCKED]` nào (`[LOCK-01..06]`).
- **KHÔNG sửa** `src/sim/physics/beams_seed.js` và `src/sim/physics/hoist_contacts.js`.
- Chỉ dùng hook mỏng `<= 8` dòng ở `step_engine.js` và `specialty_meshes.js`.
- Mọi file mới/sửa đều **`< 250` dòng** (tách module `StsStinisDetailsBuilder.js` để chống phình code), có `// @purpose: ...`, mỗi bước 1 commit sạch.

---

## KẾ HOẠCH 4 BƯỚC CHI TIẾT

### Bước 1: Sửa triệt để lỗi Ma ní (Shackles) bay lơ lửng khi đổi kích thước Spreader / cắt cáp
- [x] **File sửa:**
  - `src/rigging/UnifiedCableSync.js` (giữ `< 245` dòng)
  - `src/rigging/UnifiedPhysicsRuntime.js` (giữ `< 235` dòng)
  - `src/sim/physics/step_engine.js` (hook mỏng `<= 6` dòng: truyền `jointLinks` vào `SafeLiftUnifiedPhysics.stepFrame` và gọi `syncShacklesToLiveAnchors` cuối `alignLinkedHardware`)
  - `src/sim/cargo/specialty_meshes.js` (hook mỏng `<= 4` dòng: đặt 4 ma ní STS `cable` vào đúng 4 góc End-Beam hiện tại `±halfX, ±halfZ` thay vì lơ lửng theo `cargoHalfX` khi thu ngáng về 20ft)
- [x] **Chi tiết kỹ thuật:**
  1. Thêm hàm export `syncShacklesToLiveAnchors({ phy, state, hwMeshes, jointLinks, attachWorld, cargoRootGroup, spreaderRootGroup })` trong `UnifiedCableSync.js`:
     - Mọi ma ní trong `jointLinks` (gắn trên Spreader) luôn được tính lại tọa độ trực tiếp từ điểm neo hiện hành trên thân cứng Spreader (khi là STS Spreader: kẹp chính xác theo 4 góc End-Beam của `state.stsSizeFt` hiện tại — `20ft / 30ft / 40ft / 45ft` — kể cả khi `c.broken === true`).
     - Mọi ma ní trong `hwMeshes` (gắn trên tai cẩu Cargo) luôn bám chặt tọa độ lug thực tế trên `cargoRootGroup`.
     - Ma ní nào thuộc đầu dây tự do tách rời (không có tai cẩu gắn kèm) sẽ tự rơi theo đầu dây xuống sàn `y = 0` hoặc ẩn gọn (`visible = false`), bảo đảm **0 ma ní bay lơ lửng giữa không trung**.
  2. Trong `UnifiedPhysicsRuntime.js`: bổ sung `state.stsSizeFt`, `state.stsTwinLift`, `state.gear?.beam?.lengthM` vào `getScenarioKey(state, phy)` để khi người dùng đổi kích thước Spreader (`40ft ↔ 20ft`, `Twin-Lift`, `beamL`), hệ thống tự động đồng bộ lại `localAnchorA/B` + collider hoặc reset sạch trạng thái đứt cũ.
- [x] **Tiêu chí đạt:** Cắt 4 cáp ở 40ft rồi đổi sang 20ft → mọi ma ní gắn Spreader nằm gọn `<= 0.15 m` tại 4 góc 20ft mới, không còn ma ní nào đứng ở tọa độ 40ft cũ.

### Bước 2: Khôi phục khối 3D hầm hố của STS Spreader + Nâng cấp chi tiết chuẩn Stinis Long-Twin
- [x] **File sửa / tạo mới:**
  - `src/rigging/StsSpreaderRealism.js` (giữ `< 215` dòng)
  - `src/rigging/StsStinisDetailsBuilder.js` (file mới `< 170` dòng — tách riêng cụm cơ khí Stinis để tránh phình `StsBrommaVisualBuilder.js` vượt 250 dòng)
  - `src/rigging/StsBrommaVisualBuilder.js` (giữ `< 230` dòng)
- [x] **Chi tiết kỹ thuật:**
  1. **Khôi phục dáng 3D hầm hố, dày dặn (`StsSpreaderRealism.js`):**
     - Bỏ phép ép dẹt `0.68 / sz0.y`; giữ tỷ lệ chiều cao khung chính & thanh ống lồng dày dặn chuẩn công nghiệp (`~1.10–1.25 m`, kể cả khi thu về 20ft), vẫn giữ mặt đáy End-Beam/Twistlock ở đúng `-0.340 m` (bảo toàn 0 mm tiếp xúc nóc container) và khóa chặt bề rộng phủ bì ISO `outerW === 2.438 m`.
     - Lưu `cadGroup.userData.spreaderTopY` để cụm **Headblock** tự động ngồi khít trực tiếp lên đỉnh khung chính hầm hố (không chìm vào thân, không hở bay trên trời), giữ nguyên 4 cụm puly đôi cỡ lớn + lan can vàng + 8 sợi cáp tời chạy thẳng đứng lên Trolley.
  2. **Bộ nhận diện Stinis Long-Twin (`StsStinisDetailsBuilder.js` + `StsBrommaVisualBuilder.js`):**
     - **Cụm mấu bắt Twin-Lift đôi ở chính giữa** (`Stinis_TwinLift_Center` / `twinLiftBoxes`): 2 hộp Twistlock đôi đặt sát nhau ở tâm khung chính (`x = ±0.16 m`), có tấm ốp bảo vệ đỏ/vàng và chốt trượt khóa để gắp đôi `2×20ft`.
     - **4 cánh Flipper dẫn hướng hình phễu chữ V màu đỏ đậm Stinis (`#B91C1C`)** gắn trên cụm trục xoay ở 4 góc ngoài End-Beam (tạo hình 2 cánh chữ V chuẩn phễu gom container, gọn gàng không phình quá bao hình ISO).
     - **Chi tiết thực tế trên thân chính:** tủ điện & hộp thủy lực màu xám trắng (`#CBD5E1`), thang trèo bảo trì thép gắn cạnh khung chính, và vạch sọc cảnh báo đen-vàng sắc nét trên 2 đầu End-Beam.
     - Màu sơn vàng công nghiệp Stinis đậm chắc (`#E5A910`), giữ đúng bề rộng phủ bì ISO `2.438 m`.
- [x] **Tiêu chí đạt:** Khối 3D STS dày dặn bề thế ở cả 20ft & 40ft, có đủ `twinLiftBoxes`, 4 Flipper đỏ chữ V, tủ thủy lực + thang bảo trì, Headblock ngồi trực tiếp trên đỉnh, bề rộng phủ bì chuẩn ISO `2.438 m`.

### Bước 3: Sửa vật lý STS khi cắt cáp dưới (Chống bẻ nghiêng ngửa 45°) & Chống vung vẩy cáp giả
- [x] **File sửa:**
  - `src/rigging/StsUnifiedPhysicsAdapter.js` (giữ `< 248` dòng)
  - `src/rigging/DynamicRuptureHandler.js` (giữ `< 245` dòng)
- [x] **Chi tiết kỹ thuật:**
  1. **Giữ ổn định 8 cáp tời song song khi cắt 1–2 cáp dưới (`StsUnifiedPhysicsAdapter.js`):**
     - Tách rõ kiểm tra `anyUpperBroken` (đứt cáp tời trên) và `anyLowerBroken` (đứt cáp dưới).
     - Khi **cả 4 cụm cáp tời trên (`upper_0..3`) còn nguyên vẹn**, kể cả khi cắt 2 cáp dưới cùng một phía (`leg_2` & `leg_3`), duy trì mô-men giữ thăng bằng đàn hồi + giảm chấn thực tế của hệ 8 cáp tời Headblock → ngáng STS chỉ nghiêng nhẹ/lắc tự nhiên (`< 12°`), **tuyệt đối không bẻ nghiêng ngửa 45° lên trời**.
     - Khi cắt cáp dưới trong `DynamicRuptureHandler.js`, nhận diện ngáng đa cáp treo 4 góc STS (`upperCount >= 4` còn nguyên) để giữ `angularDamping >= 1.5` và giảm xung hất ngược giả tạo `beamCouple` (trong khi vẫn cho kiện hàng bên dưới chúi/rơi tự nhiên 6-DOF).
  2. **Chống vung vẩy cáp giả khi Kéo/Hạ STS:**
     - Bảo đảm cáp dưới khi căng luôn thẳng tắp (`0.000 m` lệch ngang), cáp chùng rũ tự nhiên bên ngoài vỏ container đúng chiều dài `L0` (không vung vẩy ngang vô lý khi kéo/hạ thẳng đứng).
- [x] **Tiêu chí đạt:** Cắt 2 cáp dưới bên phải (`leg_2` & `leg_3`) khi 4 cụm cáp tời trên còn nguyên → chạy 120 khung hình → góc nghiêng ngáng STS `< 15°`.

### Bước 4: Golden Tests `test/sts_stinis_and_shackle_sync.test.js` & Kiểm chứng Toàn diện
- [x] **File mới:** `test/sts_stinis_and_shackle_sync.test.js` (`< 230` dòng, có `// @purpose: ...`)
- [x] **3 bài test bắt buộc pass 100%:**
  1. **Đổi kích thước Spreader (`40ft → 20ft`) sau khi cắt cáp → `0` ma ní bay lơ lửng:** Cắt 4 cáp dưới ở 40ft, chuyển Spreader về 20ft → chạy đồng bộ ma ní → xác nhận mọi ma ní gắn Spreader nằm trong `<= 0.15 m` so với 4 góc End-Beam 20ft mới (không còn ma ní nào đứng ở tọa độ 40ft cũ).
  2. **Cắt 2 cáp dưới bên phải của STS → Không nghiêng ngửa 45°:** Cắt `leg_2` & `leg_3` trong Rapier3D khi 4 cụm cáp tời trên còn nguyên → chạy 120 khung hình → xác nhận góc nghiêng tối đa của ngáng STS `< 15°`.
  3. **Kiểm chứng cấu tạo 3D Stinis Long-Twin:** Xác nhận lưới 3D STS có cụm Twin-Lift ở giữa (`twinLiftBoxes`), 4 cánh Flipper đỏ chữ V (`#B91C1C`), tủ thủy lực + thang bảo trì, Headblock gắn liền trên đỉnh (`gap <= 0.15 m`) và bề rộng phủ bì End-Beam chuẩn ISO `<= 2.45 m` (`2.438 m`).
- [x] **Nghiệm thu cuối (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. `npx vitest run` (toàn bộ `89/89` file test xanh 100%)
  2. `npm run architecture:gate`
  3. `npm run build` & `npm run check:dist`
  4. `npx playwright test e2e/unified-physics.spec.js`
  5. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
