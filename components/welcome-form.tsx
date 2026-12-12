"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { PROFILE_ROLES } from "@/lib/roles";

interface WelcomeProfile {
  name: string;
  role: string;
  onboarded: boolean;
}

export function WelcomeForm({
  profile,
  projectCount,
  hosted,
}: {
  profile: WelcomeProfile;
  projectCount: number;
  hosted: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState(profile.role);
  const [loadExample, setLoadExample] = useState(projectCount === 0);
  const [busy, setBusy] = useState<"enter" | "skip" | null>(null);
  const [error, setError] = useState("");
  const empty = projectCount === 0;

  async function saveProfile() {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), role: role.trim(), onboarded: true }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error ?? "Could not save your profile");
    }
  }

  async function enter(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy("enter");
    setError("");
    try {
      await saveProfile();
      if (loadExample && empty) {
        const seed = await fetch("/api/seed", { method: "POST" });
        if (!seed.ok && seed.status !== 409) {
          const data = await seed.json().catch(() => ({}));
          throw new Error(data.error ?? "Could not load the example workspace");
        }
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(null);
    }
  }

  async function skip() {
    if (busy) return;
    setBusy("skip");
    setError("");
    try {
      await saveProfile();
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px] items-start">
      <ol className="flex flex-col gap-6 rise-2" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {[
          {
            n: "01",
            title: "A project holds the work",
            body: "Client, brief, tasks, notes and the reason it exists. Create one from the box on Home, or open an example to see the shape.",
          },
          {
            n: "02",
            title: "Boards are your thinking desk",
            body: "Drop images, notes, headings, palettes and shot lists anywhere on a board. Resize and arrange freely — it saves as you go.",
          },
          {
            n: "03",
            title: "The studio reads what you attach",
            body: "One free Gemini key turns on five assistants. They only see the project or board you pick, and only when you press send.",
          },
        ].map((step) => (
          <li key={step.n} className="flex gap-4">
            <span
              className="serif shrink-0"
              style={{ fontSize: 22, color: "var(--accent)", width: 34, lineHeight: 1.2 }}
            >
              {step.n}
            </span>
            <div>
              <div className="text-[14.5px] mb-1" style={{ color: "var(--text)" }}>
                {step.title}
              </div>
              <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--muted)", maxWidth: 460 }}>
                {step.body}
              </p>
            </div>
          </li>
        ))}
        <li className="text-[11.5px] leading-relaxed" style={{ color: "var(--faint)", paddingLeft: 50 }}>
          {hosted
            ? "Everything is stored in your private workspace database and can be exported at any time. No account inside the app, no subscription."
            : "Everything is stored locally in plain files you can export at any time. No account, no subscription."}
        </li>
      </ol>

      <form onSubmit={enter} className="card card-pad rise-3 flex flex-col gap-4">
        <div>
          <div className="kicker mb-1">Your part</div>
          <h2 className="section-title" style={{ fontSize: 20 }}>
            {profile.onboarded ? "Your details" : "Who is making things?"}
          </h2>
          <p className="text-[12px] mt-1" style={{ color: "var(--muted)" }}>
            Used only for the greeting and your avatar. Change it later in Profile.
          </p>
        </div>

        <div>
          <label className="field-label" htmlFor="welcome-name">
            Name
          </label>
          <input
            id="welcome-name"
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Joy"
            maxLength={120}
            autoFocus
          />
        </div>

        <div>
          <label className="field-label" htmlFor="welcome-role">
            What you make <span style={{ color: "var(--faint)" }}>optional</span>
          </label>
          <input
            id="welcome-role"
            className="input"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            placeholder="e.g. Photographer"
            maxLength={80}
            list="welcome-roles"
          />
          <datalist id="welcome-roles">
            {PROFILE_ROLES.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </div>

        {empty && (
          <label className="flex items-start gap-2.5 text-[12px] leading-relaxed" style={{ color: "var(--text-soft)" }}>
            <input
              type="checkbox"
              checked={loadExample}
              onChange={(event) => setLoadExample(event.target.checked)}
              style={{ marginTop: 2 }}
            />
            <span>
              Start with the example workspace — three small projects with boards, tasks and a client. You can delete
              anything.
            </span>
          </label>
        )}

        <div className="flex flex-col gap-2 pt-1">
          <button className="btn btn-primary" type="submit" disabled={busy !== null}>
            {busy === "enter" ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
            {busy === "enter" ? "Setting things up…" : profile.onboarded ? "Save and open workspace" : "Enter the workspace"}
          </button>
          {!profile.onboarded && (
            <button className="btn" type="button" onClick={skip} disabled={busy !== null}>
              {busy === "skip" ? <Loader2 size={14} className="animate-spin" /> : null}
              Skip, just look around
            </button>
          )}
        </div>

        {error && (
          <p className="text-[12px]" style={{ color: "var(--danger)" }}>
            {error}
          </p>
        )}

        {profile.onboarded && (
          <Link
            href="/"
            className="text-[12px] link-underline inline-flex items-center gap-1"
            style={{ color: "var(--muted)" }}
          >
            <Check size={12} /> Back without changing anything
          </Link>
        )}
      </form>
    </div>
  );
}
