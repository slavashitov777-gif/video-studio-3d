
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {WebGLPathTracer,PhysicalCamera} from 'three-gpu-pathtracer';
import { RBTEX } from "./textures-data.js";

const $=id=>document.getElementById(id);
const M='https://cdn.jsdelivr.net/gh/';
// ---------- справочники ----------
const TYPES={
  soft:{n:'Софтбокс',ic:'▢',w:.9,h:.9,soft:.85},octa:{n:'Октобокс',ic:'⬣',w:1.3,h:1.3,soft:1},strip:{n:'Стрипбокс',ic:'▯',w:.35,h:1.4,soft:.6},
  dish:{n:'Тарелка',ic:'◉',w:.55,h:.55,soft:.45},fresnel:{n:'Френель',ic:'◎',w:.22,h:.22,soft:.08},panel:{n:'LED-панель',ic:'▭',w:.6,h:.35,soft:.5},
  ring:{n:'Кольцевой',ic:'◯',w:.5,h:.5,soft:.4},big:{n:'Потолочная панель',ic:'▬',w:3.2,h:1.6,soft:1},tube:{n:'Астера',ic:'┃',w:.05,h:1,soft:.3,nostand:1},
  foam:{n:'Пена',ic:'▯',w:1,h:1.2,soft:1,passive:1},flag:{n:'Флаг',ic:'■',w:.6,h:.75,soft:0,passive:1}
};
const EN={soft:'large softbox',octa:'octabox',strip:'strip softbox',dish:'beauty dish',fresnel:'fresnel spotlight',panel:'LED panel',ring:'ring light',big:'large overhead panel',tube:'vertical LED tube light (Astera)',foam:'white foam board bounce',flag:'black flag for negative fill'};
const GELS=[['нет',null],['красный',0xff2a1a],['оранжевый',0xff7a1e],['розовый',0xff2bc0],['синий',0x2a5cff],['бирюзовый',0x1ad8ff],['зелёный',0x33ff5a]];
const BGS=[['Белый',0xd8d8d8],['Серый',0x5a5a5e],['Тёмный',0x1c1c1e],['Чёрный',0x050505],['Синий',0x1a2c55],['Бежевый',0xb59a7a]];
const SUBJ={girl:{t:[0,1.45,0],cam:[0,1.5,4.2],free:[3.2,2.6,5.2],foc:70},car:{t:[0,.6,0],cam:[4.5,1.2,6.5],free:[7,4,8],foc:40},room:{t:[0,.6,0],cam:[0,1.3,5.2],free:[5,3.5,6],foc:32}};
const L=(o)=>Object.assign({type:'soft',on:true,pos:[-1.3,2.1,1.3],pow:100,k:5600,gel:0,aim:true},o);
// схема в стиле «Света»: роль, тип, угол вокруг модели, расстояние, высота, мощность, температура, гель, нацелен на модель
const A=(role,type,az,dist,h,pow,k,gel,aim)=>{const a=az*Math.PI/180;return L({role,type,pos:[+(Math.sin(a)*dist).toFixed(2),h,+(Math.cos(a)*dist).toFixed(2)],pow:pow||100,k:k||5600,gel:gel||0,aim:aim!==false});};
const PRE={
 girl:[
  ['Рембрандт','треугольник света на щеке',{L:[A('Ключевой','soft',-50,1.4,2.1,120,5200),A('Отражатель','foam',45,1.3,1.5)],bg:2,en:'Rembrandt lighting',d:'<b>Ключ сбоку и сверху под 45°.</b> На теневой щеке остаётся светлый треугольник под глазом. Драматичный, живописный портрет. Заполняет только пена, тени глубокие.'}],
  ['Бабочка','Paramount, тень под носом',{L:[A('Ключевой','dish',0,1.25,2.3,110),A('Фон','soft',180,1.3,1.2,35,5600,0,false)],bg:2,en:'butterfly Paramount lighting',d:'<b>Ключ прямо по оси камеры и высоко.</b> Под носом тень в форме бабочки, скулы подчёркнуты. Классика голливудского и бьюти-портрета.'}],
  ['Петля','тень носа петлёй на щеке',{L:[A('Ключевой','soft',-35,1.4,1.95,110),A('Заполняющий','soft',40,1.8,1.6,28)],bg:2,en:'loop lighting',d:'<b>Ключ на 30–40° и чуть выше глаз.</b> Тень от носа падает петлёй вниз на щеку и не соединяется с тенью щеки. Самая универсальная и мягкая схема для лица.'}],
  ['Сплит','половина лица в тени',{L:[A('Ключевой','strip',-90,1.2,1.7,110),A('Флаг','flag',75,.9,1.6)],bg:3,en:'split lighting',d:'<b>Ключ ровно сбоку, 90°.</b> Лицо делится пополам на свет и тень. Флаг с другой стороны убирает отражённый свет, тень становится плотной.'}],
  ['Ракушка','clamshell: сверху и снизу',{L:[A('Ключевой','dish',0,1.2,2.15,100),A('Снизу','foam',0,.85,1.0)],bg:0,en:'clamshell beauty lighting',d:'<b>Ключ сверху по оси и пена снизу.</b> Тени на лице почти исчезают, кожа ровная, в глазах два блика. Бьюти, косметика, обложки.'}],
  ['Три точки','ключ, заполнение, контровой',{L:[A('Ключевой','soft',-40,1.5,2,110),A('Заполняющий','soft',45,2,1.7,30),A('Контровой','strip',150,1.5,2.1,100,6200)],bg:2,en:'classic three-point lighting',d:'<b>Ключевой, заполняющий и контровой.</b> Ключ рисует форму, заполняющий смягчает тени, контровой отделяет модель от фона светящимся контуром. База интервью и видео.'}],
  ['Контровой','силуэт с контуром',{L:[A('Контровой Л','strip',-140,1.2,1.9,120),A('Контровой П','strip',140,1.2,1.9,120)],bg:3,en:'dramatic rim lighting, silhouette',d:'<b>Два контровых сзади-сбоку.</b> Лицо почти в тени, по краям головы и плеч светящийся контур. Атмосфера, тайна, спорт и музыка.'}],
  ['Низкий ключ','low key, много тени',{L:[A('Ключевой','dish',-65,1.4,2,90,4800),A('Флаг','flag',60,1,1.6)],bg:3,en:'low-key lighting, deep shadows',d:'<b>Один узкий источник и чёрный фон.</b> Свет падает только на часть лица, остальное растворяется в темноте. Флаг не даёт свету отразиться обратно. Нуар, драма, премиум-реклама.'}],
  ['Высокий ключ','high key, светло',{L:[A('Ключевой','octa',0,1.7,1.95,100),A('Заполняющий','soft',-60,1.8,1.5,45),A('Фон Л','soft',-160,1.6,1.4,80,5600,0,false),A('Фон П','soft',160,1.6,1.4,80,5600,0,false)],bg:0,en:'high-key lighting, bright clean white background',d:'<b>Большой мягкий свет спереди и засвеченный белый фон.</b> Почти без теней, свежо и чисто. Медицина, бьюти, e-commerce.'}],
  ['Неон','цветные гели',{L:[A('Розовый','strip',-75,1.2,1.75,120,5600,3),A('Бирюзовый','strip',75,1.2,1.75,120,5600,5)],bg:3,en:'neon lighting, magenta and cyan colored gels',d:'<b>Два источника с цветными фильтрами по бокам.</b> Розовый и бирюзовый смешиваются на лице. Клипы, киберпанк, ночной город.'}],
  ['Окно','мягкий дневной свет',{L:[A('Окно','octa',-70,1.6,1.8,120,6200),A('Пена','foam',70,1.2,1.5)],bg:2,en:'soft window light, natural daylight',d:'<b>Огромный мягкий источник сбоку, как окно.</b> Плавный переход от света к тени, пена с другой стороны мягко подсвечивает тень. Лайфстайл, интервью, документалка.'}],
  ['Снизу','хоррор, свет снизу',{L:[A('Снизу','fresnel',10,.9,.9,80,3800)],bg:3,en:'underlighting, horror style',d:'<b>Источник ниже лица.</b> Тени ложатся вверх, черты становятся неестественными и пугающими. Хоррор и стилизация.'}],
  ['Астеры','неоновые трубки рядом',{L:[A('Астера розовая','tube',-55,1.1,1.45,110,5600,3),A('Астера бирюзовая','tube',125,1.2,1.45,110,5600,5),A('Ключевой','soft',-25,1.8,2,35,5200)],bg:3,en:'two vertical neon LED tubes, magenta and cyan, floating in frame',d:'<b>Две вертикальные LED-трубки по бокам, одна спереди, другая сзади.</b> Цветной контур и цветные блики в глазах, трубки можно оставить прямо в кадре. Клипы, фэшн, ночной город.'}],
  ['Кольцевой','бьюти, блик-кольцо',{L:[A('Кольцо','ring',0,1.4,1.55,70)],bg:1,en:'ring light beauty lighting, ring catchlight',d:'<b>Кольцевой свет вокруг объектива.</b> Тени почти нет, в глазах круглый блик. Блогеры, бьюти, макияж.'}]],
 car:[
  ['Верхняя панель','классика автосъёмки',{en:'large overhead softbox car studio lighting',d:'<b>Огромная панель над машиной и два стрипа по бокам.</b> На капоте и крыше длинный ровный блик, стрипы рисуют линию борта. Классика рекламы авто.',L:[L({type:'big',pos:[0,4.2,0],pow:160}),L({type:'strip',pos:[-4,1.6,2.5],pow:60}),L({type:'strip',pos:[4,1.6,-2.5],pow:60})],bg:2}],
  ['Контровой','силуэт и блики по кузову',{en:'dramatic rim lighting on the car body, dark studio',d:'<b>Два мощных источника сзади.</b> Машина почти чёрная, по контуру кузова светятся блики. Тизеры и премиум-ролики.',L:[L({type:'strip',pos:[-3.5,2.2,-3],pow:180}),L({type:'strip',pos:[3.5,2.2,-3],pow:180})],bg:3}],
  ['Закат','тёплый низкий свет',{en:'warm low sunset light, golden hour',d:'<b>Жёсткий тёплый свет низко сбоку и холодное заполнение.</b> Длинные блики и контраст тёплого и холодного, как на закате.',L:[L({type:'fresnel',pos:[-5,1.2,2],pow:220,k:3000}),L({type:'soft',pos:[4,2.5,3],pow:30,k:7500})],bg:4}],
  ['Студия хай-ки','всё ровно и светло',{en:'bright high-key studio car photography, white background',d:'<b>Верхняя панель и два октобокса спереди на белом фоне.</b> Всё ровно и светло, видно каждую деталь. Каталоги и e-commerce.',L:[L({type:'big',pos:[0,4.2,0],pow:140}),L({type:'octa',pos:[-4,2,4],pow:80}),L({type:'octa',pos:[4,2,4],pow:80})],bg:0}]],
 room:[
  ['Окно','дневной свет сбоку',{en:'soft daylight from a large window, interior photography',d:'<b>Большой холодный источник сбоку, как окно.</b> Мягкие тени, естественный дневной вид интерьера.',L:[L({type:'big',pos:[-4,2.2,1],pow:150,k:6500}),L({type:'soft',pos:[3,1.6,3],pow:20})],bg:5}],
  ['Вечер','тёплые лампы',{en:'warm evening practical lights, cozy interior',d:'<b>Несколько тёплых источников с разных сторон.</b> Уютный вечерний свет, глубокие тени по углам.',L:[L({type:'fresnel',pos:[-2,2.4,2],pow:90,k:2900}),L({type:'dish',pos:[2.5,1.8,1],pow:50,k:3200})],bg:2}],
  ['Каталог','ровный свет для мебели',{en:'even catalog lighting for furniture, soft shadows',d:'<b>Два октобокса спереди и панель сверху.</b> Ровный свет без провалов, честный цвет ткани. Каталоги мебели.',L:[L({type:'octa',pos:[-2.5,2.4,3],pow:90}),L({type:'octa',pos:[2.5,2.4,3],pow:70}),L({type:'big',pos:[0,4,0],pow:60})],bg:0}]]
};
// ---------- рендер ----------
const vp=$('vp');
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.VSMShadowMap;renderer.shadowMap.autoUpdate=false;
vp.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x050505);
const freeCam=new THREE.PerspectiveCamera(40,1,.05,200);
const photoCam=new PhysicalCamera(20,1.5,.05,200);photoCam.fStop=5.6;photoCam.apertureBlades=0;
let view='free';
const orbit=new OrbitControls(freeCam,renderer.domElement);orbit.enableDamping=true;orbit.maxPolarAngle=Math.PI*.495;
const tc=new TransformControls(freeCam,renderer.domElement);tc.setSize(.8);const ui=new THREE.Scene();ui.add(tc);
tc.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;});
tc.addEventListener('objectChange',()=>{onMoved();});
// высота камеры живёт отдельно: стрелка вверх меняет её от значения на начало перетаскивания
let camH0=1.5;tc.addEventListener('mouseDown',()=>{camH0=camRig.userData.h||1.5;});
// второй гизмо: кольца поворота для источников, флага и пены, видны вместе со стрелками
const tc2=new TransformControls(freeCam,renderer.domElement);tc2.setMode('rotate');tc2.setSize(.62);(tc.parent||scene).add(tc2);
tc2.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;});
tc2.addEventListener('objectChange',()=>{const L=sel&&sel.userData.L;if(!L)return;L.o.aim=false;L.o.rot=L.head.quaternion.toArray();applyLight(L);presetIdx=-1;drawPre();drawProps();dirty(true);});
const hemi=new THREE.HemisphereLight(0xffffff,0x222222,.12);scene.add(hemi);
const pmrem=new THREE.PMREMGenerator(renderer);
// циклорама
const cycMat=new THREE.MeshStandardMaterial({color:0x1c1c1e,roughness:.92});
function cyclorama(){const s=new THREE.Shape(),R=2.5;s.moveTo(14,0);s.lineTo(-6+R,0);s.absarc(-6+R,R,R,-Math.PI/2,-Math.PI,true);s.lineTo(-6,9);s.lineTo(-6.05,9);s.lineTo(-6.05,0);s.lineTo(14,-.01);
  const g=new THREE.ExtrudeGeometry(s,{depth:24,bevelEnabled:false,curveSegments:24});g.translate(0,0,-12);const m=new THREE.Mesh(g,cycMat);m.rotation.y=-Math.PI/2;m.receiveShadow=true;return m;}
