import type { CreateWorld, WorldState } from "../../src/lib/game-studio/worlds/contract";
import { createBout, type BoutEvent } from "./bout";
import { controls, type Options } from "./controls";
import { restoreTape } from "./tape";
import { capture, direct } from "./direction";
import { surfaces } from "./pier/surfaces";
import { mixBout } from "./mix";

function range(value:unknown,low:number,high:number,fallback:number) {
  return typeof value==="number" && value>=low && value<=high ? value : fallback;
}

const create:CreateWorld=async ctx=>{
  const bout=createBout(ctx.config,ctx.seed,ctx.resume);
  const {state}=bout;
  const saved=bout.restored?ctx.resume:null;
  const view=saved?.lens && typeof saved.lens==="object" ? saved.lens as WorldState:{};
  const reduce=ctx.canvas.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mode:Options={
    lens:{eye:view.eye===true,angle:range(view.angle,-6.3,6.3,-.128),pitch:range(view.pitch,-.145,1.21,.132),
      zoom:range(view.zoom,.51,1.65,1),reduced:typeof view.reduced==="boolean"?view.reduced:!!reduce},
    slow:saved?.slow===true,coach:typeof saved?.coach==="boolean"?saved.coach:state.coach,
    paused:false, reviewing:false,cursor:0,playing:false,frames:0,
  };
  const [sound,surface]=await Promise.all([mixBout(ctx,()=>mode.lens.eye),surfaces(ctx)]);
  ctx.signal.throwIfAborted();
  const shoot=direct(ctx,surface);
  let second=range(saved?.second,0,1e9,state.tick/60);
  const recording=restoreTape(ctx,bout,second,saved?.film);
  const {film}=recording,{tape}=film;
  let now=recording.now,prev=now,half=false;
  mode.frames=tape.length;
  const review=saved?.review;
  if(review&&typeof review==="object"&&"tick" in review&&mode.frames>1){
    const cursor=tape.findIndex(frame=>frame.tick===review.tick);
    if(cursor>=0){mode.reviewing=true;mode.cursor=cursor;}
  }
  let sounded=-1;
  function hush(){
    sound.rest();
    sounded=-1;
  }
  function snapshot(){
    return {...bout.snapshot(),lens:{...mode.lens},slow:mode.slow,coach:mode.coach,second,
      film:film.save(),
      review:mode.reviewing?{index:Math.floor(mode.cursor),tick:tape[Math.floor(mode.cursor)]?.tick??0}:null};
  }
  function save() {ctx.checkpoint(snapshot());}
  const pad=controls(ctx,state,mode,{
    invalidSheet:sound.invalid,
    change(name){
      if(name==="view"){
        mode.lens.eye=!mode.lens.eye;
        ctx.emit("choice",{view:mode.lens.eye?"eye":"ringside",step:state.tick,replay:mode.reviewing});
        return;
      }
      pad.reset();
      if(name==="pause"){
        if(mode.reviewing) {
          if(mode.cursor>=mode.frames-1)mode.cursor=0;
          mode.playing=!mode.playing;
          if(!mode.playing)hush();
        } else {
          mode.paused=!mode.paused;
          if(mode.paused){save();sound.rest();}
          ctx.emit(mode.paused?"pause":"resume",{step:state.tick,reason:"bout"});
        }
      } else if(mode.frames>1&&!mode.paused) {
        mode.reviewing=!mode.reviewing;
        mode.playing=mode.reviewing;
        mode.cursor=0;
        hush();
        ctx.emit("choice",{step:state.tick,replay:mode.reviewing,frames:mode.frames});
      }
    },
    seek(at){
      if(mode.playing)hush();
      mode.cursor=Math.max(0,Math.min(mode.frames-1,at));
      mode.playing=false;
    },
  });
  if(ctx.canvas.ownerDocument.activeElement===ctx.canvas.ownerDocument.body)ctx.canvas.focus({preventScroll:true});

  function publish(events:BoutEvent[]){
    for(const e of events){
      if(e.type==="swing"||e.type==="count") continue;
      const detail={step:e.step,side:e.side,move:e.move??e.type,outcome:e.type,points:e.amount??0,score:e.score??0,
        round:state.round,rival:state.level,phase:state.phase,tell:ctx.config.tell,bonus:ctx.config.counterBonus};
      if(e.type==="result"&&state.result){
        const event=state.result.outcome===1?"win":state.result.outcome===-1?"loss":"choice";
        ctx.emit(event,{...detail,verdict:state.result.outcome,method:state.result.method,card:state.score});
      } else ctx.emit("choice",detail);
    }
  }

  return {
    step(dt){
      if(mode.paused)return;
      if(mode.reviewing){
        if(mode.playing){
          // The film runs at half speed. Foley follows the recorded hands
          // exactly once per beat, while the ambience keeps its own clock.
          mode.cursor=Math.min(mode.frames-1,mode.cursor+.5);
          const i=Math.floor(mode.cursor);
          sound.sound(tape[i],sounded===i?[]:tape[i].events);
          sounded=i;
          if(mode.cursor>=mode.frames-1){mode.playing=false;hush();}
        }
        return;
      }
      if(mode.slow && (half=!half)){
        prev=now;
        sound.sound(now,[]);
        return;
      }
      const input=pad.take();
      const before=state.phase;
      const events=bout.step(input);
      const newBout=state.tick===0 && (before!==state.phase||input.action==="rematch");
      const newRound=before==="corner"&&state.phase==="fight";
      if(newBout||newRound){
        pad.reset();
        if(newBout)ctx.emit(input.action==="rematch"||input.action==="new"?"restart":"start",
          {seed:ctx.seed,level:state.level,phase:state.phase});
        else ctx.emit("choice",{round:state.round,choice:state.bonus,adapt:state.adapt,step:state.tick});
      }
      second+=dt;
      prev=now;
      now=capture(state,second,events,newBout||newRound?undefined:prev);
      if(newBout||newRound||before!==state.phase)prev=now;
      film.push(bout,now,newBout||newRound?undefined:input);
      mode.frames=tape.length;
      sound.sound(now,events);
      publish(events);
      if(before!==state.phase||newBout||newRound||events.some(e=>e.type==="counter")||
         (state.phase==="fight"&&state.tick%300===0))save();
    },
    frame(alpha){
      if(mode.reviewing){
        const i=Math.floor(mode.cursor);
        const a=tape[i],b=mode.cursor===i?a:tape[Math.min(i+1,tape.length-1)];
        shoot(a,b,mode.cursor-i,mode.lens);
        pad.update(a);
      } else {
        shoot(prev,now,mode.paused?1:alpha,mode.lens);
        pad.update(now);
      }
    },
    snapshot,
    pause(paused){
      pad.reset();
      if(paused&&state.phase==="fight")save();
    },
    dispose(){pad.dispose();surface.dispose();tape.length=0;},
  };
};
export default create;
