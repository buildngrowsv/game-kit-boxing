import { diagonal, limits, square } from "./footwork";
import {
  blankCard, COUNT_BEAT, other, SIDES, TIE_TICKS,
  type BoutState, type Card, type Pair, type Rules, type Side,
} from "./rules";

/**
 * Only these simulation fields cross the save boundary. Clocks, RNG, pending
 * reactions, hit stop and the buffered strike travel together. Camera samples,
 * derived scores, event queues and the render poses never come back as input.
 */
type Reader<T> = (raw: unknown) => T | undefined;
type Value<R> = R extends Reader<infer T> ? T : never;

function oneOf<const T extends readonly (string | number | boolean | null)[]>(...values: T): Reader<T[number]> {
  return raw => values.find(v => v === raw);
}
function number(min: number, max: number, integer = false): Reader<number> {
  return raw => typeof raw === "number" && raw >= min && raw <= max && (!integer || Number.isInteger(raw))
    ? raw : undefined;
}
const ticks = (max = Number.MAX_SAFE_INTEGER) => number(0, max, true);
function pair<T>(read: Reader<T>): Reader<Pair<T>> {
  return raw => {
    if (!Array.isArray(raw) || raw.length !== 2) return;
    const a = read(raw[0]), b = read(raw[1]);
    return a !== undefined && b !== undefined ? [a, b] : undefined;
  };
}
function fields<S extends Record<string, Reader<unknown>>>(schema: S): Reader<{ [K in keyof S]: Value<S[K]> }> {
  return raw => {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return;
    const copy = {} as { [K in keyof S]: Value<S[K]> };
    for (const key in schema) {
      if (!Object.hasOwn(raw, key)) return;
      const value = schema[key]((raw as Record<string, unknown>)[key]);
      if (value === undefined) return;
      copy[key] = value as Value<S[typeof key]>;
    }
    return copy;
  };
}

const flag = oneOf(true, false);
const attack = oneOf("jab", "body", "cross", "feint", null);
const readCard = fields({
  points: pair(ticks()), down: pair(ticks(2)), hits: pair(ticks()), thrown: pair(ticks()),
  body: pair(ticks()), counters: pair(ticks()),
});
const readHistory: Reader<Card[]> = raw => {
  if (!Array.isArray(raw) || raw.length > 2) return;
  const cards: Card[] = [];
  for (const item of raw) {
    const card = readCard(item);
    if (!card) return;
    cards.push(card);
  }
  return cards;
};
const readFighter = fields({
  x: number(-diagonal,diagonal), vx: number(-4, 4), walk: number(-8, 8), stride: number(-10, 10),
  push: number(-5, 5), health: number(0, 100), stamina: number(0, 100), winded: ticks(60),
  move: oneOf("jab", "cross", "body", "feint", "slip", null), age: ticks(96), lead: ticks(48),
  direction: number(-1, 1), guard: ticks(), stun: ticks(30), block: ticks(15),
  low: flag, recoil: number(0, 1), counter: ticks(60), riposte: flag, combo: ticks(3), chain: flag,
});
const readMind = fields({
  rest: ticks(150), decision: ticks(60), walk: number(-1, 1), retreat: ticks(90),
  cover: ticks(60), low: flag, opening: ticks(60), reaction: attack, wait: ticks(30),
  pattern: ticks(), last: attack, streak: ticks(),
});
const readHabits = fields({
  jab: ticks(), cross: ticks(), body: ticks(), feint: ticks(), guard: ticks(), slip: ticks(), clinch: ticks(),
});
const readFloor = fields({
  angle:number(-1e6,1e6),offset:number(-2.29,2.29),velocity:number(-1.61,1.61),stride:number(-1e6,1e6),
});
const readState = fields({
  floor: readFloor,
  phase: oneOf("warmup", "fight", "count", "corner", "result"),
  level: oneOf(0, 1, 2), tick: ticks(), clock: ticks(3600), rng: ticks(0xffffffff),
  bonus: oneOf("none", "rest", "power", "legs"), history: readHistory, current: readCard,
  adapt: oneOf("jab", "cross", "body", "feint", "guard", "slip", "clinch", null),
  habits: readHabits, mind: readMind, fighters: pair(readFighter),
  freeze: ticks(5), counted: ticks(COUNT_BEAT * 10), tie: ticks(TIE_TICKS), cooldown: ticks(180),
  buffer: oneOf("jab", "cross", "body", "feint", "slip", "clinch", null), buffered: ticks(11),
});

export type Machine = Value<typeof readState>;
export type Fighter = Value<typeof readFighter>;

export function fighter(x: number, health = 100, stamina = 100): Fighter {
  return {
    x, vx: 0, walk: 0, stride: 0, push: 0, health, stamina, winded: 0, move: null, age: 0,
    lead: 0, direction: 0, guard: 0, stun: 0, block: 0, low: false, recoil: 0, counter: 0,
    riposte: false, combo: 0, chain: false,
  };
}

