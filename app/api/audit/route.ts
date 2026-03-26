import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  const entity = searchParams.get("entity");
  const action = searchParams.get("action");
  const projectId = searchParams.get("projectId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "50");

  const logs = await prisma.auditLog.findMany({
    where: {
      ...(userId && { userId }),
      ...(entity && { entity: entity as "PROJECT" | "CLIENT" | "PAYMENT" | "STAGE" | "USER" }),
      ...(action && { action: action as "CREATED" | "UPDATED" | "DELETED" | "STAGE_COMPLETED" | "STAGE_REOPENED" | "PAYMENT_ADDED" | "PAYMENT_DELETED" }),
      ...(projectId && { projectId }),
      ...(from || to
        ? {
            createdAt: {
              ...(from && { gte: new Date(from) }),
              ...(to && { lte: new Date(to) }),
            },
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    skip: (page - 1) * limit,
    include: {
      user: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } },
    },
  });

  const total = await prisma.auditLog.count({
    where: {
      ...(userId && { userId }),
      ...(entity && { entity: entity as "PROJECT" | "CLIENT" | "PAYMENT" | "STAGE" | "USER" }),
      ...(action && { action: action as "CREATED" | "UPDATED" | "DELETED" | "STAGE_COMPLETED" | "STAGE_REOPENED" | "PAYMENT_ADDED" | "PAYMENT_DELETED" }),
      ...(projectId && { projectId }),
    },
  });

  return NextResponse.json({ logs, total, page, pages: Math.ceil(total / limit) });
}
