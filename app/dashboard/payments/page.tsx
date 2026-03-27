"use client";

import { useEffect, useState, useCallback } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DollarSign, TrendingUp, Search } from "lucide-react";
import Link from "next/link";

interface Payment {
  id: string;
  amount: string | number;
  date: string;
  method: string | null;
  reference: string | null;
  notes: string | null;
  project: {
    id: string;
    name: string;
    client: { id: string; name: string };
  };
  createdBy: { id: string; name: string } | null;
}

interface ClientOption {
  id: string;
  name: string;
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalAmount, setTotalAmount] = useState(0);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [clientId, setClientId] = useState("");

  useEffect(() => {
    fetch("/api/clients").then((r) => r.json()).then((data) => setClients(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (clientId) params.set("clientId", clientId);
    const res = await fetch(`/api/payments?${params}`);
    if (res.ok) {
      const data = await res.json();
      setPayments(data.payments);
      setTotalAmount(data.totalAmount);
    }
    setLoading(false);
  }, [from, to, clientId]);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  const inputClass = "px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all";

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Pagos</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-0.5">{payments.length} pago{payments.length !== 1 ? "s" : ""}</p>
        </div>
        {/* Total */}
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] px-5 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-green-50 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-green-600" />
          </div>
          <div>
            <p className="text-xs text-[var(--muted-foreground)]">Total cobrado</p>
            <p className="text-lg font-bold text-green-600">{formatCurrency(totalAmount)}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          className={inputClass}
        >
          <option value="">Todos los clientes</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
          <span>Desde</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
        </div>
        <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
          <span>Hasta</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
        </div>
        {(from || to || clientId) && (
          <button
            onClick={() => { setFrom(""); setTo(""); setClientId(""); }}
            className="text-xs text-[var(--primary)] hover:underline"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-10 rounded-lg bg-[var(--secondary)] animate-pulse" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="text-center py-16 text-[var(--muted-foreground)]">
          <p className="text-sm">Sin pagos en el período seleccionado</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--card)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)]">
                {["Fecha", "Cliente", "Proyecto", "Monto", "Método", "Referencia", "Registrado por", "Notas"].map((col) => (
                  <th key={col} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payments.map((pay, idx) => (
                <tr
                  key={pay.id}
                  className={`border-b border-[var(--border)] last:border-0 hover:bg-[var(--muted)] transition-colors ${idx % 2 !== 0 ? "bg-[var(--secondary)]/30" : ""}`}
                >
                  <td className="px-4 py-3 whitespace-nowrap text-[var(--muted-foreground)]">
                    {formatDate(pay.date)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-medium text-[var(--foreground)]">
                    {pay.project.client.name}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link href={`/dashboard/projects/${pay.project.id}`} className="text-[var(--primary)] hover:underline">
                      {pay.project.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-semibold text-green-600">{formatCurrency(pay.amount)}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[var(--muted-foreground)]">
                    {pay.method ?? "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[var(--muted-foreground)]">
                    {pay.reference ?? "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[var(--muted-foreground)]">
                    {pay.createdBy?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3 max-w-[160px]">
                    {pay.notes ? (
                      <p className="text-[11px] text-[var(--muted-foreground)] truncate" title={pay.notes}>{pay.notes}</p>
                    ) : (
                      <span className="text-[var(--muted-foreground)]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border)] bg-[var(--secondary)]/50">
                <td colSpan={3} className="px-4 py-3 text-sm font-semibold text-[var(--foreground)]">Total</td>
                <td className="px-4 py-3 font-bold text-green-600">{formatCurrency(totalAmount)}</td>
                <td colSpan={4} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
