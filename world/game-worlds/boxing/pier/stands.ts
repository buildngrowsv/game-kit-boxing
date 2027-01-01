import type { Vector3 } from "three";
import { Float32BufferAttribute, type Scene } from "three";
import { gallery, seatHeight } from "./gallery";
import type { SpectatorCue } from "./reactions";
import { glints } from "./storm";
import type { Surfaces } from "./surfaces";
import { Shop, sequence, TAU, type Point } from "./fabrication";

const ink=0x151c32, steel=0x3f5063, tan=0xbe8c61, buff=0xffe4ba;
function rakedDeck(wood:Shop,metal:Shop) {
  const rand=sequence(134);
  for(let j=-33;j<=33;j++){
    const x=j*.232;
    wood.timber(x,-1.27,0,.225,.13,15.46,[0x7a5246,0x64413a,0x613e37,0x896044][Math.floor(4*rand())]);
    for(const z of [-7.23,7.23])metal.spar([x,-1.24,z],[x,-1.19,z],.017,ink,5);
  }
  for(let i=0;i<4;i++){
    for(const bank of [wood,metal])bank.origin([0,0,0],i*Math.PI/2);
    wood.timber(0,-1.53,-7.48,15.3,.53,.34,0x654337);
    for(let x=-7;x<8;x+=2){
      wood.spar([x,-3.05,-7.42],[x,-.48,-7.42],.184,0x514242,10,.141);
      for(const y of [-1.18,-.61])metal.spar([x,y,-7.42],[x,y+.101,-7.42],.171,ink,10);
      if(x!==7){
        wood.spar([x,-.56,-7.42],[x+1,-.74,-7.42],.045,tan,7);
        wood.spar([x+1,-.74,-7.42],[x+2,-.56,-7.42],.045,tan,7);
      }
    }
    for(let j=0;j<3;j++){
      const z=-3.828-j*.743,y=seatHeight(i,j);
      const width=j===0?7.09:7.81;
      wood.timber(0,y,z,width,.095,.52,0x764731);
      wood.timber(0,y+.235,z-.27,width,.15,.069,0x945e40);
      wood.timber(0,y-.437,z+.371,width-.53,.075,.31,0x613e37);
      for(let k=-4;k<=4;k++){
        const x=k*(width-.77)/8;
        metal.spar([x,-1.2,z-.21],[x,y+.33,z-.27],.041,steel,7);
        metal.spar([x,-1.2,z+.18],[x,y,z+.2],.041,steel,7);
        metal.spar([x,y-.479,z+.18],[x,y-.479,z+.487],.031,steel,6);
      }
    }
  }
}

