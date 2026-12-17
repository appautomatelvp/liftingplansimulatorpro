// @purpose: Tòa án Vật lý Phổ quát v8.0 (AAA-U1..U4) không phụ thuộc tên vật thể — OBB SAT N×N, cáp võng -Y chống phình bóng bay, trọng lực nổi sinh & vỡ cấu trúc thật (?aaa_probe=1)
const SKIP_RX = /Center_of_Gravity|Tension_Force|Pad_Eye|Shackle_Hardware|CoGAxis|CogFace|MaritimeTag|MaritimeDecal|BoltSeal|HangingTag|IsoAnatomy|decal_|Placard|DoorSeal|TwistlockPin|Flipper|dynamicTarpCanopy|openTopTarpaulin|Dust|Steam|Stream|Guide|Helper|Label|Hotspot|Marker|Badge|Shadow|Ruler|Grid|Floor/i;

export const UNIVERSAL_ORACLE_META = {
  AAA_U1_SOLID_INTERPENETRATION: { id: 'AAA-U1', name: 'Universal All-Pairs Solid Interpenetration (N×N > 12mm)', suspectedFiles: ['src/rigging/UniversalSolidColliderSync.js', 'src/rigging/UnifiedPhysicsRuntime.js', 'src/sim/physics/beams/BeamSolidDepenetration.js'] },
  AAA_U2_GRAVITY_CABLE_BALLOON: { id: 'AAA-U2', name: 'Gravity-True Cable & Anti-Balloon', suspectedFiles: ['src/rigging/SlackCatenaryArc.js', 'src/rigging/CableArcLengthGuard.js', 'src/sim/rigging/draw_update.js'] },
  AAA_U3_EMERGENT_GRAVITY_TELEPORT: { id: 'AAA-U3', name: 'Emergent Gravity & Anti-Teleport', suspectedFiles: ['src/rigging/UnifiedPhysicsRuntime.js', 'src/rigging/PhysicsAuthorityGuard.js', 'src/ui/demo/choreography/PhysicsDrivenDemoAdapter.js'] },
  AAA_U4_STRUCTURAL_DESTRUCTION: { id: 'AAA-U4', name: 'True Structural Destruction Integrity', suspectedFiles: ['src/rigging/destruction/DestructibleCrateAssembler.js', 'src/rigging/destruction/WoodenCrateShatterPhysics.js', 'src/rigging/destruction/CrateShatterGeometryHelper.js'] }
};

function makeObbFromBoxMatrix(THREE, localBox, matWorld, entityId, partName) {
  const c = new THREE.Vector3(), sz = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  localBox.getCenter(c); localBox.getSize(sz);
  if (sz.x < 0.015 && sz.y < 0.015 && sz.z < 0.015) return null;
  matWorld.decompose(p, q, s);
  const cW = c.applyMatrix4(matWorld);
  const u = [new THREE.Vector3(1, 0, 0).applyQuaternion(q).normalize(), new THREE.Vector3(0, 1, 0).applyQuaternion(q).normalize(), new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize()];
  const e = [Math.abs(sz.x * s.x) * 0.5, Math.abs(sz.y * s.y) * 0.5, Math.abs(sz.z * s.z) * 0.5];
  if (e[0] + e[1] + e[2] < 0.04) return null;
  const r = Math.hypot(e[0], e[1], e[2]);
  return { entityId, partName, c: cW, u, e, r };
}

