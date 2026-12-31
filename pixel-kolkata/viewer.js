import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

export function createViewer(parent) {
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,1,3000);
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  const gl=renderer.getContext();
  const mobile=matchMedia('(max-width:700px)').matches;
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const software=debug&&/swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const low=mobile||software;
  renderer.setPixelRatio(software?.68:Math.min(devicePixelRatio,mobile?1.25:1.55));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  parent.replaceChildren(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.minPolarAngle=.13;controls.maxPolarAngle=Math.PI*.474;
  controls.minZoom=.24;controls.maxZoom=12;
  controls.mouseButtons.RIGHT=T.MOUSE.PAN;
  const sky=new T.HemisphereLight(0xfffaff,0xdcbba2,1.65);
  const sun=new T.DirectionalLight(0xffeed2,2.3);
  sun.position.set(-510,680,56);
  sun.castShadow=true;
  const mapSize=software?1024:2048;
  sun.shadow.mapSize.set(mapSize,mapSize);sun.shadow.normalBias=.14;sun.shadow.bias=-.00042;
  Object.assign(sun.shadow.camera,{near:2,far:1750});
  scene.add(sun,sky);
  const composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new T.Vector2(400,300),.22,.38,1.04);
  composer.addPass(bloom);
  const grade=new ShaderPass({
    uniforms:{tDiffuse:{value:null},night:{value:0}},
    vertexShader:'varying vec2 uv0; void main(){ uv0=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D tDiffuse; uniform float night; varying vec2 uv0;
      void main(){
        vec3 c=texture2D(tDiffuse,uv0).rgb;
        float l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(l),c,1.08);
        // Warm limestone and a narrow blue-grey ink edge match the street atlas.
        vec3 edge=vec3(.018,.035,.055);
        float contour=smoothstep(.12,.42,fwidth(l));
        c=mix(c,edge,.35*contour);
        c=mix(c,floor(c*31.+.5)/31.,.36);
        c*=mix(vec3(1.04,1.015,.97),vec3(.92,.99,1.12),night);
        c+=vec3(.002,.006,.008)*(1.-smoothstep(0.,.4,l));
        c*=1.-.19*dot(uv0-.5,uv0-.5);
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
      }`
  });
  composer.addPass(grade);composer.addPass(new OutputPass());
  const clock={value:0},models=new Map();
  let current,sequence=0,night=document.documentElement.dataset.light==='night',dirty=true,last=0;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  function useWater(mat){
    mat.roughness=.24;
    mat.metalness=.065;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.riverTime=clock;
      shader.vertexShader='varying vec3 surfacePoint;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nsurfacePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 surfacePoint;uniform float riverTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=surfacePoint.xz;
        float a=sin(p.x*.55+p.y*1.76+riverTime*1.12+1.82*sin(p.x*.38+p.y*.27+riverTime*.45));
        float b=sin(p.x*.67-p.y*2.17-riverTime*.89+1.72*sin(.43*p.y+.11*p.x)+.54*cos(p.x*1.2));
        float crest=smoothstep(1.65,1.97,a+b)*smoothstep(-.5,.94,sin(.23*p.x+cos(.6*p.y)+.4*riverTime));
        diffuseColor.rgb=vec3(.025,.437,.51)*(.94+.08*a+.06*b)+vec3(.56,.86,.78)*crest*.74;
      `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        normal=normalize(normal+vec3(.038*a,.028*b,.01));`);
    };
    mat.customProgramCacheKey=()=> 'kolkata-water-2';
  }
  function gardenLights(model,points){
    if(!points.length)return;
    const bronze=new T.MeshStandardMaterial({color:0x28413e,roughness:.49,metalness:.58});
    const luminous=new T.MeshStandardMaterial({name:'lamp',color:0xffde98,emissive:0xffbd5a});
    for(const [shape,mat,y] of [
      [new T.CylinderGeometry(.08,.15,3.6,7),bronze,1.87],
      [new T.CylinderGeometry(.35,.22,.58,8),luminous,3.94],
      [new T.ConeGeometry(.44,.37,8),bronze,4.4]]){
      const mesh=new T.InstancedMesh(shape,mat,points.length);
      points.forEach(([x,z],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z)));
      mesh.castShadow=mesh.receiveShadow=true;model.add(mesh);
    }
    model.userData.lampCount=points.length;
  }
  function lighting(){
    scene.background=new T.Color(night?0x192a4a:0xaed9df);
    sky.color.set(night?0x809ade:0xfffaff);sky.groundColor.set(night?0x7b647e:0xffd09b);
    sky.intensity=night?.59:1.48;
    sun.color.set(night?0xbcd9ff:0xffe3b6);sun.intensity=night?.73:2.7;
    bloom.strength=night?.59:.125;bloom.threshold=night?.74:1.23;
    grade.uniforms.night.value=night?1:0;
    renderer.toneMappingExposure=night?1.03:1.14;
    scene.traverse(mesh=>{
      const m=mesh.material;
      if(m?.name==='glass'){m.emissive.set(0xffaf50);m.emissiveIntensity=night?1.45:.012}
      if(m?.name==='lamp')m.emissiveIntensity=night?6:.14;
      if(m?.name==='gilt'){m.metalness=.5;m.roughness=.32;m.emissive.set(0xd08228);m.emissiveIntensity=night?.75:.22}
    });
    const btn=document.querySelector('#modelLight');
    btn.setAttribute('aria-pressed',String(night));btn.title=night?'Daylight':'Evening lights';
    parent.dataset.light=night?'night':'day';
    dirty=true;
  }
  function frame(ms){
    if(!parent.isConnected||!parent.contains(renderer.domElement))return;
    requestAnimationFrame(frame);
    if(!current||document.hidden||!parent.clientWidth)return;
    if(!dirty&&(reduced.matches||ms-last<(software?500:low?75:42)))return;
    last=ms;dirty=false;clock.value=reduced.matches?0:ms*.001;
    composer.render();
  }
  requestAnimationFrame(frame);
  controls.addEventListener('change',()=>dirty=true);
  function resize(){
    if(!parent.clientWidth||!parent.clientHeight)return;
    const ratio=parent.clientWidth/parent.clientHeight;
    const span=current==='victoria'?Math.max(143,188/ratio):Math.max(483,810/ratio);
    Object.assign(camera,{left:-span*ratio/2,right:span*ratio/2,top:span/2,bottom:-span/2});
    camera.updateProjectionMatrix();
    renderer.setSize(parent.clientWidth,parent.clientHeight);
    composer.setSize(parent.clientWidth,parent.clientHeight);
    dirty=true;
  }
  function reset(){
    const h=current==='victoria'?20:5;
    camera.position.set(410,h+410*Math.sqrt(2/3),410);
    controls.target.set(0,h,0);camera.zoom=1;controls.update();resize();
  }
  function focusWriters(model){
    const building=model.children.find(o=>o.name.includes('r5408972'));
    if(!building)return;
    const bounds=new T.Box3().setFromObject(building);
    if(bounds.isEmpty())return;
    bounds.getCenter(controls.target);
    camera.position.copy(controls.target).add(new T.Vector3(108,192,430));
    camera.zoom=Math.min((camera.right-camera.left)/278,(camera.top-camera.bottom)/154);
    camera.updateProjectionMatrix();controls.update();dirty=true;
  }
  async function show(name,report=()=>{},writers=false){
    const request=++sequence;
    if(!models.has(name)){
      const [response,lights]=await Promise.all([fetch('./models/'+name+'.dat'),fetch('./models/'+name+'-lights.json').then(r=>r.ok?r.json():[])]);
      if(!response.ok)throw new Error('Model unavailable');
      const length=Number(response.headers.get('content-length'));
      let read=0;
      const meter=new TransformStream({transform(chunk,controller){
        read+=chunk.byteLength;
        report(14+Math.min(70,length?70*read/length:70*read/(read+300000)));
        controller.enqueue(chunk);
      }});
      const bytes=await new Response(response.body.pipeThrough(meter).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      report(90);
      const {scene:model}=await new GLTFLoader().parseAsync(bytes,'');
      model.traverse(mesh=>{
        if(!mesh.isMesh)return;
        mesh.castShadow=mesh.receiveShadow=true;
        if(mesh.material.name==='teal')useWater(mesh.material);
      });
      gardenLights(model,lights);models.set(name,model);
    }
    if(request!==sequence)return;
    if(current)scene.remove(models.get(current));
    current=name;scene.add(models.get(name));
    const size=name==='victoria'?245:405;
    Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size});
    sun.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate=true;
    lighting();reset();
    if(writers&&name==='bbd-bagh')focusWriters(models.get(name));
    report(100);
  }
  new ResizeObserver(resize).observe(parent);
  return {show,reset,zoom(f){camera.zoom=T.MathUtils.clamp(camera.zoom*f,.24,12);camera.updateProjectionMatrix();dirty=true},toggleLight(){night=!night;lighting()}};
}
