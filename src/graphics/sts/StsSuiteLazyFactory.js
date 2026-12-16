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

function optimizeStsSubAssembly(asmRoot, dynamicSources) {
  if (!asmRoot) return;
  applySelectiveBackfaceAndMicroShadow(THREE, asmRoot, { forceClosedPrimitives: true, roleTag: 'sts' });
  const excludeSet = collectDynamicExcludeSet(dynamicSources);
  const staticHost = asmRoot.getObjectByName?.('01_STS_MainFrame_Fixed') || asmRoot;
  batchStaticSiblingMeshes(staticHost, { THREE, excludeSet });
}

export function ensureStsFamilyBuilt(parts, builtFamilies, group, mats, fleet, withHb, mode) {
  builtFamilies.add(fleet);
  if ((fleet === 'twin_sts' || fleet === 'ohf') && !parts.twinSpreader) {
    parts.twinSpreader = buildSTSSpreaderRig(mats, { hasTwinLift: true, tandemSide: 0, name: '01_STS_TwinLift_Spreader' });
    optimizeStsSubAssembly(parts.twinSpreader.root, [parts.twinSpreader.arms, parts.twinSpreader.rods, parts.twinSpreader.chains, parts.twinSpreader.outerTwistlocks, parts.twinSpreader.innerTwistlocks, parts.twinSpreader.flippers, parts.twinSpreader.twinSystem]);
    group.add(parts.twinSpreader.root);
  }
  if (fleet === 'single_sts' && !parts.singleSpreader) {
    parts.singleSpreader = buildSTSSpreaderRig(mats, { hasTwinLift: false, tandemSide: 0, name: '01_STS_SingleLift_Spreader' });
    optimizeStsSubAssembly(parts.singleSpreader.root, [parts.singleSpreader.arms, parts.singleSpreader.rods, parts.singleSpreader.chains, parts.singleSpreader.outerTwistlocks, parts.singleSpreader.innerTwistlocks, parts.singleSpreader.flippers]);
    group.add(parts.singleSpreader.root);
  }
  if (fleet === 'tandem_sts' && !parts.tandemLeft) {
    parts.tandemLeft = buildSTSSpreaderRig(mats, { hasTwinLift: true, tandemSide: -1, name: '01A_STS_Tandem_Spreader_Left' });
    parts.tandemRight = buildSTSSpreaderRig(mats, { hasTwinLift: true, tandemSide: 1, name: '01B_STS_Tandem_Spreader_Right' });
    optimizeStsSubAssembly(parts.tandemLeft.root, [parts.tandemLeft.arms, parts.tandemLeft.rods, parts.tandemLeft.chains, parts.tandemLeft.outerTwistlocks, parts.tandemLeft.innerTwistlocks, parts.tandemLeft.flippers, parts.tandemLeft.twinSystem]);
    optimizeStsSubAssembly(parts.tandemRight.root, [parts.tandemRight.arms, parts.tandemRight.rods, parts.tandemRight.chains, parts.tandemRight.outerTwistlocks, parts.tandemRight.innerTwistlocks, parts.tandemRight.flippers, parts.tandemRight.twinSystem]);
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
    optimizeStsSubAssembly(parts.headblockSingle, [parts.headblockSingle.userData?.twistlocks, parts.headblockSingle.userData?.sheaves, parts.headblockSingle.userData?.hoistRopesGroup]);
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
    optimizeStsSubAssembly(parts.headblockTandemLeft, [parts.headblockTandemLeft.userData?.twistlocks, parts.headblockTandemLeft.userData?.sheaves, parts.headblockTandemLeft.userData?.hoistRopesGroup]);
    optimizeStsSubAssembly(parts.headblockTandemRight, [parts.headblockTandemRight.userData?.twistlocks, parts.headblockTandemRight.userData?.sheaves, parts.headblockTandemRight.userData?.hoistRopesGroup]);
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
    if (o.geometry && typeof o.geometry.dispose === 'function') {
      try { o.geometry.dispose(); } catch (_) {}
    }
    const list = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    list.forEach((m) => {
      if (!m || sharedSet?.has(m)) return;
      if (m.map && typeof m.map.dispose === 'function') { try { m.map.dispose(); } catch (_) {} }
      if (typeof m.dispose === 'function') { try { m.dispose(); } catch (_) {} }
    });
  });
}
