// @purpose: Time-sliced async prewarmer and shader compiler yielding safely across rAF frames to prevent UI freezes

export function nextAnimationFrame(timeoutMs = 24) {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = setTimeout(done, Math.max(4, Number(timeoutMs) || 24));
    if (typeof requestAnimationFrame === 'function') {
      try {
        requestAnimationFrame(() => { clearTimeout(timer); done(); });
      } catch (_) {
        // Fallback timer already armed.
      }
    }
  });
}

export async function runTimeSlicedPipeline(tasks = [], { onProgress = null, yieldEvery = 1 } = {}) {
  const list = Array.isArray(tasks) ? tasks : [];
  const total = list.length;
  const stride = Math.max(1, Math.floor(Number(yieldEvery) || 1));
  const results = [];

  for (let i = 0; i < total; i++) {
    const item = list[i];
    const fn = typeof item === 'function' ? item : item?.run;
    const phase = typeof item === 'object' ? (item.phase || 'mesh') : 'mesh';
    const pct = total > 0 ? Math.round(((i + 0.5) / total) * 90) + 5 : 100;
    if (typeof onProgress === 'function') {
      onProgress({ index: i, total, pct, phase, label: item?.label || '' });
    }
    const res = typeof fn === 'function' ? await fn() : undefined;
    results.push(res);
    if ((i + 1) % stride === 0 || i === total - 1) {
      await nextAnimationFrame();
    }
  }
  return results;
}

export function supportsParallelShaderCompile(renderer) {
  const gl = renderer?.getContext?.();
  if (!gl || typeof gl.getSupportedExtensions !== 'function') return true;
  const exts = gl.getSupportedExtensions();
  return Array.isArray(exts) && exts.includes('KHR_parallel_shader_compile');
}

export async function compileSceneShadersAsync(renderer, scene, camera, onProgress = null) {
  if (!renderer || !scene || !camera) return { compiled: false, usedAsync: false };
  if (typeof onProgress === 'function') {
    onProgress({ phase: 'pbr', pct: 86 });
  }
  let usedAsync = false;
  let compiled = false;
  try {
    if (typeof renderer.compileAsync === 'function' && supportsParallelShaderCompile(renderer)) {
      await renderer.compileAsync(scene, camera);
      usedAsync = true;
      compiled = true;
    } else if (typeof renderer.compile === 'function') {
      await nextAnimationFrame();
      renderer.compile(scene, camera);
      compiled = true;
    }
  } catch (_) {
    try {
      if (typeof renderer.compile === 'function') {
        renderer.compile(scene, camera);
        compiled = true;
      }
    } catch (_) {
      compiled = false;
    }
  }
  await nextAnimationFrame();
  if (typeof onProgress === 'function') {
    onProgress({ phase: 'ready', pct: 100 });
  }
  return { compiled, usedAsync };
}

export function emitLoadingSignal(action, detail = {}) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function' || typeof CustomEvent !== 'function') return;
  try {
    window.dispatchEvent(new CustomEvent('safelift:loader', { detail: { action, ...detail } }));
  } catch (_) {
    // Ignore restricted CustomEvent hosts in unit tests.
  }
}
