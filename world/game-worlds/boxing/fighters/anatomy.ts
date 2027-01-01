import { fineHair, perspiration } from "./dermis";
import { hinge, spine } from "./joints";
import { harbourInk } from "./ink";
import { Clay, type Look, type Ring, abs, bump, cos, sin, smooth, sides, noise, sat } from "./loft";

// Densify only the short region between the waistband and sternum. Three
// rows per section keep the socket and chest attachments in rib-cage space.
const rectusSections: Ring[] = [
  [.132,.0951,-.1002,.1312],[.146,.0946,-.0982,.1297],[.155,.0943,-.09735,.1291],
  [.162,.09414,-.097,.12886],[.17,.09402,-.0969,.12882],[.177,.09399,-.09706,.12904],
  [.192,.09416,-.0981,.1304],[.214,.0954,-.101,.1348],[.238,.098,-.105,.141],
  [.26,.102,-.109,.147],[.275,.105,-.111,.151],
];
const ribOffset=rectusSections.length-2;
export const shoulderRowOffset=3*ribOffset;

export function makeTorso(look: Look) {
  const clay = new Clay();
  // Rib cage, scapulae, rectus sheath and the sternocostal fold are all reliefs
  // of the same watertight surface. The back is equally detailed for orbit views.
  const wall=clay.loft([
    [-.016,.09,-.095,.118],[.069,.094,-.1,.13],[.112,.096,-.105,.134],
    ...rectusSections,[.29,.108,-.113,.155],
    [.348,.117,-.121,.172],[.396,.118,-.125,.186],[.42,.116,-.125,.193],
    [.45,.111,-.119,.198],[.497,.096,-.103,.203],[.524,.082,-.093,.198],
    [.544,.062,-.084,.178],[.564,.046,-.073,.126],[.582,.043,-.066,.086],
    [.606,.048,-.053,.064],[.638,.059,-.041,.056],[.672,.074,-.033,.054],
    [.69,.068,-.031,.048],[.714,.056,-.014,.036],
  ],64,look.skin,(x,y,z,a)=>{
    // Shift vertices toward the centre line, keeping the same cross section.
    const close=smooth((.29-y)/.067)*smooth(cos(a)*1.24);
    if(close){
      const angle=a-.32*close*sin(2*a);
      const radius=abs(sin(a))>.0001 ? z/sin(a) : 0;
      z=radius*sin(angle);
      x+=(cos(angle)-cos(a))*.097;
    }
    const w = abs(z);
    const front = smooth(cos(a)*3), back = smooth(-cos(a)*3);
    const clavicle = bump(y-.5-w*.23-.004*cos(41*w),.009)*bump(w-.087,.083);
    const notch=bump(w,.019,y-.513,.018);
    const infraclavicular=bump(w-.091,.064,y-.535-.025*w,.014);
    const deltopectoral=bump(w-.128-.48*(y-.429),.017,y-.452,.052);
    const pecLine = .369+1.5*(w-.072)**2-.04*w;
    const pec = bump(y-pecLine-.06,.061,w-.077,.09);
    const fold = bump(y-pecLine,.009,w-.073,.065);
    const sternum = bump(w,.012,y-.407,.092);
    const ribs = bump(y-.328-.22*w,.025,w-.053,.047);
    const absLobes = .78*bump(w-.033,.042,y-.19+.085*z,.039)+
      bump(w-.037,.041,y-.25-.092*z,.036)+.88*bump(w-.041,.04,y-.309+.13*z,.038);
    const upperPec=bump(y-.472-.163*w,.033,w-.089,.057);
    const subclavius=bump(w-.078,.055,y-.504-.12*w,.024);
    const humeralFold=bump(y-.404-.49*w,.014,w-.133,.03);
    const tendon = bump(w-.092,.012,y-.242,.082);
    const oblique = bump(w-.103,.029,y-.205,.088);
    const serratus = bump(w-.128,.028,y-.32,.063)*(.5+.5*cos(138*y-56*w));
    const scalenes = bump(w-.017-.37*(y-.557),.011,y-.579,.071);
    const hyoid = bump(w,.012,y-.593,.015);
    const lineaAlba = bump(z-.0019*sin(y*61),.006,y-.263,.084);
    const navel=bump(z-.0006,.0067,y-.177,.0075);
    const hood=bump(z,.0097,y-.184-.16*z,.0053);
    const obliqueLine=bump(w-.064-.41*(y-.132),.0066,y-.177,.052);
    const insertion=bump(w-.087-.27*(y-.19),.013,y-.176,.045);
    const iliac=bump(y-.14+.29*x+.038*z,.026,w-.123,.026);
    const tendons=bump(w-.044,.043)*(.76*bump(y-.275+.04*z,.006)+bump(y-.216-.045*z,.007));
    const frontRelief = .031*pec-.0067*fold+.011*clavicle-.009*sternum+.0081*ribs+.0091*scalenes+
      .0125*upperPec+.009*subclavius-.003*humeralFold+
      .0148*absLobes-.0045*tendon+.009*oblique+.006*serratus-.0034*deltopectoral-.0027*lineaAlba-
      .0033*tendons-.0101*navel+.0029*hood-.0048*obliqueLine+.0055*insertion+.0042*hyoid-.007*notch-.0041*infraclavicular;
    const spine = bump(w,.018,y-.378,.235);
    const blade = bump(w-.102,.052,y-.42,.083);
    const trapezius = bump(w-(y-.33)*.31,.037,y-.479,.099);
    const upperTraps=bump(y-.576+.38*w,.032,w-.06,.078);
    const scapularSpine=bump(y-.447-.32*w,.012,w-.104,.054);
    const rhomboid=bump(y-.355-.52*w,.018,w-.065,.028);
    const medial=bump(w-.054+.21*(y-.435),.012,y-.429,.064);
    const teres=bump(y-.32-.67*w,.023,w-.121,.044);
    const crest=bump(y-.499+.197*w,.019,w-.087,.071);
    const erector=bump(w-.032+.037*(y-.227),.017,y-.257,.112);
    const infraSpinatus=bump(y-.459,.045,w-.118,.043);
    const lat = bump(w-.122,.044,y-.318,.085);
    const backRelief = .011*blade+.014*trapezius+.016*lat-.011*spine+
      .012*upperTraps+.005*scapularSpine-.004*rhomboid+.006*infraSpinatus-
      .0041*medial+.006*teres+.005*crest+.0056*erector;
    const grain = .126*(noise(a+434.2*y)-.5)+.031*sin(a*19+45*y);
    const ao = 1 - .22*bump(y-.108,.026) - .25*bump(w-.17,.064,y-.46,.049);
    const tone = ao + grain + front*(.12*pec-.31*fold-.29*sternum+.084*absLobes-.09*tendon+.178*clavicle+.067*upperPec-.11*humeralFold-.14*deltopectoral-.22*notch-.116*infraclavicular-.118*tendons-.782*navel+.046*hood-.10*lineaAlba-.225*obliqueLine+.114*insertion) +
      back*(.068*blade-.23*spine+.09*trapezius+.074*upperTraps+.087*scapularSpine-.105*rhomboid
        -.105*medial+.071*teres+.056*crest+.072*erector) + .098*bump(y-.599,.052);
    const flange=bump(y-.577,.045);
    const neck=bump(y-.636,.045)*smooth(-cos(a)*2);
    return [x+front*frontRelief-back*backRelief-.009*neck, y,z*(1+.039*flange+.022*iliac),tone];
  },3);
  for(const s of sides) {
    // The areola wraps the pectoral surface and follows its contraction.
    clay.grid(7,18,(u,t)=>{
      const angle=u*Math.PI*2;
      const [x,y,z]=wall((.116+.009*t*cos(angle))*s,ribOffset+7.07+.26*t*sin(angle));
      return [x+.00046+.003*bump(t,.27),y,z,look.shadow,.97+.32*noise(94*u+23*t)];
    },true,s>0);
  }

  // Lay each fine hair into the rib cage in the same surface coordinates
  // as the underlying skin. Density varies along sternum and abdomen.
  const dark=look.name==="Teo";
  for(let i=0;i<(dark ? 511:103);i++) {
    const u=(noise(i*79)-.5)*.215;
    const r=5.79+noise(42*i)*4.24;
    const w=u*(.37+.63*smooth((r-6)/2));
    const len=(dark ? .196:.095)*(.59+noise(23*i)*.84);
    const curl=(noise(58*i)-.5)*.0043;
    const drift=-w*.045+noise(36*i)*.003-.0015;
    clay.grid(4,1,(u,t)=>{
      const width=(1-.94*t)*.00059;
      const [x,y,z]=wall(w+drift*t+curl*sin(t*Math.PI),ribOffset+r-len*t);
      return [x+.00064+.00068*sin(t*Math.PI),y,z+width*(u-.5),
        i%3===0?look.hair:look.shadow,.67+.29*noise(i*13)];
    },false,true);
  }
  const torso = spine(clay.finish("Pelvis, rectus, scapulae and nape",.49));
  const drops=perspiration(torso.mesh);
  return {...torso,drops};
}

