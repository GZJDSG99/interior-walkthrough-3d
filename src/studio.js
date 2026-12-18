import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import plan from '../generated/model.json';

export { T, plan };
export const mm = (x,y,z) => new T.Vector3(x/1000,y/1000,z/1000);
export const layers = {};
const batches = new Map();
let current, seed = 4721;
export const rand = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296);
export function layer(id) {
  layers[id] ??= new T.Group();
  current = layers[id];
  current.name = id;
  if (!batches.has(current)) batches.set(current,new Map());
}
function texture(size, draw, repeat=true) {
  const c=document.createElement('canvas');
  c.width=c.height=size;
  const ctx=c.getContext('2d');
  draw(ctx,size);
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;
  if (repeat) t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=4;
  return t;
}
function noise(ctx,s,magnitude) {
  const data=ctx.getImageData(0,0,s,s);
  for(let i=0;i<data.data.length;i+=4) {
    const n=(rand()-.5)*magnitude;
    for(let j=0;j<3;j++) data.data[i+j]+=n;
  }
  ctx.putImageData(data,0,0);
}
const wood=texture(512,(c,s)=>{
  c.fillStyle='#b6845f';c.fillRect(0,0,s,s);
  for(let i=0;i<1100;i++){
    const x=rand()*s;
    c.lineWidth=.4+rand()*2;
    c.strokeStyle=rand()>.5?'#6431192c':'#f5ce9621';
    c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+2,140,x-7,290,x,s);c.stroke();
  }
  noise(c,s,10);
});
const weave=texture(256,(c,s)=>{
  c.fillStyle='#efebe6';c.fillRect(0,0,s,s);
  c.fillStyle='#38231610';
  for(let i=0;i<s;i+=3){c.fillRect(i,0,1,s);c.fillRect(0,i,s,1)}
  noise(c,s,32);
});
weave.repeat.set(3,3);
const marble=texture(512,(c,s)=>{
  c.fillStyle='#e8ded2';c.fillRect(0,0,s,s);
  for(let n=0;n<24;n++){
    let y=rand()*s;
    c.beginPath();c.moveTo(0,y);
    for(let x=0;x<=s;x+=3){y+=(rand()-.5)*6;c.lineTo(x,y+Math.sin(x/67+n)*12)}
    c.lineWidth=rand()*4;c.strokeStyle='#91786920';c.stroke();
  }
  noise(c,s,12);
});
function std(color,roughness=.7,map=null,options={}) {
  return new T.MeshStandardMaterial({color,roughness,map,...options});
}
export const mat={
  wall:std(0xf1e8db), cut:std(0x766956), base:std(0x978b78),
  plaster:std(0xfaf2e6),porcelain:std(0xf9f6ec,.26),oat:std(0xd5c5b0),
  cabinet:std(0xe6dcd0,.45),shadow:std(0x4e4037), black:std(0x272521,.38),
  walnut:std(0x88665b,.52,wood),oak:std(0xf6deb9,.6,wood),coffee:std(0x523d36,.48,wood),
  brass:std(0xc2945a,.3,null,{metalness:.52}), steel:std(0xacafab,.25,null,{metalness:.68}),
  stone:std(0xffffff,.45,marble), basalt:std(0x4b4543,.19,marble),
  glass:std(0x9dbbbf,.15,null,{transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide}),
  mirror:std(0xabb7b9,.16,null,{metalness:.6}),
  linen:std(0xf8f5ef,.96,weave),natural:std(0xc6b8a2,.92,weave),
  mocha:std(0x50413a,.96,weave),graphite:std(0x353537,.94,weave),
  leather:std(0x69311e,.53),olive:std(0x867040,.91,weave),
  leaf:std(0x607446),lime:std(0x86994d),pine:std(0x314929),
  glow:new T.MeshBasicMaterial({color:0xffddb0,toneMapped:false}),
  screen:std(0x19212b,.14,null,{metalness:.36}),
  coral:std(0xb85b3f)
};
const tile=texture(2048,(c,s)=>{
  // Bake the contact shading from the actual footprint of each wall.
  c.fillStyle='#e3dacd';c.fillRect(0,0,s,s);
  const f=s/16000;
  c.save();c.translate(500*f,500*f);c.scale(f,f);
  for(let i=0;i<16;i++)for(let j=0;j<19;j++){
    c.fillStyle=`rgba(135,107,80,${rand()*.045})`;
    c.fillRect(i*1200,j*900,1200,900);
    c.strokeStyle='#ad9a895e';c.lineWidth=5;
    c.strokeRect(i*1200,j*900,1200,900);
  }
  for(const [blur,shade] of [[45,'#422b1959'],[10,'#3d281ea3']]){
    c.shadowBlur=blur;c.shadowColor=shade;c.fillStyle='#9d9181';
    for(const rings of plan.walls){
      c.beginPath();
      for(const points of rings){points.forEach(([x,z])=>c.lineTo(x,z));c.closePath()}
      c.fill('evenodd');
    }
  }
  c.restore();noise(c,s,5);
},false);
mat.floor=std(0xffffff,.57,tile);
const shade=texture(128,(c,s)=>{
  const a=c.createRadialGradient(64,64,0,64,64,64);
  a.addColorStop(0,'#28191277');a.addColorStop(.66,'#38221347');a.addColorStop(1,'#41291800');
  c.fillStyle=a;c.fillRect(0,0,s,s);
},false);
mat.ao=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
const indirect=texture(128,(ctx,s)=>{
  const g=ctx.createLinearGradient(0,0,0,s);
  g.addColorStop(0,'#ffbc7caa');g.addColorStop(.22,'#ff9f523d');g.addColorStop(1,'#ff864400');
  ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
},false);
mat.bounce=new T.MeshBasicMaterial({map:indirect,transparent:true,blending:T.AdditiveBlending,
  toneMapped:false,depthWrite:false});

