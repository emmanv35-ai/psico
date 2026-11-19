import { useState } from "react";
import { Settings, KeyRound, MessageCircle, Building2, LayoutGrid, Sparkles, Eye, EyeOff } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { ETAPAS, MENSAJES_DEFAULT, useApp } from "@/lib/store";
import { Btn, Card, Field, Input, PageHeader, Switch, Textarea, toast, toastError } from "@/components/ui";

function Seccion({ icon: I, title, children }) {
  return (
    <Card className="p-5">
      <h2 className="mb-4 flex items-center gap-2 font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-green-50 text-green-600"><I className="h-4 w-4" /></span>{title}</h2>
      {children}
    </Card>
  );
}

export default function Config() {
  const { config, guardarConfig, user } = useApp();
  const [neg, setNeg] = useState({ nombre_negocio: config.nombre_negocio || "", ciudad: config.ciudad || "", whatsapp: config.whatsapp || "", meta_mensual_usd: config.meta_mensual_usd ?? "" });
  const [msgs, setMsgs] = useState({ ...MENSAJES_DEFAULT, ...(config.mensajes_whatsapp || {}) });
  const [apify, setApify] = useState("");
  const [verKey, setVerKey] = useState(false);
  const [pw, setPw] = useState({ actual: "", nueva: "" });
  const [saving, setSaving] = useState("");

  const guardar = async (clave, cambios, ok = "Guardado") => {
    setSaving(clave);
    try { await guardarConfig(cambios); toast(ok); } catch (e) { toastError(e); } finally { setSaving(""); }
  };

  const cambiarPw = async () => {
    if (pw.nueva.length < 8) return toast("La nueva contraseña debe tener al menos 8 caracteres", "error");
    setSaving("pw");
    try {
      await base44.auth.changePassword({ userId: user.id, currentPassword: pw.actual, newPassword: pw.nueva });
      setPw({ actual: "", nueva: "" }); toast("Contraseña actualizada");
    } catch (e) { toastError(e, "No se pudo cambiar la contraseña"); } finally { setSaving(""); }
  };

  const key = config.apify_api_key || "";
  const mascara = key ? `${key.slice(0, 10)}••••••••${key.slice(-4)}` : "";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader title="Configuración" subtitle={user?.email} icon={Settings} />

      <Seccion icon={Building2} title="Datos del negocio">
        <div className="space-y-3">
          <Field label="Nombre del negocio" hint="Aparece en el menú, en Inicio y en tus imágenes"><Input value={neg.nombre_negocio} onChange={(e) => setNeg({ ...neg, nombre_negocio: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ciudad"><Input value={neg.ciudad} onChange={(e) => setNeg({ ...neg, ciudad: e.target.value })} placeholder="Chihuahua" /></Field>
            <Field label="WhatsApp"><Input type="tel" value={neg.whatsapp} onChange={(e) => setNeg({ ...neg, whatsapp: e.target.value })} placeholder="52 614…" /></Field>
          </div>
          <Field label="Meta mensual de revenue (USD)" hint="Se muestra como barra de progreso en Inicio">
            <Input type="number" inputMode="decimal" min="0" value={neg.meta_mensual_usd} onChange={(e) => setNeg({ ...neg, meta_mensual_usd: e.target.value })} />
          </Field>
          <Btn className="w-full" loading={saving === "neg"} onClick={() => guardar("neg", { ...neg, nombre_negocio: neg.nombre_negocio.trim() || "Mi Negocio", meta_mensual_usd: Number(neg.meta_mensual_usd) || 0 })}>Guardar datos</Btn>
        </div>
      </Seccion>

      <Seccion icon={MessageCircle} title="Mensajes de WhatsApp por etapa">
        <p className="mb-3 text-sm text-slate-500">Usa <code className="rounded bg-slate-100 px-1.5 py-0.5 text-violet-700">{"{name}"}</code> para insertar el nombre del contacto.</p>
        <div className="space-y-3">
          {ETAPAS.map((e) => (
            <Field key={e} label={e}><Textarea className="min-h-[64px] text-sm" value={msgs[e] || ""} onChange={(ev) => setMsgs({ ...msgs, [e]: ev.target.value })} /></Field>
          ))}
          <div className="flex gap-2">
            <Btn variant="outline" onClick={() => setMsgs({ ...MENSAJES_DEFAULT })}>Restaurar</Btn>
            <Btn className="flex-1" loading={saving === "msgs"} onClick={() => guardar("msgs", { mensajes_whatsapp: msgs })}>Guardar mensajes</Btn>
          </div>
        </div>
      </Seccion>

      <Seccion icon={Sparkles} title="API Key de Apify">
        <p className="mb-3 text-sm text-slate-500">Para <b>Analizar contenido</b>. Solo tu cuenta puede leerla, y las búsquedas se hacen desde el servidor, así que nunca se envía desde tu navegador a Apify. Consíguela en console.apify.com → Settings → Integrations.</p>
        {key && <p className="mb-3 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-700">Guardada: <span className="font-mono">{mascara}</span></p>}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input type={verKey ? "text" : "password"} autoComplete="off" value={apify} onChange={(e) => setApify(e.target.value)} placeholder={key ? "Pegar una nueva para reemplazar" : "apify_api_…"} className="pr-10 font-mono text-sm" />
            <button type="button" onClick={() => setVerKey(!verKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{verKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
          <Btn loading={saving === "apify"} disabled={!apify.trim()} onClick={async () => { await guardar("apify", { apify_api_key: apify.trim() }, "API Key guardada"); setApify(""); }}>Guardar</Btn>
        </div>
        {key && <button className="mt-2 text-xs font-semibold text-red-600" onClick={() => guardar("apify", { apify_api_key: "" }, "API Key eliminada")}>Eliminar API Key</button>}
      </Seccion>

      <Seccion icon={LayoutGrid} title="Módulos">
        <div className="divide-y divide-slate-100">
          <Switch checked={config.modulo_mapa !== false} onChange={(v) => guardar("mod", { modulo_mapa: v })} label="Mapa" desc="Pins de tus entregas y contactos" />
          <Switch checked={config.modulo_catalogo !== false} onChange={(v) => guardar("mod", { modulo_catalogo: v })} label="Catálogo" desc="Tienda pública compartible" />
        </div>
      </Seccion>

      <Seccion icon={KeyRound} title="Cambiar contraseña">
        <div className="space-y-3">
          <Field label="Contraseña actual"><Input type="password" autoComplete="current-password" value={pw.actual} onChange={(e) => setPw({ ...pw, actual: e.target.value })} /></Field>
          <Field label="Nueva contraseña"><Input type="password" autoComplete="new-password" value={pw.nueva} onChange={(e) => setPw({ ...pw, nueva: e.target.value })} /></Field>
          <Btn variant="dark" className="w-full" loading={saving === "pw"} disabled={!pw.actual || !pw.nueva} onClick={cambiarPw}>Cambiar contraseña</Btn>
        </div>
      </Seccion>
    </div>
  );
}
