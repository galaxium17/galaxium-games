/* ==========================================
   WILDWOOD TRAIL - TOP-DOWN OPEN WORLD SURVIVAL
   game.js
   ========================================== */

// 1. Global Frame Counter & Game State
window.__frameCount = 0;

const GameState = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  GAME_OVER: 'GAME_OVER'
};

let currentGameState = GameState.MENU;

// 2. World & Canvas Configuration
const WORLD_WIDTH = 3000;
const WORLD_HEIGHT = 3000;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const minimapCanvas = document.getElementById('minimap-canvas');
const minimapCtx = minimapCanvas.getContext('2d');

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// 3. Player Data & Vitals
const player = {
  x: WORLD_WIDTH / 2,
  y: WORLD_HEIGHT / 2,
  radius: 16,
  speed: 3.5,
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
  quickbar: Array(6).fill(null),
  selectedQuickbarSlot: 0,
  armor: { head: null, chest: null, legs: null, feet: null }
};

// Populate initial starter quickbar/inventory items
player.inventory[0] = { id: 'wood', name: 'Oak Wood', count: 12, category: 'MATERIALS', icon: '🪵' };
player.inventory[1] = { id: 'stone', name: 'Stone', count: 8, category: 'MATERIALS', icon: '🪨' };
player.quickbar[0] = { id: 'stone_axe', name: 'Stone Axe', count: 1, category: 'TOOLS', icon: '🪓', durability: 50 };
player.quickbar[1] = { id: 'cooked_meat', name: 'Cooked Meat', count: 3, category: 'FOOD', icon: '🍖' };

// 4. Time, Day & Environment
let gameTimeMinutes = 480; // 08:00 AM in minutes (8 * 60)
let dayCounter = 1;
let weatherType = 'Clear';
let temperatureC = 20;

// 5. Entities & World Generation
let trees = [];
let rocks = [];
let resources = [];
let enemies = [];
let particles = [];
let chests = [];

function generateWorld() {
  trees = [];
  rocks = [];
  resources = [];
  enemies = [];
  chests = [];

  // Generate Trees
  for (let i = 0; i < 250; i++) {
    trees.push({
      x: Math.random() * (WORLD_WIDTH - 200) + 100,
      y: Math.random() * (WORLD_HEIGHT - 200) + 100,
      radius: 24,
      health: 40,
      maxHealth: 40,
      type: Math.random() > 0.3 ? 'pine' : 'oak'
    });
  }

  // Generate Rocks
  for (let i = 0; i < 150; i++) {
    rocks.push({
      x: Math.random() * (WORLD_WIDTH - 200) + 100,
      y: Math.random() * (WORLD_HEIGHT - 200) + 100,
      radius: 18,
      health: 60,
      maxHealth: 60
    });
  }

  // Generate Bushes / Berry sources
  for (let i = 0; i < 80; i++) {
    resources.push({
      x: Math.random() * (WORLD_WIDTH - 200) + 100,
      y: Math.random() * (WORLD_HEIGHT - 200) + 100,
      radius: 12,
      type: 'berry_bush',
      hasBerries: true
    });
  }

  // Generate Chests
  for (let i = 0; i < 8; i++) {
    chests.push({
      x: Math.random() * (WORLD_WIDTH - 400) + 200,
      y: Math.random() * (WORLD_HEIGHT - 400) + 200,
      radius: 16,
      isOpen: false,
      inventory: [
        { id: 'iron_ingot', name: 'Iron Ingot', count: 3, category: 'MATERIALS', icon: '🔩' },
        { id: 'health_potion', name: 'Health Potion', count: 1, category: 'SURVIVAL', icon: '🧪' }
      ]
    });
  }

  // Generate Wildlife / Enemies (Wolves)
  for (let i = 0; i < 15; i++) {
    enemies.push({
      x: Math.random() * (WORLD_WIDTH - 400) + 200,
      y: Math.random() * (WORLD_HEIGHT - 400) + 200,
      radius: 14,
      health: 50,
      maxHealth: 50,
      speed: 2.0,
      state: 'wandering',
      targetX: Math.random() * WORLD_WIDTH,
      targetY: Math.random() * WORLD_HEIGHT,
      timer: 0
    });
  }
}
generateWorld();

