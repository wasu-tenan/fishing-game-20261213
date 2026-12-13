// main.js — Pelabuhan Senja: Mira Solano, 17, must land 12 fish
// before the 06:00 market bell. This file owns the game state, the
// cast → bite → fight → catch loop, input (keyboard + mouse), the
// HUD, and the deterministic staged states used for screenshots.
// The world data, fish art, scene painting, bite maths, fight maths
// and panels each live in their own file.

import {
  WATERS, SPECIES, waterById, speciesById, phaseOfHour, PHASE_LABEL,
  rarityStars, priceForCatch,
} from "./waters-and-species.js";
import { RODS, BAITS, ORDERS, rodById, baitById } from "./tackle-and-orders.js";
import {
  makeRng, castDistanceM, zoneForDistance, pickSpeciesForCast,
  rollWeightKg, lengthCmFor, bitePlan,
} from "./cast-and-bite.js";
import { createFight, stepFight, tensionZone, FIGHT_TELLS } from "./reel-fight.js";
import { drawScene, drawSplash, drawBobber, LAYOUT } from "./water-render.js";
import { drawFish, fishMouthOffset } from "./fish-art.js";
import { drawLogAndShop, unsoldTotal } from "./log-and-shop.js";
import { drawJournal, drawTravelMap, journalCount } from "./journal-and-map.js";
import { panel, label, shadowLabel, meterBar, chip, button, INK, INK_DIM, ACCENT, GOOD, BAD }
  from "./ui-kit.js";
import { ensureAudio, setMuted, isMuted, sounds } from "./sound.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusLine = document.getElementById("status");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");
const SEED = Number(params.get("seed") || 20261213);
const rng = makeRng(SHOT ? SEED : (Date.now() % 2147483647));

const WEATHERS = ["clear", "clear", "rain", "fog", "wind"];
const WEATHER_LABEL = { clear: "Clear", rain: "Rain", fog: "Fog", wind: "Wind" };

// ---------------------------------------------------------------- state

function freshGame() {
  const baitStock = {};
  for (const bait of BAITS) baitStock[bait.id] = bait.id === "bread" ? 12 : 4;
  const orders = {};
  for (const order of ORDERS) orders[order.id] = { progress: 0, done: false };
  return {
    coins: 140,
    goal: 12,
    catchCount: 0,
    dayEarnings: 0,
    clockMin: 16 * 60 + 50, // 16:50, dusk coming on
    weather: "clear",
    weatherClock: 0,
    waterId: "dermaga",
    rodId: "bamboo",
    baitId: "bread",
    baitStock,
    ownedRods: ["bamboo"],
    unlockedWaters: ["dermaga", "bakau"],
    catchesToday: [],
    journal: {},
    orders,
    drag: 3,
  };
}

let game = freshGame();
if (!SHOT) {
  try {
    const saved = JSON.parse(localStorage.getItem("pelabuhan-senja") || "null");
    if (saved && saved.goal === 12) game = { ...freshGame(), ...saved };
  } catch { /* a fresh pier is fine */ }
}

function saveGame() {
  if (SHOT) return;
  try { localStorage.setItem("pelabuhan-senja", JSON.stringify(game)); } catch { /* ignore */ }
}

let screen = "fish"; // fish | shop | journal | map | help
let mode = "idle"; // idle | charging | casting | waiting | bite | fight | catch
let tGlobal = SHOT ? 12.34 : 0;
let aimAngle = -0.72;
let power = 0;
let powerDir = 1;
let castAnim = null;
let bobber = null;
let pending = null; // { species, kg, plan, distanceM, zone }
let biteElapsed = 0;
let nibbleIndex = 0;
let dipUntil = -1;
let dipDepth = 0;
let fight = null;
let lastCatch = null;
let banner = null;
let regions = [];
let spaceHeld = false;
let mouseHeld = false;
let reelClickClock = 0;
let announcedGoal = false;

function setBanner(text, sub, color = ACCENT, seconds = 3.2) {
  banner = { text, sub, color, until: tGlobal + seconds };
  statusLine.textContent = sub ? `${text} ${sub}` : text;
}

function phase() {
  return phaseOfHour((game.clockMin / 60) % 24);
}

