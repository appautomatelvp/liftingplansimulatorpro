// @purpose: Bổ sung shader bóng mặt gầm (underside shading), độ sâu clearcoat cân bằng công nghiệp và giảm nhấp nháy moiré theo khoảng cách cho vật liệu PBR

export const INDUSTRIAL_FINISH_PROFILES = {
  forged_hardware: {
    envMapIntensity: 1.48,
    clearcoat: 0.34,
    clearcoatRoughness: 0.22,
    underside: 0.42,
    distanceFade: null
  },
  painted_steel: {
    envMapIntensity: 1.28,
    clearcoat: 0.16,
    clearcoatRoughness: 0.42,
    underside: 0.58,
    distanceFade: [0.10, 0.38]
  },
  wire_rope: {
    envMapIntensity: 1.42,
    underside: 0.44,
    distanceFade: [0.07, 0.28],
    roughBoost: 0.12
  },
  forged_chain: {
    envMapIntensity: 1.45,
    underside: 0.44,
    distanceFade: null
  },
  cargo_shell: {
    envMapIntensity: 1.18,
    underside: 0.48,
    distanceFade: [0.10, 0.36],
    roughBoost: 0.08
  }
};

function chainShaderPatch(material, keyProp, cacheTag, patcher) {
  if (!material || typeof material !== 'object') return material;
  material.userData = material.userData || {};
  if (material.userData[keyProp] === cacheTag) return material;
  material.userData[keyProp] = cacheTag;

  const prevCompile = typeof material.onBeforeCompile === 'function' ? material.onBeforeCompile : null;
  const prevKey = typeof material.customProgramCacheKey === 'function' ? material.customProgramCacheKey : null;

  material.customProgramCacheKey = function customProgramCacheKey() {
    const base = prevKey ? prevKey.call(this) : '';
    return base ? `${base}|${cacheTag}` : cacheTag;
  };
  material.onBeforeCompile = function onBeforeCompile(shader, renderer) {
    if (prevCompile) prevCompile.call(this, shader, renderer);
    if (shader && typeof shader.fragmentShader === 'string') {
      patcher(shader, renderer);
    }
  };
  material.needsUpdate = true;
  return material;
}

/**
 * Attenuates indirect diffuse/specular/clearcoat on downward-facing surfaces
 * so heavy steel hooks, beams and cargo look physically grounded instead of floating.
 */
export function applyUndersideShading(material, undersideFactor = 0.55) {
  if (material?.userData?.__undersideShadeKey) return material;
  const val = Math.max(0.25, Math.min(0.95, Number(undersideFactor) || 0.55));
  const tag = `underside_${val.toFixed(2)}`;
  return chainShaderPatch(material, '__undersideShadeKey', tag, (shader) => {
    shader.uniforms.uStudioUnderside = { value: val };
    if (!shader.fragmentShader.includes('uniform float uStudioUnderside;')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nuniform float uStudioUnderside;'
      );
    }
    if (shader.fragmentShader.includes('#include <aomap_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        {
          float _studioUp = inverseTransformDirection( normal, viewMatrix ).y;
          float _studioSky = mix( uStudioUnderside, 1.0, smoothstep( -0.9, 0.5, _studioUp ) );
          reflectedLight.indirectDiffuse *= _studioSky;
          reflectedLight.indirectSpecular *= _studioSky;
          #if defined( USE_CLEARCOAT )
            clearcoatSpecularIndirect *= _studioSky;
          #endif
        }`
      );
    }
  });
}

/**
 * Smoothly softens micro-roughness shimmer (moiré) when high-frequency UV maps
 * (wire rope strands, corrugated container panels) shrink below pixel footprint.
 */
export function applyDistanceDetailFade(material, fadeRange = [0.08, 0.35], roughBoost = 0.10) {
  const lo = Math.max(0.01, Number(fadeRange?.[0]) || 0.08);
  const hi = Math.max(lo + 0.05, Number(fadeRange?.[1]) || 0.35);
  const boost = Math.max(0.02, Math.min(0.30, Number(roughBoost) || 0.10));
  const tag = `distfade_${lo.toFixed(2)}_${hi.toFixed(2)}_${boost.toFixed(2)}`;

  return chainShaderPatch(material, '__distDetailFadeKey', tag, (shader) => {
    if (!shader.fragmentShader.includes('#include <roughnessmap_fragment>')) return;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      #ifdef USE_NORMALMAP
        {
          vec2 _uvFootprint = max( abs( dFdx( vNormalMapUv ) ), abs( dFdy( vNormalMapUv ) ) );
          float _detailFade = smoothstep( ${lo.toFixed(3)}, ${hi.toFixed(3)}, max( _uvFootprint.x, _uvFootprint.y ) );
          roughnessFactor = min( 1.0, roughnessFactor + ${boost.toFixed(3)} * _detailFade );
        }
      #endif`
    );
  });
}

/**
 * Applies balanced industrial studio finish (studio specular depth + authentic field wear).
 */
export function applyBalancedIndustrialFinish(material, role = 'painted_steel') {
  if (!material || typeof material !== 'object') return material;
  const profile = INDUSTRIAL_FINISH_PROFILES[role] || INDUSTRIAL_FINISH_PROFILES.painted_steel;

  if (Number.isFinite(profile.envMapIntensity)) {
    material.envMapIntensity = profile.envMapIntensity;
  }
  if (material.isMeshPhysicalMaterial && Number.isFinite(profile.clearcoat)) {
    material.clearcoat = profile.clearcoat;
    if (Number.isFinite(profile.clearcoatRoughness)) {
      material.clearcoatRoughness = profile.clearcoatRoughness;
    }
  }
  applyUndersideShading(material, profile.underside);
  if (Array.isArray(profile.distanceFade)) {
    applyDistanceDetailFade(material, profile.distanceFade, profile.roughBoost || 0.10);
  }
  return material;
}
