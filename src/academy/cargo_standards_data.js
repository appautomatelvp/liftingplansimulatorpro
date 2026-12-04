// @purpose: Tổng hợp đủ 17 nhóm Quy chuẩn Container ISO (đủ 17 mã / 23 .glb) & Hàng Dự Án 3D song ngữ VI/EN cho Cẩm nang 2D
import { ISO_CARGO_STANDARDS } from './cargo_standards_iso.js';
import { PROJECT_CARGO_STANDARDS } from './cargo_standards_project.js';

export { ISO_CARGO_STANDARDS, PROJECT_CARGO_STANDARDS };
export const CARGO_STANDARDS_ITEMS = Object.freeze([
  ...ISO_CARGO_STANDARDS,
  ...PROJECT_CARGO_STANDARDS
]);
