import { shoulder } from "./shoulder";
import { register } from "./albedo";
// Absolute performance rig. Same inputs produce the same anatomy on a live
// frame, a backwards scrub and the first frame of a restored fight.
import { finish } from "./surfaces";
import { type Texture, Group, Matrix4, Object3D, Quaternion, Vector3 } from "three";
import { legCycle, sampleMotionAction } from "../../../src/lib/game-studio/worlds/motion/rig-keys";
import { footBeat, travelled } from "../bout/footwork";
import { rules } from "../bout/rules";
import type { FighterPose } from "../pose";
import { makeHead } from "./portrait";
import { makeArm, makeLeg, makeTorso } from "./anatomy";
import { makeGlove } from "./glove";
import { makeShoe, makeTrunk, makeWaist } from "./kit";
import { abs, cos, mix, roster, sat, sides, sin, smooth, TAU, v } from "./loft";

type Identity = 0 | 1 | 2 | 3;
// Reach is fixed by the rules. Author settings edit wind-up, not distance.
const {moves} = rules({});
const yAxis = v(0,1), xAxis = v(1), zAxis = v(0,0,1);
const hand = (side: number) => side === -1 ? "left" : "right";
const rotation = (yaw: number,pitch: number,roll: number) =>
  new Quaternion().setFromAxisAngle(xAxis,roll)
    .multiply(new Quaternion().setFromAxisAngle(zAxis,pitch))
    .multiply(new Quaternion().setFromAxisAngle(yAxis,yaw));

function gesture(p: FighterPose) {
  const move = p.move;
  if (move !== "jab" && move !== "cross" && move !== "body" && move !== "feint") return null;
  const name = move === "body" ? "hook" : move;
  // Warp the shared action curves at the bout's exact impact sample. Changing
  // crossFrames stretches anticipation independently of the hand's return.
  const key = sampleMotionAction(name,0,1).contactTime;
  const t = p.progress <= .65 ? key*p.progress/.65 : mix(key,1,(p.progress-.65)/.35);
  return sampleMotionAction(name,t,1);
}

