/* Apex GP — race logic, radio, pit stops, replay */
(function(){
'use strict';
const A=window.AGP,PH=A.PHYS,HW=A.HW,PIT=A.PIT;
const $=id=>document.getElementById(id);
const fmt=t=>{if(!isFinite(t)||t<0)return'–';const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(3)};
const wr=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mod=(a,b)=>((a%b)+b)%b;

const TEAMS=A.TEAMS=[
 {n:'Crimson Velocity',c:0xd01525,a:0xffffff,d:'R. Okafor',num:7,sp:0,sp2:9},
 {n:'Azure Dynamics',c:0x1d56d6,a:0xffd400,d:'L. Moreau',num:12,sp:1,sp2:10},
 {n:'Verdant Motorsport',c:0x0b7d4f,a:0xd9ff3d,d:'K. Tanaka',num:23,sp:2,sp2:11},
 {n:'Solar Racing',c:0xff8a00,a:0x1a1a1a,d:'S. Lindqvist',num:4,sp:3,sp2:12},
 {n:'Nightfall GP',c:0x15161f,a:0xd4a640,d:'D. Ferreira',num:31,sp:4,sp2:13},
 {n:'Ivory Speed',c:0xeeeeee,a:0xe10600,d:'A. Novak',num:9,sp:5,sp2:14},
 {n:'Coral Works',c:0xff5d73,a:0x15161f,d:'J. Mbeki',num:18,sp:6,sp2:15},
 {n:'Teal Arrow',c:0x12a39a,a:0xffffff,d:'M. Castell',num:55,sp:7,sp2:16}];
const COMP={S:{n:'Soft',g:1.035,w:.21,col:'#e4002b'},M:{n:'Medium',g:1,w:.12,col:'#ffd100'},H:{n:'Hard',g:.968,w:.075,col:'#f2f2f2'},W:{n:'Wet',g:1,w:.13,col:'#1f6fff'}};
const PTS=[25,18,15,12,10,8,6,4];
const DIFFS=[['Amateur',.86],['Pro',.925],['Legend',.975]];

/* ---------- custom tracks (Track Builder) ---------- */
const NB=A.NBUILT=A.TRACKS.length;
const TB_THEMES=[['day','Forest · day'],['sunset','Coast · sunset'],['night','City · night'],['desert','Desert · midday'],['alpine','Alps · lake'],['jungle','Jungle · humid'],['dusk','Harbour · dusk'],['winter','Snow · winter'],['blossom','Blossom · spring'],['plains','Prairie · open']];
const tbTag=th=>((TB_THEMES.find(t=>t[0]==th)||TB_THEMES[0])[1])+' · Custom';
const okCp=cp=>Array.isArray(cp)&&cp.length>=5&&cp.length<=200&&cp.every(p=>Array.isArray(p)&&p.length==2&&p.every(v=>typeof v=='number'&&isFinite(v)&&Math.abs(v)<=60000));
const toDef=t=>({id:t.id,name:String(t.name||'My Circuit').slice(0,28),tag:tbTag(t.theme),theme:A.THEMES[t.theme]&&t.theme!='tunnel'?t.theme:'day',sc:1,cp:t.cp.map(p=>[Math.round(p[0]),Math.round(p[1])]),custom:1,v:t.v||1});
let MYTR=[];try{MYTR=(JSON.parse(localStorage.getItem('apexgp_trk')||'[]')||[]).filter(t=>t&&typeof t.id=='string'&&okCp(t.cp))}catch(e){MYTR=[]}
MYTR.forEach(t=>A.TRACKS.push(toDef(t)));
const saveTr=()=>{try{localStorage.setItem('apexgp_trk',JSON.stringify(MYTR))}catch(e){}};

/* ---------- settings ---------- */
let TRAPS={},tunF=0,tunSaid=false;
let S={team:0,laps:5,diff:1,track:0,mode:'gp',voice:true,weather:'dry',music:true},BESTS={},CH={round:0,pts:{},log:[]};
try{const o=JSON.parse(localStorage.getItem('apexgp2')||'{}');if(o.S)Object.assign(S,o.S);if(o.B)BESTS=o.B;if(o.CH)CH=o.CH;if(o.TR)TRAPS=o.TR}catch(e){}
if(S.track>=A.TRACKS.length)S.track=0;
const save=()=>{try{localStorage.setItem('apexgp2',JSON.stringify({S,B:BESTS,CH,TR:TRAPS}))}catch(e){}};
const CAR_DEF={name:'Phoenix Racing',d:'You',num:27,c:'#ff3b30',a:'#111111',h:'#ffd400',rim:'#222222',pattern:'swoosh',finish:'gloss',sp:0,sp2:9,aero:1,engine:1,gear:1,brakes:0,pod:1,fin:1,halo:'carbon',engines:1,turbos:0,batt:1,rwings:1,fwel:3,wheels:4,tyrew:1,wsize:1,blen:1,ride:1,snd:'v6',flames:1,glow:'off'};
if(!Array.isArray(S.cars)||!S.cars.length)S.cars=[Object.assign({},CAR_DEF,S.car||{})];
S.cars.forEach((c,k)=>{for(const key in CAR_DEF)if(c[key]==null)c[key]=CAR_DEF[key];if(!c.id)c.id='c'+Date.now().toString(36)+k});
S.car=S.cars.find(c=>c.id==S.carId)||S.cars[0];S.carId=S.car.id;
const solo=()=>S.mode=='tt'||S.mode=='tut';
const rain=()=>(S.mode=='mp'?MP.wx=='rain':S.weather=='rain')&&S.mode!='tut'&&!A.TRACKS[trackIdx()].sprint;
const trackIdx=()=>S.mode=='mp'?MP.trk:S.mode=='tut'?0:S.mode=='champ'?CH.round%NB:S.track;

function drawMenu(){
 $('trks').innerHTML=A.TRACKS.map((t,i)=>`<button class="tc${i==S.track?' sel':''}" data-k="${i}"><canvas width="200" height="120"></canvas>${t.custom?'<span class="tcx">'+(t.id=='mp_shared'?'SHARED':'MY TRACK')+'</span>':''}<b>${esc(t.name)}</b><small>${esc(t.tag)}${BESTS[t.id]?' · best '+fmt(BESTS[t.id]):''}${TRAPS[t.id]?' · '+TRAPS[t.id]+' km/h':''}</small></button>`).join('');
 [...$('trks').querySelectorAll('canvas')].forEach((c,i)=>{const t=A.TRACKS[i],g=c.getContext('2d'),cv=new THREE.CatmullRomCurve3(t.cp.map(p=>new THREE.Vector3(p[0],0,p[1])),true,'centripetal'),pts=cv.getPoints(200);
  let a=1e9,b=-1e9,d=1e9,e=-1e9;pts.forEach(p=>{a=Math.min(a,p.x);b=Math.max(b,p.x);d=Math.min(d,p.z);e=Math.max(e,p.z)});const s=Math.min(170/(b-a),96/(e-d)),ox=(200-(b-a)*s)/2-a*s,oy=(120-(e-d)*s)/2-d*s;
  g.lineJoin='round';g.lineWidth=6;g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();pts.forEach((p,k)=>g[k?'lineTo':'moveTo'](p.x*s+ox,p.z*s+oy));g.closePath();g.stroke();g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke();
  g.fillStyle='#e10600';g.fillRect(pts[0].x*s+ox-2,pts[0].z*s+oy-6,4,12);c._pts=pts.map(p=>[p.x*s+ox,p.z*s+oy])});
 $('modeRow').innerHTML=[['tut','🎓 Tutorial'],['gp','Grand Prix'],['champ','Championship'],['tt','Time trial'],['spec','Watch as a fan']].map(([k,n])=>`<button class="opt${S.mode==k?' sel':''}" data-m="${k}">${n}</button>`).join('');
 $('livs').innerHTML=TEAMS.map((t,i)=>`<button class="opt sw${i==S.team&&!S.custom?' sel':''}" data-t="${i}" aria-label="${esc(t.n)}" style="background:linear-gradient(135deg,${hex(t.c)} 60%,${hex(t.a)} 60%)"></button>`).join('');
 $('livs').insertAdjacentHTML('beforeend',S.cars.map(c=>`<button class="opt sw cs${S.custom&&c.id==S.car.id?' sel':''}" data-cu="${esc(c.id)}" aria-label="My car: ${esc(c.name)}" title="${esc(c.name)}" style="background:linear-gradient(135deg,${esc(c.c)} 60%,${esc(c.a)} 60%)">★</button>`).join(''));
 $('teamName').textContent=S.custom?`${S.car.name} · car #${S.car.num} · your own design (replaces ${TEAMS[S.team].n} on the grid)`:TEAMS[S.team].n+' · car #'+TEAMS[S.team].num+' · sponsored by '+A.SPONSORS[TEAMS[S.team].sp].n+' and '+A.SPONSORS[TEAMS[S.team].sp2].n;$('teamH').textContent=S.mode=='spec'?'Team you support':'Your team';
 $('lapsRow').innerHTML=[3,5,10,20].map(l=>`<button class="opt${l==S.laps?' sel':''}" data-l="${l}">${l} laps</button>`).join('');
 $('diffRow').innerHTML=DIFFS.map((d,i)=>`<button class="opt${i==S.diff?' sel':''}" data-d="${i}">${d[0]}</button>`).join('');
 $('voiceRow').innerHTML=`<button class="opt${S.voice?' sel':''}" data-v="1">Voices</button><button class="opt${!S.voice?' sel':''}" data-v="0">Text only</button>`;
 $('gfxRow').innerHTML=[['auto','Auto'],['low','Low'],['med','Medium'],['high','High']].map(([k,n])=>`<button class="opt${(S.gq||'auto')==k?' sel':''}" data-gq="${k}">${n}</button>`).join('');
 $('musicRow').innerHTML=`<button class="opt${S.music?' sel':''}" data-mu="1">Music on</button><button class="opt${!S.music?' sel':''}" data-mu="0">Off</button>`;
 $('weatherRow').innerHTML=[['dry','☀ Dry'],['rain','☂ Rain']].map(([k,n])=>`<button class="opt${S.weather==k?' sel':''}" data-w="${k}">${n}</button>`).join('');
 document.querySelectorAll('.gponly').forEach(e=>e.style.display=!solo()?'':'none');document.querySelectorAll('.rivonly').forEach(e=>e.style.display=S.mode=='gp'||S.mode=='champ'?'':'none');if(typeof drawRivals=='function')setTimeout(drawRivals,0);
 $('trkWrap').style.display=S.mode=='champ'||S.mode=='tut'?'none':'';$('tutInfo').style.display=S.mode=='tut'?'':'none';$('gradBadge').style.display=S.grad?'':'none';
 const ci=$('champInfo');ci.style.display=S.mode=='champ'?'':'none';
 if(S.mode=='champ'){const tr=A.TRACKS[trackIdx()],tbl=Object.entries(CH.pts).sort((a,b)=>b[1]-a[1]).slice(0,4);
  ci.querySelector('b').textContent=`Round ${CH.round+1} of ${NB}: ${tr.name}`;
  ci.querySelector('span').textContent=tbl.length?tbl.map(([t,p],k)=>`${k+1}. ${+t===S.team?'You':TEAMS[t].d} ${p}`).join('  ·  '):'Six rounds, points for the top eight. Win the title.'}
}
$('menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.id=='startBtn')return;const d=b.dataset;
 if(d.k)S.track=+d.k;if(d.m)S.mode=d.m;if(d.t){S.team=+d.t;S.custom=false}if(d.cu){S.custom=true;selectCar(d.cu)}if(d.l)S.laps=+d.l;if(d.d)S.diff=+d.d;if(d.v)S.voice=d.v=='1';if(d.w)S.weather=d.w;
 if(d.mu){S.music=d.mu=='1';initSnd();if(music){S.music?music.play('menu',.5):music.stop()}}
 if(b.id=='champReset'){CH={round:0,pts:{},log:[]}}
 if(d.gq){S.gq=d.gq;const q=gqOf();if(q!==A.GQ){A.GQ=q;applyGfx(false);setupPost();for(const k in carCache)delete carCache[k];customCar=null;T&&(T.key='');loadTrack(trackIdx());setupDemo()}}
 drawMenu();save();if(d.t||d.cu)setupDemo();if(d.k||d.w||d.m||b.id=='champReset'){const k0=T&&T.key;loadTrack(trackIdx());if(T.key!==k0)setupDemo()}});
drawMenu();

/* ---------- renderer ---------- */
const COARSE=matchMedia('(pointer:coarse)').matches;
const gqOf=()=>S.gq=='low'?0:S.gq=='med'?1:S.gq=='high'?2:(COARSE?0:2);A.GQ=gqOf();
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:A.GQ>0,powerPreference:'high-performance'});
let DR=1,frT=16,drT=0,shF=0;const prBase=()=>Math.min(devicePixelRatio,A.GQ==0?1:A.GQ==1?1.25:(COARSE?1.5:1.5));
R.setPixelRatio(prBase());
function applyGfx(first){const q=A.GQ;const en=q>0;if(!first&&en!==R.shadowMap.enabled)scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true)});
 R.shadowMap.enabled=en;R.shadowMap.type=q==2?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;R.shadowMap.autoUpdate=q==2;
 if(!first){const ms=q==2&&!COARSE?2048:1024;if(sun.shadow.mapSize.x!==ms){sun.shadow.mapSize.set(ms,ms);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}}
 DR=1;R.setPixelRatio(prBase());resize&&resize()}
// keeps the game smooth: lowers the render resolution when frames get slow, raises it again when there is headroom
function perfTick(dt){frT+=(dt*1000-frT)*.05;drT+=dt;if(drT<1.2)return;drT=0;const min=A.GQ==0?.7:A.GQ==1?.75:.8;
 if(frT>23&&DR>min){DR=Math.max(min,DR-.1);R.setPixelRatio(prBase()*DR);resize()}else if(frT<15.5&&DR<1){DR=Math.min(1,DR+.05);R.setPixelRatio(prBase()*DR);resize()}}
function shadowTick(){if(A.GQ==1)R.shadowMap.needsUpdate=(shF++%2)==0}
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(60,1,.1,12000);
const hemi=new THREE.HemisphereLight(0xffffff,0x444444,.7);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,1.3);sun.castShadow=true;sun.shadow.mapSize.set(A.GQ==2&&!COARSE?2048:1024,A.GQ==2&&!COARSE?2048:1024);
Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:400});sun.shadow.bias=-.0004;scene.add(sun,sun.target);
const SUNDIR=new THREE.Vector3(.5,.8,.35).normalize();
const pmrem=new THREE.PMREMGenerator(R);let envRT=null;
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();if(typeof sizePost=='function')sizePost()}
addEventListener('resize',resize);resize();applyGfx(true);

/* ---------- effects ---------- */
const SM=A.Particles(scene,A.GQ==0?2200:6000,false),FX=A.Particles(scene,A.GQ==0?1200:3000,true);
const RN=A.GQ==0?900:2400,rainPos=new Float32Array(RN*6),rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rainLines=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xb8c6d4,transparent:true,opacity:.42,fog:false}));rainLines.frustumCulled=false;rainLines.visible=false;scene.add(rainLines);
function updRain(dt){if(!rainLines.visible)return;const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,sn=T&&T.th.snow,vy=sn?3.5:40,ln=sn?.12:.75,tt=performance.now()/1000;
 for(let i=0;i<RN;i++){const o=i*6;let x=rainPos[o]+(sn?Math.sin(tt+i)*dt*.8:0),y=rainPos[o+1]-vy*dt,z=rainPos[o+2];
  if(y<-1||Math.abs(x-cx)>55||Math.abs(z-cz)>55||y>cy+40){x=cx+Math.random()*110-55;z=cz+Math.random()*110-55;y=cy-2+Math.random()*34}
  rainPos[o]=x;rainPos[o+1]=y;rainPos[o+2]=z;rainPos[o+3]=x-(sn?.05:.06);rainPos[o+4]=y+ln;rainPos[o+5]=z+(sn?.05:0)}
 rainGeo.attributes.position.needsUpdate=true}
const pScale=()=>R.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));
function sparks(x,y,z,vx,vz,n,spd){for(let k=0;k<n;k++)FX.spawn(x,y,z,vx+(Math.random()-.5)*spd,1+Math.random()*2.5,vz+(Math.random()-.5)*spd,.25+Math.random()*.3,.32,.1,1,.62+Math.random()*.3,.25,1,-9,.6)}
function emitCar(c,dt,isP){const dc=Math.hypot(c.x-cam.position.x,c.z-cam.position.z);if(dc>280)return;
 const fx=Math.cos(c.h),fz=Math.sin(c.h),rx=-fz,rz=fx,v=Math.abs(c.v);
 if(T.th.rain&&v>12){let k=v*dt*1.6;while(k>0){if(k<1&&Math.random()>k)break;k--;const sd=Math.random()<.5?.8:-.8;
  SM.spawn(c.x-fx*1.8+rx*sd,.35,c.z-fz*1.8+rz*sd,fx*v*.35+(Math.random()-.5)*3,1.5+Math.random()*2.5,fz*v*.35+(Math.random()-.5)*3,.9,1,6.5,.82,.85,.88,.3,-2,1.6)}}
 if(v>70&&!T.th.rain&&c.s!=null){const i=T.idxOf(c.me?c.idx*T.ds:c.s);if(Math.abs(T.KS[i])<.0015&&Math.random()<dt*2.2)sparks(c.x-fx*1.2,.08,c.z-fz*1.2,fx*v*.55,fz*v*.55,6,5)}
 if(isP){const smoke=(P.slip>.2&&!T.th.rain)||(phase=='race'&&raceT<1.4&&inp.t&&v<25);
  if(smoke)for(let k=0;k<2;k++){const sd=k?.8:-.8;SM.spawn(c.x-fx*1.6+rx*sd,.3,c.z-fz*1.6+rz*sd,fx*v*.25+(Math.random()-.5)*2,.8+Math.random(),fz*v*.25+(Math.random()-.5)*2,1.3,.7,3.6,.93,.93,.95,.28,.5,1.2)}
  if(Math.abs(P.lat)>HW+6&&v>8){const dcol=T.th.dust?[.82,.67,.45]:[.42,.36,.26];for(let k=0;k<2;k++)SM.spawn(c.x-fx*1.6,.3,c.z-fz*1.6,fx*v*.2+(Math.random()-.5)*3,1+Math.random()*2,fz*v*.2+(Math.random()-.5)*3,1.2,.6,4,dcol[0],dcol[1],dcol[2],.5,-3,1)}}}
function firework(x,y,z){const h=Math.random(),c=new THREE.Color().setHSL(h,.9,.6);for(let k=0;k<110;k++){const u=Math.random()*2-1,a=Math.random()*6.283,r=Math.sqrt(1-u*u),sp=13+Math.random()*6;
 FX.spawn(x,y,z,r*Math.cos(a)*sp,u*sp,r*Math.sin(a)*sp,1.3+Math.random()*.7,1.1,.3,c.r,c.g,c.b,1,-5,.9)}boom()}
function confetti(x,y,z,n){const cs=[[1,.2,.2],[1,.85,.1],[.2,.5,1],[.2,.9,.4],[1,1,1],[1,.4,.8]];for(let k=0;k<n;k++){const c=cs[(Math.random()*cs.length)|0];SM.spawn(x+(Math.random()-.5)*12,y,z+(Math.random()-.5)*12,(Math.random()-.5)*2,-1,(Math.random()-.5)*2,5,.4,.4,c[0],c[1],c[2],1,-1.1,1.6)}}

/* ---------- track ---------- */
let T=null;
function loadTrack(k){
 const key=A.TRACKS[k].id+'_'+(A.TRACKS[k].v||0)+(rain()?'r':'d')+A.GQ;if(T&&T.key===key)return;
 if(T){T.dispose()}
 T=A.buildTrack(A.TRACKS[k],scene,{rain:rain(),q:A.GQ});T.k=k;T.key=key;const th=T.th;rainLines.visible=!!(th.rain||th.snow);rainLines.material.color.set(th.snow?0xffffff:0xb8c6d4);rainLines.material.opacity=th.snow?.95:.42;if(SM){SM.clear();FX.clear()}
 scene.fog=new THREE.Fog(th.fog,th.fogN,th.fogF);scene.background=new THREE.Color(th.fog);
 hemi.color.setHex(th.hemi[0]);hemi.groundColor.setHex(th.hemi[1]);hemi.intensity=th.hemi[2]*.78;
 sun.color.setHex(th.sun[0]);sun.intensity=th.sun[1]*1.12;SUNDIR.set(...th.sunDir).normalize();
 R.toneMappingExposure=th.exp;
 if(envRT)envRT.dispose();envRT=pmrem.fromScene(T.envScene,.02);scene.environment=envRT.texture;
 buildCrews();crewColors();
 mmInit=null;
}
function posFromS(s,lat){const sm=mod(s,T.L),f0=sm/T.ds,j=Math.floor(f0)%T.N,j2=(j+1)%T.N,f=f0-Math.floor(f0);
 const nx=T.NX[j],nz=T.NZ[j];return{x:T.PX[j]+(T.PX[j2]-T.PX[j])*f+nx*lat,z:T.PZ[j]+(T.PZ[j2]-T.PZ[j])*f+nz*lat,h:T.ANG[j]+wr(T.ANG[j2]-T.ANG[j])*f,i:j}}
