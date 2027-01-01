import { type Point, type Shop, TAU, mix, saturate } from "./fabrication";
import { type Bank, type Gesture, type Spectator } from "./reactions";

// Albedo tile, complexion, hair and an expression suitable for the seat.
const cast:[number,number,Gesture][]=[
  [0xa1694f,0x221a19,"point"],[0x86513b,0x171313,"clap"],[0xc47e67,0x6b4833,"champion"],
  [0xbc7a5d,0x28191a,"watch"],[0xa16951,0x928173,"wince"],
  [0xd39679,0x70301d,"wince"],[0x724434,0x16151a,"spar"],[0xbb8366,0x847466,"watch"],
  [0xb87555,0x231b1a,"clap"],[0x794634,0x281c18,"call"],
  [0x764835,0x39302d,"watch"],[0xc8957c,0x38201a,"clap"],[0xbf8461,0x665854,"urge"],
  [0xa56c4e,0x211914,"champion"],[0xc48c70,0x4c3020,"spar"],
  [0xbf8774,0x7e7470,"clap"],[0xb87861,0x473323,"call"],[0x724633,0x211514,"urge"],
  [0xab704c,0x24191b,"wince"],[0x99624a,0x1f1715,"champion"],
  [0xca9778,0xada294,"watch"],[0xc98f70,0x151217,"watch"],[0xc78264,0x8d3a1f,"spar"],
  [0x784330,0x1c1414,"call"],[0xa26950,0x191313,"wince"],
];
const oilskins=[0x493f3a,0x46475e,0x426480,0x685e5d,0x284457,0x412839,0x4d4442,0x303849,0x303a53];
const shirts=[0x938674,0x6b798c,0x8e8778,0x546477,0x776967];
const caps=[0x544339,0x26252a,0x393940,0x574331,0x212939,0x553937];
const women=new Set([1,3,5,9,11,15,18,21,23]);
const lined=new Set([4,7,10,12,15,20]);
const hooded=new Set([1,5,9,14,16,20,22,23]);
const bump=(u:number,v:number)=>Math.exp(-u*u-v*v);

// Trace a turned-back hood from the opening over the crown and down the
// back of the head. The sides gather around the face and over the ears.
function stormHood(cloth:Shop,id:number,y:number,width:number){
  const colour=[0x334556,0x614344,0x222e44,0x38433f,0x545051][id%5];
  const edge=[.91,.94,1.09,1.37,1.44,1.33,1.07,.64,.12];
  const back=[.082,.093,.103,.089,.023,-.073,-.121,-.159,-.184];
  const crown=[.102,.109,.118,.163,.189,.182,.143,.086,.015];
  cloth.surface(8,24,(u,v)=>{
    const k=Math.round(v*8),a=TAU*u,c=Math.cos(a),s=Math.sin(a);
    const pleat=Math.sin(a*7+id+v*2.14)*.007+Math.cos(a*4-v*1.4)*.006;
    const x=(width*edge[k]+pleat)*s+.013*v;
    const height=.091+c*crown[k]*(c<0?1.29:1)+.011*s+.006*Math.sin(a*4+id);
    const z=back[k]+(.048*c*c+.023*Math.max(0,-c)+pleat)*(1-v);
    return [x,y+height,z,k<2?0x161824:colour,.79+.138*c+6*pleat];
  });
  cloth.turn(.013,y+.091,-.18,[[-.021,.018,.016],[0,.024,.012],[.023,.018,.016]],colour,8);
  for(const s of [-1,1]){
    const a:Point=[s*width*.65,y-.035,.136],b:Point=[s*.061,y-.132,.168];
    cloth.spar(a,b,.006,0xa08d77,5);
    cloth.spar(b,[s*.062,y-.152,.172],.008,0x463933,5);
  }
}

