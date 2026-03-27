"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatCurrency, formatDateTime, getAuditActionLabel, getAuditEntityLabel, timeAgo } from "@/lib/utils";
import { BudgetVsPaidChart, StatusPieChart, MonthlyPaymentsChart } from "@/components/dashboard/Charts";
import { FolderKanban, DollarSign, TrendingUp, Clock, AlertTriangle, Activity } from "lucide-react";
import Link from "next/link";

interface KPIs {
  totalProjects: number;
  activeProjects: number;
  totalBudget: number;
  totalPaid: number;
  totalPending: number;
  expiringSoon: number;
}

interface DashboardData {
  kpis: KPIs;
  charts: {
    monthlyPayments: { month: string; amount: number }[];
    projectChart: { name: string; budget: number; paid: number }[];
    statusChart: { name: string; value: number; color: string }[];
  };
  recentActivity: {
    id: string;
    action: string;
    entity: string;
    message: string | null;
    createdAt: string;
    user: { id: string; name: string } | null;
  }[];
}

function KPICard({
  label,
  value,
  sub,
  icon: Icon,
  color,
  href,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  color: string;
  href?: string;
}) {
  const card = (
    <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-5 flex items-start gap-3 hover:shadow-md transition-shadow overflow-hidden">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-[var(--muted-foreground)] leading-tight">{label}</p>
        <p className="text-xl font-bold text-[var(--foreground)] mt-0.5 truncate">{value}</p>
        {sub && <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  );

  if (href) return <Link href={href}>{card}</Link>;
  return card;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "loading") return;
    if (session?.user?.role !== "ADMIN") {
      router.replace("/dashboard/oficina");
      return;
    }
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [session, status, router]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-[var(--card)] border border-[var(--border)] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return (
    <div className="flex items-center justify-center h-64 text-[var(--muted-foreground)]">
      Error cargando estadísticas
    </div>
  );

  const { kpis, charts, recentActivity } = data;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Page title */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Dashboard</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Resumen general de tus proyectos</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KPICard
          label="Proyectos activos"
          value={String(kpis.activeProjects)}
          sub={`de ${kpis.totalProjects} total`}
          icon={FolderKanban}
          color="bg-blue-50 text-blue-600"
          href="/dashboard/projects"
        />
        <KPICard
          label="Presupuesto total"
          value={formatCurrency(kpis.totalBudget, false)}
          sub="proyectos activos"
          icon={DollarSign}
          color="bg-violet-50 text-violet-600"
        />
        <KPICard
          label="Total cobrado"
          value={formatCurrency(kpis.totalPaid, false)}
          sub={`${kpis.totalBudget > 0 ? Math.round((kpis.totalPaid / kpis.totalBudget) * 100) : 0}% del presupuesto`}
          icon={TrendingUp}
          color="bg-green-50 text-green-600"
        />
        <KPICard
          label="Por cobrar"
          value={formatCurrency(kpis.totalPending, false)}
          sub="pendiente total"
          icon={Clock}
          color="bg-amber-50 text-amber-600"
          href="/dashboard/payments"
        />
        <KPICard
          label="Vencen pronto"
          value={String(kpis.expiringSoon)}
          sub="próximos 7 días"
          icon={AlertTriangle}
          color={kpis.expiringSoon > 0 ? "bg-red-50 text-red-600" : "bg-gray-50 text-gray-400"}
          href="/dashboard/projects"
        />
        <KPICard
          label="Actividad reciente"
          value={String(recentActivity.length)}
          sub="últimas acciones"
          icon={Activity}
          color="bg-sky-50 text-sky-600"
          href="/dashboard/audit"
        />
      </div>

      {/* Charts + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Budget vs Paid */}
        <div className="lg:col-span-2 bg-[var(--card)] rounded-2xl border border-[var(--border)] p-5">
          <h2 className="text-sm font-semibold text-[var(--foreground)] mb-4">Presupuesto vs Cobrado por proyecto</h2>
          {charts.projectChart.length > 0 ? (
            <BudgetVsPaidChart data={charts.projectChart} />
          ) : (
            <div className="h-48 flex items-center justify-center text-sm text-[var(--muted-foreground)]">
              Sin proyectos activos
            </div>
          )}
          <div className="flex items-center gap-6 mt-3 justify-end">
            <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <div className="w-3 h-3 rounded-sm bg-[#93c5fd]" />
              Presupuesto
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <div className="w-3 h-3 rounded-sm bg-[#2563eb]" />
              Cobrado
            </div>
          </div>
        </div>

        {/* Status Pie */}
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-5">
          <h2 className="text-sm font-semibold text-[var(--foreground)] mb-4">Estado de proyectos</h2>
          {charts.statusChart.length > 0 ? (
            <>
              <StatusPieChart data={charts.statusChart} />
              <div className="flex flex-col gap-2 mt-3">
                {charts.statusChart.map((s) => (
                  <div key={s.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                      {s.name}
                    </div>
                    <span className="text-xs font-medium text-[var(--foreground)]">{s.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-sm text-[var(--muted-foreground)]">
              Sin datos
            </div>
          )}
        </div>
      </div>

      {/* Monthly payments + Activity feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly */}
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-5">
          <h2 className="text-sm font-semibold text-[var(--foreground)] mb-4">Cobros por mes</h2>
          {charts.monthlyPayments.length > 0 ? (
            <MonthlyPaymentsChart data={charts.monthlyPayments} />
          ) : (
            <div className="h-36 flex items-center justify-center text-sm text-[var(--muted-foreground)]">
              Sin pagos registrados
            </div>
          )}
        </div>

        {/* Activity feed */}
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Actividad reciente</h2>
            <Link href="/dashboard/audit" className="text-xs text-[var(--primary)] hover:underline">
              Ver todo
            </Link>
          </div>
          <div className="space-y-3">
            {recentActivity.length === 0 && (
              <p className="text-sm text-[var(--muted-foreground)] text-center py-8">Sin actividad reciente</p>
            )}
            {recentActivity.map((log) => (
              <div key={log.id} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-[var(--secondary)] flex items-center justify-center text-xs font-semibold text-[var(--secondary-foreground)] shrink-0">
                  {log.user?.name?.charAt(0).toUpperCase() ?? "?"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[var(--foreground)] leading-relaxed">
                    <span className="font-medium">{log.user?.name ?? "Sistema"}</span>{" "}
                    <span className="text-[var(--muted-foreground)]">
                      {getAuditActionLabel(log.action)} {getAuditEntityLabel(log.entity)}
                    </span>
                    {log.message && (
                      <span className="text-[var(--muted-foreground)]"> — {log.message}</span>
                    )}
                  </p>
                  <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">
                    {timeAgo(log.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
