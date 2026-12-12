// Card, enemy and relic definitions for EMBERLINE.
// Cards are orders the conductor gives the crew of the last train.

export const CARD_DEFS = {
  rivet_gun: {
    name: "Rivet Gun", cost: 1, kind: "attack", target: "enemy", glyph: "✦",
    text: "Deal 6 damage.", dmg: 6,
  },
  boiler_slam: {
    name: "Boiler Slam", cost: 2, kind: "attack", target: "enemy", glyph: "♨",
    text: "Deal 14 damage.", dmg: 14,
  },
  plating: {
    name: "Rivet Plating", cost: 1, kind: "skill", target: "self", glyph: "▦",
    text: "Gain 7 plating.", block: 7,
  },
  stoke: {
    name: "Stoke the Fire", cost: 1, kind: "skill", target: "self", glyph: "♨",
    text: "Gain 2 stoked. Attacks deal +1 each.", stoked: 2,
  },
  coal_shovel: {
    name: "Coal Shovel", cost: 0, kind: "attack", target: "enemy", glyph: "⚒",
    text: "Deal 3 damage. Draw 1.", dmg: 3, draw: 1,
  },
  whistle_blast: {
    name: "Whistle Blast", cost: 2, kind: "attack", target: "all", glyph: "≋",
    text: "Deal 7 damage to ALL enemies.", dmg: 7,
  },
  coupling_chain: {
    name: "Coupling Chain", cost: 1, kind: "attack", target: "enemy", glyph: "⛓",
    text: "Deal 4 damage twice.", dmg: 4, hits: 2,
  },
  brake_sparks: {
    name: "Brake Sparks", cost: 1, kind: "attack", target: "enemy", glyph: "✧",
    text: "Deal 5. Apply 2 burn.", dmg: 5, burn: 2,
  },
  ash_screen: {
    name: "Ash Screen", cost: 1, kind: "skill", target: "self", glyph: "☁",
    text: "Gain 5 plating. Draw 1.", block: 5, draw: 1,
  },
  full_steam: {
    name: "Full Steam", cost: 0, kind: "skill", target: "self", glyph: "➤",
    text: "Gain 1 steam. Exhaust.", steam: 1, exhaust: true,
  },
  overpressure: {
    name: "Overpressure", cost: 2, kind: "attack", target: "enemy", glyph: "⬢",
    text: "Deal 10. Gain 1 stoked.", dmg: 10, stoked: 1,
  },
  patch_crew: {
    name: "Patch Crew", cost: 1, kind: "skill", target: "self", glyph: "✚",
    text: "Repair 4 hull. Exhaust.", heal: 4, exhaust: true,
  },
  signal_flare: {
    name: "Signal Flare", cost: 1, kind: "skill", target: "enemy", glyph: "☀",
    text: "Apply 2 rattled. Draw 1.", rattled: 2, draw: 1,
  },
  furnace_heart: {
    name: "Furnace Heart", cost: 2, kind: "power", target: "self", glyph: "♥",
    text: "Power: +1 steam each turn.", power: "furnace", exhaust: true,
  },
  ram_prow: {
    name: "Ram Prow", cost: 3, kind: "attack", target: "enemy", glyph: "▲",
    text: "Deal 22 damage.", dmg: 22,
  },
  sandbags: {
    name: "Sandbag Wall", cost: 2, kind: "skill", target: "self", glyph: "▤",
    text: "Gain 13 plating.", block: 13,
  },
  timetable: {
    name: "Timetable", cost: 1, kind: "skill", target: "self", glyph: "☰",
    text: "Draw 2 cards.", draw: 2,
  },
  ember_volley: {
    name: "Ember Volley", cost: 2, kind: "attack", target: "all", glyph: "❋",
    text: "Deal 4 to ALL. Apply 1 burn to ALL.", dmg: 4, burn: 1,
  },
  last_coal: {
    name: "The Last Coal", cost: 1, kind: "attack", target: "enemy", glyph: "◆",
    text: "Deal 9. Exhaust.", dmg: 9, exhaust: true,
  },
  conductor_call: {
    name: "Conductor's Call", cost: 1, kind: "skill", target: "self", glyph: "♪",
    text: "Draw 1. Gain 1 steam. Exhaust.", draw: 1, steam: 1, exhaust: true,
  },
};

