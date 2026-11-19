import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Search, UserRound, UserX, ScanLine, Minus, Plus, Trash2, ChevronLeft, Check, Share2, Download, PlusCircle, Package, Truck, MapPin, Store, Home as HomeIcon, Sparkles } from "lucide-react";
import { E, TIPOS_ENTREGA, fuenteAVenta, useApp, useEntity } from "@/lib/store";
import { Btn, Card, Input, Empty, toast, toastError } from "@/components/ui";
import { Scanner } from "@/components/Scanner";
import { cn, coincide, fechaDe, fechaLarga, inicioDia, inicioMes, money, sum } from "@/lib/utils";

const ICONO_ENTREGA = { "Envío": Truck, "Lugar público": MapPin, "Cliente recoge": Store, "Domicilio": HomeIcon };
const PASOS = ["Cliente", "Productos", "Confirmar"];

export default function RegistrarVenta() {
  const contactos = useEntity("Contacto");
  const productos = useEntity("Producto");
  const [paso, setPaso] = useState(0);
  const [contacto, setContacto] = useState(undefined); // undefined = sin elegir, null = sin vincular
  const [tipoEntrega, setTipoEntrega] = useState("Lugar público");
  const [items, setItems] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [exito, setExito] = useState(null);

  const total = sum(items, (i) => i.cantidad * i.precio_venta);

  const reiniciar = () => { setPaso(0); setContacto(undefined); setItems([]); setExito(null); setTipoEntrega("Lugar público"); productos.reload(); };

  const confirmar = async () => {
    setGuardando(true);
    try {
      const fecha = new Date().toISOString();
      const venta = await E.Venta.create({
        contacto_id: contacto?.id || "", contacto_nombre: contacto?.nombre || "",
        tipo_entrega: tipoEntrega, total, fecha,
        items: items.map(({ producto_id, nombre, cantidad, precio_venta, costo_usd }) => ({ producto_id, nombre, cantidad, precio_venta, costo_usd })),
      });
      // Descontar stock (con el valor más reciente del servidor)
      await Promise.all(items.map(async (i) => {
        const p = await E.Producto.get(i.producto_id).catch(() => null);
        if (p) await E.Producto.update(i.producto_id, { stock: Math.max(0, (Number(p.stock) || 0) - i.cantidad) });
      }));
      await E.Movimiento.create({
        tipo: "Venta", monto_usd: total, fecha,
        categoria: fuenteAVenta(contacto?.fuente, tipoEntrega),
        contacto_id: contacto?.id || "", contacto_nombre: contacto?.nombre || "",
        venta_id: venta.id,
        nota: items.map((i) => `${i.cantidad}× ${i.nombre}`).join(", "),
      });
      const movs = await E.Movimiento.filter({ tipo: "Venta" }, "-fecha", 3000);
      const hoy = inicioDia(), mes = inicioMes();
      setExito({
        total, items, contacto,
        dia: sum(movs.filter((m) => fechaDe(m) >= hoy), (m) => m.monto_usd),
        ventasDia: movs.filter((m) => fechaDe(m) >= hoy).length,
        mes: sum(movs.filter((m) => fechaDe(m) >= mes), (m) => m.monto_usd),
      });
    } catch (e) {
      toastError(e, "No se pudo registrar la venta");
    } finally {
      setGuardando(false);
    }
  };

  if (exito) return <Exito data={exito} onNueva={reiniciar} />;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center gap-3">
        {paso > 0 && <button onClick={() => setPaso(paso - 1)} className="grid h-10 w-10 place-items-center rounded-xl bg-white shadow-sm"><ChevronLeft className="h-5 w-5" /></button>}
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-violet-600">Paso {paso + 1} de 3</p>
          <h1 className="text-2xl font-extrabold tracking-tight">{["¿A quién le vendiste?", "¿Qué vendiste?", "Confirmar venta"][paso]}</h1>
        </div>
      </div>
      <div className="mb-6 flex gap-2">
        {PASOS.map((p, i) => (
          <div key={p} className="flex-1">
            <div className={cn("h-1.5 rounded-full transition-all", i <= paso ? "bg-gradient-to-r from-green-500 to-violet-600" : "bg-slate-200")} />
            <p className={cn("mt-1 text-xs font-semibold", i <= paso ? "text-slate-800" : "text-slate-400")}>{p}</p>
          </div>
        ))}
      </div>

      {paso === 0 && (
        <PasoCliente contactos={contactos.items} contacto={contacto} setContacto={setContacto}
          tipoEntrega={tipoEntrega} setTipoEntrega={setTipoEntrega} onNext={() => setPaso(1)} />
      )}
      {paso === 1 && <PasoProductos productos={productos.items} cargando={productos.loading} items={items} setItems={setItems} total={total} onNext={() => setPaso(2)} />}
      {paso === 2 && (
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-center text-white">
              <p className="text-sm font-medium text-white/70">Total de la venta</p>
              <p className="tabular mt-1 text-5xl font-black">{money(total)}</p>
            </div>
            <div className="divide-y divide-slate-100">
              <Row l="Cliente" v={contacto ? contacto.nombre : "Sin vincular"} />
              <Row l="Entrega" v={tipoEntrega} />
              {items.map((i) => <Row key={i.producto_id} l={`${i.cantidad}× ${i.nombre}`} v={money(i.cantidad * i.precio_venta)} />)}
            </div>
          </Card>
          <p className="text-center text-xs text-slate-500">Al confirmar se descuenta el stock y se registra en Contabilidad.</p>
          <Btn size="lg" className="w-full text-lg" onClick={confirmar} loading={guardando}><Check className="h-5 w-5" /> Confirmar venta</Btn>
        </div>
      )}
    </div>
  );
}

