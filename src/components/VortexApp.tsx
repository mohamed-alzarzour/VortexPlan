"use client";

import React, { useEffect } from "react";
import { useVortexStore } from "@/store/vortexStore";
import { getDirection } from "@/lib/i18n";
import { HeaderNav } from "./layout/HeaderNav";
import { VortexView } from "./vortex/VortexView";
import { TodoView } from "./views/TodoView";
import { CalendarView } from "./views/CalendarView";
import { TimelineView } from "./views/TimelineView";
import { PlanModal } from "./modals/PlanModal";
import { SettingsModal } from "./modals/SettingsModal";
import { NotesLinksDrawer } from "./panels/NotesLinksDrawer";
import { AiPlannerPanel } from "./panels/AiPlannerPanel";

export function VortexApp() {
  const { hydrated, activeView, settings, bootstrap } = useVortexStore();

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    const html = document.documentElement;
    html.dir = getDirection(settings.language);
    html.lang = settings.language;
    html.setAttribute("data-theme", settings.theme);
    html.setAttribute("data-palette", settings.palette);
  }, [settings.language, settings.theme, settings.palette]);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
          <span className="text-xs font-mono tracking-widest uppercase text-[var(--text-muted)]">
            VortexPlan
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <HeaderNav />

      {/* Split-Screen Workspace: Main view shifts smoothly left when Notes & Links docks on the right */}
      <div className="flex-1 flex min-h-0">
        <main className="flex-1 min-w-0 transition-all duration-300">
          {activeView === "vortex" && <VortexView />}
          {activeView === "todo" && <TodoView />}
          {activeView === "calendar" && <CalendarView />}
          {activeView === "timeline" && <TimelineView />}
        </main>

        <NotesLinksDrawer />
      </div>

      <AiPlannerPanel />
      <PlanModal />
      <SettingsModal />
    </div>
  );
}
