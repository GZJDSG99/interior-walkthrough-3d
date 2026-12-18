import { layer, rect, box, ball, cyl, rod, shadow, rand } from './studio.js';

const pi=Math.PI;
const pair=[-1,1];
function cabinet(a,b,c,d,front='N',h=2480,m='cabinet'){
  const side=front==='W'||front==='E', sign=front==='E'||front==='S'?1:-1;
  const width=side?d-b:c-a, count=Math.max(1,Math.round(width/485));
  const step=width/count;
  rect(a+20,b+20,c-20,d-20,0,85,'shadow');
  rect(a,b,c,d,80,h-80,m);
  for(let i=0;i<count;i++){
    const x=side?(sign>0?c:a)+sign*9:a+step*(i+.5);
    const z=side?b+step*(i+.5):(sign>0?d:b)+sign*9;
    box(x,z,side?18:step-5,side?step-5:18,85,h-90,m,2);
    if(h<1200)box(x,z,side?22:step-35,side?step-35:22,h-60,11,'shadow');
  }
  shadow((a+c)/2,(b+d)/2,(c-a)*1.32+190,(d-b)*1.32+190);
}
function table(x,z,w,d,h,m){
  shadow(x,z,w*1.45,d*1.75);
  box(x,z,w,d,h-58,58,m,15);
  for(const dir of pair)box(x+dir*w*.34,z,85,d*.85,0,h-58,m,9);
}
function books(x,z,y,count){
  for(let i=0;i<count;i++)box(x+i*34,z,31,176,y,203+rand()*85,['natural','graphite','oat','walnut'][i%4],3);
}
function picture(x,z,y,w,h,dir){
  box(x,z,w,29,y,h,'black');
  box(x,z+dir*16,w-27,7,y+14,h-28,'linen');
  ball(x+w*.13,z+dir*22,y+h*.69,w*.19,h*.17,3,'coral');
  box(x-w*.095,z+dir*23,w*.65,5,y+h*.18,h*.26,'graphite');
}
function cushions(x,z,dir,width,light){
  const duvet=light?'linen':'natural';
  box(x,z+dir*1090,width+105,2150,65,276,light?'natural':'graphite',78);
  box(x,z+dir*1090,width,2010,315,209,'linen',88);
  box(x,z+dir*1400,width+70,1430,460,168,duvet,76);
  box(x,z+dir*845,width+55,305,565,109,'linen',53);
  const throwX=x+(light?width*.22:0),throwW=light?470:width+99;
  box(throwX,z+dir*1760,throwW,light?749:432,599,57,light?'coffee':'graphite',23);
  for(let i=-5;i<=5;i++)box(throwX,z+dir*(1765+i*27),throwW-10,7,654,4,'natural');
  box(x,z+dir*66,width+115,114,85,895,light?'natural':'oat',48);
  for(const s of pair){
    box(x+s*width*.228,z+dir*295,width*.435,360,500,288,'linen',124,s*.035);
    box(x+s*width*.23,z+dir*530,width*.38,345,513,195,duvet,93,s*.056);
  }
  box(x+width*.12,z+dir*670,500,202,604,170,light?'olive':'mocha',77,.06);
}
function bed(x,z,dir,w,light=true,compact=false){
  box(x,z+dir*1910,w+530,1110,2,10,'natural',5);
  for(let i=-2;i<=2;i++)box(x+w*.227*i,z+dir*1910,7,1090,12,1,'mocha',0,.16);
  shadow(x,z+dir*1100,w*1.65,3020,15);
  cushions(x,z,dir,w,light);
  for(const s of pair){
    if(compact && s<0)continue;
    const tx=x+s*(w/2+280);
    box(tx,z+dir*258,441,475,74,365,'walnut',20);
    box(tx,z+dir*258,450,484,432,29,'basalt',9);
    box(tx,z+dir*495,370,4,276,8,'black');
    if(s===1){
      cyl(tx,z+dir*258,103,461,37,'brass');
      cyl(tx,z+dir*258,12,495,198,'black');
      cyl(tx,z+dir*258,151,683,174,'linen',93);
    }else {
      box(tx,z+dir*262,265,179,461,44,'oat',3,.1);
      cyl(tx,z+dir*231,6,1090,1590,'black');
      cyl(tx,z+dir*231,76,1000,168,'glow');
      cyl(tx,z+dir*231,78,1168,58,'brass');
    }
  }
  if(dir<0){
    picture(x-275,z-20,1340,470,434,dir);
    box(x+275,z-20,470,29,1340,434,'black');
    box(x+275,z-36,447,7,1352,410,'linen');
    box(x+275,z-41,344,7,1419,155,'graphite');
    box(x+310,z-46,13,7,1495,262,'coral');
  }else picture(x,z+dir*20,1130,compact?590:746,855,dir);
}
function chair(x,z,angle,width=464,m='leather'){
  const c=Math.cos(angle),s=Math.sin(angle);
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  shadow(x,z,width*1.58,width*1.46);
  box(x,z,width,435,404,85,m,41,angle);
  box(...point(0,208),width,74,596,194,'coffee',36,angle);
  for(const i of pair){
    for(const j of pair){
      const [u,v]=point(width*.416*i,177*j);
      cyl(u,v,12,8,j===1?735:415,'steel',12,9);
    }
    const [u,v]=point(width*.416*i,0);
    box(u,v,23,388,0,20,'steel',6,angle);
  }
}
function plant(x,z,y,height){
  const k=height/1900;
  for(let i=0;i<6;i++){
    const dx=(rand()-.5)*715*k,dz=(rand()-.5)*538*k;
    const u=x+dx,v=z+dz,h=y+height*(.64+rand()*.29);
    rod(x,y,z,u,h,v,12*k,'walnut');
    for(let j=0;j<7;j++){
      const a=rand()*pi*2, r=(90+rand()*201)*k;
      const px=u+Math.cos(a)*r,pz=v+Math.sin(a)*r,py=h+rand()*174*k;
      rod(u,h-260*k,v,px,py,pz,4*k,'walnut');
      for(let n=0;n<5;n++){
        ball(px+(rand()-.5)*159*k,pz+(rand()-.5)*135*k,py+rand()*103*k,
          73*k,21*k,39*k,['leaf','lime','pine'][n%3],rand()*pi,6);
      }
    }
  }
}
function living(){
  cyl(3130,8100,1550,1,12,'linen',1550,80);
  for(let j=0;j<28;j++){
    const a=j*pi/14;
    box(3130+1320*Math.cos(a),8100+1320*Math.sin(a),270,13,14,2,'natural',0,a+.31);
  }
  shadow(2740,7010,4080,2230,16);
  const modules=[[1610,7460,901,-1.14],[1970,6930,860,-.69],
    [2610,6620,798,-.21],[3330,6670,805,.29],[3970,6995,798,.51]];
  for(const [x,z,w,a] of modules){
    box(x,z,w,910,82,289,'graphite',101,a);
    box(x,z,w,833,285,169,'mocha',73,a);
    box(x+Math.sin(a)*367,z-Math.cos(a)*367,w,241,225,558,'graphite',105,a);
  }
  for (const [x,z,a,m] of [[1600,7350,-.9,'mocha'],[2260,6720,-.38,'olive'],[3480,6650,.3,'natural'],[3950,6970,.5,'olive']]){
    box(x,z,415,204,429,363,m,95,a);
  }
  shadow(3080,8115,1790,1300,18);
  box(3080,8115,1010,695,40,252,'coffee',90,.10);
  box(3080,8115,1190,819,258,90,'basalt',42,.10);
  box(2760,8100,355,226,348,37,'linen',4,-.25);
  cyl(3290,8130,136,348,57,'brass',180);
  for(let i=0;i<9;i++)ball(3290+Math.sin(i)*92,8130+Math.cos(i)*92,440+i%3*22,56,55,54,i%2?'olive':'lime');
  for(const [x,z,a,m] of [[4890,8030,-1.92,'leather'],[4440,9020,-.37,'graphite']]){
    shadow(x,z,1030,1050,19);
    cyl(x,z,247,15,250,'coffee');
    box(x,z,744,688,228,217,m,105,a);
    box(x-Math.sin(a)*265,z+Math.cos(a)*265,720,213,335,422,m,104,a);
    for(const d of pair)box(x+Math.cos(a)*313*d,z+Math.sin(a)*313*d,144,600,286,264,m,70,a);
  }
  cyl(4670,7400,213,0,38,'black');
  cyl(4670,7400,23,38,495,'brass');
  cyl(4670,7400,236,533,27,'basalt');
  box(1250,9500,1500,64,605,860,'black',15,.262);
  box(1259,9467,1466,7,623,825,'screen',2,.262);
  for(const s of pair){
    const x=1250+s*510,z=9500+s*137;
    for(const d of pair)rod(x,702,z,x+s*140,23,z+d*267,17,'black');
  }
  table(2999,5720,2600,701,748,'walnut');
  for(const x of [2360,3630])chair(x,5190,pi,530);
  for(let i=0;i<4;i++)box(2250,5750,389,233,749+i*31,30,i%2?'linen':'mocha',4,.05*i);
  box(3500,5720,420,260,750,28,'graphite',7);
  cyl(3880,5680,71,750,104,'porcelain');
}
function joinery(){
  cabinet(1500,3710,3280,4160,'S');cabinet(3400,3470,4900,4010,'N');
  cabinet(7630,2160,8180,3990,'W');cabinet(7110,3470,7630,3990,'N');
  cabinet(9400,4510,10870,5060,'N');cabinet(10320,3680,10870,4510,'W');
  cabinet(3220,12090,3770,14070,'W');
  cabinet(6310,4170,6870,5630,'W');
  cabinet(7340,9560,8240,10160,'N');
  cabinet(200,10060,1260,10660,'N');
  cabinet(1500,10060,2420,10660,'N');
  cabinet(2420,10060,3690,10780,'N');
  // Built-in flame recess in the north-facing living room cabinetry.
  box(2650,10036,1800,32,362,307,'black');
  box(2650,10016,1700,12,365,17,'brass');
  for(let i=0;i<46;i++)ball(1850+i*35,10007,399,18,12+rand()*64,10,i%3?'brass':'glow',0,6);
  rect(3280,4140,5510,4166,0,2470,'cabinet');
  for(let x=3490;x<5500;x+=540)box(x,4168,3,5,0,2450,'shadow');
  rect(1500,4175,3280,4193,0,2440,'coffee');
  for(const x of [2260,2770])box(x,4198,6,9,0,2440,'black');
  for(let j=0;j<6;j++){
    box(1880,4282,760,201,220+j*369,27,'walnut');
    if(j%2) books(1590,4265,247+j*369,9);
    else cyl(1900,4260,88,247+j*369,165,'brass',53);
    box(1880,4360,715,9,237+j*369,6,'glow');
  }
  rect(5710,5750,7090,6680,1,24,'basalt',12);
  for(let i=0;i<74;i++){
    const x=5910+rand()*1030,z=5820+rand()*740;
    ball(x,z,50,48+rand()*67,30+rand()*62,60,i%4?'leaf':'oat',rand()*pi,7);
  }
  plant(6460,6260,42,1850);
  ball(6040,6380,192,145,159,145,'glow');
  for(const [x,z,d] of [[85,570,770],[85,10340,597],[85,11277,715],[85,13774,573],
    [11520,1120,640],[11520,2950,677],[1587,315,600],[1587,2830,640]]){
    for(let i=0;i<11;i++)box(x+Math.cos(i*2)*33,z-d/2+i*d/11,69,d/10,20,2470,i%3?'linen':'natural',27);
  }
}
function kitchen(){
  cabinet(8710,5300,11020,5900,'S',882);
  cabinet(11020,5300,11620,9560,'W',882);
  cabinet(8460,9560,8980,10160,'N');
  cabinet(8980,9560,9890,10160,'N',2070,'graphite');
  cabinet(9910,9560,11620,10160,'N',882);
  for(const [a,b,c,d] of [[8710,5300,11020,5900],[11020,5300,11620,9560],[9910,9560,11620,10160]])
    rect(a-8,b-7,c+8,d+8,882,38,'stone',7);
  box(9435,9526,896,33,103,1945,'black',10);
  box(9435,9506,8,9,115,1910,'steel');
  rect(8710,5300,11620,5315,920,701,'stone');
  box(9990,5600,870,452,920,18,'black',8);
  for(const x of [9765,10215]){
    cyl(x,5600,151,940,24,'steel');
    cyl(x,5600,116,964,18,'black');
  }
  box(8930,5919,489,43,167,561,'black',12);
  box(8930,5950,400,35,633,20,'steel');
  for(const [z,depth] of [[6755,786],[8765,541]]){
    box(11340,z,461,depth,922,9,'steel',4);
    box(11340,z,364,depth-69,931,6,'shadow');
    rod(11563,923,z,11563,1220,z,19,'steel');
    rod(11563,1220,z,11375,1220,z,19,'steel');
    cyl(11375,z,19,1150,72,'steel');
  }
  box(10320,9820,401,402,920,418,'black',26);
  box(10320,9615,325,20,1020,206,'steel');
  cyl(10320,9570,57,950,116,'porcelain');
  layer('furniture');
  const x=9337,z=7785;
  shadow(x,z,2320,2280);
  cyl(x,z,365,0,704,'coffee',299,48);
  cyl(x,z,675,702,62,'coffee',675,64);
  for(let i=0;i<6;i++){
    const a=i*pi/3;
    chair(x+Math.sin(a)*799,z+Math.cos(a)*799,-a);
    cyl(x+Math.sin(a)*482,z+Math.cos(a)*482,106,765,10,'porcelain');
  }
  cyl(x,z,95,764,67,'brass',180);
  for(let i=0;i<8;i++)ball(x+Math.sin(i)*96,z+Math.cos(i)*96,860,51,48,51,'leaf');
}
function bathrooms(){
  for(const [a,b,c,d] of [[5150,0,8180,2010],[3900,12090,5470,14070]]){
    rect(a,b,c,d,0,11,'stone');
    for(let j=b+600;j<d;j+=600)box((a+c)/2,j,c-a,3,11,2,'shadow');
  }
  for(const [x,z,dir] of [[5450,647,1],[5150,11185,-1]]){
    box(x,z,565,1180,170,663,'walnut',9);
    box(x,z,600,1210,833,48,'stone',10);
    box(x,z,380,640,881,96,'porcelain',41);
    box(x,z,280,540,969,9,'oat');
    cyl(x-dir*229,z,19,880,255,'steel');
    box(x-dir*157,z,155,33,1115,30,'steel');
    box(x-dir*287,z,21,955,1030,966,'mirror');
  }
  for(const [x,z] of [[8150,584],[5440,12495]]){
    box(x-84,z,148,445,60,722,'porcelain',39);
    ball(x-367,z,238,311,222,204,'porcelain',0,22);
    ball(x-381,z,420,268,36,186,'linen',0,20);
  }
  for(const [x,z,depth] of [[6930,15,1970],[7010,15,1970]]){
    box(x,z+depth/2,10,depth,20,2110,'glass');
    box(x,z+depth/2,17,depth,2130,21,'black');
    box(x,1430,22,25,20,2110,'black');
  }
  box(4680,13015,1510,18,12,2110,'glass');
  box(4680,13015,1510,22,2122,23,'black');
  for(const [x,z] of [[7980,1600],[4930,13660]]){
    cyl(x,z,15,930,1140,'steel');
    cyl(x-120,z,143,2050,26,'steel');
  }
}
export function interior(){
  layer('furniture');
  living();
  bed(3365,0,1,1800);
  bed(1710,14070,-1,1800,false);
  bed(9050,790,1,1500,false,true);
  layer('fixed');
  joinery();
  kitchen();
  layer('fixed');
  bathrooms();
  layer('lights');
  cyl(1710,12410,320,2670,71,'brass',320,48);
  cyl(1710,12410,305,2661,11,'glow',305,48);
  for(const x of [2410,3590])cyl(x,5720,5,1850,856,'black');
  box(3000,5720,1510,65,1815,49,'brass',20);
  box(3000,5720,1485,60,1786,33,'glow',15);
  box(3000,5786,1600,45,1932,41,'glow',18);
  layer('upper');
  box(10160,5500,2880,368,1580,920,'cabinet');
  for(let i=1;i<6;i++)box(8720+i*480,5687,4,7,1580,920,'shadow');
  box(10160,5694,2680,22,1562,15,'glow');
  box(10720,9954,1750,390,1580,920,'cabinet');
  box(10720,9756,1710,16,1585,900,'coffee');
  for(let i=0;i<3;i++){
    const y=1590+i*301;
    box(10720,9680,1710,165,y,24,'black');
    box(10720,9592,1690,9,y+19,8,'glow');
    for(let j=0;j<8;j++)cyl(10040+j*190,9673,44,y+24,115+(j%3)*49,j%2?'brass':'graphite',33);
  }
  box(9990,5700,1010,90,1560,55,'graphite');
}
