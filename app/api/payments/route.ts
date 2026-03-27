import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const projectId = searchParams.get("projectId");
  const clientId = searchParams.get("clientId");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 50;

  const isAdmin = session.user.role === "ADMIN";

  const where = {
    ...(projectId && { projectId }),
    ...(clientId && { project: { clientId } }),
    ...(from || to ? { date: { ...(from && { gte: new Date(from) }), ...(to && { lte: new Date(to) }) } } : {}),
    ...(!isAdmin && { project: { assignedToId: session.user.id, ...(clientId && { clientId }) } }),
  };

  const payments = await prisma.payment.findMany({
    where,
    orderBy: { date: "desc" },
    take: limit,
    skip: (page - 1) * limit,
    include: {
      project: { select: { id: true, name: true, client: { select: { id: true, name: true } } } },
      createdBy: { select: { id: true, name: true } },
    },
  });

  const countWhere = {
    ...(projectId && { projectId }),
    ...(clientId && { project: { clientId } }),
    ...(!isAdmin && { project: { assignedToId: session.user.id, ...(clientId && { clientId }) } }),
  };

  const total = await prisma.payment.count({ where: countWhere });

  const totalAmount = await prisma.payment.aggregate({
    _sum: { amount: true },
    where,
  });

  return NextResponse.json({
    payments,
    total,
    totalAmount: Number(totalAmount._sum.amount ?? 0),
    page,
    pages: Math.ceil(total / limit),
  });
}
