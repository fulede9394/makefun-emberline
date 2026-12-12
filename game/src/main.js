// EMBERLINE entry point: input wiring, the render loop, and the screenshot
// director that reaches each shot state by actually playing the run.
import {
  newRun, travelTo, reachableStations, mapNode, playCard, endTurn,
  canPlay, takeReward, restRepair, restUpgrade, shopBuy, shopBuyRelic,
  shopRemove, leaveShop, autoPlayTurn,
} from "./run.js";
import { CARD_DEFS } from "./cards.js";
import { drawScene, W, H } from "./render.js";

const params = new URLSearchParams(location.search);
let run = newRun(Number(params.get("seed")) || 42);
const ui = { selected: null, hover: null, floaters: [] };
let hits = [];

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = W;
canvas.height = H;

function snapshotHp() {
  const snap = new Map();
  if (run.combat) for (const e of run.combat.enemies) snap.set(e.uid, e.hp);
  return { snap, hull: run.hull };
}

function floatDiffs(before) {
  if (run.combat) {
    const n = run.combat.enemies.length;
    const slots = n === 1 ? [880] : n === 2 ? [700, 1030] : n === 3 ? [600, 860, 1120] : [540, 760, 980, 1180];
    run.combat.enemies.forEach((e, i) => {
      const was = before.snap.get(e.uid);
      if (was !== undefined && was > e.hp) {
        ui.floaters.push({ x: slots[i], y: 300, text: `-${was - e.hp}`, t: 0, color: "#ffd23e" });
      }
    });
  }
  if (before.hull > run.hull) {
    ui.floaters.push({ x: 210, y: 330, text: `-${before.hull - run.hull} hull`, t: 0, color: "#ff5a3c" });
  }
}

function act(fn) {
  const before = snapshotHp();
  const result = fn();
  floatDiffs(before);
  return result;
}

function tryPlaySelected(targetUid) {
  if (ui.selected === null) return false;
  const index = ui.selected;
  const ok = act(() => playCard(run, index, targetUid));
  if (ok) ui.selected = null;
  return ok;
}

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (W / rect.width);
  const y = (event.clientY - rect.top) * (H / rect.height);
  const hit = hits.slice().reverse().find(
    (h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h,
  );
  if (!hit) {
    ui.selected = null;
    return;
  }
  if (hit.action === "card") {
    const def = CARD_DEFS[run.combat.hand[hit.index].id];
    if (!canPlay(run, hit.index)) return;
    if (def.target === "enemy") {
      ui.selected = ui.selected === hit.index ? null : hit.index;
    } else {
      ui.selected = hit.index;
      tryPlaySelected(null);
    }
  } else if (hit.action === "enemy") {
    if (ui.selected !== null) tryPlaySelected(hit.uid);
  } else if (hit.action === "endTurn") {
    ui.selected = null;
    act(() => endTurn(run));
  } else if (hit.action === "station") {
    travelTo(run, hit.id);
  } else if (hit.action === "reward") {
    takeReward(run, hit.index);
  } else if (hit.action === "restRepair") {
    restRepair(run);
  } else if (hit.action === "restUpgrade") {
    restUpgrade(run, hit.index);
  } else if (hit.action === "shopBuy") {
    shopBuy(run, hit.index);
  } else if (hit.action === "shopRelic") {
    shopBuyRelic(run);
  } else if (hit.action === "shopRemove") {
    shopRemove(run, hit.index);
  } else if (hit.action === "leaveShop") {
    leaveShop(run);
  } else if (hit.action === "newRun") {
    run = newRun(run.seed + 1);
    ui.selected = null;
  }
});