/* ---------- cinematic post-processing (Medium/High): bloom, colour grade, vignette, lens fringe, speed blur, grain ---------- */
var CMP=null,bloomP=null,gradeP=null,fxaaP=null,speedBlur=0,postInit=false;
const GradeShader={uniforms:{tDiffuse:{value:null},vig:{value:.32},ca:{value:.0035},grain:{value:.022},time:{value:0},blur:{value:0},sat:{value:1.04},con:{value:1.08},res:{value:new THREE.Vector2(1,1)}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float vig,ca,grain,time,blur,sat,con;uniform vec2 res;varying vec2 vUv;
void main(){vec2 c=vUv-.5;float r=length(c);vec3 col;
 if(blur>.001){col=vec3(0.);for(int i=0;i<6;i++){float k=1.-blur*float(i)*r;col+=texture2D(tDiffuse,.5+c*k).rgb;}col/=6.;}
 else col=texture2D(tDiffuse,vUv).rgb;
 float k=ca*r*r*4.;col.r=texture2D(tDiffuse,vUv+c*k).r*.7+col.r*.3;col.b=texture2D(tDiffuse,vUv-c*k).b*.7+col.b*.3;
 float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,sat);col=(col-.5)*con+.5;
 col*=mix(vec3(.94,.98,1.05),vec3(1.03,1.,.96),smoothstep(.15,.75,l));
 col*=1.-vig*smoothstep(.25,.85,r*1.25);
 col+=(fract(sin(dot(vUv*res+time,vec2(12.9898,78.233)))*43758.5453)-.5)*grain;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);}`};
function setupPost(){if(CMP){CMP.renderTarget1.dispose();CMP.renderTarget2.dispose();CMP=null}
 if(A.GQ==0||!THREE.EffectComposer||!THREE.RenderPass||!THREE.ShaderPass)return;
 try{const gl2=R.capabilities.isWebGL2,RT=gl2&&THREE.WebGLMultisampleRenderTarget?THREE.WebGLMultisampleRenderTarget:THREE.WebGLRenderTarget;
  const rt=new RT(innerWidth,innerHeight,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,encoding:THREE.sRGBEncoding});if(rt.samples!==undefined)rt.samples=4;
  CMP=new THREE.EffectComposer(R,rt);CMP.addPass(new THREE.RenderPass(scene,cam));
  if(A.GQ==2&&THREE.UnrealBloomPass){bloomP=new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.32,.4,.93);CMP.addPass(bloomP)}else bloomP=null;
  if(!(rt.samples>0)&&THREE.FXAAShader){fxaaP=new THREE.ShaderPass(THREE.FXAAShader);CMP.addPass(fxaaP)}else fxaaP=null;
  gradeP=new THREE.ShaderPass(GradeShader);if(A.GQ==1){gradeP.uniforms.ca.value=0;gradeP.uniforms.grain.value=.012}CMP.addPass(gradeP);
  sizePost()}catch(e){console.warn('post off',e);CMP=null}}
function sizePost(){if(!CMP)return;const pr=R.getPixelRatio();CMP.setPixelRatio(pr);CMP.setSize(innerWidth,innerHeight);
 if(fxaaP)fxaaP.uniforms.resolution.value.set(1/(innerWidth*pr),1/(innerHeight*pr));gradeP.uniforms.res.value.set(innerWidth*pr,innerHeight*pr)}
// one place that draws the world each frame
function rend(tsec,spd){if(!postInit){postInit=true;setupPost()}if(T&&T.skyGrp)T.skyGrp.position.set(cam.position.x,0,cam.position.z);if(T&&T.skyU)T.skyU.t.value=performance.now()/1000;
 if(!CMP){R.render(scene,cam);return}
 const want=(A.GQ==2&&spd>0)?clamp((spd-60)/40,0,1)*.035:0;speedBlur+=(want-speedBlur)*.08;gradeP.uniforms.blur.value=speedBlur;gradeP.uniforms.time.value=(performance.now()%10000)/7;
 if(bloomP)bloomP.strength=T&&T.th&&(T.th.stars||T.def.theme=='tunnel')?.6:.32;
 CMP.render()}
/* ---------- game controllers (GameSir X5 Lite, Xbox, PlayStation, any "standard" gamepad) ---------- */
const pad={t:0,b:0,l:0,r:0,q:0},PAD={on:false,prev:[],idx:-1,navT:0,navDir:'',lastV:0,rumbleT:0,tyreI:0,name:''};
const PADHELP='🎮 RT/A gas · LT/B brake · stick steer · RB ERS · LB DRS · X box · Y camera · D-pad ↑↓ tyre · Start pause';
const KEYHELP=$('help').textContent;
const fireKey=(code,up)=>dispatchEvent(new KeyboardEvent(up?'keyup':'keydown',{code,bubbles:true}));
const dz=(v,d)=>Math.abs(v)<d?0:Math.sign(v)*(Math.abs(v)-d)/(1-d);
function padToast(t){let el=$('padToast');if(!el){el=document.createElement('div');el.id='padToast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),3200)}
addEventListener('gamepadconnected',e=>{PAD.name=e.gamepad.id||'Controller';padToast('🎮 Controller connected'+(/gamesir/i.test(PAD.name)?': GameSir':'')+' · press A to select');});
addEventListener('gamepaddisconnected',()=>{PAD.on=false;document.body.classList.remove('padnav');for(const k in pad)pad[k]=0;$('help').textContent=KEYHELP;padToast('🎮 Controller disconnected')});
// which screen is on top decides where the D-pad moves focus
function navScope(){for(const id of ['tbConfirm','gConfirm','pause','res','mp','garage','tb','tut','menu','podium']){const el=$(id);if(el&&el.getClientRects().length&&getComputedStyle(el).display!='none'&&getComputedStyle(el).visibility!='hidden')return el}return null}
function navItems(sc){return [...sc.querySelectorAll('button,input,select,[data-k]')].filter(el=>!el.disabled&&el.getClientRects().length&&getComputedStyle(el).visibility!='hidden'&&!el.closest('[aria-hidden="true"]'))}
function navMove(dir){const sc=navScope();if(!sc)return;const items=navItems(sc);if(!items.length)return;let cur=document.activeElement;
 if(!cur||!items.includes(cur)){const st=items.find(el=>el.id=='startBtn')||items.find(el=>el.classList.contains('sel'))||items[0];st.focus();st.scrollIntoView({block:'nearest',inline:'nearest'});return}
 const a=cur.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bs=1e9;
 for(const el of items){if(el===cur)continue;const b=el.getBoundingClientRect(),bx=b.left+b.width/2,by=b.top+b.height/2,dx=bx-ax,dy=by-ay;
  let main,side;if(dir=='l'){if(dx>-4)continue;main=-dx;side=Math.abs(dy)}else if(dir=='r'){if(dx<4)continue;main=dx;side=Math.abs(dy)}else if(dir=='u'){if(dy>-4)continue;main=-dy;side=Math.abs(dx)}else{if(dy<4)continue;main=dy;side=Math.abs(dx)}
  const sc2=main+side*2.2;if(sc2<bs){bs=sc2;best=el}}
 if(best){best.focus();best.scrollIntoView({block:'nearest',inline:'nearest'})}}
function navActivate(){const el=document.activeElement,sc=navScope();if(!sc)return;if(!el||!navItems(sc).includes(el)){navMove('d');return}
 if(el.tagName=='INPUT'&&el.type!='range'){el.focus();return}el.click()}
function padRumble(strong,weak,ms){const gp=navigator.getGamepads&&navigator.getGamepads()[PAD.idx];const va=gp&&gp.vibrationActuator;if(!va||!va.playEffect)return;try{va.playEffect('dual-rumble',{duration:ms,strongMagnitude:strong,weakMagnitude:weak})}catch(e){}}
function padPoll(dt){const gps=navigator.getGamepads?navigator.getGamepads():[];let gp=null;for(const g of gps)if(g&&g.connected){gp=g;break}
 for(const k in pad)pad[k]=0;if(!gp){PAD.idx=-1;return}PAD.idx=gp.index;
 const B=i=>gp.buttons[i]?gp.buttons[i].value>.5||gp.buttons[i].pressed:false,V=i=>gp.buttons[i]?gp.buttons[i].value:0,prev=PAD.prev,down=i=>B(i)&&!prev[i];
 const lx=dz(gp.axes[0]||0,.13),ly=dz(gp.axes[1]||0,.25),any=gp.buttons.some((b,i)=>b&&b.pressed&&i<17)||Math.abs(lx)>.3||Math.abs(ly)>.3;
 if(any&&!PAD.on){PAD.on=true;document.body.classList.add('padnav');$('help').textContent=PADHELP;$('touch').style.display='none'}
 const ui=phase=='menu'||phase=='garage'||phase=='trackb'||paused||mpPause||($('res')&&$('res').style.display!='none'&&$('res').style.display!='')||($('mp')&&getComputedStyle($('mp')).display!='none');
 const anyDown=gp.buttons.some((b,i)=>i<17&&B(i)&&!prev[i]);
 if(phase=='title'){if(anyDown){titleInput();setTimeout(()=>{if(typeof snd!='undefined'&&snd&&snd.A&&snd.A.state!='running')padToast('🔊 Tap the screen once to turn the sound on')},600)}}
 if(ui){// D-pad / stick moves focus, A selects, B goes back
  let dir=B(12)||ly<-.5?'u':B(13)||ly>.5?'d':B(14)||lx<-.5?'l':B(15)||lx>.5?'r':'';
  if(dir){if(dir!=PAD.navDir){navMove(dir);PAD.navT=.38}else{PAD.navT-=dt;if(PAD.navT<=0){navMove(dir);PAD.navT=.12}}}PAD.navDir=dir;
  if(down(0))navActivate();
  if(down(1)||down(9)){if(paused&&(phase=='race'||phase=='lights'))fireKey('Escape');else if(phase=='garage'||phase=='trackb')fireKey('Escape');else if($('mp')&&getComputedStyle($('mp')).display!='none'){const c=$('mpClose')||$('mpBack');c&&c.click()}}
 }else if(phase=='intro'){if(any)fireKey('Space')}
 else if(phase=='podium'){if(down(0)||down(9))fireKey('Enter')}
 else if(RP.on){if(down(0))fireKey(RP.hl?'Enter':'Space');if(down(1)||down(9))fireKey('Escape');if(down(3))fireKey('KeyC')}
 else{// driving (and watching as a fan: the stick looks around)
  const st=Math.sign(lx)*Math.pow(Math.abs(lx),1.35);pad.l=Math.max(0,-st,B(14)?1:0);pad.r=Math.max(0,st,B(15)?1:0);
  pad.t=Math.max(V(7),B(0)?1:0);pad.b=Math.max(V(6),B(1)?1:0);pad.q=B(5)?1:0;
  if(P&&P.dummy){pad.t=Math.max(pad.t,Math.max(0,-ly));pad.b=Math.max(pad.b,Math.max(0,ly));if(down(4))fireKey('KeyQ');if(down(5))fireKey('KeyE')}
  else{if(down(4))fireKey('KeyE');if(down(2))fireKey('KeyB');if(down(12)||down(13)){const L=['S','M','H','W'];PAD.tyreI=(L.indexOf(P&&P.next||'M')+(down(12)?1:3))%4;pickTyre(L[PAD.tyreI])}}
  if(down(3))fireKey('KeyC');if(down(9))fireKey('Escape');if(down(8))fireKey('KeyM');
  // rumble: crashes, kerbs/grass and wheelspin
  if(P&&!P.dummy&&phase=='race'&&!paused){const dv=PAD.lastV-P.v;PAD.rumbleT-=dt;
   if(dv>45*dt&&pad.b<.3&&PAD.lastV>12){padRumble(1,.8,220);PAD.rumbleT=.25}
   else if(PAD.rumbleT<=0&&T&&typeof P.lat=='number'&&Math.abs(P.lat)>HW-.6&&P.v>8){padRumble(.15,.5,90);PAD.rumbleT=.1}
   else if(PAD.rumbleT<=0&&P.slip>.25){padRumble(0,.3,80);PAD.rumbleT=.1}}
  PAD.lastV=P?P.v:0}
 PAD.prev=gp.buttons.map((b,i)=>B(i))}
/* ---------- animations: screen wipes, menu entrance, live circuit thumbnails, HUD pops ---------- */
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const wipeEl=document.createElement('div');wipeEl.id='wipe';wipeEl.innerHTML='<b>APEX<em>GP</em></b><i></i>';document.body.appendChild(wipeEl);
let wiping=false,wq=null;
// covers the screen with a diagonal wipe, runs the queued screen changes while hidden (in order), then uncovers
function wipe(fn){if(RM){fn();return}if(wq){wq.push(fn);return}if(wiping){fn();return}wiping=true;wq=[fn];wipeEl.className='in';whoosh(.25,.45,400,2600);
 setTimeout(()=>{const q=wq;wq=null;try{q.forEach(f=>{try{f()}catch(e){console.error(e)}})}finally{requestAnimationFrame(()=>requestAnimationFrame(()=>{wipeEl.className='out';setTimeout(()=>{wipeEl.className='';wiping=false},520)}))}},380)}
function menuEnter(){const m=$('menu');if(RM)return;m.classList.remove('enter');void m.offsetWidth;
 m.querySelectorAll('.set').forEach(set=>[...set.children].forEach((el,k)=>el.style.setProperty('--d',k)));
 [...$('trks').children].forEach((el,k)=>el.style.setProperty('--d',k));m.classList.add('enter');clearTimeout(m._t);m._t=setTimeout(()=>m.classList.remove('enter'),1600)}
// live circuit thumbnails: the selected (and hovered) circuit draws itself in, then a glowing car laps it
let thumbSelT=0,thumbHover=null,thumbSel=-1;
$('trks').addEventListener('pointerover',e=>{const b=e.target.closest('.tc');thumbHover=b});$('trks').addEventListener('pointerleave',()=>{thumbHover=null});
function thumbFrame(now){requestAnimationFrame(thumbFrame);if(phase!='menu'||$('menu').style.display=='none')return;
 const cards=[...$('trks').children];if(S.track!==thumbSel){thumbSel=S.track;thumbSelT=now}
 const foc=document.activeElement&&document.activeElement.classList&&document.activeElement.classList.contains('tc')?document.activeElement:null;
 cards.forEach((b,i)=>{const c=b.querySelector('canvas');if(!c||!c._pts)return;const sel=b.classList.contains('sel'),hov=b===thumbHover||b===foc;
  if(!sel&&!hov){if(c._anim){c._anim=false;drawThumb(c,1,false,0)}return}c._anim=true;
  const prog=sel?Math.min(1,(now-thumbSelT)/700):1;drawThumb(c,RM?1:prog,sel,RM?0:now/1000*(sel?.16:.22)+i*.37)})}
function drawThumb(c,prog,sel,u){const g=c.getContext('2d'),P=c._pts,n=P.length;g.clearRect(0,0,200,120);g.fillStyle='#101116';g.fillRect(0,0,200,120);
 g.lineJoin='round';g.lineCap='round';
 // faint full outline, then the drawn-in part
 g.lineWidth=6;g.strokeStyle='rgba(255,255,255,.08)';g.beginPath();P.forEach((p,k)=>g[k?'lineTo':'moveTo'](p[0],p[1]));g.closePath();g.stroke();
 const m=Math.max(2,Math.round(n*prog));g.beginPath();for(let k=0;k<=m&&k<=n;k++){const p=P[k%n];g[k?'lineTo':'moveTo'](p[0],p[1])}
 g.lineWidth=7;g.strokeStyle=sel?'rgba(255,212,0,.22)':'rgba(255,255,255,.16)';g.stroke();g.lineWidth=2.6;g.strokeStyle=sel?'#ffd400':'#fff';g.stroke();
 g.fillStyle='#e10600';g.fillRect(P[0][0]-2,P[0][1]-6,4,12);
 if(u){const f=(u%1)*n,L=Math.round(n*.12);for(let k=L;k>=0;k--){const p=P[((Math.floor(f)-k)%n+n)%n],a=1-k/L;g.fillStyle=`rgba(${sel?'255,80,40':'0,229,255'},${a*.9})`;g.beginPath();g.arc(p[0],p[1],1.2+a*2.6,0,7);g.fill()}
  const p=P[Math.floor(f)%n];g.shadowColor=sel?'#ff5028':'#00e5ff';g.shadowBlur=12;g.fillStyle='#fff';g.beginPath();g.arc(p[0],p[1],3.4,0,7);g.fill();g.shadowBlur=0}}
requestAnimationFrame(thumbFrame);
// pop the button the player just picked
$('menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||RM)return;const d=b.dataset,k=Object.keys(d)[0];if(!k)return;
 setTimeout(()=>{const nb=$('menu').querySelector(`[data-${k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())}="${CSS.escape(d[k])}"]`);if(nb){nb.classList.remove('pop');void nb.offsetWidth;nb.classList.add('pop')}
  if(d.k!=null){const f=$('mfade');if(f){f.classList.remove('go');void f.offsetWidth;f.classList.add('go')}}},0)});
// HUD: position and lap counters pop when they change
[['pos','pp'],['pLap','pp']].forEach(([id,cl])=>{const el=$(id);if(!el)return;let last=el.textContent;new MutationObserver(()=>{if(el.textContent===last)return;const up=parseInt(el.textContent.replace(/\D/g,''))<parseInt(last.replace(/\D/g,''));last=el.textContent;if(RM)return;el.classList.remove(cl,'gain');void el.offsetWidth;el.classList.add(cl);if(id=='pos'&&up)el.classList.add('gain')}).observe(el,{childList:true,characterData:true,subtree:true})});
/* ---------- Track Builder ---------- */
const TB={cv:$('tbCv'),ed:null,sel:-1,view:{x:0,z:-150,s:.5},drag:null,hist:[],val:null,delId:null,dirty:false};
const TB_SHAPES={classic:['Classic',[[0,0],[360,0],[560,-40],[640,-200],[540,-360],[300,-380],[100,-300],[-100,-380],[-320,-330],[-470,-180],[-460,-50],[-300,0]]],
 oval:['Speed oval',[[0,0],[360,0],[700,60],[830,300],[700,540],[360,610],[0,610],[-340,610],[-660,540],[-790,300],[-650,70],[-300,0]]],
 twisty:['Twisty',[[0,0],[360,0],[520,-60],[520,-200],[400,-260],[300,-200],[200,-280],[240,-420],[120,-520],[-40,-470],[-60,-340],[-180,-300],[-320,-380],[-460,-300],[-440,-140],[-460,-40],[-300,0]]],
 mega:['Mega 33 km',[[0,0],[360,0],[3000,-200],[6000,-1500],[7000,-4000],[5500,-6500],[2000,-7200],[-1500,-6800],[-4500,-5500],[-6200,-3000],[-5200,-800],[-2500,-60],[-300,0]]],
 small:['Small loop',[[0,0],[360,0],[520,-100],[520,-300],[360,-420],[0,-420],[-300,-420],[-480,-300],[-480,-100],[-300,0]]]};
const LOCK=(cp,k)=>k==0||k==1||k==cp.length-1;
function tbCurve(cp){return new THREE.CatmullRomCurve3(cp.map(p=>new THREE.Vector3(p[0],0,p[1])),true,'centripetal')}
// checks the layout the same way the game builds it: length, tight corners, crossings, a straight start
function tbValidate(cp){const cv=tbCurve(cp),L=cv.getLength(),N=Math.max(60,Math.round(L/4)),ds=L/N,sp=cv.getSpacedPoints(N),X=new Float32Array(N),Z=new Float32Array(N),AN=new Float32Array(N),K=new Float32Array(N),KS=new Float32Array(N);
 for(let i=0;i<N;i++){X[i]=sp[i].x;Z[i]=sp[i].z}for(let i=0;i<N;i++){const a=(i+1)%N,b=(i-1+N)%N;AN[i]=Math.atan2(Z[a]-Z[b],X[a]-X[b])}
 for(let i=0;i<N;i++)K[i]=wr(AN[(i+1)%N]-AN[(i-1+N)%N])/(2*ds);for(let i=0;i<N;i++){let s=0;for(let d=-5;d<=5;d++)s+=K[(i+d+N)%N];KS[i]=s/11}
 const iss=[],mark=(i,msg)=>{if(!iss.some(o=>o.msg==msg&&Math.hypot(o.x-X[i],o.z-Z[i])<80))iss.push({x:X[i],z:Z[i],msg})};
 for(let i=0;i<N;i++)if(Math.abs(KS[i])>1/16)mark(i,'Corner too tight');
 const cell=45,G=new Map();for(let i=0;i<N;i++){const k=Math.floor(X[i]/cell)+','+Math.floor(Z[i]/cell);(G.get(k)||G.set(k,[]).get(k)).push(i)}
 const gap=Math.ceil(140/ds);for(let i=0;i<N;i+=2){const cx=Math.floor(X[i]/cell),cz=Math.floor(Z[i]/cell);let hit=false;
  for(let a=-1;a<=1&&!hit;a++)for(let b=-1;b<=1&&!hit;b++){const l=G.get((cx+a)+','+(cz+b));if(!l)continue;for(const j of l){const di=Math.min(Math.abs(i-j),N-Math.abs(i-j));if(di>gap&&Math.hypot(X[i]-X[j],Z[i]-Z[j])<42){hit=true;break}}}
  if(hit)mark(i,'Road crosses or runs too close to itself')}
 for(let i=0;i<N;i++){const s=i*ds>L/2?i*ds-L:i*ds;if(s>-240&&s<320&&Math.abs(KS[i])>.004){mark(i,'Keep the start straight straight');break}}
 let turns=0;for(let i=0;i<N;i++){const k=Math.abs(KS[i]);if(k<.006)continue;let pk=true;for(let d=-30;d<=30;d++)if(d&&Math.abs(KS[(i+d+N)%N])>k){pk=false;break}if(pk)turns++}
 let lng=0,run=0;for(let k=0;k<N*2;k++){if(Math.abs(KS[k%N])<.0015){run++;lng=Math.max(lng,Math.min(run,N))}else run=0}
 return{L,N,X,Z,turns,straight:lng*ds,iss,ok:!iss.length}}
function tbFit(){const cp=TB.ed.cp;let a=1e9,b=-1e9,c=1e9,d=-1e9;cp.forEach(p=>{a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])});
 const r=TB.cv.getBoundingClientRect(),panel=innerWidth>820?Math.min(380,innerWidth*.34)+24:0,W=r.width-panel-80,H=innerWidth>820?r.height-160:r.height*.55-90;
 TB.view.s=clamp(Math.min(W/(b-a+200),H/(d-c+200)),.002,3);TB.view.x=(a+b)/2+panel/2/TB.view.s;TB.view.z=(c+d)/2+(innerWidth>820?0:r.height*.2/TB.view.s);tbDraw()}
const tbW2S=(x,z)=>{const r=TB.cv.getBoundingClientRect();return[(x-TB.view.x)*TB.view.s+r.width/2,(z-TB.view.z)*TB.view.s+r.height/2]};
const tbS2W=(sx,sy)=>{const r=TB.cv.getBoundingClientRect();return[(sx-r.width/2)/TB.view.s+TB.view.x,(sy-r.height/2)/TB.view.s+TB.view.z]};
function tbDraw(){const c=TB.cv,r=c.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);if(c.width!=Math.round(r.width*dpr)||c.height!=Math.round(r.height*dpr)){c.width=Math.round(r.width*dpr);c.height=Math.round(r.height*dpr)}
 const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);const W=r.width,H=r.height,v=TB.view,ed=TB.ed;
 g.fillStyle='#14161b';g.fillRect(0,0,W,H);
 // grid: 100 m squares
 const step=v.s<.012?5000:v.s<.04?1000:v.s<.12?500:100;const[x0,z0]=tbS2W(0,0),[x1,z1]=tbS2W(W,H);
 for(let x=Math.floor(x0/step)*step;x<=x1;x+=step){const sx=tbW2S(x,0)[0];g.strokeStyle=x%(step*5)==0?'#262a33':'#1c1f26';g.lineWidth=1;g.beginPath();g.moveTo(sx,0);g.lineTo(sx,H);g.stroke()}
 for(let z=Math.floor(z0/step)*step;z<=z1;z+=step){const sy=tbW2S(0,z)[1];g.strokeStyle=z%(step*5)==0?'#262a33':'#1c1f26';g.beginPath();g.moveTo(0,sy);g.lineTo(W,sy);g.stroke()}
 const V=TB.val;if(!V)return;const N=V.N,P=i=>tbW2S(V.X[i%N],V.Z[i%N]);
 const path=()=>{g.beginPath();for(let i=0;i<=N;i++){const[a,b]=P(i);i?g.lineTo(a,b):g.moveTo(a,b)}};
 g.lineJoin='round';g.lineCap='round';
 g.strokeStyle='#2f5a2a';g.lineWidth=Math.max(6,(HW*2+14)*v.s);path();g.stroke();
 g.strokeStyle='#e9e9e6';g.lineWidth=Math.max(4,(HW*2+1.6)*v.s);path();g.stroke();
 g.strokeStyle='#3b3e45';g.lineWidth=Math.max(3,HW*2*v.s);path();g.stroke();
 // pit lane on the start straight
 const ds=V.L/N;g.strokeStyle='rgba(255,170,0,.8)';g.lineWidth=Math.max(2,6*v.s);g.beginPath();let st=false;
 for(let k=Math.round(-210/ds);k<=Math.round(290/ds);k++){const i=(k+N)%N,a=(i+1)%N,b=(i-1+N)%N,tx=V.X[a]-V.X[b],tz=V.Z[a]-V.Z[b],l=Math.hypot(tx,tz),o=PIT.PLB,[sx,sy]=tbW2S(V.X[i]-tz/l*o,V.Z[i]+tx/l*o);st?g.lineTo(sx,sy):g.moveTo(sx,sy);st=true}g.stroke();
 // direction arrows every 350 m
 g.fillStyle='rgba(255,255,255,.55)';for(let k=Math.round(120/ds);k<N;k+=Math.round(350/ds)){const[a,b]=P(k),[c2,d2]=P(k+2),an=Math.atan2(d2-b,c2-a);g.save();g.translate(a,b);g.rotate(an);g.beginPath();g.moveTo(7,0);g.lineTo(-5,-5);g.lineTo(-5,5);g.fill();g.restore()}
 // start / finish line
 {const[a,b]=P(0),[c2,d2]=P(1),an=Math.atan2(d2-b,c2-a),w=Math.max(8,HW*2*v.s);g.save();g.translate(a,b);g.rotate(an);for(let k=0;k<6;k++)for(let j=0;j<2;j++){g.fillStyle=(k+j)%2?'#fff':'#111';g.fillRect(j*4-4,-w/2+k*w/6,4,w/6)}g.restore();
  g.fillStyle='#fff';g.font='700 12px Barlow,sans-serif';g.fillText('START',a-16,b-w/2-8)}
 // problems
 V.iss.forEach(o=>{if(o.x==null)return;const[a,b]=tbW2S(o.x,o.z);g.strokeStyle='#ff3b30';g.lineWidth=3;g.beginPath();g.arc(a,b,16,0,7);g.stroke();g.fillStyle='#ff3b30';g.font='800 16px Barlow,sans-serif';g.fillText('!',a-3,b+6)});
 // control points
 ed.cp.forEach((p,k)=>{const[a,b]=tbW2S(p[0],p[1]),lk=LOCK(ed.cp,k);g.lineWidth=3;
  if(lk){g.fillStyle='#9aa0ad';g.strokeStyle='#fff';g.lineWidth=2;g.fillRect(a-7,b-7,14,14);g.strokeRect(a-7,b-7,14,14)}else{g.fillStyle=k==TB.sel?'#ffd400':'#fff';g.strokeStyle=k==TB.sel?'#111':'#e10600';g.beginPath();g.arc(a,b,k==TB.sel?11:9,0,7);g.fill();g.stroke()}});
 // scale bar
 const bar=v.s<.006?20000:v.s<.02?5000:v.s<.12?1000:v.s<.4?500:100,bw=bar*v.s;g.fillStyle='rgba(255,255,255,.7)';g.fillRect(80,H-96,bw,3);g.font='600 12px Barlow,sans-serif';g.fillText(bar>=1000?bar/1000+' km':bar+' m',80,H-104)}
function tbInfo(){const V=TB.val;$('tbStats').innerHTML=`<div><em>${V.L>=100000?Math.round(V.L/1000):(V.L/1000).toFixed(2)} km</em><span>Length</span></div><div><em>${V.turns}</em><span>Corners</span></div><div><em>${V.straight>=1000?(V.straight/1000).toFixed(1)+' km':Math.round(V.straight)+' m'}</em><span>Longest straight</span></div>`;
 $('tbMsg').innerHTML=V.ok?'<span class="ok">✓ Ready to race</span>':V.iss.map(o=>`<span class="bad">⚠ ${esc(o.msg)}</span>`).filter((v,i,a)=>a.indexOf(v)==i).join('')}
function tbUpd(full){TB.val=tbValidate(TB.ed.cp);tbDraw();if(full!==false)tbInfo()}
function tbPush(){TB.hist.push(JSON.stringify(TB.ed.cp));if(TB.hist.length>60)TB.hist.shift();TB.dirty=true}
function tbList(){$('tbList').innerHTML=MYTR.map(t=>`<button class="gcar${TB.ed&&t.id==TB.ed.id?' sel':''}" data-tid="${esc(t.id)}"><span>${esc(t.name)}</span></button>`).join('')+(TB.ed&&!MYTR.some(t=>t.id==TB.ed.id)?`<button class="gcar sel"><span>${esc(TB.ed.name||'New track')} (not saved)</span></button>`:'');
 $('tbDel').disabled=!(TB.ed&&MYTR.some(t=>t.id==TB.ed.id));$('tbName').value=TB.ed.name;
 $('tbTheme').innerHTML=TB_THEMES.map(([k,n])=>`<button class="${TB.ed.theme==k?'sel':''}" data-th="${k}">${esc(n.split(' · ')[0])}</button>`).join('');
 $('tbShape').innerHTML=Object.entries(TB_SHAPES).map(([k,v])=>`<button data-sh="${k}">${v[0]}</button>`).join('')}
function tbNewEd(cp,name){return{id:'c_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:name||'My Circuit '+(MYTR.length+1),theme:'day',cp:cp.map(p=>p.slice()),v:1}}
function tbLoad(ed){TB.ed=ed;TB.sel=-1;TB.hist=[];TB.dirty=false;tbList();tbUpd();tbFit()}
function openTrackBuilder(){if(S.mode=='mp'&&'openTrackBuilder'=='startRace'){openTrackBuilder0();return}wipe(()=>{openTrackBuilder0();if(/^(toMenu|closeGarage|closeTrackBuilder)$/.test('openTrackBuilder'))menuEnter()})}
function openTrackBuilder0(){initSnd();phase='trackb';$('menu').style.display='none';$('tb').style.display='block';
 const cur=A.TRACKS[S.track],mine=cur&&cur.custom&&MYTR.find(t=>t.id==cur.id);tbLoad(mine?JSON.parse(JSON.stringify(mine)):(MYTR[0]?JSON.parse(JSON.stringify(MYTR[0])):tbNewEd(TB_SHAPES.classic[1])))}
function closeTrackBuilder(){if(S.mode=='mp'&&'closeTrackBuilder'=='startRace'){closeTrackBuilder0();return}wipe(()=>{closeTrackBuilder0();if(/^(toMenu|closeGarage|closeTrackBuilder)$/.test('closeTrackBuilder'))menuEnter()})}
function closeTrackBuilder0(){phase='menu';$('tb').style.display='none';$('tbConfirm').style.display='none';$('menu').style.display='flex';drawMenu();loadTrack(trackIdx());setupDemo()}
function tbSave(){const ed=TB.ed;if(!TB.val.ok){$('tbMsg').insertAdjacentHTML('afterbegin','<span class="bad">Fix the problems marked in red before saving.</span>');return false}
 ed.name=(($('tbName').value||'').replace(/[\u0000-\u001f]/g,'').trim()||'My Circuit').slice(0,28);ed.v=(ed.v||0)+1;
 const k=MYTR.findIndex(t=>t.id==ed.id),copy=JSON.parse(JSON.stringify(ed));if(k<0)MYTR.push(copy);else MYTR[k]=copy;saveTr();
 const def=toDef(copy),ti=A.TRACKS.findIndex(t=>t.id==ed.id);let idx;if(ti<0){const sh=A.TRACKS.findIndex(t=>t.id=='mp_shared');if(sh>=0){A.TRACKS.splice(sh,0,def);idx=sh}else{A.TRACKS.push(def);idx=A.TRACKS.length-1}}else{A.TRACKS[ti]=def;idx=ti}
 if(T&&T.def&&T.def.id==ed.id)T.key='';TB.dirty=false;tbList();tbToast('Saved "'+ed.name+'"');return idx}
function tbDelete(){const id=TB.delId;$('tbConfirm').style.display='none';const k=MYTR.findIndex(t=>t.id==id);if(k<0)return;const cur=A.TRACKS[S.track];MYTR.splice(k,1);saveTr();
 const ti=A.TRACKS.findIndex(t=>t.id==id);if(ti>=0){A.TRACKS.splice(ti,1);if(cur&&cur.id==id)S.track=0;else if(S.track>ti)S.track--;if(MP.lobby&&MP.host){if(MP.lobby.trk==ti)MP.lobby.trk=0;else if(MP.lobby.trk>ti)MP.lobby.trk--}}
 delete BESTS[id];delete TRAPS[id];try{localStorage.removeItem('apexgp_g_'+id)}catch(e){}save();if(T&&T.def&&T.def.id==id)T.key='';
 tbLoad(MYTR[0]?JSON.parse(JSON.stringify(MYTR[0])):tbNewEd(TB_SHAPES.classic[1]))}
// editing helpers
function tbSmooth(){tbPush();const cp=TB.ed.cp,n=cp.length,o=cp.map(p=>p.slice());for(let k=0;k<n;k++){if(LOCK(cp,k))continue;const a=o[(k-1+n)%n],b=o[(k+1)%n];cp[k]=[o[k][0]*.5+(a[0]+b[0])*.25,o[k][1]*.5+(a[1]+b[1])*.25]}tbUpd()}
function tbScale(f){tbPush();TB.ed.cp.forEach((p,k)=>{if(LOCK(TB.ed.cp,k))return;p[0]*=f;p[1]*=f});tbUpd();tbFit()}
function tbRandom(){for(let a=0;a<120;a++){const n=6+((Math.random()*7)|0),Rx=380+Math.random()*420,Rz=260+Math.random()*300,cx=40+Math.random()*60,cz=-Rz*.92,cp=[[0,0],[360,0]];
  for(let k=0;k<n;k++){const th=(-25+235*(k+.5)/n)*Math.PI/180,j=.72+Math.random()*.45;cp.push([Math.round(cx+Math.cos(th)*Rx*j),Math.round(Math.min(-70,cz-Math.sin(th)*Rz*j))])}
  cp.push([-300,0]);if(tbValidate(cp).ok){tbPush();TB.ed.cp=cp;TB.sel=-1;tbUpd();tbFit();return}}tbToast('Try again')}
let tbTT=0;function tbToast(t){const el=$('tbToast');el.textContent=t;el.classList.add('show');clearTimeout(tbTT);tbTT=setTimeout(()=>el.classList.remove('show'),1800)}
function tbHit(sx,sy){const cp=TB.ed.cp;let best=-1,bd=20;cp.forEach((p,k)=>{const[a,b]=tbW2S(p[0],p[1]),d=Math.hypot(a-sx,b-sy);if(d<bd){bd=d;best=k}});return best}
function tbInsertAt(sx,sy){const cp=TB.ed.cp,n=cp.length,cv=tbCurve(cp),M=n*40;let bu=-1,bd=Math.max(14,HW*TB.view.s+10);
 for(let i=0;i<M;i++){const u=i/M,p=cv.getPoint(u),[a,b]=tbW2S(p.x,p.z),d=Math.hypot(a-sx,b-sy);if(d<bd){bd=d;bu=u}}
 if(bu<0)return -1;const seg=Math.floor(bu*n);if(seg==0||seg==n-1){tbToast('The start straight stays straight');return -2}if(n>=200){tbToast('That is the maximum number of corners');return -2}
 const[x,z]=tbS2W(sx,sy);tbPush();cp.splice(seg+1,0,[x,z]);return seg+1}
const tbPt=e=>{const r=TB.cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const tbPtrs=new Map();
TB.cv.addEventListener('pointerdown',e=>{TB.cv.setPointerCapture(e.pointerId);const[x,y]=tbPt(e);tbPtrs.set(e.pointerId,[x,y]);
 if(tbPtrs.size==2){const[p1,p2]=[...tbPtrs.values()];TB.drag={pinch:Math.hypot(p1[0]-p2[0],p1[1]-p2[1]),s0:TB.view.s};return}
 const k=tbHit(x,y);if(k>=0){if(LOCK(TB.ed.cp,k)){tbToast('The start straight is fixed so the pit lane fits');TB.drag={pan:[x,y,TB.view.x,TB.view.z]};return}TB.sel=k;tbPush();TB.drag={pt:k};tbDraw();return}
 const ins=tbInsertAt(x,y);if(ins>=0){TB.sel=ins;TB.drag={pt:ins};tbUpd();return}
 TB.sel=-1;TB.drag={pan:[x,y,TB.view.x,TB.view.z]};tbDraw()});
TB.cv.addEventListener('pointermove',e=>{if(!TB.drag||!tbPtrs.has(e.pointerId))return;const[x,y]=tbPt(e);tbPtrs.set(e.pointerId,[x,y]);const d=TB.drag;
 if(d.pinch&&tbPtrs.size==2){const[p1,p2]=[...tbPtrs.values()];TB.view.s=clamp(d.s0*Math.hypot(p1[0]-p2[0],p1[1]-p2[1])/d.pinch,.002,3);tbDraw();return}
 if(d.pt!=null){const[wx,wz]=tbS2W(x,y);TB.ed.cp[d.pt]=[clamp(wx,-50000,50000),clamp(wz,-50000,50000)];tbUpd(false);return}
 if(d.pan){TB.view.x=d.pan[2]-(x-d.pan[0])/TB.view.s;TB.view.z=d.pan[3]-(y-d.pan[1])/TB.view.s;tbDraw()}});
const tbUp=e=>{tbPtrs.delete(e.pointerId);if(TB.drag&&TB.drag.pt!=null)tbInfo();if(tbPtrs.size==0)TB.drag=null};
TB.cv.addEventListener('pointerup',tbUp);TB.cv.addEventListener('pointercancel',tbUp);
TB.cv.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=tbPt(e),[wx,wz]=tbS2W(x,y);TB.view.s=clamp(TB.view.s*Math.exp(-e.deltaY*.0015),.002,3);const[nx,nz]=tbS2W(x,y);TB.view.x+=wx-nx;TB.view.z+=wz-nz;tbDraw()},{passive:false});
$('tbZin').onclick=()=>{TB.view.s=clamp(TB.view.s*1.25,.002,3);tbDraw()};$('tbZout').onclick=()=>{TB.view.s=clamp(TB.view.s/1.25,.002,3);tbDraw()};$('tbFit').onclick=tbFit;
$('tbUndo').onclick=()=>{const h=TB.hist.pop();if(h){TB.ed.cp=JSON.parse(h);TB.sel=-1;tbUpd()}};
$('tbRem').onclick=()=>{const k=TB.sel,cp=TB.ed.cp;if(k<0||LOCK(cp,k)){tbToast('Tap a white dot first');return}if(cp.length<=6){tbToast('A track needs at least 6 points');return}tbPush();cp.splice(k,1);TB.sel=-1;tbUpd()};
$('tbSmooth').onclick=tbSmooth;$('tbBig').onclick=()=>tbScale(1.25);$('tbSmall').onclick=()=>tbScale(1/1.25);$('tbRand').onclick=tbRandom;
$('tbName').oninput=e=>{TB.ed.name=e.target.value.slice(0,28);TB.dirty=true};
$('tbPanel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.th){TB.ed.theme=d.th;TB.dirty=true;tbList()}
 if(d.sh){tbPush();TB.ed.cp=TB_SHAPES[d.sh][1].map(p=>p.slice());TB.sel=-1;tbUpd();tbFit()}
 if(d.tid){const t=MYTR.find(t=>t.id==d.tid);if(t)tbLoad(JSON.parse(JSON.stringify(t)))}});
$('tbNew').onclick=()=>tbLoad(tbNewEd(TB_SHAPES.classic[1]));
$('tbCopy').onclick=()=>{const c=tbNewEd(TB.ed.cp,(TB.ed.name||'Track')+' copy');c.theme=TB.ed.theme;tbLoad(c)};
$('tbDel').onclick=()=>{if(!MYTR.some(t=>t.id==TB.ed.id))return;TB.delId=TB.ed.id;$('tbDelName').textContent=TB.ed.name;$('tbConfirm').style.display='flex';$('tbDelNo').focus()};
$('tbDelNo').onclick=()=>{$('tbConfirm').style.display='none'};$('tbDelYes').onclick=tbDelete;
$('tbSave').onclick=()=>tbSave();
$('tbRace').onclick=()=>{const idx=tbSave();if(idx===false)return;S.track=idx;if(S.mode=='champ'||S.mode=='tut'||S.mode=='mp')S.mode='gp';save();closeTrackBuilder();setTimeout(()=>$('startBtn').click(),60)};
$('tbBack').onclick=closeTrackBuilder;$('trackBtn').onclick=openTrackBuilder;
addEventListener('resize',()=>{if(phase=='trackb')tbDraw()});
/* ---------- pit crew: 17 animated mechanics per team, all instanced (cheap on phones) ---------- */
const NCR=17,CRW=TEAMS.length;
function mergeG(list){const pos=[],nrm=[];list.forEach(g=>{g=g.index?g.toNonIndexed():g;g.computeVertexNormals&&!g.attributes.normal&&g.computeVertexNormals();pos.push(...g.attributes.position.array);nrm.push(...g.attributes.normal.array)});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));return g}
const V2=a=>a.map(p=>new THREE.Vector2(p[0],p[1]));
const crG={legs:mergeG([-.1,.1].flatMap(x=>{const l=new THREE.CylinderGeometry(.085,.07,.78,8);l.translate(x,.43,0);const b=new THREE.BoxGeometry(.13,.08,.26);b.translate(x,.04,.05);return[l,b]}).concat([(()=>{const h=new THREE.CylinderGeometry(.19,.17,.16,10);h.scale(1,1,.65);h.translate(0,.76,0);return h})()])),
 torso:(()=>{const g=new THREE.LatheGeometry(V2([[0,0],[.19,0],[.21,.22],[.25,.46],[.26,.56],[.15,.63],[.06,.66]]),10);g.scale(1,1,.64);return g})(),
 head:(()=>{const g=new THREE.SphereGeometry(.17,14,10);g.scale(1,1.05,1.08);return g})(),
 visor:(()=>{const g=new THREE.SphereGeometry(.176,14,6,Math.PI/2-.95,1.9,1.05,.55);g.scale(1,1.05,1.08);return g})(),
 arm:mergeG([(()=>{const g=new THREE.CylinderGeometry(.065,.055,.52,7);g.translate(0,-.26,0);return g})(),(()=>{const g=new THREE.SphereGeometry(.068,7,5);g.translate(0,-.55,0);return g})(),(()=>{const g=new THREE.SphereGeometry(.075,7,5);return g})()]),
 gun:mergeG([(()=>{const g=new THREE.CylinderGeometry(.07,.07,.3,10);g.rotateX(Math.PI/2);g.translate(0,0,.2);return g})(),(()=>{const g=new THREE.BoxGeometry(.06,.16,.08);g.translate(0,-.08,.1);return g})()]),
 tyre:(()=>{const g=new THREE.CylinderGeometry(.34,.34,.34,16);g.rotateZ(Math.PI/2);return g})(),
 jack:mergeG([(()=>{const g=new THREE.BoxGeometry(.08,.08,1.6);g.translate(0,0,.8);return g})(),(()=>{const g=new THREE.BoxGeometry(.5,.12,.22);g.translate(0,-.02,1.62);return g})(),(()=>{const g=new THREE.BoxGeometry(.3,.06,.06);g.translate(0,0,0);return g})()]),
 pole:(()=>{const g=new THREE.CylinderGeometry(.022,.022,1.3,6);g.translate(0,.65,0);return g})(),
 sign:(()=>{const g=new THREE.CylinderGeometry(.3,.3,.05,20);g.rotateX(Math.PI/2);g.translate(0,1.32,0);return g})()};
const crCnt={legs:NCR,torso:NCR,head:NCR,visor:NCR,arm:NCR*2,gun:4,tyre:8,jack:2,pole:1,sign:1},CRI={};
for(const k in crCnt){const m=new THREE.InstancedMesh(crG[k],k=='visor'||k=='head'?new THREE.MeshStandardMaterial({color:0xffffff,metalness:k=='visor'?.9:.2,roughness:k=='visor'?.08:.3}):new THREE.MeshLambertMaterial({color:0xffffff}),crCnt[k]*CRW);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;if(k=='torso'||k=='legs')m.castShadow=true;scene.add(m);CRI[k]=m}
const _c=new THREE.Color();
function crewColors(){for(let t=0;t<CRW;t++){const tm=teamObj(t),acc=(S.custom&&t==S.team)?hx(S.car.h):tm.a;
  for(let j=0;j<NCR;j++){const i=t*NCR+j;CRI.legs.setColorAt(i,_c.setHex(tm.c).multiplyScalar(.5));CRI.torso.setColorAt(i,_c.setHex(tm.c).multiplyScalar(.82));CRI.arm.setColorAt(i*2,_c);CRI.arm.setColorAt(i*2+1,_c);CRI.head.setColorAt(i,_c.setHex(acc));CRI.visor.setColorAt(i,_c.setHex(0x101218))}
  for(let j=0;j<4;j++)CRI.gun.setColorAt(t*4+j,_c.setHex(0x1c1c20));
  for(let j=0;j<8;j++)CRI.tyre.setColorAt(t*8+j,_c.setHex(j<4?0x161616:tm.c));
  CRI.jack.setColorAt(t*2,_c.setHex(0xd0d4da));CRI.jack.setColorAt(t*2+1,_c);CRI.pole.setColorAt(t,_c.setHex(0xbbbbbb));CRI.sign.setColorAt(t,_c.setHex(0xe01010))}
 for(const k in CRI)CRI[k].instanceColor.needsUpdate=true}
const WX=[1.88,1.88,-1.62,-1.62],WL=[.86,-.86,.86,-.86];
const sm01=(a,b,u)=>{const k=clamp((u-a)/(b-a),0,1);return k*k*(3-2*k)};
const lerpP=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];
// pose of mechanic j at stop progress u (u<0 = waiting for the car, u>1 = car gone). Returns {p:[ds,dl],f:[face ds,dl],cr,aL,aR,gun,tyre,lift}
function crewPose(j,u,w8){
 if(j<12){const w=j%4,sg=WL[w]>0?1:-1,x=WX[w],l=WL[w],ready=u<0;const face=[0,-sg];
  if(j<4){// wheel gunner
   const p=[x,l+sg*(ready?1.15:.62)];const done=u>.78;
   return{p,f:face,cr:ready?.1:done?.25:.75,aL:done&&u<1.4?2.9:ready?.3:1.05,aR:ready?.5:1.05,gun:1}}
  if(j<8){// takes the old wheel off
   const a=[x-.55,l+sg*(ready?1.9:1.4)],b=[x-.08,l+sg*.95],c=[x-1.2,l+sg*2.8];
   const p=u<.3?a:u<.4?lerpP(a,b,sm01(.3,.4,u)):lerpP(b,c,sm01(.42,.64,u));
   return{p,f:u>.45&&u<.64?[-.6,sg]:face,cr:u>.3&&u<.45?.55:.15,aL:u>.33?1.15:.4,aR:u>.33?1.15:.4,tyre:u>.33&&u<1.5?1:0}}
  // brings the new wheel on
  const a=[x+.55,l+sg*(ready?1.9:1.45)],b=[x+.05,l+sg*.95],c=[x+.95,l+sg*1.9];
  const p=u<.36?a:u<.5?lerpP(a,b,sm01(.36,.5,u)):lerpP(b,c,sm01(.54,.7,u));
  return{p,f:face,cr:u>.4&&u<.56?.5:.15,aL:u<.52?1.15:.35,aR:u<.52?1.15:.35,tyre:u<.52?2:0}}
 if(j==12||j==13){const fr=j==12,x=fr?4.05:-3.55,lift=sm01(0,.07,u)*(1-sm01(.8,.87,u));
  return{p:[x,0],f:[fr?-1:1,0],cr:.2+lift*.3,aL:.9+lift*.5,aR:.9+lift*.5,jack:1,lift}}
 if(j==14){const go=u>.93;return{p:[3.1,2.1],f:[-.3,-1],cr:0,aL:.2,aR:go?2.6:1.5,sign:go?2:1}}
 const sg=j==15?1:-1;return{p:[.15,sg*(u<0?1.9:1.5)],f:[0,-sg],cr:u<0?.1:.45,aL:u<0?.3:1.35,aR:u<0?.3:1.35}}
let crews=[];
function buildCrews(){crews=TEAMS.map((tm,k)=>{const box=PIT.BOX0+k*PIT.BOXD,o=posFromS(box,PIT.PLB),i=o.i,A0=T.ANG[i];
  const tx=Math.cos(A0),tz=Math.sin(A0),nx=T.NX[i],nz=T.NZ[i],sig=Math.sign(-Math.sin(A0)*nx+Math.cos(A0)*nz)||1;
  const idle=[];for(let j=0;j<NCR;j++)idle.push([-6.4+j*.8,PIT.GAR+1.4-PIT.PLB]);
  const cr={k,box,ox:o.x,oz:o.z,tx,tz,nx,nz,sig,idle,st:0,t:0,D:1.9,u:-1,car:null,figs:idle.map(p=>({p:p.slice(),yaw:Math.atan2(nx,nz)})),moving:true,snd:0,best:0};
  return cr});
 crews.forEach(cr=>layCrew(cr,0,0,true))}
const W_=(cr,ds,dl)=>[cr.ox+cr.tx*ds+cr.nx*dl,cr.oz+cr.tz*ds+cr.nz*dl];
const _m=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(0,0,0,'YXZ'),_v=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1),_Z=new THREE.Vector3(0,0,0);
function setM(mesh,i,x,y,z,ry,rx,sx,sy){_e.set(rx||0,ry,0);_q.setFromEuler(_e);_s.set(sx||1,sy||1,sx||1);_m.compose(_v.set(x,y,z),_q,_s);mesh.setMatrixAt(i,_m)}
function hideM(mesh,i){_m.makeScale(0,0,0);mesh.setMatrixAt(i,_m)}
// place one mechanic: world x,z, yaw, crouch, arm angles; returns hand info for tools
function placeFig(i,x,z,yaw,cr,aL,aR,bob){const ly=.82*(1-.42*cr),ty=ly+bob,lean=cr*.55;
 setM(CRI.legs,i,x,0,z,yaw,0,1,1-.42*cr);setM(CRI.torso,i,x,ty,z,yaw,lean);
 const c=Math.cos(yaw),s=Math.sin(yaw),fwd=Math.sin(lean)*.62,shY=ty+Math.cos(lean)*.56,hx_=x+s*fwd,hz=z+c*fwd;
 setM(CRI.head,i,x+s*(fwd+.05),shY+.2,z+c*(fwd+.05),yaw);setM(CRI.visor,i,x+s*(fwd+.05),shY+.2,z+c*(fwd+.05),yaw);
 const sx=c*.31,sz=-s*.31;setM(CRI.arm,i*2,hx_+sx,shY,hz+sz,yaw,-aL);setM(CRI.arm,i*2+1,hx_-sx,shY,hz-sz,yaw,-aR);
 return{shY,hx:hx_,hz,c,s,sx,sz}}
function layCrew(cr,u,dt,force,tsec){const base=cr.k*NCR;let moved=false;
 for(let j=0;j<NCR;j++){const f=cr.figs[j];let tg,pose=null;
  if(cr.st==0){tg=cr.idle[j]}else{pose=crewPose(j,cr.st==1?-1:u);tg=pose.p}
  const k=force?1:Math.min(1,dt*(cr.st==2?14:cr.st==1?5:3.2)),dx=(tg[0]-f.p[0]),dl=(tg[1]-f.p[1]),dist=Math.hypot(dx,dl);
  f.p[0]+=dx*k;f.p[1]+=dl*k;if(dist>.03)moved=true;
  const [wx,wz]=W_(cr,f.p[0],f.p[1]);let fy;
  if(dist>.35&&cr.st!=2){const v=W_(cr,tg[0],tg[1]);fy=Math.atan2(v[0]-wx,v[1]-wz)}
  else if(pose){const v=W_(cr,f.p[0]+pose.f[0],f.p[1]+pose.f[1]);fy=Math.atan2(v[0]-wx,v[1]-wz)}
  else fy=Math.atan2(cr.nx,cr.nz);
  f.yaw+=wr(fy-f.yaw)*(force?1:Math.min(1,dt*10));
  const walk=dist>.08&&!force?Math.abs(Math.sin((tsec||0)*12+j))*.06:0,cheer=cr.st==3&&cr.t<1.2&&j!=14?Math.abs(Math.sin((tsec||0)*9+j*1.7))*.18:0;
  const P_=pose||{cr:0,aL:.15,aR:.15};
  const aL=cheer?2.8:P_.aL,aR=cheer&&j!=14?2.8:P_.aR;
  const h=placeFig(base+j,wx,wz,f.yaw,P_.cr,aL,aR,walk+cheer);
  // tools
  if(j<4){const gi=cr.k*4+j;if(cr.st==0)hideM(CRI.gun,gi);else{_e.set(-aR,f.yaw,0);_q.setFromEuler(_e);_v.set(0,-.56,0).applyQuaternion(_q);setM(CRI.gun,gi,h.hx-h.sx+_v.x,h.shY+_v.y,h.hz-h.sz+_v.z,f.yaw,-(aR-Math.PI/2))}}
  if(j>=4&&j<12){const w=j%4,ti=cr.k*8+(j<8?w:4+w);
   if(pose&&pose.tyre)setM(CRI.tyre,ti,h.hx+h.s*.42,h.shY-.42,h.hz+h.c*.42,f.yaw+Math.PI/2);else hideM(CRI.tyre,ti)}
  if(j==12||j==13){const ji=cr.k*2+(j-12);if(cr.st==0)hideM(CRI.jack,ji);else{const lift=pose.lift||0;setM(CRI.jack,ji,h.hx+h.s*.15,.62-lift*.25,h.hz+h.c*.15,f.yaw,-.32+lift*.35)}}
  if(j==14){if(cr.st==0){hideM(CRI.pole,cr.k);hideM(CRI.sign,cr.k)}else{_e.set(-aR,f.yaw,0);_q.setFromEuler(_e);_v.set(0,-.5,0).applyQuaternion(_q);const px=h.hx-h.sx+_v.x,py=h.shY+_v.y-.6,pz=h.hz-h.sz+_v.z;
   setM(CRI.pole,cr.k,px,py,pz,f.yaw);setM(CRI.sign,cr.k,px,py,pz,f.yaw);const want=pose.sign==2?0x10d040:0xe01010;if(cr.sgc!==want){cr.sgc=want;CRI.sign.setColorAt(cr.k,_c.setHex(want));CRI.sign.instanceColor.needsUpdate=true}}}}
 for(const k in CRI)CRI[k].instanceMatrix.needsUpdate=true;return moved}
function gunSnd(vol){if(!snd||!sndOn||vol<=.01)return;const AC=snd.A,t=AC.currentTime;try{const s=AC.createBufferSource();s.buffer=snd.nb;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2600;bp.Q.value=1.4;
 const g=AC.createGain();g.gain.value=0;const lfo=AC.createOscillator();lfo.type='square';lfo.frequency.value=48;const lg=AC.createGain();lg.gain.value=vol*.5;lfo.connect(lg).connect(g.gain);
 const env=AC.createGain();env.gain.setValueAtTime(vol,t);env.gain.setValueAtTime(vol,t+.16);env.gain.exponentialRampToValueAtTime(.001,t+.26);s.connect(bp).connect(g).connect(env).connect(snd.out);s.start(t,Math.random());lfo.start(t);s.stop(t+.3);lfo.stop(t+.3)}catch(e){}}
let raceBestStop=Infinity;
// where each car is relative to its own pit box, works for live racing, replays and online cars
function updCrews(dt,tsec,list){if(!T||!crews.length)return;list=list||CARS;
 crews.forEach(cr=>{let car=null,pos=null;
  for(let k=0;k<CARS.length;k++){const c=CARS[k];if(c.box!==cr.k||c.dummy)continue;const q=list===CARS?c:list[k];if(!q)continue;car=c;pos=q;break}
  let want=0,exact=null;
  if(car&&pos){const dx=pos.x-cr.ox,dz=pos.z-cr.oz,ds=dx*cr.tx+dz*cr.tz,dl=dx*cr.nx+dz*cr.nz,v=Math.abs(pos.v||0);
   const lane=Math.abs(dl)<6.5;
   if(lane&&Math.abs(ds)<1.3&&Math.abs(dl)<1&&v<.5)want=2;else if(lane&&ds<0&&ds>-140&&v<34)want=1;
   if(list===CARS&&car.pit&&car.pit.dur){if(car.pit.st=='stop'){want=2;exact=(car.pit.dur-car.pit.t)/car.pit.dur;cr.D=car.pit.dur}else if(car.pit.st=='in'&&want<1&&ds>-260)want=1}}
  const prev=cr.st;
  if(want==2){if(prev!=2){cr.st=2;cr.t=0;cr.snd=0;cr.car=car;if(!exact)cr.D=1.9;cr.wheelsOff=false}cr.t+=dt;cr.u=exact!=null?exact:cr.t/cr.D}
  else if(want==1&&prev<2){cr.st=1}
  else if(prev==2){cr.st=3;cr.t=0;cr.u=1;crewCarFx(cr,1.2,true)}
  else if(prev==3){cr.t+=dt;cr.u=1+cr.t;if(cr.t>2.2)cr.st=0}
  else if(prev==1&&want==0){cr.st=0}
  if(cr.st==2){const u=cr.u;crewCarFx(cr,u,false);
   const d=Math.hypot(cam.position.x-cr.ox,cam.position.z-cr.oz),vol=clamp(1-d/90,0,1)*.3;
   if(cr.snd==0&&u>.1){cr.snd=1;gunSnd(vol);crewSparks(cr)}if(cr.snd==1&&u>.56){cr.snd=2;gunSnd(vol);crewSparks(cr)}}
  if(cr.st!=0||cr.moving)cr.moving=layCrew(cr,cr.u,dt,false,tsec)||cr.st!=0})}
function crewSparks(cr){const n=A.GQ===0?2:5;for(let w=0;w<4;w++){const[x,z]=W_(cr,WX[w],WL[w]*1.25);sparks(x,.35,z,0,0,n,3)}}
// lift the car on the jacks, take wheels off and put the new ones on
function crewCarFx(cr,u,end){const c=cr.car;if(!c||!c.g)return;const lift=end?0:sm01(0,.07,u)*(1-sm01(.8,.87,u));c.lift=lift*.11;
 const off=!end&&u>.33&&u<.52;
 if(c.g.userData.wheels)c.g.userData.wheels.forEach(w=>{w.piv.visible=!off});
 if(off)cr.wheelsOff=true;else if(cr.wheelsOff&&!end){cr.wheelsOff=false;if(c.g.userData.setCompound&&!RP.on)c.g.userData.setCompound(COMP[c.tyre].col)}
 if(end){c.lift=0}}

/* ---------- state ---------- */
const carCache={};let ghostCar=null;
const hx=v=>parseInt(String(v).replace('#',''),16)||0;
function customTeam(){const c=S.car;return{n:c.name||'My Team',c:hx(c.c),a:hx(c.a),d:c.d||'You',num:+c.num||1,sp:+c.sp,sp2:+c.sp2,custom:c}}
const teamObj=ti=>(S.custom&&ti==S.team)?customTeam():TEAMS[ti];
let customCar=null;
function getCustomCar(){if(!customCar)customCar=A.makeCar(customTeam());return customCar}
function disposeCar(g){if(!g)return;g.parent&&g.parent.remove(g);g.traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{m.map&&m.map.dispose();m.dispose()})}})}
function carMod0(){const c=S.car,n=+c.engines||1,tb=+c.turbos||0,bt=+c.batt||1,rw=+c.rwings||1,fe=+c.fwel||3,six=+c.wheels==6,tw=+c.tyrew,rh=+c.ride,bl=+c.blen;
 return{drag:[.86,1,1.14][c.aero]*[.97,1,1.03][c.pod]*(1+.05*(n-1))*(1+.06*(rw-1))*(1+.015*(fe-3))*(six?1.04:1)*[.95,1,1.07][tw]*[.98,1,1.03][rh],
  dfk:[.8,1,1.18][c.aero]*[.98,1,1.02][c.pod]*(1+.13*(rw-1))*(1+.03*(fe-3))*[1.06,1,.9][rh],
  pow:[1.05,1,.96][c.engine]*(1+.3*(n-1))*(1+.05*tb),ers:[1.25,1,.75][c.engine]*(1+.15*(n-1))/bt,gear:+c.gear,brk:[1,1.08][c.brakes]*(six?1.05:1),
  grip:[.94,1,1.07][tw]*(six?1.06:1),steer:[1.08,1,.92][bl],mass:798+75*(n-1)+12*tb+20*(bt-1)+(six?30:0)+[-10,0,15][bl]+[-4,0,8][tw],snd:c.snd||'v6'}}
// HYPER mode: about 3x the power with slippery bodywork, plus extra grip, downforce and brakes so it still turns and stops
function carModH(){const m=carMod0();if(+S.car.hyper){m.pow*=4.2;m.drag*=.7;m.dfk*=1.6;m.grip*=1.28;m.brk*=1.7;m.ers*=.5}return m}
const carMod=carModH;const DEFMOD={drag:1,dfk:1,pow:1,ers:1,gear:1,brk:1,grip:1,steer:1,mass:798,snd:'v6'};
function gearF(v,md){const k=Math.abs(v)*3.6;if(md.gear==0)return k<180?1.08:k>250?.96:1;if(md.gear==2)return k<150?.93:k>250?1.03:1;return 1}
function carStats(){const m=carMod(),c=S.car,cl=x=>clamp(Math.round(x),3,100);
 const top=Math.cbrt(PH.POW*m.pow*(m.gear==2?1.03:m.gear==0?.96:1)/(PH.DRAG*m.drag))*3.6,acc=PH.POW*m.pow/m.mass*(m.gear==0?1.08:m.gear==2?.93:1),corn=PH.MU*m.grip*(1+PH.DFK*m.dfk*1600/m.mass/PH.G);
 return{nums:[['Power',Math.round(1020*m.pow)+' hp'],['Weight',Math.round(m.mass)+' kg'],['Top speed',Math.round(top)+' km/h']],
  bars:[['Top speed',cl(55+(top-340)/1.5)],['Acceleration',cl(55+(acc/952-1)*55)],['Cornering',cl(55+(corn/2.81-1)*130)],['Braking',cl(55+[-6,0,6][c.aero]+[0,14][c.brakes]+(+c.wheels==6?6:0)+([-6,0,8][c.tyrew]))],['Battery life',cl(55/m.ers)]]}}
function carFor(t){if(S.custom&&t==S.team)return getCustomCar();if(!carCache[t])carCache[t]=A.makeCar(TEAMS[t]);return carCache[t]}
let DEMO=false,demoCamT=0,demoCam={m:3,f:0},specEnd=0,SPEC={seat:0,yaw:0,pitch:-.06,manualT:0,zoom:false,view:'seat',cheerT:0,lookT:0,drag:null},bigScr=null,scrFrame=0,paT=0,favT=0;
let P=null,AI=[],CARS=[],phase='title',raceT=0,lightT=0,outAt=0,camMode=0,paused=false,shake=0,flashT=0,camH=0,lapAnnounced=0;
const inp={l:0,r:0,t:0,b:0,q:0},kin={l:0,r:0,t:0,b:0,q:0};
let REC={dt:1/30,f:[],acc:0},RP={on:false};
let FL={t:Infinity,who:''},order=[],orderT=0,commT=0,engT=0,lastPos=0,offTrack=false,offCount=0,drsEnabled=false,wallT=0,wearWarn=0;
let EV=[],contactT=0;
const cname=c=>c.me?'You':c.name;
function ev(type,c,txt,sc){if(phase!='race'&&phase!='done')return;EV.push({t:REC.f.length*REC.dt,type,i:CARS.indexOf(c),txt,sc,lap:Math.max(1,c.me?P.lap:Math.floor(c.s/T.L)+1)})}
let introT=0,podT=0,podG=null,RES=null,cheqOn=false,fwT=0,music=null;
let curLap=null,bestTimes=null,ghostRec=[],ghostAcc=0,ghostData=null,secBest=[Infinity,Infinity,Infinity];

function slot(k){const s=((T&&T.s0)||0)-6-k*8;return{s,lat:k%2?3.2:-3.2}}
function setup(){
 DEMO=false;specEnd=0;tunSaid=false;loadTrack(trackIdx());speechStop();SM.clear();FX.clear();if(T.cheq)T.cheq.pv.visible=false;cheqOn=false;
 CARS.forEach(c=>scene.remove(c.g));if(ghostCar)scene.remove(ghostCar);
 AI=[];CARS=[];const gp=!solo(),base=DIFFS[S.diff][1],t0=rain()?'W':'M';
 const spec=S.mode=='spec',others=TEAMS.map((t,i)=>i).filter(i=>spec||i!=S.team),n=gp?8:1,pk=spec?-1:gp?5:0;let d=0;
 CARS.forEach(c=>c.g.visible=true);
 NET=[];
 if(!spec&&(S.mode=='gp'||S.mode=='champ'||S.mode=='mp'))buildGrid(base,t0);else for(let k=0;k<n;k++){const sl=slot(k),p=posFromS(sl.s,sl.lat);
  if(k==pk){const g=carFor(S.team);scene.add(g);
   P={me:true,g,ti:S.team,team:teamObj(S.team),mod:S.custom?carMod():null,name:'You',x:p.x,z:p.z,h:p.h,v:0,steer:0,idx:p.i,lap:0,cp:true,lapStart:0,last:NaN,bestRace:Infinity,fin:0,rpm:4000,gear:0,lat:sl.lat,slip:0,
    tyre:t0,wear:0,next:rain()?'W':'S',boxReq:false,heat:0,tilt:0,pit:null,ers:1,drs:false,drsOK:false,s:0,box:S.team,secStart:0,inval:false,ax:0,ay:0,stops:0};
   CARS.push(P)}
  else{const ti=others[d++],g=carFor(ti);scene.add(g);
   const a={g,ti,team:teamObj(ti),name:teamObj(ti).d,s:sl.s,lat:sl.lat,v:0,skill:base+.035*(1-k/7)+Math.random()*.012,react:.15+Math.random()*.35,shift:0,fin:0,x:p.x,z:p.z,h:p.h,
    tyre:t0,wear:0,pit:null,pitted:false,heat:0,pv:0,box:ti,lapStart:0,last:NaN,drs:false,drsOK:false,steerV:0,stops:0,
    pitLap:S.laps>=5?Math.max(2,Math.round(S.laps*(.38+Math.random()*.3))):0};
   AI.push(a);CARS.push(a)}}
 if(spec)P=dummyP();
 if(T.sprint){P.lap=1;P.cp=false;P.vmax=0;CARS.forEach(c=>{c.drsOK=true;c.pitLap=0})}
 crewColors();
 CARS.forEach(c=>c.g.userData.setCompound(COMP[c.tyre].col));
 raceT=0;lightT=0;outAt=gp?5.4+Math.random()*1.3:3.2;phase='intro';introT=0;RES=null;
 if(S.mode=='mp'){introT=5.95;outAt=Math.max(1.5,(MP.startAt-performance.now())/1000-.1)}
 FL={t:Infinity,who:''};order=[];offCount=0;drsEnabled=false;lastPos=pk+1;lapAnnounced=0;wearWarn=0;
 REC={dt:1/30,f:[],acc:0};EV=[];curLap=null;secBest=[Infinity,Infinity,Infinity];ghostRec=[];ghostData=null;bestTimes=null;
 crews.forEach(c=>{c.st=0;c.moving=true;c.car=null});raceBestStop=Infinity;$('pitHud').classList.remove('show');
 [...$('lights').children].forEach(l=>l.classList.remove('on'));$('lights').style.display='none';
 const tr=A.TRACKS[trackIdx()],tsp=A.SPONSORS[A.TRACK_SP[trackIdx()%A.TRACK_SP.length]];$('inTitle').textContent=tr.name+' Grand Prix';
 $('inSub').textContent=(S.mode=='champ'?`Round ${CH.round+1} of ${NB} · `:'')+(gp?S.laps+' laps':'Time trial')+' · '+tr.tag.split(' · ')[0]+(rain()?' · Rain':' · Dry')+' · presented by '+tsp.n;
 $('intro').classList.remove('show');void $('intro').offsetWidth;$('intro').classList.add('show');$('hud').dataset.m='intro';
 if(music&&S.music)music.play('race',.28);
 document.body.classList.toggle('tt',!gp);document.body.classList.toggle('spec',spec);document.body.classList.toggle('sprint',!!T.sprint);flagObj.visible=false;
 if(spec){SPEC.seat=0;SPEC.view='seat';SPEC.manualT=0;placeBigScreen();say('pa',`Welcome, race fans, to ${A.TRACKS[trackIdx()].name}! Find your seat, the cars are on the grid.`,2)}
 if(!gp){try{const o=JSON.parse(localStorage.getItem('apexgp_g_'+A.TRACKS[trackIdx()].id)||'null');if(o&&o.f&&o.bt){ghostData=o.f;bestTimes=Float32Array.from(o.bt.map(v=>v<0?NaN:v));if(bestTimes.length!=T.N)bestTimes=null}}catch(e){}
  if(!ghostCar)ghostCar=A.makeCar(teamObj(S.team),{ghost:true});scene.add(ghostCar);ghostCar.visible=false;
  if(S.mode!='tut')say('eng',"Radio check. Clean air for you on this run, push when you're ready.",2)}
 else if(!spec)say('eng',`Radio check, loud and clear. ${A.TRACKS[trackIdx()].name}, ${S.laps} laps. You start P6 on ${rain()?'wets, it is raining, so take it easy into the braking zones':'mediums'}.`,2);
 updTyreUI();drawTower();
 $('tut').style.display='none';$('grad').style.display='none';if(S.mode=='tut'){introT=5.9;tutStart()}
}

/* ---------- input ---------- */
const KM={ArrowUp:'t',KeyW:'t',ArrowDown:'b',KeyS:'b',Space:'b',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',KeyQ:'q',ShiftLeft:'q',ShiftRight:'q'};
addEventListener('keydown',e=>{
 if(e.target&&e.target.closest&&e.target.closest('input,select,textarea'))return;
 if(phase=='trackb'){if(e.target&&e.target.tagName=='INPUT')return;if(e.code=='Escape'){if($('tbConfirm').style.display=='flex')$('tbConfirm').style.display='none';else closeTrackBuilder()}if((e.ctrlKey||e.metaKey)&&e.code=='KeyZ')$('tbUndo').click();if((e.code=='Delete'||e.code=='Backspace'))$('tbRem').click();return}
 if(phase=='garage'){if(e.code=='Escape'){if($('gConfirm').style.display=='flex')$('gConfirm').style.display='none';else closeGarage()}return}
 if(phase=='title'){titleInput();return}
 if(RP.on){replayKey(e);return}
 if(P&&P.dummy&&phase!='menu'&&specKey(e,true))return;
 if(phase=='intro'){introT=99;return}
 if(phase=='podium'){if(e.code=='Space'||e.code=='Enter'||e.code=='Escape')endPodium();return}
 if(KM[e.code]){kin[KM[e.code]]=1;e.preventDefault()}
 if(phase=='menu')return;
 if(e.code=='Enter'&&S.mode=='tut'&&TUT[tutK]&&TUT[tutK].info&&phase=='race'&&!paused)tutNext();
 if(e.code=='KeyC')camMode=(camMode+1)%4;if(e.code=='KeyM')sndOn=!sndOn;
 if(e.code=='KeyB')toggleBox();if(e.code=='KeyE')drsPress();
 if(e.code=='KeyN'){S.music=!S.music;save();if(music){S.music?music.play(phase=='menu'?'menu':'race',phase=='menu'?.5:.28):music.stop()}}
 if(e.code=='Digit4')pickTyre('W');
 if(e.code=='Digit1')pickTyre('S');if(e.code=='Digit2')pickTyre('M');if(e.code=='Digit3')pickTyre('H');
 if((e.code=='Escape'||e.code=='KeyP')&&(phase=='race'||phase=='lights'))setPause(!(S.mode=='mp'?mpPause:paused))});
addEventListener('keyup',e=>{if(KM[e.code])kin[KM[e.code]]=0;if(e.code=='KeyZ')SPEC.zoom=false});
addEventListener('blur',()=>{for(const k in inp)inp[k]=kin[k]=0});
[['bL','l'],['bR','r'],['bB','b'],['bT','t'],['bQ','q']].forEach(([id,k])=>{const b=$(id);
 b.addEventListener('pointerdown',e=>{kin[k]=1;b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch(_){}});
 ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>{kin[k]=0;b.classList.remove('dn')}))});
$('gl').addEventListener('pointerdown',()=>{if(phase=='intro')introT=99});
addEventListener('pointerdown',()=>{if(phase=='title'){titleInput();return}if(phase=='menu'){initSnd();if(music&&S.music&&music.cur!='menu')music.play('menu',.5)}});
$('podSkip').onclick=()=>endPodium();
$('bE').onclick=drsPress;$('boxBtn').onclick=toggleBox;$('bCam').onclick=()=>camMode=(camMode+1)%4;
$('tyreNext').addEventListener('click',e=>{const b=e.target.closest('button');if(b)pickTyre(b.dataset.c)});
let mpPause=false;
function setPause(p){const mp=S.mode=='mp';$('instant').style.display=mp?'none':'';$('restart').style.display=mp?'none':'';$('quit').textContent=mp?'Leave race (back to lobby)':'Back to menu';if(mp){mpPause=p;$('pause').style.display=p?'flex':'none';return}paused=p;$('pause').style.display=p?'flex':'none';if(p)speechStop()}
function toggleBox(){if(!P||phase!='race'||P.pit||P.fin)return;P.boxReq=!P.boxReq;
 say('eng',P.boxReq?`Copy, box this lap. ${COMP[P.next].n}s are ready.`:'Understood, stay out.',2);updTyreUI()}
function pickTyre(c){if(!P)return;P.next=c;updTyreUI();if(P.boxReq)say('eng',`Copy, ${COMP[c].n.toLowerCase()}s.`,1)}
function drsPress(){if(!P||P.pit)return;if(drsZone(P)&&(P.drsOK||solo()))P.drs=!P.drs}

/* ---------- radio & voices ---------- */
const WHO={eng:'Race engineer',rc:'Race control',com:'Commentary',pa:'Stadium announcer'};
let voices=[];const loadVoices=()=>{try{voices=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang))}catch(e){}};
if(window.speechSynthesis){loadVoices();try{speechSynthesis.onvoiceschanged=loadVoices}catch(e){}}
function speechStop(){try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}
function say(who,text,prio){prio=prio||1;if(phase=='menu'||phase=='title')return;if(P&&P.dummy&&who=='eng')return;
 if(who=='com'){const c=$('comm');c.textContent=text;c.classList.remove('show');void c.offsetWidth;c.classList.add('show')}
 else{const el=document.createElement('div');el.className='rm '+who;const b=document.createElement('b');b.textContent=WHO[who];const s=document.createElement('span');s.textContent=text;el.append(b,s);
  const box=$('radio');box.appendChild(el);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>el.remove(),9000);beep(who)}
 if(!S.voice||!window.speechSynthesis||RP.on||paused)return;
 try{const ss=speechSynthesis;if((ss.speaking||ss.pending)&&prio<2)return;if(prio>=3)ss.cancel();
  const u=new SpeechSynthesisUtterance(text),vi={eng:0,rc:1,com:2,pa:3}[who];if(voices.length)u.voice=voices[Math.min(vi,voices.length-1)];
  u.rate=who=='com'?1.12:1.06;u.pitch=who=='rc'?.75:who=='com'?1.15:.95;u.volume=1;ss.speak(u)}catch(e){}}
const turnAt=s=>{const sm=mod(s,T.L);for(const c of T.corners)if(c.s>sm&&c.s-sm<320)return' into Turn '+c.n;return''};
const callName=c=>c.me?`the ${c.team.n} rookie`:c.name.split(' ').pop();

/* ---------- sound ---------- */
let snd=null,sndOn=true;
function initSnd(){if(snd){snd.A.resume&&snd.A.resume();return}try{const AC=new (window.AudioContext||window.webkitAudioContext)();
 const out=AC.createGain();out.gain.value=.9;out.connect(AC.destination);
 const eng=(type)=>{const g=AC.createGain();g.gain.value=0;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1800;lp.Q.value=3;
  const o1=AC.createOscillator();o1.type='sawtooth';const o2=AC.createOscillator();o2.type='square';const o3=AC.createOscillator();o3.type='sawtooth';const g2=AC.createGain();g2.gain.value=.3;const g3=AC.createGain();g3.gain.value=.25;
  o1.connect(lp);o2.connect(g2).connect(lp);o3.connect(g3).connect(lp);lp.connect(g).connect(out);o1.start();o2.start();o3.start();return{g,lp,o1,o2,o3}};
 const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const noiseOut=(f,type,q)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const bp=AC.createBiquadFilter();bp.type=type;bp.frequency.value=f;bp.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(bp).connect(g).connect(out);s.start();return g};
 snd={A:AC,out,me:eng(),other:eng(),squeal:noiseOut(2400,'bandpass',3),crowd:noiseOut(700,'bandpass',.6),wind:noiseOut(500,'lowpass',.5),nb};AC.resume&&AC.resume();
 music=A.Music(AC,AC.destination,nb)}catch(e){snd=null}}
function whoosh(){if(!snd||!sndOn)return;const AC=snd.A,t=AC.currentTime;try{const s=AC.createBufferSource();s.buffer=snd.nb;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.5;bp.frequency.setValueAtTime(300,t);bp.frequency.exponentialRampToValueAtTime(2400,t+.6);const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25,t+.15);g.gain.exponentialRampToValueAtTime(.001,t+1);s.connect(bp).connect(g).connect(snd.out);s.start(t,Math.random());s.stop(t+1.1)}catch(e){}}
function boom(){if(!snd||!sndOn)return;const AC=snd.A,t=AC.currentTime;try{const s=AC.createBufferSource();s.buffer=snd.nb;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;const g=AC.createGain();g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+1.1);s.connect(lp).connect(g).connect(snd.out);s.start(t,Math.random());s.stop(t+1.2)}catch(e){}}
function beep(who){if(!snd||!sndOn)return;const AC=snd.A,t=AC.currentTime;try{const s=AC.createBufferSource();s.buffer=snd.nb;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800;bp.Q.value=1.2;const g=AC.createGain();
 g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);s.connect(bp).connect(g).connect(snd.out);s.start(t);s.stop(t+.25);
 const o=AC.createOscillator(),og=AC.createGain();o.frequency.value=who=='rc'?660:1320;og.gain.setValueAtTime(.05,t);og.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(og).connect(snd.out);o.start(t);o.stop(t+.13)}catch(e){}}
const rpmOf=v=>{const k=Math.abs(v)*3.6;let g=0;while(g<7&&k>TOPS[g]*.97)g++;return Math.min(12500,4200+8300*k/TOPS[g])};
const SNDK={v6:[2.2,1.503],v8:[1.9,1.25],v10:[2.6,1.5],v12:[3.0,2.0],electric:[6,2.01]};
function setEng(e,rpm,gain,t,ty){const K=SNDK[ty]||SNDK.v6,f=rpm/60*K[0];e.o1.frequency.setTargetAtTime(f,t,.03);e.o2.frequency.setTargetAtTime(f*.5,t,.03);e.o3.frequency.setTargetAtTime(f*K[1],t,.03);e.lp.frequency.setTargetAtTime(800+rpm*.2,t,.05);e.g.gain.setTargetAtTime(gain,t,.05)}
function updSnd(focus,others,crowdEx){if(!snd)return;const on=sndOn&&!paused&&phase!='menu'&&phase!='podium',t=snd.A.currentTime;
 const rpm=focus.me&&!RP.on?P.rpm:rpmOf(focus.v);setEng(snd.me,rpm,on&&!(P&&P.dummy&&!RP.on)?(.045+.06*(focus.me&&!RP.on?Math.max(inp.t,.25):.7))*(1+tunF*.9):0,t,focus.me&&P.mod?P.mod.snd:'v6');
 let best=null,bd=1e9;for(const c of others){if(c===focus)continue;const d=Math.hypot(c.x-cam.position.x,c.z-cam.position.z);if(d<bd){bd=d;best=c}}
 if(best){const dx=best.x-cam.position.x,dz=best.z-cam.position.z,vr=-(Math.cos(best.h)*dx+Math.sin(best.h)*dz)/Math.max(1,bd)*best.v;setEng(snd.other,rpmOf(best.v)*clamp(343/(343-vr),.7,1.4),on?.07*clamp(1-bd/140,0,1):0,t)}else snd.other.g.gain.setTargetAtTime(0,t,.1);
 snd.squeal.gain.setTargetAtTime(on&&focus.me&&!RP.on?Math.min(.12,P.slip*.25):0,t,.05);
 snd.crowd.gain.setTargetAtTime(sndOn&&phase=='podium'?.16:on?.09*crowdEx:0,t,.2);snd.wind.gain.setTargetAtTime(on?Math.min(.05,Math.abs(focus.v)/2000):0,t,.1)}

/* ---------- physics ---------- */
const TOPS=[86,122,152,182,212,246,284,350];
function tyreGrip(c){const k=COMP[c.tyre],w=c.wear,wet=c.tyre=='W'?(rain()?.92:.84):(rain()?.72:1);return k.g*wet*(1-.1*w-(w>.78?(w-.78)*.9:0))}
function nearest(x,z,g){let b=1e18,bi=g;for(let d=-30;d<=60;d++){const i=(g+d+T.N)%T.N,dx=x-T.PX[i],dz=z-T.PZ[i],q=dx*dx+dz*dz;if(q<b){b=q;bi=i}}return bi}
const svOf=c=>c.me?T.sg(c.idx):(()=>{const sm=mod(c.s,T.L);return sm>T.L/2?sm-T.L:sm})();
function drsZone(c){const s=svOf(c);return s>T.drsA&&s<T.drsB}
function gearbox(p,thr,dt){const kmh=Math.abs(p.v)*3.6;
 if(p.v<-.5){p.gear=-1;p.rpm=4000+kmh*200}
 else if(kmh<1&&!p.pit){p.gear=0;p.rpm+=((phase=='lights'&&inp.t?11500:4000)-p.rpm)*Math.min(1,dt*6)}
 else{let g=0;while(g<7&&kmh>TOPS[g]*.97)g++;p.gear=g+1;p.rpm=Math.min(12500,4200+8300*kmh/TOPS[g])}}
function stepPlayer(dt){
 const p=P;
 if(p.pit){const prev=p.idx;railStep(p,dt);if(!p.pit)return;const q=posFromS(p.s,p.lat);p.x=q.x;p.z=q.z;p.h=q.h;p.idx=q.i;lapCheck(prev,p.idx);gearbox(p,1,dt);p.slip=0;return}
 if(p.fin){const prev=p.idx;p.s+=p.v*dt;const i=T.idxOf(p.s);if(T.sprint)p.v=Math.max(0,p.v-11*dt);else p.v+=(Math.min(T.VP[i]*.55,48)-p.v)*Math.min(1,dt*.8);p.lat+=(T.LINE[i]-p.lat)*Math.min(1,dt*.8);const q=posFromS(p.s,p.lat);p.x=q.x;p.z=q.z;p.h=q.h;p.idx=q.i;p.steer=T.KS[i]*3.6;gearbox(p,1,dt);p.slip=0;return}
 const v=p.v,live=phase=='race',md=p.mod||DEFMOD;
 const thr=live?inp.t:0,brk=live?inp.b:0,st=live?(inp.r-inp.l):0;
 const al=Math.abs(p.lat),zone=al<HW+1.6?0:al<HW+6?1:2;
 const tg=tyreGrip(p),mu=[PH.MU*tg,1.15,.6][zone],df=PH.DFK*md.dfk*v*v*[1,.8,.4][zone]*(p.drs?.78:1);
 const MM=md.mass||PH.M,grip=mu*(md.grip||1)*(MM*PH.G+df),maxLat=grip/MM;
 let F=0,boost=0;
 if(live&&inp.q&&p.ers>0&&thr>0){boost=130000;p.ers=Math.max(0,p.ers-dt*.11*md.ers)}
 if(thr>0)F+=thr*Math.min(grip*.7,(PH.POW*md.pow*gearF(v,md)+boost)/Math.max(Math.abs(v),6));
 if(brk>0){if(v>.5){F-=brk*grip*.96*md.brk;p.ers=Math.min(1,p.ers+dt*.07*brk)}else if(v>-7&&!thr)F-=brk*3500}
 if(!thr&&!brk)p.ers=Math.min(1,p.ers+dt*.012);
 if(brk>0||!drsZone(p))p.drs=false;
 const sgv=Math.sign(v);let drag=PH.DRAG*md.drag*(p.drs?.8:1)*v*Math.abs(v)+sgv*(thr?150:900);
 if(zone==2)drag+=sgv*(2600+.9*v*v);
 let nv=v+(F-drag)/MM*dt;if(v>0&&nv<0&&!(brk&&v<.6))nv=0;if(v<0&&nv>0&&!thr)nv=0;p.ax=(nv-v)/dt;p.v=nv;
 const ms=.33*(md.steer||1)/(1+Math.abs(p.v)/12);p.steer+=(st*ms-p.steer)*Math.min(1,dt*7);
 let yaw=p.v*Math.tan(p.steer)/3.6;const dem=Math.abs(p.v*yaw);p.slip=0;
 if(dem>maxLat&&Math.abs(p.v)>2){const r=maxLat/dem;p.slip=1-r;yaw*=r;p.v-=Math.sign(p.v)*p.slip*Math.abs(p.v)*dt*1.1}
 if(zone==2&&Math.abs(p.v)>5)p.slip=Math.max(p.slip,.25);
 p.ay=p.v*yaw;p.heat=clamp(p.heat+(brk>.3&&p.v>15?dt*2.2*brk:-dt*.6),0,1);p.tilt=clamp(p.ay*.006,-.28,.28);
 if(live)p.wear=Math.min(1,p.wear+COMP[p.tyre].w/T.L*Math.abs(p.v)*dt*(.55+.45*Math.min(1,dem/maxLat)+.6*p.slip));
 p.h+=yaw*dt;p.x+=Math.cos(p.h)*p.v*dt;p.z+=Math.sin(p.h)*p.v*dt;
 const prev=p.idx,prevLat=p.lat;p.idx=nearest(p.x,p.z,p.idx);const i=p.idx;
 p.lat=(p.x-T.PX[i])*T.NX[i]+(p.z-T.PZ[i])*T.NZ[i];
 // barriers
 const hit=(lim)=>{const o=p.lat-lim;p.x-=T.NX[i]*o;p.z-=T.NZ[i]*o;p.lat=lim;const imp=Math.abs(Math.sin(wr(p.h-T.ANG[i])));p.v*=1-.25-imp*.5;
  const fw=Math.cos(wr(p.h-T.ANG[i]))>0?T.ANG[i]:T.ANG[i]+Math.PI;p.h+=wr(fw-p.h)*.6;shake=.6;sparks(p.x,.4,p.z,Math.cos(p.h)*p.v*.5,Math.sin(p.h)*p.v*.5,40,10);
  if(imp>.12&&Math.abs(p.v)>18&&wallT<=0)ev('crash',p,'You clip the barrier',p.v>40?9:7);
  if(wallT<=0&&imp>.15&&Math.abs(p.v)>20){wallT=12;say('eng',['Are you okay? Car looks fine on our side, keep going.','That was a big hit. Front wing looks okay, carry on.'][Math.random()*2|0],2)}};
 if(T.inTun(i)){if(p.lat>HW+5.3)hit(HW+5.3);if(p.lat<-(HW+5.3))hit(-(HW+5.3))}
 if(p.lat>HW+10.3)hit(HW+10.3);
 const lwl=T.lw(i)+.7;if(p.lat<lwl)hit(lwl);
 const s=T.sg(i);if(!T.sprint&&s>PIT.W0&&s<PIT.W1){const w=-(HW+3.6);if((prevLat-w)*(p.lat-w)<0)hit(prevLat>w?w+.9:w-.9)}
 if(Math.abs(p.lat)>HW-.2&&Math.abs(p.lat)<HW+1.6&&Math.abs(T.KS[i])>.0035&&Math.abs(p.v)>15)shake=Math.max(shake,.12);
 // track limits
 if(live&&p.lap>=1){if(Math.abs(p.lat)>HW+2.3&&!offTrack){offTrack=true;p.inval=true;offCount++;if(Math.abs(p.v)>30)ev('off',p,'You run wide off the track',3);
   if(offCount==3)say('rc',`Car ${p.team.num}, track limits. Black and white flag.`,2);else if(offCount==1&&solo())say('eng','Lap deleted, track limits.',1)}
  else if(Math.abs(p.lat)<HW+1)offTrack=false}
 // pit entry
 if(p.boxReq&&live){const a=T.sg(prev),b=T.sg(i);if(a<PIT.IN&&b>=PIT.IN&&b<0&&Math.abs(p.lat)<HW+4){p.s=i*T.ds;enterPit(p)}}
 {const ts=T.drsB+20,a=T.sg(prev),b=T.sg(i);if(live&&a<ts&&b>=ts&&b-a<60){const k=Math.round(Math.abs(p.v)*3.6),id=A.TRACKS[trackIdx()].id;TRAPS[id]=Math.max(TRAPS[id]||0,k);flash(`SPEED TRAP ${k} KM/H`);if(k>=TRAPS[id]&&k>300)say('eng',`${k} through the speed trap! That's your fastest here.`,1);save()}}
 if(T.sprint){p.vmax=Math.max(p.vmax||0,p.v);if(i*T.ds>T.endS-4){p.v=0;shake=.8}
  if(live&&!p.fin&&i*T.ds>=T.fin){p.fin=raceT;p.last=raceT;p.s=i*T.ds;const id=A.TRACKS[trackIdx()].id;const pb=raceT<(BESTS[id]||Infinity);if(pb){BESTS[id]=raceT;save()}
   say('eng',`${fmt(raceT)}${pb?', a new personal best':''}. Top speed ${Math.round(p.vmax*3.6)} kilometres an hour.`,2);finish();return}}
 if(T.tunnel&&T.inTun(i)&&!tunSaid&&live){tunSaid=true;say('com','Flat out into the Thunder Tunnel!',1);whoosh()}
 lapCheck(prev,i);gearbox(p,thr,dt);
}
function enterPit(c){c.pit={st:'in',dur:(c.me?1.55+Math.random()*.4:1.65+Math.random()*.55)+(Math.random()<.04?1.3:0)};c.drs=false;
 if(c.me){say('eng','Pit limiter, pit limiter. Box box.',2)}
 else say('com',`${c.name} peels into the pit lane from P${posOf(c)}.`)}
