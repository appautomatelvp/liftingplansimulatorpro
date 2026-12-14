// @purpose: Hiển thị Banner Cảnh báo ĐỎ HUD + Ứng suất Kingpin % + Báo cáo Hư hại rơi đập sàn + còi CC0 khi nhấc dính moóc / bứt gãy chốt Kingpin
export function playTransportHazardAlarm() {
  try {
    const AudioCtx = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(520, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.30);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.31);
    setTimeout(() => { try { ctx.close?.(); } catch { /* ignore */ } }, 360);
  } catch (err) {
    console.error('❌ [TransportHazardHud - playTransportHazardAlarm]:', err);
  }
}

export function renderTransportHazardBanner(doc, { active, isEn, telemetry, onQuickLowerUnlock, onResetRig } = {}) {
  if (!doc || !doc.body) return;
  let el = doc.getElementById('v51-twistlock-hazard-banner');
  if (!active) {
    if (el) el.style.display = 'none';
    return;
  }
  if (!el) {
    el = doc.createElement('div');
    el.id = 'v51-twistlock-hazard-banner';
    el.setAttribute('role', 'alert');
    el.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:9998;max-width:740px;background:rgba(127,29,29,0.97);color:#fff;border:2px solid #f87171;border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 12px 30px rgba(0,0,0,0.58);font-size:12px;';
    doc.body.appendChild(el);
  }

  const sheared = Boolean(telemetry?.kingpinSheared);
  const stress = Math.round(telemetry?.kingpinStressPct ?? 0);
  const dmg = Math.round(telemetry?.impactDamagePct ?? 0);
  const peakKn = Math.round(telemetry?.peakForceKn ?? 0);
  const liftM = (telemetry?.trailerMinY ?? 0).toFixed(2);
  const pitchD = Math.abs(telemetry?.tractorPitchDeg ?? 0).toFixed(1);

  const headline = sheared
    ? (isEn
      ? `💥 KINGPIN SHEARED — TRACTOR DROPPED! Damage: ${dmg}% (${peakKn} kN) · Always verify 4/4 Twistlocks UNLOCKED before lifting!`
      : `💥 BỨT GÃY CHỐT KINGPIN — ĐẦU KÉO RƠI ĐẬP SÀN! Hư hại: ${dmg}% (${peakKn} kN) · Luôn kiểm tra mở đủ 4/4 gù Twistlock trước khi nhấc!`)
    : (isEn
      ? `🚨 DANGER: TWISTLOCKS LOCKED — LIFTING TRAILER (+${liftM}m) & TRACTOR (${pitchD}°) · Kingpin Stress: ${stress}%`
      : `🚨 NGUY HIỂM: CHƯA MỞ GÙ MOÓC — ĐANG NHẤC MOÓC (+${liftM}m) & ĐẦU KÉO (${pitchD}°) · Ứng suất Kingpin: ${stress}%`);

  const btnText = sheared
    ? (isEn ? 'Reset & Heal Rig' : 'Reset & Phục hồi Xe')
    : (isEn ? 'Lower & Unlock 4 Twistlocks' : 'Hạ xuống & Mở khóa 4 gù');

  el.style.display = 'flex';
  el.textContent = '';
  const span = doc.createElement('span');
  span.style.cssText = 'font-weight:800;line-height:1.35;';
  span.textContent = headline;

  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-hazard-lower-unlock';
  btn.style.cssText = 'white-space:nowrap;background:#f59e0b;color:#0f172a;border:none;border-radius:6px;padding:6px 10px;font-weight:800;cursor:pointer;font-size:11px;';
  btn.textContent = btnText;
  btn.addEventListener('click', () => (sheared ? onResetRig?.() : onQuickLowerUnlock?.()));

  el.appendChild(span);
  el.appendChild(btn);
}

export function syncKingpinStressUi(doc, telemetry) {
  if (!doc || !telemetry) return;
  const val = doc.getElementById('transport-kingpin-stress-val');
  const bar = doc.getElementById('transport-kingpin-stress-bar');
  const pct = Math.round(telemetry.kingpinStressPct || 0);
  if (val) val.textContent = telemetry.kingpinSheared ? '💥 SHEARED' : `${pct}%`;
  if (bar) {
    bar.style.width = `${Math.min(100, pct)}%`;
    bar.className = `h-full ${pct >= 75 || telemetry.kingpinSheared ? 'bg-rose-500' : 'bg-amber-400'}`;
  }
}