// All geometry construction is in CAD millimetres; convert once on emission.
function emit(geo,m,x,y,z,angle=0) {
  if(geo.index){const src=geo;geo=src.toNonIndexed();src.dispose()}
  if(angle) geo.rotateY(-angle);
  geo.translate(x,y,z);
  geo.scale(.001,.001,.001);
  const group=batches.get(current);
  const material=typeof m==='string'?mat[m]:m;
  if(!material) throw Error('Missing material: '+m);
  if(!group.has(material)) group.set(material,[]);
  group.get(material).push(geo);
}
export function box(x,z,w,d,y,h,m,r=0,a=0) {
  const geom=r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2,d/2,h/2)):new T.BoxGeometry(w,h,d);
  emit(geom,m,x,y+h/2,z,a);
}
export function rect(x1,z1,x2,z2,y,h,m,r=0){
  box((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,y,h,m,r);
}
export function cyl(x,z,r,y,h,m,top=r,n=28) {
  emit(new T.CylinderGeometry(top,r,h,n),m,x,y+h/2,z);
}
export function ball(x,z,y,rx,ry,rz,m,a=0,detail=12) {
  const geo=new T.SphereGeometry(1,detail,Math.max(5,detail/2)).scale(rx,ry,rz);
  emit(geo,m,x,y,z,a);
}
export function rod(x,y,z,u,v,w,r,m) {
  const delta=new T.Vector3(u-x,v-y,w-z);
  const geo=new T.CylinderGeometry(r,r,delta.length(),8);
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
  emit(geo,m,(x+u)/2,(y+v)/2,(z+w)/2);
}
export function shadow(x,z,w,d,y=3) {
  emit(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),'ao',x,y,z);
}
export function solid(rings,y,h,m) {
  const points=ring=>ring.map(([x,z])=>new T.Vector2(x,-z));
  const shape=new T.Shape(points(rings[0]));
  shape.holes=rings.slice(1).map(r=>new T.Path(points(r)));
  const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2);
  if(m==='floor'){
    const {position:p,uv}=geo.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+500)/16000,1-(p.getZ(i)+500)/16000);
  }
  emit(geo,m,0,y,0);
}

export function finish(scene) {
  for(const [group,batch] of batches){
    for(const [material,geos] of batch){
      const geometry=mergeGeometries(geos);
      const mesh=new T.Mesh(geometry,material);
      mesh.castShadow=!material.transparent && !['ceiling','sky','lights','beams'].includes(group.name);
      mesh.receiveShadow=!material.transparent;
      group.add(mesh);
      for(const geo of geos) geo.dispose();
    }
    scene.add(group);
  }
  batches.clear();
}

