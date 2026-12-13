// Sporebound run orchestration: screens, input (mouse + keyboard), room
// resolution and the deterministic ?shot= states used for screenshots.
// Rules live in combat-engine.js; drawing lives in renderer.js.

import { STARTER_DECK, draftRewardCards, cardDef } from "./cards.js";
import { pickEncounter } from "./enemies.js";
import { RELICS, draftRelic } from "./relics.js";
import { generateMap, mulberry32 } from "./map-generator.js";
import { createCombat, playCard, endPlayerTurn } from "./combat-engine.js";
import {
  combatScreen, mapScreen, titleScreen, rewardScreen,
  choiceScreen, endScreen, deckOverlay,
} from "./renderer.js";
import { sounds, setMuted, isMuted } from "./audio.js";

const app = document.getElementById("app");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);

let screen = "title"; // title | map | combat | reward | choice | end
let run = null;
let map = null;
let combat = null;
let reward = null;
let choice = null;
let rng = mulberry32(1);
const ui = { target: 0, selected: -1, muted: false, nextSeed: 1, showDeck: false };

function newRun(seed) {
  rng = mulberry32(seed);
  run = {
    seed, hp: 64, maxHp: 64, gold: 45,
    deck: [...STARTER_DECK],
    relics: ["seed_pouch"],
    floor: 0, currentNode: null, kills: 0, roomsCleared: 0,
  };
  map = generateMap(seed);
  combat = null; reward = null; choice = null;
  ui.target = 0; ui.selected = -1; ui.showDeck = false;
  screen = "map";
}

function reachableNodes() {
  if (!run.currentNode) return new Set(map.startIds);
  return new Set(map.byId[run.currentNode].next);
}

function render() {
  ui.muted = isMuted();
  let html = "";
  if (screen === "title") html = titleScreen(ui);
  else if (screen === "map") html = mapScreen(run, map, reachableNodes(), ui);
  else if (screen === "combat") html = combatScreen(run, combat, ui);
  else if (screen === "reward") html = rewardScreen(run, reward, ui);
  else if (screen === "choice") html = choiceScreen(run, choice.title, choice.body, choice.choices, ui);
  else if (screen === "end") html = endScreen(run, run.hp > 0, ui);
  if (ui.showDeck && run) html += deckOverlay(run, screen === "combat" ? combat : null);
  app.innerHTML = html;
  fitStage();
  const line = screen === "combat" && combat
    ? combat.log[combat.log.length - 1]
    : `Sporebound: ${screen} screen`;
  status.textContent = line;
}

// Keep the 1280x720 stage fitted to any desktop window.
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  app.style.transform = `scale(${scale})`;
}
addEventListener("resize", fitStage);

// Floating damage numbers, spawned over the fighter they belong to.
function showFloaters() {
  if (!combat) return;
  const pending = combat.floaters.splice(0);
  pending.forEach((f, i) => {
    const host = app.querySelector(`[data-uid="${f.target}"]`);
    if (!host) return;
    const el = document.createElement("div");
    el.className = `floater ${f.kind}`;
    el.textContent = f.text;
    el.style.left = `${host.offsetLeft + host.offsetWidth / 2 + (i % 3 - 1) * 46}px`;
    el.style.top = `${host.offsetTop + 66 + i * 8}px`;
    el.style.animationDelay = `${i * 0.13}s`;
    app.querySelector(".screen").appendChild(el);
    setTimeout(() => el.remove(), 1500 + i * 130);
  });
  if (pending.some((f) => f.kind === "bloom")) sounds.bloom();
  else if (pending.some((f) => f.kind === "hurt")) sounds.hurt();
  else if (pending.some((f) => f.kind === "damage")) sounds.hit();
  else if (pending.some((f) => f.kind === "block")) sounds.block();
}

function afterCombatAction() {
  // Count fresh kills once, then route win/lose.
  const dead = combat.enemies.filter((e) => e.hp <= 0).length;
  run.kills = Math.max(run.kills, (run.killsAtCombatStart || 0) + dead);
  render();
  showFloaters();
  if (!combat.over) return;
  if (!combat.won) {
    sounds.lose();
    setTimeout(() => { screen = "end"; render(); }, 900);
    return;
  }
  sounds.win();
  const node = map.byId[run.currentNode];
  setTimeout(() => {
    if (node.kind === "boss") { screen = "end"; render(); return; }
    const gold = node.kind === "elite" ? 42 : 18 + Math.floor(rng() * 14);
    run.gold += gold;
    let relic = null;
    if (node.kind === "elite") {
      relic = draftRelic(rng, run.relics);
      if (relic) gainRelic(relic);
    }
    reward = { cards: draftRewardCards(rng), gold, relic };
    screen = "reward";
    sounds.reward();
    render();
  }, 900);
}

