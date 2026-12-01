# KẾ HOẠCH NÂNG CẤP TỐI ƯU HIỆU NĂNG TOÀN DIỆN (SAFE-LIFT 3D TURBO & QUIET LAPTOP UPGRADE)
> **Mục đích:** Đồng bộ 100% toàn bộ bộ kiểm thử E2E (`20/20`) sau 9 đợt tái cấu trúc lớn VÀ giải quyết triệt để tình trạng ngốn tài nguyên khiến quạt laptop hú to (**GPU Intel Arc 73% liên tục khi đứng yên, RAM 764 MB/tab, CPU 38% @ 3.36 GHz**) mà **giữ nguyên 100% độ sắc nét 3D, ánh sáng và độ chính xác vật lý XPBD / Rapier3D**.
> **Trạng thái:** `DONE` (Đã hoàn tất 6/6 bước nâng cấp hiệu năng & đồng bộ E2E `20/20`, Vitest `91/91` (`524/524`), `architecture:gate`, `vite build` & `check:dist` xanh 100%).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/`).

---

## 1. BÁO CÁO TỔNG KIỂM TRA ĐỒNG BỘ HỆ THỐNG SAU 9 ĐỢT TÁI CẤU TRÚC (WAVE 1 → WAVE 9)
- **Kiểm tra cầu nối 9 mặt tiền (`GFX.*Modules`):** Đã quét tự động toàn bộ **9 đợt tách file (`144` module con, `480` hàm/biến xuất qua bridge, rút `25.382` dòng xuống còn `1.436` dòng `-94,3%`)** → **`0` hàm bị thiếu (`missing = 0`), `0` file vượt `250` dòng (`over250 = 0`), `0` vòng lặp phụ thuộc**.
- **Cổng kiến trúc & Vùng cách ly (`architecture:gate`):** **XANH 100%** (6 shim + `manifest.js` 28 phần nguyên vẹn, `0` file `[LOCK-01..06]` bị xâm phạm).
- **Kiểm thử đơn vị & vật lý (`npx vitest run`):** **`90/90` file test (`518/518` kịch bản) XANH 100%**.
- **Đóng gói Production (`vite build` + `check:dist`):** **XANH 100%** (13 trang HTML đa ngôn ngữ, `0` file `.map` rò rỉ).
- **Kiểm thử trình duyệt thực tế (`Playwright E2E` — 6 bộ spec / 20 kịch bản):**
  - **`5/6` bộ spec (`11/11` kịch bản) XANH 100%:** Visual 3D CAD Studio, Phá hủy kết cấu 3D (`structural-fracture`), Rapier3D Unified Physics (`unified-physics`), Trang chủ SEO EN/VI + 4 công cụ tính + 8 mẫu 3D Gallery (`seo-and-platform`), Hộp thoại SaaS & Đổi ngôn ngữ (`saas-accessibility`).
  - **Phát hiện 1 điểm lệch đường dẫn ở 1 file test cũ (`e2e/layout.spec.js` dòng 46):** Vẫn gọi `page.goto('/')` (từ bản Platform 2.0, `/` là trang giới thiệu SEO tĩnh còn trình mô phỏng nằm ở `/app/`), làm 9 kịch bản trong file này chờ `#bottom-dock-bar` ở nhầm trang. Sẽ sửa ngay ở **Bước 1** bên dưới để đạt **`20/20` E2E xanh tuyệt đối**.

---

## 2. CHẨN ĐOÁN GỐC RỄ VÌ SAO QUẠT LAPTOP HÚ TO (DỰA TRÊN 3 ẢNH CHỤP TASK MANAGER & MÃ NGUỒN)

Qua 3 ảnh chụp của Founder (máy cấu hình cao: **32 GB RAM, CPU Intel Core Ultra + NPU AI Boost + GPU tích hợp Intel Arc** đang chạy `73% GPU`, `38% CPU @ 3.36 GHz`, riêng 1 tab `localhost:5173` ngốn **`764 MB RAM`** dù kiện hàng 25t đang nằm im trên sàn), mổ xẻ mã nguồn đã chỉ ra **6 thủ phạm chính xác đến từng dòng code**:

