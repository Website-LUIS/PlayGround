import * as THREE from 'three';
import './style.css';

const app=document.querySelector('#app');
app.innerHTML=`<div class="hud"><div class="topbar"><div class="brand">Verdant<span>Archipel de Sable</span></div><div class="location">Sektor 04<b>Der Tropengürtel</b></div></div><div class="compass"></div><div class="weather">WETTER: <b id="weather">Klar</b><br><span id="clock">07:42</span></div><div class="bars"><div class="barrow"><span>GESUND</span><div class="bar health"><i id="healthbar" style="width:92%"></i></div><span class="num" id="healthnum">92</span></div><div class="barrow"><span>AUSDAUER</span><div class="bar stamina"><i id="staminabar" style="width:78%"></i></div><span class="num" id="staminanum">78</span></div><div class="barrow"><span>DURST</span><div class="bar thirst"><i id="thirstbar" style="width:64%"></i></div><span class="num" id="thirstnum">64</span></div><div class="barrow"><span>Hunger</span><div class="bar hunger"><i id="hungerbar" style="width:71%"></i></div><span class="num" id="hungernum">71</span></div></div><div class="objective"><small>AKTUELLES ZIEL</small><strong>Das Wrack untersuchen</strong><div class="distance">1.2 KM</div></div><div class="crosshair"></div><div class="interact" id="interact"><b>E</b> Aufsammeln</div><div class="inventory"><div class="slot"><kbd>1</kbd>⌕</div><div class="slot active"><kbd>2</kbd>▰</div><div class="slot"><kbd>3</kbd>♢</div><div class="slot"><kbd>4</kbd>⚒</div><div class="slot"><kbd>5</kbd>△</div></div><div class="toast" id="toast">Gegenstand eingesammelt</div><div class="mobile-controls"><div class="joystick" id="joystick"><i></i></div><div class="actionbtn jumpbtn" id="jump">↑</div><div class="actionbtn" id="action">AKTION</div></div></div><div class="start" id="start"><div class="startcard"><div class="eyebrow">ÜBERLEBEN // TAG 01</div><h1>VERDANT<em>Das Insel</em></h1><p>Das Flugzeug ist abgestürzt. Der Funk ist tot. Hinter Ihnen liegt nur Dschungel — und etwas bewegt sich zwischen den Bäumen.</p><button class="play" id="play">AUSSETZUNG BEGINNEN</button><div class="hint">WASD · BEWEGEN &nbsp;&nbsp; MAUS · UMSEHEN &nbsp;&nbsp; E · INTERAGIEREN</div></div></div>`;

const scene=new THREE.Scene(); scene.fog=new THREE.FogExp2(0x87978a,.0015);
const camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.1,1500);
camera.position.set(3,19,42); camera.rotation.order='YXZ';
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=.85; renderer.outputColorSpace=THREE.SRGBColorSpace;
app.prepend(renderer.domElement);

const hemi=new THREE.HemisphereLight(0xbfd8c4,0x3f3826,1.8); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1ca,3.1); sun.position.set(-100,140,-60); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-160;sun.shadow.camera.right=160;sun.shadow.camera.top=160;sun.shadow.camera.bottom=-160; scene.add(sun);

// Terrain
const terrainGeo=new THREE.PlaneGeometry(420,420,96,96); terrainGeo.rotateX(-Math.PI/2);
const pos=terrainGeo.attributes.position;
function islandHeight(x,z){const r=Math.sqrt(x*x+z*z); let h=-4+18*(1-Math.pow(r/210,1.35)); h+=Math.sin(x*.035)*2+Math.cos(z*.048)*1.7+Math.sin((x+z)*.08)*.7; if(r>155) h-= (r-155)*.12; return h}
for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,islandHeight(x,z))} pos.needsUpdate=true; terrainGeo.computeVertexNormals();
const terrain=new THREE.Mesh(terrainGeo,new THREE.MeshStandardMaterial({color:0x526348,roughness:.95,vertexColors:false}));terrain.receiveShadow=true;terrain.castShadow=true;scene.add(terrain);

// Sandy beach undercoat
const beachGeo=new THREE.RingGeometry(138,210,64); beachGeo.rotateX(-Math.PI/2); beachGeo.translate(0,-1.2,0); const beach=new THREE.Mesh(beachGeo,new THREE.MeshStandardMaterial({color:0x938d69,roughness:.9,side:THREE.DoubleSide}));beach.receiveShadow=true;scene.add(beach);

