import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useApp } from "@/lib/store";
import { Spinner, Toaster } from "@/components/ui";
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import Inicio from "@/pages/Inicio";

const Contactos = lazy(() => import("@/pages/Contactos"));
const Entregas = lazy(() => import("@/pages/Entregas"));
const Mapa = lazy(() => import("@/pages/Mapa"));
const RegistrarVenta = lazy(() => import("@/pages/RegistrarVenta"));
const Contabilidad = lazy(() => import("@/pages/Contabilidad"));
const Inventario = lazy(() => import("@/pages/Inventario"));
const Catalogo = lazy(() => import("@/pages/Catalogo"));
const Pedido = lazy(() => import("@/pages/Pedido"));
const Config = lazy(() => import("@/pages/Config"));
const Ayuda = lazy(() => import("@/pages/Ayuda"));
const AnalizarContenido = lazy(() => import("@/pages/AnalizarContenido"));
const Generador = lazy(() => import("@/pages/Generador"));
const Tienda = lazy(() => import("@/pages/Tienda"));

function Privado() {
  const { user, config } = useApp();
  if (user === undefined || (user && !config)) return <div className="grid min-h-screen place-items-center"><Spinner /></div>;
  if (!user) return <Login />;
  const on = (k) => config?.[k] !== false;
  return (
    <Layout>
      <Suspense fallback={<Spinner />}>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/contactos" element={<Contactos />} />
          <Route path="/entregas" element={<Entregas />} />
          {on("modulo_mapa") && <Route path="/mapa" element={<Mapa />} />}
          <Route path="/venta" element={<RegistrarVenta />} />
          <Route path="/contabilidad" element={<Contabilidad />} />
          <Route path="/inventario" element={<Inventario />} />
          {on("modulo_catalogo") && <Route path="/catalogo" element={<Catalogo />} />}
          <Route path="/pedido" element={<Pedido />} />
          <Route path="/contenido" element={<AnalizarContenido />} />
          <Route path="/generador" element={<Generador />} />
          <Route path="/config" element={<Config />} />
          <Route path="/ayuda" element={<Ayuda />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <>
      <Toaster />
      <Routes>
        <Route path="/tienda/:slug" element={<Suspense fallback={<Spinner />}><Tienda /></Suspense>} />
        <Route path="/*" element={<AppProvider><Privado /></AppProvider>} />
      </Routes>
    </>
  );
}
