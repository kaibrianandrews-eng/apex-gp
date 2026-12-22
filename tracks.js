/* Apex GP — circuits, scenery, grandstands, crowds, pit lane */
(function(){
const A=window.AGP=window.AGP||{};
A.PHYS={M:798,G:9.81,MU:1.7,DFK:3.2,DRAG:.9,POW:760000,VMAX:96};
const HW=A.HW=7;
const PIT=A.PIT={IN:-210,W0:-150,W1:245,OUT:290,BOX0:26,BOXD:12,PLF:-(HW+8),PLB:-(HW+12.5),GAR:-(HW+16)};

A.TRACKS=[
 {id:'vellmar',name:'Vellmar Ring',tag:'Forest · day',theme:'day',sc:1.25,
  cp:[[0,0],[300,0],[520,-20],[600,-120],[560,-260],[420,-300],[320,-240],[220,-300],[120,-420],[-60,-440],[-200,-360],[-260,-220],[-380,-160],[-420,-20],[-320,80],[-160,60]]},
 {id:'sereno',name:'Porto Sereno',tag:'Coast · sunset',theme:'sunset',sc:1.2,
  cp:[[0,0],[350,0],[480,60],[500,200],[400,260],[300,200],[200,260],[180,400],[60,460],[-80,380],[-60,240],[-180,180],[-320,220],[-420,120],[-360,20],[-200,0]]},
 {id:'kaimon',name:'Kaimon Night Circuit',tag:'City · night',theme:'night',sc:1.15,
  cp:[[0,0],[420,0],[500,-60],[480,-160],[380,-180],[340,-280],[220,-320],[160,-220],[40,-260],[-80,-340],[-220,-300],[-240,-180],[-140,-120],[-260,-40],[-200,40]]},
 {id:'dunewater',name:'Dunewater Raceway',tag:'Desert · midday',theme:'desert',sc:1.2,
  cp:[[0,0],[500,0],[620,60],[640,180],[540,240],[380,220],[300,300],[300,420],[180,480],[40,420],[-40,300],[-180,280],[-300,200],[-320,80],[-220,20],[-100,0]]},
 {id:'hohenkamm',name:'Hohenkamm Ring',tag:'Alps · lake',theme:'alpine',sc:1.25,
  cp:[[0,0],[320,0],[440,-60],[460,-180],[380,-240],[260,-200],[160,-260],[120,-380],[0,-440],[-140,-400],[-180,-280],[-120,-180],[-240,-120],[-320,-40],[-240,30],[-120,20]]},
 {id:'rioverde',name:'Rio Verde',tag:'Jungle · humid',theme:'jungle',sc:1.2,
  cp:[[0,0],[380,0],[470,-80],[420,-180],[300,-200],[240,-300],[300,-400],[200,-480],[40,-460],[-40,-360],[-160,-380],[-280,-300],[-260,-160],[-340,-60],[-260,20],[-120,10]]},
 {id:'marina',name:'Marina Lumen',tag:'Harbour · dusk',theme:'dusk',sc:1.15,
  cp:[[0,0],[340,0],[420,-60],[400,-160],[300,-180],[260,-260],[140,-280],[60,-200],[-60,-220],[-160,-300],[-280,-240],[-260,-120],[-340,-40],[-220,20],[-100,10]]},
 {id:'glacier',name:'Glacier Pass',tag:'Snow · winter',theme:'winter',sc:1.2,
  cp:[[0,0],[400,0],[520,80],[500,220],[380,260],[300,360],[160,380],[100,280],[-20,260],[-140,340],[-280,300],[-320,180],[-240,100],[-340,40],[-240,0],[-120,0]]},
 {id:'sakura',name:'Sakura Park',tag:'Blossom · spring',theme:'blossom',sc:1.3,
  cp:[[0,0],[300,0],[400,60],[420,180],[340,260],[220,240],[140,320],[20,300],[-40,200],[-160,240],[-260,180],[-240,60],[-140,20]]},
 {id:'thunderplain',name:'Thunderplain Speedway',tag:'High speed · prairie',theme:'plains',sc:1.2,fast:1,
  cp:[[0,0],[1100,0],[1500,150],[1650,500],[1500,850],[1000,1000],[600,950],[300,1150],[-200,1200],[-700,1050],[-1000,700],[-950,300],[-600,60],[-300,0]]},
 {id:'tunnelsprint',name:'Thunder Tunnel Sprint',tag:'Dead straight · 5 km tunnel',theme:'tunnel',sprint:1,run:5000,cp:[[0,0],[5000,0]]}];

/* fictional sponsor brands made for this game */
A.SPONSORS=[
 {n:'VELORA',sub:'ENERGY',bg:'#111214',fg:'#d7ff3a',sh:'bolt'},{n:'KORVEX',sub:'LUBRICANTS',bg:'#0b3d91',fg:'#ffffff',sh:'ring'},
 {n:'ALTAIRA',sub:'AIRWAYS',bg:'#ffffff',fg:'#c8102e',sh:'wing'},{n:'HALDEN',sub:'WATCHMAKERS',bg:'#0e0e10',fg:'#d4a640',sh:'dial'},
 {n:'QUILLON',sub:'TECHNOLOGY',bg:'#5b2be0',fg:'#ffffff',sh:'tri'},{n:'BRAVURA',sub:'COLA',bg:'#e10600',fg:'#ffffff',sh:'wave'},
 {n:'ZENTRIX',sub:'NETWORKS',bg:'#00a6a6',fg:'#ffffff',sh:'grid'},{n:'LUMIQ',sub:'SOLAR',bg:'#ffb400',fg:'#111111',sh:'sun'},
 {n:'KRYOLA',sub:'ICED TEA',bg:'#00b4e6',fg:'#ffffff',sh:'drop'},{n:'BOLTERRA',sub:'BATTERIES',bg:'#1a1a1a',fg:'#39e07a',sh:'chev'},
 {n:'SPRYNT',sub:'SPORTSWEAR',bg:'#ff4d00',fg:'#ffffff',sh:'chev'},{n:'MOCHAVIA',sub:'COFFEE',bg:'#4a2c1d',fg:'#f3d9b1',sh:'drop'},
 {n:'GALEXO',sub:'MOBILE',bg:'#ffffff',fg:'#2b59ff',sh:'star'},{n:'TORVANE',sub:'STEEL',bg:'#5a6270',fg:'#ffffff',sh:'hex'},
 {n:'ORBIQA',sub:'SATELLITE',bg:'#0a1033',fg:'#8fd3ff',sh:'ring'},{n:'PIXELUNE',sub:'GAMES',bg:'#ff2e88',fg:'#ffffff',sh:'grid'},
 {n:'FERRISTA',sub:'FREIGHT',bg:'#ffd400',fg:'#0b3d91',sh:'diamond'},{n:'NIMBORA',sub:'INSURANCE',bg:'#e8f1ff',fg:'#123a7a',sh:'hex'}];
A.drawSponsor=function(g,sp,x,y,w,h){g.save();g.fillStyle=sp.bg;g.fillRect(x,y,w,h);g.fillStyle=g.strokeStyle=sp.fg;
 const e=h*.62,ex=x+h*.22+e/2,ey=y+h/2;g.lineWidth=Math.max(2,h*.07);
 if(sp.sh=='bolt'){g.beginPath();g.moveTo(ex+e*.1,ey-e*.5);g.lineTo(ex-e*.3,ey+e*.08);g.lineTo(ex,ey+e*.08);g.lineTo(ex-e*.1,ey+e*.5);g.lineTo(ex+e*.3,ey-e*.1);g.lineTo(ex,ey-e*.1);g.closePath();g.fill()}
 else if(sp.sh=='ring'){g.beginPath();g.arc(ex,ey,e*.4,0,7);g.stroke();g.beginPath();g.arc(ex,ey,e*.16,0,7);g.fill()}
 else if(sp.sh=='wing'){g.beginPath();g.moveTo(ex-e*.5,ey+e*.25);g.lineTo(ex+e*.5,ey-e*.35);g.lineTo(ex+e*.05,ey+e*.3);g.closePath();g.fill()}
 else if(sp.sh=='dial'){g.beginPath();g.arc(ex,ey,e*.42,0,7);g.stroke();g.beginPath();g.moveTo(ex,ey);g.lineTo(ex,ey-e*.3);g.moveTo(ex,ey);g.lineTo(ex+e*.22,ey+e*.1);g.stroke()}
 else if(sp.sh=='tri'){g.beginPath();g.moveTo(ex,ey-e*.45);g.lineTo(ex+e*.45,ey+e*.4);g.lineTo(ex-e*.45,ey+e*.4);g.closePath();g.fill()}
 else if(sp.sh=='wave'){g.beginPath();for(let k=0;k<=20;k++){const px=ex-e*.5+k*e/20;g[k?'lineTo':'moveTo'](px,ey+Math.sin(k/20*6.28)*e*.25)}g.stroke()}
 else if(sp.sh=='grid'){const q=e*.28;for(let a=0;a<3;a++)for(let b=0;b<3;b++)if((a+b)%2==0)g.fillRect(ex-e*.45+a*q*1.15,ey-e*.45+b*q*1.15,q,q)}
 else if(sp.sh=='drop'){g.beginPath();g.moveTo(ex,ey-e*.48);g.quadraticCurveTo(ex+e*.42,ey+e*.05,ex,ey+e*.42);g.quadraticCurveTo(ex-e*.42,ey+e*.05,ex,ey-e*.48);g.fill()}
 else if(sp.sh=='chev'){for(let k=0;k<2;k++){g.beginPath();const o=k*e*.32-e*.2;g.moveTo(ex+o-e*.15,ey-e*.4);g.lineTo(ex+o+e*.15,ey);g.lineTo(ex+o-e*.15,ey+e*.4);g.stroke()}}
 else if(sp.sh=='star'){g.beginPath();for(let k=0;k<10;k++){const r=k%2?e*.2:e*.48,a=k*Math.PI/5-Math.PI/2;g[k?'lineTo':'moveTo'](ex+Math.cos(a)*r,ey+Math.sin(a)*r)}g.closePath();g.fill()}
 else if(sp.sh=='hex'){g.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3;g[k?'lineTo':'moveTo'](ex+Math.cos(a)*e*.45,ey+Math.sin(a)*e*.45)}g.closePath();g.stroke();g.beginPath();g.arc(ex,ey,e*.12,0,7);g.fill()}
 else if(sp.sh=='diamond'){g.beginPath();g.moveTo(ex,ey-e*.48);g.lineTo(ex+e*.38,ey);g.lineTo(ex,ey+e*.48);g.lineTo(ex-e*.38,ey);g.closePath();g.fill()}
 else{g.beginPath();g.arc(ex,ey,e*.22,0,7);g.fill();for(let k=0;k<8;k++){const a=k*.785;g.beginPath();g.moveTo(ex+Math.cos(a)*e*.3,ey+Math.sin(a)*e*.3);g.lineTo(ex+Math.cos(a)*e*.48,ey+Math.sin(a)*e*.48);g.stroke()}}
 const tx=x+h*.35+e;g.textBaseline='middle';g.font=`italic 800 ${Math.round(h*.52)}px "Barlow Condensed",sans-serif`;g.fillText(sp.n,tx,y+h*.42);
 g.font=`700 ${Math.round(h*.2)}px "Barlow Condensed",sans-serif`;g.globalAlpha=.85;g.fillText(sp.sub,tx+2,y+h*.8);g.restore()};
A.TRACK_SP=[8,13,6,10,15,9,16,17,11,1,11];
A.sponsorTex=function(k,w,h){return ctex(w||256,h||64,(g,W,H)=>A.drawSponsor(g,A.SPONSORS[k%A.SPONSORS.length],0,0,W,H))};

A.THEMES={
 day:{top:0x2f78cf,bot:0xd4eaf8,fog:0xc2dff3,fogN:450,fogF:3000,hemi:[0xdaeeff,0x4d6b2e,.7],sun:[0xfff1d6,1.4],sunDir:[.5,.8,.35],grass:'#4f8a33',exp:1.0,trees:1},
 sunset:{top:0x27386e,bot:0xffa55e,fog:0xeea477,fogN:350,fogF:2600,hemi:[0xffc9a0,0x5a4a30,.62],sun:[0xffa865,1.55],sunDir:[-.75,.28,-.6],grass:'#76893d',exp:1.0,trees:2,sea:1},
 night:{top:0x02040c,bot:0x1a2547,fog:0x0b1226,fogN:220,fogF:1900,hemi:[0xa4b8ff,0x1c1c26,.75],sun:[0xf2f6ff,1.0],sunDir:[.2,1,.3],grass:'#2a4227',exp:1.3,city:1,stars:1},
 desert:{top:0x2f80dc,bot:0xf4ddb2,fog:0xf0dcb8,fogN:500,fogF:3300,hemi:[0xfff3dc,0x9a7a4e,.75],sun:[0xfff4e0,1.5],sunDir:[.3,.9,.2],grass:'#c9a26a',exp:1.0,trees:3,mtn:'mesa',dust:1},
 alpine:{top:0x3277cf,bot:0xe6f0f8,fog:0xd9e7f2,fogN:420,fogF:3200,hemi:[0xe8f2ff,0x4a6040,.7],sun:[0xfff6e8,1.35],sunDir:[-.4,.75,.5],grass:'#5c8a3c',exp:1.0,trees:4,mtn:'snow',lake:1},
 jungle:{top:0x6f828c,bot:0xd2dad5,fog:0xbac6c0,fogN:260,fogF:2300,hemi:[0xe0eee6,0x3f5a2c,.85],sun:[0xf2f4ea,.85],sunDir:[.2,.9,-.3],grass:'#3c7a28',exp:1.08,trees:5},
 dusk:{top:0x1c1f4a,bot:0xff8a6a,fog:0xc77a78,fogN:300,fogF:2400,hemi:[0xffb8c8,0x2a2440,.72],sun:[0xff9a70,1.25],sunDir:[.7,.18,.55],grass:'#4b6a3a',exp:1.1,sea:1,city:1},
 winter:{top:0x5d8fc9,bot:0xe9f0f6,fog:0xe2eaf1,fogN:350,fogF:2800,hemi:[0xeef4ff,0xb8c4d0,.85],sun:[0xfff8f0,1.1],sunDir:[.4,.5,-.5],grass:'#e4ebf2',exp:.92,trees:4,mtn:'snow',snow:1},
 tunnel:{top:0x050608,bot:0x0a0b10,fog:0x07080c,fogN:140,fogF:1100,hemi:[0xd8e2ff,0x2a2a32,1.15],sun:[0xffffff,.2],sunDir:[.2,1,.1],grass:'#1a1b20',exp:1.25},
 plains:{top:0x2d7fd6,bot:0xf0e6c8,fog:0xe6dcc0,fogN:600,fogF:4200,hemi:[0xfff4e0,0x8a7a40,.75],sun:[0xfff0d0,1.45],sunDir:[.4,.7,.5],grass:'#b8a24a',exp:1.0,trees:2,treeN:260,turbines:1},
 blossom:{top:0x5aa0e6,bot:0xf3e9f2,fog:0xeadfe8,fogN:420,fogF:3000,hemi:[0xfff0f6,0x5a7a3a,.75],sun:[0xfff4ea,1.3],sunDir:[-.5,.8,.3],grass:'#6aa84a',exp:1.0,trees:6,lake:1}};
A.rainify=th=>Object.assign({},th,{snow:0,top:0x3f4852,bot:0x9aa3ab,fog:0x8b949c,fogN:120,fogF:1500,hemi:[0xc8d2dc,th.hemi[1],th.hemi[2]*.8],sun:[0xdde4ea,th.sun[1]*.35],exp:th.exp*1.05,stars:0,rain:1});

function ctex(w,h,fn,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.encoding=THREE.sRGBEncoding;if(rx)t.repeat.set(rx,ry||rx);return t}
A.ctex=ctex;
// aggregate asphalt: soft blotches, fine stones, a few sealed cracks
function asphalt(g,w,h,base,k){k=k||1;g.fillStyle=base;g.fillRect(0,0,w,h);
 for(let i=0;i<60*k;i++){const x=Math.random()*w,y=Math.random()*h,r=20+Math.random()*90,gr=g.createRadialGradient(x,y,0,x,y,r),d=Math.random()<.5;gr.addColorStop(0,d?'rgba(0,0,0,.07)':'rgba(255,255,255,.04)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
 for(let i=0;i<w*h*.09;i++){const v=Math.random();g.fillStyle=v<.5?`rgba(0,0,0,${.12+v*.3})`:`rgba(255,255,255,${(v-.5)*.22})`;const s=Math.random()<.85?1:2;g.fillRect(Math.random()*w,Math.random()*h,s,s)}
 g.strokeStyle='rgba(15,15,17,.35)';g.lineWidth=1.4;for(let i=0;i<3*k;i++){let x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);for(let j=0;j<8;j++){x+=(Math.random()-.5)*30;y+=Math.random()*18;g.lineTo(x,y)}g.stroke()}}
// mown grass: wide stripes, blade texture and darker patches
function grassTex(g,w,h,base){g.fillStyle=base;g.fillRect(0,0,w,h);const c=new THREE.Color(base);
 for(let i=0;i<4;i++){g.fillStyle=i%2?'rgba(255,255,255,.07)':'rgba(0,0,0,.07)';g.fillRect(i*w/4,0,w/4,h)}
 for(let i=0;i<40;i++){const x=Math.random()*w,y=Math.random()*h,r=30+Math.random()*80,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,Math.random()<.6?'rgba(30,40,0,.1)':'rgba(200,230,120,.06)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
 const hsl={};c.getHSL(hsl);for(let i=0;i<26000;i++){const l=Math.max(.05,hsl.l+(Math.random()-.5)*.16),hh=hsl.h+(Math.random()-.5)*.04;g.fillStyle=`hsla(${hh*360},${hsl.s*100}%,${l*100}%,.55)`;g.fillRect(Math.random()*w,Math.random()*h,1,2+Math.random()*3)}}
// tangent-space normal map of small bumps
function normTex(n,str){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),H=new Float32Array(n*n);
 for(let i=0;i<n*n;i++)H[i]=Math.random();for(let p=0;p<1;p++){const B=H.slice();for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)s+=B[((y+dy+n)%n)*n+(x+dx+n)%n];H[y*n+x]=s/9*.6+Math.random()*.4}}
 const im=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(H[y*n+(x+1)%n]-H[y*n+(x-1+n)%n])*str,dy=(H[((y+1)%n)*n+x]-H[((y-1+n)%n)*n+x])*str,l=Math.hypot(dx,dy,1),i=(y*n+x)*4;
  im.data[i]=(-dx/l*.5+.5)*255;im.data[i+1]=(-dy/l*.5+.5)*255;im.data[i+2]=(1/l*.5+.5)*255;im.data[i+3]=255}
 g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);return t}
