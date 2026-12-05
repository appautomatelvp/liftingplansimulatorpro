// @purpose: Chuẩn dữ liệu Lego thuần SI (0 DOM/Three.js) cho cặp tài sản model.glb + manifest.json (validate, serialize & khởi tạo mặc định theo schema v1.0.0)

export const MANIFEST_SCHEMA_VERSION = '1.0.0';
export const ASSET_ROLES = Object.freeze(['cargo', 'rigging_gear', 'spreader', 'obstacle']);
export const ORIGIN_RULES = Object.freeze(['bottom_center', 'top_bearing_point', 'geometric_center']);
export const MATERIAL_CLASSES = Object.freeze([
  'forged_steel', 'sheet_steel', 'brittle_part', 'wood', 'rubber', 'webbing', 'concrete'
]);
export const COLLIDER_SHAPES = Object.freeze(['box', 'cylinder', 'capsule']);
export const PORT_TYPES = Object.freeze([
  'PADEYE_HOLE', 'SHACKLE_PIN', 'SHACKLE_BOW', 'HOOK_SADDLE',
  'MASTER_LINK_EYE', 'ISO_CORNER_CASTING', 'ISO_TWISTLOCK_HEAD', 'SLING_WRAP'
]);
export const PORT_GENDERS = Object.freeze(['MALE', 'FEMALE', 'NEUTRAL']);

const ASSET_ID_RE = /^[a-z0-9_-]+$/;
const PORT_ID_RE = /^PORT_[A-Z0-9_]+$/;
const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n));
const isPosNum = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

export function createDefaultManifest(overrides = {}) {
  const role = ASSET_ROLES.includes(overrides.role) ? overrides.role : 'cargo';
  const id = String(overrides.assetId || 'custom_asset_v1').toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  const dims = overrides.dimensionsSI || { L: 4.0, W: 2.2, H: 2.4 };
  const isGear = role === 'rigging_gear';
  return {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    assetId: id,
    role,
    category: overrides.category || (isGear ? 'shackle' : 'project_cargo'),
    labelVi: overrides.labelVi || 'Tài sản 3D hiệu chỉnh Studio',
    labelEn: overrides.labelEn || 'Studio Calibrated 3D Asset',
    glbFile: overrides.glbFile || `${id}.glb`,
    sourceNote: overrides.sourceNote || 'Calibrated in SafeLift3D Studio — zero third-party trademarks',
    datum: {
      upAxis: '+Y',
      lengthAxis: overrides.datum?.lengthAxis === '+Z' ? '+Z' : '+X',
      originRule: ORIGIN_RULES.includes(overrides.datum?.originRule)
        ? overrides.datum.originRule
        : (isGear ? 'top_bearing_point' : 'bottom_center'),
      scaleApplied: isPosNum(overrides.datum?.scaleApplied) ? overrides.datum.scaleApplied : 1.0
    },
    dimensionsSI: {
      L: isPosNum(dims.L) ? dims.L : 4.0,
      W: isPosNum(dims.W) ? dims.W : 2.2,
      H: isPosNum(dims.H) ? dims.H : 2.4,
      ...(Number.isFinite(dims.deckTopY) && dims.deckTopY >= 0 ? { deckTopY: dims.deckTopY } : {})
    },
    massKg: isPosNum(overrides.massKg) ? overrides.massKg : (isGear ? 15.8 : 20000),
    ...(Number.isFinite(overrides.wllT) && overrides.wllT >= 0 ? { wllT: overrides.wllT } : {}),
    cogLocal: isVec3(overrides.cogLocal) ? [...overrides.cogLocal] : [0, isGear ? -dims.H * 0.5 : dims.H * 0.45, 0],
    materialOverrides: Array.isArray(overrides.materialOverrides) ? overrides.materialOverrides : [],
    colliders: Array.isArray(overrides.colliders) && overrides.colliders.length > 0
      ? overrides.colliders
      : [{
          id: 'COLLIDER_MAIN',
          shape: 'box',
          center: [0, isGear ? -dims.H * 0.5 : dims.H * 0.5, 0],
          rotationEuler: [0, 0, 0],
          size: [dims.L || 4.0, dims.H || 2.4, dims.W || 2.2],
          materialClass: 'forged_steel'
        }],
    ports: Array.isArray(overrides.ports) && overrides.ports.length > 0
      ? overrides.ports
      : [{
          id: 'PORT_LP1',
          type: isGear ? 'SHACKLE_BOW' : 'PADEYE_HOLE',
          gender: 'FEMALE',
          position: [0, isGear ? 0 : dims.H || 2.4, 0],
          pullAxis: [0, 1, 0],
          bearingRadiusMm: 25,
          holeDiaMm: 56,
          wllT: 25,
          jointType: 'ball_socket'
        }]
  };
}

