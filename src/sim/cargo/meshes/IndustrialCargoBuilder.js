// @purpose: Điều phối dựng mọi loại kiện hàng 3D (chế độ X-Ray, ISO procedural, thùng gỗ, bồn áp lực, máy biến áp, tuabin gió, máy xúc, giàn khoan & CAD tùy chỉnh)
import { tryBuildIsoCadCargo } from './IsoContainerCargoBuilder.js';

export const CARGO_MESH_NAMES = Object.freeze({
  container: 'ISO_Container_20ft', container_20ft_glb: 'ISO_Container_20ft',
  iso20hc: 'ISO_Container_20ft_HC', iso40: 'ISO_Container_40ft',
  container_40ft_glb: 'ISO_Container_40ft', iso40hc: 'ISO_Container_40ft_HC',
  iso45hc: 'ISO_Container_45ft_HC', container10: 'ISO_Container_10ft',
  iso53hc: 'ISO_Container_53ft_HC', flatrack: 'Flat_Rack_Container',
  flatrack20: 'Flat_Rack_Container_20ft', opentop: 'Open_Top_Container',
  opentop40: 'Open_Top_Container_40ft', isotank: 'Tank_Container_ISO_Tank',
  reefer: 'Reefer_Container', reefer20: 'Reefer_Container_20ft',
  platform: 'Platform_Container', platform20: 'Platform_Container_20ft',
  halfheight: 'Half_Height_Container', drybulk: 'Dry_Bulk_Container',
  crate: 'Heavy_Lift_OOG_Cargo', offshore_skid: 'Heavy_Lift_OOG_Cargo',
  pipe: 'Heavy_Lift_OOG_Cargo', vessel: 'Pressure_Vessel',
  transformer: 'Transformer', wind_nacelle: 'Wind_Turbine_Nacelle',
  excavator: 'Excavator_Heavy_Machinery', boat: 'Tugboat_Vessel_Hull', car: 'Vehicle'
});

export function applyXRayToCargo(group, isXray) {
  if (!group) return;
  group.traverse((m) => {
    if (m.userData?.isSolidSealCore) { m.visible = !isXray; return; }
    if (!m.isMesh || !m.material || m.userData?.isCADEdge) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((mat) => {
      if (mat.userData?.origOpacity === undefined) {
        mat.userData.origOpacity = mat.opacity !== undefined ? mat.opacity : 1.0;
        mat.userData.origTransparent = Boolean(mat.transparent);
        mat.userData.origDepthWrite = Boolean(mat.depthWrite);
      }
      if (isXray) { mat.transparent = true; mat.opacity = 0.28; mat.depthWrite = false; }
      else { mat.transparent = mat.userData.origTransparent; mat.opacity = mat.userData.origOpacity; mat.depthWrite = mat.userData.origDepthWrite; }
      // Never set mat.needsUpdate = true here: opacity/transparent/depthWrite update live without stalling WebGL shader recompile!
    });
  });
}

function buildCrateMesh(THREE, MATS, group, L, W, H) {
  const skidH = H * 0.14;
  const crateMat = MATS.woodCrate.clone();
  crateMat.polygonOffset = true; crateMat.polygonOffsetFactor = 1; crateMat.polygonOffsetUnits = 1;
  const coreBox = new THREE.Mesh(new THREE.BoxGeometry(L - 0.08, H - skidH - 0.012, W - 0.08), crateMat);
  coreBox.position.y = skidH / 2;
  coreBox.castShadow = true; coreBox.receiveShadow = true;
  group.add(coreBox);
  const runnerGeo = new THREE.BoxGeometry(L + 0.06, skidH, 0.18);
  [-W * 0.42, 0, W * 0.42].forEach((rz) => {
    const r = new THREE.Mesh(runnerGeo, MATS.darkSteel.clone());
    r.position.set(0, -H / 2 + skidH / 2, rz);
    group.add(r);
  });
  const vBattenGeo = new THREE.BoxGeometry(0.12, H - skidH + 0.04, W + 0.025);
  [-0.46, -0.16, 0.16, 0.46].forEach((xf) => {
    const vb = new THREE.Mesh(vBattenGeo, MATS.darkSteel.clone());
    vb.position.set(xf * L, skidH / 2, 0);
    group.add(vb);
  });
  const hBandGeo = new THREE.BoxGeometry(L + 0.028, 0.1, W + 0.032);
  [-H / 2 + skidH + 0.06, H / 2 - 0.048].forEach((hy) => {
    const hb = new THREE.Mesh(hBandGeo, MATS.darkSteel.clone());
    hb.position.y = hy;
    group.add(hb);
  });
}