// 6. Input Management
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;

  // Quickbar selection 1-6
  if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(e.code)) {
    const idx = parseInt(e.code.replace('Digit', '')) - 1;
    player.selectedQuickbarSlot = idx;
    updateQuickbarUI();
  }

  if (e.code === 'KeyE') {
    handleInteraction();
  }

  if (e.code === 'Tab') {
    e.preventDefault();
    toggleInventoryModal();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Mouse tracking for aiming & attack
const mouse = { x: 0, y: 0, isDown: false };
canvas.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0 && currentGameState === GameState.PLAYING) {
    mouse.isDown = true;
    performPlayerAttack();
  }
});
canvas.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouse.isDown = false;
});

// 7. Mobile Joystick & Touch Controls
let joystickActive = false;
let joystickVector = { x: 0, y: 0 };
const joystickBase = document.getElementById('joystick-base');
const joystickThumb = document.getElementById('joystick-thumb');
const joystickZone = document.getElementById('joystick-zone');

if (joystickZone) {
  joystickZone.addEventListener('touchstart', handleTouchStart, { passive: false });
  window.addEventListener('touchmove', handleTouchMove, { passive: false });
  window.addEventListener('touchend', handleTouchEnd);
}

function handleTouchStart(e) {
  joystickActive = true;
  updateJoystick(e.touches[0]);
  e.preventDefault();
}

function handleTouchMove(e) {
  if (!joystickActive) return;
  updateJoystick(e.touches[0]);
  e.preventDefault();
}

function handleTouchEnd(e) {
  if (e.touches.length === 0) {
    joystickActive = false;
    joystickVector = { x: 0, y: 0 };
    if (joystickThumb) joystickThumb.style.transform = `translate(0px, 0px)`;
  }
}

function updateJoystick(touch) {
  const rect = joystickBase.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const dx = touch.clientX - centerX;
  const dy = touch.clientY - centerY;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const maxRadius = 45;

  const angle = Math.atan2(dy, dx);
  const clampedDist = Math.min(distance, maxRadius);

  const thumbX = Math.cos(angle) * clampedDist;
  const thumbY = Math.sin(angle) * clampedDist;
  if (joystickThumb) {
    joystickThumb.style.transform = `translate(${thumbX}px, ${thumbY}px)`;
  }

  joystickVector.x = (Math.cos(angle) * (clampedDist / maxRadius));
  joystickVector.y = (Math.sin(angle) * (clampedDist / maxRadius));
}

// Mobile buttons
const touchBtnAttack = document.getElementById('touch-btn-attack');
const touchBtnInteract = document.getElementById('touch-btn-interact');
const touchBtnInv = document.getElementById('touch-btn-inv');

if (touchBtnAttack) touchBtnAttack.addEventListener('click', () => performPlayerAttack());
if (touchBtnInteract) touchBtnInteract.addEventListener('click', () => handleInteraction());
if (touchBtnInv) touchBtnInv.addEventListener('click', () => toggleInventoryModal());


// 8. Interaction System & Context Prompt
let currentInteractTarget = null;
const actionPrompt = document.getElementById('action-prompt');
const actionText = document.getElementById('action-text');

