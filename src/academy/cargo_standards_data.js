// @purpose: Dữ liệu học thuật 2D song ngữ VI/EN cho 8 nhóm Quy chuẩn Container & Hàng Siêu trường Siêu trọng (kích thước, gù góc, đà kê & mở 3D)

export const CARGO_STANDARDS_ITEMS = Object.freeze([
  {
    id: 'iso_20ft_dc',
    isoCode: '22G1',
    isoCodes: ['22G1', '25G1'],
    diagramId: 'container_box',
    badge: '20ft Dry / HC · 22G1 / 25G1',
    title: { vi: 'Container Khô 20ft Tiêu Chuẩn', en: '20ft Standard Dry Container' },
    dims: '6.058 × 2.438 × 2.591 m (Lọt lòng ~5.89 × 2.35 × 2.39 m)',
    tareMax: 'Vỏ ~2.2 t · Tổng tối đa (MGW) ~30.48 t',
    liftingRule: {
      vi: 'Cẩu bằng ngáng khóa xoắn 4 gù trên hoặc chùm cáp 4 nhánh qua dầm ngáng. Nếu móc trực tiếp vào 4 gù trên không dùng dầm, góc cáp ngang bắt buộc ≥ 60° (hoặc móc 4 gù dưới kèm dầm giằng chống ép móp vách).',
      en: 'Lift via top twistlock spreader or spreader beam with vertical drops. Direct top-corner lifting without a spreader induces inward roof compression—keep sling angles steep or use bottom-lifting spreaders.'
    },
    dunnageRule: {
      vi: 'Chỉ kê đặt trên 4 gù góc dưới hoặc 2 dầm đáy dọc; không kê điểm tập trung vào giữa sàn gỗ mỏng.',
      en: 'Support on the four bottom corner castings or longitudinal side rails; avoid concentrated point loads on floor cross-members.'
    },
    launchParams: { cargo: 'container', beam: 'spreader', load: 18, L: 6.06, W: 2.44, H: 2.59, slingType: 'wire' }
  },
  {
    id: 'iso_40ft_hc',
    isoCode: '45G1',
    isoCodes: ['42G1', '45G1', 'L5G1'],
    diagramId: 'container_box',
    badge: '40ft / 45ft HC · 42G1 / 45G1 / L5G1',
    title: { vi: 'Container 40ft & 40ft Cao (High Cube)', en: '40ft Dry & 40ft High Cube Container' },
    dims: '12.192 × 2.438 × 2.591 m (HC cao 2.896 m)',
    tareMax: 'Vỏ ~3.8–4.0 t · Tổng tối đa (MGW) ~30.48–32.5 t',
    liftingRule: {
      vi: 'TUYỆT ĐỐI KHÔNG móc cáp 4 nhánh chéo trực tiếp lên móc cẩu cho container 40ft (lực ép ngang làm gãy sụp nóc). Bắt buộc dùng Ngáng khóa xoắn 40ft hoặc Dầm Spreader 12m thả cáp thẳng đứng.',
      en: 'NEVER lift a 40ft container using angled direct slings to a single hook—horizontal compression will buckle the roof. Always use a 40ft twistlock spreader or full-length spreader beam.'
    },
    dunnageRule: {
      vi: 'Khi hạ trên bãi mềm hoặc rơ-moóc, đảm bảo 4 gù góc đồng phẳng; kiểm tra chênh lệch tải trọng hai đầu (lệch CoG theo chiều dài L).',
      en: 'Ensure all four corner castings sit on a level plane; verify longitudinal CoG balance before hoisting.'
    },
    launchParams: { cargo: 'iso40', beam: 'container_spreader', load: 28, L: 12.19, W: 2.44, H: 2.59 }
  },
  {
    id: 'flat_rack_oog',
    isoCode: '42P3',
    isoCodes: ['22P3', '42P3', '45P3', 'L5P3', '42P0'],
    diagramId: 'container_box',
    badge: 'Flat Rack / Platform · 22P3–L5P3 / 42P0',
    title: { vi: 'Container Flat Rack 20ft / 40ft (Hàng Quá Khổ OOG)', en: '20ft / 40ft Flat Rack (Out-of-Gauge Cargo)' },
    dims: '6.058 hoặc 12.192 × 2.438 m · Cao tùy hàng OOG',
    tareMax: 'Vỏ 40ft ~5.0–5.5 t · MGW ~45.0 t',
    liftingRule: {
      vi: 'Sàn thép chữ I siêu dày chịu tải tập trung lớn. Khi hàng nhô cao hoặc nhô rộng (Over-Height / Over-Width), bắt buộc dùng dầm giằng Spreader + cáp đủ dài tránh dây tì cắt vào thân hàng.',
      en: 'Heavy I-beam floor takes concentrated machinery loads. For Over-Height/Over-Width cargo, use an over-height spreader or modular spreader beam so slings clear the cargo envelope.'
    },
    dunnageRule: {
      vi: 'Kiểm tra hệ chằng buộc (lashing straps/chains) đạt đủ ma sát chống trượt trước khi nhấc thử; đặt đà gỗ dưới chân máy đúng vị trí dầm ngang sàn.',
      en: 'Verify lashing restraint against sliding before trial lift; align timber dunnage over the floor cross-beams.'
    },
    launchParams: { cargo: 'flatrack', beam: 'spreader', load: 24, L: 12.19, W: 2.44, H: 2.59, slingType: 'chain' }
  },
  {
    id: 'open_top',
    isoCode: '22U1',
    isoCodes: ['22U1', '42U1', '45U1'],
    diagramId: 'container_box',
    badge: 'Open Top · 22U1 / 42U1 / 45U1',
    title: { vi: 'Container Mở Nóc (Open Top)', en: 'Open Top Container' },
    dims: '6.058 / 12.192 × 2.438 × 2.591 m (bạt mui tháo rời)',
    tareMax: 'Vỏ ~2.3–4.1 t · MGW ~30.48 t',
    liftingRule: {
      vi: 'Do không có mái thép cứng nên độ cứng chống ép ngang yếu hơn container khô. Luôn lắp đủ thanh xà ngang (Roof Bows) nếu có thể và cẩu bằng ngáng khóa xoắn hoặc dầm giằng thẳng đứng.',
      en: 'Lacks a rigid steel roof, reducing transverse buckling stiffness. Lift vertically via spreader frame or spreader beam to avoid inward wall collapse.'
    },
    dunnageRule: {
      vi: 'Tháo bạt và kiểm tra khoảng hở cáp đi qua lòng thùng khi cẩu hàng trực tiếp từ trên xuống.',
      en: 'Remove tarpaulin and verify sling clearance inside the tub when hoisting cargo top-down.'
    },
    launchParams: { cargo: 'opentop', beam: 'spreader', load: 20, L: 6.06, W: 2.44, H: 2.59, slingType: 'wire' }
  },
  {
    id: 'reefer_tank',
    isoCode: '45R1',
    isoCodes: ['22R1', '42R1', '45R1', '22T6'],
    diagramId: 'container_box',
    badge: 'Reefer / ISO Tank · 22R1 / 42R1 / 45R1 / 22T6',
    title: { vi: 'Container Lạnh (Reefer) & Bồn Khung (ISO Tank)', en: 'Refrigerated (Reefer) & ISO Tank Container' },
    dims: '6.058 / 12.192 × 2.438 × 2.591–2.896 m',
    tareMax: 'Reefer nặng đầu cụm máy lạnh (+0.5–0.8 t lệch CoG)',
    liftingRule: {
      vi: 'Reefer có trọng tâm lệch về phía đầu máy làm lạnh; ISO Tank chứa chất lỏng (chỉ được chở < 20% hoặc > 80% dung tích) để tránh sóng lắc (free-surface sloshing) gây lật khi treo.',
      en: 'Reefers have CoG shifted toward the refrigeration end; ISO Tanks must follow liquid fill rules (< 20% or > 80%) to prevent dangerous free-surface sloshing.'
    },
    dunnageRule: {
      vi: 'Tuyệt đối không để cáp cọ vào giàn nóng máy lạnh hoặc cụm van đáy/van đỉnh của ISO Tank.',
      en: 'Keep all slings and hardware clear of refrigeration coils and tank top/bottom valve manifolds.'
    },
    launchParams: { cargo: 'reefer', beam: 'spreader', load: 22, L: 12.19, W: 2.44, H: 2.89, cogX: -0.35 }
  },
  {
    id: 'transformer_heavy',
    diagramId: 'cog_4pt',
    badge: 'Project Cargo · Heavy',
    title: { vi: 'Máy Biến Áp Công Suất Lớn (Power Transformer)', en: 'Heavy Power Transformer (Eccentric CoG)' },
    dims: 'Thường 5–9 m × 2.8–4.0 m × 3.2–4.5 m',
    tareMax: '40 t – 250+ t (rất dễ lệch trọng tâm do sứ & két dầu phụ)',
    liftingRule: {
      vi: 'Luôn dùng khung giằng H-Frame hoặc 2 tầng Spreader để dây cáp không chạm sứ cách điện và cánh tản nhiệt. Khi dùng 4 nhánh cứng, phải tính chia tải đường chéo 75/25 và dùng tăng đơ/pa-lăng cân bằng CoG.',
      en: 'Use an H-frame or multi-tier spreader to clear fragile bushings and cooling fins. Account for 4-point statically indeterminate load splits and trim eccentric CoG before lift-off.'
    },
    dunnageRule: {
      vi: 'Tính áp lực đè sàn dưới dầm trượt/đà gỗ cứng (kPa) so với sức chịu tải mặt cầu cảng hoặc sàn rơ-moóc.',
      en: 'Verify bearing pressure (kPa) under timber cribbing/skid beams against quay deck or trailer capacity.'
    },
    launchParams: { cargo: 'transformer', beam: 'frame', load: 65, L: 6.8, W: 3.2, H: 3.8, cogX: 0.35, slingType: 'wire' }
  },
  {
    id: 'pressure_vessel_pipe',
    diagramId: 'hitch_modes',
    badge: 'Oil & Gas · Cylindrical',
    title: { vi: 'Bồn Áp Lực & Ống Thép Siêu Trường', en: 'Pressure Vessels & Large-Diameter Pipes' },
    dims: 'Dài 8–24 m · Đường kính 1.5–4.5 m',
    tareMax: '15 t – 120 t (dễ lăn ngang khi chạm đất)',
    liftingRule: {
      vi: 'Bồn có tai nâng (Trunnion/Padeye) thì dùng cáp thép qua dầm giằng; ống trơn bọc sơn dùng 2 nhánh cáp vải kiểu Basket Hitch kết hợp dầm giằng chống trượt tụt vào giữa.',
      en: 'Rig padeyes/trunnions via spreader beams; for bare coated pipes, use double-wrap basket webbing slings under a spreader beam to prevent inward slip.'
    },
    dunnageRule: {
      vi: 'Bắt buộc đặt trên gối chữ V (Pipe Cradles) có nêm chèn hai bên chống lăn tự do ngay trước khi nhả cáp.',
      en: 'Always land onto V-cradles with wheel/chock wedges locked on both sides before slacking slings.'
    },
    launchParams: { cargo: 'vessel', beam: 'spreader', load: 42, L: 10.5, W: 3.0, H: 3.0, slingType: 'wire' }
  },
  {
    id: 'wooden_machinery_crate',
    diagramId: 'corner_protector',
    badge: 'Export Packaging · OOG',
    title: { vi: 'Kiện Gỗ Máy Móc Xuất Khẩu (Wooden Crate)', en: 'Export Wooden Machinery Crate' },
    dims: '3–10 m × 1.8–3.2 m × 1.8–3.5 m',
    tareMax: '5 t – 35 t (thành gỗ rỗng, chỉ chịu lực tại vị trí ký hiệu Sling Here)',
    liftingRule: {
      vi: 'Bắt buộc luồn cáp đúng vị trí ký hiệu "Sling Here" có xương gỗ dày bên dưới, dùng dầm ngáng thả cáp thẳng đứng kèm miếng lót góc chống bóp vỡ vách gỗ.',
      en: 'Place slings strictly at marked "Sling Here" reinforced skids, use a spreader beam for vertical drops, and fit corner protectors to prevent side-wall crushing.'
    },
    dunnageRule: {
      vi: 'Kiểm tra dấu ký hiệu CoG in ngoài thùng; nếu không rõ, luôn nhấc thử 10–15 cm (Trial Lift) kiểm tra độ nghiêng trước khi nâng cao.',
      en: 'Verify stenciled CoG marks; always perform a 10–15 cm trial lift to verify level trim before hoisting clear.'
    },
    launchParams: { cargo: 'crate', beam: 'spreader', load: 12, L: 5.2, W: 2.3, H: 2.4, slingType: 'web' }
  }
]);
