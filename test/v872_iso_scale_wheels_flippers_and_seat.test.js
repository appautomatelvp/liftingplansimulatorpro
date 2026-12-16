// @purpose: Kiểm chứng unit v8.7.2: hệ quy chiếu tỷ lệ ISO cố định, đồng đều bánh xe 1.05m (không cắt đôi lốp), thứ tự cụp/nhấc Flippers STS & khóa chống thả container lơ lửng
import { describe, it, expect } from 'vitest';
import {
  ISO_MASTER_CONTAINER_DIMS_M,
  STANDARD_COMMERCIAL_TIRE_DIAMETER_M,
  resolveTractorUniformScale,
  resolveTrailerWheelTargetDiameterM,
  resolveTrailerWheelCutY,
  resolveScaledTractorAnchor
} from '../src/core/IsoFleetScaleNormalizer.js';
import { getTractorSpecById, getTrailerSpecById } from '../src/core/TransportFleetCatalog.js';
import { sampleStsSpreaderDockSequence } from '../src/core/DemoCraneMotionProfile.js';
import { createStsDemoStateRunner } from '../src/ui/demo/choreography/StsDemoStateRunner.js';

describe('SafeLift3D v8.7.2 — ISO Fixed Scale, Uniform 1.05m Tires, Flipper SOP & Zero Mid-Air Release', () => {
  it('1. Keeps ISO 20/40/45ft containers immutable 1:1 & computes uniform tractor scales matching 1.05m commercial tires', () => {
    expect(ISO_MASTER_CONTAINER_DIMS_M[20].extL).toBe(6.058);
    expect(ISO_MASTER_CONTAINER_DIMS_M[40].extL).toBe(12.192);
    expect(ISO_MASTER_CONTAINER_DIMS_M[45].extL).toBe(13.716);
    expect(ISO_MASTER_CONTAINER_DIMS_M[40].extW).toBe(2.438);

    const euCab = getTractorSpecById('01_EU_CABOVER_4X2_STANDARD');
    const portTr = getTractorSpecById('07_PORT_TERMINAL_TRACTOR_4X2');
    const sEu = resolveTractorUniformScale(euCab);
    const sPort = resolveTractorUniformScale(portTr);
    expect(sEu).toBeGreaterThanOrEqual(0.88);
    expect(sEu).toBeLessThanOrEqual(0.95);
    expect(sPort).toBeGreaterThanOrEqual(0.88);
    expect(sPort).toBeLessThanOrEqual(0.95);
    expect(Math.abs(1.151 * sEu - STANDARD_COMMERCIAL_TIRE_DIAMETER_M)).toBeLessThanOrEqual(0.02);

    const scaledAnc = resolveScaledTractorAnchor(euCab);
    expect(scaledAnc[1]).toBeCloseTo(euCab.anchorM[1] * sEu, 3);
  });

  it('2. Targets uniform 1.05m tires across ISO container trailers & places wheel cut plane cleanly above tires (no sliced ovals)', () => {
    const ids = ['SKELETON_20FT_2AXLE', 'SKELETON_40FT_STRAIGHT', 'GOOSENECK_40FT_HC', 'CONTAINER_TIPPER_40FT', 'FLATBED_STD_40FT'];
    for (const id of ids) {
      const tr = getTrailerSpecById(id);
      expect(resolveTrailerWheelTargetDiameterM(tr)).toBeCloseTo(1.05, 2);
      const cutY = resolveTrailerWheelCutY(tr.deckY, tr);
      expect(cutY).toBeGreaterThanOrEqual(1.10);
      expect(cutY).toBeLessThan(tr.deckY - 0.10);
    }
  });

  it('3. STS Dock SOP folds flippers DOWN (180°->0°) before grabbing, locks while DOWN (0°), then retracts UP (0°->180°) AFTER lock', () => {
    const s0 = sampleStsSpreaderDockSequence(0.0, { startHeightAboveRoofM: 0 });
    const sGuide = sampleStsSpreaderDockSequence(0.45, { startHeightAboveRoofM: 0 });
    const sSeat = sampleStsSpreaderDockSequence(0.74, { startHeightAboveRoofM: 0 });
    const sLock = sampleStsSpreaderDockSequence(0.82, { startHeightAboveRoofM: 0 });
    const sStow = sampleStsSpreaderDockSequence(1.0, { startHeightAboveRoofM: 0 });

    expect(s0.flippersDeg).toBe(180);
    expect(sGuide.flippersDeg).toBe(0);
    expect(sGuide.locked).toBe(false);
    expect(sSeat.flippersDeg).toBe(0);
    expect(sSeat.locked).toBe(false);
    expect(sLock.locked).toBe(true);
    expect(sLock.flippersDeg).toBe(0);
    expect(sStow.locked).toBe(true);
    expect(sStow.flippersDeg).toBe(180);
  });

  it('4. Hard Grounded Interlock prevents STS release mid-air and queues release until transfer lands flush on target trailer', () => {
    const st = { beamType: 'container_spreader', stsAttachMode: 'direct', H: 2.591, stsTwistlocksLocked: true };
    const phy = {
      hookPos: { x: 0, y: 4.73, z: 0 }, hookTarget: { x: 0, y: 4.73, z: 0 },
      hookVel: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
      cargoPos: { x: 0, y: 2.85, z: 0 }, groundClearance: 2.5, beams: [{ x: { x: 0, y: 4.51, z: 0 } }]
    };
    const poseCalls = [];
    const runner = createStsDemoStateRunner({
      getState: () => st, getPhy: () => phy, getWin: () => null,
      applyStsRigPose: (locked, flippers) => { st.stsTwistlocksLocked = locked; poseCalls.push({ locked, flippers }); }
    });
    runner.startTransfer({ pointA: { x: 0, y: 1.56, z: 0 }, pointB: { x: 0, y: 1.56, z: 5.84 }, durSec: 12.0, fromSlot: null, toSlot: 'B' });
    for (let i = 0; i < 60; i++) runner.step(1 / 60);
    expect(runner.isTransferActive()).toBe(true);
    // Calling queueOrStartRelease mid-flight MUST NOT cancel transfer or unlock STS!
    runner.queueOrStartRelease({ durSec: 2.5, relockRigId: null });
    expect(runner.isTransferActive()).toBe(true);
    expect(st.stsTwistlocksLocked).toBe(true);

    // Even direct startRelease while airborne (groundClearance = 2.5m) MUST hold STS locked!
    runner.cancel();
    runner.startRelease({ durSec: 2.5, relockRigId: null });
    const held = runner.step(1 / 60);
    expect(held.phase).toBe('guard_hold_wait_seated');
    expect(st.stsTwistlocksLocked).toBe(true);
  });
});
