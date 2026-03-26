import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logChange } from "@/lib/audit";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// Toggle stage completion
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { stageId, completed } = body as { stageId: string; completed: boolean };

  const stage = await prisma.stage.findUnique({
    where: { id: stageId },
    include: { project: true },
  });

  if (!stage) return NextResponse.json({ error: "Stage not found" }, { status: 404 });
  if (stage.projectId !== id) return NextResponse.json({ error: "Mismatch" }, { status: 400 });

  // Only admin or assigned user can toggle stages
  const isAdmin = session.user.role === "ADMIN";
  if (!isAdmin && stage.project.assignedToId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.stage.update({
    where: { id: stageId },
    data: {
      completed,
      completedAt: completed ? new Date() : null,
      completedById: completed ? session.user.id : null,
    },
  });

  await logChange({
    userId: session.user.id,
    action: completed ? "STAGE_COMPLETED" : "STAGE_REOPENED",
    entity: "STAGE",
    entityId: stageId,
    projectId: id,
    message: `Etapa "${stage.name}" ${completed ? "completada" : "reabierta"} en proyecto "${stage.project.name}"`,
  });

  return NextResponse.json(updated);
}

// Add/reorder stages (admin only)
export async function POST(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const { name, order } = body as { name: string; order: number };

  if (!name || typeof order !== "number") {
    return NextResponse.json({ error: "name and order required" }, { status: 400 });
  }

  const stage = await prisma.stage.create({
    data: { projectId: id, name, order },
  });

  await logChange({
    userId: session.user.id,
    action: "UPDATED",
    entity: "PROJECT",
    entityId: id,
    projectId: id,
    message: `Etapa "${name}" agregada al proyecto`,
  });

  return NextResponse.json(stage, { status: 201 });
}

// Delete stage (admin only)
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const stageId = searchParams.get("stageId");

  if (!stageId) return NextResponse.json({ error: "stageId required" }, { status: 400 });

  const stage = await prisma.stage.findUnique({ where: { id: stageId } });
  if (!stage || stage.projectId !== id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.stage.delete({ where: { id: stageId } });

  await logChange({
    userId: session.user.id,
    action: "UPDATED",
    entity: "PROJECT",
    entityId: id,
    projectId: id,
    message: `Etapa "${stage.name}" eliminada del proyecto`,
  });

  return NextResponse.json({ ok: true });
}
