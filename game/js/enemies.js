// The Hollow Garden's inhabitants: stats, move cycles and the big original
// SVG portraits the renderer draws. Intents come straight from `moves`, so
// what the player sees above an enemy is exactly what it will do.

export const ENEMIES = {
  moth: {
    name: "Dustwing Moth", hp: 22, art: "moth", tint: "#c9a7eb",
    moves: [
      { kind: "attack", value: 6 },
      { kind: "debuff", effect: "weak", value: 1, label: "Weak" },
      { kind: "attack", value: 8 },
    ],
  },
  snail: {
    name: "Glass Snail", hp: 34, art: "snail", tint: "#8fd8d2",
    moves: [
      { kind: "block", value: 8 },
      { kind: "attack", value: 7 },
      { kind: "attack", value: 10 },
    ],
  },
  toad: {
    name: "Pond Toad", hp: 30, art: "toad", tint: "#a8d97c",
    moves: [
      { kind: "attack", value: 5, hits: 2 },
      { kind: "buff", value: 2, label: "Strength" },
      { kind: "attack", value: 9 },
    ],
  },
  beetle: {
    name: "Brass Beetle", hp: 40, art: "beetle", tint: "#e8c476",
    moves: [
      { kind: "attack", value: 9 },
      { kind: "block", value: 12 },
      { kind: "attack", value: 12 },
    ],
  },
  wisp: {
    name: "Pond Wisp", hp: 18, art: "wisp", tint: "#9fd0ff",
    moves: [
      { kind: "attack", value: 7 },
      { kind: "attack", value: 7 },
      { kind: "debuff", effect: "vulnerable", value: 1, label: "Vulnerable" },
    ],
  },
  gardener: {
    name: "The Pale Gardener", hp: 118, art: "gardener", tint: "#f2e6c9", boss: true,
    moves: [
      { kind: "attack", value: 12 },
      { kind: "buff", value: 3, label: "Strength" },
      { kind: "attack", value: 8, hits: 2 },
      { kind: "block", value: 16 },
      { kind: "debuff", effect: "weak", value: 2, label: "Weak" },
      { kind: "attack", value: 18 },
    ],
  },
};

// Encounters by map tier: early floors stay gentle, elites hit harder.
export const ENCOUNTERS = {
  battle: [["moth"], ["snail"], ["toad"], ["wisp", "moth"], ["moth", "moth"]],
  battleLate: [["beetle"], ["toad", "wisp"], ["snail", "moth"], ["beetle", "wisp"]],
  elite: [["beetle", "moth"], ["toad", "toad"], ["snail", "beetle"]],
  boss: [["gardener"]],
};

export function pickEncounter(rng, kind, floor) {
  const table = kind === "boss" ? ENCOUNTERS.boss
    : kind === "elite" ? ENCOUNTERS.elite
    : floor >= 4 ? ENCOUNTERS.battleLate
    : ENCOUNTERS.battle;
  return table[Math.floor(rng() * table.length)];
}