function performance(p: FighterPose, time: number, gap: number) {
  const {progress:t,move} = p;
  const phase = time + (p.facing < 0 ? 1.782 : 0);
  const fatigue = 1 - p.stamina/100, damage = 1 - p.health/100;
  const corner = move === "corner" ? 1 : 0;
  const wait=p.cornerAge??0;
  const listen=corner*smooth((wait-.26)/.68);
  const nod=corner*(.5+.5*sin(3.19*wait-.68))**5;
  const breath = sin(phase*3.65)+.21*sin(phase*7+.3);
  // The referee freezes a newly resolved strike at recoil=1. Compress the
  // cheek at that instant, then let the head snap back AFTER leather contact.
  const snap=p.headSnap??0;
  const hit = p.recoil*(.091+.909*smooth((1-p.recoil)/.297));
  const bodyHit = p.low ? hit : 0, headHit = hit-bodyHit;
  const load = gesture(p);
  const extension = load?.extension ?? 0, twist = load?.twist ?? 0;
  const wind = load?.tell ?? 0, follow = load?.follow ?? 0;
  // A cross is a kinetic chain. Launch the rear boot and pelvis roughly
  // three ticks ahead, then meet the glove exactly at judged contact.
  const advance=move==="cross"?.116*smooth(t/.263)*(1-smooth((t-.483)/.151)):0;
  const drive=advance?gesture({...p,progress:t+advance}):load;
  const pushOff=drive?.extension??extension;
  const transfer=(drive?.twist??twist)-twist;
  const punching = move === "cross" ? 1 : -1;
  const body = move === "body" || move === "feint" ? 1 : 0;
  const range = move==="cross" || move==="body" || move==="jab" ? moves[move].reach : gap;
  const guard = move === "guard" ? (hit>0 ? 1 : smooth(t)) : 0;
  const lowGuard = guard * Number(p.low);
  const slip = p.evasion ?? (move === "slip" ? smooth(t/.209)*smooth((1-t)/.25) : 0);
  const lean=slip*(p.lane??1);
  const clinch = move === "clinch" ? smooth(t/.2)*smooth((1-t)/.24) : 0;
  // A short push and yield in the tie. The trunks and shoulder on the
  // receiving side give before the opposite boxer releases their overhook.
  const bind=clinch*sin(8.32*t-.907)*p.facing;
  const knee = move === "down" ? smooth(t/.2)*smooth((1-t)/.22) : 0;
  const orbit=p.lateral;
  const pivoting=p.facing<0;
  const beat=footBeat(p);
  const moving = sat(beat.speed*1.2);
  const stride = p.stride*p.facing/.315;
  const support=p.support?{step:p.support.stride*p.facing/.315,
    offset:travelled(p.stride,p.support.stride)*p.facing,phase:t,slipping:move==="slip"}:null;
  const bounce = (1-corner)*(1-knee)*(.009*sin(phase*8.75) + moving*.012*cos(beat.phase*TAU*2));
  const tell = p.tell * wind;
  const near = smooth((1.044-gap)/.255);
  const wall=smooth(((p.rearDepth??0)-2.685)/.315)*(1-knee)*(1-corner);
  const brace=wall*(1-slip*.86)*(1-extension*.93)*(1-clinch);
  // The referee measures from the stance centre. At close quarters both
  // boxers sit behind their front toe. The pocket gives the straight rear
  // hand room to travel and keeps the elbow behind the line of the punch.
  const seat=smooth((1.147-gap)/.258)*(1-clinch)*(1-corner)*(1-knee);
  const plant = near*extension*(1-.7*body);
  const lunging = extension*(1-near);
  const squat = .081*slip+.052*guard+.064*body*extension+.056*bodyHit+.036*wind+.019*fatigue+.021*plant;
  const hips = v(-.028 - seat*(.061+.029*extension*(1-body)) + .054*transfer + .026*pushOff - .047*brace + .054*lunging - .053*wind - .074*hit + .034*plant - .082*slip - .097*corner + .025*bind,
    .891+bounce-squat +.001*corner, .082*lean + .01*sin(phase*5.1)+.032*tell);
  hips.lerp(v(-.062,.497,.036),knee);
  const yaw = -.49 + .19*transfer + punching*twist*(twist<0?.52:1.155) + .165*wind + .24*lean + .23*clinch + .081*bind + .21*corner;
  const hipYaw=yaw*.53+.602*transfer;
  const pitch = -.137 + .039*seat*(1-body*extension) + .175*brace - .076*guard + .041*slip - .03*lunging + .008*near*extension
    -.194*body*extension + .185*headHit - .29*bodyHit -.042*corner + .019*breath*corner - .209*knee -.057*clinch-.035*bind;
  const roll = .011*sin(phase*4.3)+.336*lean - .179*tell + .235*clinch - .122*headHit + .08*knee-.092*punching*extension;
  const chest = rotation(yaw,pitch,roll);
  const inflate = breath*(.009+.012*fatigue+.011*corner);
  const point = (x: number,y: number,z: number) => v(x,y*(1+.28*inflate),z).applyQuaternion(chest).add(hips);

  // Inside, preserve the hip drive over the planted foot and reduce
  // protraction as the elbow takes a shorter path behind the hand.
  if(move==="jab" || move==="cross"){
    const pivot=point(.011,.507,punching*.198).x+.043*extension-.019*wind;
    const path=Math.max(.008,Math.min(gap,range)-.926);
    hips.x-=Math.min(.075,Math.max(0,pivot-path))*extension;
  }
  const jaw = point(.019,.609,0).add(v(.036-.038*headHit-.029*snap-.028*guard,-.009-.032*guard-.04*slip-.046*knee-.043*clinch-.016*fatigue,.053*lean-.026*snap));
  // The leading saccade is solved from the opponent's eyes below.
  // Follow with a slower neck turn, even while retracting a missed punch.
  const pursuit=(p.pursuit??0)*(1-headHit);
  const head = rotation(yaw*.12+.101*pursuit-.216*headHit-.265*snap-.084*corner-.072*listen,
    -.158-.057*pursuit-.092*fatigue-.18*guard+.251*headHit+.171*snap-.301*knee
      -.18*corner+.113*listen-.069*nod-.18*clinch-.2*bodyHit,roll*.5-.073*corner);
  const eye = v(.09,.116,0).applyQuaternion(head).add(jaw);
  const chin = v(.096,.044,0).applyQuaternion(head).add(jaw);
  const sternum = point(.125,.355,0);
  const liver = point(.097,.228,.04);
  return {time,wall,bind,beat,orbit,pivoting,gap,hipYaw,pushOff,impactPoint:p.impactPoint,fatigue,damage,corner,breath,hit,body,range,extension,punching,guard,lowGuard,slip,clinch,knee,moving,stride,support,
    tell,wind,follow,lunging,near,hips,yaw,chest,inflate,point,jaw,head,eye,chin,sternum,liver};
}
type Performance = ReturnType<typeof performance>;

