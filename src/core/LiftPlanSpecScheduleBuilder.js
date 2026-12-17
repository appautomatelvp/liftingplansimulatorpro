// @purpose: Tổng hợp bảng thông số chuyên biệt theo từng loại hàng hóa, OOG, cáp/xích, dầm/STS/OHF & đội xe (thuần SI, 0 DOM/Three)

const SLING_SF = {
  chain: 4.0,
  web: 7.0,
  round: 7.0,
  wire: 5.0,
  grommet: 5.0,
  shackle: 6.0
};

export function resolveSlingDesignSafetyFactor(slingType = 'wire') {
  const key = String(slingType || 'wire').trim().toLowerCase();
  return SLING_SF[key] ?? 5.0;
}

export function resolveSlingMaterialLabel(slingType = 'wire', lang = 'vi') {
  const vi = lang === 'vi';
  const k = String(slingType || 'wire').toLowerCase();
  if (k === 'chain') return vi ? 'Xích hợp kim G80/G100 (SF 4:1)' : 'Alloy Chain G80/G100 (SF 4:1)';
  if (k === 'web') return vi ? 'Cáp vải dẹt Polyester (SF 7:1)' : 'Polyester Flat Webbing (SF 7:1)';
  if (k === 'round') return vi ? 'Cáp vải tròn Polyester (SF 7:1)' : 'Polyester Round Sling (SF 7:1)';
  if (k === 'grommet') return vi ? 'Cáp vòng kín Grommet (SF 5:1)' : 'Endless Wire Grommet (SF 5:1)';
  return vi ? 'Cáp thép 6×36 IWRC (SF 5:1)' : 'Steel Wire Rope 6×36 IWRC (SF 5:1)';
}

