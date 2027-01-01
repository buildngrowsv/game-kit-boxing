import { installAtmosphere } from "../../src/lib/game-studio/worlds/engine/presentation";
import {
  BufferGeometry, Float32BufferAttribute, Group, Points, ShaderMaterial, Vector3,
} from "three";
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import { type BoutEvent, type BoutState, type Pair } from "./bout";
import { onCanvas, travelled, type Footwork } from "./bout/footwork";
import { createFighter, strikePoint } from "./fighters";
import type { Surfaces } from "./pier/surfaces";
import { harbour } from "./pier/harbour";
import { buildRing, contactPatch } from "./pier/ring";
import { stands } from "./pier/stands";
import { tide } from "./pier/tide";
import { mix, sequence, saturate } from "./pier/fabrication";
import type { FighterPose } from "./pose";

export type Lens = { eye:boolean; angle:number; pitch:number; zoom:number; reduced:boolean };
export type FilmFrame = {
  poses:Pair<FighterPose>; floor:Footwork; second:number; level:0|1|2; phase:BoutState["phase"];
  tick:number; points:Pair; threat:BoutState["threat"]; round:number; time:number;
  impact?:{ basis:Footwork; x:number; y:number; z:number; second:number; sign:number; gain:number };
  call?:BoutEvent; events:BoutEvent[];
  reaction?:{second:number;type:"bell"|"hit"|"counter"|"block"};
};

/** The tape holds completed poses, including the original reaction, breathing
 * clock, glove contact and call. Seeking it never re-runs the judge or AI. */
export function capture(state:BoutState, second:number, events:BoutEvent[], last?:FilmFrame):FilmFrame {
  function recorded(i:0|1):FighterPose{
    const fighter=state.poses[i];
    if(state.phase==="corner"){
      const corner=i===0?-2.34:2.34;
      // Stand a hand width inside the adjoining rope. The suspended
      // glove is wider than the wrist and must clear the lower strand too.
      const cornerAge=last?.phase==="corner"?(last.poses[i].cornerAge??0)+second-last.second:0;
      return {...fighter,x:corner,z:corner+.082*fighter.facing,cornerAge};
    }
    // Legal counters start while the slip is still unwinding. Carry the
    // recovery on the tape so the head and lens do not jump an entire pose
    // between frames. Scrubbing backward reproduces the same path.
    const prior=last?.poses[i];
    const active=fighter.move==="slip"||fighter.move==="cross"||fighter.move==="jab"||
      fighter.move==="body"||fighter.move==="feint";
    const support=active && prior
      ? (prior.support && prior.move===fighter.move && fighter.progress>=prior.progress
          ? prior.support:{stride:prior.stride,coil:prior.evasion??0})
      : undefined;
    const former=prior?.evasion??0;
    const unload=saturate((fighter.progress-.247)/.369);
    const aim=fighter.move==="slip" ? saturate(fighter.progress/.245)*saturate((1-fighter.progress)/.241)
      : (support?.coil??0)*(1-unload*unload*(3-2*unload));
    // Half-stiff rope, damped at the turnbuckles. Record the spring on
    // the same tape as the fighter, so a reverse scrub releases it in sync.
    const [x,z]=onCanvas(state.floor,fighter.x,fighter.z);
    const [sx,sz]=onCanvas(state.floor,fighter.x-.379*fighter.facing,fighter.z+.127*fighter.facing);
    const rearDepth=Math.max(Math.abs(sx),Math.abs(sz));
    const motion=(prior?.wires||Math.max(Math.abs(x),Math.abs(z))>2.32)
      ? [-z,-x,z,x].map((depth,k)=>{
          const drive=saturate((depth-2.32)/.31)*(.12+.092*fighter.recoil);
          const prev=prior?.wires?.[k];
          const speed=(prev?.speed??0)*.811+(drive-(prev?.position??0))*.109;
          return {speed,position:(prev?.position??0)+speed};
        }):undefined;
    const wires=motion?.some(w=>Math.abs(w.speed)+Math.abs(w.position)>.0002)?motion:undefined;
    if(!aim&&!former&&!support&&!wires)return {...fighter,rearDepth};
    // Pick a side when a slip begins. Changing shoulders during a return
    // would drive the camera back through the glove that just missed.
    const lane=fighter.move==="slip" && (!prior || prior.move!=="slip" || prior.progress>fighter.progress)
      ? (state.poses[1-i].move==="jab"?-1:1) : prior?.lane;
    return {...fighter,rearDepth,support,wires,lane,evasion:Math.min(former+.19,Math.max(aim,former-.11))};
  }
  const poses:Pair<FighterPose>=[recorded(0),recorded(1)];
  // Retain the landmark on the tape. Following a moving target after
  // the judge has registered contact incorrectly adds a second extension.
  for(const side of [0,1] as const){
    const former=last?.poses[side];
    const peer=poses[side===0?1:0];
    const line=(peer.evasion??0)*(peer.lane??1);
    const turn=mix(former?.pursuit??0,line,.259);
    if(Math.abs(turn)>.0005)poses[side]={...poses[side],pursuit:turn};
    const pose=poses[side];
    if(former?.impactPoint && pose.move===former.move && pose.progress>=former.progress){
      poses[side]={...pose,impactPoint:former.impactPoint};
    }
  }
  const frame:FilmFrame={
    second,poses,events,floor:state.floor,level:state.level,tick:state.tick,phase:state.phase,points:[...state.current.points],
    round:state.round,time:state.time,threat:state.threat,
  };
  if(last?.impact && second-last.impact.second<1.25) frame.impact=last.impact;
  if(last?.call && state.tick-last.call.step<33 && last.phase===state.phase)frame.call=last.call;
  if(last?.reaction && second-last.reaction.second<1.5)frame.reaction=last.reaction;
  for(const event of events) {
    if(event.type==="bell"||event.type==="hit"||event.type==="counter"||event.type==="block"){
      frame.reaction={second,type:event.type};
    }
    switch(event.type){
      case "counter": case "hit": case "break": {
        const sign=event.side===0?1:-1;
        const pose=poses[event.side];
        const impactPoint=strikePoint(pose,poses[1-event.side],second);
        poses[event.side]={...pose,impactPoint};
        const [x,y,z]=impactPoint;
        frame.impact={basis:state.floor,second,x:pose.x+sign*x,y,z:pose.z+sign*z,sign,
          gain:event.type==="counter"?1:event.move==="cross"?.82:.56};
        frame.call=event;
        break;
      }
      case "miss": case "tired":
        if(!event.side) frame.call=event;
        break;
      case "opening": case "parry": case "clinch": case "block": case "slip": frame.call=event; break;
    }
  }
  if(frame.impact && frame.impact.y>1.3){
    const victim=frame.impact.sign>0?1:0;
    const dt=second-frame.impact.second;
    if(dt>=0&&dt<.29)poses[victim]={...poses[victim],headSnap:
      Math.sin(1.571*saturate(dt/.113))*saturate((.29-dt)/.18)};
  }
  return frame;
}

