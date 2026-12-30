// The orb itself: shapes, colours, movement and drawing. Runs fully offline.
(function(){
const S=window.innerWidth,DP=window.devicePixelRatio||1,OUT=Math.round(S*DP),
 // One master picture for every size, shrunk evenly like a vector, so line thickness keeps the same ratio
 MASTER=Math.max(720,OUT*2),TAPS=Math.ceil(MASTER/OUT),D=MASTER/S,LINE=1;
const rn=new THREE.WebGLRenderer({alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'high-performance'});
rn.setPixelRatio(DP);rn.setSize(S,S,false);rn.setClearColor(0,0);document.body.appendChild(rn.domElement);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,sin=Math.sin,cos=Math.cos,fr=x=>x-Math.floor(x),bump=(x,c,w)=>Math.exp(-(((x-c)/w)**2)),cl=x=>Math.max(0,Math.min(1,x));
let seed=7;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.1,30);cam.position.z=5.9;
const pet=new THREE.Group(),coreG=new THREE.Group(),parts=[];sc.add(pet);pet.add(coreG);
const grp=p=>{const g=new THREE.Group();(p||pet).add(g);return g};
const arr=()=>({value:new Array(9).fill(0)}),u=v=>({value:v});
const U={t:u(0),T:u(0),tr:u(1),spread:u(0),glow:u(1),wave:u(9),rb:u(0),jab:u(0),ext:u(0),lid:u(0),bw:u(9),w:arr(),wA:arr(),wB:arr(),mA:u(V()),mB:u(V()),hA:u(V()),hB:u(V()),mid:u(V()),hot:u(V()),Pm:u(pet.matrixWorld),uC:u(V()),uS:u(.34),bk:u(0),uK:u(LINE)};
const vs=`attribute vec2 aS;uniform float t,T,tr,spread,wave,dfm,jab,ext,lid,cr,uS,bk,uK;uniform vec3 uC;uniform float wA[9];uniform float wB[9];uniform mat4 G,Pm;varying vec3 vN,vP,vW;varying vec2 vS;varying float vZ,vE,vL;
float sp(vec3 d,vec3 v,float i){float s=max(0.,1.-acos(min(abs(dot(d,v)),1.))/.5);return pow(s,1.7)*(.85+.6*jab+.25*sin(T*9.+i*2.4));}
vec3 F(vec3 c,float w[9]){float r=length(c);vec3 d=c/r;float a=atan(d.y,d.x),q=1.-d.z*d.z;vec3 o=vec3(0.);
if(w[0]>.001)o+=w[0]*d*(1.+.045*sin(d.y*5.-T*2.2)+.025*sin(d.x*5.+d.z*4.+T*1.7));
if(w[1]>.001)o+=w[1]*d*vec3(1.,1.,.75)*(.86+(.3+.1*sin(T*9.2))*q*pow(abs(cos(a*4.+T*.9)),.8));
if(w[2]>.001)o+=w[2]*vec3(d.x*1.12,.95*d.y+.95*pow(abs(d.x)+.0001,.9)-.38,d.z*.6);
if(w[3]>.001){float s=5.*a/6.28318-.75;o+=w[3]*d*vec3(1.,1.,.6)*(.6+(.85+.35*sin(T*11.+floor(s+.5)*2.5))*q*pow(1.-2.*abs(fract(s)-.5),1.35));}
if(w[4]>.001){float g=.8506508,h=.5257311;o+=w[4]*d*(.72+.04*sin(T*30.)+sp(d,vec3(h,g,0.),0.)+sp(d,vec3(-h,g,0.),1.)+sp(d,vec3(0.,h,g),2.)+sp(d,vec3(0.,-h,g),3.)+sp(d,vec3(g,0.,h),4.)+sp(d,vec3(g,0.,-h),5.));}
if(w[5]>.001){float k=pow(max(.5*(1.-d.y),0.),.62)*(1.3+.07*sin(T*1.7+d.y*4.));o+=w[5]*vec3(d.x*k+.1*sin(T*1.3)*(d.y+1.),d.y*1.22+.12,d.z*k);}
if(w[6]>.001)o+=w[6]*d/max(abs(d.x),max(abs(d.y),abs(d.z)))*.74;
if(w[7]>.001){float z=max(d.z,0.);o+=w[7]*vec3(d.xy*(.9-.38*z*ext)*(1.+.06*sin(d.z*9.-T*7.)),d.z*(1.+1.05*z*ext));}
if(w[8]>.001){vec3 m=vec3(d.x<0.?d.x*1.1:-d.x*.5,d.y*1.1,d.z*.5);m.x+=.45;o+=w[8]*vec3(m.x*.91-m.y*.41,m.x*.41+m.y*.91,m.z);}
return o*r;}
void main(){mat4 I=G*instanceMatrix;vec3 c=(I*vec4(0.,0.,0.,1.)).xyz,o=(I*vec4(position,1.)).xyz-c,d=normalize(c);
if(cr>.5&&length(c)>.8&&d.z>0.){float th=acos(d.z),h=mix(th,max(0.,(th-.62)*1.65),bk),g=atan(d.y,d.x)+bk*(1.57-h)*.9;d=vec3(sin(h)*cos(g),sin(h)*sin(g),cos(h));c=d*length(c);}
float rnd=fract(aS.x*7.3),l=clamp((tr-(.5-.5*d.y)*.36-rnd*.2)/.44,0.,1.),b=l-1.,e=1.+2.7*b*b*b+1.7*b*b,arc=sin(3.14159*l)*mix(.3,1.,dfm);
vec3 f=mix(c,mix(F(c,wA),F(c,wB),e),dfm);
float an=arc*(1.2+1.6*rnd),ca=cos(an),sa=sin(an);f.xz=mat2(ca,-sa,sa,ca)*f.xz;
f+=d*arc*(.12+.75*rnd*rnd);
float k=.5+.5*sin(aS.x*40.+T*2.6),wv=exp(-pow((c.z+1.6-wave*2.6)*2.4,2.));
vec3 p=f+o*mix(uK,1.,cr*.8)*(1.+arc*.6)+d*(spread*(.25+k)*rnd+wv*.3);
p.y+=lid*wB[6]*smoothstep(.6,.7,f.y);
mat3 m=mat3(I);vec3 n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
vE=l;vP=p;vN=n;vS=aS;vS.y+=wv*1.3+arc*.22;vL=(mat3(viewMatrix)*mat3(Pm)*p).z;if(cr>.5)p=uC+p*uS;vec4 mv=viewMatrix*Pm*vec4(p,1.);vZ=-mv.z;vW=normalize(mat3(viewMatrix)*mat3(Pm)*n);gl_Position=projectionMatrix*mv;}`;
const fs=`uniform float t,T,glow,rb,bw,cr;uniform float w[9];uniform vec3 mA,mB,hA,hB,uC;varying vec3 vN,vP,vW;varying vec2 vS;varying float vZ,vE,vL;
float band(float x){return exp(-pow((fract(x)-.5)*7.,2.));}
void main(){vec3 e=vP-uC;float r=length(e),core=max(dot(vN,-e/r),0.),side=1.-abs(dot(vN,e/r)),a=atan(vP.y,vP.x);
vec3 rn=.5+.5*cos(a+T*2.4+vec3(0.,2.1,4.2)),M=mix(mix(mA,mB,vE),rn*rn,rb),H=mix(mix(hA,hB,vE),mix(rn,vec3(1.),.45),rb);
float key=max(dot(vW,normalize(vec3(-.5,.8,.6))),0.);
if(cr>.5){float q=length(vP),n=max(dot(vN,-vP/q),0.),s=pow(max(dot(vW,normalize(vec3(-.35,.55,.75))),0.),14.);
vec3 k=M*(.04+key*.75)+H*s*.6+(M+H*.6)*n*glow*.8+mix(M,H,clamp(vS.y-.4,0.,1.))*vS.y*(.7+.3*sin(t*(1.+vS.x*3.)+vS.x*60.))*glow;
gl_FragColor=vec4(k*mix(.12,1.2,smoothstep(-.5,.95,vL)),1.);return;}
vec3 c=M*(.042+key*.26);
c+=(M*.9+H*.35*core)*core*glow*1.1/(.35+r*r)+M*side*glow*.5/(.4+r*r);
c+=mix(M,H,clamp(vS.y-.6,0.,1.))*vS.y*(.65+.35*sin(t*(1.+vS.x*3.)+vS.x*60.))*glow;
float L=w[0]*band(T*.32-vP.y*.35)+w[1]*band(T*1.4-r*.7)*.7+w[2]*1.8*exp(-pow((r-bw*2.6)*3.6,2.))+w[3]*band(a*.4775-T*1.6)*1.1
+w[4]*step(.84,fract(sin(floor(T*15.)+vS.x*91.)*437.))*1.6+w[5]*band(T*.35+vP.y*.45)*.9+w[6]*(.5+.5*sin(T*21.))*.35+w[7]*1.8*exp(-pow((vP.y-sin(T*2.6)*1.1)*7.,2.))+w[8]*(.5+.5*sin(T*1.1))*.5;
c+=mix(M,H,.25)*L*glow*.3;c*=mix(.38,1.,smoothstep(-.75,.45,vL));
gl_FragColor=vec4(c*mix(.45,1.35,smoothstep(7.4,4.9,vZ)),1.);}`;
function bars(list,parent,k=0,cr=0){const G=u(cr?parent.matrix:new THREE.Matrix4());if(!cr)parts.push([parent,G]);
 const g=new THREE.BoxGeometry(1,1,1),a=new Float32Array(list.length*2),m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({uniforms:{...U,G,dfm:u(k),cr:u(cr)},vertexShader:vs,fragmentShader:fs}),list.length),M=new THREE.Matrix4(),X=V(),Y=V(),Z=V();
 list.forEach((b,i)=>{Z.copy(b.n).normalize();X.copy(b.x).addScaledVector(Z,-b.x.dot(Z)).normalize();Y.crossVectors(Z,X);M.makeBasis(X.clone().multiplyScalar(b.s[0]),Y.clone().multiplyScalar(b.s[1]),Z.clone().multiplyScalar(b.s[2]));M.setPosition(b.p);m.setMatrixAt(i,M);a[i*2]=R();a[i*2+1]=b.e||0});
 g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,2));m.frustumCulled=false;parent.add(m)}