function railStep(c,dt){
 const st=c.pit,sm=mod(c.s,T.L),sv=sm>T.L/2?sm-T.L:sm,box=PIT.BOX0+c.box*PIT.BOXD;
 let tv=27.8,tl=PIT.PLF;
 if(st.st=='in'){const d=box-sv;if(d<28)tl=PIT.PLB;tv=Math.min(tv,Math.sqrt(Math.max(0,2*11*(d-.15))));
  if((d<.6&&c.v<3)||d<0){st.st='stop';st.t=st.dur;c.v=0;pitStop(c)}}
 else if(st.st=='stop'){tv=0;tl=PIT.PLB;st.t-=dt;if(st.t<=0){st.st='out';pitGo(c)}}
 else{const d=sv-box;tl=d<18?PIT.PLB:PIT.PLF;if(sv>PIT.OUT-80)tl=-(HW-3.5);if(sv>=PIT.OUT){release(c);return}}
 if(c.v>tv)c.v=Math.max(tv,c.v-(c.v>29?20:13)*dt);else c.v=Math.min(tv,c.v+13*dt);
 if(st.st!='stop')c.s+=c.v*dt;
 c.lat+=(tl-c.lat)*Math.min(1,dt*2.4);
}
function pitStop(c){c.wear=0;ev('pit',c,`${cname(c)} ${c.me?'pit':'pits'} for fresh tyres`,c.me?6:3);
 if(c.me){c.tyre=c.next;c.next=rain()?'W':c.tyre=='S'?'M':'S'}else{const rem=S.laps-Math.floor(c.s/T.L);c.tyre=rain()?'W':rem>=7?'H':rem>=3?'M':'S'}
 c.stops++;updTyreUI()}
