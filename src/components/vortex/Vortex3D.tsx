"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { Compass, RotateCcw } from "lucide-react";
import {
  BRAND_PALETTES,
  isPlanReminder,
  type BrandPalette,
  type Language,
  type Plan,
  type ThemeMode,
} from "@/types/vortex";
import {
  DAY_MS,
  generateSpiral3DPoints,
  get3DMetrics,
  getHelixCenterSway,
  getHelixTornadoRadius,
  getSpiral3DPoint,
  timeToVortexT,
} from "@/lib/spiralMath";
import type { PlanLaneInfo } from "@/lib/conflictDetector";
import { TRANSLATIONS } from "@/lib/i18n";

interface Vortex3DProps {
  plans: Plan[];
  laneMap: Map<string, PlanLaneInfo>;
  referenceTime: Date;
  totalDays: number;
  theme: ThemeMode;
  palette: BrandPalette;
  language: Language;
  onPlanHover: (plan: Plan | null, hasOverlap?: boolean) => void;
  onPlanClick: (plan: Plan) => void;
}

function getStormColors(theme: ThemeMode, palette: BrandPalette) {
  const isDark = theme === "dark";
  const meta = BRAND_PALETTES[palette];
  const accent = isDark ? meta.cyclonePrimaryDark : meta.cyclonePrimaryLight;

  if (isDark) {
    if (palette === "noir") {
      return {
        lit: "#d8cfc0",
        mid: "#5c564e",
        shadow: "#151418",
        accent,
      };
    }
    if (palette === "nordic") {
      return {
        lit: "#c3dde6",
        mid: "#335464",
        shadow: "#08151d",
        accent,
      };
    }
    return {
      lit: "#d4d5dd",
      mid: "#4e505c",
      shadow: "#121216",
      accent,
    };
  }

  // Light mode realistic atmospheric storm/mist colors
  if (palette === "noir") {
    return {
      lit: "#827868",
      mid: "#b8ae9d",
      shadow: "#3a342c",
      accent,
    };
  }
  if (palette === "nordic") {
    return {
      lit: "#608394",
      mid: "#a5c0cc",
      shadow: "#203b48",
      accent,
    };
  }
  return {
    lit: "#72727d",
    mid: "#b6b5be",
    shadow: "#27272d",
    accent,
  };
}

/**
 * Custom Variable-Radius Tapered 3D Tube Geometry
 */
function buildTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  radiusAt: (u: number) => number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const vertexCount = (tubularSegments + 1) * (radialSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const normal = new THREE.Vector3();

  let vIdx = 0;
  let uvIdx = 0;

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    const r = Math.max(0.002, radiusAt(u));

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      positions[vIdx] = P.x + r * normal.x;
      positions[vIdx + 1] = P.y + r * normal.y;
      positions[vIdx + 2] = P.z + r * normal.z;

      normals[vIdx] = normal.x;
      normals[vIdx + 1] = normal.y;
      normals[vIdx + 2] = normal.z;

      uvs[uvIdx] = u;
      uvs[uvIdx + 1] = j / radialSegments;

      vIdx += 3;
      uvIdx += 2;
    }
  }

  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = (radialSegments + 1) * (i - 1) + (j - 1);
      const b = (radialSegments + 1) * i + (j - 1);
      const c = (radialSegments + 1) * i + j;
      const d = (radialSegments + 1) * (i - 1) + j;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Custom Organic S-Sway Volumetric Funnel Shell Geometry
 */
