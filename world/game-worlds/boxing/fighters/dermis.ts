import { Vector3, type Mesh, type MeshStandardMaterial } from "three";

// Peak of the low light reflected across the water. Held in world space so a
// replay can orbit the pair without dragging the highlights along with it.
const harbourSun=new Vector3(.154,.099,-1).normalize();
const bodyHair=new WeakMap<Mesh,Vector3>();
const bare=new Vector3(0,1,0);
export function fineHair(mesh:Mesh,low:number,high:number,amount:number){
  bodyHair.set(mesh,new Vector3(low,high,amount));
}

// A local wetness value controlled by the same pose thresholds as the breath.
// The shader sees an uninterrupted surface even where an arm crosses the ribs.
const perspiring=new WeakMap<Mesh,{value:number}>();
export function perspiration(mesh:Mesh){
  const amount={value:0};
  perspiring.set(mesh,amount);
  return {
    get visible(){return !!amount.value;},
    set visible(show:boolean){amount.value=show?1:0;},
  };
}
export function pores(mesh:Mesh,material:MeshStandardMaterial,wet:boolean,macro:boolean){
  const sweat=perspiring.get(mesh)??{value:0};
  material.normalScale.setScalar(wet?.608:.475);
  material.onBeforeCompile=shader=>{
    shader.uniforms.pierPerspiration=sweat;
    shader.uniforms.pierRain={value:wet?1:0};
    shader.uniforms.pierHarbourSun={value:harbourSun};
    shader.uniforms.pierFineHair={value:bodyHair.get(mesh)??bare};
    shader.vertexShader=`
      uniform vec3 pierFineHair;
      varying float vPierHair;
    `+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float lower=position.y-pierFineHair.x;
      float upper=pierFineHair.y-position.y;
      vPierHair=pierFineHair.z*smoothstep(0.,.042,min(lower,upper));
    `);
    shader.fragmentShader=`
      uniform float pierPerspiration;
      uniform float pierRain;
      uniform vec3 pierHarbourSun;
      varying float vPierHair;
    `+shader.fragmentShader.replace("#include <map_fragment>",`
      // The swatch is exposed in differently sized islands. The first sample
      // supplies the pore relief colour, the second the capillary-scale wash.
      vec3 poreSample=texture2D(map,vMapUv*.64).rgb;
      float poreValue=dot(poreSample,vec3(.33,.52,.15));
      float macroValue=texture2D(map,vMapUv*.219+vec2(.456,.318)).g;
      vec4 follicle=texture2D(roughnessMap,vRoughnessMapUv).rgba;
      float pierFilm=max(.32+.53*pierPerspiration,pierRain);
      float bead=follicle.r*pierFilm;
      float strand=(1.-follicle.a)*vPierHair;
      float skinCloud=follicle.b-.5;
      float pierTone=${macro ? "clamp(.815+2.56*(poreValue-.209)+.91*(macroValue-.153),.57,1.34)" : "clamp(poreValue,.71,1.)"};
      vec3 pierVeil=vec3(pierTone)*(1.-.116*bead)+skinCloud*vec3(.205,.249,.252);
    `).replace("#include <roughnessmap_fragment>",`
      // Applied after pigment registration so brows and scars keep their grain.
      diffuseColor.rgb*=pierVeil*(1.-.76*strand);
      float roughnessFactor=clamp(roughness*follicle.g*(1.074-.13*pierFilm)-.086*bead+.16*strand,.184,.625);
    `).replace("#include <opaque_fragment>",`
      // Water on the skin scatters the grazing sun over a much wider area
      // than a pore. Use the deformed normal with very little micro relief
      // here. Keep the individual beads in the ordinary specular lobe.
      vec3 skinPlane=normalize(mix(nonPerturbedNormal,normal,.128));
      vec3 eyeRay=normalize((vec4(geometryViewDir,0.)*viewMatrix).xyz);
      vec3 worldSkin=normalize((vec4(skinPlane,0.)*viewMatrix).xyz);
      float viewCos=clamp(dot(worldSkin,eyeRay),0.,1.);
      float skinFresnel=pow(1.-viewCos,3.42);
      float sunCos=dot(worldSkin,pierHarbourSun);
      float behind=smoothstep(.46,.97,-dot(eyeRay,pierHarbourSun));
      // The sea reflects a wide strip of sky beneath the small solar disk.
      // Resolve it along the viewing tangent, to keep the effect on the
      // illuminated flank when the camera follows a turning boxer.
      float wrap=smoothstep(-.815,.21,sunCos+.76*viewCos);
      float skyAccess=smoothstep(-.47,.21,worldSkin.y);
      float waterAccess=smoothstep(-.74,.81,.59*worldSkin.y-worldSkin.x);
      float falloff=behind*(.91-.862*pierRain)*wrap*(.14+.86*skyAccess)*(.41+.59*waterAccess);
      float transmission=falloff*skinFresnel;
      if(transmission>.001){
        float shade=1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          // Keep the key's filtered occlusion across the glove and torso.
          if(receiveShadow){
            DirectionalLightShadow key=directionalLightShadows[0];
            shade=getShadow(directionalShadowMap[0],key.shadowMapSize,key.shadowIntensity,
              key.shadowBias,key.shadowRadius,vDirectionalShadowCoord[0]);
          }
        #endif
        float opticalDepth=max(0.,-.58*sunCos+.17*viewCos);
        vec3 scatter=exp2(-opticalDepth*vec3(1.52,3.14,5.48));
        float pigment=smoothstep(.028,.32,diffuseColor.r);
        vec3 glow=vec3(7.35,2.615,.581)*scatter*(.64+.36*follicle.g);
        outgoingLight+=glow*transmission*mix(shade,sqrt(shade),waterAccess)*pigment;
      }
      outgoingLight+=bead*min(totalSpecular,vec3(1.12))*(1.14+.38*skinFresnel);
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>macro?"pier9-pore-map":"pier9-pore";
}
