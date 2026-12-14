// @purpose: Dựng 1/2/4 container mẫu, khung Ghost ISO, rãnh Cell-Guide tàu & bộ cáp 4 nhánh có Ma ní Omega/Thimble/Móc gù cho Tab 3 /academy/
import * as THREE from 'three';
import { STS_SUITE_ISO, STS_SUITE_MODES, computeStsTargets } from '../core/sts/StsSuiteSpecs.js';
import {
  createRiggingOmegaShackle, createThimbleAndSwagedFerrule,
  createISOCornerLugHook, createDynamicCatenaryRopeMesh
} from '../graphics/sts/StsRiggingHardwareHelper.js';
import { disposeObject3D } from '../graphics/PerformanceOptimizer.js';

const CONTAINER_COLORS = [0x1c4e80, 0x135d47, 0x9e2a22, 0xc45b12];
const UP_VEC = new THREE.Vector3(0, 1, 0);

function makeContainerBox(len, cx, cz, colorHex) {
  const H = 2.591;
  const W = STS_SUITE_ISO.WIDTH_EXT;
  const g = new THREE.Group();
  const matBody = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.32, roughness: 0.56 });
  const matCast = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(len, H, W), matBody);
  body.position.set(cx, -H * 0.5, cz);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  const xOff = len * 0.5 - STS_SUITE_ISO.END_OFFSET_X;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cc = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.118, 0.162), matCast);
    cc.position.set(cx + sx * xOff, -0.059, cz + sz * STS_SUITE_ISO.Z_TWISTLOCK);
    g.add(cc);
  }
  return g;
}

function makeWireBox(len, h, w, colorHex) {
  const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(len, h, w));
  const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.75 });
  return new THREE.LineSegments(geo, mat);
}

