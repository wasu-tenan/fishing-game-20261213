// journal-and-map.js — two screens of counted progress:
// the species journal (24 silhouettes filling in as Mira lands each
// fish, with best weights) beside the 8 market orders, and the
// travel map of the 6 waters with depth, current and best hours.

import { WATERS, SPECIES, speciesById, speciesInWater, rarityStars, PHASE_LABEL }
  from "./waters-and-species.js";
import { ORDERS, baitById } from "./tackle-and-orders.js";
import { drawFish } from "./fish-art.js";
import { panel, label, button, meterBar, INK, INK_DIM, ACCENT, GOOD } from "./ui-kit.js";

export function journalCount(game) {
  return SPECIES.filter((species) => (game.journal[species.id]?.count || 0) > 0).length;
}

function drawSpeciesCell(ctx, game, species, x, y, w, h) {
  const record = game.journal[species.id] || { count: 0, bestKg: 0 };
  const caught = record.count > 0;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fillStyle = caught ? "rgba(32,58,84,0.92)" : "rgba(24,30,48,0.92)";
  ctx.fill();
  ctx.strokeStyle = caught ? "rgba(232,169,78,0.8)" : "rgba(120,130,155,0.35)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Long-bodied species (eel, marlin) shrink to fit their cell.
  drawFish(ctx, species, x + w / 2, y + 30,
    86 / Math.max(1, species.long * 0.88), { dir: 1, silhouette: !caught });
  label(ctx, caught ? species.name : "· · · unknown · · ·",
    x + w / 2, y + 64, species.name.length > 16 ? 11.5 : 14,
    caught ? INK : INK_DIM, "center", 800);
  label(ctx, rarityStars(species.rarity), x + w / 2, y + 81, 13.5,
    caught ? ACCENT : "#5a6a86", "center");
  const shortBait = baitById(species.bait).name
    .replace("Live ", "").replace(" Paste", "").replace(" Crust", "");
  label(ctx, caught
    ? `best ${record.bestKg.toFixed(2)} kg · ×${record.count}`
    : `${species.kg[0]}–${species.kg[1]} kg · ${shortBait}`,
    x + w / 2, y + 98, caught ? 12.5 : 11.5, caught ? GOOD : INK_DIM, "center");
}

function drawOrdersPanel(ctx, game, x, y, w) {
  label(ctx, "MARKET ORDERS — 8 villagers", x, y, 18.5, ACCENT);
  let rowY = y + 26;
  for (const order of ORDERS) {
    const state = game.orders[order.id] || { progress: 0, done: false };
    const species = speciesById(order.speciesId);
    ctx.beginPath();
    ctx.roundRect(x, rowY, w, 50, 9);
    ctx.fillStyle = state.done ? "rgba(44,107,74,0.88)" : "rgba(32,48,76,0.88)";
    ctx.fill();
    drawFish(ctx, species, x + 38, rowY + 25,
      58 / Math.max(1, species.long * 0.88),
      { dir: 1, silhouette: !state.done && state.progress === 0 });
    label(ctx, order.villager, x + 78, rowY + 14, 14.5, INK);
    label(ctx, `${species.name} ×${order.count}`, x + 78, rowY + 35, 13.5, INK_DIM);
    label(ctx, state.done ? `DONE +${order.reward} c`
      : `${state.progress}/${order.count} · ${order.reward} c`,
      x + w - 10, rowY + 35, 14.5, state.done ? GOOD : ACCENT, "right", 800);
    rowY += 54;
  }
  label(ctx, "Orders pay out the moment", x, rowY + 8, 15, INK_DIM);
  label(ctx, "the last fish is landed.", x, rowY + 30, 15, INK_DIM);
}

