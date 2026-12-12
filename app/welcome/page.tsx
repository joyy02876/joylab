import { getWorkspaceStats } from "@/lib/data";
import { REMOTE_DATABASE } from "@/db/client";
import { getProfile } from "@/lib/profile";
import { WelcomeForm } from "@/components/welcome-form";

export const dynamic = "force-dynamic";

export const metadata = { title: "Welcome — JOY LAB" };

export default async function WelcomePage() {
  const profile = await getProfile();
  const stats = await getWorkspaceStats();

  return (
    <div className="page" style={{ maxWidth: 1000 }}>
      <header className="mb-10 rise">
        <div className="kicker mb-3">{profile.onboarded ? "Orientation" : "Welcome"}</div>
        <h1 className="display" style={{ fontSize: 46, maxWidth: 720 }}>
          A quiet place for loud ideas.
        </h1>
        <p className="body-copy mt-3" style={{ maxWidth: 600 }}>
          JOY LAB keeps your projects, visual boards and client work in one local workspace — with a studio that helps you
          think when you want it. Three ideas and you are oriented.
        </p>
        {!profile.onboarded && (
          <p className="text-[12px] mt-3" style={{ color: "var(--faint)" }}>
            Just looking? Use “Skip, just look around” below — nothing is locked.
          </p>
        )}
      </header>

      <WelcomeForm hosted={REMOTE_DATABASE} profile={profile} projectCount={stats.projects} />
    </div>
  );
}
