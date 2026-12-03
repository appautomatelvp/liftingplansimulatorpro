// @purpose: Điểm khởi tạo chế độ trình diễn 3D Demo khớp nhịp nhạc và gắn API window.SafeLiftDemo
import { createDemoDirector } from './DemoDirector.js';
import { createDemoHudOverlay } from './DemoHudOverlay.js';

export function installDemoModeController({ runtime = null, doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null } = {}) {
  if (win?.SafeLiftDemo) return win.SafeLiftDemo;

  let overlay = null;
  const director = createDemoDirector({
    runtime,
    onStateChange: (st) => overlay?.syncState?.(st),
    onUpdate: (info) => overlay?.syncFrame?.(info)
  });

  if (doc) {
    overlay = createDemoHudOverlay({ director, doc, win });
  }

  const api = {
    ...director,
    destroy() {
      director.stop({ restore: false });
      overlay?.destroy?.();
      if (win && win.SafeLiftDemo === api) delete win.SafeLiftDemo;
    }
  };

  if (win) win.SafeLiftDemo = api;
  return api;
}
