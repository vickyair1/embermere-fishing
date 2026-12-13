// All drawing for Embermere: sky, water cross-section, fish, angler, HUD.
// The lake is shown cut open, so the player reads depth, shadows and the
// hooked fish under the surface while the line stays visible above it.

import { SPECIES, SPOTS, GEAR, speciesById } from './species.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 308;
export const PIER_X = 232;

const SKY_KEYS = [
  { h: 4.5, top: '#1b2340', mid: '#3a3f6b', low: '#8a5a6b', sun: '#f2c48d', water: '#1d3550', deep: '#0c1a2c' },
  { h: 6.5, top: '#5d7fb8', mid: '#e8a06b', low: '#ffd9a0', sun: '#fff0c0', water: '#2e6b7a', deep: '#14384a' },
  { h: 10,  top: '#4a90c4', mid: '#8fc8e8', low: '#d8f0f4', sun: '#fffbe8', water: '#2a7d8f', deep: '#14455c' },
  { h: 16,  top: '#4a84b8', mid: '#9cc4dc', low: '#f0dcb0', sun: '#ffedb8', water: '#2a7284', deep: '#123e54' },
  { h: 18.6, top: '#4a4478', mid: '#c45a4a', low: '#ffb060', sun: '#ffcf7a', water: '#27566e', deep: '#10283e' },
  { h: 20,  top: '#141c38', mid: '#2c3460', low: '#6b4a68', sun: '#e8ecff', water: '#16304a', deep: '#081426' },
  { h: 24,  top: '#0e1428', mid: '#1e2748', low: '#3a3358', sun: '#e8ecff', water: '#12283e', deep: '#060f1e' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}
export function skyAt(hour) {
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const t = Math.min(1, Math.max(0, (hour - a.h) / Math.max(0.001, b.h - a.h)));
  const out = {};
  for (const k of ['top', 'mid', 'low', 'sun', 'water', 'deep']) out[k] = mix(a[k], b[k], t);
  return out;
}

function seeded(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawFishShape(ctx, sp, x, y, len, dir, wiggle, alpha = 1) {
  const hgt = len * (sp.pattern === 'ribbon' ? 0.14 : sp.pattern === 'plates' ? 0.24 : 0.27);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const bend = Math.sin(wiggle) * len * 0.06;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.9 + bend, -len * 0.66, -hgt * 0.95 + bend);
  ctx.quadraticCurveTo(-len * 0.56, bend * 0.6, -len * 0.66, hgt * 0.95 + bend);
  ctx.quadraticCurveTo(-len * 0.62, hgt * 0.9 + bend, -len * 0.42, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, sp.hue);
  grad.addColorStop(0.55, sp.hue);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  const body = new Path2D();
  body.moveTo(len * 0.5, 0);
  body.quadraticCurveTo(len * 0.28, -hgt, -len * 0.1, -hgt * 0.82);
  body.quadraticCurveTo(-len * 0.44, -hgt * 0.4, -len * 0.46, 0);
  body.quadraticCurveTo(-len * 0.44, hgt * 0.4, -len * 0.1, hgt * 0.82);
  body.quadraticCurveTo(len * 0.28, hgt, len * 0.5, 0);
  ctx.fill(body);
  // dorsal fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -hgt * 0.78);
  ctx.quadraticCurveTo(-len * 0.05, -hgt * 1.35, -len * 0.24, -hgt * 0.72);
  ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.6, len * 0.12, -hgt * 0.78);
  ctx.fill();
  // pattern
  ctx.save();
  ctx.clip(body);
  drawPattern(ctx, sp, len, hgt, wiggle);
  ctx.restore();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.5, len * 0.02);
  ctx.beginPath();
  ctx.arc(len * 0.26, 0, hgt * 0.72, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#101820';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.22, Math.max(2, len * 0.045), 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.3, Math.max(1, len * 0.016), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.5)';
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.08, len * 0.05, 0.4, 2.4); ctx.stroke();
  if (sp.pattern === 'whiskers') {
    ctx.strokeStyle = sp.belly;
    ctx.lineWidth = Math.max(1.5, len * 0.018);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, s * hgt * 0.15);
      ctx.quadraticCurveTo(len * 0.66, s * hgt * 0.5, len * 0.6, s * hgt * 0.95);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, sp, len, hgt, wiggle) {
  ctx.globalAlpha *= 0.55;
  if (sp.pattern === 'bars' || sp.pattern === 'stripe') {
    ctx.fillStyle = sp.fin;
    const n = sp.pattern === 'bars' ? 5 : 1;
    for (let i = 0; i < n; i++) {
      const x = len * 0.22 - i * len * 0.15;
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, hgt * 0.95, 0.25, 0, 7);
      ctx.fill();
    }
    if (sp.pattern === 'stripe') {
      ctx.fillRect(-len * 0.46, -hgt * 0.12, len * 0.96, hgt * 0.24);
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'mottle' || sp.pattern === 'ember') {
    ctx.fillStyle = sp.pattern === 'ember' ? '#ffb347' : sp.fin;
    for (let i = 0; i < 16; i++) {
      const x = -len * 0.42 + seeded(i * 3 + len) * len * 0.85;
      const y = (seeded(i * 7 + 1) - 0.5) * hgt * 1.4;
      ctx.beginPath();
      ctx.arc(x, y, len * (0.02 + seeded(i) * 0.03), 0, 7);
      ctx.fill();
    }
  } else if (sp.pattern === 'koi') {
    ctx.fillStyle = '#c8402a';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.3 + i * len * 0.17, (seeded(i * 5) - 0.5) * hgt, len * 0.11, hgt * 0.5, seeded(i) * 2, 0, 7);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales' || sp.pattern === 'plates' || sp.pattern === 'shine') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.38 + i * len * 0.12 + (r % 2) * len * 0.06, -hgt * 0.45 + r * hgt * 0.45, len * 0.07, 0.3, 2.8);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'moon') {
    ctx.fillStyle = '#f4f6ff';
    ctx.beginPath(); ctx.arc(-len * 0.05, -hgt * 0.1, hgt * 0.42, 0, 7); ctx.fill();
    ctx.fillStyle = sp.hue;
    ctx.beginPath(); ctx.arc(len * 0.04, -hgt * 0.28, hgt * 0.36, 0, 7); ctx.fill();
  }
  ctx.globalAlpha /= 0.55;
}

