import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {T,mm,plan,architecture,finish,layers} from './studio.js';
import {interior} from './interior.js';
import {views,rooms,walkable,dimension,snapPoints} from './coordinates.js';
import photos from 'local:photos';

const $=id=>document.getElementById(id);
const stage=$('stage'), surface=$('scene'), drawing=$('drawing');
const overlay=$('overlay').getContext('2d'), ctx=drawing.getContext('2d');
const scene=new T.Scene(), ortho=new T.OrthographicCamera(-10,10,10,-10,.05,130);
const eye=new T.PerspectiveCamera(73,1,.035,110);
eye.rotation.order='YXZ';
const center=mm(5810,150,7020);
const ray=new T.Raycaster(),pointer=new T.Vector2();
let renderer,orbit,environment,sun,ambient;
let width=0,height=0,dpr=1,mode='orbit',viewIndex=0,photoIndex=0;
let measure=false,vertical=false,points=[],drag=null,dirty=true;
let scale=1,offsetX=0,offsetY=0,focus=null,snapped=false;
const keys=new Set(), gestures=new Map();
let pinch=0;
const activeCamera=()=>mode==='walk'?eye:ortho;
const invalidate=()=>{dirty=true};
const isSmall=()=>width<620;
const checked=id=>$(id).checked;
const fmt=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:1});
const svg=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;

function initScene(){
  const gl=surface.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true});
  if(!gl)return;
  renderer=new T.WebGLRenderer({canvas:surface,context:gl,antialias:true,alpha:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  const generator=new T.PMREMGenerator(renderer);
  const studio=new RoomEnvironment();
  environment=generator.fromScene(studio,.04);
  scene.environment=environment.texture;
  scene.environmentIntensity=.36;
  studio.dispose(); generator.dispose();
  ambient=new T.HemisphereLight(0xfff8ee,0xd3bcab,1.28);
  scene.add(ambient);
  sun=new T.DirectionalLight(0xffedcf,2.05);
  sun.position.set(-4,16,12);
  sun.target.position.copy(center);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.5,far:42});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.017;sun.shadow.bias=-.00023;
  scene.add(sun,sun.target);
  architecture();interior();finish(scene);
  for(const [x,z,power=3.4] of [[3.1,7.2],[9.45,7.9],[3.1,1.1],[1.65,13.1],[9.7,2.6],[6.3,5.25],
    [6.4,6.55,2.1],[4.2,4.69,1.7],[8.95,5.9,1.7],[4.9,11.25,1.4],[6.25,1.2,1.4]]){
    const light=new T.PointLight(0xffd29d,power,4.6,1.8);
    light.position.set(x,2.13,z);scene.add(light);
  }
  orbit=new OrbitControls(ortho,surface);
  orbit.maxPolarAngle=1.415;
  orbit.minPolarAngle=0;
  orbit.minZoom=.45;
  orbit.maxZoom=13;
  orbit.zoomToCursor=true;
  orbit.screenSpacePanning=true;
  orbit.enableDamping=false;
  orbit.addEventListener('change',invalidate);
  surface.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    fallback('三维渲染已中断，已切换到 CAD 平面。刷新页面可重试。');
  });
}
function fallback(message){
  if(orbit)orbit.enabled=false;
  renderer=null;
  $('warning').textContent=message;
  $('warning').hidden=false;
  $('orbit').disabled=$('walk').disabled=true;
  setMode('plan');
}
function updateLayers(){
  const top=mode==='plan', inside=mode==='walk';
  const low=!inside && checked('cut') && !checked('roof');
  if(renderer){
    orbit.enabled=mode==='orbit'&&!measure;
    Object.assign(layers.walls,{visible:!low});
    layers.section.visible=low;
    layers.ceiling.visible=layers.beams.visible=inside||checked('roof');
    layers.lights.visible=inside||!low;
    layers.upper.visible=checked('fixed')&&!low;
    layers.sky.visible=inside;
    layers.fixed.visible=checked('fixed');
    layers.furniture.visible=checked('furniture');
    ambient.intensity=inside?.58:1.28;
    ambient.color.setHex(inside?0xdce6ff:0xfff8ee);
    sun.intensity=inside?1.08:2.05;
    sun.color.setHex(inside?0xe3edff:0xffedcf);
    scene.environmentIntensity=inside?.26:.38;
    renderer.toneMappingExposure=inside?1.02:1.04;
    renderer.shadowMap.needsUpdate=true;
  }
  for(const id of ['cut','roof','trace'])$(id).disabled=mode!=='orbit';
  for(const id of ['cut','roof','trace','fixed','labels'])$(id).closest('label').hidden=$(id).disabled;
  $('furnitureText').textContent=top?'家具与设施线稿':'活动家具';
  $('fixed').disabled=top;
  $('labels').disabled=inside;
  $('pins').hidden=inside||!checked('labels')||measure;
  $('stepper').hidden=!inside||measure;
  $('instructions').hidden=measure;
  $('meter').hidden=!measure;
  $('reference').hidden=!inside||measure;
  $('distanceType').disabled=top;
  $('distanceType').textContent=vertical?'三维距离':'平面距离';
  $('measure').setAttribute('aria-pressed',measure);
  stage.classList.toggle('measuring',measure);
  stage.classList.toggle('walk',inside);
  invalidate();
}

