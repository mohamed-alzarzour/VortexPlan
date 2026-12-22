"use client";

import React, { useEffect, useRef } from "react";
import { BRAND_PALETTES, type BrandPalette, type ThemeMode } from "@/types/vortex";

interface CycloneBackdrop2DProps {
  zoom: number;
  pan: { x: number; y: number };
  theme: ThemeMode;
  palette: BrandPalette;
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const VERT_SRC = /* glsl */ `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

/**
 * Photorealistic Overhead Atmospheric Cyclone / Whirlpool Shader (GLSL ES 1.00).
 * Uses domain-warped 5-octave FBM cloud bands, finite-difference directional cloud-ridge
 * lighting (sunlit highlights + dark storm troughs), realistic hollow eye depression,
 * and 1:1 lock with the SVG zoom & pan coordinates!
 */
const FRAG_SRC = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uZoom;
  uniform vec2 uPan;
  uniform vec3 uCloudLit;
  uniform vec3 uCloudShadow;
  uniform vec3 uAccent;
  uniform float uIsDark;

  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      value += amp * noise(p);
      p = rot * p * 2.03 + vec2(7.3, 4.1);
      amp *= 0.5;
    }
    return value;
  }

  // Evaluates realistic swirling cyclone cloud density at polar-warped point p
  float cycloneDensity(vec2 p, float t) {
    float r = length(p);
    float safeR = max(r, 0.04);
    float angle = atan(p.y, p.x);

    // Authentic differential vortex rotation (faster near the eyewall, calmer at outer arms)
    float swirlAngle = angle + log(safeR) * 3.15 - t * (0.14 + 0.09 / (safeR + 0.28));

    // Convert back to continuous swirling cartesian space (eliminates any polar seam!)
    vec2 sp = vec2(cos(swirlAngle), sin(swirlAngle)) * (safeR * 2.65);

    // Fluid domain warping for realistic rolling hurricane cloud eddies
    vec2 warp = vec2(
      fbm(sp * 1.15 + vec2(t * 0.05, -t * 0.03)),
      fbm(sp * 1.15 + vec2(-t * 0.04, t * 0.05) + vec2(5.2, 1.3))
    );

    float clouds = fbm(sp * 1.65 + warp * 1.35);

    // Primary & secondary spiral feeder bands
    float bands = 0.5 + 0.5 * sin(angle * 2.0 + log(safeR) * 5.6 - t * 0.22 + warp.x * 2.4);
    float fineShear = 0.5 + 0.5 * sin(angle * 5.0 + log(safeR) * 8.2 - t * 0.34 + warp.y * 2.2);

    float combined = clouds * 0.62 + pow(bands, 1.6) * 0.28 + pow(fineShear, 2.4) * 0.14;

    // Realistic hollow calm eye + dramatic raised eyewall collar + feathery outer decay
    float eyeCutout = smoothstep(0.065, 0.175, r);
    float eyeWallBoost = exp(-pow((r - 0.19) / 0.075, 2.0)) * 0.34;
    float outerFade = 1.0 - smoothstep(0.56, 1.04, r);

    return clamp((combined + eyeWallBoost) * eyeCutout * outerFade, 0.0, 1.0);
  }

  void main() {
    // Map pixel into the exact same 1000x1000 centered coordinate space as the SVG
    float minDim = min(uResolution.x, uResolution.y);
    vec2 frag = gl_FragCoord.xy;
    // Flip Y so +Y matches SVG top-to-bottom pan direction
    vec2 centeredPx = vec2(frag.x - uResolution.x * 0.5, (uResolution.y - frag.y) - uResolution.y * 0.5);

    float viewSize = 1000.0 / uZoom;
    vec2 svgDelta = centeredPx * (viewSize / max(1.0, minDim)) - uPan;
    // Normalize radius so outer vortex rim (~440 SVG units) = 1.0
    vec2 p = svgDelta / 445.0;
    float r = length(p);

    if (r > 1.18) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float d = cycloneDensity(p, uTime);

    // Analytical finite-difference 3D directional sunlight shading across cloud billows!
    vec2 lightDir = normalize(vec2(-0.65, -0.76));
    float dLit = cycloneDensity(p + lightDir * 0.022, uTime);
    float ridge = clamp((d - dLit) * 4.8, -0.5, 0.85);

    // Deep calm eye darkness + dramatic self-shadowed cloud volume
    float eyeShadow = smoothstep(0.04, 0.22, r);
    vec3 baseCol = mix(uCloudShadow, uCloudLit, clamp(d * 0.95 + ridge * 0.55, 0.0, 1.0));

    // Subtle atmospheric theme-accent rim light grazing the eyewall & sunlit ridges
    float eyeRim = exp(-pow((r - 0.18) / 0.065, 2.0));
    float rimGlow = clamp(eyeRim * 0.52 + max(0.0, ridge) * 0.22 * d, 0.0, 1.0);
    vec3 finalCol = mix(baseCol, uAccent, rimGlow * (uIsDark > 0.5 ? 0.36 : 0.22));

    // Dark abyssal eye well at the very center
    float eyeWell = (1.0 - smoothstep(0.0, 0.16, r)) * (uIsDark > 0.5 ? 0.65 : 0.14);
    finalCol = mix(finalCol, uCloudShadow * 0.35, eyeWell);

    float alpha = clamp(d * (uIsDark > 0.5 ? 0.78 : 0.44) + eyeWell * 0.45, 0.0, 0.88);
    alpha *= (1.0 - smoothstep(0.92, 1.15, r));
    // Keep readability super crisp
    alpha *= (0.45 + 0.55 * eyeShadow);

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  src: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function CycloneBackdrop2D({
  zoom,
  pan,
  theme,
  palette,
}: CycloneBackdrop2DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ zoom, pan, theme, palette });

  useEffect(() => {
    stateRef.current = { zoom, pan, theme, palette };
  }, [zoom, pan, theme, palette]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, "aPos");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uZoom = gl.getUniformLocation(program, "uZoom");
    const uPan = gl.getUniformLocation(program, "uPan");
    const uCloudLit = gl.getUniformLocation(program, "uCloudLit");
    const uCloudShadow = gl.getUniformLocation(program, "uCloudShadow");
    const uAccent = gl.getUniformLocation(program, "uAccent");
    const uIsDark = gl.getUniformLocation(program, "uIsDark");

    let rafId = 0;
    const startMs = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(parent.clientWidth * dpr));
      const h = Math.max(1, Math.floor(parent.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const render = () => {
      const { zoom: curZoom, pan: curPan, theme: curTheme, palette: curPal } =
        stateRef.current;
      const isDark = curTheme === "dark";
      const meta = BRAND_PALETTES[curPal];

      const litRgb = isDark
        ? curPal === "noir"
          ? hexToRgb01("#d6ccb8")
          : curPal === "nordic"
          ? hexToRgb01("#bdd8e2")
          : hexToRgb01("#d4d4dc")
        : curPal === "noir"
        ? hexToRgb01("#5b5347")
        : curPal === "nordic"
        ? hexToRgb01("#375a69")
        : hexToRgb01("#3f3f46");

      const shadowRgb = isDark
        ? curPal === "noir"
          ? hexToRgb01("#1a181c")
          : curPal === "nordic"
          ? hexToRgb01("#0b1c26")
          : hexToRgb01("#18181d")
        : curPal === "noir"
        ? hexToRgb01("#d9d0c1")
        : curPal === "nordic"
        ? hexToRgb01("#c9dce3")
        : hexToRgb01("#d4d4d8");

      const accentRgb = hexToRgb01(
        isDark ? meta.cyclonePrimaryDark : meta.cyclonePrimaryLight
      );

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(uTime, (performance.now() - startMs) * 0.001);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uZoom, curZoom);
      gl.uniform2f(uPan, curPan.x, curPan.y);
      gl.uniform3f(uCloudLit, litRgb[0], litRgb[1], litRgb[2]);
      gl.uniform3f(uCloudShadow, shadowRgb[0], shadowRgb[1], shadowRgb[2]);
      gl.uniform3f(uAccent, accentRgb[0], accentRgb[1], accentRgb[2]);
      gl.uniform1f(uIsDark, isDark ? 1.0 : 0.0);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
