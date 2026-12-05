import { useEffect, useState } from "react";
import { t } from "../i18n";
import { loadSupabase, supabaseConfigured } from "../lib/supabase";
import { StatusPage } from "./StatusPage";

export function AdminPage() {
  const [connected, setConnected] = useState(false);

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
    <StatusPage
      title={t.admin.title}
      body={t.admin.body}
      extra={connected ? t.admin.dataReady : t.admin.dataPending}
    />
  );
}