const Row = ({ l, v }) => <div className="flex justify-between gap-3 px-5 py-3 text-sm"><span className="text-slate-500">{l}</span><span className="text-right font-semibold">{v}</span></div>;

function PasoCliente({ contactos, contacto, setContacto, tipoEntrega, setTipoEntrega, onNext }) {
  const [q, setQ] = useState("");
  const lista = useMemo(() => contactos.filter((c) => !c.oculto && (!q || coincide(c.nombre, q) || coincide(c.telefono, q))).slice(0, 30), [contactos, q]);
  return (
    <div className="space-y-5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o teléfono" className="h-12 pl-11" />
      </div>
      <div className="max-h-72 space-y-2 overflow-y-auto">
        {lista.map((c) => (
          <button key={c.id} onClick={() => setContacto(c)}
            className={cn("flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-left transition",
              contacto?.id === c.id ? "border-green-500 ring-2 ring-green-500/30" : "border-slate-100 hover:border-slate-200")}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-violet-100 font-bold text-violet-700">{c.nombre?.[0]?.toUpperCase()}</span>
            <span className="flex-1"><span className="block font-semibold">{c.nombre}</span><span className="text-xs text-slate-500">{c.telefono || c.fuente}</span></span>
            {contacto?.id === c.id && <Check className="h-5 w-5 text-green-600" />}
          </button>
        ))}
        {!lista.length && <p className="py-4 text-center text-sm text-slate-500">{contactos.length ? "Sin coincidencias" : "Aún no tienes contactos."}</p>}
      </div>
      <button onClick={() => setContacto(null)}
        className={cn("flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-3 text-sm font-semibold",
          contacto === null ? "border-green-500 bg-green-50 text-green-700" : "border-slate-200 text-slate-500")}>
        <UserX className="h-4 w-4" /> Continuar sin vincular contacto
      </button>

      <div>
        <p className="mb-2 text-sm font-bold text-slate-700">Tipo de entrega</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TIPOS_ENTREGA.map((t) => {
            const I = ICONO_ENTREGA[t];
            return (
              <button key={t} onClick={() => setTipoEntrega(t)}
                className={cn("flex flex-col items-center gap-1.5 rounded-2xl border bg-white p-3 text-xs font-semibold transition",
                  tipoEntrega === t ? "border-violet-500 bg-violet-50 text-violet-700 ring-2 ring-violet-500/20" : "border-slate-100 text-slate-600")}>
                <I className="h-5 w-5" />{t}
              </button>
            );
          })}
        </div>
      </div>
      <Btn size="lg" className="w-full" disabled={contacto === undefined} onClick={onNext}>
        {contacto === undefined ? <><UserRound className="h-5 w-5" /> Elige un cliente</> : "Continuar"}
      </Btn>
    </div>
  );
}

