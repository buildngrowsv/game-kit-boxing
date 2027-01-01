import { Shop, type Point, sequence } from "./fabrication";

const iron=0x272837,oxide=0x924432,slate=0x37435a,pale=0xb18563;

/** Main span looks across the open tideway, behind the tugs. The two
 * catenaries are independently hung on wrought-iron portal frames. */
export function crossing(steel:Shop,lights:Shop) {
  const origin:Point=[-9,.92,-56];
  steel.tile(2).origin(origin,.106);
  lights.origin(origin,.106);
  const half=26.4,road=1.913;
  for(const x of [-half,half]){
    steel.turn(x,-4.11,0,[[0,2.88,3.89],[2.13,2.64,3.68],[2.65,1.62,3.03],[7.38,1.37,2.67]],slate,8);
    for(const z of [-road,road]){
      steel.timber(x,9.86,z,.839,13.72,.762,oxide);
      for(const s of [-1,1])steel.timber(x+s*.419,9.94,z,.134,13.88,.968,iron);
      for(const y of [3.32,6.97,10.34,13.45,16.58]){
        steel.timber(x,y,z,1.378,.28,1.22,oxide);
        for(const s of [-1,1])steel.spar([x+s*.41,y,z+.606],[x+s*.41,y,z+.745],.073,pale,6);
      }
      steel.turn(x,16.77,z,[[0,.61,.53],[.25,.48,.46],[.31,.29,.34]],oxide,9);
      lights.spar([x,17.08,z],[x,17.25,z],.09,0xff572b,7);
    }
    for(const y of [6.91,10.24,13.41]){
      for(const s of [-1,1])steel.spar([x,y,s*road],[x,y+3.36,-s*road],.157,iron,5);
      steel.timber(x,y,0,.87,.39,2*road,iron);
    }
  }
  steel.timber(0,4.57,0,164,.31,2*road,iron);
  for(const side of [-1,1]){
    const z=side*road;
    for(const y of [3.27,4.46,4.82,5.33]) steel.timber(0,y,z,164,y<5?.156:.094,.14,oxide);
    for(let i=-40;i<=40;i++){
      const x=i*2.02;
      steel.spar([x-1.01,3.26,z],[x+1.01,4.47,z],.072,iron,4);
      steel.spar([x+1.01,3.26,z],[x-1.01,4.47,z],.072,iron,4);
      steel.spar([x,4.67,z],[x,5.36,z],.047,iron,5);
      if(i%4===0){
        steel.spar([x,4.74,z],[x,5.91,z],.062,iron,6);
        lights.spar([x,5.89,z],[x,6.09,z],.091,0xffbe72,6);
      }
    }
    const height=(x:number)=>Math.abs(x)<half ?
      6.64+10.05*(x/half)**2 : 5.3+11.39*(1-(Math.abs(x)-half)/31.35)**2;
    for(let j=-35;j<35;j++) {
      const x=j*1.65,y=height(x);
      steel.spar([x,y,z],[x+1.65,height(x+1.65),z],.119,iron,6);
      if(Math.abs(j)!==16){
        // A continuous narrow strap retains its silhouette where many short
        // sections on the same plumb line would break up at a distance.
        const edge=side===1?.062:.048;
        steel.panel([x-edge,4.83,z],[x+edge,4.83,z],[x+edge,y,z],[x-edge,y,z],iron);
        steel.timber(x,y,z,.187,.24,.32,oxide);
      }
    }
  }
  steel.origin(); lights.origin();
}

function rooftop(shop:Shop,lights:Shop,x:number,h:number,z:number,kind:number) {
  if(kind===0){
    shop.timber(x,h+.54,z,1.89,1.08,2.44,iron);
    shop.timber(x,h+1.08,z,2.14,.24,2.67,slate);
    for(const s of [-1,1]){
      shop.spar([x+s*.422,h+1.14,z],[x+s*.422,h+1.61,z],.127,iron,6);
    }
  }else if(kind===1){
    shop.timber(x,h+.37,z,1.41,.74,2.14,slate);
    shop.spar([x-.49,h,z],[x-.49,h+2.73,z],.081,iron,5,.039);
    shop.spar([x-1.03,h+2.29,z],[x+.12,h+2.29,z],.043,iron,5);
  }else if(kind===2){
    shop.spar([x,h,z],[x,h+3.43,z],.346,oxide,8,.211);
    shop.spar([x,h+3.18,z],[x,h+3.51,z],.251,iron,8);
    lights.spar([x,h+3.5,z],[x,h+3.64,z],.11,0xff5327);
  }else{
    shop.timber(x,h+.206,z,2.21,.41,1.65,iron);
    for(const d of [-1,1])shop.spar([x+.56*d,h,z],[x+.56*d,h+1.19,z],.201,slate,6);
  }
}