function buildVesselMesh(THREE, MATS, group, L, W, H) {
  const radius = Math.min(W, H) * 0.42;
  const cylLen = Math.max(1.2, L - radius * 1.5);
  const shellCenterY = H * 0.06;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, cylLen, 40), MATS.vesselSteel.clone());
  body.rotation.z = Math.PI / 2; body.position.y = shellCenterY; body.castShadow = true;
  group.add(body);
  const ringGeo = new THREE.TorusGeometry(radius + 0.015, 0.028, 12, 40);
  [-0.42, -0.15, 0.15, 0.42].forEach((xf) => {
    const ring = new THREE.Mesh(ringGeo, MATS.gunmetal.clone());
    ring.rotation.y = Math.PI / 2; ring.position.set(xf * cylLen, shellCenterY, 0);
    group.add(ring);
  });
  const headGeo = new THREE.SphereGeometry(radius, 36, 20);
  const headL = new THREE.Mesh(headGeo, MATS.vesselSteel.clone());
  headL.scale.set(0.6, 1, 1); headL.position.set(-cylLen / 2, shellCenterY, 0);
  const headR = headL.clone(); headR.position.set(cylLen / 2, shellCenterY, 0);
  group.add(headL, headR);
  [-0.28, 0, 0.28].forEach((xf, idx) => {
    const nozR = idx === 1 ? 0.22 : 0.14;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(nozR, nozR, 0.38, 20), MATS.vesselSteel.clone());
    neck.position.set(xf * cylLen, shellCenterY + radius + 0.12, 0);
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(nozR * 1.45, nozR * 1.45, 0.08, 24), MATS.galvSteel.clone());
    flange.position.set(xf * cylLen, shellCenterY + radius + 0.32, 0);
    group.add(neck, flange);
  });
  const saddleH = shellCenterY + H / 2;
  [-0.32, 0.32].forEach((xf) => {
    const sx = xf * L;
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.26, saddleH * 0.65, W * 0.88), MATS.orangeBeam.clone());
    web.position.set(sx, -H / 2 + saddleH * 0.325, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, W * 0.94), MATS.darkSteel.clone());
    base.position.set(sx, -H / 2 + 0.04, 0);
    group.add(web, base);
  });
}

