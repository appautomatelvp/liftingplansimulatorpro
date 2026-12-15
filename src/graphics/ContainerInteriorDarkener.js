// @purpose: Làm tối tự nhiên vật liệu mặt trong lòng Container ISO trong .glb (hạ envMapIntensity=0.18 + receiveShadow=true) để tránh rọi sáng trắng xóa khi bung cửa (SafeLift3D v7.5.1)
import * as THREE from 'three';

const INTERIOR_NAME_RE = /inner|interior|inside|lining|plywood|wood_floor|floor_plank|ceiling|inner_wall|inner_roof|cargo_bay/i;
const EXTERIOR_KEEP_RE = /decal|seal|lock|hinge|corner|casting|twistlock|door_outer|gasket|logo|csc/i;

export function applyContainerInteriorDarkening(root, { category = 'dry' } = {}) {
  if (!root || /flatrack|platform|isotank|tank/i.test(String(category || ''))) return 0;
  let darkenedCount = 0;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const nm = String(obj.name || '');
    if (EXTERIOR_KEEP_RE.test(nm)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const isNamedInterior = INTERIOR_NAME_RE.test(nm);
    const isDoubleSideShell = mats.some((m) => m && m.side === THREE.DoubleSide);
    if (!isNamedInterior && !isDoubleSideShell) return;
    obj.receiveShadow = true;
    const nextMats = mats.map((m) => {
      if (!m || !m.isMaterial || m.userData?.__interiorDarkened) return m;
      const cloned = isNamedInterior ? m.clone() : m;
      if (isNamedInterior) {
        if ('envMapIntensity' in cloned) cloned.envMapIntensity = 0.18;
        if (cloned.color?.multiplyScalar) cloned.color.multiplyScalar(0.56);
        if ('roughness' in cloned) cloned.roughness = Math.min(0.96, Math.max(0.78, cloned.roughness ?? 0.85));
        cloned.userData = { ...(cloned.userData || {}), __interiorDarkened: true };
        darkenedCount++;
      } else if (isDoubleSideShell && 'envMapIntensity' in cloned) {
        cloned.envMapIntensity = Math.min(cloned.envMapIntensity ?? 1.0, 0.78);
        cloned.userData = { ...(cloned.userData || {}), __interiorDarkened: true };
      }
      return cloned;
    });
    obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
  });
  return darkenedCount;
}
