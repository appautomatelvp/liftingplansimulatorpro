// @purpose: E2E Watchdog Chromium 1920x1080 song song 4 workers giám sát 6 Luật AAA (cô lập 100%, mỗi worker ghi shard JSON riêng, gom báo cáo ở main process)
import { test, expect } from '@playwright/test';
import {
  bootAppWithProbe,
  probeStepAndSnap,
  finalizeScenarioShard,
  runScenarioWithShardGuard,
  logSubMilestone
} from './aaa_watchdog_helpers.js';

test.describe.configure({ mode: 'parallel' });

test.describe('SafeLift3D v7.2 — AAA Physics & 3D Visual Reality Watchdog (1920x1080)', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  test('1. Full 8-Act Cinema Demo (Open Yard & Trailer A <-> B) passes 6 AAA Rules & HỒI 1..8 fit 1920x1080', async ({ page }, testInfo) => {
    test.setTimeout(75_000);
    const scName = '1. Full 8-Act Cinema Demo (Yard + Truck A/B)';
    await runScenarioWithShardGuard('1_demo', scName, testInfo, async () => {
      const shotMap = new Map();
      const errors = await bootAppWithProbe(page, undefined, 'Sc1');
      await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__.setContext({ scenario: 'Scenario_1_Full_8Act_Demo', actOrPhase: 'OpenYard' }));

      await page.click('[data-dock-demo]');
      await expect(page.locator('#demo-cinema-hud.is-visible')).toBeVisible({ timeout: 10_000 });
      const pills = page.locator('#demo-chapters-row .demo-chapter-pill');
      const count = await pills.count();
      expect(count).toBeGreaterThanOrEqual(7);

      const hudBounds = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('#demo-chapters-row .demo-chapter-pill'));
        return { winH: window.innerHeight, maxBot: Math.max(...els.map((e) => e.getBoundingClientRect().bottom)) };
      });
      expect(hudBounds.maxBot).toBeLessThanOrEqual(hudBounds.winH - 6);

      for (const actIdx of [0, 1, 2, 3, 4, 5, 6, Math.min(7, count - 1)]) {
        if (actIdx === 0 || actIdx === 3 || actIdx === 7) logSubMilestone('Sc1', `[OpenYard Act ${actIdx + 1}/8]`);
        await page.evaluate((idx) => {
          window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(3);
          window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: `OpenYard_Act_${idx + 1}` });
        }, actIdx);
        await pills.nth(actIdx).click();
        await page.waitForTimeout(320);
        await probeStepAndSnap(page, shotMap);
      }
      await page.click('#btn-demo-stop');
      await page.waitForTimeout(200);

      // Trailer A <-> B Demo across key acts
      logSubMilestone('Sc1', '[Switch Trailer A<->B]');
      await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4));
      const isClosed = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
      if (isClosed) await page.click('#btn-toggle-drawer');
      await page.click('[data-testid="tab-site"]');
      await page.click('[data-transport-mode="trailer_to_trailer"]');
      await page.waitForTimeout(550);
      await page.locator('#btn-close-drawer').click({ timeout: 2_000 }).catch(() => {});
      await page.waitForTimeout(150);
      await page.click('[data-dock-demo]');
      await expect(page.locator('#demo-cinema-hud.is-visible')).toBeVisible({ timeout: 8_000 });
      await page.evaluate(() => { window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(3); window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: 'TruckAB_Act_1' }); });
      await page.waitForTimeout(260);
      await probeStepAndSnap(page, shotMap);
      for (const actIdx of [2, 3, 5]) {
        logSubMilestone('Sc1', `[TruckAB Act ${actIdx + 1}/8]`);
        await page.evaluate((idx) => {
          window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(3);
          window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: `TruckAB_Act_${idx + 1}` });
        }, actIdx);
        await pills.nth(actIdx).click();
        await page.waitForTimeout(260);
        await probeStepAndSnap(page, shotMap);
      }
      await page.click('#btn-demo-stop');
      const vList = await finalizeScenarioShard(page, '1_demo', scName, errors, shotMap);
      expect(vList, `AAA Watchdog violations: ${JSON.stringify(vList.slice(0, 6), null, 2)}`).toEqual([]);
    });
  });

  test('2. 6-DOF Autonomous Sandbox across 5 Hard Seeds (Jammed Twistlocks, Hidden CoG, Storm Wind)', async ({ page }, testInfo) => {
    const scName = '2. 6-DOF Autonomous Sandbox (5 Hard Seeds)';
    await runScenarioWithShardGuard('2_seeds', scName, testInfo, async () => {
      const shotMap = new Map();
      const errors = await bootAppWithProbe(page, undefined, 'Sc2');
      const seeds = [3, 7, 17, 29, 42];
      for (let i = 0; i < seeds.length; i++) {
        const seed = seeds[i];
        logSubMilestone('Sc2', `[Seed ${i + 1}/${seeds.length} #${seed}]`);
        await page.evaluate((s) => {
          window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4);
          window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ scenario: 'Scenario_2_Random_6DOF', actOrPhase: `Seed_${s}` });
          window.__LIFTING_RUNTIME__?.randomSandboxUi?.applySeed?.(s);
        }, seed);
        await page.waitForTimeout(350);
        await page.evaluate(() => window.__LIFTING_RUNTIME__?.physicsPort?.pretension?.());
        await page.waitForTimeout(300);
        await probeStepAndSnap(page, shotMap);
      }
      const vList = await finalizeScenarioShard(page, '2_seeds', scName, errors, shotMap);
      expect(vList, `AAA Watchdog violations: ${JSON.stringify(vList.slice(0, 6), null, 2)}`).toEqual([]);
    });
  });

  test('3. Dirty User Workflows: Hot-Swap Hook<->STS/OHF/Cable, Corner Twistlocks, Tipper 0->45deg & Cut+Reset Heal', async ({ page }, testInfo) => {
    const scName = '3. Dirty Workflows (Hot-Swap, 4-Corner, Tipper, Reset)';
    await runScenarioWithShardGuard('3_dirty', scName, testInfo, async () => {
      const shotMap = new Map();
      const errors = await bootAppWithProbe(page, undefined, 'Sc3');
      await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__.setContext({ scenario: 'Scenario_3_Dirty_Workflows', actOrPhase: 'HotSwap' }));
      await page.evaluate(() => { window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(3); window.setUniformCargoLiftClearance?.(2.2); });
      await page.waitForTimeout(280);
      for (const mode of ['cable', 'direct']) {
        logSubMilestone('Sc3', `[Hot-Swap STS_${mode}]`);
        await page.evaluate((m) => {
          window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(3);
          window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: `STS_${m}` });
          if (typeof window.applyStsAttachMode === 'function') window.applyStsAttachMode(m);
        }, mode);
        await page.waitForTimeout(280);
        await probeStepAndSnap(page, shotMap);
      }
      logSubMilestone('Sc3', '[Tipper 0->45deg & 4-Corner]');
      await page.evaluate(() => {
        window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4);
        window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: 'Twistlocks_And_Tipper' });
        const st = window.__LIFTING_RUNTIME__?.state;
        if (st) { st.transportMode = 'trailer_to_ground'; st.transportTrailerAId = 'CONTAINER_TIPPER_40FT'; }
        window.__LIFTING_RUNTIME__?.transportPanel?.syncAll?.({ resetCargoPose: true });
        for (const c of ['FL', 'FR', 'RL', 'RR']) window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.('A', false, { cornerId: c, trailerMinY: 0 });
        window.GFX?.applyTipperAngleInScene?.({ scene: window.sceneRenderer?.scene, state: st, phy: window.__LIFTING_RUNTIME__?.phy, angleDeg: 45, rigId: 'A' });
      });
      await page.waitForTimeout(320);
      await probeStepAndSnap(page, shotMap);
      logSubMilestone('Sc3', '[Reset Heal]');
      await page.evaluate(() => {
        window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4);
        window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: 'Reset_Heal' });
        const st = window.__LIFTING_RUNTIME__?.state;
        if (st) st.transportTipperAngleDeg = 0;
        window.__LIFTING_RUNTIME__?.physicsPort?.resetPreLift?.();
      });
      await page.waitForTimeout(320);
      const broken = await page.evaluate(() => (window.__LIFTING_RUNTIME__?.phy?.cables || []).filter((c) => c?.broken).length);
      expect(broken).toBe(0);
      const vList = await finalizeScenarioShard(page, '3_dirty', scName, errors, shotMap);
      expect(vList, `AAA Watchdog violations: ${JSON.stringify(vList.slice(0, 6), null, 2)}`).toEqual([]);
    });
  });

  test('4. Sudden Demo Esc Abort at Act 4 & Act 6 restores 100% pre-demo state', async ({ page }, testInfo) => {
    const scName = '4. Sudden Demo Esc Abort (Act 4 & Act 6)';
    await runScenarioWithShardGuard('4_esc', scName, testInfo, async () => {
      const shotMap = new Map();
      const errors = await bootAppWithProbe(page, undefined, 'Sc4');
      await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__.setContext({ scenario: 'Scenario_4_Esc_Abort', actOrPhase: 'Baseline' }));
      const before = await page.evaluate(() => {
        const st = window.__LIFTING_RUNTIME__?.state;
        return { cargoType: st?.cargoType, beamType: st?.beamType, weight: st?.weight };
      });
      for (const actIdx of [3, 5]) {
        logSubMilestone('Sc4', `[Esc Abort Act ${actIdx + 1}]`);
        await page.click('[data-dock-demo]');
        await expect(page.locator('#demo-cinema-hud.is-visible')).toBeVisible({ timeout: 8_000 });
        await page.evaluate((idx) => {
          window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4);
          window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: `Esc_Act_${idx + 1}` });
        }, actIdx);
        await page.locator('#demo-chapters-row .demo-chapter-pill').nth(actIdx).click();
        await page.waitForTimeout(340);
        await probeStepAndSnap(page, shotMap);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(340);
        await probeStepAndSnap(page, shotMap);
        const after = await page.evaluate(() => {
          const st = window.__LIFTING_RUNTIME__?.state;
          return { hud: document.getElementById('demo-cinema-hud')?.classList.contains('is-visible') || false, cargoType: st?.cargoType, beamType: st?.beamType, weight: st?.weight };
        });
        expect(after.hud).toBe(false);
        expect(after.cargoType).toBe(before.cargoType);
        expect(after.beamType).toBe(before.beamType);
        expect(after.weight).toBe(before.weight);
      }
      const vList = await finalizeScenarioShard(page, '4_esc', scName, errors, shotMap);
      expect(vList, `AAA Watchdog violations: ${JSON.stringify(vList.slice(0, 6), null, 2)}`).toEqual([]);
    });
  });
});