function noise(g,w,h,base,amp,n){g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=Math.random()*amp-amp/2,c=v>0?255:0;g.fillStyle=`rgba(${c},${c},${c},${Math.abs(v)/100})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}}

A.buildTrack=function(def,scene,opt){opt=opt||{};if(def.sprint)return A.buildSprint(def,scene,opt);
 const th=opt.rain?A.rainify(A.THEMES[def.theme]):A.THEMES[def.theme],group=new THREE.Group();scene.add(group);
 const disp=[];const add=o=>{group.add(o);return o};
 const curve=new THREE.CatmullRomCurve3(def.cp.map(p=>new THREE.Vector3(p[0]*def.sc,0,p[1]*def.sc)),true,'centripetal');
 const L=curve.getLength(),N=Math.round(L/3),ds=L/N,sp=curve.getSpacedPoints(N);
 const PX=new Float32Array(N),PZ=new Float32Array(N),NX=new Float32Array(N),NZ=new Float32Array(N),ANG=new Float32Array(N),KS=new Float32Array(N);
 for(let i=0;i<N;i++){PX[i]=sp[i].x;PZ[i]=sp[i].z}
 const wr=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
 for(let i=0;i<N;i++){const a=(i+1)%N,b=(i-1+N)%N;let tx=PX[a]-PX[b],tz=PZ[a]-PZ[b];const l=Math.hypot(tx,tz);tx/=l;tz/=l;NX[i]=-tz;NZ[i]=tx;ANG[i]=Math.atan2(tz,tx)}
 const K=new Float32Array(N);for(let i=0;i<N;i++)K[i]=wr(ANG[(i+1)%N]-ANG[(i-1+N)%N])/(2*ds);
 for(let i=0;i<N;i++){let s=0;for(let d=-6;d<=6;d++)s+=K[(i+d+N)%N];KS[i]=s/13}
 const sg=i=>{const s=i*ds;return s>L/2?s-L:s};
 const idxOf=s=>((Math.floor(s/ds)%N)+N)%N;
 // speed profile
 const{M,G,MU,DFK,DRAG,POW,VMAX}=A.PHYS,C=MU*DFK/M,VP=new Float32Array(N);
 for(let i=0;i<N;i++){const k=Math.abs(KS[i]);VP[i]=k<=C+1e-4?VMAX:Math.min(VMAX,Math.sqrt(MU*G/(k-C)))}
 for(let r=0;r<3;r++){
  for(let i=N-1;i>=0;i--){const j=(i+1)%N,v=VP[j],dec=MU*(G+DFK*v*v/M)*.82;VP[i]=Math.min(VP[i],Math.sqrt(v*v+2*dec*ds))}
  for(let i=0;i<N;i++){const j=(i+1)%N,v=VP[i],acc=Math.max(.5,Math.min(MU*G*.8,POW/(M*Math.max(v,5)))-DRAG*v*v/M);VP[j]=Math.min(VP[j],Math.sqrt(v*v+2*acc*ds))}}
 const LINE=new Float32Array(N);{const raw=Array.from(KS,k=>Math.max(-4.5,Math.min(4.5,k*900)));for(let i=0;i<N;i++){let s=0;for(let d=-22;d<=22;d++)s+=raw[(i+d+N)%N];LINE[i]=s/45}}
 // corners
 const cth=def.fast?.0022:.006,cwin=def.fast?90:40;const corners=[];for(let i=0;i<N;i++){const k=Math.abs(KS[i]);if(k<cth)continue;let peak=true;for(let d=-cwin;d<=cwin;d++){if(d&&Math.abs(KS[(i+d+N)%N])>k){peak=false;break}}if(peak)corners.push({i,s:i*ds,k:KS[i]})}
 corners.sort((a,b)=>a.s-b.s);corners.forEach((c,n)=>c.n=n+1);
 let straightEnd=0;for(let i=1;i<N/2;i++){if(Math.abs(KS[i])>.003){straightEnd=i*ds;break}}
 // clearance test against all track samples away from index i0
 let tun=null;
 if(def.fast){let best=null,run=0,st=0;for(let k=0;k<N*2;k++){const i=k%N,ok=Math.abs(KS[i])<.0013&&Math.abs(sg(i))>PIT.OUT+260;if(ok){if(!run)st=k;run++;if(!best||run>best.n)best={a:st,n:run}}else run=0;if(run>=N)break}
  if(best&&best.n*ds>500){const len=Math.min(best.n*ds-120,760),mid=best.a+best.n/2,a=Math.round(mid-len/ds/2),b=Math.round(mid+len/ds/2);tun={a,b,pts:[]};for(let k=a;k<=b;k+=3){const i=((k%N)+N)%N;tun.pts.push([PX[i],PZ[i]])}}}
 const inTun=i=>{if(!tun)return false;const k=((i-tun.a)%N+N)%N;return k<=tun.b-tun.a};
 const clear=(x,z,r,i0)=>{if(tun){for(const p of tun.pts){const dx=x-p[0],dz=z-p[1];if(dx*dx+dz*dz<(HW+30)*(HW+30))return false}}for(let i=0;i<N;i+=2){const di=Math.min(Math.abs(i-i0),N-Math.abs(i-i0));if(i0!=null&&di<25)continue;const dx=x-PX[i],dz=z-PZ[i];if(dx*dx+dz*dz<r*r)return false}return true};
 const clearAll=(x,z,r)=>{for(let i=0;i<N;i+=2){const dx=x-PX[i],dz=z-PZ[i];if(dx*dx+dz*dz<r*r)return false}return true};

 /* textures & materials */
 const T_=f=>{disp.push(f);return f};
 const HQ=(opt.q==null?2:opt.q)>0;
 const texRoad=T_(ctex(512,512,(g,w,h)=>{asphalt(g,w,h,'#3b3d42');g.fillStyle='rgba(0,0,0,.2)';for(let k=0;k<3;k++){const gr=g.createLinearGradient(w*.28,0,w*.72,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,'rgba(10,10,12,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(w*.28,0,w*.44,h)}
  g.fillStyle='#ecebe6';g.fillRect(6,0,11,h);g.fillRect(w-17,0,11,h);g.globalAlpha=.25;for(let i=0;i<300;i++){g.fillStyle='#000';g.fillRect(6+Math.random()*11,Math.random()*h,2,2);g.fillRect(w-17+Math.random()*11,Math.random()*h,2,2)}g.globalAlpha=1}));
 const nrmRoad=HQ?T_(normTex(256,4)):null;
 const texRun=T_(ctex(256,256,(g,w,h)=>{asphalt(g,w,h,def.theme=='sunset'?'#8a7e70':'#70747a',1.4)}));
 const texPit=T_(ctex(256,256,(g,w,h)=>{asphalt(g,w,h,'#46484e',.8)}));
 const texGrass=T_(ctex(512,512,(g,w,h)=>grassTex(g,w,h,th.grass),110));
 const texKerb=T_(ctex(128,128,(g,w,h)=>{g.fillStyle='#c8101a';g.fillRect(0,0,w,h/2);g.fillStyle='#f1f1ee';g.fillRect(0,h/2,w,h/2);const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(0,0,0,.28)');gr.addColorStop(.35,'rgba(255,255,255,.12)');gr.addColorStop(1,'rgba(0,0,0,.1)');g.fillStyle=gr;g.fillRect(0,0,w,h);g.globalAlpha=.18;for(let i=0;i<700;i++){g.fillStyle=Math.random()<.5?'#000':'#fff';g.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}g.globalAlpha=1}));
 const atlas=(o)=>T_(ctex(1800,64,(g,w,h)=>{const pw=200;for(let k=0;k<9;k++)A.drawSponsor(g,A.SPONSORS[(o+k)%A.SPONSORS.length],k*pw,0,pw,h);g.fillStyle='#222';for(let k=0;k<9;k++)g.fillRect(k*pw,0,3,h)}));
 const texWallB=atlas(9);const texWall=T_(ctex(1800,64,(g,w,h)=>{const n=9,pw=200;for(let k=0;k<n;k++)A.drawSponsor(g,A.SPONSORS[k],k*pw,0,pw,h);g.fillStyle='#222';for(let k=0;k<n;k++)g.fillRect(k*pw,0,3,h)}));
 const texFence=T_(ctex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(60,64,70,.95)';g.lineWidth=2;for(let i=0;i<=w;i+=8){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}}));
 const mLam=o=>{const m=new THREE.MeshLambertMaterial(o);disp.push(m);return m},mStd=o=>{const m=new THREE.MeshStandardMaterial(o);disp.push(m);return m};
 const DS=THREE.DoubleSide;
 const F=v=>typeof v=='function'?v:()=>v;
 function geoOf(pos,uv,ix){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();disp.push(g);return g}
 function strip(a,b,y,mat,vs,filter){a=F(a);b=F(b);const pos=[],uv=[],ix=[];
  for(let i=0;i<=N;i++){const j=i%N,aa=a(j),bb=b(j);pos.push(PX[j]+NX[j]*aa,y,PZ[j]+NZ[j]*aa,PX[j]+NX[j]*bb,y,PZ[j]+NZ[j]*bb);uv.push(0,i*ds/vs,1,i*ds/vs)}
  for(let i=0;i<N;i++){if(filter&&!filter(i))continue;const q=i*2;ix.push(q,q+2,q+1,q+1,q+2,q+3)}
  const m=new THREE.Mesh(geoOf(pos,uv,ix),mat);m.receiveShadow=true;return add(m)}
 function wall(lat,h0,h1,mat,filter,us,vs){lat=F(lat);const pos=[],uv=[],ix=[];
  for(let i=0;i<=N;i++){const j=i%N,a=lat(j),x=PX[j]+NX[j]*a,z=PZ[j]+NZ[j]*a;pos.push(x,h0,z,x,h1,z);uv.push(i*ds/(us||4),0,i*ds/(us||4),vs||1)}
  for(let i=0;i<N;i++){if(filter&&!filter(i))continue;const q=i*2;ix.push(q,q+2,q+1,q+1,q+2,q+3)}
  const m=new THREE.Mesh(geoOf(pos,uv,ix),mat);m.castShadow=true;m.receiveShadow=true;return add(m)}

 /* sky: shader dome with sun glow and drifting clouds */
 const mkSky=(r)=>{const g=new THREE.SphereGeometry(r,32,16),col=[],p=g.attributes.position,ct=new THREE.Color(th.top),cb=new THREE.Color(th.bot),c=new THREE.Color();
  for(let i=0;i<p.count;i++){const t=Math.max(0,p.getY(i)/r);c.copy(cb).lerp(ct,Math.pow(t,.55));col.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));disp.push(g);
  const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false});disp.push(m);return new THREE.Mesh(g,m)};
 const sd=new THREE.Vector3(...th.sunDir).normalize();
 const CLD={day:.55,sunset:.5,desert:.16,alpine:.62,jungle:.72,dusk:.45,winter:.75,blossom:.5,plains:.48}[def.theme]||0;
 const lin=h=>new THREE.Color(h).convertSRGBToLinear();
 const skyU={top:{value:lin(th.top)},bot:{value:lin(th.bot)},sunC:{value:lin(def.theme=='sunset'?0xffb070:def.theme=='night'?0x000000:0xfff4dc)},cldC:{value:lin(th.bot).lerp(new THREE.Color(1,1,1),.72)},sunD:{value:sd.clone()},t:{value:0},cld:{value:CLD}};
 const skyM=new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,defines:{OCT:(opt.q==null?2:opt.q)==0?3:5},
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,bot,sunC,cldC,sunD;uniform float t,cld;varying vec3 vD;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<OCT;i++){v+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 b2=mix(bot,top,.22);vec3 c=mix(b2,top*.9,pow(y,.36));
 float s=max(dot(d,normalize(sunD)),0.);
 c+=sunC*(pow(s,6.)*.18+pow(s,48.)*.45)+sunC*smoothstep(.99955,.9998,s)*6.;
 c=mix(c,bot,pow(1.-y,14.)*.7);
 if(cld>0.&&d.y>0.){vec2 uv=d.xz/(d.y+.14)*1.3+vec2(t*.006,t*.002);float f=fbm(uv);float cov=smoothstep(1.02-cld*.6,1.2-cld*.42,f+.08);
  float sh=fbm(uv*2.1+3.1);vec3 cc=mix(cldC*.68,cldC,sh)+sunC*pow(s,5.)*.5;
  c=mix(c,cc,cov*smoothstep(0.,.1,d.y)*.9);}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`});disp.push(skyM);
 const skyGrp=add(new THREE.Group());const skyG=new THREE.SphereGeometry(6000,40,20);disp.push(skyG);const sky=new THREE.Mesh(skyG,skyM);skyGrp.add(sky);sky.renderOrder=-1;sky.frustumCulled=false;
 const sunM=new THREE.MeshBasicMaterial({color:def.theme=='night'?0xe8eeff:def.theme=='sunset'?0xffd08a:0xfffbe8,fog:false});disp.push(sunM);
 const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(def.theme=='sunset'?170:110,32),sunM);skyGrp.add(sunDisc);sunDisc.visible=def.theme=='night';sunDisc.position.copy(sd).multiplyScalar(5500);if(def.theme=='night')sunDisc.position.set(-2500,2600,-3000);sunDisc.lookAt(0,0,0);
 const envScene=new THREE.Scene();envScene.add(mkSky(50));{const s2=new THREE.Mesh(new THREE.CircleGeometry(3,16),sunM);s2.position.copy(sd).multiplyScalar(45);s2.lookAt(0,0,0);envScene.add(s2)}
 if(th.stars){const pts=[];for(let i=0;i<1600;i++){const a=Math.random()*Math.PI*2,e=Math.random()*.9+.05;pts.push(Math.cos(a)*Math.cos(e)*5000,Math.sin(e)*5000,Math.sin(a)*Math.cos(e)*5000)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));disp.push(g);const m=new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false});disp.push(m);skyGrp.add(new THREE.Points(g,m))}

 /* ground & surfaces */
 let EXT=0;for(let i=0;i<N;i+=4)EXT=Math.max(EXT,Math.abs(PX[i]),Math.abs(PZ[i]));const GS=Math.max(12000,(EXT+3500)*2);if(GS>12000)texGrass.repeat.set(GS/109,GS/109);
 const ground=add(new THREE.Mesh(new THREE.PlaneGeometry(GS,GS),mLam({map:texGrass})));ground.rotation.x=-Math.PI/2;ground.position.y=-.05;ground.receiveShadow=true;disp.push(ground.geometry);
 const inPitZ=i=>{const s=sg(i);return s>PIT.IN&&s<PIT.OUT};
 const lw=i=>{const s=sg(i),a=PIT.IN-40,b=PIT.OUT+40,o=-(HW+11),inn=-(HW+16.5);if(s<a-40||s>b+40)return o;if(s<a)return o+(inn-o)*((s-(a-40))/40);if(s>b)return inn+(o-inn)*((s-b)/40);return inn};
 strip(-HW-6,HW+6,.01,mLam({map:texRun,side:DS}),8);
 const pitOuter=i=>{const s=sg(i);if(s<PIT.IN+70)return-(HW+6)-10*Math.max(0,(s-PIT.IN)/70);if(s>PIT.OUT-70)return-(HW+16)+10*Math.max(0,(s-(PIT.OUT-70))/70);return-(HW+16)};
 strip(-(HW+1),pitOuter,.02,mLam({map:texPit,side:DS}),8,inPitZ);
 const roadM=mStd({map:texRoad,roughness:th.rain?.2:.86,metalness:th.rain?.15:0,side:DS,envMapIntensity:th.rain?1:.45});if(nrmRoad){roadM.normalMap=nrmRoad;roadM.normalScale.set(.55,.55)}if(th.rain)roadM.color.setScalar(.62);
 strip(-HW,HW,.025,roadM,14);
 const kerbF=i=>Math.abs(KS[i])>.0035;const km=mLam({map:texKerb,side:DS});
 strip(HW,HW+1.6,.04,km,4,kerbF);strip(-HW-1.6,-HW,.04,km,4,i=>kerbF(i)&&!inPitZ(i));
 // pit lane lines
 const pl=mLam({color:0xffffff,side:DS});strip(-(HW+3.7),-(HW+3.4),.03,pl,4,i=>{const s=sg(i);return s>PIT.IN+40&&s<PIT.OUT-40});
 const yl=mLam({color:0xffd400,side:DS});strip(-(HW+10.6),-(HW+10.35),.03,yl,4,i=>{const s=sg(i);return s>PIT.BOX0-8&&s<PIT.BOX0+PIT.BOXD*8});
 // walls & fences
 const wm=mLam({map:texWall,side:DS}),wmB=mLam({map:texWallB,side:DS}),fm=mLam({map:texFence,transparent:true,alphaTest:.3,side:DS});
 wall(HW+11,0,1.1,wm,null,30.9);wall(lw,0,1.1,wmB,i=>!(sg(i)>PIT.BOX0-30&&sg(i)<PIT.BOX0+PIT.BOXD*8+20),30.9);
 wall(HW+11,1.1,4.2,fm,null,3,1);wall(lw,1.1,4.2,fm,i=>!inPitZ(i),3,1);
 const pwm=mLam({color:0xd9dbe0,side:DS});const pwf=i=>{const s=sg(i);return s>PIT.W0&&s<PIT.W1};
 wall(-(HW+3.6),0,1.05,wmB,pwf,30.9);wall(-(HW+3.6),1.05,3.2,fm,pwf,3,1);

 /* THUNDER TUNNEL */
 if(tun){const TW=HW+6,TH=7,tf=i=>inTun(i);
  const conc=mStd({color:0x7c8189,roughness:.85,side:DS}),roof=mStd({color:0x3a3e45,roughness:.9,side:DS}),hill=mLam({color:th.grass,side:DS});
  wall(TW,0,TH,conc,tf);wall(-TW,0,TH,conc,tf);
  const rf=strip(-TW-.2,TW+.2,TH,roof,8,tf);rf.castShadow=true;
  const glowM=new THREE.MeshBasicMaterial({color:0x2fd0ff,side:DS});disp.push(glowM);wall(TW-.05,1.1,1.35,glowM,tf);wall(-TW+.05,1.1,1.35,glowM,tf);
  const glowR=new THREE.MeshBasicMaterial({color:0xe10600,side:DS});disp.push(glowR);wall(TW-.05,5.6,5.75,glowR,tf);wall(-TW+.05,5.6,5.75,glowR,tf);
  // grassy hill over the tunnel
  const hillStrip=(a,b,ya,yb)=>{const pos=[],uv=[],ix=[];for(let k=tun.a;k<=tun.b+1;k++){const j=((k%N)+N)%N;pos.push(PX[j]+NX[j]*a,ya,PZ[j]+NZ[j]*a,PX[j]+NX[j]*b,yb,PZ[j]+NZ[j]*b);uv.push(0,0,1,1)}
   for(let q=0;q<(tun.b-tun.a);q++){const o=q*2;ix.push(o,o+2,o+1,o+1,o+2,o+3)}const m=new THREE.Mesh(geoOf(pos,uv,ix),hill);m.receiveShadow=true;m.castShadow=true;add(m)};
  hillStrip(-TW-.3,TW+.3,TH+.4,TH+.4);hillStrip(TW+.3,HW+30,TH+.4,-.2);hillStrip(-TW-.3,-HW-30,TH+.4,-.2);
  // ceiling lights
  const lg=new THREE.BoxGeometry(2.2,.12,.5);disp.push(lg);const lm=new THREE.MeshBasicMaterial({color:0xffd59a});disp.push(lm);
  const nL=Math.floor((tun.b-tun.a)*ds/9)*2,lights=new THREE.InstancedMesh(lg,lm,nL),M=new THREE.Matrix4(),Q=new THREE.Quaternion();let c=0;
  for(let s=tun.a*ds+4;s<tun.b*ds-4&&c<nL;s+=9)for(const lat of [-3.2,3.2]){const i=((Math.floor(s/ds)%N)+N)%N;Q.setFromAxisAngle(new THREE.Vector3(0,1,0),-ANG[i]);M.compose(new THREE.Vector3(PX[i]+NX[i]*lat,TH-.1,PZ[i]+NZ[i]*lat),Q,new THREE.Vector3(1,1,1));lights.setMatrixAt(c++,M)}
  lights.count=c;add(lights);
  // portal arches with sponsor boards
  const ptex=T_(ctex(1024,128,(g,w,h)=>{g.fillStyle='#0e0e10';g.fillRect(0,0,w,h);g.fillStyle='#ffd400';g.font='italic 800 78px "Barlow Condensed",sans-serif';g.fillText('THUNDER TUNNEL',24,95);A.drawSponsor(g,A.SPONSORS[11],w-330,14,310,100)}));
  const pm=mLam({map:ptex,side:DS}),fm=mStd({color:0x2a2d33,metalness:.4});
  for(const [k,dir] of [[tun.a,-1],[tun.b,1]]){const i=((k%N)+N)%N,g=new THREE.Group();g.position.set(PX[i],0,PZ[i]);g.rotation.y=-ANG[i];
   const top=new THREE.Mesh(new THREE.BoxGeometry(1.6,3.2,TW*2+4),fm);top.position.y=TH+1.6;top.castShadow=true;g.add(top);disp.push(top.geometry);
   for(const z of [-(TW+1.2),TW+1.2]){const pl=new THREE.Mesh(new THREE.BoxGeometry(1.6,TH,1.6),fm);pl.position.set(0,TH/2,z);g.add(pl);disp.push(pl.geometry)}
   const sg2=new THREE.Mesh(new THREE.PlaneGeometry(TW*2+2,2.6),pm);sg2.position.set(dir*.82,TH+1.6,0);sg2.rotation.y=dir*Math.PI/2;g.add(sg2);disp.push(sg2.geometry);add(g)}}

 /* start line, grid, gantry */
 {const c=T_(ctex(128,32,(g)=>{for(let x=0;x<16;x++)for(let y=0;y<4;y++){g.fillStyle=(x+y)%2?'#111':'#fff';g.fillRect(x*8,y*8,8,8)}}));
  const m=add(new THREE.Mesh(new THREE.PlaneGeometry(2,HW*2),mLam({map:c})));m.rotation.x=-Math.PI/2;m.rotation.z=-ANG[0];m.position.set(PX[0],.045,PZ[0]);
  const gm=mLam({color:0xffffff});
  for(let k=0;k<8;k++){const s=L-6-k*8,i=Math.floor(s/ds)%N,lat=k%2?3.2:-3.2;
   for(const [w,h,dx,dz] of [[.3,2.4,2.6,0],[1.2,.18,2.6,1.1],[1.2,.18,2.6,-1.1]]){const b=add(new THREE.Mesh(new THREE.PlaneGeometry(dz?1.2:.25,dz?.18:2.4),gm));b.rotation.x=-Math.PI/2;b.rotation.z=-ANG[i];
    const along=dz?dx-.6:dx;b.position.set(PX[i]+NX[i]*(lat+dz)+Math.cos(ANG[i])*along,.045,PZ[i]+NZ[i]*(lat+dz)+Math.sin(ANG[i])*along)}}}
 const place=(o,i,lat,flip)=>{o.position.set(PX[i]+NX[i]*lat,0,PZ[i]+NZ[i]*lat);o.rotation.y=-ANG[i]+(flip?Math.PI:0);return add(o)};
 const lightMats=[];
 {const g=new THREE.Group(),mt=mStd({color:0x22252c,metalness:.6,roughness:.4});
  [-HW-2.5,HW+2.5].forEach(z=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.6,9,.6),mt);p.position.set(0,4.5,z);p.castShadow=true;g.add(p)});
  const bm=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.8,HW*2+5.6),mt);bm.position.y=9;g.add(bm);
  const sgn=new THREE.Mesh(new THREE.PlaneGeometry(HW*2+4,1.4),new THREE.MeshBasicMaterial({map:T_(ctex(512,48,(c,w,h)=>{c.fillStyle='#e10600';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='italic 800 34px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('APEX GP  ·  '+def.name.toUpperCase(),w/2,36)}))}));
  sgn.rotation.y=Math.PI/2;sgn.position.set(.61,9,0);g.add(sgn);
  const pod=new THREE.BoxGeometry(.5,1.5,.7),lamp=new THREE.SphereGeometry(.2,10,8);disp.push(pod,lamp);
  for(let k=0;k<5;k++){const z=(k-2)*1.4,b=new THREE.Mesh(pod,mt);b.position.set(-.7,7.6,z);g.add(b);
   const lm=mStd({color:0x330000,emissive:0xff1a00,emissiveIntensity:0});lightMats.push(lm);
   for(const y of [7.95,7.3]){const l=new THREE.Mesh(lamp,lm);l.position.set(-.95,y,z);g.add(l)}}
  place(g,0,0)}

 /* pit building with garages */
 const boxes=[];
 {const mid=PIT.BOX0+PIT.BOXD*3.5,i=idxOf(mid),len=PIT.BOXD*8+28;
  const b=new THREE.Group();
  // facade: concrete panels with vertical fins; glass floor with mullions and lit offices; LED strip under the roof
  const fac=T_(ctex(512,128,(g,w,h)=>{g.fillStyle='#e9ecef';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=64){const gr=g.createLinearGradient(x,0,x+64,0);gr.addColorStop(0,'#d7dbe0');gr.addColorStop(.5,'#f3f5f7');gr.addColorStop(1,'#d9dde2');g.fillStyle=gr;g.fillRect(x+2,0,60,h);g.fillStyle='#b9bec6';g.fillRect(x,0,2,h)}
   g.fillStyle='#c5cad1';g.fillRect(0,h-10,w,10);g.fillRect(0,0,w,6)}));fac.repeat.set(len/24,1);
  const glt=T_(ctex(512,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1d3550');gr.addColorStop(.55,'#0b1726');gr.addColorStop(1,'#132539');g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(let x=0;x<w;x+=32){if(Math.random()<.55){g.fillStyle=`rgba(255,${200+Math.random()*40|0},150,${.18+Math.random()*.3})`;g.fillRect(x+3,h*.55,26,h*.4)}}
   g.fillStyle='rgba(255,255,255,.18)';for(let k=0;k<6;k++){g.save();g.transform(1,0,-.6,1,0,0);g.fillRect(k*96+40,0,18,h);g.restore()}
   g.fillStyle='#8f969f';for(let x=0;x<w;x+=32)g.fillRect(x,0,3,h);g.fillRect(0,h/2-2,w,3)}));glt.repeat.set(len/16,1);
  const base=new THREE.Mesh(new THREE.BoxGeometry(len,6,16),mStd({map:fac,roughness:.7}));base.position.set(0,3,0);base.castShadow=base.receiveShadow=true;b.add(base);
  const glM=mStd({map:glt,metalness:.6,roughness:.12,emissive:0xffffff,emissiveMap:glt,emissiveIntensity:def.theme=='night'||def.theme=='dusk'?.9:.25});
  const gl=new THREE.Mesh(new THREE.BoxGeometry(len,3.2,16.4),glM);gl.position.y=7.6;b.add(gl);
  const led=new THREE.Mesh(new THREE.BoxGeometry(len+4,.14,.14),new THREE.MeshBasicMaterial({color:def.theme=='night'?0x40e0ff:0xffffff}));led.position.set(0,9.15,8.6);b.add(led);
  for(let k=0;k<6;k++){const ac=new THREE.Mesh(new THREE.BoxGeometry(3,1.2,2.4),mStd({color:0xb8bec6,roughness:.6}));ac.position.set(-len/2+8+k*(len-16)/5,10.4,-3+(k%2)*3);ac.castShadow=true;b.add(ac)}
  for(let x=-len/2;x<=len/2;x+=8){const fin=new THREE.Mesh(new THREE.BoxGeometry(.35,3.3,.6),mStd({color:0xdfe3e8,roughness:.5}));fin.position.set(x,7.6,8.35);b.add(fin)}
  const roof=new THREE.Mesh(new THREE.BoxGeometry(len+4,.6,19),mStd({color:0xdfe3e8}));roof.position.set(0,9.5,-1);roof.castShadow=true;b.add(roof);
  b.position.set(PX[i]+NX[i]*(PIT.GAR-8.05),0,PZ[i]+NZ[i]*(PIT.GAR-8.05));b.rotation.y=-ANG[i];add(b);
  const dark=mLam({color:0x15171c});
  (A.TEAMS||[]).forEach((tm,k)=>{const s=PIT.BOX0+k*PIT.BOXD,j=idxOf(s);boxes.push({s,i:j});
   const p=new THREE.Mesh(new THREE.PlaneGeometry(PIT.BOXD-1.6,4.6),dark);p.position.set(PX[j]+NX[j]*(PIT.GAR-.02),2.35,PZ[j]+NZ[j]*(PIT.GAR-.02));p.rotation.y=-ANG[j];add(p);
   const sgM=new THREE.MeshBasicMaterial({map:T_(ctex(256,48,(c,w,h)=>{c.fillStyle='#'+tm.c.toString(16).padStart(6,'0');c.fillRect(0,0,w,h);c.fillStyle='#'+tm.a.toString(16).padStart(6,'0');c.font='700 26px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText(tm.n.toUpperCase(),w/2,33)}))});disp.push(sgM);
   const sgn=new THREE.Mesh(new THREE.PlaneGeometry(PIT.BOXD-1.6,1.1),sgM);sgn.position.set(PX[j]+NX[j]*(PIT.GAR-.01),5.3,PZ[j]+NZ[j]*(PIT.GAR-.01));sgn.rotation.y=-ANG[j];add(sgn);
   const bx=new THREE.Mesh(new THREE.PlaneGeometry(7,3.2),new THREE.MeshBasicMaterial({color:tm.c,transparent:true,opacity:.35}));bx.rotation.x=-Math.PI/2;bx.rotation.z=-ANG[j];bx.position.set(PX[j]+NX[j]*PIT.PLB,.035,PZ[j]+NZ[j]*PIT.PLB);add(bx)})}

 /* grandstands + crowd */
 const people=[],stands=[],flags=[];
 const flagG=new THREE.PlaneGeometry(1.5,.95,6,1);flagG.translate(.75,-.47,0);const poleG=new THREE.CylinderGeometry(.03,.03,2.6,5);poleG.translate(0,1.3,0);disp.push(flagG,poleG);
 const poleM=mLam({color:0xdddddd}),flagMs=(A.TEAMS||[]).map(t=>mLam({color:t.c,side:DS}));
 function flag(x,y,z,m,sp,amp){const g=new THREE.Group();g.position.set(x,y,z);const p=new THREE.Mesh(poleG,poleM);g.add(p);const pv=new THREE.Group();pv.position.y=2.6;const f=new THREE.Mesh(flagG,m);pv.add(f);g.add(pv);add(g);flags.push({g:pv,ph:Math.random()*6,sp:sp||3,amp:amp||.6})}
 const shirt=[0xe10600,0xffffff,0xffd400,0x1d56d6,0x0b7d4f,0xff8a00,0x222222,0xff5d73,0x12a39a,0x9b59b6];
 const skin=[0xf1c9a5,0xd9a27b,0xa86b45,0x7a4a2e,0xf7dcc4];
 const stM=mStd({color:0xa8adb5,roughness:.9}),rfM=mStd({color:def.theme=='night'?0x30343d:0xf4f5f7,roughness:.5}),seatM=mLam({color:0x2550a8}),seatM2=mLam({color:0xd8dde4});
 function stand(s,side,len,label){const i=idxOf(s),off=HW+14,nx=NX[i]*side,nz=NZ[i]*side,tx=Math.cos(ANG[i]),tz=Math.sin(ANG[i]);
  const ox=PX[i]+nx*off,oz=PZ[i]+nz*off;
  for(const [a,b] of [[-len/2,0],[len/2,0],[-len/2,12],[len/2,12],[0,6]]){if(!clear(ox+tx*a+nx*b,oz+tz*a+nz*b,HW+12,i))return false}
  const g=new THREE.Group();const rows=8;
  for(let r=0;r<rows;r++){const top=.7+r*.6,st=new THREE.Mesh(new THREE.BoxGeometry(len,top,1.15),stM);st.position.set(0,top/2,1+r*1.15);st.castShadow=st.receiveShadow=true;g.add(st);
   const seat=new THREE.Mesh(new THREE.BoxGeometry(len,.12,.5),r%3==2?seatM2:seatM);seat.position.set(0,top+.06,1+r*1.15+.2);g.add(seat)}
  const back=new THREE.Mesh(new THREE.BoxGeometry(len,6.5,.4),stM);back.position.set(0,3.25,1+rows*1.15);g.add(back);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(len+2,.35,rows*1.15+3),rfM);roof.position.set(0,9.6,rows*1.15/2+.2);roof.rotation.x=-.06;roof.castShadow=true;g.add(roof);
  {const fm=mLam({map:T_(A.sponsorTex(9+stands.length,1024,96)),side:DS});const fa=new THREE.Mesh(new THREE.PlaneGeometry(len+2,2.2),fm);fa.position.set(0,8.6,-.15);fa.rotation.y=Math.PI;g.add(fa);disp.push(fa.geometry)}
  for(const x of [-len/2,0,len/2]){const p=new THREE.Mesh(new THREE.BoxGeometry(.4,9.6,.4),stM);p.position.set(x,4.8,1+rows*1.15);g.add(p)}
  // cantilever roof trusses and a light strip under the roof edge
  const tM=mStd({color:0x7d8590,metalness:.6,roughness:.4}),nT=Math.max(3,Math.round(len/8));
  for(let k=0;k<=nT;k++){const x=-len/2+k*len/nT,d=rows*1.15+2.5;const bm=new THREE.Mesh(new THREE.BoxGeometry(.22,.5,d),tM);bm.position.set(x,9.95,rows*1.15/2+.2);bm.rotation.x=-.06;g.add(bm);
   const br=new THREE.Mesh(new THREE.BoxGeometry(.14,.14,Math.hypot(d*.55,3.2)),tM);br.position.set(x,8.2,1+rows*1.15-d*.27);br.rotation.x=Math.atan2(3.2,d*.55);g.add(br)}
  const lst=new THREE.Mesh(new THREE.BoxGeometry(len,.1,.1),new THREE.MeshBasicMaterial({color:0xfff3d6}));lst.position.set(0,9.35,-.9);g.add(lst);
  g.position.set(ox,0,oz);g.rotation.y=-ANG[i]+(side<0?Math.PI:0);add(g);
  const si=stands.length,from=people.length;
  for(let r=0;r<rows;r++)for(let x=-len/2+.5;x<len/2-.3;x+=.62){if(Math.random()<.1)continue;const lz=1+r*1.15+.15,y=.7+r*.6+.12;
   people.push([ox+tx*x+nx*lz,y,oz+tz*x+nz*lz,si])}
  const sz=1+3*1.15+.25;stands.push({x:ox+nx*5,z:oz+nz*5,from,to:people.length,seat:{x:ox+nx*sz+tx*(len*.15),y:.7+3*.6+1.25,z:oz+nz*sz+tz*(len*.15),lx:PX[i],lz:PZ[i],name:label||'Grandstand',big:1,s}});
  for(let k=0;k<4&&flagMs.length;k++){const x=-len/2+4+Math.random()*(len-8),r=Math.floor(Math.random()*rows),lz=1+r*1.15+.3;flag(ox+tx*x+nx*lz,.7+r*.6,oz+tz*x+nz*lz,flagMs[(Math.random()*flagMs.length)|0],3+Math.random()*2,.7)}
  return true}
 for(const s of [-130,-75,-20,60,115])stand(s,1,48,'Main straight grandstand');
 const big=[...corners].sort((a,b)=>Math.abs(b.k)-Math.abs(a.k));let cs=0;
 for(const c of big){if(cs>=4)break;const side=c.k>0?-1:1,s=c.s-25;if(Math.abs(sg(idxOf(s)))<PIT.OUT+60)continue;if(stand(s,side,40,'Turn '+c.n+' grandstand'))cs++}
 // spectator banks on grass
 for(const c of corners){if(Math.random()<.35)continue;const side=c.k>0?-1:1,si=stands.length,from=people.length;let cx=0,cz=0,n=0;
  for(let k=0;k<160;k++){const s=c.s-50+Math.random()*100,i=idxOf(s),lat=side*(HW+20+Math.random()*9),x=PX[i]+NX[i]*lat,z=PZ[i]+NZ[i]*lat;if(Math.abs(sg(i))<PIT.OUT+40)continue;if(!clear(x,z,HW+18,i))continue;people.push([x,-.05,z,si]);cx+=x;cz+=z;n++}
  if(n){const ci=c.i;stands.push({x:cx/n,z:cz/n,from,to:people.length,seat:{x:cx/n,y:1.65,z:cz/n,lx:PX[ci],lz:PZ[ci],name:'Turn '+c.n+' spectator bank',s:c.s}})}}
 /* VIP: Paddock Club on the pit building + Sky Tower at the biggest corner */
 {const glass=mStd({color:0x9fc4dd,transparent:true,opacity:.26,metalness:.6,roughness:.05,depthWrite:false,side:DS}),white=mStd({color:0xf4f5f7,roughness:.5}),dark=mStd({color:0x23262d,metalness:.4});
  const vipCols=[0x15161b,0x1f2a44,0xf2f2f2,0x2b2b2b,0x6b1d2a,0xd4a640];
  const mid=PIT.BOX0+PIT.BOXD*3.5,i=idxOf(mid),len=PIT.BOXD*8+28,g=new THREE.Group();
  g.position.set(PX[i]+NX[i]*(PIT.GAR-8.05),0,PZ[i]+NZ[i]*(PIT.GAR-8.05));g.rotation.y=-ANG[i];add(g);
  const B=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=m!==glass;o.receiveShadow=true;g.add(o);disp.push(o.geometry);return o};
  B(len-6,.4,16,0,10,3,white);B(len-10,4.4,10,0,12.4,0,glass);B(len-4,.4,15.5,0,14.8,2.6,white);B(len-6,1.1,.08,0,10.75,10.9,glass);
  for(let x=-len/2+4;x<=len/2-4;x+=12)B(.3,4.4,.3,x,12.4,10.2,dark);
  const fasc=new THREE.Mesh(new THREE.PlaneGeometry(len-8,1.6),mLam({map:T_(ctex(1024,64,(c,w,h)=>{c.fillStyle='#0e0e10';c.fillRect(0,0,w,h);c.fillStyle='#d4a640';c.font='italic 800 44px "Barlow Condensed",sans-serif';c.fillText('VIP PADDOCK CLUB',24,48);A.drawSponsor(c,A.SPONSORS[3],w-260,6,250,52)}))}));
  fasc.position.set(0,15.8,10.35);g.add(fasc);disp.push(fasc.geometry);
  g.updateMatrixWorld(true);const si=stands.length,from=people.length,v=new THREE.Vector3();
  const SX=-len/2+4+12*Math.round((len/2+len*.12)/12)-6;
  for(let x=-len/2+5;x<len/2-5;x+=1.3){if(Math.random()<.35||Math.abs(x-SX)<3)continue;v.set(x,10.2,8.4+Math.random()*1.8);g.localToWorld(v);people.push([v.x,v.y,v.z,si,vipCols[(Math.random()*vipCols.length)|0]])}
  const sp=new THREE.Vector3(SX,11.85,10.55);g.localToWorld(sp);const j=idxOf(mid+SX);
  stands.push({x:sp.x,z:sp.z,from,to:people.length,seat:{x:sp.x,y:sp.y,z:sp.z,lx:PX[j],lz:PZ[j],name:'VIP Paddock Club · 12 m up',vip:1,s:mid+SX}});
  // Sky Tower
  const big2=[...corners].sort((a,b)=>Math.abs(b.k)-Math.abs(a.k));
  for(const c of big2){const side=c.k>0?-1:1,ci=c.i,tx=PX[ci]+NX[ci]*side*(HW+36),tz=PZ[ci]+NZ[ci]*side*(HW+36);if(Math.abs(sg(ci))<PIT.OUT+60||!clear(tx,tz,HW+22,ci))continue;
   const t=new THREE.Group();t.position.set(tx,0,tz);add(t);const C=(r1,r2,h,y,m,open)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,40,1,!!open),m);o.position.y=y;o.castShadow=m!==glass;t.add(o);disp.push(o.geometry);return o};
   C(1.6,2.4,40,20,white);C(8,8,.6,40,white);C(8,8,4.4,42.5,glass,1);C(8.6,8.6,.5,44.9,dark);C(3,1.6,3,38.2,white);
   const bt=T_(A.sponsorTex(17,512,96));bt.repeat.set(4,1);C(8.65,8.65,1.6,45.9,mLam({map:bt}),1);
   const lm=new THREE.MeshBasicMaterial({color:0xfff2c0});disp.push(lm);for(let k=0;k<16;k++){const a=k/16*6.283,l=new THREE.Mesh(new THREE.SphereGeometry(.18,6,4),lm);l.position.set(Math.cos(a)*8.7,44.6,Math.sin(a)*8.7);t.add(l);disp.push(l.geometry)}
   const dx=PX[ci]-tx,dz=PZ[ci]-tz,dl=Math.hypot(dx,dz),ux=dx/dl,uz=dz/dl,si2=stands.length,f2=people.length;
   for(let k=0;k<22;k++){const a=k/22*6.283;if(Math.cos(a)*ux+Math.sin(a)*uz>.92)continue;people.push([tx+Math.cos(a)*6.4,40.3,tz+Math.sin(a)*6.4,si2,vipCols[k%vipCols.length]])}
   stands.push({x:tx,z:tz,from:f2,to:people.length,seat:{x:tx+ux*6.9,y:42.2,z:tz+uz*6.9,lx:PX[ci],lz:PZ[ci],name:'VIP Sky Tower · 42 m up',vip:1,free:1,s:c.s}});break}}
 /* SKY SEAT: a 120 m tower in the middle of the infield, the circuit runs all around it */
 let skyPos=null,skyPod=null,skyBeacon=null;
 {let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(let i=0;i<N;i++){a0=Math.min(a0,PX[i]);a1=Math.max(a1,PX[i]);b0=Math.min(b0,PZ[i]);b1=Math.max(b1,PZ[i])}
  const inside=(x,z)=>{let c=false;for(let i=0,j=N-1;i<N;j=i++){if(((PZ[i]>z)!=(PZ[j]>z))&&(x<(PX[j]-PX[i])*(z-PZ[i])/(PZ[j]-PZ[i])+PX[i]))c=!c}return c};
  const md=(x,z)=>{let m=1e9;for(let i=0;i<N;i+=4){const d=Math.hypot(x-PX[i],z-PZ[i]);if(d<m)m=d}return m};
  // coarse search scaled to the track size, then a fine search around the best spot (keeps huge custom tracks fast)
  let best=null,bd=0;const STP=Math.max(18,Math.sqrt((a1-a0)*(b1-b0)/2500));
  const tryAt=(x,z)=>{if(!inside(x,z))return;let d=md(x,z);for(const st of stands){if(Math.hypot(x-st.x,z-st.z)<45)d=Math.min(d,20)}if(d>bd){bd=d;best=[x,z]}};
  for(let x=a0;x<=a1;x+=STP)for(let z=b0;z<=b1;z+=STP)tryAt(x,z);
  if(best&&STP>18){const[bx,bz]=best;for(let x=bx-STP;x<=bx+STP;x+=18)for(let z=bz-STP;z<=bz+STP;z+=18)tryAt(x,z)}
  if(best&&bd>HW+22){const [x,z]=best;skyPos=best;const t=new THREE.Group();t.position.set(x,0,z);add(t);
   const W=mStd({color:0xf4f5f7,roughness:.45}),R=mStd({color:0xe10600,roughness:.4}),D=mStd({color:0x23262d,metalness:.5}),GL=mStd({color:0xa9d2ec,transparent:true,opacity:.3,metalness:.6,roughness:.05,depthWrite:false,side:DS});
   const C=(r1,r2,h,y,m,open,seg)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg||32,1,!!open),m);o.position.y=y;o.castShadow=m!==GL;t.add(o);disp.push(o.geometry);return o};
   const plaza=new THREE.Mesh(new THREE.CircleGeometry(16,40),mStd({color:0xc9ccd2,roughness:.9}));plaza.rotation.x=-Math.PI/2;plaza.position.y=.03;t.add(plaza);disp.push(plaza.geometry);
   C(5.5,7,3,1.5,D);C(2.4,4.6,118,60,W);
   for(let y=20;y<118;y+=20){const r=new THREE.Mesh(new THREE.TorusGeometry(2.4+(118-y)/118*2.2,.35,8,32),R);r.rotation.x=Math.PI/2;r.position.y=y;t.add(r);disp.push(r.geometry)}
   const bt=T_(A.sponsorTex(A.TRACK_SP[Math.max(0,A.TRACKS.indexOf(def))%A.TRACK_SP.length],512,96));bt.repeat.set(3,1);C(3.4,3.4,3.2,114,mLam({map:bt}),1);
   skyPod=new THREE.Group();skyPod.position.y=119;t.add(skyPod);
   const P=(geo,m,y,rx)=>{const o=new THREE.Mesh(geo,m);o.position.y=y||0;if(rx)o.rotation.x=rx;skyPod.add(o);disp.push(geo);return o};
   P(new THREE.CylinderGeometry(6.5,6.5,.25,40),GL,.6);P(new THREE.CylinderGeometry(4,2.4,1.2,24,1,true),W,-.2);P(new THREE.CylinderGeometry(6.6,6.6,1.15,40,1,true),GL,1.4);P(new THREE.TorusGeometry(6.6,.08,6,48),D,2,Math.PI/2);
   P(new THREE.TorusGeometry(6.5,.16,8,48),R,.75,Math.PI/2);
   const bm=new THREE.MeshBasicMaterial({color:0xff2020});disp.push(bm);skyBeacon=bm;
   for(let k=0;k<4;k++){const a=k*Math.PI/2+.785,m=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,3,6),D);m.position.set(Math.cos(a)*6.3,2.3,Math.sin(a)*6.3);skyPod.add(m);const b=new THREE.Mesh(new THREE.SphereGeometry(.28,8,6),bm);b.position.set(Math.cos(a)*6.3,3.9,Math.sin(a)*6.3);skyPod.add(b);disp.push(m.geometry,b.geometry)}
   let ni=0,nd=1e9;for(let i=0;i<N;i+=2){const d=Math.hypot(x-PX[i],z-PZ[i]);if(d<nd){nd=d;ni=i}}
   stands.push({x,z,from:people.length,to:people.length,seat:{x,y:121.3,z,lx:PX[ni],lz:PZ[ni],name:'☁ Sky Seat · 120 m up in the middle of the circuit',vip:1,free:1,sky:1,s:ni*ds}})}}
 let crowd=null;
 const Q=opt.q==null?2:opt.q;if(Q<2&&people.length){const keep=Q?.72:.42;for(let k=people.length-1;k>=0;k--)if(Math.random()>keep)people.splice(k,1)}
 let cfr=0;
 if(people.length){const n=people.length;
  const bg=new THREE.LatheGeometry([[0,0],[.15,0],[.17,.18],[.19,.4],[.23,.5],[.21,.58],[.1,.63],[.05,.66]].map(p=>new THREE.Vector2(p[0],p[1])),7);bg.scale(1,1,.68);const hg=new THREE.SphereGeometry(.12,8,6);hg.scale(1,1.12,1);hg.translate(0,.79,0);disp.push(bg,hg);
  const bm=mLam({}),hm=mLam({});const body=new THREE.InstancedMesh(bg,bm,n),head=new THREE.InstancedMesh(hg,hm,n);
  const m=new THREE.Matrix4(),col=new THREE.Color(),base=new Float32Array(n),ph=new Float32Array(n),si=new Uint16Array(n);
  people.forEach((p,k)=>{m.makeTranslation(p[0],p[1],p[2]);body.setMatrixAt(k,m);head.setMatrixAt(k,m);base[k]=p[1];ph[k]=Math.random()*6.28;si[k]=p[3];
   body.setColorAt(k,col.setHex(p[4]!=null?p[4]:shirt[(Math.random()*shirt.length)|0]));head.setColorAt(k,col.setHex(skin[(Math.random()*skin.length)|0]))});
  body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);head.instanceMatrix.setUsage(THREE.DynamicDrawUsage);add(body);add(head);
  crowd={body,head,base,ph,si,n}}
 const exc=new Float32Array(stands.length);
 function crowdUpdate(t,cars,dt){for(const tb of turbines)tb.rot.rotation.x=t*tb.sp;if(skyPod){skyPod.rotation.y=t*.04;skyBeacon.color.setHex(((t*1.2)|0)%2?0xff2020:0x400000)}{const r=Math.max(mxx-mnx,mxz-mnz)*.42+120,a=t*.018;blimp.position.set(cx+Math.cos(a)*r,170+Math.sin(t*.2)*6,cz+Math.sin(a)*r);blimp.rotation.y=-a-Math.PI/2;blimp.rotation.z=Math.sin(t*.3)*.03}for(const f of flags){f.g.rotation.y=Math.sin(t*f.sp+f.ph)*f.amp;f.g.rotation.z=Math.sin(t*f.sp*.7+f.ph)*.15}
  if(!crowd)return 0;let mx=0;const skip=Q==0?(cfr++%3):Q==1?(cfr++%2):0;
  stands.forEach((s,k)=>{let d=1e9;for(const c of cars){const q=Math.hypot(c.x-s.x,c.z-s.z);if(q<d)d=q}const e=Math.max(0,1-d/170);exc[k]+=(e-exc[k])*Math.min(1,dt*3);if(exc[k]>mx)mx=exc[k]});
  if(skip){stands.forEach((s,k)=>{if(exc[k]>mx)mx=exc[k]});return mx}
  const a1=crowd.body.instanceMatrix.array,a2=crowd.head.instanceMatrix.array;
  for(let k=0;k<crowd.n;k++){const e=exc[crowd.si[k]],y=crowd.base[k]+Math.max(0,Math.sin(t*(7+e*4)+crowd.ph[k]))*(.03+e*.32);a1[k*16+13]=y;a2[k*16+13]=y}
  crowd.body.instanceMatrix.needsUpdate=true;crowd.head.instanceMatrix.needsUpdate=true;return mx}

 /* TV cameras */
 const cams=[];if(tun)for(let k=tun.a+20;k<tun.b-10;k+=60){const i=((k%N)+N)%N;cams.push({x:PX[i]+NX[i]*2,y:5.6,z:PZ[i]+NZ[i]*2,s:i*ds})}
 for(let s=0;s<L;s+=115){const i=idxOf(s);if(inTun(i))continue;let side=KS[(i+20)%N]>0?-1:1;let lat=side*(HW+16);let x=PX[i]+NX[i]*lat,z=PZ[i]+NZ[i]*lat;
  if(!clear(x,z,HW+13,i)){side=-side;lat=side*(HW+16);x=PX[i]+NX[i]*lat;z=PZ[i]+NZ[i]*lat}cams.push({x,y:5+Math.random()*7,z,s})}

 /* sponsor billboards + bridge */
 {const legG=new THREE.BoxGeometry(.25,3,.25);legG.translate(0,1.5,0);const bkG=new THREE.BoxGeometry(10.4,3.6,.3);disp.push(legG,bkG);const lgM=mStd({color:0x2a2d33,metalness:.5}),sm=A.SPONSORS.map((_,k)=>{const m=mLam({map:T_(A.sponsorTex((k*7+3)%A.SPONSORS.length,512,160)),side:DS});return m});
  let n=0;const spots=corners.map(c=>({s:c.s+40,side:c.k>0?-1:1}));for(let s=150;s<L-150;s+=260)spots.push({s,side:(Math.round(s)%2)?1:-1});
  for(const sp of spots){const i=idxOf(sp.s),lat=sp.side*(HW+14),x=PX[i]+NX[i]*lat,z=PZ[i]+NZ[i]*lat;if(Math.abs(sg(i))<PIT.OUT+60||!clear(x,z,HW+12,i))continue;
   const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=sp.side>0?Math.PI-ANG[i]:-ANG[i];
   for(const lx of [-4,4]){const l=new THREE.Mesh(legG,lgM);l.position.x=lx;g.add(l)}const bk=new THREE.Mesh(bkG,lgM);bk.position.set(0,4.6,-.2);bk.castShadow=true;g.add(bk);
   const f=new THREE.Mesh(new THREE.PlaneGeometry(10,3.2),sm[n%sm.length]);f.position.set(0,4.6,0);g.add(f);disp.push(f.geometry);add(g);n++}
  let bs=-1;for(let i=0;i<N;i+=5){const s=sg(i);if(Math.abs(s)<PIT.OUT+200)continue;let ok=true;for(let d=-30;d<=30;d+=3)if(Math.abs(KS[(i+d+N)%N])>.0012){ok=false;break}if(ok&&clear(PX[i]+NX[i]*(HW+4),PZ[i]+NZ[i]*(HW+4),HW+2,i)&&clear(PX[i]-NX[i]*(HW+4),PZ[i]-NZ[i]*(HW+4),HW+2,i)){bs=i;break}}
  if(bs>=0){const i=bs,g=new THREE.Group(),tw=new THREE.BoxGeometry(1,8,1),W=HW*2+8;disp.push(tw);for(const z of [-W/2,W/2]){const t=new THREE.Mesh(tw,lgM);t.position.set(0,4,z);t.castShadow=true;g.add(t)}
   const bm=new THREE.Mesh(new THREE.BoxGeometry(1.2,2,W+1),lgM);bm.position.y=8.6;bm.castShadow=true;g.add(bm);disp.push(bm.geometry);
   const tx=T_(A.sponsorTex((n+4)%A.SPONSORS.length,1024,160));tx.wrapS=THREE.RepeatWrapping;tx.repeat.set(2,1);const bmM=mLam({map:tx});
   for(const sx of [.62,-.62]){const f=new THREE.Mesh(new THREE.PlaneGeometry(W+1,1.9),bmM);f.position.set(sx,8.6,0);f.rotation.y=sx>0?Math.PI/2:-Math.PI/2;g.add(f);disp.push(f.geometry)}
   g.position.set(PX[i],0,PZ[i]);g.rotation.y=-ANG[i];add(g)}}

 /* logos painted on the run-off at corners */
 {let k=0;for(const c of corners){const side=c.k>0?-1:1,i=idxOf(c.s-20),lat=side*(HW+3.8);if(Math.abs(sg(i))<PIT.OUT+40)continue;
  const m=mLam({map:T_(A.sponsorTex((k*5+2)%A.SPONSORS.length,512,128)),transparent:true,opacity:.85,polygonOffset:true,polygonOffsetFactor:-2});
  const p=new THREE.Mesh(new THREE.PlaneGeometry(9,2.3),m);p.rotation.x=-Math.PI/2;p.rotation.z=-ANG[i]+(side>0?Math.PI:0);p.position.set(PX[i]+NX[i]*lat,.03,PZ[i]+NZ[i]*lat);add(p);disp.push(p.geometry);k++}}
 /* sponsor blimp */
 const blimp=new THREE.Group();{const env=new THREE.Mesh(new THREE.SphereGeometry(1,28,16),mStd({color:0xf2f4f7,roughness:.5}));env.scale.set(34,9,9);env.castShadow=true;blimp.add(env);disp.push(env.geometry);
  const bsp=A.TRACK_SP[Math.max(0,A.TRACKS.indexOf(def))%A.TRACK_SP.length];const lm=mLam({map:T_(A.sponsorTex(bsp,1024,256)),side:DS});
  for(const z of [9.05,-9.05]){const p=new THREE.Mesh(new THREE.PlaneGeometry(36,8.5),lm);p.position.z=z*.98;if(z<0)p.rotation.y=Math.PI;p.scale.set(.82,.82,1);blimp.add(p);disp.push(p.geometry)}
  const gon=new THREE.Mesh(new THREE.BoxGeometry(8,2.4,3),mStd({color:0x30343c}));gon.position.y=-9.6;blimp.add(gon);disp.push(gon.geometry);
  const finG=new THREE.BoxGeometry(6,6,.4);disp.push(finG);for(const r of [0,Math.PI/2,Math.PI,-Math.PI/2]){const f=new THREE.Mesh(finG,mStd({color:0xe10600}));f.position.x=-30;f.rotation.x=r;f.translateY(6);blimp.add(f)}
  add(blimp)}
 const blimpR=0;
 /* marshal posts + chequered flag */
 {const boothG=new THREE.BoxGeometry(1.6,2.2,1.6);boothG.translate(0,1.1,0);const mG=new THREE.CylinderGeometry(.2,.24,1.5,8);mG.translate(0,.75,0);const hG=new THREE.SphereGeometry(.17,8,6);hG.translate(0,1.68,0);disp.push(boothG,mG,hG);
  const bM=mLam({color:0xf2f2f2}),oM=mLam({color:0xff7a00}),gM=mLam({color:0x18a84a,side:DS}),yM=mLam({color:0xffd400,side:DS});
  for(const c of corners){const side=c.k>0?-1:1,i=idxOf(c.s+30),lat=side*(HW+12.6),x=PX[i]+NX[i]*lat,z=PZ[i]+NZ[i]*lat;if(Math.abs(sg(i))<PIT.OUT+40||!clear(x,z,HW+11,i))continue;
   const b=new THREE.Mesh(boothG,bM);b.position.set(x,0,z);b.rotation.y=-ANG[i];add(b);const mx=x+NX[i]*side*-1.3,mz=z+NZ[i]*side*-1.3;
   const m=new THREE.Mesh(mG,oM);m.position.set(mx,0,mz);add(m);const h=new THREE.Mesh(hG,mLam({color:0xffffff}));h.position.set(mx,0,mz);add(h);
   const g=new THREE.Group();g.position.set(mx,1.45,mz);const p=new THREE.Mesh(poleG,poleM);p.scale.y=.5;g.add(p);const pv=new THREE.Group();pv.position.y=1.3;pv.add(new THREE.Mesh(flagG,Math.random()<.5?gM:yM));pv.scale.setScalar(.75);g.add(pv);g.rotation.z=.3*side;add(g);flags.push({g:pv,ph:Math.random()*6,sp:5,amp:.9})}}
 let cheq=null;
 {const i=idxOf(-1),lat=-(HW+3.6),x=PX[i]+NX[i]*lat,z=PZ[i]+NZ[i]*lat;
  const plat=new THREE.Mesh(new THREE.BoxGeometry(2.4,.3,2.4),mStd({color:0x30343c}));plat.position.set(x,3.3,z);disp.push(plat.geometry);add(plat);
  const m=new THREE.Mesh(new THREE.CylinderGeometry(.22,.26,1.6,8),mLam({color:0xffffff}));m.position.set(x,4.25,z);disp.push(m.geometry);add(m);
  const tex=T_(ctex(64,48,g=>{for(let a=0;a<8;a++)for(let b=0;b<6;b++){g.fillStyle=(a+b)%2?'#111':'#fff';g.fillRect(a*8,b*8,8,8)}}));
  const fg=new THREE.PlaneGeometry(2,1.3,14,6);fg.translate(1,-.65,0);disp.push(fg);const base=Float32Array.from(fg.attributes.position.array);
  const pv=new THREE.Group();pv.position.set(x,5.1,z);pv.rotation.y=-ANG[i]+Math.PI/2;const f=new THREE.Mesh(fg,mLam({map:tex,side:DS}));pv.add(f);add(pv);pv.visible=false;cheq={pv,geo:fg,base}}

 /* scenery */
 let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;for(let i=0;i<N;i++){mnx=Math.min(mnx,PX[i]);mxx=Math.max(mxx,PX[i]);mnz=Math.min(mnz,PZ[i]);mxz=Math.max(mxz,PZ[i])}
 const cx=(mnx+mxx)/2,cz=(mnz+mxz)/2;
 const seaZ=mnz-190,SW=Math.max(14000,mxx-mnx+8000),MR=Math.max(2200,Math.hypot(mxx-mnx,mxz-mnz)/2+1300);
 if(th.sea){const sea=add(new THREE.Mesh(new THREE.PlaneGeometry(SW,5000),mStd({color:0x2a5f8a,roughness:.12,metalness:.2})));sea.rotation.x=-Math.PI/2;sea.position.set(cx,-.02,seaZ-2500);disp.push(sea.geometry);
  const sand=add(new THREE.Mesh(new THREE.PlaneGeometry(SW,70),mLam({color:0xe2cfa4})));sand.rotation.x=-Math.PI/2;sand.position.set(cx,-.03,seaZ+30);disp.push(sand.geometry);
  const hull=new THREE.BoxGeometry(14,2,4),mast=new THREE.CylinderGeometry(.15,.15,16,5),wm2=mLam({color:0xffffff});disp.push(hull,mast);
  for(let k=0;k<14;k++){const g=new THREE.Group(),h=new THREE.Mesh(hull,wm2);h.position.y=.6;g.add(h);const m=new THREE.Mesh(mast,wm2);m.position.y=8;g.add(m);g.position.set(cx-900+Math.random()*1800,0,seaZ-80-Math.random()*600);g.rotation.y=Math.random()*3;add(g)}}
 let lake=null;
 if(th.lake){for(const [x,z] of [[mxx+420,cz],[mnx-420,cz],[cx,mxz+420],[cx,mnz-420]]){if(clearAll(x,z,330)){lake=[x,z,300];break}}
  if(lake){const lm=add(new THREE.Mesh(new THREE.CircleGeometry(lake[2],48),mStd({color:0x2d6f9e,roughness:.06,metalness:.3})));lm.rotation.x=-Math.PI/2;lm.position.set(lake[0],-.02,lake[1]);disp.push(lm.geometry)}}
 if(th.trees){const kind=th.trees,want=Math.round((th.treeN?th.treeN:kind==6?900:kind==5?1400:kind==3?420:950)*((opt.q==null?2:opt.q)==0?.45:(opt.q==1?.75:1))),pts=[];
  for(let a=0;a<4200&&pts.length<want;a++){const x=mnx-350+Math.random()*(mxx-mnx+700),z=mnz-350+Math.random()*(mxz-mnz+700);if(th.sea&&z<seaZ+80)continue;
   if(lake&&Math.hypot(x-lake[0],z-lake[1])<lake[2]+15)continue;if(skyPos&&Math.hypot(x-skyPos[0],z-skyPos[1])<24)continue;if(clearAll(x,z,kind==5?32:36))pts.push([x,z,(kind==5?9:6)+Math.random()*(kind==5?14:10)])}
  const LQ=(opt.q==null?2:opt.q)==0;
  // layered foliage with baked shading (darker underneath), merged into one mesh per kind
  const shade=(g,lo,hi)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,cl=[];g.computeBoundingBox();const y0=g.boundingBox.min.y,y1=g.boundingBox.max.y;for(let i=0;i<p.count;i++){const t=(p.getY(i)-y0)/(y1-y0||1),v=lo+(hi-lo)*t*(.85+Math.random()*.3);cl.push(v,v,v)}g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));return g};
  const merge=list=>{const ps=[],ns=[],cs=[];list.forEach(g=>{ps.push(...g.attributes.position.array);ns.push(...g.attributes.normal.array);cs.push(...g.attributes.color.array)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));return g};
  const conifer=()=>merge([[1,.55,-.22],[.74,.5,.06],[.48,.44,.3]].map(([r,h,y],k)=>{const g=new THREE.ConeGeometry(r,h,LQ?7:10);g.translate(0,y,0);return shade(g,.55+k*.1,1.08)}));
  const blob=()=>{const parts=[[0,0,0,.82]];for(let k=0;k<(LQ?2:4);k++){const a=k*1.7+Math.random(),r=.5+Math.random()*.2;parts.push([Math.cos(a)*.42,(Math.random()-.3)*.35,Math.sin(a)*.42,r])}
   return merge(parts.map(([x,y,z,r])=>{const g=new THREE.IcosahedronGeometry(r,LQ?0:1);g.translate(x,y,z);return shade(g,.6,1.12)}))};
  const tg=new THREE.CylinderGeometry(.3,.45,1,6),fg=kind==2||kind==5||kind==6?blob():kind==3?new THREE.CylinderGeometry(.42,.42,1,7):conifer();disp.push(tg,fg);
  const tr=new THREE.InstancedMesh(tg,mLam({color:kind==3?0x4f7a38:0x5b4030}),pts.length),fo=new THREE.InstancedMesh(fg,mLam({vertexColors:kind!=3}),pts.length);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),col=new THREE.Color(),V=(a,b,c)=>new THREE.Vector3(a,b,c);
  pts.forEach((p,i)=>{const h=p[2],x=p[0],z=p[1];
   if(kind==3){const hh=h*.6;m.compose(V(x,hh/2,z),q,V(1.2,hh,1.2));tr.setMatrixAt(i,m);const side=Math.random()<.5?1:-1;m.compose(V(x+side*.8,hh*.55,z),q,V(1,hh*.35,1));fo.setMatrixAt(i,m);fo.setColorAt(i,col.setHex(0x557f3c));return}
   m.compose(V(x,h*.2,z),q,V(1,h*.4,1));tr.setMatrixAt(i,m);
   if(kind==2){const cyp=i%3==0;m.compose(V(x,h*.6,z),q,cyp?V(h*.12,h*.5,h*.12):V(h*.3,h*.24,h*.3))}
   else if(kind==5)m.compose(V(x,h*.7,z),q,V(h*.42,h*.34,h*.42));
   else if(kind==6)m.compose(V(x,h*.55,z),q,V(h*.36,h*.28,h*.36));
   else if(kind==4)m.compose(V(x,h*.75,z),q,V(h*.2,h*1.1,h*.2));
   else m.compose(V(x,h*.62,z),q,V(h*.28,h*.85,h*.28));
   fo.setMatrixAt(i,m);
   if(kind==6){const pk=Math.random()<.7;fo.setColorAt(i,pk?col.setHSL(.93+Math.random()*.04,.65,.78+Math.random()*.1):col.setHSL(.28,.45,.32));return}
   const hue=kind==2?.2+Math.random()*.06:kind==4?.36+Math.random()*.04:kind==5?.26+Math.random()*.08:.27+Math.random()*.06;
   fo.setColorAt(i,col.setHSL(hue,kind==4?.35:.5,kind==4?.14+Math.random()*.06:kind==5?.24+Math.random()*.12:.2+Math.random()*.1))});
  fo.castShadow=true;add(tr);add(fo);
  if(kind==3){const rg=new THREE.DodecahedronGeometry(1,0);disp.push(rg);const n=160,rk=new THREE.InstancedMesh(rg,mLam({color:0xa7774c}),n);let c=0;
   for(let a=0;a<1500&&c<n;a++){const x=mnx-300+Math.random()*(mxx-mnx+600),z=mnz-300+Math.random()*(mxz-mnz+600);if(!clearAll(x,z,30))continue;const s=1+Math.random()*4;m.compose(V(x,s*.3,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random(),Math.random(),0)),V(s,s*.7,s));rk.setMatrixAt(c++,m)}
   rk.count=c;add(rk)}}
 {const mt=th.mtn,rng=(a,b)=>a+Math.random()*(b-a);let geo,mat;
  // ridged peaks: noisy cone with height-based colour (snow caps on alpine tracks)
  const vn=(x,y)=>{const h=(a,b)=>{const t=Math.sin(a*127.1+b*311.7)*43758.5453;return t-Math.floor(t)},ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);return(h(ix,iy)*(1-sx)+h(ix+1,iy)*sx)*(1-sy)+(h(ix,iy+1)*(1-sx)+h(ix+1,iy+1)*sx)*sy};
  const peak=(seed,snow,lo,hi)=>{const g=new THREE.ConeGeometry(1,1,(opt.q==null?2:opt.q)==0?14:28,10);g.translate(0,.5,0);const p=g.attributes.position,cl=[],c=new THREE.Color(),cL=new THREE.Color(lo),cH=new THREE.Color(hi),W=new THREE.Color(0xf3f6fa);
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x)+Math.PI,nn=vn(a*2.2+seed,y*3)*.6+vn(a*7+seed*3,y*9)*.4,f=1+(nn-.5)*.7*(1-y*.4);
    p.setX(i,x*f);p.setZ(i,z*f);p.setY(i,y*(1+(nn-.5)*.18));c.copy(cL).lerp(cH,Math.min(1,y*1.3)).multiplyScalar(.82+nn*.36);
    if(snow&&y>.48+nn*.16)c.copy(W).multiplyScalar(.9+nn*.12);cl.push(c.r,c.g,c.b)}
   g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.computeVertexNormals();disp.push(g);return g};
  if(mt=='snow'){const gs=[0,1,2].map(k=>peak(k*13.7,1,0x5d646e,0x8d939c));geo=gs[0];geo.variants=gs;mat=mLam({vertexColors:true})}
  else if(mt=='mesa'){geo=new THREE.CylinderGeometry(.75,1,1,8);geo.translate(0,.5,0);mat=mLam({color:0xb8653a})}
  else{const lo=th.trees==2?0x6e6a48:th.trees==5?0x2c4f2c:0x4f6c5a,hi=th.trees==2?0xa39f78:th.trees==5?0x55804e:0x8aa494;const gs=[0,1,2].map(k=>peak(k*7.3+2,0,lo,hi));geo=gs[0];geo.variants=gs;mat=mLam({vertexColors:true})}
  if(!geo.variants)disp.push(geo);const n=Math.round((mt=='snow'?40:mt=='mesa'?34:46)*Math.min(4,MR/2600));
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2+rng(-.05,.05),r=rng(MR,MR+800),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(th.sea&&z<seaZ)continue;
   const hh=mt=='snow'?rng(450,950):mt=='mesa'?rng(90,260):rng(180,600),w=mt=='mesa'?rng(150,420):hh*rng(1.2,1.8);
   const o=add(new THREE.Mesh(geo.variants?geo.variants[i%3]:geo,mat));o.position.set(x,-10,z);o.scale.set(w,hh,w);o.rotation.y=Math.random()*6.28}}
 const turbines=[];
 if(th.turbines){const tw=new THREE.CylinderGeometry(1.2,2.2,80,12);tw.translate(0,40,0);const nac=new THREE.BoxGeometry(8,4,4);const bl=new THREE.BoxGeometry(1.4,36,.5);bl.translate(0,18,0);disp.push(tw,nac,bl);
  const wm2=mStd({color:0xf4f5f7,roughness:.5});
  for(let a=0,n=0;a<400&&n<22;a++){const x=mnx-500+Math.random()*(mxx-mnx+1000),z=mnz-500+Math.random()*(mxz-mnz+1000);if(!clearAll(x,z,160))continue;if(turbines.some(t=>Math.hypot(t.x-x,t.z-z)<160))continue;
   const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=.6;const t=new THREE.Mesh(tw,wm2);t.castShadow=true;g.add(t);const nc=new THREE.Mesh(nac,wm2);nc.position.set(0,81,0);g.add(nc);
   const rot=new THREE.Group();rot.position.set(4.2,81,0);for(let k=0;k<3;k++){const b=new THREE.Mesh(bl,wm2);b.rotation.x=k*2.094;rot.add(b)}g.add(rot);add(g);turbines.push({x,z,rot,sp:.6+Math.random()*.5});n++}}
 if(th.city){const win=T_(ctex(64,128,(g,w,h)=>{g.fillStyle='#0c0f18';g.fillRect(0,0,w,h);for(let y=4;y<h;y+=10)for(let x=4;x<w;x+=10){if(Math.random()<.55){g.fillStyle=Math.random()<.7?'#ffd89a':'#9fd0ff';g.fillRect(x,y,6,6)}}}));
  const bgm=new THREE.BoxGeometry(1,1,1);bgm.translate(0,.5,0);disp.push(bgm);
  const bmat=mLam({map:win,emissive:0xffffff,emissiveMap:win,emissiveIntensity:.9});
  const pts=[];for(let a=0;a<4000&&pts.length<((opt.q==null?2:opt.q)==0?150:340);a++){const x=mnx-700+Math.random()*(mxx-mnx+1400),z=mnz-700+Math.random()*(mxz-mnz+1400);if(th.sea&&z<seaZ+60)continue;if(skyPos&&Math.hypot(x-skyPos[0],z-skyPos[1])<40)continue;if(clearAll(x,z,70))pts.push([x,z,20+Math.random()*Math.random()*170,18+Math.random()*30,18+Math.random()*30])}
  const im=new THREE.InstancedMesh(bgm,bmat,pts.length),m=new THREE.Matrix4(),q=new THREE.Quaternion();
  pts.forEach((p,i)=>{m.compose(new THREE.Vector3(p[0],0,p[1]),q,new THREE.Vector3(p[3],p[2],p[4]));im.setMatrixAt(i,m)});add(im);
  // floodlight poles
  const poles=[];for(let s=0;s<L;s+=42){const i=idxOf(s),side=(Math.round(s/42)%2)?1:-1;const lat=side*(HW+13.5);if(side<0&&inPitZ(i))continue;const x=PX[i]+NX[i]*lat,z=PZ[i]+NZ[i]*lat;if(clear(x,z,HW+11,i))poles.push([x,z])}
  const pg=new THREE.CylinderGeometry(.18,.25,16,6);pg.translate(0,8,0);const lg=new THREE.BoxGeometry(2.4,.6,1.2);lg.translate(0,16,0);disp.push(pg,lg);
  const pm=new THREE.InstancedMesh(pg,mStd({color:0x555a63,metalness:.6}),poles.length),lm=new THREE.InstancedMesh(lg,new THREE.MeshBasicMaterial({color:0xfff6e0}),poles.length);
  poles.forEach((p,i)=>{m.makeTranslation(p[0],0,p[1]);pm.setMatrixAt(i,m);lm.setMatrixAt(i,m)});add(pm);add(lm)}

 function dispose(){scene.remove(group);disp.forEach(d=>d.dispose&&d.dispose())}
 return{skyGrp,skyU,inTun,tunnel:tun,def,th,L,N,ds,PX,PZ,NX,NZ,ANG,KS,VP,LINE,corners,sg,idxOf,lw,inPitZ,boxes,cams,lightMats,envScene,crowdUpdate,stands,
  hasSky:!!skyPos,drsA:30,drsB:Math.max(120,straightEnd-60),dispose,flags,cheq,bounds:[mnx,mxx,mnz,mxz]};
};

