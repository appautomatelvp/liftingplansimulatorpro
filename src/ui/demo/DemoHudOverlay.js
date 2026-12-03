// @purpose: Giao diện thanh Cinema Demo HUD (sóng EQ 8 cột theo Bass, phụ đề 7 Hồi song ngữ VI/EN, nút tua nhanh chương, Tạm dừng, Nhạc và Thoát Esc)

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
          <span id="demo-caption-text" class="demo-caption-text"></span>
        </div>
        <div class="demo-eq-bars" id="demo-eq-bars" aria-hidden="true">
          <span class="demo-eq-bar"></span><span class="demo-eq-bar"></span>
          <span class="demo-eq-bar"></span><span class="demo-eq-bar"></span>
          <span class="demo-eq-bar"></span><span class="demo-eq-bar"></span>
          <span class="demo-eq-bar"></span><span class="demo-eq-bar"></span>
        </div>
        <span id="demo-time-label" class="demo-time-label">00:00 / 02:23</span>
        <div class="demo-hud-controls">
          <button id="btn-demo-pause" type="button" class="pendant-btn !py-0.5 !px-2 text-[10px] font-bold">⏸</button>
          <button id="btn-demo-mute" type="button" class="pendant-btn !py-0.5 !px-2 text-[10px] font-bold">🔊</button>
          <button id="btn-demo-stop" type="button" class="pendant-btn red !py-0.5 !px-2 text-[10px] font-bold">⏹ Esc</button>
        </div>
      </div>
      <div class="demo-progress-track"><div id="demo-progress-fill" class="demo-progress-fill"></div></div>
      <div id="demo-chapters-row" class="demo-chapters-row"></div>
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
  const eqBars = Array.from(doc.querySelectorAll('#demo-eq-bars .demo-eq-bar'));

  let chapterBtns = [];
  let lastState = { active: false, paused: false, muted: false, chapterIndex: 0, cue: null };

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
  renderChapterButtons(director.getChapters());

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
    hudEl.classList.toggle('is-visible', Boolean(lastState.active));
    syncTopButton();
    if (captionEl && lastState.cue) {
      captionEl.textContent = vi ? lastState.cue.vi : lastState.cue.en;
    }
    if (pauseBtn) {
      pauseBtn.textContent = lastState.paused ? (vi ? '▶ Tiếp' : '▶ Play') : (vi ? '⏸ Tạm dừng' : '⏸ Pause');
    }
    if (muteBtn) {
      muteBtn.textContent = lastState.muted ? '🔇' : '🔊';
    }
    if (stopBtn) {
      stopBtn.textContent = vi ? '⏹ Thoát (Esc)' : '⏹ Exit (Esc)';
    }
    chapterBtns.forEach((b, i) => b.classList.toggle('active', i === lastState.chapterIndex));
  };

  const syncFrame = (info) => {
    if (!lastState.active || !info) return;
    if (progressFill) progressFill.style.width = `${(info.progress * 100).toFixed(2)}%`;
    if (timeEl) timeEl.textContent = `${formatClock(info.timeSec)} / ${formatClock(info.durationSec)}`;
    hudEl.classList.toggle('beat-hit', Boolean(info.beatPulse > 0.45));
    if (info.bars && eqBars.length) {
      for (let i = 0; i < eqBars.length; i++) {
        const pct = Math.max(14, Math.min(100, Math.round((info.bars[i] || 0) * 100)));
        eqBars[i].style.height = `${pct}%`;
      }
    }
  };

  const onTopClick = () => director.toggle();
  const onPauseClick = () => director.togglePause();
  const onMuteClick = () => director.toggleMute();
  const onStopClick = () => director.stop({ restore: true });
  const onKeyDown = (ev) => {
    if (ev?.key === 'Escape' && director.isActive()) {
      ev.preventDefault?.();
      director.stop({ restore: true });
    }
  };
  const onLangChange = () => {
    renderChapterButtons(director.getChapters());
    syncState(lastState);
  };

  topBtn?.addEventListener('click', onTopClick);
  pauseBtn?.addEventListener('click', onPauseClick);
  muteBtn?.addEventListener('click', onMuteClick);
  stopBtn?.addEventListener('click', onStopClick);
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
      doc.removeEventListener?.('keydown', onKeyDown);
      win?.removeEventListener?.('safelift:language-changed', onLangChange);
      hudEl?.remove?.();
    }
  };
}
