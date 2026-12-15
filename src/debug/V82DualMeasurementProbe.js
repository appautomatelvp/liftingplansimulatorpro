// @purpose: Đầu dò đo kép Pha 5B.3 (không sửa AaaUniversalPhysicsOracle.js): đo song song (i) Collider×Collider trong Rapier3D, (ii) Mesh×Mesh của Oracle, (iii) độ lệch biên Collider↔Mesh (mm) và dump trạng thái body/joint/authority cho AAA-U3
import * as THREE from 'three';

const ORACLE_SKIP_RX = /Center_of_Gravity|Tension_Force|Pad_Eye|Shackle_Hardware|CoGAxis|CogFace|MaritimeTag|MaritimeDecal|BoltSeal|HangingTag|IsoAnatomy|decal_|Placard|DoorSeal|TwistlockPin|Flipper|dynamicTarpCanopy|openTopTarpaulin|Dust|Steam|Stream|Guide|Helper|Label|Hotspot|Marker|Badge|Shadow|Ruler|Grid|Floor/i;

function boxOfObject(root, excludeSubgroup = null) {
  if (!root || !root.visible) return null;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3(), mb = new THREE.Box3();
  const visit = (o) => {
    if (!o || !o.visible || o === excludeSubgroup) return;
    if (ORACLE_SKIP_RX.test(o.name || '') || o.userData?.gearKind === 'shackle' || o.userData?.isMaritimeTag) return;
    if (o.isMesh && o.geometry) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.geometry.boundingBox) box.union(mb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    }
    if (o.children) for (let i = 0; i < o.children.length; i++) visit(o.children[i]);
  };
  visit(root);
  return box.isEmpty() ? null : box;
}

function getBoxHalf(c) {
  const hx = c.halfExtents ? c.halfExtents.x : (c.hx ?? (c.width || 1) * 0.5);
  const hy = c.halfExtents ? c.halfExtents.y : (c.hy ?? (c.height || 1) * 0.5);
  const hz = c.halfExtents ? c.halfExtents.z : (c.hz ?? (c.depth || 1) * 0.5);
  return [hx, hy, hz];
}

function worldBoxOfRapierBody(bridge, bodyId) {
  const meta = bridge?.bodyMeta?.get?.(bodyId);
  const tf = bridge?.getTransform?.(bodyId);
  if (!meta?.colliders?.length || !tf?.position) return null;
  const q = new THREE.Quaternion(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w);
  const p = new THREE.Vector3(tf.position.x, tf.position.y, tf.position.z);
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (const col of meta.colliders) {
    const [hx, hy, hz] = getBoxHalf(col);
    const ox = col.offset?.x || 0, oy = col.offset?.y || 0, oz = col.offset?.z || 0;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      v.set(ox + sx * hx, oy + sy * hy, oz + sz * hz).applyQuaternion(q).add(p);
      box.expandByPoint(v);
    }
  }
  return box.isEmpty() ? null : box;
}

function obbPenDepthM(colA, tfA, colB, tfB) {
  const hA = getBoxHalf(colA), hB = getBoxHalf(colB);
  const qA = new THREE.Quaternion(tfA.quaternion.x, tfA.quaternion.y, tfA.quaternion.z, tfA.quaternion.w);
  const qB = new THREE.Quaternion(tfB.quaternion.x, tfB.quaternion.y, tfB.quaternion.z, tfB.quaternion.w);
  const cA = new THREE.Vector3(colA.offset?.x || 0, colA.offset?.y || 0, colA.offset?.z || 0).applyQuaternion(qA).add(tfA.position);
  const cB = new THREE.Vector3(colB.offset?.x || 0, colB.offset?.y || 0, colB.offset?.z || 0).applyQuaternion(qB).add(tfB.position);
  const d = cB.clone().sub(cA);
  const axA = [new THREE.Vector3(1, 0, 0).applyQuaternion(qA), new THREE.Vector3(0, 1, 0).applyQuaternion(qA), new THREE.Vector3(0, 0, 1).applyQuaternion(qA)];
  const axB = [new THREE.Vector3(1, 0, 0).applyQuaternion(qB), new THREE.Vector3(0, 1, 0).applyQuaternion(qB), new THREE.Vector3(0, 0, 1).applyQuaternion(qB)];
  const axes = [...axA, ...axB];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const cr = new THREE.Vector3().crossVectors(axA[i], axB[j]);
    if (cr.lengthSq() > 1e-8) axes.push(cr.normalize());
  }
  let minPen = Infinity;
  for (const ax of axes) {
    const rA = hA[0] * Math.abs(ax.dot(axA[0])) + hA[1] * Math.abs(ax.dot(axA[1])) + hA[2] * Math.abs(ax.dot(axA[2]));
    const rB = hB[0] * Math.abs(ax.dot(axB[0])) + hB[1] * Math.abs(ax.dot(axB[1])) + hB[2] * Math.abs(ax.dot(axB[2]));
    const pen = (rA + rB) - Math.abs(d.dot(ax));
    if (pen <= 0) return 0;
    if (pen < minPen) minPen = pen;
  }
  return Number.isFinite(minPen) ? minPen : 0;
}

