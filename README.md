# Snowstorm v2

Modern, zero-dependency Canvas 2D drop-in snow engine inspired by Scott Schiller's classic DHTML Snowstorm (2003-2013), with full backwards compatibility for legacy `snowStorm.*` configurations.

**Live Interactive Studio & v1 vs v2 Comparison:** https://dead-guru.github.io/Snowstorm/

## Quick Start (One `<script>` Tag)

No bundlers, no ESM, no build step required:

```html
<script src="snowstorm-min.js"></script>
```

### Declarative Configuration (`data-*`)

```html
<script
  src="snowstorm-min.js"
  data-preset="bokeh"
  data-flakes="220"
  data-accumulate=".snow-catch"
></script>
```

### JavaScript API

```html
<script src="snowstorm-min.js"></script>
<script>
  snowStorm.configure({
    preset: 'crystal',
    flakes: 200,
    accumulateOn: 'header, .card',
    mouseInteraction: 'vortex'
  });
</script>
```

### Legacy v1.44 Compatibility

Existing 2013 snippets keep working without changes:

```html
<script src="snowstorm-min.js"></script>
<script>
  snowStorm.snowColor = '#99ccff';
  snowStorm.flakesMaxActive = 96;
  snowStorm.useTwinkleEffect = true;
</script>
```

## Files in This Repository

| File | Description |
| --- | --- |
| `snowstorm.js` | Snowstorm v2 source (Canvas 2D engine) |
| `snowstorm-min.js` | Terser-minified Snowstorm v2 (~14 KB gzip) |
| `snowstorm-legacy.js` | Original v1.44 (2013) source |
| `snowstorm-legacy-min.js` | Original v1.44 minified |
| `index.html` | Interactive studio, code generator & side-by-side comparison |
| `legacy-index.html` | Original 2013 demo page |

## Minifying

```bash
terser snowstorm.js -c passes=2 -m --mangle-props "regex=/^_/" --comments "/@license/" -o snowstorm-min.js
```

## License

BSD License (see `license.txt`).
