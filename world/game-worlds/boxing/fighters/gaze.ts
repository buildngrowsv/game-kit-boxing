import { Clay, type Point, type Look, sin, cos, TAU, mix, sides, noise, bump, smooth } from "./loft";
import type { Surface } from "./face";
import { eyes } from "./orbit";
import { mouthMovement } from "./acting";

export function features(skin: Clay,detail: Clay,look: Look,id: number,depth: Surface) {
  const mouth=new Clay();
  for(const side of sides) {
    // Brow hairs rest on the orbital shelf. A small break follows the scar.
    for(let k=0;k<55;k++){
      const u=k/54, span=sin(u*Math.PI)**.42;
      const z=side*(.0072+.0525*u);
      const y=.1198+.0107*sin(u*1.98)+.0037*noise(k*14+id)*span+.00088*side*span;
      const len=.0037+.0068*span;
      if(side===(id%2?-1:1)&&k>38&&k<46) continue;
      const a: Point[]=[];
      for(let j=0;j<=3;j++) {
        const t=j/3, h=y+len*(.79*t-.56*t*t+(.29-u*.48)*t), w=z+side*len*t;
        a.push([depth(h,w)+.0013,h,w]);
      }
      detail.cord(a,[.00021,.00096*span,.00073*span,.00006],k%6===2?look.high:look.hair,3);
    }
    if(side===(id%2?-1:1)) {
      const scar: Point[]=[];
      for(let i=0;i<=5;i++) {
        const y=.126+i*.0041,z=side*(.047+i*.00128);
        scar.push([depth(y,z)+.0008,y,z]);
      }
      skin.cord(scar,[.00016,.00084,.00113,.00115,.00071,.0001],0xd89e78,5);
    }
    skin.loft([
      [.065,.003,-.008,.004,side*.074],[.072,.007,-.015,.009,side*.077],
      [.093,.008,-.025,.011,side*.081],[.116,.01,-.024,.011,side*.08],
      [.128,.001,-.019,.006,side*.08],[.131,-.007,-.011,.001,side*.08],
    ],26,look.warm,(x,y,z,a)=>[x,y,z,.73+.19*sin(a)*side],4);
    // The helix curves into the antitragus. A smaller concentric fold
    // follows it under the rim and blends into a shallow concha.
    skin.grid(8,26,(u,t)=>{
      const a=TAU*u, r=.12+.88*t;
      const y=.099+.019*r*sin(a);
      return [-.006+.011*r*cos(a)-.0031*r*sin(a),y,side*(.0903+.0015*t),
        t<.53?look.shadow:look.warm,.72+.26*t];
    },true,side<0);
    for(const inner of [false,true]){
      const path:Point[]=[],radii:number[]=[];
      for(let j=0;j<=23;j++){
        const t=j/23, a=-1.22-t*6.04;
        const r=(inner?.71:1)*(.79+.21*sin(Math.PI*t));
        path.push([-.0075+.014*r*cos(a)-.0029*r*sin(a),.101+.022*r*sin(a),(.091+.002*r*sin(a))*side]);
        radii.push((inner?.0017:.00293)*(.22+.78*sin(t*Math.PI)**.45));
      }
      skin.cord(path,radii,inner?look.warm:look.skin,9);
    }
    skin.stud([.003,.092,.091*side],[.0045,.007,.003],look.warm,0,11);
    skin.grid(4,14,(u,t)=>{
      const z=side*mix(.0045,.015,u), y=.0732+.0009*sin(Math.PI*u)+.0027*(t-.5)*sin(Math.PI*u);
      return [depth(y,z)+.00082,y,z,0x321713,.7+.19*t];
    });
  }
  // The first five rows carry only the guard and the open mouth.
  const cavity=5*25;
  mouth.grid(4,24,(u,t)=>{
    const z=(u-.5)*.059, arch=sin(u*Math.PI);
    const h=.044+(t-.5)*arch*.00315-.0014*(1-arch)+.00045*sin(u*10);
    return [depth(h,z)+.00309*smooth(arch*3.4),h-.044,z,t>.72 ? 0x664430:0x230d0d];
  });
  for(const lip of sides) {
    mouth.grid(6,28,(u,t)=>{
      const z=(u-.5)*.061, arch=sin(u*Math.PI);
      const crease=1-(lip===1?.42:.12)*bump(z,.004);
      const summit=.00086*bump(Math.abs(z)-.008,.004)*arch;
      const h=.044+lip*(.00103+.00638*t*crease)*arch-.0014*(1-arch)+summit+.00045*sin(u*10);
      const volume=smooth(arch*3.4)*(.00357*(1-t)+.00264*sin(Math.PI*t)*arch);
      return [depth(h,z)+volume,h-.044,z,
        lip===1?look.shadow:look.warm,.56+.252*sin(Math.PI*t)];
    });
  }
  const lips=mouth.finish("Mouth guard • breath",.594,true);
  lips.position.y=.044;
  lips.userData.cavity=cavity;
  const breathe=mouthMovement(lips,cavity);
  return {...eyes(look,id,depth),lips,breathe};
}
