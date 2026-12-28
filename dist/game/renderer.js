import {software} from './software.js';
import {sunset} from './sky.js';
export function makeRenderer(T,canvas,world,patang,camera){
  const scene=new T.Scene();
  const sun=new T.DirectionalLight(0xffd094,3.55);
  sun.position.set(44,46,-39);sun.target.position.set(0,8,-15);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-46,right:46,top:41,bottom:-41,near:1,far:142});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00035;sun.shadow.normalBias=.027;
  const hemi=new T.HemisphereLight(0xfff2ff,0xc7affb,1.82);
  scene.fog=new T.FogExp2(0xffb27a,.0142);
  scene.add(world,patang,sun,sun.target,hemi);
  let renderer,backup;
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true});
  if(context){
    renderer=new T.WebGLRenderer({canvas,context,antialias:true});
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    // The city and sun are static. Keep one high resolution soft shadow map.
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    canvas.addEventListener('webglcontextrestored',()=>renderer.shadowMap.needsUpdate=true);
  }else backup=software(T,canvas,world,patang,sun,hemi,scene.fog);
  function resize(){
    const aspect=innerWidth/innerHeight;
    camera.aspect=aspect;
    camera.fov=aspect<.8?62:54;
    camera.updateProjectionMatrix();
    const scale=Math.min(renderer?Math.min(2,devicePixelRatio):1.35,Math.sqrt((renderer?3200000:1900000)/(innerWidth*innerHeight)));
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
    const sky=sunset(w,h,.5-Math.tan(.082)/(2*Math.tan(camera.fov*Math.PI/360)));
    if(renderer){
      renderer.setSize(w,h,false);
      scene.background?.dispose();
      scene.background=new T.CanvasTexture(sky);
      scene.background.colorSpace=T.SRGBColorSpace;
    }else backup.resize(sky);
  }
  window.addEventListener('resize',resize);resize();
  return ()=>renderer?renderer.render(scene,camera):backup.draw(camera);
}