function drawSky(ctx, st, t) {
  const sky = skyAt(st.hour);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y + 40);
  g.addColorStop(0, sky.top); g.addColorStop(0.55, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  const night = st.hour > 19.3 || st.hour < 5.6;
  if (night) {
    for (let i = 0; i < 130; i++) {
      const x = seeded(i * 13) * W, y = seeded(i * 29) * (WATER_Y - 60);
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.fillStyle = '#eef2ff';
      ctx.fillRect(x, y, seeded(i) > 0.9 ? 2.4 : 1.4, seeded(i) > 0.9 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
    // moon
    const mx = 1050, my = 84;
    const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 110);
    glow.addColorStop(0, 'rgba(230,238,255,0.5)'); glow.addColorStop(1, 'rgba(230,238,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = '#f2f4ff';
    ctx.beginPath(); ctx.arc(mx, my, 30, 0, 7); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(mx + 14, my - 8, 26, 0, 7); ctx.fill();
  } else {
    const dayT = Math.min(1, Math.max(0, (st.hour - 5.5) / 14.5));
    const sx = 180 + dayT * 900;
    const sy = WATER_Y - 40 - Math.sin(dayT * Math.PI) * 210;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
    glow.addColorStop(0, 'rgba(255,220,150,0.75)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = sky.sun;
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  }
  // far hills + pines
  ctx.fillStyle = night ? '#1a2440' : '#4a6b7a';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.004 + 2) * 34 - seeded(x) * 12);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = night ? '#121c30' : '#33503f';
  for (let i = 0; i < 46; i++) {
    const x = seeded(i * 41) * W;
    const base = WATER_Y - 30 - Math.sin(x * 0.004 + 2) * 30;
    const hgt = 26 + seeded(i * 7) * 34;
    ctx.beginPath();
    ctx.moveTo(x, base - hgt); ctx.lineTo(x - hgt * 0.22, base); ctx.lineTo(x + hgt * 0.22, base);
    ctx.closePath(); ctx.fill();
  }
  // clouds / mist
  ctx.fillStyle = night ? 'rgba(200,210,240,0.08)' : 'rgba(255,244,230,0.34)';
  for (let i = 0; i < 7; i++) {
    const cx = ((seeded(i * 17) * W + t * (4 + i)) % (W + 260)) - 130;
    const cy = 44 + seeded(i * 23) * 110;
    for (const [dx, dy, r] of [[0, 0, 42], [38, 6, 30], [-38, 8, 28], [12, -14, 26]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, 7); ctx.fill();
    }
  }
  // birds
  if (!night) {
    ctx.strokeStyle = 'rgba(30,45,60,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((seeded(i * 31) * W + t * 22) % (W + 80)) - 40;
      const by = 70 + seeded(i * 3) * 70 + Math.sin(t * 2 + i) * 5;
      const flap = Math.sin(t * 9 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx, by - 3, bx + 9, by + flap);
      ctx.stroke();
    }
  }
  return sky;
}

