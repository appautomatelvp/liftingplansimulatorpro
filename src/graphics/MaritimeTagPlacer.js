// @purpose: Bộ nạp Lazy-Load LRU (tối đa 32 tem) & gắn Tem/Nhãn/Biển 3D hàng hải chuẩn SI lên container hoặc kiện hàng (Three.js r170)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DEFAULT_SURFACE_OFFSET_M, resolveTagAssetUrls } from '../core/SafeLiftTagCatalog.js';

const _zAxis = new THREE.Vector3(0, 0, 1);
const _upVec = new THREE.Vector3(0, 1, 0);
const _tmpMat = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpPos = new THREE.Vector3();
const _tmpNrm = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

export class MaritimeTagPlacer {
  constructor({ baseUrl = '/models/maritime-tags', maxCache = 32 } = {}) {
    this.baseUrl = baseUrl;
    this.maxCache = maxCache;
    this._loader = new GLTFLoader();
    this._cache = new Map();
    this._inflight = new Map();
  }

  async loadTagModel(catalogItem) {
    const id = catalogItem.id;
    if (this._cache.has(id)) {
      const tpl = this._cache.get(id);
      this._cache.delete(id);
      this._cache.set(id, tpl);
      return tpl.clone(true);
    }

    let pending = this._inflight.get(id);
    if (!pending) {
      const { glbUrl } = resolveTagAssetUrls(catalogItem, this.baseUrl);
      pending = this._loader.loadAsync(glbUrl).then((gltf) => {
        const root = gltf.scene;
        root.name = `maritime_tag_${id}`;
        root.userData = {
          tagId: id,
          isMaritimeTag: true,
          noCADEdge: true,
          anchorRule: catalogItem.anchor_rule,
          meaning_vi: catalogItem.meaning_vi,
          meaning_en: catalogItem.meaning_en,
          function_vi: catalogItem.function_vi,
          function_en: catalogItem.function_en
        };
        root.traverse((obj) => {
          if (!obj.isMesh) return;
          obj.castShadow = catalogItem.category === '05_terminal_tags_and_seals_3d';
          obj.receiveShadow = true;
          obj.userData.isMaritimeTag = true;
          obj.userData.noCADEdge = true;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
            m.polygonOffset = true;
            m.polygonOffsetFactor = -2;
            m.polygonOffsetUnits = -2;
          });
        });
        this._cache.set(id, root);
        while (this._cache.size > this.maxCache) {
          const oldest = this._cache.keys().next().value;
          this.disposeObject(this._cache.get(oldest));
          this._cache.delete(oldest);
        }
        return root;
      }).finally(() => this._inflight.delete(id));
      this._inflight.set(id, pending);
    }

    const template = await pending;
    return template.clone(true);
  }

  attachAtLocalSlot(tagObj, slot, { targetGroup, surfaceOffsetM = DEFAULT_SURFACE_OFFSET_M } = {}) {
    if (!tagObj || !slot) return null;
    _tmpNrm.set(slot.normal[0], slot.normal[1], slot.normal[2]).normalize();
    _tmpPos.set(slot.pos[0], slot.pos[1], slot.pos[2]).addScaledVector(_tmpNrm, surfaceOffsetM);
    const refUp = Math.abs(_tmpNrm.y) > 0.98 ? _zAxis : _upVec;
    _lookTarget.copy(_tmpPos).add(_tmpNrm);
    _tmpMat.lookAt(_lookTarget, _tmpPos, refUp);
    _tmpQuat.setFromRotationMatrix(_tmpMat);
    tagObj.position.copy(_tmpPos);
    tagObj.quaternion.copy(_tmpQuat);
    tagObj.scale.setScalar(slot.scale ?? 1.0);
    tagObj.traverse?.((o) => {
      o.userData.isMaritimeTag = true;
      o.userData.noCADEdge = true;
      o.userData.slotId = slot.slotId;
    });
    if (targetGroup) targetGroup.add(tagObj);
    return { localPos: _tmpPos.clone(), localQuat: _tmpQuat.clone() };
  }

  disposeObject(root) {
    if (!root) return;
    root.traverse((obj) => {
      if (!obj.isMesh && !obj.isLine && !obj.isLineSegments) return;
      obj.geometry?.dispose?.();
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      list.forEach((m) => {
        if (!m) return;
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
          m[k]?.dispose?.();
        }
        m.dispose?.();
      });
    });
  }

  disposeAll() {
    for (const tpl of this._cache.values()) this.disposeObject(tpl);
    this._cache.clear();
  }
}