// Arm bones point along local Y. Upper-arm X follows elbow flexion, so the
// biceps and the dorsal-to-ventral paint stay on the correct side through a jab.
export function makeArm(look: Look, side: number, id: number) {
  const top = new Clay();
  const surface = top.loft([
    [.054,.078,-.083,.084],[.084,.073,-.078,.081],
    [.115,.067,-.074,.073],[.159,.068,-.071,.067],[.201,.061,-.064,.061],
    [.25,.048,-.054,.054],[.285,.039,-.048,.049],[.306,.035,-.046,.047],
    [.33,.041,-.05,.05],[.373,.053,-.054,.057],[.404,.053,-.048,.052],
    [.445,.044,-.04,.046],[.494,.034,-.031,.035],[.538,.031,-.029,.032],
    [.577,.031,-.029,.035],[.597,.021,-.025,.032],
  ],56,look.skin,(x,y,z,a)=>{
    const groove = bump(y-.123-.19*x,.013,z,.058), d = bump(y-.043,.069);
    const brachialis=bump(y-.218,.065,x-.021,.016);
    const deltoidHead=bump(y-.079,.043,x-.041,.041)*smooth(-side*z/.046);
    const lateralHead=bump(y-.135,.075,x+.039,.028)*smooth(side*z/.037);
    const radialSulcus=bump(y-.175-.57*x,.017,x+.01,.048);
    const bicepsLong=bump(y-.166,.057,z+.023*side,.019)*smooth(x/.025);
    const cubital=bump(y-.302,.017)*smooth(x/.023);
    const olecranon=bump(y-.308,.024,z,.024)*smooth(-x/.031);
    const flexor=bump(y-.394,.061,x-.026,.014);
    const separation=bump(x+.026+(y-.135)*.27,.011,y-.169,.065);
    const belly = bump(y-.179,.055,z,.032);
    const tone = .96 - .16*groove + .093*d + .125*belly -.15*bump(y-.293,.038);
    const tendon = bump(y-.412,.071,x+.023,.023);
    const mottle = .065*(noise(y*127.4+a)-.5) + .027*sin(13*a+109*y);
    // The vein follows the radius. Offset the same skin rather than
    // suspending a rigid cord between the elbow and wrist in the guard.
    const vein=bump(y-.412,.056,x+.021+.012*sin(37*y),.0056)*smooth(abs(z)/.034);
    const insertion=.277*side*z*smooth((.151-y)/.097);
    const triceps=bump(y-.131,.068,x+.042,.028);
    const upper=x+.006*belly*cos(a)-.003*tendon-.004*triceps-.0028*cubital-.0035*olecranon+.0058*bicepsLong;
    const sideWall=z*(1+.028*d-.025*groove+.024*vein+.058*brachialis+.048*deltoidHead+
      .056*lateralHead+.035*flexor-.034*separation-.042*radialSulcus);
    return [upper,y+insertion,sideWall,tone+mottle+.07*tendon-.064*vein+.062*flexor-.082*separation-.126*cubital-.11*radialSulcus+.072*bicepsLong];
  },3);
  // Custom wraparound nautical ink. Nico's cable and Sol's chevrons are cut
  // directly into elbow-space geometry, and follow the deltoid through a pivot.
  if ((id===0 && side===-1) || (id===3 && side===1) || (id===2 && side===-1)) {
    const ink = id===2 ? 0x381f2e : 0x303340;
    const strands = id===3 ? 3 : 2;
    for(let k=0;k<strands;k++) {
      top.grid(64,1,(u,t)=>{
        const a = t*Math.PI*2;
        const h = id===3 ? .014*abs(sin(5*a)) : .006*sin(8*a+k*Math.PI);
        const row = 2 + (.008+.013*k+h+(.5-u)*(id===3 ? .008 : .006))/.044;
        const [x,y,z] = surface(t,row);
        return [x*1.012,y,z*1.012,ink];
      });
    }
    if (id===0) harbourInk(top,surface);
  }
  for(let i=0;i<8;i++) {
    const y = .488 + i*.012, r=.041-.002*sin(i*.62);
    top.loft([[y,r,-r,r],[y+.011,r+.002,-r-.002,r+.002],[y+.016,r-.001,-r+.001,r-.001]],
      16,i===1 ? look.kit : i===3 ? look.trim : 0xf9eacc,
      (x,y,z,a)=>[x,y+.005*cos(a+i*.1),z,.89 + .08*sin(a*12)],1);
  }
  // Pigment and wet highlights share the arm's skin coordinates. A raised
  // freckle mesh would detach visually when a flexed arm turns in the light.
  const arm = hinge(top,.307,"Deltoid, elbow, radius and wraps",.078,true,look.heft);
  fineHair(arm.mesh,-.033,.194,id===1?.95:.73);
  const sweat=perspiration(arm.mesh);
  return {...arm,sweat};
}