1. **Thủ phạm #1 (Ngốn GPU & CPU lớn nhất — Vòng lặp `animate()` không bao giờ ngủ + không khóa trần 60 FPS):**
   - Trong `reconstruction_export.js` & `MainAnimationLoop.js`: Kể cả khi kiện hàng, móc cẩu và camera **đứng yên 100% (`poseLock = true`)**, trình duyệt vẫn gọi `stepPhysicsEngine()` + `updateSceneAndTelemetry()` + vẽ lại toàn cảnh WebGL **60 đến 120–144 lần mỗi giây** (trên màn hình laptop tần số quét cao 120Hz/144Hz)! CPU và iGPU nằm chung 1 đế chip bị ép xung liên tục 100% thời gian mở tab → quạt tản nhiệt buộc phải hú.
2. **Thủ phạm #2 (Ngốn 73% iGPU Intel Arc — Bóng đổ `4096×4096` vẽ lại mỗi frame + Upload lại Canvas góc xoay `380×190` 60–120 lần/giây):**
   - `SceneRenderer.js` dòng 33 đặt mặc định `'high'` là `shadowMapSize: 4096` (`16,7 triệu` điểm bóng đổ vẽ lại mỗi frame dù vật đứng im) + `maxDPR: 1.5` kèm khử răng cưa `4× MSAA` (trên màn hình 2.5K/2.8K laptop tương đương render độ phân giải gần **4K × 4× MSAA** trên card tích hợp!).
   - **Lỗi ngầm cực nặng ở `GroundAngleIndicatorUpdater.js` dòng 190 & 144:** Hàm `updateCargoGroundAngleIndicator3D()` chạy **mỗi frame**, gọi `getGroundAngleBadgeTexture(yawDeg)` xóa vẽ lại thẻ Canvas `380×190` và bật `groundAngleBadgeTexture.needsUpdate = true` (ép đẩy ảnh mới từ CPU sang VRAM GPU **60–120 lần/giây**) + tạo mới `new THREE.BufferGeometry()` liên tục dù góc xoay kiện hàng không hề thay đổi!
3. **Thủ phạm #3 (Ngốn CPU — Cáp chùng trên sàn không vào Cache, giải lại mắt xích mỗi frame):**
   - `draw_update.js` dòng 288 chỉ cho phép dùng cache hình học khi `physicallyTaut === true`. Lúc mới mở app (kiện hàng đặt trên sàn, cáp chùng), cache bị bỏ qua 100% → mỗi giây CPU phải chạy lại nội suy dây và tính lại hàng trăm ma trận mắt xích `InstancedMesh` vô ích!
4. **Thủ phạm #4 (Ngốn `764 MB RAM` #1 — Đẻ ồ ạt ~85 thẻ `<canvas>` PBR + dựng sẵn cả 4 cần cẩu 3D ngay lúc mở trang):**
   - `initMaterials()` sinh sẵn 24+ bộ texture rỉ sét/sơn/bê tông (`1024×1024` & `512×512`) cho đủ mọi loại tàu, biến áp, gỗ, mặt biển (dù `waterMesh = null` không dùng!) ngay giây đầu tiên.
   - Sau 0.8–2 giây, `warmUpCraneModels()` tự động dựng ngầm **cả 4 loại cần cẩu 3D + trích xuất viền `EdgesGeometry`** rồi giữ hết trong RAM dù người dùng chỉ xem 1 cần cẩu.
5. **Thủ phạm #5 (Ngốn `764 MB RAM` #2 — Khởi tạo ngay lập tức Rapier3D WASM `4.34 MB` + bộ nhớ tuyến tính WASM từ Frame 1):**
   - `UnifiedPhysicsRuntime.js` dòng 149 gọi `warmUpBridge()` ngay frame đầu tiên mở trang (chiếm ngay ~80–120 MB bộ nhớ WASM trước cả khi người dùng bấm nút Kéo).