function drawWater(ctx, st, t, sky) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, sky.water); g.addColorStop(1, sky.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // light rays
  ctx.save();
  ctx.globalAlpha = st.hour > 19.3 ? 0.05 : 0.13;
  ctx.fillStyle = '#fff3cf';
  for (let i = 0; i < 6; i++) {
    const x = 340 + i * 150 + Math.sin(t * 0.3 + i) * 24;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 46, WATER_Y);
    ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // surface shimmer
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = WATER_Y + Math.sin(x * 0.035 + t * 2.4) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < 60; i++) {
    const x = seeded(i * 19) * W;
    const y = WATER_Y + 8 + seeded(i * 43) * 60;
    ctx.globalAlpha = 0.1 + 0.25 * Math.abs(Math.sin(t * 1.6 + i * 1.7));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, 14 + seeded(i) * 30, 2);
  }
  ctx.globalAlpha = 1;
  // lake bed, rocks, weeds, wreck silhouette by spot
  ctx.fillStyle = 'rgba(8,20,30,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 50) ctx.lineTo(x, H - 26 - Math.sin(x * 0.006) * 16 - seeded(x * 2) * 10);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = 300 + seeded(i * 53) * 940;
    const sway = Math.sin(t * 1.1 + i * 1.3) * 7;
    ctx.strokeStyle = i % 3 ? 'rgba(46,120,90,0.75)' : 'rgba(70,150,105,0.8)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x, H - 24);
    ctx.quadraticCurveTo(x + sway, H - 80, x + sway * 1.7, H - 120 - seeded(i) * 70);
    ctx.stroke();
  }
  if (st.spot === 'wreck' || st.spot === 'deep') {
    ctx.fillStyle = 'rgba(10,18,28,0.8)';
    ctx.save();
    ctx.translate(820, H - 58); ctx.rotate(-0.06);
    ctx.fillRect(-120, -16, 240, 20);
    ctx.beginPath(); ctx.arc(-70, 16, 30, 0, 7); ctx.stroke();
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(10,18,28,0.8)';
    ctx.beginPath(); ctx.arc(-70, 14, 30, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(80, 14, 30, 0, 7); ctx.stroke();
    ctx.fillRect(-20, -58, 12, 46); ctx.fillRect(40, -44, 10, 32);
    ctx.restore();
  }
  if (st.spot === 'falls') {
    const fg = ctx.createLinearGradient(1130, 90, 1130, WATER_Y);
    fg.addColorStop(0, 'rgba(230,248,255,0.0)');
    fg.addColorStop(1, 'rgba(230,248,255,0.75)');
    ctx.fillStyle = fg;
    ctx.fillRect(1146, 96, 74, WATER_Y - 96);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 22; i++) {
      const x = 1150 + seeded(i * 7) * 66;
      const y = 110 + ((seeded(i * 11) * 300 + t * 190) % (WATER_Y - 110));
      ctx.fillRect(x, y, 2.5, 16);
    }
  }
  // bubbles
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 34; i++) {
    const x = 320 + seeded(i * 61) * 920;
    const y = H - ((seeded(i * 37) * 380 + t * (16 + seeded(i) * 22)) % 380);
    if (y < WATER_Y + 14) continue;
    ctx.beginPath(); ctx.arc(x + Math.sin(t * 2 + i) * 4, y, 1.6 + seeded(i * 3) * 2.6, 0, 7); ctx.stroke();
  }
}

