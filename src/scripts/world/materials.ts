import {
  AdditiveBlending, Color, DoubleSide, ShaderMaterial, Vector3, type IUniform, type Texture,
} from "three";
import { b2t, CHANNELS, LAMPS, SUNS } from "./config";

/** Daylight outdoors: stronger and paler than what reaches the room, so the garden keeps its greens in every mood. */
const GARDEN = /* glsl */ `vec3 outdoor(vec3 l) { return mix(l, vec3(max(max(l.r, l.g), l.b)), 0.45) * 1.75; }`;

/** Shared by reference: one write per frame relights every surface in the room. */
export type SharedUniforms = {
  uLight: IUniform<Vector3[]>; // linear colour x power, per channel
  uExposure: IUniform<number>;
  uTime: IUniform<number>;
  uDay: IUniform<number>;
  uLampPos: IUniform<Vector3[]>;
  uSkyT: IUniform<Color>;
  uSkyB: IUniform<Color>;
  uSunPos: IUniform<Vector3[]>; // sunset lamps: lens, direction, colours of the disc and power
  uSunDir: IUniform<Vector3[]>;
  uSunCore: IUniform<Color[]>;
  uSunRing: IUniform<Color[]>;
  uSunPow: IUniform<number[]>;
  uRead: IUniform<Color>; // paper colour under the reading light
};

export const createShared = (): SharedUniforms => ({
  uLight: { value: CHANNELS.map(() => new Vector3()) },
  uExposure: { value: 1 },
  uTime: { value: 0 },
  uDay: { value: 0 },
  uLampPos: { value: LAMPS.map((p) => new Vector3(...b2t(p))) },
  uSkyT: { value: new Color() },
  uSkyB: { value: new Color() },
  uSunPos: { value: SUNS.map((s) => new Vector3(...b2t(s.p))) },
  uSunDir: { value: SUNS.map((s) => new Vector3(...b2t(s.d)).normalize()) },
  uSunCore: { value: SUNS.map(() => new Color()) },
  uSunRing: { value: SUNS.map(() => new Color()) },
  uSunPow: { value: SUNS.map(() => 0) },
  uRead: { value: new Color() },
});

const OUT = /* glsl */ `
  #include <tonemapping_fragment>
 
        #include <colorspace_fragment>
`;

/**
 * Baked global illumination, relit at runtime. Each lightmap channel holds the irradiance of ONE
 * light group (sqrt-encoded greyscale), so colour and power stay free: no lights, no shadow maps,
 * three texture reads per pixel. Gloss (vertex alpha) adds a cheap highlight, masked by the same maps.
 */
