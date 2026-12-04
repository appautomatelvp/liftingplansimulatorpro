// @purpose: Ánh xạ 1 chạm thiết bị trong Kho Dụng Cụ cá nhân (Cáp/Xích/Cáp vải, Ma ní/Tăng đơ, Dầm ngáng) lên thông số 3D hiện tại và đánh giá hạn kiểm định an toàn

const DAY_MS = 24 * 60 * 60 * 1000;

export function evaluateInspectionStatus(expiryDateStr, nowMs = Date.now()) {
  const raw = String(expiryDateStr || '').trim();
  if (!raw) {
    return { status: 'unknown', daysLeft: null, labelVi: 'Chưa khai báo hạn', labelEn: 'No expiry set', cssClass: '' };
  }
  const ts = Date.parse(raw);
  if (!Number.isFinite(ts)) {
    return { status: 'unknown', daysLeft: null, labelVi: 'Ngày không hợp lệ', labelEn: 'Invalid date', cssClass: '' };
  }
  const daysLeft = Math.ceil((ts - nowMs) / DAY_MS);
  if (daysLeft < 0) {
    return { status: 'expired', daysLeft, labelVi: `⛔ HẾT HẠN KIỂM ĐỊNH (${Math.abs(daysLeft)} ngày)`, labelEn: `⛔ EXPIRED (${Math.abs(daysLeft)}d ago)`, cssClass: 'cc-badge-expired' };
  }
  if (daysLeft <= 30) {
    return { status: 'expiring_soon', daysLeft, labelVi: `⚠️ Sắp hết hạn (${daysLeft} ngày)`, labelEn: `⚠️ Expiring in ${daysLeft}d`, cssClass: 'cc-badge-soon' };
  }
  return { status: 'valid', daysLeft, labelVi: `✅ Còn hạn (${daysLeft} ngày)`, labelEn: `✅ Valid (${daysLeft}d)`, cssClass: 'cc-badge-valid' };
}

function inferSlingTypeFromEquipment(item) {
  const cat = String(item?.category || '').toLowerCase();
  const text = `${item?.name || ''} ${item?.model || ''}`.toLowerCase();
  if (cat === 'chain' || text.includes('chain') || text.includes('xích')) return 'chain';
  if (text.includes('round') || text.includes('tròn')) return 'round_sling';
  if (text.includes('web') || text.includes('vải') || text.includes('bẹ')) return 'web';
  return 'wire';
}

/**
 * Applies a personal warehouse equipment record directly onto the live 3D simulation state.
 */
export function applyEquipmentItemTo3DScene(item, runtimeApi = null) {
  const api = runtimeApi || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.api : null);
  const state = api?.getState?.();
  if (!item || !state) return { applied: false, reason: 'Simulator state unavailable' };

  const cat = String(item.category || '').toLowerCase();
  const wll = Number(item.wllT);
  const len = Number(item.lengthM);
  const dia = Number(item.diameterMm);
  const selfW = Number(item.selfWeightT);
  const insp = evaluateInspectionStatus(item.inspectionExpiry);
  if (insp.status === 'expired') {
    return {
      applied: false,
      lockedOut: true,
      inspection: insp,
      reason: `⛔ ${item.name || 'Thiết bị'} đã HẾT HẠN KIỂM ĐỊNH (${item.inspectionExpiry}) — tự động khóa an toàn, không cho lắp lên 3D!`
    };
  }

  if (cat === 'sling' || cat === 'chain' || cat === 'wire') {
    const sType = inferSlingTypeFromEquipment(item);
    state.slingType = sType;
    if (Number.isFinite(len) && len >= 0.5) {
      state.slingLength = len;
      state.upperSlingLength = len;
      state.slingUserSet = true;
    }
    if (Number.isFinite(wll) && wll > 0) state.wllPerLeg = wll;
    if (state.gear && Array.isArray(state.gear.legs)) {
      state.gear.legs.forEach((leg) => {
        if (!leg) return;
        leg.type = sType;
        if (Number.isFinite(wll) && wll > 0) leg.wllT = wll;
        if (Number.isFinite(len) && len >= 0.5) leg.lengthM = len;
        if (Number.isFinite(dia) && dia >= 6) leg.diaMm = dia;
      });
    }
    api?.rebuildCargoAndRig?.(false);
    return { applied: true, group: 'sling', inspection: insp, summary: `${item.name} (${sType.toUpperCase()}) mounted on slings` };
  }

  if (cat === 'shackle' || cat === 'hook') {
    state.hwType = 'bow_shackle';
    if (state.gear && Array.isArray(state.gear.shackles) && Number.isFinite(wll) && wll > 0) {
      state.gear.shackles.forEach((sh) => { if (sh) sh.wllT = wll; });
    }
    api?.rebuildCargoAndRig?.(false);
    return { applied: true, group: 'hardware', inspection: insp, summary: `${item.name} mounted on shackles` };
  }

  if (cat === 'spreader' || cat === 'lifting_beam') {
    state.beamType = cat === 'lifting_beam' ? 'lifting_beam' : 'spreader';
    if (state.gear && state.gear.beam) {
      if (Number.isFinite(len) && len >= 1.0) state.gear.beam.spanM = len;
      if (Number.isFinite(wll) && wll > 0) state.gear.beam.wllT = wll;
      if (Number.isFinite(selfW) && selfW > 0) state.gear.beam.selfWeightT = selfW;
    }
    api?.rebuildCargoAndRig?.(false);
    return { applied: true, group: 'beam', inspection: insp, summary: `${item.name} mounted as ${state.beamType}` };
  }

  return { applied: false, reason: `Unsupported category "${cat}" for 1-click mount`, inspection: insp };
}
