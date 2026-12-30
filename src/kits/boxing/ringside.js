(function () {
  'use strict';
  // Event sounds only. No soundtrack or samples. A short band of noise excites
  // a glove thud, a leather slap, the crowd and the air under a missed punch.
  function soundDesk() {
    let audio,master,noise,muted=false;
    const silence=()=>{if(master)master.gain.value=muted?0:.54;};
    function start(prepare=false) {
      if(muted)return;
      try{
        if(!audio){
          const Context=window.AudioContext||window.webkitAudioContext;
          if(!Context)return;
          audio=new Context({sampleRate:48000,latencyHint:"interactive"});
          master=audio.createGain();master.connect(audio.destination);silence();
          noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*1.5),audio.sampleRate);
          const values=noise.getChannelData(0);
          for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1;
        }
        if(prepare){void audio.suspend().catch(()=>{});return;}
        if(audio.state==='suspended')void audio.resume().catch(()=>{});
      }catch{audio=null;}
    }
    function hit(name,kind) {
      if(muted||!audio||audio.state==='closed')return;
      // A denied audio resume must never accumulate a backlog of old cues.
      if(audio.state!=='running'&&!navigator.userActivation?.isActive)return;
      const t=audio.currentTime;
      function pulse(hz,to,seconds,gain,at=0,attack=.003,filtered=false){
        const begin=t+at;
        const env=audio.createGain();
        env.gain.setValueAtTime(.0001,begin);env.gain.exponentialRampToValueAtTime(gain,begin+attack);
        env.gain.exponentialRampToValueAtTime(.0001,begin+seconds);
        env.connect(master);
        const source=filtered?audio.createBufferSource():audio.createOscillator();
        if(filtered){
          source.buffer=noise;
          const filter=audio.createBiquadFilter();filter.type='bandpass';filter.Q.value=.76;
          filter.frequency.setValueAtTime(hz,begin);filter.frequency.exponentialRampToValueAtTime(to,begin+seconds);
          source.connect(filter);filter.connect(env);
        }else{
          source.frequency.setValueAtTime(hz,begin);source.frequency.exponentialRampToValueAtTime(to,begin+seconds);
          source.connect(env);
        }
        source.start(begin);source.stop(begin+seconds);
      }
      if(name==='bell'){
        for(const f of [781,1142,1771,2941,3683])pulse(f,f*.996,.88,85/f);
        pulse(3700,960,.08,.23,0,.001,true);
      }else if(name==='swing')pulse(530,2360,.2,kind==='feint'?.07:.14,.014,.049,true);
      else if(name==='block')pulse(980,270,.145,.63,0,.002,true);
      else if(name==='hit'){
        pulse(kind==='cross'?164:213,45,.19,.73);
        pulse(kind==='body'?723:2650,263,.19,.73,0,.001,true);
        if(kind==='cross')pulse(610,1030,.72,.08,.03,.17,true);
      }else if(name==='roar'){
        pulse(680,1020,1.42,.28,0,.23,true);
        pulse(1620,2230,1.24,.11,.12,.3,true);
      }else if(name==='count')pulse(176,60,.1,.53);
      else pulse(2350,740,.08,.21,0,.002,true);
    }
    // Keep platform mixer setup off the first punch. No audio plays before activation.
    start(true);
    return {start,hit,setMuted(v){muted=v;silence();},dispose(){if(audio)void audio.close().catch(()=>{});}};
  }

  const css=`
.p9,.p9 *{box-sizing:border-box}
.p9{--sun:#ffcf5b;--teal:#65ffe8;--red:#ff8065;--ink:#0d1022;--white:#fff7e8;--fog:#c6cfdf;--scale:1;--foot:82px;
  font:calc(1rem * var(--scale))/1.32 system-ui,sans-serif;position:absolute;inset:0;isolation:isolate;overflow:hidden;
  color:var(--white);background:var(--ink);-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.p9 [hidden]{display:none!important}
.p9 button,.p9 input,.p9 textarea{font:inherit;color:inherit}
.p9 button{display:inline-flex;justify-content:center;align-items:center;gap:.5em;min-width:0;min-height:44px;border:1px solid #8991a7;
  border-radius:6px;padding:.55em 1em;background:#171c30;line-height:1.2;font-weight:740;cursor:pointer;text-align:center;touch-action:manipulation;overflow-wrap:anywhere}
.p9 button:disabled{opacity:.5;cursor:wait}
.p9 button:focus-visible,.p9 input:focus-visible,.p9 textarea:focus-visible,.p9 [tabindex="0"]:focus-visible{outline:3px solid white;outline-offset:2px;box-shadow:0 0 0 6px #13061b}
@media(hover:hover){.p9 button:enabled:hover{filter:brightness(1.18);border-color:#fff}}
.p9 button:active,.p9 button.pressed{transform:translateY(2px);box-shadow:none;background:var(--white);color:#0d1022}
.p9 button.hot{background:var(--sun);color:#120f22;border-color:#ffe9ab;box-shadow:0 4px #a25327;font-weight:900}
.p9 button.hot:active{box-shadow:none}
.p9 .stage{display:block;width:100%;height:100%;position:absolute;inset:0;touch-action:none}
.p9 .poster,.p9 .fight,.p9 .tape{outline:none;position:absolute;inset:0;pointer-events:none}
.p9 .poster button,.p9 .fight button,.p9 .tape button,.p9 .tape input{pointer-events:auto}
.p9 .brand{text-align:center;position:absolute;top:max(1.6vh,env(safe-area-inset-top));left:0;right:0;text-shadow:0 2px 7px #151126}
.p9 .nameplate{font-weight:950;font-size:clamp(.72em,1.8vmin,1.1em);letter-spacing:.18em;text-transform:uppercase;color:var(--sun);line-height:1.6}
.p9[dir=rtl] .nameplate{letter-spacing:normal}
.p9 .brand h1{margin:0;display:flex;gap:.08em;align-items:center;justify-content:center;color:var(--white);transform:skewX(-10deg) scaleX(.89);
  font:1000 clamp(45px,min(17vw,13vh),184px)/.94 "Arial Black",Impact,"Helvetica Neue",Arial,sans-serif;letter-spacing:-.083em;
  -webkit-text-stroke:.022em;text-shadow:0 .035em #b24d3d,0 .066em #431f37,.03em .096em #120d24}
.p9 .brand h1 b{color:var(--sun);font-weight:inherit;margin-inline-start:.04em}
.p9 .brand h1:before,.p9 .brand h1:after{content:"";background:repeating-linear-gradient(0deg,currentColor 0 23%,transparent 23% 38%);color:var(--sun);
  clip-path:polygon(0 0,100% 0,100% 100%,34% 100%);width:.96em;height:.29em;margin:.12em;opacity:.96}
.p9 .brand h1:after{transform:scaleX(-1)}
.p9 .actions{position:absolute;bottom:max(var(--foot),env(safe-area-inset-bottom));left:0;right:0;display:grid;justify-items:center;gap:clamp(7px,1.5vh,18px);
  padding-inline:max(10px,env(safe-area-inset-left),env(safe-area-inset-right));padding-top:6vh;
  background:linear-gradient(transparent,#090e21d9 44%,#090e21 99%);box-shadow:0 90px #090e21}
.p9 .actions .hot{font-size:clamp(1em,2.6vmin,1.38em);min-width:min(15em,100%);padding:.69em 1.55em;letter-spacing:.012em;border-radius:5px;transform:skew(-4deg)}
.p9 .under{display:flex;flex-wrap:wrap;justify-content:center;gap:.48em}
.p9 .under button{background:#0c1327ca;border-color:#758099;font-size:.85em;padding:.45em .77em}
.p9 .versus{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:1em;width:min(95vw,640px);
  font-size:clamp(.98em,2.4vmin,1.35em);line-height:1.25;text-shadow:0 2px 3px #11152c;font-weight:950;color:var(--teal)}
.p9 .versus bdi:first-child{text-align:right}
.p9 .versus bdi:last-child{color:var(--red)}
.p9 .versus bdi,.p9 .who{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;min-width:0}
.p9 .versus span{color:var(--white);font-size:.7em;font-style:italic;letter-spacing:.06em}
.p9 .icon{height:44px;width:44px;flex:none;padding:.5em}
.p9 svg{width:1.32em;height:1.32em;flex:none;pointer-events:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.p9 .hud{position:absolute;top:0;left:0;right:0;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
  align-items:start;gap:clamp(5px,1.4vw,30px);padding:max(10px,env(safe-area-inset-top)) max(12px,4vw,env(safe-area-inset-right),env(safe-area-inset-left)) 18px;
  background:linear-gradient(#080b1afc,#10132ce6 62%,transparent)}
.p9 .side{display:grid;min-width:0;grid-template-columns:minmax(0,1fr);gap:4px;--team:var(--teal)}
.p9 .clock+.side{--team:var(--red);direction:rtl}
.p9 .idrow{display:flex;min-width:0;gap:.4em;font-size:clamp(.84em,2.3vmin,1.35em);align-items:baseline;font-weight:900;line-height:1.17}
.p9 .mark{color:var(--team);margin-inline-start:auto;font-variant-numeric:tabular-nums}
.p9 .meter{height:clamp(10px,1.7vh,17px);background:#171b32;border:1px solid #7f849a;overflow:hidden;transform:skew(-9deg)}
.p9 .meter i{display:block;height:100%;background:linear-gradient(to bottom,#ffffff4d 0 24%,transparent 25%),var(--team)}
.p9 .meter.gas{height:clamp(6px,1.1vh,10px)}
.p9 .meter.gas i{background:var(--sun)}
.p9 .track{display:inline-flex;gap:3px;font-size:.75em;letter-spacing:0;color:var(--sun);direction:ltr}
.p9 .track i{display:block;width:10px;height:10px;border:1px solid currentColor;transform:skew(-10deg)}
.p9 .track .won{background:currentColor}
.p9 .track .active{background:linear-gradient(45deg,currentColor 50%,transparent 50%)}
.p9 .item{display:flex;align-items:center;gap:.42em}
.p9 .item .meter{flex:1}
.p9 .item svg{width:.83em;height:.78em;fill:var(--team);stroke:none;flex:none}
.p9 .item.gas svg{fill:var(--sun)}
.p9 .item.gas{height:clamp(8px,1.1vh,10px)}
.p9 .clock{display:grid;grid-template-columns:auto 44px;align-items:center;gap:.52em;text-align:center}
.p9 .round{display:block;color:var(--sun);font-size:.78em;font-weight:850}
.p9 .time{display:block;font:900 clamp(1.5em,4.2vmin,2.45em)/1.07 ui-monospace,monospace;color:var(--white);letter-spacing:-.06em}
.p9 .info{position:absolute;left:0;right:0;top:100%;transform:translateY(-8px);display:flex;align-items:center;gap:6px;justify-content:center}
.p9 .feed,.p9 .alarm,.p9 .coach{display:inline-block;border-radius:4px;line-height:1.26;padding:.35em .69em;font-size:clamp(.78em,1.75vmin,1.04em);font-weight:800;
  background:#0d1022e8;text-align:center;color:var(--white);box-shadow:0 1px 1px #0004}
.p9 .feed,.p9 .alarm{min-width:0;overflow-wrap:anywhere}
.p9 .feed:empty,.p9 .alarm:empty,.p9 .coach:empty{display:none}
.p9 .alarm{background:#a21e30;color:#fff}
.p9 .feed[data-side="0"]{color:var(--teal)}
.p9 .feed[data-side="1"]{color:var(--red)}
.p9 .deck{position:absolute;left:0;right:0;bottom:max(var(--foot),env(safe-area-inset-bottom));display:flex;justify-content:space-between;align-items:end;
  padding-inline:max(10px,2.2vw,env(safe-area-inset-left),env(safe-area-inset-right));gap:2vw}
.p9 .pad{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:min(48%,265px)}
.p9 .deck .cue{position:absolute;left:11px;right:11px;top:calc(100% + 13px);text-align:center}
.p9 .coach{background:#0c1127ed;color:var(--sun);max-width:40em}
.p9 button.key{touch-action:none;min-height:clamp(49px,7.25vh,76px);border-color:#8798aa;vertical-align:middle;white-space:normal;
  padding:.43em .32em;background:linear-gradient(#252d44,#11172d);font-size:clamp(.8em,1.6vmin,1em);box-shadow:0 3px #080919;gap:.45em;
  -webkit-touch-callout:none}
.p9 button.key[data-action="jab"]{background:linear-gradient(#62ffed,#26cabe);color:#060f20;border-color:#a0fff7;box-shadow:0 3px #117473}
.p9 button.key[data-action="cross"]{background:linear-gradient(#ffe798,#ffc84d);color:#100e23;border-color:#ffeeba;box-shadow:0 3px #985036}
.p9 button.key.pressed,.p9 button.key:active{color:#101021;box-shadow:inset 0 0 0 3px #55b4ff;background:#fff}
.p9 kbd{display:inline-grid;place-items:center;min-width:1.48em;line-height:1.5;padding:0 .19em;
  color:inherit;border:1px solid currentColor;border-radius:3px;font:inherit;font-weight:650;opacity:.82;direction:ltr}
.p9 .key .arrow{font-size:1.84em;line-height:.84}
.p9 .count{position:absolute;inset:29% 0 auto;text-align:center;font-size:1.2em;font-weight:900;text-shadow:0 2px 3px #101023}
.p9 .count b{display:block;font:italic 1000 clamp(52px,16vmin,130px)/1 Arial;color:var(--sun);-webkit-text-stroke:2px #0d0b1d}
.p9 .veil{position:absolute;inset:0;background:#080917a6;display:flex;align-items:center;justify-content:center;overscroll-behavior:contain;
  padding:max(12px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right),env(safe-area-inset-left)) max(var(--foot),env(safe-area-inset-bottom))}
.p9 .card{outline:none;background:linear-gradient(149deg,#232d46,#10162d 55%);max-height:100%;width:min(33em,100%);border:1px solid #78829c;
  border-top:4px solid var(--sun);border-radius:10px;box-shadow:0 16px 80px #050512aa;padding:clamp(14px,3vmin,29px);overflow:auto;
  -webkit-user-select:text;user-select:text;min-width:0;display:flex;flex-direction:column;gap:.75em;overscroll-behavior:contain}
.p9 .card>*{flex-shrink:0}
.p9 h2,.p9 p{margin:0;overflow-wrap:anywhere}
.p9 h2{font-size:clamp(1.5em,4.8vmin,2.1em);line-height:1.12;font-weight:950}
.p9 .card p{font-size:.94em;color:#e4e9fc;line-height:1.47}
.p9 .card .nameplate{font-size:.79em}
.p9 .card .links{display:grid;gap:9px;grid-template-columns:repeat(2,minmax(0,1fr))}
.p9 .card button{font-size:.94em}
.p9 .links button:only-child,.p9 .links button:last-child:nth-child(odd){grid-column:1/-1}
.p9 .card .toggle{justify-content:space-between;padding:.52em .95em;text-align:start}
.p9 .toggle:after{content:'−';border:1px solid #a7b4dc;font-weight:900;border-radius:22px;min-width:2em;text-align:center;line-height:1.43}
.p9 .toggle[aria-pressed="true"]:after{content:'✓';background:var(--teal);border-color:var(--teal);color:#0d1022}
.p9 .card textarea{background:#0b0c1c;color:#efece6;border:1px solid #9ca1c9;border-radius:4px;resize:vertical;font:1rem/1.4 monospace;padding:.55em;width:100%;user-select:text}
.p9 .belt{width:min(100%,370px);height:auto;align-self:center}
.p9 .stats{font-size:.9em;background:#090d1eaa;border:1px solid #505b77;border-radius:6px;padding:.5em 1em}
.p9 .stats>div{display:grid;align-items:center;grid-template-columns:minmax(0,1fr) minmax(33%,auto) minmax(0,1fr);gap:.55em;min-height:1.75em}
.p9 .stats bdi{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p9 .stats span{color:var(--fog);text-align:center}
.p9 .stats bdi:first-child{color:var(--teal);font-weight:900}
.p9 .stats bdi:last-child{color:var(--red);text-align:right;font-weight:900}
.p9 .stats>div:last-child{font-size:1.23em;border-top:1px solid #767d91;margin-top:.24em}
.p9 .tape .strip{bottom:var(--foot);position:absolute;left:5vw;right:5vw;display:flex;align-items:center;gap:1em;
  background:var(--ink);border:1px solid #606b89;border-radius:7px;padding:.55em}
.p9 .strip input{min-width:0;flex:1;accent-color:var(--sun);height:44px}
.p9 .tape .feed{position:absolute;top:3vh;max-width:95vw;left:50%;transform:translateX(-50%);overflow-wrap:anywhere;width:max-content}
.p9.high{--white:#fff;--fog:white;--teal:#71fff7;--red:#ffb092;--sun:#ffeb55}
.p9.high .card,.p9.high .hud,.p9.high .feed,.p9.high .coach,.p9.high .nameplate{background:#03040c}
.p9.high button,.p9.high .meter{border:2px solid white}
.p9.large{--scale:1.22}
.p9 .sr{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
@media(pointer:coarse),(max-width:670px){.p9 .key kbd{display:none}.p9 .key{gap:0}}
@media(max-width:670px) and (orientation:portrait){
  .p9 .clock{display:flex;gap:2px;flex-direction:column}
  .p9 .clock .icon{position:absolute;top:calc(100% - 9px);right:12px}
  .p9 .info{right:60px;left:7px;justify-content:start;flex-wrap:wrap}
  .p9 .feed,.p9 .alarm{padding:.3em .45em}
  .p9 .hud{padding-inline:10px;gap:8px}
  .p9 .pad{gap:5px;flex:1}
  .p9 .actions{gap:10px}
  .p9 .under{gap:5px}
  .p9 .under button{padding:.42em .62em}
  .p9 .brand{top:4vh}
  .p9 .versus{gap:.5em}
  .p9 .nameplate{font-size:.81em}
  .p9 .clock .time{font-size:1.36em}.p9 .track{position:absolute;top:calc(100% - 5px);left:10px}.p9 .track i{width:8px;height:7px}.p9 .info{left:45px}
  .p9 .card .links{grid-template-columns:1fr}
}
@media(min-width:850px) and (min-height:600px){
  .p9 .pad{display:flex;width:46%}
  .p9 .key{flex:1}
}
@media(max-height:560px) and (orientation:landscape){
  .p9 .hud{padding:5px max(8px,env(safe-area-inset-left),env(safe-area-inset-right)) 5px;gap:10px}
  .p9 .clock{gap:7px}
  .p9 .clock .round,.p9 .nameplate{font-size:.67em}
  .p9 .clock .time{font-size:1.24em}
  .p9 .deck{padding-inline:max(7px,env(safe-area-inset-left),env(safe-area-inset-right))}
  .p9 .deck .pad{width:min(24vw,205px);gap:4px}
  .p9 .deck button.key{padding:.35em .18em;font-size:.75em;min-height:46px}
  .p9 .deck .coach{font-size:.73em}
  .p9 .info{transform:none;font-size:.94em}
  .p9 .brand{top:1.3vh}
  .p9 .actions{gap:5px;padding-top:4vh}
  .p9 .actions .hot{min-height:44px;padding:.38em 1.05em}
  .p9 .under{position:absolute;bottom:0;right:max(10px,env(safe-area-inset-right));max-width:26vw;display:grid;grid-template-columns:auto auto}
  .p9[dir=rtl] .under{right:auto;left:max(10px,env(safe-area-inset-left))}
  .p9 .under button:first-child{grid-column:1/-1}
  .p9 .under button{padding:.35em .58em;font-size:.77em}
  .p9 .versus{max-width:49vw}
  .p9 .poster .brand h1{font-size:11vh}
  .p9 .card{gap:.55em}
}
/* Keep the lower edge for advice and decoration. A browser or embedding
   frame can take pointer events here before they reach the game controls. */
.p9 .poster:after{content:"";position:absolute;left:calc(50% - 40px);bottom:calc(var(--foot) / 2 - 4px);width:80px;height:8px;transform:skewX(-22deg);
  background:linear-gradient(90deg,#53fae2 0 29%,transparent 29% 35%,#ffcd63 35% 65%,transparent 65% 71%,#ff8065 71% 100%);opacity:.82}
@media(pointer:coarse),(max-width:580px),(max-height:520px){.p9{--foot:66px}}
@media(max-height:370px){
  .p9 .clock .round{font-size:.62em}
  .p9 .meter{height:7px}
  .p9 .meter.gas{height:6px}
}
`;
  globalThis.GenflickKit.pierNineRingside={css,soundDesk};
})();
