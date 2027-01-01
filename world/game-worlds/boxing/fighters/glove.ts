import {
  Float32BufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial,
  SphereGeometry, type Texture, Vector3,
} from "three";
import { Clay, type Look, type Point, type Ring, TAU, bump, cos, mix, noise, sin, smooth, v } from "./loft";
import { finish } from "./surfaces";

// The back, finger roll and thumb are cut independently. A point on a
// loft is a useful pattern coordinate for raised seams, thread and rain.
type Pattern = (turn:number,row:number)=>Point;
type Edge = (u:number,offset:number)=>Point;

function piping(c:Clay, at:Edge, dye:number, thread:number, stitches:number, thickness=.00124) {
  const path:Point[]=[];
  for(let i=0;i<=2*stitches;i++)path.push(at(i/(2*stitches),0));
  c.cord(path,thickness,dye,7);
  for(let i=0;i<stitches;i++){
    const u=(i+.08)/stitches, d=1/stitches;
    c.cord([at(u,.0004),at(u+.34*d,.00105),at(u+.706*d,.00044)],
      [.00031,.00066,.00031],thread,5);
  }
}

function mitt(c:Clay,look:Look,side:number) {
  // Each arc is sectioned from the narrow cuff to the broad contact ridge.
  // The change in section across the knuckles is subtler at the little finger.
  const back:Ring[]=[
    [-.023,.038,-.042,.045],[.009,.049,-.05,.052],[.039,.059,-.053,.064],
    [.058,.065,-.057,.071],[.08,.071,-.071,.081],[.104,.076,-.09,.086],
    [.129,.071,-.095,.088],[.157,.058,-.085,.078],[.175,.042,-.069,.063],
    [.188,.024,-.049,.045],[.194,.011,-.035,.03],[.197,0,-.023,.016],
    [.198,-.011,-.011,0]
  ];
  const upper=c.loft(back,104,look.kit,(x,y,z,a,u)=>{
    const palm=smooth(-cos(a)*2.4),sideZ=side*z;
    const sidePair=Math.min(1,Math.abs(u-.5)/.156);
    const f=Math.sqrt(smooth(1-sidePair*sidePair));
    // Hand-cut U. The rolled fingers curl into the same piece of leather
    // as the outer striking surface, leaving a deep shelf under the pad.
    const joint=.052+.062*f;
    const d=y-joint;
    const seat=bump(d,.012)*palm;
    const under=bump(d+.022,.024)*palm;
    const arch=bump(d-.018,.026)*palm;
    const fan=Math.atan2(sideZ,y-.029);
    const wick=sin(fan*33+2.2*sin(fan*5)+y*22+.9*sin(a*11));
    const fold=(.5+.5*wick)**4*bump(d-.012,.033)*palm;
    const quilt=sin(fan*63+1.31*sin(fan*8)+1.53*cos(a*11)-36*y);
    const pinch=bump(d-.012,.015)*Math.max(0,quilt)**3*palm;
    const ridge=.002*sin(125*sideZ+sin(y*46))*bump(y-.145,.04);
    const gather=.0022*sin(a*13-y*33)*bump(y-.03,.029);
    const strapPleat=bump(y-.039-.17*sideZ,.021);
    const edge=.004*strapPleat*Math.max(0,sin(21*a+.8*sin(a*6)+y*41))**3;
    // Turned leather gathers radially into a crescent. The relief dies
    // out before the apex to keep the nap continuous across the pad.
    const fade=1-smooth((y-.157)/.039);
    const relief=fade*(.009*arch-.012*seat-.009*under-.0052*fold-.0027*pinch+ridge+gather-edge);
    const shade=.887+fade*(.067*cos(a*3)+.06*sin(81*sideZ+73*y)+.114*arch
      -.358*seat-.15*under-.19*fold-.135*pinch-32*edge-.063*palm);
    const cap=bump(y-.181,.047);
    return [x+cos(a)*relief,y+.063*sideZ*cap+.0023*sin(a*7)*strapPleat
      +.00094*sin(131*sideZ+1.24)*cap*fade,z+sin(a)*relief,shade];
  },5);
  const raised=(t:number,k:number,h:number)=>{
    const pt=upper(t,k);
    pt[0]+=cos(t*TAU)*h;
    pt[2]+=sin(t*TAU)*h;
    return pt;
  };
  const crescent:Edge=(u,rise)=>{
    const theta=Math.PI*(u-.5);
    return raised(.5+.156*sin(theta),2.71+2.68*cos(theta),.00212+rise);
  };
  piping(c,crescent,look.dark,look.trim,38,.00123);
  // Welt folds back over the underside of the cuff. At each end the
  // arc turns under the elastic binding instead of stopping in the pad.
  for(const side of [-1,1]){
    piping(c,(u,rise)=>raised(.5+side*(.151+.005*u),1.24+1.47*u,.00121+rise),
      look.dark,look.piping,7,.00114);
    // Two fine cut lines follow the back panel. Thread runs flat across
    // the thumb side and rolls under the binding at the wrist.
    const cut:Edge=(u,rise)=>{
      const t=side*(.073+.041*u+.009*sin(6.2*u));
      return raised(t,.88+5.17*u,.00053+rise);
    };
    piping(c,cut,look.dark,look.trim,21,.00084);
  }
  return {upper,fold:upper};
}