scene.add(cyclorama());
// окружение для отражений: только светящиеся панели и фон
const envScene=new THREE.Scene();envScene.background=new THREE.Color(0x0a0a0a);
const envBg=new THREE.Mesh(new THREE.SphereGeometry(30,24,12),new THREE.MeshBasicMaterial({color:0x1c1c1e,side:THREE.BackSide}));envScene.add(envBg);
// фотокамера на штативе
const camRig=new THREE.Group();scene.add(camRig);
(function(){const mb=new THREE.MeshStandardMaterial({color:0x111111,roughness:.5,metalness:.3});const body=new THREE.Mesh(new THREE.BoxGeometry(.16,.11,.09),mb);const lens=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.12,24),mb);lens.rotation.x=Math.PI/2;lens.position.z=-.1;
  const head=new THREE.Group();head.add(body,lens);head.name='camHead';camRig.add(head);const leg=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,8),mb);leg.name='camLeg';camRig.add(leg);camRig.userData.kind='camera';})();
// ---------- источники ----------
let lights=[],sel=null,subjKey='girl',subjRoot=null,target=new THREE.Vector3(),bgIdx=2,presetIdx=0;
function kelvin(k){const t=k/100;let r,g,b;if(t<=66){r=255;g=99.47*Math.log(t)-161.12;b=t<=19?0:138.52*Math.log(t-10)-305.04;}else{r=329.7*Math.pow(t-60,-.1332);g=288.12*Math.pow(t-60,-.0755);b=255;}
  return new THREE.Color(Math.min(255,Math.max(0,r))/255,Math.min(255,Math.max(0,g))/255,Math.min(255,Math.max(0,b))/255);}
function lcolor(o){const c=kelvin(o.k);if(o.gel){const g=new THREE.Color(GELS[o.gel][1]);c.multiply(g);}return c;}
const standMat=new THREE.MeshStandardMaterial({color:0x222224,roughness:.6,metalness:.5});
function buildHead(type){const T=TYPES[type],g=new THREE.Group(),shell=new THREE.MeshStandardMaterial({color:0x151517,roughness:.7});let face;
  if(T.passive){const fl=type==='flag';face=new THREE.Mesh(new THREE.BoxGeometry(T.w,T.h,fl?.015:.04),new THREE.MeshStandardMaterial({color:fl?0x070707:0xf4f4f2,roughness:fl?1:.92}));face.castShadow=face.receiveShadow=true;
    if(fl){const fr=new THREE.Mesh(new THREE.BoxGeometry(T.w+.04,T.h+.04,.01),new THREE.MeshStandardMaterial({color:0x2a2a2c,roughness:.6,metalness:.5}));fr.position.z=-.012;g.add(fr);}face.name='face';g.add(face);return g;}
  const em=new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,roughness:1});
  if(type==='octa'){const b=new THREE.Mesh(new THREE.CylinderGeometry(T.w/2,.12,.45,8,1,true),shell);b.rotation.x=-Math.PI/2;b.position.z=-.22;g.add(b);face=new THREE.Mesh(new THREE.CircleGeometry(T.w/2,8),em);}
  else if(type==='dish'){const b=new THREE.Mesh(new THREE.CylinderGeometry(T.w/2,.1,.2,32,1,true),new THREE.MeshStandardMaterial({color:0xdddddd,metalness:.8,roughness:.3,side:THREE.DoubleSide}));b.rotation.x=-Math.PI/2;b.position.z=-.1;g.add(b);face=new THREE.Mesh(new THREE.CircleGeometry(T.w/2*.92,32),em);face.position.z=-.08;}
  else if(type==='ring'){face=new THREE.Mesh(new THREE.TorusGeometry(T.w/2,.03,12,48),em);}
  else if(type==='fresnel'){const b=new THREE.Mesh(new THREE.BoxGeometry(.3,.3,.35),shell);b.position.z=-.18;g.add(b);face=new THREE.Mesh(new THREE.CircleGeometry(T.w/2,32),em);face.position.z=.005;}
  else if(type==='tube'){face=new THREE.Mesh(new THREE.CylinderGeometry(.024,.024,T.h,20),em);const capM=new THREE.MeshStandardMaterial({color:0x1a1a1c,roughness:.5,metalness:.6});[-1,1].forEach(s=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.028,.028,.05,20),capM);c.position.y=s*(T.h/2+.02);g.add(c);});}
  else{const d=type==='panel'||type==='big'?.05:.4;const b=new THREE.Mesh(new THREE.BoxGeometry(T.w,T.h,d),shell);b.position.z=-d/2-.005;g.add(b);face=new THREE.Mesh(new THREE.PlaneGeometry(T.w*.96,T.h*.96),em);}
  face.name='face';g.add(face);return g;}
function makeLight(o){
  const grp=new THREE.Group();grp.userData.kind='light';grp.position.fromArray(o.pos);
  const head=buildHead(o.type);head.name='head';grp.add(head);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,1,8),standMat);pole.name='pole';grp.add(pole);
  const legs=new THREE.Group();legs.name='legs';for(let i=0;i<3;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,.55,6),standMat);l.position.set(Math.cos(i*2.094)*.2,.2,Math.sin(i*2.094)*.2);l.rotation.z=Math.cos(i*2.094)*.75;l.rotation.x=-Math.sin(i*2.094)*.75;legs.add(l);}grp.add(legs);
  const spot=new THREE.SpotLight(0xffffff,10,0,Math.PI/2.6,1,2);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-.0004;spot.shadow.normalBias=.02;spot.shadow.blurSamples=16;spot.shadow.camera.near=.2;spot.shadow.camera.far=30;
  grp.add(spot);grp.add(spot.target);
  const envFace=buildHead(o.type).getObjectByName('face').clone();envFace.material=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});envScene.add(envFace);
  let tl=null,tls=null;const T=TYPES[o.type];if(o.type==='fresnel'){spot.radius=.1;}else if(o.type==='tube'){tls=[0,1,2].map(i=>{const a=i*2*Math.PI/3,r=new THREE.RectAreaLight(0xffffff,1,.045,T.h*.96);r.rotation.y=a;r.position.set(-Math.sin(a)*.03,0,-Math.cos(a)*.03);head.add(r);return r;});tl=tls[0];}else if(!T.passive){tl=new THREE.RectAreaLight(0xffffff,1,T.w*.96,T.h*.96);tl.isCircular=['octa','dish','ring'].includes(o.type);if(tl.isCircular)tl.width=tl.height=T.w*(o.type==='dish'?.92:1);tl.rotation.y=Math.PI;tl.position.z=o.type==='dish'?-.07:.012;head.add(tl);}
  const L={o,grp,head,spot,envFace,tl,tls:tls||(tl?[tl]:[])};grp.userData.L=L;scene.add(grp);lights.push(L);applyLight(L);return L;}
