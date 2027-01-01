import { squall } from "./storm";
import {
  BackSide, DirectionalLight, FogExp2, Mesh, PlaneGeometry, PointLight, Scene,
  ShaderMaterial, SphereGeometry, Vector3,
} from "three";

/** Late afternoon on the eastern breakwater. The crests, specular streak
 * and streaks of low cloud use the same sun as the copper rim on the boxers. */
export function tide(scene:Scene,wet:boolean) {
  const rain=wet?squall(scene):null;
  const sun=new Vector3(.154,.099,-1).normalize();
  const clock={value:0};
  const uniforms={clock,sun:{value:sun},storm:{value:wet?1:0}};
  const haze=new FogExp2(wet?0x785f74:0xb87e70,wet?.018:.011);
  scene.fog=haze;
  const sky=new Mesh(new SphereGeometry(170,44,18),new ShaderMaterial({
    uniforms,side:BackSide,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec3 viewRay;
      void main(){
        viewRay=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
    fragmentShader:`
      varying vec3 viewRay;
      uniform float clock;
      uniform float storm;
      uniform vec3 sun;
      float hash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
          mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x), f.y);
      }
      float cloud(vec2 p) {
        float d=0.;
        mat2 whirl=mat2(1.86,-.64,.64,1.86);
        float a=.56;
        for(int i=0;i<4;i++){d+=noise(p)*a; p=whirl*p; a*=.5;}
        return d;
      }
      void main() {
        vec3 ray=normalize(viewRay);
        float dy=max(0.,ray.y);
        float r=length(ray-sun);
        float nearSun=pow(max(0.,dot(ray,sun)),3.);
        vec3 horizon=mix(vec3(.79,.246,.155),vec3(1.12,.408,.156),nearSun);
        vec3 col=mix(horizon,vec3(.275,.19,.274),smoothstep(.037,.282,dy));
        col=mix(col,vec3(.056,.11,.234),smoothstep(.124,.66,dy));
        // Two cloud shelves at different altitudes. Sample towards the
        // sun along the lower deck to light the exposed edges of the billows.
        vec2 uv=ray.xz/(dy+.047)*vec2(1.08,2.19)+vec2(clock*.0074,.6);
        float form=cloud(uv)+cloud(uv*4.3)*.236+cloud(uv*18.7)*.103;
        float body=.16*storm+.033*sin(uv.x*4.1)+form;
        float cloudiness=smoothstep(.51,.75,body)*smoothstep(-.011,.08,dy);
        float shade=cloud(uv+sun.xz*.18)+.25*cloud(uv*4.3+sun.xz*.33);
        float rim=smoothstep(.011,.2,form-shade-.04);
        vec3 lit=mix(vec3(.466,.243,.213),vec3(1.02,.349,.136),nearSun);
        vec3 shadow=mix(vec3(.22,.124,.152),vec3(.068,.06,.119),storm);
        vec3 cloudCol=mix(lit,shadow,smoothstep(.46,.91,body+.32*shade-.048));
        cloudCol+=vec3(.954,.32,.149)*rim*(1.-.69*storm);
        float high=cloud(uv*.423+vec2(clock*.003,14.73));
        col=mix(col,mix(vec3(.132,.073,.159),vec3(.026,.037,.105),storm),
           smoothstep(.03,.28,dy)*smoothstep(.22,.718,high)*.496);
        col=mix(col,cloudCol,.941*cloudiness);
        col*=mix(vec3(.99,.866,.77),vec3(.746,.635,.796),storm);
        // The rain is light enough to catch a second band of sunset
        // under the cloud deck. High cover scatters cooler skylight.
        float bank=(1.-smoothstep(.02,.21,dy))*storm;
        col=mix(col,vec3(.225,.184,.232),.146*storm);
        col+=vec3(.137,.056,.031)*bank*max(0.,-ray.z);
        col+=vec3(1.56,.523,.131)*exp(-r*13.)*(1.-storm*.87);
        col+=vec3(1.76,.792,.157)*exp(-r*31.);
        col+=vec3(.94,.224,.013)*exp(-r*8.8)*(1.-storm);
        col=mix(col,vec3(6.,4.,1.7),1.-smoothstep(.019,.0235,r));
        col+=.008*(hash(gl_FragCoord.xy)-.5);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder=-100;
  sky.name="Stratocumulus over the strait";
  sky.frustumCulled=false;
  scene.add(sky);
  const ocean=new PlaneGeometry(240,240,124,92);
  ocean.rotateX(-Math.PI/2);
  const water=new Mesh(ocean,new ShaderMaterial({
    uniforms, toneMapped:false,
    vertexShader:`
      uniform float clock;
      varying vec3 at;
      void main(){
        at=position;
        at.y=-2.64+.098*sin(at.z*1.7+clock*1.15)+.09*sin(at.x*1.16+at.z-.7*clock);
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader:`
      uniform vec3 sun;
      uniform float clock;
      varying vec3 at;
      void main(){
        vec3 dir=normalize(cameraPosition-at);
        vec2 p=at.xz;
        float w=sin(p.y*7.91+p.x*1.1+clock*2.4+sin(p.x*2.87+p.y*1.87-clock));
        float w2=sin(18.3*p.y-p.x*.8-clock*3.8+1.76*sin(p.x*3.71+p.y+clock*.6));
        float chop=cos(4.13*p.x+p.y*7.3+clock)*.42;
        vec3 normal=normalize(vec3(.095*chop+.064*w,1.,.089*w+.059*w2));
        float refl=max(0.,dot(reflect(-sun,normal),dir));
        float glitter=3.1*pow(refl,275.)+.435*pow(refl,61.);
        glitter+=pow(max(0.,refl-.012*w2),168.)*.296;
        // Narrow reflections from the south pier sodium lights, broken up by
        // the second, shorter wave train, seen by the boxer between the ropes.
        float beams=abs(sin((p.y+.16*w2+.29*w)*6.5/max(2.,p.x)*12.));
        float port=max(0.,1.-beams*5.)*step(.3,w2+chop)*smoothstep(.25,.9,-dir.x);
        vec3 sea=mix(vec3(.016,.036,.051),vec3(.138,.146,.166),pow(1.-dir.y,4.));
        sea+=vec3(.18,.071,.026)*(.23+.53*w+.43*w2)*smoothstep(.28,.9,dir.z);
        sea+=vec3(1.28,.458,.114)*(glitter+.84*port);
        sea=mix(sea,vec3(.44,.241,.24),smoothstep(20.,94.,length(p))*.35);
        gl_FragColor=vec4(sea,1.);
        #include <colorspace_fragment>
      }`,
  }));
  water.name="Harbour chop and sun path";
  scene.add(water);
  const key=new DirectionalLight(wet?0xffe8cc:0xffd4a1,wet?2.46:2.75);
  key.position.set(-4.7,4.8,2.68);
  const fill=new DirectionalLight(0xc9d3ef,wet?1.27:1.57);
  fill.position.set(4.8,2.9,2.4);
  // The light skims leather and collarbones from the lantern rail.
  const rail=new DirectionalLight(wet?0xffdba8:0xffcb8e,wet?2.67:2.57);
  rail.position.set(2.2,2.56,-4.82);
  // Warm light reflected off the nearby sailcloth reaches the planes
  // hidden from a low sun. Restrict its range to the ring.
  const bounce=new PointLight(0xffd9ad,wet?.84:1.95,3.88,1.68);
  bounce.position.set(.04,1.99,1.08);
  scene.add(key,fill,rail,bounce);
  return (time:number)=>{clock.value=time;rain?.(time);};
}
