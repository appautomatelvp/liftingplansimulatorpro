// @purpose: Hồ sơ mô tả kỹ thuật song ngữ VI/EN (thiết kế, mục đích chuẩn, đặc điểm đặc biệt & tải sàn ISO 1496) cho 10 họ Container ISO
export const ISO_FAMILY_PROFILES = Object.freeze({
  dry: {
    stackingRef: '192,000 kg (ISO 1496-1)',
    floorRatingRef: '5,460 kg axle / 28 mm marine plywood',
    doorOpeningRef: '2.340 × 2.280 m (HC: 2.585 m)',
    overview: {
      vi: 'Container khô kín hoàn toàn bằng thép chịu thời tiết Corten gân sóng, 4 trụ góc chịu lực nối 8 gù ISO 1161 và sàn gỗ ép hàng hải dày 28 mm.',
      en: 'Fully enclosed corrugated Corten steel box with load-bearing corner posts, 8 ISO 1161 corner castings, and 28 mm marine plywood floor.'
    },
    purpose: {
      vi: 'Chuyên chở bách hóa tổng hợp, hàng đóng kiện pallet, máy móc đóng thùng, hàng tiêu dùng và vật tư offshore (10ft 12G1).',
      en: 'General dry cargo, palletized goods, crated machinery, consumer merchandise, and compact offshore equipment (10ft 12G1).'
    },
    specialFeatures: {
      vi: 'Khung nóc không chịu lực ép ngang mạnh trên cỡ 40/45ft — bắt buộc dùng ngáng chụp STS hoặc dầm Spreader thả cáp đứng; riêng L5G1 45ft có 16 gù cho cả 2 bước ngáng 40ft & 45ft.',
      en: 'Roof panels cannot resist severe inward sling compression on 40/45ft units—always lift vertically via spreader; 45ft L5G1 includes 16 castings for both 40ft & 45ft spans.'
    }
  },
  reefer: {
    stackingRef: '192,000 kg (ISO 1496-2)',
    floorRatingRef: '5,460 kg axle / Aluminum T-bar floor',
    doorOpeningRef: '2.290 × 2.264 m (HC: 2.538 m)',
    overview: {
      vi: 'Container bảo ôn cách nhiệt vỏ nhôm/thép trắng phản xạ bức xạ mặt trời, sàn nhôm chữ T dẫn lưu khí lạnh và cụm máy nén 2 quạt dàn ngưng tích hợp ở đầu trước.',
      en: 'Insulated thermal container with solar-reflective white cladding, extruded aluminum T-bar airflow floor, and integrated twin-fan refrigeration machinery at the front bulkhead.'
    },
    purpose: {
      vi: 'Vận chuyển thủy hải sản đông lạnh, trái cây tươi, dược phẩm và thực phẩm kiểm soát nhiệt độ liên tục (-30°C đến +30°C).',
      en: 'Temperature-controlled transport of frozen seafood, fresh produce, pharmaceuticals, and perishables (-30°C to +30°C).'
    },
    specialFeatures: {
      vi: 'Tự trọng vỏ nặng hơn container khô và trọng tâm CoG luôn lệch về đầu máy lạnh (+0.25–0.35 m). Luôn ngắt nguồn 440V 3 pha và tránh để cáp chạm dàn quạt/giàn nóng đầu máy.',
      en: 'Higher tare weight with CoG offset toward the machinery end (+0.25–0.35 m). Disconnect 440V 3-phase power and keep slings strictly clear of front fans and louvers.'
    }
  },
  opentop: {
    stackingRef: '192,000 kg (ISO 1496-1)',
    floorRatingRef: '5,460 kg axle / Heavy cross-members',
    doorOpeningRef: 'Roof opening 2.222 m wide (Removable bows)',
    overview: {
      vi: 'Container bỏ mái thép cứng, thay bằng hệ thanh kèo nóc tháo rời (roof bows), xà cửa trên xoay được (swinging header) và bạt phủ PVC buộc dây kẹp chì hải quan TIR.',
      en: 'Steel box replacing the solid roof with removable roof bows, swinging rear door header, and heavy PVC tarpaulin secured by TIR customs cord.'
    },
    purpose: {
      vi: 'Chở máy móc cao quá khổ (Over-Height), cuộn thép nặng, kính tấm hoặc thiết bị bắt buộc phải cẩu hạ từ trên nóc xuống.',
      en: 'Over-height machinery, heavy steel coils, glass racks, and industrial cargo requiring vertical top-down crane loading.'
    },
    specialFeatures: {
      vi: 'Thiếu tấm mái cứng làm giảm độ cứng chống ép ngang — luôn dùng dầm Spreader; khi hàng nhô quá nóc cần chế độ bạt động hoặc tháo bạt (NoTarp).',
      en: 'Absence of rigid roof reduces transverse rigidity—always use a spreader; over-height cargo uses dynamic tented tarp or open-roof NoTarp configuration.'
    }
  },
  halfheight: {
    stackingRef: '192,000 kg (ISO 1496-1)',
    floorRatingRef: 'High-density floor / Heavy steel plate',
    doorOpeningRef: 'Roof opening 5.488 × 2.222 m (H 1.295 m)',
    overview: {
      vi: 'Container mở nóc chiều cao nửa chuẩn (4\'3" = 1.295 m) với thành vách và sàn thép gia cường dày chịu mài mòn & va đập vật liệu siêu nặng.',
      en: 'Half-height (4\'3" = 1.295 m) open-top heavy-duty steel container reinforced for high-density bulk and abrasive industrial loads.'
    },
    purpose: {
      vi: 'Chuyên chở quặng khoáng sản, phôi thép, sắt vụn, ống khoan dầu khí, đá khối và vật tư khai mỏ mật độ rất nặng.',
      en: 'Dense ores, steel billets, scrap metal, offshore drill pipes, stone blocks, and heavy mining consumables.'
    },
    specialFeatures: {
      vi: 'Thể tích nhỏ nhưng dễ đạt tối đa tổng tải 30.48 t với trọng tâm rất thấp; cần phân bố tải đều hai đầu và phủ bạt động khi hàng nhô cao quá 1.295 m.',
      en: 'Compact volume easily reaches 30.48 t MGW with very low CoG; balance longitudinal weight evenly and use dynamic tarp if cargo rises above 1.295 m.'
    }
  },
  hardtop: {
    stackingRef: '192,000 kg (ISO 1496-1)',
    floorRatingRef: '5,460 kg axle / Reinforced lashing rings',
    doorOpeningRef: 'Roof opening 2.290 m wide (Removable steel roof)',
    overview: {
      vi: 'Container có nắp mái thép nguyên khối nặng ~450 kg tích hợp lỗ càng xe nâng và chốt khóa cơ khí, có thể nhấc rời hoàn toàn khi đóng/rút hàng từ trên xuống.',
      en: 'Container equipped with a removable ~450 kg rigid steel roof panel featuring forklift pockets and locking pins for top-down loading.'
    },
    purpose: {
      vi: 'Chở thiết bị công nghiệp giá trị cao cần vừa cẩu từ trên xuống vừa bảo vệ chống nước/va đập tốt hơn bạt PVC (hoặc mở nắp chở hàng OOG).',
      en: 'High-value heavy machinery needing overhead crane access plus rigid weather/impact protection when closed—or open-roof OOG transport.'
    },
    specialFeatures: {
      vi: 'Chuyển đổi linh hoạt giữa ClosedRoof (kín chống mưa tuyệt đối) và OpenRoof (tháo nắp thép chở hàng nhô cao quá khổ).',
      en: 'Switches cleanly between ClosedRoof (rigid watertight box) and OpenRoof (steel roof removed for over-height project cargo).'
    }
  },
  flatrack: {
    stackingRef: '192,000 kg (ISO 1496-5)',
    floorRatingRef: 'Heavy I-beam deck · Concentrated load up to 40–47 t',
    doorOpeningRef: 'Open sides & open roof (22P3..L5P3 collapsible / P1 fixed)',
    overview: {
      vi: 'Container mặt bằng không vách hông và không mái, kết cấu dầm đáy chữ I siêu dày kèm 2 vách đầu gập phẳng (P3) hoặc hàn cố định (P1).',
      en: 'Sideless, roofless heavy-duty platform built on deep longitudinal I-beams with either collapsible end bulkheads (P3) or welded fixed ends (P1).'
    },
    purpose: {
      vi: 'Chuyên dụng cho hàng quá khổ quá tải (OOG): máy xúc, tuabin, máy biến áp, du thuyền, dầm thép, bồn công nghiệp vượt rộng & vượt cao.',
      en: 'Out-of-Gauge (OOG) project cargo: excavators, turbines, transformers, boats, steel girders, and oversized industrial skids.'
    },
    specialFeatures: {
      vi: 'Bản P3 gập vách phẳng xuống 0.648 m để chở hàng siêu dài/xếp chồng rỗng; bản P1 vách cố định chống trượt dọc tốt hơn. Khi cẩu có hàng OOG bắt buộc dùng ngáng/cáp thả ngoài biên hàng (0 mm chạm hàng).',
      en: 'P3 models fold flat to 0.648 m for over-length cargo/empty stacking; P1 welded bulkheads give rigid end-restraint. Maintain strict 0 mm cable/beam clearance around OOG cargo.'
    }
  },
  tank: {
    stackingRef: '192,000 kg (ISO 1496-3)',
    floorRatingRef: 'Integral steel frame · 21,000–26,000 L shell',
    doorOpeningRef: 'Top manway + bottom discharge valve (Ø 2.35 m)',
    overview: {
      vi: 'Bồn trụ inox 316L hoặc bồn áp lực cách nhiệt trắng (22T8/42T6) lắp cố định trong khung thép hộp chuẩn ISO 668 kèm sàn thao tác trên đỉnh và nhãn nguy hiểm IMDG.',
      en: '316L stainless or white-insulated pressurized cylindrical vessel (22T8/42T6) mounted inside an ISO 668 steel frame with top walkway and IMDG placards.'
    },
    purpose: {
      vi: 'Vận chuyển hóa chất lỏng, dung môi, thực phẩm lỏng (22T6/42T6) và khí hóa lỏng chịu áp suất cao (22T8 Gas Tank).',
      en: 'Bulk liquid chemicals, food-grade liquids (22T6/42T6), and pressurized liquefied gases (22T8 ISO Gas Tank).'
    },
    specialFeatures: {
      vi: 'Quy tắc an toàn sóng lắc (Sloshing): chỉ nạp < 20% hoặc > 80% dung tích. Tuyệt đối chỉ móc lực vào khung thép ISO, không để cáp chạm vỏ bồn hay cụm van đỉnh.',
      en: 'Anti-sloshing rule: fill < 20% or > 80% capacity only. Load exclusively through the steel ISO frame, keeping slings away from the barrel and top valves.'
    }
  },
  platform: {
    stackingRef: 'Non-stacking loaded (ISO 1496-5)',
    floorRatingRef: 'Ultra-heavy steel deck · Up to 40.8 t payload',
    doorOpeningRef: '360° fully open flatbed (No walls, no roof)',
    overview: {
      vi: 'Sàn thép phẳng nguyên khối không vách đầu, không vách hông và không mái; 29P0 (20ft) cao 0.370 m và 42P0 (40ft) cao 0.648 m với dãy khuyên chằng buộc dày đặc.',
      en: 'Pure heavy-duty flatbed steel deck with zero end walls, side walls, or roof; 29P0 (20ft, H 0.370 m) and 42P0 (40ft, H 0.648 m) with heavy lashing rings.'
    },
    purpose: {
      vi: 'Chở kiện hàng siêu dài vượt cả hai đầu, kết cấu thép cầu đường, thiết bị nhà máy điện và kiện siêu trọng không vừa Flat Rack.',
      en: 'Over-length cargo protruding past both ends, bridge steel girders, power-plant modules, and ultra-heavy skids.'
    },
    specialFeatures: {
      vi: 'Không bị vách đầu chặn chiều dài (OL tự do); khi cẩu phải dùng dầm Spreader kết hợp cáp dưới đủ dài để vượt cao hơn nóc kiện hàng trên sàn.',
      en: 'Unrestricted over-length overhang; hoist via full-span spreader with lower slings long enough to clear the deck cargo top cleanly.'
    }
  },
  bulk_vent: {
    stackingRef: '192,000 kg (ISO 1496-1 / 1496-4)',
    floorRatingRef: '5,460 kg axle / Sealed timber or steel floor',
    doorOpeningRef: '22B0: 3 roof hatches + rear discharge · 22V0: side vent ducts',
    overview: {
      vi: 'Nhóm chuyên dụng hàng rời & nông sản: 22B0 tích hợp 3 cửa nạp tròn trên nóc & cửa xả đáy, còn 22V0 tích hợp dải khe thông gió tự nhiên dọc biên trên/dưới chống ngưng tụ ẩm.',
      en: 'Bulk & agri-cargo group: 22B0 features 3 circular roof loading hatches and discharge chute; 22V0 adds continuous upper/lower passive labyrinth vents against condensation.'
    },
    purpose: {
      vi: '22B0 chở hạt nhựa, ngũ cốc, xi măng, malt bia dạng rời; 22V0 chuyên chở cà phê nhân, ca cao, tiêu, nông sản cần thoát ẩm tự nhiên.',
      en: '22B0 carries dry bulk pellets, grain, malt, and cement; 22V0 transports green coffee beans, cocoa, and moisture-sensitive agricultural commodities.'
    },
    specialFeatures: {
      vi: 'Hàng rời có thể dồn dịch trọng tâm khi nghiêng mạnh — cần cẩu êm thẳng đứng và kiểm tra khóa kín nắp nạp nóc trước khi nâng.',
      en: 'Granular bulk can shift CoG if tilted excessively—hoist smoothly vertically and confirm all top loading hatches are locked shut.'
    }
  },
  openside_pw: {
    stackingRef: '192,000 kg (ISO 1496-1)',
    floorRatingRef: '5,460 kg axle · PW internal W 2.440 m (2 Euro-pallets)',
    doorOpeningRef: '22G2: both ends · 22G3/45G3: full side doors · 4EG1/LEG1: 2.500 m ext W',
    overview: {
      vi: 'Gồm cửa hai đầu (22G2 Tunnel), mở toàn bộ vách hông 4 cánh gập (22G3/45G3 Open Side) và siêu rộng Pallet-Wide 2.500 m (4EG1/LEG1) xếp song song 2 Euro-pallet.',
      en: 'Includes Double Door Tunnel (22G2), full-length folding side-door Open Side (22G3/45G3), and 2.500 m outer-width Pallet-Wide High Cube (4EG1/LEG1) for twin Euro-pallets.'
    },
    purpose: {
      vi: 'Đóng rút hàng dài bằng xe nâng từ bên hông (Open Side), thông xe 2 đầu (Double Door), và tối ưu tải pallet châu Âu 1.2 m (Pallet-Wide).',
      en: 'Side-forklift loading of long items (Open Side), drive-through access (Double Door), and European 1.2 m Euro-pallet optimization (Pallet-Wide).'
    },
    specialFeatures: {
      vi: 'Open Side PHẢI đóng khóa kín toàn bộ cửa hông trước khi cẩu. Pallet-Wide rộng ngoài 2.500 m nhưng 4 gù khóa xoắn vẫn giữ chuẩn ISO 2.438 m nên dùng chung ngáng STS.',
      en: 'Open Side doors MUST be fully latched before hoisting. Pallet-Wide boxes measure 2.500 m outside yet keep standard 2.438 m ISO twistlock pitch.'
    }
  }
});
