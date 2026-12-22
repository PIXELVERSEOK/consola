# EVO CONSOLE OS — EVO Launcher 0.1.0 & EVO Linux Daemon 0.1

> **PLAY EVERYTHING. ONE SYSTEM.**

Interfaz principal de consola y lanzador multiplataforma en **React 19 + TypeScript + Vite 8**, acompañada por el servicio local **EVO Linux Daemon 0.1** (`daemon/`), diseñada para integrarse con **Fedora Atomic / Bazzite** y otras distribuciones Linux.

Opera en dos modos separados mediante el contrato tipado **`EvoPlatform`**:
- **Modo `DEMO`:** funciona en navegador con `localStorage`, expone solo propiedades reales del navegador y nunca simula lanzamientos exitosos ni sensores falsos.
- **Modo `LINUX`:** se conecta por HTTP exclusivamente a `http://127.0.0.1:47610` con validación estricta de contratos (`parseDaemonGameItem` y `parseDaemonSourceDescriptor`).

---

## Pantallas incluidas (8 vistas)

- **HOME** — Hero panorámico, juegos recientes, favoritos, acceso rápido a consolas y estado real (`DEMO` / `LINUX`, conexión y emuladores).
- **LIBRARY** — Catálogo multiplataforma con búsqueda, filtros por plataforma/fuente, favoritos, recientes y ordenación.
- **PC GAMES** — Acceso dedicado a fuentes de PC (`steam`, `heroic`, `lutris`, `linux-native`).
- **CONSOLES** — Taxonomía de consolas retro y modernas. La presencia de una categoría no implica emulación instalada.
- **EMULATORS** — Registro de emuladores (15 perfiles en el daemon incluyendo `cemu`) con estado real de detección y plantillas locales.
- **PERFORMANCE** — Propiedades del navegador / hardware Linux reportado por el daemon, sensores en `null` cuando no están disponibles y perfiles de rendimiento.
- **CAPTURES** — Vista de capturas locales de interfaz.
- **SETTINGS** — Idioma (`es` / `en`), Pantalla, Sonido, Mandos, Biblioteca, Sistema (selector `DEMO` / `LINUX`, URL del daemon, diagnóstico) y Actualizaciones.

---

## Requisitos

- **Node.js** estable `>= 20.19.0` (recomendado `22.x LTS`; `daemon/install.sh` rechaza prerelease y versiones malformadas).
- **npm** `>= 10.0.0`.
- **No se requieren claves de API, `.env`, Firebase ni servicios cloud.**

---

## Instalación y ejecución local

```bash
git clone <URL_DEL_REPOSITORIO>
cd consola
npm ci
npm run dev
```

En Windows 11 (PowerShell), los mismos comandos funcionan abriendo `http://localhost:3000`.

---

## Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Servidor de desarrollo Vite en el puerto `3000`. |
| `npm run build` | Compila la aplicación en `dist/` y copia `src/assets/`. |
| `npm run preview` | Sirve localmente la compilación de producción (`http://localhost:4173`). |
| `npm run lint` | Verificación de tipos del frontend (`tsc --noEmit`). |
| `npm run typecheck` | Alias de `tsc --noEmit`. |
| `npm test` | Ejecuta las 14 suites del núcleo `EvoPlatform` (`tests/platform.test.ts`). |
| `npm run daemon:start` | Inicia EVO Linux Daemon 0.1 en `http://127.0.0.1:47610`. |
| `npm run daemon:typecheck` | Verifica tipos de `daemon/` (`daemon/tsconfig.json`). |
| `npm run daemon:test` | Ejecuta las 27 suites del daemon (`tests/daemon.test.ts`). |
| `npm run test:all` | Ejecuta `npm test`, `npm run daemon:test`, `npm run typecheck` y `npm run daemon:typecheck`. |
| `npm run clean` | Elimina `dist/` y `server.js` de forma multiplataforma. |

CI automático configurado en `.github/workflows/ci.yml` (push y PR a `main`, Node.js `22.x`).

---

## Estado real del proyecto

- **Implementado en código:** frontend de 8 vistas, contrato `EvoPlatform`, parsers estrictos (`linuxBridge.ts`), `GameAvailabilityState` con `'unknown'`, EVO Linux Daemon 0.1 (`daemon/`), proveedores (`steam`, `heroic`, `lutris`, `linux-native`, `roms-emulator`), detector de 15 emuladores, instalador con staging + backup + rollback (`daemon/install.sh`), protección compartida de rutas (`daemon/path_guard.sh`), desinstalador limpio (`daemon/uninstall.sh`) y workflow CI.
- **Cubierto por pruebas automatizadas:** 14 suites en `tests/platform.test.ts` (incluyendo parsers estrictos de juegos/fuentes) y 27 suites en `tests/daemon.test.ts` (incluyendo staging, fallos preservando runtime/config/logs, rollback real ante fallo de `systemctl` y protección de rutas en instalador/desinstalador).
- **Validado mediante ejecución real:** arranque autónomo del daemon desde `$APP_DIR` tras eliminar el checkout temporal, peticiones HTTP reales entre `LinuxPlatformAdapter` y `EvoDaemonServer`, ejecución con `shell: false`, instalación, actualización, rollback y desinstalación en directorios temporales aislados.
- **Pendiente de validación en hardware Linux:** `systemctl --user` en sesión gráfica real (Fedora Atomic / Bazzite / Ubuntu / Arch), handoff D-Bus/Wayland real de `xdg-open` hacia Steam/Heroic/Lutris, ejecución real de emuladores Flatpak/binarios y sensores `sysfs`/DRM/hwmon reales en GPU Intel/AMD/NVIDIA.
- **Funcionalidades futuras:** lectura SQLite `pga.db` de Lutris, `gpuUsagePct` real para Intel (`perf`/`intel_gpu_top`), escritura de perfiles TDP/`cpufreq` mediante helper privilegiado, Gamescope/Wayland, SDL3/udev y actualizaciones atómicas `rpm-ostree`/`bootc`.

---

## Recursos, fuentes y dependencias heredadas

- **Imágenes locales:** activos en `src/assets/images/` copiados por `copy-unbundled-src-assets` en `vite.config.ts`.
- **Fuentes empaquetadas:** `@fontsource/barlow-condensed`, `@fontsource/manrope`, `@fontsource/jetbrains-mono`.
- **Dependencias heredadas sin uso activo en `src/` ni `daemon/`:** `@google/genai`, `express`, `@types/express` y `dotenv` (conservadas por compatibilidad con la plantilla inicial).

---

## Documentación técnica

- [`daemon/README.md`](daemon/README.md) — EVO Linux Daemon 0.1 (Fase 2.2), instalación segura, endpoints `/v1/*` y matriz de estado.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Arquitectura actual, estructura real, contratos, parsers estrictos y flujo de instalación/rollback.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Estado consolidado por las 5 categorías de verificación y funcionalidades futuras.
- [`docs/CODEX-HANDOFF.md`](docs/CODEX-HANDOFF.md) — Guía de traspaso.