function esc(val) {
  return String(val ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function formatNum(v, digits = 2) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(digits) : '—';
}

export function buildSpecializedLiftSchedules(planModel, liveState = null, livePhy = null) {
  const live = planModel?.liveRigging || {};
  const ctx = planModel?.liveContext || {};
  const st = liveState || ctx.state || {};
  const phy = livePhy || ctx.phy || {};
  const cargoType = String(st.cargoType || ctx.cargoType || planModel?.cargo?.id || 'container').toLowerCase();
  const isIso = Boolean(st.isoCode || ctx.isoCode || cargoType.includes('iso') || cargoType.includes('container') || cargoType.includes('flatrack') || cargoType.includes('reefer') || cargoType.includes('tank') || cargoType.includes('opentop'));
  const hasOog = Boolean(st.oogEnabled || ctx.oogEnabled || st.oogL > 0 || st.oogW > 0 || st.oogH > 0);

  const cargoProfile = {
    mode: isIso ? (hasOog ? 'ISO_OOG' : 'ISO_CONTAINER') : 'PROJECT_CARGO',
    isoCode: st.isoCode || ctx.isoCode || planModel?.cargo?.id || 'CUSTOM',
    family: st.isoFamily || ctx.isoFamily || (isIso ? 'Container ISO' : 'Project Cargo'),
    variant: st.isoVariant || ctx.isoVariant || 'standard',
    tareKg: Number(ctx.tareWeightKg ?? planModel?.cargo?.tareWeightKg ?? 0),
    payloadKg: Number(ctx.payloadWeightKg ?? planModel?.cargo?.payloadWeightKg ?? 0),
    grossKg: Number(planModel?.cargo?.grossWeightKg ?? 0),
    imdgClass: st.imdgClass || ctx.imdgClass || null,
    unCode: st.unNumber || ctx.unNumber || null,
    hasOog,
    oogL: Number(st.oogL || ctx.oogL || 0),
    oogW: Number(st.oogW || ctx.oogW || 0),
    oogH: Number(st.oogH || ctx.oogH || 0),
    hasTarp: Boolean(st.oogTarp ?? ctx.oogTarp),
    lashingCount: hasOog ? Number(ctx.lashingCount || 8) : 0,
    lashingWllT: hasOog ? Number(ctx.lashingWllT || 5.0) : 0
  };

  const uppers = Array.isArray(live.upperCables) ? live.upperCables : [];
  const lowers = Array.isArray(live.lowerCables) ? live.lowerCables : [];
  const allLegs = [...uppers, ...lowers].map((c, idx) => {
    const sfDesign = resolveSlingDesignSafetyFactor(c.type || st.slingType);
    const wllT = Number(c.wllT || 15);
    const tensionT = Number(c.tensionT || 0);
    const actualSf = tensionT > 0.05 ? (wllT * sfDesign) / tensionT : sfDesign;
    const lenM = Number(c.lengthM || 0);
    const elongMm = Number.isFinite(Number(c.elongationMm)) ? Number(c.elongationMm) : (tensionT > 0 && wllT > 0 ? Math.min(18, (tensionT / (wllT * sfDesign)) * lenM * 32) : 0);
    const angleDeg = Number(c.angleDeg || 60);
    return {
      id: c.id || `L-${idx + 1}`,
      tier: c.tierName || (c.role === 'upper' ? 'Tier 1' : 'Tier 2'),
      material: resolveSlingMaterialLabel(c.type || st.slingType, planModel?.lang || 'vi'),
      diaMm: Number(c.diaMm || 26),
      lengthM: lenM,
      elongationMm: elongMm,
      angleDeg,
      vertexBetaDeg: Math.max(0, 180 - 2 * angleDeg),
      laf: Number(c.laf || (1 / Math.sin((Math.max(10, angleDeg) * Math.PI) / 180))),
      tensionT,
      wllT,
      designSF: sfDesign,
      actualSF: actualSf,
      utilPct: wllT > 0 ? (tensionT / wllT) * 100 : 0
    };
  });

  const transport = {
    mode: st.transportMode || ctx.transportMode || 'none',
    tractorModel: st.tractorId || ctx.tractorId || '—',
    trailerModel: st.trailerId || ctx.trailerId || '—',
    twistlocksLocked: Number(ctx.trailerLocksCount ?? (st.trailerTwistlocks?.filter?.(Boolean)?.length || 0)),
    stsMode: st.stsPreset || ctx.stsPreset || live.beamType || planModel?.rigging?.spreaderType || 'none',
    ohfActive: Boolean(st.stsOhf || ctx.stsOhf || String(live.beamType || '').includes('ohf')),
    groundBearingKpa: Number(planModel?.environment?.actualGroundPressureKpa ?? phy.groundBearingKpa ?? 0),
    allowableKpa: Number(planModel?.environment?.allowableBearingPressureKPa ?? 350)
  };

  return { cargoProfile, uppersCount: uppers.length, lowersCount: lowers.length, allLegs, transport };
}

export function renderSpecializedSchedulesHTML(planModel, lang = 'vi') {
  const vi = lang === 'vi';
  const sched = buildSpecializedLiftSchedules(planModel);
  const cp = sched.cargoProfile;
  const tr = sched.transport;
  const cargoTypeBadge = cp.mode === 'ISO_OOG'
    ? (vi ? 'CONTAINER ISO + HÀNG QUÁ KHỔ OOG' : 'ISO CONTAINER + OUT-OF-GAUGE (OOG)')
    : (cp.mode === 'ISO_CONTAINER' ? (vi ? 'CONTAINER HÀNG HẢI ISO' : 'ISO MARITIME CONTAINER') : (vi ? 'KIỆN HÀNG DỰ ÁN / CƠ GIỚI' : 'PROJECT & MACHINERY CARGO'));

  const oogHtml = cp.hasOog ? `
    <div style="margin-top:8px;padding:8px 10px;border-radius:6px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.4);">
      <b>${vi ? 'Chi tiết Hàng OOG & Chằng buộc Lashing:' : 'OOG Payload & Lashing Details:'}</b>
      ${vi ? 'Phủ bì OOG' : 'OOG Envelope'}: <b>${formatNum(cp.oogL)} × ${formatNum(cp.oogW)} × ${formatNum(cp.oogH)} m</b> ·
      ${vi ? 'Bạt phủ' : 'Tarp'}: <b>${cp.hasTarp ? (vi ? 'Có' : 'Fitted') : (vi ? 'Không' : 'No')}</b> ·
      ${vi ? 'Dây chằng Lashing' : 'Lashing Straps'}: <b>${cp.lashingCount} × WLL ${formatNum(cp.lashingWllT, 1)} T</b>
    </div>` : '';

  const legRows = sched.allLegs.map((l) => `
    <tr>
      <td><b>${esc(l.id)}</b></td>
      <td>${esc(l.tier)}</td>
      <td>${esc(l.material)}</td>
      <td style="font-family:monospace;">Ø${Math.round(l.diaMm)}mm · ${formatNum(l.lengthM)}m</td>
      <td style="font-family:monospace;">${formatNum(l.elongationMm, 1)} mm</td>
      <td style="font-family:monospace;">α=${formatNum(l.angleDeg, 1)}° / β=${formatNum(l.vertexBetaDeg, 1)}°</td>
      <td style="font-family:monospace;">${formatNum(l.laf, 3)}</td>
      <td style="font-family:monospace;">${formatNum(l.tensionT)} T / ${formatNum(l.wllT, 1)} T</td>
      <td style="font-family:monospace;">${l.designSF}:1 (${formatNum(l.actualSF, 1)}:1)</td>
    </tr>`).join('');

  return `
    <div class="box-card">
      <h3>${vi ? '3B. HỒ SƠ CHUYÊN BIỆT THEO CẤU HÌNH HÀNG HÓA & VẬN TẢI' : '3B. CONFIGURATION-SPECIFIC CARGO, OOG & FLEET SCHEDULE'}</h3>
      <div class="grid-3" style="margin-top:8px;">
        <div><div class="data-label">${vi ? 'Phân loại cấu hình' : 'Profile Class'}</div><div style="font-weight:700;color:#fbbf24;">${cargoTypeBadge}</div></div>
        <div><div class="data-label">${vi ? 'Mã ISO / Nhận diện' : 'ISO / Cargo Code'}</div><div class="data-val">${esc(cp.isoCode)} (${esc(cp.variant)})</div></div>
        <div><div class="data-label">Tare / Payload / Gross</div><div class="data-val">${(cp.tareKg / 1000).toFixed(2)} / ${(cp.payloadKg / 1000).toFixed(2)} / ${(cp.grossKg / 1000).toFixed(2)} T</div></div>
        <div><div class="data-label">${vi ? 'Số nhánh cáp hoạt động' : 'Active Sling Branches'}</div><div class="data-val">${vi ? `Tầng 1: ${sched.uppersCount} · Tầng 2: ${sched.lowersCount}` : `Tier 1: ${sched.uppersCount} · Tier 2: ${sched.lowersCount}`}</div></div>
        <div><div class="data-label">${vi ? 'Đội xe & Khóa gù Moóc' : 'Port Fleet & Twistlocks'}</div><div style="font-weight:700;">${esc(tr.mode)} · ${esc(tr.trailerModel)} (${tr.twistlocksLocked}/4 LOCK)</div></div>
        <div><div class="data-label">${vi ? 'Áp lực nền / Cho phép' : 'Ground Pressure / Limit'}</div><div class="data-val">${tr.groundBearingKpa > 0 ? `${formatNum(tr.groundBearingKpa, 1)} / ${formatNum(tr.allowableKpa, 0)} kPa` : `≤ ${formatNum(tr.allowableKpa, 0)} kPa`}</div></div>
      </div>
      ${cp.imdgClass ? `<div style="margin-top:6px;font-size:11px;"><b>IMDG / UN:</b> Class ${esc(cp.imdgClass)} ${cp.unCode ? `· UN ${esc(cp.unCode)}` : ''}</div>` : ''}
      ${oogHtml}
      ${legRows ? `<table style="margin-top:10px;font-size:10.5px;"><thead><tr><th>ID</th><th>${vi ? 'Tầng' : 'Tier'}</th><th>${vi ? 'Vật liệu' : 'Material'}</th><th>${vi ? 'Quy cách & L0' : 'Spec & L0'}</th><th>ΔL</th><th>α / β</th><th>LAF</th><th>T / WLL</th><th>SF (${vi ? 'Chuẩn/Thực' : 'Design/Actual'})</th></tr></thead><tbody>${legRows}</tbody></table>` : ''}
    </div>`;
}
