# Pelabuhan Senja — Mira's 12 Before the Bell

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/wasu-tenan/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/wasu-tenan/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Bounty: https://make.fun/bounty/best-fishing-game-20261213-1200

**Mira Solano, 17, must land 12 fish before the 06:00 market bell at
Pelabuhan Senja.** A complete fishing game in the browser: read the water,
the hour and the weather; pick a spot, a rod and a bait; cast for distance;
tell a nibble from a true bite; then win a reel fight that punishes mashing
— ease off when the fish surges, reel when it rests, and mind the tension
gauge before the line sings and snaps.

## What's in the water

- **6 named waters** — Dermaga Senja (Sunset Pier), Muara Bakau (Mangrove
  Mouth), Danau Cermin (Mirror Lake), Karang Api (Ember Reef), Sungai Kabut
  (Fog River) and Palung Bintang (Star Trench) — each with its own depth,
  current, best hours and boatman's permit price.
- **24 species** (4 per water), from the 0.08 kg Copper Sardine to the
  48 kg Senja Leviathan: rarity tier, weight range, price per kilo,
  favourite bait, active hours, feeding zone and a distinct silhouette.
- **5 rods** (Bamboo Pole 18 m / cap 55 → Senja Master Rod 52 m / cap 100):
  gear changes how far you cast and how much tension you survive.
- **6 baits** (Bread Crust, Earthworm, Shrimp Paste, Golden Corn, Live
  Minnow, Glow Squid), bought in packs of 5 and spent per cast.
- **8 market orders** from named villagers — Ibu Ratna's 3 Copper Sardines
  for 90 coins, Nia's Starlight Tuna for 650 — paid the moment the last
  fish lands.
- **A living day**: clock with dawn / noon / dusk / night phases and
  clear / rain / fog / wind weather, all moving the bite tables. Rain wakes
  the fish, fog hides the rarities, wind fakes nibbles.
- **Reading, not mashing**: cast power + angle, false nibbles vs the deep
  true-bite dip, surge / rest / thrash tells, drag setting (↑/↓), line
  tension with a red snap zone, slack-hook escapes, fish stamina.
- **Counted everywhere**: catch goal x/12, coins, clock + phase + weather,
  journal x/24 with best weights, order progress, catch log with per-fish
  prices and the day's total worth, rod rack and bait shelf prices.
- Canvas-painted sky/water per phase, species-distinct fish art, splash
  particles, WebAudio synth sounds (V to mute). No network, no external
  assets, static files only. Progress saves in the browser.

## Controls

| Input | Action |
|---|---|
| Hold + release SPACE (or mouse) | Charge and throw the cast |
| ← / → or mouse move | Aim the cast |
| SPACE / click on the deep dip + ! | Strike the true bite |
| Hold SPACE / mouse | Reel (release when the fish SURGES) |
| ↑ / ↓ | Drag: tight reels faster, loose forgives surges |
| B / G | Cycle bait / rod |
| T | Travel map (6 waters; 1–6 quick travel) |
| L | Catch log & shop (Enter sells all) |
| J | Species journal (24) + market orders |
| H | Help |
| V | Sound on/off |
| Esc | Back to the pier |

## Layout

```
game/index.html            page shell, one 1280x720 canvas
game/style.css             centring + dusk backdrop
game/src/main.js           state, cast→bite→fight→catch loop, input, HUD
game/src/waters-and-species.js  6 waters, 24 species, phases
game/src/tackle-and-orders.js   5 rods, 6 baits, 8 villager orders
game/src/cast-and-bite.js  cast distance/zones, bite tables, nibble plans
game/src/reel-fight.js     surge/rest/thrash fight, tension, drag, snap/slack
game/src/water-render.js   sky/water/pier/Mira painting, splashes, bobber
game/src/fish-art.js       species-distinct canvas fish
game/src/log-and-shop.js   catch log, rod rack, bait shelf, orders column
game/src/journal-and-map.js species journal + travel map
game/src/ui-kit.js         panels, labels, meter bars, buttons, chips
game/src/sound.js          WebAudio synth (no audio files)
screenshots/               1-fight (cover), 2-catch, 3-shop, 4-journal
main.ts / vendor/          make.fun hand-in (kit starter, unchanged)
```

Screenshots are real renders of deterministic staged states
(`?shot=fight|catch|shop|journal&seed=20261213`, see `shots.json`).
Serve locally with `node serve.ts`, then open the printed address.
