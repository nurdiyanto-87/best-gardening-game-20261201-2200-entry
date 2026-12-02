// Every tuning number and colour in one place. The page is a fixed 1280x800 desktop
// layout: a top bar, a seed panel on the left, a harvest panel on the right, a toolbar
// at the bottom, and the garden canvas in the middle. The renderer scales the canvas
// to its box, so no rule below depends on the window size.

export const PAGE = { width: 1280, height: 800 };
export const GARDEN = { x: 210, y: 64, width: 860, height: 656 };

export const BEDS = 4;
export const PLOTS_PER_BED = 5;
export const SEASON_DAYS = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const GOAL_COINS = 250;
export const GOAL_DAY = 30; // the last day of Autumn; reach the goal by then
export const START_COINS = 20;
/** How many waterings the can holds each morning; rain is free, the can is not. */
export const WATER_PER_DAY = 6;

/** One crop: how long it takes, what it costs and pays, and the season it loves. */
export const CROPS = {
  radish: {
    name: 'Radish', days: 2, cost: 1, sell: 4, season: 'Spring',
    color: '#e0495a', leaf: '#3f9e4d',
    blurb: 'Quick and peppery. Loves spring.',
  },
  carrot: {
    name: 'Carrot', days: 3, cost: 2, sell: 7, season: 'Spring',
    color: '#f08a24', leaf: '#4da34d',
    blurb: 'Sweet roots, three days in the ground.',
  },
  tomato: {
    name: 'Tomato', days: 4, cost: 3, sell: 10, season: 'Summer',
    color: '#d9382b', leaf: '#3d8b40',
    blurb: 'Sun-ripened. Summer pays double time.',
  },
  pumpkin: {
    name: 'Pumpkin', days: 5, cost: 4, sell: 15, season: 'Autumn',
    color: '#ef7d1a', leaf: '#2f7d32',
    blurb: 'The autumn showpiece. Big, slow, worth it.',
  },
  sunflower: {
    name: 'Sunflower', days: 3, cost: 2, sell: 8, season: null,
    color: '#f6c945', leaf: '#4d8f3a',
    blurb: 'Grows in any season and brightens the beds.',
  },
};
export const CROP_KEYS = ['radish', 'carrot', 'tomato', 'pumpkin', 'sunflower'];

export const TOOL = { SEED: 'seed', CAN: 'can', HAND: 'hand', SHOVEL: 'shovel' };

/** Sky, soil and light per season, so the garden reads differently all year. */
export const SEASON_STYLE = {
  Spring: { skyTop: '#9fd8f2', skyBottom: '#e8f7df', sun: '#ffd94d', soil: '#6b4a2f', soilWet: '#4e3421', grass: '#7ec850', accent: '#ff8fb2' },
  Summer: { skyTop: '#6ec1f0', skyBottom: '#fdf3c4', sun: '#ffcf3d', soil: '#7a5233', soilWet: '#54371f', grass: '#5dbb45', accent: '#ff5a5a' },
  Autumn: { skyTop: '#f2b880', skyBottom: '#fdeecf', sun: '#ff9d2e', soil: '#6e4527', soilWet: '#4c2f18', grass: '#c98f3d', accent: '#e0642b' },
  Winter: { skyTop: '#b8cfe0', skyBottom: '#eef4f8', sun: '#fff3c4', soil: '#5d4a3d', soilWet: '#42342a', grass: '#a8b8a0', accent: '#7fb2d9' },
};

export const PALETTE = {
  wood: '#8a5a33',
  woodDark: '#6e4525',
  panel: '#fff8ea',
  panelEdge: '#d9c39a',
  text: '#3a2c1c',
  muted: '#8a7a63',
  gold: '#c9962e',
  water: '#4db2e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best coins-earned total is kept between visits (this browser only). */
export const BEST_KEY = 'verdant-acres.best';
