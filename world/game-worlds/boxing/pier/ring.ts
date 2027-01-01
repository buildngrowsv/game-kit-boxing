import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Scene, Vector3,
} from "three";
import type { Surfaces } from "./surfaces";
import type { FighterPose } from "../pose";
import { weatherCanvas } from "./storm";
import { Shop, TAU, saturate } from "./fabrication";

const trim = 0xeac68c;
const porcelain = 0xfeeac7;
const iron = 0x243047;
const ink = 0x0b1a32;
const span = 2.83;
const levels = [.42,.71,1,1.29];

/** The ring faces are independent so the camera can cross one without
 * dropping its opposite. Each strand has a braided cotton relief, a slack
 * midspan, tight ends and a travelling wave from a boxer's back. */
function strands(group:Group, face:number,surface:Surfaces) {
  const shop=new Shop(surface.quay,.0024).tile(2);
  const uniform=[0x143c60,porcelain,0x0b848a,0xbf3729];
  for(const [j,y] of levels.entries()){
    const colour=uniform[j];
    // One continuous sleeve. The soft helical ridge and the worn relief
    // winding share the same radial section, even as a rope deflects.
    const sag=(x:number)=>y-(.018+.0032*j)*(1-x*x/6.76);
    shop.surface(16,224,(u,v)=>{
      const x=-2.624+5.248*u;
      const theta=-TAU*v;
      const twist=theta*2-x*106;
      const chafe=.53+.24*Math.sin(39*x+theta)+.138*Math.sin(83*x-5*theta)+.09*Math.sin(24*x+3*theta);
      const r=.02135+.0012*Math.cos(twist)+.00107*Math.sin(4*theta+x*20.3)+.0005*Math.cos(172*x);
      const dye=chafe>.935?0xcaad85:colour;
      return [x,sag(x)+Math.cos(theta)*r,-span+Math.sin(theta)*r,dye,
        (.61+.36*chafe+.13*Math.sin(twist))*(.86+.126*Math.cos(theta))];
    });
    for(const a of [-2.19-.044*j,2.12+.061*j]){
      // Cotton tape tied on the diagonal. Worn ends catch the raking light.
      shop.surface(14,26,(u,v)=>{
        const t=-TAU*v;
        const x=a+.099*u+.012*Math.cos(t-1.8);
        const r=.0234+.0012*Math.sin(TAU*u*4-2.1*t)+.00053*Math.sin(7*t+u);
        return [x,sag(x)+r*Math.cos(t),-span+r*Math.sin(t),porcelain,
          .72+.21*Math.cos(4*TAU*u-2.1*t)-.159*Math.abs(2*u-1)];
      });
    }
    for(const side of [-1,1]){
      const x=side*2.59;
      shop.spar([x,y,-span],[side*2.76,y,-span],.0095,iron,8);
      shop.spar([x,y,-span],[side*2.68,y,-span],.028,trim,10,.021);
      for (let i=0;i<6;i++){
        const a=x-side*i*.018;
        shop.spar([a,y,-span],[a-side*.017,y,-span],.0235,i===4?iron:porcelain,10);
      }
    }
  }
  for(const x of [-1.52,1.52]){
    shop.timber(x,.84,-span,.050,.96,.042,porcelain);
    for(const h of levels){
      shop.timber(x,h-.011,-span,.062,.056,.049,iron);
      shop.spar([x,h-.011,-span+.022],[x,h-.011,-span+.028],.011,trim,8);
    }
  }
  const cords=shop.finish(group,"Four cotton ropes and separators",surface.wet?.31:.52);
  const attr=cords.geometry.getAttribute("position");
  const raw=attr.array.slice();
  const weights=new Float32Array(attr.count);
  const along=new Float32Array(attr.count);
  for(let i=0;i<attr.count;i++){
    const x=raw[i*3],y=raw[i*3+1];
    along[i]=saturate(1-x*x/6.55);
    weights[i]=along[i]*(.3+.7*saturate(y-.34));
  }
  const vertical=face%2===1;
  return (time:number,poses:FighterPose[])=>{
    // Select the fighter pressing this face in world space. Turning the
    // fight can put either back at any one of the four ropes.
    const side=face<2?-1:1;
    const normal=(p:FighterPose)=>side*(vertical?p.x:p.z);
    const p=normal(poses[0])>normal(poses[1])?poses[0]:poses[1];
    const depth=normal(p);
    const stretch=saturate((depth-2.32)/.31);
    const local=(vertical?side*p.z:-side*p.x);
    const load=saturate((depth-1.96)/.34);
    const offset=(p.wires?.[face]?.position??stretch*(.12+p.recoil*.092))*load;
    const kick=(p.wires?.[face]?.speed??0)*load;
    const wave=.0035*Math.sin(7*time+face)+stretch*.009*Math.sin(19*time);
    for(let i=0;i<attr.count;i++){
      const j=3*i;
      const pulse=kick*(1-along[i])*1.6;
      const d=Math.abs(raw[j]-local);
      const weight=load?weights[i]*(.41+.77/(1+d*d*2.7)):weights[i];
      attr.array[j+1]=raw[j+1]+wave*along[i]-(Math.abs(offset)*.21+pulse)*weight;
      attr.array[j+2]=raw[j+2]-(offset-pulse)*weight;
    }
    attr.needsUpdate=true;
  };
}