const noise=p=>sin(p.x*4.1+1)*sin(p.y*4.7+2)*sin(p.z*4.3)+.5*sin(p.x*9+p.y*7)*sin(p.z*8+p.y*3);
const shell=grp(),inner=grp(),r1=grp(),r2=grp(),cage=grp(),lens=[0,1,2].map(()=>grp(coreG));
{const l=[];for(let i=1;i<74;i++){const th=i/74*Math.PI,z=cos(th),q=sin(th);if(z>.7+.08*sin(i*2.3))continue;const n=Math.round(q*118);
 for(let j=0;j<n;j++){const a=j/n*TAU,d=V(cos(a)*q,sin(a)*q,z),k=noise(d);if(k<-.12||R()<.16)continue;
  const h=.012+Math.max(0,k)*.085*R()+(R()<.035?.13*R():0),al=R()<.72,t=V(-sin(a),cos(a),0);
  l.push({p:d.clone().multiplyScalar(1.04+h/2),n:d,x:al?t:V().crossVectors(d,t),s:[al?.022+R()*R()*.085:.03+R()*.03,.005+R()*R()*.017,h],e:R()<.42?.35+R()*R()*1.5:.05})}}bars(l,shell,1)}
{const l=[];for(let i=0;i<1134;i++){const ray=i>=1100,z=R()*1.6-1,a=R()*TAU,q=Math.sqrt(1-z*z),d=V(cos(a)*q,sin(a)*q,z);if(!ray&&noise(d.clone().multiplyScalar(1.7))<0)continue;
 l.push({p:d.clone().multiplyScalar(ray?.7:.8),n:d,x:V(-sin(a),cos(a),0),s:ray?[.0045,.0045,.5]:[.03+R()*.13,.0045,.006],e:ray?.6:R()<.5?.8:.25})}bars(l,inner,1)}
