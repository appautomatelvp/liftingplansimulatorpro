// @purpose: Bộ tổng hợp âm thanh công nghiệp thuần Web Audio API (100% CC0 sạch thương mại) cho chế độ Demo Enterprise & hàm kiểm tra chế độ âm thanh theo gói tài khoản

export function shouldUseEnterpriseCc0Audio(win = typeof window !== 'undefined' ? window : null) {
  try {
    const tier = String(
      win?.SafeLift?.saas?.profile?.tier
      || win?.SafeLift?.saas?.entitlements?.effectiveTier
      || ''
    ).trim().toLowerCase();
    return tier === 'enterprise';
  } catch {
    return false;
  }
}

/**
 * Lightweight 100% CC0 Web Audio procedural industrial pulse synthesizer.
 * Zero external music files, zero copyright obligations for B2B Enterprise presentations.
 */
export function createCc0IndustrialAudio() {
  let ctx = null;
  let master = null;
  let timer = null;
  let running = false;
  let muted = false;
  let step = 0;

  const ensureCtx = () => {
    if (ctx || typeof window === 'undefined') return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      ctx = new Ctx();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.16;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  };

  const triggerPulse = () => {
    if (!running || muted || !ctx || !master) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isDownbeat = (step % 4) === 0;
      osc.type = isDownbeat ? 'sine' : 'triangle';
      const baseHz = isDownbeat ? 82 : (step % 2 === 0 ? 110 : 146.8);
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(36, baseHz * 0.52), now + 0.14);
      gain.gain.setValueAtTime(isDownbeat ? 0.32 : 0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.24);
      step += 1;
    } catch {
      /* ignore headless audio failures */
    }
  };

  return {
    start() {
      ensureCtx();
      running = true;
      step = 0;
      if (ctx?.state === 'suspended') ctx.resume?.().catch(() => {});
      if (timer) clearInterval(timer);
      triggerPulse();
      timer = setInterval(triggerPulse, 500); // 120 BPM clean industrial pulse
    },
    pause() {
      running = false;
      if (timer) { clearInterval(timer); timer = null; }
    },
    stop() {
      running = false;
      if (timer) { clearInterval(timer); timer = null; }
    },
    setMuted(flag) {
      muted = Boolean(flag);
      if (master && ctx) {
        try { master.gain.setValueAtTime(muted ? 0 : 0.16, ctx.currentTime); } catch { /* ignore */ }
      }
    }
  };
}