function thumb(c:Clay,look:Look,side:number){
  // The inset web carries the base of the thumb into the heel of the hand.
  // Return its tip inside the deep shelf under the rolled fingers.
  const pad=c.loft([
    [-.004,-.014,-.035,.016,-.028*side],[.012,-.013,-.051,.026,-.039*side],
    [.026,-.012,-.065,.036,-.044*side],[.044,-.024,-.082,.044,-.044*side],
    [.061,-.03,-.091,.042,-.036*side],[.073,-.035,-.094,.038,-.026*side],
    [.08,-.041,-.092,.033,-.015*side],[.087,-.048,-.089,.026,-.006*side],
    [.095,-.052,-.082,.019,.005*side],[.103,-.061,-.069,.004,.014*side]
  ],52,look.kit,(x,y,z,a)=>{
    const r=.00226*bump(y-.043,.026);
    const ridge=Math.max(0,sin(15*a+66*y+.91*sin(6*a)))**3;
    return [x-r*ridge*cos(a),y+.0012*sin(a)*sin(y*35),z-r*ridge*sin(a),
      .845+.11*cos(a*2+.47)+.106*sin(y*74)-r*ridge*86];
  },4);
  piping(c,(u,rise)=>{
    const turn=.5-side*(.093+.051*sin(u*4.5));
    const pt=pad(turn,1.03+7.65*u);
    pt[0]+=cos(turn*TAU)*(.0013+rise);pt[2]+=sin(turn*TAU)*(.0013+rise);
    return pt;
  },look.dark,look.piping,23,.00124);
  return pad;
}

function straps(c:Clay,look:Look,side:number) {
  // The stockinette under the binding closes behind the flexing wrist.
  // Its rolled seam follows the first wrap even at full extension.
  c.loft([[-.076,0,0,0],[-.081,.027,-.027,.03],[-.086,.034,-.034,.037],
    [-.087,.038,-.038,.04]],40,0x927a67,(x,y,z,a,v)=>[
    x,y+v*.0042*sin(a),z,.46+v*.47+.065*sin(37*a)*v],2);
  // Four overlapping wraps seat inside a rolled leather liner.
  for(let k=0;k<4;k++){
    const r=.046+k*.0015;
    const y=-.088+k*.009;
    c.loft([[y,.034,-.034,.037],[y+.001,r,-r,r+.002],[y+.003,r+.001,-r-.001,r+.003],
      [y+.013,r+.0003,-r-.0003,r+.003],[y+.016,r-.003,-r+.003,r]],40,0xdfccad,
    (x,y,z,a)=>[x,y+.0042*sin(a+side*k*.42),z,.86+.078*cos(3*a)+.062*sin(44*a)],2);
  }
  const strap=c.loft([
    [-.067,.045,-.046,.046],[-.07,.055,-.052,.052],
    [-.066,.061,-.057,.059],[-.061,.061,-.057,.061],
    [-.057,.058,-.055,.06],[-.04,.059,-.056,.061],
    [-.024,.058,-.055,.062],[-.011,.06,-.057,.063],
    [.002,.064,-.059,.065],[.009,.066,-.061,.067],
    [.013,.067,-.06,.065],[.017,.065,-.058,.064],[.019,.055,-.048,.059],
  ],64,look.dark,(x,y,z,a)=>{
    const wr=.0017*sin(6*a+47*y)+.00091*sin(14*a+28*y);
    const raised=y<-.061||y>-.002;
    const wear=bump(y+.024,.036)*(.5+.5*sin(11*a+.59*sin(3*a)+12*y));
    return [x+wr*cos(a),y+.0067*sin(a+.42)+side*.002*sin(a*2),z+wr*sin(a),
      .88+.127*cos(8*a+74*y)+.22*wear,raised?look.piping:look.dark];
  },2);
  for(const row of [3.86,8.26]){
    piping(c,(u,rise)=>{
      const pt=strap(u,row);
      pt[0]+=(rise+.0001)*cos(TAU*u);
      pt[2]+=(rise+.0001)*sin(TAU*u);
      return pt;
    },look.dark,look.piping,44,.00086);
  }
  for(let j=0;j<5;j++){
    for(const sign of [-1,1]){
      const at=(step:number,s:number)=>{
        const pt=strap(.5+.045*s,4.22+.87*step);
        pt[0]-=.002;
        return pt;
      };
      const a=at(j,sign);
      c.stud(a,[.0018,.0035,.0035],look.trim,0,10);
      c.stud([a[0]-.0011,a[1],a[2]],[.0012,.002,.002],0x2c1820,0,8);
      if(j===4)continue;
      const b=at(j+1,-sign);
      const mid:Point=[-.06-.0025*sign,(a[1]+b[1])*.5,0];
      c.cord([a,[mid[0],mix(a[1],mid[1],.51),a[2]*.6],mid,
        [mid[0],mix(mid[1],b[1],.47),b[2]*.6],b],.00145,0xe6d6b6,7);
    }
  }
  const mark=(x:number,y:number):Point=>{
    const pt=strap(x*.052,6.33+y*1.51);
    pt[0]+=.001;
    return pt;
  };
  c.cord(Array.from({length:17},(_,i)=>mark(.8*cos(Math.PI*i/16),.8*sin(Math.PI*i/16))),.00148,look.trim,6);
  for(let j=0;j<3;j++)c.cord(Array.from({length:17},(_,i)=>mark(i*.1125-.9,-.096-.28*j+.046*cos(i*.75))),.00121,look.piping,6);
}

