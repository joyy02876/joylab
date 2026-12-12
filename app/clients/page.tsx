import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { listClients, listProjects } from "@/lib/data";
import { statusLabel } from "@/lib/constants";
import { ClientFormButton } from "@/components/client-form-button";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const clients = await listClients();
  const projects = await listProjects();

  return (
    <div className="page">
      <header className="flex flex-wrap items-start justify-between gap-5 mb-8 rise">
        <div>
          <div className="kicker mb-3">Relationships</div>
          <h1 className="display" style={{ fontSize: 42 }}>
            Clients
          </h1>
          <p className="body-copy mt-2">
            {clients.length} client{clients.length === 1 ? "" : "s"} · the people and studios behind the work.
          </p>
        </div>
        <ClientFormButton />
      </header>

      {clients.length === 0 ? (
        <div className="empty-state">
          <p className="serif text-[20px] mb-2" style={{ color: "var(--text)" }}>
            No clients yet
          </p>
          <p className="mb-5" style={{ color: "var(--muted)" }}>
            Add a client here, then link projects from the project details.
          </p>
          <ClientFormButton />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 rise-2">
          {clients.map((client) => {
            const linked = projects.filter((p) => p.clientId === client.id);
            return (
              <div key={client.id} className="card card-pad flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="serif text-[21px] leading-tight">{client.name}</h3>
                    {client.company && (
                      <div className="text-[11.5px] mt-0.5" style={{ color: "var(--faint)" }}>
                        {client.company}
                      </div>
                    )}
                  </div>
                  <ClientFormButton client={client} label="Edit" variant="default" small />
                </div>

                <div className="flex flex-col gap-1.5 text-[12px]" style={{ color: "var(--muted)" }}>
                  {client.email && (
                    <span className="inline-flex items-center gap-2">
                      <Mail size={11} style={{ color: "var(--faint)" }} /> {client.email}
                    </span>
                  )}
                  {client.phone && (
                    <span className="inline-flex items-center gap-2">
                      <Phone size={11} style={{ color: "var(--faint)" }} /> {client.phone}
                    </span>
                  )}
                  {!client.email && !client.phone && (
                    <span style={{ color: "var(--faint)" }}>No contact details</span>
                  )}
                </div>

                {client.notes && (
                  <p className="text-[12px] leading-relaxed line-clamp-3" style={{ color: "var(--faint)" }}>
                    {client.notes}
                  </p>
                )}

                <div className="mt-auto pt-3" style={{ borderTop: "1px solid var(--line)" }}>
                  <div className="kicker mb-2">Projects</div>
                  {linked.length === 0 ? (
                    <span className="text-[11.5px]" style={{ color: "var(--faint)" }}>
                      No projects linked yet.
                    </span>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {linked.map((project) => (
                        <Link
                          key={project.id}
                          href={`/projects/${project.id}`}
                          className="flex items-center justify-between gap-2 text-[12px] hover:text-[var(--accent)]"
                          style={{ color: "var(--text-soft)" }}
                        >
                          <span className="truncate">{project.title}</span>
                          <span className="inline-flex items-center gap-1.5 shrink-0 text-[10px]" style={{ color: "var(--faint)" }}>
                            <span className={`status-dot status-${project.status}`} />
                            {statusLabel(project.status)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
