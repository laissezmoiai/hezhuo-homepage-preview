/**
 * 和琢 · 智能旅行调度系统 — WebGL2 Cinematic Physical Rendering Engine
 *
 * Pipeline Architecture (WebGL2 / GLSL ES 3.00):
 *  - Pass 1A [HDR RGBA16F FBO]: 3D Terrain Raymarching (Analytical Derivative Eroded FBM)
 *            + Cook-Torrance GGX Microfacet PBR Alpine Lake & Rock/Snow Shading
 *            + Physical Rayleigh & Henyey-Greenstein Mie Atmospheric Scattering
 *            + Beer-Powder Volumetric Cloud Sea Raymarching (writes linear hit depth to .a)
 *  - Pass 1B [HDR Additive Geometry in Scene FBO]:
 *            3D Great-Circle Travel Dispatch Flight Ribbons (with raymarched terrain depth occlusion)
 *            + 3D Divergence-Free Curl-Noise (RK2 Advected) Luminous Atmospheric Particles
 *  - Pass 2  [HDR Half-Res FBO]: Soft-Knee HDR Luminance Extraction + 9-Tap Horizontal Optical Bloom
 *  - Pass 3  [HDR Half-Res FBO]: 9-Tap Vertical + Anamorphic Wide Halo Optical Bloom
 *  - Pass 4  [Screen Backbuffer]: Multi-Scale HDR Bloom Composite + Subtle Optical Vignette
 *            + Narkowicz ACES Filmic Tone Mapping + sRGB Encoding + IGN Film Dither
 *
 * Physical Simulation:
 *  - Second-Order Critically Damped Spring Solver (Camera Parallax & Sun Celestial Mechanics)
 *  - 3D Incompressible Curl-Noise Fluid Field (∇ × ψ) for Aerial Gold-Dust Motes
 */

