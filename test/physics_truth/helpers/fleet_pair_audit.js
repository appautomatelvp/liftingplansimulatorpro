// @purpose: Lõi Fleet-Pair Static Audit (headless, bước cố định 1/60 s): liệt kê mọi cặp đầu kéo × rơ-moóc hợp lệ theo 4 cổng ISO-Datum SSOT, gắn hàng đại diện, dựng collider đúng đường production, đặt yên + giảm xóc 3-DOF & đo xuyên mọi cặp thân rắn
import { TRANSPORT_TRAILERS, listCompatibleTractorsForTrailer } from '../../../src/core/TransportFleetCatalog.js';
import { computeCoupledRigTransform, isTrailerCompatibleWithCargo } from '../../../src/core/TractorTrailerCoupler.js';
import { resolveTrailerCargoSeatY } from '../../../src/core/TwistlockAlignmentSolver.js';
import { createTransportMultibodyController } from '../../../src/rigging/TransportMultibodyPhysics.js';
import { buildIsoCargoExtraColliders } from '../../../src/core/ProductionColliderBuilder.js';
import {
  createTrailerSuspensionState,
  setTrailerSuspensionLoad,
  stepTrailerSuspension,
  resolveCoupledSuspensionPose
} from '../../../src/core/TrailerSuspensionPhysics.js';
import { FIXED_DT, createHeadlessBridge, makeInterlock, computeCompoundPairMaxPenMm, getIsoContainerContract, getTransportContract } from './truth_harness.js';

export const FLEET_PEN_LIMIT_MM = 12.0;      // cùng ngưỡng AAA-U1 / L3 (KHÔNG nới)
export const FLEET_DRIFT_LIMIT_MM = 20.0;    // trôi tối đa của thân rắn khi đứng yên (sau 1 s ổn định ban đầu)

export const FLEET_CARGO_REPS = Object.freeze({
  '22G1': { isoCode: '22G1', cargoType: 'iso20', L: 6.058, W: 2.438, H: 2.591, massKg: 20000 },
  '42G1': { isoCode: '42G1', cargoType: 'iso40', L: 12.192, W: 2.438, H: 2.591, massKg: 26000 },
  '45G1': { isoCode: '45G1', cargoType: 'iso40', L: 13.716, W: 2.438, H: 2.896, massKg: 28000 },
  '22T6': { isoCode: '22T6', cargoType: 'tank20', L: 6.058, W: 2.438, H: 2.591, massKg: 24000 },
  '42P3': { isoCode: '42P3', cargoType: 'flatrack', shape: 'flatrack', L: 12.192, W: 2.438, H: 2.591, massKg: 5200 }
});

/** Liệt kê toàn bộ các cặp Đầu kéo × Rơ-moóc vượt 4/4 cổng production (listCompatibleTractorsForTrailer). */
export function enumerateFleetPairs() {
  const out = [];
  for (const trailer of TRANSPORT_TRAILERS) {
    for (const tractor of listCompatibleTractorsForTrailer(trailer)) out.push({ trailer, tractor });
  }
  return out;
}

export function representativeCargoCodes(trailer) {
  if (!(Number(trailer?.twCount) >= 4)) return [null];
  const codes = Object.keys(FLEET_CARGO_REPS).filter((c) => isTrailerCompatibleWithCargo(trailer, FLEET_CARGO_REPS[c].L, { isIsoContainer: true, isoCode: c }));
  return codes.length ? codes : [null];
}

/** Hộp hình học GLB đã nướng (contract) đặt đúng tư thế mesh runtime (không nhân đúp scale khi contract đã bake scaleApplied=true). */
export function contractBoxesWorld(contract, { rigX = 0, rigZ = 0, dirX = -1, localZ = 0, localX = 0, scale = 1, dy = 0 }) {
  const effScale = contract?.scaleApplied ? 1.0 : scale;
  return (contract?.colliderParts || []).map((p) => ({
    name: p.partId,
    role: p.role,
    movable: Boolean(p.movable),
    localZInTrailer: effScale * p.center[0],
    cx: rigX + dirX * (localZ + effScale * p.center[0]),
    cy: dy + effScale * p.center[1],
    cz: rigZ - dirX * (localX + effScale * p.center[2]),
    hx: effScale * p.halfExtents[0],
    hy: effScale * p.halfExtents[1],
    hz: effScale * p.halfExtents[2]
  }));
}