function applyLight(L){const o=L.o,T=TYPES[o.type],g=L.grp,p=g.position;
  let tgt=o.aim?target.clone():new THREE.Vector3(p.x*.4,1.4,-6);
  g.updateMatrixWorld(true);if(!o.aim&&o.rot){L.head.quaternion.fromArray(o.rot);g.updateMatrixWorld(true);tgt=L.head.localToWorld(new THREE.Vector3(0,0,3));}else if(T.nostand){const hp=L.head.getWorldPosition(new THREE.Vector3());L.head.lookAt(tgt.x,hp.y,tgt.z);}else L.head.lookAt(tgt);g.updateMatrixWorld(true);
  const pole=g.getObjectByName('pole'),legs=g.getObjectByName('legs');const hgt=Math.max(.05,p.y);
  const tall=o.type!=='big'&&!T.nostand&&p.y<3.6;pole.visible=legs.visible=tall;pole.scale.y=hgt;pole.position.y=-hgt/2;legs.position.y=-hgt;
  if(T.passive){g.visible=o.on;L.spot.castShadow=false;L.spot.angle=Math.PI/2.3;L.spot.penumbra=1;L.spot.decay=2;return;}
  const c=lcolor(o);L.spot.color.copy(c);const area=T.w*T.h;const I=o.on?o.pow/100*40*Math.max(.6,Math.sqrt(area)+.4):0;L.spot.intensity=I;
  L.tls.forEach(r=>{r.color.copy(c);r.intensity=I*AREAK/(r.width*r.height*(r.isCircular?Math.PI/4:1))/L.tls.length;});
  L.spot.position.set(0,0,0);L.spot.target.position.copy(g.worldToLocal(tgt.clone()));L.spot.angle=o.type==='fresnel'?Math.PI/6:o.type==='big'?Math.PI/2.2:Math.PI/2.8;L.spot.penumbra=o.type==='fresnel'?.35:1;
  L.spot.shadow.radius=2+T.soft*28;L.spot.castShadow=o.on;
  const face=L.head.getObjectByName('face');face.material.emissive.copy(o.on?c.clone().multiplyScalar(1.6):new THREE.Color(0x111111));
  L.envFace.visible=o.on;L.envFace.material.color.copy(c.clone().multiplyScalar(o.pow/100*4));L.envFace.position.copy(face.getWorldPosition(new THREE.Vector3()));L.envFace.quaternion.copy(face.getWorldQuaternion(new THREE.Quaternion()));L.envFace.scale.set(1,1,1);
}
// в 3D-превью модификаторы считаются приближённо: пена собирает свет приборов и светит обратно мягким пятном,
// флаг забирает общий свет со своей стороны. В трассировке это не нужно: там отражения честные
const _n=new THREE.Vector3(),_P=new THREE.Vector3(),_d=new THREE.Vector3(),_f=new THREE.Vector3();
function updatePassive(){const act=lights.filter(L=>L.o.on&&!TYPES[L.o.type].passive);
  lights.forEach(L=>{const T=TYPES[L.o.type];if(!T.passive)return;const face=L.head.getObjectByName('face');L.grp.updateMatrixWorld(true);
    face.getWorldPosition(_P);_n.set(0,0,1).transformDirection(face.matrixWorld);
    const aimP=_P.clone().addScaledVector(_n,3);L.spot.position.copy(L.grp.worldToLocal(_P.clone().addScaledVector(_n,.05)));L.spot.target.position.copy(L.grp.worldToLocal(aimP));
    if(!L.o.on){L.spot.intensity=0;L.envFace.visible=false;return;}
    if(L.o.type==='flag'){L.spot.color.set(0xffffff);L.spot.intensity=-Math.min(3,hemi.intensity*14)*T.w*T.h;
      L.envFace.visible=true;L.envFace.material.color.set(0x000000);}
    else{let r=0,g=0,b=0;act.forEach(A=>{A.head.getWorldPosition(_d);const dir=_d.clone().sub(_P),d2=Math.max(.25,dir.lengthSq());dir.normalize();
        const cb=Math.max(0,_n.dot(dir));_f.set(0,0,1).transformDirection(A.head.matrixWorld);const cl=Math.max(0,-_f.dot(dir));const k=A.spot.intensity*cb*Math.pow(cl,1.5)/d2;
        r+=A.spot.color.r*k;g+=A.spot.color.g*k;b+=A.spot.color.b*k;});
      const m=Math.max(r,g,b,1e-6),E=m*.85*T.w*T.h*.9;L.spot.color.setRGB(r/m,g/m,b/m);L.spot.intensity=Math.min(60,E);
      L.envFace.visible=E>.05;L.envFace.material.color.setRGB(r/m,g/m,b/m).multiplyScalar(Math.min(3,E/8));}
    L.envFace.position.copy(_P);L.envFace.quaternion.copy(face.getWorldQuaternion(new THREE.Quaternion()));});}
function removeLight(L){L.tls.forEach(r=>r.removeFromParent());scene.remove(L.grp);envScene.remove(L.envFace);L.spot.dispose&&L.spot.dispose();lights=lights.filter(x=>x!==L);if(sel===L.grp)select(null);}
let envRT=null,envDirty=true;
function rebuildEnv(){envBg.material.color.copy(cycMat.color).multiplyScalar(.6);if(envRT)envRT.dispose();envRT=pmrem.fromScene(envScene,0.02,.1,100);scene.environment=envRT.texture;envDirty=false;}
let need=true,sceneDirty=true,lightsDirty=false,envOnly=false,dirtyAt=0;
function dirty(env){need=true;drawMap();renderer.shadowMap.needsUpdate=true;if(env)envDirty=true;sceneDirty=true;dirtyAt=performance.now();}
function dirtyL(){need=true;drawMap();renderer.shadowMap.needsUpdate=true;envDirty=true;lightsDirty=true;}
function onMoved(){const o=sel&&sel.userData;if(!o)return;if(o.kind==='light'){const L=o.L;L.grp.position.y=Math.max(.3,L.grp.position.y);L.o.pos=L.grp.position.toArray();applyLight(L);presetIdx=-1;drawPre();drawProps();}
  if(o.kind==='camera'){camRig.userData.h=Math.max(.3,Math.min(5,camRig.position.y));syncCam();drawProps();}if(o.kind==='subject'){}dirty(true);}
// ---------- объекты съёмки ----------
const gltf=new GLTFLoader();const draco=new DRACOLoader();draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/libs/draco/gltf/');gltf.setDRACOLoader(draco);
const cache={};
function load(url){
  let localUrl = url;
  if (/ferrari\.glb/i.test(url)) localUrl = './assets/models/ferrari.glb';
  else if (/GlamVelvetSofa\.glb/i.test(url)) localUrl = './assets/models/GlamVelvetSofa.glb';
  else if (/SheenChair\.glb/i.test(url)) localUrl = './assets/models/SheenChair.glb';
  else if (/DiffuseTransmissionPlant\.glb/i.test(url)) localUrl = './assets/models/DiffuseTransmissionPlant.glb';

  if (!cache[url]) {
    cache[url] = new Promise((ok, no) => {
      gltf.load(localUrl, g => ok(g), undefined, () => {
        gltf.load(url, g => ok(g), undefined, no);
      });
    });
  }
  return cache[url];
}
function prep(obj){obj.traverse(m=>{if(m.isLight)m.visible=false;if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});return obj;}
function fitHeight(obj,h){const b=new THREE.Box3().setFromObject(obj),s=b.getSize(new THREE.Vector3());obj.scale.multiplyScalar(h/s.y);const b2=new THREE.Box3().setFromObject(obj),c=b2.getCenter(new THREE.Vector3());obj.position.x-=c.x;obj.position.z-=c.z;obj.position.y-=b2.min.y;}
function fitLength(obj,l){const b=new THREE.Box3().setFromObject(obj),s=b.getSize(new THREE.Vector3());obj.scale.multiplyScalar(l/Math.max(s.x,s.z));const b2=new THREE.Box3().setFromObject(obj),c=b2.getCenter(new THREE.Vector3());obj.position.x-=c.x;obj.position.z-=c.z;obj.position.y-=b2.min.y;}
// обзорная камера: со стороны фотокамеры, дальше и выше, чуть сбоку
function freeHome(){const c=camRig.position,dx=c.x-target.x,dz=c.z-target.z,len=Math.hypot(dx,dz)||1,a=Math.atan2(dx,dz)+.32,R=len*1.5+(subjKey==='girl'?2.6:3.5);
  freeCam.position.set(target.x+Math.sin(a)*R,target.y+(subjKey==='girl'?1.7:2.6),target.z+Math.cos(a)*R);orbit.target.copy(target);orbit.update();need=true;}
function resetCam(){if(subjKey==='girl'){camS=1;camA=0;placeCam();}else{camRig.position.set(SUBJ[subjKey].cam[0],0,SUBJ[subjKey].cam[2]);camRig.userData.h=SUBJ[subjKey].cam[1];const fo=$('foc');fo.value=SUBJ[subjKey].foc;fo.dispatchEvent(new Event('input'));syncCam();}
  const ap=$('ap');ap.value=4;ap.dispatchEvent(new Event('input'));freeHome();if(view==='cam')setView('free');dirty();}
$('resC').onclick=resetCam;$('resS').onclick=()=>{if(subjRoot)subjRoot.rotation.set(0,0,0);const a=$('amb'),e=$('exp');a.value=12;a.dispatchEvent(new Event('input'));e.value=0;e.dispatchEvent(new Event('input'));setSubject(subjKey);};
async function setSubject(k){
  subjKey=k;$('load').innerHTML='<span>Загружаю…</span>';$('load').style.display='flex';select(null);drawGM();
  if(subjRoot){scene.remove(subjRoot);}
  const root=new THREE.Group();root.userData.kind='subject';
  try{
    if(k==='girl'){const m=girlModel==='rb'?await loadGirl():await loadGlbGirl(GM.find(g=>g[0]===girlModel));root.add(m);}
    else if(k==='car'){const g=await load(M+'mrdoob/three.js@r161/examples/models/gltf/ferrari.glb');const m=g.scene.children[0]?g.scene:g.scene;prep(m);
      m.traverse(x=>{if(x.isMesh&&x.material){const n=(x.material.name||'')+(x.name||'');if(/body/i.test(n)){x.material=new THREE.MeshPhysicalMaterial({color:0xb01010,metalness:.9,roughness:.25,clearcoat:1,clearcoatRoughness:.03});}
        if(/glass/i.test(n)){x.material=new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:.25,roughness:0,transmission:1});}}});
      fitLength(m,4.5);m.rotation.y=Math.PI*1.25;root.add(m);}
    else{const [s,c,p]=await Promise.all([load(M+'KhronosGroup/glTF-Sample-Assets@main/Models/GlamVelvetSofa/glTF-Binary/GlamVelvetSofa.glb'),load(M+'KhronosGroup/glTF-Sample-Assets@main/Models/SheenChair/glTF-Binary/SheenChair.glb'),load(M+'KhronosGroup/glTF-Sample-Assets@main/Models/DiffuseTransmissionPlant/glTF-Binary/DiffuseTransmissionPlant.glb')]);
      const sofa=prep(s.scene.clone());fitLength(sofa,2.1);sofa.position.z-=.4;
      const ch=prep(c.scene.clone());fitHeight(ch,.95);ch.position.x+=1.7;ch.position.z+=.5;ch.rotation.y=-.7;
      const pl=prep(p.scene.clone());fitHeight(pl,1.3);pl.position.x-=1.6;pl.position.z-=.6;
      const rug=new THREE.Mesh(new THREE.CircleGeometry(1.6,48),new THREE.MeshStandardMaterial({color:0x8a7a66,roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.set(.2,.004,.4);rug.receiveShadow=true;
      root.add(sofa,ch,pl,rug);}
  }catch(e){$('load').innerHTML='<span>Не удалось загрузить модель</span>';return;}
  root.traverse(x=>{if(x.isMesh)(Array.isArray(x.material)?x.material:[x.material]).forEach(mt=>{if('envMapIntensity' in mt)mt.envMapIntensity=k==='car'?1:k==='girl'?.15:.35;});});
  subjRoot=root;scene.add(root);target.fromArray(SUBJ[k].t);
  orbit.target.copy(target);
  const fo=$('foc');fo.value=SUBJ[k].foc;fo.dispatchEvent(new Event('input'));
  camRig.position.set(SUBJ[k].cam[0],0,SUBJ[k].cam[2]);camRig.userData.h=SUBJ[k].cam[1];syncCam();
  if(k==='girl'){camS=1;camA=0;placeCam();}drawCamChips();
  applyPreset(0);setBg(0);freeHome();drawPre();$('load').style.display='none';dirty(true);
}

// девушка: Microsoft Rocketbox (MIT), текстуры сжаты и вшиты в страницу
import { FLATN } from "./textures-data.js";
import { RBFBX_DATA } from "./model-data.js";
function base64ToArrayBuffer(base64) {
  const binary_string = window.atob(base64);
  const len = binary_string.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary_string.charCodeAt(i);
  }
  return bytes.buffer;
}

