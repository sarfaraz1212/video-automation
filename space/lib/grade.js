// The last pass: a flare when the Sun is in the frame, filmic tone mapping (ACES, as three.js does it), a gentle split tone, a soft vignette,
// grain seeded by the frame number, the fade, and linear to sRGB. All of it is a function of the frame's time.
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as THREE from 'three';

export function gradePass() {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, fade: { value: 1 }, frame: { value: 0 }, grain: { value: 1 }, sun: { value: new THREE.Vector2() }, flare: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float fade, frame, grain, flare; uniform vec2 sun; varying vec2 vUv;
      const vec2 SHAPE = vec2(0.5625, 1.0);
      vec3 fit(vec3 v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
      vec3 aces(vec3 c) {
        const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        const mat3 B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
        return clamp(B * fit(A * (c / 0.6)), 0.0, 1.0);
      }
      vec3 lens(vec2 uv) {      // a soft glow and six fine rays round the Sun, and faint ghosts across the frame's middle
        vec2 d = (uv - sun) * SHAPE; float r = length(d), a = atan(d.y, d.x);
        vec3 c = vec3(1.0, 0.85, 0.62) * (0.16 * exp(-r * 22.0) + 0.04 * exp(-r * 7.0));
        c += vec3(1.0, 0.9, 0.75) * 0.16 * pow(abs(cos(a * 3.0 + 0.5)), 90.0) * exp(-r * 9.0);
        for (int i = 0; i < 3; i++) {
          float along = i == 0 ? 0.55 : i == 1 ? 1.25 : 1.6, size = i == 0 ? 0.022 : i == 1 ? 0.045 : 0.014;
          vec2 at = sun + (vec2(0.5) - sun) * (along + 0.4);
          c += (i == 1 ? vec3(0.25, 0.4, 0.8) : vec3(0.8, 0.55, 0.3)) * 0.035 * (1.0 - smoothstep(size * 0.7, size, length((uv - at) * SHAPE)));
        }
        return c;
      }
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        if (flare > 0.0) c += lens(vUv) * flare;
        c = aces(c);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c *= mix(vec3(0.95, 0.99, 1.07), vec3(1.035, 1.0, 0.955), smoothstep(0.04, 0.5, l));      // cool shadows, warm lights
        c *= 1.0 - 0.24 * smoothstep(0.3, 0.75, length((vUv - 0.5) * SHAPE));
        c = mix(c * 12.92, 1.055 * pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        float n = fract(sin(dot(floor(gl_FragCoord.xy) + vec2(mod(frame * 61.0, 997.0), mod(frame * 17.0, 991.0)), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        c += n * grain * 0.014 * (1.0 - 0.6 * l);
        gl_FragColor = vec4(clamp(c, 0.0, 1.0) * fade, 1.0);
      }`,
  });
}
