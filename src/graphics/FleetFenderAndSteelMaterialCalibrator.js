// @purpose: Hiệu chỉnh vật liệu Chắn bùn nhựa/cao su đen lì & Thép khung xe/sàn xe/mâm lì chuẩn PBR trên toàn đội Đầu kéo & Rơ-moóc (xóa sọc kéo UV & bóng giả)
import { dequantizeGeometryToFloat32 } from './WheelAssemblyIslandExtractor.js';
import { STANDARD_FLEET_TIRE_DIA_M } from './FleetWheelAndAxleStandardizer.js';

const PRESERVE_LIGHT_RE = /led|amber_led|strobe|palettematerial00[567]|headlamp|taillight/i;
const GLASS_RE = /glass|window|windscreen|windshield|mirror/i;
const SIGN_RE = /^(sign_|ece_|specplate|decal_|dot_prismatic|placard_|safety_atlas)/i;
const FENDER_RE = /fender|mudguard|wheel_arch|arch_trim|fender_steelrib/i;
const DARK_STEEL_RE = /^(forged_darksteel|chassis_steel|cast_iron|leafspring_steel|bogie_anthracite|grille_mesh)$/i;
const MILL_STEEL_RE = /^(aluminum_brushed|alu_brushed|aluminum_sheet|diamond_plate|diamondplate_deck|forged_zincsteel|polished_chrome|stainless_brushed|chrome|twistlock_solidstl)$/i;
const CAB_PAINT_RE = /^(cobalt_blue|pearl_white|champagne_gold|navy_metallic|burgundy_metallic|metallic_silver|signal_yellow|industrial_green|safety_orange|crimson_red|charcoal_metallic|forest_green|graphite_metallic|safety_yellow)$/i;
const TIRE_MAT_RE = /rubber_tire|rubber_weathered/i;
const TEXTURED_DECK_RE = /hardwood_ageddeck|curtain_tarpblue|tarp_darkgrey/i;

let _nTex = null;
function neutralTex(THREE) {
  if (_nTex) return _nTex;
  const mk = (rgba, srgb) => {
    const t = new THREE.DataTexture(new Uint8Array(rgba), 1, 1, THREE.RGBAFormat);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.userData = { isSharedNeutralTex: true };
    t.needsUpdate = true;
    return t;
  };
  _nTex = { whiteSrgb: mk([255, 255, 255, 255], true), whiteLinear: mk([255, 255, 255, 255], false) };
  return _nTex;
}

function makeMatteFenderMat(THREE, n) {
  return new THREE.MeshStandardMaterial({
    name: 'FleetMatteBlackFender', color: 0x181a1f, roughness: 0.88, metalness: 0.03,
    envMapIntensity: 0.28, map: n.whiteSrgb, roughnessMap: n.whiteLinear, metalnessMap: n.whiteLinear, side: THREE.DoubleSide
  });
}

function buildSubsetGeo(THREE, geo, tris) {
  const srcPos = geo.attributes.position, idx = geo.index;
  const out = new THREE.BufferGeometry();
  const vCount = tris.length;
  for (const name of Object.keys(geo.attributes)) {
    const s = geo.attributes[name], sz = s.itemSize, arr = new Float32Array(vCount * sz);
    for (let k = 0; k < vCount; k++) {
      const vi = idx ? idx.getX(tris[k]) : tris[k], b = k * sz;
      if (sz === 2) { arr[b] = s.getX(vi); arr[b + 1] = s.getY(vi); }
      else if (sz === 3) { arr[b] = s.getX(vi); arr[b + 1] = s.getY(vi); arr[b + 2] = s.getZ(vi); }
      else if (sz === 4) { arr[b] = s.getX(vi); arr[b + 1] = s.getY(vi); arr[b + 2] = s.getZ(vi); arr[b + 3] = s.getW(vi); }
      else arr[b] = s.getX(vi);
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, sz));
  }
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

function applyNeutralMaps(mat, n) {
  mat.map = n.whiteSrgb; mat.roughnessMap = n.whiteLinear; mat.metalnessMap = n.whiteLinear;
  mat.normalMap = null; mat.aoMap = null; mat.bumpMap = null; mat.needsUpdate = true;
}

