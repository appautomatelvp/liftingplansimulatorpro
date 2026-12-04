// @purpose: Dữ liệu học thuật song ngữ VI/EN cho 8 khối Hàng Dự Án & Cơ Giới 3D (đồng bộ 1:1 với thư viện thiết kế Tab 1) kèm ảnh tĩnh 3/4
export const PROJECT_CARGO_STANDARDS = Object.freeze([
  {
    id: 'wooden_machinery_crate',
    cargoType: 'crate',
    thumb: 'crate.png',
    diagramId: 'corner_protector',
    badge: 'Export Packaging · OOG',
    title: { vi: 'Kiện Gỗ Máy Móc Xuất Khẩu (Heavy Crate)', en: 'Export Wooden Machinery Crate (OOG)' },
    dims: '3–10 m × 1.8–3.2 m × 1.8–3.5 m',
    tareMax: '5 t – 35 t (chỉ chịu lực tại vị trí xương gỗ Sling Here)',
    liftingRule: {
      vi: 'Luồn cáp đúng vị trí ký hiệu "Sling Here" có xương gỗ dày bên dưới, dùng dầm ngáng thả cáp đứng kèm miếng lót góc chống bóp vỡ vách gỗ.',
      en: 'Place slings strictly at marked "Sling Here" reinforced skids with a spreader beam and corner protectors to prevent wall crushing.'
    },
    dunnageRule: {
      vi: 'Kiểm tra dấu CoG in ngoài thùng; luôn nhấc thử 10–15 cm (Trial Lift) kiểm tra độ nghiêng trước khi nâng cao.',
      en: 'Verify stenciled CoG marks and perform a 10–15 cm trial lift to verify level trim before hoisting clear.'
    },
    launchParams: { cargo: 'crate', beam: 'spreader', load: 20, L: 4.5, W: 2.8, H: 2.6, slingType: 'web' }
  },
  {
    id: 'transformer_heavy',
    cargoType: 'transformer',
    thumb: 'transformer.png',
    diagramId: 'cog_4pt',
    badge: 'Project Cargo · Heavy',
    title: { vi: 'Máy Biến Áp Công Suất Lớn (Power Transformer)', en: 'Heavy Power Transformer (Eccentric CoG)' },
    dims: '5.2–9.0 m × 2.8–4.0 m × 3.2–4.5 m',
    tareMax: '40 t – 250+ t (lệch CoG do sứ cao áp & két dầu phụ)',
    liftingRule: {
      vi: 'Dùng khung giằng H-Frame hoặc 2 tầng Spreader để dây cáp không chạm sứ cách điện và cánh tản nhiệt. Khi dùng 4 nhánh cứng cần tính chia tải 75/25 và cân bằng CoG.',
      en: 'Use an H-frame or multi-tier spreader to clear fragile bushings and radiator fins; trim eccentric CoG before lift-off.'
    },
    dunnageRule: {
      vi: 'Kiểm tra áp lực đè sàn dưới dầm trượt/đà gỗ cứng (kPa) so với tải trọng cho phép của cầu cảng hoặc rơ-moóc.',
      en: 'Verify ground bearing pressure (kPa) under skid beams/cribbing against quay deck or trailer capacity.'
    },
    launchParams: { cargo: 'transformer', beam: 'frame', load: 66, L: 5.2, W: 2.8, H: 3.2, cogX: 0.65, slingType: 'wire' }
  },
  {
    id: 'pressure_vessel',
    cargoType: 'vessel',
    thumb: 'vessel.png',
    diagramId: 'hitch_modes',
    badge: 'Oil & Gas · Vessel',
    title: { vi: 'Bồn Áp Lực Công Nghiệp (Pressure Vessel)', en: 'Industrial Pressure Vessel' },
    dims: 'Dài 7.5–20 m · Đường kính 2.2–4.2 m',
    tareMax: '15 t – 120 t (có cổ vòi & tai nâng hàn trên vỏ trụ)',
    liftingRule: {
      vi: 'Đấu cáp vào đúng tai nâng (Trunnion/Padeye) qua dầm giằng Spreader; giữ khoảng hở an toàn tránh dầm hoặc cáp va đập vào cụm cổ vòi đỉnh bồn.',
      en: 'Rig padeyes/trunnions via a spreader beam and keep positive clearance above top nozzle manifolds.'
    },
    dunnageRule: {
      vi: 'Bắt buộc hạ lên gối đỡ chữ V (Pipe/Vessel Cradles) có nêm chèn 2 bên chống lăn ngang trước khi nhả cáp.',
      en: 'Always land onto V-cradles with wheel chocks locked on both sides before slacking slings.'
    },
    launchParams: { cargo: 'vessel', beam: 'spreader', load: 42, L: 7.5, W: 2.6, H: 2.6, slingType: 'wire' }
  },
  {
    id: 'wind_turbine_nacelle',
    cargoType: 'wind_nacelle',
    thumb: 'wind_nacelle.png',
    diagramId: 'cog_4pt',
    badge: 'Renewable Energy · Heavy',
    title: { vi: 'Tua-bin Điện Gió (Wind Turbine Nacelle)', en: 'Wind Turbine Nacelle' },
    dims: '8.5 × 3.4 × 3.6 m (Lệch tâm CoG về phía Hub)',
    tareMax: '60 t – 120 t (vỏ composite dễ vỡ nếu tì cáp)',
    liftingRule: {
      vi: 'Móc vào 4 tai cẩu kết cấu chính qua khung H-Frame hoặc dầm giằng 2 tầng kèm tăng đơ/pa-lăng cân lệch tâm CoG phía đầu Hub.',
      en: 'Attach to primary structural lifting lugs via H-frame/cascaded spreaders and trim hub-side CoG eccentricity.'
    },
    dunnageRule: {
      vi: 'Đặt trên khung vận chuyển thép chuyên dụng; tuyệt đối không kê trực tiếp vào lớp vỏ sợi thủy tinh.',
      en: 'Rest strictly on certified steel transport frames—never place dunnage directly against fiberglass cowlings.'
    },
    launchParams: { cargo: 'wind_nacelle', beam: 'frame', load: 80, L: 8.5, W: 3.4, H: 3.6, cogX: 0.55, slingType: 'wire' }
  },
  {
    id: 'excavator_machinery',
    cargoType: 'excavator',
    thumb: 'excavator.png',
    diagramId: 'cog_4pt',
    badge: 'Heavy Machinery · Crawler',
    title: { vi: 'Máy Xúc / Xe Cơ Giới Nặng (Excavator)', en: 'Crawler Excavator / Heavy Machinery' },
    dims: '6.4 × 3.0 × 3.1 m (Thu gọn cần gầu, lệch CoG về đối trọng)',
    tareMax: '20 t – 65 t (lệch tâm về đuôi đối trọng & cabin kính)',
    liftingRule: {
      vi: 'Thu gọn cần gầu sát thân, khóa quay toa trước khi cẩu; móc đủ 4 điểm khung gầm bánh xích qua dầm giằng giữ cáp tránh xa kính cabin.',
      en: 'Fold boom tightly, lock house swing brake, and rig all four undercarriage tie-points via a spreader clearing the glass cab.'
    },
    dunnageRule: {
      vi: 'Lót ván gỗ bảo vệ mặt sàn bê tông dưới bản xích thép và chèn nêm chống trượt.',
      en: 'Lay timber mats beneath steel crawler tracks to protect concrete quay surfaces and block movement.'
    },
    launchParams: { cargo: 'excavator', beam: 'spreader', load: 30, L: 6.4, W: 3.0, H: 3.1, cogX: -0.35, slingType: 'chain' }
  },
  {
    id: 'tugboat_hull',
    cargoType: 'boat',
    thumb: 'boat.png',
    diagramId: 'hitch_modes',
    badge: 'Marine Hull · Yacht / Boat',
    title: { vi: 'Tàu Kéo / Vỏ Tàu Thủy (Vessel Hull)', en: 'Tugboat / Marine Vessel Hull' },
    dims: '12.0 × 3.4 × 3.2 m (Thân chữ V, cabin & cột radar)',
    tareMax: '18 t – 60 t (vỏ nhạy cảm lực ép ngang)',
    liftingRule: {
      vi: 'Dùng dầm giằng ngang (Spreader Frame / Basket) mở rộng hơn chiều rộng tàu ≥ 0.4 m để dây vải bản rộng không ép vỡ mạn tàu và tránh cột radar.',
      en: 'Use wide webbing basket slings suspended from spreader bars wider than beam (+0.4 m) to prevent hull crushing and clear radar masts.'
    },
    dunnageRule: {
      vi: 'Đặt sống đáy (keel) trên gối gỗ kê chuyên dụng kèm thanh chống nghiêng 2 bên mạn.',
      en: 'Seat the keel onto timber keel blocks with adjustable side hull stands locked on both port and starboard.'
    },
    launchParams: { cargo: 'boat', beam: 'basket', load: 34, L: 12.0, W: 3.4, H: 3.2, cogX: -0.55, slingType: 'web' }
  },
  {
    id: 'steel_pipe_oog',
    cargoType: 'pipe',
    thumb: 'pipe.png',
    diagramId: 'hitch_modes',
    badge: 'OOG Pipe · Cylindrical',
    title: { vi: 'Ống Thép Siêu Trường (Steel Pipe OOG)', en: 'Large-Diameter Steel Pipe (OOG)' },
    dims: '12.0 × 2.2 × 2.2 m (Đường kính lớn, dễ lăn ngang)',
    tareMax: '10 t – 50 t (sơn phủ chống ăn mòn dễ trầy xước)',
    liftingRule: {
      vi: 'Dùng 2 nhánh cáp vải vòng đôi (Double-Wrap Basket) hoặc kẹp đầu ống chuyên dụng dưới dầm giằng để chống trượt tụt về giữa.',
      en: 'Use double-wrap webbing basket hitches or certified pipe hooks under a spreader beam to eliminate inward slip.'
    },
    dunnageRule: {
      vi: 'Bắt buộc hạ xuống gối kê có nêm gỗ khóa chặt 2 bên chống lăn tự do trước khi tháo dây.',
      en: 'Always land onto chocked timber skids locked on both sides before releasing sling tension.'
    },
    launchParams: { cargo: 'pipe', beam: 'spreader', load: 28, L: 12.0, W: 2.2, H: 2.2, slingType: 'web' }
  },
  {
    id: 'vehicle_cad',
    cargoType: 'car',
    thumb: 'car.png',
    diagramId: 'corner_protector',
    badge: 'Vehicle · 3D CAD 1:1',
    title: { vi: 'Xe Cơ Giới / Xe Bus 3D (Vehicle)', en: 'Commercial Vehicle / Bus (3D CAD)' },
    dims: '9.0 × 2.38 × 2.80 m (Trọng tâm thấp gần trục bánh)',
    tareMax: '8 t – 22 t (thân vỏ & gương chiếu hậu dễ móp gãy)',
    liftingRule: {
      vi: 'Dùng bộ khung cẩu xe chuyên dụng (Wheel-Net / Basket Spreader rộng hơn thân xe) với cáp vải mềm đi ngoài gương chiếu hậu & vè bánh.',
      en: 'Use wide basket spreader bars and soft wheel-net/webbing slings routed strictly clear of mirrors and body panels.'
    },
    dunnageRule: {
      vi: 'Kéo phanh tay, cài số đỗ và chèn nêm cao su ở bánh trước/sau ngay khi chạm sàn.',
      en: 'Engage parking brake and place rubber wheel chocks fore and aft immediately upon touchdown.'
    },
    launchParams: { cargo: 'car', beam: 'basket', load: 10, L: 9.0, W: 2.38, H: 2.80, slingType: 'web' }
  }
]);