function head(skin:Shop,faces:Shop,cloth:Shop,id:number,y:number,rng:()=>number,wet:boolean){
  const [pigment,hair,gesture]=cast[id],woman=women.has(id);
  const open=gesture==="call"||gesture==="champion";
  const width=(woman?.087:.094)*(.953+.125*rng());
  const length=(open?.179:.166)+.012*rng();
  const cap=!woman&&rng()<.88;
  const hood=wet&&hooded.has(id);
  const knit=wet&&(id%4!==0||woman&&id%3!==0);
  const colour=caps[Math.floor(rng()*caps.length)];
  const broad=.158+.196*rng();
  const nose=.010+.009*rng();
  // The face grid wraps round the temples. Scale to half the true width
  // at the chin and bring the bridge forward of the eye sockets in profile.
  faces.tile(id,5).surface(12,14,(u,v)=>{
    const h=2*u-1,a=1.17*h,q=Math.abs(h);
    const bridge=.017*bump(h/.18,(v-.55)/.19)+nose*bump(h/.224,(v-.405)/.071);
    const eyes=-.009*bump((q-.408)/.16,(v-.675)/.073);
    const brow=.006*bump((q-.389)/.28,(v-.759)/.072);
    const cheek=.009*bump((q-.5)/.22,(v-.451)/.134);
    const mouth=(open?-.016:.004)*bump(h/.31,(v-.208)/.079);
    const jaw=1-broad*bump(v/.229,0)-.064*bump((v-1)/.11,0);
    const chin=.009*bump(h/.3,(v-.056)/.096);
    const z=.021+.088*Math.cos(a)+bridge+eyes+cheek+mouth+brow+chin-.012*bump(v/.057,0);
    const shade=1-((hood||knit) ? .46 : cap ? .69 : .28)*saturate((v-.51)/.352);
    return [Math.sin(a)*jaw*width,y+length*v+.039*q*q*(1-v),z,0xffe5d5,
      (.3+.71*Math.cos(a))*(.37+.63*Math.min(1,v*8))*shade];
  });
  skin.turn(0,y,-.014,[[-.009,.034,.067,0,.032],[.012,.048,.079,0,.03],[.044,width*.86,.089,0,.014],[.092,width,.097],
    [.152,width,.091],[.199,width*.79,.074],[.22,width*.45,.052]],pigment,12);
  for(const side of [-1,1]){
    skin.turn(width*side,y+.064,.002,[[0,.008,.011],[.028,.015,.02],[.058,.01,.014]],pigment,6);
    skin.spar([width*side*.94,y+.112,.025],[.064*side,y+.169,.048],.01,hair,6,.022);
  }
  const bald=id===10||id===20;
  skin.turn(0,y,-.035,[[.043,width*.76,.049],[.095,width*1.04,.081],
    [.143,width*1.09,.079],[.192,width,.081],[.221,width*.68,.053],[.231,.023,.031]],hair,12,.085);
  skin.turn(0,y,0,[[length-.005,width,.101],[length+.027,width*1.057,.103],
    [.218,width*.74,.077],[.235,.034,.039]],bald?pigment:hair,12,bald?.018:.097);
  if(hood){
    stormHood(cloth,id,y,width);
  }else if(knit){
    const h=y+length-.025;
    const dye=[0x1f2e42,0x202732,0x46303a,0x2c3f43,0x494555][id%5];
    const roll=id%3===0?.029:.043,tilt=id%2===0?.024:-.021;
    const slouch=id%3===2?.054:id%3===1?.025:0;
    cloth.turn(0,h,-.012,[[0,width*1.12,.124],[roll,width*1.19,.132],
      [.071,width*1.168,.124],[.105+.23*slouch,width*.94,.102,tilt*.59,-.009],
      [.127+.48*slouch,width*.56,.072,tilt,-.011-slouch],[.137+slouch*.64,width*.16,.031,tilt,-.018-1.41*slouch]],dye,14,.047);
    cloth.turn(0,h,-.006,[[0,width*1.16,.127],[.008,width*1.21,.136],
      [roll,width*1.213,.134],[roll+.007,width*1.11,.125]],dye,16,.056);
  }else if(cap){
    const high=rng()<.27,tilt=(rng()-.5)*.045;
    const h=y+length+.005;
    // A dark hatband with a separate peak. Its crown sits lower over the
    // peak than at the back, where the eight gores gather at the button.
    const size=high?.104:.082;
    cloth.surface(6,24,(u,v)=>{
      const a=TAU*u,k=Math.round(v*6);
      const x=[1.12,1.223,1.278,1.206,.926,.554,.117][k];
      const z=[.116,.129,.134,.122,.096,.056,.014][k];
      const seam=.5+.5*Math.cos(8*a);
      const fold=1-.041*seam*Math.sin(Math.PI*v);
      const y=size*[0,.077,.293,.564,.798,.954,1][k]-.024*Math.sin(a)*Math.sin(Math.PI*v);
      return [Math.cos(a)*x*width*fold+tilt*v,h+y,
        Math.sin(a)*z*fold-.024*v+.023*Math.sin(Math.PI*v),colour,.89-.17*seam];
    });
    cloth.turn(0,h,0,[[-.016,width*.933,.1],[-.015,width*1.121,.119],
      [.004,width*1.124,.119],[.005,width,.105]],0x241e1d,16);
    cloth.surface(5,14,(u,v)=>{
      const a=(u-.5)*2.59,i=Math.round(v*5);
      const t=[0,.557,1,1,.551,0][i];
      const radius=.11+.07*t*(1-.73*Math.sin(a)**2);
      return [Math.sin(a)*(width+.016*t),h-.006-.016*t*t-.008*Math.sin(a)**2-(i<3?.007:0),
        Math.cos(a)*radius,i<3?0x211a1b:colour,i<3?.42:.79];
    });
    cloth.turn(tilt,h+size,-.024,[[-.004,.017,.018],[.005,.014,.015]],0x28232a,8);
  }else if(!bald){
    const curls=woman?7:5;
    for(let j=0;j<curls;j++){
      const a=(j/(curls-1)-.5)*(woman?2.91:2.34);
      const x=Math.sin(a)*width*.89,z=Math.cos(a)*.089;
      const r=(woman?.027:.022)+rng()*.011;
      const dy=.021*Math.cos(a)+.014*Math.sin(3*a+id);
      skin.turn(x,y+length+dy,z,[[-.018,.012,.014],[.008,r,r],[.026,r*.88,r*.85,-.007],[.044,.01,.008,-.019,-.012]],hair,7,.16);
    }
    if(woman)skin.turn(0,y,-.071,[[.011,.056,.066],[.062,width*1.22,.085],[.127,width*1.15,.073]],hair,10,.131);
  }
  if(id===4||id===10||id===22){
    const depth=id===4?.074:.037;
    skin.turn(0,y,.049,[[-depth,.033,.029],[-.016,.059,.053],[.012,.069,.058],[.024,.074,.053]],hair,12,.122);
    for(const s of [-1,1]){
      skin.spar([s*.052,y-.011,.052],[s*width*.891,y+.087,.046],.031,hair,7,.014);
      for(let j=0;j<3;j++){
        const a=s*(.012+j*.014);
        skin.spar([a,y+.013,.098],[a*.819,y-depth+.008*j,.077],.011,hair,5,.004);
      }
    }
  }
}

