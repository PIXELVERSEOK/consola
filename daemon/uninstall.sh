#!/usr/bin/env bash
set -euo pipefail

# Clean uninstaller for EVO Linux Daemon (removes unit + installed runtime; preserves config/logs unless --purge)
PURGE=0
if [ "${1:-}" = "--purge" ]; then
  PURGE=1
fi

APP_DIR="${EVO_APP_DIR:-${XDG_DATA_HOME:-$HOME/.local/share}/evo-console-os}"
UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
UNIT_FILE="$UNIT_DIR/evo-daemon.service"
DROPIN_DIR="$UNIT_DIR/evo-daemon.service.d"
WANT_LINK="$UNIT_DIR/default.target.wants/evo-daemon.service"
CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/evo-console-os"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/evo-console-os"

if [ "${EVO_SYSTEMD_SKIP_SYSTEMCTL:-0}" != "1" ] && command -v systemctl >/dev/null 2>&1; then
  systemctl --user stop evo-daemon.service 2>/dev/null || true
  systemctl --user disable evo-daemon.service 2>/dev/null || true
fi

rm -f "$UNIT_FILE" "$WANT_LINK"
rm -rf "$DROPIN_DIR" "$APP_DIR"

# Remove empty wants directory left behind
if [ -d "$UNIT_DIR/default.target.wants" ] && [ -z "$(ls -A "$UNIT_DIR/default.target.wants" 2>/dev/null || true)" ]; then
  rmdir "$UNIT_DIR/default.target.wants" 2>/dev/null || true
fi

if [ "${EVO_SYSTEMD_SKIP_SYSTEMCTL:-0}" != "1" ] && command -v systemctl >/dev/null 2>&1; then
  systemctl --user daemon-reload || true
  systemctl --user reset-failed evo-daemon.service 2>/dev/null || true
fi

if [ "$PURGE" -eq 1 ]; then
  rm -rf "$CONFIG_DIR" "$STATE_DIR"
  echo "[EVO] EVO Linux Daemon desinstalado completamente (incluyendo configuración y logs)."
else
  echo "[EVO] EVO Linux Daemon desinstalado sin archivos huérfanos de servicio."
  echo "[EVO] Configuración y logs conservados en: $CONFIG_DIR y $STATE_DIR (usa --purge para eliminarlos)."
fi
