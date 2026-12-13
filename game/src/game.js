// Embermere game state: cast, wait, strike, fight, land, sell, travel.
// A day runs 05:00 to midnight; spots, hours and gear change what bites.

import { SPECIES, SPOTS, GEAR, ERRANDS, speciesById, pickSpecies, rollCatch } from './species.js';
import { drawScene, W, H, WATER_Y } from './render.js';
import { ensureAudio, toggleMute, isMuted, sfx, updateMusic } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
let seed = Number(params.get('seed') || 7);
function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const st = {
  phase: 'title', phaseTime: 0, day: 1, hour: 17.9,
  coins: 35, totalCoins: 35, dayCoins: 0, catchCount: 0,
  spot: 'pier', gear: { rod: 0, line: 0, lure: 0, reel: 0 },
  log: [], speciesSeen: {}, errands: ERRANDS.map((e) => ({ ...e, done: false })),
  aimDepth: 0.55, castPower: 0, charging: false, chargeDir: 1,
  bobber: { x: 700 }, hookPos: { x: 700, y: WATER_Y + 60 },
  castFrom: { x: 428, y: 112 }, castTo: { x: 700, y: WATER_Y }, castT: 0,
  waitTime: 0, biteAt: 0, nibble: 0, hooked: null, fishDir: 1,
  tension: 0.3, lineOut: 0.7, fishStamina: 1, fishRunning: false,
  runTimer: 0, restTimer: 0, reeling: false, lean: 0, leap: 0, leapTimer: 0,
  lastCatch: null, ambient: [], particles: [], floaters: [],
  toast: '', toastTime: 0, muted: false, shopRects: [], spotRects: [],
  mouse: { x: 640, y: 360 }, keys: {}, snapRisk: 0,
};

function toast(msg) { st.toast = msg; st.toastTime = 3.2; }
function floater(text, x, y, color = '#ffd94a', size = 22) {
  st.floaters.push({ text, x, y, color, size, life: 1.6 });
}
function burst(x, y, n, color, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, v = speed * (0.3 + rng());
    st.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 1.6 + rng() * 3, color, life: 0.7 + rng() * 0.6 });
  }
}

function seedAmbient() {
  st.ambient = [];
  const local = SPECIES.filter((s) => s.spots.includes(st.spot));
  for (let i = 0; i < 9; i++) {
    const sp = local[Math.floor(rng() * local.length)];
    st.ambient.push({
      species: sp.id, x: 380 + rng() * 820, depth: sp.depth + (rng() - 0.5) * 0.16,
      len: 42 + rng() * 52, dir: rng() > 0.5 ? 1 : -1, seed: rng() * 20,
      speed: 9 + rng() * 20,
    });
  }
}

function setPhase(p) { st.phase = p; st.phaseTime = 0; }

function startDay() {
  st.hour = 5.2;
  st.dayCoins = 0;
  st.catchCount = 0;
  st.log = [];
  st.errands = ERRANDS.map((e) => ({ ...e, done: false }));
  seedAmbient();
  setPhase('aim');
  toast(`Day ${st.day} — the lake is waking`);
}

function beginCharge() {
  if (st.phase !== 'aim') return;
  st.charging = true;
  st.castPower = 0;
  st.chargeDir = 1;
}

function releaseCast() {
  if (!st.charging || st.phase !== 'aim') return;
  st.charging = false;
  const reach = 0.55 + st.gear.rod * 0.15;
  const depth = Math.min(1, st.castPower * reach + st.aimDepth * 0.25);
  st.castDepth = depth;
  const tx = 440 + depth * 470;
  st.castFrom = { x: 428, y: WATER_Y - 196 };
  st.castTo = { x: tx, y: WATER_Y };
  st.castT = 0;
  st.bobber.x = tx;
  setPhase('cast');
  ensureAudio(); sfx.cast();
}

function landCast() {
  sfx.plop();
  burst(st.bobber.x, WATER_Y, 16, '#dff4ff', 90);
  st.waitTime = 0;
  const lureBonus = 1 - st.gear.lure * 0.16;
  st.biteAt = (2.2 + rng() * 5.5) * lureBonus;
  st.nibble = 0;
  setPhase('wait');
}

