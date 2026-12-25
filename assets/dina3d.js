/* Dina 3D: personagem procedural em Three.js (sem imagens), com esqueleto simples:
   tronco, cabeça, olhos (pálpebras, cílios), crista, braços (ombro/cotovelo), pernas (quadril/joelho).
   API: window.Dina3D = { ready, mount(host,size), set(pose, motion), poke() } */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const C = { skin:0x86c25a, skin2:0x7fb35a, plate:0xf0b23e, black:0x1b1d20, vest:0x232528, pants:0xc8b48c, boot:0x3a2d22, belt:0x5e5240, white:0xffffff, lime:0xdfff54, pink:0xe0707a, eye:0x050505 };
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- materiais ---------- */
const M = {
  skin:new THREE.MeshPhysicalMaterial({color:C.skin, roughness:.48, clearcoat:.35, clearcoatRoughness:.5, sheen:.4, sheenColor:new THREE.Color(0xd8ffb0)}),
  plate:new THREE.MeshPhysicalMaterial({color:C.plate, roughness:.5, clearcoat:.25, sheen:.3, sheenColor:new THREE.Color(0xfff0c0)}),
  black:new THREE.MeshPhysicalMaterial({color:C.black, roughness:.72, sheen:.5, sheenColor:new THREE.Color(0x555a60)}),
  vest:new THREE.MeshPhysicalMaterial({color:C.vest, roughness:.6, clearcoat:.15, sheen:.4, sheenColor:new THREE.Color(0x666b70)}),
  pants:new THREE.MeshPhysicalMaterial({color:C.pants, roughness:.8, sheen:.3, sheenColor:new THREE.Color(0xfff3d8)}),
  boot:new THREE.MeshPhysicalMaterial({color:C.boot, roughness:.45, clearcoat:.4}),
  belt:new THREE.MeshPhysicalMaterial({color:C.belt, roughness:.6}),
  eye:new THREE.MeshPhysicalMaterial({color:C.eye, roughness:.08, clearcoat:1, clearcoatRoughness:.03, metalness:0}),
  white:new THREE.MeshPhysicalMaterial({color:0xfbfbf4, roughness:.3, clearcoat:.6}),
  mouth:new THREE.MeshStandardMaterial({color:0x2a3a22, roughness:.6}),
  inner:new THREE.MeshStandardMaterial({color:0x6b2a2e, roughness:.7}),
  tongue:new THREE.MeshPhysicalMaterial({color:C.pink, roughness:.35, clearcoat:.4}),
  metal:new THREE.MeshPhysicalMaterial({color:0x9aa0a6, roughness:.3, metalness:.8}),
  gold:new THREE.MeshPhysicalMaterial({color:0xd9a93a, roughness:.3, metalness:.9}),
  desk:new THREE.MeshPhysicalMaterial({color:0xf1f1ea, roughness:.55, clearcoat:.2}),
  laptop:new THREE.MeshPhysicalMaterial({color:0x2b2d31, roughness:.35, metalness:.4}),
  lime:new THREE.MeshPhysicalMaterial({color:C.lime, roughness:.45, emissive:0x2a3300}),
  bookBlack:new THREE.MeshPhysicalMaterial({color:0x1d1e20, roughness:.55}),
  pages:new THREE.MeshPhysicalMaterial({color:C.lime, roughness:.7}),
  pagesW:new THREE.MeshPhysicalMaterial({color:0xf3f2ea, roughness:.8}),
};
function tex(draw,w=512,h=128){ const c=document.createElement("canvas"); c.width=w; c.height=h; const g=c.getContext("2d"); draw(g,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
const patchTex=tex((g,w,h)=>{ g.fillStyle="#111214"; g.fillRect(0,0,w,h); g.strokeStyle="#d8d8d0"; g.lineWidth=8; g.strokeRect(6,6,w-12,h-12);
  g.fillStyle="#f4f4ee"; g.font="900 46px Arial Black, Arial, sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText("POLÍCIA CIVIL",w/2-14,h/2+4); g.fillStyle="#d63030"; g.fillRect(w-36,18,18,h-36); });
const shieldTex=(bg,fg)=>tex((g,w,h)=>{ g.clearRect(0,0,w,h); g.fillStyle=bg; g.beginPath(); g.moveTo(w/2,8); g.lineTo(w-14,30); g.lineTo(w-14,h*.55); g.quadraticCurveTo(w-20,h-20,w/2,h-6); g.quadraticCurveTo(20,h-20,14,h*.55); g.lineTo(14,30); g.closePath(); g.fill();
  g.strokeStyle=fg; g.lineWidth=12; g.stroke(); g.fillStyle=fg; star(g,w/2,h*.5,w*.2,w*.09); },256,256);
function star(g,x,y,R,r){ g.beginPath(); for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, rr=i%2?r:R; g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr); } g.closePath(); g.fill(); }
const sleeveTex=tex((g,w,h)=>{ g.fillStyle="#3a3c40"; g.beginPath(); g.arc(w/2,h/2,w*.46,0,7); g.fill(); g.fillStyle="#c9a64a"; star(g,w/2,h/2,w*.3,w*.13); g.fillStyle="#e8e4d4"; g.font="bold 30px Arial"; g.textAlign="center"; g.fillText("PC",w/2,h/2+11); },128,128);

const sph=(r,m,ws=48,hs=32)=>new THREE.Mesh(new THREE.SphereGeometry(r,ws,hs),m);
const cap=(r,l,m)=>new THREE.Mesh(new THREE.CapsuleGeometry(r,l,12,28),m);
const box=(w,h,d,m,r=0)=>{ const g=r? roundedBox(w,h,d,r) : new THREE.BoxGeometry(w,h,d); return new THREE.Mesh(g,m); };
function roundedBox(w,h,d,r){ const s=new THREE.Shape(), x=-w/2,y=-h/2; s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r); s.lineTo(x+w,y+h-r); s.quadraticCurveTo(x+w,y+h,x+w-r,y+h); s.lineTo(x+r,y+h); s.quadraticCurveTo(x,y+h,x,y+h-r); s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:d-r*1.2,bevelEnabled:true,bevelThickness:r*.6,bevelSize:r*.6,bevelSegments:4,curveSegments:8}); g.center(); return g; }
const shadowAll=o=>o.traverse(m=>{ if(m.isMesh){ m.castShadow=true; m.receiveShadow=true; } });