let girlP = null, girlM = null;
function loadGirl() {
  if (girlP) return girlP.then(m => m);
  girlP = new Promise((ok, no) => {
    const mgr = new THREE.LoadingManager();
    mgr.setURLModifier(u => /body_color/i.test(u) ? RBTEX.body : /head_color/i.test(u) ? RBTEX.head : /opacity_color/i.test(u) ? RBTEX.opa : /\.tga$/i.test(u) ? FLATN : u);
    mgr.addHandler(/\.tga$/i, new THREE.TextureLoader(mgr));
    mgr.onLoad = () => {
      if (!girlM) return;
      girlM.traverse(x => {
        if (x.isMesh) {
          (Array.isArray(x.material) ? x.material : [x.material]).forEach(o => {
            if (o.map && o.map.image && /^data:image\/png/.test(o.map.image.src || '')) {
              o.alphaTest = 0.5;
              o.side = THREE.DoubleSide;
              o.roughness = 0.8;
              o.needsUpdate = true;
            }
          });
        }
      });
      dirty();
    };

    function processFbx(m) {
      m.traverse(x => {
        if (x.isMesh) {
          x.castShadow = x.receiveShadow = true;
          const mats = Array.isArray(x.material) ? x.material : [x.material];
          const nm = mats.map(o => {
            const op = o.map && o.map.image && /png/.test(o.map.image.src || '');
            if (o.map) o.map.colorSpace = THREE.SRGBColorSpace;
            return new THREE.MeshStandardMaterial({
              map: o.map || null,
              color: 0xffffff,
              roughness: op ? 0.8 : 0.62,
              metalness: 0,
              transparent: false,
              alphaTest: op ? 0.5 : 0,
              side: op ? THREE.DoubleSide : THREE.FrontSide
            });
          });
          x.material = Array.isArray(x.material) ? nm : nm[0];
        }
      });
      // руки из T-позы вниз
      const la = m.getObjectByName('Bip01_L_UpperArm') || m.getObjectByName('Bip01 L UpperArm');
      const ra = m.getObjectByName('Bip01_R_UpperArm') || m.getObjectByName('Bip01 R UpperArm');
      m.updateMatrixWorld(true);
      const wz = new THREE.Vector3(0, 0, 1);
      const rotW = (b, ang) => {
        const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
        const ax = wz.clone().applyQuaternion(pq).normalize();
        b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, ang));
        b.updateMatrixWorld(true);
      };
      const fw = new THREE.Vector3();
      m.getWorldDirection(fw);
      const sgn = fw.z >= 0 ? 1 : -1;
      if (la) rotW(la, -ARM * sgn);
      if (ra) rotW(ra, ARM * sgn);
      m.updateMatrixWorld(true);
      bakeSkinned(m);
      m.updateMatrixWorld(true);
      fitHeight(m, 1.68);
      girlM = m;
      ok(m);
    }

    try {
      if (typeof RBFBX_DATA !== 'undefined' && RBFBX_DATA) {
        const buf = base64ToArrayBuffer(RBFBX_DATA);
        const m = new FBXLoader(mgr).parse(buf, '');
        processFbx(m);
        return;
      }
    } catch (e) {
      console.warn('Parsing embedded FBX failed:', e);
    }

    new FBXLoader(mgr).load('./assets/models/Female_Adult_01.fbx', processFbx, undefined, () => {
      new FBXLoader(mgr).load('https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Avatars/Adults/Female_Adult_01/Export/Female_Adult_01.fbx', processFbx, undefined, no);
    });
  });
  return girlP;
}
// трассировщик не понимает меш с массивом материалов: запекаем позу и режем на меши по материалам
function bakeSkinned(root){const list=[];root.traverse(x=>{if(x.isSkinnedMesh)list.push(x);});root.updateMatrixWorld(true);
  list.forEach(sm=>{sm.skeleton.update();if(!sm.geometry.attributes.normal)sm.geometry.computeVertexNormals();const g=sm.geometry,pos=g.attributes.position,nor=g.attributes.normal,n=pos.count,P=new Float32Array(n*3),N=new Float32Array(n*3),a=new THREE.Vector3(),b=new THREE.Vector3(),nn=new THREE.Vector3();
    for(let i=0;i<n;i++){a.fromBufferAttribute(pos,i);nn.fromBufferAttribute(nor,i);b.copy(a).addScaledVector(nn,.01);sm.applyBoneTransform(i,a);sm.applyBoneTransform(i,b);P[i*3]=a.x;P[i*3+1]=a.y;P[i*3+2]=a.z;b.sub(a).normalize();N[i*3]=b.x;N[i*3+1]=b.y;N[i*3+2]=b.z;}
    const mats=Array.isArray(sm.material)?sm.material:[sm.material],groups=g.groups.length?g.groups:[{start:0,count:n,materialIndex:0}],grp=new THREE.Group();grp.position.copy(sm.position);grp.quaternion.copy(sm.quaternion);grp.scale.copy(sm.scale);
    let uv=null;if(g.attributes.uv){const ua=g.attributes.uv;uv=new Float32Array(n*2);for(let i=0;i<n;i++){uv[i*2]=ua.getX(i);uv[i*2+1]=ua.getY(i);}}
    // индексированная геометрия с одним материалом (GLB): оставляем индекс как есть
    if(g.index&&mats.length===1&&!g.groups.length){const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.BufferAttribute(P,3));ng.setAttribute('normal',new THREE.BufferAttribute(N,3));if(uv)ng.setAttribute('uv',new THREE.BufferAttribute(uv,2));ng.setIndex(g.index.clone());
      const me=new THREE.Mesh(ng,mats[0]);me.castShadow=me.receiveShadow=true;me.frustumCulled=false;grp.add(me);sm.parent.add(grp);sm.parent.remove(sm);return;}
    mats.forEach((mt,mi)=>{const idx=[];groups.forEach(gr=>{if(gr.materialIndex===mi)for(let k=gr.start;k<gr.start+gr.count;k++)idx.push(k);});if(!idx.length)return;
      const take=(src,sz)=>{const arr=new Float32Array(idx.length*sz);idx.forEach((v,j)=>{for(let c=0;c<sz;c++)arr[j*sz+c]=src[v*sz+c];});return new THREE.BufferAttribute(arr,sz);};
      const ng=new THREE.BufferGeometry();ng.setAttribute('position',take(P,3));ng.setAttribute('normal',take(N,3));if(uv)ng.setAttribute('uv',take(uv,2));
      const me=new THREE.Mesh(ng,mt);me.castShadow=me.receiveShadow=true;grp.add(me);});
    sm.parent.add(grp);sm.parent.remove(sm);});}
const ARM=0.8;const AREAK=1,AMBK=.5;
// реалистичные модели девушки: MetaHuman (Epic, экспорт в GLB) и MetaPerson (Avatar SDK). Копии лежат в media/3d
const GM=[['mh','MetaHuman','https://creategamecharacters.github.io/metahuman-to-glb/characters/ada/ada.glb','53 МБ'],['mp','MetaPerson','https://cdn.jsdelivr.net/gh/avatarsdk/metaperson-loader-threejs@main/public/models/sample_avatar.glb','11 МБ'],['rb','Rocketbox',null,'']];
let girlModel='rb';const glbGirls={};
// модель берём из папки media/3d рядом со страницей; если браузер не пускает к файлам, качаем один раз и храним в памяти браузера
const LOCAL3D={mh:'media/3d/metahuman_ada.glb',mp:'media/3d/metaperson_sample.glb'};
function idb(){return new Promise((ok,no)=>{try{const r=indexedDB.open('cnp3d',1);r.onupgradeneeded=()=>r.result.createObjectStore('glb');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}catch(e){no(e);}});}
async function idbGet(k){try{const db=await idb();return await new Promise(ok=>{const q=db.transaction('glb').objectStore('glb').get(k);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null);});}catch(e){return null;}}
async function idbPut(k,v){try{const db=await idb();db.transaction('glb','readwrite').objectStore('glb').put(v,k);}catch(e){}}
async function fetchBuf(url,label){const r=await fetch(url);if(!r.ok)throw new Error(r.status);const total=+r.headers.get('content-length')||0;if(!r.body||!total)return await r.arrayBuffer();
  const rd=r.body.getReader(),parts=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;$('load').innerHTML=`<span>Загружаю ${label}: ${Math.round(got/total*100)}%</span>`;}
  const b=new Uint8Array(got);let o=0;for(const q of parts){b.set(q,o);o+=q.length;}return b.buffer;}
async function loadGlbBuf(g){let buf=null;
  try{if(LOCAL3D[g[0]])buf=await fetchBuf(LOCAL3D[g[0]],g[1]+' из папки');}catch(e){buf=null;}
  if(!buf){buf=await idbGet(g[0]);if(buf)$('load').innerHTML=`<span>${g[1]} из памяти браузера…</span>`;}
  if(!buf){buf=await fetchBuf(g[2],g[1]+', '+g[3]);idbPut(g[0],buf);}
  $('load').innerHTML=`<span>Собираю ${g[1]}…</span>`;
  return await new Promise((ok,no)=>gltf.parse(buf,'',ok,no));}
