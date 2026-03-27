"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { Shield, User, Lock, UserPlus } from "lucide-react";
import Link from "next/link";

interface AppUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  _count: { assignedProjects: number };
  createdAt: string;
}

export default function UsersPage() {
  const { data: session, status } = useSession();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const isAdmin = session?.user?.role === "ADMIN";

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { if (isAdmin) fetchUsers(); }, [fetchUsers, isAdmin]);

  if (status === "loading") return null;

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center">
          <Lock className="w-7 h-7 text-red-500" />
        </div>
        <p className="text-lg font-semibold text-[var(--foreground)]">Acceso restringido</p>
        <p className="text-sm text-[var(--muted-foreground)] max-w-xs">Solo los administradores pueden gestionar usuarios.</p>
      </div>
    );
  }

  const toggleRole = async (user: AppUser) => {
    const newRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    setUpdatingId(user.id);
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, role: newRole }),
    });
    if (res.ok) {
      setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, role: newRole } : u));
    }
    setUpdatingId(null);
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Usuarios</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-0.5">{users.length} usuario{users.length !== 1 ? "s" : ""} registrado{users.length !== 1 ? "s" : ""}</p>
        </div>
        <Link
          href="/register"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--primary)] text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <UserPlus className="w-4 h-4" />
          Nuevo usuario
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-2xl bg-[var(--card)] border border-[var(--border)] animate-pulse" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-16 text-sm text-[var(--muted-foreground)]">Sin usuarios</div>
      ) : (
        <div className="space-y-2">
          {users.map((user) => (
            <div key={user.id} className="flex items-center gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl px-5 py-4">
              {/* Avatar */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${user.role === "ADMIN" ? "bg-blue-100" : "bg-gray-100"}`}>
                {user.role === "ADMIN" ? (
                  <Shield className="w-5 h-5 text-blue-600" />
                ) : (
                  <User className="w-5 h-5 text-gray-500" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[var(--foreground)] truncate">{user.name}</p>
                <p className="text-xs text-[var(--muted-foreground)] truncate">{user.email}</p>
              </div>

              {/* Projects */}
              <div className="text-center flex-shrink-0">
                <p className="text-lg font-bold text-[var(--foreground)]">{user._count.assignedProjects}</p>
                <p className="text-[11px] text-[var(--muted-foreground)]">proyectos</p>
              </div>

              {/* Registered */}
              <div className="text-center flex-shrink-0 hidden sm:block">
                <p className="text-xs text-[var(--muted-foreground)]">Registro</p>
                <p className="text-xs font-medium text-[var(--foreground)]">{formatDate(user.createdAt)}</p>
              </div>

              {/* Role badge + toggle */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${user.role === "ADMIN" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"}`}>
                  {user.role === "ADMIN" ? "Admin" : "Usuario"}
                </span>
                <button
                  onClick={() => toggleRole(user)}
                  disabled={updatingId === user.id}
                  className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--muted)] transition-colors disabled:opacity-40 text-[var(--foreground)]"
                >
                  {updatingId === user.id ? "..." : user.role === "ADMIN" ? "→ Usuario" : "→ Admin"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