/* ---- dead-straight sprint track, fully enclosed in a tunnel ---- */
A.buildSprint=function(def,scene,opt){
 const th=A.THEMES.tunnel,HW=A.HW,group=new THREE.Group();scene.add(group);const disp=[],add=o=>{group.add(o);return o},T_=t=>{disp.push(t);return t};
 const PRE=200,RUN=def.run||5000,FIN=PRE+RUN,END=FIN+1500,L=2*FIN+600,ds=3,N=Math.round(L/ds);
 const PX=new Float32Array(N),PZ=new Float32Array(N),NX=new Float32Array(N),NZ=new Float32Array(N).fill(1),ANG=new Float32Array(N),KS=new Float32Array(N),LINE=new Float32Array(N);
 for(let i=0;i<N;i++)PX[i]=i*ds;
 const VP=new Float32Array(N).fill(A.PHYS.VMAX);
 const idxOf=s=>((Math.floor(s/ds)%N)+N)%N,sg=i=>i*ds;
 const mL=o=>{const m=new THREE.MeshLambertMaterial(o);disp.push(m);return m},mS=o=>{const m=new THREE.MeshStandardMaterial(o);disp.push(m);return m};
 const DS=THREE.DoubleSide,TW=HW+6,TH=11;
 const box=(w,h,d,x,y,z,m)=>{const g=new THREE.BoxGeometry(w,h,d);disp.push(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);add(o);return o};
 const plane=(w,h,m)=>{const g=new THREE.PlaneGeometry(w,h);disp.push(g);return add(new THREE.Mesh(g,m))};
 const tex=(w,h,fn,rx,ry)=>{const t=T_(A.ctex(w,h,fn));if(rx)t.repeat.set(rx,ry||1);return t};
 // road + floor
 const road=tex(256,256,(g,w,h)=>{g.fillStyle='#34363b';g.fillRect(0,0,w,h);for(let i=0;i<7000;i++){const c=Math.random()<.5?255:0;g.fillStyle=`rgba(${c},${c},${c},.06)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}g.fillStyle='#f2f2f2';g.fillRect(4,0,6,h);g.fillRect(w-10,0,6,h);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(w/2-3,0,6,h*.45)},1,END/16);
 const rm=plane(HW*2,END,mS({map:road,roughness:.55,metalness:.1}));rm.rotation.x=-Math.PI/2;rm.rotation.z=-Math.PI/2;rm.position.set(END/2,.02,0);rm.receiveShadow=true;
 const fl=plane(TW*2,END,mS({color:0x5a5e66,roughness:.9}));fl.rotation.x=-Math.PI/2;fl.rotation.z=-Math.PI/2;fl.position.set(END/2,.005,0);
 // walls with sponsor boards, ceiling, end caps
 const wallT=tex(1800,64,(g,w,h)=>{for(let k=0;k<9;k++)A.drawSponsor(g,A.SPONSORS[(k*2)%A.SPONSORS.length],k*200,0,200,h)},END/31,1);
 const conc=mS({color:0x6f747c,roughness:.85,side:DS}),roofM=mS({color:0x2b2e34,roughness:.9,side:DS});
 for(const z of [TW,-TW]){const w=plane(END,TH,conc);w.position.set(END/2,TH/2,z);w.rotation.y=z>0?Math.PI:0;
  const b=plane(END,1.1,mL({map:wallT,side:DS}));b.position.set(END/2,.75,z*.999);b.rotation.y=z>0?Math.PI:0;
  for(const [y,c] of [[1.6,0x2fd0ff],[TH-1.2,0xe10600]]){const st=plane(END,.18,new THREE.MeshBasicMaterial({color:c,side:DS}));st.position.set(END/2,y,z*.998);st.rotation.y=z>0?Math.PI:0}}
 const rf=plane(END,TW*2,roofM);rf.rotation.x=Math.PI/2;rf.position.set(END/2,TH,0);
 const capM=mS({color:0x1c1e23});box(1,TH,TW*2,0,TH/2,0,capM);
 const tyreM=mS({color:0x111111,roughness:.9}),redM=new THREE.MeshBasicMaterial({color:0xff2020});disp.push(redM);
 box(2,TH,TW*2,END+1,TH/2,0,capM);for(let z=-TW+1;z<TW;z+=1.4)for(let y=.4;y<2.2;y+=.55){const t=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,.5,12),tyreM);t.position.set(END-1,y,z);add(t)}
 // ceiling lights
 const lg=new THREE.BoxGeometry(3,.14,.6);disp.push(lg);const nl=Math.floor(END/8)*2,li=new THREE.InstancedMesh(lg,new THREE.MeshBasicMaterial({color:0xffdca8}),nl),M=new THREE.Matrix4();let c=0;
 for(let x=4;x<END&&c<nl;x+=8)for(const z of [-3.6,3.6]){M.makeTranslation(x,TH-.1,z);li.setMatrixAt(c++,M)}li.count=c;add(li);
 // braking-zone warning lights after the finish
 for(let x=FIN+200;x<END;x+=25)for(const z of [TW-.1,-TW+.1]){const l=new THREE.Mesh(new THREE.SphereGeometry(.25,8,6),redM);l.position.set(x,3,z);add(l)}
 // start line, grid boxes, gantry with lights
 const chq=tex(128,32,g=>{for(let x=0;x<16;x++)for(let y=0;y<4;y++){g.fillStyle=(x+y)%2?'#111':'#fff';g.fillRect(x*8,y*8,8,8)}});
 for(const X of [PRE,FIN]){const p=plane(HW*2,2.2,mL({map:chq}));p.rotation.x=-Math.PI/2;p.rotation.z=Math.PI/2;p.position.set(X,.04,0)}
 const wM=mL({color:0xffffff});for(let k=0;k<8;k++){const x=PRE-6-k*8,z=k%2?3.2:-3.2;const a=plane(.25,2.4,wM);a.rotation.x=-Math.PI/2;a.rotation.z=Math.PI/2;a.position.set(x+2.6,.045,z)}
 const gm=mS({color:0x22252c,metalness:.6,roughness:.4}),lightMats=[];
 box(1.2,1.8,TW*2,PRE,9.2,0,gm);
 for(let k=0;k<5;k++){const z=(k-2)*1.4;box(.5,1.5,.7,PRE-.7,7.9,z,gm);const lm=mS({color:0x330000,emissive:0xff1a00,emissiveIntensity:0});lightMats.push(lm);
  for(const y of [8.25,7.6]){const l=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),lm);l.position.set(PRE-.95,y,z);add(l)}}
 const sign=(txt,X,face,col,sp)=>{const t=tex(1024,128,(g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='italic 800 84px "Barlow Condensed",sans-serif';g.fillText(txt,26,100);if(sp!=null)A.drawSponsor(g,A.SPONSORS[sp],w-330,14,310,100)});
  const p=plane(TW*2-2,2.2,mL({map:t,side:DS}));p.position.set(X+face*.65,9.2,0);p.rotation.y=face<0?-Math.PI/2:Math.PI/2;return p};
 sign('THUNDER TUNNEL SPRINT',PRE,-1,'#e10600',11);
 box(1.2,2.4,TW*2,FIN,9.4,0,gm);sign('FINISH',FIN,-1,'#111111',3);
 box(.8,1.6,TW*2,FIN-40,9.4,0,gm);sign('SPEED TRAP',FIN-40,-1,'#0b3d91',6);
 // distance boards on both walls
 for(let d=RUN-500;d>=500;d-=500){const X=FIN-d,txt=d>=1000?(d/1000)+' KM':d+' M',t=tex(512,256,(g,w,h)=>{g.fillStyle='#ffd400';g.fillRect(0,0,w,h);g.fillStyle='#111';g.font='800 150px "Barlow Condensed",sans-serif';g.textAlign='center';g.fillText(txt,w/2,190)});
  for(const z of [TW-.08,-TW+.08]){const p=plane(8,4,mL({map:t}));p.position.set(X,5,z);p.rotation.y=z>0?Math.PI:0}}
 // ground + dark sky for reflections
 const envScene=new THREE.Scene();{const g=new THREE.SphereGeometry(50,16,8);disp.push(g);const m=new THREE.MeshBasicMaterial({color:0x22242c,side:THREE.BackSide});disp.push(m);envScene.add(new THREE.Mesh(g,m));
  for(let k=0;k<6;k++){const l=new THREE.Mesh(new THREE.BoxGeometry(30,.5,2),new THREE.MeshBasicMaterial({color:0xffe0b0}));l.position.set(0,40,-25+k*10);envScene.add(l)}}
 // a viewing gallery at the finish for spectators
 const stands=[{x:FIN,z:TW-1,from:0,to:0,seat:{x:FIN-30,y:4.5,z:TW-1.2,lx:FIN-200,lz:0,name:'Finish-line gallery',s:FIN-30,free:1}},{x:PRE,z:-TW+1,from:0,to:0,seat:{x:PRE+40,y:4.5,z:-TW+1.2,lx:PRE+300,lz:0,name:'Start gallery',s:PRE+40,free:1}}];
 const cams=[];for(let x=PRE;x<END;x+=160)cams.push({x,y:8.5,z:(Math.round(x/160)%2?3:-3),s:x});
 return{sprint:1,s0:PRE,fin:FIN,endS:END,def,th,L,N,ds,PX,PZ,NX,NZ,ANG,KS,VP,LINE,corners:[],sg,idxOf,lw:()=>-(HW+11),inPitZ:()=>false,boxes:[],cams,lightMats,envScene,
  crowdUpdate:()=>0,stands,flags:[],cheq:null,hasSky:false,inTun:()=>true,tunnel:{a:0,b:N-1},drsA:PRE+60,drsB:FIN-60,bounds:[-100,FIN+300,-600,600],
  dispose(){scene.remove(group);disp.forEach(d=>d.dispose&&d.dispose())}}};
})();
