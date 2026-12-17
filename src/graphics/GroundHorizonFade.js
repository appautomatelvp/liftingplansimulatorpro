// @purpose: Hòa mượt mép ngoài đĩa mặt đất vào màu sương mù chân trời ở cấp pixel (fragment shader) không làm sương mù nuốt mất texture PBR vùng 0..110m trên lưới tam giác lớn
export function applyGroundHorizonFade(material, fadeStartM = 420, fadeEndM = 920) {
  if (!material || typeof material !== 'object') return material;
  const startVal = Number.isFinite(fadeStartM) ? Math.max(85, fadeStartM) : 200;
  const endVal = Number.isFinite(fadeEndM) ? Math.max(startVal + 40, fadeEndM) : 540;
  const cacheKey = `ground_horizon_px_fade_${startVal.toFixed(0)}_${endVal.toFixed(0)}`;

  material.userData = material.userData || {};
  const prevKey = material.userData.__groundHorizonFadeKey;
  material.userData.__groundHorizonFadeKey = cacheKey;
  material.userData.__groundHorizonFadeBounds = { start: startVal, end: endVal };

  if (material.userData.__groundHorizonFadeAttached) {
    if (prevKey !== cacheKey) material.needsUpdate = true;
    return material;
  }
  material.userData.__groundHorizonFadeAttached = true;

  const prevOnBeforeCompile = typeof material.onBeforeCompile === 'function' ? material.onBeforeCompile : null;
  const prevCacheKeyFn = typeof material.customProgramCacheKey === 'function' ? material.customProgramCacheKey : null;

  material.customProgramCacheKey = function customProgramCacheKey() {
    const base = prevCacheKeyFn ? prevCacheKeyFn.call(this) : '';
    return `${base}|${this.userData?.__groundHorizonFadeKey || cacheKey}`;
  };

  material.onBeforeCompile = function onBeforeCompile(shader, renderer) {
    if (prevOnBeforeCompile) prevOnBeforeCompile.call(this, shader, renderer);
    if (!shader || typeof shader.vertexShader !== 'string' || typeof shader.fragmentShader !== 'string') return;
    const b = this.userData?.__groundHorizonFadeBounds || { start: startVal, end: endVal };
    if (shader.vertexShader.includes('#include <fog_vertex>')
      && shader.fragmentShader.includes('#include <fog_fragment>')
      && !shader.vertexShader.includes('vGroundFadeWorldXZ')) {
      shader.vertexShader = `varying vec2 vGroundFadeWorldXZ;\n${shader.vertexShader}`.replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>\n  vGroundFadeWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;`
      );
      shader.fragmentShader = `varying vec2 vGroundFadeWorldXZ;\n${shader.fragmentShader}`.replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
#ifdef USE_FOG
  float _groundHorizonPull = pow(smoothstep(${b.start.toFixed(1)}, ${b.end.toFixed(1)}, length(vGroundFadeWorldXZ)), 1.35);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, _groundHorizonPull);
#endif`
      );
    }
  };
  material.needsUpdate = true;
  return material;
}
