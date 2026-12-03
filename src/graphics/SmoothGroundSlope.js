// @purpose: Cập nhật góc nghiêng nền dốc mượt 60 FPS trực tiếp bằng transform (Zero-Rebuild, không tạo lại geometry và không spam DOM event)

/**
 * Smoothly tilts the jobsite dunnage pad + seated cargo pose at 60 FPS without rebuilding
 * any Three.js geometry or triggering heavy slider DOM event chains.
 *
 * @param {number} angleDeg Continuous float slope angle in degrees (clamped to [-15, 15]).
 * @param {object} [opts]
 * @param {object} [opts.dunnageGroup] Three.js Group containing `DunnageSiteAssembly`
 * @param {object} [opts.state] Live simulation state (`groundSlopeDeg`, `poseLock`)
 * @param {Function} [opts.applyLockedPose] Seats grounded cargo cleanly on the tilted dunnage profile
 * @param {boolean} [opts.syncUi=false] If true, updates slider value & text ONCE (no dispatchEvent)
 * @returns {{ applied: boolean, angleDeg: number, slopeRad: number, slopeLiftY: number, rebuiltGeometry: false }}
 */
export function setGroundSlopeVisualSmooth(angleDeg, opts = {}) {
  const { dunnageGroup = null, state = null, applyLockedPose = null, syncUi = false } = opts;
  const rawDeg = Number.isFinite(Number(angleDeg)) ? Number(angleDeg) : 0;
  const safeDeg = Math.max(-15, Math.min(15, rawDeg));
  const slopeRad = (safeDeg * Math.PI) / 180;

  if (state) state.groundSlopeDeg = safeDeg;

  let slopeLiftY = 0;
  let applied = false;

  if (dunnageGroup) {
    const children = Array.isArray(dunnageGroup.children) ? dunnageGroup.children : [];
    let siteContainer = null;
    for (let i = 0; i < children.length; i++) {
      if (children[i]?.name === 'DunnageSiteAssembly') {
        siteContainer = children[i];
        break;
      }
    }

    const profile = dunnageGroup.userData?.siteProfile || null;
    const padHalfL = Number(profile?.padHalfL) || Math.max(((Number(state?.L) || 6) + 3.2) * 0.5, 3.2);
    const padH = dunnageGroup.userData?.lastSiteConfig?.groundId === 'soil' ? 0.08 : 0.045;
    slopeLiftY = Math.abs(slopeRad) > 1e-4 ? (Math.sin(Math.abs(slopeRad)) * padHalfL + padH * 0.5) : 0;

    if (siteContainer) {
      siteContainer.rotation.z = -slopeRad;
      siteContainer.position.y = slopeLiftY;
      applied = true;
    }

    // Hide any stale static ramp wedge built at a different discrete angle so it never z-fights
    const builtDeg = Number(dunnageGroup.userData?.lastSiteConfig?.slopeDeg) || 0;
    const hideStaleWedge = Math.abs(safeDeg - builtDeg) > 0.08 || Math.abs(safeDeg) <= 0.05;
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (ch && ch !== siteContainer && ch.isMesh) {
        ch.visible = !hideStaleWedge;
      }
    }

    if (profile) {
      profile.slopeRad = slopeRad;
      profile.slopeLiftY = slopeLiftY;
    }
  }

  if (state?.poseLock && typeof applyLockedPose === 'function') {
    applyLockedPose();
  }

  if (typeof window !== 'undefined' && typeof window.updateCargoGroundAngleIndicator3D === 'function') {
    window.updateCargoGroundAngleIndicator3D();
  }
  if (syncUi && typeof document !== 'undefined') {
    const rngSlope = document.getElementById('rng-ground-slope');
    if (rngSlope) rngSlope.value = String(Math.round(safeDeg * 10) / 10);
    const valSlope = document.getElementById('val-ground-slope');
    if (valSlope) valSlope.textContent = `${safeDeg.toFixed(1)}°`;
  }

  return { applied, angleDeg: safeDeg, slopeRad, slopeLiftY, rebuiltGeometry: false };
}