function windowUnit([a,b,c,d,sill,head,count],height){
  const alongZ=d-b>c-a, len=alongZ?d-b:c-a;
  const up=Math.min(head,height);
  const beam=(start,width,y,h,depth,m)=>{
    if(h<=0)return;
    const u=start+width/2;
    box(alongZ?(a+c)/2:a+u,alongZ?b+u:(b+d)/2,
      alongZ?depth:width,alongZ?width:depth,y,h,m);
  };
  if(sill>0)rect(a,b,c,d,0,sill,'wall');
  if(height>head)rect(a,b,c,d,head,height-head,'wall');
  beam(0,len,sill,up-sill,12,'glass');
  for(let i=0;i<=count;i++)beam((len-38)*i/count,38,sill,up-sill,78,'black');
  beam(0,len,sill,38,84,'black');
  beam(0,len,up-35,35,84,'black');
  if(sill===140 && up>1250)beam(0,len,1235,30,70,'black');
}
function door([a,b,c,d,head,kind],height){
  const h=Math.min(height,head), z=(b+d)/2, x=(a+c)/2, side=d-b>c-a;
  if(height>head)rect(a,b,c,d,head,height-head,'wall');
  const m=kind==='glass'||kind==='fold'?'black':'walnut';
  for(const dir of [-1,1]) {
    box(side?x:x+dir*(c-a-38)/2,side?z+dir*(d-b-38)/2:z,side?c-a:38,side?38:d-b,0,h,m);
  }
  if(height>head)rect(a,b,c,d,head-36,36,m);
  if(kind==='front'){
    box(x,z,c-a-72,75,0,h,'walnut');
    box(x-450,z-55,22,28,850,330,'brass');
  } else if(kind==='side'||kind==='reverse'){
    const dir=kind==='side'?1:-1;
    box(x+dir*455,z+dir*380,790,44,0,h,'cabinet');
  } else if(kind==='bath'){
    box(a+64,d+345,42,690,0,h,'cabinet');
  } else if(kind==='glass'){
    box(c+350,d+10,700,20,0,h,'glass');
    box(c+693,d+10,18,30,0,h,'black');
  } else if(kind==='fold'){
    for(let i=0;i<4;i++){
      box(a+22+i*46,b-370,26,730,0,h,'glass');
      box(a+22+i*46,b-10,30,26,0,h,'black');
    }
  } else box(c+350,d+19,700,36,0,h,'cabinet');
}
export function architecture() {
  layer('slab');
  solid([plan.perimeter],-155,146,'base');
  solid([plan.perimeter],-9,9,'floor');
  for(const [key,height] of [['walls',2860],['section',1270]]){
    layer(key);
    for(const rings of plan.walls){
      solid(rings,0,height-8,'wall');
      solid(rings,height-8,8,'cut');
    }
    for(const win of plan.windows)windowUnit(win,height);
    for(const opening of plan.doors)door(opening,height);
  }
  layer('beams');
  for(const [x,z,u,v,h] of plan.beams)rect(x,z,u,v,h,2860-h,'wall');
  layer('ceiling');
  solid([plan.perimeter],2860,60,'plaster');
  for(const region of plan.trays)
    for(const rings of region.shape)solid(rings,region.height,2860-region.height,'plaster');
  for(const [x,z,size] of plan.spots){
    const tray=plan.trays.find(tr=>tr.shape.length===1 && tr.shape[0].length===1 &&
      new T.Box2().setFromPoints(tr.shape[0][0].map(([x,y])=>new T.Vector2(x,y))).containsPoint(new T.Vector2(x,z)));
    const y=(tray?.height||2510)-12;
    cyl(x,z,size/2,y,14,'brass');cyl(x,z,size*.41,y-2,3,'glow');
  }
  for(const [a,b,c,d,dir] of [[1740,240,4914,240,1],[300,13910,2970,13910,-1],[8400,1000,10820,1000,1],
    [8540,9320,10970,9320,-1],[8540,6140,10970,6140,1],[1530,6870,6870,6870,1],
    [1530,4230,5670,4230,1],[1530,6460,5670,6460,-1]]){
    box((a+c)/2,(b+d)/2,c-a,21,2735,10,'glow');
    const wash=new T.PlaneGeometry(c-a,485).rotateX(Math.PI/2);
    if(dir>0)wash.rotateY(Math.PI);
    emit(wash,'bounce',(a+c)/2,2733,b+dir*242.5);
  }
  // Distant translucent skyline, only visible through the windows in walk mode.
  layer('sky');
  const outside=texture(1024,(c,s)=>{
    const gradient=c.createLinearGradient(0,0,0,s);
    gradient.addColorStop(0,'#a2c6df');gradient.addColorStop(.52,'#edf5ff');gradient.addColorStop(1,'#b6c4c4');
    c.fillStyle=gradient;c.fillRect(0,0,s,s);
    for(let i=0;i<50;i++){
      const x=rand()*s,y=445+rand()*198,w=22+rand()*76;
      c.fillStyle=i<26?'#aec5d540':'#86a3b448';c.fillRect(x,y,w,s-y);
      c.fillStyle='#faffff68';
      for(let j=y+6;j<s;j+=9)c.fillRect(x,j,w,2);
    }
  });
  outside.repeat.set(5,1);
  const air=new T.MeshBasicMaterial({map:outside,side:T.BackSide,toneMapped:false});
  emit(new T.CylinderGeometry(32000,32000,48000,64,1,true),air,5800,1300,7000);
}
