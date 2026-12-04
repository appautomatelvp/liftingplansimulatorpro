// @purpose: Facade gộp đủ 15 nhóm Container ISO chuẩn (10 Họ · 35 Mã ISO · 46 mẫu .glb) cho Cẩm nang 2D
import { ISO_CARGO_STANDARDS_A } from './cargo_standards_iso_a.js';
import { ISO_CARGO_STANDARDS_B } from './cargo_standards_iso_b.js';

export const ISO_CARGO_STANDARDS = Object.freeze([
  ...ISO_CARGO_STANDARDS_A,
  ...ISO_CARGO_STANDARDS_B
]);
