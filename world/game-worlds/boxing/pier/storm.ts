import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments, Points, Scene,
  ShaderMaterial,
} from "three";
import { type Point, sequence, TAU } from "./fabrication";

/** The lamps themselves are turned glass. Only their scattered light is
 * additive. It is depth-tested against the trusses, the gloves and crowd. */
export function glints(scene:Scene,lights:Point[],radius:number){
  const geometry=new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(lights.flat(),3));
  const mat=new ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,blending:AdditiveBlending,
    uniforms:{radius:{value:radius}},
    vertexShader:`
      uniform float radius;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(815.*radius/-mv.z,3.,92.);
        mv.z+=.08;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float h=exp(-4.*r)*smoothstep(0.,.32,1.-r);
        gl_FragColor=vec4(1.,.48,.125,h*.68);
      }`,
  });
  const ghosts=new Points(geometry,mat);
  ghosts.name="Tungsten halation";
  scene.add(ghosts);
}

export function squall(scene:Scene) {
  const rand=sequence(8499);
  const num=3120;
  const streaks=Array.from({length:num},()=>[rand()*18-9,rand()*11,rand()*18-9,6.7+rand()*3.3,.074+.11*rand()]);
  const geom=new BufferGeometry();
  const coords=new Float32BufferAttribute(new Float32Array(num*6),3);
  geom.setAttribute("position",coords);
  const rain=new LineSegments(geom,new LineBasicMaterial({color:0xfadfbf,opacity:.161,transparent:true,depthWrite:false}));
  rain.name="Salt rain";
  rain.frustumCulled=false;
  scene.add(rain);
  const count=96;
  const puddles=Array.from({length:count},()=>[rand()*5.65-2.825,rand()*5.65-2.825,rand()*7]);
  const wet=new BufferGeometry();
  const rings=new Float32BufferAttribute(new Float32Array(count*8*6),3);
  wet.setAttribute("position",rings);
  const splashes=new LineSegments(wet,new LineBasicMaterial({color:0xffedc9,opacity:.28,transparent:true,depthWrite:false}));
  splashes.name="Spatter on the canvas";
  splashes.frustumCulled=false;
  scene.add(splashes);
  return (t:number)=>{
    for(let i=0;i<num;i++){
      const [x,y,z,s,len]=streaks[i];
      const top=8-(s*t+y)%11;
      const a=x-top*.17+.128*Math.sin(t*.74+z*.21);
      coords.setXYZ(i*2,a,top,z);
      coords.setXYZ(i*2+1,a-len*.17,top+len,z+len*.117);
    }
    coords.needsUpdate=true;
    for(let j=0;j<count;j++){
      const [x,z,phase]=puddles[j];
      const age=(t*1.32+phase)%1;
      for(let i=0;i<16;i++){
        const theta=Math.floor((i+1)*.5)*TAU/8;
        const r=.007+.032*age;
        rings.setXYZ(j*16+i,x+Math.cos(theta)*r,.006*Math.sin(6.28*age),z+Math.sin(theta)*r);
      }
    }
    rings.needsUpdate=true;
  };
}

/** The wetted canvas reflects the actual hanging cables in world space.
 * Intersect a reflected ray with the two perpendicular banks of lamps and
 * find the closest bulb on each sagging cable. A thin film around each fresh
 * drop breaks the reflection and exposes areas of rough underlying canvas. */
