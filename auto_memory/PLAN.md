# KẾ HOẠCH TRIỂN KHAI SAFELIFT3D v9.5 — MẶT BÃI CẦU CẢNG TỰ NHIÊN, SƠN VẠCH CHỮ L, DIỆT GIẬT NHÁY CÁP/MA NÍ & CÁP CẤN GÃY KHÚC / MÓP CẠNH 0MM XUYÊN
STATUS: COMPLETED
BRANCH: `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` (tách từ `09504f7`)
QUY TẮC: Khóa cứng `[LOCK-01..06]` (`LOCK_DIFF_FILES = 0`), không sửa nhị phân `.glb`/`.obj`, `src/core/` thuần SI (0 DOM/Three.js), mọi file code mới `<= 245` dòng có `// @purpose:`, không nới ngưỡng kiểm định, `DPR >= 1.0`, `0%` thương hiệu hãng thứ 3.

---

## CHẶNG 1 — Mặt Bãi Bê Tông Cầu Cảng Tự Nhiên (0 Ô Bàn Cờ), Xóa Tấm Nền Tách Biệt Dưới Hàng, Sơn Vạch Chữ L & Hoạt Cảnh Công Trường
- [x] Tạo `src/graphics/pbr/NaturalQuaySurfaceMaps.js` (`<= 215L`): sinh map PBR bê tông cảng nhám lì khô (`roughness = 0.90`, `metalness = 0.0`, 0 phản chiếu xanh giả khi `rain = 0`), khe co giãn `10–14mm` tro sẫm tinh tế, vết nứt Voronoi/Perlin thưa (`~12–18%`), vệt lốp cong & cát đá mỏng, vũng ẩm chỉ bật khi `rain > 0`, shader world-XZ macro noise (`18m` + `47m` + `0.8m` grit) phá lặp UV hoàn toàn và đồng bộ địa chất nền (Bê tông / Nhựa đường / Đất cát-đá dăm).
- [x] Nâng cấp `src/graphics/PortQuayPbrGroundBuilder.js` (`<= 155L`) & `src/graphics/TechGridFloor.js` (`<= 220L`): nối `NaturalQuaySurfaceMaps`, lưới 3D `TECH_GRID_3D_REALISTIC_OPACITY = 0.072` siêu mảnh phai mượt theo khoảng cách (vẫn giữ `0.64` ở Light/2D CAD/Ruler).
- [x] Xóa bỏ hoàn toàn tấm nền xanh xám tách biệt dưới đáy kiện hàng trong `src/graphics/JobsiteSiteVisuals.js` trên nền phẳng; nâng cấp `src/sim/scene/CompassAndHomePadMarks.js` (`<= 225L`) thành 4 vạch chữ L vàng sơn phun phong hóa bám khít bê tông `+1.5 mm` (`polygonOffset`, matte `MeshStandardMaterial`).
- [x] Tạo `src/graphics/PortJobsitePerimeterProps.js` (`<= 220L`) và nối vào `src/sim/scene/WorldEnvironmentBuilder.js`: dựng cụm phân làn bê tông Jersey (sọc cảnh báo + vấu cẩu + cụm sỏi chân), bích neo tàu gang, bó vỉa mép bến, chồng gỗ kê dự phòng & cọc tiêu bằng `<= 4` `InstancedMesh` trong vành đai `R = 26..58 m` (tự ẩn ở `dark_studio` / `print_plan` / `2D Orthographic`).
- [x] Kiểm chứng Chặng 1 (`tech_grid_floor.test.js`, `v92_aaa_graphics_governor_shadows_and_quay.test.js`, `jobsite_lashing_follow_regression.test.js`, `auto_check.ps1`) & commit sạch.

