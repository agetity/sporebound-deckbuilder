// All drawing: turns run/combat state into the garden you see. Pure string
// builders — main.js owns state and input, this file owns how it looks.

import { cardDef } from "./cards.js";
import { enemyArt, keeperArt } from "./enemies.js";
import { RELICS } from "./relics.js";
import { NODE_KINDS } from "./map-generator.js";
import { intentOf, intentDamage } from "./combat-engine.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]
));

function sporeField(seed) {
  let dots = "";
  let x = seed * 7919 % 1280;
  for (let i = 0; i < 42; i++) {
    x = (x * 9301 + 49297) % 233280;
    const left = (x / 233280) * 100;
    const top = ((x >> 3) % 640) / 6.4;
    const size = 3 + (x % 5);
    dots += `<i style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;animation-delay:${(x % 40) / 10}s"></i>`;
  }
  return `<div class="spore-field">${dots}</div>`;
}

function backShrooms() {
  const cap = (cx, cy, r, fill) =>
    `<path d="M${cx - r} ${cy} Q${cx} ${cy - r * 1.15} ${cx + r} ${cy} Z" fill="${fill}"/>` +
    `<rect x="${cx - r * 0.16}" y="${cy}" width="${r * 0.32}" height="${r * 1.5}" rx="${r * 0.14}" fill="#d9c9a8"/>` +
    `<circle cx="${cx - r * 0.4}" cy="${cy - r * 0.42}" r="${r * 0.13}" fill="#fdf6df" opacity=".8"/>` +
    `<circle cx="${cx + r * 0.35}" cy="${cy - r * 0.3}" r="${r * 0.1}" fill="#fdf6df" opacity=".8"/>`;
  return `<svg class="back-shrooms" viewBox="0 0 1280 300" preserveAspectRatio="none">
    ${cap(90, 190, 95, "#7a4fc2")}${cap(240, 235, 60, "#d94f6a")}
    ${cap(1120, 180, 105, "#2f8a83")}${cap(985, 240, 58, "#e89b3c")}
    ${cap(640, 265, 44, "#b45fc2")}</svg><div class="ground"></div>`;
}

export function topBar(run, muted) {
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) =>
    `<div class="relic-chip" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${RELICS[id].icon}</div>`,
  ).join("");
  return `<div class="topbar">
    <div class="logo">🍄 SPOREBOUND</div>
    <div class="hp-wrap">❤️ <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div></div>
      <span>${run.hp}/${run.maxHp}</span></div>
    <div class="gold">🪙 ${run.gold}</div>
    <div>🃏 Deck ${run.deck.length}</div>
    <div>🌿 Floor ${Math.min(run.floor + 1, 7)}/7</div>
    <div class="relic-row">${relics}</div>
    <button class="top-btn" data-action="deck">Deck (D)</button>
    <button class="top-btn" data-action="mute">${muted ? "🔇" : "🔊"} M</button>
  </div>`;
}

export function cardHtml(id, opts = {}) {
  const def = cardDef(id);
  const tilt = opts.tilt ? `transform:rotate(${opts.tilt}deg) translateY(${Math.abs(opts.tilt) * 2.2}px);` : "";
  const cls = ["card", def.type, opts.unplayable ? "unplayable" : "", opts.selected ? "selected" : ""].join(" ");
  const attrs = opts.action ? `data-action="${opts.action}" data-index="${opts.index}"` : "";
  const key = opts.key ? `<div class="key-hint">${opts.key}</div>` : "";
  return `<div class="${cls}" style="${tilt}" ${attrs} title="${esc(def.name)} — ${esc(def.text)}">
    <div class="cost">${def.cost}</div>${key}
    <div class="art">${def.icon}</div>
    <div class="cname">${esc(def.name)}</div>
    <div class="ctype">${def.type}</div>
    <div class="ctext">${esc(def.text)}</div>
    <div class="rarity">${def.rarity}${def.upgraded ? " · upgraded" : ""}</div>
  </div>`;
}

function statusChips(f) {
  const chips = [];
  if (f.block > 0) chips.push(`<span class="chip block">🛡️ Block ${f.block}</span>`);
  if (f.strength > 0) chips.push(`<span class="chip strength">💪 Strength ${f.strength}</span>`);
  if (f.poison > 0) chips.push(`<span class="chip poison">☠️ Poison ${f.poison}</span>`);
  if (f.weak > 0) chips.push(`<span class="chip bad">⬇️ Weak ${f.weak}</span>`);
  if (f.vulnerable > 0) chips.push(`<span class="chip bad">💔 Vulnerable ${f.vulnerable}</span>`);
  return `<div class="chips">${chips.join("")}</div>`;
}

function intentBubble(enemy) {
  const move = intentOf(enemy);
  if (move.kind === "attack") {
    const hits = move.hits ? `×${move.hits}` : "";
    return `<div class="intent">⚔️ ${intentDamage(enemy)}${hits} <small>attack</small></div>`;
  }
  if (move.kind === "block") return `<div class="intent defend">🛡️ ${move.value} <small>block</small></div>`;
  if (move.kind === "buff") return `<div class="intent buff">💪 +${move.value} <small>strength</small></div>`;
  return `<div class="intent debuff">🌀 ${esc(move.label)} ${move.value} <small>debuff</small></div>`;
}

