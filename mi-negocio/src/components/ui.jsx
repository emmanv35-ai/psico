import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Card({ className, ...p }) {
  return <div className={cn("card", className)} {...p} />;
}

const VARIANTS = {
  primary: "bg-green-500 text-white hover:bg-green-600 shadow-sm shadow-green-500/30",
  violet: "bg-violet-600 text-white hover:bg-violet-700 shadow-sm shadow-violet-600/30",
  dark: "bg-slate-900 text-white hover:bg-slate-800",
  outline: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
  ghost: "text-slate-600 hover:bg-slate-100",
  soft: "bg-green-50 text-green-700 hover:bg-green-100",
  danger: "bg-red-50 text-red-600 hover:bg-red-100",
};
const SIZES = { sm: "h-9 px-3 text-sm", md: "h-11 px-4 text-sm", lg: "h-14 px-6 text-base", icon: "h-10 w-10" };

export function Btn({ variant = "primary", size = "md", className, loading, children, ...p }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50",
        VARIANTS[variant], SIZES[size], className
      )}
      disabled={loading || p.disabled}
      {...p}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

const field = "w-full rounded-xl border border-slate-200 bg-white px-3.5 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-500 transition";

export const Input = ({ className, ...p }) => <input className={cn(field, "h-11", className)} {...p} />;
export const Textarea = ({ className, ...p }) => <textarea className={cn(field, "py-2.5 min-h-[88px]", className)} {...p} />;
export function Select({ className, options = [], placeholder, ...p }) {
  return (
    <select className={cn(field, "h-11 pr-8 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2364748b%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-no-repeat bg-[right_0.9rem_center]", className)} {...p}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => {
        const v = typeof o === "string" ? o : o.value;
        const l = typeof o === "string" ? o : o.label;
        return <option key={v} value={v}>{l}</option>;
      })}
    </select>
  );
}

export function Field({ label, hint, children, className }) {
  return (
    <label className={cn("block", className)}>
      {label && <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>}
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, label, desc }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 py-2 text-left">
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        {desc && <span className="block text-xs text-slate-500">{desc}</span>}
      </span>
      <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition", checked ? "bg-green-500" : "bg-slate-200")}>
        <span className={cn("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  );
}

export function Badge({ className, tone = "slate", ...p }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-green-100 text-green-700",
    violet: "bg-violet-100 text-violet-700",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-700",
    blue: "bg-sky-100 text-sky-700",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)} {...p} />;
}

export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cn("flex gap-1 overflow-x-auto no-scrollbar rounded-xl bg-slate-100 p-1", className)}>
      {options.map((o) => {
        const v = typeof o === "string" ? o : o.value;
        const l = typeof o === "string" ? o : o.label;
        return (
          <button
            key={v}
            onClick={() => onChange(v)}
            className={cn("whitespace-nowrap flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition",
              value === v ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700")}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function Chips({ value, onChange, options }) {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
      {options.map((o) => {
        const v = typeof o === "string" ? o : o.value;
        const l = typeof o === "string" ? o : o.label;
        return (
          <button key={v} onClick={() => onChange(v)}
            className={cn("whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition",
              value === v ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300")}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function Sheet({ open, onClose, title, children, footer, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cn("animate-sheet relative flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl", wide ? "sm:max-w-2xl" : "sm:max-w-lg")}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Cerrar"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-slate-100 px-5 py-3 pb-[calc(env(safe-area-inset-bottom)+.75rem)]">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function PageHeader({ title, subtitle, action, icon: Icon }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {Icon && <div className="hidden sm:grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-sm"><Icon className="h-5 w-5" /></div>}
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white/60 px-6 py-12 text-center">
      {Icon && <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Icon className="h-6 w-6" /></div>}
      <p className="font-semibold text-slate-800">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const Spinner = ({ className }) => (
  <div className={cn("flex justify-center py-12", className)}>
    <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-slate-200 border-t-green-500" />
  </div>
);

// Toast mínimo global
let push;
export function Toaster() {
  const [items, setItems] = useState([]);
  push = (t) => {
    const id = Math.random();
    setItems((x) => [...x, { id, ...t }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), t.ms || 2600);
  };
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[2000] flex flex-col items-center gap-2 px-4">
      {items.map((t) => (
        <div key={t.id} className={cn("animate-rise pointer-events-auto flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold shadow-lg",
          t.tone === "error" ? "bg-red-600 text-white" : "bg-slate-900 text-white")}>
          {t.tone !== "error" && <Check className="h-4 w-4 text-green-400" />}
          {t.text}
        </div>
      ))}
    </div>,
    document.body
  );
}
export const toast = (text, tone) => push?.({ text, tone });
export const toastError = (e, fallback = "Algo salió mal") =>
  push?.({ text: e?.response?.data?.error || e?.message || fallback, tone: "error", ms: 4000 });

export function Stat({ label, value, icon: Icon, tone = "green", sub }) {
  const tones = {
    green: "bg-green-50 text-green-600",
    violet: "bg-violet-50 text-violet-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-sky-50 text-sky-600",
    red: "bg-red-50 text-red-600",
  };
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        {Icon && <div className={cn("grid h-10 w-10 place-items-center rounded-xl", tones[tone])}><Icon className="h-5 w-5" /></div>}
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500">{label}</p>
          <p className="tabular text-xl font-extrabold text-slate-900">{value}</p>
          {sub && <p className="text-xs text-slate-500">{sub}</p>}
        </div>
      </div>
    </Card>
  );
}
