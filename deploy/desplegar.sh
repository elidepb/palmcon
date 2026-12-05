#!/usr/bin/env bash
# Compila la web y la sube al VPS. Uso: bash deploy/desplegar.sh root@servidor [puerto-ssh]
set -euo pipefail
DESTINO="${1:?Uso: bash deploy/desplegar.sh root@servidor [puerto-ssh]}"
PUERTO="${2:-22}"
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
cd "$RAIZ"

npm run db:semilla
npm run build:piloto

tar -czf - --exclude='server/datos' dist server package.json deploy \
  | ssh -p "$PUERTO" "$DESTINO" 'set -e
      rm -rf /opt/palmcon/dist
      tar -xzf - -C /opt/palmcon
      chown -R palmcon:palmcon /opt/palmcon/dist /opt/palmcon/server /opt/palmcon/deploy /opt/palmcon/package.json
      install -d -o palmcon -g palmcon /opt/palmcon/server/datos
      runuser -u palmcon -- env DB_PATH=/opt/palmcon/server/datos/palmcon.sqlite /opt/palmcon/node/bin/node /opt/palmcon/server/reponer.mjs
      cp /opt/palmcon/deploy/palmcon.service /etc/systemd/system/palmcon.service
      systemctl daemon-reload
      systemctl enable palmcon >/dev/null 2>&1
      systemctl restart palmcon'
echo "Listo. Comprueba la ruta /api/salud en tu dominio."
