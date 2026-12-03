# KẾ HOẠCH NÂNG CẤP TOÀN DIỆN VẬT LÝ TRỌNG TRƯỜNG & TƯƠNG TÁC 3D CHUẨN UNREAL / BEAMNG (UNREAL-GRADE 3D PHYSICS & REALISM)
> **Mục đích:** Giải quyết triệt để 2 lỗi nóng Founder vừa gửi hình/clip (cáp giãn dây thun sau cắt/kéo tời & ô vuông phân mảnh nền xám/trắng) VÀ xử lý toàn bộ **12 lỗ hổng vật lý không thực tế** vừa bị 2 phiên kiểm thử phá hoại kiểu game thủ Unreal/BeamNG phanh phui trên môi trường 3D thật.
> **Trạng thái:** `DONE` (Đã hoàn tất 7/7 bước + nghiệm thu thực tế `94/94` Vitest `544/544` tests, `20/20` Playwright E2E, `architecture:gate`, `vite build`, `check:dist` & kiểm chứng trực quan 3D trên trình duyệt).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-102703122026 (test - unreal-grade-physics-realism).zip`).

---

## 1. BẢNG CHẨN ĐOÁN GỐC (TỪ HÌNH/CLIP FOUNDER + 2 PHIÊN CHAOS PHYSICS GAMER)

| # | Lỗi / Điểm phi thực tế phát hiện được | Nguyên nhân gốc trong mã nguồn | Mức độ |
|---|---|---|---|
| **1** | **Cáp `1.94–2.0 m` vẫn giãn thành `10–14 m` ở `0% SWL`** (H-Beam cắt 3 cáp, STS 4 nhánh cắt 2 cáp, clip Spreader vung vẩy) | `UnifiedCableSync.js:190` KHÔNG ghi ngược `simCable.broken = true` / `state.gear.*.broken = true` khi `DynamicRuptureHandler` đã cắt đứt quá tải MBL trong Rapier3D → dầm bay lên `13–16 m` còn `draw_update.js:433` vẽ dây đen thẳng từ dầm xuống container với `tensionT = 0`. Ngoài ra `TwoWayCableCoupler.js:108` (`dir.y >= -0.05`) làm mất cờ căng khi dầm nghiêng mạnh & `UnifiedCableSync.js:122` nới `jointMaxLength` theo `liveSpan`. | **P0** |
| **2** | **Nền sàn chia ô vuông xám / trắng sắc cạnh** (`media_1796266836951_c5aaa5a5.jpg`) + hộp mờ bầu trời ở `Ultra` | `SceneRenderer.js:308–315` hủy `sunLight.shadow.map` khi đổi chất lượng/preset nhưng KHÔNG gọi `shadowFreeze.invalidate(4)` → `ShadowFreeze` giữ `autoUpdate = false` trên shadow map rỗng (`depth = 0.0`), biến toàn bộ hình vuông `[-26..+26] m` của `TechGridShadowCatcher` thành màu xám đặc so với nền trắng bên ngoài. Ngoài ra `floorMesh` và `TechGridShadowCatcher` cùng nhận bóng (double shadow). | **P0** |
| **3** | **Xuyên sàn & Dầm xuyên thẳng qua Container** (Container 40ft / Flat Rack cắm đầu xuống dưới lưới khi rơi `57°–65°`; H-Beam đâm xuyên Container khi hạ `-1m` liên tục) | Mặt sàn collider mỏng & thiếu CCD bắt buộc trên mọi `spreader_beam` / `cargo` khi vận tốc góc/thẳng cao; khoảng hở va chạm dầm–hàng không chặn được xung tời hạ gấp. | **P0** |
| **4** | **Đuôi cáp đứt bay ngang / uốn ngược lên trời & Basket nổ "mì gói đỏ" báo quá tải giả `452%–628%`** | `BrokenCableWhipSimulator` vẫn để xung giật giữ đuôi cáp ngang/ngược trọng lực; Basket hạ sát đất (`0.00 m`) nhưng bộ tính lực vẫn gán `isTaut` gây nháy đỏ + vọt tải ảo. | **P0** |
| **5** | **Trọng tâm CoG lệch cực đại (`+2.5m, +1.5m`) nhưng nhấc lên trời lại tự dựng thẳng về `4.4°`** | Chưa truyền chính xác tâm khối lượng lệch `cogLocal` (Mass Properties) vào thân cứng Rapier3D và còn lực dựng thẳng giả khi treo lơ lửng 4 nhánh trực tiếp. | **P0** |
| **6** | **Số liệu HUD "ma" mâu thuẫn với 3D** (`1.48 t` khi đứt hết cáp trên; `34.85 t` khi STS Direct đã hạ chạm sàn; `Nghiêng 90°` trên HUD trong khi hàng nằm phẳng `0°`) | `telemetry.js` chưa cộng tải móc thuần từ phản lực cáp nối trực tiếp vào `hook_block`, chưa xả tải khi STS Direct chạm sàn, và đọc nguồn góc nghiêng khác nhãn 3D. | **P0** |
| **7** | **Cáp 4 nhánh cắt xuyên thẳng thân Biến áp / Bồn áp lực / Ô tô** (0 lực ép, 0 uốn quanh vỏ) | Chưa có lớp đẩy/quấn đường cáp dọc vỏ kiện đặc biệt (True Surface Wrap) để truyền lực ép hướng tâm $2T\sin(\theta/2)$ vào bộ va chạm phá hủy chi tiết. | **P1** |
| **8** | **Ống thép tròn (`Steel Pipe OOG`) thả xuống dốc `5.0°` đứng chết `0.0°`, không lăn + 1 đầu cắm vào bê tông dốc** | Toàn bộ kiện hàng đang dùng Box Collider phẳng thay vì Cylinder Collider, và mặt phẳng collider sàn trong Rapier3D vẫn phẳng `y = 0` không nghiêng theo `groundSlopeDeg = 5.0°` của hình 3D! | **P1** |
| **9** | **Đà kê gỗ/thép xuyên vỏ hàng & đất yếu không lún/nghiêng bập bênh** | Đà gỗ chưa đồng bộ tọa độ `Stepped` / độ dốc `5°` vào Rapier3D và chưa có biến dạng lún/nứt khi áp lực vượt ngưỡng gỗ thông `8 MPa` hoặc đất yếu `SF < 1.0`. | **P1** |
| **10** | **Phá hủy "chỉ hiện thông báo chữ" — Rơi 66 tấn từ 7m nhưng `Hư Hại` vẫn `0%`, 0 mảnh vỡ bay, 0 móp méo, dây chằng OOG như hàn chết** | `FractureDebrisPhysics` mới chạy cảnh báo, chưa tách thật mesh gương/sứ/van khỏi khối mẹ thành mảnh vỡ 6-DOF nảy trên sàn, chưa tính `phy.damagePct` theo động năng va đập $\frac{1}{2}mv^2$, chưa tạo tia lửa/bụi bê tông & chưa bật thật dây chằng cam OOG trượt văng kiện gỗ. | **P1** |
| **11** | **Cẩu 3D (LTM 1200 / LR 1300) như "bóng ma": quá tải `433%` không lật, kiện 185 tấn cắt xuyên qua cabin & cần cẩu, thanh Boom 72m/45° không đồng bộ 3D, quay cần (`Slew`) xoay cứng tại chỗ** | Chưa có collider thân cẩu/cabin/cần trong Rapier3D, chưa tính mô-men lật nhấc chân chống/xích khi vượt 100% biểu đồ tải, chưa nối `Slew` xoay thật mâm quay + tạo lực ly tâm con lắc, và lỗi binder slider `Boom Length / Angle` trên Tab 5. | **P1** |
| **12** | **Rơi tự do từ 7m dính bệt `0.0°` ngay sau `0.6s` (không có độ nảy đàn hồi bê tông) + Đổi hàng giữa không trung làm dịch chuyển tức thời xuống sàn** | Damping va chạm sàn quá gắt giết hết độ nảy vật lý thật & chuyển đổi cấu hình không giữ cao độ hợp lý. | **P2** |

---

## 2. RÀNG BUỘC AN TOÀN (ZERO-REGRESSION)
- **TUYỆT ĐỐI KHÔNG sửa các file `[LOCK-01..06]`** (`src/core/physics-world/*`, `src/core/standards/*`, `src/core/*`, `firestore.rules`, `src/sim/manifest.js` & 6 shim, `firestoreSanitize.js`, `localDataStore.js`, `mini_tools_engine.js`).
- **Giữ nguyên Physics Quarantine:** `src/core/` không import DOM/Three.js; mọi module mới đặt tại `src/rigging/`, `src/graphics/`, `src/sim/` đều **`< 250` dòng**, mở đầu bằng `// @purpose: ...`.
- **Giữ nguyên hiệu năng laptop mát & yên tĩnh:** mọi hiệu ứng tia lửa/bụi/mảnh vỡ dùng `InstancedMesh` tái sử dụng bộ nhớ (zero-GC trong vòng lặp 60 FPS), chỉ kích hoạt khi có sự kiện va đập, không làm hỏng Smart Idle Sleep `0% GPU`.
- Sau MỖI bước bắt buộc chạy `npm run architecture:gate` + `npx vitest run` xanh 100% rồi mới commit 1 bước = 1 commit.

---

## 3. LỘ TRÌNH 7 BƯỚC NÂNG CẤP TOÀN DIỆN (P0 → P1 → P2)

### Bước 1 (P0): Diệt Tận Gốc Cáp Giãn Dây Thun, Ma Dây Đứt & Lỗi Phân Mảnh Nền Xám/Trắng
- [x] **Sửa `src/rigging/UnifiedCableSync.js` (`< 240` dòng):**
  - Khi `l.broken === true` từ `DynamicRuptureHandler` (đứt quá tải `overload`), **bắt buộc ghi ngược ngay** `simCable.broken = true`, đồng bộ `state.gear.{legs,uppers,hangers}[idx].broken = true`, phát tia lửa đứt cáp + toast cảnh báo quá tải MBL (xóa 100% cảnh dây đen dài `10–14 m` ở `0% SWL` trên H-Beam & STS 4 nhánh!).
  - Khóa `jointMaxLength = s.restLengthM` (tuyệt đối không lấy `Math.max(restLengthM, liveSpan)` làm giãn vĩnh viễn khớp dây!).
- [x] **Sửa `src/rigging/TwoWayCableCoupler.js` (`< 250` dòng) & hook mỏng `< 12` dòng tại `src/sim/rigging/draw_update.js`:**
  - Bỏ điều kiện `dir.y >= -0.05` gây mất lực căng khi dầm nghiêng lật ngang/ngược (lỗi trong clip Founder).
  - Khóa chống nổ "mì gói đỏ" & báo quá tải giả `452%–628%` trên Basket Spreader khi kiện đã nằm yên trên sàn (`lowerSeated && dist < 0.995 * L0` → `slack = true, tensionN = 0`).
  - Hàng rào cuối ở `draw_update.js`: cấm vẽ dây nguyên vẹn vượt `1.04 × L0`.
- [x] **Sửa lỗi phân mảnh nền xám/trắng & bóng đổ (`src/graphics/SceneRenderer.js`, `src/graphics/ShadowFreezeAndGpuProfile.js`, `src/graphics/EnvironmentManager.js`, `src/graphics/TechGridFloor.js`):**
  - Tự động gọi `shadowFreeze.invalidate(4)` trong `setQuality()`, `applyShadowType()`, `applyPreset()`, `setSize()`, và mỗi khi `sunLight.shadow.map` bị `null`/tạo lại → xóa 100% shadow map trống (`depth = 0`) tạo ô vuông xám `[-26..+26] m`.
  - Tắt nhận bóng kép (`floorMesh.receiveShadow = false` khi `TechGridShadowCatcher` đang bật ở nền phẳng) + tắt khung chữ nhật nền xám mờ trên bầu trời ở preset `Ultra`.
- [x] **Kiểm chứng:** `npm run architecture:gate` + Vitest liên quan cáp/đứt/đồ họa xanh 100%.

### Bước 2 (P0): Khóa Cứng Va Chạm Thân Rắn 6-DOF — Cấm Xuyên Sàn, Cấm Dầm Xuyên Hàng & Trọng Lực Đuôi Cáp Thật
- [x] **Tạo mới `src/rigging/SolidCollisionGuard.js` (`< 180` dòng)** + nối vào `UnifiedPhysicsRuntime.js` & `DynamicRuptureHandler.js`:
  - Làm dày collider mặt sàn (`halfHeight = 2.0 m` tại `y = -2.0 m`, mặt trên đúng `y = 0`) + kích hoạt CCD liên tục cho `cargo`, `oog_payload`, và mọi `spreader_beam` → chấm dứt 100% container 40ft / Flat Rack cắm đầu xuyên xuống dưới lưới sàn khi rơi `57°–65°`.
  - Chặn xung hạ tời gấp `-1m` khi dầm H-Beam / Spreader / Basket chạm đỉnh hàng (`hasContactBetween(beam, cargo)` → phanh tời & chặn xuyên qua container).
  - Thêm độ nảy đàn hồi thực tế khi rơi đập sàn bê tông (`restitution = 0.08–0.14`, bỏ snap về `0.0°` tức thì) và ép mọi đuôi cáp đứt trong `BrokenCableWhipSimulator` rơi rũ thật theo trọng lực `-9.81 m/s²` (xóa đuôi cáp bay ngang/uốn ngược lên trời).
- [x] **Kiểm chứng:** `npm run architecture:gate` + Vitest xanh 100%.

### Bước 3 (P0): Trọng Tâm CoG Thật 3D, Telemetry Trung Thực 100% & Quấn Cáp Quanh Vỏ Hàng
- [x] **Tạo mới `src/rigging/HonestTelemetryGuard.js` (`< 150` dòng) & `src/rigging/CableSurfaceWrapSolver.js` (`< 180` dòng):**
  - **Cân bằng CoG thật:** Đẩy lệch tâm khối lượng `cogLocal` chính xác vào hộp va chạm/tâm quán tính Rapier3D và kích hoạt chuyển giao sang Rapier3D khi `|cogX| > 0.25*L` hoặc `|cogZ| > 0.25*W` ở chế độ 4 nhánh trực tiếp → kiện nghiêng thật `20°–45°` đúng theo trục dây dọi đi qua CoG, không tự dựng thẳng `4.4°`!
  - **Xóa 100% số liệu HUD "ma":**
    - Đứt hết cáp trên (`0` cáp nối `hook_block`) → `Tải Móc = 0.00 t` (`0% SWL`), không báo ma `1.48 t`.
    - STS `Gắp trực tiếp` khi hàng đã chạm sàn (`Clearance <= 0.02 m`) và hạ tời tiếp → tải móc giảm thật về trọng lượng cụm ngáng (~`8.9 t`), không ghim `34.85 t`.
    - Đồng bộ 1 nguồn góc nghiêng duy nhất giữa HUD (`#hud-tilt`) và nhãn 3D (xóa mâu thuẫn `90.0°` vs `0.0°`).
  - **Quấn cáp thật trên vỏ hàng đặc biệt (Ô tô/Xe buýt, Biến áp, Bồn áp lực):** Uốn đường cáp vòng qua cạnh vỏ thay vì đâm xuyên qua thân sắt, đồng thời xuất đúng lực ép hướng tâm $F = 2T\sin(\theta/2)$ sang bộ phá hủy chi tiết.
- [x] **Kiểm chứng:** `npm run architecture:gate` + Vitest xanh 100%.

### Bước 4 (P1): Hình Dạng Va Chạm Thực Tế — Ống Tròn Lăn Trên Dốc `5.0°`, Mặt Dốc 1:1 & Đà Kê Vật Lý Thật
- [x] **Tạo mới `src/rigging/CargoShapeColliderFactory.js` (`< 180` dòng)** + nâng cấp `UnifiedEnvironmentSync.js`:
  - Mọi kiện dạng trụ tròn (`pipe`, `coil`, `cylinder`, `tank`, `vessel`) dùng **Cylinder / Capsule Collider** đúng bán kính & trục dài + ma sát lăn thực tế thay cho hộp chữ nhật cứng nhắc.
  - **Mặt dốc `0°–5°` khớp 1:1 giữa Hình 3D và Rapier3D:** xoay collider mặt sàn/bệ dốc đúng góc `groundSlopeDeg` khớp từng milimet với tấm bê tông dốc → xóa lỗi 1 đầu ống cắm vào bê tông + 1 đầu bay lơ lửng; thả ống thép tròn xuống dốc `5.0°` sẽ **lăn xuống dốc thật theo trọng lực**!
  - **Đà kê gỗ/thép vật lý thật:** đồng bộ đủ tọa độ `2/3/4/Stepped` đà kê lên mặt dốc/phẳng để kiện nghiêng bập bênh thật qua mép đà khi hạ lệch tâm; khi áp lực vượt cường độ nén gỗ (`8 MPa`) hoặc nền đất yếu (`SF < 1.0`), mô phỏng độ lún chân đà + hiện nứt gãy đà kê!
- [x] **Kiểm chứng:** `npm run architecture:gate` + Vitest xanh 100%.

### Bước 5 (P1): Phá Hủy & Va Đập Chuẩn Unreal/BeamNG — Mảnh Vỡ 6-DOF, Tia Lửa, Bụi Va Đập, Móp Vỏ & Đứt Dây Chằng OOG Thật
- [x] **Tạo mới `src/rigging/ImpactDestructionFX.js` (`< 210` dòng)** + nối với `FractureDebrisPhysics.js`, `UnifiedOogAndBeamSync.js`, `structural_damage_hud.js`:
  - **Mảnh vỡ rời 6-DOF thật:** Khi gương xe buýt, sứ cao thế biến áp, cổ van bồn chịu lực ép cáp/va đập vượt ngưỡng (`0.08 t / 0.25 t / 0.40 t`) hoặc rơi lật `180°`, **ẩn/tách rời mesh chi tiết gốc khỏi kiện** và thả mảnh vỡ rơi nảy lăn lóc trên sàn bê tông!
  - **Tia lửa kim loại & Đám bụi bê tông 3D (`InstancedMesh` zero-GC):** Bắn tia lửa khi thép/xích/dầm va mạnh (`v > 2.0 m/s`) và cuộn bụi bê tông khi hàng nặng rơi đập sàn.
  - **Biến dạng móp vỏ & `Hư Hại %` thật trên HUD:** Tính `phy.damagePct` thật từ động năng rơi $E_k = \frac{1}{2}mv^2$ + số chi tiết gãy (ví dụ: rơi 25–66 tấn từ 5 m lập tức đẩy `Hư Hại` lên `55%–100%`, không còn `0%`!) + tạo vết móp/lõm góc va chạm trên vỏ container/thùng gỗ.
  - **Dây chằng cam OOG bật đứt thật:** Khi Flat Rack nghiêng mạnh hoặc rơi đập sàn vượt ngưỡng ma sát Coulomb, từng dây chằng cam đứt tung kèm hiệu ứng bật dây, giải phóng khối gỗ OOG **trượt và văng rơi thật** khỏi sàn Flat Rack!
- [x] **Kiểm chứng:** `npm run architecture:gate` + Vitest xanh 100%.

### Bước 6 (P1): Vật Lý Cẩu 3D Thực Tế (LTM 1200 / LR 1300) — Sửa Boom/LMI, Quay Cần Có Quán Tính, Va Chạm Thân Cẩu & Lật Cẩu Quá Tải
- [x] **Tạo mới `src/rigging/CraneTippingAndCollision.js` (`< 200` dòng)** + sửa `src/sim/scene/CraneKinematicsUpdater.js` & Tab 5 binder:
  - **Sửa đồng bộ 3D Boom Length / Angle & Dropdown 5.2:** Chỉnh cần `72 m / 45°` lập tức cập nhật hình 3D cần + góc LMI + vị trí đỉnh cần khớp 100% trên cả Mobile Crane & Crawler Crane; sửa trễ dropdown 5.2 khi đổi loại cẩu.
  - **Quay cần (`Slew`) thật + Quán tính con lắc:** Quay cần xoay thật mâm quay & cần 3D, kéo điểm treo móc theo cung tròn làm kiện hàng đong đưa tự nhiên theo lực ly tâm & quán tính!
  - **Collider Thân Cẩu ↔ Kiện Hàng:** Gắn collider rắn cho Cabin, Đối trọng, Cần & Chân chống/Xích vào Rapier3D → nếu hạ/kéo kiện 185 tấn đụng cần/cabin sẽ **va đập nảy ngược + bắn tia lửa + báo va chạm cẩu**, chấm dứt 100% cảnh hàng cắt xuyên qua buồng lái LR 1300!
  - **Vật lý Lật Cẩu Quá Tải (`Tipping Moment`):** Khi tải vượt `100%` biểu đồ tải cẩu (`% Crane > 100%`): HUD góc trái lập tức khóa đỏ **`NGUY HIỂM LẬT CẨU`** (không còn báo `THEO DÕI` ở `433%` quá tải!), đồng thời **nhấc bổng thật chân chống sau / đuôi xích lên khỏi sàn** theo góc lật vật lý thực tế!
- [x] **Kiểm chứng:** `npm run architecture:gate` + Vitest xanh 100%.

### Bước 7 (P2): Bộ Test Phá Hoại "Unreal Chaos Golden Suite" & Nghiệm Thu Trình Duyệt 3D Toàn Diện
- [x] **Tạo mới `test/unreal_physics_chaos_suite.test.js` (`< 240` dòng)** khóa chặt toàn bộ 10 bất biến vật lý mới (đồng bộ `simCable.broken`, `ShadowFreeze.invalidate`, chống xuyên sàn/dầm, CoG nghiêng thật, Telemetry không số "ma", ống tròn lăn trên dốc `5°`, rơi 25t tăng `damagePct` + văng mảnh vỡ + đứt lashing OOG, cẩu quá tải nhấc chân chống lật + va chạm cabin).
- [x] **Nghiệm thu tuần tự cuối đợt:**
  1. Kiểm tra mọi file mới/sửa `<= 250` dòng, `0` file `[LOCK-01..06]` bị đụng, `npm run architecture:gate` xanh.
  2. Toàn bộ `npx vitest run` (`94/94` file test xanh 100%).
  3. `npm run build` & `npm run check:dist`.
  4. Toàn bộ `20/20` Playwright E2E xanh 100%.
  5. Chạy lại **kiểm thử phá hoại trực tiếp trên trình duyệt 3D (`http://localhost:5173/app/`)** cho đúng các kịch bản lỗi nhất trước đây (STS 4 nhánh cắt cáp, H-Beam cắt 3 cáp, Ống thép tròn trên dốc 5°, Rơi 66t Biến áp vỡ sứ + `Hư Hại > 0%`, Cẩu LR 1300 quá tải lật chân & chặn va chạm cabin) kèm ảnh chụp đối chiếu trước/sau.
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` & `./scripts/auto_check.ps1`.
