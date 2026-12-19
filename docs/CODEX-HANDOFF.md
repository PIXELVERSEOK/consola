# CODEX HANDOFF — EVO CONSOLE OS

Guía operativa para continuar **EVO CONSOLE OS (EVO Launcher 0.1.0)** en **OpenAI Codex** fuera de Google AI Studio.

## 1. Archivos que debes leer primero (en orden)

1. `README.md` — Requisitos, comandos y dependencias heredadas.
2. `docs/ARCHITECTURE.md` — Estructura real y contrato `EvoPlatform`.
3. `src/types/platform.ts` — Contrato tipado de plataforma y errores de lanzamiento.
4. `src/services/linuxBridge.ts` — Rutas HTTP previstas y validador de URL.
5. `src/services/platforms/demoPlatform.ts` y `src/services/platforms/linuxPlatform.ts` — Adaptadores actuales.
6. `src/services/storage.ts` — Separación v2 de preferencias y datos de sistema.
7. `src/hooks/useEvoPlatform.ts` y `src/App.tsx` — Conexión entre servicios e interfaz.
8. `tests/platform.test.ts` — Suite de verificación actual (`8/8`).

## 2. Arquitectura que debes preservar

- Mantener la separación estricta entre **UI** (`src/views/`, `src/components/`), **estado/hooks** (`src/hooks/`), **datos** (`src/data/`) y **servicios de plataforma** (`src/services/platforms/`).
- Todo acceso futuro al sistema operativo debe pasar por el contrato **`EvoPlatform`**. No llames `fetch` directamente desde vistas o componentes.
- Mantener los 4 estados reales de conexión: `DISCONNECTED`, `CONNECTING`, `CONNECTED`, `ERROR`.
- Mantener la separación de almacenamiento `USER_PREFS_STORAGE_KEY` vs `SYSTEM_DATA_STORAGE_KEY`.
- Mantener la navegación por teclado (`Q/E`, `Esc`, `Tab`) y Gamepad API (`src/hooks/useInputNav.ts`).

## 3. Restricciones de modificación

- **No inventar** telemetría, temperaturas, porcentajes de carga ni emuladores instalados cuando el daemon Linux no está conectado.
- **No mostrar** un lanzamiento como exitoso en modo `DEMO` ni cuando falte confirmación real `{ launched: true }` del daemon.
- **No alterar** la identidad visual (`#070709` fondo, `#F5E100` amarillo eléctrico, `#0EA5FF` azul eléctrico) ni el esquema de las 6 pantallas sin instrucción explícita.
- **No eliminar** el plugin `copy-unbundled-src-assets` de `vite.config.ts` mientras las imágenes se referencien mediante rutas `/src/assets/images/...`.
- **No agregar** Firebase, bases de datos externas ni claves de API para funcionalidades locales.
- **No commitear** secretos ni archivos `.env`.

## 4. Notas sobre el entorno AI Studio

- `@google/genai`, `express`, `@types/express` y `dotenv` siguen en `package.json` solo como herencia de la plantilla original de AI Studio; **no se importan en ningún archivo de `src/` o `tests/`**.
- `metadata.json` y `bun.lock` provienen de AI Studio. Para desarrollo local en Windows 11 / Linux usa `npm ci` con `package-lock.json`.
- `vite.config.ts` lee `process.env.DISABLE_HMR` para AI Studio; en desarrollo local normal HMR permanece activo.
- Las 6 imágenes en `src/assets/images/` están dentro del repositorio y se sirven localmente.

## 5. Próximas tareas recomendadas

1. **Construir un prototipo de `evo-daemon` local** (en una carpeta separada `daemon/` o repositorio hermano) implementando `GET /v1/status`, `GET /v1/capabilities` y `GET /v1/emulators` en `127.0.0.1:47610` con CORS restringido a `localhost`.
2. **Empaquetar fuentes locales** (`@fontsource` o `.woff2` locales) para que la interfaz funcione idénticamente sin acceso a internet en consolas offline.
3. **Limpiar dependencias heredadas** (`@google/genai`, `express`, `dotenv`) una vez confirmada la migración definitiva fuera de AI Studio.
4. **Añadir pruebas E2E con Playwright** cubriendo navegación con teclado, filtros de biblioteca, cambio DEMO/LINUX y validación de errores en `GameDetailModal`.
5. **Integrar lectura de biblioteca real** desde `/v1/games` cuando exista el daemon Linux, manteniendo `DEMO_GAMES` exclusivamente para el adaptador `DEMO`.

## 6. Comandos de verificación antes de cada commit

```bash
npm run lint
npm test
npm run build
```
