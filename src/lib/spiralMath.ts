export interface Point2D {
  x: number;
  y: number;
  r: number;
  angle: number;
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
  r: number;
  angle: number;
}

export const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Converts a timestamp into normalized vortex parameter `t` in [0, 1].
 * - t = 0: referenceTime (NOW — outer starting point of the cyclone)
 * - t = 1: referenceTime + totalDays (FUTURE — calm eye of the cyclone)
 */
export function timeToVortexT(
  timestampMs: number,
  referenceMs: number,
  totalDays: number
): number {
  const spanMs = Math.max(1, totalDays) * DAY_MS;
  return (timestampMs - referenceMs) / spanMs;
}

export function vortexTToTime(
  t: number,
  referenceMs: number,
  totalDays: number
): Date {
  const spanMs = Math.max(1, totalDays) * DAY_MS;
  return new Date(referenceMs + t * spanMs);
}

/**
 * Precision 2D Horology Cyclone metrics inside a 1000x1000 viewBox.
 * Generous breathing space for the 96-tick outer chronograph bezel.
 */
export function get2DMetrics(totalDays: number) {
  const safeDays = Math.min(30, Math.max(1, totalDays));
  const cx = 500;
  const cy = 500;
  const outerRadius = 368;
  const innerRadius =
    safeDays <= 2 ? 140 : safeDays <= 5 ? 84 : safeDays <= 10 ? 58 : 42;
  const turnSpacing = (outerRadius - innerRadius) / safeDays;
  const baseTrackWidth = Math.max(4.5, Math.min(16, turnSpacing * 0.32));

  return {
    cx,
    cy,
    outerRadius,
    innerRadius,
    turnSpacing,
    baseTrackWidth,
    totalDays: safeDays,
  };
}

/**
 * Evaluates a 2D point on the spiral timeline nested inside the Cyclone.
 * Uses a gentle smooth curve so outer turns (near NOW) have slightly wider breathing room
 * than deep future turns near the Eye.
 */
export function getSpiral2DPoint(
  t: number,
  totalDays: number,
  radialOffset = 0
): Point2D {
  const { cx, cy, outerRadius, innerRadius, totalDays: safeDays } =
    get2DMetrics(totalDays);

  const clampedT = Math.max(0, Math.min(1, t));
  // Subtle non-linear visual easing (power 0.92) gives outer immediate turns slightly richer presence
  const easedT = Math.pow(clampedT, 0.94);
  const r = Math.max(
    18,
    outerRadius - (outerRadius - innerRadius) * easedT + radialOffset
  );
  // Start at top (-PI/2) and sweep clockwise (+2PI per 24h turn)
  const angle = -Math.PI / 2 + clampedT * safeDays * Math.PI * 2;

  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
    r,
    angle,
  };
}

/**
 * Computes approximate SVG arc length between startT and endT (for deciding curved label visibility).
 */
export function estimateSpiral2DArcLength(
  startT: number,
  endT: number,
  totalDays: number,
  radialOffset = 0
): number {
  const s = Math.max(0, Math.min(1, startT));
  const e = Math.max(0, Math.min(1, endT));
  if (e <= s) return 0;

  const mid = getSpiral2DPoint((s + e) / 2, totalDays, radialOffset);
  const deltaAngle = (e - s) * totalDays * Math.PI * 2;
  return mid.r * deltaAngle;
}

/**
 * Generates an SVG path `d` string along the 2D timeline spiral between startT and endT.
 * Supports `reverse` so curved `<textPath>` labels along the bottom half of the spiral
 * always render right-side-up and effortlessly readable!
 */
export function buildSpiral2DPath(
  startT: number,
  endT: number,
  totalDays: number,
  radialOffset = 0,
  stepsPerTurn = 76,
  reverse = false
): string {
  const s = Math.max(0, Math.min(1, startT));
  const e = Math.max(0, Math.min(1, endT));
  if (e <= s) return "";

  const turnsCovered = (e - s) * totalDays;
  const segments = Math.max(12, Math.ceil(turnsCovered * stepsPerTurn));
  const pts: Point2D[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = s + ((e - s) * i) / segments;
    pts.push(getSpiral2DPoint(t, totalDays, radialOffset));
  }

  if (reverse) pts.reverse();

  return pts
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
    .join(" ");
}

