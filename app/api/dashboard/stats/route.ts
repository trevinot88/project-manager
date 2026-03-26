import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [totalProjects, activeProjects, completedProjects, onHoldProjects] = await Promise.all([
    prisma.project.count(),
    prisma.project.count({ where: { status: "ACTIVE" } }),
    prisma.project.count({ where: { status: "COMPLETED" } }),
    prisma.project.count({ where: { status: "ON_HOLD" } }),
  ]);

  const projectsWithFinancials = await prisma.project.findMany({
    select: {
      id: true,
      name: true,
      budget: true,
      status: true,
      deadline: true,
      payments: { select: { amount: true } },
    },
  });

  let totalBudget = 0;
  let totalPaid = 0;

  for (const p of projectsWithFinancials) {
    totalBudget += Number(p.budget);
    totalPaid += p.payments.reduce((sum: number, pay: { amount: unknown }) => sum + Number(pay.amount), 0);
  }

  const totalPending = totalBudget - totalPaid;

  // Projects expiring in 7 days
  const today = new Date();
  const in7Days = new Date(today);
  in7Days.setDate(in7Days.getDate() + 7);

  type ProjectFin = (typeof projectsWithFinancials)[number];
  const expiringSoon = projectsWithFinancials.filter((p: ProjectFin) => {
    if (!p.deadline || p.status !== "ACTIVE") return false;
    const dl = new Date(p.deadline);
    return dl >= today && dl <= in7Days;
  }).length;

  // Monthly payments for chart (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);

  const payments = await prisma.payment.findMany({
    where: { date: { gte: sixMonthsAgo } },
    select: { amount: true, date: true },
  });

  const monthlyMap: Record<string, number> = {};
  for (const pay of payments) {
    const key = pay.date.toISOString().slice(0, 7); // YYYY-MM
    monthlyMap[key] = (monthlyMap[key] ?? 0) + Number(pay.amount);
  }

  const monthlyPayments = Object.entries(monthlyMap)
    .map(([month, amount]) => ({ month, amount }))
    .sort((a, b) => a.month.localeCompare(b.month));

  // Budget vs Paid per project (top 10 active)
  type ProjectFin2 = (typeof projectsWithFinancials)[number];
  const projectChart = projectsWithFinancials
    .filter((p: ProjectFin2) => p.status === "ACTIVE")
    .slice(0, 10)
    .map((p: ProjectFin2) => ({
      name: p.name.length > 20 ? p.name.slice(0, 20) + "…" : p.name,
      budget: Number(p.budget),
      paid: p.payments.reduce((sum: number, pay: { amount: unknown }) => sum + Number(pay.amount), 0),
    }));

  // Status distribution
  const statusChart = [
    { name: "Activo", value: activeProjects, color: "#2563eb" },
    { name: "Completado", value: completedProjects, color: "#16a34a" },
    { name: "En pausa", value: onHoldProjects, color: "#d97706" },
    { name: "Cancelado", value: totalProjects - activeProjects - completedProjects - onHoldProjects, color: "#dc2626" },
  ].filter((s) => s.value > 0);

  // Recent activity
  const recentActivity = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { user: { select: { id: true, name: true } } },
  });

  return NextResponse.json({
    kpis: {
      totalProjects,
      activeProjects,
      totalBudget,
      totalPaid,
      totalPending,
      expiringSoon,
    },
    charts: {
      monthlyPayments,
      projectChart,
      statusChart,
    },
    recentActivity,
  });
}
