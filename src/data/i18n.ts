import { Language, SectionId } from '../types/evo';

export interface Dictionary {
  nav: Record<SectionId, string>;
  motto: string;
  demoNoticeShort: string;
  home: {
    resume: string;
    exploreLibrary: string;
    recentGames: string;
    favoriteGames: string;
    quickConsoles: string;
    systemStatus: string;
    noFavorites: string;
    addFavoritesHint: string;
    viewAll: string;
    profileLabel: string;
    controllerLabel: string;
    environmentLabel: string;
    environmentValue: string;
    emulatorsLabel: string;
    emulatorsValue: string;
    hoursPlayed: string;
  };
  library: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    tabAll: string;
    tabFavorites: string;
    tabRecent: string;
    allPlatforms: string;
    sortRecent: string;
    sortAlpha: string;
    sortYear: string;
    sortTime: string;
    emptyTitle: string;
    emptyDesc: string;
    resetFilters: string;
    demoBanner: string;
  };
  consoles: {
    title: string;
    subtitle: string;
    disclaimer: string;
    filterAll: string;
    viewGames: string;
    openEmulator: string;
    noEmulator: string;
    titlesInDemo: string;
    readinessLabels: Record<string, string>;
  };
  emulators: {
    title: string;
    subtitle: string;
    disclaimer: string;
    installState: string;
    statusPlanned: string;
    statusNotInstalled: string;
    statusExperimental: string;
    configure: string;
    saveConfig: string;
    resetConfig: string;
    savedFeedback: string;
    backend: string;
    resolution: string;
    shader: string;
    frameLimit: string;
    audioLatency: string;
    savesPath: string;
    controllerPreset: string;
    vsync: string;
    integerScaling: string;
    platforms: string;
    integration: string;
    noteNotInstalled: string;
  };
  performance: {
    title: string;
    subtitle: string;
    honestyBanner: string;
    detectedSection: string;
    unavailableSection: string;
    profilesSection: string;
    cpuCores: string;
    ramApprox: string;
    gpuWebgl: string;
    displayInfo: string;
    notAvailableWeb: string;
    cpuTemp: string;
    gpuTemp: string;
    cpuUsage: string;
    gpuUsage: string;
    powerTdp: string;
    fanSpeed: string;
    requiresDaemon: string;
    profileSilent: string;
    profileSilentDesc: string;
    profileBalanced: string;
    profileBalancedDesc: string;
    profilePerf: string;
    profilePerfDesc: string;
    profileCustom: string;
    profileCustomDesc: string;
    targetTdp: string;
    fpsCap: string;
    cpuGovernor: string;
    fanCurve: string;
    architectureTitle: string;
    refreshProbe: string;
  };
  settings: {
    title: string;
    subtitle: string;
    categories: {
      language: string;
      display: string;
      sound: string;
      controllers: string;
      library: string;
      system: string;
      updates: string;
    };
    resetAll: string;
    resetConfirm: string;
    savedNotice: string;
  };
  modal: {
    demoTag: string;
    launchDemo: string;
    launchingMessage: string;
    favoriteAdd: string;
    favoriteRemove: string;
    plannedCommand: string;
    saveSlotsTitle: string;
    emptySlot: string;
    close: string;
    platform: string;
    year: string;
    genre: string;
    playTime: string;
    size: string;
    region: string;
    simulatedDone: string;
  };
  controls: {
    navigate: string;
    select: string;
    back: string;
    switchTab: string;
    keyboard: string;
    gamepadConnected: string;
    noGamepad: string;
  };
}

