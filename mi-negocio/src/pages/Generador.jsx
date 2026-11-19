import { useState } from "react";
import { Wand2, Copy, RefreshCw, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useApp, useEntity } from "@/lib/store";
import { Btn, Card, Field, Input, PageHeader, Segmented, Select, Textarea, toast, toastError } from "@/components/ui";

const SCHEMA_UNO = { type: "object", properties: { titulo: { type: "string" }, descripcion: { type: "string" } }, required: ["titulo", "descripcion"] };

export default function Generador() {
  const { config } = useApp();
  const productos = useEntity("Producto");
  const [pid, setPid] = useState("");
  const [f, setF] = useState({ producto: "", caracteristicas: "", precio: "" });
  const [idioma, setIdioma] = useState("es");
  const [res, setRes] = useState(null);
  const [cargando, setCargando] = useState(false);

  const elegir = (id) => {
    setPid(id);
    const p = productos.items.find((x) => x.id === id);
    if (p) setF({ producto: [p.marca, p.nombre, p.modelo].filter(Boolean).join(" "), caracteristicas: [p.categoria, p.modelo && `Modelo ${p.modelo}`].filter(Boolean).join(". "), precio: p.precio_usd ?? "" });
  };

  const generar = async () => {
    if (!f.producto.trim()) return toast("Escribe o elige un producto", "error");
    setCargando(true);
    const idiomas = idioma === "ambos" ? ["es", "en"] : [idioma];
    const ciudad = config?.ciudad ? ` La entrega es en ${config.ciudad}.` : "";
    const prompt = `Eres experto en ventas por Facebook Marketplace. Escribe un anuncio para:
Producto: ${f.producto}
Características: ${f.caracteristicas || "—"}
Precio: ${f.precio ? `$${f.precio} USD` : "no especificado"}${ciudad}

Reglas:
- "titulo": máximo 80 caracteres, llamativo, con las palabras clave que la gente busca (marca, modelo, tamaño/talla, "original", "nuevo" si aplica). Sin emojis excesivos, sin MAYÚSCULAS completas, sin hashtags.
- "descripcion": 90-160 palabras. Beneficios concretos, para quién es (ideal para regalo, uso diario…), detalles clave en viñetas cortas con emojis discretos, y cierre con llamado a la acción para escribir por WhatsApp${config?.whatsapp ? ` al ${config.whatsapp}` : ""}.
- No inventes datos técnicos que no estén en la información. No menciones envío gratis ni garantías si no se indicaron.
${idiomas.length === 2 ? 'Devuelve "es" (en español latino natural) y "en" (en inglés natural de EE. UU.), cada uno con "titulo" y "descripcion".' : `Escribe en ${idiomas[0] === "es" ? "español latino natural" : "inglés natural de EE. UU."}.`}`;
    try {
      const out = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: idiomas.length === 2 ? { type: "object", properties: { es: SCHEMA_UNO, en: SCHEMA_UNO }, required: ["es", "en"] } : SCHEMA_UNO,
      });
      const data = typeof out === "string" ? JSON.parse(out) : out;
      setRes(idiomas.length === 2 ? data : { [idiomas[0]]: data });
    } catch (e) { toastError(e, "No se pudo generar. Intenta de nuevo."); } finally { setCargando(false); }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Generador Marketplace" subtitle="Títulos y descripciones que venden" icon={Wand2} />
      <Card className="mb-5 space-y-4 p-5">
        <Field label="Desde tu inventario">
          <Select value={pid} onChange={(e) => elegir(e.target.value)} placeholder="Escribir a mano" options={productos.items.map((p) => ({ value: p.id, label: p.nombre }))} />
        </Field>
        <Field label="Producto *"><Input value={f.producto} onChange={(e) => setF({ ...f, producto: e.target.value })} placeholder="Ej. Perfume Dior Sauvage EDT 100ml" /></Field>
        <Field label="Características"><Textarea value={f.caracteristicas} onChange={(e) => setF({ ...f, caracteristicas: e.target.value })} placeholder="Original, sellado, aroma fresco amaderado, dura 8+ horas…" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Precio USD"><Input type="number" inputMode="decimal" value={f.precio} onChange={(e) => setF({ ...f, precio: e.target.value })} /></Field>
          <Field label="Idioma"><Segmented className="h-11" value={idioma} onChange={setIdioma} options={[{ value: "es", label: "ES" }, { value: "en", label: "EN" }, { value: "ambos", label: "Ambos" }]} /></Field>
        </div>
        <Btn size="lg" variant="violet" className="w-full" loading={cargando} onClick={generar}><Wand2 className="h-5 w-5" /> {res ? "Generar de nuevo" : "Generar"}</Btn>
      </Card>

      {res && (
        <div className="space-y-4">
          {Object.entries(res).map(([lang, r]) => (
            <Card key={lang} className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-700">{lang === "es" ? "Español" : "English"}</span>
                <button onClick={generar} disabled={cargando} className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800"><RefreshCw className={cargando ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Regenerar</button>
              </div>
              <Bloque label="Título" texto={r.titulo} grande />
              <Bloque label="Descripción" texto={r.descripcion} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Bloque({ label, texto, grande }) {
  const [ok, setOk] = useState(false);
  const copiar = () => { navigator.clipboard.writeText(texto || ""); setOk(true); toast(`${label} copiado`); setTimeout(() => setOk(false), 1500); };
  return (
    <div className="mb-3 rounded-2xl bg-slate-50 p-4">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}{grande && ` · ${(texto || "").length}/80`}</span>
        <Btn size="sm" variant={ok ? "soft" : "outline"} onClick={copiar}>{ok ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} Copiar</Btn>
      </div>
      <p className={grande ? "text-lg font-bold" : "whitespace-pre-line text-sm text-slate-700"}>{texto}</p>
    </div>
  );
}
