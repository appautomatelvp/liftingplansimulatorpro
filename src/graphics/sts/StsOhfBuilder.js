// @purpose: Dựng Khung Nâng Quá Khổ OHF (20/40/45ft, cam #E66E00 linear, tĩnh không 2.00m, rộng <=2.426m, 4 chân chevron, chốt gù liên động) port 1:1 từ STS.html
import * as THREE from 'three';
import { STS_OHF_ASSETS, STS_SUITE_ISO, resolveOhfSizeKey } from '../../core/sts/StsSuiteSpecs.js';
import { createSWLStencilMesh, createSpecPlateMesh } from './StsPbrMaterials.js';
import { createBeveledBox, createWorldUVBox, createCyl, createISOTwistlockAssembly } from './StsGeometryPrimitives.js';

export function buildSnagFreeISOOHF(mats, sizeKeyRaw = '40ft') {
  const sizeKey = resolveOhfSizeKey(sizeKeyRaw);
  const spec = STS_OHF_ASSETS[sizeKey] || STS_OHF_ASSETS['40ft'];
  const ohf = new THREE.Group();
  ohf.name = spec.rootName;

  const halfL = spec.extL / 2 - 0.006;
  const halfW = spec.extW / 2 - 0.006;
  const tx = spec.spanL / 2;
  const tz = spec.spanW / 2;
  const clearH = STS_SUITE_ISO.OHF_INTERIOR_CLEAR_H;
  const topSeatY = STS_SUITE_ISO.OHF_CLEAR_H;
  const girderH = topSeatY - clearH;

  const mainStruct = new THREE.Group(); mainStruct.name = 'OHF_Main_Structure'; ohf.add(mainStruct);
  const topReceivers = new THREE.Group(); topReceivers.name = 'Top_ISO_Receivers'; ohf.add(topReceivers);
  const linkDecals = new THREE.Group(); linkDecals.name = 'Linkage_And_Decals'; ohf.add(linkDecals);
  const botTwistlocks = new THREE.Group(); botTwistlocks.name = 'Bottom_Twistlocks'; ohf.add(botTwistlocks);

  [-halfW + 0.095, halfW - 0.095].forEach((gz) => {
    const girder = createBeveledBox(halfL * 2, girderH - 0.020, 0.190, 0.005, mats.ohfAmber);
    girder.position.set(0, clearH + (girderH - 0.020) / 2, gz);
    mainStruct.add(girder);
  });

  [-halfL + 0.095, 0, halfL - 0.095].forEach((gx) => {
    const cross = createBeveledBox(0.190, girderH - 0.040, halfW * 2 - 0.360, 0.005, mats.ohfAmber);
    cross.position.set(gx, clearH + (girderH - 0.020) / 2, 0);
    mainStruct.add(cross);
  });

  const twistlocks = [];
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const cx = sx * tx;
      const cz = sz * tz;
      const colX = sx * (tx + 0.011);
      const colZ = sz * (tz + 0.006);

      const leg = createBeveledBox(0.180, clearH - 0.032, 0.164, 0.005, mats.ohfAmber);
      leg.position.set(colX, 0.032 + (clearH - 0.032) / 2, colZ);
      mainStruct.add(leg);

      const haz = createWorldUVBox(0.184, 0.180, 0.168, mats.chevron, 2.2);
      haz.position.set(colX, 0.130, colZ);
      mainStruct.add(haz);

      const rec = createBeveledBox(0.180, 0.036, 0.164, 0.003, mats.darkSteel);
      rec.position.set(colX, topSeatY - 0.018, colZ);
      topReceivers.add(rec);
      const slot = createBeveledBox(0.112, 0.010, 0.064, 0.001, mats.blackRubber);
      slot.position.set(cx, topSeatY - 0.002, cz);
      topReceivers.add(slot);

      const tl = createISOTwistlockAssembly(mats, true, false);
      tl.grp.position.set(cx, 0, cz);
      if (tl.lockFlag) tl.lockFlag.position.z = sz < 0 ? -0.082 : 0.082;
      botTwistlocks.add(tl.grp);
      twistlocks.push(tl);
    });
  });

  [-tz + 0.120, tz - 0.120].forEach((rz) => {
    const rod = createCyl(0.016, 0.016, tx * 1.92, 10, mats.chrome, 'x');
    rod.position.set(0, clearH + girderH * 0.65, rz);
    linkDecals.add(rod);
  });
  const mechBox = createBeveledBox(0.320, 0.160, 0.240, 0.004, mats.darkSteel);
  mechBox.position.set(0, clearH + girderH * 0.55, 0);
  linkDecals.add(mechBox);

  const ohfSpec = {
    title: `OVERHEIGHT FRAME — OHF-${sizeKey.toUpperCase()}`,
    swlText: 'SWL: 50,000 KG (UNDER TWISTLOCKS) | CLEAR H: 2.00 M',
    tareT: spec.tareT,
    proofLoadT: spec.proofLoadT,
    standard: 'ISO 668 • ISO 1161 • Ref Engineering Calc',
    notes: `ISO ${spec.extL}×${spec.extW}M CELL-GUIDE FIT`
  };
  const stencilW = Math.min(2.60, spec.extL * 0.36);
  [-1, 1].forEach((sz) => {
    const st = createSWLStencilMesh('OVERHEIGHT FRAME • SWL 50T', stencilW, 0.28, '#E66E00', '#111318');
    st.position.set(-0.55 * sz, clearH + girderH * 0.48, sz * (halfW + 0.003));
    if (sz < 0) st.rotation.y = Math.PI;
    linkDecals.add(st);

    const sp = createSpecPlateMesh(ohfSpec, 0.56, 0.33);
    sp.position.set((stencilW / 2 + 0.05) * sz, clearH + girderH * 0.48, sz * (halfW + 0.003));
    if (sz < 0) sp.rotation.y = Math.PI;
    linkDecals.add(sp);
  });

  ohf.userData = { twistlocks, sizeKey };
  return ohf;
}

export function createOhfManager(mats, initialSize = '40ft') {
  const group = new THREE.Group();
  group.name = '05_ISO_OHF_Manager';
  const built = {};
  let activeSize = resolveOhfSizeKey(initialSize);

  function setSize(sizeRaw) {
    activeSize = resolveOhfSizeKey(sizeRaw);
    if (!built[activeSize]) {
      built[activeSize] = buildSnagFreeISOOHF(mats, activeSize);
      group.add(built[activeSize]);
    }
    Object.entries(built).forEach(([k, obj]) => { obj.visible = k === activeSize; });
  }

  function getTwistlocks() {
    return built[activeSize]?.userData?.twistlocks || [];
  }

  setSize(activeSize);
  return { group, setSize, getActiveSize: () => activeSize, getTwistlocks };
}
