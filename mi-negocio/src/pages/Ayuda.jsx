import { useState } from "react";
import { Link } from "react-router-dom";
import { HelpCircle, ChevronDown } from "lucide-react";
import { NAV } from "@/components/Layout";
import { Card, PageHeader } from "@/components/ui";
import { cn } from "@/lib/utils";

const GUIAS = {
  "/": ["Tu resumen del mes de un vistazo: revenue, ventas cerradas, ticket promedio y comparación contra el mes pasado.", "Ejemplo: define tu meta de $3,000 en Configuración y la barra te dirá cuánto te falta. Toma screenshot y presúmelo en tu canal de wins."],
  "/contactos": ["Guarda a cada persona que te escribe. Cambia su etapa con un tap y escríbele por WhatsApp con un mensaje listo según su etapa.", "Ejemplo: alguien pregunta por un perfume en Marketplace → Agregar → fuente Facebook Marketplace, etapa Interesado → botón WhatsApp."],
  "/entregas": ["Programa cada cita o envío con fecha, dirección y notas, y cambia su estado con un tap.", "Ejemplo: \"Sábado 5pm en Plaza Fiesta, cobrar $45\" → Nueva → al entregar, toca Entregado."],
  "/venta": ["Registra una venta en 3 pasos: cliente, productos (búsqueda o escáner) y confirmar. Descuenta stock y suma a Contabilidad sola.", "Ejemplo: vendiste 2 gorras a Luis → búscalo → escanea las gorras → ajusta precio si diste descuento → Confirmar → comparte la imagen."],
  "/mapa": ["Ve en el mapa dónde están tus entregas y contactos con dirección o ciudad. Filtra por estado.", "Tip: escribe direcciones completas (calle, colonia, ciudad) para que el pin caiga en el lugar correcto."],
  "/contabilidad": ["Anota gastos (inventario, envíos, publicidad…) y ventas manuales. Ve tu neto de hoy, la semana y el mes.", "Ejemplo: pagaste $120 de anuncios → + Gasto → Publicidad. Así tu neto refleja la ganancia real."],
  "/inventario": ["Tus productos por carpeta (categoría) y marca, con margen automático. Ajusta stock con + Entrada / − Salida.", "Ejemplo: llegaron 12 perfumes → toca + → 12. Si el stock llega al punto de reorden, se marca en amarillo."],
  "/catalogo": ["Tu tienda pública en /tienda/tu-enlace. Elige diseño, activa Publicado y comparte el link. Exporta imágenes 1080×1080 para postear.", "Ejemplo: marca 10 productos para catálogo en Inventario → Catálogo → Publicado → copia el enlace a tu bio de Instagram."],
  "/pedido": ["Lista de lo que necesitas reordenar. Los productos con stock bajo te aparecen como sugerencia.", "Ejemplo: agrega \"Sauvage 100ml — 6 piezas\" y cópialo para mandarlo a tu proveedor. Márcalo al pedirlo."],
  "/contenido": ["Investiga contenido viral de Instagram o TikTok por usuario o hashtag, ordénalo por vistas o comentarios y guarda lo que quieras replicar.", "Ejemplo: TikTok + hashtag \"perfumetok\" → ordenar por vistas → Guardar las 3 mejores ideas. Requiere tu API Key de Apify."],
  "/generador": ["Genera títulos y descripciones optimizadas para Facebook Marketplace, en español o inglés.", "Ejemplo: elige un producto del inventario → Generar → copia título y descripción y pégalos en tu publicación."],
  "/config": ["Nombre del negocio, ciudad, WhatsApp, meta mensual, mensajes por etapa, API Key de Apify, módulos y contraseña.", "Tip: personaliza los mensajes de WhatsApp con tu estilo; {name} se reemplaza por el nombre del cliente."],
};

export default function Ayuda() {
  const [abierto, setAbierto] = useState("/venta");
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Ayuda" subtitle="Guía rápida de cada módulo" icon={HelpCircle} />
      <div className="space-y-2">
        {NAV.filter((n) => GUIAS[n.to]).map((n) => {
          const open = abierto === n.to;
          const [que, ej] = GUIAS[n.to];
          return (
            <Card key={n.to} className="overflow-hidden">
              <button onClick={() => setAbierto(open ? null : n.to)} className="flex w-full items-center gap-3 p-4 text-left">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-green-50 text-green-600"><n.icon className="h-5 w-5" /></span>
                <span className="flex-1 font-bold">{n.label}</span>
                <ChevronDown className={cn("h-5 w-5 text-slate-400 transition", open && "rotate-180")} />
              </button>
              {open && (
                <div className="space-y-3 px-4 pb-4 text-sm">
                  <p className="text-slate-700">{que}</p>
                  <p className="rounded-xl bg-violet-50 p-3 text-violet-900">{ej}</p>
                  <Link to={n.to} className="inline-block font-semibold text-green-700">Abrir {n.label} →</Link>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
