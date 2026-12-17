// @purpose: Kiểm định trực quan 3D thực tế 1920x1080 cho v8.4 trên 6 tổ hợp Rơ-moóc × Container: đo lệch lỗ Corner Casting <=5mm, 0 gù tĩnh sót & chụp cận cảnh đuôi moóc lưu artifacts/v84_twistlock_audit/
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const OUT_DIR = path.join(process.cwd(), 'artifacts', 'v84_twistlock_audit');

const COMBOS = [
  { id: '01_skeleton40_42G1', trailerId: 'SKELETON_40FT_STRAIGHT', isoCode: '42G1', L: 12.192 },
  { id: '02_flatbed40_42G1', trailerId: 'FLATBED_STD_40FT', isoCode: '42G1', L: 12.192 },
  { id: '03_gooseneck40_45G1', trailerId: 'GOOSENECK_40FT_HC', isoCode: '45G1', L: 12.192 },
  { id: '04_skeleton20_22G1', trailerId: 'SKELETON_20FT_2AXLE', isoCode: '22G1', L: 6.058 },
  { id: '05_isotank20_22T6', trailerId: 'ISO_TANK_20FT_DROPFRAME', isoCode: '22T6', L: 6.058 },
  { id: '06_tipper40_42G1', trailerId: 'CONTAINER_TIPPER_40FT', isoCode: '42G1', L: 12.192 }
];