function pitGo(c){c.g.userData.setCompound(COMP[c.tyre].col);c.lift=0;if(c.g.userData.wheels)c.g.userData.wheels.forEach(w=>w.piv.visible=true);const t=c.pit.dur.toFixed(1),fastest=c.pit.dur<raceBestStop-.005;if(fastest)raceBestStop=c.pit.dur;
 if(c.me)pitHudDone(c.pit.dur,fastest&&c.stops>0);
 if(c.me)say('eng',c.pit.dur>2.8?`Sorry, slow stop, ${t} seconds. Push now, we can recover.`:`Good stop, ${t} seconds. ${COMP[c.tyre].n}s on. Push now, push.`,2);
 else say('com',`${t} second stop for ${c.name}, back out on ${COMP[c.tyre].n.toLowerCase()}s.`)}
function release(c){c.pit=null;if(c.me){c.boxReq=false;const q=posFromS(c.s,c.lat);c.x=q.x;c.z=q.z;c.h=q.h;c.idx=q.i;updTyreUI()}else c.pitted=true}

function lapCheck(prev,i){
 const p=P,N=T.N,s1=Math.floor(N/3),s2=Math.floor(2*N/3);
 if(p.lap>=1&&!p.fin){if(prev<s1&&i>=s1&&i<s1+60)sector(0);if(prev<s2&&i>=s2&&i<s2+60)sector(1);
  if(curLap&&isNaN(curLap[i]))curLap[i]=raceT-p.lapStart}
 if(prev>N*.8&&i<N*.2){
  if(p.cp){
   if(p.lap>=1){sector(2);const lt=raceT-p.lapStart;p.last=lt;onLap(lt)}
   p.lap++;p.lapStart=raceT;p.secStart=raceT;p.cp=false;curLap=new Float32Array(N).fill(NaN);p.inval=false;ghostRec=[];ghostAcc=0;
   p.drsOK=solo()||(drsEnabled&&gapAhead(p)<1);if(p.drsOK&&!solo())say('eng','DRS available.',1);
   if(!solo()&&p.lap>S.laps){p.fin=raceT;p.s=i*T.ds;finish()}
   else if(!solo()&&p.lap==S.laps&&S.laps>1){flash('FINAL LAP');say('eng','Final lap. Bring it home.',2)}
   $('secs').querySelectorAll('i').forEach(e=>{e.className='';e.textContent='S'+(+e.dataset.k+1)})}
 }else if(prev<N*.2&&i>N*.8)p.cp=false;
 if(i>N*.45&&i<N*.55)p.cp=true;
}
function sector(k){const t=raceT-P.secStart;P.secStart=raceT;const el=$('secs').children[k];
 if(t<secBest[k]){secBest[k]=t;el.className='pu'}else el.className='ye';el.textContent=t.toFixed(2)}
function onLap(lt){P.lastValid=!P.inval;const p=P,id=A.TRACKS[trackIdx()].id;p.bestRace=Math.min(p.bestRace,lt);
 if(!p.inval&&lt<(BESTS[id]||Infinity)){BESTS[id]=lt;save();flash('PERSONAL BEST');bestTimes=curLap;
  if(solo()){const f=ghostRec.map(v=>Math.round(v*100)/100);ghostData=f;try{localStorage.setItem('apexgp_g_'+id,JSON.stringify({f,bt:Array.from(curLap,v=>isNaN(v)?-1:Math.round(v*100)/100)}))}catch(e){}}}
 else if(!p.inval&&!bestTimes)bestTimes=curLap;
 if(!solo()){if(lt<FL.t){FL={t:lt,who:'You'};if(p.lap>1)ev('fl',p,`Fastest lap for you, ${fmt(lt)}`,5);if(p.lap>1)say('rc',`Fastest lap, car ${p.team.num}, ${fmt(lt)}.`,1)}
  const pos=posOf(p),ga=gapAhead(p),gb=gapBehind(p);
  if(p.lap<S.laps)say('eng',`${fmt(lt)}. P${pos}.${pos>1&&isFinite(ga)?` Gap ahead ${ga.toFixed(1)}.`:''}${isFinite(gb)?` Car behind ${gb.toFixed(1)}.`:''}`,1)}
 else say('eng',p.inval?`${fmt(lt)}, but that lap is deleted.`:`${fmt(lt)}.${lt<=BESTS[id]?' That is your best ever here.':''}`,1)}

/* ---------- AI ---------- */
function stepAI(dt){
 const go=phase=='race'||DEMO;
 for(const a of AI){
  const prevLap=Math.floor(a.s/T.L),sm0=mod(a.s,T.L),sv0=sm0>T.L/2?sm0-T.L:sm0;
  if(a.pit){railStep(a,dt)}
  else{
   const i=Math.floor(sm0/T.ds)%T.N;
   if(go&&raceT>a.react){
    let tgt=T.VP[(i+4)%T.N]*a.skill*Math.sqrt(tyreGrip(a));
    if(a.drs)tgt*=1.045;if(a.fin)tgt=T.sprint?0:Math.min(tgt,46);
    let block=null;
    for(const o of CARS){if(o===a||o.pit)continue;const os=o.me?pprog():o.s,gap=os-a.s;
     if(gap>0&&gap<14&&Math.abs(o.lat-a.lat)<2.6){if(!block||gap<block.g)block={g:gap,v:o.v,lat:o.lat}}}
    if(block){if(block.g<7)tgt=Math.min(tgt,block.v*.98);a.shift+=(block.lat>a.lat?-1:1)*dt*2.2}else a.shift*=1-dt*.4;
    a.shift=clamp(a.shift,-5,5);
    if(a.v<tgt){const acc=Math.min(PH.MU*PH.G*.75,PH.POW/(PH.M*Math.max(a.v,5)))-PH.DRAG*a.v*a.v/PH.M;a.v=Math.min(tgt,a.v+Math.max(.5,acc)*dt)}
    else a.v=Math.max(tgt,a.v-PH.MU*(PH.G+PH.DFK*a.v*a.v/PH.M)*.85*dt);
    a.wear=Math.min(1,a.wear+COMP[a.tyre].w/T.L*a.v*dt*.8);
   }else if(!go)a.v=0;
   a.s+=a.v*dt;
   const sm=mod(a.s,T.L),sv=sm>T.L/2?sm-T.L:sm;a.drs=a.drsOK&&sv>T.drsA&&sv<T.drsB;
   const want=clamp(T.LINE[(i+10)%T.N]+a.shift,-HW+1.3,HW-1.3);a.lat+=(want-a.lat)*Math.min(1,dt*(raceT<6?.5:1.3));
   const lapNow=Math.floor(a.s/T.L)+1;
   if(go&&!a.fin&&!a.pitted&&sv0<PIT.IN&&sv>=PIT.IN&&sv<0&&(lapNow===a.pitLap||(a.wear>.9&&lapNow<S.laps)))enterPit(a);
  }
  const nl=Math.floor(a.s/T.L);
  if(nl>prevLap){if(nl>=1){a.last=raceT-a.lapStart;if(a.last<FL.t&&nl>=1){FL={t:a.last,who:a.name};if(nl>1)ev('fl',a,`Fastest lap for ${a.name}, ${fmt(a.last)}`,3);if(nl>1&&Math.random()<.6)say('rc',`Fastest lap, car ${a.team.num}, ${a.name}, ${fmt(a.last)}.`,1)}}
   a.lapStart=raceT;a.drsOK=drsEnabled&&gapAhead(a)<1;
   if(!DEMO&&!a.fin&&!T.sprint&&nl>=S.laps){a.fin=raceT;if(!AI.some(o=>o!==a&&o.fin)&&!P.fin){ev('finish',a,`${a.name} takes the chequered flag`,10);say('com',`Chequered flag! ${a.name} wins the ${A.TRACKS[trackIdx()].name} Grand Prix for ${a.team.n}!`)}}
   if(!drsEnabled&&nl>=1&&phase=='race'&&leaderLap()>=2){drsEnabled=true;say('rc','DRS enabled.',1)}}
  if(T.sprint&&!DEMO&&!a.fin&&a.s>=T.fin){a.fin=raceT;if(!AI.some(o=>o!==a&&o.fin)&&!P.fin){ev('finish',a,`${a.name} wins the sprint`,10);say('com',`${a.name} wins the Tunnel Sprint for ${a.team.n}!`)}}
  if(T.sprint&&a.s>T.endS-10){a.s=T.endS-10;a.v=0}
  const q=posFromS(a.s,a.lat);a.x=q.x;a.z=q.z;a.h=q.h;a.steerV=T.KS[(q.i+3)%T.N]*3.6;
  const dec=(a.pv-a.v)/dt;a.pv=a.v;a.heat=clamp(a.heat+(dec>12&&a.v>15?dt*2.4:-dt*.6),0,1);
 }
 if(!drsEnabled&&!solo()&&phase=='race'&&P.lap>=2&&leaderLap()>=2){drsEnabled=true;say('rc','DRS enabled.',1)}
 // contact
 for(const a of AI){if(P.dummy||a.pit||P.pit||P.fin)continue;const dx=P.x-a.x,dz=P.z-a.z;if(dx*dx+dz*dz>40)continue;
  const ca=Math.cos(a.h),sa=Math.sin(a.h),lx=dx*ca+dz*sa,lz=-dx*sa+dz*ca;
  if(Math.abs(lx)<5.3&&Math.abs(lz)<1.95){const ox=5.3-Math.abs(lx),oz=1.95-Math.abs(lz);
   if(ox<oz){const sg=Math.sign(lx)||1;P.x+=ca*ox*sg;P.z+=sa*ox*sg;if(lx<0)P.v=Math.min(P.v,a.v*.96);else a.v=Math.min(a.v,P.v*.96)}
   else{const sg=Math.sign(lz)||1;P.x+=-sa*oz*sg*.6;P.z+=ca*oz*sg*.6;a.lat-=sg*oz*.4;P.v*=.995}
   shake=Math.max(shake,.3);if(contactT<=0&&Math.abs(P.v)>15){contactT=4;ev('contact',P,`Wheel-to-wheel with ${a.name}`,6)}}}
}
const pprog=()=>(P.lap-1)*T.L+P.idx*T.ds;
const prog=c=>c.me?pprog():c.s;
const leaderLap=()=>Math.max(P.lap,...AI.map(a=>Math.floor(a.s/T.L)+1));
function standings(){return CARS.slice().sort((a,b)=>(a.fin&&b.fin)?a.fin-b.fin:a.fin?-1:b.fin?1:prog(b)-prog(a))}
const posOf=c=>standings().indexOf(c)+1;
function gapAhead(c){const st=standings(),k=st.indexOf(c);if(k<1)return Infinity;return(prog(st[k-1])-prog(c))/Math.max(25,c.v)}
function gapBehind(c){const st=standings(),k=st.indexOf(c);if(k<0||k>=st.length-1)return Infinity;return(prog(c)-prog(st[k+1]))/Math.max(25,st[k+1].v)}
function checkOrder(){if(S.mode!='gp')return;const st=standings();
 if(order.length==st.length&&raceT>6){
  for(let k=0;k<st.length-1;k++){const c=st[k],v=st[k+1],oc=order.indexOf(c),ov=order.indexOf(v);
   if(oc>ov&&!c.pit&&!v.pit&&!c.fin&&commT<=0){say('com',`${c.me?'The '+c.team.n+' rookie':c.name} gets past ${v.me?'the rookie':v.name.split(' ').pop()} for P${k+1}${turnAt(c.me?pprog():c.s)}!`);commT=6;break}}}
 if(order.length==st.length)st.forEach((c,k)=>{const o=order.indexOf(c);if(o!=k&&o>=0){c.chgT=raceT;c.chgD=o>k?1:-1;const v=st[k+1];if(o>k&&v&&!c.pit&&!v.pit&&!c.fin&&raceT>3)ev('pass',c,`${cname(c)} ${c.me?'pass':'passes'} ${v.me?'you':v.name} for P${k+1}`,c.me||v.me?9:6)}});
 order=st;const me=st.indexOf(P)+1;
 if(!P.dummy&&me!==lastPos&&raceT>5&&phase=='race'&&!P.pit&&!P.fin&&engT<=0){say('eng',me<lastPos?`P${me}, great move. Keep it clean.`:`Lost a place, P${me} now. Stay calm, you'll get it back.`,1);engT=5}
 lastPos=me}

