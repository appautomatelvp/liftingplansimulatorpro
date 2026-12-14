// @purpose: Điều phối mỏng giữa vật lý beam và Headblock 1:1 mới trong StsSuiteAssembler (đã xóa 100% Headblock/chân gù STS cũ)

export const STS_HB_VIS_LOCALS = [
  [0.42, 0.48, 0.26], [-0.42, 0.48, 0.26], [-0.42, 0.48, -0.26], [0.42, 0.48, -0.26],
  [0.56, 0.48, 0.14], [-0.56, 0.48, 0.14], [-0.56, 0.48, -0.14], [0.56, 0.48, -0.14]
];

export function isStsDirectAttach(state) {
  if (state?.beamType !== 'container_spreader') return false;
  const f = state?.stsFleetFamily || 'twin_sts';
  if (f === 'hook_beam' || f === 'headblock') return false;
  return (state?.stsAttachMode || 'direct') !== 'cable';
}

// Giữ helper chốt gù tối giản chỉ cho các dầm khung đa năng không phải STS (MultiBeamMeshBuilder)
export function addIsoTwistlockFeet(parent, halfX, halfZ, yTop, isTwin = false, { THREE, MATS }) {
  const steel = MATS.darkSteel || MATS.gunmetal || new THREE.MeshStandardMaterial({ color: 0x374151 });
  const feet = new THREE.Group();
  feet.name = 'ISO_Twistlock_Feet';
  const makeFoot = (name, x, z) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, yTop, z);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.12, 10), steel);
    pin.position.y = -0.08;
    g.add(pin);
    return g;
  };
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => feet.add(makeFoot(`Twistlock_${i}`, sx * halfX, sz * halfZ)));
  if (isTwin) {
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => feet.add(makeFoot(`Twistlock_Twin_Center_${i}`, sx * 0.1405, sz * halfZ)));
  }
  parent.add(feet);
  return feet;
}

export function ensureStsHeadblockVisual({ phy }) {
  // 0 mesh Headblock cũ được dựng ngoài scene: Headblock 1:1 mới đã nằm trọn trong StsSuiteAssembler!
  clearStsHeadblockVisual({ phy });
  return null;
}

export function clearStsHeadblockVisual({ phy }) {
  const vis = phy?._stsHbVis;
  if (!vis || !vis.root) return;
  if (vis.root.parent) vis.root.parent.remove(vis.root);
  if (Array.isArray(vis.ropes)) vis.ropes.forEach((m) => { if (m?.geometry && m.geometry !== vis.ropeGeo) m.geometry.dispose(); });
  if (vis.ropeGeo) vis.ropeGeo.dispose();
  if (vis.block?.geometry) vis.block.geometry.dispose();
  phy._stsHbVis = null;
}

export function updateStsHeadblockVisual({ state, phy }) {
  clearStsHeadblockVisual({ phy });
  if (state?.beamType !== 'container_spreader') return;
  const b = (phy?.beams || [])[0];
  const suite = b?.group?.userData?.stsSuiteHandle || b?.group?.userData?.isoStsHandle;
  if (!suite || typeof suite.syncHoistMotion !== 'function') return;
  const hoistY = Math.max(0, (b.x?.y || 0) - 2.6);
  suite.syncHoistMotion(hoistY);
}
