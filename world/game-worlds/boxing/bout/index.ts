import type { KitConfig } from "../../../src/lib/game-studio/kits/contract";
import type { FighterPose } from "../pose";
import {
  clamp, CLINCH_REACH, CONTACT, copyCard, COUNT_BEAT, ease, facing, HZ, opponents, options, rules as readRules, SIDES,
  TIE_TICKS, total, type Advice, type BoutEvent, type BoutInput, type BoutState, type Choice,
  type Pair, type Rules, type Side,
} from "./rules";
import { limits, square } from "./footwork";
import { buffer, exchange, wind } from "./exchange";
import { tendency } from "./rival";
import { begin, falls, fighter, mind, restore, snapshot, stopped, type Machine } from "./state";

export { judge } from "./rules";
export type {
  Action, Advice, Attack, BoutEvent, BoutInput, BoutState, Card, Choice, Pair, Punch, Side, Tactic, Technique,
} from "./rules";

const active = (m: Machine) => m.phase === "fight" || m.phase === "warmup";
const done = (m: Machine) => m.phase === "corner" || m.phase === "result";
const count = (m: Machine) => 1 + Math.floor(m.counted / COUNT_BEAT);

function pose(m: Machine, rules: Rules, side: Side): FighterPose {
  const f = m.fighters[side];
  const p: FighterPose = {
    x: f.x, z: 0, facing: facing(side), move: "idle", progress: 0, tell: 0,
    health: f.health, stamina: f.stamina, walk: f.walk, stride: f.stride, recoil: f.recoil, low: f.low,
  };
  if(active(m) && (m.floor.stride||m.floor.velocity)){
    const turn=side?-.26:1;
    const speed=side ? m.floor.velocity/(m.fighters[1].x-m.fighters[0].x) : m.floor.velocity;
    p.lateral={stride:(side?m.floor.angle:m.floor.stride)*turn,speed:speed*turn};
  }
  if (m.phase === "corner") {
    p.move = "corner";
    p.x = -p.facing * 2.61;
    p.recoil = p.walk = 0;
  } else if (m.phase === "count" || m.phase === "result") {
    p.recoil = p.walk = 0;
    if (!f.health) {
      p.move = "down";
      p.progress = stopped(m) ? Math.min(.68, m.counted / (COUNT_BEAT * 8)) : m.counted / (COUNT_BEAT * 8);
    } else if (m.counted) {
      // Give the fallen boxer space without walking through them if their
      // opponent was backed up against a post.
      const retreat = -p.facing * Math.max(0, 2.25 + f.x * p.facing);
      const t = m.counted / 82;
      const [low,high]=limits(m.floor);
      p.x = clamp(p.x+retreat*ease(t),low,high);
      p.stride += p.x - f.x;
      p.walk = retreat * (ease(t) - ease(t - 1 / 82)) * HZ;
    }
  } else if (m.tie) {
    p.move = "clinch";
    p.progress = m.tie / TIE_TICKS;
  } else if (f.move && f.move !== "slip" && (!f.stun || f.age === wind(f, f.move, rules))) {
    p.move = f.move;
    const impact = wind(f, f.move, rules);
    if (f.age < impact) {
      // Load the shoulder slowly before the glove accelerates. CrossFrames
      // controls the actual stroke, while rival pressure controls the read.
      const held = f.lead ? .23 : 0;
      p.progress = f.age < f.lead ? held * f.age / f.lead :
        held + (CONTACT - held) * (f.age - f.lead) / rules.moves[f.move].wind;
      if (side && f.move === "cross") p.tell = rules.tell;
    } else {
      p.progress = CONTACT + (1 - CONTACT) * (f.age - impact) / rules.moves[f.move].back;
    }
  } else if (f.stun) {
    p.move = "hurt";
    p.progress = 1 - f.recoil;
  } else if (f.move === "slip") {
    p.move = "slip";
    p.progress = f.age / 24;
  } else if (f.guard) {
    p.move = "guard";
    p.progress = clamp(f.guard / 4);
  }
  return p;
}

function advice(m: Machine, threat: BoutState["threat"]): Advice | null {
  const [p, r] = m.fighters;
  if (m.phase === "count" || m.phase === "result" || m.tie) return null;
  if (m.phase === "corner") {
    if (p.health < 45 || p.stamina < 20) return "rest";
    if (m.current.body[1] > 1) return "slip";
    if (m.current.hits[0] * 2 < m.current.thrown[0]) return "close";
    return m.adapt ? "vary" : "feint";
  }
  if (p.counter || m.mind.opening) return "counter";
  if (threat === "cross" || threat === "body") return "slip";
  if (threat === "jab") return "guard";
  if (p.stamina < 23) return r.x - p.x <= CLINCH_REACH && !m.cooldown && p.stamina >= 8 ? "clinch" : "rest";
  if (r.x - p.x > 1.2) return "close";
  if (m.mind.streak >= 3 || (m.adapt && m.mind.last === m.adapt)) return "vary";
  if (r.guard && !r.low) return "body";
  return m.phase === "warmup" && m.tick < 40 ? "slip" : "feint";
}