function hand(body:Shop,centre:Point,s:number,pigment:number,g:Gesture,lead:boolean){
  const [x,y,z]=centre;
  const flat=g==="clap"||g==="call"||g==="wince",point=lead&&g==="point";
  const span=flat?.024:.035;
  body.turn(x,y,z,[[-.038,.025,.03],[-.007,span,.041],[.022,span,.046,-.002*s,.003],
    [.039,span*.857,.04,-.005*s],[.049,span*.628,.031,-.008*s]],pigment,8,.031);
  for(let j=0;j<4;j++){
    const k=.0197*j-.0296;
    const a:Point=[x+.004*s,y+.028,z+k];
    if(flat||point&&j===3){
      const tip=y+[.084,.098,.109,.102][j],spread=g==="wince"?1.57:g==="call"?1.312:1.106;
      const bend=g==="call"?.024:g==="wince"?.013:.008;
      const knuckle:Point=[x+.007*s,y+.054,z+k*1.04];
      const joint:Point=[x-.003*s,tip-.018,z+k*spread];
      body.spar(a,knuckle,.012,pigment,5,.011);
      body.spar(knuckle,joint,.011,pigment,5,.009);
      body.spar(joint,[x-bend*s,tip,z+k*spread],.01,pigment,6,.0061);
    }else{
      const b:Point=[x-.019*s,y+.061-.004*Math.abs(j-2),z+k];
      const c:Point=[x-.043*s,y+.047-.004*Math.abs(j-2),z+k*.963];
      body.spar(a,b,.014,pigment,6,.013);
      body.spar(b,c,.013,pigment,6,.011);
      body.spar(c,[x-.031*s,y+.022,z+k*.907],.012,pigment,5,.009);
    }
  }
  const thumb:Point=[x-(flat?.021:.036)*s,y+.022,z+(flat?.048:.034)];
  body.spar([x-.013*s,y-.012,z+.019],thumb,.019,pigment,7,.014);
  body.spar(thumb,[x-(flat?.021:.049)*s,y+.045,z+(flat?.055:.014)],.014,pigment,6,.009);
}

