// Run logic for EMBERLINE: the station map, combat turns, rewards, rest
// stops and the scrap shop. Pure state transitions, no drawing, so the
// playtest harness can drive whole runs in Node.
import { makeRng } from "./rng.js";
import {
  CARD_DEFS, STARTER_DECK, REWARD_POOL, ENEMY_DEFS, RELIC_DEFS,
} from "./cards.js";

export const STATION_KINDS = {
  fight: { label: "Ash Fight", glyph: "⚔" },
  elite: { label: "Elite", glyph: "★" },
  rest: { label: "Water Tower", glyph: "✚" },
  shop: { label: "Scrap Yard", glyph: "⚖" },
  boss: { label: "TERMINUS", glyph: "⬢" },
};

let uidCounter = 1;
function makeCard(id) {
  return { uid: uidCounter++, id, upgraded: false };
}

export function cardDef(card) {
  return CARD_DEFS[card.id];
}

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    screen: "map",
    hull: 70,
    maxHull: 70,
    scrap: 60,
    deck: STARTER_DECK.map(makeCard),
    relics: [],
    map: buildMap(rng),
    at: null,
    visited: [],
    combat: null,
    reward: null,
    shop: null,
    log: ["The last train rolls out of Ember Yard."],
    stats: { fights: 0, cardsPlayed: 0, damageDealt: 0, stations: 0 },
    message: "Choose the next station. The Terminus Engine waits at the end of the line.",
  };
  return run;
}

// Ten columns of stations in three lanes, edges always forward, the boss
// alone in the last column: a map of rooms that ends the run.
export function buildMap(rng) {
  const columns = [];
  const kindsByColumn = [
    ["fight"],
    ["fight", "fight"],
    ["fight", "shop", "fight"],
    ["elite", "fight", "rest"],
    ["fight", "fight", "shop"],
    ["rest", "elite", "fight"],
    ["fight", "shop", "fight"],
    ["elite", "rest", "fight"],
    ["rest"],
    ["boss"],
  ];
  kindsByColumn.forEach((kinds, col) => {
    const lanes = kinds.length === 1 ? [1] : kinds.length === 2 ? [0, 2] : [0, 1, 2];
    columns.push(kinds.map((kind, i) => ({
      id: `${col}-${lanes[i]}`,
      col,
      lane: lanes[i],
      kind,
      next: [],
    })));
  });
  for (let col = 0; col < columns.length - 1; col++) {
    for (const node of columns[col]) {
      const targets = columns[col + 1].filter(
        (n) => Math.abs(n.lane - node.lane) <= 1,
      );
      node.next = targets.map((n) => n.id);
    }
    // Guarantee every next-column station is reachable from somewhere.
    for (const target of columns[col + 1]) {
      const linked = columns[col].some((n) => n.next.includes(target.id));
      if (!linked) {
        const nearest = columns[col].reduce((a, b) =>
          Math.abs(b.lane - target.lane) < Math.abs(a.lane - target.lane) ? b : a);
        nearest.next.push(target.id);
      }
    }
  }
  void rng;
  return columns.flat();
}

export function mapNode(run, id) {
  return run.map.find((n) => n.id === id);
}

export function reachableStations(run) {
  if (!run.at) return run.map.filter((n) => n.col === 0).map((n) => n.id);
  return mapNode(run, run.at).next;
}

export function travelTo(run, nodeId) {
  if (run.screen !== "map") return false;
  if (!reachableStations(run).includes(nodeId)) return false;
  const node = mapNode(run, nodeId);
  run.at = nodeId;
  run.visited.push(nodeId);
  run.stats.stations += 1;
  if (node.kind === "rest") {
    run.screen = "rest";
    run.message = "Water tower. Repair the hull, or forge one card stronger.";
  } else if (node.kind === "shop") {
    openShop(run);
  } else {
    startCombat(run, node.kind);
  }
  return true;
}

function encounterFor(run, kind) {
  const col = mapNode(run, run.at).col;
  if (kind === "boss") return ["terminus_engine"];
  if (kind === "elite") {
    return run.rng.pick([
      ["boiler_brute", "cinder_imp"],
      ["signal_wraith", "ash_wolf", "ash_wolf"],
      ["boiler_brute"],
    ]);
  }
  if (col <= 1) return [run.rng.pick(["ash_wolf", "cinder_imp"])];
  return run.rng.pick([
    ["ash_wolf", "ash_wolf"],
    ["signal_wraith", "cinder_imp"],
    ["ash_wolf", "cinder_imp", "cinder_imp"],
    ["boiler_brute"],
    ["signal_wraith", "ash_wolf"],
  ]);
}

