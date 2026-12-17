// @purpose: Quy tắc an toàn khai thác cảng thuần SI (0 DOM/Three.js): cảnh báo nguy cơ gãy công khi kéo container >= 40ft có hàng bằng chùm cáp 4 nhánh hoặc basket ôm đáy
import { getIsoContainerSpec, isIsoContainerCargoType } from './IsoContainerCatalog.js';

const PROHIBITED_BEAMS_LOADED_LONG = new Set(['none', 'basket']);

/**
 * Đánh giá nguy cơ gãy khung container khi nâng container dài >= 40ft đang có hàng
 * bằng chùm cáp 4 nhánh (`none`) hoặc khung/cáp ôm đáy (`basket`).
 */
export function evaluateLongContainerRiggingHazard({
  cargoType = '',
  isoCode = '',
  lengthM = 0,
  grossWeightT = 0,
  tareWeightT = null,
  cargoInteriorMode = '',
  oogHasCargo = null,
  beamType = ''
} = {}) {
  const beam = String(beamType || '').trim().toLowerCase();
  if (!PROHIBITED_BEAMS_LOADED_LONG.has(beam)) {
    return { violated: false, reason: 'ok_beam' };
  }
  const spec = getIsoContainerSpec(isoCode) || getIsoContainerSpec(cargoType);
  const rawCargo = String(isoCode || cargoType || '').toLowerCase();
  const isIso = Boolean(spec) || isIsoContainerCargoType(isoCode) || isIsoContainerCargoType(cargoType) || rawCargo.includes('container') || rawCargo.includes('iso');
  if (!isIso) {
    return { violated: false, reason: 'not_iso_container' };
  }

  const effLenM = Math.max(Number(lengthM) || 0, spec?.ext?.L || 0);
  if (!(effLenM >= 11.5)) {
    return { violated: false, reason: 'short_container_ok', lengthM: effLenM };
  }

  const tareT = Number.isFinite(Number(tareWeightT)) && Number(tareWeightT) > 0.5
    ? Number(tareWeightT)
    : (spec?.tareT || 4.2);
  const grossT = Number.isFinite(Number(grossWeightT)) ? Number(grossWeightT) : 0;
  const interior = String(cargoInteriorMode || '').trim().toLowerCase();

  let isEmptyShell = interior === 'empty';
  if (!isEmptyShell) {
    if (spec?.supportsOog) {
      isEmptyShell = oogHasCargo === false && grossT <= Math.max(5.8, tareT + 0.85);
    } else {
      isEmptyShell = grossT <= Math.max(5.6, tareT + 0.85);
    }
  }
  const isLoaded = !isEmptyShell && (grossT > Math.max(5.6, tareT + 0.85) || (Boolean(spec?.supportsOog) && oogHasCargo === true && grossT > tareT + 0.45));
  if (!isLoaded) {
    return { violated: false, reason: 'empty_container_allowed', lengthM: effLenM, tareT, grossWeightT: grossT };
  }

  const footLabel = effLenM >= 13.5 ? '45ft' : '40ft';
  const isBasket = beam === 'basket';
  const beamVi = isBasket ? 'Basket Spreader Cradle (2 thanh + 4 cáp ôm đáy)' : 'Bridle Sling 4-Leg (chùm cáp 4 nhánh)';
  const beamEn = isBasket ? 'Basket Spreader Cradle (bottom-slings)' : '4-Leg Bridle Sling';
  const payloadT = Math.max(0, +(grossT - tareT).toFixed(2));

  const bannerVi = `⛔ NGUY CƠ GÃY CÔNG (${footLabel} · ${grossT.toFixed(1)}t): Container có hàng >= 40ft CẤM kéo bằng ${beamVi}! Chỉ dùng cho công 20ft hoặc vỏ rỗng (~${tareT.toFixed(1)}t). Hãy đổi sang Dầm Ngáng 40ft hoặc Ngáng STS!`;
  const bannerEn = `⛔ CONTAINER BUCKLING HAZARD (${footLabel} · ${grossT.toFixed(1)}t): Loaded >= 40ft containers MUST NOT be lifted by ${beamEn}! Allowed only for 20ft or empty shells (~${tareT.toFixed(1)}t). Switch to a 40ft Spreader Beam or STS Spreader!`;

  return {
    violated: true,
    severity: 'CRITICAL',
    code: 'CONTAINER_40FT_SPAN_BUCKLING',
    lengthM: +effLenM.toFixed(3),
    footLabel,
    tareT: +tareT.toFixed(2),
    grossWeightT: +grossT.toFixed(2),
    payloadT,
    beamType: beam,
    bannerVi,
    bannerEn,
    detailVi: `Container ${spec?.isoCode || footLabel} dài ${effLenM.toFixed(2)}m đang mang ~${payloadT.toFixed(1)} tấn hàng (tổng ${grossT.toFixed(1)}t > vỏ rỗng ${tareT.toFixed(1)}t). Trọng tâm hàng đặt giữa nhịp dài gây lực nén dọc & mô-men uốn làm oằn gãy dầm dọc/sập khung giữa công khi kéo bằng ${beamVi}.`,
    detailEn: `Loaded ${spec?.isoCode || footLabel} container (${effLenM.toFixed(2)}m, gross ${grossT.toFixed(1)}t vs tare ${tareT.toFixed(1)}t) places payload bending at mid-span, causing severe longitudinal compression and structural container buckling under ${beamEn}.`,
    remedyVi: 'Chuyển ngay sang Dầm ngáng Modular / Lifting / H-Beam >= 40ft hoặc Ngáng chụp STS Container Spreader.',
    remedyEn: 'Switch immediately to a 40ft Modular Spreader / Lifting / H-Beam or STS Container Spreader.'
  };
}

export function buildLongContainerComplianceCheck(cargo = {}, rigging = {}) {
  const h = evaluateLongContainerRiggingHazard({
    cargoType: cargo.cargoType || cargo.id,
    isoCode: cargo.isoCode || cargo.id,
    lengthM: cargo.dimensions?.x || 0,
    grossWeightT: (cargo.massKg || 0) / 1000,
    tareWeightT: Number.isFinite(Number(cargo.tareKg)) ? Number(cargo.tareKg) / 1000 : cargo.tareT,
    cargoInteriorMode: cargo.cargoInteriorMode,
    oogHasCargo: cargo.oogHasCargo,
    beamType: rigging.beamType
  });
  if (!h.violated) return null;
  return {
    code: h.code,
    name: 'Nguy cơ gãy khung container >= 40ft (Bridle / Basket)',
    standard: 'Quy tắc an toàn nâng hạ container cảng biển',
    value: `${h.footLabel} · ${h.grossWeightT.toFixed(1)}t · ${h.beamType === 'basket' ? 'Basket Cradle' : '4-Leg Bridle'}`,
    limit: 'Chỉ cho phép với công <= 20ft hoặc vỏ rỗng',
    status: 'FAIL',
    message: h.detailVi
  };
}
