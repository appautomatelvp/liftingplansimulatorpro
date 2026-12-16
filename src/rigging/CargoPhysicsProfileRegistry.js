// @purpose: Hồ sơ hình học & va chạm chuẩn cho toàn bộ 16+ loại hàng (chiều cao thực trueTopY gồm cổ bồn/sứ/radar/OOG, vị trí đà kê dunnage đúng trục chịu lực & danh sách khối collider ghép)
import { resolveIsoSpecFromState } from '../core/IsoContainerCatalog.js';

const CYLINDER_CARGOS = new Set(['vessel', 'pressure_vessel', 'pipe', 'steel_pipe']);
const DECK_OOG_CARGOS = new Set([
  'flatrack', 'flatrack20', 'flatrack40hc', 'flatrack45hc',
  'flatrack20fixed', 'flatrack40fixed', 'platform', 'platform20'
]);
const OPENTOP_CARGOS = new Set(['opentop', 'opentop40', 'opentop40hc', 'halfheight']);
const HARDTOP_CARGOS = new Set(['hardtop20', 'hardtop40', 'hardtop40hc']);
const TANK_CARGOS = new Set(['isotank', 'isotankgas', 'isotank40']);

/**
 * Computes exact local-space vertical and horizontal bounds including all protruding parts
 * (vessel nozzles, transformer HV bushings & radiators, boat radar mast, nacelle cooler,
 * excavator cab/boom, and OOG crates on flatrack/platform/opentop).
 */
