// @purpose: Nướng compound collider đa thành phần chuẩn SI (deck theo deckY, headboard, rear bogie, landing gear, cab/chassis/wheels) cho 18 Đầu kéo + 32 Rơ-moóc + 3 OHF nén Meshopt (xóa 50 cảnh báo 1-box thô)
const r4 = (v) => Math.round(v * 10000) / 10000;

function makePart(partId, nodeName, role, cx, cy, cz, hx, hy, hz, movable = false) {
  return {
    partId, nodeName, role, shape: 'box',
    center: [r4(cx), r4(cy), r4(cz)],
    halfExtents: [r4(Math.max(0.02, hx)), r4(Math.max(0.02, hy)), r4(Math.max(0.02, hz))],
    movable
  };
}

/**
 * Generates accurate multi-part ground-zero SI compound colliders for Meshopt fleet assets
 * when GLB JSON metadata collapses quantized sub-meshes to a single bounding box.
 */
export function buildMultiPartFleetFallback(kind, spec, { L, W, H }) {
  if (kind === 'trailer') {
    const deckY = Math.min(H, Math.max(0.65, Number(spec?.deckY) || Math.min(H, 1.45)));
    const deckThick = Math.min(0.24, Math.max(0.14, deckY * 0.16));
    const bogieH = Math.max(0.45, deckY - deckThick - 0.02);
    const bogieLen = Math.min(L * 0.36, 4.2);
    const bogieCx = -L * 0.5 + bogieLen * 0.5 + 0.25;
    const gearH = Math.max(0.45, deckY - deckThick - 0.02);
    const kpX = Math.max(-L * 0.45, Math.min(L * 0.45, Number(spec?.kpZ) || L * 0.38));
    const parts = [
      makePart('trailer_deck', 'deck_frame', 'chassis', 0, deckY - deckThick * 0.5, 0, L * 0.5, deckThick * 0.5, W * 0.5, false),
      makePart('trailer_rear_bogie', 'rear_bogie_wheels', 'wheels', bogieCx, bogieH * 0.5, 0, bogieLen * 0.5, bogieH * 0.5, W * 0.49, true),
      makePart('trailer_landing_gear', 'landing_gear', 'chassis', kpX - 1.95, gearH * 0.5, 0, 0.48, gearH * 0.5, W * 0.44, false)
    ];
    if (H > deckY + 0.06) {
      const topH = H - deckY;
      const isFullBody = /VAN|REEFER|CURTAIN|DUMP|TANKER|HOPPER|WALKING|WING|TIPPER/i.test(String(spec?.id || ''));
      const hx = isFullBody ? L * 0.48 : 0.18;
      const cx = isFullBody ? 0 : (L * 0.5 - hx);
      parts.push(makePart('trailer_upper_structure', isFullBody ? 'upper_body' : 'headboard', 'headboard', cx, deckY + topH * 0.5, 0, hx, topH * 0.5, W * 0.48, false));
    }
    return parts;
  }

  if (kind === 'tractor') {
    const chTop = Math.min(H * 0.38, Math.max(0.72, (Number(spec?.fwY) || 1.15) - 0.22));
    const wheelR = Math.min(0.48, chTop * 0.54);
    const cabLen = Math.min(L * 0.48, Math.max(1.8, L * 0.40));
    const cabH = Math.max(0.8, H - chTop);
    return [
      makePart('tractor_cab', 'cab_body', 'cab', L * 0.5 - cabLen * 0.5, chTop + cabH * 0.5, 0, cabLen * 0.5, cabH * 0.5, W * 0.48, false),
      makePart('tractor_chassis', 'chassis_frame', 'chassis', 0, chTop * 0.72, 0, L * 0.5, chTop * 0.28, W * 0.45, false),
      makePart('tractor_front_wheels', 'front_axle', 'wheels', L * 0.5 - 1.05, wheelR, 0, 0.56, wheelR, W * 0.5, true),
      makePart('tractor_rear_wheels', 'rear_axle', 'wheels', -L * 0.5 + 1.15, wheelR, 0, 0.92, wheelR, W * 0.5, true)
    ];
  }

  // OHF 20/40/45ft: 2 end legs + top receiver beam
  const legW = 0.28;
  const topH = 0.34;
  return [
    makePart('ohf_top_frame', 'top_receiver_frame', 'chassis', 0, H - topH * 0.5, 0, L * 0.5, topH * 0.5, W * 0.5, false),
    makePart('ohf_leg_neg_x', 'end_leg_left', 'end_wall_neg_x', -L * 0.5 + legW * 0.5, (H - topH) * 0.5, 0, legW * 0.5, (H - topH) * 0.5, W * 0.5, false),
    makePart('ohf_leg_pos_x', 'end_leg_right', 'end_wall_pos_x', L * 0.5 - legW * 0.5, (H - topH) * 0.5, 0, legW * 0.5, (H - topH) * 0.5, W * 0.5, false)
  ];
}
