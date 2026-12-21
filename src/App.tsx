import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AccesoEquipo } from "./components/AccesoEquipo";
import { Layout } from "./components/Layout";
import { PaginaDeError } from "./components/PaginaDeError";
import { t } from "./i18n";
import { AdminFichaPage } from "./pages/AdminFichaPage";
import { AdminFichasPage } from "./pages/AdminFichasPage";
import { AdminPage } from "./pages/AdminPage";
import { AdminQrPage } from "./pages/AdminQrPage";
import { AdminResultsPage } from "./pages/AdminResultsPage";
import { AdminUsuariosPage } from "./pages/AdminUsuariosPage";
import { FinPage } from "./pages/FinPage";
import { HomePage } from "./pages/HomePage";
import { IndividualPage } from "./pages/IndividualPage";
import { MapPage } from "./pages/MapPage";
import { SpeciesPage } from "./pages/SpeciesPage";
import { StatusPage } from "./pages/StatusPage";
import { SurveyPage } from "./pages/SurveyPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    errorElement: <PaginaDeError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "mapa", element: <MapPage /> },
      { path: "especies", element: <SpeciesPage /> },
      { path: "i/:codigo", element: <IndividualPage /> },
      { path: "fin", element: <FinPage /> },
      { path: "encuesta", element: <SurveyPage /> },
      {
        path: "admin",
        element: <AccesoEquipo />,
        children: [
          { index: true, element: <AdminPage /> },
          { path: "qr", element: <AdminQrPage /> },
          { path: "resultados", element: <AdminResultsPage /> },
          { path: "fichas", element: <AdminFichasPage /> },
          { path: "fichas/nueva", element: <AdminFichaPage /> },
          { path: "fichas/:codigo", element: <AdminFichaPage /> },
          { path: "usuarios", element: <AdminUsuariosPage /> },
        ],
      },
      {
        path: "*",
        element: <StatusPage title={t.notFound.title} body={t.notFound.body} />,
      },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
