import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string | null | undefined, decimals = true): string {
  const num = typeof amount === "string" ? parseFloat(amount) : (amount ?? 0);
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(num);
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function timeAgo(date: Date | string): string {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "ahora mismo";
  if (diffMins < 60) return `hace ${diffMins} min`;
  if (diffHours < 24) return `hace ${diffHours}h`;
  if (diffDays < 7) return `hace ${diffDays}d`;
  return formatDate(date);
}

export function getStageProgress(stages: { completed: boolean }[]): number {
  if (stages.length === 0) return 0;
  const completed = stages.filter((s) => s.completed).length;
  return Math.round((completed / stages.length) * 100);
}

export function getDaysUntilDeadline(deadline: Date | string | null): number | null {
  if (!deadline) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dl = new Date(deadline);
  dl.setHours(0, 0, 0, 0);
  return Math.ceil((dl.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getProjectStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    ACTIVE: "Activo",
    COMPLETED: "Completado",
    ON_HOLD: "En pausa",
    CANCELLED: "Cancelado",
  };
  return labels[status] ?? status;
}

export function getAuditActionLabel(action: string): string {
  const labels: Record<string, string> = {
    CREATED: "Creó",
    UPDATED: "Actualizó",
    DELETED: "Eliminó",
    STAGE_COMPLETED: "Completó etapa",
    STAGE_REOPENED: "Reabrió etapa",
    PAYMENT_ADDED: "Registró pago",
    PAYMENT_DELETED: "Eliminó pago",
  };
  return labels[action] ?? action;
}

export function getAuditEntityLabel(entity: string): string {
  const labels: Record<string, string> = {
    PROJECT: "proyecto",
    CLIENT: "cliente",
    PAYMENT: "pago",
    STAGE: "etapa",
    USER: "usuario",
  };
  return labels[entity] ?? entity;
}