function buildOrganicTornadoShellGeometry(
  height: number,
  topRadius: number,
  bottomRadius: number,
  radiusScale: number,
  heightSteps = 84,
  radialSteps = 96
): THREE.BufferGeometry {
  const vertexCount = (heightSteps + 1) * (radialSteps + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  let pIdx = 0;
  let uvIdx = 0;

  for (let i = 0; i <= heightSteps; i++) {
    const t = i / heightSteps; // 0 = top crown, 1 = bottom touchdown
    const y = height * 0.5 - height * t;
    // Slight natural trumpet flare at the very top merging into the cloud canopy
    const canopyFlare = Math.pow(Math.max(0, 1 - t * 5.2), 2.0) * 1.15;
    const baseR =
      (getHelixTornadoRadius(t, topRadius, bottomRadius) + canopyFlare) *
      radiusScale;
    const { sx, sz } = getHelixCenterSway(t);

    for (let j = 0; j <= radialSteps; j++) {
      const u = j / radialSteps;
      const angle = u * Math.PI * 2;
      const r = Math.max(0.05, baseR);

      positions[pIdx] = sx + r * Math.cos(angle);
      positions[pIdx + 1] = y;
      positions[pIdx + 2] = sz + r * Math.sin(angle);

      uvs[uvIdx] = u;
      uvs[uvIdx + 1] = 1 - t;

      pIdx += 3;
      uvIdx += 2;
    }
  }

  for (let i = 0; i < heightSteps; i++) {
    for (let j = 0; j < radialSteps; j++) {
      const a = i * (radialSteps + 1) + j;
      const b = (i + 1) * (radialSteps + 1) + j;
      const c = (i + 1) * (radialSteps + 1) + (j + 1);
      const d = i * (radialSteps + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/* ============================================================================
   1. REALISTIC 3D VERTEX-DISPLACED, SELF-SHADOWED VOLUMETRIC TORNADO SHADER
   Real churning 3D condensation billows, directional sunlight + storm shadows,
   subsurface rim scattering, and seamless periodic FBM cloud texture!
   ============================================================================ */
const REALISTIC_FUNNEL_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uDisplacement;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying float vBillow;

  void main() {
    vUv = uv;
    float h = uv.y; // 1.0 top -> 0.0 bottom
    float angle = uv.x * 6.2831853;

    // Live churning 3D condensation billows rolling rapidly along the helical wind wall!
    float spiralPhase1 = angle * 3.0 + (1.0 - h) * 16.0 - uTime * (uSpeed * 2.4);
    float spiralPhase2 = angle * 6.0 + (1.0 - h) * 26.0 - uTime * (uSpeed * 3.5);
    float vertWave = sin(h * 19.0 - uTime * (uSpeed * 1.8) + angle * 2.0);

    float billow = sin(spiralPhase1) * 0.55 + sin(spiralPhase2) * 0.30 + vertWave * 0.25;
    vBillow = billow;

    // Taper displacement near bottom tip so silhouette stays tight & sharp
    float dispAmt = uDisplacement * (0.35 + 0.65 * h) * (1.0 - smoothstep(0.88, 1.0, h));
    vec3 displaced = position + normal * (billow * dispAmt);

    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const REALISTIC_FUNNEL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCloudLit;
  uniform vec3 uCloudMid;
  uniform vec3 uCloudShadow;
  uniform vec3 uAccent;
  uniform float uSpeed;
  uniform float uTwist;
  uniform float uDensity;
  uniform float uIsDark;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying float vBillow;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.53);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(6.4, 3.9);
      a *= 0.5;
    }
    return v;
  }

  float sampleCloud(float angle, float h, float t) {
    // Seamless periodic swirl mapping (zero vertical seam!)
    float swirl = angle + (1.0 - h) * uTwist - t * uSpeed;
    vec2 c = vec2(cos(swirl), sin(swirl)) * (1.25 + h * 1.15);
    vec2 flow = vec2(c.x, c.y + h * 4.8 - t * (uSpeed * 0.48));
    vec2 warp = vec2(
      fbm(flow * 0.9 + vec2(2.1, -t * 0.25)),
      fbm(flow * 0.9 + vec2(-t * 0.2, 5.3))
    );
    float baseCloud = fbm(flow * 1.35 + warp * 1.15);
    float streaks = 0.5 + 0.5 * sin(swirl * 3.0 + warp.x * 3.4);
    return clamp(baseCloud * 0.72 + pow(streaks, 1.7) * 0.32, 0.0, 1.0);
  }

  void main() {
    float h = vUv.y;
    float angle = vUv.x * 6.2831853;

    float c = sampleCloud(angle, h, uTime);
    // Finite-difference micro-bump for crisp sunlit condensation ridges & shadowed crevices!
    float cLit = sampleCloud(angle + 0.07, h + 0.025, uTime);
    float microBump = clamp((c - cLit) * 4.2 + vBillow * 0.25, -0.5, 0.85);

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(vec3(0.65, 0.72, 0.52)); // Dramatic upper-right storm sun

    // True 3D directional sunlight + self-shadowing across the rotating funnel!
    float ndotl = dot(N, L) * 0.5 + 0.5;
    float shade = clamp(ndotl * 0.82 + microBump * 0.42, 0.0, 1.0);

    // Soft silver/atmospheric rim light (forward scattering through thin cloud edges)
    float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.1);

    vec3 cloudCol = mix(uCloudShadow, uCloudMid, smoothstep(0.08, 0.62, shade));
    cloudCol = mix(cloudCol, uCloudLit, smoothstep(0.52, 1.0, shade));

    // Delicate atmospheric rim scattering & warm/cool theme undertone in thin edges
    vec3 rimCol = mix(uCloudLit, uAccent, 0.34);
    cloudCol = mix(cloudCol, rimCol, fresnel * (uIsDark > 0.5 ? 0.58 : 0.35));

    // Smooth feathery fade at top canopy transition & bottom touchdown
    float capFade = smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.92, 1.0, h));

    // Soft wispy holes in outer shear shells, denser opaque-ish core inside
    float cloudMask = smoothstep(0.18, 0.82, c + fresnel * 0.16);
    float alpha = clamp(cloudMask * capFade * uDensity * (uIsDark > 0.5 ? 0.92 : 0.62), 0.0, 0.92);

    gl_FragColor = vec4(cloudCol, alpha);
  }
`;

/* ============================================================================
   2. SWIRLING TOP CLOUD CANOPY & BOTTOM TOUCHDOWN MIST COLLAR SHADER
   Physically grounds both ends of the tornado like a real storm supercell!
   ============================================================================ */
const COLLAR_CLOUD_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uDomeCurvature;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 centered = (uv - 0.5) * 2.0;
    float r = length(centered);
    // Soft saucer/cloud-base undulation
    pos.y += -uDomeCurvature * (1.0 - clamp(r, 0.0, 1.0)) + sin(r * 6.0 - uTime * 0.7) * 0.07;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const COLLAR_CLOUD_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCloudLit;
  uniform vec3 uCloudShadow;
  uniform vec3 uAccent;
  uniform float uInnerHole;
  uniform float uOpacity;
  uniform float uSwirlSpeed;
  uniform float uIsDark;

  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(4.2, 7.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float safeR = max(r, 0.03);
    float angle = atan(p.y, p.x);
    float swirl = angle + log(safeR) * 2.8 - uTime * uSwirlSpeed;

    vec2 sp = vec2(cos(swirl), sin(swirl)) * (safeR * 2.6);
    float n1 = fbm(sp + vec2(uTime * 0.08, -uTime * 0.06));
    float n2 = fbm(sp + vec2(0.14, 0.1) + vec2(uTime * 0.08, -uTime * 0.06));
    float bump = clamp((n1 - n2) * 3.8, -0.4, 0.7);

    float hole = smoothstep(uInnerHole, uInnerHole + 0.16, r);
    float edgeFade = 1.0 - smoothstep(0.32, 1.0, r);

    vec3 col = mix(uCloudShadow, uCloudLit, clamp(n1 * 0.85 + bump * 0.45 + 0.15, 0.0, 1.0));
    col = mix(col, uAccent, (1.0 - smoothstep(0.1, 0.55, r)) * (uIsDark > 0.5 ? 0.22 : 0.12));

    float alpha = clamp(smoothstep(0.22, 0.85, n1) * hole * edgeFade * uOpacity * (uIsDark > 0.5 ? 0.85 : 0.48), 0.0, 0.82);
    gl_FragColor = vec4(col, alpha);
  }
`;