function loadGlbGirl(g){if(glbGirls[g[0]])return glbGirls[g[0]];
  $('load').innerHTML='<span>Загружаю '+g[1]+', '+g[3]+'…</span>';
  glbGirls[g[0]]=loadGlbBuf(g).then(gl=>{const m=gl.scene;
    m.traverse(x=>{if(!x.isMesh)return;x.castShadow=x.receiveShadow=true;x.frustumCulled=false;
      (Array.isArray(x.material)?x.material:[x.material]).forEach(mt=>{const n=(mt.name||'').toLowerCase();mt.vertexColors=false;mt.needsUpdate=true;
        // тёмная плёнка поверх глаз из экспорта MetaHuman только мешает
        if(/eyeshell|eyeedge|saliva|cornea/.test(n)&&mt.transparent){mt.visible=false;mt.opacity=0;}
        // волосы, брови, ресницы: вырез по альфе вместо полупрозрачности, чтобы не мерцали
        else if(mt.transparent&&mt.map){mt.transparent=false;mt.alphaTest=.4;mt.depthWrite=true;}
        if(mt.map)mt.map.anisotropy=8;});});
    if(g[0]==='mh')fixMH(m);else if(g[0]==='mp')armsDown(m,'LeftArm','RightArm',1.2);
    m.updateMatrixWorld(true);if(typeof bakeSkinned==='function')bakeSkinned(m);m.updateMatrixWorld(true);
    fitHeight(m,1.68);return m;});
  return glbGirls[g[0]];}
// экспорт MetaHuman кладёт в цвет служебные маски: собираем материалы заново по параметрам из mh_materials.json
function alphaFromR(tex){const im=tex&&tex.image;if(!im)return null;const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
  const D=x.getImageData(0,0,c.width,c.height),a=D.data;for(let i=0;i<a.length;i+=4){const v=a[i];a[i+1]=a[i+2]=v;a[i+3]=255;}x.putImageData(D,0,0);const t=new THREE.CanvasTexture(c);t.flipY=tex.flipY;t.wrapS=tex.wrapS;t.wrapT=tex.wrapT;t.anisotropy=8;return t;}
function eyeTex(pu,pv){const N=1024,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle='#f3efe9';x.fillRect(0,0,N,N);
  const cx=pu*N,cy=pv*N,R=.142*N;let gr=x.createRadialGradient(cx,cy,.02*N,cx,cy,R);gr.addColorStop(0,'#7a4c33');gr.addColorStop(.55,'#6b4029');gr.addColorStop(.86,'#3f2414');gr.addColorStop(1,'#1d0f06');
  x.fillStyle=gr;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();x.strokeStyle='rgba(160,110,70,.35)';x.lineWidth=2;for(let i=0;i<90;i++){const a=i/90*Math.PI*2;x.beginPath();x.moveTo(cx+Math.cos(a)*.05*N,cy+Math.sin(a)*.05*N);x.lineTo(cx+Math.cos(a+.05)*.12*N,cy+Math.sin(a+.05)*.12*N);x.stroke();}
  gr=x.createRadialGradient(cx,cy,.026*N,cx,cy,.04*N);gr.addColorStop(0,'#050505');gr.addColorStop(1,'rgba(5,5,5,0)');x.fillStyle=gr;x.beginPath();x.arc(cx,cy,.04*N,0,7);x.fill();
  const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const MHC={slacks:[.031,.031,.031],shirt:[.16,.16,.16],shs:[.03,.06,.13]};
function fixMH(m){
  m.traverse(x=>{if(!x.isMesh)return;(Array.isArray(x.material)?x.material:[x.material]).forEach(mt=>{const n=(mt.name||'').toLowerCase();
    const cl=n.includes('slacks')?'slacks':n.includes('shirt')?'shirt':n.includes('shs_')?'shs':null;
    if(cl){mt.map=null;mt.color.setRGB(...MHC[cl]);mt.roughness=cl==='shirt'?.55:.8;mt.needsUpdate=true;return;}
    if(/hair|eyebrow|eyelash/.test(n)){const src=mt.map||mt.alphaMap;const al=alphaFromR(src);mt.map=null;mt.alphaMap=al;mt.transparent=false;mt.alphaTest=.35;mt.depthWrite=true;mt.side=THREE.DoubleSide;
      if(/hair/.test(n)){mt.color.setRGB(.037,.022,.013);mt.roughness=.55;}else if(/eyebrow/.test(n)){mt.color.setRGB(.02,.015,.01);}else{mt.color.setRGB(.05,.04,.03);mt.roughness=.7;}
      if('specularIntensity' in mt)mt.specularIntensity=.4;mt.needsUpdate=true;return;}
    if(/eyeleft|eyeright/.test(n)){const L=n.includes('left');mt.map=eyeTex(L?.4884:.5088,L?.5037:.5043);mt.color.set(0xffffff);mt.roughness=.08;if('clearcoat' in mt){mt.clearcoat=1;mt.clearcoatRoughness=.03;}mt.needsUpdate=true;return;}
    // кожа: карта шероховатости из экспорта почти пустая и даёт «мокрый» блеск, ставим матовость живой кожи
    if(/head_shader|body/.test(n)){mt.metalnessMap=null;mt.roughnessMap=null;mt.metalness=0;mt.roughness=.58;if('specularIntensity' in mt)mt.specularIntensity=.3;if('clearcoat' in mt)mt.clearcoat=0;if('ior' in mt)mt.ior=1.4;mt.needsUpdate=true;}});});
  // руки из A-позы чуть ниже: все копии костей плеча во всех скелетах
  m.updateMatrixWorld(true);const wz=new THREE.Vector3(0,0,1);
  m.traverse(b=>{if(!b.isBone)return;const nm=b.name.replace(/_\d+$/,'');const s=nm==='upperarm_l'?-1:nm==='upperarm_r'?1:0;if(!s)return;
    const pq=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();const ax=wz.clone().applyQuaternion(pq).normalize();b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax,s*.5));b.updateMatrixWorld(true);});}
// сворачивание карточек: запоминаем, какие свернуты
(function(){const cards=[...document.querySelectorAll('.side .card')],KEY='cnpStudioCol';let st={};try{st=JSON.parse(localStorage.getItem(KEY)||'{}');}catch(e){}
  cards.forEach((c,i)=>{c.dataset.ci=i;if(st[i])c.classList.add('col');});
  const save=()=>{const o={};cards.forEach((c,i)=>{if(c.classList.contains('col'))o[i]=1;});try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}};
  document.querySelector('.side').addEventListener('click',e=>{const h=e.target.closest('.card>.h:first-child');if(!h||e.target.closest('button,input,.chip'))return;h.parentNode.classList.toggle('col');save();});
  
  $('sideT').onclick=()=>{const a=document.querySelector('.app');a.classList.toggle('noside');$('sideT').textContent=a.classList.contains('noside')?'Показать панель':'Скрыть панель';};})();
function armsDown(m,l,r,ang){m.updateMatrixWorld(true);const wz=new THREE.Vector3(0,0,1);m.traverse(b=>{if(!b.isBone)return;const nm=b.name.replace(/_\d+$/,'');const s=nm===l?-1:nm===r?1:0;if(!s)return;const pq=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(wz.clone().applyQuaternion(pq).normalize(),s*ang));b.updateMatrixWorld(true);});}
function drawGM(){}

// мини-схема сверху: свет, модификаторы, камера, модель; кружки можно тянуть
const MMR={girl:4,car:8.5,room:7};const MMC=['#FFCD29','#0088FF','#FF375F','#30D158','#BF5AF2','#FF9F0A','#64D2FF','#FF6961','#AC8E68','#5E5CE6'];
function mmXY(x,z){const r=MMR[subjKey]||5,s=100/r;return [110+x*s,110+z*s];}
function drawMap(){updatePassive();const S=$('mmS');if(!S)return;const r=MMR[subjKey]||5,s=100/r;let g='';
  for(let k=1;k<=3;k++)g+=`<circle cx="110" cy="110" r="${k*100/3}" fill="none" stroke="#2A2A2A"/>`;
  const wy=mmXY(0,-6)[1];if(wy>2)g+=`<rect x="6" y="${wy-4}" width="208" height="4" rx="2" fill="#${BGS[bgIdx][1].toString(16).padStart(6,'0')}" stroke="#3A3A3C"/>`;
  const cp=mmXY(camRig.position.x,camRig.position.z),ang=Math.atan2(target.z-camRig.position.z,target.x-camRig.position.x),fv=photoCam.fov*photoCam.aspect*Math.PI/180/1.1;
  g+=`<polygon points="${cp[0]},${cp[1]} ${cp[0]+Math.cos(ang-fv/2)*70},${cp[1]+Math.sin(ang-fv/2)*70} ${cp[0]+Math.cos(ang+fv/2)*70},${cp[1]+Math.sin(ang+fv/2)*70}" fill="#fff" opacity=".07"/>`;
  lights.forEach((L,i)=>{const p=L.grp.position,q=mmXY(p.x,p.z),T=TYPES[L.o.type],on=L.o.on,isS=sel===L.grp;const tg=L.o.aim?mmXY(target.x,target.z):mmXY(p.x*.4,-6);
    const dir=Math.atan2(tg[1]-q[1],tg[0]-q[0]),w=Math.max(6,T.w*s)/2,ux=-Math.sin(dir),uy=Math.cos(dir);
    if(T.passive)g+=`<g opacity="${on?1:.35}"><line x1="${q[0]-ux*w}" y1="${q[1]-uy*w}" x2="${q[0]+ux*w}" y2="${q[1]+uy*w}" stroke="${L.o.type==='flag'?'#000':'#f4f4f2'}" stroke-width="5" stroke-linecap="round"/><rect data-i="${i}" x="${q[0]-8}" y="${q[1]-8}" width="16" height="16" rx="4" fill="${L.o.type==='flag'?'#111':'#f4f4f2'}" stroke="${isS?'#0088FF':'#3A3A3C'}" stroke-width="2"/><text x="${q[0]}" y="${q[1]+3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="${L.o.type==='flag'?'#fff':'#0D0D0D'}" pointer-events="none">${i+1}</text></g>`;
    else{const c='#'+lcolor(L.o).getHexString();g+=`<g opacity="${on?1:.35}"><line x1="${q[0]}" y1="${q[1]}" x2="${tg[0]}" y2="${tg[1]}" stroke="${c}" stroke-dasharray="3 4" opacity=".55"/><line x1="${q[0]-ux*w}" y1="${q[1]-uy*w}" x2="${q[0]+ux*w}" y2="${q[1]+uy*w}" stroke="${c}" stroke-width="4" stroke-linecap="round"/><circle data-i="${i}" cx="${q[0]}" cy="${q[1]}" r="${isS?10:8.5}" fill="${MMC[i%MMC.length]}" stroke="${isS?'#fff':'#0D0D0D'}" stroke-width="2"/><text x="${q[0]}" y="${q[1]+3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="#0D0D0D" pointer-events="none">${i+1}</text></g>`;}});
  const t=mmXY(target.x,target.z);g+=`<circle cx="${t[0]}" cy="${t[1]}" r="${subjKey==='girl'?7:subjKey==='car'?0:0}" fill="#2A2A2A" stroke="#888"/>`;
  if(subjKey==='car')g+=`<rect x="${t[0]-1.0*s}" y="${t[1]-2.25*s}" width="${2*s}" height="${4.5*s}" rx="${.5*s}" fill="#2A2A2A" stroke="#888" transform="rotate(${-225} ${t[0]} ${t[1]})"/>`;
  if(subjKey==='room')g+=`<rect x="${t[0]-1.05*s}" y="${t[1]-.85*s}" width="${2.1*s}" height="${.9*s}" rx="${.3*s}" fill="#2A2A2A" stroke="#888"/>`;
  g+=`<g data-cam="1" transform="translate(${cp[0]},${cp[1]}) rotate(${ang*180/Math.PI+90})"><rect x="-8" y="-4" width="16" height="11" rx="2.5" fill="#fff"/><rect x="-3.5" y="-8" width="7" height="5" rx="1" fill="#fff"/></g>`;
  S.innerHTML=g;}
