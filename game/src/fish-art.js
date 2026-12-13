// fish-art.js — every species drawn from its shape record in
// waters-and-species.js: body depth, length, tail shape, pattern and
// colours differ per fish, so a trevally never reads as a sardine.
// All canvas paths, no images. drawFish is the one entry point.

// bodyPath traces the fish outline: nose at +halfLen, tail base at
// -halfLen, back arched by species.deep, tail swayed by `bend`
// (-1..1, the swimming wiggle) so a fighting fish visibly thrashes.
function bodyPath(ctx, species, halfLen, bend) {
  const depth = halfLen * 2 * species.deep;
  const tailSway = bend * halfLen * 0.16;
  ctx.beginPath();
  ctx.moveTo(halfLen, 0); // nose
  ctx.bezierCurveTo(
    halfLen * 0.55, -depth * 0.62,
    -halfLen * 0.25, -depth * 0.58,
    -halfLen * 0.92, -depth * 0.14 + tailSway,
  );
  ctx.quadraticCurveTo(-halfLen, tailSway, -halfLen * 0.92, depth * 0.14 + tailSway);
  ctx.bezierCurveTo(
    -halfLen * 0.25, depth * 0.58,
    halfLen * 0.55, depth * 0.6,
    halfLen, 0,
  );
  ctx.closePath();
  return depth;
}

// tailFinPath: fork, fan, round or point — the fastest species tell.
function tailFinPath(ctx, species, halfLen, depth, bend) {
  const sway = bend * halfLen * 0.16;
  const baseX = -halfLen * 0.9;
  const reach = halfLen * 0.42;
  ctx.beginPath();
  if (species.tail === "fork") {
    ctx.moveTo(baseX, sway - depth * 0.1);
    ctx.lineTo(baseX - reach, sway - depth * 0.52);
    ctx.lineTo(baseX - reach * 0.55, sway);
    ctx.lineTo(baseX - reach, sway + depth * 0.52);
    ctx.lineTo(baseX, sway + depth * 0.1);
  } else if (species.tail === "fan") {
    ctx.moveTo(baseX, sway - depth * 0.12);
    ctx.quadraticCurveTo(baseX - reach * 1.05, sway - depth * 0.55,
      baseX - reach, sway);
    ctx.quadraticCurveTo(baseX - reach * 1.05, sway + depth * 0.55,
      baseX, sway + depth * 0.12);
  } else if (species.tail === "round") {
    ctx.moveTo(baseX, sway - depth * 0.12);
    ctx.quadraticCurveTo(baseX - reach, sway - depth * 0.4,
      baseX - reach * 0.95, sway);
    ctx.quadraticCurveTo(baseX - reach, sway + depth * 0.4,
      baseX, sway + depth * 0.12);
  } else { // point — eels and knifefish taper to a ribbon tip
    ctx.moveTo(baseX, sway - depth * 0.16);
    ctx.quadraticCurveTo(baseX - reach * 0.8, sway - depth * 0.1,
      baseX - reach * 1.25, sway + bend * halfLen * 0.1);
    ctx.quadraticCurveTo(baseX - reach * 0.8, sway + depth * 0.1,
      baseX, sway + depth * 0.16);
  }
  ctx.closePath();
}

