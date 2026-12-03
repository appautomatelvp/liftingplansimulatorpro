// @purpose: Tạo texture nhãn trục, bảng hiển thị góc độ lớn và cập nhật thước đo góc mặt đất theo thời gian thực tách từ scene.js

export function makeAxisTagTexture(text, color, bgColor = 'rgba(15, 23, 42, 0.94)', THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 400, 80);

  // Card background
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  const x = 4, y = 4, w = 392, h = 72, r = 16;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();

  // Text
  ctx.fillStyle = color;
  ctx.font = 'bold 28px "JetBrains Mono", monospace, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 200, 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function getGroundAngleBadgeTexture(angleDeg, deps) {
  const { THREE } = deps;
  const sign = (angleDeg > 0.05) ? '+' : (angleDeg < -0.05 ? '' : '');
  const angleStr = `${sign}${angleDeg.toFixed(1)}°`;
  const existingTex = deps.groundAngleBadgeTexture;
  if (existingTex && existingTex.userData && existingTex.userData.lastAngleStr === angleStr) {
    return existingTex;
  }

  let canvas = deps.groundAngleBadgeCanvas;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 380;
    canvas.height = 190;
    deps.groundAngleBadgeCanvas = canvas;
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 380, 190);

  // Sleek Rounded Pill Card Background
  const x = 12, y = 12, w = 356, h = 166, r = 36;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.closePath();

  // Dark glassy gradient
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, 'rgba(10, 18, 30, 0.96)');
  grad.addColorStop(1, 'rgba(4, 8, 15, 0.99)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Glowing border (Amber if skewed, Cyan if aligned)
  const absA = Math.abs(angleDeg);
  ctx.lineWidth = 6;
  ctx.strokeStyle = absA > 0.1 ? '#f59e0b' : '#38bdf8';
  ctx.stroke();

  // HUGE, CLEAR, BOLD ANGLE NUMBER ONLY - NO EXTRA TEXT/CLUTTER!
  ctx.fillStyle = absA > 0.1 ? '#fbbf24' : '#38bdf8';
  ctx.font = '900 110px "JetBrains Mono", monospace, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(angleStr, 190, 95);

  let tex = existingTex;
  if (!tex) {
    tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.userData = { lastAngleStr: angleStr };
    deps.groundAngleBadgeTexture = tex;
  } else {
    tex.userData = tex.userData || {};
    tex.userData.lastAngleStr = angleStr;
    tex.needsUpdate = true;
  }
  return tex;
}

