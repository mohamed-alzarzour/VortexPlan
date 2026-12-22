import { isPlanReminder, type ConflictDetail, type Plan } from "@/types/vortex";

/**
 * Checks whether a candidate [start, end] interval overlaps with any active scheduled plans.
 */
export function findConflicts(
  candidateStart: Date,
  candidateEnd: Date,
  existingPlans: Plan[],
  excludePlanId?: string
): ConflictDetail[] {
  const cStart = candidateStart.getTime();
  const cEnd = candidateEnd.getTime();
  if (Number.isNaN(cStart) || Number.isNaN(cEnd) || cEnd <= cStart) {
    return [];
  }

  const conflicts: ConflictDetail[] = [];

  for (const plan of existingPlans) {
    if (excludePlanId && plan.id === excludePlanId) continue;
    if (plan.status === "completed") continue;
    if (isPlanReminder(plan)) continue;
    if (!plan.startTime || !plan.endTime) continue;

    const pStart = new Date(plan.startTime).getTime();
    const pEnd = new Date(plan.endTime).getTime();
    if (Number.isNaN(pStart) || Number.isNaN(pEnd) || pEnd <= pStart) continue;

    const overlapStartMs = Math.max(cStart, pStart);
    const overlapEndMs = Math.min(cEnd, pEnd);

    if (overlapEndMs > overlapStartMs) {
      conflicts.push({
        plan,
        overlapStart: new Date(overlapStartMs),
        overlapEnd: new Date(overlapEndMs),
        overlapMinutes: Math.max(1, Math.round((overlapEndMs - overlapStartMs) / 60000)),
      });
    }
  }

  return conflicts.sort(
    (a, b) => a.overlapStart.getTime() - b.overlapStart.getTime()
  );
}

/**
 * Finds the earliest conflict-free slot of `durationMs` starting at or after `preferredStart`.
 */
export function findNextFreeSlot(
  durationMs: number,
  preferredStart: Date,
  existingPlans: Plan[],
  excludePlanId?: string
): { start: Date; end: Date } {
  const safeDuration = Math.max(15 * 60_000, durationMs);

  const intervals = existingPlans
    .filter(
      (p) =>
        (!excludePlanId || p.id !== excludePlanId) &&
        p.status !== "completed" &&
        !isPlanReminder(p) &&
        p.startTime &&
        p.endTime
    )
    .map((p) => ({
      start: new Date(p.startTime!).getTime(),
      end: new Date(p.endTime!).getTime(),
    }))
    .filter((i) => !Number.isNaN(i.start) && !Number.isNaN(i.end) && i.end > i.start)
    .sort((a, b) => a.start - b.start);

  // Merge overlapping busy intervals
  const merged: { start: number; end: number }[] = [];
  for (const interval of intervals) {
    if (merged.length === 0 || interval.start > merged[merged.length - 1].end) {
      merged.push({ ...interval });
    } else {
      merged[merged.length - 1].end = Math.max(
        merged[merged.length - 1].end,
        interval.end
      );
    }
  }

  let cursor = preferredStart.getTime();
  for (const block of merged) {
    if (block.end <= cursor) continue;
    if (cursor + safeDuration <= block.start) {
      return {
        start: new Date(cursor),
        end: new Date(cursor + safeDuration),
      };
    }
    cursor = Math.max(cursor, block.end);
  }

  return {
    start: new Date(cursor),
    end: new Date(cursor + safeDuration),
  };
}

export interface PlanLaneInfo {
  lane: number;
  laneCount: number;
  hasOverlap: boolean;
}

/**
 * Assigns parallel visual lanes for overlapping plans so multitask plans
 * split cleanly side-by-side on both 2D and 3D Vortex renderers.
 */
export function assignPlanLanes(plans: Plan[]): Map<string, PlanLaneInfo> {
  const result = new Map<string, PlanLaneInfo>();

  const scheduled = plans
    .filter((p) => !isPlanReminder(p) && p.startTime && p.endTime)
    .map((p) => ({
      id: p.id,
      start: new Date(p.startTime!).getTime(),
      end: new Date(p.endTime!).getTime(),
    }))
    .filter((p) => !Number.isNaN(p.start) && !Number.isNaN(p.end) && p.end > p.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  // Partition into connected overlap clusters
  const clusters: typeof scheduled[] = [];
  for (const item of scheduled) {
    const lastCluster = clusters[clusters.length - 1];
    if (!lastCluster) {
      clusters.push([item]);
      continue;
    }
    const clusterMaxEnd = Math.max(...lastCluster.map((c) => c.end));
    if (item.start < clusterMaxEnd) {
      lastCluster.push(item);
    } else {
      clusters.push([item]);
    }
  }

  for (const cluster of clusters) {
    const laneEnds: number[] = [];
    const assigned: { id: string; lane: number }[] = [];

    for (const item of cluster) {
      let chosenLane = -1;
      for (let i = 0; i < laneEnds.length; i++) {
        if (laneEnds[i] <= item.start) {
          chosenLane = i;
          break;
        }
      }
      if (chosenLane === -1) {
        chosenLane = laneEnds.length;
        laneEnds.push(item.end);
      } else {
        laneEnds[chosenLane] = item.end;
      }
      assigned.push({ id: item.id, lane: chosenLane });
    }

    const totalLanes = Math.max(1, laneEnds.length);
    for (const a of assigned) {
      result.set(a.id, {
        lane: a.lane,
        laneCount: totalLanes,
        hasOverlap: totalLanes > 1,
      });
    }
  }

  return result;
}

