import { Box3, DataTexture, Euler, Float32BufferAttribute, FloatType, Matrix4,
  RGBAFormat, Sphere, Vector3, type Group } from "three";
import { Shop, saturate, type Point } from "./fabrication";

export type SpectatorCue = "bell" | "counter" | "hit" | "block";
export type Gesture = "champion" | "call" | "watch" | "clap" | "wince" | "spar" | "point" | "urge";
export interface Spectator {
  anchor:Point;
  yaw:number;
  gesture:Gesture;
  hand:number;
  phase:number;
  tempo:number;
  delay:number;
  seat:number;
  perch:number;
  neck:Point;
  arms:{side:number;shoulder:Point;elbow:Point}[];
}

// Palette columns are shins, spine, skull, left sleeve and hand, right sleeve
// and hand, and upper legs. A joint keeps faces and hats together even
// in the cut to the corner. No vertex buffers are rebuilt while the bout runs.
const columns=8;
const hips:Point=[0,.22,-.05];
const knees:Point=[0,.063,.338];
const tilt=new Euler(),local=new Matrix4();

function swivel(target:Matrix4,parent:Matrix4,[x,y,z]:Point,rx:number,ry:number,rz:number) {
  local.makeRotationFromEuler(tilt.set(rx,ry,rz,"YXZ"));
  const m=local.elements;
  local.setPosition(x-x*m[0]-y*m[4]-z*m[8],y-x*m[1]-y*m[5]-z*m[9],z-x*m[2]-y*m[6]-z*m[10]);
  return target.multiplyMatrices(parent,local);
}