function between(a:FighterPose,b:FighterPose,alpha:number):FighterPose {
  if(alpha===0) return a;
  if(Math.abs(b.x-a.x)>.4 || b.move!==a.move) return alpha<.5?a:b;
  return {...b,
    x:mix(a.x,b.x,alpha),z:mix(a.z,b.z,alpha),stride:a.stride+alpha*travelled(a.stride,b.stride),
    rearDepth:mix(a.rearDepth??0,b.rearDepth??0,alpha),
    lateral:a.lateral||b.lateral?{stride:mix(a.lateral?.stride??0,b.lateral?.stride??0,alpha),
      speed:mix(a.lateral?.speed??0,b.lateral?.speed??0,alpha)}:undefined,
    pursuit:mix(a.pursuit??0,b.pursuit??0,alpha),
    evasion:mix(a.evasion??0,b.evasion??0,alpha),recoil:mix(a.recoil,b.recoil,alpha),progress:mix(a.progress,b.progress,alpha),
    wires:(a.wires??b.wires)?.map((_,k)=>({
      position:mix(a.wires?.[k]?.position??0,b.wires?.[k]?.position??0,alpha),
      speed:mix(a.wires?.[k]?.speed??0,b.wires?.[k]?.speed??0,alpha),
    })),
    headSnap:mix(a.headSnap??0,b.headSnap??0,alpha),walk:mix(a.walk,b.walk,alpha),stamina:mix(a.stamina,b.stamina,alpha),
  };
}

