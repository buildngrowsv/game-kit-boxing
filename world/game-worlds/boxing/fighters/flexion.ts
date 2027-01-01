import type { BufferGeometry } from "three";
import { abs,bump,cos,mix,sin,smooth } from "./loft";

// Corrective shapes measured in the midway frame between the humerus and
// forearm. A straight interpolation of the bones turns the inner elbow
// inside out near a tight guard. Carry each tissue pad down the plane of
// contact, then invert the local skin blend to store a bind-space shape.
const bends=[1.43,2.01,2.42,2.75];
export function elbowShapes(geometry:BufferGeometry,girth:number) {
  const point=geometry.getAttribute("position");
  const weights=geometry.getAttribute("skinWeight");
  const poses=bends.map(angle=>{
    const copy=geometry.clone(), shape=copy.getAttribute("position");
    const c=cos(angle*.5), s=sin(angle*.5);
    const flex=smooth((angle-.69)/1.89);
    for(let i=0;i<point.count;i++) {
      const x=point.getX(i),y=point.getY(i),z=point.getZ(i);
      const length=abs(y);
      if(length>=.218)continue;
      const taper=smooth((.218-length)/.05);
      const radialis=bump(y-.037,.024,x-.012,.025);
      const bicep=bump(y+.135,.049)*smooth(x/.024)*taper;
      const tricep=bump(y+.16,.044)*smooth(-x/.047)*taper;
      const flexor=bump(y-.073,.056)*smooth(x/.031);
      const radius=x*girth*(1+flex*(.094*bicep-.044*tricep+.049*flexor));
      const reach=length+flex*.0039*bicep;
      const blend=1-weights.getY(i);
      const a=1-blend*(1-c),b=blend*s;
      const X=a*radius+b*reach;
      const Y=a*reach-b*radius;
      const soft=smooth((x+.009)/.041)*taper;
      // The outer edge of the forearm is free to rotate. On the inner
      // edge, the pressure spreads toward the two tendons beside the crease.
      const touch=.051*girth*smooth((x+.002)/.042);
      const depth=c*length-s*touch;
      const crease=.5*(depth+Math.sqrt(depth*depth+.000068));
      const foldedY=crease*smooth(length/.034)+.0047*smooth(length/.107)*flex;
      const foldedX=(radius*c+reach*s)+(.044-.029*c)*bump(length,.034)*flex;
      const collapse=soft*smooth((angle-.82)/1.28);
      const forward=mix(X,foldedX,collapse);
      const outward=mix(Y,foldedY,collapse);
      const inverse=1/(a*a+b*b);
      const rx=(a*forward-b*outward)*inverse/girth;
      const ry=(b*forward+a*outward)*inverse;
      const rz=z*(1+flex*(.059*soft*bump(length,.08)+.023*radialis+.053*bicep));
      shape.setXYZ(i,rx,y<0?-ry:ry,rz);
    }
    copy.computeVertexNormals();
    return {shape,normal:copy.getAttribute("normal")};
  });
  geometry.morphAttributes.position=poses.map(p=>p.shape);
  geometry.morphAttributes.normal=poses.map(p=>p.normal);
}

export function bendElbow(influence:number[],angle:number){
  for(let i=0;i<bends.length;i++){
    const target=bends[i];
    const previous=i ? bends[i-1] : 0;
    const next=bends[i+1];
    influence[i]=angle<=target ? Math.max(0,(angle-previous)/(target-previous)) :
      next?Math.max(0,(next-angle)/(next-target)):1;
  }
}