export class Bank extends Shop {
  private ranges:{at:number;seat:number;joint:number}[]=[];
  joint(seat:number,joint:number) {
    this.ranges.push({at:this.count,seat,joint});
  }
  dress(root:Group,name:string,roughness:number,bounds:Sphere,palette:DataTexture,wet:boolean) {
    const mesh=this.finish(root,name,roughness);
    const count=mesh.geometry.getAttribute("position").count;
    const pose=new Float32Array(count*2);
    for(let j=0;j<this.ranges.length;j++){
      const {at,seat,joint}=this.ranges[j];
      const end=this.ranges[j+1]?.at??count;
      for(let i=at;i<end;i++){pose[2*i]=4*joint;pose[2*i+1]=seat;}
    }
    this.ranges=[];
    mesh.geometry.boundingSphere=bounds.clone();
    mesh.geometry.setAttribute("galleryJoint",new Float32BufferAttribute(pose,2));
    const material=mesh.material;
    const prepare=material.onBeforeCompile;
    material.customProgramCacheKey=()=>wet?"pier-nine-wet-actors":"pier-nine-seated-actors";
    material.onBeforeCompile=(shader,renderer)=>{
      prepare.call(material,shader,renderer);
      shader.uniforms.galleryBones={value:palette};
      shader.vertexShader=`attribute vec2 galleryJoint;
        uniform highp sampler2D galleryBones;
        mat4 spectatorPose(){
          ivec2 j=ivec2(galleryJoint);
          return mat4(texelFetch(galleryBones,j,0),texelFetch(galleryBones,j+ivec2(1,0),0),
            texelFetch(galleryBones,j+ivec2(2,0),0),texelFetch(galleryBones,j+ivec2(3,0),0));
        }
      `+shader.vertexShader.replace("#include <beginnormal_vertex>",`
        #include <beginnormal_vertex>
        mat4 bankFrame=spectatorPose();
        objectNormal=mat3(bankFrame)*objectNormal;
      `).replace("#include <begin_vertex>",`
        #include <begin_vertex>
        vec3 seatVertex=position;
        if(galleryJoint.x==8.){
          float chin=position.y-bankFrame[0][3];
          float closeMouth=bankFrame[1][3];
          float jaw=(1.-smoothstep(.009,.080,chin))*smoothstep(.014,.089,position.z);
          seatVertex.y+=closeMouth*jaw;
          seatVertex.z+=closeMouth*jaw*.173;
        }
        transformed=(bankFrame*vec4(seatVertex,1.)).xyz;
      `);
      // The lantern rail catches up-facing fibres at grazing angles.
      // Keep the recess under a cap and the fronts of the coats in shade.
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 bankNormal=transformNormalByInverseViewMatrix(normal,viewMatrix);
        float edge=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
        float lightOnCrown=smoothstep(.14,.85,bankNormal.y)*pow(edge,2.12);
        outgoingLight+=lightOnCrown*${wet?"vec3(.29,.173,.092)":"vec3(.82,.343,.113)"};
        #include <opaque_fragment>
      `);
    };
    return mesh;
  }
}

export function seatBounds(seats:Spectator[]) {
  const bounds=new Box3();
  for(const {anchor:[x,y,z]} of seats) bounds.expandByPoint(new Vector3(x,y+.46,z));
  const sphere=bounds.getBoundingSphere(new Sphere());
  sphere.radius+=1.18;
  return sphere;
}

export function reactions(patrons:Spectator[]){
  const data=new Float32Array(columns*16*patrons.length);
  const palette=new DataTexture(data,columns*4,patrons.length,RGBAFormat,FloatType);
  palette.name="Pier 9 • spectator joints";
  const base=new Matrix4(),spine=new Matrix4(),head=new Matrix4(),upper=new Matrix4(),arm=new Matrix4();

  // Each gesture is sampled from the film clock. A rewind can land directly
  // on a hand clap, recoil or bell without replaying the preceding events.
  function pose(t:number,cheer:number,centre:number,cue?:SpectatorCue,age=2) {
    const force=cue==="counter"?1:cue==="hit"?.81:cue==="bell"?.73:cue==="block"?.41:0;
    for(const p of patrons) {
      const {anchor:[x,y,z],phase,tempo,gesture:g,hand}=p;
      const beat=t*tempo+phase;
      const breathe=Math.sin(beat*1.81);
      const shift=Math.sin(.68*beat);
      const dt=(age-p.delay)*(.91+.08*tempo);
      const start=saturate(dt*6);
      const fall=saturate((1.03-dt)*1.58);
      const rise=start*start*(3-2*start)*fall*fall*(3-2*fall);
      const response=force*rise*(.67+.33*Math.sin(phase+2.47));
      const surprise=g==="wince"||g==="watch";
      const chant=.5+.37*Math.sin(beat*3.24)+.13*Math.sin(beat*7.52);
      const punch=cue==="bell"?0:response*saturate(1.5-2.65*dt);
      const reach=response*(surprise?.38:1);
      const aim=Math.atan2(centre+hand*.47+.084*shift-x,-z)-p.yaw;
      const gaze=Math.min(.56,Math.max(-.56,Math.atan2(Math.sin(aim),Math.cos(aim))));
      const forward=g==="watch"?.206:g==="wince"?.129:g==="champion"?-.069:g==="point"?.24:g==="spar"?.093:.008;
      const rhythm=.052*shift+.026*breathe+.036*Math.sin(1.99*phase);
      const crouch=p.perch*(.72+.28*Math.sin(beat*1.72));
      const pitch=forward+rhythm+(surprise?-.27:.093)*punch-.067*reach+.32*crouch;
      const twist=.083*shift+.163*hand+.18*gaze+.113*hand*reach;
      const offset=p.seat*16*columns;
      base.makeRotationY(p.yaw).setPosition(x,y,z).toArray(data,offset);
      // Both shins stay planted on the foot rail. The thigh turns about
      // the knee, carrying the hip forward as it comes off the bench.
      const push=crouch+(.381-crouch*.617)*(g==="champion"||g==="call"||g==="urge"?1:surprise?0:.54)*reach;
      swivel(upper,base,knees,push,0,0).toArray(data,offset+112);
      swivel(spine,base,hips,pitch,twist,.044*breathe+.092*hand*punch-.053*hand);
      const lift=.378*Math.sin(push)+.01*(1-Math.cos(push))-(surprise?.04*reach:0);
      const lean=.378*(1-Math.cos(push))-.01*Math.sin(push);
      spine.elements[12]+=base.elements[8]*lean;
      spine.elements[13]+=lift+.009*breathe+.016*cheer*Math.sin(phase);
      spine.elements[14]+=base.elements[10]*lean;
      spine.toArray(data,offset+16);
      const lookUp=-Math.atan2(1.39-(y+p.neck[1]+lift),Math.hypot(x-centre,z));
      swivel(head,spine,p.neck,lookUp-pitch+.042*breathe-.151*punch,
        gaze-twist+.105*Math.sin(1.47*beat),-.064*shift-.114*hand*punch).toArray(data,offset+32);
      // The rigid XYZ transform doesn't use the last matrix row. Carry the
      // jaw hinge and closure there so the chin and beard travel together.
      data[offset+35]=p.neck[1]-.024;
      data[offset+39]=(g==="champion"||g==="call"?.026:.004)*saturate(.91-chant-reach);
      const clap=(.5+.5*Math.cos(10.4*beat+.67*shift))**2;
      for(const {side,shoulder,elbow} of p.arms){
        const main=side===hand;
        let raise=0,spread=0,curl=0,inward=0;
        if(g==="champion"&&main){
          const rest=saturate((Math.sin(beat*1.2)-.15)*1.43)*(1-reach);
          raise=.53*chant+.52*reach-.093-1.17*rest;spread=.163*shift;curl=.23*chant-.39*reach+.64*rest;
        }else if(g==="urge"&&main){
          raise=.76*chant+.79*reach;spread=.067*shift;curl=.46*chant-.81*reach;
        }else if(g==="clap"){
          const together=clap+.193*(1-clap)*(1-chant);
          raise=.16*reach+.036*breathe;spread=-.052*together;inward=.426*together;curl=.14*reach;
        }else if(g==="call"){
          raise=.094*breathe+.19*reach;curl=.068*shift-.12*reach;spread=.09*reach;
        }else if(g==="point"&&main){
          raise=.11*chant+.39*reach;curl=-.23*reach;spread=.087*breathe;
        }else if(g==="spar"){
          const jab=(.5+.5*Math.sin(4*beat+side*1.57))**4*(.19+.58*reach);
          raise=.75*jab;curl=-1.44*jab;inward=.18*jab;
        }else if(g==="wince"){
          // Back away on the first flinch, hunch behind the hands and
          // only then let the wrists fall apart.
          raise=.42*response+.04*shift;curl=.38*punch+.023*shift;
          inward=.13*punch;spread=.048*reach;
        }else if(g==="watch"){
          raise=.16*response+.031*shift;curl=.23*punch+.056*shift;inward=.21*punch;
        }else{
          raise=.17*reach;curl=.24*reach+.046*breathe;
        }
        const n=offset+(side===-1?48:80);
        swivel(upper,spine,shoulder,-raise,0,side*(spread+.028*shift)).toArray(data,n);
        swivel(arm,upper,elbow,-curl,-side*inward,-side*.05*breathe).toArray(data,n+16);
      }
    }
    palette.needsUpdate=true;
  }
  pose(0,0,0);
  return {pose,palette};
}
