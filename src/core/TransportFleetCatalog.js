// @purpose: Danh mục chuẩn SI cho 18 Đầu kéo Tractor & 32 Rơ-moóc Trailer kèm bộ lọc tương thích theo kích thước/loại hàng (0 DOM, 0 Three.js)
import { TRACTOR_SPECS_V5, TRAILER_SPECS_V5 } from './generated_transport_specs.js';

export const TRANSPORT_TRACTORS = TRACTOR_SPECS_V5;
export const TRANSPORT_TRAILERS = TRAILER_SPECS_V5;

const TRACTOR_BY_ID = new Map(TRANSPORT_TRACTORS.map((t) => [t.id, t]));
const TRAILER_BY_ID = new Map(TRANSPORT_TRAILERS.map((t) => [t.id, t]));

export function getTractorSpecById(id) {
  return TRACTOR_BY_ID.get(id) || null;
}

export function getTrailerSpecById(id) {
  return TRAILER_BY_ID.get(id) || null;
}

export function listContainerTrailers(ft = 40) {
  const normFt = ft <= 20 ? 20 : (ft >= 45 ? 45 : 40);
  return TRANSPORT_TRAILERS.filter((t) => t.twCount >= 4 && Array.isArray(t.ft) && t.ft.includes(normFt));
}

export function listGeneralCargoTrailers({ lengthM = 6.0, widthM = 2.4 } = {}) {
  return TRANSPORT_TRAILERS.filter((t) => {
    if (t.cat === 'DUMP_TIPPER' || t.cat === 'TANKERS' || t.cat === 'BOX_REEFER') return false;
    if (t.id === 'AUTO_TRANSPORTER_OPEN' || t.id === 'LOGGING_POLE_BOLSTER') return false;
    const okLen = t.dimsM.L >= Math.max(6.0, Number(lengthM) || 6.0);
    const okWid = t.dimsM.W >= Math.min(3.15, (Number(widthM) || 2.4) * 0.85);
    return okLen && okWid;
  });
}

export function listCompatibleTractorsForTrailer(trailer) {
  if (!trailer) return TRANSPORT_TRACTORS;
  const kpY = Number(trailer.kp?.[1]) || 1.18;
  const isPortRoll = trailer.id.includes('PORT_ROLL_TRAILER');
  const isSpmt = trailer.id.includes('SPMT');

  if (isPortRoll) {
    const exact = TRANSPORT_TRACTORS.filter((tr) => tr.id.includes('GOOSENECK') || tr.cat === '02_port_roro');
    if (exact.length) return exact;
  }
  if (isSpmt) {
    const exact = TRANSPORT_TRACTORS.filter((tr) => tr.id.includes('SPMT') || tr.cat === '03_heavy_haul_oog');
    if (exact.length) return exact;
  }

  const strict = TRANSPORT_TRACTORS.filter((tr) => {
    if (tr.id.includes('GOOSENECK') || tr.id.includes('SPMT') || tr.id.includes('STINGER')) return false;
    const catMatch = Array.isArray(tr.compatCats) && tr.compatCats.includes(trailer.cat);
    const hDiff = Math.abs((tr.anchorM?.[1] ?? 1.2) - kpY);
    const isPortHyd = tr.cat === '02_port_roro' && hDiff <= 0.45;
    return (catMatch && hDiff <= 0.35) || (trailer.cat === 'INTERMODAL_PORT' && isPortHyd);
  });
  if (strict.length) return strict;

  return TRANSPORT_TRACTORS.filter((tr) => !tr.id.includes('SPMT') && !tr.id.includes('GOOSENECK') && !tr.id.includes('STINGER'));
}