/**
 * Builds a closed SVG filled polygon representing a continuously tapered smooth spiral ribbon
 * from `outerWidth` at t=0 (NOW) tapering seamlessly to `innerWidth` at t=1 (Eye).
 * Eliminates ugly abrupt step-changes in stroke thickness!
 */
export function buildTaperedSpiralRibbon2D(
  totalDays: number,
  outerHalfWidth: number,
  innerHalfWidth: number,
  stepsPerTurn = 64
): string {
  const safeDays = Math.min(30, Math.max(1, totalDays));
  const segments = Math.min(1400, Math.max(96, safeDays * stepsPerTurn));

  const outerEdge: string[] = [];
  const innerEdge: string[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const hw = outerHalfWidth + (innerHalfWidth - outerHalfWidth) * Math.pow(t, 0.85);
    const pOut = getSpiral2DPoint(t, safeDays, hw);
    const pIn = getSpiral2DPoint(t, safeDays, -hw);
    outerEdge.push(
      `${i === 0 ? "M" : "L"} ${pOut.x.toFixed(2)} ${pOut.y.toFixed(2)}`
    );
    innerEdge.push(`L ${pIn.x.toFixed(2)} ${pIn.y.toFixed(2)}`);
  }

  innerEdge.reverse();
  return `${outerEdge.join(" ")} ${innerEdge.join(" ")} Z`;
}

/**
 * Generates an organic logarithmic cyclone streamline sweeping gracefully into the eye.
 */
