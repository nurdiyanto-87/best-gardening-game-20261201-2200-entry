// The screenshot scenes behind ?shot=start|play|harvest|winter (with &seed=N). Each one
// sets the world to a real, reachable state — the same fields a player would have after
// playing that far — so the frame is what the game really looks like on that day, and
// the same seed always gives the same frame. The cover (start) shows young beds with the
// watering can in hand; play shows crops at every stage; harvest shows the autumn
// pay-off; winter shows the year turning.
import { CROPS, CROP_KEYS } from './config.js';
import { plotRect } from './render.js';

/** Plant one crop in a plot with a given growth and moisture, as if it had been tended. */
function sow(world, index, cropKey, progress, moisture) {
  const plot = world.state.plots[index];
  plot.crop = cropKey;
  plot.progress = progress;
  plot.moisture = moisture;
}

function setBasket(state, counts) {
  for (const key of CROP_KEYS) state.basket[key] = counts[key] ?? 0;
}

/**
 * Set `world` to the named scene and return where the watering can should hover for
 * the shot (a plot centre in canvas pixels), or null when no can is shown.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'play') {
    state.day = 7;
    state.weather = 'Sunny';
    state.waterLeft = 3;
    state.coins = 58;
    state.earned = 62;
    state.seeds = { radish: 2, carrot: 1, tomato: 2, pumpkin: 1, sunflower: 1 };
    setBasket(state, { radish: 3, carrot: 2, tomato: 1 });
    sow(world, 0, 'radish', CROPS.radish.days, 1); // mature
    sow(world, 1, 'radish', 1, 2); // growing
    sow(world, 2, 'carrot', 0.5, 2); // sprout
    sow(world, 3, 'carrot', CROPS.carrot.days, 0); // mature, thirsty
    sow(world, 4, 'sunflower', 2, 1); // almost
    sow(world, 5, 'tomato', 1, 2); // sprout
    sow(world, 6, 'tomato', 3, 2); // almost
    sow(world, 7, 'pumpkin', 1, 1); // sprout
    sow(world, 8, 'pumpkin', 3, 2); // growing
    sow(world, 9, 'sunflower', CROPS.sunflower.days, 2); // mature
    sow(world, 10, 'radish', 0, 0); // just sown
    sow(world, 12, 'carrot', 2, 1); // growing
    state.tool = 'can';
    state.selectedSeed = 'tomato';
    state.message = 'Day 7: the beds are humming. Water the thirsty tomato before nightfall.';
    const r = plotRect(6);
    return { canAt: { x: r.x + r.w / 2 + 20, y: r.y + 30 }, dropsAt: { x: r.x + r.w / 2, y: r.y + r.h - 20 } };
  }
  if (name === 'harvest') {
    state.day = 24;
    state.weather = 'Sunny';
    state.waterLeft = 5;
    state.coins = 96;
    state.earned = 104;
    state.seeds = { radish: 4, carrot: 3, tomato: 2, pumpkin: 0, sunflower: 2 };
    setBasket(state, { radish: 6, carrot: 4, tomato: 3, pumpkin: 2, sunflower: 3 });
    sow(world, 0, 'pumpkin', CROPS.pumpkin.days, 1); // mature
    sow(world, 1, 'pumpkin', CROPS.pumpkin.days, 2); // mature
    sow(world, 2, 'tomato', CROPS.tomato.days, 1); // mature
    sow(world, 3, 'tomato', CROPS.tomato.days, 0); // mature, thirsty
    sow(world, 4, 'pumpkin', 4, 2); // almost
    sow(world, 5, 'carrot', CROPS.carrot.days, 2); // mature
    sow(world, 6, 'sunflower', CROPS.sunflower.days, 1); // mature
    sow(world, 7, 'radish', CROPS.radish.days, 2); // mature
    sow(world, 8, 'tomato', 2, 1); // growing
    sow(world, 10, 'pumpkin', 2, 1); // growing
    sow(world, 13, 'carrot', 1, 2); // sprout
    state.tool = 'hand';
    state.selectedSeed = 'pumpkin';
    state.message = 'Day 24: harvest day! The pumpkins are ripe and the basket is nearly full.';
    return { canAt: null, dropsAt: null };
  }
  if (name === 'winter') {
    state.day = 33;
    state.weather = 'Snowy';
    state.waterLeft = 6;
    state.coins = 124;
    state.earned = 132;
    state.seeds = { radish: 5, carrot: 4, tomato: 3, pumpkin: 1, sunflower: 2 };
    setBasket(state, { radish: 8, carrot: 6, tomato: 5, pumpkin: 4, sunflower: 5 });
    sow(world, 1, 'sunflower', CROPS.sunflower.days, 0); // mature in the snow
    sow(world, 3, 'pumpkin', 4.5, 0); // almost, frozen still
    sow(world, 6, 'carrot', CROPS.carrot.days, 0); // mature
    sow(world, 8, 'tomato', 1, 0); // sprout, waiting for spring
    sow(world, 11, 'radish', 1, 0); // growing slowly
    state.festival = true;
    state.tool = 'hand';
    state.selectedSeed = 'sunflower';
    state.message = 'Day 33: winter came, the festival is won, and the garden rests under snow.';
    return { canAt: null, dropsAt: null };
  }
  // start (and any other name): the first morning, young beds, can in hand.
  state.day = 1;
  state.weather = 'Sunny';
  state.waterLeft = 6;
  state.coins = 20;
  state.earned = 0;
  state.seeds = { radish: 3, carrot: 2, tomato: 1, pumpkin: 0, sunflower: 0 };
  sow(world, 0, 'radish', 0, 2);
  sow(world, 1, 'radish', 0.5, 2);
  sow(world, 2, 'carrot', 0, 1);
  sow(world, 5, 'radish', 1, 2);
  sow(world, 6, 'carrot', 0.5, 1);
  state.tool = 'can';
  state.selectedSeed = 'radish';
  state.message = 'Day 1: plant your first seeds, water them, and watch the garden wake up.';
  const r = plotRect(1);
  return { canAt: { x: r.x + r.w / 2 + 20, y: r.y + 30 }, dropsAt: { x: r.x + r.w / 2, y: r.y + r.h - 20 } };
}
