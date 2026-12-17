// @purpose: Quét hình học dầm đáy .glb phát hiện lỗ càng xe nâng thật (hasPhysicalForkliftPockets) & ẩn sạch decal nướng sai thực tế (FORKLIFT trên 40ft/45ft/Platform/không lỗ càng, HC sai chiều cao)
import {
  resolveCanonicalIsoSpec,
  canDisplayForkliftEmptyMarking,
  isHighCubeEligibleIsoSpec,
  hasRearDoorsForStencils
} from '../core/IsoMarkingEligibilityPolicy.js';

const STRUCTURAL_STEEL_MAT_RE = /^(corten_paint|dark_steel|galv_steel|wood_deck|reefer_cladding|bare_wear|cavity_steel|spring_black|safety_yellow|rubber_gasket)$/i;
const BAKED_EMPTY_LIFT_RE = /empty_lift_rail|empty_lift|forklift_empty/i;
const BAKED_HIGH_CUBE_RE = /hc_tri|hc_triangle|hc_albedo|retro_hc_tape|hc_tape/i;
const BAKED_DOOR_STENCIL_RE = /left_door_stencil|right_door_stencil|Iso6346DoorStencilMesh/i;

export function resolveIsoSpecFromHint(specOrUrl) {
  if (!specOrUrl) return null;
  if (typeof specOrUrl === 'object' && specOrUrl.isoCode) {
    return resolveCanonicalIsoSpec(specOrUrl);
  }
  const str = String(specOrUrl).trim();
  const urlMatch = str.match(/container_([0-9A-Z]{4})_/i);
  const code = urlMatch ? urlMatch[1].toUpperCase() : (/^[0-9A-Z]{4}$/i.test(str) ? str.toUpperCase() : null);
  return code ? resolveCanonicalIsoSpec(code) : null;
}

/**
 * Scans actual Base_Frame_Mesh vertices in the bottom side-rail forklift pocket zone
 * (|x| in [0.35..1.65] m, y above bottom in [0.02..0.34] m, transverse tunnel/cutout walls near outer rail)
 * to confirm whether physical forklift pockets exist in the loaded .glb geometry.
 */
export function detectPhysicalForkliftPocketsInGlb(root, specOrUrl = null) {
  if (!root || typeof root.traverse !== 'function') return false;
  if (typeof root.userData?.hasPhysicalForkliftPockets === 'boolean') {
    return root.userData.hasPhysicalForkliftPockets;
  }
  const spec = resolveIsoSpecFromHint(specOrUrl || root.userData?.isoSpec || root.userData?.isoCode);
  root.updateMatrixWorld?.(true);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const frameMeshes = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    const pos = o.geometry.attributes.position;
    const e = o.matrixWorld?.elements;
    for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 96))) {
      const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
      const wx = e ? (e[0] * lx + e[4] * ly + e[8] * lz + e[12]) : lx;
      const wy = e ? (e[1] * lx + e[5] * ly + e[9] * lz + e[13]) : ly;
      const wz = e ? (e[2] * lx + e[6] * ly + e[10] * lz + e[14]) : lz;
      if (wx < minX) minX = wx; if (wx > maxX) maxX = wx;
      if (wy < minY) minY = wy; if (wy > maxY) maxY = wy;
      if (wz < minZ) minZ = wz; if (wz > maxZ) maxZ = wz;
    }
    const chainName = `${o.name || ''} ${o.parent?.name || ''}`;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const hasRailMat = mats.some((m) => /^(corten_paint|dark_steel)$/i.test(String(m?.name || '')));
    if (/base_frame/i.test(chainName) && hasRailMat) frameMeshes.push(o);
  });

  if (!Number.isFinite(minY) || frameMeshes.length === 0) return false;
  const spanX = maxX - minX, spanZ = maxZ - minZ;
  const rotatedZLong = spanZ > spanX * 1.15;
  const ctrX = (minX + maxX) * 0.5, ctrZ = (minZ + maxZ) * 0.5;
  const halfW = (rotatedZLong ? spanX : spanZ) * 0.5 || ((Number(spec?.ext?.W) || 2.438) * 0.5);

  const pocketSignature = new Set();
  for (const mesh of frameMeshes) {
    const pos = mesh.geometry.attributes.position;
    const e = mesh.matrixWorld?.elements;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const matTag = String(mats[0]?.name || 'm')[0];
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
      const wx = e ? (e[0] * lx + e[4] * ly + e[8] * lz + e[12]) : lx;
      const wy = e ? (e[1] * lx + e[5] * ly + e[9] * lz + e[13]) : ly;
      const wz = e ? (e[2] * lx + e[6] * ly + e[10] * lz + e[14]) : lz;
      const longCoord = rotatedZLong ? (wz - ctrZ) : (wx - ctrX);
      const latCoord = rotatedZLong ? (wx - ctrX) : (wz - ctrZ);
      const yFromBottom = wy - minY;
      if (
        Math.abs(longCoord) >= 0.35 && Math.abs(longCoord) <= 1.65
        && yFromBottom >= 0.02 && yFromBottom <= 0.34
        && Math.abs(latCoord) >= Math.max(1.13, halfW - 0.085)
      ) {
        pocketSignature.add(`${longCoord.toFixed(2)}:${yFromBottom.toFixed(2)}:${Math.abs(latCoord).toFixed(2)}:${matTag}`);
      }
    }
  }

  // Real forklift pocket apertures + tunnel walls produce >= 16 distinct rail-cutout vertices (0 on solid 40ft/Reefer/Tank rails)
  const hasPockets = pocketSignature.size >= 16;
  if (root.userData) root.userData.hasPhysicalForkliftPockets = hasPockets;
  return hasPockets;
}

