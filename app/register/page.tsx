"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, type RegisterInput } from "@/lib/validations";
import { UserPlus, Loader2, Lock, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(data: RegisterInput) {
    setError(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        password: data.password,
        confirmPassword: data.confirmPassword,
      }),
    });

    if (!res.ok) {
      const body = await res.json();
      setError(body.error ?? "Error al crear la cuenta");
      return;
    }

    setSuccess(true);
    setTimeout(() => router.push("/dashboard/users"), 1500);
  }

  if (status === "loading") return null;

  if (!session || session.user.role !== "ADMIN") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)] p-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center">
            <Lock className="w-7 h-7 text-red-500" />
          </div>
          <p className="text-lg font-semibold text-[var(--foreground)]">Acceso restringido</p>
          <p className="text-sm text-[var(--muted-foreground)]">Solo los administradores pueden crear nuevos usuarios.</p>
          <Link href="/dashboard" className="text-sm text-[var(--primary)] hover:underline">Volver al dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-[var(--primary)] flex items-center justify-center mb-4 shadow-lg shadow-blue-500/20">
            <UserPlus className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold text-[var(--foreground)]">Nuevo usuario</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Crea una cuenta para un miembro del equipo</p>
        </div>

        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Nombre completo
              </label>
              <input
                {...register("name")}
                type="text"
                autoComplete="name"
                placeholder="Juan Martínez"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all"
              />
              {errors.name && (
                <p className="text-xs text-[var(--destructive)] mt-1">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Email
              </label>
              <input
                {...register("email")}
                type="email"
                autoComplete="email"
                placeholder="tu@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all"
              />
              {errors.email && (
                <p className="text-xs text-[var(--destructive)] mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Contraseña
              </label>
              <input
                {...register("password")}
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all"
              />
              {errors.password && (
                <p className="text-xs text-[var(--destructive)] mt-1">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Confirmar contraseña
              </label>
              <input
                {...register("confirmPassword")}
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all"
              />
              {errors.confirmPassword && (
                <p className="text-xs text-[var(--destructive)] mt-1">{errors.confirmPassword.message}</p>
              )}
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--primary)] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? "Creando cuenta..." : "Crear cuenta"}
            </button>

            {success && (
              <p className="text-sm text-green-600 text-center">Cuenta creada. Redirigiendo...</p>
            )}
          </form>
        </div>

        <div className="mt-4 text-center">
          <Link href="/dashboard/users" className="inline-flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver a Usuarios
          </Link>
        </div>
      </div>
    </div>
  );
}
