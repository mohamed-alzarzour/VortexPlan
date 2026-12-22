"use client";

import React, { useEffect, useSyncExternalStore } from "react";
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

const emptySubscribe = () => () => {};

export function VortexApp() {
  const { activeView, settings, bootstrap } = useVortexStore();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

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

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg-base)]">
      <HeaderNav />

      {/* Split-Screen Workspace: Renders immediately after OS splash — zero second startup screen */}
      <div className="flex-1 flex min-h-0">
        <main className="flex-1 min-w-0 transition-all duration-300">
          {isClient && activeView === "vortex" && <VortexView />}
          {isClient && activeView === "todo" && <TodoView />}
          {isClient && activeView === "calendar" && <CalendarView />}
          {isClient && activeView === "timeline" && <TimelineView />}
        </main>

        {isClient && <NotesLinksDrawer />}
      </div>

      {isClient && <AiPlannerPanel />}
      {isClient && <PlanModal />}
      {isClient && <SettingsModal />}
    </div>
  );
}
