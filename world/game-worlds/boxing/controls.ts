import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import { judge, type Action, type BoutInput, type BoutState, type Technique } from "./bout";
import { type FilmFrame, type Lens } from "./direction";
import { broadcast } from "./broadcast";
import { words, type Words } from "./words";

const icons={
  pause:"M8 5v14M16 5v14",
  resume:"M6 4 20 12 6 20z",
  replay:"M3 3v6h6M3 9a9 9 0 1 1 1 9M10 8l6 4-6 4z",
  eye:"M2 12Q12 -3 22 12Q12 27 2 12z M15 12a3 3 0 1 0 -6 0a3 3 0 1 0 6 0",
  ring:"M2 7h13v11H2z M15 10l7-4v13l-7-4z",
};
type Hold="left"|"right"|"circleLeft"|"circleRight"|"guard";
type Move=Technique|Hold;
type Command=Action|Hold|"view"|"pause"|"replay";
const bindings:Record<string,Command>={
  ArrowUp:"circleLeft",ArrowDown:"circleRight",KeyW:"circleLeft",KeyX:"circleRight",
  ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",Space:"guard",KeyJ:"jab",KeyK:"cross",
  KeyL:"body",KeyF:"feint",KeyS:"slip",KeyC:"clinch",KeyP:"pause",KeyR:"replay",KeyV:"view",
  Digit1:"rest",Digit2:"power",Digit3:"legs",
};
const documentText=(el:HTMLElement,t:string)=>{ if(el.textContent!==t)el.textContent=t; };
function bounded(n:number,min:number,max:number) {return Math.max(min,Math.min(max,n));}
export type Options = { lens:Lens; slow:boolean; coach:boolean; paused:boolean; reviewing:boolean;
  cursor:number; playing:boolean; frames:number };
export type Switches = {
  invalidSheet:boolean;
  change:(name:"pause"|"view"|"replay")=>void;
  seek:(at:number)=>void;
};

function advice(s:BoutState,w:Words) {
  switch(s.advice) {
    case "slip": return w.tip3;
    case "counter": return w.counter+"  ·  "+w.cross;
    case "feint": case "vary": return w.drawGuard;
    case "rest": return w.tip4;
    case "close": return w.tip1;
    case "clinch": return w.clinch+"  ·  "+w.energy;
    case "body": return w.body+"  ·  "+w.energy;
    case "guard": return w.guard+"  ·  "+w.counter;
    default:return "";
  }
}

function call(frame:FilmFrame,w:Words) {
  const e=frame.call;
  if(frame.threat) return w.incoming+"  ·  "+w[frame.threat];
  if(!e) return "";
  switch(e.type){
    case "hit": case "break": case "counter":
      return (e.type==="counter"?w.counter:e.move?w[e.move]:w.hits)+"  +"+e.amount+
        (e.combo && e.combo>1 ? "  ·  "+w.combo+" ×"+e.combo : "");
    case "opening": case "slip": case "miss":
    case "tired": case "block": case "parry": case "clinch": return w[e.type];
    default:return "";
  }
}

