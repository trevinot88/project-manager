"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { StagesBadges, ProgressBar } from "@/components/projects/StagesBadges";
import { formatCurrency, formatDate, formatDateTime, getProjectStatusLabel, getAuditActionLabel, getAuditEntityLabel, timeAgo } from "@/lib/utils";
import { ArrowLeft, Plus, Trash2, DollarSign, Clock, User, Calendar, FileText, History } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface ProjectDetail {
  id: string;
  name: string;
  status: string;
  budget: string | number;
  deadline: string | null;
  notes: string | null;
  client: { id: string; name: string; email?: string; company?: string };
  assignedTo: { id: string; name: string; email: string } | null;
  stages: {
    id: string;
    name: string;
    order: number;
    completed: boolean;
    completedAt?: string | null;
    completedById?: string | null;
    completedBy?: { id: string; name: string } | null;
  }[];
  payments: {
    id: string;
    amount: string | number;
    date: string;
    method: string | null;
    reference: string | null;
    notes: string | null;
    createdBy: { id: string; name: string } | null;
  }[];
  auditLogs: {
    id: string;
    action: string;
    entity: string;
    message: string | null;
    changes: Record<string, unknown> | null;
    createdAt: string;
    user: { id: string; name: string } | null;
  }[];
}

const TABS = ["Resumen", "Pagos", "Historial"] as const;
type Tab = (typeof TABS)[number];

