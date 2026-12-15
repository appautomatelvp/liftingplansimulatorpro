// @purpose: 7 hiệu ứng âm thanh cơ khí cảng biển thuần Web Audio API CC0 (0 file ngoài, tự tắt khi mute: hydraulic_flipper, twistlock_clack, air_suspension_hiss, sling_tension_creak, interlock_warn_beep, steel_bolster_graze, landing_pin_seat)

const VALID_CUES = Object.freeze([
  'hydraulic_flipper',
  'twistlock_clack',
  'air_suspension_hiss',
  'sling_tension_creak',
  'interlock_warn_beep',
  'steel_bolster_graze',
  'landing_pin_seat'
]);

function makeNoiseBuffer(ctx, durSec = 0.6) {
  const len = Math.max(128, Math.floor(ctx.sampleRate * durSec));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function createDemoMechanicalAudioCues({ isMuted = null, win = typeof window !== 'undefined' ? window : null } = {}) {
  let ctx = null;
  let noiseBuf = null;
  let muted = false;
  const playHistory = [];

  const ensureCtx = () => {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume?.().catch?.(() => {});
      return ctx;
    }
    const Ctx = win?.AudioContext || win?.webkitAudioContext;
    if (!Ctx) return null;
    try {
      ctx = new Ctx();
      noiseBuf = makeNoiseBuffer(ctx, 0.9);
      return ctx;
    } catch {
      return null;
    }
  };

  const checkMuted = () => Boolean(muted || (typeof isMuted === 'function' && isMuted()));

  const synthHydraulicFlipper = (c, now, durSec = 0.85) => {
    const osc = c.createOscillator();
    const filt = c.createBiquadFilter();
    const gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.linearRampToValueAtTime(84, now + durSec * 0.6);
    osc.frequency.linearRampToValueAtTime(58, now + durSec);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(240, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
    osc.connect(filt); filt.connect(gain); gain.connect(c.destination);
    osc.start(now); osc.stop(now + durSec + 0.02);
  };

  const synthTwistlockClack = (c, now, soft = false) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(soft ? 460 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(soft ? 140 : 115, now + 0.09);
    gain.gain.setValueAtTime(soft ? 0.055 : 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(now); osc.stop(now + 0.13);
  };

  const synthAirSuspensionHiss = (c, now, massKg = 24000) => {
    const massRatio = Math.max(0.25, Math.min(1.0, (Number(massKg) || 24000) / 35000));
    // 1. Heavy structural touchdown thump scaled to cargo mass
    const thump = c.createOscillator();
    const tGain = c.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(72 - massRatio * 24, now);
    thump.frequency.exponentialRampToValueAtTime(28, now + 0.24);
    tGain.gain.setValueAtTime(0.05 + massRatio * 0.09, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    thump.connect(tGain); tGain.connect(c.destination);
    thump.start(now); thump.stop(now + 0.28);

    // 2. Pneumatic air-bag pressure release hiss
    if (noiseBuf) {
      const src = c.createBufferSource();
      const bp = c.createBiquadFilter();
      const nGain = c.createGain();
      src.buffer = noiseBuf;
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(2200, now); bp.Q.setValueAtTime(1.4, now);
      nGain.gain.setValueAtTime(0.001, now + 0.05);
      nGain.gain.linearRampToValueAtTime(0.038 * massRatio, now + 0.14);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.72);
      src.connect(bp); bp.connect(nGain); nGain.connect(c.destination);
      src.start(now + 0.05); src.stop(now + 0.75);
    }
  };

  const synthSlingTensionCreak = (c, now) => {
    const osc = c.createOscillator();
    const bp = c.createBiquadFilter();
    const gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.linearRampToValueAtTime(260, now + 0.28);
    bp.type = 'bandpass'; bp.frequency.setValueAtTime(920, now); bp.Q.setValueAtTime(4.5, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    osc.connect(bp); bp.connect(gain); gain.connect(c.destination);
    osc.start(now); osc.stop(now + 0.36);
  };

  const synthInterlockWarnBeep = (c, now) => {
    [0, 0.18].forEach((off) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now + off);
      gain.gain.setValueAtTime(0.045, now + off);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + off + 0.12);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(now + off); osc.stop(now + off + 0.13);
    });
  };

  const synthSteelBolsterGraze = (c, now) => {
    if (noiseBuf) {
      const src = c.createBufferSource();
      const bp = c.createBiquadFilter();
      const gain = c.createGain();
      src.buffer = noiseBuf;
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(1450, now); bp.Q.setValueAtTime(5.2, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      src.connect(bp); bp.connect(gain); gain.connect(c.destination);
      src.start(now); src.stop(now + 0.26);
    }
    const ring = c.createOscillator();
    const rGain = c.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(310, now);
    ring.frequency.exponentialRampToValueAtTime(185, now + 0.18);
    rGain.gain.setValueAtTime(0.045, now);
    rGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.20);
    ring.connect(rGain); rGain.connect(c.destination);
    ring.start(now); ring.stop(now + 0.21);
  };

  const synthLandingPinSeat = (c, now) => {
    [0, 0.026, 0.054, 0.082].forEach((off, idx) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + idx * 35, now + off);
      osc.frequency.exponentialRampToValueAtTime(165, now + off + 0.045);
      gain.gain.setValueAtTime(0.055, now + off);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + off + 0.055);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(now + off); osc.stop(now + off + 0.06);
    });
  };

  const play = (cueId, opts = {}) => {
    if (!VALID_CUES.includes(cueId)) return false;
    playHistory.push({ cueId, muted: checkMuted(), t: Date.now() });
    if (playHistory.length > 40) playHistory.shift();
    if (checkMuted()) return false;
    const c = ensureCtx();
    if (!c) return false;
    const now = c.currentTime;
    try {
      if (cueId === 'hydraulic_flipper') synthHydraulicFlipper(c, now, opts.durSec || 0.85);
      else if (cueId === 'twistlock_clack') synthTwistlockClack(c, now, Boolean(opts.soft));
      else if (cueId === 'air_suspension_hiss') synthAirSuspensionHiss(c, now, opts.massKg || 24000);
      else if (cueId === 'sling_tension_creak') synthSlingTensionCreak(c, now);
      else if (cueId === 'interlock_warn_beep') synthInterlockWarnBeep(c, now);
      else if (cueId === 'steel_bolster_graze') synthSteelBolsterGraze(c, now);
      else if (cueId === 'landing_pin_seat') synthLandingPinSeat(c, now);
      return true;
    } catch {
      return false;
    }
  };

  return {
    play,
    setMuted: (flag) => { muted = Boolean(flag); },
    isMuted: () => checkMuted(),
    getSupportedCues: () => VALID_CUES,
    getPlayHistory: () => [...playHistory],
    destroy: () => { try { ctx?.close?.(); } catch {} ctx = null; noiseBuf = null; }
  };
}
