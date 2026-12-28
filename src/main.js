import * as THREE from 'three';
import './style.css';
import './experience.js';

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

const trackStart=8, trackEnd=-510, trackWidth=18;
const distanceAt=z=>trackStart-z;
// A long mountain descent: steep overall, with small rollers and broad S-bends.
const groundY=z=>{
 const d=distanceAt(z);
 return 2-.064*d-.000035*d*d+.42*Math.sin(d/34)+.16*Math.sin(d/12);
};
const gradeAt=z=>{
 const d=distanceAt(z);
 return .064+.00007*d-(.42/34)*Math.cos(d/34)-(.16/12)*Math.cos(d/12);
};
const trackCenterX=z=>{
 const d=distanceAt(z);
 return 13*Math.sin(d/94)+5*Math.sin(d/31);
};
const trackHeading=z=>{
 const d=distanceAt(z);
 const dx=(13/94)*Math.cos(d/94)+(5/31)*Math.cos(d/31);
 return -Math.atan(dx);
};
const trackPoint=(offset,z)=>new THREE.Vector3(trackCenterX(z)+offset,groundY(z),z);
const groundGeo=new THREE.BufferGeometry();
const rows=220,cols=8,vertices=[],uvs=[],indices=[];
for(let row=0;row<=rows;row++){
 const z=trackStart+(trackEnd-trackStart)*row/rows;
 for(let col=0;col<=cols;col++){
  const x=-trackWidth/2+trackWidth*col/cols;
  vertices.push(trackCenterX(z)+x,groundY(z),z);
  uvs.push(col/cols,row/rows*150);
 }
}
for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
 const a=row*(cols+1)+col,b=a+cols+1;
 indices.push(a,a+1,b,a+1,b+1,b);
}
groundGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
groundGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
groundGeo.setIndex(indices);groundGeo.computeVertexNormals();
asphalt.map=roadNoise;asphalt.roughnessMap=roadRoughness;asphalt.normalMap=roadNormal;asphalt.normalScale.set(.65,.65);asphalt.roughness=.96;asphalt.needsUpdate=true;
const road=new THREE.Mesh(groundGeo,asphalt);road.receiveShadow=true;scene.add(road);

