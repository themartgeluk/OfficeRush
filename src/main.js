import * as THREE from 'three';
import './style.css';

const app=document.querySelector('#app');
app.innerHTML=[
'<div id="world"></div><div class="grain"></div>',
'<header class="topbar"><a class="brand">APEX<span>//</span>RUSH</a><div class="topmeta">CIRCUIT 01 / ALPINE GP</div><button id="sound" class="sound">SOUND <b>ON</b></button></header>',
'<section id="intro" class="intro"><div class="eyebrow">● THE MOUNTAIN GRAND PRIX</div><h1>FIND YOUR<br><em>APEX.</em></h1><p>Three laps. Five rivals. One perfect racing line.</p><div class="details"><span>01 / ALPINE PASS</span><span>03 / LAPS</span><span>06 / DRIVERS</span></div><button id="start" class="start">START RACE <b>↗</b></button><div class="hint">WASD / ARROWS TO DRIVE　 SPACE TO DRIFT</div></section>',
'<section id="hud" class="hud hidden"><div><small>SPEED</small><strong><span id="speed">000</span><i> KM/H</i></strong><div class="meter"><i id="speedbar"></i></div></div><div class="raceinfo"><div><small>POSITION</small><strong id="position">06 <i>/ 06</i></strong></div><div><small>LAP</small><strong id="lap">01 <i>/ 03</i></strong></div><div><small>TIME</small><strong id="time">00:00.00</strong></div></div><canvas id="map" width="160" height="120"></canvas></section>',
'<div id="countdown" class="countdown hidden">3</div><div id="toast" class="toast hidden"></div>',
'<div id="mobile" class="mobile hidden"><div><button data-key="left">◀</button><button data-key="right">▶</button></div><div><button data-key="brake">BRAKE</button><button data-key="gas">GAS</button></div></div>',
'<section id="finish" class="finish hidden"><div class="eyebrow">● CHEQUERED FLAG</div><h2 id="finishTitle">RACE<br><em>COMPLETE.</em></h2><div class="results"><div><small>POSITION</small><b id="resultPos">01</b></div><div><small>RACE TIME</small><b id="resultTime">00:00.00</b></div><div><small>BEST LAP</small><b id="resultLap">00:00.00</b></div></div><button id="again" class="start">RACE AGAIN <b>↗</b></button></section>'
].join('');