function startBite() {
  setPhase('bite');
  sfx.bite();
  burst(st.bobber.x, WATER_Y, 12, '#ffffff', 80);
}

function strike() {
  if (st.phase === 'wait') {
    toast('Too soon — that was only a nibble');
    sfx.nibble();
    st.biteAt = st.waitTime + 1.6 + rng() * 3;
    return;
  }
  if (st.phase !== 'bite') return;
  const sp = pickSpecies(rng, st.spot, st.hour, st.castDepth ?? 0.5, st.gear.lure);
  st.hooked = rollCatch(rng, sp);
  st.fishDir = rng() > 0.5 ? 1 : -1;
  st.tension = 0.42;
  st.lineOut = 0.55 + (st.castDepth ?? 0.5) * 0.4;
  st.fishStamina = 1;
  st.fishRunning = false;
  st.restTimer = 1.4 + rng();
  st.runTimer = 0;
  st.leap = 0;
  st.leapTimer = 1.2 + rng() * 2;
  st.snapRisk = 0;
  st.hookPos = { x: st.bobber.x, y: WATER_Y + 50 + sp.depth * 240 };
  setPhase('fight');
  sfx.hook();
  toast(`${sp.name} on the line!`);
}

function landFish() {
  const c = st.hooked;
  const sp = speciesById(c.species);
  st.catchCount++;
  st.coins += c.coins;
  st.totalCoins += c.coins;
  st.dayCoins += c.coins;
  const entry = { ...c, hour: st.hour, spot: st.spot };
  st.log.push(entry);
  st.lastCatch = entry;
  const seen = st.speciesSeen[c.species] || { count: 0, bestKg: 0 };
  seen.count++;
  seen.bestKg = Math.max(seen.bestKg, c.kg);
  st.speciesSeen[c.species] = seen;
  setPhase('caught');
  sfx.caught(c.stars);
  setTimeout(() => sfx.coin(), 350);
  burst(300, WATER_Y - 30, 30, '#ffd94a', 150);
  floater(`+${c.coins} coins`, 560, 120);
  checkErrands(c);
  saveGame();
}

function loseFish(reason) {
  sfx.snap();
  toast(reason);
  burst(st.hookPos.x, WATER_Y, 18, '#ffffff', 110);
  st.hooked = null;
  setPhase('aim');
}

function checkErrands(c) {
  const progress = {
    count: st.catchCount,
    weight: c.kg,
    species: new Set(st.log.map((x) => x.species)).size,
    coins: st.dayCoins,
    rare: speciesById(c.species).coins >= 90 ? 1 : 0,
  };
  for (const e of st.errands) {
    if (!e.done && progress[e.kind] >= e.goal) {
      e.done = true;
      st.coins += e.reward;
      st.totalCoins += e.reward;
      toast(`Errand done: ${e.text} (+${e.reward})`);
      sfx.errand();
    }
  }
}

function buyGear(id) {
  const g = GEAR.find((x) => x.id === id);
  const next = st.gear[id] + 1;
  if (next >= g.costs.length) { toast('Already the finest there is'); return; }
  const cost = g.costs[next];
  if (st.coins < cost) { toast(`Need ${cost} coins for the ${g.tiers[next]}`); sfx.ui(); return; }
  st.coins -= cost;
  st.gear[id] = next;
  toast(`${g.tiers[next]} — yours now`);
  sfx.buy();
  saveGame();
}

function travel(spotId) {
  const spot = SPOTS.find((s) => s.id === spotId);
  if (st.totalCoins < spot.unlock) { toast(`${spot.name} opens at ${spot.unlock} total coins`); return; }
  st.spot = spotId;
  seedAmbient();
  setPhase('aim');
  toast(`You walk to ${spot.name}`);
  sfx.ui();
  saveGame();
}

