// @purpose: Chụp tự động 4 góc kỹ thuật thật (1 Phối cảnh 3D + 3 Mặt cắt Trực giao 2D X-Y, Z-Y, X-Z) bám đúng tâm kiện hàng & bộ nâng cho Hồ sơ PDF Lift Plan

function computeRiggingAssemblyBounds(THREE, state, phy) {
  const cx = Number.isFinite(Number(phy?.cargoPos?.x)) ? Number(phy.cargoPos.x) : 0;
  const cz = Number.isFinite(Number(phy?.cargoPos?.z)) ? Number(phy.cargoPos.z) : 0;
  const L = Math.max(2.0, Number(state?.L || 6.06));
  const W = Math.max(1.5, Number(state?.W || 2.44));
  const H = Math.max(1.5, Number(state?.H || 2.59));
  const oogOn = Boolean(state?.oogEnabled || state?.oogH > 0 || state?.oogW > 0 || state?.oogL > 0);
  const spanL = oogOn ? Math.max(L, Number(state?.oogL || L)) : L;
  const spanW = oogOn ? Math.max(W, Number(state?.oogW || W)) : W;
  const spanH = oogOn ? Math.max(H, Number(state?.oogH || H)) : H;

  const cargoBottomY = Number.isFinite(Number(phy?.cargoPos?.y))
    ? Math.max(0, Number(phy.cargoPos.y) - spanH * 0.5)
    : 0;
  const beamTopY = cargoBottomY + spanH + (state?.beamType && state.beamType !== 'none' ? 2.8 : 0.8);
  const hookY = Number.isFinite(Number(phy?.hookPos?.y))
    ? Math.max(beamTopY + 1.5, Number(phy.hookPos.y) + 1.1)
    : Math.max(beamTopY + 2.5, Number(state?.hookY || 11.5) + 1.1);

  const hasTransport = Boolean(state?.transportMode && state.transportMode !== 'none');
  const halfX = Math.max(spanL * 0.55 + 1.1, hasTransport ? 8.6 : 0);
  const halfZ = Math.max(spanW * 0.55 + 1.1, state?.transportMode === 'trailer_to_trailer' ? 4.4 : 0);
  const minY = 0;

  return new THREE.Box3(
    new THREE.Vector3(cx - halfX, minY, cz - halfZ),
    new THREE.Vector3(cx + halfX, hookY, cz + halfZ)
  );
}

function capturePerspView(sceneRenderer, THREE, box, width, height) {
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const radius = Math.max(size.x, size.y, size.z, 4) * 0.58;
  const fov = 36;
  const cam = new THREE.PerspectiveCamera(fov, width / height, 0.2, 400);
  const dist = radius / Math.sin((fov * Math.PI) / 360) * 1.08;
  cam.position.set(center.x + dist * 0.66, Math.max(center.y + 2.2, center.y + dist * 0.34), center.z + dist * 0.68);
  cam.lookAt(center);
  cam.updateMatrixWorld();
  sceneRenderer.setCamera(cam);
  return sceneRenderer.captureScreenshot(width, height);
}

function captureOrthoView(sceneRenderer, THREE, box, axis, width, height) {
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const aspect = width / height;
  let spanH = size.x;
  let spanV = size.y;
  if (axis === 'end') { spanH = size.z; spanV = size.y; }
  else if (axis === 'top') { spanH = size.x; spanV = size.z; }

  const pad = 1.24;
  let halfH = Math.max(spanV * 0.5 * pad, 2.5);
  let halfW = Math.max(spanH * 0.5 * pad, 2.5);
  if (halfW / halfH > aspect) halfH = halfW / aspect;
  else halfW = halfH * aspect;

  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 300);
  cam.userData.orthoHalfHeight = halfH;
  const offset = Math.max(size.x, size.y, size.z, 12) * 2.2 + 12;
  if (axis === 'side') {
    cam.position.set(center.x, center.y, center.z + offset);
    cam.up.set(0, 1, 0);
  } else if (axis === 'end') {
    cam.position.set(center.x + offset, center.y, center.z);
    cam.up.set(0, 1, 0);
  } else {
    cam.position.set(center.x, center.y + offset, center.z);
    cam.up.set(0, 0, -1);
  }
  cam.lookAt(center);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  sceneRenderer.setCamera(cam);
  return sceneRenderer.captureScreenshot(width, height);
}

export function captureLiftPlanMultiViews({ sceneRenderer, runtime, THREE } = {}) {
  const sr = sceneRenderer || (typeof window !== 'undefined' ? window.sceneRenderer : null);
  const threeNs = THREE || (typeof window !== 'undefined' ? window.THREE : null);
  if (!sr || typeof sr.captureScreenshot !== 'function' || typeof sr.setCamera !== 'function' || !threeNs) {
    return { persp3dUrl: null, side2dUrl: null, end2dUrl: null, top2dUrl: null, capturedAt: new Date().toISOString() };
  }

  const prevCamera = sr.camera;
  const state = runtime?.state || runtime?.api?.getState?.() || null;
  const phy = runtime?.phy || runtime?.api?.getPhy?.() || null;
  let persp3dUrl = null;
  let side2dUrl = null;
  let end2dUrl = null;
  let top2dUrl = null;

  try {
    const box = computeRiggingAssemblyBounds(threeNs, state, phy);
    persp3dUrl = capturePerspView(sr, threeNs, box, 1280, 760);
    side2dUrl = captureOrthoView(sr, threeNs, box, 'side', 1080, 680);
    end2dUrl = captureOrthoView(sr, threeNs, box, 'end', 900, 680);
    top2dUrl = captureOrthoView(sr, threeNs, box, 'top', 1080, 680);
  } catch (err) {
    console.warn('[LiftPlanMultiViewCapture] Multi-view capture fallback:', err);
    try { persp3dUrl = persp3dUrl || sr.captureScreenshot(1280, 760); } catch { /* ignore */ }
  } finally {
    if (prevCamera) {
      sr.setCamera(prevCamera);
      sr.render(0.016, { force: true });
    }
  }

  return { persp3dUrl, side2dUrl, end2dUrl, top2dUrl, capturedAt: new Date().toISOString() };
}
