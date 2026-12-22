# Arquitectura — EVO CONSOLE OS (0.1.0 / Fase 2.2)

## 1. Visión general

EVO CONSOLE OS se compone de dos capas desacopladas dentro del mismo repositorio:

1. **EVO Launcher (frontend SPA):** construido con **React 19**, **TypeScript**, **Vite 8** y **Tailwind CSS v4** (8 vistas).
2. **EVO Linux Daemon 0.1 (`daemon/`):** servicio local HTTP en Node.js/TypeScript que escucha exclusivamente en loopback (`http://127.0.0.1:47610`) y se gestiona como servicio sin privilegios `systemd --user`.

El frontend interactúa con ambos entornos mediante el contrato tipado **`EvoPlatform`**:
- **Modo `DEMO`:** 100% en navegador con `localStorage`, solo datos `DEMO` / `demo_only` / `demo_virtual`, sin sensores ni lanzamientos simulados.
- **Modo `LINUX`:** consume los endpoints `/v1/*` del daemon real sin mezclar nunca entradas del catálogo `DEMO`.

## 2. Estructura real de carpetas

```text
.
├── .github/workflows/ci.yml          # CI en GitHub Actions (Node 22.x: build, typechecks, test:all)
├── package.json                      # Scripts (incluye test:all y daemon:*)
├── package-lock.json                 # Lockfile reproducible para npm ci
├── tsconfig.json                     # TypeScript frontend
├── vite.config.ts                    # Vite + Tailwind v4 + copia de src/assets/
├── daemon/
│   ├── README.md                     # Documentación técnica y estado del daemon
│   ├── tsconfig.json                 # TypeScript específico del daemon
│   ├── index.ts                      # Punto de entrada y CLI (--status, --diagnostics, --rescan, --port, --config)
│   ├── config.ts                     # Configuración XDG daemon.json (sin sobrescribir JSON corrupto)
│   ├── logger.ts                     # Registro persistente en daemon.log
│   ├── fsUtils.ts                    # Helpers FS, stableEntitySlug y parser FreeDesktop Exec=
│   ├── hardware.ts                   # Sondeo OS + sysfs/DRM/hwmon (Intel, AMD, NVIDIA) y deltas temporales
│   ├── launcher.ts                   # SafeGameLauncher con spawn(cmd, args, { shell: false })
│   ├── server.ts                     # Servidor HTTP loopback /v1/*
│   ├── path_guard.sh                 # Validador compartido de rutas seguras EVO_APP_DIR
│   ├── install.sh                    # Instalador con Node >=20.19.0 estable, staging, backup y rollback
│   ├── uninstall.sh                  # Desinstalador limpio (conserva config/logs salvo --purge)
│   ├── systemd/evo-daemon.service    # Plantilla única de servicio systemd --user
│   └── providers/
│       ├── index.ts
│       ├── types.ts
│       ├── steamProvider.ts          # libraryfolders.vdf, appmanifest_*.acf, nativo + Flatpak
│       ├── heroicProvider.ts         # Epic/Legendary + GOG installed.json
│       ├── lutrisProvider.ts         # YAML locales en games/
│       ├── nativeProvider.ts         # .desktop Categories=Game + .AppImage
│       ├── romProvider.ts            # Escáner de ROMs por carpeta/extensión
│       └── emulatorProvider.ts       # Detector de 15 emuladores (incluye cemu)
├── src/
│   ├── types/
│   │   ├── evo.ts                    # Tipos de dominio (incluye GameAvailabilityState con 'unknown')
│   │   └── platform.ts               # Contrato EvoPlatform y GameSourceProvider
│   ├── data/                         # Consolas, emuladores, catálogo DEMO (12), i18n es/en
│   ├── services/
│   │   ├── linuxBridge.ts            # Rutas /v1/*, normalización URL y parsers estrictos
│   │   ├── storage.ts                # Persistencia v2 separada + migración v1
│   │   ├── sound.ts                  # Feedback Web Audio opcional
│   │   └── platforms/
│   │       ├── index.ts              # Factoría createEvoPlatform()
│   │       ├── demoPlatform.ts       # Adaptador DEMO
│   │       └── linuxPlatform.ts      # Adaptador LINUX HTTP
│   ├── hooks/                        # useEvoPlatform, useInputNav
│   ├── components/                   # TopBar, ControlHints, GameCover, GameDetailModal
│   └── views/                        # Home, Library, PcGames, Consoles, Emulators, Performance, Captures, Settings
└── tests/
    ├── platform.test.ts              # 14 suites del contrato, adaptadores y parsers estrictos
    └── daemon.test.ts                # 27 suites de proveedores, CLI, launcher, telemetría, instalador y path_guard
```

