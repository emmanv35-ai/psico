// 5 diseños de tienda. Clases completas para que Tailwind las detecte.
export const TEMAS = {
  "Clásico": { bg: "bg-violet-50", hero: "from-violet-600 to-indigo-600", btn: "bg-violet-600 hover:bg-violet-700 text-white", card: "bg-white", text: "text-slate-900", sub: "text-slate-500", chip: "bg-violet-100 text-violet-700", hex: ["#7C3AED", "#4F46E5"] },
  Glamour: { bg: "bg-pink-50", hero: "from-pink-500 to-rose-500", btn: "bg-pink-500 hover:bg-pink-600 text-white", card: "bg-white", text: "text-slate-900", sub: "text-rose-400", chip: "bg-pink-100 text-pink-700", hex: ["#ec4899", "#f43f5e"] },
  "Élite": { bg: "bg-neutral-950", hero: "from-neutral-800 to-neutral-950", btn: "bg-white hover:bg-neutral-200 text-neutral-900", card: "bg-neutral-900 ring-1 ring-white/10", text: "text-white", sub: "text-neutral-400", chip: "bg-white/10 text-white", hex: ["#262626", "#0a0a0a"] },
  Fresh: { bg: "bg-emerald-50", hero: "from-green-500 to-emerald-600", btn: "bg-green-500 hover:bg-green-600 text-white", card: "bg-white", text: "text-slate-900", sub: "text-emerald-600", chip: "bg-green-100 text-green-700", hex: ["#22c55e", "#059669"] },
  Dorado: { bg: "bg-amber-50", hero: "from-amber-400 to-yellow-600", btn: "bg-amber-500 hover:bg-amber-600 text-white", card: "bg-white", text: "text-stone-900", sub: "text-amber-700", chip: "bg-amber-100 text-amber-800", hex: ["#f59e0b", "#ca8a04"] },
};
export const tema = (d) => TEMAS[d] || TEMAS["Clásico"];
