// @genflick-pure

/** In-place performance curves. Contact is a particular key, never a test
 * against a rounded playback frame. All channel values are additive weights. */
type Key = readonly [time: number, tell: number, extension: number, follow: number, twist: number, load: number];
type Take = { duration: number; contact: number; keys: readonly Key[] };
const rest: Key = [0, 0, 0, 0, 0, 0];
const end: Key = [1, 0, 0, 0, 0, 0];

const takes = {
  jab: { duration: 0.35, contact: 3, keys: [
    rest, [.18, .58, 0, 0, -.12, .21], [.33, .22, .53, 0, .28, .09],
    [.40, 0, 1, 0, .48, 0], [.47, 0, .92, .32, .43, .04],
    [.67, 0, .22, .13, .05, .15], [.84, .08, 0, 0, -.03, .05], end,
  ] },
  cross: { duration: 0.48, contact: 3, keys: [
    rest, [.24, 1, 0, 0, -.41, .64], [.37, .45, .28, 0, .35, .23],
    [.49, 0, 1, 0, .95, .06], [.57, 0, .98, .43, 1, .12],
    [.72, 0, .51, .18, .45, .31], [.89, .09, 0, 0, -.05, .16], end,
  ] },
  hook: { duration: 0.53, contact: 3, keys: [
    rest, [.23, 1, .04, 0, -.55, .86], [.34, .73, .36, 0, -.18, .55],
    [.51, 0, 1, 0, .76, .22], [.61, 0, .84, .82, 1, .17],
    [.74, 0, .36, .55, .69, .32], [.88, .07, 0, 0, -.06, .12], end,
  ] },
  cut: { duration: 0.74, contact: 3, keys: [
    rest, [.21, .83, 0, 0, -.55, .43], [.36, 1, .06, 0, -.67, .74],
    [.54, 0, 1, .08, .66, .42], [.65, 0, .81, 1, .91, .52],
    [.79, 0, .36, .58, .59, .64], [.94, 0, .04, .02, .05, .13], end,
  ] },
  thrust: { duration: 0.58, contact: 3, keys: [
    rest, [.25, 1, 0, 0, -.39, .84], [.37, .67, .21, 0, .22, .61],
    [.47, 0, 1, 0, .91, .13], [.57, 0, .98, .41, .94, .23],
    [.76, 0, .39, .22, .39, .57], [.9, .07, 0, 0, -.07, .21], end,
  ] },
  parry: { duration: 0.39, contact: 2, keys: [
    rest, [.13, .64, .13, 0, -.15, .29], [.31, 0, 1, 0, .41, .46],
    [.39, 0, .98, .81, .33, .68], [.60, 0, .79, .24, .25, .4],
    [.86, 0, .12, 0, .04, .12], end,
  ] },
  feint: { duration: 0.31, contact: 2, keys: [
    rest, [.28, 1, .04, 0, -.25, .53], [.42, .48, .35, 0, .13, .27],
    [.56, .12, .22, .13, .09, .29], [.73, .04, 0, 0, -.15, .17], end,
  ] },
  lever: { duration: 1.12, contact: 4, keys: [
    rest, [.16, .71, .06, 0, -.19, .27], [.32, 1, .17, 0, -.36, .34],
    [.44, .88, .24, 0, -.3, .55], [.64, 0, 1, .22, .29, .93],
    [.7, 0, .96, .83, .23, 1], [.84, 0, .64, .23, .08, .59], end,
  ] },
  recoil: { duration: 0.44, contact: 1, keys: [
    rest, [.09, 0, 1, 0, -.63, .19], [.24, 0, .76, 1, -.82, .52],
    [.41, 0, .35, .69, -.51, .96], [.71, 0, .07, .14, .1, .39], end,
  ] },
} satisfies Record<string, Take>;

export type MotionAction = keyof typeof takes;
export interface MotionSample {
  phase: "anticipation" | "strike" | "recovery" | "done";
  tell: number;
  extension: number;
  follow: number;
  twist: number;
  load: number;
  contactTime: number;
  duration: number;
}

type Curve = readonly (readonly number[])[];

/** Harmonic tangents keep a rounded shoulder and a hard change of direction
 * without overshooting at the ends of the short impact intervals. */
function tangent(keys: Curve, i: number, channel: number) {
  if (i === 0 || i === keys.length - 1) return 0;
  const a = keys[i - 1], b = keys[i], c = keys[i + 1];
  const left = (b[channel] - a[channel]) / (b[0] - a[0]);
  const right = (c[channel] - b[channel]) / (c[0] - b[0]);
  return left * right > 0 ? 2 * left * right / (left + right) : 0;
}

function at(keys: Curve, t: number, channel: number) {
  let i = 0;
  while (i + 2 < keys.length && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], span = b[0] - a[0];
  const u = Math.max(0, Math.min(1, (t - a[0]) / span));
  return a[channel] + (b[channel] - a[channel]) * u * u * (3 - 2 * u)
    + span * u * (1 - u) * ((1 - u) * tangent(keys, i, channel) - u * tangent(keys, i + 1, channel));
}

/** Sample independently for an authored armature, or call rig.play once.
 * A feint has a timing accent but poses no damaging contact by itself. */
