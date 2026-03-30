import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { projectSchema } from "@/lib/validations";
import { logChange, buildChanges } from "@/lib/audit";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      assignedTo: { select: { id: true, name: true, email: true } },
      stages: {
        orderBy: { order: "asc" },
        include: {
          completedBy: { select: { id: true, name: true } },
          comments: {
            orderBy: { createdAt: "asc" },
            include: { user: { select: { id: true, name: true } } },
          },
        },
      },
      payments: { orderBy: { date: "desc" }, include: { createdBy: { select: { id: true, name: true } } } },
      auditLogs: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { user: { select: { id: true, name: true } } },
      },
    },
  });

  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isAdmin = session.user.role === "ADMIN";
  if (!isAdmin && project.assignedToId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(project);
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const parsed = projectSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });

  const before = await prisma.project.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { stages, assignedToId, deadline, ...rest } = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    const project = await tx.project.update({
      where: { id },
      data: {
        ...rest,
        assignedToId: assignedToId || null,
        deadline: deadline ? new Date(deadline) : null,
      },
    });

    if (stages !== undefined) {
      await tx.stage.deleteMany({ where: { projectId: id } });
      if (stages.length > 0) {
        await tx.stage.createMany({
          data: stages
            .filter((s) => s.name.trim())
            .map((s, i) => ({ name: s.name.trim(), order: i, projectId: id })),
        });
      }
    }

    return tx.project.findUnique({
      where: { id: project.id },
      include: {
        client: true,
        assignedTo: { select: { id: true, name: true } },
        stages: { orderBy: { order: "asc" } },
      },
    });
  });

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const changes = buildChanges(
    {
      name: before.name,
      status: before.status,
      budget: before.budget?.toString(),
      assignedToId: before.assignedToId,
      deadline: before.deadline?.toISOString(),
      notes: before.notes,
    },
    {
      name: updated.name,
      status: updated.status,
      budget: updated.budget?.toString(),
      assignedToId: updated.assignedToId,
      deadline: updated.deadline?.toISOString(),
      notes: updated.notes,
    }
  );

  await logChange({
    userId: session.user.id,
    action: "UPDATED",
    entity: "PROJECT",
    entityId: id,
    projectId: id,
    changes,
    message: `Proyecto "${updated.name}" actualizado`,
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.project.delete({ where: { id } });

  await logChange({
    userId: session.user.id,
    action: "DELETED",
    entity: "PROJECT",
    entityId: id,
    message: `Proyecto "${project.name}" eliminado`,
  });

  return NextResponse.json({ ok: true });
}
