#!/usr/bin/env bash
set -euo pipefail

# Installer for EVO Linux Daemon (unprivileged systemd --user service)
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/evo-console-os"
UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/evo-console-os"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/evo-console-os"

echo "[EVO] Instalando EVO Linux Daemon en $APP_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "[EVO] ERROR: Node.js (>= 20.19) no está instalado." >&2
  exit 1
fi

NODE_PATH="$(command -v node)"
TSX_BIN="$REPO_ROOT/node_modules/.bin/tsx"
if [ ! -x "$TSX_BIN" ]; then
  echo "[EVO] ERROR: No se encontró tsx en node_modules/.bin/tsx. Ejecuta 'npm install' primero." >&2
  exit 1
fi

mkdir -p "$APP_DIR" "$UNIT_DIR" "$CONFIG_DIR" "$STATE_DIR"

# Install user unit pointing directly to current repository checkout so updates stay in sync
cat > "$UNIT_DIR/evo-daemon.service" <<EOF
[Unit]
Description=EVO Console OS Local Linux Daemon (127.0.0.1:47610)
After=network.target graphical-session.target
PartOf=graphical-session.target

[Service]
Type=simple
WorkingDirectory=$REPO_ROOT
ExecStart=$NODE_PATH $REPO_ROOT/node_modules/tsx/dist/cli.mjs $REPO_ROOT/daemon/index.ts
Restart=on-failure
RestartSec=3
Environment=NODE_ENV=production
Environment=EVO_DAEMON_CONFIG=$CONFIG_DIR/daemon.json
Environment=EVO_DAEMON_LOG=$STATE_DIR/daemon.log
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=default.target
EOF

if command -v systemctl >/dev/null 2>&1; then
  systemctl --user daemon-reload
  systemctl --user enable --now evo-daemon.service
  echo "[EVO] Servicio instalado e iniciado: systemctl --user status evo-daemon.service"
else
  echo "[EVO] Unidad creada en $UNIT_DIR/evo-daemon.service (systemctl no disponible en este entorno)."
fi
