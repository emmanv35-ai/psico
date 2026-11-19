import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const money = (n) => usd.format(Number(n) || 0);
export const moneyRound = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(n) || 0);
export const num = (n) => new Intl.NumberFormat("es-MX").format(Number(n) || 0);
export const compact = (n) => new Intl.NumberFormat("es-MX", { notation: "compact", maximumFractionDigits: 1 }).format(Number(n) || 0);

export const fechaLarga = (d = new Date()) => {
  const s = new Date(d).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const fechaCorta = (d) =>
  d ? new Date(d).toLocaleDateString("es-MX", { day: "numeric", month: "short" }) : "";
export const fechaHora = (d) =>
  d ? new Date(d).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
export const mesNombre = (d = new Date()) => new Date(d).toLocaleDateString("es-MX", { month: "long" });

export const inicioDia = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const inicioSemana = (d = new Date()) => { const x = inicioDia(d); const dow = (x.getDay() + 6) % 7; x.setDate(x.getDate() - dow); return x; };
export const inicioMes = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
export const inicioMesAnterior = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() - 1, 1);

export const fechaDe = (m) => new Date(m.fecha || m.created_date);
export const entre = (d, a, b) => d >= a && (!b || d < b);

export const toLocalInput = (d) => {
  const x = d ? new Date(d) : new Date();
  const off = x.getTimezoneOffset();
  return new Date(x.getTime() - off * 60000).toISOString().slice(0, 16);
};

export const soloDigitos = (s) => String(s || "").replace(/\D/g, "");
export const waLink = (tel, texto = "") => {
  const t = soloDigitos(tel);
  return `https://wa.me/${t}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
};
export const smsLink = (tel, texto = "") => `sms:${soloDigitos(tel)}${texto ? `?&body=${encodeURIComponent(texto)}` : ""}`;

export const slugify = (s) =>
  String(s || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

export const sum = (arr, f) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
export const pct = (a, b) => (b > 0 ? ((a - b) / b) * 100 : a > 0 ? 100 : 0);
export const normaliza = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const coincide = (texto, q) => normaliza(texto).includes(normaliza(q));