function RealisticTornadoVolumetrics({
  totalDays,
  theme,
  palette,
}: {
  totalDays: number;
  theme: ThemeMode;
  palette: BrandPalette;
}) {
  const coreRef = useRef<THREE.ShaderMaterial>(null);
  const wallRef = useRef<THREE.ShaderMaterial>(null);
  const shearRef = useRef<THREE.ShaderMaterial>(null);
  const canopyRef = useRef<THREE.ShaderMaterial>(null);
  const baseRef = useRef<THREE.ShaderMaterial>(null);

  const metrics = useMemo(() => get3DMetrics(totalDays), [totalDays]);
  const storm = useMemo(() => getStormColors(theme, palette), [theme, palette]);
  const isDark = theme === "dark";

  const { coreGeo, wallGeo, shearGeo, canopyGeo, baseGeo } = useMemo(() => {
    const h = metrics.height + 0.45;
    const cGeo = buildOrganicTornadoShellGeometry(
      h,
      metrics.outerRadius,
      metrics.innerRadius,
      0.58,
      72,
      72
    );
    const wGeo = buildOrganicTornadoShellGeometry(
      h,
      metrics.outerRadius,
      metrics.innerRadius,
      0.84,
      84,
      96
    );
    const sGeo = buildOrganicTornadoShellGeometry(
      h,
      metrics.outerRadius,
      metrics.innerRadius,
      1.02,
      72,
      84
    );

    const topDisc = new THREE.PlaneGeometry(14.5, 14.5, 48, 48);
    topDisc.rotateX(-Math.PI / 2);

    const botDisc = new THREE.PlaneGeometry(5.8, 5.8, 36, 36);
    botDisc.rotateX(-Math.PI / 2);

    return {
      coreGeo: cGeo,
      wallGeo: wGeo,
      shearGeo: sGeo,
      canopyGeo: topDisc,
      baseGeo: botDisc,
    };
  }, [metrics.height, metrics.outerRadius, metrics.innerRadius]);

  const makeFunnelUniforms = (
    speed: number,
    twist: number,
    density: number,
    displacement: number
  ) => ({
    uTime: { value: 0 },
    uCloudLit: { value: new THREE.Color(storm.lit) },
    uCloudMid: { value: new THREE.Color(storm.mid) },
    uCloudShadow: { value: new THREE.Color(storm.shadow) },
    uAccent: { value: new THREE.Color(storm.accent) },
    uSpeed: { value: speed },
    uTwist: { value: twist },
    uDensity: { value: density },
    uDisplacement: { value: displacement },
    uIsDark: { value: isDark ? 1.0 : 0.0 },
  });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const coreUniforms = useMemo(() => makeFunnelUniforms(0.95, 14.0, 0.88, 0.07), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const wallUniforms = useMemo(() => makeFunnelUniforms(0.68, 11.5, 0.62, 0.13), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const shearUniforms = useMemo(() => makeFunnelUniforms(0.45, 9.0, 0.34, 0.17), []);

  const canopyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCloudLit: { value: new THREE.Color(storm.lit) },
      uCloudShadow: { value: new THREE.Color(storm.shadow) },
      uAccent: { value: new THREE.Color(storm.accent) },
      uInnerHole: { value: 0.14 },
      uOpacity: { value: 0.65 },
      uSwirlSpeed: { value: 0.24 },
      uDomeCurvature: { value: 0.65 },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const baseUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCloudLit: { value: new THREE.Color(storm.lit) },
      uCloudShadow: { value: new THREE.Color(storm.shadow) },
      uAccent: { value: new THREE.Color(storm.accent) },
      uInnerHole: { value: 0.04 },
      uOpacity: { value: 0.58 },
      uSwirlSpeed: { value: 0.55 },
      uDomeCurvature: { value: -0.22 },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const darkFlag = isDark ? 1.0 : 0.0;
    for (const ref of [coreRef, wallRef, shearRef]) {
      if (ref.current) {
        ref.current.uniforms.uCloudLit.value.set(storm.lit);
        ref.current.uniforms.uCloudMid.value.set(storm.mid);
        ref.current.uniforms.uCloudShadow.value.set(storm.shadow);
        ref.current.uniforms.uAccent.value.set(storm.accent);
        ref.current.uniforms.uIsDark.value = darkFlag;
      }
    }
    for (const ref of [canopyRef, baseRef]) {
      if (ref.current) {
        ref.current.uniforms.uCloudLit.value.set(storm.lit);
        ref.current.uniforms.uCloudShadow.value.set(storm.shadow);
        ref.current.uniforms.uAccent.value.set(storm.accent);
        ref.current.uniforms.uIsDark.value = darkFlag;
      }
    }
  }, [storm, isDark]);

  useEffect(() => {
    return () => {
      coreGeo.dispose();
      wallGeo.dispose();
      shearGeo.dispose();
      canopyGeo.dispose();
      baseGeo.dispose();
    };
  }, [coreGeo, wallGeo, shearGeo, canopyGeo, baseGeo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (coreRef.current) coreRef.current.uniforms.uTime.value = t;
    if (wallRef.current) wallRef.current.uniforms.uTime.value = t;
    if (shearRef.current) shearRef.current.uniforms.uTime.value = t;
    if (canopyRef.current) canopyRef.current.uniforms.uTime.value = t;
    if (baseRef.current) baseRef.current.uniforms.uTime.value = t;
  });

  const tailSway = useMemo(() => getHelixCenterSway(1), []);

  return (
    <group>
      {/* Dense Self-Shadowed Inner Condensation Funnel Core */}
      <mesh geometry={coreGeo} renderOrder={-5}>
        <shaderMaterial
          ref={coreRef}
          vertexShader={REALISTIC_FUNNEL_VERT}
          fragmentShader={REALISTIC_FUNNEL_FRAG}
          uniforms={coreUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Mid Churning 3D-Displaced Cloud Wall */}
      <mesh geometry={wallGeo} renderOrder={-4}>
        <shaderMaterial
          ref={wallRef}
          vertexShader={REALISTIC_FUNNEL_VERT}
          fragmentShader={REALISTIC_FUNNEL_FRAG}
          uniforms={wallUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Outer Wispy Translucent Shear Veil — renders OVER the embedded timeline so storm mist gently weaves across it! */}
      <mesh geometry={shearGeo} renderOrder={2}>
        <shaderMaterial
          ref={shearRef}
          vertexShader={REALISTIC_FUNNEL_VERT}
          fragmentShader={REALISTIC_FUNNEL_FRAG}
          uniforms={shearUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rotating Supercell Cloud Canopy Overhead */}
      <mesh
        geometry={canopyGeo}
        position={[0, metrics.height * 0.5 + 0.35, 0]}
        renderOrder={-4}
      >
        <shaderMaterial
          ref={canopyRef}
          vertexShader={COLLAR_CLOUD_VERT}
          fragmentShader={COLLAR_CLOUD_FRAG}
          uniforms={canopyUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Swirling Ground Mist / Touchdown Collar at Bottom Tail */}
      <mesh
        geometry={baseGeo}
        position={[tailSway.sx, -metrics.height * 0.5 - 0.1, tailSway.sz]}
        renderOrder={-4}
      >
        <shaderMaterial
          ref={baseRef}
          vertexShader={COLLAR_CLOUD_VERT}
          fragmentShader={COLLAR_CLOUD_FRAG}
          uniforms={baseUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/* ============================================================================
   3. 220 ROTATING PROCEDURAL VOLUMETRIC CLOUD PUFF BILLBOARDS
   Soft, fluffy, individually rotating FBM condensation clouds churning around
   the tornado wall, top cloud collar, and base touchdown spray!
   ============================================================================ */
const CLOUD_PUFF_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uHeight;
  uniform float uTopR;
  uniform float uBotR;

  attribute float aT;
  attribute float aAngle;
  attribute float aRadialOffset;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aRot;
  attribute float aSeed;

  varying float vAlpha;
  varying float vRot;
  varying float vSeed;
  varying float vLit;

  void main() {
    float t = fract(aT - uTime * 0.014); // Gently drawn upward & swirling like real tornado updraft!
    float canopyFlare = pow(max(0.0, 1.0 - t * 4.8), 2.0) * 1.1;
    float rBase = (uBotR + (uTopR - uBotR) * pow(1.0 - t, 1.45) + canopyFlare);
    float r = max(0.18, rBase * (0.72 + aRadialOffset * 0.44));

    // Exact S-sway spine alignment
    float env = sin(t * 3.14159265 * 0.92) * 0.42 + pow(t, 2.2) * 0.24;
    float sx = sin(t * 3.14159265 * 1.45) * env;
    float sz = cos(t * 3.14159265 * 1.15 - 0.6) * env * 0.55;

    float angVel = aSpeed * (0.6 + 1.05 / (r + 0.6));
    float angle = aAngle + uTime * angVel + t * 9.0;
    float y = uHeight * 0.5 - uHeight * t;

    vec3 pos = vec3(sx + r * cos(angle), y, sz + r * sin(angle));
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);

    // Puffs scale proportionally with the funnel width (bigger clouds up top, tighter mist near tail)
    float scaleByR = 0.48 + 0.52 * (r / max(1.0, uTopR));
    gl_PointSize = clamp(aSize * scaleByR * uPixelRatio * (18.0 / max(2.0, -mvPos.z)), 8.0, 155.0);
    gl_Position = projectionMatrix * mvPos;

    // Directional lighting based on which side of the tornado the cloud puff is orbiting
    vec3 radialDir = normalize(vec3(cos(angle), 0.35, sin(angle)));
    vLit = clamp(dot(radialDir, normalize(vec3(0.65, 0.72, 0.52))) * 0.5 + 0.5, 0.0, 1.0);

    float fade = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.9, 1.0, t));
    vAlpha = fade;
    vRot = aRot + uTime * (0.25 + aSpeed * 0.6);
    vSeed = aSeed;
  }
