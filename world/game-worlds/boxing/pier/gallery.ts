import type { Vector3 } from "three";
import { Group, type Scene } from "three";
import { type Point, sequence } from "./fabrication";
import { patron } from "./patrons";
import { Bank, reactions, seatBounds, type Spectator } from "./reactions";
import type { Surfaces } from "./surfaces";

// Facing the ringside camera. The two centre banks are cast together to keep
// the shouting, shadowboxing and applauding spectators apart in the wide shot.
const rows=[
  [10,21,7,14,3,1,4,8,6,20,18,17,24],
  [22,5,2,9,0,11,15,13,12,23,16,19,10,14],
  [8,4,3,6,17,1,21,22,15,0,20,18,12,7],
];

// The front two benches on the north side sit on packing blocks. A shallower
// rake keeps the eyes of the front row clear of the lowest rope in profile.
export function seatHeight(face:number,row:number){
  const riser=face===0?Math.max(0,.106-row*.047):0;
  return -.72+row*.341+riser;
}

export function gallery(scene:Scene,surface:Surfaces,eye:Vector3){
  const rand=sequence(10231);
  const actors:Spectator[]=[];
  const sections=Array.from({length:8},()=>({
    skin:new Bank(),cloth:new Bank(surface.quay,.0018).tile(2),faces:new Bank(surface.faces),
    seats:[] as Spectator[],
  }));
  for(let face=0;face<4;face++){
    const yaw=face*Math.PI/2,co=Math.cos(yaw),si=Math.sin(yaw);
    rows.forEach((row,j)=>{
      row.forEach((tile,k)=>{
        const slot=k-.5*(row.length-1);
        const second=face===3&&j===2&&slot===5.5;
        if(j===2&&face!==3&&(face===0||Math.abs(slot)<2.5||rand()<.29))return;
        const x=slot*.544+.069*Math.sin(.78*k+face+2.43*j)+(rand()-.5)*.061;
        const z=-3.747-j*.743+(rand()-.5)*.119;
        const anchor:Point=[x*co+z*si,seatHeight(face,j)+.04,z*co-x*si];
        const aim=yaw-Math.atan2(x,-z)+(rand()-.5)*.29;
        const section=sections[face*2+Number(slot>=0)];
        const id=(tile+7*face)%25;
        // Extra cap folds and wet-weather garments must not change the
        // seat, timing or dominant hand of anyone farther along the bench.
        const costume=sequence(Math.floor(rand()*4294967296));
        const actor=patron(section,actors.length,id,anchor,aim,costume,surface.wet,second);
        // The man behind the bell and a few others are up on the balls
        // of their feet. Keep sightlines open through the centre aisle.
        if(face===0&&j===1&&tile===13){
          actor.perch=.306;
          actor.delay=.039;
          actor.phase=4.85;
        }else if(face===0&&j===0&&(tile===4||tile===8))actor.perch=tile===4?.311:.186;
        else if(!second&&j<2&&(k+3*j+2*face)%6===2)actor.perch=j===0?.292:.203;
        actors.push(actor);
        section.seats.push(actor);
      });
    });
  }
  const {palette,pose}=reactions(actors);
  const banks:Group[]=[];
  sections.forEach(({skin,cloth,faces,seats},i)=>{
    const root=new Group();
    root.name="Stevedores and spectators";
    const bounds=seatBounds(seats);
    skin.dress(root,"Hands and hair",.79,bounds,palette,surface.wet);
    cloth.dress(root,"Caps, oilskins and turned cuffs",.86,bounds,palette,surface.wet);
    const heads=faces.dress(root,"Spectators",.76,bounds,palette,surface.wet);
    if(i===0)heads.geometry.addEventListener("dispose",()=>palette.dispose());
    scene.add(root);
    banks.push(root);
  });
  return (...args:Parameters<typeof pose>)=>{
    // The moving press camera can reach the front bench. Remove the
    // bank between the lens and canvas before a head crosses a glove.
    const depth=[-eye.z,-eye.x,eye.z,eye.x];
    for(let i=0;i<banks.length;i++)banks[i].visible=depth[i>>1]<3.23;
    pose(...args);
  };
}
