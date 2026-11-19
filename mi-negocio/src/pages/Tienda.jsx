import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { MessageCircle, MessageSquare, Package, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { tema } from "@/lib/temas";
import { cn, money, normaliza, smsLink, waLink } from "@/lib/utils";

export default function Tienda() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [cat, setCat] = useState("Todo");
  const [q, setQ] = useState("");

  useEffect(() => {
    base44.functions.invoke("tienda-publica", { slug })
      .then((r) => { setData(r.data); document.title = r.data?.tienda?.nombre_tienda || "Tienda"; })
      .catch((e) => setError(e?.response?.data?.error || "No se pudo cargar la tienda."));
  }, [slug]);

  const cats = useMemo(() => ["Todo", ...new Set((data?.productos || []).map((p) => p.categoria).filter(Boolean))], [data]);
  const lista = (data?.productos || []).filter((p) => (cat === "Todo" || p.categoria === cat) && (!q || normaliza(`${p.nombre} ${p.marca}`).includes(normaliza(q))));

  if (error) return <div className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center"><div><Package className="mx-auto mb-3 h-10 w-10 text-slate-300" /><p className="font-bold">{error}</p></div></div>;
  if (!data) return <div className="grid min-h-screen place-items-center"><div className="h-8 w-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-slate-600" /></div>;

  const { tienda: t } = data;
  const th = tema(t.diseno);
  const msg = (p) => `¡Hola! Me interesa: ${p.nombre}${p.precio_usd != null ? ` (${money(p.precio_usd)})` : ""}. ¿Está disponible?`;

  return (
    <div className={cn("min-h-screen pb-10", th.bg)}>
      <header className={cn("relative h-48 bg-gradient-to-br sm:h-64", th.hero)}>
        {t.portada_url && <img src={t.portada_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </header>
      <div className="mx-auto -mt-14 max-w-5xl px-4">
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
          <div className={cn("grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-3xl text-3xl font-black text-white shadow-xl ring-4 ring-white bg-gradient-to-br", th.hero)}>
            {t.logo_url ? <img src={t.logo_url} alt="" className="h-full w-full object-cover" /> : t.nombre_tienda?.[0]}
          </div>
          <div className="sm:pt-16">
            <h1 className={cn("text-2xl font-black sm:text-3xl", th.text)}>{t.nombre_tienda}</h1>
            <p className={cn("text-sm font-medium", th.sub)}>{data.productos.length} productos</p>
          </div>
        </div>
        <div className="mt-5 flex gap-2">
          {t.whatsapp && <a href={waLink(t.whatsapp, "¡Hola! Vi tu catálogo 👋")} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-bold text-white"><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
          {t.sms && <a href={smsLink(t.sms, "¡Hola! Vi tu catálogo")} className={cn("inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold", th.btn)}><MessageSquare className="h-4 w-4" /> SMS</a>}
        </div>

        <div className="relative mt-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="h-11 w-full rounded-xl border border-black/5 bg-white pl-10 pr-3 text-slate-900 outline-none" />
        </div>
        {cats.length > 2 && (
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
            {cats.map((c) => <button key={c} onClick={() => setCat(c)} className={cn("whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold", cat === c ? th.btn : th.chip)}>{c}</button>)}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {lista.map((p) => (
            <div key={p.id} className={cn("flex flex-col overflow-hidden rounded-2xl shadow-sm", th.card)}>
              <div className="relative aspect-square bg-slate-100">
                {p.foto_url ? <img src={p.foto_url} alt={p.nombre} loading="lazy" className="h-full w-full object-cover" /> : <Package className="absolute inset-0 m-auto h-10 w-10 text-slate-300" />}
                <span className={cn("absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-bold", p.disponible ? "bg-white/90 text-green-700" : "bg-slate-900/80 text-white")}>
                  {!p.disponible ? "Agotado" : p.stock != null ? `${p.stock} disponibles` : "Disponible"}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-3">
                {p.marca && <p className={cn("text-[11px] font-bold uppercase tracking-wide", th.sub)}>{p.marca}</p>}
                <p className={cn("line-clamp-2 text-sm font-bold leading-snug", th.text)}>{p.nombre}</p>
                {p.precio_usd != null && <p className={cn("tabular mt-1 text-lg font-black", th.text)}>{money(p.precio_usd)}</p>}
                <div className="mt-auto flex gap-1.5 pt-3">
                  {t.whatsapp && <a href={waLink(t.whatsapp, msg(p))} target="_blank" rel="noreferrer" className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] text-xs font-bold text-white"><MessageCircle className="h-4 w-4" /> Comprar</a>}
                  {t.sms && <a href={smsLink(t.sms, msg(p))} className={cn("grid h-9 w-9 place-items-center rounded-xl", th.chip)} aria-label="SMS"><MessageSquare className="h-4 w-4" /></a>}
                </div>
              </div>
            </div>
          ))}
        </div>
        {!lista.length && <p className={cn("py-16 text-center", th.sub)}>No hay productos por aquí.</p>}
      </div>
    </div>
  );
}
