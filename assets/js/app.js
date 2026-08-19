/**
 * NvM Planner — Main Application Controller
 *
 * 6 Views:
 *   1. Concept Guide     — NvM architecture, block types, write strategies
 *   2. Block Designer    — Define/edit NvM blocks with all parameters
 *   3. Memory Layout     — Visualize blocks in NV memory with addresses
 *   4. Write Simulator   — Simulate write strategies with timeline
 *   5. Job Queue         — Visualize NvM job queue processing
 *   6. Block Inspector   — CRC calculation, block state, data view
 */

var App = {
  currentView: 'concept',
  sidebarCollapsed: false,
  activePreset: null,

  config: {
    memoryBaseAddr: 0x000000,
    memoryType: 'Flash (Fee)',
    blocks: [],
  },

  // Block editor state
  editingBlock: null,
  editingBlockIdx: -1,

  // Write simulator state
  writeSimStrategy: 'immediate',
  writeSimTimeline: [],

  // Job queue state
  jobQueue: [],
  jobProcessing: false,

  // Inspector state
  inspectorBlockIdx: 0,
  inspectorData: 'AA BB CC DD EE FF 00 11 22 33 44 55 66 77 88 99',
  inspectorCRC: null,

  VIEWS: [
    { id: 'concept',  icon: '\u{1F4D6}', label: 'Concept Guide' },
    { id: 'designer', icon: '\u{1F9EE}', label: 'Block Designer' },
    { id: 'layout',   icon: '\u{1F4BE}', label: 'Memory Layout' },
    { id: 'write',    icon: '\u270F\u{FE0F}', label: 'Write Simulator' },
    { id: 'queue',    icon: '\u{1F4CB}', label: 'Job Queue' },
    { id: 'inspector',icon: '\u{1F50D}', label: 'Block Inspector' },
  ],

  init: function () {
    var theme = Store.getTheme();
    document.documentElement.setAttribute('data-theme', theme);
    this.sidebarCollapsed = Store.get('sidebarCollapsed', false);

    // Load default preset
    var cfg = Presets.cloneConfig('vehicle_config');
    if (cfg) {
      this.config = cfg;
      this.activePreset = 'vehicle_config';
    }

    this.applySidebarState();
    this.renderSidebar();
    this.renderMobileHeader();
    this.renderView();
  },

  // ---- Layout ----

  applySidebarState: function () {
    var app = document.getElementById('app');
    if (this.sidebarCollapsed) app.classList.add('sidebar-collapsed');
    else app.classList.remove('sidebar-collapsed');
  },

  toggleSidebar: function () {
    var app = document.getElementById('app');
    var isMobile = window.matchMedia('(max-width: 768px)').matches;
    if (isMobile) {
      app.classList.toggle('sidebar-open');
    } else {
      this.sidebarCollapsed = !this.sidebarCollapsed;
      Store.set('sidebarCollapsed', this.sidebarCollapsed);
      this.applySidebarState();
      this.renderSidebar();
    }
  },

  toggleTheme: function () {
    var current = Store.getTheme();
    var next = current === 'dark' ? 'light' : 'dark';
    Store.setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    this.renderSidebar();
    this.renderMobileHeader();
    this.renderView();
  },

  switchView: function (view) {
    this.currentView = view;
    var app = document.getElementById('app');
    if (window.matchMedia('(max-width: 768px)').matches) {
      app.classList.remove('sidebar-open');
    }
    this.renderSidebar();
    this.renderView();
  },

  loadPreset: function (id) {
    var cfg = Presets.cloneConfig(id);
    if (!cfg) return;
    this.config = cfg;
    this.activePreset = id;
    this.jobQueue = [];
    this.writeSimTimeline = [];
    this.toast('Loaded: ' + (Presets.getById(id) ? Presets.getById(id).name : id));
    this.renderView();
  },

  // ---- Rendering ----

  renderSidebar: function () {
    var html = '';
    html += '<div class="sidebar-header">';
    html += '<span class="sidebar-logo">\u{1F4BE}</span>';
    html += '<div>';
    html += '<div class="sidebar-title">NvM Planner</div>';
    html += '<div class="sidebar-subtitle">v1.0 \u00B7 AUTOSAR NvM</div>';
    html += '</div>';
    html += '<div class="sidebar-header-actions">';
    html += '<button class="theme-toggle" id="themeToggle" onclick="App.toggleTheme()" title="Toggle theme">';
    html += Store.getTheme() === 'dark' ? '\u{2600}\u{FE0F}' : '\u{1F319}';
    html += '</button>';
    html += '<button class="sidebar-toggle" onclick="App.toggleSidebar()" title="' + (this.sidebarCollapsed ? 'Expand' : 'Collapse') + ' sidebar" id="sidebarToggle">';
    html += this.sidebarCollapsed ? '\u{203A}' : '\u{2039}';
    html += '</button>';
    html += '</div>';
    html += '</div>';

    html += '<div class="sidebar-section">';
    html += '<div class="sidebar-section-title">Views</div>';
    for (var i = 0; i < this.VIEWS.length; i++) {
      var v = this.VIEWS[i];
      html += '<a class="sidebar-item' + (this.currentView === v.id ? ' active' : '') + '" onclick="App.switchView(\'' + v.id + '\')">';
      html += '<span class="sidebar-icon">' + v.icon + '</span>';
      html += '<span>' + v.label + '</span>';
      html += '</a>';
    }
    html += '</div>';

    html += '<div class="sidebar-section">';
    html += '<div class="sidebar-section-title">Presets</div>';
    var presets = Presets.getAll();
    for (var j = 0; j < presets.length; j++) {
      var p = presets[j];
      html += '<a class="sidebar-item' + (this.activePreset === p.id ? ' active' : '') + '" onclick="App.loadPreset(\'' + p.id + '\')">';
      html += '<span class="sidebar-icon">' + p.icon + '</span>';
      html += '<span>' + p.name + '</span>';
      html += '</a>';
    }
    html += '</div>';

    html += '<div class="sidebar-footer">';
    html += '<a class="sidebar-link" href="https://cedric.wang/" target="_blank">cedric.wang</a>';
    html += '</div>';

    document.getElementById('sidebar').innerHTML = html;
  },

  renderMobileHeader: function () {
    var header = document.getElementById('mobileHeader');
    if (!header) return;
    var html = '';
    html += '<button class="sidebar-toggle" onclick="App.toggleSidebar()">\u2630</button>';
    html += '<div class="mobile-header-title">\u{1F4BE} NvM Planner</div>';
    html += '<button class="theme-toggle" onclick="App.toggleTheme()">';
    html += Store.getTheme() === 'dark' ? '\u{2600}\u{FE0F}' : '\u{1F319}';
    html += '</button>';
    header.innerHTML = html;
  },

  renderView: function () {
    var html = '';
    switch (this.currentView) {
      case 'concept':   html = this.renderConcept(); break;
      case 'designer':  html = this.renderDesigner(); break;
      case 'layout':    html = this.renderLayout(); break;
      case 'write':     html = this.renderWriteSim(); break;
      case 'queue':     html = this.renderJobQueue(); break;
      case 'inspector': html = this.renderInspector(); break;
      default:          html = this.renderConcept();
    }
    document.getElementById('main').innerHTML = html;

    // Post-render hooks
    var afterRender = 'afterRender' + this.currentView.charAt(0).toUpperCase() + this.currentView.slice(1);
    if (this[afterRender]) this[afterRender]();
  },

  // ====== VIEW 1: Concept Guide ======

  renderConcept: function () {
    var html = '<div class="main-content">';

    // Welcome banner
    if (!Store.get('welcomeDismissed', false)) {
      html += '<div class="welcome-banner">';
      html += '<div class="welcome-content">';
      html += '<div class="welcome-title">\u{1F4BE} Welcome to NvM Planner</div>';
      html += '<div class="welcome-body">';
      html += '<p>Learn and visualize AUTOSAR NvM (Non-Volatile Memory Manager) — the BSW module that manages persistent data storage.</p>';
      html += '<div class="welcome-steps">';
      html += '<div class="welcome-step"><span class="welcome-step-num">1</span><span>Start with the Concept Guide to understand NvM architecture</span></div>';
      html += '<div class="welcome-step"><span class="welcome-step-num">2</span><span>Use Block Designer to define NvM blocks</span></div>';
      html += '<div class="welcome-step"><span class="welcome-step-num">3</span><span>Visualize memory layout and simulate write strategies</span></div>';
      html += '<div class="welcome-step"><span class="welcome-step-num">4</span><span>Inspect block CRC and state machine</span></div>';
      html += '</div>';
      html += '<button class="btn btn-sm" onclick="App.dismissWelcome()">Got it \u2713</button>';
      html += '</div>';
      html += '</div>';
      html += '</div>';
    }

    html += '<h2>\u{1F4D6} NvM Concept Guide</h2>';
    html += '<p>The AUTOSAR NvM module manages non-volatile data storage — data that survives power cycles, ECU resets, and sleep modes.</p>';

    // === Preset summary card (shows current preset's blocks) ===
    if (this.config.blocks.length > 0) {
      var presetName = this.activePreset ? (Presets.getById(this.activePreset) || {}).name : 'Custom';
      html += '<div class="concept-section">';
      html += '<h3>\u{1F4CB} Current Configuration: ' + this.escape(presetName || 'Custom') + '</h3>';
      html += '<div class="concept-grid">';
      var typeCounts = { native: 0, redundant: 0, dataset: 0 };
      var totalMem = 0;
      for (var bi = 0; bi < this.config.blocks.length; bi++) {
        var blk = this.config.blocks[bi];
        typeCounts[blk.type] = (typeCounts[blk.type] || 0) + 1;
        totalMem += NvmEngine.blockTotalSize(blk);
      }
      html += '<div class="concept-card"><div class="concept-icon">\u{1F4E6}</div><h4>' + this.config.blocks.length + ' Blocks</h4><p>Native: ' + (typeCounts.native||0) + ' \u00B7 Redundant: ' + (typeCounts.redundant||0) + ' \u00B7 Dataset: ' + (typeCounts.dataset||0) + '</p></div>';
      html += '<div class="concept-card"><div class="concept-icon">\u{1F4BE}</div><h4>' + NvmEngine.formatBytes(totalMem) + '</h4><p>Total NV memory required for all blocks (including headers and CRCs).</p></div>';
      var strategyMix = {};
      for (var si = 0; si < this.config.blocks.length; si++) {
        strategyMix[this.config.blocks[si].writeStrategy] = (strategyMix[this.config.blocks[si].writeStrategy]||0) + 1;
      }
      var mixStr = Object.keys(strategyMix).map(function(k){ return k + ': ' + strategyMix[k]; }).join(' \u00B7 ');
      html += '<div class="concept-card"><div class="concept-icon">\u270F\u{FE0F}</div><h4>Write Strategies</h4><p>' + mixStr + '</p></div>';
      html += '</div>';
      // Quick links to relevant views
      html += '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">';
      html += '<button class="btn btn-sm" onclick="App.switchView(\'layout\')">View Memory Layout \u2192</button>';
      html += '<button class="btn btn-sm" onclick="App.switchView(\'write\')">Simulate Writes \u2192</button>';
      html += '<button class="btn btn-sm" onclick="App.switchView(\'inspector\')">Inspect Blocks \u2192</button>';
      html += '</div>';
      html += '</div>';
    }

    // Memory hierarchy
    html += '<div class="concept-section">';
    html += '<h3>\u{1F4E6} Memory Hierarchy</h3>';
    html += '<p>The NvM module sits at the top of a layered architecture:</p>';
    html += '<div class="layer-diagram">';
    html += '<div class="layer-row"><span class="layer-name">NvM</span><span class="layer-desc">Non-Volatile Memory Manager — block management, CRC, write strategies</span></div>';
    html += '<div class="layer-arrow">\u2193</div>';
    html += '<div class="layer-row"><span class="layer-name">MemIf</span><span class="layer-desc">Memory Abstraction Interface — uniform API for Fee/Ea</span></div>';
    html += '<div class="layer-arrow">\u2193</div>';
    html += '<div class="layer-row"><span class="layer-name">Fee / Ea</span><span class="layer-desc">Flash EEPROM Emulation / EEPROM Abstraction</span></div>';
    html += '<div class="layer-arrow">\u2193</div>';
    html += '<div class="layer-row"><span class="layer-name">Fls / Eep</span><span class="layer-desc">Flash / EEPROM Driver — hardware access</span></div>';
    html += '</div>';
    html += '</div>';

    // Block types
    html += '<div class="concept-section">';
    html += '<h3>\u{1F4CB} Block Types</h3>';
    html += '<div class="concept-grid">';
    html += '<div class="concept-card">';
    html += '<div class="concept-icon">\u{1F535}</div>';
    html += '<h4>Native</h4>';
    html += '<p>Single copy in NV memory. Simplest type. No redundancy — if the block is corrupted, data is lost.</p>';
    html += '</div>';
    html += '<div class="concept-card">';
    html += '<div class="concept-icon">\u{1F7E3}</div>';
    html += '<h4>Redundant</h4>';
    html += '<p>Two copies in NV memory. If the primary copy fails CRC, the redundant copy is used. Higher reliability, double memory cost.</p>';
    html += '</div>';
    html += '<div class="concept-card">';
    html += '<div class="concept-icon">\u{1F7E1}</div>';
    html += '<h4>Dataset</h4>';
    html += '<p>Multiple data versions (selection counter). Used for adaptive data, calibration sets, or multi-configuration scenarios.</p>';
    html += '</div>';
    html += '</div>';
    html += '</div>';

    // Write strategies
    html += '<div class="concept-section">';
    html += '<h3>\u270F\u{FE0F} Write Strategies</h3>';
    html += '<div class="concept-grid">';
    html += '<div class="concept-card">';
    html += '<div class="concept-icon">\u26A1</div>';
    html += '<h4>Immediate</h4>';
    html += '<p>Write to NV memory immediately on NvM_WriteBlock() call. Highest data integrity, highest flash wear.</p>';
    html += '</div>';
    html += '<div class="concept-card">';
    html += '<div class="concept-icon">\u{1F6D1}</div>';
    html += '<h4>Shutdown</h4>';
    html += '<p>Defer writes until NvM_Shutdown(). Blocks are buffered in RAM during operation, then flushed at shutdown. Lowest flash wear, risk of data loss on sudden power-off.</p>';
    html += '</div>';
    html += '<div class="concept-card">';
    html += '<div class="concept-icon">\u{1F501}</div>';
    html += '<h4>Cyclic</h4>';
    html += '<p>Periodic background writes at configured intervals. Balanced approach — limits flash wear while bounding data loss to one cycle.</p>';
    html += '</div>';
    html += '</div>';
    html += '</div>';

    // CRC
    html += '<div class="concept-section">';
    html += '<h3>\u{1F501} CRC Protection</h3>';
    html += '<p>Each block includes a CRC (Cyclic Redundancy Check) value to detect data corruption:</p>';
    html += '<div class="concept-grid">';
    html += '<div class="concept-card"><div class="concept-icon">8</div><h4>CRC8</h4><p>1-byte CRC. Suitable for small blocks (\u2264 15 bytes). Polynomial: 0x07.</p></div>';
    html += '<div class="concept-card"><div class="concept-icon">16</div><h4>CRC16</h4><p>2-byte CRC. Standard for most blocks. CRC-CCITT, polynomial: 0x1021.</p></div>';
    html += '<div class="concept-card"><div class="concept-icon">32</div><h4>CRC32</h4><p>4-byte CRC. For large or critical blocks. Polynomial: 0xEDB88320.</p></div>';
    html += '</div>';
    html += '</div>';

    // Block lifecycle
    html += '<div class="concept-section">';
    html += '<h3>\u{1F504} Block Lifecycle</h3>';
    html += '<p>NvM blocks follow a state machine for asynchronous operations:</p>';
    html += '<div class="state-grid">';
    var states = ['uninit', 'idle', 'pending', 'processing', 'done', 'error'];
    for (var s = 0; s < states.length; s++) {
      html += '<div class="state-card">';
      html += '<div class="state-name">' + NvmEngine.stateLabel(states[s]) + '</div>';
      html += '<div class="state-desc">' + NvmEngine.stateDescription(states[s]) + '</div>';
      html += '</div>';
    }
    html += '</div>';
    html += '<p>Key transitions: uninit \u2192 idle (init), idle \u2192 pending (write request), pending \u2192 processing (job start), processing \u2192 done/error (complete).</p>';
    html += '</div>';

    html += '</div>';
    return html;
  },

  dismissWelcome: function () {
    Store.set('welcomeDismissed', true);
    this.renderView();
  },

  afterRenderConcept: function () {},

  // ====== VIEW 2: Block Designer ======

  renderDesigner: function () {
    var html = '<div class="main-content">';
    html += '<h2>\u{1F9EE} Block Designer</h2>';
    html += '<p>Define NvM blocks with type, size, CRC, and write strategy. Click a block to edit or add a new one.</p>';

    // Quick actions
    html += '<div class="quick-actions">';
    html += '<button class="btn btn-primary" onclick="App.addBlock()">+ Add Block</button>';
    html += '<button class="btn" onclick="App.loadPreset(\'empty\')">Clear All</button>';
    html += '</div>';

    // Block list
    html += '<div style="margin-top:16px">';
    html += '<h3>Blocks (' + this.config.blocks.length + ')</h3>';

    if (this.config.blocks.length === 0) {
      html += '<div class="empty-state">No blocks defined. Click "Add Block" to start.</div>';
    } else {
      // Legend
      html += '<div class="legend">';
      html += '<div class="legend-item"><div class="legend-swatch" style="background:var(--block-native)"></div>Native</div>';
      html += '<div class="legend-item"><div class="legend-swatch" style="background:var(--block-redundant)"></div>Redundant</div>';
      html += '<div class="legend-item"><div class="legend-swatch" style="background:var(--block-dataset)"></div>Dataset</div>';
      html += '</div>';

      for (var i = 0; i < this.config.blocks.length; i++) {
        var b = this.config.blocks[i];
        html += '<div class="block-list-card" onclick="App.editBlock(' + i + ')">';
        html += '<div class="legend-swatch" style="background:var(--block-' + b.type + ');width:24px;height:24px"></div>';
        html += '<div class="block-list-info">';
        html += '<div class="block-list-name">[' + b.blockId + '] ' + b.name + '</div>';
        html += '<div class="block-list-meta">' + b.type + ' \u00B7 ' + b.size + 'B \u00B7 ' + b.crcType + ' \u00B7 ' + b.writeStrategy + '</div>';
        html += '</div>';
        html += '<div class="block-list-actions">';
        html += '<button class="btn btn-sm" onclick="event.stopPropagation();App.editBlock(' + i + ')">Edit</button>';
        html += '<button class="btn btn-sm btn-danger" onclick="event.stopPropagation();App.deleteBlock(' + i + ')">Del</button>';
        html += '</div>';
        html += '</div>';
      }
    }
    html += '</div>';

    // Block editor
    html += '<div id="blockEditor"></div>';

    html += '</div>';
    return html;
  },

  afterRenderDesigner: function () {},

  addBlock: function () {
    var newBlock = NvmEngine.defineBlock({
      blockId: this.config.blocks.length + 1,
      name: 'NewBlock',
    });
    this.config.blocks.push(newBlock);
    this.editingBlock = newBlock;
    this.editingBlockIdx = this.config.blocks.length - 1;
    this.renderView();
    this.showBlockEditor();
  },

  editBlock: function (idx) {
    this.editingBlockIdx = idx;
    this.editingBlock = JSON.parse(JSON.stringify(this.config.blocks[idx]));
    this.showBlockEditor();
  },

  deleteBlock: function (idx) {
    var name = this.config.blocks[idx] ? this.config.blocks[idx].name : '';
    this.config.blocks.splice(idx, 1);
    this.toast('Deleted: ' + name);
    this.renderView();
  },

  showBlockEditor: function () {
    var b = this.editingBlock;
    if (!b) return;
    var container = document.getElementById('blockEditor');
    if (!container) return;

    var html = '<div class="modal-overlay" onclick="App.closeBlockEditor(event)">';
    html += '<div class="modal-card" onclick="event.stopPropagation()">';
    html += '<div class="modal-header">';
    html += '<h3>' + (this.editingBlockIdx >= 0 ? 'Edit' : 'Add') + ' Block</h3>';
    html += '<button class="modal-close" onclick="App.closeBlockEditor()">\u00D7</button>';
    html += '</div>';
    html += '<div class="modal-body">';

    html += '<div class="form-grid form-row-2">';
    html += '<div><label>Block Name</label><input id="blkName" value="' + b.name + '"></div>';
    html += '<div><label>Block ID (1-255)</label><input id="blkId" type="number" min="1" max="255" value="' + b.blockId + '"></div>';
    html += '</div>';

    html += '<div class="form-grid form-row-3">';
    html += '<div><label>Block Type</label><select id="blkType">';
    html += '<option value="native"' + (b.type==='native'?' selected':'') + '>Native</option>';
    html += '<option value="redundant"' + (b.type==='redundant'?' selected':'') + '>Redundant</option>';
    html += '<option value="dataset"' + (b.type==='dataset'?' selected':'') + '>Dataset</option>';
    html += '</select></div>';
    html += '<div><label>CRC Type</label><select id="blkCrc">';
    html += '<option value="none"' + (b.crcType==='none'?' selected':'') + '>None</option>';
    html += '<option value="crc8"' + (b.crcType==='crc8'?' selected':'') + '>CRC8 (1B)</option>';
    html += '<option value="crc16"' + (b.crcType==='crc16'?' selected':'') + '>CRC16 (2B)</option>';
    html += '<option value="crc32"' + (b.crcType==='crc32'?' selected':'') + '>CRC32 (4B)</option>';
    html += '</select></div>';
    html += '<div><label>Write Strategy</label><select id="blkStrategy">';
    html += '<option value="immediate"' + (b.writeStrategy==='immediate'?' selected':'') + '>Immediate</option>';
    html += '<option value="shutdown"' + (b.writeStrategy==='shutdown'?' selected':'') + '>Shutdown</option>';
    html += '<option value="cyclic"' + (b.writeStrategy==='cyclic'?' selected':'') + '>Cyclic</option>';
    html += '</select></div>';
    html += '</div>';

    html += '<div class="form-grid form-row-3">';
    html += '<div><label>Block Size (bytes)</label><input id="blkSize" type="number" min="1" max="65535" value="' + b.size + '"></div>';
    html += '<div><label>RAM Size</label><input id="blkRamSize" type="number" min="1" value="' + b.ramSize + '"></div>';
    html += '<div><label>Write Cycles</label><input id="blkCycles" type="number" min="1" value="' + b.writeCycles + '"></div>';
    html += '</div>';

    if (b.type === 'dataset') {
      html += '<div><label>Select Counter (number of datasets)</label><input id="blkSelect" type="number" min="1" max="8" value="' + (b.selectCounter || 1) + '"></div>';
    }

    // Validation preview
    var validation = NvmEngine.validateBlock(b);
    if (validation.errors.length > 0 || validation.warnings.length > 0) {
      html += '<div style="margin-top:12px">';
      for (var e = 0; e < validation.errors.length; e++) {
        html += '<div class="text-error" style="font-size:12px">\u2717 ' + validation.errors[e] + '</div>';
      }
      for (var w = 0; w < validation.warnings.length; w++) {
        html += '<div class="text-warning" style="font-size:12px">\u26A0 ' + validation.warnings[w] + '</div>';
      }
      html += '</div>';
    }

    html += '</div>';
    html += '<div class="modal-footer">';
    html += '<button class="btn" onclick="App.closeBlockEditor()">Cancel</button>';
    html += '<button class="btn btn-primary" onclick="App.saveBlock()">Save</button>';
    html += '</div>';
    html += '</div>';
    html += '</div>';

    container.innerHTML = html;
  },

  closeBlockEditor: function (event) {
    if (event && event.target !== event.currentTarget) return;
    var container = document.getElementById('blockEditor');
    if (container) container.innerHTML = '';
    this.editingBlock = null;
  },

  saveBlock: function () {
    var b = this.editingBlock;
    if (!b) return;

    b.name = document.getElementById('blkName').value || 'Block';
    b.blockId = parseInt(document.getElementById('blkId').value) || 1;
    b.type = document.getElementById('blkType').value;
    b.crcType = document.getElementById('blkCrc').value;
    b.writeStrategy = document.getElementById('blkStrategy').value;
    b.size = parseInt(document.getElementById('blkSize').value) || 1;
    b.ramSize = parseInt(document.getElementById('blkRamSize').value) || b.size;
    b.writeCycles = parseInt(document.getElementById('blkCycles').value) || 10000;

    var selectEl = document.getElementById('blkSelect');
    if (selectEl) b.selectCounter = parseInt(selectEl.value) || 1;

    var validation = NvmEngine.validateBlock(b);
    if (validation.errors.length > 0) {
      this.toast('Error: ' + validation.errors[0]);
      return;
    }

    if (this.editingBlockIdx >= 0 && this.editingBlockIdx < this.config.blocks.length) {
      this.config.blocks[this.editingBlockIdx] = b;
    } else {
      this.config.blocks.push(b);
    }

    this.editingBlock = null;
    this.closeBlockEditor();
    this.renderView();
    this.toast('Block saved: ' + b.name);
  },

  // ====== VIEW 3: Memory Layout ======

  renderLayout: function () {
    var html = '<div class="main-content">';
    html += '<h2>\u{1F4BE} Memory Layout</h2>';
    html += '<p>Visualize how NvM blocks are laid out in non-volatile memory.</p>';

    // Memory config
    html += '<div class="form-grid form-row-3" style="margin-bottom:16px">';
    html += '<div><label>Memory Type</label><input value="' + this.config.memoryType + '" onchange="App.updateMemoryType(this.value)"></div>';
    html += '<div><label>Base Address</label><input value="0x' + this.config.memoryBaseAddr.toString(16).toUpperCase().padStart(6, '0') + '" onchange="App.updateBaseAddr(this.value)"></div>';
    html += '<div><label>Block Count</label><input value="' + this.config.blocks.length + '" readonly></div>';
    html += '</div>';

    // Calculate layout
    var layout = NvmEngine.calculateLayout(this.config.blocks, this.config.memoryBaseAddr);

    // Summary stats
    html += '<div class="memory-summary">';
    html += '<div class="memory-stat"><div class="memory-stat-value">' + NvmEngine.formatBytes(layout.totalSize) + '</div><div class="memory-stat-label">Total NV Memory</div></div>';
    html += '<div class="memory-stat"><div class="memory-stat-value">' + this.config.blocks.length + '</div><div class="memory-stat-label">Blocks</div></div>';
    html += '<div class="memory-stat"><div class="memory-stat-value">' + NvmEngine.formatAddress(this.config.memoryBaseAddr) + '</div><div class="memory-stat-label">Start</div></div>';
    html += '<div class="memory-stat"><div class="memory-stat-value">' + NvmEngine.formatAddress(layout.endAddr) + '</div><div class="memory-stat-label">End</div></div>';
    html += '</div>';

    // Block type legend
    html += '<div class="legend">';
    html += '<div class="legend-item"><div class="legend-swatch" style="background:var(--block-native)"></div>Native</div>';
    html += '<div class="legend-item"><div class="legend-swatch" style="background:var(--block-redundant)"></div>Redundant</div>';
    html += '<div class="legend-item"><div class="legend-swatch" style="background:var(--block-dataset)"></div>Dataset</div>';
    html += '</div>';

    // Memory map
    if (layout.blocks.length === 0) {
      html += '<div class="empty-state">No blocks to display. Add blocks in the Block Designer.</div>';
    } else {
      html += '<div class="memory-map">';
      html += '<div class="memory-header"><span>Memory Map</span><span>' + NvmEngine.formatBytes(layout.totalSize) + '</span></div>';

      var maxBarWidth = 300;
      var maxSize = 0;
      for (var i = 0; i < layout.blocks.length; i++) {
        if (layout.blocks[i].totalSize > maxSize) maxSize = layout.blocks[i].totalSize;
      }

      for (var j = 0; j < layout.blocks.length; j++) {
        var lb = layout.blocks[j];
        var b = lb.block;
        var barWidth = Math.max(40, (lb.totalSize / maxSize) * maxBarWidth);
        var colorVar = 'var(--block-' + b.type + ')';

        html += '<div class="memory-block">';
        html += '<div class="memory-block-bar" style="width:' + barWidth + 'px;background:' + colorVar + '">' + b.size + 'B</div>';
        html += '<div class="memory-block-info">';
        html += '<div class="memory-block-name">[' + b.blockId + '] ' + b.name + ' <span class="' + NvmEngine.typeBadgeClass(b.type) + '">' + b.type + '</span></div>';
        html += '<div class="memory-block-addr">' + NvmEngine.formatAddress(lb.baseAddr) + ' \u2014 ' + NvmEngine.formatAddress(lb.endAddr) + '</div>';
        html += '</div>';
        html += '<div class="memory-block-size">' + NvmEngine.formatBytes(lb.totalSize) + '</div>';
        html += '</div>';
      }
      html += '</div>';
    }

    // Detailed address table
    if (layout.blocks.length > 0) {
      html += '<h3 style="margin-top:20px">Detailed Layout</h3>';
      html += '<div class="table-container">';
      html += '<table class="data-table">';
      html += '<tr><th>ID</th><th>Name</th><th>Type</th><th>Data Addr</th><th>CRC Addr</th><th>Total Size</th><th>Segments</th></tr>';
      for (var k = 0; k < layout.blocks.length; k++) {
        var lb2 = layout.blocks[k];
        var b2 = lb2.block;
        var firstSeg = lb2.segments[0];
        html += '<tr>';
        html += '<td class="mono">' + b2.blockId + '</td>';
        html += '<td>' + b2.name + '</td>';
        html += '<td><span class="' + NvmEngine.typeBadgeClass(b2.type) + '">' + b2.type + '</span></td>';
        html += '<td class="mono">' + NvmEngine.formatAddress(firstSeg.addr) + '</td>';
        html += '<td class="mono">' + (firstSeg.crcSize > 0 ? NvmEngine.formatAddress(firstSeg.crcAddr) : '\u2014') + '</td>';
        html += '<td class="mono">' + NvmEngine.formatBytes(lb2.totalSize) + '</td>';
        html += '<td class="mono">' + lb2.segments.length + '</td>';
        html += '</tr>';
      }
      html += '</table>';
      html += '</div>';
    }

    html += '</div>';
    return html;
  },

  afterRenderLayout: function () {},

  updateMemoryType: function (val) {
    this.config.memoryType = val;
  },

  updateBaseAddr: function (val) {
    var addr = parseInt(val.replace(/^0x/i, ''), 16);
    if (!isNaN(addr)) {
      this.config.memoryBaseAddr = addr;
      this.renderView();
    }
  },

  // ====== VIEW 4: Write Simulator ======

  renderWriteSim: function () {
    var html = '<div class="main-content">';
    html += '<h2>\u270F\u{FE0F} Write Strategy Simulator</h2>';
    html += '<p>Simulate how blocks are written to NV memory under different write strategies. Watch the timeline animate in real-time.</p>';

    // Flash Wear Calculator (always visible)
    html += '<div class="card" style="margin-bottom:16px;padding:16px;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--bg-card)">';
    html += '<h3 style="margin-bottom:8px">\u{1F4A1} Flash Wear Estimator</h3>';
    html += '<div class="form-grid form-row-3" style="align-items:end">';
    html += '<div><label>Writes per hour</label><input type="number" id="wearWritesPerHour" value="' + (this.wearWritesPerHour || 10) + '" min="0" onchange="App.updateWearCalc()"></div>';
    html += '<div><label>Operating hours/day</label><input type="number" id="wearHoursPerDay" value="' + (this.wearHoursPerDay || 24) + '" min="1" max="24" onchange="App.updateWearCalc()"></div>';
    html += '<div><label>Flash endurance (cycles)</label><input type="number" id="wearEndurance" value="' + (this.wearEndurance || 100000) + '" min="1000" onchange="App.updateWearCalc()"></div>';
    html += '</div>';
    var wph = this.wearWritesPerHour || 10;
    var hpd = this.wearHoursPerDay || 24;
    var endu = this.wearEndurance || 100000;
    var writesPerDay = wph * hpd;
    var daysToWear = Math.floor(endu / writesPerDay);
    var yearsToWear = (daysToWear / 365).toFixed(1);
    html += '<div style="margin-top:12px;display:flex;gap:16px;flex-wrap:wrap">';
    html += '<div style="padding:8px 12px;background:var(--brand-light);border-radius:var(--radius);font-size:13px"><strong>' + writesPerDay + '</strong> writes/day</div>';
    html += '<div style="padding:8px 12px;background:var(--warning-light);border-radius:var(--radius);font-size:13px">Flash wear in <strong>' + daysToWear + '</strong> days (' + yearsToWear + ' years)</div>';
    html += '</div>';
    html += '</div>';

    html += '<div class="write-sim-layout">';

    // Left: Strategy selector
    html += '<div class="write-sim-panel">';
    html += '<h3>Write Strategy</h3>';
    html += '<div class="write-strategy-list">';
    var strategies = ['immediate', 'shutdown', 'cyclic'];
    for (var i = 0; i < strategies.length; i++) {
      html += '<div class="write-strategy-item' + (this.writeSimStrategy === strategies[i] ? ' active' : '') + '" onclick="App.setWriteStrategy(\'' + strategies[i] + '\')">';
      html += '<span style="font-size:20px">' + ['\u26A1', '\u{1F6D1}', '\u{1F501}'][i] + '</span>';
      html += '<div><div style="font-weight:600;font-size:13px">' + strategies[i].charAt(0).toUpperCase() + strategies[i].slice(1) + '</div>';
      html += '<div style="font-size:11px;color:var(--text-muted)">' + NvmEngine.strategyLabel(strategies[i]) + '</div></div>';
      html += '</div>';
    }
    html += '</div>';

    // Blocks to simulate
    html += '<h4 style="margin-top:16px">Blocks (' + this.config.blocks.length + ')</h4>';
    if (this.config.blocks.length === 0) {
      html += '<div class="empty-state">No blocks to simulate.</div>';
    } else {
      html += '<div style="font-size:12px;color:var(--text-muted)">';
      for (var j = 0; j < this.config.blocks.length; j++) {
        var b = this.config.blocks[j];
        html += '<div style="padding:4px 0">\u2022 [' + b.blockId + '] ' + b.name + ' (' + b.size + 'B, ' + b.writeStrategy + ')</div>';
      }
      html += '</div>';
    }

    html += '<button class="btn btn-primary" style="margin-top:12px" onclick="App.runWriteSimAnimated()">\u25B6 Run Simulation</button>';
    html += '<button class="btn" style="margin-top:8px" onclick="App.resetWriteSim()">Reset</button>';
    html += '</div>';

    // Right: Timeline (animated)
    html += '<div class="write-sim-panel">';
    html += '<h3>Timeline</h3>';
    html += '<div id="writeSimTimeline" style="min-height:200px">';
    if (this.writeSimTimeline.length === 0) {
      html += '<div class="empty-state">Click "Run Simulation" to see the animated write timeline.</div>';
    } else {
      html += '<div class="timeline" id="timelineContainer">';
      for (var t = 0; t < this.writeSimTimeline.length; t++) {
        var ev = this.writeSimTimeline[t];
        html += '<div class="timeline-event ' + ev.type + '" data-idx="' + t + '" style="opacity:0;transform:translateX(-10px);transition:opacity 300ms,transform 300ms">';
        html += '<span class="timeline-time">t=' + ev.time + '</span>';
        html += '<span>' + ev.description + '</span>';
        html += '</div>';
      }
      html += '</div>';

      // Summary
      var writes = this.writeSimTimeline.filter(function (e) { return e.type === 'write'; }).length;
      html += '<div style="margin-top:12px;font-size:12px;color:var(--text-muted)">';
      html += 'Total write operations: ' + writes + ' | Total time: ' + this.writeSimTimeline[this.writeSimTimeline.length - 1].time + ' units';
      html += '</div>';
    }
    html += '</div>';
    html += '</div>';

    html += '</div>'; // write-sim-layout
    html += '</div>';
    return html;
  },

  afterRenderWrite: function () {
    // Animate timeline events if they exist
    if (this.writeSimTimeline.length > 0) {
      this.animateTimeline();
    }
  },

  animateTimeline: function () {
    var events = document.querySelectorAll('#timelineContainer .timeline-event');
    for (var i = 0; i < events.length; i++) {
      (function (idx) {
        setTimeout(function () {
          if (events[idx]) {
            events[idx].style.opacity = '1';
            events[idx].style.transform = 'translateX(0)';
          }
        }, idx * 150);
      })(i);
    }
  },

  runWriteSimAnimated: function () {
    this.writeSimTimeline = NvmEngine.simulateWriteStrategy(
      this.config.blocks, this.writeSimStrategy, 500
    );
    this.renderView();
    this.toast('Simulation complete: ' + this.writeSimTimeline.length + ' events');
  },

  resetWriteSim: function () {
    this.writeSimTimeline = [];
    this.renderView();
  },

  updateWearCalc: function () {
    var wph = document.getElementById('wearWritesPerHour');
    var hpd = document.getElementById('wearHoursPerDay');
    var endu = document.getElementById('wearEndurance');
    if (wph) this.wearWritesPerHour = parseInt(wph.value) || 0;
    if (hpd) this.wearHoursPerDay = parseInt(hpd.value) || 1;
    if (endu) this.wearEndurance = parseInt(endu.value) || 100000;
    this.renderView();
  },

  runWriteSim: function () {
    this.writeSimTimeline = NvmEngine.simulateWriteStrategy(
      this.config.blocks, this.writeSimStrategy, 500
    );
    this.renderView();
    this.toast('Simulation complete: ' + this.writeSimTimeline.length + ' events');
  },

  // ====== VIEW 5: Job Queue ======

  renderJobQueue: function () {
    var html = '<div class="main-content">';
    html += '<h2>\u{1F4CB} Job Queue Simulator</h2>';
    html += '<p>NvM processes read/write/erase operations as asynchronous jobs. Simulate the queue here.</p>';

    // Controls
    html += '<div class="quick-actions">';
    html += '<button class="btn btn-primary" onclick="App.generateJobs()">Generate Jobs</button>';
    html += '<button class="btn" onclick="App.processOneJob()" ' + (this.jobQueue.length === 0 ? 'disabled' : '') + '>Process Next</button>';
    html += '<button class="btn" onclick="App.processAllJobs()" ' + (this.jobQueue.length === 0 ? 'disabled' : '') + '>Process All</button>';
    html += '<button class="btn btn-danger" onclick="App.clearJobs()">Clear Queue</button>';
    html += '</div>';

    // Queue display
    html += '<div style="margin-top:16px">';
    if (this.jobQueue.length === 0) {
      html += '<div class="empty-state">No jobs in queue. Click "Generate Jobs" to create read/write operations for all blocks.</div>';
    } else {
      html += '<div class="queue-container">';
      for (var i = 0; i < this.jobQueue.length; i++) {
        var job = this.jobQueue[i];
        var statusIcon = job.status === 'done' ? '\u2705' : job.status === 'processing' ? '\u{23F3}' : '\u23F8';
        html += '<div class="job-item ' + job.status + '">';
        html += '<span class="job-id">#' + job.jobId + '</span>';
        html += '<span class="job-type ' + (job.type === 'write' ? 'text-error' : job.type === 'read' ? 'text-success' : '') + '">' + job.type.toUpperCase() + '</span>';
        html += '<span class="job-block">[' + job.blockId + '] ' + job.blockName + '</span>';
        html += '<span class="job-status">' + statusIcon + ' ' + job.status + '</span>';
        html += '</div>';
      }
      html += '</div>';

      // Stats
      var pending = this.jobQueue.filter(function (j) { return j.status === 'pending'; }).length;
      var processing = this.jobQueue.filter(function (j) { return j.status === 'processing'; }).length;
      var done = this.jobQueue.filter(function (j) { return j.status === 'done'; }).length;
      html += '<div style="margin-top:12px;font-size:12px;color:var(--text-muted)">';
      html += 'Pending: ' + pending + ' | Processing: ' + processing + ' | Done: ' + done;
      html += '</div>';
    }
    html += '</div>';

    html += '</div>';
    return html;
  },

  afterRenderQueue: function () {
    // Auto-generate jobs if blocks exist and queue is empty
    if (this.config.blocks.length > 0 && this.jobQueue.length === 0) {
      this.generateJobs();
    }
  },

  generateJobs: function () {
    var ops = [];
    for (var i = 0; i < this.config.blocks.length; i++) {
      var b = this.config.blocks[i];
      // Alternate read and write jobs
      ops.push({ type: 'read',  blockId: b.blockId, blockName: b.name });
      ops.push({ type: 'write', blockId: b.blockId, blockName: b.name });
    }
    this.jobQueue = NvmEngine.createJobQueue(ops);
    this.renderView();
    this.toast('Generated ' + this.jobQueue.length + ' jobs');
  },

  processOneJob: function () {
    var result = NvmEngine.processNextJob(this.jobQueue);
    this.jobQueue = result.queue;
    this.renderView();
    if (result.currentJob) {
      this.toast('Processing: ' + result.currentJob.type + ' [' + result.currentJob.blockName + ']');
    } else {
      this.toast('All jobs complete');
    }
  },

  processAllJobs: function () {
    this.jobQueue = NvmEngine.completeAllJobs(this.jobQueue);
    this.renderView();
    this.toast('All jobs processed');
  },

  clearJobs: function () {
    this.jobQueue = [];
    this.renderView();
  },

  // ====== VIEW 6: Block Inspector ======

  renderInspector: function () {
    var html = '<div class="main-content">';
    html += '<h2>\u{1F50D} Block Inspector</h2>';
    html += '<p>Inspect block details, calculate CRC, and view block state.</p>';

    if (this.config.blocks.length === 0) {
      html += '<div class="empty-state">No blocks to inspect. Add blocks in the Block Designer.</div>';
      html += '</div>';
      return html;
    }

    // Block selector
    html += '<div class="form-grid form-row-2" style="margin-bottom:16px">';
    html += '<div><label>Select Block</label><select id="inspectorSelect" onchange="App.selectInspectorBlock(this.value)">';
    for (var i = 0; i < this.config.blocks.length; i++) {
      var b = this.config.blocks[i];
      html += '<option value="' + i + '"' + (i === this.inspectorBlockIdx ? ' selected' : '') + '>[' + b.blockId + '] ' + b.name + '</option>';
    }
    html += '</select></div>';
    html += '<div><label>Block State</label><select id="inspectorState" onchange="App.setInspectorState(this.value)">';
    var states = ['uninit', 'idle', 'pending', 'processing', 'done', 'error'];
    for (var s = 0; s < states.length; s++) {
      html += '<option value="' + states[s] + '"' + (this.inspectorState === states[s] ? ' selected' : '') + '>' + NvmEngine.stateLabel(states[s]) + '</option>';
    }
    html += '</select></div>';
    html += '</div>';

    var block = this.config.blocks[this.inspectorBlockIdx];

    html += '<div class="inspector-grid">';

    // Left: Block info
    html += '<div class="inspector-panel">';
    html += '<h3>Block Information</h3>';
    html += '<div style="display:flex;flex-direction:column;gap:8px">';
    html += '<div style="display:flex;justify-content:space-between"><span class="text-muted">Block ID</span><span class="mono">' + block.blockId + '</span></div>';
    html += '<div style="display:flex;justify-content:space-between"><span class="text-muted">Name</span><span class="mono">' + block.name + '</span></div>';
    html += '<div style="display:flex;justify-content:space-between"><span class="text-muted">Type</span><span class="' + NvmEngine.typeBadgeClass(block.type) + '">' + block.type + '</span></div>';
    html += '<div style="display:flex;justify-content:space-between"><span class="text-muted">Size</span><span class="mono">' + block.size + ' B</span></div>';
    html += '<div style="display:flex;justify-content:space-between"><span class="text-muted">CRC Type</span><span class="mono">' + block.crcType + ' (' + NvmEngine.crcSize(block.crcType) + 'B)</span></div>';
    html += '<div style="display:flex;justify-content:space-between"><span class="text-muted">Write Strategy</span><span class="mono">' + block.writeStrategy + '</span></div>';
    html += '<div style="display:flex;justify-content:space-between"><span class="text-muted">RAM Block</span><span class="mono">' + (block.ramBlock ? block.ramSize + ' B' : 'None') + '</span></div>';
    html += '<div style="display:flex;justify-content:space-between"><span class="text-muted">Write Cycles</span><span class="mono">' + block.writeCycles + '</span></div>';
    html += '</div>';

    // State machine
    html += '<h4 style="margin-top:16px">Block State Machine</h4>';
    html += '<div class="state-grid">';
    var allStates = ['uninit', 'idle', 'pending', 'processing', 'done', 'error'];
    for (var st = 0; st < allStates.length; st++) {
      var isActive = this.inspectorState === allStates[st];
      var cls = 'state-card' + (isActive ? ' active' : '') + (allStates[st] === 'error' ? ' error' : '');
      html += '<div class="' + cls + '">';
      html += '<div class="state-name">' + NvmEngine.stateLabel(allStates[st]) + '</div>';
      html += '</div>';
    }
    html += '</div>';
    html += '<p style="font-size:11px;color:var(--text-muted)">' + NvmEngine.stateDescription(this.inspectorState || 'idle') + '</p>';

    // Valid transitions
    var transitions = NvmEngine.validTransitions(this.inspectorState || 'idle');
    if (transitions.length > 0) {
      html += '<div style="margin-top:8px"><span class="text-muted" style="font-size:11px">Valid transitions:</span> ';
      for (var tr = 0; tr < transitions.length; tr++) {
        html += '<code>' + transitions[tr] + '</code> ';
      }
      html += '</div>';
    }

    html += '</div>';

    // Right: CRC calculator
    html += '<div class="inspector-panel">';
    html += '<h3>CRC Calculator</h3>';
    html += '<p style="font-size:12px">Enter hex data to calculate CRC for this block:</p>';

    html += '<div><label>Block Data (hex)</label>';
    html += '<textarea id="inspectorData" rows="4" oninput="App.updateInspectorData(this.value)">' + this.inspectorData + '</textarea>';
    html += '</div>';

    html += '<button class="btn btn-primary" style="margin-top:8px" onclick="App.calculateInspectorCRC()">Calculate CRC</button>';

    if (this.inspectorCRC !== null) {
      html += '<div style="margin-top:12px">';
      html += '<div class="text-muted" style="font-size:11px;margin-bottom:4px">Calculated CRC (' + block.crcType + '):</div>';
      html += '<div class="crc-display">' + NvmEngine.formatCRC(this.inspectorCRC, block.crcType) + '</div>';
      html += '</div>';
    }

    // Memory layout for this block
    html += '<h4 style="margin-top:16px">Memory Layout</h4>';
    var layout = NvmEngine.calculateLayout([block], 0);
    var lb = layout.blocks[0];
    html += '<div style="font-size:12px">';
    html += '<div style="padding:4px 0">\u2022 Header: 4B</div>';
    html += '<div style="padding:4px 0">\u2022 Data: ' + block.size + 'B</div>';
    html += '<div style="padding:4px 0">\u2022 CRC: ' + NvmEngine.crcSize(block.crcType) + 'B (' + block.crcType + ')</div>';
    if (block.type === 'redundant') {
      html += '<div style="padding:4px 0">\u2022 Redundant copy: ' + (4 + block.size + NvmEngine.crcSize(block.crcType)) + 'B</div>';
    }
    if (block.type === 'dataset') {
      html += '<div style="padding:4px 0">\u2022 Data sets: ' + (block.selectCounter || 1) + ' \u00D7 ' + (4 + block.size + NvmEngine.crcSize(block.crcType)) + 'B</div>';
    }
    html += '<div style="padding:8px 0;font-weight:600">\u2022 Total: ' + NvmEngine.formatBytes(lb.totalSize) + '</div>';
    html += '</div>';

    html += '</div>'; // inspector-panel
    html += '</div>'; // inspector-grid

    html += '</div>';
    return html;
  },

  afterRenderInspector: function () {},

  selectInspectorBlock: function (idx) {
    this.inspectorBlockIdx = parseInt(idx) || 0;
    this.inspectorCRC = null;
    this.renderView();
  },

  setInspectorState: function (state) {
    this.inspectorState = state;
    this.renderView();
  },

  updateInspectorData: function (val) {
    this.inspectorData = val;
  },

  calculateInspectorCRC: function () {
    var block = this.config.blocks[this.inspectorBlockIdx];
    if (!block) return;
    var bytes = this.parseHex(this.inspectorData);
    if (!bytes || bytes.length === 0) {
      this.toast('Invalid hex data');
      return;
    }
    this.inspectorCRC = NvmEngine.calculateCRC(block, bytes);
    this.renderView();
    this.toast('CRC calculated: ' + NvmEngine.formatCRC(this.inspectorCRC, block.crcType));
  },

  parseHex: function (hex) {
    if (!hex) return null;
    var clean = hex.replace(/[^0-9A-Fa-f]/g, '');
    if (clean.length % 2 !== 0) return null;
    if (clean.length === 0) return null;
    var bytes = [];
    for (var i = 0; i < clean.length; i += 2) {
      bytes.push(parseInt(clean.substr(i, 2), 16));
    }
    return bytes;
  },

  // ---- Utilities ----

  toast: function (msg) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<span>\u2705 ' + this.escape(msg) + '</span>';
    document.body.appendChild(t);
    setTimeout(function () {
      t.style.opacity = '0';
      t.style.transition = '300ms';
      setTimeout(function () { t.remove(); }, 300);
    }, 2500);
  },

  escape: function (s) {
    var d = document.createElement('div');
    d.textContent = String(s != null ? s : '');
    return d.innerHTML;
  },
};

// Initialize inspector state if not set
if (!App.inspectorState) App.inspectorState = 'idle';

window.App = App;