function fitPlan(){
  scale=Math.min((width-42)/13700,(height-(isSmall()?175:124))/16100);
  scale=Math.max(scale,.006);offsetX=width/2-5810*scale;offsetY=height/2-7035*scale+(isSmall()?22:0);
}
function fitOrbit(){
  const portrait=width/height<.94;
  orbit.target.copy(center);
  const top=checked('trace');
  ortho.position.copy(center).add(top?new T.Vector3(0,32,.0001):
    portrait?new T.Vector3(-4,32,14):new T.Vector3(-22,32,7));
  ortho.zoom=1;orbit.update();ortho.updateMatrixWorld();
  const fits=[];
  for(const [x,z] of plan.perimeter)for(const y of [-155,checked('roof')?2920:2250]){
    fits.push(mm(x,y,z).applyMatrix4(ortho.matrixWorldInverse));
  }
  const bounds=new T.Box3().setFromPoints(fits);
  const size=bounds.getSize(new T.Vector3());
  const c=bounds.getCenter(new T.Vector3());
  const margin=isSmall()?36:95;
  const visibleHeight=height-(isSmall()?168:110);
  const units=Math.max(size.x/Math.max(160,width-margin),size.y/Math.max(150,visibleHeight));
  ortho.zoom=1/units;
  const shift=new T.Vector3(c.x,c.y+(isSmall()?21:0)*units,0).applyQuaternion(ortho.quaternion);
  orbit.target.add(shift);
  ortho.position.add(shift);
  orbit.minZoom=ortho.zoom*.45;
  orbit.maxZoom=ortho.zoom*11;
  ortho.updateProjectionMatrix();
  orbit.update();
}
function setEye(index){
  const [,position,target,fov]=views[index];
  eye.position.copy(mm(...position));
  eye.fov=width/height<.85?89:fov;
  eye.updateProjectionMatrix();
  eye.lookAt(mm(...target));eye.updateMatrixWorld();
}
function reset(){
  focus=null;points=[];snapped=false;
  if(mode==='orbit')fitOrbit();
  else if(mode==='plan')fitPlan();
  else setEye(viewIndex);
  $('current').textContent=mode==='walk'?views[viewIndex][0]:mode==='plan'?'装修平面':
    checked('trace')?'CAD 叠合':'全屋鸟瞰';
  invalidate();
}
function setMode(next,index=viewIndex){
  if(!renderer && next!=='plan'){showPhoto(index);return}
  mode=next;viewIndex=index;drag=null;gestures.clear();keys.clear();
  measure=false;vertical=false;
  for(const id of ['orbit','plan','walk'])$(id).setAttribute('aria-pressed',id===next);
  $('panel').hidden=true;$('layers').setAttribute('aria-expanded',false);
  surface.hidden=mode==='plan';drawing.hidden=!surface.hidden;
  for(const [i,el] of Array.from($('views').children).entries())el.classList.toggle('active',next==='walk'&&i===index);
  reset();updateLayers();
  hints();
}
function hints(){
  const mobile=matchMedia('(pointer:coarse)').matches||isSmall();
  $('instructions').textContent=mode==='walk'?
    (mobile?'拖动环视 · 箭头移动':'拖动环视 · WASD 移动 · Esc 返回'):
    mode==='plan'?(mobile?'双指缩放 · 拖动平移':'拖动平移 · 滚轮缩放 · 点击空间聚焦'):
    (mobile?'单指旋转 · 双指缩放与平移':'左键旋转 · 右键平移 · 滚轮缩放');
}
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  const previous=width;
  width=w;height=h;dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3100000/(w*h)));
  for(const c of [drawing,$('overlay')]){
    c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
    c.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
  }
  if(renderer){
    renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
    Object.assign(ortho,{top:h/2,bottom:-h/2,left:-w/2,right:w/2});
    ortho.updateProjectionMatrix();
    eye.aspect=w/h;eye.updateProjectionMatrix();
  }
  if(previous && mode!=='walk')reset();
  else if(previous)eye.updateProjectionMatrix();
  hints();invalidate();
}

