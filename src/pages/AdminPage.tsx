import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { t } from "../i18n";
import { loadSupabase, supabaseConfigured } from "../lib/supabase";
import { usePageTitle } from "../lib/usePageTitle";

export function AdminPage() {
  const [connected, setConnected] = useState(false);
  usePageTitle(t.admin.title);

  useEffect(() => {
    if (!supabaseConfigured) {
      return;
    }

    let active = true;
    loadSupabase().then((client) => {
      if (active) {
        setConnected(client !== null);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <article className="sheet">
      <h1>{t.admin.title}</h1>
      <p>{t.admin.body}</p>
      <div className="actions">
        <Link className="button" to="/admin/qr">
          {t.admin.qrLink}
        </Link>
      </div>
      <p className="status">{connected ? t.admin.dataReady : t.admin.dataPending}</p>
    </article>
  );
}