function ring(parent,r,a0,a1,step,w,teeth,e){const l=[];for(let a=a0;a<a1;a+=step){const d=V(cos(a),sin(a),0),t=V(-sin(a),cos(a),0),at=k=>d.clone().multiplyScalar(k);
 for(const s of[-1,1])l.push({p:at(r).add(V(0,0,s*w)),n:d,x:t,s:[step*r*.86,.007,.016],e:R()<.25?e:.08});
 if(R()<teeth)l.push({p:at(r),n:d,x:t,s:[.007,w*2,.009],e:R()<.35?e*1.2:.05});
 if(R()<teeth*.35)l.push({p:at(r+.06),n:d,x:t,s:[.009,.012,.12],e:R()<.6?e:.1})}bars(l,parent)}
ring(r1,1.36,.2,4.9,.034,.075,.75,1);ring(r2,1.55,1.2,4.4,.03,.03,.45,.8);ring(r2,1.55,5,5.9,.03,.03,.45,.8);
[[.56,.5],[.64,.7],[.72,.88]].forEach(([r,z],i)=>{const l=[],n=[44,64,88][i];for(let j=0;j<n;j++){const a=j/n*TAU,d=V(cos(a),sin(a),0),t=V(-sin(a),cos(a),0);
 if(j%[11,16,22][i])l.push({p:d.clone().multiplyScalar(r).setZ(z),n:d,x:t,s:[TAU*r/n*.72,.035,.022],e:j%[5,4,6][i]?.06:1});
 if(j%2)l.push({p:d.clone().multiplyScalar(r+.055).setZ(z),n:d,x:t,s:[.007,.012,.075],e:.45})}bars(l,lens[i])});
{const l=[],h=.8;for(let k=0;k<3;k++)for(const a of[-h,h])for(const b of[-h,h])for(let i=0;i<22;i++){if(i%7===3)continue;const p=V(),n=V(),x=V();p.setComponent(k,-h+(i+.5)/11*h);p.setComponent((k+1)%3,a);p.setComponent((k+2)%3,b);n.setComponent((k+1)%3,Math.sign(a));x.setComponent(k,1);l.push({p,n,x,s:[.062,.03,.03],e:.7+R()*.8})}bars(l,cage)}
const cO=grp(coreG),cI=grp(coreG);
{const l=[],h=[];for(let i=1;i<24;i++){const th=i/24*Math.PI,z=cos(th),q=sin(th);if(th<.62)continue;const n=Math.round(q*34);
 for(let j=0;j<n;j++){const a=(j+i%2*.5)/n*TAU,d=V(cos(a)*q,sin(a)*q,z),k=noise(d.clone().multiplyScalar(1.3));if(R()<.14)continue;
  const e=.05+Math.max(0,k)*.2*R()+(R()<.07?.25*R():0),x=V(-sin(a),cos(a),0);l.push({p:d.clone().multiplyScalar(.94+e/2),n:d,x:R()<.75?x:V().crossVectors(d,x),s:[.09+R()*.13,.035+R()*.07,e],e:R()<.22?.5+R()*.8:.03})}}bars(l,cO,1,1);
 for(let i=0;i<190;i++){const z=1-2*(i+.5)/190,a=i*2.39996,q=Math.sqrt(1-z*z),d=V(cos(a)*q,sin(a)*q,z),e=.1+R()*.22;h.push({p:d.clone().multiplyScalar(.4+e/2),n:d,x:V(-sin(a),cos(a),0),s:[.05+R()*.05,.03+R()*.04,e],e:.7+R()*.9})}bars(h,cI,1,1)}
