import type { Scene } from "three";
import { Shop, type Point, mix } from "./fabrication";

const steel=0x5e7b75,copper=0xb0653e,iron=0x362f36,bolt=0xbab19b,glass=0x3a3941;
const timber=0x5c433a,black=0x211e23;

export function crane(scene:Scene,shop:Shop,lights:Shop,signals:Point[],x:number,z:number,yaw:number,base:number) {
  shop.origin([x,base,z],yaw).tile(2);
  lights.origin([x,base,z],yaw);

  // A few feet of working quay with rubbing piles and a cast bearing race.
  shop.timber(0,1.11,0,6.43,.53,6.04,timber);
  for(const s of [-1,1]){
    for(const dir of [-1,1]){
      const a=2.96*s,b=2.86*dir;
      shop.spar([a,-2,b],[a,1.97,b],.193,timber,8,.172);
      for(const y of [.95,1.58])shop.spar([a,y,b],[a,y+.13,b],.21,black,8);
      shop.spar([a,1.98,b],[a,2.18,b],.064,iron,6);
    }
    const d=1.35*s;
    for(const side of [-1,1]){
      const a=1.72*side,b=.79*side;
      shop.spar([a,1.26,d],[b,5.54,s*.87],.231,steel,5,.322);
      shop.spar([a,1.26,d+s*.174],[b,5.54,s*1.087],.092,iron,5);
      shop.spar([a,1.41,d],[b,1.41,d],.146,iron,5);
      shop.timber(a,1.49,d,.86,.21,.81,steel);
    }
    shop.spar([-1.48,2.5,d*.91],[1.48,2.5,d*.91],.128,steel,5);
    shop.spar([-1.62,1.65,d*.98],[1.34,2.51,d*.91],.064,iron,5);
    shop.spar([1.57,1.58,d*.98],[-1.36,2.51,d*.91],.064,iron,5);
    shop.spar([.81,5.34,d*.65],[.81,5.34,-d*.65],.163,iron,6);
  }
  shop.turn(0,5.29,0,[[0,1.44,1.44],[.18,1.55,1.55],[.31,1.48,1.48]],iron,16);
  shop.timber(-.63,5.74,0,4.81,.38,2.88,steel);
  shop.timber(-.63,5.99,0,4.88,.11,2.94,iron);
  for(const s of [-1,1]){
    const d=1.41*s;
    for(let i=-5;i<=3;i++){
      const a=i*.53;
      shop.spar([a,6.04,d],[a,6.77,d],.034,iron,5);
      shop.spar([a,5.72,d],[a,5.72,1.52*s],.051,bolt,5);
    }
    for(const h of [6.36,6.81])shop.spar([-2.94,h,d],[1.64,h,d],.038,iron,5);
    shop.spar([-2.9,6.8,d],[-2.9,6.8,0],.04,iron,5);
    shop.spar([-1.64,1.28,.21*s],[-.61,5.51,.21*s],.036,iron,6);
  }
  for(let i=0;i<16;i++){
    const y=i*.254;
    shop.spar([-1.64+y*.243,1.28+y,-.2],[-1.64+y*.243,1.28+y,.2],.032,bolt,5);
  }
  // Glazed operator cabin, weather lip, copper louvres, lamps, cables.
  shop.timber(-1.52,6.98,0,2.45,1.93,2.07,copper);
  shop.timber(-1.52,7.25,0,2.48,.84,2.11,iron);
  shop.timber(-1.52,8.02,0,2.7,.16,2.3,iron);
  shop.timber(-1.52,7.93,0,2.76,.066,2.42,copper);
  shop.spar([-2.44,8.09,0],[-2.44,8.71,0],.177,iron,8,.134);
  shop.spar([-2.44,8.69,0],[-2.44,8.76,0],.192,black,8);
  for(let i=-1;i<=1;i++){
    const d=i*.615;
    shop.timber(-2.785,7.26,d,.066,.908,.597,copper);
    shop.timber(-2.826,7.26,d,.052,.749,.51,glass);
    if(i===1)lights.timber(-2.86,7.549,d,.029,.134,.499,0xd37839);
    shop.spar([-2.86,7.27,d-.249],[-2.86,7.27,d+.249],.023,iron,5);
  }
  for(let i=0;i<5;i++)shop.timber(-2.753,6.216+.099*i,0,.107,.048,1.44,iron);
  shop.spar([-2.961,6.68,-1.389],[-2.961,6.68,1.389],.037,iron,6);
  for(const d of [-1.32,0,1.32])shop.spar([-2.961,6.013,d],[-2.961,6.81,d],.04,iron,6);
  for(const s of [-1,1]){
    const d=s*1.086;
    for(let i=0;i<4;i++){
      const a=-2.39+i*.575;
      shop.timber(a,7.25,d,.497,.676,.057,glass);
      (i===3?lights:shop).timber(a,7.43,d+s*.032,.475,.183,.033,i===3?0xce8953:0x826456);
      shop.timber(a-.278,7.25,d,.068,1.32,.097,copper);
    }
    for(let j=0;j<4;j++)shop.timber(-2.19,6.32+.092*j,d,.81,.047,.07,iron);
    for(let j=0;j<3;j++)shop.timber(-.278,7.24,s*(.16+.32*j),.068,.69,.267,glass);
    shop.spar([-.22,6.91,d],[-.22,6.91,1.22*s],.133,iron,9);
    lights.spar([-.22,6.91,1.22*s],[-.22,6.91,1.27*s],.104,0xffcd6d,9);
    signals.push([x-.22*Math.cos(yaw)+1.33*s*Math.sin(yaw),base+6.91,
      z+.22*Math.sin(yaw)+1.33*s*Math.cos(yaw)]);
  }
  // A tapered angle-iron lattice with rear stay, counterweight, twin sheaves
  // and the live fall running vertically to a three-part hook block.
  for(const s of [-1,1]){
    const d=s*.52;
    const boom=(t:number,top:boolean):Point=>[
      mix(top?.032:.92,7.41,t),mix(top?7.02:6.14,top?13.59:13.37,t),d*(1-.38*t),
    ];
    shop.spar([-1.77,8.04,d],[-.23,10.51,d],.146,steel,6);
    shop.spar([.77,6.09,d],[-.23,10.51,d],.164,steel,6);
    shop.spar([-.23,10.51,d],boom(1,true),.041,black,5);
    shop.spar([-.23,10.51,d],boom(.61,true),.045,iron,5);
    shop.spar([-.23,10.51,d],[-2.93,6.19,d],.059,iron,5);
    shop.spar([.31,6.66,d],[.31,6.66,s*1.01],.35,iron,10);
    shop.spar([.31,6.66,s*1.01],[.31,6.66,s*1.13],.164,copper,9);
    shop.spar(boom(0,true),boom(1,true),.135,copper,6,.083);
    shop.spar(boom(0,false),boom(1,false),.139,copper,6,.098);
    for(let i=0;i<12;i++){
      const a=boom(i/12,i%2===0),b=boom((i+1)/12,i%2===1);
      shop.spar(a,b,.067,copper,5);
      shop.spar(a,[a[0],a[1],-a[2]],.054,iron,5);
    }
    for(const [a,b] of [[-.23,10.51],[7.4,13.46]]){
      shop.spar([a,b,0],[a,b,d],.251,iron,12);
      shop.spar([a,b,d],[a,b,d*1.08],.108,copper,8);
    }
  }
  lights.spar([7.4,13.72,0],[7.4,13.91,0],.104,0xf6572e,7);
  shop.origin();lights.origin();
  const tackle=new Shop();
  for(const s of [-1,1])
    tackle.spar([.134*s,0,0],[.067*s,-5.2,0],.028,black,5);
  tackle.turn(0,-5.46,0,[[-.12,.082,.069],[.12,.252,.157],[.46,.164,.126]],0x985626,8);
  tackle.spar([0,-5.55,0],[0,-5.74,0],.057,iron,5);
  tackle.spar([0,-5.74,0],[.14,-5.81,0],.055,iron,5);
  tackle.spar([.14,-5.81,0],[.22,-5.64,0],.046,iron,5,.022);
  const block=tackle.finish(scene,"Twin sheaves and cargo hook",.73,.23);
  block.position.set(x+7.4*Math.cos(yaw),base+13.46,z-7.4*Math.sin(yaw));
  block.rotation.order="YXZ";
  return (t:number)=>{
    // A free 5.3 m fall has a natural period of about 4.6 seconds.
    const a=1.36*t+x;
    block.rotation.set(.021*Math.sin(a),yaw,.039*Math.cos(a+.22*Math.sin(t*.53)));
  };
}
