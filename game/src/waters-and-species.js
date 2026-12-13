// waters-and-species.js — the counted world of Pelabuhan Senja:
// 6 named waters and the 24 species that live in them (4 per water).
// Every species carries its rarity tier, weight range, price per kilo,
// favourite bait, active hours and the silhouette the fish artist draws.

export const PHASES = ["dawn", "noon", "dusk", "night"];

export const PHASE_LABEL = {
  dawn: "Dawn",
  noon: "Noon",
  dusk: "Dusk",
  night: "Night",
};

// phaseOfHour: which of the 4 day phases a clock hour falls in.
// Bite tables, sky colours and species activity all key off this.
export function phaseOfHour(hour) {
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 16) return "noon";
  if (hour >= 16 && hour < 19.5) return "dusk";
  return "night";
}

// The 6 waters Mira can fish. depth/current/best hours are printed on the
// travel map; unlock is the coin price of a boatman's permit (0 = open).
export const WATERS = [
  {
    id: "dermaga",
    name: "Dermaga Senja",
    gloss: "Sunset Pier",
    depthM: 6,
    current: "gentle ebb",
    bestPhase: "dusk",
    unlockCoins: 0,
    note: "Home pier. Sardines run thick when the lamps come on.",
    skyTint: "#f2a65a",
    waterTint: "#1d5f6e",
  },
  {
    id: "bakau",
    name: "Muara Bakau",
    gloss: "Mangrove Mouth",
    depthM: 4,
    current: "slow muddy push",
    bestPhase: "dawn",
    unlockCoins: 0,
    note: "Roots and shade. Catfish stir before the sun clears the trees.",
    skyTint: "#e8c98a",
    waterTint: "#2c5f4a",
  },
  {
    id: "cermin",
    name: "Danau Cermin",
    gloss: "Mirror Lake",
    depthM: 11,
    current: "still as glass",
    bestPhase: "noon",
    unlockCoins: 150,
    note: "A crater lake so flat the koi seem to fly through clouds.",
    skyTint: "#9fd4e8",
    waterTint: "#1f6f8b",
  },
  {
    id: "karang",
    name: "Karang Api",
    gloss: "Ember Reef",
    depthM: 18,
    current: "hard reef race",
    bestPhase: "dusk",
    unlockCoins: 320,
    note: "Red coral, red fish. Trevally hunt the drop-off at last light.",
    skyTint: "#f08a4b",
    waterTint: "#14586e",
  },
  {
    id: "kabut",
    name: "Sungai Kabut",
    gloss: "Fog River",
    depthM: 3,
    current: "cold quick riffles",
    bestPhase: "dawn",
    unlockCoins: 520,
    note: "Mountain water. Trout rise where the mist sits thickest.",
    skyTint: "#b9cdd6",
    waterTint: "#2a6b74",
  },
  {
    id: "palung",
    name: "Palung Bintang",
    gloss: "Star Trench",
    depthM: 64,
    current: "deep black drift",
    bestPhase: "night",
    unlockCoins: 850,
    note: "Past the harbour lights the water drops away and glows back.",
    skyTint: "#2b3a6e",
    waterTint: "#0d2c4a",
  },
];

export function waterById(id) {
  return WATERS.find((water) => water.id === id) || WATERS[0];
}

