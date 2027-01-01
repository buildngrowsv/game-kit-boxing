import {
  Bone, Float32BufferAttribute, Matrix4, Skeleton, SkinnedMesh, Sphere, Uint16BufferAttribute, Vector3,
} from "three";
import { Clay, type Look, type Point, type Ring, TAU, abs, bump, cos, sin, sides, smooth } from "./loft";

const leather = 0x241f31;
const canvas = 0xf7e5bf;

// Embroidered sun over three waves. Each version follows the curved panel it
// is sewn to, rather than requiring a decal pass or an externally loaded font.
function badge(c: Clay, paper: number, ink: number, r: number, on: (horizontal: number, vertical: number)=>Point) {
  const point = (x: number,y: number) => on(r*x,r*y);
  const arc: Point[] = [];
  for(let i=0;i<=12;i++) arc.push(point(.53*cos(i*Math.PI/12),.53*sin(i*Math.PI/12)+.13));
  c.cord(arc,.112*r,paper,6);
  for(const d of [-1,0,1]) c.cord([point(.53*d,.81-.21*d*d),point(.72*d,1.09-.24*d*d)],.073*r,ink,5);
  for(let n=0;n<3;n++) {
    const wave: Point[]=[];
    for(let i=0;i<=12;i++) wave.push(point((i/6-1)*(.91-.13*n),-.07-.255*n+.078*sin(i*Math.PI/3)));
    c.cord(wave,.07*r,paper,5);
  }
}

const wrinkle = (a: number, y: number, side: number) => .0031*sin(11*a+side*7*y) + .0029*cos(17*a-10*y) + .0014*sin(36*a+y*27);

export function makeWaist(look: Look) {
  const h = new Clay();
  h.loft([
    [-.13,.05,-.083,.064],[-.099,.087,-.107,.137],[-.055,.123,-.132,.171],
    [.007,.127,-.139,.178],[.057,.12,-.135,.175],[.074,.1,-.102,.138],
  ],40,look.kit,(x,y,z,a)=>{
    const d = wrinkle(a,y,1);
    const pinch = .017*bump(z,.022)*smooth(.66-y*6);
    return [x+(d-pinch)*cos(a),y,z+d*sin(a),.82+d*29, abs(sin(a))>.89 ? look.dark : look.kit];
  },2);
  const elastic=h.loft([[.036,.123,-.13,.17],[.042,.135,-.145,.185],[.048,.134,-.144,.185],
    [.053,.135,-.143,.185],[.058,.136,-.144,.186],[.071,.128,-.139,.178],
    [.075,.125,-.137,.176],[.081,.127,-.138,.176],[.093,.124,-.136,.172],
    [.096,.121,-.133,.169],[.101,.122,-.136,.171],[.11,.122,-.135,.171],
    [.116,.119,-.13,.167],[.12,.117,-.124,.158],[.124,.102,-.111,.145],[.117,.088,-.092,.124]],
    180,look.trim,(x,y,z,a)=>{
      const teeth=sin(61*a+20*y+2.1*cos(10*a))+sin(35*a-8*y+2.31*sin(5*a));
      const fold=.0021*teeth+.0012*cos(19*a+y*8)+.00087*sin(9*a);
      const shadow=bump(y-.076,.0023)+bump(y-.096,.0025);
      const dy=.005*cos(2*a)+.0015*cos(8*a)+.007*cos(a);
      return [x+fold*cos(a),y+dy,z+fold*sin(a),.724+.144*teeth-.32*shadow,y<.049||y>.111?look.dark:look.trim];
    },2);
  for(const row of [2.5,5.86,8.94,11.27]){
    const ridge:Point[]=[];
    for(let j=0;j<=180;j++){
      const a=j/180;
      const v=elastic(a,row);
      v[0]+=.0019*cos(TAU*a); v[2]+=.0019*sin(TAU*a);
      ridge.push(v);
    }
    h.cord(ridge,.00088,row===11.27?look.dark:look.piping);
  }
  // Belt tab curves with the sash.
  h.grid(5,16,(u,t)=>{
    const z = (u-.5)*.106;
    return [.143-z*z*2.7-.003*t,.058+.066*t,z,t===0 || t===1 ? look.piping : look.dark];
  });
  badge(h,look.trim,look.piping,.03,(z,y)=>[.143-z*z*2.7-.06*y,.09+y,z]);
  h.cord([[.135,.074,-.041],[.139,.09,-.041],[.131,.112,-.041]],.001,look.trim);
  h.cord([[.135,.074,.041],[.139,.09,.041],[.131,.112,.041]],.001,look.trim);
  return h.finish("Silk waistband • harbour crest",.47,true);
}

