import { playTake } from "../../src/lib/game-studio/worlds/audio/takes";
import { packageBytes } from "../../src/lib/game-studio/worlds/audio/library";
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import type { BoutEvent } from "./bout";
import { footBeat, onCanvas, square } from "./bout/footwork";
import type { FilmFrame } from "./direction";

const slots=["score","rain","gallery","applause","bell","windup","grip","footfall","cloth","rope","effort","exhale","recovery","slip","clinch","guard","jab","cross","body","counter"] as const;
type Slot=typeof slots[number];
type Take={key:string;gain:number;seconds:number};

const object=(v:unknown):v is Record<string,unknown> => v!==null && typeof v==="object"&&!Array.isArray(v);

function valid(row:unknown):row is Take {
  return object(row) && typeof row.key==="string" && /^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(row.key) &&
    typeof row.gain==="number" && row.gain>=0 && row.gain<=1 &&
    typeof row.seconds==="number" && row.seconds>=1 && row.seconds<=600;
}

/** A creator can paste a partial cue sheet, for instance
 * {"counter":{"gain":0.8,"key":"ribs"}}, or all the entries.
 * Take choices come from the packaged cues, never a URL. */
function editSheet(sheet:Map<Slot,Take>,patch:unknown){
  if(!object(patch))return null;
  const next=new Map(sheet);
  const keys=new Set([...sheet.values()].map(row=>row.key));
  for(const [name,edit] of Object.entries(patch)){
    if(name==="format"&&edit===1)continue;
    const slot=slots.find(item=>item===name);
    if(!slot||!object(edit)||Object.keys(edit).some(k=>!["key","gain","seconds"].includes(k)))return null;
    const row={...sheet.get(slot),...edit};
    if(!valid(row)||!keys.has(row.key))return null;
    next.set(slot,row);
  }
  return next;
}

async function readSheet(ctx:WorldContext) {
  const map=new Map<Slot,Take>();
  const bytes=await packageBytes(ctx.asset("exchange_cues"),ctx.signal,16384);
  if(!bytes)return map;
  try {
    const raw=JSON.parse(new TextDecoder().decode(bytes));
    if(!object(raw)||raw.format!==1)return map;
    for(const slot of slots){
      const take=raw[slot];
      if(!object(take))continue;
      const row={seconds:40,...take};
      if(valid(row))map.set(slot,row);
    }
  } catch { /* The caller reports missing cues without stopping the match. */ }
  return map;
}

