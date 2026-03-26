import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { projectSchema } from "@/lib/validations";
import { logChange } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const clientId = searchParams.get("clientId");
  const search = searchParams.get("search");

  const isAdmin = session.user.role === "ADMIN";

  const where = {
    ...(status && { status: status as "ACTIVE" | "COMPLETED" | "ON_HOLD" | "CANCELLED" }),
    ...(clientId && { clientId }),
    ...(!isAdmin && { assignedToId: session.user.id }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { client: { name: { contains: search, mode: "insensitive" as const } } },
      ],
    }),
  };

  const projects = await prisma.project.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      client: true,
      assignedTo: { select: { id: true, name: true, email: true } },
      stages: { orderBy: { order: "asc" } },
      payments: { select: { amount: true } },
    },
  });

  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = projectSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });

  const { stages, assignedToId, deadline, budget, ...rest } = parsed.data;

  const project = await prisma.project.create({
    data: {
      ...rest,
      budget,
      assignedToId: assignedToId || null,
      deadline: deadline ? new Date(deadline) : null,
      stages: stages?.length
        ? { create: stages.map((s) => ({ name: s.name, order: s.order })) }
        : undefined,
    },
    include: {
      client: true,
      assignedTo: { select: { id: true, name: true } },
      stages: { orderBy: { order: "asc" } },
    },
  });

  await logChange({
    userId: session.user.id,
    action: "CREATED",
    entity: "PROJECT",
    entityId: project.id,
    projectId: project.id,
    message: `Proyecto "${project.name}" creado`,
  });

  return NextResponse.json(project, { status: 201 });
}