function fighterHp(hp, maxHp) {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  return `<div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div></div>
    <div class="hp-num">❤️ ${hp} / ${maxHp}</div>`;
}

export function combatScreen(run, combat, ui) {
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const enemyLeft = alive.length === 1 ? [820] : [620, 940];
  let enemyIdx = -1;
  const enemies = combat.enemies.map((enemy) => {
    if (enemy.hp <= 0) return "";
    enemyIdx += 1;
    const left = enemy.boss ? 760 : enemyLeft[enemyIdx];
    const targeted = ui.target === combat.enemies.indexOf(enemy) ? " targeted" : "";
    return `<div class="fighter targetable${enemy.boss ? " boss" : ""}${targeted}" style="left:${left}px"
        data-action="target" data-index="${combat.enemies.indexOf(enemy)}" data-uid="${enemy.uid}">
      ${intentBubble(enemy)}
      ${enemyArt(enemy.art, enemy.tint)}
      <div><span class="name">${enemy.boss ? "👑 " : ""}${esc(enemy.name)}</span></div>
      ${fighterHp(enemy.hp, enemy.maxHp)}
      ${statusChips(enemy)}
    </div>`;
  }).join("");

  const keeper = `<div class="fighter" style="left:120px" data-uid="keeper">
      ${keeperArt()}
      <div><span class="name">🧺 The Spore Keeper</span></div>
      ${fighterHp(run.hp, run.maxHp)}
      ${statusChips({ block: combat.block, strength: combat.strength, weak: combat.weak, vulnerable: combat.vulnerable })}
    </div>`;

  const n = combat.hand.length;
  const hand = combat.hand.map((id, i) => cardHtml(id, {
    action: "play", index: i, key: i + 1,
    tilt: (i - (n - 1) / 2) * 3.2,
    unplayable: cardDef(id).cost > combat.energy,
    selected: ui.selected === i,
  })).join("");

  const lastLog = combat.log[combat.log.length - 1] || "";
  const sporeDots = "🌸".repeat(combat.spores) + "·".repeat(Math.max(0, 3 - combat.spores));

  return `<div class="screen">${sporeField(run.seed)}${backShrooms()}
    ${topBar(run, ui.muted)}
    <div class="scene">
      <div class="log-line">${esc(lastLog)}</div>
      ${keeper}${enemies}
    </div>
    <div class="hand-zone">
      <div class="energy-orb"><b>${combat.energy}/${combat.maxEnergy}</b><span>ENERGY</span></div>
      <div class="spore-meter">Spores ${sporeDots}<br><small>3 = BLOOM 💥</small></div>
      <div class="pile draw" data-action="deck"><b>${combat.drawPile.length}</b><span>DRAW PILE</span></div>
      <div class="hand">${hand}</div>
      <div class="pile discard"><b>${combat.discardPile.length}</b><span>DISCARD</span></div>
      <button class="end-turn" data-action="end-turn">END<br>TURN<small>Space / E</small></button>
    </div>
  </div>`;
}

