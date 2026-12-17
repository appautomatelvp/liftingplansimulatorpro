// @purpose: Nạp 100% Container ISO .glb v8.0 thật (35 mã), tem ISO 6346/CSC/IMDG, sơn WCAG 2.1 đa màu, chia sẻ GPU BufferGeometry & cáp 4 nhánh cho Tab 3 /academy/
import * as THREE from 'three';
import { STS_SUITE_ISO, STS_SUITE_MODES, computeStsTargets } from '../core/sts/StsSuiteSpecs.js';
import { getIsoContainerSpec, resolveContainerGlbUrl } from '../core/IsoContainerCatalog.js';
import {
  resolveStsCargoSizeBucket, resolveAutoSyncedIsoCode, resolveSlotPaintHex
} from '../core/sts/StsIsoCargoCatalogHelper.js';
import { loadIsoContainerGlb } from '../graphics/IsoContainerGlbLoader.js';
import { attachMaritimeTagsToContainer, clearMaritimeTagsFromParent } from '../graphics/ContainerMaritimeTagsHook.js';
import { applyContainerPaintAndContrast } from '../graphics/ContainerPaintAndContrast.js';
import { pickAutoContrastContainerHex } from '../graphics/SmartContainerColorPolicy.js';
import {
  createRiggingOmegaShackle, createThimbleAndSwagedFerrule,
  createISOCornerLugHook, createDynamicCatenaryRopeMesh
} from '../graphics/sts/StsRiggingHardwareHelper.js';
import { disposeObject3D } from '../graphics/PerformanceOptimizer.js';
import { measureExactFlatRackDeckTopY, buildDeckOogDunnageAndLashingGroup } from './academy_flatrack_dunnage_lashing.js';

const UP_VEC = new THREE.Vector3(0, 1, 0);

function makeWireBox(len, h, w, colorHex) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(len, h, w)),
    new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.75 })
  );
}

function createOhfProtrudingOogBlock(lenM, widthM, cargoH, deckTopY = 0.648, isFlatRack = false) {
  const safeDeckY = Math.max(0.16, deckTopY);
  const targetTopY = cargoH + 1.38;
  const oogH = Math.max(1.5, targetTopY - safeDeckY - (isFlatRack ? 0.11 : 0));
  const cL = Math.max(2.2, lenM * 0.64);
  const cW = isFlatRack ? Math.min(2.34, Math.max(1.85, widthM - 0.12)) : Math.min(2.12, widthM - 0.30);
  if (isFlatRack) {
    return buildDeckOogDunnageAndLashingGroup(THREE, {
      deckLenM: lenM, deckWidthM: widthM, deckTopY: safeDeckY,
      oogL: cL, oogW: cW, oogH, crateColor: 0xb45309, withCap: false
    });
  }
  const grp = new THREE.Group();
  grp.name = 'OHF_OOG_Protruding_Cargo';
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(cL, oogH, cW),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68, metalness: 0.16 })
  );
  box.position.y = safeDeckY + oogH * 0.5; box.castShadow = true; box.receiveShadow = true;
  grp.add(box);
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.72 });
  [-cL * 0.32, cL * 0.32].forEach((bx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, oogH + 0.03, cW + 0.04), bandMat);
    strap.position.set(bx, safeDeckY + oogH * 0.5, 0); grp.add(strap);
  });
  grp.traverse((o) => { o.userData.isLocalProcedural = true; });
  return grp;
}

function disposeCargoWrapperSafely(wrapper) {
  if (!wrapper) return;
  clearMaritimeTagsFromParent(wrapper);
  wrapper.traverse((o) => {
    if (o.userData?.isLocalProcedural && o.geometry?.dispose) { try { o.geometry.dispose(); } catch (_) {} }
    const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    mats.forEach((m) => { if (m && typeof m.dispose === 'function') { try { m.dispose(); } catch (_) {} } });
  });
}

