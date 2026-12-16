// @purpose: Dữ liệu học thuật song ngữ VI/EN (Phần A — 7 nhóm Container Khô, Offshore 10ft, Lạnh, Mở Nóc, Half-Height & Hard-Top: 17 mã ISO)
export const ISO_CARGO_STANDARDS_A = Object.freeze([
  {
    id: 'iso_10ft_offshore',
    isoCode: '12G1',
    isoCodes: ['12G1'],
    thumb: '12G1.png',
    diagramId: 'container_box',
    badge: '10ft Offshore Dry · 12G1',
    title: { vi: 'Container 10ft Khô Offshore (12G1)', en: '10ft Offshore Dry Container (12G1)' },
    dims: '2.991 × 2.438 × 2.591 m (Bước gù ISO 2.787 × 2.259 m)',
    tareMax: 'Vỏ ~1.35 t · MGW 15.00 t · Tải hàng 13.65 t',
    liftingRule: {
      vi: 'Kích thước ngắn gọn chuyên dụng cho giàn khoan ngoài khơi (theo kích thước ISO 668). Cẩu bằng chùm cáp 4 nhánh có góc nghiêng β ≤ 30° hoặc ngáng ngắn.',
      en: 'Compact unit suited for offshore rigs and tight decks. Lift with certified 4-leg bridle (angle β ≤ 30°) or dedicated short spreader.'
    },
    dunnageRule: {
      vi: 'Đặt thăng bằng trên 4 gù góc dưới; kiểm tra khóa cửa và phân bố tải thiết bị đều tâm trước khi nâng khỏi boong tàu.',
      en: 'Seat level on all four bottom corner castings and verify balanced internal equipment CoG prior to offshore lift.'
    },
    launchParams: { cargo: 'container10', iso: '12G1', beam: 'none', load: 10, L: 2.991, W: 2.438, H: 2.591, slingType: 'wire' }
  },
  {
    id: 'iso_20ft_dc',
    isoCode: '22G1',
    isoCodes: ['22G1', '25G1'],
    thumb: '22G1.png',
    diagramId: 'container_box',
    badge: '20ft Dry / HC · 22G1 / 25G1',
    title: { vi: 'Container Khô 20ft & 20ft Cao (22G1 / 25G1)', en: '20ft Dry Standard & High Cube (22G1 / 25G1)' },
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
    isoCodes: ['42G1', '45G1', 'L5G1'],
    thumb: '42G1.png',
    diagramId: 'container_box',
    badge: '40ft / 45ft Dry & HC · 42G1 / 45G1 / L5G1',
    title: { vi: 'Container Khô 40ft, 40ft HC & 45ft HC', en: '40ft, 40ft HC & 45ft HC Dry Container' },
    dims: '12.192 / 13.716 × 2.438 × 2.591–2.896 m (L5G1 16 gù 40+45ft)',
    tareMax: 'Vỏ ~3.75–4.80 t · MGW 30.48–32.50 t',
    liftingRule: {
      vi: 'TUYỆT ĐỐI KHÔNG móc cáp 4 nhánh chéo trực tiếp vào 1 móc cẩu cho container 40/45ft. Bắt buộc dùng Ngáng khóa xoắn 40/45ft hoặc Dầm Spreader 12–13.5 m.',
      en: 'NEVER lift a 40/45ft container with angled direct slings to one hook. Always use a 40/45ft twistlock spreader or full-span spreader beam.'
    },
    dunnageRule: {
      vi: 'Đặt 4 gù góc dưới đồng phẳng; riêng L5G1 (45ft) hỗ trợ cả bước gù 40ft (11.985 m) lẫn 45ft (13.509 m).',
      en: 'Seat all four bottom corner castings level; L5G1 (45ft) accepts both 40ft (11.985 m) and 45ft (13.509 m) spreader spans.'
    },
    launchParams: { cargo: 'iso40', iso: '42G1', beam: 'container_spreader', load: 26, L: 12.192, W: 2.438, H: 2.591 }
  },
  {
    id: 'reefer_all',
    isoCode: '45R1',
    isoCodes: ['22R1', '42R1', '45R1', 'L5R1'],
    thumb: '45R1.png',
    diagramId: 'container_box',
    badge: 'Reefer · 22R1 / 42R1 / 45R1 / L5R1',
    title: { vi: 'Container Lạnh 20ft, 40ft & 45ft (Reefer)', en: '20ft, 40ft & 45ft Refrigerated Container' },
    dims: '6.058 / 12.192 / 13.716 × 2.438 × 2.591–2.896 m (Vỏ trắng phản nhiệt)',
    tareMax: 'Vỏ ~3.05–5.40 t · MGW 30.48–34.00 t · Lệch CoG đầu máy',
    liftingRule: {
      vi: 'Container lạnh có trọng tâm lệch về đầu cụm máy nén (+0.25–0.35 m) và vỏ sơn trắng phản xạ nhiệt. Ngắt nguồn điện lạnh và cẩu thẳng đứng qua ngáng.',
      en: 'Reefers have CoG shifted toward the refrigeration unit and reflective white cladding. Disconnect power and lift vertically via spreader.'
    },
    dunnageRule: {
      vi: 'Tuyệt đối không để dây cáp hay ma ní chạm giàn nóng máy lạnh hoặc cửa thông gió đầu máy.',
      en: 'Keep all slings and shackles strictly clear of condenser coils and front machinery louvers.'
    },
    launchParams: { cargo: 'reefer', iso: '45R1', beam: 'container_spreader', load: 26, L: 12.192, W: 2.438, H: 2.896, cogX: -0.35 }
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
    id: 'half_height_28u1',
    isoCode: '28U1',
    isoCodes: ['28U1'],
    thumb: '28U1.png',
    diagramId: 'container_box',
    badge: 'Half-Height OT · 28U1 (4\'3" Phủ / Mở bạt)',
    title: { vi: 'Container Thấp Nửa Chiều Cao Half-Height (28U1)', en: '20ft Half-Height Open Top Container (28U1)' },
    dims: '6.058 × 2.438 × 1.295 m (Cao 4\'3" · Lọt lòng 5.898 × 2.352 × 1.050 m)',
    tareMax: 'Vỏ ~2.15 t · MGW 30.48 t · Tải trọng riêng cực lớn',
    liftingRule: {
      vi: 'Chuyên chở quặng, phôi thép, ống khoan mật độ nặng nên trọng tâm thấp và tổng tải chạm ngưỡng 30.48 t. Cẩu bằng dầm Spreader và kiểm tra bạt phủ OOG.',
      en: 'Carries dense ores, steel billets, and drill pipes with low CoG up to 30.48 t MGW. Lift via spreader and check over-height tarpaulin clearance.'
    },
    dunnageRule: {
      vi: 'Phân bố đều tải nặng dọc hai dầm biên; tránh dồn toàn bộ phôi thép vào một đầu gây nghiêng mạnh khi nhấc.',
      en: 'Distribute dense cargo evenly along both side rails to avoid severe longitudinal tilt on lift-off.'
    },
    launchParams: { cargo: 'halfheight', iso: '28U1', beam: 'spreader', load: 24, L: 6.058, W: 2.438, H: 1.295, slingType: 'chain' }
  },
  {
    id: 'hard_top_u6',
    isoCode: '22U6',
    isoCodes: ['22U6', '42U6', '45U6'],
    thumb: '22U6.png',
    diagramId: 'container_box',
    badge: 'Hard-Top · 22U6 / 42U6 / 45U6 (Đóng / Mở nắp)',
    title: { vi: 'Container Nắp Thép Rời Hard-Top (22U6 / 42U6 / 45U6)', en: '20ft & 40ft Hard-Top Removable Steel Roof' },
    dims: '6.058 / 12.192 × 2.438 × 2.591–2.896 m (Nắp thép có lỗ xe nâng)',
    tareMax: 'Vỏ ~2.70–4.95 t · MGW 30.48 t',
    liftingRule: {
      vi: 'Khi đóng nắp thép kín (ClosedRoof), cẩu như container khô; khi tháo nắp thép (OpenRoof) chở máy cao quá khổ, bắt buộc dùng dầm giằng Spreader thả cáp đứng.',
      en: 'With steel roof closed, lift as a dry container; with roof removed for over-height machinery, use a full-span spreader with vertical drops.'
    },
    dunnageRule: {
      vi: 'Tháo khóa chốt nắp nóc hoàn toàn trước khi nhấc nắp bằng xe nâng; kê chằng thiết bị cao chống xô ngang vào thành vách.',
      en: 'Release all roof locking pins before lifting the steel lid by forklift; lash tall cargo firmly against lateral wall impact.'
    },
    launchParams: { cargo: 'hardtop20', iso: '22U6', beam: 'spreader', load: 22, L: 6.058, W: 2.438, H: 2.591, slingType: 'wire' }
  }
]);
