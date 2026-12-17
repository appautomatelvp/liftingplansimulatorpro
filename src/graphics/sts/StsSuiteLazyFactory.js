// @purpose: Helper dựng lười từng dòng thiết bị QC/STS, đo hộp bao thật, đếm shadowCasters & dọn VRAM không phá hỏng Singleton PBR
import * as THREE from 'three';
import { STS_SUITE_SPECS } from '../../core/sts/StsSuiteSpecs.js';
import { buildHeadblockAssembly } from './StsHeadblockBuilder.js';
import { buildTandemSeparatorBridge } from './StsTandemBridgeBuilder.js';
import { buildSTSSpreaderRig } from './StsSpreaderRigBuilder.js';
import { createOhfManager } from './StsOhfBuilder.js';
import { buildCargoHookBeam } from './StsHookBeamBuilder.js';
import { applySelectiveBackfaceAndMicroShadow } from '../InteriorPolygonPrunerAndCuller.js';
import { batchStaticSiblingMeshes, collectDynamicExcludeSet } from '../RigidGroupStaticBatcher.js';

function batchStsStaticTree(node, excludeSet) {
  if (!node || excludeSet.has(node) || !node.children?.length) return;
  for (let i = 0; i < node.children.length; i++) {
    const ch = node.children[i];
    if (ch && !ch.isMesh && !excludeSet.has(ch)) batchStsStaticTree(ch, excludeSet);
  }
  batchStaticSiblingMeshes(node, { THREE, excludeSet, preserveSubMeshBoxes: true, allowStaticVehicleParts: true });
}

function optimizeStsSubAssembly(asmRoot, dynamicSources) {
  if (!asmRoot) return;
  applySelectiveBackfaceAndMicroShadow(THREE, asmRoot, { forceClosedPrimitives: true, roleTag: 'sts' });
  const excludeSet = collectDynamicExcludeSet(dynamicSources);
  batchStsStaticTree(asmRoot, excludeSet);
}

const spreaderDynamicList = (sp) => [
  sp.rods, sp.chains, sp.outerTwistlocks, sp.innerTwistlocks,
  Object.values(sp.flippers || {}).map((p) => p?.parent || p),
  sp.twinSystem?.sepRods?.L?.rod, sp.twinSystem?.sepRods?.R?.rod
];

export function ensureStsFamilyBuilt(parts, builtFamilies, group, mats, fleet, withHb, mode) {
  builtFamilies.add(fleet);
  if ((fleet === 'twin_sts' || fleet === 'ohf') && !parts.twinSpreader) {
    parts.twinSpreader = buildSTSSpreaderRig(mats, { hasTwinLift: true, tandemSide: 0, name: '01_STS_TwinLift_Spreader' });
    optimizeStsSubAssembly(parts.twinSpreader.root, spreaderDynamicList(parts.twinSpreader));
    group.add(parts.twinSpreader.root);
  }
  if (fleet === 'single_sts' && !parts.singleSpreader) {
    parts.singleSpreader = buildSTSSpreaderRig(mats, { hasTwinLift: false, tandemSide: 0, name: '01_STS_SingleLift_Spreader' });
    optimizeStsSubAssembly(parts.singleSpreader.root, spreaderDynamicList(parts.singleSpreader));
    group.add(parts.singleSpreader.root);
  }
  if (fleet === 'tandem_sts' && !parts.tandemLeft) {
    parts.tandemLeft = buildSTSSpreaderRig(mats, { hasTwinLift: true, tandemSide: -1, name: '01A_STS_Tandem_Spreader_Left' });
    parts.tandemRight = buildSTSSpreaderRig(mats, { hasTwinLift: true, tandemSide: 1, name: '01B_STS_Tandem_Spreader_Right' });
    optimizeStsSubAssembly(parts.tandemLeft.root, spreaderDynamicList(parts.tandemLeft));
    optimizeStsSubAssembly(parts.tandemRight.root, spreaderDynamicList(parts.tandemRight));
    group.add(parts.tandemLeft.root, parts.tandemRight.root);
  }
  if (fleet === 'ohf' && !parts.ohfManager) {
    parts.ohfManager = createOhfManager(mats, mode || '40ft');
    group.add(parts.ohfManager.group);
  }
  if (fleet === 'hook_beam' && !parts.cargoBeam) {
    parts.cargoBeam = buildCargoHookBeam(mats);
    group.add(parts.cargoBeam.group);
  }
  if ((fleet === 'headblock' || (withHb && fleet !== 'tandem_sts')) && !parts.headblockSingle) {
    parts.headblockSingle = buildHeadblockAssembly(mats, false, {
      name: '00_STS_Headblock_Single', ladderSide: 1, spec: STS_SUITE_SPECS.headblock
    });
    optimizeStsSubAssembly(parts.headblockSingle, [parts.headblockSingle.userData?.twistlocks, parts.headblockSingle.userData?.sheaves]);
    group.add(parts.headblockSingle);
  }
  if (fleet === 'tandem_sts' && withHb && !parts.headblockTandemGroup) {
    parts.headblockTandemGroup = new THREE.Group();
    parts.headblockTandemGroup.name = '00_STS_Tandem_Dual_Headblock_System';
    parts.headblockTandemLeft = buildHeadblockAssembly(mats, false, {
      name: '00A_STS_Tandem_Headblock_Left', ladderSide: -1, spec: STS_SUITE_SPECS.tandem_headblock
    });
    parts.headblockTandemRight = buildHeadblockAssembly(mats, false, {
      name: '00B_STS_Tandem_Headblock_Right', ladderSide: 1, spec: STS_SUITE_SPECS.tandem_headblock
    });
    optimizeStsSubAssembly(parts.headblockTandemLeft, [parts.headblockTandemLeft.userData?.twistlocks, parts.headblockTandemLeft.userData?.sheaves]);
    optimizeStsSubAssembly(parts.headblockTandemRight, [parts.headblockTandemRight.userData?.twistlocks, parts.headblockTandemRight.userData?.sheaves]);
    parts.tandemBridge = buildTandemSeparatorBridge(mats);
    parts.headblockTandemGroup.add(parts.headblockTandemLeft, parts.headblockTandemRight, parts.tandemBridge.group);
    group.add(parts.headblockTandemGroup);
  }
}

export function measureTrueWorldBounds(obj) {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
  });
  return box;
}

export function countVisibleShadowCasters(root) {
  let count = 0;
  const visit = (obj) => {
    if (!obj || !obj.visible) return;
    if (obj.isMesh && obj.castShadow) count += 1;
    for (let i = 0; i < obj.children.length; i++) visit(obj.children[i]);
  };
  visit(root);
  return count;
}

export function disposeStsGroupKeepSharedMats(root, sharedSet) {
  root.traverse((o) => {
    if (o.geometry && !o.geometry.userData?.isSharedBrandGeo && typeof o.geometry.dispose === 'function') {
      try { o.geometry.dispose(); } catch (_) {}
    }
    const list = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    list.forEach((m) => {
      if (!m || m.userData?.isSharedBrandMat || sharedSet?.has(m)) return;
      if (m.map && typeof m.map.dispose === 'function') { try { m.map.dispose(); } catch (_) {} }
      if (typeof m.dispose === 'function') { try { m.dispose(); } catch (_) {} }
    });
  });
}
