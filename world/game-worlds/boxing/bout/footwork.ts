import { clamp, HZ, POST } from "./rules";
import type { Machine } from "./state";

/**
 * The line joining the two stances is our local X axis. Range and scoring
 * are measured along it. A lateral step sweeps this line about Teo's
 * planted lead, while the surface of the ring and all four ropes stay put.
 * The perpendicular distance from that line to the origin is offset.
 */
export interface Footwork {
  angle:number;
  offset:number;
  velocity:number;
  stride:number;
}

export const diagonal=POST*Math.SQRT2;
export const square=():Footwork=>({angle:0,offset:0,velocity:0,stride:0});

export function onCanvas(turn:Footwork,x:number,z=0):[number,number]{
  const c=Math.cos(turn.angle),s=Math.sin(turn.angle);
  return [x*c+(turn.offset+z)*s,(turn.offset+z)*c-x*s];
}

/** Intersect the axis of combat with the four sides. No skimming
 * through the padded corners when combat moves onto a diagonal. */
export function limits({angle,offset}:Footwork):[number,number]{
  let low=-diagonal,high=diagonal;
  const c=Math.cos(angle),s=Math.sin(angle);
  function clip(slope:number,centre:number,limit=POST){
    if(Math.abs(slope)<1e-8)return;
    const a=(-limit-centre)/slope,b=(limit-centre)/slope;
    low=Math.max(low,Math.min(a,b));
    high=Math.min(high,Math.max(a,b));
  }
  clip(c,s*offset);
  clip(-s,c*offset);
  clip(c-s,(s+c)*offset,5.04);
  clip(c+s,(s-c)*offset,5.04);
  return [low,high];
}

export function circle(m:Machine,direction=0){
  const [p,r]=m.fighters,floor=m.floor;
  // Turn during a read. When gloves leave the guard the support feet
  // lock for the exchange. A last-second evasion still needs a slip.
  if(p.move||p.stun||p.block||m.tie||r.move && r.age>=r.lead){
    floor.velocity=0;
    return;
  }
  const request=Number.isFinite(direction)?clamp(direction,-1,1):0;
  const speed=(p.guard?.81:m.bonus==="legs"?1.61:1.34)*(.73+.0027*p.stamina);
  floor.velocity+=clamp(speed*request-floor.velocity,-.194,.194);
  if(Math.abs(floor.velocity)<1e-6){floor.velocity=0;return;}
  const distance=r.x-p.x;
  const arc=floor.velocity/HZ;
  const d=arc/distance,c=Math.cos(d),s=Math.sin(d);
  // The opponent pivots on the spot. Re-express both feet in the new basis.
  const offset=floor.offset*c+r.x*s;
  const right=r.x*c-floor.offset*s,left=right-distance;
  const turn={angle:floor.angle+d,offset,stride:floor.stride+arc,velocity:floor.velocity};
  const [low,high]=limits(turn);
  if(left<low||right>high||Math.abs(offset)>2.29||high-low<1.26){
    floor.velocity=0;
    return;
  }
  p.x=left;
  r.x=right;
  m.floor=turn;
}

/** Forward gait repeats every .315 m. Stride storage wraps after 28 full
 * cycles. The planted foot only moves by the shorter displacement. */
export const stridePeriod=28*.315;
export function travelled(from:number,to:number){
  const distance=to-from;
  return Math.abs(distance)>stridePeriod*.5?distance-Math.sign(distance)*stridePeriod:distance;
}

/** Pick one support cycle per gait, including a diagonal step. Both the
 * supporting heel and the recorded canvas scuff use its phase. */
export function footBeat(pose:import("../pose").FighterPose){
  const speed=pose.lateral?.speed??0;
  const side=Math.abs(speed/.225)>Math.abs(pose.walk/.315);
  const phase=side?.285+(pose.lateral?.stride??0)/.225:pose.stride*pose.facing/.315;
  return {phase,speed:Math.hypot(pose.walk,speed)};
}