function clockText() {
  const mins = Math.floor(game.clockMin) % (24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, "0");
  const mm = String(mins % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

// waterPointForDistance maps metres out to a screen point: farther
// casts land higher (toward the horizon) and further right.
function waterPointForDistance(distanceM) {
  return {
    x: Math.min(1165, 428 + distanceM * 13.6),
    y: 562 - distanceM * 3.35,
  };
}

// ---------------------------------------------------------------- casting

function startCharge() {
  if (mode !== "idle") return;
  if ((game.baitStock[game.baitId] || 0) <= 0) {
    setBanner(`No ${baitById(game.baitId).name} left!`,
      "Press B for another bait, or L to buy more in the shop.", BAD);
    sounds.denied();
    return;
  }
  mode = "charging";
  power = 0;
  powerDir = 1;
}

function releaseCast() {
  if (mode !== "charging") return;
  const rod = rodById(game.rodId);
  const water = waterById(game.waterId);
  const distanceM = castDistanceM(Math.max(0.08, power), rod, aimAngle);
  const zone = zoneForDistance(distanceM);
  const context = {
    waterId: game.waterId, phase: phase(), weather: game.weather,
    baitId: game.baitId, zone, waterBestPhase: water.bestPhase,
  };
  const species = pickSpeciesForCast(context, rng);
  pending = {
    species,
    kg: rollWeightKg(species, context, rng),
    plan: bitePlan(species, context, rng),
    distanceM,
    zone,
  };
  game.baitStock[game.baitId] -= 1;
  game.clockMin += 9; // a cast, a wait, a retrieve: the day moves
  const target = waterPointForDistance(distanceM);
  castAnim = { t: 0, dur: 0.85, target };
  bobber = { x: target.x, y: target.y };
  mode = "casting";
  sounds.castWhoosh();
  saveGame();
}

function strike() {
  if (mode === "bite") {
    const rod = rodById(game.rodId);
    fight = createFight(pending.species, pending.kg, pending.distanceM, rng);
    mode = "fight";
    sounds.strike();
    setBanner(`HOOKED — ${pending.species.name}!`,
      "Hold SPACE to reel. Release when it surges. ↑/↓ sets drag.", GOOD, 2.6);
    statusLine.textContent = `Hooked a ${pending.species.name}.`;
    void rod;
  } else if (mode === "waiting") {
    const nibbling = tGlobal < dipUntil && dipDepth < 9;
    mode = "idle";
    bobber = null;
    pending = null;
    sounds.escape();
    setBanner(nibbling ? "Too soon — that was only a nibble!" : "You struck at empty water.",
      "Wait for the deep dip and the ! — then strike.", BAD);
  }
}

function landCatch() {
  const species = fight.species;
  const kg = fight.kg;
  const price = priceForCatch(species, kg);
  const record = game.journal[species.id] || { count: 0, bestKg: 0 };
  const isRecord = kg > record.bestKg && record.count > 0;
  const isNew = record.count === 0;
  record.count += 1;
  record.bestKg = Math.max(record.bestKg, kg);
  game.journal[species.id] = record;
  game.catchesToday.push({ speciesId: species.id, kg, price, sold: false });
  game.catchCount += 1;

  let orderNote = "";
  for (const order of ORDERS) {
    const state = game.orders[order.id];
    if (!state.done && order.speciesId === species.id) {
      state.progress += 1;
      if (state.progress >= order.count) {
        state.done = true;
        game.coins += order.reward;
        game.dayEarnings += order.reward;
        orderNote = `ORDER DONE — ${order.villager.split(",")[0]} pays ${order.reward} coins!`;
        sounds.orderDone();
      } else {
        orderNote = `${order.villager.split(",")[0]}'s order: ${state.progress}/${order.count}`;
      }
    }
  }

  lastCatch = {
    species, kg, price, isRecord, isNew, orderNote,
    lengthCm: lengthCmFor(species, kg),
  };
  fight = null;
  bobber = null;
  pending = null;
  mode = "catch";
  sounds.catchFanfare();
  sounds.splash();
  statusLine.textContent =
    `Landed a ${species.name}, ${kg.toFixed(2)} kilograms, worth ${price} coins. ` +
    `${game.catchCount} of ${game.goal}.`;
  saveGame();
}

function loseFish(kind) {
  const name = fight ? fight.species.name : "The fish";
  fight = null;
  bobber = null;
  pending = null;
  mode = "idle";
  if (kind === "snapped") {
    sounds.lineSnap();
    setBanner("LINE SNAPPED!", `${name} took the hook and the story with it. Ease off in a surge.`, BAD, 3.6);
  } else {
    sounds.escape();
    setBanner("It slipped the hook…", "Too much slack. Keep gentle tension on the line.", BAD, 3.6);
  }
}

// ---------------------------------------------------------------- updating

function advanceClock(dt) {
  const before = game.clockMin % (24 * 60);
  game.clockMin += dt * 0.72; // a game minute every ~1.4 real seconds
  const after = game.clockMin % (24 * 60);
  game.weatherClock += dt * 0.72;
  if (game.weatherClock > 80) {
    game.weatherClock = 0;
    game.weather = WEATHERS[Math.floor(rng() * WEATHERS.length)];
    setBanner(`Weather turns: ${WEATHER_LABEL[game.weather]}`,
      game.weather === "rain" ? "Rain wakes the fish — bites come faster."
        : game.weather === "fog" ? "Fog hides the rare ones. Shorter strike windows."
          : game.weather === "wind" ? "Wind chops the surface — more false nibbles."
            : "Clear skies over Pelabuhan Senja.", INK, 3);
  }
  // The 06:00 market bell: sell everything, judge the day, start anew.
  if (before < 6 * 60 && after >= 6 * 60 && game.clockMin > 12 * 60) {
    const sold = unsoldTotal(game);
    game.coins += sold;
    game.dayEarnings += sold;
    const made = game.catchCount >= game.goal;
    setBanner(made ? "🔔 THE BELL — 12 FISH! Ibu Ratna beams." : "🔔 The 06:00 bell rings…",
      `${game.catchCount}/${game.goal} fish · sold for ${sold} coins · a new day begins.`,
      made ? GOOD : BAD, 6);
    game.catchesToday = [];
    game.catchCount = 0;
    game.dayEarnings = 0;
    announcedGoal = false;
    saveGame();
  }
}

function update(dt) {
  if (SHOT) return; // staged frames hold still
  tGlobal += dt;
  if (screen === "fish") advanceClock(dt);
  if (banner && tGlobal > banner.until) banner = null;

  if (mode === "charging") {
    power += powerDir * dt * 0.85;
    if (power >= 1) { power = 1; powerDir = -1; }
    if (power <= 0) { power = 0; powerDir = 1; }
  } else if (mode === "casting" && castAnim) {
    castAnim.t += dt;
    if (castAnim.t >= castAnim.dur) {
      mode = "waiting";
      biteElapsed = 0;
      nibbleIndex = 0;
      sounds.splash();
    }
  } else if (mode === "waiting" && pending) {
    biteElapsed += dt;
    const plan = pending.plan;
    if (nibbleIndex < plan.nibbles.length && biteElapsed >= plan.nibbles[nibbleIndex]) {
      nibbleIndex += 1;
      dipUntil = tGlobal + 0.4;
      dipDepth = 4.5;
      sounds.nibble();
    }
    if (biteElapsed >= plan.waitSec) {
      mode = "bite";
      biteElapsed = 0;
      dipUntil = tGlobal + plan.windowSec;
      dipDepth = 13;
      sounds.trueBite();
      statusLine.textContent = "True bite! Strike now!";
    }
  } else if (mode === "bite" && pending) {
    biteElapsed += dt;
    if (biteElapsed > pending.plan.windowSec) {
      mode = "idle";
      bobber = null;
      pending = null;
      sounds.escape();
      setBanner("It spat the hook…", "Strike inside the deep dip — the window is short.", BAD);
    }
  } else if (mode === "fight" && fight) {
    const rod = rodById(game.rodId);
    const reeling = spaceHeld || mouseHeld;
    const event = stepFight(fight, { reeling, drag: game.drag }, rod, dt);
    if (reeling) {
      reelClickClock += dt;
      if (reelClickClock > 0.14) { reelClickClock = 0; sounds.reelClick(); }
    }
    if (event === "surge-start") sounds.surgeWarning();
    if (event === "caught") landCatch();
    else if (event === "snapped" || event === "escaped") loseFish(event);
  }

  if (game.catchCount >= game.goal && !announcedGoal && mode === "idle") {
    announcedGoal = true;
    setBanner("12 FISH BEFORE THE BELL! 🎉",
      "Mira's stall will be the pride of the market. Keep fishing for coins and orders.",
      GOOD, 5);
  }
}

// ---------------------------------------------------------------- drawing

function drawHud() {
  const gradient = ctx.createLinearGradient(0, 0, 0, 60);
  gradient.addColorStop(0, "rgba(10,16,32,0.88)");
  gradient.addColorStop(1, "rgba(10,16,32,0.55)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 60);
  label(ctx, "Mira Solano, 17 — 12 fish before the 06:00 market bell",
    18, 30, 21, ACCENT);
  let x = 1280 - 16;
  const chips = [
    `🐟 ${Math.min(game.catchCount, game.goal)}/${game.goal}`,
    `🪙 ${game.coins}`,
    `🕐 ${clockText()} ${PHASE_LABEL[phase()]}`,
    `${WEATHER_LABEL[game.weather]}`,
    `📖 ${journalCount(game)}/24`,
  ];
  ctx.font = `800 19px "Trebuchet MS", sans-serif`;
  for (const text of chips.reverse()) {
    const w = ctx.measureText(text).width + 26;
    x -= w;
    chip(ctx, x, 12, text);
    x -= 8;
  }

  // Second row: where Mira is and what she is holding.
  const water = waterById(game.waterId);
  const rod = rodById(game.rodId);
  const bait = baitById(game.baitId);
  let x2 = 16;
  x2 += chip(ctx, x2, 68, `📍 ${water.name} · ${water.depthM} m · best ${PHASE_LABEL[water.bestPhase]}`) + 8;
  x2 += chip(ctx, x2, 68, `🎣 ${rod.name} · cast ${rod.castM} m`) + 8;
  chip(ctx, x2, 68, `${bait.name} ×${game.baitStock[game.baitId] || 0}  [B]`,
    { color: (game.baitStock[game.baitId] || 0) > 0 ? INK : BAD });
}

function drawFooter(hint) {
  ctx.fillStyle = "rgba(10,16,32,0.92)";
  ctx.fillRect(0, LAYOUT.footerY, 1280, 720 - LAYOUT.footerY);
  ctx.fillStyle = "#e8a94e";
  ctx.fillRect(0, LAYOUT.footerY, 1280, 2.4);
  label(ctx, "6 waters · 24 species · 5 rods · 6 baits · 8 orders",
    18, LAYOUT.footerY + 27, 19, ACCENT);
  label(ctx, hint, 1262, LAYOUT.footerY + 27, 17.5, INK_DIM, "right");
}

function drawBanner() {
  if (!banner) return;
  shadowLabel(ctx, banner.text, 640, 132, 40, banner.color);
  if (banner.sub) shadowLabel(ctx, banner.sub, 640, 168, 21, INK);
}

function drawLine(tip, toX, toY, tension) {
  const rod = rodById(game.rodId);
  const zone = tensionZone(tension, rod);
  const sag = Math.max(2, 64 - tension * 0.6);
  ctx.strokeStyle = zone === "snapping" ? "#ff5a3c"
    : zone === "singing" ? "#ffb03c"
      : zone === "slack" ? "rgba(200,215,230,0.65)" : "rgba(246,240,220,0.95)";
  ctx.lineWidth = zone === "snapping" || zone === "singing" ? 3.2 : 2.3;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + toX) / 2, (tip.y + toY) / 2 + sag, toX, toY);
  ctx.stroke();
}

function fishScreenPos() {
  const point = waterPointForDistance(fight.distanceM);
  const leapHeight = fight.leap * (66 + fight.kg * 5)
    * (0.72 + 0.28 * Math.sin(Math.min(1, fight.stateTime / fight.stateDur) * Math.PI));
  return { x: point.x, surfaceY: point.y, y: point.y - leapHeight };
}

function drawFightHud() {
  const rod = rodById(game.rodId);
  const tellColor = fight.state === "surge" || fight.state === "thrash" ? BAD
    : fight.state === "tired" ? GOOD : ACCENT;
  shadowLabel(ctx, FIGHT_TELLS[fight.state], 640, 128, 42, tellColor);
  shadowLabel(ctx,
    `${fight.species.name} · ${fight.kg.toFixed(2)} kg · ${fight.distanceM.toFixed(1)} m out`,
    640, 166, 22, INK);

  panel(ctx, 330, 540, 620, 118, "rgba(14,20,38,0.88)");
  const zone = tensionZone(fight.tension, rod);
  label(ctx, "LINE TENSION", 352, 562, 16, INK_DIM);
  label(ctx, zone === "slack" ? "SLACK — hook may fall out!"
    : zone === "singing" ? "SINGING — near the cap!"
      : zone === "snapping" ? "SNAPPING!" : "safe",
    928, 562, 16, zone === "safe" ? GOOD : BAD, "right", 800);
  meterBar(ctx, 352, 574, 576, 26, fight.tension / 135, {
    color: zone === "snapping" ? "#ff5a3c" : zone === "singing" ? "#ffb03c"
      : zone === "slack" ? "#8fa5b0" : GOOD,
    dangerFrom: rod.tensionCap / 135,
    text: `${Math.round(fight.tension)} / cap ${rod.tensionCap}`,
    textSize: 16,
  });
  label(ctx, "FISH STAMINA", 352, 618, 15, INK_DIM);
  meterBar(ctx, 470, 609, 250, 17, fight.stamina / fight.maxStamina,
    { color: "#3d9db8" });
  label(ctx, `DRAG ${"●".repeat(game.drag)}${"○".repeat(5 - game.drag)} [↑/↓]`,
    928, 618, 17, INK, "right", 800);
  if (fight.snapRisk > 0.3) {
    shadowLabel(ctx, "⚠ LINE ABOUT TO SNAP — RELEASE!", 640, 512, 26, BAD);
  } else if (fight.slackRisk > 0.3) {
    shadowLabel(ctx, "⚠ TOO SLACK — REEL TO KEEP TENSION!", 640, 512, 26, BAD);
  }
}

function drawCatchCard() {
  const caught = lastCatch;
  const species = caught.species;
  ctx.fillStyle = "rgba(8,12,24,0.45)";
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 320, 108, 640, 452);
  label(ctx, caught.isNew ? "NEW SPECIES LANDED!" : "LANDED!",
    640, 146, 30, GOOD, "center", 800);
  label(ctx, species.name, 640, 190, 44, ACCENT, "center", 800);
  label(ctx, `${rarityStars(species.rarity)}  ·  ${waterById(species.water).name}`,
    640, 226, 20, INK_DIM, "center");
  // Sunburst behind the fish so the catch lands with visible weight.
  ctx.save();
  ctx.translate(640, 332);
  ctx.fillStyle = "rgba(255,217,138,0.10)";
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(238, -20);
    ctx.lineTo(238, 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawFish(ctx, species, 640, 332, 318, {
    dir: 1, bend: Math.sin(tGlobal * 3.2) * 0.35,
  });
  drawSplash(ctx, 640, 414, tGlobal, 0.7);
  label(ctx, `${caught.kg.toFixed(2)} kg`, 470, 462, 36, INK, "center", 800);
  label(ctx, `${caught.lengthCm} cm`, 640, 462, 36, INK, "center", 800);
  label(ctx, `${caught.price} coins`, 812, 462, 36, ACCENT, "center", 800);
  if (caught.isRecord && caught.orderNote) {
    label(ctx, `★ NEW RECORD ★  ${caught.orderNote}`, 640, 498, 20, "#ffd98a", "center", 800);
  } else if (caught.isRecord) {
    label(ctx, "★ NEW PERSONAL RECORD ★", 640, 498, 22, "#ffd98a", "center", 800);
  } else if (caught.orderNote) {
    label(ctx, caught.orderNote, 640, 498, 20, GOOD, "center", 800);
  }
  meterBar(ctx, 400, 516, 480, 24, Math.min(1, game.catchCount / game.goal), {
    color: "#e8a94e",
    text: `MARKET GOAL  ${Math.min(game.catchCount, game.goal)} / ${game.goal} FISH`,
    textSize: 15,
  });
}

function drawHelp() {
  ctx.fillStyle = "rgba(8,12,24,0.68)";
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 240, 76, 800, 548);
  label(ctx, "HOW MIRA FISHES", 640, 118, 34, ACCENT, "center", 800);
  const lines = [
    ["CAST", "Hold SPACE (or mouse), release to throw. ←/→ aims."],
    ["", "Farther casts reach far-band hunters — better rods cast farther."],
    ["BITE", "Small bobber dip = nibble. Do NOT strike."],
    ["", "Deep dip + ! = true bite. Strike SPACE inside the window."],
    ["FIGHT", "Hold SPACE to reel on REST / TIRED. Release on SURGE."],
    ["", "Tension past the rod cap snaps the line; slack drops the hook."],
    ["", "↑/↓ sets drag: tight reels faster, loose forgives surges."],
    ["DAY", "4 phases + weather change who bites. Rain wakes fish,"],
    ["", "fog hides rarities, wind fakes nibbles."],
    ["GOAL", "Land 12 fish before the 06:00 bell. Sell in the log/shop,"],
    ["", "fill 8 villager orders, complete the 24-species journal."],
    ["KEYS", "B bait · G rod · T travel (6 waters) · L log/shop"],
    ["", "J journal · H help · V sound · 1–6 quick travel"],
  ];
  let y = 168;
  for (const [head, text] of lines) {
    if (head) label(ctx, head, 300, y, 20, ACCENT, "left", 800);
    label(ctx, text, 410, y, 20, INK);
    y += 34;
  }
  button(ctx, regions, 540, 566, 200, 40, "BACK TO THE PIER", "close-panel", { size: 17 });
}