function buildTransformerMesh(THREE, MATS, group, L, W, H) {
  const skidH = H * 0.12;
  const baseSkid = new THREE.Mesh(new THREE.BoxGeometry(L, skidH, W), MATS.yellowHazard.clone());
  baseSkid.position.y = -H / 2 + skidH / 2;
  group.add(baseSkid);
  const tankL = L * 0.62, tankH = H * 0.62, tankW = W * 0.66;
  const tankX = L * 0.08, tankY = -H / 2 + skidH + tankH / 2;
  const mainTank = new THREE.Mesh(new THREE.BoxGeometry(tankL, tankH, tankW), MATS.trafoGrey.clone());
  mainTank.position.set(tankX, tankY, 0); mainTank.castShadow = true;
  group.add(mainTank);
  const finGeo = new THREE.BoxGeometry(0.03, tankH * 0.82, 0.32);
  if (THREE.InstancedMesh && THREE.Matrix4) {
    const fins = new THREE.InstancedMesh(finGeo, MATS.vesselSteel, 28);
    const m4 = new THREE.Matrix4(); let fi = 0;
    for (const sideZ of [-1, 1]) for (const bo of [-0.22, 0.22]) {
      const bx = tankX + bo * tankL, bz = sideZ * (tankW / 2 + 0.18);
      for (let f = -3; f <= 3; f++) fins.setMatrixAt(fi++, m4.makeTranslation(bx + f * 0.065, tankY, bz));
    }
    fins.instanceMatrix.needsUpdate = true; fins.castShadow = false; fins.userData.noOcclusion = true; group.add(fins);
    const shedInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.14, 0.07, 14), MATS.porcelain, 24);
    const q0 = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(); let si = 0;
    [-0.2, 0.08, 0.36].forEach((bx) => {
      const px = L * bx, py = tankY + tankH / 2;
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 16), MATS.trafoGrey);
      turret.position.set(px, py + 0.11, -0.15); turret.castShadow = true; group.add(turret);
      for (let s = 0; s < 8; s++) {
        const sc = 1 - s * 0.032;
        shedInst.setMatrixAt(si++, m4.compose(pos.set(px, py + 0.26 + s * 0.085, -0.15), q0, scl.set(sc, 1, sc)));
      }
      const term = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 12), MATS.galvSteel);
      term.position.set(px, py + 1.0, -0.15); term.castShadow = false; group.add(term);
    });
    shedInst.instanceMatrix.needsUpdate = true; shedInst.castShadow = false; shedInst.userData.noOcclusion = true; group.add(shedInst);
  } else {
    [-1, 1].forEach((sideZ) => [-0.22, 0.22].forEach((bo) => {
      for (let f = -3; f <= 3; f++) { const fin = new THREE.Mesh(finGeo, MATS.vesselSteel); fin.position.set(tankX + bo * tankL + f * 0.065, tankY, sideZ * (tankW / 2 + 0.18)); group.add(fin); }
    }));
  }
  const conserv = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, L * 0.48, 24), MATS.vesselSteel.clone());
  conserv.rotation.z = Math.PI / 2; conserv.position.set(L * 0.14, H * 0.36, W * 0.26);
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(L * 0.22, tankH * 0.82, tankW * 0.78), MATS.vesselSteel.clone());
  cabinet.position.set(-L * 0.34, tankY - tankH * 0.08, 0);
  group.add(conserv, cabinet);
}