`;

const CLOUD_PUFF_FRAG = /* glsl */ `
  uniform vec3 uCloudLit;
  uniform vec3 uCloudShadow;
  uniform float uIsDark;

  varying float vAlpha;
  varying float vRot;
  varying float vSeed;
  varying float vLit;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec2(3.1, 1.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;

    // Rotate UV per cloud puff so every cloud billow tumbles organically
    float c = cos(vRot);
    float s = sin(vRot);
    vec2 ruv = mat2(c, -s, s, c) * centered;

    float puffNoise = fbm(ruv * 5.2 + vec2(vSeed * 17.3, vSeed * 9.7));
    float radialMask = smoothstep(0.5, 0.08, dist);
    float puff = smoothstep(0.24, 0.78, puffNoise * 0.72 + radialMask * 0.55) * radialMask;

    // Soft internal top-left sunlit shading within each individual cloud puff!
    float innerShade = clamp(vLit * 0.75 + (-centered.y * 0.45 + centered.x * 0.25) + 0.18, 0.0, 1.0);
    vec3 col = mix(uCloudShadow, uCloudLit, innerShade);

    float alpha = puff * vAlpha * (uIsDark > 0.5 ? 0.24 : 0.15);
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

function buildCloudPuffsGeometry(): THREE.BufferGeometry {
  const count = 220;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const aT = new Float32Array(count);
  const aAngle = new Float32Array(count);
  const aRadialOffset = new Float32Array(count);
  const aSpeed = new Float32Array(count);
  const aSize = new Float32Array(count);
  const aRot = new Float32Array(count);
  const aSeed = new Float32Array(count);

  let seed = 31337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    aT[i] = rand();
    aAngle[i] = rand() * Math.PI * 2;
    aRadialOffset[i] = rand();
    aSpeed[i] = 0.22 + rand() * 0.22;
    aSize[i] = 44.0 + rand() * 48.0;
    aRot[i] = rand() * Math.PI * 2;
    aSeed[i] = rand();
  }

  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aT", new THREE.BufferAttribute(aT, 1));
  geo.setAttribute("aAngle", new THREE.BufferAttribute(aAngle, 1));
  geo.setAttribute("aRadialOffset", new THREE.BufferAttribute(aRadialOffset, 1));
  geo.setAttribute("aSpeed", new THREE.BufferAttribute(aSpeed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
  geo.setAttribute("aRot", new THREE.BufferAttribute(aRot, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(aSeed, 1));
  return geo;
}

function VolumetricCloudPuffs({
  totalDays,
  theme,
  palette,
}: {
  totalDays: number;
  theme: ThemeMode;
  palette: BrandPalette;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const metrics = useMemo(() => get3DMetrics(totalDays), [totalDays]);
  const storm = useMemo(() => getStormColors(theme, palette), [theme, palette]);
  const isDark = theme === "dark";

  const geometry = useMemo(() => buildCloudPuffsGeometry(), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: {
        value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 1.75) : 1,
      },
      uHeight: { value: metrics.height + 0.5 },
      uTopR: { value: metrics.outerRadius },
      uBotR: { value: metrics.innerRadius },
      uCloudLit: { value: new THREE.Color(storm.lit) },
      uCloudShadow: { value: new THREE.Color(storm.shadow) },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uHeight.value = metrics.height + 0.5;
      matRef.current.uniforms.uTopR.value = metrics.outerRadius;
      matRef.current.uniforms.uBotR.value = metrics.innerRadius;
      matRef.current.uniforms.uCloudLit.value.set(storm.lit);
      matRef.current.uniforms.uCloudShadow.value.set(storm.shadow);
      matRef.current.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    }
  }, [storm, isDark, metrics]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={3}>
      <shaderMaterial
        ref={matRef}
        vertexShader={CLOUD_PUFF_VERT}
        fragmentShader={CLOUD_PUFF_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}

/* ============================================================================
   4. FINE ATMOSPHERIC MIST / DEBRIS MOTES WHIPPING AROUND THE VORTEX
   ============================================================================ */
const DEBRIS_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uHeight;
  uniform float uTopR;
  uniform float uBotR;

  attribute float aT;
  attribute float aAngle;
  attribute float aRadialJitter;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aAccentMix;

  varying float vAlpha;
  varying float vAccentMix;

  void main() {
    float t = fract(aT + uTime * 0.02);
    float rBase = uBotR + (uTopR - uBotR) * pow(1.0 - t, 1.45);
    float r = max(0.14, rBase * (0.94 + aRadialJitter * 0.55));

    float env = sin(t * 3.14159265 * 0.92) * 0.42 + pow(t, 2.2) * 0.24;
    float sx = sin(t * 3.14159265 * 1.45) * env;
    float sz = cos(t * 3.14159265 * 1.15 - 0.6) * env * 0.55;

    float angVel = aSpeed * (0.7 + 1.25 / (r + 0.45));
    float angle = aAngle + uTime * angVel + t * 14.0;
    float y = uHeight * 0.5 - uHeight * t;

    vec3 pos = vec3(sx + r * cos(angle), y, sz + r * sin(angle));
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);

    gl_PointSize = aSize * uPixelRatio * (14.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;

    float fade = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.88, 1.0, t));
    vAlpha = fade * 0.72;
    vAccentMix = aAccentMix;
  }
`;

const DEBRIS_FRAG = /* glsl */ `
  uniform vec3 uLit;
  uniform vec3 uAccent;
  uniform float uIsDark;

  varying float vAlpha;
  varying float vAccentMix;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float glow = pow(1.0 - dist * 2.0, 2.2);
    vec3 col = mix(uLit, uAccent, vAccentMix);
    gl_FragColor = vec4(col, glow * vAlpha * (uIsDark > 0.5 ? 0.65 : 0.35));
  }
