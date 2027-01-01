import { Color, Float32BufferAttribute, Vector3 } from "three";
import { type Surface, eyeHeight } from "./face";
import { Clay, type Look, type Point, bump, mix, sat, sides, sin, smooth } from "./loft";

// A pair of ruled eyelids seated on the cornea. Their moving inner edges and
// the visible patch of sclera share the same contour, including during blink.
export function eyes(look: Look,id: number,depth: Surface) {
  const clay=new Clay(), shut:number[]=[], field:number[]=[];
  for(const side of sides) {
    const rim=(u: number,v: number,closed: boolean):Point=>{
      const z=side*mix(.0169,.0507,u);
      const bow=sin(Math.PI*u)**.77;
      const axis=eyeHeight+.0028*(u-.48)-.00035*sin(Math.PI*u)-side*.00019*sin(u*4.24);
      const arch=closed ? -.00115+v*.000025 : v*(v>0 ? .00459-.00041*(u-.5): .00418+side*.00018+.00083*(u-.5));
      const y=axis+bow*arch;
      const socket=depth(y,z);
      const globe=.0844-.0099*u+.005*bow-.00085*arch*arch/.000023;
      const x=mix(socket+.00017,Math.max(globe,socket+.00143),smooth(4.85*bow));
      return [x,y,z];
    };
    clay.grid(10,38,(u,t)=>{
      const p=rim(u,2*t-1,false);
      shut.push(...rim(u,2*t-1,true));
      field.push(1,side,Math.min(1,sin(Math.PI*u)*4.2),t);
      return [...p,0xc9a995];
    },false,side<0);
    for(const sign of sides){
      const fold=(u:number,t:number,closed:boolean):Point=>{
        const [x,y,z]=rim(u,sign,closed);
        const f=sin(Math.PI*u)**.49;
        const h=mix(y,eyeHeight+.002*(u-.5)+sign*(.003+f*(sign<0?.0076:.0097)),t);
        const roll=.00096*sin(Math.PI*t)*f+.00061*bump(t-.17,.129)*f
          +.00046*bump(t-.37,.169,u-.65,.24);
        return [mix(x,depth(h,z)-.00045,t)+roll,h,z];
      };
      clay.grid(8,38,(u,t)=>{
        const p=fold(u,t,false);
        shut.push(...fold(u,t,true));
        field.push(0,side,sign*sin(Math.PI*u),t);
        const line=sign===1 && !t;
        const water=sign<0 && t<.24;
        const ink=line ? look.hair : water?look.warm:look.skin;
        const shadow=sign>0 ? .39+.29*t:.475+.23*t;
        return [...p,ink,shadow+.12*sin(Math.PI*t)-.18*bump(t-.62,.084)];
      },false,side*sign<0);
    }
  }
  const lids=clay.finish("Paired irises • corneas and sliding tarsal folds",.49,true);
  const geom=lids.geometry;
  geom.setAttribute("ocular",new Float32BufferAttribute(field,4));
  const compressed=geom.clone();
  compressed.setAttribute("position",new Float32BufferAttribute(shut,3));
  compressed.computeVertexNormals();
  // As the eye comes up, the mobile lid follows and the lower rim rises a
  // fraction. The closed shape always takes precedence over that motion.
  const lifted=geom.clone(), raised=lifted.getAttribute("position");
  for(let i=0;i<raised.count;i++){
    const rim=field[4*i]>.5 ? 1 : 1-smooth(field[4*i+3]);
    const bow=bump(Math.abs(raised.getZ(i))-.0336,.0138);
    raised.setY(i,raised.getY(i)+rim*bow*.00138);
  }
  lifted.computeVertexNormals();
  // Leave the struck eye narrower for a moment as the other eye returns to
  // the gloves. The lower tarsal plate comes up with the bruised cheek.
  const pinch=sides.map(side=>{
    const target=geom.clone(), p=target.getAttribute("position");
    for(let i=0;i<p.count;i++){
      if(field[4*i+1]!==side)continue;
      const inside=field[4*i]>.5 ? 1:1-smooth(field[4*i+3]);
      const w=bump(Math.abs(p.getZ(i))-.035,.014);
      const lower=smooth((.117-p.getY(i))/.008);
      p.setXYZ(i,p.getX(i)+inside*w*.00039,
        mix(p.getY(i),shut[3*i+1],.48)+inside*w*(.00054+.0014*lower),p.getZ(i));
    }
    target.computeVertexNormals();
    return target;
  });
  geom.morphAttributes.position=[compressed.getAttribute("position"),raised,...pinch.map(t=>t.getAttribute("position"))];
  geom.morphAttributes.normal=[compressed.getAttribute("normal"),lifted.getAttribute("normal"),...pinch.map(t=>t.getAttribute("normal"))];
  lids.updateMorphTargets();
  const target=new Vector3(1,.114,0), irisColor=new Color(id===1?0x756a48:look.eye);
  const mat=lids.material;
  const compression={value:0};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.pierSight={value:target};
    shader.uniforms.pierLidContact=compression;
    shader.uniforms.pierEyeColor={value:irisColor};
    shader.vertexShader="attribute vec4 ocular; varying vec4 vOcular; varying vec2 vOrbit; uniform vec3 pierSight;\n"+
      shader.vertexShader.replace("#include <morphtarget_vertex>",`#include <morphtarget_vertex>
        vOcular=ocular;
        // Intersect the visible corneal relief with the axis from each
        // individual globe through the same moving fixation point. This
        // preserves the foreshortening of the far eye during the slip.
        vec3 eyeOrigin=vec3(.0697,.1145,ocular.y*.03453);
        vec3 opticalAxis=normalize(pierSight-eyeOrigin);
        vec3 horizontal=normalize(vec3(-opticalAxis.z,0.,opticalAxis.x));
        vec3 vertical=cross(horizontal,opticalAxis);
        vec3 cornea=transformed-eyeOrigin;
        vOrbit=vec2(dot(cornea,horizontal),dot(cornea,vertical));`);
    shader.fragmentShader=`
      varying vec4 vOcular;
      varying vec2 vOrbit;
      uniform vec3 pierEyeColor;
      uniform float pierLidContact;
    `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float pierFlash=0.0;
      if(vOcular.x>.5){
        vec2 eyeVector=vOrbit;
        float r=length(eyeVector);
        float angle=atan(eyeVector.y,eyeVector.x);
        float fibres=.93+.13*sin(angle*34.+r*610.)+.17*sin(angle*59.-r*1770.);
        float pupil=smoothstep(.00255,.00314,r);
        float limbus=1.-smoothstep(.0046,.00569,r);
        float edge=smoothstep(.00597,.00664,r);
        vec3 iris=.0016+pierEyeColor*limbus*pupil*fibres*.68;
        float corner=vOcular.z;
        float lid=(1.-.745*smoothstep(.39,.99,vOcular.w))*(.68+.32*smoothstep(0.,.24,vOcular.w))*(1.-.946*pierLidContact);
        vec3 sclera=mix(vec3(.094,.038,.026),vec3(.294,.244,.211),corner)*lid;
        diffuseColor.rgb=mix(iris,sclera,edge);
        // Paired catchlights sit on the convex surface and follow eye rotation.
        vec2 glint=(eyeVector-vec2(-.00167,.00027))*vec2(.86,1.12);
        float lightSpot=1.-smoothstep(.00023,.00162,length(glint));
        float spill=1.-smoothstep(.001,.0042,length(glint));
        pierFlash=(lightSpot*.88+.018*spill)*corner+(.002+.002*edge)*lid;
      }else{
        // A wet edge over a broken crease. Keep a narrow dark lash line
        // when the upper lid closes.
        float t=vOcular.w;
        float lidFold=t+.021*sin(832.*vOrbit.x+.53*vOcular.y);
        float crease=exp(-pow(abs(lidFold-.498)*17.,2.));
        float lash=1.-smoothstep(.045,.185,lidFold);
        float fold=abs(vOcular.z);
        diffuseColor.rgb*=1.-fold*(.16*crease+.29*lash)+.025*sin(2727.*vOrbit.x+47.*t);
        pierFlash=.068*fold*exp(-pow(22.*abs(lidFold-.171),2.))*step(vOcular.z,0.);
      }`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        roughnessFactor=mix(.693,.423+.23*pierLidContact,vOcular.x);`)
        .replace("#include <opaque_fragment>",`outgoingLight+=pierFlash*vec3(1.,.84,.70);
        outgoingLight*=1.-.91*pierLidContact*vOcular.x;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>"pier9-binocular";
  let strike=0, hitSide=1, repose=0, tie=0, lift=0;
  function focus(sight: Vector3,gap: number,time: number,recoil: number,hand: number,corner=0,distance?:number) {
    strike=sat(recoil);
    hitSide=hand<0?1:-1;
    repose=sat(corner);
    tie=smooth((.681-gap)/.214)*(1-repose);
    const phase=time+.315*id;
    const glance=.0068*sin(phase*27)+.0108*sin(phase*7.2);
    const lock=1-.46*strike;
    const focal=distance??mix(Math.max(.424,gap-.279),.784,repose);
    const length=Math.max(.178,.0203+sight.x*focal);
    // Bound the shared sight line, so a nod or a tie-up never leaves just
    // one pupil pinned against the extremity of its socket.
    const yaw=sight.z*focal*lock/length+glance;
    const pitch=(.0015+sight.y*focal)*lock/length-.038*repose+.005*sin(phase*16);
    const limit=mix(.521-.213*tie,.285,repose);
    const up=Math.max(-.224+.093*repose+.14*tie,Math.min(.247-.075*repose,pitch));
    const across=Math.max(-limit,Math.min(limit,yaw));
    target.set(.0697+length,.1145+up*length,across*length);
    lift=smooth((up+.024)/.248);
  }
  function narrow(time:number,fatigue:number,effort:number,hit:number) {
    const phase=(time+.744*id+.735*repose)%4.09;
    const involuntary=bump(phase-.49,(phase<.49?.039:.069)*(1+.39*fatigue+.89*repose));
    const reflex=smooth((strike-.132)/.486);
    const flinch=bump(strike-.323,.238)*smooth(strike/.157);
    const closure=Math.max(involuntary,reflex,.169*effort+.117*fatigue+.25*hit+.235*tie+
      repose*(.123+.052*sin(2.84*time)+.24*bump(phase-2.18,.34)));
    lids.morphTargetInfluences![0]=sat(closure);
    compression.value=smooth((closure-.28)/.53);
    lids.morphTargetInfluences![1]=lift*(1-sat(closure));
    lids.morphTargetInfluences![2]=hitSide<0 ? flinch*(1-closure):0;
    lids.morphTargetInfluences![3]=hitSide>0 ? flinch*(1-closure):0;
    return {strike,hitSide,closure,repose,flinch};
  }
  return {lids,focus,narrow};
}
