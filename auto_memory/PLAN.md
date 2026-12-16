# SafeLift3D v9.3 — Đại Tu Chuỗi Khối Lượng Thực Tế, Quán Tính Trọng Trường, Va Chạm Biến Dạng Dẻo & Phản Ứng Đa Vật Thể

- **STATUS:** `ACTIVE` — Triển khai trên nhánh `feat/safelift3d-v9-3-hyper-realistic-mass-impact-physics` (tách từ `checkpoint-v9.2-aaa-realism-locked` / `3aeb151`), giữ `LOCK_DIFF_FILES = 0`, `src/core/` thuần SI (`0 DOM, 0 Three.js`), mọi file `<= 250L` (`< 245L` với nhóm `v77`), bảo toàn `g = 9.81 m/s²` (`L0.1`), `106/106` Contracts, `55/55` Pairwise, `97/97` Fleet-Pair, `24/24` Chaos Fuzzer & `avg >= 40 FPS`.

## Lộ Trình Cuốn Chiếu 4 Chặng (Checkpointed Execution)

- [ ] **Chặng 1 — Chuẩn Hóa Chuỗi Khối Lượng, Ten-xơ Quán Tính Rỗng/Đặc & Random Hợp Lý Toàn Hệ Thống:**
  - `src/core/RealisticMassAndLoadChainPolicy.js` (`<= 220L`, thuần SI): đọc đúng `tareT`/`maxGrossT` 35 mã ISO (sửa lỗi `maxGrossKg = undefined`), 4 dải tải (`empty`, `light`, `heavy`, `overload_test`), khóa `CoG` trong `spec.int`, Ten-xơ quán tính vỏ rỗng vs khối hàng đặc, khối lượng hàng dự án theo thể tích × tỷ trọng thực, chuỗi tải `Cargo + OOG Skid + Spreader/Beam/OHF + Slings + Shackles (+ HookBlock)`, và ghép nối thiết bị `Realistic Ops` vs `Stress Test`.
  - Nối `StochasticScenarioEngine.js`, `RandomScenarioSandboxPanel.js`, `RiggingMassBreakdown.js`, `RigidInertialDynamics.js` (`<= 238L`).
  - Kiểm chứng & Commit Chặng 1: `test/v93_realistic_mass_chain_and_random_bounds.test.js` (100 seed `1..100`) + `auto_check.ps1`.

- [ ] **Chặng 2 — Trọng Trường `9.81 m/s²`, Lực Cản Khí Động Học, Quán Tính Tời Có Tải / Phanh Rùng & Đứt Cáp Dây Chuyền:**
  - `src/core/AerodynamicDragAndHoistInertiaSolver.js` (`<= 215L`, thuần SI): lực cản khí động học $F_d = \frac{1}{2}\rho C_d A_{\text{proj}}(\mathbf{q},\hat{\mathbf{v}})v^2$ + moment chao liệng mảnh nhẹ (giữ nguyên `L0.1` `-9.81 m/s²`), gia tốc/tốc độ tời theo `loadRatio`, xung rùng phanh `T_peak` khi nhả tay bấm hạ hàng nặng (chỉ áp dụng khi `!state.demoActive`).
  - `src/rigging/CascadeSnapAndSwingDynamics.js` (`<= 205L`): nối mỏng vào `DynamicRuptureHandler.js` (`<= 238L`), giải mô-men chúi $\boldsymbol{\tau} = \mathbf{r}\times m\mathbf{g}$ quanh `CoG` & đứt cáp dây chuyền theo năng lượng đàn hồi $U = \frac{T^2 L_0}{2 EA}$.
  - Nối `UnifiedHoistProfile.js`, `CableLoadAndInertiaHoist.js`, `HoistPendantHoldBinder.js`, `StructuralContactEngine.js`, `UnifiedEnvironmentSync.js`.
  - Kiểm chứng & Commit Chặng 2: `test/v93_aero_drag_hoist_inertia_and_cascade_snap.test.js` (`2.25t` vs `30.48t`) + `l0_analytical_benchmarks.test.js` + `auto_check.ps1`.

- [ ] **Chặng 3 — Va Chạm Biến Dạng Dẻo (Triệt Tiêu "Nảy Đồ Chơi"), Móp Lưới 3D Có Hướng, Nghiền Đà Gỗ & Reset Khôi Phục `< 0.0001 m`:**
  - `src/core/PlasticImpactRestitutionModel.js` (`<= 190L`, thuần SI): hệ số nảy Thornton/Johnson $e_{\text{eff}} \le 0.035$ khi vượt $\sigma_y$, hấp thụ `> 99.8%` động năng va chạm nặng, bán kính & độ sâu móp theo $(\Delta E_{\text{plastic}}/\sigma_y)^{1/3}$.
  - `src/graphics/DirectionalImpactDentHelper.js` (`<= 220L`): nối vào `CollisionMaterialSolver.js` (`<= 238L`), `UnifiedEnvironmentSync.js`, `DynamicMeshDentingEngine.js`, `TransportImpactDestruction.js`, `StructuredDestructionCoordinator.js`, `FullResetHealHelper.js`: móp cục bộ đúng hướng pháp tuyến va chạm, vết cày trầy sơn, bụi/tia lửa/decal nứt sàn, nghiền dẹp đà gỗ kê & phục hồi 100% `< 0.0001 m` khi Reset.
  - Kiểm chứng & Commit Chặng 3: `golden_physics_invariants.test.js` + `v77_adversarial_game_qa.test.js` + `auto_check.ps1`.

- [ ] **Chặng 4 — Phản Ứng Dây Chuyền Đầu Kéo – Rơ-Moóc – Hệ Treo, Bảng Test Đối Chứng 1 Chạm & Tổng Nghiệm Thu `v9.3`:**
  - `src/rigging/HeavyDropChassisShockSolver.js` (`<= 215L`): nối `TrailerSuspensionPhysics.js` (nén `6–10 mm` @ `2.25t` vs `45–70 mm` @ `30.48t` + `15–30 mm` cầu sau đầu kéo, `0.0 mm` lún gù), chạm gối cao su bump-stop chống xuyên bánh `Y < 0`, móp sàn moóc & cắt Kingpin `125 kN` khi sập nặng, giật bênh moóc khi kẹt gù.
  - `src/ui/FailureLabContrastPresets.js` (`< 180L`) nối `FailureLabQuickPopover.js`: 3 preset đối chứng 1 chạm (`2.25t vs 30.48t`, `32t Đứt lệch tâm dây chuyền`, `28t Sập sàn moóc`).
  - Kiểm chứng chốt sổ: `test/v93_plastic_impact_denting_and_chassis_shock.test.js`, `e2e/v93_heavy_vs_light_impact_realism.spec.js`, `architecture:gate`, `npm test`, `npm run test:physics`, `24/24` Chaos Fuzzer, `npm run test:aaa`, `npm run test:perf:browser` (`avg >= 40 FPS`), `build + check:dist`, `auto_done.ps1` & `npm run sync:gemini`.

## Tóm Tắt Mốc Liền Trước (`v9.2` — `checkpoint-v9.2-aaa-realism-locked`)
- **SafeLift3D v9.2 (`3aeb151`):** Đại tu tem nhãn ISO 35 mã (Forklift Gate + IMDG), chuẩn hóa bánh đơn/đôi toàn đội xe + hàn cứng gù Twistlock + bầu hơi/nhíp thật, cơ khí thép rèn Ma ní 1-DOF/Thimble/Modular/Móc, đồ họa AAA mượt (`avg 45.9 FPS`, `125/125` Vitest PASS, `npm run test:aaa` 4/4 `0 violations`).
