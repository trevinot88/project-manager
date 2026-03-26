"use client";

import { useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { projectSchema, type ProjectInput } from "@/lib/validations";
import { X, Plus, GripVertical, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Client {
  id: string;
  name: string;
}

interface User {
  id: string;
  name: string;
  email: string;
}

interface ProjectFormProps {
  defaultValues?: Partial<ProjectInput> & { id?: string };
  onSuccess: () => void;
  onCancel: () => void;
}

export function ProjectForm({ defaultValues, onSuccess, onCancel }: ProjectFormProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);
  const isEdit = !!defaultValues?.id;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } = useForm<ProjectInput>({
    resolver: zodResolver(projectSchema) as any,
    defaultValues: {
      name: defaultValues?.name ?? "",
      clientId: defaultValues?.clientId ?? "",
      assignedToId: defaultValues?.assignedToId ?? "",
      budget: defaultValues?.budget ?? 0,
      deadline: defaultValues?.deadline ?? "",
      status: defaultValues?.status ?? "ACTIVE",
      notes: defaultValues?.notes ?? "",
      stages: defaultValues?.stages ?? [{ name: "", order: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "stages" });

  useEffect(() => {
    Promise.all([
      fetch("/api/clients").then((r) => r.json()),
      fetch("/api/users").then((r) => r.json()),
    ]).then(([c, u]) => {
      setClients(c);
      setUsers(u.users ?? []);
    });
  }, []);

  async function onSubmit(data: ProjectInput) {
    setError(null);
    const url = isEdit ? `/api/projects/${defaultValues!.id}` : "/api/projects";
    const method = isEdit ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        stages: data.stages?.filter((s) => s.name.trim()).map((s, i) => ({ ...s, order: i })),
      }),
    });

    if (!res.ok) {
      const body = await res.json();
      setError(body.error ?? "Error al guardar el proyecto");
      return;
    }

    onSuccess();
  }

  const inputClass = "w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all";
  const labelClass = "block text-xs font-medium text-[var(--muted-foreground)] mb-1";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <h2 className="font-semibold text-[var(--foreground)]">
            {isEdit ? "Editar proyecto" : "Nuevo proyecto"}
          </h2>
          <button onClick={onCancel} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--secondary)] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className={labelClass}>Nombre del proyecto *</label>
              <input {...register("name")} className={inputClass} placeholder="Ej. Proyecto Alpha" />
              {errors.name && <p className="text-xs text-[var(--destructive)] mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Cliente *</label>
              <select {...register("clientId")} className={inputClass}>
                <option value="">Seleccionar cliente</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.clientId && <p className="text-xs text-[var(--destructive)] mt-1">{errors.clientId.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Responsable</label>
              <select {...register("assignedToId")} className={inputClass}>
                <option value="">Sin asignar</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Presupuesto (USD)</label>
              <input {...register("budget")} type="number" step="0.01" min="0" className={inputClass} placeholder="0.00" />
              {errors.budget && <p className="text-xs text-[var(--destructive)] mt-1">{errors.budget.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Fecha final</label>
              <input {...register("deadline")} type="date" className={inputClass} />
            </div>

            <div>
              <label className={labelClass}>Estado</label>
              <select {...register("status")} className={inputClass}>
                <option value="ACTIVE">Activo</option>
                <option value="COMPLETED">Completado</option>
                <option value="ON_HOLD">En pausa</option>
                <option value="CANCELLED">Cancelado</option>
              </select>
            </div>

            <div className="col-span-2">
              <label className={labelClass}>Notas</label>
              <textarea {...register("notes")} className={cn(inputClass, "resize-none h-16")} placeholder="Observaciones..." />
            </div>
          </div>

          {/* Stages */}
          {!isEdit && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={labelClass}>Etapas del proyecto</label>
                <button
                  type="button"
                  onClick={() => append({ name: "", order: fields.length })}
                  className="flex items-center gap-1 text-xs text-[var(--primary)] hover:underline"
                >
                  <Plus className="w-3 h-3" />
                  Agregar etapa
                </button>
              </div>
              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-center gap-2">
                    <GripVertical className="w-4 h-4 text-[var(--muted-foreground)] shrink-0" />
                    <input
                      {...register(`stages.${index}.name`)}
                      className={cn(inputClass, "flex-1")}
                      placeholder={`Etapa ${index + 1}`}
                    />
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {fields.length === 0 && (
                  <p className="text-xs text-[var(--muted-foreground)] text-center py-2">Sin etapas. Agrega con el botón de arriba.</p>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="px-3 py-2.5 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
              {error}
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? "Guardar cambios" : "Crear proyecto"}
          </button>
        </div>
      </div>
    </div>
  );
}