function view(m: Machine, rules: Rules): BoutState {
  const poses: Pair<FighterPose> = [pose(m, rules, 0), pose(m, rules, 1)];
  const rival = poses[1];
  const threat = (rival.move === "jab" || rival.move === "cross" || rival.move === "feint" || rival.move === "body")
    && rival.progress < CONTACT ? rival.move : null;
  // A retained replay frame must keep its own card when the next shot lands.
  const current = copyCard(m.current);
  const cards = m.history.map(copyCard);
  if (done(m)) cards.push(current);
  const score = total(cards);
  const tko = stopped(m);
  const margin = tko ? Number(falls(m, 1) >= 2) - Number(falls(m, 0) >= 2) : score[0] - score[1];
  return {
    phase: m.phase, tick: m.tick, level: m.level, rival: opponents[m.level].name,
    ringName: rules.ringName, coach: rules.coach, round: m.history.length + 1,
    time: Math.ceil(m.clock / HZ), count: m.phase === "count" ? count(m) : 0,
    poses, floor:m.phase==="corner"?square():{...m.floor}, current, cards, score, threat, advice: advice(m, threat), adapt: m.adapt,
    result: m.phase === "result" ? {
      outcome: margin > 0 ? 1 : margin < 0 ? -1 : 0, method: tko ? "tko" : "points",
    } : null,
    counter: active(m) ? m.fighters[0].counter : 0,
    opening: active(m) ? m.mind.opening : 0,
    bonus: m.bonus, options: m.phase === "corner" ? options(m.fighters[0].health) : [],
  };
}

function finish(m: Machine, rules: Rules, events: BoutEvent[]) {
  m.phase = stopped(m) || m.history.length + 1 === rules.rounds ? "result" : "corner";
  if (m.phase === "corner") m.adapt = tendency(m);
  events.push({ type: m.phase, step: m.tick, side: 0, score: total([...m.history, m.current])[0] });
}

function nextRound(m: Machine, rules: Rules, seed: number, choice: Choice) {
  const next = begin(rules, seed, m.level, false, [...m.history, m.current]);
  const [p, r] = m.fighters;
  const perk = options(p.health).find(option => option.id === choice);
  next.fighters[0].health = perk?.health ?? p.health;
  next.fighters[1].health = Math.min(100, Math.ceil(r.health) + 22);
  next.tick = m.tick + 1;
  next.adapt = m.adapt;
  next.bonus = choice;
  return next;
}

function referee(m: Machine, rules: Rules, events: BoutEvent[]) {
  const fallen: Side = m.fighters[0].health ? 1 : 0;
  if (++m.counted >= COUNT_BEAT * (stopped(m) ? 10 : 8)) {
    if (stopped(m)) {
      finish(m, rules, events);
      return;
    }
    for (const side of SIDES) {
      m.fighters[side] = fighter(-facing(side) * .85, m.fighters[side].health || 69, 80);
    }
    m.floor = square();
    m.mind = mind(48);
    m.counted = m.cooldown = 0;
    m.phase = "fight";
    if (!m.clock) finish(m, rules, events);
    else events.push({ type: "bell", step: m.tick, side: 0 });
  } else if (m.counted % COUNT_BEAT === 0) {
    events.push({ type: "count", side: fallen, step: m.tick, amount: count(m) });
  }
}

function liveTick(m: Machine, rules: Rules, input: BoutInput, events: BoutEvent[]) {
  m.tick++;
  if (m.phase === "count") {
    referee(m, rules, events);
    return;
  }
  buffer(m, input.action);
  if (m.phase === "fight" && m.clock > 0) m.clock--;
  if (m.freeze) m.freeze--;
  else {
    exchange(m, rules, input, events);
    if (m.buffered && --m.buffered === 0) m.buffer = null;
  }
  if (m.freeze || m.phase === "warmup") return;
  if (m.fighters.some(f => f.health === 0)) {
    m.phase = "count";
    m.buffer = null;
    m.buffered = 0;
    for (const side of SIDES) {
      if (!m.fighters[side].health) events.push({ type: "down", side, step: m.tick });
    }
    events.push({ type: "count", side: m.fighters[0].health ? 1 : 0, step: m.tick, amount: 1 });
  } else if (!m.clock) finish(m, rules, events);
}

export interface Bout {
  readonly state: BoutState;
  readonly restored: boolean;
  /** Advance exactly 1/60s. Events belong to this tick alone. */
  step(input?: BoutInput): BoutEvent[];
  snapshot(): Record<string, unknown>;
}

export function createBout(config: Readonly<KitConfig>, seed: number, resume?: unknown): Bout {
  const rules = readRules(config);
  const saved = restore(resume, rules, seed);
  let m = saved ?? begin(rules, seed, 0, true);
  const state = view(m, rules);
  return {
    state,
    restored: !!saved,
    step(input = {}) {
      const events: BoutEvent[] = [];
      const { action } = input;
      if (action === "new") {
        m = begin(rules, seed, 0, true);
      } else if (action === "rematch" || (action === "start" && m.phase === "warmup") ||
        (action === "next" && m.level < 2 && state.result?.outcome === 1)) {
        const level = action === "next" ? (m.level === 0 ? 1 : 2) : m.level;
        m = begin(rules, seed, level);
        events.push({ type: "bell", step: m.tick, side: 0 });
      } else if (m.phase === "corner" && (action === "rest" || action === "power" || action === "legs")) {
        m = nextRound(m, rules, seed, action);
        events.push({ type: "bell", step: m.tick, side: 0 });
        if (m.adapt) events.push({ type: "adapt", step: m.tick, side: 1 });
      } else if (!done(m)) liveTick(m, rules, input, events);
      else return events;
      Object.assign(state, view(m, rules));
      return events;
    },
    snapshot: () => snapshot(m, rules, seed),
  };
}
