# Architecture

## Overview

NvM Planner is a zero-dependency, browser-based studio for understanding and planning AUTOSAR Non-Volatile Memory (NvM) configurations. It runs entirely via `file://` protocol — no server, no build step, no external libraries.

## Design Principles

1. **Zero Dependencies** — Pure HTML/CSS/JS
2. **Traditional Scripts** — `<script src>` tags (not ES modules) for `file://` compatibility
3. **Global Namespace** — Each module attaches to `window` (`NvmEngine`, `Presets`, `Store`, `App`)
4. **Mobile-First Responsive** — Works from 320px to 4K

## Module Architecture

```
index.html
  └── assets/js/
      ├── nvm-engine.js   → window.NvmEngine (pure logic)
      ├── presets.js       → window.Presets   (scenario data)
      ├── store.js         → window.Store     (localStorage)
      ├── app.js           → window.App       (UI controller)
      └── main.js         → Bootstrap
```

## NvM Engine

Pure functions implementing AUTOSAR NvM concepts:

| Function | Purpose |
|----------|---------|
| `defineBlock` | Create block definition |
| `calculateLayout` | Compute memory layout (addresses, segments, total size) |
| `blockTotalSize` | Calculate total NV memory for a block (header + data + CRC × copies) |
| `calculateCRC` | Compute CRC8/CRC16/CRC32 |
| `createJobQueue` | Generate job queue from operations |
| `processNextJob` | Process one job (pending → processing → done) |
| `completeAllJobs` | Process all pending jobs |
| `simulateWriteStrategy` | Simulate write timeline for a strategy |
| `validTransitions` | Get valid state machine transitions |
| `validateBlock` | Validate block parameters |

## CSS Architecture

Five CSS files loaded in order:
1. `variables.css` — Design tokens
2. `base.css` — Reset, typography
3. `layout.css` — Grid, sidebar, responsive
4. `components.css` — Reusable components
5. `views.css` — View-specific styles

## Browser Compatibility

Chrome 90+, Firefox 88+, Safari 14+, Edge 90+. Works offline via `file://`.