/* pálpebras: calotas pré-calculadas (0 a 100%) */
const LID=[...Array(21)].map((_,i)=>new THREE.SphereGeometry(.115,40,20,0,Math.PI*2,0,Math.max(.001,Math.PI*i/20)));
/* ---------- personagem ---------- */
function buildDina(){
  const root=new THREE.Group(); root.name="dina";
  const hips=new THREE.Group(); hips.position.y=.56; root.add(hips);
  const spine=new THREE.Group(); hips.add(spine);
  /* tronco (farda) */
  const torso=cap(.36,.30,M.black); torso.scale.set(1.08,1,.86); torso.position.y=.27; spine.add(torso);
  const vest=box(.68,.46,.2,M.vest,.06); vest.position.set(0,.3,.2); spine.add(vest);
  const vestBack=box(.62,.44,.16,M.vest,.06); vestBack.position.set(0,.3,-.2); spine.add(vestBack);
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(.42,.1),new THREE.MeshStandardMaterial({map:patchTex,roughness:.6})); patch.position.set(-.02,.36,.302); spine.add(patch);
  for(const x of [-.17,.17]){ const p=box(.15,.12,.07,M.vest,.025); p.position.set(x,.15,.31); spine.add(p); const f=box(.15,.03,.075,M.black,.01); f.position.set(x,.2,.315); spine.add(f); }
  const radio=box(.07,.13,.05,M.black,.015); radio.position.set(.2,.42,.33); radio.rotation.z=-.15; spine.add(radio);
  const ant=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.12,8),M.black); ant.position.set(.215,.53,.33); spine.add(ant);
  const collar=new THREE.Mesh(new THREE.TorusGeometry(.2,.045,14,36),M.black); collar.rotation.x=Math.PI/2; collar.position.y=.56; spine.add(collar);
  /* cinto e calça */
  const belt=new THREE.Mesh(new THREE.CylinderGeometry(.39,.38,.075,40),M.belt); belt.position.y=.0; spine.add(belt);
  const buckle=box(.08,.055,.03,M.metal,.01); buckle.position.set(0,0,.38); spine.add(buckle);
  for(const x of [-.27,.27,-.12]){ const p=box(.09,.1,.07,M.black,.02); p.position.set(x,-.02,.34*Math.cos(x*1.3)); p.rotation.y=x*1.1; spine.add(p); }
  const seat=new THREE.Mesh(new THREE.SphereGeometry(.37,40,24,0,Math.PI*2,Math.PI/2,Math.PI/2),M.pants); seat.scale.set(1.02,.55,.85); seat.position.y=-.03; spine.add(seat);
  /* crista nas costas */
  [[.48,-.27,.9],[.28,-.33,.8],[.08,-.34,.7]].forEach(([y,z,s])=>{ const p=sph(.13,M.plate,24,16); p.scale.set(.55*s,1*s,.35*s); p.position.set(0,y,z); p.rotation.x=.35; spine.add(p); });
  /* cabeça */
  const neck=new THREE.Group(); neck.position.y=.58; spine.add(neck);
  const head=new THREE.Group(); head.position.y=.4; neck.add(head);
  const HR={x:.66,y:.52,z:.56};
  const skull=sph(1,M.skin,72,56); skull.scale.set(HR.x,HR.y,HR.z); head.add(skull);
  const surf=(x,y,push=0)=>{ const zz=HR.z*Math.sqrt(Math.max(0,1-(x*x)/(HR.x*HR.x)-(y*y)/(HR.y*HR.y))); return new THREE.Vector3(x,y,zz+push); };
  /* crista: pétalas grandes em leque atrás da cabeça, como na referência */
  const plates=[]; [-1.35,-.9,-.45,0,.45,.9,1.35].forEach((a,i)=>{ const big=1-Math.abs(a)*.22, p=sph(.2*big,M.plate,36,24); p.scale.set(.78,1.05,.42);
    p.position.set(Math.sin(a)*.6, .08+Math.cos(a)*.46, -.3+Math.abs(a)*.05); p.rotation.set(-.25*Math.cos(a),0,-a); head.add(p); plates.push(p); });
  [-.75,-.25,.25,.75].forEach(a=>{ const p=sph(.16,M.plate,30,20); p.scale.set(.7,1,.4); p.position.set(Math.sin(a)*.42,.18+Math.cos(a)*.36,-.42); p.rotation.set(-.6,0,-a); head.add(p); });
  /* olhos */
  const eyes=[], lids=[], xs=[];
  for(const s of [-1,1]){
    const g=new THREE.Group(); const pos=surf(s*.25,.07,-.03); g.position.copy(pos); g.lookAt(pos.clone().multiply(new THREE.Vector3(1.6,1.2,3)).add(new THREE.Vector3(0,0,.6))); head.add(g);
    const e=sph(.115,M.eye,48,32); e.scale.set(.78,1,.6); g.add(e);
    const shine=new THREE.Mesh(new THREE.SphereGeometry(.022,16,12),new THREE.MeshBasicMaterial({color:0xffffff})); shine.position.set(-.025,.04,.066); shine.scale.set(1,1.25,.4); e.add(shine); const sh2=shine.clone(); sh2.scale.set(.45,.5,.3); sh2.position.set(.02,-.03,.067); e.add(sh2);
    const lidPivot=new THREE.Group(); g.add(lidPivot);
    const lid=new THREE.Mesh(LID[0],M.skin); lid.scale.set(.78*1.1,1.07,.6*1.18); lidPivot.add(lid);
    for(let k=0;k<3;k++){ const l=new THREE.Mesh(new THREE.ConeGeometry(.012,.09,8),M.eye); l.position.set(s*(.045+k*.022),.085-k*.012,.015); l.rotation.z=-s*(.7+k*.35); l.rotation.x=-.3; g.add(l); }
    const arc=new THREE.Mesh(new THREE.TorusGeometry(.07,.011,8,24,Math.PI*.9),M.eye); arc.rotation.z=Math.PI*1.05; arc.position.set(0,.01,.05); arc.visible=false; g.add(arc);
    const X=new THREE.Group(); for(const r of [.8,-.8]){ const b=box(.16,.028,.02,M.eye); b.rotation.z=r; X.add(b); } X.position.z=.04; X.visible=false; g.add(X);
    eyes.push({g,e,lidPivot,lid,s,X,arc}); xs.push(X);
  }
  /* boca */
  const mouthG=new THREE.Group(); head.add(mouthG);
  const curve=new THREE.CatmullRomCurve3([-.28,-.19,-.09,0,.09,.19,.28].map(x=>{ const p=surf(x,-.15+x*x*.4,-.002); return p; }));
  const smile=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.013,8,false),M.mouth); mouthG.add(smile);
  const fangs=[]; for(const s of [-1,1]){ const f=new THREE.Mesh(new THREE.ConeGeometry(.026,.065,14),M.white); const p=surf(s*.17,-.15+.17*.17*.4,.0); f.position.copy(p); f.position.y-=.032; f.rotation.x=Math.PI; mouthG.add(f); fangs.push(f); }
  const open=sph(.11,M.inner,32,20); open.scale.set(.9,.01,.3); const op=surf(0,-.18,-.015); open.position.copy(op); mouthG.add(open);
  const tongue=sph(.07,M.tongue,32,20); tongue.scale.set(.8,.3,1); tongue.position.copy(surf(0,-.22,.02)); tongue.visible=false; mouthG.add(tongue);
  /* braços */
  const arms=[]; for(const s of [-1,1]){
    const sh=new THREE.Group(); sh.position.set(s*.4,.46,0); spine.add(sh);
    const up=cap(.1,.16,M.black); up.position.y=-.14; sh.add(up);
    const badge=new THREE.Mesh(new THREE.CircleGeometry(.055,24),new THREE.MeshStandardMaterial({map:sleeveTex,roughness:.6})); badge.position.set(s*.102,-.08,0); badge.rotation.y=s*Math.PI/2; sh.add(badge);
    const el=new THREE.Group(); el.position.y=-.29; sh.add(el);
    const fo=cap(.088,.12,M.black); fo.position.y=-.1; el.add(fo);
    const cuff=new THREE.Mesh(new THREE.TorusGeometry(.075,.022,10,24),M.black); cuff.rotation.x=Math.PI/2; cuff.position.y=-.2; el.add(cuff);
    const hand=new THREE.Group(); hand.position.y=-.26; el.add(hand);
    const palm=sph(.1,M.skin,32,24); palm.scale.set(1,.95,.85); hand.add(palm);
    const thumb=sph(.045,M.skin,20,14); thumb.scale.set(1,1.4,1); thumb.position.set(-s*.075,.02,.05); thumb.rotation.z=s*.6; hand.add(thumb);
    arms.push({s,sh,el,hand});
  }
  /* pernas */
  const legs=[]; for(const s of [-1,1]){
    const hip=new THREE.Group(); hip.position.set(s*.17,-.06,0); hips.add(hip);
    const th=cap(.13,.1,M.pants); th.position.y=-.12; hip.add(th);
    const kn=new THREE.Group(); kn.position.y=-.24; hip.add(kn);
    const sh=cap(.12,.06,M.pants); sh.position.y=-.06; kn.add(sh);
    const pocket=box(.09,.1,.05,M.pants,.02); pocket.position.set(s*.12,-.08,.02); pocket.rotation.y=s*Math.PI/2; hip.add(pocket);
    const boot=sph(.14,M.boot,32,20); boot.scale.set(.95,.62,1.3); boot.position.set(0,-.2,.05); kn.add(boot);
    const sole=box(.25,.03,.34,new THREE.MeshStandardMaterial({color:0x2a211a,roughness:.8}),.012); sole.position.set(0,-.27,.05); kn.add(sole);
    legs.push({s,hip,kn});
  }
  shadowAll(root);
  return {root,hips,spine,neck,head,eyes,mouthG,open,tongue,smile,fangs,arms,legs,xs};
}

