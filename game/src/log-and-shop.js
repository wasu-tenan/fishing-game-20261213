// log-and-shop.js — what the day was worth, on one screen, three
// columns: today's catch log with per-fish prices and the unsold
// total; the rod rack and bait shelf with prices; and the 8 market
// orders with their progress. Selling and buying happen here.

import { speciesById } from "./waters-and-species.js";
import { RODS, BAITS, ORDERS } from "./tackle-and-orders.js";
import { drawFish } from "./fish-art.js";
import { panel, label, button, meterBar, INK, INK_DIM, ACCENT, GOOD } from "./ui-kit.js";

export function unsoldTotal(game) {
  return game.catchesToday
    .filter((entry) => !entry.sold)
    .reduce((sum, entry) => sum + entry.price, 0);
}

function drawCatchLog(ctx, game, regions, x, y, w) {
  const unsold = game.catchesToday.filter((entry) => !entry.sold);
  label(ctx, `CATCH LOG — ${game.catchesToday.length} fish today`, x, y, 24, ACCENT);
  label(ctx, `Goal ${Math.min(game.catchCount, game.goal)}/${game.goal} before the 06:00 bell`,
    x, y + 28, 16, INK_DIM);

  const rows = game.catchesToday.slice(-8);
  let rowY = y + 52;
  if (rows.length === 0) {
    label(ctx, "The bucket is empty.", x, rowY + 18, 19, INK_DIM);
    label(ctx, "The pier is waiting, Mira.", x, rowY + 46, 19, INK_DIM);
  }
  for (const entry of rows) {
    const species = speciesById(entry.speciesId);
    ctx.beginPath();
    ctx.roundRect(x, rowY, w, 38, 9);
    ctx.fillStyle = entry.sold ? "rgba(58,66,88,0.55)" : "rgba(32,48,76,0.85)";
    ctx.fill();
    drawFish(ctx, species, x + 42, rowY + 19,
      58 / Math.max(1, species.long * 0.88), { dir: 1 });
    label(ctx, species.name, x + 86, rowY + 19, 18, entry.sold ? INK_DIM : INK);
    label(ctx, `${entry.kg.toFixed(2)} kg`, x + w - 118, rowY + 19, 17, INK, "right");
    label(ctx, entry.sold ? "SOLD" : `${entry.price} c`, x + w - 12, rowY + 19, 18,
      entry.sold ? INK_DIM : ACCENT, "right", 800);
    rowY += 43;
  }

  const totalY = y + 52 + 8 * 43 + 14;
  label(ctx, `Unsold worth: ${unsoldTotal(game)} coins`, x, totalY, 22, ACCENT);
  label(ctx, `Earned today: ${game.dayEarnings} c · Purse: ${game.coins} c`,
    x, totalY + 28, 17, INK_DIM);
  button(ctx, regions, x, totalY + 48, w, 44,
    unsold.length ? `SELL ALL ${unsold.length} FISH — ${unsoldTotal(game)} c  [Enter]`
      : "NOTHING TO SELL",
    "sell-all", { disabled: unsold.length === 0, size: 19 });
}

function drawRodRack(ctx, game, regions, x, y, w) {
  label(ctx, "ROD RACK", x, y, 23, ACCENT);
  label(ctx, "cast reach / tension cap", x + w, y, 15, INK_DIM, "right");
  let rowY = y + 24;
  for (const rod of RODS) {
    const owned = game.ownedRods.includes(rod.id);
    const equipped = game.rodId === rod.id;
    ctx.beginPath();
    ctx.roundRect(x, rowY, w, 40, 9);
    ctx.fillStyle = equipped ? "rgba(146,90,40,0.85)" : "rgba(32,48,76,0.85)";
    ctx.fill();
    ctx.strokeStyle = equipped ? "#ffffff" : "rgba(232,169,78,0.4)";
    ctx.lineWidth = equipped ? 2.6 : 1.4;
    ctx.stroke();
    label(ctx, rod.name, x + 12, rowY + 14, 18, INK);
    label(ctx, `cast ${rod.castM} m · cap ${rod.tensionCap}`, x + 12, rowY + 32, 14, INK_DIM);
    const action = owned ? `equip-rod:${rod.id}` : `buy-rod:${rod.id}`;
    const text = equipped ? "EQUIPPED" : owned ? "EQUIP" : `${rod.price} c`;
    button(ctx, regions, x + w - 112, rowY + 6, 100, 30, text, action,
      { disabled: equipped, size: 15, fill: owned ? "#2c6b4a" : undefined });
    rowY += 44;
  }
  return rowY;
}