export function computeCargoTrueBounds(cargoType, state = {}) {
  const t = String(cargoType || state.cargoType || 'container').toLowerCase();
  const L = Math.max(0.5, Number(state.L) || 6.0);
  const W = Math.max(0.5, Number(state.W) || 2.4);
  const H = Math.max(0.4, Number(state.H) || 2.5);
  const halfL = L * 0.5, halfW = W * 0.5, halfH = H * 0.5;
  let topY = halfH;
  let maxHalfX = halfL;
  let maxHalfZ = halfW;
  let shapeKind = 'box';

  if (t === 'vessel' || t === 'pressure_vessel') {
    const r = Math.min(W, H) * 0.42;
    const cy = H * 0.06;
    topY = Math.max(halfH, cy + r + 0.37); // Includes top nozzle neck + flange (+0.36m)
    shapeKind = 'cylinder';
  } else if (t === 'pipe' || t === 'steel_pipe') {
    const r = Math.max(0.28, Math.min(W, H) * 0.39);
    const cradleH = Math.max(0.16, H - r * 2);
    const cy = -halfH + cradleH + r;
    topY = Math.max(halfH, cy + r + 0.14); // Welded lifting ribs, NO phantom nozzles
    shapeKind = 'cylinder';
  } else if (t === 'transformer') {
    const tankH = H * 0.62;
    const tankTopY = -halfH + H * 0.12 + tankH;
    topY = Math.max(halfH, tankTopY + 1.15); // 3 HV porcelain bushings + terminal rods
    maxHalfZ = Math.max(halfW, W * 0.33 + 0.36); // Radiator fin banks
    shapeKind = 'compound';
  } else if (t === 'boat') {
    topY = Math.max(halfH, H * 0.65 + 0.04); // Wheelhouse radar arch + GPS mast
    maxHalfX = Math.max(halfL, L * 0.46 + 0.20); // Twin outboard engines
    shapeKind = 'compound';
  } else if (t === 'wind_nacelle') {
    topY = Math.max(halfH, H * 0.52 + 0.06); // Top blue cooling radiator unit
    shapeKind = 'compound';
  } else if (t === 'excavator') {
    const cabTop = H * 0.44;
    const boomTop = H * 0.18 + Math.sin(0.32) * (L * 0.26) + 0.18;
    topY = Math.max(halfH, cabTop, boomTop);
    shapeKind = 'compound';
  } else if (DECK_OOG_CARGOS.has(t)) {
    const hasOog = state.oogHasCargo !== false;
    if (hasOog) {
      const isoSpec = resolveIsoSpecFromState(state);
      const isPlat = t === 'platform' || t === 'platform20' || isoSpec?.category === 'platform';
      const deckAbs = Number.isFinite(state.measuredDeckTopY)
        ? state.measuredDeckTopY
        : (isoSpec?.deckTopY ?? (isPlat ? (H - 0.01) : Math.min(0.612, H * 0.24)));
      const deckTop = -halfH + Math.min(H - 0.01, deckAbs);
      const oogH = Number(state.oogCargoH) > 0.1 ? Number(state.oogCargoH) : (isPlat ? 1.46 : Math.max(H * 0.92, 1.8));
      const oogW = Number(state.oogCargoW) > 0.1 ? Number(state.oogCargoW) : W;
      const oogL = Number(state.oogCargoL) > 0.1 ? Number(state.oogCargoL) : (L * 0.78);
      topY = Math.max(halfH, deckTop + oogH + 0.04);
      maxHalfX = Math.max(halfL, oogL * 0.5);
      maxHalfZ = Math.max(halfW, oogW * 0.5);
    }
    shapeKind = 'compound';
  } else if (OPENTOP_CARGOS.has(t) || (HARDTOP_CARGOS.has(t) && state.isoVariant === 'openRoof')) {
    const hasOog = state.oogHasCargo !== false;
    if (hasOog) {
      const isoSpec = resolveIsoSpecFromState(state);
      const deckAbs = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : (isoSpec?.deckTopY || 0.165);
      const oogH = Number(state.oogCargoH) > 0.1 ? Number(state.oogCargoH) : H;
      const tarpPad = (!HARDTOP_CARGOS.has(t) && state.oogTarp !== false) ? 0.08 : 0;
      topY = Math.max(halfH, -halfH + deckAbs + oogH + tarpPad);
    }
    shapeKind = 'compound';
  } else if (t === 'car') {
    topY = halfH; // Strictly bounded within [±L/2, ±H/2, ±W/2] matching bus.obj & solid box collider
    maxHalfZ = halfW;
  } else if (TANK_CARGOS.has(t)) {
    shapeKind = 'box'; // Rectangular ISO tank frame — NEVER rolls as cylinder
  }

  return {
    cargoType: t, L, W, H, halfL, halfW, halfH,
    topY, bottomY: -halfH, maxHalfX, maxHalfZ,
    overHeightAboveBox: Math.max(0, topY - halfH),
    shapeKind,
    isCylinder: CYLINDER_CARGOS.has(t),
    hasAntiRollSaddles: t === 'vessel' || t === 'pressure_vessel' || t === 'pipe' || t === 'steel_pipe'
  };
}

/**
 * Returns local-X coordinates for dunnage sleeper beams aligned directly under each cargo's
 * real load-bearing footprints (tracks, wheel axles, vessel saddles, boat cradle, ISO corners).
 */
export function getCargoDunnageXPositions(cargoType, L = 6.0, beamCount = 2) {
  const t = String(cargoType || 'container').toLowerCase();
  const n = Math.max(2, Math.min(4, beamCount | 0));
  const lerpSpan = (xMin, xMax) => {
    const out = [];
    for (let i = 0; i < n; i++) out.push(xMin + (xMax - xMin) * (i / (n - 1)));
    return out;
  };
  if (t === 'excavator') return lerpSpan(-L * 0.34, L * 0.20); // Strictly under crawler tracks, never under suspended bucket
  if (t === 'car') return lerpSpan(-L * 0.30, L * 0.31);       // Directly under front & rear wheel axles
  if (t === 'vessel' || t === 'pressure_vessel') return lerpSpan(-L * 0.32, L * 0.32); // Under welded steel saddles
  if (t === 'pipe' || t === 'steel_pipe') return lerpSpan(-L * 0.26, L * 0.26);        // Under pipe cradles
  if (t === 'boat') return lerpSpan(-L * 0.28, L * 0.22);      // Under hull support cradle
  if (t === 'wind_nacelle') return lerpSpan(-L * 0.34, L * 0.28); // Under base skid
  return lerpSpan(-L * 0.39, L * 0.39);
}

