import { prisma } from "./prisma";
import { AuditAction, AuditEntity } from "@prisma/client";

interface LogChangeOptions {
  userId: string | null | undefined;
  action: AuditAction;
  entity: AuditEntity;
  entityId: string;
  projectId?: string | null;
  changes?: Record<string, unknown> | null;
  message?: string;
}

export async function logChange({
  userId,
  action,
  entity,
  entityId,
  projectId,
  changes,
  message,
}: LogChangeOptions) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId ?? null,
        action,
        entity,
        entityId,
        projectId: projectId ?? null,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        changes: (changes ?? undefined) as any,
        message: message ?? null,
      },
    });
  } catch (err) {
    // Audit log failure should never break the main operation
    console.error("[AuditLog] Failed to write audit log:", err);
  }
}

export function buildChanges(
  before: Record<string, unknown>,
  after: Record<string, unknown>
): Record<string, { from: unknown; to: unknown }> {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of allKeys) {
    if (before[key] !== after[key]) {
      changes[key] = { from: before[key] ?? null, to: after[key] ?? null };
    }
  }
  return changes;
}