const scene=new THREE.Scene();scene.background=new THREE.Color(0x9db7c4);scene.fog=new THREE.Fog(0x9db7c4,130,420);
const camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.1,1000);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
document.querySelector('#world').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xeaf4ff,0x40513c,2));
const sun=new THREE.DirectionalLight(0xffe6c6,3.3);sun.position.set(-80,120,70);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-160;sun.shadow.camera.right=160;sun.shadow.camera.top=160;sun.shadow.camera.bottom=-160;scene.add(sun);
const mat=(c,r=.7,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const grass=mat(0x526d49),roadMat=mat(0x292f33,.96),red=mat(0xe24b40),cream=mat(0xf0eee4),rail=mat(0xb9c4c6,.4,.35),black=mat(0x14191c,.6,.1),rubber=mat(0x101214),gold=mat(0xf4c14e,.3,.45),white=mat(0xf4f1e7,.35,.1),blue=mat(0x2674c9,.35,.2),green=mat(0x31936a,.35,.2),orange=mat(0xed762f,.35,.2),glass=new THREE.MeshPhysicalMaterial({color:0x9dc6d8,roughness:.16,metalness:.1,transparent:true,opacity:.8});
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(parent,pos,scale,material){const o=new THREE.Mesh(boxGeo,material);o.position.set(...pos);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function cyl(parent,pos,r,h,material,seg=14){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg),material);o.position.set(...pos);o.castShadow=true;parent.add(o);return o;}
const points=[new THREE.Vector3(0,0,72),new THREE.Vector3(58,2,58),new THREE.Vector3(91,5,14),new THREE.Vector3(77,8,-43),new THREE.Vector3(25,11,-77),new THREE.Vector3(-39,9,-70),new THREE.Vector3(-87,5,-30),new THREE.Vector3(-93,3,28),new THREE.Vector3(-55,1,75)];
const curve=new THREE.CatmullRomCurve3(points,true,'catmullrom',.42),L=curve.getLength(),W=17,N=640;
function frame(t){t=(t%1+1)%1;const p=curve.getPointAt(t),tan=curve.getTangentAt(t).normalize(),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();return {p,tan,side};}
function at(t,off=0,h=0){const f=frame(t);return f.p.clone().addScaledVector(f.side,off).add(new THREE.Vector3(0,h,0));}
const v=[],uv=[],ix=[];
for(let i=0;i<=N;i++){const f=frame(i/N);for(let j=0;j<=8;j++){const p=f.p.clone().addScaledVector(f.side,-W/2+W*j/8);v.push(p.x,p.y+.03,p.z);uv.push(j/8,i/N*45);}}
for(let i=0;i<N;i++)for(let j=0;j<8;j++){const a=i*9+j,b=a+9;ix.push(a,b,a+1,a+1,b,b+1);}
const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));rg.setIndex(ix);rg.computeVertexNormals();const road=new THREE.Mesh(rg,roadMat);road.receiveShadow=true;scene.add(road);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(900,900),grass);floor.rotation.x=-Math.PI/2;floor.position.y=-1.4;floor.receiveShadow=true;scene.add(floor);
for(let i=0;i<70;i++){const x=(Math.random()-.5)*430,z=(Math.random()-.5)*430,h=18+Math.random()*40,m=new THREE.Mesh(new THREE.ConeGeometry(12+Math.random()*15,h,6),mat(i%2?0x687d70:0x788578));m.position.set(x,h/2-2,z);scene.add(m);}
const scenery=new THREE.Group();scene.add(scenery);
for(let i=0;i<N;i+=3){const t=i/N,f=frame(t);for(const s of [-1,1]){const curb=box(scenery,at(t,s*(W/2+.5),.18).toArray(),[1.1,.28,L/N*3.1],Math.floor(i/3)%2?red:cream);curb.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),f.tan);const guard=box(scenery,at(t,s*(W/2+2.2),.9).toArray(),[.22,1.2,L/N*3.1],rail);guard.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),f.tan);}}
for(let i=0;i<150;i++){const t=Math.random(),s=Math.random()>.5?1:-1,p=at(t,s*(14+Math.random()*43),-.3),g=new THREE.Group();g.position.copy(p);cyl(g,[0,1.1,0],.22,2.2,mat(0x574431),7);for(let j=0;j<3;j++){const tree=new THREE.Mesh(new THREE.ConeGeometry(1.9-j*.35,3.5,7),mat(j?0x31553e:0x254638));tree.position.y=2.3+j*1.25;tree.castShadow=true;g.add(tree);}scenery.add(g);}
for(let i=0;i<16;i++){const t=i/16,s=i%2?1:-1,p=at(t,s*(W/2+4),2),f=frame(t),b=box(scenery,p.toArray(),[5,1.4,.22],i%3?white:gold);b.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),f.tan);}
const gantry=new THREE.Group(),f0=frame(0);gantry.position.copy(at(0));gantry.rotation.y=Math.atan2(f0.tan.x,f0.tan.z);scene.add(gantry);box(gantry,[0,9,0],[W+8,.7,.8],black);for(const x of [-W/2-3,W/2+3])box(gantry,[x,4.5,0],[.6,9,.6],black);for(let i=0;i<8;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.35,12,8),red);l.position.set(-4.2+i*1.2,8.35,.55);gantry.add(l);}
function makeCar(color,accent){const g=new THREE.Group(),body=mat(color,.3,.35),trim=mat(accent,.3,.4);box(g,[0,.78,0],[2.1,.62,4.2],body);box(g,[0,.91,-1.62],[1.95,.4,1.1],body);box(g,[0,1.12,-1.2],[1.7,.08,1.3],trim);const cab=new THREE.Mesh(new THREE.BoxGeometry(1.5,.82,1.85),glass);cab.position.set(0,1.38,.1);cab.castShadow=true;g.add(cab);box(g,[0,1.82,.15],[1.5,.13,1.55],body);box(g,[0,1.04,1.72],[1.95,.42,.8],body);box(g,[0,1.62,2.02],[2.1,.12,.4],trim);const wheels=[];for(const x of [-.94,.94])for(const z of [-1.35,1.35]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.32,20),rubber);w.rotation.z=Math.PI/2;w.position.set(x,.51,z);w.castShadow=true;g.add(w);wheels.push(w);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.21,.21,.34,12),gold);hub.rotation.z=Math.PI/2;hub.position.set(x*1.01,.51,z);g.add(hub);}for(const x of [-.65,.65]){box(g,[x,.97,-2.12],[.45,.15,.08],white);box(g,[x,.95,2.12],[.48,.15,.08],red);}g.userData.wheels=wheels;return g;}
const player=makeCar(0xf0b632,0x20262b);scene.add(player);const startFrame=frame(0);player.position.copy(at(0,0,.2));player.rotation.y=Math.atan2(startFrame.tan.x,startFrame.tan.z);camera.position.copy(player.position.clone().addScaledVector(startFrame.tan,-12).add(new THREE.Vector3(0,6,0)));camera.lookAt(player.position.clone().addScaledVector(startFrame.tan,8).add(new THREE.Vector3(0,1.2,0)));
const rivals=[],cols=[[0xe54b3e,0x24282b],[0x2d83d8,0xf2eee4],[0x42a879,0x172b23],[0xe7e5df,0x343a40],[0x9d69cf,0x24212a]];
for(let i=0;i<5;i++){const mesh=makeCar(...cols[i]);scene.add(mesh);rivals.push({mesh,t:(.985-i*.012+1)%1,speed:37+Math.random()*5,lane:(i%2?1:-1)*(2.4+Math.random()*1.7)});}
const state={mode:'menu',speed:0,steer:0,lateral:0,progress:0,lap:0,time:0,lapStart:0,bestLap:Infinity,keys:{},elapsed:0,position:6};
const $=s=>document.querySelector(s),ui={intro:$('#intro'),hud:$('#hud'),finish:$('#finish'),count:$('#countdown'),toast:$('#toast')};
const fmt=s=>{const m=Math.floor(s/60),ss=Math.floor(s%60),cs=Math.floor(s%1*100);return String(m).padStart(2,'0')+':'+String(ss).padStart(2,'0')+'.'+String(cs).padStart(2,'0');};
function say(t){ui.toast.textContent=t;ui.toast.classList.remove('hidden');clearTimeout(say.timer);say.timer=setTimeout(()=>ui.toast.classList.add('hidden'),1300);}
function start(){state.mode='countdown';state.speed=0;state.lateral=0;state.progress=0;state.lap=0;state.time=0;state.lapStart=0;state.bestLap=Infinity;state.elapsed=0;state.position=6;ui.intro.classList.add('hidden');ui.finish.classList.add('hidden');ui.hud.classList.remove('hidden');$('#mobile').classList.remove('hidden');ui.count.classList.remove('hidden');ui.count.textContent='3';rivals.forEach((r,i)=>{r.t=(.985-i*.012+1)%1;r.speed=37+Math.random()*5;});}
$('#start').addEventListener('click',start);$('#again').addEventListener('click',start);
window.addEventListener('keydown',e=>{state.keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();});
window.addEventListener('keyup',e=>state.keys[e.code]=false);
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key,down=e=>{e.preventDefault();state.keys[k]=true;},up=e=>{e.preventDefault();state.keys[k]=false;};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);});
const map=$('#map'),ctx=map.getContext('2d');
function drawMap(){ctx.clearRect(0,0,160,120);ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=7;ctx.beginPath();for(let i=0;i<=180;i++){const p=curve.getPointAt(i/180),x=80+p.x*.52,y=60+p.z*.52;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.closePath();ctx.stroke();const p=curve.getPointAt(state.progress);ctx.fillStyle='#f4c14e';ctx.beginPath();ctx.arc(80+p.x*.52,60+p.z*.52,4.5,0,Math.PI*2);ctx.fill();rivals.forEach(r=>{const q=curve.getPointAt(r.t);ctx.fillStyle='#ed6256';ctx.beginPath();ctx.arc(80+q.x*.52,60+q.z*.52,2.5,0,Math.PI*2);ctx.fill();});}
function endRace(){state.mode='finish';$('#mobile').classList.add('hidden');ui.hud.classList.add('hidden');ui.count.classList.add('hidden');$('#finishTitle').innerHTML=state.position===1?'YOU<br><em>WIN.</em>':'RACE<br><em>COMPLETE.</em>';$('#resultPos').textContent=String(state.position).padStart(2,'0');$('#resultTime').textContent=fmt(state.time);$('#resultLap').textContent=Number.isFinite(state.bestLap)?fmt(state.bestLap):'—';ui.finish.classList.remove('hidden');}
function update(dt){
 if(state.mode==='countdown'){state.elapsed+=dt;const n=3-Math.floor(state.elapsed);ui.count.textContent=n>0?String(n):'GO!';if(state.elapsed>3.7){state.mode='race';state.time=0;state.lapStart=0;ui.count.classList.add('hidden');say('GO GO GO');}return;}
 if(state.mode!=='race')return;
 state.time+=dt;const k=state.keys,left=k.KeyA||k.ArrowLeft||k.left,right=k.KeyD||k.ArrowRight||k.right,gas=k.KeyW||k.ArrowUp||k.gas,brake=k.KeyS||k.ArrowDown||k.brake,drift=k.Space;
 state.steer=THREE.MathUtils.damp(state.steer,(right?1:0)-(left?1:0),4.8,dt);
 state.speed+= (gas?27:8)*dt;if(brake)state.speed-=42*dt;state.speed-=state.speed*(drift?.31:.1)*dt;state.speed=THREE.MathUtils.clamp(state.speed,0,74);
 state.lateral=THREE.MathUtils.damp(state.lateral,state.steer*(drift?8.2:6.8)*(state.speed/74),drift?2.2:4.4,dt);
 state.progress=(state.progress+state.speed*dt/L)%1;const f=frame(state.progress),offset=THREE.MathUtils.clamp(state.lateral,-W*.44,W*.44);
 player.position.copy(f.p).addScaledVector(f.side,offset);player.position.y+=.23+Math.sin(state.time*19)*.018*(state.speed/74);
 const yaw=Math.atan2(f.tan.x,f.tan.z);player.rotation.y=yaw-state.steer*.12*(state.speed/74);player.rotation.z=THREE.MathUtils.damp(player.rotation.z,-state.steer*(drift?.13:.045),5,dt);player.rotation.x=-f.grade*.4;player.userData.wheels.forEach(w=>w.rotation.x-=state.speed*dt*1.5);
 if(Math.abs(offset)>W*.4){state.speed=Math.max(8,state.speed-22*dt);}
 let ahead=0;rivals.forEach(r=>{r.t=(r.t+r.speed*dt/L)%1;const q=frame(r.t);r.mesh.position.copy(q.p).addScaledVector(q.side,r.lane);r.mesh.position.y+=.22;r.mesh.rotation.y=Math.atan2(q.tan.x,q.tan.z);r.mesh.userData.wheels.forEach(w=>w.rotation.x-=r.speed*dt*1.5);let gap=(r.t-state.progress+1)%1;if(gap>.5)gap-=1;if(gap>0)ahead++;});state.position=1+ahead;
 if(state.progress<.03&&state.time-state.lapStart>8){state.lap++;const lap=state.time-state.lapStart;state.bestLap=Math.min(state.bestLap,lap);state.lapStart=state.time;if(state.lap>=3){endRace();return;}say('LAP '+(state.lap+1)+' / 3');}
 $('#speed').textContent=String(Math.round(state.speed*3.6)).padStart(3,'0');$('#speedbar').style.width=(state.speed/74*100)+'%';$('#position').innerHTML=String(state.position).padStart(2,'0')+' <i>/ 06</i>';$('#lap').innerHTML=String(state.lap+1).padStart(2,'0')+' <i>/ 03</i>';$('#time').textContent=fmt(state.time);drawMap();
 const cam=player.position.clone().addScaledVector(f.tan,-9).add(new THREE.Vector3(0,4.8,0));camera.position.lerp(cam,1-Math.exp(-4.5*dt));camera.lookAt(player.position.clone().addScaledVector(f.tan,8).add(new THREE.Vector3(0,1.2,0)));camera.fov=THREE.MathUtils.damp(camera.fov,66+state.speed/74*8,2.5,dt);camera.updateProjectionMatrix();
}
let prev=performance.now();function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-prev)/1000,.04);prev=now;update(dt);renderer.render(scene,camera);}requestAnimationFrame(loop);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
let audio=null,muted=false;function initAudio(){if(audio)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),master=c.createGain();master.gain.value=.18;master.connect(c.destination);const osc=c.createOscillator(),filter=c.createBiquadFilter(),gain=c.createGain();osc.type='sawtooth';filter.type='lowpass';filter.frequency.value=220;gain.gain.value=.0001;osc.connect(filter);filter.connect(gain);gain.connect(master);osc.start();audio={c,master,osc,filter,gain};}
$('#sound').addEventListener('click',()=>{muted=!muted;$('#sound b').textContent=muted?'OFF':'ON';if(audio)audio.master.gain.setTargetAtTime(muted?0:.18,audio.c.currentTime,.08);});
$('#start').addEventListener('click',()=>{initAudio();audio?.c.resume();});$('#again').addEventListener('click',()=>{initAudio();audio?.c.resume();});
setInterval(()=>{if(!audio)return;const t=audio.c.currentTime,v=state.speed/74;audio.osc.frequency.setTargetAtTime(45+v*130,t,.08);audio.filter.frequency.setTargetAtTime(220+v*1300,t,.1);audio.gain.gain.setTargetAtTime(state.mode==='race'&&!muted ? 0.025+v*0.035 : 0.0001,t,.12);},80);
