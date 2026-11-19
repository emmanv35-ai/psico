import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Map as MapIcon, Loader2 } from "lucide-react";
import { E, ESTADOS_ENTREGA, useApp, useEntity } from "@/lib/store";
import { Chips, PageHeader, Spinner } from "@/components/ui";
import { fechaHora } from "@/lib/utils";

const COLOR = { Pendiente: "#f59e0b", Entregado: "#22c55e", "No recibido": "#ef4444", Cancelado: "#94a3b8", Contacto: "#7C3AED" };
const cacheKey = "mn_geo_cache";
const leerCache = () => { try { return JSON.parse(localStorage.getItem(cacheKey) || "{}"); } catch { return {}; } };
const escribirCache = (c) => { try { localStorage.setItem(cacheKey, JSON.stringify(c)); } catch { /* sin almacenamiento */ } };

// Nominatim: máximo 1 consulta por segundo. Por eso guardamos lat/lng en el registro.
async function geocodificar(q) {
  const cache = leerCache();
  if (cache[q] !== undefined) return cache[q];
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=es&q=${encodeURIComponent(q)}`);
  const j = await r.json();
  const res = j?.[0] ? { lat: Number(j[0].lat), lng: Number(j[0].lon) } : null;
  cache[q] = res; escribirCache(cache);
  return res;
}
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

function Encuadre({ puntos }) {
  const map = useMap();
  const hecho = useRef(false);
  useEffect(() => {
    if (!puntos.length || hecho.current) return;
    hecho.current = true;
    if (puntos.length === 1) map.setView([puntos[0].lat, puntos[0].lng], 13);
    else map.fitBounds(puntos.map((p) => [p.lat, p.lng]), { padding: [40, 40], maxZoom: 14 });
  }, [puntos, map]);
  return null;
}

export default function Mapa() {
  const { config } = useApp();
  const entregas = useEntity("Entrega");
  const contactos = useEntity("Contacto");
  const [filtro, setFiltro] = useState("Todas");
  const [coords, setCoords] = useState({}); // id → {lat,lng}
  const [progreso, setProgreso] = useState(null);

  const fuentes = useMemo(() => {
    const ciudad = config?.ciudad ? `, ${config.ciudad}` : "";
    const es = entregas.items.filter((e) => e.direccion).map((e) => ({ id: e.id, tipo: "Entrega", ent: "Entrega", nombre: e.contacto_nombre || "Cliente", estado: e.estado || "Pendiente", q: e.direccion + (e.direccion.includes(",") ? "" : ciudad), lat: e.lat, lng: e.lng, extra: fechaHora(e.fecha_programada), dir: e.direccion }));
    const cs = contactos.items.filter((c) => !c.oculto && (c.direccion || c.ciudad)).map((c) => ({ id: c.id, tipo: "Contacto", ent: "Contacto", nombre: c.nombre, estado: "Contacto", q: [c.direccion, c.ciudad].filter(Boolean).join(", "), lat: c.lat, lng: c.lng, extra: c.etapa, dir: [c.direccion, c.ciudad].filter(Boolean).join(", ") }));
    return [...es, ...cs];
  }, [entregas.items, contactos.items, config]);

  // geocodifica los que no tienen coordenadas, de uno en uno
  useEffect(() => {
    let cancel = false;
    const faltan = fuentes.filter((f) => (f.lat == null || f.lng == null) && !coords[f.id]);
    if (!faltan.length) return;
    (async () => {
      let i = 0;
      for (const f of faltan) {
        if (cancel) return;
        setProgreso({ i: ++i, n: faltan.length });
        try {
          const enCache = leerCache()[f.q] !== undefined;
          const r = await geocodificar(f.q);
          if (r) {
            setCoords((c) => ({ ...c, [f.id]: r }));
            E[f.ent].update(f.id, { lat: r.lat, lng: r.lng }).catch(() => {});
          }
          if (!enCache) await espera(1100);
        } catch { /* continuar */ }
      }
      if (!cancel) setProgreso(null);
    })();
    return () => { cancel = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fuentes]);

  const puntos = fuentes
    .map((f) => ({ ...f, ...(f.lat != null && f.lng != null ? { lat: f.lat, lng: f.lng } : coords[f.id] || {}) }))
    .filter((p) => p.lat != null && p.lng != null)
    .filter((p) => filtro === "Todas" || (filtro === "Contactos" ? p.tipo === "Contacto" : p.estado === filtro));

  const cargando = entregas.loading || contactos.loading;

  return (
    <div>
      <PageHeader title="Mapa" subtitle={`${puntos.length} ubicaciones`} icon={MapIcon} />
      <div className="mb-4"><Chips value={filtro} onChange={setFiltro} options={["Todas", ...ESTADOS_ENTREGA, "Contactos"]} /></div>
      {progreso && (
        <p className="mb-3 flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Ubicando direcciones {progreso.i}/{progreso.n}… (solo la primera vez)</p>
      )}
      {cargando ? <Spinner /> : (
        <div className="card overflow-hidden p-1.5">
          <MapContainer center={[23.6, -102.5]} zoom={5} style={{ height: "calc(100vh - 280px)", minHeight: 380 }} scrollWheelZoom>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Encuadre puntos={puntos} />
            {puntos.map((p) => (
              <CircleMarker key={p.id} center={[p.lat, p.lng]} radius={10}
                pathOptions={{ color: "#fff", weight: 3, fillColor: COLOR[p.estado] || COLOR.Contacto, fillOpacity: 1 }}>
                <Popup>
                  <b>{p.nombre}</b><br />
                  <span style={{ color: COLOR[p.estado] }}>{p.tipo === "Contacto" ? `Contacto · ${p.extra || ""}` : `${p.estado} · ${p.extra || ""}`}</span><br />
                  <span style={{ color: "#64748b" }}>{p.dir}</span>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
        {Object.entries(COLOR).map(([k, c]) => <span key={k} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: c }} />{k}</span>)}
      </div>
      {!cargando && !fuentes.length && <p className="mt-4 text-sm text-slate-500">Agrega una dirección o ciudad a tus entregas o contactos para verlos en el mapa.</p>}
    </div>
  );
}