canvas.addEventListener("mousemove", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (W / rect.width);
  const y = (event.clientY - rect.top) * (H / rect.height);
  const hit = hits.slice().reverse().find(
    (h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h,
  );
  ui.hover = hit && (hit.action === "card" || hit.action === "reward") ? hit.index : null;
  canvas.style.cursor = hit ? "pointer" : "default";
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "r") {
    run = newRun(run.seed + 1);
    ui.selected = null;
    return;
  }
  if (run.screen !== "combat") return;
  if (key === "e" || key === " ") {
    event.preventDefault();
    ui.selected = null;
    act(() => endTurn(run));
    return;
  }
  const index = Number(key) - 1;
  if (index >= 0 && index < run.combat.hand.length && canPlay(run, index)) {
    const def = CARD_DEFS[run.combat.hand[index].id];
    if (def.target === "enemy") {
      ui.selected = index;
    } else {
      ui.selected = index;
      tryPlaySelected(null);
    }
  }
});

// --- Screenshot director: play real runs until the wanted state appears. ---
function chooseStation(preferKinds) {
  const options = reachableStations(run);
  for (const kind of preferKinds) {
    const found = options.find((id) => mapNode(run, id).kind === kind);
    if (found) return found;
  }
  return options[0];
}

function settleNonCombat() {
  if (run.screen === "reward") takeReward(run, 0);
  else if (run.screen === "rest") {
    if (run.hull < run.maxHull * 0.65) restRepair(run);
    else {
      const i = run.deck.findIndex((c) => !c.upgraded);
      if (i >= 0) restUpgrade(run, i);
      else restRepair(run);
    }
  } else if (run.screen === "shop") {
    shopBuy(run, 0);
    leaveShop(run);
  }
}

function playUntil(predicate, maxSteps = 400) {
  let steps = 0;
  while (!predicate() && steps++ < maxSteps) {
    if (run.screen === "map") {
      const kinds = run.hull < run.maxHull * 0.45
        ? ["rest", "shop", "fight", "elite", "boss"]
        : ["fight", "elite", "shop", "rest", "boss"];
      travelTo(run, chooseStation(kinds));
    } else if (run.screen === "combat") {
      autoPlayTurn(run);
    } else if (run.screen === "win" || run.screen === "lose") {
      return false;
    } else {
      settleNonCombat();
    }
  }
  return predicate();
}

function directShot(shot, baseSeed) {
  for (let attempt = 0; attempt < 60; attempt++) {
    run = newRun(baseSeed + attempt);
    ui.selected = null;
    if (shot === "cover") {
      const ok = playUntil(() =>
        run.screen === "combat" && run.combat.enemies.length >= 2
        && run.combat.turn >= 2 && run.hull > 30);
      if (!ok) continue;
      // Play one cheap order so steam, discard and plating all show.
      const idx = run.combat.hand.findIndex((c) => CARD_DEFS[c.id].cost <= 1);
      if (idx >= 0) playCard(run, idx, run.combat.enemies[0].uid);
      const sel = run.combat.hand.findIndex(
        (c) => CARD_DEFS[c.id].target === "enemy" && canPlay(run, run.combat.hand.indexOf(c)),
      );
      ui.selected = sel >= 0 ? sel : null;
      return;
    }
    if (shot === "map") {
      const ok = playUntil(() => run.screen === "map" && run.visited.length >= 3);
      if (ok) return;
      continue;
    }
    if (shot === "reward") {
      const ok = playUntil(() => run.screen === "reward" && run.visited.length >= 2);
      if (ok) return;
      continue;
    }
    if (shot === "boss") {
      const ok = playUntil(() =>
        run.screen === "combat" && mapNode(run, run.at).kind === "boss"
        && run.combat.turn >= 2);
      if (ok) {
        const idx = run.combat.hand.findIndex((c) => CARD_DEFS[c.id].cost <= 1);
        if (idx >= 0 && run.combat.enemies.length) {
          playCard(run, idx, run.combat.enemies[0].uid);
        }
        return;
      }
      continue;
    }
    return;
  }
}

const shot = params.get("shot");
if (shot) directShot(shot, Number(params.get("seed")) || 42);

let last = performance.now();
function frame(now) {
  const dt = now - last;
  last = now;
  for (const f of ui.floaters) f.t += dt;
  ui.floaters = ui.floaters.filter((f) => f.t < 900);
  hits = drawScene(ctx, run, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