export function aabbPenMm(a, b) {
  const ox = Math.min(a.cx + a.hx, b.cx + b.hx) - Math.max(a.cx - a.hx, b.cx - b.hx);
  const oy = Math.min(a.cy + a.hy, b.cy + b.hy) - Math.max(a.cy - a.hy, b.cy - b.hy);
  const oz = Math.min(a.cz + a.hz, b.cz + b.hz) - Math.max(a.cz - a.hz, b.cz - b.hz);
  return ox > 0 && oy > 0 && oz > 0 ? +(Math.min(ox, oy, oz) * 1000).toFixed(1) : 0;
}

function worstPair(listA, listB) {
  let best = { penMm: 0, a: '', b: '' };
  for (const a of listA) for (const b of listB) { const p = aabbPenMm(a, b); if (p > best.penMm) best = { penMm: p, a: a.name, b: b.name }; }
  return best;
}

const finitePos = (tf) => tf && Number.isFinite(tf.position.x) && Number.isFinite(tf.position.y) && Number.isFinite(tf.position.z);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export async function runFleetPairScenario({ trailer, tractor, cargoCode, settleFrames = 600, suspensionSec = 3 }) {
  const rep = cargoCode ? FLEET_CARGO_REPS[cargoCode] : null;
  const id = `${tractor.id}×${trailer.id}${rep ? `+${cargoCode}` : ''}`;
  const defects = [];
  const transform = computeCoupledRigTransform({ trailer, tractor, cargoL: rep?.L || Math.min(12.192, (trailer.dimsM?.L || 12.2) * 0.8), worldCenterX: 0, worldCenterZ: 0 });
  const rig = { rigId: 'A', role: 'source', trailer, tractor, adapter: transform.adapter || null, transform };
  const layout = { mode: 'trailer_to_ground', rigs: [rig], supportYAtOrigin: resolveTrailerCargoSeatY(trailer, transform.deckY), dropTarget: { x: 0, y: 0, z: 6 } };
  const tf = rig.transform, dirX = Math.sin(tf.rigYawRad ?? -Math.PI / 2) >= 0 ? 1 : -1;
  const seatY = Number(layout.supportYAtOrigin) || tf.deckY;
  const bridge = await createHeadlessBridge();
  const colliderPen = { cargo_trailer: 0, cargo_tractor: 0, trailer_tractor: 0 };
  let driftMm = 0;
  try {
    if (rep) {
      bridge.buildRiggingChain({ hookPos: { x: 0, y: seatY + rep.H + 9, z: 0 }, cargo: { cargoType: rep.cargoType, shape: rep.shape, L: rep.L, W: rep.W, H: rep.H, massKg: rep.massKg, pos: { x: 0, y: seatY + rep.H * 0.5 + 0.003, z: 0 } }, floorY: 0 });
      const meta = bridge.bodyMeta.get('cargo');
      for (const c of buildIsoCargoExtraColliders({ contract: getIsoContainerContract(rep.isoCode), L: rep.L, W: rep.W, H: rep.H })) { bridge.backend.addCollider('cargo', c); meta?.colliders?.push(c); }
    }
    const interlock = makeInterlock(layout, 'trailer_to_ground', rep ? ['FL', 'FR', 'RL', 'RR'] : []);
    const state = { L: rep?.L || 12.192, W: 2.438, H: rep?.H || 2.591, weight: (rep?.massKg || 0) / 1000, cargoType: rep?.cargoType || 'none', isoCode: rep?.isoCode || '', transportMode: 'trailer_to_ground' };
    const transport = createTransportMultibodyController(null);
    transport.mountIntoBridge(bridge, state, layout, interlock);
    const bodies = ['cargo', 'trailer_A', 'tractor_A'].filter((b) => bridge.bodyIds.has(b));
    const cols = Object.fromEntries(bodies.map((b) => [b, bridge.bodyMeta.get(b)?.colliders || []]));
    let ref = null;
    for (let f = 0; f < settleFrames; f++) {
      bridge.stepFrame(FIXED_DT);
      transport.stepAndSync({ bridge, state, phy: {}, dt: FIXED_DT, interlockOverride: interlock });
      if (f % 10 !== 9 && f !== settleFrames - 1) continue;
      const tfs = Object.fromEntries(bodies.map((b) => [b, bridge.getTransform(b)]));
      if (bodies.some((b) => !finitePos(tfs[b]))) { defects.push(`NaN_f${f}`); break; }
      if (f >= 59 && !ref) ref = Object.fromEntries(bodies.map((b) => [b, { ...tfs[b].position }]));
      if (ref) for (const b of bodies) driftMm = Math.max(driftMm, dist(ref[b], tfs[b].position) * 1000);
      const pen = (a, b) => (tfs[a] && tfs[b] ? computeCompoundPairMaxPenMm(cols[a], tfs[a], cols[b], tfs[b]) : 0);
      colliderPen.cargo_trailer = Math.max(colliderPen.cargo_trailer, pen('cargo', 'trailer_A'));
      colliderPen.cargo_tractor = Math.max(colliderPen.cargo_tractor, pen('cargo', 'tractor_A'));
      colliderPen.trailer_tractor = Math.max(colliderPen.trailer_tractor, pen('trailer_A', 'tractor_A'));
    }
  } finally { bridge.dispose(); }

  const scale = Number(tf.tractorUniformScale) || 1;
  const trBoxes = contractBoxesWorld(getTransportContract('trailer', trailer.id), { dirX, localZ: tf.trailerLocal?.[2] || 0 });
  const tcBoxes = contractBoxesWorld(getTransportContract('tractor', tractor.id), { dirX, localZ: tf.tractorLocal?.[2] || 0, localX: tf.tractorLocal?.[0] || 0, scale });
  const cgBox = rep ? [{ name: `container_${cargoCode}`, role: 'cargo', localZInTrailer: -(tf.trailerLocal?.[2] || 0), cx: 0, cy: seatY + rep.H * 0.5, cz: 0, hx: rep.L * 0.5, hy: rep.H * 0.5, hz: rep.W * 0.5 }] : [];
  const meshPen = { cargo_tractor: worstPair(cgBox, tcBoxes), trailer_tractor: worstPair(trBoxes, tcBoxes), suspension_trailer_tractor: { penMm: 0 }, suspension_cargo_tractor: { penMm: 0 } };
  const susp = createTrailerSuspensionState({ initialLoadT: 0, trailerLengthM: trailer.dimsM?.L || 12.2, trailerWidthM: trailer.dimsM?.W || 2.438 });
  setTrailerSuspensionLoad(susp, (rep?.massKg || 0) / 1000, { impactVyMps: rep ? 0.35 : 0 });
  const kpZ = Number(trailer?.kp?.[2]) || 5.0;
  const lgZ = Number.isFinite(trailer?.landingGearFrontZ) ? trailer.landingGearFrontZ : (kpZ - 1.8);
  const rearOverlapZ = Math.max(1.2, lgZ + 0.05);
  const rubGapM = Number.isFinite(tf.couplingCheck?.deckRubClearanceM) ? tf.couplingCheck.deckRubClearanceM : 0.015;
  const maxFrontDropM = Math.min(0.012, Math.max(0, rubGapM - 0.002));
  for (let i = 0; i < Math.round(suspensionSec / FIXED_DT); i++) {
    const s = stepTrailerSuspension(susp, FIXED_DT);
    if (![s.offsetY, s.pitchRad, s.rollRad].every(Number.isFinite)) { defects.push('NaN_suspension'); break; }
    const pose = resolveCoupledSuspensionPose(s, { maxFrontDropM, frontLeverZM: rearOverlapZ, maxSprungExtentZ: (trailer.dimsM?.L || 12.2) * 0.5 });
    const lift = (b) => {
      if (b.role === 'wheels') return b;
      const zCheck = Math.min(b.localZInTrailer ?? 0, (b.localZInTrailer ?? 0) - b.hx);
      const rawDy = pose.clampedY - Math.sin(pose.effPitch) * zCheck;
      const dy = zCheck >= lgZ ? Math.max(-maxFrontDropM, rawDy) : rawDy;
      return { ...b, cy: b.cy + dy };
    };
    const trS = trBoxes.map(lift), cgS = cgBox.map(lift);
    const a = worstPair(trS, tcBoxes), c = worstPair(cgS, tcBoxes);
    if (a.penMm > meshPen.suspension_trailer_tractor.penMm) meshPen.suspension_trailer_tractor = a;
    if (c.penMm > meshPen.suspension_cargo_tractor.penMm) meshPen.suspension_cargo_tractor = c;
  }
  for (const [k, v] of Object.entries(colliderPen)) if (v > FLEET_PEN_LIMIT_MM) defects.push(`collider_${k}=${v}mm`);
  for (const [k, v] of Object.entries(meshPen)) if (v.penMm > FLEET_PEN_LIMIT_MM) defects.push(`mesh_${k}=${v.penMm}mm(${v.a}×${v.b})`);
  if (driftMm > FLEET_DRIFT_LIMIT_MM) defects.push(`drift=${driftMm.toFixed(1)}mm`);
  return { id, cargo: cargoCode, ok: defects.length === 0, defects, colliderPen, meshPen, driftMm: +driftMm.toFixed(1), tractorScale: scale };
}