function checkInteractions() {
  currentInteractTarget = null;
  let closestDist = 70;

  // Check trees
  for (let t of trees) {
    let d = Math.hypot(t.x - player.x, t.y - player.y);
    if (d < closestDist) {
      closestDist = d;
      currentInteractTarget = { type: 'tree', entity: t, text: 'Chop Tree' };
    }
  }

  // Check rocks
  for (let r of rocks) {
    let d = Math.hypot(r.x - player.x, r.y - player.y);
    if (d < closestDist) {
      closestDist = d;
      currentInteractTarget = { type: 'rock', entity: r, text: 'Mine Rock' };
    }
  }

  // Check berry bushes
  for (let res of resources) {
    let d = Math.hypot(res.x - player.x, res.y - player.y);
    if (d < closestDist && res.hasBerries) {
      closestDist = d;
      currentInteractTarget = { type: 'resource', entity: res, text: 'Harvest Berries' };
    }
  }

  // Check chests
  for (let c of chests) {
    let d = Math.hypot(c.x - player.x, c.y - player.y);
    if (d < closestDist) {
      closestDist = d;
      currentInteractTarget = { type: 'chest', entity: c, text: 'Open Chest' };
    }
  }

  if (currentInteractTarget) {
    actionPrompt.classList.remove('hidden');
    actionText.textContent = currentInteractTarget.text;
  } else {
    actionPrompt.classList.add('hidden');
  }
}

function handleInteraction() {
  if (!currentInteractTarget) return;

  if (currentInteractTarget.type === 'tree') {
    currentInteractTarget.entity.health -= 20;
    spawnParticles(currentInteractTarget.entity.x, currentInteractTarget.entity.y, '#8B5A2B', 6);
    if (currentInteractTarget.entity.health <= 0) {
      addItemToInventory({ id: 'wood', name: 'Oak Wood', count: 5, category: 'MATERIALS', icon: '🪵' });
      trees = trees.filter(t => t !== currentInteractTarget.entity);
      currentInteractTarget = null;
      actionPrompt.classList.add('hidden');
    }
  } else if (currentInteractTarget.type === 'rock') {
    currentInteractTarget.entity.health -= 20;
    spawnParticles(currentInteractTarget.entity.x, currentInteractTarget.entity.y, '#A9A9A9', 6);
    if (currentInteractTarget.entity.health <= 0) {
      addItemToInventory({ id: 'stone', name: 'Stone', count: 4, category: 'MATERIALS', icon: '🪨' });
      rocks = rocks.filter(r => r !== currentInteractTarget.entity);
      currentInteractTarget = null;
      actionPrompt.classList.add('hidden');
    }
  } else if (currentInteractTarget.type === 'resource') {
    if (currentInteractTarget.entity.hasBerries) {
      currentInteractTarget.entity.hasBerries = false;
      addItemToInventory({ id: 'berries', name: 'Wild Berries', count: 3, category: 'FOOD', icon: '🫐' });
    }
  } else if (currentInteractTarget.type === 'chest') {
    openChestModal(currentInteractTarget.entity);
  }
}

function performPlayerAttack() {
  if (player.attackCooldown > 0) return;
  player.attackCooldown = 15; // frames
  player.isAttacking = true;
  setTimeout(() => { player.isAttacking = false; }, 200);

  // Check attacks on enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    let en = enemies[i];
    let d = Math.hypot(en.x - player.x, en.y - player.y);
    if (d < 50) {
      en.health -= 25;
      spawnParticles(en.x, en.y, '#FF0000', 8);
      if (en.health <= 0) {
        enemies.splice(i, 1);
        addItemToInventory({ id: 'raw_meat', name: 'Raw Meat', count: 1, category: 'FOOD', icon: '🥩' });
      }
    }
  }
}

// 9. Inventory & Item Management
function addItemToInventory(newItem) {
  // Try stack with existing in main inventory
  for (let slot of player.inventory) {
    if (slot && slot.id === newItem.id && slot.count < 99) {
      slot.count += newItem.count;
      updateInventoryUI();
      updateQuickbarUI();
      return true;
    }
  }
  // Try stack with existing in quickbar
  for (let slot of player.quickbar) {
    if (slot && slot.id === newItem.id && slot.count < 99) {
      slot.count += newItem.count;
      updateInventoryUI();
      updateQuickbarUI();
      return true;
    }
  }
  // Try empty slot in quickbar first if preferred, or main inventory
  for (let i = 0; i < player.quickbar.length; i++) {
    if (!player.quickbar[i]) {
      player.quickbar[i] = { ...newItem };
      updateInventoryUI();
      updateQuickbarUI();
      return true;
    }
  }
  // Try empty slot in main inventory
  for (let i = 0; i < player.inventory.length; i++) {
    if (!player.inventory[i]) {
      player.inventory[i] = { ...newItem };
      updateInventoryUI();
      updateQuickbarUI();
      return true;
    }
  }
  return false; // Inventory full
}