function drawPierAndAngler(ctx, st, t) {
  const deckY = WATER_Y - 6;
  // posts + planks
  ctx.fillStyle = '#4a3421';
  for (const x of [26, 118, 208, 286]) ctx.fillRect(x, deckY, 13, 190);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7a5636' : '#86623e';
    ctx.fillRect(i * 38 - 6, deckY - 12, 36, 13);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, deckY + 1, 330, 5);
  // lantern post
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(52, deckY - 118, 7, 108);
  ctx.fillRect(52, deckY - 118, 44, 6);
  const lampGlow = ctx.createRadialGradient(92, deckY - 96, 4, 92, deckY - 96, 74);
  const lampOn = st.hour > 17.4 || st.hour < 7;
  lampGlow.addColorStop(0, lampOn ? 'rgba(255,190,90,0.85)' : 'rgba(255,220,160,0.25)');
  lampGlow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(10, deckY - 178, 170, 170);
  ctx.fillStyle = '#2c2114';
  ctx.fillRect(80, deckY - 114, 24, 32);
  ctx.fillStyle = lampOn ? '#ffd98a' : '#c9b896';
  ctx.fillRect(84, deckY - 110, 16, 24);
  // bucket + creel
  ctx.fillStyle = '#8a4a2e';
  ctx.beginPath();
  ctx.moveTo(150, deckY - 12); ctx.lineTo(158, deckY - 44); ctx.lineTo(190, deckY - 44); ctx.lineTo(198, deckY - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a85f3a'; ctx.fillRect(156, deckY - 48, 36, 7);
  if (st.catchCount > 0) {
    const sp = speciesById(st.log[st.log.length - 1].species);
    drawFishShape(ctx, sp, 174, deckY - 50, 44, 1, t * 7);
  }
  // angler
  const ax = PIER_X, ay = deckY - 12;
  const lean = st.lean * 10 + (st.phase === 'fight' ? -6 : 0);
  const bob = Math.sin(t * 1.8) * 1.6;
  ctx.save();
  ctx.translate(ax, ay + bob);
  // legs + boots
  ctx.strokeStyle = '#3d4a5c'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-13, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(17, -4); ctx.stroke();
  ctx.fillStyle = '#2c2114';
  ctx.fillRect(-24, -8, 20, 8); ctx.fillRect(10, -8, 20, 8);
  // coat
  ctx.fillStyle = '#b8542e';
  ctx.beginPath();
  ctx.moveTo(-15 + lean * 0.4, -104); ctx.lineTo(17 + lean * 0.4, -104);
  ctx.lineTo(21, -48); ctx.lineTo(-17, -48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9c4525'; ctx.fillRect(-17, -58, 38, 8);
  // scarf
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.moveTo(6 + lean * 0.4, -102);
  ctx.quadraticCurveTo(-26 - Math.sin(t * 3) * 4, -92, -34 - Math.sin(t * 3.4) * 6, -72);
  ctx.lineTo(-18, -70);
  ctx.quadraticCurveTo(-8, -88, 12 + lean * 0.4, -94);
  ctx.closePath(); ctx.fill();
  // head + hat
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(2 + lean * 0.5, -118, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d7d4a';
  ctx.beginPath(); ctx.ellipse(2 + lean * 0.5, -128, 25, 6, -0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(2 + lean * 0.5, -130, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#33491f'; ctx.fillRect(-13 + lean * 0.5, -134, 30, 5);
  ctx.fillStyle = '#20262e';
  ctx.beginPath(); ctx.arc(10 + lean * 0.5, -118, 2.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#a86a44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(9 + lean * 0.5, -110, 5, 0.3, 2.2); ctx.stroke();
  // arms to rod grip
  const grip = rodGrip(st);
  ctx.strokeStyle = '#b8542e'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(8 + lean * 0.4, -96); ctx.lineTo(grip.x - ax, grip.y - ay - bob + 6); ctx.stroke();
  ctx.strokeStyle = '#a04a28';
  ctx.beginPath(); ctx.moveTo(4 + lean * 0.4, -88); ctx.lineTo(grip.x - ax - 14, grip.y - ay - bob + 12); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(grip.x - ax, grip.y - ay - bob + 6, 6, 0, 7); ctx.fill();
  ctx.restore();
  drawRod(ctx, st, t);
}

export function rodGrip(st) {
  return { x: PIER_X + 34 + st.lean * 8, y: WATER_Y - 104 };
}
export function rodTip(st) {
  const bend = st.phase === 'fight' ? 26 + st.tension * 44 : st.phase === 'cast' ? -30 : 8;
  return { x: PIER_X + 196, y: WATER_Y - 196 + bend };
}

function drawRod(ctx, st, t) {
  const grip = rodGrip(st);
  const tip = rodTip(st);
  const midX = (grip.x + tip.x) / 2 + 16;
  const midY = (grip.y + tip.y) / 2 - 26 + (st.phase === 'fight' ? st.tension * 30 : 0);
  ctx.strokeStyle = '#5d4028';
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 14); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = st.gear.rod >= 2 ? '#7a4a8c' : '#8a6238';
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c9a44a';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 14, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#8f6d24';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 14, 5, 0, 7); ctx.fill();
  // guides
  ctx.strokeStyle = 'rgba(230,230,230,0.8)'; ctx.lineWidth = 1.6;
  for (const f of [0.35, 0.6, 0.85]) {
    const x = (1 - f) * (1 - f) * grip.x + 2 * (1 - f) * f * midX + f * f * tip.x;
    const y = (1 - f) * (1 - f) * grip.y + 2 * (1 - f) * f * midY + f * f * tip.y;
    ctx.beginPath(); ctx.arc(x, y + 5, 4, 0, 7); ctx.stroke();
  }
}

function drawLineAndBobber(ctx, st, t) {
  const tip = rodTip(st);
  if (st.phase === 'aim' || st.phase === 'title' || st.phase === 'shop' || st.phase === 'log' || st.phase === 'dayend') {
    // lure dangling from the tip, swaying
    const lx = tip.x + Math.sin(t * 1.6) * 9;
    const ly = tip.y + 64;
    ctx.strokeStyle = 'rgba(240,248,255,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + Math.sin(t * 1.6) * 4, tip.y + 34, lx, ly);
    ctx.stroke();
    drawLure(ctx, lx, ly, st.gear.lure, t);
    return;
  }
  const leapY = st.phase === 'fight' && st.leap > 0 ? Math.sin(st.leap * Math.PI) * 150 : 0;
  const target = { x: st.hookPos.x, y: st.hookPos.y - leapY };
  const sag = st.phase === 'fight' ? 6 + (1 - st.tension) * 30 : 46;
  ctx.strokeStyle = st.phase === 'fight' && st.tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = st.phase === 'fight' ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) - 30 + sag, target.x, target.y);
  ctx.stroke();
  if (st.phase === 'wait' || st.phase === 'bite' || st.phase === 'cast') {
    // bobber
    const dip = st.phase === 'bite' ? 13 : Math.sin(t * 2.6) * 3 + (st.nibble > 0 ? 6 : 0);
    const bx = st.bobber.x, by = WATER_Y + dip;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 14 + i * 15 + ((t * 26 + i * 12) % 15);
      ctx.globalAlpha = 0.5 - i * 0.14;
      ctx.beginPath(); ctx.ellipse(bx, WATER_Y + 3, r, r * 0.24, 0, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#c8402a';
    ctx.beginPath(); ctx.arc(bx, by, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(bx - 1.6, by - 22, 3.2, 14);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(bx, by - 24, 4, 0, 7); ctx.fill();
    if (st.phase === 'bite') {
      ctx.font = '900 54px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd94a';
      ctx.strokeStyle = '#7a2c14'; ctx.lineWidth = 7;
      const pop = 1 + Math.sin(t * 18) * 0.08;
      ctx.save(); ctx.translate(bx, by - 58); ctx.scale(pop, pop);
      ctx.strokeText('!', 0, 0); ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  }
}

function drawLure(ctx, x, y, tier, t) {
  const colors = ['#d8c9a8', '#c97b3f', '#b8e6ff', '#ff9a3c'];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2.2) * 0.3);
  ctx.fillStyle = colors[tier];
  ctx.beginPath(); ctx.ellipse(0, 0, 6, 10, 0, 0, 7); ctx.fill();
  if (tier >= 2) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    glow.addColorStop(0, tier >= 3 ? 'rgba(255,150,60,0.65)' : 'rgba(160,225,255,0.55)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(-32, -32, 64, 64);
  }
  ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 13, 5, 0.4, 4.6); ctx.stroke();
  ctx.restore();
}

function drawAmbientFish(ctx, st, t) {
  for (const f of st.ambient) {
    const sp = speciesById(f.species);
    const y = WATER_Y + 40 + f.depth * (H - WATER_Y - 110);
    drawFishShape(ctx, sp, f.x, y + Math.sin(t * 1.4 + f.seed) * 7, f.len, f.dir, t * 6 + f.seed, 0.92);
  }
}

function drawHookedFish(ctx, st, t) {
  if (st.phase !== 'fight' && st.phase !== 'caught') return;
  const sp = speciesById(st.hooked.species);
  const p = st.hookPos;
  const len = 84 + st.hooked.size * 104;
  const leap = st.leap > 0 ? Math.sin(st.leap * Math.PI) : 0;
  const y = p.y - leap * 150;
  ctx.save();
  ctx.translate(p.x, y);
  ctx.rotate((st.fishDir > 0 ? -0.35 : 0.35) * leap + Math.sin(t * 13) * 0.09);
  drawFishShape(ctx, sp, 0, 0, len, st.fishDir, t * 16);
  ctx.restore();
  if (leap > 0.25) {
    ctx.fillStyle = 'rgba(235,250,255,0.9)';
    for (let i = 0; i < 26; i++) {
      const a = seeded(i * 3 + Math.floor(t * 8)) * Math.PI;
      const r = 20 + seeded(i * 7) * 70 * leap;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r, WATER_Y - Math.sin(a) * r * 0.55, 2 + seeded(i) * 3, 0, 7);
      ctx.fill();
    }
  }
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(16,26,38,${alpha})`;
  ctx.strokeStyle = 'rgba(255,217,138,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill(); ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#f4ead2', align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function clockLabel(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  const names = hour < 6 ? 'first light' : hour < 11 ? 'morning' : hour < 16 ? 'midday' : hour < 18.6 ? 'golden hour' : hour < 20 ? 'dusk' : 'night';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} · ${names}`;
}

