// @purpose: Hàm thuần SI (0 DOM/Three.js) tự động tính chiều dài dầm ngáng (Spreader/Lifting Beam) khớp chuẩn bước gù ISO hoặc mô-đun theo chiều dài kiện hàng
import { getIsoTwistlockSpan } from './IsoContainerCatalog.js';

/**
 * Computes practical default beam working length (m):
 * - ISO containers (10/20/40/45ft): exact ISO 1161 twistlock longitudinal pitch
 *   so 4 slings hang vertical (never leaving a 12 m beam over a 20 ft container).
 * - Project / general cargo: matches lifting-point span (or cargo L) rounded to
 *   clean modular 0.5 m increments (min 1.0 m).
 */
export function resolveAutoSpreaderBeamLength({
  cargoL = 6.0,
  spanX = null,
  isoSpec = null,
  beamType = 'spreader'
} = {}) {
  const safeCargoL = Math.max(0.8, Number(cargoL) || 6.0);
  if (isoSpec) {
    const tw = getIsoTwistlockSpan(isoSpec);
    if (tw && Number.isFinite(tw.L) && tw.L > 0.5) {
      return Math.round(tw.L * 1000) / 1000;
    }
  }
  const refSpan = (Number.isFinite(Number(spanX)) && Number(spanX) > 0.4)
    ? Number(spanX)
    : safeCargoL;
  const target = beamType === 'lifting_beam'
    ? Math.max(1.0, refSpan)
    : Math.max(1.0, refSpan);
  // Modular rigging tube steps: 0.5 m increments for small/medium, 1.0 m for > 12 m
  const step = target > 12.0 ? 1.0 : 0.5;
  const snapped = Math.round(target / step) * step;
  return Math.max(1.0, Math.round(snapped * 100) / 100);
}
