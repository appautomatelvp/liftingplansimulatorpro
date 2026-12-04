// @purpose: Tính toán kích thước ISO 1161/668, độ vừa khung ngáng STS với container và đo khung/chốt gù từ mô hình CAD STS

export function isoTwistlockSpan(ft, state) {
  const size = Number(ft) || (state?.stsSizeFt || 40);
  if (size <= 20) return { spanX: 5.853, spanZ: 2.259, outerL: 6.058, outerW: 2.438, outerH: 2.591, cargoId: 'container' };
  if (size >= 45) return { spanX: 13.557, spanZ: 2.259, outerL: 13.716, outerW: 2.438, outerH: 2.896, cargoId: 'iso40hc' };
  return { spanX: 11.985, spanZ: 2.259, outerL: 12.192, outerW: 2.438, outerH: 2.591, cargoId: 'iso40' };
}

export function stsFtFromCargoLength(L, state) {
  const len = L != null ? L : (state?.L || 12.192);
  if (len >= 13.0) return 45;
  if (len >= 9.0) return 40;
  return 20;
}

export function stsSpreaderSizeIndependent(state) {
  if (state?.stsTwinLift) return false;
  if ((state?.stsAttachMode || 'direct') === 'cable') return true;
  return state?.stsSizeLinked === false;
}

export function resolveStsFitToCargo({ state, isoCornerHoleHalf }) {
  let ft = Number(state.stsSizeFt) || 40;
  const independent = stsSpreaderSizeIndependent(state);
  if (!state.stsTwinLift && !independent) {
    const need = stsFtFromCargoLength(state.L, state);
    if (need > ft) ft = need;
    if (state.L < 9 && ft > 20) ft = 20;
    state.stsSizeFt = ft;
  }
  const iso = isoTwistlockSpan(ft, state);
  const cargoOuterL = state.L || iso.outerL;
  const cargoOuterW = state.W || iso.outerW;
  const cargoHoles = isoCornerHoleHalf(cargoOuterL, cargoOuterW);
  const outerL = independent ? iso.outerL : cargoOuterL;
  // Pallet-Wide (4EG1/LEG1, W=2.500m) still uses ISO 2.438m twistlock castings
  const outerW = independent ? iso.outerW : Math.min(cargoOuterW, 2.438);
  const halfX = independent ? (iso.spanX * 0.5) : cargoHoles.hx;
  const halfZ = independent ? (iso.spanZ * 0.5) : cargoHoles.hz;
  return {
    ft, iso, independent: !!independent, outerL, outerW, halfX, halfZ,
    spanX: halfX * 2, spanZ: halfZ * 2,
    cargoOuterL, cargoOuterW, cargoHalfX: cargoHoles.hx, cargoHalfZ: cargoHoles.hz
  };
}

export function measureStsCadFramePlanSpan(root, { THREE }) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  let any = false;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const n = `${o.name || ''} ${o.material?.name || ''}`.toLowerCase();
    if (n.includes('flip') || n.includes('guide') || n.includes('twistlock') || n.includes('pin')) return;
    box.expandByObject(o);
    any = true;
  });
  if (!any || box.isEmpty()) box.setFromObject(root);
  const sz = box.getSize(new THREE.Vector3());
  return { spanX: Math.max(0.5, sz.x), spanZ: Math.max(0.5, sz.z) };
}

export function measureStsCadTwistlockSpan(root, { THREE }) {
  root.updateMatrixWorld(true);
  const centers = [];
  const pushCenter = (obj) => {
    const b = new THREE.Box3().setFromObject(obj);
    if (!b.isEmpty()) centers.push(b.getCenter(new THREE.Vector3()));
  };
  let twistGroup = null;
  root.traverse((o) => {
    const n = (o.name || '').toLowerCase();
    if (n.includes('corner_twistlock') || n.includes('twistlocks_iso') || n === '08_corner_twistlocks_iso') twistGroup = o;
  });
  if (twistGroup) {
    let meshCount = 0;
    twistGroup.traverse((o) => { if (o.isMesh) { meshCount += 1; pushCenter(o); } });
    if (meshCount <= 1) {
      centers.length = 0;
      const quads = { pp: [], pm: [], mp: [], mm: [] };
      const _v = new THREE.Vector3();
      twistGroup.traverse((o) => {
        const pos = o.isMesh && o.geometry?.attributes?.position;
        if (!pos) return;
        o.updateMatrixWorld(true);
        const step = Math.max(1, Math.floor(pos.count / 800));
        for (let i = 0; i < pos.count; i += step) {
          _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          quads[(_v.x >= 0 ? 'p' : 'm') + (_v.z >= 0 ? 'p' : 'm')].push(_v.clone());
        }
      });
      Object.keys(quads).forEach((k) => {
        const arr = quads[k];
        if (!arr.length) return;
        const c = new THREE.Vector3();
        arr.forEach((p) => c.add(p));
        centers.push(c.multiplyScalar(1 / arr.length));
      });
    }
  }
  if (centers.length < 2) {
    root.traverse((o) => {
      if (o.isMesh && `${o.name || ''} ${o.material?.name || ''}`.toLowerCase().includes('twistlock')) pushCenter(o);
    });
  }
  if (centers.length < 2) return null;
  let maxX = 0, maxZ = 0;
  centers.forEach((c) => { maxX = Math.max(maxX, Math.abs(c.x)); maxZ = Math.max(maxZ, Math.abs(c.z)); });
  return (maxX < 0.4 || maxZ < 0.4) ? null : { spanX: maxX * 2, spanZ: maxZ * 2, centers };
}
