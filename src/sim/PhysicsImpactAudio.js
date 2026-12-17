// @purpose: Bộ tổng hợp âm thanh va đập vật lý 100% Web Audio CC0 theo chất liệu (thép, tôn, gỗ, bê tông, xích, đứt cáp) & động năng rơi (SafeLift3D v4.2 Pha 3)

const MATERIAL_AUDIO_PROFILE = Object.freeze({
  forged_steel: { baseHz: 118, overtoneHz: 390, decaySec: 0.42, noiseMix: 0.25 },
  sheet_steel: { baseHz: 185, overtoneHz: 520, decaySec: 0.34, noiseMix: 0.42 },
  wood: { baseHz: 92, overtoneHz: 210, decaySec: 0.16, noiseMix: 0.65 },
  concrete: { baseHz: 68, overtoneHz: 145, decaySec: 0.24, noiseMix: 0.72 },
  chain: { baseHz: 1380, overtoneHz: 2450, decaySec: 0.055, noiseMix: 0.45 },
  cable_snap: { baseHz: 1750, overtoneHz: 2900, decaySec: 0.048, noiseMix: 0.85 }
});

let sharedCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  if (sharedCtx.state === 'suspended') sharedCtx.resume().catch(() => {});
  return sharedCtx;
}

function isAudioMuted() {
  try {
    return window?.localStorage?.getItem('lifting_sim_audio_muted') === '1';
  } catch {
    return false;
  }
}

function getMasterVolume() {
  try {
    const v = parseFloat(window?.localStorage?.getItem('lifting_sim_audio_vol') || '0.6');
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.6;
  } catch {
    return 0.6;
  }
}

export function playPhysicsImpactSound({ materialClass = 'forged_steel', velocityMps = 2.0, kineticEnergyJ = 5000 } = {}) {
  if (isAudioMuted()) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  const prof = MATERIAL_AUDIO_PROFILE[materialClass] || MATERIAL_AUDIO_PROFILE.forged_steel;
  const intensity = Math.min(1.0, Math.max(0.12, Math.log10(Math.max(10, kineticEnergyJ)) / 6 + velocityMps * 0.04));
  const vol = getMasterVolume() * intensity * 0.45;
  const now = ctx.currentTime;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + prof.decaySec);
  gain.connect(ctx.destination);

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(prof.baseHz, now);
  osc1.frequency.exponentialRampToValueAtTime(Math.max(30, prof.baseHz * 0.55), now + prof.decaySec);
  osc1.connect(gain);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(prof.overtoneHz, now);
  osc2.frequency.exponentialRampToValueAtTime(prof.overtoneHz * 0.72, now + prof.decaySec * 0.7);
  osc2.connect(gain);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + prof.decaySec + 0.02);
  osc2.stop(now + prof.decaySec + 0.02);
  return true;
}
