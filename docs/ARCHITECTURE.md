# Arquitectura — EVO CONSOLE OS (EVO Launcher 0.1.0)

## 1. Visión general

EVO Launcher es una SPA modular construida con **React 19**, **TypeScript** y **Vite 8** (Tailwind CSS v4). Está diseñada para operar en dos modos estrictamente separados mediante un contrato central tipado (`EvoPlatform`):

- **Modo `DEMO` (activo por defecto):** funciona 100% en el navegador con `localStorage`, expone únicamente propiedades reales del navegador y **nunca** simula lanzamientos exitosos ni sensores térmicos falsos.
- **Modo `LINUX` (preparado):** cliente HTTP hacia un futuro daemon local en Fedora Atomic / Bazzite (`http://127.0.0.1:47610` por defecto). **El daemon Linux no existe aún en este repositorio.**

## 2. Estructura de carpetas

```text
.
├── index.html                        # Entrada HTML y fuentes Google Fonts
├── metadata.json                     # Metadatos heredados de Google AI Studio
├── package.json                      # Scripts y dependencias
├── package-lock.json                 # Lockfile reproducible para npm ci
├── bun.lock                          # Lockfile del contenedor de AI Studio
├── tsconfig.json                     # Configuración TypeScript (ES2022, bundler)
├── vite.config.ts                    # Vite + Tailwind v4 + copia de src/assets/
├── .env.example                      # Documentación de entorno (sin claves requeridas)
├── .gitignore                        # Exclusiones multiplataforma
├── src/
│   ├── main.tsx                      # Montaje de React
│   ├── App.tsx                       # Shell principal, estado y navegación
│   ├── index.css                     # Tokens visuales EVO y estilos base
│   ├── assets/images/                # 6 imágenes locales del hero y carátulas
│   ├── types/
│   │   ├── evo.ts                    # Tipos de dominio, UI y persistencia
│   │   └── platform.ts               # Contrato EvoPlatform y resultados tipados
│   ├── data/
│   │   ├── consoles.ts               # Taxonomía completa de consolas
│   │   ├── emulators.ts              # Registro de emuladores y defaults
│   │   ├── games.ts                  # Catálogo de demostración (12 entradas)
│   │   └── i18n.ts                   # Diccionario bilingüe es / en
│   ├── services/
│   │   ├── linuxBridge.ts            # Rutas previstas, validador URL y probe navegador
│   │   ├── storage.ts                # Persistencia separada v2 + migración v1
│   │   ├── sound.ts                  # Feedback de audio Web Audio opcional
│   │   └── platforms/
│   │       ├── index.ts              # Factoría createEvoPlatform()
│   │       ├── demoPlatform.ts       # Adaptador DEMO
│   │       └── linuxPlatform.ts      # Adaptador LINUX HTTP
│   ├── hooks/
│   │   ├── useEvoPlatform.ts         # Estado reactivo del adaptador activo
│   │   └── useInputNav.ts            # Atajos de teclado + Gamepad API
│   ├── components/
│   │   ├── TopBar.tsx                # Barra superior de 3 zonas + estado real
│   │   ├── ControlHints.tsx          # Leyenda de navegación teclado / mando
│   │   ├── GameCover.tsx             # Carátulas reales + SVG geométrico de respaldo
│   │   └── GameDetailModal.tsx       # Ficha de juego y flujo de lanzamiento validado
│   └── views/
│       ├── HomeView.tsx
│       ├── LibraryView.tsx
│       ├── ConsolesView.tsx
│       ├── EmulatorsView.tsx
│       ├── PerformanceView.tsx
│       └── SettingsView.tsx
└── tests/
    └── platform.test.ts              # 8 pruebas unitarias del núcleo (node:assert + tsx)
```

## 3. Contrato `EvoPlatform`

Definido en `src/types/platform.ts`. Desacopla la interfaz de la plataforma subyacente:

- `getConnectionState(): PlatformConnectionState` (`DISCONNECTED | CONNECTING | CONNECTED | ERROR`)
- `connect(): Promise<PlatformConnectionState>`
- `disconnect(): void`
- `getCapabilities(): Promise<PlatformCapabilities>`
- `getSystemStatus(): Promise<SystemStatusResult>`
- `detectHardware(): Promise<HardwareDetectionResult>`
- `getInstalledEmulators(): Promise<EmulatorRuntimeStatus[]>`
- `checkGameAvailability(gameId): Promise<GameAvailabilityResult>`
- `launchGame(request): Promise<GameLaunchResult>`
- `getPerformanceProfile(): Promise<PerformanceProfileState>`
- `setPerformanceProfile(next): Promise<PerformanceProfileResult>`

## 4. Adaptadores `DEMO` y `LINUX`

### `DemoPlatformAdapter` (`src/services/platforms/demoPlatform.ts`)
- Siempre reporta `status: 'DISCONNECTED'`.
- Todas las capacidades nativas (`hardwareSensors`, `powerProfiles`, `emulatorDetection`, `gameAvailabilityCheck`, `nativeGameLaunch`, `saveManagement`, `atomicUpdates`) son `false`.
- `detectHardware()` reutiliza `probeBrowserHardware()` y deja todos los sensores térmicos/uso/TDP/RPM en `null`.
- `getInstalledEmulators()` devuelve todos los emuladores con `installed: false`.
- `launchGame()` valida existencia del juego y emulador asignado, y bloquea con `LINUX_MODE_REQUIRED` (nunca devuelve `launched: true`).

### `LinuxPlatformAdapter` (`src/services/platforms/linuxPlatform.ts`)
- Valida el endpoint HTTP mediante `normalizeLinuxServiceUrl()` (solo `http://` / `https://`, sin credenciales embebidas).
- Usa `AbortController` con timeouts de `2500ms` (`5000ms` en lanzamiento).
- Rutas previstas (aún **no implementadas** en un servidor real):
  - `GET /v1/status`
  - `GET /v1/capabilities`
  - `GET /v1/hardware`
  - `GET /v1/emulators`
  - `GET /v1/games/:id/availability`
  - `POST /v1/games/launch`
  - `GET / POST /v1/performance/profile`

## 5. Persistencia separada

En `src/services/storage.ts` se utilizan dos claves independientes en `localStorage`:

- **Preferencias de usuario (`evo_console_os_user_prefs_v2`):** `favoriteIds`, `emulatorConfigs`, `performance`, `settings` (incluye `platformMode` y `linuxServiceUrl`).
- **Datos de sistema / sesión (`evo_console_os_system_data_v2`):** `recentGameIds`, `playTimes`, `lastPlayedMap`, `lastUpdateCheckIso`.

Incluye migración automática desde la clave heredada `evo_console_os_v010_state`. Una vez completada la migración, la clave heredada se elimina para evitar que datos borrados intencionalmente reaparezcan.

## 6. Flujo de validación de lanzamiento

Cuando el usuario pulsa **Solicitar lanzamiento** en `GameDetailModal`:

1. Verifica que el juego exista en el catálogo (`GAME_NOT_FOUND`).
2. Verifica que la consola tenga un emulador asignado (`EMULATOR_NOT_ASSIGNED`).
3. En `DEMO`, bloquea inmediatamente (`LINUX_MODE_REQUIRED`).
4. En `LINUX`, verifica estado `CONNECTED` (`DAEMON_DISCONNECTED`).
5. Consulta `/v1/emulators` para confirmar instalación real (`EMULATOR_NOT_INSTALLED`).
6. Consulta `/v1/games/:id/availability` para confirmar archivo en disco (`GAME_UNAVAILABLE`).
7. Solo si todo pasa, envía `POST /v1/games/launch` y exige `{ launched: true }` en la respuesta (`NETWORK_ERROR`, `LAUNCH_REJECTED` o `INVALID_RESPONSE`).

La interfaz solo actualiza `recentGameIds` y `lastPlayedMap` si `result.ok && result.launched === true`.