function drawHud(ctx, st, t) {
  panel(ctx, 14, 12, 1248, 54, 0.78);
  text(ctx, 'EMBERMERE', 34, 48, 27, '#ffd98a', 'left', '900');
  text(ctx, 'one long dusk', 218, 48, 17, '#c9d6e2', 'left', 'italic 600');
  const spot = SPOTS.find((s) => s.id === st.spot);
  text(ctx, `Day ${st.day} · ${clockLabel(st.hour)}`, 470, 48, 21, '#f4ead2', 'center');
  text(ctx, spot.name, 700, 48, 21, '#a8e0d8', 'center');
  text(ctx, `🐟 ${st.catchCount} caught`, 900, 48, 21, '#f4ead2', 'center');
  text(ctx, `◉ ${st.coins} coins`, 1085, 48, 22, '#ffd94a', 'center');
  text(ctx, st.muted ? 'M muted' : 'M sound', 1218, 48, 15, '#93a8ba', 'center');
  // day progress ribbon
  const dayT = Math.min(1, Math.max(0, (st.hour - 5) / 19));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(330, 56, 620, 5, 3); ctx.fill();
  const grad = ctx.createLinearGradient(330, 0, 950, 0);
  grad.addColorStop(0, '#ffb060'); grad.addColorStop(0.6, '#ffd94a'); grad.addColorStop(1, '#7d86c4');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(330, 56, 620 * dayT, 5, 3); ctx.fill();
}