function spray(ctx:WorldContext) {
  const rand=sequence(1646);
  const velocities=Array.from({length:42},()=>[rand()*1.45-.16,rand()*1.75+.24,rand()*1.72-.86]);
  const geo=new BufferGeometry();
  const attr=new Float32BufferAttribute(new Float32Array(velocities.length*3),3);
  geo.setAttribute("position",attr);
  const strength={value:0};
  const drops=new Points(geo,new ShaderMaterial({
    uniforms:{strength},transparent:true,depthWrite:false,
    vertexShader:`
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp(3.8/max(-q.z,.05),1.5,6.6);
      }`,
    fragmentShader:`
      uniform float strength;
      void main(){
        float a=1.-smoothstep(.18,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.25,1.,.76,a*strength);
      }`,
  }));
  drops.name="Spray • leather contact";
  drops.frustumCulled=false;
  ctx.scene.add(drops);
  return (frame:FilmFrame,time:number)=>{
    const hit=frame.impact,age=hit?time-hit.second:9;
    drops.visible=!!hit && hit.y>1.3 && age>.009 && age<.44;
    if(!drops.visible || !hit) return;
    strength.value=hit.gain*(1-age/.44);
    for(let i=0;i<velocities.length;i++){
      const [vx,vy,vz]=velocities[i];
      const [x,z]=onCanvas(hit.basis,hit.x+hit.sign*age*vx,hit.z+vz*age);
      attr.setXYZ(i,x,hit.y+vy*age-4.9*age*age,z);
    }
    attr.needsUpdate=true;
  };
}