/** A turned steel stanchion, ferrules, eyelets, laces and a stuffed leather back. */
function corner(parent:Group,sx:number,sz:number,surface:Surfaces) {
  const col=sx===sz ? (sx<0?0x09827f:0xc4311e):0xeee0be;
  const shop=new Shop(surface.quay,.006).tile(2);
  shop.turn(0,0,0,[
    [-.17,.084,.084],[.04,.099,.099],[.06,.072,.072],[1.36,.072,.072],
    [1.38,.087,.087],[1.425,.087,.087],[1.46,.06,.06],[1.47,.01,.01],
  ],iron,20);
  for(const h of [.025,.074,.39,.68,.97,1.26,1.365]){
    shop.turn(0,h,0,[[0,.075,.075],[.01,.086,.086],[.029,.086,.086],[.034,.075,.075]],trim,16);
  }
  for(const y of levels){
    for(const dir of [-1,1]){
      shop.spar([0,y,0],[dir*.169,y,.151],.021,iron,9);
      shop.spar([dir*.074,y,.074],[dir*.138,y,.132],.034,trim,10);
    }
  }
  shop.turn(0,0,.145,[
    [.25,.12,.043],[.26,.179,.067],[.28,.19,.08],[.31,.19,.078],
    [.39,.188,.094],[.60,.18,.088],[.73,.195,.103],[.9,.187,.099],
    [1.10,.183,.099],[1.31,.192,.104],[1.36,.193,.089],[1.4,.158,.059],[1.406,.08,.038],
  ],col,48,.033);
  for (const sign of [-1,1]){
    const x=sign*.165;
    shop.spar([x,.292,.179],[x,1.37,.181],.0055,porcelain,7);
    for(let i=0;i<27;i++){
      const y=.31+i*.038;
      shop.spar([x,y,.186],[x,y+.020,.186],.0027,trim,5);
    }
    for(const y of [.32,.65,.97,1.29]){
      shop.spar([sign*.173,y,.13],[sign*.035,y+.06,.028],.011,ink);
      shop.spar([sign*.173,y+.06,.13],[sign*.035,y,.028],.011,porcelain);
    }
  }
  for(const h of [.338,1.31]){
    shop.turn(0,h,.145,[[0,.199,.109],[.009,.2,.11],[.017,.199,.109]],col,44);
    shop.turn(0,h+.002,.145,[[0,.201,.11],[.004,.201,.111]],ink,44);
    shop.turn(0,h+.011,.145,[[0,.201,.11],[.004,.201,.111]],trim,44);
  }
  const pad=shop.finish(parent,"Laced leather bolster",surface.wet?.29:.45,.055);
  pad.castShadow=true;
  pad.position.set(sx*span,0,sz*span);
  pad.rotation.y=Math.atan2(-sx,-sz);
  return pad;
}

function apron(face:Group) {
  const shop=new Shop();
  const half=3.18;
  for(let i=0;i<72;i++){
    const x=half*(i/36-1),z=-half-.012*Math.cos(i*1.4);
    const x1=x+half/36,z1=-half-.012*Math.cos((i+1)*1.4);
    const drop=-.97+.035*Math.cos(i*.5);
    shop.panel([x,drop,z],[x1,drop,z1],[x1,-.06,-half],[x,-.06,-half],ink,.42);
  }
  for(const [y,r,c] of [[-.032,.032,ink],[-.087,.018,porcelain],[-.131,.01,trim],[-.88,.019,trim]]){
    shop.spar([-half,y,-half],[half,y,-half],r,c,8);
  }
  for(let i=-12;i<=12;i++){
    const x=i*.25;
    shop.spar([x,-.06,-3.17],[x,-.06,-3.194],.012,trim,8);
    shop.spar([x,-.05,-3.18],[x,-.16,-3.194],.004,porcelain,6);
  }
  shop.finish(face,"Gathered navy skirting",.95);
}

/** The seconds bring in a damp towel at the bell. Two uneven tails share
 * a round crown over the top rope. Keep the blue woven stripes at a fixed
 * distance from the stitched edge as the pleats bunch around the rope. */