/* ---------- cenário (mesa, notebook, livros, caneca) ---------- */
function buildDesk(){
  const g=new THREE.Group();
  const top=box(1.9,.08,.95,M.desk,.03); top.position.set(-1.0,.72,.25); g.add(top);
  const front=box(1.9,.68,.05,M.desk,.02); front.position.set(-1.0,.36,.7); g.add(front);
  const side=box(.05,.68,.9,M.desk,.02); side.position.set(-.07,.36,.25); g.add(side);
  /* livros */
  const books=[[.98,.13,.66,0],[.92,.12,.62,.04],[.86,.11,.6,-.05]]; let y=.76;
  books.forEach(([w,h,d,r],i)=>{ const b=new THREE.Group(); const cv=box(w,h,d,M.bookBlack,.02); b.add(cv); const pg=box(w-.04,h-.035,d-.05,i===2?M.pagesW:M.pages,.01); pg.position.set(.03,0,.0); b.add(pg); b.position.set(-1.5,y+h/2,.42); b.rotation.y=r; y+=h; g.add(b); });
  /* notebook (costas para a câmera, logo de distintivo) */
  const lap=new THREE.Group(); lap.position.set(-.82,.76,.32); lap.rotation.y=.15; g.add(lap);
  const base=box(.82,.04,.56,M.laptop,.02); base.position.y=.02; lap.add(base);
  const lid=new THREE.Group(); lid.position.set(0,.04,-.26); lid.rotation.x=-.22; lap.add(lid);
  const sc=box(.82,.56,.035,M.laptop,.02); sc.position.y=.28; lid.add(sc);
  const logo=new THREE.Mesh(new THREE.PlaneGeometry(.2,.2),new THREE.MeshStandardMaterial({map:shieldTex("#1b1d20","#dfff54"),transparent:true,roughness:.4,emissive:0x111400})); logo.position.set(0,.29,.02); lid.add(logo);
  /* caneca */
  const mug=new THREE.Group(); mug.position.set(-.3,.76,.52); g.add(mug);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.13,.12,.27,40,1,true),M.bookBlack); body.position.y=.135; mug.add(body);
  const bottom=new THREE.Mesh(new THREE.CircleGeometry(.12,32),M.bookBlack); bottom.rotation.x=-Math.PI/2; bottom.position.y=.005; mug.add(bottom);
  const coffee=new THREE.Mesh(new THREE.CircleGeometry(.12,32),new THREE.MeshStandardMaterial({color:0x3a2416,roughness:.2})); coffee.rotation.x=-Math.PI/2; coffee.position.y=.23; mug.add(coffee);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.07,.022,12,24,Math.PI*1.2),M.bookBlack); handle.position.set(.15,.14,0); handle.rotation.z=-Math.PI*.6; mug.add(handle);
  const ml=new THREE.Mesh(new THREE.PlaneGeometry(.12,.12),new THREE.MeshStandardMaterial({map:shieldTex("#1b1d20","#dfff54"),transparent:true,roughness:.5})); ml.position.set(-.02,.14,.131); mug.add(ml);
  /* papel */
  const paper=box(.34,.005,.24,M.pagesW); paper.position.set(-.55,.762,.6); paper.rotation.y=-.2; g.add(paper);
  shadowAll(g); return g;
}

