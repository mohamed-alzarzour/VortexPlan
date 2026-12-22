import { Suspense } from "react";
import { LandingPage } from "@/components/landing/LandingPage";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-base)]">
          <div className="w-8 h-8 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
        </div>
      }
    >
      <LandingPage />
    </Suspense>
  );
}
