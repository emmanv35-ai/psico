import { useMemo, useState } from "react";
import { Plus, Truck, CalendarClock, MapPin, Pencil, Trash2, Navigation } from "lucide-react";
import { E, ESTADOS_ENTREGA, useEntity } from "@/lib/store";
import { Badge, Btn, Card, Empty, Field, Input, PageHeader, Segmented, Select, Sheet, Spinner, Textarea, toast, toastError } from "@/components/ui";
import { cn, fechaHora, toLocalInput } from "@/lib/utils";

const ESTILO = {
  Pendiente: "bg-amber-100 text-amber-800 ring-amber-200",
  Entregado: "bg-green-100 text-green-700 ring-green-200",
  "No recibido": "bg-red-100 text-red-700 ring-red-200",
  Cancelado: "bg-slate-200 text-slate-600 ring-slate-300",
};
const PLURAL = { Pendiente: "Pendientes", Entregado: "Entregados", "No recibido": "No recibido", Cancelado: "Cancelados" };

export default function Entregas() {
  const { items, setItems, loading, reload } = useEntity("Entrega", "fecha_programada");
  const contactos = useEntity("Contacto");
  const [tab, setTab] = useState("Pendiente");
  const [form, setForm] = useState(null);

  const lista = useMemo(() => {
    const l = items.filter((e) => (e.estado || "Pendiente") === tab);
    return tab === "Pendiente" ? l : [...l].reverse();
  }, [items, tab]);
  const cuenta = (s) => items.filter((e) => (e.estado || "Pendiente") === s).length;

  const cambiar = async (e, estado) => {
    setItems((xs) => xs.map((x) => x.id === e.id ? { ...x, estado } : x));
    try { await E.Entrega.update(e.id, { estado }); toast(`Marcada como ${estado.toLowerCase()}`); } catch (err) { toastError(err); reload(); }
  };

  const nueva = () => setForm({ contacto_id: "", contacto_nombre: "", fecha_programada: toLocalInput(), direccion: "", notas: "", estado: "Pendiente" });

  return (
    <div>
      <PageHeader title="Entregas" subtitle={`${cuenta("Pendiente")} pendientes`} icon={Truck} action={<Btn onClick={nueva}><Plus className="h-4 w-4" /> Nueva</Btn>} />
      <Segmented className="mb-5" value={tab} onChange={setTab} options={ESTADOS_ENTREGA.map((s) => ({ value: s, label: `${PLURAL[s]} ${cuenta(s) ? `(${cuenta(s)})` : ""}` }))} />

      {loading ? <Spinner /> : !lista.length ? (
        <Empty icon={Truck} title={`Sin entregas ${PLURAL[tab].toLowerCase()}`} text={tab === "Pendiente" ? "Programa una entrega para no olvidar ninguna cita." : null}
          action={tab === "Pendiente" && <Btn onClick={nueva}><Plus className="h-4 w-4" /> Programar entrega</Btn>} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {lista.map((e) => {
            const vencida = e.estado === "Pendiente" && e.fecha_programada && new Date(e.fecha_programada) < new Date();
            return (
              <Card key={e.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{e.contacto_nombre || "Cliente sin vincular"}</p>
                    <p className={cn("mt-0.5 flex items-center gap-1.5 text-sm", vencida ? "font-semibold text-red-600" : "text-slate-500")}>
                      <CalendarClock className="h-4 w-4" /> {fechaHora(e.fecha_programada) || "Sin fecha"} {vencida && "· atrasada"}
                    </p>
                    {e.direccion && (
                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.direccion)}`} target="_blank" rel="noreferrer"
                        className="mt-0.5 flex items-center gap-1.5 text-sm text-sky-700"><MapPin className="h-4 w-4 shrink-0" /><span className="truncate">{e.direccion}</span><Navigation className="h-3.5 w-3.5 shrink-0" /></a>
                    )}
                    {e.notas && <p className="mt-1 text-xs text-slate-600">{e.notas}</p>}
                  </div>
                  <button onClick={() => setForm({ ...e, fecha_programada: toLocalInput(e.fecha_programada) })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {ESTADOS_ENTREGA.map((s) => (
                    <button key={s} onClick={() => s !== e.estado && cambiar(e, s)}
                      className={cn("rounded-full px-3 py-1 text-xs font-bold transition", e.estado === s ? `${ESTILO[s]} ring-1` : "bg-slate-50 text-slate-500 hover:bg-slate-100")}>
                      {s}
                    </button>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <EntregaForm form={form} setForm={setForm} contactos={contactos.items} onSaved={reload} />
    </div>
  );
}

function EntregaForm({ form, setForm, contactos, onSaved }) {
  const [saving, setSaving] = useState(false);
  if (!form) return null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const elegir = (id) => {
    const c = contactos.find((x) => x.id === id);
    setForm((f) => ({ ...f, contacto_id: id, contacto_nombre: c?.nombre || "", direccion: f.direccion || c?.direccion || c?.ciudad || "" }));
  };
  const guardar = async () => {
    setSaving(true);
    try {
      const { id, created_date, updated_date, created_by, ...data } = form;
      data.fecha_programada = data.fecha_programada ? new Date(data.fecha_programada).toISOString() : null;
      if (id) {
        const prev = await E.Entrega.get(id).catch(() => null);
        if (prev && prev.direccion !== data.direccion) { data.lat = null; data.lng = null; }
        await E.Entrega.update(id, data);
      } else await E.Entrega.create(data);
      toast(id ? "Entrega actualizada" : "Entrega programada");
      setForm(null); onSaved();
    } catch (e) { toastError(e); } finally { setSaving(false); }
  };
  const borrar = async () => {
    if (!confirm("¿Eliminar esta entrega?")) return;
    await E.Entrega.delete(form.id); setForm(null); onSaved();
  };
  return (
    <Sheet open onClose={() => setForm(null)} title={form.id ? "Editar entrega" : "Nueva entrega"}
      footer={<div className="flex gap-2">{form.id && <Btn variant="danger" onClick={borrar}><Trash2 className="h-4 w-4" /></Btn>}<Btn className="flex-1" onClick={guardar} loading={saving}>Guardar</Btn></div>}>
      <div className="space-y-4">
        <Field label="Contacto">
          <Select value={form.contacto_id} onChange={(e) => elegir(e.target.value)} placeholder="Sin vincular"
            options={contactos.filter((c) => !c.oculto || c.id === form.contacto_id).map((c) => ({ value: c.id, label: c.nombre }))} />
        </Field>
        <Field label="Fecha y hora"><Input type="datetime-local" value={form.fecha_programada} onChange={set("fecha_programada")} /></Field>
        <Field label="Dirección o punto de entrega"><Input value={form.direccion} onChange={set("direccion")} placeholder="Ej. Plaza Fiesta, Chihuahua" /></Field>
        <Field label="Estado"><Select value={form.estado} onChange={set("estado")} options={ESTADOS_ENTREGA} /></Field>
        <Field label="Notas"><Textarea value={form.notas} onChange={set("notas")} placeholder="Cobrar $… / referencia / color del carro" /></Field>
      </div>
    </Sheet>
  );
}
