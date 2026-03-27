"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import {
  Briefcase,
  Plus,
  Check,
  Trash2,
  RotateCcw,
  Calendar,
  ChevronDown,
  ChevronRight,
  Shield,
  Repeat,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

interface Project {
  id: string;
  name: string;
  status: string;
  budget: string | number;
  client: { id: string; name: string };
  stages: { id: string; name: string; order: number; completed: boolean }[];
  payments: { amount: string | number }[];
}

interface Task {
  id: string;
  title: string;
  completed: boolean;
  completedAt: string | null;
  recurrence: "ONCE" | "WEEKLY" | "MONTHLY";
  recurrenceDay: number | null;
  projectId: string | null;
  project: { id: string; name: string } | null;
  assignedTo: { id: string; name: string };
  createdBy: { id: string; name: string };
}

const RECURRENCE_LABELS: Record<string, string> = {
  ONCE: "Una vez",
  WEEKLY: "Semanal",
  MONTHLY: "Mensual",
};

const DAYS_OF_WEEK = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export default function OficinaPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [expandedGeneral, setExpandedGeneral] = useState(true);

  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskRecurrence, setNewTaskRecurrence] = useState<"ONCE" | "WEEKLY" | "MONTHLY">("ONCE");
  const [newTaskRecurrenceDay, setNewTaskRecurrenceDay] = useState<number | "">("");
  const [newTaskProjectId, setNewTaskProjectId] = useState("");
  const [newTaskAssignedTo, setNewTaskAssignedTo] = useState("");
  const [addingForSection, setAddingForSection] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [projRes, taskRes] = await Promise.all([
        fetch("/api/projects"),
        fetch("/api/tasks"),
      ]);
      if (projRes.ok) setProjects(await projRes.json());
      if (taskRes.ok) setTasks(await taskRes.json());

      // Admin: fetch users for assigning tasks
      if (session?.user?.role === "ADMIN") {
        const usersRes = await fetch("/api/users");
        if (usersRes.ok) setUsers(await usersRes.json());
      }
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  }, [session?.user?.role]);

  useEffect(() => {
    if (session?.user) fetchData();
  }, [session?.user, fetchData]);

  // Expand all projects initially once loaded
  useEffect(() => {
    if (projects.length > 0 && expandedProjects.size === 0) {
      setExpandedProjects(new Set(projects.map((p) => p.id)));
    }
  }, [projects, expandedProjects.size]);

  const toggleProject = (id: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addTask = async (projectId?: string) => {
    if (!newTaskTitle.trim()) return;
    const body: Record<string, unknown> = {
      title: newTaskTitle.trim(),
      recurrence: newTaskRecurrence,
      recurrenceDay: newTaskRecurrenceDay === "" ? null : newTaskRecurrenceDay,
      projectId: projectId || newTaskProjectId || "",
    };
    if (isAdmin && newTaskAssignedTo) body.assignedToId = newTaskAssignedTo;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const task = await res.json();
      setTasks((prev) => [task, ...prev]);
      resetForm();
    }
  };

  const toggleTask = async (task: Task) => {
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: !task.completed }),
    });
    if (res.ok) {
      const updated = await res.json();
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    }
  };

  const deleteTask = async (id: string) => {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (res.ok) setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const resetForm = () => {
    setNewTaskTitle("");
    setNewTaskRecurrence("ONCE");
    setNewTaskRecurrenceDay("");
    setNewTaskAssignedTo("");
    setNewTaskProjectId("");
    setAddingForSection(null);
  };

  const getProjectProgress = (project: Project) => {
    if (!project.stages.length) return 0;
    const done = project.stages.filter((s) => s.completed).length;
    return Math.round((done / project.stages.length) * 100);
  };

  const getProjectTasks = (projectId: string) =>
    tasks.filter((t) => t.projectId === projectId);

  const generalTasks = tasks.filter((t) => !t.projectId);

  const recurrenceLabel = (task: Task) => {
    if (task.recurrence === "ONCE") return null;
    if (task.recurrence === "WEEKLY" && task.recurrenceDay != null) {
      return `Cada ${DAYS_OF_WEEK[task.recurrenceDay] ?? task.recurrenceDay}`;
    }
    if (task.recurrence === "MONTHLY" && task.recurrenceDay != null) {
      return `Día ${task.recurrenceDay} de cada mes`;
    }
    return RECURRENCE_LABELS[task.recurrence];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--primary)]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Mi Oficina</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Tus proyectos asignados y lista de tareas
        </p>
      </div>

      {/* Projects with tasks */}
      {projects.map((project) => {
        const progress = getProjectProgress(project);
        const projectTasks = getProjectTasks(project.id);
        const isExpanded = expandedProjects.has(project.id);

        return (
          <div
            key={project.id}
            className="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden"
          >
            {/* Project header */}
            <button
              onClick={() => toggleProject(project.id)}
              className="w-full flex items-center gap-3 px-5 py-4 hover:bg-[var(--secondary)] transition-colors text-left"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4 text-[var(--muted-foreground)] shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[var(--muted-foreground)] shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-[var(--foreground)] truncate">
                    {project.name}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-medium",
                      project.status === "ACTIVE"
                        ? "bg-green-500/10 text-green-500"
                        : project.status === "COMPLETED"
                        ? "bg-blue-500/10 text-blue-500"
                        : project.status === "ON_HOLD"
                        ? "bg-yellow-500/10 text-yellow-500"
                        : "bg-red-500/10 text-red-500"
                    )}
                  >
                    {project.status}
                  </span>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  {project.client.name} · Presupuesto: {formatCurrency(Number(project.budget), false)}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-[var(--muted-foreground)]">Avance</p>
                  <p className="text-sm font-semibold text-[var(--foreground)]">{progress}%</p>
                </div>
                <div className="w-16 h-2 bg-[var(--secondary)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--primary)] rounded-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </button>

            {/* Collapsible task list */}
            {isExpanded && (
              <div className="border-t border-[var(--border)] px-5 py-3 space-y-2">
                {/* Stages overview */}
                <div className="flex gap-1.5 flex-wrap mb-3">
                  {project.stages
                    .sort((a, b) => a.order - b.order)
                    .map((stage) => (
                      <span
                        key={stage.id}
                        className={cn(
                          "text-[10px] px-2 py-0.5 rounded-full",
                          stage.completed
                            ? "bg-green-500/10 text-green-500"
                            : "bg-[var(--secondary)] text-[var(--muted-foreground)]"
                        )}
                      >
                        {stage.name}
                      </span>
                    ))}
                </div>

                {/* Task list */}
                {projectTasks.length === 0 && addingForSection !== project.id && (
                  <p className="text-xs text-[var(--muted-foreground)] italic">Sin tareas</p>
                )}

                {projectTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    userId={session?.user?.id}
                    recurrenceLabel={recurrenceLabel(task)}
                    onToggle={() => toggleTask(task)}
                    onDelete={() => deleteTask(task.id)}
                  />
                ))}

                {/* Add task form */}
                {addingForSection === project.id ? (
                  <TaskForm
                    title={newTaskTitle}
                    recurrence={newTaskRecurrence}
                    recurrenceDay={newTaskRecurrenceDay}
                    assignedTo={newTaskAssignedTo}
                    isAdmin={isAdmin}
                    users={users}
                    onTitleChange={setNewTaskTitle}
                    onRecurrenceChange={setNewTaskRecurrence}
                    onRecurrenceDayChange={setNewTaskRecurrenceDay}
                    onAssignedToChange={setNewTaskAssignedTo}
                    onSubmit={() => addTask(project.id)}
                    onCancel={resetForm}
                  />
                ) : (
                  <button
                    onClick={() => {
                      resetForm();
                      setAddingForSection(project.id);
                    }}
                    className="flex items-center gap-1.5 text-xs text-[var(--primary)] hover:underline mt-1"
                  >
                    <Plus className="w-3 h-3" /> Agregar tarea
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* General tasks (not linked to any project) */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <button
          onClick={() => setExpandedGeneral((v) => !v)}
          className="w-full flex items-center gap-3 px-5 py-4 hover:bg-[var(--secondary)] transition-colors text-left"
        >
          {expandedGeneral ? (
            <ChevronDown className="w-4 h-4 text-[var(--muted-foreground)] shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[var(--muted-foreground)] shrink-0" />
          )}
          <Briefcase className="w-4 h-4 text-[var(--primary)] shrink-0" />
          <span className="font-semibold text-[var(--foreground)]">Tareas Generales</span>
          <span className="text-xs text-[var(--muted-foreground)] ml-auto">
            {generalTasks.filter((t) => !t.completed).length} pendientes
          </span>
        </button>

        {expandedGeneral && (
          <div className="border-t border-[var(--border)] px-5 py-3 space-y-2">
            {generalTasks.length === 0 && addingForSection !== "general" && (
              <p className="text-xs text-[var(--muted-foreground)] italic">Sin tareas generales</p>
            )}

            {generalTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                userId={session?.user?.id}
                recurrenceLabel={recurrenceLabel(task)}
                onToggle={() => toggleTask(task)}
                onDelete={() => deleteTask(task.id)}
              />
            ))}

            {addingForSection === "general" ? (
              <TaskForm
                title={newTaskTitle}
                recurrence={newTaskRecurrence}
                recurrenceDay={newTaskRecurrenceDay}
                assignedTo={newTaskAssignedTo}
                isAdmin={isAdmin}
                users={users}
                onTitleChange={setNewTaskTitle}
                onRecurrenceChange={setNewTaskRecurrence}
                onRecurrenceDayChange={setNewTaskRecurrenceDay}
                onAssignedToChange={setNewTaskAssignedTo}
                onSubmit={() => addTask("")}
                onCancel={resetForm}
              />
            ) : (
              <button
                onClick={() => {
                  resetForm();
                  setAddingForSection("general");
                }}
                className="flex items-center gap-1.5 text-xs text-[var(--primary)] hover:underline mt-1"
              >
                <Plus className="w-3 h-3" /> Agregar tarea
              </button>
            )}
          </div>
        )}
      </div>

      {projects.length === 0 && generalTasks.length === 0 && (
        <div className="text-center py-12 text-[var(--muted-foreground)]">
          <Briefcase className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No tienes proyectos o tareas asignadas aún.</p>
        </div>
      )}
    </div>
  );
}

