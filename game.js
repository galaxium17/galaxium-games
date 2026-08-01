/* ==========================================
   WILDERNESS PIONEER - TOP-DOWN SURVIVAL
   game.js - Complete Implementation
   ========================================== */

window.__frameCount = 0;

const GameState = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER'
};

let currentGameState = GameState.PLAYING;

// Constants & Configurations
const CHUNK_SIZE = 16;
const TILE_SIZE = 32;
const WORLD_SEED = Math.floor(Math.random() * 100000);
const DAY_DURATION_SEC = 240; // 4 minutes total cycle

const ItemID = {
  WOOD: 'WOOD',
  STONE: 'STONE',
  IRON_ORE: 'IRON_ORE',
  BERRIES: 'BERRIES',
  SEEDS: 'SEEDS',
  FIBER: 'FIBER',
  RAW_MEAT: 'RAW_MEAT',
  COOKED_MEAT: 'COOKED_MEAT',
  WOODEN_CLUB: 'WOODEN_CLUB',
  STONE_AXE: 'STONE_AXE',
  STONE_PICKAXE: 'STONE_PICKAXE',
  IRON_SWORD: 'IRON_SWORD',
  CAMPFIRE: 'CAMPFIRE',
  TORCH: 'TORCH',
  CHEST: 'CHEST',
  FURNACE: 'FURNACE',
  WALL_WOOD: 'WALL_WOOD',
  DOOR_WOOD: 'DOOR_WOOD',
  WORKBENCH: 'WORKBENCH'
};

const ItemMeta = {
  [ItemID.WOOD]: { name: 'Wood', category: 'materials', icon: '🪵' },
  [ItemID.STONE]: { name: 'Stone', category: 'materials', icon: '🪨' },
  [ItemID.IRON_ORE]: { name: 'Iron Ore', category: 'materials', icon: '⛏️' },
  [ItemID.BERRIES]: { name: 'Berries', category: 'survival', icon: '🫐', heal: 5, hunger: 15 },
  [ItemID.SEEDS]: { name: 'Seeds', category: 'materials', icon: '🌱' },
  [ItemID.FIBER]: { name: 'Fiber', category: 'materials', icon: '🌿' },
  [ItemID.RAW_MEAT]: { name: 'Raw Meat', category: 'survival', icon: '🥩', hunger: 20 },
  [ItemID.COOKED_MEAT]: { name: 'Cooked Meat', category: 'survival', icon: '🍖', heal: 15, hunger: 45 },
  [ItemID.WOODEN_CLUB]: { name: 'Wooden Club', category: 'combat', icon: '🏏', damage: 15 },
  [ItemID.STONE_AXE]: { name: 'Stone Axe', category: 'tools', icon: '🪓', damage: 20 },
  [ItemID.STONE_PICKAXE]: { name: 'Stone Pickaxe', category: 'tools', icon: '⛏️', damage: 18 },
  [ItemID.IRON_SWORD]: { name: 'Iron Sword', category: 'combat', icon: '🗡️', damage: 35 },
  [ItemID.CAMPFIRE]: { name: 'Campfire', category: 'survival', icon: '🔥' },
  [ItemID.TORCH]: { name: 'Torch', category: 'survival', icon: '🔦' },
  [ItemID.CHEST]: { name: 'Chest', category: 'building', icon: '📦' },
  [ItemID.FURNACE]: { name: 'Furnace', category: 'building', icon: '🧱' },
  [ItemID.WALL_WOOD]: { name: 'Wood Wall', category: 'building', icon: '🪵' },
  [ItemID.DOOR_WOOD]: { name: 'Wood Door', category: 'building', icon: '🚪' },
  [ItemID.WORKBENCH]: { name: 'Workbench', category: 'building', icon: '🛠️' }
};