// One continuous surface from ankle to hip. Keeping the quadriceps and calf
// in one profile avoids a hard line cutting across the front of the patella.
export function makeLeg(look: Look) {
  const c = new Clay();
  c.loft([
    [-.44,.038,-.035,.036],[-.39,.037,-.034,.038],[-.329,.035,-.039,.038],
    [-.281,.042,-.054,.045],[-.235,.047,-.062,.054],[-.181,.051,-.069,.06],
    [-.147,.052,-.071,.061],[-.108,.054,-.068,.06],[-.067,.055,-.062,.057],
    [-.027,.057,-.057,.057],[0,.063,-.055,.058],[.029,.066,-.057,.059],
    [.051,.069,-.06,.062],[.11,.081,-.073,.079],[.17,.087,-.077,.082],
    [.22,.079,-.074,.075],[.31,.081,-.078,.078],[.37,.077,-.071,.074],
    [.405,.064,-.059,.065],[.443,.051,-.046,.056],
  ],36,look.skin,(x,y,z,a)=>{
    const tibia = sat(cos(a))**8*smooth(-y/.076);
    const patella = bump(y,.029,z,.028);
    const vastus=bump(y-.084,.048,abs(z)-.046,.019);
    const calf=bump(y+.169-.27*z,.071,abs(z)-.037,.029)*smooth(-cos(a)*3);
    const peroneal=bump(y+.159,.107,x+.005,.024);
    const kneeLine=bump(y-.018,.013,abs(z)-.033,.019);
    const achilles=bump(y+.271,.067,z,.016)*smooth(-cos(a)*5);
    const shadow = bump(y+.027,.018);
    const tone = .96+.074*cos(3*a)-.17*bump(y-.175,.045) - .097*shadow +.076*patella;
    // The visible quadriceps runs unchanged through the leg opening. Under
    // the cloth it blends into the pelvis, leaving room for the thigh to
    // pivot outward without piercing the moving waist or side gusset.
    const underTrunks=1-.1*smooth((y-.242)/.068)-.28*smooth((y-.31)/.095)-.62*smooth((y-.405)/.035);
    return [(x+.008*patella+.005*tibia-.004*calf-.006*achilles+.004*vastus)*underTrunks,
      y,z*(1+.043*peroneal+.052*vastus-.037*kneeLine)*underTrunks,tone+.078*calf+.059*vastus-.128*kneeLine-.074*peroneal];
  },3);
  for(let i=0;i<4;i++) {
    const y = -.343 + .022*i, r = .0481 + .00241*i;
    c.loft([[y,r,-r-.012,r],[y+.014,r+.002,-r-.014,r+.001],[y+.024,r,-r-.014,r]],
      22,i===1 ? look.kit : 0xffeecd,(x,y,z,a)=>[x,y+.003*sin(a*4),z,.916+.08*cos(12*a)],1);
  }
  const leg=hinge(c,0,"Quadriceps, patella and tibia",.096);
  fineHair(leg.mesh,-.267,.186,look.name==="Teo"?.98:.84);
  return leg;
}
