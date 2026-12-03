// @purpose: Dựng 4/8 chốt gù Twistlock ISO và vòng đời cụm đồ họa Headblock + 8 sợi cáp tời cho Ngáng STS

export const STS_HB_VIS_LOCALS = [
  [0.42, 0.48, 0.26], [-0.42, 0.48, 0.26], [-0.42, 0.48, -0.26], [0.42, 0.48, -0.26],
  [0.56, 0.48, 0.14], [-0.56, 0.48, 0.14], [-0.56, 0.48, -0.14], [0.56, 0.48, -0.14]
];

export function isStsDirectAttach(state) {
  return state?.beamType === 'container_spreader' && (state?.stsAttachMode || 'direct') !== 'cable';
}

export function addIsoTwistlockFeet(parent, halfX, halfZ, yTop, isTwin = false, { THREE, MATS }) {
  const steel = MATS.darkSteel || MATS.gunmetal || new THREE.MeshStandardMaterial({ color: 0x374151 });
  const pinMat = steel.clone ? steel.clone() : steel;
  const hSrc = MATS.spreaderYellow || MATS.yellowHazard || pinMat;
  const housingMat = hSrc.clone ? hSrc.clone() : hSrc;
  const feet = new THREE.Group();
  feet.name = 'ISO_Twistlock_Feet';

  const makeFoot = (name, x, z) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, yTop, z);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), housingMat);
    pad.position.y = 0.02;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.12, 12), pinMat);
    pin.position.y = -0.08;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, 0.05, 10), pinMat);
    tip.position.y = -0.165;
    g.add(pad, pin, tip);
    return g;
  };

  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    feet.add(makeFoot(`Twistlock_${i}`, sx * halfX, sz * halfZ));
  });
  if (isTwin) {
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
      feet.add(makeFoot(`Twistlock_Twin_Center_${i}`, sx * 0.1405, sz * halfZ));
    });
  }

  feet.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.userData.gearKind = 'member';
    o.userData.memberId = 'spreader_main';
    o.userData.memberBody = true;
  });
  parent.add(feet);
  return feet;
}

export function ensureStsHeadblockVisual({ THREE, RIG, scene, phy }) {
  if (phy._stsHbVis && phy._stsHbVis.root && phy._stsHbVis.root.parent) return phy._stsHbVis;
  if (RIG && RIG.buildBrommaHeadblockVisual) {
    const vis = RIG.buildBrommaHeadblockVisual(THREE);
    scene.add(vis.root);
    phy._stsHbVis = vis;
    return phy._stsHbVis;
  }
  const root = new THREE.Group();
  root.name = 'STS_HeadblockVisual';
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.38 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.45 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.28, 0.85), blockMat);
  block.castShadow = true;
  root.add(block);
  const ropes = [];
  const ropeGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 6);
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(ropeGeo, ropeMat);
    mesh.castShadow = true;
    root.add(mesh);
    ropes.push(mesh);
  }
  scene.add(root);
  phy._stsHbVis = { root, block, ropes, ropeGeo };
  return phy._stsHbVis;
}

export function clearStsHeadblockVisual({ phy }) {
  const vis = phy._stsHbVis;
  if (!vis || !vis.root) return;
  if (vis.root.parent) vis.root.parent.remove(vis.root);
  vis.ropes.forEach((m) => { if (m.geometry && m.geometry !== vis.ropeGeo) m.geometry.dispose(); });
  if (vis.ropeGeo) vis.ropeGeo.dispose();
  if (vis.block && vis.block.geometry) vis.block.geometry.dispose();
  phy._stsHbVis = null;
}

export function updateStsHeadblockVisual({ THREE, RIG, scene, state, phy }) {
  if (state.beamType !== 'container_spreader') {
    if (phy._stsHbVis?.root) phy._stsHbVis.root.visible = false;
    return;
  }
  const b = (phy.beams || [])[0];
  if (!b || !b.x) {
    if (phy._stsHbVis?.root) phy._stsHbVis.root.visible = false;
    return;
  }
  const vis = ensureStsHeadblockVisual({ THREE, RIG, scene, phy });
  vis.root.visible = true;
  if (RIG && RIG.syncStsHeadblockHoistRopes) {
    RIG.syncStsHeadblockHoistRopes(vis, b.x, b.q, phy.hookPos, RIG.BROMMA_SHEAVE_LOCALS || STS_HB_VIS_LOCALS);
    return;
  }
  const q = b.q || new THREE.Quaternion();
  vis.block.position.copy(new THREE.Vector3(0, 0.92, 0).applyQuaternion(q).add(b.x));
  vis.block.quaternion.copy(q);
}
