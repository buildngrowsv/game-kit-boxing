import type { KitConfig } from "../../../src/lib/game-studio/kits/contract";
import type { Footwork } from "./footwork";
import type { FighterPose } from "../pose";

export type Pair<T = number> = [T, T];
export type Side = 0 | 1;
export type Punch = "jab" | "cross" | "body";
export type Attack = Punch | "feint";
export type Technique = Attack | "slip" | "clinch";
export type Tactic = Technique | "guard";
export type Choice = "rest" | "power" | "legs";
export type Action = Technique | Choice | "start" | "rematch" | "next" | "new";

/** Send x and guard every held tick. Actions are edges, with an 11-tick input buffer. */
export interface BoutInput {
  x?: number;
  circle?: number;
  guard?: boolean;
  action?: Action;
}

export interface Card {
  points: Pair;
  down: Pair;
  hits: Pair;
  thrown: Pair;
  body: Pair;
  counters: Pair;
}

export type Advice = "slip" | "counter" | "feint" | "rest" | "close" | "body" | "vary" | "guard" | "clinch";
export interface BoutState {
  phase: "warmup" | "fight" | "count" | "corner" | "result";
  tick: number;
  level: Side | 2;
  rival: string;
  ringName: string;
  coach: boolean;
  round: number;
  time: number;
  count: number;
  poses: Pair<FighterPose>;
  floor: Footwork;
  current: Card;
  /** At the corner and result the last card is also current. */
  cards: Card[];
  score: Pair;
  result: { outcome: 1 | 0 | -1; method: "points" | "tko" } | null;
  threat: Attack | null;
  advice: Advice | null;
  /** Opponent's read of the player's most-used tactic at the last bell. */
  adapt: Tactic | null;
  /** Remaining frames to start a counter or attack the feinted opponent upstairs. */
  counter: number;
  opening: number;
  bonus: Choice | "none";
  options: { id: Choice; health: number; power: number; speed: number; regen: number }[];
}

export interface BoutEvent {
  type: "bell" | "tell" | "swing" | "hit" | "counter" | "block" | "parry" | "break" | "slip"
    | "miss" | "clinch" | "opening" | "down" | "count" | "corner" | "result" | "tired" | "adapt";
  step: number;
  /** Beneficiary of a defence or score, fallen fighter for a count. */
  side: Side;
  move?: Attack;
  amount?: number;
  score?: number;
  combo?: number;
}

export const HZ = 60;
export const POST = 2.63;
export const CONTACT = .65;
export const CLINCH_REACH = 1.02;
export const TIE_TICKS = 54;
export const COUNT_BEAT = 24;
export const SIDES = [0, 1] as const;
export const other = (side: Side): Side => side === 0 ? 1 : 0;
export const facing = (side: Side): 1 | -1 => side === 0 ? 1 : -1;
export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
export function ease(u: number) {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
}

export const opponents: {
  name: string; speed: number; rest: number; read: number; lead: number; power: number; style: Attack[];
}[] = [
  { name: "Teo Costa", speed: 1.55, rest: 35, read: 13, lead: 19, power: .88,
    style: ["cross", "jab", "body", "jab", "cross", "body"] },
  { name: "Javi Flint", speed: 2.1, rest: 25, read: 10, lead: 14, power: .96,
    style: ["jab", "body", "jab", "feint", "cross", "jab"] },
  { name: "Sol Vega", speed: 2.25, rest: 16, read: 8, lead: 10, power: 1.07,
    style: ["body", "cross", "feint", "body", "jab", "cross"] },
];

export function rules(config: Readonly<KitConfig>) {
  const integer = (key: string, fallback: number, min: number, max: number) => {
    const n = config[key];
    return typeof n === "number" && Number.isInteger(n) ? clamp(n, min, max) : fallback;
  };
  return {
    ringName: typeof config.ringName === "string" ? config.ringName.trim() : "Nico",
    coach: config.coach !== false,
    rounds: integer("rounds", 3, 1, 3),
    duration: integer("roundSeconds", 30, 20, 60) * HZ,
    bodyDrain: integer("bodyDrain", 18, 6, 30),
    recovery: integer("recovery", 20, 12, 32),
    pace: config.rivalPressure === "club" ? 1.35 : config.rivalPressure === "elite" ? .76 : 1,
    tell: config.tell === "dip" ? -1 as const : 1 as const,
    counterBonus: integer("counterBonus", 2, 0, 5),
    // Reach is hip to hip *at contact*. The plant advances the hip during windup.
    moves: {
      jab:   { wind: 8,  back: 15, reach: 1.05, plant: .09, cost: 10, damage: 6,  block: 10, stun: 11, pause: 3, push: 1.1, marks: 1 },
      cross: { wind: integer("crossFrames", 16, 12, 26),
                         back: 26, reach: 1.02, plant: .17, cost: 24, damage: 16, block: 29, stun: 20, pause: 5, push: 3.4, marks: 3 },
      body:  { wind: 13, back: 20, reach: .91,  plant: .13, cost: 16, damage: 9,  block: 15, stun: 14, pause: 4, push: .8,  marks: 2 },
      feint: { wind: 7,  back: 7,  reach: 0,    plant: .03, cost: 3,  damage: 0,  block: 0,  stun: 0,  pause: 0, push: 0,   marks: 0 },
    },
  };
}
export type Rules = ReturnType<typeof rules>;

export function blankCard(): Card {
  return { points: [0, 0], down: [0, 0], hits: [0, 0], thrown: [0, 0], body: [0, 0], counters: [0, 0] };
}

export function copyCard(c: Card): Card {
  return {
    points: [...c.points], down: [...c.down], hits: [...c.hits],
    thrown: [...c.thrown], body: [...c.body], counters: [...c.counters],
  };
}

export function judge(card: Card): Pair {
  const score = (side: Side) => 10 - Number(card.points[side] < card.points[other(side)]) - card.down[side];
  return [score(0), score(1)];
}

export function total(cards: Card[]): Pair {
  const score: Pair = [0, 0];
  for (const card of cards) {
    const points = judge(card);
    score[0] += points[0];
    score[1] += points[1];
  }
  return score;
}

export function options(hp: number): BoutState["options"] {
  const health = (n: number) => Math.min(100, Math.ceil(hp) + n);
  return [
    { id: "rest", health: health(39), power: 0, speed: 0, regen: 0 },
    { id: "power", health: health(13), power: 25, speed: 0, regen: 0 },
    { id: "legs", health: health(13), power: 0, speed: 26, regen: 11 },
  ];
}
