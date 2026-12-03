// @purpose: Danh mục 8 phương án nâng hạ 3D mẫu công khai song ngữ EN/VI (kèm thông số ASME/DNV và đường dẫn mở trực tiếp trong /app/)
import { buildLaunch3dUrl } from './mini_tools_engine.js';

export const PUBLIC_LIFT_SAMPLES = Object.freeze([
  {
    id: 'flatrack-40ft-spreader',
    tag: 'ISO 42P1 · Spreader Bar',
    titleEn: '40ft Flat Rack OOG Container with Modular Spreader',
    titleVi: 'Container Flat Rack 40ft Hàng Quá Khổ & Ngáng Spreader',
    descEn: '24t OOG machinery on 40ft Flat Rack rigged with 4-leg alloy chain bridle and modular spreader beam to eliminate inward compression.',
    descVi: 'Kiện máy 24 tấn trên Flat Rack 40ft cẩu bằng 4 nhánh xích hợp kim qua dầm ngáng spreader triệt tiêu lực ép ngang.',
    specs: '24.0 t · 12.19×2.44×2.59 m · ASME B30.9 / B30.20',
    params: { sample: 'flatrack-40ft-spreader', cargo: 'flatrack', beam: 'spreader', load: 24, L: 12.19, W: 2.44, H: 2.59, slingType: 'chain' }
  },
  {
    id: 'h-beam-4pt-container',
    tag: 'H-Style Lifting Beam',
    titleEn: '4-Point H-Style Lifting Beam with Twistlock Frame',
    titleVi: 'Dầm Chữ H 4 Góc (H-Style Lifting Beam) Gắp Container',
    descEn: 'Low-headroom H-style lifting beam configured with direct hook link and vertical 4-corner drop slings for constrained port bays.',
    descVi: 'Cấu hình dầm chữ H hạn chế chiều cao móc với liên kết trực tiếp móc cẩu và 4 nhánh thả thẳng đứng 4 góc.',
    specs: '28.0 t · 6.06×2.44×2.59 m · ASME BTH-1',
    params: { sample: 'h-beam-4pt-container', cargo: 'container', beam: 'lifting_beam', load: 28, L: 6.06, W: 2.44, H: 2.59, slingType: 'wire' }
  },
  {
    id: 'oog-transformer-lift',
    tag: 'Heavy Power Equipment',
    titleEn: '65t Power Transformer Asymmetric CoG Lift Plan',
    titleVi: 'Phương Án Cẩu Máy Biến Áp 65 Tấn Lệch Trọng Tâm',
    descEn: 'Heavy transformer lift checking DNV-ST-N001 4-point diagonal tension, shackle pin/bow bearing stress, and timber dunnage reaction.',
    descVi: 'Kiểm tra chia tải đường chéo DNV-ST-N001, ứng suất chốt/vòng ma ní và đà gỗ kê chịu lực cho máy biến áp công suất lớn.',
    specs: '65.0 t · 6.80×3.20×3.80 m · DNV-ST-N001',
    params: { sample: 'oog-transformer-lift', cargo: 'transformer', beam: 'frame', load: 65, L: 6.8, W: 3.2, H: 3.8, cogX: 0.35, slingType: 'wire' }
  },
  {
    id: 'steel-pipe-oog-basket',
    tag: 'Oil & Gas · Basket Spreader',
    titleEn: 'Large-Diameter Steel Pipe with Twin Basket Spreaders',
    titleVi: 'Ống Thép Siêu Trường Cẩu Bằng Ngáng Kép Basket',
    descEn: '14m industrial pipeline section lifted with EN 1492-1 polyester webbing slings and dual end spreader bars to protect pipe coating.',
    descVi: 'Ống thép dài 14m nâng bằng cáp vải dẹt EN 1492-1 kết hợp 2 thanh ngáng đầu bảo vệ lớp sơn chống ăn mòn.',
    specs: '18.0 t · 14.0×2.20×2.20 m · EN 1492-1',
    params: { sample: 'steel-pipe-oog-basket', cargo: 'pipe', beam: 'basket', load: 18, L: 14.0, W: 2.2, H: 2.2, slingType: 'web' }
  },
  {
    id: 'sts-container-direct',
    tag: 'Port Terminal · ISO 1161',
    titleEn: '40ft ISO Container Under STS Port Gantry Spreader',
    titleVi: 'Container 40ft Gắp Trực Tiếp Bằng Ngáng Cẩu Bờ STS',
    descEn: 'Ship-to-Shore gantry crane lifting a 30t 40ft ISO container via telescopic 2.438m ISO 1161 twistlock headblock and 8-fall hoist.',
    descVi: 'Cẩu bờ STS gắp trực tiếp container 40ft nặng 30 tấn bằng ngáng chốt khóa xoắn chuẩn ISO 1161 và hệ 8 cáp tời.',
    specs: '30.0 t · 12.19×2.44×2.59 m · ISO 668 / 1161',
    params: { sample: 'sts-container-direct', cargo: 'iso40', beam: 'container_spreader', crane: 'gantry', load: 30, L: 12.19, W: 2.44, H: 2.59 }
  },
  {
    id: 'mobile-crane-outrigger-pad',
    tag: 'Mobile Telescopic Crane',
    titleEn: 'Mobile Telescopic Crane with Outrigger Mat Ground Check',
    titleVi: 'Cẩu Bánh Lốp Tự Hành & Kiểm Tra Tấm Lót Chân Chống',
    descEn: 'All-terrain mobile crane lift verifying working radius chart utilization and outrigger ground bearing pressure on steel mats.',
    descVi: 'Phương án cẩu bánh lốp tự hành kiểm tra bảng tải theo tầm với và áp lực chân chống trên tấm lót thép.',
    specs: '16.0 t · 6.06×2.44×2.59 m · ASME P30.1 / CIRIA C703',
    params: { sample: 'mobile-crane-outrigger-pad', cargo: 'container', beam: 'spreader', crane: 'mobile_telescopic', load: 16, L: 6.06, W: 2.44, H: 2.59, slingType: 'wire' }
  },
  {
    id: 'pressure-vessel-crawler',
    tag: 'Refinery · Crawler Crane',
    titleEn: 'Horizontal Pressure Vessel Lift on Crawler Crane',
    titleVi: 'Cẩu Bồn Áp Lực Công Nghiệp Bằng Cẩu Xích Crawler',
    descEn: 'Cylindrical refinery vessel rigged with twin wire-rope bridles and crawler crane boom clearance & wind sway check.',
    descVi: 'Cẩu bồn trụ nhà máy lọc dầu bằng cáp thép 2 nhánh kép, kiểm tra khoảng hở cần cẩu xích và lực gió ngang.',
    specs: '42.0 t · 10.5×3.00×3.00 m · ASME B30.9',
    params: { sample: 'pressure-vessel-crawler', cargo: 'vessel', beam: 'spreader', crane: 'crawler', load: 42, L: 10.5, W: 3.0, H: 3.0, slingType: 'wire' }
  },
  {
    id: 'wooden-crate-oog-web',
    tag: 'Export Packaging · OOG Crate',
    titleEn: 'Export OOG Wooden Machinery Crate with Corner Protectors',
    titleVi: 'Kiện Gỗ Máy Móc Xuất Khẩu Có Đệm Góc Chống Cắt Cáp',
    descEn: '12t industrial export crate lifted with 4-leg high-strength webbing slings and corner protectors to prevent edge crushing.',
    descVi: 'Kiện gỗ máy móc 12 tấn nâng bằng 4 nhánh cáp vải dẹt chống trầy xước và nẹp góc bảo vệ thành gỗ.',
    specs: '12.0 t · 5.20×2.30×2.40 m · EN 1492-1',
    params: { sample: 'wooden-crate-oog-web', cargo: 'crate', beam: 'spreader', load: 12, L: 5.2, W: 2.3, H: 2.4, slingType: 'web' }
  }
]);

export function getSampleLaunchUrl(sampleId) {
  const item = PUBLIC_LIFT_SAMPLES.find((s) => s.id === sampleId);
  return item ? buildLaunch3dUrl(item.params) : '/app/';
}
