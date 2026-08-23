# NvM Planner

**AUTOSAR Non-Volatile Memory Planning Studio**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Version: 1.0.0](https://img.shields.io/badge/version-1.0.0-blue.svg)](./CHANGELOG.md)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-green.svg)](#)
[![PWA Ready](https://img.shields.io/badge/PWA-ready-purple.svg)](./manifest.json)
[![Author: Cedric.Wang](https://img.shields.io/badge/author-Cedric.Wang-teal.svg)](https://cedric.wang/)

An interactive, zero-dependency studio for understanding and planning AUTOSAR NvM (Non-Volatile Memory Manager) configurations — the BSW module that manages persistent data storage in automotive ECUs.

## Features

### 6 Interactive Views

| View | Description |
|------|-------------|
| **Concept Guide** | Learn NvM architecture: memory hierarchy, block types, write strategies, CRC, block lifecycle |
| **Block Designer** | Define NvM blocks (ID, name, type, size, CRC type, write strategy, RAM usage, write cycles) |
| **Memory Layout** | Visualize block layout in NV memory with address calculation and memory map chart |
| **Write Simulator** | Simulate write strategies (immediate/shutdown/cyclic) with timeline visualization |
| **Job Queue** | Async job queue simulator (read/write/erase) with step-through processing |
| **Block Inspector** | CRC calculator (CRC8/CRC16/CRC32), block state machine, detailed block view |

### NvM Concepts Covered

- **Memory Hierarchy**: NvM → MemIf → Fee/Ea → Fls/Eep
- **Block Types**: Native (single copy), Redundant (two copies), Dataset (multi-version)
- **Write Strategies**: Immediate, Shutdown, Cyclic
- **CRC Protection**: CRC8, CRC16-CCITT, CRC32
- **Block Lifecycle**: Uninit → Idle → Pending → Processing → Done/Error
- **Job Queue**: Asynchronous processing of read/write/erase jobs
- **RAM Mirrors**: Permanent RAM, temporary RAM

### Preset Scenarios

1. **Vehicle Config** — Typical vehicle configuration blocks
2. **Body Control** — Body control module NvM layout
3. **Telematics** — Telematics/connected vehicle blocks
4. **Custom (Empty)** — Start from scratch

## Quick Start

```bash
# Clone or download, then:
open index.html
# Works via file:// — no server needed
```

## Zero Dependencies

No npm, no bundler, no build step. Just open `index.html` in a browser.

## Project Structure

```
nvm-planner/
├── index.html              # Entry point
├── manifest.json           # PWA manifest
├── LICENSE                 # MIT License
├── NOTICE                  # Additional attribution
├── CHANGELOG.md            # Version history
├── CONTRIBUTING.md         # How to contribute
├── ARCHITECTURE.md         # Technical architecture
└── assets/
    ├── css/
    │   ├── variables.css   # Design tokens
    │   ├── base.css        # Reset & typography
    │   ├── layout.css      # Grid, sidebar, responsive
    │   ├── components.css  # Buttons, forms, cards
    │   └── views.css       # View-specific styles
    └── js/
        ├── nvm-engine.js   # Core NvM engine
        ├── presets.js      # Preset scenarios
        ├── store.js        # localStorage helper
        ├── app.js          # Main controller + views
        └── main.js         # Bootstrap
```

## Browser Support

Chrome 90+, Firefox 88+, Safari 14+, Edge 90+. Works offline via `file://`.

## License

MIT — See [LICENSE](LICENSE) and [NOTICE](NOTICE).

## Author

**Cedric.Wang** — [https://cedric.wang/](https://cedric.wang/)
