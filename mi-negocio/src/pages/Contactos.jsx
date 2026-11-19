import { useMemo, useState } from "react";
import { Plus, Search, Users, MessageCircle, ExternalLink, EyeOff, Eye, Pencil, Phone, Trash2 } from "lucide-react";
import { E, ETAPAS, FUENTES, mensajeEtapa, useApp, useEntity } from "@/lib/store";
import { Badge, Btn, Card, Chips, Empty, Field, Input, PageHeader, Select, Sheet, Spinner, Switch, Textarea, toast, toastError } from "@/components/ui";
import { cn, coincide, waLink } from "@/lib/utils";

const TONO = { Nuevo: "blue", Contactado: "slate", Interesado: "violet", "Cita agendada": "amber", "En proceso": "amber", "Sin respuesta": "slate", Cerrado: "green", Perdido: "red" };
const VACIO = { nombre: "", telefono: "", fuente: "Facebook Marketplace", link_chat: "", tipo_cliente: "Presencial", etapa: "Nuevo", ciudad: "", direccion: "", notas: "" };

export default function Contactos() {
  const { config } = useApp();
  const { items, setItems, loading, reload } = useEntity("Contacto");
  const [filtro, setFiltro] = useState("Todos");
  const [etapa, setEtapa] = useState("Todas");
  const [q, setQ] = useState("");
  const [verOcultos, setVerOcultos] = useState(false);
  const [form, setForm] = useState(null);

  const visibles = useMemo(() => items.filter((c) =>
    (verOcultos ? c.oculto : !c.oculto) &&
    (filtro === "Todos" || c.tipo_cliente === filtro) &&
    (etapa === "Todas" || c.etapa === etapa) &&
    (!q || coincide(`${c.nombre} ${c.telefono} ${c.notas}`, q))
  ), [items, filtro, etapa, q, verOcultos]);

  const grupos = ETAPAS.map((e) => [e, visibles.filter((c) => (c.etapa || "Nuevo") === e)]).filter(([, l]) => l.length);
  const ocultos = items.filter((c) => c.oculto).length;

  const patch = async (c, cambios) => {
    setItems((xs) => xs.map((x) => x.id === c.id ? { ...x, ...cambios } : x));
    try { await E.Contacto.update(c.id, cambios); } catch (e) { toastError(e); reload(); }
  };

  return (
    <div>
      <PageHeader title="Contactos" subtitle={`${items.filter((c) => !c.oculto).length} contactos`} icon={Users}
        action={<Btn onClick={() => setForm({ ...VACIO })}><Plus className="h-4 w-4" /> Agregar</Btn>} />

      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar contacto" className="pl-10" />
        </div>
        <Btn variant={verOcultos ? "dark" : "outline"} className="shrink-0" onClick={() => setVerOcultos(!verOcultos)} title="Ver ocultos">
          {verOcultos ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}<span className="hidden sm:inline">{verOcultos ? "Viendo ocultos" : `Ocultos (${ocultos})`}</span>
        </Btn>
      </div>
      <div className="mb-3"><Chips value={filtro} onChange={setFiltro} options={["Todos", "Presencial", "Envío"]} /></div>
      <div className="mb-5"><Chips value={etapa} onChange={setEtapa} options={["Todas", ...ETAPAS]} /></div>

      {loading ? <Spinner /> : !grupos.length ? (
        <Empty icon={Users} title={items.length ? "Nada por aquí" : "Agrega tu primer contacto"} text="Guarda a cada persona que te escribe por Marketplace, Instagram o WhatsApp."
          action={!items.length && <Btn onClick={() => setForm({ ...VACIO })}><Plus className="h-4 w-4" /> Agregar contacto</Btn>} />
      ) : (
        <div className="space-y-6">
          {grupos.map(([e, lista]) => (
            <section key={e}>
              <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-500">{e} <Badge tone={TONO[e]}>{lista.length}</Badge></h2>
              <div className="grid gap-3 md:grid-cols-2">
                {lista.map((c) => (
                  <Card key={c.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-100 to-green-100 text-lg font-bold text-violet-700">{c.nombre?.[0]?.toUpperCase()}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{c.nombre}</p>
                        <p className="truncate text-xs text-slate-500">{c.fuente} · {c.tipo_cliente}{c.telefono ? ` · ${c.telefono}` : ""}</p>
                        {c.notas && <p className="mt-1 line-clamp-2 text-xs text-slate-600">{c.notas}</p>}
                      </div>
                      <button onClick={() => setForm({ ...VACIO, ...c })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Select value={c.etapa || "Nuevo"} onChange={(ev) => patch(c, { etapa: ev.target.value })} options={ETAPAS} className="h-9 flex-1 text-sm font-semibold" />
                      {c.telefono ? (
                        <a href={waLink(c.telefono, mensajeEtapa(config, c.etapa || "Nuevo", c.nombre))} target="_blank" rel="noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-sm font-bold text-white"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
                      ) : (
                        <span className="inline-flex h-9 items-center gap-1 rounded-xl bg-slate-100 px-3 text-xs text-slate-400"><Phone className="h-3.5 w-3.5" /> Sin tel.</span>
                      )}
                      {c.link_chat && <a href={c.link_chat} target="_blank" rel="noreferrer" title="Abrir chat" className="grid h-9 w-9 place-items-center rounded-xl bg-sky-50 text-sky-600"><ExternalLink className="h-4 w-4" /></a>}
                      <button onClick={() => { patch(c, { oculto: !c.oculto }); toast(c.oculto ? "Contacto visible" : "Contacto oculto"); }} title={c.oculto ? "Mostrar" : "Ocultar"}
                        className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-500">{c.oculto ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <ContactoForm form={form} setForm={setForm} onSaved={reload} />
    </div>
  );
}

function ContactoForm({ form, setForm, onSaved }) {
  const [saving, setSaving] = useState(false);
  if (!form) return null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const guardar = async () => {
    if (!form.nombre.trim()) return toast("El nombre es obligatorio", "error");
    setSaving(true);
    try {
      const { id, created_date, updated_date, created_by, ...data } = form;
      if (id) await E.Contacto.update(id, data); else await E.Contacto.create(data);
      toast(id ? "Contacto actualizado" : "Contacto agregado");
      setForm(null); onSaved();
    } catch (e) { toastError(e); } finally { setSaving(false); }
  };
  const borrar = async () => {
    if (!confirm("¿Eliminar este contacto?")) return;
    await E.Contacto.delete(form.id); setForm(null); onSaved(); toast("Contacto eliminado");
  };
  return (
    <Sheet open onClose={() => setForm(null)} title={form.id ? "Editar contacto" : "Nuevo contacto"}
      footer={<div className="flex gap-2">{form.id && <Btn variant="danger" onClick={borrar}><Trash2 className="h-4 w-4" /></Btn>}<Btn className="flex-1" onClick={guardar} loading={saving}>Guardar</Btn></div>}>
      <div className="space-y-4">
        <Field label="Nombre *"><Input value={form.nombre} onChange={set("nombre")} autoFocus placeholder="Ej. Ana López" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fuente"><Select value={form.fuente} onChange={set("fuente")} options={FUENTES} /></Field>
          <Field label="Tipo de cliente"><Select value={form.tipo_cliente} onChange={set("tipo_cliente")} options={["Presencial", "Envío"]} /></Field>
        </div>
        <Field label="Teléfono / WhatsApp" hint="Con código de país, ej. 52 614 123 4567"><Input type="tel" value={form.telefono} onChange={set("telefono")} placeholder="52 614 000 0000" /></Field>
        <Field label="Link del chat (opcional)"><Input type="url" value={form.link_chat} onChange={set("link_chat")} placeholder="https://m.me/…" /></Field>
        <Field label="Etapa"><Select value={form.etapa} onChange={set("etapa")} options={ETAPAS} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ciudad"><Input value={form.ciudad} onChange={(e) => setForm((f) => ({ ...f, ciudad: e.target.value, lat: null, lng: null }))} /></Field>
          <Field label="Dirección"><Input value={form.direccion} onChange={(e) => setForm((f) => ({ ...f, direccion: e.target.value, lat: null, lng: null }))} /></Field>
        </div>
        <Field label="Notas"><Textarea value={form.notas} onChange={set("notas")} placeholder="Qué busca, talla, presupuesto…" /></Field>
      </div>
    </Sheet>
  );
}