function PasoProductos({ productos, cargando, items, setItems, total, onNext }) {
  const [q, setQ] = useState("");
  const [scan, setScan] = useState(false);
  const lista = useMemo(() => q ? productos.filter((p) => coincide(`${p.nombre} ${p.marca} ${p.modelo} ${p.sku} ${p.codigo_barras}`, q)).slice(0, 20) : [], [productos, q]);

  const agregar = useCallback((p) => {
    setItems((xs) => {
      const ya = xs.find((x) => x.producto_id === p.id);
      if (ya) return xs.map((x) => x.producto_id === p.id ? { ...x, cantidad: x.cantidad + 1 } : x);
      return [...xs, { producto_id: p.id, nombre: p.nombre, cantidad: 1, precio_venta: Number(p.precio_usd) || 0, costo_usd: Number(p.costo_usd) || 0, stock: Number(p.stock) || 0, foto_url: p.foto_url }];
    });
    setQ("");
  }, [setItems]);

  const onScan = useCallback((codigo) => {
    setScan(false);
    const p = productos.find((x) => x.codigo_barras === codigo || x.sku === codigo);
    if (p) { agregar(p); toast(`Agregado: ${p.nombre}`); }
    else toast(`No encontré el código ${codigo}`, "error");
  }, [productos, agregar]);

  const upd = (id, cambios) => setItems((xs) => xs.map((x) => x.producto_id === id ? { ...x, ...cambios } : x));

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto, marca o SKU" className="h-12 pl-11" />
        </div>
        <Btn variant="violet" className="h-12 w-12 px-0" onClick={() => setScan(true)} aria-label="Escanear"><ScanLine className="h-5 w-5" /></Btn>
      </div>
      {q && (
        <Card className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
          {lista.map((p) => (
            <button key={p.id} onClick={() => agregar(p)} className="flex w-full items-center gap-3 p-3 text-left hover:bg-slate-50">
              <Thumb src={p.foto_url} />
              <span className="flex-1 min-w-0"><span className="block truncate font-semibold">{p.nombre}</span><span className="text-xs text-slate-500">{p.marca} · Stock {p.stock ?? 0}</span></span>
              <span className="font-bold">{money(p.precio_usd)}</span>
            </button>
          ))}
          {!lista.length && <p className="p-4 text-center text-sm text-slate-500">Sin resultados</p>}
        </Card>
      )}

      {!items.length && !q && (
        cargando ? null : productos.length ? (
          <Empty icon={Package} title="Agrega lo que vendiste" text="Busca por nombre o escanea el código de barras." />
        ) : (
          <Empty icon={Package} title="Tu inventario está vacío" text="Primero agrega productos en Inventario." action={<Link to="/inventario"><Btn variant="outline">Ir a Inventario</Btn></Link>} />
        )
      )}

      <div className="space-y-2">
        {items.map((i) => (
          <Card key={i.producto_id} className="p-3">
            <div className="flex items-center gap-3">
              <Thumb src={i.foto_url} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{i.nombre}</p>
                <p className={cn("text-xs", i.cantidad > i.stock ? "font-semibold text-red-600" : "text-slate-500")}>
                  Disponible: {i.stock}{i.cantidad > i.stock && " · ¡más que el stock!"}
                </p>
              </div>
              <button onClick={() => setItems((xs) => xs.filter((x) => x.producto_id !== i.producto_id))} className="p-2 text-slate-400 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex items-center rounded-xl bg-slate-100">
                <button className="p-2.5" onClick={() => upd(i.producto_id, { cantidad: Math.max(1, i.cantidad - 1) })}><Minus className="h-4 w-4" /></button>
                <span className="tabular w-8 text-center font-bold">{i.cantidad}</span>
                <button className="p-2.5" onClick={() => upd(i.producto_id, { cantidad: i.cantidad + 1 })}><Plus className="h-4 w-4" /></button>
              </div>
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                <Input type="number" inputMode="decimal" min="0" step="0.01" value={i.precio_venta}
                  onChange={(e) => upd(i.producto_id, { precio_venta: e.target.value === "" ? 0 : Number(e.target.value) })} className="pl-7 font-semibold" />
              </div>
              <span className="tabular w-20 text-right font-bold">{money(i.cantidad * i.precio_venta)}</span>
            </div>
          </Card>
        ))}
      </div>

      <div className="sticky bottom-[88px] z-10 lg:bottom-4">
        <div className="flex items-center gap-3 rounded-2xl bg-slate-900 p-3 pl-5 text-white shadow-xl">
          <div className="flex-1">
            <p className="text-xs text-white/60">Total</p>
            <p className="tabular text-2xl font-black">{money(total)}</p>
          </div>
          <Btn disabled={!items.length} onClick={onNext}>Continuar</Btn>
        </div>
      </div>
      <Scanner open={scan} onClose={() => setScan(false)} onResult={onScan} />
    </div>
  );
}

