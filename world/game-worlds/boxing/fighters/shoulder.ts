import { BufferAttribute, Sphere, type SkinnedMesh, type Mesh, type Bone, type Vector3 } from "three";
import { shoulderRowOffset } from "./anatomy";
import { Clay, bump, sin, cos, TAU, v, mix, type Look, smooth } from "./loft";

// Cut a socket out of the outer rib cage. The boundary runs from the pectoral
// tendon over the shoulder, back over the scapula and up under the axilla.
// Its winding is the reverse of the upper arm's for a right-handed stance.
const cols=56, rows=9;
function socket(body: SkinnedMesh,side: number) {
  const geometry=body.geometry, index=geometry.index!;
  const start=side<0?42:10;
  const keep=[];
  for(let i=0;i<index.count;i+=3) {
    const a=index.getX(i), b=index.getX(i+1), c=index.getX(i+2), first=Math.min(a,b,c);
    const row=Math.floor(first/65)-shoulderRowOffset, column=Math.min(a%65,b%65,c%65);
    if(row>=22 && row<38 && column>=start && column<start+12) continue;
    keep.push(a,b,c);
  }
  geometry.setIndex(keep);
  const contour=[];
  for(let j=0;j<cols;j++) {
    const u=j<=8 ? 0 : j<=20 ? j-8 : j<=36 ? 12 : j<=48 ? 48-j : 0;
    const row=j<=8 ? 30+j : j<=20 ? 38 : j<=36 ? 58-j : j<=48 ? 22 : j-26;
    contour.push((row+shoulderRowOffset)*65+(side<0 ? 54-u:10+u));
  }
  // Bevel the cut in the rib cage itself, including every corrective pose.
  // This avoids a squared edge poking through as the trapezius rolls.
  const fields=[geometry.getAttribute("position"),geometry.getAttribute("normal"),
    geometry.getAttribute("skinWeight"),geometry.getAttribute("color"),geometry.getAttribute("uv"),
    ...geometry.morphAttributes.position!,...geometry.morphAttributes.normal!];
  for(const j of [8,20,36,48]){
    const span=j<=20?4:2;
    for(const field of fields)for(let d=0;d<field.itemSize;d++){
      const a=field.getComponent(contour[j-span],d);
      const b=field.getComponent(contour[j],d);
      const c=field.getComponent(contour[j+span],d);
      for(let k=1-span;k<span;k++) {
        const t=.5+.5*k/span;
        field.setComponent(contour[j+k],d,(1-t)**2*a+2*t*(1-t)*b+t*t*c);
      }
    }
  }
  return contour;
}

const read=(buffer: BufferAttribute,i: number)=>v(buffer.getX(i),buffer.getY(i),buffer.getZ(i));
const attribute=(source: Mesh,key: string)=>source.geometry.getAttribute(key) as BufferAttribute;
const bezier=(out: Vector3,a: Vector3,b: Vector3,c: Vector3,d: Vector3,t: number)=>{
  const h=1-t;
  return out.copy(a).multiplyScalar(h*h*h).addScaledVector(b,3*t*h*h).addScaledVector(c,3*t*t*h).addScaledVector(d,t*t*t);
};

