// @purpose: Nạp bất đồng bộ mô hình xe khách trung tính (/assets/models/bus.obj) và khớp khít 100% hộp bao SI (L×H×W, tâm [0,0,0]) khớp tuyệt đối Rapier Collider
import { optimizeAssetPolygonsAndCulling } from './InteriorPolygonPrunerAndCuller.js';
let _sharedVehicleLoader = null;

/**
 * Loads `/assets/models/bus.obj` once via `loadPortAssetOnce` into `customCargoMeshes.car`
 * with neutral industrial PBR materials and centered unit-ready bounding box.
 */
export function loadNeutralCoachCargoAsset({
  THREE,
  LoaderCtor,
  loadPortAssetOnce,
  customCargoMeshes,
  onReady
} = {}) {
  if (!THREE || !LoaderCtor || typeof loadPortAssetOnce !== 'function' || !customCargoMeshes) return;
  if (customCargoMeshes.car) return;
  const loaders = _sharedVehicleLoader || (_sharedVehicleLoader = new LoaderCtor());
  loadPortAssetOnce('cargo:bus', () =>
    loaders.loadFromUrl('/assets/models/bus.obj', {
      specKey: 'generic_cargo',
      targetDimensions: { x: 4.80, y: 1.75, z: 1.95 },
      forceExactDimensions: true,
      mode: 'cad_strict'
    }).then((res) => {
      if (!res?.root) return null;
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x2c8c8a, roughness: 0.38, metalness: 0.22, side: THREE.DoubleSide, name: 'Vehicle_BodyPaint'
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x0b1526, roughness: 0.08, metalness: 0.86, transparent: false, opacity: 1.0, side: THREE.DoubleSide, name: 'Vehicle_Glass'
      });
      const darkMat = new THREE.MeshStandardMaterial({
        color: 0x111827, roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide, name: 'Vehicle_Trim'
      });
      res.root.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        const matName = Array.isArray(child.material) ? (child.material[0]?.name || '') : (child.material?.name || '');
        const n = `${child.name || ''} ${matName}`.toLowerCase();
        if (n.includes('glass') || n.includes('window') || n.includes('wind')) child.material = glassMat;
        else if (n.includes('wheel') || n.includes('tyre') || n.includes('tire') || n.includes('chassis') || n.includes('base2') || /^w_/.test(n)) child.material = darkMat;
        else child.material = bodyMat;
      });
      res.root.name = 'Vehicle_Bus_CAD';
      res.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(res.root);
      if (!box.isEmpty()) {
        const ctr = box.getCenter(new THREE.Vector3());
        res.root.position.sub(ctr);
        res.root.updateMatrixWorld(true);
      }
      optimizeAssetPolygonsAndCulling(THREE, res.root, { roleTag: 'vehicle_cargo' });
      customCargoMeshes.car = res.root;
      if (typeof onReady === 'function') onReady(res.root);
      return res.root;
    }).catch((err) => {
      console.error('❌ [VEHICLE_ASSET - LOAD]: Không thể nạp mô hình bus.obj, giữ fallback procedural', err);
      return null;
    })
  );
}

/**
 * Clones `proto` (`customCargoMeshes.car`) and fits its exact outer Box3 to `(L, H, W)` centered at `(0, 0, 0)`
 * so Mesh AABB/OBB matches the Rapier solid box collider with 0.0 mm discrepancy.
 */
export function mountFittedVehicleCargoClone(THREE, proto, L, W, H, targetGroup) {
  if (!THREE || !proto || !targetGroup) return false;
  const clone = proto.clone(true);
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, 0, 0);
  clone.scale.set(1, 1, 1);
  clone.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(clone);
  if (rawBox.isEmpty()) return false;
  const sz = rawBox.getSize(new THREE.Vector3());
  if (sz.x < 0.05 || sz.y < 0.05 || sz.z < 0.05) return false;
  clone.scale.set(L / sz.x, H / sz.y, W / sz.z);
  clone.updateMatrixWorld(true);
  const fittedBox = new THREE.Box3().setFromObject(clone);
  const ctr = fittedBox.getCenter(new THREE.Vector3());
  clone.position.sub(ctr);
  clone.updateMatrixWorld(true);
  targetGroup.add(clone);
  return true;
}
