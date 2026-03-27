import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { taskSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const userId = searchParams.get("userId");

  const isAdmin = session.user.role === "ADMIN";

  // Admins can view any user's tasks; non-admins only their own
  const assignedToId = isAdmin && userId ? userId : isAdmin ? undefined : session.user.id;

  const where = {
    ...(assignedToId && { assignedToId }),
    ...(projectId && { projectId }),
  };

  const tasks = await prisma.task.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      project: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = taskSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });

  const { title, recurrence, recurrenceDay, projectId, assignedToId } = parsed.data;

  const isAdmin = session.user.role === "ADMIN";

  // Non-admins can only assign tasks to themselves
  const targetUserId = isAdmin && assignedToId ? assignedToId : session.user.id;

  const task = await prisma.task.create({
    data: {
      title,
      recurrence,
      recurrenceDay: recurrenceDay ?? null,
      projectId: projectId || null,
      assignedToId: targetUserId,
      createdById: session.user.id,
    },
    include: {
      project: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(task, { status: 201 });
}
