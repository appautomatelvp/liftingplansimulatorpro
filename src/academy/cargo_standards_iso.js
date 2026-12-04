// @purpose: Dữ liệu học thuật song ngữ VI/EN cho 9 nhóm Container ISO chuẩn (đủ 17 mã ISO / 23 mẫu .glb) kèm ảnh tĩnh 3/4 và nút mở xoay 3D
export const ISO_CARGO_STANDARDS = Object.freeze([
  {
    id: 'iso_20ft_dc',
    isoCode: '22G1',
    isoCodes: ['22G1', '25G1'],
    thumb: '22G1.png',
    diagramId: 'container_box',
    badge: '20ft Dry / HC · 22G1 / 25G1',
    title: { vi: 'Container Khô 20ft & 20ft Cao (HC)', en: '20ft Dry Standard & High Cube Container' },
    dims: '6.058 × 2.438 × 2.591 m (25G1 cao 2.896 m)',
    tareMax: 'Vỏ ~2.25–2.38 t · MGW 30.48 t',
    liftingRule: {
      vi: 'Cẩu bằng ngáng khóa xoắn 4 gù trên hoặc dầm ngáng thả cáp thẳng đứng. Nếu móc 4 nhánh trực tiếp vào gù trên, góc cáp phải ≥ 60° để tránh ép móp khung nóc.',
      en: 'Lift via top twistlock spreader or spreader beam with vertical drops. Avoid shallow direct sling angles that induce inward roof compression.'
    },
    dunnageRule: {
      vi: 'Chỉ kê đặt trên 4 gù góc dưới hoặc 2 dầm biên dọc; không kê điểm tập trung vào giữa sàn gỗ mỏng.',
      en: 'Support strictly on the four bottom corner castings or longitudinal side rails; avoid point loads on floor cross-members.'
    },
    launchParams: { cargo: 'container', iso: '22G1', beam: 'spreader', load: 18, L: 6.058, W: 2.438, H: 2.591, slingType: 'wire' }
  },
  {
    id: 'iso_40ft_dc',
    isoCode: '42G1',
    isoCodes: ['42G1'],
    thumb: '42G1.png',
    diagramId: 'container_box',
    badge: '40ft Dry Standard · 42G1',
    title: { vi: 'Container Khô 40ft Tiêu Chuẩn (42G1)', en: '40ft Dry Standard Container (42G1)' },
    dims: '12.192 × 2.438 × 2.591 m (Lọt lòng 12.032 × 2.352 × 2.393 m)',
    tareMax: 'Vỏ ~3.75 t · MGW 30.48 t',
    liftingRule: {
      vi: 'TUYỆT ĐỐI KHÔNG móc cáp 4 nhánh chéo trực tiếp vào 1 móc cẩu cho container 40ft vì lực ép ngang làm gãy nóc. Bắt buộc dùng Ngáng 40ft hoặc Dầm Spreader 12 m.',
      en: 'NEVER lift a 40ft container with angled direct slings to one hook—horizontal compression buckles the roof. Always use a 40ft spreader.'
    },
    dunnageRule: {
      vi: 'Đặt 4 gù góc dưới đồng phẳng trên bãi cứng hoặc rơ-moóc; kiểm tra lệch trọng tâm dọc chiều dài L trước khi nâng.',
      en: 'Seat all four bottom corner castings on a level plane and verify longitudinal CoG balance before hoisting.'
    },
    launchParams: { cargo: 'iso40', iso: '42G1', beam: 'container_spreader', load: 26, L: 12.192, W: 2.438, H: 2.591 }
  },
  {
    id: 'iso_40ft_hc',
    isoCode: '45G1',
    isoCodes: ['45G1', 'L5G1'],
    thumb: '45G1.png',
    diagramId: 'container_box',
    badge: '40ft / 45ft High Cube · 45G1 / L5G1',
    title: { vi: 'Container Cao 40ft HC & 45ft HC', en: '40ft & 45ft High Cube Dry Container' },
    dims: '12.192 / 13.716 × 2.438 × 2.896 m (L5G1 có 2 cặp gù 40ft & 45ft)',
    tareMax: 'Vỏ ~3.92–4.80 t · MGW 30.48–32.50 t',
    liftingRule: {
      vi: 'Cẩu thẳng đứng bằng ngáng khóa xoắn 40ft/45ft. Riêng L5G1 (45ft) hỗ trợ chốt khóa ở cả bước gù 40ft (11.985 m) lẫn 45ft (13.509 m).',
      en: 'Lift vertically via 40ft/45ft twistlock spreader. L5G1 (45ft) supports both 40ft (11.985 m) and 45ft (13.509 m) corner casting spans.'
    },
    dunnageRule: {
      vi: 'Chú ý chiều cao phủ bì 2.896 m khi tính khoảng sáng dưới móc (Headroom) và vạch cảnh báo cao độ trên góc container.',
      en: 'Account for 2.896 m height in headroom calculations and inspect high-cube corner markings.'
    },
    launchParams: { cargo: 'iso40hc', iso: '45G1', beam: 'container_spreader', load: 28, L: 12.192, W: 2.438, H: 2.896 }
  },
  {
    id: 'flat_rack_20_oog',
    isoCode: '22P3',
    isoCodes: ['22P3'],
    thumb: '22P3.png',
    diagramId: 'container_box',
    badge: '20ft Flat Rack · 22P3 (Dựng / Gập vách)',
    title: { vi: 'Container Flat Rack 20ft Quá Khổ (22P3)', en: '20ft Collapsible Flat Rack (22P3)' },
    dims: '6.058 × 2.438 × 2.591 m (Gập vách 0.648 m · Sàn 0.612 m)',
    tareMax: 'Vỏ ~2.95 t · MGW 34.00 t',
    liftingRule: {
      vi: 'Sàn thép chữ I siêu dày chịu tải tập trung. Khi gập vách chở hàng quá khổ OOG, bắt buộc dùng dầm giằng & cáp đủ dài không để dây tì cắt vào thân hàng.',
      en: 'Heavy I-beam floor carries concentrated loads. When walls are collapsed with OOG cargo, use a spreader and adequate sling drop to clear the load.'
    },
    dunnageRule: {
      vi: 'Chằng buộc đủ sức kháng trượt hai phương và đặt đà gỗ ngang đúng vị trí dầm chịu lực sàn.',
      en: 'Secure lashing restraint in both axes and place timber dunnage over floor cross-members.'
    },
    launchParams: { cargo: 'flatrack20', iso: '22P3', beam: 'spreader', load: 22, L: 6.058, W: 2.438, H: 2.591, slingType: 'chain' }
  },
  {
    id: 'flat_rack_oog',
    isoCode: '42P3',
    isoCodes: ['42P3', '45P3', 'L5P3'],
    thumb: '42P3.png',
    diagramId: 'container_box',
    badge: '40ft / 45ft Flat Rack · 42P3 / 45P3 / L5P3',
    title: { vi: 'Container Flat Rack 40ft & 45ft (Hàng OOG)', en: '40ft & 45ft Flat Rack (Out-of-Gauge)' },
    dims: '12.192 / 13.716 × 2.438 × 2.591–2.896 m (Gập 0.648 m)',
    tareMax: 'Vỏ ~5.00–5.95 t · MGW 45.00–52.50 t',
    liftingRule: {
      vi: 'Dùng dầm giằng Spreader hoặc ngáng quá khổ OOG để cáp thả đứng ngoài biên kiện hàng, tuyệt đối không để dây cáp hay thân dầm chạm/tì lên kiện OOG.',
      en: 'Use an OOG over-height frame or full-span spreader so slings and beams maintain positive clearance outside the cargo envelope.'
    },
    dunnageRule: {
      vi: 'Kiểm tra hệ chằng buộc (lashing straps/chains) đạt đủ ma sát chống trượt trước khi nhấc thử; đặt đà gỗ dưới chân máy đúng dầm ngang sàn.',
      en: 'Verify lashing restraint against sliding before trial lift; align timber dunnage over floor cross-beams.'
    },
    launchParams: { cargo: 'flatrack', iso: '42P3', beam: 'spreader', load: 24, L: 12.192, W: 2.438, H: 2.591, slingType: 'chain' }
  },
  {
    id: 'platform_40',
    isoCode: '42P0',
    isoCodes: ['42P0'],
    thumb: '42P0.png',
    diagramId: 'container_box',
    badge: '40ft Platform · 42P0',
    title: { vi: 'Sàn Phẳng Platform 40ft Không Vách (42P0)', en: '40ft Platform Flatbed Container (42P0)' },
    dims: '12.192 × 2.438 × 0.648 m (Mặt sàn chịu tải 0.631 m)',
    tareMax: 'Vỏ ~4.20 t · MGW 45.00 t',
    liftingRule: {
      vi: 'Không có vách đầu nên có thể chở kiện hàng siêu dài vượt cả 2 đầu; cẩu bằng dầm Spreader 12 m kèm cáp dưới đủ cao vượt nóc hàng.',
      en: 'End-wall-free deck allows over-length project cargo; lift with a 12 m spreader and sufficient lower sling drop to clear cargo top.'
    },
    dunnageRule: {
      vi: 'Kê gỗ chống trượt và khóa ma ní vào đủ 4 gù góc dưới tiêu chuẩn ISO 1161.',
      en: 'Use anti-slip timber dunnage and shackle cleanly into all four ISO 1161 bottom corner castings.'
    },
    launchParams: { cargo: 'platform', iso: '42P0', beam: 'spreader', load: 28, L: 12.192, W: 2.438, H: 0.648, slingType: 'chain' }
  },
  {
    id: 'open_top',
    isoCode: '22U1',
    isoCodes: ['22U1', '42U1', '45U1'],
    thumb: '22U1.png',
    diagramId: 'container_box',
    badge: 'Open Top · 22U1 / 42U1 / 45U1 (Phủ / Mở bạt)',
    title: { vi: 'Container Mở Nóc Open Top 20ft & 40ft', en: '20ft & 40ft Open Top Container' },
    dims: '6.058 / 12.192 × 2.438 × 2.591–2.896 m (Bạt PVC tháo rời)',
    tareMax: 'Vỏ ~2.35–4.20 t · MGW 30.48–32.50 t',
    liftingRule: {
      vi: 'Không có mái thép cứng nên độ cứng chống ép ngang yếu hơn container khô. Luôn cẩu thẳng đứng bằng ngáng khóa xoắn hoặc dầm Spreader.',
      en: 'Lacks a rigid steel roof, lowering transverse stiffness. Always lift vertically via twistlock spreader or spreader beam.'
    },
    dunnageRule: {
      vi: 'Tháo bạt & thanh kèo nóc (Roof Bows) khi cẩu hàng từ trên xuống; phủ bạt động ôm kín nếu hàng nhô cao quá nóc.',
      en: 'Remove tarpaulin and roof bows for top-down loading; fit over-height tarpaulin cleanly when cargo protrudes above roof rails.'
    },
    launchParams: { cargo: 'opentop', iso: '22U1', beam: 'spreader', load: 20, L: 6.058, W: 2.438, H: 2.591, slingType: 'wire' }
  },
  {
    id: 'reefer_40',
    isoCode: '45R1',
    isoCodes: ['22R1', '42R1', '45R1'],
    thumb: '45R1.png',
    diagramId: 'container_box',
    badge: 'Reefer · 22R1 / 42R1 / 45R1 (20ft & 40ft)',
    title: { vi: 'Container Lạnh 20ft & 40ft (Reefer)', en: '20ft & 40ft Refrigerated Container (Reefer)' },
    dims: '6.058 / 12.192 × 2.438 × 2.591–2.896 m (Vỏ trắng phản nhiệt)',
    tareMax: 'Vỏ ~3.05–4.80 t · Lệch CoG về phía đầu cụm máy lạnh',
    liftingRule: {
      vi: 'Container lạnh có trọng tâm lệch về đầu máy nén làm lạnh (+0.25–0.35 m) và vỏ sơn trắng phản xạ nhiệt. Luôn ngắt nguồn điện lạnh và cẩu thẳng đứng qua ngáng.',
      en: 'Reefers have CoG shifted toward the refrigeration end and reflective white cladding. Disconnect power and lift vertically via spreader.'
    },
    dunnageRule: {
      vi: 'Tuyệt đối không để cáp cọ vào giàn nóng máy lạnh hoặc cửa thông gió đầu máy.',
      en: 'Keep all slings and shackles strictly clear of refrigeration condenser coils and louver panels.'
    },
    launchParams: { cargo: 'reefer', iso: '45R1', beam: 'container_spreader', load: 26, L: 12.192, W: 2.438, H: 2.896, cogX: -0.35 }
  },
  {
    id: 'iso_tank_20',
    isoCode: '22T6',
    isoCodes: ['22T6'],
    thumb: '22T6.png',
    diagramId: 'container_box',
    badge: 'ISO Tank · 22T6',
    title: { vi: 'Container Bồn Khung 20ft (ISO Tank 22T6)', en: '20ft ISO Tank Container (22T6)' },
    dims: '6.058 × 2.438 × 2.591 m (Thân bồn inox Ø 2.35 m)',
    tareMax: 'Vỏ ~3.60 t · MGW 36.00 t',
    liftingRule: {
      vi: 'Chất lỏng bên trong chỉ được nạp < 20% hoặc > 80% dung tích để tránh hiệu ứng sóng lắc (free-surface sloshing) gây lật khi treo trên cao.',
      en: 'Liquid fill must stay < 20% or > 80% capacity to prevent hazardous free-surface sloshing during crane hoist.'
    },
    dunnageRule: {
      vi: 'Cấm để cáp chạm cụm van đỉnh/van xả đáy hoặc khung cầu thang bảo trì trên thân bồn inox.',
      en: 'Keep slings clear of top manways, discharge valves, and stainless tank shell insulation.'
    },
    launchParams: { cargo: 'isotank', iso: '22T6', beam: 'spreader', load: 28, L: 6.058, W: 2.438, H: 2.591, slingType: 'wire' }
  }
]);