function front(shop:Shop,lamps:Shop,rand:()=>number,x:number,z:number,w:number,h:number,c:number) {
  const d=z+2.53;
  shop.timber(x,(h-2.74)*.5,z,w,h+2.74,5,c);
  shop.timber(x,h,z,w+.116,.154,5.14,iron);
  for(const side of [-1,1]){
    const edge=x+side*(w/2-.172);
    shop.timber(edge,h*.5-.87,d,.15,h+1.85,.17,iron);
    shop.timber(edge,h-.314,d,.32,.16,.2,slate);
  }
  const n=Math.ceil(w/.731),pitch=(w-.54)/n;
  const light=[0xbd7c59,0xd89359,0x865444,0xe6ae72][Math.floor(4*rand())];
  for(let j=0;j<n;j++){
    const a=x+(j+.5-n/2)*pitch;
    const f=rand()>.57?.151:.097;
    const opening=.196+rand()*.103;
    if(h>2.4&&j%3===0)shop.timber(a+.268,(h-1.71)*.5,d,.102,h+1.75,.23,slate);
    for(let y=-1.1;y<h-.44;y+=.707){
      const lit=rand()<(y>3.2?.21:.41);
      const top=y+opening;
      (lit?lamps:shop).panel([a-f,y,d],[a+f,y,d],[a+f,top,d],[a-f,top,d],lit?light:0x252434,.42);
      if(lit&&z>-75&&Math.abs(x)<36){
        const transom=top-.071;
        shop.panel([a-f,transom,d+.021],[a+f,transom,d+.021],
          [a+f,transom+.028,d+.021],[a-f,transom+.028,d+.021],iron);
      }
    }
  }
  for(let y=.161;y<h-.61;y+=2.122)shop.timber(x,y,d,w+.05,.083,.195,iron);
  if(h>4.8){
    const roof=h+.76+rand()*.45;
    shop.timber(x,(h+roof)/2,z,w*.64,roof-h,3.94,c);
    shop.timber(x,roof,z,w*.67,.17,4.11,iron);
    return roof;
  }
  return h;
}

// Out beyond the trawler, the low goods railway follows the bend of the
// eastern seawall. Its overhead supply breaks up the grid of windows.
function goodsYard(shop:Shop,lamps:Shop,signals:Point[]){
  const random=sequence(1953);
  for(const [x,z,h,w] of [[-22.13,-79.6,8.832,3.738],[11.74,-82.2,8.116,3.42],[23.69,-75.3,7.316,4.12]]){
    const crown=front(shop,lamps,random,x,z,w,h,slate);
    const arch=x-.237;
    shop.timber(arch,crown+.538,z,1.25,1.09,2.274,iron);
    for(let i=-1;i<=1;i++){
      shop.spar([arch+i*.342,crown,z+1.158],[arch+i*.342,crown+1.27,z+1.158],.064,slate,6);
      lamps.timber(arch+i*.342,crown+.519,z+1.15,.181,.448,.033,0xb78358);
    }
    shop.spar([arch,crown+1.03,z],[arch,crown+1.881,z],.112,iron,6,.042);
    lamps.spar([arch,crown+1.88,z],[arch,crown+2.017,z],.089,0xfe512c,6);
  }
  for(const [x,z,top] of [[-16.8,-56,8.47],[15,-53,6.38],[16.2,-53,7.32]]){
    shop.spar([x,-2.76,z],[x,top,z],.487,0x54373c,10,.29);
    for(const y of [2.61,4.48,top-.35]){
      const r=.518-.189*(y+2.76)/(top+2.76);
      shop.spar([x,y,z],[x,y+.117,z],r,iron,10);
    }
    shop.spar([x,top-.12,z],[x,top+.163,z],.339,slate,10);
    lamps.spar([x,top+.15,z],[x,top+.265,z],.076,0xff4b2a,6);
  }
  const span=(j:number):Point=>[j*6.25,1.87+.231*Math.cos(j),-45.73-.073*j*j];
  for(let j=-6;j<=6;j++){
    const [x,y,z]=span(j);
    if(j!==6){
      const [a,b,d]=span(j+1);
      for(const h of [-.69,-1.024])shop.spar([x,h,z],[a,h,d],.121,iron,5);
      for(let k=0;k<4;k++){
        const p=(t:number):Point=>[x+t*(a-x),y+t*(b-y)-1.33*t*(1-t),z+t*(d-z)];
        shop.spar(p(k/4),p((k+1)/4),.024,iron,4);
      }
    }
    shop.spar([x,-2.89,z],[x,-.512,z],.216,0x483333,7);
    shop.spar([x,-.57,z],[x,y+.17,z],.076,iron,6,.044);
    shop.spar([x-.415,y-.141,z],[x+.415,y-.141,z],.051,iron,6);
    for(const s of [-1,1])shop.spar([x+s*.31,y-.15,z],[x+s*.31,y+.041,z],.076,slate,6);
    if(j%3!==0){
      shop.spar([x,-.09,z],[x,-.09,z+.283],.193,iron,7);
      lamps.spar([x,-.09,z+.28],[x,-.09,z+.347],.109,0xffb14a,8);
      signals.push([.414-z,-.09,x]);
    }
  }
}