const CraftingRecipes = [
  { id: ItemID.STONE_AXE, name: 'Stone Axe', category: 'tools', station: null, reqs: [{ id: ItemID.WOOD, count: 3 }, { id: ItemID.STONE, count: 3 }] },
  { id: ItemID.STONE_PICKAXE, name: 'Stone Pickaxe', category: 'tools', station: null, reqs: [{ id: ItemID.WOOD, count: 3 }, { id: ItemID.STONE, count: 4 }] },
  { id: ItemID.WOODEN_CLUB, name: 'Wooden Club', category: 'combat', station: null, reqs: [{ id: ItemID.WOOD, count: 5 }] },
  { id: ItemID.IRON_SWORD, name: 'Iron Sword', category: 'combat', station: ItemID.WORKBENCH, reqs: [{ id: ItemID.WOOD, count: 5 }, { id: ItemID.IRON_ORE, count: 5 }] },
  { id: ItemID.CAMPFIRE, name: 'Campfire', category: 'survival', station: null, reqs: [{ id: ItemID.WOOD, count: 5 }, { id: ItemID.STONE, count: 5 }] },
  { id: ItemID.TORCH, name: 'Torch', category: 'survival', station: null, reqs: [{ id: ItemID.WOOD, count: 2 }, { id: ItemID.FIBER, count: 2 }] },
  { id: ItemID.WORKBENCH, name: 'Workbench', category: 'building', station: null, reqs: [{ id: ItemID.WOOD, count: 10 }] },
  { id: ItemID.CHEST, name: 'Chest', category: 'building', station: ItemID.WORKBENCH, reqs: [{ id: ItemID.WOOD, count: 12 }] },
  { id: ItemID.WALL_WOOD, name: 'Wood Wall', category: 'building', station: ItemID.WORKBENCH, reqs: [{ id: ItemID.WOOD, count: 4 }] }
];

// Canvas Setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const lightCanvas = document.getElementById('light-canvas');
const lightCtx = lightCanvas ? lightCanvas.getContext('2d') : null;

