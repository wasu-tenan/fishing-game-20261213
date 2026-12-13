// water-render.js — the painted scene: layered sky and water for each
// of the 4 day phases, parallax hills, the pier, Mira herself, her rod,
// splashes and weather. One job: make the water carry the mood while
// the interface stays out of it.

export const LAYOUT = {
  width: 1280,
  height: 720,
  horizonY: 332,
  deckY: 462,
  miraX: 208,
  handX: 252,
  handY: 392,
  footerY: 668,
};

// Sky/water palettes per phase. Dusk is the game's home light.
const PALETTES = {
  dawn: {
    sky: ["#7fb2d9", "#f6c98f", "#fde8c8"], sun: "#fff3cf", sunY: 268,
    hillsFar: "#6d87a3", hillsNear: "#49657c",
    water: ["#3d8296", "#1f5a70", "#143d52"], sparkle: "#ffe9bd",
  },
  noon: {
    sky: ["#4fa8dd", "#9fd4ef", "#e6f6fb"], sun: "#fffbe8", sunY: 96,
    hillsFar: "#7fa8b8", hillsNear: "#4d7d8c",
    water: ["#2f93ad", "#1c6a86", "#124a63"], sparkle: "#ffffff",
  },
  dusk: {
    sky: ["#3b3f6e", "#b65a6e", "#f6a45c"], sun: "#ffd98a", sunY: 306,
    hillsFar: "#5a4a72", hillsNear: "#3c3157",
    water: ["#2a6b7d", "#1a4d63", "#102f47"], sparkle: "#ffcf87",
  },
  night: {
    sky: ["#0b1230", "#1c2a52", "#2e4470"], sun: "#f4f1de", sunY: 110,
    hillsFar: "#24304f", hillsNear: "#182238",
    water: ["#17425f", "#0f3049", "#081e33"], sparkle: "#cfe4ff",
  },
};

// rodTipFor: where the rod tip sits for an aim angle and bend amount.
// bend 0 = straight cast pose, 1 = doubled over by a surging fish.
export function rodTipFor(aimAngle, bend) {
  const length = 205;
  const angle = aimAngle + bend * 0.55;
  return {
    x: LAYOUT.handX + Math.cos(angle) * length * (1 - bend * 0.18),
    y: LAYOUT.handY + Math.sin(angle) * length,
  };
}