export function mind(rest: number): Machine["mind"] {
  return {
    rest, decision: 0, walk: 0, retreat: 0, cover: 0, low: false, opening: 0, reaction: null,
    wait: 0, pattern: 0, last: null, streak: 0,
  };
}

export function begin(
  rules: Rules, seed: number, level: BoutState["level"], warmup = false, history: Card[] = [],
): Machine {
  const spot = warmup ? .56 : .72;
  return {
    floor:square(),
    phase: warmup ? "warmup" : "fight", level, tick: 0, clock: rules.duration,
    rng: (seed + level * 977 + history.length * 709) >>> 0,
    bonus: "none", history, current: blankCard(), adapt: null,
    habits: { jab: 0, cross: 0, body: 0, feint: 0, guard: 0, slip: 0, clinch: 0 },
    mind: mind(warmup ? 42 : 58), fighters: [fighter(-spot), fighter(spot)],
    freeze: 0, counted: 0, tie: 0, cooldown: 0, buffer: null, buffered: 0,
  };
}

export function falls(m: Machine, side: Side) {
  return m.history.reduce((n, c) => n + c.down[side], m.current.down[side]);
}

export const stopped = (m: Machine) => falls(m, 0) >= 2 || falls(m, 1) >= 2;

function validCard(card: Card, side: Side, rules: Rules) {
  const hits = card.hits[side], body = card.body[side], counters = card.counters[side];
  const marks = card.points[side] - counters * rules.counterBonus;
  // Once body marks are removed, the remaining hits can only be jabs or crosses.
  const additional = marks - hits - body;
  return hits <= card.thrown[side] && body <= hits && counters <= hits &&
    additional >= 0 && additional % 2 === 0 && additional <= 2 * (hits - body) &&
    card.down[other(side)] <= hits;
}

function validPhase(m: Machine, rules: Rules) {
  const fallen = m.fighters.some(f => f.health === 0);
  const last = m.history.length + 1 === rules.rounds;
  switch (m.phase) {
    case "warmup": return m.level === 0 && !m.history.length && m.clock === rules.duration && !m.counted;
    case "fight": return !m.counted && (m.freeze > 0 || (m.clock > 0 && !fallen));
    case "count": return fallen && !m.freeze && m.counted < COUNT_BEAT * (stopped(m) ? 10 : 8);
    case "corner": return !m.freeze && !m.counted && !m.clock && !last && !fallen;
    case "result": return !m.freeze && (stopped(m)
      ? fallen && m.counted === COUNT_BEAT * 10
      : last && !m.clock && !m.counted && !fallen);
  }
}

function consistent(m: Machine, rules: Rules) {
  const practice = m.phase === "warmup";
  const [low,high]=limits(m.floor);
  if(high-low<1.26 || m.fighters[0].x<low-1e-6 || m.fighters[1].x>high+1e-6)return false;
  if (m.clock > rules.duration || m.history.length >= rules.rounds ||
    (m.history.length === 0) !== (m.bonus === "none") ||
    (m.buffer === null) !== (m.buffered === 0) ||
    m.fighters[1].x - m.fighters[0].x < (m.tie ? .459 : .659) ||
    m.mind.opening > m.mind.cover || !validPhase(m, rules)) return false;
  for (const side of SIDES) {
    const f = m.fighters[side];
    if ((!f.move && f.age) || (f.move === "slip" && f.age >= 24) ||
      (f.move && f.move !== "slip" && f.age >= f.lead + rules.moves[f.move].wind + rules.moves[f.move].back) ||
      (f.health === 0 && !m.current.down[side]) || (falls(m, side) >= 2 && f.health > 0) ||
      (practice && (f.health !== 100 || m.current.down[side])) || falls(m, side) > 2 ||
      m.history.some(c => c.down[side] > 1) ||
      (!practice && m.current.thrown[side] > rules.duration - m.clock) ||
      m.history.some(c => c.thrown[side] > rules.duration) ||
      ![...m.history, m.current].every(c => validCard(c, side, rules))) return false;
  }
  return true;
}

// Cosmetic changes remain compatible. A change to a physical or scoring rule
// must start a fresh exchange so an earlier punch cannot be judged twice.
function signature(rules: Rules) {
  return [rules.rounds, rules.duration, rules.bodyDrain, rules.recovery, rules.pace,
    rules.counterBonus, rules.moves.cross.wind].join("/");
}
export function snapshot(m: Machine, rules: Rules, seed: number): Record<string, unknown> {
  return { version: 1, seed, rules: signature(rules), match: structuredClone(m) };
}
export function restore(raw: unknown, rules: Rules, seed: number): Machine | null {
  if (!raw || typeof raw !== "object") return null;
  const save = raw as Record<string, unknown>;
  if (save.version !== 1 || save.seed !== seed || save.rules !== signature(rules)) return null;
  // Older bookmarks were made along the centreline.
  if(!save.match || typeof save.match!=="object" || Array.isArray(save.match))return null;
  const state = readState({floor:square(),...save.match});
  return state && consistent(state, rules) ? state : null;
}