(function () {
  'use strict';

  // ==================== Physical Sky Presets (Celestial Angles & Atmosphere) ====================
  const SKY_PRESETS = {
    dawn: {
      // 破晓金峦：暖金朝阳初升于远山峡谷口，云海透金，青黛远山
      sunElev: 0.145,
      sunAzim: -0.26,
      cloudDensity: 1.0,
      starStrength: 0.04,
      exposure: 1.08,
      arcBoost: 1.0
    },
    dusk: {
      // 暮色霞蔚：落日低垂霞光万道，玫瑰琥珀云顶与深邃松青湖影
      sunElev: 0.045,
      sunAzim: -0.38,
      cloudDensity: 1.15,
      starStrength: 0.25,
      exposure: 1.14,
      arcBoost: 1.28
    },
    night: {
      // 星河夜航：苍山月华与漫天星穹，鎏金与翡翠跨城航迹璀璨夺目
      sunElev: -0.14,
      sunAzim: -0.22,
      cloudDensity: 0.78,
      starStrength: 1.0,
      exposure: 1.24,
      arcBoost: 1.75
    }
  };

  // ==================== GLSL ES 3.00 Shaders ====================

  const FULLSCREEN_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  // Fullscreen triangle (zero vertex buffer overhead, perfect diagonal cache locality)
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = pos;
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}
`;

  // Pass 1A: Raymarched Eroded Mountains + Volumetric Cloud Sea + PBR Lake + Physical Sky
  const RAYMARCH_SCENE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uCamPos;
uniform vec3 uCamTarget;
uniform vec3 uSunDir;
uniform float uCloudDensity;
uniform float uStarStrength;

const float PI = 3.14159265359;
const float WATER_LEVEL = 0.08;
const float MAX_DIST = 68.0;

// Interleaved Gradient Noise (Jimenez 2014) for zero-banding volumetric jitter
float ign(vec2 p) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(p, magic.xy)));
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// 2D Value Noise with Analytical Derivatives: returns vec3(value, dV/dx, dV/dy)
vec3 noised(vec2 x) {
  vec2 f = fract(x);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 du = 6.0 * f * (1.0 - f);

  vec2 i = floor(x);
  float a = hash21(i + vec2(0.0, 0.0));
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));

  float k0 = a;
  float k1 = b - a;
  float k2 = c - a;
  float k4 = a - b - c + d;

  return vec3(
    k0 + k1 * u.x + k2 * u.y + k4 * u.x * u.y,
    du * (vec2(k1, k2) + k4 * u.yx)
  );
}

// 3D Value Noise for Volumetric Cloud Sea
float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);

  vec2 uv = (i.xy + vec2(37.0, 239.0) * i.z) + f.xy;
  float a = hash21(floor(uv));
  float b = hash21(floor(uv) + vec2(1.0, 0.0));
  float c = hash21(floor(uv) + vec2(0.0, 1.0));
  float d = hash21(floor(uv) + vec2(1.0, 1.0));
  float v0 = mix(mix(a, b, fract(uv.x)), mix(c, d, fract(uv.x)), fract(uv.y));

  vec2 uv2 = uv + vec2(37.0, 239.0);
  float a2 = hash21(floor(uv2));
  float b2 = hash21(floor(uv2) + vec2(1.0, 0.0));
  float c2 = hash21(floor(uv2) + vec2(0.0, 1.0));
  float d2 = hash21(floor(uv2) + vec2(1.0, 1.0));
  float v1 = mix(mix(a2, b2, fract(uv2.x)), mix(c2, d2, fract(uv2.x)), fract(uv2.y));

  return mix(v0, v1, f.z);
}

const mat2 ROT_M = mat2(0.80, -0.60, 0.60, 0.80);

// Physically-Inspired Analytical Eroded Mountain Heightfield
// Continuous deep alpine fjord river carved cleanly from foreground to distant horizon pass!
float terrainHeight(vec2 p, int octaves) {
  // Winding fjord river channel centered gracefully left-of-center
  float riverCenter = sin(p.y * 0.095 - 0.35) * 1.95 - 1.25;
  float valleyDist = abs(p.x - riverCenter);
  float valleyMask = smoothstep(1.35, 6.2, valleyDist);
  float riverBedCarve = exp(-(valleyDist * valleyDist) / 2.8) * 0.65;

  vec2 q = p * 0.155;
  float h = 0.0;
  float amp = 2.75;
  vec2 dsum = vec2(0.0);

  for (int i = 0; i < 7; i++) {
    if (i >= octaves) break;
    vec3 n = noised(q);
    dsum += n.yz;
    // Iq hydraulic ridge erosion damping by accumulated gradient magnitude
    float ridge = 1.0 - abs(n.x * 2.0 - 1.0);
    ridge = ridge * ridge;
    h += amp * mix(n.x, ridge, 0.54) / (1.0 + 0.36 * dot(dsum, dsum));
    q = ROT_M * q * 2.04 + vec2(1.7, 9.2);
    amp *= 0.485;
  }

  // Grand mountain walls rising around the continuous mirror-like fjord river
  float macroLift = pow(valleyMask, 1.22) * (0.98 + 0.20 * sin(p.y * 0.06 + 0.8));
  return h * (0.06 + 1.22 * macroLift) - 0.12 - riverBedCarve;
}

vec3 calcTerrainNormal(vec3 pos, float t) {
  float eps = max(0.018, 0.0014 * t);
  int oct = (t < 24.0) ? 7 : 5;
  float hC = terrainHeight(pos.xz, oct);
  float hX = terrainHeight(pos.xz + vec2(eps, 0.0), oct);
  float hZ = terrainHeight(pos.xz + vec2(0.0, eps), oct);
  return normalize(vec3(hC - hX, eps, hC - hZ));
}

// Soft raymarched terrain self-shadowing
float calcSoftShadow(vec3 ro, vec3 rd) {
  float res = 1.0;
  float t = 0.18;
  for (int i = 0; i < 18; i++) {
    vec3 p = ro + rd * t;
    if (p.y > 5.8) break;
    float h = p.y - terrainHeight(p.xz, 4);
    res = min(res, 9.0 * h / t);
    if (res < 0.02) return 0.02;
    t += clamp(h * 0.65, 0.14, 1.4);
  }
  return clamp(res, 0.02, 1.0);
}

// ==================== Cook-Torrance Microfacet PBR Helpers ====================
float D_GGX(float NoH, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float d = (NoH * NoH) * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 1e-5);
}

float G_SchlickGGX(float NoV, float roughness) {
  float r = roughness + 1.0;
  float k = (r * r) / 8.0;
  return NoV / max(NoV * (1.0 - k) + k, 1e-4);
}

float G_Smith(float NoV, float NoL, float roughness) {
  return G_SchlickGGX(NoV, roughness) * G_SchlickGGX(NoL, roughness);
}

vec3 F_Schlick(float cosTheta, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

// ==================== Physical Rayleigh + Henyey-Greenstein Mie Sky ====================
vec3 evalPhysicalSky(vec3 rd, vec3 sunDir) {
  float sunY = sunDir.y;
  float dayFactor = smoothstep(-0.12, 0.22, sunY);
  float twilight = smoothstep(-0.16, 0.06, sunY) * (1.0 - smoothstep(0.06, 0.26, sunY));
  float nightFactor = 1.0 - smoothstep(-0.15, 0.05, sunY);

  float mu = clamp(dot(rd, sunDir), -1.0, 1.0);
  float horizon = pow(1.0 - clamp(max(rd.y, 0.0), 0.0, 1.0), 3.2);

  // Zenith & Horizon Rayleigh base palettes (Deep Emerald-Sapphire Sky -> Champagne Dawn Horizon)
  vec3 zenithDay = vec3(0.055, 0.155, 0.225);
  vec3 zenithDusk = vec3(0.032, 0.068, 0.125);
  vec3 zenithNight = vec3(0.008, 0.020, 0.032);

  vec3 horizDay = vec3(0.88, 0.64, 0.36);
  vec3 horizDusk = vec3(0.95, 0.42, 0.18);
  vec3 horizNight = vec3(0.026, 0.072, 0.078);

  vec3 zenith = mix(mix(zenithNight, zenithDusk, smoothstep(-0.14, 0.04, sunY)), zenithDay, smoothstep(0.04, 0.22, sunY));
  vec3 horiz = mix(mix(horizNight, horizDusk, smoothstep(-0.14, 0.04, sunY)), horizDay, smoothstep(0.04, 0.22, sunY));

  vec3 sky = mix(zenith, horiz, horizon);

  // Henyey-Greenstein Mie forward scattering lobe around sun
  float g = 0.78;
  float hg = (1.0 - g * g) / (4.0 * PI * pow(max(1.0 + g * g - 2.0 * g * mu, 1e-3), 1.5));
  vec3 sunColor = mix(vec3(1.6, 0.58, 0.22), vec3(1.45, 1.15, 0.72), smoothstep(0.0, 0.22, sunY));
  float sunVis = smoothstep(-0.08, 0.05, sunY);
  sky += sunColor * hg * 0.55 * sunVis;

  // Crisp HDR solar disc (triggers multi-pass optical bloom)
  float sunDisc = smoothstep(0.9991, 0.99975, mu);
  sky += sunColor * sunDisc * 9.5 * sunVis;

  // Twilight golden-rose atmospheric band
  sky += vec3(0.45, 0.16, 0.07) * twilight * pow(max(mu, 0.0), 3.0) * horizon;

  // Subtle emerald aurora veil & crisp starfield in Night mode
  if (uStarStrength > 0.02 && rd.y > 0.01) {
    vec2 starUv = rd.xz / (rd.y + 0.35) * 48.0;
    vec2 gv = fract(starUv) - 0.5;
    vec2 id = floor(starUv);
    float rnd = hash21(id);
    if (rnd > 0.965) {
      float d = length(gv);
      float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + rnd * 40.0);
      float star = smoothstep(0.14, 0.0, d) * twinkle * smoothstep(0.02, 0.28, rd.y);
      sky += vec3(1.4, 1.32, 1.15) * star * uStarStrength * 2.2;
    }
    // Subtle mountain-emerald aurora ribbon
    float aurWave = sin(rd.x * 4.5 + uTime * 0.25) * 0.5 + 0.5;
    float aurBand = exp(-pow((rd.y - 0.26 - 0.06 * aurWave) * 7.0, 2.0));
    sky += vec3(0.04, 0.24, 0.17) * aurBand * nightFactor * 0.65;
  }

  return max(sky, vec3(0.0));
}

// ==================== Volumetric Valley Cloud Sea Density ====================
float sampleCloudDensity(vec3 p) {
  // Cloud slab nestled gently in the alpine valley [0.22 .. 1.38]
  float hFrac = (p.y - 0.20) / 1.18;
  if (hFrac <= 0.0 || hFrac >= 1.0) return 0.0;
  float verticalProfile = smoothstep(0.0, 0.24, hFrac) * smoothstep(1.0, 0.45, hFrac);

  vec3 wind = vec3(uTime * 0.13, 0.0, uTime * 0.22);
  vec3 q = p * vec3(0.32, 0.75, 0.28) + wind;
  float f = 0.55 * noise3(q) + 0.30 * noise3(q * 2.07 - wind * 0.6) + 0.15 * noise3(q * 4.15);

  float dens = smoothstep(0.47, 0.78, f) * verticalProfile * uCloudDensity;
  return dens;
}

void main() {
  vec2 fragCoord = vUv * uResolution;
  vec2 p = (2.0 * fragCoord - uResolution) / uResolution.y;

  // Camera Basis Matrix
  vec3 ro = uCamPos;
  vec3 cw = normalize(uCamTarget - ro);
  vec3 cu = normalize(cross(cw, vec3(0.0, 1.0, 0.0)));
  vec3 cv = cross(cu, cw);
  vec3 rd = normalize(p.x * cu + p.y * cv + 1.72 * cw);

  vec3 sunDir = normalize(uSunDir);
  float sunVis = smoothstep(-0.10, 0.12, sunDir.y);
  vec3 sunRadiance = mix(
    vec3(0.18, 0.32, 0.42), // Moonlight in night preset
    mix(vec3(3.4, 1.55, 0.65), vec3(3.2, 2.55, 1.75), smoothstep(0.02, 0.22, sunDir.y)),
    sunVis
  );
  vec3 lightDir = (sunDir.y > -0.05) ? sunDir : normalize(vec3(-0.35, 0.48, 0.80));

  vec3 skyCol = evalPhysicalSky(rd, sunDir);

  // ==================== 1. Raymarch Terrain & Alpine Water ====================
  float t = 0.35;
  float hitType = 0.0; // 0 = sky, 1 = terrain, 2 = water
  float tMax = MAX_DIST;

  // Early sky exit if ray starts above highest peak and points upward
  if (!(ro.y > 5.8 && rd.y > 0.0)) {
    for (int i = 0; i < 68; i++) {
      vec3 pos = ro + rd * t;
      if (pos.y > 6.2 && rd.y > 0.0) break;

      float hTerr = terrainHeight(pos.xz, 4);
      float hSurf = max(hTerr, WATER_LEVEL);
      float diff = pos.y - hSurf;

      if (diff < 0.0035 * t) {
        hitType = (WATER_LEVEL > hTerr + 0.004) ? 2.0 : 1.0;
        break;
      }
      t += max(0.05, diff * 0.54) + t * 0.0055;
      if (t > tMax) break;
    }
  }

  vec3 col = skyCol;
  float linearHitDist = MAX_DIST;

  if (hitType > 0.5 && t <= tMax) {
    linearHitDist = t;
    vec3 pos = ro + rd * t;
    vec3 V = -rd;

    if (hitType < 1.5) {
      // ---------- PBR Mountain Rock, Jade Forest & Alpine Snow ----------
      vec3 N = calcTerrainNormal(pos, t);
      float slope = clamp(N.y, 0.0, 1.0);
      float alt = pos.y;

      // Rich mineral basalt, mountain pine jade, and high-altitude golden snow
      vec3 rockBase = vec3(0.048, 0.062, 0.058);
      vec3 jadeForest = vec3(0.042, 0.115, 0.078);
      vec3 snowAlbedo = vec3(0.68, 0.72, 0.75);

      float forestMask = smoothstep(0.10, 0.75, alt) * (1.0 - smoothstep(1.45, 2.55, alt)) * smoothstep(0.55, 0.84, slope);
      float snowMask = smoothstep(1.85, 3.05, alt) * smoothstep(0.48, 0.78, slope);

      vec3 albedo = mix(rockBase, jadeForest, forestMask);
      albedo = mix(albedo, snowAlbedo, snowMask);
      float roughness = mix(0.78, 0.36, snowMask);

      float NoL = max(dot(N, lightDir), 0.0);
      float NoV = max(dot(N, V), 0.001);
      vec3 H = normalize(lightDir + V);
      float NoH = max(dot(N, H), 0.0);
      float VoH = max(dot(V, H), 0.0);

      float shadow = (NoL > 0.001 && t < 42.0) ? calcSoftShadow(pos + N * 0.04, lightDir) : 0.15;

      // Cook-Torrance Specular + Energy-Conserving Lambertian Diffuse
      vec3 F0 = vec3(0.045);
      float D = D_GGX(NoH, roughness);
      float G = G_Smith(NoV, NoL, roughness);
      vec3 F = F_Schlick(VoH, F0);
      vec3 spec = (D * G * F) / max(4.0 * NoV * NoL, 0.001);
      vec3 kD = vec3(1.0) - F;

      vec3 direct = (kD * albedo / PI + spec) * sunRadiance * NoL * shadow;

      // Hemispheric Sky & Valley Bounce Ambient
      vec3 skyAmb = mix(vec3(0.025, 0.065, 0.075), vec3(0.14, 0.22, 0.26), sunVis);
      float ao = clamp(0.45 + 0.55 * smoothstep(-0.1, 1.8, alt), 0.25, 1.0);
      vec3 ambient = albedo * skyAmb * (0.55 + 0.45 * N.y) * ao;

      // Subtle warm golden bounce from valley clouds
      ambient += albedo * vec3(0.22, 0.13, 0.05) * clamp(1.0 - N.y, 0.0, 1.0) * sunVis * 0.35;

      col = direct + ambient;
    } else {
      // ---------- PBR Crystalline Alpine Fjord Lake (FBM Micro-Waves + Beer-Lambert Depth) ----------
      float bedH = terrainHeight(pos.xz, 5);
      float waterDepth = clamp((WATER_LEVEL - bedH) * 4.5, 0.0, 1.0);

      vec2 wFlow1 = pos.xz * 2.4 + vec2(uTime * 0.22, uTime * 0.34);
      vec2 wFlow2 = pos.xz * 5.8 - vec2(uTime * 0.18, uTime * 0.28);
      vec2 dWave = noised(wFlow1).yz * 0.022 + noised(wFlow2).yz * 0.012;
      vec3 ripple = vec3(dWave.x, 1.0, dWave.y);
      vec3 N = normalize(mix(ripple, vec3(0.0, 1.0, 0.0), smoothstep(7.0, 36.0, t)));

      vec3 R = reflect(rd, N);
      R.y = max(R.y, 0.02);
      vec3 reflSky = evalPhysicalSky(R, sunDir);

      // Soft distant mountain reflection silhouette in the lake
      float hCheck = terrainHeight(pos.xz + R.xz * 6.0, 3);
      float mntOcc = smoothstep(0.35, 2.2, hCheck - R.y * 5.2);
      vec3 mntReflCol = mix(vec3(0.014, 0.036, 0.034), vec3(0.052, 0.095, 0.085), sunVis);
      vec3 envRefl = mix(reflSky, mntReflCol, mntOcc * 0.68);

      float NoV = max(dot(N, V), 0.001);
      vec3 F = F_Schlick(NoV, vec3(0.052));

      // Cook-Torrance Sun Glitter Path on Water
      vec3 H = normalize(lightDir + V);
      float NoL = max(dot(N, lightDir), 0.0);
      float NoH = max(dot(N, H), 0.0);
      float D = D_GGX(NoH, 0.068);
      float G = G_Smith(NoV, NoL, 0.068);
      vec3 sunGlint = (D * G * F) / max(4.0 * NoV * max(NoL, 0.05), 0.001) * sunRadiance * NoL * 0.78;

      vec3 shallowBed = vec3(0.028, 0.042, 0.036) * (0.35 + 0.65 * sunVis);
      vec3 deepJadeWater = mix(vec3(0.007, 0.022, 0.026), vec3(0.016, 0.062, 0.058), sunVis);
      vec3 waterBody = mix(shallowBed, deepJadeWater, waterDepth);
      col = mix(waterBody, envRefl, F * (0.45 + 0.55 * waterDepth)) + sunGlint * waterDepth;
    }

    // Physical Aerial Perspective (Exponential Rayleigh/Mie Distance In-Scattering)
    float fogAmount = 1.0 - exp(-0.00072 * t * t);
    col = mix(col, skyCol, clamp(fogAmount, 0.0, 0.96));
  }

  // ==================== 2. Volumetric Cloud Sea Raymarching (Beer-Powder Law) ====================
  // Intersect ray with valley cloud slab y in [0.20, 1.38]
  float cMin = 0.20;
  float cMax = 1.38;
  float tNear = 0.25;
  float tFar = min(linearHitDist, 38.0);

  if (abs(rd.y) > 0.0005) {
    float ty0 = (cMin - ro.y) / rd.y;
    float ty1 = (cMax - ro.y) / rd.y;
    tNear = max(tNear, min(ty0, ty1));
    tFar = min(tFar, max(ty0, ty1));
  } else if (ro.y < cMin || ro.y > cMax) {
    tFar = -1.0;
  }

  if (tFar > tNear && uCloudDensity > 0.01) {
    int STEPS = 16;
    float dt = (tFar - tNear) / float(STEPS);
    float jitter = ign(fragCoord + fract(uTime) * 100.0);
    float tc = tNear + dt * jitter;

    vec3 cloudAcc = vec3(0.0);
    float transmittance = 1.0;
    float cosTheta = dot(rd, lightDir);
    float phase = 0.35 + 0.65 * pow(max(cosTheta * 0.5 + 0.5, 0.0), 3.0);

    vec3 cloudSunCol = mix(vec3(0.16, 0.28, 0.34), vec3(1.55, 1.08, 0.62), sunVis);
    vec3 cloudAmbCol = mix(vec3(0.03, 0.065, 0.08), vec3(0.18, 0.26, 0.30), sunVis);

    for (int i = 0; i < 16; i++) {
      if (transmittance < 0.03) break;
      vec3 cp = ro + rd * tc;
      float dens = sampleCloudDensity(cp);
      if (dens > 0.004) {
        // Directional derivative toward sun for realistic cloud self-shadowing & golden rim
        float densSun = sampleCloudDensity(cp + lightDir * 0.38);
        float lightTrans = exp(-densSun * 2.4);
        float powder = 1.0 - exp(-dens * 3.2);

        vec3 lum = cloudAmbCol + cloudSunCol * lightTrans * (0.45 + 0.85 * powder) * phase;
        float alpha = 1.0 - exp(-dens * dt * 1.15);
        cloudAcc += transmittance * lum * alpha;
        transmittance *= (1.0 - alpha);
      }
      tc += dt;
    }

    // Distance fade on clouds so horizon blends seamlessly
    float cloudFade = 1.0 - smoothstep(26.0, 40.0, tNear);
    col = col * mix(1.0, transmittance, cloudFade) + cloudAcc * cloudFade;
  }

  // Store linearHitDist in alpha for Pass 1B true 3D mountain occlusion!
  fragColor = vec4(max(col, vec3(0.0)), linearHitDist);
}
`;

  // Pass 1B: 3D Travel Flight Arcs & 3D Curl-Noise Particles (Depth-Tested vs Raymarched Mountains)
  const ARC_RIBBON_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNext;
layout(location = 2) in vec3 aMeta; // x = u (0..1 along route), y = side (-1..1), z = routeIndex

uniform mat4 uViewProj;
uniform vec3 uCamPos;
uniform vec2 uResolution;

out float vU;
out float vSide;
out float vRouteId;
out float vLinearDepth;

void main() {
  vU = aMeta.x;
  vSide = aMeta.y;
  vRouteId = aMeta.z;
  vLinearDepth = length(aPos - uCamPos);

  vec4 clipCurr = uViewProj * vec4(aPos, 1.0);
  vec4 clipNext = uViewProj * vec4(aNext, 1.0);

  vec2 ndcCurr = clipCurr.xy / max(clipCurr.w, 0.001);
  vec2 ndcNext = clipNext.xy / max(clipNext.w, 0.001);

  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  vec2 dir = normalize((ndcNext - ndcCurr) * aspect + vec2(1e-5));
  vec2 normal = vec2(-dir.y, dir.x) / aspect;

  // Screen-space consistent anti-aliased silk-fine glowing ribbon thickness
  float pixelWidth = 0.0072;
  clipCurr.xy += normal * aMeta.y * pixelWidth * clipCurr.w;
  gl_Position = clipCurr;
}
`;

  const ARC_RIBBON_FRAG = `#version 300 es
precision highp float;

in float vU;
in float vSide;
in float vRouteId;
in float vLinearDepth;

out vec4 fragColor;

uniform sampler2D uSceneDepthTex;
uniform vec2 uResolution;
uniform float uTime;
uniform float uArcBoost;

void main() {
  vec2 screenUv = gl_FragCoord.xy / uResolution;
  float sceneDist = texture(uSceneDepthTex, screenUv).a;

  // True 3D occlusion against raymarched mountain ridges!
  float occ = smoothstep(vLinearDepth - 0.35, vLinearDepth + 0.25, sceneDist);
  if (occ <= 0.005) discard;

  // Gaussian ribbon profile across width
  float profile = exp(-vSide * vSide * 4.8);
  float endFade = smoothstep(0.0, 0.07, vU) * smoothstep(1.0, 0.93, vU);

  // Base subtle golden-jade silk thread
  vec3 baseGold = vec3(1.45, 0.96, 0.38);
  vec3 jadeTint = vec3(0.28, 1.25, 0.85);
  vec3 threadCol = mix(baseGold, jadeTint, 0.28 * sin(vRouteId * 2.1 + vU * 3.14));

  // Traveling HDR Dispatch Comet Head + Luminous Wake
  float speed = 0.16 + 0.025 * mod(vRouteId, 3.0);
  float headPos = fract(uTime * speed + vRouteId * 0.27);
  float d = headPos - vU;
  if (d < 0.0) d += 1.0;

  float cometWake = exp(-d * 11.5) * step(d, 0.55);
  float cometHead = exp(-pow((d - 0.012) * 58.0, 2.0));

  // Destination & Origin gentle pulse nodes
  float endpointPulse = (exp(-vU * 36.0) + exp(-(1.0 - vU) * 36.0)) * (0.65 + 0.35 * sin(uTime * 2.8 + vRouteId));

  vec3 hdrEmit = threadCol * (0.28 + 2.4 * cometWake + 1.3 * endpointPulse)
               + vec3(8.5, 5.8, 2.2) * cometHead;

  vec3 finalRgb = hdrEmit * profile * endFade * occ * uArcBoost;
  fragColor = vec4(finalRgb, 0.0);
}
`;

  // 3D Curl-Noise Atmospheric Gold-Dust Particles
  const PARTICLE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec4 aParticle; // xyz = worldPos, w = phaseSeed

uniform mat4 uViewProj;
uniform vec3 uCamPos;
uniform vec2 uResolution;
uniform float uTime;

out float vLinearDepth;
out float vSeed;

void main() {
  vLinearDepth = length(aParticle.xyz - uCamPos);
  vSeed = aParticle.w;

  vec4 clip = uViewProj * vec4(aParticle.xyz, 1.0);
  gl_Position = clip;

  float sizeFactor = clamp(24.0 / max(vLinearDepth, 1.5), 1.8, 9.5);
  float breathe = 0.75 + 0.25 * sin(uTime * 1.8 + aParticle.w * 19.0);
  gl_PointSize = sizeFactor * breathe * (uResolution.y / 900.0);
}
`;

  const PARTICLE_FRAG = `#version 300 es
precision highp float;

in float vLinearDepth;
in float vSeed;
out vec4 fragColor;

uniform sampler2D uSceneDepthTex;
uniform vec2 uResolution;
uniform float uArcBoost;

void main() {
  vec2 screenUv = gl_FragCoord.xy / uResolution;
  float sceneDist = texture(uSceneDepthTex, screenUv).a;
  float occ = smoothstep(vLinearDepth - 0.4, vLinearDepth + 0.2, sceneDist);
  if (occ <= 0.01) discard;

  vec2 pc = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(pc, pc);
  if (r2 > 1.0) discard;

  float bokeh = exp(-r2 * 3.4);
  vec3 col = mix(vec3(2.2, 1.55, 0.68), vec3(0.55, 1.75, 1.25), fract(vSeed * 7.13));
  float distFade = smoothstep(34.0, 5.0, vLinearDepth);

  fragColor = vec4(col * bokeh * occ * distFade * 0.62 * uArcBoost, 0.0);
}
`;

  // Pass 2 & Pass 3: Soft-Knee HDR Threshold + Separable 9-Tap Optical Bloom
  const BLOOM_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTex;
uniform vec2 uTexelSize;
uniform vec2 uDirection;
uniform float uThreshold; // > 0 on first pass, 0 on second pass

vec3 prefilterHDR(vec3 c, float threshold) {
  float br = max(c.r, max(c.g, c.b));
  float knee = threshold * 0.55;
  float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee);
  soft = (soft * soft) / max(4.0 * knee, 1e-4);
  float contrib = max(soft, br - threshold) / max(br, 1e-4);
  return c * max(contrib, 0.0);
}

