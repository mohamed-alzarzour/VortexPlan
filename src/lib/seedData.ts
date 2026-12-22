import type { NoteItem, Plan, QuickLinkItem } from "@/types/vortex";

/**
 * Generates realistic starter plans relative to "now" so the Vortex immediately
 * demonstrates colored time arcs, multi-day rings, an intentional multitasking overlap,
 * and unscheduled To-Do inbox items on first launch.
 */
export function createSampleData(now = new Date()): {
  plans: Plan[];
  notes: NoteItem[];
  links: QuickLinkItem[];
} {
  const base = now.getTime();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;
  const iso = (ms: number) => new Date(ms).toISOString();

  // Round to nearest upcoming half-hour for crisp display
  const startBase = Math.ceil(base / (30 * 60 * 1000)) * (30 * 60 * 1000);

  const plans: Plan[] = [
    {
      id: "sample-1",
      title: "Deep Focus: Vortex Architecture",
      description: "Finish core timeline layout and refine spiral interactions.",
      startTime: iso(startBase + 0.5 * hour),
      endTime: iso(startBase + 3.0 * hour),
      color: "#FF4D2D",
      category: "focus",
      priority: "high",
      status: "in_progress",
      allowOverlap: false,
      completedAt: null,
      createdAt: iso(base - 2 * hour),
      updatedAt: iso(base - 2 * hour),
    },
    {
      id: "sample-2",
      title: "Gym & Mobility Session",
      description: "Strength circuit + 15 min stretching.",
      startTime: iso(startBase + 4.5 * hour),
      endTime: iso(startBase + 6.0 * hour),
      color: "#2DD4BF",
      category: "health",
      priority: "medium",
      status: "pending",
      allowOverlap: false,
      completedAt: null,
      createdAt: iso(base - 2 * hour),
      updatedAt: iso(base - 2 * hour),
    },
    {
      id: "sample-3",
      title: "Podcast Listening (Multitask)",
      description: "Listen to product design podcast during commute & warm-up.",
      startTime: iso(startBase + 4.5 * hour),
      endTime: iso(startBase + 5.75 * hour),
      color: "#f43f5e",
      category: "personal",
      priority: "low",
      status: "pending",
      allowOverlap: true,
      completedAt: null,
      createdAt: iso(base - 1 * hour),
      updatedAt: iso(base - 1 * hour),
    },
    {
      id: "sample-4",
      title: "Evening Study Sprint",
      description: "Review TypeScript & WebGL shader notes.",
      startTime: iso(startBase + 8.5 * hour),
      endTime: iso(startBase + 10.5 * hour),
      color: "#a855f7",
      category: "study",
      priority: "high",
      status: "pending",
      allowOverlap: false,
      completedAt: null,
      createdAt: iso(base - 1 * hour),
      updatedAt: iso(base - 1 * hour),
    },
    {
      id: "sample-5",
      title: "Team Sync & Planning",
      description: "Weekly milestone alignment and roadmap priorities.",
      startTime: iso(startBase + 1 * day + 1.5 * hour),
      endTime: iso(startBase + 1 * day + 3.0 * hour),
      color: "#E59A3D",
      category: "meeting",
      priority: "urgent",
      status: "pending",
      allowOverlap: false,
      completedAt: null,
      createdAt: iso(base - 1 * hour),
      updatedAt: iso(base - 1 * hour),
    },
    {
      id: "sample-6",
      title: "Client Prototype Review",
      description: "Walk through interactive 2D/3D spiral experience.",
      startTime: iso(startBase + 2 * day + 3 * hour),
      endTime: iso(startBase + 2 * day + 5.5 * hour),
      color: "#2F6BFF",
      category: "work",
      priority: "high",
      status: "pending",
      allowOverlap: false,
      completedAt: null,
      createdAt: iso(base - 1 * hour),
      updatedAt: iso(base - 1 * hour),
    },
    {
      id: "sample-7",
      title: "Recharge & Reading Break",
      description: "Offline reading hour away from screens.",
      startTime: iso(startBase + 3 * day + 6 * hour),
      endTime: iso(startBase + 3 * day + 8 * hour),
      color: "#eab308",
      category: "break",
      priority: "low",
      status: "pending",
      allowOverlap: false,
      completedAt: null,
      createdAt: iso(base - 1 * hour),
      updatedAt: iso(base - 1 * hour),
    },
    {
      id: "sample-8",
      title: "Weekly Review & Next Week Prep",
      description: "Reflect on completed goals and set next 7-day vortex.",
      startTime: iso(startBase + 5 * day + 2 * hour),
      endTime: iso(startBase + 5 * day + 4.5 * hour),
      color: "#14b8a6",
      category: "focus",
      priority: "medium",
      status: "pending",
      allowOverlap: false,
      completedAt: null,
      createdAt: iso(base - 1 * hour),
      updatedAt: iso(base - 1 * hour),
    },
    // Unscheduled To-Do Inbox items
    {
      id: "sample-todo-1",
      title: "Connect Neon Console DATABASE_URL",
      description: "Paste connection string into .env.local for cloud persistence.",
      startTime: null,
      endTime: null,
      color: "#2F6BFF",
      category: "work",
      priority: "high",
      status: "pending",
      allowOverlap: false,
      completedAt: null,
      createdAt: iso(base - 30 * 60 * 1000),
      updatedAt: iso(base - 30 * 60 * 1000),
    },
    {
      id: "sample-todo-2",
      title: "Plan weekend hike route",
      description: "Check weather and trail length.",
      startTime: null,
      endTime: null,
      color: "#2DD4BF",
      category: "personal",
      priority: "low",
      status: "pending",
      allowOverlap: false,
      completedAt: null,
      createdAt: iso(base - 20 * 60 * 1000),
      updatedAt: iso(base - 20 * 60 * 1000),
    },
  ];

  const notes: NoteItem[] = [
    {
      id: "note-1",
      content: "Outer ring = NOW. Inner center = Future. Click any empty space on the 2D vortex to schedule directly!",
      color: "#2F6BFF",
      pinned: true,
      createdAt: iso(base - 60 * 60 * 1000),
    },
    {
      id: "note-2",
      content: "Try creating a plan overlapping with another one to test smart Conflict Detection & Parallel Lanes.",
      color: "#a855f7",
      pinned: false,
      createdAt: iso(base - 40 * 60 * 1000),
    },
  ];

  const links: QuickLinkItem[] = [
    {
      id: "link-1",
      title: "Neon Console",
      url: "https://console.neon.tech",
      createdAt: iso(base - 50 * 60 * 1000),
    },
    {
      id: "link-2",
      title: "Next.js Docs",
      url: "https://nextjs.org/docs",
      createdAt: iso(base - 30 * 60 * 1000),
    },
  ];

  return { plans, notes, links };
}