/* ---------- race flow ---------- */
function flash(t){$('msg').textContent=t;$('msg').style.opacity=1;flashT=2}
function drawTower(){if(!P)return;const st=standings(),lead=st[0];
 $('tower').innerHTML=`<p class="spn">Live timing by <b>${A.SPONSORS[3].n}</b></p>`+st.map((c,k)=>{let gap='Leader';if(k){const d=prog(lead)-prog(c);gap=c.fin&&lead.fin?'+'+(c.fin-lead.fin).toFixed(1):d>T.L?'+'+Math.floor(d/T.L)+' lap':'+'+Math.max(0,d/Math.max(30,c.v)).toFixed(1)}
  if(c.pit)gap='PIT';
  const ar=c.chgT!=null&&raceT-c.chgT<3?`<b class="${c.chgD>0?'up':'dn'}">${c.chgD>0?'▲':'▼'}</b>`:'';
  return`<div class="${c.me||(P.dummy&&c.ti==S.team)?'me':''}"><span>${k+1}</span>${ar}<em style="background:${hex(c.team.c)}"></em><span>${c.me?'YOU':esc(c.name.split(' ').pop().slice(0,3).toUpperCase())}</span><u style="background:${COMP[c.tyre].col}"></u><s>${gap}</s></div>`}).join('');
 const fav=P.dummy?st.findIndex(c=>c.ti==S.team):st.indexOf(P);$('pPos').textContent=!solo()?'P'+(fav+1):'TT'}
function finish(){flash('CHEQUERED FLAG');const pos=posOf(P);ev('finish',P,pos==1?'You take the win!':`You cross the line in P${pos}`,pos==1?10:6);
 say('eng',pos==1?'Yes! Yes! P1! What a drive, that is a win!':pos<=3?`P${pos}, that's a podium! Brilliant job.`:`P${pos}. Good fight out there, we'll go again.`,3);
 if(pos==1)say('com',`Chequered flag! The ${P.team.n} rookie wins the ${A.TRACKS[trackIdx()].name} Grand Prix!`);
 setTimeout(()=>{computeRES();if(phase!='menu')startPodium()},3600)}
function computeRES(){if(RES)return;const st=standings(),avg=c=>Math.max(20,prog(c)/Math.max(1,raceT));
 RES=st.map(c=>({c,t:c.fin||raceT+((T.sprint?T.fin:S.laps*T.L)-prog(c))/avg(c)})).sort((a,b)=>a.t-b.t);RES.trk=A.TRACKS[trackIdx()].name;
 if(S.mode=='champ'){RES.forEach((r,k)=>{const ti=r.c.ti;CH.pts[ti]=(CH.pts[ti]||0)+(PTS[k]||0)});CH.log.push({track:A.TRACKS[trackIdx()].id,pos:RES.findIndex(r=>r.c.me)+1});CH.round++;RES.champ=true;save()}}
function showResults(){if(phase=='menu')return;computeRES();phase='done';$('hud').dataset.m='';
 const rows=RES,win=rows[0].t;
 $('resT').innerHTML=rows.map((r,k)=>`<tr class="${r.c.me?'me':''}"><td>${k+1}</td><td><em style="background:${hex(r.c.team.c)}"></em>${r.c.me?'You':esc(r.c.name)}</td><td class="hm">${esc(r.c.team.n)}</td><td>${r.c.stops} stop${r.c.stops==1?'':'s'}</td><td>${k?'+'+(r.t-win).toFixed(3):fmt(r.t)}</td></tr>`).join('');
 const me=rows.findIndex(r=>r.c.me)+1;
 if(T.sprint&&!P.dummy){const me2=rows.findIndex(r=>r.c.me)+1;$('resTitle').textContent=(me2==1?'Sprint win! ':'Finished P'+me2+' · ')+'time '+fmt(P.fin||P.last)+' · top speed '+Math.round((P.vmax||0)*3.6)+' km/h · best ever '+fmt(BESTS[A.TRACKS[trackIdx()].id])}
 else if(P.dummy){const fp=rows.findIndex(r=>r.c.ti==S.team)+1;$('resT').querySelectorAll('tr')[fp-1]?.classList.add('me');$('resTitle').textContent=`${rows[0].c.name} wins for ${rows[0].c.team.n} · your team finished P${fp} · fastest lap ${fmt(FL.t)} (${FL.who})`}
 else $('resTitle').textContent=(me==1?'Victory!':'Finished P'+me)+' · your best lap '+fmt(P.bestRace)+' · fastest lap '+fmt(FL.t)+' ('+FL.who+')';
 const cb=$('champBox');cb.style.display=RES.champ?'':'none';
 if(RES.champ){const tbl=TEAMS.map((t,i)=>({i,p:CH.pts[i]||0})).sort((a,b)=>b.p-a.p),over=CH.round>=NB;
  $('champT').innerHTML=tbl.map((r,k)=>`<tr class="${r.i==S.team?'me':''}"><td>${k+1}</td><td><em style="background:${hex(TEAMS[r.i].c)}"></em>${r.i==S.team?'You':esc(TEAMS[r.i].d)}</td><td>${r.p} pts</td></tr>`).join('');
  $('champH').textContent=over?(tbl[0].i==S.team?'You are the champion!':`${TEAMS[tbl[0].i].d} wins the championship`):`Championship after round ${CH.round} of ${NB}`;
  $('again').textContent=over?'New season':'Next round';if(over&&!RES.over){RES.over=true;CH={round:0,pts:{},log:[]};save()}}
 else $('again').textContent=S.mode=='mp'?'Back to lobby':P.dummy?'Watch another race':'Race again';$('resMenu').textContent=S.mode=='mp'?'Leave room':'Menu';
 if(music&&S.music)music.play('menu',.45);
 $('res').style.display='flex'}

/* ---------- podium ceremony ---------- */
const figGeo={leg:new THREE.CylinderGeometry(.17,.19,.85,8),torso:new THREE.CylinderGeometry(.26,.22,.7,10),arm:new THREE.CylinderGeometry(.07,.07,.62,6),head:new THREE.SphereGeometry(.21,14,10),
 step:new THREE.BoxGeometry(1.8,1,1.8),cup:new THREE.LatheGeometry([[0,0],[.12,0],[.04,.08],[.04,.3],[.2,.42],[.22,.62],[0,.6]].map(p=>new THREE.Vector2(p[0],p[1])),16)};
figGeo.leg.translate(0,.42,0);figGeo.torso.translate(0,1.2,0);figGeo.arm.translate(0,-.31,0);figGeo.head.translate(0,1.78,0);figGeo.step.translate(0,.5,0);
function figure(t,cup){const g=new THREE.Group(),sm=new THREE.MeshStandardMaterial({color:t.c,roughness:.6}),am=new THREE.MeshPhysicalMaterial({color:t.a,clearcoat:1,roughness:.3});
 g.add(new THREE.Mesh(figGeo.leg,sm),new THREE.Mesh(figGeo.torso,sm),new THREE.Mesh(figGeo.head,am));const arms=[];
 for(const z of [-.32,.32]){const p=new THREE.Group();p.position.set(0,1.5,z);p.add(new THREE.Mesh(figGeo.arm,sm));g.add(p);arms.push(p)}
 if(cup){const c=new THREE.Mesh(figGeo.cup,new THREE.MeshStandardMaterial({color:0xffc83d,metalness:1,roughness:.2}));c.position.set(0,-.7,0);arms[1].add(c)}
 g.userData.arms=arms;g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function startPodium(){if(solo()){showResults();return}phase='podium';podT=0;fwT=0;$('hud').dataset.m='podium';$('lights').style.display='none';speechStop();
 const top=RES.slice(0,3).map(r=>r.c),PS=((T.s0)||0)+95,q=posFromS(PS,T.sprint?-2.5:HW+8.2),rot=T.sprint?-q.h:Math.PI-q.h;
 podG=new THREE.Group();podG.position.set(q.x,0,q.z);podG.rotation.y=rot;scene.add(podG);
 const cols=[0xffc83d,0xd6dbe2,0xd08a4a],H=[1.5,1.1,.8],X=[0,-2,2];
 const back=new THREE.Mesh(new THREE.PlaneGeometry(8.5,5),new THREE.MeshBasicMaterial({map:A.ctex(512,300,(g,w,h)=>{g.fillStyle='#e10600';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='italic 800 92px "Barlow Condensed",sans-serif';g.textAlign='center';g.fillText('APEX GP',w/2,150);g.font='700 40px "Barlow Condensed",sans-serif';g.fillText(RES.trk.toUpperCase(),w/2,215);for(let k=0;k<4;k++)A.drawSponsor(g,A.SPONSORS[(k*2+1)%8],12+k*124,240,116,46)})}));
 back.position.set(0,2.5,-1.3);podG.add(back);
 top.forEach((c,k)=>{const st=new THREE.Mesh(figGeo.step,new THREE.MeshStandardMaterial({color:cols[k],metalness:.4,roughness:.35}));st.scale.y=H[k];st.position.x=X[k];st.receiveShadow=st.castShadow=true;podG.add(st);
  const f=figure(c.team,k==0);f.position.set(X[k],H[k],0);f.rotation.y=-Math.PI/2;podG.add(f);c.fig=f});
 podG.userData.top=top;
 CARS.forEach(c=>c.g.visible=top.includes(c));
 top.forEach((c,k)=>{const p=posFromS(PS-10+k*10,T.sprint?3.6:2.6);c.x=p.x;c.z=p.z;c.h=p.h;c.v=0;placeCar(c,p.x,p.z,p.h,0,0,0,0)});
 $('podNames').innerHTML=[1,0,2].map(k=>top[k]?`<div class="pn p${k+1}"><i>${k+1}</i><b>${top[k].me?'You':esc(top[k].name)}</b><small>${esc(top[k].team.n)}</small></div>`:'').join('');
 $('podium').style.display='flex';
 if(music&&S.music)music.play('podium',.6);
 const me=top.indexOf(P);say('com',me==0?`What a moment! The ${P.team.n} rookie takes the top step at ${RES.trk}!`:`${top[0].name} on the top step for ${top[0].team.n}!`,2)}
function stepPodium(dt,t){podT+=dt;const c=podG.position,ro=podG.rotation.y,zx=Math.sin(ro),zz=Math.cos(ro),xx=Math.cos(ro),xz=-Math.sin(ro),r=12-Math.min(4,podT*.35),sw=Math.sin(podT*.28)*6;
 cam.position.set(c.x+zx*r+xx*sw,3+Math.sin(podT*.4)*1.2,c.z+zz*r+xz*sw);cam.lookAt(c.x,2,c.z);cam.fov=50;cam.updateProjectionMatrix();
 podG.userData.top.forEach((c2,k)=>{const f=c2.fig,arms=f.userData.arms,w=Math.sin(t*(5+k)+k);arms[0].rotation.x=-(2.3+w*.4);arms[1].rotation.x=2.3+w*.4;f.position.y=[1.5,1.1,.8][k]+Math.max(0,Math.sin(t*4+k*2))*.12;
  if(podT>2.5){const hp=new THREE.Vector3(0,2.6,.4);f.localToWorld(hp);for(let n=0;n<3;n++)SM.spawn(hp.x,hp.y,hp.z,(Math.random()-.5)*4,6+Math.random()*3,(Math.random()-.5)*4,1.2,.22,.6,1,.96,.75,.75,-9.8,.3)}});
 if(Math.random()<dt*30)confetti(c.x,14,c.z,2);
 fwT-=dt;if(fwT<=0){fwT=.5+Math.random()*.6;if(T.sprint){const p=posFromS(((T.s0)||0)+40+Math.random()*120,(Math.random()-.5)*16);firework(p.x,9,p.z)}else{const p=posFromS(-140+Math.random()*280,HW+40+Math.random()*30);firework(p.x,40+Math.random()*30,p.z)}}
 sunFollow({x:c.x,z:c.z});
 if(podT>16)endPodium()}
function endPodium(){if(phase!='podium')return;$('podium').style.display='none';if(podG){scene.remove(podG);podG=null}CARS.forEach(c=>c.g.visible=true);showResults()}
function startRace(){if(S.mode=='mp'&&'startRace'=='startRace'){startRace0();return}wipe(()=>{startRace0();if(/^(toMenu|closeGarage|closeTrackBuilder)$/.test('startRace'))menuEnter()})}
function startRace0(){initSnd();$('mp').style.display='none';$('menu').style.display='none';$('res').style.display='none';$('pause').style.display='none';paused=false;
 $('hud').style.display='block';$('podium').style.display='none';if(matchMedia('(pointer:coarse)').matches&&S.mode!='spec')$('touch').style.display='block';$('touch').style.display=S.mode=='spec'?'none':$('touch').style.display;camInit=false;setup()}
function toMenu(){if(S.mode=='mp'&&'toMenu'=='startRace'){toMenu0();return}wipe(()=>{toMenu0();if(/^(toMenu|closeGarage|closeTrackBuilder)$/.test('toMenu'))menuEnter()})}
function toMenu0(){speechStop();$('tut').style.display='none';$('grad').style.display='none';paused=false;phase='menu';RP.on=false;if(podG){scene.remove(podG);podG=null}$('podium').style.display='none';CARS.forEach(c=>c.g.visible=true);if(music&&S.music)music.play('menu',.5);['hud','touch','pause','res','rbar'].forEach(id=>$(id).style.display='none');document.body.classList.remove('spec');flagObj.visible=false;if(bigScr)bigScr.g.visible=false;$('menu').style.display='flex';drawMenu();setupDemo()}
$('startBtn').onclick=startRace;$('again').onclick=()=>{if(S.mode=='mp'){mpToLobby();return}if(S.mode=='champ'){$('res').style.display='none'}startRace()};$('restart').onclick=startRace;
$('resume').onclick=()=>setPause(false);$('quit').onclick=()=>{if(S.mode=='mp'){setPause(false);mpToLobby()}else toMenu()};$('resMenu').onclick=()=>{if(S.mode=='mp')mpLeave();toMenu()};
$('instant').onclick=()=>startReplay('pause');$('watch').onclick=()=>startHighlights();

/* ---------- pit stop HUD + pit camera ---------- */
let pitDoneT=0,pitCamT=0,pitCamOn=false,pitCamA=0;const phEl=$('pitHud'),phTime=phEl.querySelector('.ph-time'),phMsg=phEl.querySelector('.ph-msg'),phBar=phEl.querySelector('.ph-bar span'),phDots=[...phEl.querySelectorAll('.ph-car i')];
function pitHudDone(dur,best){pitDoneT=2.8;phTime.innerHTML=dur.toFixed(2)+'<small>s</small>';phMsg.textContent=best?'Fastest stop of the race!':'Released · push now';phEl.classList.add('show','go');phEl.classList.toggle('best',!!best);phBar.style.width='100%';phDots.forEach(d=>{d.className='on'});if(best)flash('⚡ '+dur.toFixed(2)+'s PIT STOP')}
function pitHudFrame(dt){if(!P||P.dummy||RP.on||!crews.length){phEl.classList.remove('show');return}
 const cr=crews[P.box],st=P.pit&&P.pit.st;
 if(st=='stop'||(st=='in'&&cr&&cr.st>=1)){const u=st=='stop'?clamp(cr.u,0,1):0;pitDoneT=0;phEl.classList.add('show');phEl.classList.remove('best');phEl.classList.toggle('go',u>.93);
  phTime.innerHTML=(st=='stop'?cr.t:0).toFixed(1)+'<small>s</small>';
  phMsg.textContent=st=='in'?'Brake for your box':u<.08?'Jacks up':u<.33?'Wheel guns':u<.52?'Old tyres off · new on':u<.8?'Guns on':u<.93?'Jacks down':'GO GO GO';
  phBar.style.width=(u*100).toFixed(0)+'%';const cl=u>=.52?'on':u>.33?'off':'';phDots.forEach(d=>{if(d.className!==cl)d.className=cl});return}
 if(pitDoneT>0){pitDoneT-=dt;if(pitDoneT<=0)phEl.classList.remove('show')}else phEl.classList.remove('show')}
// swings the camera round the car while the crew works
function pitCam(dt){if(!P||P.dummy||RP.on||!crews.length)return false;const cr=crews[P.box],st=P.pit&&P.pit.st;
 const near=st=='stop'||(st=='in'&&Math.hypot(P.x-cr.ox,P.z-cr.oz)<26)||(st=='out'&&pitCamT<.75);
 if(!near){if(pitCamOn){pitCamOn=false;camInit=true}return false}
 if(!pitCamOn){pitCamOn=true;pitCamT=0;pitCamA=.62}
 if(st=='out')pitCamT+=dt;else pitCamT=0;if(st=='stop')pitCamA+=dt*.32;
 const a=Math.min(pitCamA,2.2),r=10.5,ds=Math.cos(a)*r,dl=Math.sin(a)*r+.6;
 const tx=cr.ox+cr.tx*ds+cr.nx*dl,tz=cr.oz+cr.tz*ds+cr.nz*dl,k=Math.min(1,dt*3);
 cam.position.x+=(tx-cam.position.x)*k;cam.position.z+=(tz-cam.position.z)*k;cam.position.y+=(5.2-cam.position.y)*k;
 cam.lookAt(st=='out'?P.x:cr.ox,.45,st=='out'?P.z:cr.oz);cam.fov+=(52-cam.fov)*k;cam.updateProjectionMatrix();return true}
/* ---------- tyre / pit UI ---------- */
function updTyreUI(){if(!P)return;const c=COMP[P.tyre];$('tyreCur').style.borderColor=c.col;$('tyreCur').textContent=P.tyre;
 $('tyreNext').innerHTML=['S','M','H','W'].map(k=>`<button class="tn${P.next==k?' sel':''}" data-c="${k}" style="border-color:${COMP[k].col}" aria-label="${COMP[k].n} for next stop">${k}</button>`).join('');
 $('boxBtn').classList.toggle('on',!!P.boxReq);$('boxBtn').textContent=P.pit?'IN PIT':P.boxReq?'BOXING':'BOX (B)'}

/* ---------- replay ---------- */
const rdur=()=>Math.max(0,(REC.f.length-1)*REC.dt);
const HLCAP={start:'Race start',pass:'Overtake',pit:'Pit stop',crash:'Big moment',contact:'Contact',fl:'Fastest lap',finish:'Chequered flag',off:'Off track',fill:'On track'};
const favIdx=()=>Math.max(0,CARS.findIndex(c=>c.me||(P&&P.dummy&&c.ti==S.team)));
function buildHL(){const dur=rdur();if(dur<4)return null;const me=favIdx(),segs=[];
 const add=(e,from,to,speed,cam,focus,txt)=>{from=clamp(from,0,dur);to=clamp(to,0,dur);if(to-from<1.2)return false;
  if(segs.some(q=>from<q.to-.6&&to>q.from+.6))return false;segs.push({type:e,from,to,speed,cam,focus,txt,lap:0});return true};
 add('start',0,5.5,1,3,me,'Lights out and away they go');
 const fin=EV.filter(e=>e.type=='finish').sort((a,b)=>a.t-b.t)[0];if(fin)add('finish',fin.t-4.5,fin.t+2,1,0,fin.i,fin.txt);
 const W={pass:[3.5,2,.7,0],pit:[3.5,2.5,1,1],crash:[2.5,2.5,.6,0],contact:[2.5,2,.7,2],fl:[4,1.2,1,2],off:[2.5,1.8,.8,0]};
 const real=()=>segs.reduce((n,q)=>n+(q.to-q.from)/q.speed,0);
 for(const e of EV.slice().sort((a,b)=>b.sc-a.sc||a.t-b.t)){const w=W[e.type];if(!w)continue;if(real()>=27)break;add(e.type,e.t-w[0],e.t+w[1],w[2],w[3],e.i,e.txt)}
 for(let n=0;n<40&&real()<29.5;n++){const t=5+Math.random()*Math.max(1,dur-12),fc=n%2?me:(Math.random()*CARS.length)|0;add('fill',t,t+4,1,[1,2,0][n%3],fc,`${cname(CARS[fc])} on the push`)}
 segs.sort((a,b)=>a.from-b.from);
 let tot=real();if(tot>30){const k=30/tot;segs.forEach(q=>{if(q.type!='finish'&&q.type!='start')q.to=q.from+(q.to-q.from)*k});tot=real()}
 if(tot>30){const l=segs[segs.length-1];l.to-=(tot-30)*l.speed}
 let b=0;segs.forEach(q=>{q.b=b;b+=(q.to-q.from)/q.speed;q.e=b;const fi=Math.min(REC.f.length-1,Math.floor(q.from/REC.dt));q.lap=REC.f[fi][CARS.length*7]||1});
 return{segs,total:b,t:0,k:-1,done:false}}
function startHighlights(){const H=buildHL();if(!H){startReplay('res');return}speechStop();
 RP={on:true,from:'res',t:0,play:true,speed:1,cam:3,focus:favIdx(),tv:-1,drag:false,hl:H};
 $('res').style.display='none';$('pause').style.display='none';$('rbar').style.display='none';$('hud').dataset.m='hl';$('hlEnd').style.display='none';
 const win=RES&&RES[0]?RES[0].c:null;$('hlT1').textContent=(RES&&RES.trk)||A.TRACKS[trackIdx()].name;
 $('hlT2').textContent=(win?`Winner: ${win.me?'You':win.name} · ${win.team.n}`:'Race highlights')+` · presented by ${A.SPONSORS[5].n}`;
 $('hlTitle').classList.remove('show');void $('hlTitle').offsetWidth;$('hlTitle').classList.add('show');$('hl').style.display='block';
 if(ghostCar)ghostCar.visible=false;if(music&&S.music)music.play('hl',.6)}
function hlSeg(q){tvCur=-1;camInit=false;const w=$('hlWipe');w.classList.remove('go');void w.offsetWidth;w.classList.add('go');
 const c=$('hlCap');c.querySelector('b').textContent=HLCAP[q.type]+(q.speed<1?' · slow motion':'');c.querySelector('span').textContent=q.txt;c.querySelector('i').textContent='LAP '+q.lap;
 c.classList.remove('show');void c.offsetWidth;c.classList.add('show')}
function hlEndCard(){const H=RP.hl;H.done=true;RP.play=false;$('hlEnd').style.display='flex';$('hlCap').classList.remove('show')}
$('hlAgain').onclick=()=>startHighlights();
$('hlFull').onclick=()=>{RP.hl=null;$('hl').style.display='none';$('hud').dataset.m='';$('hud').classList.add('rp');$('rbar').style.display='flex';$('rslider').max=rdur();RP.t=0;RP.play=true;RP.speed=1;RP.cam=0;tvCur=-1;updRUI();if(music&&S.music)music.play('menu',.35)};
$('hlSkip').onclick=()=>$('hlFull').onclick();$('hlExit').onclick=()=>endReplay();
function startReplay(from){if(REC.f.length<10){flash('Nothing recorded yet');return}speechStop();
 RP={on:true,from,t:from=='pause'?Math.max(0,rdur()-25):0,play:true,speed:1,cam:0,focus:favIdx(),tv:-1,drag:false};
 $('pause').style.display='none';$('res').style.display='none';$('hud').classList.add('rp');$('rbar').style.display='flex';$('rslider').max=rdur();
 if(ghostCar)ghostCar.visible=false;updRUI()}
function endReplay(){RP.on=false;RP.hl=null;$('hl').style.display='none';$('hud').dataset.m='';$('rbar').style.display='none';$('hud').classList.remove('rp');if(music&&S.music)music.play('menu',.45);
 CARS.forEach(c=>c.g.userData.setCompound(COMP[c.tyre].col));
 if(RP.from=='pause')$('pause').style.display='flex';else $('res').style.display='flex'}
const RCAMS=['TV cameras','Chase','Onboard','Helicopter'];
function updRUI(){$('rplay').textContent=RP.play?'❚❚':'▶';$('rspeed').textContent=RP.speed+'×';$('rcam').textContent=RCAMS[RP.cam];
 const c=CARS[RP.focus];$('rfocus').textContent=c.me?'You':c.name;$('rfocus').style.borderColor=hex(c.team.c)}
$('rplay').onclick=()=>{if(RP.t>=rdur())RP.t=0;RP.play=!RP.play;updRUI()};
$('rspeed').onclick=()=>{const L=[.25,.5,1,2,4];RP.speed=L[(L.indexOf(RP.speed)+1)%L.length];updRUI()};
$('rcam').onclick=()=>{RP.cam=(RP.cam+1)%4;updRUI()};
$('rfocus').onclick=()=>{RP.focus=(RP.focus+1)%CARS.length;RP.tv=-1;updRUI()};
$('rexit').onclick=endReplay;
$('rslider').addEventListener('input',e=>{RP.t=+e.target.value;RP.drag=true});$('rslider').addEventListener('change',()=>RP.drag=false);
function replayKey(e){if(RP.hl){if(e.code=='Escape')endReplay();if(e.code=='Enter')$('hlFull').onclick();e.preventDefault();return}if(e.code=='Space'){$('rplay').click();e.preventDefault()}if(e.code=='ArrowLeft')RP.t=Math.max(0,RP.t-5);if(e.code=='ArrowRight')RP.t=Math.min(rdur(),RP.t+5);
 if(e.code=='KeyC')$('rcam').click();if(e.code=='KeyF')$('rfocus').click();if(e.code=='Escape')endReplay()}
const RPOS=[];
function replayStep(dt){
 const H=RP.hl;
 if(H){if(!H.done){H.t+=dt;if(H.k<0||H.t>=H.segs[H.k].e){H.k++;if(H.k>=H.segs.length){H.k=H.segs.length-1;hlEndCard()}else hlSeg(H.segs[H.k])}
   const q=H.segs[H.k];if(!H.done){RP.t=Math.min(q.to,q.from+(H.t-q.b)*q.speed);RP.speed=q.speed;RP.cam=q.cam;RP.focus=q.focus;RP.play=true}
   $('hlBar').style.width=Math.min(100,H.t/H.total*100)+'%';$('hlTime').textContent=Math.min(H.total,H.t).toFixed(0)+'s / '+Math.round(H.total)+'s'}}
 else if(RP.play&&!RP.drag){RP.t+=dt*RP.speed;if(RP.t>=rdur()){RP.t=rdur();RP.play=false;updRUI()}}
 const fi=RP.t/REC.dt,a=Math.min(Math.floor(fi),REC.f.length-1),b=Math.min(a+1,REC.f.length-1),f=fi-a,F0=REC.f[a],F1=REC.f[b];
 const sdt=RP.play?dt*RP.speed:0;
 CARS.forEach((c,k)=>{const o=k*7,x=F0[o]+(F1[o]-F0[o])*f,z=F0[o+1]+(F1[o+1]-F0[o+1])*f,h=F0[o+2]+wr(F1[o+2]-F0[o+2])*f,v=F0[o+3]+(F1[o+3]-F0[o+3])*f;
  RPOS[k]={x,z,h,v};placeCar(c,x,z,h,v,F0[o+4],sdt,F0[o+5]&1,0,0);c.g.userData.setCompound(COMP['SMH'[F0[o+6]]||'M'].col)});
 const lt=F0[CARS.length*7]||0;$('rinfo').textContent='REPLAY · '+(lt>0?'Lap '+lt:'Start')+' · '+fmt(RP.t);
 if(!RP.drag)$('rslider').value=RP.t;
 const tgt=RPOS[RP.focus];camFollow(tgt,[3,0,2,4][RP.cam],dt);
 sunFollow(tgt);
 const ex=T.crowdUpdate(performance.now()/1000,RPOS,dt);updSnd(tgt,RPOS,ex)}

/* ---------- HUD ---------- */
$('leds').innerHTML='<i></i>'.repeat(15);const LED=[...$('leds').children];
const mm=$('mm'),mg=mm.getContext('2d');let mmInit=null;
function mmSetup(){const w=mm.clientWidth,h=mm.clientHeight;mm.width=w*2;mm.height=h*2;const[a,b,c,d]=T.bounds;const s=Math.min((mm.width-30)/(b-a),(mm.height-30)/(d-c));
 mmInit={s,ox:(mm.width-(b-a)*s)/2-a*s,oy:(mm.height-(d-c)*s)/2-c*s,w}}
function drawMM(list){if(!mmInit||mmInit.w!=mm.clientWidth)mmSetup();const{s,ox,oy}=mmInit;mg.clearRect(0,0,mm.width,mm.height);
 mg.lineJoin='round';mg.beginPath();for(let i=0;i<=T.N;i+=4){const j=i%T.N;mg[i?'lineTo':'moveTo'](T.PX[j]*s+ox,T.PZ[j]*s+oy)}mg.closePath();
 mg.strokeStyle='rgba(255,255,255,.25)';mg.lineWidth=10;mg.stroke();mg.strokeStyle='#e8e8e8';mg.lineWidth=3;mg.stroke();
 mg.fillStyle='#e10600';mg.fillRect(T.PX[0]*s+ox-2,T.PZ[0]*s+oy-7,4,14);
 list.forEach((c,k)=>{const me=CARS[k]===P||(P.dummy&&CARS[k].ti==S.team);mg.fillStyle=me?'#ffd400':hex(CARS[k].team.c);mg.beginPath();mg.arc(c.x*s+ox,c.z*s+oy,me?8:6,0,7);mg.fill();mg.strokeStyle='#000';mg.lineWidth=me?2:1.5;mg.stroke()})}
let hudT=0;
function updHUD(dt){
 $('spd').firstChild.nodeValue=Math.round(Math.abs(P.v)*3.6);$('gear').textContent=P.gear<0?'R':P.gear==0?'N':P.gear;
 const r=(P.rpm-7500)/4800;LED.forEach((l,k)=>{const on=r*15>k;l.style.background=on?(k<5?'#22d34a':k<10?'#ff2a2a':'#4c7dff'):'#222'});
 $('pLap').textContent=T.sprint?(P.fin?'FINISHED':Math.max(0,Math.round(T.fin-P.idx*T.ds))+' M TO GO'):!solo()?'LAP '+clamp(P.lap,1,S.laps)+'/'+S.laps:'LAP '+Math.max(1,P.lap);
 const cur=P.lap>=1&&!P.fin?raceT-P.lapStart:0;$('tCur').textContent=fmt(cur);$('tLast').textContent=fmt(P.last);$('tBest').textContent=fmt(BESTS[A.TRACKS[trackIdx()].id]);
 let dl='';if(bestTimes&&curLap&&P.lap>=1&&!P.fin){const b=bestTimes[P.idx];if(!isNaN(b)){const d=cur-b;dl=(d>0?'+':'−')+Math.abs(d).toFixed(3);$('tDelta').className=d>0?'up':'dn'}}
 $('tDelta').textContent=P.inval?'LAP INVALID':dl;if(P.inval)$('tDelta').className='up';
 const wrong=Math.cos(wr(P.h-T.ANG[P.idx]))<-.3&&Math.abs(P.v)>3;$('warn').textContent=P.pit?(P.pit.st=='stop'||phEl.classList.contains('show')?'':'PIT LIMITER'):wrong?'WRONG WAY':Math.abs(P.lat)>HW+6?'OFF TRACK':'';
 $('ersBar').style.width=(P.ers*100)+'%';$('ersBar').classList.toggle('on',!!(inp.q&&P.ers>0&&inp.t));
 const dz=drsZone(P)&&(P.drsOK||solo());$('drs').className=P.drs?'open':dz?'ready':'';
 $('wear').textContent=Math.round((1-P.wear)*100)+'%';$('wear').style.color=P.wear>.75?'#ff4d4d':P.wear>.5?'#ffd400':'#fff';
 if(flashT>0){flashT-=dt;if(flashT<=0)$('msg').style.opacity=0}
 hudT-=dt;if(hudT<=0){hudT=.25;drawTower();drawMM(CARS);updTyreUI()}}

/* ---------- camera & placement ---------- */
let camInit=false,tvCur=-1;
const look=new THREE.Vector3();
function placeCar(c,x,z,h,v,steer,dt,drs,pitch,roll){const g=c.g;g.position.set(x,c.lift||0,z);g.rotation.y=-h;g.rotation.z=pitch||0;g.rotation.x=roll||0;const u=g.userData;
 for(const w of u.wheels){w.wh.rotation.z-=v*dt/w.r;if(w.f)w.piv.rotation.y=-clamp(steer,-.4,.4)*1.4}
 u.drs.rotation.z+=((drs?.42:0)-u.drs.rotation.z)*.3;u.setBrake(c.heat||0);u.head.rotation.x+=((c.tilt!=null?c.tilt:-clamp(steer,-.4,.4)*.5)-u.head.rotation.x)*.2;
 u.rl.emissiveIntensity=c.pit?((performance.now()/120|0)%2?4:0):.3}
function camFollow(t,mode,dt){const fx=Math.cos(t.h),fz=Math.sin(t.h);
 if(!camInit){camH=t.h}camH+=wr(t.h-camH)*Math.min(1,dt*7);const cx=Math.cos(camH),cz=Math.sin(camH);
 if(mode==2){cam.position.set(t.x+fx*.12,1.13,t.z+fz*.12);cam.lookAt(t.x+fx*30,.85,t.z+fz*30);cam.fov=74}
 else if(mode==3){// TV cameras
  let best=-1,bd=1e9;T.cams.forEach((c,k)=>{const d=Math.hypot(c.x-t.x,c.z-t.z);if(d<bd){bd=d;best=k}});
  const cur=T.cams[tvCur];const cd=cur?Math.hypot(cur.x-t.x,cur.z-t.z):1e9;if(tvCur<0||(best!=tvCur&&(bd<cd-35||cd>170)))tvCur=best;
  const c=T.cams[tvCur],d=Math.hypot(c.x-t.x,c.z-t.z);cam.position.set(c.x,c.y,c.z);cam.lookAt(t.x+fx*2,.7,t.z+fz*2);cam.fov=clamp(2*Math.atan(7/Math.max(d,1))*57.3,6,55)}
 else if(mode==4){const px=t.x-cx*45,pz=t.z-cz*45,k=camInit?1-Math.exp(-dt*2):1;cam.position.x+=(px-cam.position.x)*k;cam.position.y+=((T&&T.sprint?9.5:60)-cam.position.y)*k;cam.position.z+=(pz-cam.position.z)*k;cam.lookAt(t.x+fx*10,0,t.z+fz*10);cam.fov=42}
 else{const d=mode?13:8.2,hh=mode?4.6:2.5,px=t.x-cx*d,pz=t.z-cz*d,k=camInit?1-Math.exp(-dt*10):1;
  cam.position.x+=(px-cam.position.x)*k;cam.position.y+=(hh-cam.position.y)*k;cam.position.z+=(pz-cam.position.z)*k;
  look.set(t.x+fx*5,1,t.z+fz*5);cam.lookAt(look);cam.fov=60+Math.min(14,Math.abs(t.v)*.16)+tunF*7}
 camInit=true;
 if(shake>0){cam.position.x+=(Math.random()-.5)*shake*.4;cam.position.y+=(Math.random()-.5)*shake*.3;shake=Math.max(0,shake-dt*1.5)}
 cam.updateProjectionMatrix()}
function tunnelLight(dt){if(T&&T.sprint){tunF=1;hemi.intensity=T.th.hemi[2];sun.intensity=T.th.sun[1];return}let inT=0;if(T&&T.tunnel){const f=phase=='race'||phase=='done'||phase=='lights'?(RP.on?null:(P&&!P.dummy?P:null)):null;if(f)inT=T.inTun(f.idx)?1:0;else if(RP.on&&RPOS[RP.focus]){const q=RPOS[RP.focus];let b=1e9,bi=0;for(let i=0;i<T.N;i+=6){const d=(q.x-T.PX[i])**2+(q.z-T.PZ[i])**2;if(d<b){b=d;bi=i}}inT=T.inTun(bi)?1:0}}
 tunF+=(inT-tunF)*Math.min(1,dt*5);const th=T?T.th:null;if(th){hemi.intensity=th.hemi[2]*(1-.6*tunF);sun.intensity=th.sun[1]*(1-.85*tunF)}}
function sunFollow(t){sun.position.set(t.x+SUNDIR.x*150,SUNDIR.y*150,t.z+SUNDIR.z*150);sun.target.position.set(t.x,0,t.z)}

/* ---------- title screen & demo race ---------- */
function dummyP(){return{me:true,dummy:true,g:new THREE.Group(),team:TEAMS[S.team],ti:S.team,name:'You',x:0,z:0,h:0,v:0,steer:0,idx:0,lap:0,cp:true,lapStart:0,last:NaN,bestRace:Infinity,fin:0,rpm:0,gear:0,lat:0,slip:0,tyre:'M',wear:0,next:'S',boxReq:false,pit:null,ers:1,drs:false,drsOK:false,s:0,box:S.team,secStart:0,inval:false,ax:0,ay:0,stops:0,heat:0,tilt:0}}
function setupDemo(){if(!T)return;CARS.forEach(c=>scene.remove(c.g));if(ghostCar)scene.remove(ghostCar);AI=[];CARS=[];P=dummyP();DEMO=true;raceT=20;drsEnabled=false;SM.clear();FX.clear();
 TEAMS.forEach((tm0,ti)=>{const tm=teamObj(ti),g=carFor(ti);g.visible=true;scene.add(g);const a={g,ti,team:tm,name:tm.d,s:T.L*.2-ti*38,lat:ti%2?2:-2,v:55,skill:.9+Math.random()*.07,react:0,shift:0,fin:0,x:0,z:0,h:0,tyre:'M',wear:0,pit:null,pitted:true,box:ti,lapStart:0,last:NaN,drs:false,drsOK:false,steerV:0,stops:0,pitLap:0,heat:0,pv:55};
  AI.push(a);CARS.push(a);g.userData.setCompound(COMP.M.col)});demoCamT=0}
function demoStep(dt,tsec){raceT+=dt;if(T.sprint)AI.forEach(a=>{if(a.s>T.fin+250){a.s=T.s0+Math.random()*150;a.v=45}});stepAI(dt/2);stepAI(dt/2);AI.forEach(a=>{a.wear=0;placeCar(a,a.x,a.z,a.h,a.v,a.steerV*.4,dt,a.drs);emitCar(a,dt,false)});
 demoCamT-=dt;if(demoCamT<=0){demoCamT=5+Math.random()*3;demoCam={m:[3,3,4,1,2,3][(Math.random()*6)|0],f:(Math.random()*AI.length)|0};tvCur=-1;camInit=false}
 const tg=AI[demoCam.f];if(phase=='title'&&cine&&AI.includes(cine.car))cineCam(dt);else{camFollow(tg,demoCam.m,dt);sunFollow(tg)}T.crowdUpdate(tsec,CARS,dt)}
/* ---------- cinematic title: camera shots on the demo race, synced to the title music ---------- */
let cine=null;
{const L=$('tLogo'),txt='APEX GP';L.innerHTML=[...txt].map((ch,k)=>ch==' '?'<span class="sp"> </span>':`<span style="--i:${k}"${k>4?' class="r"':''}>${ch}</span>`).join('');
 const sl=document.querySelector('#title .tsl');sl.innerHTML=Array.from({length:22},(_,k)=>`<i class="${k%4==0?'r':''}" style="top:${(5+Math.random()*90).toFixed(1)}%;--d:${(.35+Math.random()*.6).toFixed(2)}s;--w:${(2.4+Math.random()*1.2).toFixed(2)}s;opacity:${(.25+Math.random()*.6).toFixed(2)};height:${Math.random()<.3?3:1}px"></i>`).join('')}
function whoosh(vol,dur,f0,f1){if(!snd||!sndOn)return;const AC=snd.A,t=AC.currentTime;try{const s=AC.createBufferSource();s.buffer=snd.nb;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.2;bp.frequency.setValueAtTime(f0,t);bp.frequency.exponentialRampToValueAtTime(f1,t+dur);
 const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+dur*.6);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(bp).connect(g).connect(snd.out);s.start(t,Math.random());s.stop(t+dur+.05)}catch(e){}}