function hideDecalPrimitiveOnly(mesh, regex) {
  if (!mesh || !mesh.isMesh) return false;
  const meshNameMatches = regex.test(String(mesh.name || ''));
  if (!Array.isArray(mesh.material)) {
    const matName = String(mesh.material?.name || '');
    if (STRUCTURAL_STEEL_MAT_RE.test(matName)) return false;
    if (meshNameMatches || regex.test(matName)) {
      mesh.visible = false;
      mesh.userData = { ...mesh.userData, sanitizedHiddenBakedDecal: true };
      return true;
    }
    return false;
  }
  let hidAny = false;
  mesh.material.forEach((m) => {
    if (!m) return;
    const matName = String(m.name || '');
    if (!STRUCTURAL_STEEL_MAT_RE.test(matName) && regex.test(matName)) {
      m.visible = false;
      hidAny = true;
    }
  });
  return hidAny;
}

/**
 * Strips/hides baked-in invalid decals directly on loaded ISO container .glb trees
 * while preserving 100% of structural steel & wood deck meshes.
 */
export function sanitizeBakedIsoContainerMarkings(root, specOrUrl = null, { collapsed = false } = {}) {
  const emptyResult = {
    isoCode: null,
    hasPhysicalForkliftPockets: false,
    allowForklift: false,
    allowHc: false,
    allowDoors: false,
    strippedEmptyLift: 0,
    strippedHighCube: 0,
    strippedDoorStencil: 0
  };
  if (!root || typeof root.traverse !== 'function') return emptyResult;

  const spec = resolveIsoSpecFromHint(specOrUrl || root.userData?.isoSpec || root.userData?.isoCode);
  const hasPhysicalForkliftPockets = detectPhysicalForkliftPocketsInGlb(root, spec);
  const allowForklift = spec
    ? canDisplayForkliftEmptyMarking(spec, { hasPhysicalForkliftPockets })
    : hasPhysicalForkliftPockets;
  const allowHc = spec ? isHighCubeEligibleIsoSpec(spec, { collapsed }) : true;
  const allowDoors = spec ? hasRearDoorsForStencils(spec) : true;

  let strippedEmptyLift = 0, strippedHighCube = 0, strippedDoorStencil = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!allowForklift && hideDecalPrimitiveOnly(o, BAKED_EMPTY_LIFT_RE)) strippedEmptyLift++;
    if (!allowHc && hideDecalPrimitiveOnly(o, BAKED_HIGH_CUBE_RE)) strippedHighCube++;
    // Always hide legacy baked door stencil planes because IsoDoorStencilRenderer draws the live dynamic canvas stencils
    if (hideDecalPrimitiveOnly(o, BAKED_DOOR_STENCIL_RE) && !o.userData?.isIsoDoorStencil) strippedDoorStencil++;
  });

  const audit = {
    isoCode: spec?.isoCode || null,
    hasPhysicalForkliftPockets,
    allowForklift,
    allowHc,
    allowDoors,
    strippedEmptyLift,
    strippedHighCube,
    strippedDoorStencil
  };
  if (root.userData) root.userData.isoMarkingAudit = audit;
  return audit;
}
