import { type Clay, type Point, sides, sin, mix } from "./loft";

// A harbour swallow, cut as narrow islands that follow the deltoid's actual
// section. Negative y is towards the crown of the shoulder. The forked tail,
// primaries and ochre collar echo Pier 9's canvas.
export function harbourInk(c: Clay, surface: (angle: number,row: number)=>Point) {
  const ink = 0x202f38, bronze = 0xbc753e, paper = 0xe6ba84;
  function print(x: number,y: number,layer=0): Point {
    const [px,py,pz] = surface(.263-.142*x,1.15+1.05*y);
    const lift = 1.014+.003*layer;
    return [px*lift,py,pz*lift];
  }
  function brush(path: [number,number][], width: number[], color: number,layer=0) {
    const n = path.length-1;
    c.grid(n*4,3,(u,t)=>{
      const i = Math.min(n-1,Math.floor(n*t)), f=n*t-i;
      const [ax,ay] = path[i], [bx,by] = path[i+1];
      const before = path[Math.max(i-1,0)], after = path[Math.min(n,i+2)];
      const dx = mix(bx-before[0],after[0]-ax,f), dy = mix(by-before[1],after[1]-ay,f);
      const d = (2*u-1)*mix(width[i],width[i+1],f)/Math.max(.0001,Math.hypot(dx,dy));
      const point = print(mix(ax,bx,f)-d*dy/.064,mix(ay,by,f)+d*dx/.056,layer);
      return [...point,color];
    });
  }
  for(const side of sides) {
    for(let n=0;n<6;n++) {
      const f = n/6;
      const y = -.61 + f*.96, w = 1-.49*f*f;
      brush([[side*.108,.082+.24*f],[side*(.47-.09*f),.059+f*.19-.306*(1-f)],
        [side*.766*w,y+.106],[side*w,y-.084]],
        [.004,.007,.005,.0001],ink);
      brush([[side*.27,.141+.16*f-.208*(1-f)],[side*.67*w,y+.13],[side*w*.91,y+.047]],
        [.0005,.0021,.0001],n%2 ? paper : bronze,2);
    }
  }
  brush([[-.47,.99],[-.132,.543],[-.081,.34],[.057,.164],[.099,-.141],[.184,-.37],[.29,-.44],[.398,-.487]],
    [.0001,.005,.011,.016,.014,.009,.005,.0001],ink,3);
  brush([[-.127,.997],[-.01,.497],[.04,.317]],[.0001,.005,.009],ink,3);
  brush([[.293,-.425],[.185,-.326],[.136,-.166]],[.0001,.004,.001],bronze,4);
  brush([[.231,-.407],[.252,-.404]],[.0014,.0012],paper,5);
  const nine: Point[]=[];
  for(let i=0;i<=10;i++) nine.push(print(.041-.073*sin(i*Math.PI/5),.058+.079*sin(i*Math.PI/5+.5*Math.PI),6));
  nine.push(print(.106,.131,6),print(.111,.224,6));
  c.cord(nine,.0013,paper,5);
}
