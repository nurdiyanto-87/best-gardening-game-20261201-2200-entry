// Boot and the one loop: input is read every frame, the renderer paints the garden,
// and the DOM panels (seeds, harvest, calendar, coins) are kept in step with the world.
// The game moves between a title screen, play, and the Harvest Festival overlay.
//
// ?seed=N fixes the weather rolls. ?shot=start|play|harvest|winter (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROP_KEYS, CROPS, GOAL_COINS, GOAL_DAY, SEASONS, TOOL, WATER_PER_DAY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, dayInSeason, EVENT_COIN, EVENT_FESTIVAL, EVENT_PLANT, EVENT_WATER, seasonOf } from './world.js';
import { createInput } from './input.js';
import { createRenderer, GARDEN_H, GARDEN_W } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

const $ = (id) => document.getElementById(id);
const dayLabel = $('dayLabel');
const seasonLabel = $('seasonLabel');
const calendar = $('calendar');
const coinsLabel = $('coinsLabel');
const goalFill = $('goalFill');
const goalLabel = $('goalLabel');
const seedList = $('seedList');
const basketList = $('basketList');
const earnedLabel = $('earnedLabel');
const weatherLabel = $('weatherLabel');
const tipLine = $('tipLine');
const messageLine = $('messageLine');
const waterLabel = $('waterLabel');
const toolButtons = {
  can: $('toolCan'),
  hand: $('toolHand'),
  shovel: $('toolShovel'),
};

const TIPS = {
  Spring: 'Radishes and carrots love spring — they grow twice as fast.',
  Summer: 'Tomatoes ripen twice as fast in the summer sun.',
  Autumn: 'Pumpkins are worth 15 coins. Plant them early in autumn.',
  Winter: 'Growth is slow in winter. Harvest what is ripe and plan for spring.',
};

const WEATHER_NOTES = {
  Sunny: 'Sunny — crops are thirsty, keep the can handy.',
  Cloudy: 'Cloudy — a calm day for planting.',
  Rainy: 'Rainy — free water for every bed!',
  Snowy: 'Snowy — the garden rests under snow.',
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

/** The season calendar: four chips, ten day-dots each, the current day lit. */
function buildCalendar() {
  calendar.innerHTML = '';
  for (const season of SEASONS) {
    const chip = document.createElement('div');
    chip.className = 'season-chip';
    chip.dataset.season = season;
    const name = document.createElement('span');
    name.className = 'season-name';
    name.textContent = season;
    chip.appendChild(name);
    const dots = document.createElement('div');
    dots.className = 'season-dots';
    for (let day = 0; day < 10; day += 1) {
      const dot = document.createElement('span');
      dot.className = 'season-dot';
      dots.appendChild(dot);
    }
    chip.appendChild(dots);
    calendar.appendChild(chip);
  }
}

function syncCalendar(day) {
  const season = seasonOf(day);
  const current = dayInSeason(day);
  for (const chip of calendar.children) {
    const name = chip.dataset.season;
    const order = SEASONS.indexOf(name);
    const currentOrder = SEASONS.indexOf(season);
    chip.classList.toggle('current', name === season);
    const dots = chip.querySelectorAll('.season-dot');
    dots.forEach((dot, index) => {
      dot.classList.toggle('done', order < currentOrder || (order === currentOrder && index < current));
      dot.classList.toggle('today', order === currentOrder && index === current - 1);
    });
  }
}

/** The seed pouch rows: one per crop, with its price, owned count and a buy button. */
function buildSeedRows() {
  seedList.innerHTML = '';
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    const row = document.createElement('div');
    row.className = 'seed-row';
    row.dataset.crop = key;
    row.innerHTML = `
      <span class="seed-dot" style="background:${crop.color}"></span>
      <span class="seed-name">${crop.name}</span>
      <span class="seed-meta">${crop.days}d $${crop.cost}</span>
      <span class="seed-owned" data-owned="${key}">0</span>
      <button class="seed-buy" data-buy="${key}" type="button">+1</button>`;
    row.addEventListener('click', (event) => {
      if (event.target.dataset.buy) return;
      selectSeed(key);
    });
    seedList.appendChild(row);
  }
  seedList.querySelectorAll('[data-buy]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const result = world.buySeed(button.dataset.buy);
      world.state.message = result.message;
      if (result.ok) sound.coin();
      else sound.error();
      syncHud();
    });
  });
}

function buildBasketRows() {
  basketList.innerHTML = '';
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    const row = document.createElement('div');
    row.className = 'basket-row';
    row.innerHTML = `<span class="seed-dot" style="background:${crop.color}"></span>
      <span class="seed-name">${crop.name}</span>
      <span class="basket-count" data-basket="${key}">0</span>`;
    basketList.appendChild(row);
  }
}

function selectSeed(key) {
  world.state.tool = TOOL.SEED;
  world.state.selectedSeed = key;
  world.state.message = `${CROPS[key].name}: ${CROPS[key].blurb} Click an empty plot to plant.`;
  syncHud();
}

function selectTool(tool) {
  world.state.tool = tool;
  const names = { can: 'Watering can', hand: 'Harvest hand', shovel: 'Shovel' };
  world.state.message = `${names[tool]} ready. Click a plot to use it.`;
  syncHud();
}

