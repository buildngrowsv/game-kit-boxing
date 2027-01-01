import {
  clamp, CLINCH_REACH, ease, facing, HZ, opponents, other, SIDES, TIE_TICKS,
  type Attack, type BoutEvent, type BoutInput, type Punch, type Rules, type Side,
} from "./rules";
import { circle, limits, stridePeriod } from "./footwork";
import { observe, opponent, type Intent } from "./rival";
import type { Fighter, Machine } from "./state";

export function buffer(m: Machine, action: BoutInput["action"]) {
  if (action === "jab" || action === "cross" || action === "body" ||
    action === "feint" || action === "slip" || action === "clinch") {
    m.buffer = action;
    m.buffered = 11;
  }
}

export function wind(f: Fighter, move: Attack, rules: Rules) {
  return f.lead + rules.moves[move].wind;
}

function release(f: Fighter) {
  f.move = null;
  f.age = f.lead = f.combo = 0;
  f.riposte = f.chain = false;
}

function advance(m: Machine, rules: Rules, side: Side) {
  const f = m.fighters[side];
  f.recoil = Math.max(0, f.recoil - .065);
  if (f.counter) f.counter--;
  if (f.winded) f.winded--;
  if (f.block) f.block--;
  if (f.stun) {
    f.stun--;
    release(f);
  }
  if (f.move) {
    const end = f.move === "slip" ? 24 : wind(f, f.move, rules) + rules.moves[f.move].back;
    if (++f.age >= end) release(f);
  }
  if (!f.winded && !f.stun && !f.move && !f.block) {
    const rate = rules.recovery + (side === 0 && m.bonus === "legs" ? 11 : 0);
    const scale = m.phase === "warmup" ? 1.65 : f.guard ? .36 : 1;
    f.stamina = Math.min(100, f.stamina + rate * scale / HZ);
  }
}

function available(f: Fighter, rules: Rules) {
  if (f.stun || f.block) return false;
  if (!f.move) return true;
  if (f.move === "slip") return f.counter > 0 && f.age >= 19;
  const after = f.age - wind(f, f.move, rules);
  if (f.move === "feint") return after >= 4;
  return f.chain && f.combo < 3 && after >= rules.moves[f.move].back - (f.move === "cross" ? 5 : 9);
}

function start(m: Machine, rules: Rules, side: Side, intent: Intent, events: BoutEvent[]) {
  const f = m.fighters[side], action = intent.action;
  if (!action || action === "clinch" || !available(f, rules)) return;
  const cost = action === "slip" ? 15 : rules.moves[action].cost;
  if (side === 0) {
    m.buffer = null;
    m.buffered = 0;
  }
  if (f.stamina < cost) {
    events.push({ type: "tired", step: m.tick, side });
    return;
  }
  f.stamina -= cost;
  f.winded = 14;
  f.guard = f.age = f.vx = 0;
  f.move = action;
  f.lead = intent.lead;
  f.direction = intent.x;
  f.chain = false;
  f.low = action === "feint" || action === "body";
  f.riposte = f.counter > 0 && action !== "slip" && action !== "feint";
  if (f.riposte) f.counter = 0;
  if (!side) m.habits[action]++;
  if (action === "slip") return;
  if (action !== "feint") m.current.thrown[side]++;
  if (side) events.push({ type: "tell", step: m.tick, side, move: action });
  else observe(m, rules, action);
}

function distance(f: Fighter, side: Side, m: Machine, rules: Rules, intent: Intent) {
  const forward = facing(side);
  const push = f.push / HZ;
  f.push = Math.abs(f.push) > .04 ? f.push * .83 : 0;
  if (f.move) {
    const age = f.age;
    if (f.move === "slip") {
      const step = f.direction === 0 ? forward * .045 : f.direction * .16;
      return push + step * (ease(age / 17) - ease((age - 1) / 17));
    }
    const { wind: duration, plant } = rules.moves[f.move];
    const elapsed = age - f.lead;
    return push + forward * plant * (ease(elapsed / duration) - ease((elapsed - 1) / duration));
  }
  const speed = side ? opponents[m.level].speed : m.bonus === "legs" ? 2.92 : 2.31;
  const target = f.stun || f.block ? 0 : intent.x * speed * (f.guard ? .47 : 1);
  f.vx += clamp(target - f.vx, -.36, .36);
  return push + f.vx / HZ;
}

