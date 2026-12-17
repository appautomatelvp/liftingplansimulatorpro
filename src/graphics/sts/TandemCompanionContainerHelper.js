// @purpose: Dựng Container làn 2 cho ngáng Tandem STS đồng khớp đúng kích cỡ 20/40/45ft & model GLB ISO chuẩn hàng hải (0 hộp thô)
import { STS_SUITE_ISO, STS_SUITE_MODES } from '../../core/sts/StsSuiteSpecs.js';
import { getIsoContainerSpec, resolveContainerGlbUrl } from '../../core/IsoContainerCatalog.js';
import { getCachedIsoContainerClone, loadIsoContainerGlb } from '../IsoContainerGlbLoader.js';
import { applyContainerPaintAndContrast } from '../ContainerPaintAndContrast.js';
import { applyContainerInteriorDarkening } from '../ContainerInteriorDarkener.js';
import { stampIsoContainerBrandStencils } from '../DiegeticBrandPlacementHelper.js';

const COMPANION_NAME = 'Tandem_Lane2_Companion_Cargo';
const COMPANION_COLORS = ['#0f766e', '#1d4ed8', '#9a3412', '#1e40af'];

function tagCompanionSubtree(node) {
  node.traverse((o) => {
    o.userData = o.userData || {};
    o.userData.ignorePhysicsCollision = true;
    o.userData.noCADEdge = true;
    o.userData.isTandemCompanion = true;
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
}

function disposeGroupResources(node) {
  if (!node) return;
  node.traverse((o) => {
    if (!o.isMesh) return;
    if (o.geometry?.dispose && !o.geometry.userData?.isSharedBrandGeo) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (m && m.dispose && !m.userData?.isSharedBrandMat) m.dispose();
    });
  });
}

export function clearTandemCompanionCargo(hostGroup) {
  if (!hostGroup) return;
  const prev = hostGroup.getObjectByName(COMPANION_NAME);
  if (prev) {
    disposeGroupResources(prev);
    hostGroup.remove(prev);
  }
}

function pickCompanionIsoSpec(state, targets) {
  const active = getIsoContainerSpec(state?.isoCode || state?.cargoType);
  if (targets.isTwin) return getIsoContainerSpec('22G1');
  if (targets.effMode === '20ft') {
    return (active && active.ext.L < 7.8 && active.category !== 'tank') ? active : getIsoContainerSpec('22G1');
  }
  if (targets.effMode === '45ft') {
    return (active && active.ext.L > 13.0) ? active : getIsoContainerSpec('45G1');
  }
  return (active && active.ext.L >= 10.5 && active.ext.L <= 12.6 && active.category !== 'tank')
    ? active
    : getIsoContainerSpec('42G1');
}

function buildCorrugatedFallbackBox(THREE, len, H, W, colorHex) {
  const holder = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.28, roughness: 0.44 });
  const castMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 });
  const core = new THREE.Mesh(new THREE.BoxGeometry(len - 0.04, H - 0.04, W - 0.04), bodyMat);
  core.castShadow = true; core.receiveShadow = true;
  holder.add(core);
  const ribs = Math.max(8, Math.round(len * 3.2));
  const ribGeo = new THREE.BoxGeometry(0.065, H - 0.26, W + 0.008);
  for (let i = 1; i < ribs; i++) {
    const x = -len * 0.5 + (i / ribs) * len;
    const rib = new THREE.Mesh(ribGeo, bodyMat);
    rib.position.x = x;
    holder.add(rib);
  }
  const railGeo = new THREE.BoxGeometry(len, 0.12, W);
  [-H * 0.5 + 0.06, H * 0.5 - 0.06].forEach((ry) => {
    const rail = new THREE.Mesh(railGeo, bodyMat);
    rail.position.y = ry;
    holder.add(rail);
  });
  const xOff = len * 0.5 - STS_SUITE_ISO.END_OFFSET_X;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cc = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.118, 0.162), castMat);
        cc.position.set(sx * xOff, sy * (H * 0.5 - 0.059), sz * STS_SUITE_ISO.Z_TWISTLOCK);
        holder.add(cc);
      }
    }
  }
  return holder;
}