// Original hand-drawn SVG portraits (simple shapes, no borrowed art).
export function enemyArt(art, tint) {
  const body = {
    moth: `
      <ellipse cx="38" cy="52" rx="34" ry="20" fill="${tint}" opacity=".85" transform="rotate(-24 38 52)"/>
      <ellipse cx="102" cy="52" rx="34" ry="20" fill="${tint}" opacity=".85" transform="rotate(24 102 52)"/>
      <ellipse cx="44" cy="86" rx="24" ry="14" fill="${tint}" opacity=".55" transform="rotate(18 44 86)"/>
      <ellipse cx="96" cy="86" rx="24" ry="14" fill="${tint}" opacity=".55" transform="rotate(-18 96 86)"/>
      <circle cx="40" cy="48" r="7" fill="#3a2b52"/><circle cx="100" cy="48" r="7" fill="#3a2b52"/>
      <ellipse cx="70" cy="72" rx="15" ry="30" fill="#5b4578"/>
      <circle cx="70" cy="40" r="14" fill="#6d5490"/>
      <circle cx="64" cy="38" r="3.4" fill="#ffe9a8"/><circle cx="76" cy="38" r="3.4" fill="#ffe9a8"/>
      <path d="M62 28 Q48 8 34 12 M78 28 Q92 8 106 12" stroke="#5b4578" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="34" cy="12" r="4" fill="#ffe9a8"/><circle cx="106" cy="12" r="4" fill="#ffe9a8"/>`,
    snail: `
      <path d="M18 108 Q30 84 66 82 L118 82 Q128 82 126 96 Q124 108 108 108 Z" fill="#5fa8a0"/>
      <circle cx="66" cy="62" r="42" fill="${tint}" opacity=".9"/>
      <circle cx="66" cy="62" r="30" fill="#bfe9e2"/><circle cx="66" cy="62" r="19" fill="${tint}"/>
      <circle cx="66" cy="62" r="9" fill="#e8f7f2"/>
      <path d="M104 84 Q112 56 106 40 M118 84 Q128 60 126 44" stroke="#5fa8a0" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="106" cy="38" r="6" fill="#2e5f58"/><circle cx="127" cy="42" r="6" fill="#2e5f58"/>
      <circle cx="104" cy="36" r="2" fill="#fff"/><circle cx="125" cy="40" r="2" fill="#fff"/>`,
    toad: `
      <ellipse cx="70" cy="84" rx="52" ry="34" fill="#6fa84e"/>
      <ellipse cx="70" cy="94" rx="34" ry="22" fill="#cfe6a8"/>
      <circle cx="42" cy="52" r="15" fill="#6fa84e"/><circle cx="98" cy="52" r="15" fill="#6fa84e"/>
      <circle cx="42" cy="50" r="9" fill="#fff7d6"/><circle cx="98" cy="50" r="9" fill="#fff7d6"/>
      <circle cx="42" cy="51" r="4.5" fill="#22331a"/><circle cx="98" cy="51" r="4.5" fill="#22331a"/>
      <path d="M42 88 Q70 104 98 88" stroke="#3c5c2a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="30" cy="74" r="5" fill="${tint}"/><circle cx="112" cy="70" r="6" fill="${tint}"/>
      <circle cx="70" cy="62" r="4" fill="${tint}"/><circle cx="52" cy="66" r="3" fill="${tint}"/>
      <path d="M22 112 Q14 100 26 96 M118 112 Q126 100 114 96" stroke="#6fa84e" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    beetle: `
      <ellipse cx="70" cy="76" rx="40" ry="42" fill="#8a6420"/>
      <path d="M70 36 L70 118" stroke="#5e430f" stroke-width="4"/>
      <path d="M34 62 Q70 50 106 62 M32 88 Q70 76 108 88" stroke="#5e430f" stroke-width="3" fill="none"/>
      <ellipse cx="50" cy="70" rx="13" ry="24" fill="${tint}" opacity=".8"/>
      <ellipse cx="90" cy="70" rx="13" ry="24" fill="${tint}" opacity=".8"/>
      <circle cx="70" cy="34" r="16" fill="#6e5116"/>
      <circle cx="63" cy="32" r="3.6" fill="#ffe9a8"/><circle cx="77" cy="32" r="3.6" fill="#ffe9a8"/>
      <path d="M56 22 Q40 4 24 10 M84 22 Q100 4 116 10" stroke="#6e5116" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M32 96 L12 110 M108 96 L128 110 M30 70 L8 72 M110 70 L132 72" stroke="#5e430f" stroke-width="6" stroke-linecap="round"/>`,
    wisp: `
      <path d="M70 14 Q102 48 96 82 Q92 108 70 118 Q48 108 44 82 Q38 48 70 14Z" fill="${tint}" opacity=".9"/>
      <path d="M70 38 Q88 60 84 84 Q80 100 70 104 Q60 100 56 84 Q52 60 70 38Z" fill="#e6f3ff"/>
      <circle cx="60" cy="72" r="4.5" fill="#1d3a5f"/><circle cx="80" cy="72" r="4.5" fill="#1d3a5f"/>
      <path d="M62 88 Q70 94 78 88" stroke="#1d3a5f" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <circle cx="34" cy="52" r="4" fill="${tint}"/><circle cx="108" cy="44" r="3" fill="${tint}"/>
      <circle cx="104" cy="92" r="4" fill="${tint}"/><circle cx="38" cy="98" r="3" fill="${tint}"/>`,
    gardener: `
      <path d="M70 34 Q34 44 28 118 L112 118 Q106 44 70 34Z" fill="#4a5d4f"/>
      <path d="M70 34 Q48 46 46 118 L94 118 Q92 46 70 34Z" fill="#5f7763"/>
      <ellipse cx="70" cy="30" rx="46" ry="13" fill="#37473c"/>
      <path d="M44 28 Q48 2 70 2 Q92 2 96 28Z" fill="#43584a"/>
      <circle cx="70" cy="44" r="17" fill="${tint}"/>
      <circle cx="63" cy="42" r="3.4" fill="#2c3a30"/><circle cx="77" cy="42" r="3.4" fill="#2c3a30"/>
      <path d="M61 54 Q70 49 79 54" stroke="#2c3a30" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M34 76 Q12 88 10 108 M106 76 Q128 88 130 108" stroke="#4a5d4f" stroke-width="11" fill="none" stroke-linecap="round"/>
      <path d="M126 104 L126 66 M114 66 L138 66" stroke="#b9c4a5" stroke-width="5" stroke-linecap="round"/>
      <circle cx="52" cy="82" r="5" fill="#e8a2b4"/><circle cx="88" cy="96" r="5" fill="#f2d38a"/>
      <circle cx="70" cy="106" r="4" fill="#a8d97c"/>`,
  };
  return `<svg viewBox="0 0 140 124" role="img" aria-label="enemy portrait">${body[art] || body.wisp}</svg>`;
}