export const I18N: Record<Language, Dictionary> = {
  es: {
    nav: {
      home: 'HOME',
      library: 'LIBRARY',
      consoles: 'CONSOLES',
      emulators: 'EMULATORS',
      performance: 'PERFORMANCE',
      settings: 'SETTINGS',
    },
    motto: 'PLAY EVERYTHING. ONE SYSTEM.',
    demoNoticeShort: 'Entorno de demostración · Sin emulación local conectada',
    home: {
      resume: 'Abrir ficha',
      exploreLibrary: 'Explorar biblioteca',
      recentGames: 'Juegos recientes',
      favoriteGames: 'Favoritos',
      quickConsoles: 'Acceso rápido a consolas',
      systemStatus: 'Estado del sistema',
      noFavorites: 'Aún no hay juegos marcados como favoritos.',
      addFavoritesHint: 'Abre cualquier título y añádelo a favoritos para fijarlo aquí.',
      viewAll: 'Ver todo',
      profileLabel: 'Perfil activo',
      controllerLabel: 'Entrada detectada',
      environmentLabel: 'Entorno',
      environmentValue: 'Demo web · API Linux pendiente',
      emulatorsLabel: 'Emuladores',
      emulatorsValue: '0 instalados (registro listo)',
      hoursPlayed: 'jugadas',
    },
    library: {
      title: 'Biblioteca',
      subtitle: 'Catálogo general multiplataforma con búsqueda, filtros y favoritos persistentes.',
      searchPlaceholder: 'Buscar por título, género o consola…',
      tabAll: 'Todos',
      tabFavorites: 'Favoritos',
      tabRecent: 'Recientes',
      allPlatforms: 'Todas las plataformas',
      sortRecent: 'Más recientes',
      sortAlpha: 'Alfabético',
      sortYear: 'Año',
      sortTime: 'Tiempo jugado',
      emptyTitle: 'Sin coincidencias',
      emptyDesc: 'No hay títulos que coincidan con el filtro actual.',
      resetFilters: 'Restablecer filtros',
      demoBanner: 'Datos de ejemplo claramente identificados para demostración. Ninguna ROM o BIOS está incluida.',
    },
    consoles: {
      title: 'Consolas',
      subtitle: 'Taxonomía completa de plataformas previstas para EVO CONSOLE OS.',
      disclaimer:
        'La presencia de una categoría no significa que su emulación esté implementada ni que el emulador esté instalado.',
      filterAll: 'Todas',
      viewGames: 'Ver títulos demo',
      openEmulator: 'Configurar emulador',
      noEmulator: 'Sin emulador asignado',
      titlesInDemo: 'títulos demo',
      readinessLabels: {
        planned_retroarch: 'Previsto · RetroArch',
        planned_standalone: 'Previsto · Independiente',
        experimental_future: 'Experimental futuro',
        native_or_stream_future: 'Streaming / Nativo futuro',
      },
    },
    emulators: {
      title: 'Emuladores',
      subtitle: 'Registro y configuración individual preparada para integración en Fedora Atomic / Bazzite.',
      disclaimer:
        'Ningún binario de emulación está instalado ni conectado en este entorno web. Los ajustes se guardan localmente como plantilla futura.',
      installState: 'Estado',
      statusPlanned: 'No instalado · Previsto Flatpak',
      statusNotInstalled: 'No instalado · Demo',
      statusExperimental: 'No instalado · Experimental',
      configure: 'Configurar',
      saveConfig: 'Guardar plantilla',
      resetConfig: 'Restaurar valores',
      savedFeedback: 'Configuración guardada en almacenamiento local.',
      backend: 'Backend de vídeo',
      resolution: 'Resolución interna',
      shader: 'Filtro / Shader',
      frameLimit: 'Límite de FPS',
      audioLatency: 'Latencia de audio (ms)',
      savesPath: 'Ruta de partidas guardadas',
      controllerPreset: 'Perfil de mando',
      vsync: 'Sincronización vertical (VSync)',
      integerScaling: 'Escalado entero',
      platforms: 'Plataformas',
      integration: 'Integración prevista',
      noteNotInstalled: 'Este perfil se aplicará cuando el servicio local de EVO en Linux detecte el binario instalado.',
    },
    performance: {
      title: 'Rendimiento',
      subtitle: 'Lectura honesta de hardware y perfiles energéticos de consola.',
      honestyBanner:
        'No se inventan datos de hardware reales. En este navegador solo se muestran las propiedades que el propio sistema expone; temperaturas, carga real y TDP requieren el futuro daemon Linux (sysfs / lm-sensors / DRM).',
      detectedSection: 'Información detectada por el navegador',
      unavailableSection: 'Sensores de sistema (no disponibles en web)',
      profilesSection: 'Perfiles de rendimiento',
      cpuCores: 'Hilos lógicos de CPU',
      ramApprox: 'Memoria RAM aproximada',
      gpuWebgl: 'Adaptador gráfico (WebGL)',
      displayInfo: 'Pantalla y escala',
      notAvailableWeb: 'No disponible sin servicio Linux',
      cpuTemp: 'Temperatura CPU',
      gpuTemp: 'Temperatura GPU',
      cpuUsage: 'Uso CPU en tiempo real',
      gpuUsage: 'Uso GPU / VRAM',
      powerTdp: 'Consumo / TDP real',
      fanSpeed: 'Velocidad del ventilador',
      requiresDaemon: 'Pendiente · evo-hwmond',
      profileSilent: 'Silencioso',
      profileSilentDesc: 'Prioriza bajo ruido térmico y eficiencia energética para 8/16-bit.',
      profileBalanced: 'Equilibrado',
      profileBalancedDesc: 'Ajuste dinámico para emulación estándar de 5.ª a 7.ª generación.',
      profilePerf: 'Rendimiento',
      profilePerfDesc: 'Prioriza relojes sostenidos y baja latencia para títulos exigentes.',
      profileCustom: 'Personalizado',
      profileCustomDesc: 'Define manualmente los objetivos para el futuro controlador Linux.',
      targetTdp: 'Objetivo TDP (W)',
      fpsCap: 'Límite global de FPS',
      cpuGovernor: 'Gobernador CPU',
      fanCurve: 'Curva de ventilador',
      architectureTitle: 'Integración futura con servicios Linux',
      refreshProbe: 'Actualizar lectura',
    },
    settings: {
      title: 'Configuración',
      subtitle: 'Preferencias locales de EVO Launcher 0.1.0.',
      categories: {
        language: 'Idioma',
        display: 'Pantalla',
        sound: 'Sonido',
        controllers: 'Mandos',
        library: 'Biblioteca',
        system: 'Sistema',
        updates: 'Actualizaciones',
      },
      resetAll: 'Restablecer datos locales',
      resetConfirm: 'Pulsa de nuevo para confirmar',
      savedNotice: 'Preferencia guardada localmente.',
    },
    modal: {
      demoTag: 'Título de demostración',
      launchDemo: 'Simular lanzamiento',
      launchingMessage: 'Entorno web: en Linux (Fedora Atomic / Bazzite) EVO ejecutaría el comando inferior a través del servicio local.',
      favoriteAdd: 'Añadir a favoritos',
      favoriteRemove: 'Quitar de favoritos',
      plannedCommand: 'Comando previsto en Linux',
      saveSlotsTitle: 'Ranuras de guardado (esquema demo)',
      emptySlot: 'Ranura vacía',
      close: 'Cerrar',
      platform: 'Plataforma',
      year: 'Año',
      genre: 'Género',
      playTime: 'Tiempo demo',
      size: 'Tamaño est.',
      region: 'Región',
      simulatedDone: 'Registro de "última partida" actualizado localmente.',
    },
    controls: {
      navigate: 'Navegar',
      select: 'Abrir',
      back: 'Volver',
      switchTab: 'Sección',
      keyboard: 'Teclado y ratón',
      gamepadConnected: 'Mando detectado',
      noGamepad: 'Sin mando conectado',
    },
  },
  en: {
    nav: {
      home: 'HOME',
      library: 'LIBRARY',
      consoles: 'CONSOLES',
      emulators: 'EMULATORS',
      performance: 'PERFORMANCE',
      settings: 'SETTINGS',
    },
    motto: 'PLAY EVERYTHING. ONE SYSTEM.',
    demoNoticeShort: 'Demo environment · No local emulation daemon connected',
    home: {
      resume: 'Open details',
      exploreLibrary: 'Explore library',
      recentGames: 'Recent games',
      favoriteGames: 'Favorites',
      quickConsoles: 'Quick console access',
      systemStatus: 'System status',
      noFavorites: 'No favorite games pinned yet.',
      addFavoritesHint: 'Open any title and add it to favorites to pin it here.',
      viewAll: 'View all',
      profileLabel: 'Active profile',
      controllerLabel: 'Detected input',
      environmentLabel: 'Environment',
      environmentValue: 'Web demo · Linux API pending',
      emulatorsLabel: 'Emulators',
      emulatorsValue: '0 installed (registry ready)',
      hoursPlayed: 'played',
    },
    library: {
      title: 'Library',
      subtitle: 'Multi-platform game catalog with live search, filters, and persistent favorites.',
      searchPlaceholder: 'Search by title, genre, or console…',
      tabAll: 'All',
      tabFavorites: 'Favorites',
      tabRecent: 'Recent',
      allPlatforms: 'All platforms',
      sortRecent: 'Most recent',
      sortAlpha: 'Alphabetical',
      sortYear: 'Year',
      sortTime: 'Play time',
      emptyTitle: 'No matches found',
      emptyDesc: 'No titles match the current filter criteria.',
      resetFilters: 'Reset filters',
      demoBanner: 'Clearly labeled sample data for demonstration only. No ROMs or BIOS files are included.',
    },
    consoles: {
      title: 'Consoles',
      subtitle: 'Full platform taxonomy planned for EVO CONSOLE OS.',
      disclaimer:
        'Listing a console category does not imply its emulation is implemented or installed.',
      filterAll: 'All',
      viewGames: 'View demo titles',
      openEmulator: 'Configure emulator',
      noEmulator: 'No emulator assigned',
      titlesInDemo: 'demo titles',
      readinessLabels: {
        planned_retroarch: 'Planned · RetroArch',
        planned_standalone: 'Planned · Standalone',
        experimental_future: 'Future experimental',
        native_or_stream_future: 'Future native / streaming',
      },
    },
    emulators: {
      title: 'Emulators',
      subtitle: 'Registry and per-emulator profiles ready for Fedora Atomic / Bazzite integration.',
      disclaimer:
        'No emulator binaries are installed or wired in this web build. Settings save locally as future launch templates.',
      installState: 'Status',
      statusPlanned: 'Not installed · Planned Flatpak',
      statusNotInstalled: 'Not installed · Demo',
      statusExperimental: 'Not installed · Experimental',
      configure: 'Configure',
      saveConfig: 'Save template',
      resetConfig: 'Reset defaults',
      savedFeedback: 'Template saved to local storage.',
      backend: 'Video backend',
      resolution: 'Internal resolution',
      shader: 'Shader / Filter',
      frameLimit: 'Frame limit (FPS)',
      audioLatency: 'Audio latency (ms)',
      savesPath: 'Save data path',
      controllerPreset: 'Controller preset',
      vsync: 'Vertical sync (VSync)',
      integerScaling: 'Integer scaling',
      platforms: 'Platforms',
      integration: 'Planned integration',
      noteNotInstalled: 'This profile will apply once the local EVO Linux service detects the installed binary.',
    },
    performance: {
      title: 'Performance',
      subtitle: 'Honest hardware readouts and console power profiles.',
      honestyBanner:
        'No real hardware telemetry is fabricated. Only properties exposed by your browser are shown; temperatures, live load, and TDP require the future Linux daemon (sysfs / lm-sensors / DRM).',
      detectedSection: 'Browser-detected hardware properties',
      unavailableSection: 'System sensors (unavailable on web)',
      profilesSection: 'Performance profiles',
      cpuCores: 'Logical CPU threads',
      ramApprox: 'Approximate RAM',
      gpuWebgl: 'Graphics adapter (WebGL)',
      displayInfo: 'Display & pixel scale',
      notAvailableWeb: 'Unavailable without Linux service',
      cpuTemp: 'CPU temperature',
      gpuTemp: 'GPU temperature',
      cpuUsage: 'Live CPU usage',
      gpuUsage: 'GPU / VRAM usage',
      powerTdp: 'Power / live TDP',
      fanSpeed: 'Fan speed',
      requiresDaemon: 'Pending · evo-hwmond',
      profileSilent: 'Silent',
      profileSilentDesc: 'Prioritizes low fan noise and efficiency for 8/16-bit classics.',
      profileBalanced: 'Balanced',
      profileBalancedDesc: 'Dynamic tuning for standard 5th to 7th gen emulation.',
      profilePerf: 'Performance',
      profilePerfDesc: 'Prioritizes sustained clocks and low latency for heavy titles.',
      profileCustom: 'Custom',
      profileCustomDesc: 'Manually set targets for the future Linux power daemon.',
      targetTdp: 'Target TDP (W)',
      fpsCap: 'Global FPS cap',
      cpuGovernor: 'CPU governor',
      fanCurve: 'Fan curve',
      architectureTitle: 'Future Linux service integration',
      refreshProbe: 'Refresh readout',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Local preferences for EVO Launcher 0.1.0.',
      categories: {
        language: 'Language',
        display: 'Display',
        sound: 'Sound',
        controllers: 'Controllers',
        library: 'Library',
        system: 'System',
        updates: 'Updates',
      },
      resetAll: 'Reset local data',
      resetConfirm: 'Press again to confirm',
      savedNotice: 'Preference saved locally.',
    },
    modal: {
      demoTag: 'Demo title',
      launchDemo: 'Simulate launch',
      launchingMessage: 'Web environment: on Linux (Fedora Atomic / Bazzite), EVO would execute the command below via the local daemon.',
      favoriteAdd: 'Add to favorites',
      favoriteRemove: 'Remove from favorites',
      plannedCommand: 'Planned Linux command',
      saveSlotsTitle: 'Save slots (demo layout)',
      emptySlot: 'Empty slot',
      close: 'Close',
      platform: 'Platform',
      year: 'Year',
      genre: 'Genre',
      playTime: 'Demo time',
      size: 'Est. size',
      region: 'Region',
      simulatedDone: 'Last-played timestamp updated in local storage.',
    },
    controls: {
      navigate: 'Navigate',
      select: 'Open',
      back: 'Back',
      switchTab: 'Section',
      keyboard: 'Keyboard & mouse',
      gamepadConnected: 'Controller detected',
      noGamepad: 'No controller connected',
    },
  },
};