export function direct(ctx:WorldContext,surface:Surfaces={wet:false,dispose(){}}) {
  const {camera,scene}=ctx;
  // The engine's probe supplies reflected sky and quay light. Keep the visible
  // moving clouds, sea and wet/dry horizon on the recorded fight clock.
  const {wet}=surface;
  const atmosphere=installAtmosphere(ctx,{
    preset:"dusk", sky:false, fog:false, reflectionProbe:true, focus:new Vector3(0,.56,0),shadowRadius:4.5,
    sunDirection:[.18,.235,-1],sunColor:wet?0xffc483:0xffb56c,sunIntensity:wet?3.68:7.4,
    skyColor:wet?0x535681:0x676c9d,horizonColor:wet?0xbc8790:0xeba986,
    cloudColor:wet?0x585678:0xc2846d,cloudCover:wet?.83:.35,
    groundColor:0x816f79,fillColor:wet?0xb9d4ff:0xffe6d2,fillIntensity:wet?.64:.78,
  });
  ctx.scene.environmentIntensity=wet?.44:.58;
  if(atmosphere.sun)atmosphere.sun.shadow.intensity=.86;
  const weather=tide(scene,surface.wet),boats=harbour(scene,surface),crowd=stands(scene,surface,camera.position);
  const ring=buildRing(scene,surface);
  const player=createFighter(0,surface.skin,surface.portraits,wet,surface.hide);
  const boxers=new Group();
  boxers.name="Active corners";
  boxers.userData.worldContact=true;
  scene.add(boxers);
  boxers.add(player.root);
  const opposition = new Map<number,ReturnType<typeof createFighter>>();
  const shadows=[contactPatch(scene),contactPatch(scene)];
  const soles=Array.from({length:4},()=>[contactPatch(scene),contactPatch(scene),contactPatch(scene)]);
  const particles=spray(ctx);
  const target=new Vector3(),offset=new Vector3();
  camera.near=.018;
  camera.far=228;
  return (a:FilmFrame,b:FilmFrame,alpha:number,lens:Lens)=>{
    const time=mix(a.second,b.second,alpha);
    let rival=opposition.get(b.level);
    if(!rival){
      rival=createFighter(b.level===0?1:b.level===1?2:3,surface.skin,surface.portraits,wet,surface.hide);
      opposition.set(b.level,rival);
      boxers.add(rival.root);
    }
    for(const fighter of opposition.values())fighter.root.visible=fighter===rival;
    const p=between(a.poses[0],b.poses[0],alpha),r=between(a.poses[1],b.poses[1],alpha);
    const corner=b.phase==="corner";
    const first=lens.eye && !corner && b.phase!=="result" && p.move!=="down";
    const effects=time<b.second?a:b;
    const impulse=effects.impact ? effects.impact.gain*Math.exp(-Math.max(0,time-effects.impact.second)*9.45) : 0;
    const recoil=lens.reduced ? 0 : impulse;
    const gap=r.x-p.x,aspect=camera.aspect;
    const evade=p.evasion??0;
    // The rig, both lenses and the judge share the same stance axis.
    // Convert local body coordinates once here. The scene stays fixed.
    const floor={...b.floor,angle:mix(a.floor.angle,b.floor.angle,alpha),offset:mix(a.floor.offset,b.floor.offset,alpha)};
    const [x,z]=onCanvas(floor,0);
    boxers.position.set(x,0,z);
    boxers.rotation.y=floor.angle;
    boxers.updateMatrix();
    player.pose(p,r,time,first);
    rival.pose(r,p,time,false);
    const poses=[p,r].map(pose=>{
      const [x,z]=onCanvas(floor,pose.x,pose.z);
      return {...pose,x,z};
    });
    shadows.forEach((mesh,i)=>{
      const f=poses[i];
      mesh.scale.set(f.move==="down"?.74:.58,1,.36);
      mesh.position.set(f.x,0,f.z);
      const fighter=i===0?player:rival!;
      fighter.root.updateWorldMatrix(true,false);
      fighter.boots.forEach((boot,j)=>{
        boot.updateWorldMatrix(false,false);
        const m=boot.matrixWorld.elements;
        const angle=Math.atan2(-m[2],m[0]);
        soles[i*2+j].forEach((patch,k)=>{
          patch.position.set(k===0?.049:k===1?-.018:.119,0,0).applyMatrix4(boot.matrixWorld);
          const lift=saturate(patch.position.y*(k===0?9:24));
          patch.material.opacity=(k===0?.75:1)*(1-.97*lift);
          patch.position.y=.002;
          patch.rotation.y=angle;
          patch.scale.set(k===0?.23:.114,.5,(k===0?.105:.078)+lift*.035);
        });
      });
    });
    weather(time); boats(time); particles(effects,time);

    if(corner){
      camera.fov=aspect<.84 ? 55 : 42;
      const settle=lens.reduced ? 0 : Math.exp(-1.71*(p.cornerAge??0));
      const d=(aspect<.84 ? 1.46 : 1.15)+settle*.126;
      camera.position.set(p.x+d,1.501+.069*settle,p.z+.47-.17*settle);
      target.set(p.x+.014,aspect<.84?1.18:1.35,p.z);
      // Leave the far half of the frame to the cutman's options.
      if(aspect>=.84)target.z-=Math.min(.58,aspect*.24);
    } else if(first) {
      camera.fov=aspect<.84?94:68+3*saturate((1.04-gap)*4);
      camera.position.copy(player.eye);
      // Tuck over the near clavicle as the clinch closes. At a 46 cm tie-up
      // the two eye sockets are nearly level with the opponent's deltoid.
      // Pull just inside Nico's brow before either shoulder crosses the lens.
      const near=saturate((.782-gap)/.318);
      const tie=near*near*(3-2*near);
      camera.position.x-=.004+tie*.194+(aspect<.84?.067:0);
      camera.position.y+=.093*tie;
      camera.position.z-=.041*tie;
      target.copy(rival.chin);
      // Do not chase every wind-up with the lens. Weight the line of
      // sight towards the chest, leaving the changed shoulder easy to read.
      target.y=mix(1.399,rival.chin.y-.083,r.move==="down"?.96:.29)+tie*.027;
      target.x=mix(r.x-.136,target.x,.12);
      target.x=Math.max(target.x,camera.position.x+.26);
      target.z=mix(target.z*(.17+.48*tie),camera.position.z,.62*evade);
      target.z+=.013*recoil;
    } else {
      const low=aspect<.85, base=low?53:46;
      const yaw=lens.angle-.026*saturate((1.33-gap)*1.8);
      const sin=Math.sin(yaw),cos=Math.cos(yaw);
      camera.fov=base;
      const vFov=Math.tan(base*Math.PI/360);
      const width=gap*Math.abs(cos)+1.16;
      const compact=aspect>.87?1-saturate((ctx.canvas.clientHeight-456)/392):0;
      const vertical=(2.237+.121*compact+.103*Math.abs(sin)+(aspect>1.94?.29:0))/2;
      const nearest=Math.abs(sin)*gap*.44;
      const radius=Math.max(vertical/vFov,width/(aspect*1.81*vFov))+.7*nearest;
      const d=radius*lens.zoom;
      const floor=b.phase==="count" && (p.move==="down"||r.move==="down");
      target.set((p.x+r.x)*.5,floor?.78:low?.85:.905-.035*compact,0);
      if(lens.zoom<1) target.y+=Math.min(.47,(1-lens.zoom)*1.31);
      if(floor)target.x=mix(target.x,p.move==="down"?p.x:r.x,.28);
      const pitch=lens.pitch;
      offset.set(sin*Math.cos(pitch)*d,Math.sin(pitch)*d,cos*Math.cos(pitch)*d);
      camera.position.copy(target).add(offset);
      camera.position.y=Math.max(.24,camera.position.y);
      camera.position.z+=recoil*.024;
      target.y+=recoil*.014;
    }
    camera.position.applyMatrix4(boxers.matrix);
    target.applyMatrix4(boxers.matrix);
    camera.lookAt(target);
    if(recoil>.01)camera.rotateZ(recoil*.012*(effects.impact?.sign??1));
    camera.updateProjectionMatrix();
    ring(time,poses,camera.position);
    crowd(time,lens.reduced?0:Math.sqrt(impulse),(poses[0].x+poses[1].x)*.5,
      effects.reaction?.type,effects.reaction?Math.max(0,time-effects.reaction.second):undefined);
  };
}
