/**
 * NvM Planner — Preset Scenarios
 */

var Presets = {

  _presets: [
    {
      id: 'vehicle_config',
      name: 'Vehicle Config',
      icon: '\u{1F697}',
      description: 'Typical vehicle configuration blocks (native + redundant)',
      config: {
        memoryBaseAddr: 0x000000,
        memoryType: 'Flash (Fee)',
        blocks: [
          NvmEngine.defineBlock({ blockId: 1, name: 'VehicleCfg',    type: 'native',    size: 256, crcType: 'crc16', writeStrategy: 'shutdown',  writeCycles: 10000 }),
          NvmEngine.defineBlock({ blockId: 2, name: 'CalibrationData', type: 'native',  size: 512, crcType: 'crc32', writeStrategy: 'immediate', writeCycles: 50000 }),
          NvmEngine.defineBlock({ blockId: 3, name: 'TripComputer',  type: 'redundant', size: 128, crcType: 'crc16', writeStrategy: 'cyclic',    writeCycles: 100000, selectCounter: 0 }),
          NvmEngine.defineBlock({ blockId: 4, name: 'DtcSnapshot',   type: 'native',    size: 64,  crcType: 'crc16', writeStrategy: 'immediate', writeCycles: 100000 }),
          NvmEngine.defineBlock({ blockId: 5, name: 'AdaptiveSeats', type: 'dataset',   size: 32,  crcType: 'crc8',  writeStrategy: 'shutdown',  writeCycles: 20000, selectCounter: 3 }),
        ],
      },
    },
    {
      id: 'body_control',
      name: 'Body Control Module',
      icon: '\u{1F511}',
      description: 'BCM with mirror, preferences, and learning data',
      config: {
        memoryBaseAddr: 0x001000,
        memoryType: 'EEPROM (Ea)',
        blocks: [
          NvmEngine.defineBlock({ blockId: 1, name: 'MirrorPosition', type: 'redundant', size: 16, crcType: 'crc8',  writeStrategy: 'immediate', writeCycles: 200000 }),
          NvmEngine.defineBlock({ blockId: 2, name: 'LightSettings',  type: 'native',     size: 32, crcType: 'crc16', writeStrategy: 'shutdown',  writeCycles: 10000 }),
          NvmEngine.defineBlock({ blockId: 3, name: 'WindowLearning', type: 'native',    size: 48, crcType: 'crc16', writeStrategy: 'immediate', writeCycles: 50000 }),
          NvmEngine.defineBlock({ blockId: 4, name: 'Immobilizer',    type: 'redundant', size: 24, crcType: 'crc32', writeStrategy: 'immediate', writeCycles: 100000 }),
          NvmEngine.defineBlock({ blockId: 5, name: 'ClusterPrefs',   type: 'dataset',   size: 64, crcType: 'crc16', writeStrategy: 'shutdown',  writeCycles: 10000, selectCounter: 2 }),
        ],
      },
    },
    {
      id: 'powertrain_ecu',
      name: 'Powertrain ECU',
      icon: '\u2694\u{FE0F}',
      description: 'Engine ECU with calibration data and adaptive maps',
      config: {
        memoryBaseAddr: 0x010000,
        memoryType: 'Flash (Fee)',
        blocks: [
          NvmEngine.defineBlock({ blockId: 1, name: 'EngineCal',      type: 'native',    size: 1024, crcType: 'crc32', writeStrategy: 'shutdown',  writeCycles: 5000 }),
          NvmEngine.defineBlock({ blockId: 2, name: 'AdaptiveFuel',   type: 'redundant', size: 256,  crcType: 'crc16', writeStrategy: 'cyclic',    writeCycles: 200000 }),
          NvmEngine.defineBlock({ blockId: 3, name: 'IgnitionMaps',   type: 'dataset',   size: 128,  crcType: 'crc16', writeStrategy: 'shutdown',  writeCycles: 10000, selectCounter: 4 }),
          NvmEngine.defineBlock({ blockId: 4, name: 'OBD_Data',       type: 'native',    size: 64,   crcType: 'crc16', writeStrategy: 'immediate', writeCycles: 100000 }),
          NvmEngine.defineBlock({ blockId: 5, name: 'CounterBlock',   type: 'redundant', size: 8,    crcType: 'crc8',  writeStrategy: 'cyclic',    writeCycles: 1000000 }),
        ],
      },
    },
    {
      id: 'minimal',
      name: 'Minimal Demo',
      icon: '\u{1F4CB}',
      description: 'Simple 2-block setup for learning',
      config: {
        memoryBaseAddr: 0x000000,
        memoryType: 'Flash (Fee)',
        blocks: [
          NvmEngine.defineBlock({ blockId: 1, name: 'ConfigBlock', type: 'native',    size: 64, crcType: 'crc16', writeStrategy: 'immediate', writeCycles: 10000 }),
          NvmEngine.defineBlock({ blockId: 2, name: 'StatusBlock', type: 'redundant', size: 32, crcType: 'crc8',  writeStrategy: 'cyclic',   writeCycles: 100000 }),
        ],
      },
    },
    {
      id: 'empty',
      name: 'Custom (Empty)',
      icon: '\u{1F4DD}',
      description: 'Start from scratch',
      config: {
        memoryBaseAddr: 0x000000,
        memoryType: 'Flash (Fee)',
        blocks: [],
      },
    },
  ],

  getAll: function () { return this._presets; },

  getById: function (id) {
    for (var i = 0; i < this._presets.length; i++) {
      if (this._presets[i].id === id) return this._presets[i];
    }
    return null;
  },

  cloneConfig: function (id) {
    var preset = this.getById(id);
    if (!preset) return null;
    return JSON.parse(JSON.stringify(preset.config));
  },
};

window.Presets = Presets;
