# EVO CONSOLE OS — EVO Launcher 0.1.0

> **PLAY EVERYTHING. ONE SYSTEM.**

Interfaz principal de consola y lanzador multiplataforma diseñada para integrarse en un futuro sistema operativo Linux basado en **Fedora Atomic / Bazzite**.

Esta versión (`0.1.0`) es completamente ejecutable en entorno local como aplicación **React + TypeScript + Vite**. Opera de forma honesta en **modo DEMO** (sin emulación local ni telemetría inventada) y ya incluye la capa arquitectónica **`EvoPlatform`** preparada para conectarse a un futuro daemon local en Linux por HTTP.

---

## Pantallas incluidas

- **HOME** — Hero panorámico, juegos recientes, favoritos, acceso rápido a consolas y estado real del sistema (`DEMO` / `LINUX`, estado de conexión, emuladores instalados).
- **LIBRARY** — Catálogo multiplataforma con búsqueda instantánea, filtros por plataforma, favoritos, recientes y ordenación.
- **CONSOLES** — Taxonomía completa (Atari, Nintendo NES/SNES/GB/GBA/N64/DS/3DS/GameCube/Wii/Switch, Sega Master System/Genesis/Saturn/Dreamcast, PlayStation 1/2/3/4/5/PSP/PS Vita, Xbox/Xbox 360/Series). La presencia de una categoría no implica emulación instalada.
- **EMULATORS** — Registro de emuladores (RetroArch, PCSX2, RPCS3, Dolphin, PPSSPP, DuckStation, Flycast, melonDS, xemu, Azahar, Vita3K, Ryujinx, shadPS4, Xenia) con estado real de instalación y plantillas de configuración locales.
- **PERFORMANCE** — Propiedades de hardware reales expuestas por el navegador, sensores Linux marcados como no disponibles sin daemon, y perfiles de rendimiento (`Silencioso`, `Equilibrado`, `Rendimiento`, `Personalizado`).
- **SETTINGS** — Idioma (`Español` / `English`), Pantalla, Sonido (Web Audio opcional), Mandos (Gamepad API / preparación SDL), Biblioteca, Sistema (selector DEMO / LINUX, URL del daemon, estado de conexión y capacidades activas) y Actualizaciones.

---

## Requisitos

- **Node.js** `>= 20.19.0` (recomendado `22.x LTS`; probado con `v22.24.0`).
- **npm** `>= 10.0.0` (probado con `10.9.9`).
- Navegador moderno con soporte para ES2022 y opcionalmente Gamepad API (mandos Xbox / PlayStation).
- **No se requieren claves de API, `.env`, Firebase ni servicios cloud.**

---

## Instalación y ejecución local

### Windows 11 (PowerShell)

```powershell
git clone <URL_DEL_REPOSITORIO>
cd evo-console-os
npm ci
npm run dev
```

Abre `http://localhost:3000` en tu navegador.

### Linux / macOS

```bash
git clone <URL_DEL_REPOSITORIO>
cd evo-console-os
npm ci
npm run dev
```

---

## Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo Vite en el puerto `3000`. |
| `npm run build` | Compila la aplicación de producción en `dist/` y copia `src/assets/` mediante `vite.config.ts`. |
| `npm run preview` | Sirve localmente la compilación de producción (`http://localhost:4173`). |
| `npm run lint` | Ejecuta verificación estricta de tipos con `tsc --noEmit`. |
| `npm run typecheck` | Alias de `tsc --noEmit`. |
| `npm run test` | Ejecuta las pruebas automatizadas del núcleo `EvoPlatform` con `tsx`. |
| `npm run daemon:start` | Inicia el **EVO Linux Daemon 0.1** en `http://127.0.0.1:47610`. |
| `npm run daemon:typecheck` | Verifica tipos de `daemon/` con `daemon/tsconfig.json`. |
| `npm run daemon:test` | Ejecuta las pruebas automatizadas del daemon (proveedores, instalador, lanzador y telemetría). |
| `npm run clean` | Elimina `dist/` y `server.js` de forma multiplataforma (Windows/Linux/macOS). |

---

## Recursos y fuentes

- **Imágenes locales:** activos de marca EVO y vistas en `src/assets/images/` gestionados con `src/services/mediaResolver.ts`. El plugin `copy-unbundled-src-assets` en `vite.config.ts` los copia a `dist/src/assets/` durante `npm run build`.
- **Fuentes:** `@fontsource/barlow-condensed`, `@fontsource/manrope` y `@fontsource/jetbrains-mono` empaquetadas localmente (sin depender de CDN en producción).

---

## Dependencias heredadas de Google AI Studio

La plantilla inicial incluyó en `package.json` las siguientes dependencias que **NO se importan ni usan** en `src/` ni en `tests/`:

- `@google/genai`
- `express` / `@types/express`
- `dotenv`

Se mantienen intactas en `0.1.0` para no alterar la compatibilidad de exportación desde Google AI Studio; pueden eliminarse en un PR dedicado cuando el proyecto opere exclusivamente fuera de AI Studio.

---

## Solución de errores frecuentes

- **Error `npm ci` si no coincide el lockfile:** asegúrate de usar Node `>= 20.19.0` y `npm >= 10.0.0`. Si actualizas dependencias, regenera `package-lock.json` con `npm install`.
- **Puerto `3000` ocupado:** detén el proceso previo o ejecuta `npx vite --port=3001`.
- **Imágenes ausentes tras `vite build`:** no elimines el plugin `copy-unbundled-src-assets` de `vite.config.ts`.
- **En modo `LINUX` aparece `ERROR` o `DAEMON_DISCONNECTED`:** asegúrate de tener iniciado el daemon local (`npm run daemon:start` o `systemctl --user status evo-daemon.service`) en `http://127.0.0.1:47610`. Para explorar sin daemon, usa el modo `DEMO` en `SETTINGS → Sistema`.
- **Sensores en `null`:** comportamiento intencional cuando el hardware/SO no expone sensores verificables o aún falta la segunda muestra temporal (`≥200 ms`) para CPU/energía.

---

## Documentación técnica

- [`daemon/README.md`](daemon/README.md) — EVO Linux Daemon 0.1 (Fase 2.2): validación Node `>=20.19.0`, parser FreeDesktop `Exec=`, instalación autónoma `systemd --user`, telemetría Intel/CPU y matriz de estado.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Arquitectura, contratos, adaptadores y persistencia.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Estado real por etapas y pendientes de Linux.
- [`docs/CODEX-HANDOFF.md`](docs/CODEX-HANDOFF.md) — Guía de traspaso para continuar el desarrollo en OpenAI Codex.
