// @purpose: Cấu hình Vite đa trang (MPA), bundle virtual:lifting-sim và dev middleware SPA / /api/visits
import { defineConfig, loadEnv } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateDeploymentEnvironment } from './src/saas/deployment_environment.js';

async function loadManifestParts() {
  const manifestPath = path.resolve('src/sim/manifest.js');
  // Cache-bust ESM import so manifest edits (new SIM_PARTS) apply without restart.
  const mod = await import(`${pathToFileURL(manifestPath).href}?t=${Date.now()}`);
  return {
    SIM_PARTS: mod.SIM_PARTS,
    SIM_PARTS_HEADLESS: mod.SIM_PARTS_HEADLESS
  };
}

function liftingSim() {
  const virtualId = '\0virtual:lifting-sim';

  return {
    name: 'lifting-sim',
    resolveId(id) {
      if (id === 'virtual:lifting-sim') return virtualId;
    },
    async load(id) {
      if (id !== virtualId) return null;
      // Always re-read manifest so newly added parts (e.g. weather_fx.js) are
      // picked up without requiring a full Vite restart.
      const m = await loadManifestParts();
      const partsCache = m.SIM_PARTS;
      const dir = path.resolve('src/sim');
      for (const file of partsCache) this.addWatchFile(path.join(dir, file));
      this.addWatchFile(path.resolve('src/sim/manifest.js'));

      const missing = partsCache.filter((file) => !fs.existsSync(path.join(dir, file)));
      if (missing.length) {
        throw new Error(`[lifting-sim] Missing SIM_PARTS: ${missing.join(', ')}`);
      }

      const body = partsCache
        .map((file) => fs.readFileSync(path.join(dir, file), 'utf8'))
        .join('\n');

      return [
        'export function attachSimBundle(deps) {',
        '  const THREE = deps.THREE;',
        '  const CANNON = deps.CANNON;',
        '  const CAE = deps.CAE;',
        '  const GFX = deps.GFX;',
        '  const RIG = deps.RIG;',
        '  const XPBDCableDynamics = deps.XPBDCableDynamics;',
        '  const runtime = deps.runtime || null;',
        '  const autoBoot = deps.autoBoot !== false;',
        body,
        '  const api = {',
        '    getState: () => (typeof state !== "undefined" ? state : null),',
        '    getPhy: () => (typeof phy !== "undefined" ? phy : null),',
        '    getRigSpec: typeof getRigSpec === "function" ? () => getRigSpec() : null,',
        '    getCurrentLiftPlanSummary: typeof getCurrentLiftPlanSummary === "function" ? getCurrentLiftPlanSummary : null,',
        '    bootSimulator: typeof bootSimulator === "function" ? bootSimulator : null,',
        '    pretensionRig: typeof pretensionRig === "function" ? pretensionRig : null,',
        '    stepPhysicsEngine: typeof stepPhysicsEngine === "function" ? stepPhysicsEngine : null,',
        '    updateSceneAndTelemetry: typeof updateSceneAndTelemetry === "function" ? updateSceneAndTelemetry : null,',
        '    rebuildCargoAndRig: typeof rebuildCargoAndRig === "function" ? rebuildCargoAndRig : null,',
        '    beginSmoothSetDown: typeof beginSmoothSetDown === "function" ? beginSmoothSetDown : null,',
        '    finishSmoothSetDown: typeof finishSmoothSetDown === "function" ? finishSmoothSetDown : null,',
        '    resetToInitialPreLiftState: typeof resetToInitialPreLiftState === "function" ? resetToInitialPreLiftState : null,',
        '    resetAllToFactoryDefaults: typeof resetAllToFactoryDefaults === "function" ? resetAllToFactoryDefaults : null,',
        '    autoPositionHookForLift: typeof autoPositionHookForLift === "function" ? autoPositionHookForLift : null',
        '  };',
        '  if (runtime) {',
        '    runtime.state = api.getState();',
        '    runtime.phy = api.getPhy();',
        '    runtime.api = api;',
        '  }',
        '  if (autoBoot && typeof bootSimulator === "function") {',
        '    if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", bootSimulator);',
        '    else bootSimulator();',
        '  }',
        '  return api;',
        '}'
      ].join('\n');
    }
  };
}

