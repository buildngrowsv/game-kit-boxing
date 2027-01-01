import { Shop, type Point, sequence } from "./fabrication";

const iron=0x272938,brass=0xb58655,timber=0x5b4035;
const freight=[0x583028,0x5e4847,0x243744,0x744031,0x334545];

function bollard(shop:Shop,x:number,y:number,z:number){
  shop.turn(x,y,z,[[0,.244,.244],[.116,.235,.235],[.124,.125,.125],[.341,.144,.144],
    [.382,.192,.188],[.434,.172,.178]],iron,9);
  for(let j=0;j<4;j++)shop.spar([x,y+.127+j*.042,z],[x,y+.168+j*.042,z],.157,brass,9);
}

function freightBox(shop:Shop,x:number,y:number,z:number,paint:number){
  shop.timber(x,y+.94,z,4.7,1.88,1.9,paint);
  for(const s of [-1,1]){
    const side=x+s*2.35,front=z+.97;
    shop.timber(side,y+.94,z,.11,1.96,1.99,iron);
    shop.timber(x,y+.93+s*.935,z,4.84,.09,1.98,iron);
    for(let j=0;j<8;j++){
      const a=x+s*(.178+.27*j);
      shop.timber(a,y+.938,front,.081,1.82,.095,paint);
    }
    for(const t of [-1,1])shop.spar([side+.063*s,y+.11,z+t*.47],[side+.063*s,y+1.86,z+t*.47],.039,brass,5);
  }
}

/** The warehouse apron continues underneath the gantries. Two freight piers
 * flank the entrance instead of running a solid wall across the tideway. */
export function quays(shop:Shop,lights:Shop,signals:Point[]){
  const rand=sequence(17118);
  const sites:[Point,number,number][]=[
    [[0,-1.21,15.6],Math.PI,10],
    [[30,-1.64,16.38],-Math.PI*.5,3],
    [[42,-1.35,-34.93],-Math.PI*.5,3],
    [[-36.52,-1.54,-44.1],.19,3],
    [[-33.4,-1.49,10.9],Math.PI*.5,4],
  ];
  sites.forEach(([at,angle,count],site)=>{
    const width=count*5.21;
    for(const bank of [shop,lights])bank.origin(at,angle);
    const deck=site===0;
    const front=deck?4.59:3.4;
    shop.timber(0,-.57,0,width,1.14,front*2,0x4c403e);
    shop.timber(0,-.092,front,width,.187,.212,timber);
    if(deck){
      for(let i=0;i<19;i++){
        const z=front-.15-i*.286;
        for(let j=0;j<6;j++){
          const x=width*(j/6-.5);
          shop.panel([x,.011,z],[x+width/6,.011,z],[x+width/6,.011,z-.275],
            [x,.011,z-.275],[0x4c443d,0x4a3734,0x52413a,0x624c45][(i*17+j*3)%4],.83);
        }
      }
    }
    for(let j=0;j<=count;j++){
      const x=j*5.21-width/2;
      const y=.077+rand()*.18,z=front+.144;
      shop.spar([x,-2.5,z],[x,y,z],.171,timber,8,.161);
      for(const h of [-.39,y-.154])shop.spar([x,h,z],[x,h+.097,z],.184,iron,8);
      if(j===count)continue;
      const d=x+2.61;
      if(j%2===0){
        bollard(shop,d,0,front-.36);
        for(const s of [-1,1]){
          const at=(i:number):Point=>{
            const t=i*.25;
            return [d+t*s*2.604,.24-.93*t*(1-t)-.11*t,front-.31+t*.42];
          };
          for(let i=0;i<4;i++)shop.spar(at(i),at(i+1),.031,0x9b754b,6);
        }
        const height=deck?2.36:1.23+rand();
        shop.spar([x,0,front-.24],[x,height,front-.24],.051,iron,7,.039);
        shop.spar([x,height,front-.24],[x,height,front+.33],.039,iron,6);
        shop.turn(x,height,front+.33,[[-.091,.163,.163],[.072,.061,.061]],iron,8);
        lights.spar([x,height-.23,front+.33],[x,height-.086,front+.33],.089,0xffbe67,8);
        signals.push([at[0]+x*Math.cos(angle)+(front+.33)*Math.sin(angle),at[1]+height-.138,
          at[2]+(front+.33)*Math.cos(angle)-x*Math.sin(angle)]);
      }
      if(deck){
        if(j%3===0){
          for(const s of [-1,1])shop.spar([d+s*.34,-1.46,z+.051],[d+s*.34,.277,z+.051],.049,iron,7);
          for(let r=0;r<6;r++){
            const y=.103-r*.239;
            shop.spar([d-.34,y,z+.052],[d+.34,y,z+.052],.041,iron,6);
          }
        }
        const n=Math.floor(4*rand());
        for(let k=0;k<n;k++){
          const a=d-.68+k*.842,b=front-1.27-rand()*.664;
          shop.turn(a-.113,.015,b-.068,[[0,.561,.425],[.003,.534,.418]],0x211b23,11);
          shop.turn(a,0,b,[[0,.354,.354],[.34,.402,.402],[.78,.398,.398],[1.02,.341,.341]],0x785849,10);
          for(const h of [.061,.415,.874])shop.spar([a,h,b],[a,h+.068,b],h===.415?.419:.378,iron,10);
          shop.spar([a+.133,1.019,b],[a+.133,1.041,b],.064,iron,8);
        }
      }else{
        const n=site===3?1:1+Math.floor(2.89*rand());
        for(let tier=0;tier<n;tier++)
          freightBox(shop,d,tier*1.962,rand()*.46-.23,freight[Math.floor(rand()*freight.length)]);
      }
    }
  });
  shop.origin();lights.origin();
}