`;

function buildDebrisGeometry(): THREE.BufferGeometry {
  const count = 1350;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const aT = new Float32Array(count);
  const aAngle = new Float32Array(count);
  const aRadialJitter = new Float32Array(count);
  const aSpeed = new Float32Array(count);
  const aSize = new Float32Array(count);
  const aAccentMix = new Float32Array(count);

  let seed = 5150;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    aT[i] = rand();
    aAngle[i] = rand() * Math.PI * 2;
    aRadialJitter[i] = rand();
    aSpeed[i] = 0.18 + rand() * 0.24;
    aSize[i] = 1.4 + rand() * 2.5;
    aAccentMix[i] = rand() > 0.8 ? 0.82 : 0.08;
  }

  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aT", new THREE.BufferAttribute(aT, 1));
  geo.setAttribute("aAngle", new THREE.BufferAttribute(aAngle, 1));
  geo.setAttribute("aRadialJitter", new THREE.BufferAttribute(aRadialJitter, 1));
  geo.setAttribute("aSpeed", new THREE.BufferAttribute(aSpeed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
  geo.setAttribute("aAccentMix", new THREE.BufferAttribute(aAccentMix, 1));
  return geo;
}

function AtmosphericDebrisMotes({
  totalDays,
  theme,
  palette,
}: {
  totalDays: number;
  theme: ThemeMode;
  palette: BrandPalette;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const metrics = useMemo(() => get3DMetrics(totalDays), [totalDays]);
  const storm = useMemo(() => getStormColors(theme, palette), [theme, palette]);
  const isDark = theme === "dark";

  const geometry = useMemo(() => buildDebrisGeometry(), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: {
        value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1,
      },
      uHeight: { value: metrics.height + 0.5 },
      uTopR: { value: metrics.outerRadius * 1.05 },
      uBotR: { value: metrics.innerRadius * 0.85 },
      uLit: { value: new THREE.Color(storm.lit) },
      uAccent: { value: new THREE.Color(storm.accent) },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uHeight.value = metrics.height + 0.5;
      matRef.current.uniforms.uTopR.value = metrics.outerRadius * 1.05;
      matRef.current.uniforms.uBotR.value = metrics.innerRadius * 0.85;
      matRef.current.uniforms.uLit.value.set(storm.lit);
      matRef.current.uniforms.uAccent.value.set(storm.accent);
      matRef.current.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    }
  }, [storm, isDark, metrics]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={-1}>
      <shaderMaterial
        ref={matRef}
        vertexShader={DEBRIS_VERT}
        fragmentShader={DEBRIS_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
      />
    </points>
  );
}

/* ============================================================================
   5. BLENDED LUMINOUS MIST TIMELINE CURRENT EMBEDDED INSIDE THE VORTEX WALL
   Soft Fresnel-feathered edges & gentle flowing light currents so the timeline
   feels woven into the living tornado itself — never a rigid plastic wire!
   ============================================================================ */
const BLENDED_TIMELINE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BLENDED_TIMELINE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uAccent;
  uniform float uIsDark;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    // Soft feathered edges (brightest along center spine, melting seamlessly into mist at edges!)
    float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float softCore = pow(clamp(ndotv, 0.0, 1.0), 1.35);

    // Subtle luminous atmospheric flow gliding along the spiral current
    float flowWave = 0.65 + 0.35 * sin(vUv.x * 48.0 - uTime * 1.45);
    float finePulse = 0.78 + 0.22 * sin(vUv.x * 115.0 - uTime * 2.6);

    // Gently fade near bottom tail so it dissolves organically into the touchdown mist
    float depthFade = (1.0 - smoothstep(0.75, 1.0, vUv.x)) * 0.75 + 0.25;

    vec3 col = mix(uColor, uAccent, (1.0 - vUv.x) * 0.22 + (1.0 - ndotv) * 0.15);
    float alpha = softCore * flowWave * finePulse * depthFade * (uIsDark > 0.5 ? 0.34 : 0.26);

    gl_FragColor = vec4(col, alpha);
  }
`;