function saveGame() {
  try {
    localStorage.setItem('embermere-save', JSON.stringify({
      coins: st.coins, totalCoins: st.totalCoins, gear: st.gear,
      speciesSeen: st.speciesSeen, day: st.day, spot: st.spot,
    }));
  } catch (e) { /* private mode: play on without saving */ }
}
function loadGame() {
  try {
    const raw = localStorage.getItem('embermere-save');
    if (!raw) return;
    const s = JSON.parse(raw);
    st.coins = s.coins ?? st.coins;
    st.totalCoins = s.totalCoins ?? st.totalCoins;
    st.gear = { ...st.gear, ...s.gear };
    st.speciesSeen = s.speciesSeen || {};
    st.day = s.day || 1;
    if (SPOTS.some((x) => x.id === s.spot)) st.spot = s.spot;
  } catch (e) { /* fresh start */ }
}

function updateFight(dt) {
  const sp = speciesById(st.hooked.species);
  const strength = sp.fight * (0.6 + st.hooked.t * 0.7);
  // fish behaviour: rest, then run; lean against the run to tire it faster
  if (st.fishRunning) {
    st.runTimer -= dt;
    st.lineOut = Math.min(1.25, st.lineOut + dt * 0.16 * strength);
    st.tension += dt * (st.reeling ? 0.85 : 0.22) * strength;
    const leaningRight = (st.lean > 0.3 && st.fishDir < 0) || (st.lean < -0.3 && st.fishDir > 0);
    st.fishStamina -= dt * (leaningRight ? 0.16 : 0.07);
    if (st.runTimer <= 0) { st.fishRunning = false; st.restTimer = 1.1 + rng() * 1.6 / strength; }
  } else {
    st.restTimer -= dt;
    st.tension -= dt * 0.34;
    if (st.reeling) {
      const reelPower = 0.13 + st.gear.reel * 0.045;
      st.lineOut -= dt * reelPower * (1.25 - strength * 0.35);
      st.tension += dt * 0.3 * strength;
      st.fishStamina -= dt * 0.055;
      if (Math.random() < dt * 14) sfx.reelTick();
    }
    if (st.restTimer <= 0 && st.fishStamina > 0.05) {
      st.fishRunning = true;
      st.runTimer = 0.8 + rng() * 1.5 * strength;
      st.fishDir = rng() > 0.42 ? st.fishDir : -st.fishDir;
      sfx.strain();
    }
  }
  st.tension = Math.max(0.02, Math.min(1.12, st.tension));
  const lineStrength = 0.86 + st.gear.line * 0.09;
  if (st.tension > lineStrength) {
    st.snapRisk += dt;
    if (st.snapRisk > 0.55) { loseFish('The line sang, then snapped. It got away.'); return; }
  } else st.snapRisk = Math.max(0, st.snapRisk - dt * 2);
  if (st.lineOut >= 1.24) { loseFish('It took all your line and the deep kept it.'); return; }
  if (st.lineOut <= 0.02 || st.fishStamina <= 0) { landFish(); return; }
  // position: distance out maps to x, depth bobs with the struggle
  const targetX = 330 + st.lineOut * 560;
  st.hookPos.x += (targetX - st.hookPos.x) * Math.min(1, dt * 3);
  const depthY = WATER_Y + 46 + sp.depth * 250;
  st.hookPos.y += ((st.fishRunning ? depthY - 60 : depthY) - st.hookPos.y) * Math.min(1, dt * 2.4);
  st.leapTimer -= dt;
  if (st.leapTimer <= 0 && st.fishRunning) { st.leap = 0.0001; st.leapTimer = 2 + rng() * 2.6; sfx.plop(); }
  if (st.leap > 0) { st.leap += dt * 1.5; if (st.leap >= 1) st.leap = 0; }
}