export function createRoomMaterial(shared: SharedUniforms, map: Texture, lmA: Texture, lmB: Texture, scale: number[], paper = false) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...shared, map: { value: map }, lmA: { value: lmA }, lmB: { value: lmB }, uScale: { value: scale }, uHover: { value: 0 }, uFocus: { value: 0 } },
    defines: { PAPER: paper ? 1 : 0, SUNS: SUNS.length },
    vertexShader: /* glsl */ `
      attribute vec4 color; attribute vec2 uv1;
      varying vec2 vUv; varying vec2 vLm; varying vec4 vCol; varying vec3 vN; varying vec3 vP;
      #ifdef BEND // a tail: every bit turns a little more than the one before it
        uniform vec3 uPivot; uniform float uBend;
      #endif
      #ifdef CURTAIN // the same folds build_room.py modelled, written again so they can be drawn together and opened
        uniform vec3 uRail; uniform float uShut, uSway, uTime;
        float pin(float v) { float q = (v - 0.36) / 0.17; return 0.16 * exp(-q * q); }
        vec3 hang(float u, float v) { // u: 0 at the outer edge
          float open = 1.0 - uShut, p = pin(v) * open, d = (CURTAIN < 0.0 ? u : 1.0 - u), k = d * 25.1327 + (CURTAIN < 0.0 ? 1.0 : 5.0);
          float x = CURTAIN * (0.8 - u * mix(0.4, 0.865, uShut) * (1.0 - p * 2.2)), sway = uSway * (1.0 - v) * 0.016 * sin(uTime * 2.6 + u * 4.0);
          return uRail + vec3(-mix(0.038, 0.030, uShut) * sin(k) * (1.0 - p * 2.4) + sway, v * 1.265, -x + sway * 0.6);
        }
      #endif
      #ifdef LEAF // a page: an arc that swings from the right sheet over to the left one
        uniform vec3 uC, uR, uU; uniform vec2 uSize2; uniform float uTurn;
      #endif
      void main() {
        vUv = uv; vLm = uv1; vCol = color;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vN = mat3(modelMatrix) * normal;
        #ifdef BEND
          vec3 q = w.xyz - uPivot; float a = uBend * smoothstep(0.02, 0.42, length(q.xz)), c = cos(a), s = sin(a);
          w.xyz = uPivot + vec3(c * q.x + s * q.z, q.y + abs(a) * 0.03, c * q.z - s * q.x); vN = vec3(c * vN.x + s * vN.z, vN.y, c * vN.z - s * vN.x);
        #endif
        #ifdef CURTAIN
          float v = (w.y - uRail.y) / 1.265, u = (0.8 - CURTAIN * (uRail.z - w.z)) / (0.4 * (1.0 - pin(v) * 2.2));
          w.xyz = hang(u, v); vN = normalize(cross(hang(u + 0.004, v) - w.xyz, hang(u, v + 0.004) - w.xyz));
        #endif
        #ifdef LEAF
          float B = 1.25 * sin(3.14159 * uTurn) + 0.001, A = 3.14159 * uTurn - 0.35 * B, L = uSize2.x + 0.0115, s = (0.0115 + uv.x * uSize2.x) / L;
          vec3 up = cross(uR, uU); float e = A + B * s;
          w.xyz = uC - uR * (uSize2.x * 0.5 + 0.0115) + uU * (0.5 - uv.y) * uSize2.y + (uR * (sin(e) - sin(A)) + up * (cos(A) - cos(e))) * L / B + up * 0.003;
          vN = up * cos(e) - uR * sin(e); vCol.rgb *= 0.66 + 0.34 * abs(cos(e)); // darker while it stands up
        #endif
        vP = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map, lmA, lmB;
      uniform vec3 uLight[6]; uniform vec3 uLampPos[6]; uniform float uScale[6];
      uniform float uExposure, uHover, uFocus; uniform vec3 uRead;
      uniform vec3 uSunPos[SUNS], uSunDir[SUNS], uSunCore[SUNS], uSunRing[SUNS]; uniform float uSunPow[SUNS];
      varying vec2 vUv; varying vec2 vLm; varying vec4 vCol; varying vec3 vN; varying vec3 vP;
      ${GARDEN}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        #if PAPER == 1
          vec3 albedo = vCol.rgb; // pencil lines from afar; they fade as the real text arrives
          vec2 g = vec2(vUv.x, vUv.y * 9.0); float row = floor(g.y), len = 0.55 + 0.33 * hash(vec2(row, floor(vP.x * 7.0)));
          float ink = step(1.0, row) * step(row, 7.0) * smoothstep(0.24, 0.17, abs(fract(g.y) - 0.5)) * smoothstep(0.1, 0.11, g.x) * smoothstep(len + 0.01, len, g.x);
          albedo *= 1.0 - 0.42 * ink * (1.0 - uFocus);
        #else
          vec3 albedo = texture2D(map, vUv).rgb * vCol.rgb;
        #endif
        vec3 a = texture2D(lmA, vLm).rgb, b = texture2D(lmB, vLm).rgb;
        a *= a; b *= b;
        float e[6]; e[0] = a.r * uScale[0]; e[1] = a.g * uScale[1]; e[2] = a.b * uScale[2];
        e[3] = b.r * uScale[3]; e[4] = b.g * uScale[4]; e[5] = b.b * uScale[5];
        vec3 V = normalize(cameraPosition - vP);
        vec3 N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
        vec3 R = reflect(-V, N);
        float gloss = vCol.a, p = exp2(2.0 + gloss * 6.0), fres = 0.04 + 0.5 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 irr = vec3(0.0), spec = vec3(0.0);
        float outside = max(smoothstep(-0.04, -0.16, vP.y), smoothstep(2.3, 2.7, max(vP.x, max(vP.z, max(-vP.x, -vP.z) - 0.6))));
        for (int i = 0; i < 6; i++) {
          vec3 E = (i == 4 ? mix(uLight[i], outdoor(uLight[i]), outside) : uLight[i]) * e[i];
          irr += E;
          spec += E * pow(max(dot(R, normalize(uLampPos[i] - vP)), 0.0), p) * (p + 2.0);
        }
        irr += uLight[4] * 0.022; // a breath of fill so "lights off" stays readable
        irr /= 1.0 + 0.32 * max(max(irr.r, irr.g), irr.b); // next to a lamp the light saturates instead of burning to yellow
        #if PAPER == 0 // sunset lamps: a cone of colour, so the disc stretches into a drop where it grazes the wall
          for (int i = 0; i < SUNS; i++) {
            vec3 L = vP - uSunPos[i]; float far = length(L), ang = acos(clamp(dot(L / far, uSunDir[i]), -1.0, 1.0)) / 0.66;
            float wall = smoothstep(0.28, 0.12, min(vP.x + 2.1, vP.z + 2.1)) * step(-2.13, vP.x) * step(-2.13, vP.z) * step(vP.y, 2.38); // only what is on the walls, below the roof tiles
            float disc = smoothstep(1.0, 0.90, ang) * smoothstep(0.0, 0.25, -dot(N, L / far)) * wall * uSunPow[i];
            vec3 tint = mix(uSunCore[i], uSunRing[i], smoothstep(0.42, 0.86, ang)) * (0.95 + 0.55 * smoothstep(0.55, 0.0, ang));
            irr = mix(irr, tint * 1.25 + irr * 0.1, disc * 0.92); albedo = mix(albedo, max(albedo, vec3(0.13)), disc * 0.8); // even the black curtains catch it
          }
        #endif
        vec3 col = albedo * irr + spec * fres * gloss * 0.22;
        col += (albedo * 0.35 + 0.02) * uHover * (0.25 + dot(irr, vec3(0.33)));
        col += (hash(gl_FragCoord.xy) - 0.5) * 0.004 * (0.2 + col); // hides 8-bit banding in the dark moods
        gl_FragColor = vec4(max(col, 0.0) * uExposure, 1.0);
        ${OUT}
        #if PAPER == 1 // reading light: whatever the mood, ink on paper keeps its contrast
          gl_FragColor.rgb = mix(gl_FragColor.rgb, sqrt(vCol.rgb) * uRead, 0.8 * uFocus);
        #endif
      }`,
  });
}