function makeEnemy(run, kind) {
  const def = ENEMY_DEFS[kind];
  const col = run.at ? mapNode(run, run.at).col : 0;
  // Deeper stations field tougher hostiles: more hull, harder hits.
  const hp = run.rng.int(def.hp[0], def.hp[1]) + Math.floor(col * 1.5);
  return {
    uid: uidCounter++,
    kind,
    name: def.name,
    sprite: def.sprite,
    hp,
    maxHp: hp,
    power: Math.floor(col / 4),
    block: 0,
    burn: run.relics.includes("ember_lantern") ? 1 : 0,
    rattled: 0,
    charge: 0,
    intentIndex: run.rng.int(0, def.intents.length - 1),
    intent: null,
  };
}

function rollIntent(run, enemy) {
  const def = ENEMY_DEFS[enemy.kind];
  enemy.intent = def.intents[enemy.intentIndex % def.intents.length];
  enemy.intentIndex += 1;
  void run;
}

export function startCombat(run, kind) {
  const enemies = encounterFor(run, kind).map((k) => makeEnemy(run, k));
  enemies.forEach((e) => rollIntent(run, e));
  run.combat = {
    kind,
    enemies,
    drawPile: run.rng.shuffle(run.deck),
    hand: [],
    discard: [],
    exhaust: [],
    steam: 3,
    maxSteam: 3,
    plating: run.relics.includes("brass_whistle") ? 6 : 0,
    stoked: 0,
    burn: 0,
    rattled: 0,
    powers: [],
    turn: 1,
    over: false,
  };
  if (run.relics.includes("spare_boiler")) run.combat.steam += 1;
  drawCards(run, run.relics.includes("iron_timetable") ? 6 : 5);
  run.screen = "combat";
  run.stats.fights += 1;
  run.message = kind === "boss"
    ? "THE TERMINUS ENGINE blocks the line. End it, or be ended."
    : "Hostiles on the track! Read their intents, then give your orders.";
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

function damageEnemy(run, enemy, amount) {
  const c = run.combat;
  const dealt = Math.max(0, amount);
  const through = Math.max(0, dealt - enemy.block);
  enemy.block = Math.max(0, enemy.block - dealt);
  enemy.hp -= through;
  run.stats.damageDealt += through;
  if (enemy.hp <= 0) {
    c.enemies = c.enemies.filter((e) => e !== enemy);
    run.log.push(`${enemy.name} is wrecked.`);
  }
  return through;
}

function damagePlayer(run, amount) {
  const c = run.combat;
  const through = Math.max(0, amount - c.plating);
  c.plating = Math.max(0, c.plating - amount);
  run.hull -= through;
  return through;
}

export function canPlay(run, handIndex) {
  const c = run.combat;
  if (!c || c.over) return false;
  const card = c.hand[handIndex];
  return Boolean(card) && CARD_DEFS[card.id].cost <= c.steam;
}

export function playCard(run, handIndex, targetUid) {
  const c = run.combat;
  if (!canPlay(run, handIndex)) return false;
  const card = c.hand[handIndex];
  const def = CARD_DEFS[card.id];
  const up = card.upgraded ? 1 : 0;
  let targets = [];
  if (def.target === "enemy") {
    const t = c.enemies.find((e) => e.uid === targetUid) || c.enemies[0];
    if (!t) return false;
    targets = [t];
  } else if (def.target === "all") {
    targets = c.enemies.slice();
  }
  c.hand.splice(handIndex, 1);
  c.steam -= def.cost;
  run.stats.cardsPlayed += 1;
  if (def.dmg) {
    const hits = def.hits || 1;
    for (let h = 0; h < hits; h++) {
      for (const t of targets.slice()) {
        if (c.enemies.includes(t)) {
          damageEnemy(run, t, def.dmg + 3 * up + c.stoked);
        }
      }
    }
  }
  for (const t of targets) {
    if (!c.enemies.includes(t)) continue;
    if (def.burn) t.burn += def.burn + up;
    if (def.rattled) t.rattled += def.rattled + up;
  }
  if (def.block) c.plating += def.block + 4 * up;
  if (def.stoked) c.stoked += def.stoked + up;
  if (def.steam) c.steam += def.steam;
  if (def.heal) run.hull = Math.min(run.maxHull, run.hull + def.heal + 3 * up);
  if (def.power) c.powers.push(def.power);
  if (def.draw) drawCards(run, def.draw);
  (def.exhaust || def.power ? c.exhaust : c.discard).push(card);
  run.log.push(`Order: ${def.name}${card.upgraded ? "+" : ""}.`);
  checkCombatEnd(run);
  return true;
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return false;
  c.discard.push(...c.hand);
  c.hand = [];
  // Burn ticks on enemies first, then they act on their telegraphed intent.
  for (const enemy of c.enemies.slice()) {
    if (enemy.burn > 0) {
      damageEnemy(run, enemy, enemy.burn);
      enemy.burn = Math.max(0, enemy.burn - 1);
    }
  }
  if (checkCombatEnd(run)) return true;
  for (const enemy of c.enemies.slice()) {
    const intent = enemy.intent;
    if (intent.kind === "attack") {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h++) {
        let amount = intent.amount + enemy.charge + (enemy.power || 0);
        if (enemy.rattled > 0) amount = Math.floor(amount * 0.75);
        damagePlayer(run, amount);
      }
      enemy.charge = 0;
    } else if (intent.kind === "charge") {
      enemy.charge += intent.amount;
    } else if (intent.kind === "shield") {
      enemy.block += intent.amount;
    } else if (intent.kind === "burn") {
      c.burn += intent.amount;
    } else if (intent.kind === "summon" && c.enemies.length < 4) {
      const imp = makeEnemy(run, "cinder_imp");
      rollIntent(run, imp);
      c.enemies.push(imp);
      run.log.push("The Engine vents a Cinder Imp!");
    }
    if (enemy.rattled > 0) enemy.rattled -= 1;
    rollIntent(run, enemy);
    if (run.hull <= 0) break;
  }
  if (run.hull <= 0) {
    run.hull = 0;
    c.over = true;
    run.screen = "lose";
    run.message = "The train stops in the ash, and does not start again.";
    return true;
  }
  // New turn: plating falls away, burn bites, steam refills.
  c.turn += 1;
  c.plating = 0;
  if (c.burn > 0) {
    run.hull -= c.burn;
    c.burn = Math.max(0, c.burn - 1);
    if (run.hull <= 0) {
      run.hull = 0;
      c.over = true;
      run.screen = "lose";
      run.message = "Fire takes the cab. The line ends here.";
      return true;
    }
  }
  if (c.rattled > 0) c.rattled -= 1;
  c.steam = c.maxSteam + c.powers.filter((p) => p === "furnace").length;
  drawCards(run, 5);
  run.message = `Turn ${c.turn}. Steam up, crew ready.`;
  return true;
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over || c.enemies.length > 0) return false;
  c.over = true;
  const node = mapNode(run, run.at);
  if (node.kind === "boss") {
    run.screen = "win";
    run.message = "The Terminus Engine dies screaming steam. The line is open!";
    return true;
  }
  const scrapGain = node.kind === "elite" ? run.rng.int(45, 65) : run.rng.int(18, 32);
  run.scrap += scrapGain;
  const offers = run.rng.sample(REWARD_POOL, 3).map(makeCard);
  let relic = null;
  if (node.kind === "elite") {
    const unowned = Object.keys(RELIC_DEFS).filter((r) => !run.relics.includes(r));
    if (unowned.length) relic = run.rng.pick(unowned);
  }
  run.reward = { offers, scrapGain, relic };
  run.screen = "reward";
  run.message = `Track clear! +${scrapGain} scrap. Choose a new order for the deck.`;
  return true;
}

