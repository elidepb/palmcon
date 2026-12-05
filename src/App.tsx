import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Layout } from "./components/Layout";
import { t } from "./i18n";
import { AdminPage } from "./pages/AdminPage";
import { AdminQrPage } from "./pages/AdminQrPage";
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
    children: [
      { index: true, element: <HomePage /> },
      { path: "mapa", element: <MapPage /> },
      { path: "especies", element: <SpeciesPage /> },
      { path: "i/:codigo", element: <IndividualPage /> },
      { path: "fin", element: <FinPage /> },
      { path: "encuesta", element: <SurveyPage /> },
      { path: "admin", element: <AdminPage /> },
      { path: "admin/qr", element: <AdminQrPage /> },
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
