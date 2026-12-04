// @purpose: Danh mục 8 phương án nâng hạ 3D Dưới Móc Cẩu (Below-the-Hook) công khai song ngữ EN/VI + đường dẫn mở trực tiếp /app/
import { buildLaunch3dUrl } from './mini_tools_engine.js';

export const PUBLIC_LIFT_SAMPLES = Object.freeze([
  {
    id: 'flatrack-40ft-spreader',
    tag: 'Flat Rack · Spreader Bar',
    titleEn: '40ft Flat Rack OOG Container with Modular Spreader',
    titleVi: 'Container Flat Rack 40ft Hàng Quá Khổ & Ngáng Spreader',
    descEn: '24t OOG machinery on 40ft Flat Rack rigged with 4-leg alloy chain bridle and modular spreader beam to eliminate inward compression.',
    descVi: 'Kiện máy 24 tấn trên Flat Rack 40ft cẩu bằng 4 nhánh xích hợp kim qua dầm ngáng spreader triệt tiêu lực ép ngang.',
    specs: '24.0 t · 12.19×2.44×2.59 m · Below-the-Hook Reference',
    params: { sample: 'flatrack-40ft-spreader', cargo: 'flatrack', beam: 'spreader', load: 24, L: 12.19, W: 2.44, H: 2.59, slingType: 'chain' }
  },
  {
    id: 'h-beam-4pt-container',
    tag: 'H-Style Lifting Beam',
    titleEn: '4-Point H-Style Lifting Beam with Twistlock Frame',
    titleVi: 'Dầm Chữ H 4 Góc (H-Style Lifting Beam) Gắp Container',
    descEn: 'Low-headroom H-style lifting beam configured with direct hook link and vertical 4-corner drop slings for constrained port bays.',
    descVi: 'Cấu hình dầm chữ H hạn chế chiều cao móc với liên kết trực tiếp móc cẩu và 4 nhánh thả thẳng đứng 4 góc.',
    specs: '28.0 t · 6.06×2.44×2.59 m · Low-Headroom Reference',
    params: { sample: 'h-beam-4pt-container', cargo: 'container', beam: 'lifting_beam', load: 28, L: 6.06, W: 2.44, H: 2.59, slingType: 'wire' }
  },
  {
    id: 'oog-transformer-lift',
    tag: 'Heavy Power Equipment',
    titleEn: '65t Power Transformer Asymmetric CoG Lift Plan',
    titleVi: 'Phương Án Cẩu Máy Biến Áp 65 Tấn Lệch Trọng Tâm',
    descEn: 'Heavy transformer lift checking 4-point diagonal tension, shackle pin/bow bearing stress, and timber dunnage reaction.',
    descVi: 'Kiểm tra chia tải đường chéo 4 nhánh, ứng suất chốt/vòng ma ní và đà gỗ kê chịu lực cho máy biến áp công suất lớn.',
    specs: '65.0 t · 6.80×3.20×3.80 m · Asymmetric CoG Reference',
    params: { sample: 'oog-transformer-lift', cargo: 'transformer', beam: 'frame', load: 65, L: 6.8, W: 3.2, H: 3.8, cogX: 0.35, slingType: 'wire' }
  },
  {
    id: 'steel-pipe-oog-basket',
    tag: 'Oil & Gas · Basket Spreader',
    titleEn: 'Large-Diameter Steel Pipe with Twin Basket Spreaders',
    titleVi: 'Ống Thép Siêu Trường Cẩu Bằng Ngáng Kép Basket',
    descEn: '14m industrial pipeline section lifted with polyester webbing slings and dual end spreader bars to protect pipe coating.',
    descVi: 'Ống thép dài 14m nâng bằng cáp vải dẹt polyester kết hợp 2 thanh ngáng đầu bảo vệ lớp sơn chống ăn mòn.',
    specs: '18.0 t · 14.0×2.20×2.20 m · Basket Hitch Reference',
    params: { sample: 'steel-pipe-oog-basket', cargo: 'pipe', beam: 'basket', load: 18, L: 14.0, W: 2.2, H: 2.2, slingType: 'web' }
  },
  {
    id: 'sts-container-direct',
    tag: 'Port Terminal · Twistlock Frame',
    titleEn: '40ft Container Under Telescopic Port Spreader',
    titleVi: 'Container 40ft Gắp Trực Tiếp Bằng Ngáng Khóa Xoắn Cảng',
    descEn: 'Telescopic twistlock spreader frame lifting a 30t 40ft dry container with balanced 4-corner lock engagement and headroom check.',
    descVi: 'Ngáng container chốt khóa xoắn gắp trực tiếp container 40ft nặng 30 tấn, kiểm tra cân bằng 4 góc và khoảng hở dưới móc.',
    specs: '30.0 t · 12.19×2.44×2.59 m · Twistlock Frame Reference',
    params: { sample: 'sts-container-direct', cargo: 'iso40', beam: 'container_spreader', load: 30, L: 12.19, W: 2.44, H: 2.59 }
  },
  {
    id: 'mobile-crane-outrigger-pad',
    tag: 'Below-the-Hook · Hook Envelope',
    titleEn: '20ft Container Rigging & Timber Dunnage Ground Check',
    titleVi: 'Phương Án Cẩu Container 20ft & Kiểm Tra Đà Gỗ Kê Tải',
    descEn: '16t 20ft container rigged under a user-defined Hook Reference Envelope, verifying sling tension and cargo dunnage ground pressure.',
    descVi: 'Container 20ft nặng 16 tấn mô phỏng theo biên móc tham khảo, kiểm tra lực căng cáp và áp lực nền dưới đà gỗ kê hàng.',
    specs: '16.0 t · 6.06×2.44×2.59 m · Hook Envelope & Dunnage',
    params: { sample: 'mobile-crane-outrigger-pad', cargo: 'container', beam: 'spreader', load: 16, L: 6.06, W: 2.44, H: 2.59, slingType: 'wire' }
  },
  {
    id: 'pressure-vessel-crawler',
    tag: 'Refinery · Twin Bridle Spreader',
    titleEn: 'Horizontal Pressure Vessel Lift with Twin Wire Bridles',
    titleVi: 'Cẩu Bồn Áp Lực Công Nghiệp Bằng Cáp Thép 2 Nhánh Kép',
    descEn: '42t cylindrical refinery vessel rigged with twin wire-rope bridles, modular spreader beam, and wind sway stability check.',
    descVi: 'Cẩu bồn trụ nhà máy lọc dầu 42 tấn bằng cáp thép 2 nhánh kép qua dầm ngáng spreader, kiểm tra dao động gió ngang.',
    specs: '42.0 t · 10.5×3.00×3.00 m · Twin Bridle Reference',
    params: { sample: 'pressure-vessel-crawler', cargo: 'vessel', beam: 'spreader', load: 42, L: 10.5, W: 3.0, H: 3.0, slingType: 'wire' }
  },
  {
    id: 'wooden-crate-oog-web',
    tag: 'Export Packaging · OOG Crate',
    titleEn: 'Export OOG Wooden Machinery Crate with Corner Protectors',
    titleVi: 'Kiện Gỗ Máy Móc Xuất Khẩu Có Đệm Góc Chống Cắt Cáp',
    descEn: '12t industrial export crate lifted with 4-leg high-strength webbing slings and corner protectors to prevent edge crushing.',
    descVi: 'Kiện gỗ máy móc 12 tấn nâng bằng 4 nhánh cáp vải dẹt chống trầy xước và nẹp góc bảo vệ thành gỗ.',
    specs: '12.0 t · 5.20×2.30×2.40 m · Edge Protection Reference',
    params: { sample: 'wooden-crate-oog-web', cargo: 'crate', beam: 'spreader', load: 12, L: 5.2, W: 2.3, H: 2.4, slingType: 'web' }
  }
]);

export function getSampleLaunchUrl(sampleId) {
  const item = PUBLIC_LIFT_SAMPLES.find((s) => s.id === sampleId);
  return item ? buildLaunch3dUrl(item.params) : '/app/';
}
