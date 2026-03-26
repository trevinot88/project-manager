import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Link from "next/link";
import { BarChart3, CheckCircle2, Clock, Shield, Users, Zap } from "lucide-react";

const features = [
  {
    icon: BarChart3,
    title: "Dashboard en tiempo real",
    description: "Visualiza presupuesto, pagos cobrados, pendientes y el avance de cada proyecto en un solo vistazo.",
  },
  {
    icon: CheckCircle2,
    title: "Etapas personalizables",
    description: "Define las etapas de cada proyecto a tu medida y márcalas completadas con un clic.",
  },
  {
    icon: Clock,
    title: "Historial de cambios",
    description: "Cada acción queda registrada: quién lo hizo y cuándo. Trazabilidad total sin esfuerzo.",
  },
  {
    icon: Users,
    title: "Gestión de equipo",
    description: "Asigna proyectos a miembros de tu equipo y controla roles (Admin / Usuario).",
  },
  {
    icon: Zap,
    title: "Pagos parciales",
    description: "Registra múltiples pagos por proyecto con método, referencia y notas.",
  },
  {
    icon: Shield,
    title: "Seguro y confiable",
    description: "Autenticación robusta, roles de acceso granulares y tus datos siempre protegidos.",
  },
];

export default async function Home() {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight">ProTrack</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-gray-500 hover:text-gray-900 transition-colors px-3 py-2">
              Iniciar sesión
            </Link>
            <Link href="/register" className="text-sm bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors font-medium">
              Empezar gratis
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-1.5 rounded-full text-sm font-medium mb-8">
          <Zap className="w-3.5 h-3.5" />
          Diseñado para equipos que gestionan proyectos
        </div>
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-gray-900 max-w-3xl mx-auto leading-tight">
          Gestiona proyectos.{" "}
          <span className="text-blue-600">Cobra a tiempo.</span>
        </h1>
        <p className="mt-6 text-xl text-gray-500 max-w-2xl mx-auto leading-relaxed">
          Deja las hojas de cálculo. ProTrack centraliza el seguimiento de proyectos, etapas, pagos y tu equipo — todo en un solo lugar.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/register" className="bg-blue-600 text-white px-8 py-3.5 rounded-2xl text-base font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200">
            Comenzar ahora — es gratis
          </Link>
          <Link href="/login" className="bg-gray-50 text-gray-700 px-8 py-3.5 rounded-2xl text-base font-semibold hover:bg-gray-100 transition-colors border border-gray-200">
            Iniciar sesión
          </Link>
        </div>
      </section>

      {/* App mockup */}
      <section className="max-w-5xl mx-auto px-6 pb-24">
        <div className="rounded-3xl border border-gray-200 bg-gray-50 overflow-hidden shadow-2xl shadow-gray-200">
          <div className="h-10 bg-gray-100 border-b border-gray-200 flex items-center px-4 gap-2">
            <div className="w-3 h-3 rounded-full bg-red-400" />
            <div className="w-3 h-3 rounded-full bg-yellow-400" />
            <div className="w-3 h-3 rounded-full bg-green-400" />
            <div className="flex-1 bg-white rounded-md mx-4 h-5 border border-gray-200" />
          </div>
          <div className="p-6 bg-[#f9fafb]">
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                { label: "Proyectos activos", value: "12", color: "text-blue-600" },
                { label: "Total cobrado", value: "$485,000", color: "text-green-600" },
                { label: "Por cobrar", value: "$210,000", color: "text-amber-600" },
              ].map((k) => (
                <div key={k.label} className="bg-white rounded-2xl p-4 border border-gray-100">
                  <p className="text-xs text-gray-400 mb-1">{k.label}</p>
                  <p className={`text-xl font-bold ${k.color}`}>{k.value}</p>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <div className="grid grid-cols-5 px-4 py-2 text-[10px] font-semibold uppercase text-gray-400 border-b border-gray-100">
                <span>Cliente</span><span>Proyecto</span><span>Etapas</span><span>Presupuesto</span><span>Cobrado</span>
              </div>
              {[
                { client: "Acme Corp", proj: "Seguro GMM", stages: "3/4", budget: "$150,000", paid: "$75,000" },
                { client: "Global Ind.", proj: "Póliza Vida", stages: "2/4", budget: "$300,000", paid: "$180,000" },
                { client: "Tech S.A.", proj: "RC Profesional", stages: "4/4", budget: "$95,000", paid: "$95,000" },
              ].map((row, i) => (
                <div key={i} className="grid grid-cols-5 px-4 py-2.5 text-xs text-gray-700 border-b border-gray-50 last:border-0">
                  <span className="font-medium">{row.client}</span>
                  <span>{row.proj}</span>
                  <span className="text-blue-600 font-medium">{row.stages}</span>
                  <span>{row.budget}</span>
                  <span className="text-green-600 font-semibold">{row.paid}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-gray-50 py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
              Todo lo que necesitas, nada que no uses
            </h2>
            <p className="mt-4 text-lg text-gray-500 max-w-xl mx-auto">
              Sin complejidad innecesaria. Solo las herramientas que realmente usa tu equipo cada día.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="bg-white rounded-2xl p-6 border border-gray-100 hover:border-blue-200 hover:shadow-md transition-all">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">Cómo funciona</h2>
            <p className="mt-4 text-lg text-gray-500">Configura tu equipo y empieza a gestionar en minutos.</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              { n: "01", t: "Crea tus clientes", d: "Registra la información de cada cliente en segundos." },
              { n: "02", t: "Abre un proyecto", d: "Define etapas, responsable, presupuesto y fecha límite." },
              { n: "03", t: "Avanza y cobra", d: "Marca etapas, registra pagos y monitorea todo desde el dashboard." },
            ].map((s) => (
              <div key={s.n} className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  {s.n}
                </div>
                <h3 className="font-semibold text-gray-900 mb-2 text-lg">{s.t}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-600 py-20">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Empieza a gestionar proyectos hoy
          </h2>
          <p className="mt-4 text-blue-100 text-lg max-w-xl mx-auto">
            ProTrack es la herramienta que tu equipo necesitaba desde siempre.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register" className="bg-white text-blue-600 px-8 py-3.5 rounded-2xl text-base font-semibold hover:bg-blue-50 transition-colors">
              Crear mi cuenta
            </Link>
            <Link href="/login" className="bg-blue-500 text-white px-8 py-3.5 rounded-2xl text-base font-semibold hover:bg-blue-400 transition-colors">
              Iniciar sesión
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-sm text-gray-400">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-blue-600 flex items-center justify-center">
              <BarChart3 className="w-3 h-3 text-white" />
            </div>
            <span className="font-semibold text-gray-600">ProTrack</span>
          </div>
          <p>© {new Date().getFullYear()} ProTrack. Todos los derechos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
