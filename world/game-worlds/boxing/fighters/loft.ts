// Pier 9 character shop. Coordinates are metres. The nose points +X, the boxer's
// right is +Z. Signed profile sections give the artist both sides of a contour.
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3, DoubleSide } from "three";

export type Point = [number, number, number];
export type Ring = [number, number, number, number, number?]; // y, front, back, half width, side offset
export const TAU = Math.PI * 2;
export const {sin, cos, abs, sqrt, exp} = Math;
export const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const sides = [-1, 1] as const;
export const sat = (n: number) => Math.min(Math.max(n, 0), 1);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => sat(t) ** 2 * (3 - 2 * sat(t));
export const bump = (x: number, sx: number, y = 0, sy = 1) => exp(-((x / sx) ** 2 + (y / sy) ** 2));
export const noise = (t: number) => {
  const n = sin(t * 127.1 + 3.2) * 43758.5453;
  return n - Math.floor(n);
};
const paint = new Map<number, Color>();
const color = (hex: number) => {
  let c = paint.get(hex);
  if (!c) { c = new Color(hex); paint.set(hex, c); }
  return c;
};

// Each island is batched into its bone's geometry. Creases can vary pigment and
// displacement together and remain locked to the skin from every camera angle.
export class Clay {
  private readonly points: number[] = [];
  private readonly indices: number[] = [];
  private readonly uv: number[] = [];
  private readonly seams: [number,number][] = [];
  private readonly colors: number[] = [];
  grid(rows: number, columns: number, fn: (u: number, t: number) => [number, number, number, number, number?], closed = false, flip = false) {
    const start = this.points.length / 3;
    const step = columns + 1;
    let length = 0, width = 0;
    const route: number[] = [];
    const gap = (i: number,j: number) => {
      const p = this.points, a=i*3,b=j*3;
      const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2];
      return Math.sqrt(x*x+y*y+z*z);
    };
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < step; j++) {
        const [x, y, z, ink, tone = 1] = fn(closed && j===columns ? 0 : j / columns, i / rows);
        this.points.push(x,y,z);
        const c = color(ink);
        this.colors.push(c.r * tone, c.g * tone, c.b * tone);
        if (i === rows || j === columns) continue;
        const a = start + step * i + j, b = start + step * i + (j + 1) % step;
        if (flip) this.indices.push(a,b,a + step,b,b + step,a + step);
        else this.indices.push(a,a + step,b,b,a + step,b + step);
      }
      const offset=start+i*step;
      let circumference=0;
      for(let j=0;j<columns;j++) circumference+=gap(offset+j,offset+j+1);
      width=Math.max(width,circumference);
      if(i) {
        let height=0;
        for(let j=0;j<step;j++) height+=gap(offset+j,offset+j-step);
        length+=height/step;
      }
      route.push(length*10);
      if(closed) this.seams.push([offset,offset+columns]);
    }
    const repeats = closed ? Math.max(1,Math.round(width*10)) : width*10;
    for(const distance of route) for(let i=0;i<=columns;i++) this.uv.push(i/columns*repeats,distance);
  }

  loft(profile: Ring[], columns: number, ink: number, sculpt?: (x: number, y: number, z: number, a: number, u: number) => [number, number, number, number?, number?], subdivisions = 2) {
    const rows = profile.length - 1;
    const section = (k: number, f: number, field: number) => {
      const p = profile[Math.max(0,k - 1)][field] ?? 0, q = profile[k][field] ?? 0;
      const r = profile[k + 1][field] ?? 0, s = profile[Math.min(rows,k + 2)][field] ?? 0;
      const a = r - q;
      const before = (q - p) * a > 0 ? (q - p) * a * 2 / (r - p) : 0;
      const after = (s - r) * a > 0 ? (s - r) * a * 2 / (s - q) : 0;
      return mix(q,r,smooth(f)) + f * (1 - f) * ((1 - f) * before - f * after);
    };
    const sample = (u: number,t: number): [number, number, number, number, number?] => {
      const k = Math.min(rows - 1,Math.floor(t * rows)), f = t * rows - k;
      const y = section(k,f,0), front = section(k,f,1), back = section(k,f,2);
      const a = TAU * u, x = mix(back,front,.5 + .5 * cos(a));
      const z = section(k,f,3) * sin(a) + section(k,f,4);
      if (!sculpt) return [x,y,z,ink];
      const [sx,sy,sz,tone,pigment] = sculpt(x,y,z,a,t);
      return [sx,sy,sz,pigment ?? ink,tone];
    };
    this.grid(rows * subdivisions, columns,sample,true);
    return (u: number, row: number): Point => {
      const [x,y,z] = sample(u,row/rows);
      return [x,y,z];
    };
  }

  // Sweep a tapered line along a series of hand-placed control points.
  cord(path: Point[], radius: number | number[], ink: number, facets = 5) {
    const p = path.map(pt => v(...pt));
    const axes = p.map((point, i) => {
      const d = p[Math.min(i + 1,p.length - 1)].clone().sub(p[Math.max(i - 1,0)]).normalize();
      return {point,d,x:v(),z:v()};
    });
    let x = Math.abs(axes[0].d.x) < .82 ? v(1) : v(0,0,1);
    for (const frame of axes) {
      frame.z.crossVectors(x,frame.d).normalize();
      frame.x.crossVectors(frame.d,frame.z);
      x = frame.x;
    }
    this.grid(p.length - 1, facets, (u,t) => {
      const i = Math.round(t * (p.length - 1)), a = TAU * u;
      const r = typeof radius === "number" ? radius : radius[i];
      const {point,x,z} = axes[i];
      const c = cos(a) * r, s = sin(a) * r;
      return [point.x + x.x*c + z.x*s, point.y + x.y*c + z.y*s, point.z + x.z*c + z.z*s, ink];
    }, true);
  }

  // Small relief work: ear lobes, glints, individual curls, lace eyelets.
  stud([x,y,z]: Point, [w,h,d]: Point, ink: number, tilt = 0, n = 8) {
    this.grid(Math.max(4, n >> 1), n, (u,t) => {
      const a = u * TAU, b = Math.PI * (t - .5);
      const j = cos(b) * sin(a) * d, k = sin(b) * h;
      return [x + cos(b) * cos(a) * w, y + k*cos(tilt) + j*sin(tilt), z + j*cos(tilt) - k*sin(tilt), ink];
    }, true);
  }

  finish(name: string, roughness = .58, both = false) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.points,3));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors,3));
    geo.setAttribute("uv",new Float32BufferAttribute(this.uv,2));
    geo.setIndex(this.indices);
    geo.computeVertexNormals();
    const normals=geo.getAttribute("normal");
    const n=v();
    for(const [a,b] of this.seams){
      n.set(normals.getX(a)+normals.getX(b),normals.getY(a)+normals.getY(b),normals.getZ(a)+normals.getZ(b)).normalize();
      normals.setXYZ(a,n.x,n.y,n.z); normals.setXYZ(b,n.x,n.y,n.z);
    }
    geo.computeBoundingSphere();
    const material = new MeshStandardMaterial({vertexColors:true, roughness, side: both ? DoubleSide : 0});
    const mesh = new Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

export type Look = typeof roster[number];
export const roster = [
  {name:"Nico", skin:0xb37451, warm:0x9f523f, shadow:0x673a30, hair:0x1c1514, high:0x3d2820, eye:0x6e4328,
    kit:0x12585f, dark:0x103d46, trim:0xd8b16e, piping:0xe6c997, jaw:.94, heft:1.00},
  {name:"Teo", skin:0xb97754, warm:0xb5654b, shadow:0x70392b, hair:0x231917, high:0x4e352a, eye:0x603d29,
    kit:0x8c2027, dark:0x60121a, trim:0xe1ac55, piping:0xebc99d, jaw:1.08, heft:1.05},
  {name:"Javi", skin:0x87432f, warm:0x9d4735, shadow:0x512434, hair:0x1c1521, high:0x432731, eye:0x986041,
    kit:0xffae24, dark:0x892e2a, trim:0xfff5d5, piping:0x901934, jaw:.92, heft:.94},
  {name:"Sol", skin:0xc77654, warm:0xbf5640, shadow:0x824039, hair:0x191424, high:0x392735, eye:0x553025,
    kit:0x9758eb, dark:0x47255e, trim:0xffe4ae, piping:0x33dfdc, jaw:1.04, heft:1.09},
] as const;
