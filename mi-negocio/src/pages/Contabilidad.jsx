import { useMemo, useState } from "react";
import { Wallet, Plus, Minus, Trash2, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { CAT_GASTO, CAT_VENTA, E, useEntity } from "@/lib/store";
import { Btn, Card, Empty, Field, Input, PageHeader, Segmented, Select, Sheet, Spinner, Textarea, toast, toastError } from "@/components/ui";
import { cn, fechaCorta, fechaDe, inicioDia, inicioMes, inicioSemana, money, sum } from "@/lib/utils";

export default function Contabilidad() {
  const { items, setItems, loading, reload } = useEntity("Movimiento", "-fecha", 3000);
  const contactos = useEntity("Contacto");
  const [filtro, setFiltro] = useState("Todos");
  const [form, setForm] = useState(null);

  const bloques = useMemo(() => [["Hoy", inicioDia()], ["Esta semana", inicioSemana()], ["Este mes", inicioMes()]].map(([l, desde]) => {
    const r = items.filter((m) => fechaDe(m) >= desde);
    const v = sum(r.filter((m) => m.tipo === "Venta"), (m) => m.monto_usd);
    const g = sum(r.filter((m) => m.tipo === "Gasto"), (m) => m.monto_usd);
    return { l, v, g, n: v - g };
  }), [items]);

  const lista = items.filter((m) => filtro === "Todos" || (filtro === "Ventas" ? m.tipo === "Venta" : m.tipo === "Gasto")).slice(0, 200);

  const borrar = async (m) => {
    if (!confirm(`¿Eliminar este ${m.tipo.toLowerCase()} de ${money(m.monto_usd)}?${m.venta_id ? "\n(El stock de la venta no se regresa automáticamente.)" : ""}`)) return;
    setItems((xs) => xs.filter((x) => x.id !== m.id));
    try { await E.Movimiento.delete(m.id); toast("Movimiento eliminado"); } catch (e) { toastError(e); reload(); }
  };

  return (
    <div>
      <PageHeader title="Contabilidad" subtitle="Ventas, gastos y lo que te queda" icon={Wallet} />
      <div className="mb-5 grid grid-cols-2 gap-3">
        <Btn size="lg" onClick={() => setForm({ tipo: "Venta", monto_usd: "", categoria: CAT_VENTA[0], contacto_id: "", nota: "" })}><Plus className="h-5 w-5" /> Venta</Btn>
        <Btn size="lg" variant="outline" className="text-red-600" onClick={() => setForm({ tipo: "Gasto", monto_usd: "", categoria: CAT_GASTO[0], contacto_id: "", nota: "" })}><Minus className="h-5 w-5" /> Gasto</Btn>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {bloques.map((b) => (
          <Card key={b.l} className="p-4">
            <p className="text-sm font-bold text-slate-500">{b.l}</p>
            <p className={cn("tabular mt-1 text-3xl font-black", b.n >= 0 ? "text-slate-900" : "text-red-600")}>{money(b.n)}</p>
            <p className="text-xs text-slate-400">neto</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-green-50 px-3 py-2"><p className="text-xs text-green-700">Ventas</p><p className="tabular font-bold text-green-700">{money(b.v)}</p></div>
              <div className="rounded-xl bg-red-50 px-3 py-2"><p className="text-xs text-red-600">Gastos</p><p className="tabular font-bold text-red-600">{money(b.g)}</p></div>
            </div>
          </Card>
        ))}
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-bold">Movimientos recientes</h2>
        <Segmented className="w-64" value={filtro} onChange={setFiltro} options={["Todos", "Ventas", "Gastos"]} />
      </div>
      {loading ? <Spinner /> : !lista.length ? (
        <Empty icon={Wallet} title="Sin movimientos" text="Las ventas registradas aparecen aquí solas. Agrega tus gastos para ver tu neto real." />
      ) : (
        <Card className="divide-y divide-slate-100">
          {lista.map((m) => {
            const venta = m.tipo === "Venta";
            return (
              <div key={m.id} className="flex items-center gap-3 p-3.5">
                <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", venta ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500")}>
                  {venta ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{m.categoria || m.tipo}{m.contacto_nombre ? ` · ${m.contacto_nombre}` : ""}</p>
                  <p className="truncate text-xs text-slate-500">{fechaCorta(fechaDe(m))}{m.nota ? ` · ${m.nota}` : ""}</p>
                </div>
                <span className={cn("tabular font-bold", venta ? "text-green-600" : "text-red-500")}>{venta ? "+" : "−"}{money(m.monto_usd)}</span>
                <button onClick={() => borrar(m)} className="rounded-lg p-1.5 text-slate-300 hover:bg-red-50 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </Card>
      )}
      <MovForm form={form} setForm={setForm} contactos={contactos.items} onSaved={reload} />
    </div>
  );
}

function MovForm({ form, setForm, contactos, onSaved }) {
  const [saving, setSaving] = useState(false);
  if (!form) return null;
  const venta = form.tipo === "Venta";
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const guardar = async () => {
    const monto = Number(form.monto_usd);
    if (!(monto > 0)) return toast("Escribe un monto mayor a 0", "error");
    setSaving(true);
    try {
      const c = contactos.find((x) => x.id === form.contacto_id);
      await E.Movimiento.create({ ...form, monto_usd: monto, contacto_nombre: c?.nombre || "", fecha: new Date().toISOString() });
      toast(venta ? "Venta registrada" : "Gasto registrado");
      setForm(null); onSaved();
    } catch (e) { toastError(e); } finally { setSaving(false); }
  };
  return (
    <Sheet open onClose={() => setForm(null)} title={venta ? "Registrar venta" : "Registrar gasto"} footer={<Btn className="w-full" variant={venta ? "primary" : "dark"} onClick={guardar} loading={saving}>Guardar</Btn>}>
      <div className="space-y-4">
        <Field label="Monto USD *">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-400">$</span>
            <Input type="number" inputMode="decimal" min="0" step="0.01" autoFocus value={form.monto_usd} onChange={set("monto_usd")} className="h-16 pl-10 text-3xl font-black" placeholder="0" />
          </div>
        </Field>
        <Field label={venta ? "Fuente" : "Categoría"}><Select value={form.categoria} onChange={set("categoria")} options={venta ? CAT_VENTA : CAT_GASTO} /></Field>
        <Field label="Vincular cliente (opcional)"><Select value={form.contacto_id} onChange={set("contacto_id")} placeholder="Ninguno" options={contactos.filter((c) => !c.oculto).map((c) => ({ value: c.id, label: c.nombre }))} /></Field>
        <Field label="Nota"><Textarea value={form.nota} onChange={set("nota")} placeholder={venta ? "Qué vendiste" : "Ej. 10 perfumes del proveedor"} /></Field>
        {venta && <p className="text-xs text-slate-500">Este registro no descuenta inventario. Para eso usa <b>Registrar venta</b>.</p>}
      </div>
    </Sheet>
  );
}