export function createStsLabCargoAndRig(mats) {
  const root = new THREE.Group();
  root.name = 'STS_Lab_Cargo_And_QA';

  const cargoGroup = new THREE.Group(); cargoGroup.name = 'Sample_Containers'; root.add(cargoGroup);
  const ghostGroup = new THREE.Group(); ghostGroup.name = 'Ghost_ISO_Envelope'; root.add(ghostGroup);
  const cellGroup = new THREE.Group(); cellGroup.name = 'Ship_Cell_Guides'; root.add(cellGroup);
  const slingGroup = new THREE.Group(); slingGroup.name = 'Four_Leg_Master_Slings'; root.add(slingGroup);

  const ramShackles = [-1, 1].map(() => {
    const sh = createRiggingOmegaShackle(mats, { mode: 'ramshorn' });
    slingGroup.add(sh); return sh;
  });
  const topShackles = [0, 1, 2, 3].map(() => {
    const sh = createRiggingOmegaShackle(mats, { mode: 'standard', scale: 0.95 });
    slingGroup.add(sh); return sh;
  });
  const topThimbles = [0, 1, 2, 3].map(() => { const t = createThimbleAndSwagedFerrule(mats, 0.95); slingGroup.add(t); return t; });
  const botThimbles = [0, 1, 2, 3].map(() => { const t = createThimbleAndSwagedFerrule(mats, 0.95); slingGroup.add(t); return t; });
  const botShackles = [0, 1, 2, 3].map(() => { const s = createRiggingOmegaShackle(mats, { mode: 'standard', scale: 0.90 }); slingGroup.add(s); return s; });
  const cornerHooks = [0, 1, 2, 3].map(() => { const h = createISOCornerLugHook(mats); slingGroup.add(h); return h; });
  const ropes = [0, 1, 2, 3].map(() => { const r = createDynamicCatenaryRopeMesh(mats, 0.015, 20, 8); slingGroup.add(r.mesh); return r; });

  let builtKey = '';
  let cargoSpanX = 2.9265;
  let lastRigTel = { angleDeg: 58, sinTheta: 0.85, sagM: 0 };

  function clearGroup(g) {
    while (g.children.length) {
      const c = g.children[0];
      g.remove(c);
      disposeObject3D(c);
    }
  }

  function syncLayout(state) {
    const t = computeStsTargets(state.fleet, state.mode, state.twinGap, state.tandemGap);
    const isSling = (state.fleet === 'hook_beam' || state.fleet === 'headblock');
    const effMode = isSling ? '20ft' : t.effMode;
    const key = `${state.fleet}|${effMode}|${t.isTwin}|${t.gap.toFixed(3)}|${t.tandemGap.toFixed(3)}`;

    if (key !== builtKey) {
      builtKey = key;
      clearGroup(cargoGroup);
      clearGroup(ghostGroup);
      clearGroup(cellGroup);

      const lanes = state.fleet === 'tandem_sts' ? [-t.tandemZ, t.tandemZ] : [0];
      const modeSpec = STS_SUITE_MODES[effMode] || STS_SUITE_MODES['40ft'];
      cargoSpanX = modeSpec.xOuter;

      let colorIdx = 0;
      lanes.forEach((lz) => {
        if (t.isTwin && !isSling) {
          const len20 = STS_SUITE_MODES['20ft'].extL;
          const cx = t.gap * 0.5 + len20 * 0.5;
          cargoGroup.add(makeContainerBox(len20, -cx, lz, CONTAINER_COLORS[colorIdx++ % 4]));
          cargoGroup.add(makeContainerBox(len20, cx, lz, CONTAINER_COLORS[colorIdx++ % 4]));
          const totalL = len20 * 2 + t.gap;
          const gb = makeWireBox(totalL, 2.591, STS_SUITE_ISO.WIDTH_EXT, 0x38bdf8);
          gb.position.set(0, -1.2955, lz); ghostGroup.add(gb);
        } else {
          cargoGroup.add(makeContainerBox(modeSpec.extL, 0, lz, CONTAINER_COLORS[colorIdx++ % 4]));
          const gb = makeWireBox(modeSpec.extL, 2.591, STS_SUITE_ISO.WIDTH_EXT, 0x38bdf8);
          gb.position.set(0, -1.2955, lz); ghostGroup.add(gb);
        }
        const cellMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.45, transparent: true, opacity: 0.45 });
        const cellLen = t.isTwin && !isSling ? (12.116 + t.gap) : modeSpec.extL;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 6.4, 0.08), cellMat);
          post.position.set(sx * (cellLen * 0.5 + 0.06), 0.3, lz + sz * (STS_SUITE_ISO.HALF_WIDTH_EXT + 0.06));
          cellGroup.add(post);
        }
      });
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
    if (!state.showCargo || !isSling) {
      slingGroup.visible = false;
      return lastRigTel;
    }

    slingGroup.visible = true;
    const isHook = state.fleet === 'hook_beam';
    ramShackles.forEach((s) => { s.visible = isHook; });
    topShackles.forEach((s) => { s.visible = !isHook; });

    const corners = [
      [-cargoSpanX, -STS_SUITE_ISO.Z_TWISTLOCK], [cargoSpanX, -STS_SUITE_ISO.Z_TWISTLOCK],
      [-cargoSpanX, STS_SUITE_ISO.Z_TWISTLOCK], [cargoSpanX, STS_SUITE_ISO.Z_TWISTLOCK]
    ];
    const yaw = cargoGroup.rotation.y;

    if (isHook) {
      [-1, 1].forEach((side, idx) => {
        const localPos = new THREE.Vector3(side * 0.314, suiteRootY + 0.844, 0).applyAxisAngle(UP_VEC, swivelRad);
        ramShackles[idx].position.copy(localPos);
        ramShackles[idx].rotation.set(0, swivelRad, 0);
      });
    }

    let angSum = 0; let sinSum = 0; let maxSag = 0;
    corners.forEach(([cx, cz], i) => {
      const botBase = new THREE.Vector3(cx, cargoY, cz).applyAxisAngle(UP_VEC, yaw);
      cornerHooks[i].position.copy(botBase);
      cornerHooks[i].rotation.set(0, yaw, 0);

      const botPin = new THREE.Vector3(botBase.x, botBase.y + 0.155, botBase.z);
      let topAnchor;
      if (isHook) {
        const sideIdx = cx < 0 ? 0 : 1;
        const zOff = cz < 0 ? -0.044 : 0.044;
        topAnchor = new THREE.Vector3((sideIdx === 0 ? -0.314 : 0.314), suiteRootY + 0.844 - 0.285, zOff).applyAxisAngle(UP_VEC, swivelRad);
      } else {
        const sx = cx < 0 ? -1 : 1;
        const sz = cz < 0 ? -1 : 1;
        topAnchor = new THREE.Vector3(sx * 2.320, suiteRootY + 1.584, sz * 1.018);
        topShackles[i].position.copy(topAnchor);
        topShackles[i].rotation.set(Math.PI, 0, 0);
        topAnchor = new THREE.Vector3(topAnchor.x, topAnchor.y - 0.185, topAnchor.z);
      }

      const dir = new THREE.Vector3().subVectors(topAnchor, botPin);
      const chord = Math.max(0.4, dir.length());
      const unit = dir.clone().normalize();
      const sinTh = Math.max(0.25, Math.min(1.0, Math.abs(unit.y)));
      angSum += THREE.MathUtils.radToDeg(Math.asin(sinTh));
      sinSum += sinTh;

      botShackles[i].position.copy(botPin);
      botShackles[i].quaternion.setFromUnitVectors(UP_VEC, unit);
      const botRopePt = botPin.clone().addScaledVector(unit, 0.42);
      const topRopePt = topAnchor.clone().addScaledVector(unit, -0.26);

      botThimbles[i].position.copy(botPin.clone().addScaledVector(unit, 0.17));
      botThimbles[i].quaternion.setFromUnitVectors(UP_VEC, unit);
      topThimbles[i].position.copy(topAnchor);
      topThimbles[i].quaternion.setFromUnitVectors(UP_VEC, unit.clone().negate());

      const slack = cargoY <= 0.015 ? Math.min(0.28, Math.max(0.04, 0.30 - state.hoistY * 0.45)) : 0.0;
      maxSag = Math.max(maxSag, slack);
      ropes[i].updateGeometry(botRopePt, topRopePt, new THREE.Vector3(0, -1, 0), slack);
    });

    lastRigTel = { angleDeg: angSum / 4, sinTheta: sinSum / 4, sagM: maxSag };
    return lastRigTel;
  }

  function dispose() {
    disposeObject3D(root);
  }

  return { group: root, syncLayout, updateSlingsAndCargoPose, getRigTelemetry: () => lastRigTel, dispose };
}
