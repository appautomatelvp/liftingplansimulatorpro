// @purpose: Kiểm định E2E v8.5 @ 1920x1080 — độ tương phản WCAG AA (>=4.5:1) Dark Studio & Light CAD, đồng nhất chiều cao nút, 0px chồng lấn, giảm >=30% nút & ẩn/hiện ngữ cảnh
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const OUT_DIR = path.resolve('artifacts/v85_ui_audit');

const measureUiAudit = async (page) => page.evaluate(() => {
  const parseRgba = (str) => {
    const m = String(str || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?/i);
    return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
  };
  const blend = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1
  });
  const relLum = ({ r, g, b }) => {
    const f = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (c1, c2) => {
    const l1 = relLum(c1), l2 = relLum(c2);
    return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
  };
  const isLight = document.body.classList.contains('theme-light-cad');
  const rootBg = isLight ? { r: 255, g: 255, b: 255, a: 1 } : { r: 15, g: 23, b: 42, a: 1 };

  const resolveEffectiveBg = (el) => {
    const chain = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const c = parseRgba(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0.01) chain.unshift(c);
      if (c && c.a >= 0.99) break;
      cur = cur.parentElement;
    }
    return chain.reduce((acc, layer) => blend(layer, acc), rootBg);
  };
  const isVis = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  };

  // 1. Contrast audit on visible HUD readouts, top-bar stats & buttons across 3 bars
  const targets = [
    ...document.querySelectorAll('#top-bar button, #sl-smart-rigging-dock button, #bottom-dock-bar button'),
    ...document.querySelectorAll('#dock-hud .hud-label, #dock-hud .hud-val, #dock-hud #hud-risk, #dock-hud .hud-toggle-btn'),
    ...document.querySelectorAll('#top-net-load, #top-rig-load, #top-gross-load, #num-hook-y')
  ].filter(isVis);

  const lowContrast = [];
  for (const el of targets) {
    const txt = (el.tagName === 'INPUT' ? el.value : (el.innerText || el.textContent || '')).trim();
    if (!txt || /^[\p{Emoji}\p{Symbol}\s▾▸▼]+$/u.test(txt)) continue;
    const fg = parseRgba(getComputedStyle(el).color);
    if (!fg) continue;
    const bg = resolveEffectiveBg(el);
    const ratio = contrast(fg.a < 1 ? blend(fg, bg) : fg, bg);
    if (ratio < 4.5) {
      lowContrast.push({ id: el.id || el.className.slice(0, 32), txt: txt.slice(0, 24), ratio, fg, bg });
    }
  }

  // 2. Button height uniformity per bar
  const barHeights = (sel) => {
    const hs = [...document.querySelectorAll(`${sel} button`)].filter(isVis).map((b) => Math.round(b.getBoundingClientRect().height));
    return hs.length ? { count: hs.length, min: Math.min(...hs), max: Math.max(...hs), spread: Math.max(...hs) - Math.min(...hs) } : { count: 0, min: 0, max: 0, spread: 0 };
  };
  const topH = barHeights('#top-bar');
  const smartH = barHeights('#sl-smart-rigging-dock');
  const bottomH = barHeights('#bottom-dock-bar');
  const hudBtns = [...document.querySelectorAll('#dock-hud button')].filter(isVis).length;
  const totalVisibleButtons = topH.count + smartH.count + bottomH.count + hudBtns;

  // 3. Zero-overlap between smart dock & bottom dock
  const sEl = document.getElementById('sl-smart-rigging-dock');
  const bEl = document.getElementById('bottom-dock-bar');
  const sVis = isVis(sEl);
  const sRect = sEl?.getBoundingClientRect();
  const bRect = bEl?.getBoundingClientRect();
  const dockOverlapPx = sVis && bRect ? Math.max(0, Math.round(sRect.bottom - bRect.top)) : 0;

  return {
    isLight, totalVisibleButtons, topH, smartH, bottomH, smartVisible: sVis, dockOverlapPx, lowContrast,
    topTrailerBtnVisible: isVis(document.getElementById('btn-top-trailer-locks')),
    stsButtonsVisible: [...document.querySelectorAll('#sl-smart-rigging-dock [data-smart-toggle], #sl-smart-rigging-dock [data-smart-cycle]')].filter(isVis).length,
    trailerButtonsVisible: [...document.querySelectorAll('[data-trailer-lock-btn], [data-trailer-corners-btn]')].filter(isVis).length,
    isoVariantText: isVis(document.querySelector('[data-dock-iso-variant]')) ? document.querySelector('[data-dock-iso-variant]').textContent.trim() : ''
  };
});