6. **Thủ phạm #6 (Đóng gói chưa tách chunk + chạy chế độ `npm run dev`):**
   - `app.js` (`3.62 MB`) ôm sẵn cả `OBJExporter`, `GLTFLoader`, `cannon-es`... ngay lúc tải trang đầu; đồng thời chạy qua `localhost:5173` (Vite Dev Server + `node.exe` 9.1% CPU) tốn thêm ~150 MB bộ nhớ HMR so với bản build.

---

## 3. MỤC TIÊU ĐỊNH LƯỢNG SAU NÂNG CẤP

| Chỉ số | Hiện tại | Sau nâng cấp | Trải nghiệm thực tế |
|---|---|---|---|
| **GPU khi đứng yên (đọc số / chỉnh thông số)** | `73%` liên tục | **`0% – 3%`** | **Quạt laptop êm ru / tắt hẳn**, máy mát lạnh, pin lâu gấp 3 lần |
| **GPU khi đang Kéo/Hạ / Xoay chuột 3D** | `73% – 90%` | **`22% – 38%`** | Mượt cứng **60 FPS**, bóng đổ 2K sắc nét, không giật khung hình |
| **CPU Chrome khi đứng yên** | `13.7% – 38%` | **`< 1%`** | CPU tự hạ xung tiết kiệm điện ngay sau `1.2s` dừng thao tác |
| **RAM 1 Tab trình duyệt (`/app/`)** | `764 MB` | **`280 – 390 MB`** | **Giảm ~45–55% RAM**, mở nhiều tab vẫn nhẹ nhàng |
| **Bộ kiểm thử tự động** | `90/90` Vitest, `11/20` E2E | **`91/91` Vitest, `20/20` E2E** | Xanh 100% toàn diện cả Unit Test lẫn giao diện trình duyệt thật |

---

## 4. RÀNG BUỘC AN TOÀN (ZERO-REGRESSION)
- **Giữ nguyên 100% chất lượng hình ảnh & độ chính xác kỹ thuật:** Không làm xấu cảnh 3D, không bỏ bầu trời GTA, không làm sai lệch bất kỳ con số sức căng cáp, góc sling hay phản ứng đứt cáp Rapier3D nào.
- **TUYỆT ĐỐI KHÔNG sửa các file `[LOCK-01..06]`** (`src/core/*`, `src/sim/manifest.js`, `firestore.rules`, `firestoreSanitize.js`, `localDataStore.js`, `mini_tools_engine.js`).
- **Mọi file tạo mới / chỉnh sửa tuân thủ chuẩn `< 250` dòng** (với file cũ `>300` dòng như `draw_update.js`, chỉ gắn hook mỏng `< 20` dòng và đặt logic ở module mới `< 250` dòng theo Luật 2.1).
- Sau MỖI bước đều chạy `npm run architecture:gate` + `npx vitest run` xanh 100% mới commit.

---

## 5. LỘ TRÌNH 6 BƯỚC TRIỂN KHAI AN TOÀN

### Bước 1: Đồng Bộ `e2e/layout.spec.js` (`20/20` E2E Xanh) & Dựng Bộ Điều Phối Ngủ Thông Minh `IdleFrameGovernor.js`
- [x] **Sửa:** `e2e/layout.spec.js` (đổi `page.goto('/')` sang `page.goto('/app/')` + chờ `app-ready` để đồng bộ với kiến trúc đa trang Platform 2.0).
- [x] **Tạo mới:** `src/graphics/IdleFrameGovernor.js` (`< 200` dòng):
  - **Khóa trần 60 FPS (`16.2 ms/frame`)** cho màn hình 120Hz/144Hz/165Hz (cắt ngay một nửa số lần vẽ thừa vô ích).
  - **Cơ chế Ngủ Thông Minh (`Smart Idle Sleep`)**: Khi `poseLock === true`, không kéo/hạ/xoay cẩu, không kéo chuột, OrbitControls đã dừng trôi, không bật mưa/gió động và không có tia lửa/luồng lực đang chạy suốt `1.2 giây` → tạm nghỉ vẽ GPU & giải vật lý (`0% GPU`), tự động **thức dậy tức thì trong `0 ms`** ngay khi người dùng rê chuột vào thước/cáp, cuộn zoom, bấm phím hoặc đổi bất kỳ nút/thanh trượt nào.