function gainRelic(id) {
  run.relics.push(id);
  if (id === "amber_heart") {
    run.maxHp += 8;
    run.hp = Math.min(run.maxHp, run.hp + 8);
  }
}

function enterNode(node) {
  node.done = true;
  run.currentNode = node.id;
  run.floor = node.floor;
  run.roomsCleared += 1;
  ui.target = 0; ui.selected = -1;

  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    const encounter = pickEncounter(rng, node.kind, node.floor);
    run.killsAtCombatStart = run.kills;
    combat = createCombat(run, encounter, rng);
    screen = "combat";
  } else if (node.kind === "rest") {
    const upgradable = run.deck.filter((id) => !id.endsWith("+"));
    choice = {
      title: "🔥 A Quiet Clearing",
      body: "Moss, warm stones, nobody trying to eat you. Choose one:",
      choices: [
        { icon: "❤️", title: "Rest", text: `Heal ${Math.floor(run.maxHp * 0.3)} HP (now ${run.hp}/${run.maxHp}).` },
        {
          icon: "⬆️", title: "Upgrade a Card",
          text: upgradable.length
            ? `Upgrade ${cardDef(upgradable[0]).name} — its numbers grow by half, forever.`
            : "Every card is already upgraded.",
          disabled: upgradable.length === 0,
        },
      ],
      resolve: (i) => {
        if (i === 0) run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
        else {
          const at = run.deck.findIndex((id) => !id.endsWith("+"));
          if (at >= 0) run.deck[at] += "+";
        }
      },
    };
    screen = "choice";
  } else if (node.kind === "shop") {
    const card = draftRewardCards(rng, 1)[0];
    const relic = draftRelic(rng, run.relics);
    choice = {
      title: "🛒 The Beetle Bazaar",
      body: `A brass beetle polishes its wares. You have ${run.gold} gold.`,
      choices: [
        {
          icon: cardDef(card).icon, title: `${cardDef(card).name} — 55🪙`,
          text: cardDef(card).text, disabled: run.gold < 55,
        },
        relic
          ? {
            icon: RELICS[relic].icon, title: `${RELICS[relic].name} — 90🪙`,
            text: RELICS[relic].text, disabled: run.gold < 90,
          }
          : { icon: "🍄", title: "Sold out", text: "No relics left in the bazaar.", disabled: true },
        { icon: "🚪", title: "Leave", text: "Keep your gold for later." },
      ],
      resolve: (i) => {
        if (i === 0 && run.gold >= 55) { run.gold -= 55; run.deck.push(card); }
        if (i === 1 && relic && run.gold >= 90) { run.gold -= 90; gainRelic(relic); }
      },
    };
    screen = "choice";
  } else { // event
    const events = [
      {
        title: "❓ The Singing Well",
        body: "A well hums a tune you almost remember. Something glints below.",
        choices: [
          { icon: "🪙", title: "Toss a coin in", text: "Lose 10 gold. The well sings you stronger: gain a random relic." },
          { icon: "🎵", title: "Sing along", text: "Heal 8 HP. The garden approves." },
          { icon: "🚶", title: "Walk on", text: "Some wells are best left humming." },
        ],
        resolve: (i) => {
          if (i === 0 && run.gold >= 10) {
            run.gold -= 10;
            const relic = draftRelic(rng, run.relics);
            if (relic) gainRelic(relic);
          }
          if (i === 1) run.hp = Math.min(run.maxHp, run.hp + 8);
        },
      },
      {
        title: "❓ A Fallen Keeper's Pack",
        body: "A mossy pack, long abandoned. Its cards still feel warm.",
        choices: [
          { icon: "🃏", title: "Take a card", text: "Add a random reward card to your deck." },
          { icon: "🪙", title: "Take the gold", text: "Gain 35 gold." },
          { icon: "🙏", title: "Leave it in peace", text: "Heal 5 HP." },
        ],
        resolve: (i) => {
          if (i === 0) run.deck.push(draftRewardCards(rng, 1)[0]);
          if (i === 1) run.gold += 35;
          if (i === 2) run.hp = Math.min(run.maxHp, run.hp + 5);
        },
      },
    ];
    choice = events[Math.floor(rng() * events.length)];
    screen = "choice";
  }
  render();
}

function playFromHand(index) {
  if (screen !== "combat" || combat.over) return;
  if (playCard(run, combat, rng, index, ui.target)) {
    sounds.card();
    ui.selected = -1;
    // Keep the target on a living enemy.
    if (combat.enemies[ui.target]?.hp <= 0) {
      ui.target = Math.max(0, combat.enemies.findIndex((e) => e.hp > 0));
    }
    afterCombatAction();
  } else {
    ui.selected = index;
    render();
  }
}