const statusColors: Record<string, string> = {
  ACTIVE: "bg-blue-50 text-blue-700",
  COMPLETED: "bg-green-50 text-green-700",
  ON_HOLD: "bg-amber-50 text-amber-700",
  CANCELLED: "bg-red-50 text-red-700",
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("Resumen");
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ amount: "", date: new Date().toISOString().split("T")[0], method: "", reference: "", notes: "" });
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function fetchProject() {
    const res = await fetch(`/api/projects/${id}`);
    if (res.ok) setProject(await res.json());
    setLoading(false);
  }

  useEffect(() => { fetchProject(); }, [id]);

  async function handleStageToggle(stageId: string, completed: boolean) {
    await fetch(`/api/projects/${id}/stages`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stageId, completed }),
    });
    fetchProject();
  }

  async function handleAddPayment() {
    setPaymentError(null);
    setSubmitting(true);
    const res = await fetch(`/api/projects/${id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...paymentForm, amount: parseFloat(paymentForm.amount) }),
    });
    setSubmitting(false);
    if (res.ok) {
      setShowPaymentForm(false);
      setPaymentForm({ amount: "", date: new Date().toISOString().split("T")[0], method: "", reference: "", notes: "" });
      fetchProject();
    } else {
      const body = await res.json();
      setPaymentError(body.error ?? "Error al registrar pago");
    }
  }

  async function handleDeletePayment(paymentId: string) {
    await fetch(`/api/projects/${id}/payments?paymentId=${paymentId}`, { method: "DELETE" });
    fetchProject();
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="h-8 w-32 rounded-lg bg-[var(--card)] animate-pulse" />
        <div className="h-40 rounded-2xl bg-[var(--card)] animate-pulse" />
      </div>
    );
  }

  if (!project) return (
    <div className="text-center py-16 text-[var(--muted-foreground)]">Proyecto no encontrado</div>
  );

  const totalPaid = project.payments.reduce((s, p) => s + Number(p.amount), 0);
  const pending = Number(project.budget) - totalPaid;

  const inputClass = "w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all";

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Back */}
      <Link href="/dashboard/projects" className="inline-flex items-center gap-2 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Proyectos
      </Link>

      {/* Hero card */}
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-[var(--foreground)]">{project.name}</h1>
              <span className={cn("text-xs font-medium px-2.5 py-0.5 rounded-full", statusColors[project.status] ?? "bg-gray-50 text-gray-600")}>
                {getProjectStatusLabel(project.status)}
              </span>
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">{project.client.name}{project.client.company && ` · ${project.client.company}`}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-[var(--foreground)]">{formatCurrency(project.budget)}</p>
            <p className="text-xs text-[var(--muted-foreground)]">presupuesto</p>
          </div>
        </div>

        {/* Financials */}
        <div className="grid grid-cols-3 gap-4 mt-5 p-4 bg-[var(--secondary)]/50 rounded-xl">
          <div className="text-center">
            <p className="text-lg font-bold text-green-600">{formatCurrency(totalPaid)}</p>
            <p className="text-xs text-[var(--muted-foreground)]">Cobrado</p>
          </div>
          <div className="text-center border-x border-[var(--border)]">
            <p className={cn("text-lg font-bold", pending > 0 ? "text-amber-600" : "text-green-600")}>
              {formatCurrency(pending)}
            </p>
            <p className="text-xs text-[var(--muted-foreground)]">Pendiente</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-[var(--foreground)]">
              {Number(project.budget) > 0 ? Math.round((totalPaid / Number(project.budget)) * 100) : 0}%
            </p>
            <p className="text-xs text-[var(--muted-foreground)]">Cobrado</p>
          </div>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap gap-4 mt-4 text-sm text-[var(--muted-foreground)]">
          {project.assignedTo && (
            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>{project.assignedTo.name}</span>
            </div>
          )}
          {project.deadline && (
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatDate(project.deadline)}</span>
            </div>
          )}
          {project.notes && (
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span className="truncate max-w-[300px]">{project.notes}</span>
            </div>
          )}
        </div>

        {/* Progress */}
        {project.stages.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-[var(--muted-foreground)]">Progreso de etapas</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {project.stages.filter((s) => s.completed).length}/{project.stages.length} completadas
              </p>
            </div>
            <ProgressBar stages={project.stages} />
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[var(--border)]">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-px",
              tab === t
                ? "border-[var(--primary)] text-[var(--primary)]"
                : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "Resumen" && (
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6">
          <h2 className="text-sm font-semibold text-[var(--foreground)] mb-4">Etapas</h2>
          {project.stages.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">Este proyecto no tiene etapas configuradas.</p>
          ) : (
            <div className="space-y-2.5">
              {project.stages.map((stage) => (
                <div key={stage.id} className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-0">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleStageToggle(stage.id, !stage.completed)}
                      className={cn(
                        "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all",
                        stage.completed
                          ? "border-green-500 bg-green-500 text-white"
                          : "border-[var(--border)] hover:border-[var(--primary)]"
                      )}
                    >
                      {stage.completed && (
                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                    <span className={cn("text-sm", stage.completed && "line-through text-[var(--muted-foreground)]")}>
                      {stage.name}
                    </span>
                  </div>
                  {stage.completed && stage.completedBy && (
                    <p className="text-[11px] text-[var(--muted-foreground)]">
                      {stage.completedBy.name} · {formatDate(stage.completedAt!)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "Pagos" && (
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Registro de pagos</h2>
            {isAdmin && (
              <button
                onClick={() => setShowPaymentForm(!showPaymentForm)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white text-xs font-medium hover:opacity-90 transition-opacity"
              >
                <Plus className="w-3.5 h-3.5" />
                Registrar pago
              </button>
            )}
          </div>

          {showPaymentForm && isAdmin && (
            <div className="bg-[var(--secondary)]/50 rounded-xl border border-[var(--border)] p-4 mb-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[var(--muted-foreground)] mb-1 block">Monto *</label>
                  <input
                    type="number" step="0.01" min="0"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    placeholder="0.00" className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--muted-foreground)] mb-1 block">Fecha *</label>
                  <input
                    type="date"
                    value={paymentForm.date}
                    onChange={(e) => setPaymentForm({ ...paymentForm, date: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--muted-foreground)] mb-1 block">Método</label>
                  <input
                    value={paymentForm.method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                    placeholder="Transferencia, efectivo…" className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--muted-foreground)] mb-1 block">Referencia</label>
                  <input
                    value={paymentForm.reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                    placeholder="No. de transacción…" className={inputClass}
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-xs text-[var(--muted-foreground)] mb-1 block">Notas</label>
                  <input
                    value={paymentForm.notes}
                    onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                    placeholder="Observaciones…" className={inputClass}
                  />
                </div>
              </div>
              {paymentError && <p className="text-xs text-red-600">{paymentError}</p>}
              <div className="flex gap-2">
                <button
                  onClick={() => setShowPaymentForm(false)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs hover:bg-[var(--secondary)] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAddPayment}
                  disabled={submitting || !paymentForm.amount || !paymentForm.date}
                  className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  {submitting ? "Guardando…" : "Guardar pago"}
                </button>
              </div>
            </div>
          )}

          {project.payments.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)] text-center py-8">Sin pagos registrados</p>
          ) : (
            <div className="space-y-2">
              {project.payments.map((pay) => (
                <div key={pay.id} className="flex items-center justify-between py-3 border-b border-[var(--border)] last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-green-50 flex items-center justify-center">
                      <DollarSign className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[var(--foreground)]">{formatCurrency(pay.amount)}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {formatDate(pay.date)}
                        {pay.method && ` · ${pay.method}`}
                        {pay.reference && ` · Ref: ${pay.reference}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {pay.createdBy && (
                      <p className="text-xs text-[var(--muted-foreground)]">{pay.createdBy.name}</p>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => handleDeletePayment(pay.id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] hover:bg-red-50 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <div className="pt-3 flex justify-end">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Total: <span className="text-green-600">{formatCurrency(totalPaid)}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "Historial" && (
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6">
          <h2 className="text-sm font-semibold text-[var(--foreground)] mb-4">Historial de cambios</h2>
          {project.auditLogs.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)] text-center py-8">Sin actividad registrada</p>
          ) : (
            <div className="space-y-3">
              {project.auditLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-[var(--secondary)] flex items-center justify-center text-xs font-semibold text-[var(--secondary-foreground)] shrink-0 mt-0.5">
                    {log.user?.name?.charAt(0).toUpperCase() ?? "S"}
                  </div>
                  <div className="min-w-0 flex-1 pb-3 border-b border-[var(--border)] last:border-0">
                    <p className="text-xs text-[var(--foreground)]">
                      <span className="font-medium">{log.user?.name ?? "Sistema"}</span>{" "}
                      <span className="text-[var(--muted-foreground)]">
                        {getAuditActionLabel(log.action)} {getAuditEntityLabel(log.entity)}
                      </span>
                    </p>
                    {log.message && <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{log.message}</p>}
                    {log.changes && typeof log.changes === "object" && Object.keys(log.changes).length > 0 && (
                      <div className="mt-1.5 space-y-0.5">
                        {Object.entries(log.changes as Record<string, { from: unknown; to: unknown }>).map(([field, change]) => (
                          <p key={field} className="text-[11px] text-[var(--muted-foreground)] font-mono">
                            {field}: <span className="text-red-500">{String(change.from ?? "—")}</span> → <span className="text-green-600">{String(change.to ?? "—")}</span>
                          </p>
                        ))}
                      </div>
                    )}
                    <p className="text-[10px] text-[var(--muted-foreground)] mt-1">{formatDateTime(log.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
