#!/usr/bin/env bash
set -euo pipefail

# Unified, reproducible installer for EVO Linux Daemon (unprivileged systemd --user service)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
TEMPLATE_FILE="$SCRIPT_DIR/systemd/evo-daemon.service"

APP_DIR="${EVO_APP_DIR:-${XDG_DATA_HOME:-$HOME/.local/share}/evo-console-os}"
UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
UNIT_FILE="$UNIT_DIR/evo-daemon.service"
CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/evo-console-os"
CONFIG_FILE="$CONFIG_DIR/daemon.json"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/evo-console-os"
LOG_FILE="$STATE_DIR/daemon.log"

if [ ! -f "$TEMPLATE_FILE" ]; then
  echo "[EVO] ERROR: No se encontró la plantilla systemd: $TEMPLATE_FILE" >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "[EVO] ERROR: Node.js (>= 20.19) no está instalado." >&2
  exit 1
fi

NODE_BIN="$(command -v node)"
NODE_MAJOR="$("$NODE_BIN" -e 'process.stdout.write(String(process.versions.node.split(".")[0]))')"
if [ "${NODE_MAJOR:-0}" -lt 20 ]; then
  echo "[EVO] ERROR: Se requiere Node.js >= 20 (detectado v$("$NODE_BIN" -v))." >&2
  exit 1
fi

TSX_SRC_CLI="$REPO_ROOT/node_modules/tsx/dist/cli.mjs"
if [ ! -f "$TSX_SRC_CLI" ]; then
  echo "[EVO] ERROR: No se encontró tsx en $TSX_SRC_CLI. Ejecuta 'npm ci' o 'npm install' primero." >&2
  exit 1
fi

echo "[EVO] Instalando runtime autónomo en $APP_DIR"
mkdir -p "$APP_DIR" "$UNIT_DIR" "$CONFIG_DIR" "$STATE_DIR"

# Replace previous runtime cleanly (never touch user config or logs)
rm -rf "$APP_DIR/daemon" "$APP_DIR/src" "$APP_DIR/node_modules"
mkdir -p "$APP_DIR/daemon" "$APP_DIR/src"

cp -a "$REPO_ROOT/daemon/." "$APP_DIR/daemon/"
cp -a "$REPO_ROOT/src/types" "$APP_DIR/src/types"
cp -a "$REPO_ROOT/package.json" "$APP_DIR/package.json"
if [ -f "$REPO_ROOT/package-lock.json" ]; then
  cp -a "$REPO_ROOT/package-lock.json" "$APP_DIR/package-lock.json"
fi

# Copy runtime packages needed by tsx so installed daemon does not depend on repository path
if [ "${EVO_SKIP_NODE_MODULES_COPY:-0}" = "1" ]; then
  TSX_CLI="$TSX_SRC_CLI"
else
  mkdir -p "$APP_DIR/node_modules"
  for pkg in tsx esbuild @esbuild get-tsconfig resolve-pkg-maps; do
    if [ -e "$REPO_ROOT/node_modules/$pkg" ]; then
      cp -a "$REPO_ROOT/node_modules/$pkg" "$APP_DIR/node_modules/"
    fi
  done
  TSX_CLI="$APP_DIR/node_modules/tsx/dist/cli.mjs"
fi

if [ ! -f "$TSX_CLI" ]; then
  echo "[EVO] ERROR: No se pudo resolver tsx en $TSX_CLI" >&2
  exit 1
fi

# Render the single systemd unit template with safely escaped substitutions
escape_sed() {
  printf '%s' "$1" | sed -e 's/[&|\\]/\\&/g'
}

sed \
  -e "s|__APP_DIR__|$(escape_sed "$APP_DIR")|g" \
  -e "s|__NODE_BIN__|$(escape_sed "$NODE_BIN")|g" \
  -e "s|__TSX_CLI__|$(escape_sed "$TSX_CLI")|g" \
  -e "s|__CONFIG_FILE__|$(escape_sed "$CONFIG_FILE")|g" \
  -e "s|__LOG_FILE__|$(escape_sed "$LOG_FILE")|g" \
  "$TEMPLATE_FILE" > "$UNIT_FILE"

chmod 644 "$UNIT_FILE"
echo "[EVO] Unidad generada desde plantilla única: $UNIT_FILE"

if [ "${EVO_SYSTEMD_SKIP_SYSTEMCTL:-0}" = "1" ]; then
  echo "[EVO] systemctl omitido por EVO_SYSTEMD_SKIP_SYSTEMCTL=1."
  exit 0
fi

if command -v systemctl >/dev/null 2>&1; then
  systemctl --user daemon-reload
  systemctl --user enable --now evo-daemon.service
  systemctl --user is-active --quiet evo-daemon.service || {
    echo "[EVO] ADVERTENCIA: El servicio no quedó activo. Revisa: journalctl --user -u evo-daemon.service -n 50" >&2
    exit 1
  }
  echo "[EVO] Servicio instalado e iniciado correctamente."
  echo "[EVO] Estado: systemctl --user status evo-daemon.service"
  echo "[EVO] Reinicio: systemctl --user restart evo-daemon.service"
  echo "[EVO] Detención: systemctl --user stop evo-daemon.service"
else
  echo "[EVO] systemctl no disponible en este entorno. Ejecuta manualmente:"
  echo "  $NODE_BIN $TSX_CLI $APP_DIR/daemon/index.ts"
fi
