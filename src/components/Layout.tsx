import { NavLink, Outlet } from "react-router-dom";
import { t } from "../i18n";
import { Mark } from "./Mark";

const links = [
  { to: "/mapa", label: t.nav.map },
  { to: "/especies", label: t.nav.species },
  { to: "/encuesta", label: t.nav.survey },
  { to: "/admin", label: t.nav.admin },
] as const;

export function Layout() {
  return (
    <div className="app">
      <a className="skip" href="#contenido">
        {t.nav.skip}
      </a>
      <header className="top">
        <NavLink to="/" className="brand" end>
          <Mark />
          <span>{t.appName}</span>
        </NavLink>
        <nav aria-label={t.nav.primary}>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main id="contenido">
        <Outlet />
      </main>
      <footer className="foot">
        <p>{t.footer.note}</p>
      </footer>
    </div>
  );
}