function rigging(metal:Shop,glass:Shop,cloth:Shop,bulbs:Point[],wet:boolean) {
  const wind:number[]=[];
  for(let j=0;j<4;j++){
    const yaw=j*Math.PI/2;
    for(const bank of [metal,glass,cloth])bank.origin([0,0,0],yaw);
    const x=j===0?-4.24:j===3?-4.57:-5.28,z=j===3?-4.076:j===2?-4.82:-5.28;
    // The lamp cable has a wide overhang. The end of the iron jib, rather
    // than a column in the aisle, takes the load at the cable's corner.
    if(x!==-5.28){
      metal.spar([x,4.18,z],[-5.4,4.18,z],.076,steel,7);
      metal.spar([x,3.41,z],[-5.28,4.18,z],.052,steel,6);
      metal.spar([x,5.14,z],[-5.28,4.18,z],.019,ink,5);
    }
    if(z!==-5.28){
      metal.spar([x,4.18,z],[x,4.18,-5.38],.076,steel,7);
      metal.spar([x,3.41,z],[x,4.18,-5.28],.052,steel,6);
      metal.spar([x,5.14,z],[x,4.18,-5.28],.019,ink,5);
      if(x!==-5.28){
        metal.spar([-5.28,4.18,z],[-5.28,4.18,-5.28],.066,steel,7);
        metal.spar([x,4.18,-5.28],[-5.28,4.18,-5.28],.066,steel,7);
        metal.spar([x,5.14,z],[-5.28,4.18,-5.28],.031,ink,5);
      }
    }
    if(j===3){
      const y=1.964,d=z+.277;
      metal.spar([x-.18,y+.104,z+.113],[x+.18,y+.104,z+.113],.029,steel,6);
      metal.spar([x,y+.103,z],[x,y+.103,d],.024,steel,6);
      metal.turn(x,y,d,[[.051,.136,.136],[.067,.141,.141],[.108,.071,.071],[.147,.052,.052]],ink,12);
      glass.turn(x,y,d,[[-.074,.046,.046],[-.047,.078,.078],[-.012,.086,.086],
        [.014,.082,.082],[.054,.066,.066]],0xff8e2f,14);
      metal.spar([x,y-.084,d],[x,y-.068,d],.072,steel,10);
      for(let k=0;k<6;k++){
        const a=TAU*k/6;
        const dx=Math.cos(a),dz=Math.sin(a);
        metal.spar([x+.065*dx,y-.074,d+.065*dz],[x+.094*dx,y+.054,d+.094*dz],.006,ink,5);
      }
      bulbs.push([-d+.056,y,x]);
    }
    for(const s of [-1,1]){
      metal.timber(x+s*.15,2.16,z,.078,6.74,.127,steel);
      metal.timber(x+s*.15,2.16,z+.061,.106,6.74,.036,0x4b3a39);
      metal.spar([x+s*.15,-1.15,z-.25],[x+s*.15,5.52,z-.25],.052,steel,8);
      for(let r=0;r<13;r++){
        const y=-1.15+r*.49;
        metal.spar([x+s*.15,y,z],[x-s*.15,y+.49,z],.025,steel,6);
        metal.spar([x+s*.15,y,z],[x+s*.15,y+.49,z-.25],.024,steel,6);
        if(r%2===0){
          metal.timber(x+s*.15,y,z+.092,.146,.174,.036,steel);
          metal.spar([x+s*.15,y,z+.109],[x+s*.15,y,z+.141],.031,tan,6);
        }
      }
    }
    for(let k=0;k<2;k++){
      const y=5.04+k*.36;
      metal.timber(x,y,z+.099,1.94,.071,.16,ink);
      for(let i=-2;i<=2;i++) {
        const dx=x+i*.373;
        metal.spar([dx,y,z+.132],[dx+.09,y-.06,z+.35],.119,steel,12,.177);
        metal.spar([dx+.09,y-.06,z+.35],[dx+.106,y-.069,z+.387],.183,ink,12);
        glass.spar([dx+.106,y-.069,z+.387],[dx+.109,y-.075,z+.405],.144,0xe98941,14);
        glass.spar([dx+.109,y-.075,z+.405],[dx+.114,y-.082,z+.416],.116,0xffdfa1,14,.082);
        metal.spar([dx+.14,y-.225,z+.438],[dx+.14,y+.071,z+.438],.008,tan,4);
      }
    }
    const point=(i:number,depth:number):Point=>{
      const offset=(i/24-.5)*2;
      return [5.28*offset,4.18-(1-offset*offset)*(depth+(wet?0:.241)),-5.28];
    };
    for(let k=0;k<24;k++){
      const a=point(k,1.19),b=point(k+1,1.19);
      metal.spar(a,b,.012,ink,5);
      const [x,y,z]=b;
      const co=Math.cos(yaw),si=Math.sin(yaw);
      bulbs.push([x*co+z*si,y-.119,z*co-x*si]);
      metal.turn(x,y,z,[[-.073,.028,.028],[-.057,.033,.033],[-.047,.022,.022],[-.017,.021,.021],[.012,.028,.028]],ink,8);
      metal.spar([x,y-.06,z],[x,y-.047,z],.029,tan,8);
      const pear=[[.163,.003],[.153,.029],[.136,.044],[.116,.047],[.094,.039],[.078,.024],[.066,.019]];
      glass.surface(6,16,(u,v)=>{
        const a=u*TAU,[drop,r]=pear[Math.round(v*6)];
        const vertical=Math.abs(v-.46);
        const filament=Math.abs(Math.sin(a))+.94*vertical;
        const colour=filament<.69?0xfff6bd:filament<.91?0xffa338:0xff6320;
        return [x+r*Math.sin(a),y-drop,z+r*Math.cos(a),colour];
      });
      const p=point(k,wet?1.86:1.719),q=point(k+1,wet?1.86:1.719);
      metal.spar(p,q,.0114,ink,5);
      // Leave a broken tie on the western string. The gap between
      // pennants opens a lane to the low sun as the fighters circle.
      if(j===0&&k===13)continue;
      const h=(p[1]+q[1])*.5;
      const centre=(p[0]+q[0])*.5;
      const c=[0xdc713f,buff,0x167e86,0x89273c,0xe39f42][(k+j)%5];
      cloth.surface(6,9,(u,v)=>{
        // Taper waviness with the width of the cloth. Leave a narrow hem
        // at the tip so a folded pennant never doubles back on itself.
        const hem=.025+.975*v;
        const breadth=(u-.5)*.391*hem;
        const fold=.019*hem*(1-v)*Math.sin(u*15+v*3+k);
        wind.push(1-v,Math.sin(k*.83+j*2.12)*1.94);
        return [centre+breadth+(.069+.037*Math.sin(k))*(1-v),h-(wet?.31:.275)*(1-v)+(q[1]-p[1])*v*(u-.5)*.89+.6*fold,
          -5.28+fold+(1-v)*.14,c,(u===0||u===1?.52:.76)+.24*v];
      });
    }
  }
  return new Float32BufferAttribute(wind,2);
}

