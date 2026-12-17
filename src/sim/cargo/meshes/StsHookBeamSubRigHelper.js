// @purpose: SL-HB65/SL-CHB65 forged Ramshorn master links, modular/basket sub-rigs, seating & live 360-deg swivel sync
import {
  STS_SUB_RIG_MODES,
  isFixedFrameQcEquipment,
  resolveDefaultQcSubRigMode,
  computeSwivelledRamshornHornsLocal,
  assignCornersToSwivelledHorns,
  solveQcSpecialRigLayout,
  ensureSafeRatedSwlT,
  solveMarketRiggingDimensions
} from '../../../core/index.js';

const CORNER_SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

function cargoTopAndSpan(state, phy, cargoShellTopRaw) {
  const L = Math.max(1.2, Number(state.L) || 6.058);
  const W = Math.max(0.8, Number(state.W) || 2.438);
  const H = Math.max(0.8, Number(state.H) || 2.591);
  const shellTop = typeof cargoShellTopRaw === 'function'
    ? cargoShellTopRaw()
    : ((phy?.cargoPos?.y != null ? phy.cargoPos.y + H * 0.5 : H));
  const corners = CORNER_SIGNS.map(([sx, sz], idx) => {
    const lug = state.lugs?.[idx];
    return { idx, x: Number.isFinite(lug?.x) ? lug.x : sx * L * 0.5, z: Number.isFinite(lug?.z) ? lug.z : sz * W * 0.5 };
  });
  return {
    cargoHalfX: L * 0.5, cargoHalfZ: W * 0.5, cargoTopY: shellTop + 0.12,
    cargoLengthM: L, cargoWeightT: Math.max(1, Number(state.weight) || 20),
    isContainer: (state.cargoCategory || state.cargoType || 'container') !== 'project_cargo',
    cargoCornersLocal: corners
  };
}

export function attachQcRamshornMasterLinks(THREE, hookPivotGroup, state) {
  if (!THREE || !hookPivotGroup) return;
  hookPivotGroup.children.filter((c) => c.userData?.isRamshornLink).forEach((o) => hookPivotGroup.remove(o));
  const linkMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36, metalness: 0.78 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.85 });
  for (const sx of [-1, 1]) {
    const grp = new THREE.Group();
    grp.name = sx < 0 ? 'RAMSHORN_MASTER_LINK_L' : 'RAMSHORN_MASTER_LINK_R';
    grp.userData.isRamshornLink = true;
    grp.position.set(sx * 0.314, -0.255, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 12, 24), linkMat);
    ring.scale.set(0.78, 1.32, 1.0);
    grp.add(ring);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.082, 12), collarMat);
    pin.position.set(0, -0.105, 0);
    pin.rotation.z = Math.PI * 0.5;
    grp.add(pin);
    hookPivotGroup.add(grp);
  }
  if (state && Number.isFinite(Number(state.stsHookSwivelDeg))) {
    hookPivotGroup.rotation.y = (Number(state.stsHookSwivelDeg) * Math.PI) / 180;
  }
}