function drawLogPanel(ctx, st, t) {
  const x = 952, y = 78, w = 314, h = 300;
  panel(ctx, x, y, w, h, 0.8);
  text(ctx, "TODAY'S LOG", x + 20, y + 34, 20, '#ffd98a', 'left', '900');
  text(ctx, `${st.catchCount} fish · ${st.dayCoins} coins`, x + w - 18, y + 34, 17, '#a8e0d8', 'right');
  ctx.strokeStyle = 'rgba(255,217,138,0.35)';
  ctx.beginPath(); ctx.moveTo(x + 18, y + 48); ctx.lineTo(x + w - 18, y + 48); ctx.stroke();
  const rows = st.log.slice(-5).reverse();
  if (!rows.length) {
    text(ctx, 'Nothing yet. The lake is patient.', x + 20, y + 86, 17, '#c9d6e2');
    text(ctx, 'Cast far for deep fish,', x + 20, y + 114, 16, '#93a8ba');
    text(ctx, 'near for bold little ones.', x + 20, y + 138, 16, '#93a8ba');
  }
  rows.forEach((c, i) => {
    const sp = speciesById(c.species);
    const ry = y + 82 + i * 36;
    drawFishShape(ctx, sp, x + 38, ry - 6, 52, 1, t * 5 + i);
    text(ctx, sp.name, x + 74, ry, 15, '#f4ead2');
    text(ctx, `${c.kg.toFixed(1)}kg${'★'.repeat(c.stars)}`, x + w - 64, ry, 14, '#ffd94a', 'right');
    text(ctx, `${c.coins}◉`, x + w - 18, ry, 16, '#ffd94a', 'right');
  });
  const errand = st.errands.find((e) => !e.done);
  if (errand) {
    text(ctx, 'Errand:', x + 20, y + h - 40, 15, '#93a8ba');
    text(ctx, errand.text, x + 20, y + h - 16, 16, '#f4ead2');
    text(ctx, `+${errand.reward}◉`, x + w - 18, y + h - 16, 16, '#ffd94a', 'right');
  }
}

function drawPrompt(ctx, st, t) {
  const msgs = {
    title: 'Click or press SPACE to begin the day',
    aim: 'Move mouse to aim · hold SPACE / mouse to charge the cast, release to throw',
    cast: 'Away it goes…',
    wait: 'Watch the bobber. A dip is a nibble — wait for the plunge!',
    bite: 'NOW! Click or press SPACE to set the hook!',
    fight: 'Hold to reel · release when it runs · A/D lean with the fish',
    caught: 'Click to keep fishing · B shop · L log',
    shop: 'Click gear to buy · 1–5 travel · B or ESC to fish',
    log: 'Your species log · L or ESC to fish',
    dayend: 'The lake sleeps. Click for a new day.',
  };
  panel(ctx, 300, H - 52, 680, 40, 0.72);
  text(ctx, msgs[st.phase] || '', 640, H - 25, 18, st.phase === 'bite' ? '#ffd94a' : '#f4ead2', 'center');
}