function calibrateSingleMaterial(THREE, mat, { n, kind, inWheels, inSprungFenderZone, fenderMat }) {
  if (!mat || !mat.isMeshStandardMaterial) return mat;
  const mName = String(mat.name || '');
  if (GLASS_RE.test(mName) || (mat.transparent && (mat.opacity ?? 1) < 0.96) || /palettematerial006/i.test(mName) && kind === 'tractor') return mat;
  if (PRESERVE_LIGHT_RE.test(mName)) return mat;
  if (SIGN_RE.test(mName)) { mat.roughness = 0.36; mat.metalness = 0.10; mat.envMapIntensity = 0.55; mat.needsUpdate = true; return mat; }
  if (/mudflap/i.test(mName)) { mat.roughness = 0.90; mat.metalness = 0.02; mat.envMapIntensity = 0.25; mat.side = THREE.DoubleSide; mat.needsUpdate = true; return mat; }
  if (inSprungFenderZone || FENDER_RE.test(mName) || /trim_plastic/i.test(mName) || (kind === 'trailer' && /palettematerial002/i.test(mName))) {
    if (fenderMat && !/trim_plastic/i.test(mName)) return fenderMat;
    mat.color?.setHex?.(0x17191e); mat.roughness = 0.85; mat.metalness = 0.03; mat.envMapIntensity = 0.30;
    applyNeutralMaps(mat, n); return mat;
  }
  if (inWheels) {
    if (TIRE_MAT_RE.test(mName)) { mat.color?.setHex?.(0x191b1f); mat.roughness = 0.88; mat.metalness = 0.03; mat.envMapIntensity = 0.25; }
    else { mat.color?.setHex?.(0x969faa); mat.roughness = 0.48; mat.metalness = 0.54; mat.envMapIntensity = 0.62; }
    applyNeutralMaps(mat, n); return mat;
  }
  if (DARK_STEEL_RE.test(mName) || (kind === 'trailer' && /palettematerial00[134]/i.test(mName))) {
    mat.color?.setHex?.(/grille/i.test(mName) ? 0x16191f : 0x262b33);
    mat.roughness = 0.74; mat.metalness = 0.30; mat.envMapIntensity = 0.46; applyNeutralMaps(mat, n); return mat;
  }
  if (MILL_STEEL_RE.test(mName)) {
    const isZinc = /zinc/i.test(mName), isTankBarrel = /lpg|stainless/i.test(mName) && kind === 'trailer';
    if (!isTankBarrel) {
      mat.color?.setHex?.(isZinc ? 0x383d44 : 0x2e343d);
      mat.roughness = 0.76; mat.metalness = 0.28; mat.envMapIntensity = 0.36; applyNeutralMaps(mat, n);
    }
    return mat;
  }
  if (/^(paint_|boxvan_weathered)/i.test(mName)) {
    mat.roughness = 0.70; mat.metalness = 0.20; mat.envMapIntensity = 0.48;
    if (mat.color) { const lum = mat.color.r * 0.299 + mat.color.g * 0.587 + mat.color.b * 0.114; if (lum < 0.04) mat.color.setHex(0x262b33); }
    applyNeutralMaps(mat, n); return mat;
  }
  if (CAB_PAINT_RE.test(mName)) {
    mat.roughness = 0.46; mat.metalness = 0.18; mat.envMapIntensity = 0.60;
    mat.roughnessMap = n.whiteLinear; mat.metalnessMap = n.whiteLinear; mat.needsUpdate = true; return mat;
  }
  if (TEXTURED_DECK_RE.test(mName)) { mat.roughness = 0.84; mat.metalness = 0.04; mat.envMapIntensity = 0.30; mat.needsUpdate = true; return mat; }
  return mat;
}