test.describe('SafeLift3D v8.4 — 3D Twistlock vs Corner Casting Visual Audit (1920x1080)', () => {
  test('Measures <=5mm alignment on 6 representative Trailer x Container combos & saves rear-bolster closeups', async ({ page }) => {
    test.setTimeout(120_000);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?aaa_probe=1', { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.__LIFTING_RUNTIME__?.api && window.sceneRenderer?.scene), null, { timeout: 35_000 });
    await page.locator('#btn-close-drawer').click().catch(() => {});
    await page.waitForTimeout(300);

    const summary = [];
    for (const c of COMBOS) {
      await page.evaluate((cfg) => {
        const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
        window.__ISO_SELECTOR_API__?.applyIsoSelection?.(cfg.isoCode);
        st.transportMode = 'trailer_to_ground';
        st.transportTrailerAId = cfg.trailerId;
        st.transportTractorAId = null;
        st.transportTipperAngleDeg = 0;
        rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      }, c);

      await page.waitForFunction((trId) => {
        const f = window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
        const rigA = f?.getObjectByName?.('TransportRig_A');
        const markers = rigA?.getObjectByName?.('TwistlockMarkers_A');
        return Boolean(f?.userData?.transportLoaded && String(f?.userData?._transportStamp || '').includes(trId) && markers?.children?.length === 4);
      }, c.trailerId, { timeout: 20_000 });

      await page.waitForTimeout(380);

      const audit = await page.evaluate((cfg) => {
        const sc = window.sceneRenderer.scene;
        sc.updateMatrixWorld(true);
        const fleet = sc.getObjectByName('SafeLiftTransportFleetGroup');
        const rigA = fleet.getObjectByName('TransportRig_A');
        const markers = rigA.getObjectByName('TwistlockMarkers_A');
        const phy = window.__LIFTING_RUNTIME__.api.getPhy();
        const st = window.__LIFTING_RUNTIME__.api.getState();

        // Measure live Corner_Castings mesh bounds from container GLB if available, else exact cargoPos
        let minX = Infinity, maxX = -Infinity, minY = Infinity, minZ = Infinity, maxZ = -Infinity, ccCount = 0;
        sc.traverse((o) => {
          if (!o.isMesh || !o.visible || !o.geometry) return;
          if (!/corner_casting/i.test(o.name || '')) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
          minX = Math.min(minX, b.min.x); maxX = Math.max(maxX, b.max.x);
          minY = Math.min(minY, b.min.y);
          minZ = Math.min(minZ, b.min.z); maxZ = Math.max(maxZ, b.max.z);
          ccCount++;
        });
        const cX = ccCount > 0 ? 0.5 * (minX + maxX) : (phy?.cargoPos?.x || 0);
        const cZ = ccCount > 0 ? 0.5 * (minZ + maxZ) : (phy?.cargoPos?.z || 0);
        const cargoBottomY = ccCount > 0 ? minY : ((phy?.cargoPos?.y || (st.H * 0.5)) - st.H * 0.5);
        const halfX = cfg.L >= 13.0 ? 6.7545 : (cfg.L >= 9.0 ? 5.9925 : 2.9265);
        const halfZ = 1.1295;
        const expected = {
          FL: [cX + halfX, cargoBottomY, cZ + halfZ],
          FR: [cX + halfX, cargoBottomY, cZ - halfZ],
          RL: [cX - halfX, cargoBottomY, cZ + halfZ],
          RR: [cX - halfX, cargoBottomY, cZ - halfZ]
        };

        let maxHorizMm = 0, maxVertMm = 0, minLockY = Infinity;
        const locks = [];
        for (const unit of markers.children) {
          const cid = (unit.name || '').replace('ForgedTwistlock_', '');
          const wp = unit.getWorldPosition(unit.position.clone());
          const housingTopY = wp.y + (Number(unit.userData?.housingSeatOffsetM) || 0);
          const exp = expected[cid];
          const errH = exp ? Math.hypot(wp.x - exp[0], wp.z - exp[2]) * 1000 : 999;
          const errY = exp ? Math.abs(housingTopY - exp[1]) * 1000 : 999;
          maxHorizMm = Math.max(maxHorizMm, errH);
          maxVertMm = Math.max(maxVertMm, errY);
          minLockY = Math.min(minLockY, housingTopY);
          locks.push({ cid, x: +wp.x.toFixed(4), housingTopY: +housingTopY.toFixed(4), z: +wp.z.toFixed(4), errH: +errH.toFixed(2), errY: +errY.toFixed(2) });
        }

        let visibleStaticLocks = 0;
        const trBody = rigA.getObjectByName('TransportTrailerBody_A');
        trBody?.traverse((o) => {
          if (!o.isMesh || !o.visible || o.userData?.isTwistlockHardware) return;
          const m = Array.isArray(o.material) ? o.material[0] : o.material;
          const mn = String(m?.name || '').toLowerCase();
          if (/twistlock_solidstl/.test(mn) || o.userData?.isHiddenStaticTwistlock) visibleStaticLocks++;
        });

        const suspRig = fleet?.userData?.suspensionRigs?.A;
        const phyBottomY = (phy?.cargoPos?.y || (st.H * 0.5)) - st.H * 0.5;
        window.__SAFELIFT_AAA_AUDITOR__?.focusMacroCameraOn?.('trailer_front_corner');
        return {
          combo: cfg.id,
          ccCount,
          activeCount: markers.children.length,
          visibleStaticLocks,
          cargoBottomY: +cargoBottomY.toFixed(4),
          phyBottomY: +phyBottomY.toFixed(4),
          minLockY: +minLockY.toFixed(4),
          markersY: +markers.position.y.toFixed(4),
          suspOffY: +(suspRig?.state?.offsetY || 0).toFixed(4),
          maxHorizMm: +maxHorizMm.toFixed(2),
          maxVertMm: +maxVertMm.toFixed(2),
          locks
        };
      }, c);

      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(OUT_DIR, `${c.id}.png`) });
      await page.evaluate(() => window.__SAFELIFT_AAA_AUDITOR__?.clearMacroCamera?.());
      summary.push(audit);
      console.log(`[v8.4] ${audit.combo}: locks=${audit.activeCount} cc=${audit.ccCount} cargoY=${audit.cargoBottomY} phyY=${audit.phyBottomY} lockTopY=${audit.minLockY} mY=${audit.markersY} suspY=${audit.suspOffY} maxH=${audit.maxHorizMm}mm maxV=${audit.maxVertMm}mm static=${audit.visibleStaticLocks}`);
    }

    fs.writeFileSync(path.join(OUT_DIR, 'audit_summary.json'), JSON.stringify(summary, null, 2));
    for (const a of summary) {
      expect(a.activeCount, `${a.combo} active twistlocks`).toBe(4);
      expect(a.visibleStaticLocks, `${a.combo} leftover static twistlocks`).toBe(0);
      expect(a.maxHorizMm, `${a.combo} horizontal offset > 5mm`).toBeLessThanOrEqual(5.0);
      expect(a.maxVertMm, `${a.combo} vertical housingTopY(${a.minLockY}) vs cargoBottomY(${a.cargoBottomY}) > 5mm`).toBeLessThanOrEqual(5.0);
    }
    expect(pageErrors).toHaveLength(0);
  });
});
