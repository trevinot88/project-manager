"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { ProjectTable } from "@/components/projects/ProjectTable";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { Plus, Search, Filter, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Project {
  id: string;
  name: string;
  status: string;
  budget: string | number;
  deadline: string | null;
  notes: string | null;
  client: { id: string; name: string };
  assignedTo: { id: string; name: string; email: string } | null;
  stages: {
    id: string;
    name: string;
    order: number;
    completed: boolean;
    completedAt?: string | null;
    completedById?: string | null;
  }[];
  payments: { amount: string | number }[];
}

const STATUS_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "ACTIVE", label: "Activos" },
  { value: "COMPLETED", label: "Completados" },
  { value: "ON_HOLD", label: "En pausa" },
  { value: "CANCELLED", label: "Cancelados" },
];

export default function ProjectsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (search) params.set("search", search);
    const res = await fetch(`/api/projects?${params}`);
    if (res.ok) setProjects(await res.json());
    setLoading(false);
  }, [status, search]);

  useEffect(() => {
    const timer = setTimeout(fetchProjects, 300);
    return () => clearTimeout(timer);
  }, [fetchProjects]);

  async function handleStageToggle(projectId: string, stageId: string, completed: boolean) {
    // Optimistic update
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              stages: p.stages.map((s) =>
                s.id === stageId ? { ...s, completed, completedAt: completed ? new Date().toISOString() : null } : s
              ),
            }
          : p
      )
    );

    const res = await fetch(`/api/projects/${projectId}/stages`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stageId, completed }),
    });

    if (!res.ok) fetchProjects(); // revert on error
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setDeleteConfirm(null);
    }
  }

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Proyectos</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
            {loading ? "…" : `${projects.length} proyecto${projects.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => { setEditProject(null); setShowForm(true); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Nuevo proyecto
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted-foreground)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar proyecto o cliente…"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Status tabs */}
        <div className="flex items-center gap-1 bg-[var(--card)] border border-[var(--border)] rounded-xl p-1">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setStatus(opt.value)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                status === opt.value
                  ? "bg-[var(--primary)] text-white"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8">
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-10 rounded-lg bg-[var(--secondary)] animate-pulse" />
            ))}
          </div>
        </div>
      ) : (
        <ProjectTable
          projects={projects}
          isAdmin={isAdmin}
          onEdit={(p) => { setEditProject(p); setShowForm(true); }}
          onDelete={(id) => setDeleteConfirm(id)}
          onStageToggle={handleStageToggle}
        />
      )}

      {/* Form modal */}
      {showForm && (
        <ProjectForm
          defaultValues={
            editProject
              ? {
                  id: editProject.id,
                  name: editProject.name,
                  clientId: editProject.client.id,
                  assignedToId: editProject.assignedTo?.id ?? "",
                  budget: Number(editProject.budget),
                  deadline: editProject.deadline
                    ? new Date(editProject.deadline).toISOString().split("T")[0]
                    : "",
                  status: editProject.status as "ACTIVE" | "COMPLETED" | "ON_HOLD" | "CANCELLED",
                  notes: editProject.notes ?? "",
                }
              : undefined
          }
          onSuccess={() => { setShowForm(false); setEditProject(null); fetchProjects(); }}
          onCancel={() => { setShowForm(false); setEditProject(null); }}
        />
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] shadow-2xl p-6 w-full max-w-sm">
            <h3 className="font-semibold text-[var(--foreground)]">Eliminar proyecto</h3>
            <p className="text-sm text-[var(--muted-foreground)] mt-2">
              Esta acción es irreversible. Se eliminarán también las etapas y pagos asociados.
            </p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--secondary)] transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