/** Contact, in the frame of the striking boxer. A replay retains these
 * coordinates while the other boxer recoils independently. */
export function strikePoint(p:FighterPose,other:FighterPose,time:number):[number,number,number] {
  const distance=abs(other.x-p.x);
  const peer=performance(other,time,distance);
  const mark=p.move==="body" ? peer.liver : peer.chin;
  return [distance-mark.x,mark.y,(other.z-p.z)*p.facing-mark.z];
}

// Analytic two-bone solve with a prescribed plane: the elbow stays underneath
// the wrist and the knee tracks over the toe even at a planted heel pivot.
function joint(a: Vector3,b: Vector3,first: number,second: number,pole: Vector3) {
  const ab = b.clone().sub(a);
  const distance = Math.max(.0001,ab.length());
  const axis = ab.multiplyScalar(1/distance);
  const reach = Math.min(first+second-.0004,Math.max(abs(first-second)+.0001,distance));
  const along = (first*first-second*second+reach*reach)/(2*reach);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  return a.clone().lerp(b,along/reach).addScaledVector(pole,Math.sqrt(Math.max(0,first*first-along*along)));
}

function attach(mesh: Object3D,a: Vector3,b: Vector3,front: Vector3,length: number,width=1) {
  const y = b.clone().sub(a), height = y.length();
  y.normalize();
  const z = v().crossVectors(front,y);
  if (z.lengthSq()<.00001) z.crossVectors(abs(y.z) < .95 ? zAxis : yAxis,y);
  z.normalize();
  const x = v().crossVectors(y,z);
  mesh.position.copy(a);
  mesh.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
  mesh.scale.set(width,height/length,width);
}

