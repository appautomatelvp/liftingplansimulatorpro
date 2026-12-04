// @purpose: Dữ liệu học thuật 2D song ngữ VI/EN cho 10 nhóm thiết bị nâng hạ Dưới Móc Cẩu (cấu tạo, nguyên lý chịu lực, kiểm định & mở thực hành 3D)

export const GEAR_ANATOMY_ITEMS = Object.freeze([
  {
    id: 'wire_rope',
    diagramId: 'wire_rope',
    category: { vi: 'Dây cáp chịu lực', en: 'Flexible Sling' },
    title: { vi: 'Cáp thép lõi thép (6x36 IWRC)', en: 'Steel Wire Rope Sling (6x36 IWRC)' },
    sf: '5:1',
    anatomy: {
      vi: 'Gồm 6 tao cáp bện quanh lõi thép độc lập (IWRC), hai đầu ép ống nhôm/thép (Flemish Eye) có khuyên lót (Thimble) chống bẹp.',
      en: 'Six outer wire strands laid around an Independent Wire Rope Core (IWRC), terminated with mechanical Flemish-eye splices and protective thimbles.'
    },
    mechanics: {
      vi: 'Chịu kéo dọc trục tốt, chống nghiền khi uốn qua chốt ma ní; giảm tải mạnh nếu uốn qua cạnh sắc có tỷ lệ D/d nhỏ (< 10).',
      en: 'High axial tensile capacity and crush resistance; loses significant strength when bent over sharp edges with a small D/d bend ratio.'
    },
    inspection: {
      vi: 'Loại bỏ ngay nếu: gập khúc (kinking), bung lồng chim (bird-caging), đứt sợi vượt ngưỡng, ăn mòn rỗ sâu hoặc mài mòn giảm > 10% đường kính.',
      en: 'Remove from service upon kinking, bird-caging, excessive broken wires, severe pitting corrosion, or > 10% diameter reduction.'
    },
    launchParams: { cargo: 'flatrack', beam: 'spreader', slingType: 'wire', load: 24 }
  },
  {
    id: 'alloy_chain',
    diagramId: 'alloy_chain',
    category: { vi: 'Dây xích hợp kim', en: 'Alloy Chain Sling' },
    title: { vi: 'Xích cẩu hợp kim (Grade 80 / Grade 100)', en: 'Alloy Lifting Chain (Grade 80 / Grade 100)' },
    sf: '4:1',
    anatomy: {
      vi: 'Thép hợp kim tôi ram có tỷ lệ bước xích chuẩn (dài trong ~3d, rộng trong ~1.35d), nối bằng vòng khuyên mẹ, khóa nối (Coupling Link) và móc rút ngắn.',
      en: 'Quenched-and-tempered alloy steel links (inner length ~3d, width ~1.35d) assembled with a master link, coupling links, and shortening clutches.'
    },
    mechanics: {
      vi: 'Chịu va đập, chịu nhiệt và chống cắt cạnh tốt hơn cáp vải; Grade 100 cho sức nâng cao hơn ~25% cùng đường kính so với Grade 80. Cấm dùng xích thường G30/G43.',
      en: 'Superior abrasion, edge, and heat resistance; Grade 100 offers ~25% higher WLL than Grade 80 at the same diameter. Never use non-alloy G30/G43 chain.'
    },
    inspection: {
      vi: 'Loại bỏ nếu: mắt xích giãn dài > 5%, mòn tại điểm tiếp xúc > 10% đường kính, nứt mối hàn, cong vênh hoặc mất tem định danh WLL.',
      en: 'Reject if link pitch stretches > 5%, inter-link wear exceeds 10% of nominal diameter, or any crack, twist, or missing WLL tag is found.'
    },
    launchParams: { cargo: 'flatrack', beam: 'spreader', slingType: 'chain', load: 24 }
  },
  {
    id: 'synthetic_sling',
    diagramId: 'synthetic_sling',
    category: { vi: 'Cáp vải tổng hợp', en: 'Synthetic Sling' },
    title: { vi: 'Cáp vải bẹ & Cáp vải tròn (Polyester)', en: 'Flat Webbing & Round Polyester Slings' },
    sf: '7:1',
    anatomy: {
      vi: 'Sợi polyester chịu lực mật độ cao bọc vỏ bảo vệ chống mài mòn, mã màu theo tải trọng làm việc (Tím 1T, Xanh lá 2T, Vàng 3T, Xám 4T, Đỏ 5T, Nâu 6T, Xanh dương 8T, Cam ≥10T).',
      en: 'High-tenacity polyester core yarns inside a protective sleeve, color-coded by vertical WLL (Violet 1t, Green 2t, Yellow 3t, Grey 4t, Red 5t, Brown 6t, Blue 8t, Orange ≥10t).'
    },
    mechanics: {
      vi: 'Nhẹ, ôm sát bề mặt sơn/ống thép/du thuyền không gây trầy xước; rất dễ bị cắt đứt tức thì nếu tì trực tiếp lên cạnh thép sắc mà không có đệm lót góc.',
      en: 'Lightweight and gentle on coated pipes, machinery, or hulls; highly vulnerable to instant severing on unprotected sharp steel edges.'
    },
    inspection: {
      vi: 'Loại bỏ ngay nếu: rách vỏ lộ lõi trắng bên trong, cháy xém nhiệt/hóa chất, đứt chỉ khâu chịu lực, thắt nút hoặc mất nhãn tải trọng.',
      en: 'Discard immediately if cover tears expose core yarns, or upon heat/chemical burns, damaged load stitching, knots, or illegible WLL label.'
    },
    launchParams: { cargo: 'pipe', beam: 'basket', slingType: 'web', load: 18 }
  },
  {
    id: 'shackle',
    diagramId: 'shackle',
    category: { vi: 'Phụ kiện nối', en: 'Rigging Hardware' },
    title: { vi: 'Ma ní Móng ngựa (Bow) & Chữ D (Dee)', en: 'Bow (Anchor) & Dee (Chain) Shackles' },
    sf: '6:1',
    anatomy: {
      vi: 'Thân thép rèn hình chữ O (Bow) hoặc chữ U (Dee) kèm chốt ren (Screw Pin) hoặc chốt bu-lông + đai ốc + chốt chẻ (Bolt-Type Safety Pin).',
      en: 'Drop-forged bow or dee body fitted with either a screw pin or a bolt-type pin with nut and cotter pin for permanent/overhead rigging.'
    },
    mechanics: {
      vi: 'Ma ní Bow nhận được nhiều nhánh cáp hoặc tải lệch góc (nhưng phải giảm tải theo góc lệch bên); Ma ní Dee chỉ dùng cho kéo thẳng trục 0°.',
      en: 'Bow shackles accommodate multiple slings and moderate side angles (with angular WLL derating); Dee shackles are strictly for in-line pulls.'
    },
    inspection: {
      vi: 'Luôn vặn khít chốt, không để cáp chạy trượt làm tự xoay chốt; loại bỏ nếu hở miệng > 10%, chốt cong hoặc mòn thân > 10%.',
      en: 'Seat pin fully and prevent sling rotation from unscrewing it; reject if jaw opens > 10%, pin is bent, or body wear exceeds 10%.'
    },
    launchParams: { cargo: 'transformer', beam: 'frame', slingType: 'wire', load: 65 }
  },
  {
    id: 'master_link',
    diagramId: 'master_link',
    category: { vi: 'Vòng khuyên mẹ', en: 'Top Termination' },
    title: { vi: 'Vòng khuyên mẹ & Bộ 3 vòng (Master Link)', en: 'Master Link & Sub-Assembly' },
    sf: '4:1 – 5:1',
    anatomy: {
      vi: 'Vòng oval thép hợp kim chịu lực đặt trực tiếp trong lòng móc cẩu; bộ 3–4 nhánh luôn dùng cụm Master Link + 2 vòng phụ (Sub-links) để tránh chồng chéo nhánh cáp.',
      en: 'Forged alloy oval ring seated in the crane hook bowl; 3- and 4-leg bridles use a master link with twin sub-links to avoid leg crowding.'
    },
    mechanics: {
      vi: 'Vòng phải trượt tự do trong họng móc cẩu, không bị kẹt ở đầu mũi móc (point-loading). Đường kính trong vòng luôn lớn hơn bề rộng tiết diện móc.',
      en: 'Must sit freely at the base of the hook bowl without binding or tip-loading; internal width must clear the hook saddle comfortably.'
    },
    inspection: {
      vi: 'Kiểm tra nứt mỏi tại bán kính cong đỉnh/đáy, biến dạng giãn dài và độ mòn tiếp xúc với lưng móc cẩu.',
      en: 'Inspect crown/base radii for fatigue cracks, elongation distortion, and saddle wear.'
    },
    launchParams: { cargo: 'container', beam: 'spreader', slingType: 'wire', load: 20 }
  },
  {
    id: 'turnbuckle',
    diagramId: 'turnbuckle',
    category: { vi: 'Chỉnh chiều dài', en: 'Length Adjuster' },
    title: { vi: 'Tăng đơ & Pa-lăng xích chỉnh lệch tâm CoG', en: 'Turnbuckle & Lever Chain Hoist (CoG Trim)' },
    sf: '5:1 / 4:1',
    anatomy: {
      vi: 'Tăng đơ dùng ren trái-phải hai đầu mắt/ngàm (Eye/Jaw) để tinh chỉnh vài cm; Pa-lăng xích kéo tay (Chain Hoist) gắn nối tiếp trên nhánh cáp để rút dài vài mét.',
      en: 'Jaw/eye forged turnbuckles trim centimeters; lever chain hoists inline with a sling leg adjust meters to level eccentric CoG loads.'
    },
    mechanics: {
      vi: 'Chỉ chịu kéo thẳng dọc trục, tuyệt đối cấm chịu uốn ngang; phải dùng đai ốc khóa chống tự xoay ren khi kiện hàng rung lắc.',
      en: 'Strictly axial tension only—never subject to bending; always lock jam nuts or hoist brakes before lifting.'
    },
    inspection: {
      vi: 'Kiểm tra ren bị trờn, thân cong, phanh cóc pa-lăng trượt tải hoặc xích tải rỉ kẹt.',
      en: 'Inspect for stripped threads, bent bodies, slipping pawl brakes, or corroded hoist chains.'
    },
    launchParams: { cargo: 'transformer', beam: 'frame', slingType: 'wire', load: 55, cogX: 0.45 }
  },
  {
    id: 'plate_beam_clamp',
    diagramId: 'plate_beam_clamp',
    category: { vi: 'Kẹp cơ khí', en: 'Mechanical Clamp' },
    title: { vi: 'Kẹp tôn (Plate Clamp) & Kẹp dầm I (Beam Clamp)', en: 'Plate Lifting Clamp & I-Beam Clamp' },
    sf: '4:1 – 5:1',
    anatomy: {
      vi: 'Ngàm răng thép tôi cứng tự siết theo trọng lượng tải, có chốt khóa lò xo an toàn chống nhả khi cáp chùng.',
      en: 'Hardened serrated cam jaws that self-tighten under load, equipped with a spring safety lock to stay engaged when slack.'
    },
    mechanics: {
      vi: 'Cần trọng lượng tối thiểu (thường ≥ 10–20% WLL) để tạo đủ ma sát kẹp; độ cứng bề mặt thép không được vượt quá giới hạn răng kẹp.',
      en: 'Requires minimum load (typically ≥ 10–20% WLL) for cam bite; never lift plates harder than the jaw hardness rating or with oily/painted scale.'
    },
    inspection: {
      vi: 'Kiểm tra mòn răng ngàm, khe hở bản lề, lò xo khóa an toàn và giới hạn độ dày tôn (min–max mm).',
      en: 'Verify cam teeth sharpness, hinge play, safety latch spring action, and plate thickness range.'
    },
    launchParams: { cargo: 'crate', beam: 'lifting_beam', slingType: 'wire', load: 12 }
  },
  {
    id: 'spreader_vs_lifting_beam',
    diagramId: 'spreader_vs_beam',
    category: { vi: 'Dầm & Ngáng', en: 'Below-the-Hook Beam' },
    title: { vi: 'Dầm Giằng Spreader (Chịu Nén) vs Dầm Nâng Lifting Beam (Chịu Uốn)', en: 'Spreader Beam (Compression) vs Lifting Beam (Bending)' },
    sf: '3:1 – 5:1',
    anatomy: {
      vi: 'Spreader Beam treo qua 2 nhánh cáp xiên tầng trên nên thân ống chỉ chịu nén dọc trục (rất nhẹ); Lifting Beam móc thẳng vào giữa dầm nên thân dầm chữ I/H chịu mô-men uốn lớn (nặng hơn nhưng tiết kiệm chiều cao móc).',
      en: 'Spreader beams hang from top bridle slings so the strut takes pure axial compression (lightweight); lifting beams attach directly to the hook and resist bending (heavier, ideal for low headroom).'
    },
    mechanics: {
      vi: 'Cả hai đều giúp 4 nhánh cáp dưới thả thẳng đứng 90°, triệt tiêu 100% lực ép ngang làm móp thành container hay kiện máy.',
      en: 'Both convert angled sling pulls into vertical 90° drops, eliminating inward crushing forces on cargo walls.'
    },
    inspection: {
      vi: 'Kiểm tra độ thẳng thân ống/dầm (chống mất ổn định oằn), nứt mối hàn tai cẩu, độ oval lỗ chốt và tem tải trọng tương ứng khẩu độ (Span).',
      en: 'Check beam straightness (buckling risk), padeye welds, pin-hole elongation, and span-specific WLL markings.'
    },
    launchParams: { cargo: 'flatrack', beam: 'spreader', slingType: 'wire', load: 24 }
  },
  {
    id: 'container_spreader',
    diagramId: 'container_spreader',
    category: { vi: 'Ngáng cảng biển', en: 'Port Spreader Frame' },
    title: { vi: 'Ngáng Khóa Xoắn Container (Twistlock Spreader)', en: 'Telescopic Twistlock Container Spreader' },
    sf: '5:1',
    anatomy: {
      vi: 'Khung thép ống lồng 20ft/40ft với 4 chốt khóa xoắn (Twistlock) xoay 90° khóa vào 4 gù góc (Corner Castings) và 4 cánh dẫn hướng (Flippers).',
      en: 'Telescopic 20ft/40ft frame with four 90°-rotating twistlocks engaging container corner castings plus corner guide flippers.'
    },
    mechanics: {
      vi: 'Truyền tải thẳng đứng trực tiếp vào 4 trụ góc chịu lực của container; bắt buộc 4 đèn/cờ báo khóa (4/4 Locked) trước khi nhấc khỏi mặt bãi.',
      en: 'Transfers vertical lift loads straight into the four corner posts; all four twistlocks must verify 100% locked before hoisting.'
    },
    inspection: {
      vi: 'Kiểm tra độ mòn cổ chốt twistlock, thử không phá hủy (NDT) định kỳ chốt khóa và hệ thống liên động cơ/điện chống mở khóa khi đang treo tải.',
      en: 'Inspect twistlock head wear, periodic NDT crack testing on lock shafts, and interlocks preventing unlock under load.'
    },
    launchParams: { cargo: 'iso40', beam: 'container_spreader', load: 30 }
  },
  {
    id: 'ohf_frame',
    diagramId: 'container_spreader',
    category: { vi: 'Ngáng cảng biển OOG', en: 'Port OOG Adapter' },
    title: { vi: 'Khung Nâng Quá Khổ OHF (Over-Height Frame 20/40/45ft)', en: 'Over-Height Frame (OHF) STS Spreader Adapter' },
    sf: '5:1 · SWL 50T',
    anatomy: {
      vi: 'Khung thép 4 chân cao tạo khoảng hở tĩnh không đúng 2.000 mm. Đỉnh khung có 4 lỗ gù chuẩn ISO 1161 (Y=2.503 m) để Ngáng STS khóa trực tiếp; đáy 4 chân có 4 chốt Twistlock cơ khí/bán tự động truyền động đồng bộ từ chốt STS để gắp container.',
      en: 'Four-legged steel spacer frame giving an exact 2,000 mm clear window. Top ISO 1161 receivers lock directly to a parent STS spreader while mechanical/electric-hydraulic bottom twistlocks engage the container corners.'
    },
    mechanics: {
      vi: 'Cho phép cẩu giàn STS/RTG bốc xếp container Open Top & Flat Rack có hàng nhô cao (Over-Height ≤ 2.00 m) mà không phải tháo ngáng STS đổi cáp rời. Tự trọng khung (+2.3t / 3.2t / 3.6t) cộng thẳng vào tải móc.',
      en: 'Enables STS/RTG cranes to handle Over-Height Open Top & Flat Rack units (OH ≤ 2.00 m) without unreeving the spreader. Frame tare (+2.3t / 3.2t / 3.6t) adds directly to gross hook load.'
    },
    inspection: {
      vi: 'Kiểm tra khoảng hở thực tế giữa đỉnh kiện OOG và đáy dầm chính OHF (cấm vượt 2.00 m), kiểm tra đồng bộ 4 cờ báo khóa (4/4 Locked) cả tầng trên lẫn tầng dưới và giới hạn SWL 50 tấn.',
      en: 'Verify clearance between OOG cargo peak and OHF girder underside (must not exceed 2.00 m), confirm 4/4 twistlock flags both top and bottom, and stay within 50 t SWL.'
    },
    launchParams: { cargo: 'opentop40hc', iso: '45U1', variant: 'noTarp', beam: 'container_spreader', stsAttach: 'ohf', load: 26 }
  },
  {
    id: 'corner_protector',
    diagramId: 'corner_protector',
    category: { vi: 'Bảo vệ cáp', en: 'Edge Protection' },
    title: { vi: 'Miếng Lót Góc Bảo Vệ Cáp (Corner / Edge Protector)', en: 'Sling Corner & Edge Protectors' },
    sf: 'Protection',
    anatomy: {
      vi: 'Đệm thép bo cung bán kính lớn, đệm nhựa Polyurethane (PU) mật độ cao hoặc ống bọc Dyneema đặt giữa dây cáp và cạnh vuông kiện hàng.',
      en: 'Radiused steel saddles, high-density polyurethane pads, or cut-resistant sleeves placed wherever a sling contacts cargo corners.'
    },
    mechanics: {
      vi: 'Tăng bán kính uốn cong R tại mép gập để ngăn cắt đứt cáp vải/cáp thép, đồng thời phân tán lực ép tránh bẹp mép thùng gỗ hoặc sơn thiết bị.',
      en: 'Increases bend radius R to prevent sling cutting and distributes edge pressure to protect wooden crates or painted shells.'
    },
    inspection: {
      vi: 'Đảm bảo miếng lót được buộc cố định không tuột rơi khi cáp chùng; thay mới ngay khi có vết cắt sâu quá 1/3 bề dày đệm.',
      en: 'Secure pads against falling when slings go slack; replace once cuts exceed one-third of pad thickness.'
    },
    launchParams: { cargo: 'crate', beam: 'spreader', slingType: 'web', load: 12 }
  }
]);