export function makeTrunk(look: Look,side: number,thigh: Bone) {
  const c = new Clay();
  const leg=c.loft([
    [.168,.074,-.077,.082],[.162,.096,-.107,.108],[.167,.106,-.109,.111],
    [.179,.105,-.107,.111],[.192,.103,-.104,.107],[.203,.1,-.104,.102],
    [.248,.102,-.104,.104],[.296,.099,-.107,.097],
    [.344,.116,-.122,.106],[.391,.131,-.139,.104],[.44,.13,-.132,.091],
    [.474,.131,-.127,.091],[.496,.132,-.128,.087],[.514,.121,-.116,.081],
  ],96,look.kit,(x,y,z,a)=>{
    const opening=smooth((.45-y)*5);
    const bias=sin(9*a+17*y+1.68*cos(20*y+side*a*2));
    const wave=sin(18*a+26*y+1.3*sin(23*y+8*a));
    const flank=sin(a)*side;
    const dart=bump(y-.346-.28*x,.018)+.59*bump(y-.302+.24*x,.013);
    const d=.65*wrinkle(a,y,side)+.0117*sin(5*a+side*y*6)*opening
      +.0055*bias+.0029*wave-.009*dart+.00136*sin(33*a+97*y);
    const slit=bump(1-flank,.006)*bump(y-.175,.042);
    const hem=opening*(.012*cos(2*a)+.003*sin(7*a))+.029*slit;
    const tone=.879+d*23+.12*wave+.084*bias-.168*dart;
    // Ease two rounded leg openings into mirror halves of the sash.
    // Each inseam terminates on the same centreline, even in a full split.
    const gather=smooth((y-.351)/.137);
    const arc=Math.max(0,Math.min(1,(flank+.265)/1.265));
    const end=.174*Math.pow(arc,.833);
    const seat=(.136-.004*cos(a))*cos(a)*(1-.16*Math.max(-flank,0));
    const tuck=1-.68*smooth((y-.463)/.061);
    return [x+gather*(seat-x)+d*cos(a)*tuck,
      y+hem+.0061*gather*cos(a),
      z+gather*(side*(end-.09)-z)+d*sin(a)*tuck,
      tone,y<.166?look.dark:look.kit];
  },4);
  // Follow the exact cut of the pleated fabric. The braid tapers across
  // the raised side vent. Its selvage stands proud of the facing.
  const panel=(u:number,v:number,pad:number):Point=>{
    const a=side*(.237+.017*sin(v*4.6)) + u*(.046-.009*v);
    const row=2.45+9.73*v;
    const pt=leg(a,row);
    pt[0]+=pad*cos(TAU*a);
    pt[2]+=pad*sin(TAU*a);
    return pt;
  };
  c.grid(60,18,(u,t)=>{
    const [x,y,z]=panel(u*2-1,t,.0019);
    return [x,y,z,look.dark,.75+.19*cos(t*31+u*6)];
  });
  for(const sign of sides){
    c.grid(56,5,(u,t)=>{
      const [x,y,z]=panel(sign*(.7+.337*u),t,.0032);
      return [x,y,z,look.trim,.85+.22*sin(u*8)+.14*sin(58*t+side)];
    },false,sign<0);
    const cord=(u:number)=>Array.from({length:64},(_,k)=>panel(sign*u,k/63,.004));
    c.cord(cord(1.038),.00123,look.piping,6);
    c.cord(cord(.696),.00099,look.dark,5);
    for(let j=0;j<34;j++){
      c.cord([panel(sign*.88,j/34,.00392),panel(sign*.88,(j+.57)/34,.00421)],.00058,look.piping,4);
    }
  }
  c.grid(7,124,(u,t)=>{
    const [x,y,z]=leg(u,1.38+t*1.93);
    const h=.0022+.00061*cos(t*9);
    return [x+h*cos(TAU*u),y,z+h*sin(TAU*u),look.trim,.84+.16*cos(t*9)];
  },true);
  for(const row of [1.75,3.26,3.79]){
    const welt=Array.from({length:145},(_,i)=>{
      const a=i/144,p=leg(a,row);
      p[0]+=.0023*cos(TAU*a);p[2]+=.0023*sin(TAU*a);
      return p;
    });
    c.cord(welt,row<3?.0011:.00148,row>3.7?look.dark:look.piping);
  }
  // Cloth follows the pelvis above the dart. The thigh takes over
  // towards the hem. Braid and needlework inherit the very same weights.
  const {geometry,material,name}=c.finish("Bias-cut satin • folded hem",.454,true);
  const points=geometry.getAttribute("position");
  const indices:number[]=[],weights:number[]=[];
  for(let i=0;i<points.count;i++){
    const w=smooth((points.getY(i)-.353)/.137);
    indices.push(0,1,0,0);
    weights.push(1-w,w,0,0);
  }
  geometry.setAttribute("skinWeight",new Float32BufferAttribute(weights,4));
  geometry.setAttribute("skinIndex",new Uint16BufferAttribute(indices,4));
  const mesh=new SkinnedMesh(geometry,material);
  mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=true;
  const seam=new Bone();
  mesh.add(seam);
  mesh.bind(new Skeleton([thigh,seam],[new Matrix4(),new Matrix4().makeTranslation(0,-.453,side*.09)]),new Matrix4());
  mesh.boundingSphere=new Sphere(new Vector3(0,.74,0),.95);
  return {mesh,seam};
}