// The 24 species. kg = [lightest, heaviest] a landed fish can weigh;
// pricePerKg in coins; bait = the bait id it pulls hardest toward;
// zone = how far out it feeds (near/mid/far cast); shape fields drive
// fish-art.js so every species reads as itself at thumbnail size.
export const SPECIES = [
  // --- Dermaga Senja (Sunset Pier) ---
  { id: "copper-sardine", name: "Copper Sardine", water: "dermaga", rarity: 1,
    kg: [0.08, 0.35], pricePerKg: 60, bait: "bread", phases: ["dawn", "dusk"],
    zone: "near", body: "#c97b4a", belly: "#f4d9b0", fin: "#8a4b26",
    pattern: "plain", tail: "fork", deep: 0.32, long: 1.0 },
  { id: "pier-mullet", name: "Pier Mullet", water: "dermaga", rarity: 1,
    kg: [0.4, 1.6], pricePerKg: 55, bait: "corn", phases: ["noon", "dusk"],
    zone: "near", body: "#7d8b99", belly: "#e8edf0", fin: "#4c5a66",
    pattern: "stripes", tail: "fork", deep: 0.38, long: 1.05 },
  { id: "lantern-glassfish", name: "Lantern Glassfish", water: "dermaga", rarity: 3,
    kg: [0.15, 0.6], pricePerKg: 240, bait: "glow", phases: ["dusk", "night"],
    zone: "mid", body: "#a8d8e8", belly: "#eaf7fb", fin: "#5f9db8",
    pattern: "speckle", tail: "fan", deep: 0.52, long: 0.8 },
  { id: "dusk-mackerel", name: "Dusk Mackerel", water: "dermaga", rarity: 2,
    kg: [0.6, 2.4], pricePerKg: 95, bait: "minnow", phases: ["dawn", "dusk"],
    zone: "far", body: "#2e6f8e", belly: "#dfe9ec", fin: "#17475e",
    pattern: "bands", tail: "fork", deep: 0.34, long: 1.25 },

  // --- Muara Bakau (Mangrove Mouth) ---
  { id: "bakau-catfish", name: "Bakau Catfish", water: "bakau", rarity: 2,
    kg: [0.8, 4.2], pricePerKg: 80, bait: "shrimp", phases: ["dawn", "night"],
    zone: "near", body: "#5c5648", belly: "#cbbfa4", fin: "#3a362c",
    pattern: "speckle", tail: "round", deep: 0.4, long: 1.2, whiskers: true },
  { id: "mangrove-snapper", name: "Mangrove Snapper", water: "bakau", rarity: 2,
    kg: [0.7, 3.1], pricePerKg: 120, bait: "shrimp", phases: ["dusk", "night"],
    zone: "mid", body: "#b8563c", belly: "#f0c9a8", fin: "#7c3320",
    pattern: "plain", tail: "fan", deep: 0.48, long: 1.0 },
  { id: "silver-moony", name: "Silver Moony", water: "bakau", rarity: 1,
    kg: [0.2, 0.9], pricePerKg: 70, bait: "bread", phases: ["noon", "dusk"],
    zone: "near", body: "#c9d4da", belly: "#f6f9fa", fin: "#8fa5b0",
    pattern: "diamond", tail: "fan", deep: 0.78, long: 0.72 },
  { id: "spotted-archer", name: "Spotted Archerfish", water: "bakau", rarity: 3,
    kg: [0.3, 1.1], pricePerKg: 210, bait: "worm", phases: ["dawn", "noon"],
    zone: "mid", body: "#d8c98f", belly: "#f7efce", fin: "#9a8a52",
    pattern: "spots", tail: "fan", deep: 0.55, long: 0.85 },

  // --- Danau Cermin (Mirror Lake) ---
  { id: "mirror-carp", name: "Mirror Carp", water: "cermin", rarity: 2,
    kg: [1.2, 6.5], pricePerKg: 75, bait: "corn", phases: ["dawn", "noon"],
    zone: "mid", body: "#a8793c", belly: "#ecd9ae", fin: "#6e4f22",
    pattern: "diamond", tail: "round", deep: 0.5, long: 1.1, whiskers: true },
  { id: "jade-tilapia", name: "Jade Tilapia", water: "cermin", rarity: 1,
    kg: [0.4, 1.8], pricePerKg: 65, bait: "bread", phases: ["noon", "dusk"],
    zone: "near", body: "#4f9a72", belly: "#d9efdc", fin: "#2c6b4a",
    pattern: "bands", tail: "fan", deep: 0.6, long: 0.9 },
  { id: "moonlight-eel", name: "Moonlight Eel", water: "cermin", rarity: 4,
    kg: [0.9, 3.8], pricePerKg: 320, bait: "worm", phases: ["night"],
    zone: "far", body: "#7f8fd0", belly: "#dfe4fb", fin: "#4a589c",
    pattern: "plain", tail: "point", deep: 0.22, long: 1.9 },
  { id: "golden-koi", name: "Golden Koi of Cermin", water: "cermin", rarity: 5,
    kg: [2.0, 7.5], pricePerKg: 520, bait: "corn", phases: ["dawn", "noon"],
    zone: "far", body: "#e8a91c", belly: "#fbeec4", fin: "#b87a0e",
    pattern: "spots", tail: "fan", deep: 0.46, long: 1.15, whiskers: true },

  // --- Karang Api (Ember Reef) ---
  { id: "ember-grouper", name: "Ember Grouper", water: "karang", rarity: 3,
    kg: [1.5, 8.0], pricePerKg: 190, bait: "minnow", phases: ["dusk", "night"],
    zone: "mid", body: "#c2502e", belly: "#f3c49b", fin: "#7e2f16",
    pattern: "spots", tail: "round", deep: 0.52, long: 1.05 },
  { id: "flame-parrotfish", name: "Flame Parrotfish", water: "karang", rarity: 3,
    kg: [0.8, 3.4], pricePerKg: 230, bait: "shrimp", phases: ["noon", "dusk"],
    zone: "near", body: "#e05a7a", belly: "#ffd9c9", fin: "#2e8e8a",
    pattern: "bands", tail: "fan", deep: 0.5, long: 1.0 },
  { id: "glassfin-trevally", name: "Glassfin Trevally", water: "karang", rarity: 4,
    kg: [2.2, 9.6], pricePerKg: 280, bait: "minnow", phases: ["dawn", "dusk"],
    zone: "far", body: "#3d7ea6", belly: "#e6f2f5", fin: "#f2c14e",
    pattern: "plain", tail: "fork", deep: 0.44, long: 1.2 },
  { id: "reef-barracuda", name: "Reef Barracuda", water: "karang", rarity: 4,
    kg: [1.8, 7.2], pricePerKg: 260, bait: "minnow", phases: ["noon", "dusk"],
    zone: "far", body: "#5b7a86", belly: "#dde7ea", fin: "#33474f",
    pattern: "bands", tail: "fork", deep: 0.26, long: 1.7 },

  // --- Sungai Kabut (Fog River) ---
  { id: "fog-river-trout", name: "Fog River Trout", water: "kabut", rarity: 3,
    kg: [0.5, 2.6], pricePerKg: 240, bait: "worm", phases: ["dawn", "dusk"],
    zone: "mid", body: "#6b8e6f", belly: "#f2e3c2", fin: "#c96f4a",
    pattern: "spots", tail: "fan", deep: 0.36, long: 1.15 },
  { id: "stone-loach", name: "Stone Loach", water: "kabut", rarity: 1,
    kg: [0.1, 0.5], pricePerKg: 90, bait: "worm", phases: ["noon", "dusk"],
    zone: "near", body: "#8a7a5c", belly: "#e6dcc2", fin: "#5c4f38",
    pattern: "bands", tail: "round", deep: 0.3, long: 1.3, whiskers: true },
  { id: "blue-mahseer", name: "Blue Mahseer", water: "kabut", rarity: 4,
    kg: [2.5, 11.0], pricePerKg: 300, bait: "corn", phases: ["dawn", "noon"],
    zone: "far", body: "#2f5f9e", belly: "#d7e6f5", fin: "#d88a3c",
    pattern: "diamond", tail: "fork", deep: 0.42, long: 1.25 },
  { id: "ghost-knifefish", name: "Ghost Knifefish", water: "kabut", rarity: 5,
    kg: [0.6, 2.2], pricePerKg: 480, bait: "glow", phases: ["night"],
    zone: "mid", body: "#cfd8e6", belly: "#ffffff", fin: "#93a7c4",
    pattern: "plain", tail: "point", deep: 0.34, long: 1.8 },

  // --- Palung Bintang (Star Trench) ---
  { id: "starlight-tuna", name: "Starlight Tuna", water: "palung", rarity: 4,
    kg: [4.0, 18.0], pricePerKg: 240, bait: "minnow", phases: ["night", "dawn"],
    zone: "far", body: "#274b7a", belly: "#e8eef4", fin: "#f2c14e",
    pattern: "plain", tail: "fork", deep: 0.4, long: 1.3 },
  { id: "abyss-lanternfish", name: "Abyss Lanternfish", water: "palung", rarity: 3,
    kg: [0.3, 1.4], pricePerKg: 350, bait: "glow", phases: ["night"],
    zone: "mid", body: "#3a3f6e", belly: "#8fd8e8", fin: "#23264a",
    pattern: "speckle", tail: "fan", deep: 0.58, long: 0.85 },
  { id: "comet-marlin", name: "Comet Marlin", water: "palung", rarity: 5,
    kg: [8.0, 32.0], pricePerKg: 380, bait: "minnow", phases: ["night", "dusk"],
    zone: "far", body: "#3c5a9e", belly: "#eef3fa", fin: "#1d3260",
    pattern: "bands", tail: "fork", deep: 0.32, long: 1.6, bill: true },
  { id: "senja-leviathan", name: "Senja Leviathan", water: "palung", rarity: 5,
    kg: [15.0, 48.0], pricePerKg: 600, bait: "glow", phases: ["night"],
    zone: "far", body: "#6e3a7a", belly: "#f0d9f5", fin: "#3f1f4a",
    pattern: "speckle", tail: "fan", deep: 0.5, long: 1.45 },
];

export function speciesById(id) {
  return SPECIES.find((species) => species.id === id) || SPECIES[0];
}

export function speciesInWater(waterId) {
  return SPECIES.filter((species) => species.water === waterId);
}

// rarityStars: 1..5 star string printed on catch cards and the journal.
export function rarityStars(rarity) {
  return "★".repeat(rarity) + "☆".repeat(5 - rarity);
}

// priceForCatch: whole coins a fish of this species and weight sells for.
export function priceForCatch(species, kg) {
  return Math.max(3, Math.round(species.pricePerKg * kg));
}
