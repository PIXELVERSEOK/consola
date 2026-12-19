# EVO Linux Daemon 0.1 (Fase 2.2)

Servicio local HTTP de **EVO Console OS** encargado de conectar el frontend React (`LinuxPlatformAdapter` / `linuxBridge.ts`) con el sistema Linux real.

- Escucha exclusivamente en loopback: **`http://127.0.0.1:47610`**.
- Sin privilegios de root (`systemd --user`, `NoNewPrivileges=true`).
- Validación semántica estricta de **Node.js `>= 20.19.0`** en `daemon/install.sh`.
- Runtime autónomo en `~/.local/share/evo-console-os` (no depende del checkout del repositorio ni permite referencias accidentales a `node_modules` del proyecto original con `EVO_SKIP_NODE_MODULES_COPY=1`).
- Parser FreeDesktop `Exec=` conforme a especificación (`%i`, `%c`, `%k`, `%%`, omisión de `%f`/`%F`/`%u`/`%U`, comillas simples literales, comillas dobles/escapes, rechazo de códigos desconocidos/malformados y cero expansión de shell).
- Lanzamientos seguros sin shell (`spawn(cmd, args, { shell: false })`) diferenciando ejecutable ausente, emulador ausente, lanzador URI/Flatpak ausente, fallo de ejecución y entrega correcta a gestor externo.

## Estado real: implementado vs verificado vs pendiente físico

### 1. Implementado
- Proveedores: Steam (`libraryfolders.vdf`, `appmanifest_*.acf`, nativo + Flatpak), Heroic (Epic/Legendary + GOG), Lutris (YAML locales), Nativo (`.desktop` `Categories=Game` + `.AppImage`), ROMs y detector de 15 emuladores (incluye `cemu`).
- Validación semántica Node.js `>= 20.19.0`, instalación autónoma unificada (`daemon/systemd/evo-daemon.service` + `daemon/install.sh` + `daemon/uninstall.sh`).
- Telemetría OS + `sysfs`/`DRM`/`hwmon` para GPU Intel (`0x8086`), AMD (`0x1002`), NVIDIA (`0x10de`) y muestreo temporal CPU/energía (`≥200 ms`).

### 2. Verificado mediante pruebas automatizadas (`tests/daemon.test.ts` — 17 suites)
- Límites Node.js: `20.0.0`, `20.18.0`, `20.18.9` rechazados; `20.19.0`, `21.7.3`, `22.14.0`, `24.0.0` aceptados.
- Parser FreeDesktop `Exec=`: `%i` (`--icon <Icon>`), `%c` (`Name`), `%k` (ruta `.desktop`), `%%` (`%`), `%f`/`%F`/`%u`/`%U`, espacios, comillas dobles y escapes, comillas simples literales, rechazo de códigos desconocidos/malformados y no expansión de `$HOME`/backticks.
- Instalación autónoma: fallo controlado con `EVO_SKIP_NODE_MODULES_COPY=1` sin dependencias, arranque real del daemon desde `$APP_DIR` después de **borrar** el checkout temporal, y desinstalación limpia conservando `daemon.json` (`--purge` para borrado total).
- Lanzamiento real: Steam/Heroic/Lutris URI, ausencia y salida no-cero de `xdg-open`, ausencia de `flatpak`/binario de emulador, y prueba real de `shell: false` con metacaracteres de shell.
- Telemetría GPU Intel y deltas temporales CPU/energía sobre árbol `sysfs` simulado.

### 3. Pendiente de validar en una distribución Linux real
- `systemctl --user start/restart/stop/enable/status` en sesión gráfica real (Fedora/Bazzite/Ubuntu/Arch).
- Handoff D-Bus/Wayland real de `xdg-open` hacia Steam, Heroic y Lutris instalados.
- Ejecución de ROMs con emuladores Flatpak y binarios reales.
- Lecturas reales de GPU Intel (`i915`/`xe`), AMD y ventiladores en hardware físico.

### 4. Limitaciones conocidas (0.1)
- **Lutris**: se escanean archivos YAML locales (`games/*.yml`, `*.yaml`); la base SQLite `pga.db` aún no se consulta.
- **Intel `gpuUsagePct`**: `i915`/`xe` no expone `gpu_busy_percent` estándar en `sysfs` sin permisos adicionales (`perf`/`intel_gpu_top`), por lo que se devuelve `null` sin inventar valores.
- **Perfiles TDP / `cpufreq`**: se persisten en `daemon.json`, pero la escritura directa en kernel requiere helper privilegiado futuro.
- **Gamescope / Wayland / mandos SDL3 / `rpm-ostree`**: fuera del alcance de esta versión 0.1.

## Instalación y gestión en Linux

```bash
chmod +x daemon/install.sh daemon/uninstall.sh
./daemon/install.sh

systemctl --user status evo-daemon.service
systemctl --user restart evo-daemon.service
systemctl --user stop evo-daemon.service
journalctl --user -u evo-daemon.service -f

# Desinstalación (conserva configuración y logs)
./daemon/uninstall.sh
# Desinstalación total
./daemon/uninstall.sh --purge
```

## Ejecución manual y CLI

```bash
npm run daemon:start
npx tsx daemon/index.ts --status
npx tsx daemon/index.ts --diagnostics
npx tsx daemon/index.ts --rescan
```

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