// 10. Crafting Recipes & System
const craftingRecipes = [
  { id: 'stone_axe', name: 'Stone Axe', category: 'TOOLS', desc: 'Sturdy tool for chopping wood and mining.', reqs: [{ id: 'wood', count: 3 }, { id: 'stone', count: 3 }], icon: '🪓' },
  { id: 'campfire', name: 'Campfire', category: 'SURVIVAL', desc: 'Provides warmth and allows cooking food.', reqs: [{ id: 'wood', count: 5 }, { id: 'stone', count: 5 }], icon: '🔥' },
  { id: 'wooden_spear', name: 'Wooden Spear', category: 'TOOLS', desc: 'Basic weapon for hunting and self defense.', reqs: [{ id: 'wood', count: 4 }], icon: '🗡️' },
  { id: 'leather_chest', name: 'Leather Tunic', category: 'ARMOR', desc: 'Provides basic protection from wildlife.', reqs: [{ id: 'raw_meat', count: 2 }], icon: '🦺' },
  { id: 'wooden_wall', name: 'Wooden Wall', category: 'BUILDING', desc: 'Fortification wall for base building.', reqs: [{ id: 'wood', count: 6 }], icon: '🧱' }
];

let selectedCategory = 'ALL';
let activeSelectedRecipe = null;

function renderCraftingRecipes() {
  const recipeListEl = document.getElementById('crafting-recipe-list');
  if (!recipeListEl) return;
  recipeListEl.innerHTML = '';

  const filtered = craftingRecipes.filter(r => selectedCategory === 'ALL' || r.category === selectedCategory);

  filtered.forEach(recipe => {
    const card = document.createElement('div');
    card.className = 'recipe-card';
    if (activeSelectedRecipe && activeSelectedRecipe.id === recipe.id) {
      card.classList.add('selected');
    }
    card.innerHTML = `
      <span class="recipe-icon">${recipe.icon}</span>
      <div class="recipe-info">
        <span class="recipe-title">${recipe.name}</span>
        <span class="recipe-sub">${recipe.desc}</span>
      </div>
    `;
    card.addEventListener('click', () => {
      activeSelectedRecipe = recipe;
      showRecipeDetails(recipe);
      renderCraftingRecipes();
    });
    recipeListEl.appendChild(card);
  });
}

function showRecipeDetails(recipe) {
  const detailsEl = document.getElementById('recipe-details');
  const nameEl = document.getElementById('recipe-name');
  const descEl = document.getElementById('recipe-desc');
  const reqsEl = document.getElementById('recipe-reqs');
  if (!detailsEl) return;

  detailsEl.classList.remove('hidden');
  nameEl.textContent = recipe.name;
  descEl.textContent = recipe.desc;

  let reqHtml = '<b>Requirements:</b><br>';
  recipe.reqs.forEach(req => {
    let hasCount = countPlayerItem(req.id);
    let color = hasCount >= req.count ? 'green' : 'red';
    reqHtml += `<span style="color:${color}">${req.id}: ${hasCount}/${req.count}</span><br>`;
  });
  reqsEl.innerHTML = reqHtml;
}

function countPlayerItem(itemId) {
  let count = 0;
  player.inventory.forEach(item => {
    if (item && item.id === itemId) count += item.count;
  });
  player.quickbar.forEach(item => {
    if (item && item.id === itemId) count += item.count;
  });
  return count;
}

