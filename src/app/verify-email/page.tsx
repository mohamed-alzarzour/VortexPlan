import { Suspense } from "react";
import { VerifyEmailView } from "@/components/auth/VerifyEmailView";

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-base)]">
          <div className="w-8 h-8 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
        </div>
      }
    >
      <VerifyEmailView />
    </Suspense>
  );
}
