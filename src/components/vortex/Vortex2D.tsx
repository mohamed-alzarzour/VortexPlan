"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  isPlanReminder,
  type BrandPalette,
  type Language,
  type Plan,
  type ThemeMode,
} from "@/types/vortex";
import { CycloneBackdrop2D } from "./CycloneBackdrop2D";
import {
  buildSpiral2DPath,
  buildTaperedSpiralRibbon2D,
  DAY_MS,
  estimateSpiral2DArcLength,
  findClosestTOn2DSpiral,
  get2DMetrics,
  getSpiral2DPoint,
  shouldReverseLabelPath,
  timeToVortexT,
  vortexTToTime,
} from "@/lib/spiralMath";
import type { PlanLaneInfo } from "@/lib/conflictDetector";
import { getLocaleCode, TRANSLATIONS } from "@/lib/i18n";

interface Vortex2DProps {
  plans: Plan[];
  laneMap: Map<string, PlanLaneInfo>;
  referenceTime: Date;
  totalDays: number;
  theme: ThemeMode;
  palette: BrandPalette;
  language: Language;
  onPlanHover: (plan: Plan | null, hasOverlap?: boolean) => void;
  onPlanClick: (plan: Plan) => void;
  onTrackClick: (clickedTime: Date) => void;
}

export function Vortex2D({
  plans,
  laneMap,
  referenceTime,
  totalDays,
  theme,
  palette,
  language,
  onPlanHover,
  onPlanClick,
  onTrackClick,
}: Vortex2DProps) {
  const t = TRANSLATIONS[language];
  const locale = getLocaleCode(language);
  const svgRef = useRef<SVGSVGElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(window.innerWidth < 640 && window.innerHeight > window.innerWidth);
    };
    updateOrientation();
    window.addEventListener("resize", updateOrientation);
    return () => window.removeEventListener("resize", updateOrientation);
  }, []);

  const baseViewBox = isPortrait ? 880 : 1000;
  const [isDragging, setIsDragging] = useState(false);
  const dragOrigin = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);

  const [hoveredPlanId, setHoveredPlanId] = useState<string | null>(null);
  const [hoverTrackPoint, setHoverTrackPoint] = useState<{
    x: number;
    y: number;
    time: Date;
  } | null>(null);

  const refMs = referenceTime.getTime();
  const metrics = useMemo(() => get2DMetrics(totalDays), [totalDays]);
  const isDark = theme === "dark";

  // Airy floating cardinal hour whispers (hide side 6h/18h labels on portrait phones to avoid edge clipping)
  const cardinalWhispers = useMemo(() => {
    const hours = isPortrait ? [0, 12] : [0, 6, 12, 18];
    return hours.map((hr) => {
      const angle = -Math.PI / 2 + (hr / 24) * Math.PI * 2;
      const rLabel = metrics.outerRadius + (isPortrait ? 30 : 40);
      const tickDate = new Date(refMs + hr * 3600_000);
      return {
        hr,
        x: metrics.cx + rLabel * Math.cos(angle),
        y: metrics.cy + rLabel * Math.sin(angle),
        label: tickDate.toLocaleTimeString(locale, {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
    });
  }, [metrics, refMs, locale, isPortrait]);

  // Gossamer tapered current channel that lets the real WebGL hurricane clouds show through
  const liquidTrack = useMemo(() => {
    const outerHalf = metrics.baseTrackWidth * 0.48;
    const innerHalf = Math.max(1.2, metrics.baseTrackWidth * 0.16);
    return {
      ribbon: buildTaperedSpiralRibbon2D(
        totalDays,
        outerHalf,
        innerHalf,
        totalDays > 14 ? 44 : 68
      ),
      spine: buildSpiral2DPath(0, 1, totalDays, 0, totalDays > 14 ? 44 : 68),
    };
  }, [totalDays, metrics.baseTrackWidth]);

  // Quiet floating day labels
  const dayWhispers = useMemo(() => {
    const step = totalDays > 16 ? 3 : totalDays > 8 ? 2 : 1;
    const list: { dayIndex: number; x: number; y: number; label: string }[] = [];
    for (let d = 1; d < totalDays; d += step) {
      const pt = getSpiral2DPoint(d / totalDays, totalDays, 0);
      const dayDate = new Date(refMs + d * DAY_MS);
      const label =
        d === 1
          ? t.vortex.tomorrow
          : dayDate.toLocaleDateString(locale, { weekday: "short", day: "numeric" });
      list.push({ dayIndex: d, x: pt.x, y: pt.y, label });
    }
    return list;
  }, [totalDays, refMs, locale, t.vortex.tomorrow]);

  // Flowing Colored Plan Streams blended into the cyclone clouds
  const renderedArcs = useMemo(() => {
    const spanMs = totalDays * DAY_MS;
    const endWindowMs = refMs + spanMs;

    return plans
      .filter((p) => !isPlanReminder(p) && p.startTime && p.endTime)
      .map((plan) => {
        const startMs = new Date(plan.startTime!).getTime();
        const endMs = new Date(plan.endTime!).getTime();
        if (endMs <= refMs || startMs >= endWindowMs) return null;

        const clampedStartT = Math.max(0, timeToVortexT(startMs, refMs, totalDays));
        const clampedEndT = Math.min(1, timeToVortexT(endMs, refMs, totalDays));
        if (clampedEndT - clampedStartT < 0.0004) return null;

        const laneInfo = laneMap.get(plan.id) ?? {
          lane: 0,
          laneCount: 1,
          hasOverlap: false,
        };

        const midT = (clampedStartT + clampedEndT) / 2;
        const taper = 1 - Math.pow(midT, 0.85) * 0.44;
        const laneCount = Math.min(4, laneInfo.laneCount);
        const laneStrokeWidth =
          laneCount === 1
            ? Math.max(4.5, metrics.baseTrackWidth * 1.05 * taper)
            : Math.max(3.6, (metrics.turnSpacing * 0.48) / laneCount);

        const laneGap = laneStrokeWidth + Math.max(2.2, metrics.turnSpacing * 0.06);
        const radialOffset =
          laneCount === 1
            ? 0
            : (laneInfo.lane - (laneCount - 1) / 2) * laneGap;

        const path = buildSpiral2DPath(
          clampedStartT,
          clampedEndT,
          totalDays,
          radialOffset,
          totalDays > 14 ? 54 : 88
        );
        const midPt = getSpiral2DPoint(midT, totalDays, radialOffset);

        const arcPx = estimateSpiral2DArcLength(
          clampedStartT,
          clampedEndT,
          totalDays,
          radialOffset
        );
        const showCurvedLabel = totalDays <= 10 && arcPx >= 76 && laneCount <= 2;

        const reverseLabel = shouldReverseLabelPath(midT, totalDays);
        const labelRadialOffset =
          radialOffset +
          (reverseLabel
            ? -(laneStrokeWidth * 0.85 + 7.5)
            : laneStrokeWidth * 0.85 + 5.5);

        const labelPathId = `vp-lbl-${plan.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
        const labelPathD = showCurvedLabel
          ? buildSpiral2DPath(
              clampedStartT,
              clampedEndT,
              totalDays,
              labelRadialOffset,
              64,
              reverseLabel
            )
          : "";

        const maxChars = Math.max(6, Math.floor(arcPx / 7.5));
        const displayLabel =
          plan.title.length > maxChars
            ? `${plan.title.slice(0, maxChars - 1)}…`
            : plan.title;

        return {
          plan,
          path,
          midPt,
          strokeWidth: laneStrokeWidth,
          laneInfo,
          showCurvedLabel,
          labelPathId,
          labelPathD,
          displayLabel,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [plans, laneMap, refMs, totalDays, metrics]);

  // Crisp Reminder Point Cuts ("مقطع بالتايم لاين وبس") along the spiral track
  const renderedReminders = useMemo(() => {
    const spanMs = totalDays * DAY_MS;
    const endWindowMs = refMs + spanMs;

    return plans
      .filter((p) => isPlanReminder(p) && p.startTime)
      .map((plan) => {
        const startMs = new Date(plan.startTime!).getTime();
        if (startMs < refMs || startMs > endWindowMs) return null;
        const tVal = Math.max(0, Math.min(1, timeToVortexT(startMs, refMs, totalDays)));
        const pt = getSpiral2DPoint(tVal, totalDays, 0);
        const halfCut = Math.max(7, metrics.baseTrackWidth * 0.85);
        const innerPt = getSpiral2DPoint(tVal, totalDays, -halfCut);
        const outerPt = getSpiral2DPoint(tVal, totalDays, halfCut);
        const labelPt = getSpiral2DPoint(tVal, totalDays, halfCut + 10);
        const shortLabel =
          plan.title.length > 16 ? `${plan.title.slice(0, 15)}…` : plan.title;
        return {
          plan,
          pt,
          innerPt,
          outerPt,
          labelPt,
          shortLabel,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [plans, refMs, totalDays, metrics.baseTrackWidth]);

  const nowPoint = useMemo(() => getSpiral2DPoint(0, totalDays, 0), [totalDays]);

  const clientToSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const viewSize = baseViewBox / zoom;
    const minX = 500 - viewSize / 2 - pan.x;
    const minY = 500 - viewSize / 2 - pan.y;

    const scale = Math.min(rect.width / viewSize, rect.height / viewSize);
    const renderedW = viewSize * scale;
    const renderedH = viewSize * scale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;

    return {
      x: minX + (clientX - rect.left - offsetX) / scale,
      y: minY + (clientY - rect.top - offsetY) / scale,
    };
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setZoom((z) => Math.min(4, Math.max(0.75, Number((z * factor).toFixed(3)))));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragOrigin.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDragging && dragOrigin.current) {
      const dx = e.clientX - dragOrigin.current.x;
      const dy = e.clientY - dragOrigin.current.y;
      if (Math.hypot(dx, dy) > 5) dragOrigin.current.moved = true;
      const svg = svgRef.current;
      if (svg) {
        const rect = svg.getBoundingClientRect();
        const viewSize = baseViewBox / zoom;
        const pxToSvg = viewSize / Math.min(rect.width, rect.height);
        setPan({
          x: Math.max(-340, Math.min(340, dragOrigin.current.panX + dx * pxToSvg)),
          y: Math.max(-340, Math.min(340, dragOrigin.current.panY + dy * pxToSvg)),
        });
      }
      setHoverTrackPoint(null);
      return;
    }

    if (hoveredPlanId) {
      setHoverTrackPoint(null);
      return;
    }

    const pt = clientToSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    const closest = findClosestTOn2DSpiral(pt.x, pt.y, totalDays);
    const snapTolerance = Math.max(14, metrics.turnSpacing * 0.45);
    if (closest.distance <= snapTolerance) {
      const snapped = getSpiral2DPoint(closest.t, totalDays, 0);
      const rawTime = vortexTToTime(closest.t, refMs, totalDays);
      const roundedMs = Math.round(rawTime.getTime() / (15 * 60_000)) * (15 * 60_000);
      setHoverTrackPoint({
        x: snapped.x,
        y: snapped.y,
        time: new Date(roundedMs),
      });
    } else {
      setHoverTrackPoint(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const wasMoved = dragOrigin.current?.moved ?? false;
    setIsDragging(false);
    dragOrigin.current = null;

    if (!wasMoved && !hoveredPlanId) {
      const pt = clientToSvgCoords(e.clientX, e.clientY);
      if (!pt) return;
      const closest = findClosestTOn2DSpiral(pt.x, pt.y, totalDays);
      const snapTolerance = Math.max(16, metrics.turnSpacing * 0.48);
      if (closest.distance <= snapTolerance) {
        const rawTime = vortexTToTime(closest.t, refMs, totalDays);
        const roundedMs = Math.round(rawTime.getTime() / (15 * 60_000)) * (15 * 60_000);
        onTrackClick(new Date(roundedMs));
      }
    }
  };

  const viewSize = baseViewBox / zoom;
  const viewBox = `${(500 - viewSize / 2 - pan.x).toFixed(1)} ${(
    500 -
    viewSize / 2 -
    pan.y
  ).toFixed(1)} ${viewSize.toFixed(1)} ${viewSize.toFixed(1)}`;

  return (
    <div className="relative w-full h-full select-none overflow-hidden">
      {/* Live 60fps Photorealistic Overhead Hurricane / Whirlpool WebGL Shader */}
      <CycloneBackdrop2D
        zoom={isPortrait ? zoom * (1000 / 880) : zoom}
        pan={pan}
        theme={theme}
        palette={palette}
      />

      <svg
        ref={svgRef}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          setIsDragging(false);
          setHoverTrackPoint(null);
        }}
        className={`relative z-10 w-full h-full touch-none ${
          isDragging
            ? "cursor-grabbing"
            : hoverTrackPoint
            ? "cursor-crosshair"
            : "cursor-grab"
        }`}
      >
        <defs>
          {/* Wide atmospheric cloud-spill filter: lets each plan dye the storm clouds beneath it */}
          <filter id="vp-cloud-spill" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="13" />
          </filter>

          {/* Soft feathered edge filter so strokes melt gently into the vortex rather than looking pasted */}
          <filter id="vp-soft-ribbon" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.1" result="soft" />
            <feMerge>
              <feMergeNode in="soft" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Translucent gossamer radial fade for the blended timeline current */}
          <radialGradient id="vp-gossamer-track" cx="50%" cy="50%" r="50%">
            <stop
              offset="8%"
              stopColor={isDark ? "#ffffff" : "#0f172a"}
              stopOpacity="0.01"
            />
            <stop
              offset="45%"
              stopColor={isDark ? "#ffffff" : "#0f172a"}
              stopOpacity={isDark ? "0.09" : "0.08"}
            />
            <stop
              offset="100%"
              stopColor={isDark ? "#ffffff" : "#0f172a"}
              stopOpacity={isDark ? "0.14" : "0.12"}
            />
          </radialGradient>

          {renderedArcs.map(
            (item) =>
              item.showCurvedLabel && (
                <path
                  key={item.labelPathId}
                  id={item.labelPathId}
                  d={item.labelPathD}
                  fill="none"
                />
              )
          )}
        </defs>

        {/* Whisper-Quiet Cardinal Time Labels */}
        <g className="pointer-events-none">
          {cardinalWhispers.map((c) => (
            <text
              key={c.hr}
              x={c.x}
              y={c.y + 4}
              textAnchor="middle"
              fill={c.hr === 0 ? "var(--accent)" : "var(--text-muted)"}
              fontSize="10.5"
              fontFamily="var(--font-mono)"
              fontWeight={c.hr === 0 ? "700" : "400"}
              opacity={c.hr === 0 ? 0.95 : 0.65}
            >
              {c.hr === 0 ? `${t.vortex.now} · ${c.label}` : c.label}
            </text>
          ))}
        </g>

        {/* Gossamer Timeline Current Blended Directly Into the Hurricane Clouds */}
        <g
          className="pointer-events-none"
          style={{ mixBlendMode: isDark ? "screen" : "multiply" }}
        >
          <path
            d={liquidTrack.ribbon}
            fill="url(#vp-gossamer-track)"
            filter="url(#vp-soft-ribbon)"
          />
          <path
            d={liquidTrack.spine}
            fill="none"
            stroke={isDark ? "#ffffff" : "#0f172a"}
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity={isDark ? "0.16" : "0.14"}
          />
        </g>

        {/* Quiet Floating Day Markers */}
        {dayWhispers.map((dm) => (
          <text
            key={dm.dayIndex}
            x={dm.x + 8}
            y={dm.y + 3}
            fill="var(--text-secondary)"
            fontSize="8.8"
            fontFamily="var(--font-mono)"
            opacity="0.62"
            paintOrder="stroke"
            stroke="var(--bg-base)"
            strokeWidth="3"
            strokeOpacity="0.65"
            className="pointer-events-none"
          >
            {dm.label}
          </text>
        ))}

        {/* Soft Hover Ghost Droplet on Empty Track */}
        {hoverTrackPoint && !hoveredPlanId && (
          <g className="pointer-events-none">
            <circle
              cx={hoverTrackPoint.x}
              cy={hoverTrackPoint.y}
              r={Math.max(5.5, metrics.baseTrackWidth * 0.5)}
              fill="var(--accent)"
              fillOpacity="0.28"
              stroke="var(--accent)"
              strokeWidth="1.2"
            />
            <rect
              x={hoverTrackPoint.x - 40}
              y={hoverTrackPoint.y - 30}
              width={80}
              height={20}
              rx={10}
              fill="var(--surface-strong)"
              stroke="var(--border)"
              strokeWidth="0.9"
            />
            <text
              x={hoverTrackPoint.x}
              y={hoverTrackPoint.y - 16.5}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="9.8"
              fontFamily="var(--font-mono)"
              fontWeight="600"
            >
              +{" "}
              {hoverTrackPoint.time.toLocaleTimeString(locale, {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </text>
          </g>
        )}

        {/* Colored Plan Streams Blended Into the Storm Clouds */}
        {renderedArcs.map(
          ({
            plan,
            path,
            midPt,
            strokeWidth,
            laneInfo,
            showCurvedLabel,
            labelPathId,
            displayLabel,
          }) => {
            const isHovered = hoveredPlanId === plan.id;
            const isCompleted = plan.status === "completed";

            return (
              <g
                key={plan.id}
                className="cursor-pointer"
                onMouseEnter={() => {
                  setHoveredPlanId(plan.id);
                  onPlanHover(plan, laneInfo.hasOverlap);
                }}
                onMouseLeave={() => {
                  setHoveredPlanId(null);
                  onPlanHover(null);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onPlanClick(plan);
                }}
              >
                {/* Wide atmospheric cloud-illumination spill dyeing the vortex clouds beneath */}
                <path
                  d={path}
                  fill="none"
                  stroke={plan.color}
                  strokeWidth={isHovered ? strokeWidth + 24 : strokeWidth + 16}
                  strokeLinecap="round"
                  opacity={isHovered ? 0.55 : isCompleted ? 0.08 : 0.34}
                  filter="url(#vp-cloud-spill)"
                  style={{
                    mixBlendMode: isDark ? "screen" : "multiply",
                    transition: "opacity 0.2s ease, stroke-width 0.2s ease",
                  }}
                />

                {/* Soft-feathered translucent colored current core */}
                <path
                  d={path}
                  fill="none"
                  stroke={plan.color}
                  strokeWidth={isHovered ? strokeWidth + 2.2 : strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={isCompleted ? "4 6" : undefined}
                  opacity={isCompleted ? 0.38 : isHovered ? 0.96 : 0.78}
                  filter="url(#vp-soft-ribbon)"
                  style={{ transition: "stroke-width 0.18s ease, opacity 0.18s ease" }}
                />

                {/* Luminous gossamer inner filament */}
                {!isCompleted && (
                  <path
                    d={path}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={Math.max(0.85, strokeWidth * 0.18)}
                    strokeLinecap="round"
                    opacity={isHovered ? 0.65 : 0.28}
                    className="pointer-events-none"
                  />
                )}

                {laneInfo.hasOverlap && (
                  <circle
                    cx={midPt.x}
                    cy={midPt.y}
                    r={Math.max(2.2, strokeWidth * 0.28)}
                    fill="#ffffff"
                    opacity="0.85"
                    className="pointer-events-none"
                  />
                )}

                {/* Crisp Upright Curved Label with soft background halo for effortless legibility over clouds */}
                {showCurvedLabel && (
                  <text
                    fill={isHovered ? "var(--text-primary)" : "var(--text-primary)"}
                    fontSize="9.2"
                    fontWeight="600"
                    letterSpacing={language === "ar" ? "0" : "0.04em"}
                    opacity={isCompleted ? 0.4 : isHovered ? 1 : 0.85}
                    paintOrder="stroke"
                    stroke="var(--bg-base)"
                    strokeWidth="3.2"
                    strokeOpacity="0.72"
                    className="pointer-events-none"
                  >
                    <textPath
                      href={`#${labelPathId}`}
                      startOffset="50%"
                      textAnchor="middle"
                    >
                      {displayLabel}
                    </textPath>
                  </text>
                )}
              </g>
            );
          }
        )}

        {/* Crisp Reminder Point Markers / Cuts on the Spiral Track */}
        {renderedReminders.map(({ plan, pt, innerPt, outerPt, labelPt, shortLabel }) => {
          const isHovered = hoveredPlanId === plan.id;
          const isCompleted = plan.status === "completed";
          return (
            <g
              key={plan.id}
              className="cursor-pointer"
              onMouseEnter={() => {
                setHoveredPlanId(plan.id);
                onPlanHover(plan, false);
              }}
              onMouseLeave={() => {
                setHoveredPlanId(null);
                onPlanHover(null);
              }}
              onClick={(e) => {
                e.stopPropagation();
                onPlanClick(plan);
              }}
            >
              {/* Soft glow behind reminder cut */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 14 : 9.5}
                fill={plan.color}
                opacity={isCompleted ? 0.1 : isHovered ? 0.35 : 0.2}
                filter="url(#vp-cloud-spill)"
              />
              {/* Sharp perpendicular timeline cut line */}
              <line
                x1={innerPt.x}
                y1={innerPt.y}
                x2={outerPt.x}
                y2={outerPt.y}
                stroke={plan.color}
                strokeWidth={isHovered ? 3.2 : 2.2}
                strokeLinecap="round"
                opacity={isCompleted ? 0.45 : 0.95}
              />
              {/* Pinhead diamond/dot */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 5.2 : 3.8}
                fill={plan.color}
                stroke="var(--bg-base)"
                strokeWidth="1.6"
                opacity={isCompleted ? 0.5 : 1}
              />
              {/* Compact label whisper */}
              {(totalDays <= 10 || isHovered) && (
                <text
                  x={labelPt.x}
                  y={labelPt.y + 3}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                  fontSize="8.6"
                  fontWeight="600"
                  opacity={isCompleted ? 0.45 : isHovered ? 1 : 0.82}
                  paintOrder="stroke"
                  stroke="var(--bg-base)"
                  strokeWidth="3"
                  strokeOpacity="0.78"
                  className="pointer-events-none"
                >
                  {shortLabel}
                </text>
              )}
            </g>
          );
        })}

        {/* Let the real photorealistic WebGL calm eye shine directly through at center! */}
        <text
          x={metrics.cx}
          y={metrics.cy + 3.5}
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="10.5"
          fontFamily="var(--font-mono)"
          fontWeight="600"
          opacity="0.7"
          className="pointer-events-none"
        >
          {totalDays}
          {language === "ar" ? "ي" : language === "tr" ? "g" : "d"}
        </text>

        {/* Soft Breathing Luminous NOW Spark blended into outer swirl */}
        <g className="pointer-events-none">
          <circle
            cx={nowPoint.x}
            cy={nowPoint.y}
            r={16}
            fill="var(--accent)"
            opacity="0.34"
            filter="url(#vp-cloud-spill)"
            style={{ mixBlendMode: isDark ? "screen" : "multiply" }}
          />
          <circle
            cx={nowPoint.x}
            cy={nowPoint.y}
            r={11}
            fill="var(--accent)"
            opacity="0.28"
            className="vp-pulse-beacon"
          />
          <circle
            cx={nowPoint.x}
            cy={nowPoint.y}
            r={5.2}
            fill="var(--accent)"
            filter="url(#vp-soft-ribbon)"
          />
          <circle cx={nowPoint.x} cy={nowPoint.y} r={2} fill="#ffffff" opacity="0.88" />
        </g>
      </svg>

      {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          title={t.actions.resetView}
          className="absolute bottom-[8.75rem] md:bottom-20 end-3 sm:end-5 z-20 inline-flex items-center gap-1.5 h-8 px-3 rounded-full vp-glass text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t.actions.resetView}</span>
        </button>
      )}
    </div>
  );
}