export function makeShoe(look: Look, side: number) {
  const c = new Clay();
  const upper: Ring[] = [
    [.018,.192,-.079,.061],[.029,.198,-.078,.064],[.041,.197,-.076,.063],
    [.053,.187,-.073,.059],[.062,.165,-.072,.056],[.077,.129,-.072,.053],
    [.098,.09,-.071,.051],[.126,.061,-.065,.048],[.151,.05,-.059,.047],
    [.18,.051,-.058,.047],[.188,.047,-.055,.045],[.191,.036,-.045,.034],[.175,.031,-.038,.029],[.144,.004,.004,0],
  ];
  const form = (x: number,y: number,z: number,a: number, ink: number): [number,number,number,number,number] => {
    const heel = smooth((.03-x)*13);
    return [x,y+.012*smooth((x-.149)*28),z*(1-.14*heel)-side*.01*smooth((x-.068)*7),.9+.09*cos(3*a),ink];
  };
  const sole=c.loft([[.001,.046,.046,0],[.0003,.134,-.044,.044],[.001,.174,-.069,.054],[.003,.195,-.078,.063],[.01,.201,-.083,.066],
    [.022,.2,-.082,.066],[.028,.196,-.081,.064],[.032,.18,-.076,.061]],
    40,canvas,(x,y,z,a)=>form(x,y,z,a,y<.011 ? 0x211920 : 0xd9b782),3);
  const shape=c.loft(upper,40,leather,(x,y,z,a)=>form(x,y,z,a,y>.173 || x>.146 || x<-.04 ? look.dark : leather));
  for (const s of sides) {
    c.cord([[-.061,.041,.027*s],[-.02,.045,.052*s],[.029,.051,.058*s],[.076,.06,.058*s],[.138,.056,.045*s]],
      [.004,.008,.01,.008,.003],look.kit,6);
    c.cord([[-.031,.173,.031*s],[-.04,.127,.037*s],[-.021,.083,.047*s],[.008,.047,.055*s]],
      [.003,.008,.012,.005],look.kit,6);
    c.cord([[.017,.168,.043*s],[.006,.139,.046*s],[-.008,.114,.046*s],[.012,.096,.051*s],[.043,.074,.056*s]],
      [.0002,.004,.005,.003,.0001],look.trim);
  }
  const edge=Array.from({length:65},(_,j)=>sole(j/64,5.35));
  c.cord(edge,.00136,0x59372a);
  for(let j=0;j<66;j++){
    const thread=Array.from({length:3},(_,i)=>sole((j+.34*i)/66,5.91));
    c.cord(thread,[.00043,.00087,.00043],canvas,4);
  }
  // Eye stays and flat crossed laces curve over the extended tongue.
  const eye=(i:number,side:number):Point=>{
    const u=side*(.066+.005*i), row=4.31+i*.69;
    const pt=shape(u,row);
    pt[0]+=.0018;
    pt[1]+=.002;
    return pt;
  };
  const n=8;
  for(let i=0;i<n;i++) {
    for(const s of sides) {
      const v=eye(i,s);
      c.stud(v,[.0047,.0041,.0041],look.trim,0,7);
      c.stud([v[0]+.0022,v[1]+.0009,v[2]],[.0033,.0028,.0028],leather,0,6);
      if(i===n-1)continue;
      const end=eye(i+1,-s);
      const apex=shape(0,4.31+(i+.5)*.69);
      apex[0]+=.0059+s*.0013;
      apex[1]+=.006+s*.00142;
      c.cord([v,[(v[0]+apex[0])*.5+.002,(v[1]+apex[1])*.5+.002,v[2]*.55],apex,
        [(end[0]+apex[0])*.5+.002,(end[1]+apex[1])*.5+.002,end[2]*.55],end],.00202,canvas,6);
    }
  }
  const knot=shape(0,9.26);
  knot[0]+=.0089;
  c.stud(knot,[.006,.006,.007],canvas);
  for(const s of sides){
    const point=(x:number,y:number,z:number):Point=>[knot[0]+x,knot[1]+y,knot[2]+s*z];
    c.cord([eye(n-1,s),knot,point(.009,.012,.02),point(.011,.015,.034),point(.012,.012,.041),
      point(.008,.006,.037),point(.004,.006,.023),knot],.002,canvas,6);
    c.cord([knot,point(.014,.003,.013),point(.023,-.007,.024),point(.027,-.026,.028),point(.028,-.043,.031)],.00187,canvas,5);
  }
  const boot = c.finish("High-top • counters, eyelets, gum sole",.45,true);
  if (side > 0) {
    // At the count the boxer kneels on the right knee. Fold the whole
    // laced shaft over the ankle while keeping the toe box planted.
    const bent = boot.geometry.clone();
    const pos = bent.getAttribute("position");
    for (let i=0;i<pos.count;i++) {
      const x = pos.getX(i), y = pos.getY(i)-.091;
      const a = -.91*smooth((y+.039)/.082)*smooth((.13-x)/.066);
      pos.setXY(i,x*cos(a)-y*sin(a),.091+y*cos(a)+x*sin(a));
    }
    bent.computeVertexNormals();
    boot.geometry.morphAttributes.position = [pos];
    boot.geometry.morphAttributes.normal = [bent.getAttribute("normal")];
    boot.updateMorphTargets();
  }
  return boot;
}