function syncHud() {
  const state = world.state;
  const season = seasonOf(state.day);
  dayLabel.textContent = `Day ${state.day}`;
  seasonLabel.textContent = season;
  syncCalendar(state.day);
  coinsLabel.textContent = `${state.coins} coins`;
  goalFill.style.width = `${Math.min(100, (state.earned / GOAL_COINS) * 100)}%`;
  goalLabel.textContent = `Goal ${GOAL_COINS} by day ${GOAL_DAY} · earned ${state.earned}`;
  for (const key of CROP_KEYS) {
    const owned = seedList.querySelector(`[data-owned="${key}"]`);
    if (owned) owned.textContent = `×${state.seeds[key]}`;
    const basket = basketList.querySelector(`[data-basket="${key}"]`);
    if (basket) basket.textContent = `×${state.basket[key]}`;
    const row = seedList.querySelector(`[data-crop="${key}"]`);
    if (row) row.classList.toggle('selected', state.tool === TOOL.SEED && state.selectedSeed === key);
    const buy = seedList.querySelector(`[data-buy="${key}"]`);
    if (buy) buy.disabled = state.coins < CROPS[key].cost;
  }
  earnedLabel.textContent = `${state.earned} coins earned`;
  weatherLabel.textContent = `Weather: ${state.weather}`;
  tipLine.textContent = `${WEATHER_NOTES[state.weather]} ${TIPS[season]}`;
  messageLine.textContent = state.message;
  waterLabel.textContent = `Water ${state.waterLeft}/${WATER_PER_DAY}`;
  for (const [tool, button] of Object.entries(toolButtons)) {
    button.classList.toggle('active', state.tool === tool);
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  $('titleOverlay').style.display = 'none';
  $('festivalOverlay').style.display = 'none';
  buildCalendar();
  buildSeedRows();
  buildBasketRows();
  syncHud();
  const mouse = scene.canAt ? { x: scene.canAt.x, y: scene.canAt.y, inside: true } : { x: 0, y: 0, inside: false };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, mouse, 2.5, 0.1);
    painted += 1;
    if (painted === 2 && scene.dropsAt) {
      renderer.burst(scene.dropsAt.x, scene.dropsAt.y, 'drop');
      renderer.burst(scene.dropsAt.x, scene.dropsAt.y, 'spark');
    }
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let started = false;
  let time = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function showFestival() {
    $('festivalText').textContent = `You earned ${world.state.earned} coins before the end of Autumn — the Harvest Festival is yours! Best before: ${best} coins.`;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    $('festivalOverlay').style.display = 'flex';
    announce('Harvest Festival! You reached the coin goal.');
  }

  function actOnPlot(index) {
    if (index < 0) return;
    const state = world.state;
    let result;
    if (state.tool === TOOL.SEED) result = world.plant(index);
    else if (state.tool === TOOL.CAN) result = world.water(index);
    else if (state.tool === TOOL.HAND) result = world.harvest(index);
    else result = world.clearPlot(index);
    if (result.message) state.message = result.message;
    if (!result.ok) {
      sound.error();
      syncHud();
      return;
    }
    if (result.event & EVENT_PLANT) sound.plant();
    if (result.event & EVENT_WATER) {
      const rect = renderer.plotRect(index);
      renderer.burst(rect.x + rect.w / 2, rect.y + rect.h - 16, 'drop');
      sound.water();
    }
    if (result.event & EVENT_COIN) {
      const rect = renderer.plotRect(index);
      renderer.burst(rect.x + rect.w / 2, rect.y + rect.h / 2, 'spark');
      sound.coin();
    }
    if (result.event & EVENT_FESTIVAL) {
      sound.festival();
      showFestival();
    }
    syncHud();
  }

  function endDay() {
    world.endDay();
    announce(`Day ${world.state.day}. ${world.state.message}`);
    syncHud();
  }

  input.bindKeys({
    1: () => selectSeed('radish'),
    2: () => selectSeed('carrot'),
    3: () => selectSeed('tomato'),
    4: () => selectSeed('pumpkin'),
    5: () => selectSeed('sunflower'),
    w: () => selectTool(TOOL.CAN),
    h: () => selectTool(TOOL.HAND),
    x: () => selectTool(TOOL.SHOVEL),
  });

  toolButtons.can.addEventListener('click', () => selectTool(TOOL.CAN));
  toolButtons.hand.addEventListener('click', () => selectTool(TOOL.HAND));
  toolButtons.shovel.addEventListener('click', () => selectTool(TOOL.SHOVEL));
  $('endDay').addEventListener('click', endDay);
  $('newGame').addEventListener('click', () => {
    world.reset();
    $('festivalOverlay').style.display = 'none';
    world.state.message = 'A fresh garden. Plant a seed, water it, and harvest when it ripens.';
    announce('New garden started.');
    syncHud();
  });
  $('keepPlaying').addEventListener('click', () => {
    $('festivalOverlay').style.display = 'none';
  });
  $('startBtn').addEventListener('click', () => {
    $('titleOverlay').style.display = 'none';
    started = true;
    announce('Playing. Plant a seed, water it, and harvest when it ripens.');
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    time += dt;
    if (started) {
      const plot = input.takeClick();
      if (plot >= 0) actOnPlot(plot);
      if (input.takeEndDay()) endDay();
    }
    renderer.draw(world.state, input.mouse, time, dt);
    syncHud();
  }

  $('bestLabel').textContent = best > 0 ? `Best harvest: ${best} coins` : 'First garden — make it bloom!';
  buildCalendar();
  buildSeedRows();
  buildBasketRows();
  syncHud();
  announce('Verdant Acres. Press Start to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