// Roadside terrain: layered canyon slopes, rock shelves and dense pine forest.
const earthMat=mat(0x596052),rockMat=mat(0x66675d),rockLight=mat(0x858477),pineMat=mat(0x294638),pineDark=mat(0x1d352c),trunkMat=mat(0x594638),woodMat=mat(0x786044);
const world=new THREE.Group();scene.add(world);
function addPine(x,z,scale=1){
 const p=trackPoint(x,z),g=new THREE.Group();g.position.set(p.x,p.y,p.z);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13*scale,.22*scale,2.1*scale,7),trunkMat);trunk.position.y=1.05*scale;trunk.castShadow=true;g.add(trunk);
 for(let layer=0;layer<3;layer++){
  const cone=new THREE.Mesh(new THREE.ConeGeometry((1.15-layer*.22)*scale,2.5*scale,7),layer===0?pineDark:pineMat);
  cone.position.y=(2.0+layer*1.05)*scale;cone.castShadow=true;g.add(cone);
 }
 world.add(g);
}
function addRock(x,z,scale=1){
 const p=trackPoint(x,z),rock=new THREE.Mesh(new THREE.DodecahedronGeometry(scale,0),Math.random()>.5?rockMat:rockLight);
 rock.position.set(p.x,p.y+scale*.42,p.z);rock.scale.set(1.4,.8,1.1);rock.rotation.set(Math.random()*.4,Math.random()*3,Math.random()*.3);rock.castShadow=true;rock.receiveShadow=true;world.add(rock);
}
// Continuous curbs, guardrails, posts and dashed center line follow the bends.
for(const side of [-1,1]){
 for(let z=4;z>-510;z-=8){
  const center=z-4,angle=trackHeading(center),slopeAngle=-Math.atan(gradeAt(center));
  const curb=box(world,'concrete road edge',[trackCenterX(center)+side*9.35,groundY(center)+.22,center],[.7,.48,8],concrete);curb.rotation.set(slopeAngle,angle,0);
  const rail=box(world,'yellow guardrail',[trackCenterX(center)+side*9.78,groundY(center)+1.08,center],[.18,.25,8],yellow);rail.rotation.set(slopeAngle,angle,0);
 }
 for(let z=0;z>-510;z-=8){
  const p=trackPoint(side*9.78,z);
  box(world,'guardrail post',[p.x,p.y+.53,p.z],[.22,1.06,.22],dark);
 }
}
for(let z=0;z>-510;z-=13){
 const p=trackPoint(0,z),dash=box(world,'worn center dash',[p.x,p.y+.025,p.z],[.13,.035,4.2],yellow,false);
 dash.rotation.y=trackHeading(z);
}
// Forest walls and exposed rock cuts create a completely different mountain-road setting.
for(let z=5;z>-510;z-=7){
 const side=(Math.floor(-z/7)%2)?1:-1;
 const offset=side*(13+Math.random()*12);
 addPine(offset,z,.75+Math.random()*.75);
 if(Math.random()>.38)addPine(offset+side*(3+Math.random()*5),z-3,.65+Math.random()*.6);
 if(Math.random()>.58)addRock(side*(11+Math.random()*5),z-2,.7+Math.random()*1.7);
}
for(let z=-20;z>-500;z-=42){
 for(const side of [-1,1]){
  const p=trackPoint(side*11.4,z),top=trackPoint(side*11.4,z);
  beam(world,[p.x,p.y,p.z],[p.x,p.y+4.8,p.z],.09,dark);
  beam(world,[p.x,p.y+4.8,p.z],[p.x-side*1.3,p.y+4.8,p.z],.08,dark);
  cylinder(world,[p.x-side*1.3,p.y+4.62,p.z],.25,.25,.16,mat(0xffd69a,.35),12);
 }
}
// Timber trail fencing and reflective distance markers.
for(let z=-12;z>-505;z-=18)for(const side of [-1,1]){
 const p=trackPoint(side*10.8,z);
 box(world,'reflector post',[p.x,p.y+.65,p.z],[.16,1.3,.16],woodMat);
 box(world,'reflector',[p.x,p.y+1.12,p.z],[.19,.18,.19],yellow,false);
}
for(let z=-30;z>-500;z-=54)for(const side of [-1,1]){
 const a=trackPoint(side*11,z),b=trackPoint(side*13,z);
 beam(world,[a.x,a.y+.9,a.z],[b.x,b.y+.9,b.z],.075,woodMat);
}
// Obstacles are placed in road-local coordinates so they remain on the winding track.
const obstacles=[];
function addObstacle(type,x,z,w=1.3){
 const p=trackPoint(x,z),y=p.y,wx=p.x;
 if(type==='barrel'){
  cylinder(world,[wx,y+.75,z],.56,.56,1.5,orange,16);
  for(const yy of [.3,1.2])cylinder(world,[wx,y+yy,z],.59,.59,.12,dark,16);
 }else if(type==='crate'){
  box(world,'trail supply crate',[wx,y+.7,z],[1.5,1.4,1.5],mat(0x9b805b));
  box(world,'crate band',[wx,y+.7,z],[1.56,.12,1.56],yellow);
 }else if(type==='bollard'){
  cylinder(world,[wx,y+.8,z],.3,.3,1.6,yellow,12);
 }
 obstacles.push({x,z,r:w*.72,hit:false});
}
for(let z=-32;z>-480;z-=28){
 const lane=(Math.floor(-z/28)%3)-1;
 addObstacle(['barrel','crate','bollard'][Math.floor(Math.random()*3)],lane*4.3,z);
 if(Math.random()>.45)addObstacle('barrel',-lane*4.3,z-9,.9);
}
// Three downhill launch ramps on the steepest parts of the course.
for(const z of [-138,-292,-438]){
 const p=trackPoint(0,z),angle=trackHeading(z),slope=-Math.atan(gradeAt(z))-.12;
 const ramp=box(world,'downhill launch ramp',[p.x,p.y+.48,p.z],[5,1,8],yellow);ramp.rotation.set(slope,angle,0);
 const top=box(world,'ramp surface',[p.x,p.y+.98,p.z-.35],[4.6,.12,6.8],dark);top.rotation.set(slope,angle,0);
}
// A few large rock outcrops frame the final valley exit.
for(const z of [-175,-355,-475])for(const side of [-1,1])addRock(side*19,z,3.2);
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
chair.position.set(trackCenterX(0),groundY(0)+.1,0);
const rider=new THREE.Group();chair.add(rider);
const body= new THREE.Mesh(new THREE.SphereGeometry(.43,16,12),mat(0xd6a77f));body.position.set(0,2.55,-.12);body.scale.set(.8,1.2,.72);body.castShadow=true;rider.add(body);
const torso=box(rider,'rider hoodie',[0,1.95,-.1],[.85,.85,.55],orange);torso.rotation.x=-.15;
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,18,14),mat(0xd8ad8b));head.position.set(0,2.9,-.08);head.castShadow=true;rider.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.35,16,10,0,Math.PI*2,0,Math.PI*.52),dark);hair.position.set(0,3.02,-.08);rider.add(hair);
for(const x of [-.25,.25]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),dark);eye.position.set(x,2.92,-.39);rider.add(eye);}
for(const x of [-.5,.5])beam(rider,[x*.7,2.15,-.08],[x*.5,1.55,-.55],.11,mat(0xd8ad8b));