(function(){const S=$('mmS');let dr=null;
  const toW=e=>{const b=S.getBoundingClientRect(),r=MMR[subjKey]||5;return [((e.clientX-b.left)/b.width*220-110)*r/100,((e.clientY-b.top)/b.height*220-110)*r/100];};
  S.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-i],[data-cam]');if(!c)return;dr=c.dataset.cam?'cam':+c.dataset.i;if(dr!=='cam')select(lights[dr].grp);S.setPointerCapture(e.pointerId);e.preventDefault();});
  S.addEventListener('pointermove',e=>{if(dr===null)return;const w=toW(e);if(dr==='cam'){camRig.position.x=w[0];camRig.position.z=w[1];syncCam();}else{const L=lights[dr];L.grp.position.x=w[0];L.grp.position.z=w[1];L.o.pos=L.grp.position.toArray();applyLight(L);presetIdx=-1;drawPre();}dirty(true);});
  S.addEventListener('pointerup',()=>{dr=null;drawList();});
  $('mmT').onclick=()=>{$('mm').classList.toggle('min');$('mmT').textContent=$('mm').classList.contains('min')?'+':'−';};})();
// быстрые позиции камеры для портрета
const CAMS=[['Крупный',2.1,105,1.58],['Портрет',2.9,85,1.52],['По пояс',3.6,50,1.4],['Общий',5.4,35,1.25]],CAZ=[['Анфас',0],['3/4',-30],['3/4 правее',30],['Профиль',-80]];let camS=1,camA=0;
function drawCamChips(){$('camRow').style.display=subjKey==='girl'?'':'none';$('camS').innerHTML=CAMS.map((c,i)=>`<button class="chip${i===camS?' on':''}" type="button" data-c="${i}">${c[0]}</button>`).join('');$('camA').innerHTML=CAZ.map((c,i)=>`<button class="chip${i===camA?' on':''}" type="button" data-a="${i}">${c[0]}</button>`).join('');}
function placeCam(){const c=CAMS[camS],a=CAZ[camA][1]*Math.PI/180;camRig.position.set(Math.sin(a)*c[1],0,Math.cos(a)*c[1]);camRig.userData.h=c[3];const fo=$('foc');fo.value=c[2];fo.dispatchEvent(new Event('input'));syncCam();drawCamChips();dirty();}
$('camS').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;camS=+b.dataset.c;placeCam();};
$('camA').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;camA=+b.dataset.a;placeCam();};
let onCamChange=()=>{};
function syncCam(){const h=Math.max(.3,camRig.userData.h||1.5);camRig.position.y=h;const head=camRig.getObjectByName('camHead'),leg=camRig.getObjectByName('camLeg');
  if(sel===camRig){}head.position.set(0,0,0);leg.visible=false;
  const wp=new THREE.Vector3(camRig.position.x,h,camRig.position.z);head.lookAt(target);photoCam.position.copy(wp);photoCam.lookAt(target);
  const f=+$('foc').value;photoCam.fov=2*Math.atan(12/f)*180/Math.PI;photoCam.filmGauge=24*Math.max(1,photoCam.aspect);photoCam.focusDistance=photoCam.position.distanceTo(target);photoCam.updateProjectionMatrix();}
// ---------- выбор ----------
const ray=new THREE.Raycaster(),pt=new THREE.Vector2();let downXY=null;
renderer.domElement.addEventListener('pointerdown',e=>{downXY=[e.clientX,e.clientY];});
renderer.domElement.addEventListener('pointerup',e=>{if(!downXY||view!=='free')return;if(Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1])>4||tc.dragging||tc2.dragging)return;
  const r=renderer.domElement.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pt,freeCam);
  const objs=[...lights.map(l=>l.grp),camRig];if(subjRoot)objs.push(subjRoot);const hit=ray.intersectObjects(objs,true)[0];
  if(!hit){select(null);return;}let o=hit.object;while(o&&!o.userData.kind)o=o.parent;select(o||null);});
let mode='translate';
function delSel(){if(!sel||sel.userData.kind!=='light')return;removeLight(sel.userData.L);presetIdx=-1;drawPre();drawList();drawProps();dirty(true);}
function cloneSel(){if(!sel||sel.userData.kind!=='light'||lights.length>=10)return;const o=JSON.parse(JSON.stringify(sel.userData.L.o));const p=new THREE.Vector3().fromArray(o.pos),r=new THREE.Vector3(p.z,0,-p.x).normalize().multiplyScalar(.6);o.pos=p.add(r).toArray();o.role='';const n=makeLight(o);presetIdx=-1;drawPre();select(n.grp);dirty(true);}
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,textarea'))return;
  if((e.key==='Backspace'||e.key==='Delete')&&sel&&sel.userData.kind==='light'){e.preventDefault();delSel();}
  if((e.metaKey||e.ctrlKey)&&(e.key==='d'||e.key==='D'||e.code==='KeyD')){e.preventDefault();cloneSel();}});
// правый клик по 3D: меню приборов, прибор встаёт в точку на полу под курсором
let rDown=null,ctxAt=null;
function addLightAt(type,x,z){if(lights.length>=10)return;const tb=type==='tube';const L0=makeLight(L({type,pos:[x,type==='big'?4.2:tb?1.4:TYPES[type].passive?1.5:2,z],pow:80,gel:tb?(lights.filter(l=>l.o.type==='tube').length%2?5:3):0}));presetIdx=-1;drawPre();select(L0.grp);dirty(true);}
function closeCtx(){$('ctx').hidden=true;}
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===2)rDown=[e.clientX,e.clientY];closeCtx();});
renderer.domElement.addEventListener('contextmenu',e=>{e.preventDefault();if(view!=='free'||!rDown||Math.hypot(e.clientX-rDown[0],e.clientY-rDown[1])>5)return;
  const r=renderer.domElement.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pt,freeCam);
  const hit=new THREE.Vector3();if(!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),hit))return;ctxAt=hit;
  const it=k=>`<button type="button" data-t="${k}"><i>${TYPES[k].ic}</i>${TYPES[k].n}</button>`,isL=sel&&sel.userData.kind==='light';
  const c=$('ctx');c.innerHTML='<div class="cl">Поставить сюда</div>'+Object.keys(TYPES).filter(k=>!TYPES[k].passive).map(it).join('')+'<div class="cl">Модификаторы</div>'+Object.keys(TYPES).filter(k=>TYPES[k].passive).map(it).join('')+
    (isL?'<div class="cl">Выделенный</div><button type="button" data-a="clone"><i>⧉</i>Копировать<small>⌘D</small></button><button type="button" data-a="del"><i>×</i>Удалить<small>⌫</small></button>':'');
  c.hidden=false;const vr=vp.getBoundingClientRect();let x=e.clientX-vr.left,y=e.clientY-vr.top;const w=c.offsetWidth,h=c.offsetHeight;
  c.style.left=Math.max(8,Math.min(x,vr.width-w-8))+'px';c.style.top=Math.max(8,Math.min(y,vr.height-h-8))+'px';});
$('ctx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;closeCtx();if(b.dataset.t&&ctxAt)addLightAt(b.dataset.t,ctxAt.x,ctxAt.z);else if(b.dataset.a==='clone')cloneSel();else if(b.dataset.a==='del')delSel();});
addEventListener('keydown',e=>{if(e.key==='Escape'){closeCtx();$('hintPop').hidden=true;}});
// камера с клавиатуры, как в Аниматике
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,textarea,select'))return;if(e.metaKey||e.ctrlKey||e.altKey||view!=='free')return;
  const k=e.code;if(!/^(Arrow(Left|Right|Up|Down)|Key[WSADQE]|Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(k))return;e.preventDefault();
  const t=orbit.target,sp=new THREE.Spherical().setFromVector3(freeCam.position.clone().sub(t));
  if(/^Key[ADQE]$/.test(k)){const st=sp.radius*.04,d=new THREE.Vector3();if(k==='KeyA'||k==='KeyD')d.setFromMatrixColumn(freeCam.matrixWorld,0).setY(0).normalize().multiplyScalar(k==='KeyA'?-st:st);else d.set(0,k==='KeyQ'?-st:st,0);
    if(t.y+d.y<0)d.y=-t.y;t.add(d);freeCam.position.add(d);}
  else{if(k==='ArrowLeft')sp.theta-=.06;else if(k==='ArrowRight')sp.theta+=.06;else if(k==='ArrowUp')sp.phi=Math.max(.05,sp.phi-.05);else if(k==='ArrowDown')sp.phi=Math.min(orbit.maxPolarAngle,sp.phi+.05);
    else if(k==='KeyW'||k==='Equal'||k==='NumpadAdd')sp.radius=Math.max(.4,sp.radius*.92);else sp.radius=Math.min(60,sp.radius/.92);
    freeCam.position.copy(t).add(new THREE.Vector3().setFromSpherical(sp));}
  freeCam.lookAt(t);orbit.update();camMoved=true;need=true;});
renderer.domElement.addEventListener('wheel',closeCtx,{passive:true});
function select(o){sel=o;tc.detach();tc2.detach();if(o&&view==='free'){tc.attach(o);setMode(o.userData.kind==='subject'?'rotate':o.userData.kind==='light'?'translate':mode);if(o.userData.kind==='light')tc2.attach(o.userData.L.head);}
  drawList();drawProps();drawMap();need=true;}
function setMode(m){if(sel&&sel.userData.kind==='subject')m='rotate';if(sel&&sel.userData.kind==='light')m='translate';if(sel&&sel.userData.kind==='camera')m='translate';tc.setMode(m);tc.showX=tc.showZ=m!=='rotate';tc.showY=true;
  if(m==='rotate'){tc.showX=tc.showZ=false;}}

