import { glints } from "./storm";
import type { Surfaces } from "./surfaces";
import { Group, Scene } from "three";
import { type Point, sequence, Shop } from "./fabrication";
import { crossing, shoreline } from "./strait";
import { crane } from "./gantry";
import { launch } from "./launch";
import { quays } from "./quay";

const iron=0x293450,slate=0x344760,cream=0xdfc397,gold=0xffab42,coal=0x15203a;

function pumpingStation(shop:Shop,lights:Shop){
  for(const bank of [shop,lights])bank.origin([26.24,0,-29.91],2.49);
  shop.tile(1).timber(0,2.53,0,8.42,11.1,7.5,0xb5a394);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const x=-4.2+i*2.8,y=-2.64+j*2.65;
    shop.panel([x,y,-3.79],[x+2.8,y,-3.79],[x+2.8,y+2.65,-3.79],[x,y+2.65,-3.79],0xb19c88,.83);
  }
  shop.tile(2);
  for(const x of [-4.06,-1.33,1.36,4.06])shop.timber(x,3.4,-3.91,.27,9.52,.51,0x482d2a);
  for(const y of [-.85,1.12,6.8,7.93])shop.timber(0,y,-3.95,8.59,.21,.5,0x5b4141);
  for(const x of [-2.73,0,2.73]){
    shop.timber(x,3.78,-3.82,1.75,4.64,.16,0x261e24);
    for(let i=-1;i<=1;i++)for(let j=0;j<6;j++){
      const a=x+i*.508,b=1.64+j*.674,c=0x343443;
      const warm=(j<3||x===0)&&!(i===-1&&j===2);
      const hue=x===0?(j<3?0xffae46:0xa76433):(j===1?0xde8a38:0x925134);
      (warm?lights:shop).panel([a-.218,b,-3.922],[a+.218,b,-3.922],[a+.218,b+.601,-3.922],
        [a-.218,b+.601,-3.922],warm?hue:c,.46);
    }
    for(let j=0;j<10;j++){
      const at=(t:number):Point=>[x+.858*Math.cos(t*.314),5.694+.638*Math.sin(t*.314),-3.977];
      shop.spar(at(j),at(j+1),.087,0x533836,5);
    }
    shop.timber(x,1.528,-3.911,1.94,.129,.642,slate);
  }
  shop.timber(0,8.02,0,8.95,.23,8.04,iron);
  for(const s of [-1,1]){
    shop.panel([4.38*s,8.14,-4],[4.38*s,8.14,4],[0,9.29,4],[0,9.29,-4],slate);
    shop.panel([4.35*s,8.113,-3.76],[0,8.113,-3.76],[0,9.296,-3.76],[.14*s,9.242,-3.76],0x5c3930);
    shop.spar([4.34*s,8.163,-4],[0,9.313,-4],.117,0x231e24,7);
  }
  shop.spar([-2.97,7.54,1.1],[-2.97,12.18,1.1],.579,0x6e3d31,12,.449);
  shop.spar([-2.97,11.87,1.1],[-2.97,12.24,1.1],.541,iron,12);
  shop.timber(0,1.02,-4.46,9.02,.147,1.76,iron);
  for(let i=-5;i<=5;i++){
    shop.spar([i*.861,1.08,-5.22],[i*.861,1.922,-5.22],.032,iron,6);
    if(i%2===0)shop.spar([i*.861,.182,-3.8],[i*.861,1.017,-5.27],.086,slate,6);
  }
  for(const y of [1.53,1.922])shop.spar([-4.3,y,-5.22],[4.3,y,-5.22],.032,iron,5);
  shop.origin();lights.origin();
}