void main() {
  const float w0 = 0.227027;
  const float w1 = 0.316216;
  const float w2 = 0.070270;

  vec2 off1 = uDirection * uTexelSize * 1.384615;
  vec2 off2 = uDirection * uTexelSize * 3.230769;
  // Subtle anamorphic horizontal wideness on horizontal pass
  if (uDirection.x > 0.5) {
    off1.x *= 1.35;
    off2.x *= 1.35;
  }

  vec3 c0 = texture(uTex, vUv).rgb;
  vec3 c1a = texture(uTex, vUv + off1).rgb;
  vec3 c1b = texture(uTex, vUv - off1).rgb;
  vec3 c2a = texture(uTex, vUv + off2).rgb;
  vec3 c2b = texture(uTex, vUv - off2).rgb;

  if (uThreshold > 0.0) {
    c0 = prefilterHDR(c0, uThreshold);
    c1a = prefilterHDR(c1a, uThreshold);
    c1b = prefilterHDR(c1b, uThreshold);
    c2a = prefilterHDR(c2a, uThreshold);
    c2b = prefilterHDR(c2b, uThreshold);
  }

  vec3 sum = c0 * w0 + (c1a + c1b) * w1 + (c2a + c2b) * w2;
  fragColor = vec4(sum, 1.0);
}
`;

  // Pass 4: Cinema Post-Process Composite + ACES Filmic Tone Mapping + Film Dither
  const COMPOSITE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uSceneTex;
uniform sampler2D uBloomTex;
uniform vec2 uResolution;
uniform float uExposure;

// Krzysztof Narkowicz ACES Filmic Tone Mapping Curve
vec3 ACESFilm(vec3 x) {
  float a = 2.51;
  float b = 0.03;
  float c = 2.43;
  float d = 0.59;
  float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

float ign(vec2 p) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(p, magic.xy)));
}

void main() {
  // Subtle lateral chromatic micro-dispersion near lens edges
  vec2 centered = vUv - 0.5;
  float r2 = dot(centered, centered);
  vec2 caOffset = centered * r2 * 0.0035;

  float r = texture(uSceneTex, vUv + caOffset).r;
  float g = texture(uSceneTex, vUv).g;
  float b = texture(uSceneTex, vUv - caOffset).b;
  vec3 hdr = vec3(r, g, b);

  vec3 bloom = texture(uBloomTex, vUv).rgb;
  hdr += bloom * 0.62;

  // Optical cinema lens vignette + subtle right-side contrast cushion behind glass login card
  float vig = 1.0 - r2 * 0.42;
  float cardReadabilityVeil = mix(1.0, 0.80, smoothstep(0.48, 0.92, vUv.x));
  hdr *= vig * cardReadabilityVeil * uExposure;

  // ACES Filmic Tone Mapping + Linear-to-sRGB Gamma
  vec3 ldr = ACESFilm(hdr);
  ldr = pow(max(ldr, vec3(0.0)), vec3(1.0 / 2.2));

  // Sub-bit film grain dithering to eliminate 8-bit sky gradient banding
  float dither = (ign(gl_FragCoord.xy) - 0.5) / 255.0;
  fragColor = vec4(ldr + dither, 1.0);
}
`;

  // ==================== Math, Matrix & 3D Curl-Noise Physics Helpers ====================

  function vec3Sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vec3Cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function vec3Dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vec3Norm(a) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  }

  /**
   * Builds the EXACT perspective ViewProjection matrix matching the raymarcher's
   * pinhole camera (`rd = normalize(p.x * cu + p.y * cv + focal * cw)`, focal = 1.72)
   * so 3D Flight Arcs and 3D Curl-Noise Particles lock pixel-accurately onto the raymarched mountains!
   */
  function buildMatchingViewProj(camPos, camTarget, aspect) {
    const cw = vec3Norm(vec3Sub(camTarget, camPos)); // forward (+Z in raymarcher)
    const cu = vec3Norm(vec3Cross(cw, [0, 1, 0]));   // right (+X)
    const cv = vec3Cross(cu, cw);                    // up (+Y)

    // Standard camera view matrix where camera looks down -Z_cam = cw
    const bz = [-cw[0], -cw[1], -cw[2]];
    const view = new Float32Array([
      cu[0], cv[0], bz[0], 0,
      cu[1], cv[1], bz[1], 0,
      cu[2], cv[2], bz[2], 0,
      -vec3Dot(cu, camPos), -vec3Dot(cv, camPos), -vec3Dot(bz, camPos), 1
    ]);

    // In raymarcher: p.y = (2*y - H)/H in [-1, 1], p.x in [-aspect, aspect], rd = p.x*cu + p.y*cv + 1.72*cw
    // Thus tan(fovY / 2) = 1.0 / 1.72 => f = 1.72
    const f = 1.72;
    const near = 0.25;
    const far = 90.0;
    const nf = 1.0 / (near - far);

    const proj = new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0
    ]);

    // Multiply proj * view (column-major)
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        out[col * 4 + row] =
          proj[0 * 4 + row] * view[col * 4 + 0] +
          proj[1 * 4 + row] * view[col * 4 + 1] +
          proj[2 * 4 + row] * view[col * 4 + 2] +
          proj[3 * 4 + row] * view[col * 4 + 3];
      }
    }
    return out;
  }

  // Smooth trigonometric vector potential ψ(x,y,z,t) -> Divergence-Free Curl ∇ × ψ
  function samplePotential(x, y, z, t) {
    const p1 = Math.sin(x * 0.42 + t * 0.35) * Math.cos(z * 0.38 - t * 0.22) + Math.sin(y * 0.65 + z * 0.31);
    const p2 = Math.cos(y * 0.48 - t * 0.28) * Math.sin(x * 0.36 + z * 0.44) + Math.cos(z * 0.52 + t * 0.19);
    const p3 = Math.sin(z * 0.40 + t * 0.31) * Math.cos(x * 0.45 + y * 0.37) + Math.sin(x * 0.58 - t * 0.25);
    return [p1, p2, p3];
  }

  function evalCurlNoise3D(x, y, z, t) {
    const e = 0.08;
    const py1 = samplePotential(x, y + e, z, t);
    const py0 = samplePotential(x, y - e, z, t);
    const pz1 = samplePotential(x, y, z + e, t);
    const pz0 = samplePotential(x, y, z - e, t);
    const px1 = samplePotential(x + e, y, z, t);
    const px0 = samplePotential(x - e, y, z, t);

    const inv2e = 0.5 / e;
    const dPz_dy = (py1[2] - py0[2]) * inv2e;
    const dPy_dz = (pz1[1] - pz0[1]) * inv2e;
    const dPx_dz = (pz1[0] - pz0[0]) * inv2e;
    const dPz_dx = (px1[2] - px0[2]) * inv2e;
    const dPy_dx = (px1[1] - px0[1]) * inv2e;
    const dPx_dy = (py1[0] - py0[0]) * inv2e;

    return [dPz_dy - dPy_dz, dPx_dz - dPz_dx, dPy_dx - dPx_dy];
  }

  // ==================== WebGL2 Compiler & FBO Utilities ====================

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('GLSL Compile Error: ' + info);
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error('WebGL2 Link Error: ' + info);
    }
    return prog;
  }

  function createFBO(gl, w, h, useFloat16) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const internalFormat = useFloat16 ? gl.RGBA16F : gl.RGBA8;
    const type = useFloat16 ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, gl.RGBA, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);

    if (status !== gl.FRAMEBUFFER_COMPLETE && useFloat16) {
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      return createFBO(gl, w, h, false);
    }
    return { fbo, tex, width: w, height: h, isHDR: useFloat16 };
  }

  function destroyFBO(gl, target) {
    if (!target) return;
    gl.deleteFramebuffer(target.fbo);
    gl.deleteTexture(target.tex);
  }

  // ==================== Engine Initialization ====================

  function initWebGL2Stage() {
    const canvas = document.getElementById('webglStage');
    if (!canvas) return null;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    });

    if (!gl) {
      console.warn('WebGL2 unavailable on this device.');
      return null;
    }

    // Enable floating-point render target support for RGBA16F HDR FBOs
    const hasFloatFBO = Boolean(
      gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
    );

    const progRaymarch = createProgram(gl, FULLSCREEN_VERT, RAYMARCH_SCENE_FRAG);
    const progArc = createProgram(gl, ARC_RIBBON_VERT, ARC_RIBBON_FRAG);
    const progParticle = createProgram(gl, PARTICLE_VERT, PARTICLE_FRAG);
    const progBloom = createProgram(gl, FULLSCREEN_VERT, BLOOM_FRAG);
    const progComposite = createProgram(gl, FULLSCREEN_VERT, COMPOSITE_FRAG);

    const emptyVao = gl.createVertexArray();

    // ---------- Build 6 Wide Sweeping 3D Travel Dispatch Flight Arcs ----------
    // Graceful horizontal-diagonal mountain-to-horizon great-circle expedition routes
    const ROUTES = [
      { p0: [-6.2, 0.95, 9.5],  p1: [-2.2, 2.75, 16.5], p2: [1.8,  1.25, 25.5] },
      { p0: [-4.5, 0.52, 8.2],  p1: [-1.4, 2.35, 18.0], p2: [-0.8, 0.55, 32.0] },
      { p0: [2.8,  1.35, 10.5], p1: [-1.2, 3.15, 19.5], p2: [-5.6, 1.40, 27.5] },
      { p0: [-7.4, 1.65, 14.0], p1: [-2.8, 3.45, 23.0], p2: [0.9,  1.05, 35.0] },
      { p0: [-2.1, 0.35, 11.2], p1: [1.4,  2.55, 20.5], p2: [4.6,  1.85, 30.0] },
      { p0: [3.9,  1.90, 14.5], p1: [-0.5, 3.60, 25.0], p2: [-3.8, 0.95, 38.0] }
    ];

    const SEGMENTS = 72;
    const arcVerts = [];
    function evalQuadBezier(a, b, c, t) {
      const it = 1 - t;
      return [
        it * it * a[0] + 2 * it * t * b[0] + t * t * c[0],
        it * it * a[1] + 2 * it * t * b[1] + t * t * c[1],
        it * it * a[2] + 2 * it * t * b[2] + t * t * c[2]
      ];
    }

    ROUTES.forEach((r, rIdx) => {
      for (let s = 0; s < SEGMENTS; s++) {
        const u0 = s / SEGMENTS;
        const u1 = (s + 1) / SEGMENTS;
        const u2 = Math.min(1.0, (s + 2) / SEGMENTS);

        const pos0 = evalQuadBezier(r.p0, r.p1, r.p2, u0);
        const pos1 = evalQuadBezier(r.p0, r.p1, r.p2, u1);
        const pos2 = evalQuadBezier(r.p0, r.p1, r.p2, u2);

        // Two triangles forming ribbon quad (side -1 to +1)
        const pushV = (pos, next, u, side) => {
          arcVerts.push(pos[0], pos[1], pos[2], next[0], next[1], next[2], u, side, rIdx);
        };

        pushV(pos0, pos1, u0, -1);
        pushV(pos0, pos1, u0, +1);
        pushV(pos1, pos2, u1, -1);

        pushV(pos0, pos1, u0, +1);
        pushV(pos1, pos2, u1, +1);
        pushV(pos1, pos2, u1, -1);
      }
    });

    const arcVao = gl.createVertexArray();
    const arcVbo = gl.createBuffer();
    gl.bindVertexArray(arcVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, arcVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arcVerts), gl.STATIC_DRAW);
    const STRIDE = 9 * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, STRIDE, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, STRIDE, 24);
    gl.bindVertexArray(null);
    const arcVertexCount = arcVerts.length / 9;

    // ---------- Build 520 3D Curl-Noise Physically Advected Particles ----------
    const PARTICLE_COUNT = 520;
    const particleData = new Float32Array(PARTICLE_COUNT * 4);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particleData[i * 4 + 0] = (Math.random() - 0.56) * 15.0; // X across valley
      particleData[i * 4 + 1] = 0.25 + Math.random() * 3.6;    // Y floating in light shafts
      particleData[i * 4 + 2] = 2.0 + Math.random() * 28.0;    // Z depth
      particleData[i * 4 + 3] = Math.random();                 // seed
    }

    const particleVao = gl.createVertexArray();
    const particleVbo = gl.createBuffer();
    gl.bindVertexArray(particleVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, particleVbo);
    gl.bufferData(gl.ARRAY_BUFFER, particleData, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    gl.bindVertexArray(null);

    // ---------- Uniform Locations Cache ----------
    const uRay = {
      res: gl.getUniformLocation(progRaymarch, 'uResolution'),
      time: gl.getUniformLocation(progRaymarch, 'uTime'),
      camPos: gl.getUniformLocation(progRaymarch, 'uCamPos'),
      camTarget: gl.getUniformLocation(progRaymarch, 'uCamTarget'),
      sunDir: gl.getUniformLocation(progRaymarch, 'uSunDir'),
      cloudDensity: gl.getUniformLocation(progRaymarch, 'uCloudDensity'),
      starStrength: gl.getUniformLocation(progRaymarch, 'uStarStrength')
    };

    const uArc = {
      vp: gl.getUniformLocation(progArc, 'uViewProj'),
      camPos: gl.getUniformLocation(progArc, 'uCamPos'),
      res: gl.getUniformLocation(progArc, 'uResolution'),
      depthTex: gl.getUniformLocation(progArc, 'uSceneDepthTex'),
      time: gl.getUniformLocation(progArc, 'uTime'),
      boost: gl.getUniformLocation(progArc, 'uArcBoost')
    };

    const uPart = {
      vp: gl.getUniformLocation(progParticle, 'uViewProj'),
      camPos: gl.getUniformLocation(progParticle, 'uCamPos'),
      res: gl.getUniformLocation(progParticle, 'uResolution'),
      time: gl.getUniformLocation(progParticle, 'uTime'),
      depthTex: gl.getUniformLocation(progParticle, 'uSceneDepthTex'),
      boost: gl.getUniformLocation(progParticle, 'uArcBoost')
    };

    const uBloom = {
      tex: gl.getUniformLocation(progBloom, 'uTex'),
      texel: gl.getUniformLocation(progBloom, 'uTexelSize'),
      dir: gl.getUniformLocation(progBloom, 'uDirection'),
      thresh: gl.getUniformLocation(progBloom, 'uThreshold')
    };

    const uComp = {
      scene: gl.getUniformLocation(progComposite, 'uSceneTex'),
      bloom: gl.getUniformLocation(progComposite, 'uBloomTex'),
      res: gl.getUniformLocation(progComposite, 'uResolution'),
      exp: gl.getUniformLocation(progComposite, 'uExposure')
    };

    // ---------- Multi-Pass FBO Allocation (Adaptive HDR Scaling) ----------
    let fboScene = null;
    let fboDepthCopy = null;
    let fboBloomA = null;
    let fboBloomB = null;
    let screenW = 0;
    let screenH = 0;
    let sceneScale = 0.72;

    function rebuildFBOs() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width * dpr));
      const h = Math.max(240, Math.floor(rect.height * dpr));
      if (w === screenW && h === screenH && fboScene) return;

      screenW = w;
      screenH = h;
      canvas.width = screenW;
      canvas.height = screenH;

      // Cap internal raymarch resolution around ~1380px wide for locked 60fps
      const maxRayW = 1380;
      const effScale = Math.min(sceneScale, maxRayW / Math.max(screenW, 1));
      const rw = Math.max(320, Math.floor(screenW * effScale));
      const rh = Math.max(200, Math.floor(screenH * effScale));
      const bw = Math.max(160, Math.floor(rw * 0.5));
      const bh = Math.max(100, Math.floor(rh * 0.5));

      destroyFBO(gl, fboScene);
      destroyFBO(gl, fboDepthCopy);
      destroyFBO(gl, fboBloomA);
      destroyFBO(gl, fboBloomB);

      fboScene = createFBO(gl, rw, rh, hasFloatFBO);
      fboDepthCopy = createFBO(gl, rw, rh, hasFloatFBO);
      fboBloomA = createFBO(gl, bw, bh, hasFloatFBO);
      fboBloomB = createFBO(gl, bw, bh, hasFloatFBO);
    }

    rebuildFBOs();
    window.addEventListener('resize', rebuildFBOs);

    // ---------- Second-Order Spring-Damper Physical State ----------
    const mouseTarget = { x: 0, y: 0 };
    const mousePos = { x: 0, y: 0 };
    const mouseVel = { x: 0, y: 0 };

    window.addEventListener(
      'pointermove',
      (e) => {
        mouseTarget.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        mouseTarget.y = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      },
      { passive: true }
    );

    let activePresetKey = 'dawn';
    const skyPhys = {
      sunElev: SKY_PRESETS.dawn.sunElev,
      sunAzim: SKY_PRESETS.dawn.sunAzim,
      cloudDensity: SKY_PRESETS.dawn.cloudDensity,
      starStrength: SKY_PRESETS.dawn.starStrength,
      exposure: SKY_PRESETS.dawn.exposure,
      arcBoost: SKY_PRESETS.dawn.arcBoost
    };
    const skyVel = {
      sunElev: 0,
      sunAzim: 0,
      cloudDensity: 0,
      starStrength: 0,
      exposure: 0,
      arcBoost: 0
    };

    function stepSpring(curr, vel, target, stiffness, damping, dt) {
      const force = -stiffness * (curr - target) - damping * vel;
      const nextVel = vel + force * dt;
      const nextVal = curr + nextVel * dt;
      return [nextVal, nextVel];
    }

    // ---------- Main Render Loop ----------
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastTime = performance.now();
    const startTime = lastTime;

    function renderFrame(now) {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const elapsed = reducedMotion ? 4.2 : (now - startTime) / 1000;

      // 1. Update Second-Order Critically Damped Springs (k=14, c=7.5)
      [mousePos.x, mouseVel.x] = stepSpring(mousePos.x, mouseVel.x, mouseTarget.x, 12.0, 6.9, dt);
      [mousePos.y, mouseVel.y] = stepSpring(mousePos.y, mouseVel.y, mouseTarget.y, 12.0, 6.9, dt);

      const targetSky = SKY_PRESETS[activePresetKey] || SKY_PRESETS.dawn;
      for (const key of Object.keys(skyPhys)) {
        [skyPhys[key], skyVel[key]] = stepSpring(skyPhys[key], skyVel[key], targetSky[key], 9.5, 6.2, dt);
      }

      // 2. Update 3D Curl-Noise Incompressible Fluid Particle Advection (RK2 Midpoint)
      if (!reducedMotion) {
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const base = i * 4;
          let px = particleData[base];
          let py = particleData[base + 1];
          let pz = particleData[base + 2];

          const v1 = evalCurlNoise3D(px * 0.45, py * 0.45, pz * 0.45, elapsed * 0.4);
          const mx = px + v1[0] * dt * 0.25;
          const my = py + v1[1] * dt * 0.16;
          const mz = pz + v1[2] * dt * 0.25;
          const v2 = evalCurlNoise3D(mx * 0.45, my * 0.45, mz * 0.45, elapsed * 0.4);

          px += (v2[0] * 0.42 + 0.08) * dt;
          py += v2[1] * 0.24 * dt;
          pz += (v2[2] * 0.42 + 0.22) * dt;

          // Wrap smoothly inside the 3D valley volume
          if (px > 7.5) px = -8.5;
          if (px < -8.5) px = 7.5;
          if (py > 4.2) py = 0.28;
          if (py < 0.22) py = 3.9;
          if (pz > 30.0) pz = 2.0;
          if (pz < 1.8) pz = 29.5;

          particleData[base] = px;
          particleData[base + 1] = py;
          particleData[base + 2] = pz;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, particleVbo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, particleData);
      }

      // 3. Compute Camera & Sun Celestial Vectors
      const breatheX = Math.sin(elapsed * 0.16) * 0.22;
      const breatheY = Math.cos(elapsed * 0.13) * 0.07;
      const camPos = [
        -0.95 + mousePos.x * 0.65 + breatheX,
        1.52 - mousePos.y * 0.26 + breatheY,
        0.0
      ];
      // Frame valley vista slightly left-of-center so right glass login card sits over serene dark peaks
      const camTarget = [
        -1.38 + mousePos.x * 0.28,
        1.18 - mousePos.y * 0.18,
        14.0
      ];

      const cosEl = Math.cos(skyPhys.sunElev);
      const sunDir = [
        Math.sin(skyPhys.sunAzim) * cosEl,
        Math.sin(skyPhys.sunElev),
        Math.cos(skyPhys.sunAzim) * cosEl
      ];

      // ==================== PASS 1A: Raymarched Terrain, Volumetric Clouds & PBR Water ====================
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene.fbo);
      gl.viewport(0, 0, fboScene.width, fboScene.height);
      gl.disable(gl.BLEND);

      gl.useProgram(progRaymarch);
      gl.uniform2f(uRay.res, fboScene.width, fboScene.height);
      gl.uniform1f(uRay.time, elapsed);
      gl.uniform3fv(uRay.camPos, camPos);
      gl.uniform3fv(uRay.camTarget, camTarget);
      gl.uniform3fv(uRay.sunDir, sunDir);
      gl.uniform1f(uRay.cloudDensity, skyPhys.cloudDensity);
      gl.uniform1f(uRay.starStrength, skyPhys.starStrength);

      gl.bindVertexArray(emptyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Blit fboScene -> fboDepthCopy so Pass 1B can read raymarched depth (.a) without feedback loop!
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fboScene.fbo);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fboDepthCopy.fbo);
      gl.blitFramebuffer(
        0, 0, fboScene.width, fboScene.height,
        0, 0, fboDepthCopy.width, fboDepthCopy.height,
        gl.COLOR_BUFFER_BIT,
        gl.NEAREST
      );

      // ==================== PASS 1B: 3D Travel Flight Arcs & 3D Curl-Noise Particles ====================
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene.fbo);
      gl.viewport(0, 0, fboScene.width, fboScene.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE); // Pure HDR energy conservation additive blending

      const aspect = fboScene.width / Math.max(fboScene.height, 1);
      const viewProj = buildMatchingViewProj(camPos, camTarget, aspect);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboDepthCopy.tex);

      // Draw 7 3D Golden Travel Flight Ribbons
      gl.useProgram(progArc);
      gl.uniformMatrix4fv(uArc.vp, false, viewProj);
      gl.uniform3fv(uArc.camPos, camPos);
      gl.uniform2f(uArc.res, fboScene.width, fboScene.height);
      gl.uniform1i(uArc.depthTex, 0);
      gl.uniform1f(uArc.time, elapsed);
      gl.uniform1f(uArc.boost, skyPhys.arcBoost);

      gl.bindVertexArray(arcVao);
      gl.drawArrays(gl.TRIANGLES, 0, arcVertexCount);

      // Draw 520 3D Curl-Noise Luminous Particles
      gl.useProgram(progParticle);
      gl.uniformMatrix4fv(uPart.vp, false, viewProj);
      gl.uniform3fv(uPart.camPos, camPos);
      gl.uniform2f(uPart.res, fboScene.width, fboScene.height);
      gl.uniform1f(uPart.time, elapsed);
      gl.uniform1i(uPart.depthTex, 0);
      gl.uniform1f(uPart.boost, skyPhys.arcBoost);

      gl.bindVertexArray(particleVao);
      gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);

      gl.disable(gl.BLEND);

      // ==================== PASS 2: HDR Threshold + Horizontal Optical Bloom ====================
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboBloomA.fbo);
      gl.viewport(0, 0, fboBloomA.width, fboBloomA.height);
      gl.useProgram(progBloom);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboScene.tex);
      gl.uniform1i(uBloom.tex, 0);
      gl.uniform2f(uBloom.texel, 1.0 / fboScene.width, 1.0 / fboScene.height);
      gl.uniform2f(uBloom.dir, 1.0, 0.0);
      gl.uniform1f(uBloom.thresh, 0.92);

      gl.bindVertexArray(emptyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // ==================== PASS 3: Vertical & Wide Halo Optical Bloom ====================
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboBloomB.fbo);
      gl.viewport(0, 0, fboBloomB.width, fboBloomB.height);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboBloomA.tex);
      gl.uniform1i(uBloom.tex, 0);
      gl.uniform2f(uBloom.texel, 1.0 / fboBloomA.width, 1.0 / fboBloomA.height);
      gl.uniform2f(uBloom.dir, 0.0, 1.0);
      gl.uniform1f(uBloom.thresh, 0.0);

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // ==================== PASS 4: Final Composite + ACES Filmic Tone Mapping ====================
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, screenW, screenH);
      gl.useProgram(progComposite);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboScene.tex);
      gl.uniform1i(uComp.scene, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, fboBloomB.tex);
      gl.uniform1i(uComp.bloom, 1);

      gl.uniform2f(uComp.res, screenW, screenH);
      gl.uniform1f(uComp.exp, skyPhys.exposure);

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!reducedMotion) {
        requestAnimationFrame(renderFrame);
      }
    }

    requestAnimationFrame(renderFrame);

    return {
      setSkyPreset(presetName) {
        if (SKY_PRESETS[presetName]) {
          activePresetKey = presetName;
        }
      },
      getSkyPreset() {
        return activePresetKey;
      }
    };
  }

  window.HezhuoWebGL2Engine = { init: initWebGL2Stage };
})();
