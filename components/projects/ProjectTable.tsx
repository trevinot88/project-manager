"use client";

import { cn, formatCurrency, formatDate, getDaysUntilDeadline, getProjectStatusLabel } from "@/lib/utils";
import { StagesBadges, ProgressBar } from "./StagesBadges";
import { MoreHorizontal, Pencil, Trash2, Eye } from "lucide-react";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";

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

interface ProjectTableProps {
  projects: Project[];
  isAdmin: boolean;
  onEdit: (project: Project) => void;
  onDelete: (id: string) => void;
  onStageToggle: (projectId: string, stageId: string, completed: boolean) => void;
}

const statusColors: Record<string, string> = {
  ACTIVE: "bg-blue-50 text-blue-700 border-blue-100",
  COMPLETED: "bg-green-50 text-green-700 border-green-100",
  ON_HOLD: "bg-amber-50 text-amber-700 border-amber-100",
  CANCELLED: "bg-red-50 text-red-700 border-red-100",
};

function ActionMenu({ project, onEdit, onDelete }: {
  project: Project;
  onEdit: (p: Project) => void;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--secondary)] transition-colors"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-40 bg-[var(--card)] border border-[var(--border)] rounded-xl shadow-lg z-50 py-1 overflow-hidden">
          <Link
            href={`/dashboard/projects/${project.id}`}
            className="flex items-center gap-2 px-3 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors"
            onClick={() => setOpen(false)}
          >
            <Eye className="w-3.5 h-3.5" />
            Ver detalle
          </Link>
          <button
            onClick={() => { onEdit(project); setOpen(false); }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            Editar
          </button>
          <div className="h-px bg-[var(--border)] my-1" />
          <button
            onClick={() => { onDelete(project.id); setOpen(false); }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Eliminar
          </button>
        </div>
      )}
    </div>
  );
}

export function ProjectTable({ projects, isAdmin, onEdit, onDelete, onStageToggle }: ProjectTableProps) {
  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-[var(--muted-foreground)]">
        <p className="text-sm">No hay proyectos que mostrar</p>
        {isAdmin && <p className="text-xs mt-1">Crea tu primer proyecto con el botón de arriba</p>}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--card)]">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[var(--border)]">
            {["Cliente", "Proyecto", "Etapas", "Progreso", "Fecha final", "Presupuesto", "Cobrado", "Pendiente", "Estado", "Notas", ""].map(
              (col) => (
                <th
                  key={col}
                  className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] whitespace-nowrap"
                >
                  {col}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {projects.map((project, idx) => {
            const totalPaid = project.payments.reduce((s, p) => s + Number(p.amount), 0);
            const pending = Number(project.budget) - totalPaid;
            const days = getDaysUntilDeadline(project.deadline);
            const deadlineRed = days !== null && days <= 3 && project.status === "ACTIVE";

            return (
              <tr
                key={project.id}
                className={cn(
                  "border-b border-[var(--border)] last:border-0 hover:bg-[var(--muted)] transition-colors",
                  idx % 2 === 0 ? "" : "bg-[var(--secondary)]/30"
                )}
              >
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="font-medium text-[var(--foreground)]">{project.client.name}</span>
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/dashboard/projects/${project.id}`}
                    className="font-medium text-[var(--primary)] hover:underline whitespace-nowrap"
                  >
                    {project.name}
                  </Link>
                  {project.assignedTo && (
                    <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                      {project.assignedTo.name}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 min-w-[200px]">
                  <StagesBadges
                    stages={project.stages}
                    projectId={project.id}
                    canToggle={true}
                    onToggle={(stageId, completed) => onStageToggle(project.id, stageId, completed)}
                  />
                </td>
                <td className="px-4 py-3 min-w-[100px]">
                  <ProgressBar stages={project.stages} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {project.deadline ? (
                    <span className={cn("text-sm", deadlineRed && "text-red-600 font-medium")}>
                      {formatDate(project.deadline)}
                      {deadlineRed && days === 0 && " (¡Hoy!)"}
                      {deadlineRed && days && days > 0 && ` (${days}d)`}
                    </span>
                  ) : (
                    <span className="text-[var(--muted-foreground)]">—</span>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap font-medium">
                  {formatCurrency(project.budget)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-green-700 font-medium">
                  {formatCurrency(totalPaid)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className={cn("font-medium", pending > 0 ? "text-amber-600" : "text-green-600")}>
                    {formatCurrency(pending)}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span
                    className={cn(
                      "inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border",
                      statusColors[project.status] ?? "bg-gray-50 text-gray-600"
                    )}
                  >
                    {getProjectStatusLabel(project.status)}
                  </span>
                </td>
                <td className="px-4 py-3 max-w-[160px]">
                  {project.notes ? (
                    <p className="text-[11px] text-[var(--muted-foreground)] truncate" title={project.notes}>
                      {project.notes}
                    </p>
                  ) : (
                    <span className="text-[var(--muted-foreground)]">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {isAdmin && (
                    <ActionMenu project={project} onEdit={onEdit} onDelete={onDelete} />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
