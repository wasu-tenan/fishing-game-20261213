// cast-and-bite.js — the reading half of fishing before the fight:
// how far a cast lands, which species the water offers for a given
// spot / hour / weather / bait / distance zone, and the bite plan of
// false nibbles versus the one true bite Mira must strike on.

import { speciesInWater } from "./waters-and-species.js";

// makeRng: small deterministic generator so staged screenshots and
// seeded runs repeat exactly.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// castDistanceM: power 0..1 against the rod's reach, with the aim
// angle trading distance for a softer landing near the pier.
export function castDistanceM(power, rod, aimAngle) {
  const angleFactor = 0.72 + 0.28 * Math.cos(aimAngle + 0.72);
  return Math.max(3, power * rod.castM * angleFactor);
}

// zoneForDistance: near / mid / far feeding bands. Gear matters here:
// a bamboo pole simply cannot reach the far band where hunters feed.
export function zoneForDistance(distanceM) {
  if (distanceM < 13) return "near";
  if (distanceM < 26) return "mid";
  return "far";
}

const WEATHER_BITE = {
  clear: { waitFactor: 1.0, rareFactor: 1.0, falseTells: 1 },
  rain: { waitFactor: 0.72, rareFactor: 1.5, falseTells: 1 },
  fog: { waitFactor: 1.12, rareFactor: 1.9, falseTells: 0 },
  wind: { waitFactor: 1.05, rareFactor: 0.85, falseTells: 2 },
};

export function weatherBite(weather) {
  return WEATHER_BITE[weather] || WEATHER_BITE.clear;
}

// speciesWeight: how strongly the water wants to offer this species
// right now. Active hours, favourite bait, feeding zone, the water's
// best phase and the weather all move the number; rarity pushes back.
export function speciesWeight(species, context) {
  let weight = Math.pow(0.42, species.rarity - 1); // commons dominate
  if (species.phases.includes(context.phase)) weight *= 3.2;
  else weight *= 0.22; // asleep, but never quite impossible
  if (species.bait === context.baitId) weight *= 3.4;
  if (species.zone === context.zone) weight *= 2.6;
  else if (context.zone === "far" && species.zone === "mid") weight *= 0.7;
  else weight *= 0.3;
  if (context.phase === context.waterBestPhase) weight *= 1.35;
  if (species.rarity >= 4) weight *= weatherBite(context.weather).rareFactor;
  return weight;
}

// pickSpeciesForCast draws one species from the water's table.
export function pickSpeciesForCast(context, rng) {
  const table = speciesInWater(context.waterId).map((species) => ({
    species,
    weight: speciesWeight(species, context),
  }));
  const total = table.reduce((sum, row) => sum + row.weight, 0);
  let roll = rng() * total;
  for (const row of table) {
    roll -= row.weight;
    if (roll <= 0) return row.species;
  }
  return table[table.length - 1].species;
}

// rollWeightKg: skewed toward the light end; a heavy fish is an event.
// Rain and a favourite bait nudge the whole distribution upward.
export function rollWeightKg(species, context, rng) {
  const [light, heavy] = species.kg;
  let skew = Math.pow(rng(), 1.7);
  if (species.bait === context.baitId) skew = Math.min(1, skew * 1.18 + 0.04);
  if (context.weather === "rain") skew = Math.min(1, skew * 1.1 + 0.02);
  return light + (heavy - light) * skew;
}

// lengthCmFor: a believable length from weight, for the catch card.
export function lengthCmFor(species, kg) {
  const base = 14 + Math.cbrt(kg) * 26;
  return Math.round(base * (0.8 + species.long * 0.28));
}

// bitePlan: seconds until the true bite, the false nibble tells before
// it (small dips Mira must NOT strike on), and how long the true-bite
// strike window stays open. Rarer fish bite later and faster.
export function bitePlan(species, context, rng) {
  const weather = weatherBite(context.weather);
  const favourite = species.bait === context.baitId;
  const wait = (2.6 + rng() * 4.4 + species.rarity * 0.55)
    * weather.waitFactor * (favourite ? 0.78 : 1.12);
  const nibbleCount = Math.max(0,
    Math.round(rng() * 2) + weather.falseTells - (favourite ? 1 : 0));
  const nibbles = [];
  for (let i = 0; i < nibbleCount; i++) {
    nibbles.push(wait * (0.25 + 0.6 * ((i + rng() * 0.7) / Math.max(1, nibbleCount))));
  }
  nibbles.sort((a, b) => a - b);
  const windowSec = Math.max(0.55, 1.25 - species.rarity * 0.13
    - (context.weather === "fog" ? 0.12 : 0));
  return { waitSec: wait, nibbles, windowSec };
}