function resizeCanvas() {
  if (canvas) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  if (lightCanvas) {
    lightCanvas.width = window.innerWidth;
    lightCanvas.height = window.innerHeight;
  }
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Simplex / Noise Generator
const SimpleNoise = (() => {
  const p = new Uint8Array(512);
  const permutation = [151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,
    190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,
    68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,
    143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,
    3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,
    213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,
    104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,
    106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,
    156,180
  ];
  for (let i = 0; i < 256; i++) {
    p[i] = permutation[i];
    p[256 + i] = permutation[i];
  }
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(t, a, b) { return a + t * (b - a); }
  function grad(hash, x, y) {
    let h = hash & 7;
    let u = h < 4 ? x : y;
    let v = h < 4 ? y : x;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }
  return {
    noise(x, y) {
      let X = Math.floor(x) & 255;
      let Y = Math.floor(y) & 255;
      x -= Math.floor(x);
      y -= Math.floor(y);
      let u = fade(x);
      let v = fade(y);
      let A = p[X] + Y, B = p[X + 1] + Y;
      return lerp(v, lerp(u, grad(p[A], x, y), grad(p[B], x - 1, y)),
                     lerp(u, grad(p[A + 1], x, y - 1), grad(p[B + 1], x - 1, y - 1)));
    }
  };
})();

// World State & Chunks
const activeChunks = new Map();
const placedStructures = [];
const entities = [];
const droppedItems = [];
const particles = [];

const player = {
  x: 0,
  y: 0,
  radius: 14,
  speed: 3.2,
  sprintMultiplier: 1.6,
  angle: 0,
  health: 100,
  maxHealth: 100,
  hunger: 100,
  maxHunger: 100,
  stamina: 100,
  maxStamina: 100,
  isSprinting: false,
  isAttacking: false,
  attackCooldown: 0,
  inventory: Array(24).fill(null),
  hotbar: Array(8).fill(null),
  selectedHotbarIdx: 0,
  armor: { head: null, body: null, weapon: null }
};

let gameTime = 480; // 08:00 AM in minutes
let dayCounter = 1;
let selectedCraftCategory = 'all';
let activeRecipe = null;
let activeChest = null;
let statsDays = 0;
let statsResources = 0;
let statsKills = 0;

// Initialization & Starter items
function initGameWorld() {
  activeChunks.clear();
  placedStructures.length = 0;
  entities.length = 0;
  droppedItems.length = 0;

  player.x = 0;
  player.y = 0;
  player.health = 100;
  player.hunger = 100;
  player.stamina = 100;
  player.inventory.fill(null);
  player.hotbar.fill(null);

  player.hotbar[0] = { id: ItemID.STONE_AXE, count: 1, durability: 50 };
  player.hotbar[1] = { id: ItemID.TORCH, count: 5 };
  player.inventory[0] = { id: ItemID.WOOD, count: 15 };
  player.inventory[1] = { id: ItemID.STONE, count: 10 };

  // Spawn initial wildlife
  for (let i = 0; i < 10; i++) {
    entities.push({
      type: 'rabbit',
      x: (Math.random() - 0.5) * 1000,
      y: (Math.random() - 0.5) * 1000,
      radius: 10,
      health: 20,
      maxHealth: 20,
      speed: 1.5,
      state: 'wander',
      timer: 0
    });
  }

  statsDays = 1;
  statsResources = 0;
  statsKills = 0;
}

// Chunk Generation
function getChunkKey(cx, cy) {
  return `${cx},${cy}`;
}

function getChunk(cx, cy) {
  const key = getChunkKey(cx, cy);
  if (activeChunks.has(key)) return activeChunks.get(key);

  const chunk = {
    cx, cy,
    tiles: [],
    nodes: []
  };

  for (let ty = 0; ty < CHUNK_SIZE; ty++) {
    const row = [];
    for (let tx = 0; tx < CHUNK_SIZE; tx++) {
      const wx = cx * CHUNK_SIZE + tx;
      const wy = cy * CHUNK_SIZE + ty;
      
      const n1 = SimpleNoise.noise((wx + WORLD_SEED) * 0.05, (wy + WORLD_SEED) * 0.05);
      const moisture = SimpleNoise.noise((wx - WORLD_SEED) * 0.03, (wy - WORLD_SEED) * 0.03);
      
      let tileType = 'grass';
      if (n1 > 0.45) {
        tileType = 'rock';
      } else if (n1 < -0.2) {
        tileType = 'dirt';
      }
      row.push(tileType);

      // Deterministic resource spawning
      const resNoise = SimpleNoise.noise(wx * 0.2, wy * 0.2);
      if (resNoise > 0.65 && tileType !== 'rock') {
        chunk.nodes.push({
          type: 'tree',
          x: wx * TILE_SIZE + 16,
          y: wy * TILE_SIZE + 16,
          hp: 40, maxHp: 40, radius: 18
        });
      } else if (resNoise < -0.65 && tileType === 'rock') {
        chunk.nodes.push({
          type: 'boulder',
          x: wx * TILE_SIZE + 16,
          y: wy * TILE_SIZE + 16,
          hp: 60, maxHp: 60, radius: 14
        });
      } else if (resNoise > 0.5 && resNoise < 0.55) {
        chunk.nodes.push({
          type: 'bush',
          x: wx * TILE_SIZE + 16,
          y: wy * TILE_SIZE + 16,
          hp: 10, maxHp: 10, radius: 10, hasBerries: true
        });
      }
    }
    chunk.tiles.push(row);
  }

  activeChunks.set(key, chunk);
  return chunk;
}

// Input Controls & Tracking
const keys = {};
const mouse = { x: 0, y: 0, worldX: 0, worldY: 0, down: false };

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code >= 'Digit1' && e.code <= 'Digit8') {
    player.selectedHotbarIdx = parseInt(e.code.replace('Digit', '')) - 1;
    updateHUD();
  }
  if (e.code === 'KeyE' || e.code === 'KeyI') {
    toggleInventoryModal();
  }
  if (e.code === 'Escape') {
    togglePauseModal();
  }
});

window.addEventListener('keyup', e => {
  keys[e.code] = false;
});

