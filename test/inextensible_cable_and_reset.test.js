// @purpose: Kiểm chứng chống giãn dây thun cáp (đứt MBL), cuộn cáp tự nhiên trên sàn, Reset chữa lành 100% cáp đã cắt và điều khiển HUD gọn 3x2
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import {
  computeAxialOverstretchTensionN,
  shouldForceOverstretchSnap,
  applyOverstretchRestoringImpulse
} from '../src/rigging/InextensibleCableGuard.js';
import {
  solveArcConservedSlackCurve,
  computePolylineLength
} from '../src/rigging/SlackCatenaryArc.js';
import { healAllBrokenCablesAndResetFlags } from '../src/sim/session/modules/FullResetHealHelper.js';
import { initCompactHudController } from '../src/ui/CompactHudController.js';

describe('InextensibleCableGuard — anti rubber-band stretching', () => {
  it('ramps axial tension past MBL and triggers overload snap when a 2.0m leg is stretched far past L0', () => {
    const L0 = 2.0;
    const mblN = 68 * 9806.65; // 68 t MBL

    // Within 2.5% solver deadband: zero artificial tension
    expect(computeAxialOverstretchTensionN({ dist: 2.04, restLengthM: L0, mblN, material: 'wire' })).toBe(0);

    // Pulled to 2.25m (12.5% strain > 8.5% wire fracture strain): exceeds MBL
    const highTension = computeAxialOverstretchTensionN({ dist: 2.25, restLengthM: L0, mblN, material: 'wire' });
    expect(highTension).toBeGreaterThanOrEqual(mblN);

    // Founder bug case: 2.0m lower leg stretched toward 14.0m while hook climbs to 16.8m
    const snapEarly = shouldForceOverstretchSnap({
      dist: 3.5,
      restLengthM: L0,
      tensionN: highTension,
      mblN,
      material: 'wire',
      overstretchSubsteps: 10
    });
    expect(snapEarly).toBe(true);

    // 1-frame transient jitter must NOT false-snap
    const noJitterSnap = shouldForceOverstretchSnap({
      dist: 2.3,
      restLengthM: L0,
      tensionN: highTension,
      mblN,
      material: 'wire',
      overstretchSubsteps: 2
    });
    expect(noJitterSnap).toBe(false);
  });

  it('applies equal-and-opposite restoring impulses when an intact cable exceeds 1.012*L0', () => {
    const applyImpulseAtPoint = vi.fn();
    const bridge = {
      ready: true,
      backend: { applyImpulseAtPoint },
      bodyMeta: new Map([
        ['beam', { type: 'dynamic', massKg: 1500 }],
        ['cargo', { type: 'dynamic', massKg: 24500 }]
      ])
    };
    const link = {
      bodyA: 'beam',
      bodyB: 'cargo',
      active: true,
      broken: false,
      restLengthM: 2.0,
      currentDistM: 2.4,
      dirAB: { x: 0, y: -1, z: 0 },
      worldA: { x: 0, y: 10, z: 0 },
      worldB: { x: 0, y: 7.6, z: 0 }
    };

    const applied = applyOverstretchRestoringImpulse({ bridge, link, dt: 1 / 60 });

    expect(applied).toBe(true);
    expect(applyImpulseAtPoint).toHaveBeenCalledTimes(2);
    const impA = applyImpulseAtPoint.mock.calls[0][1];
    const impB = applyImpulseAtPoint.mock.calls[1][1];
    expect(impA.y).toBeLessThan(0); // pulls upper anchor downward
    expect(impB.y).toBeGreaterThan(0); // pulls lower anchor upward
    expect(impA.y + impB.y).toBeCloseTo(0, 6);
  });
});

describe('SlackCatenaryArc — natural floor coil & arc conservation', () => {
  it('forms a floor-resting S-coil heap when unloaded (chord << L0) while conserving rest length', () => {
    const L0 = 4.0;
    const pA = new THREE.Vector3(0, 0.25, 0);
    const pB = new THREE.Vector3(1.2, 0.2, 0);
    const pts = solveArcConservedSlackCurve(pA, pB, L0, {
      segments: 16,
      floorY: 0.04,
      lateralDir: new THREE.Vector3(0, 0, 1)
    });

    const arcLen = computePolylineLength(pts);
    expect(arcLen).toBeGreaterThanOrEqual(L0 * 0.98);
    expect(arcLen).toBeLessThanOrEqual(L0 * 1.02);

    // All interior points stay above floorY (never sink underground)
    for (const p of pts) {
      expect(p.y).toBeGreaterThanOrEqual(0.039);
    }

    // Must spread laterally in a coil/heap rather than collapsing into a straight line
    const maxLatZ = Math.max(...pts.map((p) => Math.abs(p.z)));
    expect(maxLatZ).toBeGreaterThan(0.15);
  });
});

