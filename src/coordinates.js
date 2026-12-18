import {plan} from './studio.js';

export const views = [
  ['客厅全景', [3800,1160,9930], [3990,1190,5300], 87],
  ['餐厨空间', [11130,1350,7780], [3200,1380,7780], 85],
  ['长桌与书区', [3060,1330,4410], [2970,1290,9300], 84],
  ['客厅望餐厅', [380,1410,8770], [8950,1230,7690], 73],
  ['玄关与过道', [5930,1460,9530], [7070,1270,5300], 74],
  ['主卧套间', [4420,1190,3300], [4600,1220,160], 86],
  ['客卧', [1580,1230,11060], [1680,1230,13860], 85]
];
export const rooms = [
  ['客厅',3100,8170,0],['餐厨',9500,7790,1],['主卧',3300,1700,5],
  ['次卧',9740,2640],['客卧',1680,12750,6],['主卫',6620,1080],
  ['公卫',4640,13100],['玄关',6510,8690,4]
];
export function inside(x,z,points) {
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [ax,az]=points[i],[bx,bz]=points[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;
  }
  return hit;
}
export function walkable(x,z) {
  return [[0,0],[-120,0],[120,0],[0,-120],[0,120]].every(([dx,dz])=>{
    const u=x+dx,v=z+dz;
    if(!inside(u,v,plan.perimeter))return false;
    if(plan.walls.some(r=>inside(u,v,r[0])&&!r.slice(1).some(h=>inside(u,v,h))))return false;
    return ![...plan.windows,plan.doors.find(d=>d[5]==='front')].some(([a,b,c,d])=>u>=a&&u<=c&&v>=b&&v<=d);
  });
}
export function dimension(a,b,vertical=false){
  return Math.hypot(a.x-b.x,a.z-b.z,vertical?a.y-b.y:0)*1000;
}
export const snapPoints = [];
const unique = new Set();
function add(x,z) {
  const id=x+','+z;
  if(!unique.has(id))snapPoints.push([x,z]);
  unique.add(id);
}
for(const rings of plan.walls)for(const ring of rings)for(const pt of ring)add(...pt);
for(const [x,z,u,v] of [...plan.windows,...plan.doors]) {
  add(x,z);add(u,v);add(x,v);add(u,z);
}
for(const [family,pts] of plan.lines)if(family<2){
  add(pts[0],pts[1]);add(pts.at(-2),pts.at(-1));
}