const tubes=[];for(let i=0;i<3;i++){const pts=[],r=.56+i*.06,k=2+i%3;for(let j=0;j<60;j++){const a=j/60*TAU;pts.push(V(cos(a)*r*(1+.1*sin(a*k)),sin(a)*r,.07*sin(a*k+i)))}
 const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),140,.0045+.002*(i%3),6,true),new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.set(R()*3,R()*3,0);m.userData=[R()-.5,R()-.5];coreG.add(m);tubes.push(m)}
const at=document.createElement('canvas');at.width=384;at.height=64;{const x=at.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
 const g=x.createRadialGradient(32,32,0,32,32,26);g.addColorStop(0,'#fff');g.addColorStop(.4,'#fff9');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle='#fff';
 x.beginPath();for(let i=0;i<8;i++){const a=i*TAU/8,r=i%2?6:28;x.lineTo(96+cos(a)*r,32+sin(a)*r)}x.fill();
 x.beginPath();x.moveTo(160,56);x.bezierCurveTo(124,30,136,6,150,10);x.quadraticCurveTo(158,12,160,20);x.quadraticCurveTo(162,12,170,10);x.bezierCurveTo(184,6,196,30,160,56);x.fill();
 x.beginPath();x.moveTo(224,6);x.bezierCurveTo(230,24,242,32,240,42);x.arc(224,42,16,0,Math.PI);x.bezierCurveTo(206,32,218,24,224,6);x.fill();
 x.font='bold 50px sans-serif';x.fillText('z',288,30);x.fillText('?',352,34)}