tc.addEventListener('change',()=>{need=true;});
// ---------- интерфейс ----------
function applyPreset(i){lights.slice().forEach(removeLight);const p=PRE[subjKey][i];if(!p)return;p[2].L.forEach(o=>makeLight(JSON.parse(JSON.stringify(o))));setBg(p[2].bg);presetIdx=i;drawList();drawProps();drawPre();dirty(true);}
function describe(){const p=PRE[subjKey][presetIdx],pr=p&&p[2];$('dTitle').textContent=p?p[0]:'Своя схема';
  $('dText').innerHTML=pr&&pr.d?pr.d:'Ты изменил схему вручную. Двигай источники на схеме сверху или стрелками в студии и смотри, как меняются тени и блики.';
  const subj={girl:'Studio portrait of a woman',car:'Studio shot of a red sports car',room:'Interior shot of a living room with a velvet sofa'}[subjKey];
  const parts=lights.filter(l=>l.o.on).map(l=>{const p=l.o.pos,az=Math.round(Math.atan2(p[0],p[2])*180/Math.PI),side=Math.abs(az)<12?'on camera axis':Math.abs(az)>120?'behind the subject, '+(az<0?'left':'right'):(az<0?'camera left':'camera right')+' at '+Math.abs(az)+' degrees',g=GELS[l.o.gel];
    return EN[l.o.type]+' '+side+(TYPES[l.o.type].passive?'':', '+(p[1]>2.2?'high above':p[1]<1.2?'low':'at eye level')+', '+(g&&g[1]?['','red','orange','magenta','blue','cyan','green'][l.o.gel]+' gel':l.o.k+'K'));});
  const bgn=['white','grey','dark grey','black','deep blue','beige'][bgIdx];
  $('prm').textContent=subj+', '+(pr&&pr.en?pr.en+', ':'custom studio lighting, ')+parts.join('; ')+'. '+bgn+' seamless background, photorealistic, '+$('foc').value+'mm lens.';}
