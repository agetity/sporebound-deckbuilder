// Card catalogue for Sporebound: every card the keeper can draft, with the
// numbers the combat engine reads. Types drive card colour in the renderer:
// attack (coral), skill (teal), power (violet). "Spores" are the game's own
// resource: cards plant them, and every third spore blooms (see combat-engine).

export const CARDS = {
  // --- starter deck ---
  thorn_jab: {
    name: "Thorn Jab", cost: 1, type: "attack", rarity: "starter", icon: "🌵",
    damage: 6, text: "Deal 6 damage.",
  },
  bark_guard: {
    name: "Bark Guard", cost: 1, type: "skill", rarity: "starter", icon: "🪵",
    block: 5, text: "Gain 5 Block.",
  },
  spore_toss: {
    name: "Spore Toss", cost: 0, type: "attack", rarity: "starter", icon: "🍄",
    damage: 3, spores: 1, text: "Deal 3 damage. Plant 1 Spore.",
  },
  // --- common rewards ---
  cap_slam: {
    name: "Cap Slam", cost: 2, type: "attack", rarity: "common", icon: "🍄‍🟫",
    damage: 13, text: "Deal 13 damage.",
  },
  twin_thorns: {
    name: "Twin Thorns", cost: 1, type: "attack", rarity: "common", icon: "🌿",
    damage: 4, hits: 2, text: "Deal 4 damage twice.",
  },
  moss_wrap: {
    name: "Moss Wrap", cost: 1, type: "skill", rarity: "common", icon: "🧣",
    block: 8, text: "Gain 8 Block.",
  },
  dew_sip: {
    name: "Dew Sip", cost: 0, type: "skill", rarity: "common", icon: "💧",
    draw: 2, exhaust: true, text: "Draw 2 cards. Exhaust.",
  },
  rot_touch: {
    name: "Rot Touch", cost: 1, type: "skill", rarity: "common", icon: "🦠",
    poison: 4, text: "Apply 4 Poison.",
  },
  soft_soil: {
    name: "Soft Soil", cost: 1, type: "skill", rarity: "common", icon: "🪱",
    block: 4, spores: 2, text: "Gain 4 Block. Plant 2 Spores.",
  },
  gill_fan: {
    name: "Gill Fan", cost: 1, type: "attack", rarity: "common", icon: "🪭",
    damage: 5, allEnemies: true, text: "Deal 5 damage to ALL enemies.",
  },
  // --- uncommon rewards ---
  mycelium_web: {
    name: "Mycelium Web", cost: 1, type: "skill", rarity: "uncommon", icon: "🕸️",
    weak: 2, vulnerable: 1, text: "Apply 2 Weak and 1 Vulnerable.",
  },
  compost: {
    name: "Compost", cost: 0, type: "skill", rarity: "uncommon", icon: "♻️",
    energy: 1, draw: 1, exhaust: true, text: "Gain 1 Energy. Draw 1 card. Exhaust.",
  },
  venom_cap: {
    name: "Venom Cap", cost: 1, type: "attack", rarity: "uncommon", icon: "☠️",
    damage: 7, poison: 3, text: "Deal 7 damage. Apply 3 Poison.",
  },
  ironbark: {
    name: "Ironbark", cost: 2, type: "skill", rarity: "uncommon", icon: "🛡️",
    block: 14, text: "Gain 14 Block.",
  },
  spore_burst: {
    name: "Spore Burst", cost: 1, type: "attack", rarity: "uncommon", icon: "💥",
    damagePerSpore: 4, text: "Deal 4 damage per Spore planted this combat.",
  },
  quiet_growth: {
    name: "Quiet Growth", cost: 1, type: "power", rarity: "uncommon", icon: "🌱",
    strength: 2, text: "Gain 2 Strength. (Attacks deal +2.)",
  },
  // --- rare rewards ---
  elder_cap: {
    name: "Elder Cap", cost: 2, type: "power", rarity: "rare", icon: "👑",
    strength: 3, block: 6, text: "Gain 3 Strength and 6 Block.",
  },
  hollow_rain: {
    name: "Hollow Rain", cost: 2, type: "attack", rarity: "rare", icon: "🌧️",
    damage: 9, allEnemies: true, poison: 2,
    text: "Deal 9 damage to ALL enemies. Apply 2 Poison to all.",
  },
  second_spring: {
    name: "Second Spring", cost: 1, type: "skill", rarity: "rare", icon: "🌸",
    heal: 6, draw: 1, exhaust: true, text: "Heal 6 HP. Draw 1 card. Exhaust.",
  },
  rootquake: {
    name: "Rootquake", cost: 3, type: "attack", rarity: "rare", icon: "🌋",
    damage: 24, text: "Deal 24 damage.",
  },
};

export const STARTER_DECK = [
  "thorn_jab", "thorn_jab", "thorn_jab", "thorn_jab",
  "bark_guard", "bark_guard", "bark_guard", "bark_guard",
  "spore_toss", "spore_toss",
];

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => CARDS[id].rarity !== "starter",
);

// Draft three distinct reward cards, weighted so rares stay rare.
export function draftRewardCards(rng, count = 3) {
  const weighted = [];
  for (const id of REWARD_POOL) {
    const w = CARDS[id].rarity === "rare" ? 1 : CARDS[id].rarity === "uncommon" ? 3 : 5;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const picked = [];
  while (picked.length < count && weighted.length > 0) {
    const id = weighted[Math.floor(rng() * weighted.length)];
    if (!picked.includes(id)) picked.push(id);
  }
  return picked;
}

// Upgraded cards keep their id with a "+" suffix; numbers grow by half, rounded up.
export function cardDef(id) {
  if (!id.endsWith("+")) return { id, ...CARDS[id], upgraded: false };
  const base = CARDS[id.slice(0, -1)];
  const up = { ...base, id, upgraded: true, name: base.name + "+" };
  for (const key of ["damage", "block", "poison", "heal", "strength"]) {
    if (up[key]) up[key] = Math.ceil(up[key] * 1.5);
  }
  up.text = describeCard(up);
  return up;
}

export function describeCard(def) {
  const parts = [];
  if (def.damagePerSpore) parts.push(`Deal ${def.damagePerSpore} damage per Spore planted.`);
  if (def.damage) {
    const times = def.hits ? ` ${def.hits} times` : "";
    const scope = def.allEnemies ? " to ALL enemies" : "";
    parts.push(`Deal ${def.damage} damage${times}${scope}.`);
  }
  if (def.block) parts.push(`Gain ${def.block} Block.`);
  if (def.poison) parts.push(`Apply ${def.poison} Poison.`);
  if (def.weak) parts.push(`Apply ${def.weak} Weak.`);
  if (def.vulnerable) parts.push(`Apply ${def.vulnerable} Vulnerable.`);
  if (def.strength) parts.push(`Gain ${def.strength} Strength.`);
  if (def.heal) parts.push(`Heal ${def.heal} HP.`);
  if (def.energy) parts.push(`Gain ${def.energy} Energy.`);
  if (def.draw) parts.push(`Draw ${def.draw} card${def.draw > 1 ? "s" : ""}.`);
  if (def.spores) parts.push(`Plant ${def.spores} Spore${def.spores > 1 ? "s" : ""}.`);
  if (def.exhaust) parts.push("Exhaust.");
  return parts.join(" ");
}
