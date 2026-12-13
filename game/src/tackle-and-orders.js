// tackle-and-orders.js — gear that changes the cast and the fight:
// 5 rods, 6 baits, and the 8 named orders pinned to the market board.
// A rod sets how far Mira can cast and how much line tension it forgives;
// a bait pulls its favourite species toward the hook.

export const RODS = [
  { id: "bamboo", name: "Bamboo Pole", castM: 18, tensionCap: 55, price: 0,
    note: "Grandfather's pole. Honest, bendy, short." },
  { id: "fiberglass", name: "Fiberglass Bay Rod", castM: 26, tensionCap: 66, price: 120,
    note: "Reaches the mid-water where the snapper sit." },
  { id: "carbon", name: "Carbon Pier Rod", castM: 34, tensionCap: 76, price: 300,
    note: "Light in the hand, stubborn in a surge." },
  { id: "reef", name: "Reef Jigging Rod", castM: 42, tensionCap: 86, price: 650,
    note: "Built for trevally over the Karang Api drop-off." },
  { id: "master", name: "Senja Master Rod", castM: 52, tensionCap: 100, price: 1200,
    note: "One of nine ever wrapped. The trench fears it." },
];

export function rodById(id) {
  return RODS.find((rod) => rod.id === id) || RODS[0];
}

// Baits are bought in packs of 5 and spent one per cast. `pull` names the
// kind of fish the bait smells like to, printed in the shop so the choice
// is a reading decision, not a guess.
export const BAITS = [
  { id: "bread", name: "Bread Crust", packPrice: 10, pull: "small pier fish" },
  { id: "worm", name: "Earthworm", packPrice: 15, pull: "river & lake fish" },
  { id: "shrimp", name: "Shrimp Paste", packPrice: 25, pull: "snapper & catfish" },
  { id: "corn", name: "Golden Corn", packPrice: 20, pull: "carp, mullet & koi" },
  { id: "minnow", name: "Live Minnow", packPrice: 40, pull: "hunters: tuna, trevally" },
  { id: "glow", name: "Glow Squid", packPrice: 55, pull: "night & deep fish" },
];

export function baitById(id) {
  return BAITS.find((bait) => bait.id === id) || BAITS[0];
}

// The 8 orders on the market board. Each names a villager, an exact fish
// and count, and a coin reward paid the moment the last fish is landed.
export const ORDERS = [
  { id: "ratna-sardines", villager: "Ibu Ratna, warung keeper",
    speciesId: "copper-sardine", count: 3, reward: 90,
    ask: "Sambal sardines for the dawn crowd, Mira!" },
  { id: "bimo-mullet", villager: "Pak Bimo, ferry captain",
    speciesId: "pier-mullet", count: 2, reward: 110,
    ask: "Mullet for the crew's lunch pails." },
  { id: "sari-snapper", villager: "Sari, bride-to-be",
    speciesId: "mangrove-snapper", count: 2, reward: 260,
    ask: "Red snapper for the wedding table, please." },
  { id: "darto-carp", villager: "Pak Darto, lake warden",
    speciesId: "mirror-carp", count: 1, reward: 220,
    ask: "One fat Mirror Carp for the warden's pond count." },
  { id: "laras-glassfish", villager: "Laras, lamp maker",
    speciesId: "lantern-glassfish", count: 2, reward: 300,
    ask: "Glassfish scales shine in my festival lamps." },
  { id: "joko-trevally", villager: "Joko, reef diver",
    speciesId: "glassfin-trevally", count: 1, reward: 420,
    ask: "A Glassfin over 4 kilos and I'll owe you forever." },
  { id: "mbah-trout", villager: "Mbah Wiryo, tea house",
    speciesId: "fog-river-trout", count: 2, reward: 380,
    ask: "Trout for the mountain guests, if the fog allows." },
  { id: "nia-tuna", villager: "Nia, night-market chef",
    speciesId: "starlight-tuna", count: 1, reward: 650,
    ask: "Starlight Tuna. Name your price — that is my price." },
];

export function orderById(id) {
  return ORDERS.find((order) => order.id === id) || ORDERS[0];
}
