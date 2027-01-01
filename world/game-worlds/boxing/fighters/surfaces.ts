import { pores } from "./dermis";
import { DataTexture, Mesh, MeshStandardMaterial, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, type Texture } from "three";
import { mix, sat, smooth } from "./loft";

type Finish = "skin" | "leather" | "silk" | "hair";
type Pores = { normal: DataTexture, tone: DataTexture, roughness: DataTexture };
const tiles = new Map<string,Pores>();
const size = 256, mask = size-1;
const index = (x: number,y: number) => (y & mask)*size+(x & mask);

// A swatch covers 10 cm of the cut material. Its height, dye and finish have
// the same weave or follicle coordinates, and stay attached through IK.
function swatch(kind: Finish, wet: boolean) {
  const key=kind+(wet?"-rain":"-dry");
  const cached = tiles.get(key);
  if(cached) return cached;
  const n=size*size;
  const values = new Float32Array(n), height = new Float32Array(n);
  const pigment = new Uint8Array(n*4), normal = new Uint8Array(n*4), roughness = new Uint8Array(n*4);
  let seed=325147;
  for(let i=0;i<n;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    values[i]=seed/4294967296;
  }
  const grain=(x: number,y: number,span: number) => {
    const a = Math.floor(x/span)*span, b=Math.floor(y/span)*span;
    const u=smooth((x-a)/span), v=smooth((y-b)/span);
    const next=a+span;
    return mix(mix(values[index(a,b)],values[index(next,b)],u),mix(values[index(a,b+span)],values[index(next,b+span)],u),v)-.5;
  };
  for(let i=0;i<n;i++){
    const x=i&mask, y=i>>8, f=values[i]-.5;
    const fleck = grain(x,y,4), mottling=grain(x,y,16), wash=grain(x,y,64);
    let h=0, dye=1, rough=.9;
    if(kind==="leather"){
      // Grained hide. The lower ridges between cells absorb more dye.
      const channels = Math.max(0,1-8*Math.abs(fleck + .16*f));
      const scratch = f>.45 && mottling>.05 ? .23 : 0;
      h = -.59*channels+.41*f+.29*fleck+.33*mottling;
      dye = .83+.16*f+.18*fleck+.12*mottling+.13*wash-.13*channels+scratch;
      rough=.811+.19*f+.19*channels+.245*wash+.16*mottling;
    } else if(kind==="silk") {
      const thread = ((x+y*3)&3)<2 ? -.5 : .5;
      const weave = ((x+y)&1)===0 ? 1 : -1;
      h=.19*thread+.14*weave+.08*f+.11*mottling;
      dye=.87+.21*thread+.12*weave+.14*f+.13*mottling;
      rough=.75+.26*thread+.06*mottling;
    } else if(kind==="hair") {
      const strand=values[Math.floor(x+.9*mottling+1)&mask]-.5;
      h = .57*strand+.14*f+.31*fleck;
      dye=.63+.36*strand+.19*f+.21*mottling+.31*wash;
      rough=.817+.22*strand+.14*f;
    } else {
      const follicle = f<-.39 ? 1 : 0;
      h = -.25*follicle+.18*f+.29*fleck+.18*mottling;
      dye=.925+.066*f+.09*fleck+.087*mottling+.065*wash-.12*follicle;
      rough=.84+.19*f+.338*mottling+.277*wash+.134*follicle;
      roughness[4*i+2]=Math.round(255*sat(.5+.53*wash+.39*mottling+.26*fleck+.16*f));
    }
    height[i]=h;
    const d=Math.round(255*sat(dye));
    const off=4*i;
    pigment[off]=d; pigment[off+1]=d; pigment[off+2]=d; pigment[off+3]=255;
    roughness[off+1]=Math.round(255*sat(rough)); roughness[off+3]=255;
  }
  // Antialiased forearm and shin hair occupies the spare alpha channel of
  // the material swatch. Its footprint fades into the pigment in a wide shot.
  if(kind==="skin"){
    for(let i=0;i<324;i++){
      const seed=i*29;
      const x=values[seed]*size,y=values[seed+1]*size;
      const drift=(values[seed+2]-.51)*16;
      const curl=(values[seed+3]-.5)*4.6;
      const length=7+Math.floor(values[seed+4]*17);
      const density=.29+.52*values[seed+5];
      for(let j=0;j<=length;j++) {
        const t=j/length;
        const along=x+t*drift+curl*Math.sin(t*Math.PI);
        const floor=Math.floor(along);
        for(let k=floor;k<=floor+1;k++){
          const edge=1-Math.abs(along-k);
          const a=index(k,Math.floor(y+j))*4+3;
          roughness[a]=Math.round(roughness[a]*(1-density*edge*(1-.93*t*t)));
        }
      }
    }
  }
  // Beading changes the local normal and the gloss on a curved surface.
  // Wet beads sit on top of the same leather creases and sweat follicles.
  if((wet && kind==="leather")||kind==="skin"){
    const count=kind==="skin"?(wet?76:23):23;
    for(let k=0;k<count;k++){
      const x=Math.floor(size*values[k*17+251]), y=Math.floor(size*values[k*59]);
      const r=kind==="leather"?1.35+values[k*37+99]**2.75*3.8:
        .98+values[k*37+99]**2.23*(wet?2.76:1.84);
      const stretch=1+values[k*81]*(kind==="skin"?1.64:.85);
      const limit=Math.ceil(stretch*r);
      for(let j=-limit;j<=limit;j++)for(let i=-limit;i<=limit;i++){
        const drift=kind==="skin"?j*(values[12+k*11]-.5)*.57:j*.114;
        const dx=(i+drift)/r,dy=j/(r*stretch);
        const d=1-dx*dx-dy*dy;
        if(d<0)continue;
        const n=index(x+i,y+j);
        height[n]+=Math.sqrt(d)*r*(kind==="skin"?(wet?.45:.28):.83);
        roughness[n*4]=Math.floor(255*d);
        roughness[4*n+1]=Math.floor(59+91*(1-d));
        for(let channel=0;channel<3;channel++){
          const shade=4*n+channel;
          pigment[shade]=Math.floor(pigment[shade]*(1-.26*d));
        }
      }
    }
  }
  for(let i=0;i<n;i++) {
    const x=i&mask,y=i>>8;
    const dx=height[index(x-1,y)]-height[index(x+1,y)];
    const dy=height[index(x,y-1)]-height[index(x,y+1)];
    const scale=127 / Math.sqrt(dx*dx+dy*dy+1);
    normal[i*4]=128+dx*scale; normal[i*4+1]=128+dy*scale;
    normal[i*4+2]=128+scale; normal[i*4+3]=255;
  }
  const map = (buffer: Uint8Array) => {
    const t = new DataTexture(buffer,size,size);
    t.generateMipmaps=true;
    t.magFilter=LinearFilter;
    t.minFilter=LinearMipmapLinearFilter;
    t.wrapT=t.wrapS=RepeatWrapping;
    t.anisotropy=4;
    t.needsUpdate=true;
    return t;
  };
  const out={normal:map(normal),tone:map(pigment),roughness:map(roughness)};
  tiles.set(key,out);
  return out;
}

export function finish(mesh: Mesh,kind: Finish,texture?: Texture,wet=false) {
  const mat = mesh.material;
  if(!(mat instanceof MeshStandardMaterial)) return;
  const {normal,tone,roughness} = swatch(kind,wet);
  mat.normalMap=normal;
  mat.roughnessMap=roughness;
  mat.map=texture??tone;
  mat.roughness = wet ? {skin:.488,silk:.459,leather:.324,hair:.566}[kind] : {skin:.548,silk:.551,leather:.424,hair:.644}[kind];
  mat.normalScale.setScalar({skin:.32,silk:.49,leather:.458,hair:.77}[kind]);
  if(kind==="skin") pores(mesh,mat,wet,!!texture);
}