// paintPattern clips stripes / bands / spots / speckle / diamonds into
// the body outline in the fin colour, scaled to the fish's length.
function paintPattern(ctx, species, halfLen, depth) {
  ctx.save();
  bodyPath(ctx, species, halfLen, 0);
  ctx.clip();
  ctx.fillStyle = species.fin;
  ctx.globalAlpha = 0.55;
  if (species.pattern === "stripes") {
    for (let i = 0; i < 5; i++) {
      const y = -depth * 0.32 + i * depth * 0.16;
      ctx.fillRect(-halfLen, y, halfLen * 2, depth * 0.055);
    }
  } else if (species.pattern === "bands") {
    for (let i = 0; i < 6; i++) {
      const x = halfLen * 0.62 - i * halfLen * 0.26;
      ctx.beginPath();
      ctx.moveTo(x, -depth * 0.6);
      ctx.lineTo(x - halfLen * 0.1, 0);
      ctx.lineTo(x, depth * 0.6);
      ctx.lineTo(x + halfLen * 0.09, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species.pattern === "spots" || species.pattern === "speckle") {
    const count = species.pattern === "spots" ? 26 : 60;
    const r = species.pattern === "spots" ? halfLen * 0.045 : halfLen * 0.02;
    // Fixed pseudo-random scatter so a species always wears the same coat.
    let seed = species.id.length * 7919 + species.name.length * 104729;
    for (let i = 0; i < count; i++) {
      seed = (seed * 48271) % 2147483647;
      const px = -halfLen * 0.85 + (seed % 1000) / 1000 * halfLen * 1.6;
      seed = (seed * 48271) % 2147483647;
      const py = -depth * 0.42 + (seed % 1000) / 1000 * depth * 0.8;
      ctx.beginPath();
      ctx.arc(px, py, r * (0.7 + (i % 3) * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "diamond") {
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = Math.max(1.5, halfLen * 0.02);
    ctx.strokeStyle = species.fin;
    for (let row = -2; row <= 2; row++) {
      for (let col = -4; col <= 4; col++) {
        const cx = col * halfLen * 0.24 + (row % 2) * halfLen * 0.12;
        const cy = row * depth * 0.22;
        const s = halfLen * 0.11;
        ctx.beginPath();
        ctx.moveTo(cx, cy - s * 0.7);
        ctx.lineTo(cx + s, cy);
        ctx.lineTo(cx, cy + s * 0.7);
        ctx.lineTo(cx - s, cy);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// drawFish(ctx, species, x, y, lengthPx, options)
// options: dir (1 head right, -1 head left), bend (-1..1 tail sway),
// silhouette (true = uncaught journal shadow), tilt (radians).
export function drawFish(ctx, species, x, y, lengthPx, options = {}) {
  const dir = options.dir ?? 1;
  const bend = options.bend ?? 0;
  const tilt = options.tilt ?? 0;
  const halfLen = (lengthPx / 2) * species.long;
  const body = options.silhouette ? "#22314d" : species.body;
  const belly = options.silhouette ? "#22314d" : species.belly;
  const fin = options.silhouette ? "#1a2740" : species.fin;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(dir, 1);

  const depth = halfLen * 2 * species.deep;

  // Tail and dorsal fin sit behind the body.
  ctx.fillStyle = fin;
  tailFinPath(ctx, species, halfLen, depth, bend);
  ctx.fill();
  ctx.beginPath(); // dorsal fin along the back, swept and low
  ctx.moveTo(halfLen * 0.3, -depth * 0.42);
  ctx.quadraticCurveTo(-halfLen * 0.02, -depth * 0.78, -halfLen * 0.52, -depth * 0.38);
  ctx.quadraticCurveTo(-halfLen * 0.08, -depth * 0.32, halfLen * 0.3, -depth * 0.42);
  ctx.fill();
  ctx.beginPath(); // anal fin under the tail half
  ctx.moveTo(-halfLen * 0.15, depth * 0.42);
  ctx.quadraticCurveTo(-halfLen * 0.45, depth * 0.68, -halfLen * 0.68, depth * 0.34);
  ctx.quadraticCurveTo(-halfLen * 0.4, depth * 0.3, -halfLen * 0.15, depth * 0.42);
  ctx.fill();

  // Body, then a pale belly clipped inside it.
  bodyPath(ctx, species, halfLen, bend);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  bodyPath(ctx, species, halfLen, bend);
  ctx.clip();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(halfLen * 0.05, depth * 0.42, halfLen * 0.95, depth * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!options.silhouette && species.pattern !== "plain") {
    paintPattern(ctx, species, halfLen, depth);
  }

  // Pectoral fin, gill curve, eye, mouth — the face that sells the catch.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(halfLen * 0.42, depth * 0.06);
  ctx.quadraticCurveTo(halfLen * 0.14, depth * 0.4, -halfLen * 0.02, depth * 0.3);
  ctx.quadraticCurveTo(halfLen * 0.18, depth * 0.02, halfLen * 0.42, depth * 0.06);
  ctx.fill();

  ctx.strokeStyle = fin;
  ctx.lineWidth = Math.max(1.5, halfLen * 0.025);
  ctx.beginPath();
  ctx.arc(halfLen * 0.52, 0, depth * 0.34, -1.1, 1.1);
  ctx.stroke();

  if (species.whiskers) {
    ctx.lineWidth = Math.max(1.2, halfLen * 0.018);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(halfLen * 0.92, depth * 0.1 * side);
      ctx.quadraticCurveTo(halfLen * 1.25, depth * 0.3 * side,
        halfLen * 1.35, depth * 0.55 * side);
      ctx.stroke();
    }
  }
  if (species.bill) { // the marlin's spear
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(halfLen * 0.95, -depth * 0.05);
    ctx.lineTo(halfLen * 1.75, -depth * 0.01);
    ctx.lineTo(halfLen * 0.95, depth * 0.09);
    ctx.closePath();
    ctx.fill();
  }

  ctx.beginPath(); // mouth, slightly open
  ctx.moveTo(halfLen, 0);
  ctx.quadraticCurveTo(halfLen * 0.86, depth * 0.1, halfLen * 0.78, depth * 0.16);
  ctx.stroke();

  if (!options.silhouette) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(halfLen * 0.68, -depth * 0.14, halfLen * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#14202e";
    ctx.beginPath();
    ctx.arc(halfLen * 0.7, -depth * 0.14, halfLen * 0.042, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(halfLen * 0.72, -depth * 0.18, halfLen * 0.016, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// fishMouthOffset: where the hook sits, so the line can end exactly on
// the fish's mouth at any size or facing.
export function fishMouthOffset(species, lengthPx, dir) {
  return { dx: dir * (lengthPx / 2) * species.long * 0.98, dy: 0 };
}
