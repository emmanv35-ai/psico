import { useMemo } from "react";
import { Link } from "react-router-dom";
import { TrendingUp, TrendingDown, Users, Truck, AlertTriangle, PlusCircle, Receipt, Target, ShoppingBag, ChevronRight } from "lucide-react";
import { useApp, useEntity } from "@/lib/store";
import { Card, Spinner } from "@/components/ui";
import { cn, fechaDe, fechaLarga, inicioMes, inicioMesAnterior, mesNombre, money, moneyRound, num, pct, sum, entre } from "@/lib/utils";

export default function Inicio() {
  const { config } = useApp();
  const movs = useEntity("Movimiento", "-fecha", 3000);
  const contactos = useEntity("Contacto");
  const entregas = useEntity("Entrega", "-fecha_programada");
  const productos = useEntity("Producto");

  const d = useMemo(() => {
    const hoy = new Date();
    const ini = inicioMes(hoy), iniAnt = inicioMesAnterior(hoy);
    // comparación justa: mes anterior hasta el mismo día
    const corteAnt = new Date(iniAnt); corteAnt.setDate(Math.min(hoy.getDate() + 1, 32));
    const ventas = movs.items.filter((m) => m.tipo === "Venta");
    const mes = ventas.filter((m) => fechaDe(m) >= ini);
    const ant = ventas.filter((m) => entre(fechaDe(m), iniAnt, ini));
    const antAlDia = ant.filter((m) => fechaDe(m) < corteAnt && fechaDe(m) < ini);
    const revenue = sum(mes, (m) => m.monto_usd);
    const revenueAnt = sum(ant, (m) => m.monto_usd);
    const revenueAntAlDia = sum(antAlDia, (m) => m.monto_usd);
    const meta = Number(config?.meta_mensual_usd) || 0;
    return {
      revenue, revenueAnt, cambio: pct(revenue, revenueAntAlDia),
      cerradas: mes.length, ticket: mes.length ? revenue / mes.length : 0,
      meta, progreso: meta ? Math.min(100, (revenue / meta) * 100) : 0,
      activos: contactos.items.filter((c) => !c.oculto && !["Cerrado", "Perdido"].includes(c.etapa)).length,
      entregasMes: entregas.items.filter((e) => e.fecha_programada && new Date(e.fecha_programada) >= ini).length,
      pendientes: entregas.items.filter((e) => e.estado === "Pendiente").length,
      bajo: productos.items.filter((p) => (Number(p.stock) || 0) <= (Number(p.punto_reorden) || 0)),
    };
  }, [movs.items, contactos.items, entregas.items, productos.items, config]);

  const loading = movs.loading || contactos.loading;
  const sube = d.cambio >= 0;
  const nombre = config?.nombre_negocio || "Mi Negocio";

  return (
    <div className="space-y-5">
      <div className="animate-rise">
        <p className="text-sm font-medium text-slate-500">{fechaLarga()}</p>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">¡Hola, {nombre}! 👋</h1>
      </div>

      {/* HERO */}
      <div className="animate-rise relative overflow-hidden rounded-[28px] bg-gradient-to-br from-emerald-500 via-green-600 to-violet-700 p-6 text-white shadow-xl shadow-green-600/25 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-violet-400/30 blur-3xl" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="whitespace-nowrap rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur">Revenue · {mesNombre()}</span>
            {!loading && (
              <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold", sube ? "bg-white/25" : "bg-red-500/40")}>
                {sube ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                {sube ? "+" : ""}{d.cambio.toFixed(0)}%<span className="hidden sm:inline"> vs mes pasado</span>
              </span>
            )}
          </div>
          <p className="tabular mt-4 text-5xl font-black tracking-tight sm:text-6xl">{loading ? "—" : money(d.revenue)}</p>

          <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-4">
            {[
              ["Ventas cerradas", num(d.cerradas), Receipt],
              ["Ticket promedio", moneyRound(d.ticket), ShoppingBag],
              ["Mes anterior", moneyRound(d.revenueAnt), TrendingUp],
            ].map(([l, v, I]) => (
              <div key={l} className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
                <I className="mb-1 h-4 w-4 text-white/80" />
                <p className="tabular text-lg font-extrabold leading-tight sm:text-2xl">{loading ? "—" : v}</p>
                <p className="text-[11px] font-medium text-white/80 sm:text-xs">{l}</p>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold"><Target className="h-4 w-4" /> Meta del mes</span>
              <span className="tabular font-bold">{d.meta ? `${d.progreso.toFixed(0)}% de ${moneyRound(d.meta)}` : <Link to="/config" className="underline">Definir meta</Link>}</span>
            </div>
            <div className="h-3.5 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-gradient-to-r from-white to-lime-200 shadow-[0_0_12px_rgba(255,255,255,.6)] transition-all duration-1000" style={{ width: `${d.progreso}%` }} />
            </div>
            {d.meta > 0 && d.revenue < d.meta && <p className="mt-2 text-xs text-white/85">Te faltan <b>{moneyRound(d.meta - d.revenue)}</b> para tu meta 💪</p>}
            {d.meta > 0 && d.revenue >= d.meta && <p className="mt-2 text-xs font-bold">🏆 ¡Meta cumplida! Vas {moneyRound(d.revenue - d.meta)} arriba.</p>}
          </div>
        </div>
      </div>

      <Link to="/venta" className="animate-rise flex h-16 items-center justify-center gap-3 rounded-2xl bg-slate-900 text-lg font-bold text-white shadow-lg transition active:scale-[.99] hover:bg-slate-800">
        <PlusCircle className="h-6 w-6 text-green-400" /> Registrar venta
      </Link>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Mini to="/contactos" icon={Users} tone="violet" label="Contactos activos" value={num(d.activos)} />
        <Mini to="/entregas" icon={Truck} tone="blue" label="Entregas del mes" value={num(d.entregasMes)} sub={d.pendientes ? `${d.pendientes} ${d.pendientes === 1 ? "pendiente" : "pendientes"}` : null} />
        <Mini to="/inventario" icon={AlertTriangle} tone={d.bajo.length ? "amber" : "green"} label="Stock bajo" value={num(d.bajo.length)} sub={d.bajo.length ? (d.bajo.length === 1 ? "producto por reordenar" : "productos por reordenar") : "todo en orden"} />
      </div>

      {d.bajo.length > 0 && (
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-bold">Por reordenar</p>
            <Link to="/pedido" className="text-sm font-semibold text-violet-700">Ir a Próximo pedido</Link>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {d.bajo.slice(0, 12).map((p) => (
              <span key={p.id} className="whitespace-nowrap rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{p.nombre} · {p.stock ?? 0}</span>
            ))}
          </div>
        </Card>
      )}
      {loading && <Spinner />}
    </div>
  );
}

function Mini({ to, icon: I, label, value, sub, tone }) {
  const tones = { violet: "bg-violet-50 text-violet-600", blue: "bg-sky-50 text-sky-600", amber: "bg-amber-50 text-amber-600", green: "bg-green-50 text-green-600" };
  return (
    <Link to={to} className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5">
      <div className={cn("grid h-12 w-12 place-items-center rounded-2xl", tones[tone])}><I className="h-6 w-6" /></div>
      <div className="flex-1">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="tabular text-2xl font-extrabold">{value}</p>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
      <ChevronRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-0.5" />
    </Link>
  );
}