function resolveMultiPageInputs() {
  const candidates = {
    main: 'index.html',
    vi: 'vi/index.html',
    app: 'app/index.html',
    studio: 'studio/index.html',
    academy: 'academy/index.html',
    academy_vi: 'vi/cam-nang/index.html',
    gallery: 'gallery/index.html',
    gallery_vi: 'vi/thu-vien-mau/index.html',
    tool_sling_en: 'tools/sling-tension-calculator/index.html',
    tool_wll_en: 'tools/rigging-wll-lookup/index.html',
    tool_ground_en: 'tools/ground-bearing-pressure/index.html',
    tool_cog_en: 'tools/cog-asymmetric-lift/index.html',
    tool_sling_vi: 'vi/cong-cu/tinh-luc-cang-cap/index.html',
    tool_wll_vi: 'vi/cong-cu/tra-tai-trong-cap-xich-ma-ni/index.html',
    tool_ground_vi: 'vi/cong-cu/tinh-ap-luc-nen-chan-chong-cau/index.html',
    tool_cog_vi: 'vi/cong-cu/kiem-tra-lech-trong-tam-cog/index.html'
  };
  const inputs = {};
  for (const [key, rel] of Object.entries(candidates)) {
    const abs = path.resolve(rel);
    if (fs.existsSync(abs)) inputs[key] = abs;
  }
  return inputs;
}

function appSpaFallback() {
  const devVisits = { totalSiteVisits: 0, totalStudioEntries: 0, todayVisits: 0 };
  return {
    name: 'safelift-app-spa-fallback',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '/';
        const clean = url.split('?')[0];
        if (clean === '/api/visits') {
          const reply = () => {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, ...devVisits, wau7d: devVisits.todayVisits, mau30d: devVisits.todayVisits, source: 'vite-dev' }));
          };
          if (req.method === 'POST') {
            let body = '';
            req.on('data', (c) => { body += c; });
            req.on('end', () => {
              let scope = 'site';
              try { scope = JSON.parse(body || '{}')?.scope === 'studio' ? 'studio' : 'site'; } catch { /* ignore */ }
              devVisits.totalSiteVisits += 1;
              devVisits.todayVisits += 1;
              if (scope === 'studio') devVisits.totalStudioEntries += 1;
              reply();
            });
            return;
          }
          return reply();
        }
        if (clean === '/studio') {
          const qs = url.includes('?') ? url.slice(url.indexOf('?')) : '';
          req.url = `/studio/index.html${qs}`;
        } else if (clean === '/app' || clean === '/admin' || clean.startsWith('/admin/') || clean.startsWith('/share/')) {
          const qs = url.includes('?') ? url.slice(url.indexOf('?')) : '';
          req.url = `/app/index.html${qs}`;
        }
        next();
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const deployment = validateDeploymentEnvironment({
    environment: env.VITE_APP_ENV || 'development',
    projectId: env.VITE_FIREBASE_PROJECT_ID || ''
  });

  if (!deployment.valid) {
    throw new Error(`[deployment-env] ${deployment.errors.join(' ')}`);
  }

  return {
    plugins: [liftingSim(), appSpaFallback()],
    build: {
      outDir: 'dist',
      sourcemap: mode === 'staging',
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        input: resolveMultiPageInputs(),
        output: {
          manualChunks(id) {
            const norm = id.replace(/\\/g, '/');
            if (norm.includes('/node_modules/three/examples/')) return 'vendor-three-addons';
            if (norm.includes('/node_modules/three/')) return 'vendor-three-core';
            if (norm.includes('/node_modules/cannon-es/')) return 'vendor-cannon';
            if (norm.includes('/node_modules/firebase/') || norm.includes('/node_modules/@firebase/')) return 'vendor-firebase';
            return undefined;
          }
        }
      }
    },
    server: {
      port: 5173
    },
    test: {
      exclude: ['**/node_modules/**', '**/dist/**', '**/e2e/**', '**/docs/**'],
      // Headless physics regression cases run several thousand simulation steps.
      testTimeout: 30000,
      // Avoid over-subscribing the two-core GitHub runner with parallel physics worlds.
      maxWorkers: 2
    }
  };
});