export function validateAssetManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, errors: ['Manifest must be a non-null object'] };
  }
  if (manifest.schemaVersion !== MANIFEST_SCHEMA_VERSION) errors.push('schemaVersion must be "1.0.0"');
  if (!ASSET_ID_RE.test(String(manifest.assetId || ''))) errors.push('assetId must match ^[a-z0-9_-]+$');
  if (!ASSET_ROLES.includes(manifest.role)) errors.push(`role must be one of ${ASSET_ROLES.join(', ')}`);
  if (!manifest.labelVi || !manifest.labelEn) errors.push('labelVi and labelEn are required');
  if (!String(manifest.glbFile || '').endsWith('.glb')) errors.push('glbFile must end with .glb');

  const d = manifest.datum;
  if (!d || d.upAxis !== '+Y' || !['+X', '+Z'].includes(d.lengthAxis) || !ORIGIN_RULES.includes(d.originRule)) {
    errors.push('datum must define upAxis="+Y", lengthAxis "+X"|"+Z", and valid originRule');
  }
  const s = manifest.dimensionsSI;
  if (!s || !isPosNum(s.L) || !isPosNum(s.W) || !isPosNum(s.H)) {
    errors.push('dimensionsSI must define positive L, W, H in meters');
  }
  if (!isPosNum(manifest.massKg)) errors.push('massKg must be > 0');
  if (!isVec3(manifest.cogLocal)) errors.push('cogLocal must be [x, y, z] numeric array');

  if (!Array.isArray(manifest.colliders) || manifest.colliders.length < 1) {
    errors.push('colliders must contain at least 1 entry');
  } else {
    manifest.colliders.forEach((c, idx) => {
      if (!c?.id || !COLLIDER_SHAPES.includes(c.shape) || !isVec3(c.center)) {
        errors.push(`colliders[${idx}] invalid id/shape/center`);
      }
      if (!Array.isArray(c?.size) || c.size.length < 2 || c.size.length > 3 || !c.size.every(isPosNum)) {
        errors.push(`colliders[${idx}] size must be 2..3 positive numbers`);
      }
    });
  }

  if (!Array.isArray(manifest.ports) || manifest.ports.length < 1) {
    errors.push('ports must contain at least 1 entry');
  } else {
    manifest.ports.forEach((p, idx) => {
      if (!PORT_ID_RE.test(String(p?.id || ''))) errors.push(`ports[${idx}].id must match ^PORT_[A-Z0-9_]+$`);
      if (!PORT_TYPES.includes(p?.type)) errors.push(`ports[${idx}].type invalid`);
      if (!PORT_GENDERS.includes(p?.gender)) errors.push(`ports[${idx}].gender invalid`);
      if (!isVec3(p?.position) || !isVec3(p?.pullAxis)) errors.push(`ports[${idx}] position/pullAxis must be [x,y,z]`);
      if (!isPosNum(p?.wllT)) errors.push(`ports[${idx}].wllT must be > 0`);
    });
  }

  return { valid: errors.length === 0, errors };
}

export function serializeAssetManifest(manifest) {
  const check = validateAssetManifest(manifest);
  if (!check.valid) throw new Error(`Invalid Asset Manifest: ${check.errors.join('; ')}`);
  return JSON.stringify(manifest, null, 2);
}
