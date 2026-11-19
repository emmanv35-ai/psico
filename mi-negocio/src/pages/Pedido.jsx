import { useMemo, useState } from "react";
import { ClipboardList, Plus, Search, Trash2, Check, AlertTriangle, Copy } from "lucide-react";
import { E, useEntity } from "@/lib/store";
import { Btn, Card, Empty, Input, PageHeader, Spinner, toast, toastError } from "@/components/ui";
import { cn, coincide } from "@/lib/utils";

export default function Pedido() {
  const { items, setItems, loading, reload } = useEntity("Pedido");
  const productos = useEntity("Producto");
  const [q, setQ] = useState("");
  const [nota, setNota] = useState("");

  const sugeridos = useMemo(() => productos.items.filter((p) => (Number(p.stock) || 0) <= (Number(p.punto_reorden) || 0) && !items.some((i) => i.producto_id === p.id && !i.pedido)), [productos.items, items]);
  const resultados = q ? productos.items.filter((p) => coincide(`${p.nombre} ${p.marca} ${p.modelo}`, q)).slice(0, 8) : [];

  const agregar = async (data) => {
    try {
      const r = await E.Pedido.create({ pedido: false, ...data });
      setItems((xs) => [r, ...xs]); setQ(""); setNota(""); toast("Agregado a la lista");
    } catch (e) { toastError(e); }
  };
  const patch = async (i, c) => {
    setItems((xs) => xs.map((x) => x.id === i.id ? { ...x, ...c } : x));
    try { await E.Pedido.update(i.id, c); } catch (e) { toastError(e); reload(); }
  };
  const quitar = async (i) => {
    setItems((xs) => xs.filter((x) => x.id !== i.id));
    try { await E.Pedido.delete(i.id); } catch (e) { toastError(e); reload(); }
  };

  const pendientes = items.filter((i) => !i.pedido);
  const hechos = items.filter((i) => i.pedido);
  const copiar = () => {
    navigator.clipboard.writeText(pendientes.map((i) => `• ${i.nombre}${i.nota ? ` — ${i.nota}` : ""}`).join("\n"));
    toast("Lista copiada para tu proveedor");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Próximo pedido" subtitle="Lo que necesitas reordenar" icon={ClipboardList}
        action={pendientes.length > 0 && <Btn variant="outline" onClick={copiar}><Copy className="h-4 w-4" /> Copiar</Btn>} />

      <Card className="mb-4 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca un producto o escribe uno nuevo" className="pl-10" />
        </div>
        <Input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Nota de cantidad (ej. 6 piezas, talla M)" className="mt-2" />
        {q && (
          <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-100">
            {resultados.map((p) => (
              <button key={p.id} onClick={() => agregar({ producto_id: p.id, nombre: p.nombre, nota })} className="flex w-full items-center justify-between gap-2 p-3 text-left text-sm hover:bg-slate-50">
                <span className="truncate font-semibold">{p.nombre} <span className="font-normal text-slate-400">{p.marca}</span></span>
                <span className="shrink-0 text-xs text-slate-500">stock {p.stock ?? 0}</span>
              </button>
            ))}
            <button onClick={() => agregar({ nombre: q.trim(), nota })} className="flex w-full items-center gap-2 p-3 text-left text-sm font-semibold text-violet-700 hover:bg-violet-50">
              <Plus className="h-4 w-4" /> Agregar "{q.trim()}"
            </button>
          </div>
        )}
      </Card>

      {sugeridos.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-amber-700"><AlertTriangle className="h-4 w-4" /> Con stock bajo</p>
          <div className="flex flex-wrap gap-2">
            {sugeridos.map((p) => (
              <button key={p.id} onClick={() => agregar({ producto_id: p.id, nombre: p.nombre, nota: "" })}
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100">
                <Plus className="h-3.5 w-3.5" /> {p.nombre} ({p.stock ?? 0})
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? <Spinner /> : !items.length ? (
        <Empty icon={ClipboardList} title="Tu lista está vacía" text="Agrega aquí lo que se te está acabando para no olvidarlo al hacer tu pedido." />
      ) : (
        <div className="space-y-5">
          <Lista titulo={`Por pedir (${pendientes.length})`} items={pendientes} patch={patch} quitar={quitar} />
          {hechos.length > 0 && <Lista titulo={`Ya pedidos (${hechos.length})`} items={hechos} patch={patch} quitar={quitar} />}
        </div>
      )}
    </div>
  );
}

function Lista({ titulo, items, patch, quitar }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="mb-2 text-sm font-bold text-slate-500">{titulo}</h2>
      <Card className="divide-y divide-slate-100">
        {items.map((i) => (
          <div key={i.id} className="flex items-center gap-3 p-3">
            <button onClick={() => patch(i, { pedido: !i.pedido })} className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 transition", i.pedido ? "border-green-500 bg-green-500 text-white" : "border-slate-300")} aria-label="Marcar como pedido">
              {i.pedido && <Check className="h-4 w-4" strokeWidth={3} />}
            </button>
            <div className="min-w-0 flex-1">
              <p className={cn("truncate font-semibold", i.pedido && "text-slate-400 line-through")}>{i.nombre}</p>
              <input defaultValue={i.nota || ""} onBlur={(e) => e.target.value !== (i.nota || "") && patch(i, { nota: e.target.value })} placeholder="Agregar nota…" className="w-full bg-transparent text-xs text-slate-500 outline-none" />
            </div>
            <button onClick={() => quitar(i)} className="rounded-lg p-1.5 text-slate-300 hover:bg-red-50 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </Card>
    </section>
  );
}
