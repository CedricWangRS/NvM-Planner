# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-08-17

### Added
- Initial release of NvM Planner — AUTOSAR Non-Volatile Memory Planning Studio
- **Concept Guide**: NvM architecture, memory hierarchy (NvM→MemIf→Fee/Ea→Fls/Eep), block types (native/redundant/dataset), write strategies (immediate/shutdown/cyclic), CRC protection, block lifecycle state machine
- **Block Designer**: Define NvM blocks with ID, name, type, size, CRC type, write strategy, RAM block, write cycles
- **Memory Layout**: Visualize block layout in NV memory with address calculation, segment breakdown, memory map bar chart
- **Write Simulator**: Simulate write strategies with timeline visualization
- **Job Queue**: Async job queue simulator (read/write/erase) with step-through processing
- **Block Inspector**: CRC calculator (CRC8/CRC16/CRC32), block state machine visualizer, memory layout detail
- 4 preset scenarios: Vehicle Config, Body Control, Telematics, Custom (Empty)
- Sidebar navigation with collapse/expand (desktop) and slide-in overlay (mobile)
- Dark/light theme with localStorage persistence
- Zero dependencies — pure HTML/CSS/JS, works via `file://` protocol
- PWA manifest for installability