export function attachQcSubRigVisuals(THREE, spreaderRootGroup, state, targets, seatOffsetY) {
  if (!THREE || !spreaderRootGroup) return null;
  spreaderRootGroup.children.filter((c) => c.userData?.isQcSubRig).forEach((o) => spreaderRootGroup.remove(o));
  const span = cargoTopAndSpan(state, null, null);
  const layout = solveQcSpecialRigLayout({
    fleet: state.stsFleetFamily, explicitSubRigMode: state.stsSubRigMode || undefined,
    hookSwivelDeg: state.stsHookSwivelDeg || 0, ...span, seatOffsetY
  });
  const dyRel = (yWorld) => +(yWorld - layout.assemblyY).toFixed(4);
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.72 });

  if (layout.subRigMode === STS_SUB_RIG_MODES.ramshorn_spreader) {
    const grp = new THREE.Group();
    grp.userData.memberId = 'sub_main';
    grp.userData.isQcSubRig = true;
    grp.position.set(0, dyRel(layout.beamCenterY), 0);
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(layout.beamHalfX * 2, 0.24, 0.24), yellowMat));
    for (const sx of [-1, 1]) {
      const topLug = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.06), darkMat);
      topLug.position.set(sx * layout.beamUpperX, 0.19, 0);
      grp.add(topLug);
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, layout.dropZ * 2 + 0.16), yellowMat);
      cheek.position.set(sx * layout.beamHalfX, -0.02, 0);
      grp.add(cheek);
      for (const sz of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), darkMat);
        ear.position.set(sx * layout.beamHalfX, -0.20, sz * layout.dropZ);
        grp.add(ear);
      }
    }
    spreaderRootGroup.add(grp);
  } else if (layout.subRigMode === STS_SUB_RIG_MODES.ramshorn_basket) {
    for (const sx of [-1, 1]) {
      const bar = new THREE.Group();
      bar.userData.memberId = sx < 0 ? 'bar_neg' : 'bar_pos';
      bar.userData.isQcSubRig = true;
      bar.position.set(sx * layout.barHalfX, dyRel(layout.barCenterY), 0);
      bar.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, layout.barHalfZ * 2), yellowMat));
      for (const sz of [-1, 1]) {
        for (const sy of [0.12, -0.12]) {
          const lug = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.12), darkMat);
          lug.position.set(0, sy, sz * layout.barHalfZ);
          bar.add(lug);
        }
      }
      spreaderRootGroup.add(bar);
    }
  }
  return layout;
}

export function buildQcSpecialBeamRecipe({ THREE, state, phy, endOf }) {
  const fleet = String(state.stsFleetFamily || 'hook_beam').toLowerCase() === 'headblock' ? 'headblock' : 'hook_beam';
  const span = cargoTopAndSpan(state, phy, null);
  const resolvedMode = resolveDefaultQcSubRigMode({ fleet, explicitSubRigMode: state.stsSubRigMode || undefined, ...span });
  state.stsSubRigMode = resolvedMode;
  const layout = solveQcSpecialRigLayout({
    fleet, explicitSubRigMode: resolvedMode, hookSwivelDeg: state.stsHookSwivelDeg || 0, ...span
  });
  if (phy) phy._qcLayout = layout;
  const bodies = [{
    id: 'assembly', mass: fleet === 'hook_beam' ? 7800 : 4200,
    length: fleet === 'hook_beam' ? 5.36 : 5.20, axis: 'x',
    origin: new THREE.Vector3(), members: ['spreader_main', 'endPlus', 'endMinus']
  }];
  const cables = [];
  [[0.55, 0.48, 0.32], [-0.55, 0.48, 0.32], [-0.55, 0.48, -0.32], [0.55, 0.48, -0.32]].forEach((p, i) => {
    cables.push({ role: 'upper', index: i, a: endOf('hook'), b: endOf('body', 'assembly', p[0], p[1], p[2]) });
  });
  if (layout.subRigMode === STS_SUB_RIG_MODES.ramshorn_spreader) {
    bodies.push({
      id: 'sub_main', mass: Math.max(480, Math.round(layout.beamHalfX * 180)),
      length: layout.beamHalfX * 2, axis: 'x',
      origin: new THREE.Vector3(0, layout.beamCenterY - layout.assemblyY, 0), members: ['sub_main']
    });
    const upTargets = [{ idx: 0, x: -layout.beamUpperX, z: 0 }, { idx: 1, x: layout.beamUpperX, z: 0 }];
    const assign = fleet === 'headblock'
      ? upTargets.map((pt, i) => ({ horn: { x: i === 0 ? -2.32 : 2.32, y: layout.anchorY, z: 0 }, pt }))
      : assignCornersToSwivelledHorns(upTargets, layout.horns);
    assign.forEach((p, idx) => cables.push({
      role: 'hanger', index: idx,
      a: endOf('body', 'assembly', p.horn.x, p.horn.y, p.horn.z),
      b: endOf('body', 'sub_main', p.pt.x, layout.beamHalfH, p.pt.z)
    }));
    CORNER_SIGNS.forEach(([sx, sz], idx) => cables.push({
      role: 'leg', index: idx,
      a: endOf('body', 'sub_main', sx * layout.beamHalfX, -layout.beamHalfH, sz * layout.dropZ),
      b: endOf('cargo', null, 0, 0, 0, idx)
    }));
  } else if (layout.subRigMode === STS_SUB_RIG_MODES.ramshorn_basket) {
    const dyBar = layout.barCenterY - layout.assemblyY;
    const barMass = Math.max(220, Math.round(layout.barHalfZ * 180));
    bodies.push(
      { id: 'bar_neg', mass: barMass, length: layout.barHalfZ * 2, axis: 'z', origin: new THREE.Vector3(-layout.barHalfX, dyBar, 0), members: ['bar_neg'] },
      { id: 'bar_pos', mass: barMass, length: layout.barHalfZ * 2, axis: 'z', origin: new THREE.Vector3(layout.barHalfX, dyBar, 0), members: ['bar_pos'] }
    );
    (layout.pairs || []).forEach((p, idx) => cables.push({
      role: 'hanger', index: idx,
      a: endOf('body', 'assembly', p.horn.x, p.horn.y, p.horn.z),
      b: endOf('body', p.pt.x < 0 ? 'bar_neg' : 'bar_pos', 0, layout.barHalfH, p.pt.z)
    }));
    CORNER_SIGNS.forEach(([sx, sz], idx) => cables.push({
      role: 'leg', index: idx,
      a: endOf('body', sx < 0 ? 'bar_neg' : 'bar_pos', 0, -layout.barHalfH, sz * layout.barHalfZ),
      b: endOf('cargo', null, 0, 0, 0, idx)
    }));
  } else {
    (layout.pairs || []).forEach((p, idx) => cables.push({
      role: 'leg', index: p.pt.idx ?? idx,
      a: endOf('body', 'assembly', p.horn.x, p.horn.y, p.horn.z),
      b: endOf('cargo', null, 0, 0, 0, p.pt.idx ?? idx)
    }));
  }
  return { bodies, cables, lugs: null };
}