export function sampleMotionAction(name: MotionAction, seconds: number, duration?: number): MotionSample {
  const take: Take = takes[name];
  const { keys, contact } = take;
  const length = duration && Number.isFinite(duration) && duration > 0 ? duration : take.duration;
  const t = seconds / length;
  return {
    phase: t >= 1 ? "done" : t > keys[contact][0] ? "recovery"
      : t >= keys[contact - 1][0] ? "strike" : "anticipation",
    duration: length,
    contactTime: length * keys[contact][0],
    tell: at(keys, t, 1),
    extension: at(keys, t, 2),
    follow: at(keys, t, 3),
    twist: at(keys, t, 4),
    load: at(keys, t, 5),
  };
}

// Toe peels off, heel folds under the pelvis, knee drives through, then the
// boot reaches slightly ahead before sweeping back into the new footprint.
// Columns are swing fraction, travel in half-plants, lift, foot pitch.
const swingArc = [
  [0, -1, 0, 0], [.11, -1.09, .22, -.34], [.28, -.83, .81, -.6],
  [.42, -.31, 1, -.46], [.65, .71, .71, -.16], [.84, 1.08, .29, .12],
  [.94, 1.04, .08, .09], [1, 1, 0, 0],
] as const;
const absorb = [[0, 0], [.11, .68], [.22, 1], [.43, .62], [.77, .1], [1, 0]];
export function landingLoad(elapsed: number) {
  return at(absorb, elapsed / .39, 1);
}

/** Phase advance in radians for an adult running in metres. One stride is
 * two footfalls. Lengthen the flight at higher speed, including the switch
 * from walking to running, so the footsteps and the pose share one clock. */
export function strideRadians(speed: number, seconds: number) {
  if (!(seconds > 0 && Number.isFinite(seconds) && Number.isFinite(speed))) return 0;
  const v = Math.abs(speed);
  const u = Math.min(1, Math.max(0, (v - 1.6) / 2.3));
  const length = 1.13 + .29 * v + .2 * u * u * (3 - 2 * u);
  return Math.PI * seconds * Math.min(5, 2 * v / length);
}

/** The belt takes load immediately. The near hand then reaches up the line
 * while the far arm counterbalances, and the second hand closes last. */
export function handContact(side: "left" | "right", held: number) {
  const t = side === "right" ? (held - .24) / .42 : (held - .52) / .50;
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

// One leg, from the end of push-off to touchdown. The heel rises behind
// before the thigh swings through. Distances are fractions of leg length.
// Columns are swing time, travel, sole lift, pitch. A return to a flat
// sole starts before contact so a missed frame cannot bury the heel.
const runReturn = [
  [0, -.46, .08, -.46], [.09, -.58, .20, -.88],
  [.23, -.54, .38, -1.19], [.35, -.34, .45, -1.14],
  [.51, .03, .39, -.76], [.68, .37, .27, -.29],
  [.79, .54, .16, -.055], [.885, .585, .084, .088],
  [.96, .52, .022, .037], [1, .47, 0, 0],
] as const;

export function runRecovery(swing: number, channel: 1 | 2 | 3) {
  return at(runReturn, swing, channel);
}

// Shoulder pitch and elbow flexion, normalised to a left or right foot
// contact. The elbow reverses after the upper arm. A small overlap on both
// sides of the cycle keeps tangents continuous across phase zero.
const drive = [
  [-.15, -.53, 1], [0, -.96, .72], [.08, -.87, .64], [.22, -.40, .86],
  [.39, .28, 1.29], [.485, .49, 1.45], [.57, .41, 1.54],
  [.72, .017, 1.41], [.85, -.53, 1], [1, -.96, .72], [1.08, -.87, .64],
] as const;

export function armDrive(phase: number, channel: 1 | 2) {
  return at(drive, phase, channel);
}

// Reach, brace and recover on different beats. The near and far hands
// must never park together behind the hips. Times in seconds from contact.
const brake = [
  [0, .58, .04, .36, .57], [.042, .48, -.17, .52, .44],
  [.09, .25, -.47, .66, .34], [.142, .075, -.59, .74, .27],
  [.222, -.14, -.4, .56, .4], [.325, -.26, -.12, .35, .54],
  [.416, -.14, -.04, .29, .46], [.51, -.11, -.15, .34, .32],
] as const;

export function armBrace(seconds: number, channel: 1 | 2 | 3 | 4) {
  return at(brake, seconds, channel);
}

/** Full stride in leg lengths is optional for rigs using the normalized curve.
 * As the stride grows, release earlier rather than hyperextending the knee. */
export function legCycle(phase: number, run: number, strideInLegs = 1) {
  phase -= Math.floor(phase);
  run = Math.min(1, Math.max(0, run));
  const stance = Math.min(.57 - .26 * run, .94 / Math.max(1, strideInLegs));
  const swing = (phase - stance) / (1 - stance);
  return {
    stance,
    reach: phase < stance ? 1 - 2 * phase / stance : at(swingArc, swing, 1),
    lift: at(swingArc, swing, 2),
    pitch: at(swingArc, swing, 3),
  };
}