// Squeeze the striking cap, displacing stuffer into the side walls, and
// gather the cuff where a flexed wrist presses against it. Seam, lace and
// leather all use the same local strain field.
function pressures(geo:ReturnType<Clay["finish"]>["geometry"]){
  const pos=geo.getAttribute("position");
  const impact=new Float32Array(pos.count*3),flex=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const pad=bump(y-.152,.04);
    impact[3*i]=x*pad*.094;
    impact[3*i+1]=-.0215*smooth((y-.139)/.061);
    impact[3*i+2]=z*pad*.112;
    const bend=smooth((.036-y)*12),fold=bump(y+.019,.033);
    const pleat=.057*fold*sin(y*335+.94*sin(z*70));
    flex[3*i]=x*pleat-.012*bend;
    flex[3*i+1]=x*bend*.128;
    flex[3*i+2]=z*(pleat+.038*fold);
  }
  geo.morphTargetsRelative=true;
  geo.morphAttributes.position=[new Float32BufferAttribute(impact,3),new Float32BufferAttribute(flex,3)];
}

function beads(upper:Pattern,fold:Pattern,thumb:Pattern,side:number){
  const count=110;
  const water=new InstancedMesh(new SphereGeometry(1,7,5),new MeshStandardMaterial({
    color:0x819baa,roughness:.131,metalness:.67,transparent:true,opacity:.66,depthWrite:false,envMapIntensity:2.8,
  }),count);
  water.name="Rain beads • overhand and palm";
  water.frustumCulled=false;
  const tracks=Array.from({length:count},(_,i)=>{
    const surface=i<77?upper:i<109?fold:thumb;
    const a=noise(i*18+side)*.62+(i<77?-.31:.19);
    const start=3.1+noise(i*9+5)*(i<77?5.65:i<109?5:3.6);
    const run=(i%4===0?2.15:.12)*(.36+noise(i*4.654));
    const points=Array.from({length:9},(_,j)=>{
      const u=a+run*.0026*sin(j*.53+noise(i)*4.57);
      const r=start-run*j/8;
      const point=v(...surface(u,r));
      const dv=v(...surface(u,r+.014)).sub(point);
      const du=v(...surface(u+.0016,r)).sub(point);
      return point.addScaledVector(dv.cross(du).normalize(),.00026);
    });
    return {points,phase:noise(i*134+side),r:.00058+.00137*noise(i*37+15)**3,speed:.3+.19*noise(i*.84+56),run};
  });
  const mat=new Matrix4(),p=new Vector3();
  return {water,fall(t:number,force:number){
    for(const [i,track] of tracks.entries()){
      const f=(track.phase+t*track.speed)%1;
      const step=f*f*7.99,idx=Math.floor(step);
      p.lerpVectors(track.points[idx],track.points[idx+1],step-idx);
      const r=track.r*smooth(f/.14)*smooth((1-f)/.09)*(1-force*.83);
      mat.makeScale(r,r*(1+track.run*.48*f),r).setPosition(p);
      water.setMatrixAt(i,mat);
    }
    water.instanceMatrix.needsUpdate=true;
  }};
}

export function makeGlove(look:Look,side:number,wet:boolean,hide?:Texture){
  const c=new Clay();
  const {upper,fold}=mitt(c,look,side);
  const pad=thumb(c,look,side);
  straps(c,look,side);
  const mesh=c.finish("Eight-ounce leather • rolled knuckles and wrapped thumb",.43);
  pressures(mesh.geometry);
  mesh.updateMorphTargets();
  finish(mesh,"leather",hide,wet);
  const mat=mesh.material;
  if(hide){
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`
        vec2 grainUV=vMapUv*vec2(.477,.515);
        float luma=texture2D(map,grainUV).r;
        float tint=clamp(.057+luma*2.91,.29,1.62);
        diffuseColor.rgb *= tint;
        diffuseColor.rgb += .033*smoothstep(.46,.66,luma);
      `).replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.144*(.34-luma),.16,.68);
      `);
    };
    mat.customProgramCacheKey=()=>"pier9-hide";
  }
  mat.normalScale.setScalar(wet?.393:.365);
  mat.roughness=wet?.429:.483;
  const rain=wet?beads(upper,fold,pad,side):null;
  if(rain)mesh.add(rain.water);
  return {mesh,pose(t:number,contact:number,wrist:number){
    mesh.morphTargetInfluences![0]=contact;
    mesh.morphTargetInfluences![1]=wrist;
    rain?.fall(t,contact);
  }};
}