export async function mixBout(ctx:WorldContext,eyes:()=>boolean) {
  let sheet=await readSheet(ctx);
  if(sheet.size!==slots.length&&!ctx.signal.aborted)ctx.emit("error",{code:"boxing_cues"});
  const change=ctx.config.scoreSheet;
  let invalid=false;
  if(typeof change==="string"&&change.trim()){
    let replacement=null;
    try{replacement=editSheet(sheet,JSON.parse(change));}catch{ /* Keep the included takes. */ }
    if(replacement)sheet=replacement;
    else{
      invalid=true;
      if(!ctx.signal.aborted)ctx.emit("error",{code:"boxing_cue_edit"});
    }
  }
  let heard=false,raining=false;
  let score=0,gallery=0,cheer=0;
  const previous=[0,0];
  let releaseAt=0,cheerFade=0;
  const step=[0,0],feet=[0,0],pressure=[0,0];
  const wet=ctx.config.rain===true;
  let axis=square();
  for(const name of ["pointerdown","keydown"])ctx.canvas.parentElement?.addEventListener(name,event=>{
    if(event.isTrusted)heard=true;
  },{capture:true,signal:ctx.signal});
  function play(slot:Slot,position?:[number,number,number],scale=1,rate=1) {
    const take=sheet.get(slot);
    if(!take)return 60;
    if(position){
      const [x,z]=onCanvas(axis,position[0],position[2]);
      position=[x,position[1],z];
    }
    const bus=slot==="score"?"music":slot==="gallery"||slot==="rain"||slot==="applause"?"ambience":"effects";
    const near=eyes()&&(slot==="effort"||slot==="exhale"||slot==="slip"||slot==="cloth"||slot==="recovery");
    const presence=near?(slot==="slip"?1.34:1.18):slot==="applause"&&eyes()?.84:1;
    playTake(ctx.cue,take.key,{bus,position,rate,loop:slot==="rain",intensity:Math.min(1,take.gain*scale*presence),
      lowpass:wet&&bus==="ambience"?7900:undefined,radius:position?3.14:undefined,
      attack:slot==="counter"?.002:slot==="windup"?.012:undefined});
    return Math.round(60*take.seconds);
  }
  function stop(slot:Slot,release?:number){
    const take=sheet.get(slot);
    if(take)playTake(ctx.cue,take.key,{stop:true,release});
  }
  function rest() {
    stop("score"); stop("gallery"); stop("applause"); stop("recovery");
    if(raining){stop("rain");raining=false;}
    gallery=score=cheer=cheerFade=releaseAt=0;
    for(const arr of [previous,step,feet,pressure])arr.fill(0);
  }
  function sound(frame:FilmFrame,events:BoutEvent[]){
    if(!heard)return;
    axis=frame.floor;
    if(wet&&!raining){play("rain");raining=true;}
    if(--gallery<=0)gallery=play("gallery");
    if(--score<=0)score=play("score",undefined,frame.phase==="fight"?1:.77);
    if(cheer>0)cheer--;
    if(cheerFade>0&&!--cheerFade){stop("applause",1.28);cheer=Math.min(cheer,79);}
    // The diaphragm leads the striking glove. Only trigger when the arm
    // starts to extend, including when a short punch will miss the target.
    for(const [i,f] of frame.poses.entries()){
      const mouth:[number,number,number]=[f.x+f.facing*.17,1.505,f.z];
      const live=f.move==="jab"||f.move==="cross"||f.move==="body";
      const effort=live?f.progress:0;
      const rate=(i?.927:1.027)+.035*Math.sin(frame.second*2.32);
      if(previous[i]<.433&&effort>=.433&&effort<.65){
        play(f.move==="jab"?"effort":"exhale",mouth,.75+(100-f.stamina)*.003,rate);
        releaseAt=frame.second+.673;
      }
      if(previous[i]<.266&&effort>=.266&&effort<.65&&f.move==="cross"){
        play("grip",[f.x-.183*f.facing,.034,f.z+f.facing*.121],.82,rate);
      }
      previous[i]=effort;
      // The same 31.5 cm shuffle moves the support feet in the pose rig.
      const {phase,speed}=footBeat(f);
      const contact=Math.floor(phase*2);
      if(step[i]!==contact&&speed>.28&&!live&&frame.second>feet[i]&&f.move!=="corner"){
        play("footfall",[f.x+f.facing*(contact%2?.21:-.258),.025,f.z],
          Math.min(.99,.24+speed*.213),rate*(contact%2?1.16:.967));
        feet[i]=frame.second+.178;
      }
      step[i]=contact;
      const [x,z]=onCanvas(axis,f.x,f.z);
      const depth=Math.max(Math.abs(x),Math.abs(z));
      const stretch=depth>2.366;
      if(stretch&&pressure[i]===0&&frame.phase==="fight")play("rope",[f.x,1.14,f.z],.89,rate);
      if(stretch)pressure[i]=1;
      else if(depth<2.215)pressure[i]=0;
      if(f.move==="idle"&&f.stamina<38&&frame.second>releaseAt){
        play("recovery",mouth,.43,rate);
        releaseAt=frame.second+2.58;
      }
    }
    for(const e of events){
      const p=frame.poses[e.side];
      const contact=frame.impact;
      const low=e.move==="body" || e.move==="feint";
      const face:[number,number,number]=[p.x+p.facing*.269,low?1.16:1.523,p.z];
      const hand:[number,number,number]=[p.x+p.facing*.195,low?1.218:1.456,
        p.z+p.facing*(e.move==="cross"?.155:-.134)];
      const point:[number,number,number]=contact?.second===frame.second&&contact.sign===p.facing
        ? [contact.x,contact.y,contact.z] : face;
      const power=Math.min(1,p.stamina*.01);
      const rate=.954+power*.068+(e.move==="jab"?.071:e.move==="body"?-.058:0)-e.side*.026;
      switch(e.type){
        case "corner": case "result": case "bell":
          play("bell");
          if(e.type!=="bell"){stop("score");score=55;}
          if(e.type==="corner")play("recovery",[-2.19,1.435,-2.23],1,.919);
          break;
        case "swing":
          play("windup",hand,e.move==="feint"?.56:.88+.21*power,rate);
          break;
        case "miss":
          if(e.move)play("slip",[p.x+p.facing*.71,hand[1],hand[2]],.49,1.23*rate);
          break;
        case "block": case "parry": play("guard",face,e.type==="parry"?.64:1,rate); break;
        case "slip": play(e.type,face,1,rate); break;
        case "clinch": play("clinch",face,1,rate); play("cloth",face,1,.824*rate); play("recovery",face,.64,rate); break;
        case "counter":
          play("counter",point,1,rate);
          if(e.move!=="jab")play("body",point,.62+.17*power,rate*.962);
          break;
        case "hit": case "break":
          if(e.move&&e.move!=="feint")play(e.move,point,.88+.12*power,rate);
          break;
      }
      if(e.type==="counter")cheerFade=154;
      if(e.type==="down"||e.type==="result")cheerFade=0;
      if((e.type==="counter"&&!cheer)||e.type==="down"||e.type==="result"){
        cheer=play("applause",undefined,e.type==="counter"?.66:1);
      }
    }
  }
  return {sound,rest,invalid};
}