/**
 * Builds accurate local-space compound sub-colliders for any of the 16+ cargo types.
 * Shared by Rapier3D Compound Colliders, Cable Wrapping, and Broken Cable CCD (100% DRY).
 */
export function buildCargoCompoundSubParts(cargoType, state = {}) {
  const b = computeCargoTrueBounds(cargoType, state);
  const { cargoType: t, L, W, H, halfL, halfW, halfH } = b;

  if (t === 'vessel' || t === 'pressure_vessel') {
    const r = Math.min(W, H) * 0.42;
    const cylLen = Math.max(1.2, L - r * 1.5);
    const cy = H * 0.06;
    const parts = [
      { kind: 'cylinder', cx: 0, cy, cz: 0, hx: halfL, hy: r, hz: r, radius: r, halfLen: cylLen * 0.5 },
      // Top nozzle crown block covering all 3 top nozzles so beams/slings clear them cleanly
      { kind: 'box', cx: 0, cy: cy + r + 0.18, cz: 0, hx: cylLen * 0.32, hy: 0.19, hz: 0.32 }
    ];
    [-0.32, 0.32].forEach((xf) => {
      const sadH = (cy + halfH) * 0.65;
      parts.push({ kind: 'box', cx: xf * L, cy: -halfH + sadH * 0.5, cz: 0, hx: 0.24, hy: sadH * 0.5, hz: W * 0.46 });
    });
    return parts;
  }

  if (t === 'pipe' || t === 'steel_pipe') {
    const r = Math.max(0.28, Math.min(W, H) * 0.39);
    const cradleH = Math.max(0.16, H - r * 2);
    const cy = -halfH + cradleH + r;
    return [
      { kind: 'cylinder', cx: 0, cy, cz: 0, hx: halfL, hy: r, hz: r, radius: r, halfLen: halfL }
    ];
  }

  if (t === 'transformer') {
    const skidH = H * 0.12, tankH = H * 0.62, tankL = L * 0.62, tankW = W * 0.66;
    const tankX = L * 0.08, tankY = -halfH + skidH + tankH * 0.5;
    const tankTop = tankY + tankH * 0.5;
    return [
      { kind: 'box', cx: 0, cy: -halfH + skidH * 0.5, cz: 0, hx: halfL, hy: skidH * 0.5, hz: halfW },
      { kind: 'box', cx: tankX, cy: tankY, cz: 0, hx: tankL * 0.5, hy: tankH * 0.5, hz: tankW * 0.5 + 0.34 },
      { kind: 'box', cx: -L * 0.34, cy: tankY - tankH * 0.08, cz: 0, hx: L * 0.11, hy: tankH * 0.41, hz: tankW * 0.39 },
      // Envelope protecting 3 HV porcelain bushings + conservator tank
      { kind: 'box', cx: L * 0.08, cy: tankTop + 0.56, cz: 0, hx: L * 0.32, hy: 0.58, hz: W * 0.36 }
    ];
  }

  if (t === 'boat') {
    return [
      { kind: 'box', cx: 0, cy: -halfH * 0.32, cz: 0, hx: halfL, hy: halfH * 0.68, hz: halfW },
      // Wheelhouse cabin + radar arch + GPS mast envelope
      { kind: 'box', cx: -L * 0.06, cy: H * 0.32, cz: 0, hx: L * 0.24, hy: H * 0.33, hz: W * 0.36 }
    ];
  }

  if (t === 'excavator') {
    return [
      { kind: 'box', cx: -L * 0.06, cy: -halfH + H * 0.12, cz: 0, hx: L * 0.34, hy: H * 0.12, hz: halfW },
      { kind: 'box', cx: -L * 0.12, cy: -H * 0.08, cz: 0, hx: L * 0.27, hy: H * 0.19, hz: W * 0.42 },
      { kind: 'box', cx: -L * 0.02, cy: H * 0.22, cz: W * 0.22, hx: L * 0.13, hy: H * 0.22, hz: W * 0.18 },
      { kind: 'box', cx: L * 0.18, cy: H * 0.16, cz: -W * 0.05, hx: L * 0.26, hy: 0.22, hz: 0.26 }
    ];
  }

  if (t === 'wind_nacelle') {
    return [
      { kind: 'box', cx: -L * 0.08, cy: 0, cz: 0, hx: L * 0.35, hy: H * 0.38, hz: W * 0.44 },
      { kind: 'box', cx: -L * 0.22, cy: H * 0.42, cz: 0, hx: L * 0.15, hy: H * 0.11, hz: W * 0.38 },
      { kind: 'box', cx: L * 0.34, cy: 0, cz: 0, hx: L * 0.16, hy: H * 0.36, hz: H * 0.36 }
    ];
  }

  if (DECK_OOG_CARGOS.has(t)) {
    const isPlat = t === 'platform' || t === 'platform20';
    const deckH = isPlat ? H : Math.min(0.60, H * 0.205);
    const parts = [{ kind: 'box', cx: 0, cy: isPlat ? 0 : (-halfH + deckH * 0.5), cz: 0, hx: halfL, hy: deckH * 0.5, hz: halfW }];
    if (!isPlat) {
      const wallT = 0.28;
      parts.push({ kind: 'box', cx: -halfL + wallT * 0.5, cy: 0, cz: 0, hx: wallT * 0.5, hy: halfH, hz: halfW });
      parts.push({ kind: 'box', cx: halfL - wallT * 0.5, cy: 0, cz: 0, hx: wallT * 0.5, hy: halfH, hz: halfW });
    }
    if (state.oogHasCargo !== false) {
      const deckTop = isPlat ? halfH : (-halfH + deckH);
      const oogH = Number(state.oogCargoH) > 0.1 ? Number(state.oogCargoH) : (isPlat ? 1.46 : Math.max(H * 0.92, 1.8));
      const oogW = Number(state.oogCargoW) > 0.1 ? Number(state.oogCargoW) : W;
      const oogL = Number(state.oogCargoL) > 0.1 ? Number(state.oogCargoL) : (L * 0.78);
      parts.push({ kind: 'box', cx: 0, cy: deckTop + oogH * 0.5, cz: 0, hx: oogL * 0.5, hy: oogH * 0.5, hz: oogW * 0.5 });
    }
    return parts;
  }

  return [{ kind: 'box', cx: 0, cy: (b.topY - halfH) * 0.5, cz: 0, hx: halfL, hy: (b.topY + halfH) * 0.5, hz: halfW }];
}

