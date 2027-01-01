import { Bone, Float32BufferAttribute, Skeleton, SkinnedMesh, Sphere, Uint16BufferAttribute, type Mesh, type Vector3, type Quaternion } from "three";
import { bendElbow, elbowShapes } from "./flexion";
import { type Clay, bump, sides, smooth, v } from "./loft";

// A small, continuous skin around the elbow/knee with a third envelope on the
// bisection plane to carry the volume of the joint through acute flexion.
export function hinge(clay: Clay, pivot: number, title: string, spread: number, elbow=false,girth=1) {
  const {geometry,material} = clay.finish(title,.51);
  geometry.translate(0,-pivot,0);
  const points = geometry.getAttribute("position");
  const ids: number[] = [], weights: number[] = [];
  for (let i=0;i<points.count;i++) {
    const y = points.getY(i);
    const crease=elbow ? smooth((points.getX(i)+.019)/.068) : 0;
    const blend = smooth((Math.abs(y)-.002)/(spread*(1+.933*crease)));

    ids.push(0,1,2,0);
    weights.push(y<0 ? blend : 0, 1-blend, y>0 ? blend : 0, 0);
  }
  geometry.setAttribute("skinIndex",new Uint16BufferAttribute(ids,4));
  geometry.setAttribute("skinWeight",new Float32BufferAttribute(weights,4));
  if(elbow)elbowShapes(geometry,girth);
  else {
    // The two gastrocnemius heads shorten toward the knee when the heel
    // leaves the deck. Loaded flexion instead broadens the soleus below it.
    const shapes=[false,true].map(heel=>{
      const copy=geometry.clone(), pos=copy.getAttribute("position");
      for(let i=0;i<pos.count;i++){
        const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
        if(y<-.253 || y>.156)continue;
        const fade=smooth((.252+y)/.058)*smooth((.156-y)/.056);
        const back=smooth(-x/.044), front=smooth(x/.04);
        const head=bump(y+.152-.19*z,.065,Math.abs(z)-.026,.033)*back*fade;
        const soleus=bump(y+.18,.06,x+.021,.031)*fade;
        const hollow=bump(y+.037,.042)*back;
        const thigh=bump(y-.097,.055)*front*fade;
        const patella=bump(y-.002,.04,z,.032)*front;
        if(heel)pos.setXYZ(i,x-.0039*head+.003*soleus,y+.007*head+.004*soleus,
          z*(1+.05*head-.025*soleus));
        else pos.setXYZ(i,x+.0032*thigh+.0023*patella-.0038*hollow+.0048*head,
          y-.004*thigh-.005*head,z*(1+.046*thigh+.037*soleus+.062*hollow));
      }
      copy.computeVertexNormals();
      return {pos,normal:copy.getAttribute("normal")};
    });
    geometry.morphAttributes.position=shapes.map(s=>s.pos);
    geometry.morphAttributes.normal=shapes.map(s=>s.normal);
  }
  const mesh = new SkinnedMesh(geometry,material);
  mesh.name = title;
  mesh.castShadow = mesh.receiveShadow = true;
  const first = new Bone(), joint = new Bone(), last = new Bone();
  const bones=[first,joint,last];
  mesh.add(...bones);
  mesh.bind(new Skeleton(bones));
  mesh.boundingSphere = new Sphere(v(0,.89),1.22);
  const limb=v();
  function meet() {
    const angle=first.quaternion.angleTo(last.quaternion);
    const flex=mesh.morphTargetInfluences!;
    if(elbow)bendElbow(flex,angle);
    else{
      const ankle=limb.set(0,-.427*first.scale.y,0).applyQuaternion(first.quaternion).add(first.position);
      flex[0]=smooth((angle-.25)/1.4);
      flex[1]=smooth((ankle.y-.093)/.095)*(1-.72*smooth((angle-1.36)/.79));
    }
    joint.position.copy(first.position);
    joint.quaternion.copy(first.quaternion).slerp(last.quaternion,.5);
    joint.scale.copy(first.scale).lerp(last.scale,.5);
  }
  return {first,last,mesh,meet};
}

