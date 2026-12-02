(function (global) {
  'use strict';

  const MAP_WIDTH = 1440;
  const MAP_HEIGHT = 960;
  const TILE = 48;
  const cache = {};

  function seededRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function drawStoneWall(ctx, x, y, w, h, rand) {
    ctx.fillStyle = '#181b24';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(x + rand() * (w - 16), y + rand() * (h - 10), 14, 7);
    }
  }

  function generateCryptMap() {
    const canvas = document.createElement('canvas');
    canvas.width = MAP_WIDTH;
    canvas.height = MAP_HEIGHT;
    const ctx = canvas.getContext('2d');
    const rand = seededRandom(4217);

    // Base stone floor
    ctx.fillStyle = '#252935';
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    for (let gx = 0; gx < MAP_WIDTH; gx += TILE) {
      for (let gy = 0; gy < MAP_HEIGHT; gy += TILE) {
        const shade = 34 + Math.floor(rand() * 14);
        ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 13})`;
        ctx.fillRect(gx + 1, gy + 1, TILE - 2, TILE - 2);
        if (rand() > 0.72) {
          ctx.strokeStyle = 'rgba(10, 12, 18, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(gx + rand() * TILE, gy + rand() * TILE);
          ctx.lineTo(gx + rand() * TILE, gy + rand() * TILE);
          ctx.stroke();
        }
      }
    }

    // Outer perimeter walls & side alcoves
    drawStoneWall(ctx, 0, 0, MAP_WIDTH, TILE * 2, rand);
    drawStoneWall(ctx, 0, MAP_HEIGHT - TILE * 2, MAP_WIDTH, TILE * 2, rand);
    drawStoneWall(ctx, 0, TILE * 2, TILE * 2, MAP_HEIGHT - TILE * 4, rand);
    drawStoneWall(ctx, MAP_WIDTH - TILE * 2, TILE * 2, TILE * 2, MAP_HEIGHT - TILE * 4, rand);

    // Inner crypt divider walls with doorways
    drawStoneWall(ctx, TILE * 9, TILE * 2, TILE, TILE * 6, rand);
    drawStoneWall(ctx, TILE * 9, TILE * 12, TILE, TILE * 6, rand);
    drawStoneWall(ctx, TILE * 20, TILE * 2, TILE, TILE * 6, rand);
    drawStoneWall(ctx, TILE * 20, TILE * 12, TILE, TILE * 6, rand);

    // Central sunken dais & altar
    const cx = MAP_WIDTH / 2;
    const cy = MAP_HEIGHT / 2;
    ctx.fillStyle = '#1d2230';
    ctx.fillRect(cx - TILE * 3, cy - TILE * 2, TILE * 6, TILE * 4);
    ctx.strokeStyle = '#5c4b32';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - TILE * 3, cy - TILE * 2, TILE * 6, TILE * 4);

    // Runic circle on dais
    ctx.strokeStyle = 'rgba(125, 175, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, TILE * 1.4, 0, Math.PI * 2);
    ctx.stroke();

    // Stone altar
    ctx.fillStyle = '#3b4152';
    ctx.fillRect(cx - 42, cy - 22, 84, 44);
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 42, cy - 22, 84, 44);

    // Pillars
    const pillars = [
      [TILE * 4.5, TILE * 4.5],
      [TILE * 4.5, MAP_HEIGHT - TILE * 4.5],
      [MAP_WIDTH - TILE * 4.5, TILE * 4.5],
      [MAP_WIDTH - TILE * 4.5, MAP_HEIGHT - TILE * 4.5]
    ];
    pillars.forEach(([px, py]) => {
      ctx.fillStyle = '#12151e';
      ctx.beginPath();
      ctx.arc(px, py, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#586075';
      ctx.lineWidth = 4;
      ctx.stroke();
    });

    // Sarcophagi in side rooms
    const tombs = [
      [TILE * 4, TILE * 9.5],
      [MAP_WIDTH - TILE * 5, TILE * 9.5]
    ];
    tombs.forEach(([tx, ty]) => {
      ctx.fillStyle = '#2d3242';
      ctx.fillRect(tx - 24, ty - 48, 48, 96);
      ctx.strokeStyle = '#6f778d';
      ctx.lineWidth = 2;
      ctx.strokeRect(tx - 24, ty - 48, 48, 96);
    });

    return canvas.toDataURL('image/png');
  }

  function generateForestMap() {
    const canvas = document.createElement('canvas');
    canvas.width = MAP_WIDTH;
    canvas.height = MAP_HEIGHT;
    const ctx = canvas.getContext('2d');
    const rand = seededRandom(9081);

    // Deep forest grass base
    const grad = ctx.createRadialGradient(
      MAP_WIDTH * 0.5,
      MAP_HEIGHT * 0.5,
      80,
      MAP_WIDTH * 0.5,
      MAP_HEIGHT * 0.5,
      MAP_WIDTH * 0.65
    );
    grad.addColorStop(0, '#364d2b');
    grad.addColorStop(1, '#1a2717');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    // Organic grass tufts
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 132, 65, 0.2)' : 'rgba(18, 32, 14, 0.25)';
      ctx.beginPath();
      ctx.arc(rand() * MAP_WIDTH, rand() * MAP_HEIGHT, 4 + rand() * 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dirt crossroads
    ctx.strokeStyle = '#5a4731';
    ctx.lineCap = 'round';
    ctx.lineWidth = 96;
    ctx.beginPath();
    ctx.moveTo(0, MAP_HEIGHT * 0.52);
    ctx.bezierCurveTo(MAP_WIDTH * 0.35, MAP_HEIGHT * 0.42, MAP_WIDTH * 0.65, MAP_HEIGHT * 0.62, MAP_WIDTH, MAP_HEIGHT * 0.48);
    ctx.stroke();

    ctx.lineWidth = 74;
    ctx.beginPath();
    ctx.moveTo(MAP_WIDTH * 0.48, 0);
    ctx.bezierCurveTo(MAP_WIDTH * 0.55, MAP_HEIGHT * 0.35, MAP_WIDTH * 0.44, MAP_HEIGHT * 0.65, MAP_WIDTH * 0.53, MAP_HEIGHT);
    ctx.stroke();

    // Central clearing stone ring & campfire
    ctx.fillStyle = '#6c563b';
    ctx.beginPath();
    ctx.arc(MAP_WIDTH * 0.5, MAP_HEIGHT * 0.52, 140, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2d231a';
    ctx.beginPath();
    ctx.arc(MAP_WIDTH * 0.5, MAP_HEIGHT * 0.52, 26, 0, Math.PI * 2);
    ctx.fill();

    // Stream in lower-right
    ctx.strokeStyle = '#244f66';
    ctx.lineWidth = 64;
    ctx.beginPath();
    ctx.moveTo(MAP_WIDTH * 0.72, 0);
    ctx.quadraticCurveTo(MAP_WIDTH * 0.85, MAP_HEIGHT * 0.45, MAP_WIDTH * 0.68, MAP_HEIGHT);
    ctx.stroke();

    // Tree canopies around borders
    for (let i = 0; i < 42; i++) {
      const angle = (i / 42) * Math.PI * 2;
      const rx = MAP_WIDTH * (0.43 + rand() * 0.08);
      const ry = MAP_HEIGHT * (0.42 + rand() * 0.08);
      const tx = MAP_WIDTH * 0.5 + Math.cos(angle) * rx;
      const ty = MAP_HEIGHT * 0.5 + Math.sin(angle) * ry;
      const r = 45 + rand() * 38;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.arc(tx + 10, ty + 12, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rand() > 0.4 ? '#233b1d' : '#2d4924';
      ctx.beginPath();
      ctx.arc(tx, ty, r, 0, Math.PI * 2);
      ctx.fill();
    }

    return canvas.toDataURL('image/png');
  }

  function generateArcaneMap() {
    const canvas = document.createElement('canvas');
    canvas.width = MAP_WIDTH;
    canvas.height = MAP_HEIGHT;
    const ctx = canvas.getContext('2d');
    const rand = seededRandom(7733);

    // Obsidian background
    const bg = ctx.createRadialGradient(
      MAP_WIDTH / 2,
      MAP_HEIGHT / 2,
      40,
      MAP_WIDTH / 2,
      MAP_HEIGHT / 2,
      MAP_WIDTH * 0.6
    );
    bg.addColorStop(0, '#1e223d');
    bg.addColorStop(1, '#0c0e18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    // Starfield floor inlays
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = `rgba(160, 195, 255, ${0.15 + rand() * 0.5})`;
      ctx.fillRect(rand() * MAP_WIDTH, rand() * MAP_HEIGHT, 2, 2);
    }

    const cx = MAP_WIDTH / 2;
    const cy = MAP_HEIGHT / 2;

    // Concentric arcane rings
    const radii = [360, 290, 210, 120];
    radii.forEach((r, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(110, 165, 255, 0.55)' : 'rgba(182, 118, 255, 0.45)';
      ctx.lineWidth = idx === 0 ? 5 : 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Geometric hexagram lines
    ctx.strokeStyle = 'rgba(130, 190, 255, 0.4)';
    ctx.lineWidth = 2;
    for (let offset = 0; offset < 2; offset++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i * 2 * Math.PI) / 3 + (offset * Math.PI) / 3 - Math.PI / 2;
        const x = cx + Math.cos(a) * 290;
        const y = cy + Math.sin(a) * 290;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Corner obsidian braziers
    const braziers = [
      [MAP_WIDTH * 0.22, MAP_HEIGHT * 0.24],
      [MAP_WIDTH * 0.78, MAP_HEIGHT * 0.24],
      [MAP_WIDTH * 0.22, MAP_HEIGHT * 0.76],
      [MAP_WIDTH * 0.78, MAP_HEIGHT * 0.76]
    ];
    braziers.forEach(([bx, by]) => {
      ctx.fillStyle = '#252a45';
      ctx.beginPath();
      ctx.arc(bx, by, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7ea8ff';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    return canvas.toDataURL('image/png');
  }

  function getPresetMapDataUrl(presetId) {
    if (cache[presetId]) return cache[presetId];
    let dataUrl;
    if (presetId === 'forest') dataUrl = generateForestMap();
    else if (presetId === 'arcane') dataUrl = generateArcaneMap();
    else dataUrl = generateCryptMap();
    cache[presetId] = dataUrl;
    return dataUrl;
  }

  global.DungeonView = global.DungeonView || {};
  global.DungeonView.SampleMaps = {
    getPresetMapDataUrl
  };
})(window);