function warehouses(shop:Shop,lights:Shop) {
  const rand=sequence(948);
  pumpingStation(shop,lights);
  for(let i=-5;i<=4;i++){
    const x=i*7.2,z=19+rand()*8,h=2+rand()*5;
    const colour=[0x70454b,0x29455a,0x844435,0x36465b][Math.floor(rand()*4)];
    shop.tile(1);
    shop.timber(x,(h-3)/2,z,7.05,h+3,8.5,0xbea99b);
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      const l=x-3.515+col*2.345,b=-2.5+(h+2.5)*row/3,t=b+(h+2.5)/3;
      shop.panel([l,b,z-4.26],[l+2.345,b,z-4.26],[l+2.345,t,z-4.26],[l,t,z-4.26],0xb6a69e,.75);
    }
    shop.tile(2);
    shop.timber(x,h-.09,z-4.35,7.1,.2,.23,iron);
    // Open attic louvres beneath the ridge. Set each slat on the outside
    // of the gable so the wet black gaps are visible from the red post.
    shop.timber(x,h+.76,z-4.31,1.29,.8,.061,coal);
    for(let n=0;n<6;n++){
      const base=h+.42+n*.126;
      shop.panel([x-.64,base,z-4.415],[x+.64,base,z-4.415],
        [x+.64,base+.075,z-4.35],[x-.64,base+.075,z-4.35],slate);
    }
    for(const dx of [-.665,.665])shop.timber(x+dx,h+.76,z-4.35,.071,.89,.183,iron);
    for(const q of [-2.98,2.98])shop.spar([x+q,-2.4,z-4.47],[x+q,h,z-4.47],.058,slate,7);
    shop.spar([x-3.51,h-.26,z-4.43],[x+3.51,h-.26,z-4.43],.047,slate,7);
    for(const side of [-1,1]){
      const a=x+side*3.64;
      shop.panel([a,h,z-4.41],[a,h,z+4.4],[x,h+1.95,z+4.4],[x,h+1.95,z-4.41],slate);
      for(const offset of [-3.95,-2.59,-1.23,.13,1.49,2.85,4.21])
        shop.spar([a,h+.044,z+offset],[x,h+1.995,z+offset],.042,iron,5);
      shop.spar([a,h,z-4.41],[x,h+1.97,z-4.41],.122,iron,5);
      shop.spar([x+side*.45,h+.26,z-4.33],[a-side*.79,h+.26,z-4.33],.069,iron,5);
      shop.spar([x+side*.71,h+.26,z-4.33],[x+side*1.53,h+1.12,z-4.33],.061,iron,5);
      // The gable ends at a short ridge cap. Both triangles must have
      // area, including the reverse view above the eastern signal flags.
      shop.panel([x,h-.03,z-4.25],[a,h,z-4.25],[x+.098*side,h+1.875,z-4.25],[x,h+1.925,z-4.25],colour);
      shop.timber(x+side*3.29,(h-3)/2,z-4.29,.23,h+3,.18,iron);
    }
    for(let j=0;j<6;j++){
      const w=x-2.51+j*1.01;
      for(let y=h-1.1;y>-.85;y-=2.02){
        const lit=rand()<.39;
        shop.timber(w,y,z-4.277,.904,1.41,.04,coal);
        const hue=lit?(rand()<.43?0xe09947:0x925838):0x505761;
        (lit?lights:shop).panel([w-.377,y-.622,z-4.329],[w+.377,y-.622,z-4.329],
          [w+.377,y+.622,z-4.329],[w-.377,y+.622,z-4.329],hue,.47);
        for(const side of [-1,1])shop.timber(w+side*.394,y,z-4.35,.054,1.29,.148,slate);
        for(let j=0;j<6;j++){
          const a=j*Math.PI/6;
          shop.spar([w+.414*Math.cos(a),y+.54+.238*Math.sin(a),z-4.36],
            [w+.414*Math.cos(a+Math.PI/6),y+.54+.238*Math.sin(a+Math.PI/6),z-4.36],.058,0x9b8071,5);
        }
        shop.timber(w,y,z-4.34,.84,.081,.067,iron);
        shop.timber(w,y,z-4.34,.053,1.32,.063,iron);
        shop.timber(w,y-.69,z-4.32,.93,.089,.12,slate);
      }
    }
    if(rand()>.31) {
      const pipe=h+3.78+rand()*3.1;
      shop.spar([x+2.1,h,z+.3],[x+2.1,pipe,z+.3],.48,colour,12,.32);
      shop.spar([x+2.1,pipe-.28,z+.3],[x+2.1,pipe,z+.3],.4,coal,12);
    }
  }
  shop.tile(2).origin(); lights.origin();
}

