import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientSchema } from "@/lib/validations";
import { logChange, buildChanges } from "@/lib/audit";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      projects: {
        orderBy: { createdAt: "desc" },
        include: { stages: true, payments: true },
      },
    },
  });

  if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(client);
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const parsed = clientSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });

  const before = await prisma.client.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await prisma.client.update({
    where: { id },
    data: {
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      company: parsed.data.company || null,
      notes: parsed.data.notes || null,
    },
  });

  const changes = buildChanges(
    { name: before.name, email: before.email, phone: before.phone, company: before.company },
    { name: updated.name, email: updated.email, phone: updated.phone, company: updated.company }
  );

  await logChange({
    userId: session.user.id,
    action: "UPDATED",
    entity: "CLIENT",
    entityId: id,
    changes,
    message: `Cliente "${updated.name}" actualizado`,
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const client = await prisma.client.findUnique({
    where: { id },
    include: { _count: { select: { projects: true } } },
  });

  if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (client._count.projects > 0) {
    return NextResponse.json({ error: "No se puede eliminar un cliente con proyectos activos" }, { status: 409 });
  }

  await prisma.client.delete({ where: { id } });

  await logChange({
    userId: session.user.id,
    action: "DELETED",
    entity: "CLIENT",
    entityId: id,
    message: `Cliente "${client.name}" eliminado`,
  });

  return NextResponse.json({ ok: true });
}
