// Circuit Flow - Puzzle Game
// モジュールパズルゲーム

// Module definitions - SVG paths for different piece types
const MODULES = {
  straight: {
    name: '直線',
    type: 'straight',
    connections: ['top', 'bottom'],
    svg: `<svg viewBox="0 0 64 64"><rect x="28" y="8" width="8" height="48" fill="currentColor" rx="2"/><circle cx="32" cy="32" r="8" fill="var(--bg-secondary)"/></svg>`,
    rotates: true
  },
  corner: {
    name: 'L字',
    type: 'corner',
    connections: ['right', 'bottom'],
    svg: `<svg viewBox="0 0 64 64"><path d="M56 36V28H36V8H28V28C28 32.4 31.6 36 36 36H56Z" fill="currentColor"/><circle cx="32" cy="32" r="8" fill="var(--bg-secondary)"/></svg>`,
    rotates: true
  },
  tjunction: {
    name: 'T字',
    type: 'tjunction',
    connections: ['top', 'right', 'bottom'],
    svg: `<svg viewBox="0 0 64 64"><path d="M28 28V8H36V28H56V36H36V56H28V36H8V28H28Z" fill="currentColor"/><circle cx="32" cy="32" r="8" fill="var(--bg-secondary)"/></svg>`,
    rotates: true
  },
  cross: {
    name: '十字',
    type: 'cross',
    connections: ['top', 'right', 'bottom', 'left'],
    svg: `<svg viewBox="0 0 64 64"><rect x="28" y="8" width="8" height="48" fill="currentColor" rx="2"/><rect x="8" y="28" width="48" height="8" fill="currentColor" rx="2"/><circle cx="32" cy="32" r="8" fill="var(--bg-secondary)"/></svg>`,
    rotates: false
  }
};

// Level definitions
const LEVELS = [
  {
    id: 1,
    name: 'チュートリアル',
    gridSize: 3,
    input: { x: 0, y: 1 },
    output: { x: 2, y: 1 },
    availableModules: ['straight', 'corner'],
    hint: [[1, 1, 'straight', 0]]
  },
  {
    id: 2,
    name: 'コーナー',
    gridSize: 3,
    input: { x: 0, y: 0 },
    output: { x: 2, y: 2 },
    availableModules: ['straight', 'corner'],
    hint: [[1, 0, 'corner', 1], [1, 1, 'straight', 0], [1, 2, 'corner', 2]]
  },
  {
    id: 3,
    name: 'フォーク',
    gridSize: 4,
    input: { x: 1, y: 0 },
    output: { x: 2, y: 3 },
    availableModules: ['straight', 'corner', 'tjunction'],
    hint: [[1, 1, 'straight', 0], [1, 2, 'corner', 3], [2, 2, 'corner', 0]]
  },
  {
    id: 4,
    name: 'クロスロード',
    gridSize: 4,
    input: { x: 0, y: 1 },
    output: { x: 3, y: 2 },
    availableModules: ['straight', 'corner', 'tjunction', 'cross'],
    hint: [[1, 1, 'corner', 1], [2, 1, 'tjunction', 0], [2, 2, 'straight', 0]]
  },
  {
    id: 5,
    name: 'マスター回路',
    gridSize: 5,
    input: { x: 0, y: 2 },
    output: { x: 4, y: 2 },
    availableModules: ['straight', 'corner', 'cross'],
    hint: [[1, 2, 'straight', 0], [2, 2, 'cross', 0], [3, 2, 'straight', 0]]
  }
];

// Direction mappings
const DIRECTIONS = {
  top: { x: 0, y: -1, opposite: 'bottom' },
  right: { x: 1, y: 0, opposite: 'left' },
  bottom: { x: 0, y: 1, opposite: 'top' },
  left: { x: -1, y: 0, opposite: 'right' }
};

