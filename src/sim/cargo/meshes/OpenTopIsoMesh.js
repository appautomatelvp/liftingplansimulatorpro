// @purpose: Shim tương thích ngược cho OpenTopIsoMesh (đã thay 100% bằng 23 model .glb chuẩn ISO & OpenTopDynamicTarpMesh ở SafeLift3D 3.1)
export function addOpenTopTopAssembly() {
  // Handled natively by 22U1/42U1/45U1 GLB variants & OpenTopDynamicTarpMesh.js
}

export function addIsoFamily() {
  // Handled natively by IsoContainerCargoBuilder.js + IsoContainerGlbLoader.js (23 GLBs)
}