export const STARTER_DECK = [
  "rivet_gun", "rivet_gun", "rivet_gun", "rivet_gun",
  "plating", "plating", "plating", "plating",
  "coal_shovel", "stoke",
];

export const REWARD_POOL = Object.keys(CARD_DEFS).filter(
  (id) => !STARTER_DECK.includes(id) || id === "stoke",
);

export function upgradedText(def) {
  const bits = [];
  if (def.dmg) bits.push(`Deal ${def.dmg + 3}${def.hits ? ` x${def.hits}` : ""}${def.target === "all" ? " to ALL" : ""}.`);
  if (def.block) bits.push(`Gain ${def.block + 4} plating.`);
  if (def.burn) bits.push(`Apply ${def.burn + 1} burn${def.target === "all" ? " to ALL" : ""}.`);
  if (def.rattled) bits.push(`Apply ${def.rattled + 1} rattled.`);
  if (def.stoked) bits.push(`Gain ${def.stoked + 1} stoked.`);
  if (def.heal) bits.push(`Repair ${def.heal + 3} hull.`);
  if (def.draw) bits.push(`Draw ${def.draw}.`);
  if (def.steam) bits.push(`Gain ${def.steam} steam.`);
  if (def.power) bits.push("Power: +1 steam each turn.");
  if (def.exhaust) bits.push("Exhaust.");
  return bits.join(" ");
}

// Enemy kinds: hp range, sprite key, and the intent cycle the judge can read.
export const ENEMY_DEFS = {
  ash_wolf: {
    name: "Ash Wolf", hp: [16, 22], sprite: "wolf",
    intents: [
      { kind: "attack", amount: 6, label: "Bite 6" },
      { kind: "attack", amount: 4, hits: 2, label: "Snap 4x2" },
      { kind: "charge", amount: 3, label: "Howl +3" },
    ],
  },
  signal_wraith: {
    name: "Signal Wraith", hp: [20, 26], sprite: "wraith",
    intents: [
      { kind: "attack", amount: 8, label: "Hex 8" },
      { kind: "burn", amount: 2, label: "Cinder 2" },
      { kind: "shield", amount: 9, label: "Shroud 9" },
    ],
  },
  boiler_brute: {
    name: "Boiler Brute", hp: [34, 42], sprite: "brute",
    intents: [
      { kind: "attack", amount: 11, label: "Slam 11" },
      { kind: "charge", amount: 4, label: "Stoke +4" },
      { kind: "attack", amount: 7, hits: 2, label: "Pound 7x2" },
    ],
  },
  cinder_imp: {
    name: "Cinder Imp", hp: [10, 14], sprite: "imp",
    intents: [
      { kind: "attack", amount: 5, label: "Jab 5" },
      { kind: "burn", amount: 1, label: "Spark 1" },
    ],
  },
  terminus_engine: {
    name: "THE TERMINUS ENGINE", hp: [95, 95], sprite: "boss",
    intents: [
      { kind: "attack", amount: 13, label: "Ram 13" },
      { kind: "summon", label: "Summon imp" },
      { kind: "attack", amount: 8, hits: 2, label: "Wheels 8x2" },
      { kind: "shield", amount: 14, label: "Iron 14" },
      { kind: "burn", amount: 3, label: "Furnace 3" },
    ],
  },
};

export const RELIC_DEFS = {
  brass_whistle: { name: "Brass Whistle", glyph: "♪", text: "Start each fight with 6 plating." },
  spare_boiler: { name: "Spare Boiler", glyph: "♨", text: "+1 steam on turn 1 of each fight." },
  iron_timetable: { name: "Iron Timetable", glyph: "☰", text: "Draw 6 cards on turn 1." },
  ember_lantern: { name: "Ember Lantern", glyph: "☀", text: "Enemies start with 1 burn." },
  padded_cab: { name: "Padded Cab", glyph: "▦", text: "+10 max hull, repair 10 now." },
};
