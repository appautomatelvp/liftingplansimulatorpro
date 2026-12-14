// @purpose: Hiển thị Banner Cảnh báo ĐỎ nhấp nháy trên HUD + phát còi Web Audio CC0 khi nhấc container lúc chưa mở khóa gù moóc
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

export function renderTransportHazardBanner(doc, { active, isEn, telemetry, onQuickLowerUnlock } = {}) {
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
    el.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:9998;max-width:680px;background:rgba(127,29,29,0.96);color:#fff;border:2px solid #f87171;border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 12px 30px rgba(0,0,0,0.55);font-size:12px;';
    doc.body.appendChild(el);
  }
  const liftM = (telemetry?.trailerMinY ?? 0).toFixed(2);
  const pitchD = Math.abs(telemetry?.kingpinPitchDeg ?? 0).toFixed(1);
  const msgText = isEn
    ? `DANGER: TWISTLOCKS LOCKED — LIFTING TRAILER (+${liftM}m) & JACKKNIFING TRACTOR (${pitchD}°)!`
    : `NGUY HIỂM: CHƯA MỞ KHÓA GÙ MOÓC — ĐANG NHẤC CẢ RƠ-MOÓC (+${liftM}m) & BÊNH ĐẦU KÉO (${pitchD}°)!`;
  const btnText = isEn ? 'Lower & Unlock 4 Twistlocks Now' : 'Hạ xuống & Mở khóa 4 gù ngay';

  el.style.display = 'flex';
  el.textContent = '';
  const span = doc.createElement('span');
  span.style.cssText = 'font-weight:800;line-height:1.35;';
  span.textContent = `🚨 ${msgText}`;

  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-hazard-lower-unlock';
  btn.style.cssText = 'white-space:nowrap;background:#f59e0b;color:#0f172a;border:none;border-radius:6px;padding:6px 10px;font-weight:800;cursor:pointer;font-size:11px;';
  btn.textContent = btnText;
  btn.addEventListener('click', () => onQuickLowerUnlock?.());

  el.appendChild(span);
  el.appendChild(btn);
}
