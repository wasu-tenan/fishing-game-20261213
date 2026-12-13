// ui-kit.js — shared drawing helpers for every panel and gauge:
// rounded panels, labels, meter bars and clickable buttons.
// Buttons register their rectangle into a regions list so main.js
// can route mouse clicks without the panels knowing about input.

export const INK = "#f6ecd8";
export const INK_DIM = "#c9bda3";
export const PANEL = "rgba(18,26,44,0.92)";
export const PANEL_EDGE = "#e8a94e";
export const ACCENT = "#ffd98a";
export const GOOD = "#7ee2a0";
export const BAD = "#ff7a5c";

export function panel(ctx, x, y, w, h, fill = PANEL) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

export function label(ctx, text, x, y, size, color = INK, align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function shadowLabel(ctx, text, x, y, size, color = INK, align = "center") {
  ctx.font = `800 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(8,12,24,0.75)";
  ctx.fillText(text, x + 2.5, y + 2.5);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// meterBar: a labelled gauge with an optional red danger zone at the
// right end (the tension gauge's snap zone) and a value readout.
export function meterBar(ctx, x, y, w, h, frac, options = {}) {
  const clamped = Math.max(0, Math.min(1, frac));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = "rgba(10,16,30,0.82)";
  ctx.fill();
  if (options.dangerFrom !== undefined) {
    const dx = x + w * options.dangerFrom;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.clip();
    ctx.fillStyle = "rgba(216,64,46,0.55)";
    ctx.fillRect(dx, y, x + w - dx, h);
    ctx.restore();
  }
  if (clamped > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(h - 4, (w - 4) * clamped), h - 4, (h - 4) / 2);
    ctx.fillStyle = options.color || GOOD;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.strokeStyle = "rgba(246,236,216,0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
  if (options.text) {
    label(ctx, options.text, x + w / 2, y + h / 2 + 1, options.textSize || 17,
      "#ffffff", "center", 800);
  }
}

// button draws a clickable pill and records it in regions with an
// action string main.js interprets (for example "buy-rod:carbon").
export function button(ctx, regions, x, y, w, h, text, action, options = {}) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fillStyle = options.fill || (options.disabled ? "#3a4258" : "#b65a2e");
  ctx.fill();
  ctx.strokeStyle = options.selected ? "#ffffff" : PANEL_EDGE;
  ctx.lineWidth = options.selected ? 3.4 : 2;
  ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + 1, options.size || 18,
    options.disabled ? INK_DIM : "#ffffff", "center", 800);
  if (!options.disabled && regions) {
    regions.push({ x, y, w, h, action });
  }
}

// chip: a small counted fact pill used across the HUD.
export function chip(ctx, x, y, text, options = {}) {
  ctx.font = `800 ${options.size || 19}px "Trebuchet MS", "Segoe UI", sans-serif`;
  const w = ctx.measureText(text).width + 26;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 36, 18);
  ctx.fillStyle = options.fill || "rgba(14,20,38,0.78)";
  ctx.fill();
  ctx.strokeStyle = "rgba(232,169,78,0.75)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  label(ctx, text, x + w / 2, y + 19, options.size || 19,
    options.color || INK, "center", 800);
  return w;
}
