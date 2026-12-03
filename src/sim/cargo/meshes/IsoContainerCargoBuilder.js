// @purpose: Dựng nhánh CAD chuẩn ISO Container (20ft/40ft/HC/Reefer/OpenTop/FlatRack/Platform/ISO Tank) với tỷ lệ & vật liệu nguyên bản
function addHcCornerStripes(THREE, group, L, W, H) {
  const stripeGeo = new THREE.BoxGeometry(0.32, 0.12, 0.02);
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.2 });
  [-L / 2 + 0.20, L / 2 - 0.20].forEach((cx) => {
    [-W / 2 - 0.01, W / 2 + 0.01].forEach((cz) => {
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.set(cx, H / 2 - 0.12, cz);
      group.add(stripe);
    });
  });
}

function stripOpenTopRoofTriangles(THREE, clone) {
  clone.traverse((child) => {
    if (!child.isMesh || !child.geometry?.attributes?.position) return;
    const geo = child.geometry;
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    const newPos = [], newNorm = norm ? [] : null, newUv = uv ? [] : null;
    for (let i = 0; i < pos.count; i += 3) {
      if (pos.getY(i) > 2.37 && pos.getY(i + 1) > 2.37 && pos.getY(i + 2) > 2.37) continue;
      for (let j = 0; j < 3; j++) {
        const idx = i + j;
        newPos.push(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
        if (newNorm) newNorm.push(norm.getX(idx), norm.getY(idx), norm.getZ(idx));
        if (newUv) newUv.push(uv.getX(idx), uv.getY(idx));
      }
    }
    const openGeo = new THREE.BufferGeometry();
    openGeo.setAttribute('position', new THREE.Float32BufferAttribute(newPos, 3));
    if (newNorm) openGeo.setAttribute('normal', new THREE.Float32BufferAttribute(newNorm, 3));
    if (newUv) openGeo.setAttribute('uv', new THREE.Float32BufferAttribute(newUv, 2));
    openGeo.computeVertexNormals();
    child.geometry = openGeo;
  });
}

export function tryBuildIsoCadCargo(group, type, L, W, H, ctx) {
  const {
    THREE, state, customCargoMeshes, tintIsoCadClone, stampIsoTopTwistlockHoles,
    addOpenTopOogCargoAndTarp, measureCadDeckTopY, addDeckOogCargoOverlay,
    installIsoTankPressureVesselBarrel, addIsoTankXBracing, buildFrom20ftCadLengthened,
    addReeferMachineryUnit, addOpenTopTopAssembly
  } = ctx;

  const isTrue20ftDry = (type === 'container' || type === 'container_20ft_glb');
  const isStandardDryIso = (isTrue20ftDry || type === 'iso40' || type === 'container_40ft_glb'
    || type === 'iso40hc' || type === 'iso20hc' || type === 'iso45hc'
    || type === 'container10' || type === 'iso53hc');
  const isReefer = (type === 'reefer' || type === 'reefer20');
  const isOpenTop = (type === 'opentop' || type === 'opentop40');
  const isIsoModelFamily = (isStandardDryIso || isReefer || isOpenTop
    || type === 'flatrack' || type === 'flatrack20' || type === 'isotank'
    || type === 'platform' || type === 'platform20' || type === 'halfheight' || type === 'drybulk');
  const dedicatedProto = customCargoMeshes && customCargoMeshes[type];

  const mountDedicatedIsoCad = (srcRoot, bodyColorFallback) => {
    const src = srcRoot.clone(true);
    const keepMats = !!(srcRoot.userData && (srcRoot.userData.keepMaterials || srcRoot.userData.isoRealisticV2));
    if (!keepMats && bodyColorFallback != null) tintIsoCadClone(src, bodyColorFallback);
    else src.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    const bbox = new THREE.Box3().setFromObject(src);
    const sz = bbox.getSize(new THREE.Vector3());
    src.position.sub(bbox.getCenter(new THREE.Vector3()));
    if (sz.x > 0.01 && sz.y > 0.01 && sz.z > 0.01) src.scale.multiply(new THREE.Vector3(L / sz.x, H / sz.y, W / sz.z));
    src.updateMatrixWorld(true);
    src.position.sub(new THREE.Box3().setFromObject(src).getCenter(new THREE.Vector3()));
    group.add(src);
    return group;
  };

  if (dedicatedProto && isIsoModelFamily) {
    mountDedicatedIsoCad(dedicatedProto, null);
    if (isStandardDryIso || isReefer || isOpenTop) stampIsoTopTwistlockHoles(group, L, W, H);
    if (isOpenTop) addOpenTopOogCargoAndTarp(group, L, W, H);
    if (type === 'flatrack' || type === 'flatrack20') {
      addDeckOogCargoOverlay(group, L, W, H, measureCadDeckTopY(group, L, W, H, -H / 2 + Math.min(0.60, H * 0.205)));
    }
    if (type === 'platform' || type === 'platform20') {
      addDeckOogCargoOverlay(group, L, W, H, measureCadDeckTopY(group, L, W, H, H / 2 - 0.01));
    }
    if (type === 'isotank') {
      installIsoTankPressureVesselBarrel(group, L, W, H);
      const braceMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.36, metalness: 0.42, side: THREE.DoubleSide });
      addIsoTankXBracing(group, L, W, H, braceMat);
    }
    return true;
  }

  if ((type === 'iso40' || type === 'container_40ft_glb' || type === 'iso40hc')
    && customCargoMeshes && (customCargoMeshes.iso40 || customCargoMeshes.container_40ft_glb)) {
    const src40 = customCargoMeshes.iso40 || customCargoMeshes.container_40ft_glb;
    mountDedicatedIsoCad(src40, src40.userData?.isoRealisticV2 ? null : (type === 'iso40hc' ? 0x065f46 : 0x881337));
    if (type === 'iso40hc' && !src40.userData?.isoRealisticV2) addHcCornerStripes(THREE, group, L, W, H);
    return true;
  }

  if (!dedicatedProto && type === 'opentop' && customCargoMeshes?.container_22g1) {
    if (buildFrom20ftCadLengthened(group, type, L, W, H)) return true;
  }

  const protoMesh = dedicatedProto || (isTrue20ftDry && customCargoMeshes?.container_22g1) || null;
  if (!protoMesh) return false;

  const clone = protoMesh.clone(true);
  clone.updateMatrixWorld(true);
  if (isOpenTop && state.oogTarp === false) stripOpenTopRoofTriangles(THREE, clone);

  const isDedicatedReeferModel = (type === 'reefer' && (protoMesh === customCargoMeshes.reefer || protoMesh === customCargoMeshes.reefer_40hc));
  if (isIsoModelFamily && !isDedicatedReeferModel) {
    const bodyColor = (type === 'iso40' || type === 'container_40ft_glb') ? 0x881337
      : (type === 'iso40hc' ? 0x065f46 : (type === 'reefer' ? 0xf8fafc : 0x1d4ed8));
    const roughness = type === 'reefer' ? 0.35 : 0.42;
    const metalness = type === 'reefer' ? 0.22 : 0.28;
    clone.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      if (Array.isArray(child.material)) {
        child.material = [
          new THREE.MeshStandardMaterial({ color: bodyColor, roughness, metalness, name: `ContainerBody_${type}` }),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85, name: 'ContainerHardware_GalvanizedSteel' })
        ];
      } else if (child.material) {
        child.material = new THREE.MeshStandardMaterial({ color: bodyColor, roughness, metalness });
      }
    });
  } else if (isDedicatedReeferModel) {
    clone.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  }

  const bbox = new THREE.Box3().setFromObject(clone);
  const sz = bbox.getSize(new THREE.Vector3());
  clone.position.sub(bbox.getCenter(new THREE.Vector3()));

  if (sz.x > 0.001 && sz.y > 0.001 && sz.z > 0.001 && L > 0 && H > 0 && W > 0) {
    const sx = L / sz.x, sy = H / sz.y, szRate = W / sz.z;
    const isShared20ftProto = !dedicatedProto && protoMesh === customCargoMeshes?.container_22g1;
    if (isShared20ftProto && Math.abs(sx - 1) > 0.12) return false;
    if (isShared20ftProto) clone.scale.multiplyScalar((sy + szRate) * 0.5);
    else clone.scale.multiply(new THREE.Vector3(sx, sy, szRate));
    clone.updateMatrixWorld(true);
    clone.position.sub(new THREE.Box3().setFromObject(clone).getCenter(new THREE.Vector3()));
    group.add(clone);

    const isDedicatedThermoKingModel = protoMesh === customCargoMeshes.reefer || protoMesh === customCargoMeshes.reefer_40hc;
    if (isReefer && !isDedicatedThermoKingModel && !customCargoMeshes.reefer) addReeferMachineryUnit(group, L, W, H);
    if (isOpenTop) addOpenTopTopAssembly(group, L, W, H);
    if (type === 'iso40hc') addHcCornerStripes(THREE, group, L, W, H);
    return true;
  }
  clone.updateMatrixWorld(true);
  group.add(clone);
  return true;
}
