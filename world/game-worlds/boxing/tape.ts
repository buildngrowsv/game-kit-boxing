import type { WorldContext,WorldState } from "../../src/lib/game-studio/worlds/contract";
import { createBout,type Bout,type BoutInput } from "./bout";
import { capture,type FilmFrame } from "./direction";

// Store decisions, never a serialised rig or a trusted score. Five 96-tick
// blocks bound the journal. Even immediately after rollover the start of
// the four-second replay has 144 ticks for drift, rope and impact to settle.
const blockSize=96,blocks=5,frames=240;
const choices=[undefined,"jab","cross","body","feint","slip","clinch"] as const;
type Block={start:WorldState;time:number;inputs:number[]};
const encode=(input:BoutInput)=>{
  const row=choices.findIndex(a=>a===input.action);
  return Math.max(0,row)*18+((input.circle??0)+1)*6+((input.x??0)+1)*2+Number(input.guard===true);
};
function decode(n:unknown):BoutInput|null {
  if(typeof n!=="number"||!Number.isInteger(n)||n<0||n>=choices.length*18)return null;
  return {action:choices[Math.floor(n/18)],circle:Math.floor(n/6)%3-1,x:Math.floor(n/2)%3-1,guard:n%2===1};
}
const record=(v:unknown):v is WorldState=>!!v&&typeof v==="object"&&!Array.isArray(v);

function reel(){
  const tape:FilmFrame[]=[];
  const log:Block[]=[];
  let tick=-1;
  function push(bout:Bout,f:FilmFrame,input?:BoutInput){
    if(!input){
      tape.length=log.length=0;
    }else if(f.tick===tick)return;
    const block=log[log.length-1];
    if(block&&input)block.inputs.push(encode(input));
    if(!block||block.inputs.length===blockSize){
      log.push({start:bout.snapshot(),time:f.second,inputs:[]});
      if(log.length>blocks)log.shift();
    }
    tick=f.tick;
    if(f.phase==="fight"||f.phase==="warmup"||(f.phase==="count"&&bout.state.count<3)){
      if(tape.length>=frames)tape.shift();
      tape.push(f);
    }
  }
  return {tape,push,save:()=>{
    const first=log[0];
    return first?{start:first.start,time:first.time,inputs:log.flatMap(s=>s.inputs)}:null;
  }};
}

// The reconstructed bout has no reference to a live judge, audio channel,
// checkpoint writer or publisher. Only use its poses on matching the live
// save. An older save without film still resumes from its authoritative card.
export function restoreTape(ctx:WorldContext,live:Bout,second:number,saved:unknown) {
  const fresh=()=>({film:reel(),now:capture(live.state,second,[])});
  if(!live.restored||!record(saved)||!Array.isArray(saved.inputs)||saved.inputs.length>=blocks*blockSize||
      typeof saved.time!=="number"||!(saved.time>=0&&saved.time<=second+1e-6))return fresh();
  const b=createBout(ctx.config,ctx.seed,saved.start);
  if(!b.restored||b.state.tick+saved.inputs.length!==live.state.tick)return fresh();
  const film=reel();
  let time=saved.time,now=capture(b.state,time,[]);
  film.push(b,now);
  for(const code of saved.inputs){
    const input=decode(code);
    if(!input)return fresh();
    const acts=b.step(input);
    time+=1/60;
    now=capture(b.state,time,acts,now);
    film.push(b,now,input);
  }
  const compare=({state:s}:Bout)=>JSON.stringify([s.level,s.phase,s.round,s.tick,s.time,
    s.poses,s.score,s.current,s.floor.angle,s.floor.offset,s.floor.velocity,s.floor.stride]);
  if(compare(b)!==compare(live))return fresh();
  if(live.state.phase==="corner"||live.state.phase==="result"){
    now=capture(live.state,second,[],now);
  }else if(Math.abs(time-second)>.001)return fresh();
  return {film,now};
}
