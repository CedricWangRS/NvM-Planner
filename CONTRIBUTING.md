# Contributing to NvM Planner

Thank you for your interest in contributing! This project aims to be a valuable learning and development tool for AUTOSAR NvM.

## Ways to Contribute

### 1. Add Preset Scenarios
Presets are the quickest way to add value. Add new entries to `_presets` in `assets/js/presets.js`.

### 2. Improve Block Type Support
Currently supports: native, redundant, dataset. Ideas for enhancement:
- Raw block type
- Block device abstraction
- Custom block configurations

### 3. Enhance CRC Calculator
Currently supports CRC8, CRC16 (CCITT), CRC32. Could add:
- Custom polynomials
- Initial value configuration
- XOR output options

### 4. Report Bugs
Use GitHub Issues. Include browser, OS, steps to reproduce.

## Development Setup

```bash
git clone <repo-url>
cd nvm-planner
open index.html  # Works via file:// — no server needed
```

## Code Style

- **Traditional scripts** — `<script src>` tags (not ES modules) for `file://` compatibility
- **Global objects** — each module attaches to `window`
- **2-space indentation**, camelCase for JS, kebab-case for CSS
- **JSDoc** for public engine functions

## Project Structure

```
nvm-planner/
├── index.html
├── manifest.json
├── assets/
│   ├── css/
│   │   ├── variables.css   # Design tokens
│   │   ├── base.css        # Reset & typography
│   │   ├── layout.css      # Grid, sidebar, responsive
│   │   ├── components.css  # Buttons, forms, cards
│   │   └── views.css       # View-specific styles
│   └── js/
│       ├── nvm-engine.js   # Core NvM engine
│       ├── presets.js      # Preset scenarios
│       ├── store.js        # localStorage helper
│       ├── app.js          # Main controller + views
│       └── main.js         # Bootstrap
```

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