function cineStart(){if(!AI.length)return;let b=AI[0];AI.forEach(a=>{if(a.s>b.s&&!a.pit)b=a});cine={car:b,t0:performance.now(),cut:0};
 $('tCapT').textContent=T&&T.def?T.def.name:'Grand Prix Series';$('tCapS').textContent=(T&&T.def&&T.def.tag?T.def.tag+' · ':'')+'Round 1';
 setTimeout(()=>whoosh(.5,.5,300,2400),1050);setTimeout(()=>whoosh(.8,.7,200,3200),2200)}
const sm3=u=>u*u*(3-2*u);
function cineCam(dt){const c=cine.car,t=(performance.now()-cine.t0)/1000,ch=Math.cos(c.h),sh=Math.sin(c.h),F=(f,s,y)=>[c.x+ch*f-sh*s,y,c.z+sh*f+ch*s];let p,l,fov,shake=0;
 if(t<1.25){const u=t/1.25;p=F(2.55,1.95-.35*u,.3);l=F(1.85,.75,.33);fov=30}
 else if(t<2.4){const u=(t-1.25)/1.15;p=F(-4.4+.9*u,.55,.5);l=F(9,0,.7);fov=60;shake=.025}
 else if(t<5.6){const u=sm3(Math.min(1,(t-2.4)/3.2));p=F(9-5*u,7+11*u,1.1+15*u);l=F(2,0,.5);fov=52-6*u;shake=Math.max(0,.35-(t-2.4))*.5}
 else{const a=.95+(t-5.6)*.11,r=17;p=F(Math.cos(a)*r*.75+3,Math.sin(a)*r,6.2);l=F(3,0,.6);fov=46}
 const k=t-cine.lastT>.2||t<.05?1:1;cine.lastT=t;
 cam.position.set(p[0]+(Math.random()-.5)*shake,p[1]+(Math.random()-.5)*shake,p[2]+(Math.random()-.5)*shake);cam.lookAt(l[0],l[1],l[2]);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
 sunFollow(c)}
let titleStage=0,titleT0=0;
function startTitleSeq(){if(titleStage)return;titleStage=1;titleT0=performance.now();const t=$('title');t.classList.remove('gate');t.classList.add('play');
 cineStart();if(music&&S.music)music.play('title',.7,true)}
function titleInput(){if(titleStage==0){initSnd();const go=()=>startTitleSeq();if(snd&&snd.A.state!='running'&&snd.A.resume)snd.A.resume().then(go,go);else go();return}
 if(performance.now()-titleT0>600)leaveTitle()}
setTimeout(()=>{try{initSnd();if(snd&&snd.A.state=='running')startTitleSeq()}catch(e){}},150);
function leaveTitle(){if(phase!='title')return;setTimeout(menuEnter,80);phase='menu';cine=null;cam.fov=60;cam.updateProjectionMatrix();camInit=false;initSnd();if(music&&S.music)music.play('menu',.5);$('title').classList.add('out');setTimeout(()=>$('title').style.display='none',700);$('menu').style.display='flex';drawMenu()}
{const c=$('tSp');A.drawSponsor(c.getContext('2d'),A.SPONSORS[0],0,0,c.width,c.height);
 $('tSpons').innerHTML=A.SPONSORS.map(()=>'<canvas width="160" height="40"></canvas>').join('');[...$('tSpons').children].forEach((cv,k)=>A.drawSponsor(cv.getContext('2d'),A.SPONSORS[k],0,0,160,40));
 $('mSpons').innerHTML=A.SPONSORS.map(()=>'<canvas width="160" height="40"></canvas>').join('');[...$('mSpons').children].forEach((cv,k)=>A.drawSponsor(cv.getContext('2d'),A.SPONSORS[k],0,0,160,40))}

/* ---------- spectator (audience) mode ---------- */
scene.add(cam);
const flagObj=new THREE.Group();{const pole=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.6,6),new THREE.MeshBasicMaterial({color:0xdddddd}));pole.position.y=.3;flagObj.add(pole);
 const fg=new THREE.PlaneGeometry(.42,.27,8,2);fg.translate(.21,-.135,0);const fm=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});const fl=new THREE.Mesh(fg,fm);fl.position.y=.6;flagObj.add(fl);
 flagObj.userData={fl,fm,base:Float32Array.from(fg.attributes.position.array),geo:fg,team:-1};flagObj.position.set(.46,-.42,-1.05);flagObj.scale.setScalar(.72);flagObj.visible=false;cam.add(flagObj)}
const glassObj=new THREE.Group();{const gm=new THREE.MeshStandardMaterial({color:0xdfefff,transparent:true,opacity:.35,metalness:.3,roughness:.05});
 const cup=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.05,0],[.006,.012],[.006,.13],[.035,.16],[.045,.3],[.04,.31]].map(p=>new THREE.Vector2(p[0],p[1])),18),gm);glassObj.add(cup);
 const liq=new THREE.Mesh(new THREE.CylinderGeometry(.04,.032,.1,16),new THREE.MeshBasicMaterial({color:0xf3d27a,transparent:true,opacity:.85}));liq.position.y=.235;glassObj.add(liq);
 glassObj.position.set(.32,-.36,-.7);glassObj.visible=false;cam.add(glassObj)}
function setFlagTeam(){const u=flagObj.userData;if(u.team===S.team)return;u.team=S.team;const t=TEAMS[S.team];
 u.fm.map=A.ctex(128,82,(g,w,h)=>{g.fillStyle=hex(t.c);g.fillRect(0,0,w,h);g.fillStyle=hex(t.a);g.fillRect(0,h*.4,w,h*.2);g.font='italic 800 30px "Barlow Condensed",sans-serif';g.fillText(String(t.num),8,h*.36)});u.fm.needsUpdate=true}
const seats=()=>T.stands.filter(s=>s.seat).map(s=>s.seat);
function curSeat(){const L=seats();return L.length?L[((SPEC.seat%L.length)+L.length)%L.length]:{x:0,y:2,z:20,lx:0,lz:0,name:'Trackside',s:0}}
function skySeat(){const L=seats(),j=L.findIndex(s=>s.sky);if(j<0){flash('NO SKY SEAT HERE');return}SPEC.seat=j;changeSeat(0)}
function vipSeat(){const L=seats(),cur=((SPEC.seat%L.length)+L.length)%L.length;for(let k=1;k<=L.length;k++){const j=(cur+k)%L.length;if(L[j].vip){SPEC.seat=j;changeSeat(0);return}}}
function changeSeat(d){SPEC.seat+=d;SPEC.manualT=0;placeBigScreen();const st=curSeat();$('specSeat').textContent=st.name;$('spec').classList.toggle('vip',!!st.vip);flash(st.sky?'THE SKY SEAT':st.vip?'WELCOME TO VIP':st.name.toUpperCase());if(st.sky)say('pa','You are in the Sky Seat, 120 metres above the circuit. The whole race is all around you!',1);else if(st.vip)say('pa','Welcome to VIP hospitality. Enjoy the view!',1)}
function specKey(e,down){const c=e.code;
 if(c=='Space'){cheer();e.preventDefault();return true}
 if(c=='KeyQ'){changeSeat(-1);return true}if(c=='KeyE'){changeSeat(1);return true}
 if(c=='KeyZ'){SPEC.zoom=true;return true}
 if(c=='KeyH'){vipSeat();return true}
 if(c=='KeyK'){skySeat();return true}
 if(c=='KeyV'||c=='KeyC'){SPEC.view=SPEC.view=='seat'?'tv':'seat';tvCur=-1;camInit=false;updSpecUI();return true}
 if(c=='KeyF'){S.team=(S.team+1)%TEAMS.length;save();updSpecUI();return true}
 return false}
function cheer(){SPEC.cheerT=2.6;crowdCheer()}
function crowdCheer(){if(!snd||!sndOn)return;const AC=snd.A,t=AC.currentTime;try{const s=AC.createBufferSource();s.buffer=snd.nb;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=.5;const g=AC.createGain();
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.25);g.gain.exponentialRampToValueAtTime(.001,t+2.4);s.connect(bp).connect(g).connect(snd.out);s.start(t,Math.random());s.stop(t+2.5);
 const o=AC.createOscillator(),og=AC.createGain();o.frequency.setValueAtTime(1900,t+.2);o.frequency.linearRampToValueAtTime(2600,t+.45);o.frequency.linearRampToValueAtTime(2100,t+.7);og.gain.setValueAtTime(0,t+.2);og.gain.linearRampToValueAtTime(.05,t+.25);og.gain.exponentialRampToValueAtTime(.001,t+.75);o.connect(og).connect(snd.out);o.start(t+.2);o.stop(t+.8)}catch(e){}}
function updSpecUI(){$('specView').textContent=SPEC.view=='seat'?'TV view (V)':'Back to my seat (V)';const t=TEAMS[S.team];$('specFav').innerHTML=`Supporting <b style="color:${hex(t.c==0x15161f?t.a:t.c)}">${esc(t.n)}</b>`;$('specSeat').textContent=curSeat().name}
$('gl').addEventListener('pointerdown',e=>{if(P&&P.dummy&&phase!='menu'&&phase!='title'){SPEC.drag={x:e.clientX,y:e.clientY}}});
addEventListener('pointermove',e=>{if(!SPEC.drag)return;const dx=e.clientX-SPEC.drag.x,dy=e.clientY-SPEC.drag.y;SPEC.drag={x:e.clientX,y:e.clientY};SPEC.yaw+=dx*.005*(SPEC.zoom?.3:1);SPEC.pitch=clamp(SPEC.pitch-dy*.004,-.7,.45);SPEC.manualT=4});
addEventListener('pointerup',()=>SPEC.drag=null);
$('specPrev').onclick=()=>changeSeat(-1);$('specNext').onclick=()=>changeSeat(1);$('specCheer').onclick=cheer;$('specView').onclick=()=>specKey({code:'KeyV'},true);
$('specVip').onclick=vipSeat;$('specSky').onclick=skySeat;$('specFavB').onclick=()=>specKey({code:'KeyF'},true);
$('specZoom').addEventListener('pointerdown',()=>SPEC.zoom=true);['pointerup','pointerleave','pointercancel'].forEach(v=>$('specZoom').addEventListener(v,()=>SPEC.zoom=false));
function specCam(dt,t){const st=curSeat();flagObj.visible=SPEC.view=='seat';glassObj.visible=false;setFlagTeam();
 if(SPEC.view=='tv'){const fav=CARS.find(c=>c.ti==S.team),lead=standings()[0],tg=(t%20<10?fav:lead)||AI[0];camFollow(tg,3,dt);sunFollow(tg);return st}
 if(inp.l||inp.r||inp.t||inp.b){SPEC.yaw+=(inp.r-inp.l)*dt*1.3*(SPEC.zoom?.3:1);SPEC.pitch=clamp(SPEC.pitch+(inp.t-inp.b)*dt*.8,-.7,.45);SPEC.manualT=4}
 SPEC.manualT-=dt;
 const base=Math.atan2(st.lz-st.z,st.lx-st.x);
 if(SPEC.manualT<=0){let best=null,bd=1e9;for(const c of CARS){const d=Math.hypot(c.x-st.x,c.z-st.z)-(c.ti==S.team?70:0);if(d<bd){bd=d;best=c}}
  if(st.sky){const fav=CARS.find(c=>c.ti==S.team);best=fav&&!fav.pit?fav:standings()[0];bd=0}
  let ty=base,tp=st.vip?-.25:-.08;if(best&&bd<(st.vip?420:260)){const d=Math.hypot(best.x-st.x,best.z-st.z);ty=Math.atan2(best.z-st.z,best.x-st.x);tp=Math.atan2(.8-st.y,d)}
  if(!st.free&&Math.abs(wr(ty-base))>1.9)ty=base;SPEC.yaw+=wr(ty-SPEC.yaw)*Math.min(1,dt*(st.sky?1.2:2.5));SPEC.pitch+=(tp-SPEC.pitch)*Math.min(1,dt*2)}
 SPEC.cheerT-=dt;const ch=Math.max(0,SPEC.cheerT);
 cam.position.set(st.x,st.y+(ch>0?Math.abs(Math.sin(t*9))*.22:0),st.z);
 const cp=Math.cos(SPEC.pitch);look.set(st.x+Math.cos(SPEC.yaw)*cp*10,st.y+Math.sin(SPEC.pitch)*10,st.z+Math.sin(SPEC.yaw)*cp*10);cam.lookAt(look);
 const fz=SPEC.zoom?(st.sky?9:16):(st.sky?70:62);cam.fov+=(fz-cam.fov)*Math.min(1,dt*8);cam.updateProjectionMatrix();
 const vip=!!st.vip;glassObj.visible=vip&&!SPEC.zoom;glassObj.position.y=-.36+(ch>0?.12+Math.sin(t*6)*.03:0);glassObj.rotation.z=ch>0?.25:.05;
 const u=flagObj.userData,g=u.geo.attributes.position,b=u.base,amp=ch>0?.09:.03,sp=ch>0?14:5;for(let k=0;k<g.count;k++){const x=b[k*3];g.setZ(k,Math.sin(x*14-t*sp)*amp*x/.42)}g.needsUpdate=true;
 flagObj.rotation.z=ch>0?Math.sin(t*10)*.7:-.15+Math.sin(t*1.5)*.05;flagObj.visible=!SPEC.zoom&&!vip;
 sunFollow({x:st.x,z:st.z});return st}
// giant screen facing the seat, showing a live TV feed
function placeBigScreen(){if(!T)return;const st=curSeat();if(st.sky||T.sprint){if(bigScr)bigScr.g.visible=false;return}const i=T.idxOf(st.s||0),side=Math.sign((st.x-T.PX[i])*T.NX[i]+(st.z-T.PZ[i])*T.NZ[i])||1,lat=-side*(HW+(st.vip?42:24)),x=T.PX[i]+T.NX[i]*lat,z=T.PZ[i]+T.NZ[i]*lat;
 if(!bigScr){const rt=new THREE.WebGLRenderTarget(512,288,{encoding:THREE.sRGBEncoding});const g=new THREE.Group();
  const fr=new THREE.Mesh(new THREE.BoxGeometry(17,10,.6),new THREE.MeshStandardMaterial({color:0x15161b}));fr.position.y=14;g.add(fr);
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(16,9),new THREE.MeshBasicMaterial({map:rt.texture,toneMapped:false}));sc.position.set(0,14,.31);g.add(sc);
  const lb=new THREE.Mesh(new THREE.PlaneGeometry(16,1.4),new THREE.MeshBasicMaterial({map:A.sponsorTex(6,512,48)}));lb.position.set(0,8.6,.32);g.add(lb);
  for(const lx of [-6,6]){const l=new THREE.Mesh(new THREE.BoxGeometry(.6,9.5,.6),fr.material);l.position.set(lx,4.75,0);g.add(l)}
  scene.add(g);bigScr={g,rt,cam:new THREE.PerspectiveCamera(30,16/9,.5,4000),tv:-1}}
 bigScr.g.position.set(x,0,z);bigScr.g.lookAt(st.x,0,st.z);bigScr.g.visible=true;bigScr.tv=-1}
function renderBigScreen(){if(!bigScr||!bigScr.g.visible)return;if((scrFrame++)%(A.GQ==0?4:2))return;const lead=standings()[0]||AI[0];if(!lead)return;
 let best=0,bd=1e9;T.cams.forEach((c,k)=>{const d=Math.hypot(c.x-lead.x,c.z-lead.z);if(d<bd){bd=d;best=k}});const c=T.cams[best],bc=bigScr.cam;
 bc.position.set(c.x,c.y,c.z);bc.lookAt(lead.x,.7,lead.z);bc.fov=clamp(2*Math.atan(7/Math.max(bd,1))*57.3,8,45);bc.updateProjectionMatrix();
 const au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;flagObj.visible=false;R.setRenderTarget(bigScr.rt);R.render(scene,bc);R.setRenderTarget(null);R.shadowMap.autoUpdate=au}
function specFrame(dt,t){
 if(phase=='race'&&AI.some(a=>a.fin)){if(!specEnd)specEnd=raceT+12;if(raceT>specEnd||AI.every(a=>a.fin)){phase='done';flash('CHEQUERED FLAG');say('pa','What a race! Stay in your seats for the podium ceremony.',2);setTimeout(()=>{computeRES();if(phase!='menu')startPodium()},2600)}}
 favT-=dt;const fav=CARS.find(c=>c.ti==S.team);
 if(fav&&favT<=0&&phase=='race'){const st=curSeat();if(Math.hypot(fav.x-st.x,fav.z-st.z)<45&&SPEC.view=='seat'){favT=8;cheer()}}
 if(fav&&fav.chgT!=null&&fav.chgD>0&&raceT-fav.chgT<.1&&paT<=0){paT=10;say('pa',`Listen to the crowd! ${fav.name} gains a place for ${fav.team.n}!`,1);crowdCheer()}
 paT-=dt;
 const lead=standings()[0];if(T.sprint)$('pLap').textContent=Math.max(0,Math.round(T.fin-prog(lead)))+' M TO GO';else $('pLap').textContent='LAP '+clamp(Math.floor(prog(lead)/T.L)+1,1,S.laps)+'/'+S.laps;
 hudT-=dt;if(hudT<=0){hudT=.25;drawTower();drawMM(CARS)}
 if(flashT>0){flashT-=dt;if(flashT<=0)$('msg').style.opacity=0}}

/* ---------- driving school tutorial ---------- */
const kmh=()=>Math.abs(P.v)*3.6;
function nextCornerTarget(){const sm=P.idx*T.ds;let c=T.corners.find(k=>k.s>sm+25)||T.corners[0];let d=mod(c.s+45-sm,T.L);return{n:c.n,at:pprog()+d}}
const TUT=[
 {t:'Welcome to the Driving School',info:1,txt:"I'm your race engineer. Over the next 17 lessons I'll teach you everything: driving, racecraft, tyres and pit stops. Top left is your position and lap timing, bottom right your speed, gear, battery and tyres, top right the track map. Press Next or Enter when you're ready."},
 {t:'Cameras',txt:'Press C to switch camera. Try at least two different views: close chase, far chase, cockpit and TV. Pick the one you like best.',init:st=>st.c0=camMode,check:st=>{if(camMode!==st.last){st.n=(st.n||0)+(st.last!=null?1:0);st.last=camMode}return st.n>=2},prog:st=>(st.n||0)/2,goal:'Change camera twice'},
 {t:'Throttle',txt:'Hold the up arrow or W to accelerate. The car has huge power, so squeeze it on. Reach 100 km/h.',check:()=>kmh()>=100,prog:()=>kmh()/100,goal:'Reach 100 km/h'},
 {t:'Brakes',txt:'Now press down, S or Space to brake. The brakes are incredibly strong at high speed because the wings push the car into the road. Slow down below 30 km/h.',init:st=>st.hi=kmh()>60,check:st=>{if(kmh()>60)st.hi=1;return st.hi&&kmh()<30},prog:st=>st.hi?clamp((100-kmh())/70,0,1):clamp(kmh()/60,0,1)*.5,goal:'Brake from speed to below 30 km/h'},
 {t:'Steering',txt:'Use left and right arrows, or A and D, to steer. Steering gets gentler at high speed so the car stays stable. Steer both ways while moving.',check:st=>{if(P.v>8&&inp.l)st.l=1;if(P.v>8&&inp.r)st.r=1;return st.l&&st.r},prog:st=>((st.l?1:0)+(st.r?1:0))/2,goal:'Steer left and right while moving'},
 {t:'Gears and shift lights',txt:'The gearbox is automatic with 8 gears. The lights above your speed fill green, red, then blue as the engine revs. Get up into 5th gear.',check:()=>P.gear>=5,prog:()=>clamp(P.gear/5,0,1),goal:'Reach 5th gear'},
 {t:'Your first corner',txt:'Every corner has three parts: brake in a straight line, turn in, then accelerate out. Brake earlier than you think! Take the next corner without going onto the grass.',init:st=>{st.tg=nextCornerTarget();st.off=0},check:st=>{if(Math.abs(P.lat)>HW+2.3){st.tg=nextCornerTarget();st.off++;tutHint('Off the track, try again at Turn '+st.tg.n)}return pprog()>=st.tg.at},prog:st=>clamp(1-(st.tg.at-pprog())/500,0,1),goal:st=>'Clean through Turn '+st.tg.n},
 {t:'The racing line',txt:'The fastest way round is outside, inside, outside: start wide, clip the inside kerb at the apex, then let the car run wide on exit. Take two corners in a row cleanly.',init:st=>{st.tg=nextCornerTarget();st.k=0},check:st=>{if(Math.abs(P.lat)>HW+2.3){st.k=0;st.tg=nextCornerTarget();tutHint('Wide! The count starts again')}if(pprog()>=st.tg.at){st.k++;st.tg=nextCornerTarget()}return st.k>=2},prog:st=>st.k/2,goal:st=>`Clean corners in a row: ${st.k}/2`},
 {t:'Kerbs and track limits',txt:"You may use the red and white kerbs, but if all four wheels go past them the lap is deleted, and after three warnings race control shows you a flag. Drive 800 metres without breaking track limits.",init:st=>{st.p0=pprog()},check:st=>{if(Math.abs(P.lat)>HW+2.3){st.p0=pprog();tutHint('Track limits! Distance reset')}return pprog()-st.p0>=800},prog:st=>clamp((pprog()-st.p0)/800,0,1),goal:st=>`${Math.max(0,Math.round(pprog()-st.p0))} / 800 m inside the limits`},
 {t:'ERS boost',txt:'Your battery gives an extra 130 kilowatts. Hold Q or Shift with the throttle on a straight to deploy it. It recharges when you brake. Use a quarter of your battery.',init:st=>{P.ers=1;st.e0=1},check:st=>P.ers<=st.e0-.25,prog:st=>clamp((st.e0-P.ers)/.25,0,1),goal:'Deploy 25% of the battery'},
 {t:'DRS',txt:'DRS opens a flap in the rear wing to cut drag on the main straight, just after the finish line. In a race you need to be within one second of the car ahead. Here you can use it freely: when the DRS light is green, press E.',check:()=>P.drs,prog:()=>{const s=T.sg(P.idx);return s>T.drsA&&s<T.drsB?.6:clamp(1-mod(T.drsA-P.idx*T.ds,T.L)/T.L,0,.5)},goal:()=>{const s=T.sg(P.idx);return s>T.drsA&&s<T.drsB?'You are in the zone, press E!':'Head for the main straight ('+Math.round(mod(T.drsA-P.idx*T.ds,T.L))+' m)'}},
 {t:'Lap timing and sectors',txt:'Each lap has three sectors. Purple means your best, yellow is slower. Delta shows how far ahead (green) or behind (red) you are against your best lap. Complete a full timed lap.',init:st=>st.l=P.last,check:st=>isFinite(P.last)&&P.last!==st.l,prog:()=>P.lap>=1?clamp(P.idx/T.N,0,1):0,goal:'Complete a timed lap'},
 {t:'Tyres',txt:'There are four tyres. Soft (red) is fastest but wears quickly. Medium (yellow) is the all-rounder. Hard (white) is slower but lasts. Wet (blue) is only for rain. Choose Softs for your next stop by pressing 1.',init:()=>{P.next='M';updTyreUI()},check:()=>P.next=='S',prog:()=>P.next=='S'?1:0,goal:'Select Soft tyres for the next stop (key 1)'},
 {t:'Pit stop',txt:'Press B to tell the team you are coming in. Stay on track and the car will turn into the pit lane before the finish line. The limiter holds you at 100 km/h and the crew changes all four tyres.',init:st=>st.s=0,check:st=>{if(P.pit)st.s=2;else if(st.s==2)return true;return false},prog:st=>st.s==2?.7:P.boxReq?.35:0,goal:st=>st.s==2?'In the pits, sit tight':P.boxReq?'Boxing this lap, head for the pit entry':'Press B to box'},
 {t:'Tyre wear and strategy',info:1,txt:'Look at the tyre percentage next to the compound letter. As it drops you lose grip, and below about 20% it falls off a cliff. In a Grand Prix the engineer warns you. Pit too early and you lose time in the pit lane; too late and your lap times collapse.'},
 {t:'Racecraft',info:1,txt:'In a race you have seven rivals. Follow closely on the straights to get DRS, brake later than them into the corner, and pass on the inside. Contact slows you both. Listen to me on the radio. Press Esc to pause or to watch an instant replay, and after every race you get a podium ceremony and a highlights reel.'},
 {t:'Final exam',txt:'Time to graduate! Drive a clean lap, no track limits, faster than the target time. Use everything: braking points, racing line, ERS and DRS.',init:st=>{st.l=P.last;st.best=Infinity},check:st=>{if(isFinite(P.last)&&P.last!==st.l){st.l=P.last;if(P.lastValid){st.best=Math.min(st.best,P.last);if(P.last<=tutTarget)return true;tutHint(`${fmt(P.last)}: ${(P.last-tutTarget).toFixed(2)} s too slow, go again`)}else tutHint('That lap was deleted for track limits')}return false},
  prog:()=>P.lap>=1?clamp(P.idx/T.N,0,1):0,goal:st=>`Target ${fmt(tutTarget)}${isFinite(st.best)?' · your best '+fmt(st.best):''}`}];
