import { Group } from "three";
import { Clay, type Look, sat, sin, smooth } from "./loft";
import { portrait } from "./face";
import { hair } from "./hair";
import { features } from "./gaze";
import { finish } from "./surfaces";
import { facialMovement } from "./acting";
import { flush } from "./albedo";

export function makeHead(look: Look,id: number,wet=false) {
  const root = new Group();
  root.name = look.name + " • portrait";
  const {skin,depth,beard,width}=portrait(look,id);
  const detail=new Clay(), scalp=new Clay();
  const {lips,lids,focus,narrow,breathe}=features(skin,detail,look,id,depth);
  hair(scalp,look,id,depth,beard,width,detail);
  const cut=scalp.finish("Locks and flyaway strands",.55,true);
  const bristles=detail.finish("Brows, moustache and stubble",.65,true);
  finish(cut,"hair",undefined,wet);
  finish(bristles,"hair",undefined,false);
  const face=skin.finish("Cranium, orbit, nasal bridge, jaw and pinnae",.48,true);
  const anatomy=facialMovement(face);
  const surface=facialMovement(bristles);
  const state=flush(face), lipTone=flush(lips);
  root.add(face,cut,bristles,lips,lids);
  return {root,face,lids,lips,focus,expression(time: number, fatigue: number, damage: number, effort: number, hit: number, breath: number) {
    const {strike,hitSide,closure,repose,flinch}=narrow(time,fatigue,effort,hit);
    const bruise=smooth((damage-.052)/.54);
    const flush=sat(.12+.42*fatigue+.34*effort+.33*hit);
    const release=sat(.29*fatigue*(1-effort)+repose*(.86+.067*sin(time*2.3))+.29*flinch);
    state.set(bruise,flush,time,release);
    lipTone.copy(state);
    const crush=strike**1.52;
    const frown=sat(.23+.063*sin(time*4.26)+.38*effort+.56*closure)*(1-.84*release);
    const exhale=sat(.042+(.076+.32*fatigue+.12*repose)*(breath+1)+.33*effort+.112*fatigue+.295*repose)*(1-crush);
    anatomy(crush,hitSide,frown,bruise,exhale,release,flinch);
    surface(crush,hitSide,frown,bruise,exhale,release,flinch);
    breathe(exhale,Math.max(crush,.57*flinch),hitSide);
    lips.scale.set(1-.018*crush,1-.15*crush+.061*flinch,1-.066*effort-.089*flinch);
    lips.position.set(-.00033*crush,.044-.00046*bruise,-hitSide*.0008*crush);
  }};
}