function drawFishScreen() {
  const bend = mode === "fight" && fight
    ? Math.min(1, fight.tension / 120)
    : mode === "charging" ? power * 0.4 : 0.06;
  const tip = drawScene(ctx, {
    phase: phase(), weather: game.weather, t: tGlobal,
    aimAngle, bend, pose: mode === "charging" ? "cast" : "wait",
  });

  // Aim guide + landing ring while choosing the cast.
  if (mode === "idle" || mode === "charging") {
    const rod = rodById(game.rodId);
    const previewPower = mode === "charging" ? Math.max(0.08, power) : 0.55;
    const distanceM = castDistanceM(previewPower, rod, aimAngle);
    const target = waterPointForDistance(distanceM);
    ctx.strokeStyle = "rgba(255,217,138,0.75)";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + target.x) / 2,
      Math.min(tip.y, target.y) - 120 - previewPower * 90, target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(target.x, target.y, 34, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (mode === "charging") {
      shadowLabel(ctx,
        `${distanceM.toFixed(0)} m — ${zoneForDistance(distanceM)} water`,
        target.x, target.y - 34, 22, ACCENT);
    }
  }

  if (mode === "casting" && castAnim) {
    const k = Math.min(1, castAnim.t / castAnim.dur);
    const x = tip.x + (castAnim.target.x - tip.x) * k;
    const y = tip.y + (castAnim.target.y - tip.y) * k - Math.sin(k * Math.PI) * 150;
    drawLine(tip, x, y, 12);
    ctx.fillStyle = "#d8402e";
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  if ((mode === "waiting" || mode === "bite") && bobber) {
    const dip = tGlobal < dipUntil ? dipDepth : 0;
    drawLine(tip, bobber.x, bobber.y - 8 + dip, 16);
    drawBobber(ctx, bobber.x, bobber.y, dip, tGlobal);
    if (mode === "bite") {
      shadowLabel(ctx, "!", bobber.x, bobber.y - 74, 64, BAD);
      drawSplash(ctx, bobber.x, bobber.y + 4, tGlobal, 0.45);
      shadowLabel(ctx, "STRIKE! [SPACE]", 640, 128, 44, BAD);
    } else if (dip > 0) {
      shadowLabel(ctx, "…a nibble. Wait for it…", 640, 128, 30, INK);
    }
  }

  if (mode === "fight" && fight) {
    const pos = fishScreenPos();
    const sizePx = Math.min(320, 96 + Math.sqrt(fight.kg) * 52);
    drawSplash(ctx, pos.x, pos.surfaceY + 4, tGlobal,
      fight.state === "thrash" ? 1 : 0.65);
    // The fish's shadow under the surface keeps it placed in the water.
    ctx.fillStyle = "rgba(6,20,34,0.4)";
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.surfaceY + 16, sizePx * 0.42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    const bendWiggle = Math.sin(tGlobal * (fight.state === "thrash" ? 16 : 9)) * 0.75;
    const tilt = fight.leap * -0.32 + Math.sin(tGlobal * 5) * 0.05;
    drawFish(ctx, fight.species, pos.x, pos.y, sizePx, {
      dir: -1, bend: bendWiggle, tilt,
    });
    // Rotate the mouth offset by the same tilt so the line ends
    // exactly on the hook, never floating beside the fish.
    const mouth = fishMouthOffset(fight.species, sizePx, -1);
    const mouthX = pos.x + mouth.dx * Math.cos(tilt) - mouth.dy * Math.sin(tilt);
    const mouthY = pos.y + mouth.dx * Math.sin(tilt) + mouth.dy * Math.cos(tilt);
    drawLine(tip, mouthX, mouthY - 2, fight.tension);
  }

  drawHud();
  if (mode === "fight" && fight) drawFightHud();
  else drawBanner();

  if (mode === "charging") {
    panel(ctx, 360, 556, 560, 96, "rgba(14,20,38,0.88)");
    label(ctx, "CAST POWER", 640, 582, 18, INK_DIM, "center", 800);
    meterBar(ctx, 392, 598, 496, 30, power, {
      color: power > 0.85 ? BAD : power > 0.55 ? "#ffb03c" : GOOD,
      text: `${Math.round(power * 100)}%`,
      textSize: 18,
    });
  }

  const hints = {
    idle: "Hold SPACE to cast · ←/→ aim · B bait · G rod · T travel · L shop · J journal · H help",
    charging: "Release SPACE to throw — far water holds the hunters",
    casting: "Away it goes…",
    waiting: "Watch the bobber: small dip = nibble (wait) · deep dip + ! = STRIKE",
    bite: "STRIKE NOW — SPACE or click!",
    fight: "Hold SPACE to reel · release on SURGE · ↑/↓ drag",
    catch: "SPACE or click — keep fishing",
  };
  drawFooter(hints[mode] || hints.idle);
  if (mode === "catch" && lastCatch) drawCatchCard();
}

function draw() {
  regions = [];
  if (screen === "fish") {
    drawFishScreen();
  } else {
    // Panels float over the living scene so the water never leaves.
    drawScene(ctx, {
      phase: phase(), weather: game.weather, t: tGlobal,
      aimAngle, bend: 0.06, pose: "wait",
    });
    if (screen === "shop") drawLogAndShop(ctx, game, regions);
    else if (screen === "journal") drawJournal(ctx, game);
    else if (screen === "map") drawTravelMap(ctx, game, regions);
    else if (screen === "help") drawHelp();
    drawFooter("Esc returns to the pier · L log/shop · J journal · T travel · H help");
  }
}

// ---------------------------------------------------------------- actions

function doAction(action) {
  const [verb, id] = action.split(":");
  sounds.uiClick();
  if (verb === "close-panel") screen = "fish";
  else if (verb === "sell-all") {
    const total = unsoldTotal(game);
    if (total > 0) {
      game.coins += total;
      game.dayEarnings += total;
      for (const entry of game.catchesToday) entry.sold = true;
      sounds.coin();
      setBanner(`Sold for ${total} coins!`, `Purse now ${game.coins} coins.`, GOOD);
    }
  } else if (verb === "buy-rod") {
    const rod = rodById(id);
    if (game.coins >= rod.price) {
      game.coins -= rod.price;
      game.ownedRods.push(id);
      game.rodId = id;
      sounds.coin();
      setBanner(`${rod.name} is yours!`, rod.note, GOOD);
    } else {
      sounds.denied();
      setBanner(`Need ${rod.price - game.coins} more coins`, "Sell fish or fill an order first.", BAD);
    }
  } else if (verb === "equip-rod") game.rodId = id;
  else if (verb === "buy-bait") {
    const bait = baitById(id);
    if (game.coins >= bait.packPrice) {
      game.coins -= bait.packPrice;
      game.baitStock[id] = (game.baitStock[id] || 0) + 5;
      game.baitId = id;
      sounds.coin();
    } else {
      sounds.denied();
      setBanner("Not enough coins for bait", "Even bread costs money, Mira.", BAD);
    }
  } else if (verb === "equip-bait") game.baitId = id;
  else if (verb === "travel") {
    game.waterId = id;
    game.clockMin += 24;
    screen = "fish";
    mode = "idle";
    setBanner(waterById(id).name,
      `${waterById(id).gloss} · depth ${waterById(id).depthM} m · best at ${PHASE_LABEL[waterById(id).bestPhase]}`,
      ACCENT);
  } else if (verb === "unlock") {
    const water = waterById(id);
    if (game.coins >= water.unlockCoins) {
      game.coins -= water.unlockCoins;
      game.unlockedWaters.push(id);
      sounds.coin();
      doAction(`travel:${id}`);
      return;
    }
    sounds.denied();
    setBanner(`The boatman wants ${water.unlockCoins} coins`,
      `You have ${game.coins}. Sell the day's catch first.`, BAD);
  }
  saveGame();
}

function pressStart() {
  ensureAudio();
  if (screen !== "fish") return;
  if (mode === "idle") startCharge();
  else if (mode === "waiting" || mode === "bite") strike();
  else if (mode === "catch") { mode = "idle"; lastCatch = null; }
}

function pressEnd() {
  if (screen === "fish" && mode === "charging") releaseCast();
}

window.addEventListener("keydown", (event) => {
  const key = event.key;
  if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) {
    event.preventDefault();
  }
  ensureAudio();
  if (key === " " && !event.repeat) { spaceHeld = true; pressStart(); return; }
  if (key === "Escape") { screen = "fish"; return; }
  if (key === "ArrowLeft" || key === "a") aimAngle = Math.max(-1.28, aimAngle - 0.07);
  if (key === "ArrowRight" || key === "d") aimAngle = Math.min(-0.22, aimAngle + 0.07);
  if (key === "ArrowUp" || key === "w") game.drag = Math.min(5, game.drag + 1);
  if (key === "ArrowDown" || key === "s") game.drag = Math.max(1, game.drag - 1);
  const lower = key.toLowerCase();
  if (lower === "l") screen = screen === "shop" ? "fish" : "shop";
  if (lower === "j") screen = screen === "journal" ? "fish" : "journal";
  if (lower === "t") screen = screen === "map" ? "fish" : "map";
  if (lower === "h") screen = screen === "help" ? "fish" : "help";
  if (lower === "v") {
    setMuted(!isMuted());
    setBanner(isMuted() ? "Sound off" : "Sound on", "", INK, 1.4);
  }
  if (lower === "b" && screen === "fish" && mode === "idle") {
    const index = BAITS.findIndex((bait) => bait.id === game.baitId);
    game.baitId = BAITS[(index + 1) % BAITS.length].id;
    sounds.uiClick();
  }
  if (lower === "g" && screen === "fish" && mode === "idle") {
    const index = game.ownedRods.indexOf(game.rodId);
    game.rodId = game.ownedRods[(index + 1) % game.ownedRods.length];
    sounds.uiClick();
  }
  if (key === "Enter" && screen === "shop") doAction("sell-all");
  const digit = Number(key);
  if (digit >= 1 && digit <= 6 && (screen === "map" || screen === "fish")) {
    const water = WATERS[digit - 1];
    if (game.unlockedWaters.includes(water.id)) doAction(`travel:${water.id}`);
    else doAction(`unlock:${water.id}`);
  }
  saveGame();
});

