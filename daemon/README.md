# EVO Linux Daemon 0.1 (Fase 2.1)

Servicio local HTTP de **EVO Console OS** encargado de conectar el frontend React (`LinuxPlatformAdapter` / `linuxBridge.ts`) con el sistema Linux real.

- Escucha exclusivamente en loopback: **`http://127.0.0.1:47610`**.
- Sin privilegios de root (`systemd --user`, `NoNewPrivileges=true`).
- Plantilla única `daemon/systemd/evo-daemon.service` renderizada por `daemon/install.sh` hacia un runtime autónomo en `~/.local/share/evo-console-os` (independiente de la ubicación del repositorio).
- Lanzamientos seguros sin shell (`spawn(cmd, args, { shell: false })`) y captura real de errores de `xdg-open` y procesos.
- Reutiliza Node.js 20+ y `tsx` del repositorio (cero dependencias externas adicionales).

## Estado real de implementación vs prueba física

| Área | Implementado | Verificado en pruebas automatizadas | Pendiente de prueba física en Linux |
| --- | --- | --- | --- |
| Steam (`libraryfolders.vdf`, `appmanifest_*.acf`, nativo + Flatpak) | Sí | Sí (`tests/daemon.test.ts`) | Verificación con cuenta/cliente Steam real |
| Heroic (Epic/Legendary + GOG `installed.json`) | Sí | Sí (`tests/daemon.test.ts`) | Verificación con biblioteca Heroic real |
| Lutris (YAML `games/*.yml`, `*.yaml`) | Sí | Sí (`tests/daemon.test.ts`) | SQLite `pga.db` no soportado en 0.1 |
| Nativo (`.desktop` `Categories=Game` + `.AppImage`) | Sí (parseo `Exec` con args/códigos de campo, `Path=`, `PATH`, `+x`) | Sí (`tests/daemon.test.ts`) | Variantes de `.desktop` en Fedora/Bazzite/Ubuntu |
| ROMs + detector de emuladores (15 emuladores, inc. `cemu`) | Sí (`flatpak list` + `PATH`) | Sí (`tests/daemon.test.ts`) | Ejecución real con ROMs e imágenes Flatpak |
| Lanzador (`xdg-open`, `OPENER_NOT_FOUND`, salida no-cero, salida temprana) | Sí | Sí (`tests/daemon.test.ts`) | Handoff real D-Bus/Wayland |
| Instalador/Desinstalador `systemd --user` | Sí (plantilla única + copia autónoma + `--purge`) | Sí (render y limpieza sin huérfanos con `EVO_SYSTEMD_SKIP_SYSTEMCTL=1`) | `systemctl --user start/restart/stop/enable` en sesión gráfica Linux |
| Telemetría CPU y GPU Intel (`sysfs`/`DRM`/`hwmon`) | Sí (`0x8086`, `temp1_input`, `gt_act_freq_mhz`, `energy1_input` delta, CPU tick delta) | Sí (árbol `sysfs` simulado y doble muestra temporal) | Lectura en GPU Intel (`i915`/`xe`) y AMD reales |
| Perfiles TDP / `cpufreq` / `rpm-ostree` / SDL3 / Gamescope | Parcial (perfiles persistidos en `daemon.json`) | Persistencia HTTP verificada | Helper privilegiado de kernel e integración de hardware |

## Requisitos

- Linux (diseñado para Fedora Atomic / Bazzite / Ubuntu / Arch / SteamOS).
- Node.js `>= 20.19.0` y dependencias instaladas (`npm ci` o `npm install`).
- Opcionales según uso: `flatpak`, Steam, Heroic Games Launcher, Lutris, `xdg-open`.

> **Compatibilidad en Windows (desarrollo):** El daemon y sus pruebas pueden ejecutarse en Windows (`npm run daemon:start` / `npm run daemon:test`). Los subsistemas exclusivos de Linux (`systemd --user`, `flatpak`, `sysfs`/`DRM`/`hwmon`) devuelven `null` o estado no disponible sin inventar valores.

## Instalación y gestión del servicio `systemd --user`

```bash
chmod +x daemon/install.sh daemon/uninstall.sh
./daemon/install.sh

# Ciclo de vida del servicio
systemctl --user status evo-daemon.service
systemctl --user start evo-daemon.service
systemctl --user restart evo-daemon.service
systemctl --user stop evo-daemon.service
journalctl --user -u evo-daemon.service -f

# Desinstalación limpia (conserva daemon.json y logs)
./daemon/uninstall.sh

# Desinstalación total (incluye configuración y logs)
./daemon/uninstall.sh --purge
```

## Ejecución manual y utilidades CLI

```bash
npm run daemon:start
npx tsx daemon/index.ts --status
npx tsx daemon/index.ts --diagnostics
npx tsx daemon/index.ts --rescan
```

## Configuración persistente

- Ruta por defecto: `~/.config/evo-console-os/daemon.json` (`$XDG_CONFIG_HOME/evo-console-os/daemon.json`).
- Variables opcionales: `EVO_DAEMON_CONFIG`, `EVO_DAEMON_LOG`, `EVO_APP_DIR`.
- Campos: `romDirs`, `nativeGameDirs`, `steamDirs`, `heroicDirs`, `lutrisDirs`, `allowedOrigins`, `logFilePath`, `performanceProfile`.

## Endpoints HTTP (`/v1/*`)

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/status` | Estado, versión del daemon, sistema base y contadores |
| `GET` | `/v1/capabilities` | Capacidades reales detectadas |
| `GET` | `/v1/hardware` | Hardware OS, `gpus[]` (Intel/AMD/NVIDIA vía DRM/`sysfs`), sensores y muestreo temporal |
| `GET` | `/v1/emulators` | Emuladores detectados vía Flatpak y `PATH` (`?refresh=1`) |
| `GET` | `/v1/sources` | Estado de proveedores (`steam`, `heroic`, `lutris`, `linux-native`, `roms-emulator`) |
| `GET` | `/v1/games` | Biblioteca real con filtros (`sourceId`, `platformId`, `installedOnly`, `search`, `refresh=1`) |
| `GET` | `/v1/games/:id` | Detalle de un juego real |
| `GET` | `/v1/games/:id/availability` | Verificación en disco y estado (`available`, `not_installed`, `missing_emulator`, `invalid_path`, `running`) |
| `POST` | `/v1/games/launch` | Lanzamiento validado exclusivamente contra el catálogo del daemon |
| `POST` | `/v1/games/rescan` | Reescaneo inmediato de proveedores y emuladores |
| `GET`/`POST` | `/v1/performance/profile` | Lectura y persistencia del perfil de rendimiento |
| `GET`/`POST` | `/v1/config` | Consulta y actualización de carpetas escaneadas con reescaneo automático |
| `GET` | `/v1/diagnostics` | Informe de diagnóstico y últimas entradas de log |
