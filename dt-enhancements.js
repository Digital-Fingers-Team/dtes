/**
 * DT Edu — Global Enhancements (ISEF Edition)
 * Injected by core.js — applies to every dashboard page
 *
 * Provides:
 *  1. Chart.js global defaults (gradient fills, Cairo font, smooth animations)
 *  2. Auto-animated counters for KPI numbers
 *  3. Sensor pulse + live reading display helpers
 *  4. IntersectionObserver reveal for cards
 *  5. window.dtChart() — one-call wrapper for creating beautiful charts
 */

(function (global) {
  'use strict';

  /* ═══════════════════════════════════════════════════════════════
     1. CHART.JS GLOBAL DEFAULTS
  ═══════════════════════════════════════════════════════════════ */
  function applyChartDefaults() {
    if (typeof Chart === 'undefined') return;

    // Register gradient plugin once
    if (!Chart._dtGradientRegistered) {
      Chart.register({
        id: 'dtGradient',
        beforeDraw(chart) {
          chart.data.datasets.forEach((ds, di) => {
            if (ds._dtGradientApplied) return;
            const meta = chart.getDatasetMeta(di);
            if (!meta || !meta.data || !meta.data.length) return;
            const ctx = chart.ctx;
            const area = chart.chartArea;
            if (!area) return;
            if (ds.type === 'line' || (!ds.type && chart.config.type === 'line')) {
              const grad = ctx.createLinearGradient(0, area.top, 0, area.bottom);
              const base = ds._dtColor || '#4a6cf7';
              grad.addColorStop(0, hexToRgba(base, 0.35));
              grad.addColorStop(0.6, hexToRgba(base, 0.1));
              grad.addColorStop(1, hexToRgba(base, 0.01));
              ds.backgroundColor = grad;
              ds._dtGradientApplied = true;
            }
          });
        }
      });
      Chart._dtGradientRegistered = true;
    }

    const defaults = Chart.defaults;

    // Font
    defaults.font.family = "'Cairo', 'Tajawal', 'Segoe UI', sans-serif";
    defaults.font.size   = 13;

    // Animation
    defaults.animation = {
      duration: 900,
      easing:   'easeOutQuart'
    };
    defaults.transitions = {
      active: { animation: { duration: 350 } }
    };

    // Global element defaults
    defaults.elements.line.tension        = 0.42;
    defaults.elements.line.borderWidth    = 2.5;
    defaults.elements.line.fill           = true;
    defaults.elements.point.radius        = 4;
    defaults.elements.point.hoverRadius   = 7;
    defaults.elements.point.borderWidth   = 2.5;
    defaults.elements.bar.borderRadius    = 8;
    defaults.elements.bar.borderSkipped   = false;

    // Plugins
    defaults.plugins.legend.labels.usePointStyle = true;
    defaults.plugins.legend.labels.padding       = 18;
    defaults.plugins.legend.labels.font = { family: "'Cairo','Tajawal',sans-serif", size: 12, weight: '700' };

    defaults.plugins.tooltip.backgroundColor = 'rgba(15,23,42,0.9)';
    defaults.plugins.tooltip.titleColor      = '#a5b4fc';
    defaults.plugins.tooltip.bodyColor       = '#e2e8f0';
    defaults.plugins.tooltip.borderColor     = 'rgba(74,108,247,0.3)';
    defaults.plugins.tooltip.borderWidth     = 1;
    defaults.plugins.tooltip.padding         = 12;
    defaults.plugins.tooltip.cornerRadius    = 10;
    defaults.plugins.tooltip.titleFont       = { family: "'Cairo'", weight: '800', size: 13 };
    defaults.plugins.tooltip.bodyFont        = { family: "'Cairo'", size: 12 };
    defaults.plugins.tooltip.callbacks       = defaults.plugins.tooltip.callbacks || {};

    // Scale defaults
    if (defaults.scale) {
      defaults.scale.grid.color   = 'rgba(74,108,247,0.07)';
      defaults.scale.ticks.font   = { family: "'Cairo','Tajawal',sans-serif", size: 11 };
      defaults.scale.ticks.color  = '#94a3b8';
    }
  }

  /* ═══════════════════════════════════════════════════════════════
     2. WINDOW.dtChart — BEAUTIFUL CHART FACTORY
  ═══════════════════════════════════════════════════════════════ */
  /**
   * @param {string|HTMLCanvasElement} canvas  — id or element
   * @param {string} type                      — 'line' | 'bar' | 'doughnut' | 'radar'
   * @param {object} data                      — { labels, datasets }
   * @param {object} [opts]                    — extra Chart.js options
   * @returns {Chart}
   *
   * Dataset extra fields (applied by dtChart):
   *   _dtColor {string}  — hex base color (used for gradient + border + point)
   */
  global.dtChart = function (canvas, type, data, opts = {}) {
    if (typeof Chart === 'undefined') {
      console.warn('[DT Edu] Chart.js not loaded yet');
      return null;
    }
    const el = typeof canvas === 'string' ? document.getElementById(canvas) : canvas;
    if (!el) return null;

    // Destroy existing chart on this canvas
    if (el._dtChartInstance) {
      el._dtChartInstance.destroy();
    }

    const PALETTE = ['#4a6cf7','#7c3aed','#0d9488','#f97316','#ec4899','#22c55e','#f59e0b'];

    // Apply color palette to datasets
    data.datasets.forEach((ds, i) => {
      const color = ds._dtColor || PALETTE[i % PALETTE.length];
      ds._dtColor       = color;
      ds.borderColor    = ds.borderColor    || color;
      ds.pointBackgroundColor = ds.pointBackgroundColor || color;
      ds.pointBorderColor     = ds.pointBorderColor     || '#fff';
      if (!ds.backgroundColor && type !== 'line') {
        if (type === 'doughnut' && !ds.backgroundColor) {
          ds.backgroundColor = data.datasets[i].data
            ? PALETTE.slice(0, data.datasets[i].data.length)
            : PALETTE;
        } else {
          ds.backgroundColor = hexToRgba(color, 0.75);
        }
      }
    });

    const defaultOpts = {
      responsive:          true,
      maintainAspectRatio: true,
      plugins: {
        legend: { display: data.datasets.length > 1 }
      },
      scales: type === 'doughnut' || type === 'pie' || type === 'radar' ? {} : {
        x: { grid: { display: false } },
        y: { grid: { color: 'rgba(74,108,247,0.07)' }, beginAtZero: true }
      }
    };

    const merged = deepMerge(defaultOpts, opts);
    const chart  = new Chart(el, { type, data, options: merged });
    el._dtChartInstance = chart;
    return chart;
  };

  /* ═══════════════════════════════════════════════════════════════
     3. KPI COUNTER ANIMATIONS
  ═══════════════════════════════════════════════════════════════ */
  /**
   * Animate a numeric element from 0 to target.
   * @param {HTMLElement|string} el
   * @param {number} target
   * @param {number} [duration=1200]
   * @param {string} [suffix='']
   */
  global.dtAnimateCounter = function (el, target, duration = 1200, suffix = '') {
    const elem = typeof el === 'string' ? document.getElementById(el) : el;
    if (!elem) return;
    const start     = performance.now();
    const startVal  = 0;
    const isDecimal = target % 1 !== 0;

    function step(now) {
      const elapsed  = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased    = 1 - Math.pow(1 - progress, 4); // easeOutQuart
      const current  = startVal + (target - startVal) * eased;
      elem.textContent = (isDecimal ? current.toFixed(1) : Math.round(current)) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  };

  /**
   * Run counter animations on all known KPI elements.
   * Called once after the page content is populated.
   */
  function runCounters() {
    const sel = [
      '#total-students', '#students-count', '#totalStudents', '#stat-students',
      '#total-teachers', '#teachers-count', '#total-classes', '#classes-count',
      '#total-parents', '#parents-count', '#total-homework', '#homework-count',
      '.stat-number', '.kpi-number', '.count-animated',
      '[id*="total-"]', '[id*="-count"]'
    ].join(',');

    document.querySelectorAll(sel).forEach(el => {
      if (el._dtCounted) return;
      const raw = (el.textContent || '').trim();
      const match = raw.match(/^(\d+(?:\.\d+)?)\s*(%|°C|°|dB|lux)?$/);
      if (!match) return;
      const val = parseFloat(match[1]);
      const suffix = match[2] || '';
      if (!isNaN(val) && val > 0) {
        el._dtCounted = true;
        global.dtAnimateCounter(el, val, 1100, suffix);
      }
    });
  }

  /* ═══════════════════════════════════════════════════════════════
     4. CARD REVEAL OBSERVER
  ═══════════════════════════════════════════════════════════════ */
  function setupReveal() {
    if (!('IntersectionObserver' in window)) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('dt-revealed');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    // Target cards that don't already have reveal
    const sel = '.stat-card,.dashboard-card,.card-box,.info-card,.section-card,.report-card';
    document.querySelectorAll(sel).forEach(el => {
      if (!el.classList.contains('dt-revealed')) {
        el.style.opacity    = '0';
        el.style.transform  = 'translateY(18px)';
        el.style.transition = 'opacity 0.45s ease, transform 0.45s ease';
        obs.observe(el);
      }
    });
  }

  /* Inject the .dt-revealed animation rule once */
  (function () {
    if (document.getElementById('dt-reveal-style')) return;
    const s = document.createElement('style');
    s.id = 'dt-reveal-style';
    s.textContent = '.dt-revealed { opacity: 1 !important; transform: translateY(0) !important; }';
    document.head.appendChild(s);
  })();

  /* ═══════════════════════════════════════════════════════════════
     5. SENSOR DISPLAY HELPERS
  ═══════════════════════════════════════════════════════════════ */
  /**
   * Update a sensor display: value + optional bar + optional glow class
   * @param {object} readings  — { temp, hum, lux, noise }
   */
  global.dtUpdateSensorDisplay = function (readings) {
    const map = {
      temp:  { val: readings.temp,  bar: null, good: [18,27],  warn: [27,32],  unit: '°C'  },
      hum:   { val: readings.hum,   bar: null, good: [40,70],  warn: [70,80],  unit: '%'   },
      lux:   { val: readings.lux,   bar: null, good: [300,900],warn: [900,1200],unit: 'lux'},
      noise: { val: readings.noise, bar: null, good: [0,60],   warn: [60,80],  unit: 'dB'  }
    };

    Object.keys(map).forEach(key => {
      const info  = map[key];
      const v     = info.val;
      if (v == null) return;

      // Update text elements
      const textSels = [
        `#${key}-value`, `#${key}-display`, `#${key}-reading`,
        `[id*="${key}-val"]`, `[data-sensor="${key}"]`
      ];
      textSels.forEach(sel => {
        document.querySelectorAll(sel).forEach(el => {
          el.textContent = typeof v === 'number' ? v.toFixed(1) + info.unit : v;
        });
      });

      // Status class
      const statusEl = document.getElementById(`${key}-status`);
      if (statusEl) {
        const isGood = v >= info.good[0] && v <= info.good[1];
        const isWarn = v >= info.warn[0] && v <= info.warn[1];
        statusEl.className = isGood ? 'sensor-good' : isWarn ? 'sensor-warn' : 'sensor-danger';
      }
    });
  };

  /* ═══════════════════════════════════════════════════════════════
     6. UTILITY: GAUGE RENDER
  ═══════════════════════════════════════════════════════════════ */
  /**
   * Draw a simple arc gauge on a canvas element.
   * @param {HTMLCanvasElement|string} canvas
   * @param {number} value  — 0 to 100
   * @param {string} color  — hex or rgba
   */
  global.dtGauge = function (canvas, value, color = '#4a6cf7') {
    const el = typeof canvas === 'string' ? document.getElementById(canvas) : canvas;
    if (!el || !el.getContext) return;
    const ctx = el.getContext('2d');
    const W   = el.width  = el.clientWidth  || 160;
    const H   = el.height = el.clientHeight || 160;
    const cx  = W / 2, cy = H / 2;
    const r   = Math.min(W, H) / 2 - 12;
    const pct = Math.min(100, Math.max(0, value)) / 100;
    const start = Math.PI * 0.75;
    const end   = start + Math.PI * 1.5 * pct;

    ctx.clearRect(0, 0, W, H);

    // Track
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, start + Math.PI * 1.5);
    ctx.strokeStyle = 'rgba(74,108,247,0.1)';
    ctx.lineWidth   = 12;
    ctx.lineCap     = 'round';
    ctx.stroke();

    // Fill
    if (pct > 0) {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, color);
      grad.addColorStop(1, hexToRgba(color, 0.6));
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, end);
      ctx.strokeStyle = grad;
      ctx.lineWidth   = 12;
      ctx.lineCap     = 'round';
      ctx.stroke();
    }

    // Center text
    ctx.fillStyle  = '#1e293b';
    ctx.font       = `800 ${Math.round(r * 0.42)}px 'Cairo',sans-serif`;
    ctx.textAlign  = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(value) + '%', cx, cy);
  };

  /* ═══════════════════════════════════════════════════════════════
     HELPERS
  ═══════════════════════════════════════════════════════════════ */
  function hexToRgba(hex, alpha) {
    if (!hex || hex.startsWith('rgba') || hex.startsWith('rgb')) return hex;
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return hex;
    return `rgba(${parseInt(result[1],16)},${parseInt(result[2],16)},${parseInt(result[3],16)},${alpha})`;
  }

  function deepMerge(target, source) {
    const out = Object.assign({}, target);
    for (const key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
          out[key] = deepMerge(out[key] || {}, source[key]);
        } else {
          out[key] = source[key];
        }
      }
    }
    return out;
  }

  /* ═══════════════════════════════════════════════════════════════
     INIT — run when DOM is ready, re-run on soft navigation
  ═══════════════════════════════════════════════════════════════ */
  function init() {
    applyChartDefaults();
    setupReveal();
    // Delay counters until chart data etc. is likely rendered
    setTimeout(runCounters, 600);
    setTimeout(runCounters, 1800); // second pass for lazy-loaded values
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Also expose a manual trigger for pages that load data dynamically
  global.dtRunCounters    = runCounters;
  global.dtSetupReveal    = setupReveal;
  global.dtApplyChartDefs = applyChartDefaults;

})(window);
