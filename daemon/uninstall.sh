#!/usr/bin/env bash
set -euo pipefail

UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
UNIT_FILE="$UNIT_DIR/evo-daemon.service"

if command -v systemctl >/dev/null 2>&1; then
  systemctl --user disable --now evo-daemon.service 2>/dev/null || true
fi

if [ -f "$UNIT_FILE" ]; then
  rm -f "$UNIT_FILE"
  echo "[EVO] Unidad eliminada: $UNIT_FILE"
fi

if command -v systemctl >/dev/null 2>&1; then
  systemctl --user daemon-reload || true
fi

echo "[EVO] EVO Linux Daemon desinstalado. La configuración (~/.config/evo-console-os/daemon.json) y los logs se conservaron."