## 3. Contratos y parsers estrictos (`src/services/linuxBridge.ts`)

- **`parseDaemonGameItem()`:**
  - Exige `recordType` válido (`DEMO` | `REAL`); nunca asume `REAL` por defecto.
  - Exige `sourceId` conocido; rechaza `REAL` con `sourceId: 'demo-catalog'`.
  - Exige `verificationStatus` válido (`DEMO` | `REAL` | `UNVERIFIED`) coherente con `recordType` (`DEMO` no puede ser `REAL` ni `REAL` ser `DEMO`).
  - Valida `installState` y `availabilityState`: si faltan se mapean explícitamente a `'unknown'` (nunca a `'available'`); si son inválidos se rechaza el registro (`null`).
- **`parseDaemonSourceDescriptor()`:**
  - Exige `status` válido, `supportsInstallCheck` y `supportsLaunch` como booleanos explícitos (conservando siempre `false`) y conteos enteros no negativos (`gameCount`, `installedCount`).
  - Ante fuentes no reportadas o inválidas, `LinuxPlatformAdapter` devuelve `supportsInstallCheck: false` y `supportsLaunch: false`.

## 4. Instalación autónoma, staging/rollback y protección de rutas

- **`daemon/path_guard.sh`** (compartido por `install.sh` y `uninstall.sh`):
  - Rechaza `EVO_APP_DIR` vacío, solo espacios, con caracteres de control, enlaces simbólicos, `/`, rutas de un solo segmento, rutas críticas del sistema, `$HOME` y sus ancestros, directorios base XDG, raíz/ancestro/interior del repositorio, directorio del script ejecutor y `PWD` del llamante (o sus ancestros).
- **`daemon/install.sh`:**
  - Exige Node.js estable `>= 20.19.0` (rechaza prerelease y cadenas malformadas).
  - Copia `daemon/`, `src/types`, `package.json`, `package-lock.json` y dependencias requeridas a un directorio temporal `.evo-install-stage.*` dentro del padre de `$APP_DIR`.
  - Valida todos los archivos requeridos, permisos ejecutables y `tsx`/`esbuild`/`tsx/dist/cli.mjs` antes de tocar `$APP_DIR`.
  - Con `EVO_SKIP_NODE_MODULES_COPY=1` reutiliza `$APP_DIR/node_modules` dentro del staging sin destruir la instalación previa.
  - Respalda `$APP_DIR` y la unidad systemd antes de intercambiarlos; mediante `trap EXIT/INT/TERM` revierte ambos (o elimina la unidad nueva si era instalación fresca) ante cualquier fallo posterior al swap.
  - Preserva `daemon.json` y `daemon.log` del usuario y limpia temporales/respaldos al terminar.
- **`daemon/uninstall.sh`:**
  - Valida `EVO_APP_DIR` con `path_guard.sh` y elimina la unidad, drop-ins y runtime sin dejar huérfanos, conservando configuración y logs salvo `--purge`.

## 5. Persistencia separada (`src/services/storage.ts`)

- **Preferencias de usuario (`evo_console_os_user_prefs_v2`):** `favoriteIds`, `emulatorConfigs`, `performance`, `settings`.
- **Datos de sistema (`evo_console_os_system_data_v2`):** `recentGameIds`, `playTimes`, `lastPlayedMap`, `lastUpdateCheckIso`.
- Incluye migración automática desde `evo_console_os_v010_state`.

## 6. Estado de verificación

- **Implementado en código:** todo el alcance de EVO Launcher 0.1.0, EVO Linux Daemon 0.1 (Fase 2.2), parsers estrictos, staging/rollback, `path_guard.sh`, `test:all` y CI.
- **Cubierto por pruebas automatizadas:** 14 suites en `tests/platform.test.ts` + 27 suites en `tests/daemon.test.ts`.
- **Validado mediante ejecución real:** round-trip HTTP real `LinuxPlatformAdapter ↔ EvoDaemonServer`, arranque autónomo tras borrar checkout temporal, instalación/actualización/rollback/desinstalación reales en directorios temporales aislados y ejecución `shell: false`.
- **Pendiente de validación en hardware Linux:** `systemctl --user` en sesión gráfica real, `xdg-open` D-Bus/Wayland real, emuladores Flatpak/binarios reales y sensores físicos Intel/AMD/NVIDIA.
- **Funcionalidades futuras:** SQLite `pga.db` de Lutris, `gpuUsagePct` Intel vía `perf`/`intel_gpu_top`, escritura TDP/`cpufreq` privilegiada, Gamescope/Wayland, SDL3/udev y `rpm-ostree`/`bootc`.