export function seatQcSpecialAssemblyToCargo(deps) {
  const { state, phy, HOOK_MASTER_OFFSET_Y, attachWorld, cargoShellTopRaw, applyBeamVisuals, syncCableRest } = deps;
  if (!phy?.beams?.length || !isFixedFrameQcEquipment(state.stsFleetFamily)) return false;
  const asm = phy.beams.find((b) => b.id === 'assembly');
  if (!asm) return false;
  const span = cargoTopAndSpan(state, phy, cargoShellTopRaw);
  const layout = solveQcSpecialRigLayout({
    fleet: state.stsFleetFamily, explicitSubRigMode: state.stsSubRigMode,
    hookSwivelDeg: state.stsHookSwivelDeg || 0, ...span
  });
  phy._qcLayout = layout;
  const cx = phy.cargoPos?.x || 0, cz = phy.cargoPos?.z || 0;
  const setBody = (b, x, y, z) => { if (b) { b.x.set(x, y, z); b.q.set(0, 0, 0, 1); b.v?.set(0, 0, 0); b.w?.set(0, 0, 0); } };
  setBody(asm, cx, layout.assemblyY, cz);
  setBody(phy.beams.find((b) => b.id === 'sub_main'), cx, layout.beamCenterY, cz);
  setBody(phy.beams.find((b) => b.id === 'bar_neg'), cx - layout.barHalfX, layout.barCenterY, cz);
  setBody(phy.beams.find((b) => b.id === 'bar_pos'), cx + layout.barHalfX, layout.barCenterY, cz);
  const mOff = typeof HOOK_MASTER_OFFSET_Y === 'number' ? HOOK_MASTER_OFFSET_Y : -0.56;
  const hookY = +(layout.assemblyY + 1.15 - mOff).toFixed(4);
  state.stsAttachMode = 'cable';
  phy.hookPos?.set(cx, hookY, cz); phy.hookTarget?.set(cx, hookY, cz);
  phy.hoistSpeed = 0; state.holdCableLength = false; state.heldCableL0 = null;
  if (typeof document !== 'undefined') {
    const lbl = document.getElementById('val-hook-y'); if (lbl) lbl.textContent = hookY.toFixed(1) + 'm';
    const inp = document.getElementById('inp-hook-y'); if (inp) inp.value = hookY.toFixed(2);
    const num = document.getElementById('num-hook-y'); if (num) num.value = hookY.toFixed(2);
  }
  const qcFallL0 = +(Math.hypot(0.55, 1.15 - 0.48, 0.32)).toFixed(4);
  phy._qcHoistFallL0 = qcFallL0;
  (phy.cables || []).forEach((c) => {
    if (c.role === 'upper') { c.L0 = c.designL0 = qcFallL0; return; }
    const isHanger = c.role === 'hanger';
    const len = isHanger ? layout.tier1.lengthM : ((layout.tier2 ? layout.tier2.lengthM : layout.tier1?.lengthM) || 4);
    c.L0 = c.designL0 = len;
    const gEntry = isHanger ? state.gear?.hangers?.[c.index] : state.gear?.legs?.[c.index];
    if (gEntry) {
      const swl = isHanger ? layout.upperSwlT : layout.lowerSwlT;
      const mkt = solveMarketRiggingDimensions({ slingType: gEntry.slingType || state.slingType || 'chain', swlT: swl, grade: gEntry.grade || '', parts: gEntry.parts || 1 });
      Object.assign(gEntry, { lengthM: +Number(len).toFixed(3), _manualLengthOverride: false, swlT: swl, diaMm: mkt.diaMm, sf: mkt.sf, mblT: mkt.mblT });
    }
  });
  applyLiveRamshornSwivel({ state, phy, deg: state.stsHookSwivelDeg || 0 });
  if (typeof syncCableRest === 'function') syncCableRest(false);
  if (typeof applyBeamVisuals === 'function') applyBeamVisuals();
  return true;
}