- [x] **Nối sạch:** Export qua `src/graphics/index.js` và gọi gọn trong `src/sim/library/modules/MainAnimationLoop.js` + gắn sự kiện đánh thức ở `SceneBootstrap.js`.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run` + `npx playwright test e2e/layout.spec.js --project=fhd-1080p`.

### Bước 2: Diệt Lỗi Upload Texture Góc Mỗi Frame, Đóng Băng Bóng Đổ Tĩnh (`Shadow Freeze`) & Chuẩn Hóa iGPU Intel Arc
- [x] **Sửa:** `src/sim/scene/GroundAngleIndicatorUpdater.js` (`< 230` dòng):
  - Lưu cache chuỗi góc hiển thị `lastAngleStr` — chỉ vẽ lại Canvas 2D và upload `needsUpdate = true` lên GPU khi góc thực sự đổi `>= 0.05°` (xóa sạch 60–120 lần upload VRAM/giây!).
  - Tái sử dụng `BufferGeometry` có sẵn cho hình quạt góc & cung tròn, chỉ cập nhật khi `yawDeg` hoặc `spreaderDeg` thay đổi.
- [x] **Sửa:** `src/graphics/SceneRenderer.js` & `src/graphics/PerformanceOptimizer.js` (`< 230` dòng):
  - Đưa mức mặc định `'high'` về đúng chuẩn cân bằng Laptop/1080p (`shadowMapSize: 2048` sắc nét, tự phát hiện iGPU tích hợp Intel Arc / Iris / UHD để giới hạn `maxDPR = 1.25`; giữ nguyên `'ultra'` `4096` cho máy trạm rời).
  - Bổ sung **Shadow Map Freeze**: tự động tắt `shadowMap.autoUpdate` khi vị trí móc/dầm/hàng/mặt trời không đổi, chỉ cập nhật bóng đổ đúng những khung hình có chuyển động thật (giảm ~40–50% tải GPU mỗi frame khi xoay camera xem hàng!).
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 3: Mở Rộng Cache Dây Cáp Chùng Đứng Yên & Xóa Cấp Phát Rác (`Zero-Alloc`) Ở Vòng Lặp Chính
- [x] **Tạo mới:** `src/rigging/SlingStaticDrawCache.js` (`< 150` dòng) + gắn hook mỏng `< 12` dòng vào `src/sim/rigging/draw_update.js`:
  - Cho phép cả **cáp chùng đã nằm yên trên sàn/nóc hàng (`settledSlack`)** dùng lại 100% lưới ống cáp & ma trận mắt xích `InstancedMesh` khi hai đầu neo và thông số dây không đổi.
- [x] **Sửa:** `src/sim/library/reconstruction_export.js` (`< 180` dòng):
  - Thay các hàm tạo object mới mỗi lần gọi (`_libDeps()`, `_camDeps()`, tham số `runAnimateFrame({...})`) bằng túi đối tượng getter khởi tạo 1 lần duy nhất, giảm áp lực dọn rác bộ nhớ (GC) cho CPU.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 4: Cắt Giảm ~50% RAM Tab Trình Duyệt — Khởi Tạo Lười (`Lazy PBR`) & Bỏ Dựng Ngầm 4 Cần Cẩu Lúc Mở Trang
- [x] **Tạo mới:** `src/graphics/pbr/LazyPBRRegistry.js` (`< 180` dòng) + cập nhật `src/sim/scene/MaterialsAndSlingFactory.js` & `src/graphics/PBRMaterialFactory.js`:
  - Chuyển các vật liệu chuyên biệt (`vesselSteel`, `trafoGrey`, `boxMaroon`, `boxGreen`, `reeferWhite`, `woodCrate`, bỏ tạo sẵn `waterDeepSea` không dùng) sang **Lazy Getter trên `MATS`** — mở trang chỉ tạo đúng vật liệu của kiện hàng hiện hành, khi nào chọn tàu/biến áp mới sinh texture đó.
  - Hạ độ phân giải bản đồ bê tông sàn lặp 115 lần từ `1024×1024` xuống `512×512` (mắt nhìn giống 100%, tiết kiệm ngay 75% bộ nhớ texture sàn).
- [x] **Sửa:** `src/sim/scene/CraneVehicleFactory.js` & `src/sim/scene.js`:
  - Tắt tự động chạy `warmUpCraneModels()` đẻ sẵn cả 4 cần cẩu sau 0.8s mở trang; chỉ dựng đúng 1 cần cẩu đang dùng và giữ tối đa 2 cần cẩu gần nhất trong cache (xả sạch GPU geometry bằng `disposeObject3D` khi vượt quá 2 cẩu).
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 5: Trì Hoãn Khởi Tạo Rapier3D WASM Đến Đúng Lúc Vận Hành & Tách Gói Build Vite (`Code-Splitting`)
- [x] **Sửa:** `src/rigging/UnifiedPhysicsRuntime.js` (`< 230` dòng):
  - Khi mới mở trang và kiện hàng đang khóa tĩnh trên sàn (`poseLock = true`, `hoistSpeed = 0`, chưa chọn công cụ Cắt cáp), **chưa nạp ngay `4.34 MB` Rapier3D WASM vào RAM**; tự động nạp ngầm (`warmUpBridge()`) ngay khoảnh khắc người dùng bấm Kéo / Nhấc thử / Nhớm cáp / bật công cụ Cắt cáp (hoàn tất `< 100 ms` trước khi hàng rời sàn, giữ nguyên 100% bàn giao `0 ms` khi đứt cáp!).
- [x] **Sửa:** `vite.config.js` & `src/app/boot.js`:
  - Tách `manualChunks` (`three-core`, `cad-exporters`, `physics-cannon`) để trình duyệt biên dịch JS nhanh và nhẹ RAM hơn lúc mở `/app/`.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run` + `npm run build` + `npm run check:dist`.