export function takeReward(run, offerIndex) {
  if (run.screen !== "reward") return false;
  if (offerIndex >= 0 && run.reward.offers[offerIndex]) {
    run.deck.push(run.reward.offers[offerIndex]);
  }
  if (run.reward.relic) {
    run.relics.push(run.reward.relic);
    if (run.reward.relic === "padded_cab") {
      run.maxHull += 10;
      run.hull += 10;
    }
  }
  run.reward = null;
  run.combat = null;
  run.screen = "map";
  run.message = "Orders filed. Choose the next station.";
  return true;
}

export function restRepair(run) {
  if (run.screen !== "rest") return false;
  const amount = Math.floor(run.maxHull * 0.3);
  run.hull = Math.min(run.maxHull, run.hull + amount);
  run.screen = "map";
  run.message = `Crew patches the hull: +${amount}. Back on the line.`;
  return true;
}

export function restUpgrade(run, deckIndex) {
  if (run.screen !== "rest") return false;
  const card = run.deck[deckIndex];
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  run.screen = "map";
  run.message = `${CARD_DEFS[card.id].name} reforged stronger.`;
  return true;
}

export function openShop(run) {
  const offers = run.rng.sample(REWARD_POOL, 3).map((id) => ({
    card: makeCard(id),
    price: run.rng.int(45, 80),
    sold: false,
  }));
  const unowned = Object.keys(RELIC_DEFS).filter((r) => !run.relics.includes(r));
  run.shop = {
    offers,
    relic: unowned.length
      ? { id: run.rng.pick(unowned), price: 150, sold: false }
      : null,
    removePrice: 75,
    removed: false,
  };
  run.screen = "shop";
  run.message = "Scrap yard. Spend scrap on orders, a relic, or strike a card from the deck.";
}

