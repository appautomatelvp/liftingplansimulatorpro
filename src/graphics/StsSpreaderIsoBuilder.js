// @purpose: Adapter tương thích ngược createIsoStsSpreader() gọi trực tiếp vào StsSuiteAssembler 1:1 (đủ 6 dòng thiết bị từ STS.html, dọn sạch VRAM)
import { STS_ISO, computeStsBoundsMetrics } from '../core/StsSpreaderIsoSpecs.js';
import { createStsFleetSuite } from './sts/StsSuiteAssembler.js';

function normalizeFlippersArg(val, fallback = 180) {
  if (typeof val === 'boolean') return val ? 0 : 180;
  if (typeof val === 'number') return Math.max(0, Math.min(180, val));
  if (val && typeof val === 'object') {
    const out = {};
    ['FL', 'FR', 'RL', 'RR'].forEach((k) => {
      const v = val[k];
      out[k] = typeof v === 'boolean' ? (v ? 0 : 180) : (Number.isFinite(v) ? Math.max(0, Math.min(180, v)) : fallback);
    });
    return out;
  }
  return fallback;
}

export function createIsoStsSpreader(initialConfig = {}) {
  const fleet = initialConfig.fleet || (initialConfig.hasTwinLift === false ? 'single_sts' : 'twin_sts');
  const suite = createStsFleetSuite({
    fleet,
    mode: initialConfig.mode ?? initialConfig.sizeFt ?? '40ft',
    twinGap: initialConfig.twinGap ?? 0.400,
    tandemGap: initialConfig.tandemGap ?? 0.400,
    flippers: normalizeFlippersArg(initialConfig.flippers, 180),
    locked: initialConfig.locked !== false,
    landed: initialConfig.seated !== false,
    showHeadblock: initialConfig.withHeadblock !== false,
    showRopes: initialConfig.showRopes !== false,
    hookSwivel: initialConfig.hookSwivel ?? 0,
    weatheringPct: initialConfig.weatheringPct ?? 65
  });

  return {
    group: suite.group,
    suite,
    updateConfig(next = {}, instant = true) {
      const patch = { ...next };
      if (patch.hasTwinLift !== undefined && !patch.fleet) {
        patch.fleet = patch.hasTwinLift ? 'twin_sts' : 'single_sts';
      }
      if (patch.seated !== undefined) patch.landed = patch.seated;
      if (patch.withHeadblock !== undefined) patch.showHeadblock = patch.withHeadblock;
      if (patch.flippers !== undefined) patch.flippers = normalizeFlippersArg(patch.flippers, 180);
      suite.setState(patch, instant);
    },
    stepAnimation(dt = 0.016) { suite.step(dt); },
    syncHoistMotion(hoistY) { suite.syncHoistMotion(hoistY); },
    getTwistlockWorldPoints() { return suite.getActiveTwistlocksWorld(); },
    getLiftingPointsLocal(offsetY = 0) { return suite.getActiveLiftingPointsLocal(offsetY); },
    getLiftingPointsWorld() { return suite.getActiveLiftingPointsWorld(); },
    getBoundsMetrics(offsetY = 0) {
      return computeStsBoundsMetrics({
        fleet: suite.state.fleet, mode: suite.state.mode,
        twinGap: suite.state.twinGap, tandemGap: suite.state.tandemGap,
        withHeadblock: suite.state.showHeadblock
      }, offsetY);
    },
    getEnvelopeMetrics() { return suite.getEnvelopeMetrics(); },
    getForceChainReport(cargoOpts) { return suite.getForceChainReport(cargoOpts); },
    getConfig() {
      return {
        fleet: suite.state.fleet, mode: suite.state.mode,
        hasTwinLift: suite.state.fleet !== 'single_sts',
        twinGap: suite.state.twinGap, tandemGap: suite.state.tandemGap,
        locked: suite.state.locked, seated: suite.state.landed,
        withHeadblock: suite.state.showHeadblock, flippers: { ...suite.state.flippers },
        seatingOffsetY: STS_ISO.APP_SEATING_OFFSET_Y
      };
    },
    dispose() { suite.dispose(); }
  };
}