// drawJournal: 24 species in 6 columns (one per water), orders right.
export function drawJournal(ctx, game) {
  ctx.fillStyle = "rgba(8,12,24,0.62)";
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 32, 56, 1216, 602);
  const found = journalCount(game);
  label(ctx, `SPECIES JOURNAL — ${found} / 24 LANDED`, 60, 88, 29, ACCENT);
  label(ctx, "J or Esc returns to the pier", 1220, 88, 17, INK_DIM, "right");
  meterBar(ctx, 60, 106, 470, 19, found / 24, {
    color: "#3d9db8",
    text: `${found} OF 24 SPECIES · 6 WATERS × 4 FISH`,
    textSize: 13,
  });

  const cellW = 134, cellH = 112, gap = 6;
  WATERS.forEach((water, column) => {
    const x = 60 + column * (cellW + gap);
    label(ctx, water.name, x + cellW / 2, 146, 15, ACCENT, "center", 800);
    speciesInWater(water.id).forEach((species, row) => {
      drawSpeciesCell(ctx, game, species, x, 162 + row * (cellH + gap), cellW, cellH);
    });
  });

  drawOrdersPanel(ctx, game, 922, 146, 298);
}

// drawTravelMap: the 6 waters as cards. Locked waters show their
// permit price; clicking a card travels (or buys the permit first).
export function drawTravelMap(ctx, game, regions) {
  ctx.fillStyle = "rgba(8,12,24,0.62)";
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 32, 56, 1216, 602);
  label(ctx, "TRAVEL — 6 WATERS OF PELABUHAN SENJA", 60, 88, 29, ACCENT);
  label(ctx, `Purse ${game.coins} coins · T or Esc returns`, 1220, 88, 17, INK_DIM, "right");

  const cardW = 386, cardH = 238, gapX = 14, gapY = 16;
  WATERS.forEach((water, index) => {
    const x = 60 + (index % 3) * (cardW + gapX);
    const y = 118 + Math.floor(index / 3) * (cardH + gapY);
    const unlocked = game.unlockedWaters.includes(water.id);
    const here = game.waterId === water.id;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 14);
    const gradient = ctx.createLinearGradient(x, y, x, y + cardH);
    gradient.addColorStop(0, water.skyTint);
    gradient.addColorStop(0.42, water.waterTint);
    gradient.addColorStop(1, "#10263e");
    ctx.fillStyle = gradient;
    ctx.globalAlpha = unlocked ? 0.96 : 0.62;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = here ? "#ffffff" : "rgba(232,169,78,0.8)";
    ctx.lineWidth = here ? 3.4 : 2;
    ctx.stroke();

    label(ctx, `${index + 1}. ${water.name}`, x + 18, y + 28, 25, "#ffffff");
    label(ctx, water.gloss, x + cardW - 18, y + 28, 17, ACCENT, "right", 800);
    label(ctx, `depth ${water.depthM} m · ${water.current}`, x + 18, y + 58, 16, INK);
    label(ctx, `best at ${PHASE_LABEL[water.bestPhase]}`, x + 18, y + 80, 16, ACCENT, "left", 800);

    // The water's 4 species as a preview row.
    speciesInWater(water.id).forEach((species, slot) => {
      const caught = (game.journal[species.id]?.count || 0) > 0;
      drawFish(ctx, species, x + 58 + slot * 92, y + 122,
        76 / Math.max(1, species.long * 0.88),
        { dir: 1, silhouette: !caught });
      label(ctx, caught ? species.name.split(" ")[0] : "???",
        x + 58 + slot * 92, y + 150, 13, INK, "center", 700);
    });

    // Wrap the water's note to the card width, two lines at most.
    const words = water.note.split(" ");
    let line = "", lineY = y + 164;
    for (const word of words) {
      if ((line + " " + word).trim().length > 46 && line) {
        label(ctx, line.trim(), x + 18, lineY, 14.5, INK_DIM);
        line = word;
        lineY += 17;
      } else {
        line += " " + word;
      }
    }
    if (line.trim()) label(ctx, line.trim(), x + 18, lineY, 14.5, INK_DIM);
    const action = here ? null : unlocked ? `travel:${water.id}` : `unlock:${water.id}`;
    button(ctx, regions, x + 18, y + cardH - 46, cardW - 36, 34,
      here ? "YOU ARE HERE" : unlocked ? `TRAVEL TO ${water.name.toUpperCase()}`
        : `BOATMAN'S PERMIT — ${water.unlockCoins} coins`,
      action || "noop", { disabled: here, size: 17 });
  });
}