function update(dt, t) {
  st.phaseTime += dt;
  if (st.toastTime > 0) st.toastTime -= dt;
  for (const p of st.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
  st.particles = st.particles.filter((p) => p.life > 0);
  for (const f of st.floaters) { f.y -= 34 * dt; f.life -= dt; }
  st.floaters = st.floaters.filter((f) => f.life > 0);
  for (const f of st.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 360) f.dir = 1;
  }
  st.lean += (((st.keys['d'] ? 1 : 0) - (st.keys['a'] ? 1 : 0)) - st.lean) * Math.min(1, dt * 8);

  const fishing = ['aim', 'cast', 'wait', 'bite', 'fight', 'caught'].includes(st.phase);
  if (fishing && !shotMode) {
    st.hour += dt * (19 / 420); // a full day in about seven minutes
    if (st.hour >= 24) { st.hour = 24; setPhase('dayend'); saveGame(); }
  }
  updateMusic(dt, st.hour);

  if (st.phase === 'aim' && st.charging) {
    st.castPower += st.chargeDir * dt * 0.85;
    if (st.castPower >= 1) { st.castPower = 1; st.chargeDir = -1; }
    if (st.castPower <= 0 && st.chargeDir < 0) { st.castPower = 0; st.chargeDir = 1; }
  }
  if (st.phase === 'cast') {
    st.castT += dt * 1.5;
    const k = Math.min(1, st.castT);
    st.hookPos.x = st.castFrom.x + (st.castTo.x - st.castFrom.x) * k;
    st.hookPos.y = st.castFrom.y + (st.castTo.y - st.castFrom.y) * k - Math.sin(k * Math.PI) * 150;
    if (k >= 1) landCast();
  }
  if (st.phase === 'wait') {
    st.waitTime += dt;
    st.hookPos = { x: st.bobber.x, y: WATER_Y + 34 + Math.sin(t * 2) * 5 };
    if (st.waitTime > st.biteAt - 1.4 && st.nibble <= 0 && rng() < dt * 0.9) {
      st.nibble = 0.5;
      sfx.nibble();
    }
    if (st.nibble > 0) st.nibble -= dt;
    if (st.waitTime >= st.biteAt) startBite();
  }
  if (st.phase === 'bite') {
    st.hookPos = { x: st.bobber.x, y: WATER_Y + 60 };
    if (st.phaseTime > 1.15) {
      toast('It spat the hook and drifted off');
      setPhase('aim');
    }
  }
  if (st.phase === 'fight') updateFight(dt);
}

// ---- staged scenes for screenshots: real game state, real renders ----
function stageShot(name) {
  st.coins = 486; st.totalCoins = 1240; st.dayCoins = 318; st.catchCount = 7;
  st.gear = { rod: 2, line: 2, lure: 2, reel: 1 };
  st.log = [
    { species: 'minnow', kg: 0.21, size: 0.18, coins: 5, stars: 1 },
    { species: 'perch', kg: 0.94, size: 0.41, coins: 16, stars: 2 },
    { species: 'trout', kg: 1.72, size: 0.58, coins: 34, stars: 2 },
    { species: 'bream', kg: 2.31, size: 0.66, coins: 41, stars: 3 },
    { species: 'pike', kg: 3.86, size: 0.97, coins: 68, stars: 2 },
    { species: 'koi', kg: 2.94, size: 0.74, coins: 128, stars: 3 },
  ];
  st.speciesSeen = Object.fromEntries(st.log.map((c) => [c.species, { count: 2, bestKg: c.kg }]));
  st.errands[0].done = true; st.errands[1].done = true; st.errands[2].done = true;
  seedAmbient();
  if (name === 'cover') {
    st.hour = 18.55; st.spot = 'pier'; seedAmbient();
    st.hooked = { species: 'koi', size: 0.78, kg: 3.2, coins: 140, stars: 3, t: 0.85 };
    st.phase = 'fight'; st.tension = 0.68; st.lineOut = 0.42; st.fishStamina = 0.46;
    st.fishRunning = true; st.reeling = false; st.lean = -0.7; st.fishDir = 1;
    st.hookPos = { x: 640, y: WATER_Y + 66 }; st.leap = 0.52;
    st.toast = ''; st.toastTime = 0;
  } else if (name === 'bite') {
    st.hour = 6.4; st.spot = 'reeds'; seedAmbient();
    st.phase = 'bite'; st.bobber.x = 716; st.castDepth = 0.52;
    st.hookPos = { x: 716, y: WATER_Y + 60 };
    st.aimDepth = 0.52;
  } else if (name === 'shop') {
    st.hour = 18.9; st.spot = 'pier';
    st.phase = 'shop';
  } else if (name === 'night') {
    st.hour = 21.4; st.spot = 'deep'; seedAmbient();
    st.hooked = { species: 'moonfish', size: 0.72, kg: 2.4, coins: 196, stars: 3, t: 0.9 };
    st.phase = 'fight'; st.tension = 0.57; st.lineOut = 0.58; st.fishStamina = 0.62;
    st.fishRunning = false; st.reeling = true; st.fishDir = -1;
    st.hookPos = { x: 690, y: WATER_Y + 120 }; st.leap = 0;
  }
}

