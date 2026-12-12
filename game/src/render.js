// Canvas rendering for EMBERLINE: ember-and-coal palette, oversized cards,
// intent bubbles and HUD numbers that stay legible at thumbnail size.
import { CARD_DEFS, RELIC_DEFS, upgradedText } from "./cards.js";
import { STATION_KINDS, reachableStations, mapNode } from "./run.js";

export const W = 1280;
export const H = 800;

const INK = "#f6e7ce";
const DIM = "#c9a87c";
const EMBER = "#ff8a3d";
const EMBER_HOT = "#ffc46b";
const COAL = "#241610";
const PANEL = "#33201676";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color = INK, align = "left", weight = "700") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxWidth, size, color, lineHeight) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = str.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color, "center", "600");
      line = word;
      yy += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) text(ctx, line, x, yy, size, color, "center", "600");
  return yy;
}

function backdrop(ctx, run) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#2b1a10");
  grad.addColorStop(0.55, "#3d2113");
  grad.addColorStop(1, "#1c1009");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Burned hills and drifting embers, seeded so screenshots are stable.
  ctx.fillStyle = "#20130b";
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= W; x += 80) {
    ctx.lineTo(x, 430 + 46 * Math.sin(x * 0.011 + 2));
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();
  let s = (run.seed ^ 0x9e3779b9) >>> 0;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = rnd() * 560;
    ctx.fillStyle = rnd() < 0.5 ? "#ff9a4d88" : "#ffc46b55";
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + rnd() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Track bed.
  ctx.fillStyle = "#170d07";
  ctx.fillRect(0, 486, W, 58);
  ctx.strokeStyle = "#8a5a34";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 502);
  ctx.lineTo(W, 502);
  ctx.moveTo(0, 528);
  ctx.lineTo(W, 528);
  ctx.stroke();
  ctx.strokeStyle = "#5d3c20";
  ctx.lineWidth = 7;
  for (let x = 24; x < W; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 494);
    ctx.lineTo(x, 536);
    ctx.stroke();
  }
}

function topBar(ctx, run) {
  ctx.fillStyle = "#170d07dd";
  ctx.fillRect(0, 0, W, 66);
  ctx.strokeStyle = "#8a5a34";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 66);
  ctx.lineTo(W, 66);
  ctx.stroke();
  text(ctx, "EMBERLINE", 26, 34, 34, EMBER_HOT, "left", "900");
  text(ctx, "the last train through the ash", 238, 38, 17, DIM, "left", "600");
  // Hull bar.
  const hx = 560;
  text(ctx, `HULL ${run.hull}/${run.maxHull}`, hx, 22, 17, INK, "left");
  rr(ctx, hx, 36, 220, 16, 8);
  ctx.fillStyle = "#4a2415";
  ctx.fill();
  rr(ctx, hx, 36, 220 * Math.max(0, run.hull / run.maxHull), 16, 8);
  ctx.fillStyle = run.hull > run.maxHull * 0.35 ? "#e4572e" : "#ff3b30";
  ctx.fill();
  text(ctx, `⚙ ${run.scrap} scrap`, 812, 34, 21, EMBER_HOT, "left");
  text(ctx, `🂠 deck ${run.deck.length}`, 968, 34, 20, INK, "left");
  text(ctx, `seed ${run.seed}`, 1254, 34, 17, DIM, "right", "600");
  run.relics.forEach((id, i) => {
    const x = 560 + i * 34;
    rr(ctx, x, 70, 30, 30, 7);
    ctx.fillStyle = "#4a2c17";
    ctx.fill();
    ctx.strokeStyle = EMBER;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, RELIC_DEFS[id].glyph, x + 15, 86, 18, EMBER_HOT, "center");
  });
}

