import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";

export const E = base44.entities;

export const ETAPAS = ["Nuevo", "Contactado", "Interesado", "Cita agendada", "En proceso", "Sin respuesta", "Cerrado", "Perdido"];
export const FUENTES = ["Facebook Marketplace", "Facebook Ads", "Instagram", "WhatsApp", "Orgánico", "Referido", "Otro"];
export const TIPOS_ENTREGA = ["Envío", "Lugar público", "Cliente recoge", "Domicilio"];
export const ESTADOS_ENTREGA = ["Pendiente", "Entregado", "No recibido", "Cancelado"];
export const CATEGORIAS = ["Perfumes", "Ropa", "Gorras", "Maquillaje", "Accesorios", "Otros"];
export const CAT_GASTO = ["Inventario/Productos", "Envío/Shipping", "Publicidad", "Software/Herramientas", "Transporte", "Otros"];
export const CAT_VENTA = ["WhatsApp", "Facebook", "Instagram", "Facebook Marketplace", "Presencial", "Otro"];

export const MENSAJES_DEFAULT = {
  Nuevo: "¡Hola {name}! 👋 Gracias por escribirnos. ¿Qué producto te interesa? Con gusto te paso fotos y precio.",
  Contactado: "Hola {name}, ¿pudiste ver la info que te mandé? Cualquier duda aquí estoy 🙌",
  Interesado: "¡Hola {name}! Todavía lo tengo disponible. ¿Te lo aparto? Puedo entregarte hoy o mañana.",
  "Cita agendada": "Hola {name}, te confirmo nuestra cita 📍. ¿Sigue en pie? Avísame cuando vengas en camino.",
  "En proceso": "Hola {name}, tu pedido ya está en proceso 📦. Te aviso en cuanto salga.",
  "Sin respuesta": "Hola {name} 😊 solo para saber si sigues interesad@. Me quedan pocas piezas.",
  Cerrado: "¡Gracias por tu compra, {name}! 🙏 Si te gustó, me ayudas mucho con una recomendación.",
  Perdido: "Hola {name}, me llegó mercancía nueva que te puede gustar. ¿Te mando fotos?",
};

// Fuente del contacto → categoría de venta en Contabilidad
export const fuenteAVenta = (fuente, tipoEntrega) => {
  if (fuente === "WhatsApp") return "WhatsApp";
  if (fuente === "Instagram") return "Instagram";
  if (fuente === "Facebook Marketplace") return "Facebook Marketplace";
  if (fuente === "Facebook Ads") return "Facebook";
  if (tipoEntrega === "Lugar público" || tipoEntrega === "Cliente recoge") return "Presencial";
  return "Otro";
};

/** Lista de una entidad del usuario actual (RLS filtra por dueño). */
export function useEntity(name, sort = "-created_date", limit = 2000) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const alive = useRef(true);
  const reload = useCallback(async () => {
    try {
      const data = await E[name].list(sort, limit);
      if (alive.current) { setItems(data || []); setError(null); }
    } catch (e) {
      if (alive.current) setError(e);
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [name, sort, limit]);
  useEffect(() => {
    alive.current = true;
    reload();
    return () => { alive.current = false; };
  }, [reload]);
  return { items, setItems, loading, error, reload };
}

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = cargando, null = sin sesión
  const [config, setConfig] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const ok = await base44.auth.isAuthenticated();
      if (!ok) { setUser(null); return; }
      const me = await base44.auth.me();
      setUser(me);
      const lista = await E.ConfigNegocio.list("-created_date", 1);
      let cfg = lista?.[0];
      if (!cfg) {
        cfg = await E.ConfigNegocio.create({
          nombre_negocio: "Mi Negocio",
          meta_mensual_usd: 3000,
          mensajes_whatsapp: MENSAJES_DEFAULT,
          modulo_mapa: true,
          modulo_catalogo: true,
        });
      }
      setConfig(cfg);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const guardarConfig = useCallback(async (cambios) => {
    const nuevo = await E.ConfigNegocio.update(config.id, cambios);
    setConfig((c) => ({ ...c, ...cambios, ...(nuevo || {}) }));
    return nuevo;
  }, [config]);

  const salir = () => base44.auth.logout(window.location.origin + "/");

  return (
    <AppCtx.Provider value={{ user, config, guardarConfig, recargar: cargar, salir }}>
      {children}
    </AppCtx.Provider>
  );
}

export const mensajeEtapa = (config, etapa, nombre) => {
  const plantilla = config?.mensajes_whatsapp?.[etapa] || MENSAJES_DEFAULT[etapa] || "Hola {name}";
  return plantilla.replaceAll("{name}", (nombre || "").split(" ")[0]);
};