export function weatherCanvas(material:import("three").MeshStandardMaterial,wet:boolean) {
  const elapsed={value:0};
  material.customProgramCacheKey=()=>wet?"pier9-wet-canvas":"pier9-cloth";
  material.onBeforeCompile=shader=>{
    shader.uniforms.pierSecond=elapsed;
    shader.vertexShader="varying vec3 matPosition;\n"+shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
       matPosition=(modelMatrix*vec4(transformed,1.)).xyz;`);
    shader.fragmentShader=`
      varying vec3 matPosition;
      uniform float pierSecond;
      float pierHash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1017,.11349,.1419));
        q+=dot(q,q.yzx+21.33);
        return fract((q.x+q.y)*q.z);
      }
      float pierWet(vec2 p){
        vec2 lo=floor(p), w=fract(p);w=w*w*(3.-2.*w);
        return mix(mix(pierHash(lo),pierHash(lo+vec2(1.,0.)),w.x),
          mix(pierHash(lo+vec2(0.,1.)),pierHash(lo+1.),w.x),w.y);
      }
      float pierLampRow(vec3 pos,vec3 ray){
        float distanceToRail=(sign(ray.z)*5.28-pos.z)/max(.001,abs(ray.z))*sign(ray.z);
        vec3 hit=pos+distanceToRail*ray;
        float nearest=clamp(floor(hit.x/.44+.5),-12.,12.)*.44;
        float h=4.075-1.19*(1.-nearest*nearest/27.8784);
        vec2 offset=(hit.xy-vec2(nearest,h))*vec2(.85,.39);
        float d=dot(offset,offset);
        return exp(-158.*d)*1.76+.127*exp(-9.3*d);
      }
    `+shader.fragmentShader.replace("#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
       vec2 p9Uv=matPosition.xz;
       float p9Weave=pierHash(floor(p9Uv*514.));
       float p9Wash=pierWet(p9Uv*3.7)*.5+pierWet(p9Uv*14.)*.27+pierWet(p9Uv*60.)*.23;
       mat2 p9Twist=mat2(.83,-.56,.56,.83);
       float p9Fibre=pierWet(p9Twist*p9Uv*vec2(16.,261.));
       float p9Nick=pierWet((p9Twist*p9Twist)*p9Uv*vec2(111.,4.));
       float p9Scuff=smoothstep(.57,.85,p9Nick*.39+p9Weave*.33+p9Fibre*.28);
       float p9Pigment=smoothstep(.017,.105,diffuseColor.r-.37*diffuseColor.b);
       vec3 p9Cloth=mix(vec3(.006,.012,.025),diffuseColor.rgb,.49+.27*p9Wash);
       diffuseColor.rgb=mix(p9Cloth,diffuseColor.rgb*vec3(1.11,.99,.82),p9Pigment);
       diffuseColor.rgb*=.41+.74*p9Wash+.26*p9Weave+.20*p9Fibre;
       diffuseColor.rgb+=vec3(.071,.06,.041)*p9Scuff*(.049+.28*p9Wash);
       ${wet?`
       vec2 p9Field=p9Uv*6.;
       vec2 p9Cell=floor(p9Field);
       float p9Start=pierHash(p9Cell);
       float p9Phase=fract(pierSecond*1.36+p9Start*8.);
       vec2 p9Drip=fract(p9Field)-.24-.52*vec2(pierHash(p9Cell+1.),pierHash(p9Cell+5.));
       float p9Radius=length(p9Drip);
       float p9Ring=(1.-p9Phase)*step(.69,p9Start)*(1.-smoothstep(0.,.06,abs(p9Radius-.32*p9Phase)));
       float p9Spread=.59*pierWet(p9Uv*3.)+.24*pierWet(p9Uv*15.)+.17*pierWet(p9Uv*40.);
       float p9Pool=smoothstep(.36,.77,p9Spread+p9Weave*.091);
       roughnessFactor=mix(.793,.336,p9Pool)+p9Weave*.097;
       diffuseColor.rgb*=mix(.906,.58,p9Pool);`:`
       roughnessFactor=.918+p9Wash*.077-p9Scuff*.108;
       diffuseColor.rgb*=mix(vec3(.635,.733,.906),vec3(1.08,1.04,.976),p9Pigment);
       `}`)
      .replace("#include <opaque_fragment>",
      wet?`// The low sun spreads across rough sailcloth. The lamp
       // streaks stay more concentrated in pools left by passing boots.
       float p9Y=dot(outgoingLight,vec3(.23,.67,.10));
       outgoingLight/=1.+max(0.,p9Y-.086)*1.74;
       vec3 p9Norm=transformNormalByInverseViewMatrix(normal,viewMatrix);
       p9Norm.xz+=vec2(p9Fibre-.5,p9Weave-.5)*vec2(.126,.212)
          +vec2(.011,.031)*(p9Wash-.5)+.083*p9Ring*p9Drip/(.01+p9Radius);
       vec3 p9Ray=reflect(normalize(matPosition-cameraPosition),normalize(p9Norm));
       float p9Reflected=pierLampRow(matPosition,p9Ray)+pierLampRow(matPosition.zyx,p9Ray.zyx);
       outgoingLight+=vec3(1.,.657,.352)*(p9Reflected*(.063+.771*p9Pool)*(.08+.89*p9Weave)+p9Ring*.114);
       #include <opaque_fragment>`:`// Rough dyed canvas scatters the low sun. The chalk crest
       // remains brighter than the worn blue weave beside it.
       outgoingLight*=mix(vec3(.813,.857,.927),vec3(1.),p9Pigment);
       #include <opaque_fragment>`);
  };
  return (t:number)=>{elapsed.value=t;};
}