function craftSelectedRecipe() {
  if (!activeSelectedRecipe) return;

  // Verify requirements
  for (let req of activeSelectedRecipe.reqs) {
    if (countPlayerItem(req.id) < req.count) {
      alert('Not enough materials!');
      return;
    }
  }

  // Deduct requirements from quickbar first, then main inventory
  for (let req of activeSelectedRecipe.reqs) {
    let remaining = req.count;
    
    // Quickbar deduction
    for (let i = 0; i < player.quickbar.length; i++) {
      let item = player.quickbar[i];
      if (item && item.id === req.id) {
        if (item.count >= remaining) {
          item.count -= remaining;
          remaining = 0;
          if (item.count === 0) player.quickbar[i] = null;
          break;
        } else {
          remaining -= item.count;
          player.quickbar[i] = null;
        }
      }
    }

    // Main inventory deduction if still remaining
    if (remaining > 0) {
      for (let i = 0; i < player.inventory.length; i++) {
        let item = player.inventory[i];
        if (item && item.id === req.id) {
          if (item.count >= remaining) {
            item.count -= remaining;
            remaining = 0;
            if (item.count === 0) player.inventory[i] = null;
            break;
          } else {
            remaining -= item.count;
            player.inventory[i] = null;
          }
        }
      }
    }
  }

  // Add crafted item
  addItemToInventory({
    id: activeSelectedRecipe.id,
    name: activeSelectedRecipe.name,
    count: 1,
    category: activeSelectedRecipe.category,
    icon: activeSelectedRecipe.icon,
    durability: 100
  });

  updateInventoryUI();
  updateQuickbarUI();
  showRecipeDetails(activeSelectedRecipe);
}

// UI Modals & Grids Setup
function updateInventoryUI() {
  const invGrid = document.getElementById('main-inventory-grid');
  if (!invGrid) return;
  invGrid.innerHTML = '';

  player.inventory.forEach((item, idx) => {
    const slot = document.createElement('div');
    slot.className = 'slot inventory-slot';
    if (item) {
      slot.innerHTML = `<span class="item-icon">${item.icon}</span><span class="item-count">${item.count > 1 ? item.count : ''}</span>`;
      slot.title = item.name;
    }
    invGrid.appendChild(slot);
  });
}

function updateQuickbarUI() {
  const quickbarSlots = document.getElementById('quickbar-slots');
  if (!quickbarSlots) return;
  quickbarSlots.innerHTML = '';

  player.quickbar.forEach((item, idx) => {
    const slot = document.createElement('div');
    slot.className = `slot quickbar-slot ${idx === player.selectedQuickbarSlot ? 'active' : ''}`;
    if (item) {
      slot.innerHTML = `<span class="item-icon">${item.icon}</span><span class="item-count">${item.count > 1 ? item.count : ''}</span>`;
    }
    quickbarSlots.appendChild(slot);
  });
}

// Chest Modal
let activeChest = null;
function openChestModal(chest) {
  activeChest = chest;
  const modal = document.getElementById('chest-modal');
  const grid = document.getElementById('chest-grid');
  if (!modal || !grid) return;

  modal.classList.remove('hidden');
  grid.innerHTML = '';

  chest.inventory.forEach((item, idx) => {
    const slot = document.createElement('div');
    slot.className = 'slot inventory-slot';
    if (item) {
      slot.innerHTML = `<span class="item-icon">${item.icon}</span><span class="item-count">${item.count}</span>`;
    }
    slot.addEventListener('click', () => {
      if (item) {
        if (addItemToInventory(item)) {
          chest.inventory.splice(idx, 1);
          openChestModal(chest);
        }
      }
    });
    grid.appendChild(slot);
  });
}

function toggleInventoryModal() {
  const modal = document.getElementById('inventory-modal');
  if (!modal) return;
  modal.classList.toggle('hidden');
  if (!modal.classList.contains('hidden')) {
    updateInventoryUI();
    renderCraftingRecipes();
  }
}

// 11. Particles & Visual Effects
function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      alpha: 1.0,
      color: color,
      size: Math.random() * 4 + 2
    });
  }
}

// 12. Game Loop & Update Logic
function gameLoop() {
  window.__frameCount++;

  if (currentGameState === GameState.PLAYING) {
    updateGameLogic();
  }

  render();
  requestAnimationFrame(gameLoop);
}

