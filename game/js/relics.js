// Passive relics: small permanent rules that bend a run. The combat engine
// checks these flags by id, so each relic is one clear effect.

export const RELICS = {
  seed_pouch: {
    name: "Seed Pouch", icon: "🫘",
    text: "Start each combat with 2 Spores planted.",
  },
  dew_charm: {
    name: "Dew Charm", icon: "🔔",
    text: "Heal 3 HP after each combat you win.",
  },
  thorn_crown: {
    name: "Thorn Crown", icon: "🌵",
    text: "Attackers take 3 damage when they hit you.",
  },
  sun_lens: {
    name: "Sun Lens", icon: "🔆",
    text: "Start each combat with 1 Strength.",
  },
  deep_pockets: {
    name: "Deep Pockets", icon: "🎒",
    text: "Draw 1 extra card on the first turn of each combat.",
  },
  amber_heart: {
    name: "Amber Heart", icon: "🧡",
    text: "Gain 8 Max HP now and heal 8.",
  },
  bloom_bell: {
    name: "Bloom Bell", icon: "🌼",
    text: "Blooms also heal you for 2 HP.",
  },
};

export function draftRelic(rng, owned) {
  const pool = Object.keys(RELICS).filter((id) => !owned.includes(id));
  if (pool.length === 0) return null;
  return pool[Math.floor(rng() * pool.length)];
}
