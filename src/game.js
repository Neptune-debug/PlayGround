import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const canvas=document.querySelector('#game'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x020405);scene.fog=new THREE.FogExp2(0x020405,.038);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.1,1000);camera.rotation.order='YXZ';
scene.add(new THREE.HemisphereLight(0x4b6570,.12));
const playerLight=new THREE.SpotLight(0x9abdc1,2.8,24,Math.PI*.19,.7,1.4);scene.add(playerLight);scene.add(playerLight.target);
const world=new THREE.Group();scene.add(world);
const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.82,metalness:.12});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),mat(0x101618));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;world.add(floor);
// industrial arena
function box(x,z,sx,sz,h=4,c=0x1a2325){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,h,sz),mat(c));m.position.set(x,h/2,z);m.castShadow=m.receiveShadow=true;world.add(m);return m}
box(0,0,8,8,3.2,0x273134); // objective cover
box(-13,-10,5,18,5,0x192326);box(13,-10,5,18,5,0x192326);box(-13,10,5,18,5,0x192326);box(13,10,5,18,5,0x192326);
box(-28,-22,18,4,6);box(28,22,18,4,6);box(-28,22,4,18,6);box(28,-22,4,18,6);
for(let i=0;i<18;i++){const x=(i%6-2.5)*13,z=(Math.floor(i/6)-1)*16;box(x,z,2,2,1.2,0x303737)}
// central objective glow
const objective=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,.15,32),new THREE.MeshStandardMaterial({color:0x6a5d32,emissive:0x5b4517,emissiveIntensity:2}));objective.position.set(0,.08,0);world.add(objective);
// barriers
[-30,-20,-10,10,20,30].forEach(x=>{const c=0x202829;box(x,-30,2,1,2.5,c);box(x,30,2,1,2.5,c)});
const enemies=[],bots=[];
function makeSoldier(team,i){const g=new THREE.Group();const c=team==='blue'?0x55bec4:0xc94d4d;const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.9,4,8),mat(c));body.position.y=1.1;body.castShadow=true;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.35,12,8),mat(team==='blue'?0x6f9da0:0x9a6262));head.position.y=2.05;g.add(head);const gun=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.9),mat(0x111515));gun.position.set(.48,1.25,.25);g.add(gun);scene.add(g);return g}
for(let i=0;i<4;i++){const g=makeSoldier('blue',i);g.position.set(-25+i*2,0,-20+(i%2)*2);bots.push({g,team:'blue',hp:100,home:g.position.clone(),cool:Math.random()*2})}
for(let i=0;i<5;i++){const g=makeSoldier('red',i);g.position.set(20+(i%3)*3,0,18+(i%2)*4);enemies.push({g,hp:100,alive:true,angle:Math.random()*6.28,cool:Math.random()*2})}
const keys={},pos=new THREE.Vector3(-30,1.7,-25),yaw=0,pitch=0,vel=new THREE.Vector3();let started=false,ammo=24,reserve=144,hp=100,blue=0,red=0,time=300,last=performance.now(),shots=0,killfeed=[],ended=false,spectre=false;
function feed(a,b){const f=document.createElement('div');f.className='feedline';f.innerHTML=`<b>${a}</b> &nbsp;◆&nbsp; <b>${b}</b>`;document.querySelector('#feed').prepend(f);setTimeout(()=>f.remove(),4200)}
camera.position.copy(pos);
document.querySelector('#start').onclick=()=>{document.querySelector('#splash').classList.add('hidden');started=true;canvas.requestPointerLock?.()};
document.addEventListener('pointerlockchange',()=>{});
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR')reload();if(e.code==='KeyE')toggleSpectre()});addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&started){yaw-=e.movementX*.0022;pitch-=e.movementY*.0020;pitch=Math.max(-1.45,Math.min(1.45,pitch))}});
canvas.addEventListener('click',()=>{if(!started)return;if(document.pointerLockElement!==canvas){canvas.requestPointerLock?.();return}shoot()});
function reload(){if(ammo===24||reserve<=0)return;const n=Math.min(24-ammo,reserve);ammo+=n;reserve-=n;updateAmmo()}
function toggleSpectre(){if(!started||ended)return;spectre=!spectre;const panel=document.querySelector('#spectrePanel');panel.style.display=spectre?'block':'none';if(spectre){pitch=-.9;camera.fov=92;camera.updateProjectionMatrix();feed('SPECTRE','LIEN TACTIQUE ÉTABLI')}else{camera.fov=74;camera.updateProjectionMatrix();feed('SPECTRE','LIEN TACTIQUE FERMÉ')}}
function endMatch(){if(ended)return;ended=true;started=false;if(document.pointerLockElement)document.exitPointerLock?.();const win=blue>=red;document.querySelector('#endTitle').textContent=win?'VICTOIRE':'DÉFAITE';document.querySelector('#endDetail').textContent=win?'VANGUARD a sécurisé la zone':'SPECTRA domine l’opération';document.querySelector('#endScreen').classList.add('visible')}
document.querySelector('#restart').onclick=()=>location.reload();
function updateAmmo(){document.querySelector('#ammo').textContent=ammo}
function shoot(){if(ammo<=0)return;ammo--;updateAmmo();const ray=new THREE.Raycaster(camera.position,camera.getWorldDirection(new THREE.Vector3()),0,60);let hit=ray.intersectObjects(enemies.filter(e=>e.alive).map(e=>e.g),true)[0];if(hit){let obj=hit.object;let e=enemies.find(v=>v.g===obj||v.g.children.includes(obj)||v.g.children.includes(obj.parent));if(e){e.hp-=35;if(e.hp<=0){e.alive=false;e.g.visible=false;blue++;document.querySelector('#blueScore').textContent=blue;feed('NIGHT_01','SPECTRA-'+(Math.floor(Math.random()*5)+1));const h=document.querySelector('#hit');h.style.opacity=1;h.style.transform='translate(-50%,-50%) scale(1)';setTimeout(()=>h.style.opacity=0,100)}}}else{const h=document.querySelector('#hit');h.style.opacity=.15;setTimeout(()=>h.style.opacity=0,70}}}
function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function update(dt){if(!started)return;const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));vel.set(0,0,0);if(keys.KeyW||keys.ArrowUp)vel.add(forward);if(keys.KeyS||keys.ArrowDown)vel.sub(forward);if(keys.KeyD||keys.ArrowRight)vel.add(right);if(keys.KeyA||keys.ArrowLeft)vel.sub(right);if(vel.length()){vel.normalize();const speed=(keys.ShiftLeft?7.8:4.5)*dt;pos.addScaledVector(vel,speed);pos.x=Math.max(-38,Math.min(38,pos.x));pos.z=Math.max(-38,Math.min(38,pos.z))}
 camera.position.copy(pos);camera.rotation.set(pitch,yaw,0);playerLight.position.copy(pos);playerLight.target.position.set(pos.x-Math.sin(yaw)*10,pos.y-1,pos.z-Math.cos(yaw)*10);
 enemies.forEach((e,i)=>{if(!e.alive)return;e.angle+=dt*(.18+i*.025);const target=new THREE.Vector3(20*Math.cos(e.angle)+i*2,0,20*Math.sin(e.angle)+i*1.5);const d=target.clone().sub(e.g.position);if(d.length()>.5)e.g.position.addScaledVector(d.normalize(),dt*.8);e.g.lookAt(pos.x,1,pos.z);e.cool-=dt;if(dist(e.g.position,pos)<18&&e.cool<0){e.cool=1.7+Math.random()*2.2;hp-=Math.max(3,9-i);hp=Math.max(0,hp);document.querySelector('#hp').textContent=hp;document.querySelector('#hpBar').style.width=hp+'%';if(hp<=0){hp=100;pos.set(-30,1.7,-25);red++;document.querySelector('#redScore').textContent=red;feed('SPECTRA-'+(i+1),'NIGHT_01')}}});
 bots.forEach((b,i)=>{b.cool-=dt;if(b.cool<0){b.cool=2+Math.random()*3;if(Math.random()<.45){blue++;document.querySelector('#blueScore').textContent=blue}}b.g.lookAt(pos.x,1,pos.z)});
 // soft objective score
 const cap=dist(pos,new THREE.Vector3(0,0,0))<5;if(cap){document.querySelector('#objText').textContent='ZONE CONTRÔLÉE';blue+=dt*.08;document.querySelector('#blueScore').textContent=Math.floor(blue)}else document.querySelector('#objText').textContent='SÉCURISER L\'OBJECTIF';
 time-=dt;if(time<=0){time=0;endMatch()}document.querySelector('#timer').textContent=`${String(Math.floor(time/60)).padStart(2,'0')}:${String(Math.floor(time%60)).padStart(2,'0')}`}
function drawMap(){const c=document.querySelector('#map'),ctx=c.getContext('2d');ctx.fillStyle='#091012';ctx.fillRect(0,0,190,190);ctx.strokeStyle='#2a3a3b';ctx.lineWidth=1;for(let i=0;i<190;i+=19){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,190);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(190,i);ctx.stroke()}ctx.fillStyle='#c7b978';ctx.fillRect(91,91,8,8);ctx.fillStyle='#68d5dc';ctx.beginPath();ctx.arc(95+pos.x*2,95+pos.z*2,3,0,7);ctx.fill();ctx.fillStyle='#d95656';enemies.forEach(e=>{if(e.alive){ctx.beginPath();ctx.arc(95+e.g.position.x*2,95+e.g.position.z*2,2.5,0,7);ctx.fill()}})}
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);drawMap();renderer.render(scene,camera)}requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
