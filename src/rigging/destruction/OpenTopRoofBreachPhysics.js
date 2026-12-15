// @purpose: Vật lý phá hủy chuyên biệt Open Top (bảo toàn 100% vỏ thép xanh 0 biến mất + Vách Đặc 4 mặt 0mm lốp xuyên thành + bung bạt/kèo theo động năng) & ISO Tank (xì hơi van đỉnh, 0 bung cửa) (SafeLift3D v7.6)
import * as THREE from 'three';
import { playPhysicsImpactSound } from '../../sim/PhysicsImpactAudio.js';
import { stepRigidDebrisBody, computeRotatedBoxExtY } from './RigidDebrisCollisionAndSleep.js';
import { buildHollowContainerShell, enforceHollowShellContainment, measureHollowWallPenetrationMm } from './HollowShellCollisionGuard.js';
import { createSoftDustTexture } from './CrateShatterGeometryHelper.js';
import { evaluateImpactEnergyTier } from '../../core/ImpactEnergyDamageModel.js';

const _wPos = new THREE.Vector3(), _wQuat = new THREE.Quaternion(), _box = new THREE.Box3(), _sz = new THREE.Vector3();

export function isOpenTopContainer(state = {}) {
  const ct = String(state?.cargoType || '').toLowerCase(), iso = String(state?.isoCode || '').toUpperCase();
  const fam = String(state?.isoFamily || state?.family || '').toLowerCase();
  return fam === 'opentop' || ct.includes('opentop') || /^(22U1|42U1|45U1|28U1)$/.test(iso);
}

export function isIsoTankContainer(state = {}) {
  const ct = String(state?.cargoType || '').toLowerCase(), iso = String(state?.isoCode || '').toUpperCase();
  const fam = String(state?.isoFamily || state?.family || '').toLowerCase();
  return fam === 'tank' || ct.includes('isotank') || ct === 'tank' || /^(22T|42T)/.test(iso);
}

function disposeTree(obj) {
  if (!obj) return;
  const gs = new Set(), ms = new Set();
  obj.traverse((o) => {
    if (o.geometry && !gs.has(o.geometry)) { gs.add(o.geometry); o.geometry.dispose?.(); }
    (Array.isArray(o.material) ? o.material : (o.material ? [o.material] : [])).forEach((m) => { if (m && !ms.has(m)) { ms.add(m); m.map?.dispose?.(); m.dispose?.(); } });
  });
}

function buildRippedTarpSheet(L, W, colorHex = 0x1e3a5f) {
  const sheetL = Math.min(L * 0.68, 5.8), sheetW = Math.min(W * 0.88, 2.2);
  const geo = new THREE.PlaneGeometry(sheetL, sheetW, 14, 8);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, 0.08 * Math.sin(x * 2.4 + z * 1.9) + 0.05 * Math.cos(x * 4.1 - z * 3.3));
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78, metalness: 0.05, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.name = 'RippedOpenTopTarp'; m.castShadow = true; m.receiveShadow = true;
  return { mesh: m, hx: sheetL * 0.5, hy: 0.10, hz: sheetW * 0.5 };
}

/** Strict leaf-only tarp/roof-bow classifier: NEVER matches the .glb container root or steel body! */
function isLeafTarpOrBowNode(o) {
  const nm = String(o.name || '');
  if (nm === 'openTopTarpaulin' || nm === 'Roof_Bows' || nm.startsWith('Roof_Bows_')) return true;
  if (!o.isMesh) return false;
  if (/42u1|22u1|45u1|28u1|body|shell|wall|frame|door|post|floor|corten|glb|container/i.test(nm)) return false;
  const matNm = String(o.material?.name || '');
  if (/corten|steel|frame|floor|wood/i.test(matNm)) return false;
  return /(^|_)tarp|tarpaulin|canvas|roof_bow/i.test(nm) || /tarp|canvas/i.test(matNm);
}

