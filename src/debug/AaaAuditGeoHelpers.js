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
  for (const p of probes) {
    const pw = p.clone().applyMatrix4(shackleObj.matrixWorld);
    for (const sb of solidBoxes) {
      const pen = pointPenetrationInBoxMm(pw, sb);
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