function LiquidTimelineWrap({
  totalDays,
  theme,
  palette,
}: {
  totalDays: number;
  theme: ThemeMode;
  palette: BrandPalette;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const crestRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const metrics = useMemo(() => get3DMetrics(totalDays), [totalDays]);
  const storm = useMemo(() => getStormColors(theme, palette), [theme, palette]);
  const meta = BRAND_PALETTES[palette];
  const isDark = theme === "dark";
  const accentColor = isDark ? meta.accentDark : meta.accentLight;

  // Embedded with exact 0.89x radius right between the cloud wall (0.84) and outer shear veil (1.02)
  const railGeo = useMemo(() => {
    const pts = generateSpiral3DPoints(
      0,
      1,
      totalDays,
      0,
      0,
      totalDays > 14 ? 48 : 72
    ).map((p) => {
      const sx = p.x - p.r * Math.cos(p.angle);
      const sz = p.z - p.r * Math.sin(p.angle);
      const rEmb = p.r * 0.89;
      return new THREE.Vector3(
        sx + rEmb * Math.cos(p.angle),
        p.y,
        sz + rEmb * Math.sin(p.angle)
      );
    });
    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = Math.min(1100, Math.max(220, totalDays * 82));
    const startR = metrics.baseTubeRadius * 1.35;
    const endR = Math.max(0.015, metrics.baseTubeRadius * 0.34);

    return buildTaperedTubeGeometry(
      curve,
      segs,
      12,
      (u) => startR + (endR - startR) * Math.pow(u, 0.85)
    );
  }, [totalDays, metrics.baseTubeRadius]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(storm.lit) },
      uAccent: { value: new THREE.Color(accentColor) },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uColor.value.set(storm.lit);
      matRef.current.uniforms.uAccent.value.set(accentColor);
      matRef.current.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    }
  }, [storm.lit, accentColor, isDark]);

  useEffect(() => {
    return () => {
      railGeo.dispose();
    };
  }, [railGeo]);

  const nowPos = useMemo(() => {
    const p = getSpiral3DPoint(0, totalDays, 0, 0);
    const sx = p.x - p.r * Math.cos(p.angle);
    const sz = p.z - p.r * Math.sin(p.angle);
    const rEmb = p.r * 0.89;
    return {
      x: sx + rEmb * Math.cos(p.angle),
      y: p.y,
      z: sz + rEmb * Math.sin(p.angle),
    };
  }, [totalDays]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (matRef.current) matRef.current.uniforms.uTime.value = t;
    if (crestRef.current) {
      const s = 1 + Math.sin(t * 2.4) * 0.09;
      crestRef.current.scale.set(s, s, s);
    }
    if (haloRef.current) {
      const s = 1.9 + Math.sin(t * 2.4) * 0.35;
      haloRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group>
      <mesh geometry={railGeo} renderOrder={-1}>
        <shaderMaterial
          ref={matRef}
          vertexShader={BLENDED_TIMELINE_VERT}
          fragmentShader={BLENDED_TIMELINE_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
        />
      </mesh>

      {/* Soft Atmospheric NOW Glow Core embedded in the upper cloud current */}
      <group position={[nowPos.x, nowPos.y, nowPos.z]}>
        <mesh ref={haloRef} renderOrder={1}>
          <sphereGeometry args={[0.24, 20, 20]} />
          <meshBasicMaterial
            color={accentColor}
            transparent
            opacity={isDark ? 0.26 : 0.16}
            depthWrite={false}
            blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
          />
        </mesh>
        <mesh ref={crestRef} renderOrder={1}>
          <sphereGeometry args={[0.11, 24, 24]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.92} />
        </mesh>
      </group>
    </group>
  );
}

/* ============================================================================
   6. VOLUMETRIC FLOWING COLORED PLAN CURRENTS WOVEN INTO THE TORNADO CLOUDS
   Soft Fresnel-feathered luminous vapor streams with internal flowing light +
   wide cloud-scattering spill so each plan illuminates the storm from within!
   ============================================================================ */
const BLENDED_PLAN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uHovered;
  uniform float uCompleted;
  uniform float uIsDark;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    // Soft feathered edges + hot luminous center core so the stream blends like glowing mist!
    float core = pow(clamp(ndotv, 0.0, 1.0), 1.15);
    float innerWhite = pow(clamp(ndotv, 0.0, 1.0), 3.4);

    // Smooth feathery fade at start & end tips of the plan
    float tipFade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));

    // Gentle living energy current gliding along the plan stream
    float flow = 0.78 + 0.22 * sin(vUv.x * 22.0 - uTime * 2.2);

    vec3 col = mix(uColor, vec3(1.0), innerWhite * (0.28 + uHovered * 0.24));
    float baseAlpha = uCompleted > 0.5 ? 0.34 : (0.76 + uHovered * 0.22);
    float alpha = clamp(core * tipFade * flow * baseAlpha * (uIsDark > 0.5 ? 0.96 : 0.88), 0.0, 0.98);

    gl_FragColor = vec4(col, alpha);
  }
`;

const PLAN_CLOUD_SPILL_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uHovered;
  uniform float uIsDark;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float softGlow = pow(clamp(ndotv, 0.0, 1.0), 2.1);
    float tipFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
    float alpha = softGlow * tipFade * (uIsDark > 0.5 ? (0.34 + uHovered * 0.28) : (0.18 + uHovered * 0.16));
    gl_FragColor = vec4(uColor, alpha);
  }
`;