// Rotation: 0=0deg, 1=90deg, 2=180deg, 3=270deg clockwise
function rotateConnections(connections, rotation) {
  const order = ['top', 'right', 'bottom', 'left'];
  const rotated = connections.map(conn => {
    const idx = order.indexOf(conn);
    const newIdx = (idx + rotation) % 4;
    return order[newIdx];
  });
  return rotated;
}

// Game state
let currentLevel = 0;
let placedModules = [];
let draggedModule = null;
let isSimulating = false;

// Service Worker Registration
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js')
    .then(r => console.log('SW registered'))
    .catch(e => console.log('SW error:', e));
}

// Initialize
document.addEventListener('DOMContentLoaded', init);

function init() {
  loadLevel(0);
  
  // Event listeners
  document.getElementById('next-level-btn').addEventListener('click', nextLevel);
  document.getElementById('preview-btn').addEventListener('click', runSimulation);
  document.getElementById('reset-btn').addEventListener('click', resetLevel);
  document.getElementById('hint-btn').addEventListener('click', showHint);
}

function loadLevel(levelIndex) {
  const level = LEVELS[levelIndex];
  currentLevel = levelIndex;
  placedModules = [];
  isSimulating = false;
  
  document.getElementById('level-num').textContent = level.id;
  document.getElementById('clear-modal').classList.add('hidden');
  
  buildGrid(level.gridSize, level.input, level.output);
  buildPalette(level.availableModules);
}

function buildGrid(size, inputPos, outputPos) {
  const grid = document.getElementById('grid');
  grid.innerHTML = '';
  grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
  
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.x = x;
      cell.dataset.y = y;
      
      // Mark input/output
      if (x === inputPos.x && y === inputPos.y) {
        cell.classList.add('input');
        cell.innerHTML = '<span class="cell-label">IN</span>';
      } else if (x === outputPos.x && y === outputPos.y) {
        cell.classList.add('output');
        cell.innerHTML = '<span class="cell-label">OUT</span>';
      }
      
      cell.addEventListener('dragover', handleDragOver);
      cell.addEventListener('dragleave', handleDragLeave);
      cell.addEventListener('drop', handleDrop);
      cell.addEventListener('click', () => handleCellClick(cell));
      
      grid.appendChild(cell);
    }
  }
}

function buildPalette(moduleTypes) {
  const palette = document.getElementById('palette');
  palette.innerHTML = '';
  
  moduleTypes.forEach(type => {
    const module = MODULES[type];
    const item = document.createElement('div');
    item.className = 'palette-item';
    item.dataset.type = type;
    item.innerHTML = `${module.svg}<span class="item-name">${module.name}</span>`;
    
    item.addEventListener('dragstart', (e) => handleDragStart(e, type));
    item.addEventListener('dragend', handleDragEnd);
    item.addEventListener('click', () => selectPaletteItem(type));
    
    palette.appendChild(item);
  });
}

// Drag & Drop
function handleDragStart(e, type) {
  draggedModule = type;
  e.dataTransfer.effectAllowed = 'copy';
}

function handleDragEnd(e) {
  draggedModule = null;
}

function handleDragOver(e) {
  e.preventDefault();
  const cell = e.currentTarget;
  if (!cell.classList.contains('input') && !cell.classList.contains('output')) {
    cell.classList.add('drag-over');
  }
}

function handleDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

function handleDrop(e) {
  e.preventDefault();
  const cell = e.currentTarget;
  cell.classList.remove('drag-over');
  
  if (draggedModule && canPlaceModule(cell)) {
    placeModule(cell, draggedModule, 0);
  }
}

// Click-based placement
let selectedModule = null;

function selectPaletteItem(type) {
  // Deselect all
  document.querySelectorAll('.palette-item').forEach(item => {
    item.classList.remove('selected');
  });
  
  if (selectedModule === type) {
    selectedModule = null;
    return;
  }
  
  // Select new
  selectedModule = type;
  document.querySelectorAll(`[data-type="${type}"]`).forEach(item => {
    item.classList.add('selected');
  });
}

