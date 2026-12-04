// @purpose: Dữ liệu học thuật 2D song ngữ VI/EN cho Từ điển Trực quan 12 Thuật ngữ Kỹ thuật Nâng hạ Dưới Móc Cẩu

export const GLOSSARY_ITEMS = Object.freeze([
  {
    id: 'lifting_point',
    diagramId: 'container_box',
    term: { vi: 'Lifting Point / Padeye (Điểm móc cẩu / Tai cẩu)', en: 'Lifting Point / Padeye' },
    formula: 'Bearing Stress = F / (d_pin × t_cheek)',
    summary: {
      vi: 'Vị trí kết cấu được thiết kế và hàn gia cường riêng trên kiện hàng để gắn ma ní hoặc móc cẩu. Tuyệt đối không móc vào lan can, cổ ống hay vỏ tôn mỏng không có bản mã chịu lực.',
      en: 'Engineered structural lug or corner casting reinforced to take lifting forces. Never rig to handrails, nozzles, or unstiffened thin plates.'
    },
    launchParams: { cargo: 'transformer', beam: 'frame', load: 45 }
  },
  {
    id: 'hook_envelope',
    diagramId: 'headroom_envelope',
    term: { vi: 'Hook Reference Envelope (Biên Móc Cẩu Tham Khảo)', en: 'Hook Reference Envelope' },
    formula: 'Factored Load = (W_cargo + W_rigging) × DAF ≤ Hook SWL',
    summary: {
      vi: 'Tập hợp các giới hạn thực tế tại móc cẩu do kỹ sư hiện trường nhập vào từ hồ sơ cần cẩu (Sức nâng móc SWL, Trần nâng tối đa Headroom, Hệ số động DAF, Tự trọng móc) để kiểm tra bộ dụng cụ dưới móc.',
      en: 'User-entered site hook limits (Hook SWL, Max Headroom, DAF, Hook Tare) used to verify total rigged load and vertical clearance from the hook down.'
    },
    launchParams: { cargo: 'container', beam: 'spreader', load: 24 }
  },
  {
    id: 'headroom',
    diagramId: 'headroom_envelope',
    term: { vi: 'Available Headroom (Chiều Cao Khả Dụng Dưới Móc)', en: 'Available Headroom' },
    formula: 'H_req = H_cargo + H_lower + H_beam + H_upper + H_clear ≤ H_max',
    summary: {
      vi: 'Khoảng cách thẳng đứng tối đa từ mặt sàn/bệ hàng lên tới lòng móc cẩu ở vị trí cao nhất. Khi thiếu headroom trong nhà xưởng hay hầm tàu, phải đổi từ Spreader Beam sang Lifting Beam hoặc rút ngắn cáp.',
      en: 'Maximum vertical space between ground/landing deck and hook saddle. When headroom is tight, switch from a spreader beam to a low-headroom lifting beam.'
    },
    launchParams: { cargo: 'container', beam: 'lifting_beam', load: 28 }
  },
  {
    id: 'cog',
    diagramId: 'cog_4pt',
    term: { vi: 'Center of Gravity — CoG (Trọng Tâm Kiện Hàng)', en: 'Center of Gravity (CoG)' },
    formula: 'ΣM = 0  ⇒  T₁ · d₁ = T₂ · d₂',
    summary: {
      vi: 'Điểm tập trung toàn bộ trọng lượng kiện hàng. Khi nhấc khỏi đất, kiện hàng luôn tự xoay để trọng tâm CoG nằm thẳng đứng ngay bên dưới móc cẩu — đặt móc lệch CoG sẽ khiến hàng nghiêng mạnh hoặc trượt ngã.',
      en: 'Point where total cargo weight acts. Upon lift-off, a suspended load always shifts until its CoG hangs directly beneath the crane hook.'
    },
    launchParams: { cargo: 'transformer', beam: 'frame', load: 65, cogX: 0.4 }
  },
  {
    id: 'wll_mbl_sf',
    diagramId: 'wire_rope',
    term: { vi: 'WLL / SWL / MBL & Safety Factor (Hệ Số An Toàn)', en: 'WLL / SWL / MBL & Safety Factor' },
    formula: 'WLL = MBL / SF   (Chain 4:1 · Wire 5:1 · Shackle 6:1 · Web 7:1)',
    summary: {
      vi: 'WLL (Working Load Limit) là tải làm việc tối đa do nhà sản xuất đóng dấu; MBL (Minimum Breaking Load) là lực kéo đứt tối thiểu; tỷ số SF = MBL / WLL tạo vùng đệm an toàn chống tải sốc và mỏi vật liệu.',
      en: 'WLL is the maximum rated working load; MBL is minimum breaking load; Safety Factor (SF = MBL / WLL) provides reserve against shock and wear.'
    },
    launchParams: { cargo: 'flatrack', beam: 'spreader', slingType: 'wire', load: 24 }
  },
  {
    id: 'sling_angle_laf',
    diagramId: 'sling_angle',
    term: { vi: 'Sling Angle α & LAF (Góc Cáp Ngang & Hệ Số Nhân Lực)', en: 'Sling Angle α & Load Angle Factor (LAF)' },
    formula: 'LAF = 1 / sin(α)  |  90°→1.00 · 60°→1.155 · 45°→1.414 · 30°→2.000',
    summary: {
      vi: 'Góc α đo giữa sợi cáp và mặt phẳng ngang. Góc càng dẹt thì lực căng tăng theo hàm 1/sin(α): ở 30° lực căng tăng gấp ĐÔI và lực ép ngang bằng 1.73 lần tải đứng — tuyệt đối tránh góc < 30°.',
      en: 'Angle α measured from horizontal. Shallower angles multiply tension by 1/sin(α): at 30° tension doubles and horizontal compression spikes—never rig below 30°.'
    },
    launchParams: { cargo: 'flatrack', beam: 'spreader', slingType: 'wire', load: 24, angle: 45 }
  },
  {
    id: 'bridle_hitch',
    diagramId: 'hitch_modes',
    term: { vi: 'Direct / Bridle Hitch (Đấu Thẳng / Chùm Nhiều Nhánh)', en: 'Direct / Bridle Hitch' },
    formula: 'T_leg = (W / N_eff) × LAF × DAF',
    summary: {
      vi: 'Nối trực tiếp từ móc cẩu (hoặc dầm ngáng) xuống các tai cẩu trên kiện hàng. Với chùm 4 nhánh cứng không có bộ cân bằng, nguyên lý bảo thủ tính 2 hoặc 2.67 nhánh gánh tải chính (chia 75/25).',
      en: 'Direct legs from hook or spreader to cargo padeyes. For rigid 4-leg bridles without load equalizers, conservative mechanics assumes diagonal pairs carry the majority of load.'
    },
    launchParams: { cargo: 'container', beam: 'spreader', slingType: 'wire', load: 24 }
  },
  {
    id: 'choker_hitch',
    diagramId: 'hitch_modes',
    term: { vi: 'Choker Hitch (Kiểu Thắt Cổ Chó)', en: 'Choker Hitch' },
    formula: 'WLL_choker ≈ 0.75 – 0.80 × WLL_vertical (góc thắt ≥ 120°)',
    summary: {
      vi: 'Luồn một đầu mắt cáp qua đầu kia ôm xiết quanh thân ống/bó thép. Do dây bị gập gấp khúc tại điểm thắt nên phải giảm sức nâng xuống còn ~75–80% (và giảm sâu hơn nếu góc thắt < 120°).',
      en: 'One sling eye passes through the other to tighten around bundles or pipes. The sharp bend at the choke point derates capacity to ~75–80% (more if choke angle < 120°).'
    },
    launchParams: { cargo: 'pipe', beam: 'spreader', slingType: 'wire', load: 16 }
  },
  {
    id: 'basket_hitch',
    diagramId: 'hitch_modes',
    term: { vi: 'Basket Hitch (Kiểu Đỡ Chữ U / Quấn Đôi)', en: 'Basket Hitch' },
    formula: 'WLL_basket = 2.0 × WLL_vertical × sin(α)',
    summary: {
      vi: 'Vòng dây đỡ dưới bụng kiện hàng, hai đầu mắt cùng móc lên trên nên chia tải cho 2 nhánh (tối đa 200% khi thả thẳng đứng 90°). Cần đủ ma sát hoặc dùng 2 nhánh qua dầm giằng chống trượt tụt.',
      en: 'Cradles the load in a U-loop with both eyes on the hook/spreader (up to 200% vertical WLL at 90°). Ensure load balance and friction to prevent slipping.'
    },
    launchParams: { cargo: 'pipe', beam: 'basket', slingType: 'web', load: 18 }
  },
  {
    id: 'tagline_lof',
    diagramId: 'tagline_lof',
    term: { vi: 'Tagline & Line of Fire (Dây Mồi & Vùng Nguy Hiểm)', en: 'Tagline & Line of Fire' },
    formula: 'Góc dây mồi an toàn ≤ 45° · Cấm đứng trong Drop Zone',
    summary: {
      vi: 'Dây mồi (Tagline) bằng sợi tổng hợp không dẫn điện giúp phụ cẩu đứng ngoài vùng rơi (Drop Zone) điều hướng xoay kiện hàng và ghìm lắc gió. Tuyệt đối không quấn dây quanh tay và không đứng vào khe kẹp (Pinch Point).',
      en: 'Non-conductive synthetic control rope allowing riggers to guide rotation and damp sway from outside the Drop Zone. Never wrap a tagline around hands or stand in a pinch point.'
    },
    launchParams: { cargo: 'vessel', beam: 'spreader', load: 35 }
  },
  {
    id: 'daf',
    diagramId: 'headroom_envelope',
    term: { vi: 'DAF — Dynamic Amplification Factor (Hệ Số Động)', en: 'Dynamic Amplification Factor (DAF)' },
    formula: 'F_dynamic = W_static × DAF  (Bãi 1.05 · Cảng 1.15 · Biển ≥ 1.30)',
    summary: {
      vi: 'Hệ số nhân kể đến lực quán tính tăng thêm khi khởi động tời, phanh dừng đột ngột, gió giật hoặc sóng tàu dập dềnh. Mọi tính toán an toàn đều phải nhân tải tĩnh với hệ số động phù hợp môi trường.',
      en: 'Multiplier accounting for inertial shock during hoist start/stop, braking, wind gusts, or vessel heave (Yard 1.05, Port 1.15, Offshore ≥ 1.30).'
    },
    launchParams: { cargo: 'flatrack', beam: 'spreader', load: 24 }
  },
  {
    id: 'spreader_compression',
    diagramId: 'spreader_vs_beam',
    term: { vi: 'Axial Compression vs Bending (Lực Nén Dầm vs Mô-men Uốn)', en: 'Axial Compression vs Bending Moment' },
    formula: 'F_comp = (W / 2) / tan(α)   |   M_max = W · L / 4',
    summary: {
      vi: 'Dầm Spreader nhận lực nén dọc trục F_comp = (W/2)/tan(α) nên rất nhẹ và hiệu quả cho khẩu độ rộng; ngược lại Lifting Beam chịu uốn M = WL/4 nên cần tiết diện chữ I/H dày hơn nhưng giảm chiều cao tổng thể.',
      en: 'Spreader bars resist axial compression (lightweight for wide spans), whereas lifting beams resist bending moment M = WL/4 (compact headroom, heavier steel section).'
    },
    launchParams: { cargo: 'container', beam: 'lifting_beam', load: 28 }
  }
]);