function gulls(scene:Scene) {
  return Array.from({length:4},(_,i)=>{
    const bird=new Group(),shop=new Shop();
    shop.turn(0,0,0,[[-.043,.125,.031],[0,.196,.058],[.045,.115,.031]],cream,8);
    shop.spar([.082,0,0],[.253,.031,0],.046,cream,7,.024);
    shop.spar([.235,.031,0],[.31,.024,0],.02,gold,5,.003);
    shop.finish(bird,"Gull");
    const wings=[-1,1].map(s=>{
      shop.panel([-.134,0,0],[.106,0,0],[.085,.13,.27*s],[-.057,.106,.29*s],cream);
      shop.panel([-.057,.106,.29*s],[.085,.13,.27*s],[-.025,.087,.475*s],[-.11,.076,.47*s],cream);
      shop.panel([-.11,.076,.47*s],[-.025,.087,.475*s],[-.157,.041,.622*s],[-.16,.04,.62*s],iron);
      return shop.finish(bird,"Primaries");
    });
    scene.add(bird);
    return (t:number)=>{
      const phi=t*(.096+.012*i)+i*.545+.43;
      bird.position.set((29+1.75*i)*Math.sin(phi),7.77+Math.sin(t*.56+i)+i*.67,-28*Math.cos(phi));
      bird.rotation.y=-phi;
      const flap=.48*Math.sin(t*6+i)*Math.max(0,Math.sin(t*1.8+i));
      wings[0].rotation.x=flap; wings[1].rotation.x=-flap;
    };
  });
}

export function harbour(scene:Scene,surface:Surfaces) {
  const steel=new Shop(surface.quay,.0032).tile(2),lamps=new Shop();
  const signals:Point[]=[];
  shoreline(steel,lamps,signals);
  crossing(steel,lamps);
  warehouses(steel,lamps);
  quays(steel,lamps,signals);
  const cranes=[
    crane(scene,steel,lamps,signals,16.51,-21.93,3.41,-3.08),
    crane(scene,steel,lamps,signals,23.81,-19.18,1.21,-3.47),
    crane(scene,steel,lamps,signals,21.79,12.81,1.63,-2.91),
    crane(scene,steel,lamps,signals,-19.4,-11.4,.52,-3.36),
  ];
  glints(scene,signals,2.06);
  const port=steel.finish(scene,"North passage • bridge, docks and gantries",.74,.17);
  const light=lamps.finish(scene,"Lanterns and windows",0,0,false);
  light.material.color.multiplyScalar(1.32);
  // Warm sodium lights cut through the mist farther than the masonry.
  // Keep the same sky colour and let distant windows fall off gradually.
  for(const material of [port.material,light.material]){
    const luminous=material===light.material;
    const prepare=material.onBeforeCompile;
    material.customProgramCacheKey=()=>luminous?"pier-night-watch":"pier-waterfront";
    material.onBeforeCompile=(shader,renderer)=>{
      prepare.call(material,shader,renderer);
      shader.vertexShader=shader.vertexShader.replace("#include <fog_vertex>",`
        #include <fog_vertex>
        #ifdef USE_FOG
          vFogDepth*=${luminous?".49":".67"};
        #endif
      `);
    };
  }
  const moving=[launch(scene,surface,-14.36,-41.2,-.24,0),
    launch(scene,surface,31.24,-17.96,-2.32,1),
    launch(scene,surface,-21.7,4.1,-.89,2),...cranes,...gulls(scene)];
  return (t:number)=>moving.forEach(update=>update(t));
}
