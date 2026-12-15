// @purpose: Đầu dò kiểm toán hình học 3D sub-mesh v7.3 (xuyên thịt moóc, pinToHole/cheekPenetration khớp ma ní, mặt ngồi STS seatingPadY & Macro Lens)
import {
  TW_SPAN_BY_L, getCleanCargoBox, getCleanCargoMeshBoxes, classifyTrailerPart, distPointToBoxMm,
  measureShackleJoint, auditShackleSelfCollisions, measureShackleOutOfPlanePullDeg, auditCableCargoPenetrations
} from './AaaAuditGeoHelpers.js';

export function installAaaSubMeshAndJointAuditor({ runtime, win = window, THREE }) {
  if (!win || !THREE) return null;
  let lastTrailerAudit = null, macroCam = null, macroOrigRender = null;
  const _v = new THREE.Vector3(), _b = new THREE.Box3(), _b2 = new THREE.Box3();

  function auditTrailerCargoSubMeshClearance(rigId = 'A') {
    const sr = win.sceneRenderer, scene = sr?.scene;
    const state = runtime?.api?.getState?.() || runtime?.state || {};
    const cargoBox = getCleanCargoBox(THREE, scene);
    const fleet = scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
    const rigRoot = fleet?.getObjectByName?.(`TransportRig_${rigId}`) || scene?.getObjectByName?.(`TransportRig_${rigId}`);
    const trailerBody = rigRoot?.getObjectByName?.(`TransportTrailerBody_${rigId}`);
    if (!cargoBox || !trailerBody || !trailerBody.visible) return { ok: true, skipped: true, reason: 'no_cargo_or_trailer' };

    rigRoot.updateMatrixWorld(true);
    const trBox = new THREE.Box3().setFromObject(trailerBody);
    const deckY = Number(state.transportSupportY || cargoBox.min.y);
    const eps = 0.008, floorTol = 0.025, parts = {};
    let totalPenVerts = 0, maxPenYmm = 0, maxPenHorizMm = 0, worstPoint = null, worstPart = null;

    trailerBody.traverse((m) => {
      if (!m.isMesh || !m.visible || m.userData?.isTwistlockHardware || !m.geometry?.attributes?.position) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      _b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
      if (!_b.intersectsBox(cargoBox)) return;
      const pos = m.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 4500));
      for (let i = 0; i < pos.count; i += step) {
        _v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        if (_v.x <= cargoBox.min.x + eps || _v.x >= cargoBox.max.x - eps) continue;
        if (_v.z <= cargoBox.min.z + eps || _v.z >= cargoBox.max.z - eps) continue;
        if (_v.y <= cargoBox.min.y + floorTol || _v.y >= cargoBox.max.y - eps) continue;
        totalPenVerts++;
        const penY = (_v.y - cargoBox.min.y) * 1000;
        const penH = Math.min(Math.min(_v.x - cargoBox.min.x, cargoBox.max.x - _v.x), Math.min(_v.z - cargoBox.min.z, cargoBox.max.z - _v.z)) * 1000;
        const part = classifyTrailerPart(m, _v, trBox, deckY, cargoBox);
        if (!parts[part]) parts[part] = { count: 0, maxPenYmm: 0, maxPenHorizMm: 0, samplePoint: null };
        const rec = parts[part]; rec.count++;
        if (penY > rec.maxPenYmm) { rec.maxPenYmm = +penY.toFixed(1); rec.samplePoint = [+_v.x.toFixed(3), +_v.y.toFixed(3), +_v.z.toFixed(3)]; }
        if (penH > rec.maxPenHorizMm) rec.maxPenHorizMm = +penH.toFixed(1);
        if (penY > maxPenYmm) { maxPenYmm = +penY.toFixed(1); worstPoint = [+_v.x.toFixed(3), +_v.y.toFixed(3), +_v.z.toFixed(3)]; worstPart = part; }
        if (penH > maxPenHorizMm) maxPenHorizMm = +penH.toFixed(1);
      }
    });

    const cargoCx = (cargoBox.min.x + cargoBox.max.x) * 0.5, cargoCz = (cargoBox.min.z + cargoBox.max.z) * 0.5;
    const halfX = TW_SPAN_BY_L(cargoBox.max.x - cargoBox.min.x) * 0.5, halfZ = 1.1295;
    const twGroup = fleet?.getObjectByName?.(`TwistlockMarkers_${rigId}`) || scene.getObjectByName(`TwistlockMarkers_${rigId}`);
    const twOffsets = [];
    if (twGroup?.visible) {
      twGroup.updateMatrixWorld(true);
      twGroup.children.forEach((c) => {
        if (!c.visible) return;
        c.getWorldPosition(_v);
        const sx = _v.x >= cargoCx ? 1 : -1, sz = _v.z >= cargoCz ? 1 : -1;
        const dxMm = +((_v.x - (cargoCx + sx * halfX)) * 1000).toFixed(1);
        const dzMm = +((_v.z - (cargoCz + sz * halfZ)) * 1000).toFixed(1);
        twOffsets.push({ name: c.name || `${sx > 0 ? 'F' : 'R'}${sz > 0 ? 'R' : 'L'}`, dxMm, dzMm, errMm: +Math.hypot(dxMm, dzMm).toFixed(1) });
      });
    }
    const maxTwErrMm = twOffsets.reduce((m, t) => Math.max(m, t.errMm), 0);
    const res = {
      rigId, trailerId: rigRoot.userData?.trailerId || state.transportTrailerAId || 'unknown',
      isoCode: state.isoCode || state.cargoType, deckY: +deckY.toFixed(3),
      cargoMinY: +cargoBox.min.y.toFixed(3), totalPenVerts, maxPenYmm, maxPenHorizMm,
      worstPart, worstPoint, parts, maxTwErrMm, twOffsets,
      hasPenetration: totalPenVerts > 0 && Math.max(maxPenYmm, maxPenHorizMm) > 2.0
    };
    lastTrailerAudit = res;
    return res;
  }

  function auditHardwareBearingContacts() {
    const sr = win.sceneRenderer, scene = sr?.scene;
    const state = runtime?.api?.getState?.() || runtime?.state || {};
    const phy = runtime?.api?.getPhy?.() || runtime?.phy || {};
    if (!scene) return { pairs: [], flagged: [], cablePenetrations: [] };
    scene.updateMatrixWorld(true);
    const pairs = [], isSts = state.beamType === 'container_spreader';
    const cargoBox = getCleanCargoBox(THREE, scene);
    const hookGrp = scene.getObjectByName('Crane_Hook_Block');
    const swivelHook = hookGrp?.getObjectByName?.('Swivel_Hook');
    const masterLink = hookGrp?.getObjectByName?.('Master_Link');

    if (hookGrp?.visible && swivelHook?.visible && masterLink?.visible) {
      const mlB = masterLink.userData?.bearing || {};
      const hookSaddle = new THREE.Vector3(0, -0.340, 0).applyMatrix4(hookGrp.matrixWorld);
      const mlTopInner = new THREE.Vector3(0, mlB.topY ?? -0.467, 0).applyMatrix4(hookGrp.matrixWorld);
      const dyMm = +((mlTopInner.y - hookSaddle.y) * 1000).toFixed(1);
      pairs.push({ pair: 'Hook <-> MasterLink', pinToHoleErrorMm: 0, cheekPenetrationMm: dyMm > 0 ? dyMm : 0, gapMm: dyMm < 0 ? +Math.abs(dyMm).toFixed(1) : 0, note: `dy=${dyMm}mm` });
    }

    const cables = (phy.cables || []).filter((c) => c && !c.broken && !(isSts && c.role === 'upper'));
    if (hookGrp?.visible && masterLink?.visible && cables.length) {
      const mlBox = new THREE.Box3().setFromObject(masterLink);
      const upperCables = cables.filter((c) => c.role === 'upper' || state.beamType === 'none');
      upperCables.forEach((c, idx) => {
        const pt = (Array.isArray(c.xpbdNodes) && c.xpbdNodes[0]) || c._liveA || c.wA;
        if (!pt) return;
        const dMm = distPointToBoxMm(pt, mlBox);
        const rTube = (masterLink.userData?.bearing?.tubeR || 0.022) * 1000;
        const botY = masterLink.userData?.bearing?.bottomBarCenterY != null
          ? new THREE.Vector3(0, masterLink.userData.bearing.bottomBarCenterY, 0).applyMatrix4(hookGrp.matrixWorld).y : mlBox.min.y;
        const ovMm = pt.y > botY && dMm === 0 ? +Math.max(0, (pt.y - botY) * 1000 - rTube).toFixed(1) : 0;
        pairs.push({ pair: `MasterLink <-> UpperEye[${idx}]`, pinToHoleErrorMm: 0, cheekPenetrationMm: ovMm, gapMm: dMm, note: `distToMlBox=${dMm}mm` });
      });
    }

    const jointShackles = [], memberBoxes = [];
    let stsSuiteGroup = null;
    scene.traverse((o) => {
      if (!o.visible) return;
      if (o.userData?.stsSuiteHandle?.group) stsSuiteGroup = o.userData.stsSuiteHandle.group;
      if (o.userData?.jointLink) { jointShackles.push(o); return; }
      if (o.isMesh && o.userData?.gearKind === 'member' && !o.parent?.userData?.jointLink && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const box = new THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        box._mesh = o; memberBoxes.push(box);
      }
    });
    const allShackleEntries = [];
    if (jointShackles.length && state.beamType !== 'none') {
      jointShackles.forEach((sh, i) => {
        const pinW = new THREE.Vector3(0, 0, 0).applyMatrix4(sh.matrixWorld);
        let nearestLug = null, nearestDist = Infinity;
        for (const mb of memberBoxes) { const d = distPointToBoxMm(pinW, mb); if (d < nearestDist) { nearestDist = d; nearestLug = mb; } }
        const lugCenter = nearestLug ? nearestLug.getCenter(new THREE.Vector3()) : null;
        const locSz = nearestLug?._mesh?.geometry?.boundingBox?.getSize(new THREE.Vector3()) || nearestLug?.getSize(new THREE.Vector3()) || null;
        const lugAxis = locSz ? (locSz.z < locSz.x ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0)) : null;
        if (lugAxis && nearestLug?._mesh) lugAxis.applyQuaternion(nearestLug._mesh.getWorldQuaternion(new THREE.Quaternion())).normalize();
        const m = measureShackleJoint(THREE, sh, lugCenter && nearestDist > 2 ? lugCenter : pinW, memberBoxes, lugAxis);
        const link = sh.userData.jointLink;
        const shLabel = `${link?.role || i}:${link?.index ?? i}`;
        allShackleEntries.push({ label: shLabel, obj: sh });
        const pinErr = nearestDist > 0 ? nearestDist : m.pinToHoleErrorMm;
        pairs.push({
          pair: `BeamLug <-> JointShackle[${shLabel}]`,
          pinToHoleErrorMm: pinErr, cheekPenetrationMm: m.cheekPenetrationMm, gapMm: nearestDist,
          note: `skew=${m.axisSkewDeg}deg`
        });
        const match = cables.find((c) => c.role === link?.role && c.index === link?.index);
        const livePt = match ? (link.role === 'upper' ? (match._liveB || match.xpbdNodes?.[match.xpbdNodes.length - 1] || match.wB) : (match._liveA || match.xpbdNodes?.[0] || match.wA)) : null;
        const termPt = match ? (link.role === 'upper' ? (match._termSeatB || livePt) : (match._termSeatA || livePt)) : null;
        const farPt = match ? (link.role === 'upper' ? (match._liveA || match.xpbdNodes?.[0] || match.wA) : (match._liveB || match.xpbdNodes?.[match.xpbdNodes.length - 1] || match.wB)) : null;
        if (termPt) {
          _b.setFromObject(sh);
          const linkGap = livePt && termPt !== livePt ? +Math.max(0, (livePt.distanceTo(termPt) - 0.095) * 1000).toFixed(1) : 0;
          const gapMm = Math.max(distPointToBoxMm(termPt, _b), linkGap);
          const oopDeg = farPt ? measureShackleOutOfPlanePullDeg(THREE, sh, new THREE.Vector3().subVectors(farPt, pinW)) : 0;
          pairs.push({
            pair: `JointShackle[${shLabel}] <-> CableEye`,
            pinToHoleErrorMm: 0, cheekPenetrationMm: oopDeg > 12.0 ? +(oopDeg * 0.5).toFixed(1) : 0,
            gapMm, outOfPlanePullDeg: oopDeg, note: oopDeg > 12.0 ? `SHACKLE_SIDE_PULL(${oopDeg}deg)` : `oop=${oopDeg}deg`
          });
        }
      });
    }

    if (isSts && (state.stsAttachMode || 'direct') !== 'cable' && cargoBox) {
      const seatPos = stsSuiteGroup ? stsSuiteGroup.getWorldPosition(new THREE.Vector3()) : null;
      const seatingPadY = seatPos ? seatPos.y : null;
      if (seatingPadY != null) {
        const dyMm = +((seatingPadY - cargoBox.max.y) * 1000).toFixed(1);
        pairs.push({
          pair: 'STS_SeatingPad <-> ContainerRoof',
          pinToHoleErrorMm: 0, cheekPenetrationMm: dyMm < -2 ? +Math.abs(dyMm).toFixed(1) : 0,
          gapMm: dyMm > 0 ? dyMm : 0,
          note: `seatingPadY=${seatingPadY.toFixed(3)} roofY=${cargoBox.max.y.toFixed(3)}`
        });
      }
    }

    const cargoSolids = getCleanCargoMeshBoxes(THREE, scene);
    for (let i = 0; i < 8; i++) {
      const pe = scene.getObjectByName(`Pad_Eye_Lug_Plate_LP${i + 1}`);
      const sh = scene.getObjectByName(`Shackle_Hardware_LP${i + 1}`);
      if (!pe?.visible || !sh?.visible || !sh.children.length) continue;
      pe.updateMatrixWorld(true);
      const holeW = new THREE.Vector3(0, 0.12, 0).applyMatrix4(pe.matrixWorld);
      const peQ = new THREE.Quaternion(); pe.getWorldQuaternion(peQ);
      const holeAxisW = new THREE.Vector3(0, 0, 1).applyQuaternion(peQ).normalize();
      const m = measureShackleJoint(THREE, sh, holeW, cargoSolids, holeAxisW);
      pairs.push({
        pair: `PadEye_LP${i + 1} <-> Shackle_LP${i + 1}`,
        pinToHoleErrorMm: m.pinToHoleErrorMm, cheekPenetrationMm: m.cheekPenetrationMm, gapMm: 0,
        note: `skew=${m.axisSkewDeg}deg`
      });
      allShackleEntries.push({ label: `LP${i + 1}`, obj: sh });
      const leg = cables.find((c) => c.role !== 'upper' && c.index === i);
      const tipLive = leg?._liveB || leg?.xpbdNodes?.[leg.xpbdNodes.length - 1] || leg?.wB;
      const tipTerm = leg?._termSeatB || tipLive;
      const top = leg?._liveA || leg?.xpbdNodes?.[0] || leg?.wA;
      if (tipTerm) {
        _b2.setFromObject(sh);
        const linkGap = tipLive && tipTerm !== tipLive ? +Math.max(0, (tipLive.distanceTo(tipTerm) - 0.095) * 1000).toFixed(1) : 0;
        const gapMm = Math.max(distPointToBoxMm(tipTerm, _b2), linkGap);
        const oopDeg = top ? measureShackleOutOfPlanePullDeg(THREE, sh, new THREE.Vector3().subVectors(top, holeW)) : 0;
        pairs.push({
          pair: `Shackle_LP${i + 1} <-> CableEye`,
          pinToHoleErrorMm: 0, cheekPenetrationMm: oopDeg > 12.0 ? +(oopDeg * 0.5).toFixed(1) : 0,
          gapMm, outOfPlanePullDeg: oopDeg, note: oopDeg > 12.0 ? `SHACKLE_SIDE_PULL(${oopDeg}deg)` : `oop=${oopDeg}deg`
        });
      }
    }
    for (const hit of auditShackleSelfCollisions(THREE, allShackleEntries)) {
      pairs.push({ pair: hit.pair, pinToHoleErrorMm: 0, cheekPenetrationMm: hit.overlapMm, gapMm: 0, selfCollisionMm: hit.overlapMm, note: `SHACKLE_SELF_COLLISION=${hit.overlapMm}mm` });
    }

    const cablePenetrations = auditCableCargoPenetrations(THREE, cables, cargoBox, state, phy);
    const flagged = pairs.filter((p) => p.pinToHoleErrorMm > 3.0 || p.cheekPenetrationMm > 4.0 || p.gapMm > 5.0 || (p.selfCollisionMm || 0) > 2.0 || (p.outOfPlanePullDeg || 0) > 12.0);
    return { beamType: state.beamType, pairCount: pairs.length, flaggedCount: flagged.length, pairs, flagged, cablePenetrations };
  }

  function clearMacroCamera() { const sr = win.sceneRenderer; if (sr && macroOrigRender) { sr.render = macroOrigRender; macroOrigRender = null; } macroCam = null; }

  function focusMacroCameraOn(targetName = 'overview', distOverride = null) {
    const sr = win.sceneRenderer, scene = sr?.scene;
    if (!scene || !sr?.camera || !sr?.renderer) return false;
    scene.updateMatrixWorld(true);
    let tgt = new THREE.Vector3(0, 2.2, 0), offset = new THREE.Vector3(11.5, 5.2, 12.5);
    if (targetName === 'worst_trailer_penetration' && lastTrailerAudit?.worstPoint) { tgt.set(...lastTrailerAudit.worstPoint); offset.set(1.3, 0.75, 1.55); }
    else if (targetName === 'trailer_front_corner') { const cb = getCleanCargoBox(THREE, scene); if (cb) tgt.set(cb.max.x, cb.min.y + 0.35, cb.max.z); offset.set(1.5, 0.85, 1.7); }
    else if (targetName === 'hook_masterlink') { const ml = scene.getObjectByName('Master_Link') || scene.getObjectByName('Crane_Hook_Block'); if (ml) new THREE.Box3().setFromObject(ml).getCenter(tgt); offset.set(0.75, 0.12, 0.95); }
    else if (targetName === 'beam_shackle') { let sh = null; scene.traverse((o) => { if (!sh && o.visible && o.userData?.jointLink) sh = o; }); if (sh) { new THREE.Box3().setFromObject(sh).getCenter(tgt); tgt.y -= 0.22; } offset.set(1.15, -0.08, 1.35); }
    else if (targetName === 'cargo_padeye_shackle') { const sh = scene.getObjectByName('Shackle_Hardware_LP1') || scene.getObjectByName('Pad_Eye_Lug_Plate_LP1'); if (sh?.visible) new THREE.Box3().setFromObject(sh).getCenter(tgt); offset.set(0.75, 0.30, 0.90); }
    if (distOverride && offset.length() > 0.01) offset.setLength(distOverride);
    macroCam = new THREE.PerspectiveCamera(36, (win.innerWidth || 1920) / Math.max(1, win.innerHeight || 1080), 0.05, 400);
    macroCam.position.copy(tgt).add(offset); macroCam.lookAt(tgt); macroCam.updateMatrixWorld(true);
    if (!macroOrigRender) { macroOrigRender = sr.render.bind(sr); sr.render = (...a) => (macroCam ? sr.renderer.render(scene, macroCam) : macroOrigRender(...a)); }
    sr.renderer.render(scene, macroCam);
    return { target: [tgt.x, tgt.y, tgt.z], camera: [macroCam.position.x, macroCam.position.y, macroCam.position.z] };
  }

  const api = { auditTrailerCargoSubMeshClearance, auditHardwareBearingContacts, focusMacroCameraOn, clearMacroCamera };
  win.__SAFELIFT_AAA_AUDITOR__ = api;
  return api;
}
