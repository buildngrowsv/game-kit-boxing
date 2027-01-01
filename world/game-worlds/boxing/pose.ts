/** Shared by the fixed-step bout, replay and rig. Positions are at the feet in ring metres.
 * A strike winds up from progress 0 to 0.65, arrives at 0.65 and recovers by 1.
 * Tell is visible during the windup, +1 lifts the rear shoulder and -1 drops it. */
export interface FighterPose {
  x: number;
  z: number;
  facing: 1 | -1;
  move: "idle" | "guard" | "jab" | "cross" | "body" | "feint" | "slip" | "clinch" | "hurt" | "down" | "corner";
  progress: number;
  tell: -1 | 0 | 1;
  health: number; // 0..100
  stamina: number; // 0..100
  walk: number; // signed velocity in m/s along world X
  stride: number; // cumulative distance travelled in metres, for planted steps
  rearDepth?: number; // rear boot projected on the closest rope
  lateral?: {stride:number;speed:number}; // sideways shuffle or rival pivot
  cornerAge?: number; // elapsed time after the bell
  support?: {stride:number; coil:number}; // filmed launch position of the supporting foot
  headSnap?: number; // brief independent chin motion before the body yields
  wires?: {position:number; speed:number}[]; // independent tension at each ring face
  impactPoint?: [number, number, number]; // local leather position at the scored contact
  lane?: 1 | -1; // slip direction holds through the returning counter
  pursuit?: number; // head turn trails the eyes when the other fighter slips
  evasion?: number; // filmed weight across the change from a slip to a follow-up
  recoil: number; // 0..1, decays after impact
  low: boolean; // last impact at ribs, also low guard
}