function drawCastMeter(ctx, st, t) {
  if (st.phase !== 'aim') return;
  const x = 380, y = 120, w = 420;
  panel(ctx, x - 18, y - 34, w + 36, 76, 0.75);
  text(ctx, 'CAST', x, y - 8, 16, '#ffd98a', 'left', '900');
  const zone = st.aimDepth < 0.33 ? 'shallows — bold small fish' : st.aimDepth < 0.66 ? 'mid-water — perch & pike' : 'the deep — heavy, rare fish';
  text(ctx, zone, x + w, y - 8, 16, '#a8e0d8', 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath(); ctx.roundRect(x, y + 6, w, 18, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd4a8'); grad.addColorStop(0.7, '#ffd94a'); grad.addColorStop(1, '#ff7a4a');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y + 6, w * Math.max(0.02, st.castPower), 18, 9); ctx.fill();
  // target marker on the water
  const tx = 430 + st.aimDepth * 470;
  ctx.strokeStyle = 'rgba(255,217,74,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(tx, WATER_Y + 4, 30 + Math.sin(t * 4) * 4, 8, 0, 0, 7); ctx.stroke();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.moveTo(rodTip(st).x, rodTip(st).y);
  ctx.quadraticCurveTo((rodTip(st).x + tx) / 2, 60, tx, WATER_Y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTension(ctx, st, t) {
  if (st.phase !== 'fight') return;
  const x = 380, y = H - 118, w = 520;
  panel(ctx, x - 18, y - 36, w + 36, 104, 0.8);
  const sp = speciesById(st.hooked.species);
  text(ctx, `${sp.name} on the line!`, x, y - 10, 19, '#ffd98a', 'left', '900');
  text(ctx, st.fishRunning ? 'IT RUNS — release!' : st.reeling ? 'Reeling…' : 'It rests — reel now!', x + w, y - 10, 17, st.fishRunning ? '#ff9a7a' : '#a8e0d8', 'right');
  // tension bar with safe zone
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y + 4, w, 20, 10); ctx.fill();
  ctx.fillStyle = 'rgba(127,212,168,0.5)';
  ctx.fillRect(x + w * 0.3, y + 4, w * 0.45, 20);
  ctx.fillStyle = 'rgba(255,90,60,0.55)';
  ctx.fillRect(x + w * 0.85, y + 4, w * 0.15, 20);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd4a8'); grad.addColorStop(0.75, '#ffd94a'); grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y + 4, w * Math.max(0.02, st.tension), 20, 10); ctx.fill();
  text(ctx, 'LINE TENSION', x, y + 44, 13, '#93a8ba', 'left', '900');
  // stamina + distance
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 150, y + 32, 170, 12, 6); ctx.fill();
  ctx.fillStyle = '#7db8e8';
  ctx.beginPath(); ctx.roundRect(x + 150, y + 32, 170 * Math.max(0, st.fishStamina), 12, 6); ctx.fill();
  text(ctx, 'fish stamina', x + 150, y + 58, 12, '#93a8ba');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 350, y + 32, 170, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.roundRect(x + 350, y + 32, 170 * Math.max(0, 1 - st.lineOut), 12, 6); ctx.fill();
  text(ctx, 'line won back', x + 350, y + 58, 12, '#93a8ba');
}

function drawCaughtBanner(ctx, st, t) {
  if (st.phase !== 'caught' || !st.lastCatch) return;
  const c = st.lastCatch;
  const sp = speciesById(c.species);
  const pop = Math.min(1, st.phaseTime * 3.2);
  const scale = 0.7 + 0.3 * (1 - Math.pow(1 - pop, 3));
  ctx.save();
  ctx.translate(560, 196);
  ctx.scale(scale, scale);
  panel(ctx, -270, -92, 540, 184, 0.88);
  text(ctx, c.stars >= 2 ? 'A FINE CATCH!' : 'CAUGHT!', 0, -52, 30, '#ffd94a', 'center', '900');
  drawFishShape(ctx, sp, -120, 6, 190, 1, t * 9);
  text(ctx, sp.name, 28, -12, 27, '#f4ead2', 'left', '900');
  text(ctx, `${c.kg.toFixed(2)} kg · ${c.size.toFixed(2)} m ${'★'.repeat(c.stars)}`, 28, 20, 19, '#a8e0d8');
  text(ctx, `+${c.coins} coins · fish #${st.catchCount} today`, 28, 50, 19, '#ffd94a');
  text(ctx, sp.note, 0, 80, 16, '#c9d6e2', 'center', 'italic 600');
  ctx.restore();
}

function drawShop(ctx, st, t) {
  if (st.phase !== 'shop') return;
  ctx.fillStyle = 'rgba(8,14,24,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 92, 900, 540, 0.94);
  text(ctx, 'THE TACKLE CART', 640, 142, 34, '#ffd98a', 'center', '900');
  text(ctx, `Sell the day, mend the gear — you hold ${st.coins} coins · today was worth ${st.dayCoins}`, 640, 172, 18, '#c9d6e2', 'center');
  GEAR.forEach((g, i) => {
    const x = 226 + i * 216, y = 196, w = 196, h = 238;
    const tier = st.gear[g.id];
    const next = tier + 1;
    const cost = next < g.costs.length ? g.costs[next] : null;
    panel(ctx, x, y, w, h, 0.85);
    text(ctx, g.name.toUpperCase(), x + w / 2, y + 34, 18, '#ffd98a', 'center', '900');
    drawGearIcon(ctx, g.id, x + w / 2, y + 92, tier, t);
    text(ctx, g.tiers[tier], x + w / 2, y + 146, 17, '#f4ead2', 'center');
    text(ctx, '●'.repeat(tier + 1) + '○'.repeat(3 - tier), x + w / 2, y + 172, 17, '#ffd94a', 'center');
    if (cost !== null) {
      text(ctx, `→ ${g.tiers[next]}`, x + w / 2, y + 198, 15, '#a8e0d8', 'center');
      text(ctx, `${cost} coins`, x + w / 2, y + 222, 17, st.coins >= cost ? '#ffd94a' : '#ff9a7a', 'center');
    } else {
      text(ctx, 'finest there is', x + w / 2, y + 206, 15, '#a8e0d8', 'center');
    }
    st.shopRects[i] = { x, y, w, h, gear: g.id };
  });
  text(ctx, 'TRAVEL — spots open as the log fills', 640, 472, 18, '#ffd98a', 'center', '900');
  SPOTS.forEach((s, i) => {
    const x = 226 + i * 172, y = 488, w = 158, h = 104;
    const open = st.totalCoins >= s.unlock;
    panel(ctx, x, y, w, h, open ? 0.85 : 0.55);
    text(ctx, `${i + 1}. ${s.name}`, x + w / 2, y + 30, 16, st.spot === s.id ? '#ffd94a' : '#f4ead2', 'center');
    text(ctx, open ? s.depthName : `earn ${s.unlock} total`, x + w / 2, y + 56, 14, '#a8e0d8', 'center');
    text(ctx, open ? (st.spot === s.id ? 'you are here' : 'click to travel') : 'locked', x + w / 2, y + 82, 14, '#93a8ba', 'center');
    st.spotRects[i] = { x, y, w, h, spot: s.id, open };
  });
}

function drawGearIcon(ctx, id, x, y, tier, t) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'rod') {
    ctx.strokeStyle = tier >= 2 ? '#b88ad4' : '#c98d54'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-52, 34); ctx.quadraticCurveTo(6, -6, 58, -42); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,248,255,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(58, -42); ctx.quadraticCurveTo(64, -6, 52, 22); ctx.stroke();
    drawLure(ctx, 52, 28, tier, t);
  } else if (id === 'line') {
    ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, 14 + i * 9, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#c8402a';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
  } else if (id === 'lure') {
    drawLure(ctx, 0, -6, tier, t);
    ctx.strokeStyle = 'rgba(240,248,255,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(0, -18); ctx.stroke();
  } else {
    ctx.fillStyle = '#c9a44a';
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#8f6d24';
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 24, t * 2, t * 2 + 4); ctx.stroke();
    ctx.fillStyle = '#5d4028';
    ctx.beginPath(); ctx.arc(34, 20, 8, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawSpeciesLog(ctx, st, t) {
  if (st.phase !== 'log') return;
  ctx.fillStyle = 'rgba(8,14,24,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 150, 84, 980, 556, 0.94);
  text(ctx, 'SPECIES OF EMBERMERE', 640, 132, 32, '#ffd98a', 'center', '900');
  text(ctx, `${Object.keys(st.speciesSeen).length} of ${SPECIES.length} landed · best weights kept`, 640, 160, 17, '#c9d6e2', 'center');
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 182 + col * 318, y = 182 + row * 112, w = 300, h = 100;
    const seen = st.speciesSeen[sp.id];
    panel(ctx, x, y, w, h, seen ? 0.85 : 0.5);
    drawFishShape(ctx, sp, x + 74, y + 44, 118, 1, t * 5 + i, seen ? 1 : 0.28);
    text(ctx, seen ? sp.name : '???', x + 148, y + 38, 18, '#f4ead2');
    text(ctx, seen ? `best ${seen.bestKg.toFixed(2)} kg · ×${seen.count}` : sp.note, x + 148, y + 64, 14, '#a8e0d8');
    text(ctx, `${sp.coins}◉ base`, x + 148, y + 86, 14, '#ffd94a');
  });
}