function legArt(side: number,id: Identity) {
  const look = roster[id];
  const leg = makeLeg(look);
  const boot = makeShoe(look,side);
  const {mesh:satin,seam} = makeTrunk(look,side,leg.last);
  return {leg,boot,satin,parts:[leg.mesh,boot,satin], apply(p: Performance,belt:Object3D) {
    seam.position.copy(belt.position);
    seam.quaternion.copy(belt.quaternion);
    seam.scale.copy(belt.scale);
    const rear = side > 0;
    const step = p.stride + (rear ? .5 : 0);
    const cycle = legCycle(step-Math.floor(step),0);
    // Planted interval subtracts exactly the distance travelled by the root.
    const walk = (1-p.knee)*(1-p.corner);
    let dx = .315*cycle.stance*.5*cycle.reach*walk;
    const gait=legCycle(p.beat.phase+(rear?.5:0),0);
    let lift = gait.lift*p.moving*walk;
    let lateral=0;
    if(p.orbit){
      // During the support interval the foot moves back along the arc
      // by the same distance as the root. Alternate feet on the return.
      const turn=legCycle(.285+p.orbit.stride/.225+(rear?.5:0),0);
      const radius=p.pivoting?(rear?-1.12:.98):1-(rear?-.379:.253)/p.gap;
      lateral=.225*.5*turn.stance*turn.reach*radius*walk;
    }
    // Film the supporting toe as the punch starts. Drive the hip from
    // that anchor and let the stepping boot arrive before full extension.
    // Re-seat the heel only on withdrawal with a shallow travelling arc.
    if(p.support){
      const {offset,phase,slipping}=p.support;
      const anchored=legCycle(p.support.step+(rear?.5:0),0);
      const fixed=.315*anchored.stance*.5*anchored.reach+offset;
      const push=rear&&!slipping;
      const t=push?smooth((phase-.687)/.309):smooth((phase-.123)/.439);
      const distance=abs(dx-fixed);
      dx=mix(fixed,dx,t);
      lift=4*t*(1-t)*sat(distance*9)*(push?.53:.71);
    }
    const yaw = (rear ? -.422 : .101)-.096*(p.orbit?.speed??0);
    const pivot = rear ? .431*p.pushOff-.029*p.near*p.pushOff-.074*p.wind+.37*p.knee : -.106*p.lunging;
    const pitch = rear ? -.076-.532*p.pushOff-.077*p.near*p.pushOff-.114*p.slip-.146*p.wind-.26*lift-.96*p.knee+.126*p.corner : -.16*lift;
    const toe = v(.155,0,0).applyAxisAngle(yAxis,yaw);
    const plant = v((rear ? -.379+.135*p.wall : .253) + dx, .048*lift, side*.127+lateral)
      .lerp(rear ? v(-.551,.034,.132) : v(.335,0,-.142),p.knee)
      .lerp(v(-.028,0,side*.196),p.corner).add(toe);
    boot.quaternion.setFromAxisAngle(yAxis,yaw+pivot).multiply(new Quaternion().setFromAxisAngle(zAxis,pitch));
    boot.position.copy(plant).sub(v(.155,0,0).applyQuaternion(boot.quaternion));
    if (rear && boot.morphTargetInfluences) boot.morphTargetInfluences[0]=p.knee;
    const ankle = v(.001,.091,0).applyQuaternion(boot.quaternion).add(boot.position);
    const hip = v(0,0,side*.09).applyAxisAngle(yAxis,p.hipYaw).add(p.hips);
    const forward = v(1,0,0).applyAxisAngle(yAxis,yaw+pivot);
    const knee = joint(hip,ankle,.453,.427,forward.clone().add(v(.19,0,side*(.226+(rear?.883:.092)*p.extension))));
    if (rear) knee.lerp(v(-.049,.064,.137),p.knee);
    attach(leg.last,knee,hip,forward,.453,look.heft);
    attach(leg.first,ankle,knee,forward,.427,look.heft);
    leg.first.position.copy(knee);
    leg.meet();
  }};
}