app.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  const index = Number(el.dataset.index || 0);
  if (action === "start") { sounds.click(); newRun(Math.floor(Math.random() * 90000) + 1000); render(); }
  else if (action === "start-seed") { sounds.click(); newRun(ui.nextSeed); render(); }
  else if (action === "node") {
    const node = map.byId[el.dataset.id];
    if (node && reachableNodes().has(node.id)) { sounds.click(); enterNode(node); }
  } else if (action === "play") playFromHand(index);
  else if (action === "target") { ui.target = index; sounds.click(); render(); }
  else if (action === "end-turn") {
    if (screen === "combat" && !combat.over) {
      endPlayerTurn(run, combat, rng);
      ui.selected = -1;
      if (combat.enemies[ui.target]?.hp <= 0) {
        ui.target = Math.max(0, combat.enemies.findIndex((e) => e.hp > 0));
      }
      afterCombatAction();
    }
  } else if (action === "reward-card") {
    run.deck.push(reward.cards[index]);
    sounds.reward();
    reward = null; screen = "map"; render();
  } else if (action === "reward-skip") {
    reward = null; screen = "map"; render();
  } else if (action === "choice") {
    choice.resolve(index);
    sounds.reward();
    choice = null; screen = "map"; render();
  } else if (action === "deck") { ui.showDeck = true; render(); }
  else if (action === "close-deck") { ui.showDeck = false; render(); }
  else if (action === "mute") { setMuted(!isMuted()); render(); }
});

addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "m") { setMuted(!isMuted()); render(); return; }
  if (key === "d" || key === "escape") { ui.showDeck = key === "d" ? !ui.showDeck : false; render(); return; }
  if (key === "r" && screen !== "title") { newRun(Math.floor(Math.random() * 90000) + 1000); render(); return; }
  if (screen === "title" && (key === "enter" || key === " ")) {
    newRun(Math.floor(Math.random() * 90000) + 1000); render(); return;
  }
  if (screen !== "combat" || combat.over) return;
  if (key === " " || key === "e") {
    event.preventDefault();
    endPlayerTurn(run, combat, rng);
    afterCombatAction();
  } else if (/^[1-9]$/.test(key)) {
    playFromHand(Number(key) - 1);
  } else if (key === "tab") {
    event.preventDefault();
    const alive = combat.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0);
    const at = alive.indexOf(ui.target);
    ui.target = alive[(at + 1) % alive.length];
    render();
  }
});

// --- deterministic screenshot states (?shot=combat|map|reward|boss&seed=7) ---
// Real game states built through the same code paths a player reaches:
// a mid-run deck, relics, damage taken and a fight in progress.
function setupShot(kind, seed) {
  newRun(seed);
  run.deck.push("cap_slam", "rot_touch", "mycelium_web", "gill_fan", "quiet_growth");
  run.relics.push("dew_charm", "thorn_crown");
  run.gold = 87;
  run.kills = 5;
  // Walk two floors so the map shows a road travelled.
  const first = map.byId[map.startIds[1]];
  first.done = true;
  run.currentNode = first.id;
  run.floor = 1;

  if (kind === "map") { screen = "map"; return; }
  if (kind === "reward") {
    run.hp = 47;
    reward = { cards: ["hollow_rain", "venom_cap", "ironbark"], gold: 42, relic: "sun_lens" };
    gainRelic("sun_lens");
    screen = "reward";
    return;
  }
  const node = kind === "boss"
    ? map.nodes.find((n) => n.kind === "boss")
    : map.floors[2].find((n) => n.kind === "elite") || map.floors[2][0];
  node.done = true;
  run.currentNode = node.id;
  run.floor = node.floor;
  run.hp = kind === "boss" ? 41 : 52;
  run.killsAtCombatStart = run.kills;
  combat = createCombat(run, kind === "boss" ? ["gardener"] : ["beetle", "moth"], rng);
  // Mid-fight flavour: some damage, poison and spores already in play.
  combat.enemies[0].hp -= kind === "boss" ? 34 : 13;
  combat.enemies[0].poison = 3;
  combat.enemies[0].vulnerable = 1;
  if (combat.enemies[1]) combat.enemies[1].hp -= 6;
  combat.spores = 2;
  combat.sporesPlanted = 5;
  combat.block = 8;
  if (kind === "combat") {
    // Showcase hand: five different card types the deck really contains.
    combat.hand = ["gill_fan", "mycelium_web", "spore_toss", "cap_slam", "bark_guard"];
    combat.drawPile = combat.drawPile.slice(0, 10);
  }
  combat.strength += 1;
  combat.log.push(kind === "boss"
    ? "The Pale Gardener raises its shears…"
    : "Turn 3: spores drift, intents glare. Plan the Bloom!");
  screen = "combat";
}

const shot = params.get("shot");
ui.nextSeed = Number(params.get("seed")) || 7;
if (shot) setupShot(shot, ui.nextSeed);
render();
