#!/usr/bin/env bash
set -euo pipefail

# Unified, reproducible, autonomous installer for EVO Linux Daemon (unprivileged systemd --user service)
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

MIN_NODE_VERSION="20.19.0"

if [ ! -f "$TEMPLATE_FILE" ]; then
  echo "[EVO] ERROR: No se encontró la plantilla systemd: $TEMPLATE_FILE" >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "[EVO] ERROR: Node.js (>= $MIN_NODE_VERSION) no está instalado." >&2
  exit 1
fi

NODE_BIN="$(command -v node)"
NODE_VERSION_RAW="$("$NODE_BIN" -v 2>/dev/null || true)"
NODE_VERSION="${NODE_VERSION_RAW#v}"

# Strict semantic version comparison: require >= 20.19.0 (reject 20.0.0 .. 20.18.x and < 20)
if ! IFS='.' read -r NODE_MAJOR NODE_MINOR NODE_PATCH <<< "${NODE_VERSION%%-*}"; then
  echo "[EVO] ERROR: No se pudo interpretar la versión de Node.js detectada: '$NODE_VERSION_RAW'. Requisito mínimo: $MIN_NODE_VERSION." >&2
  exit 1
fi

if ! [[ "${NODE_MAJOR:-}" =~ ^[0-9]+$ && "${NODE_MINOR:-}" =~ ^[0-9]+$ && "${NODE_PATCH:-0}" =~ ^[0-9]+$ ]]; then
  echo "[EVO] ERROR: Versión de Node.js inválida detectada: '$NODE_VERSION_RAW'. Requisito mínimo: $MIN_NODE_VERSION." >&2
  exit 1
fi

NODE_PATCH="${NODE_PATCH:-0}"
REQ_MAJOR=20
REQ_MINOR=19
REQ_PATCH=0

VERSION_OK=0
if [ "$NODE_MAJOR" -gt "$REQ_MAJOR" ]; then
  VERSION_OK=1
elif [ "$NODE_MAJOR" -eq "$REQ_MAJOR" ]; then
  if [ "$NODE_MINOR" -gt "$REQ_MINOR" ]; then
    VERSION_OK=1
  elif [ "$NODE_MINOR" -eq "$REQ_MINOR" ] && [ "$NODE_PATCH" -ge "$REQ_PATCH" ]; then
    VERSION_OK=1
  fi
fi

if [ "$VERSION_OK" -ne 1 ]; then
  echo "[EVO] ERROR: Node.js v$NODE_VERSION detectado. Se requiere Node.js >= v$MIN_NODE_VERSION." >&2
  exit 1
fi

echo "[EVO] Node.js v$NODE_VERSION cumple el requisito mínimo (>= v$MIN_NODE_VERSION)."
echo "[EVO] Instalando runtime autónomo en $APP_DIR"
mkdir -p "$APP_DIR" "$UNIT_DIR" "$CONFIG_DIR" "$STATE_DIR"

# Preserve existing $APP_DIR/node_modules only when EVO_SKIP_NODE_MODULES_COPY=1
rm -rf "$APP_DIR/daemon" "$APP_DIR/src"
mkdir -p "$APP_DIR/daemon" "$APP_DIR/src"

cp -a "$REPO_ROOT/daemon/." "$APP_DIR/daemon/"
cp -a "$REPO_ROOT/src/types" "$APP_DIR/src/types"
cp -a "$REPO_ROOT/package.json" "$APP_DIR/package.json"
if [ -f "$REPO_ROOT/package-lock.json" ]; then
  cp -a "$REPO_ROOT/package-lock.json" "$APP_DIR/package-lock.json"
fi

# Required runtime packages for tsx inside the autonomous installation directory
REQUIRED_PKGS=(tsx esbuild)

if [ "${EVO_SKIP_NODE_MODULES_COPY:-0}" != "1" ]; then
  rm -rf "$APP_DIR/node_modules"
  mkdir -p "$APP_DIR/node_modules"
  for pkg in tsx esbuild @esbuild get-tsconfig resolve-pkg-maps; do
    if [ -e "$REPO_ROOT/node_modules/$pkg" ]; then
      cp -a "$REPO_ROOT/node_modules/$pkg" "$APP_DIR/node_modules/"
    fi
  done
fi

# Verify ALL required runtime dependencies exist strictly inside $APP_DIR/node_modules
MISSING_PKGS=()
for pkg in "${REQUIRED_PKGS[@]}"; do
  if [ ! -e "$APP_DIR/node_modules/$pkg" ]; then
    MISSING_PKGS+=("$pkg")
  fi
done

TSX_CLI="$APP_DIR/node_modules/tsx/dist/cli.mjs"
if [ "${#MISSING_PKGS[@]}" -gt 0 ] || [ ! -f "$TSX_CLI" ]; then
  echo "[EVO] ERROR: El runtime autónomo en $APP_DIR está incompleto (faltan dependencias: ${MISSING_PKGS[*]:-tsx/dist/cli.mjs})." >&2
  echo "[EVO] No se generó la unidad systemd para evitar referencias al checkout del repositorio." >&2
  exit 1
fi

# Render the single systemd unit template pointing EXCLUSIVELY to $APP_DIR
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
