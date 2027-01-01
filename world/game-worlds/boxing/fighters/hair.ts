import { Clay, type Look, type Point, TAU, abs, bump, cos, sin, smooth, mix, noise, sat, sqrt, sides, v } from "./loft";
import type { Surface } from "./face";

type Crown = (a:number,t:number,puff?:number)=>Point;

// The tangent plane of each follicle steers its own whorl. The radius of
// the whorl, the sweep of its axis and the tensile bend vary independently.
// Split off fine fibres from just a few locks to break up the silhouette.
function corkscrews(h:Clay,look:Look,lock:Crown) {
  // A dense layer of short, crossing curls under the higher ringlets. In a
  // clinch the lens looks between those upper locks and sees this growth.
  for(let i=0;i<733;i++) {
    const a=i*2.399963;
    const h0=.018+.849*((i+.5)/733)**1.22;
    const seed=noise(18.5*i);
    const curl=seed*TAU;
    const bias=cos(a)<.42?.0027:.0017;
    const ink=i%15===0?look.high:look.hair;
    const width=.018+.024*noise(i*12);
    const turn=(seed<.4?1:-1)*(.17+.132*noise(i*19));
    h.grid(8,1,(u,t)=>{
      const m=sin(t*Math.PI);
      const bend=a+turn*(t-.5)+.086*m*sin(4.56*t+curl);
      const rise=.029*sin(5.8*t+curl)+.073*t;
      const angle=bend+(u-.5)*width*m;
      const [x,y,z]=lock(angle,Math.max(.001,h0+rise),-.0011+m*(.0042+bias+.00068*u));
      return [x,y,z,ink,.36+.39*m+.32*u];
    });
  }
  for(let i=0;i<377;i++){
    const rand=(k:number)=>noise(i*178.43+8.7*k);
    const bangs=i<35;
    const temple=i>=284&&i<322;
    const infill=i>=322;
    const a=temple ? (i%2?-1:1)*(1.4+rand(1)*.87) : bangs ? (i+.39*rand(1))/35*2.72-1.36 :
      infill?((i-322)%11+.67*rand(1))*.26-1.39:i*2.399963;
    const t=temple ? .095+.387*rand(2) : bangs ? .016+.049*rand(2) :
      infill?.112+.084*(Math.floor((i-322)/11)+rand(2)) : .02+.802*rand(2)**1.45;
    const o=v(...lock(a,t));
    const n=v((o.x+.009)/.105,(o.y-.132)/.111,o.z/.086).normalize();
    const vAxis=v(-sin(a),0,cos(a)).cross(n).normalize();
    const uAxis=n.clone().cross(vAxis);
    const radius=(bangs?.0064:.0058)+rand(3)*.0051;
    const ry=radius*(.54+.43*rand(4));
    const seed=TAU*rand(5), turn=(rand(6)<.41?-1:1)*(2.97+3.49*rand(7));
    const dx=(rand(8)-.5)*.029, dy=(rand(9)-.38)*.026;
    const lift=.009+rand(10)*.009+(temple?.003:0);
    const thickness=.0017+.00121*rand(11);
    const ink=rand(12)<.058?look.high:look.hair;
    const droop=bangs ? -.0032-.011*bump(a+.34,.09)-.0063*bump(a-.22,.135) : 0;
    const parts=i%3===1 ? 4:3;
    for(let k=0;k<parts;k++){
      const fine=k>=2;
      const split=k===1;
      const gap=thickness*(k===1?1.1:k===2?-1.17:k===3?1.68:0);
      const height=fine ? lift+.001+rand(k+13)*.0047 : split?lift+.0012:lift;
      const width=fine ? .00019+.00028*rand(k+16) : split?.54*thickness:thickness;
      const phase=rand(k+20)*TAU;
      h.grid(fine?10:split?11:15,fine?1:split?2:4,(u,s)=>{
        const twist=seed+s*turn+.115*sin(s*6+phase);
        const arch=sin(Math.PI*s)**.69;
        const root=cos(twist), bend=sin(twist);
        const taper=arch**.43*(1-.54*s*s);
        // A half-round section follows the coil. Both ends tuck under
        // neighbouring curls instead of sprouting rigid points.
        const phi=(u-.5)*Math.PI;
        const dr=gap*arch*(.87+.32*sin(s*9+phase))+width*sin(phi)*taper;
        const x=(radius+dr)*root+dx*(s-.5);
        const y=(ry+dr)*bend+dy*(s-.5)+droop*arch;
        const z=-.0037+arch*(height+.0015*sin(1.36*twist+phase))+width*cos(phi)*taper;
        return [o.x+uAxis.x*x+vAxis.x*y+n.x*z,o.y+uAxis.y*x+vAxis.y*y+n.y*z,
          o.z+uAxis.z*x+vAxis.z*y+n.z*z,ink,.48+.38*arch+.24*u+(fine?.34:split?.17:0)];
      });
    }
  }
}

