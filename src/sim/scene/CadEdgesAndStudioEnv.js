// @purpose: Tạo viền nét CAD có cache chống tràn RAM và bản đồ phản chiếu Studio HDRI dự phòng tách từ scene.js

// Helper: Adds crisp CAD feature crease outlines to any 3D Group (with geometry caching & zero memory leak)
export function applyCADFeatureEdges(rootGroup, useLightEdge = false, deps) {
  if (!rootGroup) return;
  const { THREE, state, MATS } = deps;
  const cadEnabled = Boolean(state.displayOptions?.showCADEdges ?? state.showCADEdges ?? false);
  if (!cadEnabled) {
    rootGroup.traverse(obj => {
      if (obj.userData?.isCADEdge) obj.visible = false;
    });
    return;
  }
  const lineMat = useLightEdge ? MATS.cadLightEdge : MATS.cadEdgeLine;
  const meshes = [];
  rootGroup.traverse(obj => {
    if (obj.userData?.isCADEdge) { obj.visible = true; return; }
    if (obj.isMesh && obj.visible && obj.geometry && !obj.userData?.noCADEdge) {
      const gType = obj.geometry.type || '';
      if (gType.includes('Sphere') || gType.includes('Torus')) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const isDecalOrStencil = mats.some(m => m && (m.transparent || /stencil|plate|placard|tape|label|decal/i.test(String(m.name || ''))));
      if (isDecalOrStencil) return;
      const alreadyHas = obj.children.some(ch => ch.userData?.isCADEdge);
      if (!alreadyHas) meshes.push(obj);
    }
  });
  meshes.forEach(m => {
    try {
      m.geometry.userData = m.geometry.userData || {};
      let edgesGeo = m.geometry.userData._cachedCADEdgesGeo;
      if (!edgesGeo) {
        const count = m.geometry.attributes?.position?.count || 0;
        // Support high-detail ISO GLB shells cleanly while skipping extreme >65k-vert meshes
        if (count > 65000) return;
        const thresholdDeg = count > 12000 ? 40 : (count > 3000 ? 34 : 26);
        edgesGeo = new THREE.EdgesGeometry(m.geometry, thresholdDeg);
        m.geometry.userData._cachedCADEdgesGeo = edgesGeo;
      }
      const line = new THREE.LineSegments(edgesGeo, lineMat);
      line.visible = true;
      line.userData.isCADEdge = true;
      line.raycast = function () {};
      m.add(line);
      deps.cadEdgeObjects.push(line);
    } catch (_) {}
  });
  // Periodically prune detached line segments to prevent memory leaks
  if (deps.cadEdgeObjects.length > 600) {
    deps.cadEdgeObjects = deps.cadEdgeObjects.filter(l => l.parent != null);
  }
}

// Generates a Procedural Studio HDRI Reflection Environment so forged steel & wire ropes look razor-sharp
export function createStudioEnvironmentMap(rendererInstance, THREE) {
  const pmremGenerator = new THREE.PMREMGenerator(rendererInstance);
  pmremGenerator.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x131924);

  const topLight = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  topLight.position.set(0, 16, 0);
  topLight.rotation.x = Math.PI / 2;
  envScene.add(topLight);

  const sideLight1 = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 14),
    new THREE.MeshBasicMaterial({ color: 0x60a5fa })
  );
  sideLight1.position.set(16, 6, 12);
  sideLight1.lookAt(0, 0, 0);
  envScene.add(sideLight1);

  const sideLight2 = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 14),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  sideLight2.position.set(-16, 8, -12);
  sideLight2.lookAt(0, 0, 0);
  envScene.add(sideLight2);

  const envTex = pmremGenerator.fromScene(envScene, 0.04).texture;
  pmremGenerator.dispose();
  return envTex;
}
