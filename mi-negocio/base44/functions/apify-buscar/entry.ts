import { createClientFromRequest } from "npm:@base44/sdk";

// Busca contenido en Instagram/TikTok vía Apify con el token del propio vendedor.
// El token se lee aquí (servidor) desde su ConfigNegocio; nunca viaja en la petición del navegador.
const n = (...v: unknown[]) => {
  for (const x of v) if (typeof x === "number" && !Number.isNaN(x)) return x;
  return 0;
};

function normalizar(plataforma: string, it: any) {
  if (plataforma === "TikTok") {
    return {
      plataforma,
      url: it.webVideoUrl || it.url || "",
      thumbnail_url: it.videoMeta?.coverUrl || it.covers?.default || it.videoMeta?.originalCoverUrl || "",
      caption: it.text || "",
      autor: it.authorMeta?.name || it.authorMeta?.nickName || "",
      vistas: n(it.playCount),
      comentarios: n(it.commentCount),
      likes: n(it.diggCount),
    };
  }
  return {
    plataforma,
    url: it.url || (it.shortCode ? `https://www.instagram.com/p/${it.shortCode}/` : ""),
    thumbnail_url: it.displayUrl || it.thumbnailUrl || it.images?.[0] || "",
    caption: it.caption || "",
    autor: it.ownerUsername || it.ownerFullName || "",
    vistas: n(it.videoViewCount, it.videoPlayCount, it.igPlayCount),
    comentarios: n(it.commentsCount),
    likes: n(it.likesCount),
  };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Inicia sesión para usar esta herramienta." }, { status: 401 });

    const { plataforma, tipo, termino, limite = 24 } = await req.json();
    const q = String(termino || "").trim().replace(/^[@#]/, "");
    if (!q) return Response.json({ error: "Escribe un usuario o hashtag." }, { status: 400 });

    const cfgs = await base44.entities.ConfigNegocio.filter({ created_by: user.email });
    const token = cfgs?.[0]?.apify_api_key;
    if (!token) {
      return Response.json(
        { error: "Falta tu API Key de Apify. Agrégala en Configuración.", code: "NO_TOKEN" },
        { status: 400 },
      );
    }

    const lim = Math.min(Math.max(Number(limite) || 24, 1), 50);
    let actor = "";
    let input: Record<string, unknown> = {};
    if (plataforma === "TikTok") {
      actor = "clockworks~tiktok-scraper";
      input = tipo === "hashtag"
        ? { hashtags: [q], resultsPerPage: lim, shouldDownloadVideos: false, shouldDownloadCovers: false }
        : { profiles: [q], resultsPerPage: lim, shouldDownloadVideos: false, shouldDownloadCovers: false };
    } else if (tipo === "hashtag") {
      actor = "apify~instagram-hashtag-scraper";
      input = { hashtags: [q], resultsLimit: lim };
    } else {
      actor = "apify~instagram-scraper";
      input = { directUrls: [`https://www.instagram.com/${q}/`], resultsType: "posts", resultsLimit: lim };
    }

    const r = await fetch(
      `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) },
    );
    if (!r.ok) {
      const t = await r.text();
      const msg = r.status === 401 || r.status === 403
        ? "Apify rechazó tu API Key. Revísala en Configuración."
        : r.status === 402
        ? "Tu cuenta de Apify no tiene créditos suficientes."
        : r.status === 408
        ? "La búsqueda tardó demasiado. Intenta con menos resultados."
        : `Apify respondió con error ${r.status}.`;
      return Response.json({ error: msg, detalle: t.slice(0, 300) }, { status: 502 });
    }
    const items = await r.json();
    const resultados = (Array.isArray(items) ? items : [])
      .filter((it) => !it.error)
      .map((it) => normalizar(plataforma, it))
      .filter((x) => x.url);
    return Response.json({ resultados });
  } catch (e) {
    return Response.json({ error: "No se pudo completar la búsqueda: " + (e as Error).message }, { status: 500 });
  }
});