function project(p){
  if(mode==='plan')return [offsetX+p.x*1000*scale,offsetY+p.z*1000*scale];
  const q=p.clone().project(activeCamera());
  if(q.z>1||q.z< -1)return null;
  return [(q.x+1)*width/2,(1-q.y)*height/2];
}
function pinRoom(room){
  const [name,x,z]=room;
  if(focus===room)return reset();
  if(mode==='orbit'){
    fitOrbit();
    const delta=mm(x,550,z).sub(orbit.target);
    ortho.position.add(delta);orbit.target.add(delta);
    ortho.zoom*=2.25;ortho.updateProjectionMatrix();orbit.update();
  }else{
    fitPlan();scale*=2.35;offsetX=width/2-x*scale;offsetY=height/2-z*scale;
  }
  focus=room;$('current').textContent=name;invalidate();
}
const pins=rooms.map(room=>{
  const el=document.createElement('button');
  el.textContent=room[0];el.className='pin';el.title='聚焦'+room[0];
  el.onclick=()=>pinRoom(room);
  $('pins').append(el);
  return el;
});
function placePins(){
  if($('pins').hidden)return;
  const occupied=[];
  rooms.forEach((room,i)=>{
    const pos=project(mm(room[1],mode==='plan'?0:800,room[2]));
    const el=pins[i];
    el.hidden=!pos || pos[0]<29 || pos[0]>width-29 || pos[1]<(isSmall()?75:29) ||
      pos[1]>height-48 || occupied.some(([x,y])=>Math.abs(pos[0]-x)<61&&Math.abs(pos[1]-y)<29);
    if(el.hidden)return;
    occupied.push(pos);el.style.left=pos[0]+'px';el.style.top=pos[1]+'px';
  });
}
function planView(){
  ctx.clearRect(0,0,width,height);
  ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(scale,scale);
  function fill(rings,color){
    ctx.beginPath();
    for(const ring of rings){ctx.moveTo(...ring[0]);ring.forEach(([x,z])=>ctx.lineTo(x,z));ctx.closePath()}
    ctx.fillStyle=color;ctx.fill('evenodd');
  }
  fill([plan.perimeter],'#fffcf5');
  for(const ring of plan.walls)fill(ring,'#435650');
  for(let i=0;i<4;i++){
    if(i===3&&!checked('furniture'))continue;
    ctx.strokeStyle=['#30463e','#57859b','#bd7250','#876f56'][i];
    ctx.lineWidth=(i===3?.75:1.2)/scale;
    ctx.beginPath();
    for(const [kind,pts] of plan.lines)if(kind===i){
      ctx.moveTo(pts[0],pts[1]);for(let n=2;n<pts.length;n+=2)ctx.lineTo(pts[n],pts[n+1]);
    }
    ctx.stroke();
  }
  ctx.restore();
  function dimensionLine(x,z,dx,dz,label){
    ctx.save();ctx.translate(offsetX+x*scale,offsetY+z*scale);
    if(dz)ctx.rotate(Math.PI/2);
    const len=(dx||dz)*scale;
    ctx.strokeStyle='#63766e';ctx.lineWidth=1;ctx.beginPath();
    ctx.moveTo(0,-4);ctx.lineTo(0,4);ctx.moveTo(0,0);ctx.lineTo(len,0);ctx.moveTo(len,-4);ctx.lineTo(len,4);ctx.stroke();
    ctx.font='12px Arial';ctx.fillStyle='#f2f1eb';ctx.fillRect(len/2-39,-9,78,18);
    ctx.textAlign='center';ctx.fillStyle='#30473f';ctx.fillText(label,len/2,4);
    ctx.restore();
  }
  for(const [x,z,dx,dz] of [[0,-730,11650,0],[-880,0,0,14070],[0,14800,11620,0]])
    dimensionLine(x,z,dx,dz,fmt(dx||dz)+' mm');
}
function trace(){
  const coords=new T.Vector3();
  overlay.beginPath();overlay.strokeStyle='#147b70ac';overlay.lineWidth=1.15;
  for(const [kind,pts] of plan.lines){
    if(kind>2)continue;
    for(let i=0;i<pts.length;i+=2){
      const p=project(coords.set(pts[i]/1000,.005,pts[i+1]/1000));
      if(p)i?overlay.lineTo(...p):overlay.moveTo(...p);
    }
  }
  overlay.stroke();
}
function pick(x,y){
  let pt;
  if(mode==='plan')pt=mm((x-offsetX)/scale,0,(y-offsetY)/scale);
  else{
    pointer.set(x/width*2-1,1-y/height*2);
    ray.setFromCamera(pointer,activeCamera());
    const groups=Object.values(layers).filter(l=>l.visible&&l.name!=='sky');
    const hit=ray.intersectObjects(groups,true).find(h=>!h.object.material.transparent);
    if(!hit)return;
    pt=hit.point.clone();
  }
  let best=isSmall()?15:10;
  let result=pt;
  for(const [a,b] of snapPoints){
    const candidate=mm(a,pt.y*1000,b), screen=project(candidate);
    if(!screen)continue;
    const d=Math.hypot(x-screen[0],y-screen[1]);
    if(d<best && candidate.distanceTo(pt)<.45){best=d;result=candidate}
  }
  snapped=result!==pt;
  if(points.length===2)points=[];
  points.push(result);invalidate();
}
function displayMeasure(){
  const coords=points.map(project);
  const value=points.length===2?fmt(dimension(...points,vertical))+' mm':points.length?(snapped?'已吸附 · 选终点':'选择终点'):'选择起点';
  $('value').textContent=value;
  if(!coords.length||coords.some(p=>!p))return;
  overlay.strokeStyle='#cc6032';overlay.fillStyle='white';overlay.lineWidth=2.5;
  if(coords.length===2){
    overlay.beginPath();overlay.moveTo(...coords[0]);overlay.lineTo(...coords[1]);overlay.stroke();
  }
  coords.forEach(p=>{overlay.beginPath();overlay.arc(...p,5,0,Math.PI*2);overlay.fill();overlay.stroke()});
}
function render(){
  if(mode==='plan')planView();
  else renderer.render(scene,activeCamera());
  overlay.clearRect(0,0,width,height);
  if(mode==='orbit'&&checked('trace'))trace();
  if(measure)displayMeasure();
  placePins();
}
function move(forward,right=0){
  if(mode!=='walk'||measure)return;
  const p=eye.position;
  const a=eye.rotation.y;
  const dx=-forward*Math.sin(a)+right*Math.cos(a);
  const dz=-forward*Math.cos(a)-right*Math.sin(a);
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045));
  for(let i=0;i<n;i++){
    if(walkable((p.x+dx/n)*1000,p.z*1000))p.x+=dx/n;
    if(walkable(p.x*1000,(p.z+dz/n)*1000))p.z+=dz/n;
  }
  invalidate();
}
let lastTime=0;
function animate(t){
  requestAnimationFrame(animate);
  const speed=Math.min((t-lastTime)*.0021,.08);lastTime=t;
  if(keys.size && mode==='walk'){
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
    move(speed*axis('KeyW','KeyS'),speed*axis('KeyD','KeyA'));
  }
  if(dirty){dirty=false;render()}
}
function zoom(f,x=width/2,y=height/2){
  if(mode==='plan'){
    const s=T.MathUtils.clamp(scale*f,.006,.85);
    offsetX=x-(x-offsetX)*s/scale;offsetY=y-(y-offsetY)*s/scale;scale=s;
  }else if(mode==='walk'){
    eye.fov=T.MathUtils.clamp(eye.fov/f,35,100);eye.updateProjectionMatrix();
  }else{
    ortho.zoom=T.MathUtils.clamp(ortho.zoom*f,orbit.minZoom,orbit.maxZoom);ortho.updateProjectionMatrix();
  }
  invalidate();
}
function point(e){
  const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];
}
for(const c of [surface,drawing]){
  c.addEventListener('pointerdown',e=>{
    if(mode==='orbit'&&!measure)return;
    c.setPointerCapture(e.pointerId);
    const [x,y]=point(e);drag={x,y,x0:x,y0:y};
    gestures.set(e.pointerId,[x,y]);
    if(gestures.size>1)drag=null;
  });
  c.addEventListener('pointermove',e=>{
    if(!gestures.has(e.pointerId))return;
    const [x,y]=point(e);gestures.set(e.pointerId,[x,y]);
    if(gestures.size===2){
      const [a,b]=gestures.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(pinch>0)zoom(d/pinch,(a[0]+b[0])/2,(a[1]+b[1])/2);
      pinch=d;return;
    }
    if(!drag)return;
    const dx=x-drag.x,dy=y-drag.y;
    if(mode==='plan'&&!measure){offsetX+=dx;offsetY+=dy}
    if(mode==='walk'&&!measure){
      eye.rotation.y-=dx*.004;
      eye.rotation.x=T.MathUtils.clamp(eye.rotation.x-dy*.004,-1.48,1.48);
    }
    drag.x=x;drag.y=y;invalidate();
  });
  c.addEventListener('pointerup',e=>{
    const [x,y]=point(e);
    if(drag&&measure&&Math.hypot(x-drag.x0,y-drag.y0)<7)pick(x,y);
    drag=null;pinch=0;gestures.delete(e.pointerId);
  });
  c.addEventListener('pointercancel',()=>{gestures.clear();pinch=0;drag=null});
  c.addEventListener('wheel',e=>{
    if(mode==='orbit'&&!measure)return;
    e.preventDefault();zoom(Math.exp(-e.deltaY*.0013),...point(e));
  },{passive:false});
}