$('cpb').onclick=()=>{const t=$('prm').textContent,b=$('cpb');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).catch(()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');}catch(e){}a.remove();});b.classList.add('done');b.textContent='Скопировано';setTimeout(()=>{b.classList.remove('done');b.textContent='Скопировать промпт';},1400);};
function drawPre(){describe();$('pre').innerHTML=PRE[subjKey].map((p,i)=>`<button type="button" data-p="${i}" class="${i===presetIdx?'on':''}"><b>${p[0]}</b><span>${p[1]}</span></button>`).join('');}
$('pre').onclick=e=>{const b=e.target.closest('[data-p]');if(b)applyPreset(+b.dataset.p);};
$('mods').innerHTML=Object.keys(TYPES).filter(k=>TYPES[k].passive).map(k=>`<button type="button" data-t="${k}"><i>${TYPES[k].ic}</i>${TYPES[k].n}</button>`).join('');
$('mods').onclick=e=>$('adds').onclick(e);
$('adds').innerHTML=Object.keys(TYPES).filter(k=>!TYPES[k].passive).map(k=>`<button type="button" data-t="${k}"><i>${TYPES[k].ic}</i>${TYPES[k].n}</button>`).join('');
$('adds').onclick=e=>{const b=e.target.closest('[data-t]');if(!b||lights.length>=10)return;const a=Math.random()*Math.PI-Math.PI/2,d=subjKey==='girl'?2:4;
  const tb=b.dataset.t==='tube';const Lx=makeLight(L({type:b.dataset.t,pos:[Math.sin(a)*d,b.dataset.t==='big'?4.2:tb?1.4:2,Math.cos(a)*d],pow:80,gel:tb?(lights.filter(l=>l.o.type==='tube').length%2?5:3):0}));presetIdx=-1;drawPre();select(Lx.grp);dirty(true);};
const hex=c=>'#'+c.getHexString();
function drawList(){$('lc').textContent=lights.filter(l=>l.o.on).length+' из '+lights.length;
  $('ll').innerHTML=lights.length?lights.map((l,i)=>`<div class="li${sel===l.grp?' sel':''}" data-i="${i}"><span class="d" style="background:${TYPES[l.o.type].passive?(l.o.type==='flag'?'#111':'#f4f4f2'):hex(lcolor(l.o))}"></span><b>${i+1}. ${l.o.role||TYPES[l.o.type].n}</b><small>${TYPES[l.o.type].passive?TYPES[l.o.type].n:l.o.pow+'%'}</small><span class="tg${l.o.on?' on':''}" data-on="${i}"></span><button class="x" type="button" data-x="${i}">×</button></div>`).join(''):'<div class="empty">Источников нет. Добавь свет кнопками выше или выбери схему.</div>';}
$('ll').onclick=e=>{const r=e.target.closest('.li');if(!r)return;const L=lights[+r.dataset.i];
  if(e.target.closest('[data-on]')){L.o.on=!L.o.on;applyLight(L);presetIdx=-1;drawPre();drawList();dirty(true);return;}
  if(e.target.closest('[data-x]')){removeLight(L);presetIdx=-1;drawPre();drawList();dirty(true);return;}select(L.grp);};
function rng(k,label,min,max,step,v,f,cls){return `<div class="row"><div class="rh"><span>${label}</span><b data-v="${k}">${f(v)}</b></div><input class="${cls||''}" type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}" style="--p:${(v-min)/(max-min)*100}%"></div>`;}
const F={pow:v=>v+'%',k:v=>v+' K',y:v=>(+v).toFixed(2)+' м'};
function drawProps(){const P=$('props');
  if(!sel){P.innerHTML='';P.style.display='none';return;}
  P.style.display='';const k=sel.userData.kind;
  if(k==='camera'){P.innerHTML='<div class="h">Камера</div>'+rng('camh','Высота камеры',.3,3,.01,camRig.userData.h||1.5,F.y);return;}
  if(k==='subject'){P.innerHTML='<div class="h">Объект</div><div class="chips"><button class="chip" type="button" data-rs="1">Сбросить поворот</button></div>';return;}
  const o=sel.userData.L.o;
  if(TYPES[o.type].passive){P.innerHTML=`<div class="h">${TYPES[o.type].n}</div><div class="chips">${Object.keys(TYPES).filter(t=>TYPES[t].passive).map(t=>`<button class="chip${o.type===t?' on':''}" type="button" data-ty="${t}">${TYPES[t].n}</button>`).join('')}</div>${rng('y','Высота',.3,4.6,.01,sel.position.y,F.y)}<div class="chips"><button class="chip${o.aim?' on':''}" type="button" data-aim="1">Развернуть к объекту</button></div>`;return;}
  P.innerHTML=`<div class="h">${TYPES[o.type].n}<small>${o.aim?'нацелен на объект':'свободный'}</small></div>
   <div class="chips">${Object.keys(TYPES).map(t=>`<button class="chip${o.type===t?' on':''}" type="button" data-ty="${t}">${TYPES[t].n}</button>`).join('')}</div>
   ${rng('pow','Мощность',0,300,1,o.pow,F.pow)}${rng('k','Цветовая температура',2700,7500,100,o.k,F.k,'temp')}${rng('y','Высота',.3,4.6,.01,sel.position.y,F.y)}
   <div class="row"><div class="rh"><span>Цветной фильтр</span></div><div class="chips">${GELS.map((g,i)=>`<span class="gel${o.gel===i?' on':''}" data-gel="${i}" title="${g[0]}" style="background:${g[1]?'#'+g[1].toString(16).padStart(6,'0'):'repeating-linear-gradient(45deg,#3A3A3C 0 4px,#2A2A2A 4px 8px)'}"></span>`).join('')}</div></div>
   <div class="chips"><button class="chip${o.aim?' on':''}" type="button" data-aim="1">Целиться в объект</button><button class="chip${!o.aim?' on':''}" type="button" data-aim="0">На фон</button></div>`;}
$('props').addEventListener('click',e=>{if(!sel)return;const b=e.target.closest('button,[data-gel]');if(!b)return;
  if(b.dataset.rs){sel.rotation.set(0,0,0);dirty(true);return;}
  const L=sel.userData.L;if(!L)return;
  if(b.dataset.ty){const o=L.o;removeLight(L);const n=makeLight(o);select(n.grp);}
  else if(b.dataset.gel!==undefined){L.o.gel=+b.dataset.gel;applyLight(L);presetIdx=-1;drawPre();drawProps();drawList();dirtyL();return;}
  else if(b.dataset.aim!==undefined){L.o.aim=b.dataset.aim==='1';if(L.o.aim)L.o.rot=null;applyLight(L);}
  presetIdx=-1;drawPre();drawProps();drawList();dirty(true);});
$('props').addEventListener('input',e=>{const r=e.target.closest('input[data-k]');if(!r||!sel)return;const k=r.dataset.k,v=+r.value;r.style.setProperty('--p',(v-r.min)/(r.max-r.min)*100+'%');
  const b=r.closest('.row').querySelector('[data-v]');
  if(k==='camh'){camRig.userData.h=v;syncCam();b.textContent=F.y(v);dirty();return;}
  const L=sel.userData.L;if(k==='y'){sel.position.y=v;L.o.pos=sel.position.toArray();}else L.o[k]=v;b.textContent=F[k](v);applyLight(L);presetIdx=-1;drawPre();drawList();if(k==='y')dirty(true);else dirtyL();});
function setBg(i){bgIdx=i;if(typeof describe==='function'&&$('prm'))setTimeout(describe);cycMat.color.setHex(BGS[i][1]);$('bgc').innerHTML=BGS.map((b,j)=>`<span class="sw${j===i?' on':''}" data-b="${j}" title="${b[0]}" style="background:#${b[1].toString(16).padStart(6,'0')}"></span>`).join('');dirty(true);}
$('bgc').onclick=e=>{const b=e.target.closest('[data-b]');if(b)setBg(+b.dataset.b);};
function sl(id,cb,fmt){const r=$(id);const f=()=>{r.style.setProperty('--p',(r.value-r.min)/(r.max-r.min)*100+'%');$('v'+id[0].toUpperCase()+id.slice(1)).textContent=fmt(+r.value);cb(+r.value);need=true;};r.addEventListener('input',f);f();}
sl('amb',v=>{hemi.intensity=v/100;scene.environmentIntensity=v/100*AMBK;envOnly=true;},v=>v+'%');sl('exp',v=>{renderer.toneMappingExposure=Math.pow(2,v);},v=>(v>0?'+':'')+v.toFixed(1)+' EV');sl('foc',v=>{syncCam();},v=>v+' мм');
const FST=[1.4,2,2.8,4,5.6,8,11,16,22,32];sl('ap',v=>{photoCam.fStop=FST[v];photoCam.apertureBlades=0;onCamChange();},v=>'f/'+String(FST[v]).replace('.',','));

function setView(v){view=v;orbit.enabled=v==='free';if(v==='cam'){tc.detach();tc2.detach();}else if(sel)select(sel);
  $('hint').style.display=v==='free'?'':'none';camRig.visible=v!=='cam';if(v==='cam'&&rmode==='inset')setRMode('full');dirty();}

let wantShot=false;$('dl').onclick=()=>{wantShot=true;need=true;};
function saveShot(){const a=document.createElement('a');let url;if(rmode==='inset'){const c=document.createElement('canvas'),H=renderer.domElement.height,k=renderer.domElement.width/renderer.domElement.clientWidth;c.width=INS.w*k;c.height=INS.h*k;c.getContext('2d').drawImage(renderer.domElement,INS.x*k,H-(INS.y+INS.h)*k,INS.w*k,INS.h*k,0,0,c.width,c.height);url=c.toDataURL('image/jpeg',.92);}else url=renderer.domElement.toDataURL('image/jpeg',.92);a.href=url;a.download='cnp-studio3-'+subjKey+'.jpg';document.body.appendChild(a);a.click();a.remove();}
// ---------- цикл ----------
function resize(){const r=vp.getBoundingClientRect();renderer.setSize(r.width,r.height,false);freeCam.aspect=r.width/r.height;freeCam.updateProjectionMatrix();photoCam.aspect=rmode==='inset'?16/9:r.width/r.height;syncCam();insSize();need=true;}
new ResizeObserver(resize).observe(vp);
let camMoved=false;orbit.addEventListener('change',()=>{need=true;camMoved=true;});
// ---------- трассировка ----------
// сцена живёт в режиме трассировки: площадные источники, равномерное окружение.
// на время быстрого превью (пока двигаешь) переключаемся на растровый свет из 2.0
const ambTex=new THREE.DataTexture(new Float32Array([1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]),4,2,THREE.RGBAFormat,THREE.FloatType);ambTex.mapping=THREE.EquirectangularReflectionMapping;ambTex.needsUpdate=true;
function traceMode(on){lights.forEach(L=>{L.spot.visible=!on||(!L.tl&&!TYPES[L.o.type].passive);L.tls.forEach(r=>{r.visible=on&&L.o.on;});});hemi.visible=!on;if(on)scene.environment=ambTex;else{if(envDirty)rebuildEnv();scene.environment=envRT?envRT.texture:null;}}
// three r161 ещё не знает поворот фона и окружения, трассировщик их читает
['backgroundRotation','environmentRotation'].forEach(k=>{if(!(k in THREE.Scene.prototype))Object.defineProperty(THREE.Scene.prototype,k,{get(){return this['_'+k]||(this['_'+k]=new THREE.Euler());},configurable:true});});
const ptr=new WebGLPathTracer(renderer);
ptr.bounces=6;ptr.transmissiveBounces=8;ptr.filterGlossyFactor=1;ptr.minSamples=2;ptr.renderDelay=80;ptr.fadeDuration=300;ptr.tiles.set(2,2);
ptr.rasterizeSceneCallback=(s,c)=>{traceMode(false);renderer.render(s,c);traceMode(true);};
// группы геометрии без массива материалов сбивают трассировщику индексы материалов (цилиндры, циклорама)
function fixGroups(){scene.traverse(m=>{if(m.isMesh&&!Array.isArray(m.material)&&m.geometry.groups.length)m.geometry.clearGroups();});}
let MAXS=128;let ptCam=null,lastS=-1;
function setMax(v){MAXS=v;try{localStorage.setItem('cnpTraceMax',v);}catch(e){}lastS=-1;need=true;drawMaxSel();}
function drawMaxSel(){const el=$('trMax');if(el)el.innerHTML=[64,128,256,512,1024,2048].map(v=>`<option value="${v}"${v===MAXS?' selected':''}>${v} проходов</option>`).join('');}
// «Скрыть приборы» прячет и пену с флагом, но только в 3D-виде: в трассировке они работают как раньше
function raster(cam){const hp=cam===freeCam&&typeof hideFx!=='undefined'&&hideFx?lights.filter(L=>TYPES[L.o.type].passive&&L.grp.visible):[];hp.forEach(L=>{L.grp.visible=false;});traceMode(false);renderer.render(scene,cam);traceMode(true);hp.forEach(L=>{L.grp.visible=true;});}
function overlay(cam){if(!(view==='free'&&sel)||wantShot)return;tc.visible=true;renderer.autoClear=false;renderer.clearDepth();renderer.render(ui,cam);renderer.autoClear=true;}
// режимы: 'full' трассировка на весь экран после остановки, 'inset' 3D-сцена и трассировка в окне камеры
let rmode='full';const INS={x:0,y:0,w:0,h:0};const lastPC=new THREE.Matrix4();let lastFov=0;
function insSize(){const W=renderer.domElement.clientWidth,H=renderer.domElement.clientHeight;if(!W)return;const w=Math.round(Math.min(W*(W<700?.55:.42),460)),h=Math.round(w*9/16);Object.assign(INS,{w,h,x:W-12-w,y:H-56-h});
  Object.assign($('ins').style,{width:w+'px',height:h+'px'});if(rmode==='inset'){ptr._pathTracer.setSize(w,h);ptr._lowResPathTracer.setSize(Math.max(1,w>>2),Math.max(1,h>>2));}}
function setRMode(m){rmode=m;$('ins').hidden=m!=='inset';
  ptr.renderToCanvas=m==='full';ptr.synchronizeRenderSize=m==='full';if(m==='inset'&&view==='cam')setView('free');
  const r=vp.getBoundingClientRect();photoCam.aspect=m==='inset'?16/9:r.width/r.height;syncCam();insSize();lastS=-1;dirty();}
onCamChange=()=>{camMoved=true;lastFov=-1;need=true;};
$('vCam').onclick=()=>{if(view==='cam')setRMode('inset');else setView('cam');$('vCam').classList.toggle('on',view==='cam');$('hideL').hidden=view==='cam';};
setRMode('inset');
// окно камеры сворачивается: пока оно свёрнуто, трассировка не считается
let insMin=false;$('insX').onclick=()=>{insMin=!insMin;$('ins').classList.toggle('min',insMin);$('insX').textContent=insMin?'+':'−';$('insX').setAttribute('aria-label',insMin?'Развернуть окно камеры':'Свернуть окно камеры');lastS=-1;dirty();};
// «Скрыть приборы»: свет работает, корпуса и стойки не видны
let hideFx=false;const _applyLight=applyLight;applyLight=function(L){_applyLight(L);if(TYPES[L.o.type].passive)return;L.head.traverse(m=>{if(m.isMesh)m.visible=!hideFx;});if(hideFx){L.grp.getObjectByName('pole').visible=L.grp.getObjectByName('legs').visible=false;}};
$('hideL').onclick=()=>{hideFx=!hideFx;$('hideL').classList.toggle('on',hideFx);$('hideL').textContent=hideFx?'Показать приборы':'Скрыть приборы';lights.forEach(applyLight);dirty(true);};
function loop(){requestAnimationFrame(loop);orbit.update();
  const busy=tc.dragging||$('load').style.display!=='none';
  if(rmode==='inset'){loopInset(busy);return;}
  const cam=view==='cam'?photoCam:freeCam;
  if(sceneDirty&&!busy&&performance.now()-dirtyAt>220){sceneDirty=false;lightsDirty=envOnly=camMoved=false;traceMode(true);fixGroups();ptr.setScene(scene,cam);ptCam=cam;}
  if(sceneDirty){raster(cam);overlay(cam);setSmp(-1);return;}
  if(ptCam!==cam||camMoved){camMoved=false;ptr.setCamera(cam);ptCam=cam;}
  if(lightsDirty){lightsDirty=false;traceMode(true);ptr.updateLights();}
  if(envOnly){envOnly=false;traceMode(true);ptr.updateEnvironment();}
  const s=Math.floor(ptr.samples);if(s>=MAXS&&!need&&!wantShot)return;
  need=false;ptr.pausePathTracing=s>=MAXS;ptr.renderSample();overlay(cam);
  if(wantShot&&ptr.samples>=ptr.minSamples){wantShot=false;saveShot();need=true;}
  setSmp(ptr.isCompiling?-2:Math.floor(ptr.samples));}
function loopInset(busy){const W=renderer.domElement.clientWidth,H=renderer.domElement.clientHeight;
  if(insMin){renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);camRig.visible=true;raster(freeCam);overlay(freeCam);setSmp(-3);return;}
  if(sceneDirty&&!busy&&performance.now()-dirtyAt>220){sceneDirty=false;lightsDirty=envOnly=camMoved=false;traceMode(true);fixGroups();const cv=camRig.visible;camRig.visible=false;ptr.setScene(scene,photoCam);camRig.visible=cv;ptCam=photoCam;lastPC.copy(photoCam.matrixWorld);lastFov=photoCam.fov;}
  if(!sceneDirty){if(!photoCam.matrixWorld.equals(lastPC)||photoCam.fov!==lastFov){lastPC.copy(photoCam.matrixWorld);lastFov=photoCam.fov;ptr.updateCamera();}
    if(lightsDirty){lightsDirty=false;traceMode(true);ptr.updateLights();}if(envOnly){envOnly=false;traceMode(true);ptr.updateEnvironment();}}
  // основная 3D-сцена: растровое превью, её можно крутить
  renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);camRig.visible=true;raster(freeCam);overlay(freeCam);
  // окно камеры: трассировка
  const s=Math.floor(ptr.samples);
  if(!sceneDirty&&!ptr.isCompiling){ptr.pausePathTracing=s>=MAXS;ptr.renderSample();}
  renderer.setScissorTest(true);renderer.setViewport(INS.x,INS.y,INS.w,INS.h);renderer.setScissor(INS.x,INS.y,INS.w,INS.h);
  if(sceneDirty||ptr.samples<1||ptr.isCompiling){camRig.visible=false;raster(photoCam);camRig.visible=true;}
  else{const q=ptr._quad;q.material.map=ptr.target.texture;q.material.opacity=1;renderer.autoClear=false;q.render(renderer);renderer.autoClear=true;}
  renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);
  if(wantShot&&!sceneDirty&&ptr.samples>=ptr.minSamples){wantShot=false;saveShot();}
  $('insN').textContent=sceneDirty?'превью':ptr.isCompiling?'готовлю':Math.floor(ptr.samples)+' проходов';
  setSmp(sceneDirty?-1:ptr.isCompiling?-2:Math.floor(ptr.samples));}
function setSmp(s){if(s===lastS)return;lastS=s;$('smp').classList.toggle('done',s>=MAXS);$('smpT').textContent=s===-3?'Трассировка на паузе':s===-2?'Готовлю трассировку…':s<0?'Превью, свет посчитается через миг':s>=MAXS?'Готово · '+MAXS+' проходов':'Трассировка · '+s+' проходов';}
resize();setSubject('girl');loop();
window.__studio={scene,lights,setSubject,dirty,ptr};
