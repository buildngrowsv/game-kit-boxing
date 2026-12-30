(function () {
  'use strict';
  // This is the boxing rulebook. Combat owns movement, collision, hit stop,
  // guard, input buffering, damage and frame windows, including simultaneous hits.
  const rivals = [
    {name:'Teo Costa', speed:1.55, wait:35, read:14, power:.88, style:['jab','cross','jab','body','cross']},
    {name:'Javi Flint', speed:2.1, wait:25, read:10, power:.96, style:['jab','body','jab','feint','cross','jab']},
    {name:'Sol Vega', speed:2.25, wait:16, read:8, power:1.07, style:['body','cross','feint','body','jab','cross']}
  ];
  const marks={jab:1, body:2, cross:3};
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const bonuses={
    rest:{health:39},power:{health:13,damage:1.25},legs:{health:13,speed:2.92,regen:11}
  };
  const zero=()=>[0,0];
  function record(){return {points:zero(),down:zero(),hits:zero(),thrown:zero(),body:zero(),counters:zero()};}
  function judge(card) {
    return card.points.map((n,i)=>10-Number(n<card.points[1-i])-card.down[i]);
  }
  function total(cards){return cards.reduce((sum,card)=>judge(card).map((n,i)=>n+sum[i]),zero());}
  function movesFor(config) {
    return {
      jab:{startup:8, active:3, recovery:14, damage:6, cost:10, guardCost:10, stun:11,
        hitStop:3, push:1.1, reach:.98, height:1.56, radius:.11, lunge:.11, chain:9},
      cross:{startup:config.crossFrames, active:4, recovery:24, damage:16, cost:24, guardCost:29,
        stun:20, blockStun:9, hitStop:6, push:3.4, reach:.90, height:1.53, radius:.12, lunge:.21, chain:4},
      body:{startup:13, active:4, recovery:18, damage:9, cost:16, guardCost:0, stun:14,
        hitStop:4, push:.7, reach:.75, height:1.09, radius:.11, lunge:.15, chain:10, unblockable:true},
      // Half an extension. Even touching shoulders cannot put this inside a hurt volume.
      feint:{startup:5, active:1, recovery:6, damage:0, cost:3, reach:.04, radius:.02, lunge:.04, chain:0}
    };
  }
  const startAt=(level,seed)=>({version:1,level,seed,health:[100,100],corner:'none',cards:[]});
  function validSave(value,config) {
    const integer=(n,low,high)=>Number.isInteger(n)&&n>=low&&n<=high;
    const pair=(v,min,max)=>Array.isArray(v)&&v.length===2&&v.every(n=>integer(n,min,max));
    if(!value || value.version!==1 || !integer(value.level,0,2) || !integer(value.seed,0,4294967295) ||
      !pair(value.health,1,100) || !Array.isArray(value.cards) || value.cards.length>=config.rounds ||
      !(value.cards.length ? Object.hasOwn(bonuses,value.corner) : value.corner==='none'))return null;
    const checked=startAt(value.level,value.seed);
    checked.corner=value.corner;
    checked.health=value.health.slice();
    for(const item of value.cards){
      if(!item)return null;
      const card=record();
      for(const field of Object.keys(card)){
        if(!pair(item[field],0,field==='down'?1:config.roundSeconds*60))return null;
        card[field]=item[field].slice();
      }
      for(const i of [0,1]){
        if(card.hits[i]>card.thrown[i] || card.body[i]>card.hits[i] || card.counters[i]>card.hits[i] ||
          card.points[i]<card.hits[i] || card.points[i]>4*card.hits[i] ||
          card.down[i]+checked.cards.filter(c=>c.down[i]).length>1)return null;
      }
      checked.cards.push(card);
    }
    return checked;
  }

  function create(combat,config,seed,notify) {
    const moves=movesFor(config);
    const hz=combat.hz;
    const tempo={club:1.35,pro:1,elite:.76}[config.rivalPressure];
    const state={phase:'intro',level:0,tick:0,world:null,cards:[],tape:[],result:null};
    let mind,clock,randomState,impact,current,opening,downAt,roundStart;
    function random(){
      randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;
      return randomState/4294967296;
    }
    function restartFeet(health,stamina) {
      const rival=rivals[state.level], perk=bonuses[roundStart.corner]||{};
      mind={walk:0,rest:state.tick+(state.elapsed?57:82),read:0,hold:0,signal:null,fire:0,pattern:0,
        reaction:null,last:null,previous:null,streak:0,retreat:0};
      state.world=combat.create({
        seed:randomState,moves,arena:{minX:-3.5,maxX:3.5,minZ:0,maxZ:0},
        buffer:11,parry:9,dodgeFrames:23,dodgeSpeed:.72,dodgeCost:15,maxCombo:3,
        fighters:[0,1].map(i=>({
          id:i?'red':'blue',x:(i?1:-1)*(state.elapsed?1.14:.895),z:0,
          face:i?Math.PI:0,radius:.47,height:1.86,hp:health[i],maxHp:100,stamina:stamina[i],
          speed:i?rival.speed:(perk.speed||2.31),
          regen:config.recovery+(i?0:perk.regen||0),
          damageScale:i?rival.power:(perk.damage||1),
          moves:Object.keys(moves)
        }))
      });
      impact=null;
    }
    function begin(checkpoint,preview=false){
      roundStart=checkpoint;
      current=record();
      clock=config.roundSeconds*hz;
      randomState=(checkpoint.seed+checkpoint.level*977+checkpoint.cards.length*709)>>>0;
      state.level=checkpoint.level; state.rival=rivals[checkpoint.level];
      state.cards=checkpoint.cards.slice();
      state.round=state.cards.length+1;
      state.tick=0;state.elapsed=0;state.result=null;state.tape=[];
      state.phase=preview?'intro':'fight';state.stop=false;
      state.current=current;state.time=config.roundSeconds;state.count=0;
      state.score=total(state.cards);state.bonus=checkpoint.corner;
      state.last=null;state.threat=null;
      opening=preview?0:60;
      restartFeet(checkpoint.health,[100,100]);
      if(!preview)notify('bell',{level:state.level,round:state.round});
    }
    function newBout(level){ begin(startAt(level,roundStart.seed)); }
    function options(){
      const hp=state.world.fighters[0].hp;
      return Object.entries(bonuses).map(([id,perk])=>({
        id, health:Math.min(100,Math.ceil(hp)+perk.health),
        power:perk.damage?Math.round(100*(perk.damage-1)):0,
        speed:perk.speed?Math.round(100*(perk.speed/2.31-1)):0,
        regen:perk.regen||0
      }));
    }
    function choose(choice){
      const pick=options().find(o=>o.id===choice);
      if(state.phase!=='corner'||!pick)return;
      const health=[pick.health,Math.min(100,Math.ceil(state.world.fighters[1].hp)+22)];
      begin({...roundStart,health,corner:choice,cards:state.cards.slice()});
    }

    // Delayed reads come only from the last visible fighter pose. A feint
    // queues the same initial reaction as a jab, even after the fake is over.
    function opponent(){
      const [p,r]=state.world.fighters;
      const tick=state.tick, level=state.level, profile=state.rival;
      const gap=r.x-p.x;
      const input={};
      if(state.world.freeze)return input;
      if(p.move && p.move!==mind.last && p.phase==='startup' && gap<1.96) {
        mind.streak=p.move===mind.previous?mind.streak+1:1;
        mind.previous=p.move;
        // A repeated lead becomes predictable. Varying the target or showing a
        // feint clears the read. Even the champion waits for a visible cue.
        const read=mind.streak>=(level===0?4:level===1?3:2);
        const wait=read?Math.min(6,Math.round(profile.read*tempo)):Math.round(profile.read*tempo);
        mind.reaction={at:tick+wait,low:p.move==='body',read,
          cover:read||random()<(p.move==='feint'?.98:[.38,.65,.76][level])};
      }
      mind.last=p.move;
      if(r.stun){
        mind.signal=null;
        mind.rest=Math.max(mind.rest,tick+r.stun+5);
      }
      if(r.stun||r.move||r.dodge||r.blockStun)return input;
      if(r.counter>12&&!mind.signal&&gap<1.45&&r.stamina>17){
        mind.hold=0;
        mind.signal=level===2&&!p.guard?'cross':p.guard?'body':'jab';
        mind.fire=tick+7;
        notify('read',{move:mind.signal,step:tick});
      }
      if(mind.signal && tick>=mind.fire){
        input.move=mind.signal;
        mind.signal=null;
        const fake=input.move==='feint';
        const m=moves[input.move];
        const delay=fake?4:profile.wait*tempo+random()*13;
        mind.rest=tick+m.startup+m.active+m.recovery+Math.round(delay);
        mind.retreat=level===1&&!fake?mind.rest-5:0;
        return input;
      }
      if(mind.reaction && tick>=mind.reaction.at){
        const react=mind.reaction; mind.reaction=null;
        if(react.cover&&tick<react.at+11&&(!mind.signal||react.read&&tick+3<mind.fire)){
          mind.signal=null;
          if(react.low&&(level||react.read)&&r.stamina>24){input.dodge=true;return input;}
          mind.hold=tick+23;
          mind.rest=Math.max(mind.rest,mind.hold+5);
        }
      }
      if(mind.signal)return input;
      if(mind.hold>tick)return {guard:true};
      if(tick>=mind.read){
        mind.read=tick+Math.round((8+random()*6)*tempo);
        const tired=r.stamina<23;
        const hasRoom=r.x<2.72;
        const inRange=gap<1.48;
        const waiting=mind.rest>tick;
        mind.walk=gap>(level===1?1.29:1.18)?-.8:0;
        if((tired||mind.retreat>tick)&&gap<2&&hasRoom)mind.walk=.77;
        else if(tick<opening)mind.walk=0;
        if(!waiting&&!tired&&inRange){
          let turn=profile.style[mind.pattern++%profile.style.length];
          if(p.guardAge>26&&gap<1.41)turn='body';
          if((turn==='cross'&&r.stamina<26)||(turn==='body'&&gap>1.41))turn='jab';
          if(p.phase==='recovery'&&level&&gap<1.4)turn='jab';
          mind.signal=turn;
          mind.fire=tick+Math.round((20-level*4+random()*5)*tempo);
          mind.walk=0;
          notify('read',{move:turn,step:tick});
        }else if(tired&&inRange&&!hasRoom&&r.stamina>8)mind.hold=tick+12;
        else if(waiting&&inRange&&tick>=opening&&random()<.13+level*.08)mind.hold=tick+18;
      }
      input.x=mind.walk;
      return input;
    }

    function endRound(stopped){
      state.cards.push(current);
      state.score=total(state.cards);
      state.threat=null;state.count=0;
      if(stopped||state.cards.length===config.rounds){
        const outcome=stopped?Number(drops(1)>=2)-Number(drops(0)>=2):Math.sign(state.score[0]-state.score[1]);
        state.result={outcome,method:stopped?'tko':'points'};
        state.phase='result';
      }else state.phase='corner';
      notify('end',{round:state.round,score:state.score[0],against:state.score[1],result:state.result});
    }
    function drops(i){return state.cards.reduce((a,b)=>a+b.down[i],0)+(state.cards.includes(current)?0:current.down[i]);}
    function contact(e){
      const i=e.actor==='blue'?0:1;
      const foe=state.world.fighters[1-i];
      const clean=e.type==='hit'||e.type==='break';
      const feedback=(key,side=i,amount=0)=>{
        state.last={key,side,amount,at:state.tick,move:e.move,combo:e.combo||0};
        notify('exchange',{object:e.move,reason:key,side,step:state.tick,score:current.points[side]});
      };
      if(e.type==='attack'){
        if(e.move!=='feint')current.thrown[i]++;
        notify('swing',{move:e.move,side:i});
      } else if(clean||e.type==='parry'||e.type==='block'){
        impact={at:state.tick,clean,x:e.x,y:e.y};
        if(clean){
          const points=marks[e.move]+Number(e.counter);
          current.hits[i]++;
          current.points[i]+=points;
          if(e.counter)current.counters[i]++;
          if(e.move==='body'){
            current.body[i]++;
            foe.stamina=Math.max(0,foe.stamina-config.bodyDrain);
            foe.recover=Math.max(foe.recover,30);
          }
          feedback(e.counter?'counter':e.type==='break'?'broken':e.move,i,points);
        }else feedback(e.type,1-i);
        notify('leather',{clean,move:e.move});
      } else if(e.type==='down') current.down[i]++;
      else if(e.type==='evade'){
        foe.counter=Math.max(foe.counter,36);
        feedback('slip',1-i);
      } else if(e.type==='miss'&&e.move!=='feint')feedback('miss');
      else if(e.type==='reject'&&e.reason==='stamina'&&!i)feedback('tired');
    }
    function frame() {
      const gap=state.world.fighters[1].x-state.world.fighters[0].x;
      const count=state.phase==='count'||state.phase==='result'&&state.stop;
      const since=count?state.tick-downAt:0;
      const figures=state.world.fighters.map((f,i)=>{
        const m=moves[f.move];
        const prepare=m?clamp(f.frame/m.startup):0;
        const retract=m?clamp((f.frame-m.startup-m.active)/Math.max(1,m.recovery*.76)):0;
        const extend=m?clamp((prepare-.36)/.64)**1.8*(1-retract)**2:0;
        const wind=m?Math.sin(prepare*Math.PI)*.74:i&&mind.signal?.55:0;
        const knee=f.hp<=0?clamp(since/25)*(state.stop?1:clamp((144-since)/31)):0;
        // The referee stops the exchange at contact. Ease the unhurt fighter
        // back to a neutral corner without stepping the frozen combat world.
        const stand=count&&f.hp>0;
        const u=stand?clamp((since-6)/50):0;
        const back=u*u*(3-2*u);
        const x=f.x+(i?1:-1)*back*Math.max(0,2.42-gap);
        const travel=Math.sin(u*Math.PI);
        const release=count?1-clamp((since-4)/10):1;
        const recoil=state.world.freeze&&f.flash?.13:clamp(f.flash/7);
        return {x,vx:stand?(i?1:-1)*travel*1.9:f.vx,stride:f.stride-back*10,walk:stand?travel:f.walk,
          cover:f.cover*release,slip:f.dodge?1-f.dodge/23:0,move:release?f.move:null,
          extend:extend*release,wind:wind*release,knee,hurt:recoil*release,stamina:f.stamina,gap};
      });
      return {t:state.tick,level:state.level,figures,
        impact:impact?{...impact,force:clamp(1-(state.tick-impact.at)/15)}:null,
        last:state.last,threat:state.threat,time:state.time,points:current.points.slice()};
    }
    function tick(input){
      if(state.phase!=='fight' && state.phase!=='count')return;
      state.tick++;
      if(state.phase==='count'){
        state.count=1+Math.floor((state.tick-downAt)/18);
        if(state.count>=(state.stop?11:9)){
          state.count=0;
          if(state.stop){endRound(true);return;}
          const health=state.world.fighters.map(f=>f.hp<=0?69:f.hp);
          restartFeet(health,[80,80]);
          state.last=null;
          if(clock<=0){endRound(false);return;}
          state.phase='fight';
          opening=state.tick+36;
          notify('bell',{level:state.level,round:state.round,recovery:true});
        }
      } else {
        state.elapsed++;
        clock--;
        state.time=Math.ceil(clock/hz);
        const events=state.world.step({blue:input,red:opponent()});
        for(const e of events)contact(e);
        const enemy=state.world.fighters[1];
        state.threat=enemy.stun?null:mind.signal||(enemy.phase==='startup'?enemy.move:null);
        if(state.world.fighters.some(f=>f.hp<=0)){
          state.phase='count';downAt=state.tick;state.count=1;state.threat=null;
          state.stop=drops(0)>=2||drops(1)>=2;
          notify('down',{step:state.tick,score:drops(1),against:drops(0)});
        } else if(clock<=0)endRound(false);
      }
      // Six seconds at 30 frames/sec. The tape never executes game actions.
      if(state.tick%2===0||state.phase==='result'||state.phase==='corner'){
        state.tape.push(frame());
        if(state.tape.length>180)state.tape.shift();
      }
    }
    begin(startAt(0,seed),true);
    return {state,frame,tick,newBout,choose,options,judge,drops,rivals,checkpoint:()=>roundStart,
      restore:save=>{const good=validSave(save,config);if(good)begin(good);return !!good;},
      canLoad:save=>!!validSave(save,config),
      intro:()=>begin(startAt(0,seed),true)};
  }
  globalThis.GenflickKit.pierNineBout=create;
})();