// Ocean
const oceanGeo=new THREE.PlaneGeometry(1800,1800,110,110); oceanGeo.rotateX(-Math.PI/2); const ocean=new THREE.Mesh(oceanGeo,new THREE.MeshPhysicalMaterial({color:0x1e6268,roughness:.18,metalness:.15,transparent:true,opacity:.92,clearcoat:.7,clearcoatRoughness:.12,side:THREE.DoubleSide}));ocean.position.y=-1.5;scene.add(ocean);

// Sky dome gradient via large sphere
const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{top:{value:new THREE.Color(0x557a79)},bottom:{value:new THREE.Color(0xc9c2a4)}},vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 top;uniform vec3 bottom;varying vec3 v;void main(){float m=smoothstep(-.15,.7,v.y);gl_FragColor=vec4(mix(bottom,top,m),1.0);}'}));scene.add(sky);

// trees
const trunkMat=new THREE.MeshStandardMaterial({color:0x51422c,roughness:.9}); const leafMat=new THREE.MeshStandardMaterial({color:0x29472f,roughness:.86});
const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.32,0.55,5,6),trunkMat,180); const crowns=new THREE.InstancedMesh(new THREE.ConeGeometry(3.2,7,7),leafMat,180);
let seed=28;function rnd(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}
const dummy=new THREE.Object3D();let ti=0;
for(let i=0;i<220&&ti<180;i++){let x=(rnd()-.5)*300,z=(rnd()-.5)*300,r=Math.sqrt(x*x+z*z);if(r<55||r>160||Math.abs(z)>145)continue;let y=islandHeight(x,z);if(y<3)continue;dummy.position.set(x,y+2.5,z);dummy.rotation.y=rnd()*6;dummy.scale.set(.7+rnd*.8,1+rnd*.7,.7+rnd*.8);dummy.updateMatrix();trunks.setMatrixAt(ti,dummy.matrix);dummy.position.y=y+6.6;dummy.updateMatrix();crowns.setMatrixAt(ti,dummy.matrix);ti++}
trunks.count=ti;crowns.count=ti;trunks.castShadow=crowns.castShadow=true;trunks.receiveShadow=crowns.receiveShadow=true;scene.add(trunks,crowns);

// rocks
const rockMat=new THREE.MeshStandardMaterial({color:0x66665a,roughness:.94});for(let i=0;i<90;i++){let x=(rnd()-.5)*270,z=(rnd()-.5)*270,r=Math.sqrt(x*x+z*z);if(r>178)continue;let m=new THREE.Mesh(new THREE.DodecahedronGeometry(.5+rnd()*2.2,0),rockMat);m.position.set(x,islandHeight(x,z)+.2,z);m.scale.y=.5+rnd();m.rotation.set(rnd()*2,rnd()*6,rnd());m.castShadow=m.receiveShadow=true;scene.add(m)}

// palms around beach
const palmMat=new THREE.MeshStandardMaterial({color:0x6f4f2d,roughness:.9});const palmLeaf=new THREE.MeshStandardMaterial({color:0x3d713f,roughness:.8,side:THREE.DoubleSide});
for(let i=0;i<38;i++){let a=rnd()*Math.PI*2,r=112+rnd()*23,x=Math.cos(a)*r,z=Math.sin(a)*r,y=islandHeight(x,z);let palm=new THREE.Group();for(let k=0;k<7;k++){let seg=new THREE.Mesh(new THREE.CylinderGeometry(.25,.38,1.8,7),palmMat);seg.position.set(Math.sin(k*.12)*k*.12,k*1.65,0);seg.rotation.z=-.12;seg.castShadow=true;palm.add(seg)}for(let k=0;k<8;k++){let fr=new THREE.Mesh(new THREE.SphereGeometry(.12,5,4),palmLeaf);fr.scale.set(3.8,.08,.8);let a2=k*Math.PI/4;fr.position.set(Math.cos(a2)*2.5,11.7,Math.sin(a2)*2.5);fr.rotation.z=a2*.2;fr.rotation.y=-a2;fr.castShadow=true;palm.add(fr)}palm.position.set(x,y,z);palm.rotation.y=rnd()*6;palm.scale.setScalar(.8+rnd()*.5);scene.add(palm)}

