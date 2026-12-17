// @purpose: Bộ dựng 100% Container ISO bằng 46 file .glb v8.0 (Lazy-Load LRU + đo wood_deck + Bạt động Open Top/28U1 + Hard-Top OpenRoof/ClosedRoof + Sơn khung Tank/WCAG)
import { resolveIsoSpecFromState, resolveContainerGlbUrl, isOpenTopTarpIsoSpec, isHardTopIsoSpec } from '../../../core/IsoContainerCatalog.js';
import { getCachedIsoContainerClone, loadIsoContainerGlb } from '../../../graphics/IsoContainerGlbLoader.js';
import { applyContainerPaintAndContrast } from '../../../graphics/ContainerPaintAndContrast.js';
import { applyContainerInteriorDarkening } from '../../../graphics/ContainerInteriorDarkener.js';
import { detectSceneBgMode, resolveSmartColorForContext, pickAutoContrastContainerHex } from '../../../graphics/SmartContainerColorPolicy.js';
import { syncOpenTopRoofBows, setFlatRackEndWallsProgress, animateFlatRackEndWalls } from '../../../graphics/FlatRackWallAnimator.js';
import { buildOpenTopDynamicTarpGroup } from './OpenTopDynamicTarpMesh.js';
import { attachMaritimeTagsToContainer } from '../../../graphics/ContainerMaritimeTagsHook.js';
import { prewarmSpawnedSubtree, notifyAssetSwapTransition } from '../../../graphics/AssetSpawnPrewarmAndSpikeGuard.js';

function applyIsoPostMountEffects(root, spec, state, collapsed, overHeight, cargoH) {
  if (!root || !spec) return;
  if (isOpenTopTarpIsoSpec(spec)) {
    const prevOh = state._openTopOverHeight;
    state._openTopOverHeight = Boolean(overHeight);
    syncOpenTopRoofBows(root, { showRoofBows: state.oogRoofBows !== false, overHeight });
    if (prevOh !== state._openTopOverHeight && typeof window !== 'undefined') {
      window.__ISO_SELECTOR_API__?.refresh?.();
    }
  }
  if (spec.variantType === 'wall') {
    // Always seat the authentic Base_Frame bottom flush at -cargoH/2 so 20ft (0.362m) & 40ft (0.620m) never change deck thickness!
    if (collapsed) {
      root.position.y = -cargoH * 0.5;
      setFlatRackEndWallsProgress(root, 1);
    } else if (state._animateFlatRackErect) {
      state._animateFlatRackErect = false;
      setFlatRackEndWallsProgress(root, 1);
      animateFlatRackEndWalls(root, {
        fromProgress: 1,
        toProgress: 0,
        durationMs: 820,
        staggerMs: 80,
        onComplete: () => {
          if (typeof window !== 'undefined') window.sceneRenderer?.invalidateShadows?.();
        }
      });
    } else {
      setFlatRackEndWallsProgress(root, 0);
    }
  }
}

function isBrowserHttp() {
  return typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '');
}

function isOpenTopOverHeight(state, spec, H) {
  const isTarpOt = isOpenTopTarpIsoSpec(spec);
  const isOpenHardTop = isHardTopIsoSpec(spec) && state?.isoVariant === 'openRoof';
  if ((!isTarpOt && !isOpenHardTop) || state?.oogHasCargo === false) return false;
  const deckY = Number.isFinite(state?.measuredDeckTopY) ? state.measuredDeckTopY : (spec.deckTopY || 0.165);
  const cargoH = Number(state?.oogCargoH) > 0.1 ? Number(state.oogCargoH) : (H * 1.15);
  return (deckY + 0.10 + cargoH) > (H - 0.06);
}