function showPhoto(index){
  photoIndex=(index+photos.length)%photos.length;
  const dialog=$('photo');
  dialog.querySelector('img').src=photos[photoIndex];
  dialog.querySelector('span').textContent=`设计效果图 ${photoIndex+1} / 7 · ${views[photoIndex][0]}`;
  if(!dialog.open)dialog.showModal();
}
views.forEach(([name],i)=>{
  const row=document.createElement('div');
  row.className='room';
  row.innerHTML=`<button class="thumbnail" aria-label="查看${name}效果图" title="查看设计效果图"><img alt="">${svg('picture')}</button>
    <button class="view"><span><small>0${i+1}</small><b>${name}</b></span>${svg('arrow')}</button>`;
  row.querySelector('img').src=photos[i];
  row.querySelector('.thumbnail').onclick=()=>showPhoto(i);
  row.querySelector('.view').onclick=()=>setMode('walk',i);
  $('views').append(row);
});
$('prev').onclick=()=>showPhoto(photoIndex-1);
$('next').onclick=()=>showPhoto(photoIndex+1);
$('reference').onclick=()=>showPhoto(viewIndex);
$('source').onclick=()=>$('details').showModal();
document.querySelectorAll('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close();
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
});
for(const id of ['orbit','plan','walk'])$(id).onclick=()=>setMode(id);
$('home').onclick=reset;
$('in').onclick=()=>zoom(1.22);
$('out').onclick=()=>zoom(1/1.22);
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{document.body.classList.toggle('wide')}
};
$('layers').onclick=()=>{
  $('panel').hidden=!$('panel').hidden;
  $('layers').setAttribute('aria-expanded',!$('panel').hidden);
};
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#layers,#panel')){
    $('panel').hidden=true;$('layers').setAttribute('aria-expanded',false);
  }
});
$('panel').onchange=e=>{
  if(e.target.id==='roof'&&checked('roof'))$('cut').checked=false;
  if(e.target.id==='cut'&&checked('cut'))$('roof').checked=false;
  if(e.target.id==='trace'){
    if(checked('trace')){$('roof').checked=false;$('cut').checked=true}
    reset();
  }
  updateLayers();
};
$('measure').onclick=$('finish').onclick=()=>{
  measure=!measure;points=[];snapped=false;keys.clear();updateLayers();
};
$('clear').onclick=()=>{points=[];invalidate()};
$('distanceType').onclick=()=>{vertical=!vertical;updateLayers()};
for(const button of document.querySelectorAll('[data-step]'))button.onclick=()=>move(Number(button.dataset.step)*.42);
window.addEventListener('keydown',e=>{
  if($('photo').open){
    if(e.key==='ArrowLeft')showPhoto(photoIndex-1);
    if(e.key==='ArrowRight')showPhoto(photoIndex+1);
    return;
  }
  if($('details').open)return;
  if(e.key==='Escape'){
    if(!$('panel').hidden)$('layers').click();
    else if(measure)$('finish').click();
    else if(mode==='walk')setMode('orbit');
    else reset();
  }
  if(mode==='walk'&&['KeyA','KeyD','KeyW','KeyS'].includes(e.code))keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>keys.clear());
try{
  resize();initScene();
  if(renderer){
    resize();setMode('orbit');render();
  }else fallback('浏览器未开启 WebGL 2，当前为可量距的 CAD 平面图。');
}catch(e){
  console.error(e);fallback('当前设备无法建立三维场景，已显示 CAD 平面图。');
}
new ResizeObserver(resize).observe(stage);
$('loading').hidden=true;
requestAnimationFrame(animate);