// Plane wreck
const wreck=new THREE.Group();const fus=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.5,12,10),new THREE.MeshStandardMaterial({color:0xaaa697,roughness:.72,metalness:.18}));fus.rotation.z=Math.PI/2;fus.rotation.y=.2;fus.position.y=3;wreck.add(fus);const wing=new THREE.Mesh(new THREE.BoxGeometry(11,.18,4),new THREE.MeshStandardMaterial({color:0x898777,roughness:.7,metalness:.22}));wing.rotation.y=.2;wing.position.set(-1,3,-.5);wreck.add(wing);const fireMat=new THREE.MeshBasicMaterial({color:0xff7b31,transparent:true,opacity:.85});for(let i=0;i<12;i++){let f=new THREE.Mesh(new THREE.SphereGeometry(.25+rnd()*.55,6,4),fireMat);f.position.set(rnd()*9-5,1.3+rnd()*2,rnd()*5-2);wreck.add(f)}wreck.position.set(-18,islandHeight(-18,18)+.5,18);wreck.rotation.y=-.55;scene.add(wreck);

// Cabin and bunker marker
for(let i=0;i<4;i++){let p=[[-64,-55],[62,-70],[128,25],[-120,70]][i];let cabin=new THREE.Group();let base=new THREE.Mesh(new THREE.BoxGeometry(7,4,6),new THREE.MeshStandardMaterial({color:0x5b4c36,roughness:.9}));base.position.y=2;cabin.add(base);let roof=new THREE.Mesh(new THREE.ConeGeometry(5.8,3,4),new THREE.MeshStandardMaterial({color:0x3b392f,roughness:.9}));roof.position.y=5.5;roof.rotation.y=Math.PI/4;cabin.add(roof);cabin.position.set(p[0],islandHeight(p[0],p[1]),p[1]);cabin.rotation.y=rnd()*6;scene.add(cabin)}

// Animals — boars/deer
const animals=[];const animalMat=new THREE.MeshStandardMaterial({color:0x4b3a29,roughness:.9});for(let i=0;i<8;i++){let g=new THREE.Group();let body=new THREE.Mesh(new THREE.DodecahedronGeometry(1.2,1),animalMat);body.scale.set(1.5,.8,.9);body.position.y=1.1;g.add(body);let head=new THREE.Mesh(new THREE.DodecahedronGeometry(.65,0),animalMat);head.position.set(1.5,.9,0);g.add(head);let x=-35+rnd()*100,z=-20+rnd()*90,gx=g;gx.position.set(x,islandHeight(x,z),z);gx.userData={vx:(rnd()-.5)*.05,vz:(rnd()-.5)*.05};scene.add(gx);animals.push(gx)}

// clouds
const cloudMat=new THREE.MeshStandardMaterial({color:0xd8ddd2,transparent:true,opacity:.36,roughness:1,depthWrite:false});const clouds=[];for(let c=0;c<15;c++){let cloud=new THREE.Group();for(let j=0;j<5;j++){let p=new THREE.Mesh(new THREE.SphereGeometry(5+rnd()*7,8,6),cloudMat);p.position.set(j*7,rnd()*3,rnd()*4);p.scale.y=.35;cloud.add(p)}cloud.position.set((rnd()-.5)*600,75+rnd()*30,(rnd()-.5)*500);scene.add(cloud);clouds.push(cloud)}

// particles rain
const rainGeo=new THREE.BufferGeometry();const rainArr=new Float32Array(900*3);for(let i=0;i<rainArr.length;i+=3){rainArr[i]=(rnd()-.5)*180;rainArr[i+1]=rnd()*90;rainArr[i+2]=(rnd()-.5)*180}rainGeo.setAttribute('position',new THREE.BufferAttribute(rainArr,3));const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xbfd0c8,size:.12,transparent:true,opacity:.45}));scene.add(rain);

let keys={},yaw=0,pitch=-.03,started=false,stamina=78,thirst=64,hunger=71,health=92,velocityY=0,onGround=true;
const start=document.querySelector('#start');document.querySelector('#play').onclick=()=>{started=true;start.classList.add('hidden');renderer.domElement.requestPointerLock?.()};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')interact()});addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0025;pitch-=e.movementY*.002;pitch=Math.max(-1.45,Math.min(1.35,pitch))}});
renderer.domElement.addEventListener('click',()=>{if(started)renderer.domElement.requestPointerLock?.()});