export function applyLiveRamshornSwivel({ state, phy, deg }) {
  const swivelDeg = ((Number(deg) || 0) % 360 + 360) % 360;
  state.stsHookSwivelDeg = swivelDeg;
  const sh = phy?.beams?.[0]?.group?.userData?.stsSuiteHandle || (typeof window !== 'undefined' ? window.spreaderRootGroup?.userData?.stsSuiteHandle : null);
  if (sh?.setState) sh.setState({ hookSwivel: swivelDeg }, true);
  if (sh?.parts?.cargoBeam?.hookPivot) sh.parts.cargoBeam.hookPivot.rotation.y = (swivelDeg * Math.PI) / 180;
  if (String(state.stsFleetFamily || '').toLowerCase() !== 'hook_beam' || state.stsSubRigMode === STS_SUB_RIG_MODES.aux_4lug || !phy?.cables?.length) {
    return swivelDeg;
  }
  const horns = computeSwivelledRamshornHornsLocal(swivelDeg, 0.380, 0.314);
  const active = phy.cables.filter((c) => c.a?.kind === 'body' && c.a?.body?.id === 'assembly');
  const targets = active.map((c, idx) => {
    if (c.b?.kind === 'body' && c.b.body) return { idx, x: (c.b.body.origin?.x || 0) + (c.b.local?.x || 0), z: (c.b.body.origin?.z || 0) + (c.b.local?.z || 0) };
    const bi = c.b?.index ?? idx;
    const lug = state.lugs?.[bi];
    return { idx, x: lug?.x ?? CORNER_SIGNS[bi % 4][0], z: lug?.z ?? CORNER_SIGNS[bi % 4][1] };
  });
  const assign = assignCornersToSwivelledHorns(targets, horns);
  active.forEach((c, idx) => {
    const h = assign[idx]?.horn || horns[0];
    if (c.a?.local?.set) c.a.local.set(h.x, h.y, h.z);
  });
  if (typeof window !== 'undefined') window.sceneRenderer?.requestWakeRender?.(45);
  return swivelDeg;
}