// ---- input ----
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('pointermove', (e) => {
  st.mouse = canvasPos(e);
  if (st.phase === 'aim') st.aimDepth = Math.min(1, Math.max(0, (st.mouse.x - 430) / 480));
});
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = canvasPos(e);
  if (st.phase === 'title') { startDay(); return; }
  if (st.phase === 'dayend') { st.day++; startDay(); return; }
  if (st.phase === 'shop') {
    for (const r of st.shopRects) if (p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) buyGear(r.gear);
    for (const r of st.spotRects) if (p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) travel(r.spot);
    return;
  }
  if (st.phase === 'log') { setPhase('aim'); return; }
  if (st.phase === 'caught') { setPhase('aim'); return; }
  if (st.phase === 'aim') beginCharge();
  else if (st.phase === 'wait' || st.phase === 'bite') strike();
  else if (st.phase === 'fight') st.reeling = true;
});
window.addEventListener('pointerup', () => {
  if (st.phase === 'aim') releaseCast();
  st.reeling = false;
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  st.keys[k] = true;
  ensureAudio();
  if (k === 'm') { st.muted = toggleMute(); toast(st.muted ? 'Sound off' : 'Sound on'); }
  if (k === 'b' && ['aim', 'caught', 'shop'].includes(st.phase)) setPhase(st.phase === 'shop' ? 'aim' : 'shop');
  if (k === 'l' && ['aim', 'caught', 'log'].includes(st.phase)) setPhase(st.phase === 'log' ? 'aim' : 'log');
  if (k === 'escape' && ['shop', 'log'].includes(st.phase)) setPhase('aim');
  if (['1', '2', '3', '4', '5'].includes(k) && st.phase === 'shop') travel(SPOTS[Number(k) - 1].id);
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    if (e.repeat) return;
    if (st.phase === 'title') startDay();
    else if (st.phase === 'dayend') { st.day++; startDay(); }
    else if (st.phase === 'caught') setPhase('aim');
    else if (st.phase === 'aim') beginCharge();
    else if (st.phase === 'wait' || st.phase === 'bite') strike();
    else if (st.phase === 'fight') st.reeling = true;
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  st.keys[k] = false;
  if (k === ' ') {
    if (st.phase === 'aim') releaseCast();
    st.reeling = false;
  }
});

loadGame();
seedAmbient();
if (shotMode) stageShot(shotMode);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!shotMode) update(dt, t);
  else {
    // staged scenes still breathe: water, fish and particles move
    for (const f of st.ambient) { f.x += f.dir * f.speed * dt; if (f.x > 1240) f.dir = -1; if (f.x < 360) f.dir = 1; }
    st.phaseTime += dt;
  }
  drawScene(ctx, st, shotMode ? 12.35 : t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Headless self-test hook: ?test=1 runs the economy/fight math and reports.
if (params.get('test')) {
  const results = [];
  let s2 = 42;
  const r2 = () => { s2 = (s2 * 1664525 + 1013904223) >>> 0; return s2 / 4294967296; };
  const counts = {};
  for (let i = 0; i < 4000; i++) {
    const sp = pickSpecies(r2, 'deep', 20, 0.85, 3);
    counts[sp.id] = (counts[sp.id] || 0) + 1;
  }
  results.push('deep@night picks: ' + JSON.stringify(counts));
  const c = rollCatch(r2, speciesById('koi'));
  results.push(`koi roll kg=${c.kg.toFixed(2)} coins=${c.coins} stars=${c.stars}`);
  results.push(`species=${SPECIES.length} spots=${SPOTS.length} gear=${GEAR.length}`);
  window.__embermereTest = results;
  document.title = 'TEST ' + results.join(' | ');
}
