// @purpose: Bộ nạp Lazy-Load LRU (tối đa 32 tem) & gắn Tem/Nhãn/Biển 3D hàng hải bám mặt thực Raycast 5 điểm & uốn cong trụ ISO Tank (Three.js r170)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DEFAULT_SURFACE_OFFSET_M, resolveTagAssetUrls } from '../core/SafeLiftTagCatalog.js';
import { raycastSurfaceSnap5Point, conformDecalToCylinder } from './CurvedSurfaceDecalHelper.js';
import { unifyGlbShaderSignatures } from './GlbShaderSignatureUnifier.js';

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
        const tagMeta = {
          tagId: id,
          name_vi: catalogItem.name_vi,
          name_en: catalogItem.name_en,
          standard: catalogItem.standard,
          imdg_class: catalogItem.imdg_class || null,
          imdg_un: catalogItem.imdg_un || null,
          anchorRule: catalogItem.anchor_rule,
          meaning_vi: catalogItem.meaning_vi,
          meaning_en: catalogItem.meaning_en,
          function_vi: catalogItem.function_vi,
          function_en: catalogItem.function_en
        };
        root.userData = { ...tagMeta, isMaritimeTag: true, noCADEdge: true, tagMeta };
        root.traverse((obj) => {
          if (!obj.isMesh) return;
          obj.castShadow = catalogItem.category === '05_terminal_tags_and_seals_3d';
          obj.receiveShadow = true;
          obj.userData.isMaritimeTag = true;
          obj.userData.noCADEdge = true;
          obj.userData.tagMeta = tagMeta;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
            m.polygonOffset = true;
            m.polygonOffsetFactor = -2;
            m.polygonOffsetUnits = -2;
          });
        });
        unifyGlbShaderSignatures(THREE, root, { deduplicateMaterials: false });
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

  attachAtLocalSlot(tagObj, slot, {
    targetGroup,
    surfaceMeshes = null,
    surfaceOffsetM = DEFAULT_SURFACE_OFFSET_M,
    itemDims = null,
    tankCylinder = null,
    targetKey = ''
  } = {}) {
    if (!tagObj || !slot) return null;
    const isCylTankDecal = String(targetKey || '').startsWith('ISO_Tank') && /tank_side_/i.test(slot.slotId || '');
    const rawOff = Number(surfaceOffsetM);
    const clearance = (Number.isFinite(rawOff) && rawOff === 0) ? 0 : Math.min(0.0025, Math.max(0.0018, Number.isFinite(rawOff) ? rawOff : 0.002));

    if (surfaceMeshes?.length && targetGroup) {
      const snapped = raycastSurfaceSnap5Point({
        THREE,
        hostGroup: targetGroup,
        surfaceMeshes,
        localPos: slot.pos,
        localNormal: slot.normal,
        widthM: itemDims?.width || 0.25,
        heightM: itemDims?.height || 0.25,
        clearanceM: clearance
      });
      _tmpPos.copy(snapped.snappedPos);
      _tmpNrm.copy(snapped.snappedNormal);
    } else {
      _tmpNrm.set(slot.normal[0], slot.normal[1], slot.normal[2]).normalize();
      _tmpPos.set(slot.pos[0], slot.pos[1], slot.pos[2]).addScaledVector(_tmpNrm, clearance);
    }

    if (isCylTankDecal && tankCylinder?.radiusM) {
      conformDecalToCylinder(THREE, tagObj, { radiusM: tankCylinder.radiusM, radialOffsetM: 0.0025, segsU: 16, segsV: 4 });
    }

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
      if (o.userData.tagMeta) {
        o.userData.tagMeta = { ...o.userData.tagMeta, slotDescVi: slot.desc_vi, slotDescEn: slot.desc_en };
      }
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
          if (m[k] && !m[k].userData?.isSharedNeutralTex) m[k].dispose?.();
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
