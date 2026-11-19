import { useState } from "react";
import { TrendingUp, Package, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useApp } from "@/lib/store";
import { Btn, Field, Input, Segmented } from "@/components/ui";

const msg = (e) => e?.response?.data?.message || e?.response?.data?.detail || e?.response?.data?.error || e?.message || "Error";

export default function Login() {
  const { recargar } = useApp();
  const [modo, setModo] = useState("entrar"); // entrar | crear | verificar | olvide
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const run = async (fn) => {
    setLoading(true); setError(""); setInfo("");
    try { await fn(); } catch (e) { setError(msg(e)); } finally { setLoading(false); }
  };

  const entrar = () => run(async () => {
    await base44.auth.loginViaEmailPassword(email.trim(), pass);
    await recargar();
  });
  const crear = () => run(async () => {
    await base44.auth.register({ email: email.trim(), password: pass });
    setModo("verificar");
    setInfo("Te enviamos un código a tu correo.");
  });
  const verificar = () => run(async () => {
    await base44.auth.verifyOtp({ email: email.trim(), otpCode: otp.trim() });
    await base44.auth.loginViaEmailPassword(email.trim(), pass);
    await recargar();
  });
  const olvide = () => run(async () => {
    await base44.auth.resetPasswordRequest(email.trim());
    setInfo("Si el correo existe, te llegará un enlace para cambiar tu contraseña.");
  });

  const submit = (e) => {
    e.preventDefault();
    ({ entrar, crear, verificar, olvide })[modo]();
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-500 via-green-600 to-violet-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-violet-400/30 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/20 text-2xl font-black backdrop-blur">$</div>
          <span className="text-2xl font-extrabold">Mi Negocio</span>
        </div>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight">Tus ventas, clientes e inventario<br />en un solo lugar.</h2>
          <div className="mt-8 space-y-4 text-white/90">
            {[[TrendingUp, "Mira tu revenue del mes en tiempo real"], [Users, "Contactos de Marketplace, IG y WhatsApp"], [Package, "Inventario que se descuenta solo"]].map(([I, t]) => (
              <div key={t} className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15"><I className="h-5 w-5" /></span>{t}</div>
            ))}
          </div>
        </div>
        <p className="relative text-sm text-white/60">Hecho para vendedores independientes.</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div className="lg:hidden mb-2 flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-green-400 to-emerald-600 text-2xl font-black text-white">$</div>
            <span className="text-2xl font-extrabold">Mi Negocio</span>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">
              {modo === "entrar" ? "Bienvenido de vuelta" : modo === "crear" ? "Crea tu cuenta" : modo === "verificar" ? "Verifica tu correo" : "Recupera tu acceso"}
            </h1>
            <p className="text-sm text-slate-500">Cada cuenta tiene su negocio separado y privado.</p>
          </div>

          {(modo === "entrar" || modo === "crear") && (
            <Segmented value={modo} onChange={(v) => { setModo(v); setError(""); setInfo(""); }} options={[{ value: "entrar", label: "Entrar" }, { value: "crear", label: "Crear cuenta" }]} />
          )}

          <Field label="Email">
            <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" disabled={modo === "verificar"} />
          </Field>
          {(modo === "entrar" || modo === "crear") && (
            <Field label="Contraseña">
              <Input type="password" autoComplete={modo === "crear" ? "new-password" : "current-password"} required minLength={6} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" />
            </Field>
          )}
          {modo === "verificar" && (
            <Field label="Código de verificación">
              <Input inputMode="numeric" required value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" className="tracking-[.4em] text-center text-lg font-bold" />
            </Field>
          )}

          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {info && <p className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-700">{info}</p>}

          <Btn type="submit" size="lg" className="w-full" loading={loading}>
            {modo === "entrar" ? "Entrar" : modo === "crear" ? "Crear cuenta" : modo === "verificar" ? "Verificar y entrar" : "Enviar enlace"}
          </Btn>

          <div className="flex justify-between text-sm">
            {modo === "entrar" && <button type="button" className="font-semibold text-violet-700" onClick={() => setModo("olvide")}>¿Olvidaste tu contraseña?</button>}
            {modo === "verificar" && <button type="button" className="font-semibold text-violet-700" onClick={() => run(async () => { await base44.auth.resendOtp(email.trim()); setInfo("Código reenviado."); })}>Reenviar código</button>}
            {(modo === "olvide" || modo === "verificar") && <button type="button" className="font-semibold text-slate-500" onClick={() => setModo("entrar")}>Volver</button>}
          </div>
        </form>
      </div>
    </div>
  );
}