function obbOverlapDepthM(a, b) {
  const dx = b.c.x - a.c.x, dy = b.c.y - a.c.y, dz = b.c.z - a.c.z;
  if (dx * dx + dy * dy + dz * dz >= (a.r + b.r) * (a.r + b.r)) return 0;
  let minPen = Infinity;
  const testAxis = (ax, ay, az) => {
    const len2 = ax * ax + ay * ay + az * az;
    if (len2 < 1e-8) return true;
    const inv = 1 / Math.sqrt(len2);
    const nx = ax * inv, ny = ay * inv, nz = az * inv;
    const dist = Math.abs(dx * nx + dy * ny + dz * nz);
    const rA = a.e[0] * Math.abs(a.u[0].x * nx + a.u[0].y * ny + a.u[0].z * nz)
      + a.e[1] * Math.abs(a.u[1].x * nx + a.u[1].y * ny + a.u[1].z * nz)
      + a.e[2] * Math.abs(a.u[2].x * nx + a.u[2].y * ny + a.u[2].z * nz);
    const rB = b.e[0] * Math.abs(b.u[0].x * nx + b.u[0].y * ny + b.u[0].z * nz)
      + b.e[1] * Math.abs(b.u[1].x * nx + b.u[1].y * ny + b.u[1].z * nz)
      + b.e[2] * Math.abs(b.u[2].x * nx + b.u[2].y * ny + b.u[2].z * nz);
    const pen = (rA + rB) - dist;
    if (pen <= 0) return false;
    if (pen < minPen) minPen = pen;
    return true;
  };
  for (let i = 0; i < 3; i++) if (!testAxis(a.u[i].x, a.u[i].y, a.u[i].z)) return 0;
  for (let j = 0; j < 3; j++) if (!testAxis(b.u[j].x, b.u[j].y, b.u[j].z)) return 0;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const cx = a.u[i].y * b.u[j].z - a.u[i].z * b.u[j].y;
      const cy = a.u[i].z * b.u[j].x - a.u[i].x * b.u[j].z;
      const cz = a.u[i].x * b.u[j].y - a.u[i].y * b.u[j].x;
      if (!testAxis(cx, cy, cz)) return 0;
    }
  }
  return Number.isFinite(minPen) ? minPen : 0;
}

function collectEntityObbs(THREE, root, entityId, out, excludeSubgroup = null, maxMeshes = 28) {
  if (!root || !root.visible) return;
  let count = 0;
  const visit = (o) => {
    if (!o || !o.visible || o === excludeSubgroup || count >= maxMeshes) return;
    const nm = String(o.name || '');
    if (SKIP_RX.test(nm) || o.userData?.gearKind === 'shackle' || o.userData?.isMaritimeTag) return;
    if (o.isMesh && o.geometry) {
      const subBoxes = o.userData?.subMeshLocalBoxes;
      if (Array.isArray(subBoxes) && subBoxes.length > 0) {
        for (let k = 0; k < subBoxes.length && count < maxMeshes; k++) {
          const obb = makeObbFromBoxMatrix(THREE, subBoxes[k].box, o.matrixWorld, entityId, subBoxes[k].name || nm || entityId);
          if (obb) { out.push(obb); count++; }
        }
      } else {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (o.geometry.boundingBox) {
          const obb = makeObbFromBoxMatrix(THREE, o.geometry.boundingBox, o.matrixWorld, entityId, nm || entityId);
          if (obb) { out.push(obb); count++; }
        }
      }
    }
    if (o.children) for (let i = 0; i < o.children.length; i++) visit(o.children[i]);
  };
  visit(root);
}

function appendFlatRackFrameObbs(THREE, cargoNode, state, out) {
  const L = Number(state?.L) || 12.192, W = Number(state?.W) || 2.438, H = Number(state?.H) || 2.591;
  const deckH = L < 8 ? 0.362 : 0.648;
  const mat = cargoNode.matrixWorld;
  const floorBox = new THREE.Box3(new THREE.Vector3(-L * 0.5, -H * 0.5, -W * 0.5), new THREE.Vector3(L * 0.5, -H * 0.5 + deckH, W * 0.5));
  const fObb = makeObbFromBoxMatrix(THREE, floorBox, mat, 'cargo_shell', 'FlatRack_Deck');
  if (fObb) out.push(fObb);
  if (state?.flatRackWallsFolded !== true) {
    const wt = 0.22;
    const w1 = new THREE.Box3(new THREE.Vector3(-L * 0.5, -H * 0.5 + deckH, -W * 0.5), new THREE.Vector3(-L * 0.5 + wt, H * 0.5, W * 0.5));
    const w2 = new THREE.Box3(new THREE.Vector3(L * 0.5 - wt, -H * 0.5 + deckH, -W * 0.5), new THREE.Vector3(L * 0.5, H * 0.5, W * 0.5));
    const o1 = makeObbFromBoxMatrix(THREE, w1, mat, 'cargo_shell', 'FlatRack_WallL');
    const o2 = makeObbFromBoxMatrix(THREE, w2, mat, 'cargo_shell', 'FlatRack_WallR');
    if (o1) out.push(o1);
    if (o2) out.push(o2);
  }
}

