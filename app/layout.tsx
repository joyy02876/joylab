import type { Metadata } from "next";
import "./globals.css";
import { getSetting } from "@/lib/data";
import { getProfile } from "@/lib/profile";
import { getAiConfig } from "@/lib/ai";
import { AppShell } from "@/components/app-shell";
import { REMOTE_DATABASE } from "@/db/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "JOY LAB — Creative Operating System",
  description: "A local-first workspace for thinking, making and reflecting on creative work.",
};

const themeScript = `(function(){try{var t=localStorage.getItem('joylab-theme');if(t==='light'){document.documentElement.classList.add('light')}}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const workspaceName = await getSetting("workspaceName", "JOY LAB Studio");
  const profile = await getProfile();
  const aiConfig = await getAiConfig();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppShell
          workspaceName={workspaceName}
          profile={profile}
          aiConfig={aiConfig}
          hosted={REMOTE_DATABASE}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
