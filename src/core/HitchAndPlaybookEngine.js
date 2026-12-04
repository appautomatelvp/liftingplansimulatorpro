// @purpose: Lõi cơ học thuần SI cho 3 kiểu buộc dây (Direct/Choker/Basket), tính rút chỉnh Pa-lăng xích cân bằng CoG và 6 Bài mẫu Chuyên gia (Expert Playbooks)

export const HITCH_MODES = Object.freeze({
  direct: {
    id: 'direct',
    labelVi: 'Đấu thẳng / Chùm (Direct Bridle)',
    labelEn: 'Direct / Bridle Hitch',
    baseFactor: 1.0
  },
  choker: {
    id: 'choker',
    labelVi: 'Thắt cổ chó (Choker Hitch)',
    labelEn: 'Choker Hitch',
    baseFactor: 0.75
  },
  basket: {
    id: 'basket',
    labelVi: 'Đỡ chữ U (Basket Hitch)',
    labelEn: 'Basket Hitch',
    baseFactor: 2.0
  }
});

/**
 * Computes effective WLL & engineering warnings for Direct, Choker, or Basket hitch.
 * Pure SI / universal mechanics reference (no DOM, no Three.js).
 */
export function evaluateHitchMode({
  hitchMode = 'direct',
  verticalWllT = 10.0,
  slingAngleDeg = 60.0,
  chokeAngleDeg = 135.0,
  hasCornerProtector = true,
  slingType = 'wire'
} = {}) {
  const mode = HITCH_MODES[hitchMode] ? hitchMode : 'direct';
  const baseWll = Math.max(0.1, Number(verticalWllT) || 10.0);
  const alphaDeg = Math.max(15, Math.min(90, Number(slingAngleDeg) || 60));
  const sinAlpha = Math.sin((alphaDeg * Math.PI) / 180);
  const warnings = [];
  let factor = 1.0;

  if (mode === 'direct') {
    factor = sinAlpha;
  } else if (mode === 'choker') {
    const chokeDeg = Math.max(30, Math.min(180, Number(chokeAngleDeg) || 135));
    // Standard mechanics derating: 0.75 at >= 120 deg, tapering smoothly to 0.40 at 30 deg
    const chokeFactor = chokeDeg >= 120
      ? 0.75
      : Math.max(0.40, 0.75 * (chokeDeg / 120));
    factor = chokeFactor * sinAlpha;
    if (chokeDeg < 120) {
      warnings.push({
        code: 'CHOKER_TIGHT_ANGLE',
        severity: 'CAUTION',
        vi: `Góc thắt cổ chó (${chokeDeg.toFixed(0)}° < 120°) làm giảm mạnh sức nâng hiệu dụng còn ${(chokeFactor * 100).toFixed(0)}%.`,
        en: `Tight choke angle (${chokeDeg.toFixed(0)}° < 120°) derates sling efficiency to ${(chokeFactor * 100).toFixed(0)}%.`
      });
    }
  } else if (mode === 'basket') {
    factor = 2.0 * sinAlpha;
    if (alphaDeg < 60) {
      warnings.push({
        code: 'BASKET_SLIP_RISK',
        severity: 'CAUTION',
        vi: `Kiểu Basket với góc nhánh ${alphaDeg.toFixed(0)}° < 60° dễ gây trượt tụt dây vào giữa — nên dùng dầm giằng Spreader hoặc quấn đôi (Double-Wrap).`,
        en: `Basket hitch at ${alphaDeg.toFixed(0)}° (< 60°) increases inward slip risk—use a spreader beam or double-wrap basket.`
      });
    }
  }

  if (!hasCornerProtector && (slingType === 'web' || slingType === 'round_sling')) {
    warnings.push({
      code: 'SYNTHETIC_NO_EDGE_PROTECTION',
      severity: 'CRITICAL',
      vi: 'Cáp vải đang chưa bật Miếng lót góc bảo vệ (Corner Protector) — nguy cơ bị cạnh sắc cắt đứt tức thì!',
      en: 'Synthetic sling has no Corner Protectors enabled—high risk of instant edge cutting!'
    });
  }

  const effectiveWllT = Math.round(baseWll * factor * 100) / 100;
  return {
    hitchMode: mode,
    verticalWllT: baseWll,
    slingAngleDeg: alphaDeg,
    effectiveFactor: Math.round(factor * 1000) / 1000,
    effectiveWllT,
    hasCornerProtector: Boolean(hasCornerProtector),
    warnings
  };
}

/**
 * Calculates inline Chain Hoist / Lever Block leg length trim (m) to level an eccentric CoG load.
 * Convention: lug 0 (+X,+Z), lug 1 (-X,+Z), lug 2 (-X,-Z), lug 3 (+X,-Z).
 */