export function controls(ctx:WorldContext,state:BoutState,mode:Options,actions:Switches){
  const {hud,signal,canvas}=ctx;
  const doc=hud.ownerDocument,win=doc.defaultView!;
  const w=words[ctx.locale];
  const tell=ctx.config.tell==="dip"?w.dip:w.rise;
  const hero=state.ringName||w.blue;
  const moves:Move[]=["left","right","circleLeft","circleRight","jab","cross","body","feint","slip","clinch","guard"];
  const keys=["←","→","↑","↓","J","K","L","F","S","C",w.space];
  const held=new Map<string,Move>();
  const touches=new Map<Move,HTMLButtonElement>();
  const pending:Action[]=[];
  let drag:{id:number;x:number;y:number}|null=null;

  function tag<K extends keyof HTMLElementTagNameMap>(parent:HTMLElement,type:K,css="",label=""){
    const node=doc.createElement(type);
    if(css)node.className=css;
    if(label)node.textContent=label;
    parent.appendChild(node);
    return node;
  }
  const game=tag(hud,"section","p9");
  game.setAttribute("aria-label",w.title);
  game.setAttribute("aria-keyshortcuts","H");
  game.dir=ctx.locale==="ar"?"rtl":"ltr";
  tag(game,"style","",broadcast);
  function button(place:HTMLElement,name:string,label:string,shortcut="",main=false) {
    const el=tag(place,"button",main?"primary":"");
    el.type="button";
    el.dataset.action=name;
    if(shortcut)tag(el,"kbd","",shortcut).setAttribute("aria-hidden","true");
    tag(el,"span","",label);
    el.setAttribute("aria-label",label);
    return el;
  }
  function menu(place:HTMLElement,id:Command,label:string,key="",main=false){
    const el=button(place,id,label,key,main);
    el.addEventListener("click",()=>{press(id);canvas.focus({preventScroll:true});});
    return el;
  }
  function bugSide(parent:HTMLElement){
    const side=tag(parent,"div","corner");
    const name=tag(side,"div","name");
    const title=tag(name,"b");
    title.dir="auto";
    const points=tag(name,"strong");
    points.title=w.points;
    function bar(title:string){
      const shell=tag(side,"div","bar");
      shell.setAttribute("role","meter");
      shell.setAttribute("aria-label",title);
      shell.setAttribute("aria-valuemin","0");
      shell.setAttribute("aria-valuemax","100");
      const fill=tag(shell,"i");
      return (value:number)=>{
        const fraction=String(Math.round(value));
        if(shell.getAttribute("aria-valuenow")!==fraction){
          shell.setAttribute("aria-valuenow",fraction);
          fill.style.transform="scaleX("+(value/100)+")";
        }
      };
    }
    const health=bar(w.health),stamina=bar(w.energy);
    return (fighter:string,score:number,hp:number,energy:number)=>{
      documentText(title,fighter);documentText(points,String(score));health(hp);stamina(energy);
    };
  }

  const bug=tag(game,"div","bug");
  const blue=bugSide(bug);
  const clock=tag(bug,"div","clock");
  const round=tag(clock,"small");
  const time=tag(clock,"strong");
  const red=bugSide(bug);
  const tools=tag(game,"div","tools");
  function tool(id:Command,key:string) {
    const node=menu(tools,id,"");
    const svg=doc.createElementNS("http://www.w3.org/2000/svg","svg");
    const path=doc.createElementNS("http://www.w3.org/2000/svg","path");
    svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
    svg.appendChild(path);node.replaceChildren(svg);
    node.setAttribute("aria-keyshortcuts",key);
    return (icon:keyof typeof icons,active=false,disabled=false)=>{
      if(node.dataset.icon!==icon){
        node.title=w[icon]+" ("+key+")";
        node.setAttribute("aria-label",node.title);
        node.dataset.icon=icon;
        path.setAttribute("d",icons[icon]);
      }
      const pressed=String(active);
      if(node.getAttribute("aria-pressed")!==pressed)node.setAttribute("aria-pressed",pressed);
      if(node.disabled!==disabled)node.disabled=disabled;
    };
  }
  const pause=tool("pause","P"),view=tool("view","V"),replay=tool("replay","R");
  const notice=tag(game,"div","notice");
  notice.setAttribute("role","status");
  const sheet=tag(game,"div","sheet");
  const rail=tag(game,"div","rail");
  const strip=tag(rail,"div","strip");
  const coach=tag(strip,"div","coach");
  const enter=menu(strip,"start",w.start,"↵",true);
  const deck=tag(rail,"div","deck");
  const reel=tag(rail,"div","reel");
  const play=menu(reel,"pause",w.pause);
  const slider=tag(reel,"input");
  slider.type="range";
  slider.min="0"; slider.step="1";
  slider.setAttribute("aria-label",w.replay);
  slider.addEventListener("input",()=>actions.seek(slider.valueAsNumber));
  slider.addEventListener("pointerdown",()=>actions.seek(mode.cursor));
  menu(reel,"replay",w.returnLive,"R",true);

  function press(id:Command,source=""){
    if(id==="pause"||id==="replay"||id==="view") {actions.change(id);return;}
    if(mode.paused||mode.reviewing)return;
    if(id==="left"||id==="right"||id==="circleLeft"||id==="circleRight"||id==="guard"){
      if(source)held.set(source,id);
      return;
    }
    if(pending.length<3)pending.push(id);
  }
  function reset(){held.clear();pending.length=0;drag=null;}
  for(const [index,move] of moves.entries()){
    const control=button(deck,move,w[move],keys[index]);
    touches.set(move,control);
    if(move==="circleLeft"||move==="circleRight"){
      const left=move==="circleLeft";
      control.title=w[move];
      control.setAttribute("aria-keyshortcuts",left?"ArrowUp W":"ArrowDown X");
      const sign=doc.createElementNS("http://www.w3.org/2000/svg","svg");
      sign.setAttribute("viewBox","0 0 24 24");
      sign.setAttribute("aria-hidden","true");
      const path=doc.createElementNS("http://www.w3.org/2000/svg","path");
      path.setAttribute("d",left?"M4 10A8.5 8.5 0 1 1 6 18M4 4V10H10":"M20 10A8.5 8.5 0 1 0 18 18M20 4V10H14");
      sign.appendChild(path);
      control.appendChild(sign);
    }
    control.addEventListener("pointerdown",event=>{
      if(event.button!==0)return;
      event.preventDefault();
      control.setPointerCapture(event.pointerId);
      canvas.focus({preventScroll:true});
      press(move,"p"+event.pointerId);
    });
    for(const name of ["pointerup","pointercancel","lostpointercapture"] as const)
      control.addEventListener(name,event=>held.delete("p"+event.pointerId));
    control.addEventListener("click",event=>{
      if(event.detail===0)press(move);
    });
    // When a hold control itself has keyboard focus, native button clicks
    // occur on release. Start the hold on key-down to match pointer input.
    if(move==="guard"||move==="left"||move==="right"||move==="circleLeft"||move==="circleRight"){
      const name="focus-"+move;
      control.addEventListener("keydown",event=>{
        if(event.code!=="Space"&&event.code!=="Enter")return;
        event.preventDefault();
        if(!event.repeat)press(move,name);
      });
      control.addEventListener("keyup",event=>{
        if(event.code==="Space"||event.code==="Enter")held.delete(name);
      });
      control.addEventListener("blur",()=>held.delete(name));
    }
  }
  function enterAction():Command|null {
    if(mode.reviewing)return "replay";
    if(mode.paused)return "pause";
    if(state.phase==="warmup")return "start";
    if(state.phase==="result")return state.result?.outcome===1?(state.level<2?"next":"new"):"rematch";
    return null;
  }
  win.addEventListener("keydown",event=>{
    if(event.altKey||event.ctrlKey||event.metaKey||event.defaultPrevented)return;
    const target=event.target;
    if(target instanceof HTMLElement && target!==canvas && !game.contains(target))return;
    if(event.code==="KeyH"){
      if(!event.repeat && !mode.paused && (mode.reviewing || state.phase==="warmup"||state.phase==="fight")){
        game.hidden=!game.hidden;
        if(game.hidden)canvas.focus({preventScroll:true});
      }
      return;
    }
    if((target instanceof HTMLInputElement && !["KeyV","KeyP","KeyR"].includes(event.code)) ||
       (target instanceof HTMLButtonElement && (event.code==="Enter"||event.code==="Space")))return;
    const id=event.code==="Enter"?enterAction():bindings[event.code];
    if(!id)return;
    event.preventDefault();
    if(!event.repeat)press(id,event.code);
  },{signal});
  win.addEventListener("keyup",e=>held.delete(e.code),{signal});
  win.addEventListener("blur",reset,{signal});
  canvas.title=w.orbit;
  canvas.addEventListener("pointerdown",e=>{
    if(e.button===0&&!drag){
      canvas.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    }
  },{signal});
  canvas.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(mode.lens.eye && (Math.abs(dx)+Math.abs(dy)>1))actions.change("view");
    mode.lens.angle=(mode.lens.angle-dx*6.3/Math.max(240,canvas.clientWidth))%(Math.PI*2);
    mode.lens.pitch=bounded(mode.lens.pitch+dy*2.4/Math.max(240,canvas.clientHeight),-.145,1.21);
    drag.x=e.clientX;drag.y=e.clientY;
  },{signal});
  canvas.addEventListener("lostpointercapture",e=>{if(e.pointerId===drag?.id)drag=null;},{signal});
  canvas.addEventListener("wheel",e=>{
    if(e.ctrlKey||mode.lens.eye)return;
    e.preventDefault();
    mode.lens.zoom=bounded(mode.lens.zoom+e.deltaY*.001,.51,1.65);
  },{signal,passive:false});
  canvas.addEventListener("dblclick",()=>{
    Object.assign(mode.lens,{angle:-.28,pitch:.125,zoom:1});
  },{signal});

  function heldDown(name:Move){
    for(const move of held.values())if(move===name)return true;
    return false;
  }
  function take():BoutInput {
    return {x:Number(heldDown("right"))-Number(heldDown("left")),
      circle:Number(heldDown("circleRight"))-Number(heldDown("circleLeft")),guard:heldDown("guard"),action:pending.shift()};
  }

  function showSheet(kind:string) {
    if(sheet.dataset.mode===kind)return;
    sheet.dataset.mode=kind;
    sheet.hidden=!kind;
    sheet.replaceChildren();
    if(!kind)return;
    sheet.scrollTop=0;
    const text=(value:string)=>tag(sheet,"p","",value);
    const line=(label:string,info:string)=>{
      const row=tag(sheet,"div","stats");
      tag(row,"span","",label);
      tag(row,"strong","",info).dir="ltr";
    };
    const option=(name:string,checked:boolean,update:(value:boolean)=>void)=>{
      const label=tag(sheet,"label","check");
      const check=tag(label,"input");
      check.type="checkbox";check.checked=checked;
      check.addEventListener("change",()=>update(check.checked));
      tag(label,"span","",name);
    };
    tag(sheet,"small","",w.title+"  ·  "+w.belt);
    if(kind==="pause"){
      tag(sheet,"h2","",w.pause);
      if(actions.invalidSheet)text(w.soundError);
      text(w.rules);
      text(tell+"  →  "+w.slip+"  →  "+w.counter+" +"+ctx.config.counterBonus);
      text(w.orbit+"  ·  V "+w.eye+"  ·  R "+w.replay+"  ·  H "+w.toggle);
      option(w.coach,mode.coach,value=>mode.coach=value);
      option(w.slow,mode.slow,value=>mode.slow=value);
      option(w.motion,mode.lens.reduced,value=>mode.lens.reduced=value);
      menu(sheet,"pause",w.resume,"P",true);
      return;
    }
    if(kind==="corner"){
      tag(sheet,"h2","",w.corner);
      line(w.round+" "+state.round+"  ·  "+w.hits,state.current.hits.join(" – "));
      line(w.points+"  ·  "+w.result,state.score.join(" – "));
      if(mode.coach && state.adapt) text(w.adapts+" · "+w[state.adapt]);
      if(mode.coach)text(advice(state,w));
      text(w.choose);
      for(const [i,item] of state.options.entries()){
        const perk=item.power?"  ·  +"+item.power+"%":item.speed?"  ·  +"+item.speed+"%":"";
        menu(sheet,item.id,w[item.id]+perk+"   ·   ♥ "+item.health,String(i+1),i===0);
      }
    } else if(state.result) {
      const win=state.result.outcome>0;
      const result=win?(state.level===2?w.champion:w.win):state.result.outcome<0?w.loss:w.draw;
      tag(sheet,"h2","",result);
      line(state.result.method==="tko"?w.tko:w.result,state.score.join(" – "));
      for(const [i,card] of state.cards.entries())line(w.round+" "+(i+1)+"  ·  "+card.hits.join(" – ")+" "+w.hits,judge(card).join(" – "));
      if(win && state.level<2)menu(sheet,"next",w.next,"↵",true);
      menu(sheet,"rematch",w.rematch,win?"":"↵",!win);
      menu(sheet,"new",w.new,win&&state.level===2?"↵":"",win&&state.level===2);
    }
  }

  function update(frame:FilmFrame){
    const review=mode.reviewing;
    const closed=!review && (state.phase==="corner"||state.phase==="result");
    const frozen=review?!mode.playing:mode.paused;
    const practice=frame.phase==="warmup";
    const fighting=frame.phase==="fight"||practice;
    if(mode.paused||closed||(!fighting&&!review))game.hidden=false;
    if(game.hidden)return;
    game.classList.toggle("first",mode.lens.eye);
    const name=review?w.replay:practice?w.warmup:w.round+" "+frame.round;
    const label=practice?"∞":Math.floor(frame.time/60)+":"+String(frame.time%60).padStart(2,"0");
    documentText(round,name);documentText(time,label);
    const [p,r]=frame.poses;
    blue(hero,frame.points[0],p.health,p.stamina);
    red(state.rival,frame.points[1],r.health,r.stamina);
    pause(frozen?"resume":"pause",frozen);
    view(mode.lens.eye?"ring":"eye",mode.lens.eye,closed||p.move==="down");
    replay("replay",review,mode.frames<2 || mode.paused);
    reel.hidden=!review;
    deck.hidden=!fighting||review||mode.paused;
    enter.hidden=!practice;
    const liveHint=mode.coach&&fighting?advice(state,w):"";
    strip.hidden=review||mode.paused||!fighting;
    documentText(coach,practice&&mode.coach&&!state.counter&&!state.opening?
      tell+"  →  "+w.slip+"  →  "+w.cross:liveHint);
    if(review){
      slider.max=String(mode.frames-1);
      slider.value=String(Math.floor(mode.cursor));
      documentText(play,mode.playing?w.pause:w.resume);
      play.setAttribute("aria-label",play.textContent!);
    }
    const msg=!review && frame.phase==="count"?w.down+"  ·  "+state.count:call(frame,w);
    documentText(notice,mode.paused||closed?"":practice && actions.invalidSheet ? w.soundError : msg);
    const colour=frame.threat?"":frame.call?String(frame.call.side):"";
    if(notice.dataset.side!==colour)notice.dataset.side=colour;
    for(const [move,node] of touches){
      const match=move===p.move||heldDown(move);
      node.classList.toggle("pressed",match);
      const hint=state.counter||state.opening?"cross":state.advice;
      node.classList.toggle("use",mode.coach&&hint===move);
    }
    showSheet(mode.paused?"pause":closed?state.phase:"");
  }
  return {take,reset,update,dispose:()=>game.remove()};
}
