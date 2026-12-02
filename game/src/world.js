// The garden itself: plots, seeds, water, seasons and coins. No drawing and no DOM
// in here, so the rules can be played forward by a test, a screenshot stage or the
// live game without a browser in the loop.
import {
  BEDS, CROPS, CROP_KEYS, GOAL_COINS, GOAL_DAY, PLOTS_PER_BED,
  SEASONS, SEASON_DAYS, START_COINS, WATER_PER_DAY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_COIN = 1; // a harvest just paid coins
export const EVENT_FESTIVAL = 2; // the coin goal was just reached
export const EVENT_PLANT = 4;
export const EVENT_WATER = 8;

export const WEATHERS = ['Sunny', 'Cloudy', 'Rainy', 'Snowy'];

/** The season a day belongs to: ten days each, Spring first. */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length];
}

/** The day inside its season, 1 to 10. */
export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

/** Growth points a watered crop gains in one day: two in its favourite season, half in winter. */
export function growthRate(cropKey, season) {
  if (season === 'Winter') return 0.5;
  return CROPS[cropKey].season === season ? 2 : 1;
}

/** What a harvest pays: the crop's price, plus two coins in its favourite season. */
export function sellPrice(cropKey, season) {
  return CROPS[cropKey].sell + (CROPS[cropKey].season === season ? 2 : 0);
}

/** What a plot shows: empty, seed, sprout, growing, almost ripe, or mature. */
export function stageOf(plot) {
  if (!plot.crop) return 'empty';
  const ratio = plot.progress / CROPS[plot.crop].days;
  if (ratio <= 0) return 'seed';
  if (ratio < 0.34) return 'sprout';
  if (ratio < 0.67) return 'growing';
  if (ratio < 1) return 'almost';
  return 'mature';
}

function emptyPlots() {
  const plots = [];
  for (let index = 0; index < BEDS * PLOTS_PER_BED; index += 1) {
    plots.push({ crop: null, progress: 0, moisture: 0 });
  }
  return plots;
}

function freshState() {
  const seeds = {};
  const basket = {};
  for (const key of CROP_KEYS) {
    seeds[key] = 0;
    basket[key] = 0;
  }
  seeds.radish = 3;
  seeds.carrot = 2;
  seeds.tomato = 1;
  return {
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds,
    basket,
    tool: 'seed',
    selectedSeed: 'radish',
    weather: 'Sunny',
    waterLeft: WATER_PER_DAY,
    message: 'Welcome to Verdant Acres! Plant a seed, water it, and harvest when it ripens.',
    festival: false,
    plots: emptyPlots(),
  };
}