function drawTrain(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Smoke.
  ctx.fillStyle = "#00000055";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(150 - i * 26, -118 - i * 22, 16 + i * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Boiler and cab.
  rr(ctx, 30, -86, 190, 62, 26);
  ctx.fillStyle = "#5a3220";
  ctx.fill();
  ctx.strokeStyle = "#2c170c";
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, -58, -118, 96, 94, 10);
  ctx.fillStyle = "#6e3d22";
  ctx.fill();
  ctx.stroke();
  rr(ctx, -46, -106, 44, 40, 6);
  ctx.fillStyle = "#ffd98a";
  ctx.fill();
  // Chimney, dome, cowcatcher.
  ctx.fillStyle = "#3a2012";
  ctx.fillRect(176, -128, 26, 48);
  ctx.fillRect(168, -138, 42, 14);
  ctx.beginPath();
  ctx.arc(120, -88, 20, Math.PI, 0);
  ctx.fillStyle = "#8a5a34";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(222, -24);
  ctx.lineTo(272, 8);
  ctx.lineTo(222, 8);
  ctx.closePath();
  ctx.fillStyle = "#a33d1f";
  ctx.fill();
  // Lamp glow.
  const glow = ctx.createRadialGradient(226, -62, 4, 226, -62, 70);
  glow.addColorStop(0, "#ffe9a8cc");
  glow.addColorStop(1, "#ffe9a800");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(226, -62, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.arc(226, -62, 11, 0, Math.PI * 2);
  ctx.fill();
  // Wheels.
  for (const [wx, wr] of [[-30, 30], [52, 34], [140, 34], [205, 24]]) {
    ctx.beginPath();
    ctx.arc(wx, 6, wr, 0, Math.PI * 2);
    ctx.fillStyle = "#2c170c";
    ctx.fill();
    ctx.strokeStyle = "#c96f35";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(wx, 6, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#c96f35";
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemySprite(ctx, enemy, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#00000066";
  ctx.beginPath();
  ctx.ellipse(0, 58, 74, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  if (enemy.sprite === "wolf") {
    ctx.fillStyle = "#4d3a33";
    ctx.beginPath();
    ctx.ellipse(0, 6, 76, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-58, -18);
    ctx.lineTo(-108, 2);
    ctx.lineTo(-64, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3a2b26";
    for (const lx of [-44, -18, 30, 56]) ctx.fillRect(lx, 30, 13, 30);
    ctx.fillStyle = "#ffb03a";
    ctx.beginPath();
    ctx.arc(-72, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ff8a3d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(70, -12);
    ctx.quadraticCurveTo(112, -34, 104, 8);
    ctx.stroke();
    ctx.fillStyle = "#e4572e";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-30 + i * 22, -30);
      ctx.lineTo(-20 + i * 22, -52 - (i % 2) * 8);
      ctx.lineTo(-10 + i * 22, -28);
      ctx.closePath();
      ctx.fill();
    }
  } else if (enemy.sprite === "wraith") {
    const grad = ctx.createLinearGradient(0, -110, 0, 60);
    grad.addColorStop(0, "#7d8aa0");
    grad.addColorStop(1, "#39424f00");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -112);
    ctx.quadraticCurveTo(56, -80, 48, 10);
    ctx.lineTo(30, 56);
    ctx.lineTo(12, 22);
    ctx.lineTo(-8, 58);
    ctx.lineTo(-26, 20);
    ctx.lineTo(-46, 52);
    ctx.quadraticCurveTo(-54, -70, 0, -112);
    ctx.fill();
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath();
    ctx.arc(-16, -74, 7, 0, Math.PI * 2);
    ctx.arc(16, -74, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffd23e";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(44, -30);
    ctx.lineTo(84, -84);
    ctx.stroke();
    ctx.fillStyle = "#ff5a3c";
    ctx.beginPath();
    ctx.arc(88, -92, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    ctx.arc(88, -92, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.sprite === "brute") {
    rr(ctx, -62, -78, 124, 128, 34);
    ctx.fillStyle = "#6e3d22";
    ctx.fill();
    ctx.strokeStyle = "#2c170c";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#3a2012";
    ctx.fillRect(-18, -128, 36, 56);
    ctx.fillRect(-28, -140, 56, 16);
    ctx.fillStyle = "#ffb03a";
    ctx.beginPath();
    ctx.arc(-24, -40, 8, 0, Math.PI * 2);
    ctx.arc(24, -40, 8, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, -34, -8, 68, 34, 8);
    ctx.fillStyle = "#241108";
    ctx.fill();
    ctx.fillStyle = "#ff8a3d";
    for (let i = 0; i < 4; i++) ctx.fillRect(-28 + i * 16, -4, 9, 26);
    ctx.fillStyle = "#54301c";
    rr(ctx, -104, -58, 40, 96, 18);
    ctx.fill();
    rr(ctx, 64, -58, 40, 96, 18);
    ctx.fill();
    ctx.fillStyle = "#2c170c";
    ctx.fillRect(-52, 48, 34, 16);
    ctx.fillRect(20, 48, 34, 16);
  } else if (enemy.sprite === "imp") {
    ctx.fillStyle = "#a33d1f";
    ctx.beginPath();
    ctx.ellipse(0, 4, 40, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-30, -34);
    ctx.lineTo(-52, -78);
    ctx.lineTo(-12, -48);
    ctx.moveTo(30, -34);
    ctx.lineTo(52, -78);
    ctx.lineTo(12, -48);
    ctx.fill();
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath();
    ctx.arc(-14, -16, 6, 0, Math.PI * 2);
    ctx.arc(14, -16, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffd23e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 8, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = "#a33d1f";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-38, 10);
    ctx.lineTo(-70, 38);
    ctx.moveTo(38, 10);
    ctx.lineTo(70, -16);
    ctx.stroke();
    ctx.fillStyle = "#ffb03a";
    ctx.beginPath();
    ctx.arc(74, -24, 11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // The Terminus Engine: a rival locomotive, bigger and meaner.
    ctx.scale(-1.25, 1.25);
    drawTrain(ctx, -40, 30, 1);
    ctx.scale(-0.8, 0.8);
    ctx.fillStyle = "#ff3b30";
    ctx.beginPath();
    ctx.arc(-150, -70, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const INTENT_STYLE = {
  attack: { icon: "⚔", color: "#ff5a3c" },
  charge: { icon: "⬆", color: "#ffc46b" },
  shield: { icon: "▦", color: "#9fd8ff" },
  burn: { icon: "♨", color: "#ff8a3d" },
  summon: { icon: "✚", color: "#b8e986" },
};

function drawEnemy(ctx, enemy, x, y, scale, targeted) {
  const style = INTENT_STYLE[enemy.intent.kind];
  // Intent bubble: the telegraph the whole game plans around.
  const bonus = (enemy.charge || 0) + (enemy.power || 0);
  const label = `${style.icon} ${enemy.intent.label}${bonus && enemy.intent.kind === "attack" ? ` +${bonus}` : ""}`;
  ctx.font = "800 21px Georgia, serif";
  const tw = ctx.measureText(label).width + 30;
  rr(ctx, x - tw / 2, y - 196 * scale, tw, 38, 19);
  ctx.fillStyle = "#170d07ee";
  ctx.fill();
  ctx.strokeStyle = style.color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, label, x, y - 196 * scale + 20, 21, style.color, "center", "800");
  if (targeted) {
    ctx.strokeStyle = "#ffd23e";
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(x, y - 30 * scale, 104 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawEnemySprite(ctx, enemy, x, y, scale);
  text(ctx, enemy.name, x, y + 92 * scale, 20, INK, "center", "800");
  // HP bar.
  const bw = 168 * scale;
  rr(ctx, x - bw / 2, y + 104 * scale, bw, 20, 10);
  ctx.fillStyle = "#170d07";
  ctx.fill();
  rr(ctx, x - bw / 2, y + 104 * scale, bw * Math.max(0, enemy.hp / enemy.maxHp), 20, 10);
  ctx.fillStyle = "#e4572e";
  ctx.fill();
  text(ctx, `${enemy.hp}/${enemy.maxHp}`, x, y + 115 * scale, 16, "#fff3e0", "center", "800");
  const badges = [];
  if (enemy.block > 0) badges.push(`▦ ${enemy.block}`);
  if (enemy.burn > 0) badges.push(`♨ burn ${enemy.burn}`);
  if (enemy.rattled > 0) badges.push(`≋ rattled ${enemy.rattled}`);
  if (enemy.charge > 0) badges.push(`⬆ +${enemy.charge}`);
  if (badges.length) {
    text(ctx, badges.join("   "), x, y + 140 * scale, 17, EMBER_HOT, "center", "800");
  }
}

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const def = CARD_DEFS[card.id];
  const kindColor = { attack: "#a33d1f", skill: "#7a5a24", power: "#5d3a8a" }[def.kind];
  ctx.save();
  if (opts.lift) ctx.translate(0, -26);
  if (opts.dim) ctx.globalAlpha = 0.55;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = "#f3dfba";
  ctx.fill();
  ctx.strokeStyle = opts.selected ? "#ffd23e" : "#5d3c20";
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.stroke();
  rr(ctx, x, y, w, 44, 14);
  ctx.fillStyle = kindColor;
  ctx.fill();
  ctx.fillRect(x, y + 30, w, 14);
  const title = def.name + (card.upgraded ? "+" : "");
  const titleSize = title.length > 14 ? 14 : title.length > 11 ? 15 : w > 170 ? 19 : 16;
  text(ctx, title, x + w / 2 + 16, y + 23, titleSize, "#fff3e0", "center", "800");
  // Cost orb.
  ctx.beginPath();
  ctx.arc(x + 24, y + 24, 21, 0, Math.PI * 2);
  ctx.fillStyle = "#ff8a3d";
  ctx.fill();
  ctx.strokeStyle = "#7a3c10";
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, String(def.cost), x + 24, y + 25, 24, "#2c170c", "center", "900");
  // Art glyph panel.
  rr(ctx, x + 12, y + 54, w - 24, h * 0.34, 10);
  const grad = ctx.createLinearGradient(x, y + 54, x, y + 54 + h * 0.34);
  grad.addColorStop(0, "#4a2c17");
  grad.addColorStop(1, "#8a4a20");
  ctx.fillStyle = grad;
  ctx.fill();
  text(ctx, def.glyph, x + w / 2, y + 54 + h * 0.17, 52, EMBER_HOT, "center", "900");
  text(ctx, def.kind.toUpperCase(), x + w / 2, y + 66 + h * 0.34, 13, "#8a5a34", "center", "800");
  const body = card.upgraded ? upgradedText(def) : def.text;
  wrap(ctx, body, x + w / 2, y + 92 + h * 0.34, w - 26, w > 170 ? 17 : 15, "#3a2412", 21);
  ctx.restore();
}

function messageBar(ctx, run) {
  const y = run.screen === "combat" ? 80 : 648;
  rr(ctx, 340, y, 600, 38, 19);
  ctx.fillStyle = PANEL;
  ctx.fill();
  text(ctx, run.message, 640, y + 20, 18, INK, "center", "700");
}

function drawCombat(ctx, run, ui, hits) {
  const c = run.combat;
  drawTrain(ctx, 90, 448, 1.05);
  // Player status under the train.
  const badges = [];
  if (c.plating > 0) badges.push(`▦ plating ${c.plating}`);
  if (c.stoked > 0) badges.push(`♨ stoked ${c.stoked}`);
  if (c.burn > 0) badges.push(`🔥 burn ${c.burn}`);
  if (c.powers.length) badges.push("♥ furnace heart");
  text(ctx, badges.join("   ") || "no plating — brace!", 210, 512, 19,
    c.plating > 0 ? "#9fd8ff" : "#ff9a7a", "center", "800");
  text(ctx, `TURN ${c.turn}`, 210, 110, 24, DIM, "center", "800");

  const n = c.enemies.length;
  const slots = n === 1 ? [880] : n === 2 ? [700, 1030] : n === 3 ? [600, 860, 1120] : [540, 760, 980, 1180];
  const scale = n <= 2 ? 1.05 : 0.86;
  c.enemies.forEach((enemy, i) => {
    const x = slots[i];
    const y = 360;
    const targeted = ui.selected !== null
      && CARD_DEFS[c.hand[ui.selected]?.id]?.target === "enemy";
    drawEnemy(ctx, enemy, x, y, scale, targeted);
    hits.push({ x: x - 105, y: y - 190, w: 210, h: 330, action: "enemy", uid: enemy.uid });
  });

  // Steam orb, huge.
  ctx.beginPath();
  ctx.arc(92, 648, 56, 0, Math.PI * 2);
  ctx.fillStyle = "#ff8a3d";
  ctx.fill();
  ctx.strokeStyle = "#7a3c10";
  ctx.lineWidth = 5;
  ctx.stroke();
  text(ctx, `${c.steam}/${c.maxSteam}`, 92, 640, 34, "#2c170c", "center", "900");
  text(ctx, "STEAM", 92, 672, 15, "#2c170c", "center", "900");
  // Piles.
  text(ctx, `🂠 draw ${c.drawPile.length}`, 92, 566, 19, INK, "center", "800");
  text(ctx, `discard ${c.discard.length}`, 196, 566, 17, DIM, "center", "700");
  text(ctx, `exhaust ${c.exhaust.length}`, 196, 592, 17, DIM, "center", "700");

  // Hand of cards.
  const cw = 158;
  const ch = 216;
  const total = c.hand.length * (cw + 12) - 12;
  const startX = 640 - total / 2 + 40;
  c.hand.forEach((card, i) => {
    const x = startX + i * (cw + 12);
    const y = 566;
    const def = CARD_DEFS[card.id];
    drawCard(ctx, card, x, y, cw, ch, {
      selected: ui.selected === i,
      lift: ui.selected === i || ui.hover === i,
      dim: def.cost > c.steam,
    });
    text(ctx, String(i + 1), x + cw - 16, y + ch - 14, 15, "#8a5a34", "center", "800");
    hits.push({ x, y: y - 26, w: cw, h: ch + 26, action: "card", index: i });
  });

  // End turn button.
  rr(ctx, 1096, 612, 158, 76, 16);
  ctx.fillStyle = "#a33d1f";
  ctx.fill();
  ctx.strokeStyle = EMBER_HOT;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, "END TURN", 1175, 642, 23, "#fff3e0", "center", "900");
  text(ctx, "press E", 1175, 668, 15, "#ffd98a", "center", "700");
  hits.push({ x: 1096, y: 612, w: 158, h: 76, action: "endTurn" });
  text(ctx, "Click a card, then a target · 1-9 select · E end turn · R new run",
    24, 548, 15, DIM, "left", "600");
}

function nodeXY(node) {
  return { x: 96 + node.col * 118, y: 210 + node.lane * 168 };
}

function drawMap(ctx, run, ui, hits) {
  text(ctx, "THE LINE EAST — choose your next station", 640, 108, 30, EMBER_HOT, "center", "900");
  const reachable = reachableStations(run);
  // Edges.
  for (const node of run.map) {
    const a = nodeXY(node);
    for (const nextId of node.next) {
      const b = nodeXY(mapNode(run, nextId));
      const live = run.at === node.id || (!run.at && node.col === 0);
      ctx.strokeStyle = live ? "#ffb03a" : "#6e4a2a";
      ctx.lineWidth = live ? 5 : 3;
      ctx.setLineDash(live ? [] : [7, 7]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 14, b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of run.map) {
    const { x, y } = nodeXY(node);
    const kind = STATION_KINDS[node.kind];
    const isHere = run.at === node.id;
    const canGo = reachable.includes(node.id);
    const done = run.visited.includes(node.id) && !isHere;
    const r = node.kind === "boss" ? 46 : 36;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = isHere ? "#ff8a3d" : canGo ? "#5d3c20" : done ? "#3a2b20" : "#2c1d12";
    ctx.fill();
    ctx.strokeStyle = canGo ? "#ffd23e" : node.kind === "boss" ? "#ff5a3c" : "#8a5a34";
    ctx.lineWidth = canGo ? 5 : 3;
    ctx.stroke();
    text(ctx, kind.glyph, x, y - 4, node.kind === "boss" ? 34 : 28,
      done ? DIM : INK, "center", "900");
    text(ctx, kind.label, x, y + r + 20, 15,
      node.kind === "boss" ? "#ff9a7a" : canGo ? EMBER_HOT : DIM, "center", "800");
    if (canGo) hits.push({ x: x - r, y: y - r, w: r * 2, h: r * 2 + 26, action: "station", id: node.id });
  }
  if (run.at) {
    const { x, y } = nodeXY(mapNode(run, run.at));
    drawTrain(ctx, x - 66, y - 58, 0.42);
  }
  text(ctx, "⚔ fight    ★ elite (relic)    ✚ water tower (repair / forge)    ⚖ scrap yard (shop)    ⬢ the Terminus Engine ends the run",
    640, 742, 18, DIM, "center", "700");
  void ui;
}

function bigButton(ctx, hits, x, y, w, h, label, action, extra = {}) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = "#a33d1f";
  ctx.fill();
  ctx.strokeStyle = EMBER_HOT;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2, 21, "#fff3e0", "center", "900");
  hits.push({ x, y, w, h, action, ...extra });
}

function drawReward(ctx, run, ui, hits) {
  text(ctx, "TRACK CLEAR — choose a new order", 640, 120, 34, EMBER_HOT, "center", "900");
  if (run.reward.relic) {
    text(ctx, `Relic claimed: ${RELIC_DEFS[run.reward.relic].glyph} ${RELIC_DEFS[run.reward.relic].name} — ${RELIC_DEFS[run.reward.relic].text}`,
      640, 162, 20, "#b8e986", "center", "800");
  }
  run.reward.offers.forEach((card, i) => {
    const x = 300 + i * 250;
    drawCard(ctx, card, x, 210, 210, 292, { lift: ui.hover === i });
    hits.push({ x, y: 184, w: 210, h: 320, action: "reward", index: i });
  });
  bigButton(ctx, hits, 540, 556, 200, 60, "Skip (+0)", "reward", { index: -1 });
  void ui;
}

function drawRest(ctx, run, ui, hits) {
  text(ctx, "WATER TOWER — rest stop", 640, 116, 34, EMBER_HOT, "center", "900");
  bigButton(ctx, hits, 190, 190, 400, 84,
    `✚ Repair hull +${Math.floor(run.maxHull * 0.3)}`, "restRepair");
  text(ctx, "or forge one card stronger (click it):", 880, 214, 20, INK, "center", "800");
  const unupgraded = run.deck.map((card, i) => ({ card, i })).filter(({ card }) => !card.upgraded);
  unupgraded.slice(0, 8).forEach(({ card, i }, k) => {
    const x = 640 + (k % 4) * 152;
    const y = 252 + Math.floor(k / 4) * 236;
    drawCard(ctx, card, x, y, 140, 196, {});
    hits.push({ x, y, w: 140, h: 196, action: "restUpgrade", index: i });
  });
  drawTrain(ctx, 120, 470, 0.9);
  void ui;
}

function drawShop(ctx, run, ui, hits) {
  text(ctx, "SCRAP YARD — everything must go", 640, 116, 34, EMBER_HOT, "center", "900");
  run.shop.offers.forEach((offer, i) => {
    const x = 170 + i * 250;
    drawCard(ctx, offer.card, x, 180, 200, 278, { dim: offer.sold || run.scrap < offer.price });
    text(ctx, offer.sold ? "SOLD" : `⚙ ${offer.price} scrap`, x + 100, 492, 21,
      offer.sold ? DIM : EMBER_HOT, "center", "900");
    if (!offer.sold) hits.push({ x, y: 180, w: 200, h: 300, action: "shopBuy", index: i });
  });
  if (run.shop.relic) {
    const relic = RELIC_DEFS[run.shop.relic.id];
    rr(ctx, 940, 180, 230, 278, 14);
    ctx.fillStyle = "#33200f";
    ctx.fill();
    ctx.strokeStyle = EMBER;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, relic.glyph, 1055, 250, 64, EMBER_HOT, "center", "900");
    wrap(ctx, relic.name, 1055, 316, 200, 21, INK, 26);
    wrap(ctx, relic.text, 1055, 372, 196, 16, DIM, 21);
    text(ctx, run.shop.relic.sold ? "SOLD" : `⚙ ${run.shop.relic.price} scrap`,
      1055, 492, 21, run.shop.relic.sold ? DIM : EMBER_HOT, "center", "900");
    if (!run.shop.relic.sold) {
      hits.push({ x: 940, y: 180, w: 230, h: 300, action: "shopRelic" });
    }
  }
  text(ctx, run.shop.removed
    ? "A card was struck from the deck."
    : `Strike a card from the deck for ⚙ ${run.shop.removePrice} (click a small card):`,
    640, 548, 19, INK, "center", "800");
  if (!run.shop.removed) {
    run.deck.slice(0, 10).forEach((card, i) => {
      const x = 150 + i * 100;
      drawCard(ctx, card, x, 578, 92, 128, { dim: run.scrap < run.shop.removePrice });
      hits.push({ x, y: 578, w: 92, h: 128, action: "shopRemove", index: i });
    });
  }
  bigButton(ctx, hits, 1040, 640, 190, 62, "Leave ➤", "leaveShop");
  void ui;
}

function drawEnd(ctx, run, hits) {
  const won = run.screen === "win";
  drawTrain(ctx, 330, 470, 1.5);
  rr(ctx, 300, 130, 680, 300, 22);
  ctx.fillStyle = "#170d07e8";
  ctx.fill();
  ctx.strokeStyle = won ? "#ffd23e" : "#ff5a3c";
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, won ? "THE LINE IS OPEN!" : "THE TRAIN STOPS", 640, 196, 46,
    won ? "#ffd23e" : "#ff9a7a", "center", "900");
  wrap(ctx, run.message, 640, 252, 600, 21, INK, 28);
  text(ctx,
    `${run.stats.stations} stations · ${run.stats.fights} fights · ${run.stats.cardsPlayed} orders given · ${run.stats.damageDealt} damage dealt · deck of ${run.deck.length}`,
    640, 330, 19, DIM, "center", "700");
  bigButton(ctx, hits, 490, 364, 300, 62, "New run (R)", "newRun");
}

export function drawScene(ctx, run, ui) {
  const hits = [];
  backdrop(ctx, run);
  topBar(ctx, run);
  if (run.screen === "combat") drawCombat(ctx, run, ui, hits);
  else if (run.screen === "map") drawMap(ctx, run, ui, hits);
  else if (run.screen === "reward") drawReward(ctx, run, ui, hits);
  else if (run.screen === "rest") drawRest(ctx, run, ui, hits);
  else if (run.screen === "shop") drawShop(ctx, run, ui, hits);
  else drawEnd(ctx, run, hits);
  if (run.screen === "combat" || run.screen === "map") messageBar(ctx, run);
  // Floating damage numbers.
  for (const f of ui.floaters || []) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 900);
    text(ctx, f.text, f.x, f.y - f.t * 0.05, 30, f.color, "center", "900");
    ctx.globalAlpha = 1;
  }
  return hits;
}