function armArt(side: number,id: Identity,wet:boolean,hide?:Texture) {
  const look = roster[id];
  const arm = makeArm(look,side,id);
  const handwear = makeGlove(look,side,wet,hide);
  const glove = handwear.mesh;
  const contact = v();
  return {arm,glove,parts:[arm.mesh,glove], contact, apply(p: Performance, peer: Performance, gap: number, lateral: number, firstPerson: boolean) {
    const rear = side>0, striking = p.punching===side;
    const reach = striking ? p.extension : 0;
    const shoulder = p.point(.011,.507,side*.198*look.heft);
    shoulder.y += (rear ? .062*p.tell : -.016*p.tell) + .037*reach + .027*p.guard;
    shoulder.z += side*(rear?.021:.006)*p.wind;
    shoulder.x += .016*reach-.019*p.wind;
    const idle = v(rear ? .165 : .231,-.126-.064*p.fatigue+(rear ? .035 : -.018),side*(rear ? .135 : .137));
    if(firstPerson) idle.add(v(rear ? .092:.081,rear ? -.048:-.013,side*(rear ? .078:.095)));
    idle.add(p.jaw);
    idle.x -= .047*p.near + .051*p.wind*Number(striking);
    idle.y += .009*p.breath+.005*sin(p.time*4.7+side*1.7)-.06*p.wind*p.body;
    if(rear&&striking){
      // Seat the red wrist as the shoulder loads. Keep a window of skin
      // above the binding for both the rising tell and the edited dip.
      idle.y-=.101*p.wind-.013*p.tell;
      idle.z-=.033*p.wind;
      idle.x-=.021*p.wind;
    } else if(rear && p.punching<0){
      // A high home for the free glove at the end of a lead jab.
      idle.x-=.054*p.extension;
      idle.z+=.041*p.extension;
    } else if(!rear&&p.punching>0) {
      idle.y+=.034*p.wind-.021*p.extension;
      idle.x-=.051*p.wind+.107*p.extension;
      idle.z-=.019*p.wind+.081*p.extension;
    }
    const meeting=side===-peer.punching && Boolean(p.lowGuard)===Boolean(peer.body);
    const caught=meeting?p.guard*smooth((peer.extension-.71)/.28):0;
    const guard = p.jaw.clone().add(v(.162-.027*caught,-.057-.244*p.lowGuard+.013*caught,
      side*mix(firstPerson?.172:.092,.094,caught)));
    const wrist = idle.lerp(guard,p.guard);
    // Part an open guard as the other hand comes through, without moving a
    // deliberate block off its line. A slip evades with the torso instead.
    const parted = peer.extension*(1-peer.body)*(1-p.guard)*(1-p.slip)*(1-reach);
    // Keep the far glove against the temple when beaten through an
    // open guard. The glove on the impact side moves outside the stroke.
    const home=side===peer.punching;
    const shaken=p.hit*(1-p.guard)*(1-reach);
    wrist.z+=side*((home?.049:.082)*parted+.017*peer.slip+.016*shaken);
    wrist.x-=(home?.068:.026)*parted;
    wrist.y+=(home?.034:-.043)*parted-.012*peer.slip-.026*shaken;
    wrist.lerp(p.jaw.clone().add(v(.195,firstPerson ? -.196 : -.101,side*(firstPerson ? .226:.139))),p.slip);
    wrist.lerp(v((rear ? .214 : .419)-.023*p.bind,(rear ? 1.227 : 1.409)+.018*p.bind,side*(rear ? .208 : .257)),p.clinch);
    wrist.lerp(rear ? v(.055,1.101+.009*p.breath,.469)
      : v(.277,1.102+.011*p.breath,-.461),p.corner);
    wrist.lerp(rear ? v(.199,.387,.241) : v(.353,.632,-.182),p.knee);
    const direction = firstPerson ? v(rear ? .447 : .51,.921,-.268*side).normalize()
      : v(rear?.58:.617,.82,-.057*side).normalize();
    direction.lerp(v(.01,1,-.045*side),p.guard);
    direction.lerp(v(.96,.071,-.259*side),p.clinch);
    direction.lerp(v(.51,-.814,.17*side),p.corner);
    direction.lerp(v(.64,-.78,-.038*side),p.knee);
    const elbowPole = v(-.355+.41*reach,rear?-1:-.969,side*(.638+.576*p.body*reach+.196*p.follow));
    elbowPole.lerp(rear ? v(-.29,-.43,.59) : v(-.115,.593,-.798),p.corner);
    const meetsGuard=peer.guard>0 && Boolean(peer.lowGuard)===Boolean(p.body) && gap<=p.range;
    const squeeze=reach*(p.impactPoint?1:meetsGuard?.634:0)*smooth((reach-.87)/.124);
    if(reach > 0) {
      const mark = (p.body ? peer.liver : peer.chin).clone();
      // The boxer cannot steer into a slip after committing. Keep the strike on
      // its original line. A matching block catches it on the raised glove.
      mark.z = mix(mark.z,p.body ? -.118 : -.041,peer.slip);
      mark.y = mix(mark.y,p.body ? 1.158 : 1.557,peer.slip);
      mark.x = mix(mark.x,p.body ? .103 : .247,peer.slip);
      if (meetsGuard) {
        // Mark the outside of the covering pad. Its wrist absorbs the last
        // 27 mm as the leather folds around the other hand.
        mark.x=mix(mark.x,peer.jaw.x+.234,peer.guard);
        mark.z = -.094*side;
        mark.y = peer.jaw.y+.053-.237*peer.lowGuard;
      }
      const miss = gap > p.range && peer.hit===0;
      const travel = miss ? p.range-.046 : gap;
      const target = p.impactPoint ? v(...p.impactPoint) : v(travel-mark.x,mark.y,lateral-mark.z);
      // Solve to the actual leather at contact. In particular the forearm
      // and glove remain collinear on a shortened inside hook.
      const vector=target.sub(shoulder);
      const stretch=Math.min(.108,Math.max(0,vector.length()-.758));
      if(stretch>0) {
        const advance=vector.clone().setLength(stretch*reach);
        shoulder.add(advance);
        vector.sub(advance);
      }
      const goal = vector.clampLength(.153,.762).add(shoulder);
      const bent = joint(shoulder,goal,.307,.456,v(-.174,-.471+.276*p.body+.085*p.near,
        side*(.277+.163*p.near+.42*p.body)));
      const axis = goal.clone().sub(bent).normalize();
      // The foam loses depth at contact. Travel into it by the same
      // amount so a flat patch remains in contact while the jaw turns.
      wrist.lerp(goal.addScaledVector(axis,-.19+.0185*squeeze),reach);
      wrist.z += side*(.065*p.body+.046*p.near)*sin(reach*Math.PI);
      direction.lerp(axis,reach);
      elbowPole.lerp(bent.sub(shoulder).normalize(),smooth(reach));
    }
    direction.normalize();
    const elbow = joint(shoulder,wrist,.307,.266,elbowPole);
    const forearm=wrist.clone().sub(elbow).normalize();
    // Once the glove hangs over the rope it follows the forearm. In
    // guard and on withdrawal, keep the wraps seated inside the cuff.
    if(p.corner)direction.copy(forearm);
    else if(!p.knee&&!p.clinch&&direction.dot(forearm)<.867){
      const bend=new Quaternion().setFromUnitVectors(forearm,direction);
      const rest=new Quaternion();
      direction.copy(forearm).applyQuaternion(rest.rotateTowards(bend,.521));
    }
    attach(arm.first,shoulder,elbow,wrist.clone().sub(elbow),.307,look.heft);
    arm.first.position.copy(elbow);
    attach(arm.last,elbow,wrist,shoulder.clone().sub(elbow),.266,look.heft);
    arm.meet();
    arm.sweat.visible = p.fatigue>.19 || reach>.33;
    const dorsal = v(firstPerson?.879:-.81,firstPerson?-.164:.11,side*(firstPerson ? (rear ? .31:.442) : .667)).lerp(v(.05,.87,side*.42),reach).lerp(v(.2,.1,side),p.corner);
    attach(glove,wrist,wrist.clone().add(direction),dorsal,1);
    handwear.pose(p.time,squeeze+.25*caught,sat(4.7*(1-forearm.dot(direction))+.29*squeeze+.48*caught));
    contact.set(-.012,.19-.0185*squeeze,0).applyQuaternion(glove.quaternion).add(wrist);
  }};
}

