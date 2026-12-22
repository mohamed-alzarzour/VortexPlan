import { Suspense } from "react";
import { ProfileView } from "@/components/profile/ProfileView";

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-base)]">
          <div className="w-8 h-8 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
        </div>
      }
    >
      <ProfileView />
    </Suspense>
  );
}