const N=300,pp=new Float32Array(N*3),pc=new Float32Array(N*3),pa=new Float32Array(N*3),Q=Array.from({length:N},()=>({l:0}));let qi=0;
const pg=new THREE.BufferGeometry();[['position',pp],['col',pc],['a',pa]].forEach(([n,a])=>pg.setAttribute(n,new THREE.BufferAttribute(a,3)));
const pts=new THREE.Points(pg,new THREE.ShaderMaterial({uniforms:{m:u(new THREE.CanvasTexture(at)),k:u(S*D*1.54)},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`attribute vec3 col,a;uniform float k;varying vec3 c;varying vec2 q;void main(){c=col;q=a.yz;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=a.x*k/-m.z;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`uniform sampler2D m;varying vec3 c;varying vec2 q;void main(){vec2 p=gl_PointCoord;gl_FragColor=vec4(c,texture2D(m,vec2((p.x+q.x)/6.,1.-p.y)).a*q.y);}`}));pts.frustumCulled=false;sc.add(pts);
const tc=new THREE.Color();
function emit(kind,n,f){while(n-->0){const o=Q[qi++%N];Object.assign(o,{k:kind,p:V(),v:V(),g:0,dr:0,m:1,s:.1,sw:0,hue:-1,gr:0},f(R()*TAU));o.l=o.m}}
const base={sp:1,sz:1,gl:1,sd:.03,op:0,ln:1,rg:1,rb:0,cs:1,cx:0,cy:0,ty:0,tp:.08,sw:.35},E=(i,mid,hot,o)=>({...base,...o,mid,hot,i});
const M={Calm:E(0,[.03,.32,.95],[.55,.9,1],{sz:.98}),
Happy:E(1,[1,.5,.02],[1,.93,.5],{sp:2.4,sz:.84,rg:.95,sw:.2}),
Love:E(2,[1,.06,.34],[1,.68,.82],{sp:1.3,sz:.9,gl:1.05,rg:1.05,ln:.7,cs:.9,sw:.3}),
Excited:E(3,[.5,.5,.6],[1,1,1],{sp:4.5,sz:.76,gl:1.05,sd:.12,rb:1,ln:.8,sw:.5}),
Angry:E(4,[1,.025,.015],[1,.5,.2],{sp:4,sz:.76,gl:1.25,sd:.04,rg:.95,cs:1.15,sw:.15}),
Sad:E(5,[.05,.1,.5],[.35,.5,.95],{sp:.4,sz:.86,sd:0,rg:.72,ln:.75,cs:.8,cy:-.3,tp:.3,sw:.3}),
Scared:E(6,[.42,.09,1],[.86,.72,1],{sp:3,sz:.8,sd:0,rg:0,ln:0,cs:.7,ty:.6,tp:.42,sw:0}),
Curious:E(7,[0,.75,.36],[.65,1,.8],{sp:1.8,sz:.86,op:.4,rg:.95,tp:.1,sw:0}),
Sleepy:E(8,[.3,.32,.62],[.85,.88,1],{sp:.25,gl:.55,sd:0,rg:0,ln:0,cs:.62,cx:.22,cy:.1,sw:.15})};
const names=Object.keys(M),NUM=Object.keys(base),W=U.w.value,A=U.wA.value,B=U.wB.value,vel={},SPR={sz:1,cs:1,op:1,ln:1,rg:1};
let mood='Calm',lean=[0,0],vel2=[0,0],ph=3,wave=9,last=0,yaw=.3,pit=.1,vy=0,vp=0,want=[0,0],look=[0,0],drag=null,moved=0,spin=0,spinT=0,roll=0,hopN=0,beatN=0,twN=0,acc=0,pokes=[],now=0;const IM=new THREE.Matrix4();
const c={...M.Calm,mid:[...M.Calm.mid],hot:[...M.Calm.hot]};W[0]=A[0]=B[0]=1;[U.mA,U.mB].forEach(x=>x.value.set(...M.Calm.mid));[U.hA,U.hB].forEach(x=>x.value.set(...M.Calm.hot));
function go(k){if(k===mood)return;const q=cl(U.tr.value);for(let i=0;i<9;i++){A[i]+=(B[i]-A[i])*q;B[i]=i===M[k].i?1:0}
 U.mA.value.lerp(U.mB.value,q);U.hA.value.lerp(U.hB.value,q);U.mB.value.set(...M[k].mid);U.hB.value.set(...M[k].hot);U.tr.value=0;mood=k;spinT+=TAU;acc=0;
 emit(0,46,a=>{const z=R()*2-1,q=Math.sqrt(1-z*z),d=V(cos(a)*q,sin(a)*q,z);return{p:d.clone().multiplyScalar(.7),v:d.multiplyScalar(1.6+R()*2.4),dr:2.2,m:.7+R()*.6,s:.05+R()*.06}});}
const past={};let held=[],tears=0;
const flow=(dt,rate,f)=>{acc+=dt*rate;while(acc>1){acc--;f()}};
function frame(dt,t,skip){now=t;const m=M[mood],q=1-Math.exp(-dt*4.5);U.T.value=t;U.tr.value=Math.min(1,U.tr.value+dt/1.15);
 NUM.forEach(k=>{if(SPR[k]){vel[k]=(vel[k]||0)+((m[k]-c[k])*90-(vel[k]||0)*9)*dt;c[k]+=vel[k]*dt}else c[k]+=(m[k]-c[k])*q});
 for(let i=0;i<9;i++)W[i]+=((i===m.i?1:0)-W[i])*q;for(let i=0;i<3;i++){c.mid[i]+=(m.mid[i]-c.mid[i])*q;c.hot[i]+=(m.hot[i]-c.hot[i])*q}
 ph+=dt*c.sp;wave+=dt*1.5;
 const hu=fr(t/.68),hn=Math.floor(t/.68),hop=4*hu*(1-hu),land=bump(Math.min(hu,1-hu),0,.11);
 const bt=fr(t/1.05),bn=Math.floor(t/1.05),beat=bump(bt,.1,.06)+.65*bump(bt,.32,.07);U.bw.value=bt*1.05;
 const au=fr(t/1.5),lunge=bump(au,.3,.1)+(au>.3?.35*Math.exp(-(au-.3)*9):0),wind=bump(au,.12,.08),su=fr(t/2.6),st=Math.exp(-su*9),peek=bump(su,.62,.13),cu=fr(t/.95),cn=Math.floor(t/.95);
 U.jab.value=lunge;U.ext.value=.35+.75*bump(cu,.62,.22);U.lid.value=peek*.5;
 if(mood==='Happy'&&hn!==hopN){emit(1,16,a=>({p:V(cos(a)*.6,-1,sin(a)*.4),v:V(cos(a)*1.7,1.6+R()*2,sin(a)),g:-4.5,m:.8+R()*.4,s:.09+R()*.1}));if(hn%3===2)spinT+=TAU}hopN=hn;
 if(mood==='Love'&&bn!==beatN){emit(2,7,a=>({p:V(cos(a)*.9,.1+R()*.5,.5),v:V(cos(a)*.35,.7+R()*.6,.2),m:1.7,s:.12+R()*.14,sw:.5}));if(bn%4===3)spinT+=TAU}beatN=bn;
 if(U.tr.value>.6)({Calm:()=>flow(dt,9,()=>emit(0,1,a=>({p:V(cos(a)*1.35,-.9+R()*.8,sin(a)),v:V(0,.35+R()*.3,0),m:2.4,s:.035+R()*.04,sw:.3}))),
 Excited:()=>flow(dt,60,()=>emit(1,1,a=>({p:V(cos(a)*.9,sin(a)*.9,0),v:V(cos(a)*2.6-sin(a)*1.6,sin(a)*2.6+cos(a)*1.6,R()-.5),dr:1.5,m:.9,s:.06+R()*.1,hue:fr(t*.5+a/TAU)}))),
 Angry:()=>flow(dt,55,()=>emit(0,1,a=>({p:V(cos(a)*1.1*R(),-.7+R(),.4*sin(a)),v:V(cos(a)*.5,1.4+R()*1.6,.2),m:.9,s:.04+R()*.06,sw:.8}))),
 Sad:()=>flow(dt,5,()=>++tears&&emit(3,1,a=>({p:V(cos(a)*.65,-.55,.7*Math.abs(sin(a))),v:V(0,-.1,0),g:-2.4,m:1.15,s:.12+R()*.06}))),
 Scared:()=>flow(dt,5,()=>emit(3,1,a=>{const x=R()<.5?-1:1;return{p:V(x*.75,.7,.3),v:V(x*(.8+R()*.6),1.1+R()*.6,0),g:-4,m:.8,s:.09}})),
 Curious:()=>flow(dt,1.5,()=>emit(5,1,a=>({p:V(cos(a)*.7,1.05,.2),v:V(cos(a)*.15,.4,0),m:1.5,s:.26,sw:.3,gr:.5}))),
 Sleepy:()=>flow(dt,1.3,()=>emit(4,1,a=>({p:V(.35,.45,.3),v:V(.28,.42,0),m:2.8,s:.2,sw:.5,gr:1.6})))}[mood]||(()=>{}))();
 if(!drag){yaw+=vy*dt;pit+=vp*dt;vy*=Math.exp(-dt*1.8);vp*=Math.exp(-dt*1.8);const ct=[-.95,.8,-.25,.95,-.6,.3][cn%6],k=1-Math.exp(-dt*(2.4+W[7]*9+W[6]*8));
  yaw+=(c.ty+c.sw*sin(t*1.1)+W[7]*ct+W[6]*.32*Math.sign(sin(t*4))-yaw)*k;pit+=(c.tp+.1*sin(t*.7)+W[7]*[.3,-.25,.1][cn%3]-pit)*k}
 for(let i=0;i<2;i++)lean[i]+=(vel2[i]-lean[i])*Math.min(1,dt*7);for(let i=0;i<2;i++)look[i]+=(want[i]-look[i])*Math.min(1,dt*5);
 spin+=(spinT-spin)*(1-Math.exp(-dt*5.5));roll+=dt*2.6*W[3];if(W[3]<.5)roll+=(Math.round(roll/TAU)*TAU-roll)*(1-Math.exp(-dt*5));
 const sh=W[4]*(.014+.06*lunge)+W[6]*(.014+.05*st);
 pet.position.set(sh*sin(t*61)+W[0]*.13*sin(t*.8)+W[3]*.3*sin(t*2.5)+W[5]*.12*sin(t*.9),W[0]*.12*sin(t*1.6)+W[1]*(hop*.62-.4)+W[2]*.07*sin(t*1.5)+W[3]*.2*sin(t*5)-W[5]*(.12+.06*sin(t*1.65))-W[6]*(.12-.1*st)+W[8]*.1*sin(t*1.1)+sh*cos(t*73),W[4]*(lunge*.75-wind*.6)-W[6]*st*.8);
 pet.rotation.set(pit+lean[1]*.5+look[1]*.55-W[4]*wind*.35+W[4]*lunge*.2,yaw+spin+look[0]*.7,roll-lean[0]*.7+W[1]*.2*sin(t*4.62)+W[2]*.1*sin(t*2.99)+W[7]*.3*Math.sign(sin(t*3.3))*U.ext.value+W[8]*.17*sin(t*.8)+W[5]*.07*sin(t*.9));
 const z=c.sz*(1+.015*sin(t*1.9)+W[2]*beat*.17+W[8]*.06*sin(t*1.1)-W[6]*st*.25-W[4]*wind*.12+W[5]*.04*sin(t*1.65)+W[0]*.025*sin(t*1.6)),sq=W[1]*(land*.24-hop*.07);
 pet.scale.set(z*(1+sq*.7),z*(1-sq),z*(1+sq*.7));
 coreG.position.set(c.cx,c.cy,0);U.uC.value.copy(coreG.position);
 shell.rotation.z=ph*.12;inner.rotation.set(ph*.09,ph*.14,-ph*.1);const s5=W[5];
 r1.rotation.set(1.15+.3*sin(ph*.4)+s5*.35,.35*(1-s5),ph*.6);r2.rotation.set(.5+s5*.95+.25*sin(ph*.31),(1+.4*sin(ph*.27))*(1-s5),-ph*.45);r1.position.y=r2.position.y=-s5*.75;
 const rg=Math.max(.001,c.rg);r1.scale.setScalar(rg*(1+W[2]*beat*.12));r2.scale.setScalar(rg);cage.scale.setScalar(Math.max(.001,W[6]));
 lens.forEach((l,i)=>{l.rotation.z=ph*[.8,-.55,.35][i];l.position.z=(c.op*U.ext.value*1.3)*(i+1)*.32;l.scale.setScalar(Math.max(.001,c.ln))});
 tubes.forEach((m,i)=>{m.rotation.x+=dt*c.sp*m.userData[0]*2.6;m.rotation.y+=dt*c.sp*m.userData[1]*2.6;m.material.opacity=.85*Math.min(1,c.gl);const a=[.45,0,.2][i%3];m.material.color.setRGB(...[0,1,2].map(j=>c.mid[j]*(1-a)+c.hot[j]*a));if(c.rb>.01)m.material.color.lerp(tc.setHSL(fr(i/7+t*.4),1,.6),c.rb);m.scale.setScalar(Math.min(1,.3+c.cs*.7))});
 const bu=fr(t/3.4),shut=Math.min(1,bump(bu,.4,.035)+bump(bu,.5,.035)+W[8]*.8+W[4]*.35),cz=c.cs*(.85+.15*c.gl+.04*sin(t*3)+W[2]*beat*.35+W[4]*lunge*.3+W[6]*peek*.25);
 U.uS.value=.46*cz;U.bk.value=shut;cO.rotation.z=ph*.25;cI.rotation.set(ph*.5,ph*.37,ph*.2);
 const fl=U.tr.value;U.t.value=ph;U.spread.value=c.sd;U.glow.value=c.gl*(1+W[2]*beat*.45+W[4]*lunge*.4)*(1-.45*sin(Math.PI*fl));U.wave.value=wave;U.rb.value=c.rb;U.mid.value.set(...c.mid);U.hot.value.set(...c.hot);bl.strength=.3+.35*c.gl;
 Q.forEach((o,i)=>{if(o.l<=0){pa[i*3]=0;pa[i*3+2]=0;return}o.l-=dt;const f=cl(o.l/o.m),g=1-f;o.v.y+=o.g*dt;o.v.multiplyScalar(Math.exp(-o.dr*dt));o.p.addScaledVector(o.v,dt);
  pp.set([o.p.x+o.sw*.25*sin(t*2.6+i),o.p.y,o.p.z],i*3);if(o.hue>=0)tc.setHSL(o.hue,1,.6);else tc.setRGB(...c.mid.map((v,j)=>v*.45+c.hot[j]*.55));pc.set([tc.r,tc.g,tc.b],i*3);pa.set([o.s*(1+o.gr*g)*Math.min(1,g*7),o.k,Math.min(1,f*2.5)],i*3)});
 ['position','col','a'].forEach(n=>pg.attributes[n].needsUpdate=true);
 // Tell the sound what the body is doing at this very moment
 const hit=[],was=(k,v)=>{const o=past[k];past[k]=v;return o!==undefined&&o!==v},pp0=pet.position;
 if(was('mood',mood))hit.push(['morph',1]);if(was('hn',hn)&&mood==='Happy')hit.push(['land',.8]);if(was('au',au>.3)&&au>.3&&mood==='Angry')hit.push(['jab',.9]);if(was('su',Math.floor(t/2.6))&&mood==='Scared')hit.push(['jump',.8]);
 if(was('cn',cn)&&mood==='Curious')hit.push(['turn',.8]);if(was('shut',shut>.5)&&shut>.5&&mood!=='Angry'&&mood!=='Sleepy')hit.push(['blink',.6]);if(was('tear',tears>>2)&&mood==='Sad')hit.push(['drip',.6]);
 const yv=Math.abs(yaw-(past.yaw||yaw))/Math.max(dt,.001);past.yaw=yaw;held.push(...hit);
 const body={mood,stay:!!state.stay,x:pp0.x,y:pp0.y,vx:vel2[0],hop,beat:Math.min(1,beat),lunge:Math.min(1,lunge),wind,st,peek,ext:Math.max(0,Math.min(1,(U.ext.value-.35)/.75)),turn:Math.min(1,yv/4),breath:.5+.5*sin(t*1.1),swirl:sin(Math.PI*fl),spin:Math.min(1,Math.abs(spinT-spin)/4),speed:Math.min(1,Math.hypot(vel2[0],vel2[1])),hits:held};
 if(window.onBody)window.onBody(body,t);
 if(skip)return;held=[];window.orbSound.move(body);pet.updateMatrixWorld(true);IM.copy(pet.matrixWorld).invert();parts.forEach(([g,G])=>G.value.multiplyMatrices(IM,g.matrixWorld));draw()}

// Drawing: sharp picture + glow, with see-through edges so it sits on the desktop
const px=MASTER,opt={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat};
const rt=new THREE.WebGLMultisampleRenderTarget(px,px,opt);rt.samples=4;const spare=new THREE.WebGLRenderTarget(px,px,opt);
const bl=new THREE.UnrealBloomPass(new THREE.Vector2(px,px),.75,.6,.13);bl.materialCopy.colorWrite=false;
const fin=new THREE.Scene(),fc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const fm=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{a:u(rt.texture),b:u(bl.renderTargetsHorizontal[0].texture),pc:u(V()),hc:u(V()),px:u(1/OUT),pw:u(1)},depthTest:false,depthWrite:false,blending:THREE.NoBlending,
 vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D a,b;uniform vec3 pc,hc;uniform float px,pw;varying vec2 q;void main(){vec4 s=vec4(0.);for(int i=0;i<${TAPS};i++)for(int j=0;j<${TAPS};j++){vec4 k=texture2D(a,q+(vec2(float(i),float(j))+.5-${TAPS}.*.5)/${TAPS}.*px);float m=max(k.r,max(k.g,k.b));s+=vec4(k.rgb/max(1.,m*.75),k.a);}s/=${TAPS*TAPS}.;vec3 g=texture2D(b,q).rgb*(1.-smoothstep(.2,.49,length(q-.5)));float m=max(g.r,max(g.g,g.b));
 float edge=smoothstep(0.,.06,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));float cd=length(q-pc.xy);vec3 c=s.rgb+g*mix(1.,.45,s.a)+hc*pw*(1.2*exp(-cd*cd/(.0028*pc.z))+.3*exp(-cd*cd/(.016*pc.z)));float top=max(c.r,max(c.g,c.b));c=top>1.?mix(c/top,vec3(1.),min(.55,(top-1.)*.3)):c;float al=max(s.a,max(c.r,max(c.g,c.b)));float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5;gl_FragColor=clamp(vec4(c,al)*edge+n/255.*step(.002,al),0.,1.);}`}));fin.add(fm);const cw=V();
