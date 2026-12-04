// @purpose: Dữ liệu học thuật song ngữ VI/EN (Phần B — 8 nhóm Container Đặc biệt: Flat Rack Gập/Cố Định, Platform, ISO Tank, Bulk/Vent, OpenSide & Pallet-Wide: 18 mã ISO)
export const ISO_CARGO_STANDARDS_B = Object.freeze([
  {
    id: 'flat_rack_20_oog',
    isoCode: '22P3',
    isoCodes: ['22P3'],
    thumb: '22P3.png',
    diagramId: 'container_box',
    badge: '20ft Flat Rack Gập · 22P3',
    title: { vi: 'Flat Rack 20ft Gập Vách Quá Khổ (22P3)', en: '20ft Collapsible Flat Rack (22P3)' },
    dims: '6.058 × 2.438 × 2.591 m (Gập vách ~0.400 m · Sàn 0.362 m)',
    tareMax: 'Vỏ ~2.95 t · MGW 34.00 t',
    liftingRule: {
      vi: 'Sàn thép chữ I dày chịu tải tập trung lớn. Khi gập vách chở hàng quá khổ OOG, bắt buộc dùng dầm giằng & cáp đủ dài không để dây tì cắt vào thân hàng.',
      en: 'Heavy I-beam deck carries concentrated loads. When walls are collapsed with OOG cargo, use a spreader and adequate sling drop to clear the load.'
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
    title: { vi: 'Flat Rack 40ft & 45ft Gập Vách (Hàng OOG)', en: '40ft & 45ft Collapsible Flat Rack (OOG)' },
    dims: '12.192 / 13.716 × 2.438 × 2.591–2.896 m (Gập 0.648 m · Sàn 0.620 m)',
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
    id: 'flat_rack_fixed',
    isoCode: '22P1',
    isoCodes: ['22P1', '42P1'],
    thumb: '22P1.png',
    diagramId: 'container_box',
    badge: 'Flat Rack Fixed-End · 22P1 / 42P1',
    title: { vi: 'Flat Rack Vách Đầu Cố Định (22P1 / 42P1)', en: '20ft & 40ft Fixed-End Flat Rack (22P1 / 42P1)' },
    dims: '6.058 / 12.192 × 2.438 × 2.591 m (Vách thép hàn cố định)',
    tareMax: 'Vỏ ~2.74–4.80 t · MGW 34.00–45.00 t',
    liftingRule: {
      vi: 'Hai vách đầu hàn cứng siêu khỏe giúp tăng độ cứng dọc và bảo vệ tải nặng chống trượt về trước/sau. Cẩu qua 4 gù góc trên hoặc ngáng OOG khi hàng quá cao.',
      en: 'Rigid welded end bulkheads provide superior longitudinal restraint. Lift via top corner castings or an OOG over-height frame for tall loads.'
    },
    dunnageRule: {
      vi: 'Giữ khoảng hở tối thiểu 40 cm tới vách đầu nếu dùng ma ní xỏ gù trên; khóa xích chằng buộc vào các khuyên D-ring dọc dầm biên.',
      en: 'Maintain clear shackle room near end walls and anchor tie-down chains to side-rail lashing D-rings.'
    },
    launchParams: { cargo: 'flatrack20fixed', iso: '22P1', beam: 'spreader', load: 24, L: 6.058, W: 2.438, H: 2.591, slingType: 'chain' }
  },
  {
    id: 'platform_all',
    isoCode: '42P0',
    isoCodes: ['29P0', '42P0'],
    thumb: '42P0.png',
    diagramId: 'container_box',
    badge: 'Platform Flatbed · 29P0 / 42P0',
    title: { vi: 'Sàn Phẳng Platform 20ft & 40ft (29P0 / 42P0)', en: '20ft & 40ft Platform Flatbed (29P0 / 42P0)' },
    dims: '6.058 × 2.438 × 0.370 m (29P0) | 12.192 × 2.438 × 0.648 m (42P0)',
    tareMax: 'Vỏ ~2.52–4.20 t · MGW 30.48–45.00 t',
    liftingRule: {
      vi: 'Không có vách đầu nên chở được kiện hàng siêu dài vượt cả 2 đầu; cẩu bằng dầm Spreader kèm cáp dưới đủ cao vượt nóc hàng.',
      en: 'End-wall-free deck allows over-length project cargo; lift with a full-span spreader and sufficient lower sling drop to clear cargo top.'
    },
    dunnageRule: {
      vi: 'Kê gỗ chống trượt và khóa ma ní vào đủ 4 gù góc tiêu chuẩn ISO 1161.',
      en: 'Use anti-slip timber dunnage and shackle cleanly into all four ISO 1161 corner castings.'
    },
    launchParams: { cargo: 'platform', iso: '42P0', beam: 'spreader', load: 28, L: 12.192, W: 2.438, H: 0.648, slingType: 'chain' }
  },
  {
    id: 'iso_tank_all',
    isoCode: '22T6',
    isoCodes: ['22T6', '22T8', '42T6'],
    thumb: '22T6.png',
    diagramId: 'container_box',
    badge: 'ISO Tank · 22T6 / 22T8 (Gas) / 42T6 (40ft)',
    title: { vi: 'Container Bồn Lỏng & Bồn Khí Áp Lực (ISO Tank)', en: '20ft/40ft Liquid & Gas ISO Tank Container' },
    dims: '6.058 / 12.192 × 2.438 × 2.591 m (Thân bồn inox/cách nhiệt Ø 2.35 m)',
    tareMax: 'Vỏ ~3.60–6.50 t · MGW 36.00 t',
    liftingRule: {
      vi: 'Chất lỏng chỉ nạp < 20% hoặc > 80% dung tích để chống sóng lắc (sloshing) gây lật khi treo. Riêng 22T8 bồn khí áp lực tự trọng lớn (6.5 t) cần kiểm tra nhãn IMDG.',
      en: 'Keep liquid fill < 20% or > 80% to prevent free-surface sloshing. High-pressure 22T8 gas tanks carry high tare (6.5 t) and require IMDG checks.'
    },
    dunnageRule: {
      vi: 'Cấm để cáp chạm cụm van đỉnh, cầu thang bảo trì hoặc vỏ bồn inox/cách nhiệt trắng; chỉ móc lực vào khung thép ISO.',
      en: 'Keep slings strictly clear of top manways, walkways, and stainless/insulated barrels; load only the steel ISO frame.'
    },
    launchParams: { cargo: 'isotank', iso: '22T6', beam: 'spreader', load: 28, L: 6.058, W: 2.438, H: 2.591, slingType: 'wire' }
  },
  {
    id: 'bulk_ventilated',
    isoCode: '22B0',
    isoCodes: ['22B0', '22V0'],
    thumb: '22B0.png',
    diagramId: 'container_box',
    badge: 'Bulk & Ventilated · 22B0 / 22V0',
    title: { vi: 'Container Hàng Rời & Thông Gió (22B0 / 22V0)', en: '20ft Dry Bulk & Ventilated Container' },
    dims: '6.058 × 2.438 × 2.591 m (22B0 có 3 cửa nạp nóc · 22V0 có khe thông gió)',
    tareMax: 'Vỏ ~2.40–2.45 t · MGW 30.48 t',
    liftingRule: {
      vi: 'Hàng rời dạng hạt (22B0) có thể dồn dịch trọng tâm khi nghiêng; cẩu thẳng bằng ngáng 20ft và tránh giật phanh ngang.',
      en: 'Granular bulk cargo (22B0) can shift CoG if tilted; lift vertically via 20ft spreader and avoid abrupt slewing.'
    },
    dunnageRule: {
      vi: 'Kiểm tra khóa kín toàn bộ 3 nắp nạp trên nóc (22B0) và không tỳ cáp lên dải khe thông gió dọc biên nóc (22V0).',
      en: 'Confirm all three top loading hatches (22B0) are dogged shut and keep slings clear of upper ventilation ducts (22V0).'
    },
    launchParams: { cargo: 'drybulk', iso: '22B0', beam: 'spreader', load: 24, L: 6.058, W: 2.438, H: 2.591, slingType: 'wire' }
  },
  {
    id: 'double_open_side',
    isoCode: '22G3',
    isoCodes: ['22G2', '22G3', '45G3'],
    thumb: '22G3.png',
    diagramId: 'container_box',
    badge: 'Double Door & Open Side · 22G2 / 22G3 / 45G3',
    title: { vi: 'Container Cửa Hai Đầu & Mở Hông (22G2 / 22G3 / 45G3)', en: 'Double Door Tunnel & Open Side Container' },
    dims: '6.058 / 12.192 × 2.438 × 2.591–2.896 m (Cửa hông gập 4 cánh)',
    tareMax: 'Vỏ ~2.38–5.40 t · MGW 30.48 t',
    liftingRule: {
      vi: 'Container mở hông (22G3/45G3) có hệ bản lề & thanh khóa hông dày; PHẢI đóng khóa kín toàn bộ cánh cửa hông trước khi cẩu để giữ độ cứng khung hộp.',
      en: 'Open Side containers rely on closed, fully dogged side doors for torsional box rigidity. NEVER hoist with side doors unlatched.'
    },
    dunnageRule: {
      vi: 'Tránh để cáp hoặc ma ní cọ vào tay khóa cửa hông nhô +28 mm; cẩu 45G3 bắt buộc dùng ngáng 40ft.',
      en: 'Keep slings clear of +28 mm external side-door locking rods; always lift 45G3 with a 40ft spreader.'
    },
    launchParams: { cargo: 'openside20', iso: '22G3', beam: 'spreader', load: 22, L: 6.058, W: 2.438, H: 2.591, slingType: 'wire' }
  },
  {
    id: 'pallet_wide_pw',
    isoCode: '4EG1',
    isoCodes: ['4EG1', 'LEG1'],
    thumb: '4EG1.png',
    diagramId: 'container_box',
    badge: 'Pallet-Wide 2.5m · 4EG1 / LEG1',
    title: { vi: 'Container Rộng Xếp Pallet Châu Âu (4EG1 / LEG1)', en: '40ft & 45ft HC Pallet-Wide Container (2.5m)' },
    dims: '12.192 / 13.716 × 2.500 × 2.896 m (Phủ bì rộng 2.500 m · Bước gù chuẩn 2.438 m)',
    tareMax: 'Vỏ ~4.25–4.95 t · MGW 34.00 t',
    liftingRule: {
      vi: 'Vách hông phình rộng 2.500 m (xếp song song 2 Euro-pallet 1.2 m) nhưng 4 gù khóa xoắn vẫn giữ chuẩn ISO 2.438 m nên dùng chung ngáng STS 40/45ft.',
      en: 'Outer side walls measure 2.500 m to fit two Euro-pallets abreast, while corner castings stay at standard 2.438 m ISO twistlock pitch.'
    },
    dunnageRule: {
      vi: 'Lưu ý khe hở giữa 2 container kề nhau khi xếp bãi/hầm tàu do bề rộng phủ bì tăng thêm +62 mm so với chuẩn 2.438 m.',
      en: 'Allow extra +62 mm lateral cell clearance during yard stacking or ship stowage compared to standard 2.438 m boxes.'
    },
    launchParams: { cargo: 'palletwide40hc', iso: '4EG1', beam: 'container_spreader', load: 28, L: 12.192, W: 2.500, H: 2.896 }
  }
]);
