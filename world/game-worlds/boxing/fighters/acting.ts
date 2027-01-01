import type { Mesh } from "three";
import { abs,bump,smooth } from "./loft";

// Displace the actual cheek, brow, beard and jaw together. All responses
// are replayable from the current instant, including a backwards tape seek.
export function facialMovement(mesh:Mesh) {
  const geometry=mesh.geometry;
  const neutral=geometry.getAttribute("position");
  const poses=Array.from({length:8},(_,i)=>{
    const shape=neutral.clone();
    const side=i===0||i===6?-1:1;
    for(let j=0;j<shape.count;j++) {
      const x=neutral.getX(j),y=neutral.getY(j),z=neutral.getZ(j);
      const front=smooth((x-.014)/.052);
      if(!front)continue;
      const eye=smooth((abs(y-.114)-.007)/.014);
      if(i<=1) {
        const pad=bump(y-.066,.035,z-side*.042,.034)*front*eye;
        const temple=bump(y-.098,.025,z-side*.054,.031)*front*eye;
        const jaw=bump(y-.022,.022,z,.071)*front;
        const muzzle=bump(y-.047,.021,z,.026);
        const crush=pad*(1-.82*muzzle);
        shape.setXYZ(j,x-.0162*crush-.003*temple-.0039*jaw,y+.0047*crush,
          z-side*(.0058*crush+.0037*jaw));
      }else if(i===2) {
        const brow=bump(y-.132,.009,abs(z)-.021,.026)*front;
        const glabella=bump(y-.144,.016,abs(z)-.006,.0027)*front;
        const flehmen=bump(y-.066,.014,abs(z)-.023,.009)*front;
        const cheek=bump(y-.091,.015,abs(z)-.049,.023)*front;
        shape.setXYZ(j,x+.0019*brow-.0022*glabella+.0016*cheek,
          y-.0021*brow+.0019*cheek+.00086*flehmen,z*(1-.041*brow+.022*flehmen));
      }else if(i===3) {
        const bag=bump(y-.097,.0077,z+.044,.016)*front;
        const swelling=bump(y-.09,.014,z+.047,.018)*front;
        const jaw=bump(y-.016,.021,z,.08)*front;
        shape.setXYZ(j,x+.0027*swelling+.0015*bag-.00085*jaw,
          y+.0013*bag-.0026*jaw,z-.0017*swelling);
      }else if(i===4) {
        const opening=smooth((.052-y)/.021)*front;
        const chin=bump(z,.029,y-.025,.025);
        const flare=bump(y-.076,.009,abs(z)-.014,.006)*front;
        shape.setXYZ(j,x-.0016*opening+.0013*flare,y-opening*(.0029+.0029*chin)+.0007*flare,
          z*(1+.109*flare));
      }else if(i===5){
        // Unpin the inner end of the brow. The lifted shelf also carries
        // the individual brow hairs, so the crease relaxes under them.
        const medial=bump(y-.127,.012,abs(z)-.018,.018)*front*smooth((y-.117)/.006);
        const temporal=bump(y-.135,.007,abs(z)-.059,.011)*front;
        const crease=bump(y-.142,.013,abs(z)-.007-.14*(y-.139),.0036)*front;
        const cheek=bump(y-.079,.021,abs(z)-.041,.022)*front;
        shape.setXYZ(j,x-.0017*medial+.0022*crease-.0012*cheek,
          y+.0063*medial-.0028*temporal-.00184*cheek,z*(1+.059*medial));
      }else{
        // The cheek gathers under one eye after the glove has pulled
        // away. The nose and upper lip turn toward the same contraction.
        const cheek=bump(y-.089,.013,z-side*.045,.022)*front;
        const lid=bump(y-.099,.005,z-side*.039,.014)*front;
        const wing=bump(y-.071,.012,z-side*.014,.01)*front;
        const brow=bump(y-.13,.008,z-side*.025,.023)*front;
        shape.setXYZ(j,x+.0026*cheek+.0011*wing+.0012*brow,
          y+.0035*cheek+.0018*lid+.0016*wing-.0021*brow,
          z+side*(.00156*wing-.0011*cheek));
      }
    }
    const temp=geometry.clone();
    temp.setAttribute("position",shape);
    temp.computeVertexNormals();
    return {shape,normal:temp.getAttribute("normal")};
  });
  geometry.morphAttributes.position=poses.map(p=>p.shape);
  geometry.morphAttributes.normal=poses.map(p=>p.normal);
  mesh.updateMorphTargets();
  return (hit:number,side:number,effort:number,damage:number,exhale:number,release:number,flinch:number)=>{
    const influence=mesh.morphTargetInfluences!;
    influence[0]=side<0?hit:0;
    influence[1]=side>0?hit:0;
    influence[2]=effort;
    influence[3]=damage;
    influence[4]=exhale;
    influence[5]=release;
    influence[6]=side<0?flinch:0;
    influence[7]=side>0?flinch:0;
  };
}

// Stretch and curl both lip rims around the edge of the mouth guard. The dark
// mouth cavity opens along the same curve, including during a crooked grimace.
export function mouthMovement(mesh:Mesh,cavity:number){
  const geometry=mesh.geometry,rest=geometry.getAttribute("position");
  const targets=[0,-1,1].map(side=>{
    const pos=rest.clone();
    for(let j=0;j<rest.count;j++){
      const x=rest.getX(j),y=rest.getY(j),z=rest.getZ(j);
      const through=j<cavity;
      const height=through?(Math.floor(j/25)/4):smooth((y+.001)/.002);
      const arch=smooth(1-abs(z)/.032);
      const pad=bump(z,.023);
      if(!side){
        const stretch=(1-height)*.0048*arch;
        const curl=.00091*bump(z+.013,.01)*height;
        pos.setXYZ(j,x+.0012*pad,y-stretch+.00061*height*arch+curl,z*(1-.057*arch));
      }else{
        const lip=bump(z-side*.017,.012);
        const snarl=bump(z+side*.017,.01);
        pos.setXYZ(j,x-.0022*lip+.0029*snarl,y*(1-.44*pad)-.002*lip+.0026*snarl,
          z-side*.0037*pad);
      }
    }
    const geo=geometry.clone();
    geo.setAttribute("position",pos);
    geo.computeVertexNormals();
    return {pos,normal:geo.getAttribute("normal")};
  });
  geometry.morphAttributes.position=targets.map(t=>t.pos);
  geometry.morphAttributes.normal=targets.map(t=>t.normal);
  mesh.updateMorphTargets();
  return (exhale:number,hit:number,side:number)=>{
    const weight=mesh.morphTargetInfluences!;
    weight[0]=exhale;
    weight[1]=side<0?hit:0;
    weight[2]=side>0?hit:0;
  };
}