## CHẶNG 2 — Diệt Tận Gốc Giật Nháy Ma Ní, Cáp & Mắt Xích (`TRUE BEARING & ZERO-JITTER`)
- [x] Tạo `src/rigging/MechanicalBearingAndJitterGuard.js` (`<= 220L`): vòng trễ lực căng 2 chiều (`T_engage > T_release`) + bộ tích phân góc bản lề 1-DOF giảm chấn tới hạn có ma sát chốt Coulomb & ngủ cứng `< 0.004 rad/s` khi `CLEARANCE = 0.00 m`; ổn định trục chốt Padeye khi tải thấp; nội suy liên tục Slack↔Taut vùng `chord/L0 ∈ [0.990, 1.003]`; Khung Vận chuyển Song song Bishop chống lật `180°` gần thẳng đứng & deadzone vi mô `< 0.8 mm`.
- [x] Nối vào `ShackleHingeKinematicsSolver.js`, `UnifiedShackleSync.js`, `CatenaryAndPolylineUtils.js`, `SlingPerfHelper.js`, `step_engine.js`, `draw_update.js` (giữ mọi file chuẩn `<= 245L`, giữ nguyên 100% test hồi quy v9.2).
- [x] Kiểm chứng Chặng 2 (`v92_mechanical_rigging_hardware_kinematics.test.js`, `auto_check.ps1`) & commit sạch.

## CHẶNG 3 — Giải Cáp Gãy Khúc Cấn Cạnh Khối Rắn (`src/core/` Thuần SI), Móp Cạnh Chịu Lực & Chặn Ngáng/Móc Xuyên Hàng `0.0 mm`
- [x] Tạo `src/core/ConvexEdgeCableDeflectionSolver.js` (`<= 235L`, thuần SI, 0 DOM/Three.js): thu thập đủ mọi vật cản rắn (`cargo_shell`, `cargo_oog` thùng OOG trên `42P3`, `beams`, `trucks/trailers`), giải điểm cấn mép ngoài $\mathbf{P}_{\text{kink}}$ đường trắc địa ngắn nhất cho mọi nhánh cáp (`upper`, `hanger`, `leg`, `extra`, slack/broken) với bảo toàn chiều dài dây và ma sát bám mép $\mu_s$.
- [x] Tạo `src/rigging/CableAndGearBearingCrushSync.js` (`<= 210L`) + tăng mật độ lưới `crateBody`/`polyHood`/`band` trong `containers_iso.js`: tính $\mathbf{F}_{\text{bearing}}$ và $p_{\text{edge}}$ (xét `CornerProtector`), kích hoạt móp mép cục bộ khi $p_{\text{edge}} > \sigma_y$ (`45 MPa` gỗ / `180 MPa` tôn) và neo khớp $\mathbf{P}_{\text{kink}}$ trong rãnh móp mà vẫn giữ `0.0 mm` xuyên; hỗ trợ móp do ngáng/móc/đầu cáp đứt quật trúng.
- [x] Tạo `src/rigging/GearOnCargoSolidRestSolver.js` (`<= 195L`) và nối vào `BeamSolidDepenetration.js`, `hoist_contacts.js`, `step_engine.js`, `draw_update.js`, `TwoWayCableCoupler.js`: chặn cứng `Modular_Spreader` / `H-Beam` / `HookBlock` / Ma ní không xuyên nóc thùng OOG / Container khi hạ sâu (`0.0 mm` xâm nhập, tựa thật trên nóc hàng, cáp trên chùng tự nhiên).
- [x] Kiểm chứng Chặng 3 (unit test OOG/kink/depenetration, `auto_check.ps1`) & commit sạch.

## CHẶNG 4 — Kiểm Định Định Lượng Kịch Bản Tham Chiếu, Ảnh 1080p & Chốt Toàn Bộ Cổng Hệ Thống
- [x] Tạo `test/v95_natural_quay_zero_jitter_and_edge_kink.test.js` (`<= 225L`) & `e2e/v95_quay_cable_kink_and_jitter_audit.spec.js` (`<= 225L` @ `1920x1080`), chụp ảnh chứng thực tại `artifacts/v95_natural_quay_and_kink_audit/`.
- [x] Chạy xanh 100%: `auto_check.ps1`, `npm run architecture:gate` (`LOCK_DIFF_FILES = 0`), `npx vitest run`, `npm run build && npm run check:dist`, `e2e/v95`, `npm run test:physics`, `npm run test:aaa`, `npm run test:perf:browser`.
- [x] Cập nhật `STATE.md`, `CONTEXT.md`, `PLAN.md`, commit sạch, chạy `auto_done.ps1` & `npm run sync:gemini`.