// Cut tapered sleeves across the warp. Two interrupted folds gather at
// the elbow while the cuff and hand share a rigid forearm pivot.
function sleeve(shop:Shop,a:Point,b:Point,radii:number[],colour:number) {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const length=Math.hypot(x,y,z);
  const inv=1/Math.hypot(x,z);
  const dx=z*inv,dz=-x*inv;
  const ex=y*dz/length,ey=(z*dx-x*dz)/length,ez=-y*dx/length;
  shop.surface(radii.length-1,8,(u,t)=>{
    const k=Math.round(t*(radii.length-1));
    const v=t*1.07-.035,angle=u*TAU;
    const r=radii[k]*(1+.08*Math.cos(angle*3+k));
    const c=r*Math.cos(angle),s=r*Math.sin(angle);
    return [a[0]+x*v+c*dx+s*ex,a[1]+y*v+s*ey,a[2]+z*v+c*dz+s*ez,colour,.88+.1*Math.cos(angle*2+k)];
  });
}

// The second on the red side has a long, heavy hand towel over his slicker.
// The fold doubles back over each shoulder, with uneven hem ends.
function towel(cloth:Shop,h:number){
  cloth.turn(0,h,-.117,[[-.128,.162,.076],[-.044,.148,.089],[.006,.132,.051]],0xc0baba,12,.079);
  for(const s of [-1,1]){
    cloth.surface(9,9,(u,v)=>{
      const edge=2*u-1;
      const x=.137+.063*edge+.014*Math.sin(v*7+s);
      const fold=.014*Math.cos(15*u+v*1.98+s)+.007*Math.sin(23*u-v);
      const drop=Math.max(0,1-v*1.51);
      const shoulder=Math.min(1,(1-v)*2.89);
      const y=h+.038-(.411+s*.062)*drop-.094*(1-shoulder)-.025*edge;
      const z=-.14+.317*shoulder+.024*drop+fold;
      return [s*x,y,z,.111<v&&v<.139?0x8b8987:0xe9e0d4,.81+5.86*fold-.078*edge*edge];
    });
  }
}

function scarf(cloth:Shop,h:number,s:number,colour:number) {
  const end=.341+(s+1)*.036;
  const at=(t:number):Point=>{
    const flat=Math.min(1,t*2.57);
    return [s*(.082+.037*Math.sin(3*t)+.012*t),h+.018-t*end,
      .031+.126*Math.sin(1.57*flat)+.034*t];
  };
  cloth.surface(9,9,(u,t)=>{
    const [x,y,z]=at(t);
    const a=TAU*u;
    const fringe=.003*Math.sin(a*3);
    const r=(.049+.009*Math.cos(17*t))*(1-.091*Math.cos(3*a));
    const rib=.013*Math.sin(a*3+4*t);
    return [x+r*Math.cos(a),y+fringe,z+(.044-.021*t)*Math.sin(a)+rib,
      colour,.79+.12*Math.cos(5*a-2*t)-(Math.round(t*9)===8?.31:0)];
  });
  const [x,y,z]=at(1);
  for(let k=-2;k<=2;k++)cloth.spar([x+k*.017,y+.01,z],[x+k*.018,y-.018-.006*(k%2),z+.01],.006,colour,4);
}