if (canvas) {
  canvas.addEventListener('mousemove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.worldX = mouse.x - canvas.width / 2 + player.x;
    mouse.worldY = mouse.y - canvas.height / 2 + player.y;
  });

  canvas.addEventListener('mousedown', e => {
    if (currentGameState !== GameState.PLAYING) return;
    if (e.button === 0) {
      mouse.down = true;
      performPlayerAttack();
    } else if (e.button === 2) {
      e.preventDefault();
      tryPlaceStructure();
    }
  });

  canvas.addEventListener('mouseup', e => {
    if (e.button === 0) mouse.down = false;
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
}

// Combat & Actions
function performPlayerAttack() {
  if (player.attackCooldown > 0) return;
  player.attackCooldown = 15;
  player.isAttacking = true;
  setTimeout(() => player.isAttacking = false, 150);

  // Check entities attack
  for (let i = entities.length - 1; i >= 0; i--) {
    let en = entities[i];
    let d = Math.hypot(en.x - player.x, en.y - player.y);
    if (d < 45) {
      en.health -= 25;
      spawnParticles(en.x, en.y, '#ff4444', 6);
      if (en.health <= 0) {
        statsKills++;
        droppedItems.push({ x: en.x, y: en.y, id: ItemID.RAW_MEAT, count: 1 });
        entities.splice(i, 1);
      }
    }
  }

  // Check resource nodes attack
  const pChunkX = Math.floor(player.x / (CHUNK_SIZE * TILE_SIZE));
  const pChunkY = Math.floor(player.y / (CHUNK_SIZE * TILE_SIZE));
  
  for (let cx = pChunkX - 1; cx <= pChunkX + 1; cx++) {
    for (let cy = pChunkY - 1; cy <= pChunkY + 1; cy++) {
      let chunk = getChunk(cx, cy);
      chunk.nodes.forEach(node => {
        let d = Math.hypot(node.x - player.x, node.y - player.y);
        if (d < 50) {
          if (node.type === 'bush' && node.hasBerries) {
            node.hasBerries = false;
            addItem({ id: ItemID.BERRIES, count: 2 });
            statsResources += 2;
            return;
          }
          node.hp -= 20;
          spawnParticles(node.x, node.y, '#8b5a2b', 5);
          if (node.hp <= 0) {
            if (node.type === 'tree') {
              addItem({ id: ItemID.WOOD, count: 4 });
              addItem({ id: ItemID.SEEDS, count: 1 });
              statsResources += 5;
            } else if (node.type === 'boulder') {
              addItem({ id: ItemID.STONE, count: 3 });
              statsResources += 3;
            }
          }
        }
      });
      chunk.nodes = chunk.nodes.filter(n => n.hp > 0);
    }
  }
}

// Building System
function tryPlaceStructure() {
  const item = player.hotbar[player.selectedHotbarIdx];
  if (!item || !['CAMPFIRE', 'TORCH', 'CHEST', 'WORKBENCH', 'WALL_WOOD'].includes(item.id)) return;

  const gridX = Math.floor(mouse.worldX / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;
  const gridY = Math.floor(mouse.worldY / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;

  if (Math.hypot(gridX - player.x, gridY - player.y) > 120) return;

  placedStructures.push({
    id: 'struct_' + Math.random(),
    type: item.id,
    x: gridX,
    y: gridY,
    hp: 100, maxHp: 100,
    inventory: item.id === 'CHEST' ? Array(16).fill(null) : null
  });

  item.count--;
  if (item.count <= 0) player.hotbar[player.selectedHotbarIdx] = null;
  updateHUD();
}

// Inventory & Items
function addItem(newItem) {
  for (let slot of player.hotbar) {
    if (slot && slot.id === newItem.id && slot.count < 99) {
      slot.count += newItem.count;
      updateHUD();
      return true;
    }
  }
  for (let slot of player.inventory) {
    if (slot && slot.id === newItem.id && slot.count < 99) {
      slot.count += newItem.count;
      updateHUD();
      return true;
    }
  }
  for (let i = 0; i < player.hotbar.length; i++) {
    if (!player.hotbar[i]) {
      player.hotbar[i] = { ...newItem };
      updateHUD();
      return true;
    }
  }
  for (let i = 0; i < player.inventory.length; i++) {
    if (!player.inventory[i]) {
      player.inventory[i] = { ...newItem };
      updateHUD();
      return true;
    }
  }
  droppedItems.push({ x: player.x, y: player.y, id: newItem.id, count: newItem.count });
  return false;
}

// Game Physics & Loop
function gameLoop() {
  window.__frameCount++;

  if (currentGameState === GameState.PLAYING) {
    updateGame();
  }

  render();
  requestAnimationFrame(gameLoop);
}

function updateGame() {
  // Time progression
  gameTime += 0.25;
  if (gameTime >= 1440) {
    gameTime = 0;
    dayCounter++;
    statsDays++;
  }

  // Hunger & Health decay
  if (window.__frameCount % 300 === 0) {
    player.hunger = Math.max(0, player.hunger - 1);
    if (player.hunger <= 0) {
      player.health = Math.max(0, player.health - 3);
    }
  }

  // Movement
  let mx = 0, my = 0;
  if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) my += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

  player.isSprinting = keys['ShiftLeft'] && player.stamina > 2 && (mx !== 0 || my !== 0);
  let speed = player.speed * (player.isSprinting ? player.sprintMultiplier : 1.0);

  if (player.isSprinting) {
    player.stamina = Math.max(0, player.stamina - 0.4);
  } else if (player.stamina < player.maxStamina) {
    player.stamina = Math.min(player.maxStamina, player.stamina + 0.2);
  }

  if (mx !== 0 || my !== 0) {
    let len = Math.hypot(mx, my);
    player.x += (mx / len) * speed;
    player.y += (my / len) * speed;
  }

  if (canvas) {
    player.angle = Math.atan2(mouse.y - canvas.height / 2, mouse.x - canvas.width / 2);
  }
  if (player.attackCooldown > 0) player.attackCooldown--;

  // Pick up dropped items
  for (let i = droppedItems.length - 1; i >= 0; i--) {
    let di = droppedItems[i];
    if (Math.hypot(di.x - player.x, di.y - player.y) < 30) {
      addItem({ id: di.id, count: di.count });
      statsResources += di.count;
      droppedItems.splice(i, 1);
    }
  }

  // AI Entities update
  entities.forEach(en => {
    let d = Math.hypot(player.x - en.x, player.y - en.y);
    if (d < 300) {
      let a = Math.atan2(player.y - en.y, player.x - en.x);
      en.x += Math.cos(a) * en.speed * (en.type === 'wolf' ? 1.0 : 0.6);
      en.y += Math.sin(a) * en.speed * (en.type === 'wolf' ? 1.0 : 0.6);
      if (en.type === 'wolf' && d < 25) {
        player.health = Math.max(0, player.health - 0.2);
      }
    }
  });

  // Night enemies spawn
  let isNight = gameTime > 1140 || gameTime < 360;
  if (isNight && Math.random() < 0.02 && entities.filter(e => e.type === 'wolf').length < 6) {
    let angle = Math.random() * Math.PI * 2;
    entities.push({
      type: 'wolf',
      x: player.x + Math.cos(angle) * 600,
      y: player.y + Math.sin(angle) * 600,
      radius: 14,
      health: 40, maxHealth: 40,
      speed: 2.2
    });
  }

  if (player.health <= 0) {
    currentGameState = GameState.GAME_OVER;
    const gameOverScreen = document.getElementById('game-over-screen');
    if (gameOverScreen) gameOverScreen.classList.remove('hidden');
    const statDays = document.getElementById('stat-days');
    if (statDays) statDays.textContent = statsDays;
    const statRes = document.getElementById('stat-resources');
    if (statRes) statRes.textContent = statsResources;
    const statKills = document.getElementById('stat-kills');
    if (statKills) statKills.textContent = statsKills;
  }

  updateHUD();
}

// Rendering Engine
function render() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  const camX = canvas.width / 2 - player.x;
  const camY = canvas.height / 2 - player.y;
  ctx.translate(camX, camY);

  // Render Chunks in Viewport
  const pChunkX = Math.floor(player.x / (CHUNK_SIZE * TILE_SIZE));
  const pChunkY = Math.floor(player.y / (CHUNK_SIZE * TILE_SIZE));

  for (let cx = pChunkX - 2; cx <= pChunkX + 2; cx++) {
    for (let cy = pChunkY - 2; cy <= pChunkY + 2; cy++) {
      let chunk = getChunk(cx, cy);
      for (let ty = 0; ty < CHUNK_SIZE; ty++) {
        for (let tx = 0; tx < CHUNK_SIZE; tx++) {
          let wx = (cx * CHUNK_SIZE + tx) * TILE_SIZE;
          let wy = (cy * CHUNK_SIZE + ty) * TILE_SIZE;
          let ttype = chunk.tiles[ty][tx];
          ctx.fillStyle = ttype === 'rock' ? '#5a6e57' : (ttype === 'dirt' ? '#6b5134' : '#32612d');
          ctx.fillRect(wx, wy, TILE_SIZE, TILE_SIZE);
        }
      }

      // Render Nodes
      chunk.nodes.forEach(node => {
        if (node.type === 'tree') {
          ctx.fillStyle = '#22521e';
          ctx.beginPath(); ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#4a2f13'; ctx.fillRect(node.x - 4, node.y - 4, 8, 12);
        } else if (node.type === 'boulder') {
          ctx.fillStyle = '#6e7a76';
          ctx.beginPath(); ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2); ctx.fill();
        } else if (node.type === 'bush') {
          ctx.fillStyle = '#2d682c';
          ctx.beginPath(); ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2); ctx.fill();
          if (node.hasBerries) {
            ctx.fillStyle = '#8b0000';
            ctx.beginPath(); ctx.arc(node.x - 3, node.y - 3, 3, 0, Math.PI * 2); ctx.fill();
          }
        }
      });
    }
  }

  // Render Placed Structures
  placedStructures.forEach(st => {
    ctx.fillStyle = st.type === 'CAMPFIRE' ? '#ff6600' : '#8b5a2b';
    ctx.fillRect(st.x - 14, st.y - 14, 28, 28);
    if (st.type === 'CAMPFIRE') {
      ctx.fillStyle = '#ffcc00';
      ctx.beginPath(); ctx.arc(st.x, st.y, 8 + Math.sin(window.__frameCount * 0.2) * 2, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Render Dropped Items
  droppedItems.forEach(di => {
    ctx.fillStyle = '#ffd700';
    ctx.beginPath(); ctx.arc(di.x, di.y, 6, 0, Math.PI * 2); ctx.fill();
  });

  // Render Entities
  entities.forEach(en => {
    ctx.fillStyle = en.type === 'wolf' ? '#333333' : '#a0522d';
    ctx.beginPath(); ctx.arc(en.x, en.y, en.radius, 0, Math.PI * 2); ctx.fill();
  });

  // Render Player
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  ctx.fillStyle = '#2980b9';
  ctx.beginPath(); ctx.arc(0, 0, player.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d35400';
  ctx.fillRect(8, -6, 12, 4);
  ctx.restore();

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx; p.y += p.vy; p.alpha -= 0.04;
    if (p.alpha <= 0) { particles.splice(i, 1); continue; }
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.alpha;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0;
  }

  ctx.restore();

  renderLightingLayer();
}

function renderLightingLayer() {
  if (!lightCtx || !lightCanvas) return;
  lightCtx.clearRect(0, 0, lightCanvas.width, lightCanvas.height);

  let alpha = 0;
  if (gameTime >= 1140 || gameTime <= 360) alpha = 0.88;
  else if (gameTime > 1020 && gameTime < 1140) alpha = ((gameTime - 1020) / 120) * 0.88;
  else if (gameTime > 360 && gameTime < 480) alpha = (1 - ((gameTime - 360) / 120)) * 0.88;

  if (alpha > 0) {
    lightCtx.fillStyle = `rgba(5, 8, 15, ${alpha})`;
    lightCtx.fillRect(0, 0, lightCanvas.width, lightCanvas.height);

    lightCtx.globalCompositeOperation = 'destination-out';
    
    // Player light if holding torch
    const activeItem = player.hotbar[player.selectedHotbarIdx];
    const hasTorch = activeItem && activeItem.id === ItemID.TORCH;
    const pScreenX = lightCanvas.width / 2;
    const pScreenY = lightCanvas.height / 2;

    let pGrad = lightCtx.createRadialGradient(pScreenX, pScreenY, 10, pScreenX, pScreenY, hasTorch ? 180 : 80);
    pGrad.addColorStop(0, 'rgba(0,0,0,1)');
    pGrad.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = pGrad;
    lightCtx.beginPath();
    lightCtx.arc(pScreenX, pScreenY, hasTorch ? 180 : 80, 0, Math.PI * 2);
    lightCtx.fill();

    // Campfires light
    placedStructures.forEach(st => {
      if (st.type === 'CAMPFIRE') {
        const sScreenX = st.x - player.x + lightCanvas.width / 2;
        const sScreenY = st.y - player.y + lightCanvas.height / 2;
        let cGrad = lightCtx.createRadialGradient(sScreenX, sScreenY, 15, sScreenX, sScreenY, 220);
        cGrad.addColorStop(0, 'rgba(0,0,0,1)');
        cGrad.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = cGrad;
        lightCtx.beginPath();
        lightCtx.arc(sScreenX, sScreenY, 220, 0, Math.PI * 2);
        lightCtx.fill();
      }
    });

    lightCtx.globalCompositeOperation = 'source-over';
  }
}

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, alpha: 1.0, color
    });
  }
}

