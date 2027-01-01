import { Clay, type Look, TAU, abs, bump, cos, sin, smooth, mix, noise, sat, sqrt } from "./loft";

export const eyeHeight=.114;
export type Surface = (y: number,z: number)=>number;
const skull = [
  // Height, frontal extent, occipital extent, half width. The mandibular
  // angle is behind the lips, and the zygoma is wider than the temples.
  [-.002,.076,.027,.018],[.004,.086,.01,.038],[.015,.09,-.013,.051],
  [.031,.091,-.033,.059],[.046,.091,-.048,.066],[.061,.091,-.064,.069],
  [.079,.089,-.084,.073],[.094,.09,-.095,.078],[.112,.09,-.1,.079],
  [.13,.094,-.102,.08],[.145,.092,-.101,.081],[.169,.086,-.096,.079],
  [.192,.071,-.087,.069],[.208,.051,-.069,.057],[.222,.029,-.048,.035],
  [.229,.003,-.023,.015],[.231,-.009,-.01,.0001]
];
function shape(y: number,key: number) {
  let i=0;
  while(i<skull.length-2 && skull[i+1][0]<y) i++;
  const a=skull[Math.max(0,i-1)][key], b=skull[i][key], c=skull[i+1][key], d=skull[Math.min(skull.length-1,i+2)][key];
  const t=sat((y-skull[i][0])/(skull[i+1][0]-skull[i][0]));
  return mix(b,c,smooth(t))+.5*t*(1-t)*((c-a)*(1-t)-(d-b)*t);
}

export function portrait(look: Look,id: number) {
  const skin=new Clay();
  const width=(y: number)=>shape(y,3)*mix(look.jaw,1,smooth(y/.09));
  const relief=(y: number,z: number) => {
    const w=abs(z);
    const orbit=bump(w-.0325,.018,y-eyeHeight,.011);
    const browLine=.121+.234*w-.003*bump(w-.015,.011);
    const brow=bump(w-.035,.029,y-browLine,.009);
    const cheekbone=bump(w-.046,.025,y-.096,.018);
    const temple=bump(w-.069,.011,y-.115,.018);
    const cheekFold=bump(w-.052,.017,y-.057,.025);
    const jaw=bump(w-.047,.014,y-.034,.018);
    // Pyramidal bridge, paired lateral cartilages, soft triangles and tip.
    const bridge=bump(z+.001*sin(74*y),.0095,y-.1,.026);
    const tip=bump(z-.00064,.0121,y-.082,.0116);
    const wing=bump(w-.0135,.0065,y-.076+.029*z,.006);
    const nostril=bump(w-.009,.0045,y-.073,.0026);
    const philtrum=bump(w-.0037,.0026,y-.062,.008);
    const snarl=bump(w-.02+(.42*(y-.073)),.0028,y-.06,.014);
    const mental=bump(z,.021,y-.014,.011);
    const lowerFold=bump(z,.018,y-.03,.004);
    const upper=bump(w-.01,.018,y-.053,.009);
    const hollow=bump(w,.027,y-.044,.004);
    const browFold=bump(w-.007-.14*(y-.139),.0026,y-.139,.013);
    const scowl=bump(w-.013-.25*(y-.137),.0025,y-.141,.012);
    const frontalis=bump(y-.154+.002*cos(82*z),.0018,z,.028);
    const canthus=bump(w-.052,.008,y-.108-.17*(w-.054),.0019);
    const alar=bump(w-.019,.0052,y-.081,.015);
    const glabella=bump(z,.012,y-.126,.015);
    const ridge=bump(w-.011-.21*(y-.138),.0038,y-.137,.011);
    const tipFold=bump(z,.01,y-.12-.072*z,.0021);
    const pouch=bump(w-.032,.017,y-.103,.005);
    const noseWidth=id===2?1.12:id===1?1.047:1;
    return .0074*cheekbone-.0059*orbit+.0068*brow-.0026*temple-.0031*cheekFold+
      .003*jaw+(.0131*bridge+.0157*tip+.011*wing-.004*nostril)*noseWidth+
      .0012*philtrum-.002*snarl+.004*mental-.0019*lowerFold+.0034*upper-.0032*hollow-
      .0026*browFold+.00175*pouch-.00137*scowl-.00076*frontalis-.0007*canthus-.0018*alar+.0027*glabella+.00165*ridge-.00104*tipFold;
  };
  const depth: Surface=(y,z)=>{
    const c=sqrt(sat(1-(z/width(y))**2));
    return mix(shape(y,2),shape(y,1),.5+.5*c)+relief(y,z)*smooth(c*2);
  };
  const beard=(y: number,w: number)=>{
    if(id===0) return .1*bump(w-.023,.025,y-.017,.016);
    const chin=smooth((.028-y-.008*bump(w,.013))/.012);
    const moustache=bump(y-.061+7*w*w,.0055)*smooth((.032-w)/.008);
    const jaw=smooth((w-.033-.141*y)/.022)*smooth((.069+.37*w-y)/.023);
    const lip=bump(w,.011,y-.031,.005);
    return sat(Math.max(chin*(id===2 ? .47:1),moustache,jaw,lip)*.9);
  };
  skin.grid(87,120,(u,t)=>{
    const theta=u*TAU, a=theta-.674*sin(theta), c=cos(a);
    const y=t<.75 ? mix(-.002,.15,t/.75) : mix(.15,.231,(t-.75)*4);
    const z=width(y)*sin(a), w=abs(z), front=smooth(c*2);
    const x=mix(shape(y,2),shape(y,1),.5+.5*c)+front*relief(y,z);
    const orbital=bump(w-.033,.021,y-.115,.015);
    const brow=bump(w-.032,.025,y-(.12+.235*w),.009);
    const bruise=bump(z+.04,.019,y-.093,.009);
    const furrow=bump(w-.007-.14*(y-.139),.0024,y-.139,.013);
    const fold=bump(w-.021+(.42*(y-.073)),.0033,y-.063,.013);
    const grit=noise(a*148+y*551);
    const pigment=y>.095+.09*smooth(.45+.7*c) ? look.hair :
      (front>.5 && bruise>.58) ? look.warm : look.skin;
    const light=.957 + front*(-.246*orbital+.12*brow-.17*bruise-.21*furrow-.16*fold
      -.18*bump(z,.018,y-.071,.004)-.13*bump(w-.047,.015,y-.058,.019));
    return [x,y,z,pigment,light*(1-beard(y,w)*(.64+.27*grit)*smooth((x+.017)/.036))+.062*(grit-.5)];
  },true);
  return {skin,depth,beard,width};
}