function updateGameLogic() {
  // Time progression (1 real second = ~1 game minute approx or faster)
  gameTimeMinutes += 0.25;
  if (gameTimeMinutes >= 1440) {
    gameTimeMinutes = 0;
    dayCounter++;
  }

  // Vitals decay & stamina recovery
  if (window.__frameCount % 300 === 0) {
    player.hunger = Math.max(0, player.hunger - 1);
    if (player.hunger <= 0) {
      player.health = Math.max(0, player.health - 2);
    }
  }

  // Movement calculation
  let moveX = 0;
  let moveY = 0;

  if (keys['KeyW'] || keys['ArrowUp']) moveY -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) moveY += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

  if (joystickVector.x !== 0 || joystickVector.y !== 0) {
    moveX = joystickVector.x;
    moveY = joystickVector.y;
  }

  player.isSprinting = keys['ShiftLeft'] && player.stamina > 5 && (moveX !== 0 || moveY !== 0);
  let currentSpeed = player.speed * (player.isSprinting ? player.sprintMultiplier : 1.0);

  if (player.isSprinting) {
    player.stamina = Math.max(0, player.stamina - 0.5);
  } else if (player.stamina < player.maxStamina) {
    player.stamina = Math.min(player.maxStamina, player.stamina + 0.2);
  }

  if (moveX !== 0 || moveY !== 0) {
    let len = Math.hypot(moveX, moveY);
    player.x += (moveX / len) * currentSpeed;
    player.y += (moveY / len) * currentSpeed;

    // World Bounds
    player.x = Math.max(player.radius, Math.min(WORLD_WIDTH - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(WORLD_HEIGHT - player.radius, player.y));
  }

  // Aiming angle towards mouse relative to center of screen
  const screenCenterX = canvas.width / 2;
  const screenCenterY = canvas.height / 2;
  player.angle = Math.atan2(mouse.y - screenCenterY, mouse.x - screenCenterX);

  if (player.attackCooldown > 0) player.attackCooldown--;

  // Update enemies
  enemies.forEach(en => {
    let distToPlayer = Math.hypot(player.x - en.x, player.y - en.y);
    if (distToPlayer < 300) {
      // Chase player
      let angle = Math.atan2(player.y - en.y, player.x - en.x);
      en.x += Math.cos(angle) * en.speed;
      en.y += Math.sin(angle) * en.speed;

      if (distToPlayer < 25 && window.__frameCount % 45 === 0) {
        player.health = Math.max(0, player.health - 10);
        spawnParticles(player.x, player.y, '#FF0000', 5);
      }
    }
  });

  // Check death
  if (player.health <= 0) {
    triggerGameOver();
  }

  // Update HUD DOM elements
  updateHUD();
  checkInteractions();
}

