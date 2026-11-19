import { useEffect, useRef, useState } from "react";
import { Store, Copy, ExternalLink, ImageDown, Package, Check, Loader2 } from "lucide-react";
import { E, useApp, useEntity } from "@/lib/store";
import { Badge, Btn, Card, Empty, Field, Input, PageHeader, Sheet, Spinner, Switch, toast, toastError } from "@/components/ui";
import { PhotoInput } from "@/components/Scanner";
import { TEMAS, tema } from "@/lib/temas";
import { cn, money, slugify } from "@/lib/utils";

export default function Catalogo() {
  const { config } = useApp();
  const cfgs = useEntity("CatalogoConfig", "-created_date", 1);
  const productos = useEntity("Producto");
  const [c, setC] = useState(null);
  const [saving, setSaving] = useState(false);
  const [exportar, setExportar] = useState(null);

  useEffect(() => {
    if (cfgs.loading) return;
    const ex = cfgs.items[0];
    const base = config?.nombre_negocio || "Mi Tienda";
    setC(ex || { nombre_tienda: base, slug: `${slugify(base)}-${Math.random().toString(36).slice(2, 6)}`, logo_url: "", portada_url: "", whatsapp: config?.whatsapp || "", sms: "", diseno: "Clásico", mostrar_precios: true, mostrar_stock: false, publicado: false });
  }, [cfgs.loading]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!c) return <Spinner />;
  const set = (k, v) => setC((x) => ({ ...x, [k]: v }));
  const url = `${window.location.origin}/tienda/${c.slug}`;
  const publicados = productos.items.filter((p) => p.publicado_en_catalogo);

  const guardar = async (extra = {}) => {
    const slug = slugify(c.slug);
    if (!slug) return toast("El enlace no puede estar vacío", "error");
    setSaving(true);
    try {
      const { id, created_date, updated_date, created_by, ...data } = { ...c, ...extra, slug };
      const r = id ? await E.CatalogoConfig.update(id, data) : await E.CatalogoConfig.create(data);
      setC((x) => ({ ...x, ...extra, slug, id: x.id || r.id }));
      toast("Catálogo guardado");
    } catch (e) { toastError(e); } finally { setSaving(false); }
  };

  const togglePub = async (p) => {
    const v = !p.publicado_en_catalogo;
    productos.setItems((xs) => xs.map((x) => x.id === p.id ? { ...x, publicado_en_catalogo: v } : x));
    try { await E.Producto.update(p.id, { publicado_en_catalogo: v }); } catch (e) { toastError(e); productos.reload(); }
  };

  return (
    <div>
      <PageHeader title="Catálogo" subtitle="Tu tienda pública para compartir" icon={Store}
        action={<Badge tone={c.publicado ? "green" : "slate"} className="mt-2">{c.publicado ? "Publicada" : "No publicada"}</Badge>} />

      <Card className="mb-4 p-4">
        <p className="mb-2 text-sm font-semibold text-slate-600">Enlace de tu tienda</p>
        <div className="flex gap-2">
          <div className="flex min-w-0 flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 pl-3 text-sm">
            <span className="hidden shrink-0 text-slate-400 sm:inline">{window.location.host}/tienda/</span>
            <span className="shrink-0 text-slate-400 sm:hidden">/tienda/</span>
            <input value={c.slug} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} className="h-11 min-w-0 flex-1 bg-transparent font-semibold outline-none" />
          </div>
          <Btn variant="outline" className="w-11 px-0" onClick={() => { navigator.clipboard.writeText(url); toast("Enlace copiado"); }}><Copy className="h-4 w-4" /></Btn>
          <a href={url} target="_blank" rel="noreferrer"><Btn variant="outline" className="w-11 px-0"><ExternalLink className="h-4 w-4" /></Btn></a>
        </div>
        {!c.publicado && <p className="mt-2 text-xs text-amber-700">Activa "Publicado" y guarda para que el enlace funcione.</p>}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-4">
          <h2 className="font-bold">Datos de la tienda</h2>
          <Field label="Nombre de la tienda"><Input value={c.nombre_tienda} onChange={(e) => set("nombre_tienda", e.target.value)} /></Field>
          <div className="grid grid-cols-[96px_1fr] gap-3">
            <Field label="Logo"><PhotoInput value={c.logo_url} onChange={(u) => set("logo_url", u)} label="Logo" className="h-24 w-24" /></Field>
            <Field label="Portada"><PhotoInput value={c.portada_url} onChange={(u) => set("portada_url", u)} label="Portada" className="h-24 w-full" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="WhatsApp"><Input type="tel" value={c.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="52 614…" /></Field>
            <Field label="SMS"><Input type="tel" value={c.sms} onChange={(e) => set("sms", e.target.value)} placeholder="Opcional" /></Field>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Diseño</p>
            <div className="grid grid-cols-5 gap-2">
              {Object.entries(TEMAS).map(([n, t]) => (
                <button key={n} onClick={() => set("diseno", n)} className={cn("rounded-xl p-1 text-center transition", c.diseno === n ? "ring-2 ring-slate-900" : "ring-1 ring-slate-200")}>
                  <span className={cn("relative block h-12 rounded-lg bg-gradient-to-br", t.hero)}>{c.diseno === n && <Check className="absolute inset-0 m-auto h-5 w-5 text-white" />}</span>
                  <span className="mt-1 block text-[11px] font-semibold">{n}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            <Switch checked={c.mostrar_precios} onChange={(v) => set("mostrar_precios", v)} label="Mostrar precios" />
            <Switch checked={c.mostrar_stock} onChange={(v) => set("mostrar_stock", v)} label="Mostrar stock exacto" desc="Si está apagado solo dice Disponible / Agotado" />
            <Switch checked={c.publicado} onChange={(v) => set("publicado", v)} label="Publicado" desc="Cualquiera con el enlace puede ver tu tienda" />
          </div>
          <Btn className="w-full" onClick={() => guardar()} loading={saving}>Guardar catálogo</Btn>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Productos ({publicados.length} publicados)</h2>
          </div>
          {productos.loading ? <Spinner /> : !productos.items.length ? (
            <Empty icon={Package} title="Sin productos" text="Agrégalos en Inventario y márcalos para el catálogo." />
          ) : (
            <div className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto">
              {productos.items.map((p) => (
                <div key={p.id} className="flex items-center gap-3 py-2.5">
                  <span className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-slate-100">{p.foto_url && <img src={p.foto_url} alt="" className="h-full w-full object-cover" />}</span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.nombre}</p><p className="text-xs text-slate-500">{money(p.precio_usd)} · {p.stock ?? 0} pzas</p></div>
                  <button onClick={() => setExportar(p)} title="Exportar imagen" className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600"><ImageDown className="h-4 w-4" /></button>
                  <button onClick={() => togglePub(p)} className={cn("relative h-7 w-12 shrink-0 rounded-full transition", p.publicado_en_catalogo ? "bg-green-500" : "bg-slate-200")} aria-label="Publicar">
                    <span className={cn("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all", p.publicado_en_catalogo ? "left-[22px]" : "left-0.5")} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      <ExportarImagen p={exportar} c={c} onClose={() => setExportar(null)} />
    </div>
  );
}

/** Genera una imagen 1080×1080 del producto para postear. */
function ExportarImagen({ p, c, onClose }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  if (!p) return null;
  const t = tema(c.diseno);
  const descargar = async () => {
    setBusy(true);
    try {
      const { toPng } = await import("html-to-image");
      const data = await toPng(ref.current, { width: 1080, height: 1080, pixelRatio: 1, cacheBust: true, style: { transform: "none" } });
      const a = document.createElement("a");
      a.href = data; a.download = `${slugify(p.nombre) || "producto"}-1080.png`; a.click();
      toast("Imagen lista");
    } catch (e) { toastError(e, "No se pudo generar (¿la foto bloquea descargas?)"); } finally { setBusy(false); }
  };
  return (
    <Sheet open onClose={onClose} title="Imagen para publicar (1080×1080)" footer={<Btn className="w-full" variant="violet" onClick={descargar} loading={busy}><ImageDown className="h-4 w-4" /> Descargar PNG</Btn>}>
      <div className="mx-auto overflow-hidden rounded-2xl" style={{ width: 324, height: 324 }}>
        <div style={{ width: 1080, height: 1080, transform: "scale(0.3)", transformOrigin: "top left" }}>
          <div ref={ref} style={{ width: 1080, height: 1080, background: `linear-gradient(135deg, ${t.hex[0]}, ${t.hex[1]})`, fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif", position: "relative", overflow: "hidden", color: "#fff" }}>
            <div style={{ position: "absolute", top: 70, left: 70, right: 70, bottom: 260, borderRadius: 48, background: "#fff", overflow: "hidden", boxShadow: "0 40px 80px rgba(0,0,0,.25)" }}>
              {p.foto_url ? <img src={p.foto_url} crossOrigin="anonymous" alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : <div style={{ display: "grid", placeItems: "center", height: "100%", color: "#cbd5e1", fontSize: 120 }}>📦</div>}
            </div>
            <div style={{ position: "absolute", left: 80, right: 80, bottom: 70, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 30, fontWeight: 700, opacity: 0.85, textTransform: "uppercase", letterSpacing: 4 }}>{p.marca || c.nombre_tienda}</div>
                <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.05, marginTop: 8, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{p.nombre}</div>
              </div>
              {c.mostrar_precios && <div style={{ background: "#fff", color: t.hex[0], borderRadius: 999, padding: "18px 40px", fontSize: 64, fontWeight: 900, whiteSpace: "nowrap" }}>{money(p.precio_usd)}</div>}
            </div>
            <div style={{ position: "absolute", top: 100, right: 100, background: "rgba(0,0,0,.55)", borderRadius: 999, padding: "12px 28px", fontSize: 28, fontWeight: 800 }}>{c.nombre_tienda}</div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-slate-500">Lista para Instagram, Marketplace o estados de WhatsApp.</p>
    </Sheet>
  );
}