const state={active:false,started:false,finished:false,x:0,z:0,speed:0,top:0,steer:0,tilt:0,boost:0,brake:false,keys:{},last:0,toastTimer:0,lateralVelocity:0,airY:0,airVelocity:0,airborne:false,lastRamp:-1};
const ui={intro:document.querySelector('#intro'),hud:document.querySelector('#hud'),speed:document.querySelector('#speed'),distance:document.querySelector('#distance'),progress:document.querySelector('#progress'),speedLine:document.querySelector('#speedLine'),best:document.querySelector('#best'),runState:document.querySelector('#runState'),hint:document.querySelector('#controlsHint'),mobile:document.querySelector('#mobileControls'),finish:document.querySelector('#finish'),toast:document.querySelector('#toast')};
let bestSpeed=0;
function showToast(t){ui.toast.textContent=t;ui.toast.classList.remove('hidden');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>ui.toast.classList.add('hidden'),1500);}
function start(){
 state.active=true;state.started=true;state.finished=false;state.x=0;state.z=0;state.speed=0;state.top=0;state.steer=0;state.tilt=0;state.lateralVelocity=0;state.airY=0;state.airVelocity=0;state.airborne=false;state.lastRamp=-1;obstacles.forEach(o=>o.hit=false);
 chair.position.set(trackCenterX(0),groundY(0)+.1,0);chair.rotation.set(0,trackHeading(0),0);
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
 const slopeAccel=9.81*gradeAt(state.z);
 state.speed+=slopeAccel*dt;
 if(push&&state.speed<29)state.speed+=13.5*dt;
 if(brake)state.speed-=17*dt;
 state.speed-=state.speed*(brake?.55:.035)*dt;
 state.speed=THREE.MathUtils.clamp(state.speed,0,34);
 const lateralTarget=state.steer*(2.2+state.speed*.105);
 state.lateralVelocity=THREE.MathUtils.damp(state.lateralVelocity,lateralTarget,state.speed>18?3.2:5.8,dt);
 state.x+=state.lateralVelocity*dt;
 state.x=THREE.MathUtils.clamp(state.x,-7.7,7.7);
 state.z-=state.speed*dt;
 if(!state.airborne){
  const rampIndex=[-138,-292,-438].findIndex((rampZ,index)=>Math.abs(state.z-rampZ)<Math.max(1.1,state.speed*dt*1.25)&&state.lastRamp!==index);
  if(rampIndex>=0&&Math.abs(state.x)<2.7&&state.speed>10){state.airborne=true;state.airVelocity=5.1+state.speed*.12;state.lastRamp=rampIndex;showToast('SEND IT — AIRTIME');}
 }else{
  state.airY+=state.airVelocity*dt;
  state.airVelocity-=12.5*dt;
  if(state.airY<=0){state.airY=0;state.airborne=false;state.speed=Math.max(0,state.speed-.4);showToast('CLEAN LANDING');}
 }
 state.top=Math.max(state.top,state.speed);
 // Avoidance collisions
 for(const o of obstacles){
  if(!state.airborne&&!o.hit&&Math.abs(state.z-o.z)<1.25&&Math.abs(state.x-o.x)<o.r+0.65){
   o.hit=true;state.speed*=.48;state.x+=Math.sign(state.x-o.x||1)*.8;showToast('OOF — WATCH THE AISLES');
  }
 }
 if(state.z<=trackEnd){state.z=trackEnd;finish();}
 const y=groundY(state.z)+.1+state.airY;
 chair.position.set(trackCenterX(state.z)+state.x,y,state.z);
 const targetTilt=-state.steer*.23;
 state.tilt=THREE.MathUtils.damp(state.tilt,targetTilt,7,dt);
 chair.rotation.z=state.tilt;
 chair.rotation.x=THREE.MathUtils.damp(chair.rotation.x,state.airborne?-.16:(brake?.08:-.035),state.airborne?2.2:3,dt);
 chair.rotation.y=THREE.MathUtils.damp(chair.rotation.y,trackHeading(state.z)-state.steer*.08,4,dt);
 const dist=Math.max(0,Math.min(500,Math.round(-state.z)));
 ui.speed.textContent=Math.round(state.speed*3.6);
 ui.distance.textContent=String(dist).padStart(3,'0');
 ui.progress.style.width=(dist/500*100)+'%';
 ui.speedLine.style.width=(state.speed/34*100)+'%';
 ui.best.textContent=bestSpeed?Math.round(bestSpeed*3.6):'—';
 ui.runState.textContent=brake?'SLOW DOWN, HOTSHOT':push?'PUSHING THE LIMIT':'ROLLING ON COMPANY TIME';
 // camera chases behind, with a little speed-dependent pullback
 const roadX=trackCenterX(state.z);
 const camTarget=new THREE.Vector3(roadX+state.x*.48-state.steer*.38, y+4.4, state.z+8.8+state.speed*.09);
 camera.position.lerp(camTarget,1-Math.exp(-3.2*dt));
 camera.lookAt(roadX+state.x*.35,y+1.35,state.z-8);
 camera.rotation.z=THREE.MathUtils.damp(camera.rotation.z,-state.steer*.014,3.2,dt);
 camera.fov=THREE.MathUtils.damp(camera.fov,62+Math.min(state.speed/34,1)*9,2.4,dt);
 camera.updateProjectionMatrix();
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