/* ---------- poses ---------- */
const P0={lean:0,yaw:0,roll:0,y:0,lay:0,hx:0,hz:0,hy:0,lid:0,mouth:0,tongue:0,X:0,
  a:[{x:0,z:.18,ex:0,ez:0},{x:0,z:.18,ex:0,ez:0}], l:[{x:0,z:0,k:0},{x:0,z:0,k:0}]};
const akimbo=s=>({x:.1,z:.85,ex:-.25,ez:-1.95});
const POSES={
  neutra:{a:[akimbo(),akimbo()]},
  comemorando:{lid:.35,mouth:.55,a:[akimbo(),{x:-.75,z:2.2,ex:-.5,ez:.9}]},
  determinada:{lean:.08,hx:.06,lid:.18,a:[{x:-.55,z:.3,ex:-1.5,ez:-.5},{x:-.55,z:.3,ex:-1.5,ez:-.5}]},
  entediada:{lid:.5,hz:-.18,hx:.12,roll:-.05,a:[{x:-.95,z:-.32,ex:-1.35,ez:0},{x:0,z:.15,ex:0,ez:0}]},
  sonolenta:{lid:.9,hx:.2,lean:.05,a:[{x:0,z:.1,ex:-.1,ez:0},{x:-1.25,z:-.38,ex:-1.45,ez:0}]},
  dramatica:{lid:.6,hx:-.3,hz:.14,roll:.06,mouth:.2,a:[{x:-.5,z:2.5,ex:-.3,ez:.5},{x:.1,z:.35,ex:-.4,ez:0}]},
  exausta:{lid:.55,lean:.38,hx:.28,mouth:.35,tongue:1,a:[{x:-.45,z:.05,ex:-.1,ez:0},{x:-.45,z:.05,ex:-.1,ez:0}],l:[{x:-.25,z:0,k:.5},{x:-.25,z:0,k:.5}]},
  desmaiada_comica:{lay:1,X:1,tongue:1,mouth:.3,a:[{x:-2.9,z:.5,ex:0,ez:0},{x:-2.9,z:.5,ex:0,ez:0}],l:[{x:.2,z:.1,k:.3},{x:.2,z:-.1,k:.3}]},
  recuperando:{lay:.75,hx:-.7,lid:.15,a:[{x:-1.6,z:.4,ex:-.3,ez:0},{x:-1.6,z:.4,ex:-.3,ez:0}],l:[{x:.2,z:.05,k:.4},{x:.2,z:-.05,k:.4}]},
};
function poseOf(n){ const p=POSES[n]||POSES.neutra; return {...P0,...p,a:(p.a||P0.a).map((x,i)=>({...P0.a[i],...x})),l:(p.l||P0.l).map((x,i)=>({...P0.l[i],...x}))}; }