let tutK=0,tutOK=0,tutS={},tutTarget=0;
function tutHint(t){const h=$('tutHint');h.textContent=t;h.classList.remove('show');void h.offsetWidth;h.classList.add('show')}
function tutStart(){tutK=0;tutOK=0;let ideal=0;for(let i=0;i<T.N;i++)ideal+=T.ds/Math.max(5,T.VP[i]);tutTarget=Math.ceil(ideal*1.22*2)/2;$('tut').style.display='block';tutShow()}
function tutShow(){const st=TUT[tutK];tutS={};if(st.init)st.init(tutS);
 $('tutStep').textContent=`DRIVING SCHOOL · LESSON ${tutK+1} OF ${TUT.length}`;$('tutT').textContent=st.t;$('tutTxt').textContent=st.txt;
 $('tutNext').style.display=st.info?'':'none';$('tutGoal').parentElement.style.display=st.info?'none':'';$('tut').classList.remove('done');$('tutBar').style.width='0%';
 $('tutDots').innerHTML=TUT.map((_,k)=>`<i class="${k<tutK?'d':k==tutK?'c':''}"></i>`).join('');
 say('eng',st.t+'. '+st.txt,3)}
function tutNext(){if(S.mode!='tut'||phase=='menu')return;if(tutK>=TUT.length-1){tutGraduate();return}tutK++;tutShow()}
function chime(){if(!snd||!sndOn)return;const AC=snd.A,t=AC.currentTime;[784,1047,1319].forEach((f,k)=>{const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+k*.09);g.gain.linearRampToValueAtTime(.12,t+k*.09+.01);g.gain.exponentialRampToValueAtTime(.001,t+k*.09+.5);o.connect(g).connect(snd.out);o.start(t+k*.09);o.stop(t+k*.09+.55)})}
function tutFrame(dt){if(S.mode!='tut'||phase!='race'||paused)return;const st=TUT[tutK];if(!st)return;
 if(tutOK>0){tutOK-=dt;if(tutOK<=0)tutNext();return}
 if(st.info)return;
 const g=typeof st.goal=='function'?st.goal(tutS):st.goal;$('tutGoal').textContent=g;$('tutBar').style.width=clamp((st.prog?st.prog(tutS):0)*100,0,100)+'%';
 if(st.check(tutS)){tutOK=1.8;$('tut').classList.add('done');$('tutBar').style.width='100%';$('tutGoal').textContent='✓ '+['Nice!','Perfect.','Well done!','Got it!','Great job!'][tutK%5];chime();say('eng',['Nice!','Perfect.','Well done.','Got it.','Great job.'][tutK%5],3)}}
function tutGraduate(){S.grad=1;save();$('tut').style.display='none';paused=true;speechStop();chime();
 $('gradLap').textContent=isFinite(tutS.best)?'Exam lap '+fmt(Math.min(tutS.best,P.last)):'';$('gradDate').textContent=new Date().toLocaleDateString();$('grad').style.display='flex';
 if(music&&S.music)music.play('podium',.6);for(let k=0;k<6;k++)setTimeout(()=>{const p=posFromS(P.idx*T.ds+80,30);firework(p.x,40,p.z)},k*400)}
$('tutNext').onclick=tutNext;$('tutSkip').onclick=()=>{if(S.mode=='tut')tutNext()};
$('gradRace').onclick=()=>{$('grad').style.display='none';paused=false;S.mode='gp';save();startRace()};$('gradMenu').onclick=()=>{$('grad').style.display='none';paused=false;$('tut').style.display='none';toMenu()};
$('tutBtn').onclick=()=>{S.mode='tut';save();drawMenu();startRace()};

/* ---------- garage: build your own car ---------- */
let gScene=null,gCam=null,gCar=null,gRot=0,gDrag=null,gRev=-9,gZoom=8,gT=null;
function garageScene(){if(gScene)return;gScene=new THREE.Scene();gScene.background=new THREE.Color(0x0c0d11);gScene.fog=new THREE.Fog(0x0c0d11,18,40);
 gCam=new THREE.PerspectiveCamera(38,1,.1,100);
 gScene.add(new THREE.HemisphereLight(0xdfe8ff,0x202024,.55));
 const k=new THREE.DirectionalLight(0xffffff,1.3);k.position.set(5,9,6);k.castShadow=true;k.shadow.mapSize.set(1024,1024);Object.assign(k.shadow.camera,{left:-6,right:6,top:6,bottom:-6});gScene.add(k);
 const r=new THREE.DirectionalLight(0xffd6a0,.6);r.position.set(-6,4,-5);gScene.add(r);
 const fl=new THREE.Mesh(new THREE.CircleGeometry(6,64),new THREE.MeshStandardMaterial({color:0x17181d,metalness:.6,roughness:.25}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;gScene.add(fl);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(6,.05,8,96),new THREE.MeshBasicMaterial({color:0xe10600}));ring.rotation.x=Math.PI/2;ring.position.y=.02;gScene.add(ring);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:0x0e0f13,roughness:.9}));ground.rotation.x=-Math.PI/2;ground.position.y=-.01;ground.receiveShadow=true;gScene.add(ground);
 for(let k2=0;k2<10;k2++){const a=k2/10*Math.PI*2,b=new THREE.Mesh(new THREE.BoxGeometry(.25,7,.25),new THREE.MeshBasicMaterial({color:0x2a2c34}));b.position.set(Math.cos(a)*13,3.5,Math.sin(a)*13);gScene.add(b);
  const l=new THREE.Mesh(new THREE.BoxGeometry(.6,.12,1.6),new THREE.MeshBasicMaterial({color:0xfff4e0}));l.position.set(Math.cos(a)*9,7,Math.sin(a)*9);l.rotation.y=-a;gScene.add(l)}
 const bt=A.ctex(1024,128,(g,w,h)=>{g.fillStyle='#0c0d11';g.fillRect(0,0,w,h);g.fillStyle='#e10600';g.font='italic 800 90px "Barlow Condensed",sans-serif';g.fillText('APEX GP · GARAGE',30,100)});
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(14,1.75),new THREE.MeshBasicMaterial({map:bt}));sign.position.set(0,5.2,-11);gScene.add(sign)}
function garageCar(){if(gCar){gScene.remove(gCar)}if(customCar&&customCar!==gCar){}gCar=getCustomCar();gCar.visible=true;gCar.position.set(0,0,0);gCar.rotation.set(0,gRot,0);gCar.userData.setCompound&&gCar.userData.setCompound('#ffd100');gScene.add(gCar)}
function rebuildCar(){clearTimeout(gT);gT=setTimeout(()=>{const old=customCar;customCar=null;garageCar();if(old&&old!==customCar)disposeCar(old);if(ghostCar){disposeCar(ghostCar);ghostCar=null}gStats();save()},90)}
const GOPT={tyrew:[[0,'Narrow'],[1,'Standard'],[2,'Wide']],wsize:[[0,'Small'],[1,'Standard'],[2,'Big']],blen:[[0,'Short'],[1,'Standard'],[2,'Long']],ride:[[0,'Low'],[1,'Medium'],[2,'High']],
 hyper:[[0,'Normal'],[1,'⚡ HYPER']],snd:[['v6','V6 hybrid'],['v8','V8 roar'],['v10','V10 scream'],['v12','V12 howl'],['electric','Electric whine']],flames:[[1,'On'],[0,'Off']],wheels:[[4,'4 wheels'],[6,'6 wheels']],pattern:[['swoosh','Swoosh'],['stripes','Stripes'],['split','Split'],['chevron','Chevrons'],['fade','Fade'],['twotone','Two-tone'],['bolt','Lightning']],
 finish:[['gloss','Gloss'],['matte','Matte'],['metallic','Metallic'],['chrome','Chrome']],halo:[['carbon','Carbon'],['accent','Accent'],['body','Body colour']],
 aero:[[0,'Low drag'],[1,'Balanced'],[2,'High downforce']],engine:[[0,'Power'],[1,'Balanced'],[2,'Efficient']],gear:[[0,'Short'],[1,'Standard'],[2,'Long']],brakes:[[0,'Standard'],[1,'Carbon Pro']],pod:[[0,'Slim'],[1,'Standard'],[2,'Wide']],fin:[[1,'On'],[0,'Off']]};
const GHELP={hyper:'HYPER turns this car into a rocket: about 4300 hp and over 600 km/h top speed, with extra grip and brakes. Brake very early!',engines:'Each extra engine adds about 300 hp, but also weight, drag and battery use. You can see them bolted on.',turbos:'Turbochargers add 5% power each.',batt:'Extra ERS batteries make your boost last longer, but add weight.',rwings:'More rear wings = much more downforce for corners, but more drag.',fwel:'More front-wing elements add a little front grip.',wheels:'Six wheels: four small steering wheels at the front for extra grip and braking.',tyrew:'Wide tyres grip more but add drag.',blen:'Short cars turn quicker; long cars are more stable.',ride:'Run low for more downforce, high for less.',aero:'Low drag = faster on straights, less grip in corners. High downforce = the opposite.',engine:'Power mode is quicker but drains the battery faster. Efficient makes the battery last.',gear:'Short gears launch hard out of slow corners; long gears add top speed.',brakes:'Carbon Pro stops harder from high speed.',pod:'Slim pods cut drag; wide pods add a little grip.'};
const SW=['#ff3b30','#ff8a00','#ffd400','#2ecc71','#0b7d4f','#12a39a','#1d56d6','#8a3ffc','#ff5d73','#ffffff','#9aa0a6','#111111'];
function gUI(){const c=S.car,step=(k,lab,lo,hi)=>`<div class="gf"><label>${lab}</label><div class="gstep"><button data-gs="${k}" data-gd="-1" ${+c[k]<=lo?'disabled':''} aria-label="Fewer ${lab}">−</button><b>${c[k]}</b><button data-gs="${k}" data-gd="1" ${+c[k]>=hi?'disabled':''} aria-label="More ${lab}">+</button><span class="gdots">${'■'.repeat(+c[k])}${'□'.repeat(hi-(+c[k]))}</span></div>${GHELP[k]?`<small>${GHELP[k]}</small>`:''}</div>`,seg=(k,lab)=>`<div class="gf"><label>${lab}</label><div class="gseg">${GOPT[k].map(([v,n])=>`<button class="${String(c[k])==String(v)?'sel':''}" data-gk="${k}" data-gv="${v}">${n}</button>`).join('')}</div>${GHELP[k]?`<small>${GHELP[k]}</small>`:''}</div>`;
 const col=(k,lab)=>`<div class="gf"><label>${lab}</label><div class="gcol"><input type="color" id="gc_${k}" value="${esc(c[k])}" data-gc="${k}">${SW.map(h=>`<button style="background:${h}" data-gc2="${k}" data-gv="${h}" aria-label="${h}" class="${c[k]==h?'sel':''}"></button>`).join('')}</div></div>`;
 const spo=(k,lab)=>`<div class="gf"><label>${lab}</label><select id="gs_${k}" data-gsel="${k}">${A.SPONSORS.map((sp,i)=>`<option value="${i}" ${+c[k]==i?'selected':''}>${sp.n} · ${sp.sub.toLowerCase()}</option>`).join('')}</select></div>`;
 $('gPanel').innerHTML=`<h3>My cars (${S.cars.length})</h3><div class="gcars">${S.cars.map(x=>`<button class="gcar${x.id==c.id?' sel':''}" data-gcar="${esc(x.id)}"><i style="background:linear-gradient(135deg,${esc(x.c)} 60%,${esc(x.a)} 60%)"></i><span>${esc(x.name||'My car')}</span></button>`).join('')}</div>
  <div class="gcact"><button data-gnew="1">+ New car</button><button data-ghyper="1" class="ghyp">⚡ Super fast car</button><button data-gcopy="1">⧉ Copy</button><button data-gdel="1" class="gdel">🗑 Delete</button></div>
  <h3>Identity</h3><div class="gf"><label for="g_name">Team name</label><input id="g_name" maxlength="24" value="${esc(c.name)}" data-gt="name"></div>
  <div class="g2"><div class="gf"><label for="g_d">Driver name</label><input id="g_d" maxlength="18" value="${esc(c.d)}" data-gt="d"></div><div class="gf"><label for="g_num">Number</label><input id="g_num" type="number" min="1" max="99" value="${esc(c.num)}" data-gt="num"></div></div>
  <h3>Paint</h3>${col('c','Main colour')}${col('a','Accent colour')}${seg('pattern','Livery pattern')}${seg('finish','Paint finish')}${col('h','Helmet')}${col('rim','Wheels')}${seg('halo','Halo')}
  <h3>Body</h3>${seg('pod','Sidepods')}${seg('fin','Shark fin')}
  <h3>Performance</h3>${seg('aero','Aero package')}${seg('hyper','⚡ Super fast mode')}${seg('engine','Engine mode')}${seg('gear','Gearing')}${seg('brakes','Brakes')}
  <h3>Advanced engineering</h3>${step('engines','Engines',1,4)}${step('turbos','Turbochargers',0,3)}${step('batt','ERS batteries',1,3)}${step('rwings','Rear wings',1,3)}${step('fwel','Front wing elements',2,5)}
  ${seg('wheels','Wheels')}${seg('tyrew','Tyre width')}${seg('wsize','Wheel size')}${seg('blen','Body length')}${seg('ride','Ride height')}
  <h3>Sound and effects</h3>${seg('snd','Engine sound')}${seg('flames','Exhaust flames')}
  <div class="gf"><label>Neon underglow</label><div class="gcol"><button class="${c.glow=='off'?'sel':''}" data-gc2="glow" data-gv="off" aria-label="Off" style="background:#1c1d24;color:#fff;font-size:10px">off</button>${['#ff2e88','#00e5ff','#3ee07a','#ffd400','#8a3ffc','#ff3b30','#ffffff'].map(h=>`<button style="background:${h}" data-gc2="glow" data-gv="${h}" aria-label="${h}" class="${c.glow==h?'sel':''}"></button>`).join('')}</div></div>
  <h3>Sponsors</h3>${spo('sp','Title sponsor')}${spo('sp2','Second sponsor')}
  <button class="gres" data-greset="1">Reset car to default</button>`}
function gStats(){const st=carStats();$('gStats').innerHTML=`<b>${esc(S.car.name||'My Team')} #${esc(S.car.num)}</b><small>Driver: ${esc(S.car.d||'You')}</small><div class="gn">${st.nums.map(([n,v])=>`<div><em>${v}</em><span>${n}</span></div>`).join('')}</div>`+st.bars.map(([n,v])=>`<div class="gs"><span>${n}</span><i><u style="width:${v}%"></u></i><em>${v}</em></div>`).join('')}
$('gPanel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.gk){S.car[d.gk]=isNaN(+d.gv)?d.gv:+d.gv;gUI();rebuildCar()}
 if(d.ghyper){const c=Object.assign({},CAR_DEF,{id:newCarId(),name:'Hyperion X',d:'You',num:1,c:'#0b0c10',a:'#00e5ff',h:'#00e5ff',rim:'#c0c4cc',pattern:'bolt',finish:'metallic',aero:0,engine:0,gear:2,brakes:1,engines:2,turbos:2,rwings:1,fwel:3,tyrew:2,snd:'v12',flames:1,glow:'#00e5ff',hyper:1});S.cars.push(c);selectCar(c.id)}
 if(d.gc2){S.car[d.gc2]=d.gv;gUI();rebuildCar()}
 if(d.gs){const lim={engines:[1,4],turbos:[0,3],batt:[1,3],rwings:[1,3],fwel:[2,5]}[d.gs];S.car[d.gs]=clamp((+S.car[d.gs]||0)+(+d.gd),lim[0],lim[1]);gUI();rebuildCar()}
 if(d.greset){const keep={id:S.car.id,name:S.car.name,d:S.car.d,num:S.car.num};Object.assign(S.car,CAR_DEF,keep);gUI();rebuildCar()}
 if(d.gcar&&d.gcar!==S.car.id)selectCar(d.gcar);if(d.gnew)newCar();if(d.gcopy)copyCar();if(d.gdel)askDelete()});
$('gPanel').addEventListener('input',e=>{const t=e.target,d=t.dataset;if(d.gt=='name'){const sp=$('gPanel').querySelector('.gcar.sel span');if(sp)sp.textContent=t.value||'My car'}if(d.gc){S.car[d.gc]=t.value;rebuildCar()}if(d.gt){S.car[d.gt]=d.gt=='num'?clamp(parseInt(t.value)||1,1,99):t.value;gStats();clearTimeout(gT);gT=setTimeout(()=>{rebuildCar()},400)}});
$('gPanel').addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.gsel){S.car[d.gsel]=+t.value;rebuildCar()}if(d.gc)gUI()});
function selectCar(id){const c=S.cars.find(x=>x.id==id);if(!c)return;S.car=c;S.carId=c.id;save();
 if(customCar){if(gCar===customCar&&gScene)gScene.remove(customCar);disposeCar(customCar);customCar=null}if(ghostCar){disposeCar(ghostCar);ghostCar=null}
 if(phase=='garage'){garageCar();gUI();gStats()}}
function newCarId(){return 'c'+Date.now().toString(36)+Math.floor(Math.random()*1e4)}
function newCar(){const c=Object.assign({},CAR_DEF,{id:newCarId(),name:'New car '+(S.cars.length+1)});S.cars.push(c);selectCar(c.id)}
function copyCar(){const c=Object.assign({},S.car,{id:newCarId(),name:(S.car.name+' copy').slice(0,24)});S.cars.push(c);selectCar(c.id)}
let delId=null;
function askDelete(){delId=S.car.id;$('gDelName').textContent=S.car.name||'this car';$('gConfirm').style.display='flex';$('gDelNo').focus()}
function doDelete(){const k=S.cars.findIndex(c=>c.id==delId);$('gConfirm').style.display='none';if(k<0)return;const name=S.cars[k].name;S.cars.splice(k,1);
 if(!S.cars.length){S.cars.push(Object.assign({},CAR_DEF,{id:newCarId(),name:'New car 1'}));S.custom=false}
 selectCar(S.cars[Math.min(k,S.cars.length-1)].id);flash('DELETED '+String(name).toUpperCase())}
$('gDelYes').onclick=doDelete;$('gDelNo').onclick=()=>{$('gConfirm').style.display='none'};
function openGarage(){if(S.mode=='mp'&&'openGarage'=='startRace'){openGarage0();return}wipe(()=>{openGarage0();if(/^(toMenu|closeGarage|closeTrackBuilder)$/.test('openGarage'))menuEnter()})}
function openGarage0(){initSnd();garageScene();phase='garage';$('menu').style.display='none';$('garage').style.display='block';gScene.environment=envRT?envRT.texture:null;gUI();gStats();garageCar()}
function closeGarage(){if(S.mode=='mp'&&'closeGarage'=='startRace'){closeGarage0();return}wipe(()=>{closeGarage0();if(/^(toMenu|closeGarage|closeTrackBuilder)$/.test('closeGarage'))menuEnter()})}
function closeGarage0(){phase='menu';$('garage').style.display='none';if(gCar)gScene.remove(gCar);$('menu').style.display='flex';drawMenu();setupDemo()}
$('garageBtn').onclick=openGarage;$('gBack').onclick=()=>{S.custom=true;save();closeGarage()};
$('gRev').onclick=()=>{initSnd();snd&&snd.A.resume&&snd.A.resume();gRev=performance.now()/1000};
$('gRand').onclick=()=>{const r=a=>a[(Math.random()*a.length)|0];const c=S.car;c.c=r(SW);c.a=r(SW.filter(x=>x!=c.c));c.h=r(SW);c.rim=r(['#222222','#9aa0a6','#ffd400','#111111',c.a]);
 c.pattern=r(GOPT.pattern)[0];c.finish=r(GOPT.finish)[0];c.halo=r(GOPT.halo)[0];c.pod=r([0,1,2]);c.fin=r([0,1]);c.aero=r([0,1,2]);c.engine=r([0,1,2]);c.gear=r([0,1,2]);c.brakes=r([0,1]);c.engines=r([1,1,2,3,4]);c.turbos=r([0,1,2,3]);c.batt=r([1,2,3]);c.rwings=r([1,1,2,3]);c.fwel=r([2,3,4,5]);c.wheels=r([4,4,6]);c.tyrew=r([0,1,2]);c.wsize=r([0,1,2]);c.blen=r([0,1,2]);c.ride=r([0,1,2]);c.snd=r(GOPT.snd)[0];c.glow=r(['off','#ff2e88','#00e5ff','#3ee07a','#8a3ffc']);c.sp=(Math.random()*18)|0;c.sp2=(c.sp+1+((Math.random()*16)|0))%18;gUI();rebuildCar()};
$('gTest').onclick=()=>{S.custom=true;S.mode='tt';save();$('garage').style.display='none';if(gCar)gScene.remove(gCar);startRace()};
$('gRace').onclick=()=>{S.custom=true;if(S.mode=='tt'||S.mode=='tut'||S.mode=='spec')S.mode='gp';save();$('garage').style.display='none';if(gCar)gScene.remove(gCar);startRace()};
$('gl').addEventListener('pointerdown',e=>{if(phase=='garage')gDrag=e.clientX});
addEventListener('pointermove',e=>{if(phase=='garage'&&gDrag!=null){gRot+=(e.clientX-gDrag)*.01;gDrag=e.clientX}});addEventListener('pointerup',()=>gDrag=null);
$('gl').addEventListener('wheel',e=>{if(phase=='garage'){gZoom=clamp(gZoom+e.deltaY*.005,5.5,12);e.preventDefault()}},{passive:false});
function garageStep(dt,t){if(gDrag==null)gRot+=dt*.25;if(gCar){gCar.rotation.y=gRot;gCar.userData.wheels.forEach(w=>{if(w.f)w.piv.rotation.y=Math.sin(t*.7)*.25})}
 const w=innerWidth,pan=w>820?Math.min(420,w*.36):0;gCam.aspect=w/innerHeight;gCam.setViewOffset(w,innerHeight,pan/2,0,w,innerHeight);gCam.position.set(Math.cos(.6)*gZoom,2.3,Math.sin(.6)*gZoom);gCam.lookAt(0,.45,0);gCam.updateProjectionMatrix();
 if(snd){const k=t-gRev,on=k<3.2&&sndOn,rpm=on?(k<.5?4000+16000*k:k<1.1?12000-6000*(k-.5):k<1.6?6400+11000*(k-1.1):k<3.2?12000-5000*(k-1.6):4000):4000;setEng(snd.me,rpm,on?.09:0,snd.A.currentTime,S.car.snd);if(gCar)gCar.userData.flame(on&&rpm>9000?.8:0);if(gCar&&on)gCar.userData.setBrake(0)}
 if(CMP){const rp=CMP.passes[0];rp.scene=gScene;rp.camera=gCam;gradeP.uniforms.blur.value=0;CMP.render();rp.scene=scene;rp.camera=cam}else R.render(gScene,gCam)}

/* ---------- rivals (NPCs) and the flexible grid ---------- */
let NET=[];
const defRivals=()=>TEAMS.map((t,i)=>i).filter(i=>i!=S.team);
const rivals=()=>Array.isArray(S.rivals)?S.rivals:defRivals();
const npcCars=new Map();
function npcCar(key,team){const sig=JSON.stringify([team.c,team.a,team.num,team.custom||null]);const e=npcCars.get(key);if(e&&e.sig===sig)return e.g;if(e)disposeCar(e.g);const g=A.makeCar(team);npcCars.set(key,{sig,g});return g}
function makeP(g,p,sl,t0){return{me:true,g,ti:S.team,team:teamObj(S.team),mod:S.custom?carMod():null,name:'You',x:p.x,z:p.z,h:p.h,v:0,steer:0,idx:p.i,lap:0,cp:true,lapStart:0,last:NaN,bestRace:Infinity,fin:0,rpm:4000,gear:0,lat:sl.lat,slip:0,
 tyre:t0,wear:0,next:rain()?'W':'S',boxReq:false,heat:0,tilt:0,pit:null,ers:1,drs:false,drsOK:false,s:0,box:S.team,secStart:0,inval:false,ax:0,ay:0,stops:0}}
function makeAI(ti,team,g,sl,p,k,skill,t0){return{g,ti,team,name:team.d,s:sl.s,lat:sl.lat,v:0,skill,react:.15+Math.random()*.35,shift:0,fin:0,x:p.x,z:p.z,h:p.h,
 tyre:t0,wear:0,pit:null,pitted:false,heat:0,pv:0,box:ti,lapStart:0,last:NaN,drs:false,drsOK:false,steerV:0,stops:0,pitLap:S.laps>=5?Math.max(2,Math.round(S.laps*(.38+Math.random()*.3))):0}}
function gridEntries(){const E=[];
 if(S.mode=='mp'){const lb=MP.lobby||{};(lb.order||[]).forEach(tok=>{
   if(tok==='p:'+MP.me){E.push({kind:'me'});return}
   if(tok.startsWith('p:')){const pr=MP.byPeer.get(tok.slice(2));if(!pr)return;const nm=cleanName(pr.presence.n);E.push({kind:'net',peer:tok.slice(2),name:nm,team:teamFromCfg(pr.presence.car,nm),key:'net'+tok})}
   else{const i=+tok.slice(2),nd=(lb.npcs||[])[i];if(!nd)return;const ti=clamp(nd[0]|0,0,7),team=Object.assign({},TEAMS[ti]);if(MP.host)E.push({kind:'ai',ti,team,idx:i,key:'npc'+i,skill:[-.065,0,.05][clamp(nd[1]|0,0,2)]});else E.push({kind:'puppet',ti,team,idx:i,name:team.d,key:'npc'+i})}});
  if(!E.some(e=>e.kind=='me'))E.push({kind:'me'});return E}
 const R=rivals(),mePos=Math.min(R.length,Math.round(R.length*.7)),seen={};
 R.forEach((ti,k)=>{seen[ti]=(seen[ti]||0)+1;const team=Object.assign({},TEAMS[ti]);if(seen[ti]>1)team.d=TEAMS[ti].d+' '+seen[ti];E.push({kind:'ai',ti,team,key:'r'+k})});
 E.splice(mePos,0,{kind:'me'});return E}
function buildGrid(base,t0){gridEntries().forEach((e,k)=>{const sl=slot(k),p=posFromS(sl.s,sl.lat);
 if(e.kind=='me'){const g=carFor(S.team);g.visible=true;scene.add(g);P=makeP(g,p,sl,t0);CARS.push(P);return}
 const g=npcCar(e.key,e.team);g.visible=true;scene.add(g);
 if(e.kind=='ai'){const a=makeAI(e.ti,e.team,g,sl,p,k,base+.035*(1-k/7)+Math.random()*.012+(e.skill||0),t0);if(e.idx!=null)a.npcIdx=e.idx;AI.push(a);CARS.push(a);return}
 const c={net:e.kind,g,ti:e.ti,team:e.team,name:e.name||e.team.d,peer:e.peer,npcIdx:e.idx,s:sl.s,lat:sl.lat,v:0,x:p.x,z:p.z,h:p.h,dh:0,fin:0,tyre:t0,wear:0,pit:null,heat:0,stops:0,drs:false,steerV:0,tgt:null,lapStart:0,last:NaN,box:e.ti};
 if(e.kind=='net')c.tag=nameTag(e.name,e.team);NET.push(c);CARS.push(c)})}
function nameTag(name,team){const t=A.ctex(256,64,(g,w,h)=>{g.fillStyle='rgba(10,10,14,.8)';g.fillRect(0,0,w,h);g.fillStyle=hex(team.c===0x15161f?team.a:team.c);g.fillRect(0,0,10,h);g.fillStyle='#fff';g.font='800 36px "Barlow Condensed",sans-serif';g.fillText(String(name).slice(0,16),20,45)});
 const s2=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));s2.scale.set(3.2,.8,1);s2.position.set(0,2.4,0);s2.renderOrder=5;return s2}

/* ---------- rivals editor (single player) ---------- */
function drawRivals(){const R=rivals(),box=$('rivRow');if(!box)return;
 box.innerHTML=R.map((ti,k)=>`<span class="riv"><i style="background:${hex(TEAMS[ti].c)}"></i>${esc(TEAMS[ti].d)}<button data-rdel="${k}" aria-label="Delete rival ${esc(TEAMS[ti].d)}">✕</button></span>`).join('')+
  (R.length<11?`<button class="opt radd" data-radd="1">+ Add NPC</button>`:'')+`<button class="opt radd" data-rreset="1">Reset</button><small class="rcount">${R.length} NPC rival${R.length==1?'':'s'} + you</small>`}
$('menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(!(d.rdel||d.radd||d.rreset))return;e.stopPropagation();
 let R=rivals().slice();if(d.rdel!=null)R.splice(+d.rdel,1);if(d.radd){const used=new Set(R);let ti=TEAMS.findIndex((t,i)=>!used.has(i)&&i!=S.team);if(ti<0)ti=R.length%8;R.push(ti)}if(d.rreset)R=null;S.rivals=R;save();drawRivals()},true);

