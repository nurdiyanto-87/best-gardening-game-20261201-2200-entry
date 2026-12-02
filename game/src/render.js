// Everything the garden canvas shows: the sky and its weather, four wooden beds with
// five plots each, every crop at every stage of growth, the watering can in hand, and
// the droplets, sparkles, leaves and snow that make the garden feel alive. The HUD
// (coins, seeds, calendar) is DOM; this file only paints the canvas.
import { BEDS, CROPS, GARDEN, PLOTS_PER_BED, SEASON_STYLE } from './config.js';
import { seasonOf, stageOf } from './world.js';

/** Logical size of the garden canvas, in CSS pixels. */
export const GARDEN_W = 860;
export const GARDEN_H = 656;

const BED_X = 30;
const BED_W = 800;
const BED_H = 128;
const BED_GAP = 16;
const BED_TOP = 80;
const PLOT_W = 150;
const PLOT_H = 112;
const PLOT_GAP = 10;

/** The rectangle of one plot, in canvas pixels. */
export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const slot = index % PLOTS_PER_BED;
  return {
    x: BED_X + 5 + slot * (PLOT_W + PLOT_GAP),
    y: BED_TOP + bed * (BED_H + BED_GAP) + 8,
    w: PLOT_W,
    h: PLOT_H,
  };
}

