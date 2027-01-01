import { Group, type Scene } from "three";
import { type Point, Shop, TAU, mix } from "./fabrication";
import type { Surfaces } from "./surfaces";

const red=0x803a2b,green=0x255761,blue=0x253448;
const iron=0x35313a,buff=0xcab296,gold=0xc5905b,black=0x1e1b24;

function tyre(shop:Shop,x:number,y:number,z:number,side:number,life=false) {
  const radius=life?.193:.237;
  shop.surface(6,13,(u,v)=>{
    const a=TAU*u,b=TAU*v;
    const r=radius+.053*Math.cos(b);
    return [x+r*Math.cos(a),y+r*Math.sin(a),z+side*.072*Math.sin(b),
      life?(Math.cos(a*4)>.1?buff:red):black,.74+.24*Math.sin(a)];
  });
}

/** Two screw tugs and a smaller yard launch. Profiles are cut across
 * the keel, with separate strakes, a raked stem and a transom stern. */
export function launch(scene:Scene,surface:Surfaces,x:number,z:number,yaw:number,kind:number) {
  const group=new Group();
  group.name=kind===1?"Channel tug":"Harbour pilot";
  group.rotation.y=yaw;
  group.scale.setScalar([1.19,1.57,.85][kind]);
  scene.add(group);
  const shop=new Shop(surface.quay,.0029).tile(2),lamps=new Shop();
  const tug=kind===1;
  const mast=[6.74,4.832,4.29][kind];
  const paint=[red,blue,green][kind];
  const widths=[.66,.93,1.09,1.16,1.19,1.18,1.14,1.08,.926,.71,.392,.03];
  const last=widths.length-1;
  function strake(i:number,s:number,j:number):Point{
    const t=i/last;
    const y=.13*(1-t)**4+(tug?.953:.35)*t**4;
    return [
      mix(-3.72,3.72,t)-.48*t**6*(1-j/6),
      y+[-.68,-.031,.18,.68,.756,.914,.975][j],
      s*widths[i]*[.58,.87,.97,1.04,1.04,1,1.038][j]*(tug?1.19:1),
    ];
  }
  const bands=[iron,red,tug?blue:0x4b2a29,black,paint,iron];
  for(let i=0;i<last;i++){
    shop.panel(strake(i,-1,4),strake(i+1,-1,4),strake(i+1,1,4),strake(i,1,4),0x533e32);
    for(const s of [-1,1])for(let j=0;j<6;j++){
      shop.panel(strake(i,s,j),strake(i+1,s,j),strake(i+1,s,j+1),strake(i,s,j+1),bands[j],.81);
    }
  }
  for(const i of [0,last])for(let j=0;j<6;j++)
    shop.panel(strake(i,-1,j),strake(i,1,j),strake(i,1,j+1),strake(i,-1,j+1),bands[j]);
  for(const s of [-1,1]){
    for(let i=0;i<last;i++){
      const [a,b,c]=strake(i,s,6),[d,e,f]=strake(i+1,s,6);
      shop.spar([a,b,c],[a,b+.327,c],.027,iron,5);
      shop.spar([a,b+.327,c],[d,e+.327,f],.023,iron,5);
      if(i%3===1){
        shop.spar([a-.09,b+.19,c],[a+.035,b-.314,c+s*.124],.027,gold,5);
        tyre(shop,a+.026,b-.354,c+s*.125,s);
      }
    }
    for(const i of [7,8,9]){
      const [a,b,c]=strake(i,s,3);
      shop.spar([a,b-.119,c],[a,b-.119,c+s*.06],.063,black,7);
    }
  }
  const h=tug?.692:0;
  const roof=2.09+h;
  shop.timber(-.53,1.052+h*.5,0,3.76,.57+h,1.81,tug?green:buff);
  shop.timber(-.53,1.371+h,0,3.93,.118,1.91,iron);
  shop.timber(-.52,1.742+h,0,2.76,.71,1.69,0x45404a);
  shop.timber(-.52,roof,0,3.04,.126,2.02,tug?buff:iron);
  shop.timber(-.52,roof+.079,0,2.8,.064,1.86,0x70524a);
  for(const s of [-1,1]){
    const d=s*.861;
    for(let j=0;j<5;j++){
      const a=-1.624+.55*j;
      const lit=j===3||j===4&&tug||j===1&&!tug;
      (lit?lamps:shop).timber(a,1.768+h,d,.399,.36,.049,lit?(j===3?0xffc16f:0xaa6f42):0x393947);
      shop.timber(a,1.782+h,s*.893,.367,.038,.024,iron);
      shop.timber(a-.252,1.741+h,s*.891,.098,.642,.085,buff);
      shop.spar([a,1.14,d],[a,1.14,s*.925],.101,gold,8);
      shop.spar([a,1.14,s*.924],[a,1.14,s*.941],.073,black,8);
    }
    shop.timber(.82,1.72+h,s*.883,.106,.632,.087,buff);
    shop.spar([.85,1.432+h,d],[.937,2.069+h,d],.053,buff,5);
    for(const i of [0,1]){
      const c=s*(.204+.397*i);
      (i===0?shop:lamps).timber(.87,1.76+h,c,.054,.394,.298,i===0?0x61554a:0xffb159);
      shop.spar([.876,1.42+h,c+.184*s],[.894,2.044+h,c+.184*s],.043,buff,5);
    }
    shop.spar([.93,1.55+h,s*.691],[1.04,1.55+h,s*.691],.112,gold,9);
    lamps.spar([1.04,1.55+h,s*.691],[1.079,1.55+h,s*.691],.084,0xffcc85,9);
    tyre(shop,-1.64,1.248,d+s*.177,s,true);
    shop.spar([1.263,3.866+h,s*.69],[-2.989,1.11,s*.756],.019,black,5);
    shop.spar([1.263,3.866+h,s*.69],[3.35,1.376,s*.219],.017,black,5);
    shop.spar([.48,roof,s*.8],[.48,roof+.262,s*.8],.041,iron,7);
    lamps.spar([.48,roof+.252,s*.8],[.48,roof+.372,s*.8],.072,s<0?0xff572d:0xb4f5ab,8);
    for(const a of [-2.96,2.43]){
      shop.spar([a,.76,s*.46],[a,1.16,s*.46],.093,iron,7);
      shop.spar([a,1.111,s*.46],[a,1.19,s*.46],.121,gold,8);
    }
  }
  shop.spar([-1.41,roof+.069,0],[-1.6,roof+.93,0],.271,black,12,.212);
  shop.spar([-1.536,roof+.633,0],[-1.573,roof+.811,0],.241,red,12,.236);
  shop.spar([-1.601,roof+.889,0],[-1.623,roof+.977,0],.244,iron,12);
  shop.spar([-.731,roof,0],[-.731,roof+.623,0],.066,buff,8);
  shop.spar([-.731,roof+.518,-.41],[-.731,roof+.518,.41],.071,buff,8);
  shop.spar([-1.97,1.31,0],[-2.016,roof+.59,0],.043,iron,5);
  shop.spar([1.264,.782,0],[1.264,mast+h,0],.069,iron,8,.048);
  shop.spar([1.264,3.866+h,-.77],[1.264,3.866+h,.77],.04,iron,6);
  shop.spar([1.264,mast-.53+h,-.432],[1.264,mast-.53+h,.432],.038,iron,6);
  if(tug){
    for(const s of [-1,1]){
      const a=1.264,k=4.341;
      shop.spar([a,k-.23,0],[a,k,.794*s],.039,iron,6);
      shop.spar([a,k,0],[a,k,.794*s],.047,iron,6);
      shop.spar([a,k,.764*s],[a,k+.107,.764*s],.084,black,7);
      lamps.spar([a,k+.099,.764*s],[a,k+.225,.764*s],.09,0xffa453,8);
      shop.spar([a,3.438,0],[-1.94,2.897,.817*s],.032,black,5);
      shop.spar([-1.94,roof,.817*s],[-1.94,2.912,.817*s],.026,buff,5);
    }
  }
  for(const i of [0,10]){
    shop.spar([1.264,mast-.146+h,0],strake(i,1,6),.018,black,5);
  }
  lamps.spar([1.264,mast-.018+h,0],[1.264,mast+.14+h,0],.077,0xffbf69,7);
  shop.finish(group,"Sheer, treads, stack and pilot house",.67,.13);
  lamps.finish(group,"Wheelhouse and running lights",0,0,false).material.color.multiplyScalar(2.48);
  return (t:number)=>{
    const drift=t*.112+z*.41;
    const heave=1.15*t+z*1.7;
    group.position.set(x+.5*Math.cos(drift),-2.595+.082*Math.sin(heave),z+.24*Math.cos(drift*1.16));
    group.rotation.x=.046*Math.sin(heave-.31);
    group.rotation.y=yaw+.037*Math.cos(drift*1.37);
    group.rotation.z=.024*Math.sin(.85*t+z*.57);
  };
}