function buildFallbackShell(THREE, L, W, H, spec, collapsed) {
  const holder = new THREE.Group();
  holder.name = 'isoGlbPlaceholder';
  const mat = new THREE.MeshStandardMaterial({
    color: spec.category === 'reefer' ? 0xf1f5f9 : (spec.category === 'flatrack' ? 0x8b2620 : 0x1b3b5f),
    roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide
  });
  const isDeckOnly = spec.category === 'platform' || collapsed;
  if (isDeckOnly) {
    const deckH = Math.min(H, spec.deckTopY || 0.620);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(L, deckH, W), mat);
    mesh.position.y = -H * 0.5 + deckH * 0.5;
    holder.add(mesh);
  } else if (spec.category === 'flatrack') {
    const deckH = Math.min(H * 0.35, spec.deckTopY || 0.620);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(L, deckH, W), mat);
    deck.position.y = -H * 0.5 + deckH * 0.5;
    const wt = spec.endWallThick || 0.25;
    const wh = Math.max(0.4, H - deckH);
    const wL = new THREE.Mesh(new THREE.BoxGeometry(wt, wh, W), mat);
    wL.position.set(-L * 0.5 + wt * 0.5, -H * 0.5 + deckH + wh * 0.5, 0);
    const wR = wL.clone();
    wR.position.x = L * 0.5 - wt * 0.5;
    holder.add(deck, wL, wR);
  } else if (isOpenTopTarpIsoSpec(spec)) {
    const t = 0.08, wh = H - 0.14;
    const mk = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
    holder.add(mk(L, 0.14, W, 0, -H * 0.5 + 0.07, 0), mk(L, wh, t, 0, 0.07, -W * 0.5 + t * 0.5), mk(L, wh, t, 0, 0.07, W * 0.5 - t * 0.5), mk(t, wh, W - t * 2, -L * 0.5 + t * 0.5, 0.07, 0), mk(t, wh, W - t * 2, L * 0.5 - t * 0.5, 0.07, 0));
  } else {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(L, H, W), mat);
    holder.add(mesh);
  }
  return holder;
}

function attachOverlays(group, spec, L, W, H, deckTopLocalY, collapsed, overHeight, roofOpen, ctx) {
  const { THREE, state, addDeckOogCargoOverlay, addOpenTopOogCargoAndTarp } = ctx;
  if (spec.category === 'flatrack' || spec.category === 'platform') {
    if (typeof addDeckOogCargoOverlay === 'function') {
      addDeckOogCargoOverlay(group, L, W, H, deckTopLocalY);
    }
  } else if (isOpenTopTarpIsoSpec(spec)) {
    if (typeof addOpenTopOogCargoAndTarp === 'function') {
      addOpenTopOogCargoAndTarp(group, L, W, H);
    }
    // Mount 40x18 dynamic draped PVC tarp for 22U1/42U1/45U1 AND Half-Height 28U1 when Tarp ON & cargo rises above rail
    if (state.oogTarp !== false && overHeight) {
      const oldTarp = group.getObjectByName('openTopTarpaulin');
      if (oldTarp) group.remove(oldTarp);
      const deckAbs = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : (spec.deckTopY || 0.165);
      const cargoH = Number(state.oogCargoH) > 0.1 ? Number(state.oogCargoH) : (H * 1.15);
      const cargoTopLocalY = -H * 0.5 + deckAbs + 0.10 + cargoH;
      const dynTarp = buildOpenTopDynamicTarpGroup(THREE, {
        L, W, H,
        cargoL: Number(state.oogCargoL) || L * 0.80,
        cargoW: Number(state.oogCargoW) || Math.min(1.4, W * 0.72),
        cargoTopY: cargoTopLocalY,
        cargoOffsetX: Number(state.oogCargoOffsetX) || 0,
        cargoOffsetZ: Number(state.oogCargoOffsetZ) || 0,
        marginM: 0.045
      });
      group.add(dynTarp);
    }
  } else if (isHardTopIsoSpec(spec) && roofOpen) {
    // Hard-Top with steel roof removed: show OOG cargo without PVC tarp
    if (typeof addOpenTopOogCargoAndTarp === 'function') {
      const prevTarp = state.oogTarp;
      state.oogTarp = false;
      addOpenTopOogCargoAndTarp(group, L, W, H);
      state.oogTarp = prevTarp;
    }
  }
}