const Thumb = ({ src }) => (
  <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-slate-300">
    {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <Package className="h-5 w-5" />}
  </span>
);

function Exito({ data, onNueva }) {
  const { config } = useApp();
  const ref = useRef(null);
  const [compartiendo, setCompartiendo] = useState(false);

  // confeti al montar
  useEffect(() => {
    import("canvas-confetti").then(({ default: confetti }) => {
      const colors = ["#22c55e", "#7C3AED", "#fbbf24", "#ffffff"];
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.35 }, colors, disableForReducedMotion: true });
      setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.6 }, colors, disableForReducedMotion: true }), 300);
      setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.6 }, colors, disableForReducedMotion: true }), 500);
    });
  }, []);

  const compartir = async () => {
    setCompartiendo(true);
    try {
      const { toBlob } = await import("html-to-image");
      const blob = await toBlob(ref.current, { pixelRatio: 2, cacheBust: true, backgroundColor: "#0f172a" });
      const file = new File([blob], `venta-${Date.now()}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "¡Venta registrada!" });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        toast("Imagen descargada");
      }
    } catch (e) {
      if (e?.name !== "AbortError") toastError(e, "No se pudo generar la imagen");
    } finally {
      setCompartiendo(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div ref={ref} className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-slate-900 via-slate-900 to-violet-950 p-7 text-white shadow-2xl">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-green-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-violet-600/40 blur-3xl" />
        <div className="relative text-center">
          <div className="animate-pop mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-green-400 to-emerald-600 shadow-[0_0_40px_rgba(34,197,94,.6)]">
            <Check className="h-10 w-10" strokeWidth={3} />
          </div>
          <p className="mt-5 text-xl font-extrabold">¡Venta registrada! 🎉</p>
          <p className="tabular animate-pop mt-2 bg-gradient-to-r from-green-300 via-white to-violet-300 bg-clip-text text-6xl font-black tracking-tight text-transparent" style={{ animationDelay: ".15s" }}>
            {money(data.total)}
          </p>
          {data.contacto && <p className="mt-1 text-sm text-white/60">a {data.contacto.nombre}</p>}

          <div className="mt-6 space-y-1.5 rounded-2xl bg-white/[.07] p-4 text-left">
            {data.items.map((i) => (
              <div key={i.producto_id} className="flex justify-between gap-3 text-sm">
                <span className="truncate text-white/85">{i.cantidad}× {i.nombre}</span>
                <span className="tabular font-semibold">{money(i.cantidad * i.precio_venta)}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-green-500/15 p-4 text-left ring-1 ring-green-400/20">
              <p className="text-xs font-semibold text-green-300">Hoy</p>
              <p className="tabular text-2xl font-black">{money(data.dia)}</p>
              <p className="text-xs text-white/50">{data.ventasDia} {data.ventasDia === 1 ? "venta" : "ventas"}</p>
            </div>
            <div className="rounded-2xl bg-violet-500/20 p-4 text-left ring-1 ring-violet-400/20">
              <p className="text-xs font-semibold text-violet-300">Este mes</p>
              <p className="tabular text-2xl font-black">{money(data.mes)}</p>
              {config?.meta_mensual_usd > 0 && <p className="text-xs text-white/50">{Math.min(100, (data.mes / config.meta_mensual_usd) * 100).toFixed(0)}% de la meta</p>}
            </div>
          </div>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs font-medium text-white/40">
            <Sparkles className="h-3.5 w-3.5" /> {config?.nombre_negocio || "Mi Negocio"} · {fechaLarga()}
          </p>
        </div>
      </div>

      <Btn variant="violet" size="lg" className="w-full" onClick={compartir} loading={compartiendo}>
        {navigator.share ? <Share2 className="h-5 w-5" /> : <Download className="h-5 w-5" />} Compartir / Descargar imagen
      </Btn>
      <div className="grid grid-cols-2 gap-3">
        <Btn variant="outline" size="lg" onClick={onNueva}><PlusCircle className="h-5 w-5" /> Otra venta</Btn>
        <Link to="/"><Btn variant="dark" size="lg" className="w-full">Ir a Inicio</Btn></Link>
      </div>
    </div>
  );
}
