/* Apex GP — lightweight GPU point particles (smoke, spray, sparks, confetti, fireworks) */
(function(){
const A=window.AGP=window.AGP||{};
A.Particles=function(scene,max,additive){
 const pos=new Float32Array(max*3),col=new Float32Array(max*3),size=new Float32Array(max),alpha=new Float32Array(max);
 const vel=new Float32Array(max*3),life=new Float32Array(max),ml=new Float32Array(max),s0=new Float32Array(max),s1=new Float32Array(max),a0=new Float32Array(max),grav=new Float32Array(max),drag=new Float32Array(max);
 const g=new THREE.BufferGeometry();
 const at=(n,arr,k)=>{const b=new THREE.BufferAttribute(arr,k);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,b);return b};
 const aP=at('position',pos,3),aC=at('pcol',col,3),aS=at('psize',size,1),aA=at('palpha',alpha,1);
 const mat=new THREE.ShaderMaterial({uniforms:{uScale:{value:500}},
  vertexShader:'attribute vec3 pcol;attribute float psize;attribute float palpha;varying vec3 vC;varying float vA;uniform float uScale;void main(){vC=pcol;vA=palpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=min(256.0,psize*uScale/max(0.1,-mv.z));gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying vec3 vC;varying float vA;void main(){vec2 d=gl_PointCoord-0.5;float r=length(d);if(r>0.5||vA<0.004)discard;gl_FragColor=vec4(vC,vA*smoothstep(0.5,0.12,r));}',
  transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending});
 const pts=new THREE.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=2;scene.add(pts);
 let head=0,live=0;
 function spawn(x,y,z,vx,vy,vz,lf,sa,sb,r,gg,b,a,gr,dr){const i=head;head=(head+1)%max;const o=i*3;
  pos[o]=x;pos[o+1]=y;pos[o+2]=z;vel[o]=vx;vel[o+1]=vy;vel[o+2]=vz;col[o]=r;col[o+1]=gg;col[o+2]=b;
  life[i]=lf;ml[i]=lf;s0[i]=sa;s1[i]=sb;a0[i]=a;grav[i]=gr||0;drag[i]=dr||0;size[i]=sa;alpha[i]=0;live=max}
 function update(dt,scale){mat.uniforms.uScale.value=scale;if(!live)return;let any=0;
  for(let i=0;i<max;i++){if(life[i]<=0){if(alpha[i]){alpha[i]=0}continue}any=1;
   life[i]-=dt;const t=1-life[i]/ml[i],o=i*3,k=Math.max(0,1-drag[i]*dt);
   vel[o]*=k;vel[o+1]=vel[o+1]*k+grav[i]*dt;vel[o+2]*=k;pos[o]+=vel[o]*dt;pos[o+1]+=vel[o+1]*dt;pos[o+2]+=vel[o+2]*dt;
   if(pos[o+1]<.03&&grav[i]<0){pos[o+1]=.03;vel[o+1]*=-.25;vel[o]*=.5;vel[o+2]*=.5}
   size[i]=s0[i]+(s1[i]-s0[i])*t;alpha[i]=life[i]>0?a0[i]*(1-t)*(t<.08?t/.08:1):0}
  if(!any)live=0;aP.needsUpdate=aC.needsUpdate=aS.needsUpdate=aA.needsUpdate=true}
 function clear(){life.fill(0);alpha.fill(0);aA.needsUpdate=true}
 return{spawn,update,clear}};
})();
