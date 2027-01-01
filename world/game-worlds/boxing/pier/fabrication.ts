import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, Vector3, type Texture,
} from "three";

export type Point = [number, number, number];
export const TAU = Math.PI * 2;
export const saturate = (x:number) => Math.max(0, Math.min(1,x));
export const mix = (a:number,b:number,u:number) => a+(b-a)*u;

export function sequence(initial:number) {
  let seed = initial >>> 0;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** One indexed, vertex-coloured draw per finish. The modeller works in metres.
 * Sections are offset ellipses [height, width radius, depth radius, sway, lean].
 * Shaded shoulders on beams, folds and hulls avoid hundreds of separate meshes. */
export class Shop {
  private positions: number[] = [];
  private colours: number[] = [];
  private faces: number[] = [];
  private uv:number[]=[];
  private atlas:[number,number,number]=[0,0,1];
  private pigment = new Color();
  private cosine = 1;
  private sine = 0;
  private at: Point = [0,0,0];

  constructor(private map?:Texture,private relief=0){}
  tile(index:number,grid=2) {
    this.atlas=[index%grid,grid-1-Math.floor(index/grid),grid];
    return this;
  }
  protected get count(){return this.positions.length/3;}
  private paint(u:number,v:number){
    const [x,y,n]=this.atlas;
    this.uv.push((x+.021+.958*u)/n,(y+.021+.958*v)/n);
  }
  /** UVs follow the curved surface and meet adjacent islands at the seams. */
  surface(rows:number,cols:number,fn:(u:number,v:number)=>[number,number,number,number,number?]){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows;
      const k=this.put(...fn(u,v));
      this.paint(u,v);
      if(i&&j)this.faces.push(k-cols-2,k-cols-1,k,k,k-1,k-cols-2);
    }
  }

  origin(point:Point=[0,0,0], yaw=0) {
    this.at=point;
    this.cosine=Math.cos(yaw);
    this.sine=Math.sin(yaw);
    return this;
  }

  private put(x:number,y:number,z:number,colour:number,shade=1) {
    const p=this.positions.length/3;
    const c=this.pigment.setHex(colour);
    this.positions.push(this.at[0]+x*this.cosine+z*this.sine, this.at[1]+y, this.at[2]+z*this.cosine-x*this.sine);
    this.colours.push(c.r*shade,c.g*shade,c.b*shade);
    return p;
  }

  panel(a:Point,b:Point,c:Point,d:Point,col:number,shade=1) {
    this.paint(0,0);this.paint(1,0);this.paint(1,1);this.paint(0,1);
    const base=this.put(...a,col,shade);
    this.put(...b,col,shade); this.put(...c,col); this.put(...d,col);
    this.faces.push(base,base+1,base+2,base+2,base+3,base);
  }

  private join(start:number,sides:number) {
    for(let i=0;i<sides;i++){
      const a=start+i,b=start+(i+1)%sides;
      this.faces.push(a,a+sides,b,b,a+sides,b+sides);
    }
  }

  private cap(start:number,sides:number,reverse:boolean) {
    for(let i=1;i<sides-1;i++) {
      if(reverse) this.faces.push(start,start+i+1,start+i);
      else this.faces.push(start,start+i,start+i+1);
    }
  }

  turn(x:number,y:number,z:number,sections:[number,number,number,number?,number?][],col:number,sides=12,fold=0) {
    const start=this.positions.length/3;
    for(let j=0;j<sections.length;j++) {
      const [h,rx,rz,sway=0,lean=0]=sections[j];
      for(let k=0;k<sides;k++) {
        const a=TAU*k/sides;
        this.paint(.5+.49*Math.cos(a),j/(sections.length-1));
        const dr=1+fold*Math.sin(7*a+j*.55)*Math.sin(3*a-j*.6);
        this.put(x+sway+Math.cos(a)*rx*dr,y+h,z+lean+Math.sin(a)*rz*dr,col,
          .74+.26*Math.min(1,2*j/(sections.length-1))+fold*Math.sin(7*a+j*.55));
      }
      if(j) this.join(start+(j-1)*sides,sides);
    }
    this.cap(start,sides,false);
    this.cap(start+(sections.length-1)*sides,sides,true);
  }

  spar(a:Point,b:Point,r:number,col:number,sides=7,r2=r) {
    const w=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const u=new Vector3().crossVectors(w,Math.abs(w.y)<.95?new Vector3(0,1,0):new Vector3(0,0,1)).normalize();
    const v=new Vector3().crossVectors(u,w);
    const start=this.positions.length/3;
    for(let j=0;j<2;j++){
      const p=j?b:a;
      for(let i=0;i<sides;i++) {
        const h=TAU*i/sides;
        this.paint(.5+.45*Math.sin(h),.11+.78*j);
        const cx=Math.cos(h)*(j?r2:r),cz=Math.sin(h)*(j?r2:r);
        this.put(p[0]+u.x*cx+v.x*cz,p[1]+u.y*cx+v.y*cz,p[2]+u.z*cx+v.z*cz,col,.9+.10*j);
      }
    }
    this.join(start,sides); this.cap(start,sides,false); this.cap(start+sides,sides,true);
  }

  timber(x:number,y:number,z:number,width:number,height:number,depth:number,col:number) {
    const a=x-width/2,b=x+width/2,d=z-depth/2,e=z+depth/2,l=y-height/2,h=y+height/2;
    this.panel([a,l,e],[b,l,e],[b,h,e],[a,h,e],col,.68);
    this.panel([b,l,d],[a,l,d],[a,h,d],[b,h,d],col,.68);
    this.panel([b,l,e],[b,l,d],[b,h,d],[b,h,e],col,.76);
    this.panel([a,l,d],[a,l,e],[a,h,e],[a,h,d],col,.76);
    this.panel([a,h,e],[b,h,e],[b,h,d],[a,h,d],col);
    this.panel([a,l,d],[b,l,d],[b,l,e],[a,l,e],col,.6);
  }

  finish(parent:Object3D,name:string,roughness=.8,metalness=0,lit=true) {
    const geometry=new BufferGeometry();
    geometry.setAttribute("position",new Float32BufferAttribute(this.positions,3));
    geometry.setAttribute("color",new Float32BufferAttribute(this.colours,3));
    geometry.setIndex(this.faces);
    geometry.computeVertexNormals();
    if(this.map)geometry.setAttribute("uv",new Float32BufferAttribute(this.uv,2));
    const options={vertexColors:true,side:DoubleSide,map:this.map??null};
    const material=lit ? new MeshStandardMaterial({...options,roughness,metalness,
        bumpMap:this.relief ? this.map??null : null,bumpScale:this.relief})
      : new MeshBasicMaterial({...options,toneMapped:false});
    if(material instanceof MeshStandardMaterial && material.bumpMap){
      // Subpixel cable and ridge triangles can lose both view derivatives.
      // Keep the interpolated normal when a gradient has no usable basis.
      material.customProgramCacheKey=()=>"pier-relief";
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace("#include <normal_fragment_maps>",`
          vec3 pierSurfaceNormal=normal;
          #include <normal_fragment_maps>
          if(!(dot(normal,normal)>.001) || any(isinf(normal)) || any(isnan(normal))){
            normal=pierSurfaceNormal;
          }
        `);
      };
    }
    const mesh=new Mesh(geometry,material);
    mesh.name=name;
    parent.add(mesh);
    this.positions=[]; this.colours=[]; this.faces=[];this.uv=[];
    return mesh;
  }
}