export function updateCargoGroundAngleIndicator3D(deps) {
  const { THREE, state, phy, cargoGroundAngleGroup, groundAngleParts, updateContainerHomePadMarks, buildCargoGroundAngleIndicator3D } = deps;
  // Home-pad L marks are independent of the ground-angle gizmo visibility
  if (updateContainerHomePadMarks) updateContainerHomePadMarks();

  if (!cargoGroundAngleGroup || !groundAngleParts.outerRing) return;

  // Visibility driven by displayOptions
  const showGround = (state.displayOptions && state.displayOptions.showGroundAngle !== undefined)
    ? state.displayOptions.showGroundAngle
    : (state.showGroundAngleIndicator !== false);

  cargoGroundAngleGroup.visible = Boolean(showGround);
  if (!showGround) return;

  const yawDeg = state.cargoYawDeg || 0;
  const yawRad = THREE.MathUtils.degToRad(yawDeg);
  const { L, W } = state;
  const currentR = Math.max(3.8, Math.hypot((L || 6) * 0.5, (W || 2.4) * 0.5) + 0.95);

  if (Math.abs(currentR - groundAngleParts.R) > 0.35) {
    buildCargoGroundAngleIndicator3D();
    return;
  }

  const R = groundAngleParts.R;

  // Spreader reference orientation (Yellow is parallel to spreader, Red is perpendicular)
  const spreaderDeg = state.spreaderAlignWithCargo ? yawDeg : (state.spreaderYawDeg || 0);
  const geomKey = `${yawDeg.toFixed(2)}|${spreaderDeg.toFixed(2)}|${(L || 6).toFixed(2)}|${(W || 2.4).toFixed(2)}`;
  if (groundAngleParts._lastGeomKey === geomKey) {
    if (phy.cargoPos) {
      cargoGroundAngleGroup.position.x = phy.cargoPos.x;
      cargoGroundAngleGroup.position.z = phy.cargoPos.z;
    }
    return;
  }
  groundAngleParts._lastGeomKey = geomKey;
  const spreaderRad = THREE.MathUtils.degToRad(spreaderDeg);

  // 1. Rotate Yellow Group (Parallel to Spreader)
  if (groundAngleParts.yellowGroup) {
    groundAngleParts.yellowGroup.rotation.y = spreaderRad;
  }

  // 2. Rotate Red Group (Perpendicular to Spreader)
  if (groundAngleParts.redGroup) {
    groundAngleParts.redGroup.rotation.y = spreaderRad + Math.PI / 2;
  }

  // 3. Rotate Heading Group (Cargo Orientation)
  if (groundAngleParts.headingGroup) {
    groundAngleParts.headingGroup.rotation.y = yawRad;
  }

  // 4. Update Swept Angle Arc & Shaded Sector (Between Spreader and Cargo Heading)
  const deltaRad = yawRad - spreaderRad;
  const deltaDeg = yawDeg - spreaderDeg;
  const arcRadius = R * 0.72;
  const segCount = Math.max(4, Math.min(48, Math.round(Math.abs(deltaDeg) / 3)));
  const sectorVertices = [];
  const arcPoints = [];

  if (Math.abs(deltaDeg) > 0.2) {
    for (let i = 0; i <= segCount; i++) {
      const frac = i / segCount;
      const a = spreaderRad + frac * deltaRad;
      const px = arcRadius * Math.cos(a);
      const pz = -arcRadius * Math.sin(a);
      arcPoints.push(px, 0.005, pz);

      if (i < segCount) {
        const aNext = spreaderRad + ((i + 1) / segCount) * deltaRad;
        const nx = arcRadius * Math.cos(aNext);
        const nz = -arcRadius * Math.sin(aNext);
        sectorVertices.push(0, 0.004, 0);
        sectorVertices.push(px, 0.004, pz);
        sectorVertices.push(nx, 0.004, nz);
      }
    }
    groundAngleParts.sectorMesh.visible = true;
    groundAngleParts.sectorMesh.geometry.dispose();
    groundAngleParts.sectorMesh.geometry = new THREE.BufferGeometry();
    groundAngleParts.sectorMesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(sectorVertices, 3));

    groundAngleParts.arcLine.visible = true;
    groundAngleParts.arcLine.geometry.dispose();
    groundAngleParts.arcLine.geometry = new THREE.BufferGeometry();
    groundAngleParts.arcLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(arcPoints, 3));
  } else {
    groundAngleParts.sectorMesh.visible = false;
    groundAngleParts.arcLine.visible = false;
  }

  // 5. Update Rotated Cargo Footprint Outline
  const halfL = (L || 6) * 0.5;
  const halfW = (W || 2.4) * 0.5;
  const cornersLocal = [
    new THREE.Vector3(-halfL, 0.003, -halfW),
    new THREE.Vector3(halfL, 0.003, -halfW),
    new THREE.Vector3(halfL, 0.003, halfW),
    new THREE.Vector3(-halfL, 0.003, halfW),
    new THREE.Vector3(-halfL, 0.003, -halfW)
  ];
  const footprintPos = [];
  cornersLocal.forEach(p => {
    p.applyAxisAngle(new THREE.Vector3(0, 1, 0), yawRad);
    footprintPos.push(p.x, p.y, p.z);
  });
  groundAngleParts.footprintLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(footprintPos, 3));
  groundAngleParts.footprintLine.geometry.attributes.position.needsUpdate = true;

  // 6. Update Large Angle Readout Badge (Numbers Only, Placed Outside Footprint)
  getGroundAngleBadgeTexture(yawDeg, deps);

  // Position badge cleanly outside cargo perimeter at R + 1.25
  const badgeAngle = (Math.abs(deltaDeg) > 1.0) ? (spreaderRad + deltaRad * 0.5) : yawRad;
  const badgeDist = R + 1.25;
  const bx = badgeDist * Math.cos(badgeAngle);
  const bz = -badgeDist * Math.sin(badgeAngle);
  if (groundAngleParts.badgeMesh) {
    groundAngleParts.badgeMesh.position.set(bx, 0.007, bz);
    // ALWAYS VISIBLE - do not hide when cargo is lifted in the air!
    groundAngleParts.badgeMesh.visible = true;
  }

  // Follow cargo ground position
  if (phy.cargoPos) {
    cargoGroundAngleGroup.position.x = phy.cargoPos.x;
    cargoGroundAngleGroup.position.z = phy.cargoPos.z;
  }
}
