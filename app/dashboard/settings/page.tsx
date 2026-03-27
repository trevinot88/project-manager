"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { User, Lock, Loader2, CheckCircle } from "lucide-react";

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const [nameValue, setNameValue] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (session?.user?.name) setNameValue(session.user.name);
  }, [session?.user?.name]);
  const [saved, setSaved] = useState(false);
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSaved, setPwSaved] = useState(false);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (!nameValue.trim()) return;
    setSaving(true);
    const res = await fetch("/api/users/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nameValue.trim() }),
    });
    if (res.ok) {
      await update({ name: nameValue.trim() });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
    setSaving(false);
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError(null);
    if (pwForm.next.length < 8) {
      setPwError("La contraseña debe tener al menos 8 caracteres");
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError("Las contraseñas no coinciden");
      return;
    }
    setPwSaving(true);
    const res = await fetch("/api/users/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: pwForm.current, newPassword: pwForm.next }),
    });
    if (res.ok) {
      setPwForm({ current: "", next: "", confirm: "" });
      setPwSaved(true);
      setTimeout(() => setPwSaved(false), 3000);
    } else {
      const data = await res.json();
      setPwError(data.error ?? "Error al cambiar contraseña");
    }
    setPwSaving(false);
  }

  const inputClass = "w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all";
  const labelClass = "block text-sm font-medium text-[var(--foreground)] mb-1.5";

  return (
    <div className="space-y-6 max-w-lg mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Configuración</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-0.5">Administra tu perfil y seguridad</p>
      </div>

      {/* Profile */}
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
            <User className="w-4 h-4 text-blue-600" />
          </div>
          <h2 className="font-semibold text-[var(--foreground)]">Perfil</h2>
        </div>
        <form onSubmit={saveName} className="space-y-4">
          <div>
            <label className={labelClass}>Nombre</label>
            <input
              type="text"
              value={nameValue}
              onChange={(e) => setNameValue(e.target.value)}
              className={inputClass}
              placeholder="Tu nombre completo"
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              value={session?.user?.email ?? ""}
              disabled
              className={`${inputClass} opacity-50 cursor-not-allowed`}
            />
            <p className="text-xs text-[var(--muted-foreground)] mt-1">El email no se puede cambiar.</p>
          </div>
          <div>
            <label className={labelClass}>Rol</label>
            <div className="px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--secondary)] text-sm text-[var(--muted-foreground)]">
              {session?.user?.role === "ADMIN" ? "Administrador" : "Usuario"}
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2.5 bg-[var(--primary)] text-white rounded-xl text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle className="w-4 h-4" /> : null}
            {saved ? "Guardado" : "Guardar cambios"}
          </button>
        </form>
      </div>

      {/* Password */}
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
            <Lock className="w-4 h-4 text-amber-600" />
          </div>
          <h2 className="font-semibold text-[var(--foreground)]">Cambiar contraseña</h2>
        </div>
        <form onSubmit={savePassword} className="space-y-4">
          {["current", "next", "confirm"].map((field) => (
            <div key={field}>
              <label className={labelClass}>
                {field === "current" ? "Contraseña actual" : field === "next" ? "Nueva contraseña" : "Confirmar contraseña"}
              </label>
              <input
                type="password"
                value={pwForm[field as keyof typeof pwForm]}
                onChange={(e) => setPwForm((p) => ({ ...p, [field]: e.target.value }))}
                className={inputClass}
                placeholder="••••••••"
              />
            </div>
          ))}
          {pwError && <p className="text-sm text-red-500">{pwError}</p>}
          <button
            type="submit"
            disabled={pwSaving}
            className="flex items-center gap-2 px-4 py-2.5 bg-[var(--primary)] text-white rounded-xl text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {pwSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : pwSaved ? <CheckCircle className="w-4 h-4" /> : null}
            {pwSaved ? "Contraseña actualizada" : "Cambiar contraseña"}
          </button>
        </form>
      </div>
    </div>
  );
}