function swept(h:Clay,look:Look,lock:Crown,id:number){
  const crop=id===2;
  for(let i=0;i<(crop?198:275);i++){
    const a=i*2.399963;
    const volume=.6+.67*noise(i*13+9);
    const f=cos(a);
    const fringe=!id && f>.74;
    const start=.05*noise(i*3);
    const col=i%11===1?look.high:look.hair;
    const lift=(crop?.002:fringe?.009:.005)*volume;
    const stroke=(crop?.21:id===3?.66:1.01)*(.73+.31*noise(88*i));
    const width=(i%4===0?.008:crop?.051:.077)*volume;
    h.grid(crop?6:12,3,(u,t)=>{
      const arch=sin(Math.PI*t);
      const angle=a+(u-.5)*arch**.4*width-stroke*t+.038*sin(10*t+a);
      const side=fringe?.053*arch*sin(a*7+5*t):0;
      const puff=.0004+lift*arch+.002*sin(Math.PI*u)*arch;
      const [x,y,z]=lock(angle,start+t*(crop?.56:.81)+side,puff);
      return [x,y,z,col,.68+.16*arch+.31*u+.12*noise(i*86+t*3)];
    });
  }
  if(id===0){
    // The part breaks over the right brow. Larger hooked strands carry the
    // weight of the soaked fringe, with finer filaments peeling off the tips.
    for(let i=0;i<28;i++){
      const group=i%4, fine=i>=12;
      const a=-.18+.205*group+.061*(noise(71*i)-.5);
      const root=lock(a-.19,.372+.195*noise(13*i));
      const length=.159+.004*group+.011*noise(14*i);
      const width=(fine?.00026:.0042)*(.63+.55*noise(i+62));
      const wave=.008+.006*noise(i+83);
      const split=.069*sin(a)+.004*(noise(i+31)-.5);
      h.grid(13,fine?1:4,(u,t)=>{
        const r=1-t, cross=(u-.5)*Math.PI;
        const expand=sin(t*Math.PI)**.63;
        const lockWidth=width*expand*(1.27-.64*t);
        const x=root[0]*r*r*r+3*.103*r*r*t+3*(.121+wave*.29)*r*t*t+(.084+.008*noise(i+39)-.018*abs(a))*t*t*t;
        const y=root[1]*r*r*r+3*.229*r*r*t+3*.176*t*t*r+length*t*t*t;
        const z=mix(root[2],split,t)+wave*sin(t*3.78)*expand;
        return [x+lockWidth*cos(cross),y+.0013*expand,z+lockWidth*sin(cross),
          i%7===3?look.high:look.hair,.67+.36*u+.21*expand];
      });
    }
  }
  if(id===3){
    for(let i=0;i<48;i++) {
      const a=i*TAU/48;
      h.grid(15,3,(u,t)=>{
        const b=t*TAU, r=.029+.01*sin(a*5)+.005*sin(Math.PI*u);
        return [-.115+r*cos(b)+.006*cos(a),.218+r*sin(b)+.012*cos(a),.032*sin(a+.34*b+.13*u),look.hair,.91+.21*sin(a*4)];
      });
    }
  }
}