export function tryBuildIsoCadCargo(group, type, L, W, H, ctx) {
  const { THREE, state } = ctx;
  const spec = resolveIsoSpecFromState({ ...state, cargoType: type, L, H });
  if (!spec) return false;

  const collapsed = spec.variantType === 'wall' && state.isoVariant === 'collapsed';
  const roofOpen = spec.variantType === 'roof' && state.isoVariant === 'openRoof';
  const hasTarp = state.oogTarp !== false;
  const overHeight = isOpenTopOverHeight(state, spec, H);
  // For collapsible Flat Racks (22P3/42P3/45P3/L5P3), ALWAYS load the authentic Erected .glb (1:1 deck thickness)
  // and fold EndWall_Front/Rear_Pivot flush at ±90° so 20ft deck (0.362m) NEVER thickens to 0.648m!
  const url = spec.variantType === 'wall'
    ? spec.variants.erected
    : resolveContainerGlbUrl(spec.isoCode, {
      tarp: hasTarp,
      overHeightCargo: isOpenTopTarpIsoSpec(spec) && overHeight,
      collapsed: false,
      roofOpen
    });
  if (!url) return false;

  const isWithTarp = url.includes('_WithTarp.glb');
  const glbOpts = {
    targetL: L,
    targetW: W,
    targetH: spec.variantType === 'wall' ? spec.ext.H : H,
    isWithTarp,
    hingeOverhangZ: spec.hingeOverhangZ || 0,
    centerVertically: true
  };
  const paintOpts = { category: spec.category, tankFrameOnly: !!spec.tankFrameOnly };
  state.isoCode = spec.isoCode;
  const bgMode = detectSceneBgMode();
  const activeColor = state.autoContrast !== false
    ? pickAutoContrastContainerHex({ category: spec.category, presetId: bgMode === 'dark' ? 'dark_studio' : 'industrial_daylight', slotIndex: 0 })
    : resolveSmartColorForContext({ category: spec.category, currentColor: state.containerColor, bgMode });
  state.containerColor = activeColor;

  const cached = getCachedIsoContainerClone(url, glbOpts);
  const mountNode = new THREE.Group();
  mountNode.name = 'isoContainerGlbHolder';
  group.add(mountNode);

  let deckTopAbs = spec.deckTopY || 0.165;
  if (cached) {
    if (Number.isFinite(cached.measuredDeckTopY)) {
      deckTopAbs = spec.category === 'platform' ? Math.max(deckTopAbs, cached.measuredDeckTopY) : cached.measuredDeckTopY;
    }
    state.measuredDeckTopY = deckTopAbs;
    if (activeColor) applyContainerPaintAndContrast(cached.root, activeColor, paintOpts);
    applyIsoPostMountEffects(cached.root, spec, state, collapsed, overHeight, H);
    applyContainerInteriorDarkening(cached.root, { category: spec.category });
    mountNode.userData._isoCode = spec.isoCode; mountNode.userData._isoGlbLoaded = true; mountNode.add(cached.root);
    notifyAssetSwapTransition(1);
  } else {
    mountNode.userData._isoCode = spec.isoCode; mountNode.userData._isoGlbLoaded = false;
    state.measuredDeckTopY = deckTopAbs; mountNode.add(buildFallbackShell(THREE, L, W, H, spec, collapsed));
    if (isBrowserHttp()) {
      const requestStamp = `${spec.isoCode}:${url}:${L.toFixed(2)}:${W.toFixed(2)}:${H.toFixed(2)}:${collapsed ? 1 : 0}`;
      mountNode.userData._reqStamp = requestStamp;
      Promise.resolve()
        .then(() => new Promise((r) => setTimeout(r, 24)))
        .then(() => ((!mountNode.parent || mountNode.userData._reqStamp !== requestStamp) ? null : loadIsoContainerGlb(url, glbOpts)))
        .then((loaded) => {
        if (!loaded || !mountNode.parent || mountNode.userData._reqStamp !== requestStamp) return;
        while (mountNode.children.length > 0) mountNode.remove(mountNode.children[0]);
        const liveBg = detectSceneBgMode();
        const liveColor = state.autoContrast !== false
          ? pickAutoContrastContainerHex({ category: spec.category, presetId: liveBg === 'dark' ? 'dark_studio' : 'industrial_daylight', slotIndex: 0 })
          : resolveSmartColorForContext({ category: spec.category, currentColor: state.containerColor, bgMode: liveBg });
        state.containerColor = liveColor;
        if (liveColor) applyContainerPaintAndContrast(loaded.root, liveColor, paintOpts);
        applyIsoPostMountEffects(loaded.root, spec, state, collapsed, overHeight, H);
        applyContainerInteriorDarkening(loaded.root, { category: spec.category });
        mountNode.add(loaded.root); mountNode.userData._isoGlbLoaded = true;
        if (Number.isFinite(loaded.measuredDeckTopY)) {
          const effDeck = spec.category === 'platform' ? Math.max(spec.deckTopY || 0.165, loaded.measuredDeckTopY) : loaded.measuredDeckTopY;
          state.measuredDeckTopY = effDeck; group.userData.measuredDeckTopY = effDeck;
          if (spec.category === 'flatrack' || spec.category === 'platform') {
            ['flatRackOogCargo', 'flatRackBrokenStraps'].forEach((nm) => { const n = group.getObjectByName(nm); if (n) group.remove(n); });
            group.children.filter((c) => c.userData?.isFlatRackOogDunnage).forEach((d) => group.remove(d));
            const exactDeckLocalY = -H * 0.5 + effDeck;
            if (typeof ctx.addDeckOogCargoOverlay === 'function') ctx.addDeckOogCargoOverlay(group, L, W, H, exactDeckLocalY);
          }
        }
        if (state.xrayCargo && typeof ctx.applyXRayToCargo === 'function') ctx.applyXRayToCargo(group, true);
        if (state.displayOptions?.showCADEdges && typeof ctx.applyCADFeatureEdges === 'function') ctx.applyCADFeatureEdges(loaded.root, false);
        attachMaritimeTagsToContainer({ THREE, parentGroup: group, surfaceRoot: mountNode, spec, L, W, H, paintHex: state.containerColor, verticalOrigin: 'center', seed: state.maritimeTagSeed ?? 101, collapsed, enabled: state.showMaritimeTags !== false, isDangerousGoods: state.maritimeDgMode ?? null });
        mountNode.traverse((o) => { if (o.isMesh && !/wall|hinge|tarp|bow|door|pivot|lock|seal/i.test(`${o.name || ''} ${o.parent?.name || ''}`)) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
        if (typeof window !== 'undefined') window.syncDisplayOptionsUI?.();
        const sr = typeof window !== 'undefined' ? window.sceneRenderer : null;
        prewarmSpawnedSubtree(mountNode, { renderer: sr?.renderer, camera: sr?.camera, scene: sr?.scene, skipCompile: true });
        notifyAssetSwapTransition(2);
        sr?.requestWakeRender?.(2);
      }).catch((err) => { console.error('❌ [ISO_GLB - LOAD]: Không thể nạp model container .glb', url, err); });
    }
  }

  const deckTopLocalY = -H * 0.5 + deckTopAbs;
  group.userData.isoSpec = spec;
  group.userData.measuredDeckTopY = deckTopAbs;
  attachOverlays(group, spec, L, W, H, deckTopLocalY, collapsed, overHeight, roofOpen, ctx);
  if (cached) {
    attachMaritimeTagsToContainer({ THREE, parentGroup: group, surfaceRoot: mountNode, spec, L, W, H, paintHex: state.containerColor, verticalOrigin: 'center', seed: state.maritimeTagSeed ?? 101, collapsed, enabled: state.showMaritimeTags !== false, isDangerousGoods: state.maritimeDgMode ?? null });
    mountNode.traverse((o) => { if (o.isMesh && !/wall|hinge|tarp|bow|door|pivot|lock|seal/i.test(`${o.name || ''} ${o.parent?.name || ''}`)) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  }
  return true;
}
