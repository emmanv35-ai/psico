import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Home, Users, Truck, PlusCircle, Menu, Map, Wallet, Package, Store, ClipboardList,
  Settings, HelpCircle, Sparkles, Wand2, LogOut, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";

export const NAV = [
  { to: "/", label: "Inicio", icon: Home, end: true },
  { to: "/contactos", label: "Contactos", icon: Users },
  { to: "/entregas", label: "Entregas", icon: Truck },
  { to: "/venta", label: "Registrar venta", icon: PlusCircle },
  { to: "/mapa", label: "Mapa", icon: Map, flag: "modulo_mapa" },
  { to: "/contabilidad", label: "Contabilidad", icon: Wallet },
  { to: "/inventario", label: "Inventario", icon: Package },
  { to: "/catalogo", label: "Catálogo", icon: Store, flag: "modulo_catalogo" },
  { to: "/pedido", label: "Próximo pedido", icon: ClipboardList },
  { to: "/contenido", label: "Analizar contenido", icon: Sparkles },
  { to: "/generador", label: "Generador Marketplace", icon: Wand2 },
  { to: "/config", label: "Configuración", icon: Settings },
  { to: "/ayuda", label: "Ayuda", icon: HelpCircle },
];

const BOTTOM = ["/", "/contactos", "/entregas", "/venta"];

function Logo({ nombre }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-green-400 to-emerald-600 text-lg font-black text-white shadow-md shadow-green-500/30">$</div>
      <span className="truncate text-lg font-extrabold tracking-tight text-slate-900">{nombre}</span>
    </div>
  );
}

export default function Layout({ children }) {
  const { config, salir, user } = useApp();
  const [mas, setMas] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const visibles = NAV.filter((n) => !n.flag || config?.[n.flag] !== false);
  const extra = visibles.filter((n) => !BOTTOM.includes(n.to));
  const nombre = config?.nombre_negocio || "Mi Negocio";

  return (
    <div className="min-h-screen">
      {/* Sidebar escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/70 bg-white lg:flex">
        <div className="px-5 py-5"><Logo nombre={nombre} /></div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {visibles.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                isActive ? "bg-green-50 text-green-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                n.to === "/venta" && !isActive && "text-violet-700"
              )}>
              <n.icon className="h-[18px] w-[18px]" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <p className="truncate px-3 pb-2 text-xs text-slate-400">{user?.email}</p>
          <button onClick={salir} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50">
            <LogOut className="h-[18px] w-[18px]" /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Header móvil */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/60 bg-slate-50/85 px-4 py-3 backdrop-blur lg:hidden">
        <Logo nombre={nombre} />
      </header>

      <main className="pb-safe lg:pb-10 lg:pl-64">
        <div className="mx-auto max-w-5xl px-4 pt-4 lg:px-8 lg:pt-8" key={loc.pathname}>{children}</div>
      </main>

      {/* Barra inferior móvil */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {[visibles[0], visibles[1], null, visibles[2]].map((n, i) =>
            n === null ? (
              <button key="venta" onClick={() => nav("/venta")} className="flex flex-col items-center justify-center" aria-label="Registrar venta">
                <span className="-mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/40 ring-4 ring-white">
                  <PlusCircle className="h-7 w-7" />
                </span>
                <span className="mt-0.5 text-[10px] font-semibold text-slate-600">Vender</span>
              </button>
            ) : (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) => cn("flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold", isActive ? "text-green-600" : "text-slate-500")}>
                <n.icon className="h-[22px] w-[22px]" />
                {n.label}
              </NavLink>
            )
          )}
          <button onClick={() => setMas(true)} className={cn("flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold", mas ? "text-green-600" : "text-slate-500")}>
            <Menu className="h-[22px] w-[22px]" /> Más
          </button>
        </div>
      </nav>

      {/* Menú Más */}
      {mas && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMas(false)} />
          <div className="animate-sheet absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Más módulos</h3>
              <button onClick={() => setMas(false)} className="rounded-full p-1.5 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {extra.map((n) => (
                <NavLink key={n.to} to={n.to} onClick={() => setMas(false)}
                  className="flex flex-col items-center gap-2 rounded-2xl bg-slate-50 p-3 text-center text-xs font-semibold text-slate-700 active:bg-slate-100">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-green-600 shadow-sm"><n.icon className="h-5 w-5" /></span>
                  {n.label}
                </NavLink>
              ))}
              <button onClick={salir} className="flex flex-col items-center gap-2 rounded-2xl bg-slate-50 p-3 text-xs font-semibold text-slate-500">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-white shadow-sm"><LogOut className="h-5 w-5" /></span>
                Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
