import { Suspense } from "react";
import { VortexApp } from "@/components/VortexApp";

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[var(--bg-base)]" />}>
      <VortexApp />
    </Suspense>
  );
}
