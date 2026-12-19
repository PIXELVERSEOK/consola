# EVO Linux Daemon 0.1

Servicio local HTTP de **EVO Console OS** encargado de conectar el frontend React (`LinuxPlatformAdapter` / `linuxBridge.ts`) con el sistema Linux real.

- Escucha exclusivamente en loopback: **`http://127.0.0.1:47610`**.
- Sin privilegios de root (`systemd --user`, `NoNewPrivileges=true`).
- Sin ejecución por shell: los lanzamientos usan `spawn(cmd, args, { shell: false })` con argumentos separados.
- Reutiliza Node.js 20+ y `tsx` del repositorio (cero dependencias externas adicionales).

## Requisitos

- Linux (probado para Fedora / Bazzite / Ubuntu / Arch / SteamOS).
- Node.js `>= 20.19.0` y dependencias instaladas (`npm install`).
- Opcionales según lo que uses: `flatpak`, Steam, Heroic Games Launcher, Lutris, `xdg-open`.

> **Compatibilidad en Windows (desarrollo):** El daemon y sus pruebas unitarias pueden ejecutarse en Windows para desarrollo local (`npm run daemon:start` / `npm run daemon:test`). Las funciones exclusivas de Linux (`systemd --user`, `flatpak`, lectura térmica `sysfs`/`hwmon`) se degradan de forma honesta devolviendo `null` o estado no disponible sin inventar valores.

## Instalación como servicio `systemd --user`

```bash
chmod +x daemon/install.sh daemon/uninstall.sh
./daemon/install.sh
```

## Ejecución manual y utilidades CLI

```bash
# Iniciar daemon en primer plano
npm run daemon:start

# Consultar estado del servicio activo
npx tsx daemon/index.ts --status

# Obtener diagnóstico completo (hardware, proveedores, contadores, últimos logs)
npx tsx daemon/index.ts --diagnostics

# Forzar reescaneo de biblioteca y emuladores sin reiniciar
npx tsx daemon/index.ts --rescan

# Verificar servicio systemd
systemctl --user status evo-daemon.service
journalctl --user -u evo-daemon.service -f
```

## Desinstalación

```bash
./daemon/uninstall.sh
```

## Configuración persistente

Archivo generado automáticamente en:

- Linux: `~/.config/evo-console-os/daemon.json` (o `$XDG_CONFIG_HOME/evo-console-os/daemon.json`).
- Sobreescribible con `EVO_DAEMON_CONFIG=/ruta/daemon.json` o `--config /ruta/daemon.json`.

Campos principales:

- `romDirs`: array de `{ "path": "/ruta/roms", "platformId": "ps2" }` (`platformId` es opcional).
- `nativeGameDirs`: carpetas donde buscar archivos `.AppImage` (no trata binarios arbitrarios como juegos).
- `steamDirs`, `heroicDirs`, `lutrisDirs`: rutas nativas y Flatpak escaneadas.
- `allowedOrigins`: orígenes locales autorizados para CORS.
- `logFilePath`: ruta del archivo de logs (`~/.local/state/evo-console-os/daemon.log`).

## Endpoints HTTP (`/v1/*`)

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/status` | Estado, versión del daemon, sistema base y contadores |
| `GET` | `/v1/capabilities` | Capacidades reales detectadas |
| `GET` | `/v1/hardware` | Hardware OS + sensores `sysfs`/`hwmon` reales (o `null`) |
| `GET` | `/v1/emulators` | Emuladores detectados vía Flatpak y `PATH` (`?refresh=1`) |
| `GET` | `/v1/sources` | Estado de proveedores (`steam`, `heroic`, `lutris`, `linux-native`, `roms-emulator`) |
| `GET` | `/v1/games` | Biblioteca real con filtros (`sourceId`, `platformId`, `installedOnly`, `search`, `refresh=1`) |
| `GET` | `/v1/games/:id` | Detalle de un juego real |
| `GET` | `/v1/games/:id/availability` | Verificación en disco + estado de lanzamiento (`available`, `not_installed`, `missing_emulator`, `invalid_path`, `running`) |
| `POST` | `/v1/games/launch` | Lanzamiento validado exclusivamente contra el catálogo del daemon |
| `POST` | `/v1/games/rescan` | Reescaneo inmediato de proveedores y emuladores |
| `GET`/`POST` | `/v1/performance/profile` | Lectura y persistencia del perfil de rendimiento |
| `GET`/`POST` | `/v1/config` | Consulta y actualización de carpetas escaneadas con reescaneo automático |
| `GET` | `/v1/diagnostics` | Informe de diagnóstico y últimas entradas de log |

## Limitaciones actuales (0.1)

- **Lutris**: se escanean archivos YAML locales (`games/*.yml` / `*.yaml`); la base SQLite `pga.db` aún no se consulta.
- **Perfiles TDP / `cpufreq`**: se persisten en `daemon.json`, pero la escritura directa de kernel/hardware requiere un helper privilegiado futuro.
- **Sensors CPU%/GPU%**: no se simulan; se devuelven como `null` hasta implementar muestreo por ventana temporal / DRM.
- **Gamescope / Wayland / mandos SDL3 / `rpm-ostree`**: fuera del alcance de esta versión 0.1.
