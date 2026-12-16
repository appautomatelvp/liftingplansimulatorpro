// @purpose: Hệ thống phá hủy & va đập chuẩn Unreal/BeamNG: tính Hư Hại % theo động năng rơi 0.5*m*v^2, tia lửa kim loại & bụi bê tông InstancedMesh zero-GC, đứt dây chằng OOG trực quan
import { getOrCreateImpactVfxPool } from '../graphics/vfx/InstancedImpactSmokeAndSparksPool.js';

/**
 * Pure Newtonian impact damage calculator [0..100%]:
 * Converts drop kinetic energy Ek = 0.5*m*v^2 (kJ) + detached fragile parts + crushed dunnage/straps
 * into an honest structural damage percentage for `#hud-damage`.
 */
export function computeKineticImpactDamagePct({
  massKg = 10000,
  impactSpeedMps = 0,
  brokenPartsCount = 0,
  crushedPartsCount = 0,
  dunnageCrushed = false,
  strapsBroken = false
} = {}) {
  const m = Math.max(100, Number(massKg) || 10000);
  const v = Math.max(0, Number(impactSpeedMps) || 0);
  let impactDmg = 0;
  if (v >= 1.1) {
    const ekKj = (0.5 * m * v * v) / 1000;
    impactDmg = Math.min(88, Math.round(Math.sqrt(ekKj) * 3.6));
  }
  const partDmg = Math.min(60, (Number(brokenPartsCount) || 0) * 14 + (Number(crushedPartsCount) || 0) * 8);
  const envDmg = (dunnageCrushed ? 8 : 0) + (strapsBroken ? 10 : 0);
  return Math.max(0, Math.min(100, impactDmg + partDmg + envDmg));
}

/**
 * Hides or restores intact orange OOG lashing strap meshes on a Flat Rack visual when
 * Coulomb sliding/impact snaps the lashing joint, so the wooden crate visibly breaks free!
 */
export function syncOogBrokenStrapsVisual(activeCargoVisual, strapsBroken = false) {
  if (!activeCargoVisual?.traverse) return 0;
  let toggled = 0;
  activeCargoVisual.traverse((obj) => {
    if (!obj || obj === activeCargoVisual) return;
    const nm = String(obj.name || '').toLowerCase();
    const isStrap = nm.includes('lash') || nm.includes('strap') || obj.userData?.isLashingStrap;
    if (!isStrap) return;
    if (strapsBroken) {
      if (obj.visible) {
        obj.userData._wasVisibleBeforeSnap = true;
        obj.visible = false;
        toggled++;
      }
    } else if (obj.userData._wasVisibleBeforeSnap) {
      obj.visible = true;
      delete obj.userData._wasVisibleBeforeSnap;
      toggled++;
    }
  });
  return toggled;
}

/**
 * Zero-GC pooled InstancedMesh particle system for metallic collision sparks & concrete impact dust.
 * Sleeps automatically (visible = false, 0 GPU cost) once all bursts settle.
 */
export function createImpactParticleBurstFX(scene) {
  const pool = getOrCreateImpactVfxPool(scene);
  if (!pool) return { triggerImpactBurst() {}, step() { return false; }, reset() {}, dispose() {} };
  const triggerImpactBurst = ({ origin = { x: 0, y: 0.2, z: 0 }, intensity = 1, emitSparks = true, emitDust = true } = {}) => {
    const scale = Math.max(0.3, Math.min(2.5, Number(intensity) || 1));
    if (emitSparks) pool.emitSparkBurst({ origin, count: Math.round(28 * scale), speedScale: scale });
    if (emitDust) pool.emitDustPlume({ origin, radiusM: 1.2 * scale, massKg: 15000 * scale, impactSpeedMps: 3.5 * scale, count: Math.round(24 * scale) });
  };
  return {
    triggerImpactBurst,
    step: (dt = 1 / 60, floorY = 0) => pool.step(dt, null, floorY),
    reset: () => pool.reset(),
    dispose: () => pool.dispose()
  };
}
