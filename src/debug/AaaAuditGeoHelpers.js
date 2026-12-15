// @purpose: Hàm hình học 3D phụ trợ cho AaaSubMeshAndJointAuditor (Box3 sạch, phân loại vùng thịt moóc, chốt-lỗ ma ní & đâm má thép)
const EXCLUDE_CARGO_RX = /Center_of_Gravity|Tension_Force_Vector|Pad_Eye_Lug_Plate|Shackle_Hardware|CoGAxis|CogFace|MaritimeTag|MaritimeDecal|BoltSeal|HangingTag|IsoAnatomy|decal_|Placard|DoorSeal/i;

export const TW_SPAN_BY_L = (L) => (L >= 13.0 ? 13.509 : (L >= 9.0 ? 11.985 : 5.853));

export function getCleanCargoBox(THREE, scene) {
  const root = scene?.getObjectByName?.('Cargo_Payload_Root');
  if (!root || !root.visible) return null;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3(), mb = new THREE.Box3();
  const visit = (o) => {
    if (!o || !o.visible || o.userData?.isDoorAttachedTag || o.userData?.isMaritimeTag || EXCLUDE_CARGO_RX.test(o.name || '')) return;
    if (o.isMesh && o.geometry && o.userData?.gearKind !== 'shackle') {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.geometry.boundingBox) {
        mb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        if (Number.isFinite(mb.min.y)) box.union(mb);
      }
    }
    if (o.children) for (let i = 0; i < o.children.length; i++) visit(o.children[i]);
  };
  visit(root);
  return box.isEmpty() ? null : box;
}

export function getCleanCargoMeshBoxes(THREE, scene) {
  const root = scene?.getObjectByName?.('Cargo_Payload_Root');
  if (!root || !root.visible) return [];
  root.updateMatrixWorld(true);
  const boxes = [];
  const visit = (o) => {
    if (!o || !o.visible || o.userData?.isDoorAttachedTag || o.userData?.isMaritimeTag || EXCLUDE_CARGO_RX.test(o.name || '')) return;
    if (o.isMesh && o.geometry && o.userData?.gearKind !== 'shackle') {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.geometry.boundingBox) {
        const b = new THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        if (!b.isEmpty() && Number.isFinite(b.min.y)) boxes.push(b);
      }
    }
    if (o.children) for (let i = 0; i < o.children.length; i++) visit(o.children[i]);
  };
  visit(root);
  return boxes;
}

export function classifyTrailerPart(mesh, v, trBox, deckY, cargoBox) {
  const nm = `${mesh.name || ''} ${mesh.parent?.name || ''}`.toLowerCase();
  if (/tipper|piston|cylinder|hinge/.test(nm)) return 'tipper_frame';
  if (/headboard|bulkhead|front_wall/.test(nm)) return 'headboard';
  if (/gooseneck|neck|kingpin/.test(nm)) return 'gooseneck';
  if (/ramp|beavertail/.test(nm)) return 'rear_ramp';
  if (/wheel|tire|tyre|fender|mudguard|axle/.test(nm)) return 'fender_wheel';
  if (/gate|dropside|rail|stake|bolster|funnel/.test(nm)) return 'side_rail_or_gate';
  const trCx = (trBox.min.x + trBox.max.x) * 0.5;
  if (v.x >= cargoBox.max.x - 0.9 && v.y > deckY + 0.30) return 'headboard';
  if (v.x > trCx + 1.6 && v.y > deckY + 0.08) return 'gooseneck';
  if (v.x < trCx - 2.2 && v.y > deckY + 0.14) return 'rear_ramp';
  if (Math.abs(v.z - (cargoBox.min.z + cargoBox.max.z) * 0.5) > (cargoBox.max.z - cargoBox.min.z) * 0.42 && v.y > deckY + 0.06) return 'side_rail_or_gate';
  if (v.y < deckY + 0.28 && Math.abs(v.z) > 0.85) return 'fender_wheel';
  return 'chassis_meat';
}

export function distPointToBoxMm(pt, box) {
  const cx = Math.max(box.min.x, Math.min(box.max.x, pt.x));
  const cy = Math.max(box.min.y, Math.min(box.max.y, pt.y));
  const cz = Math.max(box.min.z, Math.min(box.max.z, pt.z));
  return +(Math.hypot(pt.x - cx, pt.y - cy, pt.z - cz) * 1000).toFixed(1);
}

/** Measures real steel intrusion (mm) of a point inside an AABB (0 if outside). */
export function pointPenetrationInBoxMm(pt, box) {
  if (!box || !box.containsPoint(pt)) return 0;
  const dx = Math.min(pt.x - box.min.x, box.max.x - pt.x);
  const dy = Math.min(pt.y - box.min.y, box.max.y - pt.y);
  const dz = Math.min(pt.z - box.min.z, box.max.z - pt.z);
  return +(Math.min(dx, dy, dz) * 1000).toFixed(1);
}

/**
 * Evaluates a shackle (pin origin at local 0,0,0; eye bosses at ±0.039 X; bow along +Y)
 * against target hole point/solid boxes WITHOUT false Box3 clevis-straddle alarms.
 */