/** Keeps ground-seated pipe cradles anchored on the quay when the pipe lifts off. */
export function syncStayOnGroundCradles(THREE, activeCargoVisual, cargoRootGroup, phy, state, groundY = 0) {
  if (!activeCargoVisual || !cargoRootGroup || !phy?.cargoPos || !phy?.cargoQuat) return;
  const cradle = activeCargoVisual.userData?._groundCradleGroup || activeCargoVisual.getObjectByName?.('PipeGroundCradles');
  if (!cradle) return;
  activeCargoVisual.userData._groundCradleGroup = cradle;
  const isTransport = Boolean(state?.transportMode && state.transportMode !== 'none');
  const dunnageH = Number(state?.dunnageH || state?.jobsite?.dunnageH) || 0.15;
  const seatY = isTransport
    ? Math.max(groundY, Number(state?.transportSupportY) || 0, Number(phy?._v80SupportY) || 0)
    : Math.max(groundY, Number(phy?._v80SupportY) || 0, 0.004 + dunnageH + 0.004);
  const restY = seatY + (Number(state?.H) || 2.2) * 0.5;
  const invQ = phy.cargoQuat.clone().invert();
  const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ((Number(state?.cargoYawDeg) || 0) * Math.PI) / 180);
  const targetW = new THREE.Vector3(0, restY, 0);
  cradle.position.copy(targetW.sub(phy.cargoPos).applyQuaternion(invQ));
  cradle.quaternion.copy(invQ).multiply(yawQ);
}