/* ---------- motor ---------- */
let floorM, renderer, scene, cam, D, desk, host=null, size="lg", cur=poseOf("neutra"), tgt=poseOf("neutra"), poseName="neutra";
let act=null, t0=performance.now(), last=t0, blinkT=2, pointer={x:0,y:0,t:-1e9}, look={x:0,y:0}, visible=true, running=false;
function init(){
  const cv=document.createElement("canvas"); cv.className="dn3-canvas";
  renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1)); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=.92;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();
  const pm=new THREE.PMREMGenerator(renderer); scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
  cam=new THREE.PerspectiveCamera(26,1.6,.1,50);
  const hemi=new THREE.HemisphereLight(0xffffff,0xdfe4cf,.55); scene.add(hemi);
  const key=new THREE.DirectionalLight(0xfff6e8,2.1); key.position.set(2.6,5,4.2); key.castShadow=true; key.shadow.mapSize.set(2048,2048); key.shadow.camera.left=-3; key.shadow.camera.right=3; key.shadow.camera.top=3; key.shadow.camera.bottom=-1; key.shadow.radius=6; key.shadow.bias=-.0004; key.shadow.normalBias=.02; scene.add(key);
  const rim=new THREE.DirectionalLight(0xe9ffd0,1.3); rim.position.set(-3,3,-3); scene.add(rim);
  const fill=new THREE.DirectionalLight(0xffffff,.45); fill.position.set(-3,1.5,3); scene.add(fill);
  floorM=new THREE.ShadowMaterial({opacity:.16}); const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,8),floorM); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  D=buildDina(); scene.add(D.root); D.root.position.set(.45,0,.15);
  desk=buildDesk(); scene.add(desk);
  addEventListener("pointermove",e=>{ pointer={x:e.clientX,y:e.clientY,t:performance.now()}; },{passive:true});
  addEventListener("pointerdown",e=>{ pointer={x:e.clientX,y:e.clientY,t:performance.now()}; },{passive:true});
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden) loop(); });
  new IntersectionObserver(es=>{ visible=es.some(e=>e.isIntersecting); if(visible) loop(); }).observe(cv);
  return cv;
}
function frame(){
  if(!host) return; const w=host.clientWidth, h=host.clientHeight; if(!w||!h) return;
  const c=renderer.domElement; if(c.width!==Math.round(w*renderer.getPixelRatio())||c.height!==Math.round(h*renderer.getPixelRatio())) renderer.setSize(w,h,false);
  const asp=w/h; cam.aspect=asp;
  if(size==="lg"){ if(!desk.parent) scene.add(desk); } else if(desk.parent) scene.remove(desk);
  if(size==="lg"){ const wide=asp>1.35; cam.fov=wide?24:30;
    const tx= wide? .85+(asp-2)*.5 : -.3; cam.position.set(tx+.15,1.5,wide?6.7:6.0); cam.lookAt(tx,wide?1.0:1.08,0); }
  else { cam.fov=24; cam.position.set(.5,1.25,5.5); cam.lookAt(.45,1.0,0); }
  floorM.opacity = size==="lg"? .16 : .07;
  cam.updateProjectionMatrix();
}
const lerpPose=(a,b,t)=>{ for(const k of ["lean","yaw","roll","y","lay","hx","hz","hy","lid","mouth","tongue","X"]) a[k]=lerp(a[k],b[k],t);
  for(let i=0;i<2;i++){ for(const k of ["x","z","ex","ez"]) a.a[i][k]=lerp(a.a[i][k],b.a[i][k],t); for(const k of ["x","z","k"]) a.l[i][k]=lerp(a.l[i][k],b.l[i][k],t); } };