function mountSlotContainer(THREE, slotRoot, { spec, len, W, H, colorHex, state }) {
  const url = resolveContainerGlbUrl(spec?.isoCode || '22G1', {
    tarp: state?.oogTarp !== false,
    overHeightCargo: false,
    collapsed: state?.isoVariant === 'collapsed',
    roofOpen: state?.isoVariant === 'openRoof'
  });
  const glbOpts = { targetL: len, targetW: W, targetH: H, centerVertically: true };
  const paintOpts = { category: spec?.category || 'dry', isoCode: spec?.isoCode };
  const cached = url ? getCachedIsoContainerClone(url, glbOpts) : null;

  const finalizeMount = (rootNode) => {
    applyContainerPaintAndContrast(rootNode, colorHex, paintOpts);
    applyContainerInteriorDarkening(rootNode, { category: spec?.category || 'dry' });
    slotRoot.add(rootNode);
    stampIsoContainerBrandStencils(THREE, slotRoot, { spec, L: len, W, H, paintHex: colorHex, verticalOrigin: 'center' });
    tagCompanionSubtree(slotRoot);
  };

  if (cached?.root) {
    finalizeMount(cached.root);
    return;
  }

  const fallback = buildCorrugatedFallbackBox(THREE, len, H, W, colorHex);
  slotRoot.add(fallback);
  stampIsoContainerBrandStencils(THREE, slotRoot, { spec, L: len, W, H, paintHex: colorHex, verticalOrigin: 'center' });
  tagCompanionSubtree(slotRoot);

  const isHttp = typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '');
  if (url && isHttp) {
    const stamp = `${url}:${len.toFixed(3)}:${H.toFixed(3)}`;
    slotRoot.userData._companionStamp = stamp;
    loadIsoContainerGlb(url, glbOpts).then((loaded) => {
      if (!loaded?.root || !slotRoot.parent || slotRoot.userData._companionStamp !== stamp) return;
      while (slotRoot.children.length > 0) slotRoot.remove(slotRoot.children[0]);
      disposeGroupResources(fallback);
      finalizeMount(loaded.root);
      window?.sceneRenderer?.requestWakeRender?.(2);
    }).catch(() => {});
  }
}

export function syncTandemCompanionCargo({ THREE, state, suiteGroup, cargoRootGroup, fleet, targets } = {}) {
  clearTandemCompanionCargo(suiteGroup);
  clearTandemCompanionCargo(cargoRootGroup);
  if (!THREE || fleet !== 'tandem_sts' || !targets) return null;

  const hostGroup = cargoRootGroup || suiteGroup;
  if (!hostGroup) return null;

  const comp = new THREE.Group();
  comp.name = COMPANION_NAME;
  const spec = pickCompanionIsoSpec(state, targets);
  const H = Math.max(1.2, Number(state?.H) || spec?.ext?.H || 2.591);
  const W = Math.max(2.0, Math.min(2.5, Number(state?.W) || spec?.ext?.W || STS_SUITE_ISO.WIDTH_EXT));
  const localZ = cargoRootGroup ? (2 * targets.tandemZ) : targets.tandemZ;
  const localY = cargoRootGroup ? 0 : (-H * 0.5);
  const primaryHex = String(state?.containerColor || '').toLowerCase();
  const colorHex = COMPANION_COLORS.find((c) => c.toLowerCase() !== primaryHex) || '#0f766e';

  if (targets.isTwin) {
    const len20 = STS_SUITE_MODES['20ft'].extL;
    const cx = targets.gap * 0.5 + len20 * 0.5;
    [-cx, cx].forEach((sx, idx) => {
      const slot = new THREE.Group();
      slot.name = `${COMPANION_NAME}_${idx}`;
      slot.position.set(sx, localY, localZ);
      comp.add(slot);
      mountSlotContainer(THREE, slot, { spec, len: len20, W, H, colorHex, state });
    });
  } else {
    const len = STS_SUITE_MODES[targets.effMode]?.extL || spec?.ext?.L || 12.192;
    const slot = new THREE.Group();
    slot.name = `${COMPANION_NAME}_0`;
    slot.position.set(0, localY, localZ);
    comp.add(slot);
    mountSlotContainer(THREE, slot, { spec, len, W, H, colorHex, state });
  }

  hostGroup.add(comp);
  return comp;
}
