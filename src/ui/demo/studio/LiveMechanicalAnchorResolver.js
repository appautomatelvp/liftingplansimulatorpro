// @purpose: Định vị tọa độ thế giới 3D thời gian thực cho từng chi tiết cơ khí (gù Twistlock, bầu hơi, ma ní 1-DOF, Flipper, mặt bích Modular, đai tàu, đà kê gỗ) không traverse ở 60Hz
import * as THREE from 'three';

const _wp = new THREE.Vector3();
const _best = new THREE.Vector3();

const BUCKET_MATCHERS = Object.freeze({
  trailerTwistlocks: /ForgedTwistlock_|TwistlockRotPivot_/i,
  suspension: /FifthWheelCouplingPlate_/i,
  tipper: /TipperSubframePivot/i,
  flippers: /Flipper_Corner_|Flipper_EndFace_/i,
  stsTwistlocks: /ISO_Twistlock_Unit|Twistlock_Rotary_Head/i,
  ohf: /OHF_Main_Structure/i,
  headblock: /00_STS_Headblock_Assembly|00_STS_Tandem_Headblock_Assembly|DIN15402B_Ramshorn_Hook_Swivel_Pivot/i,
  hookBlock: /Hook_Spring_Safety_Latch|Master_Sub_Links_Pair|HookBlock/i,
  shackles: /Safety_Bolt_Pin|Grooved_Teardrop_Thimble|Chain_Hammerlock_Coupler|Padeye_Main_Lug_Plate/i,
  modularFlanges: /Modular_Bolted_Flange_Joint|Modular_End_Flange|Modular_Forged_Drop_Link/i,
  boatCradle: /Belly_Band_Hull_Wear_Pad/i,
  doorPlate: /DynamicDataPlateFace/i
});

function createEmptyIndex() {
  const idx = {};
  for (const k of Object.keys(BUCKET_MATCHERS)) idx[k] = [];
  idx.cargoRoot = null;
  idx.spreaderRoot = null;
  idx.hookRoot = null;
  idx.dunnageRoot = null;
  idx.fleetRoot = null;
  return idx;
}

function pickNearestWorldPos(arr, camPos, fallback) {
  if (!arr || !arr.length) return { obj: null, found: false, pt: fallback };
  let bestObj = null, bestD2 = Infinity;
  for (let i = 0; i < arr.length; i++) {
    const o = arr[i];
    if (!o || o.visible === false || !o.parent) continue;
    o.getWorldPosition(_wp);
    const dx = _wp.x - (camPos?.x ?? 10);
    const dy = _wp.y - (camPos?.y ?? 4);
    const dz = _wp.z - (camPos?.z ?? 10);
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bestD2) { bestD2 = d2; bestObj = o; _best.copy(_wp); }
  }
  if (!bestObj) return { obj: null, found: false, pt: fallback };
  return { obj: bestObj, found: true, pt: { x: _best.x, y: _best.y, z: _best.z } };
}

