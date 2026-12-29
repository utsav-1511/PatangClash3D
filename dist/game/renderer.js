import {prints} from './patterns.js';
import {software} from './software.js';
import {skyDome,sunset} from './sky.js';
import {outskirts} from './landmarks.js';

export function makeRenderer(T,canvas,world,patang,camera,flyers){
  const scene=new T.Scene();
  const sun=new T.DirectionalLight(0xffd094,3.55);
  sun.position.set(44,46,-39);sun.target.position.set(0,8,-15);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-56,right:56,top:50,bottom:-50,near:1,far:166});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00035;sun.shadow.normalBias=.027;
  const hemi=new T.HemisphereLight(0xfff2ff,0xc7affb,1.82);
  scene.fog=new T.FogExp2(0xffb27a,.00665);
  scene.add(world,patang,flyers,sun,sun.target,hemi);
  let renderer,backup,sky;
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true});
  if(context){
    renderer=new T.WebGLRenderer({canvas,context,antialias:true});
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.04;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    canvas.addEventListener('webglcontextrestored',()=>renderer.shadowMap.needsUpdate=true);
    const print=prints(T);
    patang.children.forEach((sail,i)=>sail.add(print(sail.userData.print??i)));
    scene.add(outskirts(T));
    sky=skyDome(T,scene,camera);
  }else backup=software(T,canvas,world,patang,sun,hemi,scene.fog,flyers);

  let quality=1,frames=0,elapsed=0,skyHeight=0,sunsetLevel=-1;
  function resize(){
    const aspect=innerWidth/innerHeight;
    camera.aspect=aspect;
    if(camera.near===.1)camera.fov=aspect<.8?62:54;
    camera.updateProjectionMatrix();
    const budget=renderer?2100000:820000;
    const scale=Math.min(renderer?Math.min(1.65,devicePixelRatio):1,Math.sqrt(budget/(innerWidth*innerHeight)))*quality;
    const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale));
    if(renderer)renderer.setSize(w,h,false);
    else{
      skyHeight=.5-Math.tan(.082)/(2*Math.tan(camera.fov*Math.PI/360));
      sunsetLevel=-1;
      backup.resize(sunset(w,h,skyHeight));
    }
  }
  // Leave the UI and 60 Hz simulation untouched. Adjust only the scene's
  // pixel count after sustained frame pressure, with headroom for recovery.
  function adapt(dt){
    if(dt<=0||dt>1)return;
    elapsed+=dt;frames++;
    if(elapsed<2)return;
    const fps=frames/elapsed;
    const next=fps<53?Math.max(.65,quality-.12):fps>58?Math.min(1,quality+.04):quality;
    if(next!==quality){quality=next;resize()}
    frames=elapsed=0;
  }
  resize();
  const fog=new T.Color(0xffb27a),red=new T.Color(0xff5c32);
  const warm=new T.Color(0xffd094),fire=new T.Color(0xff8043);
  const ambient=new T.Color(0xfff2ff),purple=new T.Color(0xe8a1fa);
  function draw(time,dusk,dt){
    adapt(dt);
    if(!renderer){
      // Only repaint the fallback backdrop during the brief palette change.
      const level=Math.round(dusk*8);
      if(level!==sunsetLevel){
        if(sunsetLevel!==-1||level)backup.setSky(sunset(canvas.width,canvas.height,skyHeight,level/8));
        sunsetLevel=level;
      }
      backup.draw(camera);return;
    }
    world.userData.flutter.value=time;
    scene.fog.color.copy(fog).lerp(red,dusk);
    sun.color.copy(warm).lerp(fire,dusk);
    hemi.color.copy(ambient).lerp(purple,dusk);
    sky(time,dusk);
    renderer.render(scene,camera);
  }
  return {draw,resize};
}
