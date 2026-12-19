# Hoja de ruta — EVO CONSOLE OS

## Estado real de las etapas

### Etapa 1 — EVO Launcher 0.1.0 (Completada)
- Identidad visual consolidada (negro `#070709`, amarillo eléctrico `#F5E100`, azul eléctrico `#0EA5FF`).
- 6 pantallas funcionales: `HOME`, `LIBRARY`, `CONSOLES`, `EMULATORS`, `PERFORMANCE`, `SETTINGS`.
- Búsqueda, filtros, favoritos, recientes y configuración bilingüe (`es` / `en`).
- Navegación con ratón, teclado (`Q/E`, `Esc`, `Tab`) y Gamepad API.
- 6 artes clave locales + carátulas SVG geométricas de respaldo.

### Etapa 2 — Núcleo de integración (Completada)
- Contrato central tipado `EvoPlatform`.
- Adaptadores separados `DemoPlatformAdapter` y `LinuxPlatformAdapter`.
- Estados de conexión reales (`DISCONNECTED`, `CONNECTING`, `CONNECTED`, `ERROR`) visibles en la UI.
- Flujo estricto de validación de lanzamiento sin simulaciones engañosas.
- Persistencia v2 separada entre preferencias de usuario y datos de sistema con migración desde v1.
- Suite inicial de 8 pruebas unitarias (`npm test`).

### Etapa 3 — Preparación para migración a Codex (Completada)
- Auditoría de portabilidad y dependencias heredadas de AI Studio.
- `package.json` actualizado con `engines`, versión `0.1.0` y script `clean` multiplataforma.
- Generación de `package-lock.json` para instalaciones reproducibles con `npm ci`.
- `.env.example` y `.gitignore` ajustados.
- Documentación técnica completa (`README.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, `docs/CODEX-HANDOFF.md`).

---

## Funcionalidades pendientes (dependen del sistema Linux real)

1. **Daemon local `evo-daemon` (HTTP/Unix socket):**
   - Implementación en Fedora Atomic / Bazzite (Rust, Go o Node/TypeScript).
   - Endpoints `/v1/status`, `/v1/capabilities`, `/v1/hardware`, `/v1/emulators`, `/v1/games/:id/availability`, `/v1/games/launch`, `/v1/performance/profile`.
2. **Telemetría real de hardware:**
   - Lectura de `sysfs`, `lm-sensors`, `DRM`, `RAPL`/`powercap` y RPM de ventiladores.
3. **Gestión real de energía:**
   - Integración con `power-profiles-daemon` / `cpufreq` / `ryzenadj`.
4. **Detección y ejecución real de emuladores:**
   - Detección Flatpak y ejecución bajo Wayland / Gamescope (`RetroArch`, `PCSX2`, `RPCS3`, `Dolphin`, `PPSSPP`, `DuckStation`, `Flycast`, `melonDS`, etc.).
5. **Escáner real de biblioteca:**
   - Indexación local de ROMs/ISOs y descarga opcional de metadatos/carátulas.
6. **Entrada nativa con SDL3 / udev:**
   - Soporte completo de Xbox, DualSense, DualShock, vibración y giroscopio.
7. **Gestión de partidas guardadas y actualizaciones atómicas:**
   - Directorios XDG y `rpm-ostree` / `bootc`.
8. **Mejoras de calidad fuera de AI Studio:**
   - Pruebas de componentes UI (p. ej. Playwright o Vitest/RTL).
   - Eliminación opcional de dependencias heredadas no usadas (`@google/genai`, `express`, `dotenv`).
   - Fuentes locales empaquetadas para uso 100% offline.