export function createOpenTopRoofBreachController({ scene } = {}) {
  const root = new THREE.Group(); root.name = 'SafeLiftOpenTopAndTankFxGroup';
  if (scene) scene.add(root);

  const hiddenNodes = [], debrisBodies = [];
  let steamSys = null, activeShell = null, lastCargoRoot = null;
  let openTopBreached = false, tarpRipped = false, brokenBowsCount = 0, ejectedRealCargoCount = 0, tankSteamActive = false;

  const hideLeaf = (node) => { if (node && node.visible) { hiddenNodes.push({ node, prevVisible: node.visible }); node.visible = false; } };

  const evaluateImpact = ({ cargoRootGroup, state = {}, cargoPos = null, cargoQuat = null, impactSpeedMps = 0, dropHeightM = 0, massKg = 20000, floorY = 0, targetScene = null, energyInfo = null } = {}) => {
    if (!cargoRootGroup) return false;
    const energy = energyInfo || evaluateImpactEnergyTier({ massKg, impactSpeedMps, dropHeightM });
    if (energy.tier === 'light' || (dropHeightM < 0.70 && impactSpeedMps < 3.0)) return false;
    const sc = targetScene || scene;
    if (!root.parent && sc) sc.add(root);
    lastCargoRoot = cargoRootGroup;

    const L = Number(state?.L) || 12.192, W = Number(state?.W) || 2.438, H = Number(state?.H) || 2.591;
    cargoRootGroup.updateMatrixWorld(true);
    const rootPos = cargoPos ? new THREE.Vector3(cargoPos.x, cargoPos.y, cargoPos.z) : cargoRootGroup.getWorldPosition(new THREE.Vector3());
    const topY = rootPos.y + H * 0.5;

    // Branch 1: ISO Tank -> pressure relief steam from top dome valve (2.5s), 0 doors/cartons
    if (isIsoTankContainer(state)) {
      if (tankSteamActive) return false;
      const count = 48, arr = new Float32Array(count * 3), vels = [];
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        arr[i * 3] = rootPos.x + Math.cos(ang) * 0.14; arr[i * 3 + 1] = topY + 0.08 + (i % 6) * 0.06; arr[i * 3 + 2] = rootPos.z + Math.sin(ang) * 0.14;
        vels.push(new THREE.Vector3(Math.cos(ang) * (0.25 + (i % 5) * 0.08), 1.35 + (i % 4) * 0.35, Math.sin(ang) * (0.25 + (i % 5) * 0.08)));
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const mat = new THREE.PointsMaterial({ map: createSoftDustTexture(), color: 0xf8fafc, size: 0.62, transparent: true, opacity: 0.48, depthWrite: false });
      const pts = new THREE.Points(geo, mat); pts.name = 'IsoTankVentSteam';
      root.add(pts); steamSys = { pts, vels, age: 0, maxLife: 2.5 }; tankSteamActive = true;
      playPhysicsImpactSound({ materialClass: 'sheet_steel', velocityMps: energy.effSpeedMps, kineticEnergyJ: energy.energyJ });
      return true;
    }

    // Branch 2: Open Top (22U1/42U1/45U1/28U1) -> NEVER hide steel body! Rip tarp + snap roof bows + solid 4-wall tire containment!
    if (!isOpenTopContainer(state) || openTopBreached) return false;
    activeShell = buildHollowContainerShell(rootPos, cargoQuat, state, 'opentop');

    let tarpColor = 0x1e3a5f;
    cargoRootGroup.traverse((o) => {
      if (isLeafTarpOrBowNode(o)) {
        if (o.isMesh && o.material?.color && /tarp|canvas/i.test(String(o.name || o.material?.name || ''))) tarpColor = o.material.color.getHex();
        hideLeaf(o);
      }
    });
    // Survival guarantee: container root & GLB holder MUST stay 100% visible
    cargoRootGroup.visible = true;
    const glbHolder = cargoRootGroup.getObjectByName?.('isoContainerGlbHolder');
    if (glbHolder) glbHolder.visible = true;

    // 1. Crumpled ripped PVC tarpaulin launched cleanly OVER the +Z top rail onto floor (0mm wall clip)
    const tarp = buildRippedTarpSheet(L, W, tarpColor);
    tarp.mesh.position.set(rootPos.x - L * 0.06, topY + 0.38, rootPos.z + W * 0.5 + tarp.hz + 0.35);
    tarp.mesh.rotation.set(0.24, 0.16, -0.10); tarp.mesh.quaternion.setFromEuler(tarp.mesh.rotation);
    root.add(tarp.mesh);
    debrisBodies.push({
      mesh: tarp.mesh, hx: tarp.hx, hy: tarp.hy, hz: tarp.hz, halfY: tarp.hy, insideBay: false, sleeping: false, resting: false,
      vel: new THREE.Vector3(-0.35, 1.15, 2.05 * energy.speedScale), omega: new THREE.Vector3(1.6, 0.4, -0.7), kind: 'tarp'
    });
    tarpRipped = true;

    // 2. 3-4 snapped steel roof bows clearing top rail & bouncing onto floor (0mm wall clip)
    const bowCount = energy.tier === 'severe' ? 4 : 3;
    const bowMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42, metalness: 0.78 });
    for (let i = 0; i < bowCount; i++) {
      const bowLen = W - 0.14;
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, bowLen), bowMat);
      bow.name = `BrokenRoofBow_${i}`; bow.castShadow = true; bow.receiveShadow = true;
      const side = i % 2 === 0 ? 1 : -1;
      bow.position.set(rootPos.x + (-0.32 + i * 0.22) * L, topY + 0.45 + i * 0.06, rootPos.z + side * (W * 0.5 + 0.45));
      bow.rotation.set(side * 0.32, 0.25 * i, 0.16); bow.quaternion.setFromEuler(bow.rotation);
      root.add(bow);
      debrisBodies.push({
        mesh: bow, hx: 0.03, hy: 0.025, hz: bowLen * 0.5, halfY: 0.025, insideBay: false, sleeping: false, resting: false,
        vel: new THREE.Vector3((i - 1.5) * 0.55, 1.55 + i * 0.22, side * (1.9 + i * 0.3) * energy.speedScale),
        omega: new THREE.Vector3(side * 4.8, 2.4, -3.6), kind: 'bow'
      });
    }
    brokenBowsCount = bowCount;

    // 3. Eject REAL OTR tires ONLY UP & OVER the open top rail (bottomY > wallTopY first, 0mm steel wall clipping!)
    const oogPayload = cargoRootGroup.getObjectByName('openTopOogCargo');
    const candidates = [];
    if (oogPayload) {
      oogPayload.children.forEach((ch) => {
        if (!ch.visible) return;
        _box.setFromObject(ch); if (_box.isEmpty()) return; _box.getSize(_sz);
        if (_sz.y >= 0.70 && (Math.max(_sz.x, _sz.z) / Math.max(0.05, _sz.y)) <= 2.2) candidates.push({ node: ch, size: _sz.clone() });
      });
    }
    const maxEject = energy.tier === 'severe' ? 2 : 1;
    candidates.slice(0, Math.min(maxEject, candidates.length)).forEach(({ node, size }, idx) => {
      node.getWorldPosition(_wPos); node.getWorldQuaternion(_wQuat);
      hideLeaf(node);
      const clone = node.clone(true);
      clone.name = `EjectedOpenTopCargo_${idx}`; clone.visible = true;
      const hx = Math.max(0.25, size.x * 0.5), hy = Math.max(0.25, size.y * 0.5), hz = Math.max(0.25, size.z * 0.5);
      const side = idx === 0 ? 1 : -1;
      // Launch strictly UP & OVER wallTopY so tire arcs over the top rail (NEVER clipping through side walls!)
      clone.position.set(_wPos.x, Math.max(topY + hy + 0.14, _wPos.y + 0.65), rootPos.z + side * (W * 0.5 + hz + 0.24));
      clone.quaternion.copy(_wQuat);
      clone.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      root.add(clone);
      debrisBodies.push({
        mesh: clone, hx, hy, hz, halfY: hy, insideBay: false, sleeping: false, resting: false,
        vel: new THREE.Vector3(0.65 * (idx === 0 ? 1 : -1), 1.85 * energy.speedScale, side * (2.2 + idx * 0.35) * energy.speedScale),
        omega: new THREE.Vector3(side * 2.2, 0.5, -0.9), kind: 'real_cargo'
      });
      ejectedRealCargoCount++;
    });

    playPhysicsImpactSound({ materialClass: 'sheet_steel', velocityMps: energy.effSpeedMps, kineticEnergyJ: energy.energyJ });
    openTopBreached = true;
    return true;
  };

  const step = (dt = 1 / 60, { floorY = 0, cargoPos = null, cargoQuat = null, state = null } = {}) => {
    const h = Math.max(0.001, Math.min(0.05, dt));
    if (openTopBreached && state && cargoPos) activeShell = buildHollowContainerShell(cargoPos, cargoQuat, state, 'opentop');
    for (let i = 0; i < debrisBodies.length; i++) {
      const b = debrisBodies[i];
      if (!b.sleeping) {
        const isTarp = b.kind === 'tarp';
        stepRigidDebrisBody(b, h, { floorY, restitution: isTarp ? 0.08 : 0.26, friction: isTarp ? 0.82 : 0.56, flattenTilt: isTarp });
        if (activeShell) enforceHollowShellContainment(b, activeShell, { floorY, gapM: 0.025 });
      }
    }
    if (steamSys) {
      steamSys.age += h;
      const arr = steamSys.pts.geometry.attributes.position.array;
      for (let i = 0; i < steamSys.vels.length; i++) {
        const v = steamSys.vels[i];
        arr[i * 3] += v.x * h; arr[i * 3 + 1] += v.y * h; arr[i * 3 + 2] += v.z * h;
        v.x *= 0.985; v.z *= 0.985;
      }
      steamSys.pts.geometry.attributes.position.needsUpdate = true;
      steamSys.pts.material.opacity = Math.max(0, 0.48 * (1 - steamSys.age / steamSys.maxLife));
      if (steamSys.age >= steamSys.maxLife) { root.remove(steamSys.pts); disposeTree(steamSys.pts); steamSys = null; }
    }
  };

  const reset = () => {
    hiddenNodes.forEach((hn) => { if (hn.node) hn.node.visible = hn.prevVisible; });
    hiddenNodes.length = 0;
    while (root.children.length) { const ch = root.children[root.children.length - 1]; root.remove(ch); disposeTree(ch); }
    debrisBodies.length = 0; activeShell = null; steamSys = null; lastCargoRoot = null;
    openTopBreached = false; tarpRipped = false; brokenBowsCount = 0; ejectedRealCargoCount = 0; tankSteamActive = false;
  };

  const getDiagnostics = () => {
    const minYs = debrisBodies.map((b) => +(b.mesh.position.y - computeRotatedBoxExtY(b.mesh, b.hx, b.hy, b.hz)).toFixed(4));
    let visibleShellMeshes = 0;
    lastCargoRoot?.traverse((m) => { if (m.isMesh && m.visible && !/openTopOogCargo|decal|cog|shackle|pad_eye/i.test(m.name || '')) visibleShellMeshes++; });
    return {
      openTopBreached, tarpRipped, brokenBowsCount, ejectedRealCargoCount, tankSteamActive,
      containerShellVisible: lastCargoRoot ? Boolean(lastCargoRoot.visible && visibleShellMeshes > 0) : true,
      wallPenetrationMm: activeShell ? measureHollowWallPenetrationMm(debrisBodies, activeShell) : 0,
      allSleeping: debrisBodies.length > 0 && debrisBodies.every((b) => Boolean(b.sleeping)),
      minDebrisY: minYs.length ? Math.min(...minYs) : null
    };
  };

  return { root, evaluateImpact, step, reset, getDiagnostics };
}
