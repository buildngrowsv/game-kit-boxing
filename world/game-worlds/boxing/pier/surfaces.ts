import { packageBytes } from "../../../src/lib/game-studio/worlds/audio/library";
import {
  RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture,
} from "three";
import type { WorldContext } from "../../../src/lib/game-studio/worlds/contract";

export type Surfaces = {
  canvas?: Texture;
  quay?: Texture;
  skin?: Texture;
  faces?: Texture;
  portraits?: Texture;
  hide?: Texture;
  wet: boolean;
  dispose():void;
};

export async function surfaces(ctx:WorldContext):Promise<Surfaces> {
  const loader=new TextureLoader();
  const load=async(key:string)=>{
    try {
      const bytes=await packageBytes(ctx.asset(key),ctx.signal);
      if(!bytes){
        if(!ctx.signal.aborted)ctx.emit("error",{code:"boxing_texture",key});
        return;
      }
      const local=URL.createObjectURL(new Blob([bytes],{type:"image/png"}));
      const texture=await loader.loadAsync(local).finally(()=>URL.revokeObjectURL(local));
      if(ctx.signal.aborted){texture.dispose();return;}
      texture.colorSpace=SRGBColorSpace;
      if(key==="skin"||key==="hide")texture.wrapS=texture.wrapT=RepeatWrapping;
      texture.anisotropy=8;
      return texture;
    }catch{
      if(!ctx.signal.aborted)ctx.emit("error",{code:"boxing_texture",key});
      return;
    }
  };
  const [canvas,quay,skin,faces,portraits,hide]=await Promise.all([load("swallow"),load("quayside"),load("skin"),load("gallery"),load("portraits"),load("hide")]);
  return {canvas,quay,skin,faces,portraits,hide,wet:ctx.config.rain===true,dispose(){
    for(const t of [canvas,quay,skin,faces,portraits,hide])t?.dispose();
  }};
}
