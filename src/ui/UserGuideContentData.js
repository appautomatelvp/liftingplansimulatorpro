// @purpose: Nội dung Hướng Dẫn Sử Dụng Song Ngữ EN/VI chuẩn thuật ngữ nâng hạ V9.9 (6 mục thực chiến, 0% sai số kỹ thuật)

export const USER_GUIDE_V99 = {
  vi: {
    badge: 'SAFELIFT3D V9.9 · CẨM NANG VẬN HÀNH',
    title: 'Hướng Dẫn Sử Dụng & Tra Cứu Kỹ Thuật Nâng Hạ 3D',
    subtitle: 'Bản tham chiếu kỹ thuật cho Kỹ sư Nâng hạ, Chỉ huy cẩu & Đào tạo Cảng biển',
    searchPlaceholder: 'Tìm nhanh: LAF, Twistlock, Ngáng STS, Xuất PDF, Phím tắt…',
    closeLabel: 'Đóng (Esc)',
    shortcutsTitle: 'Phím tắt nhanh',
    footerNote: 'Công cụ Tính toán Tham chiếu Kỹ thuật (Engineering Reference Calculation) — không thay thế thẩm định ký duyệt hiện trường.',
    sections: [
      {
        id: 'quickstart',
        icon: '🧭',
        tab: '1. Khởi Động & 6 Tab',
        heading: '1. Quy trình 6 bước lập phương án nâng hạ trên Xưởng 3D',
        summary: 'Mỗi tab bên phải đại diện cho một tầng cơ khí thực tế dưới móc cẩu, từ mặt đất lên đến móc chính.',
        bullets: [
          'Tab 1 — Kiện Hàng & Container ISO: Chọn từ 35 mã Container ISO 668/6346 (Dry, HC, Reefer, Tank, Open Top, Flat Rack, Platform) hoặc 8 mẫu Hàng Dự Án (Biến áp, Bồn trụ, Kiện gỗ, Cuộn thép…). Khóa kích thước phủ bì chuẩn ISO và bật Hàng Quá Khổ (OOG) nếu kiện vượt khung.',
          'Tab 2 — Dầm Ngáng & STS Spreader: Chọn 6 dòng Ngáng Cẩu Bờ STS (Twin-Lift, Single, Tandem, Khung OHF +2.0m, Dầm móc đôi, Headblock) hoặc Dầm Ngáng chữ H / Modular Spreader để triệt tiêu lực nén ngang lên vỏ kiện.',
          'Tab 3 — Cáp, Xích & Ma Ní (Below-the-Hook): Chọn chủng loại (Xích hợp kim G80/G100/G120, Cáp thép 6×36 IWRC, Cáp vải dẹt, Cáp tròn Round, Grommet) kèm Ma ní Móng ngựa (Bow) hoặc Chữ D (Dee) theo đúng tải làm việc an toàn WLL.',
          'Tab 4 — Vật Lý & Trọng Tâm CoG: Bật Rapier3D + XPBD hai chiều, dời lệch trọng tâm CoG (X/Y/Z), chỉnh gió m/s, mưa ẩm (giảm ma sát bề mặt) và kiểm tra áp lực nền dưới đà gỗ kê.',
          'Tab 5 — Đội Xe Cảng & Khóa Gù Twistlock: Chọn Đầu kéo + Rơ-moóc xương/sàn/lowbed 1:1. Luôn kiểm tra 4/4 chốt Twistlock đã MỞ (0°) trước khi nhấc cẩu, tránh nhấc bổng nguyên rơ-moóc.',
          'Tab 6 — Kiểm Định & Hồ Sơ: Theo dõi HUD góc cáp α, LAF, bật Cảnh báo Va chạm / Cắt cáp thử nghiệm sự cố, hoặc chạy Cinema Demo 8 hồi.'
        ],
        callout: 'Mẹo thực tế: Rê chuột lên các chi tiết tem/lỗ gù trên Container để bật Thẻ Giải Mã Giải Phẫu ISO trực tiếp.'
      },
      {
        id: 'mechanics',
        icon: '📐',
        tab: '2. Góc Cáp, LAF & SF',
        heading: '2. Nguyên lý Góc nâng α, Hệ số LAF, Lệch CoG & Hệ số An toàn (SF)',
        summary: 'Lực căng thực tế trên mỗi nhánh cáp luôn lớn hơn tải trọng chia đều khi nhánh cáp đặt nghiêng.',
        bullets: [
          'Hệ số góc nâng LAF = 1 / sin(α): Góc ngang α = 60° (góc đỉnh β = 60°) → LAF = 1.155×; α = 45° → LAF = 1.414× (cần cân nhắc dầm ngáng); α = 30° → LAF = 2.000× (lực tăng gấp đôi, giới hạn cảnh báo đỏ).',
          'Hệ số an toàn vật liệu (SF = MBL / WLL) chuẩn ngành: Xích hợp kim G80/G100 SF = 4:1; Cáp thép IWRC & Grommet SF = 5:1; Ma ní thép rèn (Forged Shackle) SF = 6:1; Cáp vải dẹt & Cáp tròn Polyester SF = 7:1.',
          'Giảm bền qua cạnh sắc (D/d Derating): Cáp không có Miếng lót góc qua mép thép sắc bị giảm khả năng chịu tải tới 20%–50%. Cáp vải dẹt tuyệt đối phải có đệm lót góc (Corner Protector).',
          'Lệch trọng tâm CoG: Dùng nút Tự động cân bằng (Auto-Trim) để tính lại chiều dài từng nhánh cáp/tăng đơ, giữ độ nghiêng kiện hàng trong biên an toàn trước khi nâng cao.'
        ],
        callout: 'Công thức kiểm nhanh: Lực căng nhánh T_leg ≈ (W_treo / n_nhánh chịu lực) × LAF + phân bổ mô-men lệch tâm CoG.'
      },
      {
        id: 'sts',
        icon: '🏗️',
        tab: '3. Ngáng STS & Twistlock',
        heading: '3. Vận hành Ngáng Cẩu Bờ STS, Khung OHF & Khóa Gù Rơ-moóc',
        summary: 'Khớp nối cơ khí chính xác đến 0 mm tại lỗ gù ISO 1161 là điều kiện tiên quyết khi xếp dỡ container.',
        bullets: [
          '6 dòng Ngáng STS 1:1: Kính thiên văn 20/40/45ft, Twin-Lift 2×20ft (kèm Flipper dẫn hướng góc tự xoay), Tandem 2×40ft, Khung Quá Khổ OHF (+2.0 m tĩnh không gắp Flat Rack OOG), Dầm móc đơn/đôi và Headblock.',
          'Chu trình Khóa Gù Twistlock: Trạng thái ĐỎ LOCKED (90°) khóa cứng Container với moóc xe. Trước khi cẩu nhấc lên, người điều khiển BẮT BUỘC chuyển khóa gù sang XANH UNLOCKED (0°) bằng thanh gạt nhanh ở dock hoặc bấm từng góc.',
          'Flat Rack 20ft/40ft: Vách đầu chỉ gập được khi không cấn kiện hàng OOG bên trên. Nếu cố tình gập khi vướng hàng, cơ cấu bản lề sẽ bật ngược trở lại bảo vệ vách.',
          'Chế độ 2 Xe (Moóc A → Moóc B): Cho phép mô phỏng toàn bộ quy trình cẩu chuyển tải từ rơ-moóc này sang rơ-moóc khác và khóa lại 4/4 gù trên Moóc B.'
        ],
        callout: 'Thử nghiệm sự cố: Vào menu Thử Nghiệm → Kẹt 1 góc gù moóc (RR) để quan sát hiện tượng nhấc lệch nghiêng rơ-moóc khi quên mở 1 khóa gù.'
      },
      {
        id: 'physics',
        icon: '⚡',
        tab: '4. Vật Lý Lab & Demo',
        heading: '4. Phòng Lab Vật Lý Thời Gian Thực, Cắt Cáp & Cinema Demo 8 Hồi',
        summary: 'Tất cả chuyển động đều giải bằng bộ máy thân cứng Rapier3D WASM kết hợp dây mềm XPBD bước cố định 1/60s.',
        bullets: [
          'Thanh Điều Khiển Đáy (Bottom Dock): Bấm Căng cáp (Snug) để rút gọn dây chùng, Nhấc thử (Test Lift) để nhấc bổng khỏi sàn/moóc, Xung (Impulse) để kiểm tra dao động con lắc.',
          'Thử Nghiệm Sự Cố (Lab & Faults): Bật Kéo Cắt Cáp rồi bấm trực tiếp vào bất kỳ sợi cáp/xích nào để quan sát quá trình truyền tải lại sang các nhánh còn lại, hoặc thử Đứt 1 Cáp / Mất phanh tời.',
          'Cinema Demo 8 Hồi Khớp Nhạc: Tự động quét cấu hình hiện trường của bạn, trình diễn từ Khởi động → Căng cáp → Chuyển tải Parabol → Nghiêng lệch CoG + Dây mồi Tagline → Bão gió → Thử nghiệm đứt 1 cáp an toàn → Thu hồi.',
          'Thoát Demo An Toàn: Bấm Esc bất kỳ lúc nào để dừng Demo và phục hồi nguyên vẹn trạng thái phương án ban đầu của bạn.'
        ],
        callout: 'Cảnh báo an toàn: Trong vùng bán kính ~30 m quanh vùng tải treo luôn dựng hàng rào côn cảnh báo và người điều phối đứng ngoài vùng rơi (Line of Fire).'
      },
      {
        id: 'pdf',
        icon: '📄',
        tab: '5. Xuất PDF Đa Góc & Studio',
        heading: '5. Hồ Sơ Phương Án Lift Plan, Xuất PDF Mặt Cắt 2D/3D & Studio CAD',
        summary: 'Tạo báo cáo kỹ thuật song ngữ khổ A4 tự động trích xuất đúng cấu hình và thông số thực tế đang mô phỏng.',
        bullets: [
          'Chụp Tự Động 4 Góc Kỹ Thuật: Mỗi lần xuất PDF, hệ thống tự dựng ảnh Phối cảnh 3D (Isometric) kèm 3 bản vẽ Hình chiếu Trực giao 2D thật (Mặt Bên X-Y, Mặt Đứng Z-Y, Mặt Bằng X-Z) khớp đúng cấu hình xe, dầm, cáp và hàng hiện tại.',
          'Bảng Thông Số Chuyên Biệt Theo Kiện Hàng: Tự phân biệt Container ISO (35 mã, MGW/Tare/Payload/VGM/IMDG), Flat Rack / Platform OOG (nhô cao/rộng/dài + dây chằng Lashing), hay Hàng Dự Án (Biến áp, Cuộn thép, Ống, Máy móc…).',
          'Bảng Chi Tiết Từng Nhánh Cáp & Thiết Bị (BOM): Ghi rõ số lượng nhánh Tầng 1 & Tầng 2, chiều dài L0, góc α, hệ số LAF, lực căng thực tế T, WLL, độ giãn ΔL và hệ số an toàn SF đúng vật liệu.',
          'SafeLift3D Studio (/studio/): Nhập mô hình .GLB/.OBJ riêng của doanh nghiệp, căn chỉnh trục SI và gắn điểm móc Lego để đưa thẳng vào Xưởng 3D.',
          'Phím tắt hữu ích: F1 hoặc ? mở Hướng dẫn · M bật/tắt âm thanh · H bật/tắt Toàn màn hình · Space nhấc/hạ nhanh · Esc thoát Demo / đóng cửa sổ.'
        ],
        callout: 'Bản Free Cộng Đồng hỗ trợ xuất PDF đầy đủ kèm dấu watermark SafeLift3D Community Reference theo quy chuẩn miễn phí.'
      },
      {
        id: 'account',
        icon: '🔐',
        tab: '6. Gmail Gate & Quyền Riêng Tư',
        heading: '6. Xác Thực Gmail, Thống Kê Truy Cập Zero-PII & Miễn Trừ Pháp Lý',
        summary: 'Bảo vệ hạ tầng mô phỏng khỏi bot/spam đồng thời tuân thủ nghiêm ngặt quy định bảo vệ dữ liệu cá nhân.',
        bullets: [
          'Cổng Đăng Nhập Gmail Xác Thực: Môi trường Xưởng 3D chính (/app/) yêu cầu đăng nhập bằng tài khoản Google/Gmail đã xác thực để chống spam tự động và bảo toàn tài nguyên chung.',
          'Cam Kết Zero-PII (Không Lưu Dữ Liệu Nhạy Cảm): Hệ thống chỉ lưu mã định danh kỹ thuật ẩn danh (UID) khi cần thiết; KHÔNG lưu email, họ tên thật, ảnh đại diện, số điện thoại hay thông tin cá nhân vào cơ sở dữ liệu.',
          'Thống Kê Lượt Truy Cập Ẩn Danh: Bộ đếm lượt truy cập chỉ ghi nhận số lượng tổng / theo ngày (DAU/MAU) hoàn toàn vô danh, có thể xem tại menu Hệ thống → Thống Kê Truy Cập.',
          'Tự Chủ Quyền Dữ Liệu: Người dùng có thể xóa vĩnh viễn tài khoản và dữ liệu phiên cục bộ bất kỳ lúc nào ngay trong menu Hệ thống → Xóa Tài Khoản & Dữ Liệu.'
        ],
        callout: 'SafeLift3D hoàn toàn phi thương mại 100%, không thu phí, không giỏ hàng và phục vụ mục đích đào tạo / tham chiếu kỹ thuật.'
      }
    ]
  },
  en: {
    badge: 'SAFELIFT3D V9.9 · OPERATOR & ENGINEER GUIDE',
    title: 'Interactive User Guide & Below-the-Hook Technical Manual',
    subtitle: 'Practical engineering reference for Rigging Engineers, Lift Supervisors & Maritime Training',
    searchPlaceholder: 'Search topics: LAF, Twistlock, STS Spreader, PDF Export, Shortcuts…',
    closeLabel: 'Close (Esc)',
    shortcutsTitle: 'Keyboard Shortcuts',
    footerNote: 'For Engineering Reference Calculation & safe lifting training only — never replaces formal on-site sign-off.',
    sections: [
      {
        id: 'quickstart',
        icon: '🧭',
        tab: '1. Quick Start & 6 Tabs',
        heading: '1. Six-Step Workflow in the 3D Lifting Studio',
        summary: 'Each right-hand drawer tab models a physical tier below the crane hook, from ground bearing to main hook.',
        bullets: [
          'Tab 1 — Cargo & 35 ISO Container Codes: Select from 35 ISO 668/6346 container codes (Dry, HC, Reefer, Tank, Open Top, Flat Rack, Platform) or 8 Project Cargo assemblies (Transformer, Vessel, Crate, Coil, Boat, Vehicle). ISO outer dimensions remain locked to true 1:1 gauge, with optional Out-of-Gauge (OOG) cargo.',
          'Tab 2 — Spreaders, Beams & STS Frames: Choose 6 Quay Crane STS Spreader families (Twin-Lift, Single, Tandem, OHF +2.0 m Frame, Cargo Beam, Headblock) or H-Beam / Modular Spreaders to eliminate inward crushing compression.',
          'Tab 3 — Slings, Chains & Shackles: Select Alloy Chain (G80/G100/G120), Wire Rope (6×36 IWRC), Flat Webbing, Round Sling, or Endless Grommet with Bow or Dee Safety Shackles.',
          'Tab 4 — Physics & CoG Offset: Run two-way Rapier3D WASM + XPBD dynamics, shift CoG (X/Y/Z), set wind speed (m/s) and wet rain friction, and check timber dunnage ground pressure.',
          'Tab 5 — Port Fleet & ISO Twistlocks: Pair 1:1 port tractors & trailers. Always UNLOCK all 4/4 trailer twistlocks (0°) before hoisting to prevent lifting the chassis.',
          'Tab 6 — Compliance & Dossier: Inspect real-time angle α & LAF telemetry, trigger fault tests / cable cuts, or run the 8-Act Cinema Demo.'
        ],
        callout: 'Tip: Hover over container data plates or corner castings in 3D to open the live ISO Anatomy Decoder Card.'
      },
      {
        id: 'mechanics',
        icon: '📐',
        tab: '2. Sling Angle, LAF & SF',
        heading: '2. Sling Angle α, Load Angle Factor (LAF), CoG Shift & Safety Factors',
        summary: 'Actual leg tension always exceeds equal weight share whenever rigging legs are inclined.',
        bullets: [
          'Load Angle Factor LAF = 1 / sin(α): At α = 60° (included angle β = 60°), LAF = 1.155×; at α = 45°, LAF = 1.414× (consider spreader bar); at α = 30°, LAF = 2.000× (doubled tension — critical red threshold).',
          'Industry Design Safety Factors (SF = MBL / WLL): Alloy Chain G80/G100 SF = 4:1; Steel Wire Rope IWRC & Grommet SF = 5:1; Forged Shackles SF = 6:1; Polyester Webbing & Round Slings SF = 7:1.',
          'Sharp-Edge D/d Derating: Bending a wire or synthetic sling over unpadded sharp steel corners reduces effective capacity by 20%–50%. Always fit Corner Protectors on synthetic slings.',
          'CoG Asymmetric Trim: Use Auto-Balance to recalculate individual leg / turnbuckle lengths so eccentric cargo lifts level before clearing the deck.'
        ],
        callout: 'Quick Check Formula: T_leg ≈ (W_suspended / n_effective_legs) × LAF + CoG eccentricity moment transfer.'
      },
      {
        id: 'sts',
        icon: '🏗️',
        tab: '3. STS Spreaders & Locks',
        heading: '3. Quay Crane STS Spreaders, OHF Frames & Trailer Twistlocks',
        summary: 'True 0 mm mechanical engagement into ISO 1161 corner castings is essential for container handling safety.',
        bullets: [
          '6 STS Spreader Families (1:1 Scale): 20/40/45ft Telescopic Single, Twin-Lift 2×20ft (with rotating corner flippers), Tandem 2×40ft, OHF +2.0 m Overheight Frame for OOG Flat Racks, Cargo Hook Beam, and Headblock.',
          'Twistlock Sequence: RED LOCKED (90°) mechanically binds the container to the trailer bolster. You MUST switch all 4/4 locks to GREEN UNLOCKED (0°) before hoisting.',
          'Flat Rack Wall Hinges (20ft/40ft): End walls only fold when clear of OOG payload; attempting to fold into cargo triggers mechanical bounce-back protection.',
          'Dual-Trailer Mode (Trailer A → Trailer B): Simulate full ship/yard transfer onto Trailer B and verify 4/4 twistlock engagement upon landing.'
        ],
        callout: 'Fault Simulation: Open Lab & Faults → Jammed Trailer Lock (RR) to observe trailer chassis lift & roll when one twistlock stays seized.'
      },
      {
        id: 'physics',
        icon: '⚡',
        tab: '4. Physics Lab & Demo',
        heading: '4. Real-Time Physics Lab, Cable Cutter & 8-Act Cinema Demo',
        summary: 'Every motion is computed at a fixed 1/60s step by Rapier3D WASM rigid bodies coupled with XPBD cables.',
        bullets: [
          'Bottom Hoist Dock: Use Snug to pre-tension slack slings, Test Lift to raise cargo clear of dunnage/trailer, and Impulse to verify pendulum damping.',
          'Lab & Faults Popover: Activate the Cable Cutter and click any cable or chain in 3D to part it dynamically and watch load redistribution, or run brake failure / single-leg snap scenarios.',
          '8-Act Beat-Synced Cinema Demo: Automatically scans your live cargo, beam, and fleet setup to film setup, lifting, parabolic transfer, eccentric CoG tilt + tagline, storm gusts, safe 1-sling cut test, and recovery.',
          'Safe Esc Exit: Press Esc at any time to stop Cinema Demo and cleanly restore your original lifting configuration.'
        ],
        callout: 'Site Safety Cordon: High-visibility safety cones enclose a ~30 m exclusion zone while banksmen remain outside the suspended Line-of-Fire.'
      },
      {
        id: 'pdf',
        icon: '📄',
        tab: '5. Multi-View PDF & Studio',
        heading: '5. Multi-View 2D/3D Engineering Lift Plan PDF & SafeLift3D Studio',
        summary: 'Generate structured bilingual A4 engineering reports synchronized to your exact active rig and scene.',
        bullets: [
          'Live 4-View Technical Capture: Exporting opens a 3D Isometric capture paired with 3 true Orthographic 2D cross-section drawings (Side Elevation X-Y, End Elevation Z-Y, Top Plan X-Z) from your live scene.',
          'Configuration-Specific Cargo Specs: Automatically differentiates 35 ISO Containers (MGW/Tare/Payload/VGM/IMDG), Flat Rack / Platform OOG (+OH/OW/OL & lashing straps), and Project Cargo (Transformer, Coil, Pipe, Crate…).',
          'Tiered Rigging & BOM Schedule: Lists every active Tier 1 & Tier 2 leg, L0, elongation ΔL, angle α, LAF, live tension T, WLL, and material-accurate SF, plus beam compression & trailer axle loads.',
          'SafeLift3D Studio (/studio/): Import custom .GLB/.OBJ assets, align SI scale/origin, and snap modular lifting ports directly for use in /app/.',
          'Shortcuts: F1 or ? User Guide · M Audio · H Fullscreen · Space Quick Hoist · Esc Exit Demo / Close modal.'
        ],
        callout: 'Community Free accounts can export full multi-view PDF Lift Plans stamped with the SafeLift3D Community Reference watermark.'
      },
      {
        id: 'account',
        icon: '🔐',
        tab: '6. Gmail Gate & Privacy',
        heading: '6. Verified Gmail Access Gate, Zero-PII Visit Counter & Disclaimer',
        summary: 'Protects shared simulator resources against automated abuse while enforcing strict personal-data minimization.',
        bullets: [
          'Verified Gmail Entry Gate: Entering the main 3D Studio (/app/) requires signing in with a verified Google/Gmail account after reviewing and ticking consent.',
          'Strict Zero-PII Architecture: No personal email, display name, avatar URL, or phone number is persisted in Firestore/LocalStorage — only an anonymous technical UID when authenticated.',
          'Anonymous Visit & Entry Counter: Counts total system visits and active workspace entries without storing IPs or user identities. View totals anytime under System → Access Counter.',
          'Self-Delete Anytime: Delete your account and clear local session data instantly under System → Delete Account & Data.'
        ],
        callout: 'SafeLift3D is 100% non-commercial with no payments, cart, or commercial solicitation — built strictly for engineering learning.'
      }
    ]
  }
};
