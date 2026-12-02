(function (global) {
  'use strict';

  const LIGHT_PALETTES = {
    torch: { inner: 'rgba(255, 195, 95, ', mid: 'rgba(255, 125, 35, ', outer: 'rgba(255, 80, 10, 0)', radius: 0.16 },
    campfire: { inner: 'rgba(255, 220, 130, ', mid: 'rgba(255, 110, 25, ', outer: 'rgba(220, 50, 10, 0)', radius: 0.22 },
    arcane: { inner: 'rgba(170, 215, 255, ', mid: 'rgba(120, 110, 255, ', outer: 'rgba(90, 40, 220, 0)', radius: 0.18 },
    poison: { inner: 'rgba(175, 255, 145, ', mid: 'rgba(55, 200, 95, ', outer: 'rgba(20, 130, 60, 0)', radius: 0.15 }
  };

  const GLOBAL_TINTS = {
    none: 'transparent',
    dusk: 'rgba(120, 55, 20, ',
    night: 'rgba(10, 22, 58, ',
    'dungeon-dark': 'rgba(4, 6, 12, ',
    'blood-moon': 'rgba(90, 12, 18, ',
    'arcane-haze': 'rgba(45, 20, 88, '
  };

  function drawTransformedMap(sourceImage, canvas, mapState) {
    if (!sourceImage || !canvas || !sourceImage.naturalWidth || !sourceImage.naturalHeight) return;
    const natW = sourceImage.naturalWidth;
    const natH = sourceImage.naturalHeight;
    const swapped = (mapState.rotation % 180) !== 0;
    const effW = swapped ? natH : natW;
    const effH = swapped ? natW : natH;

    if (canvas.width !== effW || canvas.height !== effH) {
      canvas.width = effW;
      canvas.height = effH;
    }

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, effW, effH);
    ctx.save();
    ctx.translate(effW / 2, effH / 2);
    ctx.scale(mapState.flipX ? -1 : 1, mapState.flipY ? -1 : 1);
    ctx.rotate((mapState.rotation * Math.PI) / 180);
    ctx.drawImage(sourceImage, -natW / 2, -natH / 2, natW, natH);
    ctx.restore();
  }

  function drawGridOverlay(canvas, width, height, gridConfig) {
    if (!canvas || width <= 0 || height <= 0) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    if (!gridConfig.enabled) return;

    const step = Math.max(8, Number(gridConfig.size) || 48);
    ctx.save();
    ctx.strokeStyle = gridConfig.color || '#ffffff';
    ctx.globalAlpha = Math.max(0.02, Math.min(1, (Number(gridConfig.opacity) || 25) / 100));
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = 0; x <= width; x += step) {
      const px = Math.floor(x) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
    }
    for (let y = 0; y <= height; y += step) {
      const py = Math.floor(y) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function createWeatherParticles(count, width, height) {
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 2 + Math.random() * 5,
        vx: (Math.random() - 0.5) * 28,
        vy: -12 - Math.random() * 26,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.65
      });
    }
    return list;
  }

  function posMod(n, m) {
    return ((n % m) + m) % m;
  }

  function createRainDrops(count, width, height) {
    const drops = [];
    for (let i = 0; i < count; i++) {
      drops.push({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 14 + Math.random() * 24,
        speed: 620 + Math.random() * 440,
        alpha: 0.16 + Math.random() * 0.34
      });
    }
    return drops;
  }

  class EffectsController {
    constructor(state, elements) {
      this.state = state;
      this.el = elements;
      this.rafId = null;
      this.lastTime = 0;
      this.weatherParticles = [];
      this.rainDrops = [];
      this.lightningTimer = 0;
      this.nextLightningAt = 6;
      this.mapBaseW = 1440;
      this.mapBaseH = 960;
    }

    setMapDimensions(w, h) {
      this.mapBaseW = Math.max(1, Math.round(w));
      this.mapBaseH = Math.max(1, Math.round(h));

      [
        this.el.projectionGridCanvas,
        this.el.weatherCanvas,
        this.el.ambientCanvas,
        this.el.previewWeatherCanvas
      ].forEach((c) => {
        if (c && (c.width !== this.mapBaseW || c.height !== this.mapBaseH)) {
          c.width = this.mapBaseW;
          c.height = this.mapBaseH;
        }
      });

      this.weatherParticles = createWeatherParticles(120, this.mapBaseW, this.mapBaseH);
      this.syncStaticLayers();
    }

    resizeViewportCanvases() {
      const vp = this.el.projectionViewport;
      const rainCanvas = this.el.globalRainCanvas;
      if (!vp || !rainCanvas) return;
      const w = Math.max(1, vp.clientWidth);
      const h = Math.max(1, vp.clientHeight);
      if (rainCanvas.width !== w || rainCanvas.height !== h) {
        rainCanvas.width = w;
        rainCanvas.height = h;
        this.rainDrops = createRainDrops(220, w, h);
      }
    }

    syncStaticLayers() {
      drawGridOverlay(
        this.el.projectionGridCanvas,
        this.mapBaseW,
        this.mapBaseH,
        this.state.grid
      );

      // Global tint (viewport coordinate space)
      const { preset, intensity, vignette } = this.state.globalLighting;
      if (this.el.globalTintOverlay) {
        const prefix = GLOBAL_TINTS[preset];
        this.el.globalTintOverlay.style.background =
          !prefix || prefix === 'transparent' || intensity <= 0
            ? 'transparent'
            : `${prefix}${(intensity / 100).toFixed(2)})`;
      }

      // Global vignette (viewport coordinate space)
      if (this.el.globalVignetteOverlay) {
        const vAlpha = Math.max(0, Math.min(0.9, vignette / 100));
        this.el.globalVignetteOverlay.style.background =
          vAlpha <= 0
            ? 'none'
            : `radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(0,0,0,${vAlpha.toFixed(2)}) 100%)`;
      }
    }

    triggerLightning() {
      const overlay = this.el.globalLightningOverlay;
      if (!overlay) return;
      overlay.style.opacity = '0.82';
      setTimeout(() => {
        overlay.style.opacity = '0.15';
      }, 85);
      setTimeout(() => {
        overlay.style.opacity = '0.92';
      }, 160);
      setTimeout(() => {
        overlay.style.opacity = '0';
      }, 270);
    }

    start() {
      if (this.rafId !== null) return;
      this.resizeViewportCanvases();
      this.syncStaticLayers();
      this.lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.renderFrame(now / 1000, dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    renderFrame(timeSec, dt) {
      if (this.state.mode === 'config') {
        this.renderMapWeather(timeSec, dt, this.el.previewWeatherCanvas);
        return;
      }

      this.renderMapWeather(timeSec, dt, this.el.weatherCanvas);
      this.renderMapAmbientLights(timeSec);
      this.renderGlobalRain(dt);

      if (this.state.globalLighting.lightning) {
        this.lightningTimer += dt;
        if (this.lightningTimer >= this.nextLightningAt) {
          this.lightningTimer = 0;
          this.nextLightningAt = 4 + Math.random() * 9;
          this.triggerLightning();
        }
      }
    }

    // Map-coordinate WeatherLayer (scales & pans with MapTransform)
    renderMapWeather(timeSec, dt, targetCanvas) {
      const canvas = targetCanvas || this.el.weatherCanvas;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const { effect, intensity } = this.state.weather;
      if (effect === 'none' || intensity <= 0) return;

      const factor = intensity / 100;

      if (effect === 'ground-mist') {
        ctx.save();

        // Subtle atmospheric ground veil so mist presence is uniform across the map
        ctx.fillStyle = `rgba(205, 222, 242, ${(0.12 * factor).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);

        // Two drifting layers of overlapping fog banks + faster wisps wrapped positively
        const count = Math.max(10, Math.round(20 * factor));
        for (let i = 0; i < count; i++) {
          const isBack = i % 3 === 0;
          const speed = (i % 2 === 0 ? 1 : -1) * w * (isBack ? 0.045 : 0.085) * (0.75 + (i % 4) * 0.18);
          const rad = Math.min(w, h) * (isBack ? 0.3 : 0.19) * (0.8 + (i % 3) * 0.18);
          const span = w + rad * 2.2;
          const baseOffset = (i / count) * span;
          const cx = posMod(baseOffset + timeSec * speed, span) - rad * 1.1;
          const cy =
            h * (0.08 + posMod(i * 0.271, 0.84)) +
            Math.sin(timeSec * (0.8 + (i % 3) * 0.22) + i * 1.7) * (h * 0.06);

          const peakAlpha = Math.min(0.48, (isBack ? 0.26 : 0.38) * (0.35 + 0.65 * factor));

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(1.5, 0.78);
          const g = ctx.createRadialGradient(0, 0, rad * 0.05, 0, 0, rad);
          g.addColorStop(0, `rgba(226, 238, 252, ${peakAlpha.toFixed(3)})`);
          g.addColorStop(0.48, `rgba(210, 226, 245, ${(peakAlpha * 0.5).toFixed(3)})`);
          g.addColorStop(1, 'rgba(200, 218, 240, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
        return;
      }

      const activeCount = Math.floor(this.weatherParticles.length * factor);
      ctx.save();
      for (let i = 0; i < activeCount; i++) {
        const p = this.weatherParticles[i];
        if (effect === 'snow-drift') {
          p.x += (p.vx * 0.6 + Math.sin(timeSec * 1.4 + p.phase) * 18) * dt;
          p.y += Math.abs(p.vy) * 1.25 * dt;
          ctx.fillStyle = `rgba(240, 246, 255, ${(p.alpha * 0.85).toFixed(2)})`;
        } else if (effect === 'ash-embers') {
          p.x += (p.vx + Math.sin(timeSec * 2 + p.phase) * 20) * dt;
          p.y += p.vy * 1.35 * dt;
          ctx.fillStyle = i % 3 === 0
            ? `rgba(255, 145, 50, ${p.alpha.toFixed(2)})`
            : `rgba(255, 210, 120, ${(p.alpha * 0.8).toFixed(2)})`;
        } else {
          // spores
          p.x += Math.sin(timeSec * 0.9 + p.phase) * 16 * dt;
          p.y += Math.cos(timeSec * 0.7 + p.phase) * 14 * dt;
          ctx.fillStyle = `rgba(130, 245, 175, ${(p.alpha * 0.75).toFixed(2)})`;
        }

        if (p.x < 0) p.x += w;
        if (p.x > w) p.x -= w;
        if (p.y < 0) p.y += h;
        if (p.y > h) p.y -= h;

        ctx.beginPath();
        ctx.arc(p.x, p.y, effect === 'ash-embers' ? p.r * 0.55 : p.r * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Map-coordinate AmbientLayer (pinned to map % coordinates inside MapTransform)
    renderMapAmbientLights(timeSec) {
      const canvas = this.el.ambientCanvas;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const lights = this.state.ambient.lights;
      const masterIntensity = Math.max(0, Math.min(1, this.state.ambient.intensity / 100));
      if (!lights.length || masterIntensity <= 0) return;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      lights.forEach((light, idx) => {
        const pal = LIGHT_PALETTES[light.kind] || LIGHT_PALETTES.torch;
        const flicker = 0.88 + Math.sin(timeSec * 7.5 + idx * 1.9) * 0.07 + Math.sin(timeSec * 13.3 + idx) * 0.05;
        const cx = (light.xPct / 100) * w;
        const cy = (light.yPct / 100) * h;
        const radius = Math.min(w, h) * pal.radius * (0.9 + 0.1 * flicker);
        const alphaInner = Math.min(0.85, 0.55 * masterIntensity * flicker);
        const alphaMid = Math.min(0.55, 0.28 * masterIntensity * flicker);

        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
        grad.addColorStop(0, `${pal.inner}${alphaInner.toFixed(3)})`);
        grad.addColorStop(0.42, `${pal.mid}${alphaMid.toFixed(3)})`);
        grad.addColorStop(1, pal.outer);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    // Viewport-coordinate Global Rain (never distorted or scaled by MapTransform zoom!)
    renderGlobalRain(dt) {
      const canvas = this.el.globalRainCanvas;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const mode = this.state.globalLighting.rain;
      if (mode === 'none') return;

      const isStorm = mode === 'storm';
      const count = isStorm ? this.rainDrops.length : Math.floor(this.rainDrops.length * 0.45);
      const windX = isStorm ? -220 : -85;
      const speedMult = isStorm ? 1.45 : 0.95;

      ctx.save();
      ctx.strokeStyle = isStorm ? 'rgba(190, 215, 255, 0.45)' : 'rgba(195, 220, 255, 0.3)';
      ctx.lineWidth = isStorm ? 1.4 : 1;
      ctx.beginPath();

      for (let i = 0; i < count; i++) {
        const d = this.rainDrops[i];
        d.x += windX * dt;
        d.y += d.speed * speedMult * dt;

        if (d.y > h) {
          d.y = -d.len;
          d.x = Math.random() * (w + 200);
        }
        if (d.x < -40) d.x += w + 80;

        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + (windX * 0.025), d.y + d.len);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  global.DungeonView = global.DungeonView || {};
  global.DungeonView.drawTransformedMap = drawTransformedMap;
  global.DungeonView.drawGridOverlay = drawGridOverlay;
  global.DungeonView.EffectsController = EffectsController;
})(window);