export function hair(h: Clay, look: Look, id: number, depth: Surface, beard: Surface, width: (y:number)=>number, detail: Clay) {
  const curls=id===1;
  const crop=id===2;
  const lock:Crown=(a,t,puff=0)=>{
    const f=cos(a);
    const peak=[.242,.241,.235,.24][id];
    const line=.069+.064*smooth((f+.82)*.91)+.046*smooth((f-.24)*1.8)-.019*bump(f-.24,.128)
      +(id===0?.44:1)*(.0021*sin(a*13)+.0014*sin(a*37))+.0028*sin(5*a);
    const y=mix(line,peak,sin(t*Math.PI*.5));
    const dome=sqrt(sat(1-((y-.135)/(peak-.135))**2));
    const w=(curls ? .051 : crop ? .012 : .039)*sin(t*Math.PI);
    const striations=curls ? .016*sin(23*a+22*t+.77*sin(a*14-t*15))+.011*sin(15*a+37*t)
      : .006*sin(44*a+7*t)+.011*sin(17*a+8*t);
    const r=dome*(1.002+w+striations);
    return [.108*f*r-.009+f*puff, y+t*puff, .086*sin(a)*r+sin(a)*puff];
  };
  h.grid(curls?33:19,curls?141:99,(u,t)=>{
    const a=TAU*u;
    return [...lock(a,t),look.hair,(curls?.31:.46)+.19*t+.18*sin(a*35+t*13)+.24*noise(a*21+t*92)];
  },true);
  if(curls)corkscrews(h,look,lock);
  else swept(h,look,lock,id);

  // Direction of growth follows the mandible, turning down at the chin.
  // Grouping whiskers avoids the black point pattern of isolated stubble.
  if(id===0)return;
  for(const side of sides) {
    if(id===1 || id===3){
      // A narrow moustache grows outward from the philtrum. Bunch its
      // tips into damp clumps where they turn past the corner of the mouth.
      for(let i=0;i<74;i++){
        const fraction=(i+noise(i+3)) / 74;
        const root=.0016+fraction*.024;
        const y=.062-.0033*fraction+.0041*(noise(i*27)-.5);
        const length=.003+.0054*fraction+.0028*noise(i*17);
        const r=.0004+.0012*noise(i*57);
        detail.grid(4,2,(u,t)=>{
          const z=(root+length*t+r*(u-.5)*(1-t*t))*side;
          const h=y-length*(.89*t+.14*t*t);
          return [depth(h,z)+.0013+.00155*sin(Math.PI*t)+r*sin(Math.PI*u),h,z,
            i%13===5 ? look.high:look.hair,.49+.28*noise(i*19)+.15*u];
        });
      }
      // The chin retains a heavier shadow than the upper cheek stubble.
      for(let i=0;i<107;i++){
        const root=.0021+noise(i*43+34)*.012;
        const z=side*(.0003+noise(i*17+.8)*.036);
        const x=depth(root,z);
        const length=.0043+.0068*noise(i*13+74);
        const w=.00081+.00113*noise(i+95);
        detail.grid(3,1,(u,t)=>[x+.00051+.0032*sin(Math.PI*t)-.009*t*t,
          root-t*length,z+w*(u-.5)*(1-t)+.002*side*t,look.hair,.56+.37*noise(i*21)]);
      }
    }
    for(let i=0;i<1573;i++) {
      const y=.001+noise(i*29+3)*.079;
      const z=noise(i*21+7)*width(y)*side*.998;
      const factor=beard(y,abs(z));
      if(factor<.35) continue;
      const x=depth(y,z);
      const chin=bump(y-.009,.011);
      const len=(.0016+.0035*noise(i+47)+.0028*chin)*factor*(id===2?.62:1);
      const lateral=smooth((abs(z)-.037)/.027);
      const thickness=.00022+.00032*noise(i+2);
      const tilt=(.00028+.0012*noise(i+11))*side;
      const root=.00047+.00063*noise(i+26);
      const bend=(.0006+.0012*noise(i*53))*chin;
      detail.grid(2,1,(u,t)=>{
        const w=(u-.5)*thickness*(1-.96*t);
        return [x+root+(.00086+bend)*sin(Math.PI*t)-.0016*t*chin+w*lateral,
          y-len*t,z+w+tilt*t+side*.001*lateral,look.hair,.48+.32*noise(i*37)+.24*t];
      });
    }
  }
}