/* ───── Task Row Component ───── */
function TaskRow({
  task,
  userId,
  recurrenceLabel,
  onToggle,
  onDelete,
}: {
  task: Task;
  userId?: string;
  recurrenceLabel: string | null;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const isAdminCreated = task.createdBy.id !== task.assignedTo.id;

  return (
    <div
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg group transition-colors",
        task.completed ? "opacity-60" : "hover:bg-[var(--secondary)]"
      )}
    >
      <button
        onClick={onToggle}
        className={cn(
          "w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors",
          task.completed
            ? "bg-green-500 border-green-500 text-white"
            : "border-[var(--border)] hover:border-[var(--primary)]"
        )}
      >
        {task.completed && <Check className="w-3 h-3" />}
      </button>
      <div className="flex-1 min-w-0">
        <p
          className={cn(
            "text-sm truncate",
            task.completed
              ? "line-through text-[var(--muted-foreground)]"
              : "text-[var(--foreground)]"
          )}
        >
          {task.title}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          {recurrenceLabel && (
            <span className="inline-flex items-center gap-1 text-[10px] text-[var(--muted-foreground)]">
              <Repeat className="w-3 h-3" /> {recurrenceLabel}
            </span>
          )}
          {isAdminCreated && (
            <span className="inline-flex items-center gap-1 text-[10px] text-amber-500 font-medium">
              <Shield className="w-3 h-3" /> Asignada por {task.createdBy.name}
            </span>
          )}
        </div>
      </div>
      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-500 transition-all"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

/* ───── Task Form Component ───── */
function TaskForm({
  title,
  recurrence,
  recurrenceDay,
  assignedTo,
  isAdmin,
  users,
  onTitleChange,
  onRecurrenceChange,
  onRecurrenceDayChange,
  onAssignedToChange,
  onSubmit,
  onCancel,
}: {
  title: string;
  recurrence: "ONCE" | "WEEKLY" | "MONTHLY";
  recurrenceDay: number | "";
  assignedTo: string;
  isAdmin: boolean;
  users: { id: string; name: string }[];
  onTitleChange: (v: string) => void;
  onRecurrenceChange: (v: "ONCE" | "WEEKLY" | "MONTHLY") => void;
  onRecurrenceDayChange: (v: number | "") => void;
  onAssignedToChange: (v: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="bg-[var(--secondary)] rounded-lg p-3 space-y-2">
      <input
        type="text"
        placeholder="¿Qué necesitas hacer?"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onSubmit()}
        className="w-full bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
        autoFocus
      />
      <div className="flex items-center gap-2 flex-wrap">
        <select
          value={recurrence}
          onChange={(e) => onRecurrenceChange(e.target.value as "ONCE" | "WEEKLY" | "MONTHLY")}
          className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-xs text-[var(--foreground)] focus:outline-none"
        >
          <option value="ONCE">Una vez</option>
          <option value="WEEKLY">Semanal</option>
          <option value="MONTHLY">Mensual</option>
        </select>

        {recurrence === "WEEKLY" && (
          <select
            value={recurrenceDay}
            onChange={(e) => onRecurrenceDayChange(e.target.value === "" ? "" : Number(e.target.value))}
            className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-xs text-[var(--foreground)] focus:outline-none"
          >
            <option value="">Día de la semana</option>
            {DAYS_OF_WEEK.map((d, i) => (
              <option key={i} value={i}>
                {d}
              </option>
            ))}
          </select>
        )}

        {recurrence === "MONTHLY" && (
          <select
            value={recurrenceDay}
            onChange={(e) => onRecurrenceDayChange(e.target.value === "" ? "" : Number(e.target.value))}
            className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-xs text-[var(--foreground)] focus:outline-none"
          >
            <option value="">Día del mes</option>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        )}

        {isAdmin && (
          <select
            value={assignedTo}
            onChange={(e) => onAssignedToChange(e.target.value)}
            className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-xs text-[var(--foreground)] focus:outline-none"
          >
            <option value="">Para mí</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={onSubmit}
          disabled={!title.trim()}
          className="px-3 py-1.5 bg-[var(--primary)] text-white text-xs rounded-lg hover:opacity-90 transition-opacity disabled:opacity-40"
        >
          Agregar
        </button>
        <button
          onClick={onCancel}
          className="px-3 py-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
