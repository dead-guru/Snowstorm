/** @license
 * Snowstorm v2.0 — Modern Canvas Snow Engine for Web Pages
 * Zero-dependency drop-in successor to Scott Schiller's classic DHTML Snowstorm (2003-2013).
 * Full backwards compatibility with snowStorm.* API + declarative <script data-*> config.
 * BSD License
 */
(function (window, document) {
  'use strict';

  var VERSION = '2.0.0';
  var TWO_PI = Math.PI * 2;
  var IS_MOBILE = /Mobi|Android|iPhone|iPad|iPod|Opera Mini/i.test(navigator.userAgent || '');

  // Built-in weather & visual presets
  var PRESETS = {
    gentle: {
      flakes: 180,
      shape: 'mixed',
      color: '#ffffff',
      depth: true,
      bokeh: true,
      minSize: 1.6,
      maxSize: 9.0,
      speed: 1.0,
      wind: 0.3,
      windGusts: 0.55,
      sway: 1.0,
      glint: 0.3,
      frostVignette: 0,
      drifts: true,
      driftMaxHeight: 44
    },
    bokeh: {
      flakes: 140,
      shape: 'soft',
      color: '#ffffff',
      depth: true,
      bokeh: true,
      minSize: 2.5,
      maxSize: 14.5,
      speed: 0.85,
      wind: 0.2,
      windGusts: 0.4,
      sway: 1.25,
      glint: 0.15,
      frostVignette: 0.12,
      drifts: true,
      driftMaxHeight: 38
    },
    blizzard: {
      flakes: 480,
      shape: 'mixed',
      color: '#f2f8ff',
      depth: true,
      bokeh: true,
      minSize: 1.5,
      maxSize: 8.5,
      speed: 2.05,
      wind: 2.8,
      windGusts: 1.9,
      sway: 0.65,
      glint: 0.25,
      frostVignette: 0.62,
      drifts: true,
      driftMaxHeight: 68
    },
    crystal: {
      flakes: 150,
      shape: 'crystal',
      color: '#ffffff',
      depth: true,
      bokeh: false,
      minSize: 3.0,
      maxSize: 11.5,
      speed: 0.8,
      wind: 0.25,
      windGusts: 0.45,
      sway: 1.35,
      glint: 0.72,
      frostVignette: 0.25,
      drifts: true,
      driftMaxHeight: 40
    },
    retro: {
      flakes: 160,
      shape: 'pixel',
      color: '#ffffff',
      depth: true,
      bokeh: false,
      minSize: 3.0,
      maxSize: 9.0,
      speed: 1.05,
      wind: 0.35,
      windGusts: 0.4,
      sway: 0.8,
      glint: 0.2,
      frostVignette: 0,
      drifts: true,
      driftMaxHeight: 36
    },
    sakura: {
      flakes: 110,
      shape: 'sakura',
      color: ['#ffd1dc', '#ffb7c5', '#ffe7ee', '#f9a8be'],
      depth: true,
      bokeh: true,
      minSize: 4.5,
      maxSize: 12.0,
      speed: 0.72,
      wind: 0.9,
      windGusts: 1.1,
      sway: 1.85,
      glint: 0.1,
      frostVignette: 0,
      drifts: false,
      driftMaxHeight: 24
    }
  };

  var DEFAULTS = {
    // Modern v2 options
    preset: 'gentle',
    flakes: 180,
    shape: 'mixed',            // 'mixed' | 'soft' | 'crystal' | 'pixel' | 'sakura' | 'character'
    color: null,               // null => falls back to snowColor or preset color
    contrastMode: 'auto',      // 'auto' | 'dark' | 'light' | 'none'
    depth: true,
    bokeh: true,
    minSize: 1.6,
    maxSize: 9.0,
    speed: 1.0,
    wind: 0.3,
    windGusts: 0.55,
    sway: 1.0,
    glint: 0.3,
    mouseInteraction: 'vortex', // 'vortex' | 'repel' | 'wind' | 'none'
    mouseRadius: 140,
    mouseStrength: 1.0,
    scrollParallax: 0.45,
    drifts: true,
    driftMaxHeight: 44,
    driftMeltRate: 0.38,
    driftWipe: true,
    accumulateOn: null,        // CSS selector, Element, or NodeList
    elementCapMaxHeight: 14,
    shakeOnInteract: true,
    clickBurst: true,
    frostVignette: 0,          // 0..1
    gyroscope: true,
    pauseOnHidden: true,
    respectReducedMotion: 'gentle', // 'gentle' | 'pause' | false
    simulateReducedMotion: false,
    maxDpr: 2,
    opacity: 1.0,
    adaptiveDensity: false,

    // Legacy v1.44 compatible properties
    autoStart: true,
    excludeMobile: false,
    flakesMax: 180,
    flakesMaxActive: null,
    animationInterval: 33,
    useGPU: true,
    className: null,
    flakeBottom: null,
    followMouse: true,
    snowColor: '#ffffff',
    snowCharacter: '&bull;',
    snowStick: true,
    targetElement: null,
    useMeltEffect: true,
    useTwinkleEffect: false,
    usePositionFixed: true,
    usePixelPosition: false,
    accessibility: true,
    freezeOnBlur: false,
    flakeLeftOffset: 0,
    flakeRightOffset: 0,
    flakeWidth: 8,
    flakeHeight: 8,
    vMaxX: 5,
    vMaxY: 4,
    zIndex: 9999
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function decodeEntity(str) {
    if (!str || typeof str !== 'string') {
      return '\u2022';
    }
    if (str.indexOf('&') === -1) {
      return str;
    }
    var map = {
      '&bull;': '\u2022',
      '&middot;': '\u00b7',
      '&times;': '\u00d7',
      '&ast;': '*',
      '&lowast;': '\u2217'
    };
    if (map[str]) {
      return map[str];
    }
    try {
      var el = document.createElement('textarea');
      el.innerHTML = str;
      return el.value || '\u2022';
    } catch (e) {
      return str;
    }
  }

  function parseColorToRGB(colorStr) {
    if (!colorStr || typeof colorStr !== 'string') {
      return null;
    }
    var s = colorStr.trim();
    if (s === 'transparent') {
      return { r: 0, g: 0, b: 0, a: 0 };
    }
    var m = s.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i);
    if (m) {
      return {
        r: parseFloat(m[1]),
        g: parseFloat(m[2]),
        b: parseFloat(m[3]),
        a: m[4] === undefined ? 1 : parseFloat(m[4])
      };
    }
    if (s.charAt(0) === '#') {
      var hex = s.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      if (hex.length >= 6) {
        return {
          r: parseInt(hex.slice(0, 2), 16),
          g: parseInt(hex.slice(2, 4), 16),
          b: parseInt(hex.slice(4, 6), 16),
          a: 1
        };
      }
    }
    return null;
  }

  function detectBackgroundIsLight(targetEl) {
    if (!window.getComputedStyle) {
      return false;
    }
    var el = targetEl || document.body || document.documentElement;
    while (el && el.nodeType === 1) {
      try {
        var bg = window.getComputedStyle(el).backgroundColor;
        var rgb = parseColorToRGB(bg);
        if (rgb && rgb.a > 0.25) {
          var lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
          return lum > 0.6;
        }
      } catch (e) {
        break;
      }
      el = el.parentElement;
    }
    return false;
  }

  function parseBool(v) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'string') {
      var low = v.trim().toLowerCase();
      if (low === 'false' || low === '0' || low === 'no' || low === 'off') return false;
      if (low === 'true' || low === '1' || low === 'yes' || low === 'on' || low === '') return true;
    }
    return Boolean(v);
  }

  function parseDataAttributes(scriptEl) {
    var out = {};
    if (!scriptEl || !scriptEl.dataset) {
      return out;
    }
    var d = scriptEl.dataset;
    var numKeys = {
      flakes: 'flakes',
      wind: 'wind',
      gusts: 'windGusts',
      windGusts: 'windGusts',
      speed: 'speed',
      sway: 'sway',
      glint: 'glint',
      minSize: 'minSize',
      maxSize: 'maxSize',
      mouseRadius: 'mouseRadius',
      mouseStrength: 'mouseStrength',
      parallax: 'scrollParallax',
      scrollParallax: 'scrollParallax',
      driftHeight: 'driftMaxHeight',
      driftMaxHeight: 'driftMaxHeight',
      driftMeltRate: 'driftMeltRate',
      elementCapMaxHeight: 'elementCapMaxHeight',
      frost: 'frostVignette',
      frostVignette: 'frostVignette',
      zIndex: 'zIndex',
      maxDpr: 'maxDpr',
      opacity: 'opacity'
    };
    var boolKeys = {
      depth: 'depth',
      bokeh: 'bokeh',
      drifts: 'drifts',
      driftWipe: 'driftWipe',
      shakeOnInteract: 'shakeOnInteract',
      clickBurst: 'clickBurst',
      gyroscope: 'gyroscope',
      pauseOnHidden: 'pauseOnHidden',
      autoStart: 'autoStart',
      excludeMobile: 'excludeMobile',
      freezeOnBlur: 'freezeOnBlur',
      followMouse: 'followMouse',
      snowStick: 'snowStick',
      useTwinkleEffect: 'useTwinkleEffect',
      useMeltEffect: 'useMeltEffect',
      usePositionFixed: 'usePositionFixed',
      accessibility: 'accessibility',
      adaptiveDensity: 'adaptiveDensity'
    };
    var strKeys = {
      preset: 'preset',
      shape: 'shape',
      color: 'color',
      snowColor: 'snowColor',
      contrast: 'contrastMode',
      contrastMode: 'contrastMode',
      mouse: 'mouseInteraction',
      mouseInteraction: 'mouseInteraction',
      accumulate: 'accumulateOn',
      accumulateOn: 'accumulateOn',
      character: 'snowCharacter',
      snowCharacter: 'snowCharacter',
      target: 'targetElement',
      targetElement: 'targetElement',
      className: 'className',
      reducedMotion: 'respectReducedMotion',
      respectReducedMotion: 'respectReducedMotion'
    };

    var key;
    for (key in d) {
      if (!Object.prototype.hasOwnProperty.call(d, key)) continue;
      var raw = d[key];
      if (numKeys[key]) {
        var n = parseFloat(raw);
        if (!isNaN(n)) out[numKeys[key]] = n;
      } else if (boolKeys[key]) {
        out[boolKeys[key]] = parseBool(raw);
      } else if (strKeys[key]) {
        if (strKeys[key] === 'respectReducedMotion' && (raw === 'false' || raw === '0')) {
          out.respectReducedMotion = false;
        } else if (strKeys[key] === 'color' && raw.indexOf(',') !== -1) {
          out.color = raw.split(',').map(function (c) { return c.trim(); }).filter(Boolean);
        } else {
          out[strKeys[key]] = raw;
        }
      }
    }
    return out;
  }

  // --- Offscreen Sprite & Frost Generators ---

  function createCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function resolveEffectiveColor(colorVal, isLightBg, contrastMode) {
    if (contrastMode === 'none') {
      return colorVal || '#ffffff';
    }
    var rgb = parseColorToRGB(colorVal);
    var isNearWhite = rgb && (rgb.r > 225 && rgb.g > 225 && rgb.b > 225);
    if (isLightBg && isNearWhite) {
      return '#eef7ff';
    }
    return colorVal || '#ffffff';
  }

  function drawSoftSprite(ctx, size, color, tier, isLightBg, contrastMode) {
    var half = size / 2;
    var r = half * 0.84;
    var effectiveColor = resolveEffectiveColor(color, isLightBg, contrastMode);
    var rgb = parseColorToRGB(effectiveColor) || { r: 255, g: 255, b: 255 };
    var cFull = 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',';

    if (isLightBg && contrastMode !== 'none') {
      // Pre-baked cool rim shadow for contrast on white pages (zero per-frame cost!)
      var shadowGrad = ctx.createRadialGradient(half, half + 1, r * 0.15, half, half + 1, r * 1.12);
      shadowGrad.addColorStop(0, 'rgba(56, 108, 168, 0.34)');
      shadowGrad.addColorStop(0.65, 'rgba(72, 130, 192, 0.16)');
      shadowGrad.addColorStop(1, 'rgba(72, 130, 192, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.arc(half, half + 1, r * 1.12, 0, TWO_PI);
      ctx.fill();
    }

    var grad = ctx.createRadialGradient(half, half, 0, half, half, r);
    if (tier === 0) {
      // Crisp distant/mid flake
      grad.addColorStop(0, cFull + '1)');
      grad.addColorStop(0.42, cFull + '0.92)');
      grad.addColorStop(0.75, cFull + '0.35)');
      grad.addColorStop(1, cFull + '0)');
    } else if (tier === 1) {
      // Soft snow puff
      grad.addColorStop(0, cFull + '0.96)');
      grad.addColorStop(0.35, cFull + '0.78)');
      grad.addColorStop(0.72, cFull + '0.26)');
      grad.addColorStop(1, cFull + '0)');
    } else if (tier === 2) {
      // Optical foreground bokeh with delicate bright inner ring
      grad.addColorStop(0, cFull + '0.52)');
      grad.addColorStop(0.58, cFull + '0.46)');
      grad.addColorStop(0.78, cFull + '0.58)');
      grad.addColorStop(0.92, cFull + '0.18)');
      grad.addColorStop(1, cFull + '0)');
    } else {
      // Dreamy ultra-near bokeh glow
      grad.addColorStop(0, cFull + '0.36)');
      grad.addColorStop(0.55, cFull + '0.28)');
      grad.addColorStop(0.84, cFull + '0.14)');
      grad.addColorStop(1, cFull + '0)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(half, half, r, 0, TWO_PI);
    ctx.fill();
  }

  function drawCrystalSprite(ctx, size, color, variant, isLightBg, contrastMode) {
    var half = size / 2;
    var armLen = half * 0.78;
    var effectiveColor = resolveEffectiveColor(color, isLightBg, contrastMode);
    var rgb = parseColorToRGB(effectiveColor) || { r: 255, g: 255, b: 255 };
    var cStr = 'rgb(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ')';

    // Subtle icy halo behind crystal
    var halo = ctx.createRadialGradient(half, half, 0, half, half, half * 0.88);
    if (isLightBg && contrastMode !== 'none') {
      halo.addColorStop(0, 'rgba(94, 154, 214, 0.28)');
      halo.addColorStop(0.55, 'rgba(130, 184, 236, 0.14)');
      halo.addColorStop(1, 'rgba(130, 184, 236, 0)');
    } else {
      halo.addColorStop(0, 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',0.32)');
      halo.addColorStop(0.55, 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',0.10)');
      halo.addColorStop(1, 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.88, 0, TWO_PI);
    ctx.fill();

    ctx.save();
    ctx.translate(half, half);
    ctx.strokeStyle = isLightBg && contrastMode !== 'none' ? '#c8e4fb' : cStr;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (isLightBg && contrastMode !== 'none') {
      ctx.shadowColor = 'rgba(34, 84, 140, 0.55)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
    }

    var strokeW = Math.max(1.5, size * 0.042);

    for (var i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);

      // Main spine
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -armLen);
      ctx.stroke();

      if (variant === 0) {
        // Classic dendrite with 2 pairs of angled branches
        ctx.lineWidth = strokeW * 0.78;
        var b1 = armLen * 0.44;
        var b2 = armLen * 0.72;
        ctx.beginPath();
        ctx.moveTo(0, -b1);
        ctx.lineTo(-armLen * 0.26, -b1 - armLen * 0.22);
        ctx.moveTo(0, -b1);
        ctx.lineTo(armLen * 0.26, -b1 - armLen * 0.22);
        ctx.moveTo(0, -b2);
        ctx.lineTo(-armLen * 0.18, -b2 - armLen * 0.16);
        ctx.moveTo(0, -b2);
        ctx.lineTo(armLen * 0.18, -b2 - armLen * 0.16);
        ctx.stroke();
      } else if (variant === 1) {
        // Ornate stellar plate with diamond tips
        ctx.lineWidth = strokeW * 0.75;
        var mid = armLen * 0.52;
        ctx.beginPath();
        ctx.moveTo(0, -mid);
        ctx.lineTo(-armLen * 0.22, -mid - armLen * 0.16);
        ctx.moveTo(0, -mid);
        ctx.lineTo(armLen * 0.22, -mid - armLen * 0.16);
        ctx.stroke();

        // Tiny diamond near tip
        var tip = armLen * 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -tip - armLen * 0.14);
        ctx.lineTo(armLen * 0.09, -tip);
        ctx.lineTo(0, -tip + armLen * 0.12);
        ctx.lineTo(-armLen * 0.09, -tip);
        ctx.closePath();
        ctx.fill();
      } else if (variant === 2) {
        // 3-tier delicate herringbone
        ctx.lineWidth = strokeW * 0.68;
        for (var t = 1; t <= 3; t++) {
          var pos = armLen * (0.28 + t * 0.19);
          var len = armLen * (0.28 - t * 0.055);
          ctx.beginPath();
          ctx.moveTo(0, -pos);
          ctx.lineTo(-len, -pos - len * 0.75);
          ctx.moveTo(0, -pos);
          ctx.lineTo(len, -pos - len * 0.75);
          ctx.stroke();
        }
      } else {
        // Hexagonal rosette plate
        ctx.lineWidth = strokeW * 0.72;
        var hPos = armLen * 0.42;
        ctx.beginPath();
        ctx.moveTo(0, -hPos);
        ctx.lineTo(hPos * 0.5, -hPos * 0.866);
        ctx.moveTo(0, -armLen * 0.72);
        ctx.lineTo(-armLen * 0.16, -armLen * 0.84);
        ctx.moveTo(0, -armLen * 0.72);
        ctx.lineTo(armLen * 0.16, -armLen * 0.84);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Bright center core
    ctx.beginPath();
    ctx.arc(0, 0, strokeW * 1.3, 0, TWO_PI);
    ctx.fill();

    ctx.restore();
  }

  function drawPixelSprite(ctx, size, color, variant, isLightBg, contrastMode) {
    var effectiveColor = resolveEffectiveColor(color, isLightBg, contrastMode);
    var patterns = [
      [
        '..1..',
        '.111.',
        '11111',
        '.111.',
        '..1..'
      ],
      [
        '1..1..1',
        '.1.1.1.',
        '..111..',
        '1111111',
        '..111..',
        '.1.1.1.',
        '1..1..1'
      ],
      [
        '.1.1.',
        '11111',
        '.111.',
        '11111',
        '.1.1.'
      ]
    ];
    var pat = patterns[variant % patterns.length];
    var rows = pat.length;
    var cell = Math.floor((size * 0.76) / rows);
    var ox = Math.floor((size - rows * cell) / 2);
    var oy = ox;

    if (isLightBg && contrastMode !== 'none') {
      ctx.fillStyle = 'rgba(42, 92, 150, 0.38)';
      for (var sr = 0; sr < rows; sr++) {
        for (var sc = 0; sc < rows; sc++) {
          if (pat[sr].charAt(sc) === '1') {
            ctx.fillRect(ox + sc * cell + 2, oy + sr * cell + 2, cell, cell);
          }
        }
      }
      ctx.fillStyle = '#c4e2fb';
    } else {
      ctx.fillStyle = effectiveColor;
    }

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < rows; c++) {
        if (pat[r].charAt(c) === '1') {
          ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
        }
      }
    }
  }

  function drawSakuraSprite(ctx, size, color, variant, isLightBg, contrastMode) {
    var half = size / 2;
    var s = half * 0.75;
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate((variant - 1) * 0.25);

    if (isLightBg && contrastMode !== 'none') {
      ctx.shadowColor = 'rgba(180, 70, 105, 0.26)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
    }

    var grad = ctx.createLinearGradient(0, -s, 0, s);
    grad.addColorStop(0, '#fff5f8');
    grad.addColorStop(0.45, color || '#ffb7c5');
    grad.addColorStop(1, '#f48fb1');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.95, s * 0.25, -s * 0.85, -s * 0.85, -s * 0.16, -s * 0.92);
    // Signature cherry blossom petal notch
    ctx.lineTo(0, -s * 0.62);
    ctx.lineTo(s * 0.16, -s * 0.92);
    ctx.bezierCurveTo(s * 0.85, -s * 0.85, s * 0.95, s * 0.25, 0, s * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCharacterSprite(ctx, size, color, ch, isLightBg, contrastMode) {
    var half = size / 2;
    var effectiveColor = resolveEffectiveColor(color, isLightBg, contrastMode);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = Math.round(size * 0.68) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    if (isLightBg && contrastMode !== 'none') {
      ctx.shadowColor = 'rgba(36, 82, 134, 0.48)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = '#c4e3fc';
    } else {
      ctx.fillStyle = effectiveColor;
    }
    ctx.fillText(ch, half, half + 1);
    ctx.restore();
  }

  function makeSeededRng(seed) {
    var s = (seed >>> 0) || 1337;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawIcePlume(ctx, rng, startX, startY, startAngle, length, curve, baseWidth, iceRGB, glowRGB) {
    var steps = Math.max(8, Math.floor(length / 4.2));
    var stepLen = length / steps;
    var x = startX;
    var y = startY;
    var angle = startAngle;

    // Soft frost halo underneath the plume spine for translucent frozen-glass depth
    ctx.save();
    ctx.lineCap = 'round';
    for (var pass = 0; pass < 2; pass++) {
      x = startX;
      y = startY;
      angle = startAngle;
      var isHalo = pass === 0;
      for (var i = 0; i < steps; i++) {
        var t = i / steps;
        var fade = Math.pow(1 - t, 0.72);
        var nx = x + Math.cos(angle) * stepLen;
        var ny = y + Math.sin(angle) * stepLen;

        ctx.strokeStyle = 'rgba(' + (isHalo ? glowRGB : iceRGB) + ',' + (isHalo ? 0.065 * fade : (0.14 + 0.34 * fade)).toFixed(3) + ')';
        ctx.lineWidth = isHalo ? Math.max(2.5, baseWidth * (4.6 - 2.6 * t)) : Math.max(0.32, baseWidth * (1.15 - 0.85 * t));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        // Asymmetric feathery crystalline barbs sprouting off the curved stem
        if (!isHalo && i > 1 && i < steps - 1) {
          var envelope = Math.sin(t * Math.PI) * Math.pow(1 - t, 0.35);
          for (var side = -1; side <= 1; side += 2) {
            if (rng() > 0.78) continue;
            var barbAngle = angle + side * (0.58 + rng() * 0.42);
            var barbLen = length * (0.11 + rng() * 0.16) * envelope;
            if (barbLen < 3) continue;
            var bCurve = side * (0.04 + rng() * 0.08);
            var bx = x;
            var by = y;
            var ba = barbAngle;
            var bSegs = 4;
            var bStep = barbLen / bSegs;
            ctx.strokeStyle = 'rgba(' + iceRGB + ',' + (0.09 + 0.25 * fade * (0.65 + rng() * 0.35)).toFixed(3) + ')';
            ctx.lineWidth = Math.max(0.28, baseWidth * 0.55 * (1 - t * 0.6));
            ctx.beginPath();
            ctx.moveTo(bx, by);
            for (var bs = 0; bs < bSegs; bs++) {
              bx += Math.cos(ba) * bStep;
              by += Math.sin(ba) * bStep;
              ba += bCurve;
              ctx.lineTo(bx, by);
              // Tiny secondary frost rime needles on longer barbs
              if (bs === 1 && barbLen > 12 && rng() < 0.6) {
                var subA = ba + side * (0.55 + rng() * 0.35);
                var subL = barbLen * (0.28 + rng() * 0.22);
                ctx.moveTo(bx, by);
                ctx.lineTo(bx + Math.cos(subA) * subL, by + Math.sin(subA) * subL);
                ctx.moveTo(bx, by);
              }
            }
            ctx.stroke();
          }
        }

        x = nx;
        y = ny;
        angle += curve + (rng() - 0.5) * 0.045;
      }
    }
    ctx.restore();
  }

  function buildFrostLayer(width, height, isLightBg, seed) {
    var c = createCanvas(Math.max(1, width), Math.max(1, height));
    var ctx = c.getContext('2d');
    var rng = makeSeededRng(seed || 2026);
    var minDim = Math.min(width, height);
    var mistRGB = isLightBg ? '156, 204, 242' : '198, 228, 255';
    var iceRGB = isLightBg ? '106, 166, 222' : '232, 246, 255';
    var glintRGB = isLightBg ? '255, 255, 255' : '255, 255, 255';

    // 1. Mottled, irregular frosted-glass condensation veil (unique density per corner + wavy edge rime)
    var cornerReach = [
      minDim * (0.28 + rng() * 0.14),
      minDim * (0.24 + rng() * 0.16),
      minDim * (0.25 + rng() * 0.15),
      minDim * (0.30 + rng() * 0.14)
    ];
    var corners = [
      { x: 0, y: 0, aMin: 0.06, aMax: Math.PI * 0.44 },
      { x: width, y: 0, aMin: Math.PI * 0.56, aMax: Math.PI * 0.94 },
      { x: 0, y: height, aMin: -Math.PI * 0.44, aMax: -0.06 },
      { x: width, y: height, aMin: -Math.PI * 0.94, aMax: -Math.PI * 0.56 }
    ];

    // Base asymmetric corner ice clouds (layered organic ellipses instead of flat uniform gradients)
    for (var ci = 0; ci < 4; ci++) {
      var cn = corners[ci];
      var reach = cornerReach[ci];
      var bgGrad = ctx.createRadialGradient(cn.x, cn.y, 0, cn.x, cn.y, reach * 1.15);
      bgGrad.addColorStop(0, 'rgba(' + mistRGB + ', 0.34)');
      bgGrad.addColorStop(0.38, 'rgba(' + mistRGB + ', 0.13)');
      bgGrad.addColorStop(0.75, 'rgba(' + mistRGB + ', 0.035)');
      bgGrad.addColorStop(1, 'rgba(' + mistRGB + ', 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Irregular cloudy frost patches clustering organically inside each corner
      var patchCount = 26 + Math.floor(rng() * 14);
      for (var p = 0; p < patchCount; p++) {
        var pa = cn.aMin + rng() * (cn.aMax - cn.aMin);
        var dist = Math.pow(rng(), 1.55) * reach * 0.95;
        var px = cn.x + Math.cos(pa) * dist;
        var py = cn.y + Math.sin(pa) * dist;
        var pr = 16 + rng() * (reach * 0.24);
        var pAlpha = (1 - dist / reach) * (0.04 + rng() * 0.07);
        var pg = ctx.createRadialGradient(px, py, 0, px, py, pr);
        pg.addColorStop(0, 'rgba(' + mistRGB + ',' + pAlpha.toFixed(3) + ')');
        pg.addColorStop(0.6, 'rgba(' + mistRGB + ',' + (pAlpha * 0.35).toFixed(3) + ')');
        pg.addColorStop(1, 'rgba(' + mistRGB + ', 0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, TWO_PI);
        ctx.fill();
      }
    }

    // Irregular thin frost creeps along all 4 glass edges (not just corners!)
    var edgeClusters = 22;
    for (var ec = 0; ec < edgeClusters; ec++) {
      var edge = Math.floor(rng() * 4);
      var ex, ey, er;
      if (edge === 0) { ex = rng() * width; ey = rng() * 18; }
      else if (edge === 1) { ex = rng() * width; ey = height - rng() * 18; }
      else if (edge === 2) { ex = rng() * 18; ey = rng() * height; }
      else { ex = width - rng() * 18; ey = rng() * height; }
      er = 28 + rng() * 64;
      var eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, er);
      eg.addColorStop(0, 'rgba(' + mistRGB + ',' + (0.07 + rng() * 0.08).toFixed(3) + ')');
      eg.addColorStop(0.55, 'rgba(' + mistRGB + ', 0.025)');
      eg.addColorStop(1, 'rgba(' + mistRGB + ', 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, TWO_PI);
      ctx.fill();
    }

    // 2. Unique sweeping dendritic ice-fern plumes in each corner + small edge frost fans
    for (var fi = 0; fi < 4; fi++) {
      var fc = corners[fi];
      var fReach = cornerReach[fi];
      var plumeCount = 5 + Math.floor(rng() * 4);
      for (var pl = 0; pl < plumeCount; pl++) {
        // Offset origins slightly along the corner edges so frost grows naturally from the glass frame
        var alongEdge = (rng() - 0.5) * fReach * 0.55;
        var ox = fc.x === 0 ? Math.max(0, alongEdge) : Math.min(width, width - Math.max(0, alongEdge));
        var oy = fc.y === 0 ? Math.max(0, -alongEdge) : Math.min(height, height - Math.max(0, -alongEdge));
        if (rng() < 0.45) { ox = fc.x; oy = fc.y; }

        var span = fc.aMax - fc.aMin;
        var baseAngle = fc.aMin + (pl + 0.15 + rng() * 0.7) / plumeCount * span;
        var pLen = Math.min(180, fReach * (0.34 + rng() * 0.48));
        var pCurve = (rng() - 0.5) * 0.09;
        var pWidth = 0.85 + rng() * 0.65;
        drawIcePlume(ctx, rng, ox, oy, baseAngle, pLen, pCurve, pWidth, iceRGB, mistRGB);
      }
    }

    // Occasional small delicate frost tufts along side edges
    var sideTufts = 8;
    for (var st = 0; st < sideTufts; st++) {
      var sideEdge = st % 4;
      var sx, sy, sAngle;
      var posFrac = 0.2 + rng() * 0.6;
      if (sideEdge === 0) { sx = width * posFrac; sy = 0; sAngle = Math.PI * 0.5 + (rng() - 0.5) * 0.9; }
      else if (sideEdge === 1) { sx = width * posFrac; sy = height; sAngle = -Math.PI * 0.5 + (rng() - 0.5) * 0.9; }
      else if (sideEdge === 2) { sx = 0; sy = height * posFrac; sAngle = (rng() - 0.5) * 0.9; }
      else { sx = width; sy = height * posFrac; sAngle = Math.PI + (rng() - 0.5) * 0.9; }
      drawIcePlume(ctx, rng, sx, sy, sAngle, 26 + rng() * 44, (rng() - 0.5) * 0.1, 0.7, iceRGB, mistRGB);
    }

    // 3. Crystalline frost-grain stipple & tiny ice micro-glints near the glass perimeter
    var grainCount = Math.min(750, Math.floor((width + height) * 0.34));
    for (var g = 0; g < grainCount; g++) {
      var gx, gy, intensity;
      if (rng() < 0.72) {
        // Cluster around random corner
        var gc = corners[Math.floor(rng() * 4)];
        var gr = cornerReach[Math.floor(rng() * 4)];
        var ga = gc.aMin + rng() * (gc.aMax - gc.aMin);
        var gd = Math.pow(rng(), 1.9) * gr * 0.92;
        gx = gc.x + Math.cos(ga) * gd;
        gy = gc.y + Math.sin(ga) * gd;
        intensity = 1 - gd / gr;
      } else {
        // Scatter delicately near edges
        var ge = Math.floor(rng() * 4);
        var ed = Math.pow(rng(), 2.3) * 65;
        if (ge === 0) { gx = rng() * width; gy = ed; }
        else if (ge === 1) { gx = rng() * width; gy = height - ed; }
        else if (ge === 2) { gx = ed; gy = rng() * height; }
        else { gx = width - ed; gy = rng() * height; }
        intensity = 1 - ed / 65;
      }
      var dotR = 0.45 + rng() * 1.45;
      ctx.fillStyle = 'rgba(' + (rng() < 0.3 ? glintRGB : iceRGB) + ',' + (intensity * (0.14 + rng() * 0.36)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(gx, gy, dotR, 0, TWO_PI);
      ctx.fill();
    }

    // 4. Keep center windowpane crystal clear so page content is never muddied
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    var clearR = Math.min(width, height) * 0.46;
    var clearGrad = ctx.createRadialGradient(width * 0.5, height * 0.5, clearR * 0.45, width * 0.5, height * 0.5, clearR * 1.25);
    clearGrad.addColorStop(0, 'rgba(0,0,0,1)');
    clearGrad.addColorStop(0.68, 'rgba(0,0,0,0.85)');
    clearGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = clearGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    return c;
  }

  // --- Core Snowstorm Instance ---

  function SnowstormInstance(initialOptions) {
    var self = this;

    // Internal options state
    this._opts = {};
    var k;
    for (k in DEFAULTS) {
      if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) {
        this._opts[k] = DEFAULTS[k];
      }
    }

    // Track whether user explicitly overrode specific legacy/modern keys
    this._explicit = {};

    // Runtime state
    this.active = false;
    this.disabled = false;
    this._started = false;
    this._destroyed = false;
    this._rafId = null;
    this._lastTime = 0;
    this._elapsed = 0;

    // Canvas & layout
    this._canvas = null;
    this._ctx = null;
    this._container = null;
    this._isWindowTarget = true;
    this._width = 0;
    this._height = 0;
    this._dpr = 1;
    this._isLightBg = false;
    this._bgCheckTimer = 0;

    // Sprite atlas & frost layer
    this._sprites = [];
    this._bokehSprites = [];
    this._spriteDirty = true;
    this._frostCanvas = null;
    this._frostDirty = true;
    this._frostSeed = Math.floor(Math.random() * 1e9) + 1;

    // Zero-GC Structure-of-Arrays particle pools
    this._count = 0;
    this._capacity = 0;
    this._x = null;
    this._y = null;
    this._z = null;
    this._vx = null;
    this._vy = null;
    this._size = null;
    this._phase = null;
    this._swayFreq = null;
    this._swayAmp = null;
    this._rot = null;
    this._rotSpeed = null;
    this._tumblePhase = null;
    this._tumbleSpeed = null;
    this._alpha = null;
    this._glintPhase = null;
    this._glintSpeed = null;
    this._spriteIdx = null;
    this._isBokeh = null;
    this._melting = null;
    this._meltProg = null;
    this._pushVx = null;
    this._pushVy = null;

    // Burst / splash particle ring buffer (click bursts, drift wipe, element shake)
    this._burstCap = 240;
    this._burstHead = 0;
    this._bx = new Float32Array(this._burstCap);
    this._by = new Float32Array(this._burstCap);
    this._bvx = new Float32Array(this._burstCap);
    this._bvy = new Float32Array(this._burstCap);
    this._bsize = new Float32Array(this._burstCap);
    this._blife = new Float32Array(this._burstCap);
    this._bmaxLife = new Float32Array(this._burstCap);

    // Wind & pointer physics
    this._windCurrent = 0.3;
    this._windTarget = 0.3;
    this._windMouseBias = 0;
    this._gyroWind = 0;
    this._mouseX = -9999;
    this._mouseY = -9999;
    this._prevMouseX = -9999;
    this._prevMouseY = -9999;
    this._mouseVx = 0;
    this._mouseVy = 0;
    this._mouseActive = false;

    // Scroll parallax & updraft
    this._lastScrollY = window.scrollY || 0;
    this._scrollImpulse = 0;

    // Bottom snowdrift 1D heightmap
    this._driftBinSize = 4;
    this._driftCols = 0;
    this._driftHeights = new Float32Array(0);

    // DOM Element accumulation caps (each gets its own scroll-locked micro-canvas)
    this._elementCaps = [];
    this._capMap = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
    this._capsHost = null;
    this._capsSyncTimer = 0;

    // Reduced motion query
    this._reducedMotionMql = null;
    this._prefersReducedMotion = false;
    if (window.matchMedia) {
      try {
        this._reducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
        this._prefersReducedMotion = this._reducedMotionMql.matches;
      } catch (e) {
        this._prefersReducedMotion = false;
      }
    }

    // Visibility / Intersection pause flags
    this._hiddenByTab = false;
    this._hiddenByViewport = false;
    this._hiddenByBlur = false;
    this._resizeObserver = null;
    this._intersectionObserver = null;

    // Real live performance telemetry
    this._stats = {
      fps: 0,
      frameTimeMs: 0,
      drawTimeMs: 0,
      activeFlakes: 0,
      totalFlakes: 0,
      domNodes: 0,
      dpr: 1,
      windX: 0,
      driftAvgHeight: 0,
      cappedElements: 0,
      isLightBg: false,
      reducedMotionActive: false,
      renderer: 'canvas-2d'
    };
    this._fpsFrames = 0;
    this._fpsAccum = 0;
    this._smoothFrameMs = 16.6;
    this._smoothDrawMs = 0.5;

    // Bound event handlers (clean attach/detach)
    this._onResize = function () { self._handleResize(); };
    this._onScroll = function () { self._handleScroll(); };
    this._onPointerMove = function (e) { self._handlePointerMove(e); };
    this._onPointerLeave = function () { self._mouseActive = false; };
    this._onClick = function (e) { self._handleClick(e); };
    this._onVisibility = function () { self._handleVisibility(); };
    this._onBlur = function () { if (self._opts.freezeOnBlur) { self._hiddenByBlur = true; self._syncLoop(); } };
    this._onFocus = function () { if (self._hiddenByBlur) { self._hiddenByBlur = false; self._syncLoop(); } };
    this._onGyro = function (e) {
      if (!self._opts.gyroscope || e.gamma == null) return;
      self._gyroWind = clamp(e.gamma / 22, -2.5, 2.5);
    };
    this._onReducedMotionChange = function (e) {
      self._prefersReducedMotion = Boolean(e.matches);
      self._syncLoop();
    };
    this._tick = function (now) { self._loop(now); };

    // Legacy `flakes` array compatibility getter
    this._legacyFlakesProxy = [];

    if (initialOptions && typeof initialOptions === 'object') {
      this.configure(initialOptions);
    }
  }

  // Expose live-reactive getters/setters on prototype for BOTH modern and legacy properties!
  var reactiveKeys = Object.keys(DEFAULTS);
  for (var ri = 0; ri < reactiveKeys.length; ri++) {
    (function (prop) {
      Object.defineProperty(SnowstormInstance.prototype, prop, {
        configurable: true,
        enumerable: true,
        get: function () {
          return this._opts[prop];
        },
        set: function (val) {
          var patch = {};
          patch[prop] = val;
          this.configure(patch);
        }
      });
    }(reactiveKeys[ri]));
  }

  Object.defineProperty(SnowstormInstance.prototype, 'flakesList', {
    get: function () { return this._legacyFlakesProxy; }
  });

  // --- Configuration & Preset Management ---

  SnowstormInstance.prototype.configure = function (options) {
    if (!options || typeof options !== 'object') {
      return this;
    }

    var needsSprites = false;
    var needsFrost = false;
    var needsContrast = false;
    var needsShapeReassign = false;
    var needsResize = false;
    var needsPoolResize = false;
    var needsCapsRefresh = false;

    // If a preset is supplied, apply its base properties first, then apply any explicit overrides in the same call
    if (options.preset && PRESETS[options.preset]) {
      var p = PRESETS[options.preset];
      this._opts.preset = options.preset;
      for (var pk in p) {
        if (Object.prototype.hasOwnProperty.call(p, pk) && !Object.prototype.hasOwnProperty.call(options, pk)) {
          this._opts[pk] = p[pk];
        }
      }
      this._opts.snowColor = Array.isArray(p.color) ? p.color[0] : (p.color || '#ffffff');
      this._opts.flakesMax = p.flakes;
      needsSprites = true;
      needsShapeReassign = true;
      needsFrost = true;
      needsPoolResize = true;
    }

    for (var key in options) {
      if (!Object.prototype.hasOwnProperty.call(options, key)) continue;
      if (key === 'preset') continue;
      var val = options[key];
      this._opts[key] = val;
      this._explicit[key] = true;

      // Legacy compatibility mappings
      if (key === 'snowColor') {
        if (!Object.prototype.hasOwnProperty.call(options, 'color')) {
          this._opts.color = val;
        }
        needsSprites = true;
      } else if (key === 'color') {
        needsSprites = true;
      } else if (key === 'snowCharacter') {
        if (val && val !== '&bull;' && !Object.prototype.hasOwnProperty.call(options, 'shape')) {
          this._opts.shape = 'character';
        }
        needsSprites = true;
      } else if (key === 'shape' || key === 'contrastMode' || key === 'bokeh') {
        needsSprites = true;
        if (key === 'shape') needsShapeReassign = true;
        if (key === 'contrastMode') {
          needsContrast = true;
          needsFrost = true;
        }
        if (key === 'bokeh') needsPoolResize = true;
      } else if (key === 'useTwinkleEffect') {
        if (!Object.prototype.hasOwnProperty.call(options, 'glint')) {
          this._opts.glint = val ? 0.78 : 0.0;
        }
      } else if (key === 'snowStick') {
        if (!Object.prototype.hasOwnProperty.call(options, 'drifts')) {
          this._opts.drifts = Boolean(val);
        }
      } else if (key === 'followMouse') {
        if (!Object.prototype.hasOwnProperty.call(options, 'mouseInteraction')) {
          this._opts.mouseInteraction = val ? 'vortex' : 'none';
        }
      } else if (key === 'flakesMaxActive') {
        if (val != null && !Object.prototype.hasOwnProperty.call(options, 'flakes')) {
          this._opts.flakes = Math.max(1, parseInt(val, 10) || 64);
          needsPoolResize = true;
        }
      } else if (key === 'flakesMax') {
        if (!this._explicit.flakesMaxActive && !Object.prototype.hasOwnProperty.call(options, 'flakes')) {
          this._opts.flakes = Math.max(1, parseInt(val, 10) || 128);
          needsPoolResize = true;
        }
      } else if (key === 'flakes' || key === 'adaptiveDensity' || key === 'minSize' || key === 'maxSize' || key === 'depth') {
        needsPoolResize = true;
      } else if (key === 'vMaxY') {
        if (!Object.prototype.hasOwnProperty.call(options, 'speed')) {
          this._opts.speed = clamp((parseFloat(val) || 4) / 4, 0.25, 3.5);
        }
      } else if (key === 'vMaxX') {
        if (!Object.prototype.hasOwnProperty.call(options, 'wind')) {
          this._opts.wind = clamp(((parseFloat(val) || 5) - 3) * 0.35, -3, 3);
        }
      } else if (key === 'frostVignette') {
        needsFrost = true;
      } else if (key === 'zIndex' && this._canvas) {
        this._canvas.style.zIndex = String(val);
      } else if (key === 'className' && this._canvas) {
        this._canvas.className = val || '';
      } else if (key === 'usePositionFixed' && this._canvas && this._isWindowTarget) {
        this._canvas.style.position = val ? 'fixed' : 'absolute';
        needsResize = true;
      } else if (key === 'maxDpr' || key === 'flakeBottom' || key === 'flakeLeftOffset' || key === 'flakeRightOffset') {
        needsResize = true;
      } else if (key === 'accumulateOn') {
        needsCapsRefresh = true;
      } else if (key === 'wind') {
        this._windTarget = parseFloat(val) || 0;
      } else if (key === 'respectReducedMotion' || key === 'simulateReducedMotion' || key === 'freezeOnBlur' || key === 'pauseOnHidden') {
        if (this._started) this._syncLoop();
      }
    }

    if (needsSprites) this._spriteDirty = true;
    if (needsFrost) this._frostDirty = true;

    if (this._started) {
      if (needsContrast) this._refreshContrast(true);
      if (needsResize) this._handleResize();
      if (needsSprites) this._rebuildSprites();
      if (needsPoolResize) this._ensureFlakeCount(this._computeDesiredFlakes());
      if (needsShapeReassign) {
        var sCount = Math.max(1, this._sprites.length);
        for (var si = 0; si < this._count; si++) {
          if (this._opts.shape === 'mixed' && sCount >= 7) {
            this._spriteIdx[si] = this._z[si] < 0.42
              ? Math.floor(Math.random() * 3)
              : 3 + Math.floor(Math.random() * (sCount - 3));
          } else {
            this._spriteIdx[si] = Math.floor(Math.random() * sCount);
          }
        }
      }
      if (needsCapsRefresh) this._refreshElementCaps(true);
      if (needsFrost && this._opts.frostVignette > 0) this._rebuildFrost();
    }

    return this;
  };

  SnowstormInstance.prototype.setPreset = function (presetName, extraOverrides) {
    if (!PRESETS[presetName]) return this;
    var merged = { preset: presetName };
    if (extraOverrides) {
      for (var k in extraOverrides) {
        if (Object.prototype.hasOwnProperty.call(extraOverrides, k)) {
          merged[k] = extraOverrides[k];
        }
      }
    }
    return this.configure(merged);
  };

  SnowstormInstance.prototype.setWind = function (windX) {
    this._opts.wind = parseFloat(windX) || 0;
    this._windTarget = this._opts.wind;
    return this;
  };

  SnowstormInstance.prototype.randomizeWind = function () {
    var max = Math.max(0.5, (this._opts.vMaxX || 5) * 0.45);
    var dir = Math.random() < 0.5 ? -1 : 1;
    this.setWind(dir * rand(0.2, max));
    return this;
  };

  // --- Lifecycle: start / stop / freeze / resume / toggleSnow / show / destroy ---

  SnowstormInstance.prototype.start = function (fromOnLoad) {
    if (this._destroyed) return this;
    if (this._started) {
      if (fromOnLoad) return this;
      this.show();
      this.resume();
      return this;
    }
    if (this._opts.excludeMobile && IS_MOBILE) {
      return this;
    }

    this._resolveContainer();
    if (!this._container) return this;

    this._createCanvas();
    this._handleResize();
    this._refreshContrast(true);
    this._rebuildSprites();
    if (this._opts.frostVignette > 0) {
      this._rebuildFrost();
    }

    this._windCurrent = this._opts.wind || 0;
    this._windTarget = this._windCurrent;
    this._ensureFlakeCount(this._computeDesiredFlakes(), true);
    this._refreshElementCaps(true);

    this._bindEvents();
    this._started = true;
    this.active = true;
    this.disabled = false;
    this._lastTime = performance.now();
    this._syncLoop();

    return this;
  };

  SnowstormInstance.prototype.freeze = function () {
    if (this.disabled) return false;
    this.disabled = true;
    this._stopLoop();
    return true;
  };

  SnowstormInstance.prototype.resume = function () {
    if (!this._started) {
      this.start();
      return true;
    }
    if (!this.disabled) return false;
    this.disabled = false;
    this._lastTime = performance.now();
    this._syncLoop();
    return true;
  };

  SnowstormInstance.prototype.show = function () {
    if (this._canvas) {
      this._canvas.style.display = 'block';
    }
    if (this._capsHost) {
      this._capsHost.style.display = 'block';
    }
    return this;
  };

  SnowstormInstance.prototype.stop = function () {
    this.active = false;
    this.freeze();
    if (this._canvas) {
      this._canvas.style.display = 'none';
    }
    if (this._capsHost) {
      this._capsHost.style.display = 'none';
    }
    return this;
  };

  SnowstormInstance.prototype.toggleSnow = function () {
    if (!this._started) {
      this.start();
      return;
    }
    this.active = !this.active;
    if (this.active) {
      this.show();
      this.resume();
    } else {
      this.stop();
    }
  };

  SnowstormInstance.prototype.clearDrifts = function () {
    if (this._driftHeights && this._driftHeights.length) {
      this._driftHeights.fill(0);
    }
    this._stats.driftAvgHeight = 0;
    for (var i = 0; i < this._elementCaps.length; i++) {
      this._elementCaps[i].heights.fill(0);
      this._elementCaps[i].maxAccum = 0;
      this._elementCaps[i].dirty = true;
    }
    if (this._started && this._elementCaps.length) {
      this._renderElementCaps(this._opts.opacity == null ? 1 : this._opts.opacity);
    }
    return this;
  };

  SnowstormInstance.prototype.shakeAll = function () {
    for (var i = 0; i < this._elementCaps.length; i++) {
      this._shakeCap(this._elementCaps[i], 0);
    }
    // Also puff up a little snow from bottom drift
    if (this._driftCols > 0) {
      for (var c = 0; c < this._driftCols; c += 6) {
        if (this._driftHeights[c] > 2) {
          this._spawnBurst(c * this._driftBinSize, this._height - this._driftHeights[c], 2, 1.1);
          this._driftHeights[c] *= 0.35;
        }
      }
    }
    return this;
  };

  SnowstormInstance.prototype.burst = function (x, y, count) {
    this._spawnBurst(x, y, count || 18, 1.3);
    return this;
  };

  SnowstormInstance.prototype.injectPointer = function (x, y, active) {
    if (!active) {
      this._mouseActive = false;
      this._windMouseBias = 0;
      return this;
    }
    this._applyLocalPointer(x, y);
    return this;
  };

  SnowstormInstance.prototype.getStats = function () {
    var rmActive = (this._prefersReducedMotion || Boolean(this._opts.simulateReducedMotion)) && this._opts.respectReducedMotion !== false;
    return {
      fps: this._stats.fps,
      frameTimeMs: Math.round(this._stats.frameTimeMs * 100) / 100,
      drawTimeMs: Math.round(this._stats.drawTimeMs * 100) / 100,
      activeFlakes: this._stats.activeFlakes,
      totalFlakes: this._count,
      domNodes: this._canvas && this._canvas.parentNode ? 1 : 0,
      dpr: this._dpr,
      windX: Math.round(this._windCurrent * 100) / 100,
      driftAvgHeight: Math.round(this._stats.driftAvgHeight * 10) / 10,
      cappedElements: this._elementCaps.length,
      isLightBg: this._isLightBg,
      reducedMotionActive: rmActive,
      renderer: 'canvas-2d'
    };
  };

  SnowstormInstance.prototype.destroy = function () {
    this._stopLoop();
    this._unbindEvents();
    if (this._canvas && this._canvas.parentNode) {
      this._canvas.parentNode.removeChild(this._canvas);
    }
    if (this._capsHost && this._capsHost.parentNode) {
      this._capsHost.parentNode.removeChild(this._capsHost);
    }
    this._canvas = null;
    this._ctx = null;
    this._capsHost = null;
    this._elementCaps = [];
    this._sprites = [];
    this._bokehSprites = [];
    this._frostCanvas = null;
    this._started = false;
    this.active = false;
    this.disabled = true;
    this._destroyed = true;
    return this;
  };

  // --- DOM Setup & Event Wiring ---

  SnowstormInstance.prototype._resolveContainer = function () {
    var target = this._opts.targetElement;
    if (typeof target === 'string') {
      target = document.getElementById(target) || document.querySelector(target);
      if (!target) {
        throw new Error('Snowstorm: Unable to find targetElement "' + this._opts.targetElement + '"');
      }
    }
    if (!target || target === document.body || target === document.documentElement) {
      this._container = document.body || document.documentElement;
      this._isWindowTarget = true;
    } else {
      this._container = target;
      this._isWindowTarget = false;
      try {
        var pos = window.getComputedStyle(target).position;
        if (pos === 'static') {
          target.style.position = 'relative';
        }
      } catch (e) {}
    }
  };

  SnowstormInstance.prototype._createCanvas = function () {
    var canvas = document.createElement('canvas');
    canvas.setAttribute('data-snowstorm', VERSION);
    if (this._opts.accessibility) {
      canvas.setAttribute('aria-hidden', 'true');
      canvas.setAttribute('role', 'presentation');
    }
    if (this._opts.className) {
      canvas.className = this._opts.className;
    }

    var s = canvas.style;
    s.pointerEvents = 'none';
    s.display = 'block';
    s.left = (this._opts.flakeLeftOffset || 0) + 'px';
    s.top = '0px';
    s.margin = '0';
    s.padding = '0';
    s.border = '0';
    s.background = 'transparent';
    s.zIndex = String(this._opts.zIndex);

    if (this._isWindowTarget && this._opts.usePositionFixed) {
      s.position = 'fixed';
    } else {
      s.position = 'absolute';
    }

    this._container.appendChild(canvas);
    this._canvas = canvas;
    this._ctx = canvas.getContext('2d', { alpha: true });
    this._stats.domNodes = 1;
  };

  SnowstormInstance.prototype._bindEvents = function () {
    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('scroll', this._onScroll, { passive: true });
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    document.addEventListener('pointerleave', this._onPointerLeave, { passive: true });
    window.addEventListener('click', this._onClick, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('blur', this._onBlur);
    window.addEventListener('focus', this._onFocus);

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', this._onGyro, { passive: true });
    }
    if (this._reducedMotionMql) {
      if (this._reducedMotionMql.addEventListener) {
        this._reducedMotionMql.addEventListener('change', this._onReducedMotionChange);
      } else if (this._reducedMotionMql.addListener) {
        this._reducedMotionMql.addListener(this._onReducedMotionChange);
      }
    }

    if (!this._isWindowTarget && typeof ResizeObserver !== 'undefined') {
      var self = this;
      this._resizeObserver = new ResizeObserver(function () {
        self._handleResize();
      });
      this._resizeObserver.observe(this._container);
    }

    if (!this._isWindowTarget && typeof IntersectionObserver !== 'undefined') {
      var self2 = this;
      this._intersectionObserver = new IntersectionObserver(function (entries) {
        if (entries && entries[0]) {
          self2._hiddenByViewport = !entries[0].isIntersecting;
          self2._syncLoop();
        }
      }, { threshold: 0.01 });
      this._intersectionObserver.observe(this._container);
    }
  };

  SnowstormInstance.prototype._unbindEvents = function () {
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('scroll', this._onScroll);
    window.removeEventListener('pointermove', this._onPointerMove);
    document.removeEventListener('pointerleave', this._onPointerLeave);
    window.removeEventListener('click', this._onClick);
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('blur', this._onBlur);
    window.removeEventListener('focus', this._onFocus);
    window.removeEventListener('deviceorientation', this._onGyro);

    if (this._reducedMotionMql) {
      if (this._reducedMotionMql.removeEventListener) {
        this._reducedMotionMql.removeEventListener('change', this._onReducedMotionChange);
      } else if (this._reducedMotionMql.removeListener) {
        this._reducedMotionMql.removeListener(this._onReducedMotionChange);
      }
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._intersectionObserver) {
      this._intersectionObserver.disconnect();
      this._intersectionObserver = null;
    }
  };

  SnowstormInstance.prototype._handleVisibility = function () {
    this._hiddenByTab = this._opts.pauseOnHidden && document.visibilityState === 'hidden';
    this._syncLoop();
  };

  SnowstormInstance.prototype._shouldRun = function () {
    if (!this._started || this.disabled || !this.active || this._destroyed) return false;
    if (this._hiddenByTab || this._hiddenByViewport || this._hiddenByBlur) return false;
    var rm = this._prefersReducedMotion || Boolean(this._opts.simulateReducedMotion);
    if (rm && this._opts.respectReducedMotion === 'pause') return false;
    return true;
  };

  SnowstormInstance.prototype._syncLoop = function () {
    if (this._shouldRun()) {
      if (!this._rafId) {
        this._lastTime = performance.now();
        this._rafId = window.requestAnimationFrame(this._tick);
      }
    } else {
      this._stopLoop();
    }
  };

  SnowstormInstance.prototype._stopLoop = function () {
    if (this._rafId) {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  };

  SnowstormInstance.prototype._handleResize = function () {
    if (!this._canvas) return;
    var leftOff = this._opts.flakeLeftOffset || 0;
    var rightOff = this._opts.flakeRightOffset || 0;
    var w, h;

    if (this._isWindowTarget) {
      w = Math.max(1, (window.innerWidth || document.documentElement.clientWidth || 320) - leftOff - rightOff);
      if (this._opts.usePositionFixed) {
        h = Math.max(1, this._opts.flakeBottom || window.innerHeight || document.documentElement.clientHeight || 320);
      } else {
        h = Math.max(1, this._opts.flakeBottom || Math.max(document.body.scrollHeight, window.innerHeight));
      }
    } else {
      w = Math.max(1, this._container.clientWidth - leftOff - rightOff);
      h = Math.max(1, this._opts.flakeBottom || this._container.clientHeight);
    }

    var dpr = Math.min(window.devicePixelRatio || 1, this._opts.maxDpr || 2);
    var oldCols = this._driftCols;
    var oldHeights = this._driftHeights;

    this._width = w;
    this._height = h;
    this._dpr = dpr;

    this._canvas.style.left = leftOff + 'px';
    this._canvas.style.width = w + 'px';
    this._canvas.style.height = h + 'px';
    this._canvas.width = Math.round(w * dpr);
    this._canvas.height = Math.round(h * dpr);

    // Resize 1D bottom drift heightmap while preserving existing snow profile
    var newCols = Math.ceil(w / this._driftBinSize) + 2;
    if (newCols !== oldCols) {
      var nextHeights = new Float32Array(newCols);
      if (oldCols > 1 && oldHeights.length) {
        for (var i = 0; i < newCols; i++) {
          var srcIdx = Math.min(oldCols - 1, Math.floor((i / newCols) * oldCols));
          nextHeights[i] = oldHeights[srcIdx];
        }
      }
      this._driftCols = newCols;
      this._driftHeights = nextHeights;
    }

    this._frostDirty = true;
    if (this._started && this._opts.frostVignette > 0) {
      this._rebuildFrost();
    }
    if (this._opts.adaptiveDensity && this._started) {
      this._ensureFlakeCount(this._computeDesiredFlakes());
    }
    this._refreshElementCaps(false);
  };

  SnowstormInstance.prototype._handleScroll = function () {
    var sy = window.scrollY || document.documentElement.scrollTop || 0;
    var dy = sy - this._lastScrollY;
    this._lastScrollY = sy;

    if (this._isWindowTarget && this._opts.usePositionFixed && this._opts.scrollParallax > 0 && dy !== 0 && Math.abs(dy) < 500) {
      var pFactor = this._opts.scrollParallax;
      var h = this._height || 1;
      // Wrap strictly inside visible sky above the snowdrift floor so scrolled flakes NEVER vanish or hit floor prematurely!
      var driftPad = this._opts.drifts ? Math.min(h * 0.25, (this._opts.driftMaxHeight || 44) + 12) : 12;
      var minY = -12;
      var maxY = Math.max(80, h - driftPad);
      var span = maxY - minY;
      for (var i = 0; i < this._count; i++) {
        var depthScale = 0.12 + this._z[i] * 0.88;
        var ny = this._y[i] - dy * pFactor * depthScale;
        if (ny < minY) {
          ny = maxY - ((minY - ny) % span);
        } else if (ny > maxY) {
          ny = minY + ((ny - maxY) % span);
        }
        this._y[i] = ny;
      }
      // Gentle subtle breeze impulse (capped low so it never catapults flakes offscreen)
      this._scrollImpulse = clamp(this._scrollImpulse - dy * 0.18 * pFactor, -36, 36);
    }

    if (this._elementCaps.length) {
      this._updateCapRects();
    }
  };

  SnowstormInstance.prototype._toLocalPoint = function (clientX, clientY) {
    if (this._isWindowTarget && this._opts.usePositionFixed) {
      return { x: clientX - (this._opts.flakeLeftOffset || 0), y: clientY };
    }
    var rect = this._canvas ? this._canvas.getBoundingClientRect() : { left: 0, top: 0 };
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  SnowstormInstance.prototype._handlePointerMove = function (e) {
    var pt = this._toLocalPoint(e.clientX, e.clientY);
    this._applyLocalPointer(pt.x, pt.y);
  };

  SnowstormInstance.prototype._applyLocalPointer = function (nx, ny) {
    if (this._mouseActive) {
      var dx = nx - this._mouseX;
      var dy = ny - this._mouseY;
      this._mouseVx = lerp(this._mouseVx, clamp(dx * 16, -900, 900), 0.45);
      this._mouseVy = lerp(this._mouseVy, clamp(dy * 16, -900, 900), 0.45);
    }
    this._prevMouseX = this._mouseX;
    this._prevMouseY = this._mouseY;
    this._mouseX = nx;
    this._mouseY = ny;
    this._mouseActive = nx >= -40 && nx <= this._width + 40 && ny >= -40 && ny <= this._height + 40;

    // Global mouse-to-wind steering when mouseInteraction === 'wind'
    if (this._opts.mouseInteraction === 'wind' && this._width > 0) {
      var norm = (nx / this._width) * 2 - 1; // -1..+1
      this._windMouseBias = norm * 2.6 * (this._opts.mouseStrength || 1);
    } else {
      this._windMouseBias = 0;
    }

    // Carve through bottom snowdrift with cursor!
    if (this._opts.drifts && this._opts.driftWipe && this._driftCols > 0) {
      var maxH = this._opts.driftMaxHeight || 44;
      if (ny > this._height - maxH - 28 && ny <= this._height + 16) {
        var speed = Math.hypot(this._mouseVx, this._mouseVy);
        if (speed > 40) {
          this._carveDrift(nx, ny, this._mouseVx);
        }
      }
    }

    // Shake snow off DOM elements if brushing swiftly across their top edge
    if (this._opts.shakeOnInteract && this._elementCaps.length) {
      var moveSpeed = Math.hypot(this._mouseVx, this._mouseVy);
      if (moveSpeed > 260) {
        for (var i = 0; i < this._elementCaps.length; i++) {
          var cap = this._elementCaps[i];
          if (!cap.visible) continue;
          if (nx >= cap.left && nx <= cap.right && ny >= cap.top - 22 && ny <= cap.top + 18) {
            this._shakeCap(cap, clamp(this._mouseVx * 0.25, -120, 120), nx);
          }
        }
      }
    }
  };

  SnowstormInstance.prototype._handleClick = function (e) {
    var pt = this._toLocalPoint(e.clientX, e.clientY);
    if (pt.x < 0 || pt.x > this._width || pt.y < 0 || pt.y > this._height) return;

    // Clicking on a snow-capped element shakes its entire cap loose!
    if (this._opts.shakeOnInteract && this._elementCaps.length) {
      for (var i = 0; i < this._elementCaps.length; i++) {
        var cap = this._elementCaps[i];
        if (!cap.visible) continue;
        if (pt.x >= cap.left && pt.x <= cap.right && pt.y >= cap.top - 16 && pt.y <= cap.bottom) {
          this._shakeCap(cap, 0);
        }
      }
    }

    // Tactile snow burst on click
    if (this._opts.clickBurst) {
      this._spawnBurst(pt.x, pt.y, 16, 1.0);
      // Push nearby active flakes gently outward
      var rad = 110;
      var rad2 = rad * rad;
      for (var j = 0; j < this._count; j++) {
        var dx = this._x[j] - pt.x;
        var dy = this._y[j] - pt.y;
        var d2 = dx * dx + dy * dy;
        if (d2 > 1 && d2 < rad2) {
          var d = Math.sqrt(d2);
          var f = (1 - d / rad) * 240;
          this._pushVx[j] += (dx / d) * f;
          this._pushVy[j] += (dy / d) * f - 45;
        }
      }
    }
  };

  // --- Contrast & Sprite Atlas ---

  SnowstormInstance.prototype._refreshContrast = function (force) {
    var mode = this._opts.contrastMode || 'auto';
    var nextLight = false;
    if (mode === 'light') {
      nextLight = true;
    } else if (mode === 'dark' || mode === 'none') {
      nextLight = false;
    } else {
      nextLight = detectBackgroundIsLight(this._container);
    }

    if (force || nextLight !== this._isLightBg) {
      this._isLightBg = nextLight;
      this._stats.isLightBg = nextLight;
      this._spriteDirty = true;
      this._frostDirty = true;
      for (var i = 0; i < this._elementCaps.length; i++) {
        this._elementCaps[i].dirty = true;
      }
    }
  };

  SnowstormInstance.prototype._rebuildSprites = function () {
    var shape = this._opts.shape || 'mixed';
    var rawColor = this._opts.color || this._opts.snowColor || '#ffffff';
    var palette = Array.isArray(rawColor) ? rawColor : [rawColor];
    var isLight = this._isLightBg;
    var contrastMode = this._opts.contrastMode || 'auto';
    var tile = 64;

    this._sprites = [];
    this._bokehSprites = [];

    // Bokeh sprites (foreground depth-of-field soft discs)
    for (var bi = 0; bi < 2; bi++) {
      var bc = createCanvas(tile, tile);
      var bctx = bc.getContext('2d');
      var bCol = palette[bi % palette.length];
      if (shape === 'sakura') {
        drawSakuraSprite(bctx, tile, bCol, bi, isLight, contrastMode);
      } else {
        drawSoftSprite(bctx, tile, bCol, 2 + bi, isLight, contrastMode);
      }
      this._bokehSprites.push(bc);
    }

    if (shape === 'soft') {
      for (var si = 0; si < 4; si++) {
        var sc = createCanvas(tile, tile);
        drawSoftSprite(sc.getContext('2d'), tile, palette[si % palette.length], si % 2, isLight, contrastMode);
        this._sprites.push(sc);
      }
    } else if (shape === 'crystal') {
      for (var ci = 0; ci < 4; ci++) {
        var cc = createCanvas(tile, tile);
        drawCrystalSprite(cc.getContext('2d'), tile, palette[ci % palette.length], ci, isLight, contrastMode);
        this._sprites.push(cc);
      }
    } else if (shape === 'pixel') {
      for (var pi = 0; pi < 3; pi++) {
        var pc = createCanvas(tile, tile);
        drawPixelSprite(pc.getContext('2d'), tile, palette[pi % palette.length], pi, isLight, contrastMode);
        this._sprites.push(pc);
      }
    } else if (shape === 'sakura') {
      for (var ki = 0; ki < 4; ki++) {
        var kc = createCanvas(tile, tile);
        drawSakuraSprite(kc.getContext('2d'), tile, palette[ki % palette.length], ki, isLight, contrastMode);
        this._sprites.push(kc);
      }
    } else if (shape === 'character') {
      var rawChars = decodeEntity(this._opts.snowCharacter || '&bull;');
      var chars = rawChars.indexOf(',') !== -1
        ? rawChars.split(',').map(function (x) { return x.trim(); }).filter(Boolean)
        : [rawChars];
      if (!chars.length) chars = ['\u2022'];
      for (var hi = 0; hi < chars.length; hi++) {
        var hc = createCanvas(tile, tile);
        drawCharacterSprite(hc.getContext('2d'), tile, palette[hi % palette.length], chars[hi], isLight, contrastMode);
        this._sprites.push(hc);
      }
    } else {
      // 'mixed': 3 soft snow puffs + 4 intricate crystals for rich natural depth!
      for (var m0 = 0; m0 < 3; m0++) {
        var mc0 = createCanvas(tile, tile);
        drawSoftSprite(mc0.getContext('2d'), tile, palette[m0 % palette.length], m0 % 2, isLight, contrastMode);
        this._sprites.push(mc0);
      }
      for (var m1 = 0; m1 < 4; m1++) {
        var mc1 = createCanvas(tile, tile);
        drawCrystalSprite(mc1.getContext('2d'), tile, palette[m1 % palette.length], m1, isLight, contrastMode);
        this._sprites.push(mc1);
      }
    }

    this._spriteDirty = false;
  };

  SnowstormInstance.prototype._rebuildFrost = function () {
    if (this._width > 0 && this._height > 0) {
      this._frostCanvas = buildFrostLayer(this._width, this._height, this._isLightBg, this._frostSeed);
    }
    this._frostDirty = false;
  };

  // --- Particle Pool Management (Zero-GC SoA) ---

  SnowstormInstance.prototype._computeDesiredFlakes = function () {
    var base = Math.max(1, parseInt(this._opts.flakes, 10) || 180);
    if (this._opts.adaptiveDensity && this._width > 0 && this._height > 0) {
      var areaRatio = (this._width * this._height) / (1440 * 900);
      base = Math.round(base * clamp(areaRatio, 0.35, 1.5));
    }
    if (IS_MOBILE && this._opts.adaptiveDensity) {
      base = Math.min(base, 140);
    }
    return clamp(base, 1, 3000);
  };

  SnowstormInstance.prototype._allocatePool = function (cap) {
    var oldCap = this._capacity;
    var alloc = function (Arr, prev) {
      var next = new Arr(cap);
      if (prev) next.set(prev.subarray(0, Math.min(oldCap, cap)));
      return next;
    };
    this._x = alloc(Float32Array, this._x);
    this._y = alloc(Float32Array, this._y);
    this._z = alloc(Float32Array, this._z);
    this._vx = alloc(Float32Array, this._vx);
    this._vy = alloc(Float32Array, this._vy);
    this._size = alloc(Float32Array, this._size);
    this._phase = alloc(Float32Array, this._phase);
    this._swayFreq = alloc(Float32Array, this._swayFreq);
    this._swayAmp = alloc(Float32Array, this._swayAmp);
    this._rot = alloc(Float32Array, this._rot);
    this._rotSpeed = alloc(Float32Array, this._rotSpeed);
    this._tumblePhase = alloc(Float32Array, this._tumblePhase);
    this._tumbleSpeed = alloc(Float32Array, this._tumbleSpeed);
    this._alpha = alloc(Float32Array, this._alpha);
    this._glintPhase = alloc(Float32Array, this._glintPhase);
    this._glintSpeed = alloc(Float32Array, this._glintSpeed);
    this._spriteIdx = alloc(Uint8Array, this._spriteIdx);
    this._isBokeh = alloc(Uint8Array, this._isBokeh);
    this._melting = alloc(Uint8Array, this._melting);
    this._meltProg = alloc(Float32Array, this._meltProg);
    this._pushVx = alloc(Float32Array, this._pushVx);
    this._pushVy = alloc(Float32Array, this._pushVy);
    this._capacity = cap;
  };

  SnowstormInstance.prototype._initFlake = function (i, scatterFullScreen) {
    var w = this._width || 800;
    var h = this._height || 600;
    var depthOn = this._opts.depth !== false;
    // Skew depth slightly toward far/mid layers so foreground bokeh feels special
    var z = depthOn ? Math.pow(Math.random(), 1.35) : 0.55;
    z = clamp(z, 0.08, 1.0);

    var isBokeh = (this._opts.bokeh && depthOn && z > 0.86) ? 1 : 0;
    var minS = this._opts.minSize || 1.6;
    var maxS = this._opts.maxSize || 9.0;
    var size = lerp(minS, maxS, z) * rand(0.85, 1.15);
    if (isBokeh) {
      size *= rand(1.45, 2.35);
    }

    this._x[i] = rand(-20, w + 20);
    this._y[i] = scatterFullScreen ? rand(-20, h) : rand(-h * 0.25 - size * 2, -size - 4);
    this._z[i] = z;
    this._size[i] = size;
    this._isBokeh[i] = isBokeh;

    // Perspective fall velocity (px/sec)
    this._vy[i] = lerp(24, 96, z) * rand(0.82, 1.22);
    this._vx[i] = rand(-10, 10);
    this._phase[i] = rand(0, TWO_PI);
    this._swayFreq[i] = rand(0.55, 1.75);
    this._swayAmp[i] = lerp(8, 34, 1 - z * 0.45) * rand(0.6, 1.35);

    this._rot[i] = rand(0, TWO_PI);
    this._rotSpeed[i] = rand(-1.35, 1.35);
    this._tumblePhase[i] = rand(0, TWO_PI);
    this._tumbleSpeed[i] = rand(0.7, 2.2);

    // Atmospheric opacity: far flakes subtle, mid flakes crisp, foreground bokeh airy
    this._alpha[i] = isBokeh ? rand(0.28, 0.52) : lerp(0.32, 0.96, z);
    this._glintPhase[i] = rand(0, TWO_PI);
    this._glintSpeed[i] = rand(1.8, 5.2);

    var spriteCount = Math.max(1, this._sprites.length);
    if (this._opts.shape === 'mixed' && spriteCount >= 7) {
      // Far flakes are soft puffs (0..2); closer flakes reveal detailed crystals (3..6)
      this._spriteIdx[i] = z < 0.42
        ? Math.floor(Math.random() * 3)
        : 3 + Math.floor(Math.random() * (spriteCount - 3));
    } else {
      this._spriteIdx[i] = Math.floor(Math.random() * spriteCount);
    }

    this._melting[i] = 0;
    this._meltProg[i] = 0;
    this._pushVx[i] = 0;
    this._pushVy[i] = 0;
  };

  SnowstormInstance.prototype._ensureFlakeCount = function (target, scatterAll) {
    if (target > this._capacity) {
      this._allocatePool(Math.max(target, Math.ceil(this._capacity * 1.5), 128));
    }
    var prev = this._count;
    this._count = target;
    if (scatterAll) {
      for (var i = 0; i < target; i++) {
        this._initFlake(i, true);
      }
    } else if (target > prev) {
      for (var j = prev; j < target; j++) {
        this._initFlake(j, true);
      }
    } else {
      // Rescale existing flake sizes smoothly if minSize/maxSize changed
      var minS = this._opts.minSize || 1.6;
      var maxS = this._opts.maxSize || 9.0;
      for (var k = 0; k < target; k++) {
        var z = this._z[k];
        var isBokeh = (this._opts.bokeh && this._opts.depth !== false && z > 0.86) ? 1 : 0;
        this._isBokeh[k] = isBokeh;
        var s = lerp(minS, maxS, z);
        if (isBokeh) s *= 1.85;
        this._size[k] = s;
      }
    }
    this._legacyFlakesProxy.length = target;
  };

  // --- Burst Particles ---

  SnowstormInstance.prototype._spawnBurst = function (x, y, count, power, vxBias) {
    var bias = vxBias || 0;
    for (var i = 0; i < count; i++) {
      var idx = this._burstHead;
      this._burstHead = (this._burstHead + 1) % this._burstCap;
      var angle = rand(-Math.PI, 0) + rand(-0.4, 0.4);
      var spd = rand(45, 190) * (power || 1);
      this._bx[idx] = x + rand(-8, 8);
      this._by[idx] = y + rand(-4, 4);
      this._bvx[idx] = Math.cos(angle) * spd + bias;
      this._bvy[idx] = Math.sin(angle) * spd - rand(15, 55);
      this._bsize[idx] = rand(2.0, 5.2);
      var life = rand(0.45, 1.25);
      this._blife[idx] = life;
      this._bmaxLife[idx] = life;
    }
  };

  // --- Bottom Drift Physics (solid settled snow, zero jelly wobble) ---

  function relaxLocalSlope(arr, fromIdx, toIdx, maxSlope) {
    var lo = Math.max(0, fromIdx);
    var hi = Math.min(arr.length - 1, toIdx);
    if (hi - lo < 2) return;
    // Two symmetric local passes keep slopes calm at impact time without continuous sloshing
    for (var pass = 0; pass < 2; pass++) {
      for (var i = lo; i < hi; i++) {
        var d = arr[i] - arr[i + 1];
        if (d > maxSlope) {
          var mv = (d - maxSlope) * 0.4;
          arr[i] -= mv;
          arr[i + 1] += mv;
        }
      }
      for (var j = hi; j > lo; j--) {
        var d2 = arr[j] - arr[j - 1];
        if (d2 > maxSlope) {
          var mv2 = (d2 - maxSlope) * 0.4;
          arr[j] -= mv2;
          arr[j - 1] += mv2;
        }
      }
    }
  }

  SnowstormInstance.prototype._addDrift = function (x, flakeSize) {
    if (!this._driftCols) return;
    var maxH = this._opts.driftMaxHeight || 44;
    if (maxH <= 0) return;

    var center = Math.floor(x / this._driftBinSize);
    var radius = 8; // ~32px wide smooth cosine bell per flake
    var peakAdd = clamp(flakeSize * 0.11, 0.16, 0.48);

    for (var k = -radius; k <= radius; k++) {
      var col = center + k;
      if (col < 0 || col >= this._driftCols) continue;
      var w = 0.5 * (1 + Math.cos(Math.PI * k / (radius + 1)));
      var cur = this._driftHeights[col];
      var headroom = Math.max(0, 1 - cur / maxH);
      this._driftHeights[col] = Math.min(maxH, cur + peakAdd * w * (0.2 + 0.8 * headroom));
    }
    relaxLocalSlope(this._driftHeights, center - radius - 2, center + radius + 2, 0.34);
  };

  SnowstormInstance.prototype._carveDrift = function (x, y, vx) {
    var center = Math.floor(x / this._driftBinSize);
    var radiusBins = 9;
    var carved = 0;
    for (var k = -radiusBins; k <= radiusBins; k++) {
      var col = center + k;
      if (col < 0 || col >= this._driftCols) continue;
      var t = 1 - Math.abs(k) / (radiusBins + 1);
      var remove = t * t * 6.5;
      var before = this._driftHeights[col];
      if (before > 0.3) {
        this._driftHeights[col] = Math.max(0, before - remove);
        carved += before - this._driftHeights[col];
      }
    }
    if (carved > 1.0) {
      relaxLocalSlope(this._driftHeights, center - radiusBins - 3, center + radiusBins + 3, 0.45);
      this._spawnBurst(x, Math.min(y, this._height - 4), Math.min(6, Math.ceil(carved * 0.5)), 0.75, clamp(vx * 0.3, -150, 150));
    }
  };

  SnowstormInstance.prototype._stepDrifts = function (dt) {
    var cols = this._driftCols;
    var h = this._driftHeights;
    if (!cols) return;

    // Settled snow stays solid (only calm dt-scaled melt, zero frame-loop sloshing)
    var meltRate = this._opts.driftMeltRate || 0;
    var sum = 0;
    for (var j = 0; j < cols; j++) {
      if (h[j] > 0) {
        if (meltRate > 0) {
          h[j] = Math.max(0, h[j] - (h[j] * 0.01 + 0.005) * meltRate * dt);
        }
        sum += h[j];
      }
    }
    this._stats.driftAvgHeight = sum / cols;
  };

  // --- DOM Element Accumulation Caps (scroll-locked per-element micro-canvases: zero lag/jelly!) ---

  function isFixedPositioned(el) {
    if (!window.getComputedStyle) return false;
    var node = el;
    while (node && node.nodeType === 1 && node !== document.body && node !== document.documentElement) {
      try {
        if (window.getComputedStyle(node).position === 'fixed') return true;
      } catch (e) {
        break;
      }
      node = node.parentElement;
    }
    return false;
  }

  SnowstormInstance.prototype._ensureCapsHost = function () {
    if (this._capsHost && this._capsHost.parentNode) return this._capsHost;
    var host = document.createElement('div');
    host.setAttribute('data-snowstorm-caps', '1');
    if (this._opts.accessibility) {
      host.setAttribute('aria-hidden', 'true');
      host.setAttribute('role', 'presentation');
    }
    var s = host.style;
    s.position = 'absolute';
    s.left = '0px';
    s.top = '0px';
    s.width = '0px';
    s.height = '0px';
    s.overflow = 'visible';
    s.pointerEvents = 'none';
    s.zIndex = '15';
    s.display = (this._started && !this.active) ? 'none' : 'block';
    this._container.appendChild(host);
    this._capsHost = host;
    return host;
  };

  SnowstormInstance.prototype._clearCapsDom = function () {
    for (var i = 0; i < this._elementCaps.length; i++) {
      var c = this._elementCaps[i].canvas;
      if (c && c.parentNode) c.parentNode.removeChild(c);
    }
    this._elementCaps = [];
    if (this._capsHost && this._capsHost.parentNode) {
      this._capsHost.parentNode.removeChild(this._capsHost);
    }
    this._capsHost = null;
  };

  SnowstormInstance.prototype._refreshElementCaps = function (reset) {
    var sel = this._opts.accumulateOn;
    if (!sel) {
      this._clearCapsDom();
      return;
    }

    var els = [];
    if (typeof sel === 'string') {
      try {
        var scope = this._isWindowTarget ? document : this._container;
        els = Array.prototype.slice.call(scope.querySelectorAll(sel));
      } catch (e) {
        els = [];
      }
    } else if (sel.nodeType === 1) {
      els = [sel];
    } else if (sel.length) {
      els = Array.prototype.slice.call(sel);
    }

    if (!els.length) {
      this._clearCapsDom();
      return;
    }

    var host = this._ensureCapsHost();
    var keepSet = [];
    var nextCaps = [];
    var binSize = 5;
    var maxH = this._opts.elementCapMaxHeight || 14;
    var capPadTop = maxH + 4;
    var capCanvasH = capPadTop + 5;

    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el || el === this._canvas || el === host) continue;
      var existing = !reset && this._capMap ? this._capMap.get(el) : null;
      var rect = el.getBoundingClientRect();
      var bins = Math.max(6, Math.ceil(rect.width / binSize) + 1);
      var br = 6;
      var elZ = '';
      if (window.getComputedStyle) {
        try {
          var cs = window.getComputedStyle(el);
          br = clamp(parseFloat(cs.borderTopLeftRadius) || 0, 2, Math.min(24, Math.max(4, rect.width * 0.2)));
          var zn = parseInt(cs.zIndex, 10);
          if (!isNaN(zn) && zn >= 15) elZ = String(zn + 1);
        } catch (e) {}
      }
      var fixed = isFixedPositioned(el);

      if (existing && existing.bins === bins && existing.canvas && existing.canvas.parentNode === host) {
        existing.radius = br;
        existing.isFixed = fixed;
        existing.capPadTop = capPadTop;
        existing.capCanvasH = capCanvasH;
        existing.canvas.style.position = fixed ? 'fixed' : 'absolute';
        if (elZ) existing.canvas.style.zIndex = elZ;
        keepSet.push(existing.canvas);
        nextCaps.push(existing);
      } else {
        if (existing && existing.canvas && existing.canvas.parentNode) {
          existing.canvas.parentNode.removeChild(existing.canvas);
        }
        var capCanvas = document.createElement('canvas');
        var st = capCanvas.style;
        st.position = fixed ? 'fixed' : 'absolute';
        st.left = '0px';
        st.top = '0px';
        st.pointerEvents = 'none';
        st.display = 'none';
        st.margin = '0';
        st.padding = '0';
        st.border = '0';
        st.background = 'transparent';
        if (elZ) st.zIndex = elZ;
        host.appendChild(capCanvas);

        var cap = {
          el: el,
          canvas: capCanvas,
          ctx: capCanvas.getContext('2d', { alpha: true }),
          isFixed: fixed,
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          width: 0,
          radius: br,
          visible: false,
          binSize: binSize,
          bins: bins,
          heights: new Float32Array(bins),
          maxAccum: 0,
          capPadTop: capPadTop,
          capCanvasH: capCanvasH,
          canvasCssW: 0,
          canvasDpr: 0,
          cssLeft: -99999,
          cssTop: -99999,
          dirty: true,
          hasInk: false
        };
        if (existing && existing.heights.length) {
          var maxA = 0;
          for (var b = 0; b < bins; b++) {
            var src = Math.min(existing.bins - 1, Math.floor((b / bins) * existing.bins));
            cap.heights[b] = existing.heights[src];
            if (cap.heights[b] > maxA) maxA = cap.heights[b];
          }
          cap.maxAccum = maxA;
        }
        if (this._capMap) this._capMap.set(el, cap);
        keepSet.push(capCanvas);
        nextCaps.push(cap);
      }
    }

    // Remove any orphaned cap canvases
    for (var j = 0; j < this._elementCaps.length; j++) {
      var oldC = this._elementCaps[j].canvas;
      if (oldC && oldC.parentNode && keepSet.indexOf(oldC) === -1) {
        oldC.parentNode.removeChild(oldC);
      }
    }

    this._elementCaps = nextCaps;
    this._updateCapRects();
  };

  SnowstormInstance.prototype._updateCapRects = function () {
    if (!this._elementCaps.length) return;
    var canvasRect = (!this._isWindowTarget || !this._opts.usePositionFixed) && this._canvas
      ? this._canvas.getBoundingClientRect()
      : { left: this._opts.flakeLeftOffset || 0, top: 0 };
    var mountRect = this._capsHost ? this._capsHost.getBoundingClientRect() : { left: 0, top: 0 };
    var dpr = this._dpr || 1;

    for (var i = 0; i < this._elementCaps.length; i++) {
      var cap = this._elementCaps[i];
      var r = cap.el.getBoundingClientRect();
      if (r.width < 20 || r.height < 12) {
        cap.visible = false;
        if (cap.canvas && cap.canvas.style.display !== 'none') {
          cap.canvas.style.display = 'none';
        }
        continue;
      }

      // Viewport coordinates (for falling-flake landing & pointer shake-off collision)
      cap.left = r.left - canvasRect.left;
      cap.right = r.right - canvasRect.left;
      cap.top = r.top - canvasRect.top;
      cap.bottom = r.bottom - canvasRect.top;
      cap.width = r.width;
      cap.visible = cap.right > 0 && cap.left < this._width && cap.top > -30 && cap.top < this._height + 30;

      // Document-space coordinates relative to _capsHost: INVARIANT during scroll!
      // Browser GPU compositor scrolls cap.canvas + cap.el together with 0.00px lag!
      var posLeft = cap.isFixed ? r.left : (r.left - mountRect.left);
      var posTop = (cap.isFixed ? r.top : (r.top - mountRect.top)) - cap.capPadTop;

      if (cap.canvas) {
        if (cap.canvas.style.display !== 'block') {
          cap.canvas.style.display = 'block';
        }
        if (Math.abs(posLeft - cap.cssLeft) > 0.4) {
          cap.cssLeft = posLeft;
          cap.canvas.style.left = Math.round(posLeft) + 'px';
        }
        if (Math.abs(posTop - cap.cssTop) > 0.4) {
          cap.cssTop = posTop;
          cap.canvas.style.top = Math.round(posTop) + 'px';
        }

        var cssW = Math.ceil(r.width);
        if (Math.abs(cssW - cap.canvasCssW) > 1 || cap.canvasDpr !== dpr) {
          cap.canvasCssW = cssW;
          cap.canvasDpr = dpr;
          cap.canvas.style.width = cssW + 'px';
          cap.canvas.style.height = cap.capCanvasH + 'px';
          cap.canvas.width = Math.max(1, Math.round(cssW * dpr));
          cap.canvas.height = Math.max(1, Math.round(cap.capCanvasH * dpr));
          cap.dirty = true;
        }
      }
    }
  };

  SnowstormInstance.prototype._addElementCap = function (cap, x, flakeSize) {
    var maxH = this._opts.elementCapMaxHeight || 14;
    if (maxH <= 0 || cap.width <= 0) return;

    var localX = x - cap.left;
    var pad = Math.max(4, cap.radius * 0.65);
    if (localX < pad || localX > cap.width - pad) return;

    var col = Math.floor(localX / cap.binSize);
    // Gentle per-flake dusting (~0.14-0.32px) over a wide smooth cosine bell -> never creates sudden lumps!
    var radius = 6;
    var peakAdd = clamp(flakeSize * 0.068, 0.14, 0.32);

    for (var k = -radius; k <= radius; k++) {
      var b = col + k;
      if (b <= 0 || b >= cap.bins - 1) continue;
      var w = 0.5 * (1 + Math.cos(Math.PI * k / (radius + 1)));
      var bx = b * cap.binSize;
      if (bx < pad || bx > cap.width - pad) continue;
      var edgeDist = Math.min(bx - pad, (cap.width - pad) - bx);
      var edgeTaper = clamp(edgeDist / 18, 0, 1);
      edgeTaper = edgeTaper * edgeTaper * (3 - 2 * edgeTaper);
      var localCap = maxH * edgeTaper;
      var cur = cap.heights[b];
      var room = Math.max(0, 1 - cur / Math.max(0.5, localCap));
      var nextVal = Math.min(localCap, cur + peakAdd * w * (0.25 + 0.75 * room));
      cap.heights[b] = nextVal;
      if (nextVal > cap.maxAccum) cap.maxAccum = nextVal;
    }

    relaxLocalSlope(cap.heights, Math.max(1, col - radius - 2), Math.min(cap.bins - 2, col + radius + 2), 0.24);
    cap.dirty = true;
  };

  SnowstormInstance.prototype._shakeCap = function (cap, vxBias, focusX) {
    var released = 0;
    for (var b = 0; b < cap.bins; b++) {
      var bx = cap.left + b * cap.binSize;
      if (focusX !== undefined && Math.abs(bx - focusX) > 68) continue;
      if (cap.heights[b] > 0.2) {
        if (b % 3 === 0) {
          this._spawnBurst(bx, cap.top - cap.heights[b] * 0.5, 2, 0.65, vxBias || rand(-40, 40));
        }
        released += cap.heights[b];
      }
      cap.heights[b] = 0;
    }
    if (focusX !== undefined && released > 0) {
      var fc = Math.floor((focusX - cap.left) / cap.binSize);
      relaxLocalSlope(cap.heights, fc - 16, fc + 16, 0.35);
    }
    var maxA = 0;
    for (var i = 0; i < cap.bins; i++) {
      if (cap.heights[i] > maxA) maxA = cap.heights[i];
    }
    cap.maxAccum = maxA;
    cap.dirty = true;
  };

  SnowstormInstance.prototype._stepElementCaps = function (dt) {
    // Settled element snow stays solid (only calm dt-scaled melt, zero frame-loop sloshing)
    var meltRate = this._opts.driftMeltRate || 0;
    if (meltRate <= 0) return;
    for (var i = 0; i < this._elementCaps.length; i++) {
      var cap = this._elementCaps[i];
      if (cap.maxAccum <= 0.02) continue;
      var h = cap.heights;
      var bins = cap.bins;
      var maxA = 0;
      for (var k = 0; k < bins; k++) {
        if (h[k] > 0) {
          h[k] = Math.max(0, h[k] - (h[k] * 0.008 + 0.003) * meltRate * dt);
          if (h[k] > maxA) maxA = h[k];
        }
      }
      cap.maxAccum = maxA;
      cap.dirty = true;
    }
  };

  // --- Main Physics & Render Loop ---

  SnowstormInstance.prototype._loop = function (now) {
    this._rafId = null;
    if (!this._shouldRun()) return;

    var rawDtMs = now - this._lastTime;
    this._lastTime = now;
    if (rawDtMs <= 0) rawDtMs = 16.67;

    // Telemetry: real FPS & frame time
    this._fpsFrames++;
    this._fpsAccum += rawDtMs;
    this._smoothFrameMs = lerp(this._smoothFrameMs, rawDtMs, 0.12);
    if (this._fpsAccum >= 300) {
      this._stats.fps = Math.round((this._fpsFrames * 1000) / this._fpsAccum);
      this._stats.frameTimeMs = this._smoothFrameMs;
      this._fpsFrames = 0;
      this._fpsAccum = 0;
    }

    // Clamped delta-time in seconds (completely refresh-rate independent: 60Hz / 120Hz / 240Hz!)
    var dt = Math.min(rawDtMs / 1000, 0.05);
    var rmActive = this._prefersReducedMotion || Boolean(this._opts.simulateReducedMotion);
    var reducedGentle = rmActive && this._opts.respectReducedMotion === 'gentle';
    var simDt = reducedGentle ? dt * 0.32 : dt;
    this._elapsed += simDt;

    // Periodic lightweight background contrast check & DOM cap rect refresh
    this._bgCheckTimer += dt;
    if (this._bgCheckTimer > 0.6) {
      this._bgCheckTimer = 0;
      this._refreshContrast(false);
    }
    if (this._elementCaps.length) {
      // Keep element snow caps tightly locked to elements every frame (zero scroll/resize lag)
      if (this._elementCaps.length <= 24) {
        this._updateCapRects();
      } else {
        this._capsSyncTimer += dt;
        if (this._capsSyncTimer > 0.1) {
          this._capsSyncTimer = 0;
          this._updateCapRects();
        }
      }
    }

    if (this._spriteDirty) this._rebuildSprites();
    if (this._frostDirty && this._opts.frostVignette > 0) this._rebuildFrost();

    var drawStart = performance.now();
    this._stepPhysics(simDt, reducedGentle);
    this._render(reducedGentle);
    var drawMs = performance.now() - drawStart;
    this._smoothDrawMs = lerp(this._smoothDrawMs, drawMs, 0.15);
    this._stats.drawTimeMs = this._smoothDrawMs;

    if (this._shouldRun()) {
      this._rafId = window.requestAnimationFrame(this._tick);
    }
  };

  SnowstormInstance.prototype._stepPhysics = function (dt, reducedGentle) {
    var w = this._width;
    var h = this._height;
    var t = this._elapsed;
    var count = reducedGentle ? Math.max(12, Math.floor(this._count * 0.35)) : this._count;
    this._stats.activeFlakes = count;

    // Procedural organic multi-octave wind gusts
    var gustStrength = this._opts.windGusts || 0;
    var gustWave = gustStrength > 0
      ? (Math.sin(t * 0.33) * 0.55 + Math.sin(t * 0.79 + 1.4) * 0.3 + Math.sin(t * 1.53 + 2.9) * 0.15) * gustStrength
      : 0;
    var desiredWind = (this._opts.wind || 0) + gustWave + this._windMouseBias + this._gyroWind;
    this._windCurrent = lerp(this._windCurrent, desiredWind, Math.min(1, dt * 2.6));

    // Decay pointer & scroll impulses
    this._mouseVx *= Math.pow(0.06, dt);
    this._mouseVy *= Math.pow(0.06, dt);
    this._scrollImpulse *= Math.pow(0.02, dt);

    var speedMult = this._opts.speed || 1.0;
    var swayMult = this._opts.sway || 0;
    var windPxSec = this._windCurrent * 42;

    var mouseMode = this._opts.mouseInteraction || 'vortex';
    var useLocalMouse = this._mouseActive && (mouseMode === 'vortex' || mouseMode === 'repel');
    var mRad = this._opts.mouseRadius || 140;
    var mRad2 = mRad * mRad;
    var mStr = this._opts.mouseStrength || 1.0;
    var mx = this._mouseX;
    var my = this._mouseY;
    var mvx = this._mouseVx;
    var mvy = this._mouseVy;

    var driftsOn = Boolean(this._opts.drifts);
    var meltOn = Boolean(this._opts.useMeltEffect);
    var caps = this._elementCaps;
    var hasCaps = caps.length > 0;

    for (var i = 0; i < count; i++) {
      var x = this._x[i];
      var y = this._y[i];
      var z = this._z[i];
      var prevY = y;

      // Smooth sinusoidal horizontal flutter
      var flutter = swayMult > 0
        ? Math.sin(t * this._swayFreq[i] + this._phase[i]) * this._swayAmp[i] * swayMult
        : 0;

      // Local interactive cursor wake / vortex / repel force field
      if (useLocalMouse) {
        var dx = x - mx;
        var dy = y - my;
        var d2 = dx * dx + dy * dy;
        if (d2 > 1 && d2 < mRad2) {
          var dist = Math.sqrt(d2);
          var falloff = 1 - dist / mRad;
          var depthInfluence = 0.45 + z * 0.75;
          if (mouseMode === 'vortex') {
            // Transfer cursor momentum + soft tangential swirl + gentle push away
            var nx = dx / dist;
            var ny = dy / dist;
            this._pushVx[i] += (mvx * 0.42 * falloff + nx * 120 * falloff - ny * 55 * falloff) * mStr * depthInfluence * dt * 5;
            this._pushVy[i] += (mvy * 0.35 * falloff + ny * 100 * falloff + nx * 40 * falloff) * mStr * depthInfluence * dt * 5;
          } else if (mouseMode === 'repel') {
            var rForce = falloff * falloff * 520 * mStr * depthInfluence * dt;
            this._pushVx[i] += (dx / dist) * rForce;
            this._pushVy[i] += (dy / dist) * rForce;
          }
        }
      }

      // Exponential drag on interaction impulse
      var drag = Math.pow(0.14, dt);
      this._pushVx[i] *= drag;
      this._pushVy[i] *= drag;

      var depthWind = 0.45 + z * 0.75;
      var fallVy = Math.max(8, this._vy[i] * speedMult + this._scrollImpulse * z * 0.35);
      x += (this._vx[i] + windPxSec * depthWind + flutter + this._pushVx[i]) * dt;
      y += (fallVy + this._pushVy[i]) * dt;

      // Rotation & 3D tumble
      this._rot[i] += (this._rotSpeed[i] + this._windCurrent * 0.35) * dt;
      this._tumblePhase[i] += this._tumbleSpeed[i] * dt;
      this._glintPhase[i] += this._glintSpeed[i] * dt;

      // Occasional organic mid-air melting for tiny flakes (faithful to classic useMeltEffect)
      if (meltOn && !this._melting[i] && z < 0.38 && y > h * 0.55 && Math.random() < 0.06 * dt) {
        this._melting[i] = 1;
        this._meltProg[i] = 0;
      }
      if (this._melting[i]) {
        this._meltProg[i] += dt * 1.4;
        if (this._meltProg[i] >= 1) {
          this._initFlake(i, false);
          continue;
        }
      }

      // Seamless horizontal wraparound
      var margin = this._size[i] * 2 + 12;
      if (x > w + margin) x = -margin;
      else if (x < -margin) x = w + margin;

      // Check landing on DOM element top edges
      var caughtByElement = false;
      if (hasCaps && z > 0.22 && z < 0.85 && y > prevY) {
        for (var ci = 0; ci < caps.length; ci++) {
          var cap = caps[ci];
          if (!cap.visible) continue;
          if (x > cap.left + 4 && x < cap.right - 4 && prevY <= cap.top + 3 && y >= cap.top - 2) {
            if (Math.random() < 0.58) {
              this._addElementCap(cap, x, this._size[i]);
              this._initFlake(i, false);
              caughtByElement = true;
              break;
            }
          }
        }
      }
      if (caughtByElement) continue;

      // Check landing on bottom snowdrift / floor
      var floorY = h;
      if (driftsOn && this._driftCols > 0 && !this._isBokeh[i]) {
        var col = clamp(Math.floor(x / this._driftBinSize), 0, this._driftCols - 1);
        floorY = h - this._driftHeights[col] * 0.88;
      }

      if (y >= floorY + (this._isBokeh[i] ? this._size[i] * 2 : 2)) {
        if (driftsOn && !this._isBokeh[i]) {
          this._addDrift(x, this._size[i]);
        }
        this._initFlake(i, false);
        continue;
      }

      this._x[i] = x;
      this._y[i] = y;
    }

    // Step burst particles (gravity + air resistance)
    for (var b = 0; b < this._burstCap; b++) {
      if (this._blife[b] <= 0) continue;
      this._blife[b] -= dt;
      this._bvy[b] += 360 * dt;
      this._bvx[b] *= Math.pow(0.35, dt);
      this._bx[b] += (this._bvx[b] + windPxSec * 0.4) * dt;
      this._by[b] += this._bvy[b] * dt;
    }

    if (driftsOn) this._stepDrifts(dt);
    if (hasCaps) this._stepElementCaps(dt);
  };

  SnowstormInstance.prototype._render = function (reducedGentle) {
    var ctx = this._ctx;
    var w = this._width;
    var h = this._height;
    if (!ctx || w <= 0 || h <= 0) return;

    ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var globalOp = clamp(this._opts.opacity == null ? 1 : this._opts.opacity, 0, 1);
    if (globalOp <= 0) return;

    var isPixel = this._opts.shape === 'pixel';
    ctx.imageSmoothingEnabled = !isPixel;

    // 1. Optional Frost Vignette (pre-baked offscreen layer, 1 drawImage call!)
    var frost = clamp(this._opts.frostVignette || 0, 0, 1);
    if (frost > 0.01 && this._frostCanvas) {
      ctx.globalAlpha = frost * globalOp;
      ctx.drawImage(this._frostCanvas, 0, 0, w, h);
    }

    // 2. DOM Element Snow Caps (rendered to their own scroll-locked micro-canvases only when dirty!)
    if (this._elementCaps.length) {
      this._renderElementCaps(globalOp);
    }

    // 3. Bottom Snowdrifts
    if (this._opts.drifts && this._driftCols > 2) {
      this._renderDrifts(ctx, w, h, globalOp);
    }

    // 4. Snowflakes
    var count = reducedGentle ? Math.max(12, Math.floor(this._count * 0.35)) : this._count;
    var sprites = this._sprites;
    var bokehSprites = this._bokehSprites;
    var spriteLen = sprites.length;
    var bokehLen = bokehSprites.length;
    var glintLevel = clamp(this._opts.glint || 0, 0, 1);
    var rotateShapes = this._opts.shape === 'crystal' || this._opts.shape === 'sakura' || this._opts.shape === 'character' || this._opts.shape === 'mixed';

    for (var i = 0; i < count; i++) {
      var x = this._x[i];
      var y = this._y[i];
      var size = this._size[i];
      if (y < -size * 3 || y > h + size * 3) continue;

      var alpha = this._alpha[i] * globalOp;
      if (this._melting[i]) {
        var mp = 1 - this._meltProg[i];
        alpha *= mp;
        size *= 0.35 + 0.65 * mp;
      }

      // Smooth crystalline specular glint
      var glintBoost = 0;
      if (glintLevel > 0 && !this._isBokeh[i]) {
        var wave = Math.sin(this._glintPhase[i]);
        if (wave > 0.86) {
          glintBoost = ((wave - 0.86) / 0.14) * glintLevel;
          alpha = Math.min(1, alpha + glintBoost * 0.55);
        }
      }

      var drawSize = size * 2.2;
      var sprite;
      var isBokeh = this._isBokeh[i];
      if (isBokeh && bokehLen > 0) {
        sprite = bokehSprites[this._spriteIdx[i] % bokehLen];
      } else {
        sprite = sprites[this._spriteIdx[i] % spriteLen];
      }
      if (!sprite) continue;

      ctx.globalAlpha = clamp(alpha, 0, 1);

      var needsTransform = rotateShapes && !isBokeh && (this._opts.shape !== 'mixed' || this._spriteIdx[i] >= 3);
      if (needsTransform) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this._rot[i]);
        // Subtle 3D tumbling foreshortening
        var tumble = 0.55 + 0.45 * Math.abs(Math.cos(this._tumblePhase[i]));
        ctx.scale(tumble, 1);
        ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, x - drawSize * 0.5, y - drawSize * 0.5, drawSize, drawSize);
      }

      // Crisp micro-star specular flash when a crystal catches light
      if (glintBoost > 0.25 && size > 3.2) {
        var flareR = size * (1.1 + glintBoost * 0.9);
        ctx.globalAlpha = glintBoost * 0.72 * globalOp;
        ctx.strokeStyle = this._isLightBg ? '#7bc0f8' : '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - flareR, y);
        ctx.lineTo(x + flareR, y);
        ctx.moveTo(x, y - flareR);
        ctx.lineTo(x, y + flareR);
        ctx.stroke();
      }
    }

    // 5. Burst / Snowplow / Shaken Snow Particles
    var burstSprite = sprites[0];
    if (burstSprite) {
      for (var b = 0; b < this._burstCap; b++) {
        if (this._blife[b] <= 0) continue;
        var ratio = clamp(this._blife[b] / this._bmaxLife[b], 0, 1);
        var bs = this._bsize[b] * 2.2 * (0.4 + 0.6 * ratio);
        ctx.globalAlpha = ratio * 0.9 * globalOp;
        ctx.drawImage(burstSprite, this._bx[b] - bs * 0.5, this._by[b] - bs * 0.5, bs, bs);
      }
    }

    ctx.globalAlpha = 1;
  };

  SnowstormInstance.prototype._renderDrifts = function (ctx, w, h, globalOp) {
    var cols = this._driftCols;
    var heights = this._driftHeights;
    var bin = this._driftBinSize;

    // Skip draw entirely if flat zero; smooth alpha ramp prevents abrupt pop-in
    var peak = 0;
    for (var p = 0; p < cols; p++) {
      if (heights[p] > peak) peak = heights[p];
    }
    if (peak < 0.12) return;

    ctx.save();
    ctx.globalAlpha = globalOp * clamp(peak / 1.4, 0, 1);

    // Build smooth quadratic Bezier ridge through sampled heightmap points
    ctx.beginPath();
    ctx.moveTo(0, h);
    var prevX = 0;
    var prevY = h - heights[0];
    ctx.lineTo(prevX, prevY);

    var step = 2;
    for (var i = step; i < cols; i += step) {
      var cx = Math.min(w, i * bin);
      var cy = h - heights[i];
      var midX = (prevX + cx) * 0.5;
      var midY = (prevY + cy) * 0.5;
      ctx.quadraticCurveTo(prevX, prevY, midX, midY);
      prevX = cx;
      prevY = cy;
    }
    ctx.lineTo(w, h - heights[cols - 1]);
    ctx.lineTo(w, h);
    ctx.closePath();

    var grad = ctx.createLinearGradient(0, h - peak - 6, 0, h);
    if (this._isLightBg && this._opts.contrastMode !== 'none') {
      grad.addColorStop(0, 'rgba(232, 245, 255, 0.95)');
      grad.addColorStop(0.5, 'rgba(202, 227, 248, 0.92)');
      grad.addColorStop(1, 'rgba(176, 210, 238, 0.95)');
    } else {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      grad.addColorStop(0.55, 'rgba(228, 241, 255, 0.92)');
      grad.addColorStop(1, 'rgba(196, 220, 246, 0.90)');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Crisp illuminated snow rim along top edge
    ctx.beginPath();
    prevX = 0;
    prevY = h - heights[0];
    ctx.moveTo(prevX, prevY);
    for (var j = step; j < cols; j += step) {
      var rx = Math.min(w, j * bin);
      var ry = h - heights[j];
      ctx.quadraticCurveTo(prevX, prevY, (prevX + rx) * 0.5, (prevY + ry) * 0.5);
      prevX = rx;
      prevY = ry;
    }
    ctx.lineTo(w, h - heights[cols - 1]);
    ctx.strokeStyle = this._isLightBg ? 'rgba(120, 174, 226, 0.55)' : 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  };

  SnowstormInstance.prototype._renderElementCaps = function (globalOp) {
    var isLight = this._isLightBg && this._opts.contrastMode !== 'none';
    var dpr = this._dpr || 1;

    for (var i = 0; i < this._elementCaps.length; i++) {
      var cap = this._elementCaps[i];
      if (!cap.ctx || !cap.dirty) continue;
      cap.dirty = false;

      var cctx = cap.ctx;
      var cw = cap.canvasCssW;
      var ch = cap.capCanvasH;
      if (cw <= 0 || ch <= 0) continue;

      cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cctx.clearRect(0, 0, cw, ch);

      if (cap.maxAccum < 0.12) {
        cap.hasInk = false;
        continue;
      }

      var h = cap.heights;
      var bins = cap.bins;
      var baseY = cap.capPadTop + 1;
      var bin = cap.binSize;
      var pad = Math.max(3, cap.radius * 0.55);
      var drew = false;

      // Draw ONLY contiguous snowy runs in local element coordinates (0..cw)
      var b = 0;
      while (b < bins) {
        while (b < bins && h[b] < 0.06) b++;
        if (b >= bins) break;
        var startB = Math.max(0, b - 1);
        var segPeak = 0;
        while (b < bins && h[b] >= 0.06) {
          if (h[b] > segPeak) segPeak = h[b];
          b++;
        }
        var endB = Math.min(bins - 1, b);
        if (endB - startB < 2 || segPeak < 0.1) continue;

        var startX = Math.max(pad, startB * bin);
        var endX = Math.min(cw - pad, endB * bin);
        if (endX - startX < 6) continue;

        var fade = clamp(segPeak / 1.4, 0, 1);

        cctx.save();
        cctx.globalAlpha = globalOp * fade;

        cctx.beginPath();
        cctx.moveTo(startX, baseY);
        var px = startX;
        var py = baseY - h[startB];
        for (var k = startB + 1; k <= endB; k++) {
          var cx = clamp(k * bin, startX, endX);
          var cy = baseY - h[k];
          cctx.quadraticCurveTo(px, py, (px + cx) * 0.5, (py + cy) * 0.5);
          px = cx;
          py = cy;
        }
        cctx.lineTo(endX, baseY);
        var lip = Math.min(1.6, segPeak * 0.18);
        cctx.quadraticCurveTo((startX + endX) * 0.5, baseY + lip, startX, baseY);
        cctx.closePath();

        var g = cctx.createLinearGradient(0, baseY - segPeak - 1, 0, baseY + 2);
        if (isLight) {
          g.addColorStop(0, 'rgba(244, 250, 255, 0.96)');
          g.addColorStop(0.7, 'rgba(204, 229, 250, 0.94)');
          g.addColorStop(1, 'rgba(164, 202, 236, 0.88)');
        } else {
          g.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
          g.addColorStop(0.72, 'rgba(232, 244, 255, 0.92)');
          g.addColorStop(1, 'rgba(198, 224, 248, 0.85)');
        }
        cctx.fillStyle = g;
        cctx.fill();

        if (isLight && segPeak > 0.7) {
          cctx.strokeStyle = 'rgba(116, 168, 220, 0.45)';
          cctx.lineWidth = 0.9;
          cctx.stroke();
        }

        cctx.restore();
        drew = true;
      }

      cap.hasInk = drew;
    }
  };

  // --- Static Factory & Drop-in Singleton ---

  var Snowstorm = {
    version: VERSION,
    PRESETS: PRESETS,
    DEFAULTS: DEFAULTS,
    create: function (options) {
      var inst = new SnowstormInstance(options);
      if (inst._opts.autoStart !== false) {
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', function onReady() {
            document.removeEventListener('DOMContentLoaded', onReady);
            if (!inst._destroyed && inst._opts.autoStart !== false) {
              inst.start(true);
            }
          });
        } else {
          window.setTimeout(function () {
            if (!inst._destroyed && inst._opts.autoStart !== false) {
              inst.start(true);
            }
          }, 0);
        }
      }
      return inst;
    }
  };

  // Parse declarative <script src="snowstorm.js" data-*> options if present
  var currentScript = document.currentScript || (function () {
    var scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  }());
  var scriptOptions = parseDataAttributes(currentScript);

  // Create default singleton instance (does NOT pollute window!)
  var defaultInstance = new SnowstormInstance(scriptOptions);

  // Auto-start after DOM is ready (and after any inline legacy snowStorm.* overrides run!)
  function scheduleAutoStart() {
    if (!defaultInstance._opts.autoStart || defaultInstance._destroyed) return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function onReady() {
        document.removeEventListener('DOMContentLoaded', onReady);
        if (defaultInstance._opts.autoStart && !defaultInstance._started && !defaultInstance._destroyed) {
          defaultInstance.start(true);
        }
      });
    } else {
      window.setTimeout(function () {
        if (defaultInstance._opts.autoStart && !defaultInstance._started && !defaultInstance._destroyed) {
          defaultInstance.start(true);
        }
      }, 20);
    }
  }
  scheduleAutoStart();

  window.Snowstorm = Snowstorm;
  window.snowStorm = defaultInstance;

}(window, document));
