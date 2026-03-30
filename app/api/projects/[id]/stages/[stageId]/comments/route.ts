import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string; stageId: string }>;
}

// GET /api/projects/[id]/stages/[stageId]/comments
export async function GET(_req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, stageId } = await params;

  const stage = await prisma.stage.findUnique({
    where: { id: stageId },
    select: { projectId: true, project: { select: { assignedToId: true } } },
  });

  if (!stage || stage.projectId !== id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isAdmin = session.user.role === "ADMIN";
  if (!isAdmin && stage.project.assignedToId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const comments = await prisma.stageComment.findMany({
    where: { stageId },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { id: true, name: true } } },
  });

  return NextResponse.json(comments);
}

// POST /api/projects/[id]/stages/[stageId]/comments
export async function POST(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, stageId } = await params;

  const stage = await prisma.stage.findUnique({
    where: { id: stageId },
    select: { projectId: true, project: { select: { assignedToId: true } } },
  });

  if (!stage || stage.projectId !== id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isAdmin = session.user.role === "ADMIN";
  if (!isAdmin && stage.project.assignedToId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { content, fileData, fileType, fileName } = body as {
    content?: string;
    fileData?: string;
    fileType?: string;
    fileName?: string;
  };

  if (!content?.trim() && !fileData) {
    return NextResponse.json(
      { error: "Se requiere al menos un comentario o un archivo" },
      { status: 400 }
    );
  }

  // Basic file size guard: base64 ~4/3 of original, 5MB → ~6.8MB base64 string
  if (fileData && fileData.length > 7_000_000) {
    return NextResponse.json({ error: "El archivo supera el límite de 5 MB" }, { status: 400 });
  }

  const comment = await prisma.stageComment.create({
    data: {
      stageId,
      userId: session.user.id,
      content: content?.trim() || null,
      fileData: fileData || null,
      fileType: fileType || null,
      fileName: fileName || null,
    },
    include: { user: { select: { id: true, name: true } } },
  });

  return NextResponse.json(comment, { status: 201 });
}

// DELETE /api/projects/[id]/stages/[stageId]/comments?commentId=xxx
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, stageId } = await params;
  const { searchParams } = new URL(req.url);
  const commentId = searchParams.get("commentId");

  if (!commentId) return NextResponse.json({ error: "commentId required" }, { status: 400 });

  const comment = await prisma.stageComment.findUnique({
    where: { id: commentId },
    select: { stageId: true, userId: true },
  });

  if (!comment || comment.stageId !== stageId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isAdmin = session.user.role === "ADMIN";
  const isOwner = comment.userId === session.user.id;
  if (!isAdmin && !isOwner) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.stageComment.delete({ where: { id: commentId } });

  return NextResponse.json({ ok: true });
}