describe('FullResetHealHelper — 100% cable healing & unlock on Reset', () => {
  it('heals broken gear/phy cables, turns off cutMode, and clears failure locks so re-hoisting works', () => {
    const state = {
      cutToolActive: true,
      cutMode: true,
      gear: {
        legs: [{ id: 'leg-0', broken: true }, { id: 'leg-1', broken: false }],
        uppers: [{ id: 'up-0', broken: true }],
        hangers: [{ id: 'h-0', broken: true }],
        extraCables: []
      }
    };
    const phy = {
      cables: [
        {
          id: 'leg-0',
          broken: true,
          _failureProcessed: true,
          break: { reason: 'cut', t: 0.5 },
          _unifiedWhipUpperPts: [new THREE.Vector3()],
          _unifiedWhipLowerPts: [new THREE.Vector3()],
          tensionT: 12
        }
      ],
      freeFall: true,
      beamFreeFall: true,
      _setDownActive: true,
      _trialLiftActive: true,
      breakHold: true,
      damagePct: 45,
      cargoPos: new THREE.Vector3(2.5, 1.2, -1.4),
      cargoQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.6, 0.3, -0.4)),
      beams: [{
        x: new THREE.Vector3(1.1, 6.0, 0.8),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 0, 0.7)),
        v: new THREE.Vector3(1, -2, 0.5),
        w: new THREE.Vector3(0.5, 0.2, -0.3)
      }]
    };

    const hadBroken = healAllBrokenCablesAndResetFlags({ state, phy });

    expect(hadBroken).toBe(true);
    expect(state.cutToolActive).toBe(false);
    expect(state.cutMode).toBe(false);
    expect(state.gear.legs[0].broken).toBe(false);
    expect(state.gear.uppers[0].broken).toBe(false);
    expect(state.gear.hangers[0].broken).toBe(false);
    expect(phy.cables[0].broken).toBe(false);
    expect(phy.cables[0].break).toBeNull();
    expect(phy.cables[0]._failureProcessed).toBe(false);
    expect(phy.freeFall).toBe(false);
    expect(phy.beamFreeFall).toBe(false);
    expect(phy.breakHold).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(phy.damagePct).toBe(0);
    expect(phy.cargoPos.x).toBe(0);
    expect(phy.cargoPos.z).toBe(0);
    expect(phy.cargoQuat.angleTo(new THREE.Quaternion())).toBeLessThan(1e-6);
    expect(phy.beams[0].q.angleTo(new THREE.Quaternion())).toBeLessThan(1e-6);
    expect(phy.beams[0].x.x).toBe(0);
    expect(phy.beams[0].x.z).toBe(0);
  });
});

describe('CompactHudController — HUD details collapse & dock More popover', () => {
  const makeMockEl = (initialClasses = []) => {
    const classes = new Set(initialClasses);
    const attrs = {};
    const listeners = {};
    return {
      style: {},
      textContent: '',
      offsetWidth: 250,
      classList: {
        contains: (c) => classes.has(c),
        toggle: (c, force) => {
          const next = force === undefined ? !classes.has(c) : Boolean(force);
          if (next) classes.add(c); else classes.delete(c);
          return next;
        }
      },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: (k) => attrs[k],
      getBoundingClientRect: () => ({ left: 400, top: 640, width: 64, height: 26 }),
      contains: () => false,
      addEventListener: (t, fn) => { (listeners[t] ||= []).push(fn); },
      removeEventListener: (t, fn) => { listeners[t] = (listeners[t] || []).filter((f) => f !== fn); },
      click: () => (listeners.click || []).forEach((fn) => fn({ stopPropagation() {} }))
    };
  };

  it('toggles HUD details panel and dock More popover cleanly including Escape dismiss', () => {
    const hudBtn = makeMockEl();
    const hudPanel = makeMockEl(['is-collapsed']);
    const moreBtn = makeMockEl();
    const morePopover = makeMockEl();
    const docListeners = {};

    const mockDoc = {
      getElementById: (id) => ({
        'btn-hud-details': hudBtn,
        'hud-details-panel': hudPanel,
        'btn-dock-more': moreBtn,
        'dock-more-popover': morePopover
      })[id] || null,
      addEventListener: (t, fn) => { (docListeners[t] ||= []).push(fn); },
      removeEventListener: (t, fn) => { docListeners[t] = (docListeners[t] || []).filter((f) => f !== fn); }
    };
    const mockWin = { innerWidth: 1280, innerHeight: 720, addEventListener() {}, removeEventListener() {} };

    const ctrl = initCompactHudController(mockDoc, mockWin);
    expect(ctrl.isHudExpanded()).toBe(false);
    expect(hudPanel.classList.contains('is-collapsed')).toBe(true);

    hudBtn.click();
    expect(ctrl.isHudExpanded()).toBe(true);
    expect(hudPanel.classList.contains('is-collapsed')).toBe(false);
    expect(hudBtn.getAttribute('aria-expanded')).toBe('true');

    moreBtn.click();
    expect(ctrl.isMoreOpen()).toBe(true);
    expect(morePopover.classList.contains('is-open')).toBe(true);

    // Escape closes More popover
    (docListeners.keydown || []).forEach((fn) => fn({ key: 'Escape' }));
    expect(ctrl.isMoreOpen()).toBe(false);
    expect(morePopover.classList.contains('is-open')).toBe(false);

    ctrl.destroy();
  });
});
