// @purpose: Hồ sơ mô tả kỹ thuật song ngữ VI/EN (thiết kế, mục đích chuẩn, đặc điểm đặc biệt & dải chỉnh L×W×H/Weight) cho 8 khối Hàng Dự Án 3D
export const PROJECT_CARGO_PROFILES = Object.freeze({
  crate: {
    id: 'crate',
    badge: 'Project Cargo · Heavy Lift Crate',
    title: { vi: 'Kiện Hàng Siêu Trường Siêu Trọng (Heavy Lift / OOG)', en: 'Heavy Lift / Out-of-Gauge Machinery Crate' },
    defaultDims: { L: 4.5, W: 2.8, H: 2.6, weight: 20 },
    minMax: { L: [1.5, 16], W: [1.0, 6.0], H: [1.0, 6.0], weight: [1, 180] },
    beamDefault: 'spreader',
    slingDefault: 'wire',
    overview: {
      vi: 'Kiện máy công nghiệp đóng khung dầm thép chữ I gia cường kết hợp thùng gỗ bảo vệ và đế trượt skid chịu tải phân bố.',
      en: 'Reinforced industrial machinery crate built on heavy steel I-beam skids with protective timber cladding and corner steel bracing.'
    },
    purpose: {
      vi: 'Đóng gói và vận chuyển dây chuyền sản xuất, cụm máy nén khí, tủ điện công nghiệp và mô-đun cơ khí ngoài kích thước container chuẩn.',
      en: 'Packaging and shipping production lines, compressors, industrial switchgear, and mechanical modules exceeding standard container gauges.'
    },
    specialFeatures: {
      vi: 'Cho phép tùy chỉnh tự do kích thước L×W×H và tải trọng theo bản vẽ thực tế; luôn kiểm tra điểm neo tai cẩu trên khung skid và góc cáp ≥ 60°.',
      en: 'Supports custom L×W×H and mass per project drawings; verify lug placement on the steel skid frame and maintain sling angle ≥ 60°.'
    }
  },
  transformer: {
    id: 'transformer',
    badge: 'Power & Energy · Transformer',
    title: { vi: 'Máy Biến Áp Công Suất Lớn (Power Transformer)', en: 'High-Voltage Power Transformer' },
    defaultDims: { L: 5.2, W: 2.8, H: 3.2, weight: 66 },
    minMax: { L: [2.5, 12], W: [1.6, 5.5], H: [2.0, 5.5], weight: [5, 250] },
    beamDefault: 'frame',
    slingDefault: 'wire',
    overview: {
      vi: 'Máy biến áp lực gồm đế trượt thép đặc, thùng dầu chính có cánh tản nhiệt hai bên, bình dầu phụ (conservator) và cụm sứ cách điện cao áp nhô cao trên đỉnh.',
      en: 'Heavy power transformer with steel jacking skid, main oil tank, side cooling radiator banks, top conservator drum, and tall porcelain HV bushings.'
    },
    purpose: {
      vi: 'Lắp đặt tại trạm biến áp 110kV–500kV, nhà máy điện, khu công nghiệp và trạm nâng áp dự án năng lượng tái tạo.',
      en: 'Installation at 110kV–500kV substations, power plants, industrial zones, and renewable grid step-up stations.'
    },
    specialFeatures: {
      vi: 'Trọng lượng tập trung cực lớn và lệch tâm CoG do kết cấu sứ & két dầu phụ; BẮT BUỘC dùng khung H-Frame hoặc Spreader 2 tầng cách ly hoàn toàn dây cáp khỏi sứ cao áp và cánh tản nhiệt.',
      en: 'Extreme concentrated mass with asymmetric CoG; MUST use an H-Frame or cascaded spreader to keep slings clear of fragile HV bushings and radiators.'
    }
  },
  vessel: {
    id: 'vessel',
    badge: 'Oil & Gas · Pressure Vessel',
    title: { vi: 'Bồn Áp Lực Công Nghiệp (Pressure Vessel)', en: 'Industrial Horizontal Pressure Vessel' },
    defaultDims: { L: 7.5, W: 2.6, H: 2.6, weight: 42 },
    minMax: { L: [3.0, 22], W: [1.2, 5.0], H: [1.2, 5.0], weight: [2, 220] },
    beamDefault: 'spreader',
    slingDefault: 'wire',
    overview: {
      vi: 'Bồn trụ ngang vỏ thép áp lực có hai chỏm cầu (ellipsoidal heads), cụm cổ vòi mặt bích trên đỉnh, tai nâng hàn thân và 2 gối yên thép chống lăn.',
      en: 'Horizontal cylindrical pressure shell with dished heads, top flanged nozzles, welded lifting trunnions/lugs, and twin steel support saddles.'
    },
    purpose: {
      vi: 'Thiết bị tách khí, bồn chứa LPG, tháp trao đổi nhiệt trong nhà máy lọc hóa dầu, giàn khoan và nhà máy hóa chất.',
      en: 'Separators, LPG bullets, and heat exchangers for petrochemical refineries, offshore platforms, and chemical plants.'
    },
    specialFeatures: {
      vi: 'Thân trụ tròn có cổ vòi cao trên đỉnh — cần dầm Spreader vượt qua cụm cổ vòi và đặt gối yên chắc chắn có nêm chống lăn khi hạ đất.',
      en: 'Cylindrical shell with protruding top nozzles—size spreader to clear nozzle flanges and seat on pinned anti-roll saddles when landing.'
    }
  },
  wind_nacelle: {
    id: 'wind_nacelle',
    badge: 'Renewable Energy · Wind Nacelle',
    title: { vi: 'Tua-bin Điện Gió (Wind Turbine Nacelle)', en: 'Wind Turbine Generator Nacelle' },
    defaultDims: { L: 8.5, W: 3.4, H: 3.6, weight: 80 },
    minMax: { L: [4.5, 16], W: [2.2, 5.5], H: [2.2, 5.5], weight: [15, 250] },
    beamDefault: 'spreader',
    slingDefault: 'wire',
    overview: {
      vi: 'Cụm nhà máy phát trên đỉnh tháp gió chứa hộp số, máy phát điện, két làm mát trên nóc và trục đầu nối cánh quạt (Rotor Hub) nặng lệch về phía trước.',
      en: 'Tower-top drivetrain housing enclosing main shaft, gearbox, generator, top cooler unit, and heavy forward rotor hub flange.'
    },
    purpose: {
      vi: 'Vận chuyển cảng biển và cẩu lắp đặt các dự án điện gió trên bờ (onshore) và gần bờ/ngoài khơi (offshore).',
      en: 'Port handling and heavy crane erection for onshore, nearshore, and offshore wind farm projects.'
    },
    specialFeatures: {
      vi: 'Trọng tâm lệch mạnh về phía trục Hub (+0.5–0.8 m) và diện tích đón gió lớn — cần tăng đơ cân bằng CoG trong Xưởng 3D và dây mồi Tagline chống xoay.',
      en: 'Strong forward CoG offset toward the rotor hub (+0.5–0.8 m) plus high wind sail area—trim CoG in 3D Studio and control yaw with taglines.'
    }
  },
  excavator: {
    id: 'excavator',
    badge: 'Heavy Machinery · Crawler Excavator',
    title: { vi: 'Máy Xúc / Xe Cơ Giới Nặng (Excavator)', en: 'Crawler Excavator / Heavy Machinery' },
    defaultDims: { L: 6.4, W: 3.0, H: 3.1, weight: 30 },
    minMax: { L: [3.5, 13], W: [2.0, 4.5], H: [2.2, 4.5], weight: [5, 120] },
    beamDefault: 'spreader',
    slingDefault: 'chain',
    overview: {
      vi: 'Máy xúc đào bánh xích thép gồm khung gầm xích chịu tải, mâm xoay, cabin kính điều khiển, đối trọng sau và cụm cần gầu vươn dài.',
      en: 'Tracked hydraulic excavator comprising twin steel crawler tracks, slewing house, operator cabin, rear counterweight, and articulated boom/bucket.'
    },
    purpose: {
      vi: 'Xếp dỡ lên tàu Ro-Ro/tàu hàng rời, hạ xuống hố móng sâu công trình ngầm hoặc vận chuyển lên sà lan thi công.',
      en: 'Loading onto breakbulk ships/barges or lowering into deep urban excavation shafts and marine construction works.'
    },
    specialFeatures: {
      vi: 'Trọng tâm lệch về cụm đối trọng & động cơ phía sau; chỉ móc cáp vào đúng 4 điểm móc khung xích/thân và kê đà gỗ đúng dưới hai dải bánh xích.',
      en: 'CoG biases rearward toward engine and counterweight; rig strictly to manufacturer chassis lifting eyes and support only under crawler tracks.'
    }
  },
  boat: {
    id: 'boat',
    badge: 'Marine · Tugboat / Vessel Hull',
    title: { vi: 'Tàu Kéo / Du Thuyền / Vỏ Tàu Thủy (Hull)', en: 'Tugboat / Yacht / Marine Vessel Hull' },
    defaultDims: { L: 12.0, W: 3.4, H: 3.2, weight: 34 },
    minMax: { L: [5.0, 24], W: [2.0, 6.5], H: [2.0, 6.0], weight: [3, 180] },
    beamDefault: 'basket',
    slingDefault: 'web',
    overview: {
      vi: 'Thân tàu đáy chữ V có sống mũi, cabin lái trên boong, cột radar/ăng-ten đỉnh cabin và hệ đệm chống va mạn tàu.',
      en: 'V-bottom marine hull featuring deck wheelhouse, radar mast/arch, side rub rails, and stern propulsion assembly.'
    },
    purpose: {
      vi: 'Cẩu hạ thủy tàu mới đóng, cẩu lên đà sửa chữa bảo dưỡng hoặc xếp tàu công tác lên boong tàu mẹ vận chuyển quốc tế.',
      en: 'Dry-dock launching, haul-out maintenance, and lifting workboats or yachts onto heavy-lift carrier decks.'
    },
    specialFeatures: {
      vi: 'Bắt buộc dùng hệ ngáng đôi (Basket Spreader) kết hợp cáp vải bản dẹt/bản tròn ôm đáy vách ngang chịu lực để không ép vỡ mạn tàu và tránh chạm cột radar.',
      en: 'Requires twin transverse basket spreaders with wide polyester web/round slings at bulkhead stations to avoid crushing hull sides or radar masts.'
    }
  },
  pipe: {
    id: 'pipe',
    badge: 'Oil & Gas · Steel Pipe OOG',
    title: { vi: 'Ống Thép Siêu Trường (Steel Pipe OOG)', en: 'Large-Diameter Oversize Steel Pipe' },
    defaultDims: { L: 12.0, W: 2.2, H: 2.2, weight: 28 },
    minMax: { L: [4.0, 24], W: [0.8, 4.2], H: [0.8, 4.2], weight: [2, 120] },
    beamDefault: 'spreader',
    slingDefault: 'web',
    overview: {
      vi: 'Đoạn ống thép đường kính lớn bọc lớp chống ăn mòn, có gân tăng cứng mặt bích và cặp gối đỡ hình chữ V chống lăn dưới đáy.',
      en: 'Large-diameter coated steel pipeline section with welded stiffener rings/flanges resting on removable V-shaped anti-roll ground cradles.'
    },
    purpose: {
      vi: 'Thi công tuyến ống dẫn dầu khí ngoài khơi, đường ống áp lực thủy điện, ống cấp thoát nước công nghiệp và cọc ống cảng biển.',
      en: 'Offshore oil & gas pipelines, hydropower penstocks, industrial water mains, and marine tubular steel piles.'
    },
    specialFeatures: {
      vi: 'Cẩu bằng dầm Spreader dài kết hợp cáp vải hoặc móc ống chuyên dụng để bảo vệ mép vát hàn (bevel) và lớp sơn phủ; gối đỡ chữ V luôn nằm lại trên nền khi nhấc ống.',
      en: 'Lift via long spreader and wide web slings or pipe hooks to protect beveled weld ends and coatings; V-cradles stay anchored on the quay at lift-off.'
    }
  },
  car: {
    id: 'car',
    badge: 'Vehicles · Bus / Commercial Vehicle',
    title: { vi: 'Xe Bus / Xe Thương Mại Cơ Giới (Vehicle)', en: 'Bus / Heavy Commercial Vehicle' },
    defaultDims: { L: 9.0, W: 2.38, H: 2.80, weight: 10 },
    minMax: { L: [4.0, 14], W: [1.8, 3.0], H: [1.6, 4.2], weight: [2, 45] },
    beamDefault: 'basket',
    slingDefault: 'web',
    overview: {
      vi: 'Thân xe cơ giới/xe bus kích thước 1:1 với kính lái toàn cảnh, cụm điều hòa trên nóc, trục cầu trước/sau và 4 bánh lốp cao su chịu tải.',
      en: '1:1 commercial bus/vehicle chassis featuring panoramic windshield, roof HVAC pods, front/rear axles, and rubber tire assemblies.'
    },
    purpose: {
      vi: 'Xếp dỡ xe thương mại, xe chuyên dụng sân bay/cảng biển lên boong tàu hàng rời tại các cảng không có cầu dẫn Ro-Ro.',
      en: 'Lift-on/Lift-off (Lo-Lo) vessel loading of buses and specialty commercial vehicles where Ro-Ro ramps are unavailable.'
    },
    specialFeatures: {
      vi: 'Trọng tâm rất thấp gần khung gầm; BẮT BUỘC dùng khung ngáng giằng ngang kèm dây đai vải bọc bánh/trục (wheel nets) để cáp không cọ xước thân vỏ và gương kính.',
      en: 'Low chassis CoG; MUST use wide spreader frames with soft wheel-net/axle straps so slings never contact body panels or glazing.'
    }
  }
});
