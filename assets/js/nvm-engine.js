/**
 * NvM Planner — AUTOSAR NvM Engine
 *
 * Core concepts:
 *   NvM Block  — A logical unit of non-volatile data (config, calibration, etc.)
 *   Block Type — Native (single copy), Redundant (two copies), Dataset (multi-version)
 *   Write Strategy — When/how blocks are written to NV memory
 *   Job Queue  — NvM processes read/write/erase jobs asynchronously
 *   CRC        — Block integrity check (CRC8/CRC16/CRC32)
 *   Memory Layout — Blocks are laid out sequentially in flash/EEPROM
 *
 * Memory Hierarchy:
 *   NvM → MemIf → Fee (Flash EEPROM Emulation) / Ea (EEPROM Abstraction)
 *             → Fls (Flash Driver) / Eep (EEPROM Driver)
 *
 * Author: Cedric.Wang
 */

var NvmEngine = {

  BLOCK_TYPE: {
    NATIVE:    'native',
    REDUNDANT: 'redundant',
    DATASET:   'dataset',
  },

  WRITE_STRATEGY: {
    IMMEDIATE:  'immediate',
    SHUTDOWN:   'shutdown',
    CYCLIC:     'cyclic',
  },

  JOB_TYPE: {
    READ:    'read',
    WRITE:   'write',
    ERASE:   'erase',
    INVALID: 'invalidate',
  },

  BLOCK_STATE: {
    UNINIT:      'uninit',
    IDLE:        'idle',
    PENDING:     'pending',
    PROCESSING:  'processing',
    DONE:        'done',
    ERROR:       'error',
  },

  CRC_TYPE: {
    NONE: 'none',
    CRC8: 'crc8',
    CRC16: 'crc16',
    CRC32: 'crc32',
  },

  // ---- Block Definition ----

  defineBlock: function (opts) {
    opts = opts || {};
    var block = {
      blockId:          opts.blockId != null ? opts.blockId : 1,
      name:             opts.name != null ? opts.name : 'Block',
      type:             opts.type || 'native',
      size:             opts.size != null ? opts.size : 64,
      crcType:          opts.crcType || 'crc16',
      writeStrategy:    opts.writeStrategy || 'immediate',
      ramBlock:         opts.ramBlock !== false,
      ramSize:          opts.ramSize != null ? opts.ramSize : (opts.size != null ? opts.size : 64),
      writeCycles:      opts.writeCycles != null ? opts.writeCycles : 100000,
      selectCounter:    opts.selectCounter != null ? opts.selectCounter : 0,
      nvBlockBaseAddr:  opts.nvBlockBaseAddr || 0,
      ramBlockAddr:     opts.ramBlockAddr || 0,
      romBlockAddr:     opts.romBlockAddr || 0,
      blockVersion:     opts.blockVersion != null ? opts.blockVersion : 1,
    };
    block.totalSize = this.blockTotalSize(block);
    return block;
  },

  /**
   * Calculate total NV memory size for a block.
   * Header(4) + Data + CRC, multiplied by copies.
   */
  blockTotalSize: function (block) {
    var headerSize = 4;
    var crcSize = this.crcSize(block.crcType);
    var singleSize = headerSize + block.size + crcSize;
    var copies = 1;
    if (block.type === 'redundant') copies = 2;
    if (block.type === 'dataset') copies = Math.max(1, block.selectCounter || 1);
    return singleSize * copies;
  },

  // ---- Memory Layout Calculation ----

  /**
   * Calculate the NV memory layout for a list of blocks.
   * Each block occupies: header + data + CRC + padding
   *
   * Native block:    [Header][Data][CRC]
   * Redundant block: [Header][Data][CRC][Header][Data][CRC]  (duplicate)
   * Dataset block:   [Header][Data0][CRC0][Data1][CRC1]...[DataN][CRCN]
   *
   * @param {object[]} blocks - Array of block definitions
   * @param {number} baseAddr - Starting address in NV memory
   * @returns {object} Layout info: { blocks: [{addr, size, endAddr, segments}], totalSize }
   */
  calculateLayout: function (blocks, baseAddr) {
    baseAddr = baseAddr || 0;
    var currentAddr = baseAddr;
    var layout = [];

    for (var i = 0; i < blocks.length; i++) {
      var block = blocks[i];
      var segments = [];
      var blockSize = 0;

      // Header: 4 bytes (block ID + length + CRC type + version)
      var headerSize = 4;

      // CRC size based on type
      var crcSize = this.crcSize(block.crcType);

      if (block.type === 'native') {
        // Single copy: [Header][Data][CRC]
        var segStart = currentAddr;
        var segSize = headerSize + block.size + crcSize;
        segments.push({
          type: 'data',
          addr: segStart + headerSize,
          size: block.size,
          endAddr: segStart + headerSize + block.size - 1,
          crcAddr: segStart + headerSize + block.size,
          crcSize: crcSize,
        });
        blockSize = segSize;
        currentAddr += segSize;

      } else if (block.type === 'redundant') {
        // Two copies: [Header][Data][CRC][Header][Data][CRC]
        for (var copy = 0; copy < 2; copy++) {
          var rSegStart = currentAddr;
          segments.push({
            type: copy === 0 ? 'data-primary' : 'data-redundant',
            addr: rSegStart + headerSize,
            size: block.size,
            endAddr: rSegStart + headerSize + block.size - 1,
            crcAddr: rSegStart + headerSize + block.size,
            crcSize: crcSize,
          });
          currentAddr += headerSize + block.size + crcSize;
        }
        blockSize = (headerSize + block.size + crcSize) * 2;

      } else if (block.type === 'dataset') {
        // Multiple data sets: [Header][Data0][CRC0][Data1][CRC1]...
        var numSets = Math.max(1, block.selectCounter || 1);
        for (var ds = 0; ds < numSets; ds++) {
          var dSegStart = currentAddr;
          segments.push({
            type: 'dataset-' + ds,
            addr: dSegStart + headerSize,
            size: block.size,
            endAddr: dSegStart + headerSize + block.size - 1,
            crcAddr: dSegStart + headerSize + block.size,
            crcSize: crcSize,
          });
          currentAddr += headerSize + block.size + crcSize;
        }
        blockSize = (headerSize + block.size + crcSize) * numSets;
      }

      // Align to 4 bytes
      var padding = (4 - (currentAddr % 4)) % 4;
      currentAddr += padding;

      layout.push({
        block: block,
        baseAddr: segments[0].addr - headerSize,
        segments: segments,
        totalSize: blockSize + padding,
        endAddr: currentAddr - 1,
      });
    }

    var allSegments = [];
    for (var s = 0; s < layout.length; s++) {
      for (var t = 0; t < layout[s].segments.length; t++) {
        allSegments.push(layout[s].segments[t]);
      }
    }

    return {
      blocks: layout,
      segments: allSegments,
      totalSize: currentAddr - baseAddr,
      endAddr: currentAddr - 1,
    };
  },

  // ---- CRC Calculation ----

  crcSize: function (crcType) {
    switch (crcType) {
      case 'crc8':  return 1;
      case 'crc16': return 2;
      case 'crc32': return 4;
      default:      return 0;
    }
  },

  /**
   * Calculate CRC8/SMBUS (polynomial 0x07, init 0x00).
   * Check value for "123456789" = 0xF4
   */
  crc8: function (data) {
    var crc = 0x00;
    for (var i = 0; i < data.length; i++) {
      crc ^= data[i];
      for (var j = 0; j < 8; j++) {
        if (crc & 0x80) {
          crc = ((crc << 1) ^ 0x07) & 0xFF;
        } else {
          crc = (crc << 1) & 0xFF;
        }
      }
    }
    return crc;
  },

  /**
   * Calculate CRC16-CCITT (polynomial 0x1021, init 0xFFFF).
   */
  crc16: function (data) {
    var crc = 0xFFFF;
    for (var i = 0; i < data.length; i++) {
      crc ^= (data[i] << 8);
      for (var j = 0; j < 8; j++) {
        if (crc & 0x8000) {
          crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
        } else {
          crc = (crc << 1) & 0xFFFF;
        }
      }
    }
    return crc;
  },

  /**
   * Calculate CRC32 (polynomial 0xEDB88320, init 0xFFFFFFFF).
   */
  crc32: function (data) {
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < data.length; i++) {
      crc ^= data[i];
      for (var j = 0; j < 8; j++) {
        if (crc & 1) {
          crc = (crc >>> 1) ^ 0xEDB88320;
        } else {
          crc = crc >>> 1;
        }
      }
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  },

  /**
   * Calculate CRC for a block based on its configured CRC type.
   */
  calculateCRC: function (block, data) {
    // Accept either a block object (with crcType) or a type string as first arg
    var crcType;
    if (typeof block === 'string') {
      crcType = block;
    } else {
      crcType = block.crcType;
    }
    switch (crcType) {
      case 'crc8':  return this.crc8(data);
      case 'crc16': return this.crc16(data);
      case 'crc32': return this.crc32(data);
      default:      return 0;
    }
  },

  /**
   * Verify CRC: recalculate and compare with stored value.
   */
  verifyCRC: function (block, data, storedCRC) {
    var calculated = this.calculateCRC(block, data);
    return calculated === storedCRC;
  },

  /**
   * Format CRC value as hex string.
   */
  formatCRC: function (crcValue, crcType) {
    var width = this.crcSize(crcType) * 2;
    return '0x' + (crcValue >>> 0).toString(16).toUpperCase().padStart(width, '0');
  },

  // ---- Write Strategy Simulation ----

  /**
   * Simulate a write strategy over a time period.
   * Returns a timeline of events.
   *
   * @param {object[]} blocks - Blocks to simulate
   * @param {string} strategy - Write strategy
   * @param {number} duration - Simulation duration (ms in NvM time units)
   * @returns {object[]} Timeline of events
   */
  simulateWriteStrategy: function (blocks, strategy, duration) {
    // Allow (strategy, blocks) form too
    if (typeof blocks === 'string') {
      var tmp = blocks; blocks = strategy; strategy = tmp;
    }
    if (!blocks || !blocks.length) return [];
    if (!strategy) strategy = 'immediate';
    duration = duration || 1000;
    var events = [];
    var currentTime = 0;

    if (strategy === 'immediate') {
      // Each block write is processed immediately
      for (var i = 0; i < blocks.length; i++) {
        events.push({
          time: currentTime,
          type: 'write',
          blockName: blocks[i].name,
          blockId: blocks[i].blockId,
          description: 'Immediate write: ' + blocks[i].name,
        });
        currentTime += this.estimateWriteTime(blocks[i]);
        events.push({
          time: currentTime,
          type: 'idle',
          blockName: blocks[i].name,
          blockId: blocks[i].blockId,
          description: 'Write complete: ' + blocks[i].name,
        });
      }

    } else if (strategy === 'shutdown') {
      // All writes happen at shutdown
      for (var j = 0; j < blocks.length; j++) {
        events.push({
          time: currentTime,
          type: 'idle',
          blockName: blocks[j].name,
          blockId: blocks[j].blockId,
          description: 'Pending (deferred to shutdown): ' + blocks[j].name,
        });
      }
      // Shutdown: write all blocks
      for (var k = 0; k < blocks.length; k++) {
        events.push({
          time: currentTime,
          type: 'write',
          blockName: blocks[k].name,
          blockId: blocks[k].blockId,
          description: 'Shutdown write: ' + blocks[k].name,
        });
        currentTime += this.estimateWriteTime(blocks[k]);
      }
      events.push({
        time: currentTime,
        type: 'idle',
        blockName: 'ALL',
        blockId: 0,
        description: 'Shutdown complete — all blocks written',
      });

    } else if (strategy === 'cyclic') {
      // Writes happen at regular intervals
      var cycleInterval = 100;
      var cycleNum = 0;
      while (currentTime < duration) {
        for (var m = 0; m < blocks.length; m++) {
          events.push({
            time: currentTime,
            type: 'write',
            blockName: blocks[m].name,
            blockId: blocks[m].blockId,
            description: 'Cycle ' + cycleNum + ' write: ' + blocks[m].name,
          });
          currentTime += this.estimateWriteTime(blocks[m]);
        }
        cycleNum++;
        currentTime = cycleInterval * cycleNum;
      }
    }

    return events;
  },

  /**
   * Estimate write time for a block (in NvM time units).
   * Flash write: ~1 unit per 4 bytes
   */
  estimateWriteTime: function (block) {
    var baseTime = Math.ceil(block.size / 4);
    if (block.type === 'redundant') baseTime *= 2;
    if (block.type === 'dataset') baseTime *= Math.max(1, block.selectCounter || 1);
    // Add CRC calculation time
    baseTime += 1;
    // Add erase time (if needed)
    if (block.writeCycles > 0 && block.writeCycles % 1000 === 0) {
      baseTime += 50; // Erase operation
    }
    return baseTime;
  },

  // ---- Job Queue Simulation ----

  /**
   * Create a job queue from blocks and a job type.
   * Usage: createJobQueue(blocks, jobType) or createJobQueue(operations)
   */
  createJobQueue: function (blocksOrOps, jobType) {
    var queue = [];
    if (typeof jobType === 'string') {
      // Form: createJobQueue(blocks, jobType)
      for (var i = 0; i < blocksOrOps.length; i++) {
        var blk = blocksOrOps[i];
        queue.push({
          jobId: i + 1,
          type: jobType,
          blockId: blk.blockId,
          blockName: blk.name,
          status: 'pending',
          result: null,
        });
      }
    } else {
      // Form: createJobQueue(operations) — each op has {type, blockId, blockName}
      for (var j = 0; j < blocksOrOps.length; j++) {
        var op = blocksOrOps[j];
        queue.push({
          jobId: j + 1,
          type: op.type || 'write',
          blockId: op.blockId || 0,
          blockName: op.blockName || 'Unknown',
          status: 'pending',
          result: null,
        });
      }
    }
    return queue;
  },

  /**
   * Process a job queue step by step.
   * Returns the queue with one job advanced.
   */
  processNextJob: function (queue) {
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].status === 'pending') {
        // Mark all previous processing jobs as done
        for (var j = 0; j < i; j++) {
          if (queue[j].status === 'processing') {
            queue[j].status = 'done';
            queue[j].result = 'success';
          }
        }
        queue[i].status = 'processing';
        return { queue: queue, currentJob: queue[i] };
      }
    }
    // Mark last processing as done
    for (var k = 0; k < queue.length; k++) {
      if (queue[k].status === 'processing') {
        queue[k].status = 'done';
        queue[k].result = 'success';
      }
    }
    return { queue: queue, currentJob: null };
  },

  /**
   * Complete all jobs in the queue.
   */
  completeAllJobs: function (queue) {
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].status === 'pending' || queue[i].status === 'processing') {
        queue[i].status = 'done';
        queue[i].result = 'success';
      }
    }
    return queue;
  },

  // ---- Block State Machine ----

  /**
   * Get the next state for a block given an operation.
   */
  nextState: function (currentState, operation) {
    var transitions = {
      'uninit':     { 'init': 'idle', 'read': 'idle' },
      'idle':       { 'read': 'idle', 'write': 'pending', 'erase': 'processing', 'invalidate': 'pending' },
      'pending':    { 'start': 'processing', 'cancel': 'idle' },
      'processing': { 'complete': 'done', 'error': 'error' },
      'done':       { 'reset': 'idle' },
      'error':      { 'retry': 'processing', 'reset': 'idle' },
    };

    var stateTransitions = transitions[currentState];
    if (stateTransitions && stateTransitions[operation]) {
      return stateTransitions[operation];
    }
    return currentState; // No valid transition
  },

  /**
   * Get all valid transitions from a state.
   */
  validTransitions: function (currentState) {
    var transitions = {
      'uninit':     ['init', 'read'],
      'idle':       ['read', 'write', 'erase', 'invalidate'],
      'pending':    ['start', 'cancel'],
      'processing': ['complete', 'error'],
      'done':       ['reset'],
      'error':      ['retry', 'reset'],
    };
    return transitions[currentState] || [];
  },

  // ---- Validation ----

  /**
   * Validate a block configuration.
   */
  validateBlock: function (block) {
    var errors = [];
    var warnings = [];

    if (!block.name || block.name.trim() === '') {
      errors.push('Block name is required');
    }
    if (block.blockId < 1 || block.blockId > 255) {
      errors.push('Block ID must be 1-255');
    }
    if (block.size < 1 || block.size > 65535) {
      errors.push('Block size must be 1-65535');
    }
    if (block.type === 'dataset' && (block.selectCounter || 0) < 1) {
      warnings.push('Dataset block should have at least 1 data set (selectCounter >= 1)');
    }
    if (block.type === 'dataset' && (block.selectCounter || 0) > 8) {
      warnings.push('Dataset block has many data sets (' + block.selectCounter + ') — verify memory budget');
    }
    if (block.writeCycles < 1) {
      warnings.push('Write cycles should be >= 1');
    }
    if (block.crcType === 'none' && block.type === 'redundant') {
      warnings.push('Redundant blocks typically use CRC for integrity checking');
    }
    if (block.ramBlock && block.ramSize < block.size) {
      errors.push('RAM block size (' + block.ramSize + ') must be >= block size (' + block.size + ')');
    }

    return { errors: errors, warnings: warnings };
  },

  /**
   * Validate a full NvM configuration (all blocks).
   */
  validateConfiguration: function (blocks) {
    var errors = [];
    var warnings = [];
    var usedIds = {};
    var totalSize = 0;

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];

      // Check for duplicate IDs
      if (usedIds[b.blockId]) {
        errors.push('Block "' + b.name + '": Duplicate block ID ' + b.blockId + ' (also used by "' + usedIds[b.blockId] + '")');
      } else {
        usedIds[b.blockId] = b.name;
      }

      // Validate individual block
      var result = this.validateBlock(b);
      for (var e = 0; e < result.errors.length; e++) {
        errors.push('Block "' + b.name + '": ' + result.errors[e]);
      }
      for (var w = 0; w < result.warnings.length; w++) {
        warnings.push('Block "' + b.name + '": ' + result.warnings[w]);
      }

      // Track total size
      var blockSize = b.size + this.crcSize(b.crcType) + 4; // header
      if (b.type === 'redundant') blockSize *= 2;
      if (b.type === 'dataset') blockSize *= Math.max(1, b.selectCounter || 1);
      totalSize += blockSize;
    }

    return {
      errors: errors,
      warnings: warnings,
      stats: {
        totalBlocks: blocks.length,
        nativeBlocks: blocks.filter(function (b) { return b.type === 'native'; }).length,
        redundantBlocks: blocks.filter(function (b) { return b.type === 'redundant'; }).length,
        datasetBlocks: blocks.filter(function (b) { return b.type === 'dataset'; }).length,
        totalSize: totalSize,
      },
    };
  },

  // ---- Utilities ----

  typeBadgeClass: function (type) {
    switch (type) {
      case 'native':    return 'badge badge-native';
      case 'redundant': return 'badge badge-redundant';
      case 'dataset':   return 'badge badge-dataset';
      default:          return 'badge badge-muted';
    }
  },

  typeDescription: function (type) {
    switch (type) {
      case 'native':    return 'Native — single copy in NV memory';
      case 'redundant': return 'Redundant — two copies for fault tolerance';
      case 'dataset':   return 'Dataset — multiple data versions';
      default:          return type;
    }
  },

  strategyLabel: function (strategy) {
    switch (strategy) {
      case 'immediate':  return 'Immediate — write on NvM_WriteBlock call';
      case 'shutdown':   return 'Shutdown — write all at NvM_Shutdown';
      case 'cyclic':     return 'Cyclic — periodic background writes';
      default:           return strategy;
    }
  },

  stateLabel: function (state) {
    switch (state) {
      case 'uninit':     return 'Uninitialized';
      case 'idle':       return 'Idle';
      case 'pending':    return 'Write Pending';
      case 'processing': return 'Processing';
      case 'done':       return 'Done';
      case 'error':      return 'Error';
      default:           return state;
    }
  },

  stateDescription: function (state) {
    switch (state) {
      case 'uninit':     return 'Block not yet initialized';
      case 'idle':       return 'No pending operations';
      case 'pending':    return 'Write request queued, waiting to start';
      case 'processing': return 'NvM job in progress (read/write/erase)';
      case 'done':       return 'Operation completed successfully';
      case 'error':      return 'Operation failed (CRC mismatch, flash error, etc.)';
      default:           return '';
    }
  },

  formatBytes: function (bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  },

  formatAddress: function (addr) {
    return '0x' + (addr >>> 0).toString(16).toUpperCase().padStart(6, '0');
  },
};

window.NvmEngine = NvmEngine;