export function measureShackleJoint(THREE, shackleObj, holeWorld, solidBoxes, lugAxisWorld = null) {
  shackleObj.updateMatrixWorld(true);
  const pinW = new THREE.Vector3(0, 0, 0).applyMatrix4(shackleObj.matrixWorld);
  const pinToHoleErrorMm = holeWorld ? +(pinW.distanceTo(holeWorld) * 1000).toFixed(1) : 0;

  const probes = [
    new THREE.Vector3(-0.039, 0, 0), new THREE.Vector3(0.039, 0, 0),
    new THREE.Vector3(-0.064, 0.088, 0), new THREE.Vector3(0.064, 0.088, 0),
    new THREE.Vector3(0, 0.155, 0)
  ];
  let cheekPenetrationMm = 0;
  const invMat = new THREE.Matrix4(), localPt = new THREE.Vector3();
  for (const p of probes) {
    const pw = p.clone().applyMatrix4(shackleObj.matrixWorld);
    for (const sb of solidBoxes) {
      let pen = 0;
      if (sb?._mesh?.geometry?.boundingBox) {
        invMat.copy(sb._mesh.matrixWorld).invert();
        localPt.copy(pw).applyMatrix4(invMat);
        pen = pointPenetrationInBoxMm(localPt, sb._mesh.geometry.boundingBox);
      } else {
        pen = pointPenetrationInBoxMm(pw, sb);
      }
      if (pen > cheekPenetrationMm) cheekPenetrationMm = pen;
    }
  }
  let axisSkewDeg = 0;
  if (lugAxisWorld) {
    const q = new THREE.Quaternion();
    shackleObj.getWorldQuaternion(q);
    const pinAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(q).normalize();
    const dot = Math.min(1, Math.abs(pinAxis.dot(lugAxisWorld)));
    axisSkewDeg = +((Math.acos(dot) * 180) / Math.PI).toFixed(1);
    if (axisSkewDeg > 18) {
      cheekPenetrationMm = Math.max(cheekPenetrationMm, +(39 * Math.sin((axisSkewDeg * Math.PI) / 180)).toFixed(1));
    }
  }
  return { pinToHoleErrorMm, cheekPenetrationMm, axisSkewDeg };
}

/** Measures real 3D Box3 overlap (shrunk by 4mm) between every distinct pair of shackles -> catches figure-8 collisions. */
export function auditShackleSelfCollisions(THREE, entries = []) {
  const hits = [];
  const boxes = entries.map((e) => {
    e.obj.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(e.obj);
    b.expandByScalar(-0.004);
    return { label: e.label, box: b };
  });
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].box, b = boxes[j].box;
      if (a.isEmpty() || b.isEmpty() || !a.intersectsBox(b)) continue;
      const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
      const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
      const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
      const ovMm = +(Math.min(ox, oy, oz) * 1000).toFixed(1);
      if (ovMm > 2.0) {
        hits.push({ pair: `SHACKLE_SELF_COLLISION(${boxes[i].label} <-> ${boxes[j].label})`, overlapMm: ovMm });
      }
    }
  }
  return hits;
}

/** Measures out-of-plane angle (deg) between cable pull vector and shackle U-bow plane (local XY, normal = local +Z). */
export function measureShackleOutOfPlanePullDeg(THREE, shackleObj, pullDirWorld) {
  if (!shackleObj || !pullDirWorld || pullDirWorld.lengthSq() < 1e-8) return 0;
  shackleObj.updateMatrixWorld(true);
  const q = new THREE.Quaternion();
  shackleObj.getWorldQuaternion(q);
  const bowPlaneNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize();
  const dir = pullDirWorld.clone().normalize();
  const sinA = Math.min(1, Math.abs(dir.dot(bowPlaneNormal)));
  return +((Math.asin(sinA) * 180) / Math.PI).toFixed(1);
}

/** Detects cable XPBD interior nodes penetrating inside the rotated cargo OBB (> 2mm). */
export function auditCableCargoPenetrations(THREE, cables, cargoBox, state, phy) {
  const cablePenetrations = [];
  if (!cargoBox || !phy?.cargoPos || !phy?.cargoQuat) return cablePenetrations;
  const invQ = new THREE.Quaternion().copy(phy.cargoQuat).invert();
  const v = new THREE.Vector3();
  const hx = (Number(state.L) || (cargoBox.max.x - cargoBox.min.x)) * 0.5 - 0.015;
  const hy = (Number(state.H) || (cargoBox.max.y - cargoBox.min.y)) * 0.5 - 0.02;
  const hz = (Number(state.W) || (cargoBox.max.z - cargoBox.min.z)) * 0.5 - 0.015;
  cables.forEach((c, idx) => {
    const nodes = Array.isArray(c.xpbdNodes) ? c.xpbdNodes : [];
    let maxPenMm = 0;
    for (let k = 1; k < nodes.length - 1; k++) {
      v.set(nodes[k].x - phy.cargoPos.x, nodes[k].y - phy.cargoPos.y, nodes[k].z - phy.cargoPos.z).applyQuaternion(invQ);
      if (Math.abs(v.x) < hx && Math.abs(v.z) < hz && Math.abs(v.y) < hy) {
        maxPenMm = Math.max(maxPenMm, +(Math.min(hx - Math.abs(v.x), hz - Math.abs(v.z), hy - Math.abs(v.y)) * 1000).toFixed(1));
      }
    }
    if (maxPenMm > 2.0) cablePenetrations.push({ cable: `${c.role || 'leg'}[${c.index ?? idx}]`, maxPenMm });
  });
  return cablePenetrations;
}
