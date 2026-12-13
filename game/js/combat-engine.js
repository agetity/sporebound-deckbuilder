// Combat rules, kept free of the DOM so the whole run can be play-tested in
// Node: energy, hand, block, status effects, enemy intents and the Spore /
// Bloom resource. Every mutation appends a human line to `log` and a floating
// number to `floaters`, which the renderer turns into feedback.

import { cardDef } from "./cards.js";
import { ENEMIES } from "./enemies.js";

export function shuffle(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function createCombat(run, enemyIds, rng) {
  const enemies = enemyIds.map((id, i) => {
    const base = ENEMIES[id];
    const hp = base.hp + (run.floor >= 4 && !base.boss ? 6 : 0);
    return {
      uid: `${id}-${i}`, id, name: base.name, art: base.art, tint: base.tint,
      boss: !!base.boss, hp, maxHp: hp, block: 0, strength: 0,
      poison: 0, weak: 0, vulnerable: 0,
      moves: base.moves, moveIndex: Math.floor(rng() * base.moves.length),
    };
  });
  const combat = {
    enemies,
    drawPile: shuffle(rng, run.deck),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 3, maxEnergy: 3,
    block: 0,
    strength: run.relics.includes("sun_lens") ? 1 : 0,
    weak: 0, vulnerable: 0,
    spores: run.relics.includes("seed_pouch") ? 2 : 0,
    sporesPlanted: 0,
    turn: 0,
    over: false, won: false,
    log: [],
    floaters: [],
  };
  startPlayerTurn(run, combat, rng);
  return combat;
}

export function intentOf(enemy) {
  return enemy.moves[enemy.moveIndex % enemy.moves.length];
}

// What an attack intent will actually deal right now (strength/weak applied).
export function intentDamage(enemy) {
  const move = intentOf(enemy);
  if (move.kind !== "attack") return 0;
  let dmg = move.value + enemy.strength;
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

function drawCards(combat, rng, count) {
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffle(rng, combat.discardPile);
      combat.discardPile = [];
      combat.log.push("Discard pile shuffled into the deck.");
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

export function startPlayerTurn(run, combat, rng) {
  combat.turn += 1;
  combat.block = 0;
  combat.energy = combat.maxEnergy;
  const firstTurnBonus = combat.turn === 1 && run.relics.includes("deep_pockets") ? 1 : 0;
  drawCards(combat, rng, 5 + firstTurnBonus);
  combat.log.push(`— Turn ${combat.turn}: your move. —`);
}

function hurtEnemy(run, combat, enemy, raw, source) {
  if (enemy.hp <= 0) return;
  let dmg = raw;
  if (enemy.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp = Math.max(0, enemy.hp - dealt);
  combat.floaters.push({ target: enemy.uid, text: dealt > 0 ? `-${dealt}` : "Blocked", kind: "damage" });
  combat.log.push(`${source} hits ${enemy.name} for ${dealt}${blocked ? ` (${blocked} blocked)` : ""}.`);
  if (enemy.hp <= 0) combat.log.push(`${enemy.name} wilts away.`);
}

function hurtPlayer(run, combat, raw, source) {
  let dmg = raw;
  if (combat.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.block, dmg);
  combat.block -= blocked;
  const dealt = dmg - blocked;
  run.hp = Math.max(0, run.hp - dealt);
  combat.floaters.push({ target: "keeper", text: dealt > 0 ? `-${dealt}` : "Blocked", kind: "hurt" });
  combat.log.push(`${source} hits you for ${dealt}${blocked ? ` (${blocked} blocked)` : ""}.`);
  return dealt;
}

// Planting the third spore blooms: a burst of damage to all enemies.
function plantSpores(run, combat, count) {
  combat.spores += count;
  combat.sporesPlanted += count;
  while (combat.spores >= 3) {
    combat.spores -= 3;
    combat.log.push("🌸 BLOOM! Spores burst for 6 damage to all enemies.");
    combat.floaters.push({ target: "keeper", text: "BLOOM!", kind: "bloom" });
    for (const enemy of combat.enemies) hurtEnemy(run, combat, enemy, 6, "Bloom");
    if (run.relics.includes("bloom_bell")) {
      run.hp = Math.min(run.maxHp, run.hp + 2);
      combat.log.push("Bloom Bell heals you for 2.");
    }
  }
}

export function canPlay(combat, handIndex) {
  const id = combat.hand[handIndex];
  return !!id && !combat.over && cardDef(id).cost <= combat.energy;
}

// Play hand[handIndex] at enemies[targetIndex]. Returns true if it resolved.
export function playCard(run, combat, rng, handIndex, targetIndex = 0) {
  if (!canPlay(combat, handIndex)) return false;
  const id = combat.hand[handIndex];
  const def = cardDef(id);
  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  combat.log.push(`You play ${def.name}.`);

  const alive = combat.enemies.filter((e) => e.hp > 0);
  const target = combat.enemies[targetIndex]?.hp > 0
    ? combat.enemies[targetIndex] : alive[0];
  const targets = def.allEnemies ? alive : target ? [target] : [];

  if (def.damagePerSpore) {
    const dmg = def.damagePerSpore * Math.max(1, combat.sporesPlanted);
    for (const t of targets) hurtEnemy(run, combat, t, dmg, def.name);
  }
  if (def.damage) {
    const hits = def.hits || 1;
    for (const t of targets) {
      for (let h = 0; h < hits; h++) {
        let dmg = def.damage + combat.strength;
        if (combat.weak > 0) dmg = Math.floor(dmg * 0.75);
        hurtEnemy(run, combat, t, Math.max(0, dmg), def.name);
      }
    }
  }
  for (const t of targets) {
    if (def.poison) { t.poison += def.poison; combat.log.push(`${t.name} is poisoned (${t.poison}).`); }
    if (def.weak) { t.weak += def.weak; combat.log.push(`${t.name} is Weak for ${t.weak}.`); }
    if (def.vulnerable) { t.vulnerable += def.vulnerable; combat.log.push(`${t.name} is Vulnerable for ${t.vulnerable}.`); }
  }
  if (def.block) { combat.block += def.block; combat.floaters.push({ target: "keeper", text: `🛡 ${def.block}`, kind: "block" }); }
  if (def.strength) { combat.strength += def.strength; combat.log.push(`Strength is now ${combat.strength}.`); }
  if (def.heal) {
    run.hp = Math.min(run.maxHp, run.hp + def.heal);
    combat.floaters.push({ target: "keeper", text: `+${def.heal} HP`, kind: "heal" });
  }
  if (def.energy) combat.energy += def.energy;
  if (def.draw) drawCards(combat, rng, def.draw);
  if (def.spores) plantSpores(run, combat, def.spores);

  (def.exhaust ? combat.exhaustPile : combat.discardPile).push(id);
  checkCombatEnd(run, combat);
  return true;
}

export function checkCombatEnd(run, combat) {
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true; combat.won = true;
    combat.log.push("The room is quiet. You win!");
    if (run.relics.includes("dew_charm")) {
      run.hp = Math.min(run.maxHp, run.hp + 3);
      combat.log.push("Dew Charm heals you for 3.");
    }
  } else if (run.hp <= 0) {
    combat.over = true; combat.won = false;
    combat.log.push("The garden closes over you…");
  }
  return combat.over;
}

// Enemy phase: poison ticks, then each living enemy does its shown intent.
export function endPlayerTurn(run, combat, rng) {
  if (combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  if (combat.weak > 0) combat.weak -= 1;
  if (combat.vulnerable > 0) combat.vulnerable -= 1;

  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.poison > 0) {
      enemy.hp = Math.max(0, enemy.hp - enemy.poison);
      combat.floaters.push({ target: enemy.uid, text: `☠ ${enemy.poison}`, kind: "poison" });
      combat.log.push(`Poison ticks on ${enemy.name} for ${enemy.poison}.`);
      enemy.poison -= 1;
      if (enemy.hp <= 0) { combat.log.push(`${enemy.name} wilts away.`); continue; }
    }
    enemy.block = 0;
    const move = intentOf(enemy);
    enemy.moveIndex += 1;
    if (move.kind === "attack") {
      const hits = move.hits || 1;
      for (let h = 0; h < hits && run.hp > 0; h++) {
        let dmg = move.value + enemy.strength;
        if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
        const dealt = hurtPlayer(run, combat, Math.max(0, dmg), enemy.name);
        if (dealt > 0 && run.relics.includes("thorn_crown")) {
          hurtEnemy(run, combat, enemy, 3, "Thorn Crown");
        }
      }
    } else if (move.kind === "block") {
      enemy.block += move.value;
      combat.floaters.push({ target: enemy.uid, text: `🛡 ${move.value}`, kind: "block" });
      combat.log.push(`${enemy.name} braces for ${move.value} Block.`);
    } else if (move.kind === "buff") {
      enemy.strength += move.value;
      combat.floaters.push({ target: enemy.uid, text: `💪 +${move.value}`, kind: "buff" });
      combat.log.push(`${enemy.name} grows stronger (+${move.value} Strength).`);
    } else if (move.kind === "debuff") {
      combat[move.effect] += move.value;
      combat.floaters.push({ target: "keeper", text: `${move.label} ${move.value}`, kind: "debuff" });
      combat.log.push(`${enemy.name} makes you ${move.label} for ${move.value}.`);
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
    if (checkCombatEnd(run, combat)) return;
  }
  if (!checkCombatEnd(run, combat)) startPlayerTurn(run, combat, rng);
}
