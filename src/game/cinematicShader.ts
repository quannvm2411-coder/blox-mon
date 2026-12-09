import * as THREE from 'three';

/**
 * Applies cinematic One Piece anime Fresnel rim-lighting and soft gradient shading
 * onto any MeshStandardMaterial via onBeforeCompile without creating extra lights.
 */
export function applyCinematicFresnel(
  mat: THREE.MeshStandardMaterial,
  opts: {
    rimColor?: number;
    rimPower?: number;
    rimStrength?: number;
    shadowTint?: number;
    shadowColor?: number;
    shadowStrength?: number;
  } = {},
): THREE.MeshStandardMaterial {
  const rimCol = new THREE.Color(opts.rimColor ?? 0xf8faff);
  const shadowCol = new THREE.Color(opts.shadowTint ?? opts.shadowColor ?? 0x2b1d42);
  const rimPower = opts.rimPower ?? 2.6;
  const rimStrength = opts.rimStrength ?? 0.42;
  const shadowStrength = opts.shadowStrength ?? 0.22;

  mat.customProgramCacheKey = () =>
    `cinematic_fresnel_${rimCol.getHexString()}_${shadowCol.getHexString()}_${rimPower.toFixed(1)}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimCol };
    shader.uniforms.uShadowTint = { value: shadowCol };
    shader.uniforms.uRimPower = { value: rimPower };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.uniforms.uShadowStrength = { value: shadowStrength };

    shader.fragmentShader =
      `
      uniform vec3 uRimColor;
      uniform vec3 uShadowTint;
      uniform float uRimPower;
      uniform float uRimStrength;
      uniform float uShadowStrength;
      ` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        vec3 viewDirN = normalize(vViewPosition);
        float ndv = clamp(dot(normalize(normal), viewDirN), 0.0, 1.0);
        float fresnelRim = pow(1.0 - ndv, uRimPower) * uRimStrength;
        float shadowBand = smoothstep(0.55, 0.08, ndv) * uShadowStrength;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * (0.72 + uShadowTint * 0.55), shadowBand);
        gl_FragColor.rgb += uRimColor * fresnelRim;
        #include <dithering_fragment>
        `,
      );
  };
  mat.needsUpdate = true;
  return mat;
}