export function buildCycloneArm2DPath(
  startAngle: number,
  outerR: number,
  innerR: number,
  sweepRadians = Math.PI * 1.75,
  segments = 68,
  decayPower = 1.55
): string {
  const cx = 500;
  const cy = 500;
  const parts: string[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const r = innerR + (outerR - innerR) * Math.pow(1 - u, decayPower);
    const angle = startAngle + u * sweepRadians;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    parts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  return parts.join(" ");
}

/**
 * Determines whether a curved text label at midpoint `midT` sits on the lower half
 * of the spiral (so we should reverse its path to keep text upright).
 */
export function shouldReverseLabelPath(midT: number, totalDays: number): boolean {
  const pt = getSpiral2DPoint(midT, totalDays, 0);
  // Normalize angle to [0, 2PI); 0 = 3 o'clock, PI/2 = 6 o'clock (bottom), PI = 9 o'clock
  const a = ((pt.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  // Clockwise tangent moves right-to-left along the bottom hemisphere (0 < a < PI)
  return a > 0.08 && a < Math.PI - 0.08;
}

/**
 * Inverts a 2D SVG coordinate (x, y) back to the closest parameter `t` ∈ [0, 1]
 * on the spiral track so clicking anywhere on the 2D Vortex schedules right at that time.
 */
export function findClosestTOn2DSpiral(
  x: number,
  y: number,
  totalDays: number
): { t: number; distance: number } {
  const { cx, cy, outerRadius, innerRadius, totalDays: safeDays } =
    get2DMetrics(totalDays);

  const dx = x - cx;
  const dy = y - cy;
  const clickR = Math.hypot(dx, dy);

  let relAngle = Math.atan2(dy, dx) + Math.PI / 2;
  if (relAngle < 0) relAngle += Math.PI * 2;
  const fracTurn = relAngle / (Math.PI * 2);

  let bestT = 0;
  let bestDist = Infinity;

  for (let k = 0; k < safeDays; k++) {
    const candidateT = (k + fracTurn) / safeDays;
    if (candidateT < 0 || candidateT > 1) continue;
    const easedT = Math.pow(candidateT, 0.94);
    const expectedR = outerRadius - (outerRadius - innerRadius) * easedT;
    const dist = Math.abs(clickR - expectedR);
    if (dist < bestDist) {
      bestDist = dist;
      bestT = candidateT;
    }
  }

  return { t: bestT, distance: bestDist };
}

/**
 * Responsive 3D Tall Helix Tornado metrics (Three.js Y-up).
 * Sleek, vertical sculpted Tornado-Helix silhouette:
 * - Graceful compact crown at top (NOW)
 * - Tall vertical helical column tapering smoothly via an authentic tornado trumpet curve
 * - Slender focused Future singularity tail at the bottom
 */
export function get3DMetrics(totalDays: number) {
  const safeDays = Math.min(30, Math.max(1, totalDays));
  const topRadius = 3.55;
  const bottomRadius = 0.36;
  const height = safeDays <= 2 ? 6.4 : safeDays <= 5 ? 8.2 : safeDays <= 10 ? 8.8 : 9.4;
  const verticalPitch = height / safeDays;
  const turnSpacing = (topRadius - bottomRadius) / safeDays;
  const baseTubeRadius = Math.max(0.026, Math.min(0.068, verticalPitch * 0.048));

  return {
    outerRadius: topRadius,
    innerRadius: bottomRadius,
    height,
    verticalPitch,
    turnSpacing,
    baseTubeRadius,
    totalDays: safeDays,
  };
}

/**
 * Evaluates the exact tornado-helix profile radius at normalized height parameter t ∈ [0, 1]
 * (t = 0 at top crown NOW, t = 1 at bottom narrow Future tail).
 */
export function getHelixTornadoRadius(
  t: number,
  topRadius: number,
  bottomRadius: number
): number {
  const clamped = Math.max(0, Math.min(1, t));
  return bottomRadius + (topRadius - bottomRadius) * Math.pow(1 - clamped, 1.45);
}

/**
 * Evaluates a gentle, natural organic S-sway along the vertical vortex centerline
 * so the 3D Tornado-Helix breathes like real flowing air/water instead of a rigid mechanical drill bit.
 */
export function getHelixCenterSway(t: number): { sx: number; sz: number } {
  const clamped = Math.max(0, Math.min(1, t));
  // Zero sway at top crown (t=0), subtle natural curve through mid-body, softly curving tail
  const envelope = Math.sin(clamped * Math.PI * 0.92) * 0.42 + Math.pow(clamped, 2.2) * 0.24;
  return {
    sx: Math.sin(clamped * Math.PI * 1.45) * envelope,
    sz: Math.cos(clamped * Math.PI * 1.15 - 0.6) * envelope * 0.55,
  };
}

export function getSpiral3DPoint(
  t: number,
  totalDays: number,
  radialOffset = 0,
  verticalOffset = 0
): Point3D {
  const { outerRadius, innerRadius, height, totalDays: safeDays } =
    get3DMetrics(totalDays);

  const clampedT = Math.max(0, Math.min(1, t));
  const r = Math.max(
    0.16,
    getHelixTornadoRadius(clampedT, outerRadius, innerRadius) + radialOffset
  );
  const angle = -Math.PI / 2 + clampedT * safeDays * Math.PI * 2;
  const { sx, sz } = getHelixCenterSway(clampedT);

  // Smooth organic vertical descent from top crown (+height/2) down to slender tail (-height/2)
  const y = height * 0.5 - height * clampedT + verticalOffset;
  const x = sx + r * Math.cos(angle);
  const z = sz + r * Math.sin(angle);

  return { x, y, z, r, angle };
}

export function generateSpiral3DPoints(
  startT: number,
  endT: number,
  totalDays: number,
  radialOffset = 0,
  verticalOffset = 0,
  stepsPerTurn = 68
): Point3D[] {
  const s = Math.max(0, Math.min(1, startT));
  const e = Math.max(0, Math.min(1, endT));
  if (e <= s) return [];

  const turnsCovered = (e - s) * totalDays;
  const segments = Math.max(10, Math.ceil(turnsCovered * stepsPerTurn));
  const points: Point3D[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = s + ((e - s) * i) / segments;
    points.push(getSpiral3DPoint(t, totalDays, radialOffset, verticalOffset));
  }

  return points;
}

export function generateCycloneArm3DPoints(
  startAngle: number,
  outerR = 7.2,
  innerR = 0.72,
  eyeDip = 1.32,
  sweepRadians = Math.PI * 1.85,
  segments = 56
): Point3D[] {
  const pts: Point3D[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const r = innerR + (outerR - innerR) * Math.pow(1 - u, 1.5);
    const angle = startAngle + u * sweepRadians;
    const y = 0.22 - eyeDip * Math.pow(u, 2.3);
    pts.push({
      x: r * Math.cos(angle),
      y,
      z: r * Math.sin(angle),
      r,
      angle,
    });
  }
  return pts;
}