### Bước 6: Bổ Sung Chế Độ `🍃 Êm Quạt / Tiết Kiệm Pin (Eco)` 1 Chạm + Nghiệm Thu Toàn Diện Cuối Đợt
- [x] **Tạo mới:** `test/performance_idle_and_ram.test.js` (`< 200` dòng) kiểm chứng tự động: (a) `IdleFrameGovernor` khóa trần 60 FPS & tự ngủ khi đứng yên + thức dậy tức thì khi tương tác; (b) `getGroundAngleBadgeTexture` không upload lại GPU khi góc không đổi; (c) `LazyPBRRegistry` không sinh sẵn vật liệu chưa dùng & cache cần cẩu tự thu hồi bộ nhớ; (d) `Shadow Freeze` tắt `autoUpdate` khi cảnh tĩnh.
- [x] **Nghiệm thu toàn diện cuối đợt (chạy tuần tự):**
  1. Đo số dòng toàn bộ file tạo mới / chỉnh sửa đảm bảo `< 250` dòng.
  2. `npm run architecture:gate`
  3. `npx vitest run` (`91/91` file test xanh 100%)
  4. `npm run build` & `npm run check:dist`
  5. Chạy trọn bộ **`20/20` kịch bản Playwright E2E** (`layout`, `cad-studio`, `structural-fracture`, `unified-physics`, `seo-and-platform`, `saas-accessibility`) xanh 100%.
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md`, `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
