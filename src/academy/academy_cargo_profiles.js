// @purpose: Facade tra cứu hồ sơ kỹ thuật chi tiết cho 10 họ Container ISO & 8 khối Hàng Dự Án 3D trong Cẩm nang
import { ISO_FAMILY_PROFILES } from './academy_iso_profiles.js';
import { PROJECT_CARGO_PROFILES } from './academy_project_profiles.js';

export { ISO_FAMILY_PROFILES, PROJECT_CARGO_PROFILES };

export function getIsoFamilyProfile(category) {
  return ISO_FAMILY_PROFILES[String(category || 'dry').toLowerCase()] || ISO_FAMILY_PROFILES.dry;
}

export function getProjectCargoProfile(cargoId) {
  return PROJECT_CARGO_PROFILES[String(cargoId || '').toLowerCase()] || null;
}
