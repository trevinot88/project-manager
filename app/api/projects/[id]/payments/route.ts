import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paymentSchema } from "@/lib/validations";
import { logChange } from "@/lib/audit";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const payments = await prisma.payment.findMany({
    where: { projectId: id },
    orderBy: { date: "desc" },
    include: { createdBy: { select: { id: true, name: true } } },
  });

  return NextResponse.json(payments);
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const parsed = paymentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });

  const project = await prisma.project.findUnique({
    where: { id },
    include: { payments: true },
  });
  if (!project) return NextResponse.json({ error: "Proyecto no encontrado" }, { status: 404 });

  const payment = await prisma.payment.create({
    data: {
      projectId: id,
      amount: parsed.data.amount,
      date: new Date(parsed.data.date),
      method: parsed.data.method || null,
      reference: parsed.data.reference || null,
      notes: parsed.data.notes || null,
      createdById: session.user.id,
    },
    include: { createdBy: { select: { id: true, name: true } } },
  });

  await logChange({
    userId: session.user.id,
    action: "PAYMENT_ADDED",
    entity: "PAYMENT",
    entityId: payment.id,
    projectId: id,
    changes: { amount: parsed.data.amount, date: parsed.data.date, method: parsed.data.method },
    message: `Pago de $${parsed.data.amount} registrado en proyecto "${project.name}"`,
  });

  return NextResponse.json(payment, { status: 201 });
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const paymentId = searchParams.get("paymentId");

  if (!paymentId) return NextResponse.json({ error: "paymentId required" }, { status: 400 });

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { project: true },
  });
  if (!payment || payment.projectId !== id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.payment.delete({ where: { id: paymentId } });

  await logChange({
    userId: session.user.id,
    action: "PAYMENT_DELETED",
    entity: "PAYMENT",
    entityId: paymentId,
    projectId: id,
    message: `Pago de $${payment.amount} eliminado de proyecto "${payment.project.name}"`,
  });

  return NextResponse.json({ ok: true });
}