test.describe('SafeLift3D v8.5 — Smart UI Consolidation & WCAG AA Contrast @ 1920x1080', () => {
  test('1. Dark Studio, Light CAD, Trailer+STS, Yard+Bridle, ISO Contextual & 4 Audit Screenshots', async ({ page }) => {
    test.setTimeout(90000);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi&cargo=container40hc&iso=45G1&beam=container_spreader&stsAttach=direct', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForSelector('#btn-top-lab-menu', { state: 'visible', timeout: 15000 });
    await page.waitForFunction(() => {
      const sp = document.getElementById('app-loading-screen');
      if (!sp) return true;
      const cs = getComputedStyle(sp);
      return sp.classList.contains('loaded') || cs.display === 'none' || parseFloat(cs.opacity) < 0.05;
    }, { timeout: 15000 });
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      if (document.getElementById('right-side-drawer')?.classList.contains('drawer-open')) {
        document.getElementById('btn-close-drawer')?.click();
      }
      window.__SAFELIFT_UI_CONSOLIDATOR__?.sync?.();
      window.__SAFELIFT_SMART_DOCK__?.positionDockAboveBottomBar?.();
    });
    await page.waitForTimeout(250);

    // 01. DARK STUDIO (Default STS, no trailer)
    const dark = await measureUiAudit(page);
    await page.screenshot({ path: path.join(OUT_DIR, '01_dark_studio.png'), animations: 'disabled' });
    expect(dark.lowContrast, `Dark Studio low contrast: ${JSON.stringify(dark.lowContrast)}`).toEqual([]);
    expect(dark.topH.spread).toBeLessThanOrEqual(2);
    expect(dark.smartH.spread).toBeLessThanOrEqual(2);
    expect(dark.bottomH.spread).toBeLessThanOrEqual(2);
    expect(dark.dockOverlapPx).toBe(0);
    expect(dark.topTrailerBtnVisible).toBe(false);
    expect(dark.trailerButtonsVisible).toBe(0);
    expect(dark.totalVisibleButtons).toBeLessThanOrEqual(22); // Baseline 32 -> >=31% reduction

    // 02. LIGHT CAD (WCAG AA >=4.5:1, zero yellow-on-white)
    await page.click('#btn-quick-studio-theme');
    await page.waitForTimeout(250);
    const light = await measureUiAudit(page);
    await page.screenshot({ path: path.join(OUT_DIR, '02_light_cad.png'), animations: 'disabled' });
    expect(light.isLight).toBe(true);
    expect(light.lowContrast, `Light CAD low contrast: ${JSON.stringify(light.lowContrast)}`).toEqual([]);
    expect(light.dockOverlapPx).toBe(0);

    // Back to Dark Studio for Trailer + STS & Yard + Bridle
    await page.click('#btn-quick-studio-theme');
    await page.waitForTimeout(200);

    // 03. TRAILER + STS (Contextual STS + Trailer locks active, 0px overlap, 0 top duplicate)
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.beamType = 'container_spreader';
      st.transportMode = 'trailer_to_trailer';
      st.transportTrailerAId = 'SKELETON_40FT_STRAIGHT';
      rt.api.rebuildCargoAndRig?.(true);
      rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      window.__SAFELIFT_SMART_DOCK__?.sync?.();
      window.__SAFELIFT_UI_CONSOLIDATOR__?.sync?.();
    });
    await page.waitForTimeout(300);
    const trSts = await measureUiAudit(page);
    await page.screenshot({ path: path.join(OUT_DIR, '03_trailer_sts.png'), animations: 'disabled' });
    expect(trSts.lowContrast).toEqual([]);
    expect(trSts.smartVisible).toBe(true);
    expect(trSts.stsButtonsVisible).toBe(3);
    expect(trSts.trailerButtonsVisible).toBeGreaterThanOrEqual(2);
    expect(trSts.topTrailerBtnVisible).toBe(false);
    expect(trSts.dockOverlapPx).toBe(0);
    expect(trSts.totalVisibleButtons).toBeLessThanOrEqual(24); // Baseline 36 -> >=33% reduction

    // 04. YARD + BRIDLE (No trailer, no STS -> smart dock hidden completely!)
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none';
      st.beamType = 'none';
      rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      rt.api.rebuildCargoAndRig?.(true);
      window.__SAFELIFT_SMART_DOCK__?.sync?.();
      window.__SAFELIFT_UI_CONSOLIDATOR__?.sync?.();
    });
    await page.waitForTimeout(300);
    const yard = await measureUiAudit(page);
    await page.screenshot({ path: path.join(OUT_DIR, '04_yard_bridle.png'), animations: 'disabled' });
    expect(yard.lowContrast).toEqual([]);
    expect(yard.smartVisible).toBe(false);
    expect(yard.stsButtonsVisible).toBe(0);
    expect(yard.trailerButtonsVisible).toBe(0);
    expect(yard.totalVisibleButtons).toBeLessThanOrEqual(18); // Baseline 29 -> >=38% reduction

    // 05. Contextual Flat Rack (42P3) + Consolidated Lab Popover check
    await page.evaluate(() => {
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3', { variant: 'erected' });
      window.__SAFELIFT_UI_CONSOLIDATOR__?.sync?.();
    });
    await page.waitForTimeout(200);
    const fr = await measureUiAudit(page);
    expect(fr.smartVisible).toBe(true);
    expect(fr.isoVariantText).toMatch(/Gập Vách|Fold Walls/i);

    await page.click('#btn-top-lab-menu');
    await expect(page.locator('#sl-lab-popover')).toHaveClass(/is-open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#sl-lab-popover')).not.toHaveClass(/is-open/);

    console.log('[v8.5-UI-AUDIT]', JSON.stringify({
      darkBtns: dark.totalVisibleButtons, lightBtns: light.totalVisibleButtons,
      trStsBtns: trSts.totalVisibleButtons, yardBtns: yard.totalVisibleButtons,
      topSpread: dark.topH.spread, smartSpread: dark.smartH.spread, bottomSpread: dark.bottomH.spread
    }));
    expect(errors).toEqual([]);
  });
});
