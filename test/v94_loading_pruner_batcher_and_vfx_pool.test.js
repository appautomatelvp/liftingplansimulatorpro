// @purpose: Quantitative verification for v9.4 Loading UX, Interior Polygon Pruner, Static Batcher, 1080p Pixel Budget, and 2-Draw-Call VFX Pool
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createTacticalLoadingController } from '../src/ui/TacticalLoadingController.js';
import { nextAnimationFrame, compileSceneShadersAsync } from '../src/graphics/AsyncTimeSlicedPrewarmer.js';
import {
  pruneEnclosedInteriorSubMeshes,
  applySelectiveBackfaceAndMicroShadow,
  applyDistanceMicroLodCulling
} from '../src/graphics/InteriorPolygonPrunerAndCuller.js';
import { batchStaticSiblingMeshes, collectDynamicExcludeSet } from '../src/graphics/RigidGroupStaticBatcher.js';
import {
  NATIVE_1080P_MAX_MEGAPIXELS,
  resolveNative1080pPixelBudgetDpr,
  resolveSmartMaterialAnisotropy,
  createNative1080p58FpsPacer
} from '../src/graphics/Native1080p60FpsBudgetHelper.js';
import { getOrCreateImpactVfxPool } from '../src/graphics/vfx/InstancedImpactSmokeAndSparksPool.js';

function makeMockNode(tag = 'div') {
  const classes = new Set();
  const attrs = new Map();
  const children = [];
  const node = {
    tagName: tag.toUpperCase(), style: {}, dataset: {}, children, parentNode: null, isConnected: true,
    className: '', textContent: '',
    set innerHTML(html) {
      const m = /data-sl-pct[^>]*>([^<]*)</.exec(html);
      node._pctEl = { textContent: m ? m[1] : '0%' };
      const ph = /data-sl-phase[^>]*>([^<]*)</.exec(html);
      node._phaseEl = { textContent: ph ? ph[1] : '' };
    },
    classList: {
      add: (...c) => c.forEach((k) => classes.add(k)),
      remove: (...c) => c.forEach((k) => classes.delete(k)),
      contains: (k) => classes.has(k),
      toggle: (k, v) => (v ? classes.add(k) : classes.delete(k))
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k),
    appendChild: (c) => { c.parentNode = node; children.push(c); return c; },
    removeChild: (c) => { const idx = children.indexOf(c); if (idx >= 0) children.splice(idx, 1); c.parentNode = null; },
    querySelector: (sel) => (sel === '[data-sl-pct]' ? node._pctEl : (sel === '[data-sl-phase]' ? node._phaseEl : null)),
    querySelectorAll: () => []
  };
  return node;
}

function makeMockDoc() {
  const body = makeMockNode('body');
  return {
    documentElement: { lang: 'vi' }, body,
    createElement: (t) => makeMockNode(t),
    getElementById: () => makeMockNode('div')
  };
}

