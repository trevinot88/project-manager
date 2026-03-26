"use client";

import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

interface Stage {
  id: string;
  name: string;
  order: number;
  completed: boolean;
  completedAt?: string | null;
  completedById?: string | null;
}

interface StagesBadgesProps {
  stages: Stage[];
  projectId: string;
  canToggle?: boolean;
  onToggle?: (stageId: string, completed: boolean) => void;
}

export function StagesBadges({ stages, projectId, canToggle, onToggle }: StagesBadgesProps) {
  if (stages.length === 0) {
    return <span className="text-xs text-[var(--muted-foreground)]">Sin etapas</span>;
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {stages.map((stage) => (
        <button
          key={stage.id}
          disabled={!canToggle}
          onClick={() => canToggle && onToggle?.(stage.id, !stage.completed)}
          title={stage.name}
          className={cn(
            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium transition-all",
            stage.completed
              ? "bg-green-100 text-green-700 border border-green-200"
              : "bg-[var(--secondary)] text-[var(--secondary-foreground)] border border-[var(--border)]",
            canToggle && "cursor-pointer hover:scale-105 active:scale-95",
            !canToggle && "cursor-default"
          )}
        >
          {stage.completed && <Check className="w-2.5 h-2.5" />}
          {stage.name}
        </button>
      ))}
    </div>
  );
}

interface ProgressBarProps {
  stages: Stage[];
  className?: string;
}

export function ProgressBar({ stages, className }: ProgressBarProps) {
  const total = stages.length;
  const done = stages.filter((s) => s.completed).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex-1 h-1.5 bg-[var(--secondary)] rounded-full overflow-hidden">
        <div
          className="h-full bg-[var(--primary)] rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[11px] text-[var(--muted-foreground)] shrink-0 tabular-nums">
        {done}/{total}
      </span>
    </div>
  );
}