function splitTractorRearAxleFenders(THREE, { vehicleRoot, chassisSprungGroup, axles, invS, fenderMat }) {
  if (!axles.length) return 0;
  const maxZ = Math.max(...axles.map((a) => a.centerZ));
  const rearAxles = axles.filter((a) => a.centerZ < maxZ - 0.85 * invS);
  if (!rearAxles.length) return 0;
  vehicleRoot.updateMatrixWorld(true);
  const invVeh = new THREE.Matrix4().copy(vehicleRoot.matrixWorld).invert();
  const toVeh = new THREE.Matrix4(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const inRearEnv = (cx, cy, cz) => rearAxles.some((a) => {
    const r = ((a.worldDiameterM || STANDARD_FLEET_TIRE_DIA_M) * invS) * 0.5;
    return Math.abs(cx) >= 0.52 * invS && cy >= 0.06 * invS && cy <= r * 2.42 && Math.abs(cz - a.centerZ) <= r + 0.38 * invS;
  });

  let converted = 0;
  const snapshot = [];
  chassisSprungGroup.traverse((o) => { if (o.isMesh && o.geometry?.attributes?.position) snapshot.push(o); });
  for (const mesh of snapshot) {
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const sig = `${mesh.name || ''} ${mat?.name || ''}`;
    if (GLASS_RE.test(sig) || PRESERVE_LIGHT_RE.test(sig) || SIGN_RE.test(sig) || /mudflap|isSuspension|twistlock/i.test(sig) || mesh.userData?.isIntactWheelAssembly) continue;
    toVeh.multiplyMatrices(invVeh, mesh.matrixWorld);
    const geo = dequantizeGeometryToFloat32(THREE, mesh.geometry);
    mesh.geometry = geo;
    const pos = geo.attributes.position, idx = geo.index;
    const nTri = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
    if (nTri < 4) continue;
    const fTris = [], kTris = [];
    for (let t = 0; t < nTri; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      v0.fromBufferAttribute(pos, i0).applyMatrix4(toVeh); v1.fromBufferAttribute(pos, i1).applyMatrix4(toVeh); v2.fromBufferAttribute(pos, i2).applyMatrix4(toVeh);
      if (inRearEnv((v0.x + v1.x + v2.x) / 3, (v0.y + v1.y + v2.y) / 3, (v0.z + v1.z + v2.z) / 3)) fTris.push(i0, i1, i2);
      else kTris.push(i0, i1, i2);
    }
    if (fTris.length < 12) continue;
    if (fTris.length >= (fTris.length + kTris.length) * 0.72) { mesh.material = fenderMat; converted++; continue; }
    if (!mesh.parent) continue;
    const fMesh = new THREE.Mesh(buildSubsetGeo(THREE, geo, fTris), fenderMat);
    fMesh.name = `${mesh.name || 'chassis'}_RearFender`; fMesh.position.copy(mesh.position); fMesh.quaternion.copy(mesh.quaternion); fMesh.scale.copy(mesh.scale);
    fMesh.castShadow = mesh.castShadow; fMesh.receiveShadow = mesh.receiveShadow; fMesh.userData = { ...mesh.userData, isRearFenderRubber: true };
    const kGeo = buildSubsetGeo(THREE, geo, kTris);
    mesh.geometry = kGeo; geo.dispose?.(); mesh.parent.add(fMesh); converted++;
  }
  return converted;
}

/** Calibrates matte black plastic/rubber fenders and matte/satin structural steel across trucks & trailers (0 stretched barcodes). */
export function calibrateFleetFenderAndSteelMaterials(THREE, { vehicleRoot, chassisSprungGroup, wheelsGroup = null, axles = [], uniformScale = 1.0, deckY = 1.45, kind = 'trailer' } = {}) {
  if (!THREE || !vehicleRoot || !chassisSprungGroup) return { calibratedMaterials: 0, rearFendersConverted: 0 };
  const n = neutralTex(THREE), invS = 1 / Math.max(0.25, Number(uniformScale) || 1.0);
  const fenderMat = makeMatteFenderMat(THREE, n), cloned = new Map();
  let calibratedMaterials = 0;

  const processHost = (host, inWheels) => host?.traverse((obj) => {
    if (!obj.isMesh || obj.userData?.isCADEdge || obj.userData?.isTwistlockHardware) return;
    if (obj.userData?.isSharedTransportCache && obj.geometry) { /* keep shared geo intact unless split */ }
    const mName = String((Array.isArray(obj.material) ? obj.material[0]?.name : obj.material?.name) || '');
    let inFender = !inWheels && (FENDER_RE.test(`${obj.name || ''} ${mName}`) || (kind === 'trailer' && /palettematerial002/i.test(mName)));
    if (kind === 'trailer' && inFender && /palettematerial002/i.test(mName)) {
      if (!obj.geometry?.boundingBox) obj.geometry?.computeBoundingBox?.();
      const bb = obj.geometry?.boundingBox;
      if (bb && bb.min.y > (Number(deckY) - 0.05) * invS) inFender = false;
    }
    const mapOne = (m) => {
      if (!m) return m;
      const cacheKey = `${m.uuid}|${inWheels ? 1 : 0}|${inFender ? 1 : 0}`;
      if (cloned.has(cacheKey)) return cloned.get(cacheKey);
      const copy = m.clone ? m.clone() : m;
      const res = calibrateSingleMaterial(THREE, copy, { n, kind, inWheels, inSprungFenderZone: inFender, fenderMat });
      cloned.set(cacheKey, res); calibratedMaterials++;
      return res;
    };
    obj.material = Array.isArray(obj.material) ? obj.material.map(mapOne) : mapOne(obj.material);
  });

  processHost(chassisSprungGroup, false);
  processHost(wheelsGroup, true);
  const rearFendersConverted = kind === 'tractor' ? splitTractorRearAxleFenders(THREE, { vehicleRoot, chassisSprungGroup, axles, invS, fenderMat }) : 0;
  return { calibratedMaterials, rearFendersConverted };
}