function plant(f: Fighter, x: number) {
  const step = x - f.x;
  f.walk = clamp(step * HZ, -8, 8);
  f.stride += step;
  // The stance axis can turn beneath both feet. Retain the phase
  // while bounding distance even over a long warm-up.
  if(Math.abs(f.stride)>9)f.stride-=Math.sign(f.stride)*stridePeriod;
  f.x = x;
}

/** The planted fighter keeps their ground. If both step in, split the loss of
 * travel in proportion to the two advances. Only a punch can push an opponent. */
function stepFeet(m: Machine, rules: Rules, player: Intent, rival: Intent) {
  const [p, r] = m.fighters;
  const [low,high]=limits(m.floor);
  let left = clamp(p.x + distance(p, 0, m, rules, player), low, high);
  let right = clamp(r.x + distance(r, 1, m, rules, rival), low, high);
  // Two high guards need enough room for a short straight.
  // Only an accepted clinch can close the remaining pocket.
  const pocket = .892;
  if (right - left < pocket) {
    const excess = pocket - (right - left);
    const a = Math.max(0, left - p.x), b = Math.max(0, r.x - right);
    left = clamp(left - excess * (a + b ? a / (a + b) : .5), low, high - pocket);
    right = left + pocket;
  }
  plant(p, clamp(left, low, high));
  plant(r, clamp(right, low, high));
}

function tieUp(m: Machine, rules: Rules, events: BoutEvent[]) {
  const [p, r] = m.fighters;
  if (m.buffer !== "clinch" || !available(p, rules)) return false;
  m.buffered = 0;
  m.buffer = null;
  const arriving = r.move && r.move !== "slip" && r.move !== "feint" &&
    r.age <= wind(r, r.move, rules) && wind(r, r.move, rules) - r.age < 4;
  if (m.cooldown || r.x - p.x > CLINCH_REACH || arriving || p.stamina < 8) {
    events.push({ type: p.stamina < 8 ? "tired" : "miss", step: m.tick, side: 0 });
    return false;
  }
  p.stamina -= 8;
  m.habits.clinch++;
  for (const f of m.fighters) {
    release(f);
    f.push = f.vx = f.guard = f.stun = f.block = f.counter = 0;
  }
  const b = m.mind;
  b.cover = b.opening = b.wait = 0;
  b.reaction = null;
  b.rest = 18;
  m.tie = 1;
  events.push({ type: "clinch", side: 0, step: m.tick });
  return true;
}

function grapple(m: Machine, rules: Rules) {
  const [p, r] = m.fighters;
  const u = m.tie / TIE_TICKS;
  const gap = u < .2 ? Math.max(.46, r.x - p.x - .055) : .46 + .72 * ease((u - .76) / .24);
  const [low,high]=limits(m.floor);
  m.floor.velocity=0;
  const center = clamp((p.x + r.x) * .5, low + gap / 2, high - gap / 2);
  plant(p, center - gap / 2);
  plant(r, center + gap / 2);
  for (const f of m.fighters) {
    f.stamina = Math.min(100, f.stamina + rules.recovery / HZ);
    f.recoil = 0;
  }
  if (m.tie === TIE_TICKS) {
    m.tie = 0;
    m.cooldown = 108;
  } else m.tie++;
}

type Contact = {
  move: Punch;
  verdict: "slip" | "miss" | "parry" | "block" | "hit" | "break";
  riposte: boolean;
};

/** Evaluate both targets against the *same* pre-impact poses. A trade cannot be
 * erased by the order in which damage and knockdowns are applied. */
function readContact(m: Machine, rules: Rules, side: Side): Contact | null {
  const f = m.fighters[side], d = m.fighters[other(side)];
  const move = f.move;
  if (!move || move === "slip" || move === "feint" || f.age !== wind(f, move, rules)) return null;
  const spec = rules.moves[move];
  const gap = m.fighters[1].x - m.fighters[0].x;
  const slipping = d.move === "slip" && d.age >= 5 && d.age <= 18;
  const defended = d.guard > 0 && d.low === (move === "body");
  const verdict = slipping && gap <= spec.reach + .16 ? "slip" : gap > spec.reach ? "miss" :
    !defended ? "hit" : d.guard <= 9 ? "parry" : d.stamina >= spec.block ? "block" : "break";
  return { move, verdict, riposte: f.riposte };
}

