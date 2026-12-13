// Seeded run map: seven floors of branching garden rooms that always end at
// the Pale Gardener. Same seed, same garden — runs are reproducible.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const NODE_KINDS = {
  battle: { icon: "⚔️", label: "Battle" },
  elite: { icon: "💀", label: "Elite" },
  event: { icon: "❓", label: "Event" },
  rest: { icon: "🔥", label: "Rest" },
  shop: { icon: "🛒", label: "Shop" },
  boss: { icon: "👑", label: "Boss" },
};

const FLOOR_PLANS = [
  ["battle", "battle", "battle"],
  ["battle", "event", "battle", "shop"],
  ["battle", "elite", "rest", "battle"],
  ["event", "battle", "shop", "elite"],
  ["elite", "rest", "battle", "event"],
  ["rest", "battle", "elite"],
  ["boss"],
];

// Returns { nodes, byId, startIds } — nodes carry floor/col for layout and
// `next` edges to the floor above. Every node is reachable from some start.
export function generateMap(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const floors = FLOOR_PLANS.map((plan, floor) => {
    const kinds = [...plan];
    // Shuffle within the floor so the seed changes the road, not the shape.
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    if (floor === 0) kinds.fill("battle");
    return kinds.map((kind, col) => ({
      id: `f${floor}c${col}`, floor, col, kind, next: [], done: false,
    }));
  });

  for (let floor = 0; floor < floors.length - 1; floor++) {
    const here = floors[floor];
    const above = floors[floor + 1];
    for (const node of here) {
      // Connect to the nearest node above, plus a branch half the time.
      const sorted = [...above].sort(
        (a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col),
      );
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    // Guarantee every node above has at least one road into it.
    for (const target of above) {
      const linked = here.some((n) => n.next.includes(target.id));
      if (!linked) {
        const nearest = [...here].sort(
          (a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col),
        )[0];
        nearest.next.push(target.id);
      }
    }
  }

  const nodes = floors.flat();
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  return { nodes, floors, byId, startIds: floors[0].map((n) => n.id) };
}