// The warehouses stand behind a retaining wall, with timber fenders ahead
// of the stone and a run of lighter coping just above the spring tide.
function seawall(shop:Shop,depth:number){
  const z=10.04-depth;
  for(let i=-10;i<=10;i++){
    const x=i*9.24;
    const h=-1.64+.104*Math.sin(i*3.74);
    const edge=z+.471*Math.sin(1.45*i+.2);
    shop.timber(x,h-.58,edge-5.07,9.24,1.16,10.14,0x473941);
    shop.timber(x,h+.037,edge-.12,9.252,.128,.372,0x87725f);
    for(const q of [-3.465,-1.155,1.155,3.465]){
      const a=x+q;
      shop.spar([a,-2.97,edge+.092],[a,h+.18,edge+.092],.146,0x392a30,6);
      shop.spar([a,h+.074,edge+.092],[a,h+.151,edge+.092],.158,iron,6);
    }
    if(i%2===0){
      for(const s of [-1,1])
        shop.spar([x+s*.34,-2.87,edge+.11],[x+s*.34,h+.396,edge+.11],.053,slate,5);
      for(let k=0;k<5;k++){
        const step=h+.172-k*.289;
        shop.spar([x-.34,step,edge+.14],[x+.34,step,edge+.14],.051,slate,5);
      }
    }
  }
}

// The sightline from side camera to the sun threads under the main span.
// Keep the near pier low across this channel. The east approach has enough
// depth for two staggered rows of brick and iron freight houses.
export function shoreline(walls:Shop,lights:Shop,signals:Point[]){
  const rand=sequence(19119);
  const paint=[0x54435a,0x32425a,0x443f52,0x563937,0x382739];
  const pigment=()=>paint[Math.floor(rand()*paint.length)];
  for(const face of [0,1,3]){
    const yaw=face*Math.PI/2;
    for(const shop of [walls,lights])shop.origin([0,0,0],yaw);
    const north=face===0;
    const depth=north?107:57;
    walls.timber(0,-2.37,-depth,north?220:195,1.89,3.9,0x342d38);
    for(let x=-92;x<92;){
      const w=2.32+rand()**1.56*4.2;
      const z=-depth-5.36-rand()*11;
      const h=north?.37+rand()**1.47*3.14:1.19+rand()**1.54*8.7;
      const roof=front(walls,lights,rand,x,z,w,h,pigment());
      if(rand()<.46){
        const style=north?(rand()<.5?0:3):Math.floor(4*rand());
        rooftop(walls,lights,x+(rand()-.5)*1.35,roof,z,style);
      }
      x+=w*.88+.33*rand();
    }
    for(let i=-16;i<=16;i++){
      const x=i*5.88;
      const a=x+(rand()-.5)*1.53;
      const near=depth-1-rand()*6;
      const h=north?-.43+rand()**2*1.76:.47+rand()**2*3.46;
      const w=3.65+rand()*1.76;
      front(walls,lights,rand,a,-near,w,h,pigment());
      if(rand()<.53)rooftop(walls,lights,a+.26,h,-near,rand()<.24?1:3);
      if(Math.abs(x)>58&&!north)continue;
      const d=near-3.63;
      for(const s of [-1,1]){
        const px=x+s*2.39;
        walls.spar([px,-2.97,-d],[px,-1.07,-d],.166,0x3b303a,7);
        walls.spar([px,-1.24,-d],[px,-1.08,-d],.195,iron,7);
      }
      if(i%2===0 || rand()<.28){
        const y=(north?-.14:.36)+rand()*.63;
        const d1=d-.84;
        walls.spar([x,-2.91,-d1],[x,-.8,-d1],.21,0x3b303a,7);
        walls.spar([x,-.8,-d1],[x,y,-d1],.083,iron,7);
        walls.spar([x,y-.16,-d1],[x,y,-d1],.194,iron,7);
        lights.spar([x,y,-d1],[x,y+.29,-d1],.152,0xffc571,7);
        signals.push([x*Math.cos(yaw)-d1*Math.sin(yaw),y+.17,-x*Math.sin(yaw)-d1*Math.cos(yaw)]);
      }
    }
    if(!north)seawall(walls,depth);
    if(face===3)goodsYard(walls,lights,signals);
  }
  walls.origin(); lights.origin();
}
