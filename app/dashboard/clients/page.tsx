"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { Plus, Search, Building2, Mail, Phone, X, Pencil, Trash2, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { clientSchema, type ClientInput } from "@/lib/validations";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Client {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  notes: string | null;
  createdAt: string;
  _count: { projects: number };
}

function ClientForm({
  defaultValues,
  onSuccess,
  onCancel,
}: {
  defaultValues?: Partial<ClientInput> & { id?: string };
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const isEdit = !!defaultValues?.id;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ClientInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      email: defaultValues?.email ?? "",
      phone: defaultValues?.phone ?? "",
      company: defaultValues?.company ?? "",
      notes: defaultValues?.notes ?? "",
    },
  });

  async function onSubmit(data: ClientInput) {
    setError(null);
    const url = isEdit ? `/api/clients/${defaultValues!.id}` : "/api/clients";
    const method = isEdit ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const body = await res.json();
      setError(body.error ?? "Error al guardar");
      return;
    }
    onSuccess();
  }

  const inputClass = "w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all";
  const labelClass = "block text-xs font-medium text-[var(--muted-foreground)] mb-1";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <h2 className="font-semibold text-[var(--foreground)]">{isEdit ? "Editar cliente" : "Nuevo cliente"}</h2>
          <button onClick={onCancel} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--secondary)] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-4 space-y-4">
          <div>
            <label className={labelClass}>Nombre *</label>
            <input {...register("name")} className={inputClass} placeholder="Nombre del cliente" />
            {errors.name && <p className="text-xs text-[var(--destructive)] mt-1">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Email</label>
              <input {...register("email")} type="email" className={inputClass} placeholder="cliente@email.com" />
              {errors.email && <p className="text-xs text-[var(--destructive)] mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className={labelClass}>Teléfono</label>
              <input {...register("phone")} className={inputClass} placeholder="+1 234 567 8900" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Empresa</label>
            <input {...register("company")} className={inputClass} placeholder="Empresa o razón social" />
          </div>
          <div>
            <label className={labelClass}>Notas</label>
            <textarea {...register("notes")} className={cn(inputClass, "resize-none h-16")} placeholder="Observaciones..." />
          </div>
          {error && <div className="px-3 py-2 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">{error}</div>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onCancel} className="flex-1 px-4 py-2 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--secondary)] transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={isSubmitting} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-medium hover:opacity-90 disabled:opacity-60">
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEdit ? "Guardar" : "Crear cliente"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ClientsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/clients");
    if (res.ok) setClients(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  const filtered = clients.filter(
    (c) =>
      !search ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.company?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase())
  );

  async function handleDelete(id: string) {
    const res = await fetch(`/api/clients/${id}`, { method: "DELETE" });
    if (res.ok) {
      setClients((prev) => prev.filter((c) => c.id !== id));
      setDeleteConfirm(null);
    }
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Clientes</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-0.5">{filtered.length} cliente{filtered.length !== 1 ? "s" : ""}</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => { setEditClient(null); setShowForm(true); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Nuevo cliente
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted-foreground)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, empresa…"
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all"
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-[var(--card)] border border-[var(--border)] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-[var(--muted-foreground)]">
          <p className="text-sm">No se encontraron clientes</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((client) => (
            <div key={client.id} className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--foreground)] truncate">{client.name}</p>
                  {client.company && (
                    <p className="text-xs text-[var(--muted-foreground)] flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3 h-3" />{client.company}
                    </p>
                  )}
                </div>
                <span className="text-xs bg-[var(--secondary)] text-[var(--secondary-foreground)] px-2 py-0.5 rounded-full shrink-0">
                  {client._count.projects} proyecto{client._count.projects !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="mt-3 space-y-1">
                {client.email && (
                  <p className="text-xs text-[var(--muted-foreground)] flex items-center gap-1.5">
                    <Mail className="w-3 h-3" />{client.email}
                  </p>
                )}
                {client.phone && (
                  <p className="text-xs text-[var(--muted-foreground)] flex items-center gap-1.5">
                    <Phone className="w-3 h-3" />{client.phone}
                  </p>
                )}
              </div>
              {isAdmin && (
                <div className="flex gap-2 mt-4 pt-3 border-t border-[var(--border)]">
                  <button
                    onClick={() => { setEditClient(client); setShowForm(true); }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] transition-colors"
                  >
                    <Pencil className="w-3 h-3" /> Editar
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(client.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" /> Eliminar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <ClientForm
          defaultValues={editClient ? { id: editClient.id, name: editClient.name, email: editClient.email ?? "", phone: editClient.phone ?? "", company: editClient.company ?? "", notes: editClient.notes ?? "" } : undefined}
          onSuccess={() => { setShowForm(false); setEditClient(null); fetchClients(); }}
          onCancel={() => { setShowForm(false); setEditClient(null); }}
        />
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] shadow-2xl p-6 w-full max-w-sm">
            <h3 className="font-semibold text-[var(--foreground)]">Eliminar cliente</h3>
            <p className="text-sm text-[var(--muted-foreground)] mt-2">Solo puedes eliminar clientes sin proyectos asociados.</p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 px-4 py-2 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--secondary)] transition-colors">Cancelar</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="flex-1 px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-medium hover:opacity-90 transition-opacity">Eliminar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
