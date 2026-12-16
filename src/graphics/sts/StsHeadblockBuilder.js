// @purpose: Dựng cụm Headblock chuẩn STS.html 1:1 (dầm hộp chevron, 4 gù dưới, 4 tai cẩu console góc ngoài, 4 cụm puly rãnh V Lathe Ø0.71m, 8 cáp U-reeved, lan can + thang công nghiệp + cáp Umbilical)
import * as THREE from 'three';
import { STS_SUITE_SPECS } from '../../core/sts/StsSuiteSpecs.js';
import { createSWLStencilMesh, createSpecPlateMesh } from './StsPbrMaterials.js';
import {
  createBeveledBox, createWorldUVBox, createBeveledPolygon,
  createCyl, createWeldedPadeye, createISOTwistlockAssembly
} from './StsGeometryPrimitives.js';

function getGroovedSheaveGeometry() {
  const pts = [
    new THREE.Vector2(0.068, -0.028), new THREE.Vector2(0.275, -0.024),
    new THREE.Vector2(0.355, -0.028), new THREE.Vector2(0.355, -0.017),
    new THREE.Vector2(0.320, -0.010), new THREE.Vector2(0.312, 0.000),
    new THREE.Vector2(0.320, 0.010), new THREE.Vector2(0.355, 0.017),
    new THREE.Vector2(0.355, 0.028), new THREE.Vector2(0.275, 0.024),
    new THREE.Vector2(0.068, 0.028)
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.rotateX(Math.PI / 2);
  return geo;
}

function getReevedRopeGeometry() {
  const rPitch = 0.324;
  const topH = 7.20;
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(new THREE.Vector3(-rPitch, topH, 0), new THREE.Vector3(-rPitch, 0, 0)));
  const arcPts = [];
  for (let i = 0; i <= 12; i++) {
    const ang = Math.PI + (i / 12) * Math.PI;
    arcPts.push(new THREE.Vector3(Math.cos(ang) * rPitch, Math.sin(ang) * rPitch, 0));
  }
  path.add(new THREE.CatmullRomCurve3(arcPts));
  path.add(new THREE.LineCurve3(new THREE.Vector3(rPitch, 0, 0), new THREE.Vector3(rPitch, topH, 0)));
  return new THREE.TubeGeometry(path, 28, 0.014, 6, false);
}

function getSheaveShroudGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.42, -0.26); s.lineTo(0.42, -0.26); s.lineTo(0.39, 0.04);
  s.absarc(0, 0.04, 0.39, 0, Math.PI, false); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
  geo.translate(0, 0, -0.011);
  return geo;
}