/** Glowing things: paper lanterns, LEDs, neon, bulbs. When off they fall back to pale paper in ambient light. */
export function createEmissiveMaterial(shared: SharedUniforms, channel: number, kind: "paper" | "tube" | "glass", gain: number, boost: IUniform<number> = { value: 1 }, white = 0.45, sign = false) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...shared, uGain: { value: gain }, uHover: { value: 0 }, uBoost: boost },
    defines: { CH: channel, PAPER: kind === "paper" ? 1 : 0, GLASS: kind === "glass" ? 1 : 0, WHITE: white.toFixed(2), SIGN: sign ? 1 : 0, CAP: kind === "paper" ? "0.55" : white < 0.3 ? "0.35" : "0.0" },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP; varying float vY;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vY = position.y; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLight[6]; uniform vec3 uLampPos[6]; uniform float uGain, uExposure, uHover, uBoost, uDay;
      varying vec3 vN; varying vec3 vP; varying float vY;
      void main() {
        vec3 V = normalize(cameraPosition - vP);
        float f = abs(dot(normalize(vN), V));
        vec3 l = uLight[CH] * uBoost;
        float lum = max(max(l.r, l.g), l.b);
        vec3 amb = uLight[0] * 0.10 + uLight[1] * 0.05 + uLight[2] * 0.03 + uLight[3] * 0.04 + uLight[4] * 0.4;
        #if PAPER == 1
          float core = mix(0.35, 1.0, pow(f, 1.4));
          vec3 hot = l + l.r * vec3(0.0, 0.035, 0.01) * core;   // the bulb behind the paper warms the middle
          vec3 col = hot * core * uGain + vec3(0.85, 0.8, 0.74) * amb * (0.45 + 0.55 * f);
        #elif GLASS == 1 // the mushroom lamp: orange opal glass, hottest around the bulb under the dimple
          vec3 N = normalize(vN); if (dot(N, V) < 0.0) N = -N; vec3 q = vP - uLampPos[CH];
          float bulb = exp(-dot(q.xz, q.xz) / 0.0075) * smoothstep(-0.02, 0.05, q.y), spill = smoothstep(0.03, -0.05, q.y) * smoothstep(-0.17, -0.06, q.y);
          vec3 glass = vec3(1.0, 0.11, 0.004), glow = mix(l, glass * lum, 0.75);
          vec3 col = glow * uGain * (0.42 + 0.5 * f) + vec3(1.0, 0.36, 0.03) * lum * (bulb * 0.75 + spill * 0.12) + glass * amb * (0.8 + 0.5 * f);
          vec3 R = reflect(-V, N); float s = pow(max(dot(R, normalize(vec3(0.45, 0.75, 0.55))), 0.0), 70.0) + 0.6 * smoothstep(0.93, 0.95, dot(R, normalize(vec3(0.75, 0.5, 0.35))));
          col += (vec3(1.0, 0.8, 0.6) * (0.25 * lum + max(max(amb.r, amb.g), amb.b)) + 0.02) * s * 0.8 + pow(1.0 - f, 4.0) * (amb + l * 0.15) * 0.5;
        #else
          vec3 col = mix(l, vec3(lum), WHITE * f) * uGain + vec3(0.8) * amb;
          #if SIGN == 1 // by day white letters would vanish on the cream wall: they turn coral
            col = mix(col, vec3(0.95, 0.13, 0.07) * (0.75 + 0.35 * f), smoothstep(0.6, 1.0, uDay) * min(uBoost, 1.0));
          #endif
        #endif
        #if GLASS == 0
          col /= 1.0 + CAP * max(max(col.r, col.g), col.b); // coloured light stays coloured instead of clipping to pale yellow
        #endif
        gl_FragColor = vec4(col * (1.0 + uHover * 0.35) * uExposure, 1.0);
        ${OUT}
        #if GLASS == 1 // lit glass is painted in display colours: tone mapping would turn this orange yellow
          vec3 lit = mix(vec3(0.88, 0.20, 0.02), vec3(1.0, 0.40, 0.05), smoothstep(0.1, 0.95, f)); lit = mix(lit, vec3(1.0, 0.74, 0.26), clamp(bulb + spill * 0.3, 0.0, 1.0)) + s * vec3(0.3, 0.35, 0.3);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, lit * (1.0 + uHover * 0.1), smoothstep(0.0, 0.7, lum));
        #endif
      }`,
  });
}

/** Lens of a sunset lamp: the two colours it is throwing. */
export function createLensMaterial(shared: SharedUniforms, i: number) {
  return new ShaderMaterial({
    uniforms: { ...shared, uHover: { value: 0 } }, defines: { I: i, SUNS: SUNS.length },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir[SUNS], uSunCore[SUNS], uSunRing[SUNS]; uniform float uSunPow[SUNS], uHover; varying vec3 vN; varying vec3 vP;
      void main() {
        float k = smoothstep(0.75, 1.0, dot(normalize(vN), uSunDir[I]));
        gl_FragColor = vec4(mix(vec3(0.05, 0.05, 0.06), mix(uSunRing[I], uSunCore[I] + 0.35, k) * 1.3, uSunPow[I]) + uHover * 0.12, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Mood buttons on the wall switch: unlit domes showing the light they give. */
/** The boards with the controls: painted wood in the light of the garden, or rope when there is no texture. Never too dark to read. `thick`: seen from close by, with the rim lit from above. */
export function createBoardMaterial(shared: SharedUniforms, map: Texture | null, thick = false) {
  return new ShaderMaterial({
    uniforms: { ...shared, map: { value: map } }, defines: { ROPE: map ? 0 : 1, THICK: thick ? 1 : 0 },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vO;
      void main() { vUv = uv; vO = normal; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform vec3 uLight[6]; uniform float uExposure; varying vec2 vUv; varying vec3 vN; varying vec3 vO;
      ${GARDEN}
      void main() {
        #if ROPE == 1
          vec3 base = mix(vec3(0.86, 0.74, 0.53), vec3(0.55, 0.42, 0.25), smoothstep(0.3, 0.5, abs(fract(gl_FragCoord.y * 0.16 + vUv.x * 2.0) - 0.5)));
        #else
          vec3 base = texture2D(map, vUv).rgb;
        #endif
        float d = 0.6 + 0.5 * max(dot(normalize(vN), normalize(vec3(0.35, 0.75, 0.55))), 0.0);
        #if THICK == 1
          vec3 O = normalize(vO);
          #if ROPE == 1
            base *= 0.62 + 0.5 * smoothstep(-0.7, 0.8, O.x * 0.6 + O.y * 0.5 + O.z * 0.6);
          #else
            float rim = 1.0 - smoothstep(0.75, 0.98, O.z); // the front keeps its colour; the rim catches the light on top and falls into shade below and on the sides
            base *= mix(0.86 + 0.26 * vUv.y, 0.55 + 1.0 * max(O.y, 0.0) - 0.2 * max(-O.y, 0.0), rim);
          #endif
        #endif
        gl_FragColor = vec4(base * (outdoor(uLight[4]) * d + 0.4) * uExposure, 1.0);
        ${OUT}
      }`,
  });
}

