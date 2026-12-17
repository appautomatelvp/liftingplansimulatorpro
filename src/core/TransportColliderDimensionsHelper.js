// @purpose: Dựng Compound Colliders chuẩn SI cho Đầu kéo (đã nhân uniformScale 1:1 với Three.js) & Rơ-moóc (gầm cổ ngỗng bậc thang + chân chống thu gầm >= 0.22m, 0 xuyên nhau)
export function buildVehicleCompoundColliders(role, spec) {
  const dirX = spec.dirX ?? 1;
  if (role === 'trailer') {
    const {
      bodyOrigin, frameTopY, apronUndersideY, kpWorldX, kpWorldY,
      lgFrontWorldX, trMinX, trMaxX, rearEndX, frontEndX, W, L, H, twCount
    } = spec;
    const beamTopY = Number.isFinite(frameTopY) ? frameTopY : 1.45;
    const apronY = Number.isFinite(apronUndersideY)
      ? apronUndersideY
      : Math.max(0.88, (Number(kpWorldY) || 1.18) - 0.03);

    // Split main deck vs front stepped gooseneck right in front of landing gear so rear tractor tires clear 100%!
    const neckSplitX = Number.isFinite(lgFrontWorldX)
      ? lgFrontWorldX + dirX * 0.12
      : (kpWorldX - dirX * 1.35);
    const mainMinX = Math.min(rearEndX ?? trMinX, neckSplitX);
    const mainMaxX = Math.max(rearEndX ?? trMinX, neckSplitX);
    const mainLen = Math.max(2.4, mainMaxX - mainMinX);
    const mainMidX = 0.5 * (mainMinX + mainMaxX);
    const mainThick = Math.min(0.24, Math.max(0.14, beamTopY * 0.16));

    const neckMinX = Math.min(neckSplitX, frontEndX ?? trMaxX);
    const neckMaxX = Math.max(neckSplitX, frontEndX ?? trMaxX);
    const neckLen = Math.max(0.20, neckMaxX - neckMinX);
    const neckMidX = 0.5 * (neckMinX + neckMaxX);
    const neckTopY = Math.max(beamTopY, apronY + 0.14);
    const neckThick = Math.max(0.08, Math.min(0.26, neckTopY - apronY));
    const neckCy = apronY + neckThick * 0.5;

    // Rear bogie wheels touch ground Y = 0.000 m cleanly
    const bogieBottomY = 0.0;
    const bogieTopY = Math.max(0.45, Math.min(1.05, beamTopY - mainThick - 0.02));
    const bogieH = bogieTopY - bogieBottomY;
    const bogieHalfLen = Math.min(2.1, L * 0.21);
    const bogieX = (rearEndX ?? trMinX) + dirX * (bogieHalfLen + 0.35);

    // Coupled landing gear legs are retracted to Y >= 0.22 m and positioned strictly behind lgFrontWorldX
    const lgMinY = 0.22;
    const lgMaxY = Math.max(0.55, beamTopY - mainThick - 0.02);
    const lgH = Math.max(0.24, lgMaxY - lgMinY);
    const lgHalfX = 0.36;
    const lgCenterX = Number.isFinite(lgFrontWorldX)
      ? (lgFrontWorldX - dirX * (lgHalfX + 0.04))
      : (kpWorldX - dirX * 2.15);

    const cols = [
      {
        name: 'trailer_deck',
        halfExtents: { x: +(mainLen * 0.5).toFixed(3), y: +(mainThick * 0.5).toFixed(3), z: +(W * 0.495).toFixed(3) },
        offset: { x: +(mainMidX - bodyOrigin.x).toFixed(4), y: +(beamTopY - mainThick * 0.5 - bodyOrigin.y).toFixed(4), z: 0 },
        friction: 0.78, restitution: 0.04
      },
      {
        name: 'trailer_gooseneck',
        halfExtents: { x: +(neckLen * 0.5).toFixed(3), y: +(neckThick * 0.5).toFixed(3), z: +(W * 0.48).toFixed(3) },
        offset: { x: +(neckMidX - bodyOrigin.x).toFixed(4), y: +(neckCy - bodyOrigin.y).toFixed(4), z: 0 },
        friction: 0.72, restitution: 0.04
      },
      {
        name: 'trailer_rear_bogie',
        halfExtents: { x: +bogieHalfLen.toFixed(3), y: +(bogieH * 0.5).toFixed(3), z: +(W * 0.48).toFixed(3) },
        offset: { x: +(bogieX - bodyOrigin.x).toFixed(4), y: +(bogieH * 0.5 - bodyOrigin.y).toFixed(4), z: 0 },
        friction: 0.88, restitution: 0.04
      },
      {
        name: 'trailer_landing_gear',
        halfExtents: { x: lgHalfX, y: +(lgH * 0.5).toFixed(3), z: +(W * 0.44).toFixed(3) },
        offset: { x: +(lgCenterX - bodyOrigin.x).toFixed(4), y: +(lgMinY + lgH * 0.5 - bodyOrigin.y).toFixed(4), z: 0 },
        friction: 0.78, restitution: 0.04
      }
    ];
    const hbBaseY = Math.max(beamTopY, neckTopY);
    if (Number.isFinite(H) && H > hbBaseY + 0.35 && !(Number(twCount) >= 4)) {
      const hbH = H - hbBaseY;
      const hbX = (frontEndX ?? trMaxX) - dirX * 0.06;
      cols.push({
        name: 'trailer_headboard',
        halfExtents: { x: 0.06, y: +(hbH * 0.5).toFixed(3), z: +(W * 0.48).toFixed(3) },
        offset: { x: +(hbX - bodyOrigin.x).toFixed(4), y: +(hbBaseY + hbH * 0.5 - bodyOrigin.y).toFixed(4), z: 0 },
        friction: 0.70, restitution: 0.04
      });
    }
    return cols;
  }

  // Tractor 5-box compound colliders using 100% uniformScale-normalized SI coordinates (wheels resting at Y = 0.000 m)
  const { bodyOrigin, wx0, minLocalX, maxLocalX, cabRearLocalX, chassisTopY, H, W, uniformScale = 1.0 } = spec;
  const sc = Number(uniformScale) || 1.0;
  const wheelR = Math.min(0.47 * sc, chassisTopY * 0.48);
  const frontInset = Math.min(1.00 * sc, Math.max(0.65, (maxLocalX - minLocalX) * 0.18));
  const rearInset = Math.min(0.95 * sc, Math.max(0.65, (maxLocalX - minLocalX) * 0.18));
  const frontAxleX = wx0 + dirX * (maxLocalX - frontInset);
  const rearAxleX = wx0 + dirX * (minLocalX + rearInset);
  const cabStart = wx0 + dirX * (cabRearLocalX + 0.08 * sc);
  const cabEnd = wx0 + dirX * maxLocalX;
  const cabLen = Math.max(0.55, Math.abs(cabEnd - cabStart));
  const cabH = Math.max(0.95, H - chassisTopY - 0.08);
  const chassisEnd = wx0 + dirX * minLocalX;
  const chassisMid = 0.5 * (chassisEnd + cabEnd);
  const wheelHx = +(0.48 * sc).toFixed(3);
  const rearBogieHx = +(Math.min(0.78 * sc, Math.max(0.45, Math.abs(rearAxleX - chassisEnd) - 0.04))).toFixed(3);

  return [
    {
      name: 'tractor_cab_bumper',
      halfExtents: { x: +(cabLen * 0.49).toFixed(3), y: +(cabH * 0.5).toFixed(3), z: +(W * 0.48).toFixed(3) },
      offset: { x: +(0.5 * (cabStart + cabEnd) - bodyOrigin.x).toFixed(4), y: +(chassisTopY + 0.06 + cabH * 0.5 - bodyOrigin.y).toFixed(4), z: 0 },
      friction: 0.65, restitution: 0.06
    },
    {
      name: 'tractor_chassis_fifthwheel',
      halfExtents: { x: +(Math.abs(cabEnd - chassisEnd) * 0.48).toFixed(3), y: +(chassisTopY * 0.24).toFixed(3), z: +(W * 0.39).toFixed(3) },
      offset: { x: +(chassisMid - bodyOrigin.x).toFixed(4), y: +(chassisTopY * 0.72 - bodyOrigin.y).toFixed(4), z: 0 },
      friction: 0.80, restitution: 0.05
    },
    {
      name: 'tractor_front_wheels',
      halfExtents: { x: wheelHx, y: +wheelR.toFixed(4), z: +(W * 0.46).toFixed(3) },
      offset: { x: +(frontAxleX - bodyOrigin.x).toFixed(4), y: +(wheelR - bodyOrigin.y).toFixed(4), z: 0 },
      friction: 0.90, restitution: 0.04
    },
    {
      name: 'tractor_rear_wheels',
      halfExtents: { x: rearBogieHx, y: +wheelR.toFixed(4), z: +(W * 0.46).toFixed(3) },
      offset: { x: +(rearAxleX - bodyOrigin.x).toFixed(4), y: +(wheelR - bodyOrigin.y).toFixed(4), z: 0 },
      friction: 0.90, restitution: 0.04
    },
    {
      name: 'tractor_fuel_steps',
      halfExtents: { x: +(0.52 * sc).toFixed(3), y: +(0.22 * sc).toFixed(3), z: +(W * 0.43).toFixed(3) },
      offset: { x: +(0.5 * (frontAxleX + rearAxleX) - bodyOrigin.x).toFixed(4), y: +(0.48 * sc - bodyOrigin.y).toFixed(4), z: 0 },
      friction: 0.75, restitution: 0.05
    }
  ];
}
