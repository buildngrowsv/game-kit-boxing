(function () {
  'use strict';
  // Pier 9 • Inked cut-paper figures, drawn at 168 points per metre. Every pose
  // is resolved from a live combat frame. The same painter runs the replay.
  const ink = '#110f21', paper = '#fff4dc', gold = '#ffcf5b';
  const blue = ['#165677', '#00bbb9', '#61fff2'];
  const red = ['#942643', '#fa4b38', '#ffac56'];
  const uniforms = [
    { skin:['#582738','#a94e3e','#dd7a50','#ffbe77'], kit:blue, hair:'#171425', trim:paper, build:1 },
    { skin:['#71323b','#c26349','#f39865','#ffd494'], kit:red, hair:'#2b1923', trim:gold, build:1.09 },
    { skin:['#361d32','#693239','#a95140','#eb915e'], kit:['#69376b','#c64c96','#ffa8c2'], hair:'#1e1126', trim:paper, build:.95 },
    { skin:['#612d42','#9b4638','#cb6246','#ffb972'], kit:['#9c4630','#ffa52c','#ffe18a'], hair:'#171224', trim:'#feebbb', build:1.15 }
  ];
  const cache = new Map();
  const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a,x));
  const blend = (a,b,t) => a+(b-a)*t;
  const ease = x => (x=clamp(x), x*x*(3-2*x));
  const radians = Math.PI/180;

  function tools(c) {
    // Cache literal ink plates only. Animated coordinates are transient.
    function stamp(fill,d,edge=0,stroke=ink) {
      let piece=cache.get(d);
      if(!piece){ piece=new Path2D(d); cache.set(d,piece); }
      if(fill){c.fillStyle=fill; c.fill(piece);}
      if(edge){c.lineWidth=edge; c.strokeStyle=stroke; c.stroke(piece);}
    }
    function shape(fill,w,...p) {
      c.beginPath();
      c.moveTo(p[0],p[1]);
      for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
      c.closePath();
      c.fillStyle=fill; c.fill();
      if(w){c.lineWidth=w;c.strokeStyle=ink;c.stroke();}
    }
    function line(color,w,...p) {
      c.beginPath(); c.moveTo(p[0],p[1]);
      for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
      c.lineWidth=w; c.strokeStyle=color; c.stroke();
    }
    function oval(color,x,y,r,b=r,rot=0) {
      c.beginPath(); c.ellipse(x,y,r,b,rot,0,Math.PI*2);
      c.fillStyle=color;c.fill();
    }
    function fill(color,x,y,w,h){ c.fillStyle=color;c.fillRect(x,y,w,h); }
    function shade(y,h,...colors){
      const gr=c.createLinearGradient(0,y,0,y+h);
      colors.forEach((col,i)=>gr.addColorStop(i/(colors.length-1),col));return gr;
    }
    function bloom(x,y,r,hex){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,hex);g.addColorStop(1,hex.slice(0,7)+'00');
      fill(g,x-r,y-r,2*r,2*r);
    }
    return {stamp,shape,line,oval,fill,shade,bloom};
  }

  function drawFighter(c, pen, f, who, t, reduced) {
    const {stamp,shape,line,oval} = pen;
    const {skin:s,kit:k,hair,trim,build} = uniforms[who];
    const near = who===0;
    const idle = reduced ? 0 : Math.sin(t*.147 + who*3.4);
    const breath = idle*(f.stamina<25 ? 4.4:2.1);
    const guard = f.cover;
    const slip = Math.sin(Math.PI * f.slip);
    const hurt = f.hurt;
    const down = ease(f.knee);
    const wind = f.wind;
    const punch = f.extend;
    const body = f.move==='body';
    const cross = f.move==='cross';
    const feint = f.move==='feint';
    const lean = f.vx * (near ? 1 : -1);
    const hip = [-6-23*down+lean*1.6, -144+2*idle+51*down+17*slip+(body?14:3)*punch+3*guard+5*wind];
    const twist = (cross ? 22 : body ? 14 : 7)*punch;
    const tilt = 6 + 3*idle + guard*9 - 29*slip + (body ? 24 : feint ? 6 : 11)*punch - 12*wind - hurt*31 + 26*down + lean*2;
    const chest = [hip[0]+Math.sin(tilt*radians)*88 + twist, hip[1]-90*Math.cos(tilt*radians)+breath+6*guard];
    const head = [chest[0]+14 + (body ? 8 : 2)*punch - 5*guard - 20*hurt, chest[1]-37+3*idle+6*guard+12*down+9*slip];
    // A planted support foot opposes the rotating shoulder. Moving feet lift on alternating half cycles.
    function leg(front) {
      const dir = front?1:-1;
      const phase=f.stride+(front?0:Math.PI);
      const step = f.walk;
      const lift = step*Math.max(0,Math.sin(phase))*(1-down);
      const ankleX = dir*(front?57:66) + step*Math.cos(phase)*16 + (front?14:5)*punch - (front?8:23)*down;
      const ankleY = (front?-14:-20) - 11*lift - (front?0:9*punch) - (front?0:13*down);
      const kneeX = blend((ankleX+hip[0])*.56+(front?32:11)+slip*8+7*lift,front?49:-24,down);
      const kneeY = blend(-80+hip[1]*.08 + (front?5:-4) + slip*8 - 4*lift, front?-84:-20,down);
      const thighX = hip[0]+dir*11;
      const thighY = hip[1]+7;
      const midX = blend(kneeX,ankleX,.39), midY=blend(kneeY,ankleY,.39);
      shape(s[0],4, thighX-22,thighY,thighX+19,thighY-6,kneeX+15,kneeY-5,kneeX+13,kneeY+6,ankleX+11,ankleY,ankleX-10,ankleY,midX-15,midY,kneeX-13,kneeY+1);
      shape(s[front?2:1],0,thighX-6,thighY,thighX+14,thighY-3,kneeX+13,kneeY-6,kneeX+7,kneeY+3,midX+9,midY,ankleX,ankleY-5,midX-4,midY+4,kneeX+2,kneeY+3);
      line(front?s[3]:s[2],2.8,kneeX+12,kneeY-9,kneeX+10,kneeY-2,midX+10,midY);
      c.save(); c.translate(ankleX,ankleY);
      c.rotate((front?-6*lift:21+13*punch+15*lift+43*down)*radians);
      stamp(paper,'M-11 -10 L-14 -32 L14 -32 L10 -7 Z',3);
      stamp(k[1],'M-13 -27 L13 -27 L13 -23 L-12 -23 Z M-12 -20 L12 -20 L12 -18 L-12 -18 Z');
      stamp('#24233b','M-12 -17 L11 -16 L15 -5 Q18 0 32 2 Q39 4 38 12 L-14 13 L-15 -6 Z',4);
      stamp(k[1],'M-12 -13 L-5 -13 L6 3 L20 4 L12 7 L-12 4 Z');
      stamp(trim,'M-13 8 L37 7 L38 12 L-14 13 Z M2 -13 L12 -12 L13 -9 L4 -10 Z M6 -7 L15 -5 L15 -3 L7 -4 Z');
      line(ink,2,-12,13,37,13);
      c.restore();
    }
    function shorts() {
      c.save(); c.translate(...hip); c.rotate((tilt*.14)*radians); c.scale(build,1);
      stamp(ink,'M-27 -19 L23 -19 L39 1 L60 35 L22 53 L9 34 L6 54 L-47 47 L-39 12 Z',4.5);
      stamp(k[0],'M-28 -16 L24 -16 L52 31 L26 40 L11 22 L23 21 L8 7 L-2 47 L-41 41 L-36 13 Z');
      stamp(k[1],'M-28 -12 L-10 -9 L-25 41 L-42 41 L-34 7 Z M8 -9 L23 -12 L49 30 L34 21 L31 25 L16 9 L25 11 Z');
      stamp(k[2],'M-26 -13 L-19 -10 L-35 38 L-40 42 Z M22 -9 L47 27 L29 8 Z');
      stamp(trim,'M-45 39 L5 46 L5 51 L-46 46 Z M19 45 L56 28 L59 35 L22 51 Z M-29 -23 L23 -23 L27 -9 L-33 -7 Z',2);
      stamp(ink,'M-30 -17 L24 -18 L25 -15 L-30 -13 Z M-17 -24 L5 -24 L5 -8 L-17 -7 Z');
      stamp(k[2],'M-12 -19 L0 -20 L-1 -16 L-14 -15 Z M-12 -14 L-5 -14 L-7 -11 L-14 -11 Z');
      c.restore();
    }
    function torso(){
      c.save(); c.translate(...chest); c.rotate(tilt*radians);
      c.scale(build*(1-.12*punch), 1+.06*hurt);
      stamp(s[1],'M-26 3 L-10 -16 L-10 -35 L15 -35 L18 -13 Q43 -4 38 18 L23 58 L24 82 L-25 81 L-33 44 L-39 25 Z',4.8);
      stamp(s[0],'M-11 -33 L17 -29 L13 -12 L29 -3 L11 5 L-6 -6 L-9 -18 Z M-27 -1 L-8 0 L7 20 L4 29 L21 34 L7 38 L-2 52 L-10 70 L-24 75 L-36 20 Z');
      stamp(s[2],'M12 -5 Q33 -3 36 12 L31 26 L11 26 L4 18 L-3 4 Z M8 37 L24 32 L20 42 L7 45 Z M6 48 L19 45 L20 52 L4 56 Z M7 59 L21 56 L20 72 L4 73 Z');
      stamp(s[3],'M12 -4 L28 1 L35 9 L21 7 Z M19 36 L26 32 L21 42 Z M-9 -24 L-4 -23 L-6 -4 L-12 -9 Z');
      stamp(s[0],'M14 26 L31 25 L29 29 L12 31 L7 24 Z M-9 29 L6 37 L1 40 Z M-14 40 L2 46 L-2 49 Z M-14 51 L-1 53 L-6 57 Z');
      c.restore();
    }
    function face() {
      c.save(); c.translate(...head);
      c.rotate((8+guard*11+tilt*.28 - 30*hurt + 16*down)*radians);
      stamp(s[1],'M-25 -11 Q-22 -34 6 -29 L22 -20 L24 -4 L21 0 L28 10 L22 12 L21 21 L15 28 L-3 23 L-18 10 Z',4);
      stamp(s[0],'M-22 -18 L0 -23 L-4 -6 L1 5 L-2 12 L17 24 L9 25 L-14 17 L-18 7 L-23 2 Z');
      stamp(s[2],'M0 -18 L19 -20 L23 -5 L16 -5 L7 -9 L1 -6 Z M4 4 L18 1 L25 9 L14 8 L8 15 L-1 8 Z M12 19 L19 18 L15 24 L9 22 Z');
      stamp(s[3],'M10 -17 L19 -19 L21 -12 L20 -9 Z M8 4 L15 3 L9 7 Z M19 3 L26 9 L22 9 Z');
      if(who===0){
        stamp(hair,'M-23 8 L-31 -1 L-28 -12 L-34 -15 L-27 -20 L-31 -26 L-18 -27 L-19 -35 L-11 -33 L-4 -41 L4 -36 L18 -39 L17 -32 L27 -33 L24 -24 L30 -25 L23 -17 L5 -16 L-8 -9 L-8 3 L-12 5 L-18 -1 Z',3);
        stamp('#49405a','M-28 -17 L-15 -23 L-19 -24 L-3 -32 L-6 -25 L9 -32 L3 -24 L-11 -20 L-18 -15 Z');
        stamp(k[1],'M-29 -13 L-2 -17 L22 -18 L22 -12 L-8 -10 L-28 -6 Z M-23 -9 L-50 -20 L-42 -11 L-24 -6 L-48 -3 L-36 2 L-21 -6 Z',1.8);
        line(k[2],2,-25,-12,19,-17);
      } else if(who===1){
        stamp(hair,'M-25 7 Q-35 -34 -6 -34 L12 -32 L27 -37 Q29 -23 15 -20 L-1 -20 L-10 -4 L-13 4 Z',3);
        stamp('#6f3540','M-23 -12 Q-14 -32 6 -29 L15 -28 L-8 -25 Z M-26 -7 L-14 -13 L-18 -9 Z');
        stamp(hair,'M-10 1 L-3 11 L11 15 L20 14 L22 24 L14 31 L-5 22 L-13 6 Z');
      } else if(who===2){
        stamp(hair,'M-30 -2 Q-39 -15 -27 -26 Q-23 -41 -9 -39 Q2 -48 15 -38 Q32 -38 27 -19 L24 -13 L9 -20 L-3 -14 L-11 5 L-20 1 Z',4);
        for(let n=0;n<5;n++)line('#733d56',2,-26+n*9,-17,-19+n*9,-30);
        line(k[1],5,-29,-8,-18,-15,22,-19);
      } else {
        stamp(hair,'M-24 3 Q-33 -28 -11 -32 L13 -29 L21 -18 L6 -22 L-9 -18 L-13 3 Z M-12 1 L-1 12 L16 16 L21 13 L23 26 L11 34 L-8 24 Z',3);
        line('#efcb88',2.5,-23,-13,-15,-20); line('#efcb88',2,-24,-8,-15,-15);
      }
      stamp(s[1],'M-12 2 Q-22 -7 -21 4 Q-19 13 -12 11',2); line(s[2],2,-18,2,-15,7);
      stamp(ink,'M0 -8 L19 -4 L22 -1 L12 4 L7 2 Z');
      if(hurt<.45&&down<.8){
        stamp(paper,'M6 -3 L19 -1 L11 1 Z'); oval(ink,15,0,2.2);
      } else line(ink,2.5,6,2,19,0);
      line(ink,2.1,13,10,18,11); line(ink,2.2,11,17,15,15,22,16);
      if(hurt>.5)line(paper,2.5,13,16,20,17);
      c.restore();
    }

    function glove(x,y,a,lit){
      c.save(); c.translate(x,y); c.rotate(a);
      stamp(k[0],'M-17 -11 L-12 -20 L1 -25 Q20 -26 24 -13 Q31 0 22 10 L11 18 L-9 17 L-19 9 Z',4);
      stamp(k[1],'M-12 -14 L0 -23 Q19 -23 22 -12 L23 -2 L16 4 L-1 5 L-5 10 L-13 3 Z');
      stamp(k[2],'M-11 -14 L0 -23 L14 -21 L20 -16 L3 -17 L-4 -11 Z M21 -12 L24 -6 L20 -2 Z');
      stamp('#fff9e6','M0 -21 L11 -21 L14 -18 L-1 -18 Z');
      stamp(k[0],'M-6 6 Q7 -1 13 5 Q23 13 7 19 L-8 17 Z',2.4);
      stamp(k[1],'M-5 7 Q12 1 14 8 L9 10 L-6 12 Z');
      stamp(trim,'M-34 -12 L-15 -15 L-11 16 L-31 14 Z',3);
      stamp(ink,'M-29 -12 L-20 -13 L-17 15 L-26 15 Z');
      line(k[1],2,-25,-8,-23,8);
      if(!lit)stamp('#25163544','M-17 -11 L-1 -24 Q24 -29 26 -2 L19 14 L6 20 L-32 14 L-34 -12 Z');
      c.restore();
    }
    function arm(front) {
      const active = cross?!front:front;
      const amount = active ? punch : 0;
      const shoulder = [chest[0]+(front ? -22 : 23)*build + (front ? 39 : 18)*amount, chest[1]+5-amount*4+guard*3];
      const lead = front ? 61:20;
      const handAtRest = [head[0]+lead + idle*2+guard*(front?-26:4),head[1]+(front?29:12)-guard*(front?26:12)+down*(front?80:55)+wind*(front?11:4)];
      const target = Math.min(feint?116:body?173:199, Math.max(body?101:117, f.gap*168-(body?25:32)));
      const fist = [blend(handAtRest[0],target,amount),blend(handAtRest[1],body?-184:-265+6*idle,amount)];
      if(down){fist[0]=blend(fist[0],front?62:29,down);fist[1]=blend(fist[1],front?-110:-142,down);}
      if(active)fist[0]-=wind*20;
      // Two-link elbow below the shoulder–knuckle axis. Keep the elbow bent even on a short inside punch.
      const dx=fist[0]-shoulder[0],dy=fist[1]-shoulder[1];
      const d=Math.hypot(dx,dy)||1;
      const sag=Math.sqrt(Math.max(8,69*69-d*d*.25));
      const elbow = [shoulder[0]+dx*.49+clamp(-dy/d,-.6,.65)*sag-8*(1-amount),shoulder[1]+dy*.49+Math.max(.69,dx/d)*sag];
      function segment(p,q,w1,w2,fore) {
        const x=q[0]-p[0],y=q[1]-p[1],l=Math.max(1,Math.hypot(x,y));
        c.save();c.translate(...p);c.rotate(Math.atan2(y,x));
        c.scale(1,build);
        const light = front||active&&punch>.3;
        shape(s[0],3.6,-5,-w1*.72,6,-w1,l*.61,-w1*.82,l,-w2,l+6,0,l,w2,l*.41,w1,-5,w1*.65);
        shape(s[light?1:0],0,-4,-w1*.54,9,-w1+2,l*.65,-w1*.71,l,-w2+2,l,w2*.33,l*.7,w2*.05,l*.39,w1*.54,5,w1*.27);
        shape(s[light?2:1],0,2,-w1*.46,9,-w1+2,l*.66,-w1*.66,l,-w2+2,l*.54,-w2*.27,l*.39,-1);
        line(s[light?3:1],2,8,-w1+2,l*.48,-w1*.82);
        if(!fore){
          oval(ink,0,0,w1+1);oval(s[0],1,0,w1-1);
          oval(s[light?1:0],2,-3,w1-2,w1-6);
          shape(s[light?2:1],0,-w1*.85,-4,-w1*.34,-w1*.76,6,-w1*.86,17,-11,6,-8,-6,2);
          line(s[light?3:1],2,-w1*.73,-7,-w1*.34,-w1*.76,5,-w1*.86);
        }
        c.restore();
      }
      segment(shoulder,elbow,20,12,false);
      segment(elbow,fist,14,10,true);
      oval(s[0],...elbow,11);oval(s[1],elbow[0]+1,elbow[1]-4,8,6);
      glove(...fist, Math.atan2(fist[1]-elbow[1],fist[0]-elbow[0])*.94,front||active);
    }
    c.lineJoin='round';c.lineCap='round';
    leg(false);leg(true);
    if(!cross||punch<.2)arm(false);
    torso();shorts();face();
    if(cross&&punch>=.2)arm(false);
    arm(true);
  }

  function stadium(canvas, skyline) {
    const c=canvas.getContext('2d',{alpha:false});
    const pen=tools(c);
    const {line,fill,shape,oval,shade,bloom}=pen;
    let width=0,height=0,dpr=1,backKey='',back=null,ready=false;
    const art=new Image();
    art.onload=()=>{ready=true; backKey='';};
    if(skyline)art.src=skyline;
    const crowd=[];
    let seed=9331;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let i=0;i<140;i++){
      crowd.push({r:random(),height:random(),x:random(),hand:random(),s:random(),side:random()>.5?1:-1});
    }

    function resize(){
      width=canvas.clientWidth; height=canvas.clientHeight;
      dpr=Math.min(2,window.devicePixelRatio||1,2048/Math.max(1,width),1850/Math.max(1,height));
      canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
      backKey='';
    }
    function background(level,top,floor,high){
      const key=[level,Math.round(top),Math.round(floor),high].join('/');
      if(backKey===key)return;
      backKey=key;
      if(!back)back=document.createElement('canvas');
      back.width=canvas.width;back.height=canvas.height;
      const b=back.getContext('2d',{alpha:false});
      const {fill,line,shape,oval,shade,bloom}=tools(b);
      b.scale(dpr,dpr);
      const w=width,h=height;
      const skyHeight=Math.max(floor*.91, w/2.9);
      const skyWidth=Math.max(w,skyHeight*2.14);
      const bank=floor-skyHeight*.16;
      fill(shade(0,bank,'#271944','#815187','#ff7b64','#ffcd78'),0,0,w,h);
      if(ready){
        // Center crop the replacement so a custom plate retains its aspect.
        const s=Math.max(skyWidth/art.naturalWidth,skyHeight/art.naturalHeight);
        const dw=art.naturalWidth*s,dh=art.naturalHeight*s;
        b.save();b.beginPath();b.rect(0,0,w,bank);b.clip();
        b.drawImage(art,(w-dw)/2,bank-(skyHeight+dh)*.5,dw,dh); b.restore();
      }else{
        oval('#ffe089',w*.51,bank*.64,bank*.13);
        for(const n of crowd)fill('#281c3f77',w*n.x,bank*(.56+n.height*.31),w*.043,bank*.45);
      }
      if(level===1)fill('#45256a55',0,0,w,bank);
      if(level===2)fill('#101e549c',0,0,w,bank);
      if(high)fill('#070c2188',0,0,w,bank);
      fill(shade(0,skyHeight*.53,'#0a0e24f5','#1615357a','#12162900'),0,0,w,skyHeight*.53);
      const side=b.createLinearGradient(0,0,w,0);
      for(const p of [0,.32,.68,1])side.addColorStop(p,p===0||p===1?'#100f26c9':'#0a123000');
      fill(side,0,0,w,bank);
      const dim=Math.min(w/1.5,skyHeight);
      for(const d of [-1,1]){
        const left=d<0;
        const lampX=left?w*.1:w*.9, lampY=Math.max(top*.67,bank*.27);
        const beam=dim*.015;
        b.save();b.translate(lampX,lampY);b.scale(-d,1);
        line('#161629',beam*.8,0,0,0,bank);
        line('#161629',beam*.5,beam*2,0,beam*2,bank);
        for(let j=0;j<bank-lampY;j+=beam*5)line('#161629',beam*.31,0,j,beam*2,j+beam*2.5,0,j+beam*5);
        shape('#fff7ba1d',0,-beam*4,0,beam*4,0,w*.58,bank,w*.14,bank);
        b.rotate(-.17);
        fill('#121023',-beam*6,-beam*3.6,beam*12,beam*7.2);
        for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
          const x=i*beam*2.29, y=j*beam*2.22;
          oval('#fffce2',x,y,beam*.87);bloom(x,y,beam*2.9,'#ffdfa3ca');
        }
        bloom(0,0,beam*16,left?'#69fff688':'#ff684a99');
        b.restore();
      }
      // Lower stands and silhouetted spectators are part of the cached plate.
      fill(shade(bank-dim*.37,dim*.37,'#201a3600','#34213c99','#0d1126'),0,bank-dim*.37,w,dim*.4);
      for(let n=0;n<4;n++){
        for(let j=0;j<75;j++){
          const a=crowd[(j+n*27)%crowd.length];
          const x=w*(j+a.x)/74,y=bank-(3-n)*dim*.037-dim*(a.height*.039+.032);
          const r=(.009+n*.002)*dim;
          const col=['#3c213daa','#251d37','#19182d','#101324'][n];
          oval(col,x,y,r,r*1.18);
          shape(col,0,x-r*2.1,y+r*2,x,y+r*.66,x+r*2,y+r*1.9,x+r*2,bank+1,x-r*2,bank+1);
          if(a.hand>.61){
            line(col,r*.76,x,y+r*2,x+r*2.36*a.side,y+r*.75,x+r*2.9*a.side,y-r*1.47);
            oval(col,x+r*2.9*a.side,y-r*1.47,r*.62);
          }
          if(a.s>.58)line(a.s>.82?'#ff856b91':'#64fff48f',r*.25,x-r*.72,y-r*.8,x,y-r*1.19);
        }
      }
      const mat=floor-dim*.123;
      fill('#100e20',0,bank,w,h-bank);
      fill(shade(mat,h-mat,'#43324c','#56516d','#2c405f','#13243d','#0c1328'),0,mat,w,h-mat);
      line('#ffba9da1',2,0,mat,w,mat);
      for(let i=-18;i<=18;i++)line('#10102648',1,w*.5+dim*i*.125,mat,w*.5+dim*i*.206,h);
      for(let i=0;i<10;i++)line('#c0bbf412',1,0,mat+dim*(i+i*i/6)*.027,w,mat+dim*(i+i*i/6)*.027);
      for(let i=0;i<750;i++){
        const x=random()*w,y=mat+random()*(h-mat);
        line('#f4d9ff14',random()*1.5,x,y,x+dim*.04*random(),y-1.3*random());
      }
      b.save(); b.translate(w/2,floor+dim*.02); b.scale(dim*.002,dim*.00048); b.transform(1,0,-.3,1,0,0);
      b.strokeStyle='#fff1dc44';b.lineWidth=6;
      b.beginPath();b.arc(0,0,143,0,Math.PI*2);b.stroke();
      b.font='italic 1000 103px Arial, sans-serif';b.textAlign='center';b.fillStyle='#fff1dc44';
      b.fillText('P  9',0,36);b.restore();
      fill(shade(h*.86,h*.14,'#0b0e1b00','#070b19fa'),0,h*.86,w,h*.14);
    }

    function draw(state,layout) {
      if(width<1||height<1)return;
      const {level,figures,t,reduced,high,impact}=state;
      const {top,bottom,intro,flanks}=layout;
      const h=height,w=width,space=Math.max(50,h-top-bottom);
      const floor=top+space*.88;
      const gap=figures[1].x-figures[0].x;
      const mid=(figures[0].x+figures[1].x)*.5;
      const step=Math.min(168*space/(intro?361:366),(flanks?w*.5:w)/Math.max(reduced?3.4:3.03,gap+1.55));
      const zoom=reduced?1:1+(impact?.force||0)*.017;
      const cx=w*.5, meter=step*zoom;
      const boundedMid=clamp(mid,-Math.max(0,3.42-w*.46/meter),Math.max(0,3.42-w*.46/meter));
      const target=flanks?mid:clamp(boundedMid,mid-Math.max(0,w*.5/meter-gap*.5-.76),mid+Math.max(0,w*.5/meter-gap*.5-.76));
      const X=x=>cx+(x-target)*meter;
      c.setTransform(dpr,0,0,dpr,0,0);
      background(level,top,floor,high);
      c.drawImage(back,0,0,w,h);
      c.save();
      const force=impact?.force||0;
      if(!reduced&&force>0)c.translate(force*Math.sin(t*2)*3,force*Math.cos(t*1.65)*2);
      const pole=meter*.088;
      const dim=Math.min(w/1.5,Math.max(floor*.91,w/2.9));
      const mat=floor-dim*.123;
      for(let i=0;i<25;i++){
        const q=crowd[i];
        const y=mat-dim*(.03+q.r*.073),x=q.x*w;
        const wave=reduced?0:Math.sin(t*.064+34*q.r);
        line('#111024',dim*.012,x,mat,x,y+dim*.016,x+dim*.019*q.side,y+dim*.015*wave);
        oval('#111024',x+dim*.019*q.side,y+dim*.015*wave,dim*.009);
        if(q.s>.53){
          const flash=(reduced?0:Math.max(0,Math.sin(t*.036+i*2.4))**12);
          fill('#e1f9ff',x,y,dim*.006,dim*.007);
          if(flash>.05)bloom(x,y,flash*dim*.067,'#ffe2fae6');
        }
      }
      c.globalAlpha=high?.45:1;
      for(let j=0;j<4;j++){
        const y=mat-meter*(.15+j*.333);
        const a=X(-3.5),b=X(3.5);
        const color=['#244a73','#3fc1bf','#f6ddbc','#db524e'][j];
        line('#070c1eb3',meter*.052,-12,y,w+12,y);
        line(color,meter*.025,-12,y-1,w+12,y-1);
        line('#fff8ce94',meter*.006,-12,y-meter*.017,w+12,y-meter*.017);
        for(const x of [a,b]){
          const d=x===a?1:-1;
          line('#0a0d1f',meter*.034,x,y,x+d*meter*.33,y);
          for(let z=0;z<5;z++)line('#afa9c7',meter*.02,x+d*meter*(.26+.025*z),y-meter*.014,x+d*meter*(.26+.025*z),y+meter*.012);
        }
      }
      for(const d of [-1,1]){
        const x=X(d*3.5),k=d===1?red:blue;
        const y=mat-meter*1.46;
        fill(ink,x-pole,y,pole*2,meter*1.46);
        fill(k[0],x-pole*1.25,y+pole,pole*2.5,meter*1.22);
        fill(k[1],x-pole*.93,y+pole,pole*1.3,meter*1.22);
        fill(k[2],x-pole,y+pole,pole*.23,meter*1.22);
        for(let j=0;j<3;j++){
          const cy=y+meter*(.68+.11*j);
          shape(paper,0,x-pole*.64,cy,x,cy-pole*.7,x+pole*.64,cy,x+pole*.64,cy+pole*.44,x,cy-pole*.22,x-pole*.64,cy+pole*.44);
        }
      }
      c.globalAlpha=1;
      for(const f of figures){
        const x=X(f.x);
        oval('#0c10244a',x,floor,meter*.85,meter*.075);
        oval('#050c1c97',x,floor,meter*.56,meter*.043);
        oval('#050a1888',x,floor,meter*.34,meter*.026);
      }
      // The attacking glove paints in front of a struck opponent.
      const first=figures[0].extend>figures[1].extend?1:0;
      for(const i of [first,1-first]){
        const f=figures[i];
        c.save();c.translate(X(f.x),floor);c.scale((i?-1:1)*meter/168,meter/168);
        drawFighter(c,pen,f,i?level+1:0,t,reduced);
        c.restore();
      }
      if(force>0&&!reduced) {
        const ix=X(impact.x),iy=floor-impact.y*meter;
        bloom(ix,iy,meter*force*.42,impact.clean?'#ffd76d99':'#89fff288');
        for(let i=0;i<16;i++){
          const a=crowd[i].r*6.28,l=meter*(.13+crowd[i].s*.39),r=l*(1-force);
          const x=ix+Math.cos(a)*r,y=iy+Math.sin(a)*r-.1*r;
          line(i%3?paper:gold,meter*.021*force,x,y,x+Math.cos(a)*l*.29*force,y+Math.sin(a)*l*.29*force);
        }
      }
      c.restore();
    }
    return {resize, draw};
  }
  globalThis.GenflickKit.pierNineArt=stadium;
})();
