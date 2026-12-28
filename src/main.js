import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
  <div id="game"></div>
  <div class="grain"></div>
  <header class="topbar"><a class="brand" href="#"><span class="brand-mark">O</span> OFFICE<span>RUSH</span></a><div class="top-tag">AFTER HOURS / VOL. 001</div><div class="top-tag top-tag-right">BROWSER BUILD / 001</div></header>
  <section class="intro" id="intro">
    <div class="intro-kicker"><i></i> THE 5:01 PM GRAND PRIX</div>
    <h1>Clock out.<br><em>Roll out.</em></h1>
    <p>Your shift is over. Your commute just got competitive.</p>
    <button class="start-btn" id="startBtn"><span>TAKE THE CHAIR</span><b>↗</b></button>
    <div class="intro-foot"><span>ONE CHAIR. ONE HILL. ZERO PTO.</span><span>BEST PLAYED FULL SCREEN</span></div>
  </section>
  <section class="hud hidden" id="hud">
    <div class="hud-left"><div class="hud-label">CURRENT SPEED</div><div class="speed"><span id="speed">0</span><small>KM/H</small></div><div class="speed-line"><i id="speedLine"></i></div></div>
    <div class="hud-center"><div class="hud-label">RUN DISTANCE</div><div class="distance"><span id="distance">000</span><small> / 500 M</small></div><div class="progress"><i id="progress"></i></div></div>
    <div class="hud-right"><div class="hud-label">BEST RUN</div><div class="best"><span id="best">—</span><small>KM/H</small></div><div class="run-state" id="runState">ROLLING ON COMPANY TIME</div></div>
  </section>
  <div class="controls-hint hidden" id="controlsHint"><span><kbd>A</kbd><kbd>D</kbd> STEER</span><span><kbd>SPACE</kbd> PUSH</span><span><kbd>SHIFT</kbd> BRAKE</span></div>
  <div class="mobile-controls hidden" id="mobileControls"><button data-control="left">←</button><button data-control="push">PUSH</button><button data-control="right">→</button></div>
  <div class="toast hidden" id="toast"></div>
  <section class="finish hidden" id="finish"><div class="finish-kicker">SHIFT COMPLETE</div><h2>That was<br><em>overtime.</em></h2><div class="finish-stats"><div><small>TOP SPEED</small><b id="finishSpeed">0 <i>KM/H</i></b></div><div><small>DISTANCE</small><b id="finishDistance">500 <i>M</i></b></div></div><button class="start-btn" id="againBtn"><span>RUN IT BACK</span><b>↗</b></button></section>
  <div class="vignette"></div>
