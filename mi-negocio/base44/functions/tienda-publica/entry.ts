import { createClientFromRequest } from "npm:@base44/sdk";

// Tienda pública /tienda/{slug}: sin login. Usa service role SOLO para leer
// la tienda publicada y sus productos marcados, y devuelve campos seguros (sin costos).
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    let slug = "";
    if (req.method === "GET") slug = new URL(req.url).searchParams.get("slug") || "";
    else slug = (await req.json().catch(() => ({})))?.slug || "";
    slug = String(slug).trim().toLowerCase();
    if (!slug) return Response.json({ error: "Tienda no encontrada" }, { status: 404 });

    const tiendas = await base44.asServiceRole.entities.CatalogoConfig.filter({ slug, publicado: true });
    const t = tiendas?.[0];
    if (!t) return Response.json({ error: "Esta tienda no existe o no está publicada." }, { status: 404 });

    const productos = await base44.asServiceRole.entities.Producto.filter(
      { created_by: t.created_by, publicado_en_catalogo: true },
      "-created_date",
      500,
    );
    return Response.json({
      tienda: {
        nombre_tienda: t.nombre_tienda, slug: t.slug, logo_url: t.logo_url, portada_url: t.portada_url,
        whatsapp: t.whatsapp, sms: t.sms, diseno: t.diseno,
        mostrar_precios: t.mostrar_precios !== false, mostrar_stock: !!t.mostrar_stock,
      },
      productos: productos.map((p: any) => ({
        id: p.id, nombre: p.nombre, marca: p.marca, modelo: p.modelo, categoria: p.categoria, foto_url: p.foto_url,
        precio_usd: t.mostrar_precios !== false ? p.precio_usd : null,
        stock: t.mostrar_stock ? p.stock : null,
        disponible: (p.stock || 0) > 0,
      })),
    });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
});