export function shopBuy(run, offerIndex) {
  if (run.screen !== "shop") return false;
  const offer = run.shop.offers[offerIndex];
  if (!offer || offer.sold || run.scrap < offer.price) return false;
  run.scrap -= offer.price;
  offer.sold = true;
  run.deck.push(offer.card);
  return true;
}

export function shopBuyRelic(run) {
  if (run.screen !== "shop" || !run.shop.relic) return false;
  const { id, price, sold } = run.shop.relic;
  if (sold || run.scrap < price) return false;
  run.scrap -= price;
  run.shop.relic.sold = true;
  run.relics.push(id);
  if (id === "padded_cab") {
    run.maxHull += 10;
    run.hull += 10;
  }
  return true;
}

export function shopRemove(run, deckIndex) {
  if (run.screen !== "shop" || run.shop.removed) return false;
  if (run.scrap < run.shop.removePrice || !run.deck[deckIndex]) return false;
  run.scrap -= run.shop.removePrice;
  run.shop.removed = true;
  run.deck.splice(deckIndex, 1);
  return true;
}

export function leaveShop(run) {
  if (run.screen !== "shop") return false;
  run.shop = null;
  run.screen = "map";
  run.message = "Whistle blows. Choose the next station.";
  return true;
}

// A greedy conductor used by the playtest harness and the screenshot
// director: block when a big hit is telegraphed, otherwise hit hard.
export function autoPlayTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  let guard = 0;
  while (guard++ < 30) {
    const incoming = c.enemies.reduce((sum, e) => {
      if (e.intent.kind !== "attack") return sum;
      let amount = (e.intent.amount + e.charge) * (e.intent.hits || 1);
      if (e.rattled > 0) amount = Math.floor(amount * 0.75);
      return sum + amount;
    }, 0);
    const playable = c.hand
      .map((card, i) => ({ card, i, def: CARD_DEFS[card.id] }))
      .filter(({ i }) => canPlay(run, i));
    if (!playable.length) break;
    const score = ({ def }) => {
      let s = (def.dmg || 0) * (def.hits || 1) * (def.target === "all" ? c.enemies.length : 1);
      if (def.block) s += incoming > c.plating ? def.block * 1.1 : def.block * 0.3;
      if (def.stoked) s += 6;
      if (def.draw) s += 4;
      if (def.steam) s += 5;
      if (def.heal) s += run.hull < run.maxHull * 0.6 ? 9 : 1;
      if (def.power) s += 10;
      if (def.burn) s += 3;
      if (def.rattled) s += 4;
      return s - def.cost;
    };
    playable.sort((a, b) => score(b) - score(a));
    const best = playable[0];
    if (score(best) <= 0 && best.def.cost > 0) break;
    const weakest = c.enemies.slice().sort((a, b) => a.hp - b.hp)[0];
    if (!playCard(run, best.i, weakest && weakest.uid)) break;
    if (run.screen !== "combat") return;
  }
  if (run.screen === "combat") endTurn(run);
}