export function createFighter(id: Identity,texture?: Texture,portraits?: Texture,wet=false,hide?:Texture) {
  const look = roster[id], root = new Group();
  root.name = look.name;
  const torso = makeTorso(look), head = makeHead(look,id,wet);
  const belt = makeWaist(look);
  const legs = sides.map(side => legArt(side,id));
  const arms = sides.map(side => armArt(side,id,wet,hide));
  const sockets=arms.map(({arm},i)=>shoulder(torso.mesh,arm.mesh,arm.first,look,sides[i]));
  root.add(...sockets.map(s=>s.mesh));
  for(const mesh of [torso.mesh,head.face,...sockets.map(s=>s.mesh),...legs.map(l=>l.leg.mesh),...arms.map(a=>a.arm.mesh)]) finish(mesh,"skin",texture,wet);
  if(portraits) {
    register(head.face,id,portraits);
    register(head.lips,id,portraits,"lip");
  }
  for(const mesh of [belt,...legs.map(l=>l.satin)]) {
    finish(mesh,"silk",undefined,wet);
    mesh.material.roughness=mesh===belt?.626:wet?.428:.481;
    mesh.material.normalScale.setScalar(.693);
    mesh.material.envMapIntensity=mesh===belt?.79:1.21;
  }
  for(const leg of legs) finish(leg.boot,"leather",undefined,wet);
  const eye = v(), chin = v(), sternum = v(), left = v(), right = v();
  const hands = {left,right};
  root.add(torso.mesh,head.root,belt,...legs.flatMap(l=>l.parts),...arms.flatMap(a=>a.parts));
  function pose(p: FighterPose,other: FighterPose,time: number,firstPerson: boolean) {
    root.position.set(p.x,0,p.z);
    root.rotation.y = p.facing > 0 ? 0 : Math.PI;
    const gap = abs(other.x-p.x);
    const s = performance(p,time,gap), peer = performance(other,time,gap);
    const world = (out: Vector3,pt: Vector3) => out.copy(pt).applyQuaternion(root.quaternion).add(root.position);
    torso.mesh.position.copy(s.hips);
    torso.mesh.quaternion.copy(s.chest);
    torso.mesh.scale.set(look.heft*(1+s.inflate),1+.28*s.inflate,look.heft*(1+.38*s.inflate));
    torso.drops.visible = wet || s.fatigue>.21;

    belt.position.copy(s.hips);
    belt.quaternion.setFromAxisAngle(yAxis,s.hipYaw).slerp(s.chest,.64);
    belt.scale.set(look.heft,1,look.heft);
    head.root.position.copy(s.jaw);
    head.root.quaternion.copy(s.head);
    head.root.visible = !firstPerson;
    {
      // Move the iris underneath its lid in proportion to the opponent's
      // angular displacement in the boxer's head frame, including slip depth.
      const focus=s.corner?v(.861,1.435,.37):v(gap-peer.eye.x,peer.eye.y,(other.z-p.z)*p.facing-peer.eye.z);
      const sight=focus.sub(s.eye).applyQuaternion(s.head.clone().invert());
      const focalDistance=sight.length();
      head.focus(sight.normalize(),s.corner?.861:gap,time,p.low ? 0 : p.recoil,peer.punching,s.corner,focalDistance);
    }
    head.expression(time,s.fatigue,s.damage,s.extension,p.recoil,s.breath);
    const nape = v(-.02,.059,0).applyQuaternion(s.head).add(s.jaw);
    torso.apply(nape,s.head,belt.quaternion,s.punching,s.extension,s.wind,s.tell,s.guard,p.low ? p.recoil : 0);
    world(eye,s.eye);
    world(chin,s.chin);
    world(sternum,s.sternum);
    for(let i=0; i<2; i++) {
      legs[i].apply(s,belt);
      arms[i].apply(s,peer,gap,(other.z-p.z)*p.facing,firstPerson);
      sockets[i].update();
      world(hands[hand(sides[i])],arms[i].contact);
    }
  }
  return {root,pose,eye,chin,sternum,left,right,boots:[legs[0].boot,legs[1].boot]};
}