// Scapular rotation and rhomboid contraction. Store both the new silhouette
// and its normal field. Interpolation is done on the GPU with the vertex skin.
export function shoulderBlades(mesh: Mesh) {
  const geo = mesh.geometry;
  const positions = geo.getAttribute("position");
  const targets = [...sides,0].map(side=>{
    const pos = positions.clone();
    for(let i=0;i<pos.count;i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if(!side) {
        const wall=smooth(x/.057);
        const compression=bump(y-.224,.074,z-.035,.075)*wall*smooth((.352-y)/.053);
        pos.setXYZ(i,x-.031*compression,y-.014*compression,z+.004*compression);
        continue;
      }
      const back = smooth(-x/.046);
      const w = side*z;
      const line = bump(y-.379-.42*w,.082,w-.09,.047);
      const blade = bump(w-.112,.067,y-.445,.085);
      const lat = bump(w-.123,.045,y-.321,.107);
      const shoulder = bump(w-.159,.057,y-.502,.061);
      const pectoral=bump(w-.097,.064,y-.419,.084)*smooth(x/.07);
      const clavicle=bump(w-.116,.085,y-.512,.052);
      const shrug=bump(w-.085,.065,y-.545,.048);
      const trapezius=bump(y-.571+.31*w,.041,w-.082,.062);
      const spine=bump(y-.432-.37*w,.016,w-.109,.048);
      const centre=bump(w-.077,.034,y-.456,.087);
      const collar=bump(y-.521-.18*w,.017,w-.078,.064);
      const tendon=bump(y-.397-.62*w,.029,w-.131,.038);
      const pecMinor=bump(y-.429,.04,w-.064,.037)*smooth(x/.06);
      // The blade sweeps forward around the ribs. Its inferior angle moves
      // out and up as the opposite blade draws toward the spine. Follow the
      // same line of tension down through the external oblique.
      const sweep=bump(w-.125,.076,y-.421,.086)*back;
      const medial=bump(w-.059+.24*(y-.42),.014,y-.413,.052)*back;
      const tip=bump(w-.084,.029,y-.377,.025)*back;
      const retract=bump(w+.111,.071,y-.438,.091)*back;
      const gather=bump(w+.058,.026,y-.423,.083)*back;
      const serratus=bump(w-.135,.036,y-.329,.086);
      const oblique=bump(w-.085,.063,y-.257,.098)*smooth(x/.08);
      const transverse=bump(z,.102,y-.273,.114)*smooth(x/.09);
      pos.setXYZ(i,x+.028*shoulder+.021*pectoral+.009*pecMinor+.014*shrug+.008*collar+.009*tendon-
        back*(.009*line+.009*lat+.008*spine+.009*trapezius)+.014*sweep+.009*medial-.009*tip-
        .009*retract-.006*gather-.007*oblique-.006*transverse,
        y+.026*blade*back+.019*pectoral+.009*tendon+.014*clavicle+.021*shrug+.009*trapezius+
        .009*tip-.005*retract+.009*oblique-.005*transverse,
        z+side*(back*(.013*blade+.008*lat+.013*centre)+.01*sweep+.011*tip+.008*retract+
          .007*serratus-.012*pectoral-.009*pecMinor-.007*oblique-.004*transverse));
    }
    const changed = geo.clone();
    changed.setAttribute("position",pos);
    changed.computeVertexNormals();
    return {pos,normal:changed.getAttribute("normal")};
  });
  geo.morphAttributes.position = targets.map(t=>t.pos);
  geo.morphAttributes.normal = targets.map(t=>t.normal);
  mesh.updateMorphTargets();
  return (side: number,extension: number,tell: number,bodyHit:number) => {
    const weights = mesh.morphTargetInfluences;
    if (!weights) return;
    weights[0] = side < 0 ? extension : .5*tell;
    weights[1] = side > 0 ? extension : .5*tell;
    weights[2] = bodyHit*bodyHit;
  };
}

// The pelvis, clavicles and nape share one surface with the abdominal wall.
// A soft falloff along the obliques keeps the belt planted as the ribs turn.
export function spine(source: Mesh) {
  const {geometry,material}=source;
  const hips=new Bone(), ribs=new Bone(), nape=new Bone(), lead=new Bone(), rear=new Bone();
  const points=geometry.getAttribute("position");
  const ids: number[]=[], weights: number[]=[];
  for(let i=0;i<points.count;i++) {
    const y=points.getY(i), z=points.getZ(i);
    const neck=smooth((y-.55)/.124);
    const pelvis=1-smooth((y-.085)/.275);
    const shoulder=smooth((Math.abs(z)-.064)/.118)*smooth((y-.328)/.146)*(1-neck);
    ids.push(0,1,2,z<0 ? 3:4);
    weights.push(pelvis,Math.max(0,1-neck-pelvis-shoulder),neck,shoulder);
  }
  geometry.setAttribute("skinIndex",new Uint16BufferAttribute(ids,4));
  geometry.setAttribute("skinWeight",new Float32BufferAttribute(weights,4));
  const mesh=new SkinnedMesh(geometry,material);
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.name=source.name;
  mesh.add(hips,ribs,nape,lead,rear);
  mesh.bind(new Skeleton([hips,ribs,nape,lead,rear]));
  mesh.boundingSphere=new Sphere(v(0,.35),.61);
  const flex=shoulderBlades(mesh);
  return {mesh,ribs,apply(anchor: Vector3,head: Quaternion,waist: Quaternion,side: number,extension: number,wind: number,tell: number,guard: number,bodyHit=0) {
    flex(side,extension,wind,bodyHit);
    const inverse=mesh.quaternion.clone().invert();
    hips.quaternion.copy(inverse).multiply(waist);
    nape.quaternion.copy(inverse).multiply(head);
    nape.position.copy(anchor).sub(mesh.position).applyQuaternion(inverse).divide(mesh.scale)
      .sub(v(.018,.688,0).applyQuaternion(nape.quaternion));
    lead.position.set(side<0 ? .033*extension:-.008*extension,.019*guard-.011*tell+(side<0 ? .012*extension:0),0);
    rear.position.set(side>0 ? .033*extension:-.008*extension,.019*guard+.034*tell+(side>0 ? .012*extension:0),0);
  }};
}
