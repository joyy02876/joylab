import Link from "next/link";
import { Download, ShieldCheck, Sparkles } from "lucide-react";
import { getSetting, getWorkspaceStats } from "@/lib/data";
import { getProfile } from "@/lib/profile";
import { ProfileForm } from "@/components/profile-form";

export const dynamic = "force-dynamic";

export const metadata = { title: "Profile — JOY LAB" };

export default async function ProfilePage() {
  const profile = await getProfile();
  const stats = await getWorkspaceStats();
  const workspaceName = await getSetting("workspaceName", "JOY LAB Studio");

  return (
    <div className="page" style={{ maxWidth: 900 }}>
      <header className="mb-9 rise">
        <div className="kicker mb-3">Profile</div>
        <div className="flex items-center gap-4">
          <span className="avatar avatar-lg">{profile.initials || "JL"}</span>
          <div>
            <h1 className="display" style={{ fontSize: 38 }}>
              {profile.name || "Make this workspace yours"}
            </h1>
            <p className="text-[12.5px] mt-1" style={{ color: "var(--muted)" }}>
              {profile.role || "Add your name and what you make."} · {workspaceName}
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px] items-start rise-2">
        <section className="card card-pad">
          <h2 className="section-title mb-1">Your details</h2>
          <p className="text-[12.5px] mb-5" style={{ color: "var(--muted)" }}>
            Local to this workspace. No account, no email, nothing leaves the machine.
          </p>
          <ProfileForm initialName={profile.name} initialRole={profile.role} />
          <hr className="hairline my-5" />
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/welcome" className="btn btn-sm">
              Take the tour
            </Link>
            <Link href="/settings" className="btn btn-sm">
              Settings
            </Link>
            <a className="btn btn-sm" href="/api/export">
              <Download size={12} /> Export everything
            </a>
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <section className="card card-pad">
            <div className="kicker mb-3">At a glance</div>
            <div className="grid grid-cols-2 gap-4">
              {[
                [stats.projects, "Projects"],
                [stats.boards, "Boards"],
                [stats.elements, "Elements"],
                [stats.clients, "Clients"],
              ].map(([value, label]) => (
                <div key={String(label)}>
                  <div className="stat-number" style={{ fontSize: 24 }}>
                    {value}
                  </div>
                  <div className="kicker mt-1">{label}</div>
                </div>
              ))}
            </div>
            <hr className="hairline my-4" />
            <Link href="/ai" className="btn btn-sm w-full justify-center">
              <Sparkles size={12} /> Open AI Studio
            </Link>
          </section>

          <section className="panel p-4 text-[11.5px] leading-relaxed" style={{ color: "var(--muted)" }}>
            <ShieldCheck size={13} style={{ color: "var(--success)", marginBottom: 6 }} />
            <p>
              Signed in as nobody. This is a single local workspace on this machine — the profile is a label, not an
              account.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