function apply(p,t,dt){
  const d=D, br=reduce?0:Math.sin(t*2.2)*.5+.5;          // respiração
  /* olhar: cabeça segue o ponteiro (ou passeia) */
  let lx=0,ly=0; if(host){ const r=host.getBoundingClientRect();
    if(t*1000-pointer.t<6000 || pointer.t>0 && performance.now()-pointer.t<6000){ const hx=r.left+r.width*(size==="lg"?.5:.5), hy=r.top+r.height*.3; lx=clamp((pointer.x-hx)/Math.max(300,innerWidth*.45),-1,1); ly=clamp((pointer.y-hy)/Math.max(300,innerHeight*.45),-1,1); }
    else if(!reduce){ lx=Math.sin(t*.45)*.45; ly=Math.sin(t*.31)*.15; } }
  look.x=damp(look.x,lx,6,dt); look.y=damp(look.y,ly,6,dt);
  const k=1-p.lay;                                           // deitada não olha
  d.root.position.y=p.y; d.root.rotation.y=p.yaw+look.x*.18*k;
  d.hips.position.y=.56 - .02*br*k - p.lean*.06 - p.lay*.38; d.hips.rotation.x=p.lay*Math.PI/2*.98; d.hips.position.z = p.lay*.45;
  d.spine.rotation.x=p.lean+.01*br; d.spine.rotation.z=p.roll+(reduce?0:Math.sin(t*.9)*.015)*k; d.spine.scale.set(1+.012*br,1+.02*br,1+.015*br);
  d.neck.rotation.set(p.hx+look.y*.32*k - p.lay*1.2*(1-Math.abs(p.hx)), (look.x*.38)*k+p.hy, p.hz-look.x*.06*k);
  /* olhos */
  blinkT-=dt; let blink=0; if(blinkT<0){ blink=Math.min(1,(-blinkT)/.07); if(blinkT<-.16){ blinkT=2.2+Math.random()*3.5; } else if(blinkT<-.08) blink=Math.max(0,1-(-blinkT-.08)/.08); }
  const lid=clamp(Math.max(p.lid,reduce?0:blink),0,1);
  const li=Math.round(lid*20), shut=lid>.82; d.eyes.forEach(e=>{ e.lid.geometry=LID[Math.min(li,16)]; e.lid.visible = li>0 && !shut; e.arc.visible=shut&&p.X<.5; e.e.visible=p.X<.5&&!shut; e.X.visible=p.X>=.5;
    e.e.position.x=look.x*.012*k; e.e.position.y=-look.y*.01*k; });
  /* boca */
  d.open.scale.set(.9,Math.max(.01,p.mouth*.55),.3); d.tongue.visible=p.tongue>.5; d.fangs.forEach(f=>f.visible=p.mouth<.45);
  /* braços: base + balanço */
  d.arms.forEach((a,i)=>{ const q=p.a[i], s=a.s, sw=reduce?0:Math.sin(t*1.6+i*Math.PI)*.04*k;
    a.sh.rotation.set(q.x+sw, 0, s*(q.z+.02*br)); a.el.rotation.set(q.ex,0,s*q.ez); });
  d.legs.forEach((l,i)=>{ const q=p.l[i]; l.hip.rotation.set(q.x - p.lean*.4*k, 0, l.s*(q.z)); l.kn.rotation.x=q.k + p.lean*.5*k; });
}
/* ações curtas por cima da pose */
const ACT={
  jump:(u,p)=>{ const h=Math.sin(Math.min(1,u/.55)*Math.PI); p.y+=h*.38; p.a[1].z=lerp(p.a[1].z,2.2,Math.min(1,u*4)); p.a[1].x=-.75; p.a[1].ez=.9; p.a[1].ex=-.5; p.l.forEach(l=>{ l.k+= (u<.12||u>.5)? .55*(1-h):0; l.x-=(u<.12||u>.5)? .3*(1-h):0; }); p.mouth=Math.max(p.mouth,.6); p.lid=Math.min(p.lid,.35)+(u<.6?.25:0); return u>.75; },
  bounce:(u,p)=>{ const h=Math.sin(Math.min(1,u/.4)*Math.PI); p.y+=h*.16; const w=Math.sin(u*18)*.45; p.a[1].x=-.3; p.a[1].z=2.35; p.a[1].ez=.4+w; p.mouth=.35; return u>1.1; },
  shake:(u,p)=>{ p.hy=Math.sin(u*28)*.32*(1-u/.7); p.hx+=.08; return u>.7; },
  return:(u,p)=>{ const g=clamp(u/1.1,0,1); p.lay=1-g; p.X=g<.2?1:0; p.hx=-.4*(1-g); if(u>1.1){ const v=(u-1.1)/.6; p.y+=Math.sin(Math.min(1,v)*Math.PI)*.3; p.a[1].z=2.5; p.a[1].ez=1.1; p.a[0].z=2.5; p.a[0].ez=1.1; p.mouth=.6; } return u>1.8; },
  poke:(u,p)=>{ const h=Math.sin(Math.min(1,u/.35)*Math.PI); p.y+=h*.14; p.lean-=h*.12; p.mouth=Math.max(p.mouth,h*.5); p.lid=Math.max(p.lid,h*.4); return u>.45; },
};
function loop(){ if(running) return; running=true; requestAnimationFrame(tick); }
function tick(now){
  if(!host || document.hidden || !visible || !document.body.contains(renderer.domElement)){ running=false; return; }
  requestAnimationFrame(tick);
  const dt=Math.min(.05,(now-last)/1000); last=now; const t=(now-t0)/1000;
  lerpPose(cur,tgt,1-Math.exp(-7*dt));
  const p=JSON.parse(JSON.stringify(cur));
  /* sonolenta: cochilo; entediada: suspiro */
  if(!reduce){ if(poseName==="sonolenta"){ p.hx+=Math.max(0,Math.sin(t*.9))*.18; if(Math.sin(t*.35)>.93) p.mouth=.8; }
    if(poseName==="entediada") p.roll+=Math.sin(t*.6)*.03;
    if(poseName==="exausta") p.lean+=Math.sin(t*1.1)*.03; }
  if(act){ const u=(now-act.t)/1000; if(ACT[act.k](u,p)) act=null; }
  apply(p,t,dt); frame(); renderer.render(scene,cam);
}
const MOTION={jump:"jump",bounce:"bounce",shake:"shake",return:"return"};
window.Dina3D={ ready:true,
  mount(el,sz){ if(!renderer) el.appendChild(init()); else if(renderer.domElement.parentNode!==el) el.appendChild(renderer.domElement); host=el; size=sz||"lg"; frame(); loop(); },
  set(pose,motion){ if(pose){ poseName=pose; tgt=poseOf(pose); } if(motion&&MOTION[motion]&&!reduce){ act={k:MOTION[motion],t:performance.now()}; if(motion==="return"){ cur=poseOf("desmaiada_comica"); } } loop(); },
  poke(){ if(!reduce) act={k:"poke",t:performance.now()}; loop(); },
  snapshot(){ return renderer?renderer.domElement.toDataURL("image/png"):null; }
};
window.dispatchEvent(new Event("dina3d-ready"));