function mapEntityToRapierBody(entityId, bridge) {
  if (!bridge?.bodyIds) return null;
  if (entityId === 'cargo_shell') return bridge.bodyIds.has('cargo') ? 'cargo' : null;
  if (entityId === 'cargo_oog') return bridge.bodyIds.has('oog_payload') ? 'oog_payload' : null;
  if (entityId === 'beam') return bridge.bodyIds.has('spreader_beam') ? 'spreader_beam' : null;
  if (entityId === 'trailer_rigA' || entityId === 'trailer_A') return bridge.bodyIds.has('trailer_A') ? 'trailer_A' : null;
  if (entityId === 'trailer_rigB' || entityId === 'trailer_B') return bridge.bodyIds.has('trailer_B') ? 'trailer_B' : null;
  if (entityId === 'tractor_rigA' || entityId === 'tractor_A') return bridge.bodyIds.has('tractor_A') ? 'tractor_A' : null;
  if (entityId === 'dunnage') {
    for (const id of bridge.bodyIds) if (id.startsWith('dunnage_')) return id;
  }
  return bridge.bodyIds.has(entityId) ? entityId : null;
}

function mapEntityToSceneNode(entityId, scene) {
  if (!scene) return null;
  if (entityId === 'cargo_shell') return scene.getObjectByName('Cargo_Payload_Root');
  if (entityId === 'cargo_oog') return scene.getObjectByName('flatRackOogCargo') || scene.getObjectByName('openTopOogCargo');
  if (entityId === 'dunnage') return scene.getObjectByName('Timber_Dunnage');
  if (entityId === 'trailer_rigA' || entityId === 'trailer_A') return scene.getObjectByName('TransportTrailerBody_A') || scene.getObjectByName('TransportTrailerBody_rigA');
  if (entityId === 'trailer_rigB' || entityId === 'trailer_B') return scene.getObjectByName('TransportTrailerBody_B') || scene.getObjectByName('TransportTrailerBody_rigB');
  if (entityId === 'tractor_rigA' || entityId === 'tractor_A') return scene.getObjectByName('TransportTractorBody_A') || scene.getObjectByName('TransportTractorBody_rigA');
  return null;
}

function boxAxisDiffMm(colBox, meshBox) {
  if (!colBox || !meshBox) return null;
  const d = (a, b) => +((a - b) * 1000).toFixed(1);
  return {
    dMinX: d(colBox.min.x, meshBox.min.x), dMaxX: d(colBox.max.x, meshBox.max.x),
    dMinY: d(colBox.min.y, meshBox.min.y), dMaxY: d(colBox.max.y, meshBox.max.y),
    dMinZ: d(colBox.min.z, meshBox.min.z), dMaxZ: d(colBox.max.z, meshBox.max.z)
  };
}

function maxBoxBoundaryDiffMm(boxA, boxB) {
  if (!boxA || !boxB) return null;
  const diffs = [
    Math.abs(boxA.min.x - boxB.min.x), Math.abs(boxA.max.x - boxB.max.x),
    Math.abs(boxA.min.y - boxB.min.y), Math.abs(boxA.max.y - boxB.max.y),
    Math.abs(boxA.min.z - boxB.min.z), Math.abs(boxA.max.z - boxB.max.z)
  ];
  return +(Math.max(...diffs) * 1000).toFixed(1);
}

