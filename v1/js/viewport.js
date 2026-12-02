(function (global) {
  'use strict';

  function isEditableTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return Boolean(target.isContentEditable);
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  class ViewportController {
    constructor(state, elements, callbacks) {
      this.state = state;
      this.el = elements;
      this.callbacks = callbacks || {};
      this.baseWidth = 1024;
      this.baseHeight = 682;
      this.pointers = new Map();
      this.lastPinchDist = null;
      this.isDragging = false;
      this.panHoldTimer = null;
      this.panHoldInterval = null;

      this.bindEvents();
    }

    computeBaseSize() {
      const vp = this.el.projectionViewport;
      if (!vp) return;
      const vpW = Math.max(1, vp.clientWidth);
      const vpH = Math.max(1, vp.clientHeight);
      const dims = global.DungeonView.getEffectiveMapDimensions(this.state.map);
      const natW = dims.width;
      const natH = dims.height;

      const scaleToFit = Math.min(vpW / natW, vpH / natH);
      this.baseWidth = natW * scaleToFit;
      this.baseHeight = natH * scaleToFit;

      const mt = this.el.mapTransform;
      if (mt) {
        mt.style.width = `${this.baseWidth}px`;
        mt.style.height = `${this.baseHeight}px`;
      }
    }

    clampPan() {
      const nav = this.state.navigation;
      if (!nav.clampPan) return;

      const vp = this.el.projectionViewport;
      if (!vp) return;
      const vpW = vp.clientWidth;
      const vpH = vp.clientHeight;
      const scaledW = this.baseWidth * nav.zoom;
      const scaledH = this.baseHeight * nav.zoom;

      const margin = Math.max(20, Number(nav.panVisibleMargin) || 120);
      const keepX = Math.min(margin, scaledW * 0.5, vpW * 0.5);
      const keepY = Math.min(margin, scaledH * 0.5, vpH * 0.5);

      const maxX = Math.max(0, (vpW + scaledW) / 2 - keepX);
      const maxY = Math.max(0, (vpH + scaledH) / 2 - keepY);

      nav.panX = clamp(nav.panX, -maxX, maxX);
      nav.panY = clamp(nav.panY, -maxY, maxY);
    }

    applyTransform(smooth = false) {
      const mt = this.el.mapTransform;
      if (!mt) return;
      const nav = this.state.navigation;

      const minZ = Math.max(0.1, Number(nav.minZoom) || 0.3);
      const maxZ = Math.max(minZ, Number(nav.maxZoom) || 5.0);
      nav.zoom = clamp(nav.zoom, minZ, maxZ);
      this.clampPan();

      mt.style.transition = smooth
        ? 'transform 0.14s cubic-bezier(0.22, 1, 0.36, 1)'
        : 'none';
      mt.style.transform = `translate3d(${nav.panX.toFixed(2)}px, ${nav.panY.toFixed(2)}px, 0) scale(${nav.zoom.toFixed(4)})`;

      if (this.callbacks.onTransformChange) {
        this.callbacks.onTransformChange(nav);
      }
    }

    zoomTo(targetZoom, focalPoint, smooth = true) {
      const nav = this.state.navigation;
      const minZ = Math.max(0.1, Number(nav.minZoom) || 0.3);
      const maxZ = Math.max(minZ, Number(nav.maxZoom) || 5.0);
      const prevZoom = nav.zoom;
      const nextZoom = clamp(targetZoom, minZ, maxZ);
      if (Math.abs(nextZoom - prevZoom) < 0.0001) return;

      const ratio = nextZoom / prevZoom;
      if (focalPoint) {
        const vp = this.el.projectionViewport;
        const rect = vp.getBoundingClientRect();
        const cx = focalPoint.x - (rect.left + rect.width / 2);
        const cy = focalPoint.y - (rect.top + rect.height / 2);
        nav.panX = cx - (cx - nav.panX) * ratio;
        nav.panY = cy - (cy - nav.panY) * ratio;
      } else {
        nav.panX *= ratio;
        nav.panY *= ratio;
      }

      nav.zoom = nextZoom;
      this.applyTransform(smooth);
    }

    zoomIn() {
      const nav = this.state.navigation;
      this.zoomTo(nav.zoom * (1 + nav.zoomStep), null, true);
    }

    zoomOut() {
      const nav = this.state.navigation;
      this.zoomTo(nav.zoom / (1 + nav.zoomStep), null, true);
    }

    resetZoom() {
      this.zoomTo(1, null, true);
    }

    centerBoard() {
      this.state.navigation.panX = 0;
      this.state.navigation.panY = 0;
      this.applyTransform(true);
    }

    panBy(dx, dy, smooth = true) {
      this.state.navigation.panX += dx;
      this.state.navigation.panY += dy;
      this.applyTransform(smooth);
    }

    panDirection(dir) {
      const step = Math.max(5, Number(this.state.navigation.panStep) || 45);
      if (dir === 'up') this.panBy(0, -step, true);
      else if (dir === 'down') this.panBy(0, step, true);
      else if (dir === 'left') this.panBy(-step, 0, true);
      else if (dir === 'right') this.panBy(step, 0, true);
    }

    startHoldPan(dir) {
      this.stopHoldPan();
      this.panDirection(dir);
      this.panHoldTimer = setTimeout(() => {
        this.panHoldInterval = setInterval(() => this.panDirection(dir), 75);
      }, 240);
    }

    stopHoldPan() {
      if (this.panHoldTimer) {
        clearTimeout(this.panHoldTimer);
        this.panHoldTimer = null;
      }
      if (this.panHoldInterval) {
        clearInterval(this.panHoldInterval);
        this.panHoldInterval = null;
      }
    }

    getPinchDistance() {
      const pts = Array.from(this.pointers.values());
      if (pts.length < 2) return null;
      return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }

    getPinchMidpoint() {
      const pts = Array.from(this.pointers.values());
      if (pts.length < 2) return null;
      return {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2
      };
    }

    bindEvents() {
      const vp = this.el.projectionViewport;
      if (!vp) return;

      vp.addEventListener('pointerdown', (e) => {
        if (this.state.mode !== 'projection') return;
        if (e.target.closest('#floating-controls')) return;
        if (e.button !== 0 && e.pointerType === 'mouse') return;

        vp.setPointerCapture(e.pointerId);
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this.isDragging = true;
        vp.classList.add('is-dragging');

        if (this.pointers.size === 2) {
          this.lastPinchDist = this.getPinchDistance();
        }
      });

      vp.addEventListener('pointermove', (e) => {
        if (!this.pointers.has(e.pointerId)) return;
        const prev = this.pointers.get(e.pointerId);
        const curr = { x: e.clientX, y: e.clientY };

        if (this.pointers.size === 1) {
          const dx = curr.x - prev.x;
          const dy = curr.y - prev.y;
          this.pointers.set(e.pointerId, curr);
          this.panBy(dx, dy, false);
        } else if (this.pointers.size >= 2) {
          const prevMid = this.getPinchMidpoint();
          this.pointers.set(e.pointerId, curr);
          const nextDist = this.getPinchDistance();
          const nextMid = this.getPinchMidpoint();

          if (prevMid && nextMid) {
            this.state.navigation.panX += nextMid.x - prevMid.x;
            this.state.navigation.panY += nextMid.y - prevMid.y;
          }
          if (this.lastPinchDist && nextDist) {
            const factor = nextDist / this.lastPinchDist;
            this.zoomTo(this.state.navigation.zoom * factor, nextMid, false);
          } else {
            this.applyTransform(false);
          }
          this.lastPinchDist = nextDist;
        }
      });

      const releasePointer = (e) => {
        if (this.pointers.has(e.pointerId)) {
          this.pointers.delete(e.pointerId);
        }
        if (this.pointers.size < 2) {
          this.lastPinchDist = null;
        }
        if (this.pointers.size === 0) {
          this.isDragging = false;
          vp.classList.remove('is-dragging');
        }
      };

      vp.addEventListener('pointerup', releasePointer);
      vp.addEventListener('pointercancel', releasePointer);

      vp.addEventListener(
        'wheel',
        (e) => {
          if (this.state.mode !== 'projection') return;
          if (e.target.closest('#floating-controls')) return;
          e.preventDefault();
          const factor = e.deltaY < 0 ? 1.09 : 1 / 1.09;
          this.zoomTo(
            this.state.navigation.zoom * factor,
            { x: e.clientX, y: e.clientY },
            false
          );
        },
        { passive: false }
      );

      // Keyboard shortcuts (Section 2.5)
      document.addEventListener('keydown', (e) => {
        if (this.state.mode !== 'projection') return;
        if (isEditableTarget(e.target) || isEditableTarget(document.activeElement)) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        const key = e.key;
        if (key === '+' || key === '=' || e.code === 'NumpadAdd') {
          e.preventDefault();
          this.zoomIn();
        } else if (key === '-' || key === '_' || e.code === 'NumpadSubtract') {
          e.preventDefault();
          this.zoomOut();
        } else if (key === '0' || e.code === 'Numpad0') {
          e.preventDefault();
          this.resetZoom();
        } else if (key === 'ArrowUp') {
          e.preventDefault();
          this.panDirection('up');
        } else if (key === 'ArrowDown') {
          e.preventDefault();
          this.panDirection('down');
        } else if (key === 'ArrowLeft') {
          e.preventDefault();
          this.panDirection('left');
        } else if (key === 'ArrowRight') {
          e.preventDefault();
          this.panDirection('right');
        } else if (key === 'h' || key === 'H') {
          e.preventDefault();
          if (this.callbacks.onToggleMenu) this.callbacks.onToggleMenu();
        } else if (key === 'Escape') {
          e.preventDefault();
          if (this.callbacks.onEscape) this.callbacks.onEscape();
        }
      });

      window.addEventListener('resize', () => {
        if (this.state.mode === 'projection') {
          this.computeBaseSize();
          this.applyTransform(false);
          if (this.callbacks.onResize) this.callbacks.onResize();
        }
      });
    }
  }

  global.DungeonView = global.DungeonView || {};
  global.DungeonView.ViewportController = ViewportController;
})(window);