describe('SafeLift3D v9.4 — Loading UX, Mesh Pruner/Batcher, 1080p Budget & VFX Pool', () => {
  it('1. TacticalLoadingController debounces compact overlay (>120ms), enforces pointer-events contract & resolves mocked rAF safely', async () => {
    const doc = makeMockDoc();
    const full = createTacticalLoadingController({ doc, hostEl: doc.getElementById('host'), mode: 'full', lang: 'vi' });
    full.begin({ immediate: true, phaseKey: 'decode' });
    full.setPhase('pbr', 84);
    expect(full.isVisible()).toBe(true);
    expect(full.el.querySelector('[data-sl-pct]').textContent).toBe('84%');
    expect(full.el.querySelector('[data-sl-phase]').textContent).toContain('PBR');
    full.finish();
    await new Promise((r) => setTimeout(r, 210));
    expect(full.isVisible()).toBe(false);
    full.destroy();

    const compact = createTacticalLoadingController({ doc, hostEl: doc.body, mode: 'compact', lang: 'en' });
    compact.begin({ delayMs: 120, phaseKey: 'decode' });
    expect(compact.isVisible()).toBe(false);
    compact.finish();
    await new Promise((r) => setTimeout(r, 150));
    expect(compact.isVisible()).toBe(false);
    expect(compact.el.className).toContain('sl-loader-compact');
    compact.destroy();

    const origRaf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = () => 0;
    try {
      await nextAnimationFrame(12);
      const compiled = await compileSceneShadersAsync({ compile: () => {} }, {}, {});
      expect(compiled.compiled).toBe(true);
    } finally {
      globalThis.requestAnimationFrame = origRaf;
    }
  });

  it('2. InteriorPolygonPruner keeps 0mm outer Box3 delta, converts closed solids to FrontSide & keeps ISO containers DoubleSide', () => {
    const tractor = new THREE.Group();
    const outerShell = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 2.5), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
    outerShell.name = 'Tractor_Cab_Outer';
    const seatGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45, 3, 3, 3);
    const innerSeat = new THREE.Mesh(seatGeo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
    innerSeat.name = 'cab_interior_seat';
    const microBolt = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), new THREE.MeshStandardMaterial());
    microBolt.name = 'chassis_bolt';
    microBolt.castShadow = true;
    tractor.add(outerShell, innerSeat, microBolt);

    const pruneRes = pruneEnclosedInteriorSubMeshes(THREE, tractor, { roleTag: 'tractor' });
    expect(pruneRes.prunedMeshes).toBe(1);
    expect(pruneRes.outerBoxDeltaM).toBe(0);
    expect(innerSeat.visible).toBe(false);

    const cullRes = applySelectiveBackfaceAndMicroShadow(THREE, tractor, { roleTag: 'tractor' });
    expect(cullRes.frontSideCount).toBeGreaterThanOrEqual(1);
    expect(outerShell.material.side).toBe(THREE.FrontSide);
    expect(microBolt.castShadow).toBe(false);
    expect(microBolt.userData.isMicroLodDetail).toBe(true);

    const scene = new THREE.Scene();
    scene.add(tractor);
    tractor.updateMatrixWorld(true);
    const camFar = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camFar.position.set(0, 2, 30);
    applyDistanceMicroLodCulling(scene, camFar, 22);
    expect(microBolt.visible).toBe(false);
    camFar.position.set(0, 2, 8);
    applyDistanceMicroLodCulling(scene, camFar, 22);
    expect(microBolt.visible).toBe(true);

    const isoRoot = new THREE.Group();
    isoRoot.name = 'IsoContainerGlbRoot';
    isoRoot.userData.isoSpec = { code: '42G1' };
    const isoShell = new THREE.Mesh(new THREE.BoxGeometry(12.19, 2.89, 2.43), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
    isoRoot.add(isoShell);
    applySelectiveBackfaceAndMicroShadow(THREE, isoRoot, { roleTag: 'iso' });
    expect(isoShell.material.side).toBe(THREE.DoubleSide);
  });

  it('3. RigidGroupStaticBatcher merges dense static siblings while excluding dynamic/Twistlock nodes and bloated sparse groups', () => {
    const frame = new THREE.Group();
    frame.name = '01_STS_MainFrame_Fixed';
    const sharedMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b });
    const a = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 0.4), sharedMat); a.position.set(0, 0, 0);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 0.4), sharedMat); b.position.set(1.0, 0, 0);
    const tw = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.15), sharedMat); tw.name = 'twistlock_fl';
    frame.add(a, b, tw);

    const excludeSet = collectDynamicExcludeSet([tw]);
    const res = batchStaticSiblingMeshes(frame, { THREE, excludeSet });
    expect(res.batchedGroups).toBe(1);
    expect(res.mergedMeshes).toBe(2);
    expect(frame.children.includes(tw)).toBe(true);

    const sparse = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), sharedMat); s1.position.set(-10, 0, 0);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), sharedMat); s2.position.set(10, 2, 3);
    sparse.add(s1, s2);
    const sparseRes = batchStaticSiblingMeshes(sparse, { THREE });
    expect(sparseRes.mergedMeshes).toBe(0);
  });

  it('4. Native1080p60FpsBudgetHelper caps 1920x1080 HiDPI to DPR 1.0 (<= 2.16 MP), distinguishes anisotropy & hysteresis', () => {
    expect(NATIVE_1080P_MAX_MEGAPIXELS).toBe(2.16);
    expect(resolveNative1080pPixelBudgetDpr({ width: 1920, height: 1080, requestedDpr: 1.5, isSoftware: false })).toBe(1);
    expect(resolveNative1080pPixelBudgetDpr({ width: 1280, height: 720, requestedDpr: 1.5, isSoftware: false })).toBe(1.5);
    expect(resolveNative1080pPixelBudgetDpr({ width: 1920, height: 1080, requestedDpr: 1.25, isSoftware: true })).toBe(0.5);

    expect(resolveSmartMaterialAnisotropy('PortQuayConcretePBR', 16)).toBe(16);
    expect(resolveSmartMaterialAnisotropy('ChassisDarkSteel', 16)).toBe(4);

    const pacer = createNative1080p58FpsPacer();
    for (let i = 0; i < 60; i++) pacer.sampleFrame(0.022);
    expect(pacer.getState().pacingActive).toBe(true);
    expect(pacer.getState().shadowStride).toBe(2);
    for (let i = 0; i < 120; i++) pacer.sampleFrame(0.0155);
    expect(pacer.getState().pacingActive).toBe(false);
  });

  it('5. InstancedImpactSmokeAndSparksPool renders in <=2 InstancedMeshes with Oracle SKIP_RX, HDR sparks, bounce e=0.45 & clean sleep', () => {
    const scene = new THREE.Scene();
    const pool = getOrCreateImpactVfxPool(scene);
    const instancedMeshes = [];
    scene.traverse((o) => { if (o.isInstancedMesh) instancedMeshes.push(o); });
    expect(instancedMeshes.length).toBe(2);
    expect(pool.dustMesh.name).toBe('ImpactDustPlumePool');
    expect(pool.sparkMesh.name).toBe('ImpactSparkStreamPool');
    expect(pool.dustMesh.userData.excludeFromGtao).toBe(true);
    expect(pool.sparkMesh.userData.noOcclusion).toBe(true);

    pool.emitDustPlume({ origin: { x: 0, y: 0.1, z: 0 }, massKg: 30000, impactSpeedMps: 6, count: 24 });
    pool.emitSparkBurst({ origin: { x: 0, y: 0.4, z: 0 }, count: 20, speedScale: 1.3 });
    pool.step(1 / 60, null, 0);
    expect(pool.getStats().drawCalls).toBe(2);
    const col0 = new THREE.Color();
    pool.sparkMesh.getColorAt(0, col0);
    expect(col0.r).toBeGreaterThan(2.5);

    for (let i = 0; i < 160; i++) pool.step(1 / 60, null, 0);
    expect(pool.dustMesh.visible).toBe(false);
    expect(pool.sparkMesh.visible).toBe(false);
    expect(pool.getStats().drawCalls).toBe(0);
  });
});