function drawTitle(ctx, st, t) {
  if (st.phase !== 'title') return;
  ctx.fillStyle = 'rgba(8,14,24,0.28)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 330, 118, 620, 330, 0.9);
  text(ctx, 'EMBERMERE', 640, 196, 58, '#ffd98a', 'center', '900');
  text(ctx, 'one long dusk on a small lake', 640, 232, 21, '#a8e0d8', 'center', 'italic 600');
  const lines = [
    'Aim with the mouse, hold to charge, release to cast far or near.',
    'Wait for the bobber to plunge, then strike. Reel while it rests,',
    'give line while it runs — lean A / D against its surges.',
    'Sell the day at the tackle cart (B), chase errands, open new',
    'spots, and be on the water at dusk: that is when Old Emberback rises.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 278 + i * 27, 17.5, '#f4ead2', 'center', '600'));
  const pulse = 0.75 + Math.sin(t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, '— click to begin —', 640, 428, 21, '#ffd94a', 'center', '900');
  ctx.globalAlpha = 1;
}

function drawDayEnd(ctx, st, t) {
  if (st.phase !== 'dayend') return;
  ctx.fillStyle = 'rgba(6,10,20,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 360, 150, 560, 360, 0.94);
  text(ctx, `DAY ${st.day} — WHAT IT WAS WORTH`, 640, 212, 30, '#ffd98a', 'center', '900');
  const best = st.log.reduce((a, c) => (!a || c.kg > a.kg ? c : a), null);
  const rows = [
    ['Fish caught', `${st.catchCount}`],
    ['Coins earned', `${st.dayCoins}`],
    ['Best fish', best ? `${speciesById(best.species).name} · ${best.kg.toFixed(2)} kg` : '—'],
    ['Species today', `${new Set(st.log.map((c) => c.species)).size}`],
    ['Errands done', `${st.errands.filter((e) => e.done).length} of ${st.errands.length}`],
    ['Purse', `${st.coins} coins`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 440, 262 + i * 36, 19, '#c9d6e2');
    text(ctx, v, 840, 262 + i * 36, 19, '#ffd94a', 'right');
  });
  text(ctx, 'click for a new dawn', 640, 492, 19, '#a8e0d8', 'center', 'italic 700');
}

function drawParticles(ctx, st) {
  for (const p of st.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of st.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x, f.y, f.size, f.color, 'center', '900');
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, st, t) {
  const sky = drawSky(ctx, st, t);
  drawWater(ctx, st, t, sky);
  drawAmbientFish(ctx, st, t);
  drawPierAndAngler(ctx, st, t);
  drawLineAndBobber(ctx, st, t);
  drawHookedFish(ctx, st, t);
  drawParticles(ctx, st);
  drawHud(ctx, st, t);
  if (st.phase !== 'shop' && st.phase !== 'log' && st.phase !== 'title') drawLogPanel(ctx, st, t);
  drawCastMeter(ctx, st, t);
  drawTension(ctx, st, t);
  drawCaughtBanner(ctx, st, t);
  drawShop(ctx, st, t);
  drawSpeciesLog(ctx, st, t);
  drawTitle(ctx, st, t);
  drawDayEnd(ctx, st, t);
  drawPrompt(ctx, st, t);
  if (st.toast && st.toastTime > 0) {
    ctx.globalAlpha = Math.min(1, st.toastTime);
    panel(ctx, 440, 78, 400, 44, 0.88);
    text(ctx, st.toast, 640, 107, 18, '#ffd94a', 'center');
    ctx.globalAlpha = 1;
  }
}