// HUD & UI Synchronization
function updateHUD() {
  const hpFill = document.getElementById('hp-bar-fill');
  const hpText = document.getElementById('hp-text');
  if (hpFill) hpFill.style.width = `${(player.health / player.maxHealth) * 100}%`;
  if (hpText) hpText.textContent = `HP: ${Math.ceil(player.health)}/${player.maxHealth}`;

  const hungerFill = document.getElementById('hunger-bar-fill');
  const hungerText = document.getElementById('hunger-text');
  if (hungerFill) hungerFill.style.width = `${(player.hunger / player.maxHunger) * 100}%`;
  if (hungerText) hungerText.textContent = `Hunger: ${Math.ceil(player.hunger)}/${player.maxHunger}`;

  const staminaFill = document.getElementById('stamina-bar-fill');
  const staminaText = document.getElementById('stamina-text');
  if (staminaFill) staminaFill.style.width = `${(player.stamina / player.maxStamina) * 100}%`;
  if (staminaText) staminaText.textContent = `Stamina: ${Math.ceil(player.stamina)}/${player.maxStamina}`;

  let hours = Math.floor(gameTime / 60);
  let mins = Math.floor(gameTime % 60);
  let ampm = hours >= 12 ? 'PM' : 'AM';
  const timeText = document.getElementById('time-text');
  if (timeText) {
    timeText.textContent = `Day ${dayCounter} - ${String(hours % 12 || 12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
  }

  // Hotbar sync
  for (let i = 0; i < 8; i++) {
    const slotEl = document.querySelector(`.hotbar-slot[data-slot="${i}"]`);
    if (slotEl) {
      if (i === player.selectedHotbarIdx) slotEl.classList.add('active');
      else slotEl.classList.remove('active');

      const item = player.hotbar[i];
      const iconEl = slotEl.querySelector('.slot-icon');
      const countEl = slotEl.querySelector('.slot-count');
      if (iconEl && countEl) {
        if (item && ItemMeta[item.id]) {
          iconEl.textContent = ItemMeta[item.id].icon;
          countEl.textContent = item.count > 1 ? item.count : '';
        } else {
          iconEl.textContent = '';
          countEl.textContent = '';
        }
      }
    }
  }
}

function updateInventoryUI() {
  const invSlots = document.querySelectorAll('.inv-slot');
  invSlots.forEach((slot, idx) => {
    const item = player.inventory[idx];
    if (item && ItemMeta[item.id]) {
      slot.innerHTML = `<span class="item-icon">${ItemMeta[item.id].icon}</span><span class="item-count">${item.count > 1 ? item.count : ''}</span>`;
    } else {
      slot.innerHTML = '';
    }
  });

  const workbenchStatus = document.getElementById('workbench-status');
  if (workbenchStatus) {
    let nearWorkbench = placedStructures.some(st => st.type === 'WORKBENCH' && Math.hypot(st.x - player.x, st.y - player.y) < 120);
    workbenchStatus.textContent = `Workbench nearby: ${nearWorkbench ? 'Yes' : 'No'}`;
  }
}

function renderCraftingRecipes() {
  const listEl = document.getElementById('recipe-list');
  if (!listEl) return;
  listEl.innerHTML = '';

  let nearWorkbench = placedStructures.some(st => st.type === 'WORKBENCH' && Math.hypot(st.x - player.x, st.y - player.y) < 120);

  CraftingRecipes.forEach(recipe => {
    if (selectedCraftCategory !== 'all' && recipe.category !== selectedCraftCategory) return;
    
    let canCraft = true;
    recipe.reqs.forEach(req => {
      if (countPlayerItem(req.id) < req.count) canCraft = false;
    });
    if (recipe.station === ItemID.WORKBENCH && !nearWorkbench) canCraft = false;

    const card = document.createElement('div');
    card.className = `recipe-card ${canCraft ? 'craftable' : 'missing'} ${activeRecipe && activeRecipe.id === recipe.id ? 'selected' : ''}`;
    let meta = ItemMeta[recipe.id];
    card.innerHTML = `<span class="recipe-icon">${meta ? meta.icon : '📦'}</span><div class="recipe-info"><span class="recipe-title">${recipe.name}</span></div>`;
    card.addEventListener('click', () => {
      activeRecipe = recipe;
      showRecipeDetails(recipe);
      renderCraftingRecipes();
    });
    listEl.appendChild(card);
  });
}

function showRecipeDetails(recipe) {
  const detailsEl = document.getElementById('recipe-detail');
  if (!detailsEl) return;
  detailsEl.classList.remove('hidden');
  document.getElementById('detail-title').textContent = recipe.name;
  document.getElementById('detail-desc').textContent = `Crafting station: ${recipe.station || 'Player Hand'}`;
  
  let reqHtml = '<b>Requirements:</b><br>';
  recipe.reqs.forEach(req => {
    let count = countPlayerItem(req.id);
    let color = count >= req.count ? 'green' : 'red';
    reqHtml += `<span style="color:${color}">${req.id}: ${count}/${req.count}</span><br>`;
  });
  document.getElementById('detail-ingredients').innerHTML = reqHtml;
}

function countPlayerItem(id) {
  let total = 0;
  player.inventory.forEach(i => { if (i && i.id === id) total += i.count; });
  player.hotbar.forEach(i => { if (i && i.id === id) total += i.count; });
  return total;
}

function craftActiveRecipe(multiplier = 1) {
  if (!activeRecipe) return;
  let nearWorkbench = placedStructures.some(st => st.type === 'WORKBENCH' && Math.hypot(st.x - player.x, st.y - player.y) < 120);
  if (activeRecipe.station === ItemID.WORKBENCH && !nearWorkbench) return;

  for (let req of activeRecipe.reqs) {
    if (countPlayerItem(req.id) < req.count * multiplier) return;
  }

  activeRecipe.reqs.forEach(req => {
    let rem = req.count * multiplier;
    [...player.inventory, ...player.hotbar].forEach(item => {
      if (item && item.id === req.id && rem > 0) {
        let take = Math.min(item.count, rem);
        item.count -= take;
        rem -= take;
      }
    });
  });

  player.inventory.forEach((it, idx) => { if (it && it.count <= 0) player.inventory[idx] = null; });
  player.hotbar.forEach((it, idx) => { if (it && it.count <= 0) player.hotbar[idx] = null; });

  addItem({ id: activeRecipe.id, count: multiplier });
  updateInventoryUI();
  showRecipeDetails(activeRecipe);
}

function toggleInventoryModal() {
  const modal = document.getElementById('inventory-modal');
  if (!modal) return;
  modal.classList.toggle('hidden');
  if (!modal.classList.contains('hidden')) {
    currentGameState = GameState.PAUSED;
    updateInventoryUI();
    renderCraftingRecipes();
  } else {
    currentGameState = GameState.PLAYING;
  }
}

function togglePauseModal() {
  const modal = document.getElementById('pause-modal');
  if (!modal) return;
  modal.classList.toggle('hidden');
  if (!modal.classList.contains('hidden')) {
    currentGameState = GameState.PAUSED;
  } else {
    currentGameState = GameState.PLAYING;
  }
}

function closeAllModals() {
  document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
  currentGameState = GameState.PLAYING;
}

// Initialization & Event Binding
document.addEventListener('DOMContentLoaded', () => {
  initGameWorld();

  const closeInvBtn = document.getElementById('close-inventory-btn');
  if (closeInvBtn) closeInvBtn.addEventListener('click', toggleInventoryModal);

  const btnCraft1 = document.getElementById('btn-craft-1');
  if (btnCraft1) btnCraft1.addEventListener('click', () => craftActiveRecipe(1));

  const btnCraftAll = document.getElementById('btn-craft-all');
  if (btnCraftAll) btnCraftAll.addEventListener('click', () => craftActiveRecipe(5));

  const resumeBtn = document.getElementById('resume-btn');
  if (resumeBtn) resumeBtn.addEventListener('click', togglePauseModal);

  const saveBtn = document.getElementById('save-btn');
  if (saveBtn) saveBtn.addEventListener('click', () => {
    localStorage.setItem('WILDERNESS_PIONEER_SAVE', JSON.stringify({ player, gameTime, dayCounter, placedStructures }));
    alert('Game Saved Successfully!');
  });

  const restartBtn = document.getElementById('restart-btn');
  if (restartBtn) restartBtn.addEventListener('click', () => {
    const gameOverScreen = document.getElementById('game-over-screen');
    if (gameOverScreen) gameOverScreen.classList.add('hidden');
    initGameWorld();
    currentGameState = GameState.PLAYING;
  });

  document.querySelectorAll('.craft-tab').forEach(btn => {
    btn.addEventListener('click', e => {
      document.querySelectorAll('.craft-tab').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      selectedCraftCategory = e.target.getAttribute('data-category');
      renderCraftingRecipes();
    });
  });

  requestAnimationFrame(gameLoop);
});