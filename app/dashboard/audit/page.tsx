"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { formatDateTime, getAuditActionLabel, getAuditEntityLabel } from "@/lib/utils";
import { ChevronDown, ChevronRight, Lock } from "lucide-react";

interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  message: string | null;
  changes: Record<string, { from: unknown; to: unknown }> | null;
  createdAt: string;
  user: { id: string; name: string; email: string };
  project: { id: string; name: string } | null;
}

interface FilterUser {
  id: string;
  name: string;
  email: string;
}

const ACTIONS = ["CREATED", "UPDATED", "DELETED", "STAGE_COMPLETED", "STAGE_REOPENED", "PAYMENT_ADDED", "PAYMENT_DELETED"];
const ENTITIES = ["PROJECT", "CLIENT", "PAYMENT", "STAGE", "USER"];

export default function AuditPage() {
  const { data: session, status } = useSession();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<FilterUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [filterUser, setFilterUser] = useState("");
  const [filterAction, setFilterAction] = useState("");
  const [filterEntity, setFilterEntity] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const isAdmin = session?.user?.role === "ADMIN";

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterUser) params.set("userId", filterUser);
    if (filterAction) params.set("action", filterAction);
    if (filterEntity) params.set("entity", filterEntity);
    if (filterFrom) params.set("from", filterFrom);
    if (filterTo) params.set("to", filterTo);
    params.set("page", String(page));
    const res = await fetch(`/api/audit?${params}`);
    if (res.ok) {
      const data = await res.json();
      setLogs(data.logs);
      setTotal(data.total);
      setPages(data.pages);
    }
    setLoading(false);
  }, [filterUser, filterAction, filterEntity, filterFrom, filterTo, page]);

  useEffect(() => { if (isAdmin) fetchLogs(); }, [fetchLogs, isAdmin]);

  useEffect(() => {
    if (isAdmin) fetch("/api/users").then((r) => r.json()).then((d) => setUsers(d.users ?? [])).catch(() => {});
  }, [isAdmin]);

  if (status === "loading") return null;

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center">
          <Lock className="w-7 h-7 text-red-500" />
        </div>
        <p className="text-lg font-semibold text-[var(--foreground)]">Acceso restringido</p>
        <p className="text-sm text-[var(--muted-foreground)] max-w-xs">Solo los administradores pueden ver el historial de auditoría.</p>
      </div>
    );
  }

  const selectClass = "px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all";
  const inputClass = `${selectClass} placeholder:text-[var(--muted-foreground)]`;

  const actionBadge = (action: string) => {
    const map: Record<string, string> = {
      CREATED: "bg-green-100 text-green-700",
      UPDATED: "bg-blue-100 text-blue-700",
      DELETED: "bg-red-100 text-red-700",
      STAGE_COMPLETED: "bg-green-100 text-green-700",
      STAGE_REOPENED: "bg-amber-100 text-amber-700",
      PAYMENT_ADDED: "bg-emerald-100 text-emerald-700",
      PAYMENT_DELETED: "bg-rose-100 text-rose-700",
    };
    return map[action] ?? "bg-gray-100 text-gray-600";
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Historial de cambios</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-0.5">{total} registro{total !== 1 ? "s" : ""} encontrado{total !== 1 ? "s" : ""}</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select value={filterUser} onChange={(e) => { setFilterUser(e.target.value); setPage(1); }} className={selectClass}>
          <option value="">Todos los usuarios</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
        <select value={filterAction} onChange={(e) => { setFilterAction(e.target.value); setPage(1); }} className={selectClass}>
          <option value="">Todas las acciones</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{getAuditActionLabel(a)}</option>)}
        </select>
        <select value={filterEntity} onChange={(e) => { setFilterEntity(e.target.value); setPage(1); }} className={selectClass}>
          <option value="">Todas las entidades</option>
          {ENTITIES.map((e) => <option key={e} value={e}>{getAuditEntityLabel(e)}</option>)}
        </select>
        <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
          <span>Desde</span>
          <input type="date" value={filterFrom} onChange={(e) => { setFilterFrom(e.target.value); setPage(1); }} className={inputClass} />
        </div>
        <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
          <span>Hasta</span>
          <input type="date" value={filterTo} onChange={(e) => { setFilterTo(e.target.value); setPage(1); }} className={inputClass} />
        </div>
        {(filterUser || filterAction || filterEntity || filterFrom || filterTo) && (
          <button onClick={() => { setFilterUser(""); setFilterAction(""); setFilterEntity(""); setFilterFrom(""); setFilterTo(""); setPage(1); }} className="text-xs text-[var(--primary)] hover:underline self-center">
            Limpiar
          </button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 space-y-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-10 rounded-lg bg-[var(--secondary)] animate-pulse" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-16 text-[var(--muted-foreground)] text-sm">Sin registros</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--card)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)]">
                {["Fecha y hora", "Usuario", "Acción", "Entidad", "Proyecto", "Detalle", ""].map((col, i) => (
                  <th key={i} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((log, idx) => {
                const isExpanded = expandedId === log.id;
                const hasChanges = log.changes && Object.keys(log.changes).length > 0;
                return (
                  <>
                    <tr
                      key={log.id}
                      className={`border-b border-[var(--border)] last:border-0 hover:bg-[var(--muted)] transition-colors ${idx % 2 !== 0 ? "bg-[var(--secondary)]/30" : ""}`}
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-[var(--muted-foreground)] text-xs">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-[var(--foreground)]">{log.user.name}</p>
                        <p className="text-[11px] text-[var(--muted-foreground)]">{log.user.email}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${actionBadge(log.action)}`}>
                          {getAuditActionLabel(log.action)}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[var(--muted-foreground)] text-xs">
                        {getAuditEntityLabel(log.entity)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {log.project ? (
                          <a href={`/dashboard/projects/${log.project.id}`} className="text-[var(--primary)] hover:underline text-xs">{log.project.name}</a>
                        ) : <span className="text-[var(--muted-foreground)]">—</span>}
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        {log.message ? (
                          <p className="text-xs text-[var(--muted-foreground)] truncate" title={log.message}>{log.message}</p>
                        ) : <span className="text-[var(--muted-foreground)]">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        {hasChanges && (
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : log.id)}
                            className="p-1 rounded-lg hover:bg-[var(--muted)] transition-colors text-[var(--muted-foreground)]"
                          >
                            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </button>
                        )}
                      </td>
                    </tr>
                    {isExpanded && hasChanges && (
                      <tr key={`${log.id}-exp`} className="bg-[var(--secondary)]/50">
                        <td colSpan={7} className="px-6 py-3">
                          <div className="text-xs space-y-1">
                            {Object.entries(log.changes!).map(([field, { from, to }]) => (
                              <div key={field} className="flex items-start gap-2">
                                <span className="font-medium text-[var(--foreground)] w-28 flex-shrink-0">{field}</span>
                                <span className="text-red-500 line-through">{String(from ?? "—")}</span>
                                <span className="text-[var(--muted-foreground)]">→</span>
                                <span className="text-green-600">{String(to ?? "—")}</span>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between text-sm text-[var(--muted-foreground)]">
          <span>Página {page} de {pages}</span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] disabled:opacity-40 hover:bg-[var(--muted)] transition-colors"
            >
              Anterior
            </button>
            <button
              disabled={page >= pages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] disabled:opacity-40 hover:bg-[var(--muted)] transition-colors"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
