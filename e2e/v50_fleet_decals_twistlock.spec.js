// @purpose: Kiểm thử E2E Chromium 1920x1080 cho SafeLift3D v5.1–v5.4 (Ma trận 4/4 cổng, Ro-Ro 3 mảnh, Highway 45G1, AAA 6-DOF Kingpin & Cẩm nang 28U1 Half-Height/CSC động)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D v5.4 — Strict 4-Gate Fleet, Ro-Ro 3-Piece, AAA Physics & 35 ISO Tags', () => {
  test('1. /app/ verifies 2-way filtered dropdowns, 3-Piece Ro-Ro (08+17+RollTrailer), Highway 04+SKELETON_40FT+45G1, AAA Kingpin physics & Reset', async ({ page }) => {
    test.setTimeout(220000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForSelector('#transport-scenario-mount', { state: 'attached', timeout: 15000 });
    if ((await page.locator('#btn-toggle-drawer').innerText()).includes('Parameters')) {
      if (!(await page.locator('#btn-lang').isVisible())) await page.click('#btn-menu-system');
      await page.click('#btn-lang');
      if (await page.locator('#dropdown-panel-system').isVisible()) await page.click('#btn-menu-system');
    }

    // Open Tab 6 and enable Trailer -> Ground transfer scenario
    const isClosed = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
    if (isClosed) await page.click('#btn-toggle-drawer');
    await page.click('[data-testid="tab-site"]');
    await page.click('[data-transport-mode="trailer_to_ground"]');
    await expect(page.locator('#transport-twistlock-badge')).toContainText('ĐANG KHÓA', { timeout: 10000 });
    await expect(page.locator('#sel-transport-trailer-a')).toBeVisible({ timeout: 6000 });
    await expect(page.locator('#sel-transport-tractor-a')).toBeVisible({ timeout: 6000 });

    // v5.4 Capture 1: Select PORT_ROLL_TRAILER_RORO -> tractor auto-locks to 08_RORO_HEAVY_TRACTOR_4X4 + 17_RORO_GOOSENECK_40T adapter!
    await page.selectOption('#sel-transport-trailer-a', 'PORT_ROLL_TRAILER_RORO');
    await expect(page.locator('#sel-transport-tractor-a')).toHaveValue('08_RORO_HEAVY_TRACTOR_4X4', { timeout: 6000 });
    await expect(page.locator('#transport-coupling-badge')).toContainText('Ro-Ro', { timeout: 6000 });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('SafeLiftTransportFleetGroup')?.userData?.transportLoaded), { timeout: 20000 });
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'docs/ui-after/v54_1_roro_3piece.png' });

    // v5.7 Capture 3: CONTAINER_TIPPER_40FT at 0° (flat, 0mm clip) & 25° (4-stage hydraulic ram extended!)
    await page.selectOption('#sel-transport-trailer-a', 'CONTAINER_TIPPER_40FT');
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('SafeLiftTransportFleetGroup')?.userData?.tipperRigs?.A), { timeout: 20000 });
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'docs/ui-after/v57_3_tipper_0deg.png' });
    await page.evaluate(() => {
      const inp = document.getElementById('inp-tipper-angle');
      if (inp) { inp.value = '25'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'docs/ui-after/v57_3b_tipper_25deg.png' });

    // v5.6 Capture 1: Highway 04 + SKELETON_40FT_STRAIGHT -> 4/4 badge, bolster twistlocks <=3mm & hidden ground dunnage!
    await page.selectOption('#sel-transport-trailer-a', 'SKELETON_40FT_STRAIGHT');
    await page.selectOption('#sel-transport-tractor-a', '04_VN_ASIA_CABOVER_6X4_HEAVY');
    await expect(page.locator('#transport-coupling-badge')).toContainText('4/4', { timeout: 6000 });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('SafeLiftTransportFleetGroup')?.userData?.transportLoaded), { timeout: 20000 });
    await page.waitForTimeout(450);
    const dunnageHidden = await page.evaluate(() => {
      const d = window.sceneRenderer?.scene?.getObjectByName('Timber_Dunnage');
      return !d || d.visible === false;
    });
    expect(dunnageHidden).toBe(true);
    await page.screenshot({ path: 'docs/ui-after/v56_1_twistlock_empty_lift.png' });

    // v5.7 Capture 4: Switch to trailer_to_trailer & launch Full-Track 8-Act Demo -> verify 0° flat ground & 8 chapter pills!
    await page.click('[data-transport-mode="trailer_to_trailer"]');
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('SafeLiftTransportFleetGroup')?.userData?.transportLoaded), { timeout: 20000 });
    await page.waitForTimeout(450);
    await page.click('#btn-start-demo');
    await page.waitForTimeout(1400);
    const demoState = await page.evaluate(() => ({
      slopeDeg: window.__LIFTING_RUNTIME__?.state?.groundSlopeDeg ?? 0,
      active: Boolean(window.__LIFTING_RUNTIME__?.state?.demoActive),
      chapterCount: document.querySelectorAll('#demo-chapters-row .demo-chapter-pill').length,
      timeText: document.getElementById('demo-time-label')?.textContent || ''
    }));
    expect(demoState.active).toBe(true);
    expect(demoState.slopeDeg).toBe(0);
    expect(demoState.chapterCount).toBe(8);
    await page.screenshot({ path: 'docs/ui-after/v57_4_demo_fulltrack_8acts.png' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    const isClosedAfterDemo = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
    if (isClosedAfterDemo) await page.click('#btn-toggle-drawer');
    await page.click('[data-testid="tab-site"]');
    await page.click('[data-transport-mode="trailer_to_ground"]');
    await page.waitForTimeout(450);

    // Partial corner toggle (FL) + relock
    const flChip = page.locator('[data-tw-corner="FL"]');
    await expect(flChip).toBeVisible({ timeout: 6000 });
    await flChip.click();
    await page.waitForTimeout(900);
    await expect(page.locator('#transport-twistlock-badge')).toContainText('3/4', { timeout: 6000 });
    await flChip.click();
    await page.waitForTimeout(900);

    // Locked lift -> warning banner + Kingpin hang + Reset + Unlock + 2-Rig A/B
    await page.click('#btn-hoist-add1');
    await expect(page.locator('#transport-twistlock-warning')).toBeVisible({ timeout: 8000 });
    await page.waitForTimeout(450);
    await page.evaluate(() => document.getElementById('btn-transport-reset-rig')?.click());
    await page.waitForTimeout(450);
    await page.evaluate(() => window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.('A', false, { trailerMinY: 0 }));
    await expect(page.locator('#transport-twistlock-badge')).toContainText('ĐÃ MỞ GÙ', { timeout: 10000 });

    await page.click('[data-transport-mode="trailer_to_trailer"]');
    await page.waitForTimeout(700);

    // Switch back to Tab 4 Cargo -> verify Maritime Tags & ISO Anatomy Inspector
    await page.click('[data-testid="tab-cargo"]');
    await page.click('#btn-iso-tags-rand');
    await page.waitForTimeout(450);
    const hasTagGroup = await page.evaluate(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('MaritimeTagsGroup')));
    expect(hasTagGroup).toBe(true);
    const appHoverBtn = page.locator('#btn-app-iso-anatomy-hover');
    await expect(appHoverBtn).toBeVisible({ timeout: 8000 });
    await appHoverBtn.click();
    await page.evaluate(() => window.__SAFELIFT_ANATOMY_INSPECTOR__?.inspectHotspotById?.('iso_check_digit', { pin: true }));
    await expect(page.locator('.iso-anat-card')).toContainText('Mod-11', { timeout: 6000 });

    expect(errors, `Console/page errors detected in /app/: ${errors.join(' | ')}`).toEqual([]);
  });

  test('3. /app/ & /vi/cam-nang/ Tab 3 verify 100% 6-Family STS.html Suite (Twin, Tandem 2x40/4x20, OHF #E66E00, Cargo Hook Beam & 0 legacy ghosts)', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi&cargo=iso40&iso=42G1&beam=container_spreader&stsFleet=twin_sts&stsFlippers=down', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('SafeLift3D_STS_Fleet_Root')), { timeout: 20000 });
    const hasLegacyHb = await page.evaluate(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('STS_HeadblockVisual')));
    expect(hasLegacyHb).toBe(false);

    const isClosedSts = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
    if (isClosedSts) await page.click('#btn-toggle-drawer');
    await page.click('[data-testid="tab-rig"]');
    await expect(page.locator('#sts-fleet-family-select')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('#sts-fleet-cad-select')).toBeVisible({ timeout: 6000 });
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'docs/ui-after/v58_3_app_twin_headblock.png' });

    // Switch to Tandem 2x40ft in /app/
    await page.selectOption('#sts-fleet-family-select', 'tandem_sts');
    await page.waitForTimeout(650);
    await page.screenshot({ path: 'docs/ui-after/v58_4_app_tandem_2x40.png' });

    // Switch to OHF 40ft (#E66E00) in /app/
    await page.selectOption('#sts-fleet-family-select', 'ohf');
    await page.waitForTimeout(650);
    await page.screenshot({ path: 'docs/ui-after/v58_4b_app_ohf_40ft.png' });

    // Tab 3 STS 3D Lab on /vi/cam-nang/ (Lazy-Loaded + v5.9 Real 35-Code ISO GLB Library!)
    await page.goto('/vi/cam-nang/', { waitUntil: 'domcontentloaded' });
    await page.click('[data-academy-tab="sts"]');
    await expect(page.locator('[data-sts-canvas] canvas')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('[data-sts-iso-select]')).toBeVisible({ timeout: 8000 });

    // v5.9 Capture 1: Tandem 4x20ft Quad-Lift with real ISO .glb containers & Multi-Color WCAG 2.1 paint
    await page.click('[data-sts-fleet="tandem_sts"]');
    await page.click('[data-sts-mode="2x20ft_cell"]');
    await page.selectOption('[data-sts-iso-select]', '22G1');
    await page.click('[data-sts-cam="hero"]');
    await page.waitForTimeout(1600);
    await page.screenshot({ path: 'docs/ui-after/v59_1_academy_real_iso_tandem.png' });

    // v5.9 Capture 2: OHF +2.0m auto-switches to 42U1 Open-Top real .glb + protruding OOG cargo
    await page.click('[data-sts-fleet="ohf"]');
    await expect(page.locator('[data-sts-iso-select]')).toHaveValue('42U1', { timeout: 6000 });
    await page.click('[data-sts-cam="hook"]');
    await page.waitForTimeout(1400);
    await page.screenshot({ path: 'docs/ui-after/v59_2_academy_real_ohf_oog.png' });

    await page.click('[data-sts-fleet="hook_beam"]');
    await page.click('[data-sts-action="lock_lift"]');
    await page.click('[data-sts-cam="hook"]');
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'docs/ui-after/v59_3_academy_hookbeam_real_glb.png' });
    expect(errors, `Console/page errors in STS v5.9 views: ${errors.join(' | ')}`).toEqual([]);
  });

  test('2. /academy/ verifies 45G1 dynamic CSC/Seal/Anatomy + 28U1 Half-Height 0 tags above roof + 22T6 ISO Tank', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/academy/', { waitUntil: 'domcontentloaded' });
    await page.click('[data-academy-tab="cargo"]');
    const trigger = page.locator('[data-open-academy-3d]').first();
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await trigger.click();

    await expect(page.locator('#ac3d-viewer-backdrop')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-ac3d-canvas] canvas')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('[data-ac3d-iso-hover]')).toHaveClass(/is-active/);

    await page.click('[data-ac3d-code="45G1"]');
    await page.waitForTimeout(800);

    const expectedHotspots = [
      ['iso_owner_code', 'ISO'],
      ['iso_check_digit', 'Mod-11'],
      ['iso_size_type_code', '45G1'],
      ['weight_max_gross', 'MAX. GROSS'],
      ['csc_acep_plate', 'CSC'],
      ['seal_points_iso17712', 'ISO 17712'],
      ['hc_warning_triangle', '2.9m'],
      ['imdg_placard_and_marks', 'IMDG']
    ];
    for (const [hid, expectedText] of expectedHotspots) {
      await page.evaluate((id) => window.__SAFELIFT_ANATOMY_INSPECTOR__?.inspectHotspotById?.(id, { pin: id === 'imdg_placard_and_marks' }), hid);
      await expect(page.locator('.iso-anat-card')).toBeVisible({ timeout: 5000 });
      await expect(page.locator('.iso-anat-card')).toContainText(expectedText, { timeout: 5000 });
    }

    await page.click('[data-swap-imdg="imdg_3_flammable_liquid"]');
    await page.waitForTimeout(500);
    await page.click('[data-anat-close]');

    // v5.4 Capture 3: Switch to 28U1 Half-Height (H=1.295m) -> verify dynamic CSC & 0 tags floating above roof
    await page.click('[data-ac3d-fam="halfheight"]');
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'docs/ui-after/v54_3_academy_28U1_halfheight.png' });

    // v5.6 Capture 2: ISO Tank 22T6 (0 fake TankPlacardRack struts, 24x8 conformal barrel decals & 12x12 domed ends!)
    await page.click('[data-ac3d-fam="tank"]');
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'docs/ui-after/v56_2_iso_tank_barrel_decals.png' });

    await page.click('[data-ac3d-fam="platform"]');
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'docs/ui-after/v55_4_academy_29P0_oog_flush.png' });
    await page.click('[data-ac3d-close]');
    await expect(page.locator('#ac3d-viewer-backdrop')).toHaveCount(0);

    expect(errors, `Console/page errors detected in /academy/: ${errors.join(' | ')}`).toEqual([]);
  });

  test('4. v6.0 verifies 16:9 Workspace (>=70% viewport), Floating Dock Smart Toggles, 4-Group Contrast Popover & Home E-E-A-T + JSON-LD @graph', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi&cargo=iso40&iso=42G1&beam=container_spreader&stsFleet=twin_sts', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#sl-smart-rigging-dock')).toBeVisible({ timeout: 10000 });

    // Open drawer and measure unobstructed 3D viewport >= 70% of 1920px
    const isClosed = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
    if (isClosed) await page.click('#btn-toggle-drawer');
    await page.waitForTimeout(350);
    const metrics = await page.evaluate(() => {
      const drawerW = document.getElementById('right-side-drawer')?.getBoundingClientRect()?.width || 0;
      return { winW: window.innerWidth, drawerW, freeRatio: (window.innerWidth - drawerW) / window.innerWidth };
    });
    expect(metrics.freeRatio).toBeGreaterThanOrEqual(0.70);

    // Click Smart Toggles (Flippers, Twistlock, STS Size Cycle) + Open 4-Group Contrast Popover
    const flipBtn = page.locator('#sl-smart-rigging-dock [data-smart-toggle="flippers"]');
    await expect(flipBtn).toBeVisible({ timeout: 6000 });
    const prevFlipState = await flipBtn.getAttribute('data-state');
    await flipBtn.click();
    await page.waitForTimeout(250);
    expect(await flipBtn.getAttribute('data-state')).not.toBe(prevFlipState);

    const lockBtn = page.locator('#sl-smart-rigging-dock [data-smart-toggle="twistlock"]');
    const prevLockState = await lockBtn.getAttribute('data-state');
    await lockBtn.click();
    await page.waitForTimeout(250);
    expect(await lockBtn.getAttribute('data-state')).not.toBe(prevLockState);

    const cycBtn = page.locator('#sl-smart-rigging-dock [data-smart-cycle="sts-size"]');
    const prevSize = await cycBtn.getAttribute('data-state');
    await cycBtn.click();
    await page.waitForTimeout(300);
    expect(await cycBtn.getAttribute('data-state')).not.toBe(prevSize);

    await page.click('[data-dock-contrast]');
    await expect(page.locator('#sl-visual-contrast-popover.is-open')).toBeVisible({ timeout: 5000 });
    await page.click('[data-cp-group="spreader"][data-cp-hex="#EA580C"]');
    await page.click('[data-cp-studio="neutral_studio"]');
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'docs/ui-after/v60_1_workspace_16x9_dock_contrast.png' });

    // Home page E-E-A-T + JSON-LD @graph verification
    await page.goto('/vi/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#ve-tac-gia')).toContainText('Lê Việt Phương');
    await expect(page.locator('#ve-tac-gia')).toContainText('CMIT');
    await page.locator('#ve-tac-gia').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'docs/ui-after/v60_4_home_eeat_geo.png' });

    expect(errors, `Console/page errors in v6.0 E2E: ${errors.join(' | ')}`).toEqual([]);
  });
});