function RealisticPlanStream3D({
  plan,
  laneInfo,
  referenceMs,
  totalDays,
  isDark,
  onHover,
  onClick,
}: {
  plan: Plan;
  laneInfo: PlanLaneInfo;
  referenceMs: number;
  totalDays: number;
  isDark: boolean;
  onHover: (plan: Plan | null, hasOverlap?: boolean) => void;
  onClick: (plan: Plan) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.ShaderMaterial>(null);
  const spillMatRef = useRef<THREE.ShaderMaterial>(null);
  const [hovered, setHovered] = useState(false);
  const metrics = useMemo(() => get3DMetrics(totalDays), [totalDays]);
  const isCompleted = plan.status === "completed";

  const built = useMemo(() => {
    if (!plan.startTime || !plan.endTime) return null;
    const startMs = new Date(plan.startTime).getTime();
    const endMs = new Date(plan.endTime).getTime();
    const spanMs = totalDays * DAY_MS;

    if (endMs <= referenceMs || startMs >= referenceMs + spanMs) return null;

    const startT = Math.max(0, timeToVortexT(startMs, referenceMs, totalDays));
    const endT = Math.min(1, timeToVortexT(endMs, referenceMs, totalDays));
    if (endT - startT < 0.0005) return null;

    // Embedded cleanly at 0.90x radius inside the tornado condensation boundary (matching LiquidTimelineWrap!)
    const laneCount = Math.min(4, laneInfo.laneCount);
    const radialOffset = laneCount === 1 ? 0 : laneInfo.lane * 0.16;
    const verticalOffset =
      laneCount === 1
        ? 0
        : (laneInfo.lane - (laneCount - 1) / 2) *
          Math.min(0.18, metrics.verticalPitch * 0.16);

    const pts = generateSpiral3DPoints(
      startT,
      endT,
      totalDays,
      radialOffset,
      verticalOffset,
      72
    ).map((p) => {
      const sx = p.x - p.r * Math.cos(p.angle);
      const sz = p.z - p.r * Math.sin(p.angle);
      const rEmb = p.r * 0.9;
      return new THREE.Vector3(
        sx + rEmb * Math.cos(p.angle),
        p.y,
        sz + rEmb * Math.sin(p.angle)
      );
    });
    if (pts.length < 2) return null;

    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = Math.max(24, Math.ceil((endT - startT) * totalDays * 72));

    const midT = (startT + endT) / 2;
    const depthScale = 1 - midT * 0.42;
    const peakRadius =
      (laneCount === 1
        ? metrics.baseTubeRadius * 2.25
        : metrics.baseTubeRadius * 1.55) * depthScale;

    const endTaper = (u: number) => {
      const tip = Math.min(1, u / 0.12, (1 - u) / 0.12);
      return peakRadius * (0.22 + 0.78 * Math.sin(tip * Math.PI * 0.5));
    };

    return {
      coreGeo: buildTaperedTubeGeometry(curve, segs, 14, endTaper),
      spillGeo: buildTaperedTubeGeometry(curve, segs, 12, (u) => endTaper(u) * 3.1),
    };
  }, [plan.startTime, plan.endTime, referenceMs, totalDays, laneInfo, metrics]);

  const coreUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(plan.color) },
      uHovered: { value: 0 },
      uCompleted: { value: isCompleted ? 1.0 : 0.0 },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const spillUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(plan.color) },
      uHovered: { value: 0 },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (coreMatRef.current) {
      coreMatRef.current.uniforms.uColor.value.set(plan.color);
      coreMatRef.current.uniforms.uCompleted.value = isCompleted ? 1.0 : 0.0;
      coreMatRef.current.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    }
    if (spillMatRef.current) {
      spillMatRef.current.uniforms.uColor.value.set(plan.color);
      spillMatRef.current.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    }
  }, [plan.color, isCompleted, isDark]);

  useEffect(() => {
    return () => {
      built?.coreGeo.dispose();
      built?.spillGeo.dispose();
    };
  }, [built]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const hoverTarget = hovered ? 1.0 : 0.0;
    if (coreMatRef.current) {
      coreMatRef.current.uniforms.uTime.value = t;
      coreMatRef.current.uniforms.uHovered.value +=
        (hoverTarget - coreMatRef.current.uniforms.uHovered.value) *
        Math.min(1, delta * 10);
    }
    if (spillMatRef.current) {
      spillMatRef.current.uniforms.uHovered.value +=
        (hoverTarget - spillMatRef.current.uniforms.uHovered.value) *
        Math.min(1, delta * 10);
    }
    if (groupRef.current) {
      const targetScale = hovered ? 1.028 : 1.0;
      const next =
        groupRef.current.scale.x +
        (targetScale - groupRef.current.scale.x) * Math.min(1, delta * 9);
      groupRef.current.scale.set(next, 1, next);
    }
  });

  if (!built) return null;

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    onHover(plan, laneInfo.hasOverlap);
    document.body.style.cursor = "pointer";
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    onHover(null);
    document.body.style.cursor = "default";
  };

  return (
    <group ref={groupRef}>
      {/* Wide volumetric light spill illuminating the neighboring storm clouds from inside! */}
      {!isCompleted && (
        <mesh geometry={built.spillGeo} renderOrder={0}>
          <shaderMaterial
            ref={spillMatRef}
            vertexShader={BLENDED_TIMELINE_VERT}
            fragmentShader={PLAN_CLOUD_SPILL_FRAG}
            uniforms={spillUniforms}
            transparent
            depthWrite={false}
            blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
          />
        </mesh>
      )}

      {/* Soft-feathered flowing luminous plan current embedded inside the tornado */}
      <mesh
        geometry={built.coreGeo}
        renderOrder={1}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={(e) => {
          e.stopPropagation();
          onClick(plan);
        }}
      >
        <shaderMaterial
          ref={coreMatRef}
          vertexShader={BLENDED_TIMELINE_VERT}
          fragmentShader={BLENDED_PLAN_FRAG}
          uniforms={coreUniforms}
          transparent
          depthWrite={false}
          blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
        />
      </mesh>
    </group>
  );
}

/* ============================================================================
   6B. LUMINOUS REMINDER PIN BEACON ON THE 3D HELIX TRACK
   ============================================================================ */
function ReminderPin3D({
  plan,
  referenceMs,
  totalDays,
  isDark,
  onHover,
  onClick,
}: {
  plan: Plan;
  referenceMs: number;
  totalDays: number;
  isDark: boolean;
  onHover: (plan: Plan | null, hasOverlap?: boolean) => void;
  onClick: (plan: Plan) => void;
}) {
  const coreRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const isCompleted = plan.status === "completed";

  const pos = useMemo(() => {
    if (!plan.startTime) return null;
    const startMs = new Date(plan.startTime).getTime();
    const spanMs = totalDays * DAY_MS;
    if (startMs < referenceMs || startMs > referenceMs + spanMs) return null;
    const tVal = Math.max(0, Math.min(1, timeToVortexT(startMs, referenceMs, totalDays)));
    const p = getSpiral3DPoint(tVal, totalDays, 0, 0);
    const sx = p.x - p.r * Math.cos(p.angle);
    const sz = p.z - p.r * Math.sin(p.angle);
    const rEmb = p.r * 0.93;
    return [sx + rEmb * Math.cos(p.angle), p.y, sz + rEmb * Math.sin(p.angle)] as [
      number,
      number,
      number,
    ];
  }, [plan.startTime, referenceMs, totalDays]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const pulse = 1 + Math.sin(t * 3.1) * 0.14;
    if (coreRef.current) {
      const s = (hovered ? 1.35 : 1.0) * pulse;
      coreRef.current.scale.set(s, s, s);
      coreRef.current.rotation.y = t * 1.4;
    }
    if (haloRef.current) {
      const s = (hovered ? 2.4 : 1.8) + Math.sin(t * 3.1) * 0.3;
      haloRef.current.scale.set(s, s, s);
    }
  });

  if (!pos) return null;

  return (
    <group position={pos}>
      <mesh ref={haloRef} renderOrder={1}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshBasicMaterial
          color={plan.color}
          transparent
          opacity={isCompleted ? 0.08 : isDark ? 0.34 : 0.2}
          depthWrite={false}
          blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
        />
      </mesh>
      <mesh
        ref={coreRef}
        renderOrder={2}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          onHover(plan, false);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          onHover(null);
          document.body.style.cursor = "default";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick(plan);
        }}
      >
        <octahedronGeometry args={[0.13, 0]} />
        <meshBasicMaterial
          color={plan.color}
          transparent
          opacity={isCompleted ? 0.45 : 0.96}
        />
      </mesh>
    </group>
  );
}