function resolve(m: Machine, rules: Rules, side: Side, contact: Contact, events: BoutEvent[]) {
  const victim = other(side), a = m.fighters[side], d = m.fighters[victim];
  const { move, verdict, riposte } = contact;
  const spec = rules.moves[move], card = m.current;
  const stamp = { step: m.tick, move };
  if (verdict === "miss" || verdict === "slip") {
    if (verdict === "slip") d.counter = 42;
    events.push({ ...stamp, type: verdict, side: verdict === "slip" ? victim : side });
    return;
  }
  if (verdict === "parry" || verdict === "block") {
    const parry = verdict === "parry";
    if (parry) d.counter = 38;
    d.stamina = Math.max(0, d.stamina - (parry ? 2 : spec.block));
    d.winded = 20;
    d.block = parry ? 3 : 8;
    d.recoil = parry ? .14 : .29;
    d.push = facing(side) * spec.push * (parry ? .07 : .29);
    m.freeze = Math.max(m.freeze, 2);
    events.push({ ...stamp, type: verdict, side: victim });
    return;
  }

  const cleanCounter = riposte && verdict === "hit";
  const amount = spec.marks + (cleanCounter ? rules.counterBonus : 0);
  card.points[side] += amount;
  card.hits[side]++;
  if (cleanCounter) card.counters[side]++;
  if (move === "body") {
    card.body[side]++;
    d.stamina = Math.max(0, d.stamina - rules.bodyDrain);
    d.winded = 30;
  }
  a.chain = true;
  a.combo++;
  d.low = move === "body";
  d.stun = spec.stun;
  d.guard = d.counter = d.vx = 0;
  d.recoil = 1;
  d.push = facing(side) * spec.push;
  if (victim === 1) {
    const b = m.mind;
    b.cover = b.opening = b.wait = 0;
    b.reaction = null;
    b.rest = Math.max(b.rest, 6);
  }
  if (m.phase !== "warmup") {
    const power = side ? opponents[m.level].power : m.bonus === "power" ? 1.25 : 1;
    d.health = Math.max(0, d.health - Math.round(spec.damage * power));
    if (!d.health) card.down[victim]++;
  }
  m.freeze = Math.max(m.freeze, spec.pause);
  events.push({ ...stamp, type: cleanCounter ? "counter" : verdict, side, amount, score: card.points[side], combo: a.combo });
}

export function exchange(m: Machine, rules: Rules, input: BoutInput, events: BoutEvent[]) {
  if (m.cooldown) m.cooldown--;
  if (m.tie) {
    grapple(m, rules);
    return;
  }
  for (const side of SIDES) advance(m, rules, side);
  if (tieUp(m, rules, events)) {
    grapple(m, rules);
    return;
  }
  const player: Intent = {
    action: m.buffer, guard: !!input.guard, low: false, lead: 0,
    x: typeof input.x === "number" && Number.isFinite(input.x) ? clamp(input.x, -1, 1) : 0,
  };
  const open = m.mind.opening;
  const rival = opponent(m, rules);
  if (!open && m.mind.opening) events.push({ type: "opening", step: m.tick, side: 0, move: "feint" });
  for (const side of SIDES) {
    const intent = side ? rival : player, f = m.fighters[side];
    start(m, rules, side, intent, events);
    if (f.move && f.move !== "slip" && f.age === f.lead) {
      events.push({ type: "swing", step: m.tick, side, move: f.move });
    }
    if (!f.block) {
      f.guard = !f.move && !f.stun && intent.guard ? f.guard + 1 : 0;
      if (f.guard) f.low = intent.low;
    }
    if (!side && f.guard) m.habits.guard++;
  }
  circle(m, input.circle);
  stepFeet(m, rules, player, rival);
  const left = readContact(m, rules, 0);
  const right = readContact(m, rules, 1);
  if (left) resolve(m, rules, 0, left, events);
  if (right) resolve(m, rules, 1, right, events);
}
