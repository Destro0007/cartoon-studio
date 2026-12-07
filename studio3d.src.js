
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';

const host=document.querySelector('#viewport');
const scene=new THREE.Scene(); scene.background=new THREE.Color('#151c2a'); scene.fog=new THREE.Fog('#151c2a',12,26);
const camera=new THREE.PerspectiveCamera(35,1,.1,100); camera.position.set(0,2.6,8.6);
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15; host.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement); controls.target.set(0,1.55,0); controls.enableDamping=true;
scene.add(new THREE.HemisphereLight(0xc8ddff,0x443044,2.0));
const key=new THREE.DirectionalLight(0xffe4ca,3.0);key.position.set(4,7,5);key.castShadow=true;scene.add(key);
const rim=new THREE.DirectionalLight(0x78aaff,2.2);rim.position.set(-5,4,-4);scene.add(rim);
const floor=new THREE.Mesh(new THREE.CircleGeometry(5,64),new THREE.MeshStandardMaterial({color:0x222c40,roughness:.85}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(10,20,0x52617c,0x303c52);grid.position.y=-.025;scene.add(grid);
const mat=(color,rough=.55,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
let root,parts={},mats={},clock=new THREE.Clock(),motion='idle',speed=1,intensity=1,blinkUntil=0,characterSettings={};
const sphereGeo=new THREE.SphereGeometry(1,32,24);
function ell(parent,name,pos,scale,material,rot=[0,0,0]){let m=new THREE.Mesh(sphereGeo,material);m.name=name;m.position.set(...pos);m.scale.set(...scale);m.rotation.set(...rot);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function capsule(parent,name,a,b,r,material){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);let mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),16),material);mesh.name=name;mesh.position.copy(A.clone().add(B).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());mesh.castShadow=true;parent.add(mesh);ell(parent,name+' jointA',a,[r,r,r],material);ell(parent,name+' jointB',b,[r,r,r],material);return mesh}
function group(parent,name,pos=[0,0,0]){let g=new THREE.Group();g.name=name;g.position.set(...pos);parent.add(g);return g}
function makeHair(head,style,hairMat){ell(head,'Hair cap',[0,.47,-.01],[.57,.42,.55],hairMat);
 if(style==='long'){for(let i=0;i<13;i++){let x=-.48+i*.08;let strand=ell(head,'Long hair strand',[x,.02,-.23],[.075,.62,.12],hairMat,[0,0,(i-6)*-.035]);strand.position.y=.0;}}
 else if(style==='bob'){for(let i=0;i<11;i++){let a=i/11*Math.PI*2;ell(head,'Bob hair lock',[Math.sin(a)*.49,.05,Math.cos(a)*.43],[.13,.48,.14],hairMat,[0,0,-Math.sin(a)*.15]);}}
 else {for(let i=0;i<15;i++){let a=i/15*Math.PI*2;let p=[Math.cos(a)*.38,.55+Math.random()*.12,Math.sin(a)*.35];let lock=ell(head,'Spiky hair lock',p,[.13,.38,.14],hairMat,[Math.sin(a)*-.55,0,Math.cos(a)*.55]);lock.rotation.x+=.25;}}
}
function buildCharacter(settings={}){
 if(root)scene.remove(root);parts={};mats={};
 const skin=mat(settings.skin||'#f0bd9c',.72),hair=mat(settings.hair||'#20243c',.42),outfit=mat(settings.outfit||'#263e78',.65),accent=mat(settings.accent||'#d8b65c',.38,.25),white=mat('#fff8ef',.25),dark=mat('#171a28',.3),iris=mat(settings.eye||'#39b9ff',.22,.12);
 mats={skin,hair,outfit,accent,white,dark,iris};
 root=group(scene,'AnimeCharacter');
 const scale=settings.height||1;root.scale.y=scale;
 // legs with hip pivots
 for(const side of [-1,1]){
  let s=side<0?'L':'R',hip=group(root,'Hip_'+s,[side*.22,1.05,0]);parts['hip'+s]=hip;
  ell(hip,'Upper leg',[0,-.28,0],[.19,.39,.21],outfit);
  let knee=group(hip,'Knee_'+s,[0,-.56,0]);parts['knee'+s]=knee;
  ell(knee,'Lower leg',[0,-.25,0],[.145,.34,.16],skin);
  ell(knee,'Boot',[0,-.59,.08],[.19,.14,.31],dark);
  ell(knee,'Boot accent',[0,-.52,.18],[.17,.045,.17],accent);
 }
 // torso
 let torso=group(root,'Torso',[0,1.48,0]);parts.torso=torso;
 ell(torso,'Pelvis',[0,-.25,0],[.36,.25,.23],outfit);
 ell(torso,'Waist',[0,.02,0],[.32,.27,.2],outfit);
 ell(torso,'Chest',[0,.39,0],[.48,.43,.27],outfit);
 ell(torso,'Collar',[0,.69,0],[.22,.12,.2],accent);
 // arms
 for(const side of [-1,1]){
  let s=side<0?'L':'R',shoulder=group(torso,'Shoulder_'+s,[side*.48,.48,0]);parts['shoulder'+s]=shoulder;
  ell(shoulder,'Shoulder armour',[side*.03,0,0],[.22,.22,.24],accent);
  capsule(shoulder,'Upper arm',[0,-.05,0],[side*.08,-.42,.02],.13,outfit);
  let elbow=group(shoulder,'Elbow_'+s,[side*.08,-.42,.02]);parts['elbow'+s]=elbow;
  ell(elbow,'Forearm',[0,-.22,.01],[.12,.28,.13],skin);
  ell(elbow,'Wrist',[0,-.47,.01],[.10,.10,.11],accent);
  let hand=group(elbow,'Hand_'+s,[0,-.56,.02]);parts['hand'+s]=hand;
  ell(hand,'Palm',[0,-.02,0],[.105,.13,.07],skin);
  for(let f=0;f<4;f++){let x=(f-1.5)*.045;capsule(hand,'Finger '+f,[x,-.09,0],[x,-.20,.005],.018,skin)}
  capsule(hand,'Thumb',[-side*.08,-.01,0],[-side*.15,-.09,.02],.025,skin);
 }
 // neck and head pivot
 let neck=group(torso,'Neck',[0,.68,0]);ell(neck,'Neck mesh',[0,.10,0],[.14,.22,.14],skin);
 let head=group(neck,'Head',[0,.38,0]);parts.head=head;
 ell(head,'Face',[0,.27,0],[.43,.55,.37],skin);
 ell(head,'Ear L',[-.43,.25,0],[.10,.16,.09],skin);ell(head,'Ear R',[.43,.25,0],[.10,.16,.09],skin);
 ell(head,'Eye white L',[-.17,.34,.323],[.12,.14,.055],white);ell(head,'Eye white R',[.17,.34,.323],[.12,.14,.055],white);
 parts.eyeL=ell(head,'Iris L',[-.17,.33,.374],[.066,.09,.025],iris);parts.eyeR=ell(head,'Iris R',[.17,.33,.374],[.066,.09,.025],iris);
 ell(head,'Pupil L',[-.17,.33,.396],[.031,.055,.012],dark);ell(head,'Pupil R',[.17,.33,.396],[.031,.055,.012],dark);
 ell(head,'Eye shine L',[-.19,.37,.408],[.022,.026,.01],white);ell(head,'Eye shine R',[.15,.37,.408],[.022,.026,.01],white);
 parts.browL=ell(head,'Brow L',[-.17,.52,.32],[.14,.035,.035],hair,[0,0,.08]);parts.browR=ell(head,'Brow R',[.17,.52,.32],[.14,.035,.035],hair,[0,0,-.08]);
 ell(head,'Nose',[0,.20,.36],[.035,.045,.035],skin);
 parts.mouth=ell(head,'Mouth',[0,.06,.353],[.09,.018,.018],dark);
 makeHair(head,settings.hairStyle||'spiky',hair);
 // shoulder sash and chest emblem
 let sash=ell(torso,'Chest sash',[0,.32,.245],[.12,.42,.035],accent,[0,0,-.35]);
 // weapon held by right hand
 const weapon=group(parts.handR,'Weapon',[0,-.10,.03]);parts.weapon=weapon;
 capsule(weapon,'Handle',[0,-.18,0],[0,.24,0],.035,dark);
 ell(weapon,'Guard',[0,.25,0],[.18,.035,.06],accent);
 capsule(weapon,'Blade',[0,.28,0],[0,1.25,0],.045,mat('#cbd9ed',.2,.8));
 ell(weapon,'Blade tip',[0,1.25,0],[.035,.08,.035],mat('#dceaff',.18,.85));
 // simple back hair/ponytail
 if(settings.hairStyle==='ponytail')for(let i=0;i<6;i++)ell(head,'Ponytail segment',[0,.15,-.48-i*.12],[.13,.22,.14],hair,[.25,0,0]);
 applyWeapon(settings.weapon||'sword',settings.weaponScale||1);
 applyExpression(settings.expression||'neutral');
}
function applyWeapon(type,sz=1){if(!parts.weapon)return;parts.weapon.visible=type!=='none';parts.weapon.scale.setScalar(sz);parts.weapon.rotation.z=type==='staff'?-.25:0;if(type==='staff'){parts.weapon.children.forEach(c=>{if(c.name==='Blade')c.material.color.set('#75d9ff')})}}
function applyExpression(e){if(!parts.head)return;let m=parts.mouth,b1=parts.browL,b2=parts.browR;
 m.scale.set(.09,.018,.018);m.position.y=.06;b1.rotation.z=.08;b2.rotation.z=-.08;
 if(e==='happy'){m.scale.y=.045;m.scale.x=.11;m.position.y=.045}
 if(e==='angry'||e==='determined'){b1.rotation.z=-.32;b2.rotation.z=.32;m.scale.y=.012}
 if(e==='sad'){b1.rotation.z=.35;b2.rotation.z=-.35;m.position.y=.035;m.scale.y=.025}
 if(e==='surprised'){m.scale.set(.045,.07,.025);m.position.y=.05}
}
function updateAppearance(){let s={height:+height.value,skin:skinColor.value,hair:hairColor.value,eye:eyeColor.value,outfit:outfitColor.value,accent:accentColor.value,hairStyle:hairStyle.value,weapon:weapon.value,weaponScale:+weaponScale.value,expression:expression.value};characterSettings=s;buildCharacter(s)}
const ids=['height','headSize','shoulders','hairColor','eyeColor','outfitColor','skinColor','accentColor','hairStyle','weapon','weaponScale'];
function updateLabels(){heightVal.textContent=(+height.value).toFixed(2);headVal.textContent=(+headSize.value).toFixed(2);shoulderVal.textContent=(+shoulders.value).toFixed(2);speedVal.textContent=(+speedEl.value).toFixed(1)+'×';intensityVal.textContent=(+intensityEl.value).toFixed(2);weaponVal.textContent=(+weaponScale.value).toFixed(2)}
const height=document.querySelector('#height'),headSize=document.querySelector('#headSize'),shoulders=document.querySelector('#shoulders'),hairColor=document.querySelector('#hairColor'),eyeColor=document.querySelector('#eyeColor'),outfitColor=document.querySelector('#outfitColor'),skinColor=document.querySelector('#skinColor'),accentColor=document.querySelector('#accentColor'),hairStyle=document.querySelector('#hairStyle'),weapon=document.querySelector('#weapon'),weaponScale=document.querySelector('#weaponScale'),expression=document.querySelector('#expression'),speedEl=document.querySelector('#speed'),intensityEl=document.querySelector('#intensity');
ids.forEach(id=>document.getElementById(id).addEventListener('input',()=>{if(['height','hairColor','eyeColor','outfitColor','skinColor','accentColor','hairStyle','weapon','weaponScale'].includes(id))updateAppearance();updateLabels()}));
headSize.addEventListener('input',()=>{if(parts.head)parts.head.scale.setScalar(+headSize.value);updateLabels()});
shoulders.addEventListener('input',()=>{if(parts.torso){parts.shoulderL.position.x=-.48*+shoulders.value;parts.shoulderR.position.x=.48*+shoulders.value}updateLabels()});
expression.addEventListener('change',()=>applyExpression(expression.value));
speedEl.addEventListener('input',()=>{speed=+speedEl.value;updateLabels()});intensityEl.addEventListener('input',()=>{intensity=+intensityEl.value;updateLabels()});
document.querySelector('#generate').onclick=()=>{updateAppearance();setStatus('New procedural character generated.')};
document.querySelector('#randomize').onclick=()=>{const colors=['#20243c','#4b253e','#273d35','#382b59','#8b392e'];hairColor.value=colors[Math.floor(Math.random()*colors.length)];outfitColor.value=colors[Math.floor(Math.random()*colors.length)];eyeColor.value=['#39b9ff','#8ee06e','#b18aff','#ffb65e'][Math.floor(Math.random()*4)];hairStyle.value=['spiky','long','bob','ponytail'][Math.floor(Math.random()*4)];updateAppearance()};
document.querySelector('#reset').onclick=()=>{height.value=1;headSize.value=1;shoulders.value=1;hairColor.value='#20243c';eyeColor.value='#39b9ff';outfitColor.value='#263e78';skinColor.value='#f0bd9c';accentColor.value='#d8b65c';hairStyle.value='spiky';weapon.value='sword';weaponScale.value=1;expression.value='neutral';updateAppearance();headSize.dispatchEvent(new Event('input'));shoulders.dispatchEvent(new Event('input'));updateLabels()};
document.querySelector('#blink').onclick=()=>{blinkUntil=performance.now()+220};
document.querySelector('#motion').onchange=e=>motion=e.target.value;
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{let v=b.dataset.view;let p={front:[0,2.6,8.6],side:[8.6,2.6,0],back:[0,2.6,-8.6],three:[6,3.4,7]}[v];camera.position.set(...p);controls.target.set(0,1.55,0)});
document.querySelector('#home').onclick=()=>{camera.position.set(0,2.6,8.6);controls.target.set(0,1.55,0)};
function setStatus(s){document.querySelector('#status').textContent=s}
function saveJSON(){let data={format:'AnimeCharacterStudioCharacter',version:1,settings:{...characterSettings,headSize:+headSize.value,shoulders:+shoulders.value},motion,speed,intensity};let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});download(blob,'anime-character.json');setStatus('Character settings saved as JSON.')}
function download(blob,name){let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();URL.revokeObjectURL(a.href)}
document.querySelector('#save').onclick=saveJSON;document.querySelector('#load').onclick=()=>document.querySelector('#file').click();
document.querySelector('#file').onchange=async e=>{try{let d=JSON.parse(await e.target.files[0].text());let s=d.settings||{};for(let [k,v] of Object.entries({height:s.height??1,headSize:s.headSize??1,shoulders:s.shoulders??1,hairColor:s.hair||'#20243c',eyeColor:s.eye||'#39b9ff',outfitColor:s.outfit||'#263e78',skinColor:s.skin||'#f0bd9c',accentColor:s.accent||'#d8b65c',hairStyle:s.hairStyle||'spiky',weapon:s.weapon||'sword',weaponScale:s.weaponScale||1,expression:s.expression||'neutral'})){document.getElementById(k).value=v}updateAppearance();headSize.dispatchEvent(new Event('input'));shoulders.dispatchEvent(new Event('input'));setStatus('Character settings loaded.')}catch(err){setStatus('Could not load that JSON file.')}};
document.querySelector('#png').onclick=()=>renderer.domElement.toBlob(b=>download(b,'anime-character.png'));
function animate(t){requestAnimationFrame(animate);let dt=Math.min(clock.getDelta(),.04),time=t*.001*speed*2.4,amp=intensity;
 if(root){let wave=Math.sin(time);root.position.y=0;root.rotation.y=0;
  parts.torso.rotation.set(0,0,0);parts.head.rotation.set(0,0,0);
  ['hipL','hipR','kneeL','kneeR','shoulderL','shoulderR','elbowL','elbowR'].forEach(k=>{if(parts[k])parts[k].rotation.set(0,0,0)});
  if(motion==='idle'){parts.torso.position.y=1.48+Math.sin(time*1.5)*.025*amp;parts.head.rotation.y=Math.sin(time*.6)*.05}
  if(motion==='walk'||motion==='run'){let f=motion==='run'?1.5:1;parts.hipL.rotation.x=Math.sin(time*2)*.48*f*amp;parts.hipR.rotation.x=-Math.sin(time*2)*.48*f*amp;parts.kneeL.rotation.x=Math.max(0,-Math.sin(time*2))*.75*f;parts.kneeR.rotation.x=Math.max(0,Math.sin(time*2))*.75*f;parts.shoulderL.rotation.x=-parts.hipL.rotation.x*.8;parts.shoulderR.rotation.x=-parts.hipR.rotation.x*.8;parts.torso.rotation.z=Math.sin(time*2)*.035;root.position.y=motion==='run'?Math.abs(Math.sin(time*2))*.07:0}
  if(motion==='jump'){root.position.y=Math.max(0,Math.sin((time%3)/3*Math.PI*2))*.75;parts.hipL.rotation.x=-.5;parts.hipR.rotation.x=-.5;parts.shoulderL.rotation.x=-2;parts.shoulderR.rotation.x=-2}
  if(motion==='slash'){parts.shoulderR.rotation.x=-.8+Math.sin(time*2)*.5;parts.shoulderR.rotation.z=-.7+Math.sin(time*2)*.9;parts.elbowR.rotation.x=-.5;parts.torso.rotation.y=Math.sin(time*2)*.35}
  if(motion==='block'){parts.shoulderL.rotation.x=-1.4;parts.shoulderR.rotation.x=-1.4;parts.elbowL.rotation.x=-.8;parts.elbowR.rotation.x=-.8}
  if(motion==='victory'){parts.shoulderL.rotation.z=1.8;parts.shoulderR.rotation.z=-1.8;parts.torso.rotation.z=Math.sin(time)*.025}
  let blink=performance.now()<blinkUntil;if(parts.eyeL){parts.eyeL.scale.y=blink?.008:.09;parts.eyeR.scale.y=blink?.008:.09}
 }
 controls.update();renderer.render(scene,camera)}
function resize(){let w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)}
new ResizeObserver(resize).observe(host);resize();updateAppearance();updateLabels();animate(0);
