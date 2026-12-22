/* Apex GP — single-seater car model (original design) */
(function(){
const A=window.AGP=window.AGP||{};
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const cache={};
function cg(key,fn){return cache[key]||(cache[key]=fn())}

// lofted superellipse body: sections {x,y,w,h,p,z}
function loft(secs,M){
 const pos=[],uv=[],ix=[];
 secs.forEach((s,k)=>{const e=2/(s.p||2);for(let j=0;j<=M;j++){const t=-Math.PI/2+j/M*Math.PI*2,c=Math.cos(t),sn=Math.sin(t);
  pos.push(s.x,s.y+Math.sign(sn)*Math.pow(Math.abs(sn),e)*s.h,(s.z||0)+Math.sign(c)*Math.pow(Math.abs(c),e)*s.w);uv.push(k/(secs.length-1),j/M)}});
 for(let k=0;k<secs.length-1;k++)for(let j=0;j<M;j++){const a=k*(M+1)+j,b=a+M+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
// inverted airfoil extruded across the car
function airfoil(c,t,cam,span){const sh=new THREE.Shape(),n=12,top=[],bot=[];
 for(let i=0;i<=n;i++){const u=(1-Math.cos(i/n*Math.PI))/2,yt=5*t*c*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u*u*u-.1015*u*u*u*u),yc=cam*c*4*u*(1-u);top.push([-c*u,yc+yt]);bot.push([-c*u,yc-yt])}
 sh.moveTo(top[0][0],top[0][1]);for(let i=1;i<=n;i++)sh.lineTo(top[i][0],top[i][1]);for(let i=n;i>=0;i--)sh.lineTo(bot[i][0],bot[i][1]);
 const g=new THREE.ExtrudeGeometry(sh,{depth:span,bevelEnabled:false,curveSegments:1});g.translate(0,0,-span/2);return g}
function plate(pts,th){const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(p=>sh.lineTo(p[0],p[1]));const g=new THREE.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false});g.translate(0,0,-th/2);return g}

const BODY=[{x:3.18,y:.25,w:.03,h:.03},{x:3.05,y:.26,w:.11,h:.075},{x:2.6,y:.3,w:.16,h:.11,p:2.4},{x:1.9,y:.37,w:.21,h:.16,p:3},{x:1.25,y:.44,w:.28,h:.21,p:3.2},
 {x:.7,y:.5,w:.37,h:.25,p:3.6},{x:.1,y:.52,w:.42,h:.25,p:3.6},{x:-.35,y:.58,w:.38,h:.32,p:3},{x:-1.0,y:.6,w:.27,h:.31,p:2.8},{x:-1.6,y:.54,w:.17,h:.25,p:2.5},{x:-2.1,y:.46,w:.1,h:.15},{x:-2.32,y:.43,w:.03,h:.05}];
const SPINE=[{x:.08,y:.9,w:.11,h:.1},{x:-.15,y:.96,w:.15,h:.15,p:2.4},{x:-.6,y:.92,w:.14,h:.17,p:2.4},{x:-1.2,y:.8,w:.08,h:.15},{x:-1.8,y:.66,w:.03,h:.09},{x:-2.1,y:.56,w:.01,h:.02}];
const POD=(z,k=1)=>[{x:.85,y:.42,w:.05*k,h:.08,z},{x:.72,y:.42,w:.2*k,h:.17,p:3,z},{x:.3,y:.42,w:.27*k,h:.2,p:3.4,z},{x:-.4,y:.4,w:.26*k,h:.19,p:3,z},{x:-1.1,y:.33,w:.18*k,h:.13,p:2.5,z:z*.9},{x:-1.75,y:.27,w:.07*k,h:.06,z:z*.7}];

function liveryTex(t){const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');
 const pat=(t.custom&&t.custom.pattern)||'swoosh',ac=hex(t.a);
 if(pat=='fade'){const gr=g.createLinearGradient(0,0,1024,0);gr.addColorStop(0,hex(t.c));gr.addColorStop(.35,hex(t.c));gr.addColorStop(1,ac);g.fillStyle=gr}else g.fillStyle=hex(t.c);
 g.fillRect(0,0,1024,256);g.fillStyle=ac;
 if(pat=='swoosh'){for(const yc of [192,64]){g.beginPath();g.moveTo(300,yc);g.bezierCurveTo(500,yc-30,700,yc-22,1024,yc-30);g.lineTo(1024,yc+22);g.bezierCurveTo(700,yc+14,500,yc+18,300,yc);g.fill()}g.fillRect(0,122,380,12)}
 else if(pat=='stripes'){g.fillRect(0,110,1024,11);g.fillRect(0,135,1024,11);g.fillRect(0,58,1024,7);g.fillRect(0,191,1024,7)}
 else if(pat=='split'){g.beginPath();g.moveTo(560,0);g.lineTo(1024,0);g.lineTo(1024,256);g.lineTo(440,256);g.closePath();g.fill()}
 else if(pat=='chevron'){for(const yc of [192,64])for(let x=260;x<1000;x+=105){g.beginPath();g.moveTo(x,yc-24);g.lineTo(x+40,yc);g.lineTo(x,yc+24);g.lineTo(x+18,yc+24);g.lineTo(x+58,yc);g.lineTo(x+18,yc-24);g.closePath();g.fill()}}
 else if(pat=='twotone'){g.fillRect(0,0,1024,76);g.fillRect(0,180,1024,76)}
 else if(pat=='bolt'){for(const yc of [192,64]){g.beginPath();g.moveTo(200,yc-6);for(let x=200,k=0;x<1024;x+=70,k++)g.lineTo(x+70,yc+(k%2?-16:16));g.lineTo(1024,yc+10);for(let x=1024,k=0;x>200;x-=70,k++)g.lineTo(x-70,yc+12+(k%2?-16:16));g.closePath();g.fill()}g.fillRect(0,124,1024,8)}
 g.fillStyle='#101114';g.fillRect(0,0,1024,26);g.fillRect(0,230,1024,26); // carbon underside
 const t2=new THREE.CanvasTexture(c);t2.encoding=THREE.sRGBEncoding;t2.anisotropy=8;return t2}
function numTex(n,fg){const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle=fg;g.font='italic 800 54px "Barlow Condensed",sans-serif';g.textAlign='center';g.fillText(String(n),64,54);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}

// shared detail textures (carbon weave, tyre lettering, wheel face)
const TX={};
function cvs(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}
function carbonTex(){return TX.carb||(TX.carb=(()=>{const t=cvs(128,128,(g,w,h)=>{g.fillStyle='#0d0e11';g.fillRect(0,0,w,h);const s=8;
 for(let y=0;y<h/s;y++)for(let x=0;x<w/s;x++){const a=((x+y)>>1)%2==0,gr=a?g.createLinearGradient(x*s,0,x*s+s,0):g.createLinearGradient(0,y*s,0,y*s+s);gr.addColorStop(0,'#141519');gr.addColorStop(.5,a?'#2a2c33':'#22242a');gr.addColorStop(1,'#101114');g.fillStyle=gr;g.fillRect(x*s+.5,y*s+.5,s-1,s-1)}});
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(7,7);t.encoding=THREE.sRGBEncoding;return t})())}
function wallTex(){return TX.wall||(TX.wall=(()=>{const t=cvs(512,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.translate(w/2,h/2);g.fillStyle='rgba(235,235,235,.92)';g.font='800 40px "Barlow Condensed","Arial Narrow",Arial,sans-serif';g.textBaseline='middle';
 ['APEX','RACING SLICK','APEX','RACING SLICK'].forEach((wd,k)=>{const R=205;let tw=0;for(const ch of wd)tw+=g.measureText(ch).width+3;let a=k*Math.PI/2-tw/R/2;for(const ch of wd){const cw=g.measureText(ch).width;g.save();g.rotate(a+cw/2/R);g.translate(0,-R);g.fillText(ch,-cw/2,0);g.restore();a+=(cw+3)/R}});
 g.strokeStyle='rgba(200,200,200,.35)';g.lineWidth=2;g.beginPath();g.arc(0,0,236,0,7);g.stroke()});t.encoding=THREE.sRGBEncoding;return t})())}