/* ---------- online multiplayer (live room with a 6-digit code) ---------- */
const MP={api:undefined,room:null,code:'',host:false,me:'',byPeer:new Map(),lobby:null,joinedRid:-1,startAt:0,trk:0,wx:'dry',hostPeer:null,sendT:0,
 npcs:(Array.isArray(S.mpNpcs)?S.mpNpcs:[[1,1],[2,1],[3,1]]),settings:Object.assign({trk:0,laps:3,wx:'dry'},S.mpSet||{})};
const cleanName=v=>String(v==null?'Player':v).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g,'').trim().slice(0,16)||'Player';
const CFGK={pattern:['swoosh','stripes','split','chevron','fade','twotone','bolt'],finish:['gloss','matte','metallic','chrome'],halo:['carbon','accent','body'],snd:['v6','v8','v10','v12','electric']};
const NUMK={sp:[0,17],sp2:[0,17],aero:[0,2],engine:[0,2],gear:[0,2],brakes:[0,1],pod:[0,2],fin:[0,1],engines:[1,4],turbos:[0,3],batt:[1,3],rwings:[1,3],fwel:[2,5],tyrew:[0,2],wsize:[0,2],blen:[0,2],ride:[0,2],flames:[0,1],num:[1,99]};
function carCfg(){if(!S.custom)return{t:S.team};const c=S.car,o={k:1,name:String(c.name).slice(0,24)};['c','a','h','rim','glow'].forEach(k=>o[k]=c[k]);Object.keys(CFGK).forEach(k=>o[k]=c[k]);Object.keys(NUMK).forEach(k=>o[k]=c[k]);o.wheels=c.wheels;return o}
function teamFromCfg(cfg,name){cfg=cfg&&typeof cfg=='object'?cfg:{};if(!cfg.k){const t=Object.assign({},TEAMS[clamp(cfg.t|0,0,7)]);t.d=name;return t}
 const col=(v,d)=>/^#[0-9a-fA-F]{6}$/.test(String(v))?String(v):d,c=Object.assign({},CAR_DEF);
 c.c=col(cfg.c,'#ff3b30');c.a=col(cfg.a,'#111111');c.h=col(cfg.h,'#ffd400');c.rim=col(cfg.rim,'#222222');c.glow=cfg.glow==='off'?'off':col(cfg.glow,'off');
 Object.keys(CFGK).forEach(k=>{if(CFGK[k].includes(cfg[k]))c[k]=cfg[k]});Object.keys(NUMK).forEach(k=>{const n=Number(cfg[k]);if(isFinite(n))c[k]=clamp(Math.round(n),NUMK[k][0],NUMK[k][1])});c.wheels=+cfg.wheels==6?6:4;c.name=cleanName(cfg.name);
 return{n:c.name,c:hx(c.c),a:hx(c.a),d:name,num:c.num,sp:c.sp,sp2:c.sp2,custom:c}}
function loadPeerJS(){return new Promise(res=>{if(window.Peer)return res(true);const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';sc.onload=()=>res(!!window.Peer);sc.onerror=()=>res(false);document.head.appendChild(sc)})}
function p2pJoin(name,host){return new Promise((resolve,reject)=>{
 const me={id:null,presence:{},t:Date.now()},peersMap=new Map(),subs=[],conns=new Map();let hostConn=null,closed=false,done=false;
 const list=()=>{const arr=[{peer:me.id,sameTab:true,isMe:true,guest:false,kind:'viewer',by:null,presence:Object.freeze(Object.assign({},me.presence)),updatedAt:me.t}];peersMap.forEach((v,k)=>{if(k!==me.id)arr.push({peer:k,sameTab:false,isMe:false,guest:false,kind:'viewer',by:null,presence:Object.freeze(v.presence),updatedAt:v.t})});return arr};
 const fire=()=>{const peers=list();subs.forEach(f=>{try{f({peers,joined:[],left:[],updated:[]})}catch(e){}})};
 const snapshot=()=>{const o={};o[me.id]=me.presence;peersMap.forEach((v,k)=>o[k]=v.presence);return o};
 let bQ=false,bT=0;const schedB=()=>{if(bQ)return;bQ=true;setTimeout(()=>{bQ=false;bT=Date.now();const msg={t:'s',ps:snapshot()};conns.forEach(c=>{try{if(c.open)c.send(msg)}catch(e){}})},Math.max(0,50-(Date.now()-bT)))};
 let sQ=false,sT=0;const schedS=()=>{if(sQ)return;sQ=true;setTimeout(()=>{sQ=false;sT=Date.now();try{if(hostConn&&hostConn.open)hostConn.send({t:'p',p:me.presence})}catch(e){}},Math.max(0,60-(Date.now()-sT)))};
 const peer=host?new window.Peer(name):new window.Peer();
 const api={name,kind:'p2p',presence:async patch=>{for(const k in patch){if(patch[k]===null)delete me.presence[k];else me.presence[k]=patch[k]}me.t=Date.now();host?schedB():schedS();fire()},
  onPeers:f=>{subs.push(f);setTimeout(fire,0);return()=>{}},peers:list,connected:()=>!closed,leave:async()=>{closed=true;try{peer.destroy()}catch(e){}},on:()=>()=>{},emit:async()=>{}};
 const fail=code=>{if(done)return;done=true;try{peer.destroy()}catch(e){}reject({code})};
 const to=setTimeout(()=>fail(host?'network':'not_found'),12000);
 peer.on('open',id=>{me.id=id;if(host){clearTimeout(to);done=true;resolve(api);return}
  hostConn=peer.connect(name,{reliable:true});
  hostConn.on('open',()=>{clearTimeout(to);done=true;resolve(api);hostConn.send({t:'p',p:me.presence})});
  hostConn.on('data',m=>{if(!m||m.t!='s'||!m.ps||typeof m.ps!='object')return;const now=Date.now(),keep=new Set();
   for(const k in m.ps){if(k===me.id)continue;keep.add(k);const old=peersMap.get(k),pj=m.ps[k];if(!pj||typeof pj!='object')continue;if(!old||JSON.stringify(old.presence)!==JSON.stringify(pj))peersMap.set(k,{presence:pj,t:now})}
   [...peersMap.keys()].forEach(k=>{if(!keep.has(k))peersMap.delete(k)});fire()});
  hostConn.on('close',()=>{peersMap.clear();fire()})});
 if(host)peer.on('connection',c=>{c.on('open',()=>{conns.set(c.peer,c);schedB()});
  c.on('data',m=>{if(!m||m.t!='p'||!m.p||typeof m.p!='object')return;if(JSON.stringify(m.p).length>6000)return;peersMap.set(c.peer,{presence:m.p,t:Date.now()});fire();schedB()});
  c.on('close',()=>{conns.delete(c.peer);peersMap.delete(c.peer);fire();schedB()})});
 peer.on('error',e=>{const t=e&&e.type;if(!done)fail(t=='unavailable-id'?'taken':t=='peer-unavailable'?'not_found':'network')});
 peer.on('disconnected',()=>{if(!closed)try{peer.reconnect()}catch(e){}})})}
async function mpApi(){if(MP.api)return MP.api;let r=null;
 try{if(window.claude&&window.claude.use)r=await window.claude.use('room')}catch(e){r=null}
 if(r){MP.via='Claude live room';MP.api={join:n=>r.join(n)}}
 else if(await loadPeerJS()){MP.via='peer-to-peer';MP.api={join:(n,h)=>p2pJoin(n,h)}}
 else MP.api=null;return MP.api}
function mpStatus(t,bad){const el=$('mpStatus');el.textContent=t;el.classList.toggle('bad',!!bad)}
function mpName(){const v=cleanName($('mpName').value);S.mpName=v;save();return v}
function mpShow(view){$('menu').style.display='none';$('mp').style.display='flex';$('mpStart').style.display=view=='start'?'':'none';$('mpLobby').style.display=view=='lobby'?'':'none'}
$('mpBtn').onclick=()=>{initSnd();$('mpName').value=S.mpName||'';mpShow(MP.room?'lobby':'start');if(MP.room)renderLobby();mpStatus('')};
$('mpBack').onclick=()=>{$('mp').style.display='none';$('menu').style.display='flex'};
$('mpCode').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6)});
async function mpJoin(code,host){const api=await mpApi();if(!api){mpStatus('Online play could not start here: the connection library did not load. Check your internet connection and try again.',1);return}
 mpStatus(host?'Creating room…':'Joining room '+code+'…');
 try{const r=await api.join('apexgp-'+code,host);MP.room=r;MP.code=code;MP.host=host;MP.lobby=host?{id:0,state:'lobby',trk:MP.settings.trk,laps:MP.settings.laps,wx:MP.settings.wx,npcs:MP.npcs,order:[],cd:7000}:null;MP.joinedRid=-1;MP.hostPeer=null;
  r.onPeers(ch=>mpPeers(ch),e=>{mpStatus('Connection lost: '+e.code,1)});
  await r.presence({v:1,n:mpName(),car:carCfg(),host:host?1:0,code,lobby:host?MP.lobby:null,st:null,npc:null});
  mpShow('lobby');renderLobby();mpStatus('Connected ('+MP.via+').');if(!host)setTimeout(()=>{if(MP.room===r&&!MP.hostPeer)mpStatus('Nobody is hosting room '+code+' right now. Check the code, or wait for the host to open the game.',1)},6000)}
 catch(e){const c=e&&e.code;MP.room=null;if(c=='taken'&&host)return mpJoin(String(Math.floor(100000+Math.random()*900000)),true);
  mpStatus(c=='not_found'?'No room found with code '+code+'. Check the code, and make sure the host has the room open.':c=='network'?'Could not reach the multiplayer server. Check your internet connection and try again.':'Could not join: '+(c||'error'),1)}}
$('mpCreate').onclick=()=>mpJoin(String(Math.floor(100000+Math.random()*900000)),true);
$('mpJoin').onclick=()=>{const c=$('mpCode').value;if(!/^\d{6}$/.test(c)){mpStatus('Type the 6-digit room code',1);return}mpJoin(c,false)};
async function mpLeave(){const r=MP.room;MP.room=null;MP.host=false;MP.byPeer=new Map();MP.lobby=null;MP.hostPeer=null;if(r)try{await r.leave()}catch(e){}if(S.mode=='mp'){S.mode='gp';save()}}
$('mpLeave').onclick=async()=>{await mpLeave();mpShow('start');mpStatus('You left the room.')};
$('mpCopy').onclick=()=>{try{navigator.clipboard.writeText(MP.code).then(()=>flash('CODE COPIED'),()=>{})}catch(e){}};
function mpPeers(ch){MP.byPeer=new Map();for(const p of ch.peers){if(p.sameTab)MP.me=p.peer;if(p.presence&&p.presence.v)MP.byPeer.set(p.peer,p)}
 let hp=null;if(!MP.host){for(const p of ch.peers){if(!p.sameTab&&p.presence&&p.presence.host&&p.presence.code===MP.code&&(!hp||p.peer<hp.peer))hp=p}
  const was=MP.hostPeer;MP.hostPeer=hp?hp.peer:null;
  if(hp){const lb=hp.presence.lobby;if(lb&&typeof lb=='object'){MP.lobby=lb;if(lb.state=='race'&&lb.id!==MP.joinedRid&&(phase=='menu'||phase=='title'||phase=='done')&&$('mp').style.display!='none'){mpStartRace(lb,performance.now()+clamp(+lb.cd||7000,0,9000))}}mpStatus('')}
  else if(was&&S.mode=='mp'&&phase!='menu'){flash('HOST LEFT');NET.forEach(c=>{if(c.net=='puppet')c.g.visible=false})}}
 if($('mpLobby').style.display!='none')renderLobby()}
function hostPres(){return MP.hostPeer&&MP.byPeer.get(MP.hostPeer)}
function renderLobby(){$('mpCodeBig').textContent=MP.code.replace(/(\d{3})(\d{3})/,'$1 $2');
 const ps=[...MP.byPeer.values()];$('mpPlayers').innerHTML=ps.map(p=>{const pr=p.presence,t=teamFromCfg(pr.car,cleanName(pr.n));return`<div class="mpp"><i style="background:linear-gradient(135deg,${hex(t.c)} 60%,${hex(t.a)} 60%)"></i><b>${esc(cleanName(pr.n))}</b>${pr.host?'<em>HOST</em>':''}${p.sameTab?'<u>you</u>':''}${p.guest?'<small>guest</small>':''}<span>${esc(t.custom?t.n:TEAMS[clamp((pr.car&&pr.car.t)|0,0,7)].n)}</span></div>`}).join('')||'<p>Connecting…</p>';
 const lb=MP.lobby||{},isH=MP.host;$('mpHostBox').style.display=isH?'':'none';$('mpGuestBox').style.display=isH?'none':'';
 if(isH){$('mpTrk').innerHTML=A.TRACKS.map((t,i)=>`<option value="${i}" ${i==lb.trk?'selected':''}>${esc(t.name)}</option>`).join('');$('mpLaps').value=lb.laps;$('mpWx').value=lb.wx;
  $('mpNpcs').innerHTML=(lb.npcs||[]).map((n,i)=>`<div class="mpn"><select data-nt="${i}" aria-label="NPC ${i+1} team">${TEAMS.map((t,k)=>`<option value="${k}" ${k==n[0]?'selected':''}>${esc(t.d)} · ${esc(t.n)}</option>`).join('')}</select><select data-nd="${i}" aria-label="NPC ${i+1} pace">${DIFFS.map((d,k)=>`<option value="${k}" ${k==n[1]?'selected':''}>${d[0]}</option>`).join('')}</select><button data-ndel="${i}" aria-label="Delete NPC ${i+1}">✕</button></div>`).join('')||'<p class="mpnone">No NPCs: humans only.</p>';
  const total=ps.length+(lb.npcs||[]).length;$('mpAddNpc').disabled=total>=12;$('mpCount').textContent=`${ps.length} player${ps.length==1?'':'s'} + ${(lb.npcs||[]).length} NPC${(lb.npcs||[]).length==1?'':'s'} on the grid (max 12)`}
 else{const hp=hostPres();$('mpGuestInfo').textContent=hp?(lb.state=='race'&&lb.id!==MP.joinedRid?'A race is running. You will join when it starts again.':`Host settings: ${lb.td&&typeof lb.td.n=='string'?cleanName(lb.td.n)+' (custom)':A.TRACKS[clamp(lb.trk|0,0,NB-1)].name} · ${clamp(lb.laps|0,1,20)} laps · ${lb.wx=='rain'?'rain':'dry'} · ${(lb.npcs||[]).length} NPCs. Waiting for the host to start…`):'Looking for the host…'}}
function hostPush(){if(!MP.host||!MP.room)return;{const tr=A.TRACKS[MP.lobby.trk];if(!tr)MP.lobby.trk=0;else if(tr.custom)MP.lobby.td={n:tr.name,th:tr.theme,cp:tr.cp};else delete MP.lobby.td}S.mpNpcs=MP.lobby.npcs;S.mpSet={trk:MP.lobby.trk,laps:MP.lobby.laps,wx:MP.lobby.wx};save();MP.room.presence({lobby:MP.lobby}).catch(()=>{});renderLobby()}
$('mpLobby').addEventListener('change',e=>{if(!MP.host)return;const t=e.target,d=t.dataset,lb=MP.lobby;if(t.id=='mpTrk')lb.trk=+t.value;if(t.id=='mpLaps')lb.laps=+t.value;if(t.id=='mpWx')lb.wx=t.value;
 if(d.nt!=null)lb.npcs[+d.nt][0]=+t.value;if(d.nd!=null)lb.npcs[+d.nd][1]=+t.value;hostPush()});
$('mpLobby').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!MP.host)return;const lb=MP.lobby;
 if(b.dataset.ndel!=null){lb.npcs.splice(+b.dataset.ndel,1);hostPush()}
 if(b.id=='mpAddNpc'){const used=new Set(lb.npcs.map(n=>n[0]));let ti=TEAMS.findIndex((t,i)=>!used.has(i));if(ti<0)ti=lb.npcs.length%8;lb.npcs.push([ti,1]);hostPush()}
 if(b.id=='mpGo'){const players=[...MP.byPeer.values()].filter(p=>!p.presence.host||p.sameTab).map(p=>p.peer).sort((a,b2)=>a===MP.me?-1:b2===MP.me?1:a<b2?-1:1);
  const order=[];const N2=lb.npcs.length;players.forEach((p,i)=>order.push('p:'+p));for(let i=0;i<N2;i++)order.splice(Math.min(order.length,i*2+1),0,'n:'+i);
  lb.id=(lb.id|0)+1;lb.state='race';lb.order=order;lb.cd=7000;MP.room.presence({lobby:lb}).catch(()=>{});mpStartRace(lb,performance.now()+7000)}});
// guests get the host's custom track sent inside the lobby; check it before using it
function mpTrackFor(lb){if(MP.host)return clamp(lb.trk|0,0,A.TRACKS.length-1);const td=lb.td;
 if(td&&typeof td=='object'&&okCp(td.cp)){const def=toDef({id:'mp_shared',name:cleanName(String(td.n||'Shared circuit'))||'Shared circuit',theme:typeof td.th=='string'?td.th:'day',cp:td.cp,v:Date.now()%1e6});
  let k=A.TRACKS.findIndex(t=>t.id=='mp_shared');if(k<0){A.TRACKS.push(def);k=A.TRACKS.length-1}else A.TRACKS[k]=def;return k}
 const k=lb.trk|0;return k>=0&&k<NB?k:0}
function mpStartRace(lb,at){MP.lobby=lb;MP.joinedRid=lb.id;MP.startAt=at;MP.trk=mpTrackFor(lb);MP.wx=lb.wx=='rain'?'rain':'dry';S.mode='mp';S.laps=clamp(lb.laps|0,1,20);
 $('mp').style.display='none';$('res').style.display='none';$('podium').style.display='none';if(podG){scene.remove(podG);podG=null}RP.on=false;$('rbar').style.display='none';$('hud').classList.remove('rp');startRace();
 say('rc',`Online race: ${MP.byPeer.size} driver${MP.byPeer.size==1?'':'s'}${(lb.npcs||[]).length?' and '+lb.npcs.length+' NPCs':''}. Good luck!`,2)}
function mpToLobby(){speechStop();phase='menu';RP.on=false;if(podG){scene.remove(podG);podG=null}['hud','touch','pause','res','rbar','podium'].forEach(id=>$(id).style.display='none');CARS.forEach(c=>c.g.visible=true);
 if(MP.host&&MP.lobby){MP.lobby.state='lobby';hostPush()}if(MP.room)MP.room.presence({st:null,npc:null}).catch(()=>{});if(music&&S.music)music.play('menu',.5);setupDemo();mpShow(MP.room?'lobby':'start');renderLobby()}
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
function mpFrame(dt){const now=performance.now(),wall=Date.now();
 // remote cars and host's NPCs
 const hp=hostPres(),hn=hp&&hp.presence.npc;
 for(const c of NET){let st=null,t=0;
  if(c.net=='net'){const pr=MP.byPeer.get(c.peer);if(!pr){c.g.visible=false;continue}const a=pr.presence.st;if(Array.isArray(a)&&a[0]===MP.joinedRid)st={s:+a[1],lat:+a[2],dh:+a[3],v:+a[4],fin:+a[5],fl:a[6]|0,ty:a[7]|0};t=pr.updatedAt}
  else if(Array.isArray(hn)&&Array.isArray(hn[c.npcIdx])){const a=hn[c.npcIdx];st={s:+a[0],lat:+a[1],dh:0,v:+a[2],fin:+a[3],fl:a[4]|0,ty:a[5]|0};t=hp.updatedAt}
  if(st&&[st.s,st.lat,st.v].every(isFinite)){if(!c.tgt||c.tgt.t!==t)c.tgt=Object.assign(st,{t})}
  c.s+=c.v*dt;if(c.tgt){const g=c.tgt,pred=g.s+g.v*clamp((wall-g.t)/1000,0,1.5),err=pred-c.s;if(Math.abs(err)>80)c.s=pred;else c.s+=err*Math.min(1,dt*4);
   c.lat+=(clamp(g.lat,-HW-10,HW+10)-c.lat)*Math.min(1,dt*6);c.v+=(g.v-c.v)*Math.min(1,dt*4);c.dh+=(clamp(g.dh,-1,1)-c.dh)*Math.min(1,dt*6);c.fin=g.fin||0;c.drs=!!(g.fl&1);c.pit=g.fl&2?{st:'x'}:null;c.tyre='SMHW'[clamp(g.ty,0,3)]}
  const q=posFromS(c.s,c.lat);c.x=q.x;c.z=q.z;c.h=q.h+c.dh;placeCar(c,c.x,c.z,c.h,c.v,0,dt,c.drs);if(c.tag&&!c.tag.parent)c.g.add(c.tag);c.g.userData.setCompound(COMP[c.tyre].col);
  // bump into other cars (only your own car moves)
  if(!P.pit&&!P.fin&&!c.pit){const dx=P.x-c.x,dz=P.z-c.z;if(dx*dx+dz*dz<40){const ca=Math.cos(c.h),sa=Math.sin(c.h),lx=dx*ca+dz*sa,lz=-dx*sa+dz*ca;
   if(Math.abs(lx)<5.3&&Math.abs(lz)<1.95){const ox=5.3-Math.abs(lx),oz=1.95-Math.abs(lz);if(ox<oz){const sg=Math.sign(lx)||1;P.x+=ca*ox*sg;P.z+=sa*ox*sg;if(lx<0)P.v=Math.min(P.v,c.v*.96)}else{const sg=Math.sign(lz)||1;P.x+=-sa*oz*sg*.7;P.z+=ca*oz*sg*.7;P.v*=.995}shake=Math.max(shake,.3)}}}}
 // publish my state (and the NPCs if I host) ~10 times a second
 if(MP.room&&now-MP.sendT>100){MP.sendT=now;const fl=(P.drs?1:0)|(P.pit?2:0),patch={st:[MP.joinedRid,r1(pprog()),r2(P.lat),r2(wr(P.h-T.ANG[P.idx])),r1(P.v),P.fin?r1(P.fin):0,fl,'SMHW'.indexOf(P.tyre),P.lap]};
  if(MP.host){const arr=[];AI.forEach(a=>{if(a.npcIdx!=null)arr[a.npcIdx]=[r1(a.s),r2(a.lat),r1(a.v),a.fin?r1(a.fin):0,(a.drs?1:0)|(a.pit?2:0),'SMHW'.indexOf(a.tyre)]});patch.npc=arr.map(x=>x||[0,0,0,0,0,1])}
  MP.room.presence(patch).catch(()=>{})}}

/* ---------- full screen + phone helpers ---------- */
const fsOK=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
function toggleFS(){try{const d=document,el=d.documentElement;if(!(d.fullscreenElement||d.webkitFullscreenElement)){const r=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);if(r&&r.catch)r.catch(()=>flash('FULL SCREEN NOT ALLOWED HERE'))}else (d.exitFullscreen||d.webkitExitFullscreen).call(d)}catch(e){flash('FULL SCREEN NOT ALLOWED HERE')}}
document.querySelectorAll('.fsBtn').forEach(b=>{b.style.display=fsOK?'':'none';b.onclick=toggleFS});
$('pauseBtn').onclick=()=>{if(phase=='race'||phase=='lights')setPause(!(S.mode=='mp'?mpPause:paused))};
function rotHint(){$('rotate').style.display=COARSE&&innerHeight>innerWidth*1.1&&(phase=='race'||phase=='lights')?'flex':'none'}
setInterval(rotHint,700);

/* ---------- main loop ---------- */
let orbit=0,last=performance.now();
const ghostPos={x:0,z:0,h:0};
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const tsec=now/1000;padPoll(dt);for(const k in inp)inp[k]=Math.max(kin[k],pad[k]);if(phase!='garage')perfTick(dt);shadowTick();
 if(phase=='garage'){garageStep(dt,tsec);return}
 if(phase=='trackb')return;
 if(phase=='menu'||phase=='title'){if(!T){loadTrack(trackIdx());setupDemo()}if(!DEMO)setupDemo();demoStep(dt,tsec);updRain(dt);SM.update(dt,pScale());FX.update(dt,pScale());rend(tsec,0);return}
 if(phase=='podium'){stepPodium(dt,tsec);if(phase!='podium'){rend(tsec,0);return}T.crowdUpdate(tsec,[{x:podG.position.x,z:podG.position.z}],dt);updRain(dt);SM.update(dt,pScale());FX.update(dt,pScale());updSnd(P,[],1);rend(tsec,0);return}
 if(RP.on){tunnelLight(dt);replayStep(dt);updCrews(RP.play?dt*RP.speed:0,tsec,RPOS);pitHudFrame(dt);if(RP.play)RPOS.forEach(c=>emitCar(c,dt*RP.speed,false));updRain(dt);SM.update(dt*(RP.play?RP.speed:0),pScale());FX.update(dt*(RP.play?RP.speed:0),pScale());rend(tsec,0);return}
 if(phase=='intro'){introT+=dt;const k=clamp(introT/6,0,1),e=k*k*(3-2*k),cs=-95+e*110,s0=T.s0||0,cp=posFromS(s0+cs,T.sprint?5-e*2:14-e*8),lk=posFromS(s0-34+e*30,0);
  cam.position.set(cp.x,T.sprint?8.5-e*5:20-e*16,cp.z);cam.lookAt(lk.x,.8,lk.z);cam.fov=55;cam.updateProjectionMatrix();sunFollow(lk);
  CARS.forEach(c=>placeCar(c,c.x,c.z,c.h,0,0,0,0));updCrews(dt,tsec);
  if(introT>=6){phase='lights';$('intro').classList.remove('show');$('hud').dataset.m='';$('lights').style.display='flex';camInit=false;say('rc','Formation lap complete. Cars on the grid.',1)}
  T.crowdUpdate(tsec,CARS,dt);updRain(dt);SM.update(dt,pScale());rend(tsec,0);return}
 if(!paused){
  const sub=3,h=dt/sub;
  for(let s=0;s<sub;s++){
   if(phase=='lights'){lightT+=h;const n=Math.min(5,Math.floor(lightT));const lit=k=>k<n&&lightT<outAt;
    [...$('lights').children].forEach((l,k)=>l.classList.toggle('on',lit(k)));T.lightMats.forEach((m,k)=>m.emissiveIntensity=lit(k)?3.5:0);
    if(lightT>=outAt){phase='race';raceT=0;$('lights').style.display='none';flash('GO GO GO');if(!solo())say('com','Lights out and away we go!',2)}}
   else raceT+=h;
   if(!P.dummy)stepPlayer(h);stepAI(h)}
  if(phase=='race'||phase=='done'){REC.acc+=dt;while(REC.acc>=REC.dt){REC.acc-=REC.dt;if(REC.f.length>40000)break;const n=CARS.length,f=new Float32Array(n*7+1);
   CARS.forEach((c,k)=>{const o=k*7;f[o]=c.x;f[o+1]=c.z;f[o+2]=c.h;f[o+3]=c.v;f[o+4]=c.me?c.steer:c.steerV;f[o+5]=(c.drs?1:0);f[o+6]='SMH'.indexOf(c.tyre)});f[n*7]=Math.max(0,P.lap);REC.f.push(f)}}
  if(solo()&&P.lap>=1){ghostAcc+=dt;while(ghostAcc>=.05){ghostAcc-=.05;ghostRec.push(P.x,P.z,P.h)}
   if(ghostData&&ghostCar){const gt=(raceT-P.lapStart)/.05,k=Math.floor(gt),f=gt-k,o=k*3;if(o+5<ghostData.length){const g=ghostData;
     ghostPos.x=g[o]+(g[o+3]-g[o])*f;ghostPos.z=g[o+1]+(g[o+4]-g[o+1])*f;ghostPos.h=g[o+2]+wr(g[o+5]-g[o+2])*f;ghostCar.visible=Math.hypot(ghostPos.x-P.x,ghostPos.z-P.z)>3;ghostCar.position.set(ghostPos.x,0,ghostPos.z);ghostCar.rotation.y=-ghostPos.h}else ghostCar.visible=false}}
  if(!P.dummy)placeCar(P,P.x,P.z,P.h,P.v,P.steer,dt,P.drs,clamp(-P.ax*.0016,-.03,.03),clamp(-P.ay*.0012,-.035,.035));
  CARS.forEach(c=>emitCar(c,dt,c===P));
  if(!cheqOn&&(P.fin||AI.some(a=>a.fin))&&!solo()){cheqOn=true;if(T.cheq)T.cheq.pv.visible=true}
  if(cheqOn&&T.cheq){const g=T.cheq.geo.attributes.position,b=T.cheq.base;for(let k=0;k<g.count;k++){const x=b[k*3];g.setZ(k,Math.sin(x*3-tsec*11)*.22*x/2)}g.needsUpdate=true;T.cheq.pv.rotation.z=Math.sin(tsec*5)*.5}
  AI.forEach(a=>placeCar(a,a.x,a.z,a.h,a.v,a.steerV*.4,dt,a.drs));
  if(!P.dummy&&P.g.userData.flame)P.g.userData.flame(inp.t&&P.rpm>11200?.6+Math.random()*.4:(P.ax<-18&&P.v>35&&Math.random()<.5)?Math.random()*.9:0);
  AI.forEach(a=>{if(a.team.custom&&a.g.userData.flame)a.g.userData.flame(a.v>60&&Math.random()<.3?.7:0)});
  if(S.mode=='mp')mpFrame(dt);
  orderT-=dt;contactT-=dt;commT-=dt;engT-=dt;wallT-=dt;if(orderT<=0&&phase=='race'){orderT=.5;checkOrder();
   if(!solo()&&!P.pit&&!P.boxReq&&P.lap<S.laps){if(P.wear>.55&&wearWarn<1){wearWarn=1;say('eng',`Tyres are going off. Box this lap is an option, press B. ${COMP[P.next].n}s ready.`,2)}
    else if(P.wear>.85&&wearWarn<2){wearWarn=2;say('eng','Tyres are gone! Box, box, box!',3)}}}
  if(P.dummy){specCam(dt,tsec);specFrame(dt,tsec)}else{if(!pitCam(dt))camFollow(P,camMode==3?3:camMode,dt);sunFollow(P);updHUD(dt);tutFrame(dt)}updCrews(paused?0:dt,tsec);pitHudFrame(dt)}
 tunnelLight(dt);const crowdSrc=P.dummy&&SPEC.cheerT>0?CARS.concat([curSeat()]):CARS;const ex=T.crowdUpdate(tsec,crowdSrc,dt);updSnd(P.dummy?{x:cam.position.x,z:cam.position.z,h:0,v:0}:P,CARS,ex);updRain(dt);if(P.dummy&&!paused)renderBigScreen();SM.update(paused?0:dt,pScale());FX.update(paused?0:dt,pScale());rend(tsec,(!P||P.dummy||paused||camMode==3||pitCamOn)?0:P.v)}
requestAnimationFrame(loop);
/* ---------- update check: tells players when a newer version is online ---------- */
(function(){const me=(document.querySelector('script[src*="game.js"]')||{}).src||'',cur=(me.match(/[?&]v=(\w+)/)||[])[1];if(!cur||!/^https?:/.test(location.protocol))return;
 const chk=()=>fetch('index.html?u='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{const v=(t.match(/game\.js\?v=(\w+)/)||[])[1];if(v&&v!==cur&&!$('updBar')){const b=document.createElement('button');b.id='updBar';b.textContent='⟳ A new version of Apex GP is ready: click to update';b.onclick=()=>location.reload();document.body.appendChild(b)}}).catch(()=>{});
 setTimeout(chk,2500);setInterval(chk,300000)})();
window.claude?.hot?.snapshot?.(()=>({S}));
})();
