import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { t } from "../i18n";
import { HojasDecor } from "./HojasDecor";
import { EstadoRed } from "./EstadoRed";
import { IcoEncuesta, IcoHoja, IcoInicio, IcoMapa } from "./Iconos";
import { Mark } from "./Mark";

const izquierda = [
  { to: "/", label: t.nav.home, icono: <IcoInicio />, fin: true },
  { to: "/mapa", label: t.nav.map, icono: <IcoMapa />, fin: false },
] as const;

const derecha = [
  { to: "/especies", label: t.nav.species, icono: <IcoHoja />, fin: false },
  { to: "/encuesta", label: t.nav.survey, icono: <IcoEncuesta />, fin: false },
] as const;

export function Layout() {
  const { pathname } = useLocation();

  // Cada pantalla nueva abre arriba: sin esto, la ficha siguiente aparece desplazada.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const conBarra =
    !pathname.startsWith("/admin");

  return (
    <div className={pathname === "/" ? "app es-inicio" : "app"}>
      <a className="skip" href="#contenido">
        {t.nav.skip}
      </a>
      <main id="contenido" className={conBarra ? "con-barra" : undefined}>
        {conBarra && pathname !== "/" ? (
          <>
            <HojasDecor posicion="arriba" />
            <HojasDecor posicion="abajo" />
          </>
        ) : null}
        <Outlet />
      </main>
      {conBarra ? (
        <nav className="dock" aria-label={t.nav.primary}>
          <NavLink to="/" end className="dock-brand">
            <Mark />
            <span>{t.appName}</span>
          </NavLink>
          <div className="dock-links">
            {izquierda.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.fin}
                className="dock-item"
              >
                {link.icono}
                <span>{link.label}</span>
              </NavLink>
            ))}
            {derecha.map((link) => (
              <NavLink key={link.to} to={link.to} className="dock-item">
                {link.icono}
                <span>{link.label}</span>
              </NavLink>
            ))}
          </div>
          <EstadoRed />
        </nav>
      ) : null}
    </div>
  );
}
