import { Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector4, type Texture } from "three";
import { abs, mix, smooth, bump } from "./loft";

// Frontal pigment registration in the four cells of the original portrait
// atlas. The eye whites, lips, nose profile and hair remain separate reliefs.
// Blend out past the temporal line and along both mandibular angles.
const marks = [
  // nose centre X, half inter-pupil distance, brow Y, eyes Y, nose Y, lips Y
  [324,111,202,241,394,492],
  [314,111,203,241,394,490],
  [325,122,182,226,375,488],
  [314,115,184,226,382,481],
];

const conditions=new WeakMap<Mesh,Vector4>();
export function flush(mesh:Mesh){
  const state=conditions.get(mesh)??new Vector4(0,0,0,0);
  conditions.set(mesh,state);
  return state;
}
export function register(face: Mesh,id: number,texture: Texture, feature: "face" | "lip" = "face") {
  const model=face.geometry, surface=face.material;
  const trauma=flush(face);
  if(!(surface instanceof MeshStandardMaterial)) return;
  const position=model.getAttribute("position");
  const [centre,pupil,brow,eye,nose,mouth]=marks[id];
  const uv: number[]=[], weight: number[]=[];
  const heights = [[-.002,625],[.014,576],[.044,mouth],[.073,nose],[.114,eye],[.127,brow],[.177,27],[.192,1]];
  for(let i=0;i<position.count;i++){
    const x=position.getX(i), y=position.getY(i)+face.position.y,z=position.getZ(i);
    let j=1;
    while(j<heights.length-1 && heights[j][0]<y) j++;
    const [lo,a]=heights[j-1], [hi,b]=heights[j];
    const row=mix(a,b,Math.max(0,Math.min(1,(y-lo)/(hi-lo))));
    const col=centre-z*pupil/.0328;
    uv.push(((id%2)*627+col)/1254,1-(Math.floor(id/2)*627+row)/1254);
    const seam=smooth((x-.017)/.04)*smooth((.186-y)/.018)*smooth((.075-abs(z))/.017)*smooth((y+.002)/.008);
    const iris=bump(abs(z)-.032,.021,y-.114,.0081);
    const lip=bump(z,.031,y-.044,.004);
    const hairline = 1-smooth((y-.163+abs(z)*.127)/.013);
    weight.push(feature==="face" ? seam*hairline*(1-smooth(iris*2.3))*(1-smooth(lip*1.3)) : i<face.userData.cavity ? 0 : .63,
      feature==="face" ? bump(z+.043,.019,y-.094,.012) : 0);
  }
  model.setAttribute("portrait",new Float32BufferAttribute(uv,2));
  model.setAttribute("pigment",new Float32BufferAttribute(weight,2));
  const skin=feature==="face"&&surface.map;
  const prior=surface.onBeforeCompile;
  const priorKey=surface.customProgramCacheKey();
  surface.onBeforeCompile=(shader,renderer)=>{
    if(skin)prior.call(surface,shader,renderer);
    shader.uniforms.pierPortrait={value:texture};
    shader.uniforms.pierInjury={value:trauma};
    shader.vertexShader="attribute vec2 portrait; attribute vec2 pigment; varying vec4 vFace; varying vec3 vJaw;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\n vFace=vec4(portrait,pigment); vJaw=position;");
    shader.fragmentShader="uniform sampler2D pierPortrait; uniform vec4 pierInjury; varying vec4 vFace; varying vec3 vJaw;\n"+
      shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 swatch=texture2D(pierPortrait,vFace.xy).rgb;
      float ratio=clamp(vFace.z,0.,1.);
      vec3 complexion=swatch*vec3(.877,.86,.872);
      float orbit=vFace.w;
      float tint=pierInjury.x*orbit;
      float stress=pierInjury.y;
      diffuseColor.rgb=mix(diffuseColor.rgb,complexion,ratio*.883);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.43,.59),.16*stress+.68*tint);
    `);
    if(skin) {
      shader.uniforms.pierWhiskers={value:id===1||id===3?1:id===2?.46:0};
      shader.uniforms.pierMark={value:id%2===1?-1:1};
      shader.fragmentShader=`
        uniform float pierWhiskers;
        uniform float pierMark;
        float relief(vec2 uv,vec2 spread){
          vec2 q=uv/spread;
          return exp(-dot(q,q));
        }
      `+shader.fragmentShader.replace("#include <metalnessmap_fragment>",`
        #include <metalnessmap_fragment>
        // Brow tension beside the bridge and its narrow creases are locked
        // in the same coordinates as the scar across the brow hair.
        float front=smoothstep(.016,.054,vJaw.x);
        float z=vJaw.z;
        float w=abs(z);
        float y=vJaw.y;
        float browHold=1.-.84*pierInjury.w;
        float carved=browHold*(relief(vec2(w-.0068-.211*(y-.139),y-.136-.04*z),vec2(.00191,.0091))
          +.51*relief(vec2(w-.0126-.355*(y-.137),y-.137+.048*z),vec2(.0016,.0076)));
        float orbitShade=relief(vec2(w-.034,y-.111-.095*(w-.034)),vec2(.02,.012));
        float pouch=relief(vec2(w-.034,y-.102-.145*(w-.034)),vec2(.015,.0022));
        float scar=relief(vec2(pierMark*z-.047-(y-.126)*.312,y-.135),vec2(.00137,.0093));
        float corrugator=browHold*relief(vec2(w-.0115-.14*(y-.14),y-.139),vec2(.0048,.013));
        float line=.159+.00145*cos(z*117.)+.0027*sin(z*64.);
        float ridge=relief(vec2(w,y-line),vec2(.037,.0009))+
          .65*relief(vec2(w-.017,y-line-.0051),vec2(.018,.00076));
        float nick=relief(vec2(z+.051,y-.093+.36*(z+.051)),vec2(.0069,.00125))
          +.72*relief(vec2(z+.0496,y-.088-.31*(z+.0496)),vec2(.0024,.00141))
          +.49*relief(vec2(z+.0553,y-.099-.17*(z+.0553)),vec2(.0014,.0019));
        vec3 red=vec3(.81,.228,.184);
        diffuseColor.rgb*=1.-front*(.33*carved+.206*orbitShade+.148*pouch+.12*ridge);
        diffuseColor.rgb*=mix(vec3(1.),red,front*(.379+.287*pierInjury.x)*orbit*(.94+.29*skinCloud));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.311,.032,.014),nick*front*.87);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.325,.19),scar*front*.51);

        // Shadow under the turned lip, interrupted along the moustache,
        // becoming a dense beard where the jaw turns back to the ear.
        float chin=1.-smoothstep(.01,.029,y+.007*exp(-w*w/.000138));
        float jawline=smoothstep(.027,.06,w-.189*y)*(1.-smoothstep(.058,.098,y-.23*w));
        float moustache=relief(vec2(w-.014,y-.061+7.*w*w),vec2(.017,.0053));
        float chinTuft=relief(vec2(w,y-.028),vec2(.0091,.011));
        float beard=max(max(chin,jawline),max(moustache,chinTuft));
        float stubble=beard*pierWhiskers*smoothstep(-.033,.025,vJaw.x);
        float whiskerGrain=1.-follicle.a;
        diffuseColor.rgb*=1.-clamp(.72+.208*skinCloud+.37*whiskerGrain,.43,.959)*stubble;
        roughnessFactor+=.17*stubble+.18*orbitShade*front+
          .071*front*relief(vec2(w-.022,y-.145),vec2(.041,.024));

        // Three slow tracks through the wet film. Their glints come from a
        // normal change in the existing relief and actual lights in the ring.
        float clock=pierInjury.z;
        float stepAlong=fract(.19*clock+.23+.32*sign(z));
        float track=.056+.0015*sin(y*152.+sign(z));
        float streak=relief(vec2(w-track,y-.119+.034*stepAlong),vec2(.00064,.019));
        float drop=relief(vec2(w-track,y-.158+.087*stepAlong),vec2(.00133,.00243));
        float centre=fract(.139*clock+.71);
        float centreDrop=relief(vec2(z-.027-.00164*sin(222.*y),y-.173+.042*centre),vec2(.00117,.0021));
        float film=front*pierFilm*(.21*streak+(1.-stepAlong*stepAlong)*drop+(1.-centre*centre)*centreDrop);
        roughnessFactor=max(.11,roughnessFactor-.275*film);
        float reliefHeight=film*.00104+front*(.00031*corrugator-.00028*ridge-.00049*carved+.00029*scar-.00042*nick);
      `).replace("#include <normal_fragment_maps>",`
        #include <normal_fragment_maps>
        vec3 pierDx=dFdx(-vViewPosition);
        vec3 pierDy=dFdy(-vViewPosition);
        vec3 deepX=cross(pierDy,normal);
        vec3 deepY=cross(normal,pierDx);
        float basis=dot(deepX,pierDx);
        vec3 gradient=deepX*dFdx(reliefHeight)+deepY*dFdy(reliefHeight);
        normal=normalize(normal-sign(basis)*gradient/max(abs(basis),1.e-9));
      `);
    }else if(feature==="lip"){
      shader.fragmentShader=shader.fragmentShader.replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        // Short vertical lip furrows. The lower lip catches a broken sheen
        // while the inner line rolls back towards the mouth guard.
        float height=vJaw.y;
        float sweep=vJaw.z*(1.-9.*height)+.00021*sin(626.*vJaw.z+312.*height);
        float fissure=pow(.5+.5*sin(2070.*sweep+sin(3680.*sweep)),4.);
        float vermilion=smoothstep(.002,.0043,-height)*(1.-smoothstep(.0043,.0074,-height));
        float inner=1.-smoothstep(.001,.00294,abs(height));
        float flesh=step(.2,ratio);
        diffuseColor.rgb*=1.-flesh*(.148*fissure+.28*inner);
        roughnessFactor+=flesh*(.122*fissure-.177*vermilion+.082*inner);
      `);
    }
  };
  surface.customProgramCacheKey=()=>skin?"pier9-epidermis-"+priorKey:"pier9-labial";
}