export function createUniversalPhysicsOracle({ THREE }) {
  const stateMem = { prevCargoPos: null, prevFrame: 0, prevSpeed: 0, hoverSamples: 0, preShatterBox: null };

  function makeV(key, ctx, frameIndex, objs, measured, threshold) {
    const m = UNIVERSAL_ORACLE_META[key];
    return { ruleId: m.id, ruleName: m.name, severity: 'CRITICAL', scenario: ctx.scenario || 'default', actOrPhase: ctx.actOrPhase || 'live', frameIndex, objectsInvolved: objs, measuredValue: measured, threshold, suspectedFiles: m.suspectedFiles };
  }

  function evaluate({ scene, state = {}, phy = {}, snap = {}, ctx = {}, win = window }) {
    const out = [];
    if (!scene || !THREE) return out;
    const f = snap.frameIndex || 0;
    const fxDiag = win?.SafeLiftDestructionFx?.getDiagnostics?.() || null;
    const isShattered = Boolean(fxDiag?.crate?.shattered);
    const cargoNode = scene.getObjectByName('Cargo_Payload_Root');
    const beamNode = (() => { let b = null; scene.traverse((o) => { if (!b && o.visible && o.userData?.gearKind === 'beam') b = o; }); return b; })();
    const oogNode = cargoNode?.getObjectByName?.('flatRackOogCargo') || cargoNode?.getObjectByName?.('openTopOogCargo') || null;
    if (!isShattered && cargoNode?.visible && (state.cargoType === 'crate' || state.cargoType === 'flatrack')) {
      const targetBoxObj = (state.cargoType === 'flatrack' && oogNode?.visible) ? oogNode : cargoNode;
      stateMem.preShatterBox = new THREE.Box3().setFromObject(targetBoxObj);
    }

    // === AAA-U1: Universal All-Pairs Solid Interpenetration (N×N > 12 mm) ===
    if (!isShattered) {
      const obbs = [];
      if (beamNode?.visible) collectEntityObbs(THREE, beamNode, 'beam', obbs);
      if (cargoNode?.visible) {
        if (state.cargoType === 'flatrack') appendFlatRackFrameObbs(THREE, cargoNode, state, obbs);
        else collectEntityObbs(THREE, cargoNode, 'cargo_shell', obbs, oogNode);
      }
      if (oogNode?.visible) collectEntityObbs(THREE, oogNode, 'cargo_oog', obbs);
      const fleet = scene.getObjectByName('SafeLiftTransportFleetGroup');
      if (fleet?.visible) {
        for (const ch of fleet.children) {
          if (!ch.visible || !/^TransportRig_/.test(ch.name || '')) continue;
          const id = ch.name.replace('TransportRig_', '');
          collectEntityObbs(THREE, ch.getObjectByName(`TransportTrailerBody_${id}`), `trailer_${id}`, obbs, null, 20);
          collectEntityObbs(THREE, ch.getObjectByName(`TransportTractorBody_${id}`), `tractor_${id}`, obbs, null, 14);
        }
      }
      const dunnage = scene.getObjectByName('Timber_Dunnage');
      if (dunnage?.visible) collectEntityObbs(THREE, dunnage, 'dunnage', obbs, null, 8);

      const reportedPairs = new Set();
      for (let i = 0; i < obbs.length; i++) {
        for (let j = i + 1; j < obbs.length; j++) {
          const a = obbs[i], b = obbs[j];
          if (a.entityId === b.entityId) continue;
          const pairKey = a.entityId < b.entityId ? `${a.entityId}|${b.entityId}` : `${b.entityId}|${a.entityId}`;
          if (reportedPairs.has(pairKey)) continue;
          // Exclude valid kingpin/fifth-wheel mechanical coupler contact zone between paired tractor & trailer
          if ((a.entityId.startsWith('tractor_') && b.entityId === a.entityId.replace('tractor_', 'trailer_'))
            || (b.entityId.startsWith('tractor_') && a.entityId === b.entityId.replace('tractor_', 'trailer_'))) {
            if (Math.min(a.c.y, b.c.y) >= 0.48 && Math.max(a.c.y, b.c.y) <= 1.75) continue;
          }
          const pen = obbOverlapDepthM(a, b);
          if (pen > 0.012) {
            reportedPairs.add(pairKey);
            out.push(makeV('AAA_U1_SOLID_INTERPENETRATION', ctx, f, [a.entityId, b.entityId], `pen=${(pen * 1000).toFixed(1)}mm (${a.partName}×${b.partName})`, '<= 12mm'));
          }
        }
      }
    }

    // === AAA-U2: Gravity-True Cable & Anti-Balloon ===
    const isSts = state.beamType === 'container_spreader';
    const isStsDirect = isSts && (state.stsAttachMode || 'direct') !== 'cable';
    if (!isStsDirect && Array.isArray(phy?.cables)) {
      for (let i = 0; i < phy.cables.length; i++) {
        const c = phy.cables[i];
        if (!c || c.broken || (isSts && c.role === 'upper')) continue;
        const L0 = (Number.isFinite(c._liveL0) && c._liveL0 > 0.25) ? c._liveL0 : (Number(c.L0) || 0);
        const nodes = Array.isArray(c.xpbdNodes) ? c.xpbdNodes : null;
        const wA = c._liveA || c.wA || (nodes ? nodes[0] : null);
        const wB = c._liveB || c.wB || (nodes ? nodes[nodes.length - 1] : null);
        if (!wA || !wB || L0 <= 0.1) continue;
        const chord = Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z);
        if (chord >= 0.995 * L0) continue;
        let arcLen = Number.isFinite(c._morphArcM) ? c._morphArcM : chord;
        let maxLat = 0, midY = (wA.y + wB.y) * 0.5;
        if (nodes && nodes.length >= 3) {
          arcLen = 0;
          for (let k = 1; k < nodes.length; k++) arcLen += Math.hypot(nodes[k].x - nodes[k - 1].x, nodes[k].y - nodes[k - 1].y, nodes[k].z - nodes[k - 1].z);
          const hx = wB.x - wA.x, hz = wB.z - wA.z, hLen = Math.hypot(hx, hz);
          const nx = hLen > 0.02 ? -hz / hLen : 0, nz = hLen > 0.02 ? hx / hLen : 0;
          for (let k = 1; k < nodes.length - 1; k++) {
            const dx = nodes[k].x - wA.x, dz = nodes[k].z - wA.z;
            const lat = hLen > 0.02 ? Math.abs(dx * nx + dz * nz) : Math.hypot(dx, dz);
            if (lat > maxLat) maxLat = lat;
          }
          midY = nodes[Math.floor(nodes.length / 2)].y;
        }
        const chordMidY = (wA.y + wB.y) * 0.5;
        const ratio = arcLen / L0;
        const tension = Number(c.tensionT) || 0;
        const label = `Cable_${c.role || 'leg'}_${c.index ?? i}`;
        if (ratio < 0.985 || ratio > 1.015) out.push(makeV('AAA_U2_GRAVITY_CABLE_BALLOON', ctx, f, [label], `slackArcRatio=${ratio.toFixed(3)}`, '[0.985..1.015]'));
        if (tension > 0.01) out.push(makeV('AAA_U2_GRAVITY_CABLE_BALLOON', ctx, f, [label], `slackTension=${tension.toFixed(2)}t`, '=== 0'));
        if (maxLat > 0.05 * L0) out.push(makeV('AAA_U2_GRAVITY_CABLE_BALLOON', ctx, f, [label], `lateralBulge=${(maxLat * 1000).toFixed(0)}mm (${(maxLat / L0 * 100).toFixed(1)}% L0)`, '<= 5% L0'));
        if (midY >= chordMidY - 0.001) out.push(makeV('AAA_U2_GRAVITY_CABLE_BALLOON', ctx, f, [label], `midY=${midY.toFixed(3)} >= chordMidY=${chordMidY.toFixed(3)}`, 'midY < chordMidY'));
      }
    }

    // === AAA-U3: Emergent Gravity & Anti-Teleport ===
    const cPos = snap.cargoPos || null;
    const cVel = phy?.cargoVel ? Math.hypot(phy.cargoVel.x || 0, phy.cargoVel.y || 0, phy.cargoVel.z || 0) : Math.abs(snap.cargoVelY || 0);
    if (cPos && stateMem.prevCargoPos && !snap.expectedJump && f > stateMem.prevFrame) {
      const df = Math.max(1, f - stateMem.prevFrame);
      const stepDist = Math.hypot(cPos[0] - stateMem.prevCargoPos[0], cPos[1] - stateMem.prevCargoPos[1], cPos[2] - stateMem.prevCargoPos[2]);
      if (stepDist / df > 0.45) out.push(makeV('AAA_U3_EMERGENT_GRAVITY_TELEPORT', ctx, f, ['Cargo'], `jumpPerFrame=${(stepDist / df).toFixed(3)}m`, '<= 0.45m/frame'));
      if (stateMem.prevSpeed < 0.05 && cVel > 2.5 && (snap.brokenCableCount || 0) === 0 && !phy.freeFall) {
        out.push(makeV('AAA_U3_EMERGENT_GRAVITY_TELEPORT', ctx, f, ['Cargo'], `energySpike v=${cVel.toFixed(2)}m/s from rest`, '<= 2.5m/s'));
      }
    }
    const minY = snap.cargo?.minY ?? 0;
    const trSupportY = Math.max(Number(state?.transportSupportY) || 0, Number(phy?._v80SupportY) || 0);
    const supportedByRig = (snap.rigs || []).some((r) => r.trailerBox && (Math.abs(minY - r.trailerBox.maxY) < 0.12 || (trSupportY > 0.5 && Math.abs(minY - trSupportY) < 0.12)))
      || (trSupportY > 0.05 && trSupportY <= 0.30 && Math.abs(minY - trSupportY) < 0.08);
    const liveCargoCables = (snap.cables || []).filter((c) => !c.broken).length;
    const hasTautCable = (snap.cables || []).some((c) => !c.broken && (c.tensionT > 0.01 || c.chord >= 0.992 * c.L0))
      || (liveCargoCables > 0 && ((Number(snap.measuredLiftLoadT) || 0) > 0.1 || liveCargoCables >= 2));
    const abnormalUpward = (snap.cargoVelY ?? 0) > 6.0;
    const unsupportedAir = minY > 0.15 && !supportedByRig && (!hasTautCable || abnormalUpward) && !snap.stsDirectLocked && !state.poseLock;
    if (unsupportedAir && !snap.expectedJump) {
      stateMem.hoverSamples++;
      const dy = stateMem.prevCargoPos ? (cPos[1] - stateMem.prevCargoPos[1]) : -1;
      if ((abnormalUpward && minY > 0.35) || (stateMem.hoverSamples >= 3 && (snap.cargoVelY ?? 0) >= -0.02 && dy >= -0.005)) {
        out.push(makeV('AAA_U3_EMERGENT_GRAVITY_TELEPORT', ctx, f, ['Cargo'], `hoverAirborne minY=${minY.toFixed(2)}m vy=${(snap.cargoVelY || 0).toFixed(3)}`, 'vy < 0'));
      }
    } else stateMem.hoverSamples = 0;
    if (cPos) { stateMem.prevCargoPos = cPos.slice(); stateMem.prevFrame = f; stateMem.prevSpeed = cVel; }

    // === AAA-U4: True Structural Destruction Integrity ===
    if (isShattered) {
      const crateGrp = scene.getObjectByName('SafeLiftWoodenCrateShatterGroup');
      const hasSplitHalves = Boolean(crateGrp?.getObjectByName?.('left_hull_half')?.visible || crateGrp?.getObjectByName?.('right_hull_half')?.visible || crateGrp?.getObjectByName?.('BowlFracturedCrateShell')?.visible);
      let intactCrateVisible = false;
      const targetVisual = (state.cargoType === 'flatrack' && oogNode) ? oogNode : cargoNode;
      if (targetVisual?.visible) {
        targetVisual.traverse((o) => {
          if (o.isMesh && o.visible && /crate|wood|cargo_box|oog_crate/i.test(`${o.name || ''} ${o.parent?.name || ''}`) && !/left_hull|right_hull|skid|pallet|inner_machinery/i.test(o.name || '')) intactCrateVisible = true;
        });
      }
      if (intactCrateVisible || !hasSplitHalves) {
        out.push(makeV('AAA_U4_STRUCTURAL_DESTRUCTION', ctx, f, ['WoodenCrate'], `intactVisible=${intactCrateVisible}, splitHalves=${hasSplitHalves}`, 'intact=false & splitHalves=true'));
      }
      if (crateGrp?.visible) {
        const wb = new THREE.Box3();
        let badAspect = 0, outOfBounds = 0, subFloor = 0;
        for (const ch of crateGrp.children) {
          if (!ch.visible || !/BrokenWoodPlank|BrokenWoodRail/i.test(ch.name || '')) continue;
          if (ch.isMesh && ch.geometry) {
            if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
            const sz = new THREE.Vector3(); ch.geometry.boundingBox.getSize(sz);
            const maxD = Math.max(sz.x, sz.y, sz.z), minD = Math.max(1e-4, Math.min(sz.x, sz.y, sz.z));
            if (maxD / minD < 3.5) badAspect++;
          }
          if (stateMem.preShatterBox && ch.userData?.spawnPos) {
            const sp = ch.userData.spawnPos;
            const exp = stateMem.preShatterBox.clone().expandByScalar(0.25);
            if (!exp.containsPoint(new THREE.Vector3(sp.x, sp.y, sp.z))) outOfBounds++;
          }
          wb.setFromObject(ch);
          if (!wb.isEmpty() && wb.min.y < -0.008) subFloor++;
        }
        if (badAspect > 0) out.push(makeV('AAA_U4_STRUCTURAL_DESTRUCTION', ctx, f, ['WoodenPlanks'], `cubeDebrisCount=${badAspect}`, 'aspect >= 3.5'));
        if (outOfBounds > 0) out.push(makeV('AAA_U4_STRUCTURAL_DESTRUCTION', ctx, f, ['WoodenPlanks'], `spawnOutsideBox=${outOfBounds}`, 'inside preShatterBox'));
        if (subFloor > 0) out.push(makeV('AAA_U4_STRUCTURAL_DESTRUCTION', ctx, f, ['WoodenPlanks'], `subFloorPlanks=${subFloor}`, 'minY >= -8mm'));
      }
    }
    return out;
  }

  return {
    evaluate,
    reset: () => { stateMem.prevCargoPos = null; stateMem.prevFrame = 0; stateMem.prevSpeed = 0; stateMem.hoverSamples = 0; stateMem.preShatterBox = null; }
  };
}