export function createWorld(random) {
  const state = freshState();

  function rollWeather() {
    const season = seasonOf(state.day);
    const roll = random.next();
    if (season === 'Spring') return roll < 0.3 ? 'Rainy' : roll < 0.6 ? 'Cloudy' : 'Sunny';
    if (season === 'Summer') return roll < 0.15 ? 'Rainy' : roll < 0.4 ? 'Cloudy' : 'Sunny';
    if (season === 'Autumn') return roll < 0.35 ? 'Rainy' : roll < 0.65 ? 'Cloudy' : 'Sunny';
    return roll < 0.4 ? 'Snowy' : roll < 0.7 ? 'Cloudy' : 'Sunny';
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
  }

  /** Plant the selected seed in an empty plot. */
  function plant(index) {
    const plot = state.plots[index];
    const key = state.selectedSeed;
    if (!plot) return { ok: false, event: EVENT_NONE, message: '' };
    if (plot.crop) return { ok: false, event: EVENT_NONE, message: 'That plot is already planted.' };
    if (state.seeds[key] <= 0) {
      return { ok: false, event: EVENT_NONE, message: `No ${CROPS[key].name} seeds left — buy more in the seed pouch.` };
    }
    state.seeds[key] -= 1;
    plot.crop = key;
    plot.progress = 0;
    plot.moisture = 0;
    return { ok: true, event: EVENT_PLANT, message: `${CROPS[key].name} planted. Water it so it grows tonight.` };
  }

  /** Buy one seed of a kind, if the coins cover it. */
  function buySeed(key) {
    const crop = CROPS[key];
    if (state.coins < crop.cost) {
      return { ok: false, event: EVENT_NONE, message: `Not enough coins for ${crop.name} seeds (${crop.cost} each).` };
    }
    state.coins -= crop.cost;
    state.seeds[key] += 1;
    return { ok: true, event: EVENT_COIN, message: `Bought a ${crop.name} seed for ${crop.cost} coin${crop.cost > 1 ? 's' : ''}.` };
  }

  /** Water a plot: one pour from the can, moisture rises to full and stays for days. */
  function water(index) {
    const plot = state.plots[index];
    if (!plot) return { ok: false, event: EVENT_NONE, message: '' };
    if (plot.moisture >= 2) return { ok: false, event: EVENT_NONE, message: 'That soil is already soaked.' };
    if (state.waterLeft <= 0) return { ok: false, event: EVENT_NONE, message: 'The can is empty — it refills tomorrow morning. Rain is free, though!' };
    plot.moisture = 2;
    state.waterLeft -= 1;
    return { ok: true, event: EVENT_WATER, message: plot.crop ? `Watered the ${CROPS[plot.crop].name}. It will grow tonight.` : 'Watered the soil. Plant something in it!' };
  }

  /** Harvest a ripe crop: it sells at once, and the coins land in the pouch. */
  function harvest(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop) return { ok: false, event: EVENT_NONE, message: '' };
    if (stageOf(plot) !== 'mature') {
      return { ok: false, event: EVENT_NONE, message: `The ${CROPS[plot.crop].name} is not ripe yet — water it and wait.` };
    }
    const key = plot.crop;
    const price = sellPrice(key, seasonOf(state.day));
    state.coins += price;
    state.earned += price;
    state.basket[key] += 1;
    plot.crop = null;
    plot.progress = 0;
    plot.moisture = 0;
    let event = EVENT_COIN;
    let message = `Harvested ${CROPS[key].name} for ${price} coins!`;
    if (!state.festival && state.earned >= GOAL_COINS && state.day <= GOAL_DAY) {
      state.festival = true;
      event |= EVENT_FESTIVAL;
      message += ' The Harvest Festival is yours!';
    }
    return { ok: true, event, message };
  }

  /** Pull a plant out with the shovel; the plot is empty again. */
  function clearPlot(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop) return { ok: false, event: EVENT_NONE, message: '' };
    const name = CROPS[plot.crop].name;
    plot.crop = null;
    plot.progress = 0;
    plot.moisture = 0;
    return { ok: true, event: EVENT_NONE, message: `Pulled out the ${name}. The plot is empty again.` };
  }

  /** End the day: the can refills, rain waters, watered crops grow, soil dries by one. */
  function endDay() {
    state.day += 1;
    state.waterLeft = WATER_PER_DAY;
    state.weather = rollWeather();
    if (state.weather === 'Rainy') {
      for (const plot of state.plots) plot.moisture = Math.min(2, plot.moisture + 1);
    }
    const season = seasonOf(state.day);
    let grew = 0;
    let thirsty = 0;
    for (const plot of state.plots) {
      if (!plot.crop) continue;
      if (plot.moisture > 0) {
        plot.progress = Math.min(CROPS[plot.crop].days, plot.progress + growthRate(plot.crop, season));
        plot.moisture -= 1;
        grew += 1;
      } else {
        thirsty += 1;
      }
    }
    if (!state.festival && state.day > GOAL_DAY && state.earned < GOAL_COINS) {
      state.message = `Autumn ended with ${state.earned} of ${GOAL_COINS} coins. Keep gardening — every harvest still pays!`;
    } else if (state.weather === 'Rainy') {
      state.message = `Day ${state.day}: rain watered every bed for free.`;
    } else if (grew > 0 && thirsty > 0) {
      state.message = `Day ${state.day}: ${grew} crop${grew > 1 ? 's' : ''} grew, ${thirsty} thirsty plot${thirsty > 1 ? 's' : ''} need${thirsty > 1 ? '' : 's'} water.`;
    } else if (grew > 0) {
      state.message = `Day ${state.day}: ${grew} crop${grew > 1 ? 's' : ''} grew overnight.`;
    } else if (thirsty > 0) {
      state.message = `Day ${state.day}: nothing grew — the soil is dry. Water the beds!`;
    } else {
      state.message = `Day ${state.day} (${season}). Plant something and the garden will wake up.`;
    }
    return { grew, thirsty };
  }

  return { state, reset, plant, buySeed, water, harvest, clearPlot, endDay };
}