/** Zero-Alloc 60Hz resolver backed by 1-shot scene indexing on Demo start / rebuild. */
export function createLiveMechanicalAnchorResolver() {
  let idx = createEmptyIndex();
  let dirty = true;
  const _out = {
    anchorId: 'FULL_RIG_HERO_CONTEXT',
    point: { x: 0, y: 2.0, z: 0 },
    radiusM: 4.5,
    targetObject: null,
    attachedObject: null,
    allowSelfTarget: true,
    foundLiveMesh: false
  };

  const indexScene = ({ scene = null, win = null } = {}) => {
    idx = createEmptyIndex();
    idx.cargoRoot = scene?.getObjectByName?.('Cargo_Payload_Root') || win?.cargoRootGroup || win?.__LIFTING_RUNTIME__?.cargoRootGroup || null;
    idx.spreaderRoot = scene?.getObjectByName?.('Spreader_Beam_Assembly') || scene?.getObjectByName?.('Spreader_Beam') || scene?.getObjectByName?.('STS_Spreader_Beam') || win?.spreaderRootGroup || win?.__LIFTING_RUNTIME__?.spreaderRootGroup || null;
    idx.hookRoot = scene?.getObjectByName?.('hoistFall0')?.parent || win?.hookAssemblyGroup || win?.__LIFTING_RUNTIME__?.hookAssemblyGroup || null;
    idx.dunnageRoot = win?.dunnageGroup || scene?.getObjectByName?.('DunnageSiteAssembly') || null;
    idx.fleetRoot = scene?.getObjectByName?.('SafeLiftTransportFleetGroup') || null;

    const visit = (obj) => {
      if (!obj) return;
      const name = String(obj.name || '');
      if (name) {
        if (!idx.dunnageRoot && /dunnage|cribbing/i.test(name)) idx.dunnageRoot = obj.parent || obj;
        if (!idx.hookRoot && /Swivel_Hook|Master_Link/i.test(name) && obj.parent) {
          idx.hookRoot = obj.parent.name && /hook/i.test(obj.parent.name) ? obj.parent : (obj.parent.parent || obj.parent);
        }
        for (const [bucket, re] of Object.entries(BUCKET_MATCHERS)) {
          if (re.test(name) && idx[bucket].length < 48) idx[bucket].push(obj);
        }
      }
      const ch = obj.children;
      if (Array.isArray(ch)) {
        for (let i = 0; i < ch.length; i++) visit(ch[i]);
      }
    };
    if (scene) visit(scene);
    else {
      visit(idx.cargoRoot); visit(idx.spreaderRoot); visit(idx.hookRoot);
      visit(idx.dunnageRoot); visit(idx.fleetRoot);
    }
    dirty = false;
    return idx;
  };

  const resolveAnchor = (anchorId, { state = null, phy = null, layout = null, cameraPos = null, targetRadiusM = 1.4, scene = null, win = null } = {}) => {
    if (dirty && (scene || win)) indexScene({ scene, win });
    const L = Math.max(1.8, Number(state?.L) || 12.192);
    const W = Math.max(1.2, Number(state?.W) || 2.438);
    const H = Math.max(1.0, Number(state?.H) || 2.591);
    const supY = Number(state?.transportSupportY) || 0;
    const cX = Number(phy?.cargoPos?.x) || 0;
    const cY = Number(phy?.cargoPos?.y) || (supY + H * 0.5);
    const cZ = Number(phy?.cargoPos?.z) || 0;
    const hX = Number(phy?.hookPos?.x ?? cX);
    const hY = Number(phy?.hookPos?.y) || (cY + H * 0.5 + 3.6);
    const hZ = Number(phy?.hookPos?.z ?? cZ);
    const rigs = Array.isArray(layout?.rigs) ? layout.rigs : [];
    const rigA = rigs.find((r) => r.rigId === 'A') || rigs[0] || null;
    const rigB = rigs.find((r) => r.rigId === 'B') || null;
    const activeRig = Math.abs(cZ - (rigB?.transform?.rigPos?.[2] ?? 999)) < 1.5 ? (rigB || rigA) : rigA;

    let res = null;
    let attachedObject = null;
    const cam = cameraPos || { x: cX + 8, y: cY + 3, z: cZ + 8 };
    const sx = cam.x >= cX ? 1 : -1;
    const sz = cam.z >= cZ ? 1 : -1;

    if (anchorId === 'FLIPPER_VSCOOP_GUIDE') {
      res = pickNearestWorldPos(idx.flippers, cam, { x: cX + L * 0.44, y: cY + H * 0.52, z: cZ + W * 0.48 });
      if (!res.obj) res.obj = idx.spreaderRoot;
      attachedObject = idx.spreaderRoot;
    } else if (anchorId === 'STS_TWISTLOCK_HEAD') {
      res = pickNearestWorldPos(idx.stsTwistlocks, cam, { x: cX + L * 0.44, y: cY + H * 0.54, z: cZ + W * 0.46 });
      if (!res.obj) res.obj = idx.spreaderRoot;
      attachedObject = idx.spreaderRoot;
    } else if (anchorId === 'OHF_CLEARANCE_FRAME') {
      res = pickNearestWorldPos(idx.ohf, cam, { x: cX, y: cY + H * 0.5 + 1.0, z: cZ });
      res.obj = idx.spreaderRoot || res.obj;
      attachedObject = idx.cargoRoot;
    } else if (anchorId === 'SHACKLE_THIMBLE_PADEYE') {
      res = pickNearestWorldPos(idx.shackles, cam, { x: cX + sx * L * 0.36, y: cY + H * 0.52, z: cZ + sz * W * 0.42 });
      res.obj = res.obj?.parent || idx.cargoRoot;
      attachedObject = idx.cargoRoot;
    } else if (anchorId === 'HOOK_BLOCK_LATCH_SHEAVE') {
      res = pickNearestWorldPos(idx.hookBlock, cam, { x: hX, y: Math.max(0.8, hY - 0.35), z: hZ });
      res.obj = idx.hookRoot || res.obj?.parent?.parent || res.obj?.parent || idx.spreaderRoot;
      attachedObject = idx.spreaderRoot || idx.cargoRoot;
    } else if (anchorId === 'MODULAR_FLANGE_DROPLINK') {
      res = pickNearestWorldPos(idx.modularFlanges, cam, { x: hX + sx * L * 0.28, y: Math.max(1.2, hY - 1.6), z: hZ });
      if (!res.obj) res.obj = idx.spreaderRoot;
      attachedObject = idx.spreaderRoot;
    } else if (anchorId === 'HBEAM_SPREADER_LUGS') {
      res = { obj: idx.spreaderRoot, found: Boolean(idx.spreaderRoot), pt: { x: hX, y: Math.max(1.2, hY - 1.7), z: hZ } };
      attachedObject = idx.spreaderRoot || idx.cargoRoot;
    } else if (anchorId === 'BOAT_BELLY_VCRADLE') {
      res = pickNearestWorldPos(idx.boatCradle, cam, { x: cX + sx * L * 0.16, y: Math.max(0.45, cY - H * 0.24), z: cZ + sz * W * 0.48 });
      if (!res.obj) res.obj = idx.cargoRoot;
      attachedObject = idx.cargoRoot;
    } else if (anchorId === 'TRAILER_TWISTLOCK_NEAREST') {
      const rx = activeRig?.transform?.rigPos?.[0] ?? cX;
      const ry = activeRig?.transform?.deckY ?? supY;
      const rz = activeRig?.transform?.rigPos?.[2] ?? cZ;
      res = pickNearestWorldPos(idx.trailerTwistlocks, cam, { x: rx + L * 0.46, y: ry + 0.06, z: rz + sz * W * 0.45 });
      if (!res.obj) res.obj = idx.fleetRoot;
      attachedObject = idx.fleetRoot;
    } else if (anchorId === 'AIR_BELLOWS_AND_FIFTH_WHEEL') {
      const rx = activeRig?.transform?.rigPos?.[0] ?? cX;
      const rz = activeRig?.transform?.rigPos?.[2] ?? cZ;
      res = pickNearestWorldPos(idx.suspension, cam, { x: rx - 2.4, y: 0.68, z: rz + sz * 1.08 });
      if (!res.obj) res.obj = idx.fleetRoot;
      attachedObject = idx.fleetRoot;
    } else if (anchorId === 'TIPPER_HYDRAULIC_RAM') {
      const rx = rigA?.transform?.rigPos?.[0] ?? cX;
      const rz = rigA?.transform?.rigPos?.[2] ?? cZ;
      res = pickNearestWorldPos(idx.tipper, cam, { x: rx + L * 0.25, y: 1.45, z: rz + sz * 0.85 });
      if (!res.obj) res.obj = idx.fleetRoot;
      attachedObject = idx.fleetRoot;
    } else if (anchorId === 'CHASSIS_BOLSTER_TRACK') {
      const tgt = rigB || rigA;
      res = { obj: idx.fleetRoot, found: Boolean(idx.fleetRoot), pt: { x: tgt?.transform?.rigPos?.[0] ?? cX, y: (tgt?.transform?.deckY ?? 1.45) + 0.22, z: tgt?.transform?.rigPos?.[2] ?? cZ } };
    } else if (anchorId === 'DUNNAGE_CLEARANCE_GAP' || anchorId === 'YARD_CORNER_LANDING_PAD') {
      res = {
        obj: idx.dunnageRoot || idx.cargoRoot,
        found: Boolean(idx.dunnageRoot),
        pt: { x: cX + sx * L * 0.36, y: Math.max(0.20, cY - H * 0.5 + 0.06), z: cZ + sz * W * 0.46 }
      };
      attachedObject = idx.cargoRoot;
    } else if (anchorId === 'ISO_DOOR_CSC_SEAL') {
      res = pickNearestWorldPos(idx.doorPlate, cam, { x: cX + L * 0.49, y: cY, z: cZ });
      if (!res.obj) res.obj = idx.cargoRoot;
      attachedObject = idx.cargoRoot;
    } else if (anchorId === 'REEFER_MACHINERY_FRONT') {
      res = { obj: idx.cargoRoot, found: Boolean(idx.cargoRoot), pt: { x: cX - L * 0.48, y: cY, z: cZ } };
    } else if (anchorId === 'TANK_BARREL_FRAME_WALKWAY' || anchorId === 'OOG_LASHING_AND_HEADROOM') {
      res = { obj: idx.cargoRoot, found: Boolean(idx.cargoRoot), pt: { x: cX, y: cY + (anchorId === 'OOG_LASHING_AND_HEADROOM' ? H * 0.35 : 0.1), z: cZ } };
      if (anchorId === 'OOG_LASHING_AND_HEADROOM') attachedObject = idx.spreaderRoot;
    } else if (anchorId === 'COG_TILT_PIVOT') {
      res = { obj: idx.cargoRoot, found: Boolean(idx.cargoRoot), pt: { x: cX, y: Math.max(0.8, cY), z: cZ } };
    } else {
      res = { obj: idx.cargoRoot, found: Boolean(idx.cargoRoot), pt: { x: cX, y: Math.max(1.4, (cY + hY) * 0.45), z: cZ + (rigB ? rigB.transform.rigPos[2] * 0.35 : 0) } };
    }

    const isOuterFaceAnchor = anchorId === 'ISO_DOOR_CSC_SEAL' || anchorId === 'REEFER_MACHINERY_FRONT';
    _out.anchorId = anchorId;
    _out.point.x = +Number(res.pt.x || 0).toFixed(4);
    _out.point.y = +Math.max(0.18, Number(res.pt.y || 0)).toFixed(4);
    _out.point.z = +Number(res.pt.z || 0).toFixed(4);
    _out.radiusM = Math.max(0.45, Number(targetRadiusM) || 1.4);
    _out.targetObject = res.obj || null;
    _out.attachedObject = attachedObject || null;
    _out.allowSelfTarget = Boolean(res.obj) && (!isOuterFaceAnchor || Boolean(res.found));
    _out.foundLiveMesh = Boolean(res.found);
    return _out;
  };

  return {
    indexScene,
    markDirty() { dirty = true; },
    resolveAnchor,
    getIndexCounts() {
      const counts = {};
      for (const k of Object.keys(BUCKET_MATCHERS)) counts[k] = idx[k].length;
      return counts;
    }
  };
}