function drawBaitShelf(ctx, game, regions, x, y, w) {
  label(ctx, "BAIT SHELF", x, y, 23, ACCENT);
  label(ctx, "packs of 5 · click to equip", x + w, y, 15, INK_DIM, "right");
  let rowY = y + 24;
  for (const bait of BAITS) {
    const equipped = game.baitId === bait.id;
    const stock = game.baitStock[bait.id] || 0;
    ctx.beginPath();
    ctx.roundRect(x, rowY, w, 34, 9);
    ctx.fillStyle = equipped ? "rgba(146,90,40,0.85)" : "rgba(32,48,76,0.85)";
    ctx.fill();
    ctx.strokeStyle = equipped ? "#ffffff" : "rgba(232,169,78,0.4)";
    ctx.lineWidth = equipped ? 2.6 : 1.4;
    ctx.stroke();
    label(ctx, bait.name, x + 12, rowY + 11, 17, INK);
    label(ctx, bait.pull, x + 12, rowY + 26, 13, INK_DIM);
    label(ctx, `×${stock}`, x + w - 128, rowY + 17, 19,
      stock > 0 ? GOOD : "#ff7a5c", "right", 800);
    button(ctx, regions, x + w - 104, rowY + 4, 92, 26,
      `${bait.packPrice} c`, `buy-bait:${bait.id}`, { size: 15 });
    regions.push({ x, y: rowY, w: w - 150, h: 34, action: `equip-bait:${bait.id}` });
    rowY += 38;
  }
}

function drawOrdersColumn(ctx, game, x, y, w) {
  label(ctx, "MARKET ORDERS (8)", x, y, 21, ACCENT);
  let rowY = y + 24;
  for (const order of ORDERS) {
    const state = game.orders[order.id] || { progress: 0, done: false };
    const species = speciesById(order.speciesId);
    ctx.beginPath();
    ctx.roundRect(x, rowY, w, 52, 9);
    ctx.fillStyle = state.done ? "rgba(44,107,74,0.85)" : "rgba(32,48,76,0.85)";
    ctx.fill();
    label(ctx, order.villager, x + 10, rowY + 13, 14.5, INK);
    label(ctx, `${species.name} ×${order.count}`, x + 10, rowY + 32, 15, INK_DIM);
    label(ctx, state.done ? `DONE +${order.reward} c`
      : `${state.progress}/${order.count} · pays ${order.reward} c`,
      x + w - 10, rowY + 45, 14.5, state.done ? GOOD : ACCENT, "right", 800);
    rowY += 57;
  }
}

// drawLogAndShop: the full screen. regions collects click targets.
export function drawLogAndShop(ctx, game, regions) {
  ctx.fillStyle = "rgba(8,12,24,0.62)";
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 32, 56, 1216, 602);
  label(ctx, "PELABUHAN SENJA — LOG & SHOP", 60, 88, 29, ACCENT);
  label(ctx, `Purse ${game.coins} coins · L or Esc returns to the pier`,
    1220, 88, 17, INK_DIM, "right");
  meterBar(ctx, 60, 106, 470, 19, Math.min(1, game.catchCount / game.goal), {
    color: "#e8a94e",
    text: `MARKET GOAL  ${Math.min(game.catchCount, game.goal)} / ${game.goal} FISH`,
    textSize: 13,
  });

  drawCatchLog(ctx, game, regions, 60, 152, 452);
  const afterRods = drawRodRack(ctx, game, regions, 536, 146, 400);
  drawBaitShelf(ctx, game, regions, 536, afterRods + 12, 400);
  drawOrdersColumn(ctx, game, 960, 146, 260);
}