/** Which plot, if any, a canvas point falls in (-1 when none). */
export function plotAt(x, y) {
  for (let index = 0; index < BEDS * PLOTS_PER_BED; index += 1) {
    const r = plotRect(index);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return index;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One plant, drawn by crop and stage, centred on (cx, baseY). */
function drawPlant(ctx, cropKey, stage, cx, baseY, size, thirsty, time) {
  const crop = CROPS[cropKey];
  const sway = Math.sin(time * 1.4 + cx * 0.05) * (thirsty ? 0.5 : 2);
  const droop = thirsty ? 0.35 : 0;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 'seed') {
    ctx.fillStyle = '#5a3d24';
    ellipse(ctx, 0, -2, 10, 4);
    ctx.fillStyle = crop.color;
    ellipse(ctx, -3, -4, 2.5, 2.5);
    ellipse(ctx, 3, -4, 2.5, 2.5);
    ctx.restore();
    return;
  }
  if (stage === 'sprout') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0, -10, 0, -14);
    ctx.stroke();
    leaf(ctx, 0, -14, 14, -0.7 - droop, crop.leaf);
    leaf(ctx, 0, -14, 14, Math.PI + 0.7 + droop, crop.leaf);
    ctx.restore();
    return;
  }
  const height = size * (stage === 'growing' ? 0.55 : stage === 'almost' ? 0.8 : 1);
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(3, -height * 0.6, 0, -height);
  ctx.stroke();
  leaf(ctx, 0, -height * 0.45, 20, -0.8 - droop, crop.leaf);
  leaf(ctx, 0, -height * 0.6, 20, Math.PI + 0.8 + droop, crop.leaf);
  leaf(ctx, 0, -height * 0.8, 16, -0.5 - droop, crop.leaf);
  if (cropKey === 'radish') {
    ctx.fillStyle = crop.color;
    ellipse(ctx, 0, -6, 13, 11);
    ctx.fillStyle = '#f6d7db';
    ellipse(ctx, -4, -9, 4, 3);
  } else if (cropKey === 'carrot') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.lineTo(9, -8);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
  } else if (cropKey === 'tomato') {
    ctx.fillStyle = crop.color;
    ellipse(ctx, -11, -height * 0.55, 8, 8);
    ellipse(ctx, 11, -height * 0.7, 8, 8);
    ellipse(ctx, 0, -height * 0.9, 9, 9);
    ctx.fillStyle = '#ff8a7a';
    ellipse(ctx, -13, -height * 0.55 - 2, 2.5, 2.5);
    ellipse(ctx, -2, -height * 0.9 - 2, 2.5, 2.5);
  } else if (cropKey === 'pumpkin') {
    ctx.fillStyle = crop.color;
    ellipse(ctx, 0, -10, 20, 15);
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.quadraticCurveTo(-6, -10, 0, 4);
    ctx.moveTo(0, -25);
    ctx.quadraticCurveTo(6, -10, 0, 4);
    ctx.stroke();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(8, -32, 14, -28);
    ctx.stroke();
  } else if (cropKey === 'sunflower') {
    ctx.fillStyle = crop.color;
    for (let petal = 0; petal < 10; petal += 1) {
      const a = (petal / 10) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 13, -height - 2 + Math.sin(a) * 13, 7, 4);
    }
    ctx.fillStyle = '#6b4423';
    ellipse(ctx, 0, -height - 2, 9, 9);
    ctx.fillStyle = '#8a5a33';
    ellipse(ctx, -3, -height - 4, 2, 2);
    ellipse(ctx, 3, -height - 1, 2, 2);
  }
  if (stage === 'mature') {
    const twinkle = 0.5 + 0.5 * Math.sin(time * 3 + cx);
    ctx.fillStyle = `rgba(255, 235, 120, ${0.35 + 0.55 * twinkle})`;
    for (const [dx, dy] of [[-22, -height - 8], [22, -height * 0.5], [0, -height - 20]]) {
      ctx.beginPath();
      ctx.moveTo(dx, dy - 5);
      ctx.lineTo(dx + 1.6, dy - 1.6);
      ctx.lineTo(dx + 5, dy);
      ctx.lineTo(dx + 1.6, dy + 1.6);
      ctx.lineTo(dx, dy + 5);
      ctx.lineTo(dx - 1.6, dy + 1.6);
      ctx.lineTo(dx - 5, dy);
      ctx.lineTo(dx - 1.6, dy - 1.6);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The watering can, drawn where the mouse is while it is the active tool. */
function drawCan(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // Spout, pointing down-left toward the soil, with its rose head.
  ctx.fillStyle = '#3a93c4';
  ctx.beginPath();
  ctx.moveTo(-18, -2);
  ctx.lineTo(-40, 16);
  ctx.lineTo(-34, 20);
  ctx.lineTo(-12, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f7aa5';
  ellipse(ctx, -42, 18, 7, 5);
  // Body.
  ctx.fillStyle = '#4db2e8';
  roundRect(ctx, -20, -14, 42, 28, 9);
  ctx.fill();
  ctx.fillStyle = '#bfe6f7';
  roundRect(ctx, -14, -10, 28, 5, 2);
  ctx.fill();
  // Handle on the right.
  ctx.strokeStyle = '#3a93c4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(24, 0, 11, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GARDEN_W * dpr;
  canvas.height = GARDEN_H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const clouds = [
    { x: 90, y: 34, s: 1.0, v: 4 },
    { x: 420, y: 22, s: 0.7, v: 6 },
    { x: 680, y: 44, s: 0.85, v: 5 },
  ];
  const particles = [];
  let ambientTimer = 0;

  function burst(x, y, kind) {
    for (let i = 0; i < (kind === 'drop' ? 14 : 10); i += 1) {
      particles.push({
        kind,
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 30,
        vy: kind === 'drop' ? 40 + Math.random() * 60 : -20 - Math.random() * 30,
        life: 0.7 + Math.random() * 0.5,
        age: 0,
        size: 2 + Math.random() * 3,
      });
    }
  }

  function drawSky(style, season, weather, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, BED_TOP);
    gradient.addColorStop(0, style.skyTop);
    gradient.addColorStop(1, style.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GARDEN_W, BED_TOP);
    ctx.fillStyle = style.sun;
    ctx.beginPath();
    ctx.arc(790, 40, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = style.sun;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    for (let ray = 0; ray < 8; ray += 1) {
      const a = (ray / 8) * Math.PI * 2 + time * 0.05;
      ctx.beginPath();
      ctx.moveTo(790 + Math.cos(a) * 32, 40 + Math.sin(a) * 32);
      ctx.lineTo(790 + Math.cos(a) * 42, 40 + Math.sin(a) * 42);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = weather === 'Rainy' || weather === 'Snowy' ? '#9aa5ad' : 'rgba(255,255,255,0.92)';
    for (const cloud of clouds) {
      const cx = ((cloud.x + time * cloud.v) % (GARDEN_W + 160)) - 80;
      ellipse(ctx, cx, cloud.y, 34 * cloud.s, 13 * cloud.s);
      ellipse(ctx, cx + 22 * cloud.s, cloud.y + 3, 24 * cloud.s, 10 * cloud.s);
      ellipse(ctx, cx - 24 * cloud.s, cloud.y + 4, 20 * cloud.s, 9 * cloud.s);
    }
  }

  function drawBeds(state, style, time) {
    ctx.fillStyle = style.grass;
    ctx.fillRect(0, BED_TOP, GARDEN_W, GARDEN_H - BED_TOP);
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let row = 0; row < 5; row += 1) {
      ctx.fillRect(0, BED_TOP + 60 + row * 120, GARDEN_W, 26);
    }
    for (let bed = 0; bed < BEDS; bed += 1) {
      const y = BED_TOP + bed * (BED_H + BED_GAP);
      ctx.fillStyle = '#6e4525';
      roundRect(ctx, BED_X, y, BED_W, BED_H, 10);
      ctx.fill();
      ctx.fillStyle = '#8a5a33';
      roundRect(ctx, BED_X + 3, y + 3, BED_W - 6, BED_H - 6, 8);
      ctx.fill();
      for (let slot = 0; slot < PLOTS_PER_BED; slot += 1) {
        const index = bed * PLOTS_PER_BED + slot;
        const plot = state.plots[index];
        const r = plotRect(index);
        ctx.fillStyle = plot.moisture >= 2 ? style.soilWet : plot.moisture === 1 ? style.soil : '#8a6a45';
        roundRect(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 2;
        for (let furrow = 1; furrow < 4; furrow += 1) {
          ctx.beginPath();
          ctx.moveTo(r.x + 8, r.y + (r.h / 4) * furrow);
          ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * furrow);
          ctx.stroke();
        }
        if (plot.crop) {
          const thirsty = plot.moisture === 0;
          drawPlant(ctx, plot.crop, stageOf(plot), r.x + r.w / 2, r.y + r.h - 12, 52, thirsty, time);
          if (thirsty && stageOf(plot) !== 'mature') {
            ctx.fillStyle = '#3a93c4';
            ctx.beginPath();
            ctx.moveTo(r.x + r.w - 16, r.y + 8);
            ctx.quadraticCurveTo(r.x + r.w - 8, r.y + 18, r.x + r.w - 16, r.y + 22);
            ctx.quadraticCurveTo(r.x + r.w - 24, r.y + 18, r.x + r.w - 16, r.y + 8);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.font = '12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('empty plot', r.x + r.w / 2, r.y + r.h / 2 + 4);
        }
        if (plot.moisture >= 2) {
          ctx.fillStyle = 'rgba(120,190,235,0.5)';
          ellipse(ctx, r.x + 16, r.y + r.h - 10, 12, 3);
          ellipse(ctx, r.x + r.w - 20, r.y + 12, 10, 3);
        }
      }
    }
  }

  function drawParticles(dt, season) {
    ambientTimer -= dt;
    if (ambientTimer <= 0) {
      ambientTimer = 0.4;
      const kind = season === 'Autumn' ? 'leaf' : season === 'Winter' ? 'snow' : season === 'Spring' ? 'petal' : 'pollen';
      particles.push({
        kind, x: Math.random() * GARDEN_W, y: -6,
        vx: (Math.random() - 0.5) * 14, vy: 18 + Math.random() * 22,
        life: 6, age: 0, size: 2 + Math.random() * 3,
      });
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'leaf') {
        ctx.fillStyle = '#e0642b';
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.age * 3);
        ctx.fillRect(-p.size, -p.size / 2, p.size * 2, p.size);
        ctx.restore();
      } else if (p.kind === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ellipse(ctx, p.x, p.y, p.size, p.size);
      } else if (p.kind === 'petal') {
        ctx.fillStyle = '#ffb7c9';
        ellipse(ctx, p.x, p.y, p.size, p.size * 0.6);
      } else if (p.kind === 'pollen') {
        ctx.fillStyle = 'rgba(255,240,150,0.8)';
        ellipse(ctx, p.x, p.y, p.size * 0.6, p.size * 0.6);
      } else if (p.kind === 'drop') {
        ctx.fillStyle = '#4db2e8';
        ellipse(ctx, p.x, p.y, 2.5, 4);
      } else {
        ctx.fillStyle = '#ffe878';
        ellipse(ctx, p.x, p.y, p.size * 0.6, p.size * 0.6);
      }
    }
  }

  function draw(state, mouse, time, dt) {
    const season = seasonOf(state.day);
    const style = SEASON_STYLE[season];
    ctx.clearRect(0, 0, GARDEN_W, GARDEN_H);
    drawSky(style, season, state.weather, time);
    drawBeds(state, style, time);
    drawParticles(dt, season);
    if (state.tool === 'can' && mouse.inside) {
      drawCan(ctx, mouse.x, mouse.y - 10, -0.12);
    }
  }

  return { draw, burst, plotAt, plotRect };
}