export function createButtonMaterial(shared: SharedUniforms, top: string, bottom: string) {
  return new ShaderMaterial({
    uniforms: { ...shared, uTop: { value: new Color(top) }, uBottom: { value: new Color(bottom) }, uOn: { value: 0 }, uHover: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP; varying vec3 vL;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vL = position; vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uBottom; uniform float uOn, uHover; varying vec3 vN; varying vec3 vP; varying vec3 vL;
      void main() {
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
        vec3 base = mix(uBottom, uTop, smoothstep(-0.002, 0.002, vL.y + vL.x * 0.6));
        float d = 0.35 + 0.65 * max(dot(N, normalize(vec3(-0.3, 0.8, 0.7))), 0.0);
        float s = pow(max(dot(reflect(-V, N), normalize(vec3(-0.3, 0.8, 0.7))), 0.0), 40.0);
        vec3 col = base * d * (0.7 + uHover * 0.4) + base * uOn * 1.5 + s * 0.35;
        gl_FragColor = vec4(col, 1.0);
        ${OUT}
      }`,
  });
}

export function createScreenMaterial(shared: SharedUniforms, aspect: number) {
  return new ShaderMaterial({
    uniforms: { ...shared, uAsp: { value: aspect }, tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uFocus: { value: 0 }, uAspA: { value: 1.33 }, uAspB: { value: 1.33 }, uHover: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = vec2(uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tA, tB; uniform float uFocus, uAsp, uMix, uAspA, uAspB, uTime, uHover; varying vec2 vUv;
      vec2 cover(vec2 uv, float asp) { float s = uAsp / asp; return s > 1.0 ? vec2(uv.x, (uv.y - 0.5) / s + 0.5) : vec2((uv.x - 0.5) * s + 0.5, uv.y); }
      void main() {
        float edge = smoothstep(0.0, 0.18, uMix * 1.18 - vUv.x);
        vec3 a = texture2D(tA, cover(vUv + vec2(edge * 0.03, 0.0), uAspA)).rgb;
        vec3 b = texture2D(tB, cover(vUv - vec2((1.0 - edge) * 0.03, 0.0), uAspB)).rgb;
        vec3 c = mix(a, b, edge) * (1.12 + uHover * 0.2);
        c = mix(c, vec3(1.0, 0.956, 0.871), uFocus); // the page shown on the screen has this background: no seam where they meet
        gl_FragColor = vec4(c, 1.0);
       
        #include <colorspace_fragment>
      }`,
  });
}

/** Soft additive halo around a lamp: the look of bloom for the price of one quad. */
export function createHaloMaterial(shared: SharedUniforms, channel: number, size: [number, number], strength: number, boost: IUniform<number> = { value: 1 }) {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { ...shared, uSize: { value: size }, uStrength: { value: strength }, uBoost: boost },
    defines: { CH: channel },
    vertexShader: /* glsl */ `
      uniform vec2 uSize; varying vec2 vUv;
      void main() { vUv = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * uSize; c.z += 0.42; gl_Position = projectionMatrix * c; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLight[6]; uniform float uStrength, uBoost, uDay; varying vec2 vUv;
      void main() { float d = length(vUv); float g = pow(max(1.0 - d, 0.0), 2.6); gl_FragColor = vec4(min(uLight[CH] * uBoost, vec3(2.0)) * g * uStrength * (1.0 - 0.5 * uDay), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Dust in the lamp light. */
export function createDustMaterial(shared: SharedUniforms, dpr: IUniform<number>) {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { ...shared, uDpr: dpr },
    vertexShader: /* glsl */ `
      attribute float seed; uniform float uTime, uDpr; varying float vA;
      void main() {
        vec3 p = position; float t = uTime * 0.05 + seed * 10.0;
        p.x += sin(t * 1.3 + seed * 40.0) * 0.35; p.y += sin(t + seed * 21.0) * 0.3; p.z += cos(t * 1.1 + seed * 33.0) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = (0.4 + 0.6 * sin(uTime * 0.5 + seed * 60.0)) * smoothstep(0.4, 1.2, -mv.z);
        gl_PointSize = min((5.0 + 6.0 * seed) * uDpr / -mv.z, 9.0 * uDpr); gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLight[6]; varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; vec3 l = uLight[0] + uLight[1] * 0.4 + uLight[3] * 0.3 + uLight[4] * 0.15; gl_FragColor = vec4(l * max(vA, 0.0) * pow(max(1.0 - d, 0.0), 2.0) * 0.22, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

export function createSteamMaterial(shared: SharedUniforms) {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { ...shared },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; vec4 c = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0); c.x += position.x; gl_Position = projectionMatrix * c; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uLight[6]; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.54); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 u = vUv; u.x += (n(vec2(u.y * 2.5 - uTime * 0.35, 3.0)) - 0.5) * 0.5 * u.y;
        float s = n(vec2(u.x * 5.0, u.y * 3.0 - uTime * 0.55)) * n(vec2(u.x * 9.0 + 7.0, u.y * 4.0 - uTime * 0.8));
        float a = smoothstep(0.12, 0.6, s) * smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.35, vUv.y) * smoothstep(0.5, 0.15, abs(u.x - 0.5));
        vec3 l = uLight[0] * 0.35 + uLight[4] * 0.15 + uLight[3] * 0.1 + 0.02;
        gl_FragColor = vec4(l, a * 0.55);
        ${OUT}
      }`,
  });
}

/** Everything around the garden: one full-screen triangle, drawn last where nothing else is. */
export function createSkyMaterial(shared: SharedUniforms, aspect: IUniform<number>, pane = false) {
  return new ShaderMaterial({
    depthWrite: pane, uniforms: { ...shared, uAspect: aspect },
    defines: { PANE: pane ? 1 : 0 },
    vertexShader: /* glsl */ `
      varying vec4 vClip;
      void main() {
        #if PANE == 1
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #else
          gl_Position = vec4(position.xy, 1.0, 1.0);
        #endif
        vClip = gl_Position;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uDay, uAspect; uniform vec3 uSkyT, uSkyB; varying vec4 vClip;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main() {
        vec2 vUv = vClip.xy / vClip.w * 0.5 + 0.5; // screen space: through the window pane the sky lines up with the page behind the room
        vec2 q = vec2(vUv.x * uAspect, vUv.y), g = q * 26.0, c = floor(g), o = vec2(h2(c + 5.0), h2(c + 9.0)) * 0.6 + 0.2;
        vec3 sky = mix(uSkyB, uSkyT, smoothstep(0.0, 1.0, vUv.y));
        float r = 0.02 + 0.05 * h2(c + 2.0), s = step(0.8, h2(c)) * smoothstep(r, r * 0.4, length(g - c - o));
        sky += s * (0.6 + 0.4 * sin(uTime * 1.2 + h2(c) * 60.0)) * vec3(1.0, 0.92, 0.8) * (1.0 - uDay) * smoothstep(0.1, 0.6, vUv.y);
        sky += (h2(gl_FragCoord.xy) - 0.5) * 0.004;
        gl_FragColor = vec4(sky, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Lit PC fans: ring, hub and blurred blades drawn on a quad. */
export function createFanMaterial(shared: SharedUniforms, channel: number) {
  return new ShaderMaterial({
    side: DoubleSide, uniforms: { ...shared }, defines: { CH: channel },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLight[6]; uniform float uTime, uExposure; varying vec2 vUv;
      void main() {
        float r = length(vUv), a = atan(vUv.y, vUv.x), aa = fwidth(r) * 1.2; if (r > 0.96) discard;
        vec3 l = uLight[CH]; float lum = max(max(l.r, l.g), l.b); vec3 amb = uLight[0] * 0.08 + uLight[4] * 0.2 + uLight[1] * 0.03 + 0.004;
        float blade = 0.5 + 0.5 * sin(a * 7.0 + r * 3.5 - uTime * 5.0), disc = smoothstep(0.84, 0.84 - aa, r) * smoothstep(0.27 - aa, 0.27, r);
        float ring = smoothstep(0.85 - aa, 0.87, r) * smoothstep(0.96, 0.94, r), hub = smoothstep(0.27, 0.27 - aa, r);
        vec3 col = l * disc * (0.25 + 0.75 * smoothstep(0.25, 0.75, blade)) * (0.55 + 0.6 * r) + mix(l, vec3(lum), 0.08) * ring * 2.6 + (vec3(0.8) * amb + l * 0.35) * hub + amb * disc * blade;
        col /= 1.0 + 0.45 * max(max(col.r, col.g), col.b);
        gl_FragColor = vec4(col * uExposure, 1.0);
        ${OUT}
      }`,
  });
}

/** Tempered glass of the PC: almost nothing, plus two soft streaks and the glow of the case on its edges. */
export function createGlassMaterial(shared: SharedUniforms) {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { ...shared },
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLight[6]; varying vec2 vUv; varying vec3 vP;
      void main() {
        vec3 V = normalize(cameraPosition - vP); float d = vUv.x + vUv.y * 0.55 + V.y * 0.5 + V.x * 0.25;
        float s = smoothstep(0.62, 0.64, d) * smoothstep(0.80, 0.78, d) + 0.6 * smoothstep(0.84, 0.86, d) * smoothstep(0.91, 0.89, d);
        vec2 e = min(vUv, 1.0 - vUv); float edge = smoothstep(0.012, 0.0, min(e.x, e.y));
        vec3 l = uLight[0] * 0.10 + uLight[1] * 0.04 + uLight[4] * 0.16 + uLight[3] * 0.05;
        gl_FragColor = vec4(l * (s * 0.45 + 0.05) + uLight[3] * edge * 0.12, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