export function createStsLabCargoAndRig(mats, opts = {}) {
  const onAsyncReady = typeof opts.onAsyncReady === 'function' ? opts.onAsyncReady : null;
  const root = new THREE.Group(); root.name = 'STS_Lab_Cargo_And_QA';
  const cargoGroup = new THREE.Group(); cargoGroup.name = 'Real_ISO_GLB_Containers'; root.add(cargoGroup);
  const ghostGroup = new THREE.Group(); ghostGroup.name = 'Ghost_ISO_Envelope'; root.add(ghostGroup);
  const cellGroup = new THREE.Group(); cellGroup.name = 'Ship_Cell_Guides'; root.add(cellGroup);
  const slingGroup = new THREE.Group(); slingGroup.name = 'Four_Leg_Master_Slings'; root.add(slingGroup);

  const ramShackles = [-1, 1].map(() => { const s = createRiggingOmegaShackle(mats, { mode: 'ramshorn' }); slingGroup.add(s); return s; });
  const topShackles = [0, 1, 2, 3].map(() => { const s = createRiggingOmegaShackle(mats, { mode: 'standard', scale: 0.95 }); slingGroup.add(s); return s; });
  const topThimbles = [0, 1, 2, 3].map(() => { const t = createThimbleAndSwagedFerrule(mats, 0.95); slingGroup.add(t); return t; });
  const botThimbles = [0, 1, 2, 3].map(() => { const t = createThimbleAndSwagedFerrule(mats, 0.95); slingGroup.add(t); return t; });
  const botShackles = [0, 1, 2, 3].map(() => { const s = createRiggingOmegaShackle(mats, { mode: 'standard', scale: 0.90 }); slingGroup.add(s); return s; });
  const cornerHooks = [0, 1, 2, 3].map(() => { const h = createISOCornerLugHook(mats); slingGroup.add(h); return h; });
  const ropes = [0, 1, 2, 3].map(() => { const r = createDynamicCatenaryRopeMesh(mats, 0.015, 18, 6); slingGroup.add(r.mesh); return r; });

  let builtKey = '';
  let requestToken = 0;
  let disposed = false;
  let cargoSpanX = 2.9265;
  let lastRigTel = { angleDeg: 58, sinTheta: 0.85, sagM: 0 };

  const clearCargoGroup = () => {
    while (cargoGroup.children.length) {
      const c = cargoGroup.children[0]; cargoGroup.remove(c); disposeCargoWrapperSafely(c);
    }
  };
  const clearLocalGroup = (g) => {
    while (g.children.length) { const c = g.children[0]; g.remove(c); disposeObject3D(c); }
  };

  async function mountRealIsoContainers(state, slots, spec, is30ft) {
    const token = ++requestToken;
    const isOhf = state.fleet === 'ohf';
    const url = resolveContainerGlbUrl(spec.isoCode, { tarp: false, overHeightCargo: isOhf, collapsed: false, roofOpen: isOhf });
    const targetL = is30ft ? STS_SUITE_MODES['30ft'].extL : spec.ext.L;
    const targetW = spec.ext.W;
    const targetH = spec.ext.H;

    for (let idx = 0; idx < slots.length; idx++) {
      if (disposed || token !== requestToken) return;
      try {
        const res = await loadIsoContainerGlb(url, {
          targetL, targetW, targetH, isWithTarp: false, hingeOverhangZ: spec.hingeOverhangZ || 0, centerVertically: false
        });
        if (disposed || token !== requestToken) { if (res?.root) disposeCargoWrapperSafely(res.root); return; }
        const wrapper = new THREE.Group();
        wrapper.name = `ISO_${spec.isoCode}_Slot_${idx + 1}`;
        wrapper.position.set(slots[idx].cx, -targetH, slots[idx].cz);
        wrapper.add(res.root);

        const useAuto = state.autoContrast !== false && (!state.paintHex || state.paintHex === 'auto' || state.multiColor);
        const paintHex = useAuto
          ? pickAutoContrastContainerHex({ category: spec.category, bgHex: '#0b1120', slotIndex: idx })
          : resolveSlotPaintHex({ slotIndex: idx, isoCategory: spec.category, paintHex: state.paintHex, multiColor: state.multiColor && slots.length > 1 });
        wrapper.userData.appliedPaintHex = paintHex;
        applyContainerPaintAndContrast(res.root, paintHex, { category: spec.category, tankFrameOnly: spec.category === 'tank' });
        if (isOhf && (spec.category === 'opentop' || spec.category === 'flatrack')) {
          const isFr = spec.category === 'flatrack';
          const fallbackDeck = isFr ? (targetL < 8 ? 0.365 : 0.648) : 0.17;
          const exactDeckY = isFr ? measureExactFlatRackDeckTopY(THREE, res.root, fallbackDeck) : fallbackDeck;
          wrapper.add(createOhfProtrudingOogBlock(targetL, targetW, targetH, exactDeckY, isFr));
        }

        cargoGroup.add(wrapper);
        attachMaritimeTagsToContainer({
          THREE, parentGroup: wrapper, surfaceRoot: res.root, spec, L: targetL, W: targetW, H: targetH,
          paintHex: paintHex || '#1B3B5F', verticalOrigin: 'bottom', seed: 101 + idx * 17,
          enabled: true, onAttached: () => { if (!disposed && token === requestToken) onAsyncReady?.(); }
        });
        onAsyncReady?.();
      } catch (err) {
        console.error('❌ [STS_LAB_CARGO - LOAD_ISO_GLB]: không nạp được container .glb', spec.isoCode, err);
      }
    }
  }

  function syncLayout(state) {
    const t = computeStsTargets(state.fleet, state.mode, state.twinGap, state.tandemGap);
    const isSling = (state.fleet === 'hook_beam' || state.fleet === 'headblock');
    const effMode = isSling ? '20ft' : t.effMode;
    const syncedCode = resolveAutoSyncedIsoCode(state.isoCode, state.fleet, effMode);
    if (state.isoCode !== syncedCode) state.isoCode = syncedCode;
    const spec = getIsoContainerSpec(syncedCode) || getIsoContainerSpec('42G1');
    const is30ft = resolveStsCargoSizeBucket(state.fleet, effMode) === 30;
    const key = `${state.fleet}|${effMode}|${t.isTwin}|${t.gap.toFixed(3)}|${t.tandemGap.toFixed(3)}|${spec.isoCode}|${state.paintHex}|${Boolean(state.multiColor)}`;

    if (key !== builtKey) {
      builtKey = key;
      clearCargoGroup(); clearLocalGroup(ghostGroup); clearLocalGroup(cellGroup);
      const lanes = state.fleet === 'tandem_sts' ? [-t.tandemZ, t.tandemZ] : [0];
      const modeSpec = STS_SUITE_MODES[effMode] || STS_SUITE_MODES['40ft'];
      cargoSpanX = modeSpec.xOuter;
      const slots = [];
      const boxH = spec.ext.H || 2.591;
      const boxW = spec.ext.W || STS_SUITE_ISO.WIDTH_EXT;

      lanes.forEach((lz) => {
        if (t.isTwin && !isSling) {
          const len20 = STS_SUITE_MODES['20ft'].extL;
          const cx = t.gap * 0.5 + len20 * 0.5;
          slots.push({ cx: -cx, cz: lz }, { cx, cz: lz });
          const gb = makeWireBox(len20 * 2 + t.gap, boxH, boxW, 0x38bdf8);
          gb.position.set(0, -boxH * 0.5, lz); ghostGroup.add(gb);
        } else {
          slots.push({ cx: 0, cz: lz });
          const gb = makeWireBox(is30ft ? modeSpec.extL : spec.ext.L, boxH, boxW, 0x38bdf8);
          gb.position.set(0, -boxH * 0.5, lz); ghostGroup.add(gb);
        }
        const cellMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.45, transparent: true, opacity: 0.45 });
        const cellLen = t.isTwin && !isSling ? (12.116 + t.gap) : modeSpec.extL;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 6.4, 0.08), cellMat);
          post.position.set(sx * (cellLen * 0.5 + 0.06), 0.3, lz + sz * (STS_SUITE_ISO.HALF_WIDTH_EXT + 0.06));
          cellGroup.add(post);
        }
      });
      mountRealIsoContainers(state, slots, spec, is30ft);
    }

    cargoGroup.visible = state.showCargo;
    ghostGroup.visible = state.showGhostISO;
    cellGroup.visible = state.showCellGuide;
    slingGroup.visible = state.showCargo && isSling;
  }

  function updateSlingsAndCargoPose(state, suiteRootY, cargoY, swivelRad) {
    const isSling = (state.fleet === 'hook_beam' || state.fleet === 'headblock');
    cargoGroup.position.y = cargoY;
    cargoGroup.rotation.y = (state.fleet === 'hook_beam' && cargoY > 0.02) ? swivelRad : 0;
    if (!state.showCargo || !isSling) { slingGroup.visible = false; return lastRigTel; }
    slingGroup.visible = true;
    const isHook = state.fleet === 'hook_beam';
    ramShackles.forEach((s) => { s.visible = isHook; });
    topShackles.forEach((s) => { s.visible = !isHook; });
    const corners = [[-cargoSpanX, -STS_SUITE_ISO.Z_TWISTLOCK], [cargoSpanX, -STS_SUITE_ISO.Z_TWISTLOCK], [-cargoSpanX, STS_SUITE_ISO.Z_TWISTLOCK], [cargoSpanX, STS_SUITE_ISO.Z_TWISTLOCK]];
    const yaw = cargoGroup.rotation.y;
    if (isHook) {
      [-1, 1].forEach((side, idx) => {
        ramShackles[idx].position.copy(new THREE.Vector3(side * 0.314, suiteRootY + 0.844, 0).applyAxisAngle(UP_VEC, swivelRad));
        ramShackles[idx].rotation.set(0, swivelRad, 0);
      });
    }
    let angSum = 0; let sinSum = 0; let maxSag = 0;
    corners.forEach(([cx, cz], i) => {
      const botBase = new THREE.Vector3(cx, cargoY, cz).applyAxisAngle(UP_VEC, yaw);
      cornerHooks[i].position.copy(botBase); cornerHooks[i].rotation.set(0, yaw, 0);
      const botPin = new THREE.Vector3(botBase.x, botBase.y + 0.155, botBase.z);
      let topAnchor;
      if (isHook) {
        topAnchor = new THREE.Vector3(cx < 0 ? -0.314 : 0.314, suiteRootY + 0.559, cz < 0 ? -0.044 : 0.044).applyAxisAngle(UP_VEC, swivelRad);
      } else {
        const p = new THREE.Vector3(cx < 0 ? -2.320 : 2.320, suiteRootY + 1.584, cz < 0 ? -1.018 : 1.018);
        topShackles[i].position.copy(p); topShackles[i].rotation.set(Math.PI, 0, 0);
        topAnchor = new THREE.Vector3(p.x, p.y - 0.185, p.z);
      }
      const unit = new THREE.Vector3().subVectors(topAnchor, botPin).normalize();
      const sinTh = Math.max(0.25, Math.min(1.0, Math.abs(unit.y)));
      angSum += THREE.MathUtils.radToDeg(Math.asin(sinTh)); sinSum += sinTh;
      botShackles[i].position.copy(botPin); botShackles[i].quaternion.setFromUnitVectors(UP_VEC, unit);
      botThimbles[i].position.copy(botPin.clone().addScaledVector(unit, 0.17)); botThimbles[i].quaternion.setFromUnitVectors(UP_VEC, unit);
      topThimbles[i].position.copy(topAnchor); topThimbles[i].quaternion.setFromUnitVectors(UP_VEC, unit.clone().negate());
      const slack = cargoY <= 0.015 ? Math.min(0.28, Math.max(0.04, 0.30 - state.hoistY * 0.45)) : 0.0;
      maxSag = Math.max(maxSag, slack);
      ropes[i].updateGeometry(botPin.clone().addScaledVector(unit, 0.42), topAnchor.clone().addScaledVector(unit, -0.26), new THREE.Vector3(0, -1, 0), slack);
    });
    lastRigTel = { angleDeg: angSum / 4, sinTheta: sinSum / 4, sagM: maxSag };
    return lastRigTel;
  }

  function dispose() {
    disposed = true; requestToken += 1;
    clearCargoGroup(); clearLocalGroup(ghostGroup); clearLocalGroup(cellGroup); disposeObject3D(slingGroup);
  }
  return { group: root, syncLayout, updateSlingsAndCargoPose, getRigTelemetry: () => lastRigTel, dispose };
}