window.addEventListener("keyup", (event) => {
  if (event.key === " ") {
    spaceHeld = false;
    if (!mouseHeld) pressEnd();
  }
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}

canvas.addEventListener("mousemove", (event) => {
  const point = canvasPoint(event);
  if (screen === "fish" && (mode === "idle" || mode === "charging")) {
    const angle = Math.atan2(point.y - LAYOUT.handY, point.x - LAYOUT.handX);
    aimAngle = Math.max(-1.28, Math.min(-0.22, angle));
  }
});

canvas.addEventListener("mousedown", (event) => {
  ensureAudio();
  const point = canvasPoint(event);
  if (screen !== "fish") {
    // Topmost region wins: search in reverse draw order.
    for (let i = regions.length - 1; i >= 0; i--) {
      const region = regions[i];
      if (point.x >= region.x && point.x <= region.x + region.w
        && point.y >= region.y && point.y <= region.y + region.h) {
        doAction(region.action);
        return;
      }
    }
    return;
  }
  mouseHeld = true;
  pressStart();
});

window.addEventListener("mouseup", () => {
  if (mouseHeld) {
    mouseHeld = false;
    if (!spaceHeld) pressEnd();
  }
});

// ------------------------------------------------------- staged screenshots
// ?shot=fight|catch|shop|journal&seed=NNNN pins a deterministic,
// densely-counted state so screenshots are real renders of the game.

function stageShot(name) {
  game.coins = 486;
  game.catchCount = 7;
  game.dayEarnings = 612;
  game.clockMin = 18 * 60 + 12; // 18:12, golden dusk
  game.weather = "clear";
  game.waterId = "karang";
  game.rodId = "carbon";
  game.baitId = "minnow";
  game.ownedRods = ["bamboo", "fiberglass", "carbon"];
  game.unlockedWaters = ["dermaga", "bakau", "cermin", "karang"];
  game.baitStock = { bread: 9, worm: 6, shrimp: 5, corn: 8, minnow: 7, glow: 3 };
  game.drag = 3;

  const landed = [
    ["copper-sardine", 0.31], ["pier-mullet", 1.42], ["lantern-glassfish", 0.52],
    ["bakau-catfish", 3.18], ["mangrove-snapper", 2.64], ["mirror-carp", 4.85],
    ["jade-tilapia", 1.57], ["ember-grouper", 4.27], ["flame-parrotfish", 2.91],
    ["glassfin-trevally", 3.84], ["dusk-mackerel", 1.96], ["silver-moony", 0.74],
    ["spotted-archer", 0.88], ["golden-koi", 5.62], ["fog-river-trout", 1.83],
    ["stone-loach", 0.41], ["abyss-lanternfish", 0.97],
  ];
  for (const [id, bestKg] of landed) {
    game.journal[id] = { count: 1 + (id.length % 4), bestKg };
  }
  game.orders["ratna-sardines"] = { progress: 3, done: true };
  game.orders["bimo-mullet"] = { progress: 2, done: true };
  game.orders["sari-snapper"] = { progress: 1, done: false };
  game.orders["darto-carp"] = { progress: 1, done: true };
  game.orders["laras-glassfish"] = { progress: 1, done: false };
  game.orders["joko-trevally"] = { progress: 0, done: false };
  game.orders["mbah-trout"] = { progress: 1, done: false };
  game.orders["nia-tuna"] = { progress: 0, done: false };

  game.catchesToday = [
    { speciesId: "dusk-mackerel", kg: 1.96, price: 186, sold: true },
    { speciesId: "ember-grouper", kg: 4.27, price: 811, sold: false },
    { speciesId: "flame-parrotfish", kg: 2.91, price: 669, sold: false },
    { speciesId: "mangrove-snapper", kg: 2.64, price: 317, sold: false },
    { speciesId: "lantern-glassfish", kg: 0.52, price: 125, sold: false },
    { speciesId: "mirror-carp", kg: 4.85, price: 364, sold: false },
    { speciesId: "pier-mullet", kg: 1.42, price: 78, sold: false },
    { speciesId: "copper-sardine", kg: 0.31, price: 19, sold: false },
  ];

  if (name === "fight") {
    screen = "fish";
    mode = "fight";
    const species = speciesById("glassfin-trevally");
    fight = createFight(species, 5.84, 29.6, makeRng(SEED));
    fight.state = "surge";
    fight.stateTime = 0.9;
    fight.stateDur = 2.1;
    fight.tension = 74;
    fight.stamina = fight.maxStamina * 0.46;
    fight.leap = 1;
    fight.startDistanceM = 34;
  } else if (name === "catch") {
    screen = "fish";
    mode = "catch";
    game.catchCount = 8;
    const species = speciesById("glassfin-trevally");
    lastCatch = {
      species, kg: 3.84, price: priceForCatch(species, 3.84),
      isRecord: true, isNew: false,
      orderNote: "Joko's order: 1/1 — ORDER DONE, pays 420 coins!",
      lengthCm: lengthCmFor(species, 3.84),
    };
  } else if (name === "shop") {
    screen = "shop";
    game.catchCount = 8;
  } else if (name === "journal") {
    screen = "journal";
  } else if (name === "map") {
    screen = "map";
  }
  banner = null;
}

if (SHOT) stageShot(SHOT);
else {
  setBanner("Pelabuhan Senja — dusk on the pier",
    "Mira Solano, 17: land 12 fish before the 06:00 market bell. Hold SPACE to cast.",
    ACCENT, 6);
}

// ---------------------------------------------------------------- loop

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for headless play-tests: lets a script drive the loop.
window.__pelabuhan = {
  get game() { return game; },
  get mode() { return mode; },
  get screen() { return screen; },
  pressStart, pressEnd, doAction,
};