`;

const gameEl = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ca9a2);
scene.fog = new THREE.Fog(0x9ca9a2, 65, 260);
const camera = new THREE.PerspectiveCamera(62, innerWidth/innerHeight, .1, 650);
camera.position.set(0, 6, 12);
camera.lookAt(0, 1, -12);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
gameEl.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4f0e9, 0x343b35, 2.0));
const sun = new THREE.DirectionalLight(0xffe0b5, 3.2);
sun.position.set(-35, 55, 22); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-55; sun.shadow.camera.right=55; sun.shadow.camera.top=75; sun.shadow.camera.bottom=-75;
sun.shadow.bias=-0.00025;
scene.add(sun);

const mat=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const asphalt=mat(0x343a38), concrete=mat(0x777d75), yellow=mat(0xe7b84f), dark=mat(0x171d1b), metal=mat(0x8b9694,.3,.8), rubber=mat(0x17191a), fabric=mat(0x293d39), orange=mat(0xd76b3d);
function makeProceduralNoiseTexture(size=256){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d');const image=ctx.createImageData(size,size);
 // Tileable layered noise: broad worn patches plus fine asphalt grain.
 const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
 const valueNoise=(x,y,scale)=>{
  const gx=x/scale,gy=y/scale,ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy;
  const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
  const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);
  return (a+(b-a)*sx)+((c+(d-c)*sx)-(a+(b-a)*sx))*sy;
 };
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const broad=valueNoise(x,y,48)-.5,mid=valueNoise(x,y,12)-.5,fine=hash(x,y)-.5;
  const v=Math.max(0,Math.min(255,132+broad*34+mid*26+fine*54));
  const i=(y*size+x)*4;image.data[i]=v;image.data[i+1]=v;image.data[i+2]=v;image.data[i+3]=255;
 }
 ctx.putImageData(image,0,0);
 const texture=new THREE.CanvasTexture(canvas);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.repeat.set(5,150);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=8;
 return texture;
}
const roadNoise=makeProceduralNoiseTexture();
function makeNormalMap(heightTexture,strength=2.2){
 const source=heightTexture.image;
 const size=source.width;
 const ctx=source.getContext('2d');
 const pixels=ctx.getImageData(0,0,size,size).data;
 const data=new Uint8Array(size*size*4);
 const height=(x,y)=>pixels[((y+size)%size*size+(x+size)%size)*4]/255;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(height(x+1,y)-height(x-1,y))*strength;
  const dy=(height(x,y+1)-height(x,y-1))*strength;
  let nx=-dx,ny=-dy,nz=1;
  const len=Math.hypot(nx,ny,nz);nx/=len;ny/=len;nz/=len;
  const i=(y*size+x)*4;
  data[i]=(nx*.5+.5)*255;
  data[i+1]=(ny*.5+.5)*255;
  data[i+2]=(nz*.5+.5)*255;
  data[i+3]=255;
 }
 const normal=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 normal.wrapS=normal.wrapT=THREE.RepeatWrapping;
 normal.repeat.copy(heightTexture.repeat);
 normal.colorSpace=THREE.NoColorSpace;
 normal.anisotropy=8;
 normal.needsUpdate=true;
 return normal;
}
const roadNormal=makeNormalMap(roadNoise);
function makeRoughnessMap(sourceTexture){
 const size=sourceTexture.image.width;
 const sourceCtx=sourceTexture.image.getContext('2d');
 const source=sourceCtx.getImageData(0,0,size,size).data;
 const data=new Uint8Array(size*size*4);
 for(let i=0;i<size*size;i++){
  const luminance=source[i*4]/255;
  // Asphalt stays broadly rough, with slightly smoother worn patches.
  const value=THREE.MathUtils.clamp(0.9+(luminance-.5)*.22,.78,.99);
  const channel=Math.round(value*255);
  const p=i*4;
  data[p]=channel;data[p+1]=channel;data[p+2]=channel;data[p+3]=255;
 }
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.repeat.copy(sourceTexture.repeat);
 texture.colorSpace=THREE.NoColorSpace;
 texture.anisotropy=8;
 texture.needsUpdate=true;
 return texture;
}
const roadRoughness=makeRoughnessMap(roadNoise);

const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(parent,name,pos,scale,material,cast=true){const m=new THREE.Mesh(boxGeo,material);m.name=name;m.position.set(...pos);m.scale.set(...scale);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;}
function cylinder(parent,pos,r1,r2,h,material,segments=16,rotation=null){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(...pos);if(rotation)m.rotation.set(...rotation);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function beam(parent,a,b,r,material){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(B,A);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),10),material);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;parent.add(m);return m;}

const trackStart=8, trackEnd=-510, trackSlope=.038, trackWidth=18;
const groundY=z=>2+(z-trackStart)*trackSlope;
const groundGeo=new THREE.PlaneGeometry(trackWidth, trackStart-trackEnd, 2, 120);
groundGeo.rotateX(-Math.PI/2);
const p=groundGeo.attributes.position;
for(let i=0;i<p.count;i++){const worldZ=p.getZ(i)+(trackStart+trackEnd)/2; p.setY(i,groundY(worldZ));}
groundGeo.computeVertexNormals();
asphalt.map=roadNoise; asphalt.roughnessMap=roadRoughness; asphalt.normalMap=roadNormal; asphalt.normalScale.set(.65,.65); asphalt.roughness=.96; asphalt.needsUpdate=true;
const road=new THREE.Mesh(groundGeo,asphalt); road.position.z=(trackStart+trackEnd)/2; road.receiveShadow=true; scene.add(road);
// Edge curbs, lane markings and rails
for(const side of [-1,1]){
 for(let z=4;z>-510;z-=12){
  const center=z-6, slopeAngle=-Math.atan(trackSlope);
  const curb=box(scene,'curb',[side*9.35,groundY(center)+.22,center],[.7,.48,12],concrete);curb.rotation.x=slopeAngle;
  const rail=box(scene,'guardrail',[side*9.75,groundY(center)+1.12,center],[.18,.28,12],yellow);rail.rotation.x=slopeAngle;
 }
 for(let z=0;z>-510;z-=12){
  box(scene,'rail post',[side*9.75,groundY(z)+.55,z],[.24,1.1,.24],dark);
 }
}
for(let z=0;z>-510;z-=15){box(scene,'lane dash',[0,groundY(z)+.018,z],[.16,.035,5.5],yellow,false);}

const world=new THREE.Group(); scene.add(world);
// City blocks, office towers, trees and street furniture framing the descent
for(let i=0;i<42;i++){
 const z=8-i*12.3, side=i%2?1:-1, x=side*(15+Math.random()*18), h=8+Math.random()*23, w=5+Math.random()*8, d=6+Math.random()*10;
 const building=box(world,'office block',[x,groundY(z)+h/2-1,z],[w,h,d],i%3===0?mat(0x89918a):i%3===1?mat(0x65736f):mat(0xa69b85));
 building.material=building.material.clone();
 // lit window grid on the street-facing side
 const winMat=mat(0xc9c7a8,.4,.1);
 for(let row=0;row<Math.min(5,Math.floor(h/4));row++) for(let col=0;col<2;col++){
  const wx=x-side*(w/2+.012), wy=groundY(z)+2+row*3.1;
  box(world,'office window',[wx,wy,z+(col-.5)*d*.42],[.035,1.25,1.1],winMat,false);
 }
 // sidewalk planters
 if(i%3===0){const tx=side*12.1;box(world,'planter',[tx,groundY(z)+.35,z],[1.5,.7,2],dark);cylinder(world,[tx,groundY(z)+2.0,z],.18,.55,3.0,mat(0x526d4f),9);}
}
// Street lamps
for(let z=-10;z>-500;z-=34) for(const side of [-1,1]){
 const x=side*11.2, y=groundY(z);
 beam(world,[x,y,z],[x,y+5.4,z],.11,dark);
 beam(world,[x,y+5.4,z],[x-side*1.5,y+5.4,z],.1,dark);
 const lamp=cylinder(world,[x-side*1.5,y+5.25,z],.32,.32,.18,mat(0xffd69a,.3),12);
}
// Barriers and traffic cones
for(let z=-55;z>-490;z-=47){
 const side=(Math.floor(-z/47)%2?1:-1);
 const x=side*(2.5+Math.random()*4);
 const cone=new THREE.Mesh(new THREE.ConeGeometry(.48,1.35,12),orange);cone.position.set(x,groundY(z)+.68,z);cone.castShadow=true;scene.add(cone);
 cylinder(scene,[x,groundY(z)+.12,z],.52,.52,.2,dark,12);
}
// Ramp sections and obstacles
const obstacles=[];
function addObstacle(type,x,z,w=1.3,h=1.3){
 const y=groundY(z);
 if(type==='barrel'){
  cylinder(scene,[x,y+.75,z],.56,.56,1.5,orange,16);
  for(let yy of [.3,1.2]) cylinder(scene,[x,y+yy,z],.59,.59,.12,dark,16);
 }else if(type==='crate'){
  box(scene,'shipping crate',[x,y+.7,z],[1.5,1.4,1.5],mat(0x9b805b));
  box(scene,'crate stripe',[x,y+.7,z],[1.56,.12,1.56],yellow);
 }else if(type==='bollard'){
  cylinder(scene,[x,y+.8,z],.3,.3,1.6,yellow,12);
 }
 obstacles.push({x,z,r:w*.72,hit:false});
}
for(let z=-32;z>-480;z-=28){
 const lane=(Math.floor(-z/28)%3)-1;
 addObstacle(['barrel','crate','bollard'][Math.floor(Math.random()*3)],lane*4.3,z);
 if(Math.random()>.45)addObstacle('barrel',-lane*4.3,z-9,.9);
}
// A few ramps that visually break up the course
for(const z of [-145,-310,-430]){
 const ramp=box(scene,'kick ramp',[0,groundY(z)+.5,z],[5,1,8],yellow);
 ramp.rotation.x=-.13;
 box(scene,'ramp top',[0,groundY(z)+1.0,z-.5],[4.6,.12,6.8],dark).rotation.x=-.13;
}

// Build a detailed office chair from meshes
const chair=new THREE.Group(); scene.add(chair);
const seat=box(chair,'seat',[0,0,0],[1.75,.28,1.55],fabric);
seat.position.y=1.05;
const cushion=box(chair,'seat cushion',[0,1.22,.02],[1.63,.18,1.42],mat(0x405750));
cushion.position.z=.02;
const back=box(chair,'backrest',[0,2.25,.62],[1.62,1.9,.25],fabric);back.rotation.x=-.12;
const backPad=box(chair,'back pad',[0,2.28,.47],[1.4,1.62,.12],mat(0x3c514b));backPad.rotation.x=-.12;
for(const x of [-.58,.58]){beam(chair,[x,.95,.48],[x,1.65,.55],.075,metal);beam(chair,[x,1.62,.55],[x,2.95,.58],.06,metal);}
beam(chair,[-.72,1.58,.08],[.72,1.58,.08],.06,metal);
for(const x of [-1,1]){beam(chair,[x*.72,1.0,-.05],[x*.72,1.0,.62],.08,dark);box(chair,'arm rest',[x*.72,1.48,.24],[.24,.15,.8],dark);}
cylinder(chair,[0,.72,0],.14,.18,.55,metal,16);
cylinder(chair,[0,.36,0],.18,.24,.25,dark,16);
for(let i=0;i<5;i++){
 const a=i*Math.PI*2/5;
 const x=Math.cos(a)*.58,z=Math.sin(a)*.58;
 beam(chair,[0,.28,0],[x,.16,z],.085,metal);
 const stem=cylinder(chair,[x,.14,z],.09,.09,.19,metal,12,[Math.PI/2,0,0]);
 const wheel=new THREE.Mesh(new THREE.TorusGeometry(.17,.075,8,16),rubber);
 wheel.rotation.y=Math.PI/2;wheel.position.set(x,.13,z);wheel.castShadow=true;chair.add(wheel);
}
chair.position.set(0,groundY(0)+.1,0);
const rider=new THREE.Group();chair.add(rider);
const body= new THREE.Mesh(new THREE.SphereGeometry(.43,16,12),mat(0xd6a77f));body.position.set(0,2.55,-.12);body.scale.set(.8,1.2,.72);body.castShadow=true;rider.add(body);
const torso=box(rider,'rider hoodie',[0,1.95,-.1],[.85,.85,.55],orange);torso.rotation.x=-.15;
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,18,14),mat(0xd8ad8b));head.position.set(0,2.9,-.08);head.castShadow=true;rider.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.35,16,10,0,Math.PI*2,0,Math.PI*.52),dark);hair.position.set(0,3.02,-.08);rider.add(hair);
for(const x of [-.25,.25]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),dark);eye.position.set(x,2.92,-.39);rider.add(eye);}
for(const x of [-.5,.5])beam(rider,[x*.7,2.15,-.08],[x*.5,1.55,-.55],.11,mat(0xd8ad8b));

const state={active:false,started:false,finished:false,x:0,z:0,speed:0,top:0,steer:0,tilt:0,boost:0,brake:false,keys:{},last:0,toastTimer:0};
const ui={intro:document.querySelector('#intro'),hud:document.querySelector('#hud'),speed:document.querySelector('#speed'),distance:document.querySelector('#distance'),progress:document.querySelector('#progress'),speedLine:document.querySelector('#speedLine'),best:document.querySelector('#best'),runState:document.querySelector('#runState'),hint:document.querySelector('#controlsHint'),mobile:document.querySelector('#mobileControls'),finish:document.querySelector('#finish'),toast:document.querySelector('#toast')};
let bestSpeed=0;
function showToast(t){ui.toast.textContent=t;ui.toast.classList.remove('hidden');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>ui.toast.classList.add('hidden'),1500);}
function start(){
 state.active=true;state.started=true;state.finished=false;state.x=0;state.z=0;state.speed=0;state.top=0;state.steer=0;state.tilt=0;obstacles.forEach(o=>o.hit=false);
 chair.position.set(0,groundY(0)+.1,0);chair.rotation.set(0,0,0);
 ui.intro.classList.add('hidden');ui.finish.classList.add('hidden');ui.hud.classList.remove('hidden');ui.hint.classList.remove('hidden');ui.mobile.classList.remove('hidden');
 showToast('SHIFT STARTED — FIND YOUR LINE');
}
function finish(){
 state.active=false;state.finished=true;bestSpeed=Math.max(bestSpeed,state.top);
 document.querySelector('#finishSpeed').innerHTML=Math.round(state.top*3.6)+' <i>KM/H</i>';
 document.querySelector('#finishDistance').innerHTML='500 <i>M</i>';
 ui.finish.classList.remove('hidden');ui.hud.classList.add('hidden');ui.hint.classList.add('hidden');ui.mobile.classList.add('hidden');
}
document.querySelector('#startBtn').addEventListener('click',start);
document.querySelector('#againBtn').addEventListener('click',start);
window.addEventListener('keydown',e=>{state.keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();});
window.addEventListener('keyup',e=>state.keys[e.code]=false);
document.querySelectorAll('[data-control]').forEach(btn=>{
 const key=btn.dataset.control;
 const down=e=>{e.preventDefault();state.keys[key]=true;};
 const up=e=>{e.preventDefault();state.keys[key]=false;};
 btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointerleave',up);btn.addEventListener('pointercancel',up);
});
function update(dt){
 if(!state.active)return;
 const k=state.keys;
 const left=k.KeyA||k.ArrowLeft||k.left,right=k.KeyD||k.ArrowRight||k.right;
 const push=k.Space||k.push||k.KeyW||k.ArrowUp;
 const brake=k.ShiftLeft||k.ShiftRight||k.brake||k.KeyS||k.ArrowDown;
 const steer=(right?1:0)-(left?1:0);
 state.steer=THREE.MathUtils.damp(state.steer,steer,5.5,dt);
 const slopeAccel=9.81*trackSlope;
 state.speed+=slopeAccel*dt;
 if(push&&state.speed<26)state.speed+=10.5*dt;
 if(brake)state.speed-=17*dt;
 state.speed-=state.speed*(brake?.55:.035)*dt;
 state.speed=THREE.MathUtils.clamp(state.speed,0,34);
 state.x+=state.steer*(2.8+state.speed*.12)*dt;
 state.x=THREE.MathUtils.clamp(state.x,-7.7,7.7);
 state.z-=state.speed*dt;
 state.top=Math.max(state.top,state.speed);
 // Avoidance collisions
 for(const o of obstacles){
  if(!o.hit&&Math.abs(state.z-o.z)<1.25&&Math.abs(state.x-o.x)<o.r+0.65){
   o.hit=true;state.speed*=.48;state.x+=Math.sign(state.x-o.x||1)*.8;showToast('OOF — WATCH THE AISLES');
  }
 }
 if(state.z<=trackEnd){state.z=trackEnd;finish();}
 const y=groundY(state.z)+.1;
 chair.position.set(state.x,y,state.z);
 const targetTilt=-state.steer*.23;
 state.tilt=THREE.MathUtils.damp(state.tilt,targetTilt,7,dt);
 chair.rotation.z=state.tilt;
 chair.rotation.x=THREE.MathUtils.damp(chair.rotation.x,brake?.08:-.035,3,dt);
 chair.rotation.y=THREE.MathUtils.damp(chair.rotation.y,-state.steer*.08,4,dt);
 const dist=Math.max(0,Math.min(500,Math.round(-state.z)));
 ui.speed.textContent=Math.round(state.speed*3.6);
 ui.distance.textContent=String(dist).padStart(3,'0');
 ui.progress.style.width=(dist/500*100)+'%';
 ui.speedLine.style.width=(state.speed/34*100)+'%';
 ui.best.textContent=bestSpeed?Math.round(bestSpeed*3.6):'—';
 ui.runState.textContent=brake?'SLOW DOWN, HOTSHOT':push?'PUSHING THE LIMIT':'ROLLING ON COMPANY TIME';
 // camera chases behind, with a little speed-dependent pullback
 const camTarget=new THREE.Vector3(state.x*.48, y+4.4, state.z+8.8+state.speed*.09);
 camera.position.lerp(camTarget,1-Math.exp(-3.2*dt));
 camera.lookAt(state.x*.35,y+1.35,state.z-8);
}
function animate(t){
 requestAnimationFrame(animate);
 const dt=Math.min((t-state.last)/1000||0,.04);state.last=t;
 update(dt);
 // subtle wheel spin
 const spin=state.speed*dt*2.7;
 chair.children.forEach(c=>{if(c.geometry?.type==='TorusGeometry')c.rotation.x+=spin;});
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));}
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden)state.keys={};});
