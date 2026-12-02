(function (global) {
  'use strict';

  const STORAGE_KEY = 'dungeonview_settings_v1';

  const PRESET_DEFAULT_LIGHTS = {
    crypt: [
      { id: 1, xPct: 23, yPct: 28, kind: 'torch' },
      { id: 2, xPct: 77, yPct: 28, kind: 'torch' },
      { id: 3, xPct: 50, yPct: 50, kind: 'arcane' },
      { id: 4, xPct: 23, yPct: 72, kind: 'torch' },
      { id: 5, xPct: 77, yPct: 72, kind: 'torch' }
    ],
    forest: [
      { id: 1, xPct: 50, yPct: 52, kind: 'campfire' },
      { id: 2, xPct: 32, yPct: 28, kind: 'poison' },
      { id: 3, xPct: 72, yPct: 68, kind: 'poison' }
    ],
    arcane: [
      { id: 1, xPct: 50, yPct: 50, kind: 'arcane' },
      { id: 2, xPct: 22, yPct: 24, kind: 'arcane' },
      { id: 3, xPct: 78, yPct: 24, kind: 'arcane' },
      { id: 4, xPct: 22, yPct: 76, kind: 'arcane' },
      { id: 5, xPct: 78, yPct: 76, kind: 'arcane' }
    ]
  };

  const state = {
    mode: 'config', // 'config' | 'projection'
    menuOpen: false,
    nextLightId: 10,
    map: {
      sourceType: 'preset', // 'preset' | 'file' | 'url'
      presetId: 'crypt',
      src: '',
      urlInput: '',
      naturalWidth: 1440,
      naturalHeight: 960,
      rotation: 0,
      flipX: false,
      flipY: false
    },
    grid: {
      enabled: true,
      size: 48,
      opacity: 28,
      color: '#ffffff'
    },
    weather: {
      effect: 'ground-mist',
      intensity: 55
    },
    ambient: {
      preset: 'torch',
      intensity: 75,
      lights: PRESET_DEFAULT_LIGHTS.crypt.map((l) => ({ ...l }))
    },
    globalLighting: {
      preset: 'dungeon-dark',
      intensity: 35,
      rain: 'none',
      vignette: 35,
      lightning: false
    },
    navigation: {
      zoom: 1,
      panX: 0,
      panY: 0,
      minZoom: 0.3,
      maxZoom: 5.0,
      zoomStep: 0.15,
      panStep: 45,
      clampPan: true,
      panVisibleMargin: 120,
      launchFullscreen: false
    }
  };

  function getEffectiveMapDimensions(mapState) {
    const m = mapState || state.map;
    const natW = Math.max(1, m.naturalWidth || 1440);
    const natH = Math.max(1, m.naturalHeight || 960);
    const swapped = (m.rotation % 180) !== 0;
    return {
      width: swapped ? natH : natW,
      height: swapped ? natW : natH
    };
  }

  function transformMapOrientation(action) {
    const m = state.map;
    const mapPoint = (x, y) => {
      if (action === 'rotate-right') return { x: 100 - y, y: x };
      if (action === 'rotate-left') return { x: y, y: 100 - x };
      if (action === 'flip-x') return { x: 100 - x, y };
      if (action === 'flip-y') return { x, y: 100 - y };
      return { x, y };
    };

    if (action === 'reset') {
      // Undo current flip then undo current rotation so light pins remain aligned
      if (m.flipX) {
        state.ambient.lights.forEach((l) => { l.xPct = Number((100 - l.xPct).toFixed(1)); });
      }
      if (m.flipY) {
        state.ambient.lights.forEach((l) => { l.yPct = Number((100 - l.yPct).toFixed(1)); });
      }
      const stepsBack = ((360 - m.rotation) % 360) / 90;
      for (let i = 0; i < stepsBack; i++) {
        state.ambient.lights.forEach((l) => {
          const nextX = 100 - l.yPct;
          const nextY = l.xPct;
          l.xPct = Number(nextX.toFixed(1));
          l.yPct = Number(nextY.toFixed(1));
        });
      }
      m.rotation = 0;
      m.flipX = false;
      m.flipY = false;
      return;
    }

    if (action === 'rotate-right') {
      m.rotation = (m.rotation + 90) % 360;
      const tmp = m.flipX;
      m.flipX = m.flipY;
      m.flipY = tmp;
    } else if (action === 'rotate-left') {
      m.rotation = (m.rotation + 270) % 360;
      const tmp = m.flipX;
      m.flipX = m.flipY;
      m.flipY = tmp;
    } else if (action === 'flip-x') {
      m.flipX = !m.flipX;
    } else if (action === 'flip-y') {
      m.flipY = !m.flipY;
    }

    state.ambient.lights.forEach((l) => {
      const next = mapPoint(l.xPct, l.yPct);
      l.xPct = Number(next.x.toFixed(1));
      l.yPct = Number(next.y.toFixed(1));
    });
  }

  function getPresetLights(presetId) {
    const template = PRESET_DEFAULT_LIGHTS[presetId] || [];
    return template.map((l) => ({
      id: state.nextLightId++,
      xPct: l.xPct,
      yPct: l.yPct,
      kind: l.kind
    }));
  }

  function savePreferences() {
    try {
      const payload = {
        grid: state.grid,
        weather: state.weather,
        ambient: {
          preset: state.ambient.preset,
          intensity: state.ambient.intensity
        },
        globalLighting: state.globalLighting,
        navigation: {
          minZoom: state.navigation.minZoom,
          maxZoom: state.navigation.maxZoom,
          panStep: state.navigation.panStep,
          clampPan: state.navigation.clampPan,
          panVisibleMargin: state.navigation.panVisibleMargin,
          launchFullscreen: state.navigation.launchFullscreen
        }
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Ignore storage errors in restricted environments
    }
  }

  function loadPreferences() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.grid) Object.assign(state.grid, parsed.grid);
      if (parsed.weather) Object.assign(state.weather, parsed.weather);
      if (parsed.ambient) {
        if (parsed.ambient.preset) state.ambient.preset = parsed.ambient.preset;
        if (typeof parsed.ambient.intensity === 'number') {
          state.ambient.intensity = parsed.ambient.intensity;
        }
      }
      if (parsed.globalLighting) Object.assign(state.globalLighting, parsed.globalLighting);
      if (parsed.navigation) Object.assign(state.navigation, parsed.navigation);
    } catch (_) {
      // Ignore invalid persisted state
    }
  }

  global.DungeonView = global.DungeonView || {};
  global.DungeonView.State = state;
  global.DungeonView.getEffectiveMapDimensions = getEffectiveMapDimensions;
  global.DungeonView.transformMapOrientation = transformMapOrientation;
  global.DungeonView.getPresetLights = getPresetLights;
  global.DungeonView.savePreferences = savePreferences;
  global.DungeonView.loadPreferences = loadPreferences;
})(window);
