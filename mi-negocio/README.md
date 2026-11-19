# Mi Negocio

CRM + inventario mobile-first para vendedores independientes, en Base44.

- App: https://mi-negocio-64b01b67.base44.app
- Tienda pública: `https://mi-negocio-64b01b67.base44.app/tienda/{slug}`
- App ID de Base44: `6aff702b2bb661b964b01b67`

## Estructura

- `base44/entities/` — 9 entidades (Contacto, Producto, Venta, Entrega, Movimiento, CatalogoConfig, Pedido, ContenidoGuardado, ConfigNegocio), todas con RLS de dueño: cada usuario solo lee/edita lo que creó.
- `base44/functions/apify-buscar` — busca en Instagram/TikTok vía Apify con la API Key del propio vendedor (se lee en el servidor).
- `base44/functions/tienda-publica` — sirve la tienda sin login; solo expone la tienda publicada y los productos marcados, nunca costos.
- `src/pages/` — un archivo por módulo.

## Desarrollo y despliegue

```bash
npm install
echo "VITE_BASE44_APP_ID=6aff702b2bb661b964b01b67" > .env.local   # obligatorio para el build
npx base44 login
npx base44 link            # si falta base44/.app.jsonc (vincular a la app existente)
npm run build
npx base44 deploy -y
```

Sin `VITE_BASE44_APP_ID` el build sale con `appId` indefinido y todas las llamadas dan 404.