// The keeper the player steers: a small hooded spore-keeper with a basket.
export function keeperArt() {
  return `<svg viewBox="0 0 140 124" role="img" aria-label="the spore keeper">
    <path d="M70 30 Q38 42 34 118 L106 118 Q102 42 70 30Z" fill="#2f6f6a"/>
    <path d="M70 30 Q52 44 50 118 L90 118 Q88 44 70 30Z" fill="#3d8a83"/>
    <circle cx="70" cy="42" r="18" fill="#f4d9b0"/>
    <path d="M50 40 Q52 16 70 14 Q88 16 90 40 Q80 30 70 30 Q60 30 50 40Z" fill="#245550"/>
    <circle cx="63" cy="43" r="3.2" fill="#243b38"/><circle cx="77" cy="43" r="3.2" fill="#243b38"/>
    <path d="M63 53 Q70 58 77 53" stroke="#243b38" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="56" cy="50" r="4" fill="#f0a58e" opacity=".8"/><circle cx="84" cy="50" r="4" fill="#f0a58e" opacity=".8"/>
    <path d="M38 84 Q18 92 16 108 M102 84 Q120 78 124 64" stroke="#2f6f6a" stroke-width="11" fill="none" stroke-linecap="round"/>
    <path d="M8 108 L34 108 L29 122 L13 122Z" fill="#b07a3f"/>
    <circle cx="16" cy="104" r="6" fill="#e86a5e"/><circle cx="27" cy="103" r="5" fill="#f2d38a"/>
    <path d="M124 64 L124 34" stroke="#8a6420" stroke-width="5" stroke-linecap="round"/>
    <circle cx="124" cy="28" r="9" fill="#f6e3a1"/><circle cx="124" cy="28" r="13" fill="#f6e3a1" opacity=".35"/>
  </svg>`;
}
