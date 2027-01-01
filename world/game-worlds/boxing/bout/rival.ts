import { limits } from "./footwork";
import { opponents, type Attack, type Rules, type Tactic, type Technique } from "./rules";
import type { Machine } from "./state";

function random(m: Machine) {
  m.rng = (Math.imul(m.rng, 1664525) + 1013904223) >>> 0;
  return m.rng / 4294967296;
}

export interface Intent {
  x: number;
  guard: boolean;
  low: boolean;
  action: Technique | null;
  lead: number;
}

const neutral: Intent = { x: 0, guard: false, low: false, action: null, lead: 0 };

/** A long-held shell counts in half-second beats. No current-round reads survive
 * the bell except this one tendency, which the corner can explain to the player. */
export function tendency(m: Machine): Tactic | null {
  const h = m.habits;
  const weights = { ...h, guard: h.guard / 30, clinch: h.clinch * 2, feint: h.feint * 1.5, slip: h.slip * 1.5 };
  let best: Tactic | null = null;
  for (const key of Object.keys(weights) as Tactic[]) {
    if (weights[key] > (best ? weights[best] : 0)) best = key;
  }
  return best;
}

/** Schedule a reaction only after a windup is visible. A feint gives the same
 * initial information as a real lead to the ribs, even if it has since ended. */
export function observe(m: Machine, rules: Rules, move: Attack) {
  const b = m.mind;
  if (m.fighters[1].x - m.fighters[0].x > 1.43) return;
  // A queued return must not erase a bite on the fake, even on the quick
  // cancel frame before a slower rival has had time to lower their gloves.
  if (b.reaction === "feint" || b.opening) return;
  b.streak = b.last === move ? b.streak + 1 : 1;
  b.last = move;
  const low = move === "feint" || move === "body";
  const learned = low ? m.adapt === "feint" || m.adapt === "body" : m.adapt === move;
  const early = b.streak >= 4 - m.level || learned;
  b.reaction = move;
  b.wait = early ? 5 : Math.round(opponents[m.level].read * rules.pace);
}

function answer(m: Machine): Intent | null {
  const b = m.mind, move = b.reaction;
  if (!move || b.wait > 0) return null;
  const [p, r] = m.fighters;
  b.reaction = null;
  if (r.x - p.x > 1.45 || r.stamina < 8 || r.move || r.stun || r.block) return null;
  const low = move === "feint" || move === "body";
  if (m.phase === "warmup" && move !== "feint") return null;
  if (low && m.adapt === "feint" && r.stamina >= 12) {
    // After seeing too many fakes, interrupt the dip. A real body shot can
    // still beat the check jab if the player varies their timing.
    b.cover = b.opening = 0;
    b.rest = 28;
    return { ...neutral, action: "jab", lead: 6 };
  }
  const read = b.streak >= 4 - m.level || m.adapt === move;
  if (move !== "feint" && !read && random(m) > [.34, .58, .74][m.level]) return null;
  if (!low && read && m.level > 0 && r.stamina >= 32 && random(m) < .45) {
    b.cover = b.opening = 0;
    return { ...neutral, action: "slip", x: .35 };
  }
  b.low = low;
  b.cover = move === "feint" ? 39 - m.level * 3 : 20;
  b.opening = move === "feint" ? b.cover : 0;
  b.rest = Math.max(b.rest, b.cover + 4);
  return null;
}

function selection(m: Machine, gap: number): Attack {
  const [p, r] = m.fighters, b = m.mind;
  const profile = opponents[m.level];
  if (m.phase === "warmup") return "cross";
  const n = b.pattern++;
  if (r.counter > 0) return p.guard && gap <= 1.04 ? "body" : "jab";
  if ((p.guard >= 25 || (m.adapt === "guard" && n % 2 === 0)) && gap <= 1.04) return "body";
  if (m.adapt === "slip") {
    if (n % 3 === 0) return "feint";
    if (n % 3 === 1 && gap <= 1.04) return "body";
  }
  if (m.adapt === "clinch" && n % 2 === 0) return "jab";
  const choice = profile.style[n % profile.style.length];
  if ((choice === "body" && gap > 1.04) || (choice === "cross" && r.stamina < 24)) return "jab";
  return choice;
}

export function opponent(m: Machine, rules: Rules): Intent {
  const b = m.mind, [p, r] = m.fighters;
  const gap = r.x - p.x;
  const profile = opponents[m.level], practice = m.phase === "warmup";
  if (b.wait) b.wait--;
  if (b.cover) b.cover--;
  if (b.opening) b.opening--;
  const answerNow = answer(m);
  if (answerNow) return answerNow;
  if (r.move || r.stun || r.block) return neutral;
  if (b.rest) b.rest--;
  if (b.retreat) b.retreat--;
  if (b.cover) return { ...neutral, guard: true, low: b.low };

  const tired = r.stamina < (practice ? 24 : 20);
  const canBack = r.x < limits(m.floor)[1] - .24;
  const long = m.adapt === "clinch" || m.level === 1;
  const range = long ? 1.115 : 1.01;
  const canReach = gap <= 1.14;
  if ((!b.rest || r.counter > 0) && !tired && canReach) {
    const action = selection(m, gap);
    const fake = action === "feint";
    const urgent = r.counter > 0;
    const hesitation = m.adapt === "slip" && !fake ? 10 : 0;
    const lead = practice ? 26 : urgent ? 5 :
      Math.round((profile.lead + random(m) * 4) * rules.pace) + hesitation;
    b.rest = practice ? 74 : fake ? 3 : Math.round((profile.rest + random(m) * 13) * rules.pace);
    b.retreat = long && !fake ? Math.round(b.rest * .6) : 0;
    b.walk = b.decision = 0;
    return { ...neutral, action, lead };
  }
  // Javi gives ground after punching. Sol walks an opponent down. The corner
  // prevents any of them from endlessly retreating to recover.
  if (!b.decision || (!canBack && b.walk > 0) || (gap <= range && b.walk < 0)) {
    b.decision = Math.round((6 + random(m) * 5) * rules.pace);
    if (canBack && ((tired && gap < 1.65) || (b.retreat && gap < 1.46))) b.walk = .68;
    else if (!practice && canBack && long && gap < .84) b.walk = .46;
    else b.walk = gap > range ? -.73 : 0;
    if (!practice && tired && !canBack && r.stamina > 8 && gap < 1.1) {
      b.low = false;
      b.cover = 14;
    }
  }
  b.decision--;
  return { ...neutral, x: b.walk };
}