export function computeChainHoistCoGTrim({
  cargoLengthM = 6.0,
  cargoWidthM = 2.4,
  cogX = 0,
  cogZ = 0,
  maxTrimM = 1.5
} = {}) {
  const L = Math.max(1.0, Number(cargoLengthM) || 6.0);
  const W = Math.max(0.6, Number(cargoWidthM) || 2.4);
  const cx = Number(cogX) || 0;
  const cz = Number(cogZ) || 0;
  const cap = Math.max(0.1, Number(maxTrimM) || 1.5);

  // Shorten legs on the heavy CoG side (negative deltaL) and lengthen opposite side proportionally
  const clamp = (v) => Math.round(Math.max(-cap, Math.min(cap, v)) * 1000) / 1000;
  const dxRatio = Math.max(-0.45, Math.min(0.45, cx / (L * 0.5)));
  const dzRatio = Math.max(-0.45, Math.min(0.45, cz / (W * 0.5)));
  const kL = Math.min(L * 0.12, 0.85);
  const kW = Math.min(W * 0.15, 0.45);

  const deltasM = [
    clamp(-(dxRatio * kL) - (dzRatio * kW)), // LP1 (+X, +Z)
    clamp(+(dxRatio * kL) - (dzRatio * kW)), // LP2 (-X, +Z)
    clamp(+(dxRatio * kL) + (dzRatio * kW)), // LP3 (-X, -Z)
    clamp(-(dxRatio * kL) + (dzRatio * kW))  // LP4 (+X, -Z)
  ];

  const maxAbsTrimM = Math.max(...deltasM.map((d) => Math.abs(d)));
  return {
    deltasM,
    maxAbsTrimM,
    requiresChainHoist: maxAbsTrimM > 0.15,
    recommendedTool: maxAbsTrimM > 0.15 ? 'chain_hoist' : (maxAbsTrimM > 0.01 ? 'turnbuckle' : 'none')
  };
}

/**
 * 6 Field-Proven Port & Heavy-Lift Expert Playbooks (1-click presets).
 */
export const EXPERT_RIGGING_PLAYBOOKS = Object.freeze([
  {
    id: 'oog_flatrack_chain',
    titleVi: 'Flat Rack 40ft OOG · Xích G80 + Spreader',
    titleEn: '40ft Flat Rack OOG · Alloy Chain + Spreader',
    noteVi: 'Chuẩn làm hàng quá khổ cầu cảng: triệt tiêu ép ngang, chống cắt cạnh.',
    noteEn: 'Port OOG standard: eliminates inward compression and edge abrasion.',
    config: { cargoType: 'flatrack', beamType: 'spreader', slingType: 'chain', hitchMode: 'direct', cornerProtectors: true, weight: 24, hookSwlT: 50, maxHeadroomM: 20, daf: 1.15 }
  },
  {
    id: 'pipe_basket_web',
    titleVi: 'Ống thép bọc sơn · Cáp vải Basket + Đệm góc',
    titleEn: 'Coated Steel Pipe · Webbing Basket + Pads',
    noteVi: 'Bảo vệ lớp sơn chống ăn mòn ống dầu khí bằng 2 thanh ngáng Basket.',
    noteEn: 'Protects anti-corrosion coating using twin basket spreader bars.',
    config: { cargoType: 'pipe', beamType: 'basket', slingType: 'web', hitchMode: 'basket', cornerProtectors: true, weight: 18, hookSwlT: 40, maxHeadroomM: 18, daf: 1.10 }
  },
  {
    id: 'transformer_eccentric_hoist',
    titleVi: 'Máy biến áp 65T lệch tâm · Khung H + Pa-lăng',
    titleEn: '65t Eccentric Transformer · H-Frame + Chain Hoist',
    noteVi: 'Tự động tính rút ngắn nhánh cáp bằng Pa-lăng xích cân bằng CoG.',
    noteEn: 'Auto-trims sling legs via inline lever chain hoists for eccentric CoG.',
    config: { cargoType: 'transformer', beamType: 'frame', slingType: 'wire', hitchMode: 'direct', cornerProtectors: true, weight: 65, cogX: 0.40, autoChainHoistTrim: true, hookSwlT: 100, maxHeadroomM: 22, daf: 1.10 }
  },
  {
    id: 'low_headroom_hbeam',
    titleVi: 'Hầm tàu trần thấp · Dầm chữ H (Lifting Beam)',
    titleEn: 'Low-Headroom Bay · H-Style Lifting Beam',
    noteVi: 'Tiết kiệm tối đa chiều cao móc trong nhà xưởng / hầm tàu chật hẹp.',
    noteEn: 'Minimizes vertical rigging stack under constrained overhead headroom.',
    config: { cargoType: 'container', beamType: 'lifting_beam', slingType: 'wire', hitchMode: 'direct', cornerProtectors: false, weight: 28, hookSwlT: 50, maxHeadroomM: 11.5, daf: 1.05 }
  },
  {
    id: 'choker_bundle_pipe',
    titleVi: 'Bó ống / Dầm thép · Kiểu thắt cổ chó (Choker)',
    titleEn: 'Pipe / Steel Bundle · Wire Rope Choker Hitch',
    noteVi: 'Ôm xiết chặt chống xô lệch, tự động giảm tải 75% theo nguyên lý Choker.',
    noteEn: 'Tightens grip around bundle with automatic 75% choker WLL derating.',
    config: { cargoType: 'pipe', beamType: 'spreader', slingType: 'wire', hitchMode: 'choker', cornerProtectors: true, weight: 14, hookSwlT: 35, maxHeadroomM: 16, daf: 1.10 }
  },
  {
    id: 'wooden_crate_edge_protect',
    titleVi: 'Kiện gỗ máy móc · Cáp vải + Đệm góc chống bóp',
    titleEn: 'Export Wooden Crate · Webbing + Edge Guards',
    noteVi: 'Dầm giằng thả cáp 90° kèm đệm góc bảo vệ vách thùng gỗ xuất khẩu.',
    noteEn: 'Vertical 90° spreader drops with corner guards protecting timber walls.',
    config: { cargoType: 'crate', beamType: 'spreader', slingType: 'web', hitchMode: 'direct', cornerProtectors: true, weight: 12, hookSwlT: 30, maxHeadroomM: 16, daf: 1.05 }
  }
]);