export function buildHeadblockAssembly(mats, isTandem = false, opts = {}) {
  const hb = new THREE.Group();
  hb.name = opts.name || (isTandem ? '00_STS_Tandem_Headblock_Assembly' : '00_STS_Headblock_Assembly');
  const ladderSide = opts.ladderSide ?? 1;
  const halfX = 2.620;
  const halfZ = isTandem ? 2.150 : 0.950;
  const baseY = 1.480;
  const topY = 2.280;
  const beamH = topY - baseY;
  const spec = opts.spec || (isTandem ? STS_SUITE_SPECS.tandem_headblock : STS_SUITE_SPECS.headblock);
  const padeyePorts = [];
  const twistlocks = [];
  const sheaves = [];
  const hoistRopesGroup = new THREE.Group();
  hoistRopesGroup.name = 'Hoist_Wire_Ropes';
  hb.add(hoistRopesGroup);

  [-halfZ + 0.13, halfZ - 0.13].forEach((bz) => {
    const beam = createWorldUVBox(halfX * 2, beamH, 0.26, [mats.yellow, mats.yellow, mats.yellow, mats.yellow, mats.yellow, mats.yellow], 0.8);
    beam.position.set(0, baseY + beamH / 2, bz);
    hb.add(beam);
    const hazBand = createWorldUVBox(halfX * 2 - 0.04, 0.120, 0.010, mats.chevron, 2.0);
    hazBand.position.set(0, baseY + 0.070, Math.sign(bz) * (halfZ + 0.002));
    hb.add(hazBand);
  });

  [-halfX + 0.20, halfX - 0.20].forEach((bx) => {
    const endBridge = createBeveledBox(0.38, beamH, halfZ * 2 - 0.18, 0.006, mats.yellow);
    endBridge.position.set(bx, baseY + beamH / 2, 0);
    hb.add(endBridge);
    const tlZList = isTandem ? [-2.05, -0.55, 0.55, 2.05] : [-0.80, 0.80];
    tlZList.forEach((tz) => {
      const tl = createISOTwistlockAssembly(mats, false, false);
      tl.grp.position.set(bx > 0 ? 2.400 : -2.400, baseY, tz);
      hb.add(tl.grp);
      twistlocks.push(tl);
    });
  });

  const padOutZ = halfZ + 0.068;
  [-2.320, 2.320].forEach((px) => {
    [-1, 1].forEach((sz, pIdx) => {
      const pz = sz * padOutZ;
      const bracket = createBeveledBox(0.240, 0.260, 0.165, 0.006, mats.yellow);
      bracket.position.set(px, 1.820, sz * (halfZ + 0.072));
      hb.add(bracket);

      const topGusset = createBeveledPolygon([[0, 0], [sz * 0.145, 0], [0, 0.180]], 0.180, 0.004, mats.yellow);
      topGusset.rotation.y = -Math.PI / 2;
      topGusset.position.set(px, 1.950, sz * halfZ);
      hb.add(topGusset);

      const pad = createWeldedPadeye(mats, 0.92, mats.yellow);
      pad.position.set(px, 1.690, pz);
      pad.rotation.y = Math.PI / 2;
      hb.add(pad);

      const pinY = 1.690 + pad.userData.pinOffsetY;
      const botY = 1.690 + pad.userData.bottomOffsetY;
      padeyePorts.push({
        id: `PORT_PADEYE_${px > 0 ? 'R' : 'L'}_${pIdx + 1}`,
        pinholeCenter: [Number(px.toFixed(3)), Number(pinY.toFixed(3)), Number(pz.toFixed(3))],
        padEyeBottomY: Number(botY.toFixed(3)),
        twistlockSeatingPlaneY: baseY,
        clearanceAboveSeatM: Number((botY - baseY).toFixed(3))
      });
    });
  });

  const otherSide = -ladderSide;
  const addStencilSide = (side, stX, spX) => {
    const st = createSWLStencilMesh(spec.stencil, 2.15, 0.34);
    st.position.set(stX, baseY + 0.48, side * (halfZ + 0.006));
    if (side < 0) st.rotation.y = Math.PI;
    hb.add(st);
    const sp = createSpecPlateMesh(spec, 0.72, 0.44);
    sp.position.set(spX, baseY + 0.48, side * (halfZ + 0.006));
    if (side < 0) sp.rotation.y = Math.PI;
    hb.add(sp);
  };
  addStencilSide(ladderSide, -0.35, -1.90);
  addStencilSide(otherSide, -0.55, 1.22);

  const sheaveZ = isTandem ? [-1.80, -0.78, 0.78, 1.80] : [-0.62, 0.62];
  const sheaveGeo = getGroovedSheaveGeometry();
  const ropeGeo = getReevedRopeGeometry();
  const shroudGeo = getSheaveShroudGeometry();
  [-1.76, 1.76].forEach((sx) => {
    sheaveZ.forEach((sz) => {
      const blk = new THREE.Group();
      blk.position.set(sx, 2.06, sz);
      hb.add(blk);
      [-0.068, 0.068].forEach((oz) => {
        const shv = new THREE.Mesh(sheaveGeo, mats.darkSteel);
        shv.position.z = oz; shv.castShadow = false; shv.receiveShadow = true;
        blk.add(shv); sheaves.push(shv);
        const hub = createCyl(0.135, 0.135, 0.068, 12, mats.bareWear, 'z', { castShadow: false });
        hub.position.z = oz; blk.add(hub);
        const rope = new THREE.Mesh(ropeGeo, mats.darkSteel);
        rope.position.set(sx, 2.06, sz + oz); rope.castShadow = false;
        hoistRopesGroup.add(rope);
      });
      [-0.138, 0.138].forEach((cz) => {
        const shroud = new THREE.Mesh(shroudGeo, mats.yellow);
        shroud.position.set(0, 0, cz); shroud.castShadow = false; shroud.receiveShadow = true;
        blk.add(shroud);
      });
      [-0.36, 0.36].forEach((kx) => {
        const keeper = createCyl(0.016, 0.016, 0.28, 10, mats.darkSteel, 'z');
        keeper.position.set(kx, 0.18, 0); blk.add(keeper);
      });
      blk.add(createCyl(0.068, 0.068, 0.34, 18, mats.chrome, 'z'));
    });
  });

  const deckW = 2.66;
  const deckD = halfZ * 2 - 0.14;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.036, deckD), mats.grating);
  deck.position.set(0, topY + 0.018, 0); deck.receiveShadow = true;
  hb.add(deck);

  const railH = 1.050;
  const railZ = deckD / 2 - 0.04;
  const railX = deckW / 2 - 0.04;
  const gateCenterX = 1.180;
  const gateHalfW = 0.280;
  const addRailSpan = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.04) return;
    const ang = Math.atan2(z2 - z1, x2 - x1);
    const mx = (x1 + x2) / 2; const mz = (z1 + z2) / 2;
    [railH, railH * 0.52].forEach((ry) => {
      const bar = createCyl(0.019, 0.019, len, 10, mats.yellow, 'x');
      bar.position.set(mx, topY + ry, mz); bar.rotation.y = -ang; hb.add(bar);
    });
    const toe = createBeveledBox(len, 0.100, 0.016, 0.002, mats.yellow);
    toe.position.set(mx, topY + 0.065, mz); toe.rotation.y = -ang; hb.add(toe);
  };
  const addPost = (px, pz) => {
    const p = createCyl(0.021, 0.021, railH, 10, mats.yellow, 'y');
    p.position.set(px, topY + railH / 2, pz); hb.add(p);
  };
  const gateRailZ = ladderSide * railZ;
  const solidRailZ = -ladderSide * railZ;
  addRailSpan(-railX, solidRailZ, railX, solidRailZ);
  addRailSpan(-railX, -railZ, -railX, railZ);
  addRailSpan(railX, -railZ, railX, railZ);
  addRailSpan(-railX, gateRailZ, gateCenterX - gateHalfW, gateRailZ);
  addRailSpan(gateCenterX + gateHalfW, gateRailZ, railX, gateRailZ);
  [-railX, -0.55, 0.55, railX].forEach((px) => addPost(px, solidRailZ));
  [-railX, -0.55, 0.35, gateCenterX - gateHalfW, gateCenterX + gateHalfW, railX].forEach((px) => addPost(px, gateRailZ));
  addPost(-railX, 0); addPost(railX, 0);

  const gateBar = createCyl(0.016, 0.016, gateHalfW * 2 - 0.04, 10, mats.red, 'x');
  gateBar.position.set(gateCenterX, topY + railH * 0.85, gateRailZ - ladderSide * 0.04);
  hb.add(gateBar);

  const ladZ = ladderSide * (halfZ + 0.165);
  [-0.225, 0.225].forEach((lx) => {
    const stile = createBeveledBox(0.026, 1.780, 0.044, 0.003, mats.yellow);
    stile.position.set(gateCenterX + lx, 1.500 + 1.780 / 2, ladZ); hb.add(stile);
    [1.62, 2.22].forEach((by) => {
      const brk = createBeveledBox(0.032, 0.045, 0.175, 0.002, mats.darkSteel);
      brk.position.set(gateCenterX + lx, by, ladderSide * (halfZ + 0.085)); hb.add(brk);
    });
    const ret = createCyl(0.018, 0.018, Math.abs(ladZ - gateRailZ), 10, mats.yellow, 'z');
    ret.position.set(gateCenterX + lx, 3.280, (ladZ + gateRailZ) / 2); hb.add(ret);
  });
  for (let ry = 1.62; ry <= 2.24; ry += 0.28) {
    const rung = createCyl(0.014, 0.014, 0.450, 12, mats.darkSteel, 'x');
    rung.position.set(gateCenterX, ry, ladZ); hb.add(rung);
  }

  const umbZ = isTandem ? -1.74 : -0.52;
  const jBox = createBeveledBox(0.38, 0.28, 0.22, 0.005, mats.greyHPU);
  jBox.position.set(-0.52, 2.10, umbZ); hb.add(jBox);
  const hbPlug = createBeveledBox(0.11, 0.08, 0.09, 0.003, mats.darkSteel);
  hbPlug.position.set(-0.52, 1.93, umbZ); hb.add(hbPlug);
  const umbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.52, 1.90, umbZ), new THREE.Vector3(-0.52, 1.80, umbZ + 0.07),
    new THREE.Vector3(-0.52, 1.70, umbZ + 0.09), new THREE.Vector3(-0.52, 1.62, umbZ + 0.08)
  ]);
  const umbMesh = new THREE.Mesh(new THREE.TubeGeometry(umbCurve, 14, 0.024, 8, false), mats.blackRubber);
  umbMesh.name = 'Umbilical_Power_Cable'; umbMesh.castShadow = false;
  hb.add(umbMesh);

  hb.userData = { padeyePorts, twistlocks, sheaves, hoistRopesGroup };
  return hb;
}