type Shops={skin:Bank;cloth:Bank;faces:Bank};
export function patron(shops:Shops,seat:number,id:number,anchor:Point,yaw:number,rng:()=>number,wet:boolean,second:boolean):Spectator {
  const {skin,cloth,faces}=shops;
  const joint=(n:number)=>{skin.joint(seat,n);cloth.joint(seat,n);faces.joint(seat,n);};
  const [pigment,,temperament]=cast[id];
  const gesture=second?"watch":temperament;
  const handSide=rng()<.5||id===13?1:-1,woman=women.has(id);
  const wear=Math.floor(5*rng());
  const coat=oilskins[Math.floor(oilskins.length*rng())];
  const shirt=shirts[Math.floor(shirts.length*rng())];
  const fabric=wet?[0x293d53,0x303540,0x283c41,0x3a343e,0x4f4b4e,0x3d475b][id%6]:wear===1?shirt:coat;
  const sleeves=wet||wear!==1&&wear!==2;
  const h=(woman?.699:.752)+rng()*.107-(second?.034:0);
  const width=(woman?.183:.197)+rng()*.032+(wet?.009:0)+(second?.041:0);
  const p:Spectator={anchor,yaw,gesture,hand:handSide,phase:rng()*TAU,tempo:.83+.38*rng(),delay:.055+rng()*.272,
    seat,perch:0,neck:[0,h+.005,.019],arms:[]};
  const pants=rng()<.55?0x222431:0x41342f;
  for(const s of [-1,1]){
    const knee:Point=[s*(.119+.068*rng()),.063,.338];
    const foot:Point=[s*(.131+.037*rng()),-.372,.348-.12*rng()];
    joint(7);
    cloth.spar([s*.09,.053,-.04],knee,.098,pants,8,.081);
    joint(0);
    cloth.spar(knee,foot,.083,pants,7,.056);
    skin.spar(foot,[foot[0]+s*.023,foot[1]-.036,foot[2]+.159],.062,0x201b1a,7,.047);
  }
  joint(1);
  skin.turn(0,h,-.012,[[-.141,.088,.09],[-.043,.067,.069],[.071,.057,.053,0,.017]],pigment,9);
  cloth.turn(0,h,0,[[-h,.169,.132,0,-.058],[-h+.123,.18,.132,0,-.05],
    [-.443,width*.88,.143],[-.341,width*.88,.141],[-.201,width*1.02,.141],
    [-.136,width*1.05,.124],[-.086,width*.968,.111],[-.053,width*.733,.094],
    [-.031,.095,.084],[-.014,.076,.071]],fabric,12,.039);
  const pale=wet?0x586178:wear===1?0xa79d8a:shirt;
  cloth.turn(0,h,-.006,[[-.052,.095,.097],[-.021,.085,.087],[.005,.071,.077]],wear===1?pale:fabric,10,.028);
  cloth.surface(5,4,(u,v)=>{
    const depth=[.152,.156,.153,.14,.119,.085][Math.round(5*v)];
    const a=(u-.5)*2;
    return [a*(.019+v*.047),h-.346+.318*v,depth-a*a*.009,pale,.81+.13*v-.11*a*a];
  });
  for(let j=0;j<3;j++)skin.spar([0,h-.181-j*.082,.153],[0,h-.181-j*.082,.164],.007,0x795e48,5);
  const tie=!wet&&(wear===3||lined.has(id));
  if(tie){
    const colour=rng()<.5?0x763837:0x344561;
    cloth.panel([-.017,h-.312,.163],[.017,h-.312,.163],[.011,h-.14,.151],[-.011,h-.14,.151],colour);
    cloth.panel([-.011,h-.14,.151],[.011,h-.14,.151],[.009,h-.063,.116],[-.009,h-.063,.116],colour);
    cloth.turn(0,h-.083,.116,[[0,.013,.014],[.031,.02,.017]],colour,6);
  }
  if(wet&&id%4!==0){
    // A wet cape, bunched behind the neck, drops over the yoke and splits
    // at the throat. Gathered pleats run over the shoulder, clear of the jaw.
    cloth.surface(5,24,(u,v)=>{
      const a=(u-.5)*(TAU-.19-.28*(1-v));
      const pleat=Math.sin(a*11+v*.47+id)*.019+Math.cos(a*6-.3*v)*.009;
      const flare=1-v;
      const back=.5+.5*Math.cos(a);
      const w=.115+Math.sin(1.39*flare)*(width-.052)+pleat;
      const d=.099+.08*flare+pleat*.54;
      return [w*Math.sin(a),h+.033+.036*back-(.225+.111*back+.033*Math.cos(5*a))*flare,
        -d*Math.cos(a)-.041*back,fabric,.83+1.7*pleat+.11*v];
    });
    cloth.turn(0,h,-.038,[[-.093,.126,.135],[-.021,.145,.13],[.031,.125,.113],[.053,.096,.092]],fabric,13,.141);
  }
  if(second)towel(cloth,h);
  for(const s of [-1,1]){
    const main=s===handSide;
    cloth.panel([s*.009,h-.063,.122],[s*.053,h-.122,.141],[s*.086,h-.051,.106],[s*.042,h-.013,.077],pale);
    if(wear!==1||wet){
      cloth.panel([s*.016,h-.366,.156],[s*.119,h-.151,.136],[s*.097,h-.104,.134],[s*.05,h-.138,.149],fabric,1.35);
      cloth.panel([s*.069,h-.137,.147],[s*.133,h-.086,.106],[s*.08,h-.009,.074],[s*.05,h-.102,.139],fabric,1.24);
    }
    if(!second&&(wear===4||wet&&id%5===0)){
      const yarn=wet?(id%2?0x6b4641:0xa2a39c):woman?0x813e3e:0xb6aa91;
      scarf(cloth,h,s,yarn);
    }
    const shoulder:Point=[s*width*.89,h-.148,.011];
    let elbow:Point=[s*(width+.045),h-.423,.102];
    let wrist:Point=[s*.113,h-.215,.287];
    if(gesture==="champion"&&main){
      elbow=[s*(.299+.042*rng()),h-.005,.202];wrist=[s*.216,h+.235,.28];
    } else if(gesture==="urge"&&main){
      elbow=[s*.31,h-.263,.222];wrist=[s*.179,h-.058,.375];
    } else if(gesture==="point"&&main){
      elbow=[s*.264,h-.173,.233];wrist=[s*.156,h-.039,.456];
    } else if(gesture==="call"){
      elbow=[s*.246,h-.201,.173];wrist=[s*.091,h+.006,.132];
    } else if(gesture==="clap"){
      elbow=[s*.201,h-.372,.137];wrist=[s*.103,h-.217+s*.013,.327+s*.009];
    } else if(gesture==="wince"){
      elbow=[s*(width+.011),h-.389,.119];
      wrist=[s*(main?.073:.104),h-(main?.117:.153),.246];
    } else if(gesture==="watch"){
      if(main)wrist=[s*.058,h-.162,.22];
      else wrist=[-s*.015,h-.478,.245];
    } else if(gesture==="spar"){
      elbow=[s*.204,h-.333,.161];wrist=[s*.115,h-.103,.266];
    }
    p.arms.push({side:s,shoulder,elbow});
    joint(s===-1?3:5);
    const upper=sleeves?fabric:shirt;
    cloth.turn(shoulder[0],shoulder[1],0,[[-.098,.075,.077],[-.013,.091,.094],[.046,.082,.081],[.071,.051,.059,-.014*s]],upper,8,.047);
    sleeve(cloth,shoulder,elbow,[.086,.081,.071,.078,.059],upper);
    cloth.turn(elbow[0],elbow[1],elbow[2],[[-.063,.031,.035],[-.023,.064,.062],[.03,.063,.062],[.062,.036,.041]],upper,8,.08);
    if(!sleeves)cloth.spar(elbow,[mix(elbow[0],shoulder[0],.22),mix(elbow[1],shoulder[1],.22),mix(elbow[2],shoulder[2],.22)],.069,pale,9,.076);
    joint(s===-1?4:6);
    const point=(t:number):Point=>[mix(elbow[0],wrist[0],t),mix(elbow[1],wrist[1],t),mix(elbow[2],wrist[2],t)];
    sleeve(sleeves?cloth:skin,elbow,point(.92),[.054,.063,.059,.047,.034],sleeves?fabric:pigment);
    if(sleeves)cloth.spar(point(.77),point(.92),.049,pale,8,.041);
    skin.spar(point(.85),wrist,.034,pigment,7,.032);
    hand(skin,wrist,s,pigment,gesture,main);
  }
  joint(2);
  head(skin,faces,cloth,id,h-.019,rng,wet);
  return p;
}
