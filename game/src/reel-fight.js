// reel-fight.js — the catch that needs reading, not mashing.
// The fish cycles through tells: SURGE (it runs, tension climbs —
// ease off), REST (it sulks, reel hard), THRASH (close to the pier,
// violent spikes — feather the reel). Drag trades gain against
// tension; the rod's tension cap is where the line starts to sing,
// and past it the snap risk fills. Too slack for too long and the
// hook simply falls out.

export const FIGHT_TELLS = {
  surge: "SURGE — ease off! Release SPACE",
  rest: "RESTING — reel! Hold SPACE",
  thrash: "THRASHING at the pier — feather it!",
  tired: "TIRED — bring it home!",
};

// createFight: a hooked fish at the cast distance. Heavier, rarer
// fish pull harder and last longer.
export function createFight(species, kg, distanceM, rng) {
  // Pull saturates past ~14 kg: giants are beaten with drag reading
  // and stamina, not by an impossible tension wall.
  const pull = 16 + Math.min(kg, 14) * 4.2 + species.rarity * 5;
  return {
    species,
    kg,
    distanceM,
    startDistanceM: distanceM,
    pull,
    stamina: 55 + kg * 6 + species.rarity * 7,
    maxStamina: 55 + kg * 6 + species.rarity * 7,
    tension: 34,
    state: "rest",
    stateTime: 0,
    stateDur: 1.1 + rng() * 0.8,
    snapRisk: 0,
    slackRisk: 0,
    leap: 0,
    rng,
  };
}

function nextFightState(fight) {
  const staminaFrac = fight.stamina / fight.maxStamina;
  const roll = fight.rng();
  if (fight.distanceM < 6.5 && roll < 0.42) return "thrash";
  if (staminaFrac < 0.28) return roll < 0.72 ? "tired" : "surge";
  if (fight.state === "surge") return roll < 0.78 ? "rest" : "surge";
  return roll < 0.52 + staminaFrac * 0.3 ? "surge" : "rest";
}

function stateDuration(fight, state) {
  const rng = fight.rng;
  if (state === "surge") return 1.3 + rng() * 1.5;
  if (state === "thrash") return 0.9 + rng() * 0.9;
  if (state === "tired") return 2.2 + rng() * 1.6;
  return 1.4 + rng() * 1.7; // rest
}

// stepFight advances one tick. input: { reeling, drag } with drag
// 1 (loose, safe, slow) .. 5 (tight, fast, dangerous). Returns an
// event string when something the player must hear about happens.
export function stepFight(fight, input, rod, dt) {
  fight.stateTime += dt;
  let event = null;
  if (fight.stateTime >= fight.stateDur) {
    fight.state = nextFightState(fight);
    fight.stateTime = 0;
    fight.stateDur = stateDuration(fight, fight.state);
    event = fight.state + "-start";
  }

  const dragFactor = 0.62 + input.drag * 0.17; // 0.79 .. 1.47
  const statePull = {
    surge: 1.38, thrash: 1.7, rest: 0.55, tired: 0.34,
  }[fight.state];
  const thrashSpike = fight.state === "thrash"
    ? Math.abs(Math.sin(fight.stateTime * 13)) * 19 : 0;

  // Tension chases a target set by the fish, the drag and the reel.
  const target = fight.pull * statePull * dragFactor
    * (input.reeling ? 1.22 : 0.66) + thrashSpike;
  const chase = target > fight.tension ? 54 : 48; // rises a little faster than it falls
  fight.tension += Math.max(-chase * dt,
    Math.min(chase * dt, target - fight.tension));
  fight.tension = Math.max(2, Math.min(135, fight.tension));

  // Distance: reeling gains line, a surging fish takes it back.
  const reelRate = (1.05 + input.drag * 0.42)
    * (fight.state === "tired" ? 1.35 : 1);
  if (input.reeling) {
    const gain = fight.state === "surge"
      ? reelRate * 0.16 - fight.pull * 0.012
      : fight.state === "thrash" ? reelRate * 0.4 : reelRate;
    fight.distanceM -= gain * dt;
    if (fight.state === "rest" || fight.state === "tired") {
      fight.stamina -= (5.5 + input.drag) * dt;
    }
  } else if (fight.state === "surge") {
    fight.distanceM += (fight.pull * 0.045) * (1.5 - input.drag * 0.16) * dt;
    fight.stamina -= 3.4 * dt; // a run it is allowed to make tires it
  } else if (fight.state === "thrash") {
    fight.distanceM += 0.55 * dt;
    fight.stamina -= 4.2 * dt;
  }
  fight.distanceM = Math.min(fight.startDistanceM + 9, fight.distanceM);
  fight.stamina = Math.max(0, fight.stamina);

  // The leap: surging and thrashing fish break the surface.
  const leapTarget = fight.state === "surge" || fight.state === "thrash" ? 1 : 0;
  fight.leap += (leapTarget - fight.leap) * Math.min(1, dt * 3.2);

  // Two ways to lose the fish, both readable on the gauges.
  if (fight.tension > rod.tensionCap) {
    fight.snapRisk += dt * (0.36 + (fight.tension - rod.tensionCap) / 34);
  } else {
    fight.snapRisk = Math.max(0, fight.snapRisk - dt * 0.8);
  }
  if (fight.tension < 11 && fight.state !== "tired") {
    fight.slackRisk += dt * 0.42;
  } else {
    fight.slackRisk = Math.max(0, fight.slackRisk - dt * 0.7);
  }

  if (fight.distanceM <= 1.15) return "caught";
  if (fight.snapRisk >= 1) return "snapped";
  if (fight.slackRisk >= 1) return "escaped";
  // A fish allowed to run the full spool reaches the snags and is gone.
  if (fight.distanceM >= fight.startDistanceM + 8.9) return "escaped";
  return event;
}

// tensionZone names where the needle sits for colour and copy:
// slack / safe / singing (past 82% of the rod cap) / snapping.
export function tensionZone(tension, rod) {
  if (tension < 11) return "slack";
  if (tension > rod.tensionCap) return "snapping";
  if (tension > rod.tensionCap * 0.82) return "singing";
  return "safe";
}