function handleCellClick(cell) {
  if (cell.classList.contains('occupied')) {
    // Toggle rotation or remove
    const x = parseInt(cell.dataset.x);
    const y = parseInt(cell.dataset.y);
    const module = placedModules.find(m => m.x === x && m.y === y);
    
    if (module && MODULES[module.type].rotates) {
      module.rotation = (module.rotation + 1) % 4;
      renderModule(cell, module);
    }
  } else if (selectedModule && canPlaceModule(cell)) {
    placeModule(cell, selectedModule, 0);
  }
}

function canPlaceModule(cell) {
  return !cell.classList.contains('input') && 
         !cell.classList.contains('output');
}

function placeModule(cell, type, rotation) {
  const x = parseInt(cell.dataset.x);
  const y = parseInt(cell.dataset.y);
  
  // Remove existing
  placedModules = placedModules.filter(m => !(m.x === x && m.y === y));
  
  placedModules.push({ x, y, type, rotation });
  cell.classList.add('occupied');
  cell.innerHTML = MODULES[type].svg;
  cell.querySelector('svg').style.transform = `rotate(${rotation * 90}deg)`;
  cell.querySelector('svg').style.color = 'var(--wire-color)';
}

function nextLevel() {
  currentLevel = currentLevel >= LEVELS.length - 1 ? 0 : currentLevel + 1;
  loadLevel(currentLevel);
  document.getElementById('clear-modal').classList.add('hidden');
}

function resetLevel() {
  loadLevel(currentLevel);
  document.getElementById('clear-modal').classList.add('hidden');
}

function showHint() {
  const level = LEVELS[currentLevel];
  const [hx, hy, htype, hrotation] = level.hint[0];
  const cell = document.querySelector(`[data-x="${hx}"][data-y="${hy}"]`);
  if (cell && !cell.classList.contains('occupied')) {
    placeModule(cell, htype, hrotation);
  }
}

function runSimulation() {
  if (isSimulating) return;
  const level = LEVELS[currentLevel];
  const path = checkPath(level);
  if (path) {
    animateSuccess();
  } else {
    animateFailure();
  }
}

function checkPath(level) {
  const { input, output, gridSize } = level;
  const visited = new Set();
  const queue = [{ x: input.x, y: input.y, prevDir: 'left' }];
  
  while (queue.length > 0) {
    const curr = queue.shift();
    const key = `${curr.x},${curr.y}`;
    if (visited.has(key)) continue;
    visited.add(key);
    
    if (curr.x === output.x && curr.y === output.y) {
      return true;
    }
    
    const connections = getCellConnections(curr.x, curr.y, curr.prevDir);
    for (const dir of connections) {
      const next = { x: curr.x + DIRECTIONS[dir].x, y: curr.y + DIRECTIONS[dir].y, prevDir: dir };
      if (next.x >= 0 && next.x < gridSize && next.y >= 0 && next.y < gridSize) {
        queue.push(next);
      }
    }
  }
  return false;
}

function getCellConnections(x, y, fromDir) {
  const module = placedModules.find(m => m.x === x && m.y === y);
  if (!module) return [];
  const moduleData = MODULES[module.type];
  const connections = rotateConnections(moduleData.connections, module.rotation);
  return connections.filter(c => c !== DIRECTIONS[fromDir].opposite);
}

function animateSuccess() {
  const cells = document.querySelectorAll('.cell');
  cells.forEach((cell, i) => {
    setTimeout(() => {
      cell.style.borderColor = 'var(--accent)';
      cell.style.boxShadow = '0 0 20px var(--accent)';
      setTimeout(() => {
        cell.style.borderColor = '';
        cell.style.boxShadow = '';
      }, 500);
    }, i * 50);
  });
  setTimeout(() => {
    document.getElementById('clear-modal').classList.remove('hidden');
  }, 1000);
}

function animateFailure() {
  const grid = document.getElementById('grid');
  grid.style.animation = 'shake 0.5s ease';
  setTimeout(() => { grid.style.animation = ''; }, 500);
}