function drawSky(ctx, palette, phase, weather, t) {
  const gradient = ctx.createLinearGradient(0, 0, 0, LAYOUT.horizonY);
  gradient.addColorStop(0, palette.sky[0]);
  gradient.addColorStop(0.62, palette.sky[1]);
  gradient.addColorStop(1, palette.sky[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.horizonY);

  if (phase === "night") { // stars, fixed scatter, gentle twinkle
    ctx.fillStyle = "#ffffff";
    let seed = 1234567;
    for (let i = 0; i < 130; i++) {
      seed = (seed * 48271) % 2147483647;
      const x = seed % LAYOUT.width;
      seed = (seed * 48271) % 2147483647;
      const y = seed % 260;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon with a soft halo; fog and rain dim it.
  const sunX = phase === "dawn" ? 980 : phase === "noon" ? 640
    : phase === "dusk" ? 612 : 880;
  const dim = weather === "fog" ? 0.35 : weather === "rain" ? 0.55 : 1;
  const halo = ctx.createRadialGradient(sunX, palette.sunY, 8, sunX, palette.sunY, 190);
  halo.addColorStop(0, palette.sun);
  halo.addColorStop(1, "rgba(255,255,255,0)");
  ctx.globalAlpha = 0.5 * dim;
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, palette.sunY - 200, 400, 400);
  ctx.globalAlpha = dim;
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sunX, palette.sunY, phase === "night" ? 30 : 42, 0, Math.PI * 2);
  ctx.fill();
  if (phase === "night") { // crescent shadow
    ctx.fillStyle = palette.sky[0];
    ctx.beginPath();
    ctx.arc(sunX + 16, palette.sunY - 8, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Drifting cloud banks, two speeds for parallax. Kept small and
  // translucent so they never fight the HUD or the bite tell.
  ctx.fillStyle = phase === "night" ? "rgba(40,54,92,0.55)"
    : phase === "dusk" ? "rgba(255,214,190,0.34)" : "rgba(255,255,255,0.42)";
  for (let layer = 0; layer < 2; layer++) {
    const speed = layer === 0 ? 4 : 9;
    for (let i = 0; i < 5; i++) {
      const baseX = ((i * 340 + layer * 170 + t * speed) % 1500) - 120;
      const y = 84 + layer * 58 + (i % 3) * 20;
      const w = 84 + (i % 3) * 36;
      ctx.beginPath();
      ctx.ellipse(baseX, y, w, 12 + layer * 4, 0, 0, Math.PI * 2);
      ctx.ellipse(baseX + w * 0.45, y + 5, w * 0.6, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(baseX - w * 0.4, y + 4, w * 0.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHillsAndBoats(ctx, palette, phase, t) {
  // Far headland with the harbour lighthouse, near ridge behind the pier.
  ctx.fillStyle = palette.hillsFar;
  ctx.beginPath();
  ctx.moveTo(0, LAYOUT.horizonY);
  ctx.quadraticCurveTo(300, 238, 620, 300);
  ctx.quadraticCurveTo(940, 352, 1280, 272);
  ctx.lineTo(1280, LAYOUT.horizonY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.hillsNear;
  ctx.beginPath();
  ctx.moveTo(0, LAYOUT.horizonY);
  ctx.quadraticCurveTo(210, 282, 470, LAYOUT.horizonY);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1010, LAYOUT.horizonY);
  ctx.quadraticCurveTo(1150, 258, 1280, 300);
  ctx.lineTo(1280, LAYOUT.horizonY);
  ctx.closePath();
  ctx.fill();

  // Lighthouse on the right headland; its beam sweeps after dark.
  const lx = 1186, ly = 252;
  ctx.fillStyle = "#e8e2d4";
  ctx.fillRect(lx - 9, ly, 18, 58);
  ctx.fillStyle = "#c2502e";
  ctx.fillRect(lx - 9, ly + 14, 18, 11);
  ctx.fillRect(lx - 9, ly + 38, 18, 11);
  ctx.fillStyle = "#2b2b3a";
  ctx.fillRect(lx - 12, ly - 12, 24, 13);
  ctx.fillStyle = "#ffd98a";
  ctx.fillRect(lx - 6, ly - 9, 12, 8);
  if (phase === "night" || phase === "dusk") {
    const sweep = Math.sin(t * 0.35) * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = "#ffe9b0";
    ctx.beginPath();
    ctx.moveTo(lx, ly - 5);
    ctx.lineTo(lx - 430, ly - 5 + Math.tan(sweep) * 430 - 46);
    ctx.lineTo(lx - 430, ly - 5 + Math.tan(sweep) * 430 + 46);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Two moored boats bobbing on the horizon line.
  for (const boat of [{ x: 560, s: 1 }, { x: 770, s: 0.7 }]) {
    const bob = Math.sin(t * 1.1 + boat.x) * 3;
    const y = LAYOUT.horizonY + 16 + bob;
    ctx.fillStyle = "#26324a";
    ctx.beginPath();
    ctx.moveTo(boat.x - 46 * boat.s, y);
    ctx.lineTo(boat.x + 46 * boat.s, y);
    ctx.lineTo(boat.x + 32 * boat.s, y + 15 * boat.s);
    ctx.lineTo(boat.x - 32 * boat.s, y + 15 * boat.s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#26324a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(boat.x, y);
    ctx.lineTo(boat.x, y - 52 * boat.s);
    ctx.stroke();
    ctx.fillStyle = phase === "night" ? "#8fa5c4" : "#f4ead2";
    ctx.beginPath();
    ctx.moveTo(boat.x + 3, y - 50 * boat.s);
    ctx.lineTo(boat.x + 3, y - 4);
    ctx.lineTo(boat.x + 34 * boat.s, y - 4);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, palette, phase, weather, t) {
  const gradient = ctx.createLinearGradient(0, LAYOUT.horizonY, 0, LAYOUT.footerY);
  gradient.addColorStop(0, palette.water[0]);
  gradient.addColorStop(0.45, palette.water[1]);
  gradient.addColorStop(1, palette.water[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, LAYOUT.horizonY, LAYOUT.width, LAYOUT.footerY - LAYOUT.horizonY);

  // Sun/moon glitter path: short dashes that shimmer and widen downward.
  const sunX = phase === "dawn" ? 980 : phase === "noon" ? 640
    : phase === "dusk" ? 612 : 880;
  ctx.fillStyle = palette.sparkle;
  let seed = 987654;
  for (let row = 0; row < 26; row++) {
    const y = LAYOUT.horizonY + 8 + row * 12.5;
    const spread = 26 + row * 7;
    for (let i = 0; i < 7; i++) {
      seed = (seed * 48271) % 2147483647;
      const jitter = (seed % 1000) / 1000 - 0.5;
      const wobble = Math.sin(t * 2.2 + row * 1.7 + i * 2.3) * 9;
      ctx.globalAlpha = 0.06 + 0.2 * Math.abs(Math.sin(t * 1.8 + row + i * 1.3));
      ctx.fillRect(sunX + jitter * spread * 2 + wobble, y, 11 + row * 1.1, 2.4);
    }
  }
  ctx.globalAlpha = 1;

  // Rolling wave strokes across the whole surface.
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = LAYOUT.horizonY + 26 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= LAYOUT.width; x += 32) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + row * 1.9) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  if (weather === "rain") { // rain stipple rings on the surface
    ctx.strokeStyle = "rgba(220,240,255,0.5)";
    ctx.lineWidth = 1.4;
    let rainSeed = 24680;
    for (let i = 0; i < 46; i++) {
      rainSeed = (rainSeed * 48271) % 2147483647;
      const x = rainSeed % LAYOUT.width;
      rainSeed = (rainSeed * 48271) % 2147483647;
      const y = LAYOUT.horizonY + 14 + (rainSeed % 300);
      const r = 3 + ((t * 14 + i * 3) % 9);
      ctx.globalAlpha = Math.max(0, 0.55 - r * 0.05);
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.7, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawPierAndMira(ctx, phase, t, aimAngle, bend, pose) {
  const deckY = LAYOUT.deckY;
  // Pier posts down into the water, then the plank deck.
  ctx.fillStyle = "#4a3524";
  for (const px of [36, 128, 220, 306]) {
    ctx.fillRect(px, deckY, 15, 150);
  }
  ctx.fillStyle = "#6e4f30";
  ctx.fillRect(0, deckY - 12, 348, 14);
  ctx.fillStyle = "#7d5a38";
  for (let x = 4; x < 348; x += 34) ctx.fillRect(x, deckY - 12, 30, 5);
  ctx.fillStyle = "#543d26";
  ctx.fillRect(0, deckY + 2, 348, 6);

  // Crates, a bucket and the day's lantern at the pier end.
  ctx.fillStyle = "#8a6a42";
  ctx.fillRect(52, deckY - 52, 42, 40);
  ctx.strokeStyle = "#5f4729";
  ctx.lineWidth = 3;
  ctx.strokeRect(52, deckY - 52, 42, 40);
  ctx.beginPath();
  ctx.moveTo(52, deckY - 52); ctx.lineTo(94, deckY - 12);
  ctx.moveTo(94, deckY - 52); ctx.lineTo(52, deckY - 12);
  ctx.stroke();
  ctx.fillStyle = "#3d7ea6";
  ctx.beginPath();
  ctx.moveTo(112, deckY - 34);
  ctx.lineTo(142, deckY - 34);
  ctx.lineTo(137, deckY - 12);
  ctx.lineTo(117, deckY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#cfe8f2";
  ctx.fillRect(114, deckY - 36, 26, 4);

  const lampGlow = phase === "dusk" || phase === "night";
  ctx.strokeStyle = "#3a2c1c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(330, deckY - 12);
  ctx.lineTo(330, deckY - 108);
  ctx.stroke();
  if (lampGlow) {
    const halo = ctx.createRadialGradient(330, deckY - 118, 4, 330, deckY - 118, 74);
    halo.addColorStop(0, "rgba(255,205,110,0.85)");
    halo.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(252, deckY - 196, 156, 156);
  }
  ctx.fillStyle = "#2b2b3a";
  ctx.fillRect(318, deckY - 134, 24, 30);
  ctx.fillStyle = lampGlow ? "#ffd98a" : "#b9cdd6";
  ctx.fillRect(323, deckY - 129, 14, 20);

  // Mira: teal skirt, cream blouse, orange scarf, hair in a bun.
  const mx = LAYOUT.miraX;
  const lean = bend * 9 + (pose === "cast" ? -6 : 0);
  const hipY = deckY - 58;
  const shoulderY = deckY - 112;
  ctx.fillStyle = "#17808a"; // skirt, bright enough to read at a glance
  ctx.beginPath();
  ctx.moveTo(mx - 10 + lean * 0.4, hipY);
  ctx.lineTo(mx + 16 + lean * 0.4, hipY);
  ctx.lineTo(mx + 34, deckY - 12);
  ctx.lineTo(mx - 30, deckY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#0f5a61"; // skirt shade fold
  ctx.beginPath();
  ctx.moveTo(mx + 5 + lean * 0.4, hipY);
  ctx.lineTo(mx + 16 + lean * 0.4, hipY);
  ctx.lineTo(mx + 34, deckY - 12);
  ctx.lineTo(mx + 14, deckY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e8763a"; // skirt hem
  ctx.fillRect(mx - 30, deckY - 19, 64, 6);
  ctx.fillStyle = "#f2e3c2"; // blouse
  ctx.beginPath();
  ctx.moveTo(mx - 10 + lean, shoulderY);
  ctx.lineTo(mx + 16 + lean, shoulderY);
  ctx.lineTo(mx + 13 + lean * 0.4, hipY + 4);
  ctx.lineTo(mx - 7 + lean * 0.4, hipY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e8763a"; // scarf
  ctx.beginPath();
  ctx.moveTo(mx - 4 + lean, shoulderY - 4);
  ctx.lineTo(mx + 14 + lean, shoulderY - 4);
  ctx.lineTo(mx + 4 + lean, shoulderY + 20);
  ctx.closePath();
  ctx.fill();
  // Head, hair, bun.
  const headX = mx + 4 + lean;
  const headY = shoulderY - 24;
  ctx.fillStyle = "#b97a56";
  ctx.beginPath();
  ctx.arc(headX, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b1d16";
  ctx.beginPath();
  ctx.arc(headX - 3, headY - 5, 17, Math.PI * 0.75, Math.PI * 2.05);
  ctx.quadraticCurveTo(headX + 14, headY - 16, headX - 12, headY - 20);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX - 15, headY - 15, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8763a"; // hair ribbon
  ctx.beginPath();
  ctx.arc(headX - 15, headY - 15, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b1d16"; // eye, looking out to sea
  ctx.beginPath();
  ctx.arc(headX + 10, headY + 1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Arms reaching to the rod handle; the rod itself bends with the fight.
  const handX = LAYOUT.handX + lean;
  const handY = LAYOUT.handY;
  ctx.strokeStyle = "#b97a56";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(mx + 12 + lean, shoulderY + 10);
  ctx.quadraticCurveTo(mx + 34 + lean, shoulderY + 34, handX, handY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mx + 6 + lean, shoulderY + 14);
  ctx.quadraticCurveTo(mx + 26 + lean, shoulderY + 44, handX - 16, handY + 12);
  ctx.stroke();

  const tip = rodTipFor(aimAngle, bend);
  tip.x += lean;
  ctx.strokeStyle = "#3a2c1c";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(handX - 34, handY + 22);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.strokeStyle = "#5f4729";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(
    handX + (tip.x - handX) * 0.55,
    handY + (tip.y - handY) * 0.55 - bend * 26,
    tip.x, tip.y,
  );
  ctx.stroke();
  // Reel spool under the handle.
  ctx.fillStyle = "#8fa5b0";
  ctx.beginPath();
  ctx.arc(handX - 6, handY + 16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4c5a66";
  ctx.beginPath();
  ctx.arc(handX - 6, handY + 16, 4, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}

function drawWeatherOverlay(ctx, weather, t) {
  if (weather === "rain") {
    ctx.strokeStyle = "rgba(200,228,248,0.55)";
    ctx.lineWidth = 2;
    let seed = 13579;
    for (let i = 0; i < 110; i++) {
      seed = (seed * 48271) % 2147483647;
      const x = (seed % 1400) - 60;
      seed = (seed * 48271) % 2147483647;
      const y = (seed + Math.floor(t * 620)) % 700;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 26);
      ctx.stroke();
    }
  } else if (weather === "fog") {
    for (let band = 0; band < 4; band++) {
      const y = 250 + band * 78;
      const drift = Math.sin(t * 0.24 + band * 1.7) * 60;
      const gradient = ctx.createLinearGradient(0, y - 34, 0, y + 34);
      gradient.addColorStop(0, "rgba(226,236,240,0)");
      gradient.addColorStop(0.5, "rgba(226,236,240,0.42)");
      gradient.addColorStop(1, "rgba(226,236,240,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(drift - 80, y - 34, LAYOUT.width + 160, 68);
    }
  } else if (weather === "wind") {
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 9; i++) {
      const y = 120 + i * 52;
      const x = ((t * 260 + i * 331) % 1500) - 140;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 60, y - 9, x + 128, y);
      ctx.stroke();
    }
  }
}

// drawScene paints the whole backdrop and returns the rod tip position
// so the caller can draw the line from exactly the right point.
// scene: { phase, weather, t, aimAngle, bend, pose }
export function drawScene(ctx, scene) {
  const palette = PALETTES[scene.phase] || PALETTES.dusk;
  drawSky(ctx, palette, scene.phase, scene.weather, scene.t);
  drawHillsAndBoats(ctx, palette, scene.phase, scene.t);
  drawWater(ctx, palette, scene.phase, scene.weather, scene.t);
  const tip = drawPierAndMira(ctx, scene.phase, scene.t,
    scene.aimAngle, scene.bend, scene.pose);
  drawWeatherOverlay(ctx, scene.weather, scene.t);
  return tip;
}

// drawSplash: a crown of droplets and widening rings where a fish
// breaks the surface. strength 0..1 scales the crown.
export function drawSplash(ctx, x, y, t, strength) {
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2.6;
  for (let ring = 0; ring < 3; ring++) {
    const r = 16 + ring * 22 + (t * 46 + ring * 13) % 20;
    ctx.globalAlpha = Math.max(0, 0.8 - ring * 0.24);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.8, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(240,250,255,0.95)";
  let seed = 424242;
  const drops = Math.round(16 + strength * 22);
  for (let i = 0; i < drops; i++) {
    seed = (seed * 48271) % 2147483647;
    const angle = -Math.PI * (0.12 + (seed % 1000) / 1000 * 0.76);
    seed = (seed * 48271) % 2147483647;
    const speed = (0.45 + (seed % 1000) / 1000 * 0.75) * (46 + strength * 66);
    const age = ((t * 1.7 + i * 0.37) % 1);
    const px = x + Math.cos(angle) * speed * age;
    const py = y + Math.sin(angle) * speed * age + 120 * age * age;
    if (py < y + 4) {
      ctx.beginPath();
      ctx.arc(px, py, 2.6 - age * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// drawBobber: the red-and-white float, dipping by `dip` pixels when a
// fish nibbles (small) or truly bites (deep, with a ring burst).
export function drawBobber(ctx, x, y, dip, t) {
  const bobY = y + Math.sin(t * 2.4) * 2.4 + dip;
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 15 + dip * 1.6, 4.5 + dip * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f6f2e8";
  ctx.beginPath();
  ctx.arc(x, bobY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d8402e";
  ctx.beginPath();
  ctx.arc(x, bobY, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#7c2a1e";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, bobY - 9);
  ctx.lineTo(x, bobY - 19);
  ctx.stroke();
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.arc(x, bobY - 21, 3.4, 0, Math.PI * 2);
  ctx.fill();
}