function draw(){const f=fm.material.uniforms;coreG.getWorldPosition(cw).project(cam);f.pc.value.set(cw.x*.5+.5,cw.y*.5+.5,U.uS.value/.46);const e=c.rb*.8;f.hc.value.set(...[0,1,2].map(i=>(c.mid[i]*.35+c.hot[i]*.65)*(1-e)+e));f.pw.value=.85*U.glow.value*(1-.75*U.bk.value*(1-W[8]*.6));rn.setRenderTarget(rt);rn.clear();rn.render(sc,cam);bl.render(rn,spare,rt,0,false);rn.setRenderTarget(null);rn.render(fin,fc)}
let state={hidden:false,busy:true,held:false},lastDraw=0,hot=0;
const FPS={Calm:30,Sleepy:15,Sad:24};
function tick(n){requestAnimationFrame(tick);if(state.hidden)return;
 const f=(state.busy||n<hot)?60:(FPS[mood]||60);if(n-lastDraw<1000/f-3)return;
 const dt=Math.max(0,Math.min(.1,(n-lastDraw)/1000));lastDraw=n;for(let k=Math.ceil(dt/.034)||1,i=0;i<k;i++)frame(dt/k,n/1000-dt+dt*(i+1)/k,i<k-1)}
pet_on();
function pet_on(){window.pet.on(s=>{if(s.wake)return;if(s.wave){wave=0;return}if(s.warp){for(let i=0;i<9;i++)A[i]=B[i];U.mA.value.copy(U.mB.value);U.hA.value.copy(U.hB.value);U.tr.value=.12;c.sz=.25;vel.sz=0;hot=performance.now()+1500;return}
 if(s.mood!==mood){go(s.mood);hot=performance.now()+1500}want=[s.look[0]*.6,s.look[1]*.6];vel2=s.v;state=s;document.body.classList.toggle('held',s.held)})}
addEventListener('pointerdown',e=>{if(e.button===0){document.body.setPointerCapture(e.pointerId);window.pet.send('down')}});
addEventListener('pointerup',e=>{if(e.button===0)window.pet.send('up')});addEventListener('pointercancel',()=>window.pet.send('up'));
addEventListener('contextmenu',e=>{e.preventDefault();window.pet.send('menu')});
frame(0,performance.now()/1000);lastDraw=performance.now();requestAnimationFrame(tick);window.pet.send('ready');
})();
