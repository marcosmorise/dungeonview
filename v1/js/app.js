(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const DV = global.DungeonView;
    const state = DV.State;
    DV.loadPreferences();

    const el = {
      configView: document.getElementById('config-view'),
      projectionView: document.getElementById('projection-view'),
      projectionViewport: document.getElementById('projection-viewport'),
      mapTransform: document.getElementById('map-transform'),
      projectionMapCanvas: document.getElementById('projection-map-canvas'),
      projectionGridCanvas: document.getElementById('projection-grid-canvas'),
      weatherCanvas: document.getElementById('weather-canvas'),
      ambientCanvas: document.getElementById('ambient-canvas'),
      globalTintOverlay: document.getElementById('global-tint-overlay'),
      globalRainCanvas: document.getElementById('global-rain-canvas'),
      globalVignetteOverlay: document.getElementById('global-vignette-overlay'),
      globalLightningOverlay: document.getElementById('global-lightning-overlay'),

      // Floating controls
      hamburgerBtn: document.getElementById('hamburger-button'),
      controlsPanel: document.getElementById('controls-panel'),
      zoomReadout: document.getElementById('zoom-readout'),
      btnZoomIn: document.getElementById('btn-zoom-in'),
      btnZoomOut: document.getElementById('btn-zoom-out'),
      btnResetZoom: document.getElementById('btn-reset-zoom'),
      btnCenterBoard: document.getElementById('btn-center-board'),
      btnBackConfig: document.getElementById('btn-back-config'),
      panButtons: Array.from(document.querySelectorAll('[data-pan]')),

      // Config controls
      btnStartProjection: document.getElementById('btn-start-projection'),
      btnInstallPwa: document.getElementById('btn-install-pwa'),
      presetMapSelect: document.getElementById('preset-map-select'),
      mapDropzone: document.getElementById('map-dropzone'),
      mapFileInput: document.getElementById('map-file-input'),
      mapUrlInput: document.getElementById('map-url-input'),
      btnLoadUrl: document.getElementById('btn-load-url'),

      gridEnabled: document.getElementById('grid-enabled'),
      gridOptions: document.getElementById('grid-options'),
      gridSize: document.getElementById('grid-size'),
      gridSizeVal: document.getElementById('grid-size-val'),
      gridOpacity: document.getElementById('grid-opacity'),
      gridOpacityVal: document.getElementById('grid-opacity-val'),
      gridColor: document.getElementById('grid-color'),

      weatherEffect: document.getElementById('weather-effect'),
      weatherIntensity: document.getElementById('weather-intensity'),
      weatherIntensityVal: document.getElementById('weather-intensity-val'),

      ambientPreset: document.getElementById('ambient-preset'),
      ambientIntensity: document.getElementById('ambient-intensity'),
      ambientIntensityVal: document.getElementById('ambient-intensity-val'),
      btnClearLights: document.getElementById('btn-clear-lights'),

      globalLightingPreset: document.getElementById('global-lighting-preset'),
      globalLightingIntensity: document.getElementById('global-lighting-intensity'),
      globalLightingIntensityVal: document.getElementById('global-lighting-intensity-val'),
      globalRain: document.getElementById('global-rain'),
      globalVignette: document.getElementById('global-vignette'),
      globalVignetteVal: document.getElementById('global-vignette-val'),
      globalLightning: document.getElementById('global-lightning'),
      btnTriggerLightning: document.getElementById('btn-trigger-lightning'),

      zoomMin: document.getElementById('zoom-min'),
      zoomMax: document.getElementById('zoom-max'),
      panStep: document.getElementById('pan-step'),
      panClampEnabled: document.getElementById('pan-clamp-enabled'),
      panVisibleMargin: document.getElementById('pan-visible-margin'),
      launchFullscreen: document.getElementById('launch-fullscreen'),

      // Preview
      previewStage: document.getElementById('config-preview-stage'),
      previewMapCanvas: document.getElementById('config-preview-map'),
      previewGrid: document.getElementById('config-preview-grid'),
      previewWeatherCanvas: document.getElementById('config-preview-weather'),
      previewLights: document.getElementById('config-preview-lights'),
      mapOrientationLabel: document.getElementById('map-orientation-label'),
      mapActionButtons: Array.from(document.querySelectorAll('[data-map-action]')),
      flipXButtons: Array.from(document.querySelectorAll('[data-map-action="flip-x"]')),
      flipYButtons: Array.from(document.querySelectorAll('[data-map-action="flip-y"]')),
      sceneTransformBadge: document.getElementById('scene-transform-badge'),
      lightCountLabel: document.getElementById('light-count-label'),
      mapDimensionsLabel: document.getElementById('map-dimensions-label')
    };

    const sourceImage = new Image();
    const effects = new DV.EffectsController(state, el);

    function setMenuOpen(open) {
      state.menuOpen = Boolean(open);
      el.controlsPanel.classList.toggle('hidden', !state.menuOpen);
      el.hamburgerBtn.setAttribute('aria-expanded', String(state.menuOpen));
    }

    function updateTransformReadouts(nav) {
      const pct = Math.round(nav.zoom * 100);
      el.zoomReadout.textContent = `${pct}%`;
      el.sceneTransformBadge.textContent = `Zoom: ${pct}% · Pan: ${Math.round(nav.panX)}, ${Math.round(nav.panY)}`;
    }

    const viewport = new DV.ViewportController(state, el, {
      onTransformChange: updateTransformReadouts,
      onToggleMenu: () => setMenuOpen(!state.menuOpen),
      onEscape: () => {
        if (state.menuOpen) {
          setMenuOpen(false);
        } else {
          exitProjection();
        }
      },
      onResize: () => effects.resizeViewportCanvases()
    });

    function syncOrientationUI() {
      const { rotation, flipX, flipY } = state.map;
      const parts = [`${rotation}°`];
      if (flipX) parts.push('Esp. H');
      if (flipY) parts.push('Esp. V');
      el.mapOrientationLabel.textContent = parts.join(' · ');

      el.flipXButtons.forEach((btn) => {
        btn.classList.toggle('is-active', flipX);
        btn.setAttribute('aria-pressed', String(flipX));
      });
      el.flipYButtons.forEach((btn) => {
        btn.classList.toggle('is-active', flipY);
        btn.setAttribute('aria-pressed', String(flipY));
      });
    }

    function renderOrientedMapCanvases() {
      const dims = DV.getEffectiveMapDimensions(state.map);
      if (sourceImage.complete && sourceImage.naturalWidth > 0) {
        DV.drawTransformedMap(sourceImage, el.previewMapCanvas, state.map);
        DV.drawTransformedMap(sourceImage, el.projectionMapCanvas, state.map);
      }
      el.previewMapCanvas.style.aspectRatio = `${dims.width} / ${dims.height}`;
      effects.setMapDimensions(dims.width, dims.height);
      syncOrientationUI();
      if (state.mode === 'projection') {
        viewport.computeBaseSize();
        viewport.applyTransform(false);
      }
    }

    function applyMapOrientationAction(action) {
      DV.transformMapOrientation(action);
      renderOrientedMapCanvases();
      renderConfigPreview();
    }

    function renderConfigPreview() {
      const dims = DV.getEffectiveMapDimensions(state.map);
      DV.drawGridOverlay(el.previewGrid, dims.width, dims.height, state.grid);

      el.previewLights.innerHTML = '';
      state.ambient.lights.forEach((light) => {
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'light-pin';
        pin.dataset.kind = light.kind;
        pin.style.left = `${light.xPct}%`;
        pin.style.top = `${light.yPct}%`;
        pin.title = 'Clique para remover este ponto de luz';
        pin.textContent = '×';
        pin.addEventListener('click', (evt) => {
          evt.stopPropagation();
          state.ambient.lights = state.ambient.lights.filter((item) => item.id !== light.id);
          renderConfigPreview();
        });
        el.previewLights.appendChild(pin);
      });

      const count = state.ambient.lights.length;
      el.lightCountLabel.textContent =
        count === 1 ? '1 ponto de luz posicionado' : `${count} pontos de luz posicionados`;
      el.mapDimensionsLabel.textContent = `Dimensões: ${dims.width} × ${dims.height}px`;
      updateTransformReadouts(state.navigation);
    }

    function applyMapSource(src, sourceType, presetId) {
      state.map.sourceType = sourceType;
      if (presetId) state.map.presetId = presetId;
      state.map.src = src;
      state.map.rotation = 0;
      state.map.flipX = false;
      state.map.flipY = false;

      sourceImage.onload = () => {
        state.map.naturalWidth = sourceImage.naturalWidth || 1440;
        state.map.naturalHeight = sourceImage.naturalHeight || 960;
        renderOrientedMapCanvases();
        renderConfigPreview();
      };

      sourceImage.onerror = () => {
        el.mapDimensionsLabel.textContent = 'Erro ao carregar imagem (verifique a URL)';
      };

      sourceImage.src = src;
    }

    function enterProjection() {
      state.mode = 'projection';
      setMenuOpen(false);

      el.configView.classList.add('hidden');
      el.projectionView.classList.remove('hidden');
      el.projectionView.setAttribute('aria-hidden', 'false');

      renderOrientedMapCanvases();
      effects.resizeViewportCanvases();
      effects.start();

      if (state.navigation.launchFullscreen && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    }

    function exitProjection() {
      // Preserve current scene, zoom, pan, and layer state when returning to configuration
      state.mode = 'config';
      setMenuOpen(false);

      el.projectionView.classList.add('hidden');
      el.projectionView.setAttribute('aria-hidden', 'true');
      el.configView.classList.remove('hidden');

      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      renderConfigPreview();
    }

    function syncInputsFromState() {
      el.presetMapSelect.value = state.map.presetId;
      el.gridEnabled.checked = state.grid.enabled;
      el.gridOptions.classList.toggle('hidden', !state.grid.enabled);
      el.gridSize.value = state.grid.size;
      el.gridSizeVal.textContent = String(state.grid.size);
      el.gridOpacity.value = state.grid.opacity;
      el.gridOpacityVal.textContent = `${state.grid.opacity}%`;
      el.gridColor.value = state.grid.color;

      el.weatherEffect.value = state.weather.effect;
      el.weatherIntensity.value = state.weather.intensity;
      el.weatherIntensityVal.textContent = `${state.weather.intensity}%`;

      el.ambientPreset.value = state.ambient.preset;
      el.ambientIntensity.value = state.ambient.intensity;
      el.ambientIntensityVal.textContent = `${state.ambient.intensity}%`;

      el.globalLightingPreset.value = state.globalLighting.preset;
      el.globalLightingIntensity.value = state.globalLighting.intensity;
      el.globalLightingIntensityVal.textContent = `${state.globalLighting.intensity}%`;
      el.globalRain.value = state.globalLighting.rain;
      el.globalVignette.value = state.globalLighting.vignette;
      el.globalVignetteVal.textContent = `${state.globalLighting.vignette}%`;
      el.globalLightning.checked = state.globalLighting.lightning;

      el.zoomMin.value = Math.round(state.navigation.minZoom * 100);
      el.zoomMax.value = Math.round(state.navigation.maxZoom * 100);
      el.panStep.value = state.navigation.panStep;
      el.panClampEnabled.checked = state.navigation.clampPan;
      el.panVisibleMargin.value = state.navigation.panVisibleMargin;
      el.panVisibleMargin.disabled = !state.navigation.clampPan;
      el.launchFullscreen.checked = state.navigation.launchFullscreen;
    }

    function loadMapFile(file) {
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          applyMapSource(reader.result, 'file');
          state.navigation.zoom = 1;
          state.navigation.panX = 0;
          state.navigation.panY = 0;
          updateTransformReadouts(state.navigation);
        }
      };
      reader.readAsDataURL(file);
    }

    // ---- Bind Config Events ----
    el.presetMapSelect.addEventListener('change', (e) => {
      const presetId = e.target.value;
      state.ambient.lights = DV.getPresetLights(presetId);
      state.navigation.zoom = 1;
      state.navigation.panX = 0;
      state.navigation.panY = 0;
      applyMapSource(DV.SampleMaps.getPresetMapDataUrl(presetId), 'preset', presetId);
    });

    el.mapFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) loadMapFile(e.target.files[0]);
    });

    el.mapDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      el.mapDropzone.classList.add('dragover');
    });
    el.mapDropzone.addEventListener('dragleave', () => {
      el.mapDropzone.classList.remove('dragover');
    });
    el.mapDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      el.mapDropzone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        loadMapFile(e.dataTransfer.files[0]);
      }
    });

    el.btnLoadUrl.addEventListener('click', () => {
      const url = el.mapUrlInput.value.trim();
      if (!url) return;
      state.map.urlInput = url;
      state.navigation.zoom = 1;
      state.navigation.panX = 0;
      state.navigation.panY = 0;
      applyMapSource(url, 'url');
    });

    // Grid config
    el.gridEnabled.addEventListener('change', () => {
      state.grid.enabled = el.gridEnabled.checked;
      el.gridOptions.classList.toggle('hidden', !state.grid.enabled);
      DV.savePreferences();
      renderConfigPreview();
    });
    el.gridSize.addEventListener('input', () => {
      state.grid.size = Number(el.gridSize.value);
      el.gridSizeVal.textContent = String(state.grid.size);
      DV.savePreferences();
      renderConfigPreview();
    });
    el.gridOpacity.addEventListener('input', () => {
      state.grid.opacity = Number(el.gridOpacity.value);
      el.gridOpacityVal.textContent = `${state.grid.opacity}%`;
      DV.savePreferences();
      renderConfigPreview();
    });
    el.gridColor.addEventListener('input', () => {
      state.grid.color = el.gridColor.value;
      DV.savePreferences();
      renderConfigPreview();
    });

    // Weather & Ambient config
    el.weatherEffect.addEventListener('change', () => {
      state.weather.effect = el.weatherEffect.value;
      DV.savePreferences();
    });
    el.weatherIntensity.addEventListener('input', () => {
      state.weather.intensity = Number(el.weatherIntensity.value);
      el.weatherIntensityVal.textContent = `${state.weather.intensity}%`;
      DV.savePreferences();
    });
    el.ambientPreset.addEventListener('change', () => {
      state.ambient.preset = el.ambientPreset.value;
      DV.savePreferences();
    });
    el.ambientIntensity.addEventListener('input', () => {
      state.ambient.intensity = Number(el.ambientIntensity.value);
      el.ambientIntensityVal.textContent = `${state.ambient.intensity}%`;
      DV.savePreferences();
    });
    el.btnClearLights.addEventListener('click', () => {
      state.ambient.lights = [];
      renderConfigPreview();
    });

    // Global lighting config
    el.globalLightingPreset.addEventListener('change', () => {
      state.globalLighting.preset = el.globalLightingPreset.value;
      DV.savePreferences();
      effects.syncStaticLayers();
    });
    el.globalLightingIntensity.addEventListener('input', () => {
      state.globalLighting.intensity = Number(el.globalLightingIntensity.value);
      el.globalLightingIntensityVal.textContent = `${state.globalLighting.intensity}%`;
      DV.savePreferences();
      effects.syncStaticLayers();
    });
    el.globalRain.addEventListener('change', () => {
      state.globalLighting.rain = el.globalRain.value;
      DV.savePreferences();
    });
    el.globalVignette.addEventListener('input', () => {
      state.globalLighting.vignette = Number(el.globalVignette.value);
      el.globalVignetteVal.textContent = `${state.globalLighting.vignette}%`;
      DV.savePreferences();
      effects.syncStaticLayers();
    });
    el.globalLightning.addEventListener('change', () => {
      state.globalLighting.lightning = el.globalLightning.checked;
      DV.savePreferences();
    });
    el.btnTriggerLightning.addEventListener('click', () => {
      const wasConfig = state.mode === 'config';
      if (wasConfig) {
        enterProjection();
        setTimeout(() => effects.triggerLightning(), 120);
      } else {
        effects.triggerLightning();
      }
    });

    // Navigation bounds config
    el.zoomMin.addEventListener('change', () => {
      const val = Math.max(15, Math.min(100, Number(el.zoomMin.value) || 30));
      state.navigation.minZoom = val / 100;
      el.zoomMin.value = val;
      DV.savePreferences();
    });
    el.zoomMax.addEventListener('change', () => {
      const val = Math.max(150, Math.min(800, Number(el.zoomMax.value) || 500));
      state.navigation.maxZoom = val / 100;
      el.zoomMax.value = val;
      DV.savePreferences();
    });
    el.panStep.addEventListener('change', () => {
      const val = Math.max(10, Math.min(200, Number(el.panStep.value) || 45));
      state.navigation.panStep = val;
      el.panStep.value = val;
      DV.savePreferences();
    });
    el.panClampEnabled.addEventListener('change', () => {
      state.navigation.clampPan = el.panClampEnabled.checked;
      el.panVisibleMargin.disabled = !state.navigation.clampPan;
      DV.savePreferences();
    });
    el.panVisibleMargin.addEventListener('change', () => {
      const val = Math.max(20, Math.min(400, Number(el.panVisibleMargin.value) || 120));
      state.navigation.panVisibleMargin = val;
      el.panVisibleMargin.value = val;
      DV.savePreferences();
    });
    el.launchFullscreen.addEventListener('change', () => {
      state.navigation.launchFullscreen = el.launchFullscreen.checked;
      DV.savePreferences();
    });

    // Interactive light placement on preview
    el.previewStage.addEventListener('click', (e) => {
      if (e.target.closest('.light-pin')) return;
      const rect = el.previewStage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const xPct = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
      state.ambient.lights.push({
        id: state.nextLightId++,
        xPct: Number(xPct.toFixed(1)),
        yPct: Number(yPct.toFixed(1)),
        kind: state.ambient.preset
      });
      renderConfigPreview();
    });

    // ---- Bind Projection & Floating Controls Events ----
    el.mapActionButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyMapOrientationAction(btn.dataset.mapAction);
      });
    });

    el.btnStartProjection.addEventListener('click', enterProjection);
    el.hamburgerBtn.addEventListener('click', () => setMenuOpen(!state.menuOpen));
    el.btnZoomIn.addEventListener('click', () => viewport.zoomIn());
    el.btnZoomOut.addEventListener('click', () => viewport.zoomOut());
    el.btnResetZoom.addEventListener('click', () => viewport.resetZoom());
    el.btnCenterBoard.addEventListener('click', () => viewport.centerBoard());
    el.btnBackConfig.addEventListener('click', exitProjection);

    el.panButtons.forEach((btn) => {
      const dir = btn.dataset.pan;
      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        viewport.startHoldPan(dir);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
        btn.addEventListener(ev, () => viewport.stopHoldPan());
      });
    });

    // ---- PWA Registration & Install Prompt ----
    let deferredInstallPrompt = null;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      el.btnInstallPwa.classList.remove('hidden');
    });

    el.btnInstallPwa.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      el.btnInstallPwa.classList.add('hidden');
    });

    if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // ---- Initial Boot ----
    syncInputsFromState();
    applyMapSource(DV.SampleMaps.getPresetMapDataUrl(state.map.presetId), 'preset', state.map.presetId);
    effects.start();
  });
})(window);