let joy={x:0,y:0};const joyEl=document.querySelector('#joystick');joyEl.addEventListener('pointerdown',e=>{joyEl.setPointerCapture(e.pointerId);updateJoy(e)});joyEl.addEventListener('pointermove',e=>{if(e.buttons)updateJoy(e)});joyEl.addEventListener('pointerup',()=>{joy.x=joy.y=0});function updateJoy(e){let r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;joy.x=(e.clientX-cx)/46;joy.y=(e.clientY-cy)/46;let l=Math.hypot(joy.x,joy.y);if(l>1){joy.x/=l;joy.y/=l}}document.querySelector('#action').onclick=interact;document.querySelector('#jump').onclick=()=>{if(onGround)velocityY=7.2};

function interact(){const dist=camera.position.distanceTo(wreck.position);if(dist<18){showToast('Notfallvorrat gefunden');health=Math.min(100,health+8);keys.KeyE=false}}
function showToast(t){let el=document.querySelector('#toast');el.textContent=t;el.classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>el.classList.remove('show'),1800)}

const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);let dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
// ocean waves
const op=oceanGeo.attributes.position;for(let i=0;i<op.count;i++){let x=op.getX(i),z=op.getZ(i);op.setY(i,Math.sin(x*.018+t*.7)*.22+Math.cos(z*.024+t*.55)*.16)}op.needsUpdate=true;
// move camera
camera.rotation.set(pitch,yaw,0);let forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));let right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));let move=new THREE.Vector3();let sx=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x,sz=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y;move.addScaledVector(right,sx).addScaledVector(forward,-sz);if(move.length()>1)move.normalize();let sprint=(keys.ShiftLeft||keys.ShiftRight)&&stamina>2&&move.length()>.1;let speed=sprint?16:7;if(move.length())stamina=Math.max(0,stamina-dt*(sprint?7:0));else stamina=Math.min(100,stamina+dt*3);camera.position.addScaledVector(move,speed*dt);
let ground=islandHeight(camera.position.x,camera.position.z)+2.05;if(!onGround||camera.position.y>ground){velocityY-=16*dt;camera.position.y+=velocityY*dt;if(camera.position.y<=ground){camera.position.y=ground;velocityY=0;onGround=true}else onGround=false}else{camera.position.y=ground}
if(camera.position.x<-205||camera.position.x>205||camera.position.z<-205||camera.position.z>205){camera.position.x*=.995;camera.position.z*=.995}
// animal roam
animals.forEach(a=>{a.position.x+=a.userData.vx;a.position.z+=a.userData.vz;a.position.y=islandHeight(a.position.x,a.position.z);if(Math.abs(a.position.x)>145||Math.abs(a.position.z)>145){a.userData.vx*=-1;a.userData.vz*=-1}a.rotation.y=Math.atan2(a.userData.vz,a.userData.vx)});
clouds.forEach(c=>{c.position.x+=dt*.35;if(c.position.x>500)c.position.x=-500});rain.position.copy(camera.position);rain.position.y=0;const rp=rain.geometry.attributes.position.array;for(let i=1;i<rp.length;i+=3){rp[i]-=28*dt;if(rp[i]<-3)rp[i]=75};rain.geometry.attributes.position.needsUpdate=true;
// HUD updates
thirst=Math.max(0,thirst-dt*.12);hunger=Math.max(0,hunger-dt*.05);document.querySelector('#staminabar').style.width=stamina+'%';document.querySelector('#staminanum').textContent=Math.round(stamina);document.querySelector('#thirstbar').style.width=thirst+'%';document.querySelector('#thirstnum').textContent=Math.round(thirst);document.querySelector('#hungerbar').style.width=hunger+'%';document.querySelector('#hungernum').textContent=Math.round(hunger);document.querySelector('#healthbar').style.width=health+'%';document.querySelector('#healthnum').textContent=health;
let el=document.querySelector('#interact');el.style.display=camera.position.distanceTo(wreck.position)<18?'block':'none';
// light + clock
sun.position.x=-100+Math.sin(t*.015)*40;renderer.render(scene,camera)}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