export function mapScreen(run, map, reachable, ui) {
  const W = 920, H = 630;
  const pos = (node) => {
    const cols = map.floors[node.floor].length;
    const x = cols === 1 ? W / 2 : 110 + (node.col * (W - 220)) / (cols - 1);
    const y = H - 48 - node.floor * 86;
    return { x, y };
  };
  let lines = "";
  for (const node of map.nodes) {
    const a = pos(node);
    for (const nextId of node.next) {
      const b = pos(map.byId[nextId]);
      const hot = reachable.has(nextId) && (run.currentNode === node.id || run.currentNode === null);
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        stroke="${hot ? "#ffd166" : "#3d7a6a"}" stroke-width="${hot ? 5 : 3}"
        stroke-dasharray="9 7" stroke-linecap="round"/>`;
    }
  }
  const nodes = map.nodes.map((node) => {
    const p = pos(node);
    const kind = NODE_KINDS[node.kind];
    const cls = ["map-node",
      node.kind === "boss" ? "boss-node" : "",
      reachable.has(node.id) ? "reachable" : "",
      node.done ? "done" : "",
      run.currentNode === node.id ? "current" : "",
    ].join(" ");
    const action = reachable.has(node.id) ? `data-action="node" data-id="${node.id}"` : "";
    return `<div class="${cls}" style="left:${p.x}px;top:${p.y}px" ${action}
      title="${kind.label}">${node.done ? "✔️" : kind.icon}<span>${kind.label}</span></div>`;
  }).join("");
  const legend = Object.values(NODE_KINDS)
    .map((k) => `<div>${k.icon} ${k.label}</div>`).join("");

  return `<div class="screen">${sporeField(run.seed)}${backShrooms()}
    ${topBar(run, ui.muted)}
    <div class="map-wrap">
      <div class="map-side">
        <h2>The Hollow<br>Garden 🌿</h2>
        <p>Pick a glowing room. Every road climbs to <b>The Pale Gardener</b> —
        beat the boss on floor 7 to finish the run, or fall trying.</p>
        <p>Draft cards after battles, grab relics from elites, rest or upgrade
        before the boss. Your deck is your garden: grow it on purpose.</p>
        <div class="legend">${legend}</div>
      </div>
      <div class="map-board">
        <svg viewBox="0 0 ${W} ${H}">${lines}</svg>
        ${nodes}
      </div>
    </div>
  </div>`;
}

export function titleScreen(ui) {
  return `<div class="screen">${sporeField(7)}${backShrooms()}
    <div class="center-panel">
      <h1>🍄 SPOREBOUND</h1>
      <div class="sub">Deck of the Hollow Garden — a roguelike deckbuilder.<br>
      Climb 7 floors of branching rooms, draft a deck, plant spores until they
      <b>BLOOM</b>, and face The Pale Gardener.</div>
      <div class="howto">
        <div><b>🃏 Play cards</b>Click a card (or press 1–9). Energy refills each turn; click an enemy to target it.</div>
        <div><b>⚔️ Read intents</b>The bubble above each enemy is exactly what it does next. Block the big hits.</div>
        <div><b>🌸 Plant spores</b>Every 3rd spore blooms for 6 damage to all enemies. Build around it!</div>
      </div>
      <button class="big-btn" data-action="start">▶ Start Run</button>
      <button class="big-btn ghost" data-action="start-seed">🎲 Seed ${ui.nextSeed}</button>
      <div class="sub" style="font-size:16px">Keyboard + mouse · Space = end turn · D = deck · M = mute · R = new run</div>
    </div>
  </div>`;
}

export function rewardScreen(run, reward, ui) {
  const cards = reward.cards.map((id, i) =>
    cardHtml(id, { action: "reward-card", index: i })).join("");
  const relic = reward.relic
    ? `<div class="sub">🏆 Relic found: <b>${RELICS[reward.relic].icon} ${esc(RELICS[reward.relic].name)}</b> — ${esc(RELICS[reward.relic].text)}</div>`
    : "";
  return `<div class="screen">${sporeField(run.seed)}${backShrooms()}
    ${topBar(run, ui.muted)}
    <div class="center-panel">
      <h2>🎉 Victory! +${reward.gold} 🪙</h2>
      ${relic}
      <div class="sub">Choose 1 card to add to your deck (${run.deck.length} cards):</div>
      <div class="reward-cards">${cards}</div>
      <button class="big-btn ghost" data-action="reward-skip">Skip — keep deck lean</button>
    </div>
  </div>`;
}

export function choiceScreen(run, title, body, choices, ui) {
  const btns = choices.map((c, i) => `
    <button class="choice" data-action="choice" data-index="${i}" ${c.disabled ? "disabled" : ""}>
      <div class="big-icon">${c.icon}</div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>
    </button>`).join("");
  return `<div class="screen">${sporeField(run.seed)}${backShrooms()}
    ${topBar(run, ui.muted)}
    <div class="center-panel">
      <h2>${esc(title)}</h2>
      <div class="sub">${esc(body)}</div>
      <div class="choice-row">${btns}</div>
    </div>
  </div>`;
}

export function endScreen(run, won, ui) {
  return `<div class="screen">${sporeField(run.seed)}${backShrooms()}
    ${topBar(run, ui.muted)}
    <div class="center-panel">
      <h1 style="font-size:64px">${won ? "🌸 THE GARDEN BLOOMS!" : "🥀 THE GARDEN CLOSES"}</h1>
      <div class="sub">${won
        ? "The Pale Gardener kneels, and a thousand caps open at once. Run complete — you win!"
        : "Your spores scatter on the wind. Every fallen keeper feeds the next run."}</div>
      <div class="stats-row">
        <div><b>${run.floor + 1}/7</b>Floor reached</div>
        <div><b>${run.kills}</b>Enemies wilted</div>
        <div><b>${run.deck.length}</b>Cards in deck</div>
        <div><b>${run.relics.length}</b>Relics</div>
        <div><b>${run.gold} 🪙</b>Gold</div>
      </div>
      <button class="big-btn" data-action="start">▶ New Run (R)</button>
    </div>
  </div>`;
}

export function deckOverlay(run, combat) {
  const cards = run.deck.map((id) => cardHtml(id)).join("");
  const piles = combat
    ? `<div class="sub" style="text-align:center">In combat — Draw ${combat.drawPile.length} · Hand ${combat.hand.length} · Discard ${combat.discardPile.length} · Exhaust ${combat.exhaustPile.length}</div>`
    : "";
  return `<div class="overlay">
    <h2>🃏 Your Deck — ${run.deck.length} cards</h2>${piles}
    <div class="deck-grid">${cards}</div>
    <div style="text-align:center"><button class="big-btn" data-action="close-deck">Close (D / Esc)</button></div>
  </div>`;
}