export function measureDualU1Diagnostics({ scene, bridge, entityA, entityB, meshPenMm }) {
  const idA = mapEntityToRapierBody(entityA, bridge);
  const idB = mapEntityToRapierBody(entityB, bridge);
  let colPenMm = null;
  let manifoldDepthMm = null;
  if (bridge?.ready && idA && idB) {
    const bListB = entityB === 'dunnage'
      ? [...bridge.bodyIds].filter((k) => k.startsWith('dunnage_'))
      : [idB];
    let maxColM = 0, maxManM = 0;
    const colsA = bridge.bodyMeta.get(idA)?.colliders || [], tfA = bridge.getTransform(idA);
    for (const bid of bListB) {
      const colsB = bridge.bodyMeta.get(bid)?.colliders || [], tfB = bridge.getTransform(bid);
      if (tfA && tfB) {
        for (const ca of colsA) for (const cb of colsB) {
          const p = obbPenDepthM(ca, tfA, cb, tfB);
          if (p > maxColM) maxColM = p;
        }
      }
      for (const m of bridge.backend.getContactManifolds?.(idA, bid) || []) {
        if ((m.depthM || 0) > maxManM) maxManM = m.depthM;
      }
    }
    colPenMm = +(maxColM * 1000).toFixed(1);
    manifoldDepthMm = +(maxManM * 1000).toFixed(1);
  }
  const oogNode = scene?.getObjectByName?.('flatRackOogCargo') || scene?.getObjectByName?.('openTopOogCargo') || null;
  const meshBoxA = boxOfObject(mapEntityToSceneNode(entityA, scene), entityA === 'cargo_shell' ? oogNode : null);
  const meshBoxB = boxOfObject(mapEntityToSceneNode(entityB, scene), entityB === 'cargo_shell' ? oogNode : null);
  const colBoxA = idA ? worldBoxOfRapierBody(bridge, idA) : null;
  const colBoxB = idB ? worldBoxOfRapierBody(bridge, idB) : null;
  const offsetAMm = maxBoxBoundaryDiffMm(colBoxA, meshBoxA);
  const offsetBMm = maxBoxBoundaryDiffMm(colBoxB, meshBoxB);
  const maxColMeshOffsetMm = (offsetAMm != null || offsetBMm != null) ? Math.max(offsetAMm || 0, offsetBMm || 0) : null;
  const classification = !bridge?.ready
    ? 'LEGACY_NO_RAPIER_BRIDGE'
    : (colPenMm != null && colPenMm > 12.0 ? 'SOLVER_CONTACT_PENETRATION' : 'COLLIDER_MESH_MISMATCH');
  return {
    entityA, entityB, rapierBodyA: idA, rapierBodyB: idB,
    colliderPenMm: colPenMm, manifoldDepthMm, meshPenMm: +(Number(meshPenMm) || 0).toFixed(1),
    colliderVsMeshOffsetMm: { a: offsetAMm, b: offsetBMm, max: maxColMeshOffsetMm },
    axisDiffMm: { a: boxAxisDiffMm(colBoxA, meshBoxA), b: boxAxisDiffMm(colBoxB, meshBoxB) },
    classification
  };
}

export function dumpU3AuthorityState({ win, state, phy, bridge, violation }) {
  const upDiag = win?.SafeLiftUnifiedPhysics?.getDiagnostics?.() || {};
  const rawCargo = bridge?.backend?.bodies?.get?.('cargo') || null;
  const cTf = bridge?.ready && bridge.bodyIds?.has?.('cargo') ? bridge.getTransform('cargo') : null;
  const liveJoints = bridge?.backend?.joints ? [...bridge.backend.joints.keys()] : [];
  const brokenLegs = (phy?.cables || []).filter((c) => c?.broken).map((c) => `${c.role || 'leg'}_${c.index}`);
  const liveLegs = (phy?.cables || []).filter((c) => c && !c.broken).map((c) => ({
    id: `${c.role || 'leg'}_${c.index}`, T: +(Number(c.tensionT) || 0).toFixed(2), L0: +(Number(c.L0) || 0).toFixed(2)
  }));
  return {
    measured: violation?.measuredValue || '',
    authority: upDiag.controlling ? 'rapier' : 'legacy',
    unifiedMode: upDiag.mode || 'unknown',
    eventReason: upDiag.eventReason || null,
    warmReady: Boolean(upDiag.warmReady),
    poseLock: Boolean(state?.poseLock),
    freeFall: Boolean(phy?.freeFall),
    stsTwistlocksLocked: state?.stsTwistlocksLocked,
    beamType: state?.beamType,
    stsAttachMode: state?.stsAttachMode,
    cargoBody: rawCargo ? {
      bodyType: rawCargo.bodyType?.(),
      isSleeping: rawCargo.isSleeping?.(),
      massKg: +(rawCargo.mass?.() || 0).toFixed(1),
      pos: cTf?.position, linvel: cTf?.linvel
    } : null,
    phyCargoPos: phy?.cargoPos ? { x: +phy.cargoPos.x.toFixed(3), y: +phy.cargoPos.y.toFixed(3), z: +phy.cargoPos.z.toFixed(3) } : null,
    phyCargoVel: phy?.cargoVel ? { x: +phy.cargoVel.x.toFixed(3), y: +phy.cargoVel.y.toFixed(3), z: +phy.cargoVel.z.toFixed(3) } : null,
    liveJoints,
    brokenLegs,
    liveLegsCount: liveLegs.length,
    sampleLiveLegs: liveLegs.slice(0, 4)
  };
}
