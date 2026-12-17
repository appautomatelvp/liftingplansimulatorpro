// @purpose: Giao diện thanh Cinema Demo HUD Full-Track 8 Hồi (sóng EQ 8 cột, đồng hồ MM:SS / MM:SS, 8 nút nhảy nhanh Hồi 1..8, ghi công "Freaky" — Aylex & Esc)
import { getDemoAudioCredit } from '../../core/EngineeringDisclaimer.js';

function isViLang(win) {
  try {
    const lang = win?.SafeLift?.i18n?.getLang?.()
      || win?.__LIFTING_RUNTIME__?.state?.lang
      || win?.__SAFELIFT_BOOT_LANG__
      || 'vi';
    return lang !== 'en';
  } catch {
    return true;
  }
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function createDemoHudOverlay({ director, doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null } = {}) {
  if (!doc || !director) {
    return { syncState() {}, syncFrame() {}, destroy() {} };
  }

  let hudEl = doc.getElementById('demo-cinema-hud');
  if (!hudEl) {
    hudEl = doc.createElement('div');
    hudEl.id = 'demo-cinema-hud';
    hudEl.setAttribute('role', 'region');
    hudEl.setAttribute('aria-label', 'Cinematic 3D Demo');
    hudEl.innerHTML = `
      <div class="demo-hud-top">
        <div class="demo-hud-caption-wrap">
          <span class="demo-live-badge">CINEMA DEMO</span>
          <span id="demo-archetype-badge" class="demo-archetype-badge"></span>
          <span id="demo-caption-text" class="demo-caption-text"></span>
        </div>
        <div class="demo-eq-bars" id="demo-eq-bars" aria-hidden="true">
          <span class="demo-eq-bar"></span><span class="demo-eq-bar"></span>
          <span class="demo-eq-bar"></span><span class="demo-eq-bar"></span>
          <span class="demo-eq-bar"></span><span class="demo-eq-bar"></span>
          <span class="demo-eq-bar"></span><span class="demo-eq-bar"></span>
        </div>
        <span id="demo-time-label" class="demo-time-label">00:00 / 02:45</span>
        <div class="demo-hud-controls">
          <button id="btn-demo-cycle-archetype" type="button" class="pendant-btn !py-0.5 !px-2 text-[10px] font-bold">🎲 Đổi Góc</button>
          <button id="btn-demo-pause" type="button" class="pendant-btn !py-0.5 !px-2 text-[10px] font-bold">⏸</button>
          <button id="btn-demo-mute" type="button" class="pendant-btn !py-0.5 !px-2 text-[10px] font-bold">🔊</button>
          <button id="btn-demo-stop" type="button" class="pendant-btn red !py-0.5 !px-2 text-[10px] font-bold">⏹ Esc</button>
        </div>
      </div>
      <div class="demo-progress-track"><div id="demo-progress-fill" class="demo-progress-fill"></div></div>
      <div id="demo-chapters-row" class="demo-chapters-row"></div>
      <div id="demo-music-credit" class="demo-music-credit"></div>
    `;
    doc.body?.appendChild(hudEl);
  }

  const topBtn = doc.getElementById('btn-start-demo');
  const captionEl = doc.getElementById('demo-caption-text');
  const timeEl = doc.getElementById('demo-time-label');
  const progressFill = doc.getElementById('demo-progress-fill');
  const chaptersRow = doc.getElementById('demo-chapters-row');
  const pauseBtn = doc.getElementById('btn-demo-pause');
  const muteBtn = doc.getElementById('btn-demo-mute');
  const stopBtn = doc.getElementById('btn-demo-stop');
  const archBtn = doc.getElementById('btn-demo-cycle-archetype');
  const archBadge = doc.getElementById('demo-archetype-badge');
  const creditEl = doc.getElementById('demo-music-credit');
  const eqBars = Array.from(doc.querySelectorAll('#demo-eq-bars .demo-eq-bar'));

  let chapterBtns = [], renderedChapters = null, lastClockTxt = '';
  let lastState = { active: false, paused: false, muted: false, audioMode: 'music', chapterIndex: 0, cue: null };

  const renderChapterButtons = (chapters) => {
    if (!chaptersRow) return;
    const vi = isViLang(win);
    chaptersRow.innerHTML = '';
    chapterBtns = (chapters || []).map((ch, idx) => {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'demo-chapter-pill';
      btn.textContent = vi ? ch.vi : ch.en;
      btn.addEventListener('click', () => director.jumpToChapter(idx));
      chaptersRow.appendChild(btn);
      return btn;
    });
  };
  renderedChapters = director.getChapters();
  renderChapterButtons(renderedChapters);

  const syncTopButton = () => {
    if (!topBtn) return;
    const vi = isViLang(win);
    topBtn.classList.toggle('is-demo-running', lastState.active);
    topBtn.setAttribute('aria-pressed', String(lastState.active));
    const labelSpan = topBtn.querySelector('[data-demo-label]');
    if (labelSpan) {
      labelSpan.textContent = lastState.active
        ? (vi ? 'Dừng Demo' : 'Stop Demo')
        : 'Demo';
    }
  };

  const syncState = (st) => {
    lastState = { ...lastState, ...st };
    const vi = isViLang(win);
    const nextKey = Array.isArray(st?.chapters) ? st.chapters.map((c) => c.vi || c.en).join('|') : '';
    const prevKey = Array.isArray(renderedChapters) ? renderedChapters.map((c) => c.vi || c.en).join('|') : '';
    if (st?.chapters && nextKey !== prevKey) {
      renderedChapters = st.chapters;
      renderChapterButtons(renderedChapters);
    }
    hudEl.classList.toggle('is-visible', Boolean(lastState.active));
    syncTopButton();
    if (captionEl && lastState.cue) {
      captionEl.textContent = vi ? lastState.cue.vi : lastState.cue.en;
    }
    if (pauseBtn) {
      pauseBtn.textContent = lastState.paused ? (vi ? '▶ Tiếp' : '▶ Play') : (vi ? '⏸ Tạm dừng' : '⏸ Pause');
    }
    if (muteBtn) {
      const mode = lastState.audioMode || (lastState.muted ? 'muted' : 'music');
      muteBtn.textContent = mode === 'muted' ? '🔇' : (mode === 'cc0' ? '⚙️ CC0' : '🔊');
      muteBtn.title = vi
        ? 'Chuyển chế độ âm thanh: Nhạc nền Aylex / Âm CC0 Web Audio / Tắt tiếng'
        : 'Switch audio mode: Aylex Music / CC0 Web Audio / Mute';
    }
    if (creditEl) {
      const mode = lastState.audioMode || (lastState.muted ? 'muted' : 'music');
      if (mode === 'cc0') {
        creditEl.textContent = vi
          ? '⚙️ Âm thanh tổng hợp thuần Web Audio (CC0 — Sạch thương mại Enterprise)'
          : '⚙️ Procedural Web Audio Pulse (CC0 — Enterprise Commercial Safe)';
      } else if (mode === 'muted') {
        creditEl.textContent = vi ? '🔇 Đã tắt nhạc Demo · ' + getDemoAudioCredit('vi') : '🔇 Demo audio muted · ' + getDemoAudioCredit('en');
      } else {
        creditEl.textContent = `🎵 ${getDemoAudioCredit(vi ? 'vi' : 'en')}`;
      }
    }
    if (stopBtn) {
      stopBtn.textContent = vi ? '⏹ Thoát (Esc)' : '⏹ Exit (Esc)';
    }
    const arch = lastState.archetype || director.getActiveArchetype?.();
    if (archBadge && arch) {
      archBadge.textContent = vi ? arch.labelVi : arch.labelEn;
    }
    if (archBtn) {
      archBtn.textContent = vi ? '🎲 Đổi Góc Đạo Diễn' : '🎲 Switch Director';
      archBtn.title = vi ? 'Chuyển sang kịch bản đạo diễn tiếp theo trong 6 phong cách Studio' : 'Cycle through 6 Studio Director Archetypes';
    }
    chapterBtns.forEach((b, i) => b.classList.toggle('active', i === lastState.chapterIndex));
  };

  const syncFrame = (info) => {
    if (!lastState.active || !info) return;
    if (progressFill) progressFill.style.transform = `scaleX(${Math.max(0, Math.min(1, info.progress)).toFixed(4)})`;
    if (timeEl) {
      const nextClock = `${formatClock(info.timeSec)} / ${formatClock(info.durationSec)}`;
      if (nextClock !== lastClockTxt) { lastClockTxt = nextClock; timeEl.textContent = nextClock; }
    }
    if (captionEl && info.sopCaption && captionEl.textContent !== info.sopCaption) captionEl.textContent = info.sopCaption;
    hudEl.classList.toggle('beat-hit', Boolean(info.beatPulse > 0.45));
    if (info.bars && eqBars.length) {
      for (let i = 0; i < eqBars.length; i++) {
        const pct = Math.max(14, Math.min(100, Math.round((info.bars[i] || 0) * 100)));
        eqBars[i].style.transform = `scaleY(${(pct / 100).toFixed(2)})`;
      }
    }
  };

  const onTopClick = () => director.toggle();
  const onPauseClick = () => director.togglePause();
  const onMuteClick = () => (typeof director.cycleAudioMode === 'function' ? director.cycleAudioMode() : director.toggleMute());
  const onStopClick = () => director.stop({ restore: true });
  const onArchClick = () => director.cycleArchetype?.();
  const onKeyDown = (ev) => {
    if (ev?.key === 'Escape' && director.isActive()) {
      ev.preventDefault?.();
      director.stop({ restore: true });
    }
  };
  const onLangChange = () => {
    renderedChapters = director.getChapters();
  renderChapterButtons(renderedChapters);
    syncState(lastState);
  };

  topBtn?.addEventListener('click', onTopClick);
  pauseBtn?.addEventListener('click', onPauseClick);
  muteBtn?.addEventListener('click', onMuteClick);
  stopBtn?.addEventListener('click', onStopClick);
  archBtn?.addEventListener('click', onArchClick);
  doc.addEventListener?.('keydown', onKeyDown);
  win?.addEventListener?.('safelift:language-changed', onLangChange);

  syncTopButton();

  return {
    syncState,
    syncFrame,
    destroy() {
      topBtn?.removeEventListener('click', onTopClick);
      pauseBtn?.removeEventListener('click', onPauseClick);
      muteBtn?.removeEventListener('click', onMuteClick);
      stopBtn?.removeEventListener('click', onStopClick);
      archBtn?.removeEventListener('click', onArchClick);
      doc.removeEventListener?.('keydown', onKeyDown);
      win?.removeEventListener?.('safelift:language-changed', onLangChange);
      hudEl?.remove?.();
    }
  };
}