function towel(group:Group,surface:Surfaces){
  const terry=new Shop(surface.quay,.004).tile(2);
  const fold=(u:number,v:number,tuck=0):[number,number,number]=>{
    const a=(u-.5)*.334;
    const side=v<.5?-1:1;
    const t=Math.abs(v-.5)*2;
    const curl=Math.min(t/.108,1)*1.571;
    const hanging=Math.max(0,t-.108)/.892;
    const wave=Math.sin(23*u+1.33*Math.cos(5*u+3*t)+.94*t);
    const gather=Math.sin(42*u+2*t)+.55*Math.sin(54*u-2*t);
    const bunch=.009*wave+.0041*gather;
    const radius=.038+bunch+tuck;
    const length=(side>0?.362:.283)+.045*a+.009*Math.sin(u*9+.4)+.0061*gather;
    const x=-1.697+a*(1+.066*hanging)+.0116*wave*hanging-.025*hanging*hanging;
    const y=1.29-.0276*(1-x*x/6.76)+radius*Math.cos(curl)-hanging*length;
    const z=-span+side*(radius*Math.sin(curl)+hanging*(.026+.009*wave)+.011*hanging*hanging);
    return [x,y,z];
  };
  terry.surface(104,70,(u,v)=>{
    const distance=Math.min(v,1-v);
    const seam=distance<.026||u<.023||u>.977;
    const bar=(distance>.068&&distance<.117)||(distance>.14&&distance<.165);
    const dye=seam?0xd1b58e:bar?0x16475c:0xeee1c7;
    const shade=.74+.076*Math.cos(25*u+.7*v)+.049*Math.sin(96*u-3*v)+.09*Math.sin(71*v+73*u);
    return [...fold(u,v),dye,shade];
  });
  for(const edge of [0,1]){
    for(let i=0;i<76;i++){
      const u=(i+.25)/76;
      const [x,y,z]=fold(u,edge);
      const h=.009+.006*Math.cos(12*i)+.003*Math.sin(i*3);
      terry.spar([x,y,z],[x+.003*Math.sin(i*4),y-h,z+.002*Math.sin(i*5)],.0019,0xd4c3a1,5,.00078);
    }
    for(let i=0;i<66;i++){
      terry.spar(fold(edge,i/66,.0007),fold(edge,(i+1)/66,.0007),.0016,0xf8dfb5,5);
    }
  }
  const cloth=terry.finish(group,"Seconds • draped hand towel",.93);
  cloth.castShadow=cloth.receiveShadow=true;
  return cloth;
}

export function buildRing(scene: Scene,surface:Surfaces) {
  const group=new Group();
  group.name="Pier 9 • sailcloth and tensioned ropes";
  scene.add(group);
  const mat=new MeshStandardMaterial({color:0x24576b,roughness:surface.wet?.44:.91,side:DoubleSide});
  const glaze=weatherCanvas(mat,surface.wet);
  const deck=new Mesh(new PlaneGeometry(6.36,6.36),mat);
  deck.name="Swallow canvas";
  deck.rotation.x=-Math.PI/2;
  deck.receiveShadow=true;
  group.add(deck);
  if(surface.canvas){
    mat.color.setHex(surface.wet?0x7d9cba:0x9ac9fb);
    mat.map=surface.canvas;
    mat.bumpMap=surface.canvas;
    mat.bumpScale=surface.wet?.0034:.00062;
  }
  const cloth=towel(group,surface);
  const pads=[-1,1].flatMap(x=>[-1,1].map(z=>corner(group,x,z,surface)));
  const layers=[0,1,2,3].map(i=>{
    const post=new Group();
    group.add(post); post.rotation.y=i*Math.PI*.5;
    apron(post);
    const ropes=new Group();
    post.add(ropes);
    const wave=strands(ropes,i,surface);
    return {ropes,wave};
  });
  return (time:number,poses:FighterPose[],camera:Vector3)=>{
    glaze(time);
    cloth.visible=poses[0].move==="corner";
    const near=[-camera.z,-camera.x,camera.z,camera.x];
    layers.forEach(({ropes,wave},i)=>{
      ropes.visible=near[i]<span-.12;
      if(ropes.visible) wave(time,poses);
    });
    for(const pad of pads){
      // Cut away only a foreground bolster crossing a sight line. Keep
      // the far pad visible behind the seated boxer in the interval.
      const dx=pad.position.x-camera.x,dz=pad.position.z-camera.z;
      pad.visible=!poses.some(p=>{
        const x=p.x-camera.x,z=p.z-camera.z;
        const u=saturate((dx*x+dz*z)/(x*x+z*z+.0001));
        return u<.94&&Math.hypot(dx-u*x,dz-u*z)<.304&&mixHeight(u)<1.59;
      });
    }
    function mixHeight(t:number){return camera.y*(1-t)+1.25*t;}
  };
}

/** Small radial contact shadows on the woven surface, including when the host
 * disables real-time shadow maps. No image decode or canvas readback needed. */
export function contactPatch(scene: Scene) {
  const segments=36,positions:number[]=[],colours:number[]=[],indices:number[]=[];
  for(let i=0;i<5;i++) for(let j=0;j<segments;j++){
    const a=j/segments*TAU,r=[0,.22,.5,.78,1][i];
    positions.push(Math.cos(a)*r,.002,Math.sin(a)*r);
    colours.push(.005,.009,.018,[.54,.43,.24,.07,0][i]);
    const k=i*segments+j,n=i*segments+(j+1)%segments;
    if(i) indices.push(k-segments,k,n,n,n-segments,k-segments);
  }
  const geo=new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute(positions,3));
  geo.setAttribute("color",new Float32BufferAttribute(colours,4));
  geo.setIndex(indices);
  const patch=new Mesh(geo,new MeshBasicMaterial({vertexColors:true,transparent:true,side:DoubleSide,depthWrite:false}));
  patch.name="Canvas contact";
  scene.add(patch);
  return patch;
}
