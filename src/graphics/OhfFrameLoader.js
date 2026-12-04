// @purpose: Bộ nạp Lazy-Load + Cache 3 mô hình .glb Khung Nâng Quá Khổ OHF (20ft/40ft/45ft) và gắn khít 0.000m dưới Ngáng cẩu STS Spreader
import { getOhfSpecForFt, OHF_TOP_RECEIVER_Y } from '../core/OhfSpecs.js';

const OHF_CACHE = new Map();
const OHF_PENDING = new Map();
const OHF_ASSET_VER = 'v1';

function isBrowserHttp() {
  return typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '');
}

function withOhfVer(url) {
  return url.includes('?') ? `${url}&v=${OHF_ASSET_VER}` : `${url}?v=${OHF_ASSET_VER}`;
}

function buildOhfFallbackMesh(THREE, spec) {
  const g = new THREE.Group();
  g.name = 'OHF_Fallback_Placeholder';
  const yMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.45 });
  const topGirder = new THREE.Mesh(new THREE.BoxGeometry(spec.isoL, 0.36, 0.72), yMat);
  topGirder.position.y = 2.25;
  g.add(topGirder);
  const hx = spec.spanX * 0.5;
  const hz = spec.spanZ * 0.5;
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), yMat);
    leg.position.set(sx * hx, 1.16, sz * hz);
    g.add(leg);
  });
  return g;
}

function tagOhfMeshes(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.userData.gearKind = 'member';
    o.userData.memberId = 'spreader_main';
    o.userData.memberBody = true;
    o.userData.isOhfFrame = true;
  });
}

async function loadOhfGlbCached(url) {
  if (OHF_CACHE.has(url)) return OHF_CACHE.get(url);
  if (OHF_PENDING.has(url)) return OHF_PENDING.get(url);
  const promise = (async () => {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const loader = new GLTFLoader();
    return new Promise((resolve, reject) => {
      loader.load(withOhfVer(url), (gltf) => {
        OHF_CACHE.set(url, gltf.scene);
        OHF_PENDING.delete(url);
        resolve(gltf.scene);
      }, undefined, (err) => {
        OHF_PENDING.delete(url);
        reject(err);
      });
    });
  })();
  OHF_PENDING.set(url, promise);
  return promise;
}

/**
 * Mounts the 20ft/40ft/45ft Over-Height Frame directly beneath STS Spreader underside (Y = -0.34m):
 * OHF top ISO receivers (local Y = 2.503m) seat flush at -0.34m -> mount offset Y = -2.843m!
 */
export function mountOhfFrameUnderSts({ THREE, spreaderRootGroup, ft = 40, stsUndersideY = -0.34 }) {
  if (!THREE || !spreaderRootGroup) return null;
  const spec = getOhfSpecForFt(ft);
  const mount = new THREE.Group();
  mount.name = 'STS_OHF_FrameMount';
  mount.position.set(0, stsUndersideY - OHF_TOP_RECEIVER_Y, 0);
  mount.userData.isOhfFrame = true;
  mount.userData.ohfFt = spec.ft;
  spreaderRootGroup.add(mount);

  const cached = OHF_CACHE.get(spec.url);
  if (cached) {
    const clone = cached.clone(true);
    clone.name = `OHF_${spec.ft}ft_Root`;
    tagOhfMeshes(clone);
    mount.add(clone);
    return mount;
  }

  mount.add(buildOhfFallbackMesh(THREE, spec));
  if (isBrowserHttp()) {
    loadOhfGlbCached(spec.url).then((proto) => {
      if (!mount.parent) return;
      while (mount.children.length > 0) mount.remove(mount.children[0]);
      const clone = proto.clone(true);
      clone.name = `OHF_${spec.ft}ft_Root`;
      tagOhfMeshes(clone);
      mount.add(clone);
      window.sceneRenderer?.invalidateShadows?.();
      window.sceneRenderer?.render?.(1 / 60);
    }).catch((err) => {
      console.error('❌ [OHF_LOADER - LOAD]: Không thể nạp mô hình OHF .glb', spec.url, err);
    });
  }
  return mount;
}