export function buildCargoMeshCore(type, L, W, H, ctx) {
  const {
    THREE, MATS, GFX, state, customCargoMeshes, applyCADFeatureEdges,
    addCorrugatedShell, addRealisticCar, addRealisticShip
  } = ctx;
  const group = new THREE.Group();
  group.name = CARGO_MESH_NAMES[type] || `Cargo_${type}`;

  const finishCargoGroup = (g) => {
    if (GFX?.sealSolidCargoShell) GFX.sealSolidCargoShell(THREE, g, type, { L, W, H, oogTarp: state.oogTarp });
    if (state.xrayCargo) applyXRayToCargo(g, true);
    if (typeof applyCADFeatureEdges === 'function' && !g.userData?._cadEdgesApplied) {
      applyCADFeatureEdges(g, false);
      g.userData = g.userData || {};
      g.userData._cadEdgesApplied = true;
    }
    return g;
  };

  if (tryBuildIsoCadCargo(group, type, L, W, H, { ...ctx, applyXRayToCargo })) return finishCargoGroup(group);

  if (type === 'crate') {
    buildCrateMesh(THREE, MATS, group, L, W, H);
  } else if (type === 'vessel') {
    buildVesselMesh(THREE, MATS, group, L, W, H);
  } else if (type === 'transformer') {
    buildTransformerMesh(THREE, MATS, group, L, W, H);
  } else if (type === 'car') {
    if (customCargoMeshes?.car && GFX?.mountFittedVehicleCargoClone && GFX.mountFittedVehicleCargoClone(THREE, customCargoMeshes.car, L, W, H, group)) {
      // Loaded neutral bus.obj fitted 1:1 to [±L/2, ±H/2, ±W/2]
    } else if (GFX?.buildProceduralCoachBusMesh) {
      GFX.buildProceduralCoachBusMesh(THREE, L, W, H, MATS, group);
    } else {
      addRealisticCar(group, L, W, H);
    }
  } else if (type === 'pipe') {
    if (GFX?.buildSteelPipeCargoMesh) group.add(GFX.buildSteelPipeCargoMesh(THREE, L, W, H, MATS));
  } else if (type === 'boat') {
    addRealisticShip(group, L, W, H);
  } else if (type === 'wind_nacelle') {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(L * 0.85, H * 0.12, W * 0.85), MATS.yellowHazard.clone());
    skid.position.y = -H / 2 + H * 0.06;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(L * 0.68, H * 0.72, W * 0.88), MATS.boatHull.clone());
    housing.position.set(-L * 0.08, 0, 0); housing.castShadow = true;
    const cooler = new THREE.Mesh(new THREE.BoxGeometry(L * 0.28, H * 0.18, W * 0.72), MATS.trafoGrey.clone());
    cooler.position.set(-L * 0.22, H * 0.42, 0);
    const rotorHub = new THREE.Mesh(new THREE.CylinderGeometry(H * 0.22, H * 0.36, L * 0.28, 32), MATS.boatHull.clone());
    rotorHub.rotation.z = -Math.PI / 2; rotorHub.position.set(L * 0.36, 0, 0);
    const flangeRing = new THREE.Mesh(new THREE.TorusGeometry(H * 0.32, 0.05, 16, 32), MATS.darkSteel.clone());
    flangeRing.rotation.y = Math.PI / 2; flangeRing.position.set(L * 0.24, 0, 0);
    group.add(skid, housing, cooler, rotorHub, flangeRing);
  } else if (type === 'excavator') {
    [-W * 0.38, W * 0.38].forEach((tz) => {
      const track = new THREE.Mesh(new THREE.BoxGeometry(L * 0.68, H * 0.24, W * 0.22), MATS.rubberTire.clone());
      track.position.set(-L * 0.06, -H / 2 + H * 0.12, tz); group.add(track);
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(L * 0.54, H * 0.38, W * 0.84), MATS.yellowHazard.clone());
    deck.position.set(-L * 0.12, -H * 0.08, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(L * 0.24, H * 0.42, W * 0.34), MATS.glassDark.clone());
    cab.position.set(-L * 0.02, H * 0.22, W * 0.22);
    const boom1 = new THREE.Mesh(new THREE.BoxGeometry(L * 0.52, 0.26, 0.24), MATS.yellowHazard.clone());
    boom1.position.set(L * 0.16, H * 0.18, -W * 0.05); boom1.rotation.z = -0.32;
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 12, 1, false, 0, Math.PI * 1.2), MATS.darkSteel.clone());
    bucket.rotation.x = Math.PI / 2; bucket.position.set(L * 0.38, -H * 0.18, -W * 0.05);
    group.add(deck, cab, boom1, bucket);
  } else if (type === 'offshore_skid') {
    const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(L, H * 0.14, W), MATS.yellowHazard.clone());
    baseFrame.position.y = -H / 2 + H * 0.07; group.add(baseFrame);
    [[-L / 2 + 0.12, -W / 2 + 0.12], [L / 2 - 0.12, -W / 2 + 0.12], [-L / 2 + 0.12, W / 2 - 0.12], [L / 2 - 0.12, W / 2 - 0.12]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, H, 0.16), MATS.yellowHazard.clone());
      post.position.set(px, 0, pz); group.add(post);
    });
    const sepDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, L * 0.65, 28), MATS.vesselSteel.clone());
    sepDrum.rotation.z = Math.PI / 2; sepDrum.position.set(L * 0.08, H * 0.05, -W * 0.18);
    const pumpMotor = new THREE.Mesh(new THREE.BoxGeometry(L * 0.38, H * 0.42, W * 0.35), MATS.containerBlue.clone());
    pumpMotor.position.set(-L * 0.18, -H * 0.15, W * 0.22);
    group.add(sepDrum, pumpMotor);
  } else if (customCargoMeshes?.[type]) {
    const proto = customCargoMeshes[type].clone();
    const size = new THREE.Box3().setFromObject(proto).getSize(new THREE.Vector3());
    if (size.x > 0.05 && size.y > 0.05 && size.z > 0.05 && (Math.abs(size.x - L) > 0.04 || Math.abs(size.y - H) > 0.04 || Math.abs(size.z - W) > 0.04)) {
      proto.scale.multiply(new THREE.Vector3(L / size.x, H / size.y, W / size.z));
    }
    proto.updateMatrixWorld(true);
    proto.position.sub(new THREE.Box3().setFromObject(proto).getCenter(new THREE.Vector3()));
    group.add(proto);
  }
  return finishCargoGroup(group);
}
