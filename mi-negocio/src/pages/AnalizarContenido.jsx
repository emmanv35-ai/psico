import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Search, Eye, MessageCircle, Heart, Bookmark, BookmarkCheck, ExternalLink, Trash2, ImageOff, Instagram, Music2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { E, useApp, useEntity } from "@/lib/store";
import { Btn, Card, Empty, Input, PageHeader, Segmented, Spinner, toast, toastError } from "@/components/ui";
import { cn, compact } from "@/lib/utils";

export default function AnalizarContenido() {
  const { config } = useApp();
  const guardados = useEntity("ContenidoGuardado", "-guardado_el", 500);
  const [tab, setTab] = useState("buscar");
  const [plataforma, setPlataforma] = useState("Instagram");
  const [tipo, setTipo] = useState("usuario");
  const [termino, setTermino] = useState("");
  const [orden, setOrden] = useState("vistas");
  const [resultados, setResultados] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const buscar = async (e) => {
    e?.preventDefault();
    if (!termino.trim()) return;
    setCargando(true); setError(""); setResultados(null);
    try {
      const r = await base44.functions.invoke("apify-buscar", { plataforma, tipo, termino, limite: 24 });
      setResultados(r.data.resultados || []);
    } catch (err) {
      setError(err?.response?.data?.error || "No se pudo completar la búsqueda. Intenta de nuevo.");
    } finally { setCargando(false); }
  };

  const urlsGuardadas = new Set(guardados.items.map((g) => g.url));
  const guardar = async (it) => {
    try {
      const r = await E.ContenidoGuardado.create({ ...it, guardado_el: new Date().toISOString() });
      guardados.setItems((xs) => [r, ...xs]); toast("Guardado en tu biblioteca");
    } catch (e) { toastError(e); }
  };
  const quitar = async (g) => {
    guardados.setItems((xs) => xs.filter((x) => x.id !== g.id));
    try { await E.ContenidoGuardado.delete(g.id); } catch (e) { toastError(e); guardados.reload(); }
  };

  const ordenar = (l) => [...l].sort((a, b) => (Number(b[orden]) || 0) - (Number(a[orden]) || 0));
  const lista = useMemo(() => ordenar(tab === "buscar" ? resultados || [] : guardados.items), [tab, resultados, guardados.items, orden]); // eslint-disable-line

  return (
    <div>
      <PageHeader title="Analizar contenido" subtitle="Encuentra lo viral y guárdalo para replicarlo" icon={Sparkles} />
      <Segmented className="mb-4 max-w-sm" value={tab} onChange={setTab} options={[{ value: "buscar", label: "Buscar" }, { value: "guardados", label: `Guardados (${guardados.items.length})` }]} />

      {tab === "buscar" && (
        <>
          {!config?.apify_api_key && (
            <div className="mb-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
              Para buscar necesitas tu <b>API Key de Apify</b>. <Link to="/config" className="font-bold underline">Agrégala en Configuración</Link>.
            </div>
          )}
          <Card className="mb-4 p-4">
            <form onSubmit={buscar} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {[["Instagram", Instagram], ["TikTok", Music2]].map(([p, I]) => (
                  <button type="button" key={p} onClick={() => setPlataforma(p)}
                    className={cn("flex h-12 items-center justify-center gap-2 rounded-xl border font-bold transition",
                      plataforma === p ? (p === "Instagram" ? "border-transparent bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 text-white" : "border-transparent bg-slate-900 text-white") : "border-slate-200 bg-white text-slate-600")}>
                    <I className="h-5 w-5" />{p}
                  </button>
                ))}
              </div>
              <Segmented value={tipo} onChange={setTipo} options={[{ value: "usuario", label: "@ Usuario" }, { value: "hashtag", label: "# Hashtag" }]} />
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">{tipo === "usuario" ? "@" : "#"}</span>
                  <Input value={termino} onChange={(e) => setTermino(e.target.value)} placeholder={tipo === "usuario" ? "nombredeusuario" : "perfumes"} className="pl-8" autoCapitalize="off" />
                </div>
                <Btn type="submit" variant="violet" loading={cargando} disabled={!termino.trim()}><Search className="h-4 w-4" /> Buscar</Btn>
              </div>
            </form>
          </Card>
        </>
      )}

      {(lista.length > 0) && (
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-slate-500">{lista.length} resultados</p>
          <Segmented className="w-60" value={orden} onChange={setOrden} options={[{ value: "vistas", label: "Por vistas" }, { value: "comentarios", label: "Por comentarios" }]} />
        </div>
      )}

      {cargando && <div className="text-center"><Spinner /><p className="-mt-6 text-sm text-slate-500">Consultando {plataforma}… puede tardar hasta un minuto.</p></div>}
      {error && <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      {tab === "buscar" && resultados && !resultados.length && !cargando && <Empty icon={Search} title="Sin resultados" text="Revisa que el usuario o hashtag exista y sea público." />}
      {tab === "guardados" && (guardados.loading ? <Spinner /> : !guardados.items.length && <Empty icon={Bookmark} title="Tu biblioteca está vacía" text="Guarda los posts que quieras replicar desde la pestaña Buscar." />)}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {lista.map((it) => {
          const enBiblio = tab === "guardados" || urlsGuardadas.has(it.url);
          return (
            <Card key={it.id || it.url} className="flex flex-col overflow-hidden">
              <a href={it.url} target="_blank" rel="noreferrer" className="relative block aspect-[4/5] bg-slate-100">
                <Thumb src={it.thumbnail_url} />
                <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">{it.plataforma}</span>
                <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/50 text-white"><ExternalLink className="h-3.5 w-3.5" /></span>
              </a>
              <div className="flex flex-1 flex-col p-3">
                {it.autor && <p className="truncate text-xs font-bold text-violet-700">@{it.autor}</p>}
                <p className="line-clamp-2 text-xs text-slate-600">{it.caption || "Sin descripción"}</p>
                <div className="mt-2 grid grid-cols-3 gap-1 text-[11px] font-bold text-slate-700">
                  <span className={cn("flex items-center gap-1", orden === "vistas" && "text-green-600")}><Eye className="h-3.5 w-3.5" />{it.vistas ? compact(it.vistas) : "—"}</span>
                  <span className={cn("flex items-center gap-1", orden === "comentarios" && "text-green-600")}><MessageCircle className="h-3.5 w-3.5" />{compact(it.comentarios)}</span>
                  <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" />{compact(it.likes)}</span>
                </div>
                <div className="mt-auto pt-3">
                  {tab === "guardados" ? (
                    <Btn size="sm" variant="danger" className="w-full" onClick={() => quitar(it)}><Trash2 className="h-4 w-4" /> Quitar</Btn>
                  ) : (
                    <Btn size="sm" variant={enBiblio ? "soft" : "outline"} className="w-full" disabled={enBiblio} onClick={() => guardar(it)}>
                      {enBiblio ? <><BookmarkCheck className="h-4 w-4" /> Guardado</> : <><Bookmark className="h-4 w-4" /> Guardar</>}
                    </Btn>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Thumb({ src }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <span className="absolute inset-0 grid place-items-center text-slate-300"><ImageOff className="h-8 w-8" /></span>;
  return <img src={src} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setErr(true)} className="h-full w-full object-cover" />;
}