// The annulus shares the exact positions and normals of the two skinned
// boundaries, even when the upper arm rotates past horizontal. All samples
// remain in boxer space. Only these nine short strips need CPU deformation.
export function shoulder(body: SkinnedMesh,arm: SkinnedMesh,first: Bone,look: Look,side: number) {
  const contour=socket(body,side);
  const socketBone=body.skeleton.bones[side<0 ? 3:4];
  const neckBone=body.skeleton.bones[2];
  const material=new Clay();
  const loops=contour.map((i,j)=>{
    // The biceps faces into the elbow fold. The deltoid wraps around the
    // shaft before meeting that fold, a little under a tenth of a turn.
    const end=(-side*(j-5)+cols)%cols;
    const anchor=read(attribute(body,"position"),i), normal=read(attribute(body,"normal"),i);
    const delta=body.geometry.morphAttributes.position!.map(attr=>read(attr as BufferAttribute,i).sub(anchor));
    const become=body.geometry.morphAttributes.normal!.map(attr=>read(attr as BufferAttribute,i).sub(normal));
    const skin=attribute(body,"skinWeight");
    const a=read(attribute(body,"color"),i), b=read(attribute(arm,"color"),end);
    return {anchor,delta,normal,become,alpha:skin.getW(i),nape:skin.getZ(i),
      startColor:a, endColor:b, tip:read(attribute(arm,"position"),end), endNormal:read(attribute(arm,"normal"),end),
      top:sin(j*TAU/cols),across:cos(j*TAU/cols),head:bump(j-12.5,7.3)*.004+bump(j-21.6,5.3)*.003,
      anterior:bump((j>cols*.5+7.24?j-cols:j)-7.24,4.93),
      start:v(),out:v(),end:v(),into:v(),A:v(),D:v(),inward:v()};
  });
  material.grid(rows,cols,(u,t)=>{
    const a=u*TAU;
    return [.091*cos(a),.49+.08*sin(a),side*(.16+.086*t),look.skin];
  },true,side>0);
  const mesh=material.finish("Deltoid • clavicular, acromial and spinal divisions",.49,true);
  mesh.geometry.boundingSphere=new Sphere(v(0,1.235,0),.91);
  const color=attribute(mesh,"color"), uv=attribute(mesh,"uv");
  const pos=attribute(mesh,"position"), norm=attribute(mesh,"normal");
  const temp=v(), a=v(), b=v(), dir=v(), offset=v(), axis=v();
  const centre=v(),vault=v(),mid=v(),guide=v(),tangentEnd=v(),bulge=v();
  for(let j=0;j<=cols;j++){
    const l=loops[j%cols];
    for(let k=0;k<=rows;k++){
      const t=k/rows, i=k*(cols+1)+j;
      const c=temp.copy(l.startColor).lerp(l.endColor,t);
      const relief=bump(t-.58,.345)*(.066*cos(j*TAU/cols)-.29*bump(j-42,7)+.062);
      color.setXYZ(i,c.x*(1+relief),c.y*(1+relief),c.z*(1+relief));
      uv.setXY(i,j*5/cols,t*1.35);
    }
  }
  const tangent=new Float32Array(pos.count*3);
  const points=pos.array;
  const arcs=Array.from({length:rows+1},(_,k)=>sin(k*Math.PI/rows)**2);
  function update(){
    const morph=body.morphTargetInfluences!;
    axis.set(0,1,0).applyQuaternion(first.quaternion);
    // Build the deltoid around the actual humeral head. Its acromial
    // division follows the raised scapula, rather than the elbow's roll.
    centre.copy(first.position).addScaledVector(axis,-.307*first.scale.y);
    vault.set(.012,.492,side*.185).add(socketBone.position).multiply(body.scale)
      .applyQuaternion(body.quaternion).add(body.position);
    centre.lerp(vault,.24);
    const engaged=morph[side<0 ? 0:1];
    const lifted=smooth((socketBone.position.y-.017)/.017);
    bulge.set(.015+.009*lifted,-.0035,0).multiply(body.scale).applyQuaternion(body.quaternion);
    for(let j=0;j<cols;j++){
      const l=loops[j];
      const {start,end,A,D}=l;
      start.copy(l.anchor).addScaledVector(l.delta[0],morph[0]).addScaledVector(l.delta[1],morph[1]).addScaledVector(l.delta[2],morph[2]);
      if(l.nape) start.lerp(temp.copy(start).applyQuaternion(neckBone.quaternion).add(neckBone.position),l.nape);
      start.addScaledVector(socketBone.position,l.alpha);
      start.multiply(body.scale).applyQuaternion(body.quaternion).add(body.position);
      A.copy(l.normal).addScaledVector(l.become[0],morph[0]).addScaledVector(l.become[1],morph[1]).addScaledVector(l.become[2],morph[2]);
      if(l.nape) A.lerp(temp.copy(A).applyQuaternion(neckBone.quaternion),l.nape);
      A.divide(body.scale).applyQuaternion(body.quaternion).normalize();
      end.copy(l.tip).multiply(first.scale).applyQuaternion(first.quaternion).add(first.position);
      D.copy(l.endNormal).multiply(first.scale).applyQuaternion(first.quaternion).normalize();
    }
    for(let j=0;j<cols;j++){
      const {start,end,out,into,A,D,top,across,head,inward,anterior}=loops[j];
      const next=loops[(j+1)%cols], prev=loops[(j+cols-1)%cols];
      // The initial derivative points into the cut-out. At the four turns
      // of the socket this bisects the corner on the tangent plane.
      inward.subVectors(next.start,prev.start).cross(A).multiplyScalar(-side).normalize();
      dir.subVectors(end,start);
      const length=dir.length();
      const cap=smooth((top+.8)/1.65);
      const gather=smooth((-dir.dot(A)-.011)/.044)*smooth((.034-dir.dot(inward))/.043)*(1-.77*anterior);
      const reversal=smooth((-dir.dot(inward)-.017)/.05);
      offset.set(.079*across,.074*top-.012+.019*engaged,side*(.018+.043*top));
      guide.copy(offset).multiply(body.scale).applyQuaternion(body.quaternion).add(centre);
      const advance=Math.min(.074,.44*length+.022);
      out.subVectors(guide,start).addScaledVector(dir,.41);
      out.addScaledVector(A,-out.dot(A)).clampLength(0,advance).multiplyScalar(.54+.38*cap);
      out.addScaledVector(inward,Math.max(0,.013+.021*cap+.013*reversal-out.dot(inward))).add(start);
      tangentEnd.copy(axis).addScaledVector(D,-axis.dot(D));
      into.copy(tangentEnd).multiplyScalar(-advance*(.30+.38*cap)).add(end);
      bezier(mid,start,out,into,end,.5);
      const tension=(.37+.32*cap)*(.9-.12*engaged);
      guide.sub(mid).clampLength(0,.06).multiplyScalar(tension);
      // When the humerus presses past the armpit, the tissue folds inward
      // from the rib edge. Do not make a ridge outside the chest first.
      guide.addScaledVector(A,-gather*(Math.max(0,guide.dot(A))+.012));
      // On the rising tell, the anterior deltoid bunches above the
      // pectoralis tendon as the elbow drops behind the raised clavicle.
      guide.addScaledVector(bulge,anterior*(1-.78*engaged));
      // The deltoid stretches over the head of the humerus in a cross.
      // Distribute this stretch along the chord instead of letting the
      // final few rows crowd into a trench at the arm attachment.
      const protract=engaged*smooth((top+.11)/.97);
      const inverseLength=1/Math.max(.0025,length*length);
      for(let k=0;k<=rows;k++) {
        const t=k/rows, i=k*(cols+1)+j;
        bezier(temp,start,out,into,end,t);
        const arc=arcs[k];
        temp.addScaledVector(guide,arc);
        const pad=(.0027+.0062*cap+head)*arc*(1-.82*gather);
        temp.addScaledVector(A,pad*(1-t)).addScaledVector(D,pad*t);
        if(k>0&&k<rows&&protract>0){
          const along=offset.subVectors(temp,start).dot(dir)*inverseLength;
          temp.addScaledVector(dir,(t-along)*protract);
          temp.y+=.011*protract*arc*(1.3-t);
        }
        pos.setXYZ(i,temp.x,temp.y,temp.z);
        if(!j) pos.setXYZ(i+cols,temp.x,temp.y,temp.z);
      }
    }
    // Spread tension around the tendon. Preserve the two driven edge rings
    // exactly. This relaxes the four corners of the original socket topology.
    const step=(cols+1)*3;
    for(let pass=0;pass<6;pass++) {
      for(let k=1;k<rows;k++) for(let j=0;j<cols;j++) {
        const i=k*step+j*3;
        const prev=j===0 ? i+(cols-1)*3:i-3;
        for(let d=0;d<3;d++) tangent[i+d]=points[i+d]*.34+.235*(points[prev+d]+points[i+3+d])+.095*(points[i-step+d]+points[i+step+d]);
        if(j===0) for(let d=0;d<3;d++) tangent[i+cols*3+d]=tangent[i+d];
      }
      points.set(tangent.subarray(step,rows*step),step);
    }
    for(let j=0;j<cols;j++) {
      const l=loops[j];
      for(let k=0;k<=rows;k++){
        const i=k*(cols+1)+j;
        if(!k) temp.copy(l.A);
        else if(k===rows) temp.copy(l.D);
        else {
          a.fromBufferAttribute(pos,i+1); b.fromBufferAttribute(pos,j?i-1:i+cols-1); a.sub(b);
          b.fromBufferAttribute(pos,i+cols+1); temp.fromBufferAttribute(pos,i-cols-1); b.sub(temp);
          temp.crossVectors(a,b).multiplyScalar(side).normalize();
          const edge=Math.min(k,rows-k);
          if(edge<3) temp.lerp(k<3?l.A:l.D,mix(.65,.17,edge/3)).normalize();
          // The tendon turns tightly beneath the rolled clavicle. Blend
          // its field with the two boundary normals through the soft pad.
          if(l.anterior>.015){
            a.copy(l.A).lerp(l.D,k/rows).normalize();
            temp.lerp(a,.38*l.anterior*arcs[k]*(1-.79*engaged)).normalize();
          }
        }
        norm.setXYZ(i,temp.x,temp.y,temp.z);
        if(!j) norm.setXYZ(i+cols,temp.x,temp.y,temp.z);
      }
    }
    pos.needsUpdate=norm.needsUpdate=true;
  }
  return {mesh,update};
}