function faceTex(){return TX.face||(TX.face=(()=>{const t=cvs(256,256,(g,w,h)=>{g.translate(w/2,h/2);g.fillStyle='#050505';g.beginPath();g.arc(0,0,128,0,7);g.fill();
 for(let k=0;k<10;k++){g.save();g.rotate(k/10*Math.PI*2);const gr=g.createLinearGradient(-12,0,12,0);gr.addColorStop(0,'#9a9ca2');gr.addColorStop(.5,'#ffffff');gr.addColorStop(1,'#7c7e84');g.fillStyle=gr;g.beginPath();g.moveTo(-9,22);g.lineTo(9,22);g.lineTo(5,124);g.lineTo(-5,124);g.closePath();g.fill();g.restore()}
 g.strokeStyle='#d8d9dd';g.lineWidth=10;g.beginPath();g.arc(0,0,122,0,7);g.stroke();
 const gr=g.createRadialGradient(-6,-6,2,0,0,30);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#6a6c72');g.fillStyle=gr;g.beginPath();g.arc(0,0,28,0,7);g.fill();g.fillStyle='#e10600';g.beginPath();g.arc(0,0,9,0,7);g.fill()});t.encoding=THREE.sRGBEncoding;return t})())}
const PMAT=o=>{if(A.GQ===0){o=Object.assign({},o);['clearcoat','clearcoatRoughness','sheen','transmission','reflectivity'].forEach(k=>delete o[k]);return new THREE.MeshStandardMaterial(o)}return new THREE.MeshPhysicalMaterial(o)};
A.makeCar=function(t,opt){opt=opt||{};
 const car=new THREE.Group();car.rotation.order='YXZ';const body=new THREE.Group();car.add(body);
 const CU=t.custom||{},FIN={gloss:{metalness:.08,roughness:.42,clearcoat:1,clearcoatRoughness:.03},matte:{metalness:.02,roughness:.8,clearcoat:0},metallic:{metalness:.6,roughness:.3,clearcoat:.8,clearcoatRoughness:.06},chrome:{metalness:1,roughness:.07,clearcoat:1,clearcoatRoughness:.02}};
 const paint=PMAT(Object.assign({map:liveryTex(t),envMapIntensity:.75},FIN[CU.finish]||FIN.gloss));
 const acc=PMAT({color:t.a,metalness:.3,roughness:.35,clearcoat:.8});
 const carb=PMAT({map:carbonTex(),metalness:.12,roughness:.42,clearcoat:.55,clearcoatRoughness:.18,envMapIntensity:.55});
 const blk=new THREE.MeshStandardMaterial({color:0x050506,roughness:.8});
 const tyreM=new THREE.MeshStandardMaterial({color:0x151515,roughness:.9,envMapIntensity:.5});const wallM=new THREE.MeshStandardMaterial({map:wallTex(),transparent:true,depthWrite:false,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2});const faceM=new THREE.MeshStandardMaterial({map:faceTex(),color:CU.rim||0x8a8c92,metalness:.85,roughness:.28});
 const rimM=new THREE.MeshStandardMaterial({color:CU.rim||0x3a3b40,metalness:.9,roughness:.25});
 const compM=new THREE.MeshStandardMaterial({color:0xffd100,roughness:.6});
 const rlM=new THREE.MeshStandardMaterial({color:0x220000,emissive:0xff1a00,emissiveIntensity:.2});
 const discM=new THREE.MeshStandardMaterial({color:0x3a3a3e,metalness:.6,roughness:.4,emissive:0xff4a00,emissiveIntensity:0});
 const add=(g,m,x,y,z,sh)=>{const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);if(sh!==false)o.castShadow=true;body.add(o);return o};
 add(cg('body',()=>loft(BODY,28)),paint);
 add(cg('spine',()=>loft(SPINE,18)),paint);
 const pk=[.82,1,1.18][CU.pod!=null?+CU.pod:1];add(cg('podR'+pk,()=>loft(POD(.6,pk),20)),paint);add(cg('podL'+pk,()=>loft(POD(-.6,pk),20)),paint);
 // sidepod inlets
 const inl=cg('inlet',()=>new THREE.CircleGeometry(1,16));for(const z of [.6,-.6]){const o=add(inl,blk,.855,.42,z,false);o.rotation.y=Math.PI/2;o.scale.set(.16,.12,1)}
 const ai=add(inl,blk,.09,.92,0,false);ai.rotation.y=Math.PI/2;ai.scale.set(.09,.08,1);
 // floor
 add(cg('floor',()=>{const g=plate([[1.4,.35],[1.0,.72],[.5,.86],[-1.35,.86],[-1.9,.72],[-2.25,.5],[-2.25,-.5],[-1.9,-.72],[-1.35,-.86],[.5,-.86],[1.0,-.72],[1.4,-.35]],.035);g.rotateX(Math.PI/2);return g}),carb,0,.1,0);
 // diffuser
 const df=add(cg('diff',()=>new THREE.BoxGeometry(.6,.025,1.0)),carb,-2.45,.17,0);df.rotation.z=.32;
 for(const z of [-.5,-.17,.17,.5]){const f=add(cg('dfin',()=>new THREE.BoxGeometry(.55,.2,.015)),carb,-2.45,.2,z);f.rotation.z=.32}
 // cockpit opening, helmet, visor
 const ck=add(inl,blk,.28,.775,0,false);ck.rotation.x=-Math.PI/2;ck.scale.set(.5,.27,1);
 const head=new THREE.Group();head.position.set(.2,.87,0);body.add(head);
 const hm=new THREE.Mesh(cg('helm',()=>new THREE.SphereGeometry(.165,18,14)),PMAT({color:CU.h||t.a,metalness:.4,roughness:.25,clearcoat:1}));hm.castShadow=true;head.add(hm);
 head.add(new THREE.Mesh(cg('vis',()=>new THREE.SphereGeometry(.168,18,8,-.9,1.8,1.2,.45)),new THREE.MeshStandardMaterial({color:0x0b0b10,metalness:.9,roughness:.1})));
 // halo
 const haloM=CU.halo=='accent'?acc:CU.halo=='body'?paint:carb;
 add(cg('halo',()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.12,.78,.38],[.05,.97,.34],[.38,1.02,.17],[.56,1.02,0],[.38,1.02,-.17],[.05,.97,-.34],[-.12,.78,-.38]].map(p=>new THREE.Vector3(...p))),40,.032,8,false)),haloM);
 const hp=add(cg('hpil',()=>new THREE.CylinderGeometry(.028,.034,.36,8)),carb,.66,.88,0);hp.rotation.z=.55;
 // T-cam, fin, mirrors
 add(cg('tcam',()=>new THREE.BoxGeometry(.18,.05,.14)),acc,-.05,1.07,0);
 if(CU.fin!==0&&CU.fin!=='0')add(cg('fin',()=>plate([[-1.25,.86],[-2.2,.98],[-2.2,.62],[-1.6,.62]],.018)),paint);
 const ntex=numTex(t.num||1,hex(t.a));const nm=new THREE.MeshBasicMaterial({map:ntex,transparent:true});
 if(CU.fin!==0&&CU.fin!=='0')for(const z of [.012,-.012]){const n=add(cg('numP',()=>new THREE.PlaneGeometry(.42,.21)),nm,-1.85,.8,z,false);n.rotation.y=z>0?0:Math.PI}
 const nn=add(cg('numP',()=>new THREE.PlaneGeometry(.42,.21)),nm,2.25,.425,0,false);nn.rotation.set(-Math.PI/2,0,-Math.PI/2);
 for(const z of [.45,-.45]){add(cg('mir',()=>new THREE.BoxGeometry(.06,.07,.16)),acc,.52,.86,z);const st=add(cg('mst',()=>new THREE.CylinderGeometry(.012,.012,.2,5)),carb,.52,.79,z*.82);st.rotation.x=z>0?-.9:.9}
 // fine detail: bargeboards, floor strakes, brake ducts, cockpit, antenna, pitot, louvres, winglets
 if(A.GQ!==0){const FWX=+CU.wheels==6?2.1:1.88;
  for(const z of [1,-1]){
   for(let k=0;k<3;k++){const x0=.62+k*.2,h=.34-k*.05;add(cg('bb'+k,()=>plate([[x0,.11],[x0+.34,.11],[x0+.3,h],[x0+.04,h-.04]],.012)),k==1?acc:carb,0,0,z*(.66+k*.035))}
   for(let k=0;k<4;k++)add(cg('strk',()=>plate([[0,0],[.32,0],[.3,.07],[.05,.09]],.01)),carb,-1.15+k*.42,.135,z*.83);
   const bd=add(cg('bduct',()=>{const g=new THREE.CylinderGeometry(.13,.15,.1,14,1,true);g.rotateX(Math.PI/2);return g}),carb,FWX,.33,z*.6);
   const bdIn=add(cg('bdin',()=>new THREE.CircleGeometry(.12,14)),blk,FWX,.33,z*.545,false);bdIn.rotation.y=z>0?Math.PI:0;
   const cw=add(cg('cwing',()=>airfoil(.18,.09,-.04,.22)),acc,2.98,.33,z*.83);cw.rotation.z=-.4;
   for(let k=0;k<4;k++)add(cg('rlouv',()=>new THREE.BoxGeometry(.12,.012,.02)),acc,-2.32-k*.11,1.05+k*.028,z*.556,false);
   add(cg('ncam',()=>new THREE.BoxGeometry(.1,.04,.05)),blk,2.35,.47,z*.14)}
  const sw=new THREE.Group();sw.position.set(.5,.84,0);sw.rotation.z=.9;body.add(sw);
  const swm=new THREE.Mesh(cg('swh',()=>new THREE.BoxGeometry(.05,.13,.27)),blk);sw.add(swm);
  const scr=new THREE.Mesh(cg('swscr',()=>new THREE.PlaneGeometry(.08,.06)),new THREE.MeshBasicMaterial({color:0x29d3ff}));scr.position.set(-.027,.01,0);scr.rotation.y=-Math.PI/2;sw.add(scr);
  for(const z of [.12,-.12]){const gl=new THREE.Mesh(cg('glove',()=>new THREE.SphereGeometry(.045,8,6)),acc);gl.position.set(-.01,0,z);sw.add(gl)}
  const an=add(cg('ant',()=>new THREE.CylinderGeometry(.006,.006,.3,4)),blk,-.75,1.0,.16,false);an.rotation.z=.25;
  const pt=add(cg('pitot',()=>{const g=new THREE.CylinderGeometry(.008,.008,.32,5);g.rotateZ(Math.PI/2);return g}),carb,3.28,.44,0,false);
 }
 // front wing
 const fw=[[3.36,.085,.36,.04,carb],[3.04,.15,.25,.33,paint],[2.86,.235,.21,.6,acc]];
 const ak=[.65,1,1.35][CU.aero!=null?+CU.aero:1],nfw=+CU.fwel||3;
 if(nfw==3)fw.forEach(([x,y,c,aoa,m],k)=>{const o=add(cg('fw'+k,()=>airfoil(c,.09,-.05,1.92)),m,x,y,0);o.rotation.z=-aoa*ak});
 else for(let k=0;k<nfw;k++){const c=.36*(1-k*.13),x=3.36-k*(.5/(nfw-1))*1.0,y=.085+k*(.16/(nfw-1)),m=[carb,paint,acc][k%3];const o=add(cg('fwn'+c.toFixed(3),()=>airfoil(c,.09,-.05,1.92)),m,x,y,0);o.rotation.z=-(.04+k*(.6/(nfw-1)))*ak}
 for(const z of [.98,-.98])add(cg('fep',()=>plate([[3.4,.04],[3.4,.3],[2.75,.34],[2.7,.06]],.035)),carb,0,0,z);
 for(const z of [.12,-.12]){const p=add(cg('npil',()=>new THREE.BoxGeometry(.3,.16,.025)),carb,3.0,.17,z);p.rotation.z=-.3}
 // rear wing + DRS flap
 const rw=add(cg('rw0',()=>airfoil(.4,.1,-.06,1.02)),carb,-2.08,.98,0);rw.rotation.z=-.1;
 for(let k=1;k<(+CU.rwings||1);k++){const y=.98+k*.36,o=add(cg('rw0'),[paint,acc][k%2],-2.12,y,0);o.rotation.z=-.18;
  for(const z of [.53,-.53])add(cg('rwep'+k,()=>plate([[-1.98,y-.2],[-1.98,y+.12],[-2.6,y+.14],[-2.62,y-.2]],.03)),carb,0,0,z);
  const pl=add(cg('rwp',()=>new THREE.BoxGeometry(.08,.38,.06)),carb,-2.25,y-.18,0)}
 const drs=new THREE.Group();drs.position.set(-2.44,1.12,0);body.add(drs);
 const fl=new THREE.Mesh(cg('rw1',()=>airfoil(.24,.1,-.06,1.02)),paint);fl.rotation.z=-.5*ak;fl.castShadow=true;drs.add(fl);
 add(cg('bw',()=>airfoil(.22,.1,-.05,.92)),carb,-2.28,.55,0).rotation.z=-.15;
 for(const z of [.53,-.53])add(cg('rep',()=>plate([[-1.98,.6],[-1.98,1.28],[-2.75,1.32],[-2.8,.62]],.035)),acc,0,0,z);
 const sn=add(cg('swan',()=>plate([[-1.85,.7],[-2.1,1.0],[-2.18,1.0],[-1.95,.66]],.04)),carb);
 add(cg('rl',()=>new THREE.BoxGeometry(.05,.1,.12)),rlM,-2.36,.42,0,false);
 // title-sponsor decals (fictional brands)
 if(A.sponsorTex&&t.sp!=null){const sm=new THREE.MeshStandardMaterial({map:A.sponsorTex(t.sp,256,72),roughness:.4}),sm2=new THREE.MeshStandardMaterial({map:A.sponsorTex(t.sp2!=null?t.sp2:0,256,72),roughness:.4});
  for(const z of [1,-1]){const ep=new THREE.Mesh(cg('dRW',()=>new THREE.PlaneGeometry(.66,.19)),sm);ep.position.set(-2.4,1.02,z*.56);if(z<0)ep.rotation.y=Math.PI;body.add(ep);
   const sp=new THREE.Mesh(cg('dSP',()=>new THREE.PlaneGeometry(.72,.2)),sm);sp.position.set(-.15,.44,z*.875);if(z<0)sp.rotation.y=Math.PI;body.add(sp);
   if(t.sp2!=null){const s2=new THREE.Mesh(cg('dS2',()=>new THREE.PlaneGeometry(.5,.14)),sm2);s2.position.set(-1.0,.37,z*.8);if(z<0)s2.rotation.y=Math.PI;body.add(s2);
    const s3=new THREE.Mesh(cg('dS3',()=>new THREE.PlaneGeometry(.36,.1)),sm2);s3.position.set(1.5,.5,z*.245);s3.rotation.y=z<0?Math.PI:0;body.add(s3)}
   const fe=new THREE.Mesh(cg('dFW',()=>new THREE.PlaneGeometry(.46,.13)),sm);fe.position.set(3.07,.2,z*1.0);if(z<0)fe.rotation.y=Math.PI;body.add(fe)}}
 // suspension
 const rodG=cg('rod',()=>new THREE.CylinderGeometry(.016,.016,1,5)),up=new THREE.Vector3(0,1,0);
 const rod=(a,b)=>{const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),d=vb.clone().sub(va),o=add(rodG,carb);o.position.copy(va).add(vb).multiplyScalar(.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(up,d.normalize())};
 for(const s of [1,-1]){rod([1.95,.55,.18*s],[1.9,.46,.72*s]);rod([1.55,.5,.18*s],[1.88,.44,.72*s]);rod([1.95,.27,.2*s],[1.86,.22,.72*s]);rod([1.5,.25,.2*s],[1.86,.24,.72*s]);
  rod([-1.2,.5,.28*s],[-1.6,.47,.68*s]);rod([-1.9,.48,.2*s],[-1.62,.46,.68*s]);rod([-1.2,.24,.3*s],[-1.6,.22,.68*s]);rod([-1.9,.24,.2*s],[-1.62,.24,.68*s])}
 // wheels
 const wheels=[],TW=[.78,1,1.32][CU.tyrew!=null?+CU.tyrew:1],WS=[.86,1,1.16][CU.wsize!=null?+CU.wsize:1],BL=[.88,1,1.14][CU.blen!=null?+CU.blen:1];
 body.scale.x=BL;body.position.y=[-.04,0,.1][CU.ride!=null?+CU.ride:1];
 const WSPEC=(+CU.wheels==6)?[[2.1,.8,.27,.26,1],[2.1,-.8,.27,.26,1],[1.45,.82,.27,.26,1],[1.45,-.82,.27,.26,1],[-1.62,.83,.37,.42,0],[-1.62,-.83,.37,.42,0]]:[[1.88,.86,.36,.33,1],[1.88,-.86,.36,.33,1],[-1.62,.83,.37,.42,0],[-1.62,-.83,.37,.42,0]];
 WSPEC.map(([x,z,r,w,f])=>[x*BL,z+(z>0?1:-1)*(TW-1)*w*.5,+(r*WS).toFixed(3),+(w*TW).toFixed(3),f]).forEach(([x,z,r,w,f])=>{
  const piv=new THREE.Group();piv.position.set(x,r,z);const wh=new THREE.Group();piv.add(wh);car.add(piv);
  const tg=cg('tyre'+w+'_'+r,()=>{const pr=[[r*.64,-w/2],[r*.93,-w/2],[r,-w/2+.07],[r,w/2-.07],[r*.93,w/2],[r*.64,w/2]].map(p=>new THREE.Vector2(p[0],p[1]));const g=new THREE.LatheGeometry(pr,30);g.rotateX(Math.PI/2);return g});
  const ty=new THREE.Mesh(tg,tyreM);ty.castShadow=true;wh.add(ty);
  const rim=new THREE.Mesh(cg('rim'+w+'_'+r,()=>{const g=new THREE.CylinderGeometry(r*.64,r*.64,w*.9,24,1,true);g.rotateX(Math.PI/2);return g}),rimM);wh.add(rim);
  const cov=new THREE.Mesh(cg('cov'+r,()=>new THREE.CircleGeometry(r*.63,32)),faceM);
  const sw=new THREE.Mesh(cg('sw'+r,()=>{const g=new THREE.RingGeometry(r*.64,r*.97,48,1);const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/(r*.97)*.5+.5,p.getY(i)/(r*.97)*.5+.5);return g}),wallM);sw.position.z=z>0?w/2+.004:-w/2-.004;if(z<0)sw.rotation.y=Math.PI;wh.add(sw);cov.position.z=z>0?w*.45:-w*.45;if(z<0)cov.rotation.y=Math.PI;wh.add(cov);
  const ring=new THREE.Mesh(cg('ring'+r,()=>new THREE.TorusGeometry(r*.8,.014,5,28)),compM);ring.position.z=z>0?w/2+.003:-w/2-.003;wh.add(ring);
  const sp=new THREE.Mesh(cg('spk'+r,()=>new THREE.BoxGeometry(r*1.1,.05,.01)),acc);sp.position.z=z>0?w*.46:-w*.46;wh.add(sp);
  const dsc=new THREE.Mesh(cg('disc'+r,()=>{const g=new THREE.CylinderGeometry(r*.46,r*.46,.05,18);g.rotateX(Math.PI/2);return g}),discM);dsc.position.z=z>0?-w*.5-.03:w*.5+.03;piv.add(dsc);
  wheels.push({piv,wh,f,r})});
 // extra engineering
 const chrome=new THREE.MeshStandardMaterial({color:0xd8dde3,metalness:1,roughness:.15}),flM=new THREE.MeshBasicMaterial({color:0xff7a1a,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
 const flames=[];const flameG=cg('flame',()=>{const g=new THREE.ConeGeometry(.07,.55,10);g.rotateZ(Math.PI/2);g.translate(-.27,0,0);return g});
 const exhaust=(x,y,z)=>{const p=add(cg('exh',()=>{const g=new THREE.CylinderGeometry(.045,.055,.32,12);g.rotateZ(Math.PI/2);return g}),chrome,x,y,z);const f=new THREE.Mesh(flameG,flM);f.position.set(x-.16,y,z);f.visible=false;body.add(f);flames.push(f)};
 exhaust(-2.36,.5,0);
 const ENG=[[-1.0,1.14,0],[-.75,.66,1.0],[-.75,.66,-1.0]];
 for(let k=1;k<Math.min(4,+CU.engines||1);k++){const [x,y,z]=ENG[k-1];
  add(cg('emod',()=>loft([{x:.45,y:0,w:.03,h:.03},{x:.35,y:0,w:.14,h:.13,p:2.6},{x:-.3,y:0,w:.17,h:.15,p:3},{x:-.55,y:0,w:.1,h:.09},{x:-.62,y:0,w:.02,h:.02}],14)),paint,x,y,z);
  const ib=add(cg('eint',()=>{const g=new THREE.CylinderGeometry(.09,.12,.14,14,1,true);g.rotateZ(Math.PI/2);return g}),chrome,x+.46,y,z);
  exhaust(x-.68,y+.05,z+.06);exhaust(x-.68,y+.05,z-.06)}
 for(let k=0;k<Math.min(3,+CU.turbos||0);k++){for(const z of [.24,-.24]){const tb=add(cg('turbo',()=>new THREE.TorusGeometry(.085,.04,8,16)),chrome,-.45-k*.38,.9,z);tb.rotation.y=Math.PI/2}}
 const batM=new THREE.MeshStandardMaterial({color:0x103040,emissive:0x3ee0d0,emissiveIntensity:1.4});
 for(let k=0;k<Math.min(3,+CU.batt||1);k++)for(const z of [.6,-.6])add(cg('bat',()=>new THREE.BoxGeometry(.28,.03,.06)),batM,.1-k*.34,.63,z,false);
 if(CU.glow&&CU.glow!=='off'){const gt=cg('glowT',()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,4,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)});
  const gp=new THREE.Mesh(cg('glowP',()=>new THREE.PlaneGeometry(6,2.8)),new THREE.MeshBasicMaterial({map:gt,color:CU.glow,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));gp.rotation.x=-Math.PI/2;gp.position.set(-.2,.03,0);car.add(gp)}
 car.userData={wheels,drs,rl:rlM,comp:null,head,flames,flame(v){for(const f of flames){f.visible=v>.05&&CU.flames!==0&&CU.flames!=='0';if(f.visible){f.scale.set(.5+v*1.2+Math.random()*.4,1+Math.random()*.3,1+Math.random()*.3);f.material.color.setHSL(.07+Math.random()*.04,1,.55)}}},setBrake(v){discM.emissiveIntensity=v*2.6},
  setCompound(col){if(car.userData.comp!==col){compM.color.set(col);car.userData.comp=col}}};
 if(opt.ghost){const gm=new THREE.MeshBasicMaterial({color:t.c,transparent:true,opacity:.3,depthWrite:false});car.traverse(o=>{if(o.isMesh){o.material=gm;o.castShadow=false}})}
 return car};
})();