export function stands(scene:Scene,surface:Surfaces,eye:Vector3) {
  const bulbs:Point[]=[];
  const wood=new Shop(surface.quay,.006).tile(2),metal=new Shop(surface.quay,.005).tile(0),glass=new Shop(),cloth=new Shop(surface.quay).tile(2);
  rakedDeck(wood,metal);
  const weights=rigging(metal,glass,cloth,bulbs,surface.wet);
  wood.finish(scene,"Creosote piles and slatted seats",.87);
  metal.finish(scene,"Steel risers, battens and floodlight trusses",.758,.169);
  const bulbsMesh=glass.finish(scene,"Tungsten bulbs",0,0,false);
  bulbsMesh.material.color.multiplyScalar(1.43);
  const flags=cloth.finish(scene,"Signal pennants",.96);
  flags.geometry.setAttribute("flagWind",weights);
  const gust={value:0};
  flags.material.customProgramCacheKey=()=>"pier-nine-signal-flags";
  flags.material.onBeforeCompile=shader=>{
    shader.uniforms.pierWind=gust;
    shader.vertexShader="uniform float pierWind; attribute vec2 flagWind;\n"+shader.vertexShader
      .replace("#include <begin_vertex>",`
        #include <begin_vertex>
        float w=flagWind.x;
        float wave=sin(pierWind+position.x*.81+position.z*.51+flagWind.y*.45);
        float ripple=sin(2.43*pierWind+4.27*w+flagWind.y);
        transformed.xz+=w*w*vec2(.049*wave,.081*wave+.026*ripple);
        transformed.y+=w*(.026*wave+.007*ripple);
      `);
  };
  const crowd=gallery(scene,surface,eye);
  glints(scene,bulbs,.54);
  return (t:number,cheer:number,centre:number,cue?:SpectatorCue,age?:number)=>{
    crowd(t,cheer,centre,cue,age);
    gust.value=t*(surface.wet?4.06:2.87);
  };
}