function updateHUD() {
  // Vitals
  document.getElementById('bar-health').style.width = `${(player.health / player.maxHealth) * 100}%`;
  document.getElementById('text-health').textContent = `${Math.ceil(player.health)}/${player.maxHealth}`;

  document.getElementById('bar-hunger').style.width = `${(player.hunger / player.maxHunger) * 100}%`;
  document.getElementById('text-hunger').textContent = `${Math.ceil(player.hunger)}/${player.maxHunger}`;

  document.getElementById('bar-stamina').style.width = `${(player.stamina / player.maxStamina) * 100}%`;
  document.getElementById('text-stamina').textContent = `${Math.ceil(player.stamina)}/${player.maxStamina}`;

  // Time & Day
  document.getElementById('day-counter').textContent = `Day ${dayCounter}`;
  let hours = Math.floor(gameTimeMinutes / 60);
  let mins = Math.floor(gameTimeMinutes % 60);
  let ampm = hours >= 12 ? 'PM' : 'AM';
  let displayHours = hours % 12 || 12;
  document.getElementById('time-display').textContent = `${String(displayHours).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;

  // Day Cycle Progress Bar
  let dayProgress = (gameTimeMinutes / 1440) * 100;
  const cycleBar = document.getElementById('day-cycle-bar');
  if (cycleBar) cycleBar.style.width = `${dayProgress}%`;

  // Coordinates
  const coordsEl = document.getElementById('minimap-coords');
  if (coordsEl) coordsEl.textContent = `X: ${Math.floor(player.x)}, Y: ${Math.floor(player.y)}`;
}

// 13. Rendering Engine
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  // Camera translation centered on player
  const cameraX = canvas.width / 2 - player.x;
  const cameraY = canvas.height / 2 - player.y;
  ctx.translate(cameraX, cameraY);

  // Render Terrain / Grass background pattern
  ctx.fillStyle = '#2d5a27';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Draw some procedural grass patches / decorative details
  ctx.fillStyle = '#386b31';
  for (let i = 0; i < WORLD_WIDTH; i += 300) {
    for (let j = 0; j < WORLD_HEIGHT; j += 300) {
      ctx.beginPath();
      ctx.arc(i + 50, j + 50, 80, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Render Trees
  trees.forEach(t => {
    ctx.fillStyle = '#1b3b17';
    ctx.beginPath();
    ctx.arc(t.x + 4, t.y + 4, t.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = t.type === 'pine' ? '#228B22' : '#2E8B57';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = '#5c4033';
    ctx.fillRect(t.x - 4, t.y - 4, 8, 12);
  });

  // Render Rocks
  rocks.forEach(r => {
    ctx.fillStyle = '#696969';
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#808080';
    ctx.beginPath();
    ctx.arc(r.x - 3, r.y - 3, r.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Render Resources (Berry bushes)
  resources.forEach(res => {
    ctx.fillStyle = '#3b5323';
    ctx.beginPath();
    ctx.arc(res.x, res.y, res.radius, 0, Math.PI * 2);
    ctx.fill();
    if (res.hasBerries) {
      ctx.fillStyle = '#800020';
      ctx.beginPath();
      ctx.arc(res.x - 4, res.y - 4, 3, 0, Math.PI * 2);
      ctx.arc(res.x + 4, res.y + 2, 3, 0, Math.PI * 2);
      ctx.arc(res.x + 2, res.y - 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Render Chests
  chests.forEach(c => {
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(c.x - 12, c.y - 10, 24, 20);
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(c.x - 3, c.y - 3, 6, 6);
  });

  // Render Enemies (Wolves)
  enemies.forEach(en => {
    ctx.fillStyle = '#555555';
    ctx.beginPath();
    ctx.arc(en.x, en.y, en.radius, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#FF4500';
    ctx.fillRect(en.x - 4, en.y - 4, 2, 2);
    ctx.fillRect(en.x + 2, en.y - 4, 2, 2);
  });

  // Render Player
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);

  // Body
  ctx.fillStyle = '#3498db';
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();

  // Hands / Weapon tool
  ctx.fillStyle = '#e67e22';
  ctx.fillRect(10, -10, 14, 6);
  ctx.fillRect(10, 4, 14, 6);

  if (player.isAttacking) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(22, 0, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Render Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= 0.03;
    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;
  }

  ctx.restore();

  // Render Minimap
  renderMinimap();

  // Dynamic Daylight / Night Overlay
  renderDayNightOverlay();
}

function renderMinimap() {
  if (!minimapCtx) return;
  minimapCtx.clearRect(0, 0, minimapCanvas.width, minimapCanvas.height);

  const mapWidth = minimapCanvas.width;
  const mapHeight = minimapCanvas.height;
  const scaleX = mapWidth / WORLD_WIDTH;
  const scaleY = mapHeight / WORLD_HEIGHT;

  // Background
  minimapCtx.fillStyle = '#1e3f1c';
  minimapCtx.fillRect(0, 0, mapWidth, mapHeight);

  // Draw Trees dots
  minimapCtx.fillStyle = '#2e7d32';
  trees.forEach(t => {
    minimapCtx.fillRect(t.x * scaleX, t.y * scaleY, 2, 2);
  });

  // Draw Rocks dots
  minimapCtx.fillStyle = '#757575';
  rocks.forEach(r => {
    minimapCtx.fillRect(r.x * scaleX, r.y * scaleY, 2, 2);
  });

  // Draw Player dot
  minimapCtx.fillStyle = '#ffeb3b';
  minimapCtx.beginPath();
  minimapCtx.arc(player.x * scaleX, player.y * scaleY, 3, 0, Math.PI * 2);
  minimapCtx.fill();
}

function renderDayNightOverlay() {
  // Calculate darkness based on time (0 to 1440 mins)
  // Night starts around 1025 mins (17:05 / 5:05 PM) till 360 mins (6:00 AM)
  let alpha = 0;
  if (gameTimeMinutes >= 1140 || gameTimeMinutes <= 360) {
    alpha = 0.75; // Night
  } else if (gameTimeMinutes > 1020 && gameTimeMinutes < 1140) {
    // Dusk
    alpha = ((gameTimeMinutes - 1020) / 120) * 0.75;
  } else if (gameTimeMinutes > 360 && gameTimeMinutes < 480) {
    // Dawn
    alpha = (1 - ((gameTimeMinutes - 360) / 120)) * 0.75;
  }

  if (alpha > 0) {
    ctx.fillStyle = `rgba(10, 15, 40, ${alpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

// 14. Game Over & Respawn Management
function triggerGameOver() {
  currentGameState = GameState.GAME_OVER;
  const deathModal = document.getElementById('game-over-modal');
  const survivedDaysText = document.getElementById('survived-days');
  if (deathModal) deathModal.classList.remove('hidden');
  if (survivedDaysText) survivedDaysText.textContent = `Days Survived: ${dayCounter}`;
}

function respawnPlayer() {
  player.health = player.maxHealth;
  player.hunger = player.maxHunger;
  player.stamina = player.maxStamina;
  player.x = WORLD_WIDTH / 2;
  player.y = WORLD_HEIGHT / 2;
  dayCounter = 1;
  gameTimeMinutes = 480;
  generateWorld();

  const deathModal = document.getElementById('game-over-modal');
  if (deathModal) deathModal.classList.add('hidden');
  currentGameState = GameState.PLAYING;
}

// 15. UI Event Listeners & Initialization Bindings
document.addEventListener('DOMContentLoaded', () => {
  // Main Menu Start Game
  const btnStart = document.getElementById('btn-start-game');
  if (btnStart) {
    btnStart.addEventListener('click', () => {
      const menuModal = document.getElementById('main-menu-modal');
      if (menuModal) menuModal.classList.add('hidden');
      currentGameState = GameState.PLAYING;
    });
  }

  // Inventory Toggle button
  const btnToggleInv = document.getElementById('btn-toggle-inventory');
  if (btnToggleInv) {
    btnToggleInv.addEventListener('click', toggleInventoryModal);
  }

  // Close Inventory modal
  const btnCloseInv = document.getElementById('btn-close-inventory');
  if (btnCloseInv) {
    btnCloseInv.addEventListener('click', toggleInventoryModal);
  }

  // Close Chest modal
  const btnCloseChest = document.getElementById('btn-close-chest');
  if (btnCloseChest) {
    btnCloseChest.addEventListener('click', () => {
      const chestModal = document.getElementById('chest-modal');
      if (chestModal) chestModal.classList.add('hidden');
      activeChest = null;
    });
  }

  // Crafting Category Tabs
  const tabBtns = document.querySelectorAll('#crafting-tabs .tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      tabBtns.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      selectedCategory = e.target.getAttribute('data-category');
      renderCraftingRecipes();
    });
  });

  // Craft Item button
  const btnCraft = document.getElementById('btn-craft-item');
  if (btnCraft) {
    btnCraft.addEventListener('click', craftSelectedRecipe);
  }

  // Respawn button
  const btnRespawn = document.getElementById('btn-respawn');
  if (btnRespawn) {
    btnRespawn.addEventListener('click', respawnPlayer);
  }

  // Initial UI sync
  updateQuickbarUI();
  updateInventoryUI();
});

// Start the Game Loop
requestAnimationFrame(gameLoop);