/* ============================================================================
   7. CINEMATIC CAMERA RIG
   ============================================================================ */
function CameraRig({
  preset,
  resetSignal,
}: {
  preset: "helix" | "overhead";
  resetSignal: number;
}) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const animatingRef = useRef(false);
  const initializedRef = useRef(false);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const originTarget = useMemo(() => new THREE.Vector3(0, -0.05, 0), []);

  const aspect = size.width / Math.max(1, size.height);
  const portraitScale =
    aspect < 0.88 ? Math.min(1.62, 0.9 / Math.max(0.45, aspect)) : 1;

  useEffect(() => {
    if (preset === "overhead") {
      targetPos.set(0, 14.8 * portraitScale, 0.25);
    } else {
      targetPos.set(0.5, 1.9 * Math.min(1.25, portraitScale), 14.2 * portraitScale);
    }
    if (!initializedRef.current) {
      camera.position.copy(targetPos);
      initializedRef.current = true;
      animatingRef.current = false;
    } else {
      animatingRef.current = true;
    }
  }, [preset, resetSignal, portraitScale, targetPos, camera]);

  useFrame((_state, delta) => {
    if (!animatingRef.current) return;
    const alpha = Math.min(1, delta * 5.0);
    camera.position.lerp(targetPos, alpha);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(originTarget, alpha);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(targetPos) < 0.05) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.055}
      rotateSpeed={0.55}
      minDistance={6.5}
      maxDistance={32}
      maxPolarAngle={Math.PI * 0.84}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

export function Vortex3D({
  plans,
  laneMap,
  referenceTime,
  totalDays,
  theme,
  palette,
  language,
  onPlanHover,
  onPlanClick,
}: Vortex3DProps) {
  const t = TRANSLATIONS[language];
  const [cameraPreset, setCameraPreset] = useState<"helix" | "overhead">("helix");
  const [resetSignal, setResetSignal] = useState(0);
  const referenceMs = referenceTime.getTime();
  const isDark = theme === "dark";

  const visiblePlans = useMemo(() => {
    const spanMs = totalDays * DAY_MS;
    return plans.filter((p) => {
      if (isPlanReminder(p) || !p.startTime || !p.endTime) return false;
      const s = new Date(p.startTime).getTime();
      const e = new Date(p.endTime).getTime();
      return e > referenceMs && s < referenceMs + spanMs;
    });
  }, [plans, referenceMs, totalDays]);

  const visibleReminders = useMemo(() => {
    const spanMs = totalDays * DAY_MS;
    return plans.filter((p) => {
      if (!isPlanReminder(p) || !p.startTime) return false;
      const s = new Date(p.startTime).getTime();
      return s >= referenceMs && s <= referenceMs + spanMs;
    });
  }, [plans, referenceMs, totalDays]);

  return (
    <div className="relative w-full h-full touch-none">
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <PerspectiveCamera makeDefault position={[0.5, 1.9, 14.2]} fov={38} />

        {/* Dramatic atmospheric storm lighting */}
        <ambientLight intensity={isDark ? 0.55 : 1.05} />
        <directionalLight position={[10, 14, 10]} intensity={1.3} color="#ffffff" />
        <directionalLight position={[-10, -4, -8]} intensity={0.45} color="#cbd5e1" />

        {/* Layer 1: 3-Shell Vertex-Displaced Self-Shadowed Volumetric Tornado + Top Canopy + Base Mist */}
        <RealisticTornadoVolumetrics
          totalDays={totalDays}
          theme={theme}
          palette={palette}
        />

        {/* Layer 2: 220 Rotating Procedural 3D Volumetric Cloud Puffs */}
        <VolumetricCloudPuffs
          totalDays={totalDays}
          theme={theme}
          palette={palette}
        />

        {/* Layer 3: 1,350 Swirling Atmospheric Mist & Debris Motes */}
        <AtmosphericDebrisMotes
          totalDays={totalDays}
          theme={theme}
          palette={palette}
        />

        {/* Layer 4: Liquid Tapered Timeline Wrapping Around the Vortex Wall */}
        <LiquidTimelineWrap
          totalDays={totalDays}
          theme={theme}
          palette={palette}
        />

        {/* Layer 5: Luminous Tapered Plan Streams */}
        {visiblePlans.map((plan) => (
          <RealisticPlanStream3D
            key={plan.id}
            plan={plan}
            laneInfo={
              laneMap.get(plan.id) ?? {
                lane: 0,
                laneCount: 1,
                hasOverlap: false,
              }
            }
            referenceMs={referenceMs}
            totalDays={totalDays}
            isDark={isDark}
            onHover={onPlanHover}
            onClick={onPlanClick}
          />
        ))}

        {/* Layer 6: Luminous Reminder Point Beacons */}
        {visibleReminders.map((plan) => (
          <ReminderPin3D
            key={plan.id}
            plan={plan}
            referenceMs={referenceMs}
            totalDays={totalDays}
            isDark={isDark}
            onHover={onPlanHover}
            onClick={onPlanClick}
          />
        ))}

        <CameraRig preset={cameraPreset} resetSignal={resetSignal} />
      </Canvas>

      {/* Camera View Preset (Helix <-> Overhead) & Reset */}
      <div className="absolute bottom-[8.75rem] md:bottom-20 end-3 sm:end-5 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            setCameraPreset((p) => (p === "helix" ? "overhead" : "helix"))
          }
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full vp-glass text-xs font-mono font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>{cameraPreset === "helix" ? "TOP" : "HELIX"}</span>
        </button>

        <button
          type="button"
          onClick={() => setResetSignal((k) => k + 1)}
          title={t.actions.resetView}
          aria-label={t.actions.resetView}
          className="w-8 h-8 rounded-full vp-glass flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
