// @purpose: Hòa mượt mép ngoài đĩa mặt đất vào màu sương mù chân trời ở cấp pixel (fragment shader) không làm sương mù nuốt mất texture PBR vùng 0..130m trên lưới tam giác lớn
export function applyGroundHorizonFade(material, fadeStartM = 200, fadeEndM = 540) {
  if (!material || typeof material !== 'object') return material;
  const startVal = Number.isFinite(fadeStartM) ? Math.max(85, fadeStartM) : 200;
  const endVal = Number.isFinite(fadeEndM) ? Math.max(startVal + 40, fadeEndM) : 540;
  const cacheKey = `ground_horizon_px_fade_${startVal.toFixed(0)}_${endVal.toFixed(0)}`;
  if (material.userData && material.userData.__groundHorizonFadeKey === cacheKey) return material;

  material.userData = material.userData || {};
  material.userData.__groundHorizonFadeKey = cacheKey;
  const prevOnBeforeCompile = typeof material.onBeforeCompile === 'function' ? material.onBeforeCompile : null;
  const prevCacheKeyFn = typeof material.customProgramCacheKey === 'function' ? material.customProgramCacheKey : null;

  material.customProgramCacheKey = function customProgramCacheKey() {
    const base = prevCacheKeyFn ? prevCacheKeyFn.call(this) : '';
    return `${base}|${cacheKey}`;
  };

  material.onBeforeCompile = function onBeforeCompile(shader, renderer) {
    if (prevOnBeforeCompile) prevOnBeforeCompile.call(this, shader, renderer);
    if (!shader || typeof shader.vertexShader !== 'string' || typeof shader.fragmentShader !== 'string') return;
    if (shader.vertexShader.includes('#include <fog_vertex>') && shader.fragmentShader.includes('#include <fog_fragment>')) {
      shader.vertexShader = `varying vec2 vGroundFadeWorldXZ;\n${shader.vertexShader}`.replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>\n  vGroundFadeWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;`
      );
      shader.fragmentShader = `varying vec2 vGroundFadeWorldXZ;\n${shader.fragmentShader}`.replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
#ifdef USE_FOG
  float _groundHorizonPull = smoothstep(${startVal.toFixed(1)}, ${endVal.toFixed(1)}, length(vGroundFadeWorldXZ));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, _groundHorizonPull);
#endif`
      );
    }
  };
  material.needsUpdate = true;
  return material;
}
