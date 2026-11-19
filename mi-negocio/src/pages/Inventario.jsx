import { useCallback, useMemo, useState } from "react";
import { Package, Plus, Minus, Search, ScanLine, AlertTriangle, Pencil, Trash2, Store, Folder } from "lucide-react";
import { CATEGORIAS, E, useEntity } from "@/lib/store";
import { Badge, Btn, Card, Chips, Empty, Field, Input, PageHeader, Select, Sheet, Spinner, Switch, toast, toastError } from "@/components/ui";
import { PhotoInput, Scanner } from "@/components/Scanner";
import { cn, coincide, money, num } from "@/lib/utils";

const VACIO = { nombre: "", marca: "", modelo: "", categoria: "Perfumes", sku: "", codigo_barras: "", costo_usd: "", precio_usd: "", stock: "", punto_reorden: 2, foto_url: "", publicado_en_catalogo: false };
export const bajo = (p) => (Number(p.stock) || 0) <= (Number(p.punto_reorden) || 0);

export default function Inventario() {
  const { items, setItems, loading, reload } = useEntity("Producto");
  const [cat, setCat] = useState("Todas");
  const [q, setQ] = useState("");
  const [soloBajo, setSoloBajo] = useState(false);
  const [form, setForm] = useState(null);
  const [scan, setScan] = useState(false);
  const [ajuste, setAjuste] = useState(null);

  const conteo = (c) => items.filter((p) => p.categoria === c).length;
  const filtrados = useMemo(() => items.filter((p) =>
    (cat === "Todas" || p.categoria === cat) && (!soloBajo || bajo(p)) &&
    (!q || coincide(`${p.nombre} ${p.marca} ${p.modelo} ${p.sku} ${p.codigo_barras}`, q))
  ), [items, cat, q, soloBajo]);

  // agrupar por marca
  const porMarca = useMemo(() => {
    const m = {};
    filtrados.forEach((p) => { const k = p.marca?.trim() || "Sin marca"; (m[k] ||= []).push(p); });
    return Object.entries(m).sort(([a], [b]) => a === "Sin marca" ? 1 : b === "Sin marca" ? -1 : a.localeCompare(b));
  }, [filtrados]);

  const valor = items.reduce((a, p) => a + (Number(p.costo_usd) || 0) * (Number(p.stock) || 0), 0);
  const nBajo = items.filter(bajo).length;

  const onScan = useCallback((codigo) => {
    setScan(false);
    const p = items.find((x) => x.codigo_barras === codigo || x.sku === codigo);
    if (p) setForm({ ...VACIO, ...p });
    else { setForm({ ...VACIO, codigo_barras: codigo }); toast("Producto nuevo: completa los datos"); }
  }, [items]);

  const mover = async (p, delta) => {
    const stock = Math.max(0, (Number(p.stock) || 0) + delta);
    setItems((xs) => xs.map((x) => x.id === p.id ? { ...x, stock } : x));
    try { await E.Producto.update(p.id, { stock }); } catch (e) { toastError(e); reload(); }
  };

  return (
    <div>
      <PageHeader title="Inventario" subtitle={`${num(items.length)} productos · ${money(valor)} a costo`} icon={Package}
        action={<Btn onClick={() => setForm({ ...VACIO, categoria: cat !== "Todas" ? cat : "Perfumes" })}><Plus className="h-4 w-4" /> Agregar</Btn>} />

      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nombre, marca, SKU o código" className="pl-10" />
        </div>
        <Btn variant="violet" className="w-11 shrink-0 px-0" onClick={() => setScan(true)} aria-label="Escanear"><ScanLine className="h-5 w-5" /></Btn>
      </div>

      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-7 sm:px-0">
        {["Todas", ...CATEGORIAS].map((c) => (
          <button key={c} onClick={() => setCat(c)}
            className={cn("flex min-w-[104px] shrink-0 flex-col items-start rounded-2xl border p-3 text-left transition sm:min-w-0",
              cat === c ? "border-green-500 bg-green-50 ring-2 ring-green-500/20" : "border-slate-100 bg-white hover:border-slate-200")}>
            <Folder className={cn("mb-1 h-5 w-5", cat === c ? "fill-green-200 text-green-600" : "fill-slate-100 text-slate-400")} />
            <span className="text-sm font-bold">{c}</span>
            <span className="text-xs text-slate-500">{c === "Todas" ? items.length : conteo(c)}</span>
          </button>
        ))}
      </div>
      {nBajo > 0 && (
        <button onClick={() => setSoloBajo(!soloBajo)} className={cn("mb-4 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold",
          soloBajo ? "bg-amber-500 text-white" : "bg-amber-50 text-amber-800")}>
          <AlertTriangle className="h-4 w-4" /> {nBajo} con stock bajo {soloBajo ? "· ver todos" : "· ver solo estos"}
        </button>
      )}

      {loading ? <Spinner /> : !filtrados.length ? (
        <Empty icon={Package} title={items.length ? "Sin resultados" : "Agrega tu primer producto"} text="Con foto, costo y precio verás tu margen al instante."
          action={!items.length && <Btn onClick={() => setForm({ ...VACIO })}><Plus className="h-4 w-4" /> Agregar producto</Btn>} />
      ) : (
        <div className="space-y-6">
          {porMarca.map(([marca, ps]) => (
            <section key={marca}>
              <h2 className="mb-2 text-sm font-bold text-slate-500">{marca} <span className="font-medium text-slate-400">· {ps.length}</span></h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {ps.map((p) => (
                  <Card key={p.id} className="flex gap-3 p-3">
                    <button onClick={() => setForm({ ...VACIO, ...p })} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      {p.foto_url ? <img src={p.foto_url} alt="" className="h-full w-full object-cover" /> : <Package className="m-auto mt-6 h-7 w-7 text-slate-300" />}
                      {p.publicado_en_catalogo && <span className="absolute left-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-violet-600 text-white"><Store className="h-3 w-3" /></span>}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1">
                        <button onClick={() => setForm({ ...VACIO, ...p })} className="min-w-0 text-left">
                          <p className="truncate font-bold leading-tight">{p.nombre}</p>
                          <p className="truncate text-xs text-slate-500">{[p.modelo, p.sku].filter(Boolean).join(" · ") || p.categoria}</p>
                        </button>
                        <span className="tabular shrink-0 font-extrabold">{money(p.precio_usd)}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          {bajo(p) ? <Badge tone="amber"><AlertTriangle className="h-3 w-3" />{p.stock ?? 0}</Badge> : <Badge tone="green">{p.stock ?? 0} en stock</Badge>}
                        </span>
                        <div className="flex items-center gap-1">
                          <button onClick={() => setAjuste({ p, tipo: "salida" })} onDoubleClick={(e) => e.preventDefault()} className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-600 active:bg-slate-200" aria-label="Salida"><Minus className="h-4 w-4" /></button>
                          <button onClick={() => setAjuste({ p, tipo: "entrada" })} className="grid h-8 w-8 place-items-center rounded-lg bg-green-100 text-green-700 active:bg-green-200" aria-label="Entrada"><Plus className="h-4 w-4" /></button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <ProductoForm form={form} setForm={setForm} onSaved={reload} />
      <Ajuste data={ajuste} onClose={() => setAjuste(null)} onOk={(p, d) => { mover(p, d); setAjuste(null); toast(d > 0 ? `+${d} entrada` : `${d} salida`); }} />
      <Scanner open={scan} onClose={() => setScan(false)} onResult={onScan} />
    </div>
  );
}

function Ajuste({ data, onClose, onOk }) {
  const [n, setN] = useState(1);
  if (!data) return null;
  const entrada = data.tipo === "entrada";
  return (
    <Sheet open onClose={onClose} title={`${entrada ? "+ Entrada" : "− Salida"} · ${data.p.nombre}`}
      footer={<Btn className="w-full" variant={entrada ? "primary" : "dark"} onClick={() => { onOk(data.p, entrada ? n : -n); setN(1); }}>{entrada ? `Sumar ${n}` : `Restar ${n}`}</Btn>}>
      <p className="mb-4 text-center text-sm text-slate-500">Stock actual: <b className="text-slate-900">{data.p.stock ?? 0}</b> → <b className={entrada ? "text-green-600" : "text-red-600"}>{Math.max(0, (Number(data.p.stock) || 0) + (entrada ? n : -n))}</b></p>
      <div className="flex items-center justify-center gap-4">
        <button onClick={() => setN(Math.max(1, n - 1))} className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100"><Minus /></button>
        <Input type="number" min="1" value={n} onChange={(e) => setN(Math.max(1, Number(e.target.value) || 1))} className="h-14 w-24 text-center text-2xl font-black" />
        <button onClick={() => setN(n + 1)} className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100"><Plus /></button>
      </div>
      <div className="mt-4 flex justify-center gap-2">{[1, 5, 10, 12, 24].map((k) => <button key={k} onClick={() => setN(k)} className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold">{k}</button>)}</div>
    </Sheet>
  );
}

function ProductoForm({ form, setForm, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [scan, setScan] = useState(false);
  const onScan = useCallback((c) => { setScan(false); setForm((f) => ({ ...f, codigo_barras: c })); }, [setForm]);
  if (!form) return null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const costo = Number(form.costo_usd) || 0, precio = Number(form.precio_usd) || 0;
  const margen = precio - costo;
  const margenPct = precio > 0 ? (margen / precio) * 100 : 0;

  const guardar = async () => {
    if (!form.nombre.trim()) return toast("El nombre es obligatorio", "error");
    setSaving(true);
    try {
      const { id, created_date, updated_date, created_by, ...d } = form;
      const data = { ...d, costo_usd: costo, precio_usd: precio, stock: Number(d.stock) || 0, punto_reorden: Number(d.punto_reorden) || 0 };
      if (id) await E.Producto.update(id, data); else await E.Producto.create(data);
      toast(id ? "Producto actualizado" : "Producto agregado");
      setForm(null); onSaved();
    } catch (e) { toastError(e); } finally { setSaving(false); }
  };
  const borrar = async () => {
    if (!confirm("¿Eliminar este producto?")) return;
    await E.Producto.delete(form.id); setForm(null); onSaved(); toast("Producto eliminado");
  };

  return (
    <Sheet open onClose={() => setForm(null)} title={form.id ? "Editar producto" : "Nuevo producto"} wide
      footer={<div className="flex gap-2">{form.id && <Btn variant="danger" onClick={borrar}><Trash2 className="h-4 w-4" /></Btn>}<Btn className="flex-1" onClick={guardar} loading={saving}>Guardar</Btn></div>}>
      <div className="space-y-4">
        <div className="flex gap-4">
          <PhotoInput value={form.foto_url} onChange={(u) => setForm((f) => ({ ...f, foto_url: u }))} className="h-28 w-28 shrink-0" />
          <div className="flex-1 space-y-3">
            <Field label="Nombre *"><Input value={form.nombre} onChange={set("nombre")} placeholder="Ej. Sauvage EDT 100ml" autoFocus={!form.id} /></Field>
            <Field label="Categoría"><Select value={form.categoria} onChange={set("categoria")} options={CATEGORIAS} /></Field>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Marca"><Input value={form.marca} onChange={set("marca")} placeholder="Dior" /></Field>
          <Field label="Modelo"><Input value={form.modelo} onChange={set("modelo")} placeholder="Sauvage" /></Field>
          <Field label="SKU"><Input value={form.sku} onChange={set("sku")} /></Field>
          <Field label="Código de barras">
            <div className="flex gap-1.5"><Input value={form.codigo_barras} onChange={set("codigo_barras")} /><Btn variant="outline" className="w-11 shrink-0 px-0" onClick={() => setScan(true)}><ScanLine className="h-4 w-4" /></Btn></div>
          </Field>
          <Field label="Costo USD"><Input type="number" inputMode="decimal" min="0" step="0.01" value={form.costo_usd} onChange={set("costo_usd")} placeholder="0" /></Field>
          <Field label="Precio USD"><Input type="number" inputMode="decimal" min="0" step="0.01" value={form.precio_usd} onChange={set("precio_usd")} placeholder="0" /></Field>
        </div>
        <div className={cn("flex items-center justify-between rounded-2xl p-4", margen >= 0 ? "bg-green-50" : "bg-red-50")}>
          <span className="text-sm font-semibold text-slate-600">Margen por pieza</span>
          <span className={cn("tabular text-xl font-black", margen >= 0 ? "text-green-700" : "text-red-600")}>{money(margen)} <span className="text-sm font-bold opacity-70">({margenPct.toFixed(0)}%)</span></span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Stock"><Input type="number" inputMode="numeric" min="0" value={form.stock} onChange={set("stock")} placeholder="0" /></Field>
          <Field label="Punto de reorden" hint="Avisa cuando el stock llegue aquí"><Input type="number" inputMode="numeric" min="0" value={form.punto_reorden} onChange={set("punto_reorden")} /></Field>
        </div>
        <div className="rounded-2xl bg-violet-50 px-4 py-1">
          <Switch checked={!!form.publicado_en_catalogo} onChange={(v) => setForm((f) => ({ ...f, publicado_en_catalogo: v }))} label="Publicar en catálogo" desc="Aparece en tu tienda pública" />
        </div>
      </div>
      <Scanner open={scan} onClose={() => setScan(false)} onResult={onScan} />
    </Sheet>
  );
}
