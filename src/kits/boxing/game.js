(function () {
  'use strict';
  const kit=globalThis.GenflickKit;
  const mapping={
    ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
    KeyJ:'jab',KeyK:'cross',KeyL:'body',KeyF:'feint',KeyS:'slip',ArrowDown:'slip',Space:'guard'
  };
  const keyCaps={left:'←',right:'→',guard:'␣',slip:'S',jab:'J',cross:'K',body:'L',feint:'F'};
  const icons={
    heart:'M12 22L3 13C-3 6 6 -1 12 6C18 -1 27 6 21 13Z',
    gas:'M13 1H21L14 10H21L6 24L9 14H3Z',
    sound:'M3 9H7L12 5V19L7 15H3Z M15 8Q19 12 15 16 M18 5Q25 12 18 19',
    quiet:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15 M22 9L16 15',
    settings:'M3 5H21 M3 12H21 M3 19H21 M8 3V7 M16 10V14 M10 17V21',
    pause:'M7 5H9V19H7Z M15 5H17V19H15Z',
    play:'M6 4L20 12L6 20Z',
    back:'M20 12H4 M10 5L3 12L10 19',
    guide:'M4 4Q8 2 12 5Q16 2 20 4V19Q16 17 12 20Q8 17 4 19Z M12 5V20',
    replay:'M3 11A9 9 0 1 1 5 18 M3 4V11H10 M10 9L15 12L10 15Z',
    save:'M4 3H17L21 7V21H4Z M8 3V10H16V3 M8 21V14H17V21',
    next:'M3 12H20 M13 5L20 12L13 19'
  };
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const text=(element,value)=>{const s=String(value);if(element.textContent!==s)element.textContent=s;};

  globalThis.GenflickKit.mount=function(ctx){
    const root=ctx.root, cfg=ctx.config, t=kit.pierNineWords[ctx.locale];
    const rtl=ctx.locale==='ar';
    const name=cfg.ringName.trim()||t.blue;
    const sound=kit.pierNineRingside.soundDesk();
    const opts={sound:true,motion:ctx.reducedMotion??matchMedia('(prefers-reduced-motion: reduce)').matches,
      contrast:matchMedia('(prefers-contrast: more)').matches,large:false,coach:cfg.coach,slow:false};
    const listeners=new AbortController(), bind=(node,kind,cb)=>node.addEventListener(kind,cb,{signal:listeners.signal});
    const game=kit.pierNineBout(ctx.components.combat,cfg,ctx.seed,notice);
    const s=game.state;
    let disposed=false,frameId=0,previous=0,acc=0,previewTime=0;
    let screen='',returnTo='',reviewAt=0,playing=false,needLayout=true,layout;
    let saved=null,savePending=false,readDone=false;
    const down=new Map(),held=new Set(),keys={};
    let pulse=null, gamepadPrev=new Set();
    const emit=(event,data={})=>ctx.emit(event,{bout:s.level+1,round:s.round,...data});
    function node(tag,cls,parent,content){
      const el=document.createElement(tag);
      if(cls)el.className=cls;
      if(content!==undefined)text(el,content);
      if(parent)parent.append(el);
      return el;
    }
    function icon(key){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',icons[key]);svg.append(path);
      return svg;
    }
    function button(parent,action,label,run,style='',symbol=''){
      const b=node('button',style,parent);
      b.type='button';b.dataset.action=action;
      if(symbol)b.append(icon(symbol));
      if(style==='icon'){b.setAttribute('aria-label',label);b.title=label;}
      else b.append(document.createTextNode(label));
      if(run)b.onclick=()=>{sound.start();sound.hit('tap');run(b);};
      return b;
    }
    function championshipBelt(){
      const ns='http://www.w3.org/2000/svg';
      const svg=document.createElementNS(ns,'svg');
      svg.setAttribute('viewBox','0 0 400 100');
      svg.setAttribute('class','belt');svg.setAttribute('aria-hidden','true');
      function plate(fill,d){
        const el=document.createElementNS(ns,'path');
        el.setAttribute('fill',fill);el.setAttribute('stroke','#120f22');el.setAttribute('stroke-width','2');el.setAttribute('d',d);
        svg.append(el);
      }
      plate('#1e2840','M4 28L136 15L200 4L264 15L396 28V72L270 85L200 96L130 85L4 72Z');
      plate('#b97b22','M24 33L134 21L166 8H234L266 21L376 33V67L266 79L234 92H166L134 79L24 67Z');
      plate('#ffe58a','M27 34L135 22L166 8H234L265 22L373 34V60L259 72L231 85H169L141 72L27 60Z');
      plate('#182038','M39 39L138 29V67L39 56Z M361 39L262 29V67L361 56Z');
      plate('#ffbc38','M165 11L200 2L235 11L254 48L235 84L200 97L165 84L146 48Z');
      plate('#151730','M168 17L200 8L232 17L246 48L232 78L200 89L168 78L154 48Z');
      plate('#ffde73','M199 16L208 37L232 38L214 54L220 77L199 64L178 77L184 54L167 38L191 37Z');
      plate('#61fff2','M45 45L102 40L107 34L127 49L107 61L101 54L45 51Z M355 45L298 40L293 34L273 49L293 61L299 54L355 51Z');
      return svg;
    }
    function describe(el,label){el.setAttribute('aria-label',label);return el;}
    function speak(label){text(live,label);}
    const wrap=node('div','p9',root); wrap.dir=rtl?'rtl':'ltr'; wrap.lang=ctx.locale;
    node('style','',wrap,kit.pierNineRingside.css);
    const canvas=node('canvas','stage',wrap);canvas.setAttribute('aria-hidden','true');
    const stadium=kit.pierNineArt(canvas,ctx.assets.harbor);
    const poster=node('div','poster',wrap), brand=node('div','brand',poster);
    node('div','nameplate',brand,t.belt);
    const logo=describe(node('h1','',brand,'PIER'),t.title);logo.dir='ltr';node('b','',logo,'9');
    const actions=node('div','actions',poster);
    const matchup=node('div','versus',actions);matchup.dir='ltr';
    node('bdi','',matchup,name);node('span','',matchup,'VS');node('bdi','',matchup,s.rival.name);
    const start=button(actions,'start',t.start,()=>enter('start',0),'hot','play');
    const minor=node('div','under',actions);
    button(minor,'guide',t.guide,()=>panel('guide'),'','guide');
    button(minor,'settings',t.settings,()=>panel('settings'),'icon','settings');
    const mute=button(minor,'sound',t.sound,()=>toggle('sound'),'icon','sound');

    const fight=node('div','fight',wrap);fight.tabIndex=-1;
    fight.setAttribute('role','group');describe(fight,t.title);
    const hud=node('div','hud',fight);hud.dir='ltr';
    function side(who){
      const section=node('div','side',hud), id=node('div','idrow',section);
      const fighter=node('bdi','who',id,who),score=node('span','mark',id);
      function meter(kind,style){
        const item=node('div','item '+style,section);
        item.append(icon(style==='gas'?'gas':'heart'));
        const rail=node('div','meter '+style,item);
        rail.setAttribute('role','meter');rail.setAttribute('aria-valuemin','0');rail.setAttribute('aria-valuemax','100');
        const bar=node('i','',rail);
        return value=>{
          const rounded=Math.round(value);
          if(rail.dataset.value===String(rounded)&&rail.dataset.who===fighter.textContent)return;
          rail.dataset.value=String(rounded);rail.dataset.who=fighter.textContent;
          describe(rail,fighter.textContent+' · '+kind);rail.setAttribute('aria-valuenow',String(rounded));
          bar.style.width=rounded+'%';
        };
      }
      return {fighter,score,hp:meter(t.health,''),gas:meter(t.energy,'gas')};
    }
    const left=side(name);
    const clock=node('div','clock',hud);const clockInfo=node('div','',clock);
    const round=node('span','round',clockInfo);round.dir=wrap.dir;
    const time=node('span','time',clockInfo);
    const pauseButton=button(clock,'pause',t.pause,()=>pause(),'icon','pause');
    pauseButton.setAttribute('aria-keyshortcuts','P Escape');
    const right=side(s.rival.name);
    const route=node('div','track',hud.querySelector('.idrow'));
    route.setAttribute('role','img');const stars=[0,1,2].map(()=>node('i','',route));
    const info=node('div','info',hud);info.dir=wrap.dir;
    const alarm=node('span','alarm',info),feed=node('span','feed',info);
    const count=node('div','count',fight);node('span','',count,t.down);const counter=node('b','',count);
    const controls=node('div','deck',fight);controls.dir='ltr';
    const cue=node('div','cue',controls),coach=node('span','coach',cue);coach.dir=wrap.dir;
    function pad(items){
      const grid=node('div','pad',controls);
      for(const action of items){
        const b=keys[action]=button(grid,action,'',null,'key');
        const arrow=action==='left'||action==='right';
        b.dir=wrap.dir;describe(b,t[action]);
        if(arrow||action==='guard')b.setAttribute('aria-pressed','false');
        b.setAttribute('aria-keyshortcuts',action==='guard'?'Space':arrow?'Arrow'+(action==='left'?'Left':'Right'):keyCaps[action]);
        b.title=t[action]+' · '+keyCaps[action];
        const glyph=node(arrow?'span':'kbd',arrow?'arrow':'',b,keyCaps[action]);
        glyph.dir='ltr';glyph.setAttribute('aria-hidden','true');
        if(!arrow)node('span','',b,t[action]);
        b.oncontextmenu=event=>event.preventDefault();
        b.onpointerdown=e=>{
          if(e.button!==0||screen)return;
          e.preventDefault();
          sound.start();
          try{b.setPointerCapture(e.pointerId);}catch{/* synthetic input has no capture */}
          press('pointer'+e.pointerId,action);
        };
        b.onlostpointercapture=e=>release('pointer'+e.pointerId);
        // A virtual click from a switch or a screen reader has no pointerdown.
        b.onclick=e=>{
          if(e.detail!==0||screen)return;
          if(arrow||action==='guard'){
            const id='switch'+action;
            if(down.has(id))release(id);
            else{
              if(arrow)release(action==='left'?'switchright':'switchleft');
              press(id,action);
            }
          }else{press('click',action);release('click');}
        };
      }
    }
    pad(['left','right','slip','guard']);pad(['jab','cross','feint','body']);

    const veil=node('div','veil',wrap), card=node('div','card',veil);
    card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.tabIndex=-1;
    const tape=node('div','tape',wrap),stamp=node('div','feed',tape);
    const strip=node('div','strip',tape);
    const play=button(strip,'play',t.resume,()=>{setPlayback(!playing);},'icon','play');
    const slider=describe(node('input','',strip),t.replay);slider.type='range';slider.min='0';slider.dir='ltr';slider.step='1';
    slider.oninput=()=>{setPlayback(false);reviewAt=Number(slider.value);};
    button(strip,'back',t.back,back,'','back');
    const live=node('div','sr',wrap);live.setAttribute('role','status');live.setAttribute('aria-live','polite');
    const show=(el,flag)=>{el.hidden=!flag;el.inert=!flag;};
    function toggle(field){
      opts[field]=!opts[field];
      applyOptions();
      if(field==='sound'&&opts.sound){sound.start();sound.hit('tap');}
    }
    function applyOptions(){
      wrap.classList.toggle('high',opts.contrast);
      wrap.classList.toggle('large',opts.large);
      sound.setMuted(!opts.sound);
      mute.setAttribute('aria-pressed',String(opts.sound));
      mute.replaceChildren(icon(opts.sound?'sound':'quiet'));
      needLayout=true;
    }
    function release(id){
      const action=down.get(id);
      if(!action)return;
      down.delete(id);
      if(!Array.from(down.values()).includes(action)){
        held.delete(action);keys[action]?.classList.remove('pressed');
        if(['guard','left','right'].includes(action))keys[action].setAttribute('aria-pressed','false');
      }
    }
    function clear(){
      for(const id of down.keys())release(id);
      pulse=null;acc=0;previous=0;
    }
    function press(id,action){
      if(screen||s.phase!=='fight'||down.has(id))return;
      down.set(id,action);
      held.add(action);keys[action]?.classList.add('pressed');
      if(['guard','left','right'].includes(action))keys[action].setAttribute('aria-pressed','true');
      if(!['left','right','guard'].includes(action))pulse=action;
    }
    function readInput(){
      const input={x:Number(held.has('right'))-Number(held.has('left')),guard:held.has('guard')};
      if(pulse==='slip')input.dodge=true;
      else if(pulse)input.move=pulse;
      pulse=null;
      return input;
    }
    function livePlay(){
      return !screen&&(s.phase==='fight'||s.phase==='count');
    }
    function enter(event,level){
      clear();game.newBout(level);panel('');emit(event,{object:'ring',seed:game.checkpoint().seed});
    }
    function resume(){
      clear();panel('');emit('resume',{step:s.tick});
    }
    function pause(){
      if(!livePlay())return;
      clear();panel('pause');emit('pause',{step:s.tick});
    }
    function home(){
      clear();game.intro();panel('');
    }
    function back(){
      if(screen==='replay'){panel(returnTo);return;}
      if(screen==='pause'){resume();return;}
      if(screen==='code'){panel('settings');return;}
      if(screen==='guide'||screen==='settings')panel(s.phase==='intro'?'':'pause');
    }
    function setPlayback(on){
      playing=on;if(on&&reviewAt>=s.tape.length-1)reviewAt=0;
      play.replaceChildren(icon(on?'pause':'play'));
      describe(play,on?t.pause:t.resume);play.title=on?t.pause:t.resume;
    }
    function replay(){
      if(!s.tape.length)return;
      returnTo=screen;reviewAt=0;
      slider.max=String(s.tape.length-1);slider.value='0';setPlayback(!opts.motion);
      panel('replay');
      emit('choice',{object:'replay',step:s.tick});
    }
    function load(value){
      if(!game.restore(value))return false;
      clear();panel('');emit('start',{reason:'restore',step:s.tick});return true;
    }
    const slot='boxing-round';
    // Opening a portable-save service can add a toolbar to the viewport.
    // Request it in the menu, never during a live exchange.
    let reading=null;
    function readSlot(){
      if(!reading)reading=Promise.resolve().then(()=>ctx.services.load(slot)).then(value=>{
        if(game.canLoad(value))saved=value;
      }).catch(()=>{}).finally(()=>{
        readDone=true;
        if(!disposed)updateLoad();
      });
      return reading;
    }
    function updateLoad(){
      const b=card.querySelector('[data-action=load]');
      if(!b)return;
      b.hidden=!saved&&readDone;
      b.disabled=!readDone;
      if(saved)text(b,t.load+' · '+game.rivals[saved.level].name+' · '+(saved.cards.length+1));
    }
    function showCode(){
      panel('code');
    }
    async function save(){
      if(savePending)return;
      const value=game.checkpoint();
      savePending=true;
      panel('code');
      let ok=false;
      try{await readSlot();if(!disposed)ok=await ctx.services.save(slot,value);}catch{/* transferable code remains available */}
      savePending=false;
      if(disposed)return;
      if(ok){saved=value;emit('checkpoint',{reason:'saved',round:value.cards.length+1});}
      const message=card.querySelector('.saving');
      if(message&&screen==='code')text(message,ok?t.saved:t.failed);
      updateLoad();
    }
    function panel(next){
      screen=next;needLayout=true;
      const intro=s.phase==='intro';
      const review=next==='replay';
      show(poster,intro&&!next);show(fight,!intro&&!next);
      show(tape,review);show(veil,!!next&&!review);
      card.replaceChildren();
      if(!next){
        if(!intro){
          stars.forEach((star,i)=>{star.className=i<s.level?'won':i===s.level?'active':'';});
          describe(route,t.belt+' · '+(s.level+1)+' / 3');
          fight.focus({preventScroll:true});
        }
        else if(document.hasFocus()&&navigator.userActivation?.hasBeenActive)start.focus({preventScroll:true});
        return;
      }
      if(review){slider.focus({preventScroll:true});return;}
      const outcome=s.result?.outcome;
      const won=outcome===1, champion=won&&s.level===2;
      const title=next==='result'?(won?(champion?t.champion:t.win):outcome===0?t.draw:t.loss):t[next];
      describe(card,title);
      const strap=next==='result'||next==='corner'||next==='pause'?
        s.rival.name+' · '+t.round+' '+s.round+' / '+cfg.rounds:t.title;
      node('div','nameplate',card,strap);
      node('h2','',card,title);
      const primary=(key,run,symbol='play')=>button(card,key,t[key],run,'hot',symbol);
      const links=()=>node('div','links',card);
      const paragraph=msg=>node('p','',card,msg);
      const exit=()=>button(card,'back',t.back,back,'','back');
      const replayLink=parent=>{if(s.tape.length)button(parent,'replay',t.replay,replay,'','replay');};
      const replayBout=()=>enter('restart',s.level);
      if(next==='pause'){
        primary('resume',resume);
        const buttons=links();
        button(buttons,'rematch',t.rematch,replayBout);
        replayLink(buttons);
        button(buttons,'guide',t.guide,()=>panel('guide'),'','guide');
        button(buttons,'settings',t.settings,()=>panel('settings'),'','settings');
        const b=button(card,'save',t.save,save,'','save');b.disabled=savePending;
        paragraph(t.controls);
      }else if(next==='guide'){
        paragraph(t.controls);
        paragraph(t.tip1+' '+t.tip2+' '+t.tip3+' '+t.tip4);
        node('div','nameplate',card,t.points);
        paragraph([t.jab+' +1',t.body+' +2',t.cross+' +3',t.counter+' +1'].join('  ·  '));
        paragraph(t.rules);
        const buttons=links();
        button(buttons,'back',t.back,back,'','back');
        if(intro)button(buttons,'start',t.start,()=>enter('start',0),'hot','play');
        else button(buttons,'resume',t.resume,resume,'hot','play');
      }else if(next==='settings'){
        void readSlot();
        exit();
        for(const key of ['sound','slow','coach','motion','contrast','large']){
          const b=button(card,key,t[key],self=>{toggle(key);self.setAttribute('aria-pressed',String(opts[key]));},'toggle');
          b.setAttribute('aria-pressed',String(opts[key]));
        }
        const buttons=links();
        button(buttons,'code',t.code,showCode,'','save');
        button(buttons,'load',t.load,()=>load(saved));
        updateLoad();
      }else if(next==='code'){
        const status=node('p','saving',card,savePending?'…':'');status.setAttribute('role','status');
        paragraph(t.manual);
        const input=describe(node('textarea','',card),t.code);
        input.dir='ltr';input.rows=4;input.maxLength=4096;input.spellcheck=false;
        input.value=intro?'':JSON.stringify(game.checkpoint());input.onfocus=()=>input.select();
        const buttons=links();
        button(buttons,'back',t.back,back,'','back');
        button(buttons,'loadCode',t.loadCode,()=>{
          let value;
          try{if(input.value.length<=4096)value=JSON.parse(input.value);}catch{/* reject without changing the bout */}
          if(!load(value))text(status,t.invalid);
        },'hot');
      }else if(next==='result'||next==='corner'){
        const final=next==='result';
        if(final&&champion)card.append(championshipBelt());
        const stats=node('div','stats',card);stats.dir='ltr';
        const row=(title,pair)=>{
          const div=node('div','',stats);
          node('bdi','',div,pair[0]);node('span','',div,title).dir=wrap.dir;node('bdi','',div,pair[1]);
        };
        row(t.result,[name,s.rival.name]);
        for(const [i,c] of s.cards.entries())row(t.round+' '+(i+1),game.judge(c));
        const sum=field=>[0,1].map(i=>s.cards.reduce((n,c)=>n+c[field][i],0));
        const thrown=sum('thrown'),hits=sum('hits');
        row(t.hits,hits.map((n,i)=>n+' / '+thrown[i]));
        row(t.down,[game.drops(1),game.drops(0)]);
        row(final?t[s.result.method]:t.points,s.score);
        if(!final){
          paragraph(t.choose);
          const buttons=links();
          for(const {id,health,power,speed,regen} of game.options()){
            const perk=power?' +'+power+'%':speed?' +'+speed+'% / +'+regen:'';
            const landing=t.health+' → '+health;
            button(buttons,id,id==='rest'?landing:t[id]+perk+' · '+landing,()=>{
              emit('choice',{object:'corner',reason:id,step:s.tick});
              clear();game.choose(id);panel('');emit('checkpoint',{object:'round',reason:id});
            });
          }
          replayLink(buttons);
        }else{
          if(!won)paragraph(hits[0]<thrown[0]*.38?t.tip1:sum('body')[1]>sum('body')[0]?t.tip3:sum('body')[0]===0?t.tip2:t.tip4);
          if(won&&!champion)primary('next',()=>enter('start',s.level+1),'next');
          else primary(champion?'new':'rematch',champion?()=>enter('restart',0):replayBout);
          const buttons=links();
          if(won)button(buttons,'rematch',t.rematch,replayBout);
          replayLink(buttons);
          if(!champion)button(buttons,'new',t.new,home);
        }
      }
      card.scrollTop=0;card.focus({preventScroll:true});
    }
    function notice(type,detail){
      if(type==='bell')sound.hit('bell');
      if(type==='read')emit('choice',{object:'rival',reason:detail.move,step:detail.step});
      if(type==='swing')sound.hit('swing',detail.move);
      if(type==='leather')sound.hit(detail.clean?'hit':'block',detail.move);
      if(type==='down'){sound.hit('roar');emit('checkpoint',{object:'knockdown',...detail});}
      if(type==='exchange'){
        const data={...detail};
        if(data.object==null)data.object='ring';
        emit('choice',data);
      }
      if(type==='end'){
        sound.hit('bell');
        const result=detail.result;
        if(result){
          if(result.outcome>0)sound.hit('roar');
          emit(result.outcome===0?'checkpoint':result.outcome>0?'win':'loss',{
            reason:result.outcome===0?'draw':result.method,object:s.level===2?'title':'bout',
            score:detail.score,against:detail.against,step:s.tick
          });
        }else emit('checkpoint',{object:'corner',score:detail.score,against:detail.against,step:s.tick});
      }
    }
    function shortcut(code){
      if(screen==='pause'){
        if(code==='KeyR'){enter('restart',s.level);return true;}
        if(code==='KeyV'){replay();return true;}
      }
      if(code==='Escape'||code==='KeyP'){
        if(livePlay())pause();
        else if(screen)back();
        else return false;
        return true;
      }
      if(code==='KeyM'){toggle('sound');return true;}
      if(code==='Enter'){
        if(screen){
          const next=card.querySelector('.hot')||card.querySelector('button');
          if(next)next.click();
        } else if(s.phase==='intro')start.click();
        else return false;
        return true;
      }
      return false;
    }
    bind(window,'keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||ctx.paused)return;
      const target=e.target;
      if(target.closest?.('input,textarea,[contenteditable]')&&e.code!=='Escape')return;
      if(target.closest?.('button')&&(e.code==='Enter'||e.code==='Space')){
        if(target.matches('.key')&&livePlay()){
          e.preventDefault();
          if(!e.repeat){sound.start();press(e.code,target.dataset.action);}
        }else if(e.repeat)e.preventDefault();
        return;
      }
      if(e.code==='Tab'&&screen&&screen!=='replay'){
        const focusable=Array.from(card.querySelectorAll('button:not([hidden]):enabled,textarea'));
        const i=focusable.indexOf(document.activeElement);
        if(e.shiftKey&&i<=0){e.preventDefault();focusable.at(-1)?.focus();}
        else if(!e.shiftKey&&i===focusable.length-1){e.preventDefault();focusable[0]?.focus();}
        return;
      }
      if(e.repeat){if(mapping[e.code])e.preventDefault();return;}
      if(mapping[e.code]&&livePlay()){
        e.preventDefault();sound.start();press(e.code,mapping[e.code]);
      }else if(shortcut(e.code))e.preventDefault();
    });
    bind(window,'keyup',e=>release(e.code));
    for(const type of ['pointerup','pointercancel'])bind(window,type,e=>release('pointer'+e.pointerId));
    bind(window,'blur',()=>{clear();if(livePlay())pause();});
    bind(document,'visibilitychange',()=>{if(document.hidden){clear();pause();}});
    bind(window,'genflickkitpause',e=>{clear();if(e.detail?.paused){sound.setMuted(true);pause();}else applyOptions();});
    bind(window,'genflickkitmotion',e=>{if(e.detail?.reducedMotion){opts.motion=true;applyOptions();}});
    const observer=new ResizeObserver(()=>{stadium.resize();needLayout=true;});
    observer.observe(wrap);
    let canPoll=typeof navigator.getGamepads==='function';
    function padInput(){
      if(!canPoll)return;
      let device;
      try{device=Array.from(navigator.getGamepads()).find(p=>p?.mapping==='standard');}
      catch{canPoll=false;return;}
      const pressed=new Set();
      if(device){
        const buttons=['jab','cross','body','feint','slip','guard',null,null,null,'pause',null,null,null,null,'left','right'];
        buttons.forEach((action,i)=>{if(action&&device.buttons[i]?.pressed)pressed.add(action);});
        if(device.axes[0]<-.42)pressed.add('left');
        if(device.axes[0]>.42)pressed.add('right');
      }
      for(const key of gamepadPrev)if(!pressed.has(key))release('pad'+key);
      for(const key of pressed)if(!gamepadPrev.has(key)){
        if(key==='pause')shortcut('KeyP');
        else if(livePlay())press('pad'+key,key);
        else if(key==='jab')shortcut('Enter');
        else if(key==='cross')shortcut('Escape');
      }
      gamepadPrev=pressed;
    }
    function measure(){
      const h=wrap.clientHeight,w=wrap.clientWidth;
      const compact=h<=560&&w>h;
      let top,bottom;
      if(screen==='replay'){top=48;bottom=strip.offsetHeight+20;}
      else if(s.phase==='intro'&&!screen){
        top=brand.offsetHeight+brand.offsetTop+(compact?2:h*.022);
        bottom=h-actions.offsetTop-h*.047;
      }else if(livePlay()){
        top=hud.offsetHeight+(compact?25:35);
        bottom=compact?Math.max(50,h*.15):h-controls.offsetTop+(cue.offsetTop>0?9:40);
      }else{top=h*.1;bottom=h*.22;}
      layout={top,bottom,intro:s.phase==='intro',flanks:compact&&livePlay()};
      needLayout=false;
    }
    const formatTime=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
    function feedback(last){
      if(!last)return '';
      const parts=[last.side===0?name:s.rival.name,t[last.key]+(last.amount?' +'+last.amount:'')];
      if(last.amount&&last.combo>1)parts.push(t.combo+' '+last.combo);
      return parts.join(' · ');
    }
    function hudFrame(){
      text(right.fighter,s.rival.name);
      text(time,formatTime(s.time));
      text(round,t.round+' '+s.round+'/'+cfg.rounds);
      for(const [i,item] of [left,right].entries()){
        const f=s.world.fighters[i];
        const n=s.current.points[i];
        text(item.score,n);
        describe(item.score,t.points+' '+n);
        item.hp(f.hp);item.gas(f.stamina);
      }
      const last=s.last&&s.tick-s.last.at<49?s.last:null;
      const message=feedback(last);
      const warning=s.threat?t.incoming+' · '+t[s.threat==='feint'?'jab':s.threat]:'';
      if(warning!==alarm.textContent || message!==feed.textContent)speak(warning||message);
      text(alarm,warning);text(feed,message);
      if(last)feed.dataset.side=String(last.side);
      count.hidden=s.phase!=='count';
      if(s.count&&String(s.count)!==counter.textContent){
        sound.hit('count');text(counter,s.count);
        if(s.count===1)speak(t.down);
      }
      const [p,r]=s.world.fighters;
      const tip=p.stamina<23?t.tip4:s.threat==='body'?t.slip:
        p.counter>0?t.counter:r.guard||p.move==='feint'?t.tip2:
        s.threat?t.tip3:s.elapsed<230||r.x-p.x>1.64?t.tip1:
        [t.tip3,t.tip2,t.tip4,t.tip1][(Math.floor((s.elapsed-230)/285)+s.level)%4];
      text(coach,opts.coach&&s.phase==='fight'?tip:'');
    }
    function draw(){
      if(needLayout)measure();
      let pose;
      if(screen==='replay'){
        const i=Math.min(s.tape.length-1,Math.floor(reviewAt));
        pose=s.tape[i];slider.value=String(i);
        const mark=pose.last&&pose.t-pose.last.at<49?feedback(pose.last):'';
        text(stamp,[t.replay,formatTime(pose.time),mark||pose.points.join(' – ')].join(' · '));
      }else{
        pose=game.frame();
        if(s.phase==='intro')pose.t=previewTime;
        if(livePlay())hudFrame();
      }
      stadium.draw({...pose,reduced:opts.motion,high:opts.contrast},layout);
    }
    function loop(now){
      const dt=previous?clamp(now-previous,0,90):0;previous=now;
      padInput();
      const dirty=needLayout;
      if(livePlay()){
        acc=Math.min(5,acc+dt*.06*(opts.slow?.62:1));
        while(acc>=1&&livePlay()){
          game.tick(readInput());acc--;
          if(s.phase==='corner'||s.phase==='result'){clear();panel(s.phase);}
        }
        draw();
      }else if(screen==='replay'){
        if(playing){
          reviewAt+=dt*.015;
          if(reviewAt>=s.tape.length-1){reviewAt=s.tape.length-1;setPlayback(false);}
        }
        draw();
      }else if(!screen){
        previewTime+=dt*.032;draw();
      }else if(dirty)draw();
      if(!disposed)frameId=requestAnimationFrame(loop);
    }
    applyOptions();panel('');stadium.resize();draw();
    emit('ready',{object:'ring',seed:ctx.seed});
    frameId=requestAnimationFrame(loop);
    return ()=>{
      disposed=true;cancelAnimationFrame(frameId);observer.disconnect();listeners.abort();sound.dispose();wrap.remove();
    };
  };
})();
